"""Voice engine. Reads one JSON job per line on stdin, answers one JSON line on stdout.
say:    {id, op:'say', voice:{engine,ref|name,text}, words:[...], out, steps, cfg} -> {id, ok, dur, times:[[start,end]|null], score}
        with parts:[[...],...] and outs:[...] it speaks several sentences in one breath and answers many:[{dur, times, score}], one for each
design: {id, op:'design', desc, text, out}                                        -> {id, ok, dur}
clone:  {id, op:'clone', voice:{engine,ref,lang}, text, out}  ref is a clip of a voice -> {id, ok, dur}"""
import json, os, re, sys, time, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
if os.environ.get('LESANDI_LIB'): sys.path.insert(0, os.environ['LESANDI_LIB'])      # PyTorch and friends, downloaded by packs.py
os.environ.update(HF_HUB_OFFLINE='1', HF_HUB_DISABLE_TELEMETRY='1', TRANSFORMERS_OFFLINE='1', TQDM_DISABLE='1', MIOPEN_LOG_LEVEL='2')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); M = lambda *p: os.path.join(ROOT, 'models', *p)
REPLY = os.fdopen(os.dup(1), 'w', encoding='utf8', buffering=1); sys.stdout = sys.stderr
import warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf, torch
import books
from sound import pieces, polish, save
torch.set_num_threads(4); GPU = torch.cuda.is_available()
import torchaudio.functional as AF
_ref = {}; _eng = {}; even = lambda n: 64000 if n <= 256000 else 192000


# ---------- word timing ----------
def aligner():
    if 'align' not in _eng:
        from transformers import Wav2Vec2ForCTC
        _eng['align'] = Wav2Vec2ForCTC.from_pretrained(M('align')).eval().to('cuda' if GPU else 'cpu')
        _eng['vocab'] = json.load(open(M('align', 'vocab.json')))
        import inflect; _eng['inflect'] = inflect.engine()
    return _eng['align'], _eng['vocab']


SOUND = str.maketrans({'ð': 'd', 'Ð': 'd', 'þ': 'th', 'Þ': 'th', 'æ': 'ae', 'Æ': 'ae', 'ø': 'o', 'Ø': 'o', '%': '', '&': ''})
def other(w, lang):
    """A word of another language in plain letters, close enough to find it in the sound."""
    import unicodedata
    if lang == 'zh':
        import cn2an; from pypinyin import lazy_pinyin
        w = ' '.join(lazy_pinyin(re.sub(r'\d{1,16}', lambda m: cn2an.an2cn(m[0]), w)))
    else:
        from num2words import num2words
        w = re.sub(r'\d{1,15}', lambda m: f" {num2words(int(m[0]), lang={'nb': 'no'}.get(lang, lang))} ", w).translate(SOUND)
    return re.sub(r'[^A-Z]', '', unicodedata.normalize('NFKD', w).encode('ascii', 'ignore').decode().upper())


def letters(w, lang='en'):
    import unicodedata
    if lang != 'en': return other(w, lang)
    def num(m):
        s = m[0].replace(',', '')
        if re.fullmatch(r'1[1-9]\d\d', s): return f' {_eng["inflect"].number_to_words(s[:2])} {_eng["inflect"].number_to_words(s[2:])} '
        return f' {_eng["inflect"].number_to_words(s)} ' if len(s) < 16 else ' '
    w = re.sub(r'\d[\d,]*(?:\.\d+)?', num, w).replace('&', 'and').replace('%', ' percent').replace('\u2019', "'")
    w = unicodedata.normalize('NFKD', w).encode('ascii', 'ignore').decode().upper()
    return re.sub(r"[^A-Z']", '', w).strip("'")


