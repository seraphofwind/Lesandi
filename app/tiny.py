"""The small voices: KittenTTS 2 Nano, 24 MB, on any processor, without PyTorch. Reads and answers the same JSON lines as engine.py."""
import ctypes, difflib, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
REPLY = os.fdopen(os.dup(1), 'w', encoding='utf8', buffering=1); sys.stdout = sys.stderr
import numpy as np, onnxruntime as ort
from sound import edges, polish, save
M = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'models', 'tiny'); SR = 24000; LATE = .077      # its word times come this much too late, measured against wav2vec2 on 980 words
o = ort.SessionOptions(); o.intra_op_num_threads = 4
NET = ort.InferenceSession(os.path.join(M, 'kitten_tts_2_nano_en.onnx'), o, providers=['CPUExecutionProvider']); VOICES = np.load(os.path.join(M, 'voices_en.npz')); IDS = json.load(open(os.path.join(M, 'vocab.json'), encoding='utf8'))
# eSpeak NG turns text into sounds. It opens its files by name in the system's own letters, so it gets a path from its own folder.
os.chdir(M); ESPEAK = ctypes.CDLL(os.path.join(M, 'espeak', 'espeak-ng.dll') if os.name == 'nt' else 'libespeak-ng.so'); ESPEAK.espeak_TextToPhonemes.restype = ctypes.c_char_p; ESPEAK.espeak_TextToPhonemes.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_int]
if ESPEAK.espeak_Initialize(2, 0, b'espeak', 0) < 0 or ESPEAK.espeak_SetVoiceByName(b'en-us'): raise RuntimeError('eSpeak NG did not start')
# From eSpeak's alphabet to the one the voices learned, as in misaki (Apache-2.0).
SOUNDS = [('ʔˌn\u0329', 'tn'), ('ʔn\u0329', 'tn'), ('a^ɪ', 'I'), ('a^ʊ', 'W'), ('d^ʒ', 'ʤ'), ('e^ɪ', 'A'), ('t^ʃ', 'ʧ'), ('ɔ^ɪ', 'Y'), ('o^ʊ', 'O'), ('ə^l', 'ᵊl'), ('e', 'A'), ('ʲo', 'jo'), ('ʲə', 'jə'), ('ʲ', ''), ('ɚɹ', 'əɹ'), ('ɚ', 'əɹ'), ('r', 'ɹ'), ('x', 'k'), ('ç', 'k'), ('ɐ', 'ə'), ('ɬ', 'l'), ('\u0303', ''),
          ('ɜːɹ', 'ɜɹ'), ('ɜː', 'ɜɹ'), ('ɪə', 'iə'), ('ː', ''), ('o', 'ɔ'), ('ɾ', 'T'), ('ʔ', 't'), ('^', ''), ('-', '')]


def sounds(text):
    b = ctypes.create_string_buffer(text.encode()); p = ctypes.c_void_p(ctypes.addressof(b)); out = []
    while p.value: out.append((ESPEAK.espeak_TextToPhonemes(ctypes.byref(p), 1, 0x82 | ord('^') << 8) or b'').decode())
    s = ' '.join(out)
    for a, c in SOUNDS: s = s.replace(a, c)
    return re.sub(r'(\S)\u0329', r'ᵊ\1', s).strip()


def phrase(words, sounds=sounds):
    """The sounds of each word, as they are said together. eSpeak joins some words ("out of"), so every sound is matched to the word it comes from."""
    alone = [sounds(w) if w else '' for w in words]; flat = [(c, i) for i, s in enumerate(alone) for c in s if c not in ' ˈˌ']
    said = sounds(' '.join(words)); at = [k for k, c in enumerate(said) if c not in ' ˈˌ']; who = [None] * len(at)
    for a, b, n in difflib.SequenceMatcher(None, [said[k] for k in at], [c for c, _ in flat], autojunk=False).get_matching_blocks():
        for j in range(n): who[a + j] = flat[b + j][1]
    out = [''] * len(words); owner = {}; left = 0; k = 0
    while k < len(at):                                                  # sounds without a match: the next word begins at the space, or at the first vowel
        if who[k] is not None: left = owner[at[k]] = max(left, who[k]); k += 1; continue
        e = next((n for n in range(k, len(at)) if who[n] is not None), len(at)); right = who[e] if e < len(at) else len(words) - 1
        cut = next((n for n in range(k, e + 1) if n < len(at) and ' ' in said[at[n - 1] if n else 0:at[n]]), None) if right - left == 1 else None
        if cut is None: cut = next((n for n in range(k, e) if said[at[n]] in 'AIOWYQaeiouæɑɔəɛɜɪʊʌᵊᵻ'), e)
        for n in range(k, e): owner[at[n]] = left if n < cut else min(left + 1, max(right, left))
        left = owner[at[e - 1]]; k = e
    for k in range(len(said) - 1, -1, -1): owner.setdefault(k, owner.get(k + 1, left))         # marks and spaces go with the sound after them
    for k, c in enumerate(said): out[owner[k]] += c
    return [s.strip() for s in out]


