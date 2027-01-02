import { ARENA_BOUNDS } from '../core/levels.js';
import { getSolidColliders, resolveEntityCollisions } from './collision.js';

/**
 * Smoothly rotates angle `current` toward `target` using the shortest arc.
 */
function lerpAngle(current, target, factor) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
}

/**
 * Updates player movement from WASD / Arrow keys with smooth acceleration,
 * crouch speed modifier (Shift), obstacle collision, and boundary clamping.
 */
export function updatePlayerMovement(state, input, dt) {
  const player = state.entities.player;
  if (!player) return;

  let moveX = 0;
  let moveY = 0;

  if (input.isDown('KeyW') || input.isDown('ArrowUp')) moveY -= 1;
  if (input.isDown('KeyS') || input.isDown('ArrowDown')) moveY += 1;
  if (input.isDown('KeyA') || input.isDown('ArrowLeft')) moveX -= 1;
  if (input.isDown('KeyD') || input.isDown('ArrowRight')) moveX += 1;

  // Normalize diagonal input so movement speed is uniform in all directions
  const length = Math.hypot(moveX, moveY);
  if (length > 0) {
    moveX /= length;
    moveY /= length;
  }

  player.isCrouching = input.isDown('ShiftLeft') || input.isDown('ShiftRight');
  const boostMultiplier = player.boostTimer > 0 ? 1.48 : 1;
  const maxSpeed = (player.isCrouching ? player.crouchSpeed : player.speed) * boostMultiplier;

  const targetVx = moveX * maxSpeed;
  const targetVy = moveY * maxSpeed;

  // Exponential smoothing for responsive, frame-rate independent feel
  const blend = 1 - Math.exp(-player.accel * dt);
  player.vx += (targetVx - player.vx) * blend;
  player.vy += (targetVy - player.vy) * blend;

  // Snap tiny residual velocity to zero
  if (Math.abs(player.vx) < 0.8 && targetVx === 0) player.vx = 0;
  if (Math.abs(player.vy) < 0.8 && targetVy === 0) player.vy = 0;

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Resolve wall/obstacle/closed-door collisions and keep within arena bounds
  resolveEntityCollisions(player, getSolidColliders(state), ARENA_BOUNDS);

  const speedNow = Math.hypot(player.vx, player.vy);
  player.isMoving = speedNow > 8;

  if (player.isMoving) {
    const targetAngle = Math.atan2(player.vy, player.vx);
    const turnBlend = 1 - Math.exp(-16 * dt);
    player.angle = lerpAngle(player.angle, targetAngle, turnBlend);
    player.stride += dt * (player.isCrouching ? 7 : 12);
  }
}
