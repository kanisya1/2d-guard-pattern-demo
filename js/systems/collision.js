/**
 * Circle vs. AABB obstacle collision and boundary clamping helpers.
 */

/**
 * Resolves overlap between a circular entity and an axis-aligned rectangle.
 * Supports smooth wall sliding along the minimum penetration direction.
 */
export function resolveCircleRect(entity, rect) {
  const closestX = Math.max(rect.x, Math.min(entity.x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(entity.y, rect.y + rect.h));

  const dx = entity.x - closestX;
  const dy = entity.y - closestY;
  const distSq = dx * dx + dy * dy;
  const radius = entity.radius;

  if (distSq >= radius * radius) {
    return false;
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const overlap = radius - dist;
    entity.x += (dx / dist) * overlap;
    entity.y += (dy / dist) * overlap;
    return true;
  }

  // Fallback if center is strictly inside the rect
  const leftPen = entity.x - rect.x;
  const rightPen = rect.x + rect.w - entity.x;
  const topPen = entity.y - rect.y;
  const bottomPen = rect.y + rect.h - entity.y;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

  if (minPen === leftPen) {
    entity.x = rect.x - radius;
  } else if (minPen === rightPen) {
    entity.x = rect.x + rect.w + radius;
  } else if (minPen === topPen) {
    entity.y = rect.y - radius;
  } else {
    entity.y = rect.y + rect.h + radius;
  }

  return true;
}

/**
 * Prevents a circular entity from leaving the playable arena boundaries.
 */
export function clampCircleToBounds(entity, bounds) {
  const minX = bounds.x + entity.radius;
  const maxX = bounds.x + bounds.w - entity.radius;
  const minY = bounds.y + entity.radius;
  const maxY = bounds.y + bounds.h - entity.radius;

  if (entity.x < minX) {
    entity.x = minX;
    if (entity.vx < 0) entity.vx = 0;
  } else if (entity.x > maxX) {
    entity.x = maxX;
    if (entity.vx > 0) entity.vx = 0;
  }

  if (entity.y < minY) {
    entity.y = minY;
    if (entity.vy < 0) entity.vy = 0;
  } else if (entity.y > maxY) {
    entity.y = maxY;
    if (entity.vy > 0) entity.vy = 0;
  }
}

/**
 * Returns all currently solid rectangular colliders: static obstacles,
 * closed doors, moving barriers, and closed shifting passages.
 */
export function getSolidColliders(state) {
  const obstacles = state.entities.obstacles || [];
  const doors = state.entities.doors || [];
  const barriers = state.entities.movingBarriers || [];
  const passages = state.entities.shiftingPassages || [];

  const result = obstacles.slice();
  for (const door of doors) {
    if (!door.open) result.push(door);
  }
  for (const barrier of barriers) {
    result.push(barrier);
  }
  for (const passage of passages) {
    if (!passage.open) result.push(passage);
  }
  return result;
}

/**
 * Iteratively resolves obstacle collisions and clamps to arena bounds.
 */
export function resolveEntityCollisions(entity, obstacles, bounds) {
  for (let pass = 0; pass < 2; pass += 1) {
    for (const rect of obstacles) {
      resolveCircleRect(entity, rect);
    }
    clampCircleToBounds(entity, bounds);
  }
}