def spell(words, sounds=sounds, ids=IDS, years=True):
    """Text of each word with its marks: [(before, sounds, after)]."""
    keep = lambda s: ''.join(c for c in s.replace('–', '—').replace('...', '…') if c in ids and c != ' '); parts = []
    for i, w in enumerate(words):
        a, core, b = re.fullmatch(r'(\W*)(.*?)(\W*)', w, re.S).groups()
        if re.search(r'[%&+$€£]', a + b): a, core, b = '', w, ''
        if b.startswith('.') and not b.startswith('..') and i < len(words) - 1: core += '.'; b = b[1:]      # "Dr." inside a sentence
        if years: core = re.sub(r'\b(1[1-9]|20)([1-9]\d)\b', r'\1 \2', re.sub(r'\b(1[1-9])0([1-9])\b', r'\1 oh \2', core))       # years
        parts.append((keep(a), core.replace('’', "'"), keep(b)))
    out = []; start = 0
    for i, (_, _, b) in enumerate(parts):
        if re.search(r'[,;:.!?…—]', b) or i == len(parts) - 1: out += phrase([p[1] for p in parts[start:i + 1]], sounds); start = i + 1
    return [(a, s, b) for (a, _, b), s in zip(parts, out)]


def run(units, name):
    """Speech for a few words, and the time of each: [(number of the word, start, end)]."""
    ids = [0]; who = [-1]
    for i, (a, s, b) in units:
        for text, w in ((a, -1), (s, i), (b, -1), (' ', -1)):
            for c in text:
                if c in IDS: ids.append(IDS[c]); who.append(w)
    ids[-1:] = [10, 0]; who[-1:] = [-1, -1]; pack = VOICES[name]                             # the last space gives way to the end marks
    w, n = NET.run(None, dict(input_ids=np.array([ids], np.int64), style=pack[min(len(ids), len(pack)) - 1][None].astype(np.float32), speed=np.ones(1, np.float32)))
    w = np.nan_to_num(w).clip(-1, 1); at = np.concatenate([[0], np.cumsum(n)]) * (len(w) / max(int(n.sum()), 1)) / SR; times = {}
    for k, i in enumerate(who):
        if i >= 0: times[i] = (times.get(i, (at[k],))[0], at[k + 1])
    return w, [(i, *t) for i, t in times.items()]


def say(j, spell=spell, run=run, late=LATE):
    units = list(enumerate(spell(j['words']))); size = lambda u: sum(map(len, u[1])) + 1; sound = []; times = [None] * len(units); t = 0
    while units:
        n = total = 0
        while n < len(units) and (not n or total + size(units[n]) < 350): total += size(units[n]); n += 1
        if n < len(units): n = next((k for k in range(n, n // 2, -1) if units[k - 1][1][2]), n)       # a long sentence is cut after a comma if it has one
        w, T = run(units[:n], j['voice'].get('name')); units = units[n:]; a, b = edges(w, SR); sound += [w[a:b], np.zeros(int(.12 * SR), np.float32)]
        for i, x, y in T: times[i] = [t + max(x - a / SR, 0), t + max(y - a / SR, .02)]
        t += (len(sound[-2]) + len(sound[-1])) / SR
    w = polish(np.concatenate(sound[:-1]), SR); dur = len(w) / SR; last = 0
    for i, x in enumerate(times): times[i] = [round(min(max(v - late, 0), dur), 3) for v in x or (last + late, last + late)]; last = times[i][1]       # a word that is only a mark has no sound
    save(j['out'], w, SR); return dict(dur=round(dur, 3), times=times, score=1., lost=0, tries=1)


def serve(say):
    print(json.dumps(dict(ready=True, gpu=False)), file=REPLY)
    for line in sys.stdin:
        j = json.loads(line); t = time.time()
        try: r = dict(ok=True, **say(j))
        except Exception as e:
            import traceback; traceback.print_exc(); r = dict(ok=False, error=f'{type(e).__name__}: {e}')
        print(json.dumps(dict(id=j['id'], took=round(time.time() - t, 2), **r)), file=REPLY)


if __name__ == '__main__': serve(say)
