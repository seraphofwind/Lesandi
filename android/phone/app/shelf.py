"""The phone's library: what it knows beyond the app on a computer. The trash, the notes of all books together, your own words, and the book files that lie on the phone.
Started with file names on its input (see look), it tells their titles and makes their covers."""
import json, os, re, subprocess, sys, threading, time, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import books, formats
HERE = os.path.abspath(__file__); WIDE = 480


# ---------- covers ----------
def small(data):
    """A cover as large as a phone ever shows it. Many books carry one that is far larger, and each of them costs time while you scroll."""
    import pymupdf
    try:
        p = pymupdf.Pixmap(data)
        if p.width <= WIDE and len(data) < 90000: return data
        if p.alpha: p = pymupdf.Pixmap(p, 0)
        if p.colorspace is None or p.colorspace.n != 3: p = pymupdf.Pixmap(pymupdf.csRGB, p)
        if p.width > WIDE: p = pymupdf.Pixmap(p, WIDE, max(1, round(p.height * WIDE / p.width)), None)
        return p.tobytes('jpg', jpg_quality=86)
    except Exception as e: print('cover', e, flush=True); return data


def cover(path, full=books.cover):
    if path.lower().endswith('.mobi'):
        import pymupdf
        p = pymupdf.open(path)[0]; return p.get_pixmap(matrix=pymupdf.Matrix(WIDE / p.rect.width, WIDE / p.rect.width)).tobytes('jpg')
    c = full(path); return small(c) if c else c


def read_apart(path):
    r = subprocess.run([sys.executable, '-X', 'utf8', formats.__file__, path], capture_output=True)
    if r.returncode: raise RuntimeError(r.stderr.decode('utf8', 'replace').strip().splitlines()[-1].split(': ', 1)[-1])
    return json.loads(r.stdout)


# ---------- the title and the cover of files that are not in the library yet ----------
def about(path):
    """Quick: nothing of the text is read."""
    e = os.path.splitext(path)[1].lower(); title = who = ''
    if e == '.epub':
        from bs4 import BeautifulSoup
        import zipfile
        z = zipfile.ZipFile(path); o = BeautifulSoup(z.read(BeautifulSoup(z.read('META-INF/container.xml'), 'xml').find('rootfile')['full-path']), 'xml'); t, a = o.find('title'), o.find('creator')
        title, who = t.get_text(strip=True) if t else '', a.get_text(strip=True) if a else ''
    elif e in ('.docx', '.fb2'):
        try: title, who, _ = (formats.docx if e == '.docx' else formats.fb2)(path)
        except Exception as x: print(x, file=sys.stderr)
    return title, who


def look():
    """One line in, one line out. Runs apart from the app, so a broken file can do no harm."""
    try: os.nice(10)
    except (AttributeError, OSError): pass
    for line in sys.stdin:
        path, to = json.loads(line); title = who = ''; done = False
        try: title, who = about(path)
        except Exception as e: print(path, e, file=sys.stderr)
        try:
            c = cover(path)
            if c: open(to + '.part', 'wb').write(c); os.replace(to + '.part', to); done = True
        except Exception as e: print(path, e, file=sys.stderr)
        print(json.dumps([title, who, done]), flush=True)


if __name__ == '__main__': look(); sys.exit()
import hashlib, sqlite3
import server, speech, store
store.q('create table if not exists words(word text primary key, data text, made real)')
books.cover = cover; books.read_apart = read_apart


def tidy_covers():
    """Covers from before they were made small."""
    d = os.path.join(store.DATA, 'covers')
    for e in list(os.scandir(d)):
        if e.stat().st_size > 150000:
            b = small(open(e.path, 'rb').read())
            if len(b) < e.stat().st_size: open(e.path + '.part', 'wb').write(b); os.replace(e.path + '.part', e.path)


def page(b, n, width):
    """Pages of a PDF as JPEG: a phone needs several times as long to pack a PNG."""
    import pymupdf
    f = os.path.join(store.DATA, 'pages', f'{b}_{n}_{width}.jpg')
    if not os.path.exists(f):
        with server.page_lock:
            if b not in server._pdf: server._pdf.clear(); server._pdf[b] = pymupdf.open(store.q('select path from books where id=?', b)[0][0])
            p = server._pdf[b][n]; z = width / p.rect.width; open(f, 'wb').write(p.get_pixmap(matrix=pymupdf.Matrix(z, z)).tobytes('jpg', jpg_quality=92))
    return open(f, 'rb').read()
server.page_png = page


# ---------- files on the phone ----------
ROOTS = [r for r in os.environ.get('LESANDI_ROOTS', '/storage/emulated/0').split(os.pathsep) if r]
SKIP = re.compile(r'/(Android/(data|obb)|DCIM|Download/Lesandi)$|/\.[^/]*$'); found = dict(busy=False, asked=False, n=0)
ident = lambda p: hashlib.sha1(p.lower().encode()).hexdigest()[:12]


def roots():
    """The phone's own storage, and a memory card if there is one."""
    try: cards = [e.path for e in os.scandir('/storage') if e.name not in ('emulated', 'self')]
    except OSError: cards = []
    return ROOTS + cards


