/**
 * Player stealth agent entity rendered as a top-down realistic human character
 * with animated legs, swinging arms, natural skin/hair, and fitted stealth jacket.
 */

export function createPlayer(x, y, outfit = null) {
  return {
    x,
    y,
    radius: 14,
    angle: 0,
    speed: 255,
    crouchSpeed: 135,
    accel: 18,
    vx: 0,
    vy: 0,
    isMoving: false,
    isCrouching: false,
    stride: 0,
    invulnTimer: 0,
    boostTimer: 0,
    outfit: outfit || {
      jacket: '#0f3d3e',
      sleeve: '#134e4a',
      trim: '#34d399',
      pack: '#0f172a',
      hair: '#1c1917',
    },
  };
}

/**
 * Draws the human stealth operative facing `player.angle` with smooth
 * walking stride, arm swing, equipped outfit colors, shield bubble, and boost glow.
 */
export function drawPlayer(ctx, player, time, hasShield = false) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
  const outfit = player.outfit || {
    jacket: '#0f3d3e',
    sleeve: '#134e4a',
    trim: '#34d399',
    pack: '#0f172a',
    hair: '#1c1917',
  };
  const auraRadius = player.isCrouching ? player.radius + 7 : player.radius + 11 + pulse * 2.5;
  const accentColor = player.boostTimer > 0 ? '#f59e0b' : player.isCrouching ? '#2dd4bf' : outfit.trim;
  const step = player.isMoving ? Math.sin(player.stride) : 0;
  const legSwing = step * (player.isCrouching ? 4.2 : 6.2);
  const armSwing = -step * (player.isCrouching ? 2.6 : 4.2);
  const breathe = Math.sin(time * 2.6) * 0.4;
  const scale = player.isCrouching ? 0.92 : 1;

  // Brief blink during post-hit invulnerability
  if (player.invulnTimer > 0 && Math.floor(time * 12) % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.45;
  } else {
    ctx.save();
  }
  ctx.translate(player.x, player.y);

  // Soft ambient stealth light pool around operative
  const lightGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, 62);
  lightGrad.addColorStop(0, player.isCrouching ? 'rgba(45, 212, 191, 0.14)' : 'rgba(52, 211, 153, 0.16)');
  lightGrad.addColorStop(1, 'rgba(52, 211, 153, 0)');
  ctx.fillStyle = lightGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();

  // Subtle footstep ripple when walking briskly
  if (player.isMoving && !player.isCrouching) {
    const ripplePhase = (time * 3.2) % 1;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + ripplePhase * 18, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(52, 211, 153, ${(1 - ripplePhase) * 0.24})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Ground contact shadow
  ctx.beginPath();
  ctx.ellipse(0, 4, 14, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fill();

  // Subtle tactical ring under feet for high readability on dark floor
  ctx.beginPath();
  ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
  ctx.strokeStyle = player.isCrouching
    ? 'rgba(45, 212, 191, 0.45)'
    : `rgba(52, 211, 153, ${0.24 + pulse * 0.12})`;
  ctx.lineWidth = player.isCrouching ? 1.5 : 1.1;
  if (player.isCrouching) ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Active protection shield energy bubble
  if (hasShield) {
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 9 + pulse * 1.8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
    ctx.fill();
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.65 + pulse * 0.25})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Rotate to face movement direction
  ctx.rotate(player.angle);
  ctx.scale(scale, scale);

  // Subtle directional arrow tip ahead of character
  ctx.beginPath();
  ctx.moveTo(player.radius + 9, 0);
  ctx.lineTo(player.radius + 4, -3.8);
  ctx.lineTo(player.radius + 4, 3.8);
  ctx.closePath();
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.72;
  ctx.fill();
  ctx.globalAlpha = 1;

  // --- LEGS & BOOTS (alternating human stride) ---
  ctx.fillStyle = '#1e293b';
  // Left boot
  ctx.beginPath();
  ctx.roundRect(legSwing - 5, -9, 9.5, 5.2, 2.5);
  ctx.fill();
  // Right boot
  ctx.beginPath();
  ctx.roundRect(-legSwing - 5, 3.8, 9.5, 5.2, 2.5);
  ctx.fill();

  // --- ARMS & HANDS ---
  // Left arm sleeve
  ctx.fillStyle = outfit.sleeve;
  ctx.beginPath();
  ctx.ellipse(3 + armSwing * 0.8, -11.8, 5.8, 3.4, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Left hand (natural warm skin tone + dark cuff)
  ctx.fillStyle = '#eab68a';
  ctx.beginPath();
  ctx.arc(8 + armSwing * 0.8, -10.8, 2.7, 0, Math.PI * 2);
  ctx.fill();

  // Right arm sleeve
  ctx.fillStyle = outfit.sleeve;
  ctx.beginPath();
  ctx.ellipse(3 - armSwing * 0.8, 11.8, 5.8, 3.4, -0.25, 0, Math.PI * 2);
  ctx.fill();
  // Right hand
  ctx.fillStyle = '#eab68a';
  ctx.beginPath();
  ctx.arc(8 - armSwing * 0.8, 10.8, 2.7, 0, Math.PI * 2);
  ctx.fill();

  // --- TORSO / JACKET ---
  ctx.fillStyle = outfit.jacket;
  ctx.strokeStyle = outfit.trim;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(-1, 0, 9.2 + breathe * 0.4, 12.6 + breathe * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Jacket collar / shoulders seam highlight
  ctx.strokeStyle = 'rgba(209, 250, 229, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(2.2, 0, 7.2, -1.2, 1.2);
  ctx.stroke();

  // Compact tactical backpack / gear pouch on back
  ctx.fillStyle = outfit.pack;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-11.5, -5.8, 6.2, 11.6, 2.2);
  ctx.fill();
  ctx.stroke();

  // --- HUMAN HEAD (thief: skin, ears, black domino eye mask, knit beanie) ---
  // Ears
  ctx.fillStyle = '#dfb086';
  ctx.beginPath();
  ctx.arc(1.5, -6.9, 1.8, 0, Math.PI * 2);
  ctx.arc(1.5, 6.9, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Face / skin base
  ctx.fillStyle = '#f1c29b';
  ctx.strokeStyle = '#c58f65';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(2.6, 0, 6.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Classic black thief domino eye mask across eyes
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.roundRect(4.8, -5.6, 3.8, 11.2, 2);
  ctx.fill();

  // Eyes gleaming subtly through mask
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(7.1, -2.4, 1.0, 0, Math.PI * 2);
  ctx.arc(7.1, 2.4, 1.0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle nose peeking forward
  ctx.fillStyle = '#e2ae84';
  ctx.beginPath();
  ctx.ellipse(9.1, 0, 1.5, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark knit burglar beanie cap
  ctx.fillStyle = outfit.hair || '#18181b';
  ctx.beginPath();
  ctx.arc(1.2, 0, 7.2, Math.PI * 0.42, Math.PI * 1.58);
  ctx.quadraticCurveTo(5.6, -3.5, 5.8, 0);
  ctx.quadraticCurveTo(5.6, 3.5, 1.2 + Math.cos(Math.PI * 0.42) * 7.2, Math.sin(Math.PI * 0.42) * 7.2);
  ctx.closePath();
  ctx.fill();

  // Beanie knit fold rim
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(1.6, 0, 6.2, Math.PI * 0.62, Math.PI * 1.38);
  ctx.stroke();

  ctx.restore();
}
