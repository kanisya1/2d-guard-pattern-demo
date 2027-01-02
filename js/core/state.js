import { GAME_STATE } from './config.js';
import { LEVELS, getLevelById } from './levels.js';
import { createPlayer } from '../entities/player.js';
import { createGuard } from '../entities/guard.js';
import { createSecurityCamera } from '../entities/camera.js';
import { loadProgression, isLevelUnlocked } from './progression.js';
import { loadShopData, getEquippedOutfit, saveShopData } from './shop.js';

/**
 * Creates the centralized runtime state object for the game.
 */
export function createGameState() {
  const progression = loadProgression();
  const shop = loadShopData();
  return {
    mode: GAME_STATE.MENU,
    returnToMode: GAME_STATE.MENU,
    selectedLevelId: LEVELS[0].id,
    progression,
    shop,
    lives: 3,
    maxLives: 3,
    shieldActive: false,
    smokeClouds: [],
    shopMessage: '',
    elapsedTime: 0,
    timeRemaining: null,
    hasTimer: false,
    ambientTime: 0,
    detectionLevel: 0,
    peakAlert: 0,
    guardNearby: false,
    nearestGuardDist: Infinity,
    statusToast: null,
    spottedBy: null,
    highestAlertGuard: null,
    alertFlash: 0,
    objectivesCollected: 0,
    objectivesTotal: 0,
    exitUnlocked: false,
    score: 0,
    totalScore: progression.totalScore,
    scoreBreakdown: null,
    floatingTexts: [],
    fps: 0,
    frameCount: 0,
    lastFpsSample: 0,
    pointer: {
      x: 0,
      y: 0,
      inside: false,
    },
    radarAngle: 0,
    particles: createAmbientParticles(26),
    entities: {
      player: null,
      guards: [],
      cameras: [],
      obstacles: [],
      doors: [],
      movingBarriers: [],
      shiftingPassages: [],
      objectives: [],
      exit: null,
    },
  };
}

function createAmbientParticles(count) {
  const list = [];
  for (let i = 0; i < count; i += 1) {
    list.push({
      x: Math.random() * 1280,
      y: Math.random() * 720,
      vx: (Math.random() - 0.5) * 14,
      vy: (Math.random() - 0.5) * 10 - 4,
      radius: Math.random() * 1.6 + 0.6,
      alpha: Math.random() * 0.35 + 0.12,
    });
  }
  return list;
}

export function getSelectedLevel(state) {
  return getLevelById(state.selectedLevelId);
}

export function selectLevel(state, levelId) {
  const found = LEVELS.find((lvl) => lvl.id === levelId);
  if (found && isLevelUnlocked(state.progression, found.id)) {
    state.selectedLevelId = found.id;
    return true;
  }
  return false;
}

/**
 * Resets active mission timers/entities and spawns the player for the selected level.
 */
