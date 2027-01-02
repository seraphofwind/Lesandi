"""Library on disk: SQLite for books, places, marks and settings. The user's own files are only ever read."""
import hashlib, json, os, re, sqlite3, threading, time, zlib
import books, formats
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); DATA = os.path.join(ROOT, 'data')
for d in ('audio', 'covers', 'pages', 'ocr', 'voices', 'texts', 'exports'): os.makedirs(os.path.join(DATA, d), exist_ok=True)
db = sqlite3.connect(os.path.join(DATA, 'library.db'), check_same_thread=False, isolation_level=None); L = threading.RLock()
db.executescript('''pragma journal_mode=wal; pragma synchronous=normal;
create table if not exists books(id text primary key, path text, meta text);
create table if not exists sections(book text, n int, title text, words int, body blob, primary key(book,n));
create table if not exists marks(id integer primary key, book text, kind text, at text, data text, made real);
create table if not exists kv(k text primary key, v text);
create table if not exists kept(key text, book text, primary key(key,book));
create table if not exists days(day text primary key, seconds real, words int);
create table if not exists heard(day text, hour int, book text, voice text, seconds real, words int, sound real, primary key(day,hour,book,voice));''')      # sound: how long it is at normal speed


def q(sql, *a):
    with L: return db.execute(sql, a).fetchall()


def get(k, default=None):
    r = q('select v from kv where k=?', k); return json.loads(r[0][0]) if r else default
def put(k, v): q('insert or replace into kv values(?,?)', k, json.dumps(v))


def meta(b):
    r = q('select meta from books where id=?', b); return json.loads(r[0][0]) if r else None
def patch(b, **kw):
    with L:
        m = meta(b)
        if m is not None: m.update(kw); q('update books set meta=? where id=?', json.dumps(m), b)
        return m
def all_books(): return [dict(json.loads(m), id=i, path=p) for i, p, m in q('select id,path,meta from books')]


def stamp(path):
    if os.path.isfile(path): return os.path.getmtime(path)
    return max([os.path.getmtime(os.path.join(r, f)) for r, _, fs in os.walk(path) for f in fs if f.endswith('.md')] or [0])


def fill(b, doc):
    with L:
        db.execute('begin')
        db.execute('delete from sections where book=?', (b,))
        for n, s in enumerate(doc['sections']):
            db.execute('insert into sections values(?,?,?,?,?)', (b, n, s['title'], sum(len(p['w']) for p in s['paras']), zlib.compress(json.dumps(s['paras']).encode(), 3)))
        db.execute('commit')
    if doc['kind'] == 'pdf': patch(b, starts=[s['paras'][0]['w'][0][1] for s in doc['sections']])      # first page of each section


def tidy_name(path):
    """File name without download-site leftovers, as (title, author)."""
    n = os.path.splitext(os.path.basename(path))[0]
    n = re.sub(r'\((?:[^()]*(?:z-lib|1lib)[^()]*)\)', '', n).replace('_', ' ')
    m = re.search(r'\(([^()]*)\)\s*$', n.strip()); return re.sub(r'\s*\([^()]*\)', '', n).strip(' -.') or n, m[1].strip() if m else ''


def fingerprint(path):
    if not os.path.isfile(path): return ''
    with open(path, 'rb') as f: return f'{os.path.getsize(path)}-{zlib.crc32(f.read(1 << 20))}'


def back(b):
    """A book that lies in the trash comes back when it is added again."""
    if meta(b).get('gone'): patch(b, gone=None)
    return b


