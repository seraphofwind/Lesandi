# Lesandi

**English** | [Íslenska](README.is.md)

Listen to a book while you read it. Lesandi opens PDFs, EPUBs, Word files, FB2 and MOBI books, web pages and Obsidian notes. It reads them aloud in a natural voice, and follows the words on the page. Everything runs on your own computer or phone: no account, no subscription, and your books are never sent to anyone.

![Your library](docs/library.webp)

The app speaks Icelandic, Norwegian, Finnish, Chinese and English. Change the language at the top of **Options**.

## Get it

Both files are in the [latest release](https://github.com/seraphofwind/Lesandi/releases/latest), with their SHA-256 values if you want to check them first. Each comes with one light voice model, ten English voices that run on any device, and can download all the voices listed for it below.

**On a computer:** Windows 10 or 11, 64-bit

1. Download **Lesandi.exe** (about 208 MB) and run it. Windows may say "Windows protected your PC", because the installer is not signed. Choose **More info**, then **Run anyway**.
2. Open Lesandi, add a book and press **Listen**.

**On a phone or tablet:** Android 11 or newer, 64-bit ARM, which is nearly every phone from the last years

1. Download **Lesandi.apk** (about 193 MB) on the phone and open it. Android asks once whether your browser or file app may install apps. Allow it, then choose **Install**.
2. Open Lesandi and press **Find books on this phone**. Allow it once, and Lesandi finds your book files by itself. You can also choose books, or share a book to Lesandi from another app.

Already have an older version on the phone? Install the new file over it. Your books and your places stay.

![Lesandi on a phone](docs/phone.webp)

## Voices

The voices that come with the app work without internet. You can add more inside the app. They come straight from the people who made them, and you download them once.

| Voices | Sound | Download on a computer | Download on a phone |
|---|---|---|---|
| English: 10 light voices | Simple and light | comes with the app | comes with the app |
| English: Sebastian, a deep and elegant British narrator | A small copy of the Sebastian in Most human. Needs no graphics card | 92 MB | 92 MB |
| English: Natural, 30 voices | Lively and clear | not on computers | 72 MB, for phones from about 2018 or newer |
| English: Quick, 28 voices | Clear and light | 1.1 GB | 0.1 GB, or 15 MB when Sebastian is already there |
| Icelandic, 8 voices | Clear and light | 1.2 GB | 0.4 GB |
| Norwegian, 11 voices | Clear and light | 0.9 GB | 0.1 GB |
| Finnish, 1 voice | Clear and light | 0.8 GB | 63 MB |
| More Finnish, 10 voices | New, see below | not on computers | 0.4 GB, for newer phones with much memory |
| Chinese, 8 voices | Clear and light | 1.1 GB | 0.1 GB, or 23 MB when Sebastian or Quick is already there |
| Most human: 25 English, 4 Norwegian, 4 Finnish, 4 Chinese | Close to a real narrator | 7 to 8 GB, with an NVIDIA or AMD graphics card that has 10 GB of memory or more | not on phones |
| Studio, the same 37 narrators | Reads whole paragraphs at once, like a storyteller | about 7 GB, best with 16 GB of graphics memory | not on phones |

On a computer, at least 0.8 GB of each number in GB is the voice engine. It is downloaded only once, so the next voices are much smaller. The small Sebastian does not need it.

Every voice has a short sample in the app. Press its picture to hear it before you download anything.

**Get voices** looks at your computer and tells you which voices work well on it. A voice that is too slow to follow can still prepare a book first. Studio keeps up at about 0.85 times normal speed on an RX 7700 XT. The marks for other cards are estimates. Studio comes with its own terms: it is not for business use. See [THIRD-PARTY.md](THIRD-PARTY.md).

**Voice from a clip.** With the Most human or Studio voices on your computer, you can make a narrator from a recording of your own voice, or of a person who said yes. It reads English, Norwegian, Finnish and Chinese books.

**More Finnish.** These ten voices read only on the phone. They are new here and have not been tried on a real phone yet, so please open an issue if they do not work on yours. They are bigger than the other voices for a phone. Their makers have ended the project, so there will be no updates. They come with one rule: never use them to harm or mislead anyone. See [THIRD-PARTY.md](THIRD-PARTY.md).

Supported AMD cards: RX 6700 to 6950, 7700 to 7900, and 9060 to 9070, as long as they have 10 GB or more. The most human voices have been tested on an RX 7700 XT only. If they do not work on your card, please open an issue.

### Your computer can make the speech for your phone

Sebastian, the Quick voices and the Chinese voices are more work for a phone than the light ones. Your computer can do that work, and your phone then only plays the speech.

1. On the computer, open **Options**, then **Voice**, and turn on **Make speech for my phone**. A code of six digits appears. The first time, 92 MB is downloaded, unless the small Sebastian is already there.
2. On the phone, open **Options**, then **Voice**, then **Speech from my computer**, and type the code. You do this only once.

It is off until you turn it on. Both need the same network, and Lesandi must be open on the computer. Everything between the two is encrypted.

When you choose Sebastian on the phone, Lesandi asks who makes his speech: **This Device** or **My computer**. This Device is the default, and then you need nothing on a computer.

![Reading](docs/reading.webp)

## What it does

- **Follows the voice.** The line, sentence or paragraph being read is highlighted, in any color. Click a word to hear the book from there.
- **PDFs as real text.** A PDF opens as flowing text you can resize, recolor and space out. The original pages are one key away. Scanned books can be read too.
- **A Bookstore of free books.** More than 78,000 books in about 90 rows, from stories and plays to science and school books. Nothing is downloaded until you ask for a book. Search all of them without internet. With internet, the same search also finds millions of old books that libraries scanned for the Internet Archive.
- **Reads only what you want to hear.** Skip headers and footers, citations, web addresses, footnotes, tables, and text in parentheses, brackets or braces. Each has its own switch.
- **Made for comfortable reading.** Fonts such as OpenDyslexic, Lexend and Atkinson Hyperlegible, plus size, spacing, width, themes, a reading ruler and fading. There are about 90 options.
- **Paintings of the old masters.** Hang any of 39 paintings behind your library, in any theme.
- **Just reading.** Hide everything but the text, or let Auto Scroll move the page.
- **Prepare ahead.** Turn a whole book into audio first, then listen without using the graphics card.
- **Keep what you find.** Bookmarks, highlights, notes and search.
- **Words worth keeping.** Choose a word in a book to underline and keep it, add a note, or search for it on the web. An English dictionary that works without internet tells you what it means. The words you keep stand together in **Your words**, with the sentence where you met them.
- **Your listening in graphs.** Weeks, months and years, the time of day, your books and voices, your speed, when you will finish a book, and a calendar.
- **Your climb.** A plant that grows one step every day, from the grass up into the clouds. Each day is a circle of light on its stem, golden when you listened, and your milestones stand beside their day. Click a light to see which books you heard that day, when, and for how long. The pictures come from old plates and paintings by Maria Sibylla Merian, Redouté and Dürer.
- **Take it with you.** Save a PDF as an EPUB, or a book as MP3.
- **Listen with the screen off.** On a phone the reading goes on in your pocket, with buttons on the lock screen and on your headphones. When you leave the book, a small player keeps reading at the bottom of the screen.

![Your climb](docs/climb.webp)

![The Bookstore](docs/bookstore.webp)

### A whole library

The menu holds everything. On a computer it stands on the left. On a phone, touch the logo at the top left.

- **Your shelves.** Reading now, to read, favorites, not started and finished. Authors, series, formats, length, your best rated, and your own collections.
- **Books that find you.** On a phone, Lesandi looks through your folders for PDF, EPUB, Word, FB2, MOBI, web pages and text files, each time you open it.
- **Words under your finger.** On a phone, hold a finger on words in a book to copy, highlight, translate or share them, or to look one up. Practice the words you kept later, one card at a time.
- **All your notes in one place.** Every highlight, note and bookmark from every book, ready to save as a file.
- **Your listening.** Graphs, your climb, and a goal for each day.
- **A trash.** A book you remove waits there with its notes, until you empty it.

## Private

Lesandi goes online only when you ask it to. More voices come from Hugging Face, PyPI, PyTorch, GitHub and AMD. The Bookstore gets the description of a book when you open its page, and the book itself when you ask for it, from the library named there: Project Gutenberg, OpenStax, the Icelandic Saga Database, the Internet Archive or Wikisource. When you search in the Bookstore, your words also go to the Internet Archive and Wikisource, which answer with their books. If you let your computer make the speech for your phone, the phone sends it the sounds of each sentence. They stay on your own network, encrypted, and never go to the internet. Your library, places and audio stay in the folder where you installed it. On a phone they stay inside the app, so removing the app removes them too. Web search opens Google in your browser with the words you chose, on a computer and on a phone. Translate on a phone gives them to the translate app you have there. Lesandi looks for book files only if you allow it, and nothing about them leaves the phone.

## Build it yourself

With Python 3.12 and [Inno Setup 6](https://jrsoftware.org/isinfo.php) on Windows:

```
python build/build.py small
python build/build.py full
```

This makes `dist/Lesandi.exe`, and `dist/Lesandi-Setup.exe` (1.1 GB), which already holds seven voices in five languages.

For the phone, also on Windows, with Python 3.14, Git, [Android Studio](https://developer.android.com/studio) and [Rust](https://rustup.rs). In the SDK Manager of Android Studio, get build tools 35.0.0, platform 35 and NDK 28.2.13676358.

```
rustup target add aarch64-linux-android
python android/build.py aarch64
```

This makes `dist/Lesandi.apk`. The first build takes longer: it compiles the player of the Natural voices and makes its own signing key.

## Licence

[AGPL-3.0](LICENSE). Lesandi uses a lot of work by other people: see [THIRD-PARTY.md](THIRD-PARTY.md).
