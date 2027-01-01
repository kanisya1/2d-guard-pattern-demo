import { GAME_CONFIG } from '../core/config.js';

/**
 * Manages the 2D Canvas context, DPR scaling, and crisp logical coordinate mapping.
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D rendering context.');
  }

  const width = GAME_CONFIG.logicalWidth;
  const height = GAME_CONFIG.logicalHeight;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function clear(fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fillRect(0, 0, width, height);
  }

  resize();

  return {
    ctx,
    width,
    height,
    resize,
    clear,
  };
}
