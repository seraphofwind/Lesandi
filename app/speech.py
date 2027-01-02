"""Decides what the voice engine makes next: what you are hearing first, prepared chapters after that."""
import hashlib, json, os, re, subprocess, sys, threading, time
import books, store, packs
ROOT = store.ROOT; AUDIO = os.path.join(store.DATA, 'audio')
NARRATOR = "Every book is a conversation with someone who took the time to think. Settle in, take a breath, and let us begin."
NARRATORS = dict(en=NARRATOR, nb="Hver bok er en samtale med noen som tok seg tid til å tenke. Sett deg godt til rette, pust rolig, og la oss begynne.",
                 fi="Jokainen kirja on keskustelu jonkun kanssa, joka pysähtyi ajattelemaan. Asetu mukavasti, hengitä rauhassa, ja aloitetaan.", zh="每一本书，都是与一位用心思考的人的对话。请坐好，深呼吸，让我们开始吧。")
B = lambda i, n, d, **k: dict(id=i, name=n, about=d, **k)
VOICES = [B('warm_man', 'Arthur', 'Warm man, calm and deep', engine='vox', group='Most human: men'),
          B('british_man', 'Edmund', 'Older British man, thoughtful', engine='vox', group='Most human: men'),
          B('theodore', 'Theodore', 'Older American man, deep storyteller', engine='vox', group='Most human: men'),
          B('oliver', 'Oliver', 'Young British man, clear and friendly', engine='vox', group='Most human: men'),
          B('james', 'James', 'American man, confident and natural', engine='vox', group='Most human: men'),
          B('callum', 'Callum', 'Scottish man, warm and calm', engine='vox', group='Most human: men'),
          B('henry', 'Henry', 'Quiet man, soft and close', engine='vox', group='Most human: men'),
          B('walter', 'Walter', 'Elderly American man, a kind grandfather', engine='vox', group='Most human: men'),
          B('sebastian', 'Sebastian', 'British man, deep and elegant', engine='vox', group='Most human: men'),
          B('leo', 'Leo', 'Young American man, warm and relaxed', engine='vox', group='Most human: men'),
          B('declan', 'Declan', 'Irish man, soft storyteller', engine='vox', group='Most human: men'),
          B('jack', 'Jack', 'Australian man, easygoing and warm', engine='vox', group='Most human: men'),
          B('gentle_woman', 'Clara', 'Gentle woman, soft and close', engine='vox', group='Most human: women'),
          B('bright_woman', 'June', 'Bright woman, friendly', engine='vox', group='Most human: women'),
          B('rose', 'Rose', 'Older British woman, thoughtful', engine='vox', group='Most human: women'),
          B('vivian', 'Vivian', 'American woman, low and smooth', engine='vox', group='Most human: women'),
          B('grace', 'Grace', 'Calm woman, peaceful and steady', engine='vox', group='Most human: women'),
          B('nora', 'Nora', 'Irish woman, soft storyteller', engine='vox', group='Most human: women'),
          B('ivy', 'Ivy', 'Young British woman, clear and elegant', engine='vox', group='Most human: women'),
          B('ruth', 'Ruth', 'Older American woman, kind and slow', engine='vox', group='Most human: women'),
          B('maya', 'Maya', 'American woman, confident and natural', engine='vox', group='Most human: women'),
          B('matilda', 'Matilda', 'Australian woman, bright and friendly', engine='vox', group='Most human: women'),
          B('isla', 'Isla', 'Scottish woman, soft and clear', engine='vox', group='Most human: women'),
          B('margaret', 'Margaret', 'Mature British woman, patient teacher', engine='vox', group='Most human: women'),
          B('sophie', 'Sophie', 'Young American woman, quiet and close', engine='vox', group='Most human: women'),
          B('michael', 'Michael', 'American man, light and quick', engine='kokoro', kname='am_michael', group='Quick: men'),
          B('fenrir', 'Finn', 'Strong young American man', engine='kokoro', kname='am_fenrir', group='Quick: men'),
          B('puck', 'Puck', 'Playful American man', engine='kokoro', kname='am_puck', group='Quick: men'),
          B('george', 'George', 'British man', engine='kokoro', kname='bm_george', group='Quick: men'),
          B('fable', 'Fable', 'British man', engine='kokoro', kname='bm_fable', group='Quick: men'),
          B('lewis', 'Lewis', 'British man, simpler sound', engine='kokoro', kname='bm_lewis', group='Quick: men'),
          B('daniel', 'Daniel', 'British man, simpler sound', engine='kokoro', kname='bm_daniel', group='Quick: men'),
          B('onyx', 'Onyx', 'American man, simpler sound', engine='kokoro', kname='am_onyx', group='Quick: men'),
          B('echo', 'Echo', 'American man, simpler sound', engine='kokoro', kname='am_echo', group='Quick: men'),
          B('eric', 'Eric', 'American man, simpler sound', engine='kokoro', kname='am_eric', group='Quick: men'),
          B('liam', 'Liam', 'American man, simpler sound', engine='kokoro', kname='am_liam', group='Quick: men'),
          B('adam', 'Adam', 'American man, simplest sound', engine='kokoro', kname='am_adam', group='Quick: men'),
          B('santa', 'Santa', 'Santa Claus, just for fun', engine='kokoro', kname='am_santa', group='Quick: men'),
          B('heart', 'Hazel', 'Kind American woman, best of the quick voices', engine='kokoro', kname='af_heart', group='Quick: women'),
          B('bella', 'Bella', 'American woman, lively', engine='kokoro', kname='af_bella', group='Quick: women'),
          B('nicole', 'Nicole', 'American woman, close to a whisper', engine='kokoro', kname='af_nicole', group='Quick: women'),
          B('emma', 'Emma', 'British woman', engine='kokoro', kname='bf_emma', group='Quick: women'),
          B('aoede', 'Aoede', 'American woman', engine='kokoro', kname='af_aoede', group='Quick: women'),
          B('kore', 'Kore', 'American woman', engine='kokoro', kname='af_kore', group='Quick: women'),
          B('sarah', 'Sarah', 'American woman', engine='kokoro', kname='af_sarah', group='Quick: women'),
          B('nova', 'Nova', 'American woman', engine='kokoro', kname='af_nova', group='Quick: women'),
          B('alloy', 'Alloy', 'American woman', engine='kokoro', kname='af_alloy', group='Quick: women'),
          B('isabella', 'Isabella', 'British woman', engine='kokoro', kname='bf_isabella', group='Quick: women'),
          B('sky', 'Sky', 'American woman, simpler sound', engine='kokoro', kname='af_sky', group='Quick: women'),
          B('jessica', 'Jessica', 'American woman, simpler sound', engine='kokoro', kname='af_jessica', group='Quick: women'),
          B('river', 'River', 'American woman, simpler sound', engine='kokoro', kname='af_river', group='Quick: women'),
          B('alice', 'Alice', 'British woman, simpler sound', engine='kokoro', kname='bf_alice', group='Quick: women'),
          B('lily', 'Lily', 'British woman, simpler sound', engine='kokoro', kname='bf_lily', group='Quick: women'),
          B('rosa', 'Rósa', 'Woman', engine='piper', lang='is', model='is_IS-talromur-medium', sid=0, group='Icelandic'),
          B('bjartur', 'Bjartur', 'Man', engine='piper', lang='is', model='is_IS-talromur-medium', sid=1, group='Icelandic'),
          B('dilja', 'Diljá', 'Woman', engine='piper', lang='is', model='is_IS-talromur-medium', sid=2, group='Icelandic'),
          B('alfur', 'Álfur', 'Man', engine='piper', lang='is', model='is_IS-talromur-medium', sid=3, group='Icelandic'),
          B('bui', 'Búi', 'Man', engine='piper', lang='is', model='is_IS-bui-medium', sid=None, group='Icelandic'),
          B('steinn', 'Steinn', 'Man', engine='piper', lang='is', model='is_IS-steinn-medium', sid=None, group='Icelandic'),
          B('salka', 'Salka', 'Woman', engine='piper', lang='is', model='is_IS-salka-medium', sid=None, group='Icelandic'),
          B('ugla', 'Ugla', 'Woman', engine='piper', lang='is', model='is_IS-ugla-medium', sid=None, group='Icelandic'),
          B('henrik', 'Henrik', 'Man, deep and calm', engine='vox', lang='nb', group='Most human: Norwegian'),
          B('jonas', 'Jonas', 'Young man, clear and friendly', engine='vox', lang='nb', group='Most human: Norwegian'),
          B('solveig', 'Solveig', 'Woman, warm and calm', engine='vox', lang='nb', group='Most human: Norwegian'),
          B('liv', 'Liv', 'Young woman, bright and clear', engine='vox', lang='nb', group='Most human: Norwegian'),
          B('lars', 'Lars', 'Man', engine='piper', lang='nb', model='no_NO-talesyntese-medium', sid=None, group='Norwegian'),
          B('nb0', 'Kari', 'Woman', engine='piper', lang='nb', model='no_NO-nvcc-medium', sid=0, group='Norwegian'),
          B('nb1', 'Silje', 'Woman', engine='piper', lang='nb', model='no_NO-nvcc-medium', sid=1, group='Norwegian'),
          B('nb2', 'Magnus', 'Man', engine='piper', lang='nb', model='no_NO-nvcc-medium', sid=2, group='Norwegian'),
          B('nb3', 'Ingrid', 'Woman', engine='piper', lang='nb', model='no_NO-nvcc-medium', sid=3, group='Norwegian'),
          B('nb4', 'Nils', 'Man', engine='piper', lang='nb', model='no_NO-nvcc-medium', sid=4, group='Norwegian'),
          B('nb5', 'Sverre', 'Man', engine='piper', lang='nb', model='no_NO-nvcc-medium', sid=5, group='Norwegian'),
          B('nb6', 'Olav', 'Man', engine='piper', lang='nb', model='no_NO-nvcc-medium', sid=6, group='Norwegian'),
          B('nb7', 'Vidar', 'Man', engine='piper', lang='nb', model='no_NO-nvcc-medium', sid=7, group='Norwegian'),
          B('nb8', 'Astrid', 'Woman', engine='piper', lang='nb', model='no_NO-nvcc-medium', sid=8, group='Norwegian'),
          B('nb9', 'Marit', 'Woman', engine='piper', lang='nb', model='no_NO-nvcc-medium', sid=9, group='Norwegian'),
          B('eero', 'Eero', 'Man, deep and calm', engine='vox', lang='fi', group='Most human: Finnish'),
          B('mikael', 'Mikael', 'Young man, clear and friendly', engine='vox', lang='fi', group='Most human: Finnish'),
          B('aino', 'Aino', 'Woman, warm and calm', engine='vox', lang='fi', group='Most human: Finnish'),
          B('helmi', 'Helmi', 'Young woman, bright and clear', engine='vox', lang='fi', group='Most human: Finnish'),
          B('harri', 'Harri', 'Man', engine='piper', lang='fi', model='fi_FI-harri-medium', sid=None, group='Finnish'),
          B('wenxuan', 'Wenxuan', 'Man, deep and calm', engine='vox', lang='zh', group='Most human: Chinese'),
          B('zhiyuan', 'Zhiyuan', 'Young man, clear and friendly', engine='vox', lang='zh', group='Most human: Chinese'),
          B('jingyi', 'Jingyi', 'Woman, warm and calm', engine='vox', lang='zh', group='Most human: Chinese'),
          B('yutong', 'Yutong', 'Young woman, bright and clear', engine='vox', lang='zh', group='Most human: Chinese'),
          B('zf_xiaobei', 'Xiaobei', 'Woman', engine='kokoro', lang='zh', kname='zf_xiaobei', group='Chinese'),
          B('zf_xiaoni', 'Xiaoni', 'Woman', engine='kokoro', lang='zh', kname='zf_xiaoni', group='Chinese'),
          B('zf_xiaoxiao', 'Xiaoxiao', 'Woman', engine='kokoro', lang='zh', kname='zf_xiaoxiao', group='Chinese'),
          B('zf_xiaoyi', 'Xiaoyi', 'Woman', engine='kokoro', lang='zh', kname='zf_xiaoyi', group='Chinese'),
          B('zm_yunjian', 'Yunjian', 'Man', engine='kokoro', lang='zh', kname='zm_yunjian', group='Chinese'),
          B('zm_yunxi', 'Yunxi', 'Man', engine='kokoro', lang='zh', kname='zm_yunxi', group='Chinese'),
          B('zm_yunxia', 'Yunxia', 'Young boy', engine='kokoro', lang='zh', kname='zm_yunxia', group='Chinese'),
          B('zm_yunyang', 'Yunyang', 'Man', engine='kokoro', lang='zh', kname='zm_yunyang', group='Chinese')]
