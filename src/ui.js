// ============================================================================
// src/ui.js
// UI Rendering and DOM Interactions
// ============================================================================

import {
  globalData,
  activeHighlights,
  toggleActiveHighlight,
  clearActiveHighlights,
  currentView,
  toggleCurrentView,
  sortColumn,
  sortDirection,
  setSortColumn,
  setSortDirection,
  toggleSortDirection,
  activeModalSlot,
  setActiveModalSlot,
  draftCandyList,
  isDraftDirty,
  updateCandyCountDraft,
  setGlobalData,
  clearRoster,
  EVOLUTION_FAMILY_MAP,
  ISLAND_DB,
  currentIsland,
  setCurrentIsland,
  setCustomFavoriteBerry,
  getActiveFavoriteBerries,
  customFavoriteBerries,
  currentAreaBonus,
  setAreaBonus,
  saveIslandAreaBonus,
  getSavedIslandAreaBonus,
  loadAreaBonuses,
  isMaxSkillInvestment,
  getMaxSkillSeeds,
  setMaxSkillInvestment,
  getAccountKey,
  pushStateToServer,
  activeMealIngredients,
  setActiveMealIngredients,
  expertMainBerry,
  expertSubBerries,
  expertWeeklyBonus,
  setExpertMainBerry,
  setExpertSubBerries,
  setExpertWeeklyBonus,
  getExpertSettings,
  islandAreaBonuses,
  getIsGoodCampActive,
  setIsGoodCampActive,
  getHBMode,
  setHBMode,
  getTeammateHBStacks,
  setTeammateHBStacks,
  subscribeGlobalBuffs,
  activeBenchmark,
  setBenchmark,
  getBenchmarkLevel,
  normalizeBenchmarkLevel,
  isCurrentBenchmark
} from './state.js?v=93';
import { renderCandyBagTab, updateDraftStatusBanner } from './candyBag_ui.js?v=93';

import { slugify, getVal, getSpriteFromMonData, getCurrentRoster } from './excelParser.js?v=93';
import { calcProduction, INGREDIENT_BASE_STRENGTH } from "./calculator.js?v=93";
import { POKEMON_BASE_STATS, getPokemonStats, MAIN_SKILLS_DB, MEW_VERSATILE_SKILLS } from "./pokemonData.js?v=93";
import { renderIcon } from './icons.js?v=93';
import { runIngredientOptimizer, runRecipeRecommender, runAnchorOptimizer } from './optimizer.js?v=93';
import { runSeedOptimizer } from './seedOptimizer.js?v=93';
import { renderTeamAnalysisTab } from './teamAnalysis_ui.js?v=93';
import { renderTeamOptimizerTab } from './teamOptimizer_ui.js?v=93';
import { renderComparisonTab } from './comparison_ui.js?v=93';
import { renderPokedexTab } from './pokedex_ui.js?v=93';
import { renderEvaluatorTab } from './evaluator_ui.js?v=93';
import { renderInvestmentSeedTab } from './investmentSeed_ui.js?v=93';
import { renderMealRecipePlannerTab } from './mealPlanner_ui.js?v=93';
import { getEffectiveEventConfigForTab, resolveEffectiveBerriesAndExpert, isEventActive } from './eventPlanner.js?v=93';
export let currentRenderedRows = [];
export let mobileRosterSearchQuery = '';
export let mobileQuickSpecialty = 'ALL';

export function getDashboardEffectiveContext() {
  const eventCfg = getEffectiveEventConfigForTab('dashboard');
  const baseFavBerries = getActiveFavoriteBerries();
  const baseExpert = getExpertSettings();
  const resolved = resolveEffectiveBerriesAndExpert(baseFavBerries, baseExpert, eventCfg);
  return {
    eventCfg,
    favBerries: resolved.favBerries,
    expertSettings: resolved.expertSettings
  };
}

export function setupMaxSkillToggle() {
  const toggle = document.getElementById('max-skill-toggle');
  const pill = document.getElementById('pill-max-skills');
  const seedActive = getMaxSkillSeeds();
  if (pill) pill.classList.toggle('active', seedActive);
  document.querySelectorAll('.pill-max-skills').forEach(el => el.classList.toggle('active', seedActive));
  const mobChk = document.getElementById('mobile-max-skill-toggle');
  if (mobChk) mobChk.checked = seedActive;
  if (!toggle) return;
  toggle.checked = seedActive;
  toggle.addEventListener('change', (e) => {
    setMaxSkillInvestment(e.target.checked);
    syncAllCompactControls();
    renderApp();
  });
}

export function refreshActiveTab() {
  renderGlobalBuffStrip();
  const activeTabEl = document.querySelector('.tab-content.active-tab');
  const activeTabId = activeTabEl ? activeTabEl.id : 'dashboard-tab';
  if (activeTabId === 'dashboard-tab') renderApp();
  else if (activeTabId === 'team-analysis-tab') renderTeamAnalysisTab();
  else if (activeTabId === 'comparison-tab') renderComparisonTab();
  else if (activeTabId === 'evaluator-tab') renderEvaluatorTab();
  else if (activeTabId === 'pokedex-tab') renderPokedexTab();
  else if (activeTabId === 'bag-tab') renderCandyBagTab();
  else if (activeTabId === 'investment-seed-tab') renderInvestmentSeedTab();
  else if (activeTabId === 'meal-recipe-tab') renderMealRecipePlannerTab();
  else if (activeTabId === 'team-optimizer-tab') renderTeamOptimizerTab();
}

export function getCompactControlsBarHTML(tabKey = 'dashboard') {
  const isDashboard = tabKey === 'dashboard';
  const curBench = getBenchmarkLevel();
  const benchLevels = ['C', '25', '30', '50', '60', '70', '80'];
  return `
    <div class="controls-bar dashboard-controls-bar" data-tab="${tabKey}">
      <!-- ROW 1: Level Benchmark + Minimalist Pill Switches (Deltas, Max Skill, Good Camp, Helping Bonus & Stepper) -->
      <div class="dashboard-ctrl-row-1">
        <div class="ctrl-subgroup benchmark-subgroup">
          <span class="ctrl-row-label">Level Benchmark:</span>
          <div class="toggle-group mini-toggles benchmark-toggles flex flex-wrap items-center gap-1"${isDashboard ? ' id="benchmark-toggles"' : ''}>
            ${benchLevels.map(lvl => `<button type="button" class="toggle-btn benchmark-btn ${curBench === lvl ? 'active' : ''}" data-level="${lvl}" data-val="${lvl}">${lvl}</button>`).join('')}
          </div>
        </div>

        <div class="ctrl-subgroup toggles-subgroup">
          <!-- 1. Level Deltas Minimalist Pill Switch (Clean Text Only) -->
          <button type="button" class="pill-switch pill-level-deltas"${isDashboard ? ' id="pill-level-deltas"' : ''} title="Compare projected benchmark production against actual Current Level baseline">
            <span class="pill-track">
              <span class="pill-check-icon">ON</span>
              <span class="pill-thumb"></span>
            </span>
            <span class="pill-label">Level Deltas</span>
          </button>

          <!-- 2. Max Skill Seeds Minimalist Pill Switch (Real item image from assets) -->
          <button type="button" class="pill-switch pill-max-skills has-large-icon"${isDashboard ? ' id="pill-max-skills"' : ''} title="Project main skill at natural maximum skill level across all helpers">
            <span class="pill-track">
              <span class="pill-check-icon">ON</span>
              <span class="pill-thumb"></span>
            </span>
            <span class="pill-label">
              <img src="assets/main_skill_seed.png" style="width:30px;height:30px;object-fit:contain;" class="pill-label-icon" alt="Max Skill Seeds" onerror="this.style.display='none'"/>
              Max Skill Seeds
            </span>
          </button>

          <!-- 3. Good Camp Ticket Minimalist Pill Switch (No redundant OFF label) -->
          <button type="button" class="pill-switch pill-good-camp has-large-icon"${isDashboard ? ' id="global-good-camp-btn"' : ''} title="Good Camp Ticket: +20% Helping Speed, +20% Carry Limit, 1.5x Pot Size">
            <span class="pill-track">
              <span class="pill-check-icon">ON</span>
              <span class="pill-thumb"></span>
            </span>
            <span class="pill-label">
              <img src="assets/good_camp_ticket.png" style="width:30px;height:30px;object-fit:contain;" class="pill-label-icon" alt="Good Camp" onerror="this.src='assets/items/apple.png'"/>
              Good Camp
            </span>
            ${isDashboard ? '<span id="global-good-camp-badge" class="sr-only-hidden">OFF</span>' : ''}
          </button>

          <!-- 4. Helping Bonus Gold Subskill Pill -->
          <button type="button" class="pill-switch pill-switch-gold pill-hb-mode active"${isDashboard ? ' id="global-hb-mode-btn"' : ''} title="Helping Bonus: Full Team Aura (~5x Value) speeds up all 4 teammates by 5% each (+22.1% net team output)">
            <span class="pill-track">
              <span class="pill-check-icon">ON</span>
              <span class="pill-thumb"></span>
            </span>
            <span class="pill-label">Helping Bonus</span>
            ${isDashboard ? '<span id="global-hb-mode-text" class="sr-only-hidden">HB Mode: Full Team Value (~5x Aura)</span>' : ''}
          </button>

          <!-- 5. +HB Stacks Stepper -->
          <div class="hb-stepper-compact teammate-hb-pills"${isDashboard ? ' id="global-teammate-hb-pills"' : ''} title="Simulate 0 to 4 additional Helping Bonus stacks on teammates">
            <span class="hb-stepper-label">+HB:</span>
            <div class="hb-stacks-stepper">
              <button type="button" class="hb-stack-btn active" data-stacks="0">0</button>
              <button type="button" class="hb-stack-btn" data-stacks="1">1</button>
              <button type="button" class="hb-stack-btn" data-stacks="2">2</button>
              <button type="button" class="hb-stack-btn" data-stacks="3">3</button>
              <button type="button" class="hb-stack-btn" data-stacks="4">4</button>
            </div>
          </div>
        </div>
      </div>

      <!-- ROW 2: Target Island + Meal Plan (Zero Wasted Space) -->
      <div class="dashboard-ctrl-row-2">
        <div class="ctrl-subgroup island-subgroup">
          <span class="ctrl-row-label">Target Island:</span>
          <div class="trigger-card compact-island-card island-trigger-card"${isDashboard ? ' id="island-trigger-card"' : ''} onclick="window.openIslandModal('${tabKey}')">
            <img class="compact-island-art active-island-art" src="assets/Islands/Greengrass_Isle.png" alt="Island" />
            <div class="island-info">
              <span class="active-island-name"${isDashboard ? ' id="active-island-name"' : ''}>Greengrass Isle</span>
              <div class="island-berry-slots"${isDashboard ? ' id="island-berry-slots"' : ''}>
                <!-- Clean structured berry pills injected here -->
              </div>
            </div>
          </div>
        </div>

        <div class="ctrl-subgroup meal-subgroup">
          <span class="ctrl-row-label">Meal Plan:</span>
          <div class="trigger-card compact-meal-card meal-trigger-card"${isDashboard ? ' id="meal-trigger-card"' : ''} onclick="window.openMealModal()">
            <div class="meal-info">
              <span>Plan Meals</span>
              <div class="active-meal-icons"${isDashboard ? ' id="active-meal-icons"' : ''}>
                <div class="meal-slot-preview preview-slot-1"${isDashboard ? ' id="preview-slot-1"' : ''}>Breakfast: None</div>
                <div class="meal-slot-preview preview-slot-2"${isDashboard ? ' id="preview-slot-2"' : ''}>Lunch: None</div>
                <div class="meal-slot-preview preview-slot-3"${isDashboard ? ' id="preview-slot-3"' : ''}>Dinner: None</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
if (typeof window !== 'undefined') {
  window.getCompactControlsBarHTML = getCompactControlsBarHTML;
}

function syncMaxSeedButtonUI(btn, isOn) {
  if (!btn) return;
  btn.classList.toggle('active', !!isOn);
  if (isOn) {
    btn.className = 'toggle-max-seeds-btn active flex items-center gap-2 px-3 py-1.5 border border-amber-500 bg-amber-500 text-white rounded-lg text-xs font-bold shadow-sm';
  } else {
    btn.className = 'toggle-max-seeds-btn flex items-center gap-2 px-3 py-1.5 border border-gray-300 bg-gray-50 text-gray-700 rounded-lg text-xs font-semibold';
  }
  btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
  btn.innerHTML = isOn
    ? `<img src="assets/main_skill_seed.png" class="w-5 h-5 object-contain" style="width: 20px; height: 20px;" alt="Seed" /><span>Max Seeds: ON</span>`
    : `<img src="assets/main_skill_seed.png" class="w-5 h-5 object-contain opacity-60" style="width: 20px; height: 20px;" alt="Seed" /><span>Max Seeds: OFF</span>`;
}

function updateBenchmarkProjectionBanner(currentBench) {
  const banner = document.getElementById('benchmark-projection-banner');
  if (!banner) return;
  if (isCurrentBenchmark(currentBench)) {
    banner.style.display = 'none';
    banner.textContent = '';
  } else {
    banner.style.display = 'flex';
    banner.innerHTML = `<span class="bench-proj-dot"></span><span>Active Projection: <strong>Benchmark Lv. ${escapeHtml(String(currentBench))}</strong> (All cards calculated at Lv. ${escapeHtml(String(currentBench))})</span>`;
  }
}

export function syncAllCompactControls() {
  const isCamp = getIsGoodCampActive();
  document.querySelectorAll('.pill-good-camp').forEach(btn => {
    btn.classList.toggle('active', isCamp);
  });
  const campBadge = document.getElementById('global-good-camp-badge');
  if (campBadge) {
    campBadge.textContent = isCamp ? 'ACTIVE (ON)' : 'OFF';
  }

  const mode = getHBMode();
  document.querySelectorAll('.pill-hb-mode').forEach(btn => {
    if (mode === 'team') {
      btn.classList.add('active');
      btn.classList.remove('solo');
    } else {
      btn.classList.remove('active');
      btn.classList.add('solo');
    }
  });
  const hbModeText = document.getElementById('global-hb-mode-text');
  if (hbModeText) {
    hbModeText.textContent = mode === 'team' ? 'HB Mode: Full Team Value (~5x Aura)' : 'HB Mode: Solo (5%)';
  }

  const stacks = getTeammateHBStacks();
  document.querySelectorAll('.teammate-hb-pills .hb-stack-btn, #global-teammate-hb-pills .hb-stack-btn').forEach(pill => {
    pill.classList.toggle('active', parseInt(pill.dataset.stacks) === stacks);
  });

  const mobHbStatus = document.getElementById('mob-hb-status');
  if (mobHbStatus) {
    mobHbStatus.textContent = mode === 'team' ? 'ON' : 'OFF';
  }
  const mobHbCountVal = document.getElementById('mob-hb-count-val');
  if (mobHbCountVal) {
    mobHbCountVal.textContent = `+${stacks}`;
  }

  document.querySelectorAll('.pill-level-deltas').forEach(el => {
    el.classList.toggle('active', !!showLevelDeltas);
  });

  const maxSeedState = getMaxSkillSeeds();
  document.querySelectorAll('.pill-max-skills').forEach(el => {
    el.classList.toggle('active', maxSeedState);
  });
  syncMaxSeedButtonUI(document.getElementById('toggle-max-seeds'), maxSeedState);
  document.querySelectorAll('.toggle-max-seeds-btn').forEach(el => {
    if (el.id !== 'toggle-max-seeds') syncMaxSeedButtonUI(el, maxSeedState);
  });
  const deskMaxChk = document.getElementById('max-skill-toggle');
  if (deskMaxChk) deskMaxChk.checked = maxSeedState;

  const currentBench = getBenchmarkLevel();
  document.querySelectorAll('.benchmark-btn, .benchmark-toggles .toggle-btn, #mobile-benchmark-strip .toggle-btn').forEach(btn => {
    const btnLevel = normalizeBenchmarkLevel(btn.dataset.level ?? btn.dataset.val);
    const isSel = btnLevel === currentBench;
    btn.classList.toggle('active', isSel);
    if (btn.closest('#mobile-benchmark-strip')) {
      btn.classList.toggle('bg-blue-600', isSel);
      btn.classList.toggle('text-white', isSel);
      btn.classList.toggle('shadow-md', isSel);
      btn.classList.toggle('font-bold', isSel);
      btn.classList.toggle('scale-105', isSel);
      btn.classList.toggle('bg-gray-100', !isSel);
      btn.classList.toggle('text-gray-700', !isSel);
    }
  });
  updateBenchmarkProjectionBanner(currentBench);

  updateIslandTriggerCard();
  updateMealTriggerCard();
}

export function applyGlobalBenchmark(val) {
  const selectedLevel = setBenchmark(val);
  syncAllCompactControls();
  if (typeof window !== 'undefined' && typeof window.renderCurrentTab === 'function') {
    window.renderCurrentTab();
  } else {
    refreshActiveTab();
  }
  return selectedLevel;
}

export function renderGlobalBuffStrip() {
  syncAllCompactControls();
}

let isGlobalBuffsDelegated = false;
export function initGlobalBuffControls() {
  if (!isGlobalBuffsDelegated && typeof document !== 'undefined') {
    isGlobalBuffsDelegated = true;

    document.addEventListener('click', (e) => {
      // 1. Good camp pill
      const campBtn = e.target.closest('.pill-good-camp, #global-good-camp-btn');
      if (campBtn) {
        e.preventDefault();
        setIsGoodCampActive(!getIsGoodCampActive());
        syncAllCompactControls();
        refreshActiveTab();
        return;
      }

      // 2. HB mode pill
      const hbBtn = e.target.closest('.pill-hb-mode, #global-hb-mode-btn');
      if (hbBtn) {
        e.preventDefault();
        setHBMode(getHBMode() === 'team' ? 'solo' : 'team');
        syncAllCompactControls();
        refreshActiveTab();
        return;
      }

      // 3. +HB stack buttons
      const hbStackBtn = e.target.closest('.teammate-hb-pills .hb-stack-btn, #global-teammate-hb-pills .hb-stack-btn');
      if (hbStackBtn) {
        e.preventDefault();
        const stacks = parseInt(hbStackBtn.dataset.stacks) || 0;
        setTeammateHBStacks(stacks);
        syncAllCompactControls();
        refreshActiveTab();
        return;
      }

      // Mobile HB Stepper minus/plus
      const mobMinus = e.target.closest('#mob-hb-minus');
      if (mobMinus) {
        e.preventDefault();
        const cur = getTeammateHBStacks();
        setTeammateHBStacks(Math.max(0, cur - 1));
        syncAllCompactControls();
        refreshActiveTab();
        return;
      }
      const mobPlus = e.target.closest('#mob-hb-plus');
      if (mobPlus) {
        e.preventDefault();
        const cur = getTeammateHBStacks();
        setTeammateHBStacks(Math.min(4, cur + 1));
        syncAllCompactControls();
        refreshActiveTab();
        return;
      }

      // 4. Level Deltas pill
      const deltasBtn = e.target.closest('.pill-level-deltas, #pill-level-deltas');
      if (deltasBtn) {
        e.preventDefault();
        setShowLevelDeltas(!showLevelDeltas);
        syncAllCompactControls();
        refreshActiveTab();
        return;
      }

      // 5. Max Skill Seeds pill & front-screen toggle
      const maxSkillBtn = e.target.closest('#toggle-max-seeds, .toggle-max-seeds-btn, .pill-max-skills, #pill-max-skills, #mobile-max-seed-pill');
      if (maxSkillBtn) {
        e.preventDefault();
        setMaxSkillInvestment(!getMaxSkillSeeds());
        syncAllCompactControls();
        refreshActiveTab();
        return;
      }

      // 6. Benchmark toggle buttons (Desktop & Mobile unified delegation)
      const benchBtn = e.target.closest('.benchmark-btn, .benchmark-toggles .toggle-btn, #benchmark-toggles .toggle-btn, #mobile-benchmark-strip .toggle-btn');
      if (benchBtn) {
        e.preventDefault();
        const selectedLevel = benchBtn.dataset.level ?? benchBtn.dataset.val;
        if (selectedLevel !== undefined) {
          applyGlobalBenchmark(selectedLevel);
        }
        return;
      }
    });

    subscribeGlobalBuffs(() => {
      syncAllCompactControls();
    });
  }

  syncAllCompactControls();
}

export function setupIslandModal() {
  const bonusInput = document.getElementById('modal-area-bonus-input');
  if (bonusInput) {
    bonusInput.value = currentAreaBonus;
    bonusInput.addEventListener('input', (e) => {
      setAreaBonus(e.target.value);
      rerenderForIslandChange();
    });
  }
  updateIslandTriggerCard();
}

const ISLAND_SHORT_NAMES = {
  "Greengrass Isle": "GG",
  "Cyan Beach": "Cyan",
  "Taupe Hollow": "Taupe",
  "Snowdrop Tundra": "Snow",
  "Lapis Lakeside": "Lapis",
  "Old Gold Power Plant": "OGPP",
  "Amber Canyon": "Amber",
  "Greengrass Expert": "GG Exp",
  "Cyan Expert": "Cyan Exp"
};

export function updateIslandTriggerCard() {
  const { eventCfg, favBerries, expertSettings } = getDashboardEffectiveContext();
  const isEvent = !!(eventCfg && isEventActive(eventCfg));
  const islandNameStr = `${currentIsland}${currentAreaBonus ? ` (+${currentAreaBonus}%)` : ''}${isEvent ? ' ' : ''}`;
  const artUrl = ISLAND_ART_MAP[currentIsland] || "assets/Islands/Greengrass_Isle.png";

  const isExpert = !!(expertSettings && expertSettings.useExpertSlots);
  const bType = (expertSettings && (expertSettings.expertWeeklyBonus || expertSettings.bonus)) || expertWeeklyBonus;
  const isBerryBonus = bType === 'berry' || !!(expertSettings && expertSettings.pinMain24x);
  let berriesHTML = '';
  favBerries.forEach(b => {
    let roleClass = '';
    let roleText = b;
    if (isExpert) {
      if (expertSettings.expertMainBerry === b || expertSettings.mainBerry === b) {
        roleClass = 'main-fav';
        roleText = isBerryBonus ? `${b} (Main 2.4x)` : `${b} (Main 2.0x)`;
      } else if (expertSettings.expertSubBerries && expertSettings.expertSubBerries.includes(b)) {
        roleClass = 'sub-fav';
        roleText = b;
      }
    }
    berriesHTML += `
      <span class="island-berry-pill-clean ${roleClass}" title="${roleText} Berry">
        <img src="assets/items/${slugify(b)}berry.png" class="island-berry-icon-mini" alt="${b}">
        <span>${roleText}</span>
      </span>
    `;
  });

  if (isExpert && bType && bType !== 'none') {
    const labelMap = {
      berry: 'Berry (2.4x)',
      ingredient: 'Ingredient (+1/+2)',
      skill: 'Skill (1.25x)'
    };
    const bLabel = labelMap[bType] || bType;
    berriesHTML += `
      <span class="island-bonus-pill-clean active" title="Active Weekly Bonus">
        ${bLabel}
      </span>
    `;
  }

  document.querySelectorAll('.active-island-name').forEach(el => {
    if (el.id === 'team-active-island-name' || el.closest('#team-island-trigger-card')) return;
    el.textContent = islandNameStr;
  });
  document.querySelectorAll('.active-island-art').forEach(el => {
    if (el.closest('#team-island-trigger-card')) return;
    el.src = artUrl;
    el.alt = currentIsland;
  });
  document.querySelectorAll('.island-berry-slots').forEach(el => {
    if (el.id === 'team-island-berry-slots' || el.closest('#team-island-trigger-card')) return;
    el.innerHTML = berriesHTML;
  });

  if (typeof window !== 'undefined' && typeof window.updateTeamIslandTriggerCard === 'function') {
    window.updateTeamIslandTriggerCard();
  }

  const mobLabel = document.getElementById('mobile-header-island-label');
  if (mobLabel) {
    const shortName = ISLAND_SHORT_NAMES[currentIsland] || currentIsland;
    mobLabel.textContent = `${shortName} +${currentAreaBonus || 0}%`;
  }
}
if (typeof window !== 'undefined') {
  window.updateIslandTriggerCard = updateIslandTriggerCard;
}

// ---------------------------------------------------------------------------
// SHARED ISLAND MODAL (works from EVERY tab)
// The modal lives at <body> level and is opened by any tab's Target Island card.
// Settings (island / area bonus / berries / expert weekly bonus) are stored in
// global state, then ONLY the tab that opened the modal is re-rendered.
// ---------------------------------------------------------------------------
let islandModalContext = null; // tab panel id that opened the modal

function getActiveTabPanelId() {
  const el = document.querySelector('.tab-content.active-tab');
  return el ? el.id : 'dashboard-tab';
}

function rerenderForIslandChange() {
  updateIslandTriggerCard();
  // refreshActiveTab() dispatches to renderApp / renderTeamAnalysisTab / renderTeamOptimizerTab / ...
  // so ONLY the tab the user is looking at (the one that opened the modal) is recomputed.
  refreshActiveTab();
}

const MODAL_TAB_CONTEXT_MAP = {
  dashboard: 'dashboard-tab',
  'dashboard-tab': 'dashboard-tab',
  team: 'team-analysis-tab',
  teamAnalysis: 'team-analysis-tab',
  'team-analysis-tab': 'team-analysis-tab',
  'auto-team': 'team-optimizer-tab',
  optimizer: 'team-optimizer-tab',
  'team-optimizer-tab': 'team-optimizer-tab',
  comparison: 'comparison-tab',
  'comparison-tab': 'comparison-tab',
  evaluator: 'evaluator-tab',
  'evaluator-tab': 'evaluator-tab',
  pokedex: 'pokedex-tab',
  'pokedex-tab': 'pokedex-tab',
  investment: 'investment-seed-tab',
  'investment-seed-tab': 'investment-seed-tab',
  meals: 'meal-recipe-tab',
  'meal-recipe-tab': 'meal-recipe-tab',
  bag: 'bag-tab',
  'bag-tab': 'bag-tab'
};

export function openIslandModal(tabContext) {
  const normalized = (typeof tabContext === 'string' && tabContext)
    ? (MODAL_TAB_CONTEXT_MAP[tabContext] || tabContext)
    : getActiveTabPanelId();
  islandModalContext = normalized;
  loadAreaBonuses();
  const modal = document.getElementById('island-picker-modal');
  if (!modal) return;
  modal.style.display = 'flex';
  renderIslandGrid();
}

export function closeIslandModal() {
  const modal = document.getElementById('island-picker-modal');
  if (modal) modal.style.display = 'none';
  // Final sync so the originating tab always reflects the saved settings
  rerenderForIslandChange();
  islandModalContext = null;
}

const ISLAND_ART_MAP = {
  "Greengrass Isle": "assets/Islands/Greengrass_Isle.png",
  "Cyan Beach": "assets/Islands/Cyan_Beach.png",
  "Taupe Hollow": "assets/Islands/Taupe_Hollow.png",
  "Snowdrop Tundra": "assets/Islands/Snowdrop_Tundra.png",
  "Lapis Lakeside": "assets/Islands/Lapis_Lakeside.png",
  "Old Gold Power Plant": "assets/Islands/Old_Gold_Power_Plant.png",
  "Amber Canyon": "assets/Islands/Amber_Canyon.png",
  "Greengrass Expert": "assets/Islands/greengrassexpert.png",
  "Cyan Expert": "assets/Islands/Cyan Beach Expert.jpeg"
};

function getActiveModalIsland() {
  const isTeamModal = (islandModalContext === 'team-analysis-tab');
  if (isTeamModal && typeof window !== 'undefined' && typeof window.getTeamAnalysisIsland === 'function') {
    return window.getTeamAnalysisIsland() || currentIsland;
  }
  return currentIsland;
}

function renderIslandGrid() {
  const grid = document.getElementById('island-grid');
  if (!grid) return;
  grid.innerHTML = '';

  const isTeamModal = (islandModalContext === 'team-analysis-tab');
  const activeModalIsland = getActiveModalIsland();

  const islands = [
    "Greengrass Isle", "Cyan Beach", "Taupe Hollow", "Snowdrop Tundra",
    "Lapis Lakeside", "Old Gold Power Plant", "Amber Canyon",
    "Greengrass Expert", "Cyan Expert"
  ];

  islands.forEach(island => {
    const card = document.createElement('div');
    const isActive = activeModalIsland === island;
    card.className = `island-card ${isActive ? 'active' : ''}`;
    card.dataset.island = island;

    const islandData = ISLAND_DB[island];
    let berriesHTML = '';

    if (islandData.type === 'custom') {
      berriesHTML = `<span class="island-custom-tag">Random / Custom</span>`;
    } else {
      const bHtml = islandData.berries.map(b => `
        <span class="island-berry-pill" title="${b} Berry">
          <img src="assets/items/${slugify(b)}berry.png" alt="${b}">
          <span>${b}</span>
        </span>
      `).join('');
      berriesHTML = `<div class="island-berries-list">${bHtml}</div>`;
    }

    const savedBonus = getSavedIslandAreaBonus(island);
    const inputId = `inline-area-bonus-${island.replace(/ /g, '_')}`;
    const artUrl = ISLAND_ART_MAP[island] || "assets/Islands/Greengrass_Isle.png";

    card.innerHTML = `
      <div class="island-card-banner">
        <img src="${artUrl}" class="island-banner-img" alt="${island}" onerror="this.onerror=null; this.src='assets/Islands/Greengrass_Isle.png'">
        <div class="island-banner-overlay"></div>
        <div class="island-banner-content">
          <div class="island-name">${island}</div>
          ${isActive ? '<span class="island-active-badge">Active</span>' : ''}
        </div>
      </div>
      <div class="island-card-body">
        <div class="island-berries-row">
          ${berriesHTML}
        </div>
        <div class="island-bonus-row" onclick="event.stopPropagation()">
          <label class="island-bonus-label" for="${inputId}">Area Bonus:</label>
          <div class="island-bonus-input-wrap">
            <input type="number" id="${inputId}" class="island-bonus-input" min="0" max="85" value="${savedBonus}">
            <span class="island-bonus-pct">%</span>
          </div>
        </div>
      </div>
    `;

    if (!isActive) {
      card.addEventListener('click', () => {
        if (isTeamModal && typeof window !== 'undefined' && typeof window.setTeamAnalysisIsland === 'function') {
          window.setTeamAnalysisIsland(island);
        } else {
          setCurrentIsland(island);
        }
        renderIslandGrid();
        updateIslandTriggerCard();
        setTimeout(rerenderForIslandChange, 0);
      });
    }

    grid.appendChild(card);

    // Bind Area Bonus Input for EVERY card with auto-save to localStorage
    const inlineInput = document.getElementById(inputId);
    if (inlineInput) {
      const handleBonusInput = (e) => {
        const val = Math.max(0, Math.min(85, parseInt(e.target.value) || 0));
        saveIslandAreaBonus(island, val);
        if (currentIsland === island) {
          setAreaBonus(val);
        }
        if (typeof window !== 'undefined' && typeof window.syncTeamIslandBonus === 'function') {
          window.syncTeamIslandBonus(island, val);
        }
        updateIslandTriggerCard();
        setTimeout(rerenderForIslandChange, 0);
      };
      inlineInput.addEventListener('input', handleBonusInput);
      inlineInput.addEventListener('change', handleBonusInput);
    }
  });

  const islandData = ISLAND_DB[activeModalIsland];
  const settingsPanel = document.getElementById('island-settings-panel');
  const berryPickerPanel = document.getElementById('berry-picker-panel');
  const expertBonusSection = document.getElementById('expert-bonus-section');
  const titleEl = document.getElementById('berry-picker-title');

  if (islandData && islandData.type === 'custom' && !islandData.expertBonus) {
    settingsPanel.style.display = 'block';
    berryPickerPanel.style.display = 'block';
    expertBonusSection.style.display = 'none';
    if (titleEl) titleEl.textContent = `${activeModalIsland}: Select 3 Favorite Berries`;
    renderUnifiedBerryPicker();
  } else if (islandData && islandData.expertBonus) {
    settingsPanel.style.display = 'block';
    berryPickerPanel.style.display = 'block';
    expertBonusSection.style.display = 'block';
    const islandTitle = activeModalIsland.endsWith("Expert") ? activeModalIsland : `${activeModalIsland} Expert`;
    if (titleEl) titleEl.textContent = `${islandTitle} Settings`;
    renderUnifiedBerryPicker();
  } else {
    settingsPanel.style.display = 'none';
  }
}

// Attach a global function for the weekly bonus buttons
if (typeof window !== 'undefined') {
  window.selectExpertBonus = function (bonus) {
    if (expertWeeklyBonus === bonus) {
      setExpertWeeklyBonus(null);
    } else {
      setExpertWeeklyBonus(bonus);
    }
    renderUnifiedBerryPicker();
    updateIslandTriggerCard();
    setTimeout(rerenderForIslandChange, 0);
  };
}
function renderUnifiedBerryPicker() {
  const activeModalIsland = getActiveModalIsland();
  const islandData = ISLAND_DB[activeModalIsland];
  const isExpert = islandData && islandData.expertBonus;
  const isCyan = activeModalIsland === 'Cyan Expert';
  const cyanRestricted = ["Oran", "Pecha", "Pamtre"];

  let slots = [null, null, null];
  if (isExpert) {
    slots[0] = expertMainBerry || null;
    slots[1] = expertSubBerries[0] || null;
    slots[2] = expertSubBerries[1] || null;
  } else {
    slots[0] = customFavoriteBerries[0] || null;
    slots[1] = customFavoriteBerries[1] || null;
    slots[2] = customFavoriteBerries[2] || null;
  }

  const slotsContainer = document.getElementById('berry-target-slots');
  if (slotsContainer) {
    slotsContainer.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const b = slots[i];
      const slotEl = document.createElement('div');
      slotEl.style.width = '48px';
      slotEl.style.height = '48px';
      slotEl.style.borderRadius = '8px';
      slotEl.style.border = b ? '2px solid #3b82f6' : '2px dashed #cbd5e1';
      slotEl.style.background = b ? '#eff6ff' : '#f8fafc';
      slotEl.style.display = 'flex';
      slotEl.style.alignItems = 'center';
      slotEl.style.justifyContent = 'center';
      slotEl.style.cursor = b ? 'pointer' : 'default';
      slotEl.style.position = 'relative';

      if (b) {
        slotEl.innerHTML = `<img src="assets/items/${slugify(b)}berry.png" style="width:32px; height:32px;" title="${b}">
                            <span style="position:absolute; top:-6px; right:-6px; background:#3b82f6; color:white; font-size:0.6rem; font-weight:bold; width:16px; height:16px; border-radius:50%; display:flex; align-items:center; justify-content:center;">${i + 1}</span>`;
        slotEl.addEventListener('click', () => removeBerry(b, isExpert, i));
      } else {
        const lbl = (isExpert && i === 0) ? "Main" : `Slot ${i + 1}`;
        slotEl.innerHTML = `<span style="color:#94a3b8; font-size:0.75rem; font-weight:bold;">${lbl}</span>`;
      }
      slotsContainer.appendChild(slotEl);
    }
  }

  const gridContainer = document.getElementById('berry-chip-grid');
  if (gridContainer) {
    gridContainer.innerHTML = '';
    const allBerries = [
      "Grepa", "Pecha", "Oran", "Persim", "Rawst", "Cheri", "Chesto", "Wiki", "Lum",
      "Figy", "Sitrus", "Leppa", "Pamtre", "Mago", "Durin", "Bluk", "Belue", "Yache"
    ];

    allBerries.forEach(b => {
      let isSelected = false;
      let slotIndex = -1;

      if (isExpert) {
        if (expertMainBerry === b) { isSelected = true; slotIndex = 0; }
        else if (expertSubBerries.includes(b)) { isSelected = true; slotIndex = expertSubBerries.indexOf(b) + 1; }
      } else {
        if (customFavoriteBerries.includes(b)) { isSelected = true; slotIndex = customFavoriteBerries.indexOf(b); }
      }

      const chip = document.createElement('div');
      chip.style.padding = '4px 8px';
      chip.style.borderRadius = '16px';
      chip.style.border = isSelected ? '2px solid #3b82f6' : '1px solid #cbd5e1';
      chip.style.background = isSelected ? '#eff6ff' : '#fff';
      chip.style.display = 'flex';
      chip.style.alignItems = 'center';
      chip.style.gap = '6px';
      chip.style.cursor = 'pointer';

      chip.innerHTML = `<img src="assets/items/${slugify(b)}berry.png" style="width:20px;height:20px;">
                        <span style="font-size:0.8rem; font-weight:bold; color:${isSelected ? '#1d4ed8' : '#475569'};">${b}</span>`;

      chip.addEventListener('click', () => {
        if (isSelected) {
          removeBerry(b, isExpert, slotIndex);
        } else {
          addBerry(b, isExpert, isCyan, cyanRestricted);
        }
      });
      gridContainer.appendChild(chip);
    });
  }

  const clearBtn = document.getElementById('clear-berries-btn');
  if (clearBtn) {
    const newBtn = clearBtn.cloneNode(true);
    clearBtn.parentNode.replaceChild(newBtn, clearBtn);
    newBtn.addEventListener('click', () => {
      if (isExpert) {
        setExpertMainBerry("");
        setExpertSubBerries([]);
      } else {
        customFavoriteBerries.length = 0;
      }
      renderUnifiedBerryPicker();
      updateIslandTriggerCard();
      setTimeout(rerenderForIslandChange, 0);
    });
  }

  if (isExpert) {
    const bonusLabels = {
      berry: 'Berry (2.4x)',
      ingredient: 'Ingredient (+1/+2)',
      skill: 'Skill (1.25x)'
    };
    ['berry', 'ingredient', 'skill'].forEach(bonus => {
      const btn = document.getElementById(`btn-bonus-${bonus}`);
      if (btn) {
        if (expertWeeklyBonus === bonus) {
          btn.classList.add('active');
          btn.textContent = `${bonusLabels[bonus]}`;
        } else {
          btn.classList.remove('active');
          btn.textContent = bonusLabels[bonus];
        }
      }
    });
  }
}

function removeBerry(b, isExpert, slotIndex) {
  if (isExpert) {
    if (slotIndex === 0) setExpertMainBerry("");
    else {
      let subs = [...expertSubBerries];
      subs = subs.filter(x => x !== b);
      setExpertSubBerries(subs);
    }
  } else {
    const idx = customFavoriteBerries.indexOf(b);
    if (idx !== -1) customFavoriteBerries.splice(idx, 1);
  }
  renderUnifiedBerryPicker();
  updateIslandTriggerCard();
  setTimeout(rerenderForIslandChange, 0);
}

function addBerry(b, isExpert, isCyan, cyanRestricted) {
  if (isExpert) {
    if (!expertMainBerry && (!isCyan || cyanRestricted.includes(b))) {
      setExpertMainBerry(b);
    } else if (expertSubBerries.length < 2) {
      setExpertSubBerries([...expertSubBerries, b]);
    } else if (!expertMainBerry && isCyan && !cyanRestricted.includes(b)) {
      let subs = [...expertSubBerries];
      subs.shift();
      subs.push(b);
      setExpertSubBerries(subs);
    } else {
      let subs = [...expertSubBerries];
      if (subs.length === 2) subs.shift();
      subs.push(b);
      setExpertSubBerries(subs);
    }
  } else {
    if (customFavoriteBerries.length < 3) {
      customFavoriteBerries.push(b);
    } else {
      customFavoriteBerries.shift();
      customFavoriteBerries.push(b);
    }
  }
  renderUnifiedBerryPicker();
  updateIslandTriggerCard();
  setTimeout(rerenderForIslandChange, 0);
}

// ---------------------------------------------------------
// MEAL MODAL LOGIC
// ---------------------------------------------------------

export function recipeSlugify(name) {
  if (!name) return 'default';
  if (typeof name === 'object' && name !== null) {
    if (name.image) return name.image.replace(/\.png$/i, '');
    name = name.name || name.id || 'default';
  }
  const clean = name.toString()
    .replace(/&quot;/gi, '')
    .replace(/&#34;/g, '')
    .replace(/&apos;/gi, '')
    .replace(/&#39;/g, '')
    .replace(/&amp;/gi, '')
    .replace(/[""''`]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase();
  return clean || 'default';
}

