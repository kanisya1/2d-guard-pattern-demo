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
    direction: 1,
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
 * Draws the guard's patrol route, waypoints, and active direction chevron.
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
  const rays = 28;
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

  // Center sightline ray from guard's flashlight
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
 * Draws the security guard as a realistic top-down human officer with
 * animated boots, swinging arms, handheld flashlight, navy uniform,
 * epaulets, skin/ears, and peaked security cap.
 */
export function drawGuard(ctx, guard, time) {
  const isMoving = guard.state === 'WALK' || guard.state === 'RETURN';
  const step = isMoving ? Math.sin(guard.stride) : 0;
  const legSwing = step * 5.6;
  const armSwing = -step * 3.4;
  const isAlert = guard.alertLevel > 0.05;
  const isSpotted = guard.alertLevel >= 1;
  const accent = isAlert ? '#f43f5e' : guard.state === 'WAIT' ? '#fb7185' : '#f59e0b';
  const pulse = 0.5 + 0.5 * Math.sin(time * (isAlert ? 12 : 5));

  ctx.save();
  ctx.translate(guard.x, guard.y);

  // Ground contact shadow
  ctx.beginPath();
  ctx.ellipse(0, 4, 15, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fill();

  // Outer alert ring or wait progress arc
  if (isAlert) {
    ctx.beginPath();
    ctx.arc(0, 0, guard.radius + 8 + pulse * 4, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(244, 63, 94, ${0.45 + guard.alertLevel * 0.45})`;
    ctx.lineWidth = 2.25;
    ctx.stroke();
  } else if (guard.state === 'WAIT' && guard.waitDuration > 0) {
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

  // Rotate to face patrol/look direction
  ctx.rotate(guard.angle);

  // --- LEGS & BLACK DUTY BOOTS ---
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(legSwing - 5, -9.5, 10, 5.5, 2.5);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-legSwing - 5, 4, 10, 5.5, 2.5);
  ctx.fill();

  // --- ARMS, HANDS & HANDHELD FLASHLIGHT ---
  // Left arm swinging naturally
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.ellipse(2 + armSwing, -13, 6, 3.6, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a47e';
  ctx.beginPath();
  ctx.arc(7.5 + armSwing, -12, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Right arm holding flashlight forward
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.ellipse(5, 12.2, 6.8, 3.7, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a47e';
  ctx.beginPath();
  ctx.arc(11, 10.6, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Handheld flashlight body + glowing lens
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(10.5, 8.6, 7.2, 3.8, 1.2);
  ctx.fill();
  ctx.fillStyle = isAlert ? '#fda4af' : '#fef3c7';
  ctx.beginPath();
  ctx.arc(18, 10.5, 1.7, 0, Math.PI * 2);
  ctx.fill();

  // --- UNIFORMED TORSO / POLICE OFFICER JACKET ---
  const policeFlash = isAlert && Math.floor(time * 10) % 2 === 0;
  ctx.fillStyle = isAlert ? (policeFlash ? '#7f1d1d' : '#1e3a8a') : '#1d3a6d';
  ctx.strokeStyle = isAlert ? (policeFlash ? '#ef4444' : '#3b82f6') : '#60a5fa';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-1, 0, 9.8, 13.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Police shoulder epaulets & flashing siren pip when alerted
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-3.5, -13.2, 6, 4.2);
  ctx.fillRect(-3.5, 9, 6, 4.2);
  ctx.fillStyle = isAlert ? '#ef4444' : '#cbd5e1';
  ctx.fillRect(-1.2, -13, 1.6, 3.8);
  ctx.fillStyle = isAlert ? '#3b82f6' : '#cbd5e1';
  ctx.fillRect(-1.2, 9.2, 1.6, 3.8);

  // Subtle shirt collar peek
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(4.2, 0, 4.4, -0.9, 0.9);
  ctx.fill();

  // --- HUMAN HEAD (skin, ears, peaked security cap) ---
  // Ears
  ctx.fillStyle = '#cf9a74';
  ctx.beginPath();
  ctx.arc(1.2, -7.2, 1.9, 0, Math.PI * 2);
  ctx.arc(1.2, 7.2, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Face / skin base
  ctx.fillStyle = '#e4b38d';
  ctx.beginPath();
  ctx.arc(2.4, 0, 7.1, 0, Math.PI * 2);
  ctx.fill();

  // Nose peeking forward under cap brim
  ctx.fillStyle = '#d39f77';
  ctx.beginPath();
  ctx.ellipse(9.4, 0, 1.6, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark peaked cap visor brim facing forward
  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.ellipse(6.8, 0, 4.5, 6.6, 0, -Math.PI * 0.55, Math.PI * 0.55);
  ctx.fill();

  // Navy peaked officer cap crown
  ctx.fillStyle = isAlert ? '#3b1522' : '#172554';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(1.4, 0, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gold security cap badge on front
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(6.6, 0, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Guard ID tag or active alert badge (?, !)
  ctx.save();
  ctx.textAlign = 'center';
  if (isAlert) {
    const badgeY = guard.y - guard.radius - 19;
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
    ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
    ctx.fillText(guard.id, guard.x, guard.y - guard.radius - 11);
  }
  ctx.restore();
}
