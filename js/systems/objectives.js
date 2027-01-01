import { GAME_STATE } from '../core/config.js';

/**
 * Checks if player collects any objectives, unlocks security doors when
 * all objectives are gathered, and completes the sector upon entering the exit.
 * Returns true if HUD state changed (objective collected or sector cleared).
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
      changed = true;
    }
  }

  // Trigger SECTOR CLEAR if player steps into the unlocked exit zone
  const exit = state.entities.exit;
  if (allCollected && exit) {
    const insideExit =
      player.x >= exit.x &&
      player.x <= exit.x + exit.w &&
      player.y >= exit.y &&
      player.y <= exit.y + exit.h;

    if (insideExit) {
      state.mode = GAME_STATE.CLEAR;
      return true;
    }
  }

  return changed;
}
