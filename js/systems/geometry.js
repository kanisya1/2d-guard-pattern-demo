/**
 * Shifting stage geometry system: moving barriers and toggling passages
 * with explicit WARNING phases before any change occurs.
 */

/**
 * Updates a moving barrier's cycle: HOLD -> WARN -> MOVE -> HOLD...
 */
function updateBarrier(barrier, dt) {
  barrier.timer -= dt;

  if (barrier.phase === 'HOLD') {
    barrier.warning = false;
    barrier.warnProgress = 0;
    if (barrier.timer <= 0) {
      barrier.phase = 'WARN';
      barrier.timer = barrier.warnDuration;
    }
    return;
  }

  if (barrier.phase === 'WARN') {
    barrier.warning = true;
    barrier.warnProgress = 1 - Math.max(0, barrier.timer / barrier.warnDuration);
    if (barrier.timer <= 0) {
      barrier.phase = 'MOVE';
      barrier.warning = false;
      barrier.warnProgress = 0;
      barrier.moveProgress = 0;
      barrier.movingToB = !barrier.atB;
    }
    return;
  }

  // MOVE phase: smooth cosine ease between posA and posB
  barrier.moveProgress += dt / barrier.moveDuration;
  const rawT = Math.min(1, barrier.moveProgress);
  const eased = 0.5 - 0.5 * Math.cos(rawT * Math.PI);
  const t = barrier.movingToB ? eased : 1 - eased;

  barrier.x = barrier.fromX + (barrier.toX - barrier.fromX) * t;
  barrier.y = barrier.fromY + (barrier.toY - barrier.fromY) * t;

  if (rawT >= 1) {
    barrier.atB = barrier.movingToB;
    barrier.phase = 'HOLD';
    barrier.timer = barrier.holdDuration;
  }
}

/**
 * Updates a changing passage/platform bulkhead: OPEN <-> WARN <-> CLOSED.
 */
function updatePassage(passage, dt) {
  passage.timer -= dt;

  if (passage.phase === 'HOLD') {
    passage.warning = false;
    passage.warnProgress = 0;
    if (passage.timer <= 0) {
      passage.phase = 'WARN';
      passage.timer = passage.warnDuration;
    }
    return;
  }

  if (passage.phase === 'WARN') {
    passage.warning = true;
    passage.warnProgress = 1 - Math.max(0, passage.timer / passage.warnDuration);
    if (passage.timer <= 0) {
      passage.open = !passage.open;
      passage.phase = 'HOLD';
      passage.warning = false;
      passage.warnProgress = 0;
      passage.timer = passage.open ? passage.openDuration : passage.closedDuration;
    }
  }
}

/**
 * Updates all dynamic moving barriers and shifting passages for the current frame.
 */
export function updateShiftingGeometry(state, dt) {
  for (const barrier of state.entities.movingBarriers || []) {
    updateBarrier(barrier, dt);
  }
  for (const passage of state.entities.shiftingPassages || []) {
    updatePassage(passage, dt);
  }
}
