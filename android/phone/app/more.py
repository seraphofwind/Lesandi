"""The phone's bigger voices: Kokoro and Piper, without PyTorch. Reads and answers the same JSON lines as engine.py.
Both models know how long each sound lasts, so the time of every word comes from the voice itself."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, onnxruntime as ort
import tiny
from tiny import ESPEAK, SR
MODELS = os.path.dirname(tiny.M); net = {}; LATE = dict(kokoro=.05, piper=.015)      # measured against wav2vec2


def load(key, make):
    """One model at a time: a phone has little memory."""
    if key not in net: net.clear(); net[key] = make()
    return net[key]


def session(model):
    o = ort.SessionOptions(); o.intra_op_num_threads = 4; return ort.InferenceSession(model, o, providers=['CPUExecutionProvider'])


def timed(text, model, into, sizes, spread):
    """Speech for a list of (character, number of its word), and the time of each word."""
    ids, who = into(text); w, n = model(ids); w = np.nan_to_num(np.ravel(w)).clip(-1, 1); at = np.concatenate([[0], np.cumsum(np.ravel(n))]); at = at * (len(w) / max(at[-1], 1)) / sizes; times = {}
    for k, i in enumerate(who):
        if i >= 0: times[i] = (times.get(i, (at[k],))[0], at[k + 1])
    return spread(w), [(i, *t) for i, t in times.items()]


def letters(units, gap):
    return [(c, w) for i, (a, s, b) in units for text, w in ((a, -1), (s, i), (b, -1), (gap, -1)) for c in text]


# ---------- Kokoro: English and Chinese ----------
def british(text):
    """eSpeak's British sounds in the alphabet the voices learned, as in misaki (Apache-2.0)."""
    ESPEAK.espeak_SetVoiceByName(b'en-gb'); keep = tiny.SOUNDS
    try: tiny.SOUNDS = [('e^ə', 'ɛː'), ('ə^ʊ', 'Q')] + [x for x in keep if x[0] not in ('ɜːɹ', 'ɜː', 'ɪə', 'ː', 'o^ʊ')] + [('iə', 'ɪə')]; return tiny.sounds(text)
    finally: tiny.SOUNDS = keep; ESPEAK.espeak_SetVoiceByName(b'en-us')


MARKS = str.maketrans('，、。．！？；：（）《》「」『』【】', ',,..!?;:()“”“”“”“”'); HAN = re.compile('[\u3400-\u9fff]+')
def chinese(words, ids):
    """Every character is a word here. Groups of characters that belong together are said without a space between them."""
    if 'jieba' not in sys.modules: sys.path.append(os.path.join(MODELS, 'jieba', 'jieba-0.42.1')); import jieba; jieba.setLogLevel(60)
    import jieba, cn2an
    from pypinyin import lazy_pinyin, Style
    from misaki.transcription import pinyin_to_ipa
    def tone(p):
        for a, b in (('˧˩˧', '↓'), ('˧˥', '↗'), ('˥˩', '↘'), ('˥', '→'), ('ɻ\u0329', 'ɨ'), ('ɹ\u0329', 'ɨ'), ('\u032f', '')): p = p.replace(a, b)
        return p
    say = lambda t: [''.join(map(tone, pinyin_to_ipa(x)[0])) for x in lazy_pinyin(t, style=Style.TONE3, neutral_tone_with_five=True)]
    keep = lambda s: ''.join(c for c in s.translate(MARKS).replace('…', '…') if c in ids and c != ' '); parts = [re.fullmatch(r'(\W*)(.*?)(\W*)', w, re.S).groups() for w in words]; out = []; i = 0
    while i < len(parts):
        n = i; run = ''
        while n < len(parts) and HAN.fullmatch(parts[n][1]) and len(parts[n][1]) == 1 and (n == i or not parts[n][0]) and (n == i or not parts[n - 1][2]): run += parts[n][1]; n += 1
        if run:
            for g in jieba.lcut(run):
                s = say(g)
                if len(s) != len(g): s = [s[0] if s else ''] + [''] * (len(g) - 1)
                for k, x in enumerate(s): out.append((keep(parts[len(out)][0]), x, keep(parts[len(out)][2]) + (' ' if k == len(s) - 1 else '')))
            i = n; continue
        a, core, b = parts[i]
        if re.fullmatch(r'[\d.]+', core): core = cn2an.an2cn(core) if len(core) < 16 else core
        out.append((keep(a), ''.join(''.join(say(x)) if HAN.match(x) else tiny.sounds(x) for x in re.findall('[\u3400-\u9fff]+|[^\u3400-\u9fff]+', core)), keep(b) + ' ')); i += 1
    return out