export function resetMissionState(state, targetMode = GAME_STATE.PLAYING) {
  const level = getLevelById(state.selectedLevelId);

  state.mode = targetMode;
  state.elapsedTime = 0;
  state.hasTimer = typeof level.timeLimit === 'number' && level.timeLimit > 0;
  state.timeRemaining = state.hasTimer ? level.timeLimit : null;
  state.detectionLevel = 0;
  state.peakAlert = 0;
  state.guardNearby = false;
  state.nearestGuardDist = Infinity;
  state.statusToast = null;
  state.spottedBy = null;
  state.highestAlertGuard = null;
  state.alertFlash = 0;
  state.score = 0;
  state.scoreBreakdown = null;
  state.floatingTexts = [];
  state.smokeClouds = [];

  // Apply 3 base lives + consume 1 Extra Heart if owned
  state.maxLives = 3;
  state.lives = 3;
  if (state.shop.inventory.extraLives > 0) {
    state.shop.inventory.extraLives -= 1;
    state.maxLives = 4;
    state.lives = 4;
    saveShopData(state.shop);
  }

  // Activate 1 protection shield if player has one in inventory
  state.shieldActive = state.shop.inventory.shields > 0;

  state.entities.spawn = { x: level.playerSpawn.x, y: level.playerSpawn.y };
  state.entities.player = createPlayer(
    level.playerSpawn.x,
    level.playerSpawn.y,
    getEquippedOutfit(state.shop)
  );
  state.entities.guards = (level.guardPatrols || []).map((def) => createGuard(def));
  state.entities.cameras = (level.securityCameras || []).map((def) => createSecurityCamera(def));
  state.entities.obstacles = level.obstacles.map((obs) => ({ ...obs }));
  state.entities.doors = (level.doors || []).map((door) => ({ ...door, open: Boolean(door.open) }));
  state.entities.movingBarriers = (level.movingBarriers || []).map((b) => ({
    ...b,
    x: b.fromX,
    y: b.fromY,
    atB: false,
    movingToB: true,
    phase: 'HOLD',
    warning: false,
    warnProgress: 0,
    moveProgress: 0,
    timer: b.holdDuration + (b.initialDelay || 0),
  }));
  state.entities.shiftingPassages = (level.shiftingPassages || []).map((p) => ({
    ...p,
    phase: 'HOLD',
    warning: false,
    warnProgress: 0,
    timer: (p.open ? p.openDuration : p.closedDuration) + (p.initialDelay || 0),
  }));
  state.entities.objectives = (level.objectives || []).map((obj) => ({ ...obj, collected: false }));
  state.entities.exit = level.exit ? { ...level.exit } : null;
  state.objectivesCollected = 0;
  state.objectivesTotal = state.entities.objectives.length;
  state.exitUnlocked = state.objectivesTotal === 0;
}

const VALID_TRANSITIONS = Object.freeze({
  [GAME_STATE.MENU]: [
    GAME_STATE.INSTRUCTIONS,
    GAME_STATE.LEVEL_SELECT,
    GAME_STATE.SHOP,
    GAME_STATE.DAILY,
    GAME_STATE.PLAYING,
  ],
  [GAME_STATE.SHOP]: [GAME_STATE.MENU, GAME_STATE.PLAYING],
  [GAME_STATE.DAILY]: [GAME_STATE.MENU, GAME_STATE.PLAYING],
  [GAME_STATE.INSTRUCTIONS]: [GAME_STATE.MENU, GAME_STATE.PAUSED, GAME_STATE.PLAYING],
  [GAME_STATE.LEVEL_SELECT]: [GAME_STATE.MENU, GAME_STATE.PLAYING],
  [GAME_STATE.PLAYING]: [
    GAME_STATE.PAUSED,
    GAME_STATE.COMPLETED,
    GAME_STATE.CAUGHT,
    GAME_STATE.TIMEOUT,
    GAME_STATE.MENU,
  ],
  [GAME_STATE.PAUSED]: [GAME_STATE.PLAYING, GAME_STATE.INSTRUCTIONS, GAME_STATE.MENU],
  [GAME_STATE.COMPLETED]: [GAME_STATE.PLAYING, GAME_STATE.VICTORY, GAME_STATE.MENU],
  [GAME_STATE.VICTORY]: [GAME_STATE.PLAYING, GAME_STATE.MENU],
  [GAME_STATE.CAUGHT]: [GAME_STATE.PLAYING, GAME_STATE.MENU],
  [GAME_STATE.TIMEOUT]: [GAME_STATE.PLAYING, GAME_STATE.MENU],
});

/**
 * Transitions the game mode cleanly between allowed GAME_STATE values.
 */
export function setGameMode(state, nextMode) {
  if (state.mode === nextMode) return true;
  const allowed = VALID_TRANSITIONS[state.mode];
  if (allowed && allowed.includes(nextMode)) {
    state.mode = nextMode;
    return true;
  }
  return false;
}
