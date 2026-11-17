// ============================================================================
// src/eventPlanner_ui.js
// Universal Global Event Planner Modal & Per-Tab Status Banners Controller
// ============================================================================

import {
  TYPE_BERRY_LIST,
  BERRY_TO_TYPE,
  TYPE_TO_BERRY,
  BERRY_TO_EMOJI,
  SKILL_EFFECT_OPTIONS,
  SKILL_EFFECT_SHORT_LABELS,
  createEmptyRule,
  createDefaultEventConfig,
  normalizeEventConfig,
  isEventActive,
  getEventPresetDisplayName,
  getEventSummaryBadges,
  loadSavedEventPresets,
  saveCustomEventPreset,
  deleteCustomEventPreset,
  buildPresetEventConfig,
  getGlobalEventConfig,
  setGlobalEventConfig,
  getTabEventOverrides,
  isTabEventEnabled,
  setTabEventEnabled,
  getEffectiveEventConfigForTab,
  subscribeGlobalEventChanges,
  notifyGlobalEventChanges,
  saveGlobalEventState,
  loadGlobalEventState,
  EVENT_TAB_KEYS
} from './eventPlanner.js?v=92';

import {
  pushStateToServer,
  currentIsland,
  ISLAND_DB
} from './state.js?v=92';
import { renderIcon } from './icons.js?v=92';

let modalInitialized = false;
let activeModalTabContext = 'dashboard';

export const TAB_LABELS = {
  dashboard: 'Visual Dashboard',
  evaluator: 'Import Evaluator',
  comparison: 'Production Comparison',
  teamAnalysis: 'Team Analysis'
};

/**
 * Initializes the Global Event Planner UI, attaching window helpers and event listeners.
 */
export function initGlobalEventPlannerUI() {
  loadGlobalEventState();

  // Expose global window helpers for inline onclick handlers
  window.openEventPlannerModal = openEventPlannerModal;
  window.closeEventPlannerModal = closeEventPlannerModal;
  window.setTabEventEnabled = (tabKey, enabled) => {
    setTabEventEnabled(tabKey, enabled);
    renderAllEventStatusBanners();
    notifyGlobalEventChanges({ source: 'tabToggle', tabKey });
  };
  window.toggleTabEvent = (tabKey) => {
    const cur = isTabEventEnabled(tabKey);
    window.setTabEventEnabled(tabKey, !cur);
  };

  // Wire header button
  const headerBtn = document.getElementById('open-event-modal-btn');
  if (headerBtn) {
    headerBtn.addEventListener('click', () => openEventPlannerModal(activeModalTabContext));
  }

  // Mobile more modal event button if present
  const mobEventBtn = document.getElementById('mobile-open-event-btn');
  if (mobEventBtn) {
    mobEventBtn.addEventListener('click', () => {
      if (typeof window.closeMobileMoreModal === 'function') window.closeMobileMoreModal();
      openEventPlannerModal(activeModalTabContext);
    });
  }

  // Close modal events
  const closeBtn = document.getElementById('global-event-modal-close');
  if (closeBtn) closeBtn.addEventListener('click', closeEventPlannerModal);

  const overlay = document.getElementById('global-event-modal-overlay');
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeEventPlannerModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modal = document.getElementById('global-event-modal');
      if (modal && modal.style.display !== 'none' && !modal.classList.contains('hidden')) {
        closeEventPlannerModal();
      }
    }
  });

  // Track active tab context to open modal in context
  const navTabs = document.querySelectorAll('.app-nav .tab-btn');
  navTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.target || '';
      if (target === 'dashboard-tab') activeModalTabContext = 'dashboard';
      else if (target === 'evaluator-tab') activeModalTabContext = 'evaluator';
      else if (target === 'comparison-tab') activeModalTabContext = 'comparison';
      else if (target === 'team-analysis-tab') activeModalTabContext = 'teamAnalysis';
    });
  });

  // Subscribe to changes to keep header button and banners synced
  subscribeGlobalEventChanges(() => {
    renderHeaderEventButton();
    renderAllEventStatusBanners();
  });

  renderHeaderEventButton();
  renderAllEventStatusBanners();
  modalInitialized = true;
}

/**
 * Updates the global app header event button with active event styling and summary badge.
 */
export function renderHeaderEventButton() {
  const headerBtn = document.getElementById('open-event-modal-btn');
  const badgeEl = document.getElementById('header-event-badge');
  const cfg = getGlobalEventConfig();
  const active = isEventActive(cfg);

  if (headerBtn) {
    if (active) {
      headerBtn.classList.add('event-active');
      const presetName = getEventPresetDisplayName(cfg);
      headerBtn.title = `Active Event: ${presetName} (Click to Configure)`;
    } else {
      headerBtn.classList.remove('event-active');
      headerBtn.title = 'Event Bonus & Weekly Planner';
    }
  }

  if (badgeEl) {
    if (active) {
      badgeEl.style.display = 'inline-block';
      badgeEl.textContent = 'ON';
    } else {
      badgeEl.style.display = 'none';
      badgeEl.textContent = '';
    }
  }

  // Also sync mobile pill if present
  const mobPill = document.getElementById('mobile-event-status-pill');
  if (mobPill) {
    if (active) {
      mobPill.style.display = 'inline-flex';
      mobPill.classList.add('active');
      mobPill.textContent = 'Event ON';
    } else {
      mobPill.style.display = 'none';
      mobPill.classList.remove('active');
    }
  }
}

