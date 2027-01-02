"""Speech for the phone, made by this computer. The phone sends the sounds of one sentence and gets the finished speech back.
They meet once, with a code of six digits. The phone's side is computer.py."""
import hashlib, json, os, secrets, socket, socketserver, threading, time
import store
from line import CALL, PORT, agree, give, offer, seal, take, unseal
desk = None; work = None; error = ''; net = {}; packs_of = {}; used = 0; busy = threading.Lock(); door = threading.Lock(); code = ''; shown = 0; misses = 0; seen = {}


def book():
    """What this computer remembers: whether it helps, its own number, and the phones it knows."""
    return store.get('link') or dict(on=False, id=secrets.token_hex(8), phones={})


def addresses():
    """Where this computer can be reached, the usual way out first."""
    out = []
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try: s.connect(('192.0.2.1', 9)); out.append(s.getsockname()[0])      # sends nothing; it only asks which way a message would leave
        except OSError: pass
    try: out += [a[4][0] for a in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)]
    except OSError: pass
    return [a for a in dict.fromkeys(out) if not a.startswith(('127.', '169.254.', '0.'))][:6]


def me(): return dict(id=book()['id'], computer=socket.gethostname(), at=addresses())


def voice():
    """The same small model as on the phone. It is loaded for the first sentence and let go five minutes after the last."""
    if not net:
        import onnxruntime as ort
        home = os.path.join(store.ROOT, 'models', 'phone'); o = ort.SessionOptions(); o.intra_op_num_threads = max(1, min(6, (os.cpu_count() or 2) // 2)); o.add_session_config_entry('session.intra_op.allow_spinning', '0')
        net['m'] = ort.InferenceSession(os.path.join(home, 'model.onnx'), o, providers=['CPUExecutionProvider']); net['ids'] = json.load(open(os.path.join(home, 'tokenizer.json'), encoding='utf8'))['model']['vocab']
    return net['m'], net['ids']


def make(head, blob):
    """One sentence. A voice is sent along only once; its fingerprint is enough after that."""
    global used
    import numpy as np, sound
    if blob:
        if len(packs_of) > 7: packs_of.clear()
        packs_of[hashlib.sha256(blob).hexdigest()] = np.frombuffer(blob, np.float32).reshape(-1, 1, 256)
    pack = packs_of.get(head['pack'])
    if pack is None: return dict(need=True), b''
    if os.name == 'nt': import ctypes; ctypes.windll.kernel32.SetThreadExecutionState(1)      # Windows counts again from zero before it goes to sleep
    with busy:
        out = os.path.join(store.DATA, 'phone.ogg'); used = time.time(); r = sound.quick(out, head['units'], *voice(), pack, head['gap']); used = time.time()
        return r, open(out, 'rb').read()


def answer(who, head, blob):
    seen[who] = time.time()
    if head['do'] == 'say': return make(head, blob)
    if head['do'] == 'bye': forget(who)
    return me(), b''


def forget(who):
    L = book(); L['phones'].pop(who, None); store.put('link', L)


def welcome(s, theirs):
    """A new phone. The door is open only while the code is on the screen, and every wrong code costs a second."""
    global code, misses
    with door:
        if not code or time.time() - shown > 15: return give(s, b'')
        x, mine = offer(code); key = agree(x, mine, theirs, False); give(s, mine); b = take(s)
        try: head, _ = unseal(key, b)
        except ValueError:
            time.sleep(1); misses += 1
            if misses % 5 == 0: code = ''
            return give(s, b'')
        L = book(); who = secrets.token_hex(8); own = secrets.token_hex(32); L['phones'][who] = dict(name=str(head['phone'])[:40], key=own); store.put('link', L); code = ''; seen[who] = time.time()
        give(s, seal(key, dict(me(), phone=who, key=own), about=b[:16]))


class Desk(socketserver.BaseRequestHandler):
    def handle(self):
        s = self.request; s.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1); s.settimeout(20)
        try:
            while True:
                b = take(s); s.settimeout(1800)                        # a phone that is reading stays on the line
                if b[:1] == b'C': s.settimeout(20); return welcome(s, b[1:])
                who = b[1:9].hex(); p = book()['phones'].get(who); b = b[9:]
                if not p or not book()['on']: return give(s, b'')      # not known here any more
                key = bytes.fromhex(p['key']); head, blob = unseal(key, b); give(s, seal(key, *answer(who, head, blob), about=b[:16]))
        except (OSError, ValueError): pass


class Server(socketserver.ThreadingTCPServer): daemon_threads = True; allow_reuse_address = os.name != 'nt'


def ear(u):
    """Answers a phone that looks for its computer, and lets the model go when it has nothing to do."""
    while desk:
        try:
            b, at = u.recvfrom(64)
            if b == CALL: u.sendto(json.dumps(dict(id=book()['id'])).encode(), at)
        except TimeoutError: pass
        except OSError:
            if u.fileno() < 0: return
            time.sleep(.1)
        if net and time.time() - used > 300 and busy.acquire(False): net.clear(); busy.release()


def start():
    global desk, error
    if desk or not book()['on']: return
    try: desk = Server(('', PORT), Desk); u = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); u.bind(('', PORT)); u.settimeout(20)
    except OSError as e: error = 'Another program uses the same connection. Restart the computer and try again.'; print('link:', e, flush=True); desk and desk.server_close(); desk = None; return
    error = ''; desk.ear = u; threading.Thread(target=desk.serve_forever, daemon=True).start(); threading.Thread(target=ear, args=(u,), daemon=True).start()


def stop():
    global desk
    d, desk = desk, None
    if d: d.shutdown(); d.server_close(); d.ear.close(); net.clear()


def api(body, task):
    """What the options show on the computer."""
    global work, code, shown
    import packs
    L = book()
    if 'on' in body:
        L['on'] = bool(body['on']); store.put('link', L)
        if not L['on']: stop()
        elif packs.ready('phone'): start()
        elif not work or work['done']:
            def go(tell):
                got = 0; total = sum(f[1] for f in packs.MODELS['phone']['files']); packs.stop = False
                def add(n, note=None): nonlocal got; got += n; tell(got / total)
                packs.fetch('phone', add); start()
            work = task('link', go)
    if body.get('forget'): forget(body['forget']); L = book()
    on = bool(desk)
    if on:
        shown = time.time()
        if not code: code = f'{secrets.randbelow(10 ** 6):06}'
    return dict(on=L['on'], open=on, here=packs.ready('phone'), part=work['part'] if work and not work['done'] else None, error=(work or {}).get('error') or error, code=code if on else '', at=addresses() if on else [],
                phones=[dict(id=k, name=p['name'], seen=seen.get(k)) for k, p in L['phones'].items()])
