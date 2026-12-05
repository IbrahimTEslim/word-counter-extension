import { computeStats, tokenizeWords } from '../lib/stats.js';
import { MODES, MODE_ORDER, DEFAULT_CUSTOM, resolveGoal, evaluateGoal, unitLabel } from '../lib/modes.js';
import { formatNumber, formatDecimal, formatDuration, formatClock } from '../lib/format.js';
import { readSelection } from '../lib/selection.js';

// ---------- Environment ----------
// `ext` is null when the page is opened outside the extension (handy for UI work).
const ext = globalThis.chrome?.storage ? globalThis.chrome : null;
// boot.js already set the view class before the first paint; re-check here in case it guessed wrong.
const root = document.documentElement;
const isPopup = !!ext?.extension?.getViews?.({ type: 'popup' })?.includes(window);
root.classList.toggle('view-popup', isPopup);
root.classList.toggle('view-side', !isPopup);

const store = {
  async get(keys) {
    if (ext) return ext.storage.local.get(keys);
    const out = {};
    for (const k of keys) {
      const v = localStorage.getItem(`countwise:${k}`);
      if (v != null) out[k] = JSON.parse(v);
    }
    return out;
  },
  async set(obj) {
    if (ext) return ext.storage.local.set(obj);
    for (const [k, v] of Object.entries(obj)) localStorage.setItem(`countwise:${k}`, JSON.stringify(v));
  },
};

// ---------- Elements ----------
const $ = (id) => document.getElementById(id);
const els = {
  themeBtn: $('themeBtn'),
  sidePanelBtn: $('sidePanelBtn'),
  modeTabs: $('modeTabs'),
  hero: $('hero'),
  ringBar: $('ringBar'),
  bigValue: $('bigValue'),
  bigLabel: $('bigLabel'),
  eyebrow: $('eyebrow'),
  headline: $('headline'),
  detail: $('detail'),
  timer: $('timer'),
  timerTime: $('timerTime'),
  timerToggle: $('timerToggle'),
  timerReset: $('timerReset'),
  customGoal: $('customGoal'),
  cgKind: $('cgKind'),
  cgTarget: $('cgTarget'),
  cgUnit: $('cgUnit'),
  input: $('input'),
  grabBtn: $('grabBtn'),
  selInfo: $('selInfo'),
  copyTextBtn: $('copyTextBtn'),
  clearBtn: $('clearBtn'),
  miniStats: $('miniStats'),
  avgWord: $('avgWord'),
  avgSentence: $('avgSentence'),
  lineCount: $('lineCount'),
  readScore: $('readScore'),
  readLabel: $('readLabel'),
  readHint: $('readHint'),
  readMarker: $('readMarker'),
  topWords: $('topWords'),
  topWordsEmpty: $('topWordsEmpty'),
  copyStatsBtn: $('copyStatsBtn'),
  toast: $('toast'),
  toastMsg: $('toastMsg'),
  toastAction: $('toastAction'),
};

// ---------- State ----------
const state = {
  text: '',
  mode: 'free',
  theme: 'auto',
  custom: { ...DEFAULT_CUSTOM },
  timers: {}, // per mode: { running, endsAt, remainingMs }
};
let stats = computeStats('');

const RING_LENGTH = 2 * Math.PI * 52;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Key stats (shown in the hero card, visible without scrolling) ----------
const MINI_STATS = [
  { label: 'Characters', value: (s) => s.characters, fmt: formatNumber },
  { label: 'No spaces', value: (s) => s.charactersNoSpaces, fmt: formatNumber },
  { label: 'Sentences', value: (s) => s.sentences, fmt: formatNumber },
  { label: 'Paragraphs', value: (s) => s.paragraphs, fmt: formatNumber },
  { label: 'Unique words', value: (s) => s.uniqueWords, fmt: formatNumber },
  { label: 'Reading time', value: (s) => s.readingTimeSec, fmt: formatDuration },
  { label: 'Speaking time', value: (s) => s.speakingTimeSec, fmt: formatDuration },
  { label: 'Readability', value: (s) => s.readability?.score ?? 0, fmt: (v, s) => (s.readability ? String(v) : '—') },
];

const miniEls = MINI_STATS.map((m) => {
  const el = document.createElement('div');
  el.className = 'mini';
  el.innerHTML = '<div class="mini-value"></div><div class="mini-label"></div>';
  el.lastElementChild.textContent = m.label;
  els.miniStats.append(el);
  return el;
});

// ---------- Rendering ----------
function renderTabs() {
  els.modeTabs.replaceChildren(
    ...MODE_ORDER.map((id) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mode-tab';
      b.textContent = MODES[id].label;
      b.setAttribute('aria-pressed', String(id === state.mode));
      b.addEventListener('click', () => setMode(id));
      return b;
    })
  );
}

