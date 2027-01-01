"""Turn PDF, EPUB and Obsidian notes into one shape:
{title, author, kind, sections:[{title, paras:[{k:'h'|'p', w:[[text, page, [[x0,y0,x1,y1],...]], ...]}]}]}
EPUB and note words carry only [text]. PDF boxes are fractions of the page, so any zoom works."""
import os, re, zipfile, posixpath, warnings
from collections import Counter
from urllib.parse import unquote

VERSION = 3      # raise this when importing improves; books are then read again on opening
END = re.compile(r'[.!?:;]["\'\u201d\u2019)\]]*$')
norm = lambda s: re.sub(r'\d+', '#', re.sub(r'\s+', ' ', s)).strip().lower()
natural = lambda s: [int(x) if x.isdigit() else x.lower() for x in re.split(r'(\d+)', s)]


# ---------- Chinese and Japanese: no spaces between words, so every character counts as a word ----------
CJK = '\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff'; SHUT = '，。！？；：、）」』》】”’…—,.!?;:)\\]'; WIDE = CJK + '，。！？；：、（）「」『』《》【】'
_cjk = re.compile(f'[{CJK}]'); _token = re.compile(f'[（「『《【“‘(\\[]*(?:[{CJK}]|[^{CJK}（「『《【“‘{SHUT}]+)[{SHUT}]*|.')
def cut(words):
    """Words as they are, with Chinese text divided into characters. Marks stay with their character."""
    return [t for w in words for t in (_token.findall(w) if _cjk.search(w) else (w,))]
def join(words):
    return re.sub(f'([{WIDE}][“”‘’]*) (?=[“”‘’]*[{WIDE}])', r'\1', ' '.join(words))
def cut_boxes(w):
    """The same for words with a place on the page: [text, page, [[x0, y0, x1, y1]]]."""
    if not _cjk.search(w[0]): return [w]
    (x0, y0, x1, y1), n, at, out = w[2][0], len(w[0]), 0, []
    for t in cut([w[0]]): out.append([t, w[1], [[round(x0 + (x1 - x0) * at / n, 4), y0, round(x0 + (x1 - x0) * (at + len(t)) / n, 4), y1]]]); at += len(t)
    return out


# ---------- PDF ----------
def pdf_lines(page):
    W, H = page.rect.width, page.rect.height
    size = {}
    for b in page.get_text('dict', flags=3)['blocks']:
        for i, l in enumerate(b.get('lines', [])):
            s = [(x['size'], len(x['text'].strip())) for x in l['spans'] if x['text'].strip()]
            if s: size[b['number'], i] = max(s, key=lambda x: x[1])[0]
    lines = {}
    for x0, y0, x1, y1, t, b, l, _ in page.get_text('words'):
        lines.setdefault((b, l), []).append((t, x0, y0, x1, y1))
    out = []
    for key, ws in lines.items():
        out.append(dict(size=round(size.get(key, 0), 1), text=' '.join(w[0] for w in ws),
                        x0=ws[0][1], x1=ws[-1][3], y0=min(w[2] for w in ws), y1=max(w[4] for w in ws), H=H, W=W,
                        w=[[w[0], page.number, [[round(w[1]/W, 4), round(w[2]/H, 4), round(w[3]/W, 4), round(w[4]/H, 4)]]] for w in ws]))
        out[-1]['w'] = [x for w in out[-1]['w'] for x in cut_boxes(w)]
    return out