let activeMealSlots = {
  1: null,
  2: null,
  3: null
};

let mealModalActiveSlot = 1;
let mealModalActiveCat = 'Curry';
let mealModalSearchQuery = '';
let isMealGridBuilt = false;
let mealModalSortMode = 'strength'; // 'strength' | 'pot'

function syncAppStateMeals() {
  const primaryDish = activeMealSlots[1] || activeMealSlots[2] || activeMealSlots[3] || null;
  if (typeof window !== 'undefined') {
    window.appState = window.appState || {};
    window.appState.plannedMeals = {
      1: activeMealSlots[1] ? activeMealSlots[1].name : null,
      2: activeMealSlots[2] ? activeMealSlots[2].name : null,
      3: activeMealSlots[3] ? activeMealSlots[3].name : null
    };
    window.appState.selectedMeal = primaryDish;
  }
  return primaryDish;
}

export function savePlannedMealsToStorage() {
  syncAppStateMeals();
  try {
    const payload = {
      1: activeMealSlots[1]?.name || null,
      2: activeMealSlots[2]?.name || null,
      3: activeMealSlots[3]?.name || null
    };
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(getAccountKey('planned_meals'), JSON.stringify(payload));
    }
    if (typeof pushStateToServer === 'function') {
      pushStateToServer();
    }
  } catch (e) {
    console.warn('Unable to persist planned meals:', e);
  }
}

export function ensureRecipesDataMap() {
  if (typeof window === 'undefined' || !window.RECIPES_DATA) return;
  if (!window.RECIPES_DATA_MAP) {
    window.RECIPES_DATA_MAP = {};
  }
  window.RECIPES_DATA.forEach(r => {
    window.RECIPES_DATA_MAP[r.name] = r;
    const unquoted = r.name.replace(/[""''`]/g, '');
    if (!window.RECIPES_DATA_MAP[unquoted]) window.RECIPES_DATA_MAP[unquoted] = r;
    const escaped = escapeHtml(r.name);
    if (!window.RECIPES_DATA_MAP[escaped]) window.RECIPES_DATA_MAP[escaped] = r;
  });
}

export function loadPlannedMealsFromStorage() {
  activeMealSlots[1] = null;
  activeMealSlots[2] = null;
  activeMealSlots[3] = null;
  try {
    if (typeof localStorage !== 'undefined' && typeof window !== 'undefined' && window.RECIPES_DATA) {
      const raw = localStorage.getItem(getAccountKey('planned_meals'));
      if (raw) {
        const parsed = JSON.parse(raw);
        ensureRecipesDataMap();
        [1, 2, 3].forEach(slotId => {
          const name = parsed?.[slotId];
          if (name && window.RECIPES_DATA_MAP[name]) {
            activeMealSlots[slotId] = window.RECIPES_DATA_MAP[name];
          }
        });
      }
    }
  } catch (e) {
    console.warn('Unable to load planned meals:', e);
  }
  syncAppStateMeals();
  computeActiveMealIngredients();
  updateMealTriggerCard();
  updateModalMealSummary();
  if (isMealGridBuilt) updateMealRecipeVisibility();
}

export function setupMealModal() {
  loadPlannedMealsFromStorage();

  const modalOverlay = document.getElementById('meal-picker-modal');
  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) {
        closeMealModal();
      }
    });
  }

  document.querySelectorAll('#meal-modal-categories .toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('#meal-modal-categories .toggle-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      mealModalActiveCat = e.target.dataset.cat;
      if (isMealGridBuilt) updateMealRecipeVisibility();
    });
  });

  document.querySelectorAll('#meal-modal-sort-toggles .toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('#meal-modal-sort-toggles .toggle-btn').forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      mealModalSortMode = e.currentTarget.dataset.sort;
      buildMealRecipeGrid();
      updateMealRecipeVisibility();
    });
  });

  const clearAllBtn = document.getElementById('modal-clear-all-meals-btn');
  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', clearAllPlannedMeals);
  }

  const searchInput = document.getElementById('meal-search-input');
  const searchClearBtn = document.getElementById('meal-search-clear');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      mealModalSearchQuery = (e.target.value || '').trim().toLowerCase();
      if (searchClearBtn) {
        searchClearBtn.style.display = mealModalSearchQuery ? 'flex' : 'none';
      }
      if (isMealGridBuilt) updateMealRecipeVisibility();
    });
  }

  if (typeof window !== 'undefined') {
    window.clearAllPlannedMeals = clearAllPlannedMeals;
    window.clearMealSearch = function () {
      const input = document.getElementById('meal-search-input');
      if (input) input.value = '';
      mealModalSearchQuery = '';
      const clearBtn = document.getElementById('meal-search-clear');
      if (clearBtn) clearBtn.style.display = 'none';
      if (isMealGridBuilt) updateMealRecipeVisibility();
    };

    window.clearMealSlot = function (slotId) {
      if (activeMealSlots[slotId]) {
        activeMealSlots[slotId] = null;
        savePlannedMealsToStorage();
        computeActiveMealIngredients();
        updateMealTriggerCard();
        updateModalMealSummary();
        if (isMealGridBuilt) updateMealRecipeVisibility();
        updateRosterMealSynergy();
        refreshActiveTab();
      }
    };
  }
}

export function clearAllPlannedMeals() {
  let changed = false;
  for (let s = 1; s <= 3; s++) {
    if (activeMealSlots[s]) {
      activeMealSlots[s] = null;
      changed = true;
    }
  }
  if (changed) {
    savePlannedMealsToStorage();
    computeActiveMealIngredients();
    updateMealTriggerCard();
    updateModalMealSummary();
    if (isMealGridBuilt) updateMealRecipeVisibility();
    updateRosterMealSynergy();
    refreshActiveTab();
  }
}

export const MEAL_TIME_SVGS = {
  1: `<svg class="meal-time-svg time-sunrise" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v6"/><path d="m4.93 10.93 1.41 1.41"/><path d="m19.07 10.93-1.41 1.41"/><path d="M2 18h20"/><path d="M20 22H2"/><path d="M8 18a4 4 0 0 1 8 0"/></svg>`,
  2: `<svg class="meal-time-svg time-sun" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
  3: `<svg class="meal-time-svg time-moon" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`
};

export const EMPTY_POT_SVG = `<svg class="meal-empty-pot-svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12h20"/><path d="M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M4 8h16"/><path d="M12 4v4"/></svg>`;

function updateModalMealSummary() {
  const slotConfigs = [
    { id: 1, prefix: 'Breakfast', short: 'B', svg: MEAL_TIME_SVGS[1] },
    { id: 2, prefix: 'Lunch', short: 'L', svg: MEAL_TIME_SVGS[2] },
    { id: 3, prefix: 'Dinner', short: 'D', svg: MEAL_TIME_SVGS[3] }
  ];

  slotConfigs.forEach(cfg => {
    const el = document.getElementById(`modal-summary-slot-${cfg.id}`);
    if (!el) return;
    const m = activeMealSlots[cfg.id];
    if (!m) {
      el.className = 'meal-summary-pill empty';
      el.innerHTML = `
        <span class="pill-badge">${cfg.svg} ${cfg.short}</span>
        <span class="pill-label">${cfg.prefix}: None</span>
      `;
    } else {
      const dishFile = resolveDishImageFile(m);
      el.className = 'meal-summary-pill filled';
      el.innerHTML = `
        <span class="pill-badge">${cfg.svg} ${cfg.short}</span>
        <img class="pill-dish-art" src="assets/dishes/${dishFile}" onerror="this.onerror=null; this.src='assets/recipes/${recipeSlugify(m.name)}.png'" alt="">
        <span class="pill-label" title="${escapeHtml(m.name)}">${escapeHtml(m.name)}</span>
        <button class="pill-clear-btn" onclick="event.stopPropagation(); window.clearMealSlot(${cfg.id})" title="Clear ${cfg.prefix}">&times;</button>
      `;
    }
  });
}

export function resolveDishImageFile(dish) {
  if (!dish) return '';
  if (typeof dish === 'string') {
    const raw = dish.trim();
    const found = window.RECIPES_DATA_MAP?.[raw] ||
      window.RECIPES_DATA_MAP?.[raw.replace(/[""''`]/g, '')] ||
      (window.RECIPES_DATA || []).find(r => r.name === raw || r.name.replace(/[""''`]/g, '') === raw.replace(/[""''`]/g, ''));
    if (found && found.image) return found.image;
    return `${recipeSlugify(raw)}.png`;
  }
  return dish.image || (dish.id ? `${dish.id}.png` : `${recipeSlugify(dish.name)}.png`);
}

function updateMealTriggerCard() {
  for (let i = 1; i <= 3; i++) {
    const m = activeMealSlots[i];
    const prefix = i === 1 ? 'Breakfast' : i === 2 ? 'Lunch' : 'Dinner';
    const timeSvg = MEAL_TIME_SVGS[i];
    const elements = document.querySelectorAll(`.preview-slot-${i}, #preview-slot-${i}, #team-preview-slot-${i}, #eval-preview-slot-${i}`);
    elements.forEach(p => {
      p.style.background = '';
      p.style.color = '';
      if (!m) {
        p.className = `meal-slot-icon-box preview-slot-${i} empty`;
        p.title = `${prefix}: None (Click to select)`;
        p.innerHTML = `
          <div class="meal-slot-time-badge slot-${i}" title="${prefix}">
            ${timeSvg}
          </div>
          <div class="meal-slot-dish-frame empty-frame">
            ${EMPTY_POT_SVG}
          </div>
        `;
      } else {
        const dishImg = resolveDishImageFile(m);
        const dishName = escapeHtml(m.name);
        p.className = `meal-slot-icon-box preview-slot-${i} filled`;
        p.title = `${prefix}: ${m.name} (Click to change)`;
        p.innerHTML = `
          <div class="meal-slot-time-badge slot-${i}" title="${prefix}">
            ${timeSvg}
          </div>
          <div class="meal-slot-dish-frame filled-frame">
            <img src="assets/dishes/${dishImg}" class="meal-slot-dish-art" alt="${dishName}" onerror="this.onerror=null; this.src='assets/recipes/${recipeSlugify(m.name)}.png'">
          </div>
        `;
      }
    });
  }

  const selectedDish = syncAppStateMeals();
  const activeCount = [1, 2, 3].filter(s => !!activeMealSlots[s]).length;
  const potSvg = `<svg class="w-5 h-5 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20"/><path d="M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M4 8h16"/><path d="M12 4v4"/></svg>`;

  // Update direct clear buttons on meal trigger cards
  document.querySelectorAll('.meal-card-clear-btn').forEach(btn => {
    if (activeCount > 0) {
      btn.style.display = 'inline-flex';
      btn.title = `Clear ${activeCount} planned meal${activeCount > 1 ? 's' : ''}`;
    } else {
      btn.style.display = 'none';
    }
  });

  // Sync mobile top header dish icon pill
  const mobMealBtn = document.getElementById('mobile-header-meal-btn');
  if (mobMealBtn) {
    if (selectedDish) {
      const dishFile = resolveDishImageFile(selectedDish);
      const dishAlt = escapeHtml(selectedDish.name);
      mobMealBtn.classList.add('has-meal');
      mobMealBtn.title = `Planned Meals (${activeCount}/3): ${[1, 2, 3].map(s => activeMealSlots[s]?.name).filter(Boolean).join(', ')}`;
      mobMealBtn.innerHTML = `
        <img src="assets/dishes/${dishFile}" class="w-6 h-6 object-contain inline-block rounded" alt="${dishAlt}" onerror="this.onerror=null; this.src='assets/recipes/${recipeSlugify(selectedDish.name)}.png'" />
        ${activeCount > 1 ? `<span class="mob-meal-count-dot">${activeCount}</span>` : ''}
      `;
    } else {
      mobMealBtn.classList.remove('has-meal');
      mobMealBtn.title = 'Plan Meals (None Selected)';
      mobMealBtn.innerHTML = potSvg;
    }
  }

  // Sync front-screen Meal Plan button above/beside Benchmark Level
  const quickMealBtn = document.getElementById('btn-quick-meal');
  if (quickMealBtn) {
    if (selectedDish) {
      const dishFile = resolveDishImageFile(selectedDish);
      const dishAlt = escapeHtml(selectedDish.name);
      quickMealBtn.classList.add('has-meal');
      quickMealBtn.title = `Planned Meals (${activeCount}/3): ${[1, 2, 3].map(s => activeMealSlots[s]?.name).filter(Boolean).join(', ')}`;
      quickMealBtn.innerHTML = `
        <img src="assets/dishes/${dishFile}" class="w-6 h-6 object-contain rounded" alt="${dishAlt}" onerror="this.onerror=null; this.src='assets/recipes/${recipeSlugify(selectedDish.name)}.png'" />
        <span class="text-xs font-semibold">${dishAlt}${activeCount > 1 ? ` (${activeCount}/3)` : ''}</span>
      `;
    } else {
      quickMealBtn.classList.remove('has-meal');
      quickMealBtn.title = 'Select Planned Meal';
      quickMealBtn.innerHTML = `${potSvg}<span class="text-xs font-semibold">Select Meal</span>`;
    }
  }
}

function computeActiveMealIngredients() {
  const newActive = {};
  ensureRecipesDataMap();

  [1, 2, 3].forEach(slotId => {
    const recipeName = activeMealSlots[slotId]?.name;
    if (!recipeName || !window.RECIPES_DATA_MAP) return;

    const recipe = window.RECIPES_DATA_MAP[recipeName];
    if (recipe) {
      let totalIngStr = 0;
      Object.entries(recipe.ingredients || {}).forEach(([name, count]) => {
        totalIngStr += (Number(count) || 0) * (INGREDIENT_BASE_STRENGTH[name] || 90);
      });
      const maxPower = Number(recipe.maxPower) || 0;
      let multiplier = (totalIngStr > 0 && maxPower > 0) ? (maxPower / totalIngStr) : 1;
      if (isNaN(multiplier) || !isFinite(multiplier)) multiplier = 1;

      Object.entries(recipe.ingredients || {}).forEach(([ing, count]) => {
        if (!newActive[ing]) newActive[ing] = { target: 0, multiplier: 1 };
        newActive[ing].target += (Number(count) || 0);
        if (multiplier > newActive[ing].multiplier) {
          newActive[ing].multiplier = multiplier;
        }
      });
    }
  });
  setActiveMealIngredients(newActive);
}

export function openMealModal() {
  document.getElementById('meal-picker-modal').style.display = 'flex';
  if (!isMealGridBuilt) {
    buildMealRecipeGrid();
  }
  updateMealRecipeVisibility();
}

export function closeMealModal() {
  const modal = document.getElementById('meal-picker-modal');
  if (modal) modal.style.display = 'none';
  savePlannedMealsToStorage();
  computeActiveMealIngredients();
  updateMealTriggerCard();
  updateModalMealSummary();
  updateRosterMealSynergy();
  refreshActiveTab();
}

function buildMealRecipeGrid() {
  const grid = document.getElementById('meal-recipe-grid');
  if (!grid || !window.RECIPES_DATA) return;
  grid.innerHTML = '';

  const sortedRecipes = [...window.RECIPES_DATA].sort((a, b) => {
    if (mealModalSortMode === 'strength') {
      const pA = Number(a.maxPower || a.basePower || 0);
      const pB = Number(b.maxPower || b.basePower || 0);
      if (pB !== pA) return pB - pA;
      return (Number(b.potSize) || 0) - (Number(a.potSize) || 0);
    } else {
      const potA = Number(a.potSize || 0);
      const potB = Number(b.potSize || 0);
      if (potB !== potA) return potB - potA;
      return (Number(b.maxPower) || 0) - (Number(a.maxPower) || 0);
    }
  });

  sortedRecipes.forEach(r => {
    const card = document.createElement('div');
    card.className = `modal-recipe-card recipe-card-item`;
    card.dataset.category = r.category;
    card.dataset.name = r.name;
    const ingEntries = Object.entries(r.ingredients || {});
    card.dataset.ingredients = ingEntries.map(([name]) => name.toLowerCase()).join(' ');

    const ingsHtml = ingEntries.map(([name, count]) =>
      `<span class="recipe-ing-chip" title="${name} x${count}">
         <img src="assets/ingredients/${slugify(name)}.png" alt="${name}">
         <span>${count}</span>
       </span>`
    ).join('');

    const safeDishName = escapeHtml(r.name);
    card.innerHTML = `
      <div class="recipe-card-main">
        <img class="recipe-art" src="assets/dishes/${r.image || (recipeSlugify(r.name) + '.png')}" onerror="this.onerror=null; this.src='assets/recipes/${recipeSlugify(r.name)}.png'" alt="${safeDishName}">
        <div class="recipe-details">
          <div class="recipe-top-line">
            <span class="recipe-name" title="${safeDishName}">${safeDishName}</span>
            <span class="recipe-power"><span class="recipe-pot-badge">Pot: ${r.potSize || 0}</span> · ${Number(r.maxPower).toLocaleString()} Pwr <span class="recipe-power-sub">(Lv. 70)</span></span>
          </div>
          <div class="recipe-ings-row">${ingsHtml}</div>
        </div>
      </div>
      <div class="meal-slot-chips">
        <button class="slot-chip" data-slot="1" title="Breakfast">B</button>
        <button class="slot-chip" data-slot="2" title="Lunch">L</button>
        <button class="slot-chip" data-slot="3" title="Dinner">D</button>
        <button class="slot-chip slot-chip-all" data-slot="all" title="Assign to All Meals">All</button>
      </div>
    `;

    const applyMealSelection = (slot) => {
      if (slot === 'all') {
        const allSame = [1, 2, 3].every(s => activeMealSlots[s]?.name === r.name);
        if (allSame) {
          activeMealSlots[1] = null;
          activeMealSlots[2] = null;
          activeMealSlots[3] = null;
        } else {
          activeMealSlots[1] = r;
          activeMealSlots[2] = r;
          activeMealSlots[3] = r;
        }
      } else {
        if (activeMealSlots[slot]?.name === r.name) {
          activeMealSlots[slot] = null;
        } else {
          activeMealSlots[slot] = r;
        }
      }
      savePlannedMealsToStorage();
      computeActiveMealIngredients();
      updateMealTriggerCard();
      updateModalMealSummary();
      updateMealRecipeVisibility();
      updateRosterMealSynergy();
      refreshActiveTab();
    };

    card.addEventListener('click', (e) => {
      if (e.target.closest('.slot-chip')) return;
      applyMealSelection('all');
    });

    const chips = card.querySelectorAll('.slot-chip');
    chips.forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        applyMealSelection(chip.dataset.slot);
      });
    });
    grid.appendChild(card);
  });
  isMealGridBuilt = true;
}

function updateMealRecipeVisibility() {
  const cards = document.querySelectorAll('.recipe-card-item');
  const q = (mealModalSearchQuery || '').trim().toLowerCase();

  cards.forEach(card => {
    const catMatch = card.dataset.category === mealModalActiveCat;
    const rName = (card.dataset.name || '').toLowerCase();
    const ings = card.dataset.ingredients || '';
    const searchMatch = !q || rName.includes(q) || ings.includes(q);

    if (catMatch && searchMatch) {
      card.style.display = 'flex';
      const actualName = card.dataset.name;

      const chips = card.querySelectorAll('.slot-chip');
      chips.forEach(chip => {
        const slot = chip.dataset.slot;
        if (slot === 'all') return;
        if (activeMealSlots[slot]?.name === actualName) {
          chip.classList.add('active');
        } else {
          chip.classList.remove('active');
        }
      });

      const hasSlot = [1, 2, 3].some(s => activeMealSlots[s]?.name === actualName);
      if (hasSlot) {
        card.classList.add('selected');
      } else {
        card.classList.remove('selected');
      }
    } else {
      card.style.display = 'none';
    }
  });
}

