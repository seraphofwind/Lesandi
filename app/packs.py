"""Voices are not part of the program. This downloads them from their makers: Hugging Face, PyTorch, AMD and PyPI."""
import collections, hashlib, json, os, re, shutil, subprocess, sys, tarfile, threading, time, urllib.request, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.join(ROOT, 'engine'); TMP = os.path.join(ROOT, 'downloads'); MODELS = json.load(open(os.path.join(HERE, 'models.json')))
NEED = {'studio': ('align', 'llama', 's2'), 'human': ('align', 'VoxCPM2'), 'sebastian': ('phone',), 'quick': ('align', 'kokoro'), 'is': ('align', 'is'), 'nb': ('align', 'nb'), 'fi': ('align', 'fi'), 'zh': ('align', 'kokoro', 'zh', 'jieba')}
LIGHT = {'sebastian': 'phone'}                                         # a group that needs no PyTorch, and its model. Your own phone can use the same one: see link.py
SOURCE = os.path.isdir(os.path.join(ROOT, 'runtime'))                 # running from source: its own Python already has PyTorch
TORCH = dict(cpu=['--index-url', 'https://download.pytorch.org/whl/cpu', 'torch==2.15.0', 'torchaudio==2.11.0'],
             nvidia=['--index-url', 'https://download.pytorch.org/whl/cu132', '--extra-index-url', 'https://download.pytorch.org/whl/cpu', 'torch==2.15.0+cu132', 'torchaudio==2.11.0+cpu'],
             amd=['--no-deps', '--index-url', 'https://stable.repo.amd.com/rocm/whl-next/', 'torch==2.15.0+rocm10.2.0', 'torchaudio==2.11.1+rocm10.2.0', 'rocm-bootstrap==0.3.0', 'rocm-sdk-core==10.2.0', 'rocm-sdk-libraries==10.2.0',
                  'rocm-sdk-device-{gfx}==10.2.0', 'amd-torch-device-{gfx}==2.15.0+rocm10.2.0'])
FAMILY = {'gfx110': 'gfx110x', 'gfx120': 'gfx12-0'}                   # AMD keeps some parts per family of cards
LIB_GB = dict(cpu=.4, nvidia=2.4, amd=1.9)                            # about, only for showing progress and sizes
AMD = [(r'RX 9070', 'gfx1201'), (r'RX 9060', 'gfx1200'), (r'RX 79\d0|W7[89]00', 'gfx1100'), (r'RX 7[78]00', 'gfx1101'), (r'RX 76\d0', 'gfx1102'), (r'RX 6[89]\d0', 'gfx1030'), (r'RX 67\d0', 'gfx1031')]
stop = False; proc = None; turns = collections.defaultdict(threading.Lock)
# What an installer already holds, by how the file names begin. The full one has seven voices, word timing and the processor engine, the small one only a light voice model. Running from source has neither.
SMALL = ['vincent', 'otis', 'danny', 'max', 'eleanor', 'martha', 'serena', 'iris', 'grace', 'edith']
SHIPPED = {'small': {'tiny': ('',)}, 'phone': {'tiny': ('',), 'kokoro': ('tokenizer.json',)}, 'full': {'align': ('',), 'kokoro': ('config.json', 'kokoro-v1_0.pth', 'voices/am_michael.pt', 'voices/bm_george.pt', 'voices/af_heart.pt'), 'is': ('is_IS-bui',), 'nb': ('no_NO-talesyntese',), 'fi': ('fi_FI-harri',), 'zh': ('zm_yunxi.pt',), 'jieba': ('',)}}
try: EDITION = open(os.path.join(ROOT, 'models', 'shipped')).read().strip()
except OSError: EDITION = ''
OWN = dict(full=['michael', 'george', 'heart', 'bui', 'lars', 'harri', 'zm_yunxi'], small=['tiny_' + n for n in SMALL], phone=['tiny_' + n for n in SMALL]).get(EDITION, [])


