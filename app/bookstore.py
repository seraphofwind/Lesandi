"""The bookstore: a list of free books and where they come from. No book is part of the app. A book is downloaded when the reader asks for it.
catalog/books.z     every book of Project Gutenberg that has an EPUB, one line each, the best known first
catalog/shelves.z   the shelves, what the books on them are about, the banners, and books from other free libraries
catalog/art.bin     paintings for the covers, one after the other"""
import array, base64, bisect, collections, difflib, json, math, mmap, os, re, ssl, threading, unicodedata, urllib.error, urllib.parse, urllib.request, zlib
import store
HOME = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'catalog')
SOURCE = dict(g='Project Gutenberg', o='OpenStax', s='Icelandic Saga Database', i='Internet Archive', w='Wikisource')
lock = threading.RLock(); C = None; seen = {}; told = {}                   # C: the catalogue. seen: books found online. told: descriptions that were fetched


def fold(s):
    """Small letters without accents, so that "bronte" finds Brontë."""
    s = s.lower()
    if not s.isascii():
        s = re.sub('[\u0300-\u036f]+', '', unicodedata.normalize('NFKD', s))
        for a, b in ('ø', 'o'), ('æ', 'ae'), ('ð', 'd'), ('þ', 'th'), ('ß', 'ss'), ('œ', 'oe'), ('ł', 'l'), ('đ', 'd'), ('ı', 'i'), ('’', ''), ('‘', ''), ('“', ' '), ('”', ' '), ('—', ' '), ('–', ' '): s = s.replace(a, b)
    return s.encode().translate(PLAIN, b"'`")
PLAIN = bytes(c if c > 127 or chr(c).isalnum() or c in (9, 10) else 32 for c in range(256))


SCHOOL = {'Math': 'q', 'Science': 'E', 'Business': 'C', 'Nursing': 'f', 'Social Sciences': 'p', 'Humanities': 'u', 'Computer Science': 'i'}      # the drawing on a textbook


