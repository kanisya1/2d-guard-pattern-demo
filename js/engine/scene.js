import { GAME_CONFIG, GAME_STATE, PALETTE } from '../core/config.js';
import { ARENA_BOUNDS } from '../core/levels.js';
import { getSelectedLevel } from '../core/state.js';
import { drawPlayer } from '../entities/player.js';
import {
  drawDetectionBeam,
  drawGuard,
  drawGuardPatrolRoute,
  drawGuardVision,
} from '../entities/guard.js';
import {
  drawDoor,
  drawExitZone,
  drawMovingBarrier,
  drawObjective,
  drawShiftingPassage,
} from '../entities/environment.js';
import { drawSecurityCamera } from '../entities/camera.js';
import { getSolidColliders } from '../systems/collision.js';

// Offscreen cache for static arena floor + blueprint grid (60fps optimization)
let arenaGridCache = null;

function getArenaGridCache() {
  if (arenaGridCache) return arenaGridCache;

  const { w, h } = ARENA_BOUNDS;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');

  // Base surface with subtle radial ambient lighting
  octx.fillStyle = PALETTE.arenaFill;
  octx.fillRect(0, 0, w, h);

  const glow = octx.createRadialGradient(w * 0.5, h * 0.5, 60, w * 0.5, h * 0.5, w * 0.65);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.06)');
  glow.addColorStop(1, 'rgba(3, 7, 18, 0.35)');
  octx.fillStyle = glow;
  octx.fillRect(0, 0, w, h);

  drawGrid(octx, 0, 0, w, h, GAME_CONFIG.gridSize);

  arenaGridCache = off;
  return off;
}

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
  const { x: arenaX, y: arenaY, w: arenaW, h: arenaH } = ARENA_BOUNDS;
  const centerX = arenaX + arenaW / 2;
  const centerY = arenaY + arenaH / 2;
  const level = getSelectedLevel(state);

  // Blit cached static arena surface + blueprint grid (avoids redrawing grid lines each frame)
  ctx.drawImage(getArenaGridCache(), arenaX, arenaY);

  // Subtle floorplan ambient particles
  drawParticles(ctx, state.particles);

  // Scanline sweep when playing
  if (state.mode === GAME_STATE.PLAYING) {
    const scanProgress = (state.elapsedTime * 0.22) % 1;
    const scanY = arenaY + scanProgress * arenaH;
    const gradient = ctx.createLinearGradient(0, scanY - 24, 0, scanY + 24);
    gradient.addColorStop(0, 'rgba(56, 189, 248, 0)');
    gradient.addColorStop(0.5, 'rgba(56, 189, 248, 0.08)');
    gradient.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(arenaX, scanY - 24, arenaW, 48);
  }

  // Subtle sector watermark in background center
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.font = '800 30px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText(level.code, centerX, centerY + 6);
  ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText(level.name.toUpperCase(), centerX, centerY + 28);
  ctx.restore();

  // Subtle floor training hints (shown on beginner Training Room)
  if (level.floorHints && level.floorHints.length > 0) {
    drawFloorHints(ctx, level.floorHints);
  }

  // Player spawn pad marker
  drawSpawnMarker(ctx, level.playerSpawn.x, level.playerSpawn.y, level.accent);

  // Extraction / Exit zone
  drawExitZone(ctx, state.entities.exit, state.exitUnlocked, state.ambientTime);

  // Guard patrol route overlays (dashed lines & waypoints)
  for (const guard of state.entities.guards) {
    drawGuardPatrolRoute(ctx, guard);
  }

  // Raycast-clipped guard vision cones (stop at walls, obstacles, and closed doors)
  const colliders = getSolidColliders(state);
  for (const guard of state.entities.guards) {
    drawGuardVision(ctx, guard, colliders);
  }

  // Ambient sweeping overhead security cameras
  for (const cam of state.entities.cameras || []) {
    drawSecurityCamera(ctx, cam, colliders, state.ambientTime);
  }

  // Facility obstacles / interior walls
  drawObstacles(ctx, state.entities.obstacles);

  // Security blast doors
  for (const door of state.entities.doors || []) {
    drawDoor(ctx, door, state.ambientTime);
  }

  // Shifting passages (OPEN <-> WARN <-> CLOSED)
  for (const passage of state.entities.shiftingPassages || []) {
    drawShiftingPassage(ctx, passage, state.ambientTime);
  }

  // Moving sliding barriers + warning tracks
  for (const barrier of state.entities.movingBarriers || []) {
    drawMovingBarrier(ctx, barrier, state.ambientTime);
  }

  // Collectible objectives (keycards / intel)
  for (const obj of state.entities.objectives || []) {
    drawObjective(ctx, obj, state.ambientTime);
  }

  // Render player operative
  if (state.entities.player) {
    drawPlayer(ctx, state.entities.player, state.ambientTime);
  }

  // Render animated security guards on top
  for (const guard of state.entities.guards) {
    drawGuard(ctx, guard, state.ambientTime);
  }

  // Detection lock beam when a guard spots the player
  if (state.entities.player) {
    for (const guard of state.entities.guards) {
      drawDetectionBeam(ctx, guard, state.entities.player);
    }
  }

  // Rising floating feedback texts (+100 PTS, DOOR UNLOCKED)
  if (state.floatingTexts && state.floatingTexts.length > 0) {
    drawFloatingTexts(ctx, state.floatingTexts);
  }

  // Emerald completion glow vignette on mission clear
  if (state.mode === GAME_STATE.COMPLETED) {
    const clearVignette = ctx.createRadialGradient(
      centerX,
      centerY,
      Math.min(arenaW, arenaH) * 0.25,
      centerX,
      centerY,
      Math.max(arenaW, arenaH) * 0.65
    );
    clearVignette.addColorStop(0, 'rgba(52, 211, 153, 0)');
    clearVignette.addColorStop(1, 'rgba(52, 211, 153, 0.24)');
    ctx.fillStyle = clearVignette;
    ctx.fillRect(arenaX, arenaY, arenaW, arenaH);
  }

  // Red edge alert vignette as detection rises or player is spotted
  if (state.detectionLevel > 0.04 || state.alertFlash > 0.02) {
    const intensity = Math.max(state.detectionLevel * 0.42, state.alertFlash * 0.55);
    const alertVignette = ctx.createRadialGradient(
      centerX,
      centerY,
      Math.min(arenaW, arenaH) * 0.28,
      centerX,
      centerY,
      Math.max(arenaW, arenaH) * 0.62
    );
    alertVignette.addColorStop(0, 'rgba(244, 63, 94, 0)');
    alertVignette.addColorStop(1, `rgba(244, 63, 94, ${intensity})`);
    ctx.fillStyle = alertVignette;
    ctx.fillRect(arenaX, arenaY, arenaW, arenaH);
  }

  // Arena border and corner brackets
  ctx.strokeStyle = PALETTE.arenaBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(arenaX, arenaY, arenaW, arenaH);
  drawCornerBrackets(ctx, arenaX, arenaY, arenaW, arenaH, 20);

  // Subtle player position/stance readout inside top-right of arena
  if (state.entities.player) {
    const p = state.entities.player;
    ctx.save();
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
    const stance = p.isCrouching ? 'SNEAK' : p.isMoving ? 'MOVE' : 'HOLD';
    ctx.fillText(
      `POS ${Math.round(p.x)},${Math.round(p.y)}  •  ${stance}`,
      arenaX + arenaW - 14,
      arenaY + 20
    );
    ctx.restore();
  }

  // Pointer crosshair inside canvas
  if (state.pointer.inside) {
    drawPointerCrosshair(ctx, state.pointer.x, state.pointer.y);
  }
}