@torch.inference_mode()
def align(wav, sr, words, lang='en'):
    model, vocab = aligner(); n = len(words); dur = len(wav) / sr
    x = AF.resample(torch.from_numpy(wav), sr, 16000); x = (x - x.mean()) / (x.std() + 1e-7)
    frames = len(x) // 320
    if GPU: x = torch.nn.functional.pad(x, (0, -len(x) % even(len(x)))).cuda()      # few fixed lengths, see fixed_shapes
    lp = torch.log_softmax(model(x[None]).logits.float(), -1).cpu()[:, :frames]
    ids, owner = [], []
    for i, w in enumerate(words):
        t = letters(w, lang)
        if not t: continue
        if ids: ids.append(vocab['|']); owner.append(-1)
        ids += [vocab[c] for c in t]; owner += [i] * len(t)
    times = [None] * n; scores = {}
    if ids and lp.shape[1] > len(ids) + sum(a == b for a, b in zip(ids, ids[1:])):
        path, sc = AF.forced_align(lp, torch.tensor([ids]), blank=vocab['<pad>'])
        step = dur / lp.shape[1]; k = -1; prev = 0
        for f, (tok, s) in enumerate(zip(path[0].tolist(), sc[0].tolist())):
            if tok and tok != prev: k += 1
            prev = tok
            if tok and owner[k] >= 0:
                o = owner[k]; a = times[o]
                times[o] = [a[0] if a else max(f * step - .03, 0), (f + 1) * step]; scores.setdefault(o, []).append(np.exp(s))
    known = [i for i in range(n) if times[i]]                      # fill words with no letters (Chinese, symbols) evenly into the gap
    for a, b in zip([-1] + known, known + [n]):
        gap = b - a - 1
        if gap > 0:
            t0 = times[a][1] if a >= 0 else 0; t1 = times[b][0] if b < n else dur
            for j in range(gap): times[a + 1 + j] = [t0 + (t1 - t0) * j / gap, t0 + (t1 - t0) * (j + 1) / gap]
    ws = [float(np.mean(v)) for v in scores.values()]
    lost = max((sum(1 for _ in g) for bad, g in __import__('itertools').groupby(ws, lambda s: s < .15) if bad), default=0)
    return [[round(a, 3), round(b, 3)] for a, b in times], (float(np.mean(ws)) if ws else 1.), lost


# ---------- speech ----------
def vox():
    if 'vox' not in _eng:
        from voxcpm import VoxCPM
        from fastvox import speed_up, fixed_shapes
        m = VoxCPM.from_pretrained(M('VoxCPM2'), load_denoiser=False, optimize=False)
        speed_up(m.tts_model); fixed_shapes(m.tts_model); _eng['vox'] = m
    return _eng['vox']


def say_vox(text, v, steps, cfg, seed):
    tm = vox().tts_model
    if v['ref'] not in _ref:
        saved = v['ref'] + '.pt'                                   # encoding a narrator is slow, so keep the result
        if os.path.exists(saved) and os.path.getmtime(saved) >= os.path.getmtime(v['ref']): _ref[v['ref']] = torch.load(saved, map_location='cpu')
        else:
            known = dict(prompt_text=v['text'], prompt_wav_path=v['ref']) if v['text'] else {}
            _ref[v['ref']] = tm.build_prompt_cache(reference_wav_path=v.get('clip') or v['ref'], **known); torch.save(_ref[v['ref']], saved)
    torch.manual_seed(seed)
    wav, _, _ = tm.generate_with_prompt_cache(target_text=text, prompt_cache=_ref[v['ref']], inference_timesteps=steps, cfg_value=cfg, max_len=700)
    return wav.squeeze().float().cpu().numpy(), tm.sample_rate


def say_kokoro(text, v, *_):
    from kokoro import KModel, KPipeline
    if 'kokoro' not in _eng: _eng['kokoro'] = KModel(repo_id='hexgrad/Kokoro-82M', config=M('kokoro', 'config.json'), model=M('kokoro', 'kokoro-v1_0.pth')).eval()
    lang = v['name'][0]
    if lang == 'z': sys.path.append(M('jieba', 'jieba-0.42.1')); import jieba; jieba.setLogLevel(60)
    p = _eng.setdefault('k' + lang, None) or KPipeline(lang_code=lang, repo_id='hexgrad/Kokoro-82M', model=_eng['kokoro'])
    _eng['k' + lang] = p
    return np.concatenate([r.audio.numpy() for r in p(text, voice=M('zh' if lang == 'z' else 'kokoro/voices', v['name'] + '.pt'))]), 24000


def say_piper(text, v, *_):
    from piper_tts import PiperVoice, SynthesisConfig
    k = v['model']; p = _eng[k] = _eng.get(k) or PiperVoice.load(M(v['lang'], k + '.onnx'))
    w = np.concatenate([c.audio_int16_array for c in p.synthesize(text, SynthesisConfig(speaker_id=v['sid']))]).astype(np.float32) / 32768
    return AF.resample(torch.from_numpy(w), p.config.sample_rate, 24000).numpy(), 24000      # Opus files know only some rates