/**
 * Renders all 4 per-tab Event Status Banners.
 */
export function renderAllEventStatusBanners() {
  EVENT_TAB_KEYS.forEach(tabKey => {
    const bannerEl = document.getElementById(`${tabKey}-event-banner`);
    if (bannerEl) {
      renderEventBannerForTab(tabKey, bannerEl);
    }
  });
}

/**
 * Renders the Event Status Banner for a specific tab.
 */
export function renderEventBannerForTab(tabKey, bannerEl) {
  if (!bannerEl) return;
  const cfg = getGlobalEventConfig();
  const active = isEventActive(cfg);

  if (!active) {
    bannerEl.style.display = 'none';
    bannerEl.innerHTML = '';
    bannerEl.className = 'tab-event-status-banner hidden';
    return;
  }

  bannerEl.style.display = 'flex';
  const isEnabled = isTabEventEnabled(tabKey);
  const presetName = getEventPresetDisplayName(cfg);
  const chips = getEventSummaryBadges(cfg);
  const tabLabel = TAB_LABELS[tabKey] || tabKey;

  if (isEnabled) {
    bannerEl.className = 'tab-event-status-banner active-state';
    bannerEl.innerHTML = `
      <div class="ev-banner-left">
        <div class="ev-banner-badge" onclick="window.openEventPlannerModal('${tabKey}')" role="button" title="Event simulation active. Click to configure.">
          ${renderIcon('sparkles', { size: 14, className: 'icon-purple mr-1.5' })}
          <span class="ev-badge-label">EVENT:</span>
          <span class="ev-badge-name">${presetName}</span>
        </div>
        <div class="ev-banner-chips-wrap">
          ${chips.length > 0
            ? chips.map(c => `<span class="ev-chip ${c.cls || ''}">${c.text}</span>`).join('')
            : '<span class="ev-chip ev-chip-muted">Default event rules active</span>'}
        </div>
      </div>
      <div class="ev-banner-actions">
        <div class="ev-segmented-toggle" title="Toggle event simulation on ${tabLabel}">
          <button type="button" class="ev-seg-btn active" onclick="window.setTabEventEnabled('${tabKey}', true)">Event Applied</button>
          <button type="button" class="ev-seg-btn" onclick="window.setTabEventEnabled('${tabKey}', false)">Show Baseline</button>
        </div>
        <button type="button" class="ev-banner-config-btn" onclick="window.openEventPlannerModal('${tabKey}')" title="Configure Global Event Rules">
          ${renderIcon('sliders', { size: 13, className: 'w-3.5 h-3.5 mr-1' })}
          <span>Rules</span>
        </button>
      </div>
    `;
  } else {
    bannerEl.className = 'tab-event-status-banner paused-state';
    bannerEl.innerHTML = `
      <div class="ev-banner-left">
        <div class="ev-banner-badge paused" onclick="window.openEventPlannerModal('${tabKey}')" role="button" title="Viewing standard baseline. Click to configure event.">
          ${renderIcon('clock', { size: 14, className: 'text-slate-400 mr-1.5' })}
          <span class="ev-badge-label">BASELINE VIEW:</span>
          <span class="ev-badge-paused-text">${presetName} paused on this view</span>
        </div>
      </div>
      <div class="ev-banner-actions">
        <button type="button" class="ev-banner-apply-btn" onclick="window.setTabEventEnabled('${tabKey}', true)">
          ${renderIcon('check', { size: 13, className: 'w-3.5 h-3.5 mr-1' })}
          <span>Apply Event</span>
        </button>
        <button type="button" class="ev-banner-config-btn" onclick="window.openEventPlannerModal('${tabKey}')" title="Configure Global Event Rules">
          ${renderIcon('sliders', { size: 13, className: 'w-3.5 h-3.5 mr-1' })}
          <span>Rules</span>
        </button>
      </div>
    `;
  }
}

/**
 * Opens the Global Event Planner modal and renders its controls.
 */
export function openEventPlannerModal(sourceTabKey = 'dashboard') {
  activeModalTabContext = sourceTabKey;
  const modal = document.getElementById('global-event-modal');
  if (!modal) return;

  renderModalBody();
  modal.style.display = 'flex';
  modal.classList.remove('hidden');
}

/**
 * Closes the Global Event Planner modal.
 */
