import { describe, test, expect } from 'vitest';
import { computeStats, tokenizeWords, countSyllables } from '../extension/src/lib/stats.js';

describe('computeStats', () => {
  test('empty and whitespace-only text', () => {
    for (const text of ['', '   \n\n  ']) {
      const s = computeStats(text);
      expect(s.words).toBe(0);
      expect(s.sentences).toBe(0);
      expect(s.paragraphs).toBe(0);
      expect(s.readability).toBeNull();
      expect(s.topWords).toEqual([]);
    }
  });

  test('basic word count', () => {
    expect(computeStats('The quick brown fox jumps over the lazy dog.').words).toBe(9);
  });

  test('characters count emoji as one and exclude whitespace', () => {
    const s = computeStats('hi 👋🏽');
    expect(s.characters).toBe(4);
    expect(s.charactersNoSpaces).toBe(3);
  });

  test('sentences, paragraphs and lines', () => {
    const s = computeStats('First sentence. Second one!\n\nNew paragraph? Yes.\n');
    expect(s.sentences).toBe(4);
    expect(s.paragraphs).toBe(2);
    expect(s.lines).toBe(4);
  });

  test('unique words are case-insensitive', () => {
    expect(computeStats('Cat cat CAT dog').uniqueWords).toBe(2);
  });

  test('top words skip stop words and rank by count', () => {
    const s = computeStats('The climate is changing. Climate policy and climate science matter. Policy matters.');
    expect(s.topWords.slice(0, 2)).toEqual([
      { word: 'climate', count: 3 },
      { word: 'policy', count: 2 },
    ]);
    expect(s.topWords.some((w) => w.word === 'the')).toBe(false);
  });

  test('non-Latin scripts are counted', () => {
    expect(computeStats('مرحبا بالعالم').words).toBe(2);
    expect(computeStats('我喜欢学习中文').words).toBeGreaterThanOrEqual(3);
    expect(computeStats('مرحبا بالعالم. كيف حالك؟').readability).toBeNull();
  });

  test('readability score for English text', () => {
    const easy = computeStats('The cat sat on the mat. The dog ran to the park. We had fun.');
    const hard = computeStats(
      'Notwithstanding considerable methodological heterogeneity, contemporary epidemiological investigations consistently demonstrate substantial associations.'
    );
    expect(easy.readability.score).toBeGreaterThan(80);
    expect(hard.readability.score).toBeLessThan(30);
  });

  test('reading and speaking time', () => {
    const s = computeStats(Array(238).fill('word').join(' '));
    expect(Math.round(s.readingTimeSec)).toBe(60);
    expect(Math.round(s.speakingTimeSec)).toBe(Math.round((238 / 150) * 60));
  });
});

describe('tokenizeWords (IELTS counting rules)', () => {
  test('hyphenated words and contractions are one word, numbers count', () => {
    expect(tokenizeWords('a well-known fact')).toEqual(['a', 'well-known', 'fact']);
    expect(tokenizeWords("don't stop")).toEqual(["don't", 'stop']);
    expect(tokenizeWords('it’s fine')).toEqual(['it’s', 'fine']);
    expect(tokenizeWords('In 2023, 45% rose by 3.5 points')).toHaveLength(7);
  });

  test('dangling hyphens and dashes do not merge words', () => {
    expect(tokenizeWords('pre- and post-war')).toEqual(['pre', 'and', 'post-war']);
    expect(tokenizeWords('yes - no')).toEqual(['yes', 'no']);
    expect(tokenizeWords('yes — no')).toEqual(['yes', 'no']);
  });
});

test('syllable heuristic', () => {
  expect(countSyllables('cat')).toBe(1);
  expect(countSyllables('water')).toBe(2);
  expect(countSyllables('beautiful')).toBe(3);
  expect(countSyllables('2023')).toBe(0);
});
