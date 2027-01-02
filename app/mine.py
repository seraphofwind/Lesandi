"""What you keep and what you reach: the books and the trash, the notes of all books together, your own words with an English dictionary, and the days and milestones of the climbing plant."""
import itertools, json, math, os, re, sqlite3, time, zlib
from datetime import date
import store
store.q('create table if not exists words(word text primary key, data text, made real)')


def library():
    """The books, those in the trash, and how much you keep."""
    L = store.all_books(); M = marks()
    return dict(books=[b for b in L if not b.get('gone')], trash=sorted((b for b in L if b.get('gone')), key=lambda b: -b['gone']), notes=sum(m['kind'] == 'mark' for m in M), places=sum(m['kind'] != 'mark' for m in M), quote=quote(M), words=store.q('select count(*) from words')[0][0])


def marks():
    """Every highlight, note and bookmark, newest first."""
    title = {(b, n): t for b, n, t in store.q('select book,n,title from sections where book in (select book from marks)')}; live = {b['id'] for b in store.all_books() if not b.get('gone')}
    return [dict(json.loads(d), id=i, book=b, kind=k, at=(at := json.loads(a)), made=m, part=title.get((b, at['sec']), '')) for i, b, k, a, d, m in store.q('select id,book,kind,at,data,made from marks order by made desc') if b in live]


def quote(all_marks):
    """One of your highlights, another one each day."""
    L = [m for m in all_marks if m['kind'] == 'mark' and 30 < len(m.get('text') or '') < 420]
    return L[zlib.crc32(time.strftime('%Y%j').encode()) % len(L)] if L else None


def notes_file():
    """All notes as one text file that any app can open."""
    name = {b['id']: b for b in store.all_books()}; out = []; last = None
    for m in sorted(marks(), key=lambda m: (name[m['book']]['title'].lower(), m['at']['sec'], m['at']['chunk'])):
        b = name[m['book']]
        if b['id'] != last: last = b['id']; out.append(f"\n# {b['title']}" + (f"\n{b['author']}" if b.get('author') else ''))
        out.append(f"\n> {m.get('text', '')}" + (f"\n\n{m['note']}" if m.get('note') else '') + (f"\n\n*{m['part']}*" if m['part'] else ''))
    f = os.path.join(store.DATA, 'exports', 'Lesandi notes.md'); open(f, 'w', encoding='utf8').write('\n'.join(out).strip() + '\n'); os.startfile(os.path.dirname(f)); return {}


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


def words(body):
    w = body.get('word')
    if body.get('delete'): store.q('delete from words where word=?', w)
    elif w:
        old = store.q('select data,made from words where word=?', w); d = json.loads(old[0][0]) if old else {}; d.update(body['data']); store.q('insert or replace into words values(?,?,?)', w, json.dumps(d), old[0][1] if old else time.time())
    return [dict(json.loads(d), word=w, made=m) for w, d, m in store.q('select word,data,made from words order by made desc')]


# ---------- the climbing plant ----------
# When a milestone is reached. After the last one it goes on in steps of the number behind the colon.
STEPS = dict(books=((1, 2, 3, 5, 10, 20, 30, 50, 75, 100), 50), words=((1000, 10000, 50000, 100000, 250000, 500000, 1000000), 1000000), pages=((10, 50, 100, 250, 500, 1000), 1000), hours=((1, 5, 10, 25, 50, 100), 100),
             streak=((3, 7, 14, 30, 50, 100, 200, 365), 365), note=((1, 10, 50, 100), 0), word=((1, 10, 50, 100), 0))
PAGE = 275                                                              # words in one book page, as on the page Listening
on = lambda t: time.strftime('%Y-%m-%d', time.localtime(t))


def steps(kind): fixed, more = STEPS[kind]; return itertools.chain(fixed, itertools.count(fixed[-1] + more, more) if more else ())
def reached(kind, rows):
    """rows: day and how much there is by then. One day keeps only its biggest step."""
    want = steps(kind); n = next(want); out = {}
    for d, have in rows:
        while n and have >= n: out[d] = n; n = next(want, None)
    return [dict(day=d, kind=kind, n=n) for d, n in out.items()]


