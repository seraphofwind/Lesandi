"""What every voice engine does with finished speech."""
import os
import numpy as np, soundfile as sf


def edges(w, sr):
    """Where the speech starts and ends, with a little room."""
    e = np.sqrt(np.convolve(w ** 2, np.ones(sr // 100) / (sr // 100), 'same')); on = np.flatnonzero(e > max(e.max() * .02, 1e-4))
    return (max(on[0] - int(sr * .04), 0), on[-1] + int(sr * .1)) if len(on) else (0, len(w))


def polish(w, sr):
    """Trim silence at both ends (the player adds the pauses) and even out loudness."""
    a, b = edges(w, sr); w = w[a:b]
    w = w * min(.1 / (np.sqrt(np.mean(w ** 2)) + 1e-6), .97 / (abs(w).max() + 1e-6))
    n = int(sr * .008); w[:n] *= np.linspace(0, 1, n); w[-n:] *= np.linspace(1, 0, n)
    return w.astype(np.float32)


def pieces(w, sr, times, sizes, pause=.25):
    """Cut speech that was made in one go into its sentences, in the quiet between them: [(sound, word times)]. The player adds a pause after each one; when the narrator waited longer than that, the rest stays."""
    n = sr // 100; e = np.sqrt(np.convolve(w ** 2, np.ones(n) / n, 'same')); low = max(e.max() * .02, 1e-4); out = []; a = i = 0
    for k in sizes:
        t = times[i:i + k]; i += k; b = z = len(w)
        if i < len(times):
            x = max(int((t[-1][1] - .06) * sr), a + n); y = min(max(int((times[i][0] + .06) * sr), x + n), len(w)); q = e[x:y] < low
            if q.any():                                                 # the longest quiet stretch between the two sentences
                edge = np.flatnonzero(np.diff(np.concatenate([[0], q, [0]]))).reshape(-1, 2); u, v = edge[np.argmax(edge[:, 1] - edge[:, 0])] + x
                z = min(u + int(.1 * sr), v) + max(0, min(int((v - u) - (pause + .14) * sr), int(.7 * sr))); b = max(v - int(.04 * sr), u)
            else: b = z = x + int(np.argmin(e[x:y]))
        s = w[a:z].copy(); f = min(int(sr * .008), len(s) // 2); d = len(s) / sr
        if f: s[:f] *= np.linspace(0, 1, f, dtype=s.dtype); s[-f:] *= np.linspace(1, 0, f, dtype=s.dtype)
        out.append((s, [[round(min(max(p - a / sr, 0), d), 3) for p in x] for x in t])); a = b
    return out


def clearest(path, out, want=20):
    """The best part of a recording for copying a voice, saved as its own file: much speech, little noise, cut in the quiet. Long recordings are looked at in thirty places. Returns (start, end) in seconds."""
    with sf.SoundFile(path) as f:
        sr = f.samplerate; total = f.frames / sr; n = sr // 20; best = None
        if total < 3: raise ValueError('The clip is too short. It needs at least 5 seconds of speech.')
        def read(a, d): f.seek(int(a * sr)); return f.read(int(d * sr), dtype='float32', always_2d=True).mean(1)
        for at in np.arange(0, max(total - 60, 0) + 1, max(40, (total - 60) / 30)):
            w = read(at, 60); w = w[:len(w) // n * n].reshape(-1, n)
            if not len(w): continue
            db = 20 * np.log10(np.sqrt((w ** 2).mean(1)) + 1e-5); peak = abs(w).max(1); size = min(want * 20, len(db))
            for i in range(0, len(db) - size + 1, 20):
                d = db[i:i + size]; top = np.percentile(d, 90); talk = (d > top - 25).mean()
                s = min(top - np.percentile(d, 8), 50) - 60 * max(.6 - talk, 0) - 200 * (peak[i:i + size] > .995).mean() - 2 * max(-35 - top, 0)
                if size == want * 20 or best is None:
                    if best is None or s > best[0]: best = (s, at + i / 20, size / 20, top)
        _, a, d, top = best
        if top < -60: raise ValueError('There is no speech to hear in this clip.')
        w = read(a, d); m = sr // 50; e = np.sqrt(np.convolve(w ** 2, np.ones(m) / m, 'same'))
        if total > want:                                            # start and end between words, not in the middle of one
            k = min(2 * sr, len(w) // 4); x, y = int(np.argmin(e[:k])), len(w) - k + int(np.argmin(e[-k:])); w = w[x:y]; a += x / sr
    w = polish(w - w.mean(), sr); sf.write(out, w, sr); return round(a, 1), round(a + len(w) / sr, 1)


def save(path, w, sr):
    tmp = path + '.part'
    with sf.SoundFile(tmp, 'w', sr, 1, format='OGG', subtype='OPUS') as f:
        for i in range(0, len(w), sr): f.write(w[i:i + sr])
    os.replace(tmp, path)


def timed(text, model, into, sizes, spread):
    """Speech for a list of (character, number of its word), and the time of each word."""
    ids, who = into(text); w, n = model(ids); w = np.nan_to_num(np.ravel(w)).clip(-1, 1); at = np.concatenate([[0], np.cumsum(np.ravel(n))]); at = at * (len(w) / max(at[-1], 1)) / sizes; times = {}
    for k, i in enumerate(who):
        if i >= 0: times[i] = (times.get(i, (at[k],))[0], at[k + 1])
    return spread(w), [(i, *t) for i, t in times.items()]


def letters(units, gap):
    return [(c, w) for i, (a, s, b) in units for text, w in ((a, -1), (s, i), (b, -1), (gap, -1)) for c in text]


def voiced(j, spell, run, late, SR):
    """One sentence, in parts that are not too long, with the time of every word."""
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
    return w, dict(dur=round(dur, 3), times=times, score=1., lost=0, tries=1)


def say(j, spell, run, late, SR): w, r = voiced(j, spell, run, late, SR); save(j['out'], w, SR); return r


def quick(out, units, m, ids, pack, gap=' '):
    """The Quick voices: speech for the sounds of each word. m is the model, ids its alphabet and pack the voice."""
    def into(text): L = [(ids[c], w) for c, w in text if c in ids]; return [0] + [x for x, _ in L] + [0], [-1] + [w for _, w in L] + [-1]
    model = lambda x: m.run(['waveform', 'durations'], dict(input_ids=np.array([x], np.int64), style=pack[min(len(x) - 2, len(pack)) - 1], speed=np.ones(1, np.float32)))
    return say(dict(words=(), voice={}, out=out), lambda _: units, lambda u, _: timed(letters(u, gap), model, into, 24000, lambda w: w), .05, 24000)      # measured against wav2vec2: its word times come this much too late