BIG = (('st_', 'Studio', 's2', 'Studio', 'studio'),)      # the same narrators, spoken by a stronger model: see studio.py
if packs.EDITION != 'phone':
    VOICES += [dict(v, id=i + v['id'], name=f"{v['name']} {n}", engine='big', model=m, group=v['group'].replace('Most human', g)) for i, n, m, g, _ in BIG for v in VOICES if v['engine'] == 'vox']
    VOICES.insert(next(i for i, v in enumerate(VOICES) if v['engine'] == 'kokoro'), B('small_sebastian', 'Sebastian', 'A small copy: British man, deep and elegant', engine='copy', kname='bm_sebastian', group='Small copy of Sebastian'))      # the phone has him as well: see phone.py
if packs.EDITION in ('small', 'phone'):
    VOICES += [B('tiny_' + k, n, d, engine='tiny', kname=k, group='Small and light') for k, n, d in zip(packs.SMALL, ('Vincent', 'Otis', 'Danny', 'Max', 'Eleanor', 'Martha', 'Serena', 'Iris', 'Hope', 'Edith'),
               ('Quiet man, like a museum guide', 'Deep, rumbling man', 'Cheerful man', 'Lively, energetic man', 'Serious woman, like a historian', 'Experienced woman, like a radio host', 'Gentle, calm woman', 'Quiet woman, like a museum guide', 'Soothing, kind woman', 'Soft older woman'))]