function renderIslandBerrySlots() {
  const container = document.getElementById('island-berry-slots');
  if (!container) return;

  container.innerHTML = '';
  const island = ISLAND_DB[currentIsland];
  if (!island) return;

  if (island.type === 'fixed') {
    island.berries.forEach(b => {
      container.innerHTML += `<img src="assets/items/${slugify(b)}berry.png" style="width:24px;height:24px;background:#f1f5f9;border-radius:50%;padding:2px;" title="${b} Berry">`;
    });
  } else {
    const allBerries = [...new Set(Object.values(POKEMON_BASE_STATS).map(p => p.berry).filter(Boolean))].sort();

    for (let i = 0; i < 3; i++) {
      const selectHtml = document.createElement('select');
      selectHtml.style.cssText = "width:32px; height:32px; border-radius:50%; border:1px solid #cbd5e1; background:white; cursor:pointer; color:transparent; -webkit-appearance:none; padding:0;";

      selectHtml.style.backgroundImage = `url('assets/items/${slugify(customFavoriteBerries[i])}berry.png')`;
      selectHtml.style.backgroundPosition = 'center';
      selectHtml.style.backgroundSize = '22px';
      selectHtml.style.backgroundRepeat = 'no-repeat';

      allBerries.forEach(b => {
        const opt = document.createElement('option');
        opt.value = b;
        opt.textContent = b;
        opt.style.color = 'black';
        if (b === customFavoriteBerries[i]) opt.selected = true;
        selectHtml.appendChild(opt);
      });

      selectHtml.addEventListener('change', (e) => {
        setCustomFavoriteBerry(i, e.target.value);
        selectHtml.style.backgroundImage = `url('assets/items/${slugify(e.target.value)}berry.png')`;
        renderApp();
      });

      container.appendChild(selectHtml);
    }
  }
}

export function getToggleVal(groupId) {
  const group = document.getElementById(groupId);
  if (!group) return null;
  const active = group.querySelector('.toggle-btn.active');
  return active ? active.dataset.val : null;
}

export function setupToggleGroup(groupId, callback = null) {
  const group = document.getElementById(groupId);
  if (!group) return;
  const btns = group.querySelectorAll('.toggle-btn');
  btns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      btns.forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      if (callback) callback();
    });
  });
}

export const TAB_MAP = {
  // Visual Dashboard
  'dashboard': 'dashboard-tab',
  'dashboard-tab': 'dashboard-tab',
  'tab-dashboard': 'dashboard-tab',
  'roster': 'dashboard-tab',
  'roster-tab': 'dashboard-tab',

  // Team Analysis
  'team': 'team-analysis-tab',
  'team-tab': 'team-analysis-tab',
  'team-analysis': 'team-analysis-tab',
  'team-analysis-tab': 'team-analysis-tab',
  'tab-team': 'team-analysis-tab',
  'tab-team-analysis': 'team-analysis-tab',

  // Auto Team Generator / Optimizer
  'optimizer': 'team-optimizer-tab',
  'team-optimizer': 'team-optimizer-tab',
  'team-optimizer-tab': 'team-optimizer-tab',
  'auto-team': 'team-optimizer-tab',
  'auto-team-tab': 'team-optimizer-tab',
  'tab-auto-team': 'team-optimizer-tab',
  'tab-optimizer': 'team-optimizer-tab',
  'tab-team-optimizer': 'team-optimizer-tab',

  // Production Comparison
  'comparison': 'comparison-tab',
  'comparison-tab': 'comparison-tab',
  'comp': 'comparison-tab',
  'comp-tab': 'comparison-tab',
  'tab-comparison': 'comparison-tab',

  // Import Evaluator
  'evaluator': 'evaluator-tab',
  'evaluator-tab': 'evaluator-tab',
  'import': 'evaluator-tab',
  'import-tab': 'evaluator-tab',
  'tab-evaluator': 'evaluator-tab',
  'tab-import': 'evaluator-tab',

  // Pokédex
  'pokedex': 'pokedex-tab',
  'pokedex-tab': 'pokedex-tab',
  'dex': 'pokedex-tab',
  'dex-tab': 'pokedex-tab',
  'tab-pokedex': 'pokedex-tab',

  // Investment & Seed Optimizer
  'investment': 'investment-seed-tab',
  'seed': 'investment-seed-tab',
  'seed-optimizer': 'investment-seed-tab',
  'seed-optimizer-tab': 'investment-seed-tab',
  'ingredient-tab': 'investment-seed-tab',
  'investment-seed': 'investment-seed-tab',
  'investment-seed-tab': 'investment-seed-tab',
  'tab-investment': 'investment-seed-tab',
  'tab-investment-seed': 'investment-seed-tab',

  // Meal & Recipe Planner
  'meal': 'meal-recipe-tab',
  'meal-tab': 'meal-recipe-tab',
  'recommender-tab': 'meal-recipe-tab',
  'recipe': 'meal-recipe-tab',
  'meal-recipe': 'meal-recipe-tab',
  'meal-recipe-tab': 'meal-recipe-tab',
  'tab-meal': 'meal-recipe-tab',
  'tab-meal-recipe': 'meal-recipe-tab',

  // Candy & Item Bag
  'bag': 'bag-tab',
  'bag-tab': 'bag-tab',
  'candy': 'bag-tab',
  'candy-bag': 'bag-tab',
  'candy-tab': 'bag-tab',
  'tab-bag': 'bag-tab'
};

export function switchTab(targetId) {
  const resolvedId = (targetId && TAB_MAP[targetId]) ? TAB_MAP[targetId] : (targetId || 'dashboard-tab');

  // 1. Update Desktop Navigation Buttons
  document.querySelectorAll('.tab-btn').forEach(b => {
    const btnTarget = b.dataset.target || b.getAttribute('data-target');
    const resolvedBtnTarget = (btnTarget && TAB_MAP[btnTarget]) ? TAB_MAP[btnTarget] : btnTarget;
    if (resolvedBtnTarget === resolvedId) {
      b.classList.add('active');
    } else {
      b.classList.remove('active');
    }
  });

  // 2. Sync Mobile Bottom Navigation Bar
  const primaryMobTabs = ['dashboard-tab', 'evaluator-tab', 'team-analysis-tab'];
  document.querySelectorAll('#mobile-bottom-nav .mob-nav-btn').forEach(b => b.classList.remove('active'));
  if (primaryMobTabs.includes(resolvedId)) {
    const mobBtn = document.querySelector(`#mobile-bottom-nav .mob-nav-btn[data-target="${resolvedId}"]`);
    if (mobBtn) mobBtn.classList.add('active');
  } else {
    const moreBtn = document.getElementById('mob-nav-more-btn');
    if (moreBtn) moreBtn.classList.add('active');
  }

  // 3. Explicitly Hide ALL tab panels
  const allPanels = document.querySelectorAll('.tab-content, .tab-panel');
  allPanels.forEach(panel => {
    panel.style.display = 'none';
    panel.classList.remove('active-tab');
    panel.classList.add('hidden');
  });

  // 4. Find & Show ONLY the target panel
  let targetContent = document.getElementById(resolvedId);
  if (!targetContent) {
    targetContent = document.getElementById(resolvedId.replace('-tab', '')) ||
      document.getElementById('tab-' + resolvedId.replace('-tab', ''));
  }
  if (targetContent) {
    targetContent.style.display = 'block';
    targetContent.classList.remove('hidden');
    targetContent.classList.add('active-tab');
  } else {
    console.warn(`[switchTab] Could not find target element for: ${targetId} (resolved: ${resolvedId})`);
  }

  // 5. Scroll to top on mobile
  if (window.innerWidth <= 900) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // 6. Safe execution of tab-specific render callbacks
  try {
    if (resolvedId === 'dashboard-tab' && typeof renderApp === 'function') {
      renderApp();
    } else if (resolvedId === 'team-analysis-tab' && typeof renderTeamAnalysisTab === 'function') {
      renderTeamAnalysisTab();
    } else if (resolvedId === 'team-optimizer-tab' && typeof renderTeamOptimizerTab === 'function') {
      renderTeamOptimizerTab();
    } else if (resolvedId === 'comparison-tab' && typeof renderComparisonTab === 'function') {
      renderComparisonTab();
    } else if (resolvedId === 'evaluator-tab' && typeof renderEvaluatorTab === 'function') {
      renderEvaluatorTab();
    } else if (resolvedId === 'pokedex-tab' && typeof renderPokedexTab === 'function') {
      renderPokedexTab();
    } else if (resolvedId === 'investment-seed-tab' && typeof renderInvestmentSeedTab === 'function') {
      renderInvestmentSeedTab();
    } else if (resolvedId === 'meal-recipe-tab' && typeof renderMealRecipePlannerTab === 'function') {
      renderMealRecipePlannerTab();
    } else if (resolvedId === 'bag-tab' && typeof renderCandyBagTab === 'function') {
      renderCandyBagTab();
    }
  } catch (err) {
    console.error(`[switchTab] Error rendering tab "${resolvedId}":`, err);
  }
}
if (typeof window !== 'undefined') {
  window.switchTab = switchTab;
}

export function toggleMainView() {
  const trackContainer = document.getElementById('infographic-container');
  const tableSection = document.getElementById('roster-table-section');
  const toggleBtn = document.getElementById('view-toggle-btn');

  toggleCurrentView();

  if (currentView === 'track') {
    if (trackContainer) trackContainer.style.display = 'block';
    if (tableSection) tableSection.style.display = 'none';
    if (toggleBtn) toggleBtn.textContent = 'Switch to Data Table View';
  } else {
    if (trackContainer) trackContainer.style.display = 'none';
    if (tableSection) tableSection.style.display = 'block';
    if (toggleBtn) toggleBtn.textContent = 'Switch to Track Map View';
  }
}

export { updateDraftStatusBanner, renderCandyBagTab };

