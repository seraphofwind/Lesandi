# Work by other people

Lesandi is free software under the GNU Affero General Public License 3.0 (see `LICENSE`). It stands on this work:

## Inside the Windows installer

| What | Licence |
|---|---|
| Python 3.12 | PSF License |
| PyMuPDF and MuPDF (reads PDF files) | AGPL-3.0 |
| RapidOCR and its PaddleOCR models (reads scanned pages) | Apache-2.0 |
| ONNX Runtime | MIT |
| OpenCV | Apache-2.0 |
| pywebview, pythonnet, clr_loader, bottle, proxy_tools | BSD / MIT |
| NumPy, Shapely, lxml, Beautiful Soup, Soup Sieve, Pillow, PyYAML, OmegaConf, Requests, urllib3, idna, charset-normalizer, protobuf, FlatBuffers, packaging, pyclipper, cffi, pycparser, six, colorama, colorlog, typing_extensions, pip | BSD / MIT / Apache-2.0 / PSF |
| tqdm, certifi | MPL-2.0 |
| python-soundfile, with libsndfile | BSD, LGPL-2.1 |

The small installer also holds the English model of KittenTTS 2 Nano and the English part of eSpeak NG.

The full installer also holds seven voices and the voice engine that runs them: Kokoro-82M with Michael, George, Hazel and Yunxi, the Piper voices Búi, Lars and Harri, wav2vec2-base-960h, PyTorch for processors, Piper, jieba, phonemizer-fork, espeak-ng, and the packages listed in `app/voices.txt`. Their sources and licences are in the next table.

Each Python package keeps its own licence file in `python\Lib\site-packages` or `engine\cpu`.

## Inside the phone app

The Android app runs the same Python program. Its parts come ready-made from the [Termux](https://github.com/termux/termux-packages) packages, where the recipe and the source of each one can be found. `android/parts.py` downloads them and `android/build.py` puts them together.

| What | Licence |
|---|---|
| Python 3.14 | PSF License |
| PyMuPDF and MuPDF (reads PDF files) | AGPL-3.0 |
| Tesseract, Leptonica and the Tesseract language files for English, Icelandic, Norwegian, Finnish and Chinese (read scanned pages) | Apache-2.0, BSD |
| ONNX Runtime, Protocol Buffers, Abseil, RE2 | MIT, BSD, Apache-2.0, BSD |
| NumPy, lxml, OpenBLAS | BSD |
| eSpeak NG, with pcaudiolib | GPL-3.0 |
| libsndfile, LAME, mpg123 | LGPL-2.1, LGPL-2.0, LGPL-2.1 |
| Opus, Ogg, Vorbis, FLAC | BSD |
| PulseAudio, GLib | LGPL-2.1 |
| OpenSSL, D-Bus | Apache-2.0, AFL-2.1 or GPL-2.0 |
| libxml2, libxslt, Expat, HarfBuzz, Graphite, Brotli, curl, nghttp2, nghttp3, ngtcp2, libffi, giflib | MIT or similar. Graphite: LGPL-2.1, MPL or GPL-2.0 |
| FreeType, libpng, libjpeg-turbo, libtiff, libwebp, OpenJPEG, Gumbo | FreeType License, libpng, BSD, libtiff, BSD, BSD, Apache-2.0 |
| jbig2dec | AGPL-3.0 |
| libiconv | LGPL-2.1 |
| zlib, bzip2, XZ, Zstandard, libarchive, libssh2, PCRE2, SQLite | zlib, bzip2, 0BSD, BSD, BSD, BSD, BSD, public domain |
| LLVM libc++, libandroid-support and the small Termux helper libraries | Apache-2.0 with LLVM exception, MIT, BSD |
| Certificates from Mozilla | MPL-2.0 |
| Beautiful Soup, Soup Sieve, misaki, pypinyin, cn2an, proces, ordered-set, typing_extensions | MIT, MIT, Apache-2.0, MIT, MIT, MIT, MIT, PSF |
| The English model of KittenTTS 2 Nano | Apache-2.0 |
| The dictionary: [Open English WordNet](https://github.com/globalwordnet/english-wordnet) 2026, made from Princeton WordNet. `android/dictionary.py` packs it into one file | CC BY 4.0, WordNet License |

The page with free books gets each book from [Project Gutenberg](https://www.gutenberg.org) when you touch it. These books are in the public domain in the USA.

## Fonts

All under the SIL Open Font License 1.1: Lexend, Atkinson Hyperlegible Next, OpenDyslexic, Andika, Comic Neue, Nunito, Literata, Source Serif, Bricolage Grotesque.

## Voices, and what runs them

Some of this is in the installer and the phone app, as listed above. The app downloads the rest, only when you ask for more voices.

| What | From | Licence |
|---|---|---|
| VoxCPM2 | huggingface.co/openbmb | Apache-2.0 |
| KittenTTS 2 Nano (the light voices) | huggingface.co/KittenML | Apache-2.0 |
| eSpeak NG | github.com/espeak-ng/espeak-ng | GPL-3.0 |
| misaki (its table of sounds is used in `app/tiny.py`) | github.com/hexgrad/misaki | Apache-2.0 |
| Fish Audio Drama 3 (Studio Max) | huggingface.co/LattifAI/Drama-3-GGUF, made from huggingface.co/fishaudio/drama-3 | Fish Audio Community License. Built with Fish Audio |
| Fish Audio S2 Pro (Studio) | huggingface.co/ggml-org/s2-pro-GGUF, made from huggingface.co/fishaudio/s2-pro | Fish Audio Research License, not for business. Built with Fish Audio |
| llama.cpp (runs the Studio voices) | github.com/ggml-org/llama.cpp | MIT |
| Kokoro-82M (Quick and Chinese voices) | huggingface.co/hexgrad, and for the phone huggingface.co/onnx-community | Apache-2.0 |
| Piper voices (Icelandic, Norwegian, Finnish) | huggingface.co/rhasspy/piper-voices | MIT, trained on the recordings below |
| Talrómur, Icelandic recordings, Reykjavík University | hdl.handle.net/20.500.12537/104 | CC BY 4.0 |
| Norwegian recordings, the National Library of Norway | nb.no/sprakbanken | CC0 |
| Finnish Single Speaker Speech Dataset | kaggle.com/bryanpark | CC0 |
| wav2vec2-base-960h | huggingface.co/facebook | Apache-2.0 |
| PyTorch | pytorch.org, or AMD for AMD cards | BSD-3-Clause |
| Piper | pypi.org | GPL-3.0 |
| jieba (splits Chinese into words) | pypi.org | MIT |
| phonemizer-fork, espeak-ng | pypi.org | GPL-3.0 |
| Other Python packages listed in `app/voices.txt` | pypi.org | their own licences |

The narrator recordings in `app/voices` were generated with VoxCPM2. The samples in `app/web/samples` were made with the voices they belong to. They are not recordings of real people.
