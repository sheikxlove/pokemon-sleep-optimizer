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
  setActiveIslandTab,
  setCustomFavoriteBerry,
  getActiveFavoriteBerries,
  customFavoriteBerries,
  currentAreaBonus,
  setAreaBonus,
  saveIslandAreaBonus,
  getSavedIslandAreaBonus,
  getShowModifierBadges,
  setShowModifierBadges,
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
  getSoloEnergyMode,
  setSoloEnergyMode,
  subscribeGlobalBuffs,
  activeBenchmark,
  setBenchmark,
  getBenchmarkLevel,
  normalizeBenchmarkLevel,
  isCurrentBenchmark,
  getRecipeEffectivePower,
  getRecipeLevel,
  getBasePotCapacity,
  setBasePotCapacity
} from './state.js?v=310';
import { renderCandyBagTab, updateDraftStatusBanner } from './candyBag_ui.js?v=310';

import { slugify, getVal, getSpriteFromMonData, getCurrentRoster, SPRITE_CACHE_V } from './excelParser.js?v=310';
import { calcProduction, INGREDIENT_BASE_STRENGTH, isMonMinted, resolveEffectiveNature, MINT_ICON_PATH } from "./calculator.js?v=310";
import { POKEMON_BASE_STATS, getPokemonStats, MAIN_SKILLS_DB, MEW_VERSATILE_SKILLS, getGoodNightRibbonBonus, getMonSleepHours, getMaxPriorEvolutions, getMainSkillIconPath } from "./pokemonData.js?v=310";
import { renderIcon } from './icons.js?v=310';
import { renderTeamAnalysisTab } from './teamAnalysis_ui.js?v=310';
import { renderTeamOptimizerTab } from './teamOptimizer_ui.js?v=310';
import { renderComparisonTab } from './comparison_ui.js?v=310';
import { renderPokedexTab } from './pokedex_ui.js?v=310';
import { renderEvaluatorTab } from './evaluator_ui.js?v=310';
import { renderInvestmentSeedTab } from './investmentSeed_ui.js?v=310';
import { renderMealRecipePlannerTab } from './mealPlanner_ui.js?v=310';
import { getEffectiveEventConfigForTab, resolveEffectiveBerriesAndExpert, isEventActive } from './eventPlanner.js?v=310';
import {
  ALL_BERRIES_LIST,
  SKILL_FILTER_CATEGORIES,
  SUBSKILL_FILTER_TIERS,
  SUBSKILL_FILTER_ABBREVS,
  isSkillMatch,
  parseMonSubskillNames,
  parseMonTags,
  matchesMultiFactorFilters
} from './rosterFilters.js?v=310';
export {
  SKILL_FILTER_CATEGORIES,
  SUBSKILL_FILTER_TIERS,
  SUBSKILL_FILTER_ABBREVS,
  isSkillMatch,
  parseMonSubskillNames,
  parseMonTags,
  matchesMultiFactorFilters
};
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
  else if (activeTabId === 'infographics-tab' && typeof window.renderChartsView === 'function') window.renderChartsView();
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

          <!-- 6. Solo Energy Mode Pill Switch (ON = 2.22x Peak, OFF = Normal 24h Energy Curve) -->
          <button type="button" class="pill-switch pill-solo-energy active"${isDashboard ? ' id="pill-solo-energy"' : ''} title="Max Energy ON: 2.22x peak speed. OFF: Normal 24h energy decay curve with 3 meals and self-healing.">
            <span class="pill-track">
              <span class="pill-check-icon">ON</span>
              <span class="pill-thumb"></span>
            </span>
            <span class="pill-label">
              <img src="assets/icons/Sleep_Energy_Icon_S.png" style="width:20px;height:20px;object-fit:contain;" alt="Energy" onerror="this.style.display='none'"/>
              Max Energy
            </span>
          </button>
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
  btn.classList.toggle('active-amber', !!isOn);
  btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
  btn.innerHTML = `<img src="assets/main_skill_seed.png" class="mob-pill-icon" alt="Max Skill Seeds" style="${isOn ? '' : 'opacity:0.6;'}" /><span>MAX</span>`;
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
  if (typeof window !== 'undefined') window.updateMealTriggerCard = updateMealTriggerCard;
  updateMealTriggerCard();
  const isCamp = getIsGoodCampActive();
  document.querySelectorAll('.pill-good-camp').forEach(btn => {
    btn.classList.toggle('active', isCamp);
    btn.classList.toggle('active-green', isCamp);
    btn.setAttribute('aria-pressed', isCamp ? 'true' : 'false');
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
    pill.classList.toggle('active', mode === 'team' && parseInt(pill.dataset.stacks) === stacks);
  });
  document.querySelectorAll('.mob-hb-stepper, .hb-stepper-compact').forEach(stepper => {
    stepper.classList.toggle('hb-stepper-muted', mode !== 'team');
  });

  ['mob-hb-status', 'desk-hb-status'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = mode === 'team' ? 'ON' : 'OFF';
  });
  ['mob-hb-count-val', 'desk-hb-count-val'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = `+${stacks}`;
  });

  document.querySelectorAll('.pill-level-deltas').forEach(el => {
    el.classList.toggle('active', !!showLevelDeltas);
  });

  const soloEnergyIsMax = getSoloEnergyMode() !== 'decay';
  document.querySelectorAll('.pill-solo-energy').forEach(btn => {
    btn.classList.toggle('active', soloEnergyIsMax);
    btn.classList.toggle('active-emerald', soloEnergyIsMax);
    btn.setAttribute('aria-pressed', soloEnergyIsMax ? 'true' : 'false');
    const mobLbl = btn.querySelector('.mob-energy-label');
    if (mobLbl) {
      mobLbl.textContent = soloEnergyIsMax ? '2.22x' : 'Curve';
    }
  });

  const showMods = getShowModifierBadges();
  if (typeof document !== 'undefined' && document.body) {
    document.body.classList.toggle('hide-modifier-badges', !showMods);
  }
  document.querySelectorAll('.pill-show-modifiers').forEach(el => {
    el.classList.toggle('active', showMods);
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
        if (stacks > 0 && getHBMode() !== 'team') {
          setHBMode('team');
        }
        setTeammateHBStacks(stacks);
        syncAllCompactControls();
        refreshActiveTab();
        return;
      }

      // Mobile & Desktop Combined HB Stepper minus/plus
      const mobMinus = e.target.closest('#mob-hb-minus, #desk-hb-minus');
      if (mobMinus) {
        e.preventDefault();
        const cur = getTeammateHBStacks();
        setTeammateHBStacks(Math.max(0, cur - 1));
        syncAllCompactControls();
        refreshActiveTab();
        return;
      }
      const mobPlus = e.target.closest('#mob-hb-plus, #desk-hb-plus');
      if (mobPlus) {
        e.preventDefault();
        if (getHBMode() !== 'team') {
          setHBMode('team');
        }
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

      // 5b. Solo Energy Mode pill (Desktop & Mobile unified delegation)
      const soloEnergyBtn = e.target.closest('.pill-solo-energy, #pill-solo-energy, #mob-toggle-solo-energy');
      if (soloEnergyBtn) {
        e.preventDefault();
        const nextMode = getSoloEnergyMode() === 'decay' ? 'max' : 'decay';
        setSoloEnergyMode(nextMode);
        syncAllCompactControls();
        refreshActiveTab();
        return;
      }

      // 5c. Inline Modifiers Visibility Toggle (Desktop & Mobile unified delegation)
      const modBtn = e.target.closest('.pill-show-modifiers');
      if (modBtn) {
        e.preventDefault();
        const nextVal = !getShowModifierBadges();
        setShowModifierBadges(nextVal);
        document.querySelectorAll('.pill-show-modifiers').forEach(el => el.classList.toggle('active', nextVal));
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
  initCustomTabOrder();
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

function buildIslandBerryPillsHtml(favBerries, expertSettings) {
  const isExpert = !!(expertSettings && (expertSettings.useExpertSlots || expertSettings.isExpertMode));
  const bType = (expertSettings && (expertSettings.expertWeeklyBonus || expertSettings.bonus)) || expertWeeklyBonus;
  const isBerryBonus = isExpert && bType === 'berry';
  let html = '';
  (favBerries || []).forEach(b => {
    let roleClass = '';
    let roleText = b;
    if (isExpert) {
      if (expertSettings.expertMainBerry === b || expertSettings.mainBerry === b) {
        roleClass = 'main-fav';
        roleText = isBerryBonus ? `${b} (Main 2.4x)` : `${b} (Main 2.0x)`;
      } else if (expertSettings.expertSubBerries && expertSettings.expertSubBerries.includes(b)) {
        roleClass = 'sub-fav';
        roleText = isBerryBonus ? `${b} (2.4x)` : b;
      }
    }
    html += `
      <span class="island-berry-pill-clean icon-only ${roleClass}" title="${roleText} Berry">
        <img src="assets/items/${slugify(b)}berry.png" class="island-berry-icon-mini" alt="${b}">
      </span>
    `;
  });

  if (isExpert && bType && bType !== 'none') {
    const badgeMap = {
      berry: { icon: 'assets/icons/Berry Icon.webp', cls: 'spec-berry', text: '2.4x', title: 'Expert Berry Bonus (2.4x)' },
      ingredient: { icon: 'assets/icons/Ingredient Icon.webp', cls: 'spec-ing', text: '+1/+2', title: 'Expert Ingredient Bonus (+1/+2)' },
      skill: { icon: 'assets/icons/Skill Icon.webp', cls: 'spec-skill', text: '1.25x', title: 'Expert Skill Bonus (1.25x)' }
    };
    const meta = badgeMap[bType];
    html += meta ? `
      <span class="island-bonus-pill-clean active" style="display:inline-flex;align-items:center;gap:4px;" title="${meta.title}">
        <img src="${meta.icon}" class="spec-badge-icon ${meta.cls} spec-size-xs" alt="" />
        <span>${meta.text}</span>
      </span>
    ` : `<span class="island-bonus-pill-clean active" title="Active Weekly Bonus">${bType}</span>`;
  }
  return html;
}

export function updateIslandTriggerCard() {
  const dashCtx = getDashboardEffectiveContext();
  const baseFavBerries = getActiveFavoriteBerries();
  const baseExpert = getExpertSettings();
  const islandNameStr = `${currentIsland}${currentAreaBonus ? ` (+${currentAreaBonus}%)` : ''}`;
  const artUrl = ISLAND_ART_MAP[currentIsland] || "assets/Islands/Greengrass_Isle.png";

  const dashBerriesHTML = buildIslandBerryPillsHtml(dashCtx.favBerries, dashCtx.expertSettings);
  const baseBerriesHTML = buildIslandBerryPillsHtml(baseFavBerries, baseExpert);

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
    // Apply Dashboard event berry overrides ONLY on Dashboard cards; keep Comparison/Evaluator using their own tab event context
    const tabPanel = el.closest('.tab-content');
    const tabId = tabPanel ? tabPanel.id : 'dashboard-tab';
    if (tabId === 'dashboard-tab') {
      el.innerHTML = dashBerriesHTML;
    } else if (tabId === 'comparison-tab' || tabId === 'evaluator-tab') {
      const tabKey = tabId === 'comparison-tab' ? 'comparison' : 'evaluator';
      const tabEv = getEffectiveEventConfigForTab(tabKey);
      const tabRes = resolveEffectiveBerriesAndExpert(baseFavBerries, baseExpert, tabEv);
      el.innerHTML = buildIslandBerryPillsHtml(tabRes.favBerries, tabRes.expertSettings);
    } else {
      el.innerHTML = baseBerriesHTML;
    }
  });

  if (typeof window !== 'undefined') {
    window.updateIslandTriggerCard = updateIslandTriggerCard;
    if (typeof window.updateTeamIslandTriggerCard === 'function') {
      window.updateTeamIslandTriggerCard();
    }
  }

  syncMobileHeaderIslandPill();
}
export function syncMobileHeaderIslandPill() {
  const mobArt = document.getElementById('mobile-header-island-art');
  const mobLabel = document.getElementById('mobile-header-island-label');
  const mobBtn = document.getElementById('mobile-header-island-btn');
  if (!mobArt && !mobLabel) return;

  const activeTabId = getActiveTabPanelId();
  let dispIsland = currentIsland;
  let dispBonus = currentAreaBonus || 0;
  if (activeTabId === 'team-analysis-tab' && typeof window !== 'undefined' && typeof window.getActiveTeamIslandContext === 'function') {
    const teamCtx = window.getActiveTeamIslandContext();
    if (teamCtx && teamCtx.island) {
      dispIsland = teamCtx.island;
      dispBonus = teamCtx.areaBonus || 0;
    }
  }

  const artUrl = ISLAND_ART_MAP[dispIsland] || "assets/Islands/Greengrass_Isle.png";
  if (mobArt) {
    mobArt.src = artUrl;
    mobArt.alt = dispIsland;
  }
  if (mobLabel) {
    const shortName = ISLAND_SHORT_NAMES[dispIsland] || dispIsland;
    mobLabel.textContent = `${shortName} +${dispBonus}%`;
  }
  if (mobBtn) {
    mobBtn.title = activeTabId === 'team-analysis-tab'
      ? `Team Island: ${dispIsland} (+${dispBonus}%)`
      : `Global Island: ${dispIsland} (+${dispBonus}%)`;
  }
}
if (typeof window !== 'undefined') {
  window.updateIslandTriggerCard = updateIslandTriggerCard;
  window.syncMobileHeaderIslandPill = syncMobileHeaderIslandPill;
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
  infographics: 'infographics-tab',
  'infographics-tab': 'infographics-tab',
  charts: 'infographics-tab',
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
  setActiveIslandTab(normalized);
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
  "Cyan Expert": "assets/Islands/Cyan Beach Expert.png"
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
            <input type="number" id="${inputId}" class="island-bonus-input" min="0" max="95" value="${savedBonus}">
            <span class="island-bonus-pct">%</span>
          </div>
        </div>
      </div>
    `;

    if (!isActive) {
      card.addEventListener('click', () => {
        setActiveIslandTab(islandModalContext);
        if (isTeamModal && typeof window !== 'undefined' && typeof window.setTeamAnalysisIsland === 'function') {
          setCurrentIsland(island);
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
        const val = Math.max(0, Math.min(95, parseInt(e.target.value) || 0));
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
    const bonusMeta = {
      berry: { icon: 'assets/icons/Berry Icon.webp', cls: 'spec-berry', label: 'Berry (2.4x)' },
      ingredient: { icon: 'assets/icons/Ingredient Icon.webp', cls: 'spec-ing', label: 'Ingredient (+1/+2)' },
      skill: { icon: 'assets/icons/Skill Icon.webp', cls: 'spec-skill', label: 'Skill (1.25x)' }
    };
    ['berry', 'ingredient', 'skill'].forEach(bonus => {
      const btn = document.getElementById(`btn-bonus-${bonus}`);
      if (btn) {
        const m = bonusMeta[bonus];
        btn.classList.toggle('active', expertWeeklyBonus === bonus);
        btn.innerHTML = `<img src="${m.icon}" class="spec-badge-icon ${m.cls} spec-size-sm" alt="" /><span>${m.label}</span>`;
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

/**
 * Returns an ordered snapshot of active planned meal slots (1..3) with dish art filenames.
 */
export function getPlannedMealsSummary() {
  const list = [];
  [1, 2, 3].forEach(slot => {
    const r = activeMealSlots[slot];
    if (r && r.name) {
      list.push({
        slot,
        name: r.name,
        image: r.image || (recipeSlugify(r.name) + '.png'),
        category: r.category || ''
      });
    }
  });
  return list;
}

/**
 * Restores planned meal slots from a saved Team Session snapshot and refreshes meal state.
 */
export function applyPlannedMealsSummary(plannedList) {
  ensureRecipesDataMap();
  activeMealSlots[1] = null;
  activeMealSlots[2] = null;
  activeMealSlots[3] = null;
  if (Array.isArray(plannedList)) {
    plannedList.forEach(item => {
      if (!item || !item.name) return;
      const sId = Number(item.slot);
      if (sId >= 1 && sId <= 3 && window.RECIPES_DATA_MAP && window.RECIPES_DATA_MAP[item.name]) {
        activeMealSlots[sId] = window.RECIPES_DATA_MAP[item.name];
      }
    });
  }
  savePlannedMealsToStorage();
  computeActiveMealIngredients();
  updateMealTriggerCard();
  updateModalMealSummary();
  if (isMealGridBuilt) updateMealRecipeVisibility();
  if (typeof updateRosterMealSynergy === 'function') updateRosterMealSynergy();
  else renderApp();
}
if (typeof window !== 'undefined') {
  window.getPlannedMealsSummary = getPlannedMealsSummary;
  window.applyPlannedMealsSummary = applyPlannedMealsSummary;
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
      e.currentTarget.classList.add('active');
      mealModalActiveCat = e.currentTarget.dataset.cat;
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
    window.updateMealTriggerCard = updateMealTriggerCard;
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

export function updateMealTriggerCard() {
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
        const recLvl = getRecipeLevel(m.name);
        p.className = `meal-slot-icon-box preview-slot-${i} filled`;
        p.title = `${prefix}: ${m.name} (Lv.${recLvl} — Click to change)`;
        p.innerHTML = `
          <div class="meal-slot-time-badge slot-${i}" title="${prefix}">
            ${timeSvg}
          </div>
          <div class="meal-slot-dish-frame filled-frame recipe-dish-wrap">
            <img src="assets/dishes/${dishImg}" class="meal-slot-dish-art" alt="${dishName}" onerror="this.onerror=null; this.src='assets/recipes/${recipeSlugify(m.name)}.png'">
            <span class="recipe-lvl-sub">${recLvl}</span>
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

  // Sync front-screen Meal Plan multi-slot icon pill (shows all 1-3 distinct selected dishes + 1-tap clear)
  const quickMealBtn = document.getElementById('btn-quick-meal');
  const quickMealClear = document.getElementById('mob-quick-meal-clear');
  if (quickMealBtn) {
    const activeDishes = [1, 2, 3].map(s => activeMealSlots[s]).filter(Boolean);
    if (activeDishes.length > 0) {
      quickMealBtn.classList.add('has-meal', 'active', 'active-blue');
      quickMealBtn.title = `Planned Meals (${activeDishes.length}/3): ${activeDishes.map(d => d.name).join(', ')}`;
      const iconsHtml = [1, 2, 3].map(s => {
        const m = activeMealSlots[s];
        if (!m) return `<span class="mob-meal-mini-empty" title="Empty slot">+</span>`;
        const dishFile = resolveDishImageFile(m);
        const dishAlt = escapeHtml(m.name);
        return `<img src="assets/dishes/${dishFile}" class="mob-meal-mini-img" alt="${dishAlt}" title="${dishAlt}" onerror="this.onerror=null; this.src='assets/recipes/${recipeSlugify(m.name)}.png'" />`;
      }).join('');
      quickMealBtn.innerHTML = `<span class="mob-meal-slots-strip">${iconsHtml}</span>`;
      if (quickMealClear) quickMealClear.style.display = 'inline-flex';
    } else {
      quickMealBtn.classList.remove('has-meal', 'active', 'active-blue');
      quickMealBtn.title = 'Select Planned Meals';
      quickMealBtn.innerHTML = `${potSvg}<span>Meals</span>`;
      if (quickMealClear) quickMealClear.style.display = 'none';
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
      const effPower = Number(getRecipeEffectivePower(recipe)) || Number(recipe.basePower) || 0;
      let multiplier = (totalIngStr > 0 && effPower > 0) ? (effPower / totalIngStr) : 1;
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
  buildMealRecipeGrid();
  updateMealRecipeVisibility();
}

export function closeMealModal() {
  const modal = document.getElementById('meal-picker-modal');
  if (modal) modal.style.display = 'none';
  savePlannedMealsToStorage();
  computeActiveMealIngredients();
  updateMealTriggerCard();
  updateModalMealSummary();
  if (typeof updateRosterMealSynergy === 'function') updateRosterMealSynergy();
  else renderApp();
  refreshActiveTab();
}

function buildMealRecipeGrid() {
  const grid = document.getElementById('meal-recipe-grid');
  if (!grid || !window.RECIPES_DATA) return;
  grid.innerHTML = '';

  const sortedRecipes = [...window.RECIPES_DATA].sort((a, b) => {
    if (mealModalSortMode === 'strength') {
      const pA = Number(getRecipeEffectivePower(a) || a.basePower || 0);
      const pB = Number(getRecipeEffectivePower(b) || b.basePower || 0);
      if (pB !== pA) return pB - pA;
      return (Number(b.potSize) || 0) - (Number(a.potSize) || 0);
    } else {
      const potA = Number(a.potSize || 0);
      const potB = Number(b.potSize || 0);
      if (potB !== potA) return potB - potA;
      return Number(getRecipeEffectivePower(b) || 0) - Number(getRecipeEffectivePower(a) || 0);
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
            <span class="recipe-power"><span class="recipe-pot-badge"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-chip-icon" alt=""/> ${r.potSize || 0}</span> &bull; <img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-chip-icon" alt=""/> ${Number(getRecipeEffectivePower(r)).toLocaleString()} <span class="recipe-power-sub">(Lv. ${getRecipeLevel(r.name)})</span></span>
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
    const catMatch = mealModalActiveCat === 'ALL' || card.dataset.category === mealModalActiveCat;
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

// (Legacy renderIslandBerrySlots removed in v149 — replaced by Island Selector modal)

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

  // Infographics
  'infographics': 'infographics-tab',
  'infographics-tab': 'infographics-tab',
  'charts': 'infographics-tab',
  'charts-tab': 'infographics-tab',
  'tab-infographics': 'infographics-tab',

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

export function showAppToast(message, type = 'info') {
  if (typeof document === 'undefined') return;
  let toast = document.getElementById('app-global-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'app-global-toast';
    toast.className = 'app-global-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = String(message || '');
  toast.className = `app-global-toast ${type} visible`;
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => {
    toast.classList.remove('visible');
  }, 3200);
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  window.showAppToast = showAppToast;
  if (!window._globalModalEscBound) {
    window._globalModalEscBound = true;
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const overlays = Array.from(document.querySelectorAll('.modal-overlay')).filter(m => {
        const s = window.getComputedStyle(m);
        return s.display !== 'none' && !m.classList.contains('hidden');
      });
      const top = overlays[overlays.length - 1];
      if (!top) return;
      if (top.id === 'global-event-modal') return; // Handled by eventPlanner_ui.js
      if (top.id === 'mobile-more-modal' && typeof window.closeMobileMoreSheet === 'function') {
        window.closeMobileMoreSheet();
      } else if (top.id === 'island-picker-modal') {
        closeIslandModal();
      } else if (top.id === 'meal-picker-modal' && typeof window.closeMealModal === 'function') {
        window.closeMealModal();
      } else {
        const closeBtn = top.querySelector('.modal-close-btn, .meal-modal-close, [id*="close"]');
        if (closeBtn) closeBtn.click();
        else top.style.display = 'none';
      }
    });
  }
}

export function switchTab(targetId) {
  const resolvedId = (targetId && TAB_MAP[targetId]) ? TAB_MAP[targetId] : (targetId || 'dashboard-tab');
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('po_active_tab', resolvedId);
    }
  } catch (e) {}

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

  // 2. Sync Mobile Bottom Navigation Bar & More Drawer Active State (top 4 tabs pinned to bottom bar)
  const primaryMobTabs = getCustomTabOrder().slice(0, 4);
  document.querySelectorAll('#mobile-bottom-nav .mob-nav-btn').forEach(b => b.classList.remove('active'));
  if (primaryMobTabs.includes(resolvedId)) {
    const mobBtn = document.querySelector(`#mobile-bottom-nav .mob-nav-btn[data-target="${resolvedId}"]`);
    if (mobBtn) mobBtn.classList.add('active');
  } else {
    const moreBtn = document.getElementById('mob-nav-more-btn');
    if (moreBtn) moreBtn.classList.add('active');
  }
  document.querySelectorAll('#mobile-more-modal .mobile-more-item[data-tab]').forEach(item => {
    item.classList.toggle('active', item.dataset.tab === resolvedId);
  });

  // 2b. Activate this tab's independent Island profile & sync Mobile Event Planner context
  setActiveIslandTab(resolvedId);
  updateIslandTriggerCard();
  if (typeof window !== 'undefined' && typeof window.setActiveEventTabContext === 'function') {
    window.setActiveEventTabContext(resolvedId);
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

  // Sync context-aware Mobile Header Island Pill after active-tab class updates
  syncMobileHeaderIslandPill();

  // 5. Scroll to top consistently across Desktop & Mobile
  window.scrollTo({ top: 0, behavior: 'instant' });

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
    } else if (resolvedId === 'infographics-tab' && typeof window.renderChartsView === 'function') {
      window.renderChartsView();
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
  window.applyGlobalBenchmark = applyGlobalBenchmark;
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
    const dirBtn = document.getElementById('sort-dir-btn');
    const wasIng = (col === 'ingredientCount' && sortColumn === 'ingredientCount');
    if (col === 'ingredientCount') {
      setSortColumn('ingredientCount');
      if (!wasIng) setSortDirection('desc');
    } else if (sortColumn === col) {
      setSortDirection(sortDirection === 'desc' ? 'asc' : 'desc');
    } else {
      setSortColumn(col);
      setSortDirection(col === 'dex' || col === 'species' ? 'asc' : 'desc');
    }
    document.querySelectorAll('#sort-pills-group [data-sort]').forEach(p => {
      p.classList.toggle('active', p.dataset.sort === sortColumn);
    });
    if (dirBtn) dirBtn.textContent = sortDirection === 'desc' ? 'Desc' : 'Asc';
    document.querySelectorAll('#mobile-quick-sort-strip .mob-sort-pill[data-col], #mobile-sort-pills .mob-sort-pill[data-col]').forEach(p => {
      const isAct = p.dataset.col === sortColumn;
      p.classList.toggle('active', isAct);
      if (!p.dataset.baseLabel) p.dataset.baseLabel = p.textContent.replace(/\s*[↑↓]$/, '').trim();
      if (p.dataset.col !== 'ingredientCount') {
        p.textContent = isAct ? `${p.dataset.baseLabel} ${sortDirection === 'asc' ? '↑' : '↓'}` : p.dataset.baseLabel;
      }
    });
    if (col === 'ingredientCount') {
      renderMobileSortIngPopover(wasIng ? !mobSortIngPopoverOpen : true);
    } else {
      closeDashSortIngPopover();
    }
    updateIngSortPillIcon();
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

  window.openTabOrderModal = openTabOrderModal;
  window.closeTabOrderModal = closeTabOrderModal;
  window.moveCustomTab = moveCustomTab;
  window.resetCustomTabOrder = resetCustomTabOrder;

  window.renderApp = renderApp;
  window.setupTableSortListeners = setupTableSortListeners;
}

export function handleFilterChange() { renderApp(); }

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
  const trackCont = document.getElementById('infographic-container');
  if (trackCont && trackCont.style.display !== 'none') {
    renderTrackMap(data);
  }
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

  const strIco = `<img src="assets/icons/Sleep_Strength_Icon_S.png" class="vd-skill-prod-icon" alt="Str" />`;
  const enIco = `<img src="assets/icons/Sleep_Energy_Icon_S.png" class="vd-skill-prod-icon" alt="Energy" />`;
  const ingIco = `<img src="assets/icons/Sleep_Ingredient_Icon_S.png" class="vd-skill-prod-icon" alt="Ing" />`;
  const tastyIco = `<img src="assets/icons/Sleep_Tasty_Icon_S.png" class="vd-skill-prod-icon" alt="Crit" />`;
  const zoneIco = `<img src="assets/icons/120px-Sleep_Skill_Berry_Zone.png" class="vd-skill-prod-icon" alt="Zone" />`;
  const genBerryIco = `<img src="assets/icons/Sleep_Berry_Icon_S.png" class="vd-skill-berry-icon" alt="Team Berries" />`;

  if ((skillLower.includes('psystrike') || zoneComp) && zoneComp) {
    const zoneStrNum = Number(zoneComp.zoneBonusStr) || 0;
    const directNum = (strComp && Number.isFinite(Number(strComp.rawStr)))
      ? Number(strComp.rawStr)
      : Math.max(0, (row.dailySkillStr || 0) - zoneStrNum);
    const directStr = Math.round(directNum).toLocaleString();
    const zoneStr = Math.round(zoneStrNum).toLocaleString();
    const zonePct = Number(zoneComp.bAvg || 0).toFixed(1);
    mainChips = `<span class="inline-flex items-center gap-1 font-bold text-blue-700">${strIco}+${directStr}</span>${deltaSkillOutputHtml}<span class="text-gray-300">&middot;</span><span class="inline-flex items-center gap-1 font-bold text-purple-700">${zoneIco}+${zoneStr} Berry Zone (${zonePct}%)</span>`;
  } else if (skillLower.includes('bad dreams')) {
    const energyComp = yields.find(y => y.type === 'energy');
    const directNum = (strComp && Number.isFinite(Number(strComp.rawStr))) ? Number(strComp.rawStr) : (row.dailySkillStr || 0);
    const directStr = Math.floor(directNum).toLocaleString();
    const drainEn = Math.abs(Number(energyComp?.dailyYield) || 0).toFixed(1);
    mainChips = `<span class="inline-flex items-center gap-1 font-bold text-blue-700">${strIco}+${directStr}</span>${deltaSkillOutputHtml}<span class="text-gray-300">&middot;</span><span class="inline-flex items-center gap-1 font-bold text-red-700">${enIco}-${drainEn} Energy (Drain Non-Dark)</span>`;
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
      ? `<span class="text-gray-300">&middot;</span><span class="inline-flex items-center gap-1 font-bold text-pink-700">${genBerryIco}+${Number(teamBerryComp.dailyYield).toFixed(1)} Team Berries</span>`
      : '';
    mainChips = `<span class="inline-flex items-center gap-1 font-bold text-green-700">${enIco}+${teamEn} Team Energy</span>${deltaSkillOutputHtml}<span class="text-gray-300">&middot;</span><span class="inline-flex items-center gap-1 font-bold text-pink-700"><img src="assets/berries/${berryName}.png" class="vd-skill-berry-icon" alt="${berryName}" onerror="this.src='assets/items/${berryName}berry.png'"/>+${berryCount} <span class="vd-str-paren">(${strIco}+${berryStr})</span></span>${teamPart}`;
  } else if (skillLower.includes('bulk up') || skillLower.includes('cooking assist')) {
    const ingComp = yields.find(y => y.type === 'ingredients');
    const tastyComp = yields.find(y => y.isTasty || y.type === 'tasty_chance' || (y.formatted && (y.formatted.includes('Crit Rate') || y.formatted.includes('Tasty Chance'))));
    const ingCount = Number(ingComp?.dailyYield || 0).toFixed(1);
    const ingStrNum = (ingComp && Number.isFinite(Number(ingComp.rawStr))) ? Number(ingComp.rawStr) : (row.dailySkillStr || 0);
    const ingStr = Math.floor(ingStrNum).toLocaleString();
    const critPct = Number(tastyComp?.dailyYield || 0).toFixed(1);
    mainChips = `<span class="inline-flex items-center gap-1 font-bold text-amber-700">${ingIco}+${ingCount} Ing <span class="vd-str-paren">(${strIco}+${ingStr})</span></span>${deltaSkillOutputHtml}<span class="text-gray-300">&middot;</span><span class="inline-flex items-center gap-1 font-bold text-purple-700">${tastyIco}+${critPct}% Crit Rate</span>`;
  } else {
    mainChips = fallbackYieldsHtml;
  }

  return `${mainChips}`;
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
    const potCap = typeof getBasePotCapacity === 'function' ? getBasePotCapacity() : 87;
    const islandLabel = `${currentIsland || 'Greengrass Isle'} (+${currentAreaBonus || 0}%)`;
    const potBtnsHtml = [21, 57, 69, 87].map(sz =>
      `<button type="button" class="ftu-pot-btn ${potCap === sz ? 'active' : ''}" onclick="window.setWelcomeBasePot(${sz})">${sz}</button>`
    ).join('');
    if (typeof window !== 'undefined') {
      window.setWelcomeBasePot = (sz) => {
        setBasePotCapacity(sz);
        renderApp();
      };
    }
    const welcomeHtml = `
      <div class="ftu-welcome-card">
        <div class="ftu-welcome-hdr">
          <img src="assets/pokemon/025.png" class="ftu-welcome-sprite" alt="Pikachu" />
          <div class="ftu-welcome-copy">
            <h3 class="ftu-welcome-title">Welcome to Petal &amp; Orb</h3>
            <p class="ftu-welcome-sub">Your Box is empty and ready. Add your Pok&eacute;mon or import a backup to start simulating teams, recipes, and investments.</p>
          </div>
        </div>
        <div class="ftu-actions-grid">
          <button type="button" class="ftu-action-tile primary" onclick="document.getElementById('add-mon-btn')?.click()">
            <span class="ftu-tile-ico">${renderIcon('plus', { size: 18 })}</span>
            <span class="ftu-tile-txt">
              <strong>Add Your First Pok&eacute;mon</strong>
              <span>Enter a helper's species, nature, subskills &amp; ingredients</span>
            </span>
          </button>
          <button type="button" class="ftu-action-tile" onclick="window.openSyncModal && window.openSyncModal()">
            <span class="ftu-tile-ico">${renderIcon('repeat', { size: 18 })}</span>
            <span class="ftu-tile-txt">
              <strong>Import / Transfer Backup</strong>
              <span>Restore a .json backup or paste a transfer code</span>
            </span>
          </button>
          <button type="button" class="ftu-action-tile" onclick="document.getElementById('excel-upload')?.click()">
            <span class="ftu-tile-ico">${renderIcon('upload', { size: 18 })}</span>
            <span class="ftu-tile-txt">
              <strong>Upload Excel / CSV Roster</strong>
              <span>Bulk-import your existing spreadsheet</span>
            </span>
          </button>
          <button type="button" class="ftu-action-tile" onclick="document.querySelector('.tab-btn[data-target=\\'evaluator-tab\\']')?.click()">
            <span class="ftu-tile-ico">${renderIcon('sparkles', { size: 18 })}</span>
            <span class="ftu-tile-txt">
              <strong>Try Pok&eacute;mon Evaluator</strong>
              <span>Rate any single catch without adding a full box</span>
            </span>
          </button>
        </div>
        <div class="ftu-quick-setup-bar">
          <div class="ftu-setup-item">
            <span class="ftu-setup-lbl"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-dock-icon" alt="" /> Base Pot:</span>
            <div class="ftu-pot-group">${potBtnsHtml}</div>
          </div>
          <div class="ftu-setup-links">
            <button type="button" class="secondary-btn ftu-mini-btn" onclick="window.openIslandModal && window.openIslandModal('dashboard-tab')">
              Island: ${islandLabel}
            </button>
            <button type="button" class="secondary-btn ftu-mini-btn" onclick="document.querySelector('.tab-btn[data-target=\\'pokedex-tab\\']')?.click()">
              Browse Pok&eacute;dex (255)
            </button>
          </div>
        </div>
      </div>
    `;
    tbody.innerHTML = `<tr><td colspan="5" style="padding:14px; border:none;">${welcomeHtml}</td></tr>`;
    if (mobileCardsContainer) {
      mobileCardsContainer.innerHTML = welcomeHtml;
    }
    return;
  }

  loadDashboardFilters(false);
  renderActiveFilterBadges();
  let baseFiltered = data;
  if (activeHighlights.size > 0) baseFiltered = data.filter(mon => activeHighlights.has(getVal(mon, 'Ingredient A')) || activeHighlights.has(getVal(mon, 'Ingredient B')) || activeHighlights.has(getVal(mon, 'Ingredient C')));

  // Apply Mobile Quick Specialty Pill Filter
  const activeRole = (typeof window !== 'undefined' && window.appState && window.appState.activeRoleFilter)
    ? window.appState.activeRoleFilter
    : mobileQuickSpecialty;
  if (activeRole && activeRole !== 'ALL' && activeRole.toLowerCase() !== 'all') {
    const matchTarget = activeRole === 'AllSpec' ? 'All' : activeRole;
    baseFiltered = baseFiltered.filter(mon => {
      const stats = getPokemonStats(getVal(mon, 'Pokemon') || '');
      const spec = stats?.specialty || getVal(mon, 'Specialty') || '';
      return spec === matchTarget;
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
    baseFiltered = baseFiltered.filter(mon => matchesMultiFactorFilters(mon, activeFilters));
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
    const monMainSkill = getVal(mon, 'Main Skill') || mon.mainSkill || mon.customSkill || null;
    const monIngA = getVal(mon, 'Ingredient A') || null;
    const monSleepHours = getMonSleepHours(mon);
    const monMinted = isMonMinted(mon);
    const effNature = resolveEffectiveNature(nature, monMinted);
    if (stats) {
      sim = calcProduction(
        species,
        simLvl,
        effNature,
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
        dashCtx.eventCfg,
        monMainSkill,
        monIngA,
        monSleepHours
      );

      const isBenchmarkOrSeedActive = !isBenchCurrent || maxSeedsActive;
      if (showLevelDeltas && isBenchmarkOrSeedActive) {
        if (simLvl === lvl && !maxSeedsActive) {
          baseSim = sim;
        } else {
          baseSim = calcProduction(
            species,
            lvl,
            effNature,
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
            dashCtx.eventCfg,
            monMainSkill,
            monIngA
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
      const basePotTargetMult = Number(baseSim.effectiveTargetPotMult) || 1.0;
      Object.entries(baseAggIngs).forEach(([iName, iData]) => {
        const mealData = activeMealIngredients[iName];
        if (mealData) {
          const base = INGREDIENT_BASE_STRENGTH[iName] || 90;
          const effTarget = mealData.target * basePotTargetMult;
          const boostedQty = Math.min(iData.amount, effTarget);
          const excessQty = Math.max(0, iData.amount - effTarget);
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
    const baseTotalStr = baseSim
      ? (baseSim.totalStrength != null ? baseSim.totalStrength : (baseBerryStr + baseIngStr + baseSkillStr))
      : (sim ? (sim.totalStrength != null ? sim.totalStrength : (sim.dailyBerryStrength + sim.dailyIngredientStrength + sim.dailySkillStrength)) : 0);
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
      ribbonTier: sim ? (sim.ribbonTier || 0) : 0,
      ribbonHours: sim ? (sim.ribbonHours || 0) : 0,
      ribbonCarryBonus: sim ? (sim.ribbonCarryBonus || 0) : 0,
      ribbonFreqReduction: sim ? (sim.ribbonFreqReduction || 0) : 0,
      ribbonAssetUrl: sim ? (sim.ribbonAssetUrl || null) : null,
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

  const activeSortCol = sortColumn || 'totalStr';
  const sortDirBtnEl = document.getElementById('sort-dir-btn');
  const activeSortDir = (sortDirBtnEl && typeof sortDirBtnEl.textContent === 'string') ? (sortDirBtnEl.textContent.includes('Asc') ? 'asc' : 'desc') : sortDirection;

  currentRenderedRows.sort((a, b) => {
    let valA, valB;
    if (['amtA', 'amtB', 'amtC'].includes(activeSortCol)) {
      const key = activeSortCol.replace('amt', 'Amount ');
      valA = parseFloat(getVal(a.mon, key)) || 0;
      valB = parseFloat(getVal(b.mon, key)) || 0;
    } else if (activeSortCol === 'level') {
      valA = Number(a.level) || 0;
      valB = Number(b.level) || 0;
    } else if (activeSortCol === 'species' || activeSortCol === 'nickname') {
      valA = (a.nickname || a.species || '').toString().toLowerCase();
      valB = (b.nickname || b.species || '').toString().toLowerCase();
    } else if (activeSortCol === 'status') {
      valA = (getVal(a.mon, 'Status') || '').toString().toLowerCase();
      valB = (getVal(b.mon, 'Status') || '').toString().toLowerCase();
    } else {
      switch (activeSortCol) {
        case 'dex': valA = a.dex; valB = b.dex; break;
        case 'berries': valA = a.dailyBerryStr; valB = b.dailyBerryStr; break;
        case 'skills': valA = a.calcSkills; valB = b.calcSkills; break;
        case 'totalStr': valA = a.strNum; valB = b.strNum; break;
        case 'ingredientCount':
          if (dashboardSortIngredient && dashboardSortIngredient !== 'ALL') {
            valA = getRowSpecificIngYield(a, dashboardSortIngredient);
            valB = getRowSpecificIngYield(b, dashboardSortIngredient);
          } else {
            valA = a.ingredientCount;
            valB = b.ingredientCount;
          }
          break;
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
    const isBerry24x = !!(isFavorite && dashCtx.expertSettings && (dashCtx.expertSettings.isExpertMode || dashCtx.expertSettings.useExpertSlots) && dashCtx.expertSettings.bonus === 'berry');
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

    // Main Skill Column (use custom Main Skill for Mew Versatile)
    let cleanSkillName = getVal(row.mon, 'Main Skill') || (row.stats ? row.stats.main_skill : '');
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
        if (sy.formatted.includes('Berry Juice') || sy.formatted.includes('berryjuice')) color = '#ea580c';
        if (sy.type === 'item_proc_candy' || sy.formatted.includes('handycandys') || sy.formatted.includes('Candy')) color = '#a855f7';
        const inlineDelta = (idx === 0) ? deltaSkillOutputHtml : '';
        const targetLabelHtml = sy.targetLabel ? `<div style="font-size:0.72rem; color:#64748b; font-weight:600; line-height:1.2;">${sy.targetLabel}</div>` : '';
        return `${targetLabelHtml}<div class="box-skill-yield-item" style="display:inline-flex; align-items:center; font-size:0.78rem; color:${color}; font-weight:700; white-space:nowrap;"><span>${sy.formatted}</span>${inlineDelta}</div>`;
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
        if (sy.formatted.includes('Berry Juice') || sy.formatted.includes('berryjuice')) color = '#ea580c';
        if (sy.type === 'item_proc_candy' || sy.formatted.includes('handycandys') || sy.formatted.includes('Candy')) color = '#a855f7';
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

    const dashSkillIconUrl = getMainSkillIconPath(cleanSkillName);
    const skillHTML = `
      <div style="display:flex; flex-direction:column; gap:2px; font-size:0.82rem; white-space:nowrap; overflow:hidden;">
        <div style="display:flex; align-items:center; gap:5px; font-size:0.74rem; color:#475569; line-height:1.2; font-weight:bold; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(cleanSkillName)}">
          <img src="${dashSkillIconUrl}" class="vd-skill-hdr-icon" alt="" />
          <span style="overflow:hidden; text-overflow:ellipsis;">${escapeHtml(cleanSkillName)} <span style="color:#0ea5e9;">(Lv. ${skillLvl})</span>${deltaSkillLvlHtml}${skillBoostBadge}</span>
        </div>
        <div style="display:flex; align-items:center; gap:4px; white-space:nowrap;">
          <strong>${row.calcSkills > 0 ? row.calcSkills.toFixed(2) : '---'}</strong> procs ${deltaProcsHtml}${procBoostBadge}
        </div>
        <div style="display:flex; flex-direction:column; gap:1px; white-space:nowrap;">
          ${skillYieldStr}
        </div>
      </div>
    `;

    // Consolidated Ingredients Column
    const aggIngs = {};
    const areaBonusMult = 1 + (currentAreaBonus / 100);
    const dishEvalMult = Number(row.dishEvalMult) || 1.0;
    const potTargetMult = Number(row.sim?.effectiveTargetPotMult) || 1.0;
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
          const effTarget = mealData.target * potTargetMult;
          const boostedQty = Math.min(iData.amount, effTarget);
          const excessQty = Math.max(0, iData.amount - effTarget);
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
        const pillCls = isMatched ? 'ing-item-pill is-meal-matched' : 'ing-item-pill';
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
          <div class="${pillCls}" style="display:inline-flex; align-items:center; gap:4px; font-size:0.8rem; padding:2px 6px; border-radius:6px; width:fit-content; white-space:nowrap;">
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
    const isRowMinted = isMonMinted(row.mon);
    const natureHTML = isRowMinted
      ? `<span class="dash-nature-pill is-minted" title="Neutralizing Mint Applied — ${escapeHtml(row.nature)} is treated as Neutral (1.0x)"><img src="${MINT_ICON_PATH}" class="mint-badge-ico" alt="Minted" />${escapeHtml(row.nature)}</span>`
      : `<span style="background:#e2e8f0; color:#334155; padding:2px 4px; border-radius:4px; font-weight:bold; font-size:0.65rem;">${escapeHtml(row.nature)}</span>`;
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

    // Contextual inline modifier chips for Visual Dashboard Berry / Ingredients / Skill columns (toggled via Modifiers ON/OFF)
    const expCfgDash = getExpertSettings();
    const isExpDash = !!(expCfgDash && (expCfgDash.isExpertMode || expCfgDash.useExpertSlots));
    const dashBerryMods = [];
    const dashIngMods = [];
    const dashSkillMods = [];
    if (isFavorite) {
      const is24x = isExpDash && expCfgDash.bonus === 'berry';
      dashBerryMods.push(`<span class="inline-mod-tag mod-berry" title="Favored Berry (${is24x ? '2.4x Expert' : '2.0x'})">${is24x ? '2.4x' : '2.0x'}</span>`);
    }
    if (isExpDash && expCfgDash.bonus === 'ingredient' && isFavorite) {
      dashIngMods.push(`<span class="inline-mod-tag mod-ing" title="Expert Ingredient Bonus (+1/+2)">+1/+2</span>`);
    }
    if (isExpDash && expCfgDash.bonus === 'skill' && isFavorite) {
      dashSkillMods.push(`<span class="inline-mod-tag mod-skill" title="Expert Skill Trigger Bonus (1.25x)">1.25x</span>`);
    }
    if (isExpDash && expCfgDash.mainBerry === row.berry) {
      dashSkillMods.push(`<span class="inline-mod-tag mod-skill" title="Expert Main Berry: +1 Main Skill Lv">+1 Lv</span>`);
    }
    if (row.eventBadges && row.eventBadges.length > 0) {
      row.eventBadges.forEach(b => {
        const txt = escapeHtml(b.shortText || b.text || '');
        const lo = txt.toLowerCase();
        // Avoid duplicating +Lv or Proc badges already rendered inline inside skillHTML
        if (lo.includes('lv') && row.rawSkillLevelBoost > 0) return;
        if ((lo.includes('proc') || lo.includes('skill')) && row.skillTriggerMult > 1) return;
        if (lo.includes('ing')) dashIngMods.push(`<span class="inline-mod-tag mod-ing" title="${escapeHtml(b.text)}">${txt}</span>`);
        else if (lo.includes('proc') || lo.includes('skill') || lo.includes('lv')) dashSkillMods.push(`<span class="inline-mod-tag mod-skill" title="${escapeHtml(b.text)}">${txt}</span>`);
        else if (lo.includes('berry')) dashBerryMods.push(`<span class="inline-mod-tag mod-berry" title="${escapeHtml(b.text)}">${txt}</span>`);
      });
    }
    const dashBerryModHtml = dashBerryMods.length > 0 ? `<div class="dash-col-mods">${dashBerryMods.join('')}</div>` : '';
    const dashIngModHtml = dashIngMods.length > 0 ? `<div class="dash-col-mods">${dashIngMods.join('')}</div>` : '';
    const dashSkillModHtml = dashSkillMods.length > 0 ? `<div class="dash-col-mods">${dashSkillMods.join('')}</div>` : '';
    const eventBadgesHTML = '';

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
                ${row.ribbonTier > 0 && row.ribbonAssetUrl ? `<span class="mon-ribbon-badge" title="Good-Night Ribbon Lv.${row.ribbonTier} (${row.ribbonHours}h): +${row.ribbonCarryBonus} Carry${row.ribbonFreqReduction > 0 ? `, -${Math.round(row.ribbonFreqReduction * 100)}% Freq` : ''}"><img src="${row.ribbonAssetUrl}" alt="Ribbon Lv.${row.ribbonTier}" /></span>` : ''}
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
        <td class="col-berry">${berryHTML}${dashBerryModHtml}</td>
        <td class="col-ings">${ingHTML}${dashIngModHtml}</td>
        <td class="col-skill">${skillHTML}${dashSkillModHtml}</td>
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
      ? `<div class="mob-card-ev-badges inline-mod-tag" style="display:flex; gap:2px; flex-wrap:wrap; margin-top:2px;">${row.eventBadges.map(b => `<span class="ev-buff-badge ${b.cls || ''} mini" title="${escapeHtml(b.text)}">${escapeHtml(b.shortText || b.text)}</span>`).join('')}</div>`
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
              ${row.ribbonTier > 0 && row.ribbonAssetUrl ? `<span class="mon-ribbon-badge" title="Good-Night Ribbon Lv.${row.ribbonTier} (${row.ribbonHours}h): +${row.ribbonCarryBonus} Carry${row.ribbonFreqReduction > 0 ? `, -${Math.round(row.ribbonFreqReduction * 100)}% Freq` : ''}"><img src="${row.ribbonAssetUrl}" alt="Ribbon Lv.${row.ribbonTier}" /></span>` : ''}
              ${row.nickname !== row.species ? `<span class="mob-card-species">${escapeHtml(row.species)}</span>` : ''}
            </div>
            <div class="mob-card-meta-row">
              ${formatBoxLevelBadge(row.level, row.simLvl, isBenchCurrent)}
              ${mobSlotChainHTML}
              <span class="mob-nature-tag ${isMonMinted(row.mon) ? 'is-minted' : ''}" title="${isMonMinted(row.mon) ? 'Neutralizing Mint Applied (Neutral 1.0x)' : escapeHtml(row.nature)}">${isMonMinted(row.mon) ? `<img src="${MINT_ICON_PATH}" class="mint-badge-ico" alt="Minted" /> ` : ''}${escapeHtml(row.nature)}</span>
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
              ${isFavorite ? `<span class="mob-fav-mini" title="${isBerry24x ? (isMainFav ? '2.4x Main Fav Berry' : '2.4x Sub Fav Berry') : (isMainFav ? '2.0x Main Fav Berry' : 'Favorite Berry')}">${isBerry24x ? '2.4x' : 'Fav'}</span>` : ''}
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
              <img src="${dashSkillIconUrl}" class="vd-skill-hdr-icon" alt="${escapeHtml(cleanSkillName)}" />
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

const SORT_COLUMN_LABELS = {
  totalStr: 'Total Strength',
  berries: 'Berry Strength',
  ingredientCount: 'Ingredient Yield',
  skills: 'Main Skill Procs',
  level: 'Level',
  dex: 'Dex #',
  species: 'Nickname / Species'
};

let dashboardSortIngredient = 'ALL';
let dashSortIngPopoverOpen = false;
let mobSortIngPopoverOpen = false;

function getRowSpecificIngYield(row, ingName) {
  if (!row || !ingName || ingName === 'ALL') return row?.ingredientCount || 0;
  let total = Number(row.sim?.ingYields?.[ingName] || 0);
  if (Array.isArray(row.sim?.skillYields)) {
    row.sim.skillYields.forEach(sy => {
      if (Array.isArray(sy.pool) && sy.pool.includes(ingName) && Number.isFinite(sy.drawShare)) {
        total += sy.drawShare;
      }
    });
  }
  return total;
}

function updateIngSortPillIcon() {
  const ingBtn = document.querySelector('#sort-pills-group [data-sort="ingredientCount"]');
  if (ingBtn) {
    if (dashboardSortIngredient && dashboardSortIngredient !== 'ALL') {
      ingBtn.innerHTML = `<img src="assets/ingredients/${slugify(dashboardSortIngredient)}.png" style="width:15px;height:15px;object-fit:contain;vertical-align:middle;" alt="" onerror="this.style.display='none'" /> <span>Ingredients</span>`;
      ingBtn.title = `Sorting by ${dashboardSortIngredient} (click to change ingredient)`;
    } else {
      ingBtn.textContent = 'Ingredients';
      ingBtn.title = 'Sort by Ingredient Yield (click to pick a specific ingredient)';
    }
  }
  const mobIngBtn = document.querySelector('#mobile-quick-sort-strip .mob-sort-pill[data-col="ingredientCount"]');
  if (mobIngBtn) {
    const arrow = sortColumn === 'ingredientCount' ? (sortDirection === 'asc' ? ' ↑' : ' ↓') : '';
    if (dashboardSortIngredient && dashboardSortIngredient !== 'ALL') {
      mobIngBtn.innerHTML = `<img src="assets/ingredients/${slugify(dashboardSortIngredient)}.png" style="width:14px;height:14px;object-fit:contain;vertical-align:middle;" alt="" onerror="this.style.display='none'" /><span>Ing${arrow}</span>`;
    } else {
      mobIngBtn.textContent = `Ing${arrow}`;
    }
  }
}

function closeDashSortIngPopover() {
  dashSortIngPopoverOpen = false;
  mobSortIngPopoverOpen = false;
  const pop = document.getElementById('dash-sort-ing-popover');
  if (pop) pop.style.display = 'none';
  const mobPop = document.getElementById('mob-sort-ing-popover');
  if (mobPop) mobPop.style.display = 'none';
}

function renderMobileSortIngPopover(openPopover = false) {
  const pop = document.getElementById('mob-sort-ing-popover');
  updateIngSortPillIcon();
  if (!pop) return;
  if (!openPopover || (sortColumn || 'totalStr') !== 'ingredientCount') {
    closeDashSortIngPopover();
    return;
  }
  mobSortIngPopoverOpen = true;
  const allIngs = Object.keys(INGREDIENT_BASE_STRENGTH || {}).sort();
  pop.innerHTML = `
    <div class="dash-ing-pop-hdr">
      <span>Sort by Ingredient</span>
      <button type="button" class="dash-ing-pop-all ${dashboardSortIngredient === 'ALL' ? 'active' : ''}" data-dsort-ing="ALL">All (Total)</button>
    </div>
    <div class="dash-ing-pop-grid">
      ${allIngs.map(ing => `
        <button type="button" class="dash-ing-sort-btn ${dashboardSortIngredient === ing ? 'active' : ''}" data-dsort-ing="${escapeHtml(ing)}" title="${escapeHtml(ing)}">
          <img src="assets/ingredients/${slugify(ing)}.png" style="width:22px;height:22px;object-fit:contain;" alt="${escapeHtml(ing)}" onerror="this.style.display='none'" />
        </button>
      `).join('')}
    </div>
  `;
  pop.style.display = 'block';
  pop.querySelectorAll('[data-dsort-ing]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      dashboardSortIngredient = btn.dataset.dsortIng || 'ALL';
      updateIngSortPillIcon();
      closeDashSortIngPopover();
      renderApp();
    });
  });
}

function renderDashboardSortIngStrip(openPopover = false) {
  const pop = document.getElementById('dash-sort-ing-popover');
  updateIngSortPillIcon();
  if (!pop) return;
  if (!openPopover || (sortColumn || 'totalStr') !== 'ingredientCount') {
    closeDashSortIngPopover();
    return;
  }
  dashSortIngPopoverOpen = true;
  const allIngs = Object.keys(INGREDIENT_BASE_STRENGTH || {}).sort();
  pop.innerHTML = `
    <div class="dash-ing-pop-hdr">
      <span>Sort by Ingredient</span>
      <button type="button" class="dash-ing-pop-all ${dashboardSortIngredient === 'ALL' ? 'active' : ''}" data-dsort-ing="ALL">All (Total)</button>
    </div>
    <div class="dash-ing-pop-grid">
      ${allIngs.map(ing => `
        <button type="button" class="dash-ing-sort-btn ${dashboardSortIngredient === ing ? 'active' : ''}" data-dsort-ing="${escapeHtml(ing)}" title="${escapeHtml(ing)}">
          <img src="assets/ingredients/${slugify(ing)}.png" style="width:22px;height:22px;object-fit:contain;" alt="${escapeHtml(ing)}" onerror="this.style.display='none'" />
        </button>
      `).join('')}
    </div>
  `;
  pop.style.display = 'block';
  const ingBtn = document.querySelector('#sort-pills-group [data-sort="ingredientCount"]');
  const bar = document.querySelector('.dashboard-sort-bar');
  if (ingBtn && bar) {
    const bRect = bar.getBoundingClientRect();
    const tRect = ingBtn.getBoundingClientRect();
    const leftPx = Math.max(8, Math.min(bRect.width - 240, tRect.left - bRect.left));
    pop.style.left = `${leftPx}px`;
  }
  pop.querySelectorAll('[data-dsort-ing]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      dashboardSortIngredient = btn.dataset.dsortIng || 'ALL';
      updateIngSortPillIcon();
      closeDashSortIngPopover();
      renderApp();
    });
  });
}

export function setupTableSortListeners() {
  const pillsWrap = document.getElementById('sort-pills-group');
  const dirBtn = document.getElementById('sort-dir-btn');

  if (pillsWrap) {
    pillsWrap.querySelectorAll('[data-sort]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const val = btn.dataset.sort || 'totalStr';
        const alreadyIng = (val === 'ingredientCount' && sortColumn === 'ingredientCount');
        setSortColumn(val);
        pillsWrap.querySelectorAll('[data-sort]').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('#mobile-quick-sort-strip .mob-sort-pill, #mobile-sort-pills .mob-sort-pill').forEach(p => {
          p.classList.toggle('active', p.dataset.col === val);
        });
        if (val === 'ingredientCount') {
          renderDashboardSortIngStrip(alreadyIng ? !dashSortIngPopoverOpen : true);
        } else {
          closeDashSortIngPopover();
        }
        updateActiveSortLabel();
        renderApp();
      });
    });
  }

  document.addEventListener('click', (e) => {
    if (!dashSortIngPopoverOpen && !mobSortIngPopoverOpen) return;
    const pop = document.getElementById('dash-sort-ing-popover');
    const mobPop = document.getElementById('mob-sort-ing-popover');
    const ingBtn = document.querySelector('#sort-pills-group [data-sort="ingredientCount"]');
    const mobIngBtn = document.querySelector('#mobile-quick-sort-strip .mob-sort-pill[data-col="ingredientCount"]');
    const insideDesk = pop && pop.contains(e.target);
    const insideMob = mobPop && mobPop.contains(e.target);
    const onDeskBtn = ingBtn && ingBtn.contains(e.target);
    const onMobBtn = mobIngBtn && mobIngBtn.contains(e.target);
    if (!insideDesk && !insideMob && !onDeskBtn && !onMobBtn) {
      closeDashSortIngPopover();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dashSortIngPopoverOpen) {
      closeDashSortIngPopover();
    }
  });

  const toggleSortDir = () => {
    setSortDirection(sortDirection === 'desc' ? 'asc' : 'desc');
    const dirLabel = sortDirection === 'desc' ? 'Desc' : 'Asc';
    if (dirBtn) dirBtn.textContent = dirLabel;
    const mobDirBtn = document.getElementById('mob-sort-dir-btn');
    if (mobDirBtn) mobDirBtn.textContent = dirLabel;
    updateActiveSortLabel();
    renderApp();
  };

  if (typeof window !== 'undefined') {
    window.toggleMobileSortDir = toggleSortDir;
  }

  if (dirBtn) {
    dirBtn.addEventListener('click', toggleSortDir);
  }
}

function updateActiveSortLabel() {
  const label = document.getElementById('active-sort-label');
  if (!label) return;
  const colName = SORT_COLUMN_LABELS[sortColumn] || 'Total Strength';
  const dirName = sortDirection === 'desc' ? '(High to Low)' : '(Low to High)';
  label.textContent = `Sorted by: ${colName} ${dirName}`;
}

// ============================================================================
// FILTER SYSTEM
// ============================================================================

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

let activeFilters = { ingredients: new Set(), ingredientMatchMode: 'OR', skills: new Set(), types: new Set(), specialties: new Set(), subskills: new Set(), tags: new Set() };
let externalFilterContext = null;
let loadedDashFilterAcctKey = null;

function saveDashboardFilters(triggerSync = true) {
  try {
    const key = typeof getAccountKey === 'function' ? getAccountKey('dashboard_ui_prefs') : 'dashboard_ui_prefs_main';
    loadedDashFilterAcctKey = key;
    const payload = {
      ingredients: Array.from(activeFilters.ingredients || []),
      ingredientMatchMode: activeFilters.ingredientMatchMode || 'OR',
      skills: Array.from(activeFilters.skills || []),
      types: Array.from(activeFilters.types || []),
      specialties: Array.from(activeFilters.specialties || []),
      subskills: Array.from(activeFilters.subskills || []),
      tags: Array.from(activeFilters.tags || [])
    };
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(payload));
    }
    if (triggerSync && typeof pushStateToServer === 'function') {
      pushStateToServer();
    }
  } catch (e) {}
}

export function loadDashboardFilters(force = false) {
  try {
    const key = typeof getAccountKey === 'function' ? getAccountKey('dashboard_ui_prefs') : 'dashboard_ui_prefs_main';
    if (!force && loadedDashFilterAcctKey === key) return;
    loadedDashFilterAcctKey = key;
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    if (!raw) {
      activeFilters = { ingredients: new Set(), ingredientMatchMode: 'OR', skills: new Set(), types: new Set(), specialties: new Set(), subskills: new Set(), tags: new Set() };
      return;
    }
    const parsed = JSON.parse(raw);
    activeFilters = {
      ingredients: new Set(Array.isArray(parsed.ingredients) ? parsed.ingredients : []),
      ingredientMatchMode: parsed.ingredientMatchMode === 'AND' ? 'AND' : 'OR',
      skills: new Set(Array.isArray(parsed.skills) ? parsed.skills : []),
      types: new Set(Array.isArray(parsed.types) ? parsed.types : []),
      specialties: new Set(Array.isArray(parsed.specialties) ? parsed.specialties : []),
      subskills: new Set(Array.isArray(parsed.subskills) ? parsed.subskills : []),
      tags: new Set(Array.isArray(parsed.tags) ? parsed.tags : [])
    };
  } catch (e) {}
}
if (typeof window !== 'undefined') window.loadDashboardFilters = loadDashboardFilters;

function getModalFilterTarget() {
  return (externalFilterContext && externalFilterContext.filters) ? externalFilterContext.filters : activeFilters;
}

function hasActiveFilters() {
  return activeFilters.ingredients.size > 0 || activeFilters.skills.size > 0 || activeFilters.types.size > 0 || activeFilters.specialties.size > 0 || (activeFilters.subskills && activeFilters.subskills.size > 0) || (activeFilters.tags && activeFilters.tags.size > 0);
}

export function openFilterModal(extCtx = null) {
  externalFilterContext = (extCtx && extCtx.filters) ? extCtx : null;
  const modal = document.getElementById('filter-modal');
  if (!modal) return;
  const hdr = modal.querySelector('h3');
  if (hdr) hdr.textContent = externalFilterContext?.title || 'Filter Roster';
  modal.style.display = 'flex';
  populateFilterModal();
}

export function closeFilterModal() {
  const modal = document.getElementById('filter-modal');
  if (modal) modal.style.display = 'none';
  externalFilterContext = null;
}

function populateFilterModal() {
  const data = globalData;
  if (!data) return;
  const targetF = getModalFilterTarget();

  // Collect distinct values from roster + all canonical ingredients/types/specialties
  const allIngs = new Set(Object.keys(INGREDIENT_BASE_STRENGTH || {}));
  const allTypes = new Set(Object.values(BERRY_SLEEP_TYPE || {}));
  const allSpecialties = new Set(['Berries', 'Ingredients', 'Skills', 'All']);
  data.forEach(mon => {
    ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach(k => { const v = getVal(mon, k); if (v) allIngs.add(v); });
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
      const active = targetF.ingredients && targetF.ingredients.has(ing);
      return `<div onclick="toggleFilter('ingredients','${ing.replace(/'/g, "\\'")}',this)" title="${ing}" style="display:flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:10px;border:2px solid ${active ? '#3b82f6' : '#e2e8f0'};background:${active ? '#eff6ff' : 'white'};cursor:pointer;transition:all 0.15s;box-shadow:${active ? '0 0 0 3px #93c5fd' : 'none'};">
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
        const active = targetF.skills && targetF.skills.has(skill);
        const sIcon = getMainSkillIconPath(skill);
        return `<div onclick="toggleFilter('skills','${skill.replace(/'/g, "\\'")}',this)" style="display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:20px;border:2px solid ${active ? '#0ea5e9' : '#e2e8f0'};background:${active ? '#f0f9ff' : '#f8fafc'};color:${active ? '#0369a1' : '#475569'};cursor:pointer;font-size:0.78rem;font-weight:${active ? '700' : '600'};transition:all 0.15s;white-space:nowrap;"><img src="${sIcon}" style="width:18px;height:18px;object-fit:contain;" alt="" onerror="this.style.display='none'"/><span>${skill}</span></div>`;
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

  // Type badges using official scaled Sleep Type icons
  const typeGrid = document.getElementById('filter-type-grid');
  if (typeGrid) {
    typeGrid.innerHTML = [...allTypes].sort().map(type => {
      const active = targetF.types && targetF.types.has(type);
      const bg = TYPE_COLORS[type] || '#94a3b8';
      return `<div onclick="toggleFilter('types','${type}',this)" title="${type} Type" style="display:inline-flex;align-items:center;gap:5px;padding:4px 10px 4px 6px;border-radius:20px;background:${active ? bg : '#ffffff'};color:${active ? 'white' : '#1e293b'};border:2px solid ${bg};cursor:pointer;font-size:0.78rem;font-weight:700;transition:all 0.15s;"><img src="assets/icons/120px-${type}_icon_Sleep.png" style="width:26px;height:26px;object-fit:contain;" alt="${type}" onerror="this.style.display='none'"/><span>${type}</span></div>`;
    }).join('');
  }

  // Specialty chips with unified circular WebP specialty icons
  const specGrid = document.getElementById('filter-specialty-grid');
  if (specGrid) {
    const specColors = { Berries: '#16a34a', Ingredients: '#d97706', Skills: '#2563eb', All: '#7c3aed' };
    const specIcons = {
      Berries: { src: 'assets/icons/Berry Icon.webp', cls: 'spec-berry' },
      Ingredients: { src: 'assets/icons/Ingredient Icon.webp', cls: 'spec-ing' },
      Skills: { src: 'assets/icons/Skill Icon.webp', cls: 'spec-skill' },
      All: { src: 'assets/icons/All Speciality Icon.webp', cls: 'spec-all' }
    };
    specGrid.innerHTML = [...allSpecialties].sort().map(spec => {
      const active = targetF.specialties && targetF.specialties.has(spec);
      const bg = specColors[spec] || '#64748b';
      const ic = specIcons[spec];
      return `<div onclick="toggleFilter('specialties','${spec}',this)" style="display:inline-flex;align-items:center;gap:5px;padding:4px 12px 4px 8px;border-radius:20px;background:${active ? bg : '#ffffff'};color:${active ? 'white' : '#1e293b'};border:2px solid ${bg};cursor:pointer;font-size:0.78rem;font-weight:700;transition:all 0.15s;">${ic ? `<img src="${ic.src}" class="spec-badge-icon ${ic.cls} spec-size-sm" alt=""/>` : ''}<span>${spec}</span></div>`;
    }).join('');
  }

  // Subskill chips categorized by Tier
  const subGrid = document.getElementById('filter-subskill-grid');
  if (subGrid) {
    subGrid.style.display = 'flex';
    subGrid.style.flexDirection = 'column';
    subGrid.style.gap = '8px';
    subGrid.innerHTML = SUBSKILL_FILTER_TIERS.map(cat => {
      const pillsHtml = cat.skills.map(sk => {
        const active = targetF.subskills && targetF.subskills.has(sk);
        const abbrev = SUBSKILL_FILTER_ABBREVS[sk] || sk;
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
      parseMonTags(mon).forEach(t => allRosterTags.add(t));
    });

    if (allRosterTags.size === 0) {
      tagGrid.innerHTML = '<span style="font-size:0.75rem; color:#94a3b8; font-style:italic;">No custom tags created yet.</span>';
    } else {
      tagGrid.innerHTML = [...allRosterTags].sort().map(t => {
        const active = targetF.tags && targetF.tags.has(t);
        const colorCls = getTagColorClass(t);
        return `<div onclick="toggleFilter('tags','${t.replace(/'/g, "\\'")}',this)" class="filter-tag-pill ${colorCls}${active ? ' is-selected' : ''}">#${escapeHtml(t)}</div>`;
      }).join('');
    }
  }
}

export function toggleFilter(category, value, el) {
  const targetF = getModalFilterTarget();
  if (!targetF[category]) targetF[category] = new Set();
  if (targetF[category].has(value)) {
    targetF[category].delete(value);
  } else {
    targetF[category].add(value);
  }
  populateFilterModal();
  if (externalFilterContext) {
    if (typeof externalFilterContext.onChange === 'function') {
      externalFilterContext.onChange(targetF);
    }
    return;
  }
  applyFilters();
}

export function applyFilters() {
  saveDashboardFilters(true);
  renderActiveFilterBadges();
  renderApp();
}

export function resetAllFilters() {
  if (externalFilterContext && externalFilterContext.filters) {
    ['ingredients', 'skills', 'types', 'specialties', 'subskills', 'tags'].forEach(k => {
      if (externalFilterContext.filters[k] instanceof Set) externalFilterContext.filters[k].clear();
    });
    populateFilterModal();
    if (typeof externalFilterContext.onReset === 'function') {
      externalFilterContext.onReset(externalFilterContext.filters);
    } else if (typeof externalFilterContext.onChange === 'function') {
      externalFilterContext.onChange(externalFilterContext.filters);
    }
    return;
  }
  activeFilters = { ingredients: new Set(), ingredientMatchMode: 'OR', skills: new Set(), types: new Set(), specialties: new Set(), subskills: new Set(), tags: new Set() };
  saveDashboardFilters(true);
  mobileRosterSearchQuery = '';
  mobileQuickSpecialty = 'ALL';
  const searchInp = document.getElementById('roster-search-input');
  if (searchInp) searchInp.value = '';
  document.querySelectorAll('#mobile-specialty-pills .mob-spec-pill').forEach(p => {
    p.classList.toggle('active', p.dataset.spec === 'ALL');
  });
  const badges = document.getElementById('active-filter-badges');
  const resetBtn = document.getElementById('reset-filters-btn');
  const mobResetBtn = document.getElementById('mob-reset-filters-btn');
  if (badges) { badges.innerHTML = ''; badges.style.display = 'none'; }
  if (resetBtn) resetBtn.style.display = 'none';
  if (mobResetBtn) mobResetBtn.style.display = 'none';
  renderApp();
}

function renderActiveFilterBadges() {
  const container = document.getElementById('active-filter-badges');
  const resetBtn = document.getElementById('reset-filters-btn');
  const mobResetBtn = document.getElementById('mob-reset-filters-btn');
  const anyMobFilter = Boolean(mobileRosterSearchQuery || (mobileQuickSpecialty && mobileQuickSpecialty !== 'ALL'));
  if (mobResetBtn) mobResetBtn.style.display = (hasActiveFilters() || anyMobFilter) ? 'inline-flex' : 'none';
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
  window.updateMealTriggerCard = updateMealTriggerCard;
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
let selectedMinted = false;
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

  // Render 5 milestone slots (Lv. 10, 25, 50, 70, 80) using Team-Analysis-style short acronyms & Gold/Silver/White colors
  const ADD_MON_SUB_SHORT = {
    'Berry Finding S': 'BFS', 'Helping Bonus': 'HB', 'Helping Speed M': 'HSM', 'Helping Speed S': 'HSS',
    'Ingredient Finder M': 'IFM', 'Ingredient Finder S': 'IFS', 'Skill Trigger M': 'STM', 'Skill Trigger S': 'STS',
    'Skill Level Up M': 'SLUM', 'Skill Level Up S': 'SLUS', 'Inventory Up L': 'InvL', 'Inventory Up M': 'InvM',
    'Inventory Up S': 'InvS', 'Energy Recovery Bonus': 'ERB', 'Sleep EXP Bonus': 'SEB',
    'Research EXP Bonus': 'ResEXP', 'Dream Shard Bonus': 'DSB'
  };
  const ADD_MON_GOLD_SUBS = new Set(['Berry Finding S', 'Helping Bonus', 'Skill Level Up M', 'Sleep EXP Bonus', 'Research EXP Bonus', 'Dream Shard Bonus', 'Energy Recovery Bonus']);
  const ADD_MON_SILVER_SUBS = new Set(['Helping Speed M', 'Ingredient Finder M', 'Skill Trigger M', 'Skill Level Up S', 'Inventory Up L', 'Inventory Up M']);

  const slotsContainer = document.getElementById('add-mon-milestone-slots');
  if (slotsContainer) {
    slotsContainer.className = 'team-subskills-row am-dash-subskills-row';
    slotsContainer.innerHTML = [10, 25, 50, 70, 80].map(lvl => {
      const assigned = selectedSubskills[lvl];
      if (assigned) {
        const shortCode = ADD_MON_SUB_SHORT[assigned] || assigned.slice(0, 4);
        const tierCls = ADD_MON_GOLD_SUBS.has(assigned) ? 'sub-gold' : (ADD_MON_SILVER_SUBS.has(assigned) ? 'sub-silver' : 'sub-white');
        return `<button type="button" class="team-subskill-pill am-dash-sub-pill assigned ${tierCls}" data-lvl="${lvl}" title="Lv.${lvl}: ${assigned} (Click to remove)">
          <span class="sub-lvl">Lv.${lvl}</span>
          <span class="sub-code">${shortCode}</span>
        </button>`;
      }
      return `<div class="team-subskill-pill am-dash-sub-pill sub-locked" data-lvl="${lvl}" title="Lv.${lvl}: Empty">
        <span class="sub-lvl">Lv.${lvl}</span>
        <span class="sub-code">--</span>
      </div>`;
    }).join('');

    slotsContainer.querySelectorAll('.am-dash-sub-pill.assigned').forEach(p => {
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
    groupDiv.style.marginBottom = '3px';
    groupDiv.innerHTML = `<div style="font-size:0.62rem; font-weight:800; color:#64748b; margin-bottom:3px; text-transform:uppercase; letter-spacing:0.03em;">${groupName}</div>`;
    const chipContainer = document.createElement('div');
    chipContainer.style.display = 'flex';
    chipContainer.style.flexWrap = 'wrap';
    chipContainer.style.gap = '4px';

    skills.forEach(skill => {
      const chip = document.createElement('div');
      const tierName = rarityColors[skill] || 'white';
      const usedLvl = usedMap[skill];
      chip.className = `subskill-pool-chip tier-${tierName}${usedLvl ? ' is-assigned' : ''}`;

      if (usedLvl) {
        const shortCode = ADD_MON_SUB_SHORT[skill] || skill;
        chip.title = `Lv.${usedLvl}: ${skill} (Click to remove)`;
        chip.innerHTML = `<span class="subskill-pool-lvl-pip">${usedLvl}</span>${shortCode}`;
      } else {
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

let selectedMewSkill = 'Metronome';
let selectedMainSkillLevel = 1;

export function getSpeciesMaxSkillLevel(stats, customSkillName = null) {
  const raw = String(customSkillName || stats?.main_skill || '').trim();
  const versatileMatch = raw.match(/^Versatile\s*\((.*?)\)$/i);
  const clean = versatileMatch ? versatileMatch[1].trim() : raw;
  const skillData = MAIN_SKILLS_DB[clean]
    || Object.values(MAIN_SKILLS_DB).find(v => v && v.name && v.name.toLowerCase() === clean.toLowerCase())
    || (clean.includes('(') ? MAIN_SKILLS_DB[clean.split('(')[0].trim()] : null);
  if (skillData && Array.isArray(skillData.components)) {
    const lvls = skillData.components.flatMap(c => (c.levels || []).map(l => l.level)).filter(n => Number.isFinite(n) && n > 1);
    if (lvls.length > 0) return Math.max(...lvls);
  }
  const low = clean.toLowerCase();
  if (low.includes('dream shard') || low.includes('aura sphere')) return 8;
  if (low.includes('charge strength') || low.includes('ingredient magnet') || low.includes('cooking power-up') || low.includes('extra helpful') || low.includes('stockpile') || low.includes('plus') || low.includes('minus') || low.includes('ingredient draw') || low.includes('bulk up') || low.includes('present') || low.includes('hyper cutter') || low.includes('super luck') || low.includes('bad dreams') || low.includes('metronome') || low.includes('skill copy') || low.includes('transform') || low.includes('mimic')) return 7;
  return 6;
}

function getAddMonUnlockedSLUBonus(level) {
  let bonus = 0;
  Object.entries(selectedSubskills).forEach(([lvl, name]) => {
    if (!name || Number(lvl) > level) return;
    const low = String(name).toLowerCase().trim();
    if (low === 'skill level up m') bonus += 2;
    else if (low === 'skill level up s') bonus += 1;
  });
  return bonus;
}

function updateMewSkillBarUI() {
  const iconEl = document.getElementById('add-mon-mew-skill-icon');
  const lblEl = document.getElementById('add-mon-mew-skill-label');
  const entry = MEW_VERSATILE_SKILLS.find(s => s.name === selectedMewSkill) || MEW_VERSATILE_SKILLS[0];
  const disp = entry ? entry.label : selectedMewSkill;
  if (iconEl) iconEl.src = getMainSkillIconPath(selectedMewSkill);
  if (lblEl) lblEl.textContent = disp;
}

function openMewSkillPickerModal(currentSkillOverride = null, onSelectOverride = null) {
  const modal = document.getElementById('mew-skill-picker-modal');
  const grid = document.getElementById('mew-skill-picker-grid');
  if (!modal || !grid) return;
  const activeSkillName = (typeof currentSkillOverride === 'string' && currentSkillOverride)
    ? currentSkillOverride
    : selectedMewSkill;
  grid.innerHTML = MEW_VERSATILE_SKILLS.map(sk => {
    const isAct = sk.name === activeSkillName;
    const icon = getMainSkillIconPath(sk.name);
    return `
      <button type="button" class="mew-skill-card ${isAct ? 'active' : ''}" data-skill="${escapeHtml(sk.name)}">
        <img src="${icon}" alt="" class="mew-skill-card-icon" />
        <span class="mew-skill-card-name">${escapeHtml(sk.label)}</span>
      </button>
    `;
  }).join('');
  grid.querySelectorAll('.mew-skill-card').forEach(btn => {
    btn.addEventListener('click', () => {
      const picked = btn.dataset.skill || 'Metronome';
      closeMewSkillPickerModal();
      if (typeof onSelectOverride === 'function') {
        onSelectOverride(picked);
      } else {
        selectedMewSkill = picked;
        updateMewSkillBarUI();
        updateAddMonPreview();
      }
    });
  });
  modal.style.display = 'flex';
}
if (typeof window !== 'undefined') {
  window.openMewSkillPickerModal = openMewSkillPickerModal;
}

function closeMewSkillPickerModal() {
  const modal = document.getElementById('mew-skill-picker-modal');
  if (modal) modal.style.display = 'none';
}

function syncAddMonMainSkillLevelUI(stats, desiredLevel = null) {
  const level = parseInt(document.getElementById('add-mon-level')?.value) || 30;
  const evoBtn = document.querySelector('#add-mon-evos-grid .evo-btn.active');
  const evos = evoBtn ? (parseInt(evoBtn.dataset.val) || 0) : 0;
  const customSkill = (stats && stats.name === 'Mew') ? `Versatile (${selectedMewSkill})` : null;
  const dispSkill = customSkill || (stats ? stats.main_skill : 'Main Skill');
  const maxLvl = stats ? getSpeciesMaxSkillLevel(stats, customSkill) : 6;
  const freeFloor = Math.min(maxLvl, 1 + evos + getAddMonUnlockedSLUBonus(level));

  if (desiredLevel !== null) {
    selectedMainSkillLevel = Math.max(freeFloor, Math.min(maxLvl, desiredLevel));
  } else {
    selectedMainSkillLevel = Math.max(freeFloor, Math.min(maxLvl, selectedMainSkillLevel || freeFloor));
  }

  const iconPath = getMainSkillIconPath(dispSkill);
  const lvlIcon = document.getElementById('add-mon-skill-level-icon');
  if (lvlIcon) lvlIcon.src = iconPath;
  const liveIcon = document.getElementById('live-skill-icon');
  if (liveIcon) liveIcon.src = iconPath;

  const seedsImplied = Math.max(0, selectedMainSkillLevel - freeFloor);
  const impliedEl = document.getElementById('add-mon-seeds-implied');
  if (impliedEl) {
    impliedEl.textContent = seedsImplied > 0 ? `+${seedsImplied} Seed${seedsImplied > 1 ? 's' : ''}` : 'Base';
  }

  document.querySelectorAll('#add-mon-seeds-grid .seed-btn').forEach(btn => {
    const lvlVal = parseInt(btn.dataset.lvl, 10) || 1;
    if (lvlVal <= maxLvl) {
      btn.style.display = 'inline-block';
      btn.disabled = lvlVal < freeFloor;
      btn.classList.toggle('disabled', lvlVal < freeFloor);
      btn.classList.toggle('active', lvlVal === selectedMainSkillLevel);
    } else {
      btn.style.display = 'none';
      btn.classList.remove('active');
    }
  });

  return { maxLvl, freeFloor, seedsImplied, dispSkill };
}

export function handleSpeciesSelect(speciesName) {
  const stats = getPokemonStats(speciesName);
  if (!stats) return;

  // Adaptable Prior Evolutions based on canonical evolution stage (0, 1, or 2)
  const maxEvos = getMaxPriorEvolutions(speciesName);
  const evosWrap = document.getElementById('add-mon-evos-wrap');
  if (evosWrap) {
    evosWrap.style.display = maxEvos > 0 ? 'block' : 'none';
  }

  document.querySelectorAll('#add-mon-evos-grid .evo-btn').forEach(b => {
    const val = parseInt(b.dataset.val) || 0;
    if (val <= maxEvos) {
      b.style.display = 'inline-block';
    } else {
      b.style.display = 'none';
      b.classList.remove('active');
    }
  });

  document.querySelectorAll('#add-mon-evos-grid .evo-btn').forEach(b => b.classList.remove('active'));
  const targetEvoBtn = document.querySelector(`#add-mon-evos-grid .evo-btn[data-val="${maxEvos}"]`) || document.querySelector('#add-mon-evos-grid .evo-btn[data-val="0"]');
  if (targetEvoBtn) targetEvoBtn.classList.add('active');



  // 1. Sprite & Visual Species Trigger Label
  const dexRaw = String(stats.dex || '');
  const dexFile = dexRaw.includes('-') ? dexRaw : dexRaw.padStart(3, '0');
  const spriteUrl = (dexRaw ? `assets/pokemon/${dexFile}.png` : `assets/pokemon/${slugify(speciesName)}.png`) + `?v=${SPRITE_CACHE_V}`;
  const spriteEl = document.getElementById('add-mon-sprite');
  if (spriteEl) {
    spriteEl.src = spriteUrl;
    spriteEl.style.display = 'block';
  }
  const spHidden = document.getElementById('add-mon-species');
  if (spHidden) spHidden.value = stats.name || speciesName;
  const spLbl = document.getElementById('add-mon-species-trigger-name');
  if (spLbl) {
    const dexDisp = dexRaw.split('-')[0].padStart(3, '0');
    spLbl.className = 'am-species-trigger-selected';
    spLbl.innerHTML = `<img src="assets/berries/${slugify(stats.berry || 'grepa')}.png" class="am-trigger-berry-icon" alt="" onerror="this.style.display='none'"/> <span>${escapeHtml(stats.name || speciesName)}</span> <small>#${dexDisp}</small>`;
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
  if (skillContainer) {
    if (stats.name === 'Mew') {
      skillContainer.style.display = 'flex';
      updateMewSkillBarUI();
    } else {
      skillContainer.style.display = 'none';
    }
  }
  syncAddMonMainSkillLevelUI(stats, 1 + maxEvos + getAddMonUnlockedSLUBonus(parseInt(document.getElementById('add-mon-level')?.value) || 30));
}

export function updateAddMonPreview() {
  try {
    const species = document.getElementById('add-mon-species').value.trim();
    const level = parseInt(document.getElementById('add-mon-level').value) || 30;
    const stats = getPokemonStats(species);
    if (!stats) return;

    const evoBtn = document.querySelector('#add-mon-evos-grid .evo-btn.active');
    const evos = evoBtn ? (parseInt(evoBtn.dataset.val) || 0) : 0;

    const { seedsImplied: seeds, dispSkill: dispSkillName } = syncAddMonMainSkillLevelUI(stats);

    const subskills = [];
    Object.entries(selectedSubskills).forEach(([lvl, name]) => {
      if (name) subskills.push({ level: parseInt(lvl), name });
    });

    const dashCtx = getDashboardEffectiveContext();
    const customSkill = (stats.name === 'Mew') ? `Versatile (${selectedMewSkill})` : null;
    const sleepHoursEl = document.getElementById('add-mon-sleep-hours');
    const sleepHours = sleepHoursEl ? Math.max(0, Math.floor(Number(sleepHoursEl.value) || 0)) : 0;
    updateAddMonRibbonPreview(sleepHours, stats.name);

    const sim = calcProduction(
      stats.name, level, resolveEffectiveNature(selectedNature, selectedMinted), subskills,
      selectedIngs[30], selectedIngs[60], evos, seeds,
      dashCtx.favBerries, currentAreaBonus, isMaxSkillInvestment,
      activeMealIngredients, dashCtx.expertSettings, dashCtx.eventCfg,
      customSkill, selectedIngs[1], sleepHours
    );

    // Update Minimalistic Visual-Dashboard-Style Live Strip (No Skill Rate / Ing Rate)
    document.getElementById('live-berries').textContent = Number(sim.totalBerries).toFixed(1);
    document.getElementById('live-berry-icon').src = `assets/items/${slugify(stats.berry)}berry.png`;
    document.getElementById('live-berry-name').textContent = stats.berry;
    document.getElementById('live-berry-str').textContent = `+${Math.floor(sim.dailyBerryStrength).toLocaleString()} Str`;

    document.getElementById('live-skills').textContent = Number(sim.expectedSkills).toFixed(2);
    document.getElementById('live-skill-name').innerHTML = `${escapeHtml(dispSkillName)} <span style="color:#2563eb;font-weight:700;">(Lv.${sim.skillLevel})</span>`;

    const ingMap = {};
    sim.slotYields.forEach(sy => {
      if (!sy) return;
      if (!ingMap[sy.name]) ingMap[sy.name] = { count: 0 };
      ingMap[sy.name].count += sy.amount;
    });

    let ingHTML = '';
    Object.entries(ingMap).forEach(([name, data]) => {
      ingHTML += `<span class="am-strip-ing-pill"><img src="assets/ingredients/${slugify(name)}.png" alt="${escapeHtml(name)}"><strong>${data.count.toFixed(1)}</strong></span>`;
    });
    document.getElementById('live-ings').innerHTML = ingHTML || '<span class="am-strip-muted">--</span>';
    document.getElementById('live-ing-str').textContent = `+${Math.floor(sim.dailyIngredientStrength).toLocaleString()} Str`;

    document.getElementById('live-str').textContent = Math.floor(sim.totalStrength != null ? sim.totalStrength : (sim.dailyBerryStrength + sim.dailyIngredientStrength + sim.dailySkillStrength)).toLocaleString();
  } catch (err) {
    console.error("Live preview error:", err);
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

const SEMANTIC_TAG_COLOR_IDX = {
  fav: 3, favorite: 3, star: 3, core: 3,
  invest: 2, level: 2, seed: 2, build: 2,
  shiny: 5, rare: 5,
  event: 4, holiday: 4, expert: 4,
  healer: 0, e4e: 0, energy: 0,
  cook: 6, meal: 6, pot: 6, tasty: 6,
  berry: 8, bfs: 8,
  ing: 1, ingredient: 1,
  skill: 7, shard: 9, dream: 9
};

export function getTagColorClass(tagName) {
  const norm = String(tagName || '').trim().toLowerCase().replace(/^#/, '');
  if (!norm) return 'tag-c-0';
  if (SEMANTIC_TAG_COLOR_IDX[norm] !== undefined) {
    return `tag-c-${SEMANTIC_TAG_COLOR_IDX[norm]}`;
  }
  for (const [kw, idx] of Object.entries(SEMANTIC_TAG_COLOR_IDX)) {
    if (norm.includes(kw)) return `tag-c-${idx}`;
  }
  let hash = 0;
  for (let i = 0; i < norm.length; i++) {
    hash = ((hash << 5) - hash) + norm.charCodeAt(i);
    hash |= 0;
  }
  return `tag-c-${Math.abs(hash) % 10}`;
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
    const colorCls = getTagColorClass(t);
    return `<span class="row-tag-chip ${colorCls}" onclick="openTagModal(${globalIdx}, event);" title="Tag: #${clean}">#${clean}</span>`;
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
        const colorCls = getTagColorClass(t);
        return `
          <span class="tag-modal-chip ${colorCls}">
            #${safeTag}
            <button type="button" class="tag-modal-remove-btn" data-tag="${safeTag}" title="Remove tag">&times;</button>
          </span>
        `;
      }).join('');
      currentContainer.querySelectorAll('.tag-modal-remove-btn').forEach(btn => {
        btn.addEventListener('click', () => removeTagFromActiveMon(btn.dataset.tag));
      });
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
        const colorCls = getTagColorClass(t);
        return `
          <button type="button" class="tag-modal-suggest-btn ${colorCls}" data-tag="${safeTag}">
            + #${safeTag}
          </button>
        `;
      }).join('');
      suggestionsContainer.querySelectorAll('.tag-modal-suggest-btn').forEach(btn => {
        btn.addEventListener('click', () => addTagToActiveMon(btn.dataset.tag));
      });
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
  const nGrid = document.getElementById('add-mon-nature-grid');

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

export function setAddMonNature(n, isMinted = null) {
  selectedNature = n || "Hardy";
  if (isMinted !== null && isMinted !== undefined) {
    selectedMinted = !!isMinted;
  }
  const eff = selectedMinted ? '(Minted / Neutral)' : (NATURES[selectedNature] || '(Neutral)');
  const labelEl = document.getElementById('add-mon-nature-label');
  if (labelEl) {
    const mintImg = selectedMinted ? `<img src="${MINT_ICON_PATH}" class="mint-badge-ico" alt="Minted" /> ` : '';
    labelEl.innerHTML = `${mintImg}<strong>${selectedNature}</strong> <span style="font-size:0.74rem; color:${selectedMinted ? '#0d9488' : '#64748b'};">${eff}</span>`;
  }
  const mintBtn = document.getElementById('add-mon-mint-btn');
  if (mintBtn) {
    mintBtn.classList.toggle('active', !!selectedMinted);
  }
}

const NATURE_PICKER_CATEGORIES = [
  { label: 'Speed Up (+Spd)', color: '#16a34a', names: ['Adamant', 'Lonely', 'Brave', 'Naughty'] },
  { label: 'Ingredient Up (+Ing)', color: '#d97706', names: ['Modest', 'Mild', 'Quiet', 'Rash'] },
  { label: 'Skill Up (+Skill)', color: '#2563eb', names: ['Calm', 'Gentle', 'Sassy', 'Careful'] },
  { label: 'Energy Up (+Energy)', color: '#0d9488', names: ['Bold', 'Relaxed', 'Impish', 'Lax'] },
  { label: 'EXP Up (+EXP)', color: '#7c3aed', names: ['Timid', 'Hasty', 'Jolly', 'Naive'] },
  { label: 'Neutral (1.0x)', color: '#64748b', names: ['Hardy', 'Docile', 'Serious', 'Bashful', 'Quirky'] }
];

let naturePickerOnSelect = null;
let naturePickerCurrentMinted = false;
let naturePickerCurrentName = 'Hardy';

export function openNaturePickerModal(currentNature = null, isMinted = null, onSelectOverride = null) {
  const modal = document.getElementById('nature-picker-modal');
  const grid = document.getElementById('nature-picker-modal-grid');
  if (!modal || !grid) return;

  naturePickerCurrentName = currentNature || selectedNature || 'Hardy';
  naturePickerCurrentMinted = (isMinted !== null && isMinted !== undefined) ? !!isMinted : !!selectedMinted;
  naturePickerOnSelect = typeof onSelectOverride === 'function' ? onSelectOverride : null;

  const mintBtn = document.getElementById('nature-modal-mint-toggle');
  if (mintBtn) {
    mintBtn.classList.toggle('active', naturePickerCurrentMinted);
    mintBtn.onclick = () => {
      naturePickerCurrentMinted = !naturePickerCurrentMinted;
      mintBtn.classList.toggle('active', naturePickerCurrentMinted);
      if (naturePickerOnSelect) {
        naturePickerOnSelect(naturePickerCurrentName, naturePickerCurrentMinted);
      } else {
        setAddMonNature(naturePickerCurrentName, naturePickerCurrentMinted);
        updateAddMonPreview();
      }
    };
  }

  grid.innerHTML = NATURE_PICKER_CATEGORIES.map(cat => `
    <div class="nature-modal-group">
      <div class="nature-modal-group-hdr" style="color:${cat.color};">${cat.label}</div>
      <div class="nature-modal-chips">
        ${cat.names.map(n => {
          const eff = NATURES[n] || '(Neutral)';
          const isAct = n === naturePickerCurrentName;
          return `
            <button type="button" class="nature-modal-card ${isAct ? 'active' : ''}" data-nature="${n}">
              <strong>${n}</strong>
              <span>${eff}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('.nature-modal-card').forEach(btn => {
    btn.addEventListener('click', () => {
      const picked = btn.dataset.nature || 'Hardy';
      naturePickerCurrentName = picked;
      closeNaturePickerModal();
      if (naturePickerOnSelect) {
        naturePickerOnSelect(picked, naturePickerCurrentMinted);
      } else {
        setAddMonNature(picked, naturePickerCurrentMinted);
        updateAddMonPreview();
      }
    });
  });

  modal.style.display = 'flex';
}

export function closeNaturePickerModal() {
  const modal = document.getElementById('nature-picker-modal');
  if (modal) modal.style.display = 'none';
}

if (typeof window !== 'undefined') {
  window.openNaturePickerModal = openNaturePickerModal;
  window.closeNaturePickerModal = closeNaturePickerModal;

  function syncThemeToggleUI() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const btn = document.getElementById('theme-toggle-btn');
    const moon = document.getElementById('theme-icon-moon');
    const sun = document.getElementById('theme-icon-sun');
    if (moon) moon.style.display = isDark ? 'none' : 'block';
    if (sun) sun.style.display = isDark ? 'block' : 'none';
    if (btn) {
      btn.title = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
      btn.classList.toggle('is-dark', isDark);
    }
  }

  window.toggleAppTheme = function () {
    const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = cur === 'dark' ? 'light' : 'dark';
    if (next === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try { localStorage.setItem('ps_theme', next); } catch (e) {}
    syncThemeToggleUI();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncThemeToggleUI);
  } else {
    syncThemeToggleUI();
  }
}

let addMonModalListenersBound = false;

export function setupAddMonModal() {
  setAddMonNature(selectedNature, selectedMinted);

  if (addMonModalListenersBound) return;
  addMonModalListenersBound = true;

  const toggleBtn = document.getElementById('add-mon-nature-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openNaturePickerModal(selectedNature, selectedMinted, (picked, minted) => {
        setAddMonNature(picked, minted);
        updateAddMonPreview();
      });
    });
  }

  const mintToggleBtn = document.getElementById('add-mon-mint-btn');
  if (mintToggleBtn) {
    mintToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setAddMonNature(selectedNature, !selectedMinted);
      updateAddMonPreview();
    });
  }

  const closeNatBtn = document.getElementById('close-nature-picker-btn');
  if (closeNatBtn) {
    closeNatBtn.addEventListener('click', closeNaturePickerModal);
  }
  const natModal = document.getElementById('nature-picker-modal');
  if (natModal) {
    natModal.addEventListener('click', (e) => {
      if (e.target === natModal) closeNaturePickerModal();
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

  // Visual Species Picker Modal bindings
  const AM_BERRY_TO_TYPE = {
    Belue: 'Steel', Bluk: 'Ghost', Cheri: 'Fighting', Chesto: 'Poison', Durin: 'Grass',
    Figy: 'Ground', Grepa: 'Electric', Leppa: 'Fire', Lum: 'Bug', Mago: 'Psychic',
    Oran: 'Water', Pamtre: 'Flying', Pecha: 'Fairy', Persim: 'Normal', Rawst: 'Ice',
    Sitrus: 'Rock', Wiki: 'Dark', Yache: 'Dragon'
  };
  const AM_TYPES = ['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy'];
  let amPickerState = { search: '', spec: 'ALL', type: 'ALL' };

  const renderAmSpeciesPickerGrid = () => {
    const grid = document.getElementById('am-picker-grid');
    if (!grid) return;
    const q = amPickerState.search.trim().toLowerCase();
    const cleanQ = q.replace(/^#/, '');
    const entries = Object.entries(POKEMON_BASE_STATS).filter(([k, st]) => {
      if (!st) return false;
      if (amPickerState.spec !== 'ALL' && st.specialty !== amPickerState.spec) return false;
      if (amPickerState.type !== 'ALL') {
        const tp = AM_BERRY_TO_TYPE[st.berry] || '';
        if (tp !== amPickerState.type) return false;
      }
      if (q) {
        const nm = (st.name || k).toLowerCase();
        const dx = String(st.dex || st.id || '');
        if (!nm.includes(q) && !k.toLowerCase().includes(q) && !dx.includes(cleanQ) && !dx.padStart(3, '0').includes(cleanQ)) return false;
      }
      return true;
    });

    if (entries.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:24px; color:#64748b; font-size:0.84rem;">No Pok&eacute;mon match your filter.</div>`;
      return;
    }

    const SIZE_SORT_ORDER = { small: 1, medium: 2, large: 3, jumbo: 4 };
    entries.sort(([, a], [, b]) => {
      const da = parseInt(String(a.dex || a.id || '0').split('-')[0], 10) || 0;
      const db = parseInt(String(b.dex || b.id || '0').split('-')[0], 10) || 0;
      if (da !== db) return da - db;
      const fa = (a.name || '').match(/\(([^)]+)\)/)?.[1]?.toLowerCase() || '';
      const fb = (b.name || '').match(/\(([^)]+)\)/)?.[1]?.toLowerCase() || '';
      if (SIZE_SORT_ORDER[fa] && SIZE_SORT_ORDER[fb]) return SIZE_SORT_ORDER[fa] - SIZE_SORT_ORDER[fb];
      return (a.name || '').localeCompare(b.name || '');
    });

    const currentVal = (amSpeciesPickerCurrentOverride !== null ? amSpeciesPickerCurrentOverride : (document.getElementById('add-mon-species')?.value || '')).trim().toLowerCase();
    grid.innerHTML = entries.map(([k, st]) => {
      const dexRaw = String(st.dex || st.id || '0');
      const dexFile = dexRaw.includes('-') ? dexRaw : dexRaw.padStart(3, '0');
      const dexDisp = dexRaw.split('-')[0].padStart(3, '0');
      const sprite = `assets/pokemon/${dexFile}.png?v=${SPRITE_CACHE_V}`;
      const bSlug = slugify(st.berry || 'grepa');
      const fullName = st.name || k;
      const formMatch = fullName.match(/^(.+?)\s*\(([^)]+)\)$/);
      const baseName = formMatch ? formMatch[1].trim() : fullName;
      const formLabel = formMatch ? formMatch[2].trim() : '';
      const isSelected = currentVal && fullName.toLowerCase() === currentVal;
      return `
        <button type="button" class="am-picker-tile ${isSelected ? 'selected' : ''}" data-pick-species="${escapeHtml(fullName)}" title="${escapeHtml(fullName)} (#${dexDisp}) - ${escapeHtml(st.specialty || '')}">
          <img src="${sprite}" alt="${escapeHtml(fullName)}" loading="lazy" onerror="this.onerror=null; this.src='assets/pokemon/default.png'"/>
          <span class="am-picker-tile-name">${escapeHtml(baseName)}</span>
          ${formLabel ? `<span class="am-picker-form-badge">${escapeHtml(formLabel)}</span>` : ''}
          <span class="am-picker-tile-meta"><img src="assets/berries/${bSlug}.png" alt="" onerror="this.style.display='none'"/>#${dexDisp}</span>
        </button>
      `;
    }).join('');
  };

  let amSpeciesPickerOnSelect = null;
  let amSpeciesPickerCurrentOverride = null;

  const openAmSpeciesPicker = (currentSpeciesOverride = null, onSelectOverride = null) => {
    amSpeciesPickerCurrentOverride = typeof currentSpeciesOverride === 'string' ? currentSpeciesOverride : null;
    amSpeciesPickerOnSelect = typeof onSelectOverride === 'function' ? onSelectOverride : null;
    const modal = document.getElementById('add-mon-species-picker-modal');
    if (!modal) return;
    const typeWrap = document.getElementById('am-picker-type-pills');
    if (typeWrap && !typeWrap.dataset.built) {
      typeWrap.dataset.built = '1';
      typeWrap.innerHTML = `<button type="button" class="am-type-pill active" data-type="ALL">All Types</button>` +
        AM_TYPES.map(t => `<button type="button" class="am-type-pill" data-type="${t}" title="${t} Type"><img src="assets/icons/120px-${t}_icon_Sleep.png" alt="${t}" onerror="this.style.display='none'"/></button>`).join('');
      typeWrap.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-type]');
        if (!b) return;
        amPickerState.type = b.dataset.type || 'ALL';
        typeWrap.querySelectorAll('button').forEach(x => x.classList.toggle('active', x.dataset.type === amPickerState.type));
        renderAmSpeciesPickerGrid();
      });
    }
    modal.style.display = 'flex';
    renderAmSpeciesPickerGrid();
    const sInp = document.getElementById('am-picker-search');
    if (sInp) { sInp.focus(); sInp.select(); }
  };

  const closeAmSpeciesPicker = () => {
    const modal = document.getElementById('add-mon-species-picker-modal');
    if (modal) modal.style.display = 'none';
    amSpeciesPickerOnSelect = null;
    amSpeciesPickerCurrentOverride = null;
  };
  window.openSpeciesPickerModal = openAmSpeciesPicker;

  const spTrigger = document.getElementById('add-mon-species-trigger');
  const spSpriteTrigger = document.getElementById('add-mon-sprite-trigger');
  if (spTrigger) spTrigger.addEventListener('click', () => openAmSpeciesPicker());
  if (spSpriteTrigger) spSpriteTrigger.addEventListener('click', () => openAmSpeciesPicker());

  const closePickerBtn = document.getElementById('close-am-species-picker-btn');
  if (closePickerBtn) closePickerBtn.addEventListener('click', closeAmSpeciesPicker);
  const pickerModal = document.getElementById('add-mon-species-picker-modal');
  if (pickerModal) {
    pickerModal.addEventListener('click', (e) => { if (e.target === pickerModal) closeAmSpeciesPicker(); });
  }
  const pickerSearch = document.getElementById('am-picker-search');
  if (pickerSearch) {
    pickerSearch.addEventListener('input', (e) => {
      amPickerState.search = e.target.value || '';
      renderAmSpeciesPickerGrid();
    });
  }
  const pickerSpecGroup = document.getElementById('am-picker-spec-pills');
  if (pickerSpecGroup) {
    pickerSpecGroup.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-spec]');
      if (!b) return;
      amPickerState.spec = b.dataset.spec || 'ALL';
      pickerSpecGroup.querySelectorAll('button').forEach(x => x.classList.toggle('active', x.dataset.spec === amPickerState.spec));
      renderAmSpeciesPickerGrid();
    });
  }
  const pickerGrid = document.getElementById('am-picker-grid');
  if (pickerGrid) {
    pickerGrid.addEventListener('click', (e) => {
      const tile = e.target.closest('button[data-pick-species]');
      if (!tile) return;
      const chosen = tile.dataset.pickSpecies;
      if (typeof amSpeciesPickerOnSelect === 'function') {
        const cb = amSpeciesPickerOnSelect;
        closeAmSpeciesPicker();
        cb(chosen);
        return;
      }
      const spInput = document.getElementById('add-mon-species');
      if (spInput) spInput.value = chosen;
      handleSpeciesSelect(chosen);
      updateAddMonPreview();
      closeAmSpeciesPicker();
    });
  }

  document.querySelectorAll('#add-mon-evos-grid .evo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#add-mon-evos-grid .evo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateAddMonPreview();
    });
  });

  document.querySelectorAll('#add-mon-seeds-grid .seed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      selectedMainSkillLevel = parseInt(btn.dataset.lvl, 10) || 1;
      updateAddMonPreview();
    });
  });

  const speciesInputEl = document.getElementById('add-mon-species');
  if (speciesInputEl) {
    speciesInputEl.addEventListener('change', () => {
      const val = speciesInputEl.value.trim();
      if (val && getPokemonStats(val)) {
        handleSpeciesSelect(val);
        updateAddMonPreview();
      }
    });
  }

  ['add-mon-level', 'add-mon-sleep-hours'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', updateAddMonPreview);
      el.addEventListener('input', updateAddMonPreview);
    }
  });

  const openMewBtn = document.getElementById('open-mew-skill-picker-btn');
  if (openMewBtn) {
    openMewBtn.addEventListener('click', openMewSkillPickerModal);
  }
  const closeMewBtn = document.getElementById('close-mew-skill-picker-btn');
  if (closeMewBtn) {
    closeMewBtn.addEventListener('click', closeMewSkillPickerModal);
  }
  const mewModal = document.getElementById('mew-skill-picker-modal');
  if (mewModal) {
    mewModal.addEventListener('click', (e) => {
      if (e.target === mewModal) closeMewSkillPickerModal();
    });
  }
}


