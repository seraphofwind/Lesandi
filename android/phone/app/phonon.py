"""The Natural voices: Phonon by Gradium, through its own C library. It does not tell when each word is spoken.
So a small voice that comes with the app says the same sentence. That one knows its word times, and laying the two sounds over each other gives the times of the other."""
import ctypes, os
import numpy as np
import sound, tiny
from tiny import SR
HOP = 300; GUIDE = 'martha'      # measured against wav2vec2 on 680 words: half of them within 15 ms, 94% within 0.1 s
HEAR = ctypes.CFUNCTYPE(ctypes.c_bool, ctypes.POINTER(ctypes.c_float), ctypes.c_size_t, ctypes.c_void_p)


class Model:
    def __init__(self, home):
        os.environ['RAYON_NUM_THREADS'] = '2'                           # more threads are a little faster, but cost much more battery
        L = self.L = ctypes.CDLL(os.path.join(home, 'ptts_ffi.dll') if os.name == 'nt' else 'libptts_ffi.so'); P = ctypes.c_void_p; S = ctypes.c_char_p
        for name, back, *args in (('new', P, S, ctypes.c_uint32, S), ('speak', ctypes.c_bool, P, S, HEAR, P, P), ('add_voice', ctypes.c_bool, P, S, S), ('set_voice', ctypes.c_bool, P, S), ('set_seed', None, P, ctypes.c_uint64), ('last_error', S, P), ('free', None, P)):
            f = getattr(L, 'ptts_' + name); f.restype = back; f.argtypes = args
        self.h = L.ptts_new(home.encode(), 0, b'en')
        if not self.h: raise RuntimeError((L.ptts_last_error(None) or b'The voice did not start.').decode())
        self.known = set()

    def check(self, ok):
        if not ok: raise RuntimeError((self.L.ptts_last_error(self.h) or b'The voice stopped.').decode())

    def speak(self, text, voice, path, seed):
        n = voice.encode(); parts = []
        if voice not in self.known: self.check(self.L.ptts_add_voice(self.h, n, path.encode())); self.known.add(voice)
        self.check(self.L.ptts_set_voice(self.h, n)); self.L.ptts_set_seed(self.h, seed)
        def hear(w, n, _): parts.append(np.ctypeslib.as_array(w, (n,)).copy()); return True
        self.check(self.L.ptts_speak(self.h, text.encode(), HEAR(hear), None, (ctypes.c_double * 4)())); return np.concatenate(parts or [np.zeros(0, np.float32)])

    def __del__(self):
        if getattr(self, 'h', None): self.L.ptts_free(self.h)


# ---------- two sounds that say the same ----------
def bank():
    """26 bands, narrow for low tones and wide for high ones, as in the ear."""
    p = 700 * (10 ** (np.linspace(*(2595 * np.log10(1 + np.array([80, 7600]) / 700)), 28) / 2595) - 1)[:, None]; f = np.fft.rfftfreq(1024, 1 / SR)
    return np.maximum(0, np.minimum((f - p[:-2]) / (p[1:-1] - p[:-2]), (p[2:] - f) / (p[2:] - p[1:-1]))).T


BANK = bank(); SHAPE = np.cos(np.pi / 26 * (np.arange(26) + .5) * np.arange(14)[:, None]).T


def look(w):
    """What the ear notices, 80 times a second, without the color of the voice."""
    f = np.lib.stride_tricks.sliding_window_view(np.pad(w, 512), 1024)[::HOP] * np.hanning(1024); c = np.log(np.abs(np.fft.rfft(f)) ** 2 @ BANK + 1e-4) @ SHAPE; c = (c - c.mean(0)) / (c.std(0) + 1e-6)
    d = np.gradient(c, axis=0); return np.hstack([c, d / (d.std(0) + 1e-6) * .7]).astype(np.float32)


def lay(a, b):
    """For every step of a, the step of b that sounds the same (dynamic time warping)."""
    X = np.sqrt(np.maximum((a ** 2).sum(1)[:, None] + (b ** 2).sum(1) - 2 * a @ b.T, 0)); n, m = X.shape; D = np.full((n + 1, m + 1), np.inf, np.float32); D[0, 0] = 0
    for k in range(2, n + m + 1): i = np.arange(max(1, k - m), min(n, k - 1) + 1); j = k - i; D[i, j] = X[i - 1, j - 1] + np.minimum(np.minimum(D[i - 1, j], D[i, j - 1]) + .6, D[i - 1, j - 1])
    at = [[] for _ in range(n)]; i, j = n, m
    while i and j: at[i - 1].append(j - 1); s = D[i - 1, j - 1], D[i - 1, j] + .6, D[i, j - 1] + .6; q = s.index(min(s)); i -= q < 2; j -= q != 1
    return np.array([np.mean(x) if x else 0 for x in at])


def say(j, m, voices): v = j['voice']['name']; return over(j, lambda text, seed: m.speak(text, v, os.path.join(voices, v + '.safetensors'), seed))


def over(j, speak, spell=tiny.spell):
    text = ' '.join(j['words']); g, r = sound.voiced(dict(j, voice=dict(name=GUIDE)), spell, tiny.run, tiny.LATE, SR)
    for seed in range(3):                                               # once in a while it stops early or adds something; then the length is wrong, and it says it again
        w = speak(text, seed); w = sound.polish(w if len(w) > SR // 20 else g, SR)
        if .5 < len(w) / len(g) < 2: break
    dur = len(w) / SR; to = lay(look(g), look(w)) * HOP / SR; steps = np.arange(len(to)) * HOP / SR
    times = [[round(float(min(x, dur)), 3) for x in np.interp(t, steps, to)] for t in r['times']]; sound.save(j['out'], w, SR); return dict(r, dur=round(dur, 3), times=times, tries=seed + 1)
