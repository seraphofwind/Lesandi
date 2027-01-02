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
| The dictionary: [Open English WordNet](https://github.com/globalwordnet/english-wordnet) 2026, made from Princeton WordNet. `android/dictionary.py` packs it into one file | CC BY 4.0, WordNet License |

The small installer also holds the English model of KittenTTS 2 Nano and the English part of eSpeak NG.

Both installers hold a voice file for Kokoro-82M that sounds like the narrator Sebastian. The model that speaks with it is downloaded only when you ask for it. That file was made for Lesandi from the Kokoro voice Fable and from speech that was generated with VoxCPM2. All of these are under Apache-2.0.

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
| [xn-ptts](https://github.com/gradium-ai/xn-ptts) by Gradium, the player of the Natural voices, compiled from its source. `Cargo.lock` there lists the Rust packages in it, such as Tokenizers, Rayon, gemm and RustFFT | MIT or Apache-2.0. The packages: MIT, Apache-2.0, BSD, Zlib, Unicode-3.0 |
| The dictionary: [Open English WordNet](https://github.com/globalwordnet/english-wordnet) 2026, made from Princeton WordNet. `android/dictionary.py` packs it into one file | CC BY 4.0, WordNet License |

The phone app also holds the voice file of Sebastian that is described above, and it also downloads the model only when you ask for it.

## The Bookstore

Lesandi holds only the list of books in `app/catalog`. It gets a book when you ask for it.

| Library | What you get |
|---|---|
| [Project Gutenberg](https://www.gutenberg.org) | Books that are in the public domain in the USA. The list and the descriptions come from its catalogue |
| [OpenStax](https://openstax.org) | Textbooks. Most are under CC BY-NC-SA 4.0 or CC BY 4.0, as each book says |
| [Icelandic Saga Database](https://sagadb.org) | The sagas of Icelanders, in the public domain |
| [Internet Archive](https://archive.org) | Scanned books from before 1932, only when you search |
| [Wikisource](https://wikisource.org) | Texts that volunteers typed, CC BY-SA 4.0, only when you search |

Some covers show a painting in the public domain. The choice of these paintings, and some short descriptions, come from [Standard Ebooks](https://standardebooks.org), which gives them away under CC0. All other covers were drawn for Lesandi.

## Paintings

The 39 paintings behind the library were painted between 1432 and 1609 and are in the public domain. The title, the painter and the year of each one stand in the app and in `app/web/art.js`. The pictures come from [Wikimedia Commons](https://commons.wikimedia.org), which marks them as public domain, and from the open collection of the [Cleveland Museum of Art](https://www.clevelandart.org), CC0.

### The plant in Your climb

Cut out of old plates and paintings, all in the public domain. The pictures come from Wikimedia Commons and from the open access collection of The Met.

| Part | Work |
|---|---|
| Stem, tendrils, and some flowers, leaves and insects | Maria Sibylla Merian, *Metamorphosis insectorum Surinamensium*, first published 1705, [hand-coloured copy KW 1792 A 19](https://commons.wikimedia.org/wiki/File:Metamorphosis_insectorum_Surinamensium_-_KW_1792_A_19_-_plaat37.jpg), plates 15, 21, 24, 30, 31, 33, 34, 36, 37, 42, 45, 47, 53, 56 and 58 |
| The other flowers, leaves and a butterfly | Pierre-Joseph Redouté, *Choix des plus belles fleurs et des plus beaux fruits*, 1827 to 1833 |
| Grass | Albrecht Dürer, [The Great Piece of Turf](https://commons.wikimedia.org/wiki/File:Albrecht_Dürer_-_The_Large_Piece_of_Turf,_1503_-_Google_Art_Project.jpg), 1503 |
| Clouds | Philips Koninck, [A Panoramic Landscape with a Country Estate](https://www.metmuseum.org/art/collection/search/436830) and [An Extensive Wooded Landscape](https://www.metmuseum.org/art/collection/search/436831); Salomon van Ruysdael, [Ferry near Gorinchem](https://www.metmuseum.org/art/collection/search/437589); Jacob van Ruisdael, [Wheat Fields](https://www.metmuseum.org/art/collection/search/437549) |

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
| Fish Audio S2 Pro (Studio) | huggingface.co/ggml-org/s2-pro-GGUF, made from huggingface.co/fishaudio/s2-pro | Fish Audio Research License, not for business. Built with Fish Audio |
| llama.cpp (runs the Studio voices) | github.com/ggml-org/llama.cpp | MIT |
| Kokoro-82M (Quick and Chinese voices, and the small Sebastian) | huggingface.co/hexgrad. For the phone, for the small Sebastian and for speech that the computer makes for the phone: huggingface.co/onnx-community | Apache-2.0 |
| Phonon 31M and its voices (Natural, on the phone) | huggingface.co/gradium | Apache-2.0 |
| Supertonic 3 and its voices (More Finnish, on the phone). `android/phone/app/supertonic.py` follows the maker's example, which is MIT | huggingface.co/supertone-oss-archive/supertonic-3, by Supertone | [BigScience Open RAIL-M](https://huggingface.co/supertone-oss-archive/supertonic-3/blob/main/LICENSE). Free to use, also for business, but not for the harmful uses in its Attachment A. This counts for everyone who uses these voices |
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