function animateNumber(el, to) {
  const from = Number(el.dataset.value) || 0;
  el.dataset.value = to;
  el.dataset.len = String(Math.min(7, formatNumber(to).replace(/\D/g, '').length));
  cancelAnimationFrame(el._raf);
  if (reduceMotion || root.classList.contains('booting') || Math.abs(to - from) < 3) {
    el.textContent = formatNumber(to);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - start) / 320);
    const eased = 1 - (1 - p) ** 3;
    el.textContent = formatNumber(Math.round(from + (to - from) * eased));
    if (p < 1) el._raf = requestAnimationFrame(step);
  };
  el._raf = requestAnimationFrame(step);
}

function renderHero() {
  const mode = MODES[state.mode];
  const goal = resolveGoal(state.mode, state.custom);
  const result = evaluateGoal(goal, stats);
  const unit = goal?.unit ?? 'words';
  const value = unit === 'characters' ? stats.characters : stats.words;

  animateNumber(els.bigValue, value);
  els.bigLabel.textContent = unitLabel(unit, value);
  els.hero.dataset.state = result ? result.state : 'free';
  els.ringBar.style.strokeDashoffset = String(RING_LENGTH * (1 - (result?.progress ?? 0)));
  els.eyebrow.textContent = mode.eyebrow;

  if (result) {
    els.headline.textContent = result.headline;
    els.detail.textContent = result.detail;
  } else if (stats.words === 0) {
    els.headline.textContent = 'Ready when you are';
    els.detail.textContent = 'Paste or type to see live stats';
  } else {
    els.headline.textContent = `${formatNumber(stats.characters)} ${unitLabel('characters', stats.characters)}`;
    els.detail.textContent = `${formatDuration(stats.readingTimeSec)} read · ${formatNumber(stats.sentences)} ${
      stats.sentences === 1 ? 'sentence' : 'sentences'
    }`;
  }
}

function renderMiniStats() {
  MINI_STATS.forEach((m, i) => {
    const v = m.value(stats);
    const text = m.fmt(v, stats);
    miniEls[i].firstElementChild.textContent = text;
    miniEls[i].title = `${m.label}: ${text}`;
    miniEls[i].classList.toggle('zero', !v);
  });
}

function renderReadability() {
  els.avgWord.textContent = stats.words ? `${formatDecimal(stats.avgWordLength)} chars` : '—';
  els.avgSentence.textContent = stats.sentences ? `${formatDecimal(stats.avgSentenceLength)} words` : '—';
  els.lineCount.textContent = formatNumber(stats.lines);

  const r = stats.readability;
  if (!r) {
    els.readScore.textContent = '—';
    els.readLabel.textContent = '—';
    els.readHint.textContent = stats.words ? 'Available for English text' : 'Add a few sentences of English text';
    els.readMarker.hidden = true;
    return;
  }
  els.readScore.textContent = String(r.score);
  els.readLabel.textContent = r.label;
  els.readHint.textContent = r.audience;
  els.readMarker.hidden = false;
  els.readMarker.style.left = `${r.score}%`;
}

function renderTopWords() {
  const list = stats.topWords;
  els.topWordsEmpty.hidden = list.length > 0;
  const max = list[0]?.count ?? 1;
  els.topWords.replaceChildren(
    ...list.map(({ word, count }) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="tw-word"></span><span class="tw-bar"><i></i></span><span class="tw-count"></span>';
      li.children[0].textContent = word;
      li.children[0].title = word;
      li.children[1].firstElementChild.style.width = `${(count / max) * 100}%`;
      li.children[2].textContent = formatNumber(count);
      return li;
    })
  );
}

function renderModeExtras() {
  els.customGoal.hidden = state.mode !== 'custom';
  els.cgKind.value = state.custom.kind;
  els.cgTarget.value = String(state.custom.target);
  els.cgUnit.value = state.custom.unit;
  renderTimer();
}

function renderAll() {
  renderHero();
  renderMiniStats();
  renderReadability();
  renderTopWords();
}

// Recompute on the next frame; wait a little longer for very long texts.
let updateHandle = 0;
function scheduleUpdate() {
  clearTimeout(updateHandle);
  const run = () => {
    stats = computeStats(state.text);
    renderAll();
  };
  if (state.text.length > 40000) updateHandle = setTimeout(run, 180);
  else requestAnimationFrame(run);
}

// ---------- Text ----------
let saveHandle = 0;
function saveTextSoon() {
  clearTimeout(saveHandle);
  saveHandle = setTimeout(() => store.set({ text: state.text }), 250);
}
function saveTextNow() {
  clearTimeout(saveHandle);
  return store.set({ text: state.text });
}

function setText(text, message) {
  const previous = state.text;
  state.text = text;
  els.input.value = text;
  updateSelectionInfo();
  scheduleUpdate();
  saveTextNow();
  if (message) {
    toast(message, previous && previous !== text ? { label: 'Undo', run: () => setText(previous) } : null);
  }
}

