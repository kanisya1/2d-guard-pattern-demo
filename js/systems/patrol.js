/**
 * Guard patrol state machine: WALK, TURN, WAIT, and RETURN.
 */

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function advanceWaypoint(guard) {
  const count = guard.waypoints.length;
  if (count <= 1) return;

  if (guard.loop) {
    guard.currentIndex = (guard.currentIndex + 1) % count;
    guard.direction = 1;
    return;
  }

  // Ping-pong patrol: reverse at either end to RETURN along the route
  let nextIdx = guard.currentIndex + guard.direction;
  if (nextIdx >= count) {
    guard.direction = -1;
    nextIdx = count - 2;
  } else if (nextIdx < 0) {
    guard.direction = 1;
    nextIdx = 1;
  }
  guard.currentIndex = nextIdx;
}

function updateGuard(guard, dt) {
  if (guard.waypoints.length <= 1) {
    guard.state = 'WAIT';
    return;
  }

  if (guard.state === 'WAIT') {
    guard.waitTimer -= dt;
    if (guard.waitTimer <= 0) {
      advanceWaypoint(guard);
      const target = guard.waypoints[guard.currentIndex];
      guard.targetAngle = Math.atan2(target.y - guard.y, target.x - guard.x);
      guard.state = 'TURN';
    }
    return;
  }

  if (guard.state === 'TURN') {
    const diff = normalizeAngle(guard.targetAngle - guard.angle);
    const maxStep = guard.turnSpeed * dt;

    if (Math.abs(diff) <= maxStep) {
      guard.angle = guard.targetAngle;
      guard.state = guard.direction === 1 ? 'WALK' : 'RETURN';
    } else {
      guard.angle = normalizeAngle(guard.angle + Math.sign(diff) * maxStep);
    }
    return;
  }

  // WALK or RETURN
  const target = guard.waypoints[guard.currentIndex];
  const dx = target.x - guard.x;
  const dy = target.y - guard.y;
  const dist = Math.hypot(dx, dy);

  const moveSpeed = dist < 42
    ? Math.max(guard.speed * 0.42, guard.speed * (dist / 42))
    : guard.speed;

  if (dist <= moveSpeed * dt + 1.5) {
    guard.x = target.x;
    guard.y = target.y;
    const waitTime = target.wait ?? guard.defaultWait;
    guard.waitDuration = waitTime;
    guard.waitTimer = waitTime;
    guard.state = 'WAIT';
    return;
  }

  const moveX = (dx / dist) * moveSpeed * dt;
  const moveY = (dy / dist) * moveSpeed * dt;
  guard.x += moveX;
  guard.y += moveY;

  // Keep facing aligned to travel direction and animate walking stride
  guard.angle = Math.atan2(dy, dx);
  guard.stride += dt * (moveSpeed / guard.speed) * 9.5;
}

/**
 * Updates all guards currently active in the mission state.
 */
export function updateGuardPatrols(state, dt) {
  const guards = state.entities.guards;
  if (!guards || guards.length === 0) return;

  for (const guard of guards) {
    updateGuard(guard, dt);
  }
}
