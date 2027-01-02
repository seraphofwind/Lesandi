"""Turns the Open English WordNet into one small file: words.db. w: 150 words at a time in the order of the alphabet, packed together, each with its meanings. f: irregular forms, such as geese and goose."""
import json, os, sqlite3, zipfile, zlib
URL = 'https://github.com/globalwordnet/english-wordnet/releases/download/2026-edition/english-wordnet-2026-json.zip'; SHA = '126d271824ccfb57a991bbdfdf4d73b2662bda54b461a010b1aed83eb2a04597'
KIND = dict(n='noun', v='verb', a='adjective', s='adjective', r='adverb')


def make(path, out):
    z = zipfile.ZipFile(path); entries, sets = {}, {}
    for n in z.namelist():
        if n.endswith('.json'): (entries if os.path.basename(n).startswith('entries') else sets).update(json.loads(z.read(n)))
    if os.path.exists(out): os.remove(out)
    d = sqlite3.connect(out); d.executescript('pragma page_size=4096; create table w(w text primary key, m blob); create table f(w text, b text, primary key(w, b)) without rowid'); words = {}
    for lemma, kinds in entries.items():
        for k, e in kinds.items():
            for form in e.get('form', []): d.execute('insert or ignore into f values(?,?)', (form.lower(), lemma.lower()))
            for i, s in enumerate(e['sense']):
                t = sets[s['synset']]; x = t.get('example') or ['']; x = x[0] if isinstance(x[0], str) else x[0].get('text', '')
                words.setdefault(lemma.lower(), []).append((i, not lemma.islower(), [KIND[k[0]], t['definition'][0], x, [m for m in t.get('members', []) if m != lemma][:3]]))
    L = sorted(words)
    for i in range(0, len(L), 150): d.execute('insert into w values(?,?)', (L[i], zlib.compress(json.dumps({w: [m for *_, m in sorted(words[w], key=lambda x: x[:2])][:6] for w in L[i:i + 150]}, ensure_ascii=False).encode(), 9)))
    d.commit(); d.execute('vacuum'); d.close()
