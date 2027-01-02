"""Local web server for the reader window. Listens on this computer only."""
import ctypes, json, mimetypes, os, re, sys, threading, time, hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs, unquote
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import store, speech, books, packs
from mine import ASK, library
WEB = os.path.join(store.ROOT, 'app', 'web'); PORT = 4877; E = speech.E
window = None; tasks = {}; page_lock = threading.Lock(); _pdf = {}


def settings(): return store.get('settings') or {}
def task(name, fn):
    t = tasks[name] = dict(name=name, part=0, done=False, error=None, result=None)
    def go():
        try: t['result'] = fn(lambda x, note=None: t.update(part=x, note=note))
        except Exception as e:
            import traceback; traceback.print_exc(); t['error'] = f'{e}'
        t['done'] = True
    threading.Thread(target=go, daemon=True).start(); return t


def add_paths(paths):
    def go(tell):
        found = [f for p in paths for f in store.find(p)]; done = []; bad = []
        for i, (f, tags) in enumerate(found):
            try: done.append(store.add(f, tags))
            except Exception as e: bad.append(f'{os.path.basename(f)}: {e}')
            tell((i + 1) / len(found))
        return dict(added=done, bad=bad)
    return task('add', go)


def ocr(b):
    path = store.q('select path from books where id=?', b)[0][0]; folder = os.path.join(store.DATA, 'ocr', b); os.makedirs(folder, exist_ok=True)
    def go(tell):
        from rapidocr import RapidOCR
        import pymupdf
        eng = RapidOCR(params={'EngineConfig.onnxruntime.intra_op_num_threads': 6, 'Global.log_level': 'error'}); n = len(pymupdf.open(path))
        def lines(page):
            f = os.path.join(folder, f'{page.number}.json')
            if not os.path.exists(f): json.dump(books.ocr_lines(page, eng), open(f + '.part', 'w')); os.replace(f + '.part', f)
            tell((page.number + 1) / n); return json.load(open(f))
        doc = books.read_pdf(path, lines); store.fill(b, doc)
        store.patch(b, scanned=False, words=sum(len(p['w']) for s in doc['sections'] for p in s['paras']))
    return task('ocr:' + b, go)


def page_png(b, n, width):
    import pymupdf
    f = os.path.join(store.DATA, 'pages', f'{b}_{n}_{width}.png')
    if not os.path.exists(f):
        with page_lock:
            if b not in _pdf: _pdf.clear(); _pdf[b] = pymupdf.open(store.q('select path from books where id=?', b)[0][0])
            p = _pdf[b][n]; z = width / p.rect.width; p.get_pixmap(matrix=pymupdf.Matrix(z, z)).save(f)
    return open(f, 'rb').read()


def fonts():
    import winreg
    out = set()
    for root in (winreg.HKEY_LOCAL_MACHINE, winreg.HKEY_CURRENT_USER):
        try:
            k = winreg.OpenKey(root, r'SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts')
            for i in range(winreg.QueryInfoKey(k)[1]):
                n = re.sub(r'\s*\((TrueType|OpenType|All res|VGA).*\)$', '', winreg.EnumValue(k, i)[0])
                for x in n.split(' & '): out.add(re.sub(r'\s+(Bold|Italic|Light|Semibold|Semilight|Black|Regular|Medium|Thin|Oblique|ExtraLight|SemiBold|ExtraBold|Condensed)(\s+(Bold|Italic|Oblique))*$', '', x).strip())
        except OSError: pass
    return sorted(x for x in out if x and not re.search(r'\d+,\d+', x))


def tint(t):
    """Give the title bar the color of the page, and remember it for the next start."""
    store.put('bg', t['bg'])
    if not window: return
    n = int(t['bg'][1:], 16); h = ctypes.c_void_p(window.native.Handle.ToInt64()); dwm = ctypes.windll.dwmapi.DwmSetWindowAttribute
    for k, v in ((20, int(t['dark'])), (35, (n & 255) << 16 | n & 0xff00 | n >> 16)): dwm(h, k, ctypes.byref(ctypes.c_int(v)), 4)


