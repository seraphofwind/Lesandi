"""Starts Lesandi: local server plus its own window."""
import ctypes, json, os, socket, sys, urllib.request
os.makedirs(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data'), exist_ok=True)
if sys.stdout is None or sys.stderr is None: sys.stdout = sys.stderr = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'app.log'), 'a', encoding='utf8', buffering=1)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
PORT = 4877
with socket.socket() as s:
    if s.connect_ex(('127.0.0.1', PORT)) == 0:                         # already open: bring it forward
        urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{PORT}/api/window', b'{"do":"show"}', {'X-Lesandi': '1'})); sys.exit()
mutex = ctypes.windll.kernel32.CreateMutexW(None, False, 'Lesandi.App')     # tells the installer that the app is open
ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID('Lesandi.App')
import webview, server, speech, store
server.serve()
server.window = webview.create_window('Lesandi', f'http://127.0.0.1:{PORT}/', width=1360, height=900, min_size=(720, 560), background_color=store.get('bg', '#fdf5dc'))
speech.tidy(float((store.get('settings') or {}).get('cacheGb', 8)))
webview.start(private_mode=False, storage_path=os.path.join(store.DATA, 'window'), icon=os.path.join(store.ROOT, 'app', 'icon.ico'))
speech.E.stop = True; speech.E.sleep(); os._exit(0)
