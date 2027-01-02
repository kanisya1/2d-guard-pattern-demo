/**
 * Security facility environment element renderers:
 * doors, objectives, exit zones, moving barriers, and shifting passages.
 */

export function drawDoor(ctx, door, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 4);
  ctx.save();

  if (door.open) {
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.strokeRect(door.x + 1, door.y + 1, door.w - 2, door.h - 2);
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
    ctx.fillRect(door.x, door.y, door.w, door.h);

    ctx.fillStyle = '#34d399';
    if (door.w > door.h) {
      ctx.fillRect(door.x, door.y + 1, 6, door.h - 2);
      ctx.fillRect(door.x + door.w - 6, door.y + 1, 6, door.h - 2);
    } else {
      ctx.fillRect(door.x + 1, door.y, door.w - 2, 6);
      ctx.fillRect(door.x + 1, door.y + door.h - 6, door.w - 2, 6);
    }
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(door.x + 3, door.y + 4, door.w, door.h);

    ctx.fillStyle = '#2a1820';
    ctx.fillRect(door.x, door.y, door.w, door.h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(door.x, door.y, door.w, door.h);
    ctx.clip();
    ctx.strokeStyle = `rgba(245, 158, 11, ${0.3 + pulse * 0.2})`;
    ctx.lineWidth = 6;
    const span = door.w + door.h;
    for (let i = -span; i < span; i += 14) {
      ctx.beginPath();
      ctx.moveTo(door.x + i, door.y);
      ctx.lineTo(door.x + i - door.h, door.y + door.h);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(door.x, door.y, door.w, door.h);

    const cx = door.x + door.w / 2;
    const cy = door.y + door.h / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#f43f5e';
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  ctx.restore();
}

export function drawObjective(ctx, obj, time) {
  if (obj.collected) return;

  const pulse = 0.5 + 0.5 * Math.sin(time * 4.5 + obj.x * 0.02);
  const bob = Math.sin(time * 3.2 + obj.y * 0.02) * 2.5;
  const r = obj.radius || 12;

  ctx.save();
  ctx.translate(obj.x, obj.y + bob);

  ctx.beginPath();
  ctx.arc(0, 0, r + 6 + pulse * 6, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(56, 189, 248, ${0.35 - pulse * 0.15})`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r + 10);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
  ctx.fill();

  // Glowing golden compass / woodland relic core
  ctx.save();
  ctx.rotate(Math.PI / 4 + Math.sin(time * 1.6) * 0.12);
  ctx.fillStyle = '#422006';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.roundRect(-r * 0.32, -r * 0.32, r * 0.64, r * 0.64, 1.5);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();

  ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef08a';
  ctx.fillText(obj.label || 'RELIC', 0, r + 14);

  ctx.restore();
}

export function drawExitZone(ctx, exit, unlocked, time) {
  if (!exit) return;

  const pulse = 0.5 + 0.5 * Math.sin(time * 3.8);
  const color = unlocked ? '#34d399' : '#f59e0b';
  const fillAlpha = unlocked ? 0.14 + pulse * 0.1 : 0.06;

  ctx.save();
  ctx.fillStyle = unlocked
    ? `rgba(52, 211, 153, ${fillAlpha})`
    : `rgba(245, 158, 11, ${fillAlpha})`;
  ctx.fillRect(exit.x, exit.y, exit.w, exit.h);

  ctx.strokeStyle = color;
  ctx.lineWidth = unlocked ? 2.5 : 1.75;
  ctx.setLineDash(unlocked ? [] : [6, 6]);
  ctx.strokeRect(exit.x, exit.y, exit.w, exit.h);
  ctx.setLineDash([]);

  const cx = exit.x + exit.w / 2;
  const cy = exit.y + exit.h / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = '800 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText(unlocked ? 'EXIT OPEN' : 'LOCKED', cx, cy - 2);
  ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.globalAlpha = 0.8;
  ctx.fillText(unlocked ? 'EXTRACT HERE' : 'GET INTEL', cx, cy + 12);

  ctx.restore();
}

/**
 * Draws a moving security barrier and its recessed floor guide track,
 * plus an animated warning highlight before it starts moving.
 */
export function drawMovingBarrier(ctx, barrier, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 12);

  const minX = Math.min(barrier.fromX, barrier.toX);
  const minY = Math.min(barrier.fromY, barrier.toY);
  const spanW = Math.abs(barrier.toX - barrier.fromX) + barrier.w;
  const spanH = Math.abs(barrier.toY - barrier.fromY) + barrier.h;

  ctx.save();
  ctx.fillStyle = barrier.warning
    ? `rgba(245, 158, 11, ${0.09 + pulse * 0.08})`
    : 'rgba(15, 23, 42, 0.55)';
  ctx.fillRect(minX, minY, spanW, spanH);
  ctx.strokeStyle = barrier.warning
    ? `rgba(245, 158, 11, ${0.55 + pulse * 0.35})`
    : 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = barrier.warning ? 1.5 : 1;
  ctx.setLineDash([4, 5]);
  ctx.strokeRect(minX + 1, minY + 1, spanW - 2, spanH - 2);
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(barrier.x + 3, barrier.y + 4, barrier.w, barrier.h);

  const grad = ctx.createLinearGradient(barrier.x, barrier.y, barrier.x, barrier.y + barrier.h);
  grad.addColorStop(0, barrier.warning ? '#5c2d12' : '#5e3c23');
  grad.addColorStop(1, barrier.warning ? '#301408' : '#331e10');
  ctx.fillStyle = grad;
  ctx.fillRect(barrier.x, barrier.y, barrier.w, barrier.h);

  ctx.strokeStyle = barrier.warning ? '#f59e0b' : '#b48252';
  ctx.lineWidth = barrier.warning ? 2.2 : 1.75;
  ctx.strokeRect(barrier.x, barrier.y, barrier.w, barrier.h);

  if (barrier.warning || barrier.phase === 'MOVE') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(barrier.x, barrier.y, barrier.w, barrier.h);
    ctx.clip();
    ctx.strokeStyle = barrier.warning
      ? `rgba(245, 158, 11, ${0.42 + pulse * 0.35})`
      : 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 5;
    const total = barrier.w + barrier.h;
    for (let i = -total; i < total; i += 12) {
      ctx.beginPath();
      ctx.moveTo(barrier.x + i, barrier.y);
      ctx.lineTo(barrier.x + i - barrier.h, barrier.y + barrier.h);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (barrier.warning) {
    const cx = barrier.x + barrier.w / 2;
    ctx.font = '800 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('MOVING', cx, barrier.y - 6);
  }

  ctx.restore();
}

/**
 * Draws a shifting bulkhead passage that toggles between OPEN and CLOSED,
 * displaying flashing warning stripes & a countdown bar before switching.
 */
export function drawShiftingPassage(ctx, passage, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 13);
  const cx = passage.x + passage.w / 2;
  const cy = passage.y + passage.h / 2;

  ctx.save();

  if (passage.open) {
    ctx.fillStyle = passage.warning
      ? `rgba(244, 63, 94, ${0.14 + pulse * 0.16})`
      : 'rgba(52, 211, 153, 0.08)';
    ctx.fillRect(passage.x, passage.y, passage.w, passage.h);

    ctx.strokeStyle = passage.warning
      ? `rgba(244, 63, 94, ${0.65 + pulse * 0.3})`
      : 'rgba(52, 211, 153, 0.42)';
    ctx.lineWidth = passage.warning ? 2 : 1.25;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(passage.x + 1, passage.y + 1, passage.w - 2, passage.h - 2);
    ctx.setLineDash([]);

    if (passage.warning) {
      const barW = Math.max(20, passage.w);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(cx - barW / 2, cy - 3, barW, 6);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(cx - barW / 2, cy - 3, barW * passage.warnProgress, 6);

      ctx.font = '800 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fda4af';
      ctx.fillText('CLOSING', cx, passage.y - 6);
    }
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(passage.x + 3, passage.y + 4, passage.w, passage.h);

    ctx.fillStyle = passage.warning ? '#182b27' : '#261822';
    ctx.fillRect(passage.x, passage.y, passage.w, passage.h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(passage.x, passage.y, passage.w, passage.h);
    ctx.clip();
    ctx.strokeStyle = passage.warning
      ? `rgba(52, 211, 153, ${0.35 + pulse * 0.3})`
      : 'rgba(244, 63, 94, 0.32)';
    ctx.lineWidth = 6;
    const total = passage.w + passage.h;
    for (let i = -total; i < total; i += 14) {
      ctx.beginPath();
      ctx.moveTo(passage.x + i, passage.y);
      ctx.lineTo(passage.x + i - passage.h, passage.y + passage.h);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = passage.warning ? '#34d399' : '#f43f5e';
    ctx.lineWidth = 2;
    ctx.strokeRect(passage.x, passage.y, passage.w, passage.h);

    if (passage.warning) {
      ctx.font = '800 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#6ee7b7';
      ctx.fillText('OPENING', cx, passage.y - 6);
    }
  }

  ctx.restore();
}
