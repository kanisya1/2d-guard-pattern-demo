import { GAME_CONFIG, GAME_STATE } from './core/config.js';
import { LEVELS } from './core/levels.js';
import {
  createGameState,
  resetMissionState,
  selectLevel,
  setGameMode,
} from './core/state.js';
import { resetProgression } from './core/progression.js';
import { createInputManager } from './core/input.js';
import { createGameLoop } from './core/loop.js';
import { createRenderer } from './engine/renderer.js';
import { renderScene } from './engine/scene.js';
import { createHudController } from './ui/hud.js';
import { updatePlayerMovement } from './systems/movement.js';
import { updateGuardPatrols } from './systems/patrol.js';
import { updateDetection } from './systems/detection.js';
import { updateObjectivesAndExit, updateFloatingTexts } from './systems/objectives.js';
import { updateShiftingGeometry } from './systems/geometry.js';
import { updateSecurityCameras } from './entities/camera.js';
import { createAudioEngine } from './systems/audio.js';
import { getSolidColliders, resolveEntityCollisions } from './systems/collision.js';
import { ARENA_BOUNDS } from './core/levels.js';

/**
 * Bootstrap G0329: GUARD PATTERN (Phase 2: Main Menu & Interface).
 */
function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Missing #game-canvas element.');
  }

  const state = createGameState();
  const renderer = createRenderer(canvas);
  const audio = createAudioEngine();

  // Safely unlock Web Audio on first user interaction
  const unlockOnce = () => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce);
  window.addEventListener('keydown', unlockOnce);

  function goToMenu() {
    setGameMode(state, GAME_STATE.MENU);
    hud.updateSoundButton(audio.isEnabled());
  hud.sync(state);
  }

  function startMission() {
    resetMissionState(state, GAME_STATE.PLAYING);
    hud.updateSoundButton(audio.isEnabled());
  hud.sync(state);
  }

  function restartMission() {
    resetMissionState(state, GAME_STATE.PLAYING);
    hud.updateSoundButton(audio.isEnabled());
  hud.sync(state);
  }

  function togglePause() {
    if (state.mode === GAME_STATE.PLAYING) {
      setGameMode(state, GAME_STATE.PAUSED);
      hud.updateSoundButton(audio.isEnabled());
  hud.sync(state);
    } else if (state.mode === GAME_STATE.PAUSED) {
      setGameMode(state, GAME_STATE.PLAYING);
      hud.updateSoundButton(audio.isEnabled());
  hud.sync(state);
    }
  }

  function handleResetKey() {
    if (
      state.mode === GAME_STATE.PLAYING ||
      state.mode === GAME_STATE.PAUSED ||
      state.mode === GAME_STATE.CAUGHT ||
      state.mode === GAME_STATE.TIMEOUT ||
      state.mode === GAME_STATE.COMPLETED
    ) {
      restartMission();
    }
  }

  function handleEscapeKey() {
    if (state.mode === GAME_STATE.INSTRUCTIONS) {
      setGameMode(state, state.returnToMode || GAME_STATE.MENU);
      hud.sync(state);
    } else if (
      state.mode === GAME_STATE.LEVEL_SELECT ||
      state.mode === GAME_STATE.PAUSED ||
      state.mode === GAME_STATE.CAUGHT ||
      state.mode === GAME_STATE.TIMEOUT ||
      state.mode === GAME_STATE.COMPLETED
    ) {
      goToMenu();
    } else if (state.mode === GAME_STATE.PLAYING) {
      setGameMode(state, GAME_STATE.PAUSED);
      hud.sync(state);
    }
  }

  function goToNextLevel() {
    const currentIdx = LEVELS.findIndex((lvl) => lvl.id === state.selectedLevelId);
    if (currentIdx >= 0 && currentIdx < LEVELS.length - 1) {
      selectLevel(state, LEVELS[currentIdx + 1].id);
      resetMissionState(state, GAME_STATE.PLAYING);
      hud.updateSoundButton(audio.isEnabled());
  hud.sync(state);
    } else {
      goToMenu();
    }
  }

  const hud = createHudController({
    onStartMission: startMission,
    onRestartMission: restartMission,
    onNextLevel: goToNextLevel,
    onTogglePause: togglePause,
    onBackToMenu: goToMenu,
    onUiClick: () => audio.playUiClick(),
    onToggleSound: () => audio.toggle(),
    onOpenInstructions() {
      state.returnToMode = state.mode === GAME_STATE.PAUSED ? GAME_STATE.PAUSED : GAME_STATE.MENU;
      setGameMode(state, GAME_STATE.INSTRUCTIONS);
      hud.sync(state);
    },
    onInstructionsBack() {
      setGameMode(state, state.returnToMode || GAME_STATE.MENU);
      hud.sync(state);
    },
    onInstructionsPrimary() {
      if (state.returnToMode === GAME_STATE.PAUSED) {
        setGameMode(state, GAME_STATE.PLAYING);
        hud.sync(state);
      } else {
        startMission();
      }
    },
    onOpenLevelSelect() {
      setGameMode(state, GAME_STATE.LEVEL_SELECT);
      hud.updateSoundButton(audio.isEnabled());
  hud.sync(state);
    },
    onSelectLevel(levelId) {
      if (selectLevel(state, levelId)) {
        hud.sync(state);
      }
    },
    onResetProgress() {
      state.progression = resetProgression();
      state.selectedLevelId = LEVELS[0].id;
      state.totalScore = 0;
      hud.sync(state);
    },
  });

  const input = createInputManager(
    canvas,
    {
      width: GAME_CONFIG.logicalWidth,
      height: GAME_CONFIG.logicalHeight,
    },
    {
      onTogglePause: togglePause,
      onReset: handleResetKey,
      onEscape: handleEscapeKey,
      onPointerMove(x, y, inside) {
        state.pointer.x = x;
        state.pointer.y = y;
        state.pointer.inside = inside;
      },
    }
  );

  input.attach();
  window.addEventListener('resize', () => renderer.resize());

  function updateParticles(dt) {
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.x < 0) p.x = GAME_CONFIG.logicalWidth;
      if (p.x > GAME_CONFIG.logicalWidth) p.x = 0;
      if (p.y < 0) p.y = GAME_CONFIG.logicalHeight;
      if (p.y > GAME_CONFIG.logicalHeight) p.y = 0;
    }
  }

  function levelNeedsTutorialRefresh(currentState) {
    return currentState.selectedLevelId === 'sec-01';
  }

  function update(dt, timestamp) {
    // Live FPS readout sampled every 500ms
    state.frameCount += 1;
    if (state.lastFpsSample === 0) {
      state.lastFpsSample = timestamp;
    }
    const elapsedMs = timestamp - state.lastFpsSample;
    if (elapsedMs >= 500) {
      state.fps = Math.round((state.frameCount * 1000) / elapsedMs);
      state.frameCount = 0;
      state.lastFpsSample = timestamp;
      hud.updateSoundButton(audio.isEnabled());
  hud.sync(state);
    }

    // Continuous ambient animations for the security-facility theme
    state.ambientTime += dt;
    updateParticles(dt);
    updateSecurityCameras(state.entities.cameras, state.ambientTime);

    if (state.mode === GAME_STATE.PLAYING) {
      state.elapsedTime += dt;
      state.radarAngle = (state.radarAngle + dt * 1.1) % (Math.PI * 2);

      // Update timer (countdown on timed levels, elapsed seconds on untimed levels)
      let timerChanged = false;
      if (state.hasTimer && state.timeRemaining !== null) {
        const prevCeil = Math.ceil(state.timeRemaining);
        state.timeRemaining = Math.max(0, state.timeRemaining - dt);
        if (Math.ceil(state.timeRemaining) !== prevCeil) {
          timerChanged = true;
        }
        if (state.timeRemaining <= 0) {
          state.mode = GAME_STATE.TIMEOUT;
          audio.playTimeout();
          hud.updateSoundButton(audio.isEnabled());
  hud.sync(state);
          return;
        }
      } else {
        const prevFloor = Math.floor(state.elapsedTime - dt);
        if (Math.floor(state.elapsedTime) !== prevFloor) {
          timerChanged = true;
        }
      }

      // Tick status toast banner
      let toastChanged = false;
      if (state.statusToast && state.statusToast.timer > 0) {
        state.statusToast.timer -= dt;
        if (state.statusToast.timer <= 0) {
          state.statusToast = null;
          toastChanged = true;
        }
      }

      updateShiftingGeometry(state, dt);
      updatePlayerMovement(state, input, dt);
      if (state.entities.player) {
        resolveEntityCollisions(state.entities.player, getSolidColliders(state), ARENA_BOUNDS);
        if (state.entities.player.isMoving) {
          audio.playFootstep(state.entities.player.isCrouching);
        }
      }
      updateGuardPatrols(state, dt);
      updateFloatingTexts(state, dt);
      const prevLevel = state.detectionLevel;
      const prevNearby = state.guardNearby;
      const prevObjectives = state.objectivesCollected;
      const prevExitOpen = state.exitUnlocked;
      const objChanged = updateObjectivesAndExit(state);
      if (state.objectivesCollected > prevObjectives) {
        audio.playObjective();
      }
      if (!prevExitOpen && state.exitUnlocked) {
        audio.playDoorUnlock();
      }
      if (state.mode === GAME_STATE.COMPLETED) {
        audio.playComplete();
      }
      const spotted = state.mode === GAME_STATE.PLAYING ? updateDetection(state, dt) : false;
      if (spotted) {
        audio.playCaught();
      } else if (state.detectionLevel > 0.15 && state.detectionLevel > prevLevel) {
        audio.playAlertPing(state.detectionLevel);
      }
      if (
        timerChanged ||
        toastChanged ||
        objChanged ||
        spotted ||
        state.guardNearby !== prevNearby ||
        Math.abs(state.detectionLevel - prevLevel) > 0.005 ||
        levelNeedsTutorialRefresh(state)
      ) {
        hud.updateSoundButton(audio.isEnabled());
  hud.sync(state);
      }
    } else if (
      state.mode !== GAME_STATE.PAUSED &&
      state.mode !== GAME_STATE.CAUGHT &&
      state.mode !== GAME_STATE.TIMEOUT &&
      state.mode !== GAME_STATE.COMPLETED
    ) {
      state.radarAngle = (state.radarAngle + dt * 0.35) % (Math.PI * 2);
    }
  }

  function render() {
    renderScene(renderer, state);
  }

  hud.updateSoundButton(audio.isEnabled());
  hud.sync(state);

  const loop = createGameLoop({
    onUpdate: update,
    onRender: render,
  });

  loop.start();
}

bootstrap();