def read_pdf(path, lines=pdf_lines):
    import pymupdf
    d = pymupdf.open(path)
    pages = [lines(p) for p in d]
    edge = lambda l: l['y1'] < l['H'] * .1 or l['y0'] > l['H'] * .9
    repeats = Counter(t for ls in pages for t in {norm(l['text']) for l in ls if edge(l)})
    keep = lambda l: not (edge(l) and (repeats[norm(l['text'])] >= 4 or re.fullmatch(r'[\divxlc\s.\-\u2013|]+', l['text'].lower())))
    pages = [[l for l in ls if keep(l)] for ls in pages]
    chars = Counter()
    for ls in pages:
        for l in ls: chars[l['size']] += len(l['text'])
    body = chars.most_common(1)[0][0] if chars else 10
    paras = []
    for ls in pages:
        main = [l for l in ls if abs(l['size'] - body) < .6]
        prev = None
        for l in ls:
            kind = 'h' if l['size'] > body * 1.15 and len(l['text']) < 160 else 'p'
            new = True
            if paras and paras[-1]['k'] == kind:
                if prev is None:                                   # first line of a page: does the sentence go on?
                    new = kind == 'h' or bool(END.search(paras[-1]['w'][-1][0])) or not l['text'][:1].islower()
                else:
                    h = max(prev['y1'] - prev['y0'], 1)
                    same_col = [m for m in main if m['x0'] < prev['x1'] and m['x1'] > prev['x0']] or [prev]
                    left, right = min(m['x0'] for m in same_col), max(m['x1'] for m in same_col)
                    next_col = l['y0'] < prev['y0'] - h
                    gap = l['y0'] - prev['y1'] > h * .75
                    indent = l['x0'] > prev['x0'] + h * .6 and prev['x0'] < left + h * .4
                    short = prev['x1'] < right - (right - left) * .18 and bool(END.search(prev['text']))
                    new = (gap or indent or short or abs(l['size'] - prev['size']) > 1) if not next_col else bool(END.search(prev['text']))
                    if new and not gap and kind == 'p' and l['text'][:1].islower() and not END.search(prev['text']): new = False      # the sentence goes on
            if new: paras.append(dict(k=kind, w=[]))
            tgt = paras[-1]['w']
            ws = l['w']
            if tgt and ws and re.search(r'[a-z][-\u00ad\u2010]$', tgt[-1][0]) and ws[0][0][:1].islower():
                tgt[-1][0] = tgt[-1][0][:-1] + ws[0][0]; tgt[-1][2] = tgt[-1][2] + ws[0][2]; ws = ws[1:]
            tgt.extend(ws); prev = l
    paras = [p for p in paras if p['w']]
    return dict(title=(d.metadata.get('title') or '').strip() or os.path.splitext(os.path.basename(path))[0],
                author=(d.metadata.get('author') or '').strip(), kind='pdf', pages=len(d),
                scanned=sum(chars.values()) < 40 * len(d), sections=split_pdf(paras, d.get_toc(), len(d)))


def split_pdf(paras, toc, n):
    marks = []
    for lvl, title, pg in toc:
        if lvl <= 2 and pg > 0 and (not marks or pg - 1 > marks[-1][0]): marks.append((pg - 1, title.strip()))
    if len(marks) < 3:
        marks = []
        for p in paras:
            if p['k'] == 'h' and not re.match(r'(figure|table|fig\.?|exhibit|box)\s*\d', ' '.join(w[0] for w in p['w']), re.I):
                pg = p['w'][0][1]
                if not marks or pg - marks[-1][0] >= 3: marks.append((pg, ' '.join(w[0] for w in p['w'])[:90]))
    if len(marks) < 3: marks = [(i, f'Pages {i+1} to {min(i+15, n)}') for i in range(0, n, 15)]
    if marks[0][0] > 0: marks.insert(0, (0, 'Opening pages'))
    out = [dict(title=t, paras=[]) for _, t in marks]
    i = 0
    for p in paras:
        while i + 1 < len(marks) and p['w'][0][1] >= marks[i + 1][0]: i += 1
        out[i]['paras'].append(p)
    return [s for s in out if s['paras']]


def ocr_lines(page, engine):
    import numpy as np
    px = page.get_pixmap(dpi=170, colorspace='rgb'); W, H = px.width, px.height
    r = engine(np.frombuffer(px.samples, np.uint8).reshape(H, W, 3)[:, :, ::-1]); out = []
    for box, text in zip(r.boxes if r.boxes is not None else [], r.txts or []):
        xs, ys = [float(p[0]) for p in box], [float(p[1]) for p in box]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        words = text.split(); n = max(len(' '.join(words)), 1); at = 0; w = []
        for t in words:
            a = x0 + (x1 - x0) * at / n; b = x0 + (x1 - x0) * (at + len(t)) / n; at += len(t) + 1
            w.append([t, page.number, [[round(a/W, 4), round(y0/H, 4), round(b/W, 4), round(y1/H, 4)]]])
        w = [y for x in w for y in cut_boxes(x)]
        if w: out.append(dict(size=10, text=text, x0=x0, x1=x1, y0=y0, y1=y1, H=H, W=W, w=w))
    return sorted(out, key=lambda l: (round(l['y0'] / (H * .008)), l['x0']))


