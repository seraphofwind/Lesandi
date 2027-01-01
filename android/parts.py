"""Downloads the parts of the phone app that are made for Android already: Python and its libraries, from the Termux package archive. Each file is checked against the archive's list.
Run: python android/parts.py [aarch64 | x86_64]."""
import hashlib, os, re, ssl, sys, tarfile, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pip._vendor import certifi
CHECK = ssl.create_default_context(cafile=certifi.where())      # Windows does not always have the archive's root certificate
BASE = 'https://packages.termux.dev/apt/termux-main/'; WANT = ['python', 'python-numpy', 'python-onnxruntime', 'python-lxml', 'python-pymupdf', 'libsndfile', 'espeak']
# Named by other packages, but only for programs the app does not run.
SKIP = {'python-pip', 'ncurses', 'ncurses-ui-libs', 'readline', 'gdbm', 'libandroid-shmem'}
HERE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dist', 'android')


def get(arch):
    home = os.path.join(HERE, arch); debs = os.path.join(home, 'debs'); os.makedirs(debs, exist_ok=True)
    text = urllib.request.urlopen(f'{BASE}dists/stable/main/binary-{arch}/Packages', timeout=60, context=CHECK).read().decode()
    every = {d['Package']: d for d in (dict(re.findall(r'^([\w-]+): (.*)$', b, re.M)) for b in text.split('\n\n')) if 'Package' in d}; need = {}
    def add(n):
        if n in need or n in SKIP or n not in every: return
        need[n] = every[n]; [add(re.split(r'[ |(]', d.strip())[0]) for d in every[n].get('Depends', '').split(',')]
    for n in WANT: add(n)
    def fetch(p):
        f = os.path.join(debs, p['Package'] + '.deb')
        if not os.path.exists(f) or hashlib.sha256(open(f, 'rb').read()).hexdigest() != p['SHA256']:
            b = urllib.request.urlopen(BASE + p['Filename'], timeout=120, context=CHECK).read()
            if hashlib.sha256(b).hexdigest() != p['SHA256']: raise RuntimeError('Wrong checksum: ' + p['Package'])
            open(f, 'wb').write(b)
        b = open(f, 'rb').read(); at = 8                                       # a .deb is an "ar" file with data.tar.xz inside
        while at < len(b):
            name, size = b[at:at + 16].decode().strip().rstrip('/'), int(b[at + 48:at + 58]); at += 60
            if name.startswith('data.tar'):
                t = os.path.join(debs, p['Package'] + name[4:]); open(t, 'wb').write(b[at:at + size])
                with tarfile.open(t) as z:
                    for m in z:
                        path = m.name.split('files/usr/', 1)[-1]
                        if m.name.startswith('./data') and path and '..' not in path and (m.isfile() or m.issym() or m.islnk()): yield p['Package'], path, m, (z.extractfile(m).read() if m.isfile() else None)
                os.remove(t)
            at += size + size % 2
    out = os.path.join(home, 'usr'); links = []
    def unpack(p):
        n = 0
        for _, path, m, data in fetch(p):
            f = os.path.join(out, *path.split('/'))
            if data is None: links.append((path, m.linkname)); continue
            os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'wb').write(data); n += len(data)
        return p['Package'], p['Version'], n
    with ThreadPoolExecutor(6) as e: done = sorted(e.map(unpack, need.values()), key=lambda x: -x[2])
    with open(os.path.join(home, 'links.txt'), 'w') as f: f.writelines(f'{a}\t{b}\n' for a, b in links)
    with open(os.path.join(home, 'versions.txt'), 'w') as f: f.writelines(f'{a} {b}\n' for a, b, _ in sorted(done))
    for a, b, n in done: print(f'{n / 1e6:7.1f} MB  {a} {b}')


if __name__ == '__main__': [get(a) for a in sys.argv[1:] or ['aarch64']]