export function closeEventPlannerModal() {
  const modal = document.getElementById('global-event-modal');
  if (!modal) return;
  modal.style.display = 'none';
  modal.classList.add('hidden');
}

/**
 * Re-renders the entire body of the Global Event Modal based on live state.
 */
function renderModalBody() {
  const cfg = getGlobalEventConfig();
  const overrides = getTabEventOverrides();
  const savedPresets = loadSavedEventPresets();

  // 1. Preset Dropdown
  const presetSelect = document.getElementById('modal-event-preset-select');
  if (presetSelect) {
    let html = `
      <option value="standard" ${cfg.presetId === 'standard' ? 'selected' : ''}>Standard Week (No Event)</option>
      <option value="type_spotlight" ${cfg.presetId === 'type_spotlight' ? 'selected' : ''}>Type Spotlight Event (Halloween / Type Week)</option>
      <option value="cooking_week" ${cfg.presetId === 'cooking_week' ? 'selected' : ''}>Cooking Week (Packed Portions)</option>
      <option value="all_skill_week" ${cfg.presetId === 'all_skill_week' ? 'selected' : ''}>Collaboration / All-Skill Week</option>
      <option value="custom" ${cfg.presetId === 'custom' ? 'selected' : ''}>Custom Event Builder</option>
    `;
    if (savedPresets.length > 0) {
      html += `<optgroup label="Saved Custom Presets">`;
      savedPresets.forEach(p => {
        const val = `saved:${p.id}`;
        html += `<option value="${val}" ${cfg.presetId === val ? 'selected' : ''}>${p.name}</option>`;
      });
      html += `</optgroup>`;
    }
    presetSelect.innerHTML = html;
    presetSelect.onchange = (e) => handlePresetSelection(e.target.value);
  }

  // 2. Preset summary chip preview in modal header
  const summaryStrip = document.getElementById('modal-event-summary-strip');
  if (summaryStrip) {
    const chips = getEventSummaryBadges(cfg);
    if (chips.length > 0) {
      summaryStrip.innerHTML = chips.map(c => `<span class="ev-chip ${c.cls || ''}">${c.text}</span>`).join('');
    } else {
      summaryStrip.innerHTML = `<span class="ev-chip-muted">Standard baseline (no event modifiers active)</span>`;
    }
  }

  // 3. Reset Button
  const resetBtn = document.getElementById('modal-event-reset-btn');
  if (resetBtn) {
    resetBtn.style.display = isEventActive(cfg) ? 'inline-flex' : 'none';
    resetBtn.onclick = () => {
      const standardCfg = createDefaultEventConfig();
      setGlobalEventConfig(standardCfg);
      renderModalBody();
      notifyGlobalEventChanges({ source: 'reset' });
    };
  }

  // 4. Per-Tab Scope Toggles Bar (Compact inline segmented chips)
  const scopeToggles = document.getElementById('modal-event-scope-toggles');
  if (scopeToggles) {
    scopeToggles.innerHTML = EVENT_TAB_KEYS.map(k => {
      const isEnabled = overrides[k] !== false;
      const isCurrentContext = k === activeModalTabContext;
      return `
        <button type="button" class="modal-scope-chip ${isEnabled ? 'active' : 'paused'} ${isCurrentContext ? 'scope-focus' : ''}" 
                data-tab="${k}"
                onclick="window.toggleTabEventScope('${k}')" 
                title="${isEnabled ? 'Active' : 'Paused'} on ${TAB_LABELS[k]} (click to toggle)">
          <span class="scope-dot ${isEnabled ? 'dot-active' : 'dot-inactive'}"></span>
          <span class="scope-name">${TAB_LABELS[k]}</span>
          <span class="scope-status ${isEnabled ? 'on' : 'off'}">${isEnabled ? 'Active' : 'Paused'}</span>
        </button>
      `;
    }).join('');
  }

  window.toggleTabEventScope = (tabKey) => {
    const cur = isTabEventEnabled(tabKey);
    setTabEventEnabled(tabKey, !cur);
    renderModalBody();
    notifyGlobalEventChanges({ source: 'scopeToggle', tabKey });
  };

  window.handleScopeCheckboxChange = (tabKey, checked) => {
    setTabEventEnabled(tabKey, checked);
    renderModalBody();
    notifyGlobalEventChanges({ source: 'scopeToggle', tabKey });
  };

  // 5. Spotlight Types Strip (if Type Spotlight)
  const spotlightContainer = document.getElementById('modal-event-spotlight-bar');
  const spotlightStrip = document.getElementById('modal-event-spotlight-strip');
  if (spotlightContainer && spotlightStrip) {
    if (cfg.presetId === 'type_spotlight') {
      spotlightContainer.style.display = 'flex';
      const selected = cfg.spotlightTypes || ['Ghost'];
      spotlightStrip.innerHTML = TYPE_BERRY_LIST.map(item => {
        const isSel = selected.includes(item.type);
        return `
          <button type="button" class="event-type-chip ${isSel ? 'active' : ''}" data-type="${item.type}" onclick="window.toggleSpotlightType('${item.type}')">
            <img src="assets/berries/${item.berry.toLowerCase()}.png" class="event-chip-berry-img" alt="${item.berry}">
            <span>${item.type}</span>
          </button>
        `;
      }).join('');
    } else {
      spotlightContainer.style.display = 'none';
      spotlightStrip.innerHTML = '';
    }
  }

  window.toggleSpotlightType = (typeName) => {
    const cur = [...(cfg.spotlightTypes || ['Ghost'])];
    const idx = cur.indexOf(typeName);
    if (idx >= 0) {
      if (cur.length > 1) cur.splice(idx, 1);
    } else {
      cur.push(typeName);
    }
    cfg.spotlightTypes = cur;
    const updated = buildPresetEventConfig('type_spotlight', cfg, loadSavedEventPresets());
    setGlobalEventConfig(updated);
    renderModalBody();
    notifyGlobalEventChanges({ source: 'spotlightType' });
  };

  // 6. Targeted Helper Rules List
  renderRulesList(cfg);

  // 7. Custom Preset Save / Delete Controls
  const presetNameInput = document.getElementById('modal-custom-preset-name');
  const savePresetBtn = document.getElementById('modal-save-preset-btn');
  const deletePresetBtn = document.getElementById('modal-delete-preset-btn');

  if (savePresetBtn && presetNameInput) {
    savePresetBtn.onclick = () => {
      const name = (presetNameInput.value || '').trim();
      if (!name) return;
      const saved = saveCustomEventPreset(name, cfg);
      cfg.presetId = `saved:${saved.id}`;
      setGlobalEventConfig(cfg);
      presetNameInput.value = '';
      renderModalBody();
      notifyGlobalEventChanges({ source: 'savePreset' });
    };
  }

  if (deletePresetBtn) {
    const isSaved = (cfg.presetId || '').startsWith('saved:');
    deletePresetBtn.style.display = isSaved ? 'inline-flex' : 'none';
    deletePresetBtn.onclick = () => {
      const cleanId = cfg.presetId.slice('saved:'.length);
      deleteCustomEventPreset(cleanId);
      cfg.presetId = 'custom';
      setGlobalEventConfig(cfg);
      renderModalBody();
      notifyGlobalEventChanges({ source: 'deletePreset' });
    };
  }

  // 8. Custom Favorite Berry Override Controls
  renderBerryOverrideControls(cfg);

  // 9. Cooking & Dish Controls
  renderCookingControls(cfg);
}