def cover(path):
    """Image bytes for a PDF or EPUB cover, or None."""
    if path.lower().endswith('.pdf'):
        import pymupdf
        p = pymupdf.open(path)[0]; return p.get_pixmap(matrix=pymupdf.Matrix(420 / p.rect.width, 420 / p.rect.width)).tobytes('png')
    if path.lower().endswith('.epub'):
        from bs4 import BeautifulSoup
        z = zipfile.ZipFile(path); opf = BeautifulSoup(z.read('META-INF/container.xml'), 'xml').find('rootfile')['full-path']; o = BeautifulSoup(z.read(opf), 'xml')
        m = o.find('meta', attrs={'name': 'cover'}); items = o.find_all('item')
        pick = [i for i in items if 'cover-image' in (i.get('properties') or '') or (m and i.get('id') == m.get('content'))] + [i for i in items if 'image' in i.get('media-type', '') and 'cover' in i['href'].lower()]
        if pick: return z.read(posixpath.normpath(posixpath.join(posixpath.dirname(opf), unquote(pick[0]['href']))))


# ---------- what gets spoken ----------
ABBR = re.compile(r"^[\"'(\u201c]*(?:[A-Z]|Mr|Mrs|Ms|Dr|Prof|St|vs|etc|e\.g|i\.e|cf|No|Vol|Fig|pp?|ch|ed|Jr|Sr|ca|approx)\.$", re.I)
def chunks(paras):
    """Sentences as [para, first word, end word]. Short ones join the next, very long ones split at a comma."""
    out = []
    for pi, p in enumerate(paras):
        w = [x[0] for x in p['w']]; a = size = 0
        for i, t in enumerate(w):
            size += len(t) + 1; last = i == len(w) - 1
            stop = re.search(r'[.!?\u3002\uff01\uff1f\u2026][\"\'\u201d\u2019)\]\uff09\u300d\u300f\u300b]*$', t) and not ABBR.match(t) and not last and not w[i + 1][:1].islower()
            if last or (stop and size > 45) or (size > 230 and re.search(r'[,;:\u2014)\uff0c\uff1b\uff1a]$', t)) or size > 330:
                out.append([pi, a, i + 1]); a = i + 1; size = 0
    return out


def spoken(words, s):
    """[(index, text to say)] after the user's skip rules and pronunciations."""
    say, depth, sq = [], 0, 0; fix = {k.lower(): v for k, v in (s.get('pronounce') or {}).items()}
    for i, t in enumerate(words):
        o, c = t.count('('), t.count(')'); so, sc = t.count('['), t.count(']')
        hide = (s.get('skipParens') and (depth > 0 or t.startswith('('))) or (s.get('skipBrackets') and (sq > 0 or t.startswith('[')))
        depth = max(depth + o - c, 0); sq = max(sq + so - sc, 0)
        if hide or (s.get('skipUrls') and re.match(r'(https?:|www\.|doi:)', t.strip('(<'), re.I)): continue
        if s.get('skipBrackets'): t = re.sub(r'\[[\d,\s\u2013-]+\]', '', t)
        core = t.strip('.,;:!?()[]"\'\u201c\u201d\u2018\u2019')
        if core.lower() in fix: t = t.replace(core, fix[core.lower()])
        if re.search(r'\w', t): say.append((i, t))
        elif say and re.match(r'[\u2014\u2013-]+$', t): say[-1] = (say[-1][0], say[-1][1] + ',')
    return say


# ---------- EPUB ----------
def html_paras(html):
    from bs4 import BeautifulSoup, XMLParsedAsHTMLWarning
    warnings.filterwarnings('ignore', category=XMLParsedAsHTMLWarning)
    s = BeautifulSoup(html, 'lxml')
    for t in s(['script', 'style', 'head', 'sup']): t.decompose()
    blocks = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'blockquote', 'dd', 'dt', 'pre', 'td', 'div']
    out = []
    for e in s.find_all(blocks):
        if e.find(blocks): continue
        w = cut(e.get_text(' ' if e.name == 'td' else '').split())
        if w: out.append(dict(k='h' if e.name[0] == 'h' else 'p', w=[[x] for x in w]))
    return out