def gpu():
    """The best graphics card: {name, gb, kind, gfx}. kind is None when the human voices cannot use it."""
    import winreg
    best = dict(name='', gb=0, kind=None, gfx=None)
    for i in range(20):
        try: k = winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r'SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}\%04d' % i)
        except OSError: continue
        try: name = winreg.QueryValueEx(k, 'DriverDesc')[0]; gb = winreg.QueryValueEx(k, 'HardwareInformation.qwMemorySize')[0] / 2**30
        except OSError: continue
        gfx = next((g for p, g in AMD if re.search(p, name)), None)
        kind = 'nvidia' if 'NVIDIA' in name.upper() else 'amd' if gfx else None
        if gb < 9.5: kind = None
        if (bool(kind), gb) > (bool(best['kind']), best['gb']): best = dict(name=name, gb=round(gb), kind=kind, gfx=gfx)
    return best


def fits(g):
    """How well each group runs on this computer: good, slow or no. Groups that are not named here run on any computer."""
    n = g['gb']                                                         # the studio model is 6 GB. It uses the card as far as it goes, and normal memory for the rest. Measured: 0.9 s of speech per second on an RX 7700 XT with 12 GB. The other limits are estimates from that
    return dict(human='good' if g['kind'] else 'no', studio='good' if n >= 15 else 'slow' if n >= 6 else 'no')


def libs(): return [k for k in ('amd', 'nvidia', 'cpu') if os.path.exists(os.path.join(LIB, k, 'ready'))]
def lib():
    """Folder with PyTorch for the voice engine, or None."""
    return None if SOURCE or not libs() else os.path.join(LIB, libs()[0])
def ready(d): return os.path.exists(os.path.join(ROOT, 'models', d, 'ready'))
def have(kind):
    return all(map(ready, NEED[kind])) and (SOURCE or kind in LIGHT or any(k != 'cpu' or kind != 'human' for k in libs()))


def here(kind, voice): return voice in OWN or have(kind)


def left(d):
    """Bytes of a voice model that are not on this computer yet."""
    at = lambda f: os.path.join(ROOT, 'models', d, *f[0].split('/'))
    return 0 if ready(d) else sum(f[1] for f in MODELS[d]['files'] if not (os.path.exists(at(f)) and os.path.getsize(at(f)) == f[1]))


def weight(d, name=''):
    """Size in MB of a voice model, or of its files that start with name."""
    return round(sum(f[1] for f in MODELS[d]['files'] if f[0].startswith(name)) / 1e6)


def status():
    g = gpu(); size = lambda d: 0 if EDITION == 'full' and d == 'align' else sum(f[1] for f in MODELS[d]['files']) / 1e9
    gb = lambda kind, l: round(sum(map(left, NEED[kind])) / 1e9 + (0 if SOURCE or kind in LIGHT or l in libs() or kind != 'human' and libs() else LIB_GB[l]), 3)
    kinds = {k: 'cpu' if k != 'human' else g['kind'] or 'amd' for k in NEED}
    return dict(source=SOURCE, fit=fits(g), full={k: round(sum(size(d) for d in NEED[k]) + (0 if k in LIGHT else LIB_GB[l]), 3) for k, l in kinds.items()}, have=[k for k in NEED if have(k)], own=OWN, gpu=g, size={k: gb(k, l) for k, l in kinds.items()}, free=round(shutil.disk_usage(ROOT).free / 1e9))


def check():
    if stop: raise RuntimeError('The download was cancelled.')


def fetch(d, tell):
    """One model from Hugging Face. Continues broken downloads and checks every file. Two parts of the app may ask for the same one, so the second waits."""
    with turns[d]: take(d, tell)


