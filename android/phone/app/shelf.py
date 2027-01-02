"""The phone's library: what it knows beyond the app on a computer. The book files that lie on the phone, and covers that are quick to draw.
Started with file names on its input (see look), it tells their titles and makes their covers."""
import json, os, re, subprocess, sys, threading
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
    c = full(path); return small(c) if c else c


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
import hashlib
import server, store
books.cover = cover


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
plain_add, plain_api = store.add, server.api
def add(path, tags=()): b = plain_add(path, tags); gone([b, ident(os.path.abspath(path))]); return b
store.add = add


# ---------- what the page asks ----------
def api(method, parts, query, body):
    a = parts[0]
    if a == 'state': F = files(); return dict(plain_api(method, parts, query, body), files=F[:12], nfiles=len(F), scan=dict(found))
    if a == 'files':
        if body.get('scan'): scan()
        if body.get('hide'): store.put('hide', store.get('hide', []) + body['hide'])
        if body.get('add'): L = {f['id']: f['path'] for f in store.get('files', [])}; return server.add_paths([L[i] for i in body['add'] if i in L])
        return dict(found, files=files())
    return plain_api(method, parts, query, body)
server.api = api