def read_epub(path):
    from bs4 import BeautifulSoup
    z = zipfile.ZipFile(path); xml = lambda n: BeautifulSoup(z.read(n), 'xml')
    opf = xml('META-INF/container.xml').find('rootfile')['full-path']; o = xml(opf); base = posixpath.dirname(opf)
    full = lambda h, b=base: posixpath.normpath(posixpath.join(b, unquote(h.split('#')[0])))
    items = {i['id']: i for i in o.find_all('item')}
    names = {}
    for i in items.values():
        if i.get('media-type') == 'application/x-dtbncx+xml':
            for n in xml(full(i['href'])).find_all('navPoint'):
                names.setdefault(full(n.find('content')['src'], posixpath.dirname(full(i['href']))), n.find('text').get_text(strip=True))
        elif 'nav' in (i.get('properties') or '').split():
            for a in xml(full(i['href'])).find_all('a', href=True):
                names.setdefault(full(a['href'], posixpath.dirname(full(i['href']))), a.get_text(' ', strip=True))
    secs = []
    for r in o.find_all('itemref'):
        f = full(items[r['idref']]['href']); ps = html_paras(z.read(f))
        if not ps: continue
        if f in names or not secs:
            h = next((' '.join(w[0] for w in p['w']) for p in ps if p['k'] == 'h'), None)
            secs.append(dict(title=names.get(f) or h or 'Opening pages', paras=ps))
        else: secs[-1]['paras'] += ps
    t, a = o.find('title'), o.find('creator')
    return dict(title=t.get_text(strip=True) if t else os.path.basename(path), author=a.get_text(strip=True) if a else '', kind='epub', sections=secs)


def write_epub(out, uid, title, author, secs, cover=None):
    '''Save sections as an EPUB 3 file that any e-reader can open.'''
    import time; from html import escape as x
    page = lambda t, body: f'<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>{x(t)}</title></head><body>{body}</body></html>'
    tag = lambda p: f'<{"h2" if p["k"] == "h" else "p"}>{x(join(w[0] for w in p["w"]))}</{"h2" if p["k"] == "h" else "p"}>'
    img = cover and ('cover.png', 'image/png') if (cover or b'')[:4] == b'\x89PNG' else ('cover.jpg', 'image/jpeg'); n = range(len(secs))
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('mimetype', 'application/epub+zip', zipfile.ZIP_STORED)
        z.writestr('META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
        z.writestr('book.opf', f'<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">lesandi-{uid}</dc:identifier><dc:title>{x(title)}</dc:title><dc:language>en</dc:language>'
                   + (f'<dc:creator>{x(author)}</dc:creator>' if author else '') + f'<meta property="dcterms:modified">{time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'
                   + (f'<item id="cover" href="{img[0]}" media-type="{img[1]}" properties="cover-image"/>' if cover else '') + ''.join(f'<item id="s{i}" href="s{i}.xhtml" media-type="application/xhtml+xml"/>' for i in n) + '</manifest><spine>' + ''.join(f'<itemref idref="s{i}"/>' for i in n) + '</spine></package>')
        z.writestr('nav.xhtml', page(title, '<nav epub:type="toc"><ol>' + ''.join(f'<li><a href="s{i}.xhtml">{x(secs[i]["title"])}</a></li>' for i in n) + '</ol></nav>'))
        if cover: z.writestr(img[0], cover)
        for i in n: z.writestr(f's{i}.xhtml', page(secs[i]['title'], ''.join(map(tag, secs[i]['paras']))))


# ---------- Obsidian ----------
def md_paras(s):
    s = re.sub(r'\A---\n.*?\n---\n', '', s.replace('\r\n', '\n'), flags=re.S)
    s = re.sub(r'```.*?```|%%.*?%%|<!--.*?-->', '\n\n', s, flags=re.S)
    s = re.sub(r'!\[\[[^\]]*\]\]|!\[[^\]]*\]\([^)]*\)', '', s)
    s = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]|]*)\]\]', lambda m: m[1].split('/')[-1].replace('#', ' '), s)
    s = re.sub(r'\[([^\]]+)\]\([^)]*\)', r'\1', s)
    s = re.sub(r'\[\^[^\]]+\]:?|(?m:^\^[\w-]+$)|\s\^[\w-]+$|<[^>\n]+>', '', s)
    out, buf = [], []
    def flush():
        w = re.sub(r'\*\*|__|~~|==|`|(?<!\w)[*_](?=\S)|(?<=\S)[*_](?!\w)', '', ' '.join(buf)).split(); w = cut(w)
        if w: out.append(dict(k='p', w=[[x] for x in w]))
        buf.clear()
    for line in s.split('\n'):
        line = re.sub(r'^\s*(>\s?)+', '', line); line = re.sub(r'^\s*\[!\w+\][-+]?\s*', '', line)
        h = re.match(r'^(#{1,6})\s+(.*)', line)
        if h:
            flush(); buf.append(h[2]); flush()
            if out: out[-1]['k'] = 'h'
        elif not line.strip() or re.match(r'^\s*([-*_]\s*){3,}$|^\s*\|?[\s:|-]+\|[\s:|-]*$', line): flush()
        elif re.match(r'^\s*([-*+]|\d+[.)])\s+', line): flush(); buf.append(re.sub(r'^\s*[-*+]\s+(\[.\]\s+)?', '', line))
        elif line.lstrip().startswith('|'): flush(); buf.append(', '.join(c.strip() for c in line.strip().strip('|').split('|') if c.strip()))
        else: buf.append(line)
    flush()
    return out