export function renderIngredientIconGrid() {
  const grid = document.getElementById('ingredient-icon-grid');
  const valInput = document.getElementById('selected-ingredient-val');
  if (!grid) return;

  if (!globalData || globalData.length === 0) {
    grid.innerHTML = '';
    runIngredientOptimizer();
    return;
  }

  grid.innerHTML = '';
  const ingredientsSet = new Set();

  globalData.forEach(mon => {
    ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach(key => {
      const name = getVal(mon, key);
      const amt = parseFloat(getVal(mon, key.replace('Ingredient', 'Amount'))) || 0;
      if (name && amt > 0) ingredientsSet.add(name);
    });
  });

  const sortedIngs = Array.from(ingredientsSet).sort();

  const globalBtn = document.createElement('div');
  globalBtn.className = 'ing-icon-btn global-card active';
  globalBtn.dataset.val = 'GLOBAL_ALL';
  globalBtn.innerHTML = `<span style="display:inline-flex;align-items:center;">${renderIcon('star', { size: 22, className: 'w-5 h-5 icon-amber' })}</span><span>All Ingredients</span>`;
  globalBtn.addEventListener('click', () => {
    document.querySelectorAll('#ingredient-icon-grid .ing-icon-btn').forEach(b => b.classList.remove('active'));
    globalBtn.classList.add('active');
    if (valInput) valInput.value = 'GLOBAL_ALL';
    runIngredientOptimizer();
  });
  grid.appendChild(globalBtn);

  sortedIngs.forEach(ing => {
    const btn = document.createElement('div');
    btn.className = 'ing-icon-btn';
    btn.dataset.val = ing;
    btn.innerHTML = `<img src="assets/ingredients/${slugify(ing)}.png" ><span>${ing}</span>`;
    btn.addEventListener('click', () => {
      document.querySelectorAll('#ingredient-icon-grid .ing-icon-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (valInput) valInput.value = ing;
      runIngredientOptimizer();
    });
    grid.appendChild(btn);
  });

  if (valInput) valInput.value = 'GLOBAL_ALL';
  runIngredientOptimizer();
}

export function renderRecipeGrid() {
  const cat = getToggleVal('meal-category-toggles');
  const grid = document.getElementById('recipe-icon-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const filtered = cat === 'ALL' ? window.RECIPES_DATA : window.RECIPES_DATA.filter(r => r.category === cat);

  filtered.forEach(recipe => {
    const btn = document.createElement('div');
    btn.className = 'recipe-icon-btn';
    const safeName = escapeHtml(recipe.name);
    btn.title = `${safeName} (${recipe.potSize} Pot)`;
    btn.dataset.val = recipe.name;
    btn.innerHTML = `<img src="assets/dishes/${recipe.image || (recipeSlugify(recipe.name) + '.png')}" onerror="this.onerror=null; this.src='assets/recipes/${recipeSlugify(recipe.name)}.png'" alt="${safeName}">`;
    btn.addEventListener('click', () => {
      document.querySelectorAll('.recipe-icon-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const valElem = document.getElementById('selected-recipe-val');
      if (valElem) valElem.value = recipe.name;
      displaySelectedRecipeInfo();
    });
    grid.appendChild(btn);
  });

  if (filtered.length > 0) {
    grid.firstChild.classList.add('active');
    const valElem = document.getElementById('selected-recipe-val');
    if (valElem) valElem.value = filtered[0].name;
    displaySelectedRecipeInfo();
  } else {
    const card = document.getElementById('selected-recipe-card');
    if (card) card.style.display = 'none';
  }
}

export function displaySelectedRecipeInfo() {
  const valElem = document.getElementById('selected-recipe-val');
  const selectedName = valElem ? valElem.value : '';
  const recipe = window.RECIPES_DATA.find(r => r.name === selectedName);
  const card = document.getElementById('selected-recipe-card');
  if (!recipe || !card) { if (card) card.style.display = 'none'; return; }
  card.style.display = 'flex';

  let ingListHTML = '';
  Object.keys(recipe.ingredients).forEach(ing => {
    ingListHTML += `<div class="recipe-ing-chip"><img src="assets/ingredients/${slugify(ing)}.png" ><span>${ing}: <strong>${recipe.ingredients[ing]}</strong>/cook</span></div>`;
  });

  const safeName = escapeHtml(recipe.name);
  card.innerHTML = `
    <img src="assets/dishes/${recipe.image || (recipeSlugify(recipe.name) + '.png')}" onerror="this.onerror=null; this.src='assets/recipes/${recipeSlugify(recipe.name)}.png'" class="recipe-card-img" alt="${safeName}">
    <div class="recipe-card-info">
      <h4>${safeName}</h4>
      <p class="recipe-meta">Pot Size: <strong>${recipe.potSize}</strong> &bull; Max Power: <strong>${(recipe.maxPower || recipe.basePower).toLocaleString()}</strong></p>
      <div class="recipe-ingredients-flex">${ingListHTML}</div>
    </div>`;
}

export function openMonPickerModal(slotIndex) {
  setActiveModalSlot(slotIndex);
  const numSpan = document.getElementById('modal-slot-num');
  const searchInput = document.getElementById('modal-mon-search');
  const modal = document.getElementById('mon-picker-modal');

  if (numSpan) numSpan.textContent = slotIndex;
  if (searchInput) searchInput.value = '';
  if (modal) modal.style.display = 'flex';
  renderModalMonGrid();
}

export function closeMonPickerModal() {
  const modal = document.getElementById('mon-picker-modal');
  if (modal) modal.style.display = 'none';
}

export function renderModalMonGrid() {
  const container = document.getElementById('modal-mon-grid');
  const searchInput = document.getElementById('modal-mon-search');
  if (!container) return;

  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
  container.innerHTML = '';

  const rosterList = getCurrentRoster();

  const sortedList = [...rosterList].sort((a, b) => {
    const dexA = parseInt(getVal(a, 'National Dex #') || getVal(a, 'Dex')) || 9999;
    const dexB = parseInt(getVal(b, 'National Dex #') || getVal(b, 'Dex')) || 9999;
    return dexA - dexB;
  });

  sortedList.forEach(mon => {
    const nick = getVal(mon, 'Nickname') || getVal(mon, 'Pokemon');
    const species = getVal(mon, 'Pokemon') || '';
    const dex = getVal(mon, 'National Dex #') || getVal(mon, 'Dex') || '---';
    const spec = getVal(mon, 'Specialty') || '';
    const lvl = getVal(mon, 'Level') || 30;
    const nature = getVal(mon, 'Nature') || '';

    const textToSearch = `${dex} ${nick} ${species} ${spec} ${nature}`.toLowerCase();
    if (query && !textToSearch.includes(query)) return;

    const sprite = getSpriteFromMonData(mon);
    const ingA = getVal(mon, 'Ingredient A') || '';
    const ingB = getVal(mon, 'Ingredient B') || '';
    const ingC = getVal(mon, 'Ingredient C') || '';

    let ingHTML = '<div class="modal-ing-row">';
    if (ingA) ingHTML += `<img src="assets/ingredients/${slugify(ingA)}.png" title="${ingA}" >`;
    if (ingB) ingHTML += `<img src="assets/ingredients/${slugify(ingB)}.png" title="${ingB}" >`;
    if (ingC) ingHTML += `<img src="assets/ingredients/${slugify(ingC)}.png" title="${ingC}" >`;
    ingHTML += '</div>';

    const card = document.createElement('div');
    card.className = 'modal-mon-card';
    card.innerHTML = `
      <span class="modal-dex-badge">#${String(dex).padStart(3, '0')}</span>
      <img src="${sprite}" class="modal-mon-sprite" >
      <span class="modal-mon-nick">${nick}</span>
      <span class="modal-mon-species">${species} (Lv.${lvl}${nature ? ` • ${nature}` : ''})</span>
      ${spec ? `<span class="modal-mon-spec">${spec}</span>` : ''}
      ${ingHTML}
    `;

    card.addEventListener('click', () => selectMonForSlot(mon));
    container.appendChild(card);
  });
}

export function selectMonForSlot(monOrNick) {
  const valInput = document.getElementById(`slot-mon-val-${activeModalSlot}`);
  const displayBtn = document.getElementById(`slot-name-display-${activeModalSlot}`);

  let mon = null;
  let nick = '';
  if (typeof monOrNick === 'object' && monOrNick !== null) {
    mon = monOrNick;
    nick = getVal(mon, 'Nickname') || getVal(mon, 'Pokemon');
  } else {
    nick = monOrNick;
    mon = globalData.find(m => (m.id && m.id === nick) || (getVal(m, 'Nickname') || getVal(m, 'Pokemon')) === nick);
  }

  if (valInput) {
    valInput.value = mon && mon.id ? mon.id : nick;
    valInput.dataset.monNick = nick;
  }
  if (displayBtn) displayBtn.textContent = nick;
  closeMonPickerModal();
  updateSlotDisplay(activeModalSlot);
}

export function clearSlot(slotIndex) {
  const valInput = document.getElementById(`slot-mon-val-${slotIndex}`);
  const displayBtn = document.getElementById(`slot-name-display-${slotIndex}`);
  if (valInput) {
    valInput.value = '';
    delete valInput.dataset.monNick;
  }
  if (displayBtn) displayBtn.textContent = '-- Open Slot --';
  updateSlotDisplay(slotIndex);
}

export function updateSlotDisplay(slotIndex) {
  const valInput = document.getElementById(`slot-mon-val-${slotIndex}`);
  const spriteImg = document.getElementById(`slot-sprite-${slotIndex}`);
  const readout = document.getElementById(`slot-ing-readout-${slotIndex}`);
  if (!spriteImg || !readout) return;

  const rawVal = valInput ? valInput.value : '';
  readout.innerHTML = '';

  if (!rawVal) {
    spriteImg.src = 'assets/pokemon/default.png';
    readout.innerHTML = '<span style="font-size:0.7rem; color:#94a3b8; font-weight:600;">Open for Auto-Fill</span>';
    return;
  }

  const statusVal = getToggleVal(`slot-status-toggles-${slotIndex}`) || 'Current';
  let monEntry = globalData.find(m => m.id && m.id === rawVal);
  if (!monEntry) {
    const entries = globalData.filter(m => (getVal(m, 'Nickname') || getVal(m, 'Pokemon')) === rawVal);
    if (statusVal === 'Current') {
      monEntry = entries.find(e => (getVal(e, 'Status') || '').toLowerCase() === 'current') || entries[0];
    } else {
      const targetLvl = parseInt(statusVal);
      monEntry = entries.find(e => parseInt(getVal(e, 'Level')) === targetLvl) || entries.find(e => (getVal(e, 'Status') || '').toLowerCase() === 'current') || entries[0];
    }
  }

  if (monEntry) {
    spriteImg.src = getSpriteFromMonData(monEntry);
    const targetLvl = statusVal === 'Current' ? (parseInt(getVal(monEntry, 'Level')) || 30) : parseInt(statusVal);

    ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach((k, idx) => {
      const ingName = getVal(monEntry, k);
      const amt = parseFloat(getVal(monEntry, k.replace('Ingredient', 'Amount'))) || 0;
      if (ingName && amt > 0) {
        const isLocked = (idx === 1 && targetLvl < 30) || (idx === 2 && targetLvl < 60);
        readout.innerHTML += `
          <div class="slot-ing-item ${isLocked ? 'locked-ing' : ''}">
            <img src="assets/ingredients/${slugify(ingName)}.png" >
            ${ingName}: ${amt.toFixed(1)} ${isLocked ? `(Lv.${idx === 1 ? 30 : 60})` : ''}
          </div>`;
      }
    });
  }
}

export { activeBenchmark, setBenchmark };

export let showLevelDeltas = (() => {
  try {
    return localStorage.getItem('pkmn_sleep_show_level_deltas') === 'true';
  } catch (e) {
    return false;
  }
})();

export function setShowLevelDeltas(val) {
  showLevelDeltas = !!val;
  try {
    localStorage.setItem('pkmn_sleep_show_level_deltas', showLevelDeltas ? 'true' : 'false');
  } catch (e) { }
  syncAllCompactControls();
  const desk = document.getElementById('show-level-deltas-toggle');
  if (desk) desk.checked = showLevelDeltas;
  const mob = document.getElementById('mobile-show-level-deltas-toggle');
  if (mob) mob.checked = showLevelDeltas;
  const tableSection = document.getElementById('roster-table-section');
  if (tableSection) tableSection.classList.toggle('has-level-deltas', showLevelDeltas);
  renderApp();
}

export function setupLevelDeltasToggle() {
  const desk = document.getElementById('show-level-deltas-toggle');
  const pillDesk = document.getElementById('pill-level-deltas');
  if (desk) {
    desk.checked = showLevelDeltas;
    if (pillDesk) pillDesk.classList.toggle('active', showLevelDeltas);
    desk.addEventListener('change', (e) => setShowLevelDeltas(e.target.checked));
  }
  const mob = document.getElementById('mobile-show-level-deltas-toggle');
  if (mob) {
    mob.checked = showLevelDeltas;
    mob.addEventListener('change', (e) => setShowLevelDeltas(e.target.checked));
  }
  const tableSection = document.getElementById('roster-table-section');
  if (tableSection) tableSection.classList.toggle('has-level-deltas', showLevelDeltas);
}

if (typeof window !== 'undefined') {
  window.setBenchmark = applyGlobalBenchmark;
  window.renderCurrentTab = refreshActiveTab;
  window.setShowLevelDeltas = setShowLevelDeltas;

  window.handleMobileRosterSearch = function (val) {
    mobileRosterSearchQuery = (val || '').toLowerCase().trim();
    renderApp();
  };

  window.toggleMobileRosterDrawer = function () {
    const drawer = document.getElementById('mobile-roster-drawer');
    const btn = document.getElementById('mobile-filter-drawer-btn');
    if (!drawer) return;
    const isOpen = drawer.style.display !== 'none';
    drawer.style.display = isOpen ? 'none' : 'flex';
    if (btn) btn.classList.toggle('active', !isOpen);
  };

  window.handleRoleFilterClick = function (selectedRole) {
    const raw = (selectedRole || 'ALL').toString().trim();
    const target = raw.toLowerCase() === 'all' ? 'ALL' : raw;
    if (target !== 'ALL' && mobileQuickSpecialty === target) {
      mobileQuickSpecialty = 'ALL'; // Clicking again toggles off back to All
    } else {
      mobileQuickSpecialty = target;
    }
    if (typeof window !== 'undefined') {
      window.appState = window.appState || {};
      window.appState.activeRoleFilter = mobileQuickSpecialty;
    }
    document.querySelectorAll('#mobile-specialty-pills .mob-spec-pill').forEach(p => {
      p.classList.toggle('active', p.dataset.spec === mobileQuickSpecialty);
    });
    renderApp();
  };
  window.setMobileSpecialtyQuickFilter = window.handleRoleFilterClick;

  window.setMobileSort = function (col) {
    const select = document.getElementById('sort-select');
    const dirBtn = document.getElementById('sort-dir-btn');
    if (sortColumn === col) {
      setSortDirection(sortDirection === 'desc' ? 'asc' : 'desc');
    } else {
      setSortColumn(col);
      setSortDirection(col === 'dex' || col === 'species' ? 'asc' : 'desc');
    }
    if (select) select.value = sortColumn;
    if (dirBtn) dirBtn.textContent = sortDirection === 'desc' ? 'Desc' : 'Asc';
    document.querySelectorAll('#mobile-quick-sort-strip .mob-sort-pill, #mobile-sort-pills .mob-sort-pill').forEach(p => {
      p.classList.toggle('active', p.dataset.col === sortColumn);
    });
    updateActiveSortLabel();
    renderApp();
  };

  window.toggleMobileMaxSkill = function (checked) {
    setMaxSkillInvestment(checked);
    syncAllCompactControls();
    refreshActiveTab();
  };

  window.loadPlannedMealsFromStorage = loadPlannedMealsFromStorage;

  window.openMobileMoreSheet = function () {
    const sheet = document.getElementById('mobile-more-modal');
    if (sheet) sheet.style.display = 'flex';
  };

  window.closeMobileMoreSheet = function () {
    const sheet = document.getElementById('mobile-more-modal');
    if (sheet) sheet.style.display = 'none';
  };

  window.renderApp = renderApp;
  window.renderIngredientIconGrid = renderIngredientIconGrid;
  window.setupTableSortListeners = setupTableSortListeners;
}

export function handleFilterChange() { renderApp(); }

export const SKILL_FILTER_CATEGORIES = [
  {
    category: "Energy Recovery",
    skills: [
      "Energy for Everyone S",
      "Lunar Blessing",
      "Berry Juice",
      "Energizing Cheer S",
      "Heal Pulse",
      "Charge Energy S",
      "Moonlight"
    ]
  },
  {
    category: "Strength & Berry Burst",
    skills: [
      "Charge Strength S",
      "Charge Strength M",
      "Aura Sphere",
      "Berry Burst",
      "Draco Meteor",
      "Psystrike (Berry Zone)",
      "Bad Dreams"
    ]
  },
  {
    category: "Ingredients & Cooking",
    skills: [
      "Ingredient Magnet S",
      "Ingredient Draw S",
      "Hyper Cutter",
      "Super Luck",
      "Plus",
      "Cooking Power-Up S",
      "Tasty Chance S",
      "Mystical Fire (Cooking Advance S)"
    ]
  },
  {
    category: "Support & Utility",
    skills: [
      "Extra Helpful S",
      "Helper Boost",
      "Dream Shard Magnet S",
      "Metronome",
      "Skill Copy",
      "Transform"
    ]
  }
];

export function isSkillMatch(filterSkill, monSkill) {
  if (!filterSkill || !monSkill) return false;
  const f = filterSkill.trim().toLowerCase();
  const m = monSkill.trim().toLowerCase();
  if (f === m) return true;

  const mMatch = m.match(/^(.*?)\s*\((.*?)\)$/);
  const mBase = mMatch ? mMatch[1].trim() : m;
  const mVariant = mMatch ? mMatch[2].trim() : '';

  const fMatch = f.match(/^(.*?)\s*\((.*?)\)$/);
  const fBase = fMatch ? fMatch[1].trim() : f;
  const fVariant = fMatch ? fMatch[2].trim() : '';

  if (fBase === mBase || fBase === mVariant || (fVariant && (fVariant === mBase || fVariant === mVariant))) {
    return true;
  }

  // Consolidated & merged aliases
  if (f.includes('mystical fire') || f.includes('cooking advance')) {
    if (m.includes('mystical fire') || m.includes('cooking advance')) return true;
  }
  if (f.includes('psystrike') || f.includes('berry zone')) {
    if (m.includes('psystrike') || m.includes('berry zone')) return true;
  }
  if (f.includes('ingredient draw') || f.includes('cooking assist')) {
    if (m.includes('ingredient draw') || m.includes('cooking assist') || m.includes('bulk up')) return true;
  }
  if (f === 'berry juice') {
    if (m.includes('berry juice')) return true;
  }
  if (f.includes('energy for everyone')) {
    if (m.includes('energy for everyone')) return true;
  }
  if (f.includes('energizing cheer')) {
    if (m.includes('energizing cheer') || m.includes('nuzzle') || m.includes('heal pulse')) return true;
  }
  if (f === 'heal pulse') {
    if (m.includes('heal pulse')) return true;
  }
  if (f.includes('berry burst')) {
    if (m.includes('berry burst') || m.includes('disguise')) return true;
  }
  if (f.includes('ingredient magnet')) {
    if (m.includes('ingredient magnet') || m.includes('present')) return true;
  }
  if (f.includes('skill copy') || f.includes('transform')) {
    if (m.includes('skill copy') || m.includes('transform')) return true;
  }

  if (m.includes(fBase) || (fVariant && m.includes(fVariant))) return true;

  return false;
}

export function getFilteredData() {
  return getCurrentRoster();
}

export function renderApp() {
  updateIslandTriggerCard();
  const mobMaxChk = document.getElementById('mobile-max-skill-toggle');
  if (mobMaxChk) mobMaxChk.checked = isMaxSkillInvestment;
  const deskDeltaChk = document.getElementById('show-level-deltas-toggle');
  if (deskDeltaChk) deskDeltaChk.checked = showLevelDeltas;
  const mobDeltaChk = document.getElementById('mobile-show-level-deltas-toggle');
  if (mobDeltaChk) mobDeltaChk.checked = showLevelDeltas;
  const data = getFilteredData();
  renderFilterChips(data);
  renderTrackMap(data);
  renderRosterTable(data);
}

export function renderFilterChips(data) {
  const filterSection = document.getElementById('filter-section');
  const chipsContainer = document.getElementById('ingredient-filter-chips');
  if (!chipsContainer || !filterSection) return;

  chipsContainer.innerHTML = '';
  const uniqueIngredients = new Set();
  data.forEach(mon => {
    ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach(key => {
      const name = getVal(mon, key);
      const amt = parseFloat(getVal(mon, key.replace('Ingredient', 'Amount'))) || 0;
      if (name && amt > 0) uniqueIngredients.add(name);
    });
  });

  if (uniqueIngredients.size === 0) { filterSection.style.display = 'none'; return; }
  filterSection.style.display = 'block';

  uniqueIngredients.forEach(ingName => {
    const chip = document.createElement('div');
    chip.className = `filter-chip ${activeHighlights.has(ingName) ? 'active' : ''}`;
    chip.innerHTML = `<img src="assets/ingredients/${slugify(ingName)}.png" style="width:28px;height:28px; display:block; margin:0 auto;" title="${ingName}" >`;
    chip.addEventListener('click', () => {
      toggleActiveHighlight(ingName);
      renderApp();
    });
    chipsContainer.appendChild(chip);
  });
}

export function clearFilters() { clearActiveHighlights(); renderApp(); }

export function renderTrackMap(data) {
  const container = document.getElementById('production-tracks-container');
  if (!container) return;
  container.innerHTML = '';
  const ingredientMap = {};

  data.forEach(mon => {
    const species = getVal(mon, 'Pokemon') || 'Mon';
    const nickname = getVal(mon, 'Nickname') || species;

    ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach(key => {
      const ingName = getVal(mon, key);
      const amt = parseFloat(getVal(mon, key.replace('Ingredient', 'Amount'))) || 0;
      if (ingName && amt > 0) {
        if (!ingredientMap[ingName]) ingredientMap[ingName] = [];
        ingredientMap[ingName].push({ nickname, species, amount: amt, monRef: mon });
      }
    });
  });

  let uniqueIngredients = Object.keys(ingredientMap);
  if (activeHighlights.size > 0) uniqueIngredients = uniqueIngredients.filter(ing => activeHighlights.has(ing));
  if (uniqueIngredients.length === 0) { container.innerHTML = '<p>No matching tracks.</p>'; return; }

  const tiers = ['tier-1', 'tier-2', 'tier-3', 'tier-4'];

  uniqueIngredients.forEach(ingName => {
    let producers = ingredientMap[ingName];
    // Filter each track to display ONLY the Top 5 highest daily producers
    producers.sort((a, b) => b.amount - a.amount);
    producers = producers.slice(0, 5);
    producers.sort((a, b) => a.amount - b.amount);

    // Dynamic Scale Calculation per Ingredient Track
    const trackPeakYield = Math.max(...producers.map(p => p.amount), 0);
    const maxScale = Math.max(Math.ceil(trackPeakYield / 10) * 10, 10);
    const step = maxScale / 4;
    const tickValues = [0, Math.round(step), Math.round(step * 2), Math.round(step * 3), maxScale];

    const ingIcon = `assets/ingredients/${slugify(ingName)}.png`;
    const rowElem = document.createElement('div');
    rowElem.className = 'track-row';

    let rowHTML = `
      <div class="track-icon-wrapper">
        <img src="${ingIcon}" class="track-ing-icon" alt="${ingName}" title="${ingName}" >
      </div>
      <div class="track-line-wrapper">
        <div class="scale-ticks">${tickValues.map(t => `<span>${t}</span>`).join('')}</div>
        <div class="track-line"></div>`;

    let lastPos = -100;
    let currentTierIdx = 0;

    producers.forEach(p => {
      const percentPos = Math.min((p.amount / maxScale) * 100, 98);
      const monSprite = getSpriteFromMonData(p.monRef);

      // Node collision prevention by checking distance to previous node
      if (Math.abs(percentPos - lastPos) < 5) {
        currentTierIdx = (currentTierIdx + 1) % tiers.length;
      } else {
        currentTierIdx = 0;
      }
      lastPos = percentPos;

      const tierClass = tiers[currentTierIdx];

      rowHTML += `
        <div class="pokemon-node ${tierClass}" style="left: ${percentPos.toFixed(1)}%;" title="${p.nickname}: ${p.amount.toFixed(1)}">
          <img src="${monSprite}" class="node-sprite" >
          <div class="node-identifier-box">
            <span class="node-nickname">${p.nickname}</span>
            <span class="node-amount">${p.amount.toFixed(1)}</span>
          </div>
        </div>`;
    });
    rowElem.innerHTML = rowHTML + `</div>`;
    container.appendChild(rowElem);
  });
}

export function getInferedEvolutions(mon) {
  let evos = parseInt(getVal(mon, 'Evolutions'));
  if (isNaN(evos)) evos = parseInt(getVal(mon, 'Prior Evolutions'));
  if (!isNaN(evos)) return evos;

  const species = getVal(mon, 'Pokemon');
  const stats = getPokemonStats(species);
  if (stats?.evolution_info?.default_prior_evolutions !== undefined) {
    return stats.evolution_info.default_prior_evolutions;
  }

  const slug = (species || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const familyId = EVOLUTION_FAMILY_MAP[slug];
  if (!familyId) return 0;

  if (familyId === 'eevee_family') return slug === 'eevee' ? 0 : 1;
  if (familyId === 'slowpoke_family') return slug === 'slowpoke' ? 0 : 1;
  if (familyId === 'ralts_family') return slug === 'ralts' ? 0 : (slug === 'kirlia' ? 1 : 2);

  const familyMembers = Object.keys(EVOLUTION_FAMILY_MAP).filter(k => EVOLUTION_FAMILY_MAP[k] === familyId);
  const stage = familyMembers.indexOf(slug);
  return stage > 0 ? stage : 0;
}

function formatBoxLevelBadge(baseLvl, simLvl, isBenchCurrent) {
  const safeBase = parseInt(baseLvl) || 1;
  const safeSim = parseInt(simLvl) || safeBase;
  if (!isBenchCurrent && safeSim > safeBase) {
    return `<span class="bg-blue-600 text-white text-[11px] font-bold px-1.5 py-0.5 rounded mob-card-lvl-badge proj">Lv. ${safeBase} &#8594; ${safeSim}</span>`;
  }
  return `<span class="bg-gray-800 text-white text-[11px] font-bold px-1.5 py-0.5 rounded mob-card-lvl-badge">Lv. ${safeBase}</span>`;
}

function buildBoxSkillRow2Chips(row, cleanSkillName, fallbackYieldsHtml, deltaSkillOutputHtml, hbAuraStr) {
  const yields = row.skillYields || [];
  const skillLower = `${cleanSkillName || ''} ${row.cleanSkillName || ''} ${row.stats?.main_skill || ''}`.toLowerCase();
  let mainChips = '';

  const strComp = yields.find(y => y.type === 'strength' || y.type === 'strength_random');
  const zoneComp = yields.find(y => y.type === 'zone_multiplier');

  if ((skillLower.includes('psystrike') || zoneComp) && zoneComp) {
    const zoneStrNum = Number(zoneComp.zoneBonusStr) || 0;
    const directNum = (strComp && Number.isFinite(Number(strComp.rawStr)))
      ? Number(strComp.rawStr)
      : Math.max(0, (row.dailySkillStr || 0) - zoneStrNum);
    const directStr = Math.round(directNum).toLocaleString();
    const zoneStr = Math.round(zoneStrNum).toLocaleString();
    const zonePct = Number(zoneComp.bAvg || 0).toFixed(1);
    mainChips = `<span class="inline-flex items-center gap-1 font-bold text-blue-700">${renderIcon('zap', { size: 12, className: 'icon-blue' })}+${directStr} Str</span>${deltaSkillOutputHtml}<span class="text-gray-300">&middot;</span><span class="inline-flex items-center gap-1 text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">${renderIcon('orbit', { size: 12, className: 'icon-purple' })}+${zoneStr} Berry Zone Str (${zonePct}% Boost)</span>`;
  } else if (skillLower.includes('bad dreams')) {
    const energyComp = yields.find(y => y.type === 'energy');
    const directNum = (strComp && Number.isFinite(Number(strComp.rawStr))) ? Number(strComp.rawStr) : (row.dailySkillStr || 0);
    const directStr = Math.floor(directNum).toLocaleString();
    const drainEn = Math.abs(Number(energyComp?.dailyYield) || 0).toFixed(1);
    mainChips = `<span class="inline-flex items-center gap-1 font-bold text-blue-700">${renderIcon('zap', { size: 12, className: 'icon-blue' })}+${directStr} Str</span>${deltaSkillOutputHtml}<span class="text-gray-300">&middot;</span><span class="inline-flex items-center gap-1 text-red-700 bg-red-50 px-1.5 py-0.5 rounded border border-red-200">${renderIcon('heartPulse', { size: 12, className: 'icon-rose' })}-${drainEn} Energy (Drain Non-Dark)</span>`;
  } else if (skillLower.includes('lunar blessing')) {
    const energyComp = yields.find(y => y.type === 'energy');
    const selfBerryComp = yields.find(y => y.type === 'berries_self');
    const teamBerryComp = yields.find(y => y.type === 'berries_team');
    const teamEn = Number(energyComp?.dailyYield || 0).toFixed(1);
    const berryCount = Number(selfBerryComp?.dailyYield || 0).toFixed(1);
    const berryStrNum = (selfBerryComp && Number.isFinite(Number(selfBerryComp.skillBerryStrength)))
      ? Number(selfBerryComp.skillBerryStrength)
      : (row.dailySkillStr || 0);
    const berryStr = Math.floor(berryStrNum).toLocaleString();
    const berryName = (row.stats?.berry || row.berry || 'Mago').toLowerCase();
    const teamPart = (teamBerryComp && Number(teamBerryComp.dailyYield) > 0)
      ? `<span class="text-gray-300">&middot;</span><span class="inline-flex items-center gap-1 text-pink-700 bg-pink-50 px-1.5 py-0.5 rounded border border-pink-200"><img src="assets/berries/${berryName}.png" class="w-3.5 h-3.5 object-contain inline-block" alt="${berryName}" onerror="this.src='assets/items/${berryName}berry.png'"/>+${Number(teamBerryComp.dailyYield).toFixed(1)} Team Berries</span>`
      : '';
    mainChips = `<span class="inline-flex items-center gap-1 font-bold text-green-700">${renderIcon('heartPulse', { size: 12, className: 'icon-emerald' })}+${teamEn} Team Energy</span>${deltaSkillOutputHtml}<span class="text-gray-300">&middot;</span><span class="inline-flex items-center gap-1 text-pink-700 bg-pink-50 px-1.5 py-0.5 rounded border border-pink-200"><img src="assets/berries/${berryName}.png" class="w-3.5 h-3.5 object-contain inline-block" alt="${berryName}" onerror="this.src='assets/items/${berryName}berry.png'"/>+${berryCount} Harvested Berries (+${berryStr} Str)</span>${teamPart}`;
  } else if (skillLower.includes('bulk up') || skillLower.includes('cooking assist')) {
    const ingComp = yields.find(y => y.type === 'ingredients');
    const tastyComp = yields.find(y => y.isTasty || y.type === 'tasty_chance' || (y.formatted && (y.formatted.includes('Crit Rate') || y.formatted.includes('Tasty Chance'))));
    const ingCount = Number(ingComp?.dailyYield || 0).toFixed(1);
    const ingStrNum = (ingComp && Number.isFinite(Number(ingComp.rawStr))) ? Number(ingComp.rawStr) : (row.dailySkillStr || 0);
    const ingStr = Math.floor(ingStrNum).toLocaleString();
    const critPct = Number(tastyComp?.dailyYield || 0).toFixed(1);
    mainChips = `<span class="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200"><img src="assets/skills/main_skill.png" class="w-3.5 h-3.5 object-contain inline-block" alt="Ingredients"/>+${ingCount} Ingredients (+${ingStr} Str)</span>${deltaSkillOutputHtml}<span class="text-gray-300">&middot;</span><span class="inline-flex items-center gap-1 text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">${renderIcon('sparkle', { size: 12, className: 'icon-purple' })}+${critPct}% Crit Rate</span>`;
  } else {
    mainChips = fallbackYieldsHtml;
  }

  const hbPart = (hbAuraStr > 0 && getHBMode() === 'team')
    ? `<span class="text-gray-300">&middot;</span><span class="hb-team-aura-badge" style="font-size:0.68rem; padding:1px 6px;" title="Helping Bonus speeds up all 4 teammates by 5% each (+22.1% net team output)">+${Math.round(hbAuraStr).toLocaleString()} Str (HB)</span>`
    : '';

  return `${mainChips}${hbPart}`;
}

export function renderRosterTable(data) {
  const tableSection = document.getElementById('roster-table-section');
  if (tableSection) {
    tableSection.classList.toggle('has-level-deltas', !!showLevelDeltas);
  }
  const tbody = document.getElementById('roster-table-body');
  const mobileCardsContainer = document.getElementById('mobile-roster-cards');
  if (!tbody) return;
  tbody.innerHTML = '';
  if (mobileCardsContainer) mobileCardsContainer.innerHTML = '';
  if (!data || data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px;">Please upload your roster.xlsx file above to populate your Pokémon data.</td></tr>';
    if (mobileCardsContainer) {
      mobileCardsContainer.innerHTML = '<div class="empty-roster-prompt"><p>No Pokémon in this box yet. Tap <strong>+ Add</strong> above or sync from Desktop.</p></div>';
    }
    return;
  }

  let baseFiltered = data;
  if (activeHighlights.size > 0) baseFiltered = data.filter(mon => activeHighlights.has(getVal(mon, 'Ingredient A')) || activeHighlights.has(getVal(mon, 'Ingredient B')) || activeHighlights.has(getVal(mon, 'Ingredient C')));

  // Apply Mobile Quick Specialty Pill Filter
  const activeRole = (typeof window !== 'undefined' && window.appState && window.appState.activeRoleFilter)
    ? window.appState.activeRoleFilter
    : mobileQuickSpecialty;
  if (activeRole && activeRole !== 'ALL' && activeRole.toLowerCase() !== 'all') {
    baseFiltered = baseFiltered.filter(mon => {
      const stats = getPokemonStats(getVal(mon, 'Pokemon') || '');
      const spec = getVal(mon, 'Specialty') || stats?.specialty || '';
      return spec === activeRole;
    });
  }

  // Apply Mobile Quick Search Filter
  if (mobileRosterSearchQuery) {
    baseFiltered = baseFiltered.filter(mon => {
      const species = getVal(mon, 'Pokemon') || '';
      const nick = getVal(mon, 'Nickname') || '';
      const nature = getVal(mon, 'Nature') || '';
      const ingA = getVal(mon, 'Ingredient A') || '';
      const ingB = getVal(mon, 'Ingredient B') || '';
      const ingC = getVal(mon, 'Ingredient C') || '';
      const stats = getPokemonStats(species);
      const skill = stats?.main_skill || getVal(mon, 'Main Skill') || '';
      const blob = `${species} ${nick} ${nature} ${ingA} ${ingB} ${ingC} ${skill} ${stats?.berry || ''}`.toLowerCase();
      return blob.includes(mobileRosterSearchQuery);
    });
  }

  // Apply multi-category filters
  if (hasActiveFilters()) {
    baseFiltered = baseFiltered.filter(mon => {
      const ingA = getVal(mon, 'Ingredient A'), ingB = getVal(mon, 'Ingredient B'), ingC = getVal(mon, 'Ingredient C');
      if (activeFilters.ingredients.size > 0) {
        const hasIng = [...activeFilters.ingredients].every(f => ingA === f || ingB === f || ingC === f);
        if (!hasIng) return false;
      }
      if (activeFilters.skills.size > 0) {
        let sk = getVal(mon, 'Main Skill');
        if (!sk) {
          const stats = getPokemonStats(getVal(mon, 'Pokemon') || '');
          sk = stats?.main_skill || '';
        }
        if (typeof sk === 'object') sk = sk.name || '';
        sk = typeof sk === 'string' ? sk : '';
        const matchFound = [...activeFilters.skills].some(filterSkill => isSkillMatch(filterSkill, sk));
        if (!matchFound) return false;
      }
      if (activeFilters.types.size > 0) {
        // Berry-based Sleep type lookup
        const stats = getPokemonStats(getVal(mon, 'Pokemon') || '');
        const berryType = stats?.berry ? BERRY_SLEEP_TYPE[stats.berry] : null;
        if (!berryType) return false;
        const matchFound = [...activeFilters.types].some(t => t.toLowerCase() === berryType.toLowerCase());
        if (!matchFound) return false;
      }
      if (activeFilters.specialties.size > 0) {
        const spec = getVal(mon, 'Specialty') || mon._stats?.specialty || mon.stats?.specialty || '';
        if (!activeFilters.specialties.has(spec)) return false;
      }
      if (activeFilters.subskills && activeFilters.subskills.size > 0) {
        let rawSubs = getVal(mon, 'Subskills') || mon.subskills || [];
        if (typeof rawSubs === 'string') {
          try { rawSubs = JSON.parse(rawSubs); } catch (e) { rawSubs = []; }
        }
        const monSubNames = (Array.isArray(rawSubs) ? rawSubs : []).map(s => {
          const sName = typeof s === 'string' ? s : (s?.name || '');
          return sName.toLowerCase().trim();
        });
        const matchFound = [...activeFilters.subskills].every(filterSub => {
          const lowerFilter = filterSub.toLowerCase().trim();
          return monSubNames.includes(lowerFilter);
        });
        if (!matchFound) return false;
      }
      if (activeFilters.tags && activeFilters.tags.size > 0) {
        let rawTags = mon.tags || getVal(mon, 'tags') || [];
        if (typeof rawTags === 'string') {
          try { rawTags = JSON.parse(rawTags); } catch (e) { rawTags = rawTags ? [rawTags] : []; }
        }
        const monTagList = (Array.isArray(rawTags) ? rawTags : []).map(t => String(t).toLowerCase().trim());
        const matchFound = [...activeFilters.tags].every(filterTag => {
          const lowerFilter = String(filterTag).toLowerCase().trim();
          return monTagList.includes(lowerFilter);
        });
        if (!matchFound) return false;
      }
      return true;
    });
  }

  const dashCtx = getDashboardEffectiveContext();
  const currentBench = getBenchmarkLevel();
  const isBenchCurrent = isCurrentBenchmark(currentBench);
  const maxSeedsActive = getMaxSkillSeeds();
  currentRenderedRows = baseFiltered.map((mon, idx) => {
    const species = getVal(mon, 'Pokemon') || '';
    const stats = getPokemonStats(species);
    const lvl = parseInt(getVal(mon, 'Level')) || 30;

    let simLvl = lvl;
    if (!isBenchCurrent) {
      simLvl = Math.max(lvl, parseInt(currentBench) || lvl);
    }

    const nature = getVal(mon, 'Nature') || 'Hardy';
    let subskills = [];
    try { subskills = JSON.parse(getVal(mon, 'Subskills') || '[]'); } catch (e) { }

    let sim;
    let baseSim = null;
    if (stats) {
      sim = calcProduction(
        species,
        simLvl,
        nature,
        subskills,
        getVal(mon, 'Ingredient B'),
        getVal(mon, 'Ingredient C'),
        getInferedEvolutions(mon),
        parseInt(getVal(mon, 'Skill Seeds')) || 0,
        dashCtx.favBerries,
        currentAreaBonus,
        maxSeedsActive,
        activeMealIngredients,
        dashCtx.expertSettings,
        dashCtx.eventCfg
      );

      const isBenchmarkOrSeedActive = !isBenchCurrent || maxSeedsActive;
      if (showLevelDeltas && isBenchmarkOrSeedActive) {
        if (simLvl === lvl && !isMaxSkillInvestment) {
          baseSim = sim;
        } else {
          baseSim = calcProduction(
            species,
            lvl,
            nature,
            subskills,
            getVal(mon, 'Ingredient B'),
            getVal(mon, 'Ingredient C'),
            getInferedEvolutions(mon),
            parseInt(getVal(mon, 'Skill Seeds')) || 0,
            dashCtx.favBerries,
            currentAreaBonus,
            false,
            activeMealIngredients,
            dashCtx.expertSettings,
            dashCtx.eventCfg
          );
        }
      }
    }

    const baseAggIngs = {};
    if (baseSim && baseSim.slotYields && baseSim.slotYields.length > 0) {
      baseSim.slotYields.forEach(sy => {
        if (!sy || sy.amount <= 0) return;
        if (!baseAggIngs[sy.name]) baseAggIngs[sy.name] = { amount: 0, strength: 0 };
        baseAggIngs[sy.name].amount += sy.amount;
      });
      const areaBonusMult = 1 + (currentAreaBonus / 100);
      const dishEvalMult = Number(baseSim.dishEvalMult) || 1.0;
      Object.entries(baseAggIngs).forEach(([iName, iData]) => {
        const mealData = activeMealIngredients[iName];
        if (mealData) {
          const base = INGREDIENT_BASE_STRENGTH[iName] || 90;
          const boostedQty = Math.min(iData.amount, mealData.target);
          const excessQty = Math.max(0, iData.amount - mealData.target);
          baseAggIngs[iName].strength = (((boostedQty * base * mealData.multiplier) + (excessQty * base)) * areaBonusMult) * dishEvalMult;
        } else {
          baseAggIngs[iName].strength = (iData.amount * (INGREDIENT_BASE_STRENGTH[iName] || 90) * areaBonusMult) * dishEvalMult;
        }
      });
    }

    const baseBerries = baseSim ? parseFloat(baseSim.totalBerries) : (sim ? parseFloat(sim.totalBerries) : 0);
    const baseBerryStr = baseSim ? baseSim.dailyBerryStrength : (sim ? sim.dailyBerryStrength : 0);
    const baseIngStr = baseSim ? baseSim.dailyIngredientStrength : (sim ? sim.dailyIngredientStrength : 0);
    const baseSkillStr = baseSim ? baseSim.dailySkillStrength : (sim ? sim.dailySkillStrength : 0);
    const baseSkills = baseSim ? parseFloat(baseSim.expectedSkills) : (sim ? parseFloat(sim.expectedSkills) : 0);
    const baseSkillYield = baseSim ? (baseSim.dailySkillYield || 0) : (sim ? (sim.dailySkillYield || 0) : 0);
    const baseTotalStr = baseSim ? (baseBerryStr + baseIngStr + baseSkillStr) : (sim ? (sim.dailyBerryStrength + sim.dailyIngredientStrength + sim.dailySkillStrength) : 0);
    const baseSkillLevel = baseSim ? baseSim.skillLevel : (sim ? sim.skillLevel : (parseInt(getVal(mon, 'Skill Level')) || 1));

    return {
      globalIdx: globalData.indexOf(mon),
      mon: mon,
      sim: sim,
      hasHB: sim ? !!sim.hasHB : false,
      hbAuraStr: sim ? (sim.hbTeamAuraStrength || 0) : 0,
      dex: parseInt(getVal(mon, 'National Dex #') || getVal(mon, 'Dex')) || 9999,
      species: species,
      nickname: getVal(mon, 'Nickname') || species,
      level: lvl,
      simLvl: simLvl,
      nature: nature,
      subskills: subskills,
      statusVal: getVal(mon, 'Status'),
      stats: stats,
      calcBerries: sim ? parseFloat(sim.totalBerries) : 0,
      cleanSkillName: (() => {
        const name = typeof (getVal(mon, 'Main Skill') || stats?.main_skill) === 'object' ? (getVal(mon, 'Main Skill') || stats?.main_skill).name : (getVal(mon, 'Main Skill') || stats?.main_skill || '');
        if (name.includes('(')) {
          const match = name.match(/(.*?)\s*\((.*?)\)/);
          if (match) return MAIN_SKILLS_DB[match[2].trim()] ? match[2].trim() : match[1].trim();
        }
        return name.trim();
      })(),
      skillLevel: sim ? sim.skillLevel : (parseInt(getVal(mon, 'Skill Level')) || 1),
      calcSkills: sim ? parseFloat(sim.expectedSkills) : 0,
      dailyBerryStr: sim ? sim.dailyBerryStrength : 0,
      dailyIngStr: sim ? sim.dailyIngredientStrength : 0,
      dailySkillStr: sim ? sim.dailySkillStrength : 0,
      ingredientCount: sim ? sim.slotYields.reduce((sum, slot) => sum + (slot ? slot.amount : 0), 0) : 0,
      strNum: sim ? (sim.totalStrength != null ? sim.totalStrength : (sim.dailyBerryStrength + sim.dailyIngredientStrength + sim.dailySkillStrength)) : 0,
      simulatedSlotYields: sim ? sim.slotYields : [],
      skillType: sim ? sim.skillType : '',
      dailySkillYield: sim ? sim.dailySkillYield : 0,
      skillYields: sim ? sim.skillYields : [],
      eventBadges: sim ? (sim.eventBadges || []) : [],
      rawSkillLevelBoost: sim ? (sim.rawSkillLevelBoost || 0) : 0,
      extraIngDrop: sim ? (sim.extraIngDrop || 0) : 0,
      skillTriggerMult: sim ? (sim.skillTriggerMult || 1.0) : 1.0,
      dishEvalMult: sim ? (sim.dishEvalMult || 1.0) : 1.0,
      isFavoriteBerry: sim ? !!sim.isFavorite : false,
      isMainFavBerry: sim ? !!sim.isMainFav : false,
      baseSim: baseSim,
      baseAggIngs: baseAggIngs,
      baseBerries: baseBerries,
      baseBerryStr: baseBerryStr,
      baseIngStr: baseIngStr,
      baseSkillStr: baseSkillStr,
      baseSkills: baseSkills,
      baseSkillYield: baseSkillYield,
      baseTotalStr: baseTotalStr,
      baseSkillLevel: baseSkillLevel,
      hasDelta: !!(showLevelDeltas && (!isBenchCurrent || maxSeedsActive) && baseSim && (simLvl > lvl || maxSeedsActive))
    };
  });

  const sortSelectEl = document.getElementById('sort-select');
  const activeSortCol = sortSelectEl ? sortSelectEl.value : sortColumn;
  const sortDirBtnEl = document.getElementById('sort-dir-btn');
  const activeSortDir = (sortDirBtnEl && typeof sortDirBtnEl.textContent === 'string') ? (sortDirBtnEl.textContent.includes('Asc') ? 'asc' : 'desc') : sortDirection;

  currentRenderedRows.sort((a, b) => {
    let valA, valB;
    if (activeSortCol === 'dex') { valA = parseInt(getVal(a, 'National Dex #') || getVal(a, 'Dex')) || 9999; valB = parseInt(getVal(b, 'National Dex #') || getVal(b, 'Dex')) || 9999; }
    if (['amtA', 'amtB', 'amtC'].includes(activeSortCol)) {
      const key = activeSortCol.replace('amt', 'Amount ');
      valA = parseFloat(getVal(a.mon, key)) || 0;
      valB = parseFloat(getVal(b.mon, key)) || 0;
    } else if (['species', 'nickname', 'level', 'status'].includes(activeSortCol)) {
      const colMap = { species: 'Pokemon', nickname: 'Nickname', level: 'Level', status: 'Status' };
      valA = (getVal(a.mon, colMap[activeSortCol]) || '').toString().toLowerCase();
      valB = (getVal(b.mon, colMap[activeSortCol]) || '').toString().toLowerCase();
    } else {
      switch (activeSortCol) {
        case 'dex': valA = a.dex; valB = b.dex; break;
        case 'berries': valA = a.calcBerries; valB = b.calcBerries; break;
        case 'skills': valA = a.calcSkills; valB = b.calcSkills; break;
        case 'totalStr': valA = a.strNum; valB = b.strNum; break;
        case 'ingredientCount': valA = a.ingredientCount; valB = b.ingredientCount; break;
        default: valA = a.dex; valB = b.dex;
      }
    }
    if (valA < valB) return activeSortDir === 'asc' ? -1 : 1; if (valA > valB) return activeSortDir === 'asc' ? 1 : -1; return 0;
  });

  document.querySelectorAll('.sortable-th').forEach(th => {
    th.classList.remove('active-sort'); const icon = th.querySelector('.sort-icon'); if (icon) icon.textContent = '↕';
    if (th.getAttribute('data-sort-col') === sortColumn) { th.classList.add('active-sort'); if (icon) icon.textContent = sortDirection === 'asc' ? '' : ''; }
  });

  const SUBSKILL_ABBREVS = {
    "Berry Finding S": "BFS", "Helping Bonus": "HB", "Helping Speed M": "HSM", "Helping Speed S": "HSS",
    "Ingredient Finder M": "IFM", "Ingredient Finder S": "IFS", "Skill Trigger M": "STM", "Skill Trigger S": "STS",
    "Skill Level Up M": "SLUM", "Skill Level Up S": "SLUS", "Inventory Up L": "InvL", "Inventory Up M": "InvM", "Inventory Up S": "InvS",
    "Sleep EXP Bonus": "SleepEXP", "Dream Shard Bonus": "DSB", "Energy Recovery Bonus": "ERB", "Research EXP Bonus": "ResEXP"
  };

  let htmlStr = '';
  let mobileCardsHtml = '';
  currentRenderedRows.forEach(row => {
    // Berry Column
    const berryName = row.stats ? row.stats.berry : '';
    const isFavorite = row.isFavoriteBerry || dashCtx.favBerries.includes(berryName);
    const isMainFav = row.isMainFavBerry || (dashCtx.expertSettings?.useExpertSlots && dashCtx.expertSettings?.expertMainBerry === berryName);
    const highlightStyle = isFavorite
      ? (isMainFav ? `box-shadow: 0 0 0 2px #d97706, 0 0 8px #f59e0b; border-radius:50%; background:#fffbeb;` : `box-shadow: 0 0 0 2px #fbbf24, 0 0 8px #f59e0b; border-radius:50%; background:#fffbeb;`)
      : ``;
    const starBadge = ``;

    let deltaBerryStrHtml = '';
    let mobDeltaBerryStrHtml = '';
    if (row.hasDelta) {
      const bsDelta = row.dailyBerryStr - row.baseBerryStr;
      if (Math.abs(bsDelta) >= 1) {
        const bsSign = bsDelta >= 0 ? '+' : '';
        const bsCls = bsDelta >= 0 ? 'pos' : 'neg';
        deltaBerryStrHtml = `<span class="delta-accent ${bsCls}" style="margin-left:4px;">(${bsSign}${Math.round(bsDelta).toLocaleString()})</span>`;
        mobDeltaBerryStrHtml = `<span class="delta-accent ${bsCls}" style="margin-left:2px;">(${bsSign}${Math.round(bsDelta).toLocaleString()})</span>`;
      }
    }

    const berryHTML = `
      <div class="berry-cell-wrapper" style="display:inline-flex; flex-direction:column; align-items:flex-start; gap:2px; font-size:0.85rem; white-space:nowrap;">
        <div style="display:inline-flex; align-items:center; gap:5px;">
          <div style="position:relative; ${highlightStyle}">
            <img src="assets/items/${slugify(berryName)}berry.png" style="width:24px;height:24px; display:block;" onerror="this.onerror=null; this.src='assets/items/sitrusberry.png'" />
            ${starBadge}
          </div>
          <strong style="color:#1e293b; font-size:0.92rem; line-height:1.1;">${row.calcBerries > 0 ? row.calcBerries.toFixed(1) : '---'}</strong>
        </div>
        <div style="display:inline-flex; align-items:center; font-size:0.78rem; color:#16a34a; font-weight:bold; line-height:1.1; white-space:nowrap;">
          <span>+${Math.floor(row.dailyBerryStr).toLocaleString()} Str</span>${deltaBerryStrHtml}
        </div>
      </div>
    `;

    // Main Skill Column
    let cleanSkillName = row.stats ? row.stats.main_skill : '';
    const skillLvl = row.skillLevel || 1;
    const skillBoostBadge = row.rawSkillLevelBoost > 0
      ? `<span class="skill-boost-pill" title="Temporary Event Boost +${row.rawSkillLevelBoost}">+${row.rawSkillLevelBoost}</span>`
      : '';
    const procBoostBadge = row.skillTriggerMult > 1.0
      ? `<span class="ev-buff-badge ev-buff-trig" style="margin-left:4px; font-size:0.65rem;">${row.skillTriggerMult}x Proc</span>`
      : '';

    let deltaProcsHtml = '';
    let mobDeltaProcsHtml = '';
    let deltaSkillLvlHtml = '';
    let deltaSkillOutputHtml = '';

    if (row.hasDelta) {
      const pDelta = row.calcSkills - row.baseSkills;
      if (Math.abs(pDelta) >= 0.01) {
        const pSign = pDelta >= 0 ? '+' : '';
        const pCls = pDelta >= 0 ? 'pos' : 'neg';
        deltaProcsHtml = `<span class="delta-accent ${pCls}" style="margin-left:2px;">(${pSign}${pDelta.toFixed(2)})</span>`;
        mobDeltaProcsHtml = `<span class="delta-accent ${pCls}" style="margin-left:2px;">(${pSign}${pDelta.toFixed(2)})</span>`;
      }
      if (row.skillLevel > row.baseSkillLevel) {
        deltaSkillLvlHtml = `<span class="delta-accent pos" style="margin-left:2px;">(+${row.skillLevel - row.baseSkillLevel})</span>`;
      }

      if (row.dailySkillStr > 0 || (row.baseSim && row.baseSim.dailySkillStrength > 0)) {
        const sDelta = row.dailySkillStr - (row.baseSim ? row.baseSim.dailySkillStrength : 0);
        if (Math.abs(sDelta) >= 1) {
          const sSign = sDelta >= 0 ? '+' : '';
          const sCls = sDelta >= 0 ? 'pos' : 'neg';
          deltaSkillOutputHtml = `<span class="delta-accent ${sCls}" style="margin-left:4px;">(${sSign}${Math.round(sDelta).toLocaleString()} Str)</span>`;
        }
      } else if (row.skillYields && row.skillYields.length > 0 && row.baseSim && row.baseSim.skillYields && row.baseSim.skillYields.length > 0) {
        const projY = row.skillYields[0];
        const baseY = row.baseSim.skillYields[0];
        const yDelta = (projY.dailyYield || 0) - (baseY.dailyYield || 0);
        if (projY.type && projY.type.startsWith('energy')) {
          if (Math.abs(yDelta) >= 0.1) {
            const ySign = yDelta >= 0 ? '+' : '';
            const yCls = yDelta >= 0 ? 'pos' : 'neg';
            deltaSkillOutputHtml = `<span class="delta-accent ${yCls}" style="margin-left:4px;">(${ySign}${yDelta.toFixed(1)})</span>`;
          }
        } else if (projY.type && projY.type.startsWith('ingredients')) {
          if (Math.abs(yDelta) >= 0.1) {
            const ySign = yDelta >= 0 ? '+' : '';
            const yCls = yDelta >= 0 ? 'pos' : 'neg';
            deltaSkillOutputHtml = `<span class="delta-accent ${yCls}" style="margin-left:4px;">(${ySign}${yDelta.toFixed(1)} Ing)</span>`;
          }
        } else if (projY.type && (projY.type.startsWith('pot') || (projY.formatted && projY.formatted.includes('Pot')))) {
          if (Math.abs(yDelta) >= 0.1) {
            const ySign = yDelta >= 0 ? '+' : '';
            const yCls = yDelta >= 0 ? 'pos' : 'neg';
            deltaSkillOutputHtml = `<span class="delta-accent ${yCls}" style="margin-left:4px;">(${ySign}${yDelta.toFixed(1)})</span>`;
          }
        } else if (projY.type && (projY.type.includes('tasty') || projY.type.includes('crit') || (projY.formatted && (projY.formatted.includes('Crit') || projY.formatted.includes('Tasty'))))) {
          if (Math.abs(yDelta) >= 0.1) {
            const ySign = yDelta >= 0 ? '+' : '';
            const yCls = yDelta >= 0 ? 'pos' : 'neg';
            deltaSkillOutputHtml = `<span class="delta-accent ${yCls}" style="margin-left:4px;">(${ySign}${yDelta.toFixed(1)}%)</span>`;
          }
        } else if (projY.type && projY.type.startsWith('dream_shards')) {
          if (Math.abs(yDelta) >= 1) {
            const ySign = yDelta >= 0 ? '+' : '';
            const yCls = yDelta >= 0 ? 'pos' : 'neg';
            deltaSkillOutputHtml = `<span class="delta-accent ${yCls}" style="margin-left:4px;">(${ySign}${Math.round(yDelta).toLocaleString()} Shards)</span>`;
          }
        } else if (Math.abs(yDelta) >= 0.1) {
          const ySign = yDelta >= 0 ? '+' : '';
          const yCls = yDelta >= 0 ? 'pos' : 'neg';
          deltaSkillOutputHtml = `<span class="delta-accent ${yCls}" style="margin-left:4px;">(${ySign}${yDelta.toFixed(1)})</span>`;
        }
      }
    }

    let skillYieldStr = '';
    let mobSkillYieldStr = '';
    let compactSkillSummary = 'Varies';

    if (row.skillYields && row.skillYields.length > 0) {
      compactSkillSummary = escapeHtml(stripHtmlTags(row.skillYields.map(sy => sy.formatted || '').join(' | ')) || 'Varies');
      skillYieldStr = row.skillYields.map((sy, idx) => {
        let color = '#64748b';
        if (sy.type === 'zone_multiplier' || sy.type === 'berry_zone' || sy.formatted.includes('Zone')) color = '#a855f7';
        else if (sy.formatted.includes(' Str') || sy.formatted.includes('(+')) color = '#0ea5e9';
        if (sy.formatted.includes('Ing')) color = '#10b981';
        if (sy.formatted.includes('Energy')) color = '#f59e0b';
        if (sy.formatted.includes('Shards')) color = '#8b5cf6';
        if (sy.formatted.includes('Pot')) color = '#ef4444';
        if (sy.formatted.includes('Crit Rate') || sy.formatted.includes('Tasty Chance')) color = '#ec4899';
        if (sy.formatted.includes('Berry Juice')) color = '#ea580c';
        const inlineDelta = (idx === 0) ? deltaSkillOutputHtml : '';
        const targetLabelHtml = sy.targetLabel ? `<div style="font-size:0.72rem; color:#64748b; font-weight:600; line-height:1.2;">${sy.targetLabel}</div>` : '';
        return `${targetLabelHtml}<div style="display:inline-flex; align-items:center; font-size:0.8rem; color:${color}; font-weight:bold; white-space:nowrap;"><span>${sy.formatted}</span>${inlineDelta}</div>`;
      }).join('');
      mobSkillYieldStr = row.skillYields.map((sy, idx) => {
        let color = '#64748b';
        if (sy.type === 'zone_multiplier' || sy.type === 'berry_zone' || sy.formatted.includes('Zone')) color = '#7e22ce';
        else if (sy.formatted.includes(' Str') || sy.formatted.includes('(+')) color = '#0ea5e9';
        if (sy.formatted.includes('Ing')) color = '#10b981';
        if (sy.formatted.includes('Energy')) color = '#f59e0b';
        if (sy.formatted.includes('Shards')) color = '#8b5cf6';
        if (sy.formatted.includes('Pot')) color = '#ef4444';
        if (sy.formatted.includes('Crit Rate') || sy.formatted.includes('Tasty Chance')) color = '#ec4899';
        if (sy.formatted.includes('Berry Juice')) color = '#ea580c';
        const inlineDelta = (idx === 0) ? deltaSkillOutputHtml : '';
        const targetLabelHtml = sy.targetLabel ? `<span style="font-size:0.72rem; color:#64748b; font-weight:600; margin-right:4px;">${sy.targetLabel}</span>` : '';
        const cleanFmt = String(sy.formatted || '').replace(/<br\s*\/?>/gi, ' · ');
        return `${targetLabelHtml}<span class="box-skill-yield-item" style="display:inline-flex; align-items:center; flex-wrap:wrap; gap:4px; font-size:0.78rem; color:${color}; font-weight:700;"><span>${cleanFmt}</span>${inlineDelta}</span>`;
      }).join('<span class="text-gray-300">&middot;</span>');
    } else {
      skillYieldStr = `<div style="display:inline-flex; align-items:center; font-size:0.8rem; color:#64748b; font-weight:bold; white-space:nowrap;"><span>Varies</span>${deltaSkillOutputHtml}</div>`;
      mobSkillYieldStr = `<span style="display:inline-flex; align-items:center; font-size:0.78rem; color:#64748b; font-weight:700;"><span>Varies</span>${deltaSkillOutputHtml}</span>`;
    }

    const rowHbAuraStr = (row.sim && row.sim.hasHB && getHBMode() === 'team') ? (row.sim.hbTeamAuraStrength || 0) : 0;
    const standardizedSkillRow2 = buildBoxSkillRow2Chips(row, cleanSkillName, mobSkillYieldStr, deltaSkillOutputHtml, rowHbAuraStr);

    const skillHTML = `
      <div style="display:flex; flex-direction:column; gap:2px; font-size:0.82rem; white-space:nowrap; overflow:hidden;">
        <div style="font-size:0.72rem; color:#64748b; line-height:1.2; font-weight:bold; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(cleanSkillName)}">
          ${escapeHtml(cleanSkillName)} <span style="color:#0ea5e9;">(Lv. ${skillLvl})</span>${deltaSkillLvlHtml}${skillBoostBadge}
        </div>
        <div style="display:flex; align-items:center; gap:4px; white-space:nowrap;">
          <strong>${row.calcSkills > 0 ? row.calcSkills.toFixed(2) : '---'}</strong> procs ${deltaProcsHtml}${procBoostBadge}
        </div>
        <div style="display:flex; flex-direction:column; gap:1px; white-space:nowrap;">
          ${skillYieldStr}
          ${(row.sim && row.sim.hasHB && row.sim.hbTeamAuraStrength > 0 && getHBMode() === 'team') ? `
            <div class="hb-team-aura-badge" title="Helping Bonus speeds up all 4 teammates by 5% each (+22.1% net team output)">
              ${renderIcon('star', { size: 12, className: 'w-3 h-3 icon-purple' })} +${Math.round(row.sim.hbTeamAuraStrength).toLocaleString()} Str (HB Aura)
            </div>
          ` : ''}
        </div>
      </div>
    `;

    // Consolidated Ingredients Column
    const aggIngs = {};
    const areaBonusMult = 1 + (currentAreaBonus / 100);
    const dishEvalMult = Number(row.dishEvalMult) || 1.0;
    if (row.ingredientCount > 0 && row.simulatedSlotYields) {
      row.simulatedSlotYields.forEach(sy => {
        if (!sy || sy.amount <= 0) return;
        if (!aggIngs[sy.name]) aggIngs[sy.name] = { amount: 0, strength: 0 };
        aggIngs[sy.name].amount += sy.amount;
      });
      Object.entries(aggIngs).forEach(([iName, iData]) => {
        const mealData = activeMealIngredients[iName];
        if (mealData) {
          const base = INGREDIENT_BASE_STRENGTH[iName] || 90;
          const boostedQty = Math.min(iData.amount, mealData.target);
          const excessQty = Math.max(0, iData.amount - mealData.target);
          aggIngs[iName].strength = (((boostedQty * base * mealData.multiplier) + (excessQty * base)) * areaBonusMult) * dishEvalMult;
        } else {
          aggIngs[iName].strength = (iData.amount * (INGREDIENT_BASE_STRENGTH[iName] || 90) * areaBonusMult) * dishEvalMult;
        }
      });
    }

    const extraIngTag = row.extraIngDrop > 0
      ? `<span class="ev-buff-badge ev-buff-ing" style="font-size:0.62rem; padding:1px 4px; margin-bottom:2px; white-space:nowrap; width:fit-content;">+${row.extraIngDrop} Ing/Help</span>`
      : '';

    let ingHTML = `<div class="ing-cell-wrapper" style="display:inline-flex; flex-direction:column; align-items:flex-start; gap:3px; max-width:100%;">${extraIngTag}`;
    let mobileIngIconsHTML = '';
    if (Object.keys(aggIngs).length > 0) {
      Object.entries(aggIngs).forEach(([iName, iData]) => {
        const isMatched = !!activeMealIngredients[iName];
        const glowStyle = isMatched ? `box-shadow: 0 0 6px 2px rgba(16,185,129,0.4); background: #ecfdf5; border-color: #34d399;` : `background:#f8fafc; border:1px solid #e2e8f0;`;
        const valColor = isMatched ? `color:#059669;` : ``;

        let deltaIngPill = '';
        let mobDeltaIngPill = '';
        if (row.hasDelta) {
          const baseAmt = (row.baseAggIngs && row.baseAggIngs[iName]) ? row.baseAggIngs[iName].amount : 0;
          if (baseAmt <= 0.01) {
            deltaIngPill = `<span class="delta-ing-pill new" title="Newly unlocked ingredient at benchmark level">NEW +${iData.amount.toFixed(1)}</span>`;
            mobDeltaIngPill = `<span class="delta-ing-pill new" style="font-size:0.58rem; padding:0 2px;">NEW</span>`;
          } else {
            const ingDelta = iData.amount - baseAmt;
            if (Math.abs(ingDelta) >= 0.05) {
              const iSign = ingDelta > 0 ? '+' : '';
              const iCls = ingDelta > 0 ? 'pos' : 'neg';
              deltaIngPill = `<span class="delta-ing-pill ${iCls}">(${iSign}${ingDelta.toFixed(1)})</span>`;
              mobDeltaIngPill = `<span class="delta-ing-pill ${iCls}" style="font-size:0.58rem; padding:0 2px;">${iSign}${ingDelta.toFixed(1)}</span>`;
            }
          }
        }

        ingHTML += `
          <div class="ing-item-pill" style="display:inline-flex; align-items:center; gap:4px; font-size:0.8rem; padding:2px 6px; border-radius:6px; width:fit-content; white-space:nowrap; ${glowStyle}">
            <img src="assets/ingredients/${slugify(iName)}.png" style="width:20px;height:20px; flex-shrink:0;" />
            <strong style="min-width:24px; ${valColor}">${iData.amount.toFixed(1)}</strong>
            ${deltaIngPill}
            <span style="font-size:0.72rem; color:#d97706; font-weight:bold; margin-left:4px; white-space:nowrap;">+${Math.floor(iData.strength).toLocaleString()}</span>
          </div>
        `;
        mobileIngIconsHTML += `
          <span class="mob-ing-mini-pill ${isMatched ? 'matched' : ''}" title="${escapeHtml(iName)}: ${iData.amount.toFixed(1)}/d">
            <img src="assets/ingredients/${slugify(iName)}.png" class="w-[18px] h-[18px] inline object-contain" alt="${escapeHtml(iName)}" />
            <strong>${iData.amount.toFixed(1)}</strong>
            ${mobDeltaIngPill}
          </span>
        `;
      });
    } else {
      ingHTML += `<span style="color:#94a3b8; font-size:0.85rem;">---</span>`;
      mobileIngIconsHTML = `<span style="color:#94a3b8; font-size:0.75rem;">---</span>`;
    }
    ingHTML += `</div>`;

    // Species Column: Ingredient Slots Preview
    const ingA = getVal(row.mon, 'Ingredient A') || (row.stats ? row.stats.ingredient : '');
    const ingB = getVal(row.mon, 'Ingredient B') || ingA;
    const ingC = getVal(row.mon, 'Ingredient C') || ingA;
    const slots = [{ lvl: 1, name: ingA }, { lvl: 30, name: ingB }, { lvl: 60, name: ingC }];
    let ingPreviewHTML = `<div style="display:flex; gap:2px; margin-right:6px;">`;
    let mobSlotChainHTML = `<div style="display:inline-flex; gap:2px; align-items:center;">`;
    slots.forEach(slot => {
      const isLocked = row.simLvl < slot.lvl;
      const filter = isLocked ? `opacity:0.35; filter:grayscale(100%);` : ``;
      const safeSlotName = escapeHtml(slot.name);
      ingPreviewHTML += `<img src="assets/ingredients/${slugify(slot.name)}.png" style="width:26px;height:26px; ${filter}" title="${safeSlotName} (Lv ${slot.lvl})" />`;
      mobSlotChainHTML += `<img src="assets/ingredients/${slugify(slot.name)}.png" class="w-[18px] h-[18px] object-contain inline" style="${filter}" title="${safeSlotName} (Lv ${slot.lvl})" />`;
    });
    ingPreviewHTML += `</div>`;
    mobSlotChainHTML += `</div>`;

    // Species Column: Nature & Badges
    const natureHTML = `<span style="background:#e2e8f0; color:#334155; padding:2px 4px; border-radius:4px; font-weight:bold; font-size:0.65rem;">${escapeHtml(row.nature)}</span>`;
    let subskillHTML = '';
    let mobSubskillHTML = '';
    const goldSubs = new Set(["Berry Finding S", "Helping Bonus", "Skill Level Up M", "Sleep EXP Bonus", "Research EXP Bonus", "Dream Shard Bonus", "Energy Recovery Bonus"]);
    const silverSubs = new Set(["Helping Speed M", "Ingredient Finder M", "Skill Trigger M", "Skill Level Up S", "Inventory Up L", "Inventory Up M"]);
    row.subskills.forEach((sk) => {
      const rawLvl = parseInt(sk.level) || 0;
      const effLvl = rawLvl === 75 ? 70 : (rawLvl === 100 ? 80 : rawLvl);
      const isLocked = effLvl > row.simLvl;
      const filter = isLocked ? `opacity:0.4; filter:grayscale(100%);` : ``;
      const abbrev = SUBSKILL_ABBREVS[sk.name] || sk.name;
      let tierCls = 'mob-sub-white';
      let deskTierCls = 'sub-white';
      let deskStyle = 'background:#f8fafc; color:#475569; border:1px solid #cbd5e1;';
      if (sk.name === 'Helping Bonus' && !isLocked && getHBMode() === 'team') {
        tierCls = 'mob-sub-purple';
        deskTierCls = 'sub-purple-hb';
        deskStyle = 'background:#f3e8ff; color:#7e22ce; border:1px solid #c084fc; box-shadow:0 0 5px rgba(168,85,247,0.35);';
      } else if (goldSubs.has(sk.name)) {
        tierCls = 'mob-sub-gold';
        deskTierCls = 'sub-gold';
        deskStyle = 'background:#fef08a; color:#854d0e; border:1px solid #ca8a04;';
      } else if (silverSubs.has(sk.name)) {
        tierCls = 'mob-sub-silver';
        deskTierCls = 'sub-silver';
        deskStyle = 'background:#e2e8f0; color:#334155; border:1px solid #94a3b8;';
      }
      const safeSkName = escapeHtml(sk.name);
      subskillHTML += `<span class="${deskTierCls}" style="${deskStyle} padding:2px 4px; border-radius:4px; font-weight:bold; font-size:0.6rem; white-space:nowrap; ${filter}" title="${safeSkName} (Lv ${sk.level})">${escapeHtml(abbrev)}</span>`;
      mobSubskillHTML += `<span class="mob-sub-badge ${tierCls} ${isLocked ? 'locked' : ''}" title="Lv.${sk.level}: ${safeSkName}">${escapeHtml(abbrev)}</span>`;
    });

    // Event buff chips in species column
    const eventBadgesHTML = (row.eventBadges && row.eventBadges.length > 0)
      ? `<div style="display:inline-flex; gap:3px; align-items:center; flex-wrap:wrap; margin-left:4px;">${row.eventBadges.map(b => `<span class="ev-buff-badge ${b.cls || ''}" title="${escapeHtml(b.text)}">${escapeHtml(b.shortText || b.text)}</span>`).join('')}</div>`
      : '';

    // Total Strength Gauge & Delta Badge (4-Color Stacked Bar: Berry Green, Ing Orange, Skill Blue, HB Aura Purple)
    const totalStrNum = row.strNum || 1;
    const hbAuraStr = (row.sim && row.sim.hasHB && getHBMode() === 'team') ? (row.sim.hbTeamAuraStrength || 0) : 0;
    const bPct = (row.dailyBerryStr / totalStrNum) * 100 || 0;
    const iPct = (row.dailyIngStr / totalStrNum) * 100 || 0;
    const sPct = (row.dailySkillStr / totalStrNum) * 100 || 0;
    const hPct = (hbAuraStr / totalStrNum) * 100 || 0;
    const gaugeHTML = `
      <div style="display:flex; width:100%; height:4px; border-radius:2px; overflow:hidden; background:#e2e8f0; margin-top:4px;" title="Berry: ${bPct.toFixed(1)}% | Ing: ${iPct.toFixed(1)}% | Skill: ${sPct.toFixed(1)}%${hPct > 0 ? ` | HB Aura: ${hPct.toFixed(1)}%` : ''}">
        <div style="width:${bPct}%; background:#16a34a;" title="Berry: ${bPct.toFixed(1)}%"></div>
        <div style="width:${iPct}%; background:#ea580c;" title="Ingredient: ${iPct.toFixed(1)}%"></div>
        <div style="width:${sPct}%; background:#0284c7;" title="Skill: ${sPct.toFixed(1)}%"></div>
        ${hPct > 0 ? `<div style="width:${hPct}%; background:#9333ea;" title="HB Team Aura: ${hPct.toFixed(1)}% (+${Math.round(hbAuraStr).toLocaleString()} Str)"></div>` : ''}
      </div>
    `;

    let deltaTotalBadgeHtml = '';
    let mobDeltaTotalBadgeHtml = '';
    if (row.hasDelta) {
      const totDelta = row.strNum - row.baseTotalStr;
      const pctDelta = row.baseTotalStr > 0 ? (totDelta / row.baseTotalStr) * 100 : 0;
      if (Math.abs(totDelta) >= 1 || Math.abs(pctDelta) >= 0.1) {
        const tSign = totDelta >= 0 ? '+' : '';
        const pSign = pctDelta >= 0 ? '+' : '';
        const tCls = totDelta >= 0 ? 'pos' : 'neg';
        deltaTotalBadgeHtml = `<span class="delta-total-badge ${tCls}">${tSign}${Math.round(totDelta).toLocaleString()} Str (${pSign}${pctDelta.toFixed(1)}%)</span>`;
        mobDeltaTotalBadgeHtml = `<span class="mob-delta-badge ${tCls}">${tSign}${Math.round(totDelta).toLocaleString()} (${pSign}${pctDelta.toFixed(1)}%)</span>`;
      }
    }

    const spriteSrc = getSpriteFromMonData(row.mon);
    const hasBuffs = row.eventBadges && row.eventBadges.length > 0;

    htmlStr += `
      <tr class="${hasBuffs ? 'event-boosted-row' : ''}">
        <td class="col-species">
          <div style="display:flex; align-items:center; gap:8px;">
            <img src="${spriteSrc}" class="table-mon-icon" loading="eager" style="width:36px;height:36px; flex-shrink:0;">
            <div style="display:flex; flex-direction:column; justify-content:center; gap:2px; min-width:0; flex:1;">
              <!-- Row 0: Actions (Edit | Duplicate | Delete / + Tag) -->
              <div class="species-actions-row">
                <a href="#" class="species-act-link edit" onclick="openEditMonModal(${row.globalIdx}); return false;">Edit</a>
                <span class="species-act-divider">|</span>
                <a href="#" class="species-act-link duplicate" onclick="duplicateRosterMon(${row.globalIdx}); return false;">Duplicate</a>
                <span class="species-act-divider">|</span>
                <a href="#" class="species-act-link delete row-delete-btn" title="Delete ${row.nickname || row.species}" onclick="deleteRosterMon(${row.globalIdx}); return false;">Delete</a>
                <span class="species-act-divider">|</span>
                <div class="row-tags-wrapper">
                  ${renderRowTagChips(row.mon, row.globalIdx)}
                </div>
              </div>
              <!-- Row 1: Nickname and Level -->
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <strong style="font-size:0.92rem; color:#1e293b; line-height:1.1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:140px;">${row.nickname}</strong>
                <span style="font-size:0.75rem; color:#64748b; font-weight:bold; line-height:1.1; white-space:nowrap;">Lv. ${row.level}${row.simLvl > row.level ? ` <span style="color:#2563eb;">&rarr; ${row.simLvl}</span>` : ''}</span>
                ${eventBadgesHTML}
              </div>
              <!-- Row 2: Ingredients and Nature -->
              <div style="display:flex; align-items:center; gap:6px;">
                ${ingPreviewHTML}
                ${natureHTML}
              </div>
              <!-- Row 3: Subskills -->
              <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                ${subskillHTML}
              </div>
            </div>
          </div>
        </td>
        <td class="col-berry">${berryHTML}</td>
        <td class="col-ings">${ingHTML}</td>
        <td class="col-skill">${skillHTML}</td>
        <td class="col-total">
          <div style="display:flex; flex-direction:column; align-items:flex-end; text-align:right; white-space:nowrap;">
            <strong style="color:#15803d; font-size:1.05rem; white-space:nowrap; line-height:1.2;">${Math.floor(row.strNum).toLocaleString()}</strong>
            ${(hbAuraStr > 0) ? `
              <div class="hb-team-aura-badge-total" title="Helping Bonus speeds up all 4 teammates by 5% each (+22.1% net team output)">
                ${renderIcon('star', { size: 12, className: 'w-3 h-3 icon-purple' })} +${Math.round(hbAuraStr).toLocaleString()} Str (HB Aura)
              </div>
            ` : ''}
            ${deltaTotalBadgeHtml}
            ${gaugeHTML}
          </div>
        </td>
      </tr>
    `;

    // Build Compact Mobile Roster Card
    const safeMobTitleTarget = escapeHtml(row.nickname || row.species);
    const mobEventBadgesHTML = hasBuffs
      ? `<div class="mob-card-ev-badges" style="display:flex; gap:2px; flex-wrap:wrap; margin-top:2px;">${row.eventBadges.map(b => `<span class="ev-buff-badge ${b.cls || ''} mini" title="${escapeHtml(b.text)}">${escapeHtml(b.shortText || b.text)}</span>`).join('')}</div>`
      : '';

    let mobIngStrDeltaHtml = '';
    if (row.hasDelta) {
      const isDelta = row.dailyIngStr - row.baseIngStr;
      if (Math.abs(isDelta) >= 1) {
        const isSign = isDelta >= 0 ? '+' : '';
        const isCls = isDelta >= 0 ? 'pos' : 'neg';
        mobIngStrDeltaHtml = `<span class="delta-accent ${isCls}">(${isSign}${Math.round(isDelta).toLocaleString()})</span>`;
      }
    }

    mobileCardsHtml += `
      <div class="mob-roster-card ${isFavorite ? 'mob-fav-card' : ''} ${hasBuffs ? 'mob-event-boosted-card' : ''}">
        <!-- Header Row: Sprite, Identity, Top-Right Action Icons + Tag -->
        <div class="mob-card-top">
          <div class="mob-card-sprite-wrap">
            <img src="${spriteSrc}" class="mob-card-sprite" alt="${escapeHtml(row.species)}" onerror="this.onerror=null; this.src='assets/pokemon/default.png'" />
          </div>
          <div class="mob-card-ident">
            <div class="mob-card-title-row">
              <strong class="mob-card-nick">${escapeHtml(row.nickname)}</strong>
              ${row.nickname !== row.species ? `<span class="mob-card-species">${escapeHtml(row.species)}</span>` : ''}
            </div>
            <div class="mob-card-meta-row">
              ${formatBoxLevelBadge(row.level, row.simLvl, isBenchCurrent)}
              ${mobSlotChainHTML}
              <span class="mob-nature-tag">${escapeHtml(row.nature)}</span>
            </div>
            <div class="mob-card-subs-row">
              ${mobSubskillHTML}
            </div>
            ${mobEventBadgesHTML}
          </div>
          <div class="mob-card-top-right">
            <div class="mob-card-action-cluster">
              <button type="button" class="mob-card-icon-btn edit" title="Edit ${safeMobTitleTarget}" onclick="openEditMonModal(${row.globalIdx})" aria-label="Edit Pokémon">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
              </button>
              <button type="button" class="mob-card-icon-btn duplicate" title="Duplicate ${safeMobTitleTarget}" onclick="duplicateRosterMon(${row.globalIdx})" aria-label="Duplicate Pokémon">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
              </button>
              <button type="button" class="mob-card-icon-btn delete" title="Delete ${safeMobTitleTarget}" onclick="deleteRosterMon(${row.globalIdx})" aria-label="Delete Pokémon">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  <line x1="10" y1="11" x2="10" y2="17"></line>
                  <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
              </button>
            </div>
            <div class="mob-card-tags">
              ${renderRowTagChips(row.mon, row.globalIdx)}
            </div>
          </div>
        </div>

        <!-- Top Stats Row: 3 Columns (Berry | Ingredients | DAILY STR) -->
        <div class="mob-card-mid-grid">
          <!-- Column 1: Berry -->
          <div class="mob-mid-cell mob-mid-berry">
            <div class="mob-mid-header">
              <img src="assets/berries/${slugify(berryName)}.png" class="w-[22px] h-[22px] inline object-contain" alt="${escapeHtml(berryName)}" onerror="this.onerror=null; this.src='assets/berries/sitrus.png'" />
              <strong>${row.calcBerries > 0 ? row.calcBerries.toFixed(1) : '0.0'}/d</strong>
              ${isFavorite ? `<span class="mob-fav-mini" title="${isMainFav ? '2.4x Main Fav Berry' : 'Favorite Berry'}">${isMainFav ? '2.4x' : 'Fav'}</span>` : ''}
            </div>
            <div class="mob-mid-val-row">
              <strong class="mob-mid-sub" style="color:#16a34a;">+${Math.floor(row.dailyBerryStr).toLocaleString()} Str</strong>${mobDeltaBerryStrHtml}
            </div>
          </div>

          <!-- Column 2: Ingredients -->
          <div class="mob-mid-cell mob-mid-ings-col">
            <div class="mob-mid-ings">
              ${mobileIngIconsHTML}
            </div>
            <div class="mob-mid-val-row">
              <strong class="mob-mid-sub" style="color:#d97706;">+${Math.floor(row.dailyIngStr).toLocaleString()} Str${row.extraIngDrop > 0 ? ` (+${row.extraIngDrop})` : ''}</strong>${mobIngStrDeltaHtml}
            </div>
          </div>

          <!-- Column 3: Total Daily Strength -->
          <div class="mob-mid-cell mob-mid-str-col">
            <span class="mob-card-str-label">DAILY STR</span>
            <strong class="mob-card-str-val">${Math.floor(row.strNum).toLocaleString()} Str</strong>
            ${(hbAuraStr > 0) ? `
              <div class="mob-hb-mini-tag" title="Helping Bonus team aura">
                +${Math.round(hbAuraStr).toLocaleString()} HB
              </div>
            ` : ''}
            ${mobDeltaTotalBadgeHtml}
            ${gaugeHTML}
          </div>
        </div>

        <!-- Bottom Full-Width Strip: Main Skill (Flush Left Two-Row Container) -->
        <div class="main-skill-container w-full bg-gray-50 rounded-lg p-2 mt-2 border border-gray-100 text-left">
          <!-- Row 1: Skill Name & Daily Procs -->
          <div class="flex items-center justify-between text-xs font-bold text-gray-800 mb-1">
            <div class="flex items-center gap-1.5">
              <img src="assets/skills/main_skill.png" class="w-5 h-5 object-contain inline" alt="${escapeHtml(cleanSkillName)}" />
              <span>${escapeHtml(cleanSkillName)} (Lv.${skillLvl}${deltaSkillLvlHtml})${skillBoostBadge}</span>
            </div>
            <span class="text-blue-600" style="white-space:nowrap;">${row.calcSkills > 0 ? row.calcSkills.toFixed(2) : '0.00'} procs/d${mobDeltaProcsHtml}${procBoostBadge}</span>
          </div>

          <!-- Row 2: Left-Aligned Production & Synergy Details -->
          <div class="flex flex-wrap items-center justify-start text-left gap-2 w-full pt-1 border-t border-gray-200 text-xs" title="${escapeHtml(cleanSkillName)}: ${compactSkillSummary}">
            ${standardizedSkillRow2}
          </div>
        </div>
      </div>
    `;
  });

  if (currentRenderedRows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px; color:#64748b;">No Pokémon match your active search or filters.</td></tr>';
    if (mobileCardsContainer) {
      mobileCardsContainer.innerHTML = '<div class="empty-roster-prompt"><p>No Pokémon match your active search or filters.</p></div>';
    }
  } else {
    tbody.innerHTML = htmlStr;
    if (mobileCardsContainer) {
      mobileCardsContainer.innerHTML = mobileCardsHtml;
    }
  }
}

export function setupTableSortListeners() {
  const select = document.getElementById('sort-select');
  const dirBtn = document.getElementById('sort-dir-btn');

  if (select) {
    select.addEventListener('change', (e) => {
      setSortColumn(e.target.value);
      document.querySelectorAll('#mobile-quick-sort-strip .mob-sort-pill, #mobile-sort-pills .mob-sort-pill').forEach(p => {
        p.classList.toggle('active', p.dataset.col === e.target.value);
      });
      updateActiveSortLabel();
      renderApp();
    });
  }

  if (dirBtn) {
    dirBtn.addEventListener('click', () => {
      setSortDirection(sortDirection === 'desc' ? 'asc' : 'desc');
      dirBtn.textContent = sortDirection === 'desc' ? 'Desc' : 'Asc';
      updateActiveSortLabel();
      renderApp();
    });
  }
}

function updateActiveSortLabel() {
  const select = document.getElementById('sort-select');
  const label = document.getElementById('active-sort-label');
  if (!select || !label) return;
  const colName = select.options[select.selectedIndex].text;
  const dirName = sortDirection === 'desc' ? '(High to Low)' : '(Low to High)';
  label.textContent = `Sorted by: ${colName} ${dirName}`;
}

// ============================================================================
// FILTER SYSTEM
// ============================================================================

// Type mapping for Pokémon (slug → type(s))
const POKEMON_TYPES = {
  bulbasaur: 'Grass', ivysaur: 'Grass', venusaur: 'Grass', charmander: 'Fire', charmeleon: 'Fire', charizard: 'Fire',
  squirtle: 'Water', wartortle: 'Water', blastoise: 'Water', rattata: 'Normal', raticate: 'Normal',
  pikachu: 'Electric', raichu: 'Electric', sandshrew: 'Ground', sandslash: 'Ground', clefairy: 'Fairy', clefable: 'Fairy',
  vulpix: 'Fire', ninetales: 'Fire', jigglypuff: 'Normal', wigglytuff: 'Normal', psyduck: 'Water', golduck: 'Water',
  mankey: 'Fighting', primeape: 'Fighting', growlithe: 'Fire', arcanine: 'Fire', poliwag: 'Water', poliwhirl: 'Water', poliwrath: 'Water',
  abra: 'Psychic', kadabra: 'Psychic', alakazam: 'Psychic', machop: 'Fighting', machoke: 'Fighting', machamp: 'Fighting',
  geodude: 'Rock', graveler: 'Rock', golem: 'Rock', slowpoke: 'Water', slowbro: 'Water', slowking: 'Water',
  magnemite: 'Electric', magneton: 'Electric', magnezone: 'Electric', doduo: 'Normal', dodrio: 'Normal',
  seel: 'Water', dewgong: 'Water', gengar: 'Ghost', drowzee: 'Psychic', hypno: 'Psychic', voltorb: 'Electric', electrode: 'Electric',
  exeggcute: 'Grass', exeggutor: 'Grass', cubone: 'Ground', marowak: 'Ground', lickitung: 'Normal', lickilicky: 'Normal',
  chansey: 'Normal', blissey: 'Normal', kangaskhan: 'Normal', mr_mime: 'Psychic', mrmime: 'Psychic',
  scyther: 'Bug', scizor: 'Bug', jynx: 'Ice', electabuzz: 'Electric', electivire: 'Electric',
  magmar: 'Fire', magmortar: 'Fire', pinsir: 'Bug', tauros: 'Normal', gyarados: 'Water',
  lapras: 'Water', eevee: 'Normal', vaporeon: 'Water', jolteon: 'Electric', flareon: 'Fire',
  espeon: 'Psychic', umbreon: 'Dark', leafeon: 'Grass', glaceon: 'Ice', sylveon: 'Fairy',
  porygon: 'Normal', porygon2: 'Normal', porygonz: 'Normal', snorlax: 'Normal', dragonite: 'Dragon',
  mew: 'Psychic', mewtwo: 'Psychic', chikorita: 'Grass', bayleef: 'Grass', meganium: 'Grass',
  cyndaquil: 'Fire', quilava: 'Fire', typhlosion: 'Fire', totodile: 'Water', croconaw: 'Water', feraligatr: 'Water',
  hoothoot: 'Normal', noctowl: 'Normal', togepy: 'Fairy', togetic: 'Fairy', togekiss: 'Fairy',
  mareep: 'Electric', flaaffy: 'Electric', ampharos: 'Electric', bellossom: 'Grass', sudowoodo: 'Rock',
  politoed: 'Water', jumpluff: 'Grass', aipom: 'Normal', ambipom: 'Normal', sunflora: 'Grass',
  wooper: 'Water', quagsire: 'Water', murkrow: 'Dark', misdreavus: 'Ghost', mismagius: 'Ghost',
  girafarig: 'Normal', dunsparce: 'Normal', dudunsparce: 'Normal', snubbull: 'Fairy', granbull: 'Fairy',
  heracross: 'Bug', teddiursa: 'Normal', ursaring: 'Normal', ursaluna: 'Normal',
  swinub: 'Ice', piloswine: 'Ice', mamoswine: 'Ice', delibird: 'Ice', houndour: 'Dark', houndoom: 'Dark',
  larvitar: 'Rock', pupitar: 'Rock', tyranitar: 'Rock', lugia: 'Psychic', ho_oh: 'Fire', hooh: 'Fire',
  celebi: 'Grass', treecko: 'Grass', grovyle: 'Grass', sceptile: 'Grass', torchic: 'Fire', combusken: 'Fire', blaziken: 'Fire',
  mudkip: 'Water', marshtomp: 'Water', swampert: 'Water', gardevoir: 'Psychic', kirlia: 'Psychic', ralts: 'Psychic', gallade: 'Psychic',
  masquerain: 'Bug', breloom: 'Grass', slakoth: 'Normal', vigoroth: 'Normal', slaking: 'Normal',
  ninjask: 'Bug', shedinja: 'Bug', makuhita: 'Fighting', hariyama: 'Fighting', skitty: 'Normal', delcatty: 'Normal',
  mawile: 'Fairy', aggron: 'Steel', meditite: 'Fighting', medicham: 'Fighting', manectric: 'Electric',
  plusle: 'Electric', minun: 'Electric', volbeat: 'Bug', illumise: 'Bug', roselia: 'Grass', roserade: 'Grass',
  wailmer: 'Water', wailord: 'Water', numel: 'Fire', camerupt: 'Fire', torkoal: 'Fire',
  spoink: 'Psychic', grumpig: 'Psychic', trapinch: 'Ground', vibrava: 'Dragon', flygon: 'Dragon',
  cacnea: 'Grass', cacturne: 'Grass', altaria: 'Dragon', zangoose: 'Normal', seviper: 'Poison',
  lunatone: 'Rock', solrock: 'Rock', corphish: 'Water', crawdaunt: 'Water', feebas: 'Water', milotic: 'Water',
  absol: 'Dark', snorunt: 'Ice', glalie: 'Ice', froslass: 'Ice', spheal: 'Ice', sealeo: 'Ice', walrein: 'Ice',
  clamperl: 'Water', relicanth: 'Water', luvdisc: 'Water', bagon: 'Dragon', shelgon: 'Dragon', salamence: 'Dragon',
  beldum: 'Steel', metang: 'Steel', metagross: 'Steel', latias: 'Dragon', latios: 'Dragon',
  kyogre: 'Water', groudon: 'Ground', rayquaza: 'Dragon', jirachi: 'Steel', deoxys: 'Psychic',
  turtwig: 'Grass', grotle: 'Grass', torterra: 'Grass', chimchar: 'Fire', monferno: 'Fire', infernape: 'Fire',
  piplup: 'Water', prinplup: 'Water', empoleon: 'Water', starly: 'Normal', staravia: 'Normal', staraptor: 'Normal',
  shinx: 'Electric', luxio: 'Electric', luxray: 'Electric', budew: 'Grass', riolu: 'Fighting', lucario: 'Fighting',
  hippopotas: 'Ground', hippowdon: 'Ground', croagunk: 'Poison', toxicroak: 'Poison',
  finneon: 'Water', lumineon: 'Water', snover: 'Ice', abomasnow: 'Ice', weavile: 'Dark',
  electivire: 'Electric', togekiss: 'Fairy', leafeon: 'Grass', glaceon: 'Ice',
  gliscor: 'Ground', mamoswine: 'Ice', gallade: 'Psychic', rotom: 'Electric',
  dialga: 'Steel', palkia: 'Water', heatran: 'Fire', regigigas: 'Normal', giratina: 'Ghost',
  cresselia: 'Psychic', manaphy: 'Water', darkrai: 'Dark', shaymin: 'Grass', arceus: 'Normal',
  victini: 'Psychic', snivy: 'Grass', servine: 'Grass', serperior: 'Grass',
  tepig: 'Fire', pignite: 'Fire', emboar: 'Fire', oshawott: 'Water', dewott: 'Water', samurott: 'Water',
  lillipup: 'Normal', herdier: 'Normal', stoutland: 'Normal', blitzle: 'Electric', zebstrika: 'Electric',
  drilbur: 'Ground', excadrill: 'Ground', audino: 'Normal', tympole: 'Water', palpitoad: 'Water', seismitoad: 'Water',
  sandile: 'Ground', krokorok: 'Ground', krookodile: 'Ground', darumaka: 'Fire', darmanitan: 'Fire',
  maractus: 'Grass', sigilyph: 'Psychic', yamask: 'Ghost', cofagrigus: 'Ghost', tirtouga: 'Water', carracosta: 'Water',
  solosis: 'Psychic', duosion: 'Psychic', reuniclus: 'Psychic', ducklett: 'Water', swanna: 'Water',
  vanillite: 'Ice', vanillish: 'Ice', vanilluxe: 'Ice', deerling: 'Normal', sawsbuck: 'Normal',
  emolga: 'Electric', joltik: 'Bug', galvantula: 'Bug', ferroseed: 'Steel', ferrothorn: 'Steel',
  eelektrik: 'Electric', eelektross: 'Electric', elgyem: 'Psychic', beheeyem: 'Psychic',
  litwick: 'Ghost', lampent: 'Ghost', chandelure: 'Ghost', axew: 'Dragon', fraxure: 'Dragon', haxorus: 'Dragon',
  cubchoo: 'Ice', beartic: 'Ice', cryogonal: 'Ice', golett: 'Ground', golurk: 'Ground',
  pawniard: 'Dark', bisharp: 'Dark', bouffalant: 'Normal', rufflet: 'Normal', braviary: 'Normal',
  vullaby: 'Dark', mandibuzz: 'Dark', heatmor: 'Fire', durant: 'Bug', deino: 'Dragon', zweilous: 'Dragon', hydreigon: 'Dragon',
  larvesta: 'Fire', volcarona: 'Fire', cobalion: 'Steel', terrakion: 'Rock', virizion: 'Grass',
  tornadus: 'Flying', thundurus: 'Electric', reshiram: 'Dragon', zekrom: 'Dragon', landorus: 'Ground',
  kyurem: 'Dragon', keldeo: 'Water', meloetta: 'Normal', genesect: 'Bug',
  chespin: 'Grass', quilladin: 'Grass', chesnaught: 'Grass', fennekin: 'Fire', braixen: 'Fire', delphox: 'Fire',
  froakie: 'Water', frogadier: 'Water', greninja: 'Water', bunnelby: 'Normal', diggersby: 'Normal',
  fletchling: 'Normal', fletchinder: 'Fire', talonflame: 'Fire', scatterbug: 'Bug', spewpa: 'Bug', vivillon: 'Bug',
  litleo: 'Fire', pyroar: 'Fire', flabebe: 'Fairy', floette: 'Fairy', florges: 'Fairy',
  skiddo: 'Grass', gogoat: 'Grass', pancham: 'Fighting', pangoro: 'Fighting', furfrou: 'Normal',
  espurr: 'Psychic', meowstic: 'Psychic', honedge: 'Steel', doublade: 'Steel', aegislash: 'Steel',
  spritzee: 'Fairy', aromatisse: 'Fairy', swirlix: 'Fairy', slurpuff: 'Fairy',
  inkay: 'Dark', malamar: 'Dark', binacle: 'Rock', barbaracle: 'Rock', skrelp: 'Poison', dragalge: 'Dragon',
  clauncher: 'Water', clawitzer: 'Water', helioptile: 'Electric', heliolisk: 'Electric',
  tyrunt: 'Rock', tyrantrum: 'Rock', amaura: 'Rock', aurorus: 'Rock', sylveon: 'Fairy',
  hawlucha: 'Flying', dedenne: 'Electric', carbink: 'Rock', goomy: 'Dragon', sliggoo: 'Dragon', goodra: 'Dragon',
  klefki: 'Steel', phantump: 'Ghost', trevenant: 'Ghost', pumpkaboo: 'Ghost', gourgeist: 'Ghost',
  bergmite: 'Ice', avalugg: 'Ice', noibat: 'Dragon', noivern: 'Dragon', xerneas: 'Fairy', yveltal: 'Dark', zygarde: 'Dragon',
  diancie: 'Rock', hoopa: 'Psychic', volcanion: 'Fire',
  rowlet: 'Grass', dartrix: 'Grass', decidueye: 'Ghost', litten: 'Fire', torracat: 'Fire', incineroar: 'Fire',
  popplio: 'Water', brionne: 'Water', primarina: 'Water', pikipek: 'Normal', trumbeak: 'Normal', toucannon: 'Normal',
  yungoos: 'Normal', gumshoos: 'Normal', grubbin: 'Bug', charjabug: 'Bug', vikavolt: 'Bug',
  crabrawler: 'Fighting', crabominable: 'Ice', oricorio: 'Fire', cutiefly: 'Fairy', ribombee: 'Fairy',
  rockruff: 'Rock', lycanroc: 'Rock', wishiwashi: 'Water', mareanie: 'Poison', toxapex: 'Poison',
  mudbray: 'Ground', mudsdale: 'Ground', fomantis: 'Grass', lurantis: 'Grass', morelull: 'Grass', shiinotic: 'Grass',
  salandit: 'Poison', salazzle: 'Poison', stufful: 'Normal', bewear: 'Normal', bounsweet: 'Grass', steenee: 'Grass', tsareena: 'Grass',
  comfey: 'Fairy', oranguru: 'Normal', passimian: 'Fighting', wimpod: 'Bug', golisopod: 'Bug',
  sandygast: 'Ghost', palossand: 'Ghost', pyukumuku: 'Water', type_null: 'Normal', silvally: 'Normal',
  minior: 'Rock', komala: 'Normal', turtonator: 'Dragon', togedemaru: 'Electric', mimikyu: 'Ghost',
  bruxish: 'Water', drampa: 'Dragon', dhelmise: 'Ghost', jangmo_o: 'Dragon', jangmoo: 'Dragon', hakamo_o: 'Dragon', kommo_o: 'Dragon',
  tapu_koko: 'Electric', tapukoko: 'Electric', tapulele: 'Psychic', tapu_lele: 'Psychic',
  tapu_bulu: 'Grass', tapubulu: 'Grass', tapu_fini: 'Water', tapufini: 'Water',
  cosmog: 'Psychic', cosmoem: 'Psychic', solgaleo: 'Psychic', lunala: 'Psychic',
  nihilego: 'Poison', buzzwole: 'Bug', pheromosa: 'Bug', xurkitree: 'Electric', celesteela: 'Steel',
  kartana: 'Steel', guzzlord: 'Dark', necrozma: 'Psychic', magearna: 'Fairy', marshadow: 'Fighting', zeraora: 'Electric',
  meltan: 'Steel', melmetal: 'Steel',
  grookey: 'Grass', thwackey: 'Grass', rillaboom: 'Grass', scorbunny: 'Fire', raboot: 'Fire', cinderace: 'Fire',
  sobble: 'Water', drizzile: 'Water', inteleon: 'Water', skwovet: 'Normal', greedent: 'Normal',
  rookidee: 'Flying', corvisquire: 'Flying', corviknight: 'Steel', blipbug: 'Bug', dottler: 'Bug', orbeetle: 'Bug',
  nickit: 'Dark', thievul: 'Dark', gossifleur: 'Grass', eldegoss: 'Grass', wooloo: 'Normal', dubwool: 'Normal',
  chewtle: 'Water', drednaw: 'Water', yamper: 'Electric', boltund: 'Electric', rolycoly: 'Rock', carkol: 'Rock', coalossal: 'Rock',
  applin: 'Dragon', flapple: 'Dragon', appletun: 'Dragon', silicobra: 'Ground', sandaconda: 'Ground',
  cramorant: 'Water', arrokuda: 'Water', barraskewda: 'Water', toxel: 'Poison', toxtricity: 'Poison', toxtricityamped: 'Poison', toxtricitylowkey: 'Poison',
  sizzlipede: 'Fire', centiskorch: 'Fire', clobbopus: 'Fighting', grapploct: 'Fighting',
  sinistea: 'Ghost', polteageist: 'Ghost', hatenna: 'Psychic', hattrem: 'Psychic', hatterene: 'Psychic',
  impidimp: 'Dark', morgrem: 'Dark', grimmsnarl: 'Dark', obstagoon: 'Dark',
  perrserker: 'Steel', cursola: 'Ghost', sirfetchd: 'Fighting', mr_rime: 'Ice', mrrime: 'Ice',
  runerigus: 'Ground', milcery: 'Fairy', alcremie: 'Fairy', falinks: 'Fighting', pincurchin: 'Electric',
  snom: 'Ice', frosmoth: 'Ice', stonjourner: 'Rock', eiscue: 'Ice', indeedee: 'Psychic',
  morpeko: 'Electric', cufant: 'Steel', copperajah: 'Steel', dracozolt: 'Dragon', arctozolt: 'Electric',
  dracovish: 'Water', arctovish: 'Water', duraludon: 'Dragon', dreepy: 'Dragon', drakloak: 'Dragon', dragapult: 'Dragon',
  zacian: 'Fairy', zamazenta: 'Fighting', eternatus: 'Poison', kubfu: 'Fighting', urshifu: 'Fighting',
  zarude: 'Dark', regieleki: 'Electric', regidrago: 'Dragon', glastrier: 'Ice', spectrier: 'Ghost', calyrex: 'Psychic',
  wyrdeer: 'Normal', kleavor: 'Bug', ursaluna: 'Ground', basculegion: 'Water', sneasler: 'Fighting', overqwil: 'Dark',
  enamorus: 'Fairy',
  sprigatito: 'Grass', floragato: 'Grass', meowscarada: 'Grass', fuecoco: 'Fire', crocalor: 'Fire', skeledirge: 'Fire',
  quaxly: 'Water', quaxwell: 'Water', quaquaval: 'Water', lechonk: 'Normal', oinkologne: 'Normal',
  tarountula: 'Bug', spidops: 'Bug', nymble: 'Bug', lokix: 'Bug', pawmi: 'Electric', pawmo: 'Electric', pawmot: 'Electric',
  tandemaus: 'Normal', maushold: 'Normal', fidough: 'Fairy', dachsbun: 'Fairy',
  smoliv: 'Grass', dolliv: 'Grass', arboliva: 'Grass', squawkabilly: 'Normal',
  nacli: 'Rock', naclstack: 'Rock', garganacl: 'Rock', charcadet: 'Fire', armarouge: 'Fire', ceruledge: 'Fire',
  tadbulb: 'Electric', bellibolt: 'Electric', wattrel: 'Electric', kilowattrel: 'Electric',
  maschiff: 'Dark', mabosstiff: 'Dark', shroodle: 'Poison', grafaiai: 'Poison',
  bramblin: 'Grass', brambleghast: 'Ghost', toedscool: 'Grass', toedscruel: 'Grass',
  klawf: 'Rock', capsakid: 'Grass', scovillain: 'Grass', rellor: 'Bug', rabsca: 'Psychic',
  flittle: 'Psychic', espathra: 'Psychic', tinkatink: 'Fairy', tinkatuff: 'Fairy', tinkaton: 'Fairy',
  wiglett: 'Water', wugtrio: 'Water', bombirdier: 'Dark', finizen: 'Water', palafin: 'Water',
  varoom: 'Steel', revavroom: 'Steel', cyclizar: 'Dragon', orthworm: 'Steel',
  glimmet: 'Rock', glimmora: 'Rock', greavard: 'Ghost', houndstone: 'Ghost',
  flamigo: 'Flying', cetoddle: 'Ice', cetitan: 'Ice', veluza: 'Water', dondozo: 'Water',
  tatsugiri: 'Dragon', annihilape: 'Ghost', clodsire: 'Poison', farigiraf: 'Normal', dudunsparce: 'Normal',
  kingambit: 'Dark', great_tusk: 'Fighting', scream_tail: 'Fairy', brute_bonnet: 'Grass', flutter_mane: 'Fairy',
  slither_wing: 'Bug', sandy_shocks: 'Electric', iron_treads: 'Ground', iron_bundle: 'Ice',
  iron_hands: 'Fighting', iron_jugulis: 'Dark', iron_moth: 'Fire', iron_thorns: 'Rock',
  frigibax: 'Dragon', arctibax: 'Dragon', baxcalibur: 'Dragon', gimmighoul: 'Ghost', gholdengo: 'Steel',
  wo_chien: 'Dark', chien_pao: 'Dark', ting_lu: 'Dark', chi_yu: 'Dark',
  roaring_moon: 'Dragon', iron_valiant: 'Fairy', koraidon: 'Fighting', miraidon: 'Electric',
  walking_wake: 'Water', iron_leaves: 'Grass',
};

const TYPE_COLORS = {
  Normal: '#a8a878', Fire: '#f08030', Water: '#6890f0', Electric: '#f8d030', Grass: '#78c850',
  Ice: '#98d8d8', Fighting: '#c03028', Poison: '#a040a0', Ground: '#e0c068', Flying: '#a890f0',
  Psychic: '#f85888', Bug: '#a8b820', Rock: '#b8a038', Ghost: '#705898', Dragon: '#7038f8',
  Dark: '#705848', Steel: '#b8b8d0', Fairy: '#ee99ac'
};

// Berry-to-Sleep-Type mapping (Pokémon Sleep typing is determined by berry)
const BERRY_SLEEP_TYPE = {
  'Belue': 'Steel',
  'Bluk': 'Ghost',
  'Cheri': 'Fighting',
  'Chesto': 'Poison',
  'Durin': 'Grass',
  'Figy': 'Ground',
  'Grepa': 'Electric',
  'Leppa': 'Fire',
  'Lum': 'Bug',
  'Mago': 'Psychic',
  'Oran': 'Water',
  'Pamtre': 'Flying',
  'Pecha': 'Fairy',
  'Persim': 'Normal',
  'Rawst': 'Ice',
  'Sitrus': 'Rock',
  'Wiki': 'Dark',
  'Yache': 'Dragon'
};

let activeFilters = { ingredients: new Set(), skills: new Set(), types: new Set(), specialties: new Set(), subskills: new Set(), tags: new Set() };

function hasActiveFilters() {
  return activeFilters.ingredients.size > 0 || activeFilters.skills.size > 0 || activeFilters.types.size > 0 || activeFilters.specialties.size > 0 || (activeFilters.subskills && activeFilters.subskills.size > 0) || (activeFilters.tags && activeFilters.tags.size > 0);
}

export function openFilterModal() {
  const modal = document.getElementById('filter-modal');
  if (!modal) return;
  modal.style.display = 'flex';
  populateFilterModal();
}

export function closeFilterModal() {
  const modal = document.getElementById('filter-modal');
  if (modal) modal.style.display = 'none';
}

function populateFilterModal() {
  const data = globalData;
  if (!data) return;

  // Collect distinct values from roster
  const allIngs = new Set(), allTypes = new Set(), allSpecialties = new Set();
  data.forEach(mon => {
    ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach(k => { const v = getVal(mon, k); if (v) allIngs.add(v); });
    // Berry-based Sleep type from pokemonData
    const stats = getPokemonStats(getVal(mon, 'Pokemon') || '');
    if (stats && stats.berry) {
      const t = BERRY_SLEEP_TYPE[stats.berry];
      if (t) allTypes.add(t);
    }
    const spec = getVal(mon, 'Specialty') || stats?.specialty || '';
    if (spec) allSpecialties.add(spec);
  });

  // All skills from MAIN_SKILLS_DB keys (the authoritative source), excluding generic templates
  const allSkills = new Set(Object.keys(MAIN_SKILLS_DB).filter(k => !k.includes('#')).sort());

  // Ingredient grid — icon-only, no text labels, 30px icons
  const ingGrid = document.getElementById('filter-ing-grid');
  if (ingGrid) {
    ingGrid.innerHTML = [...allIngs].sort().map(ing => {
      const active = activeFilters.ingredients.has(ing);
      return `<div onclick="toggleFilter('ingredients','${ing}',this)" title="${ing}" style="display:flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:10px;border:2px solid ${active ? '#3b82f6' : '#e2e8f0'};background:${active ? '#eff6ff' : 'white'};cursor:pointer;transition:all 0.15s;box-shadow:${active ? '0 0 0 3px #93c5fd' : 'none'};">
        <img src="assets/ingredients/${slugify(ing)}.png" style="width:30px;height:30px;" draggable="false">
      </div>`;
    }).join('');
  }

  // Skill chips categorized cleanly without duplicates or species leaks
  const skillGrid = document.getElementById('filter-skill-grid');
  if (skillGrid) {
    skillGrid.style.display = 'flex';
    skillGrid.style.flexDirection = 'column';
    skillGrid.style.gap = '10px';
    skillGrid.innerHTML = SKILL_FILTER_CATEGORIES.map(cat => {
      const pillsHtml = cat.skills.map(skill => {
        const active = activeFilters.skills.has(skill);
        return `<div onclick="toggleFilter('skills','${skill.replace(/'/g, "\'")}',this)" style="padding:5px 12px;border-radius:20px;border:2px solid ${active ? '#0ea5e9' : '#e2e8f0'};background:${active ? '#f0f9ff' : '#f8fafc'};color:${active ? '#0369a1' : '#475569'};cursor:pointer;font-size:0.78rem;font-weight:${active ? '700' : '600'};transition:all 0.15s;white-space:nowrap;">${skill}</div>`;
      }).join('');
      return `
        <div>
          <div style="font-size:0.72rem; font-weight:700; color:#64748b; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:5px;">${cat.category}</div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${pillsHtml}
          </div>
        </div>
      `;
    }).join('');
  }

  // Type badges using berry-based Sleep types
  const typeGrid = document.getElementById('filter-type-grid');
  if (typeGrid) {
    typeGrid.innerHTML = [...allTypes].sort().map(type => {
      const active = activeFilters.types.has(type);
      const bg = TYPE_COLORS[type] || '#94a3b8';
      return `<div onclick="toggleFilter('types','${type}',this)" style="padding:5px 14px;border-radius:20px;background:${active ? bg : bg + '33'};color:${active ? 'white' : '#334155'};border:2px solid ${bg};cursor:pointer;font-size:0.78rem;font-weight:700;transition:all 0.15s;">${type}</div>`;
    }).join('');
  }

  // Specialty chips
  const specGrid = document.getElementById('filter-specialty-grid');
  if (specGrid) {
    const specColors = { Berries: '#16a34a', Ingredients: '#d97706', Skills: '#0ea5e9' };
    specGrid.innerHTML = [...allSpecialties].sort().map(spec => {
      const active = activeFilters.specialties.has(spec);
      const bg = specColors[spec] || '#64748b';
      return `<div onclick="toggleFilter('specialties','${spec}',this)" style="padding:5px 14px;border-radius:20px;background:${active ? bg : bg + '22'};color:${active ? 'white' : '#334155'};border:2px solid ${bg};cursor:pointer;font-size:0.78rem;font-weight:700;transition:all 0.15s;">${spec}</div>`;
    }).join('');
  }

  // Subskill chips categorized by Tier
  const subGrid = document.getElementById('filter-subskill-grid');
  if (subGrid) {
    const subskillTiers = [
      {
        tier: "Gold (Special)",
        skills: ["Energy Recovery Bonus", "Berry Finding S", "Helping Bonus", "Skill Level Up M", "Sleep EXP Bonus", "Dream Shard Bonus", "Research EXP Bonus"],
        baseBg: '#fef08a',
        activeBg: '#ca8a04',
        baseColor: '#854d0e',
        activeColor: '#ffffff',
        border: '#ca8a04'
      },
      {
        tier: "Silver",
        skills: ["Helping Speed M", "Ingredient Finder M", "Skill Trigger M", "Skill Level Up S", "Inventory Up L", "Inventory Up M"],
        baseBg: '#e2e8f0',
        activeBg: '#475569',
        baseColor: '#334155',
        activeColor: '#ffffff',
        border: '#94a3b8'
      },
      {
        tier: "White",
        skills: ["Helping Speed S", "Ingredient Finder S", "Skill Trigger S", "Inventory Up S"],
        baseBg: '#f8fafc',
        activeBg: '#64748b',
        baseColor: '#475569',
        activeColor: '#ffffff',
        border: '#cbd5e1'
      }
    ];

    subGrid.style.display = 'flex';
    subGrid.style.flexDirection = 'column';
    subGrid.style.gap = '8px';
    subGrid.innerHTML = subskillTiers.map(cat => {
      const pillsHtml = cat.skills.map(sk => {
        const active = activeFilters.subskills && activeFilters.subskills.has(sk);
        const abbrev = {
          "Berry Finding S": "BFS", "Helping Bonus": "HB", "Helping Speed M": "HSM", "Helping Speed S": "HSS",
          "Ingredient Finder M": "IFM", "Ingredient Finder S": "IFS", "Skill Trigger M": "STM", "Skill Trigger S": "STS",
          "Skill Level Up M": "SLUM", "Skill Level Up S": "SLUS", "Inventory Up L": "InvL", "Inventory Up M": "InvM", "Inventory Up S": "InvS",
          "Sleep EXP Bonus": "SleepEXP", "Dream Shard Bonus": "DSB", "Energy Recovery Bonus": "ERB", "Research EXP Bonus": "ResEXP"
        }[sk] || sk;
        const bg = active ? cat.activeBg : cat.baseBg;
        const color = active ? cat.activeColor : cat.baseColor;
        const border = active ? `2px solid ${cat.activeBg}` : `1px solid ${cat.border}`;
        const shadow = active ? `box-shadow: 0 0 0 2px ${cat.border};` : '';
        return `<div onclick="toggleFilter('subskills','${sk.replace(/'/g, "\\'")}',this)" title="${sk}" style="padding:4px 10px; border-radius:14px; background:${bg}; color:${color}; border:${border}; cursor:pointer; font-size:0.75rem; font-weight:700; transition:all 0.15s; white-space:nowrap; ${shadow}">
          ${sk} <span style="font-size:0.68rem; opacity:0.85;">(${abbrev})</span>
        </div>`;
      }).join('');
      return `
        <div>
          <div style="font-size:0.7rem; font-weight:700; color:#64748b; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:4px;">${cat.tier}</div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${pillsHtml}
          </div>
        </div>
      `;
    }).join('');
  }

  // Tag chips from roster
  const tagSec = document.getElementById('filter-tag-section');
  const tagGrid = document.getElementById('filter-tag-grid');
  if (tagSec && tagGrid) {
    const allRosterTags = new Set();
    data.forEach(mon => {
      let tArr = mon.tags || getVal(mon, 'tags') || [];
      if (typeof tArr === 'string') {
        try { tArr = JSON.parse(tArr); } catch (e) { tArr = tArr ? [tArr] : []; }
      }
      if (Array.isArray(tArr)) {
        tArr.forEach(t => {
          const clean = String(t).trim();
          if (clean) allRosterTags.add(clean);
        });
      }
    });

    if (allRosterTags.size === 0) {
      tagGrid.innerHTML = '<span style="font-size:0.75rem; color:#94a3b8; font-style:italic;">No custom tags created yet.</span>';
    } else {
      tagGrid.innerHTML = [...allRosterTags].sort().map(t => {
        const active = activeFilters.tags && activeFilters.tags.has(t);
        const bg = active ? '#db2777' : '#fdf2f8';
        const color = active ? '#ffffff' : '#be185d';
        const border = active ? '2px solid #be185d' : '1px solid #fbcfe8';
        const shadow = active ? 'box-shadow: 0 0 0 2px #f472b6;' : '';
        return `<div onclick="toggleFilter('tags','${t.replace(/'/g, "\\'")}',this)" style="padding:4px 10px; border-radius:14px; background:${bg}; color:${color}; border:${border}; cursor:pointer; font-size:0.75rem; font-weight:700; transition:all 0.15s; white-space:nowrap; ${shadow}">
          #${escapeHtml(t)}
        </div>`;
      }).join('');
    }
  }
}

export function toggleFilter(category, value, el) {
  if (!activeFilters[category]) activeFilters[category] = new Set();
  if (activeFilters[category].has(value)) {
    activeFilters[category].delete(value);
  } else {
    activeFilters[category].add(value);
  }
  // Re-populate to get consistent styling
  populateFilterModal();

  // Auto-apply filters when toggled
  applyFilters();
}

export function applyFilters() {
  renderActiveFilterBadges();
  renderApp();
}

export function resetAllFilters() {
  activeFilters = { ingredients: new Set(), skills: new Set(), types: new Set(), specialties: new Set(), subskills: new Set(), tags: new Set() };
  const badges = document.getElementById('active-filter-badges');
  const resetBtn = document.getElementById('reset-filters-btn');
  if (badges) { badges.innerHTML = ''; badges.style.display = 'none'; }
  if (resetBtn) resetBtn.style.display = 'none';
  renderApp();
}

function renderActiveFilterBadges() {
  const container = document.getElementById('active-filter-badges');
  const resetBtn = document.getElementById('reset-filters-btn');
  if (!container) return;
  if (!hasActiveFilters()) { container.innerHTML = ''; container.style.display = 'none'; if (resetBtn) resetBtn.style.display = 'none'; return; }

  container.style.display = 'flex';
  if (resetBtn) resetBtn.style.display = '';
  let html = '<span style="font-size:0.75rem;color:#64748b;font-weight:bold;align-self:center;">Filters:</span> ';
  const add = (set, color) => [...set].forEach(v => {
    html += `<span style="padding:2px 8px;border-radius:12px;background:${color};color:white;font-size:0.75rem;font-weight:bold;">${v}</span>`;
  });
  add(activeFilters.ingredients, '#d97706');
  add(activeFilters.skills, '#0ea5e9');
  add(activeFilters.types, '#7c3aed');
  add(activeFilters.specialties, '#16a34a');
  if (activeFilters.subskills) add(activeFilters.subskills, '#ca8a04');
  if (activeFilters.tags) add(activeFilters.tags, '#db2777');
  container.innerHTML = html;
}

export function getActiveFilters() { return activeFilters; }

// Expose to window
if (typeof window !== 'undefined') {
  window.openFilterModal = openFilterModal;
  window.closeFilterModal = closeFilterModal;
  window.toggleFilter = toggleFilter;
  window.applyFilters = applyFilters;
  window.resetAllFilters = resetAllFilters;
}

export async function exportInfographic() {
  if (typeof window === 'undefined') return;

  if (typeof window.html2canvas !== 'function') {
    alert("html2canvas library is not ready. Please refresh the page and try again.");
    return;
  }

  const exportBtn = document.getElementById('export-btn');
  const origHtml = exportBtn ? exportBtn.innerHTML : '';
  if (exportBtn) {
    exportBtn.disabled = true;
    exportBtn.innerHTML = 'Generating Image...';
  }

  try {
    const trackContainer = document.getElementById('infographic-container');
    if (!trackContainer) {
      alert("No infographic track container found.");
      return;
    }

    // Always export the Ingredient Track Map View, even if viewing the Data Table
    renderTrackMap(getFilteredData());

    const wasHidden = (window.getComputedStyle(trackContainer).display === 'none' || trackContainer.style.display === 'none');
    const prevDisplay = trackContainer.style.display;
    const prevPosition = trackContainer.style.position;
    const prevLeft = trackContainer.style.left;
    const prevTop = trackContainer.style.top;
    const prevWidth = trackContainer.style.width;
    const prevZIndex = trackContainer.style.zIndex;
    const prevVisibility = trackContainer.style.visibility;

    if (wasHidden) {
      trackContainer.style.display = 'block';
      trackContainer.style.position = 'fixed';
      trackContainer.style.left = '-9999px';
      trackContainer.style.top = '0px';
      trackContainer.style.width = '1200px';
      trackContainer.style.zIndex = '-9999';
      trackContainer.style.visibility = 'visible';
    }

    const fileName = 'pokemon-sleep-track-map.png';

    // Force load all icons and images in the target container
    const images = Array.from(trackContainer.querySelectorAll('img'));
    await Promise.all(images.map(img => {
      if (img.loading === 'lazy') img.loading = 'eager';
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise((resolve) => {
        const onFinish = () => {
          img.removeEventListener('load', onFinish);
          img.removeEventListener('error', onFinish);
          resolve();
        };
        img.addEventListener('load', onFinish);
        img.addEventListener('error', onFinish);
        setTimeout(onFinish, 2500);
      });
    }));

    const canvas = await window.html2canvas(trackContainer, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#ffffff',
      logging: false,
      imageTimeout: 15000,
      windowWidth: 1200,
      onclone: (clonedDoc) => {
        const clonedTarget = clonedDoc.getElementById('infographic-container');
        if (clonedTarget) {
          clonedTarget.style.display = 'block';
          clonedTarget.style.position = 'static';
          clonedTarget.style.left = 'auto';
          clonedTarget.style.top = 'auto';
          clonedTarget.style.width = '1200px';
          clonedTarget.style.visibility = 'visible';
          clonedTarget.style.overflow = 'visible';
          clonedTarget.style.maxHeight = 'none';
          clonedTarget.style.height = 'auto';
        }
      }
    });

    if (!canvas || canvas.width === 0 || canvas.height === 0) {
      throw new Error("Rendered canvas has empty dimensions.");
    }

    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (!blob || blob.size === 0) {
          downloadCanvasViaDataUrl(canvas, fileName);
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.download = fileName;
        a.href = url;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 1500);
      }, 'image/png');
    } else {
      downloadCanvasViaDataUrl(canvas, fileName);
    }
  } catch (err) {
    console.error("Export Visual Infographic error:", err);
    alert(`Could not export visual image: ${err.message || 'Unknown error'}`);
  } finally {
    const trackCont = document.getElementById('infographic-container');
    if (typeof wasHidden !== 'undefined' && wasHidden && trackCont) {
      trackCont.style.display = prevDisplay || 'none';
      trackCont.style.position = prevPosition || '';
      trackCont.style.left = prevLeft || '';
      trackCont.style.top = prevTop || '';
      trackCont.style.width = prevWidth || '';
      trackCont.style.zIndex = prevZIndex || '';
      trackCont.style.visibility = prevVisibility || '';
    }
    if (exportBtn) {
      exportBtn.disabled = false;
      exportBtn.innerHTML = origHtml;
    }
  }
}

