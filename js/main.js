import { GAME_CONFIG, GAME_STATE } from './core/config.js';
import { createGameState, resetGameState, setGameMode } from './core/state.js';
import { createInputManager } from './core/input.js';
import { createGameLoop } from './core/loop.js';
import { createRenderer } from './engine/renderer.js';
import { renderScene } from './engine/scene.js';
import { createHudController } from './ui/hud.js';

/**
 * Bootstrap G0329: GUARD PATTERN (Phase 1 Environment).
 */
function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Missing #game-canvas element.');
  }

  const state = createGameState();
  const renderer = createRenderer(canvas);

  function toggleRunPause() {
    if (state.mode === GAME_STATE.RUNNING) {
      setGameMode(state, GAME_STATE.PAUSED);
    } else {
      setGameMode(state, GAME_STATE.RUNNING);
    }
    hud.sync(state);
  }

  function reset() {
    resetGameState(state);
    hud.sync(state);
  }

  const hud = createHudController({
    onStartToggle: toggleRunPause,
    onReset: reset,
  });

  const input = createInputManager(
    canvas,
    {
      width: GAME_CONFIG.logicalWidth,
      height: GAME_CONFIG.logicalHeight,
    },
    {
      onTogglePause: toggleRunPause,
      onReset: reset,
      onPointerMove(x, y, inside) {
        state.pointer.x = x;
        state.pointer.y = y;
        state.pointer.inside = inside;
      },
    }
  );

  input.attach();
  window.addEventListener('resize', () => renderer.resize());

  function update(dt, timestamp) {
    // Track live FPS sampled every 500ms
    state.frameCount += 1;
    if (state.lastFpsSample === 0) {
      state.lastFpsSample = timestamp;
    }
    const elapsedMs = timestamp - state.lastFpsSample;
    if (elapsedMs >= 500) {
      state.fps = Math.round((state.frameCount * 1000) / elapsedMs);
      state.frameCount = 0;
      state.lastFpsSample = timestamp;
      hud.sync(state);
    }

    if (state.mode === GAME_STATE.RUNNING) {
      state.elapsedTime += dt;
      state.radarAngle = (state.radarAngle + dt * 1.15) % (Math.PI * 2);
    } else if (state.mode === GAME_STATE.READY) {
      // Gentle idle sweep in READY state
      state.radarAngle = (state.radarAngle + dt * 0.25) % (Math.PI * 2);
    }
  }

  function render() {
    renderScene(renderer, state);
  }

  hud.sync(state);

  const loop = createGameLoop({
    onUpdate: update,
    onRender: render,
  });

  loop.start();
}

bootstrap();