els.input.addEventListener('input', () => {
  state.text = els.input.value;
  scheduleUpdate();
  saveTextSoon();
  updateSelectionInfo();
});

function updateSelectionInfo() {
  const { selectionStart: a, selectionEnd: b, value } = els.input;
  if (document.activeElement === els.input && b > a) {
    const n = tokenizeWords(value.slice(a, b)).length;
    els.selInfo.textContent = `${formatNumber(n)} ${unitLabel('words', n)} selected`;
    els.selInfo.hidden = false;
  } else {
    els.selInfo.hidden = true;
  }
}
for (const evt of ['select', 'keyup', 'mouseup', 'focus', 'blur']) {
  els.input.addEventListener(evt, () => setTimeout(updateSelectionInfo, 0));
}

els.clearBtn.addEventListener('click', () => {
  if (!state.text) return;
  setText('', 'Text cleared');
  els.input.focus();
});

els.copyTextBtn.addEventListener('click', async () => {
  if (!state.text) return toast('Nothing to copy yet');
  await copy(state.text, 'Text copied');
});

els.copyStatsBtn.addEventListener('click', async () => {
  if (!state.text.trim()) return toast('Add some text first');
  await copy(buildStatsReport(), 'Stats copied to clipboard');
});

async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    toast("Couldn't access the clipboard");
  }
}

function buildStatsReport() {
  const s = stats;
  const goal = resolveGoal(state.mode, state.custom);
  const result = evaluateGoal(goal, s);
  const lines = [
    'Countwise · text stats',
    `Words: ${formatNumber(s.words)}`,
    `Characters: ${formatNumber(s.characters)} (${formatNumber(s.charactersNoSpaces)} without spaces)`,
    `Sentences: ${formatNumber(s.sentences)}`,
    `Paragraphs: ${formatNumber(s.paragraphs)}`,
    `Unique words: ${formatNumber(s.uniqueWords)}`,
    `Reading time: ${formatDuration(s.readingTimeSec)}`,
    `Speaking time: ${formatDuration(s.speakingTimeSec)}`,
  ];
  if (s.readability) lines.push(`Readability (Flesch): ${s.readability.score} · ${s.readability.label}`);
  if (result) lines.push(`${MODES[state.mode].label}: ${result.headline}`);
  return lines.join('\n');
}

// ---------- Page selection ----------
els.grabBtn.addEventListener('click', async () => {
  if (!ext?.scripting) return toast('Available when running as an extension');
  try {
    const [tab] = await ext.tabs.query({ active: true, currentWindow: true });
    const [res] = await ext.scripting.executeScript({ target: { tabId: tab.id }, func: readSelection });
    const text = res?.result ?? '';
    if (!text.trim()) return toast('Nothing is selected on the page');
    setText(text, 'Loaded the page selection');
  } catch {
    toast('Can’t read this page. Right-click your selection instead.');
  }
});

// Text sent from the context menu or keyboard shortcut (see background.js).
async function consumeIncoming() {
  if (!ext?.storage?.session) return;
  const { incoming } = await ext.storage.session.get('incoming');
  if (!incoming) return;
  await ext.storage.session.remove('incoming');
  if (Date.now() - incoming.at > 60_000) return;
  setText(incoming.text, 'Loaded your selection');
}

