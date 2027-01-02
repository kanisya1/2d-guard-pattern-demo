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

  // Rich organic woodland loam & mossy grass base
  const baseGrad = octx.createRadialGradient(w * 0.48, h * 0.42, 40, w * 0.5, h * 0.5, w * 0.72);
  baseGrad.addColorStop(0, '#203b28');
  baseGrad.addColorStop(0.55, '#162b1d');
  baseGrad.addColorStop(1, '#0b1810');
  octx.fillStyle = baseGrad;
  octx.fillRect(0, 0, w, h);

  let seed = 2027;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Broad irregular moss & damp earth color variation
  for (let i = 0; i < 95; i += 1) {
    const px = rand() * w;
    const py = rand() * h;
    const pr = 22 + rand() * 56;
    const patch = octx.createRadialGradient(px, py, 2, px, py, pr);
    const tone = rand();
    if (tone < 0.45) {
      patch.addColorStop(0, 'rgba(34, 78, 48, 0.28)');
    } else if (tone < 0.75) {
      patch.addColorStop(0, 'rgba(10, 26, 16, 0.34)');
    } else {
      patch.addColorStop(0, 'rgba(66, 50, 34, 0.16)');
    }
    patch.addColorStop(1, 'rgba(0, 0, 0, 0)');
    octx.fillStyle = patch;
    octx.beginPath();
    octx.arc(px, py, pr, 0, Math.PI * 2);
    octx.fill();
  }

  // Winding worn forest dirt path with soft soil edge
  octx.save();
  octx.lineCap = 'round';
  octx.strokeStyle = 'rgba(38, 26, 16, 0.36)';
  octx.lineWidth = 78;
  octx.beginPath();
  octx.moveTo(0, h * 0.52);
  octx.bezierCurveTo(w * 0.28, h * 0.4, w * 0.62, h * 0.64, w, h * 0.48);
  octx.stroke();

  octx.strokeStyle = 'rgba(94, 71, 47, 0.28)';
  octx.lineWidth = 52;
  octx.stroke();

  octx.strokeStyle = 'rgba(122, 95, 66, 0.14)';
  octx.lineWidth = 26;
  octx.stroke();
  octx.restore();

  // Subtle dappled moonlight pools filtering through canopy
  for (let i = 0; i < 14; i += 1) {
    const mx = 70 + rand() * (w - 140);
    const my = 50 + rand() * (h - 100);
    const mr = 45 + rand() * 85;
    const dapple = octx.createRadialGradient(mx, my, 4, mx, my, mr);
    dapple.addColorStop(0, 'rgba(187, 247, 208, 0.08)');
    dapple.addColorStop(1, 'rgba(187, 247, 208, 0)');
    octx.fillStyle = dapple;
    octx.beginPath();
    octx.arc(mx, my, mr, 0, Math.PI * 2);
    octx.fill();
  }

  // Twigs
  octx.strokeStyle = 'rgba(66, 46, 30, 0.42)';
  octx.lineWidth = 1.4;
  for (let i = 0; i < 28; i += 1) {
    const tx = rand() * w;
    const ty = rand() * h;
    const ta = rand() * Math.PI * 2;
    const tl = 8 + rand() * 14;
    octx.beginPath();
    octx.moveTo(tx, ty);
    octx.lineTo(tx + Math.cos(ta) * tl, ty + Math.sin(ta) * tl);
    octx.stroke();
  }

  // Realistic fern rosettes
  for (let i = 0; i < 34; i += 1) {
    const fx = rand() * w;
    const fy = rand() * h;
    const fronds = 5 + Math.floor(rand() * 3);
    octx.save();
    octx.translate(fx, fy);
    for (let f = 0; f < fronds; f += 1) {
      const a = (f / fronds) * Math.PI * 2 + rand() * 0.4;
      const len = 7 + rand() * 7;
      octx.save();
      octx.rotate(a);
      octx.fillStyle = f % 2 === 0 ? 'rgba(42, 108, 64, 0.36)' : 'rgba(62, 134, 78, 0.28)';
      octx.beginPath();
      octx.ellipse(len * 0.55, 0, len * 0.55, 2.1, 0, 0, Math.PI * 2);
      octx.fill();
      octx.restore();
    }
    octx.restore();
  }

  // Fine multi-blade grass tufts
  octx.lineWidth = 1.15;
  for (let i = 0; i < 220; i += 1) {
    const gx = rand() * w;
    const gy = rand() * h;
    octx.strokeStyle = rand() > 0.45 ? 'rgba(74, 222, 128, 0.14)' : 'rgba(134, 239, 172, 0.09)';
    octx.beginPath();
    octx.moveTo(gx, gy);
    octx.lineTo(gx - 2.5, gy - 5.5);
    octx.moveTo(gx, gy);
    octx.lineTo(gx + 0.8, gy - 6.5);
    octx.moveTo(gx, gy);
    octx.lineTo(gx + 3.2, gy - 4.8);
    octx.stroke();
  }

  // Fallen autumn oak leaves, river pebbles & rare wildflowers
  for (let i = 0; i < 90; i += 1) {
    const lx = rand() * w;
    const ly = rand() * h;
    const r = rand();
    if (r < 0.48) {
      octx.fillStyle = rand() > 0.5 ? 'rgba(166, 102, 48, 0.34)' : 'rgba(202, 138, 52, 0.26)';
      octx.beginPath();
      octx.ellipse(lx, ly, 3.6, 1.8, rand() * Math.PI, 0, Math.PI * 2);
      octx.fill();
    } else if (r < 0.86) {
      octx.fillStyle = 'rgba(120, 130, 124, 0.22)';
      octx.beginPath();
      octx.ellipse(lx, ly, 2.2 + rand() * 2.2, 1.6 + rand() * 1.4, rand() * Math.PI, 0, Math.PI * 2);
      octx.fill();
    } else {
      octx.fillStyle = 'rgba(236, 253, 245, 0.32)';
      octx.beginPath();
      octx.arc(lx, ly, 1.5, 0, Math.PI * 2);
      octx.fill();
    }
  }

  // Ultra-subtle woodland edge shadow vignette
  const edge = octx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
  edge.addColorStop(0, 'rgba(0, 0, 0, 0)');
  edge.addColorStop(1, 'rgba(3, 10, 6, 0.52)');
  octx.fillStyle = edge;
  octx.fillRect(0, 0, w, h);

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

  // Deep atmospheric twilight forest sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, '#05100e');
  skyGrad.addColorStop(0.35, '#0b221a');
  skyGrad.addColorStop(0.68, '#133524');
  skyGrad.addColorStop(1, '#08170f');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Glowing full moon + atmospheric halo
  const moonX = width * 0.78;
  const moonY = height * 0.21;
  const moonHalo = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 340);
  moonHalo.addColorStop(0, 'rgba(236, 253, 245, 0.36)');
  moonHalo.addColorStop(0.24, 'rgba(167, 243, 208, 0.15)');
  moonHalo.addColorStop(0.55, 'rgba(16, 48, 34, 0.08)');
  moonHalo.addColorStop(1, 'rgba(10, 26, 18, 0)');
  ctx.fillStyle = moonHalo;
  ctx.fillRect(0, 0, width, height);

  ctx.beginPath();
  ctx.arc(moonX, moonY, 42, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(240, 253, 244, 0.92)';
  ctx.fill();

  // Subtle volumetric moonlight god-rays slanting through upper canopy
  ctx.save();
  for (let i = 0; i < 4; i += 1) {
    const rx = moonX - 180 - i * 165;
    const sway = Math.sin(t * 0.2 + i) * 14;
    const rayGrad = ctx.createLinearGradient(rx, 0, rx - 140, height * 0.85);
    rayGrad.addColorStop(0, 'rgba(220, 252, 231, 0.075)');
    rayGrad.addColorStop(0.5, 'rgba(134, 239, 172, 0.03)');
    rayGrad.addColorStop(1, 'rgba(134, 239, 172, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(rx + sway, 0);
    ctx.lineTo(rx + 68 + sway, 0);
    ctx.lineTo(rx - 145 + sway, height * 0.92);
    ctx.lineTo(rx - 250 + sway, height * 0.92);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Soft twinkling stars above treeline
  for (let i = 0; i < 32; i += 1) {
    const sx = (i * 97) % width;
    const sy = 16 + ((i * 53) % 180);
    const twinkle = 0.22 + 0.45 * Math.sin(t * 1.4 + i * 2.1);
    ctx.fillStyle = `rgba(236, 253, 245, ${twinkle})`;
    ctx.fillRect(sx, sy, i % 4 === 0 ? 2.4 : 1.6, i % 4 === 0 ? 2.4 : 1.6);
  }

  // Far misty mountain ridge
  ctx.fillStyle = '#0b2117';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.65);
  for (let x = 0; x <= width; x += 42) {
    const ridgeY = height * 0.48 + Math.sin(x * 0.007) * 38 + Math.cos(x * 0.019) * 16;
    ctx.lineTo(x, ridgeY);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Distant pine ridge (soft misty green)
  drawPineRow(ctx, width, height * 0.64, 20, '#0f2c1f', 0.95, 0.14, t, 'rgba(134, 239, 172, 0.08)');

  // Back fog bank weaving between pine layers
  const fog1 = Math.sin(t * 0.18) * 42;
  const fogGrad1 = ctx.createLinearGradient(0, height * 0.5, 0, height * 0.76);
  fogGrad1.addColorStop(0, 'rgba(167, 243, 208, 0)');
  fogGrad1.addColorStop(0.5, 'rgba(187, 247, 208, 0.11)');
  fogGrad1.addColorStop(1, 'rgba(167, 243, 208, 0)');
  ctx.fillStyle = fogGrad1;
  ctx.fillRect(fog1 - 60, height * 0.5, width + 120, height * 0.26);

  // Mid pine grove
  drawPineRow(ctx, width, height * 0.77, 13, '#0a2016', 1.32, 0.28, t, 'rgba(134, 239, 172, 0.1)');

  // Forest ground clearing with subtle warm distant lantern glow
  const floorGrad = ctx.createLinearGradient(0, height * 0.68, 0, height);
  floorGrad.addColorStop(0, '#0f261a');
  floorGrad.addColorStop(1, '#05100a');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, height * 0.68, width, height * 0.32);

  // Warm flickering lantern/campfire glow deep in the woods
  const flick = 0.85 + 0.15 * Math.sin(t * 7.5);
  const campGlow = ctx.createRadialGradient(width * 0.52, height * 0.74, 4, width * 0.52, height * 0.74, 150 * flick);
  campGlow.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
  campGlow.addColorStop(0.5, 'rgba(217, 119, 6, 0.1)');
  campGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = campGlow;
  ctx.fillRect(width * 0.34, height * 0.56, width * 0.36, height * 0.36);

  // Sweeping ranger flashlight beams through the pines
  drawSecurityCone(
    ctx,
    130,
    height * 0.72,
    460,
    0.32,
    -0.25 + Math.sin(t * 0.48) * 0.26,
    'rgba(253, 224, 71, 0.14)',
    'rgba(253, 224, 71, 0.3)'
  );
  drawSecurityCone(
    ctx,
    width - 130,
    height * 0.74,
    460,
    0.3,
    Math.PI + 0.22 + Math.sin(t * 0.42 + 1.4) * 0.24,
    'rgba(245, 158, 11, 0.12)',
    'rgba(245, 158, 11, 0.26)'
  );

  // Foreground low drifting mist
  const fog2 = Math.cos(t * 0.24) * 48;
  const fogGrad2 = ctx.createLinearGradient(0, height * 0.74, 0, height);
  fogGrad2.addColorStop(0, 'rgba(209, 250, 229, 0)');
  fogGrad2.addColorStop(0.55, 'rgba(187, 247, 208, 0.08)');
  fogGrad2.addColorStop(1, 'rgba(209, 250, 229, 0.02)');
  ctx.fillStyle = fogGrad2;
  ctx.fillRect(fog2 - 60, height * 0.74, width + 120, height * 0.26);

  // Realistic jagged tall pine silhouettes framing left & right edges
  drawPineTree(ctx, 50, height * 0.96, 330, 140, '#05120c', Math.sin(t * 0.45) * 3.5, 'rgba(134, 239, 172, 0.1)');
  drawPineTree(ctx, 165, height * 0.99, 240, 108, '#081b12', Math.sin(t * 0.38 + 1) * 2.5, 'rgba(134, 239, 172, 0.09)');
  drawPineTree(ctx, width - 58, height * 0.96, 340, 146, '#05120c', Math.sin(t * 0.42 + 2) * 3.5, 'rgba(220, 252, 231, 0.14)');
  drawPineTree(ctx, width - 178, height * 0.99, 250, 112, '#081b12', Math.sin(t * 0.35 + 3) * 2.5, 'rgba(220, 252, 231, 0.1)');

  // Drifting golden-lime fireflies across the woods
  drawParticles(ctx, state.particles);

  // Subtle corner frame brackets in soft leaf green
  drawCornerBrackets(ctx, 28, 28, width - 56, height - 56, 22);
}

function drawPineRow(ctx, width, baseY, count, color, scale, swayAmp, time, rimColor) {
  const spacing = width / (count - 1);
  for (let i = 0; i < count; i += 1) {
    const tx = i * spacing + Math.sin(i * 4.3) * 20;
    const th = (125 + ((i * 37) % 80)) * scale;
    const tw = (52 + ((i * 19) % 26)) * scale;
    const sway = Math.sin(time * 0.65 + i * 1.3) * swayAmp * 8;
    drawPineTree(ctx, tx, baseY + 14, th, tw, color, sway, rimColor);
  }
}

/**
 * Draws a realistic conifer with tapered trunk and 5 jagged layered needle boughs.
 */
function drawPineTree(ctx, x, baseY, height, width, color, sway = 0, rimColor = null) {
  ctx.save();
  ctx.fillStyle = color;

  // Slightly tapered bark trunk
  const trunkW = Math.max(8, width * 0.12);
  ctx.fillRect(x - trunkW / 2, baseY - height * 0.24, trunkW, height * 0.26);

  // 5 layered jagged bough tiers for natural pine silhouette
  const tiers = 5;
  for (let i = 0; i < tiers; i += 1) {
    const progress = i / tiers;
    const tierBottom = baseY - height * (0.16 + progress * 0.58);
    const tierTop = tierBottom - height * (0.28 - progress * 0.03);
    const halfW = (width * 0.52) * (1 - progress * 0.68);
    const lean = sway * (0.25 + progress * 0.75);
    const droop = 7 + (tiers - i) * 1.8;

    ctx.beginPath();
    ctx.moveTo(x + lean, tierTop);
    ctx.lineTo(x + halfW * 0.65 + lean * 0.5, tierBottom - droop * 0.8);
    ctx.lineTo(x + halfW + lean * 0.25, tierBottom);
    ctx.lineTo(x + halfW * 0.45, tierBottom - droop * 0.35);
    ctx.lineTo(x, tierBottom + droop * 0.2);
    ctx.lineTo(x - halfW * 0.45, tierBottom - droop * 0.35);
    ctx.lineTo(x - halfW + lean * 0.25, tierBottom);
    ctx.lineTo(x - halfW * 0.65 + lean * 0.5, tierBottom - droop * 0.8);
    ctx.closePath();
    ctx.fill();

    // Subtle moonlight rim highlight along right edge facing the moon
    if (rimColor) {
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(x + lean, tierTop);
      ctx.lineTo(x + halfW + lean * 0.25, tierBottom);
      ctx.stroke();
    }
  }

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

  // Render player operative with equipped dress & active shield bubble
  if (state.entities.player) {
    drawPlayer(ctx, state.entities.player, state.ambientTime, state.shieldActive);
  }

  // Active smoke bomb concealment clouds
  for (const cloud of state.smokeClouds || []) {
    const fade = Math.max(0, Math.min(1, cloud.life / 1.2));
    const grad = ctx.createRadialGradient(cloud.x, cloud.y, 12, cloud.x, cloud.y, cloud.radius);
    grad.addColorStop(0, `rgba(209, 250, 229, ${0.58 * fade})`);
    grad.addColorStop(0.55, `rgba(148, 163, 184, ${0.42 * fade})`);
    grad.addColorStop(1, 'rgba(15, 23, 20, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cloud.x, cloud.y, cloud.radius, 0, Math.PI * 2);
    ctx.fill();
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
    const label = (obs.label || '').toUpperCase();
    const isWood = label === 'SERVER' || label === 'CONSOLE' || label === 'RELAY' || label === 'CORE' || label === 'LOCKER';
    const isTreeCover = label === 'COVER' || label === 'CONTAINMENT' || label === 'POWER' || label === 'VAULT A' || label === 'VAULT B';

    // Soft woodland drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.fillRect(obs.x + 6, obs.y + 7, obs.w, obs.h);

    if (isWood) {
      // Timber ranger outpost / wooden crates
      const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.h);
      grad.addColorStop(0, '#5c3d2e');
      grad.addColorStop(1, '#3b261c');
      ctx.fillStyle = grad;
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

      // Horizontal timber plank seams
      ctx.strokeStyle = 'rgba(20, 12, 8, 0.45)';
      ctx.lineWidth = 1.2;
      for (let py = obs.y + 18; py < obs.y + obs.h - 4; py += 18) {
        ctx.beginPath();
        ctx.moveTo(obs.x, py);
        ctx.lineTo(obs.x + obs.w, py);
        ctx.stroke();
      }

      // Mossy corner accent + crisp outline
      ctx.fillStyle = 'rgba(74, 222, 128, 0.16)';
      ctx.fillRect(obs.x, obs.y, obs.w, 4);
      ctx.strokeStyle = '#9a6b49';
      ctx.lineWidth = 1.75;
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
    } else if (isTreeCover) {
      // Dense layered pine/bush canopy hedge matching exact hitbox
      ctx.fillStyle = '#143321';
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

      const step = 36;
      for (let ty = obs.y + 18; ty <= obs.y + obs.h - 10; ty += step) {
        for (let tx = obs.x + 18; tx <= obs.x + obs.w - 10; tx += step) {
          ctx.fillStyle = '#1b472d';
          ctx.beginPath();
          ctx.arc(tx, ty, 20, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#26613d';
          ctx.beginPath();
          ctx.arc(tx - 3, ty - 3, 13, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(134, 239, 172, 0.18)';
          ctx.beginPath();
          ctx.arc(tx - 6, ty - 6, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.strokeStyle = 'rgba(110, 231, 183, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
    } else {
      // Mossy forest stone wall / ancient boulder barrier
      const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.h);
      grad.addColorStop(0, '#475551');
      grad.addColorStop(1, '#26302d');
      ctx.fillStyle = grad;
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

      // Stone block mortar seams
      ctx.strokeStyle = 'rgba(15, 23, 20, 0.45)';
      ctx.lineWidth = 1;
      for (let px = obs.x + 36; px < obs.x + obs.w - 6; px += 36) {
        ctx.beginPath();
        ctx.moveTo(px, obs.y);
        ctx.lineTo(px, obs.y + obs.h);
        ctx.stroke();
      }

      // Mossy green top edge
      ctx.fillStyle = 'rgba(74, 222, 128, 0.24)';
      ctx.fillRect(obs.x, obs.y, obs.w, 5);

      ctx.strokeStyle = 'rgba(134, 239, 172, 0.36)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
    }

    // Subtle engraved woodland tag for readability
    if (obs.label && obs.w >= 56 && obs.h >= 40) {
      ctx.fillStyle = 'rgba(220, 252, 231, 0.45)';
      ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isTreeCover ? 'THICKET' : isWood ? 'CABIN' : 'STONE', obs.x + obs.w / 2, obs.y + obs.h / 2);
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
    // Glowing golden-lime forest fireflies
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 2.2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(253, 224, 71, ${p.alpha * 0.28})`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(217, 249, 157, ${Math.min(0.9, p.alpha * 1.45)})`;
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
