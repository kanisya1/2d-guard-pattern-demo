import { ARENA_BOUNDS } from '../core/levels.js';

/**
 * Ray-vs-AABB intersection returning distance t along ray (ox, oy) + t*(dx, dy).
 * Returns maxDist if no hit occurs within range.
 */
function intersectRayRect(ox, oy, dx, dy, maxDist, rect) {
  let tMin = 0;
  let tMax = maxDist;

  if (Math.abs(dx) < 1e-6) {
    if (ox < rect.x || ox > rect.x + rect.w) return maxDist;
  } else {
    const invD = 1 / dx;
    let t1 = (rect.x - ox) * invD;
    let t2 = (rect.x + rect.w - ox) * invD;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return maxDist;
  }

  if (Math.abs(dy) < 1e-6) {
    if (oy < rect.y || oy > rect.y + rect.h) return maxDist;
  } else {
    const invD = 1 / dy;
    let t1 = (rect.y - oy) * invD;
    let t2 = (rect.y + rect.h - oy) * invD;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return maxDist;
  }

  return tMin >= 0 && tMin <= maxDist ? tMin : maxDist;
}

/**
 * Casts a single ray against all obstacles and arena boundaries.
 */
export function castVisionRay(ox, oy, angle, maxDist, obstacles, bounds = ARENA_BOUNDS) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let best = maxDist;

  // Clip to arena boundaries
  if (dx < -1e-6) best = Math.min(best, (bounds.x - ox) / dx);
  if (dx > 1e-6) best = Math.min(best, (bounds.x + bounds.w - ox) / dx);
  if (dy < -1e-6) best = Math.min(best, (bounds.y - oy) / dy);
  if (dy > 1e-6) best = Math.min(best, (bounds.y + bounds.h - oy) / dy);

  for (const rect of obstacles) {
    const hit = intersectRayRect(ox, oy, dx, dy, best, rect);
    if (hit < best) best = hit;
  }

  return Math.max(0, best);
}

/**
 * Creates a guard entity from a predefined patrol definition.
 */
export function createGuard(def) {
  const start = def.waypoints[0];
  const next = def.waypoints[1] || start;
  const initialAngle = Math.atan2(next.y - start.y, next.x - start.x);

  return {
    id: def.id,
    x: start.x,
    y: start.y,
    radius: 15,
    angle: initialAngle,
    targetAngle: initialAngle,
    speed: def.speed ?? 105,
    turnSpeed: def.turnSpeed ?? 3.1,
    waypoints: def.waypoints.map((wp) => ({ ...wp })),
    currentIndex: def.waypoints.length > 1 ? 1 : 0,
    direction: 1, // 1 = forward (WALK), -1 = backward (RETURN)
    loop: Boolean(def.loop),
    state: def.waypoints.length > 1 ? 'WALK' : 'WAIT',
    defaultWait: def.defaultWait ?? 1.2,
    waitTimer: 0,
    waitDuration: def.defaultWait ?? 1.2,
    stride: Math.random() * Math.PI * 2,
    visionRange: def.visionRange ?? 185,
    visionFov: def.visionFov ?? Math.PI * 0.36,
    alertLevel: 0,
  };
}

/**
 * Draws the guard's subtle dashed patrol route and waypoint markers.
 */