HELLO = dict(en='Hello. I can read your books to you, one clear sentence at a time.', **{'is': 'Halló. Ég get lesið bækurnar þínar fyrir þig, eina skýra setningu í einu.'},
             nb='Hei. Jeg kan lese bøkene dine for deg, én tydelig setning om gangen.', fi='Hei. Voin lukea kirjasi sinulle, yhden selkeän virkkeen kerrallaan.', zh='你好。我可以为你朗读书籍，一句一句，清清楚楚。')
for v in VOICES:
    v['pack'] = dict(vox='human', tiny='tiny', copy='sebastian').get(v['engine']) or dict(s2='studio').get(v.get('model')) or v.get('lang') or 'quick'      # which download it belongs to
    v['mb'] = packs.weight(dict(vox='VoxCPM2', kokoro='kokoro', tiny='tiny', copy='phone', big=v.get('model')).get(v['engine']) or v['lang'], v.get('model', ''))


def voices():
    mine = [dict(v, pack='human') for v in store.get('myvoices', [])]
    return VOICES + mine + [dict(v, id=i + v['id'], name=f"{v['name']} {n}", engine='big', model=m, pack=p) for i, n, m, _, p in BIG if mine and packs.have(p) for v in mine]
def listed():
    """The same for the list on the screen: the ones you made first, then voices on this computer, then those that would run well on it."""
    P = packs.status(); return sorted(voices(), key=lambda v: (v['group'] != 'Made by you', v['pack'] not in P['have'] and v['id'] not in P['own'], P['fit'].get(v['pack'], 'good') != 'good'))