function downloadCanvasViaDataUrl(canvas, fileName) {
  const dataUrl = canvas.toDataURL('image/png');
  if (!dataUrl || dataUrl === 'data:,' || dataUrl.length < 100) {
    alert("Export failed: image output was empty.");
    return;
  }
  const a = document.createElement('a');
  a.download = fileName;
  a.href = dataUrl;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => document.body.removeChild(a), 500);
}

const NATURES = {
  "Hardy": "", "Lonely": "(+Spd, -Energy)", "Brave": "(+Spd, -EXP)", "Adamant": "(+Spd, -Ing)", "Naughty": "(+Spd, -Skill)",
  "Bold": "(+Energy, -Spd)", "Docile": "", "Relaxed": "(+Energy, -EXP)", "Impish": "(+Energy, -Ing)", "Lax": "(+Energy, -Skill)",
  "Timid": "(+EXP, -Spd)", "Hasty": "(+EXP, -Energy)", "Serious": "", "Jolly": "(+EXP, -Ing)", "Naive": "(+EXP, -Skill)",
  "Modest": "(+Ing, -Spd)", "Mild": "(+Ing, -Energy)", "Quiet": "(+Ing, -EXP)", "Bashful": "", "Rash": "(+Ing, -Skill)",
  "Calm": "(+Skill, -Spd)", "Gentle": "(+Skill, -Energy)", "Sassy": "(+Skill, -EXP)", "Careful": "(+Skill, -Ing)", "Quirky": ""
};