function updateAddMonRibbonPreview(sleepHours, speciesName) {
  const el = document.getElementById('add-mon-ribbon-preview');
  if (!el) return;
  const r = getGoodNightRibbonBonus(sleepHours, speciesName);
  if (r.tier === 0) {
    el.innerHTML = `<span style="color:#64748b;">No Ribbon (&lt;200h)</span>`;
    return;
  }
  const freqTxt = r.freqReduction > 0 ? `, -${Math.round(r.freqReduction * 100)}% Freq` : '';
  el.innerHTML = `
    <img src="${r.assetUrl}" alt="Ribbon Lv.${r.tier}" style="width:22px; height:22px; object-fit:contain;" />
    <span style="color:#0f172a; font-weight:700;">Lv.${r.tier}</span>
    <span style="color:#15803d; font-weight:700;">(+${r.carryBonus} Pack${freqTxt})</span>
  `;
}

export let editingMonIndex = null;

let activeSandboxModalConfig = null;

export function openAddMonModal() {
  activeSandboxModalConfig = null;
  editingMonIndex = null;
  const m = document.getElementById('add-mon-modal');
  if (m) m.style.display = 'flex';
  document.getElementById('add-mon-title').textContent = 'Add New Pokémon';
  // Reset fields
  document.getElementById('add-mon-species').value = '';
  const spLblReset = document.getElementById('add-mon-species-trigger-name');
  if (spLblReset) {
    spLblReset.className = 'am-species-trigger-placeholder';
    spLblReset.textContent = 'Select Pokémon...';
  }
  document.getElementById('add-mon-nick').value = '';
  document.getElementById('add-mon-level').value = 30;
  const sleepHoursEl = document.getElementById('add-mon-sleep-hours');
  if (sleepHoursEl) sleepHoursEl.value = 0;
  updateAddMonRibbonPreview(0, '');

  const evosWrap = document.getElementById('add-mon-evos-wrap');
  if (evosWrap) evosWrap.style.display = 'none';
  document.querySelectorAll('#add-mon-evos-grid .evo-btn').forEach(b => {
    b.classList.remove('active');
    b.style.display = 'none';
  });
  const evoZeroBtn = document.querySelector('#add-mon-evos-grid .evo-btn[data-val="0"]');
  if (evoZeroBtn) {
    evoZeroBtn.classList.add('active');
    evoZeroBtn.style.display = 'inline-block';
  }

  selectedMewSkill = 'Metronome';
  selectedMainSkillLevel = 1;
  syncAddMonMainSkillLevelUI(null, 1);

  selectedNature = "Hardy";
  selectedMinted = false;
  setAddMonNature("Hardy", false);

  selectedIngs = { 1: null, 30: null, 60: null };
  ['ing-img-A', 'ing-img-B', 'ing-img-C'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '';
  });
  const spriteEl = document.getElementById('add-mon-sprite');
  if (spriteEl) spriteEl.src = 'assets/pokemon/default.png';
  const skillCont = document.getElementById('add-mon-skill-container');
  if (skillCont) skillCont.style.display = 'none';

  selectedSubskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
  renderSubskillPool();

  const liveMap = {
    'live-berries': '0.0',
    'live-berry-name': 'Berry',
    'live-berry-str': '+0',
    'live-skills': '0.0',
    'live-skill-name': 'Main Skill',
    'live-skill-rate': 'Rate: 0%',
    'live-ing-str': '+0',
    'live-ing-rate': 'Rate: 0%',
    'live-str': '0'
  };
  Object.entries(liveMap).forEach(([id, txt]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  });
  const liveIngsEl = document.getElementById('live-ings');
  if (liveIngsEl) liveIngsEl.innerHTML = '<span style="color:#94a3b8;">--</span>';
  setupAddMonModal();
}