class Catalogue:
    def __init__(self):
        lines, words = zlib.decompress(open(os.path.join(HOME, 'books.z'), 'rb').read()).split(b'\0'); S = json.loads(zlib.decompress(open(os.path.join(HOME, 'shelves.z'), 'rb').read()))
        lines = re.sub(rb' active (approximately )?\d[^\t&\n]*|\xe2\x80\x8f', b'', lines); self.raw = lines; self.words = words.decode().split('\n'); self.at = array.array('I', [0]); self.at.extend(m.end() for m in re.finditer(b'\n', lines)); self.n = len(self.at); self.at.append(len(lines) + 1)
        self.extra = S['extra']; self.info = S['info']; self.banners = S['banners']; self.writers = S['writers']; self.rows = [[k, n, g, [str(i) for i in L]] for k, n, g, L in S['rows']]
        self.where = {lines[a:lines.index(b'\t', a)].decode(): i for i, a in enumerate(self.at[:-1])}; self.where.update((b['id'], self.n + i) for i, b in enumerate(self.extra))
        self.blob = None; self.last = None
        with open(os.path.join(HOME, 'art.bin'), 'rb') as f: self.art = mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ)
        self.langs = collections.Counter(re.findall(r'\n\d+\t([a-z]+)', '\n' + lines.decode())); self.langs.update(b['l'] for b in self.extra)

    def line(self, i): return self.raw[self.at[i]:self.at[i + 1] - 1].decode().split('\t')

    def full(self, i):
        """Everything the app knows about book i."""
        if i >= self.n: b = self.extra[i - self.n]; return dict(id=b['id'], t=b['t'], a=b['a'], full=b['t'], by=b['a'], l=b['l'], kb=b['z'], w='', m='zabdlB'[zlib.crc32(b['id'].encode()) % 6] if b['id'][0] == 's' else SCHOOL.get(b['g'][0], 'H'), about=[], x='', u=b['u'], k=b['k'])
        n, lang, kb, when, m, about, t, a = self.line(i); e = self.info.get(n, {})
        r = dict(id=n, t=e.get('t') or short(t), a=e.get('a') or a, full=t, by=a, l=lang.split('+')[0], kb=int(kb), w=when, m=m, about=[self.words[int(x, 36)] for x in about.split()], x=e.get('x', ''), k='epub')
        if 'c' in e: r['c'] = e['c']
        return r

    def card(self, i): b = self.full(i); return {k: b[k] for k in ('id', 't', 'a', 'm', 'l', 'c') if b.get(k) and (k, b[k]) != ('l', 'en')}

    def text(self):
        """All names in one piece, ready to be searched. Each name is folded by itself: in one go it takes half a minute on a phone, and nothing else gets a turn."""
        with lock:
            if self.blob is None:
                out = []
                for l in self.raw.decode().split('\n'):
                    p = l.split('\t'); e = self.info.get(p[0], {}); out.append(f"{p[6]} \t {p[7]} {e.get('a', '')} \t {' '.join(self.words[int(x, 36)] for x in p[5].split())} {e.get('t', '')}")
                out += [f"{b['t']} \t {b['a']} \t {' '.join(b['g'])} {'textbook school' if b['id'][0] == 'o' else 'icelandic sagas'}" for b in self.extra]
                blob = b'\n ' + b' \n '.join(map(fold, out)) + b' \n'; self.begin = array.array('I', (m.start() for m in re.finditer(b'\n', blob))); self.blob = blob
        return self.blob

    def find(self, q, own):
        """The numbers of all books with these words, the best ones first."""
        B = self.text(); q = b' '.join(fold(q.replace('\n', ' ').replace('\t', ' ')).split()); W = q.split(); W = [w for w in W if w not in (b'the', b'a', b'an', b'of', b'and', b'by')] or W
        if not W: return []
        W = [w if max(w) > 227 else b' ' + w for w in W]; key = max(W, key=len); at = B.find(key); out = {}; top = math.log(self.n); lines = self.begin      # Chinese and Japanese have no spaces between words
        while at >= 0:
            i = bisect.bisect_right(lines, at) - 1; L = B[lines[i] + 1:lines[i + 1]]; at = B.find(key, lines[i + 1])
            if not all(w in L for w in W): continue
            t, a, s = L.split(b'\t'); name = re.sub(rb'^ (the|a|an) ', b' ', t); mine = q[4:] if q.startswith(b'the ') else q
            n = 70 if name.strip() == mine else 66 if a.strip() == q else 50 if all(w + b' ' in a for w in W) else 40 if name.startswith(b' ' + mine + b' ') else 32 if name.startswith(b' ' + mine) else 28 if b' ' + q in t else 24 if all(w in t for w in W) else 20 if all(w in a for w in W) else 14 if all(w in t + a for w in W) else 4
            l = self.extra[i - self.n]['l'] if i >= self.n else self.raw[(x := self.raw.index(b'\t', self.at[i]) + 1):x + 2].decode()
            out[i] = n + 34 * (1 - math.log(i + 2) / top if i < self.n else .45) + (8 if l == own else 5 if l == 'en' else 0)
        return sorted(out, key=out.get, reverse=True)

    def mend(self, q, own, few):
        """The words that were probably meant, when few books or none have these words."""
        if not hasattr(self, 'known'): self.known = collections.Counter(w for w in self.text().replace(b'\t', b' ').split() if len(w) > 2)
        out = []; worth = lambda s, x: difflib.SequenceMatcher(None, s, x).ratio() + .025 * math.log(self.known[x.encode()] or 1)
        for w in fold(q).split():
            if len(w) < 3 or self.known[w] > 12: out.append(b' '.join([w[:1], w[1:]]) if len(w) == 2 and b' ' + w + b' ' not in self.blob else w); continue
            s = w.decode(errors='ignore'); near = [x.decode(errors='ignore') for x, n in self.known.items() if (n > 2 or x == w) and abs(len(x) - len(w)) < 4 and x[0] == w[0]]
            G = difflib.get_close_matches(s, near, 8, .66); G and out.append(max(G, key=lambda x: worth(s, x)).encode())
        out = b' '.join(out).decode(errors='ignore').split(); W = fold(q).decode(errors='ignore').split(); L = self.find(' '.join(out), own); best = (len(L), ' '.join(out), L)
        for i, w in enumerate(W if len(W) == len(out) > 1 and best[0] <= 5 * few else []):      # the other words lead to the right book, and its name shows how this word is written
            rest = out[:i] + out[i + 1:]; near = {x for k in self.find(' '.join(rest), own)[:80] for x in self.blob[self.begin[k] + 1:self.begin[k + 1]].rsplit(b'\t', 1)[0].decode().split()} - {w}
            G = len(w) > 3 and difflib.get_close_matches(w, near, 1, .74)
            if G: t = ' '.join(out[:i] + G + out[i + 1:]); L = self.find(t, own); best = max(best, (len(L), t, L), key=lambda b: b[0])
        return best

    def by(self, name):
        if not hasattr(self, 'authors'):
            A = collections.defaultdict(list)
            for i, l in enumerate(self.raw.decode().split('\n')):
                for a in l.rsplit('\t', 1)[1].split(' & '): A[a].append(i)
            self.authors = A
        return self.authors.get(name, [])


