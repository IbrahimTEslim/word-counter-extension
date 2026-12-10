<div align="center">

<img src="extension/icons/icon-128.png" width="88" alt="Countwise logo">

# Countwise

**A fast, private word counter for your browser.** It shows live text stats as you type, with built-in IELTS modes and an exam timer.

[![Get it on Microsoft Edge Add-ons](https://img.shields.io/badge/Microsoft_Edge-Get_the_add--on-0078D7?style=for-the-badge&logo=microsoftedge&logoColor=white)](https://microsoftedge.microsoft.com/addons/detail/countwise-%E2%80%94-word-counter-/cgljnphipafnnbaddnfopeeeambdhdka)

![Manifest V3](https://img.shields.io/badge/Manifest-V3-5b5cf0)
![No tracking](https://img.shields.io/badge/data-stays_on_your_device-14a053)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)

<a href="Countwise-promo-with-sound.mp4"><img src="docs/countwise-film.jpg" alt="Watch the 28-second Countwise film" width="800"></a>

[**Watch the 28-second film**](Countwise-promo-with-sound.mp4) · [Download](Countwise-promo-with-sound.mp4?raw=true)

</div>

---

## Why Countwise?

- **Instant.** Open it, paste or type, and the numbers update with every keystroke.
- **Made for exams.** IELTS Task 1 and Task 2 modes show how many words you still need and include a countdown timer.
- **Counts the right way.** Hyphenated words and contractions count as one word, and numbers count as words, matching IELTS rules.
- **Private.** Works offline. Your text never leaves your browser.
- **Any language.** Arabic, Chinese, Japanese and other languages count correctly, not just English.

## Features

<div align="center">

<img src="docs/popup-light.png" width="300" alt="Countwise in light mode, IELTS Task 2">
&nbsp;&nbsp;
<img src="docs/popup-dark.png" width="300" alt="Countwise in dark mode, IELTS Task 1">

</div>

### Live stats
Words · characters (with and without spaces) · sentences · paragraphs · unique words · reading time · speaking time · readability score · average word and sentence length · your most-used words

### Modes

| Mode | Goal | Timer |
|---|---|---|
| **Free** | none, just count | – |
| **IELTS Task 1** | at least 150 words (recommended 150–200) | 20 min |
| **IELTS Task 2** | at least 250 words (recommended 250–320) | 40 min |
| **X post** | up to 280 characters | – |
| **Custom** | at least or at most any number of words or characters | – |

A progress ring shows where you are. It turns green when you reach the minimum, violet above the recommended range, amber near a character limit, and red when you go over. The exam timer keeps running even if you close the popup.

### Four ways to count
1. **Toolbar popup:** click the icon and paste or type.
2. **Right-click:** select text on any page and choose **Count words in "…"**. The side panel opens with that text loaded.
3. **Keyboard shortcut:** press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>W</kbd> to count the current selection. You can change it at `edge://extensions/shortcuts`.
4. **Side panel:** keep Countwise open next to the page you're writing on.

### Small touches
- Select part of your text to see how many words that part has.
- Light, dark or system theme.
- Your draft is saved automatically, and **Clear** can be undone.
- **Copy stats** copies a clean summary of all stats to the clipboard.

## Install

**Microsoft Edge:** [get it from Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/countwise-%E2%80%94-word-counter-/cgljnphipafnnbaddnfopeeeambdhdka).

**Chrome, Brave, Opera and other Chromium browsers:** not on the Chrome Web Store yet. Until then, install it from source:

1. Download or clone this repo.
2. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and choose the **`extension/`** folder.

## Privacy

Countwise has no servers, no analytics and no tracking. Your text and settings are stored only in your browser's local extension storage.

Why it asks for each permission:

| Permission | Used for |
|---|---|
| `storage` | Saving your draft, mode and theme |
| `contextMenus` | The right-click "Count words" menu item |
| `sidePanel` | The side panel view |
| `activeTab`, `scripting` | Reading the text you selected on the current page, only when you ask it to |

## Development

There's no build step for the extension itself: it's plain JavaScript, HTML and CSS. The project's dev tools install into its own `node_modules`, so nothing needs to be installed globally.

```bash
npm install         # installs the dev tools (Vitest) locally
npm test            # run the unit tests
npm run test:watch  # re-run the tests on every save
npm run icons       # regenerate extension/icons/*.png
npm run package     # build dist/countwise-<version>.zip for the stores
```

After editing, click ↻ on the extension card in `edge://extensions` to reload it.

### Project structure

```
extension/                ← the extension; this is the folder you load in the browser
├── manifest.json
├── icons/
└── src/
    ├── background.js     right-click menu, keyboard shortcut, side panel
    ├── lib/
    │   ├── stats.js      counting engine (pure functions, unit-tested)
    │   ├── modes.js      modes and goal logic; add new modes here
    │   ├── format.js     number and time formatting
    │   └── selection.js  reads the selected text from a page
    └── panel/            UI shared by the popup and the side panel
tests/                    Vitest unit tests
scripts/                  icon generator and store packager (Node built-ins only)
docs/                     screenshots
```

### Adding a mode

Add an entry to `MODES` in [extension/src/lib/modes.js](extension/src/lib/modes.js) and its id to `MODE_ORDER`:

```js
toefl: {
  id: 'toefl',
  label: 'TOEFL Writing',
  eyebrow: 'TOEFL · Academic discussion',
  goal: { unit: 'words', min: 100 },
  minutes: 10,
},
```

### Releasing

1. Bump `"version"` in `extension/manifest.json`.
2. Run `npm run package`.
3. Upload `dist/countwise-<version>.zip` in the Edge Add-ons dashboard (and the Chrome Web Store, once it's listed there).

## Contributing

Bug reports and ideas are welcome. Please [open an issue](https://github.com/IbrahimTEslim/word-counter-extension/issues). For code changes, run `npm test` before opening a pull request.

## License

[MIT](LICENSE) © 2026 Ibrahim Isleem
