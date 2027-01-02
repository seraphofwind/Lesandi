"""Starts Lesandi on Android. The app around it (Core.java) starts this program, reads the lines that begin with @ and answers file choices on its input."""
import glob, json, os, queue, sys, threading, time
APP = os.path.dirname(os.path.abspath(__file__)); KEY = os.environ.pop('LESANDI_KEY'); answers = queue.Queue(); tell = lambda **m: print('@' + json.dumps(m), flush=True)


def listen():
    for line in sys.stdin: answers.put(json.loads(line))
    speech.E.stop = True; speech.E.sleep(); os._exit(0)                # the app is gone


import packs
# No phone can run the most human voices. The others come as smaller models that need no PyTorch: see more.py.
packs.MODELS.update(json.load(open(os.path.join(APP, 'models_phone.json')))); packs.NEED = {'sebastian': ('kokoro',), 'natural': ('phonon', 'phonon_voices'), 'quick': ('kokoro', 'quick_voices'), 'is': ('is',), 'nb': ('nb',), 'fi': ('fi',), 'suomi': ('supertonic',), 'zh': ('kokoro', 'zh', 'jieba')}
packs.gpu = lambda: dict(name='', gb=0, kind=None, gfx=None); packs.libs = lambda: ['cpu']; packs.LIB_GB = dict.fromkeys(packs.LIB_GB, 0)
import store, speech, server, shelf, computer
# Sebastian is the exception: a small copy of him, made for the Quick engine. It learned from the real one.
speech.VOICES[:] = [dict(v, engine='kokoro', kname='bm_sebastian', group='Most human', pack='sebastian', mb=packs.weight('kokoro')) for v in speech.VOICES if v['id'] == 'sebastian'] + [v for v in speech.VOICES if v['engine'] != 'vox']
chip = open('/proc/cpuinfo').read() if os.path.exists('/proc/cpuinfo') else ''      # the Natural voices need a chip from about 2018 or later
speech.VOICES += [] if 'asimd' in chip and not ('asimddp' in chip and 'asimdhp' in chip) else [dict(id='ph_' + k, name=n, about=a, engine='phonon', kname=k, group='Natural: ' + g, pack='natural', mb=packs.weight('phonon')) for k, n, a, g in json.load(open(os.path.join(APP, 'natural.json'), encoding='utf8'))]
# Ten more for Finnish, which has only Harri.
speech.VOICES[(at := [v['id'] for v in speech.VOICES].index('harri') + 1):at] = [dict(id='su_' + k.lower(), name=n, about=a, engine='supertonic', kname=k, lang='fi', group='Finnish', pack='suomi', mb=packs.weight('supertonic')) for k, n, a in json.load(open(os.path.join(APP, 'finnish.json'), encoding='utf8'))]
for f in glob.glob(os.path.join(packs.ROOT, 'models', 'kokoro', 'voices', '*.bin')):      # an older version of the app kept the Quick voices beside Sebastian
    if not f.endswith('bm_sebastian.bin'): q = os.path.join(packs.ROOT, 'models', 'quick_voices'); os.makedirs(q, exist_ok=True); os.replace(f, os.path.join(q, os.path.basename(f)))
for d in ('kokoro', 'quick_voices'):                                     # files from an older version of the app count too
    if not packs.left(d): open(os.path.join(packs.ROOT, 'models', d, 'ready'), 'w').close()
speech.SCRIPT.update(kokoro='more.py', piper='more.py', phonon='more.py', supertonic='more.py'); computer.hook(server, speech)
BOOKS = os.path.join(store.DATA, 'books'); os.makedirs(BOOKS, exist_ok=True)


class Window:
    """What server.py asks of its window, passed on to the app."""
    def create_file_dialog(self, kind, **_):
        while not answers.empty(): answers.get()
        tell(pick=kind); return answers.get()
    def toggle_fullscreen(self): tell(full=True)
    def restore(self): pass


def tint(t): store.put('bg', t['bg']); tell(tint=t['bg'], dark=bool(t['dark']))
server.window = Window(); server.tint = tint; server.fonts = lambda: []


awake = set()
def stay(why, on):
    """The phone may not sleep while a book is being prepared or voices are downloaded."""
    before = bool(awake); (awake.add if on else awake.discard)(why)
    if bool(awake) != before: tell(awake=bool(awake))
speech.keep_awake = lambda on: stay('book', on)
get_voices = packs.install
def install(*a):
    stay('voices', True)
    try: get_voices(*a)
    finally: stay('voices', False)
packs.install = install
book_task = server.task
def task(name, do):
    """Many books at once take some minutes."""
    def go(part):
        stay(name, True)
        try: return do(part)
        finally: stay(name, False)
    return book_task(name, go if name == 'add' else do)
server.task = task


since = time.time()
def share(folder):
    """A finished MP3 or EPUB goes to the phone's Downloads."""
    global since
    for e in sorted(os.scandir(folder), key=lambda e: e.stat().st_mtime):
        if e.stat().st_mtime > since: since = e.stat().st_mtime; tell(save=e.path)
os.startfile = share


forget = store.remove
def remove(b):
    """Books on the phone are copies made by the app, so they go with the book."""
    path = (store.q('select path from books where id=?', b) or [['']])[0][0]; forget(b)
    if path.startswith(BOOKS + os.sep):
        import shutil
        shutil.rmtree(path, ignore_errors=True) if os.path.isdir(path) else os.path.exists(path) and os.remove(path)
store.remove = remove


answer = server.H.handle_any
def checked(self):
    """Other apps on the phone can reach this address too, so every request must carry the key that only our own page has."""
    if f'key={KEY}' in (self.headers.get('Cookie') or ''): return answer(self)
    self.close_connection = True; self.send(403, b'', 'text/plain')
server.H.do_GET = server.H.do_POST = server.H.do_DELETE = checked


if __name__ == '__main__':
    threading.Thread(target=listen, daemon=True).start()
    try: server.serve()
    except OSError: server.PORT = 0; s = server.serve(); server.PORT = s.server_address[1]      # another app has our usual number
    tell(ready=server.PORT); speech.tidy(float(server.settings().get('cacheGb', 1)))
    time.sleep(20); shelf.tidy_covers()
    while True: time.sleep(3600)