def take(d, tell):
    m = MODELS[d]; home = os.path.join(ROOT, 'models', d)
    for path, size, sha, *src in m['files']:
        f = os.path.join(home, *path.split('/')); os.makedirs(os.path.dirname(f), exist_ok=True); part = f + '.part'
        if os.path.exists(f) and os.path.getsize(f) == size: continue
        attempt = far = 0
        while attempt < 6:                                             # a big file may break many times, as long as it gets further each time
            at = os.path.getsize(part) if os.path.exists(part) else 0; attempt = 0 if at > far + 5e7 else attempt; far = max(far, at)
            if at > size: os.remove(part); at = 0
            tell(at)
            try:
                if at < size:
                    q = urllib.request.Request(m.get('url') or f"https://huggingface.co/{m['repo']}/resolve/{m['rev']}/{src[0] if src else path}", headers={'User-Agent': 'Lesandi'} | ({'Range': f'bytes={at}-'} if at else {}))
                    with urllib.request.urlopen(q, timeout=30) as r:
                        if at and r.status != 206: tell(-at); at = 0
                        with open(part, 'ab' if at else 'wb') as o:
                            while b := r.read(1 << 18): o.write(b); at += len(b); tell(len(b)); check()
                h = hashlib.sha256() if len(sha) == 64 else hashlib.sha1(b'blob %d\0' % size)      # Hugging Face knows its small files by the mark that Git gives them
                with open(part, 'rb') as i:
                    while b := i.read(1 << 22): h.update(b); check()
                if h.hexdigest() == sha: os.replace(part, f); break
                if at >= size: os.remove(part)                        # damaged: take it again
            except OSError as e: err = e
            check(); tell(-at); time.sleep(1 + attempt * 2); attempt += 1
        else: raise RuntimeError('The download did not finish. Check your internet connection and try again.')
    if path.endswith('.tar.gz'):
        with tarfile.open(f) as z: z.extractall(home, filter='data')
    if path.endswith('.zip'):
        with zipfile.ZipFile(f) as z: z.extractall(home)
    open(os.path.join(home, 'ready'), 'w').close()


