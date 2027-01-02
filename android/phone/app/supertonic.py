"""More Finnish voices: Supertonic 3 by Supertone, with ONNX Runtime. It reads letters, not sounds, and does not tell when each word is spoken: see phonon.py.
The steps and the cleaning of the text follow the maker's own example (MIT)."""
import json, os, re, unicodedata
import numpy as np
from tiny import SR, session
STEPS = 8; SPEED = 1.05; LONG = 280                                      # the maker's own numbers; it was made for texts up to 300 letters
SAME = str.maketrans({**dict.fromkeys('–‑—', '-'), **dict.fromkeys('“”„«»', '"'), **dict.fromkeys('‘’´`', "'"), **dict.fromkeys('_[]|/#→←', ' '), **dict.fromkeys('♥☆♡©\\', '')})


def parts(text):
    """A long sentence is cut after a comma if it has one."""
    while len(text) > LONG:
        cut = max(text.rfind(c, LONG // 3, LONG) for c in (', ', '; ', ': ')); cut = cut if cut > 0 else text.rfind(' ', 1, LONG)
        if cut < 0: cut = LONG
        yield text[:cut + 1].strip(); text = text[cut + 1:].strip()
    if text: yield text


def spread(w, rate):
    """The saved sound needs 24,000 points a second."""
    n = round(len(w) * SR / rate); s = np.fft.rfft(w)[:n // 2 + 1]; return (np.fft.irfft(s, n) * (n / len(w))).astype(np.float32)


class Model:
    def __init__(self, home):
        self.home = home; at = lambda f: os.path.join(home, f); read = lambda f: json.load(open(at(f), encoding='utf8')); self.ids = read('unicode_indexer.json'); c = read('tts.json'); k = c['ttl']['chunk_compress_factor']
        self.rate = c['ae']['sample_rate']; self.step = c['ae']['base_chunk_size'] * k; self.deep = c['ttl']['latent_dim'] * k
        self.length, self.read, self.paint, self.sound = [session(at(n + '.onnx')) for n in ('duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder')]

    def voice(self, name):
        v = json.load(open(os.path.join(self.home, name + '.json'), encoding='utf8')); return [np.array(v[k]['data'], np.float32).reshape(1, *v[k]['dims'][1:]) for k in ('style_ttl', 'style_dp')]

    def letters(self, text, lang):
        t = re.sub(r'\s+', ' ', re.sub(r" ([,.!?;:'])", r'\1', unicodedata.normalize('NFKD', text).translate(SAME))).strip()
        if not re.search(r'[.!?;:,\'")}…]$', t): t += '.'
        return [i for c in f'<{lang}>{t}</{lang}>' if ord(c) < len(self.ids) and (i := self.ids[ord(c)]) >= 0]      # a sign that it never learned is left out

    def speak(self, text, name, lang, seed):
        how, pace = self.voice(name); luck = np.random.default_rng(seed); out = []
        for t in parts(text):
            x = np.array([self.letters(t, lang)], np.int64); told = np.ones((1, 1, x.shape[1]), np.float32); one = lambda v: np.array([v], np.float32)
            n = int(float(self.length.run(None, dict(text_ids=x, style_dp=pace, text_mask=told))[0].ravel()[0]) / SPEED * self.rate); k = -(-n // self.step)
            means = self.read.run(None, dict(text_ids=x, style_ttl=how, text_mask=told))[0]; z = luck.standard_normal((1, self.deep, k), np.float32); room = np.ones((1, 1, k), np.float32)
            for i in range(STEPS): z = self.paint.run(None, dict(noisy_latent=z, text_emb=means, style_ttl=how, text_mask=told, latent_mask=room, current_step=one(i), total_step=one(STEPS)))[0]
            out += [np.nan_to_num(self.sound.run(None, dict(latent=z))[0].ravel()[:n]).clip(-1, 1), np.zeros(int(.12 * self.rate), np.float32)]
        return spread(np.concatenate(out[:-1] or [np.zeros(self.rate // 50, np.float32)]), self.rate)
