import { GAME_CONFIG } from './config.js';

/**
 * Delta-timed requestAnimationFrame game loop with clamped dt.
 */
export function createGameLoop({ onUpdate, onRender }) {
  let rafId = null;
  let lastTimestamp = 0;
  let isActive = false;

  function tick(timestamp) {
    if (!isActive) return;

    if (lastTimestamp === 0) {
      lastTimestamp = timestamp;
    }

    const rawDt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;

    const dt = Math.min(Math.max(rawDt, 0), GAME_CONFIG.maxDeltaSeconds);

    onUpdate(dt, timestamp);
    onRender();

    rafId = window.requestAnimationFrame(tick);
  }

  function start() {
    if (isActive) return;
    isActive = true;
    lastTimestamp = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function stop() {
    isActive = false;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  return {
    start,
    stop,
  };
}