SAME = {'tao te ching': 'tao teh king', 'dao de jing': 'tao teh king', 'quran': 'koran', 'les miserables': 'les misérables', 'arabian nights': 'thousand nights', '1001 nights': 'thousand nights', 'dr jekyll and mr hyde': 'jekyll hyde'}     # names a book has today, and the ones it has in the list
def cat():
    global C
    if not C:                                                          # no waiting while the names are made ready
        with lock: C = C or Catalogue()
    return C


VOL = re.compile(r'\b(?:vol(?:ume|\.)?|part|book|tome|band|teil|osa|deel|parte)\.? ?(?:[\dIVXLC]+)\b', re.I)
def short(t):
    """The part of a long title that fits on a cover."""
    t = t.split(' / ')[0].strip(); h = re.split(r'\s*;\s|\s*:\s|\s—\s|\s--\s|,? [Oo]r,? [Tt]he |, [Oo]r, ', t)[0].strip(' ,.;:"“”[]') if len(t) > 18 else t
    if len(h) < 3: h = t
    v = VOL.search(t)
    if v and v[0].lower() not in h.lower(): h += ', ' + v[0]
    return h if len(h) < 78 else h[:72].rsplit(' ', 1)[0] + '…'


def painting(name):
    c = cat(); p = next((b[4] for b in c.banners if b[0] == name[2:]), None) if name.startswith('b-') else c.info.get(name, {}).get('p')
    return p and c.art[p[0]:p[0] + p[1]]


# ---------- books on the net ----------
def secure():
    try: import certifi; return ssl.create_default_context(cafile=certifi.where())
    except ImportError: return ssl.create_default_context()
def ask(url, wait=20): return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'book-reader/1.0'}), timeout=wait, context=secure())
def read(url, wait=15):
    with ask(url, wait) as r: return r.read(8 << 20).decode('utf8', 'replace')
OFFLINE = 'There is no connection to the internet right now.'
LANG = dict(eng='en', fre='fr', fra='fr', ger='de', deu='de', ita='it', spa='es', lat='la', ice='is', isl='is', nor='no', dan='da', swe='sv', fin='fi', chi='zh', zho='zh', dut='nl', nld='nl', por='pt', rus='ru', gre='el', grc='el', per='fa', cze='cs', und='')
one = lambda v: (v[0] if v else '') if isinstance(v, list) else v or ''
def person(n): p = [x.strip() for x in re.sub(r'\s*\([^)]*\)', '', one(n)).split(',')]; return f'{p[1]} {p[0]}' if len(p) > 1 and not re.match(r'\d|[a-z]|.* of ', p[1]) else p[0]


