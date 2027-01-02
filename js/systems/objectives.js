import { GAME_STATE } from '../core/config.js';
import { recordLevelCompletion } from '../core/progression.js';
import { addCoins } from '../core/shop.js';

const OBJECTIVE_POINTS = 100;
const EXTRACTION_BONUS = 250;
const STEALTH_BONUS = 150;

/**
 * Checks if player collects any objectives, awards points with floating feedback,
 * unlocks security doors, and completes the sector upon entering the exit.
 * Returns true if HUD state changed (objective collected, score updated, or sector cleared).
 */
export function updateObjectivesAndExit(state) {
  const player = state.entities.player;
  if (!player) return false;

  let changed = false;
  const objectives = state.entities.objectives || [];

  for (const obj of objectives) {
    if (obj.collected) continue;
    const dist = Math.hypot(player.x - obj.x, player.y - obj.y);
    if (dist <= player.radius + (obj.radius || 12) + 4) {
      obj.collected = true;
      state.score += OBJECTIVE_POINTS;
      addCoins(state.shop, 50);
      state.floatingTexts.push({
        x: obj.x,
        y: obj.y - 16,
        text: `+${OBJECTIVE_POINTS} PTS  +50 COINS`,
        color: '#fde047',
        life: 1.4,
        maxLife: 1.4,
      });
      state.statusToast = {
        text: `OBJECTIVE SECURED (+${OBJECTIVE_POINTS} PTS)`,
        tone: 'info',
        timer: 2.2,
      };
      changed = true;
    }
  }

  const allCollected = objectives.every((obj) => obj.collected);
  state.objectivesCollected = objectives.filter((obj) => obj.collected).length;
  state.objectivesTotal = objectives.length;
  state.exitUnlocked = allCollected;

  // Unlock any security doors linked to sector objectives
  for (const door of state.entities.doors || []) {
    if (door.requiresObjectives && allCollected && !door.open) {
      door.open = true;
      state.floatingTexts.push({
        x: door.x + door.w / 2,
        y: door.y + door.h / 2 - 12,
        text: 'DOOR UNLOCKED',
        color: '#6ee7b7',
        life: 1.6,
        maxLife: 1.6,
      });
      state.statusToast = {
        text: 'EXIT UNLOCKED — REACH EXTRACTION',
        tone: 'success',
        timer: 2.8,
      };
      changed = true;
    }
  }

  // Trigger LEVEL COMPLETED if player steps into the unlocked exit zone
  const exit = state.entities.exit;
  if (allCollected && exit) {
    const insideExit =
      player.x >= exit.x &&
      player.x <= exit.x + exit.w &&
      player.y >= exit.y &&
      player.y <= exit.y + exit.h;

    if (insideExit) {
      const objectiveScore = state.objectivesCollected * OBJECTIVE_POINTS;
      const stealthBonus = state.peakAlert < 0.35 ? STEALTH_BONUS : 0;
      const speedBonus = Math.max(0, 100 - Math.floor(state.elapsedTime * 2));
      const levelTotal = objectiveScore + EXTRACTION_BONUS + stealthBonus + speedBonus;

      state.score = levelTotal;
      recordLevelCompletion(state.progression, state.selectedLevelId, levelTotal);
      addCoins(state.shop, 100);
      state.totalScore = state.progression.totalScore;
      state.scoreBreakdown = {
        objectiveScore,
        extractionBonus: EXTRACTION_BONUS,
        stealthBonus,
        speedBonus,
        levelTotal,
      };
      state.mode = GAME_STATE.COMPLETED;
      return true;
    }
  }

  return changed;
}

/**
 * Updates rising floating feedback popups (+100 PTS, DOOR UNLOCKED).
 */
export function updateFloatingTexts(state, dt) {
  const list = state.floatingTexts;
  if (!list || list.length === 0) return;

  for (let i = list.length - 1; i >= 0; i -= 1) {
    const item = list[i];
    item.y -= 28 * dt;
    item.life -= dt;
    if (item.life <= 0) {
      list.splice(i, 1);
    }
  }
}