SPEAK = dict(vox=say_vox, kokoro=say_kokoro, piper=say_piper)
def say(j):
    parts = j.get('parts') or [j['words']]; words = [w for p in parts for w in p]; text = books.join(words); best = None
    fn = SPEAK[j['voice']['engine']]
    for attempt in range(1 if fn in (say_kokoro, say_piper) else 3):  # listen back; if words went missing, say it again
        w, sr = fn(text, j['voice'], j.get('steps', 10), j.get('cfg', 2.0), (zlib.crc32(text.encode()) + attempt) % 2**31)
        w = polish(w, sr); times, score, lost = align(w, sr, words, j['voice'].get('lang', 'en'))
        if best is None or (lost, -score) < best[0]: best = ((lost, -score), w, sr, times, score, lost)
        if lost < 2 and score > (.45 if j['voice'].get('lang', 'en') == 'en' else .25): break      # other languages are matched less exactly
    _, w, sr, times, score, lost = best
    if j.get('parts'):
        if None in times or lost > 2:                              # not clear enough to cut: one sentence at a time
            many = [say(dict(voice=j['voice'], words=p, out=o, steps=j.get('steps', 10), cfg=j.get('cfg', 2.0))) for p, o in zip(parts, j['outs'])]
        else:
            many = []
            for (s, t), o in zip(pieces(w, sr, times, [len(p) for p in parts]), j['outs']): save(o, s, sr); many.append(dict(dur=round(len(s) / sr, 3), times=t, score=round(score, 3)))
        return dict(dur=sum(m['dur'] for m in many), many=many, score=round(score, 3), lost=lost, tries=attempt + 1)
    save(j['out'], w, sr)
    return dict(dur=round(len(w) / sr, 3), times=times, score=round(score, 3), lost=lost, tries=attempt + 1)


def design(j):
    torch.manual_seed(j.get('seed', 11)); m = vox()
    w = polish(m.generate(text=f"({j['desc']}){j['text']}", cfg_value=2.0, inference_timesteps=10), m.tts_model.sample_rate)
    sf.write(j['out'], w, m.tts_model.sample_rate); _ref.pop(j['out'], None)
    return dict(dur=len(w) / m.tts_model.sample_rate)


@torch.inference_mode()
def heard(path):
    """What is said in a clip, in plain letters. English only, and roughly."""
    model, vocab = aligner(); w, sr = sf.read(path, dtype='float32'); x = AF.resample(torch.from_numpy(w), sr, 16000); x = (x - x.mean()) / (x.std() + 1e-7)
    ids = model(x[None].to('cuda' if GPU else 'cpu')).logits[0].argmax(-1).tolist(); back = {i: c for c, i in vocab.items()}
    return ''.join(back[a] for a, b in zip(ids, [None] + ids) if a != b and len(back[a]) == 1).replace('|', ' ').strip().capitalize() + '.'


def tone(w, sr):
    """The color and the height of a voice, for comparing two recordings."""
    x = AF.resample(torch.from_numpy(np.asarray(w, np.float32)), sr, 16000); p = torch.stft(x, 1024, 256, window=torch.hann_window(1024), return_complex=True).abs() ** 2
    m = torch.log(AF.melscale_fbanks(513, 60., 7600., 40, 16000).T @ p + 1e-7); loud = p.sum(0); m = m[:, loud > loud.max() * 1e-3].mean(1)
    return m - m.mean(), torch.log2(AF.detect_pitch_frequency(x[None], 16000).median())


def clone(j):
    """A narrator with the voice from a clip: it reads a known sentence a few times, and the take that is closest to the clip stays."""
    v = dict(j['voice'], text=None); lang = v['lang']; words = books.cut(j['text'].split()); c, r = sf.read(v['ref'], dtype='float32'); color, high = tone(c, r); best = None
    for n in range(4):
        w, sr = SPEAK[v['engine']](j['text'], v, 16, 2.0, 11 + n); w = polish(w, sr); _, score, lost = align(w, sr, words, lang); a, b = tone(w, sr)
        far = float((a - color).pow(2).mean().sqrt() + 2 * abs(b - high)); print('take', n, 'lost', lost, 'score', round(score, 2), 'far', round(far, 2))
        if best is None or (lost, far) < best[0]: best = ((lost, far), w, sr)
    sf.write(j['out'], best[1], best[2]); return dict(dur=len(best[1]) / best[2])


def serve():
    print(json.dumps(dict(ready=True, gpu=torch.cuda.is_available())), file=REPLY)
    for line in sys.stdin:
        j = json.loads(line); t = time.time()
        try:
            r = dict(ok=True, **dict(design=design, clone=clone).get(j['op'], say)(j))
            if torch.cuda.is_available(): free, total = torch.cuda.mem_get_info(); r['vram'] = round((total - free) / 1e9, 2)
        except Exception as e:
            import traceback; traceback.print_exc(); r = dict(ok=False, error=f'{type(e).__name__}: {e}')
        print(json.dumps(dict(id=j['id'], took=round(time.time() - t, 2), **r)), file=REPLY)


if __name__ == '__main__': serve()
