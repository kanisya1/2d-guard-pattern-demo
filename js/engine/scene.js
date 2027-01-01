import { GAME_CONFIG, GAME_STATE, PALETTE } from '../core/config.js';
import { getSelectedLevel } from '../core/state.js';

/**
 * Renders the animated dark security-facility backdrop and mission arena shell.
 */
export function renderScene(renderer, state) {
  const { ctx, width, height } = renderer;
  const isMenuView =
    state.mode === GAME_STATE.MENU ||
    state.mode === GAME_STATE.INSTRUCTIONS ||
    state.mode === GAME_STATE.LEVEL_SELECT;

  // Base dark security floor
  renderer.clear(PALETTE.background);

  if (isMenuView) {
    renderFacilityBackdrop(ctx, width, height, state);
  } else {
    renderMissionArena(ctx, width, height, state);
  }
}

function renderFacilityBackdrop(ctx, width, height, state) {
  const t = state.ambientTime;

  // Subtle vignette glow
  const bgGlow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    60,
    width * 0.5,
    height * 0.5,
    width * 0.65
  );
  bgGlow.addColorStop(0, 'rgba(14, 116, 144, 0.14)');
  bgGlow.addColorStop(0.55, 'rgba(15, 23, 42, 0.12)');
  bgGlow.addColorStop(1, 'rgba(3, 7, 18, 0.85)');
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, width, height);

  // Blueprint grid
  drawGrid(ctx, 0, 0, width, height, GAME_CONFIG.gridSize);

  // Facility floorplan blueprint rooms & corridors
  drawFacilityFloorplan(ctx);

  // Sweeping security vision cones
  drawSecurityCone(
    ctx,
    180,
    160,
    360,
    0.52,
    0.35 + Math.sin(t * 0.55) * 0.48,
    PALETTE.coneCyan,
    'rgba(56, 189, 248, 0.35)'
  );
  drawSecurityCone(
    ctx,
    1100,
    560,
    390,
    0.48,
    Math.PI + 0.35 + Math.sin(t * 0.42 + 1.4) * 0.52,
    PALETTE.coneAmber,
    'rgba(245, 158, 11, 0.32)'
  );
  drawSecurityCone(
    ctx,
    1080,
    150,
    290,
    0.42,
    Math.PI * 0.72 + Math.cos(t * 0.38) * 0.38,
    PALETTE.coneCyan,
    'rgba(56, 189, 248, 0.25)'
  );

  // Center radar ring behind menu card
  drawRadarSweep(ctx, width * 0.5, height * 0.5, 270, state.radarAngle);

  // Pulsing security nodes / camera mounts
  drawSecurityNode(ctx, 180, 160, PALETTE.beaconCyan, t, 0);
  drawSecurityNode(ctx, 1100, 560, PALETTE.beaconRed, t, 1.2);
  drawSecurityNode(ctx, 1080, 150, PALETTE.beaconCyan, t, 2.5);
  drawSecurityNode(ctx, 210, 560, PALETTE.beaconRed, t, 0.7);

  // Drifting ambient signal particles
  drawParticles(ctx, state.particles);

  // Slow vertical tactical scanline
  const scanY = ((t * 58) % (height + 120)) - 60;
  const scanGrad = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 40);
  scanGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
  scanGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.11)');
  scanGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = scanGrad;
  ctx.fillRect(0, scanY - 40, width, 80);

  // Outer frame corner brackets
  drawCornerBrackets(ctx, 28, 28, width - 56, height - 56, 22);

  // Subtle floorplan labels
  ctx.save();
  ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillStyle = 'rgba(148, 163, 184, 0.34)';
  ctx.textAlign = 'left';
  ctx.fillText('CAM-A1 // NORTH WING', 110, 110);
  ctx.fillText('ACCESS GATE // RESTRICTED', 110, 628);
  ctx.textAlign = 'right';
  ctx.fillText('CAM-B4 // EAST CORRIDOR', width - 110, 110);
  ctx.fillText('VAULT SECTOR // ARMED', width - 110, 628);
  ctx.restore();
}

