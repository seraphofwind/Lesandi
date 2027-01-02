"""Makes dist/Lesandi.apk: Python, the app's own program and its light voice model, inside a small Android app.
Run with Python 3.14, the same as on the phone: py -3.14 android/build.py [aarch64 | aarch64 test | x86_64]. The last two are for trying it out, not for sharing. Needs the Android SDK (build tools 35, platform 35, NDK 28.2), Android Studio's Java, and Rust with the targets aarch64-linux-android and x86_64-linux-android.
The signing key is made once in %LOCALAPPDATA%/lesandi-build. Keep it: Android accepts an update only with the same key."""
import compileall, glob, hashlib, io, json, os, py_compile, re, secrets, shutil, struct, subprocess, sys, time, urllib.request, zipfile
import dictionary, parts
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); HERE = os.path.join(ROOT, 'android'); VERSION = '1.2.0'
ARCH = (sys.argv[1:] or ['aarch64'])[0]; ABI = {'aarch64': 'arm64-v8a', 'x86_64': 'x86_64'}[ARCH]; HOME = os.path.join(ROOT, 'dist', 'android', ARCH); U = os.path.join(HOME, 'usr')
WORK = os.path.join(HOME, 'work'); APP = os.path.join(WORK, 'app'); TEST = ARCH == 'x86_64' or 'test' in sys.argv; OUT = os.path.join(ROOT, 'dist', f'Lesandi-{ARCH}.apk' if TEST else 'Lesandi.apk')
LOCAL = os.environ['LOCALAPPDATA']; SDK = os.path.join(LOCAL, 'Android', 'Sdk'); TOOLS = os.path.join(SDK, 'build-tools', '35.0.0'); PLATFORM = os.path.join(SDK, 'platforms', 'android-35', 'android.jar'); JAVA = os.path.join(os.environ['ProgramFiles'], 'Android', 'Android Studio', 'jbr', 'bin')
PYPI = [('beautifulsoup4-4.15.0-py3-none-any.whl', '88/c6/92fcd42f1ba33e1184263f25bfabf3d27c383410470f169e4b8163bf9c17', 'd6f88de62e1d4e38ecb1077eb9724cd0eff29d2a08ca16a401e9b9e93f117cf9'),
        ('soupsieve-4.1.6-py3-none-any.whl', '68/61/738a07f9d9db838bb0b81d3c99f3e0c812cbff141863174fcd6d5dea5517', '85558f511c7d71e6695637939f3ff5997d54100abeca44df0d02903fe9368808'),
        ('typing_extensions-4.16.0-py3-none-any.whl', '49/d3/b8441a820a491ddfc024b0b0cf0393375b75ea13866d9c66727e54c2fc80', '481caa481374e813c1b176ada14e97f1f67a4539ce9cfeb3f350d78d6370c2e8'),
        ('pypinyin-0.56.0-py2.py3-none-any.whl', '56/b3/22faa9366922669d356cb01edf1daae4d7bc8cdbe9738c4e3c8d6eb6bc03', '6b7d286e06e362ad8a099112e0b53ab0159fb9e6239940f50b27b2873eba24fa'),
        ('cn2an-0.5.24-py3-none-any.whl', '8c/e6/f3436a83c6dddc306ee8d6cf7dc1b90a5a3496ae66d9392100c0c5c3f578', '3d57d862a56133070ba6a737b8095bfc94716b41b7684e7a98d2d5b049495db7'),
        ('proces-0.1.7-py3-none-any.whl', '6f/88/06cc0c7d890ed8d7e16ef0e56880dea516a21643fb1f3a69a50f4cc6f716', '308325bbc96877263f06e57e5e9c760c4b42cc722887ad60be6b18fc37d68762'),
        ('ordered_set-4.1.0-py3-none-any.whl', '33/55/af02708f230eb77084a299d7b08175cff006dea4f2721074b92cdb0296c0', '046e1132c71fcf3330438a539928932caf51ddbc582496833e23de611de14562'),
        ('misaki-0.9.4-py3-none-any.whl', '82/ec/0ee4110ddb54278b8f21c40a140370ae8f687036c4edf578316602697c56', '90e2eeb169786c014c429e5058d2ea6bcd02d651f2a24450ba6c9ffc0f8da15a')]      # the last five read Chinese
