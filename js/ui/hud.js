import { GAME_CONFIG, GAME_STATE } from '../core/config.js';
import { LEVELS } from '../core/levels.js';
import { getSelectedLevel } from '../core/state.js';

/**
 * Coordinates the Main Menu, Instructions, Level Selection, Pause overlay,
 * and persistent HUD bar.
 */
export function createHudController(actions) {
  const statusEl = document.getElementById('hud-status');
  const fpsEl = document.getElementById('hud-fps');
  const resolutionEl = document.getElementById('hud-resolution');
  const hudSectorEl = document.getElementById('hud-sector');
  const hudGameActionsEl = document.getElementById('hud-game-actions');

  const menuScreen = document.getElementById('screen-menu');
  const instructionsScreen = document.getElementById('screen-instructions');
  const levelsScreen = document.getElementById('screen-levels');
  const pauseScreen = document.getElementById('screen-pause');

  const menuSelectedEl = document.getElementById('menu-selected-level');
  const levelsSummaryEl = document.getElementById('levels-selected-summary');
  const pauseSectorEl = document.getElementById('pause-sector-label');
  const levelGridEl = document.getElementById('level-grid');

  if (resolutionEl) {
    resolutionEl.textContent = `${GAME_CONFIG.logicalWidth} × ${GAME_CONFIG.logicalHeight}`;
  }

  // Build interactive Level Selection cards
  const cardButtons = new Map();
  if (levelGridEl) {
    for (const level of LEVELS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-card';
      card.setAttribute('role', 'listitem');
      card.style.setProperty('--level-accent', level.accent);
      card.dataset.levelId = level.id;
      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-code">${level.code}</span>
          <span class="level-diff">${level.difficulty}</span>
        </div>
        <h3 class="level-name">${level.name}</h3>
        <p class="level-brief">${level.brief}</p>
        <div class="level-meta">
          <span>GUARDS: ${level.guards}</span>
          <span>CAMERAS: ${level.cameras}</span>
        </div>
      `;

      card.addEventListener('click', () => actions.onSelectLevel(level.id));
      card.addEventListener('dblclick', () => {
        actions.onSelectLevel(level.id);
        actions.onStartMission();
      });

      levelGridEl.appendChild(card);
      cardButtons.set(level.id, card);
    }
  }

  function bindClick(id, handler) {
    const el = document.getElementById(id);
    if (el && typeof handler === 'function') {
      el.addEventListener('click', handler);
    }
  }

  // Main Menu buttons
  bindClick('btn-start-mission', actions.onStartMission);
  bindClick('btn-instructions', actions.onOpenInstructions);
  bindClick('btn-level-select', actions.onOpenLevelSelect);

  // Instructions buttons
  bindClick('btn-instructions-back', actions.onBackToMenu);
  bindClick('btn-instructions-start', actions.onStartMission);

  // Level Selection buttons
  bindClick('btn-levels-back', actions.onBackToMenu);
  bindClick('btn-deploy-level', actions.onStartMission);

  // In-game & Pause buttons
  bindClick('btn-hud-pause', actions.onTogglePause);
  bindClick('btn-hud-menu', actions.onBackToMenu);
  bindClick('btn-resume', actions.onTogglePause);
  bindClick('btn-restart', actions.onRestartMission);
  bindClick('btn-pause-menu', actions.onBackToMenu);

  function sync(state) {
    const level = getSelectedLevel(state);

    if (statusEl) {
      statusEl.textContent = state.mode;
      statusEl.dataset.state = state.mode;
    }

    if (fpsEl) {
      fpsEl.textContent = `${state.fps} FPS`;
    }

    // Update active sector text everywhere
    const label = `${level.code} — ${level.name.toUpperCase()}`;
    if (menuSelectedEl) menuSelectedEl.textContent = label;
    if (levelsSummaryEl) levelsSummaryEl.textContent = `Selected: ${level.code} — ${level.name}`;
    if (pauseSectorEl) pauseSectorEl.textContent = `${level.code} — ${level.name}`;
    if (hudSectorEl) hudSectorEl.textContent = level.code;

    // Highlight selected level card
    for (const [levelId, btn] of cardButtons.entries()) {
      const selected = levelId === state.selectedLevelId;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
    }

    // Show/hide screens
    const show = (el, visible) => {
      if (el) el.classList.toggle('is-hidden', !visible);
    };

    const inMission = state.mode === GAME_STATE.PLAYING || state.mode === GAME_STATE.PAUSED;

    show(menuScreen, state.mode === GAME_STATE.MENU);
    show(instructionsScreen, state.mode === GAME_STATE.INSTRUCTIONS);
    show(levelsScreen, state.mode === GAME_STATE.LEVEL_SELECT);
    show(pauseScreen, state.mode === GAME_STATE.PAUSED);

    show(hudSectorEl, inMission);
    show(hudGameActionsEl, inMission);
  }

  return {
    sync,
  };
}