plain_patch = store.patch
def patch(b, **kw):
    """A book that is finished keeps the day, until it is read again."""
    if 'status' in kw and (kw['status'] == 'done') != ((store.meta(b) or {}).get('status') == 'done'): kw['finished'] = on(time.time()) if kw['status'] == 'done' else None
    return plain_patch(b, **kw)
store.patch = patch


def finished():
    """The days on which the finished books ended. Nobody noted it for the older ones: then it is the last day with that book, or the day it was last opened."""
    out = []
    for b in store.all_books():
        if b['status'] != 'done' or b.get('gone'): continue
        if not b.get('finished'): b['finished'] = store.q('select max(day) from heard where book=?', b['id'])[0][0] or on(b.get('opened') or b['added']); plain_patch(b['id'], finished=b['finished'])
        out.append(b['finished'])
    return sorted(out)
finished()


def climb():
    """Every day with listening since the first one, the day of each milestone, and the one that comes next: the one with the largest part done."""
    today = on(time.time()); D = store.q('select day,seconds,words from days where seconds>0 and day<=? order by day', today); grow = lambda i: zip((d[0] for d in D), itertools.accumulate(d[i] for d in D)); count = lambda L: ((min(d, today), i) for i, d in enumerate(L, 1))
    run = []; last = None
    for d, _, _ in D: n = date.fromisoformat(d).toordinal(); run.append((d, run[-1][1] + 1 if last == n - 1 else 1)); last = n
    words = list(grow(2)); ends = finished(); M = [*reached('books', count(ends)), *reached('words', words), *reached('pages', ((d, n / PAGE) for d, n in words)), *reached('hours', ((d, n / 3600) for d, n in grow(1))), *reached('streak', run),
                                *reached('note', count(on(m['made']) for m in reversed(marks()) if m['kind'] == 'mark')), *reached('word', count(on(t) for t, in store.q('select made from words order by made')))]
    best = max([n for _, n in run], default=0); now = run[-1][1] if run and date.fromisoformat(today).toordinal() - last < 2 else 0; total = words[-1][1] if words else 0; have = dict(books=len(ends), words=total, pages=total / PAGE, hours=sum(d[1] for d in D) / 3600, streak=now)
    part, kind, n = max((have[k] / n, k, n) for k in have for n in [next(s for s in steps(k) if s > (best if k == 'streak' else have[k]))])
    M.sort(key=lambda m: m['day']); return dict(next=dict(kind=kind, n=n, left=math.ceil(n - have[kind])) if part else None, start=min([d[0] for d in D[:1]] + [m['day'] for m in M[:1]] or [today]), today=today, days={d: [round(s), w] for d, s, w in D}, marks=M, perPage=PAGE)


def one_day(d):
    """Everything about one day: the books with their time, the hours, the voices, and what was noted and kept."""
    name = {b['id']: b for b in store.all_books()}; by = lambda k: store.q(f'select {k}, sum(seconds) from heard where day=? group by {k} order by 2 desc', d)
    books = [dict(id=i, seconds=s, **({k: name[i].get(k) for k in ('title', 'author', 'cover', 'gone')} if i in name else {}), finished=i in name and name[i].get('finished') == d) for i, s in by('book')]
    return dict(books=books, hours=by('hour'), voices=[v for v, _ in by('voice')], notes=[m for m in marks() if m['kind'] == 'mark' and on(m['made']) == d], words=[w for w, t in store.q('select word,made from words order by made') if on(t) == d])


ASK = dict(climb=lambda body: climb(), day=lambda body: one_day(body['day']), mean=lambda body: mean(body['word']), words=words, marks=lambda body: notes_file() if body.get('save') else marks())      # what the page asks: see server.py
