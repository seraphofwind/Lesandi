"""The studio voices: Fish Audio S2 Pro and Drama 3, run by llama.cpp as its own program, on any graphics card. What does not fit on the card stays in the computer's memory.
Reads and answers the same JSON lines as engine.py, which listens back and times the words."""
import base64, ctypes, io, json, os, secrets, socket, subprocess, time, urllib.error, urllib.request
os.environ.update(CUDA_VISIBLE_DEVICES='-1', HIP_VISIBLE_DEVICES='-1')      # listening back stays on the processor: PyTorch on the card makes the big model a third slower
import engine, numpy as np, soundfile as sf
RUN = engine.M('llama', 'llama-server.exe'); at = {}


def quick_math():
    """The PyTorch for AMD cards is very slow on the processor, 7 seconds for one paragraph. numpy is not, so the listening model borrows its math."""
    F = engine.torch.nn.functional; n = lambda x: x.detach().numpy(); t = engine.torch.from_numpy
    def linear(x, w, b=None): y = t(np.matmul(n(x), n(w).T)); return y if b is None else y + b
    def attention(q, k, v, attn_mask=None, dropout_p=0., is_causal=False, scale=None, **_):
        a = t(np.matmul(n(q), n(k).swapaxes(-1, -2))) * (scale or q.shape[-1] ** -.5)
        return t(np.matmul(n((a if attn_mask is None else a + attn_mask).softmax(-1)), n(v)))
    F.linear = linear; F.scaled_dot_product_attention = attention


def leash(p):
    """Windows ends the program when this one ends, however that happens. Otherwise it would keep the graphics memory."""
    k = ctypes.windll.kernel32; k.CreateJobObjectW.restype = ctypes.c_void_p; info = (ctypes.c_byte * 144)(); ctypes.c_uint32.from_buffer(info, 16).value = 0x2000      # kill on close
    job = ctypes.c_void_p(k.CreateJobObjectW(None, None)); k.SetInformationJobObject(job, 9, info, 144); k.AssignProcessToJobObject(job, ctypes.c_void_p(int(p._handle))); return job


def card():
    """The name llama.cpp gives to the card with the most free memory. A processor's own graphics borrow normal memory, so they only count when there is nothing else."""
    import re
    out = subprocess.run([RUN, '--list-devices'], capture_output=True, text=True, creationflags=0x08000000).stdout
    all_ = [(not re.search(r'Intel\(R\) (U?HD|Iris)|Radeon\(TM\)? (Graphics|Vega)|Radeon \d+M', n), int(free), d) for d, n, free in re.findall(r'^\s*(\w+\d+): (.+) \(\d+ MiB, (\d+) MiB free\)', out, re.M)]
    return max(all_)[2] if all_ else None


def start(model):
    if at and at['p'].poll() is None:
        if at['model'] == model: return
        at['p'].kill(); at['p'].wait()                             # one big model at a time
    with socket.socket() as s: s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]
    key = secrets.token_hex(16); gpu = card(); log = open(os.path.join(engine.ROOT, 'data', 'studio.log'), 'w', encoding='utf8')
    p = subprocess.Popen([RUN, '-m', engine.M(model, 'model.gguf'), '-mm', engine.M(model, 'voice.gguf'), '--host', '127.0.0.1', '--port', str(port), '-c', '4096', '-np', '1', '--fit-target', '700', '--no-webui',
                          *(['--device', gpu, '--mmproj-device', gpu] if gpu else [])], stdin=subprocess.DEVNULL, stdout=log, stderr=log, creationflags=0x08000000, env={**os.environ, 'LLAMA_API_KEY': key})
    at.update(p=p, model=model, url=f'http://127.0.0.1:{port}', key=key, job=leash(p))
    for _ in range(600):
        if p.poll() is not None: raise RuntimeError('The studio voice did not start. Details are in data/studio.log')
        try: urllib.request.urlopen(at['url'] + '/health', timeout=5); return
        except (OSError, urllib.error.URLError): time.sleep(.5)
    p.kill(); raise RuntimeError('The studio voice took too long to start.')


def say_big(text, v, steps, cfg, seed):
    start(v['model']); text = text.replace('[', '(').replace(']', ')').replace('<|', '')              # square brackets are stage directions for these voices
    ref = base64.b64encode(open(v['ref'], 'rb').read()).decode()
    q = urllib.request.Request(at['url'] + '/tts', json.dumps(dict(input=text, speaker_ref_b64=ref, speaker_ref_text=v['text'] or engine.heard(v['ref']), seed=seed % 2**31, n_predict=min(200 + len(text) * 4, 3000))).encode(),
                               {'Content-Type': 'application/json', 'Authorization': 'Bearer ' + at['key']})
    try: w, sr = sf.read(io.BytesIO(urllib.request.urlopen(q, timeout=900).read()), dtype='float32')
    except urllib.error.HTTPError as e: raise RuntimeError('The studio voice answered: ' + e.read().decode('utf8', 'replace')[:300])
    w = w if w.ndim == 1 else w.mean(1)
    return engine.AF.resample(engine.torch.from_numpy(w), sr, 48000).numpy(), 48000          # Opus files know only some rates


engine.SPEAK['big'] = say_big
if not engine.torch.backends.mkl.is_available(): quick_math()
if __name__ == '__main__': engine.serve()
