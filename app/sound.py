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


def save(path, w, sr):
    tmp = path + '.part'
    with sf.SoundFile(tmp, 'w', sr, 1, format='OGG', subtype='OPUS') as f:
        for i in range(0, len(w), sr): f.write(w[i:i + sr])
    os.replace(tmp, path)