export function drawGuardPatrolRoute(ctx, guard) {
  if (guard.waypoints.length < 2) return;

  ctx.save();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.16)';
  ctx.lineWidth = 1.25;
  ctx.setLineDash([5, 7]);
  ctx.beginPath();
  ctx.moveTo(guard.waypoints[0].x, guard.waypoints[0].y);
  for (let i = 1; i < guard.waypoints.length; i += 1) {
    ctx.lineTo(guard.waypoints[i].x, guard.waypoints[i].y);
  }
  if (guard.loop) {
    ctx.closePath();
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Small waypoint nodes
  for (let i = 0; i < guard.waypoints.length; i += 1) {
    const wp = guard.waypoints[i];
    const isTarget = i === guard.currentIndex;
    ctx.beginPath();
    ctx.arc(wp.x, wp.y, isTarget ? 4 : 2.6, 0, Math.PI * 2);
    ctx.fillStyle = isTarget ? 'rgba(245, 158, 11, 0.55)' : 'rgba(245, 158, 11, 0.25)';
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws a raycast-clipped vision cone so light stops realistically at walls.
 */
export function drawGuardVision(ctx, guard, obstacles) {
  const halfFov = guard.visionFov / 2;
  const rays = 34;
  const startAngle = guard.angle - halfFov;
  const step = guard.visionFov / rays;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(guard.x, guard.y);

  for (let i = 0; i <= rays; i += 1) {
    const a = startAngle + i * step;
    const dist = castVisionRay(guard.x, guard.y, a, guard.visionRange, obstacles);
    ctx.lineTo(guard.x + Math.cos(a) * dist, guard.y + Math.sin(a) * dist);
  }

  ctx.closePath();

  const isWaiting = guard.state === 'WAIT';
  const grad = ctx.createRadialGradient(
    guard.x,
    guard.y,
    10,
    guard.x,
    guard.y,
    guard.visionRange
  );

  if (isWaiting) {
    grad.addColorStop(0, 'rgba(244, 63, 94, 0.30)');
    grad.addColorStop(0.6, 'rgba(245, 158, 11, 0.16)');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0.02)');
  } else {
    grad.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
    grad.addColorStop(0.65, 'rgba(245, 158, 11, 0.14)');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0.01)');
  }

  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = isWaiting
    ? 'rgba(244, 63, 94, 0.42)'
    : 'rgba(245, 158, 11, 0.34)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws the animated security guard character with clear facing direction
 * and patrol state feedback (WAIT progress ring / WALK stride).
 */
export function drawGuard(ctx, guard, time) {
  const isMoving = guard.state === 'WALK' || guard.state === 'RETURN';
  const bob = isMoving ? Math.sin(guard.stride) * 1.6 : 0;
  const accent = guard.state === 'WAIT' ? '#fb7185' : '#f59e0b';
  const pulse = 0.5 + 0.5 * Math.sin(time * 5);

  ctx.save();
  ctx.translate(guard.x, guard.y);

  // Ground shadow
  ctx.beginPath();
  ctx.arc(0, 3, guard.radius + 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fill();

  // Wait progress arc around guard when paused at a waypoint
  if (guard.state === 'WAIT' && guard.waitDuration > 0) {
    const progress = 1 - Math.max(0, guard.waitTimer / guard.waitDuration);
    ctx.beginPath();
    ctx.arc(0, 0, guard.radius + 7, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.78)';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, guard.radius + 6 + pulse * 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Rotate to visible facing direction
  ctx.rotate(guard.angle);

  // Subtle forward flashlight/direction chevron
  ctx.beginPath();
  ctx.moveTo(guard.radius + 10, 0);
  ctx.lineTo(guard.radius + 3, -5);
  ctx.lineTo(guard.radius + 3, 5);
  ctx.closePath();
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.9;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Armored broad shoulders
  ctx.fillStyle = '#241a1d';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-1, bob * 0.45, guard.radius - 2, guard.radius + 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Shoulder pads
  ctx.fillStyle = '#3b2528';
  ctx.fillRect(-5, -guard.radius - 1, 8, 5);
  ctx.fillRect(-5, guard.radius - 4, 8, 5);

  // Helmet / head
  ctx.fillStyle = '#1f2937';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(2, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing amber/red visor
  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.roundRect(5.5, -5.5, 4.8, 11, 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Bright visor specular
  ctx.fillStyle = '#fff7ed';
  ctx.fillRect(6.8, -3.5, 1.6, 3);

  ctx.restore();

  // Tiny ID & state tag directly above guard
  ctx.save();
  ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.fillText(guard.id, guard.x, guard.y - guard.radius - 10);
  ctx.restore();
}
