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
    seesPlayer: false,
    lastSeenAngle: initialAngle,
  };
}

/**
 * Draws the guard's patrol route, waypoints, and active direction chevron
 * so players can read where the guard is going and spot safe crossing windows.
 */
export function drawGuardPatrolRoute(ctx, guard) {
  if (guard.waypoints.length < 2) return;

  ctx.save();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.18)';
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

  // Highlight active leg from guard to next waypoint
  const target = guard.waypoints[guard.currentIndex];
  const dx = target.x - guard.x;
  const dy = target.y - guard.y;
  const dist = Math.hypot(dx, dy);

  if (dist > 28) {
    ctx.strokeStyle = guard.alertLevel > 0.05
      ? 'rgba(244, 63, 94, 0.35)'
      : 'rgba(245, 158, 11, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(guard.x, guard.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small directional chevron halfway toward target waypoint
    const mx = guard.x + dx * 0.5;
    const my = guard.y + dy * 0.5;
    const legAngle = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(legAngle);
    ctx.fillStyle = guard.alertLevel > 0.05
      ? 'rgba(244, 63, 94, 0.55)'
      : 'rgba(245, 158, 11, 0.55)';
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -4);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Waypoint nodes
  for (let i = 0; i < guard.waypoints.length; i += 1) {
    const wp = guard.waypoints[i];
    const isTarget = i === guard.currentIndex;
    ctx.beginPath();
    ctx.arc(wp.x, wp.y, isTarget ? 4.5 : 2.6, 0, Math.PI * 2);
    ctx.fillStyle = isTarget ? 'rgba(245, 158, 11, 0.65)' : 'rgba(245, 158, 11, 0.25)';
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws a raycast-clipped vision cone with clear zone markings and
 * dynamic alert color transition when spotting the player.
 */
export function drawGuardVision(ctx, guard, obstacles) {
  const halfFov = guard.visionFov / 2;
  const rays = 36;
  const startAngle = guard.angle - halfFov;
  const step = guard.visionFov / rays;
  const alert = guard.alertLevel;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(guard.x, guard.y);

  for (let i = 0; i <= rays; i += 1) {
    const a = startAngle + i * step;
    const dist = castVisionRay(guard.x, guard.y, a, guard.visionRange, obstacles);
    ctx.lineTo(guard.x + Math.cos(a) * dist, guard.y + Math.sin(a) * dist);
  }

  ctx.closePath();

  // Dynamic fill shifts smoothly from amber -> crimson as alert rises
  const r = Math.round(245 - alert * 1);
  const g = Math.round(158 * (1 - alert) + 63 * alert);
  const b = Math.round(11 * (1 - alert) + 94 * alert);
  const innerAlpha = 0.28 + alert * 0.22;
  const midAlpha = 0.14 + alert * 0.16;

  const grad = ctx.createRadialGradient(
    guard.x,
    guard.y,
    10,
    guard.x,
    guard.y,
    guard.visionRange
  );
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${innerAlpha})`);
  grad.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, ${midAlpha})`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.02)`);

  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.38 + alert * 0.45})`;
  ctx.lineWidth = alert > 0.05 ? 1.8 : 1.25;
  ctx.stroke();

  // Subtle center sightline ray so direction is immediately readable
  const centerHit = castVisionRay(guard.x, guard.y, guard.angle, guard.visionRange, obstacles);
  ctx.beginPath();
  ctx.setLineDash([4, 6]);
  ctx.moveTo(guard.x, guard.y);
  ctx.lineTo(
    guard.x + Math.cos(guard.angle) * centerHit,
    guard.y + Math.sin(guard.angle) * centerHit
  );
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.28 + alert * 0.45})`;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

/**
 * Draws a crisp red detection lock line from guard to player when spotted.
 */
export function drawDetectionBeam(ctx, guard, player) {
  if (!guard.seesPlayer || !player) return;

  ctx.save();
  ctx.strokeStyle = `rgba(244, 63, 94, ${0.45 + guard.alertLevel * 0.5})`;
  ctx.lineWidth = 1.5 + guard.alertLevel * 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(guard.x, guard.y);
  ctx.lineTo(player.x, player.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/**
 * Draws the animated security guard character with clear facing direction,
 * patrol wait indicator, and suspicion/detection badge (?, !).
 */
export function drawGuard(ctx, guard, time) {
  const isMoving = guard.state === 'WALK' || guard.state === 'RETURN';
  const bob = isMoving ? Math.sin(guard.stride) * 1.6 : 0;
  const isAlert = guard.alertLevel > 0.05;
  const isSpotted = guard.alertLevel >= 1;
  const accent = isAlert ? '#f43f5e' : guard.state === 'WAIT' ? '#fb7185' : '#f59e0b';
  const pulse = 0.5 + 0.5 * Math.sin(time * (isAlert ? 12 : 5));

  ctx.save();
  ctx.translate(guard.x, guard.y);

  // Ground shadow
  ctx.beginPath();
  ctx.arc(0, 3, guard.radius + 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fill();

  // Outer alert fill ring when spotting player
  if (isAlert) {
    ctx.beginPath();
    ctx.arc(0, 0, guard.radius + 8 + pulse * 4, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(244, 63, 94, ${0.45 + guard.alertLevel * 0.45})`;
    ctx.lineWidth = 2.25;
    ctx.stroke();
  } else if (guard.state === 'WAIT' && guard.waitDuration > 0) {
    // Wait progress arc around guard when paused at a waypoint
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

  // Forward direction chevron
  ctx.beginPath();
  ctx.moveTo(guard.radius + 10, 0);
  ctx.lineTo(guard.radius + 3, -5);
  ctx.lineTo(guard.radius + 3, 5);
  ctx.closePath();
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.92;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Armored broad shoulders
  ctx.fillStyle = isAlert ? '#3a121b' : '#241a1d';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-1, bob * 0.45, guard.radius - 2, guard.radius + 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Shoulder pads
  ctx.fillStyle = isAlert ? '#5c1826' : '#3b2528';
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

  // Glowing visor
  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = isAlert ? 14 : 10;
  ctx.beginPath();
  ctx.roundRect(5.5, -5.5, 4.8, 11, 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Bright visor specular
  ctx.fillStyle = '#fff7ed';
  ctx.fillRect(6.8, -3.5, 1.6, 3);

  ctx.restore();

  // Guard ID tag or active alert badge (?, !)
  ctx.save();
  ctx.textAlign = 'center';
  if (isAlert) {
    const badgeY = guard.y - guard.radius - 18;
    const badgeColor = isSpotted ? '#f43f5e' : '#f59e0b';
    ctx.beginPath();
    ctx.arc(guard.x, badgeY, 10, 0, Math.PI * 2);
    ctx.fillStyle = badgeColor;
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(isSpotted ? '!' : '?', guard.x, badgeY + 0.5);
    ctx.textBaseline = 'alphabetic';
  } else {
    ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.fillText(guard.id, guard.x, guard.y - guard.radius - 10);
  }
  ctx.restore();
}