function drawFloatingTexts(ctx, items) {
  ctx.save();
  ctx.font = '800 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  for (const item of items) {
    const alpha = Math.max(0, Math.min(1, item.life / item.maxLife));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#03060c';
    ctx.fillText(item.text, item.x + 1, item.y + 1);
    ctx.fillStyle = item.color || '#fde047';
    ctx.fillText(item.text, item.x, item.y);
  }
  ctx.restore();
}

function drawFloorHints(ctx, hints) {
  ctx.save();
  ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  for (const hint of hints) {
    const metrics = ctx.measureText(hint.text);
    const padX = 8;
    const boxW = metrics.width + padX * 2;
    ctx.fillStyle = 'rgba(7, 13, 24, 0.72)';
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(hint.x - boxW / 2, hint.y - 11, boxW, 20, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(167, 243, 208, 0.85)';
    ctx.fillText(hint.text, hint.x, hint.y + 3);
  }
  ctx.restore();
}

function drawSpawnMarker(ctx, x, y, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(x, y, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.55;
  ctx.fillText('ENTRY', x, y + 36);
  ctx.restore();
}

function drawObstacles(ctx, obstacles) {
  ctx.save();
  for (const obs of obstacles) {
    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(obs.x + 5, obs.y + 6, obs.w, obs.h);

    // Metallic dark slate body
    const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.h);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

    // Inner inset frame
    if (obs.w > 24 && obs.h > 24) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(obs.x + 5, obs.y + 5, obs.w - 10, obs.h - 10);
    }

    // Top highlight bevel
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.fillRect(obs.x, obs.y, obs.w, 3);

    // Crisp outer border
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

    // Optional label on larger structures
    if (obs.label && obs.w >= 56 && obs.h >= 40) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(obs.label, obs.x + obs.w / 2, obs.y + obs.h / 2);
      ctx.textBaseline = 'alphabetic';
    }
  }
  ctx.restore();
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
