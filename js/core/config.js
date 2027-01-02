/**
 * Core configuration and shared constants for G0329: GUARD PATTERN.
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
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  COMPLETED: 'COMPLETED',
  VICTORY: 'VICTORY',
  CAUGHT: 'CAUGHT',
  TIMEOUT: 'TIMEOUT',
});

export const PALETTE = Object.freeze({
  background: '#05080f',
  arenaFill: '#0a111d',
  gridMinor: 'rgba(148, 163, 184, 0.05)',
  gridMajor: 'rgba(148, 163, 184, 0.12)',
  blueprintWall: 'rgba(56, 189, 248, 0.14)',
  blueprintFill: 'rgba(15, 23, 42, 0.55)',
  arenaBorder: 'rgba(56, 189, 248, 0.38)',
  bracket: '#38bdf8',
  scanline: 'rgba(56, 189, 248, 0.18)',
  radarFill: 'rgba(56, 189, 248, 0.07)',
  radarStroke: 'rgba(56, 189, 248, 0.32)',
  coneCyan: 'rgba(56, 189, 248, 0.15)',
  coneAmber: 'rgba(245, 158, 11, 0.14)',
  beaconRed: '#f43f5e',
  beaconCyan: '#38bdf8',
  textPrimary: '#e2e8f0',
  textMuted: '#64748b',
});
