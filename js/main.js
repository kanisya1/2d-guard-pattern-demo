import { GAME_CONFIG, GAME_STATE } from './core/config.js';
import { LEVELS, ARENA_BOUNDS } from './core/levels.js';
import {
  createGameState,
  resetMissionState,
  selectLevel,
  setGameMode,
} from './core/state.js';
import { resetProgression } from './core/progression.js';
import {
  buyGadget,
  buyOrEquipOutfit,
  claimDailyReward,
  getEquippedOutfit,
  saveShopData,
} from './core/shop.js';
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
import { getSolidColliders, resolveEntityCollisions } from './systems/collision.js';
import { updateSecurityCameras } from './entities/camera.js';
import { createAudioEngine } from './systems/audio.js';

/**
 * Bootstrap G0329: GUARD PATTERN.
 */
function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Missing #game-canvas element.');
  }

  const state = createGameState();
  const renderer = createRenderer(canvas);
  const audio = createAudioEngine();
  let lastTutorialStage = '';

  // Safely unlock Web Audio on first user interaction
  const unlockOnce = () => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce);
  window.addEventListener('keydown', unlockOnce);

  function getTutorialStage() {
    if (state.mode !== GAME_STATE.PLAYING || state.selectedLevelId !== 'sec-01') return '';
    if (state.detectionLevel > 0.1) return 'alert';
    if (state.exitUnlocked) return 'exit';
    if (state.entities.player && state.entities.player.x > 400) return 'cross';
    return 'start';
  }

  function goToMenu() {
    state.returnToMode = GAME_STATE.MENU;
    setGameMode(state, GAME_STATE.MENU);
    hud.sync(state);
  }

  function startMission() {
    state.returnToMode = GAME_STATE.MENU;
    resetMissionState(state, GAME_STATE.PLAYING);
    lastTutorialStage = '';
    hud.sync(state);
  }

  function restartMission() {
    state.returnToMode = GAME_STATE.MENU;
    resetMissionState(state, GAME_STATE.PLAYING);
    lastTutorialStage = '';
    hud.sync(state);
  }

  function togglePause() {
    if (state.mode === GAME_STATE.PLAYING) {
      setGameMode(state, GAME_STATE.PAUSED);
      hud.sync(state);
    } else if (state.mode === GAME_STATE.PAUSED) {
      state.returnToMode = GAME_STATE.MENU;
      setGameMode(state, GAME_STATE.PLAYING);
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
      state.mode === GAME_STATE.SHOP ||
      state.mode === GAME_STATE.DAILY ||
      state.mode === GAME_STATE.PAUSED ||
      state.mode === GAME_STATE.CAUGHT ||
      state.mode === GAME_STATE.TIMEOUT ||
      state.mode === GAME_STATE.COMPLETED ||
      state.mode === GAME_STATE.VICTORY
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
      state.returnToMode = GAME_STATE.MENU;
      resetMissionState(state, GAME_STATE.PLAYING);
      lastTutorialStage = '';
      hud.sync(state);
    } else {
      setGameMode(state, GAME_STATE.VICTORY);
      hud.sync(state);
    }
  }

  function playAgain() {
    state.selectedLevelId = LEVELS[0].id;
    state.returnToMode = GAME_STATE.MENU;
    resetMissionState(state, GAME_STATE.PLAYING);
    lastTutorialStage = '';
    hud.sync(state);
  }

  function useSmokeBomb() {
    if (state.mode !== GAME_STATE.PLAYING || !state.entities.player) return;
    if ((state.shop.inventory.smokeBombs || 0) <= 0) return;

    state.shop.inventory.smokeBombs -= 1;
    saveShopData(state.shop);
    const p = state.entities.player;
    state.smokeClouds.push({ x: p.x, y: p.y, radius: 74, life: 4.5 });
    state.floatingTexts.push({
      x: p.x,
      y: p.y - 20,
      text: 'SMOKE DEPLOYED!',
      color: '#d9f99d',
      life: 1.4,
      maxLife: 1.4,
    });
    state.statusToast = { text: 'HIDDEN IN SMOKE (4.5s)', tone: 'success', timer: 2.2 };
    audio.playDoorUnlock();
    hud.sync(state);
  }

  function useSpeedBoost() {
    if (state.mode !== GAME_STATE.PLAYING || !state.entities.player) return;
    if ((state.shop.inventory.speedBoosts || 0) <= 0) return;

    state.shop.inventory.speedBoosts -= 1;
    saveShopData(state.shop);
    const p = state.entities.player;
    p.boostTimer = 3.5;
    state.floatingTexts.push({
      x: p.x,
      y: p.y - 20,
      text: 'SPRINT BOOST!',
      color: '#fbbf24',
      life: 1.4,
      maxLife: 1.4,
    });
    state.statusToast = { text: 'SPRINT BOOST ACTIVE (3.5s)', tone: 'warning', timer: 2.2 };
    audio.playObjective();
    hud.sync(state);
  }

  const hud = createHudController({
    onStartMission: startMission,
    onRestartMission: restartMission,
    onNextLevel: goToNextLevel,
    onPlayAgain: playAgain,
    onTogglePause: togglePause,
    onBackToMenu: goToMenu,
    onUseSmoke: useSmokeBomb,
    onUseBoost: useSpeedBoost,
    onUiClick: () => audio.playUiClick(),
    onToggleSound: () => audio.toggle(),
    onOpenShop() {
      state.returnToMode = GAME_STATE.MENU;
      state.shopMessage = 'Buy outfits to change your hero’s dress, plus shields and stealth gadgets.';
      setGameMode(state, GAME_STATE.SHOP);
      hud.sync(state);
    },
    onOpenDaily() {
      state.returnToMode = GAME_STATE.MENU;
      setGameMode(state, GAME_STATE.DAILY);
      hud.sync(state);
    },
    onBuyOutfit(outfitId) {
      const res = buyOrEquipOutfit(state.shop, outfitId);
      state.shopMessage = res.message;
      if (state.entities.player) {
        state.entities.player.outfit = getEquippedOutfit(state.shop);
      }
      if (res.ok) audio.playObjective();
      hud.sync(state);
    },
    onBuyGadget(gadgetId) {
      const res = buyGadget(state.shop, gadgetId);
      state.shopMessage = res.message;
      if (res.ok) audio.playObjective();
      hud.sync(state);
    },
    onClaimDaily() {
      const reward = claimDailyReward(state.shop);
      if (reward) {
        audio.playComplete();
        state.shopMessage = `Claimed Day ${reward.day}: +${reward.coins} Coins ${reward.bonusLabel}`;
      }
      hud.sync(state);
    },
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
        state.returnToMode = GAME_STATE.MENU;
        setGameMode(state, GAME_STATE.PLAYING);
        hud.sync(state);
      } else {
        startMission();
      }
    },
    onOpenLevelSelect() {
      state.returnToMode = GAME_STATE.MENU;
      setGameMode(state, GAME_STATE.LEVEL_SELECT);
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
      onSmoke: useSmokeBomb,
      onBoost: useSpeedBoost,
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
      hud.sync(state);
    }

    // Continuous ambient animations for the security-facility theme
    state.ambientTime += dt;
    updateParticles(dt);
    updateSecurityCameras(state.entities.cameras, state.ambientTime);

    if (state.mode === GAME_STATE.PLAYING) {
      const prevElapsed = state.elapsedTime;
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
          hud.sync(state);
          return;
        }
      } else if (Math.floor(state.elapsedTime) !== Math.floor(prevElapsed)) {
        timerChanged = true;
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

      // Update active smoke clouds & sprint boost timer
      for (let i = state.smokeClouds.length - 1; i >= 0; i -= 1) {
        state.smokeClouds[i].life -= dt;
        if (state.smokeClouds[i].life <= 0) state.smokeClouds.splice(i, 1);
      }
      if (state.entities.player && state.entities.player.boostTimer > 0) {
        state.entities.player.boostTimer = Math.max(0, state.entities.player.boostTimer - dt);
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
      const prevLives = state.lives;
      const prevShield = state.shieldActive;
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
      const lifeOrShieldChanged = state.lives !== prevLives || state.shieldActive !== prevShield;
      if (spotted) {
        audio.playCaught();
      } else if (lifeOrShieldChanged) {
        audio.playAlertPing(0.95);
      } else if (state.detectionLevel > 0.15 && state.detectionLevel > prevLevel) {
        audio.playAlertPing(state.detectionLevel);
      }

      const tutorialStage = getTutorialStage();
      const tutorialChanged = tutorialStage !== lastTutorialStage;
      if (tutorialChanged) lastTutorialStage = tutorialStage;

      if (
        timerChanged ||
        toastChanged ||
        objChanged ||
        spotted ||
        lifeOrShieldChanged ||
        tutorialChanged ||
        state.guardNearby !== prevNearby ||
        Math.abs(state.detectionLevel - prevLevel) > 0.005
      ) {
        hud.sync(state);
      }
    } else if (
      state.mode !== GAME_STATE.PAUSED &&
      state.mode !== GAME_STATE.CAUGHT &&
      state.mode !== GAME_STATE.TIMEOUT &&
      state.mode !== GAME_STATE.COMPLETED &&
      state.mode !== GAME_STATE.VICTORY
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