def api(method, parts, query, body):
    a = parts[0]; s = {**settings(), **(body.get('settings') or {})} if isinstance(body, dict) else settings()
    if a == 'state': return dict(library(), settings=settings(), voices=speech.listed(), packs=packs.status(), presets=store.get('presets', {}), days=store.q('select day,seconds,words from days order by day desc limit 400'), fresh=not store.q('select 1 from books limit 1'))
    if a == 'status': return dict(E.status(), tasks=list(tasks.values()))
    if a == 'packs':                                                   # voices are downloaded from their makers
        if body.get('cancel'): packs.cancel(); return {}
        if body.get('remove'): E.sleep(); packs.remove(body['remove'])
        if body.get('install') in packs.NEED:
            if (tasks.get('voices') or dict(done=True))['done']: E.sleep(); task('voices', lambda tell: packs.install(body['install'], tell, E.sleep))['kind'] = body['install']
            return {}
        return packs.status()
    if a in ASK: return ASK[a](body)
    if a == 'link': import link; return link.api(body, task)
    if a == 'store': import bookstore; return bookstore.api(parts[1:], body, task)
    if a == 'fonts': return fonts()
    if a == 'settings': store.put('settings', body); return {}
    if a == 'presets': store.put('presets', body); return {}
    if a == 'pick':
        import webview
        D = webview.FileDialog; r = window.create_file_dialog(D.FOLDER) if body.get('folder') else window.create_file_dialog(D.OPEN, allow_multiple=True, file_types=('Books and notes (*.pdf;*.epub;*.docx;*.fb2;*.mobi;*.html;*.htm;*.md;*.txt)',))
        return add_paths(list(r)) if r else dict(cancelled=True)
    if a == 'add': return add_paths(body['paths'])
    if a == 'paste':
        name = re.sub(r'[<>:"/\\|?*\n]+', ' ', body.get('title') or 'Pasted text').strip()[:80]; f = os.path.join(store.DATA, 'texts', f'{name}.md'); n = 2
        while os.path.exists(f): f = os.path.join(store.DATA, 'texts', f'{name} {n}.md'); n += 1
        open(f, 'w', encoding='utf8').write(body['text']); return dict(id=store.add(f, ['Pasted']))
    if a == 'book':
        b = parts[1]
        if len(parts) == 2:
            if method == 'DELETE':                                     # first into the trash, and from there for good
                E.pause(all(p['paused'] for p in E.queue), b)
                if (store.meta(b) or {}).get('gone'): store.remove(b)
                else: store.patch(b, gone=time.time())
                return {}
            if method == 'POST': return store.patch(b, **body)
            store.refresh(b); m = store.patch(b, opened=time.time())
            if m['kind'] == 'pdf' and 'starts' not in m: m = store.starts(b)
            fits = bool(m.get('ready')) and m['ready']['sig'] == speech.sig(s)
            return dict(m, id=b, fits=fits, sections=[dict(title=t, words=w) for t, w in store.q('select title,words from sections where book=? order by n', b)],
                        marks=[dict(id=i, kind=k, at=json.loads(at), **json.loads(d), made=md) for i, k, at, d, md in store.q('select id,kind,at,data,made from marks where book=? order by made', b)])
        if parts[2] == 'section': return store.section(b, int(parts[3]))
        if parts[2] == 'say':                                          # body: list of [section, sentence]; the first is the one to play now
            jobs = [(x, speech.job(b, x[0], x[1], s)) for x in body['list']]; E.want([j for _, j in jobs if j])
            x, j = jobs[0]
            if not j: return dict(silent=True)
            r = E.wait(j['key'])
            return r if 'times' not in r else dict(url=f"/audio/{j['key']}.ogg", dur=r['dur'], words=[[i, t[0], t[1]] for i, t in zip(j['idx'], r['times'])])
        if parts[2] == 'prepare':
            whole = bool(body.get('whole')); E.prepare(b, list(range(store.q('select count(*) from sections where book=?', b)[0][0])) if whole else body['secs'], s, whole); return E.status()
        if parts[2] == 'prepared':
            n = int(parts[3]); js = [speech.job(b, n, c, s) for c in range(len(store.section(b, n)['chunks']))]; js = [j for j in js if j]
            return dict(ready=sum(bool(speech.ready(j['key'])) for j in js), total=len(js))
        if parts[2] == 'mark':
            if body.get('delete'): store.q('delete from marks where id=?', body['delete']); return {}
            if body.get('id'): store.q('update marks set data=? where id=?', json.dumps(body['data']), body['id']); return {}
            with store.L: store.q('insert into marks(book,kind,at,data,made) values(?,?,?,?,?)', b, body['kind'], json.dumps(body['at']), json.dumps(body['data']), time.time()); return dict(id=store.q('select last_insert_rowid()')[0][0])
        if parts[2] == 'search':
            want = body['q'].lower(); hits = []
            for (n,) in store.q('select n from sections where book=? order by n', b):
                S = store.section(b, n)
                for c, (p, i, e) in enumerate(S['chunks']):
                    t = books.join(w[0] for w in S['paras'][p]['w'][i:e])
                    if want in t.lower(): hits.append(dict(sec=n, chunk=c, title=S['title'], text=t))
                    if len(hits) >= 200: return hits
            return hits
        if parts[2] == 'ocr': return ocr(b)
        if parts[2] == 'export': n = int(body['sec']); return task(f'export:{b}:{n}', lambda tell: speech.export(b, n, s, tell))
        if parts[2] == 'epub':
            def make(tell):
                store.refresh(b); m = store.meta(b); n = store.q('select count(*) from sections where book=?', b)[0][0]; cover = os.path.join(store.DATA, 'covers', b)
                if not n: raise RuntimeError('This book has no text yet. Open it and choose Recognise the words first.')
                f = os.path.join(store.DATA, 'exports', re.sub(r'[<>:"/\\|?*\n]+', ' ', m['title']).strip()[:120] + '.epub')
                books.write_epub(f, b, m['title'], m['author'], [store.section(b, i) for i in range(n)], open(cover, 'rb').read() if os.path.exists(cover) else None); return f
            return task('epub:' + b, make)
        if parts[2] == 'reveal':
            import subprocess; subprocess.Popen(['explorer', '/select,', store.q('select path from books where id=?', b)[0][0]]); return {}
    if a == 'exports': os.startfile(os.path.join(store.DATA, 'exports')); return {}
    if a == 'listened':
        d = time.strftime('%Y-%m-%d'); store.q('insert into days values(?,?,?) on conflict(day) do update set seconds=seconds+excluded.seconds, words=words+excluded.words', d, body['seconds'], body['words'])
        store.q('insert into heard values(?,?,?,?,?,?,?) on conflict(day,hour,book,voice) do update set seconds=seconds+excluded.seconds, words=words+excluded.words, sound=sound+excluded.sound', d, time.localtime().tm_hour, body['book'], body['voice'], body['seconds'], body['words'], body['sound']); return {}
    if a == 'stats':
        by = lambda k: store.q(f'select {k}, sum(seconds) from heard group by {k} order by 2 desc')
        return dict(all=store.q('select total(seconds), total(words), count(*) from days')[0], saved=store.q('select total(sound - seconds) from heard')[0][0], hours=by('hour'), books=by('book'), voices=by('voice'))
    if a == 'pause': E.pause(body['paused'], body.get('drop')); return E.status()
    if a == 'sleep': E.pause(); E.wanted = []; threading.Thread(target=E.sleep, daemon=True).start(); return {}
    if a == 'voice':
        if method == 'DELETE':
            i = re.sub(r'^(mx|st)_|\W', '', parts[1]); mine = store.get('myvoices', [])
            if any(v['id'] == i for v in mine):
                store.put('myvoices', [v for v in mine if v['id'] != i]); forget(i)
            return {}
        if parts[1] == 'try':                                          # a short preview line in any voice
            v = speech.spec(body['voice']); words = books.cut((body.get('text') or speech.HELLO[v.get('lang', 'en')]).split())
            k = 'try' + hashlib.sha1(json.dumps([v, words, s.get('steps', 10), s.get('cfg', 2)]).encode()).hexdigest()[:17]; f = os.path.join(speech.AUDIO, k + '.ogg')
            if not os.path.exists(f):
                r = E.special(dict(key=k, op='say', voice=v, words=words, steps=int(s.get('steps', 10)), cfg=float(s.get('cfg', 2)), out=f))
                if not os.path.exists(f): return r
            return dict(url=f'/audio/{k}.ogg')
        if parts[1] == 'design':
            i = 'my' + str(int(time.time())); f = os.path.join(store.DATA, 'voices', i + '.wav')
            r = E.special(dict(key=i, op='design', desc=re.sub(r'[()]', ' ', body['desc']), text=speech.NARRATOR, seed=int(time.time()) % 10000, out=f))
            if not os.path.exists(f): return r
            store.put('myvoices', store.get('myvoices', []) + [dict(id=i, name=body.get('name') or 'My voice', about=body['desc'], engine='vox', group='Made by you', ref=f)]); return dict(id=i)
        if parts[1] == 'clip':                                         # a narrator that sounds like a clip
            p = next((p for p in ('human', 'studio') if packs.have(p)), None); lang = body.get('lang') if body.get('lang') in speech.NARRATORS else 'en'; c = os.path.join(store.DATA, 'voices', re.sub(r'\W', '', body['clip']) + '.wav')
            if not p: return dict(error='This voice is not downloaded yet. Open Options, Voice, Get voices.')
            i = re.sub('clip$', '', re.sub(r'\W', '', body['clip'])); f = os.path.join(store.DATA, 'voices', i + '.wav'); big = next((x for x in speech.BIG if x[4] == p), None)
            r = E.special(dict(key=i, op='clone', voice=dict(engine='big' if big else 'vox', model=big and big[2], pack=p, ref=c, lang=lang), text=speech.NARRATORS[lang], out=f), 900)
            if not os.path.exists(f): return r
            store.put('myvoices', store.get('myvoices', []) + [dict(id=i, name=body.get('name') or 'My voice', about='From your clip', engine='vox', group='Made by you', ref=f, clip=c, **({} if lang == 'en' else dict(lang=lang)))]); return dict(id=(big[0] if big else '') + i)
    if a == 'cache':
        if method == 'DELETE': [os.remove(e.path) for e in os.scandir(speech.AUDIO)]
        return dict(bytes=sum(e.stat().st_size for e in os.scandir(speech.AUDIO)))
    if a == 'window' and body.get('do') == 'tint': tint(body); return {}
    if a == 'window' and window: window.toggle_fullscreen() if body.get('do') == 'full' else window.restore(); return {}
    return None


