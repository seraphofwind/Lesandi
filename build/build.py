"""Builds dist/Lesandi-Setup.exe, with seven voices, or dist/Lesandi.exe, with one light voice model. In both, all other voices can be downloaded in the app.
Needs Windows, Python 3.12 with pip, and Inno Setup 6. Run: python build/build.py [full | small]"""
import glob, hashlib, os, shutil, subprocess, sys, urllib.request, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); DIST = os.path.join(ROOT, 'dist'); STAGE = os.path.join(DIST, 'stage'); PY = os.path.join(STAGE, 'python')
PYTHON = 'https://www.python.org/ftp/python/3.12.10/python-3.12.10-embed-amd64.zip'
assert sys.version_info[:2] == (3, 12), 'Use Python 3.12, the same version that ships with the app.'
at = lambda *p: os.path.join(ROOT, *p); EDITION = (sys.argv[1:] or ['full'])[0]; assert EDITION in ('full', 'small')

shutil.rmtree(STAGE, ignore_errors=True); os.makedirs(PY)
z = os.path.join(DIST, os.path.basename(PYTHON))
if not os.path.exists(z): urllib.request.urlretrieve(PYTHON, z)
with zipfile.ZipFile(z) as f: f.extractall(PY)
with open(os.path.join(PY, 'python312._pth'), 'w') as f: f.write('python312.zip\n.\nLib\\site-packages\nimport site\n')
subprocess.run([sys.executable, '-m', 'pip', 'install', '--target', os.path.join(PY, 'Lib', 'site-packages'), '--no-deps', '--only-binary', ':all:', '--no-binary', 'proxy_tools',
                '--disable-pip-version-check', '--no-compile', '-q', '-r', at('build', 'requirements.txt')], check=True)
for f in ('bin', 'pymupdf/layout', 'pymupdf/mupdf-devel', 'pymupdf4llm', *glob.glob('cv2/opencv_videoio_ffmpeg*.dll', root_dir=os.path.join(PY, 'Lib', 'site-packages'))):      # parts the app never uses
    f = os.path.join(PY, 'Lib', 'site-packages', f); os.remove(f) if os.path.isfile(f) else shutil.rmtree(f, ignore_errors=True)
shutil.copytree(at('app'), os.path.join(STAGE, 'app'), ignore=shutil.ignore_patterns('__pycache__', '*.pt'))
for f in ('LICENSE', 'THIRD-PARTY.md'): shutil.copy(at(f), STAGE)

# The voices that come with the app, listed in packs.SHIPPED. They are fetched and checked by the app's own code. A model this folder already has is copied instead.
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(STAGE, 'app')); import packs
packs.TMP = os.path.join(DIST, 'downloads'); tell = lambda *_: None; models = os.path.join(STAGE, 'models'); cpu = os.path.join(STAGE, 'engine', 'cpu')
def sha(f):
    with open(f, 'rb') as i: return hashlib.file_digest(i, 'sha256').hexdigest()
for d, names in packs.SHIPPED[EDITION].items():
    files = packs.MODELS[d]['files']; ours = packs.MODELS[d]['files'] = [f for f in files if f[0].startswith(names)]
    for path, _, want, *_ in ours:
        a, b = at('models', d, path), os.path.join(models, d, path)
        if os.path.exists(a) and sha(a) == want: os.makedirs(os.path.dirname(b), exist_ok=True); shutil.copyfile(a, b)
    packs.fetch(d, tell)
    if len(ours) < len(files): os.remove(os.path.join(models, d, 'ready'))      # the app can still download the rest
pypi = ['--no-deps', '--no-compile', '--index-url', 'https://pypi.org/simple']
if EDITION == 'small':                                                 # the light voices need only the English part of eSpeak NG
    new = os.path.join(DIST, 'downloads', 'espeak'); shutil.rmtree(new, ignore_errors=True); packs.pip([*pypi, next(l.strip() for l in open(at('app', 'voices.txt')) if l.startswith('espeakng-loader'))], new, tell)
    for f in ('espeak-ng.dll', *('espeak-ng-data/' + f for f in ('phontab', 'phonindex', 'phondata', 'intonations', 'en_dict', 'lang/gmw/en', 'lang/gmw/en-US'))):
        to = os.path.join(models, 'tiny', 'espeak', f.replace('espeak-ng-data/', '')); os.makedirs(os.path.dirname(to), exist_ok=True); shutil.copyfile(os.path.join(new, 'espeakng_loader', f), to)
else:
    os.remove(os.path.join(models, 'jieba', 'jieba.tar.gz')); packs.pip([*packs.TORCH['cpu'], '--no-compile'], cpu, tell); packs.pip([*pypi, '-r', at('app', 'voices.txt')], cpu, tell)
    for n in ('wetext', 'llvmlite', 'numba', 'librosa', 'sklearn', 'scikit_learn', 'voxcpm'):      # only the most human voices use these, and their engine is downloaded with them
        for f in glob.glob(os.path.join(cpu, n + '*')): shutil.rmtree(f)
    for n in ('bin', os.path.join('torch', 'include')): shutil.rmtree(os.path.join(cpu, n))
    [os.remove(f) for f in glob.glob(os.path.join(cpu, 'torch', 'lib', '*.lib'))]
    open(os.path.join(cpu, 'ready'), 'w').close()
# The dictionary, made the same way as for the phone. Both builds share the download.
sys.path.append(at('android')); import dictionary
z = os.path.join(DIST, 'android', 'wordnet.zip'); os.makedirs(os.path.dirname(z), exist_ok=True)
if not os.path.exists(z): urllib.request.urlretrieve(dictionary.URL, z)
assert sha(z) == dictionary.SHA, 'Wrong checksum: ' + z
os.makedirs(os.path.join(models, 'dict')); dictionary.make(z, os.path.join(models, 'dict', 'words.db'))
with open(os.path.join(models, 'shipped'), 'w') as f: f.write(EDITION)
# Compiled here so the first start is quick. Without -s, every file would carry the folder names of the computer that built it.
subprocess.run([sys.executable, '-m', 'compileall', '-qq', '-f', '-j', '6', '-s', STAGE, '--invalidation-mode', 'unchecked-hash', PY, *[cpu] * (EDITION == 'full')])

subprocess.run([r'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe', '/nologo', '/target:winexe', '/reference:System.Windows.Forms.dll', '/win32icon:' + at('app', 'icon.ico'), '/out:' + os.path.join(STAGE, 'Lesandi.exe'), at('build', 'Lesandi.cs')], check=True)
iscc = next(p for p in (os.path.expandvars(r'%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe'), r'C:\Program Files (x86)\Inno Setup 6\ISCC.exe', r'C:\Program Files\Inno Setup 6\ISCC.exe') if os.path.exists(p))
out = os.path.join(DIST, 'Lesandi.exe' if EDITION == 'small' else 'Lesandi-Setup.exe')
subprocess.run([iscc, '/Q', '/DEdition=' + EDITION, '/F' + os.path.basename(out)[:-4], at('build', 'Lesandi.iss')], check=True)
print(out, round(os.path.getsize(out) / 1e6), 'MB', hashlib.sha256(open(out, 'rb').read()).hexdigest())