export function closeAddMonModal() {
  activeSandboxModalConfig = null;
  const m = document.getElementById('add-mon-modal');
  if (m) m.style.display = 'none';
}

export function openAddMonModalForSandbox({ title = 'Add Sandbox Pokémon', initialData = null, onSave = null } = {}) {
  openAddMonModal();
  activeSandboxModalConfig = { onSave };
  const titleEl = document.getElementById('add-mon-title');
  if (titleEl) titleEl.textContent = title;

  if (initialData && initialData.Pokemon) {
    const mon = initialData;
    document.getElementById('add-mon-species').value = mon.Pokemon || '';
    const savedIngA = mon['Ingredient A'] || '';
    const savedIngB = mon['Ingredient B'] || '';
    const savedIngC = mon['Ingredient C'] || '';
    handleSpeciesSelect(mon.Pokemon || '');
    selectedIngs[1] = savedIngA || selectedIngs[1];
    selectedIngs[30] = savedIngB || selectedIngs[30];
    selectedIngs[60] = savedIngC || selectedIngs[60];
    document.querySelectorAll('.add-mon-ing-opt').forEach(opt => {
      const lvl = parseInt(opt.dataset.lvl);
      const matchVal = lvl === 1 ? selectedIngs[1] : lvl === 30 ? selectedIngs[30] : selectedIngs[60];
      if (opt.dataset.name === matchVal) {
        opt.style.background = '#bfdbfe'; opt.style.border = '1px solid #3b82f6'; opt.classList.add('active');
      } else {
        opt.style.background = '#f1f5f9'; opt.style.border = '1px solid transparent'; opt.classList.remove('active');
      }
    });

    document.getElementById('add-mon-nick').value = mon.Nickname || '';
    document.getElementById('add-mon-level').value = mon.Level || 30;
    const sleepHoursEl = document.getElementById('add-mon-sleep-hours');
    const savedSleepHours = getMonSleepHours(mon);
    if (sleepHoursEl) sleepHoursEl.value = savedSleepHours;
    updateAddMonRibbonPreview(savedSleepHours, mon.Pokemon || '');

    selectedNature = mon.Nature || 'Hardy';
    selectedMinted = isMonMinted(mon);
    setAddMonNature(selectedNature, selectedMinted);

    selectedSubskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
    try {
      const parsed = typeof mon.Subskills === 'string' ? JSON.parse(mon.Subskills || '[]') : (mon.Subskills || []);
      (Array.isArray(parsed) ? parsed : []).forEach(sk => {
        let lvl = parseInt(sk.level);
        if (lvl === 75) lvl = 70;
        if (lvl === 100) lvl = 80;
        if (selectedSubskills.hasOwnProperty(lvl) && sk.name) {
          selectedSubskills[lvl] = sk.name;
        }
      });
    } catch (e) { }
    renderSubskillPool();

    document.querySelectorAll('#add-mon-evos-grid .evo-btn').forEach(b => b.classList.remove('active'));
    const maxEvos = getMaxPriorEvolutions(mon.Pokemon || '');
    const savedEvos = Math.min(maxEvos, parseInt(mon.Evolutions) || 0);
    const evoNode = document.querySelector(`#add-mon-evos-grid .evo-btn[data-val="${savedEvos}"]`) || document.querySelector('#add-mon-evos-grid .evo-btn[data-val="0"]');
    if (evoNode) evoNode.classList.add('active');

    if (mon.Pokemon === 'Mew' && mon['Main Skill']) {
      const match = mon['Main Skill'].match(/^Versatile\s*\((.*?)\)$/i);
      selectedMewSkill = match ? match[1].trim() : mon['Main Skill'];
      updateMewSkillBarUI();
    } else {
      selectedMewSkill = 'Metronome';
    }

    const savedSeeds = parseInt(mon['Skill Seeds']) || 0;
    const monLvl = parseInt(mon.Level) || 30;
    const freeFloor = 1 + savedEvos + getAddMonUnlockedSLUBonus(monLvl);
    const editStats = getPokemonStats(mon.Pokemon || '');
    syncAddMonMainSkillLevelUI(editStats, freeFloor + savedSeeds);
    updateAddMonPreview();
  }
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

  const evoBtn = document.querySelector('#add-mon-evos-grid .evo-btn.active');
  const maxEvos = getMaxPriorEvolutions(species);
  const evos = maxEvos > 0 && evoBtn ? Math.min(maxEvos, parseInt(evoBtn.dataset.val) || 0) : 0;

  const freeFloor = 1 + evos + getAddMonUnlockedSLUBonus(level);
  const seeds = Math.max(0, selectedMainSkillLevel - freeFloor);

  const sleepHoursEl = document.getElementById('add-mon-sleep-hours');
  const sleepHours = sleepHoursEl ? Math.max(0, Math.floor(Number(sleepHoursEl.value) || 0)) : 0;

  const subskills = [];
  [10, 25, 50, 70, 80].forEach(lvl => {
    if (selectedSubskills[lvl]) subskills.push({ level: lvl, name: selectedSubskills[lvl] });
  });

  const mon = editingMonIndex !== null ? { ...globalData[editingMonIndex] } : {};
  mon["Pokemon"] = species;
  mon["Nickname"] = nick;
  mon["Level"] = level;
  mon["Nature"] = selectedNature;
  mon["Mint"] = !!selectedMinted;
  mon["Evolutions"] = evos;
  mon["Skill Seeds"] = seeds;
  mon["Sleep Hours"] = sleepHours;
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
  if (stats.name === 'Mew') {
    mon["Main Skill"] = `Versatile (${selectedMewSkill || 'Metronome'})`;
  } else {
    mon["Main Skill"] = stats.main_skill;
  }
  if (!mon.id) {
    mon.id = 'mon_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7);
  }

  // Pre-calculate ingredient amounts immediately
  try {
    const sim = calcProduction(species, level, resolveEffectiveNature(selectedNature, selectedMinted), subskills, mon["Ingredient B"], mon["Ingredient C"], evos, seeds, getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings(), null, mon["Main Skill"], mon["Ingredient A"], sleepHours);
    if (sim && sim.slotYields) {
      mon["Amount A"] = sim.slotYields[0] ? parseFloat(sim.slotYields[0].amount.toFixed(2)) : 0;
      mon["Amount B"] = sim.slotYields[1] ? parseFloat(sim.slotYields[1].amount.toFixed(2)) : 0;
      mon["Amount C"] = sim.slotYields[2] ? parseFloat(sim.slotYields[2].amount.toFixed(2)) : 0;
    }
  } catch (e) { }

  if (activeSandboxModalConfig && typeof activeSandboxModalConfig.onSave === 'function') {
    const cb = activeSandboxModalConfig.onSave;
    activeSandboxModalConfig = null;
    closeAddMonModal();
    cb(mon);
    return;
  }

  if (editingMonIndex !== null) {
    globalData[editingMonIndex] = mon;
    editingMonIndex = null;
  } else {
    globalData.push(mon);
  }
  setGlobalData(globalData);
  closeAddMonModal();
  renderApp();
  if (typeof window.reloadTeamStateAndRender === 'function') {
    const taTab = document.getElementById('team-analysis-tab');
    if (taTab && taTab.classList.contains('active-tab')) {
      window.reloadTeamStateAndRender();
    }
  }
}

