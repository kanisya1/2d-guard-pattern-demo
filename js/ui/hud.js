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
  const hudObjectivesEl = document.getElementById('hud-objectives');
  const hudAlertMeterEl = document.getElementById('hud-alert-meter');
  const hudAlertLabelEl = document.getElementById('hud-alert-label');
  const hudAlertFillEl = document.getElementById('hud-alert-fill');

  const menuScreen = document.getElementById('screen-menu');
  const instructionsScreen = document.getElementById('screen-instructions');
  const levelsScreen = document.getElementById('screen-levels');
  const pauseScreen = document.getElementById('screen-pause');
  const detectedScreen = document.getElementById('screen-detected');
  const detectedDetailEl = document.getElementById('detected-detail');
  const detectedTimeEl = document.getElementById('detected-time');
  const clearScreen = document.getElementById('screen-clear');
  const clearDetailEl = document.getElementById('clear-detail');
  const clearTimeEl = document.getElementById('clear-time');
  const nextLevelBtn = document.getElementById('btn-next-level');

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

  // Detected overlay buttons
  bindClick('btn-retry', actions.onRestartMission);
  bindClick('btn-detected-menu', actions.onBackToMenu);

  // Sector Clear overlay buttons
  bindClick('btn-next-level', actions.onNextLevel);
  bindClick('btn-clear-retry', actions.onRestartMission);
  bindClick('btn-clear-menu', actions.onBackToMenu);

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

    const inMission =
      state.mode === GAME_STATE.PLAYING ||
      state.mode === GAME_STATE.PAUSED ||
      state.mode === GAME_STATE.DETECTED ||
      state.mode === GAME_STATE.CLEAR;

    if (hudObjectivesEl) {
      const done = state.objectivesCollected || 0;
      const total = state.objectivesTotal || 0;
      hudObjectivesEl.textContent = state.exitUnlocked ? `EXIT OPEN` : `OBJ ${done}/${total}`;
      hudObjectivesEl.classList.toggle('is-complete', Boolean(state.exitUnlocked));
    }

    // Sync live detection meter bar
    const alertPct = Math.round(Math.min(1, Math.max(0, state.detectionLevel || 0)) * 100);
    if (hudAlertFillEl) {
      hudAlertFillEl.style.width = `${alertPct}%`;
      if (alertPct >= 65) {
        hudAlertFillEl.style.backgroundColor = '#f43f5e';
      } else if (alertPct >= 10) {
        hudAlertFillEl.style.backgroundColor = '#f59e0b';
      } else {
        hudAlertFillEl.style.backgroundColor = '#34d399';
      }
    }
    if (hudAlertLabelEl) {
      if (state.mode === GAME_STATE.DETECTED || alertPct >= 99) {
        hudAlertLabelEl.textContent = 'SPOTTED';
        hudAlertLabelEl.dataset.level = 'danger';
      } else if (alertPct >= 10) {
        hudAlertLabelEl.textContent = `ALERT ${alertPct}%`;
        hudAlertLabelEl.dataset.level = 'caution';
      } else {
        hudAlertLabelEl.textContent = 'CLEAR';
        hudAlertLabelEl.dataset.level = 'clear';
      }
    }

    if (detectedDetailEl && state.spottedBy) {
      detectedDetailEl.textContent = `${state.spottedBy} spotted you in ${level.code} (${level.name}). Watch the patrol direction and wait for the cone to turn away.`;
    }
    if (detectedTimeEl) {
      detectedTimeEl.textContent = `ELAPSED: ${state.elapsedTime.toFixed(1)}s`;
    }

    if (clearDetailEl) {
      clearDetailEl.textContent = `${level.code} (${level.name}) extracted cleanly without detection.`;
    }
    if (clearTimeEl) {
      clearTimeEl.textContent = `TIME: ${state.elapsedTime.toFixed(1)}s`;
    }
    if (nextLevelBtn) {
      const currentIdx = LEVELS.findIndex((l) => l.id === state.selectedLevelId);
      const hasNext = currentIdx >= 0 && currentIdx < LEVELS.length - 1;
      nextLevelBtn.style.display = hasNext ? '' : 'none';
    }

    show(menuScreen, state.mode === GAME_STATE.MENU);
    show(instructionsScreen, state.mode === GAME_STATE.INSTRUCTIONS);
    show(levelsScreen, state.mode === GAME_STATE.LEVEL_SELECT);
    show(pauseScreen, state.mode === GAME_STATE.PAUSED);
    show(detectedScreen, state.mode === GAME_STATE.DETECTED);
    show(clearScreen, state.mode === GAME_STATE.CLEAR);

    show(hudSectorEl, inMission);
    show(hudObjectivesEl, inMission);
    show(hudGameActionsEl, state.mode === GAME_STATE.PLAYING || state.mode === GAME_STATE.PAUSED);
    show(hudAlertMeterEl, inMission);
  }

  return {
    sync,
  };
}