/**
 * Handles preset dropdown selection.
 */
function handlePresetSelection(presetId) {
  const currentCfg = getGlobalEventConfig();
  const nextCfg = buildPresetEventConfig(presetId, currentCfg, loadSavedEventPresets());
  setGlobalEventConfig(nextCfg);
  renderModalBody();
  notifyGlobalEventChanges({ source: 'presetSelect', presetId });
}

/**
 * Renders the list of targeted helper rules.
 */
function renderRulesList(cfg) {
  const container = document.getElementById('modal-event-rules-list');
  const addBtn = document.getElementById('modal-event-add-rule-btn');
  if (!container) return;

  if (addBtn) {
    addBtn.onclick = () => {
      cfg.rules.push(createEmptyRule({
        targetMode: 'all',
        extraIngDrop: 1,
        skillTriggerMult: 1.25,
        skillLevelBoost: 0
      }));
      cfg.presetId = 'custom';
      setGlobalEventConfig(cfg);
      renderModalBody();
      notifyGlobalEventChanges({ source: 'addRule' });
    };
  }

  if (!cfg.rules || cfg.rules.length === 0) {
    container.innerHTML = `
      <div class="event-no-rules-card">
        <span>No targeted helper bonus rules defined. Click "Add Rule" above to create one.</span>
      </div>
    `;
    return;
  }

  container.innerHTML = cfg.rules.map((rule, idx) => `
    <div class="event-rule-card ${rule.enabled ? '' : 'disabled'}" data-rule-idx="${idx}">
      <div class="event-rule-top">
        <label class="event-rule-toggle">
          <input type="checkbox" ${rule.enabled ? 'checked' : ''} onchange="window.updateRuleField(${idx}, 'enabled', this.checked)" />
          <span class="event-rule-idx-badge">Rule #${idx + 1}</span>
        </label>
        <button type="button" class="event-rule-del-btn" onclick="window.deleteRule(${idx})" title="Remove Rule">
          ${renderIcon('trash2', { size: 14, className: 'w-3.5 h-3.5' })}
        </button>
      </div>

      <div class="event-rule-grid">
        <div class="event-field-group">
          <label>Target Filter:</label>
          <select class="team-select" onchange="window.updateRuleTargetMode(${idx}, this.value)">
            <option value="all" ${rule.targetMode === 'all' ? 'selected' : ''}>All Pokémon</option>
            <option value="berry_type" ${rule.targetMode === 'berry_type' ? 'selected' : ''}>By Berry / Type</option>
            <option value="specialty" ${rule.targetMode === 'specialty' ? 'selected' : ''}>By Specialty</option>
            <option value="skill_effect" ${rule.targetMode === 'skill_effect' ? 'selected' : ''}>By Main Skill Effect</option>
          </select>
        </div>

        ${renderRuleTargetDetails(rule, idx)}

        <div class="event-modifiers-subgrid">
          <div class="event-field-group">
            <label>Extra Ing Drop:</label>
            <div class="toggle-group mini-toggles">
              <button type="button" class="toggle-btn ${rule.extraIngDrop === 0 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'extraIngDrop', 0)">+0</button>
              <button type="button" class="toggle-btn ${rule.extraIngDrop === 1 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'extraIngDrop', 1)">+1</button>
              <button type="button" class="toggle-btn ${rule.extraIngDrop === 2 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'extraIngDrop', 2)">+2</button>
            </div>
          </div>

          <div class="event-field-group">
            <label>Skill Trigger Rate:</label>
            <div class="toggle-group mini-toggles">
              <button type="button" class="toggle-btn ${rule.skillTriggerMult === 1.0 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'skillTriggerMult', 1.0)">1.0x</button>
              <button type="button" class="toggle-btn ${rule.skillTriggerMult === 1.25 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'skillTriggerMult', 1.25)">1.25x</button>
              <button type="button" class="toggle-btn ${rule.skillTriggerMult === 1.5 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'skillTriggerMult', 1.5)">1.5x</button>
            </div>
          </div>

          <div class="event-field-group">
            <label>Skill Level Boost:</label>
            <div class="toggle-group mini-toggles">
              <button type="button" class="toggle-btn ${rule.skillLevelBoost === 0 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'skillLevelBoost', 0)">+0</button>
              <button type="button" class="toggle-btn ${rule.skillLevelBoost === 1 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'skillLevelBoost', 1)">+1</button>
              <button type="button" class="toggle-btn ${rule.skillLevelBoost === 2 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'skillLevelBoost', 2)">+2</button>
              <button type="button" class="toggle-btn ${rule.skillLevelBoost === 3 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'skillLevelBoost', 3)">+3</button>
            </div>
            <div class="event-sub-caption" style="margin-top:2px; font-size:0.7rem; color:#64748b;">Capped at natural max level (Lv. 6 / Lv. 7)</div>
          </div>

          <div class="event-field-group">
            <label>Skill Effect Output:</label>
            <div style="display:flex; gap:4px; align-items:center;">
              <div class="toggle-group mini-toggles" style="flex:1;">
                <button type="button" class="toggle-btn ${rule.skillEffectMult === 1.0 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'skillEffectMult', 1.0)">1.0x</button>
                <button type="button" class="toggle-btn ${rule.skillEffectMult === 1.25 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'skillEffectMult', 1.25)">1.25x</button>
                <button type="button" class="toggle-btn ${rule.skillEffectMult === 1.5 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'skillEffectMult', 1.5)">1.5x</button>
                <button type="button" class="toggle-btn ${rule.skillEffectMult === 2.0 ? 'active' : ''}" onclick="window.updateRuleField(${idx}, 'skillEffectMult', 2.0)">2.0x</button>
              </div>
              <select class="team-select" style="width:110px; font-size:0.75rem;" onchange="window.updateRuleField(${idx}, 'skillEffectTarget', this.value)">
                <option value="ingredients" ${rule.skillEffectTarget === 'ingredients' ? 'selected' : ''}>Ing Skills</option>
                <option value="energy" ${rule.skillEffectTarget === 'energy' ? 'selected' : ''}>Energy Skills</option>
                <option value="berries" ${rule.skillEffectTarget === 'berries' ? 'selected' : ''}>Berry Skills</option>
                <option value="strength" ${rule.skillEffectTarget === 'strength' ? 'selected' : ''}>Str Skills</option>
                <option value="all" ${rule.skillEffectTarget === 'all' ? 'selected' : ''}>All Skills</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  `).join('');

  window.updateRuleField = (ruleIdx, field, val) => {
    if (!cfg.rules[ruleIdx]) return;
    cfg.rules[ruleIdx][field] = val;
    cfg.presetId = 'custom';
    setGlobalEventConfig(cfg);
    renderModalBody();
    notifyGlobalEventChanges({ source: 'updateRuleField' });
  };

  window.updateRuleTargetMode = (ruleIdx, mode) => {
    if (!cfg.rules[ruleIdx]) return;
    cfg.rules[ruleIdx].targetMode = mode;
    if (mode === 'berry_type' && (!cfg.rules[ruleIdx].berries || cfg.rules[ruleIdx].berries.length === 0)) {
      cfg.rules[ruleIdx].berries = ['Bluk'];
    }
    if (mode === 'specialty' && (!cfg.rules[ruleIdx].specialties || cfg.rules[ruleIdx].specialties.length === 0)) {
      cfg.rules[ruleIdx].specialties = ['Ingredients'];
    }
    if (mode === 'skill_effect' && (!cfg.rules[ruleIdx].skillEffects || cfg.rules[ruleIdx].skillEffects.length === 0)) {
      cfg.rules[ruleIdx].skillEffects = ['ingredients'];
    }
    cfg.presetId = 'custom';
    setGlobalEventConfig(cfg);
    renderModalBody();
    notifyGlobalEventChanges({ source: 'updateRuleTargetMode' });
  };

  window.deleteRule = (ruleIdx) => {
    cfg.rules.splice(ruleIdx, 1);
    cfg.presetId = 'custom';
    setGlobalEventConfig(cfg);
    renderModalBody();
    notifyGlobalEventChanges({ source: 'deleteRule' });
  };
}

