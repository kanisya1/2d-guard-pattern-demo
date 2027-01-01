import { GAME_CONFIG, GAME_STATE, PALETTE } from '../core/config.js';

/**
 * Draws the single-screen tactical arena environment for Phase 1.
 * Future phases will render map obstacles, player, guards, and vision cones here.
 */
export function renderScene(renderer, state) {
  const { ctx, width, height } = renderer;
  const pad = GAME_CONFIG.arenaPadding;
  const arenaX = pad;
  const arenaY = pad;
  const arenaW = width - pad * 2;
  const arenaH = height - pad * 2;
  const centerX = width / 2;
  const centerY = height / 2;

  // Base background
  renderer.clear(PALETTE.background);

  // Arena surface
  ctx.fillStyle = PALETTE.arenaFill;
  ctx.fillRect(arenaX, arenaY, arenaW, arenaH);

  // Tactical grid
  drawGrid(ctx, arenaX, arenaY, arenaW, arenaH, GAME_CONFIG.gridSize);

  // Subtle radial sweep to confirm live game loop
  drawRadarSweep(ctx, centerX, centerY, Math.min(arenaW, arenaH) * 0.34, state.radarAngle);

  // Horizontal scanline sweep when running
  if (state.mode === GAME_STATE.RUNNING) {
    const scanProgress = (state.elapsedTime * 0.22) % 1;
    const scanY = arenaY + scanProgress * arenaH;
    const gradient = ctx.createLinearGradient(0, scanY - 24, 0, scanY + 24);
    gradient.addColorStop(0, 'rgba(56, 189, 248, 0)');
    gradient.addColorStop(0.5, PALETTE.scanline);
    gradient.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(arenaX, scanY - 24, arenaW, 48);
  }

  // Arena border and corner brackets
  ctx.strokeStyle = PALETTE.arenaBorder;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(arenaX, arenaY, arenaW, arenaH);
  drawCornerBrackets(ctx, arenaX, arenaY, arenaW, arenaH, 20);

  // Center reticle & coordinate readout
  drawCenterMarker(ctx, centerX, centerY);

  // Pointer crosshair inside canvas
  if (state.pointer.inside) {
    drawPointerCrosshair(ctx, state.pointer.x, state.pointer.y);
  }
}

function drawGrid(ctx, x, y, w, h, step) {
  ctx.save();
  ctx.beginPath();

  let col = 0;
  for (let gx = x; gx <= x + w; gx += step) {
    ctx.strokeStyle = col % 4 === 0 ? PALETTE.gridMajor : PALETTE.gridMinor;
    ctx.lineWidth = col % 4 === 0 ? 1 : 0.75;
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
    col += 1;
  }

  let row = 0;
  for (let gy = y; gy <= y + h; gy += step) {
    ctx.strokeStyle = row % 4 === 0 ? PALETTE.gridMajor : PALETTE.gridMinor;
    ctx.lineWidth = row % 4 === 0 ? 1 : 0.75;
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
    row += 1;
  }

  ctx.restore();
}

function drawRadarSweep(ctx, cx, cy, radius, angle) {
  ctx.save();

  // Concentric reference rings
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
  ctx.lineWidth = 1;
  for (const ratio of [0.33, 0.66, 1]) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * ratio, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sweeping sector wedge
  const sweepArc = Math.PI * 0.22;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, radius, angle - sweepArc, angle);
  ctx.closePath();
  ctx.fillStyle = PALETTE.radarFill;
  ctx.fill();

  // Leading sweep line
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
  ctx.strokeStyle = PALETTE.radarStroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

function drawCornerBrackets(ctx, x, y, w, h, len) {
  ctx.save();
  ctx.strokeStyle = PALETTE.bracket;
  ctx.lineWidth = 2.5;

  const corners = [
    [x, y + len, x, y, x + len, y],
    [x + w - len, y, x + w, y, x + w, y + len],
    [x, y + h - len, x, y + h, x + len, y + h],
    [x + w - len, y + h, x + w, y + h, x + w, y + h - len],
  ];

  for (const [x1, y1, x2, y2, x3, y3] of corners) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCenterMarker(ctx, cx, cy) {
  ctx.save();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.moveTo(cx - 10, cy);
  ctx.lineTo(cx + 10, cy);
  ctx.moveTo(cx, cy - 10);
  ctx.lineTo(cx, cy + 10);
  ctx.stroke();

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ARENA 1280x720 // STANDBY FOR ENTITIES', cx, cy + 32);

  ctx.restore();
}

function drawPointerCrosshair(ctx, x, y) {
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${x}, ${y}`, x + 12, y - 8);
  ctx.restore();
}