def spec(vid):
    v = next((x for x in voices() if x['id'] == vid), VOICES[0])
    if v['engine'] in ('kokoro', 'phonon', 'supertonic', 'copy'): return dict(engine=v['engine'], id=v['id'], name=v['kname'], pack=v['pack'], lang=v.get('lang', 'en'))
    if v['engine'] == 'tiny': return dict(engine='tiny', id=v['id'], name=v['kname'], pack=v['pack'], lang='en')
    if v['engine'] == 'piper': return dict(engine='piper', id=v['id'], model=v['model'], sid=v['sid'], pack=v['pack'], lang=v['lang'])
    return dict(engine=v['engine'], model=v.get('model'), pack=v['pack'], ref=v.get('ref') or os.path.join(ROOT, 'app', 'voices', re.sub('^st_', '', v['id']) + '.wav'), text=NARRATORS[v.get('lang', 'en')], lang=v.get('lang', 'en'), **(dict(clip=v['clip']) if v.get('clip') else {}))


STORY = 20                                                          # the Voice quality that reads whole paragraphs
_breaths = (None, {})
def breath(b, sec, S, c):
    """The sentences that are spoken in one go with sentence c: (first, end). A paragraph, in even parts when it is long, together with its neighbours when it is short."""
    global _breaths
    have, at = _breaths
    if have is not S:
        C = S['chunks']; size = [sum(len(w[0]) + 1 for w in S['paras'][p]['w'][a:e]) for p, a, e in C]; out = []; i = 0
        while i < len(C):
            p = C[i][0]; j = next((k for k in range(i, len(C)) if C[k][0] != p), len(C)); total = sum(size[i:j]); goal = total / -(-total // 420); start = i; n = 0; mine = []
            for k in range(i, j):
                if n and n + size[k] / 2 > goal: mine.append((start, k)); start = k; n = 0
                n += size[k]
            mine.append((start, j)); q = C[i - 1][0]; plain = lambda p: S['paras'][p]['k'] != 'h'
            if i and len(mine) == 1 and plain(p) and plain(q) and sum(size[out[-1][0]:i]) + total <= 300: out[-1] = (out[-1][0], j)
            else: out += mine
            i = j
        at = {k: g for g in out for k in range(*g)}; _breaths = (S, at)
    return at[c]


def job(b, sec, c, s):
    """The engine job for one sentence, or None when the skip rules leave nothing to say."""
    S = store.section(b, sec)
    if not S or c >= len(S['chunks']): return None
    def say(c):
        p, a, e = S['chunks'][c]; para = S['paras'][p]
        return [] if s.get('skipHeadings') and para['k'] == 'h' else [(a + i, w) for i, w in books.spoken([w[0] for w in para['w'][a:e]], s, para, a)]
    me = say(c)
    if not me: return None
    v = spec(s.get('voice')); steps = int(s.get('steps', 10)) if v['engine'] == 'vox' else 0; cfg = float(s.get('cfg', 2.0)) if v['engine'] == 'vox' else 0
    words = [w for _, w in me]; name = v.get('name') or s.get('voice'); sign = lambda *what: hashlib.sha1(json.dumps([name, steps, cfg, *what]).encode()).hexdigest()[:20]
    j = dict(key=sign(words), op='say', voice=v, words=words, idx=[i for i, _ in me], steps=steps, cfg=cfg)
    if v['engine'] == 'big' or steps == STORY:
        near = {k: [w for _, w in say(k)] for k in range(*breath(b, sec, S, c))}; near = {k: w for k, w in near.items() if w}; parts = list(near.values()); C = S['chunks']
        for k, w in near.items():                                   # a line without an end mark, such as in a list, must not run into the next one
            if k + 1 in near and C[k + 1][0] != C[k][0] and not re.search(r'[.,;:!?\u2026\u3001\u3002\uff0c\uff1b\uff1a\uff01\uff1f]\W*$', w[-1]): w[-1] += '\u3002' if v.get('lang') == 'zh' else '.'
        keys = [sign(parts, n) for n in range(len(parts))]; j.update(key=keys[list(near).index(c)], parts=parts, keys=keys, outs=[os.path.join(AUDIO, k + '.ogg') for k in keys])
    return j


def ready(key):
    try: return json.load(open(os.path.join(AUDIO, key + '.json')))
    except (OSError, ValueError): return None


SCRIPT = dict(tiny='tiny.py', copy='copied.py', big='studio.py')                   # the program that speaks each kind of voice; engine.py does the rest
class Engine:
    def __init__(self):
        self.p = self.script = None; self.cv = threading.Condition(); self.wanted = []; self.extra = []; self.failed = {}; self.queue = []; self.soon = False; self.pace = 4.
        self.busy = None; self.last = time.time(); self.state = 'asleep'; self.stop = False; self.rate = {}
        for P in store.get('prep', []): self.queue.append(self.plan(P['book'], P['secs'], P['settings'], at=P['at'], bad=P['bad'], paused=True, whole=P['whole']))   # continue after a restart
        threading.Thread(target=self.loop, daemon=True).start()

    def start(self, v):
        if not packs.here(v.get('pack', 'human'), v.get('id')): raise RuntimeError('This voice is not downloaded yet. Open Options, Voice, Get voices.')
        script = SCRIPT.get(v.get('engine'), 'engine.py')
        if self.p and self.p.poll() is None and self.script == script: return
        self.sleep(); self.state = 'waking'; self.script = script; self.base = 99
        self.p = subprocess.Popen([sys.executable.replace('pythonw', 'python'), '-W', 'ignore', os.path.join(ROOT, 'app', script)], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                  stderr=open(os.path.join(store.DATA, 'engine.log'), 'w', encoding='utf8'), text=True, encoding='utf8', creationflags=0x08000000 if os.name == 'nt' else 0, env={**os.environ, 'LESANDI_LIB': packs.lib() or ''})
        if not self.p.stdout.readline(): raise RuntimeError('The voice engine did not start. Details are in data/engine.log')

    def sleep(self):
        """Give the graphics memory back."""
        if self.p:
            try: self.p.stdin.close(); self.p.wait(8)
            except Exception: self.p.kill()
        self.p = None; self.state = 'asleep'; self.vram = None

    def run(self, j):
        self.start(j.get('voice', {})); self.p.stdin.write(json.dumps({k: v for k, v in j.items() if k not in ('idx', 'done', 'result', 'prep')} | dict(id=j['key'])) + '\n'); self.p.stdin.flush()
        line = self.p.stdout.readline()
        if not line: self.p = None; raise RuntimeError('The voice engine stopped. It will restart on the next try.')
        r = json.loads(line)
        if not r['ok']: raise RuntimeError(r['error'])
        self.state = 'awake'; self.vram = r.get('vram'); return r

    def pick(self):
        while self.extra: return self.extra.pop(0)
        for j in self.wanted:
            if j['key'] not in self.failed and not ready(j['key']): return dict(j, out=os.path.join(AUDIO, j['key'] + '.ogg'))
        P = next((p for p in self.queue if not p['paused']), None)
        if not P: return None
        for _ in range(150):                                       # in small steps, so playing never waits for a long search
            if P['at'] >= len(P['list']): self.finish(P); return 'more'
            sec, c = P['list'][P['at']]; j = job(P['book'], sec, c, P['settings']); P['at'] += 1
            if P['at'] % 20 == 0: self.remember()
            if not j: continue
            store.q('insert or ignore into kept values(?,?)', j['key'], P['book'])
            if j['key'] not in self.failed and not ready(j['key']): return dict(j, prep=P, out=os.path.join(AUDIO, j['key'] + '.ogg'))
        return 'more'

    def plan(self, b, secs, settings, at=0, bad=0, paused=False, whole=False):
        todo = [(n, c) for n in secs for c in range(len((store.section(b, n) or dict(chunks=[]))['chunks']))]
        return dict(book=b, secs=secs, settings=settings, list=todo, at=at, bad=bad, paused=paused, whole=whole)

    def remember(self):
        store.put('prep', [{k: p[k] for k in ('book', 'secs', 'settings', 'bad', 'paused', 'whole')} | dict(at=max(p['at'] - 1, 0)) for p in self.queue])

    def finish(self, P):
        self.queue.remove(P); self.remember(); self.ended = dict(book=P['book'], whole=P['whole'], bad=P['bad'], why=next(iter(self.failed.values()), None), n=getattr(self, 'ended', {'n': 0})['n'] + 1)
        if P['whole'] and not P['bad']: store.patch(P['book'], ready=dict(sig=sig(P['settings']), voice=next((v['name'] for v in voices() if v['id'] == P['settings'].get('voice', VOICES[0]['id'])), '')))
        if not self.queue: self.soon = True                         # nothing left to make: free the graphics card at once

    def loop(self):
        while not self.stop:
            with self.cv:
                j = self.pick()
                keep_awake(any(not p['paused'] for p in self.queue))
                if j == 'more': continue
                if not j:
                    self.busy = None; self.cv.wait(2)
                    idle = float((store.get('settings') or {}).get('sleepAfter', 10)) * 60
                    if self.p and not self.extra and (self.soon and time.time() - self.last > 4 or idle and time.time() - self.last > idle): self.sleep()
                    continue
                self.busy = j['key']; self.soon = False
            try:
                r = self.run(j)
                if j['op'] == 'say':
                    many = r.get('many') or [r]; self.pace = .95 * self.pace + .05 * min(r['took'] / len(many), 15)
                    self.rate[j['voice']['engine']] = .8 * self.rate.get(j['voice']['engine'], r['dur'] / r['took']) + .2 * r['dur'] / r['took']
                    for k, x in zip(j.get('keys') or [j['key']], many): f = os.path.join(AUDIO, k + '.json'); json.dump(dict(dur=x['dur'], times=x['times'], score=x['score']), open(f + '.part', 'w')); os.replace(f + '.part', f)
                else: j['result'] = r
            except Exception as e: 
                self.failed[j['key']] = str(e); print('engine:', e, flush=True)
                if 'prep' in j: j['prep']['bad'] += 1
            self.last = time.time()
            v = getattr(self, 'vram', None) or 0; self.base = min(getattr(self, 'base', 99), v or 99)
            if v > self.base + 2.5: print('engine: memory grew, restarting', v, flush=True); self.sleep(); self.vram = None; self.base = 99   # AMD driver leak guard
            with self.cv: j.get('done') and j['done'].set(); self.cv.notify_all()

    def want(self, jobs):
        with self.cv:
            self.wanted = jobs
            for j in jobs[:1]: self.failed.pop(j['key'], None)
            self.cv.notify_all()

    def wait(self, key, timeout=180):
        end = time.time() + timeout
        with self.cv:
            while True:
                r = ready(key)
                if r: return r
                if key in self.failed: return dict(error=self.failed[key])
                if key not in [j['key'] for j in self.wanted]: return dict(moved=True)
                if time.time() > end: return dict(error='The voice took too long.')
                self.cv.wait(1)

    def special(self, j, timeout=240):
        j['done'] = threading.Event()
        with self.cv: self.extra.append(j); self.cv.notify_all()
        if not j['done'].wait(timeout): return dict(error='The voice took too long.')
        return j.get('result') or dict(error=self.failed.pop(j['key'], 'failed'))

    def prepare(self, b, secs, settings, whole=False):
        P = self.plan(b, secs, settings, whole=whole)
        with self.cv:
            self.failed.clear(); self.queue = [p for p in self.queue if not (p['book'] == b and (whole or p['secs'] == secs))]
            for p in self.queue: p['paused'] = False
            self.queue.append(P); self.remember(); self.cv.notify_all()

    def pause(self, paused=True, drop=None):
        with self.cv:
            self.queue = [p for p in self.queue if p['book'] != drop]
            for p in self.queue: p['paused'] = paused
            self.soon = paused or not self.queue; self.remember(); self.cv.notify_all()

    def status(self):
        q = [dict(book=p['book'], at=p['at'], total=len(p['list']), paused=p['paused'], whole=p['whole'], bad=p['bad'], left=(len(p['list']) - p['at']) * self.pace) for p in self.queue]
        return dict(state=self.state, busy=bool(self.busy), rate=self.rate, vram=getattr(self, 'vram', None), queue=q, ended=getattr(self, 'ended', None))


def sig(s):
    """The options that change the sound itself. Prepared speech fits only while these stay the same."""
    new = {k: s[k] for k, usual in dict(skipEdges=True, skipBraces=True, skipCites=True, skipNotes=True, skipTables=False).items() if s.get(k, usual) != usual}
    return json.dumps([s.get('voice', 'warm_man'), int(s.get('steps', 10)), float(s.get('cfg', 2.0)), s.get('pronounce') or {}] + [bool(s.get(k)) for k in ('skipBrackets', 'skipParens', 'skipUrls', 'skipHeadings')] + ([new] if new else []))


_awake = [None]
def keep_awake(on):
    """Stop Windows from sleeping while a book is being prepared. The screen may still turn off."""
    if os.name == 'nt' and _awake[0] != on:
        import ctypes; ctypes.windll.kernel32.SetThreadExecutionState(0x80000001 if on else 0x80000000); _awake[0] = on


def tidy(limit_gb):
    """Oldest audio goes first when the cache is over its limit."""
    kept = {k for k, in store.q('select key from kept')}            # prepared books are never thrown away
    fs = [(e.stat().st_mtime, e.stat().st_size, e.path) for e in os.scandir(AUDIO) if e.name.split('.')[0] not in kept]; total = sum(f[1] for f in fs)
    for t, n, p in sorted(fs):
        if total <= limit_gb * 1e9: break
        os.remove(p); total -= n
    return total


def export(b, n, s, tell):
    """One chapter as an MP3. Needs every sentence; makes the missing ones."""
    import numpy as np, soundfile as sf, re
    S = store.section(b, n); m = store.meta(b); safe = re.sub(r'[<>:"/\\|?*]+', ' ', f"{m['title'][:60]} - {n + 1:02d} {S['title'][:60]}").strip()
    f = os.path.join(store.DATA, 'exports', safe + '.mp3'); sr = None; out = None; last = None
    for c in range(len(S['chunks'])):
        j = job(b, n, c, s)
        if not j: continue
        if not ready(j['key']):
            E.extra.append(dict(j, out=os.path.join(AUDIO, j['key'] + '.ogg'), done=(ev := threading.Event())))
            with E.cv: E.cv.notify_all()
            ev.wait(240)
        if not ready(j['key']): continue
        w, r = sf.read(os.path.join(AUDIO, j['key'] + '.ogg'), dtype='float32')
        if out is None: sr = r; out = sf.SoundFile(f, 'w', sr, 1, format='MP3')
        p = S['chunks'][c][0]; gap = s.get('pauseParagraph', .6) if last is not None and p != last else s.get('pauseSentence', .25); last = p
        out.write(np.zeros(int(sr * gap), np.float32)); out.write(w); tell((c + 1) / len(S['chunks']))
    if out: out.close()
    return f


E = Engine()
