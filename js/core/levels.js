/**
 * Security facility sector definitions for Level Selection.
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
  }),
]);

export function getLevelById(levelId) {
  return LEVELS.find((level) => level.id === levelId) || LEVELS[0];
}
