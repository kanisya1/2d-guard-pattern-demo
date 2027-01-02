import { GAME_CONFIG, GAME_STATE } from '../core/config.js';
import { LEVELS } from '../core/levels.js';
import { getSelectedLevel } from '../core/state.js';
import { getBestScore, isLevelCompleted, isLevelUnlocked } from '../core/progression.js';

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
  const hudTimerEl = document.getElementById('hud-timer');
  const hudScoreEl = document.getElementById('hud-score');
  const hudObjectivesEl = document.getElementById('hud-objectives');
  const hudAlertMeterEl = document.getElementById('hud-alert-meter');
  const hudAlertLabelEl = document.getElementById('hud-alert-label');
  const hudAlertFillEl = document.getElementById('hud-alert-fill');
  const hudStatusMsgEl = document.getElementById('hud-status-message');
  const hudSoundBtn = document.getElementById('btn-sound');
  const hudTutorialEl = document.getElementById('hud-tutorial');
  const hudTutorialTextEl = document.getElementById('hud-tutorial-text');

  const menuScreen = document.getElementById('screen-menu');
  const instructionsScreen = document.getElementById('screen-instructions');
  const levelsScreen = document.getElementById('screen-levels');
  const pauseScreen = document.getElementById('screen-pause');
  const detectedScreen = document.getElementById('screen-detected');
  const detectedDetailEl = document.getElementById('detected-detail');
  const detectedTimeEl = document.getElementById('detected-time');
  const timeoutScreen = document.getElementById('screen-timeout');
  const timeoutDetailEl = document.getElementById('timeout-detail');
  const timeoutMetaEl = document.getElementById('timeout-meta');
  const clearScreen = document.getElementById('screen-clear');
  const clearDetailEl = document.getElementById('clear-detail');
  const clearTimeEl = document.getElementById('clear-time');
  const nextLevelBtn = document.getElementById('btn-next-level');
  const victoryScreen = document.getElementById('screen-victory');
  const victorySummaryEl = document.getElementById('victory-score-summary');
  const victoryTotalEl = document.getElementById('victory-total');
  const scoreObjEl = document.getElementById('score-obj');
  const scoreExtEl = document.getElementById('score-ext');
  const scoreStealthEl = document.getElementById('score-stealth');
  const scoreSpeedEl = document.getElementById('score-speed');
  const scoreLevelEl = document.getElementById('score-level');

  const menuSelectedEl = document.getElementById('menu-selected-level');
  const menuLevelDiffEl = document.getElementById('menu-level-diff');
  const menuStatGuardsEl = document.getElementById('menu-stat-guards');
  const menuStatClearedEl = document.getElementById('menu-stat-cleared');
  const menuStatScoreEl = document.getElementById('menu-stat-score');
  const levelsSummaryEl = document.getElementById('levels-selected-summary');
  const pauseSectorEl = document.getElementById('pause-sector-label');
  const levelGridEl = document.getElementById('level-grid');
  const instructionsBackBtn = document.getElementById('btn-instructions-back');
  const instructionsStartBtn = document.getElementById('btn-instructions-start');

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
          <span class="level-status-pill" data-role="status"></span>
          <span class="level-diff">${level.difficulty}</span>
        </div>
        <h3 class="level-name">${level.name}</h3>
        <p class="level-brief">${level.brief}</p>
        <div class="level-meta">
          <span>GUARDS: ${level.guards}</span>
          <span data-role="meta-extra">${level.timeLimit ? `LIMIT: ${level.timeLimit}s` : `CAMERAS: ${level.cameras}`}</span>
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
      el.addEventListener('click', () => {
        if (typeof actions.onUiClick === 'function') actions.onUiClick();
        handler();
      });
    }
  }

  if (hudSoundBtn && typeof actions.onToggleSound === 'function') {
    hudSoundBtn.addEventListener('click', () => {
      const enabled = actions.onToggleSound();
      updateSoundButton(enabled);
    });
  }

  function updateSoundButton(enabled) {
    if (!hudSoundBtn) return;
    hudSoundBtn.textContent = enabled ? 'SFX ON' : 'MUTED';
    hudSoundBtn.setAttribute('aria-pressed', String(enabled));
    hudSoundBtn.classList.toggle('is-muted', !enabled);
  }

  // Main Menu buttons
  bindClick('btn-start-mission', actions.onStartMission);
  bindClick('btn-instructions', actions.onOpenInstructions);
  bindClick('btn-level-select', actions.onOpenLevelSelect);

  // Instructions buttons
  bindClick('btn-instructions-back', actions.onInstructionsBack);
  bindClick('btn-instructions-start', actions.onInstructionsPrimary);

  // Level Selection buttons
  bindClick('btn-levels-back', actions.onBackToMenu);
  bindClick('btn-deploy-level', actions.onStartMission);
  bindClick('btn-reset-progress', actions.onResetProgress);

  // In-game & Pause buttons
  bindClick('btn-hud-pause', actions.onTogglePause);
  bindClick('btn-hud-menu', actions.onBackToMenu);
  bindClick('btn-resume', actions.onTogglePause);
  bindClick('btn-pause-instructions', actions.onOpenInstructions);
  bindClick('btn-restart', actions.onRestartMission);
  bindClick('btn-pause-menu', actions.onBackToMenu);

  // Detected overlay buttons
  bindClick('btn-retry', actions.onRestartMission);
  bindClick('btn-detected-menu', actions.onBackToMenu);

  // Timeout overlay buttons
  bindClick('btn-timeout-retry', actions.onRestartMission);
  bindClick('btn-timeout-menu', actions.onBackToMenu);

  // Sector Clear overlay buttons
  bindClick('btn-next-level', actions.onNextLevel);
  bindClick('btn-clear-retry', actions.onRestartMission);
  bindClick('btn-clear-menu', actions.onBackToMenu);

  // Victory overlay buttons
  bindClick('btn-victory-replay', actions.onPlayAgain);
  bindClick('btn-victory-menu', actions.onBackToMenu);

  function sync(state) {
    const level = getSelectedLevel(state);

    if (statusEl) {
      statusEl.textContent = state.mode;
      statusEl.dataset.state = state.mode;
    }

    if (fpsEl) {
      fpsEl.textContent = `${state.fps} FPS`;
    }

    // Update active sector text & front dashboard telemetry
    const label = `${level.code} — ${level.name.toUpperCase()}`;
    if (menuSelectedEl) menuSelectedEl.textContent = label;
    if (menuLevelDiffEl) {
      menuLevelDiffEl.textContent = level.difficulty;
      menuLevelDiffEl.style.color = level.accent;
      menuLevelDiffEl.style.borderColor = level.accent;
    }
    if (menuStatGuardsEl) menuStatGuardsEl.textContent = String(level.guards);
    if (menuStatClearedEl) {
      const clearedCount = state.progression ? state.progression.completedIds.length : 0;
      menuStatClearedEl.textContent = `${clearedCount} / ${LEVELS.length}`;
    }
    if (menuStatScoreEl) {
      menuStatScoreEl.textContent = String(state.totalScore || 0);
    }
    if (levelsSummaryEl) {
      levelsSummaryEl.textContent = `Selected: ${level.code} — ${level.name}  •  TOTAL: ${state.totalScore || 0} PTS`;
    }
    if (pauseSectorEl) pauseSectorEl.textContent = `${level.code} — ${level.name}`;
    if (hudSectorEl) hudSectorEl.textContent = level.code;

    // Highlight selected level card and update locked/cleared/best score badges
    const prog = state.progression;
    for (const levelItem of LEVELS) {
      const btn = cardButtons.get(levelItem.id);
      if (!btn) continue;
      const unlocked = isLevelUnlocked(prog, levelItem.id);
      const completed = isLevelCompleted(prog, levelItem.id);
      const best = getBestScore(prog, levelItem.id);
      const selected = levelItem.id === state.selectedLevelId;

      btn.classList.toggle('is-selected', selected);
      btn.classList.toggle('is-locked', !unlocked);
      btn.disabled = !unlocked;
      btn.setAttribute('aria-pressed', String(selected));
      btn.title = unlocked ? levelItem.name : 'Complete previous sector to unlock';

      const statusPill = btn.querySelector('[data-role="status"]');
      if (statusPill) {
        if (!unlocked) {
          statusPill.textContent = 'LOCKED';
          statusPill.className = 'level-status-pill is-locked';
        } else if (completed) {
          statusPill.textContent = 'CLEARED';
          statusPill.className = 'level-status-pill is-cleared';
        } else {
          statusPill.textContent = '';
          statusPill.className = 'level-status-pill';
        }
      }

      const extraEl = btn.querySelector('[data-role="meta-extra"]');
      if (extraEl) {
        if (!unlocked) {
          extraEl.textContent = 'CLEAR PREV SECTOR';
        } else if (best > 0) {
          extraEl.textContent = `BEST: ${best} PTS`;
        } else {
          extraEl.textContent = levelItem.timeLimit
            ? `LIMIT: ${levelItem.timeLimit}s`
            : `CAMERAS: ${levelItem.cameras}`;
        }
      }
    }

    // Show/hide screens
    const show = (el, visible) => {
      if (el) el.classList.toggle('is-hidden', !visible);
    };

    const inMission =
      state.mode === GAME_STATE.PLAYING ||
      state.mode === GAME_STATE.PAUSED ||
      state.mode === GAME_STATE.CAUGHT ||
      state.mode === GAME_STATE.TIMEOUT ||
      state.mode === GAME_STATE.COMPLETED;

    if (hudTimerEl) {
      hudTimerEl.classList.toggle('is-hidden', !inMission);
      if (inMission) {
        const secs = state.hasTimer
          ? Math.max(0, Math.ceil(state.timeRemaining || 0))
          : Math.max(0, Math.floor(state.elapsedTime || 0));
        const mm = String(Math.floor(secs / 60)).padStart(2, '0');
        const ss = String(secs % 60).padStart(2, '0');
        hudTimerEl.textContent = `${mm}:${ss}`;
        hudTimerEl.classList.toggle('is-warning', state.hasTimer && secs <= 25 && secs > 10);
        hudTimerEl.classList.toggle('is-critical', state.hasTimer && secs <= 10);
      }
    }

    // Contextual live status message: Guard Nearby / Detected / Mission Completed / Objective Toast
    if (hudStatusMsgEl) {
      let msg = '';
      let tone = 'info';

      if (state.mode === GAME_STATE.CAUGHT) {
        msg = 'DETECTED — MISSION FAILED';
        tone = 'danger';
      } else if (state.mode === GAME_STATE.COMPLETED) {
        msg = 'MISSION COMPLETED';
        tone = 'success';
      } else if (state.mode === GAME_STATE.TIMEOUT) {
        msg = 'TIME EXPIRED';
        tone = 'warning';
      } else if (state.mode === GAME_STATE.PLAYING) {
        if (state.detectionLevel >= 0.45) {
          msg = 'DETECTED — BREAK LINE OF SIGHT';
          tone = 'danger';
        } else if (state.detectionLevel > 0.06) {
          msg = 'SPOTTED — TAKE COVER';
          tone = 'danger';
        } else if (state.statusToast && state.statusToast.timer > 0) {
          msg = state.statusToast.text;
          tone = state.statusToast.tone || 'info';
        } else if (state.guardNearby) {
          msg = 'GUARD NEARBY';
          tone = 'warning';
        }
      }

      hudStatusMsgEl.classList.toggle('is-hidden', !msg);
      if (msg) {
        hudStatusMsgEl.textContent = msg;
        hudStatusMsgEl.dataset.tone = tone;
      }
    }

    if (hudScoreEl) {
      hudScoreEl.textContent = `PTS ${state.score || 0}`;
    }

    if (hudObjectivesEl) {
      const done = state.objectivesCollected || 0;
      const total = state.objectivesTotal || 0;
      hudObjectivesEl.textContent = state.exitUnlocked ? `EXIT OPEN` : `OBJ ${done}/${total}`;
      hudObjectivesEl.classList.toggle('is-complete', Boolean(state.exitUnlocked));
    }

    // Dynamic tutorial instruction banner for Level 1 (Training Room)
    const showTutorial = state.mode === GAME_STATE.PLAYING && level.id === 'sec-01';
    if (hudTutorialEl && hudTutorialTextEl) {
      hudTutorialEl.classList.toggle('is-hidden', !showTutorial);
      if (showTutorial) {
        const isAlert = state.detectionLevel > 0.1;
        hudTutorialEl.classList.toggle('is-alert', isAlert);
        if (isAlert) {
          hudTutorialTextEl.textContent =
            'ALERT! Step back behind a solid wall to break the guard’s line of sight.';
        } else if (state.exitUnlocked) {
          hudTutorialTextEl.textContent =
            'KEYCARD secured (+100 PTS)! The blast door is open — head into the green EXIT pad.';
        } else if (state.entities.player && state.entities.player.x > 400) {
          hudTutorialTextEl.textContent =
            'Watch the guard’s arrow and wait until the cone turns away, then cross to the KEYCARD.';
        } else {
          hudTutorialTextEl.textContent =
            'Use WASD or Arrow keys to move (hold Shift to sneak). Wait behind cover and watch the guard.';
        }
      }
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
      if (state.mode === GAME_STATE.CAUGHT || alertPct >= 99) {
        hudAlertLabelEl.textContent = 'CAUGHT';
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
      detectedDetailEl.textContent = `${state.spottedBy} caught you in ${level.code} (${level.name}). Study the patrol route and stay behind cover.`;
    }
    if (detectedTimeEl) {
      detectedTimeEl.textContent = `TIME: ${state.elapsedTime.toFixed(1)}s  •  OBJ: ${state.objectivesCollected || 0}/${state.objectivesTotal || 0}`;
    }

    if (clearDetailEl) {
      clearDetailEl.textContent = `${level.code} (${level.name}) completed!`;
    }
    if (state.scoreBreakdown) {
      if (scoreObjEl) scoreObjEl.textContent = `+${state.scoreBreakdown.objectiveScore}`;
      if (scoreExtEl) scoreExtEl.textContent = `+${state.scoreBreakdown.extractionBonus}`;
      if (scoreStealthEl) scoreStealthEl.textContent = `+${state.scoreBreakdown.stealthBonus}`;
      if (scoreSpeedEl) scoreSpeedEl.textContent = `+${state.scoreBreakdown.speedBonus}`;
      if (scoreLevelEl) scoreLevelEl.textContent = `${state.scoreBreakdown.levelTotal} PTS`;
    }
    if (clearTimeEl) {
      clearTimeEl.textContent = `TIME: ${state.elapsedTime.toFixed(1)}s  •  TOTAL: ${state.totalScore || 0} PTS`;
    }
    if (nextLevelBtn) {
      const currentIdx = LEVELS.findIndex((l) => l.id === state.selectedLevelId);
      const hasNext = currentIdx >= 0 && currentIdx < LEVELS.length - 1;
      nextLevelBtn.textContent = hasNext ? 'Continue' : 'View Victory';
      nextLevelBtn.style.display = '';
    }

    if (victorySummaryEl) {
      victorySummaryEl.innerHTML = LEVELS.map((lvl) => {
        const best = getBestScore(prog, lvl.id);
        return `<div class="score-row"><span>${lvl.code} &mdash; ${lvl.name}</span><strong>${best} PTS</strong></div>`;
      }).join('');
    }
    if (victoryTotalEl) {
      victoryTotalEl.textContent = `FINAL SCORE: ${state.totalScore || 0} PTS`;
    }

    if (timeoutDetailEl) {
      timeoutDetailEl.textContent = `Time ran out in ${level.code} (${level.name}) before you reached the exit.`;
    }
    if (timeoutMetaEl) {
      timeoutMetaEl.textContent = `OBJECTIVES: ${state.objectivesCollected || 0}/${state.objectivesTotal || 0}  •  SCORE: ${state.score || 0} PTS`;
    }

    const fromPause = state.returnToMode === GAME_STATE.PAUSED;
    if (instructionsBackBtn) {
      instructionsBackBtn.innerHTML = fromPause ? '&larr; Pause' : '&larr; Menu';
    }
    if (instructionsStartBtn) {
      instructionsStartBtn.textContent = fromPause ? 'Return to Mission' : 'Start Mission';
    }

    show(menuScreen, state.mode === GAME_STATE.MENU);
    show(instructionsScreen, state.mode === GAME_STATE.INSTRUCTIONS);
    show(levelsScreen, state.mode === GAME_STATE.LEVEL_SELECT);
    show(pauseScreen, state.mode === GAME_STATE.PAUSED);
    show(detectedScreen, state.mode === GAME_STATE.CAUGHT);
    show(timeoutScreen, state.mode === GAME_STATE.TIMEOUT);
    show(clearScreen, state.mode === GAME_STATE.COMPLETED);
    show(victoryScreen, state.mode === GAME_STATE.VICTORY);

    show(hudSectorEl, inMission);
    show(hudScoreEl, inMission);
    show(hudObjectivesEl, inMission);
    show(hudGameActionsEl, state.mode === GAME_STATE.PLAYING || state.mode === GAME_STATE.PAUSED);
    show(hudAlertMeterEl, inMission);
  }

  return {
    sync,
    updateSoundButton,
  };
}