def kokoro(j):
    v = j['voice']; zh = v['lang'] == 'zh'; home = os.path.join(MODELS, 'kokoro')
    m, ids = load('kokoro', lambda: (session(os.path.join(home, 'model.onnx')), json.load(open(os.path.join(home, 'tokenizer.json'), encoding='utf8'))['model']['vocab']))
    pack = np.fromfile(os.path.join(MODELS, 'zh' if zh else 'kokoro/voices', v['name'] + '.bin'), np.float32).reshape(-1, 1, 256)
    def into(text): L = [(ids[c], w) for c, w in text if c in ids]; return [0] + [x for x, _ in L] + [0], [-1] + [w for _, w in L] + [-1]
    model = lambda x: m.run(['waveform', 'durations'], dict(input_ids=np.array([x], np.int64), style=pack[min(len(x) - 2, len(pack)) - 1], speed=np.ones(1, np.float32)))
    say = (lambda w: chinese(w, ids)) if zh else lambda w: tiny.spell(w, british if v['name'][0] == 'b' else tiny.sounds, ids)
    return tiny.say(j, say, lambda units, _: timed(letters(units, '' if zh else ' '), model, into, SR, lambda w: w), LATE['kokoro'])


# ---------- Piper: Icelandic, Norwegian and Finnish ----------
def number(b, i):
    n = s = 0
    while True:
        c = b[i]; i += 1; n |= (c & 127) << s; s += 7
        if c < 128: return n, i


def fields(b, i, end):
    """The parts of a protobuf message: (number, start, end)."""
    while i < end:
        k, i = number(b, i)
        if k & 7 == 2: n, i = number(b, i); yield k >> 3, i, i + n; i += n
        elif k & 7 == 0: _, i = number(b, i)
        else: i += 8 if k & 7 == 1 else 4


def with_times(path):
    """The model file, with one more result: how long each sound lasts. The model works it out anyway, but does not hand it over."""
    b = open(path, 'rb').read(); a, z = next((x, y) for k, x, y in fields(b, 0, len(b)) if k == 7); name = None; code = lambda n: bytes([n]) if n < 128 else bytes([n & 127 | 128]) + code(n >> 7)
    for k, x, y in fields(b, a, z):
        if k == 1:
            f = [(q, b[s:e]) for q, s, e in fields(b, x, y) if q in (2, 4)]
            if (4, b'Ceil') in f: name = next(s for q, s in f if q == 2)
    out = bytes([10, len(name)]) + name; out = bytes([0x62, len(out)]) + out; head = a - len(code(z - a))
    return b[:head] + code(z - a + len(out)) + b[a:z] + out + b[z:], name.decode()


def piper(j):
    v = j['voice']; path = os.path.join(MODELS, v['lang'], v['model'] + '.onnx')
    def make(): b, name = with_times(path); return session(b), name, json.load(open(path + '.json', encoding='utf8'))
    m, name, c = load(v['model'], make); ids = c['phoneme_id_map']; f = c['inference']; rate = c['audio']['sample_rate']
    def sounds(text):
        import ctypes, unicodedata
        ESPEAK.espeak_SetVoiceByName(c['espeak']['voice'].encode()); b = ctypes.create_string_buffer(text.encode()); p = ctypes.c_void_p(ctypes.addressof(b)); out = []
        while p.value: out.append((ESPEAK.espeak_TextToPhonemes(ctypes.byref(p), 1, 2) or b'').decode())
        return unicodedata.normalize('NFD', re.sub(r'\([a-z-]+\)', '', ' '.join(out))).strip()
    def into(text):
        L = [(ids['^'][0], -1), (ids['_'][0], -1)]
        for x, w in text:
            if x in ids: L += [(ids[x][0], w), (ids['_'][0], w)]
        L += [(ids['$'][0], -1)]; return [x for x, _ in L], [w for _, w in L]
    def model(x):
        d = dict(input=np.array([x], np.int64), input_lengths=np.array([len(x)], np.int64), scales=np.array([f['noise_scale'], f['length_scale'], f['noise_w']], np.float32))
        if v['sid'] is not None: d['sid'] = np.array([v['sid']], np.int64)
        return m.run([m.get_outputs()[0].name, name], d)
    def spread(w):
        """The saved sound needs 24,000 points a second."""
        n = round(len(w) * SR / rate); s = np.fft.rfft(w); k = np.zeros(n // 2 + 1, s.dtype); k[:min(len(s), len(k))] = s[:len(k)]; return (np.fft.irfft(k, n) * (n / len(w))).astype(np.float32)
    try: return tiny.say(j, lambda w: tiny.spell(w, sounds, ids, False), lambda units, _: timed(letters(units, ' '), model, into, rate, spread), LATE['piper'])
    finally: ESPEAK.espeak_SetVoiceByName(b'en-us')


if __name__ == '__main__': tiny.serve(lambda j: dict(kokoro=kokoro, piper=piper, tiny=tiny.say)[j['voice']['engine']](j))
