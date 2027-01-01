import { castVisionRay } from './guard.js';

/**
 * Ambient overhead security camera renderer with rotating lens housing,
 * blinking REC indicator, and wall-clipped cyan sweep cone.
 */
export function createSecurityCamera(def) {
  return {
    id: def.id,
    x: def.x,
    y: def.y,
    baseAngle: def.baseAngle ?? 0,
    sweepSpan: def.sweepSpan ?? Math.PI * 0.45,
    sweepSpeed: def.sweepSpeed ?? 0.65,
    phase: def.phase ?? 0,
    range: def.range ?? 155,
    fov: def.fov ?? Math.PI * 0.24,
    angle: def.baseAngle ?? 0,
  };
}

export function updateSecurityCameras(cameras, time) {
  if (!cameras || cameras.length === 0) return;
  for (const cam of cameras) {
    cam.angle = cam.baseAngle + Math.sin(time * cam.sweepSpeed + cam.phase) * (cam.sweepSpan * 0.5);
  }
}

export function drawSecurityCamera(ctx, cam, obstacles, time) {
  const halfFov = cam.fov / 2;
  const rays = 16;
  const startAngle = cam.angle - halfFov;
  const step = cam.fov / rays;

  ctx.save();

  // Soft wall-clipped cyan camera sweep cone
  ctx.beginPath();
  ctx.moveTo(cam.x, cam.y);
  for (let i = 0; i <= rays; i += 1) {
    const a = startAngle + i * step;
    const dist = castVisionRay(cam.x, cam.y, a, cam.range, obstacles);
    ctx.lineTo(cam.x + Math.cos(a) * dist, cam.y + Math.sin(a) * dist);
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(cam.x, cam.y, 4, cam.x, cam.y, cam.range);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  grad.addColorStop(0.65, 'rgba(56, 189, 248, 0.06)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Camera mount base
  ctx.translate(cam.x, cam.y);
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rotating lens housing
  ctx.save();
  ctx.rotate(cam.angle);
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(-3, -4, 12, 8, 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Blinking REC LED
  const blink = Math.sin(time * 4.5 + cam.phase) > 0.25;
  if (blink) {
    ctx.beginPath();
    ctx.arc(-3, -3, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#f43f5e';
    ctx.fill();
  }

  ctx.restore();
}