# Printed books from the years that no one owns any more in the United States. No book that is only lent, no newspapers and magazines, and no file that somebody sent in with a wrong year.
PRINTED = 'mediatype:texts AND format:DjVuTXT AND date:[1000-01-01 TO 1931-12-31] AND NOT access-restricted-item:true AND NOT scanner:(HTML5) AND NOT collection:(inlibrary OR opensource OR newspapers OR newsstand OR periodicals OR sim_microfilm OR journals OR jstor_ejc OR usda-nurseryandseedcatalog)'
def archive(q, part, page):
    """Books that libraries scanned, the most read first. Part 0 has the words in the title or in the name of the writer, part 1 has them in its subjects. The Internet Archive shows the first 10,000 of each."""
    W = [dict.fromkeys((w, w.replace("'", ''), w.removesuffix("'s"), w[:-1] + "'s" if w[-1] == 's' and w.isalpha() else w)) for w in re.findall(r"\w+(?:'\w+)*", q.lower().replace('’', "'"))]
    has = lambda *F: ' AND '.join('(' + ' OR '.join(f'{f}:"{x}"' for f in F for x in w) + ')' for w in W); s = f"{has('title', 'creator')} AND {PRINTED}" if not part else f"{has('title', 'creator', 'subject')} AND NOT ({has('title', 'creator')}) AND {PRINTED}"
    r = json.loads(read('https://archive.org/advancedsearch.php?' + urllib.parse.urlencode([('q', s), *(('fl[]', f) for f in ('identifier', 'title', 'creator', 'year', 'language', 'volume')), ('sort[]', 'downloads desc'), ('rows', 50), ('page', page), ('output', 'json')]), 20))['response']; L = []
    for d in r['docs']:
        t = re.sub(r'\s+', ' ', one(d.get('title'))).strip(); l = one(d.get('language')).lower()[:3]; v = re.match(r'(?!c)\D*?(\d+(?:[/-]\d+)?|\b[IVXLC]+\b)', str(one(d.get('volume')))); v = f", vol. {v[1].lstrip('0')}" if v and not VOL.search(t) else ''
        if t: L.append(dict(id='i:' + d['identifier'], t=short(t) + v, full=t + v, a=person(d.get('creator')), w=str(d.get('year') or ''), m='u', l=LANG.get(l, l or 'en')))
    if page == 1: L.sort(key=lambda b: fold(b['t']) != fold(q))
    return dict(books=L, total=r['numFound'], next=[part, page + 1] if page * 50 < min(r['numFound'], 10000) else None if part else [1, 1])


def wikisource(q, lang):
    r = json.loads(read(f'https://{lang}.wikisource.org/w/api.php?' + urllib.parse.urlencode(dict(action='query', list='search', srsearch=q, srlimit=20, srnamespace=0, format='json')))); W = fold(q).split()
    return [dict(id=f'w:{lang}:{t}', t=t, full=t, a='', w='', m='u', l=lang) for t in (x['title'] for x in r['query']['search']) if '/' not in t and all(w in fold(t) for w in W)][:12]


def online(q, own, at):
    """The next books from the net for a search. at: the part and the page."""
    out = {}; bad = {}; jobs = [('i', archive, (q, *at)), *(('w' + l, wikisource, (q, l)) for l in dict.fromkeys((own, 'en')) if at == [0, 1] and (l != 'zh' or max(q) > '⺀'))]
    def go(k, f, a):
        try: out[k] = f(*a)
        except Exception as e: bad[k] = e; print('bookstore', k, e)
    T = [threading.Thread(target=go, args=j, daemon=True) for j in jobs]; [t.start() for t in T]; [t.join(2 if i else 25) for i, t in enumerate(T)]
    r = out.get('i') or dict(books=[], error=OFFLINE if type(bad.get('i')) is urllib.error.URLError else 'The Internet Archive does not answer right now.'); r['books'] += [b for k, *_ in jobs[1:] for b in out.get(k, [])]
    for b in r['books']: seen[b['id']] = b
    return r


