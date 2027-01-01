import { GAME_CONFIG } from './config.js';

/**
 * Shared playable arena rectangle matching the 1280x720 canvas layout.
 */
export const ARENA_BOUNDS = Object.freeze({
  x: GAME_CONFIG.arenaPadding,
  y: GAME_CONFIG.arenaPadding + 12,
  w: GAME_CONFIG.logicalWidth - GAME_CONFIG.arenaPadding * 2,
  h: GAME_CONFIG.logicalHeight - GAME_CONFIG.arenaPadding * 2 - 12,
});

/**
 * Security facility sector definitions with obstacles and spawn points.
 * Obstacle coordinates are in logical canvas space (inside ARENA_BOUNDS).
 */
export const LEVELS = Object.freeze([
  Object.freeze({
    id: 'sec-01',
    number: '01',
    code: 'SEC-01',
    name: 'Outer Corridor',
    difficulty: 'LOW',
    guards: 2,
    cameras: 1,
    brief: 'Perimeter hallway with wide patrol gaps and standard sweep arcs.',
    accent: '#34d399',
    playerSpawn: Object.freeze({ x: 136, y: 366 }),
    obstacles: Object.freeze([
      { x: 260, y: 156, w: 180, h: 48, label: 'WALL' },
      { x: 260, y: 528, w: 180, h: 48, label: 'WALL' },
      { x: 540, y: 276, w: 120, h: 180, label: 'SERVER' },
      { x: 780, y: 156, w: 60, h: 170, label: 'PILLAR' },
      { x: 780, y: 406, w: 60, h: 170, label: 'PILLAR' },
      { x: 960, y: 286, w: 140, h: 160, label: 'CONTAINMENT' },
    ]),
  }),
  Object.freeze({
    id: 'sec-02',
    number: '02',
    code: 'SEC-02',
    name: 'Relay Hub',
    difficulty: 'MODERATE',
    guards: 3,
    cameras: 2,
    brief: 'Intersecting maintenance lanes with overlapping camera coverage.',
    accent: '#38bdf8',
    playerSpawn: Object.freeze({ x: 136, y: 584 }),
    obstacles: Object.freeze([
      { x: 240, y: 420, w: 220, h: 46, label: 'WALL' },
      { x: 240, y: 180, w: 56, h: 160, label: 'PILLAR' },
      { x: 420, y: 160, w: 200, h: 52, label: 'CONSOLE' },
      { x: 560, y: 310, w: 160, h: 120, label: 'RELAY' },
      { x: 820, y: 156, w: 56, h: 200, label: 'PILLAR' },
      { x: 820, y: 460, w: 220, h: 52, label: 'WALL' },
      { x: 1020, y: 240, w: 110, h: 110, label: 'POWER' },
    ]),
  }),
  Object.freeze({
    id: 'sec-03',
    number: '03',
    code: 'SEC-03',
    name: 'Vault Annex',
    difficulty: 'HIGH',
    guards: 4,
    cameras: 2,
    brief: 'Tight containment corridors guarded by synchronized patrol units.',
    accent: '#f59e0b',
    playerSpawn: Object.freeze({ x: 132, y: 148 }),
    obstacles: Object.freeze([
      { x: 220, y: 68, w: 46, h: 230, label: 'GATE' },
      { x: 220, y: 410, w: 200, h: 48, label: 'WALL' },
      { x: 390, y: 190, w: 160, h: 110, label: 'VAULT A' },
      { x: 520, y: 440, w: 120, h: 140, label: 'LOCKER' },
      { x: 690, y: 150, w: 52, h: 240, label: 'WALL' },
      { x: 840, y: 260, w: 160, h: 120, label: 'VAULT B' },
      { x: 840, y: 500, w: 240, h: 48, label: 'WALL' },
      { x: 1080, y: 140, w: 60, h: 190, label: 'PILLAR' },
    ]),
  }),
  Object.freeze({
    id: 'sec-04',
    number: '04',
    code: 'SEC-04',
    name: 'Command Core',
    difficulty: 'CRITICAL',
    guards: 5,
    cameras: 3,
    brief: 'Central control floor under heavy surveillance and rapid rotation.',
    accent: '#f43f5e',
    playerSpawn: Object.freeze({ x: 126, y: 366 }),
    obstacles: Object.freeze([
      { x: 240, y: 160, w: 140, h: 90, label: 'NODE 1' },
      { x: 240, y: 482, w: 140, h: 90, label: 'NODE 2' },
      { x: 470, y: 120, w: 50, h: 165, label: 'BAFFLE' },
      { x: 470, y: 446, w: 50, h: 165, label: 'BAFFLE' },
      { x: 590, y: 286, w: 100, h: 160, label: 'CORE' },
      { x: 760, y: 120, w: 50, h: 165, label: 'BAFFLE' },
      { x: 760, y: 446, w: 50, h: 165, label: 'BAFFLE' },
      { x: 900, y: 160, w: 140, h: 90, label: 'NODE 3' },
      { x: 900, y: 482, w: 140, h: 90, label: 'NODE 4' },
    ]),
  }),
]);

export function getLevelById(levelId) {
  return LEVELS.find((level) => level.id === levelId) || LEVELS[0];
}