export function handleClearRoster() {
  if (confirm("Are you sure you want to completely clear your Pokémon roster? This action cannot be undone unless you import a saved Sync backup.")) {
    clearRoster();
    renderApp();
  }
}
export function openEditMonModal(idxOrId) {
  activeSandboxModalConfig = null;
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
  const sleepHoursEl = document.getElementById('add-mon-sleep-hours');
  const savedSleepHours = getMonSleepHours(mon);
  if (sleepHoursEl) sleepHoursEl.value = savedSleepHours;
  updateAddMonRibbonPreview(savedSleepHours, mon.Pokemon || '');

  selectedNature = mon.Nature || 'Hardy';
  selectedMinted = isMonMinted(mon);
  setAddMonNature(selectedNature, selectedMinted);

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

  document.querySelectorAll('#add-mon-evos-grid .evo-btn').forEach(b => b.classList.remove('active'));
  const maxEvos = getMaxPriorEvolutions(mon.Pokemon || '');
  const savedEvos = Math.min(maxEvos, getInferedEvolutions(mon));
  const evoNode = document.querySelector(`#add-mon-evos-grid .evo-btn[data-val="${savedEvos}"]`) || document.querySelector('#add-mon-evos-grid .evo-btn[data-val="0"]');
  if (evoNode) evoNode.classList.add('active');

  if (mon.Pokemon === 'Mew' && mon['Main Skill']) {
    const match = mon['Main Skill'].match(/^Versatile\s*\((.*?)\)$/i);
    selectedMewSkill = match ? match[1].trim() : mon['Main Skill'];
    updateMewSkillBarUI();
  } else {
    selectedMewSkill = 'Metronome';
  }

  const savedSeeds = parseInt(getVal(mon, 'Skill Seeds')) || 0;
  const monLvl = parseInt(mon.Level) || 30;
  const freeFloor = 1 + savedEvos + getAddMonUnlockedSLUBonus(monLvl);
  const editStats = getPokemonStats(mon.Pokemon || '');
  syncAddMonMainSkillLevelUI(editStats, freeFloor + savedSeeds);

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
  window.openAddMonModalForSandbox = openAddMonModalForSandbox;
  window.closeAddMonModal = closeAddMonModal;
  window.updateDraftStatusBanner = updateDraftStatusBanner;
  window.renderCandyBagTab = renderCandyBagTab;
  window.openTagModal = openTagModal;
  window.closeTagModal = closeTagModal;
  window.addTagToActiveMon = addTagToActiveMon;
  window.removeTagFromActiveMon = removeTagFromActiveMon;
  window.clearAddMonSubskills = clearAddMonSubskills;
  window.setAddMonNature = setAddMonNature;
  window.openTabOrderModal = openTabOrderModal;
  window.closeTabOrderModal = closeTabOrderModal;
  window.moveCustomTab = moveCustomTab;
  window.resetCustomTabOrder = resetCustomTabOrder;
}

