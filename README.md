# Countwise: Word Counter & Text Stats

A browser extension for Chrome, Edge, Brave, Opera and other Chromium browsers. It counts words and shows useful text statistics as you type. Built-in **IELTS** modes track the word minimums and include an exam timer.

## Features

- **Live stats:** words, characters (with and without spaces), sentences, paragraphs, unique words, average word and sentence length, reading time and speaking time
- **Readability:** Flesch reading ease score on a visual scale (for English text)
- **Top words:** the words you use most, with common words like "the" filtered out
- **Modes**
  | Mode | Goal | Timer |
  |---|---|---|
  | Free | none | – |
  | IELTS Task 1 | at least 150 words (recommended range 150–200) | 20 min |
  | IELTS Task 2 | at least 250 words (recommended range 250–320) | 40 min |
  | X post | up to 280 characters | – |
  | Custom | at least or at most N words or characters | – |
- **Three ways to count**
  - Click the toolbar icon and paste or type
  - Select text on any page, right-click and choose **Count words in "…"**. The side panel opens with that text loaded.
  - Press **Alt+Shift+W** to count the current selection (you can change this at `chrome://extensions/shortcuts`)
- **Side panel:** keep Countwise open next to the page you're working on
- **Selection count:** select part of your text in the editor to count just that part
- Light, dark and auto themes; the draft is saved automatically; undo after clearing; copy all stats in one click
- Works with any language. Words are split with `Intl.Segmenter`, so Arabic, Chinese, Japanese and others count correctly.

**Counting rules:** hyphenated words (`well-known`) and contractions (`don't`) count as one word, and numbers (`2023`, `3.5`) count as words. These match the rules IELTS uses.

## Install (development)

1. Clone this repo.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and pick the **`extension/`** folder.

The extension itself has no build step. After editing files, click the reload icon on the extension card.

## Develop

The project is self-contained. Its dev tools install into its own `node_modules`, so nothing needs to be installed globally.

```bash
npm install         # installs the dev dependencies (Vitest) locally
npm test            # run the unit tests once
npm run test:watch  # re-run the tests on every save
npm run icons       # regenerate extension/icons/*.png
npm run package     # build dist/countwise-<version>.zip for the stores
```

To publish an update, bump `"version"` in `extension/manifest.json`, run `npm run package`, and upload the new zip to the Chrome Web Store and Microsoft Edge Add-ons dashboards.

```
extension/              ← load this folder in the browser
  manifest.json
  icons/
  src/
    background.js       context menu, keyboard shortcut, opens the side panel
    lib/stats.js        pure counting engine (tested)
    lib/modes.js        modes and goal logic; add new modes here
    lib/format.js       number and time formatting
    lib/selection.js    reads the selected text from a page
    panel/              UI shared by the popup and the side panel
tests/                  Vitest unit tests
scripts/make-icons.mjs  icon generator
```

The extension lives in its own folder so that `node_modules` is never loaded into the browser. Chrome refuses to load a folder that contains file names starting with `_`, and some packages ship files like that.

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

## Privacy

Countwise works entirely offline. Your text stays in your browser's local extension storage and is never sent anywhere.

## Roadmap

- Count history
- Notification when the exam timer runs out while the popup is closed
- More modes (TOEFL, SEO meta description, LinkedIn post, and others)
- Settings page (reading speed, stop words)
- Firefox build
- Chrome Web Store and Edge Add-ons listings

## License

[MIT](LICENSE)