def forget(i=None):
    """Deletes the recordings of voice i, or the clips that never became a voice."""
    used = {v['id'] for v in store.get('myvoices', [])}; d = os.path.join(store.DATA, 'voices')
    for n in os.listdir(d):
        m = re.match(r'(my\d+)(clip)?\.', n); f = os.path.join(d, n)
        if m and (m[1] == i or m[2] and m[1] not in used and time.time() - os.path.getmtime(f) > 3600): os.remove(f)


def clip(rfile, n):
    """A recording the user chose, of any length. Only its clearest part is kept."""
    import sound, soundfile as sf
    forget(); d = os.path.join(store.DATA, 'voices'); i = f'my{int(time.time())}clip'; whole = os.path.join(d, i + '.part')
    try:
        with open(whole, 'wb') as f:
            while n > 0 and (b := rfile.read(min(n, 1 << 20))): f.write(b); n -= len(b)
        a, z = sound.clearest(whole, os.path.join(d, i + '.wav')); return dict(clip=i, start=a, end=z)
    except sf.LibsndfileError: return dict(unknown=True)               # the page opens the other formats itself
    except ValueError as e: return dict(error=str(e))
    finally: os.path.exists(whole) and os.remove(whole)


class H(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'; disable_nagle_algorithm = True; wbufsize = -1      # an answer leaves in one piece, and at once
    def log_message(self, *a): pass
    def send(self, code, data, kind, extra=()):
        self.send_response(code); self.send_header('Content-Type', kind); self.send_header('Content-Length', len(data))
        for k, v in extra: self.send_header(k, v)
        self.end_headers(); self.wfile.write(data); self.wfile.flush()

    def handle_any(self):
        try:
            if self.headers.get('Host') not in (f'127.0.0.1:{PORT}', f'localhost:{PORT}'): return self.send(403, b'', 'text/plain')
            u = urlparse(self.path); parts = [unquote(x) for x in u.path.strip('/').split('/')]; query = parse_qs(u.query)
            if parts[0] == 'api':
                if self.headers.get('X-Lesandi') != '1': return self.send(403, b'', 'text/plain')     # other websites cannot send this header
                n = int(self.headers.get('Content-Length') or 0)
                if parts[1:] == ['voice', 'file']: r = clip(self.rfile, n)
                else: r = api(self.command, parts[1:], query, json.loads(self.rfile.read(n)) if n else {})
                return self.send(200 if r is not None else 404, json.dumps(r).encode(), 'application/json', [('Cache-Control', 'no-store')])
            if parts[0] == 'art' and len(parts) == 2:                  # a painting for a cover in the bookstore
                import bookstore; d = bookstore.painting(parts[1]); return self.send(200 if d else 404, d or b'', 'image/webp', [('Cache-Control', 'max-age=604800')])
            if parts[0] == 'page': return self.send(200, page_png(re.sub(r'\W', '', parts[1]), int(parts[2]), min(int(query['w'][0]), 2600)), 'image/png', [('Cache-Control', 'max-age=86400')])
            if parts[0] == 'audio': f = os.path.join(speech.AUDIO, os.path.basename(parts[1]))
            elif parts[0] == 'cover': f = os.path.join(store.DATA, 'covers', os.path.basename(parts[1]))
            elif parts[0] == 'samples' and parts[1].startswith('my'): f = os.path.join(store.DATA, 'voices', os.path.splitext(os.path.basename(parts[1]))[0] + '.wav')   # a voice the user made: its first recording
            else: f = os.path.normpath(os.path.join(WEB, *parts)) if parts[0] else os.path.join(WEB, 'index.html')
            if parts[0] not in ('audio', 'cover') and not f.startswith((WEB, os.path.join(store.DATA, 'voices'))) or not os.path.isfile(f): return self.send(404, b'', 'text/plain')
            d = open(f, 'rb').read(); kind = 'audio/ogg' if f.endswith('.ogg') else 'font/woff2' if f.endswith('.woff2') else 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'image/png'
            r = re.match(r'bytes=(\d+)-(\d*)', self.headers.get('Range') or '')
            if r:
                a = int(r[1]); z = min(int(r[2] or len(d) - 1), len(d) - 1)
                return self.send(206, d[a:z + 1], kind, [('Content-Range', f'bytes {a}-{z}/{len(d)}'), ('Accept-Ranges', 'bytes')])
            self.send(200, d, kind, [('Accept-Ranges', 'bytes'), ('Cache-Control', 'no-cache' if parts[0] not in ('audio', 'fonts') else 'max-age=86400')])
        except (ConnectionError, TimeoutError): pass
        except Exception as e:
            import traceback; traceback.print_exc()
            try: self.send(500, json.dumps(dict(error=str(e))).encode(), 'application/json')
            except Exception: pass
    do_GET = do_POST = do_DELETE = handle_any


def serve():
    if (store.get('link') or {}).get('on'): import link; link.start()
    s = ThreadingHTTPServer(('127.0.0.1', PORT), H); s.daemon_threads = True; threading.Thread(target=s.serve_forever, daemon=True).start(); return s


if __name__ == '__main__':
    serve(); print('http://127.0.0.1:%d' % PORT, flush=True)
    while True: time.sleep(60)
