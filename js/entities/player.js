/**
 * Player operative entity factory and top-down tactical renderer.
 */

export function createPlayer(x, y) {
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
  };
}

/**
 * Draws the player operative with clear silhouette, directional visor,
 * subtle stride animation, and crouch feedback ring.
 */
export function drawPlayer(ctx, player, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
  const auraRadius = player.isCrouching ? player.radius + 7 : player.radius + 11 + pulse * 3;
  const bodyColor = player.isCrouching ? '#0f2933' : '#102a38';
  const accentColor = player.isCrouching ? '#2dd4bf' : '#34d399';
  const bob = player.isMoving ? Math.sin(player.stride) * 1.4 : 0;

  ctx.save();
  ctx.translate(player.x, player.y);

  // Soft ambient stealth light pool around player
  const lightGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, 62);
  lightGrad.addColorStop(0, player.isCrouching ? 'rgba(45, 212, 191, 0.14)' : 'rgba(52, 211, 153, 0.16)');
  lightGrad.addColorStop(1, 'rgba(52, 211, 153, 0)');
  ctx.fillStyle = lightGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();

  // Subtle footstep ripple when walking fast
  if (player.isMoving && !player.isCrouching) {
    const ripplePhase = (time * 3.2) % 1;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + ripplePhase * 18, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(52, 211, 153, ${(1 - ripplePhase) * 0.24})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Ground shadow
  ctx.beginPath();
  ctx.arc(0, 3, player.radius + 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fill();

  // Subtle tactical aura / noise ring (tighter when crouching)
  ctx.beginPath();
  ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
  ctx.strokeStyle = player.isCrouching
    ? 'rgba(45, 212, 191, 0.35)'
    : `rgba(52, 211, 153, ${0.22 + pulse * 0.14})`;
  ctx.lineWidth = player.isCrouching ? 1.5 : 1;
  if (player.isCrouching) {
    ctx.setLineDash([4, 4]);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Rotate to facing angle
  ctx.rotate(player.angle);

  // Subtle forward directional chevron
  ctx.beginPath();
  ctx.moveTo(player.radius + 9, 0);
  ctx.lineTo(player.radius + 3, -4.5);
  ctx.lineTo(player.radius + 3, 4.5);
  ctx.closePath();
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Shoulders / armored torso
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-1, bob * 0.4, player.radius - 2, player.radius + 1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Utility backpack detail
  ctx.fillStyle = '#091522';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(-13, -7, 7, 14, 2.5);
  ctx.fill();
  ctx.stroke();

  // Tactical helmet / head
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(2, 0, 7.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing visor strip facing forward
  ctx.fillStyle = accentColor;
  ctx.shadowColor = accentColor;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.roundRect(5.5, -5.2, 4.5, 10.4, 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Subtle highlight on visor
  ctx.fillStyle = '#ecfeff';
  ctx.fillRect(6.5, -3.5, 1.5, 3);

  ctx.restore();
}
