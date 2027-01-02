"""The small copy of Sebastian: the same model, voice and sounds as on the phone, on any processor, without PyTorch. Reads and answers the same JSON lines as engine.py."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); HOME = os.path.join(os.path.dirname(HERE), 'models', 'phone'); sys.path.insert(0, HERE)
import numpy as np
import tiny
from sound import quick
IDS = json.load(open(os.path.join(HOME, 'tokenizer.json'), encoding='utf8'))['model']['vocab']; NET = tiny.session(os.path.join(HOME, 'model.onnx'))


def say(j): return quick(j['out'], tiny.spell(j['words'], tiny.british, IDS), NET, IDS, np.fromfile(os.path.join(HERE, 'voices', j['voice']['name'] + '.bin'), np.float32).reshape(-1, 1, 256))


if __name__ == '__main__': tiny.serve(say)