def read_notes(path):
    files = [path] if os.path.isfile(path) else [os.path.join(r, f) for r, ds, fs in os.walk(path) if '.obsidian' not in r for f in fs if f.endswith('.md')]
    stem = lambda f: os.path.splitext(os.path.basename(f))[0]
    toc = next((f for f in files if re.search(r'\bcontents\b', stem(f), re.I)), None)   # follow the order of the contents note
    links = re.findall(r'\[\[([^\]|#]+)', open(toc, encoding='utf8', errors='replace').read()) if toc else []
    rank = {}
    for l in links: rank.setdefault(l.strip().split('/')[-1].lower(), len(rank))
    files.sort(key=lambda f: (0 if f == toc else 1, rank.get(stem(f).lower(), len(rank)), natural(os.path.relpath(f, path))))
    secs = []
    for f in files:
        ps = md_paras(open(f, encoding='utf8', errors='replace').read())
        if ps: secs.append(dict(title=stem(f), paras=ps))
    return dict(title=re.sub(r'^\d+\.\s*', '', stem(path) if os.path.isfile(path) else os.path.basename(path.rstrip('/\\'))), author='', kind='notes', sections=secs)


def split_long(secs, limit=5000):
    """Keep chapters a size the reader can draw quickly; cut before a heading when one is near."""
    out = []
    for s in secs:
        parts, cur, n = [], [], 0
        for p in s['paras']:
            if cur and (n > limit or (n > limit * .6 and p['k'] == 'h')): parts.append(cur); cur, n = [], 0
            cur.append(p); n += len(p['w'])
        if cur: parts.append(cur)
        out += [dict(title=s['title'] + (f' (part {i + 1})' if len(parts) > 1 else ''), paras=c) for i, c in enumerate(parts)]
    return out


def read(path):
    e = os.path.splitext(path)[1].lower()
    b = read_pdf(path) if e == '.pdf' else read_epub(path) if e == '.epub' else read_notes(path)
    b['sections'] = split_long(b['sections']); return b


def read_apart(path):
    """Read a book in its own process so the window stays smooth."""
    import json, subprocess, sys
    r = subprocess.run([sys.executable.replace('pythonw', 'python'), '-X', 'utf8', os.path.abspath(__file__), path], capture_output=True, creationflags=0x08000000 | 0x4000 if os.name == 'nt' else 0)
    if r.returncode: raise RuntimeError(r.stderr.decode('utf8', 'replace').strip().splitlines()[-1])
    return json.loads(r.stdout)


if __name__ == '__main__':
    import json, sys
    out = sys.stdout; sys.stdout = sys.stderr; json.dump(read(sys.argv[1]), out)
