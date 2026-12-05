import { test, expect } from 'vitest';
import { MODES, MODE_ORDER, resolveGoal, evaluateGoal } from '../extension/src/lib/modes.js';

const withWords = (words) => ({ words, characters: words * 5 });
const withChars = (characters) => ({ words: 0, characters });

test('every mode in MODE_ORDER exists', () => {
  for (const id of MODE_ORDER) expect(MODES[id]).toBeDefined();
});

test('free mode has no goal', () => {
  expect(resolveGoal('free')).toBeNull();
  expect(evaluateGoal(null, withWords(10))).toBeNull();
});

test('IELTS Task 2: under, ok, long', () => {
  const goal = resolveGoal('ielts2');
  expect(goal.min).toBe(250);

  expect(evaluateGoal(goal, withWords(0)).state).toBe('empty');

  const under = evaluateGoal(goal, withWords(200));
  expect(under.state).toBe('under');
  expect(under.headline).toBe('50 words to go');
  expect(under.progress).toBe(0.8);

  expect(evaluateGoal(goal, withWords(250)).state).toBe('ok');
  expect(evaluateGoal(goal, withWords(320)).state).toBe('ok');
  expect(evaluateGoal(goal, withWords(321)).state).toBe('long');
});

test('IELTS Task 1 minimum is 150 words, singular wording', () => {
  const goal = resolveGoal('ielts1');
  expect(goal.min).toBe(150);
  expect(evaluateGoal(goal, withWords(149)).headline).toBe('1 word to go');
});

test('X post: character limit', () => {
  const goal = resolveGoal('xpost');
  expect(evaluateGoal(goal, withChars(100)).state).toBe('ok');
  expect(evaluateGoal(goal, withChars(260)).state).toBe('near');
  const over = evaluateGoal(goal, withChars(290));
  expect(over.state).toBe('over');
  expect(over.headline).toBe('10 over the limit');
});

test('custom goal', () => {
  expect(resolveGoal('custom', { kind: 'max', target: 100, unit: 'characters' })).toEqual({
    unit: 'characters',
    max: 100,
  });
  expect(resolveGoal('custom', { kind: 'min', target: '0', unit: 'words' })).toEqual({ unit: 'words', min: 1 });
});
