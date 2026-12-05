// Pure text-statistics engine. No DOM or extension APIs, so it runs in the
// browser and in Node (for tests) alike.

const STOP_WORDS = new Set(
  `a about above after again against all also am an and any are as at be because been before being below
  between both but by can could did do does doing down during each etc few for from further had has have
  having he her here hers herself him himself his how i if in into is it its itself just let's may me might
  more most must my myself no nor not now of off on once only or other our ours ourselves out over own same
  shall she should so some such than that that's the their theirs them themselves then there there's these
  they they're this those through to too under until up us very via was we we're were what when where which
  while who whom why will with would you you're your yours yourself yourselves i'm i've don't can't won't
  isn't aren't wasn't weren't doesn't didn't it's`.split(/\s+/)
);

// Characters that glue two words into one ("well-known", "rock'n'roll").
const WORD_JOINERS = new Set(['-', '‐', '‑', "'", '’']);
const LATIN_WORD = /^[A-Za-zÀ-ɏ'’-]+$/;
const HAS_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
const HAS_LETTER = /\p{L}/u;
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const LINE_BREAK = /\r\n|\r|\n/;

let segmenters;
function getSegmenters() {
  segmenters ??= {
    word: new Intl.Segmenter(undefined, { granularity: 'word' }),
    sentence: new Intl.Segmenter(undefined, { granularity: 'sentence' }),
    grapheme: new Intl.Segmenter(undefined, { granularity: 'grapheme' }),
  };
  return segmenters;
}

/**
 * Splits text into words. Hyphenated words and contractions count as one
 * word and numbers count as words, which matches IELTS counting rules.
 */
export function tokenizeWords(text) {
  const words = [];
  let prev = 'other'; // 'word' | 'joiner' | 'other'
  let joiner = '';
  for (const { segment, isWordLike } of getSegmenters().word.segment(text)) {
    if (isWordLike) {
      if (prev === 'joiner') words[words.length - 1] += joiner + segment;
      else words.push(segment);
      prev = 'word';
    } else if (prev === 'word' && WORD_JOINERS.has(segment)) {
      prev = 'joiner';
      joiner = segment;
    } else {
      prev = 'other';
    }
  }
  return words;
}

/** Rough English syllable estimate, good enough for readability scores. */
export function countSyllables(word) {
  let w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const groups = w.match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 0);
}

export function readabilityLabel(score) {
  if (score >= 90) return { label: 'Very easy', audience: 'Easily understood by an 11-year-old' };
  if (score >= 80) return { label: 'Easy', audience: 'Conversational English' };
  if (score >= 70) return { label: 'Fairly easy', audience: 'Easy for most readers' };
  if (score >= 60) return { label: 'Standard', audience: 'Plain English, ages 13–15' };
  if (score >= 50) return { label: 'Fairly difficult', audience: 'High-school level' };
  if (score >= 30) return { label: 'Difficult', audience: 'College level' };
  return { label: 'Very difficult', audience: 'University-graduate level' };
}

/**
 * @param {string} text
 * @param {{readWpm?: number, speakWpm?: number, topN?: number}} [options]
 */
export function computeStats(text = '', options = {}) {
  const { readWpm = 238, speakWpm = 150, topN = 8 } = options;
  const seg = getSegmenters();

  const words = tokenizeWords(text);
  const wordCount = words.length;

  let characters = 0;
  let charactersNoSpaces = 0;
  for (const { segment } of seg.grapheme.segment(text)) {
    characters++;
    if (!/^\s+$/u.test(segment)) charactersNoSpaces++;
  }

  let sentences = 0;
  if (wordCount) {
    for (const { segment } of seg.sentence.segment(text)) {
      if (HAS_LETTER_OR_DIGIT.test(segment)) sentences++;
    }
  }

  const rawLines = text.length ? text.split(LINE_BREAK) : [];
  const lines = rawLines.length;
  const paragraphs = rawLines.filter((l) => HAS_LETTER_OR_DIGIT.test(l)).length;

  const freq = new Map();
  let letters = 0;
  let latinWords = 0;
  let syllables = 0;
  for (const w of words) {
    const key = w.toLocaleLowerCase().replace(/’/g, "'");
    freq.set(key, (freq.get(key) ?? 0) + 1);
    letters += [...w].length;
    if (LATIN_WORD.test(w)) {
      latinWords++;
      syllables += countSyllables(w);
    }
  }

  let readability = null;
  if (wordCount && sentences && latinWords / wordCount >= 0.6) {
    const raw = 206.835 - 1.015 * (wordCount / sentences) - 84.6 * (syllables / latinWords);
    const score = Math.round(Math.min(100, Math.max(0, raw)));
    readability = { score, ...readabilityLabel(score) };
  }

  const topWords = [...freq]
    .filter(([w]) => !STOP_WORDS.has(w) && HAS_LETTER.test(w) && ([...w].length > 1 || CJK.test(w)))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, topN)
    .map(([word, count]) => ({ word, count }));

  return {
    words: wordCount,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    lines,
    uniqueWords: freq.size,
    avgWordLength: wordCount ? letters / wordCount : 0,
    avgSentenceLength: sentences ? wordCount / sentences : 0,
    readingTimeSec: (wordCount / readWpm) * 60,
    speakingTimeSec: (wordCount / speakWpm) * 60,
    readability,
    topWords,
  };
}
