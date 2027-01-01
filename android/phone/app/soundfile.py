"""The few parts of the soundfile package that Lesandi uses, made directly on the phone's own libsndfile."""
import ctypes
from ctypes import POINTER, c_char_p, c_int, c_int64, c_void_p
import numpy as np
L = ctypes.CDLL('libsndfile.so'); KIND = {'OGG': 0x200000 | 0x64, 'MP3': 0x230000 | 0x82, 'WAV': 0x10000 | 2}      # Opus, layer III, 16 bit


class Info(ctypes.Structure): _fields_ = [('frames', c_int64), ('samplerate', c_int), ('channels', c_int), ('format', c_int), ('sections', c_int), ('seekable', c_int)]


for name, back, *args in (('sf_open', c_void_p, c_char_p, c_int, POINTER(Info)), ('sf_strerror', c_char_p, c_void_p), ('sf_close', c_int, c_void_p), ('sf_writef_float', c_int64, c_void_p, c_void_p, c_int64), ('sf_readf_float', c_int64, c_void_p, c_void_p, c_int64)):
    f = getattr(L, name); f.restype = back; f.argtypes = args


class SoundFile:
    def __init__(self, path, mode='r', samplerate=0, channels=0, subtype=None, format=None):
        self.info = Info(samplerate=samplerate, channels=channels, format=KIND[format] if mode == 'w' else 0)
        self.f = L.sf_open(str(path).encode(), 0x20 if mode == 'w' else 0x10, ctypes.byref(self.info))
        if not self.f: raise RuntimeError(f'{path}: {L.sf_strerror(None).decode()}')
    def write(self, w):
        w = np.ascontiguousarray(w, np.float32)
        if L.sf_writef_float(self.f, w.ctypes.data, len(w)) != len(w): raise RuntimeError(L.sf_strerror(self.f).decode())
    def read(self):
        w = np.zeros((self.info.frames, self.info.channels), np.float32); n = L.sf_readf_float(self.f, w.ctypes.data, len(w)); return w[:n, 0] if self.info.channels == 1 else w[:n]
    def close(self):
        if self.f: L.sf_close(self.f); self.f = None
    def __enter__(self): return self
    def __exit__(self, *_): self.close()


def read(path, dtype='float32'):
    with SoundFile(path) as f: return f.read(), f.info.samplerate


def write(path, w, samplerate):
    with SoundFile(path, 'w', samplerate, 1, format='WAV') as f: f.write(w)