def walk():
    todo = roots()
    while todo:
        try: it = list(os.scandir(todo.pop()))
        except OSError: continue
        for e in it:
            try:
                if e.is_dir(follow_symlinks=False): SKIP.search(e.path.replace('\\', '/')) or todo.append(e.path)
                elif e.name.lower().endswith(formats.ALL) and e.name[0] != '.':
                    s = e.stat()
                    if s.st_size > (3000 if e.name.lower().endswith(('.txt', '.md', '.html', '.htm')) else 500): yield e.path, s.st_size, s.st_mtime
            except OSError: pass


def search():
    """Every book file that is not in the library. What is known from the last time is not opened again."""
    old = {f['path']: f for f in store.get('files', [])}; out = []; seen = {}
    lib = store.all_books(); have = {b['id'] for b in lib}; prints = {b.get('print') for b in lib if b.get('print')}; sizes = {p.split('-')[0] for p in prints}
    for path, size, when in walk():
        i = ident(os.path.abspath(path)); f = old.get(path)
        if i in have or str(size) in sizes and store.fingerprint(path) in prints: continue
        if size in seen and store.fingerprint(path) == store.fingerprint(seen[size]): continue      # the same file in two places
        seen[size] = path
        if not f or f['size'] != size: title, who = store.tidy_name(path); f = dict(id=i, path=path, size=size, time=when, title=title, author=who)
        out.append(f); found['n'] = len(out)
    store.put('files', sorted(out, key=lambda f: -f['time']))
    todo = [f for f in store.get('files', []) if 'cover' not in f]; p = None
    for k, f in enumerate(todo):
        try:
            if not p or p.poll() is not None: p = subprocess.Popen([sys.executable, '-X', 'utf8', '-W', 'ignore', HERE], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, encoding='utf8')
            p.stdin.write(json.dumps([f['path'], os.path.join(store.DATA, 'covers', f['id'])]) + '\n'); p.stdin.flush(); title, who, done = json.loads(p.stdout.readline()); f.update(title=title or f['title'], author=who or f['author'], cover=done)
        except (OSError, ValueError): f['cover'] = False; p = None     # this file brought the helper down
        if k % 12 == 11 or k == len(todo) - 1: note(todo)
    if p: p.stdin.close()


def note(new):
    """Files that were added or hidden in the meantime stay away."""
    new = {f['id']: f for f in new}
    with store.L: store.put('files', [new.get(f['id'], f) for f in store.get('files', [])])


def scan():
    if found['busy']: return
    found.update(busy=True, n=0)
    def go():
        try: search()
        finally: found.update(busy=False, asked=True)
    threading.Thread(target=go, daemon=True).start()


def files():
    hide = set(store.get('hide', [])); return [dict({k: f.get(k) for k in ('id', 'title', 'author', 'size', 'time', 'cover')}, path=f['path']) for f in store.get('files', []) if f['id'] not in hide]
def gone(ids):
    with store.L: store.put('files', [f for f in store.get('files', []) if f['id'] not in ids])


# ---------- books that come and go ----------
plain_add, plain_find, plain_api = store.add, store.find, server.api
def add(path, tags=()):
    """A book that lies in the trash comes back when it is added again."""
    b = plain_add(path, tags)
    if (store.meta(b) or {}).get('gone'): store.patch(b, gone=None)
    gone([b, ident(os.path.abspath(path))]); return b
def find(path):
    if os.path.isfile(path): return [(path, [])] if path.lower().endswith(formats.ALL) else []
    return plain_find(path) + [(os.path.join(r, f), [os.path.basename(path.rstrip('/'))]) for r, _, fs in os.walk(path) for f in sorted(fs) if f.lower().endswith(formats.MORE)]
store.add, store.find = add, find


def marks():
    """Every highlight, note and bookmark, newest first."""
    title = {(b, n): t for b, n, t in store.q('select book,n,title from sections where book in (select book from marks)')}; live = {b['id'] for b in store.all_books() if not b.get('gone')}
    return [dict(json.loads(d), id=i, book=b, kind=k, at=(at := json.loads(a)), made=m, part=title.get((b, at['sec']), '')) for i, b, k, a, d, m in store.q('select id,book,kind,at,data,made from marks order by made desc') if b in live]


def quote(all_marks):
    """One of your highlights, another one each day."""
    L = [m for m in all_marks if m['kind'] == 'mark' and 30 < len(m.get('text') or '') < 420]
    return L[zlib.crc32(time.strftime('%Y%j').encode()) % len(L)] if L else None


