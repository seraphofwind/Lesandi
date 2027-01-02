"""How the phone and the computer talk: short messages over the home network, sealed with a key that only these two have."""
import hashlib, hmac, json, os, secrets, socket, struct
PORT = 4878; CALL = b'Lesandi?'; MAX = 1 << 21


# ---------- sealed messages ----------
def blend(key, nonce, data):
    n = len(data); return (int.from_bytes(data, 'big') ^ int.from_bytes(hashlib.shake_256(b'blend' + key + nonce).digest(n), 'big')).to_bytes(n, 'big')
def stamp(key, about, nonce, data): return hmac.digest(key, b'stamp' + about + nonce + data, 'sha256')


def seal(key, head, blob=b'', about=bytes(16)):
    """A message nobody else can read or change. An answer also carries the number of its question, so an old one cannot be used again."""
    nonce = os.urandom(16); data = blend(key, nonce, json.dumps(head).encode() + b'\n' + blob); return nonce + stamp(key, about, nonce, data) + data


def unseal(key, b, about=bytes(16)):
    nonce, mark, data = b[:16], b[16:48], b[48:]
    if not hmac.compare_digest(mark, stamp(key, about, nonce, data)): raise ValueError('wrong key')
    head, _, blob = blend(key, nonce, data).partition(b'\n'); return json.loads(head), blob


def give(s, b): s.sendall(struct.pack('>I', len(b)) + b)
def take(s):
    def read(n):
        b = bytearray()
        while len(b) < n:
            x = s.recv(min(n - len(b), 1 << 16))
            if not x: raise ConnectionError('closed')
            b += x
        return bytes(b)
    n, = struct.unpack('>I', read(4))
    if n > MAX: raise ValueError('too long')
    return read(n)


# ---------- the first meeting ----------
# Each side makes a secret number, and the code decides where both start (SPEKE). Someone who listens learns nothing, and someone who guesses has one try each time.
P = int('FFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD129024E088A67CC74020BBEA63B139B22514A08798E3404DDEF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7EDEE386BFB5A899FA5AE9F24117C4B1FE649286651ECE45B3DC2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F83655D23DCA3AD961C62F356208552BB9ED529077096966D670C354E4ABC9804F1746C08CA18217C32905E462E36CE3BE39E772C180E86039B2783A2EC07A28FB5C55DF06F4C52C9DE2BCBF6955817183995497CEA956AE515D2261898FA051015728E5A8AACAA68FFFFFFFFFFFFFFFF', 16)      # RFC 3526, group 14


def offer(code):
    x = secrets.randbits(512); g = pow(int.from_bytes(hashlib.shake_256(b'Lesandi' + code.encode()).digest(256), 'big') % P, 2, P); return x, pow(g, x, P).to_bytes(256, 'big')


def agree(x, mine, theirs, phone):
    """The key for the rest of the meeting, the same on both sides when the code was the same."""
    y = int.from_bytes(theirs, 'big')
    if len(theirs) != 256 or not 1 < y < P - 1: raise ValueError('wrong number')
    return hashlib.sha256(pow(y, x, P).to_bytes(256, 'big') + (mine + theirs if phone else theirs + mine)).digest()
