/**
 * Core configuration and shared constants for G0329: GUARD PATTERN.
 */

export const GAME_CONFIG = Object.freeze({
  title: 'G0329: GUARD PATTERN',
  logicalWidth: 1280,
  logicalHeight: 720,
  gridSize: 40,
  arenaPadding: 64,
  maxDeltaSeconds: 0.05,
  targetFps: 60,
});

export const GAME_STATE = Object.freeze({
  READY: 'READY',
  RUNNING: 'RUNNING',
  PAUSED: 'PAUSED',
});

export const PALETTE = Object.freeze({
  background: '#0b1220',
  arenaFill: '#0f172a',
  gridMinor: 'rgba(148, 163, 184, 0.06)',
  gridMajor: 'rgba(148, 163, 184, 0.14)',
  arenaBorder: 'rgba(56, 189, 248, 0.42)',
  bracket: '#38bdf8',
  scanline: 'rgba(56, 189, 248, 0.18)',
  radarFill: 'rgba(56, 189, 248, 0.08)',
  radarStroke: 'rgba(56, 189, 248, 0.35)',
  textPrimary: '#e2e8f0',
  textMuted: '#64748b',
});