const SUBSKILLS = [
  "Berry Finding S", "Helping Bonus", "Helping Speed S", "Helping Speed M",
  "Ingredient Finder S", "Ingredient Finder M", "Skill Trigger S", "Skill Trigger M",
  "Skill Level Up S", "Skill Level Up M", "Inventory Up S", "Inventory Up M", "Inventory Up L",
  "Sleep EXP Bonus", "Research EXP Bonus", "Dream Shard Bonus", "Energy Recovery Bonus"
];

let selectedNature = "Hardy";
let selectedIngs = { 1: null, 30: null, 60: null };
let selectedSubskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
let activeSubslot = null;

export function clearAddMonSubskills() {
  selectedSubskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
  renderSubskillPool();
  updateAddMonPreview();
}

function renderSubskillPool() {
  const pool = document.getElementById('subskill-pool');
  if (!pool) return;
  pool.innerHTML = '';

  // Render 5 milestone slots (Lv. 10, 25, 50, 70, 80)
  const slotsContainer = document.getElementById('add-mon-milestone-slots');
  if (slotsContainer) {
    slotsContainer.innerHTML = [10, 25, 50, 70, 80].map(lvl => {
      const assigned = selectedSubskills[lvl];
      if (assigned) {
        return `<div class="sub-slot-pill assigned" data-lvl="${lvl}" title="Tap to remove ${assigned} from Lv. ${lvl}">
          <span class="sub-slot-lvl">Lv.${lvl}</span>
          <span class="sub-slot-name">${assigned}</span>
          <span class="sub-slot-x">&times;</span>
        </div>`;
      }
      return `<div class="sub-slot-pill empty" data-lvl="${lvl}">
        <span class="sub-slot-lvl">Lv.${lvl}</span>
        <span class="sub-slot-name">Empty</span>
      </div>`;
    }).join('');

    slotsContainer.querySelectorAll('.sub-slot-pill.assigned').forEach(p => {
      p.addEventListener('click', () => {
        const lvl = parseInt(p.dataset.lvl);
        selectedSubskills[lvl] = null;
        renderSubskillPool();
        updateAddMonPreview();
      });
    });
  }

  // Group by Effect
  const subskillGroups = {
    "Production": ["Berry Finding S", "Ingredient Finder M", "Ingredient Finder S"],
    "Speed & Support": ["Helping Bonus", "Helping Speed M", "Helping Speed S"],
    "Skill": ["Skill Trigger M", "Skill Trigger S", "Skill Level Up M", "Skill Level Up S"],
    "Inventory": ["Inventory Up L", "Inventory Up M", "Inventory Up S"],
    "Bonus": ["Energy Recovery Bonus", "Sleep EXP Bonus", "Research EXP Bonus", "Dream Shard Bonus"]
  };

  const rarityColors = {
    "Berry Finding S": "gold", "Helping Bonus": "gold", "Skill Level Up M": "gold", "Sleep EXP Bonus": "gold", "Research EXP Bonus": "gold", "Dream Shard Bonus": "gold", "Energy Recovery Bonus": "gold",
    "Helping Speed M": "silver", "Ingredient Finder M": "silver", "Skill Trigger M": "silver", "Skill Level Up S": "silver", "Inventory Up L": "silver",
    "Helping Speed S": "white", "Ingredient Finder S": "white", "Skill Trigger S": "white", "Inventory Up M": "white", "Inventory Up S": "white"
  };

  const styles = {
    "gold": { bg: '#fef08a', border: '#ca8a04', text: '#854d0e' },
    "silver": { bg: '#e2e8f0', border: '#94a3b8', text: '#334155' },
    "white": { bg: '#ffffff', border: '#cbd5e1', text: '#475569' }
  };

  const usedMap = {}; // name -> activeSlot
  Object.entries(selectedSubskills).forEach(([lvl, name]) => {
    if (name) usedMap[name] = lvl;
  });

  Object.entries(subskillGroups).forEach(([groupName, skills]) => {
    const groupDiv = document.createElement('div');
    groupDiv.style.marginBottom = '10px';
    groupDiv.innerHTML = `<div style="font-size:0.72rem; font-weight:800; color:#64748b; margin-bottom:5px; text-transform:uppercase; letter-spacing:0.02em;">${groupName}</div>`;
    const chipContainer = document.createElement('div');
    chipContainer.style.display = 'flex';
    chipContainer.style.flexWrap = 'wrap';
    chipContainer.style.gap = '6px';

    skills.forEach(skill => {
      const chip = document.createElement('div');
      chip.className = 'subskill-pool-chip';
      chip.style.padding = '6px 10px';
      chip.style.borderRadius = '12px';
      chip.style.fontSize = '0.78rem';
      chip.style.fontWeight = 'bold';
      chip.style.cursor = 'pointer';
      chip.style.touchAction = 'manipulation';
      chip.style.userSelect = 'none';
      chip.style.display = 'inline-flex';
      chip.style.alignItems = 'center';
      chip.style.minHeight = '32px';

      const rStyle = styles[rarityColors[skill]];
      const usedLvl = usedMap[skill];

      if (usedLvl) {
        chip.style.background = rStyle.bg;
        chip.style.border = `1.5px solid ${rStyle.border}`;
        chip.style.color = rStyle.text;
        chip.style.boxShadow = '0 0 0 2px #3b82f6';
        chip.innerHTML = `<span style="background:#3b82f6; color:white; padding:2px 5px; border-radius:4px; margin-right:5px; font-size:0.7rem; font-weight:800;">Lv.${usedLvl}</span>${skill}`;
      } else {
        chip.style.background = rStyle.bg;
        chip.style.border = `1px solid ${rStyle.border}`;
        chip.style.color = rStyle.text;
        chip.textContent = skill;
      }

      chip.addEventListener('click', () => {
        if (usedLvl) {
          // Unassign
          selectedSubskills[usedLvl] = null;
        } else {
          // Assign to lowest available
          const levels = [10, 25, 50, 70, 80];
          for (let l of levels) {
            if (!selectedSubskills[l]) {
              selectedSubskills[l] = skill;
              break;
            }
          }
        }
        renderSubskillPool();
        updateAddMonPreview();
      });

      chipContainer.appendChild(chip);
    });
    groupDiv.appendChild(chipContainer);
    pool.appendChild(groupDiv);
  });
}