// ============================================================================
// CUSTOMIZABLE TAB ORDER (DESKTOP DRAG-AND-DROP + MODAL + 4-ICON MOBILE NAV)
// ============================================================================
const TAB_ORDER_STORAGE_KEY = 'ps_custom_tab_order_v1';
const ENABLE_INFOGRAPHICS_TAB = false; // Flip to true when Infographics is ready for release

const ALL_TAB_NAV_REGISTRY = [
  {
    id: 'dashboard-tab',
    label: 'Visual Dashboard',
    mobileLabel: 'Roster',
    desc: 'Your Pokémon box & daily yields',
    svg: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>'
  },
  {
    id: 'team-analysis-tab',
    label: 'Team Analysis',
    mobileLabel: 'Team',
    desc: '5-member synergy & energy sandbox',
    svg: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'
  },
  {
    id: 'evaluator-tab',
    label: 'Pokémon Evaluator',
    mobileLabel: 'Evaluator',
    desc: 'How Many More? & Box Rank',
    svg: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'
  },
  {
    id: 'team-optimizer-tab',
    label: 'Auto Team Generator',
    mobileLabel: 'Auto Team',
    desc: 'Exhaustive multi-threaded solver',
    svg: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3"/><path d="M15 1v3"/><path d="M9 20v3"/><path d="M15 20v3"/><path d="M20 9h3"/><path d="M20 14h3"/><path d="M1 9h3"/><path d="M1 14h3"/>'
  },
  {
    id: 'comparison-tab',
    label: 'Production Comparison',
    mobileLabel: 'Compare',
    desc: 'Side-by-side lab & breakpoints',
    svg: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>'
  },
  {
    id: 'pokedex-tab',
    label: 'Pokédex',
    mobileLabel: 'Pokédex',
    desc: 'Species reference & research areas',
    svg: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'
  },
  {
    id: 'infographics-tab',
    label: 'Infographics',
    mobileLabel: 'Charts',
    desc: 'Base Species & My Box charts',
    svg: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>'
  },
  {
    id: 'investment-seed-tab',
    label: 'Investment & Seed Optimizer',
    mobileLabel: 'Invest',
    desc: 'Level caps, Box #1 & Seed ROI',
    svg: '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>'
  },
  {
    id: 'meal-recipe-tab',
    label: 'Meal & Recipe Planner',
    mobileLabel: 'Meals',
    desc: 'Discovery, solver & ingredient pool',
    svg: '<path d="M2 12h20"/><path d="M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M4 8h16"/><path d="M12 4v4"/>'
  },
  {
    id: 'bag-tab',
    label: 'Candy & Item Bag',
    mobileLabel: 'Bag',
    desc: 'Manage species candies & items',
    svg: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>'
  }
];