def add(path, tags=()):
    path = os.path.abspath(path); b = hashlib.sha1(path.lower().encode()).hexdigest()[:12]
    if meta(b): return back(b)
    fp = fingerprint(path); twin = next((x['id'] for x in all_books() if fp and x.get('print') == fp), None)
    if twin: return back(twin)
    doc = books.read_apart(path)
    m = {k: doc.get(k) for k in ('title', 'author', 'kind', 'pages', 'scanned')}
    if doc['kind'] == 'pdf' and (not re.search(r'[a-z] |^\w+$', m['title']) or re.search(r'#|\.(docx?|indd|pdf|qxd)\b|untitled|microsoft', m['title'], re.I)):
        m['title'], who = tidy_name(path); m['author'] = who or ('' if re.search(r'\d|mac|user|admin', m['author'], re.I) else m['author'])
    elif doc['kind'] == 'pdf' and m['title'] == os.path.splitext(os.path.basename(path))[0]: t, who = tidy_name(path); m['title'] = t; m['author'] = m['author'] or who
    m.update(print=fp, v=books.VERSION, words=sum(len(p['w']) for s in doc['sections'] for p in s['paras']), added=time.time(), opened=0, tags=list(tags), rating=0, fav=False, status='new',
             series='', place=dict(sec=0, chunk=0), progress=0, stamp=stamp(path), cover=False)
    try:
        c = books.cover(path)
        if c: open(os.path.join(DATA, 'covers', b), 'wb').write(c); m['cover'] = True
    except Exception as e: print('cover', path, e)
    q('insert into books values(?,?,?)', b, path, json.dumps(m)); fill(b, doc); return b


_late = set()
def refresh(b):
    """Read a book again when its notes changed or importing got better."""
    r = q('select path,meta from books where id=?', b)
    if not r: return
    path, m = r[0][0], json.loads(r[0][1])
    old = m.get('v') != books.VERSION and not os.path.isdir(os.path.join(DATA, 'ocr', b)); soft = m.get('v') == 3          # since 3 the words are the same, only more is known about them
    def again(**k): doc = books.read_apart(path); fill(b, doc); patch(b, v=books.VERSION, stamp=stamp(path), words=sum(len(p['w']) for s in doc['sections'] for p in s['paras']), **k)
    if not os.path.exists(path): return
    if m['kind'] == 'notes' and stamp(path) > m['stamp'] or old and not soft: again(ready=None)
    elif old and b not in _late: _late.add(b); threading.Thread(target=again, daemon=True).start()       # nobody has to wait for it


def starts(b):
    """First page of each section, for books read before this was saved."""
    return patch(b, starts=[json.loads(zlib.decompress(x))[0]['w'][0][1] for x, in q('select body from sections where book=? order by n', b)])


def remove(b):
    for t in ('sections', 'marks', 'kept'): q(f'delete from {t} where book=?', b)
    q('delete from books where id=?', b); f = os.path.join(DATA, 'covers', b)
    if os.path.exists(f): os.remove(f)


_sec = {}
def section(b, n):
    with L:
        r = q('select title,body from sections where book=? and n=?', b, n)
        if not r: return None
        k = (b, n, zlib.crc32(r[0][1]))
        if k not in _sec:
            ps = json.loads(zlib.decompress(r[0][1])); _sec[k] = dict(title=r[0][0], paras=ps, chunks=books.chunks(ps))
            while len(_sec) > 12: _sec.pop(next(iter(_sec)))
        return _sec[k]


def find(path):
    """What a chosen file or folder should become: a list of (path, tags)."""
    if os.path.isfile(path): return [(path, [])] if path.lower().endswith(formats.ALL) else []
    out = []; name = os.path.basename(path.rstrip('/\\'))
    has_md = lambda d: any(f.endswith('.md') for r, _, fs in os.walk(d) for f in fs)
    if os.path.isdir(os.path.join(path, '.obsidian')):                # a vault: every top folder is a book
        for d in sorted(os.listdir(path), key=books.natural):
            f = os.path.join(path, d)
            if os.path.isdir(f) and not d.startswith('.') and has_md(f): out.append((f, [name]))
    elif has_md(path): out.append((path, []))
    for r, _, fs in os.walk(path):
        out += [(os.path.join(r, f), [name]) for f in sorted(fs) if f.lower().endswith(('.pdf', '.epub') + formats.MORE)]
    return out
