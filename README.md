# Lesandi

**English** | [Íslenska](README.is.md)

Listen to a book while you read it. Lesandi opens your PDFs, EPUBs and Obsidian notes, and on a phone also Word files and more. It reads them aloud in a natural voice, and follows the words on the page. Everything runs on your own computer or phone: no account, no subscription, and your books never leave it.

![Your library](docs/library.webp)

The app speaks Icelandic, Norwegian, Finnish, Chinese and English. Change the language at the top of **Options**.

## Get it

Both files are in the [latest release](https://github.com/seraphofwind/Lesandi/releases/latest), with their SHA-256 values if you want to check them first. Each comes with one light voice model, ten English voices that run on any device, and can download all the voices listed for it below.

**On a computer:** Windows 10 or 11, 64-bit

1. Download **Lesandi.exe** (about 157 MB) and run it. Windows may say "Windows protected your PC", because the installer is not signed. Choose **More info**, then **Run anyway**.
2. Open Lesandi, add a book and press **Listen**.

**On a phone or tablet:** Android 11 or newer, 64-bit ARM, which is nearly every phone from the last years

1. Download **Lesandi.apk** (about 137 MB) on the phone and open it. Android asks once whether your browser or file app may install apps. Allow it, then choose **Install**.
2. Open Lesandi and press **Find books on this phone**. Allow it once, and Lesandi finds your book files by itself. You can also choose books, or share a book to Lesandi from another app.

Already have an older version on the phone? Install the new file over it. Your books and your places stay.

![Lesandi on a phone](docs/phone.webp)

## Voices

The voices that come with the app work without internet. You can add more inside the app. They come straight from the people who made them, and you download them once.

| Voices | Sound | Download on a computer | Download on a phone |
|---|---|---|---|
| English: 10 light voices | Simple and light | comes with the app | comes with the app |
| English: Quick, 28 voices | Clear and light | 1.3 GB | 0.1 GB |
| Icelandic, 8 voices | Clear and light | 1.4 GB | 0.4 GB |
| Norwegian, 11 voices | Clear and light | 1.1 GB | 0.1 GB |
| Finnish, 1 voice | Clear and light | 1.0 GB | 0.1 GB |
| Chinese, 8 voices | Clear and light | 1.3 GB | 0.1 GB |
| Most human: 25 English, 4 Norwegian, 4 Finnish, 4 Chinese | Close to a real narrator | about 7 GB, with an NVIDIA or AMD graphics card that has 10 GB of memory or more | not on phones |
| Studio, the same 37 narrators | Reads whole paragraphs at once, like a storyteller | about 7 GB, best with 16 GB of graphics memory | not on phones |
| Studio Max, the same 37 narrators | The largest model | about 21 GB, best with 32 GB of graphics memory | not on phones |

On a computer, about 1 GB of each number is the voice engine. It is downloaded only once, so the next voices are much smaller.

Every voice has a short sample in the app. Press its picture to hear it before you download anything. Studio Max plays the samples of the Most human voices.

**Get voices** looks at your computer and tells you which voices work well on it. A voice that is too slow to follow can still prepare a book first. Studio keeps up at about 0.85 times normal speed on an RX 7700 XT. The marks for larger cards are estimates, and Studio Max has not been tested yet. Both come with their own terms: Studio is not for business use. See [THIRD-PARTY.md](THIRD-PARTY.md).

**Voice from a clip.** With the Most human or Studio voices on your computer, you can make a narrator from a recording of your own voice, or of a person who said yes. It reads English, Norwegian, Finnish and Chinese books.

Supported AMD cards: RX 6700 to 6950, 7700 to 7900, and 9060 to 9070, as long as they have 10 GB or more. The most human voices have been tested on an RX 7700 XT only. If they do not work on your card, please open an issue.

![Reading](docs/reading.webp)

## What it does

- **Follows the voice.** The line, sentence or paragraph being read is highlighted, in any color. Click a word to hear the book from there.
- **PDFs as real text.** A PDF opens as flowing text you can resize, recolor and space out. The original pages are one key away. Scanned books can be read too.
- **Made for comfortable reading.** Fonts such as OpenDyslexic, Lexend and Atkinson Hyperlegible, plus size, spacing, width, themes, a reading ruler and fading. There are about 90 options.
- **Just reading.** Hide everything but the text, or let Auto Scroll move the page.
- **Prepare ahead.** Turn a whole book into audio first, then listen without using the graphics card.
- **Keep what you find.** Bookmarks, highlights, notes, search, and your listening time.
- **Take it with you.** Save a PDF as an EPUB, or a book as MP3.
- **Listen with the screen off.** On a phone the reading goes on in your pocket, with buttons on the lock screen and on your headphones. When you leave the book, a small player keeps reading at the bottom of the screen.

### A whole library on the phone

Touch the logo at the top left. The menu holds everything:

- **Your shelves.** Reading now, to read, favorites, not started and finished. Authors, series, formats, length, your best rated, and your own collections.
- **Books that find you.** Lesandi looks through the folders of the phone for PDF, EPUB, Word, FB2, MOBI, web pages and text files, each time you open it.
- **Free books.** About 90 great books in English, Icelandic, Norwegian, Finnish and Chinese, one touch away, from Project Gutenberg.
- **A dictionary that works without internet.** Hold a finger on an English word to see what it means. Keep the word, and practice it later.
- **All your notes in one place.** Every highlight, note and bookmark from every book, ready to share or save as a file.
- **Your listening.** A goal for each day, a calendar of four months, and milestones.
- **A trash.** A book you remove waits there with its notes, until you empty it.

## Private

Lesandi goes online only when you ask it to download more voices: from Hugging Face, PyPI, PyTorch, GitHub and AMD. On a phone it also gets a free book from Project Gutenberg when you touch one. Your library, places and audio stay in the folder where you installed it. On a phone they stay inside the app, so removing the app removes them too. Lesandi looks for book files only if you allow it, and nothing about them leaves the phone.

## Build it yourself

With Python 3.12 and [Inno Setup 6](https://jrsoftware.org/isinfo.php) on Windows:

```
python build/build.py small
python build/build.py full
```

This makes `dist/Lesandi.exe`, and `dist/Lesandi-Setup.exe` (1.1 GB), which already holds seven voices in five languages.

For the phone, with Python 3.14, a Java development kit and the Android SDK:

```
python android/build.py aarch64
```

This makes `dist/Lesandi.apk`. The first build makes its own signing key.

## Licence

[AGPL-3.0](LICENSE). Lesandi uses a lot of work by other people: see [THIRD-PARTY.md](THIRD-PARTY.md).