const TAB_NAV_REGISTRY = ENABLE_INFOGRAPHICS_TAB
  ? ALL_TAB_NAV_REGISTRY
  : ALL_TAB_NAV_REGISTRY.filter(t => t.id !== 'infographics-tab');

const DEFAULT_TAB_ORDER = TAB_NAV_REGISTRY.map(t => t.id);

export function getCustomTabOrder() {
  try {
    const raw = localStorage.getItem(TAB_ORDER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const validSet = new Set(DEFAULT_TAB_ORDER);
        const cleaned = parsed.filter(id => validSet.has(id));
        DEFAULT_TAB_ORDER.forEach(id => {
          if (!cleaned.includes(id)) cleaned.push(id);
        });
        return cleaned;
      }
    }
  } catch (e) { /* ignore storage errors */ }
  return [...DEFAULT_TAB_ORDER];
}

function saveCustomTabOrder(order) {
  try {
    localStorage.setItem(TAB_ORDER_STORAGE_KEY, JSON.stringify(order));
  } catch (e) { /* ignore storage errors */ }
}

function getTabMeta(id) {
  return TAB_NAV_REGISTRY.find(t => t.id === id) || TAB_NAV_REGISTRY[0];
}

let desktopDragTabId = null;

export function applyCustomTabOrder() {
  const order = getCustomTabOrder();
  const activePanel = document.querySelector('.tab-content.active-tab');
  const activeTabId = activePanel ? activePanel.id : 'dashboard-tab';

  // 1. Reorder Desktop .tabs bar & enable drag-and-drop
  const desktopNav = document.querySelector('nav.tabs');
  if (desktopNav) {
    const reorderBtn = document.getElementById('desktop-tab-reorder-btn');
    order.forEach(tabId => {
      const btn = desktopNav.querySelector(`.tab-btn[data-target="${tabId}"]`);
      if (btn) {
        if (reorderBtn) desktopNav.insertBefore(btn, reorderBtn);
        else desktopNav.appendChild(btn);

        if (!btn.dataset.dndBound) {
          btn.dataset.dndBound = '1';
          btn.setAttribute('draggable', 'true');
          btn.addEventListener('dragstart', (e) => {
            desktopDragTabId = tabId;
            btn.classList.add('dragging');
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', tabId);
            }
          });
          btn.addEventListener('dragend', () => {
            desktopDragTabId = null;
            desktopNav.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('dragging', 'drag-over'));
          });
          btn.addEventListener('dragover', (e) => {
            if (!desktopDragTabId || desktopDragTabId === tabId) return;
            e.preventDefault();
            btn.classList.add('drag-over');
          });
          btn.addEventListener('dragleave', () => {
            btn.classList.remove('drag-over');
          });
          btn.addEventListener('drop', (e) => {
            e.preventDefault();
            btn.classList.remove('drag-over');
            if (!desktopDragTabId || desktopDragTabId === tabId) return;
            const cur = getCustomTabOrder();
            const fromIdx = cur.indexOf(desktopDragTabId);
            const toIdx = cur.indexOf(tabId);
            if (fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx) {
              const [moved] = cur.splice(fromIdx, 1);
              cur.splice(toIdx, 0, moved);
              saveCustomTabOrder(cur);
              applyCustomTabOrder();
            }
          });
        }
      }
    });
  }

  // 2. Rebuild Mobile Bottom Navigation Bar (First 4 Pinned Tabs + More Button = 5 slots)
  const mobNav = document.getElementById('mobile-bottom-nav');
  if (mobNav) {
    const top4 = order.slice(0, 4);
    const top4Html = top4.map(tabId => {
      const m = getTabMeta(tabId);
      const isAct = activeTabId === tabId;
      return `
        <button type="button" class="mob-nav-btn ${isAct ? 'active' : ''}" data-target="${tabId}" onclick="window.switchTab('${tabId}')">
          <svg class="w-6 h-6 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${m.svg}</svg>
          <span class="mob-nav-label">${m.mobileLabel}</span>
        </button>
      `;
    }).join('');
    const isMoreActive = !top4.includes(activeTabId);
    mobNav.innerHTML = `
      ${top4Html}
      <button type="button" class="mob-nav-btn ${isMoreActive ? 'active' : ''}" id="mob-nav-more-btn" data-target="more" onclick="window.openMobileMoreSheet()">
        <svg class="w-6 h-6 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>
        </svg>
        <span class="mob-nav-label">More</span>
      </button>
    `;
  }

  // 3. Rebuild Mobile More Drawer Grid (Remaining 5 Tabs in Custom Order)
  const moreGrid = document.querySelector('#mobile-more-modal .mobile-more-grid');
  if (moreGrid) {
    const rest = order.slice(4);
    moreGrid.innerHTML = rest.map(tabId => {
      const m = getTabMeta(tabId);
      const isAct = activeTabId === tabId;
      return `
        <button type="button" class="mobile-more-item ${isAct ? 'active' : ''}" data-tab="${tabId}" onclick="window.switchTab('${tabId}'); window.closeMobileMoreSheet();">
          <svg class="w-5 h-5 mob-more-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${m.svg}</svg>
          <div><strong>${m.label}</strong><span>${m.desc}</span></div>
        </button>
      `;
    }).join('');
  }
}