function renderMissionArena(ctx, width, height, state) {
  const pad = GAME_CONFIG.arenaPadding;
  const arenaX = pad;
  const arenaY = pad + 12;
  const arenaW = width - pad * 2;
  const arenaH = height - pad * 2 - 12;
  const centerX = arenaX + arenaW / 2;
  const centerY = arenaY + arenaH / 2;
  const level = getSelectedLevel(state);

  // Arena surface
  ctx.fillStyle = PALETTE.arenaFill;
  ctx.fillRect(arenaX, arenaY, arenaW, arenaH);

  // Tactical grid inside arena
  drawGrid(ctx, arenaX, arenaY, arenaW, arenaH, GAME_CONFIG.gridSize);

  // Subtle sweeping patrol placeholder cone in arena
  drawSecurityCone(
    ctx,
    centerX,
    centerY,
    Math.min(arenaW, arenaH) * 0.34,
    0.58,
    state.radarAngle,
    PALETTE.coneCyan,
    'rgba(56, 189, 248, 0.35)'
  );

  // Concentric radar rings
  drawRadarSweep(ctx, centerX, centerY, Math.min(arenaW, arenaH) * 0.34, state.radarAngle);

  // Drifting particles
  drawParticles(ctx, state.particles);

  // Scanline sweep when playing
  if (state.mode === GAME_STATE.PLAYING) {
    const scanProgress = (state.elapsedTime * 0.24) % 1;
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

  // Center standby readout showing the chosen level
  ctx.save();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(centerX - 10, centerY);
  ctx.lineTo(centerX + 10, centerY);
  ctx.moveTo(centerX, centerY - 10);
  ctx.lineTo(centerX, centerY + 10);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = level.accent;
  ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText(`${level.code} // ${level.name.toUpperCase()}`, centerX, centerY + 34);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText(
    `THREAT: ${level.difficulty}  •  GUARDS: ${level.guards}  •  CAMERAS: ${level.cameras}  •  PHASE 3 ENTITIES READY`,
    centerX,
    centerY + 56
  );
  ctx.restore();

  // Pointer crosshair inside canvas
  if (state.pointer.inside) {
    drawPointerCrosshair(ctx, state.pointer.x, state.pointer.y);
  }
}

function drawGrid(ctx, x, y, w, h, step) {
  ctx.save();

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

function drawFacilityFloorplan(ctx) {
  const blocks = [
    { x: 80, y: 80, w: 260, h: 160 },
    { x: 940, y: 80, w: 260, h: 160 },
    { x: 80, y: 480, w: 260, h: 160 },
    { x: 940, y: 480, w: 260, h: 160 },
    { x: 380, y: 120, w: 180, h: 90 },
    { x: 720, y: 120, w: 180, h: 90 },
    { x: 380, y: 510, w: 180, h: 90 },
    { x: 720, y: 510, w: 180, h: 90 },
  ];

  ctx.save();
  for (const b of blocks) {
    ctx.fillStyle = PALETTE.blueprintFill;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = PALETTE.blueprintWall;
    ctx.lineWidth = 1.25;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
  }

  // Connecting dashed patrol corridor paths
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(210, 240, 860, 240);
  ctx.restore();
}

function drawSecurityCone(ctx, x, y, radius, spread, angle, fillColor, strokeColor) {
  ctx.save();
  const half = spread / 2;

  const grad = ctx.createRadialGradient(x, y, 8, x, y, radius);
  grad.addColorStop(0, strokeColor);
  grad.addColorStop(0.6, fillColor);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, radius, angle - half, angle + half);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle - half) * radius, y + Math.sin(angle - half) * radius);
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle + half) * radius, y + Math.sin(angle + half) * radius);
  ctx.stroke();

  ctx.restore();
}

function drawSecurityNode(ctx, x, y, color, time, phase) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.8 + phase);
  const ringRadius = 10 + pulse * 14;

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.35 * (1 - pulse * 0.65);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(125, 211, 252, ${p.alpha})`;
    ctx.fill();
  }
  ctx.restore();
}

function drawRadarSweep(ctx, cx, cy, radius, angle) {
  ctx.save();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
  ctx.lineWidth = 1;
  for (const ratio of [0.35, 0.68, 1]) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * ratio, 0, Math.PI * 2);
    ctx.stroke();
  }

  const sweepArc = Math.PI * 0.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, radius, angle - sweepArc, angle);
  ctx.closePath();
  ctx.fillStyle = PALETTE.radarFill;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
  ctx.strokeStyle = PALETTE.radarStroke;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.restore();
}

function drawCornerBrackets(ctx, x, y, w, h, len) {
  ctx.save();
  ctx.strokeStyle = PALETTE.bracket;
  ctx.lineWidth = 2.25;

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
