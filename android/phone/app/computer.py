"""The phone's side of link.py. A computer at home makes the speech, and the phone only plays it. When the computer does not answer, the phone makes the speech itself, with the same voice, if the model is on the phone."""
import hashlib, json, os, select, socket, subprocess, threading, time
from line import CALL, PORT, agree, give, offer, seal, take, unseal
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FILE = os.path.join(ROOT, 'data', 'computer.json')
AWAY = 'Your computer does not answer, and Sebastian is not on this phone yet.'
line = None; met = ''; off = 0; pause = 60; trying = threading.Event(); trying.set(); last = None


def known():
    """The computer this phone has met, or None."""
    try: return json.load(open(FILE, encoding='utf8'))
    except (OSError, ValueError): return None


def used():
    """The same, but only while it makes the speech. Connecting it is that choice, and This Device takes it back."""
    c = known(); return c if c and c.get('use') != 'phone' else None


def alone():
    """True when this phone cannot make Sebastian's speech itself, because his model is not here."""
    return not os.path.exists(os.path.join(ROOT, 'models', 'kokoro', 'model.onnx'))


def keep(c):
    json.dump(c, open(FILE + '.part', 'w', encoding='utf8')); os.replace(FILE + '.part', FILE)


def dial(at, wait=1.5):
    """A line to the first of these addresses that answers."""
    L = {}
    for a in at:
        s = socket.socket(); s.setblocking(False); s.connect_ex((a, PORT)); L[s] = a
    end = time.time() + wait; got = None
    while L and not got and time.time() < end:
        _, w, x = select.select([], list(L), list(L), max(0, end - time.time()))
        for s in {*w, *x}:
            if not got and not s.getsockopt(socket.SOL_SOCKET, socket.SO_ERROR): got = s
            else: s.close()
            L.pop(s)
    for s in L: s.close()
    if got: got.setblocking(True); got.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
    return got


def find(want=None, wait=1.2):
    """Computers on the same network that help phones: {number: address}."""
    out = {}
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as u:
        u.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1); end = time.time() + wait
        try:
            for _ in range(2): u.sendto(CALL, ('255.255.255.255', PORT))
            while (t := end - time.time()) > 0 and want not in out: u.settimeout(t); b, (a, _) = u.recvfrom(256); out[str(json.loads(b)['id'])] = a
        except (OSError, ValueError, KeyError, TypeError): pass
    return out


def ask(s, c, head, blob=b'', wait=8):
    s.settimeout(wait); key = bytes.fromhex(c['key']); b = seal(key, head, blob); give(s, b'S' + bytes.fromhex(c['phone']) + b); a = take(s)
    if not a: raise PermissionError('The computer does not know this phone any more.')
    return unseal(key, a, b[:16])


def reach(c):
    """Opens the line in the background, so that reading never waits for a computer that is not there."""
    global line, off, pause
    try:
        line = dial(c['at']) or dial([a for a in [find(c['id']).get(c['id'])] if a]); off = time.time() + pause; pause = 60 if line else min(pause * 2, 480)
    finally: trying.set()


def call():
    global line, met, off, pause
    c = used(); key = c['key'] if c else ''
    if key != met:                                                      # a new computer, or none any more
        met = key; off = 0; pause = 60
        if line: line.close(); line = None
    if not c: return
    if not line and trying.is_set() and (time.time() > off or alone()): trying.clear(); threading.Thread(target=reach, args=(c,), daemon=True).start()
    if not line: trying.wait(5 if alone() else .6)                      # at home it takes a few hundredths of a second. Without the model here, the computer is the only one who can speak
    return c


def say(out, units, pack, gap):
    """Finished speech from the computer, or None when the phone makes it."""
    r = fetch(out, units, pack, gap)
    if not r and alone(): raise RuntimeError(AWAY)
    return r


def fetch(out, units, pack, gap):
    global line, off
    for fresh in (False, True):                                         # a line that was quiet for long may be gone without a word: one new try
        c = call()
        if not c or not line: return None
        raw = pack.tobytes(); head = dict(do='say', units=units, gap=gap, pack=hashlib.sha256(raw).hexdigest()); wait = 6 + sum(len(''.join(u)) for u in units) / 20
        try:
            r, sound = ask(line, c, head, wait=wait)
            if r.get('need'): r, sound = ask(line, c, head, raw, wait)
            with open(out + '.part', 'wb') as f: f.write(sound)
            os.replace(out + '.part', out); return dict(r, by='computer')
        except (OSError, ValueError) as e: print('computer:', type(e).__name__, e, flush=True); line.close(); line = None; off = time.time() + 60 if fresh or isinstance(e, (TimeoutError, PermissionError)) else 0
        if off: return None


# ---------- the options page ----------
def name():
    try: return subprocess.run(['getprop', 'ro.product.model'], capture_output=True, text=True, timeout=3).stdout.strip() or 'Phone'
    except OSError: return 'Phone'


def meet(code, at=None):
    """The first meeting, with the code from the computer's screen."""
    places = [at] if at else list(find().values())
    for a in places:
        s = dial([a], 4)
        if not s: continue
        with s:
            s.settimeout(8); x, mine = offer(code); give(s, b'C' + mine); b = take(s)
            if not b: raise RuntimeError('The computer shows no code. Open Options, Voice there.')
            key = agree(x, mine, b, True); b = seal(key, dict(phone=name())); give(s, b); a2 = take(s)
            if not a2: raise RuntimeError('The code is not right. Look at the computer again.')
            c, _ = unseal(key, a2, b[:16]); return keep(dict(c, at=list(dict.fromkeys([a, *c['at']]))))
    raise RuntimeError('The computer was not found.')


def status(ping=False):
    c = known(); ok = None
    if c and ping:
        s = dial(c['at']) or dial([a for a in [find(c['id']).get(c['id'])] if a]); ok = 'no'
        if s:
            with s:
                try: r, _ = ask(s, c, dict(do='hello')); at = list(dict.fromkeys([s.getpeername()[0], *r['at']])); ok = 'yes'; c = known() or c; at != c['at'] and keep(dict(c, at=at))
                except PermissionError: ok = 'forgotten'
                except (OSError, ValueError): pass
    return dict(computer=c and c['computer'], use='computer' if used() else 'phone', ok=ok, last=last)


def hook(server, speech):
    """The page asks here. Every finished sentence tells who made it, and the computer's Sebastian needs no download on the phone."""
    packs = speech.packs; plain, run, here, state = server.api, speech.E.run, packs.here, packs.status
    packs.here = lambda kind, voice: here(kind, voice) or voice == 'sebastian' and bool(used())
    packs.status = lambda: dict(state(), lent=['sebastian'] if used() else [])
    def api(method, parts, query, body):
        if parts[0] != 'link': return plain(method, parts, query, body)
        if body and body.get('code'): meet(body['code'], body.get('at'))
        if body and body.get('use') and known(): keep(dict(known(), use=body['use']))
        if body and body.get('bye'):
            c = known(); s = c and dial(c['at'])
            if s:
                try: ask(s, c, dict(do='bye'))
                except (OSError, ValueError): pass
                s.close()
            if c: os.remove(FILE)
        return status('ping' in query)
    def told(j):
        global last
        try: r = run(j)
        except RuntimeError as e:
            if AWAY not in str(e): raise
            if 'prep' in j: speech.E.pause()                            # a book that is being prepared waits for the computer
            raise RuntimeError(AWAY)
        if j['op'] == 'say' and j['voice'].get('engine') == 'kokoro': last = r.get('by') or 'phone'
        return r
    server.api = api; speech.E.run = told