TESS = {'eng': '7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2', 'isl': '5ec828c363f3f0062c3caf08216677cf5f3c0c981b05fab445123a16b98f10a9', 'nor': '0451eb4f8049ae78196806bf878a389a2f40f1386fe038568cf4441226ba6ef2', 'fin': '61a04cd62b507c3d9ae0e1cda399e6715ebf49dea9df47897c8acdcd3bd3e13c', 'chi_sim': 'a5fcb6f0db1e1d6d8522f39db4e848f05984669172e584e8d76b6b3141e1f730'}      # reads scanned pages
step = lambda s: print(time.strftime('[%H:%M:%S]'), s, flush=True)
def run(*a, **k): subprocess.run(a, check=True, stdout=subprocess.DEVNULL, **k)


def dress(app):
    """The same app with the phone's files over it: its own style, its own words."""
    shutil.copytree(os.path.join(HERE, 'phone', 'app'), app, dirs_exist_ok=True, ignore=shutil.ignore_patterns('__pycache__')); web = os.path.join(app, 'web'); shutil.copytree(os.path.join(HERE, 'phone', 'web'), web, dirs_exist_ok=True)
    read = lambda f: open(os.path.join(web, f), encoding='utf8', newline='').read()
    def write(f, s): open(os.path.join(web, f), 'w', encoding='utf8', newline='').write(s)
    s = read('index.html').replace('<link rel="stylesheet" href="/app.css">', '<link rel="stylesheet" href="/app.css"><link rel="stylesheet" href="/phone.css">').replace('<script type="module" src="/app.js">', '<script type="module" src="/phone.js"></script><script type="module" src="/app.js">')
    assert 'phone.js' in s and 'phone.css' in s; write('index.html', s.replace('initial-scale=1"', 'initial-scale=1,viewport-fit=cover"'))
    code = {f: read(f) for f in os.listdir(web) if f.endswith('.js') and f not in ('words.js', 'voicewords.js', 'phone.js')}; lines = []
    for l in open(os.path.join(HERE, 'phone', 'words.txt'), encoding='utf8').read().splitlines():
        old, new, *more = l.split('|'); hits = [f for f in code if old and old in code[f]]
        if old and not hits: raise RuntimeError('Not in the app any more: ' + old)
        for f in hits: code[f] = code[f].replace(old, new)
        if any(more): assert len(more) == 4, l; lines.append('|'.join([new, *more]))
    for f, s in code.items(): write(f, s)
    s = read('voicewords.js').rstrip(); assert s.endswith('`;'); write('voicewords.js', s[:-2].rstrip() + '\n' + '\n'.join(lines) + '\n`;\n')


