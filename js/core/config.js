/**
 * Core configuration and shared constants for G0329: GUARD PATTERN (Museum Heist Edition).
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
  background: '#0b0e18',
  arenaFill: '#1b1f2c',
  gridMinor: 'rgba(255, 255, 255, 0.04)',
  gridMajor: 'rgba(212, 175, 55, 0.12)',
  blueprintWall: 'rgba(212, 175, 55, 0.25)',
  blueprintFill: 'rgba(30, 34, 48, 0.72)',
  arenaBorder: 'rgba(212, 175, 55, 0.48)',
  bracket: '#d4af37',
  scanline: 'rgba(250, 204, 21, 0.06)',
  radarFill: 'rgba(212, 175, 55, 0.08)',
  radarStroke: 'rgba(212, 175, 55, 0.35)',
  coneCyan: 'rgba(253, 224, 71, 0.14)',
  coneAmber: 'rgba(245, 158, 11, 0.15)',
  beaconRed: '#ef4444',
  beaconCyan: '#3b82f6',
  textPrimary: '#fefce8',
  textMuted: '#d4af37',
});