def scan(n):
    """The text that a computer read from a scanned book, or nothing when the book may not be given away. The Archive's own EPUB has each page as one long paragraph, so it is not used."""
    d = json.loads(read('https://archive.org/metadata/' + urllib.parse.quote(n), 25)); m = d.get('metadata') or {}
    if not d.get('files') or str(m.get('access-restricted-item')).lower() == 'true' or 'inlibrary' in (m.get('collection') or []): return None
    f = next((f for f in d['files'] if f.get('format') == 'DjVuTXT' and f.get('private') != 'true'), None)
    return f and dict(u=f"https://archive.org/download/{urllib.parse.quote(n)}/{urllib.parse.quote(f['name'])}", k='epub', kb=int(f.get('size') or 0) // 1024)


CHAPTER = re.compile(r'(?:chapter|chap\.|book|part|section|letter|canto|act|lecture|chapitre|livre|partie|lettre|kapitel|buch|capitolo|libro|cap[ií]tulo|hoofdstuk)\W+(?:[ivxlcdm]+|\d+|the \w+|one|two|three|four|five|six|seven|eight|nine|ten|premier|erste[sr]?)\b|(?:preface|introduction|prologue|epilogue|conclusion|foreword|vorwort|einleitung|préface|index|contents|appendix)\W*$', re.I)
def tidy(s):
    """A scanned book in chapters. Its lines become paragraphs again, and page numbers, the titles above the pages and the notes of the scanner go away."""
    from books import END
    s = re.sub(r'(?s)This is a digital copy of a book that was preserved.{0,7000}?google\W{0,3}com\S*', '', re.sub(r'[\x00-\x09\x0b-\x1f\x7f\xa0 ]+', ' ', s))
    s = re.sub(r'(?s)Digitized by (?:the )?(?:Internet Archive|Google|Microsoft)(?:.{0,160}?archive\.org/\w+/\S+)?', '', s)
    few = lambda p: len(p.split()) < 11; bare = lambda p: re.sub(r'[\W_]+', ' ', re.sub(r'\S*\d\S*', ' ', p)).strip().lower()
    B = [b for b in ([p.strip() for p in re.split(r'\n\s*\n', b) if p.strip()] for b in re.split(r'\n{3,}', s)) if b]                # three ends of a line: a new page or column
    edge = collections.Counter(bare(p) for b in B for p in {b[0], b[-1]} if few(p)); every = collections.Counter(bare(p) for b in B for p in b if few(p))
    above = {n for n, c in edge.items() if c > 3 and c > .7 * every[n]}; out = []; once = set()
    for b in B:
        for p in b:
            first, _, rest = p.partition('\n')
            if rest and few(first) and bare(first) in above - {''}: p = rest
            n = bare(p); head = few(p) and p[0].isupper() and CHAPTER.match(p); new = head and n not in once and not once.add(n)
            if few(p) and n in above and not new or head and re.search(r'\w\W+\w+\W+\d{1,3}\W*$', p) or not re.search(r'[^\W\d_]{2}', p) or re.fullmatch(r'\W*(?:[ivxlc]+|[\dilIoOSTzZ]*\d[\dilIoOSTzZ]*)\W*', p): continue
            p = re.sub(r'(?<=[^\W\d_])(?:- ?\n|[¬\xad]\s*)(?=[^\W\d_])', '', p).replace('\n', ' '); p = re.sub(r' (?=[,.;:!?])', '', re.sub(' +', ' ', p))
            if out and not out[-1][0] and p[0].islower() and not END.search(out[-1][1]): q = out[-1][1]; out[-1][1] = q[:-1] + p if re.search(r'[^\W\d_][-¬\xad]$', q) else q + ' ' + p
            else: out.append([2 if head else 1 if few(p) and p.isupper() and len(n) > 3 else 0, p])
    C = [i for i, p in enumerate(out) if p[0] == 2]; S = [i for i, j in zip(C, C[1:] + [len(out)]) if sum(len(p[1].split()) for p in out[i:j]) > 80]       # a name in the table of contents is no chapter
    return [dict(title=out[i][1][:80] if i in S else 'Opening pages', paras=[dict(k='h' if k else 'p', w=[[w] for w in p.split()]) for k, p in out[i:j]]) for i, j in zip([0] + S, S + [len(out)]) if j > i]


# ---------- one book ----------
def known(i):
    c = cat(); k = c.where.get(i)
    if k is not None: return c.full(k)
    b = seen.get(i) or (store.get('wish') or {}).get(i) or dict(id=i, t=i.split(':')[-1], full=i.split(':')[-1], a='', m='u', l='en'); return dict(dict(w='', kb=0, by=b['a'], about=[], x='', k='epub'), **b)


def file(b):
    """What the downloaded file is called."""
    kind, _, n = b['id'].rpartition(':') if b['id'][1:2] != ':' else (b['id'][0], 0, b['id'][2:])
    return f'pg{n}' if not kind else dict(o='openstax', s='saga', i='archive', w='wikisource')[kind] + '-' + re.sub(r'[^\w.\-]+', '_', n)[:90]


def have():
    """Books of the store that are in the library, and their numbers there."""
    L = [b for b in store.all_books() if not b.get('gone')]; live = {b['id'] for b in L}; H = {i: n for i, n in (store.get('got') or {}).items() if n in live}
    for b in L:
        if m := re.search(r'[\\/]pg(\d+)\.epub$', b['path']): H.setdefault(m[1], b['id'])
    return H


def about(i):
    """What a book is about, from the library that gives it away."""
    if i not in told:
        x = ''
        if i.isdigit():
            m = re.search(r'<pgterms:marc520>(.*?)</pgterms:marc520>', read(f'https://www.gutenberg.org/cache/epub/{i}/pg{i}.rdf'), re.S)
            if m: import html; x = re.sub(r'\s*\(This is an automatically generated summary\.\)\s*$', '', html.unescape(m[1]).strip())
        elif i[0] == 'i':
            f = scan(i[2:])
            if not f: return dict(none=True)
            seen[i] = dict(known(i), **f); return dict(x='', kb=f['kb'], k=f['k'])
        told[i] = x
    return dict(x=told[i])


def fetch(i, tell):
    import books; b = known(i); kind = i[0]
    if i.isdigit(): b['u'] = f'https://www.gutenberg.org/cache/epub/{i}/pg{i}-images-3.epub'
    elif kind == 'w': l, t = i[2:].split(':', 1); b['u'] = 'https://ws-export.wmcloud.org/?' + urllib.parse.urlencode(dict(format='epub', lang=l, page=t))
    elif kind == 'i' and 'u' not in b: b.update(scan(i[2:]) or {})
    if not b.get('u'): raise RuntimeError('This book can not be downloaded.')
    home = os.path.join(store.DATA, 'books'); os.makedirs(home, exist_ok=True); f = os.path.join(home, f"{file(b)}.{b['k']}")
    if not os.path.exists(f):
        try:
            with ask(b['u'], 60) as r, open(f + '.part', 'wb') as o:
                size = int(r.headers.get('Content-Length') or 0) or b['kb'] * 1024; got = 0
                while d := r.read(1 << 16): o.write(d); got += len(d); size and tell(min(.9, .9 * got / size))
            if kind == 'i' and (S := tidy(open(f + '.part', encoding='utf8', errors='replace').read())): books.write_epub(f + '.part', file(b), b['t'], b['a'], S)
            head = open(f + '.part', 'rb').read(4)
            if size and got < size * .5 or b['k'] == 'epub' and head[:2] != b'PK' or b['k'] == 'pdf' and head != b'%PDF': raise RuntimeError('This book can not be downloaded.')
            os.replace(f + '.part', f)
        except urllib.error.HTTPError as e: print('bookstore', b['u'], e); raise RuntimeError('This book can not be downloaded.')
        except (urllib.error.URLError, TimeoutError, ConnectionError, ssl.SSLError) as e: print('bookstore', b['u'], e); raise RuntimeError(OFFLINE)
        finally: os.path.exists(f + '.part') and os.remove(f + '.part')
    n = store.add(f)
    if b['a'] and not (store.meta(n) or {}).get('author'): store.patch(n, author=b['a'])
    store.put('got', {**(store.get('got') or {}), i: n}); return n


# ---------- what the page asks ----------
def api(parts, body, task):
    c = cat(); a = parts[0] if parts else ''; wish = store.get('wish') or {}; own = (store.get('settings') or {}).get('lang', 'en'); own = dict(nb='no').get(own, own)
    if a == '':
        if not hasattr(c, 'home'): c.home = [[k, n, g, len(L), [c.card(c.where[i]) for i in L[:12] if i in c.where]] for k, n, g, L in c.rows]
        threading.Timer(1.5, lambda: (c.by(''), c.text())).start()      # the first book and the first search find everything ready
        return dict(rows=c.home, banners=[b[:4] + [bool(b[4])] for b in c.banners], writers=c.writers, langs=[[l, n] for l, n in c.langs.most_common() if n > 20], total=c.n + len(c.extra), wish=list(wish), have=have())
    if a == 'list':
        k, v, at = body['k'], body.get('v'), body.get('from', 0); name = ''
        if k == 'wish': return dict(books=[c.card(c.where[i]) if i in c.where else b for i, b in reversed(wish.items())], total=len(wish), have=have())
        if k == 'row': name, L = next((n, [c.where[i] for i in L if i in c.where]) for x, n, _, L in c.rows if x == v)
        elif k == 'by': L = c.by(v)
        elif k == 'lang':
            if (c.last or [0])[0] != v: c.last = [v, [c.n + i for i, b in enumerate(c.extra) if b['l'] == v] + [i for i in range(c.n) if self_lang(c, i, v)]]
            L = c.last[1]
        return dict(name=name, books=[c.card(i) for i in L[at:at + 48]], total=len(L), have=have())
    if a == 'find':
        q = body['q'].strip()[:120]; at = body.get('from', 0); L = c.find(SAME.get(q.lower(), q), own); mended = hint = ''
        if len(L) < 40 and len(q) > 2 and not at:
            n, m, M = c.mend(q, own, len(L))
            if n > 5 * len(L) and m != fold(q).decode(): L, mended, hint = (L, '', m) if L else (M, m, '')
        return dict(q=body['q'], books=[dict(c.card(i), **dict(zip(('t', 'w'), (lambda b: (b['t'], b['w']))(c.full(i))))) for i in L[at:at + 40]], total=len(L), mended=mended, hint=hint, have=have())
    if a == 'more': return dict(online(body['q'].strip()[:120], own, body['at']), have=have())
    if a == 'book':
        b = known(body['id']); L = [i for i in c.by(b['by'].split(' & ')[0]) if b['by'] and i != c.where.get(b['id'])]; b.pop('u', None)
        return dict(b, source=SOURCE['g' if b['id'].isdigit() else b['id'][0]], more=[c.card(i) for i in L[:14]], writes=len(L) + 1, wish=b['id'] in wish, have=have())
    if a == 'about': return about(body['id'])
    if a == 'get': return task('store:' + body['id'], lambda tell: fetch(body['id'], tell))
    if a == 'wish':
        i = body['id']; wish.pop(i, None)
        if body['on']: wish[i] = {} if i in c.where else {k: v for k, v in known(i).items() if k in ('id', 't', 'full', 'a', 'w', 'm', 'l')}
        store.put('wish', wish); return dict(wish=list(wish))
    if a == 'cover':                                                   # the cover that the store drew, for the book in the library
        b = re.sub(r'\W', '', body['book'])
        if store.meta(b) and body['jpg'].startswith('data:image/jpeg;base64,'): open(os.path.join(store.DATA, 'covers', b), 'wb').write(base64.b64decode(body['jpg'].split(',', 1)[1])); store.patch(b, cover=True)
        return {}


def self_lang(c, i, v): a = c.raw.index(b'\t', c.at[i]) + 1; return v in c.raw[a:c.raw.index(b'\t', a)].decode().split('+')
