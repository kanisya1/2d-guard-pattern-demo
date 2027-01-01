import { castVisionRay } from '../entities/guard.js';
import { GAME_STATE } from '../core/config.js';
import { getSolidColliders } from './collision.js';

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Checks if a guard currently has direct, unobstructed line of sight
 * to the player inside its vision cone (or extreme proximity).
 */
export function canGuardSeePlayer(guard, player, obstacles) {
  const dx = player.x - guard.x;
  const dy = player.y - guard.y;
  const dist = Math.hypot(dx, dy);

  // Close-range awareness if player walks right into a guard
  const closeRadius = guard.radius + player.radius + 10;
  if (dist <= closeRadius) {
    return { seen: true, dist, angleToPlayer: Math.atan2(dy, dx), proximity: true };
  }

  if (dist > guard.visionRange + player.radius * 0.5) {
    return { seen: false, dist, angleToPlayer: 0, proximity: false };
  }

  const angleToPlayer = Math.atan2(dy, dx);
  const angleDiff = Math.abs(normalizeAngle(angleToPlayer - guard.angle));
  if (angleDiff > guard.visionFov / 2) {
    return { seen: false, dist, angleToPlayer, proximity: false };
  }

  // Raycast check ensures solid walls/pillars block guard vision
  const hitDist = castVisionRay(guard.x, guard.y, angleToPlayer, guard.visionRange, obstacles);
  const isUnobstructed = hitDist + 6 >= dist;

  return {
    seen: isUnobstructed,
    dist,
    angleToPlayer,
    proximity: false,
  };
}

/**
 * Updates per-guard suspicion/alert levels and global detection feedback.
 * Returns true if the player was fully spotted this frame.
 */
export function updateDetection(state, dt) {
  const player = state.entities.player;
  const guards = state.entities.guards;
  const obstacles = getSolidColliders(state);

  if (!player || !guards || guards.length === 0) {
    state.detectionLevel = 0;
    state.spottedBy = null;
    return false;
  }

  let maxAlert = 0;
  let highestGuard = null;
  let spottedNow = false;
  let nearestDist = Infinity;

  for (const guard of guards) {
    const check = canGuardSeePlayer(guard, player, obstacles);
    if (check.dist < nearestDist) nearestDist = check.dist;
    guard.seesPlayer = check.seen;
    guard.lastSeenAngle = check.angleToPlayer;

    if (check.seen) {
      // Closer distance fills alert faster; crouching slows detection slightly
      const distFactor = 1 - Math.min(check.dist / guard.visionRange, 1);
      const sneakFactor = player.isCrouching ? 0.68 : 1;
      const fillRate = check.proximity
        ? 3.8
        : (1.25 + distFactor * 1.9) * sneakFactor;

      guard.alertLevel = Math.min(1, guard.alertLevel + fillRate * dt);
      guard.targetAngle = check.angleToPlayer;

      // Guard locks gaze toward the player while spotting them
      const diff = normalizeAngle(check.angleToPlayer - guard.angle);
      guard.angle = normalizeAngle(guard.angle + diff * Math.min(1, dt * 6));
    } else {
      // Calm back down smoothly when player slips back into cover
      guard.alertLevel = Math.max(0, guard.alertLevel - 0.55 * dt);
    }

    if (guard.alertLevel > maxAlert) {
      maxAlert = guard.alertLevel;
      highestGuard = guard;
    }

    if (guard.alertLevel >= 1) {
      spottedNow = true;
      state.spottedBy = guard.id;
    }
  }

  state.detectionLevel = maxAlert;
  state.peakAlert = Math.max(state.peakAlert || 0, maxAlert);
  state.nearestGuardDist = nearestDist;
  state.guardNearby = nearestDist <= 175;
  state.highestAlertGuard = highestGuard ? highestGuard.id : null;

  if (spottedNow) {
    state.mode = GAME_STATE.CAUGHT;
    state.alertFlash = 1;
    return true;
  }

  state.alertFlash = Math.max(0, state.alertFlash - dt * 1.8);
  return false;
}
