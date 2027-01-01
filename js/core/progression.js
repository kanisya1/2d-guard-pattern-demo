import { LEVELS } from './levels.js';

const STORAGE_KEY = 'g0329_progression_v1';

function createDefaultProgression() {
  return {
    unlockedIds: [LEVELS[0].id],
    completedIds: [],
    bestScores: {},
    totalScore: 0,
  };
}

/**
 * Loads saved progression from localStorage, safely falling back to Level 1 unlocked.
 */
export function loadProgression() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgression();
    const parsed = JSON.parse(raw);

    const unlocked = Array.isArray(parsed.unlockedIds) && parsed.unlockedIds.length > 0
      ? parsed.unlockedIds
      : [LEVELS[0].id];
    if (!unlocked.includes(LEVELS[0].id)) unlocked.unshift(LEVELS[0].id);

    return {
      unlockedIds: [...new Set(unlocked)],
      completedIds: Array.isArray(parsed.completedIds) ? [...new Set(parsed.completedIds)] : [],
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      totalScore: typeof parsed.totalScore === 'number' ? parsed.totalScore : 0,
    };
  } catch {
    return createDefaultProgression();
  }
}

export function saveProgression(progression) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progression));
  } catch {
    // ignore storage errors
  }
}

export function resetProgression() {
  const fresh = createDefaultProgression();
  saveProgression(fresh);
  return fresh;
}

export function isLevelUnlocked(progression, levelId) {
  return progression.unlockedIds.includes(levelId);
}

export function isLevelCompleted(progression, levelId) {
  return progression.completedIds.includes(levelId);
}

export function getBestScore(progression, levelId) {
  return progression.bestScores[levelId] || 0;
}

/**
 * Marks a level completed, updates best/total score, unlocks the next sector,
 * and persists progression to localStorage.
 */
export function recordLevelCompletion(progression, levelId, levelScore) {
  if (!progression.completedIds.includes(levelId)) {
    progression.completedIds.push(levelId);
  }

  const prevBest = progression.bestScores[levelId] || 0;
  if (levelScore > prevBest) {
    progression.bestScores[levelId] = levelScore;
  }

  progression.totalScore += levelScore;

  // Unlock next sequential level
  const idx = LEVELS.findIndex((lvl) => lvl.id === levelId);
  let newlyUnlocked = null;
  if (idx >= 0 && idx < LEVELS.length - 1) {
    const nextId = LEVELS[idx + 1].id;
    if (!progression.unlockedIds.includes(nextId)) {
      progression.unlockedIds.push(nextId);
      newlyUnlocked = nextId;
    }
  }

  saveProgression(progression);
  return newlyUnlocked;
}