def needed(f):
    """The libraries that a compiled file asks for."""
    b = open(f, 'rb').read(); at, n = struct.unpack_from('<Q', b, 32)[0], struct.unpack_from('<H', b, 56)[0]; seg = [struct.unpack_from('<IIQQQQQQ', b, at + 56 * i) for i in range(n)]
    d = next(s for s in seg if s[0] == 2); e = [struct.unpack_from('<qQ', b, d[2] + 16 * i) for i in range(d[5] // 16)]; names = next(v for k, v in e if k == 5); names = next(s[2] + names - s[3] for s in seg if s[0] == 1 and s[3] <= names < s[3] + s[5])
    return [b[names + v:b.index(b'\0', names + v)].decode() for k, v in e if k == 1]


def libraries(roots, into):
    link = dict(l.split('\t') for l in open(os.path.join(HOME, 'links.txt')).read().splitlines()); seen = set(); os.makedirs(into)
    def find(n):
        f = 'lib/' + n
        while f in link: f = os.path.normpath('lib/' + link[f]).replace('\\', '/')
        return os.path.join(U, *f.split('/')) if os.path.exists(os.path.join(U, *f.split('/'))) else None
    todo = [n for r in roots for n in needed(r)] + ['libsndfile.so', 'libespeak-ng.so']
    while todo:
        n = todo.pop()
        if n in seen or n in ('libc.so', 'libm.so', 'libdl.so', 'liblog.so'): continue
        seen.add(n); f = find(n)
        if not f: raise RuntimeError('Library not found: ' + n)
        shutil.copyfile(f, os.path.join(into, n)); todo += needed(f)


def home(b):
    """Termux programs look for their libraries in Termux's own folder. These look in this app's folder. The new name has the same length, so nothing else in the file moves."""
    old, new = b'/data/data/com.termux/files/usr/lib', b'/data/data/app.lesandi/files////lib'; assert len(old) == len(new)
    return b.replace(old, new)


def take(url, name, sha):
    f = os.path.join(HOME, '..', name)
    if not os.path.exists(f):
        b = urllib.request.urlopen(url, context=parts.CHECK).read()
        if hashlib.sha256(b).hexdigest() != sha: raise RuntimeError('Wrong checksum: ' + name)
        open(f, 'wb').write(b)
    return f


def natural():
    """The player of the Natural voices, compiled from its source. Everything it needs stays in dist/android, and no folder name of this computer gets into it."""
    so = os.path.join(HOME, 'libptts_ffi.so'); at = os.path.abspath(os.path.join(HOME, '..', 'phonon')); src = os.path.join(at, 'src'); t = ARCH + '-linux-android'
    if os.path.exists(so): return so
    if not os.path.exists(src): run('git', 'clone', '-q', '--depth', '1', '--branch', 'v0.10.2', 'https://github.com/gradium-ai/xn-ptts', src)
    if subprocess.run(['git', '-C', src, 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip() != '17250de1522f56e047f6ea9517011ab74c2481f8': raise RuntimeError('Wrong version of Phonon')
    ndk = os.path.join(SDK, 'ndk', '28.2.13676358', 'toolchains', 'llvm', 'prebuilt', 'windows-x86_64', 'bin'); clang = os.path.join(ndk, t + '30-clang'); u = t.replace('-', '_')
    flags = [f'--remap-path-prefix={at}=phonon', '-Cstrip=symbols', '-Clink-arg=-Wl,-z,max-page-size=16384', *(['-Ctarget-feature=+dotprod,+fp16'] if ARCH == 'aarch64' else [])]      # phone.py hides these voices on a phone whose chip is older
    run('cargo', 'build', '-q', '--release', '--locked', '-j', '6', '-p', 'ptts-ffi', '--target', t, cwd=src, env=dict(os.environ, CARGO_HOME=os.path.join(at, 'cargo'), CARGO_TARGET_DIR=os.path.join(at, 'target'), CARGO_ENCODED_RUSTFLAGS='\x1f'.join(flags), **{f'CARGO_TARGET_{u.upper()}_LINKER': clang + '.cmd', 'CC_' + u: clang + '.cmd', 'CXX_' + u: clang + '++.cmd', 'AR_' + u: os.path.join(ndk, 'llvm-ar.exe')}))
    shutil.copyfile(os.path.join(at, 'target', t, 'release', 'libptts_ffi.so'), so); return so


def collect():
    shutil.rmtree(WORK, ignore_errors=True); skip = shutil.ignore_patterns('__pycache__', 'tests', '*.pyi', '*.a', '*.h', '*.pc')
    app = os.path.join(APP, 'app'); shutil.copytree(os.path.join(ROOT, 'app'), app, ignore=shutil.ignore_patterns('__pycache__', 'voices', 'engine.py', 'fastvox.py', 'studio.py', 'copied.py', 'st_*.ogg', 'small_sebastian.ogg', 'main.py', 'voices.txt', 'icon.ico', 'wide', 'wide.js', 'petals.webp')); dress(app)
    std = os.path.join(APP, 'python', 'lib', 'python3.14'); src = os.path.join(U, 'lib', 'python3.14')
    shutil.copytree(src, std, ignore=lambda d, fs: set(skip(d, fs)) | ({'site-packages', 'ensurepip', 'idlelib', 'test', 'unittest', 'venv', 'pydoc_data', '_pyrepl', 'curses', 'dbm', 'debpython', 'tkinter', 'turtledemo', 'config-3.14', f'config-3.14-{ARCH}-linux-android'} if d == src else {f for f in fs if re.match(r'(_test|_curses|_gdbm|_dbm|readline|xx|_xx|_ctypes_test)', f)} if d.endswith('lib-dynload') else set()))
    site = os.path.join(std, 'site-packages'); at = os.path.join(src, 'site-packages')
    shutil.copytree(os.path.join(at, 'numpy'), os.path.join(site, 'numpy'), ignore=lambda d, fs: set(skip(d, fs)) | {f for f in fs if f in ('f2py', 'distutils', '_pyinstaller', 'include', '_examples')})
    shutil.copytree(os.path.join(at, 'lxml'), os.path.join(site, 'lxml'), ignore=lambda d, fs: set(skip(d, fs)) | {f for f in fs if f in ('includes', 'isoschematron', 'html') or f.endswith(('.pxd', '.pxi', '.pyx', '.c')) or f.startswith(('objectify', 'sax.c'))})
    for n in ('pymupdf', 'mupdf'): shutil.copytree(os.path.join(at, n), os.path.join(site, n), ignore=skip)
    shutil.copytree(os.path.join(at, 'onnxruntime', 'capi'), os.path.join(site, 'onnxruntime', 'capi'), ignore=skip); [shutil.copy(f, os.path.join(site, 'onnxruntime')) for f in glob.glob(os.path.join(at, 'onnxruntime', '*')) if os.path.isfile(f)]
    for name, path, sha in PYPI:
        f = take(f'https://files.pythonhosted.org/packages/{path}/{name}', name, sha)
        with zipfile.ZipFile(f) as z: z.extractall(site, [n for n in z.namelist() if not re.search(r'\.pyi$|_test\.py$|__pyinstaller', n) and (not n.startswith('misaki/') or n == 'misaki/transcription.py')])
    open(os.path.join(site, 'misaki', '__init__.py'), 'w').close()
    libraries([os.path.join(U, 'bin', 'python3.14'), *glob.glob(os.path.join(std, '**', '*.so'), recursive=True)], os.path.join(APP, 'lib')); [shutil.copy(f, os.path.join(APP, 'lib')) for f in (os.path.join(U, 'etc', 'tls', 'cert.pem'), natural())]
    tiny = os.path.join(APP, 'models', 'tiny'); sys.path.insert(0, os.path.join(ROOT, 'app')); import packs; packs.ROOT = os.path.join(HOME, '..'); packs.fetch('tiny', lambda *a: None); shutil.copytree(os.path.join(packs.ROOT, 'models', 'tiny'), tiny)
    quick = json.load(open(os.path.join(HERE, 'phone', 'app', 'models_phone.json')))['kokoro']; packs.MODELS['quick'] = dict(quick, files=[f for f in quick['files'] if f[0] == 'tokenizer.json']); packs.fetch('quick', lambda *a: None)      # Sebastian's own small part. The engine, 92 MB, is downloaded only when the reader asks for it
    os.makedirs(os.path.join(APP, 'models', 'kokoro', 'voices')); shutil.copy(os.path.join(packs.ROOT, 'models', 'quick', 'tokenizer.json'), os.path.join(APP, 'models', 'kokoro')); shutil.copy(os.path.join(ROOT, 'app', 'voices', 'bm_sebastian.bin'), os.path.join(APP, 'models', 'kokoro', 'voices', 'bm_sebastian.bin'))
    speak = os.path.join(U, 'share', 'espeak-ng-data'); [shutil.copy(os.path.join(speak, f), (os.makedirs(os.path.join(tiny, 'espeak'), exist_ok=True), os.path.join(tiny, 'espeak'))[1]) for f in ('phondata', 'phonindex', 'phontab', 'intonations', 'en_dict', 'is_dict', 'no_dict', 'fi_dict')]
    for n in ('gmw/en', 'gmw/en-US', 'gmq/is', 'gmq/nb', 'urj/fi'): f = os.path.join(tiny, 'espeak', 'lang', *n.split('/')); os.makedirs(os.path.dirname(f), exist_ok=True); shutil.copy(os.path.join(speak, 'lang', *n.split('/')), f)
    tess = os.path.join(APP, 'models', 'tess'); os.makedirs(tess); [shutil.copy(take(f'https://github.com/tesseract-ocr/tessdata_fast/raw/4.1.0/{l}.traineddata', l + '.traineddata', sha), tess) for l, sha in TESS.items()]
    os.makedirs(os.path.join(APP, 'models', 'dict')); dictionary.make(take(dictionary.URL, 'wordnet.zip', dictionary.SHA), os.path.join(APP, 'models', 'dict', 'words.db'))
    open(os.path.join(APP, 'models', 'shipped'), 'w').write('phone'); [shutil.copy(os.path.join(ROOT, f), APP) for f in ('LICENSE', 'THIRD-PARTY.md')]
    # Compiled ahead, without this computer's folder names. The phone's own library needs no source beside it.
    keep = py_compile.PycInvalidationMode.UNCHECKED_HASH
    if not compileall.compile_dir(os.path.join(APP, 'python'), quiet=1, legacy=True, stripdir=APP, invalidation_mode=keep, workers=6) or not compileall.compile_dir(app, quiet=1, stripdir=APP, invalidation_mode=keep): raise RuntimeError('compiling')
    for f in glob.glob(os.path.join(APP, 'python', '**', '*.py'), recursive=True): os.remove(f)
    for f in [os.path.join(d, f) for d, _, fs in os.walk(APP) for f in fs if '.so' in f]:
        b = open(f, 'rb').read(); open(f, 'wb').write(home(b))


def opening(res):
    """The picture that shows while the app opens: our bars in the colors of each theme, standing still for Android and moving for our own cover."""
    xml, droid = '<?xml version="1.0" encoding="utf-8"?>\n', 'xmlns:android="http://schemas.android.com/apk/res/android"'; os.makedirs(os.path.join(res, 'animator'))
    def write(f, s): open(os.path.join(res, f), 'w', encoding='utf8').write(xml + s + '\n')
    for bar, ms, cut in zip('abcde', (430, 560, 650, 490, 600), (.4, .3, .27, .32, .38)):
        one = lambda k, a, b: f'<propertyValuesHolder android:propertyName="trimPath{k}" android:valueType="floatType" android:valueFrom="{a}" android:valueTo="{b:.2f}"/>'
        write(f'animator/talk_{bar}.xml', f'<objectAnimator {droid} android:duration="{ms}" android:repeatCount="-1" android:repeatMode="reverse" android:interpolator="@android:interpolator/fast_out_slow_in">{one("Start", 0, cut)}{one("End", 1, 1 - cut)}</objectAnimator>')
    logo = open(os.path.join(res, 'drawable', 'logo.xml'), encoding='utf8').read(); styles = ''; themes = re.findall(r"^  (\w+): +\{bg:'(#\w{6})',panel:'#\w{6}',ink:'#\w{6}',accent:'(#\w{6})',on:'#\w{6}',word:'(#\w{6})'", open(os.path.join(ROOT, 'app', 'web', 'options.js'), encoding='utf8').read(), re.M); assert len(themes) == 15
    for name, bg, accent, word in themes:
        dark = int(bg[1:3], 16) < 115; n = name.lower(); write(f'drawable/logo_{n}.xml', logo.split('?>\n')[1].strip().replace('#4547D6', accent).replace('#FFC12E', '#FFC12E' if dark else word))
        write(f'drawable/talk_{n}.xml', f'<animated-vector {droid} android:drawable="@drawable/logo_{n}">' + ''.join(f'<target android:name="{bar}" android:animation="@animator/talk_{bar}"/>' for bar in 'abcde') + '</animated-vector>')
        styles += f'<style name="App{name}" parent="App"><item name="android:colorAccent">{accent}</item><item name="android:windowSplashScreenBackground">{bg}</item><item name="android:windowSplashScreenAnimatedIcon">@drawable/logo_{n}</item></style>\n'
    write('values/themes.xml', f'<resources>\n{styles}</resources>')


def package():
    assets = os.path.join(WORK, 'assets'); os.makedirs(assets); files = [os.path.join(d, f) for d, _, fs in os.walk(APP) for f in fs]
    with zipfile.ZipFile(os.path.join(assets, 'app.zip'), 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z: [z.write(f, os.path.relpath(f, APP)) for f in sorted(files)]
    open(os.path.join(assets, 'build.txt'), 'w').write(time.strftime('%Y%m%d%H%M%S')); open(os.path.join(assets, 'size.txt'), 'w').write(str(sum(map(os.path.getsize, files))))
    res = os.path.join(WORK, 'res'); shutil.copytree(os.path.join(HERE, 'res'), res); opening(res)
    aapt, un = os.path.join(TOOLS, 'aapt2.exe'), os.path.join(WORK, 'unsigned.apk'); run(aapt, 'compile', '--dir', res, '-o', os.path.join(WORK, 'res.zip'))
    run(aapt, 'link', '-o', un, '-I', PLATFORM, '--manifest', os.path.join(HERE, 'AndroidManifest.xml'), '-A', assets, '-0', 'zip', *(['--debug-mode'] if TEST else []), '--java', os.path.join(WORK, 'gen'), '--min-sdk-version', '30', '--target-sdk-version', '34', '--version-code', str(int(time.time() // 60)), '--version-name', VERSION, os.path.join(WORK, 'res.zip'))
    run(os.path.join(JAVA, 'javac.exe'), '-encoding', 'UTF-8', '--release', '17', '-nowarn', '-cp', PLATFORM, '-d', os.path.join(WORK, 'classes'), *glob.glob(os.path.join(HERE, 'java', '**', '*.java'), recursive=True), *glob.glob(os.path.join(WORK, 'gen', '**', '*.java'), recursive=True))
    jar = lambda j, *a: run(os.path.join(JAVA, 'java.exe'), '-cp', os.path.join(TOOLS, 'lib', j), *a)
    jar('d8.jar', 'com.android.tools.r8.D8', '--release', '--min-api', '30', '--lib', PLATFORM, '--output', WORK, *glob.glob(os.path.join(WORK, 'classes', '**', '*.class'), recursive=True))
    with zipfile.ZipFile(un, 'a', zipfile.ZIP_DEFLATED, compresslevel=9) as z: z.write(os.path.join(WORK, 'classes.dex'), 'classes.dex'); z.writestr(f'lib/{ABI}/libpy.so', home(open(os.path.join(U, 'bin', 'python3.14'), 'rb').read()))
    ready = os.path.join(WORK, 'aligned.apk'); run(os.path.join(TOOLS, 'zipalign.exe'), '-f', '4', un, ready)
    safe = os.path.join(LOCAL, 'lesandi-build'); key, word = os.path.join(safe, 'lesandi.jks'), os.path.join(safe, 'password.txt'); os.makedirs(safe, exist_ok=True)
    if not os.path.exists(key):
        open(word, 'w').write(secrets.token_urlsafe(18)); run(os.path.join(JAVA, 'keytool.exe'), '-genkeypair', '-keystore', key, '-storepass:file', word, '-alias', 'lesandi', '-keyalg', 'RSA', '-keysize', '3072', '-validity', '20000', '-dname', 'CN=Lesandi')
    jar('apksigner.jar', 'com.android.apksigner.ApkSignerTool', 'sign', '--ks', key, '--ks-pass', 'file:' + word, '--out', OUT, ready)
    if os.path.exists(OUT + '.idsig'): os.remove(OUT + '.idsig')


if __name__ == '__main__':
    if not os.path.exists(os.path.join(HOME, 'links.txt')): step('Downloading the Android parts'); parts.get(ARCH)
    step('Collecting'); collect(); step('Packing'); package(); step(f'{OUT} {os.path.getsize(OUT) / 1e6:.0f} MB {hashlib.sha256(open(OUT, "rb").read()).hexdigest()}')