def pip(args, into, tell):
    global proc
    os.makedirs(os.path.join(TMP, 'tmp'), exist_ok=True)
    proc = subprocess.Popen([sys.executable.replace('pythonw', 'python'), '-m', 'pip', 'install', '--target', into, '--upgrade', '--only-binary', ':all:', '--no-input', '--disable-pip-version-check', '--no-warn-conflicts', '--retries', '8', '--progress-bar', 'raw', '--cache-dir', os.path.join(TMP, 'cache'), *args],
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf8', errors='replace', creationflags=0x08000000, env={**os.environ, 'TEMP': os.path.join(TMP, 'tmp'), 'TMP': os.path.join(TMP, 'tmp'), 'PIP_CONFIG_FILE': 'nul'})
    last = 0; tail = []
    for line in proc.stdout:
        m = re.match(r'Progress (\d+) of (\d+)', line)
        if m: n = int(m[1]); tell(max(n - last, 0)); last = n if n < int(m[2]) else 0
        else: last = 0; tail = (tail + [line.strip()])[-15:]; 'Installing collected' in line and tell(0, 'Unpacking. This takes a few minutes')
    if proc.wait(): check(); print('pip:', '\n'.join(tail), flush=True); raise RuntimeError('The voice engine could not be installed. Check your internet connection and free disk space, then try again.')


def install(kind, tell, sleep):
    """Download one group of voices. tell(part, note) shows progress. A download that breaks can go on later; a cancelled one leaves nothing behind."""
    global stop
    stop = False
    try: get(kind, tell, sleep)
    except RuntimeError:
        if stop: clear(kind)
        raise


def drop(d):
    """Delete one voice model, but never the parts that came with the app. True when it is gone."""
    home = os.path.join(ROOT, 'models', d); keep = SHIPPED.get(EDITION, {}).get(d)
    if not keep: shutil.rmtree(home, ignore_errors=True); return not os.path.exists(home)
    more = [os.path.join(home, *f[0].split('/')) for f in MODELS[d]['files'] if not f[0].startswith(keep)]
    gone = [f for f in more + [f + '.part' for f in more] + [os.path.join(home, 'ready')] * bool(more) if os.path.exists(f)]
    for f in gone:
        try: os.remove(f)
        except OSError: pass
    return not any(map(os.path.exists, gone))


def clear(kind):
    """Delete the unfinished parts of one group."""
    rest = [TMP] + [f for f in [os.path.join(LIB, k) for k in LIB_GB] if not os.path.exists(os.path.join(f, 'ready'))]; models = [d for d in (*NEED[kind], 'rocm') if not ready(d)]
    for _ in range(6):                                                 # a stopped program lets go of its files a moment later
        for f in rest: shutil.rmtree(f, ignore_errors=True)
        if all([drop(d) for d in models]) and not any(map(os.path.exists, rest)): break
        time.sleep(.5)


def get(kind, tell, sleep):
    g = gpu(); l = 'cpu' if kind != 'human' else g['kind']
    if not l: raise RuntimeError('This computer has no graphics card that can run the most human voices.')
    if kind != 'human' and libs(): l = libs()[0]                       # the bigger engine can do both
    need = status()['size'][kind]; free = shutil.disk_usage(ROOT).free / 1e9; room = need + 4 if kind == 'studio' else need * 2.5 + 1      # these files are not unpacked
    if free < room: raise RuntimeError(f'Not enough space. This needs about {room:.0f} GB free while installing, and the disk has {free:.0f} GB.')
    got = 0; total = need * 1e9 or 1; text = 'Starting'
    def add(n, note=None):
        nonlocal got, text
        got += n; text = note or text; tell(min(got / total, .99), f'{text}: {max(got, 0) / 1e9:.1f} of about {need:.1f} GB' if need >= .1 else f'{text}: {max(got, 0) / 1e6:.0f} of about {need * 1e3:.0f} MB')
    for d in NEED[kind]:
        if ready(d): continue
        text = 'Downloading the voices'; fetch(d, add)
    if not SOURCE and kind not in LIGHT and l not in libs():
        into = os.path.join(LIB, l); shutil.rmtree(into, ignore_errors=True); text = 'Downloading the voice engine'
        family = FAMILY.get((g['gfx'] or '')[:-1]) if l == 'amd' else None
        pip([a.format(gfx=g['gfx']) for a in TORCH[l]] + ([f'amd-torch-device-{family}==2.15.0+rocm10.2.0'] if family else []), into, add); check(); text = 'Downloading the rest'
        if l == 'amd':                                                 # AMD offers this small part only as source
            fetch('rocm', add); shutil.copytree(os.path.join(ROOT, 'models', 'rocm', 'rocm-10.2.0', 'src', 'rocm_sdk'), os.path.join(into, 'rocm_sdk'), dirs_exist_ok=True)
        pip(['--no-deps', '--index-url', 'https://pypi.org/simple', '-r', os.path.join(HERE, 'voices.txt')], into, add); check()
        open(os.path.join(into, 'ready'), 'w').close()
        sleep()                                                        # the old engine must let go of its files
        for k in libs():
            if k != l and not (EDITION == 'full' and k == 'cpu'): shutil.rmtree(os.path.join(LIB, k), ignore_errors=True)
    shutil.rmtree(TMP, ignore_errors=True)


def cancel():
    global stop
    stop = True
    if proc and proc.poll() is None: subprocess.run(['taskkill', '/PID', str(proc.pid), '/T', '/F'], capture_output=True, creationflags=0x08000000)


def remove(kind):
    """Free the space of one group. Parts the other group needs are kept."""
    if SOURCE: raise RuntimeError('Running from source: remove the folders yourself.')
    if kind in LIGHT and LIGHT[kind] in NEED[kind]:
        import link
        if link.book()['on']: raise RuntimeError('Your phone uses this voice too. Turn off “Make speech for my phone” first.')
    keep = {d for k in NEED if k != kind and have(k) for d in NEED[k]}
    for d in NEED[kind]:
        if d not in keep: drop(d)
    if EDITION == 'full':                                              # back to the engine that came with the app
        if kind == 'human': [shutil.rmtree(os.path.join(LIB, k), ignore_errors=True) for k in ('amd', 'nvidia')]
    elif kind not in LIGHT and not keep - {*LIGHT.values()}: shutil.rmtree(LIB, ignore_errors=True)
