"""Recognises the words in scanned pages. RapidOCR is not made for Android, so this does the same with Tesseract, which comes with the PDF library."""
import os
import numpy as np, pymupdf
import store
DATA = os.path.join(store.ROOT, 'models', 'tess'); NAMES = {'is': 'isl', 'nb': 'nor', 'fi': 'fin', 'zh': 'chi_sim'}


class Lines:
    def __init__(self, boxes, txts): self.boxes, self.txts = boxes, txts


class RapidOCR:
    def __init__(self, **_):
        lang = NAMES.get((store.get('settings') or {}).get('lang')); self.lang = 'eng' + ('+' + lang if lang else '')
    def __call__(self, image):
        rgb = np.ascontiguousarray(image[:, :, ::-1]); h, w, _ = rgb.shape
        page = pymupdf.open('pdf', pymupdf.Pixmap(pymupdf.csRGB, w, h, rgb.tobytes(), False).pdfocr_tobytes(compress=False, language=self.lang, tessdata=DATA))[0]; k = w / page.rect.width; boxes, txts = [], []
        for b in page.get_text('dict', flags=3)['blocks']:
            for l in b.get('lines', []):
                t = ' '.join(s['text'].strip() for s in l['spans'] if s['text'].strip())
                if t: x0, y0, x1, y1 = (v * k for v in l['bbox']); boxes.append([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); txts.append(t)
        return Lines(boxes, txts)