export function handleSpeciesSelect(speciesName) {
  const stats = getPokemonStats(speciesName);
  if (!stats) return;

  // Set Evolution Button bounds based on family
  let maxEvos = 0;
  let basePriorEvos = 0;
  if (stats?.evolution_info) {
    maxEvos = stats.evolution_info.max_stages ? stats.evolution_info.max_stages - 1 : 1;
    basePriorEvos = stats.evolution_info.default_prior_evolutions !== undefined ? stats.evolution_info.default_prior_evolutions : 0;
  } else {
    const slug = (speciesName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const familyId = EVOLUTION_FAMILY_MAP[slug] || `${slug}_family`;
    const familyMembers = Object.keys(EVOLUTION_FAMILY_MAP).filter(k => EVOLUTION_FAMILY_MAP[k] === familyId);
    const familySize = familyMembers.length || 1;
    maxEvos = Math.max(0, familySize - 1);
    basePriorEvos = familyMembers.indexOf(slug) > 0 ? familyMembers.indexOf(slug) : 0;
  }

  document.querySelectorAll('.evo-btn').forEach(b => {
    const val = parseInt(b.dataset.val) || 0;
    if (val <= maxEvos) {
      b.style.display = 'inline-block';
    } else {
      b.style.display = 'none';
      b.classList.remove('active');
    }
  });

  document.querySelectorAll('.evo-btn').forEach(b => b.classList.remove('active'));
  const targetEvoBtn = document.querySelector(`.evo-btn[data-val="${basePriorEvos}"]`) || document.querySelector('.evo-btn[data-val="0"]');
  if (targetEvoBtn) targetEvoBtn.classList.add('active');



  // 1. Sprite
  const dex = String(stats.dex || '').padStart(3, '0');
  const spriteUrl = dex ? `assets/pokemon/${dex}.png` : `assets/pokemon/${slugify(speciesName)}.png`;
  const spriteEl = document.getElementById('add-mon-sprite');
  if (spriteEl) {
    spriteEl.src = spriteUrl;
    spriteEl.style.display = 'block';
  }

  // 2. Ingredients
  function renderIngOptions(lvl, options) {
    let html = '';
    options.forEach((opt, idx) => {
      html += `<div class="add-mon-ing-opt ${idx === 0 ? 'active' : ''}" data-name="${opt.name}" data-lvl="${lvl}" style="display:flex; align-items:center; gap:4px; justify-content:center; cursor:pointer; padding:2px 4px; border-radius:16px; ${idx === 0 ? 'background:#bfdbfe; border:1px solid #3b82f6;' : 'background:#f1f5f9; border:1px solid transparent;'}">
        <img src="assets/ingredients/${slugify(opt.name)}.png" style="width:24px;height:24px;" title="${opt.name}">
        <span style="font-size:0.75rem;font-weight:bold;color:#1e293b;">${opt.count}</span>
      </div>`;
    });
    return html;
  }

  const lvl1 = stats.ingredients.lvl1 || [];
  const ingAEl = document.getElementById('ing-img-A');
  if (ingAEl && lvl1.length > 0) {
    selectedIngs[1] = lvl1[0].name;
    ingAEl.innerHTML = renderIngOptions(1, lvl1);
  }

  const lvl30 = stats.ingredients.lvl30 || [];
  const ingBEl = document.getElementById('ing-img-B');
  if (ingBEl && lvl30.length > 0) {
    selectedIngs[30] = lvl30[0].name;
    ingBEl.innerHTML = renderIngOptions(30, lvl30);
  }

  const lvl60 = stats.ingredients.lvl60 || [];
  const ingCEl = document.getElementById('ing-img-C');
  if (ingCEl && lvl60.length > 0) {
    selectedIngs[60] = lvl60[0].name;
    ingCEl.innerHTML = renderIngOptions(60, lvl60);
  }

  document.querySelectorAll('.add-mon-ing-opt').forEach(opt => {
    opt.addEventListener('click', (e) => {
      const lvl = parseInt(opt.dataset.lvl);
      const name = opt.dataset.name;
      selectedIngs[lvl] = name;
      opt.parentElement.querySelectorAll('.add-mon-ing-opt').forEach(sibling => {
        sibling.style.background = 'transparent';
        sibling.style.border = '1px solid transparent';
        sibling.classList.remove('active');
      });
      opt.style.background = '#bfdbfe';
      opt.style.border = '1px solid #3b82f6';
      opt.classList.add('active');
      updateAddMonPreview();
    });
  });

  const skillContainer = document.getElementById('add-mon-skill-container');
  const skillSelect = document.getElementById('add-mon-skill-select');
  if (skillContainer && skillSelect) {
    if (stats.name === 'Mew') {
      skillContainer.style.display = 'block';
      skillSelect.innerHTML = MEW_VERSATILE_SKILLS.map(sk => `
        <option value="${sk.name}">Versatile (${sk.label}) [${(sk.rate * 100).toFixed(2)}%]</option>
      `).join('');
    } else {
      skillContainer.style.display = 'none';
    }
  }
}

export function updateAddMonPreview() {
  try {
    const species = document.getElementById('add-mon-species').value.trim();
    const level = parseInt(document.getElementById('add-mon-level').value) || 30;

    const evoBtn = document.querySelector('.evo-btn.active');
    const evos = evoBtn ? parseInt(evoBtn.dataset.val) : 0;

    const seedBtn = document.querySelector('.seed-btn.active');
    const seeds = seedBtn ? parseInt(seedBtn.dataset.val) : 0;

    const stats = getPokemonStats(species);
    if (!stats) return;

    const subskills = [];
    Object.entries(selectedSubskills).forEach(([lvl, name]) => {
      if (name) subskills.push({ level: parseInt(lvl), name });
    });

    const skillSelect = document.getElementById('add-mon-skill-select');
    const customSkill = (stats.name === 'Mew' && skillSelect && skillSelect.value) ? `Versatile (${skillSelect.value})` : null;
    const sim = calcProduction(stats.name, level, selectedNature, subskills, selectedIngs[30], selectedIngs[60], evos, seeds, getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings(), null, customSkill, selectedIngs[1]);

    // Update Berries
    document.getElementById('live-berries').textContent = Number(sim.totalBerries).toFixed(1);
    document.getElementById('live-berry-icon').src = `assets/items/${slugify(stats.berry)}berry.png`;
    document.getElementById('live-berry-name').textContent = stats.berry;
    document.getElementById('live-berry-str').textContent = `+${Math.floor(sim.dailyBerryStrength).toLocaleString()} Str`;

    // Update Skills
    document.getElementById('live-skills').textContent = Number(sim.expectedSkills).toFixed(2);
    document.getElementById('live-skill-name').innerHTML = `${stats.main_skill} <span style="color:#0ea5e9;font-size:0.8rem;">(Lv. ${sim.skillLevel})</span>`;
    document.getElementById('live-skill-rate').textContent = `Rate: ${Number((sim.skillRate || 0) * 100).toFixed(1)}%`;

    // Aggregate Ingredients
    const ingMap = {};
    sim.slotYields.forEach(sy => {
      if (!sy) return;
      if (!ingMap[sy.name]) ingMap[sy.name] = { count: 0 };
      ingMap[sy.name].count += sy.amount;
    });

    let ingHTML = '';
    Object.entries(ingMap).forEach(([name, data]) => {
      ingHTML += `<div style="display:flex;align-items:center;gap:4px;background:#475569;padding:2px 6px;border-radius:4px;"><img src="assets/ingredients/${slugify(name)}.png" style="width:16px;"><strong style="color:white;font-size:0.75rem;">${data.count.toFixed(1)}</strong></div>`;
    });
    document.getElementById('live-ings').innerHTML = ingHTML || '<span style="color:#94a3b8;">--</span>';
    document.getElementById('live-ing-str').textContent = `+${Math.floor(sim.dailyIngredientStrength).toLocaleString()} Str`;
    document.getElementById('live-ing-rate').textContent = `Rate: ${Number(sim.ingRate || 0).toFixed(1)}%`;

    // Update Total
    document.getElementById('live-str').textContent = Math.floor(sim.dailyBerryStrength + sim.dailyIngredientStrength + sim.dailySkillStrength).toLocaleString();
  } catch (err) {
    console.error("Auto-populate error:", err);
  }
}

function stripHtmlTags(str) {
  if (!str) return '';
  return String(str).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let tagModalActiveMonIdx = null;

export function renderRowTagChips(mon, globalIdx) {
  let tags = mon ? mon.tags : [];
  if (typeof tags === 'string') {
    try { tags = JSON.parse(tags); } catch (e) { tags = tags ? [tags] : []; }
  }
  if (!Array.isArray(tags)) tags = [];

  if (tags.length === 0) {
    return `<button type="button" class="row-add-tag-btn" onclick="openTagModal(${globalIdx}, event);" title="Add custom tags">+ Tag</button>`;
  }

  return tags.map(t => {
    const clean = escapeHtml(String(t).trim());
    return `<span class="row-tag-chip" onclick="openTagModal(${globalIdx}, event);" title="Tag: #${clean}">#${clean}</span>`;
  }).join('');
}

export function openTagModal(globalIdx, event) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }
  initTagModal();
  tagModalActiveMonIdx = globalIdx;
  const mon = globalData[globalIdx];
  if (!mon) return;

  const modal = document.getElementById('tag-modal');
  if (!modal) return;

  const nick = getVal(mon, 'Nickname') || getVal(mon, 'Pokemon') || 'Pokémon';
  const titleEl = document.getElementById('tag-modal-title');
  if (titleEl) titleEl.textContent = `Manage Tags for ${nick}`;

  renderTagModalContent();
  modal.style.display = 'flex';
  const inputEl = document.getElementById('tag-modal-input');
  if (inputEl) {
    inputEl.value = '';
    setTimeout(() => inputEl.focus(), 50);
  }
}

