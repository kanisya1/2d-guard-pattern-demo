/**
 * Security facility environment element renderers: doors, objectives, and exit zones.
 */

export function drawDoor(ctx, door, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 4);
  ctx.save();

  if (door.open) {
    // Open doorway recessed frame & green threshold line
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.strokeRect(door.x + 1, door.y + 1, door.w - 2, door.h - 2);
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
    ctx.fillRect(door.x, door.y, door.w, door.h);

    // Side rail posts
    ctx.fillStyle = '#34d399';
    if (door.w > door.h) {
      ctx.fillRect(door.x, door.y + 1, 6, door.h - 2);
      ctx.fillRect(door.x + door.w - 6, door.y + 1, 6, door.h - 2);
    } else {
      ctx.fillRect(door.x + 1, door.y, door.w - 2, 6);
      ctx.fillRect(door.x + 1, door.y + door.h - 6, door.w - 2, 6);
    }
  } else {
    // Closed / locked security blast door
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(door.x + 3, door.y + 4, door.w, door.h);

    ctx.fillStyle = '#2a1820';
    ctx.fillRect(door.x, door.y, door.w, door.h);

    // Diagonal hazard stripe strip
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

    // Center lock light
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

  // Pulsing outer ring
  ctx.beginPath();
  ctx.arc(0, 0, r + 6 + pulse * 6, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(56, 189, 248, ${0.35 - pulse * 0.15})`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Soft glow backdrop
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r + 10);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
  ctx.fill();

  // Rotating diamond keycard / data core
  ctx.save();
  ctx.rotate(Math.PI / 4 + Math.sin(time * 1.6) * 0.12);
  ctx.fillStyle = '#0c2d48';
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.roundRect(-r * 0.32, -r * 0.32, r * 0.64, r * 0.64, 1.5);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();

  // Label underneath
  ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bae6fd';
  ctx.fillText(obj.label || 'INTEL', 0, r + 14);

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

  // Center extraction label & icon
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