// ---------- Modes ----------
function setMode(id) {
  if (!MODES[id] || id === state.mode) return;
  state.mode = id;
  store.set({ mode: id });
  renderTabs();
  renderModeExtras();
  renderHero();
  els.modeTabs.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function onCustomChange() {
  const target = Math.max(1, Math.round(Number(els.cgTarget.value) || 0));
  state.custom = { kind: els.cgKind.value, unit: els.cgUnit.value, target };
  store.set({ custom: state.custom });
  renderHero();
}
els.cgKind.addEventListener('change', onCustomChange);
els.cgUnit.addEventListener('change', onCustomChange);
els.cgTarget.addEventListener('input', onCustomChange);
els.cgTarget.addEventListener('blur', () => (els.cgTarget.value = String(state.custom.target)));

// ---------- Exam timer ----------
let tickHandle = 0;
const durationMs = () => (MODES[state.mode]?.minutes ?? 0) * 60_000;

function currentTimer() {
  state.timers[state.mode] ??= { running: false, endsAt: 0, remainingMs: durationMs() };
  return state.timers[state.mode];
}
const remainingMs = (t) => (t.running ? Math.max(0, t.endsAt - Date.now()) : t.remainingMs);
const saveTimers = () => store.set({ timers: state.timers });

function renderTimer() {
  const total = durationMs();
  els.timer.hidden = !total;
  if (!total) return stopTicking();

  const t = currentTimer();
  let left = remainingMs(t);
  if (t.running && left === 0) {
    t.running = false;
    t.remainingMs = 0;
    saveTimers();
    toast('⏰ Time’s up! Finish your last sentence.');
  }
  left = remainingMs(t);

  const status =
    left === 0 ? 'done'
    : t.running ? (left <= 5 * 60_000 ? 'warn' : 'running')
    : left < total ? 'paused'
    : 'idle';

  els.timer.dataset.state = status;
  els.timerTime.textContent = status === 'done' ? 'Time’s up' : formatClock(left);
  els.timerToggle.textContent = { idle: 'Start', running: 'Pause', warn: 'Pause', paused: 'Resume', done: 'Restart' }[status];
  els.timerReset.hidden = status === 'idle';
  els.timer.title = `${MODES[state.mode].minutes}-minute exam timer`;

  t.running ? startTicking() : stopTicking();
}

function startTicking() {
  if (!tickHandle) tickHandle = setInterval(renderTimer, 250);
}
function stopTicking() {
  clearInterval(tickHandle);
  tickHandle = 0;
}

els.timerToggle.addEventListener('click', () => {
  const t = currentTimer();
  const left = remainingMs(t);
  if (t.running) {
    t.running = false;
    t.remainingMs = left;
  } else {
    t.running = true;
    t.endsAt = Date.now() + (left === 0 ? durationMs() : left);
  }
  saveTimers();
  renderTimer();
});

els.timerReset.addEventListener('click', () => {
  state.timers[state.mode] = { running: false, endsAt: 0, remainingMs: durationMs() };
  saveTimers();
  renderTimer();
});

// ---------- Theme ----------
const THEMES = ['auto', 'light', 'dark'];
function applyTheme() {
  if (state.theme === 'auto') delete root.dataset.theme;
  else root.dataset.theme = state.theme;
  // Mirror to localStorage so boot.js can apply it synchronously next time.
  try {
    localStorage.setItem('countwise:theme', JSON.stringify(state.theme));
  } catch {}
  for (const svg of els.themeBtn.querySelectorAll('svg')) svg.toggleAttribute('hidden', svg.dataset.icon !== state.theme);
  els.themeBtn.title = `Theme: ${state.theme}`;
}
els.themeBtn.addEventListener('click', () => {
  state.theme = THEMES[(THEMES.indexOf(state.theme) + 1) % THEMES.length];
  store.set({ theme: state.theme });
  applyTheme();
  toast(`Theme: ${state.theme === 'auto' ? 'match system' : state.theme}`);
});

// ---------- Side panel ----------
let windowId = null;
if (isPopup && ext?.sidePanel?.open) {
  els.sidePanelBtn.hidden = false;
  ext.windows.getCurrent((w) => (windowId = w.id));
  els.sidePanelBtn.addEventListener('click', () => {
    if (windowId == null) return;
    saveTextNow();
    // Called synchronously so it still counts as a user gesture.
    ext.sidePanel.open({ windowId }).then(() => window.close(), () => toast('Couldn’t open the side panel'));
  });
}

// ---------- Toast ----------
let toastHandle = 0;
function toast(message, action = null) {
  els.toastMsg.textContent = message;
  els.toastAction.hidden = !action;
  els.toastAction.onclick = null;
  if (action) {
    els.toastAction.textContent = action.label;
    els.toastAction.onclick = () => {
      action.run();
      hideToast();
    };
  }
  els.toast.classList.add('show');
  clearTimeout(toastHandle);
  toastHandle = setTimeout(hideToast, action ? 5000 : 2200);
}
function hideToast() {
  els.toast.classList.remove('show');
}

// ---------- Sync between popup and side panel ----------
ext?.storage.onChanged.addListener((changes, area) => {
  if (area === 'session' && changes.incoming?.newValue) consumeIncoming();
  if (area === 'local' && changes.text && document.activeElement !== els.input) {
    const next = changes.text.newValue ?? '';
    if (next !== state.text) {
      state.text = next;
      els.input.value = next;
      scheduleUpdate();
    }
  }
});

addEventListener('pagehide', saveTextNow);

// ---------- Init ----------
async function init() {
  const saved = await store.get(['text', 'mode', 'theme', 'custom', 'timers']);
  state.text = saved.text ?? '';
  state.mode = MODES[saved.mode] ? saved.mode : 'free';
  state.theme = THEMES.includes(saved.theme) ? saved.theme : 'auto';
  state.custom = { ...DEFAULT_CUSTOM, ...saved.custom };
  state.timers = saved.timers ?? {};

  applyTheme();
  els.input.value = state.text;
  renderTabs();
  renderModeExtras();
  stats = computeStats(state.text);
  renderAll();
  // Turn transitions back on once the first frame is on screen.
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('booting')));
  await consumeIncoming();
  if (!isPopup || !state.text) els.input.focus();
}

init();
