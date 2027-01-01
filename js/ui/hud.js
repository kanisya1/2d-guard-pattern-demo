import { GAME_CONFIG, GAME_STATE } from '../core/config.js';

/**
 * Coordinates the minimal HTML HUD and start/pause overlay.
 */
export function createHudController({ onStartToggle, onReset }) {
  const overlayEl = document.getElementById('overlay');
  const statusEl = document.getElementById('hud-status');
  const fpsEl = document.getElementById('hud-fps');
  const resolutionEl = document.getElementById('hud-resolution');
  const startBtn = document.getElementById('btn-start');
  const resetBtn = document.getElementById('btn-reset');

  if (resolutionEl) {
    resolutionEl.textContent = `${GAME_CONFIG.logicalWidth} × ${GAME_CONFIG.logicalHeight}`;
  }

  if (startBtn) {
    startBtn.addEventListener('click', () => {
      if (typeof onStartToggle === 'function') onStartToggle();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (typeof onReset === 'function') onReset();
    });
  }

  function sync(state) {
    if (statusEl) {
      statusEl.textContent = state.mode;
      statusEl.dataset.state = state.mode;
    }

    if (fpsEl) {
      fpsEl.textContent = `${state.fps} FPS`;
    }

    if (overlayEl) {
      const shouldHide = state.mode === GAME_STATE.RUNNING;
      overlayEl.classList.toggle('is-hidden', shouldHide);
    }

    if (startBtn) {
      if (state.mode === GAME_STATE.PAUSED) {
        startBtn.textContent = 'Resume';
      } else {
        startBtn.textContent = 'Start Loop';
      }
    }
  }

  return {
    sync,
  };
}
