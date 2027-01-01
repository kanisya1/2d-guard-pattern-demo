import { GAME_STATE } from './config.js';

/**
 * Creates the centralized runtime state object for the game.
 */
export function createGameState() {
  return {
    mode: GAME_STATE.READY,
    elapsedTime: 0,
    fps: 0,
    frameCount: 0,
    lastFpsSample: 0,
    pointer: {
      x: 0,
      y: 0,
      inside: false,
    },
    radarAngle: 0,
    entities: {
      player: null,
      guards: [],
      obstacles: [],
      objectives: [],
    },
  };
}

/**
 * Resets runtime timers and simulation state back to initial READY mode.
 */
export function resetGameState(state) {
  state.mode = GAME_STATE.READY;
  state.elapsedTime = 0;
  state.radarAngle = 0;
  state.entities.player = null;
  state.entities.guards = [];
  state.entities.obstacles = [];
  state.entities.objectives = [];
}

/**
 * Transitions the game mode cleanly between READY, RUNNING, and PAUSED.
 */
export function setGameMode(state, nextMode) {
  if (Object.values(GAME_STATE).includes(nextMode)) {
    state.mode = nextMode;
  }
}