function renderRuleTargetDetails(rule, ruleIdx) {
  if (rule.targetMode === 'berry_type') {
    const sel = rule.berries || [];
    return `
      <div class="event-field-group">
        <label>Target Types/Berries:</label>
        <div class="event-type-chip-grid">
          ${TYPE_BERRY_LIST.map(item => {
            const isSel = sel.includes(item.berry);
            return `
              <button type="button" class="event-type-chip ${isSel ? 'active' : ''}" onclick="window.toggleRuleBerry(${ruleIdx}, '${item.berry}')">
                <img src="assets/berries/${item.berry.toLowerCase()}.png" class="event-chip-berry-img" alt="${item.berry}">
                <span>${item.type}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  if (rule.targetMode === 'specialty') {
    const sel = rule.specialties || [];
    const specs = [
      { id: 'Berries', icon: renderIcon('cherry', { size: 13, className: 'w-3.5 h-3.5 icon-rose mr-1' }), label: 'Berries' },
      { id: 'Ingredients', icon: renderIcon('utensilsCrossed', { size: 13, className: 'w-3.5 h-3.5 icon-emerald mr-1' }), label: 'Ingredients' },
      { id: 'Skills', icon: renderIcon('orbit', { size: 13, className: 'w-3.5 h-3.5 icon-purple mr-1' }), label: 'Skills' }
    ];
    return `
      <div class="event-field-group">
        <label>Target Specialties:</label>
        <div style="display:flex; gap:6px;">
          ${specs.map(s => {
            const isSel = sel.includes(s.id);
            return `
              <button type="button" class="team-pill-btn ${isSel ? 'active' : ''}" onclick="window.toggleRuleSpecialty(${ruleIdx}, '${s.id}')">
                ${s.icon}<span>${s.label}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  if (rule.targetMode === 'skill_effect') {
    const sel = rule.skillEffects || ['ingredients'];
    return `
      <div class="event-field-group">
        <label>Target Skill Effects:</label>
        <div class="event-type-chip-grid">
          ${SKILL_EFFECT_OPTIONS.map(opt => {
            const isSel = sel.includes(opt.id);
            return `
              <button type="button" class="event-type-chip ${isSel ? 'active' : ''}" onclick="window.toggleRuleSkillEffect(${ruleIdx}, '${opt.id}')">
                <span>${opt.label}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  return '';
}

if (typeof window !== 'undefined') {
  window.toggleRuleBerry = (ruleIdx, berryName) => {
    const cfg = getGlobalEventConfig();
    if (!cfg.rules[ruleIdx]) return;
    const list = [...(cfg.rules[ruleIdx].berries || [])];
    const idx = list.indexOf(berryName);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(berryName);
    cfg.rules[ruleIdx].berries = list;
    cfg.presetId = 'custom';
    setGlobalEventConfig(cfg);
    renderModalBody();
    notifyGlobalEventChanges({ source: 'toggleRuleBerry' });
  };

  window.toggleRuleSpecialty = (ruleIdx, specId) => {
    const cfg = getGlobalEventConfig();
    if (!cfg.rules[ruleIdx]) return;
    const list = [...(cfg.rules[ruleIdx].specialties || [])];
    const idx = list.indexOf(specId);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(specId);
    cfg.rules[ruleIdx].specialties = list;
    cfg.presetId = 'custom';
    setGlobalEventConfig(cfg);
    renderModalBody();
    notifyGlobalEventChanges({ source: 'toggleRuleSpecialty' });
  };

  window.toggleRuleSkillEffect = (ruleIdx, effectId) => {
    const cfg = getGlobalEventConfig();
    if (!cfg.rules[ruleIdx]) return;
    const list = [...(cfg.rules[ruleIdx].skillEffects || [])];
    const idx = list.indexOf(effectId);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(effectId);
    cfg.rules[ruleIdx].skillEffects = list;
    cfg.presetId = 'custom';
    setGlobalEventConfig(cfg);
    renderModalBody();
    notifyGlobalEventChanges({ source: 'toggleRuleSkillEffect' });
  };
}

/**
 * Renders berry override controls.
 */
function renderBerryOverrideControls(cfg) {
  const toggleBtn = document.getElementById('modal-berry-pin-toggle');
  const clearBtn = document.getElementById('modal-berry-pin-clear');
  const bodyEl = document.getElementById('modal-berry-pin-body');
  if (!bodyEl) return;

  const ov = cfg.berryOverride || { enabled: false, useExpertSlots: false, pinnedBerries: [] };

  if (toggleBtn) {
    toggleBtn.className = `team-pill-btn ${ov.enabled ? 'active' : ''}`;
    toggleBtn.textContent = ov.enabled ? 'Pinning Active' : 'Pin Berries';
    toggleBtn.onclick = () => {
      ov.enabled = !ov.enabled;
      if (ov.enabled && (!ov.pinnedBerries || ov.pinnedBerries.length === 0)) {
        ov.pinnedBerries = ['Bluk'];
      }
      cfg.presetId = 'custom';
      setGlobalEventConfig(cfg);
      renderModalBody();
      notifyGlobalEventChanges({ source: 'toggleBerryPin' });
    };
  }

  if (clearBtn) {
    clearBtn.onclick = () => {
      ov.enabled = false;
      ov.pinnedBerries = [];
      ov.expertMainBerry = '';
      ov.expertSubBerries = [];
      cfg.presetId = 'custom';
      setGlobalEventConfig(cfg);
      renderModalBody();
      notifyGlobalEventChanges({ source: 'clearBerryPin' });
    };
  }

  if (!ov.enabled) {
    bodyEl.innerHTML = `<span class="event-sub-caption" style="display:block; padding:4px 0;">Island baseline favorite berries apply. Click "Pin Berries" to override favorites globally.</span>`;
    return;
  }

  let html = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; gap:8px;">
      <span class="event-sub-caption">Select Favorite Berries (click icon):</span>
      <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.72rem; cursor:pointer; font-weight:600; color:#475569;">
        <input type="checkbox" ${ov.useExpertSlots ? 'checked' : ''} onchange="window.toggleExpertBerryMode(this.checked)" />
        <span>Expert Mode (2.4x / 2.0x)</span>
      </label>
    </div>
  `;

  if (ov.useExpertSlots) {
    html += `
      <div style="display:flex; align-items:center; gap:12px; margin-bottom:8px; flex-wrap:wrap; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:6px 10px;">
        <div style="display:flex; align-items:center; gap:6px;">
          <label style="font-size:0.72rem; font-weight:bold; color:#d97706;">Main (2.4x):</label>
          <select class="team-select" style="font-size:0.75rem; padding:2px 6px;" onchange="window.setExpertMainBerry(this.value)">
            <option value="">(None)</option>
            ${TYPE_BERRY_LIST.map(b => `<option value="${b.berry}" ${ov.expertMainBerry === b.berry ? 'selected' : ''}>${b.type} (${b.berry})</option>`).join('')}
          </select>
        </div>
        <div style="display:flex; align-items:center; gap:6px; font-size:0.72rem;">
          <span style="color:#475569; font-weight:bold;">Sub (2.0x, max 2):</span>
          <span style="font-weight:700; color:#0284c7;">${(ov.expertSubBerries || []).length > 0 ? ov.expertSubBerries.join(', ') : 'Click icons below'}</span>
        </div>
      </div>
    `;
  }

  html += `
    <div class="event-berry-icon-grid">
      ${TYPE_BERRY_LIST.map(item => {
        let isSel = false;
        let badgeHtml = '';
        let badgeCls = '';
        if (ov.useExpertSlots) {
          if (ov.expertMainBerry === item.berry) {
            isSel = true;
            badgeHtml = '<span class="berry-badge main">2.4x</span>';
            badgeCls = 'expert-main';
          } else if ((ov.expertSubBerries || []).includes(item.berry)) {
            isSel = true;
            badgeHtml = '<span class="berry-badge sub">2.0x</span>';
            badgeCls = 'expert-sub';
          }
        } else {
          isSel = (ov.pinnedBerries || []).includes(item.berry);
          if (isSel) {
            badgeHtml = `<span class="berry-badge fav">${renderIcon('check', { size: 10, className: 'text-white' })}</span>`;
          }
        }
        return `
          <button type="button" class="event-berry-icon-btn ${isSel ? 'active ' + badgeCls : ''}" 
                  data-berry="${item.berry}"
                  title="${item.berry} Berry (${item.type})" 
                  onclick="window.togglePinnedBerry('${item.berry}')">
            <img src="assets/berries/${item.berry.toLowerCase()}.png" alt="${item.berry}" width="24" height="24" class="event-berry-icon-img" />
            ${badgeHtml}
          </button>
        `;
      }).join('')}
    </div>
  `;

  bodyEl.innerHTML = html;

  window.toggleExpertBerryMode = (useExpert) => {
    ov.useExpertSlots = !!useExpert;
    cfg.presetId = 'custom';
    setGlobalEventConfig(cfg);
    renderModalBody();
    notifyGlobalEventChanges({ source: 'toggleExpertBerryMode' });
  };

  window.setExpertMainBerry = (berry) => {
    ov.expertMainBerry = berry;
    cfg.presetId = 'custom';
    setGlobalEventConfig(cfg);
    renderModalBody();
    notifyGlobalEventChanges({ source: 'setExpertMainBerry' });
  };

  window.togglePinnedBerry = (berry) => {
    if (ov.useExpertSlots) {
      if (ov.expertMainBerry === berry) {
        ov.expertMainBerry = '';
      } else {
        const subs = [...(ov.expertSubBerries || [])];
        const idx = subs.indexOf(berry);
        if (idx >= 0) {
          subs.splice(idx, 1);
        } else {
          if (subs.length >= 2) subs.shift();
          subs.push(berry);
        }
        ov.expertSubBerries = subs;
      }
    } else {
      const list = [...(ov.pinnedBerries || [])];
      const idx = list.indexOf(berry);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(berry);
      ov.pinnedBerries = list;
    }
    cfg.presetId = 'custom';
    setGlobalEventConfig(cfg);
    renderModalBody();
    notifyGlobalEventChanges({ source: 'togglePinnedBerry' });
  };
}

/**
 * Renders cooking, pot size, and dish energy controls.
 */
function renderCookingControls(cfg) {
  const cook = cfg.cooking || { dishStrengthMult: 1.0, potSizeMult: 1.0, basePotSize: 69, bonusMealEnergy: false };

  // Dish Strength
  const dishToggles = document.getElementById('modal-dish-mult-toggles');
  if (dishToggles) {
    const cur = Number(cook.dishStrengthMult) || 1.0;
    dishToggles.querySelectorAll('.toggle-btn').forEach(btn => {
      const val = Number(btn.dataset.val) || 1.0;
      if (Math.abs(val - cur) < 0.01) btn.classList.add('active');
      else btn.classList.remove('active');
      btn.onclick = () => {
        cook.dishStrengthMult = val;
        cfg.presetId = 'custom';
        setGlobalEventConfig(cfg);
        renderModalBody();
        notifyGlobalEventChanges({ source: 'dishStrength' });
      };
    });
  }

  // Pot Size
  const potToggles = document.getElementById('modal-pot-mult-toggles');
  if (potToggles) {
    const cur = Number(cook.potSizeMult) || 1.0;
    potToggles.querySelectorAll('.toggle-btn').forEach(btn => {
      const val = Number(btn.dataset.val) || 1.0;
      if (Math.abs(val - cur) < 0.01) btn.classList.add('active');
      else btn.classList.remove('active');
      btn.onclick = () => {
        cook.potSizeMult = val;
        cfg.presetId = 'custom';
        setGlobalEventConfig(cfg);
        renderModalBody();
        notifyGlobalEventChanges({ source: 'potSize' });
      };
    });
  }

  // Base Pot Size Input
  const basePotInput = document.getElementById('modal-base-pot-input');
  if (basePotInput) {
    basePotInput.value = cook.basePotSize || 69;
    basePotInput.onchange = (e) => {
      cook.basePotSize = Math.max(15, Math.min(200, Number(e.target.value) || 69));
      cfg.presetId = 'custom';
      setGlobalEventConfig(cfg);
      notifyGlobalEventChanges({ source: 'basePotSize' });
    };
  }

  // Meal Energy Bonus
  const mealEnergyBtn = document.getElementById('modal-meal-energy-toggle');
  const mealEnergyState = document.getElementById('modal-meal-energy-state');
  if (mealEnergyBtn && mealEnergyState) {
    const isBonus = !!cook.bonusMealEnergy;
    if (isBonus) {
      mealEnergyBtn.classList.add('active');
      mealEnergyState.textContent = 'ON (+15/d)';
      mealEnergyState.className = 'event-toggle-pill on';
    } else {
      mealEnergyBtn.classList.remove('active');
      mealEnergyState.textContent = 'OFF';
      mealEnergyState.className = 'event-toggle-pill off';
    }
    mealEnergyBtn.onclick = () => {
      cook.bonusMealEnergy = !cook.bonusMealEnergy;
      cfg.presetId = 'custom';
      setGlobalEventConfig(cfg);
      renderModalBody();
      notifyGlobalEventChanges({ source: 'bonusMealEnergy' });
    };
  }
}
