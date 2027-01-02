"""Word documents, FictionBook, web pages and Mobipocket books, in the same shape as in books.py. Runs in its own process, as books.py does."""
import json, os, re, sys, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import books
MORE = ('.docx', '.fb2', '.html', '.htm', '.mobi'); ALL = ('.pdf', '.epub', '.md', '.txt') + MORE
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
words = lambda t: [[x] for x in books.cut(t.split())]
stem = lambda f: os.path.splitext(os.path.basename(f))[0]


def chapters(paras, name):
    """A chapter begins at each heading. Headings that follow each other stay together."""
    out = []
    for p in paras:
        if not p['w']: continue
        if not out or p['k'] == 'h' and any(x['k'] == 'p' for x in out[-1]['paras']): out.append(dict(title=books.join(w[0] for w in p['w'])[:90] if p['k'] == 'h' else name, paras=[]))
        out[-1]['paras'].append(p)
    return out


def docx(path):
    from lxml import etree
    z = zipfile.ZipFile(path); xml = lambda n: etree.fromstring(z.read(n)) if n in z.namelist() else etree.Element('none'); names = {}; out = []
    for s in xml('word/styles.xml').iter(W + 'style'):
        n = s.find(W + 'name'); names[s.get(W + 'styleId')] = '' if n is None else n.get(W + 'val', '').lower()
    for p in xml('word/document.xml').iter(W + 'p'):
        if any(a.tag.endswith('}Fallback') for a in p.iterancestors()): continue      # a second copy for old programs
        s = p.find(f'{W}pPr/{W}pStyle'); text = ''.join(e.text or '' if e.tag == W + 't' else ' ' for e in p.iter(W + 't', W + 'tab', W + 'br'))
        out.append(dict(k='h' if s is not None and re.match(r'heading [1-3]$|title$', names.get(s.get(W + 'val'), '')) else 'p', w=words(text))); t = next(p.iterancestors(W + 'tbl'), None)
        if t is not None and any(len(r.findall(W + 'tc')) > 1 for r in t.findall(W + 'tr')): out[-1]['x'] = [[0, len(out[-1]['w']), 't']]
    about = {e.tag.split('}')[-1]: (e.text or '').strip() for e in xml('docProps/core.xml')}; return about.get('title', ''), about.get('creator', ''), out


def fb2(path):
    from lxml import etree
    r = etree.fromstring(open(path, 'rb').read(), etree.XMLParser(recover=True, huge_tree=True)); tag = lambda e: etree.QName(e).localname if isinstance(e.tag, str) else ''; out = []
    first = lambda e, n: next((x for x in e.iter() if tag(x) == n), None); text = lambda e: '' if e is None else ' '.join(''.join(e.itertext()).split())
    info = first(r, 'title-info'); who = None if info is None else first(info, 'author')
    for b in r:
        if tag(b) != 'body' or b.get('name') in ('notes', 'comments'): continue
        for e in b.iter():
            if tag(e) in ('p', 'v', 'subtitle', 'text-author'): out.append(dict(k='h' if any(tag(a) == 'title' for a in e.iterancestors()) else 'p', w=words(text(e))))
    return text(None if info is None else first(info, 'book-title')), '' if who is None else ' '.join(text(first(who, n)) for n in ('first-name', 'last-name')).strip(), out


def html(path):
    b = open(path, 'rb').read(); m = re.search(rb'<title[^>]*>(.*?)</title>', b, re.S | re.I); import html as h
    return ' '.join(h.unescape(m[1].decode('utf8', 'replace')).split()) if m else '', '', books.html_paras(b)


def read(path):
    e = os.path.splitext(path)[1].lower()
    if e not in MORE: return books.read(path)
    if e == '.mobi':                                                   # laid out in pages like a PDF, of which only the words are kept
        b = books.read_pdf(path); title, who, secs = b['title'], b['author'], b['sections']
        for s in secs: s['paras'] = [dict(p, w=[[w[0]] for w in p['w']]) for p in s['paras']]
    else: title, who, paras = (docx if e == '.docx' else fb2 if e == '.fb2' else html)(path); secs = chapters(paras, title or stem(path))
    if not secs: raise RuntimeError('There is no text in this file.')
    return dict(title=title or stem(path).replace('_', ' '), author=who, kind='epub', sections=books.split_long(secs))


if __name__ == '__main__':
    getattr(os, 'nice', int)(10)                                                        # a book that is being read aloud goes first
    out = sys.stdout; sys.stdout = sys.stderr; json.dump(read(sys.argv[1]), out)
