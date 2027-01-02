/**
 * Core configuration and shared constants for G0329: GUARD PATTERN (Forest Edition).
 */

export const GAME_CONFIG = Object.freeze({
  title: 'G0329: GUARD PATTERN',
  logicalWidth: 1280,
  logicalHeight: 720,
  gridSize: 40,
  arenaPadding: 56,
  maxDeltaSeconds: 0.05,
  targetFps: 60,
});

export const GAME_STATE = Object.freeze({
  MENU: 'MENU',
  INSTRUCTIONS: 'INSTRUCTIONS',
  LEVEL_SELECT: 'LEVEL_SELECT',
  SHOP: 'SHOP',
  DAILY: 'DAILY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  COMPLETED: 'COMPLETED',
  VICTORY: 'VICTORY',
  CAUGHT: 'CAUGHT',
  TIMEOUT: 'TIMEOUT',
});

export const PALETTE = Object.freeze({
  background: '#08130d',
  arenaFill: '#183020',
  gridMinor: 'rgba(134, 239, 172, 0.04)',
  gridMajor: 'rgba(187, 247, 208, 0.08)',
  blueprintWall: 'rgba(134, 239, 172, 0.2)',
  blueprintFill: 'rgba(16, 40, 26, 0.65)',
  arenaBorder: 'rgba(110, 231, 183, 0.36)',
  bracket: '#86efac',
  scanline: 'rgba(253, 224, 71, 0.07)',
  radarFill: 'rgba(134, 239, 172, 0.07)',
  radarStroke: 'rgba(134, 239, 172, 0.3)',
  coneCyan: 'rgba(253, 224, 71, 0.14)',
  coneAmber: 'rgba(245, 158, 11, 0.14)',
  beaconRed: '#f43f5e',
  beaconCyan: '#fde047',
  textPrimary: '#f0fdf4',
  textMuted: '#86efac',
});