# ---------- words ----------
_dict = None
RULES = dict(n=(('ses', 's'), ('xes', 'x'), ('zes', 'z'), ('ches', 'ch'), ('shes', 'sh'), ('men', 'man'), ('ies', 'y'), ('s', '')), v=(('ies', 'y'), ('es', 'e'), ('es', ''), ('s', ''), ('ed', 'e'), ('ed', ''), ('ing', 'e'), ('ing', '')), a=(('er', ''), ('est', ''), ('er', 'e'), ('est', 'e')))
def mean(word):
    """What an English word means, from WordNet: [[word, meanings]]. Also for its other forms: geese, ran, stopped, happier."""
    global _dict
    path = os.path.join(store.ROOT, 'models', 'dict', 'words.db')
    if not os.path.exists(path): return []
    if not _dict: _dict = sqlite3.connect(f'file:{path}?mode=ro&immutable=1', uri=True, check_same_thread=False)
    w = re.sub(r"^\W+|\W+$|['\u2019]s?$", '', word.lower().replace('\u2019', "'")); ask = lambda x: [json.loads(zlib.decompress(r[0])).get(x) for r in _dict.execute('select m from w where w<=? order by w desc limit 1', (x,))]
    if not w: return []
    with store.L:
        out = {t: m[0] for t in [r[0] for r in _dict.execute('select b from f where w=?', (w,))] + [w] if (m := ask(t)) and m[0]}
        if len(out.get(w, ())) < 3 and len(out) < 2:                   # a regular form, such as stopped: look for stop as well
            tries = [w[:-len(a)] + b for r in RULES.values() for a, b in r if w.endswith(a) and len(w) > len(a) + 2]; tries += [t[:-1] for t in tries if re.search(r'([^aeiou])\1$', t)]
            base = next(((t, m[0]) for t in tries if t not in out and (m := ask(t)) and m[0]), None)
            if base: out = {base[0]: base[1], **out}
    return [[t, m] for t, m in list(out.items())[:2]]


# ---------- what the page asks ----------
def notes_file():
    """All notes as one text file that any app can open."""
    name = {b['id']: b for b in store.all_books()}; out = []; last = None
    for m in sorted(marks(), key=lambda m: (name[m['book']]['title'].lower(), m['at']['sec'], m['at']['chunk'])):
        b = name[m['book']]
        if b['id'] != last: last = b['id']; out.append(f"\n# {b['title']}" + (f"\n{b['author']}" if b.get('author') else ''))
        out.append(f"\n> {m.get('text', '')}" + (f"\n\n{m['note']}" if m.get('note') else '') + (f"\n\n*{m['part']}*" if m['part'] else ''))
    f = os.path.join(store.DATA, 'exports', 'Lesandi notes.md'); open(f, 'w', encoding='utf8').write('\n'.join(out).strip() + '\n'); os.startfile(os.path.dirname(f)); return {}


def free(n):
    """One book from Project Gutenberg, which gives its books away."""
    def go(tell):
        import urllib.request
        home = os.path.join(store.DATA, 'books'); os.makedirs(home, exist_ok=True); f = os.path.join(home, f'pg{n}.epub')
        if not os.path.exists(f):
            r = urllib.request.urlopen(urllib.request.Request(f'https://www.gutenberg.org/cache/epub/{n}/pg{n}-images-3.epub', headers={'User-Agent': 'Mozilla/5.0 (Android) book reader'}), timeout=40); size = int(r.headers.get('Content-Length') or 0); got = 0
            with open(f + '.part', 'wb') as o:
                while b := r.read(1 << 16): o.write(b); got += len(b); size and tell(.9 * got / size)
            os.replace(f + '.part', f)
        return store.add(f)
    return server.task(f'free:{n}', go)


def api(method, parts, query, body):
    a = parts[0]
    if a == 'free': return free(int(body['id']))
    if a == 'state':
        r = plain_api(method, parts, query, body); L = r['books']; M = marks(); r['books'] = [b for b in L if not b.get('gone')]; F = files()
        return dict(r, trash=sorted((b for b in L if b.get('gone')), key=lambda b: -b['gone']), notes=sum(m['kind'] == 'mark' for m in M), places=sum(m['kind'] != 'mark' for m in M), quote=quote(M), words=store.q('select count(*) from words')[0][0], files=F[:12], nfiles=len(F), scan=dict(found))
    if a == 'book' and len(parts) == 2 and method == 'DELETE' and not (store.meta(parts[1]) or {}).get('gone'):
        E = speech.E; E.pause(all(p['paused'] for p in E.queue), parts[1]); store.patch(parts[1], gone=time.time()); return {}
    if a == 'marks': return notes_file() if body.get('save') else marks()
    if a == 'mean': return mean(body['word'])
    if a == 'words':
        w = body.get('word')
        if body.get('delete'): store.q('delete from words where word=?', w)
        elif w:
            old = store.q('select data,made from words where word=?', w); d = json.loads(old[0][0]) if old else {}; d.update(body['data']); store.q('insert or replace into words values(?,?,?)', w, json.dumps(d), old[0][1] if old else time.time())
        return [dict(json.loads(d), word=w, made=m) for w, d, m in store.q('select word,data,made from words order by made desc')]
    if a == 'files':
        if body.get('scan'): scan()
        if body.get('hide'): store.put('hide', store.get('hide', []) + body['hide'])
        if body.get('add'): L = {f['id']: f['path'] for f in store.get('files', [])}; return server.add_paths([L[i] for i in body['add'] if i in L])
        return dict(found, files=files())
    return plain_api(method, parts, query, body)
server.api = api