export function initCustomTabOrder() {
  applyCustomTabOrder();
}

function renderTabOrderModalList() {
  const listEl = document.getElementById('tab-order-modal-list');
  if (!listEl) return;
  const order = getCustomTabOrder();
  let html = `<div class="tab-order-section-lbl pinned">Mobile Bottom Bar (Top 4 Pinned)</div>`;
  order.forEach((tabId, idx) => {
    if (idx === 4) {
      html += `<div class="tab-order-section-lbl">More Menu (#5–#9)</div>`;
    }
    const m = getTabMeta(tabId);
    html += `
      <div class="tab-order-row ${idx < 4 ? 'is-pinned' : ''}" data-tab-idx="${idx}">
        <span class="tab-order-rank">${idx + 1}</span>
        <svg class="tab-order-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${m.svg}</svg>
        <div class="tab-order-txt">
          <strong>${m.label}</strong>
          <span>${idx < 4 ? `Bottom Bar: ${m.mobileLabel}` : m.desc}</span>
        </div>
        <div class="tab-order-arrows">
          <button type="button" class="tab-order-move-btn" ${idx === 0 ? 'disabled' : ''} onclick="window.moveCustomTab(${idx}, -1)" title="Move up" aria-label="Move up">&#9650;</button>
          <button type="button" class="tab-order-move-btn" ${idx === order.length - 1 ? 'disabled' : ''} onclick="window.moveCustomTab(${idx}, 1)" title="Move down" aria-label="Move down">&#9660;</button>
        </div>
      </div>
    `;
  });
  listEl.innerHTML = html;
}

export function openTabOrderModal() {
  renderTabOrderModalList();
  const modal = document.getElementById('tab-order-modal');
  if (modal) modal.style.display = 'flex';
}

export function closeTabOrderModal() {
  const modal = document.getElementById('tab-order-modal');
  if (modal) modal.style.display = 'none';
}

export function moveCustomTab(index, delta) {
  const order = getCustomTabOrder();
  const nextIdx = index + delta;
  if (index < 0 || nextIdx < 0 || index >= order.length || nextIdx >= order.length) return;
  const [moved] = order.splice(index, 1);
  order.splice(nextIdx, 0, moved);
  saveCustomTabOrder(order);
  applyCustomTabOrder();
  renderTabOrderModalList();
}

export function resetCustomTabOrder() {
  saveCustomTabOrder([...DEFAULT_TAB_ORDER]);
  applyCustomTabOrder();
  renderTabOrderModalList();
}
