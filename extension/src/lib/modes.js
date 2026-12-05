// Counting modes. To add a mode, add an entry to MODES and its id to MODE_ORDER.
//
// goal.unit     'words' | 'characters'
// goal.min      minimum required (e.g. IELTS)
// goal.softMax  upper end of the recommended range (optional, with min)
// goal.max      hard limit (e.g. a social post)
// minutes       shows an exam-style countdown timer

export const MODES = {
  free: {
    id: 'free',
    label: 'Free',
    eyebrow: 'Free mode',
    goal: null,
  },
  ielts1: {
    id: 'ielts1',
    label: 'IELTS Task 1',
    eyebrow: 'IELTS Task 1 · Report',
    goal: { unit: 'words', min: 150, softMax: 200 },
    minutes: 20,
  },
  ielts2: {
    id: 'ielts2',
    label: 'IELTS Task 2',
    eyebrow: 'IELTS Task 2 · Essay',
    goal: { unit: 'words', min: 250, softMax: 320 },
    minutes: 40,
  },
  xpost: {
    id: 'xpost',
    label: 'X post',
    eyebrow: 'X post',
    goal: { unit: 'characters', max: 280 },
  },
  custom: {
    id: 'custom',
    label: 'Custom',
    eyebrow: 'Custom goal',
    goal: null, // built from the user's settings, see resolveGoal()
  },
};

export const MODE_ORDER = ['free', 'ielts1', 'ielts2', 'xpost', 'custom'];

export const DEFAULT_CUSTOM = { kind: 'min', target: 500, unit: 'words' };

export function unitLabel(unit, n) {
  const singular = unit === 'characters' ? 'character' : 'word';
  return n === 1 ? singular : `${singular}s`;
}

export function resolveGoal(modeId, custom = DEFAULT_CUSTOM) {
  if (modeId === 'custom') {
    const target = Math.max(1, Math.round(Number(custom?.target) || 0));
    const unit = custom?.unit === 'characters' ? 'characters' : 'words';
    return custom?.kind === 'max' ? { unit, max: target } : { unit, min: target };
  }
  return MODES[modeId]?.goal ?? null;
}

const fmt = (n) => n.toLocaleString();

/**
 * Compares stats with a goal.
 * state: 'empty' | 'under' | 'ok' | 'long' | 'near' | 'over'
 */
export function evaluateGoal(goal, stats) {
  if (!goal) return null;
  const value = goal.unit === 'characters' ? stats.characters : stats.words;
  const u = (n) => unitLabel(goal.unit, n);

  if (goal.min != null) {
    const { min, softMax } = goal;
    const range = softMax ? `${fmt(min)}–${fmt(softMax)}` : null;
    if (value === 0) {
      return {
        value, state: 'empty', progress: 0,
        headline: `Aim for ${fmt(min)}+ ${u(2)}`,
        detail: range ? `Sweet spot: ${range} ${u(2)}` : 'Start typing to track progress',
      };
    }
    if (value < min) {
      const left = min - value;
      return {
        value, state: 'under', progress: value / min,
        headline: `${fmt(left)} ${u(left)} to go`,
        detail: `${Math.floor((value / min) * 100)}% of the ${fmt(min)}-${u(1)} minimum`,
      };
    }
    if (softMax && value > softMax) {
      return {
        value, state: 'long', progress: 1,
        headline: 'Above the sweet spot',
        detail: `Over ${fmt(softMax)} is allowed, but costs time and risks more mistakes`,
      };
    }
    return {
      value, state: 'ok', progress: 1,
      headline: 'Minimum reached',
      detail: range ? `You're in the sweet spot (${range})` : `${fmt(value - min)} above the minimum`,
    };
  }

  const { max } = goal;
  const left = max - value;
  if (value === 0) {
    return { value, state: 'empty', progress: 0, headline: `Up to ${fmt(max)} ${u(2)}`, detail: 'Start typing to track progress' };
  }
  if (left < 0) {
    return {
      value, state: 'over', progress: 1,
      headline: `${fmt(-left)} over the limit`,
      detail: `Trim it down to ${fmt(max)} ${u(2)}`,
    };
  }
  return {
    value, state: value >= max * 0.9 ? 'near' : 'ok', progress: value / max,
    headline: `${fmt(left)} ${u(left)} left`,
    detail: `${Math.floor((value / max) * 100)}% of the ${fmt(max)}-${u(1)} limit`,
  };
}