export function closeTagModal() {
  const modal = document.getElementById('tag-modal');
  if (modal) modal.style.display = 'none';
  tagModalActiveMonIdx = null;
}

export function renderTagModalContent() {
  if (tagModalActiveMonIdx === null) return;
  const mon = globalData[tagModalActiveMonIdx];
  if (!mon) return;

  if (!Array.isArray(mon.tags)) {
    if (typeof mon.tags === 'string') {
      try { mon.tags = JSON.parse(mon.tags); } catch (e) { mon.tags = mon.tags ? [mon.tags] : []; }
    } else {
      mon.tags = [];
    }
  }

  // 1. Current assigned tags
  const currentContainer = document.getElementById('tag-modal-current');
  if (currentContainer) {
    if (mon.tags.length === 0) {
      currentContainer.innerHTML = '<span style="font-size:0.75rem; color:#94a3b8; font-style:italic;">No tags assigned yet.</span>';
    } else {
      currentContainer.innerHTML = mon.tags.map(t => {
        const safeTag = escapeHtml(t);
        const attrVal = t.replace(/'/g, "\\'");
        return `
          <span style="display:inline-flex; align-items:center; gap:4px; padding:3px 8px; border-radius:12px; background:#fdf2f8; color:#be185d; border:1px solid #fbcfe8; font-size:0.78rem; font-weight:700;">
            #${safeTag}
            <button type="button" onclick="removeTagFromActiveMon('${attrVal}')" style="background:none; border:none; color:#db2777; cursor:pointer; font-size:0.85rem; line-height:1; padding:0 2px; font-weight:bold;" title="Remove tag">&times;</button>
          </span>
        `;
      }).join('');
    }
  }

  // 2. Suggestions from existing roster tags
  const suggestionsContainer = document.getElementById('tag-modal-suggestions');
  const suggestionsSection = document.getElementById('tag-modal-suggestions-section');
  if (suggestionsContainer && suggestionsSection) {
    const allRosterTags = new Set();
    globalData.forEach(m => {
      let tArr = m.tags || [];
      if (typeof tArr === 'string') {
        try { tArr = JSON.parse(tArr); } catch (e) { tArr = [tArr]; }
      }
      if (Array.isArray(tArr)) {
        tArr.forEach(t => {
          const clean = String(t).trim();
          if (clean && !mon.tags.includes(clean)) allRosterTags.add(clean);
        });
      }
    });

    if (allRosterTags.size === 0) {
      suggestionsSection.style.display = 'none';
    } else {
      suggestionsSection.style.display = 'block';
      suggestionsContainer.innerHTML = [...allRosterTags].sort().map(t => {
        const safeTag = escapeHtml(t);
        const attrVal = t.replace(/'/g, "\\'");
        return `
          <button type="button" onclick="addTagToActiveMon('${attrVal}')" style="display:inline-flex; align-items:center; gap:4px; padding:3px 8px; border-radius:12px; background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; font-size:0.75rem; font-weight:600; cursor:pointer; transition:all 0.15s ease;" onmouseover="this.style.background='#e2e8f0'" onmouseout="this.style.background='#f1f5f9'">
            + #${safeTag}
          </button>
        `;
      }).join('');
    }
  }
}

export function addTagToActiveMon(tagStr) {
  if (tagModalActiveMonIdx === null) return;
  const mon = globalData[tagModalActiveMonIdx];
  if (!mon) return;

  let cleanTag = (tagStr || '').trim();
  if (cleanTag.startsWith('#')) cleanTag = cleanTag.substring(1).trim();
  if (!cleanTag) return;

  if (!Array.isArray(mon.tags)) mon.tags = [];
  if (!mon.tags.includes(cleanTag)) {
    mon.tags.push(cleanTag);
    setGlobalData(globalData);
    renderApp();
    renderTagModalContent();
    const inputEl = document.getElementById('tag-modal-input');
    if (inputEl) inputEl.value = '';
  }
}

export function removeTagFromActiveMon(tagStr) {
  if (tagModalActiveMonIdx === null) return;
  const mon = globalData[tagModalActiveMonIdx];
  if (!mon) return;

  if (Array.isArray(mon.tags)) {
    mon.tags = mon.tags.filter(t => t !== tagStr);
    setGlobalData(globalData);
    renderApp();
    renderTagModalContent();
  }
}

let tagModalInitialized = false;
export function initTagModal() {
  if (tagModalInitialized) return;
  tagModalInitialized = true;

  const addBtn = document.getElementById('tag-modal-add-btn');
  const inputEl = document.getElementById('tag-modal-input');
  if (addBtn && inputEl) {
    const handleAdd = () => {
      const val = inputEl.value.trim();
      if (val) {
        addTagToActiveMon(val);
        inputEl.value = '';
        inputEl.focus();
      }
    };
    addBtn.addEventListener('click', handleAdd);
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAdd();
      }
    });
  }

  const modal = document.getElementById('tag-modal');
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeTagModal();
      }
    });
  }
}

const NATURE_CATEGORIES = {
  "Speed Up (+Spd)": ["Adamant", "Lonely", "Brave", "Naughty"],
  "Energy Up (+Eng)": ["Bold", "Relaxed", "Impish", "Lax"],
  "EXP Up (+EXP)": ["Timid", "Hasty", "Jolly", "Naive"],
  "Ingredient Up (+Ing)": ["Modest", "Mild", "Quiet", "Rash"],
  "Skill Up (+Skill)": ["Calm", "Gentle", "Sassy", "Careful"],
  "Neutral": ["Hardy", "Docile", "Serious", "Bashful", "Quirky"]
};

let natureDomBuilt = false;
export function buildNatureGridAndSelect() {
  const selectEl = document.getElementById('add-mon-nature-select');
  const nGrid = document.getElementById('add-mon-nature-grid');

  if (selectEl && (!selectEl.options || selectEl.options.length === 0)) {
    selectEl.innerHTML = '';
    Object.entries(NATURE_CATEGORIES).forEach(([cat, names]) => {
      const optGroup = document.createElement('optgroup');
      optGroup.label = cat;
      names.forEach(n => {
        const eff = NATURES[n];
        const opt = document.createElement('option');
        opt.value = n;
        opt.textContent = `${n} ${eff ? eff : '(Neutral)'}`;
        optGroup.appendChild(opt);
      });
      selectEl.appendChild(optGroup);
    });
  }

  if (nGrid && !natureDomBuilt) {
    nGrid.innerHTML = '';
    Object.entries(NATURE_CATEGORIES).forEach(([cat, names]) => {
      const catDiv = document.createElement('div');
      catDiv.style.marginBottom = '6px';
      catDiv.innerHTML = `<div style="font-size:0.7rem; font-weight:bold; color:#64748b; margin-bottom:4px;">${cat}</div>`;

      const grid = document.createElement('div');
      grid.style.display = 'grid';
      grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
      grid.style.gap = '6px';

      names.forEach(n => {
        const eff = NATURES[n];
        const chip = document.createElement('div');
        chip.className = 'nature-chip';
        chip.dataset.nature = n;
        if (n === selectedNature) chip.classList.add('active');
        chip.innerHTML = `<strong>${n}</strong>${eff ? `<br><span style="font-size:0.6rem;">${eff}</span>` : ''}`;
        chip.addEventListener('click', (e) => {
          e.stopPropagation();
          setAddMonNature(n);
          nGrid.style.display = 'none';
          updateAddMonPreview();
        });
        grid.appendChild(chip);
      });
      catDiv.appendChild(grid);
      nGrid.appendChild(catDiv);
    });
    natureDomBuilt = true;
  }
}

export function setAddMonNature(n) {
  selectedNature = n || "Hardy";
  const eff = NATURES[selectedNature] || "";
  const labelEl = document.getElementById('add-mon-nature-label');
  if (labelEl) {
    labelEl.innerHTML = `<strong>${selectedNature}</strong>${eff ? ` <span style="font-size:0.8rem; color:#64748b;">${eff}</span>` : ''}`;
  }
  const selectEl = document.getElementById('add-mon-nature-select');
  if (selectEl && selectEl.value !== selectedNature) {
    selectEl.value = selectedNature;
  }
  const nGrid = document.getElementById('add-mon-nature-grid');
  if (nGrid) {
    nGrid.querySelectorAll('.nature-chip').forEach(c => {
      if (c.dataset.nature === selectedNature) {
        c.classList.add('active');
      } else {
        c.classList.remove('active');
      }
    });
  }
}

let addMonModalListenersBound = false;

export function setupAddMonModal() {
  buildNatureGridAndSelect();
  setAddMonNature(selectedNature);

  if (addMonModalListenersBound) return;
  addMonModalListenersBound = true;

  const selectEl = document.getElementById('add-mon-nature-select');
  if (selectEl) {
    selectEl.addEventListener('change', (e) => {
      setAddMonNature(e.target.value);
      updateAddMonPreview();
    });
  }

  const toggleBtn = document.getElementById('add-mon-nature-toggle');
  const nGrid = document.getElementById('add-mon-nature-grid');
  if (toggleBtn && nGrid) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isVisible = nGrid.style.display === 'flex' || nGrid.style.display === 'block';
      nGrid.style.display = isVisible ? 'none' : 'flex';
    });
  }

  // Click outside nature container closes nature grid
  document.addEventListener('click', (e) => {
    const container = document.getElementById('add-mon-nature-container');
    const nGrid = document.getElementById('add-mon-nature-grid');
    if (nGrid && container && !container.contains(e.target)) {
      nGrid.style.display = 'none';
    }
  });

  const clearSubskillsBtn = document.getElementById('add-mon-clear-subskills-btn');
  if (clearSubskillsBtn) {
    clearSubskillsBtn.addEventListener('click', (e) => {
      e.preventDefault();
      clearAddMonSubskills();
    });
  }

  // Species autocomplete binding
  const spInput = document.getElementById('add-mon-species');
  if (spInput) {
    spInput.addEventListener('input', () => {
      const val = spInput.value.toLowerCase().trim();
      const dropdown = document.getElementById('add-mon-autocomplete');
      dropdown.innerHTML = '';
      if (!val) { dropdown.style.display = 'none'; return; }

      const exactMatch = Object.keys(POKEMON_BASE_STATS).find(k => k.toLowerCase() === val);
      if (exactMatch) {
        handleSpeciesSelect(exactMatch);
        updateAddMonPreview();
      } else {
        updateAddMonPreview(); // Will naturally clear preview if invalid
      }

      const matches = Object.keys(POKEMON_BASE_STATS).filter(k => k.toLowerCase().includes(val));
      if (matches.length > 0) {
        dropdown.style.display = 'block';
        matches.forEach(m => {
          const div = document.createElement('div');
          div.style.padding = '8px'; div.style.cursor = 'pointer';
          const displayName = POKEMON_BASE_STATS[m]?.name || m;
          div.textContent = displayName;
          div.addEventListener('click', () => {
            spInput.value = displayName;
            dropdown.style.display = 'none';
            handleSpeciesSelect(displayName);
            updateAddMonPreview();
          });
          div.addEventListener('mouseover', () => div.style.background = '#f1f5f9');
          div.addEventListener('mouseout', () => div.style.background = 'white');
          dropdown.appendChild(div);
        });
      } else {
        dropdown.style.display = 'none';
      }
    });

    document.addEventListener('click', (e) => {
      if (e.target !== spInput) {
        const dropdown = document.getElementById('add-mon-autocomplete');
        if (dropdown) dropdown.style.display = 'none';
      }
    });
  }

  document.querySelectorAll('.evo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.evo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateAddMonPreview();
    });
  });

  document.querySelectorAll('.seed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.seed-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateAddMonPreview();
    });
  });

  ['add-mon-level', 'add-mon-skill-select'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', updateAddMonPreview);
      el.addEventListener('input', updateAddMonPreview);
    }
  });

  const autoPopBtn = document.getElementById('auto-populate-btn');
  if (autoPopBtn) {
    autoPopBtn.addEventListener('click', (e) => {
      e.preventDefault();
      console.log("Auto-Populate Button Clicked! Extracting modal values...");
      try {
        updateAddMonPreview(); // This function extracts all active modal values and updates DOM
        console.log("Auto-Populate Production calculation complete and UI updated!");
      } catch (err) {
        console.error("Error during Auto-Populate calculation or element binding:", err);
      }
    });
  }
}


export let editingMonIndex = null;

export function openAddMonModal() {
  editingMonIndex = null;
  const m = document.getElementById('add-mon-modal');
  if (m) m.style.display = 'flex';
  document.getElementById('add-mon-title').textContent = 'Add New Pokémon';
  // Reset fields
  document.getElementById('add-mon-species').value = '';
  document.getElementById('add-mon-nick').value = '';
  document.getElementById('add-mon-level').value = 30;

  document.querySelectorAll('.evo-btn').forEach(b => {
    b.classList.remove('active');
    b.style.display = 'none';
  });
  document.querySelector('.evo-btn[data-val="0"]').classList.add('active');
  document.querySelector('.evo-btn[data-val="0"]').style.display = 'inline-block';

  document.querySelectorAll('.seed-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('.seed-btn[data-val="0"]').classList.add('active');

  selectedNature = "Hardy";
  setAddMonNature("Hardy");

  selectedSubskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
  renderSubskillPool();

  document.getElementById('live-berries').textContent = '0.0';
  document.getElementById('live-skills').textContent = '0.0';
  document.getElementById('live-ings').innerHTML = '<span style="color:#94a3b8;">--</span>';
  document.getElementById('live-str').textContent = '0';
  setupAddMonModal();
}

export function closeAddMonModal() {
  const m = document.getElementById('add-mon-modal');
  if (m) m.style.display = 'none';
}


export function handleSaveNewMon() {
  const species = document.getElementById('add-mon-species').value.trim();
  const stats = getPokemonStats(species);
  if (!species || !stats) {
    alert("Please select a valid Pokémon species.");
    return;
  }

  const nick = document.getElementById('add-mon-nick').value.trim() || species;
  const level = parseInt(document.getElementById('add-mon-level').value) || 30;

  const evoBtn = document.querySelector('.evo-btn.active');
  const evos = evoBtn ? parseInt(evoBtn.dataset.val) : 0;

  const seedBtn = document.querySelector('.seed-btn.active');
  const seeds = seedBtn ? parseInt(seedBtn.dataset.val) : 0;

  const subskills = [];
  [10, 25, 50, 70, 80].forEach(lvl => {
    if (selectedSubskills[lvl]) subskills.push({ level: lvl, name: selectedSubskills[lvl] });
  });

  const mon = editingMonIndex !== null ? { ...globalData[editingMonIndex] } : {};
  mon["Pokemon"] = species;
  mon["Nickname"] = nick;
  mon["Level"] = level;
  mon["Nature"] = selectedNature;
  mon["Evolutions"] = evos;
  mon["Skill Seeds"] = seeds;
  mon["Ingredient A"] = selectedIngs[1];
  mon["Ingredient B"] = selectedIngs[30] || selectedIngs[1];
  mon["Ingredient C"] = selectedIngs[60] || selectedIngs[1];
  mon["Subskills"] = JSON.stringify(subskills);
  if (!Array.isArray(mon.tags)) {
    const origTags = editingMonIndex !== null && globalData[editingMonIndex] ? globalData[editingMonIndex].tags : [];
    mon.tags = Array.isArray(origTags) ? [...origTags] : [];
  }
  mon["Status"] = mon["Status"] || "Current";
  mon["National Dex #"] = stats.dex;
  const skillSelect = document.getElementById('add-mon-skill-select');
  if (stats.name === 'Mew' && skillSelect && skillSelect.value) {
    mon["Main Skill"] = `Versatile (${skillSelect.value})`;
  } else {
    mon["Main Skill"] = stats.main_skill;
  }
  if (!mon.id) {
    mon.id = 'mon_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7);
  }

  // Pre-calculate ingredient amounts immediately
  try {
    const sim = calcProduction(species, level, selectedNature, subskills, mon["Ingredient B"], mon["Ingredient C"], evos, seeds, getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings(), null, mon["Main Skill"], mon["Ingredient A"]);
    if (sim && sim.slotYields) {
      mon["Amount A"] = sim.slotYields[0] ? parseFloat(sim.slotYields[0].amount.toFixed(2)) : 0;
      mon["Amount B"] = sim.slotYields[1] ? parseFloat(sim.slotYields[1].amount.toFixed(2)) : 0;
      mon["Amount C"] = sim.slotYields[2] ? parseFloat(sim.slotYields[2].amount.toFixed(2)) : 0;
    }
  } catch (e) { }

  if (editingMonIndex !== null) {
    globalData[editingMonIndex] = mon;
    editingMonIndex = null;
  } else {
    globalData.push(mon);
  }
  setGlobalData(globalData);
  closeAddMonModal();
  renderApp();
}

export function handleClearRoster() {
  if (confirm("Are you sure you want to completely clear your Pokémon roster? This action cannot be undone unless you upload a new roster.xlsx file.")) {
    clearRoster();
    renderApp();
  }
}
export function openEditMonModal(idxOrId) {
  const idx = typeof idxOrId === 'number' ? idxOrId : globalData.findIndex(m => m.id === idxOrId);
  const mon = globalData[idx];
  if (!mon) return;

  editingMonIndex = idx;
  const m = document.getElementById('add-mon-modal');
  if (m) m.style.display = 'flex';
  document.getElementById('add-mon-title').textContent = 'Edit Pokémon';

  document.getElementById('add-mon-species').value = mon.Pokemon || '';
  // Save user's ingredient choices BEFORE handleSpeciesSelect resets them
  const savedIngA = mon['Ingredient A'] || '';
  const savedIngB = mon['Ingredient B'] || '';
  const savedIngC = mon['Ingredient C'] || '';
  handleSpeciesSelect(mon.Pokemon || '');
  // Restore the saved ingredient choices after species reset
  selectedIngs[1] = savedIngA;
  selectedIngs[30] = savedIngB;
  selectedIngs[60] = savedIngC;
  // Highlight the correct ingredient option buttons
  document.querySelectorAll('.add-mon-ing-opt').forEach(opt => {
    const lvl = parseInt(opt.dataset.lvl);
    const matchVal = lvl === 1 ? savedIngA : lvl === 30 ? savedIngB : savedIngC;
    if (opt.dataset.name === matchVal) {
      opt.style.background = '#bfdbfe'; opt.style.border = '1px solid #3b82f6'; opt.classList.add('active');
    } else {
      opt.style.background = '#f1f5f9'; opt.style.border = '1px solid transparent'; opt.classList.remove('active');
    }
  });

  document.getElementById('add-mon-nick').value = mon.Nickname || '';
  document.getElementById('add-mon-level').value = mon.Level || 30;

  selectedNature = mon.Nature || 'Hardy';
  setAddMonNature(selectedNature);

  selectedIngs[1] = mon['Ingredient A'] || '';
  selectedIngs[30] = mon['Ingredient B'] || '';
  selectedIngs[60] = mon['Ingredient C'] || '';

  selectedSubskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
  try {
    const parsed = JSON.parse(mon.Subskills || '[]');
    parsed.forEach(sk => {
      let lvl = parseInt(sk.level);
      if (lvl === 75) lvl = 70;
      if (lvl === 100) lvl = 80;
      if (selectedSubskills.hasOwnProperty(lvl)) {
        selectedSubskills[lvl] = sk.name;
      }
    });
  } catch (e) { }
  renderSubskillPool();

  document.querySelectorAll('.evo-btn').forEach(b => b.classList.remove('active'));
  const savedEvos = getInferedEvolutions(mon);
  const evoNode = document.querySelector(`.evo-btn[data-val="${savedEvos}"]`);
  if (evoNode) evoNode.classList.add('active');

  document.querySelectorAll('.seed-btn').forEach(b => b.classList.remove('active'));
  const savedSeeds = parseInt(getVal(mon, 'Skill Seeds')) || 0;
  const seedNode = document.querySelector(`.seed-btn[data-val="${savedSeeds}"]`);
  if (seedNode) seedNode.classList.add('active');

  if (mon.Pokemon === 'Mew' && mon['Main Skill']) {
    const skillSelect = document.getElementById('add-mon-skill-select');
    if (skillSelect) {
      const match = mon['Main Skill'].match(/^Versatile\s*\((.*?)\)$/i);
      const skillName = match ? match[1].trim() : mon['Main Skill'];
      skillSelect.value = skillName;
    }
  }

  setupAddMonModal();
  updateAddMonPreview();
}

export function duplicateRosterMon(idxOrId) {
  const idx = typeof idxOrId === 'number' ? idxOrId : globalData.findIndex(m => m.id === idxOrId);
  const mon = globalData[idx];
  if (!mon) return;
  const clone = JSON.parse(JSON.stringify(mon));
  clone.id = 'mon_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7);
  clone.tags = Array.isArray(mon.tags) ? [...mon.tags] : [];
  const currNick = getVal(clone, 'Nickname') || getVal(clone, 'Pokemon') || 'Pokemon';
  const newNick = currNick.endsWith('(Copy)') ? currNick : `${currNick} (Copy)`;
  if ('Nickname' in clone) {
    clone.Nickname = newNick;
  } else if ('nickname' in clone) {
    clone.nickname = newNick;
  } else {
    clone['Nickname'] = newNick;
  }
  globalData.splice(idx + 1, 0, clone);
  setGlobalData(globalData);
  renderApp();
}

export function deleteRosterMon(idxOrId) {
  const idx = typeof idxOrId === 'number' ? idxOrId : globalData.findIndex(m => m.id === idxOrId);
  const mon = globalData[idx];
  if (!mon) return;
  if (confirm(`Are you sure you want to delete ${mon.Nickname || mon.Pokemon}?`)) {
    globalData.splice(idx, 1);
    setGlobalData(globalData);
    renderApp();
  }
}

// Bind globals for inline HTML event handlers
if (typeof window !== 'undefined') {
  window.openEditMonModal = openEditMonModal;
  window.duplicateRosterMon = duplicateRosterMon;
  window.deleteRosterMon = deleteRosterMon;
  window.exportInfographic = exportInfographic;
  window.openAddMonModal = openAddMonModal;
  window.closeAddMonModal = closeAddMonModal;
  window.updateDraftStatusBanner = updateDraftStatusBanner;
  window.renderCandyBagTab = renderCandyBagTab;
  window.openTagModal = openTagModal;
  window.closeTagModal = closeTagModal;
  window.addTagToActiveMon = addTagToActiveMon;
  window.removeTagFromActiveMon = removeTagFromActiveMon;
  window.clearAddMonSubskills = clearAddMonSubskills;
  window.setAddMonNature = setAddMonNature;
}

export function updateRosterMealSynergy() {
  if (!currentRenderedRows || !currentRenderedRows.length) return;
  const tbody = document.getElementById('roster-table-body');
  if (!tbody) return;

  const areaBonusMult = 1 + (currentAreaBonus / 100);

  currentRenderedRows.forEach((row, idx) => {
    const tr = tbody.children[idx];
    if (!tr) return;

    row.sim = calcProduction(
      row.species, row.simLvl, row.nature, row.subskills,
      getVal(row.mon, 'Ingredient B'), getVal(row.mon, 'Ingredient C'),
      getInferedEvolutions(row.mon), parseInt(getVal(row.mon, 'Skill Seeds')) || 0,
      getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings()
    );
    row.dailyIngStr = row.sim.dailyIngredientStrength;
    row.dailySkillStr = row.sim.dailySkillStrength;
    row.dailyBerryStr = row.sim.dailyBerryStrength;
    row.totalStr = row.sim.totalStrength;
    row.simulatedSlotYields = row.sim.slotYields;
    row.skillYields = row.sim.skillYields;

    const aggIngs = {};
    if (row.ingredientCount > 0 && row.simulatedSlotYields) {
      row.simulatedSlotYields.forEach(sy => {
        if (!sy || sy.amount <= 0) return;
        if (!aggIngs[sy.name]) aggIngs[sy.name] = { amount: 0, strength: 0 };
        aggIngs[sy.name].amount += sy.amount;
      });
      Object.entries(aggIngs).forEach(([iName, iData]) => {
        const mealData = activeMealIngredients[iName];
        if (mealData) {
          const base = INGREDIENT_BASE_STRENGTH[iName] || 90;
          const boostedQty = Math.min(iData.amount, mealData.target);
          const excessQty = Math.max(0, iData.amount - mealData.target);
          aggIngs[iName].strength = ((boostedQty * base * mealData.multiplier) + (excessQty * base)) * areaBonusMult;
        } else {
          aggIngs[iName].strength = iData.amount * (INGREDIENT_BASE_STRENGTH[iName] || 90) * areaBonusMult;
        }
      });
    }

    let ingHTML = `<div style="display:flex; flex-direction:column; gap:4px;">`;
    if (Object.keys(aggIngs).length > 0) {
      Object.entries(aggIngs).forEach(([iName, iData]) => {
        const isMatched = !!activeMealIngredients[iName];
        const glowStyle = isMatched ? `box-shadow: 0 0 6px 2px rgba(16,185,129,0.4); background: #ecfdf5; border-color: #34d399;` : `background:#f8fafc; border:1px solid #e2e8f0;`;
        const valColor = isMatched ? `color:#059669;` : ``;
        ingHTML += `
          <div style="display:flex; align-items:center; gap:6px; font-size:0.85rem; padding:2px 6px; border-radius:6px; border:1px solid transparent; width:fit-content; ${glowStyle}">
            <img src="assets/ingredients/${slugify(iName)}.png" style="width:26px;height:26px;" />
            <strong style="width:32px; ${valColor}">${iData.amount.toFixed(1)}</strong>
            <span style="font-size:0.75rem; color:#d97706; font-weight:bold; margin-left:8px;">+${Math.floor(iData.strength).toLocaleString()}</span>
          </div>
        `;
      });
    } else {
      ingHTML += `<span style="color:#94a3b8; font-size:0.85rem;">---</span>`;
    }
    ingHTML += `</div>`;

    let skillYieldStr = '';
    if (row.skillYields && row.skillYields.length > 0) {
      skillYieldStr = row.skillYields.map(sy => {
        let color = '#64748b';
        if (sy.type === 'zone_multiplier' || sy.type === 'berry_zone' || sy.formatted.includes('Zone')) color = '#a855f7';
        else if (sy.formatted.includes(' Str') || sy.formatted.includes('(+')) color = '#0ea5e9';
        if (sy.formatted.includes('Ing')) color = '#10b981';
        if (sy.formatted.includes('Energy')) color = '#f59e0b';
        if (sy.formatted.includes('Shards')) color = '#8b5cf6';
        if (sy.formatted.includes('Pot')) color = '#ef4444';
        if (sy.formatted.includes('Crit Rate') || sy.formatted.includes('Tasty Chance')) color = '#ec4899';
        if (sy.formatted.includes('Berry Juice')) color = '#ea580c';
        const targetLabelHtml = sy.targetLabel ? `<div style="font-size:0.72rem; color:#64748b; font-weight:600; line-height:1.2;">${sy.targetLabel}</div>` : '';
        return `${targetLabelHtml}<div style="font-size:0.8rem; color:${color}; font-weight:bold;">${sy.formatted}</div>`;
      }).join('');
    } else {
      skillYieldStr = `<div style="font-size:0.8rem; color:#64748b; font-weight:bold;">Varies</div>`;
    }

    tr.children[2].innerHTML = ingHTML;

    const skillLvl = row.skillLevel || 1;
    tr.children[3].innerHTML = `
      <div style="display:flex; flex-direction:column; gap:2px; font-size:0.85rem;">
        <div style="font-size:0.7rem; color:#64748b; line-height:1.2; font-weight:bold; word-break:break-word;">${row.cleanSkillName} <span style="color:#0ea5e9;">(Lv. ${skillLvl})</span></div>
        <div style="display:flex; align-items:center; gap:4px;">
          <strong>${row.calcSkills > 0 ? row.calcSkills.toFixed(2) : '---'}</strong> procs
        </div>
        ${skillYieldStr}
      </div>
    `;

    const tStr = row.totalStr || 1;
    const hbAuraStr = (row.sim && row.sim.hasHB && getHBMode() === 'team') ? (row.sim.hbTeamAuraStrength || 0) : 0;
    const bPct = (row.sim.dailyBerryStrength / tStr) * 100 || 0;
    const iPct = (row.sim.dailyIngredientStrength / tStr) * 100 || 0;
    const sPct = (row.sim.dailySkillStrength / tStr) * 100 || 0;
    const hPct = (hbAuraStr / tStr) * 100 || 0;
    const gaugeHTML = `
      <div style="display:flex; width:100%; height:4px; border-radius:2px; overflow:hidden; background:#e2e8f0; margin-top:4px;" title="Berry: ${bPct.toFixed(1)}% | Ing: ${iPct.toFixed(1)}% | Skill: ${sPct.toFixed(1)}%${hPct > 0 ? ` | HB Aura: ${hPct.toFixed(1)}%` : ''}">
        <div style="width:${bPct}%; background:#16a34a;" title="Berry: ${bPct.toFixed(1)}%"></div>
        <div style="width:${iPct}%; background:#ea580c;" title="Ingredient: ${iPct.toFixed(1)}%"></div>
        <div style="width:${sPct}%; background:#0284c7;" title="Skill: ${sPct.toFixed(1)}%"></div>
        ${hPct > 0 ? `<div style="width:${hPct}%; background:#9333ea;" title="HB Team Aura: ${hPct.toFixed(1)}% (+${Math.round(hbAuraStr).toLocaleString()} Str)"></div>` : ''}
      </div>
    `;
    tr.children[4].innerHTML = `
      <div style="display:flex; flex-direction:column; align-items:flex-end; text-align:right; white-space:nowrap;">
        <strong style="color:#15803d; font-size:1.05rem; white-space:nowrap; line-height:1.2;">${Math.floor(row.totalStr).toLocaleString()}</strong>
        ${(hbAuraStr > 0) ? `
          <div class="hb-team-aura-badge-total" title="Helping Bonus speeds up all 4 teammates by 5% each (+22.1% net team output)">
            ${renderIcon('star', { size: 12, className: 'w-3 h-3 icon-purple' })} +${Math.round(hbAuraStr).toLocaleString()} Str (HB Aura)
          </div>
        ` : ''}
        ${gaugeHTML}
      </div>
    `;
  });
}
