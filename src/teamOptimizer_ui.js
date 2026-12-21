// ============================================================================
// src/teamOptimizer_ui.js
// UI Controller for Auto Team Generator v2 (Static Exhaustive + Diverse Archetypes)
// AND 7-Day Weekly Swap Planner (Monday -> Sunday)
// ============================================================================

import {
  runExhaustiveTeamOptimizer,
  stopTeamOptimizer,
  getIsOptimizerRunning,
  getSpecialFlag,
  isLegalSpecialTeam,
  CANONICAL_INGREDIENTS
} from './teamOptimizer.js?v=307';
import {
  runWeeklySwapOptimizer,
  stopWeeklyOptimizer,
  getIsWeeklyOptimizerRunning,
  WEEK_DAYS,
  SWAP_BUDGET_PRESETS,
  getCategoryRecipesForWeekly
} from './weeklyOptimizer.js?v=307';
import {
  runIntraDaySwitchOptimizer,
  stopIntraDayOptimizer,
  getIsIntraDayOptimizerRunning,
  INTRADAY_PRESETS
} from './intraDayOptimizer.js?v=307';
import {
  getCurrentRoster,
  getVal,
  getSpriteFromMonData,
  slugify
} from './excelParser.js?v=307';
import {
  ISLAND_DB,
  currentIsland,
  islandAreaBonuses,
  getActiveFavoriteBerries,
  isMaxSkillInvestment,
  getIsGoodCampActive,
  getBenchmarkLevel,
  isCurrentBenchmark,
  expertWeeklyBonus,
  setExpertWeeklyBonus,
  getRecipeLevel
} from './state.js?v=307';
import { getPokemonStats, getMainSkillIconPath } from './pokemonData.js?v=307';
import { renderIcon } from './icons.js?v=307';
import { escapeHtml, recipeSlugify } from './ui.js?v=307';
import {
  loadTeamIntoSandbox,
  saveWeeklyScheduleAsTeamSessions,
  openSharedRosterPickerModal
} from './teamAnalysis_ui.js?v=307';
import { simulateTeam } from './teamAnalysis.js?v=307';
import { isMonMinted, MINT_ICON_PATH } from './calculator.js?v=307';
import { renderAllEventStatusBanners } from './eventPlanner_ui.js?v=307';
import { getSnorlaxRankForStrength, getSnorlaxRankIconPath } from './researchAreasData.js?v=307';
import {
  createUnifiedPickerState,
  renderUnifiedRosterFilterBar,
  attachUnifiedRosterFilterListeners,
  filterRosterByUnifiedState,
  renderUnifiedPickerCard
} from './rosterFilters.js?v=307';

const optPinFilterState = createUnifiedPickerState();
const optExcludeFilterState = createUnifiedPickerState();
import {
  resolveEffectiveBerriesAndExpert,
  getEffectiveEventConfigForTab,
  computeCookingEventMetrics,
  getEventSummaryBadges
} from './eventPlanner.js?v=307';

  // Local UI state for Optimizer (Static + Intra-Day Multi-Switch + Weekly Swap Planner)
let optState = {
  optimizerMode: 'static', // 'static' | 'intraday' | 'weekly'
  selectedIsland: 'Greengrass Isle',
  greengrassBerries: ['Grepa', 'Leppa', 'Oran'],
  selectedCategory: 'ALL', // 'ALL' | 'Curry' | 'Salad' | 'Dessert'
  basePotSize: 87,
  expertBonus: 'none', // 'none' | 'berry' | 'ingredient' | 'skill'
  _syncedWeeklyBonus: undefined,
  pinnedMonIds: [],
  excludedMonIds: [],
  mobileSettingsOpen: false,
  // v2 Static Strategy Controls
  objective: 'total', // 'total' | 'cooking' | 'berry_skill' | 'dream_shards'
  speedPreset: 'balanced', // 'fast' | 'balanced' | 'deep'
  resultsView: 'top5', // 'top5' | 'archetypes'
  targetRecipeName: '', // '' = Any Best Dish
  targetMinCooks: 1, // 1 | 2 | 3
  // Energy & Calculation Toggles
  enforceBedtimeEnergy: false,
  morningTriggerBank: false,
  forceMaxEnergy: false,
  showCalcParams: false,
  // Static Results & Live Progress
  lastResults: null,
  streamingBest: null,
  progressInfo: null,
  // Weekly 7-Day Swap Planner Controls & Results
  swapBudgetMode: 'max_2', // 'sunday_only' | 'max_1' | 'max_2' (default) | 'free'
  bagCapacity: 700,
  autoSuggestPrep: false,
  showStartBagEditor: false,
  initialBag: {}, // { 'Fancy Apple': qty, ... }
  perDayPins: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] },
  lastWeeklyResult: null,
  weeklyProgress: null,
  weeklyExportMessage: '',
  // Intra-Day Multi-Switch Controls & Results
  intraDayPreset: '2_switches', // '1_switch' | '2_switches' | '3_switches'
  intraDayMode: 'repeatable', // 'repeatable' | 'sunday_peak'
  intraDayMaxSwaps: 5, // 2 = Quick Swaps, 5 = Full Rotation
  lastIntraDayResult: null,
  intraDayProgress: null,
  // Modals
  showPinModal: false,
  showExcludeModal: false,
};

const OPT_ISLAND_ART_MAP = {
  'Greengrass Isle': 'assets/Islands/Greengrass_Isle.png',
  'Cyan Beach': 'assets/Islands/Cyan_Beach.png',
  'Taupe Hollow': 'assets/Islands/Taupe_Hollow.png',
  'Snowdrop Tundra': 'assets/Islands/Snowdrop_Tundra.png',
  'Lapis Lakeside': 'assets/Islands/Lapis_Lakeside.png',
  'Old Gold Power Plant': 'assets/Islands/Old_Gold_Power_Plant.png',
  'Amber Canyon': 'assets/Islands/Amber_Canyon.png',
  'Greengrass Expert': 'assets/Islands/greengrassexpert.png',
  'Cyan Expert': 'assets/Islands/Cyan Beach Expert.png'
};

export const OPTIMIZER_ISLANDS = [
  { name: 'Greengrass Isle', icon: 'assets/Islands/Greengrass_Isle.png', short: 'Greengrass', berries: [] },
  { name: 'Cyan Beach', icon: 'assets/Islands/Cyan_Beach.png', short: 'Cyan', berries: ['Oran', 'Pecha', 'Pamtre'] },
  { name: 'Taupe Hollow', icon: 'assets/Islands/Taupe_Hollow.png', short: 'Taupe', berries: ['Leppa', 'Figy', 'Sitrus'] },
  { name: 'Snowdrop Tundra', icon: 'assets/Islands/Snowdrop_Tundra.png', short: 'Snowdrop', berries: ['Rawst', 'Persim', 'Wiki'] },
  { name: 'Lapis Lakeside', icon: 'assets/Islands/Lapis_Lakeside.png', short: 'Lapis', berries: ['Durin', 'Mago', 'Cheri'] },
  { name: 'Old Gold Power Plant', icon: 'assets/Islands/Old_Gold_Power_Plant.png', short: 'OGPP', berries: ['Grepa', 'Bluk', 'Belue'] },
  { name: 'Amber Canyon', icon: 'assets/Islands/Amber_Canyon.png', short: 'Amber', berries: ['Lum', 'Yache', 'Chesto'] }
];

export const ALL_BERRY_NAMES = [
  'Grepa', 'Leppa', 'Oran', 'Durin', 'Mago', 'Yache', 'Wiki', 'Rawst',
  'Persim', 'Cheri', 'Pamtre', 'Chesto', 'Figy', 'Sitrus', 'Lum', 'Bluk',
  'Belue', 'Pecha'
];

export function initTeamOptimizer() {
  const container = document.getElementById('team-optimizer-container');
  if (!container) return;
  if (typeof window !== 'undefined') {
    window.applyForcedEventDishCategory = (cat) => {
      if (cat && ['ALL', 'Curry', 'Salad', 'Dessert'].includes(cat)) {
        optState.selectedCategory = cat;
        optState.targetRecipeName = '';
        renderTeamOptimizer();
      }
    };
  }
  renderTeamOptimizer();
}

export function renderTeamOptimizerTab() {
  if (currentIsland) {
    optState.selectedIsland = currentIsland;
  }
  if (ISLAND_DB[currentIsland]?.expertBonus && expertWeeklyBonus !== optState._syncedWeeklyBonus) {
    optState.expertBonus = expertWeeklyBonus || 'none';
    optState._syncedWeeklyBonus = expertWeeklyBonus;
  }
  if (typeof window.syncAllCompactControls === 'function') {
    window.syncAllCompactControls();
  }
  renderTeamOptimizer();
}

function resolveOptimizerExpertContext(island, favBerries) {
  const islandInfo = ISLAND_DB[island] || ISLAND_DB['Greengrass Isle'];
  const effectiveEventConfig = typeof getEffectiveEventConfigForTab === 'function'
    ? getEffectiveEventConfigForTab('teamOptimizer')
    : null;
  const resolved = resolveEffectiveBerriesAndExpert({
    islandName: island,
    islandInfo,
    defaultFavBerries: favBerries || [],
    expertBonus: optState.expertBonus || 'none',
    eventConfig: effectiveEventConfig
  });
  return {
    islandInfo,
    favBerries: resolved.favBerries,
    expertSettings: resolved.expertSettings,
    isExpertMode: resolved.isExpertMode,
    eventConfig: effectiveEventConfig
  };
}

function renderExpertStatusText(ctx) {
  if (!ctx || !ctx.isExpertMode) {
    return '<span class="opt-expert-status-off">Standard mode &mdash; no Expert modifiers</span>';
  }
  const es = ctx.expertSettings || {};
  const main = es.expertMainBerry || es.mainBerry || '';
  const isCyanExpert = es.island === 'Cyan Expert';
  const speedTooltip = isCyanExpert
    ? 'Cyan Expert mode: main favorite +20% speed &amp; +1 skill level, non-favorites -35% speed'
    : 'Expert mode: main favorite +10% speed &amp; +1 skill level, non-favorites -15% speed';
  const bonus = optState.expertBonus || 'none';
  const parts = [];
  if (bonus === 'berry') parts.push(`Berry <b>&times;2.4</b> on all 3 fav berries (main ${main} + subs)`);
  else if (bonus === 'ingredient') parts.push('Ingredient <b>+1</b> (<b>+2</b> specialists) on favorite-berry Pok&eacute;mon');
  else if (bonus === 'skill') parts.push('Skill trigger <b>&times;1.25</b> on favorite-berry Pok&eacute;mon');
  else parts.push(`No weekly bonus &bull; main fav ${main} &times;2.0`);
  return `<span class="opt-expert-status-on" title="${speedTooltip}">&#10003; ${parts.join('')}</span>`;
}

function getOptimizerAreaBonus(island) {
  return (islandAreaBonuses && islandAreaBonuses[island]) || 0;
}

function countTotalPerDayPins() {
  let c = 0;
  for (let d = 0; d < 7; d++) {
    c += (optState.perDayPins[d] || []).length;
  }
  return c;
}

function getOptimizerSignature(modeOverride = null) {
  const mode = modeOverride || optState.optimizerMode || 'static';
  const island = currentIsland || optState.selectedIsland || 'Greengrass Isle';
  const defaultFavs = (typeof getActiveFavoriteBerries === 'function' && getActiveFavoriteBerries().length > 0)
    ? getActiveFavoriteBerries()
    : (ISLAND_DB[island]?.berries || []);
  const expertCtx = resolveOptimizerExpertContext(island, defaultFavs);
  return JSON.stringify([
    mode,
    island, getOptimizerAreaBonus(island), optState.expertBonus, optState.selectedCategory,
    optState.basePotSize || 87,
    optState.objective || 'total',
    optState.targetRecipeName || '',
    optState.targetMinCooks || 1,
    getActivePlannedMealNames(),
    getIsGoodCampActive(), getBenchmarkLevel(), !!isMaxSkillInvestment,
    optState.enforceBedtimeEnergy, optState.morningTriggerBank, optState.forceMaxEnergy,
    [...optState.pinnedMonIds].sort(), [...optState.excludedMonIds].sort(),
    expertCtx.favBerries,
    expertCtx.eventConfig || null,
    mode === 'weekly' ? [
      optState.swapBudgetMode,
      optState.bagCapacity,
      optState.autoSuggestPrep,
      optState.initialBag,
      optState.perDayPins
    ] : optState.speedPreset
  ]);
}

function getActivePlannedMealNames() {
  const slots = (typeof window !== 'undefined' && window.appState?.plannedMeals) ? window.appState.plannedMeals : null;
  if (!slots) return [];
  return [1, 2, 3].map(i => {
    const v = slots[i];
    return typeof v === 'string' ? v : (v?.name || null);
  }).filter(Boolean);
}

function formatSimCookedSummary(cookedList) {
  if (!Array.isArray(cookedList) || cookedList.length === 0) return 'Mixed Recipe';
  const map = new Map();
  cookedList.forEach(r => {
    const n = r?.name || 'Recipe';
    map.set(n, (map.get(n) || 0) + 1);
  });
  return Array.from(map.entries()).map(([n, cnt]) => `${cnt}x ${n}`).join(' + ');
}

function computeTeamBreakdown(team, ctx) {
  try {
    const slots = team.members.map(m => ({ mon: m, overrideLevel: null }));
    const sim = simulateTeam(slots, {
      island: ctx.island,
      favoriteBerries: ctx.favBerries,
      areaBonus: ctx.areaBonus,
      isMaxSkillInvestment: !!isMaxSkillInvestment,
      activeMealIngredients: {},
      expertSettings: ctx.expertSettings,
      period: 'daily',
      benchmarkLevel: getBenchmarkLevel(),
      eventConfig: ctx.eventConfig || null,
      isGoodCamp: getIsGoodCampActive(),
      sleepSwapMode: !!optState.enforceBedtimeEnergy,
      morningTriggerBank: !!optState.morningTriggerBank,
      forceMaxEnergy: !!optState.forceMaxEnergy,
      basePotSize: optState.basePotSize || 87,
      category: optState.selectedCategory || 'ALL',
      plannedRecipeNames: ctx.plannedRecipeNames || getActivePlannedMealNames()
    });
    const activeMembers = (sim.members || []).filter(Boolean);
    const avgSpeedMult = activeMembers.length > 0
      ? activeMembers.reduce((sum, m) => sum + (Number(m.energyMultiplier) || 1), 0) / activeMembers.length
      : 1.0;

    const members = sim.members.map(m => m ? {
      berry: m.berryStrength || 0,
      ing: m.ingStrength || 0,
      skill: m.skillStrength || 0,
      total: m.totalStrength || 0,
      berryPct: m.berryPct || 0,
      ingPct: m.ingPct || 0,
      skillPct: m.skillPct || 0,
      teamSharePct: m.teamSharePct || 0,
      ingYields: (m.ingYields || []).map(y => y.name),
      berryName: m.berryName,
      directProduction: m.directProduction || null,
      skillSynergyPanel: m.skillSynergyPanel || null
    } : null);

    const audit = {
      dailyEquivalentStrength: sim.dailyEquivalentStrength || 0,
      weeklyEquivalentStrength: sim.weeklyEquivalentStrength || ((sim.dailyEquivalentStrength || 0) * 7),
      favoredMatchCount: activeMembers.filter(m => m.isFavorite).length,
      hasMainFavMatch: activeMembers.some(m => m.isMainFav),
      areaBonus: ctx.areaBonus || 0,
      hbCount: sim.totalHelpingBonusCount || 0,
      hbBoostPct: Number(sim.teamHBSpeedBoost) || 0,
      erbCount: sim.totalERBCount || 0,
      morningBaseline: sim.morningEnergyBaseline || 100,
      avgSpeedMult,
      bedtimeEndingEnergy: sim.bedtimeEndingEnergy ?? 100,
      potUsed: sim.potUsed || 0,
      dailyMaxPotSlots: sim.dailyMaxPotSlots || 261,
      cookedRecipesList: sim.cookedRecipesList || [],
      cookedRecipesCount: (sim.cookedRecipesList || []).length,
      cookedRecipesSummary: formatSimCookedSummary(sim.cookedRecipesList),
      totalTastyChance: sim.totalTastyChance || 0,
      totalTeamBerryJuice: sim.totalTeamBerryJuice || 0,
      totalTeamCandies: sim.totalTeamCandies || 0,
      critMultiplier: sim.cookingSummary?.weekdayCritMult || 2.0,
      dishStrengthMult: sim.cookingSummary?.dishStrengthMult || 1.0,
      hasEonDuo: !!sim.hasEonDuo,
      helperBoostActive: activeMembers.some(m => (m.skillName || '').includes('Helper Boost')),
      psystrikeActive: activeMembers.some(m => (m.skillName || '').includes('Psystrike')),
      isGoodCamp: getIsGoodCampActive(),
      expertBonus: ctx.expertSettings?.isExpertMode ? (ctx.expertSettings.bonus || 'none') : 'none',
      workerDiff: Math.abs((team.totalStr || team.score || 0) - (sim.dailyEquivalentStrength || 0))
    };

    return { members, audit };
  } catch (err) {
    console.error('[TeamOptimizer] breakdown simulation failed:', err);
    return { members: [], audit: null };
  }
}

const OPT_SUBSKILL_ACRONYMS = {
  "Berry Finding S": "BFS",
  "Helping Bonus": "HB",
  "Helping Speed M": "HSM",
  "Helping Speed S": "HSS",
  "Ingredient Finder M": "IFM",
  "Ingredient Finder S": "IFS",
  "Skill Trigger M": "STM",
  "Skill Trigger S": "STS",
  "Skill Level Up M": "SLUM",
  "Skill Level Up S": "SLUS",
  "Inventory Up L": "InvL",
  "Inventory Up M": "InvM",
  "Inventory Up S": "InvS",
  "Sleep EXP Bonus": "SEB",
  "Research EXP Bonus": "REB",
  "Dream Shard Bonus": "DSB",
  "Energy Recovery Bonus": "ERB"
};

function getOptSubskillBadgeInfo(name) {
  const cleanName = (name || '').trim();
  const acronym = OPT_SUBSKILL_ACRONYMS[cleanName] || cleanName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 4);
  const lower = cleanName.toLowerCase();
  let cls = 'sub-white';
  if (['berry finding s', 'helping bonus', 'skill level up m', 'sleep exp bonus', 'energy recovery bonus', 'dream shard bonus', 'research exp bonus'].includes(lower)) {
    cls = 'sub-gold';
  } else if (['helping speed m', 'ingredient finder m', 'skill trigger m', 'skill level up s', 'inventory up l', 'inventory up m'].includes(lower)) {
    cls = 'sub-silver';
  }
  return { acronym, cls, fullName: cleanName };
}

function renderMemberBreakdown(b) {
  if (!b) return '';
  const fmt = n => Math.round(n).toLocaleString();
  const berryImg = b.berryName
    ? `<img src="assets/berries/${slugify(b.berryName)}.png" class="opt-mb-icon" alt="${b.berryName}" onerror="this.style.display='none'"/>`
    : `<img src="assets/berries/grepa.png" class="opt-mb-icon" alt="Berry" onerror="this.style.display='none'"/>`;
  const ingIcons = (b.ingYields || []).slice(0, 3).map(n =>
    `<img src="assets/ingredients/${slugify(n)}.png" class="opt-mb-icon" alt="${n}" title="${n}" onerror="this.style.display='none'"/>`
  ).join('') || `<img src="assets/ingredients/fancyapple.png" class="opt-mb-icon" alt="Ing" onerror="this.style.display='none'"/>`;

  const dp = b.directProduction;
  const berryCountTxt = dp?.berry?.count ? `${dp.berry.count}` : '';
  const ingCountTxt = dp?.ingredient?.count ? `${dp.ingredient.count}` : '';

  const sp = b.skillSynergyPanel || {
    skillName: dp?.skill?.skillName || 'Main Skill',
    skillLevel: dp?.skill?.skillLevel || 6,
    procsCount: dp?.skill?.procs || '0.00',
    baseSkillChipsHtml: `<span class="rx-val-chip str"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="opt-inline-str-icon" alt=""/>+${fmt(b.skill)}</span>`,
    berryBurstStripHtml: '',
    incomingChipsHtml: ''
  };
  const skillIconPath = getMainSkillIconPath(sp.skillName || '');

  const shareVal = Number(b.teamSharePct || 0);
  const shareFormatted = shareVal.toFixed(1);
  const bPct = Math.max(0, Math.min(100, Number(b.berryPct || 0)));
  const iPct = Math.max(0, Math.min(100, Number(b.ingPct || 0)));
  const sPct = Math.max(0, Math.min(100, 100 - bPct - iPct));

  return `
    <div class="opt-total-out-block">
      <div class="opt-total-out-row">
        <span class="opt-total-out-label"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="opt-inline-str-icon" alt=""/>TOTAL</span>
        <strong class="opt-total-out-val">+${fmt(b.total)}</strong>
      </div>
      <div class="opt-contrib-bar" title="Berry ${bPct.toFixed(0)}% | Ing ${iPct.toFixed(0)}% | Skill ${sPct.toFixed(0)}%">
        <span class="opt-cbar-berry" style="width:${bPct}%;"></span>
        <span class="opt-cbar-ing" style="width:${iPct}%;"></span>
        <span class="opt-cbar-skill" style="width:${sPct}%;"></span>
      </div>
    </div>
    <div class="opt-compact-bi-grid" title="Direct personal daily Berry &amp; Ingredient output">
      <div class="opt-bi-cell berry">
        <div class="opt-bi-top">${berryImg}<span>${berryCountTxt || '0'}</span></div>
        <div class="opt-bi-val"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="opt-inline-str-icon" alt=""/>+${fmt(b.berry)}</div>
      </div>
      <div class="opt-bi-cell ing">
        <div class="opt-bi-top"><span class="opt-bi-ings">${ingIcons}</span><span>${ingCountTxt || '0'}</span></div>
        <div class="opt-bi-val"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="opt-inline-str-icon" alt=""/>+${fmt(b.ing)}</div>
      </div>
    </div>
    <div class="team-metric-block rx-direct-skill-block opt-skill-box">
      <div class="rx-skill-box-header opt-skill-hdr">
        <div class="opt-skill-title-wrap">
          <img src="${skillIconPath}" class="opt-skill-main-icon" alt="" onerror="this.src='assets/main_skill_seed.png'"/>
          <strong class="rx-skill-name">${sp.skillName}</strong>
        </div>
        <span class="rx-skill-meta">${sp.procsCount} procs &bull; Lv.${sp.skillLevel}</span>
      </div>
      <div class="rx-skill-base-vals">
        ${sp.baseSkillChipsHtml}
      </div>
      ${sp.berryBurstStripHtml ? `<div class="rx-berry-burst-strip">${sp.berryBurstStripHtml}</div>` : ''}
    </div>
    ${sp.incomingChipsHtml ? `<div class="rx-synergy-attribution-panel">${sp.incomingChipsHtml}</div>` : ''}
    <div class="team-share-footer" title="Team Contribution Share: ${shareFormatted}% of total team output">
      <div class="team-share-row">
        <span class="team-share-label">TEAM SHARE</span>
        <strong class="team-share-val">${shareFormatted}%</strong>
      </div>
      <div class="team-share-bar-track">
        <div class="team-share-bar-fill" style="width: ${Math.min(100, Math.max(0, shareVal))}%;"></div>
      </div>
    </div>
  `;
}

function renderActiveCalculationParamsPanel({ targetIsland, targetBonus, expertCtx, isCamp, benchmarkLevel, isMaxSkill }) {
  const cookingMetrics = computeCookingEventMetrics(expertCtx?.eventConfig, 'daily');
  const cookingSummary = computeCookingEventMetrics(expertCtx?.eventConfig, 'daily', 0);
  const favBerries = expertCtx?.favBerries || [];
  const areaMult = (1 + (Number(targetBonus) || 0) / 100).toFixed(2);
  const basePot = Math.max(21, Math.min(87, Number(optState.basePotSize) || 87));
  const effectivePot = Math.round(basePot * (isCamp ? 1.5 : 1.0));
  const dailyBasePot = effectivePot * 3;
  const critMult = cookingSummary?.weekdayCritMult || 2.0;
  const dishMult = cookingSummary?.dishStrengthMult || 1.0;
  const evBadges = expertCtx?.eventConfig ? getEventSummaryBadges(expertCtx.eventConfig) : [];
  const isWeekly = optState.optimizerMode === 'weekly';

  let expertSummary = 'Standard Mode (Favored Berries 2.0x)';
  if (expertCtx?.isExpertMode) {
    const mainB = expertCtx.expertSettings?.expertMainBerry || expertCtx.expertSettings?.mainBerry || '';
    const bonus = optState.expertBonus || 'none';
    const isCyan = targetIsland === 'Cyan Expert';
    const mainSpd = isCyan ? '+20%' : '+10%';
    const offSpd = isCyan ? '-35%' : '-15%';
    const bonusDesc = bonus === 'berry'
      ? `All Fav Berries 2.4x (Main: ${mainB})`
      : (bonus === 'ingredient'
        ? 'Fav Ing +1/+1.5 (+2 Specialists)'
        : (bonus === 'skill' ? 'Fav Skill Trigger 1.25x' : 'Standard 2.0x Main/Sub Berries'));
    expertSummary = `Expert (${bonusDesc}; Main Spd ${mainSpd}, +1 Skill Lv; Off ${offSpd})`;
  }

  return `
    <details class="team-opt-params-panel" id="team-opt-params-details" ${optState.showCalcParams ? 'open' : ''}>
      <summary class="team-opt-params-summary">
        <span class="team-opt-params-title-wrap">
          ${renderIcon('filter', { size: 15, className: 'team-opt-params-icon' })}
          <span class="team-opt-params-title">Active Calculation Parameters</span>
          <span class="team-opt-params-subpill">1:1 Team Analysis Parity</span>
        </span>
        <span class="team-opt-params-preview">
          <span class="opt-param-chip">${targetIsland} (+${targetBonus}%)</span>
          <span class="opt-param-chip">Bench Lv.${benchmarkLevel}</span>
          <span class="opt-param-chip">Pot ${effectivePot}/meal (${dailyBasePot}/day)</span>
          <span class="opt-param-chip">${optState.enforceBedtimeEnergy ? (isWeekly ? 'Bedtime >=130% (Sun Relaxed)' : 'Bedtime >=130%') : 'All Energy'}</span>
          <span class="team-opt-params-caret" aria-hidden="true"></span>
        </span>
      </summary>
      <div class="team-opt-params-grid">
        <div class="team-opt-param-card">
          <div class="param-card-hdr">${renderIcon('star', { size: 14 })} Island &amp; Expert Modifiers</div>
          <ul class="param-card-list">
            <li><strong>Island / Area:</strong> ${targetIsland} (+${targetBonus}% &rarr; ${areaMult}x)</li>
            <li><strong>Favored Berries:</strong>
              <span class="param-berry-row">
                ${favBerries.map(b => `<span class="param-berry-chip"><img src="assets/berries/${slugify(b)}.png" alt="${b}"/> ${b}</span>`).join('')}
              </span>
            </li>
            <li><strong>Expert Rule:</strong> ${expertSummary}</li>
            <li><strong>Event Rules:</strong> ${evBadges.length > 0 ? evBadges.map(b => b.text).join(' &bull; ') : 'None active'}</li>
          </ul>
        </div>

        <div class="team-opt-param-card">
          <div class="param-card-hdr">${renderIcon('heartPulse', { size: 14 })} Energy Mode &amp; Curve</div>
          <ul class="param-card-list">
            <li><strong>Morning Baseline:</strong> 100% team wake cap (105% self-ERB; 88% -Energy w/ 0x ERB${cookingMetrics?.bonusMealEnergy ? '; +15 Meal Energy' : ''})</li>
            <li><strong>Bedtime Target:</strong> ${optState.enforceBedtimeEnergy ? (isWeekly ? '&ge;130% Mon&ndash;Sat, automatically relaxed Sunday night' : 'Strictly &ge;130% min slot bedtime (Sleep-Swap)') : 'Unfiltered (All energy curves evaluated)'}</li>
            <li><strong>Weekly Persistence:</strong> ${isWeekly ? 'Morning Swap overnight sleep +5% Box Sleep Recovery for benched mons' : 'Static daily curve (Morning Trigger Bank: ' + (optState.morningTriggerBank ? 'ON' : 'OFF') + ')'}</li>
            <li><strong>Speed Curve:</strong> ${optState.forceMaxEnergy ? 'Force Max 150% Override (2.22x)' : '80%+: 2.22x | 60-79%: 1.92x | 40-59%: 1.72x | 0-39.9%: 1.00x'}</li>
          </ul>
        </div>

        <div class="team-opt-param-card">
          <div class="param-card-hdr">${renderIcon('cookingPot', { size: 14 })} Cooking &amp; Skill Ingredients</div>
          <ul class="param-card-list">
            <li><strong>Meal Solver:</strong> Exact Optimal 3-Meal Combination Solver (${optState.selectedCategory}${optState.targetRecipeName ? ` &bull; Lock: ${optState.targetMinCooks}x ${escapeHtml(optState.targetRecipeName)}` : ''})</li>
            <li><strong>Skill Ingredients:</strong> Deterministic Draw &amp; Plus Slot A unlock recipes; Random 20-Ing Magnet/Present/Bulk Up strictly pot-capped filler</li>
            <li><strong>Pot Capacity:</strong> ${effectivePot}/meal (${dailyBasePot}/day${isCamp ? ' w/ Good Camp 1.5x' : ''}${isWeekly ? '; Sun 2x + Sat->Sun <=+200 carry' : ''})</li>
            <li><strong>Dish &amp; Tasty Crit:</strong> ${dishMult.toFixed(2)}x Dish &bull; ${isWeekly ? 'Markov carry (+70% cap; Mon-Sat 10%@2x -> Sun 30%@3x)' : `${critMult.toFixed(2)}x Crit`}</li>
          </ul>
        </div>

        <div class="team-opt-param-card">
          <div class="param-card-hdr">${renderIcon('zap', { size: 14 })} Discovery &amp; Synergy Guarantees</div>
          <ul class="param-card-list">
            <li><strong>Full-Box Stage 1:</strong> Scans 100% of eligible Box (off-berry carries, mono-type Legendaries, top-8 recipes, Plus/Minus, Dream Shards)</li>
            <li><strong>Stage 2 Engine:</strong> Stratified guaranteed pool + balanced pair sharding + exact Branch-and-Bound pruning</li>
            <li><strong>Eon Duo &amp; Psystrike:</strong> Canonical DB Draco Meteor/Heal Pulse resonance; ${isWeekly ? 'Persistent weekly Mago Zone (+24% cap stays after swap)' : 'Psystrike 7-day 24% ramp'}</li>
            <li><strong>Skill Seeds:</strong> ${isMaxSkill ? 'Max Natural Skill Lv.' : 'Actual Evos + Seeds'}</li>
          </ul>
        </div>
      </div>
    </details>
  `;
}

function renderCardAuditStrip(team) {
  const a = team?.simAudit;
  if (!a) return '';
  const expertLabel = a.expertBonus === 'berry'
    ? 'Expert Berry 2.4x'
    : (a.expertBonus === 'ingredient'
      ? 'Expert Ing +1/+1.5'
      : (a.expertBonus === 'skill' ? 'Expert Skill 1.25x' : ''));
  const critAddStr = (a.totalTastyChance > 0 && team.mealStr > 0)
    ? `<img src="assets/icons/Sleep_Strength_Icon_S.png" class="opt-inline-str-icon" alt=""/>+${Math.round(team.mealStr * ((a.totalTastyChance / 100) * Math.max(0, a.critMultiplier - 1))).toLocaleString()}`
    : '';

  const chips = [
    `<span class="opt-audit-chip berry"><img src="assets/icons/Sleep_Berry_Icon_S.png" class="opt-audit-icon" alt=""/> Fav Berry: ${a.favoredMatchCount}/5 (+${a.areaBonus}% Area)</span>`,
    expertLabel ? `<span class="opt-audit-chip expert">${expertLabel}</span>` : '',
    a.hbCount > 0
      ? `<span class="opt-audit-chip sub-gold opt-audit-hb-gold" title="Helping Bonus (${a.hbCount} active): +${a.hbBoostPct}% team helping speed">${a.hbCount}&times; HB (+${a.hbBoostPct}% Spd)</span>`
      : `<span class="opt-audit-chip hb">0&times; HB</span>`,
    `<span class="opt-audit-chip energy"><img src="assets/icons/Sleep_Energy_Icon_S.png" class="opt-audit-icon" alt=""/> Avg ${a.avgSpeedMult.toFixed(2)}x Spd &bull; Wake ${a.erbCount > 0 ? `105% ERB / 100%` : '100%'} &bull; End ${a.bedtimeEndingEnergy}%</span>`,
    `<span class="opt-audit-chip cook"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="opt-audit-icon" alt=""/> Pot: ${Math.round(a.potUsed)}/${Math.round(a.dailyMaxPotSlots)} (${a.cookedRecipesCount}/3 Meals)</span>`,
    a.totalTastyChance > 0 ? `<span class="opt-audit-chip tasty"><img src="assets/icons/Sleep_Tasty_Icon_S.png" class="opt-audit-icon" alt=""/> +${a.totalTastyChance.toFixed(1)}% @ ${a.critMultiplier.toFixed(1)}x${critAddStr ? ` (${critAddStr})` : ''}</span>` : '',
    a.isGoodCamp ? `<span class="opt-audit-chip camp"><img src="assets/good_camp_ticket.png" alt="" class="opt-audit-icon" onerror="this.style.display='none'"/> Good Camp</span>` : '',
    a.hasEonDuo ? `<span class="opt-audit-chip synergy">Eon Duo Resonance</span>` : '',
    a.helperBoostActive ? `<span class="opt-audit-chip synergy">Helper Boost</span>` : '',
    a.psystrikeActive ? `<span class="opt-audit-chip synergy">Psystrike Mago Zone</span>` : ''
  ].filter(Boolean);

  return `
    <div class="opt-card-audit-strip" aria-label="Applied Modifiers Verification">
      <span class="opt-audit-prefix">${renderIcon('check', { size: 12 })} Applied:</span>
      ${chips.join('')}
    </div>
  `;
}

function renderStartBagEditorPanel() {
  const totalBag = Object.values(optState.initialBag || {}).reduce((s, v) => s + (Number(v) || 0), 0);
  const cap = optState.bagCapacity || 700;
  return `
    <div class="opt-startbag-panel">
      <div class="opt-startbag-hdr">
        <span><strong>Monday Morning Starting Bag</strong> (${totalBag} / ${cap} items)</span>
        <div style="display:flex; gap:6px; align-items:center;">
          <button type="button" class="opt-pill opt-reset-pill" id="opt-clear-startbag-btn" style="padding:2px 8px; font-size:0.72rem;">Zero All</button>
          <button type="button" class="opt-pill" id="opt-close-startbag-btn" style="padding:2px 8px; font-size:0.72rem;">Hide</button>
        </div>
      </div>
      <div class="opt-startbag-grid">
        ${CANONICAL_INGREDIENTS.map(ing => {
          const val = Number(optState.initialBag?.[ing]) || 0;
          return `
            <label class="opt-startbag-item">
              <img src="assets/ingredients/${slugify(ing)}.png" alt="${ing}" onerror="this.style.display='none'"/>
              <span class="opt-startbag-name" title="${ing}">${ing}</span>
              <input type="number" class="opt-startbag-input" data-ing="${escapeHtml(ing)}" min="0" max="${cap}" step="5" value="${val}" />
            </label>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

export function renderTeamOptimizer() {
  const container = document.getElementById('team-optimizer-container');
  if (!container) return;

  const currentRoster = getCurrentRoster();
  const isCamp = getIsGoodCampActive();
  const isWeeklyMode = optState.optimizerMode === 'weekly';
  const isIntraDayMode = optState.optimizerMode === 'intraday';
  const isStaticRunning = getIsOptimizerRunning() || !!optState.progressInfo;
  const isWeeklyRunning = getIsWeeklyOptimizerRunning() || !!optState.weeklyProgress;
  const isIntraDayRunning = getIsIntraDayOptimizerRunning() || !!optState.intraDayProgress;
  const isRunning = isWeeklyMode ? isWeeklyRunning : (isIntraDayMode ? isIntraDayRunning : isStaticRunning);

  const targetIsland = currentIsland || optState.selectedIsland || 'Greengrass Isle';
  optState.selectedIsland = targetIsland;
  const targetBonus = (islandAreaBonuses && islandAreaBonuses[targetIsland]) || 0;
  const artUrl = OPT_ISLAND_ART_MAP[targetIsland] || `assets/Islands/${targetIsland.replace(/ /g, '_')}.png`;
  const effectiveFavBerries = (typeof getActiveFavoriteBerries === 'function' && getActiveFavoriteBerries().length > 0)
    ? getActiveFavoriteBerries()
    : (ISLAND_DB[targetIsland]?.berries || ['Grepa', 'Leppa', 'Oran']);

  const expertCtx = resolveOptimizerExpertContext(targetIsland, effectiveFavBerries);
  const categoryRecipes = getCategoryRecipesForWeekly(optState.selectedCategory || 'ALL');
  // Clear target recipe lock if it no longer belongs to the chosen dish category
  if (optState.targetRecipeName && !categoryRecipes.some(r => r.name === optState.targetRecipeName)) {
    optState.targetRecipeName = '';
  }

  // Sync Target Recipe constraint from global Breakfast/Lunch/Dinner Meal Plan slots if set
  const plannedSlots = (typeof window !== 'undefined' && window.appState?.plannedMeals) ? window.appState.plannedMeals : { 1: null, 2: null, 3: null };
  const plannedList = [plannedSlots[1], plannedSlots[2], plannedSlots[3]].filter(Boolean);
  if (plannedList.length > 0) {
    const counts = new Map();
    plannedList.forEach(r => counts.set(r.name, (counts.get(r.name) || 0) + 1));
    let topName = '', topCnt = 0;
    counts.forEach((c, nm) => { if (c > topCnt) { topCnt = c; topName = nm; } });
    if (topName) {
      optState.targetRecipeName = topName;
      optState.targetMinCooks = topCnt;
    }
  } else {
    optState.targetRecipeName = '';
  }

  const totalDayPins = countTotalPerDayPins();
  const manualBagSum = Object.values(optState.initialBag || {}).reduce((s, v) => s + (Number(v) || 0), 0);

  container.innerHTML = `
    <div class="team-opt-card">
      <!-- MOBILE TOP BAR (<= 768px — Visual Dashboard & Team Analysis Parity) -->
      <div class="team-mobile-topbar opt-mobile-topbar mob-only-flex">
        <div id="mob-opt-event-banner" class="tab-event-status-banner dashboard-row1-event-card mob-event-banner" style="display: none;"></div>
        <div class="opt-mobile-topbar-row">
          <span id="opt-mobile-ctx-pill" class="team-mobile-ctx-pill" onclick="window.openIslandModal('team-optimizer-tab')" style="cursor:pointer;">
            <img src="${artUrl}" class="opt-mob-island-thumb" alt="" onerror="this.style.display='none'"/>
            <span class="mob-ctx-island-name">${escapeHtml(targetIsland)}${targetBonus ? ` (+${targetBonus}%)` : ''}</span>
            <span class="mob-island-berries-inline">
              ${(expertCtx.favBerries || effectiveFavBerries).map(b => {
                const isMain = expertCtx.isExpertMode && expertCtx.expertSettings && (expertCtx.expertSettings.expertMainBerry === b || expertCtx.expertSettings.mainBerry === b);
                const roleCls = expertCtx.isExpertMode ? (isMain ? 'main-fav' : 'sub-fav') : '';
                return `<span class="island-berry-pill-clean icon-only ${roleCls}" title="${b} Berry"><img src="assets/items/${slugify(b)}berry.png" class="island-berry-icon-mini" alt="${b}" onerror="this.onerror=null; this.src='assets/berries/${slugify(b)}.png'"></span>`;
              }).join('')}
              ${expertCtx.isExpertMode && optState.expertBonus && optState.expertBonus !== 'none' ? (() => {
                const bMap = {
                  berry: { icon: 'assets/icons/Berry Icon.webp', cls: 'spec-berry', txt: '2.4x', tip: 'Expert Berry Bonus (2.4x)' },
                  ingredient: { icon: 'assets/icons/Ingredient Icon.webp', cls: 'spec-ing', txt: '+1/+2', tip: 'Expert Ingredient Bonus (+1/+2)' },
                  skill: { icon: 'assets/icons/Skill Icon.webp', cls: 'spec-skill', txt: '1.25x', tip: 'Expert Skill Bonus (1.25x)' }
                };
                const bm = bMap[optState.expertBonus];
                return bm ? `<span class="mob-expert-bonus-pill" title="${bm.tip}"><img src="${bm.icon}" class="spec-badge-icon ${bm.cls} spec-size-xs" alt="" /><span>${bm.txt}</span></span>` : '';
              })() : ''}
            </span>
            <svg class="mob-island-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </span>
          <div class="opt-mobile-topbar-btns">
            ${isRunning ? `
              <button type="button" id="opt-mobile-stop-btn" class="mobile-drawer-toggle-btn opt-mob-stop-btn">
                Stop
              </button>
            ` : `
              <button type="button" id="opt-mobile-run-btn" class="mobile-drawer-toggle-btn opt-mob-run-btn">
                ${isWeeklyMode ? 'Run 7d' : (isIntraDayMode ? 'Run Day' : 'Generate')}
              </button>
            `}
          </div>
        </div>
        <div class="opt-mob-settings-drawer">
            <div class="opt-mob-chips-row">
              <button type="button" class="opt-mob-chip" onclick="window.openMealModal && window.openMealModal()">
                ${renderIcon('cookingPot', { size: 15 })} <span>Meals</span>
              </button>
              <button type="button" class="opt-mob-chip ${isMaxSkillInvestment ? 'active' : ''}" id="opt-mob-max-skills-btn">
                <img src="assets/main_skill_seed.png" class="opt-mob-chip-icon" alt="" onerror="this.style.display='none'"/> <span>MAX</span>
              </button>
              <button type="button" class="opt-mob-chip ${isCamp ? 'active' : ''}" id="opt-mob-gct-btn">
                <img src="assets/good_camp_ticket.png" class="opt-mob-chip-icon" alt="" onerror="this.style.display='none'"/> <span>GCT</span>
              </button>
              <button type="button" class="opt-mob-chip ${optState.forceMaxEnergy ? 'active' : ''}" id="opt-mob-energy-btn">
                <img src="assets/icons/Sleep_Energy_Icon_S.png" class="opt-mob-chip-icon" alt="" onerror="this.style.display='none'"/> <span>${optState.forceMaxEnergy ? '150%' : 'Curve'}</span>
              </button>
              <label class="opt-mob-pot-chip" title="Base Pot Capacity (21 to 87)">
                <span>Pot</span>
                <input type="number" id="opt-mob-pot-input" class="opt-mob-pot-input" min="21" max="87" step="3" value="${optState.basePotSize || 87}" />
              </label>
            </div>
            <div class="opt-mob-lv-row" id="opt-mob-benchmark-bar">
              <span class="opt-mob-lv-lbl">Lv:</span>
              <div class="opt-mob-lv-pills">
                ${(() => {
                  const curB = getBenchmarkLevel();
                  return ['C', '25', '30', '50', '60', '70', '80'].map(lvl =>
                    `<button type="button" class="opt-mob-lv-btn ${curB === lvl ? 'active' : ''}" data-level="${lvl}">${lvl}</button>`
                  ).join('');
                })()}
              </div>
            </div>
            <div class="opt-mob-dish-row" id="opt-mob-dish-pills">
              <button type="button" class="opt-mob-dish-btn ${optState.selectedCategory === 'ALL' ? 'active' : ''}" data-cat="ALL">All</button>
              <button type="button" class="opt-mob-dish-btn ${optState.selectedCategory === 'Curry' ? 'active' : ''}" data-cat="Curry"><img src="assets/dishes/cutsukiyakicurry.png" class="opt-mob-dish-icon" alt="" onerror="this.style.display='none'"/> Curries</button>
              <button type="button" class="opt-mob-dish-btn ${optState.selectedCategory === 'Salad' ? 'active' : ''}" data-cat="Salad"><img src="assets/dishes/beanhamsalad.png" class="opt-mob-dish-icon" alt="" onerror="this.style.display='none'"/> Salads</button>
              <button type="button" class="opt-mob-dish-btn ${optState.selectedCategory === 'Dessert' ? 'active' : ''}" data-cat="Dessert"><img src="assets/dishes/bigmalasada.png" class="opt-mob-dish-icon" alt="" onerror="this.style.display='none'"/> Desserts</button>
            </div>
          </div>
      </div>

      <!-- UNIFIED COMPACT CONTROLS BAR (Desktop Visual Dashboard & Team Analysis Parity) -->
      <div class="controls-bar dashboard-controls-bar team-opt-ctrl-bar" style="margin-bottom: 8px;">
        <!-- ROW 1: Stacked Benchmark Level + Island (Icon-Only) + Meals + Always-Visible 2-Line Event Card -->
        <div class="dashboard-ctrl-row-1">
          <div class="ctrl-subgroup benchmark-subgroup dash-bench-stacked">
            <span class="ctrl-row-label dash-bench-top-lbl">Benchmark Level</span>
            <div id="opt-benchmark-bar" class="toggle-group mini-toggles benchmark-toggles">
              ${(() => {
                const curB = getBenchmarkLevel();
                return ['C', '25', '30', '50', '60', '70', '80'].map(lvl =>
                  `<button type="button" class="toggle-btn benchmark-btn ${curB === lvl ? 'active' : ''}" data-level="${lvl}" data-val="${lvl}">${lvl}</button>`
                ).join('');
              })()}
            </div>
          </div>

          <div class="ctrl-subgroup island-subgroup">
            <span class="ctrl-row-label">Island:</span>
            <div id="opt-island-trigger-card" class="trigger-card compact-island-card island-trigger-card" onclick="window.openIslandModal('team-optimizer-tab')">
              <img class="compact-island-art active-island-art" src="${artUrl}" alt="${targetIsland}" onerror="this.onerror=null; this.src='assets/Islands/Greengrass_Isle.png'" />
              <div class="island-info">
                <span class="active-island-name">${targetIsland}${targetBonus ? ` (+${targetBonus}%)` : ''}</span>
                <div class="island-berry-slots">
                  ${(expertCtx.favBerries || effectiveFavBerries).map(b => {
                    const isMain = expertCtx.isExpertMode && expertCtx.expertSettings && (expertCtx.expertSettings.expertMainBerry === b || expertCtx.expertSettings.mainBerry === b);
                    const is24x = expertCtx.isExpertMode && optState.expertBonus === 'berry';
                    const roleCls = expertCtx.isExpertMode ? (isMain ? 'main-fav' : 'sub-fav') : '';
                    const tip = isMain ? `${b} (Main ${is24x ? '2.4x' : '2.0x'})` : `${b} Berry`;
                    return `<span class="island-berry-pill-clean icon-only ${roleCls}" title="${tip}"><img src="assets/items/${slugify(b)}berry.png" class="island-berry-icon-mini" alt="${b}" onerror="this.onerror=null; this.src='assets/berries/${slugify(b)}.png'"></span>`;
                  }).join('')}
                  ${expertCtx.isExpertMode && optState.expertBonus && optState.expertBonus !== 'none' ? (() => {
                    const bMap = {
                      berry: { icon: 'assets/icons/Berry Icon.webp', cls: 'spec-berry', txt: '2.4x', tip: 'Expert Berry Bonus (2.4x)' },
                      ingredient: { icon: 'assets/icons/Ingredient Icon.webp', cls: 'spec-ing', txt: '+1/+2', tip: 'Expert Ingredient Bonus (+1/+2)' },
                      skill: { icon: 'assets/icons/Skill Icon.webp', cls: 'spec-skill', txt: '1.25x', tip: 'Expert Skill Bonus (1.25x)' }
                    };
                    const bm = bMap[optState.expertBonus];
                    return bm ? `<span class="island-bonus-pill-clean active" style="display:inline-flex;align-items:center;gap:4px;" title="${bm.tip}"><img src="${bm.icon}" class="spec-badge-icon ${bm.cls} spec-size-xs" alt="" /><span>${bm.txt}</span></span>` : '';
                  })() : ''}
                </div>
              </div>
            </div>
          </div>

          <div class="ctrl-subgroup meal-subgroup">
            <span class="ctrl-row-label">Meals:</span>
            <div id="opt-meal-trigger-card" class="trigger-card compact-meal-card meal-trigger-card"
              onclick="window.openMealModal && window.openMealModal()" title="Click to plan Breakfast, Lunch &amp; Dinner">
              <div class="meal-info">
                <div id="opt-active-meal-icons" class="active-meal-icons meal-slots-icon-strip">
                  <div class="meal-slot-icon-box preview-slot-1" id="opt-preview-slot-1" data-slot="1"></div>
                  <div class="meal-slot-icon-box preview-slot-2" id="opt-preview-slot-2" data-slot="2"></div>
                  <div class="meal-slot-icon-box preview-slot-3" id="opt-preview-slot-3" data-slot="3"></div>
                </div>
                <button type="button" class="meal-card-clear-btn" id="opt-meal-card-clear-btn"
                  onclick="event.stopPropagation(); window.clearAllPlannedMeals && window.clearAllPlannedMeals();"
                  title="Clear all planned meals" aria-label="Clear all planned meals">
                  <svg class="meal-clear-icon" viewBox="0 0 24 24" width="13" height="13" fill="none"
                    stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"
                    aria-hidden="true">
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <!-- Always-Visible 2-Line Event Card (Matches Visual Dashboard & Team Analysis Row 1) -->
          <div id="teamOptimizer-event-banner" class="tab-event-status-banner dashboard-row1-event-card" style="display: none;"></div>
        </div>

        <!-- ROW 2: Shared Dashboard Simulation Toggles + Pot & Dishes (Identical to Team Analysis Row 2) -->
        <div class="dashboard-ctrl-row-2 opt-ctrl-row-2">
          <div class="ctrl-subgroup toggles-subgroup">
            <button type="button" class="pill-switch pill-max-skills has-large-icon ${isMaxSkillInvestment ? 'active' : ''}" id="opt-pill-max-skills" title="Project main skill at natural maximum skill level across all helpers">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label">
                <img src="assets/main_skill_seed.png" class="pill-label-icon" alt="Max Skill Seeds" onerror="this.style.display='none'"/>
                Max Skill Seeds
              </span>
            </button>

            <button type="button" class="pill-switch pill-good-camp has-large-icon ${isCamp ? 'active' : ''}" id="opt-pill-good-camp" title="Good Camp Ticket: +20% Helping Speed, +20% Carry Limit, 1.5x Pot Size">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label">
                <img src="assets/good_camp_ticket.png" class="pill-label-icon" alt="Good Camp Ticket" onerror="this.src='assets/items/apple.png'"/>
                Good Camp
              </span>
            </button>

            <button type="button" class="pill-switch pill-solo-energy has-large-icon ${optState.forceMaxEnergy ? 'active' : ''}" id="opt-force-max-btn" title="Locks team at permanent 150% energy (2.22x speed) ignoring decay">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label"><img src="assets/icons/Sleep_Energy_Icon_S.png" class="pill-label-icon" alt="Max Energy" /> Max Energy</span>
            </button>
          </div>

          <div class="ctrl-subgroup cooking-pot-dish-subgroup">
            <label for="opt-base-pot-input" class="ctrl-row-label">Pot:</label>
            <input type="number" id="opt-base-pot-input" class="team-pot-input" min="21" max="87" step="3" value="${optState.basePotSize || 87}"
              title="Base Pot Capacity (21 to 87)" />
          </div>

          <div class="ctrl-subgroup opt-dish-subgroup">
            <span class="ctrl-row-label">Dishes:</span>
            <div class="toggle-group mini-toggles" id="opt-dish-pills">
              <button type="button" class="toggle-btn ${optState.selectedCategory === 'ALL' ? 'active' : ''}" data-cat="ALL" title="${isWeeklyMode ? 'All Dishes Event: freely cook Curry, Salad, or Dessert across all 21 meals' : 'Evaluate best dishes across all categories'}">All</button>
              <button type="button" class="toggle-btn ${optState.selectedCategory === 'Curry' ? 'active' : ''}" data-cat="Curry"><img src="assets/dishes/cutsukiyakicurry.png" class="opt-pill-icon" alt="" onerror="this.outerHTML=window.renderIcon('soup',{size:16})"/> Curries</button>
              <button type="button" class="toggle-btn ${optState.selectedCategory === 'Salad' ? 'active' : ''}" data-cat="Salad"><img src="assets/dishes/beanhamsalad.png" class="opt-pill-icon" alt="" onerror="this.outerHTML=window.renderIcon('leaf',{size:16})"/> Salads</button>
              <button type="button" class="toggle-btn ${optState.selectedCategory === 'Dessert' ? 'active' : ''}" data-cat="Dessert"><img src="assets/dishes/bigmalasada.png" class="opt-pill-icon" alt="" onerror="this.outerHTML=window.renderIcon('cake',{size:16})"/> Desserts</button>
            </div>
          </div>
        </div>
      </div>

      <!-- SEPARATE COMPACT STRATEGY, CONSTRAINTS & RUN BAR (Mirrors Team Analysis Workspace Bar) -->
      <div class="opt-workspace-bar">
        <div class="opt-workspace-top">
          <div class="opt-mode-switcher" role="tablist" aria-label="Optimizer Mode">
            <button type="button" class="opt-mode-tab ${!isWeeklyMode && !isIntraDayMode ? 'active' : ''}" id="opt-switch-static" role="tab" aria-selected="${!isWeeklyMode && !isIntraDayMode}">
              ${renderIcon('users', { size: 13 })} Static 5-Mon
            </button>
            <button type="button" class="opt-mode-tab ${isIntraDayMode ? 'active' : ''}" id="opt-switch-intraday" role="tab" aria-selected="${isIntraDayMode}">
              ${renderIcon('repeat', { size: 13 })} Intra-Day
            </button>
            <button type="button" class="opt-mode-tab ${isWeeklyMode ? 'active' : ''}" id="opt-switch-weekly" role="tab" aria-selected="${isWeeklyMode}">
              ${renderIcon('calendar', { size: 13 })} Weekly 7-Day
            </button>
          </div>

          <div class="ctrl-subgroup" style="gap:5px;">
            <span class="ctrl-row-label">Goal:</span>
            <div class="toggle-group mini-toggles" id="opt-objective-pills">
              <button type="button" class="toggle-btn ${optState.objective === 'total' ? 'active' : ''}" data-obj="total">Total</button>
              ${isWeeklyMode ? `<button type="button" class="toggle-btn opt-frontload-pill ${optState.objective === 'drowsy_frontload' ? 'active' : ''}" data-obj="drowsy_frontload" title="Compounding 7-Night Drowsy Power: Monday counts 7x, Tuesday 6x, ..., Sunday 1x.">Front-Load</button>` : ''}
              <button type="button" class="toggle-btn ${optState.objective === 'cooking' ? 'active' : ''}" data-obj="cooking">Cooking</button>
              <button type="button" class="toggle-btn ${optState.objective === 'berry_skill' ? 'active' : ''}" data-obj="berry_skill">Berry &amp; Skill</button>
              <button type="button" class="toggle-btn ${optState.objective === 'dream_shards' ? 'active' : ''}" data-obj="dream_shards"><img src="assets/items/dreamshard.png" class="opt-pill-icon" alt="" onerror="this.style.display='none'"/> Shards</button>
            </div>
          </div>

          <div class="ctrl-subgroup" style="gap:5px;">
            <span class="ctrl-row-label">Depth:</span>
            <div class="toggle-group mini-toggles" id="opt-speed-pills">
              <button type="button" class="toggle-btn ${optState.speedPreset === 'fast' ? 'active' : ''}" data-speed="fast" title="Fast stratified search (~50 candidates, ~1-2s)">Fast</button>
              <button type="button" class="toggle-btn ${optState.speedPreset === 'balanced' ? 'active' : ''}" data-speed="balanced" title="Balanced Exhaustive (~72 candidates, recommended default)">Balanced</button>
              <button type="button" class="toggle-btn ${optState.speedPreset === 'deep' ? 'active' : ''}" data-speed="deep" title="Deep Exhaustive (~96 candidates across expanded box)">Deep</button>
              <button type="button" class="toggle-btn ${optState.speedPreset === 'ultra' ? 'active' : ''}" data-speed="ultra" title="Ultra Exhaustive (~115 candidates, maximum Box coverage)">Ultra</button>
            </div>
          </div>
        </div>

        <div class="opt-workspace-subbar">
          <div class="opt-workspace-energy-toggles">
            <button type="button" class="pill-switch pill-sleep-swap ${optState.enforceBedtimeEnergy ? 'active' : ''}" id="opt-enforce-bedtime-btn" title="${isWeeklyMode ? 'Enforces >=130% bedtime energy Mon-Sat (automatically relaxed on Sunday night)' : 'Enforces >=130% bedtime energy for sleep swapping'}">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label">Bedtime 130%+</span>
            </button>
          </div>

          <div class="opt-workspace-actions">
            <button type="button" class="opt-pill opt-pin-action-btn ${optState.pinnedMonIds.length > 0 ? 'active-gold' : ''}" id="opt-open-pin-btn" title="Pin required Pokémon into every generated team">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>
              Pin (${optState.pinnedMonIds.length}/4)
            </button>
            <button type="button" class="opt-pill opt-exclude-action-btn ${optState.excludedMonIds.length > 0 ? 'active-red' : ''}" id="opt-open-exclude-btn" title="Exclude specific Pokémon from optimization">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/></svg>
              Exclude (${optState.excludedMonIds.length})
            </button>
            ${(optState.pinnedMonIds.length > 0 || optState.excludedMonIds.length > 0 || (isWeeklyMode && totalDayPins > 0)) ? `
              <button type="button" class="opt-pill opt-reset-pill" id="opt-clear-constraints-btn" style="padding:4px 9px; font-size:0.72rem;">
                Clear
              </button>
            ` : ''}
            <button type="button" class="opt-pill opt-params-toggle-btn ${optState.showCalcParams ? 'active' : ''}" id="opt-toggle-params-btn" title="Show/hide Active Calculation Parameters audit">
              ${renderIcon('sliders', { size: 12 })} Params
            </button>
            <div class="opt-workspace-run-wrap">
              ${isRunning ? `
                <button type="button" id="team-opt-stop-btn" class="team-opt-btn stop-btn opt-inline-run-btn">
                  Stop
                </button>
              ` : `
                <button type="button" id="team-opt-run-btn" class="team-opt-btn run-btn opt-inline-run-btn">
                  ${isWeeklyMode
                    ? (totalDayPins > 0 ? `Run 7-Day (${totalDayPins} Pins)` : 'Run 7-Day Plan')
                    : (isIntraDayMode ? 'Run Intra-Day' : 'Generate Teams')}
                </button>
              `}
            </div>
          </div>
        </div>

        ${isIntraDayMode ? `
          <div class="opt-mode-subrow">
            <div class="ctrl-subgroup" style="gap:5px;">
              <span class="ctrl-row-label">Switches:</span>
              <div class="toggle-group mini-toggles" id="opt-intraday-preset-pills">
                <button type="button" class="toggle-btn ${optState.intraDayPreset === '1_switch' ? 'active' : ''}" data-preset="1_switch" title="1 Switch/Day: Daytime (16h) + Overnight Sleep (8h)">1 (Day/Night)</button>
                <button type="button" class="toggle-btn ${optState.intraDayPreset === '2_switches' ? 'active' : ''}" data-preset="2_switches" title="Recommended Default: Morning &amp; Lunch -> Afternoon &amp; Dinner -> Overnight Sleep">2 (Meals)</button>
                <button type="button" class="toggle-btn ${optState.intraDayPreset === '3_switches' ? 'active' : ''}" data-preset="3_switches" title="Maximum Flexibility: Separate window before Breakfast, Lunch, Dinner, Overnight">3 (All Meals)</button>
              </div>
            </div>

            <div class="ctrl-subgroup" style="gap:5px;">
              <span class="ctrl-row-label">Mode:</span>
              <div class="toggle-group mini-toggles" id="opt-intraday-daymode-pills">
                <button type="button" class="toggle-btn ${optState.intraDayMode === 'repeatable' ? 'active' : ''}" data-daymode="repeatable" title="Keeps benched daytime Pokemon sustainable (>=80% energy)">Repeatable</button>
                <button type="button" class="toggle-btn ${optState.intraDayMode === 'sunday_peak' ? 'active' : ''}" data-daymode="sunday_peak" title="Sunday 2x Pot &amp; 3x Extra Tasty (30% base crit)">Sunday Peak</button>
              </div>
            </div>

            <div class="ctrl-subgroup" style="gap:5px;">
              <span class="ctrl-row-label">Swaps:</span>
              <div class="toggle-group mini-toggles" id="opt-intraday-maxswaps-pills">
                <button type="button" class="toggle-btn ${optState.intraDayMaxSwaps === 2 ? 'active' : ''}" data-maxswaps="2" title="Swap at most 1-2 specialists per boundary">Quick (1&ndash;2)</button>
                <button type="button" class="toggle-btn ${optState.intraDayMaxSwaps === 5 ? 'active' : ''}" data-maxswaps="5" title="Allow swapping up to all 5 slots">Full (5)</button>
              </div>
            </div>
          </div>
        ` : ''}

        ${isWeeklyMode ? `
          <div class="opt-mode-subrow">
            <div class="ctrl-subgroup" style="gap:5px;">
              <span class="ctrl-row-label">Swaps:</span>
              <div class="toggle-group mini-toggles" id="opt-swap-budget-pills">
                <button type="button" class="toggle-btn ${optState.swapBudgetMode === 'sunday_only' ? 'active' : ''}" data-budget="sunday_only" title="Keep 1 core team Mon-Sat, swap freely for Sunday">Core + Sun</button>
                <button type="button" class="toggle-btn ${optState.swapBudgetMode === 'max_1' ? 'active' : ''}" data-budget="max_1">Max 1/d</button>
                <button type="button" class="toggle-btn ${optState.swapBudgetMode === 'max_2' ? 'active' : ''}" data-budget="max_2">Max 2/d</button>
                <button type="button" class="toggle-btn ${optState.swapBudgetMode === 'free' ? 'active' : ''}" data-budget="free">Free Swap</button>
              </div>
            </div>

            <div class="ctrl-subgroup" style="gap:5px;">
              <label for="opt-bag-cap-input" class="ctrl-row-label">Bag:</label>
              <input type="number" id="opt-bag-cap-input" class="team-pot-input" style="width:58px;" min="100" max="1000" step="20" value="${optState.bagCapacity || 700}"
                title="Ingredient Bag Capacity (100 to 1000)" />
            </div>

            <div class="ctrl-subgroup" style="gap:6px;">
              <button type="button" class="pill-switch pill-switch-prep ${optState.autoSuggestPrep ? 'active' : ''}" id="opt-auto-prep-btn" title="Auto-suggest farmable Sunday night prep bag up to Bag Capacity">
                <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
                <span class="pill-label">Auto Sunday Prep</span>
              </button>

              ${!optState.autoSuggestPrep ? `
                <button type="button" class="opt-pill ${manualBagSum > 0 ? 'active-gold' : ''}" id="opt-toggle-startbag-btn" style="padding:4px 9px; font-size:0.74rem;">
                  Mon Bag (${manualBagSum}/${optState.bagCapacity || 700})
                </button>
              ` : ''}
            </div>
          </div>
          ${(!optState.autoSuggestPrep && optState.showStartBagEditor) ? renderStartBagEditorPanel() : ''}
        ` : ''}

        ${optState.showCalcParams ? renderActiveCalculationParamsPanel({
          targetIsland,
          targetBonus,
          expertCtx,
          isCamp,
          benchmarkLevel: getBenchmarkLevel(),
          isMaxSkill: isMaxSkillInvestment
        }) : ''}
      </div>

      <!-- ACTIVE CONSTRAINTS DISPLAY STRIP -->
      ${(optState.pinnedMonIds.length > 0 || optState.excludedMonIds.length > 0 || (isWeeklyMode && totalDayPins > 0)) ? `
        <div class="team-opt-active-constraints" style="margin-bottom:12px;">
          ${optState.pinnedMonIds.map(id => {
            const m = currentRoster.find(x => x.id === id);
            if (!m) return '';
            const nick = m.Nickname || m.Pokemon;
            return `
              <span class="opt-constraint-chip pin">
                ${isWeeklyMode ? 'All Week' : 'Pinned'}: ${escapeHtml(nick)} (Lv. ${m.Level})
                <span class="opt-remove-chip" data-unpin="${id}">&times;</span>
              </span>
            `;
          }).join('')}
          ${isWeeklyMode ? WEEK_DAYS.map(d => (optState.perDayPins[d.idx] || []).map(id => {
            const m = currentRoster.find(x => x.id === id);
            if (!m) return '';
            const nick = m.Nickname || m.Pokemon;
            return `
              <span class="opt-constraint-chip day-pin">
                ${d.short} Pin: ${escapeHtml(nick)}
                <span class="opt-remove-chip" data-undaypin="${d.idx}:${id}">&times;</span>
              </span>
            `;
          }).join('')).join('') : ''}
          ${optState.excludedMonIds.map(id => {
            const m = currentRoster.find(x => x.id === id);
            if (!m) return '';
            const nick = m.Nickname || m.Pokemon;
            return `
              <span class="opt-constraint-chip exclude">
                Excluded: ${escapeHtml(nick)}
                <span class="opt-remove-chip" data-unexclude="${id}">&times;</span>
              </span>
            `;
          }).join('')}
        </div>
      ` : ''}

      <!-- LIVE PROGRESS PANEL -->
      ${isIntraDayMode && isIntraDayRunning && optState.intraDayProgress ? `
        <div class="team-opt-progress-panel">
          <div class="team-opt-progress-bar-wrap">
            <div class="team-opt-progress-fill" style="width: ${optState.intraDayProgress.pct || 0}%;"></div>
          </div>
          <div class="team-opt-progress-text-row">
            <span>${escapeHtml(optState.intraDayProgress.message || 'Searching Intra-Day Switch Rotations...')}</span>
            <span><strong>${optState.intraDayProgress.pct || 0}%</strong></span>
          </div>
        </div>
      ` : ''}

      ${isWeeklyMode && isWeeklyRunning && optState.weeklyProgress ? `
        <div class="team-opt-progress-panel">
          <div class="team-opt-progress-bar-wrap">
            <div class="team-opt-progress-fill" id="weekly-opt-progress-fill" style="width: ${optState.weeklyProgress.percent || 0}%;"></div>
          </div>
          <div class="team-opt-progress-text-row" id="weekly-opt-progress-text">
            <span>${escapeHtml(optState.weeklyProgress.stage || 'Optimizing 7-Day Rotation...')} (<strong>${(optState.weeklyProgress.evaluated || 0).toLocaleString()}</strong> schedules)</span>
            <span>${optState.weeklyProgress.bestWeeklyStr ? `Best 7-Day: <strong>${Math.round(optState.weeklyProgress.bestWeeklyStr).toLocaleString()} Str</strong>` : `${optState.weeklyProgress.percent || 0}%`}</span>
          </div>
        </div>
      ` : ''}

      ${!isWeeklyMode && isStaticRunning && optState.progressInfo ? `
        <div class="team-opt-progress-panel">
          <div class="team-opt-progress-bar-wrap">
            <div class="team-opt-progress-fill" style="width: ${optState.progressInfo.percent}%;"></div>
          </div>
          <div class="team-opt-progress-text-row">
            <span>Evaluating Legal Teams: <strong>${optState.progressInfo.checked.toLocaleString()} / ${Math.round(optState.progressInfo.totalEst).toLocaleString()}</strong> (${optState.progressInfo.percent.toFixed(1)}%)</span>
            <span>Speed: <strong>${(optState.progressInfo.speedTeamsPerSec / 1000000).toFixed(1)}M teams/sec</strong> &bull; ETA: <strong>${optState.progressInfo.etaSeconds}s</strong></span>
          </div>

          ${optState.progressInfo.bestTeamFoundSoFar ? `
            <div class="team-opt-streaming-preview">
              <div class="streaming-label">
                <span class="pulse-dot"></span>
                <strong>Current #1 Best Team Found So Far:</strong>
                <span style="color:#22c55e; font-weight:800; margin-left:6px;">${(optState.progressInfo.bestTeamFoundSoFar.totalStr || optState.progressInfo.bestTeamFoundSoFar.score).toLocaleString()} Total Str</span>
              </div>
              <div class="streaming-members-strip">
                ${optState.progressInfo.bestTeamFoundSoFar.members.map(m => `
                  <div class="streaming-member-chip">
                    <img src="${getSpriteFromMonData(m)}" class="streaming-sprite" alt="${m.Pokemon}"/>
                    <span>${escapeHtml(m.Nickname || m.Pokemon)} (Lv. ${m.Level})</span>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- RESULTS OUTPUT -->
      <div class="team-opt-results-section" id="team-opt-results-list">
        ${isWeeklyMode
          ? renderWeeklyResults(optState.lastWeeklyResult)
          : (isIntraDayMode
            ? renderIntraDayResults(optState.lastIntraDayResult)
            : renderOptimizerResults(optState.lastResults))}
      </div>
    </div>
  `;

  attachOptimizerListeners(container, currentRoster);
  if (typeof window !== 'undefined' && typeof window.updateMealTriggerCard === 'function') {
    window.updateMealTriggerCard();
  }
  renderAllEventStatusBanners();
}

function renderStaticTeamCard(team, badgeLabel, badgeCls, dataIdxAttr, dataView) {
  const audit = team.simAudit || null;
  const recipeLabel = audit?.cookedRecipesSummary || team.optimalRecipeSummary || team.optimalRecipeName || 'Optimal Recipe';
  const displayStr = (team.totalStr !== undefined ? team.totalStr : team.score) || 0;
  const weeklyEq = Math.round(audit?.weeklyEquivalentStrength || (displayStr * 7));
  const cardIsland = team.settings?.island || optState.selectedIsland || currentIsland || 'Greengrass Isle';
  const projRank = getSnorlaxRankForStrength(cardIsland, weeklyEq);
  const rankTip = projRank?.nextRank
    ? `Projected ${projRank.rank} on ${cardIsland} (Next: ${projRank.nextRank} at ${projRank.nextStrength.toLocaleString()} Str)`
    : `Projected ${projRank?.rank || ''} (Max Rank!) on ${cardIsland}`;
  const rankIcon = projRank ? getSnorlaxRankIconPath(projRank.rank) : '';
  const rankBadgeHtml = projRank
    ? `<span class="snorlax-rank-pill hero-rank-lg" title="${escapeHtml(rankTip)}"><img src="${rankIcon}" class="snorlax-rank-icon" alt="" onerror="this.style.display='none'"/><span>${escapeHtml(projRank.rank)}</span></span>`
    : '';
  const showDreamShards = (optState.objective === 'dream_shards' || (team.dreamShards && team.dreamShards > 0));
  const specialBadgeHtml = (team.specialType && team.specialType !== 'standard') ? renderLegalityBadge(team) : '';

  // Concise dish icons for Meal chip with live Recipe Level subscript (full recipe names in hover tooltip)
  const resolveDishImg = (rawName) => {
    const clean = typeof rawName === 'string' ? rawName.trim() : (rawName?.name || '').trim();
    if (!clean || /^mixed\b/i.test(clean) || clean === 'Optimal Recipe') {
      return { src: 'assets/icons/Sleep_Pot_Icon_S.png', isMixed: true };
    }
    const list = (typeof window !== 'undefined' && Array.isArray(window.RECIPES_DATA)) ? window.RECIPES_DATA : [];
    const found = list.find(r => r.name === clean);
    const file = found?.image || `${recipeSlugify(clean)}.png`;
    return { src: `assets/dishes/${file}`, isMixed: false };
  };
  const cookedList = Array.isArray(audit?.cookedRecipesList) && audit.cookedRecipesList.length > 0
    ? audit.cookedRecipesList
    : (team.optimalRecipeName ? [team.optimalRecipeName, team.optimalRecipeName, team.optimalRecipeName] : []);
  const mealIconsHtml = cookedList.slice(0, 3).map(rName => {
    const cleanName = typeof rName === 'string' ? rName : (rName?.name || '');
    if (!cleanName) return '';
    const { src, isMixed } = resolveDishImg(cleanName);
    const rLvl = isMixed ? null : getRecipeLevel(cleanName);
    const tip = isMixed ? `${cleanName} (Fallback Pot)` : `${cleanName} (Lv.${rLvl})`;
    return `<span class="recipe-dish-wrap" title="${escapeHtml(tip)}"><img src="${src}" class="opt-stat-dish-icon" alt="${escapeHtml(cleanName)}" onerror="this.onerror=null; this.src='assets/icons/Sleep_Pot_Icon_S.png'"/>${rLvl !== null ? `<span class="recipe-lvl-sub">${rLvl}</span>` : ''}</span>`;
  }).join('') || `<img src="${resolveDishImg(team.optimalRecipeName || '').src}" class="opt-stat-dish-icon" alt="" onerror="this.onerror=null; this.src='assets/icons/Sleep_Pot_Icon_S.png'"/>`;

  const expertNote = audit?.expertBonus && audit.expertBonus !== 'none'
    ? (audit.expertBonus === 'berry' ? ' | Expert Berry 2.4x' : (audit.expertBonus === 'ingredient' ? ' | Expert Ing +1/+1.5' : ' | Expert Skill 1.25x'))
    : '';
  const berryTitle = audit
    ? `Daily Berry Strength (${audit.favoredMatchCount}/5 Favored, +${audit.areaBonus}% Area${expertNote})`
    : 'Daily Berry Strength';
  const tastyCritAdd = (audit?.totalTastyChance > 0 && team.mealStr > 0)
    ? Math.round(team.mealStr * ((audit.totalTastyChance / 100) * Math.max(0, (audit.critMultiplier || 2.0) - 1)))
    : 0;
  const energyCls = team.isReadyForSleepSwap ? 'ready' : (team.bedtimeEnergy >= 100 ? 'good' : 'warning');

  return `
    <div class="opt-team-card">
      <div class="opt-card-header-ta">
        <div class="opt-card-header-left">
          <span class="opt-rank-badge ${badgeCls}">${badgeLabel}</span>
          ${specialBadgeHtml}
          <div class="opt-hero-str-group">
            <img src="assets/icons/Sleep_Strength_Icon_S.png" class="opt-hero-flame-icon" alt="" onerror="this.style.display='none'"/>
            <span class="opt-hero-daily">Daily: <strong>${Math.round(displayStr).toLocaleString()}</strong></span>
            <span class="opt-hero-weekly">Weekly: ${weeklyEq.toLocaleString()}</span>
            ${rankBadgeHtml}
          </div>
        </div>
        <div class="opt-card-header-right">
          <button type="button" class="opt-load-team-btn opt-header-load-btn" data-team-index="${dataIdxAttr}" data-team-view="${dataView}">
            Load into Team Analysis
          </button>
        </div>
      </div>

      <div class="opt-icon-stats-strip">
        <span class="opt-stat-chip berry" title="${escapeHtml(berryTitle)}">
          <img src="assets/icons/Sleep_Berry_Icon_S.png" class="opt-stat-icon" alt="" onerror="this.style.display='none'"/>
          <strong>${Math.round(team.berryStr || 0).toLocaleString()}</strong>
        </span>
        <span class="opt-stat-chip meal" title="Daily Meal Strength: ${escapeHtml(recipeLabel)}">
          <span class="opt-stat-dish-stack">${mealIconsHtml}</span>
          <strong>${Math.round(team.mealStr || 0).toLocaleString()}</strong>
        </span>
        <span class="opt-stat-chip skill" title="Daily Direct Skill &amp; Synergy Strength">
          <img src="assets/main_skill_seed.png" class="opt-stat-icon opt-stat-item-icon" alt="" onerror="this.style.display='none'"/>
          <strong>${Math.round(team.skillStr || 0).toLocaleString()}</strong>
        </span>
        ${audit?.dailyMaxPotSlots ? `
          <span class="opt-stat-chip pot" title="Daily Pot Usage: ${Math.round(audit.potUsed || 0)}/${Math.round(audit.dailyMaxPotSlots)} ingredients across ${audit.cookedRecipesCount || 3}/3 meals">
            <img src="assets/icons/Sleep_Pot_Icon_S.png" class="opt-stat-icon" alt="" onerror="this.style.display='none'"/>
            <strong>${Math.round(audit.potUsed || 0)}/${Math.round(audit.dailyMaxPotSlots)}</strong>
          </span>
        ` : ''}
        ${audit?.hbCount > 0 ? `
          <span class="opt-stat-chip hb" title="Team Helping Bonus: ${audit.hbCount}x HB (+${audit.hbBoostPct}% speed)">
            <strong>${audit.hbCount}x HB (+${audit.hbBoostPct}%)</strong>
          </span>
        ` : ''}
        ${audit?.totalTastyChance > 0 ? `
          <span class="opt-stat-chip tasty" title="Extra Tasty Chance: +${audit.totalTastyChance.toFixed(1)}% @ ${(audit.critMultiplier || 2).toFixed(1)}x${tastyCritAdd > 0 ? ` (+${tastyCritAdd.toLocaleString()} Str)` : ''}">
            <img src="assets/icons/Sleep_Tasty_Icon_S.png" class="opt-stat-icon" alt="" onerror="this.style.display='none'"/>
            <strong>+${audit.totalTastyChance.toFixed(1)}%</strong>
          </span>
        ` : ''}
        <span class="opt-stat-chip energy ${energyCls}" title="Daily Team Energy Support: +${Math.round(team.dailyHeal || 0)} En | Bedtime Min: ${Math.round(team.bedtimeEnergy || 0)}%${audit ? ` | Avg ${audit.avgSpeedMult.toFixed(2)}x Spd` : ''}">
          <img src="assets/icons/Sleep_Energy_Icon_S.png" class="opt-stat-icon" alt="" onerror="this.style.display='none'"/>
          <strong>+${Math.round(team.dailyHeal || 0)} &bull; ${Math.round(team.bedtimeEnergy || 0)}%</strong>
        </span>
        ${audit?.totalTeamBerryJuice > 0.01 ? `
          <span class="opt-stat-chip berry-juice" title="Daily Shuckle Berry Juice Production (+${audit.totalTeamBerryJuice.toFixed(2)} Berry Juice)">
            <img src="assets/items/berryjuice.png?v=189" class="opt-stat-icon opt-stat-item-icon" alt="" onerror="this.style.display='none'"/>
            <strong>+${audit.totalTeamBerryJuice.toFixed(2)}</strong>
          </span>
        ` : ''}
        ${audit?.totalTeamCandies > 0.01 ? `
          <span class="opt-stat-chip candy" title="Daily Skill Candy Production (+${audit.totalTeamCandies.toFixed(1)} Candies)">
            <img src="assets/items/handycandys.png?v=189" class="opt-stat-icon opt-stat-item-icon" alt="" onerror="this.style.display='none'"/>
            <strong>+${audit.totalTeamCandies.toFixed(1)}</strong>
          </span>
        ` : ''}
        ${showDreamShards ? `
          <span class="opt-stat-chip shards" title="Daily Dream Shards">
            <img src="assets/items/dreamshard.png" class="opt-stat-icon" alt="" onerror="this.style.display='none'"/>
            <strong>+${Math.round(team.dreamShards || 0).toLocaleString()}</strong>
          </span>
        ` : ''}
      </div>

      <div class="opt-members-strip">
        ${team.members.map((mon, mIdx) => {
          const sprite = getSpriteFromMonData(mon);
          const nick = mon.Nickname || mon.Pokemon;
          const spec = mon.Pokemon;
          const actualLvl = parseInt(mon.Level) || 30;
          const activeBench = getBenchmarkLevel();
          const effLvl = !isCurrentBenchmark(activeBench)
            ? Math.max(actualLvl, activeBench === 'MAX' ? 100 : (parseInt(activeBench) || actualLvl))
            : actualLvl;
          const stats = getPokemonStats(spec);
          const berry = stats?.berry || 'Grepa';
          const f = getSpecialFlag(spec, stats);

          let subskills = [];
          try {
            subskills = typeof mon.Subskills === 'string' ? JSON.parse(mon.Subskills) : (mon.Subskills || []);
          } catch (e) {
            subskills = [];
          }
          const unlockedSubs = (Array.isArray(subskills) ? subskills : []).filter(s => {
            let lv = parseInt(s?.level) || 10;
            if (lv === 75) lv = 70;
            if (lv === 100) lv = 80;
            return effLvl >= lv;
          });
          const hasBFS = unlockedSubs.some(s => (s.name || '').toLowerCase() === 'berry finding s');
          const isEonMember = team.specialType === 'eon_duo' && (f === 2 || f === 3);
          const lvlLabel = effLvl !== actualLvl ? `Lv.${actualLvl}&rarr;${effLvl}` : `Lv.${effLvl}`;
          const natureName = getVal(mon, 'Nature') || 'Neutral';
          const monMinted = isMonMinted(mon);

          // Berry count per drop (1 base + 1 for Berries/All specialty + 1 for BFS)
          const specType = (stats?.specialty || '').toLowerCase();
          const berryPerDrop = 1 + ((specType.startsWith('berr') || specType === 'all') ? 1 : 0) + (hasBFS ? 1 : 0);

          // Inline subscript Ingredient A/B/C drops (matches Team Analysis & Production Comparison)
          const getOptIngCount = (lvlKey, ingName) => {
            const pool = stats?.ingredients?.[lvlKey];
            if (Array.isArray(pool)) {
              const hit = pool.find(x => x.name === ingName);
              if (hit && hit.count) return hit.count;
              if (pool[0] && pool[0].count) return pool[0].count;
            }
            return '';
          };
          const ingAName = getVal(mon, 'Ingredient A') || stats?.ingredients?.lvl1?.[0]?.name || '';
          const ingBName = getVal(mon, 'Ingredient B') || stats?.ingredients?.lvl30?.[0]?.name || ingAName;
          const ingCName = getVal(mon, 'Ingredient C') || stats?.ingredients?.lvl60?.[0]?.name || ingAName;
          const ingSlots = [
            { name: ingAName, qty: getOptIngCount('lvl1', ingAName), unlockLv: 1 },
            { name: ingBName, qty: getOptIngCount('lvl30', ingBName), unlockLv: 30 },
            { name: ingCName, qty: getOptIngCount('lvl60', ingCName), unlockLv: 60 }
          ].filter(x => x.name);

          // Strict 1-line 5-column subskills (matches Team Analysis .ta-dash-subskills-row)
          const subSlots = [10, 25, 50, 70, 80].map((slotLv, sIdx) => {
            const subObj = Array.isArray(subskills) ? subskills[sIdx] : null;
            const subName = subObj?.name || '';
            if (!subName) return `<span class="ta-dash-sub-badge sub-locked">&mdash;</span>`;
            const info = getOptSubskillBadgeInfo(subName);
            const isUnlocked = effLvl >= slotLv;
            const cls = isUnlocked ? info.cls : 'sub-locked';
            return `<span class="ta-dash-sub-badge ${cls}" title="Lv.${slotLv}: ${escapeHtml(info.fullName)}${isUnlocked ? '' : ' (Locked)'}">${escapeHtml(info.acronym)}</span>`;
          }).join('');

          return `
            <div class="opt-member-card opt-ta-card ${f > 0 ? 'special-member' : ''} ${isEonMember ? 'eon-resonance-member' : ''}">
              <div class="opt-ta-header">
                <div class="opt-ta-avatar-wrap">
                  <img src="${sprite}" class="opt-ta-sprite" alt="${escapeHtml(nick)}"/>
                  ${f > 0 ? `<span class="opt-special-star" title="Special / Legendary">SP</span>` : ''}
                </div>
                <div class="opt-ta-id-col">
                  <div class="opt-ta-name-row">
                    <strong class="opt-member-name" title="${escapeHtml(nick)} (${escapeHtml(spec)})">${escapeHtml(nick)}</strong>
                  </div>
                  <div class="opt-ta-meta-row">
                    <span class="opt-ta-lvl-pill">${lvlLabel}</span>
                    <span class="ta-nature-pill ${monMinted ? 'is-minted' : ''}" title="${monMinted ? `${escapeHtml(natureName)} (Neutralized by Mint)` : escapeHtml(natureName)}">${monMinted ? `<img src="${MINT_ICON_PATH}" class="mint-inline-icon" alt="Minted"/>` : ''}${escapeHtml(natureName)}</span>
                  </div>
                  ${isEonMember ? `<span class="opt-eon-member-badge" title="Latios + Latias Synergy: Boosted Draco Meteor &amp; Heal Pulse yields">Eon Duo</span>` : ''}
                </div>
              </div>
              <div class="opt-ta-drops-row">
                <span class="opt-ta-berry-pill" title="${escapeHtml(berry)} Berry x${berryPerDrop}">
                  <img src="assets/berries/${slugify(berry)}.png" alt="${escapeHtml(berry)}" onerror="this.style.display='none'"/>
                  <span>&times;${berryPerDrop}</span>
                </span>
                <div class="opt-ta-ings-inline">
                  ${ingSlots.map(ing => {
                    const unlocked = effLvl >= ing.unlockLv;
                    return `<span class="ta-ing-sub-item ${unlocked ? '' : 'locked'}" title="Lv.${ing.unlockLv}: ${escapeHtml(ing.name)} x${ing.qty}"><img src="assets/ingredients/${slugify(ing.name)}.png" alt="${escapeHtml(ing.name)}" onerror="this.style.display='none'"/><sub>${ing.qty}</sub></span>`;
                  }).join('')}
                </div>
              </div>
              <div class="ta-dash-subskills-row opt-ta-subskills">
                ${subSlots}
              </div>
              ${renderMemberBreakdown(team.breakdown && team.breakdown[mIdx])}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderOptimizerResults(results) {
  if (!results || !Array.isArray(results.topTeams) || results.topTeams.length === 0) {
    return `
      <div class="team-opt-empty-banner">
        <p>Click <strong>Generate Teams</strong> above to discover the highest-scoring legal 5-Pok&eacute;mon teams and diverse squad archetypes across 100% of your Box.</p>
      </div>
    `;
  }

  const rankBadges = [
    { label: '#1 Optimal', cls: 'rank-gold' },
    { label: '#2', cls: 'rank-silver' },
    { label: '#3', cls: 'rank-bronze' },
    { label: '#4', cls: 'rank-standard' },
    { label: '#5', cls: 'rank-standard' }
  ];

  const hasArchetypes = Array.isArray(results.diverseArchetypes) && results.diverseArchetypes.length > 0;
  const activeView = (optState.resultsView === 'archetypes' && hasArchetypes) ? 'archetypes' : 'top5';
  const isStale = results.signature && results.signature !== getOptimizerSignature('static');
  const prunedNote = results.prunedBranches > 0 ? ` (${results.prunedBranches.toLocaleString()} branches pruned)` : '';

  return `
    ${isStale ? `<div class="opt-stale-banner">Settings changed since this compute &mdash; click <b>Run Compute</b> to refresh these teams.</div>` : ''}
    <div class="team-opt-results-header">
      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        <h4>${activeView === 'archetypes' ? 'Diverse Archetype Squads' : 'Top 5 Mathematically Proven Legal Teams'}</h4>
        ${hasArchetypes ? `
          <div class="toggle-group mini-toggles opt-results-view-toggle" id="opt-results-view-toggle">
            <button type="button" class="toggle-btn ${activeView === 'top5' ? 'active' : ''}" data-rview="top5">Top 5 Overall</button>
            <button type="button" class="toggle-btn ${activeView === 'archetypes' ? 'active' : ''}" data-rview="archetypes">Diverse Archetypes (${results.diverseArchetypes.length})</button>
          </div>
        ` : ''}
      </div>
      <span class="team-opt-results-sub">Checked ${results.totalChecked ? results.totalChecked.toLocaleString() : '0'} combinations${prunedNote}${results.poolStats ? ` across ${results.poolStats.selectedCount}/${results.poolStats.totalEligible} candidates (Stage 1: 100% Box)` : ''} in ${((results.durationMs || 0) / 1000).toFixed(2)}s</span>
    </div>

    <div class="team-opt-cards-grid">
      ${activeView === 'archetypes'
        ? results.diverseArchetypes.map((team, idx) =>
            renderStaticTeamCard(
              team,
              team.archetypeLabel || `Archetype #${idx + 1}`,
              idx === 0 ? 'rank-gold' : 'rank-archetype',
              idx,
              'archetypes'
            )
          ).join('')
        : results.topTeams.map((team, rankIdx) => {
            const rank = rankBadges[rankIdx] || { label: `#${rankIdx + 1} Team`, cls: 'rank-standard' };
            return renderStaticTeamCard(team, rank.label, rank.cls, rankIdx, 'top5');
          }).join('')}
    </div>
  `;
}

function renderWeeklyResults(res) {
  if (!res || !Array.isArray(res.days) || res.days.length === 0) {
    return `
      <div class="team-opt-empty-banner">
        <p>Click <strong>Run 7-Day Weekly Swap Optimizer</strong> above to generate a complete <strong>Monday &rarr; Sunday</strong> daily swap schedule with persistent energy, shared Ingredient Bag, Sunday 2.0x Pot / 3.0x Crit scaling, and exact gain vs. your best Static 7-Day Team.</p>
      </div>
    `;
  }

  const isStale = res.signature && res.signature !== getOptimizerSignature('weekly');
  const fmt = n => Math.round(n || 0).toLocaleString();
  const presetLabel = (SWAP_BUDGET_PRESETS[res.swapBudgetMode] || SWAP_BUDGET_PRESETS.max_2).label;
  const isFrontLoad = res.objective === 'drowsy_frontload';
  const wkIsland = res.settings?.island || optState.selectedIsland || currentIsland || 'Greengrass Isle';
  const wkRank = getSnorlaxRankForStrength(wkIsland, res.totalWeeklyStr);
  const wkRankIcon = getSnorlaxRankIconPath(wkRank.rank);
  const wkRankPill = `<span class="snorlax-rank-pill hero-rank" title="Projected Final Snorlax Rank on ${escapeHtml(wkIsland)} (${wkRank.nextRank ? 'Next: ' + wkRank.nextRank + ' @ ' + fmt(wkRank.nextStrength) : 'Max Rank'})"><img src="${wkRankIcon}" class="snorlax-rank-icon" alt="" onerror="this.style.display='none'"/><span>${escapeHtml(wkRank.rank)}</span></span>`;
  const gainPositive = isFrontLoad ? ((res.gainVsStaticDrowsyStr || 0) > 0) : (res.gainVsStaticStr > 0);
  const gainText = isFrontLoad
    ? (gainPositive
        ? `+${(res.gainVsStaticDrowsyPct || 0).toFixed(1)}% (+${fmt(res.gainVsStaticDrowsyStr)} Cumulative) vs. Best Static 7-Day`
        : `Matches Best Static 7-Day Cumulative (${fmt(res.staticBaseline?.cumulativeDrowsyStr || res.cumulativeDrowsyStr)})`)
    : (gainPositive
        ? `+${res.gainVsStaticPct.toFixed(1)}% (+${fmt(res.gainVsStaticStr)} Str) vs. Best Static 7-Day Team`
        : `Matches Best Static 7-Day Team (${fmt(res.staticBaseline?.totalWeeklyStr || res.totalWeeklyStr)} Str)`);

  return `
    ${isStale ? `<div class="opt-stale-banner">Weekly settings or per-day pins changed since this compute &mdash; click <b>Re-Optimize 7-Day Plan</b> to update.</div>` : ''}

    <!-- HERO WEEKLY SUMMARY BANNER -->
    <div class="weekly-hero-banner ${isFrontLoad ? 'is-frontload' : ''}">
      <div class="weekly-hero-top">
        <div class="weekly-hero-title-col">
          <div class="weekly-hero-kicker">${isFrontLoad ? 'FRONT-LOAD (7x&rarr;1x CUMULATIVE DROWSY POWER)' : 'OPTIMAL 7-DAY WEEKLY SCHEDULE'} &bull; ${escapeHtml(presetLabel.toUpperCase())}</div>
          <div class="weekly-hero-total-row">
            ${isFrontLoad ? `
              <span class="weekly-hero-total-val">${fmt(res.cumulativeDrowsyStr)} <small>7-Night Cumulative (7x&rarr;1x)</small></span>
              <span class="weekly-hero-secondary-val" title="Final Sunday Snorlax Strength">Sunday Final: <strong>${fmt(res.totalWeeklyStr)} Str</strong></span>
              ${wkRankPill}
            ` : `
              <span class="weekly-hero-total-val">${fmt(res.totalWeeklyStr)} <small>7-Day Total Str</small></span>
              ${wkRankPill}
              ${res.cumulativeDrowsyStr > 0 ? `<span class="weekly-hero-secondary-val" title="7-Night Compounding Strength (Mon 7x .. Sun 1x)">7-Night Cumulative: <strong>${fmt(res.cumulativeDrowsyStr)}</strong></span>` : ''}
            `}
            <span class="weekly-gain-pill ${gainPositive ? 'positive' : 'neutral'}">${gainText}</span>
          </div>
          ${res.prepInfo && res.prepInfo.totalItems > 0 ? `
            <div class="weekly-prep-gain-row">
              <span class="weekly-prep-gain-badge">
                Sunday Night Prep Gain: <strong>+${(isFrontLoad ? (res.prepGainDrowsyPct || 0) : (res.prepGainPct || 0)).toFixed(1)}% (+${fmt(isFrontLoad ? res.prepGainDrowsyStr : res.prepGainStr)} ${isFrontLoad ? 'Cumulative' : 'Str'})</strong> vs. 0-Bag Start (${fmt(isFrontLoad ? res.noPrepDrowsyStr : res.noPrepWeeklyStr)})
              </span>
            </div>
          ` : ''}
        </div>
        <div class="weekly-hero-actions">
          <button type="button" class="opt-export-sessions-btn" id="opt-export-weekly-sessions-btn">
            ${renderIcon('save', { size: 15 })} Export All 7 Days as Team Sessions
          </button>
          ${optState.weeklyExportMessage ? `<span class="weekly-export-toast">${escapeHtml(optState.weeklyExportMessage)}</span>` : ''}
        </div>
      </div>

      <div class="weekly-hero-metrics">
        <span class="opt-breakdown-chip berry"><strong>${fmt(res.totalWeeklyBerry)}</strong> Berry Str</span>
        <span class="opt-breakdown-chip meal"><strong>${fmt(res.totalWeeklyMeal)}</strong> Meal Str</span>
        <span class="opt-breakdown-chip skill"><strong>${fmt(res.totalWeeklySkill)}</strong> Skill &amp; Crit (${fmt(res.totalWeeklyTastyCrit)} Tasty)</span>
        ${res.totalWeeklyDreamShards > 0 ? `<span class="opt-breakdown-chip shards"><strong>${fmt(res.totalWeeklyDreamShards)}</strong> Dream Shards</span>` : ''}
        <span class="weekly-meta-chip"><strong>${res.totalSwaps}</strong> Total Swaps</span>
        <span class="weekly-meta-chip"><strong>${res.uniqueMonsCount}</strong> Unique Pok&eacute;mon</span>
        <span class="weekly-meta-chip">Mon&ndash;Sat Reserve: <strong>${Math.round((res.reserveRatio || 0) * 100)}%</strong></span>
        <span class="weekly-meta-chip">${(res.evaluatedCount || 0).toLocaleString()} schedules in ${((res.durationMs || 0) / 1000).toFixed(2)}s</span>
      </div>
    </div>

    <!-- BOX-REALISTIC SUNDAY NIGHT PREP CARD -->
    ${res.prepInfo && res.prepInfo.shoppingList && res.prepInfo.shoppingList.length > 0 ? `
      <div class="weekly-prep-card">
        <div class="weekly-prep-card-hdr">
          <div>
            <strong>Box-Realistic Sunday Night Prep Shopping List</strong>
            <span class="weekly-prep-sub">Realistic &le;3-day Box prep (${res.prepInfo.totalItems}/${res.prepInfo.bagCapacity} bag slots${res.prepInfo.targetRecipeNames?.length ? ` &bull; Targeting ${escapeHtml(res.prepInfo.targetRecipeNames.join(' & '))}` : ''})</span>
          </div>
        </div>
        <div class="weekly-prep-chips">
          ${res.prepInfo.shoppingList.map(item => `
            <div class="weekly-prep-chip" title="${escapeHtml(item.role)} - Best Box Farmer: ${escapeHtml(item.bestFarmerName)} (${item.bestFarmerDaily}/d${item.prepDays ? `, ~${item.prepDays}d prep` : ''})">
              <img src="assets/ingredients/${slugify(item.name)}.png" alt="${escapeHtml(item.name)}" onerror="this.style.display='none'"/>
              <div class="weekly-prep-chip-info">
                <strong>${escapeHtml(item.name)} &times;${item.qty}${item.prepDays ? ` <span class="weekly-prep-days-pill">~${item.prepDays}d</span>` : ''}</strong>
                <span>${escapeHtml(item.bestFarmerName)} (${item.bestFarmerDaily}/d)</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <!-- MON -> SUN 7-DAY TIMELINE -->
    <div class="weekly-timeline-grid">
      ${res.days.map((day, dIdx) => {
        const dayPins = optState.perDayPins[dIdx] || [];
        const drowsyWt = day.drowsyWeight || (7 - dIdx);
        return `
          <div class="weekly-day-card ${day.isSunday ? 'is-sunday' : ''}">
            <div class="weekly-day-header">
              <div class="weekly-day-title-row">
                <span class="weekly-day-badge ${day.isSunday ? 'sun' : ''}">${day.dayLabel}</span>
                <span class="weekly-drowsy-weight-pill ${isFrontLoad && drowsyWt >= 5 ? 'frontload-hot' : (isFrontLoad ? 'frontload-on' : '')}" title="Day ${dIdx + 1} compounds across ${drowsyWt} sleep night${drowsyWt > 1 ? 's' : ''} (${fmt(day.drowsyContribution || (day.totalStr * drowsyWt))} cumulative Str)">${drowsyWt}x Nights</span>
                ${day.isSunday ? `<span class="weekly-sunday-pill">2.0x Pot &bull; 3.0x Crit &bull; Relaxed Bedtime</span>` : ''}
                ${dIdx > 0 ? `<span class="weekly-swap-count-pill ${day.swapsFromPrev > 0 ? 'swapped' : ''}">${day.swapsFromPrev} Swap${day.swapsFromPrev === 1 ? '' : 's'}</span>` : `<span class="weekly-swap-count-pill">Week Opener</span>`}
                ${day.magoZoneEndPct > 0 ? `<span class="weekly-zone-pill" title="Persistent Psystrike Mago Berry Zone (+${day.magoZoneBonusStr.toLocaleString()} Str today)">Mago Zone +${day.magoZoneEndPct.toFixed(1)}%</span>` : ''}
                ${day.satCarryPotSaved > 0 ? `<span class="weekly-carry-pill">Saves +${day.satCarryPotSaved} Pot &rarr; Sun</span>` : ''}
                ${day.satCarryPotApplied > 0 ? `<span class="weekly-carry-pill">Sat Carry +${day.satCarryPotApplied} Breakfast Pot</span>` : ''}
              </div>
              <div class="weekly-day-score-wrap">
                <strong class="weekly-day-total">${fmt(day.totalStr)} Str</strong>
                <span class="weekly-day-sub">B: ${fmt(day.berryStr)} &bull; M: ${fmt(day.mealStr)} &bull; S: ${fmt(day.skillStr)}</span>
              </div>
            </div>

            <!-- 5 MEMBERS ROW -->
            <div class="weekly-day-members">
              ${(day.members || []).map((mon, slotIdx) => {
                if (!mon) return '';
                const sprite = getSpriteFromMonData(mon);
                const nick = mon.Nickname || mon.Pokemon;
                const sE = day.startEnergies?.[slotIdx] ?? 100;
                const bE = day.bedtimeEnergies?.[slotIdx] ?? 100;
                const isSwappedIn = (day.swappedInIds || []).includes(mon.id);
                const isDayPinned = dayPins.includes(mon.id);
                const isGlobalPinned = optState.pinnedMonIds.includes(mon.id);
                const energyCls = bE >= 100 ? 'high' : (bE >= 60 ? 'mid' : 'low');

                return `
                  <div class="weekly-mon-tile ${isSwappedIn ? 'swapped-in' : ''} ${isDayPinned ? 'day-pinned' : ''}">
                    <div class="weekly-mon-top">
                      <img src="${sprite}" class="weekly-mon-sprite" alt="${escapeHtml(nick)}"/>
                      ${isSwappedIn ? `<span class="weekly-in-badge">IN</span>` : ''}
                      <button type="button" class="weekly-day-pin-btn ${isDayPinned || isGlobalPinned ? 'active' : ''}"
                        data-day-pin="${dIdx}" data-mon-id="${escapeHtml(mon.id)}"
                        title="${isGlobalPinned ? 'Pinned all week' : (isDayPinned ? `Unpin from ${day.dayLabel}` : `Pin on ${day.dayLabel} and re-optimize`)}"
                        ${isGlobalPinned ? 'disabled' : ''}>
                        ${isGlobalPinned ? 'ALL' : (isDayPinned ? 'PIN' : 'Pin')}
                      </button>
                    </div>
                    <strong class="weekly-mon-name" title="${escapeHtml(nick)} (${escapeHtml(mon.Pokemon)})">${escapeHtml(nick)}</strong>
                    <span class="weekly-mon-spec">${escapeHtml(mon.Pokemon)}</span>
                    <span class="weekly-mon-energy ${energyCls}" title="Morning Start Energy -> Bedtime Energy">
                      ${sE}% &rarr; ${bE}%
                    </span>
                  </div>
                `;
              }).join('')}
            </div>

            ${day.swappedOutMons && day.swappedOutMons.length > 0 ? `
              <div class="weekly-swap-out-note">
                Swapped Out (Box +5% Recovery): <strong>${day.swappedOutMons.map(m => escapeHtml(m.Nickname || m.Pokemon)).join(', ')}</strong>
              </div>
            ` : ''}

            <!-- COOKED MEALS + END-OF-DAY BAG FOOTER -->
            <div class="weekly-day-footer">
              <div class="weekly-meals-strip">
                ${(day.meals || []).map(meal => `
                  <span class="weekly-meal-chip" title="${meal.slot}: ${escapeHtml(meal.name)} (Pot ${meal.potCap}, Crit ${meal.critPct}%)">
                    <img src="${/^mixed\b/i.test(meal.name || '') ? 'assets/icons/Sleep_Pot_Icon_S.png' : `assets/dishes/${recipeSlugify(meal.name)}.png`}" alt="" onerror="this.onerror=null; this.src='assets/icons/Sleep_Pot_Icon_S.png'"/>
                    <span><b>${meal.slot[0]}:</b> ${escapeHtml(meal.name)}</span>
                    <small>${meal.critPct}%</small>
                  </span>
                `).join('')}
              </div>

              <div class="weekly-bag-and-action">
                <div class="weekly-bag-snapshot" title="Ingredients carried over into the next morning">
                  <span class="weekly-bag-label">End Bag: <strong>${day.endBagCount}/${day.bagCapacity}</strong></span>
                  <div class="weekly-bag-minis">
                    ${(day.topBagItems || []).slice(0, 4).map(it => `
                      <span class="weekly-bag-mini-chip" title="${escapeHtml(it.name)}: ${it.qty}">
                        <img src="assets/ingredients/${slugify(it.name)}.png" alt="${escapeHtml(it.name)}" onerror="this.style.display='none'"/>${it.qty}
                      </span>
                    `).join('')}
                  </div>
                </div>
                <button type="button" class="opt-load-day-btn" data-weekly-day="${dIdx}">
                  Load ${day.dayShort} into Team Analysis
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderLegalityBadge(team) {
  if (team.specialType === 'eon_duo') {
    return `<span class="opt-legality-pill eon-duo">Eon Duo Synergy Active</span>`;
  }
  if (team.specialType === 'legendary') {
    return `<span class="opt-legality-pill legendary">${escapeHtml(team.specialSummary || 'Special Legal')}</span>`;
  }
  return `<span class="opt-legality-pill standard">Standard Legal Team</span>`;
}

function renderPinModal(currentRoster) {
  const pinnedSpecialFlags = optState.pinnedMonIds
    .map(id => currentRoster.find(x => x.id === id))
    .filter(Boolean)
    .map(x => getSpecialFlag(x.Pokemon, getPokemonStats(x.Pokemon)))
    .filter(f => f > 0);

  const filtered = filterRosterByUnifiedState(currentRoster, optPinFilterState);

  return `
    <div class="modal-overlay" id="opt-pin-modal">
      <div class="modal-content upf-modal-shell">
        <div class="modal-header">
          <h3>Pin Pok&eacute;mon for ${optState.optimizerMode === 'weekly' ? 'All 7 Days' : 'Team'} (${optState.pinnedMonIds.length}/4)</h3>
          <button type="button" class="modal-close-btn" id="opt-close-pin-modal" aria-label="Close" title="Close">&times;</button>
        </div>
        <div class="upf-modal-filter-wrap">
          ${renderUnifiedRosterFilterBar('opt-pin', optPinFilterState)}
        </div>
        <div class="upf-modal-grid" id="opt-pin-grid">
          ${filtered.map(m => {
            const isPinned = optState.pinnedMonIds.includes(m.id);
            const sf = getSpecialFlag(m.Pokemon, getPokemonStats(m.Pokemon));
            const isSpecialBlocked = !isPinned && sf > 0 && !isLegalSpecialTeam([...pinnedSpecialFlags, sf]);
            return renderUnifiedPickerCard(m, {
              isSelected: isPinned,
              selectedCls: 'selected',
              isBlocked: isSpecialBlocked,
              blockedReason: 'Special Pokemon Limit: Only 1 Special Pokemon allowed per team (except Latios + Latias Eon Duo)',
              dataAttr: `data-toggle-pin="${escapeHtml(m.id)}"`,
              badgeText: isPinned ? 'PINNED' : (isSpecialBlocked ? 'SP LIMIT' : '')
            });
          }).join('') || '<div class="upf-empty-msg">No Pok&eacute;mon match your filter.</div>'}
        </div>
        <div class="modal-footer" style="padding:10px 16px; display:flex; justify-content:flex-end;">
          <button type="button" class="primary-btn" id="opt-done-pin-btn">Done</button>
        </div>
      </div>
    </div>
  `;
}

function renderExcludeModal(currentRoster) {
  const filtered = filterRosterByUnifiedState(currentRoster, optExcludeFilterState);
  return `
    <div class="modal-overlay" id="opt-exclude-modal">
      <div class="modal-content upf-modal-shell">
        <div class="modal-header">
          <h3>Exclude Pok&eacute;mon from Search (${optState.excludedMonIds.length})</h3>
          <button type="button" class="modal-close-btn" id="opt-close-exclude-modal" aria-label="Close" title="Close">&times;</button>
        </div>
        <div class="upf-modal-filter-wrap">
          ${renderUnifiedRosterFilterBar('opt-exclude', optExcludeFilterState)}
        </div>
        <div class="upf-modal-grid" id="opt-exclude-grid">
          ${filtered.map(m => {
            const isExcluded = optState.excludedMonIds.includes(m.id);
            return renderUnifiedPickerCard(m, {
              isSelected: isExcluded,
              selectedCls: 'selected-red',
              dataAttr: `data-toggle-exclude="${escapeHtml(m.id)}"`,
              badgeText: isExcluded ? 'EXCLUDED' : ''
            });
          }).join('') || '<div class="upf-empty-msg">No Pok&eacute;mon match your filter.</div>'}
        </div>
        <div class="modal-footer" style="padding:10px 16px; display:flex; justify-content:flex-end;">
          <button type="button" class="primary-btn" id="opt-done-exclude-btn">Done</button>
        </div>
      </div>
    </div>
  `;
}

function attachOptimizerListeners(container, currentRoster) {
  // Mode Switcher (Static vs Intra-Day vs Weekly)
  const staticTab = container.querySelector('#opt-switch-static');
  if (staticTab) {
    staticTab.addEventListener('click', () => {
      if (optState.optimizerMode !== 'static') {
        optState.optimizerMode = 'static';
        if (optState.objective === 'drowsy_frontload') optState.objective = 'total';
        renderTeamOptimizer();
      }
    });
  }
  const intraDayTab = container.querySelector('#opt-switch-intraday');
  if (intraDayTab) {
    intraDayTab.addEventListener('click', () => {
      if (optState.optimizerMode !== 'intraday') {
        optState.optimizerMode = 'intraday';
        if (optState.objective === 'drowsy_frontload') optState.objective = 'total';
        renderTeamOptimizer();
      }
    });
  }
  const weeklyTab = container.querySelector('#opt-switch-weekly');
  if (weeklyTab) {
    weeklyTab.addEventListener('click', () => {
      if (optState.optimizerMode !== 'weekly') {
        optState.optimizerMode = 'weekly';
        renderTeamOptimizer();
      }
    });
  }

  // Intra-Day Config Controls
  container.querySelectorAll('#opt-intraday-preset-pills button').forEach(btn => {
    btn.addEventListener('click', () => {
      optState.intraDayPreset = btn.dataset.preset || '2_switches';
      renderTeamOptimizer();
    });
  });
  container.querySelectorAll('#opt-intraday-daymode-pills button').forEach(btn => {
    btn.addEventListener('click', () => {
      optState.intraDayMode = btn.dataset.daymode || 'repeatable';
      renderTeamOptimizer();
    });
  });
  container.querySelectorAll('#opt-intraday-maxswaps-pills button').forEach(btn => {
    btn.addEventListener('click', () => {
      optState.intraDayMaxSwaps = parseInt(btn.dataset.maxswaps, 10) || 5;
      renderTeamOptimizer();
    });
  });
  container.querySelectorAll('.intraday-load-block-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const bIdx = parseInt(btn.dataset.blockIdx, 10);
      const plan = optState.lastIntraDayResult?.bestPlan;
      const blk = plan?.blocks?.[bIdx];
      if (!blk || !blk.members) return;
      loadTeamIntoSandbox(blk.members.map(m => m.monRef), {
        sessionName: `Intra-Day Block ${bIdx + 1}: ${optState.selectedIsland}`,
        island: optState.selectedIsland,
        areaBonus: getOptimizerAreaBonus(optState.selectedIsland),
        dishCategory: optState.selectedCategory || 'ALL',
        basePotSize: optState.basePotSize || 87,
        expertBonus: optState.expertBonus || 'none',
        benchmarkLevel: getBenchmarkLevel(),
        isGoodCamp: getIsGoodCampActive(),
        isMaxSkillInvestment: !!isMaxSkillInvestment,
        enforceBedtimeEnergy: !!optState.enforceBedtimeEnergy,
        morningTriggerBank: !!optState.morningTriggerBank,
        forceMaxEnergy: !!optState.forceMaxEnergy
      });
    });
  });

  // Dish Category Pills & Base Pot Input
  container.querySelectorAll('#opt-dish-pills button').forEach(btn => {
    btn.addEventListener('click', () => {
      optState.selectedCategory = btn.dataset.cat;
      renderTeamOptimizer();
    });
  });
  const optPotInp = container.querySelector('#opt-base-pot-input');
  if (optPotInp) {
    optPotInp.addEventListener('change', (e) => {
      optState.basePotSize = Math.max(21, Math.min(87, parseInt(e.target.value, 10) || 87));
      e.target.value = optState.basePotSize;
      renderTeamOptimizer();
    });
  }

  // Expert Bonus Pills
  container.querySelectorAll('#opt-expert-bonus-pills .expert-bonus-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      optState.expertBonus = btn.dataset.expert || 'none';
      const activeIsle = currentIsland || optState.selectedIsland;
      if (activeIsle && ISLAND_DB[activeIsle]?.expertBonus) {
        const nextWeekly = optState.expertBonus === 'none' ? null : optState.expertBonus;
        setExpertWeeklyBonus(nextWeekly);
        optState._syncedWeeklyBonus = nextWeekly;
        if (typeof window.updateIslandTriggerCard === 'function') window.updateIslandTriggerCard();
      }
      renderTeamOptimizer();
    });
  });

  // Objective Pills
  container.querySelectorAll('#opt-objective-pills button').forEach(btn => {
    btn.addEventListener('click', () => {
      optState.objective = btn.dataset.obj || 'total';
      renderTeamOptimizer();
    });
  });

  // Target Dish Dropdown + Min Cooks Pills
  const targetDishSel = container.querySelector('#opt-target-dish-select');
  if (targetDishSel) {
    targetDishSel.addEventListener('change', (e) => {
      optState.targetRecipeName = e.target.value || '';
      renderTeamOptimizer();
    });
  }
  container.querySelectorAll('#opt-target-cooks-pills button').forEach(btn => {
    btn.addEventListener('click', () => {
      optState.targetMinCooks = Math.max(1, Math.min(3, parseInt(btn.dataset.cooks, 10) || 1));
      renderTeamOptimizer();
    });
  });

  // Speed Preset Pills
  container.querySelectorAll('#opt-speed-pills button').forEach(btn => {
    btn.addEventListener('click', () => {
      optState.speedPreset = btn.dataset.speed || 'balanced';
      renderTeamOptimizer();
    });
  });

  // Static Results View Toggle (Top 5 vs Diverse Archetypes)
  container.querySelectorAll('#opt-results-view-toggle button').forEach(btn => {
    btn.addEventListener('click', () => {
      optState.resultsView = btn.dataset.rview || 'top5';
      renderTeamOptimizer();
    });
  });

  // Weekly Swap Budget Pills
  container.querySelectorAll('#opt-swap-budget-pills button').forEach(btn => {
    btn.addEventListener('click', () => {
      optState.swapBudgetMode = btn.dataset.budget || 'max_2';
      renderTeamOptimizer();
    });
  });

  // Weekly Bag Capacity Input
  const bagCapInp = container.querySelector('#opt-bag-cap-input');
  if (bagCapInp) {
    bagCapInp.addEventListener('change', (e) => {
      optState.bagCapacity = Math.max(100, Math.min(1000, parseInt(e.target.value, 10) || 700));
      e.target.value = optState.bagCapacity;
      renderTeamOptimizer();
    });
  }

  // Weekly Auto-Suggest Sunday Night Prep Toggle
  const autoPrepBtn = container.querySelector('#opt-auto-prep-btn');
  if (autoPrepBtn) {
    autoPrepBtn.addEventListener('click', () => {
      optState.autoSuggestPrep = !optState.autoSuggestPrep;
      if (optState.autoSuggestPrep) optState.showStartBagEditor = false;
      renderTeamOptimizer();
    });
  }

  // Manual Monday Starting Bag Editor
  const toggleBagBtn = container.querySelector('#opt-toggle-startbag-btn');
  if (toggleBagBtn) {
    toggleBagBtn.addEventListener('click', () => {
      optState.showStartBagEditor = !optState.showStartBagEditor;
      renderTeamOptimizer();
    });
  }
  const closeBagBtn = container.querySelector('#opt-close-startbag-btn');
  if (closeBagBtn) {
    closeBagBtn.addEventListener('click', () => {
      optState.showStartBagEditor = false;
      renderTeamOptimizer();
    });
  }
  const clearBagBtn = container.querySelector('#opt-clear-startbag-btn');
  if (clearBagBtn) {
    clearBagBtn.addEventListener('click', () => {
      optState.initialBag = {};
      renderTeamOptimizer();
    });
  }
  container.querySelectorAll('.opt-startbag-input').forEach(inp => {
    inp.addEventListener('change', (e) => {
      const ing = inp.dataset.ing;
      const val = Math.max(0, Math.min(optState.bagCapacity || 700, parseInt(e.target.value, 10) || 0));
      if (val > 0) optState.initialBag[ing] = val;
      else delete optState.initialBag[ing];
      e.target.value = val;
    });
  });

  // Mobile Topbar Settings Drawer + Quick Run/Stop
  const mobSettingsBtn = container.querySelector('#opt-mobile-settings-toggle');
  if (mobSettingsBtn) {
    mobSettingsBtn.addEventListener('click', () => {
      optState.mobileSettingsOpen = !optState.mobileSettingsOpen;
      renderTeamOptimizer();
    });
  }
  const mobRunBtn = container.querySelector('#opt-mobile-run-btn');
  if (mobRunBtn) {
    mobRunBtn.addEventListener('click', () => {
      const mainRun = container.querySelector('#team-opt-run-btn');
      if (mainRun) mainRun.click();
    });
  }
  const mobStopBtn = container.querySelector('#opt-mobile-stop-btn');
  if (mobStopBtn) {
    mobStopBtn.addEventListener('click', () => {
      const mainStop = container.querySelector('#team-opt-stop-btn');
      if (mainStop) mainStop.click();
    });
  }
  const mobMaxSkillBtn = container.querySelector('#opt-mob-max-skills-btn');
  if (mobMaxSkillBtn) {
    mobMaxSkillBtn.addEventListener('click', () => {
      const mainBtn = container.querySelector('#opt-pill-max-skills');
      if (mainBtn) mainBtn.click();
    });
  }
  const mobGctBtn = container.querySelector('#opt-mob-gct-btn');
  if (mobGctBtn) {
    mobGctBtn.addEventListener('click', () => {
      const mainBtn = container.querySelector('#opt-pill-good-camp');
      if (mainBtn) mainBtn.click();
    });
  }
  const mobEnergyBtn = container.querySelector('#opt-mob-energy-btn');
  if (mobEnergyBtn) {
    mobEnergyBtn.addEventListener('click', () => {
      optState.forceMaxEnergy = !optState.forceMaxEnergy;
      renderTeamOptimizer();
    });
  }
  const mobPotInp = container.querySelector('#opt-mob-pot-input');
  if (mobPotInp) {
    mobPotInp.addEventListener('change', (e) => {
      const v = Math.max(21, Math.min(87, parseInt(e.target.value, 10) || 87));
      optState.basePotSize = v;
      e.target.value = v;
      renderTeamOptimizer();
    });
  }
  container.querySelectorAll('#opt-mob-benchmark-bar button').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = container.querySelector(`#opt-benchmark-bar button[data-level="${btn.dataset.level}"]`);
      if (target) target.click();
    });
  });
  container.querySelectorAll('#opt-mob-dish-pills button').forEach(btn => {
    btn.addEventListener('click', () => {
      optState.selectedCategory = btn.dataset.cat || 'ALL';
      renderTeamOptimizer();
    });
  });

  // Pin & Exclude — Shared Team Analysis Swap/Slot Picker Modal
  const openPinBtn = container.querySelector('#opt-open-pin-btn');
  if (openPinBtn) {
    openPinBtn.addEventListener('click', () => {
      openSharedRosterPickerModal({
        mode: 'pin',
        title: (cnt) => `Pin Pokémon for ${optState.optimizerMode === 'weekly' ? 'All 7 Days' : 'Team'} (${cnt}/4)`,
        getSelectedIds: () => optState.pinnedMonIds,
        maxSelected: 4,
        checkSpecialLimit: true,
        onToggle: (id) => {
          if (optState.pinnedMonIds.includes(id)) {
            optState.pinnedMonIds = optState.pinnedMonIds.filter(x => x !== id);
          } else if (optState.pinnedMonIds.length < 4) {
            optState.pinnedMonIds = [...optState.pinnedMonIds, id];
          }
        },
        onClearAll: () => {
          optState.pinnedMonIds = [];
        },
        onClose: () => {
          renderTeamOptimizer();
        }
      });
    });
  }
  const openExBtn = container.querySelector('#opt-open-exclude-btn');
  if (openExBtn) {
    openExBtn.addEventListener('click', () => {
      openSharedRosterPickerModal({
        mode: 'exclude',
        title: (cnt) => `Exclude Pokémon from Search (${cnt})`,
        getSelectedIds: () => optState.excludedMonIds,
        checkSpecialLimit: false,
        onToggle: (id) => {
          if (optState.excludedMonIds.includes(id)) {
            optState.excludedMonIds = optState.excludedMonIds.filter(x => x !== id);
          } else {
            optState.excludedMonIds = [...optState.excludedMonIds, id];
          }
        },
        onClearAll: () => {
          optState.excludedMonIds = [];
        },
        onClose: () => {
          renderTeamOptimizer();
        }
      });
    });
  }
  const clearConstBtn = container.querySelector('#opt-clear-constraints-btn');
  if (clearConstBtn) {
    clearConstBtn.addEventListener('click', () => {
      optState.pinnedMonIds = [];
      optState.excludedMonIds = [];
      optState.perDayPins = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
      renderTeamOptimizer();
    });
  }
  const toggleParamsBtn = container.querySelector('#opt-toggle-params-btn');
  if (toggleParamsBtn) {
    toggleParamsBtn.addEventListener('click', () => {
      optState.showCalcParams = !optState.showCalcParams;
      renderTeamOptimizer();
    });
  }

  // Remove constraint chips
  container.querySelectorAll('.opt-remove-chip[data-unpin]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      optState.pinnedMonIds = optState.pinnedMonIds.filter(id => id !== btn.dataset.unpin);
      renderTeamOptimizer();
    });
  });
  container.querySelectorAll('.opt-remove-chip[data-unexclude]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      optState.excludedMonIds = optState.excludedMonIds.filter(id => id !== btn.dataset.unexclude);
      renderTeamOptimizer();
    });
  });
  container.querySelectorAll('.opt-remove-chip[data-undaypin]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const [dStr, monId] = (btn.dataset.undaypin || '').split(':');
      const d = parseInt(dStr, 10);
      if (optState.perDayPins[d]) {
        optState.perDayPins[d] = optState.perDayPins[d].filter(id => id !== monId);
      }
      renderTeamOptimizer();
    });
  });

  // Per-Day Quick Pin Toggle right on each Weekly Day Card
  container.querySelectorAll('.weekly-day-pin-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const d = parseInt(btn.dataset.dayPin, 10);
      const monId = btn.dataset.monId;
      if (!monId || isNaN(d)) return;
      const cur = optState.perDayPins[d] || [];
      if (cur.includes(monId)) {
        optState.perDayPins[d] = cur.filter(id => id !== monId);
      } else if (cur.length + optState.pinnedMonIds.length < 5) {
        optState.perDayPins[d] = [...cur, monId];
      }
      renderTeamOptimizer();
    });
  });

  // Pin Modal interactions (Unified Roster Filter Bar + Picker Cards)
  const pinModal = document.getElementById('opt-pin-modal');
  if (pinModal) {
    pinModal.addEventListener('click', (e) => {
      if (e.target === pinModal) { optState.showPinModal = false; renderTeamOptimizer(); }
    });
    const refreshPinGrid = () => {
      const grid = document.getElementById('opt-pin-grid');
      if (!grid) return;
      const pinnedFlags = optState.pinnedMonIds
        .map(id => currentRoster.find(x => x.id === id))
        .filter(Boolean)
        .map(x => getSpecialFlag(x.Pokemon, getPokemonStats(x.Pokemon)))
        .filter(f => f > 0);
      const filtered = filterRosterByUnifiedState(currentRoster, optPinFilterState);
      grid.innerHTML = filtered.map(m => {
        const isPinned = optState.pinnedMonIds.includes(m.id);
        const sf = getSpecialFlag(m.Pokemon, getPokemonStats(m.Pokemon));
        const isSpecialBlocked = !isPinned && sf > 0 && !isLegalSpecialTeam([...pinnedFlags, sf]);
        return renderUnifiedPickerCard(m, {
          isSelected: isPinned,
          selectedCls: 'selected',
          isBlocked: isSpecialBlocked,
          blockedReason: 'Special Pokemon Limit: Only 1 Special Pokemon allowed per team (except Latios + Latias Eon Duo)',
          dataAttr: `data-toggle-pin="${escapeHtml(m.id)}"`,
          badgeText: isPinned ? 'PINNED' : (isSpecialBlocked ? 'SP LIMIT' : '')
        });
      }).join('') || '<div class="upf-empty-msg">No Pok&eacute;mon match your filter.</div>';
    };
    attachUnifiedRosterFilterListeners(pinModal, 'opt-pin', optPinFilterState, (reason) => {
      if (reason === 'search') refreshPinGrid();
      else renderTeamOptimizer();
    });
    const pinGrid = document.getElementById('opt-pin-grid');
    if (pinGrid) {
      pinGrid.addEventListener('click', (e) => {
        const card = e.target.closest('[data-toggle-pin]');
        if (!card || card.dataset.blocked === 'true') return;
        const id = card.dataset.togglePin;
        if (optState.pinnedMonIds.includes(id)) {
          optState.pinnedMonIds = optState.pinnedMonIds.filter(x => x !== id);
        } else if (optState.pinnedMonIds.length < 4) {
          const candidate = currentRoster.find(x => x.id === id);
          const sf = candidate ? getSpecialFlag(candidate.Pokemon, getPokemonStats(candidate.Pokemon)) : 0;
          const pinnedFlags = optState.pinnedMonIds
            .map(pid => currentRoster.find(x => x.id === pid))
            .filter(Boolean)
            .map(x => getSpecialFlag(x.Pokemon, getPokemonStats(x.Pokemon)))
            .filter(f => f > 0);
          if (sf > 0 && !isLegalSpecialTeam([...pinnedFlags, sf])) return;
          optState.pinnedMonIds.push(id);
        }
        renderTeamOptimizer();
      });
    }
    const closePin = document.getElementById('opt-close-pin-modal');
    if (closePin) closePin.addEventListener('click', () => { optState.showPinModal = false; renderTeamOptimizer(); });
    const donePin = document.getElementById('opt-done-pin-btn');
    if (donePin) donePin.addEventListener('click', () => { optState.showPinModal = false; renderTeamOptimizer(); });
  }

  // Exclude Modal interactions (Unified Roster Filter Bar + Picker Cards)
  const exModal = document.getElementById('opt-exclude-modal');
  if (exModal) {
    exModal.addEventListener('click', (e) => {
      if (e.target === exModal) { optState.showExcludeModal = false; renderTeamOptimizer(); }
    });
    const refreshExGrid = () => {
      const grid = document.getElementById('opt-exclude-grid');
      if (!grid) return;
      const filtered = filterRosterByUnifiedState(currentRoster, optExcludeFilterState);
      grid.innerHTML = filtered.map(m => {
        const isExcluded = optState.excludedMonIds.includes(m.id);
        return renderUnifiedPickerCard(m, {
          isSelected: isExcluded,
          selectedCls: 'selected-red',
          dataAttr: `data-toggle-exclude="${escapeHtml(m.id)}"`,
          badgeText: isExcluded ? 'EXCLUDED' : ''
        });
      }).join('') || '<div class="upf-empty-msg">No Pok&eacute;mon match your filter.</div>';
    };
    attachUnifiedRosterFilterListeners(exModal, 'opt-exclude', optExcludeFilterState, (reason) => {
      if (reason === 'search') refreshExGrid();
      else renderTeamOptimizer();
    });
    const exGrid = document.getElementById('opt-exclude-grid');
    if (exGrid) {
      exGrid.addEventListener('click', (e) => {
        const card = e.target.closest('[data-toggle-exclude]');
        if (!card) return;
        const id = card.dataset.toggleExclude;
        if (optState.excludedMonIds.includes(id)) {
          optState.excludedMonIds = optState.excludedMonIds.filter(x => x !== id);
        } else {
          optState.excludedMonIds.push(id);
        }
        renderTeamOptimizer();
      });
    }
    const closeEx = document.getElementById('opt-close-exclude-modal');
    if (closeEx) closeEx.addEventListener('click', () => { optState.showExcludeModal = false; renderTeamOptimizer(); });
    const doneEx = document.getElementById('opt-done-exclude-btn');
    if (doneEx) doneEx.addEventListener('click', () => { optState.showExcludeModal = false; renderTeamOptimizer(); });
  }

  // Energy Curve Toggles
  const enforceBedBtn = container.querySelector('#opt-enforce-bedtime-btn');
  if (enforceBedBtn) {
    enforceBedBtn.addEventListener('click', () => {
      optState.enforceBedtimeEnergy = !optState.enforceBedtimeEnergy;
      renderTeamOptimizer();
    });
  }
  const morningBankBtn = container.querySelector('#opt-morning-bank-btn');
  if (morningBankBtn) {
    morningBankBtn.addEventListener('click', () => {
      optState.morningTriggerBank = !optState.morningTriggerBank;
      renderTeamOptimizer();
    });
  }
  const forceMaxBtn = container.querySelector('#opt-force-max-btn');
  if (forceMaxBtn) {
    forceMaxBtn.addEventListener('click', () => {
      optState.forceMaxEnergy = !optState.forceMaxEnergy;
      renderTeamOptimizer();
    });
  }

  const paramsDetails = container.querySelector('#team-opt-params-details');
  if (paramsDetails) {
    paramsDetails.addEventListener('toggle', () => {
      optState.showCalcParams = paramsDetails.open;
    });
  }

  // Load Static Team into Team Analysis (creates a new saved Team Session with exact settings)
  container.querySelectorAll('.opt-load-team-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const idx = parseInt(btn.dataset.teamIndex, 10);
      const view = btn.dataset.teamView || 'top5';
      const arr = view === 'archetypes'
        ? optState.lastResults?.diverseArchetypes
        : optState.lastResults?.topTeams;
      const team = arr && arr[idx];
      if (!team) return;
      const rankLabel = view === 'archetypes'
        ? (team.archetypeLabel || `Archetype #${idx + 1}`)
        : `#${idx + 1}`;
      loadTeamIntoSandbox(team, {
        ...(team.settings || {}),
        rankLabel,
        benchmarkLevel: team.settings?.benchmarkLevel ?? getBenchmarkLevel(),
        isGoodCamp: team.settings?.isGoodCamp ?? getIsGoodCampActive(),
        isMaxSkillInvestment: team.settings?.isMaxSkillInvestment ?? !!isMaxSkillInvestment
      });
    });
  });

  // Load Individual Weekly Day into Team Analysis
  container.querySelectorAll('.opt-load-day-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const dIdx = parseInt(btn.dataset.weeklyDay, 10);
      const day = optState.lastWeeklyResult?.days?.[dIdx];
      if (!day || !day.members) return;
      const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const baseSt = day.settings || optState.lastWeeklyResult.settings || {};
      loadTeamIntoSandbox({ members: day.members }, {
        ...baseSt,
        rankLabel: `Weekly ${dayNames[dIdx] || ('Day ' + (dIdx + 1))}`,
        benchmarkLevel: baseSt.benchmarkLevel ?? getBenchmarkLevel(),
        isGoodCamp: baseSt.isGoodCamp ?? getIsGoodCampActive(),
        isMaxSkillInvestment: baseSt.isMaxSkillInvestment ?? !!isMaxSkillInvestment
      });
    });
  });

  // Export All 7 Days as Team Sessions
  const exportWeeklyBtn = container.querySelector('#opt-export-weekly-sessions-btn');
  if (exportWeeklyBtn) {
    exportWeeklyBtn.addEventListener('click', () => {
      if (!optState.lastWeeklyResult) return;
      const out = saveWeeklyScheduleAsTeamSessions(optState.lastWeeklyResult);
      optState.weeklyExportMessage = out.savedCount > 0
        ? `Saved ${out.savedCount} sessions (Weekly: Mon .. Weekly: Sun) in Team Analysis!`
        : 'Nothing to export.';
      renderTeamOptimizer();
    });
  }

  // RUN & STOP BUTTONS
  const runBtn = container.querySelector('#team-opt-run-btn');
  if (runBtn) {
    runBtn.addEventListener('click', () => {
      if (optState.optimizerMode === 'weekly') {
        startWeeklyOptimization(getCurrentRoster());
      } else if (optState.optimizerMode === 'intraday') {
        startIntraDayOptimization(getCurrentRoster());
      } else {
        startOptimization(getCurrentRoster());
      }
    });
  }

  const stopBtn = container.querySelector('#team-opt-stop-btn');
  if (stopBtn) {
    stopBtn.addEventListener('click', () => {
      if (optState.optimizerMode === 'weekly') {
        stopWeeklyOptimizer();
        optState.weeklyProgress = null;
        renderTeamOptimizer();
        return;
      }
      if (optState.optimizerMode === 'intraday') {
        stopIntraDayOptimizer();
        optState.intraDayProgress = null;
        renderTeamOptimizer();
        return;
      }
      const bestSoFar = optState.progressInfo && optState.progressInfo.bestTeamFoundSoFar
        ? optState.progressInfo.bestTeamFoundSoFar
        : null;
      const checkedCount = (optState.progressInfo && optState.progressInfo.checked) || 0;
      const runCtx = optState._activeRunCtx || null;
      stopTeamOptimizer();
      if (bestSoFar && runCtx) {
        const res = computeTeamBreakdown(bestSoFar, runCtx.simCtx);
        bestSoFar.breakdown = res.members || [];
        bestSoFar.simAudit = res.audit || null;
        bestSoFar.settings = runCtx.settings;
        optState.lastResults = {
          topTeams: [bestSoFar],
          diverseArchetypes: [],
          totalChecked: checkedCount,
          durationMs: Math.max(0, performance.now() - (runCtx.startTime || performance.now())),
          signature: getOptimizerSignature('static'),
          stoppedEarly: true
        };
      }
      optState.progressInfo = null;
      optState._activeRunCtx = null;
      renderTeamOptimizer();
    });
  }
}

function startOptimization(passedRoster) {
  const currentRoster = (passedRoster && passedRoster.length > 0) ? passedRoster : getCurrentRoster();
  if (!currentRoster || currentRoster.length === 0) {
    if (typeof window !== 'undefined' && typeof window.showAppToast === 'function') {
      window.showAppToast('No Pokémon found in your roster. Please add Pokémon to your Box first.', 'error');
    } else {
      alert('No Pokémon found in your roster. Please add Pokémon to your Box first.');
    }
    return;
  }
  const targetIsland = currentIsland || optState.selectedIsland || 'Greengrass Isle';
  const effectiveFavBerries = (typeof getActiveFavoriteBerries === 'function' && getActiveFavoriteBerries().length > 0)
    ? getActiveFavoriteBerries()
    : (ISLAND_DB[targetIsland]?.berries || ['Grepa', 'Leppa', 'Oran']);

  const expertCtx = resolveOptimizerExpertContext(targetIsland, effectiveFavBerries);
  const areaBonus = getOptimizerAreaBonus(targetIsland);

  const simCtx = {
    island: targetIsland,
    areaBonus,
    favBerries: expertCtx.favBerries,
    expertSettings: expertCtx.isExpertMode ? expertCtx.expertSettings : null,
    eventConfig: expertCtx.eventConfig || null
  };
  const settings = {
    island: targetIsland,
    areaBonus,
    favBerries: Array.isArray(expertCtx.favBerries) ? [...expertCtx.favBerries] : [],
    expertSettings: expertCtx.isExpertMode ? expertCtx.expertSettings : null,
    basePotSize: optState.basePotSize || 87,
    dishCategory: optState.selectedCategory || 'ALL',
    expertBonus: optState.expertBonus || 'none',
    enforceBedtimeEnergy: optState.enforceBedtimeEnergy,
    morningTriggerBank: optState.morningTriggerBank,
    forceMaxEnergy: optState.forceMaxEnergy,
    benchmarkLevel: getBenchmarkLevel(),
    isGoodCamp: getIsGoodCampActive(),
    isMaxSkillInvestment: !!isMaxSkillInvestment,
    eventConfig: expertCtx.eventConfig ? JSON.parse(JSON.stringify(expertCtx.eventConfig)) : null,
    plannedMeals: getActivePlannedMealNames()
  };
  optState._activeRunCtx = { simCtx, settings, startTime: performance.now() };

  optState.progressInfo = {
    checked: 0,
    totalEst: 1,
    percent: 0,
    speedTeamsPerSec: 0,
    etaSeconds: 0,
    bestTeamFoundSoFar: null
  };

  renderTeamOptimizer();

  const targetRecipeObj = optState.targetRecipeName
    ? { name: optState.targetRecipeName, minCooksPerDay: optState.targetMinCooks || 1 }
    : null;

  runExhaustiveTeamOptimizer({
    candidates: currentRoster,
    island: targetIsland,
    category: optState.selectedCategory,
    pinnedMonIds: optState.pinnedMonIds,
    excludedMonIds: optState.excludedMonIds,
    favoriteBerries: expertCtx.favBerries,
    areaBonus,
    expertBonus: optState.expertBonus || 'none',
    expertSettings: expertCtx.isExpertMode ? expertCtx.expertSettings : null,
    eventConfig: expertCtx.eventConfig || null,
    isGoodCamp: getIsGoodCampActive(),
    isMaxSkillInvestment: isMaxSkillInvestment,
    benchmarkLevel: getBenchmarkLevel(),
    speedPreset: optState.speedPreset || 'balanced',
    objective: optState.objective || 'total',
    targetRecipe: targetRecipeObj,
    enforceBedtimeEnergy: optState.enforceBedtimeEnergy,
    morningTriggerBank: optState.morningTriggerBank,
    forceMaxEnergy: optState.forceMaxEnergy,
    basePotSize: optState.basePotSize || 87,
    plannedRecipeNames: getActivePlannedMealNames()
  }, {
    onProgress: (prog) => {
      optState.progressInfo = prog;
      const fillEl = document.querySelector('.team-opt-progress-fill');
      if (fillEl) fillEl.style.width = `${prog.percent}%`;
      const textEl = document.querySelector('.team-opt-progress-text-row');
      if (textEl) {
        textEl.innerHTML = `
          <span>Evaluating Legal Teams: <strong>${prog.checked.toLocaleString()} / ${Math.round(prog.totalEst).toLocaleString()}</strong> (${prog.percent.toFixed(1)}%)</span>
          <span>Speed: <strong>${(prog.speedTeamsPerSec / 1000000).toFixed(1)}M teams/sec</strong> &bull; ETA: <strong>${prog.etaSeconds}s</strong></span>
        `;
      }
      const streamPreview = document.querySelector('.team-opt-streaming-preview');
      if (streamPreview && prog.bestTeamFoundSoFar) {
        streamPreview.innerHTML = `
          <div class="streaming-label">
            <span class="pulse-dot"></span>
            <strong>Current #1 Best Team Found So Far:</strong>
            <span style="color:#22c55e; font-weight:800; margin-left:6px;">${(prog.bestTeamFoundSoFar.totalStr || prog.bestTeamFoundSoFar.score).toLocaleString()} Total Str</span>
          </div>
          <div class="streaming-members-strip">
            ${prog.bestTeamFoundSoFar.members.map(m => `
              <div class="streaming-member-chip">
                <img src="${getSpriteFromMonData(m)}" class="streaming-sprite" alt="${m.Pokemon}"/>
                <span>${escapeHtml(m.Nickname || m.Pokemon)} (Lv. ${m.Level})</span>
              </div>
            `).join('')}
          </div>
        `;
      }
    },
    onDone: (result) => {
      const hydrateList = (arr) => {
        (arr || []).forEach(t => {
          const res = computeTeamBreakdown(t, simCtx);
          t.breakdown = res.members || [];
          t.simAudit = res.audit || null;
          t.settings = settings;
        });
      };
      hydrateList(result.topTeams);
      hydrateList(result.diverseArchetypes);
      result.signature = getOptimizerSignature('static');
      optState.lastResults = result;
      optState.progressInfo = null;
      optState._activeRunCtx = null;
      renderTeamOptimizer();
    },
    onError: (err) => {
      optState.progressInfo = null;
      optState._activeRunCtx = null;
      renderTeamOptimizer();
      if (typeof window !== 'undefined' && typeof window.showAppToast === 'function') {
        window.showAppToast(`Optimization error: ${err.message}`, 'error');
      } else {
        alert(`Optimization error: ${err.message}`);
      }
    }
  });
}

function startWeeklyOptimization(passedRoster) {
  const currentRoster = (passedRoster && passedRoster.length > 0) ? passedRoster : getCurrentRoster();
  if (!currentRoster || currentRoster.length === 0) {
    if (typeof window !== 'undefined' && typeof window.showAppToast === 'function') {
      window.showAppToast('No Pokémon found in your roster. Please add Pokémon to your Box first.', 'error');
    } else {
      alert('No Pokémon found in your roster. Please add Pokémon to your Box first.');
    }
    return;
  }

  const targetIsland = currentIsland || optState.selectedIsland || 'Greengrass Isle';
  const effectiveFavBerries = (typeof getActiveFavoriteBerries === 'function' && getActiveFavoriteBerries().length > 0)
    ? getActiveFavoriteBerries()
    : (ISLAND_DB[targetIsland]?.berries || ['Grepa', 'Leppa', 'Oran']);

  const expertCtx = resolveOptimizerExpertContext(targetIsland, effectiveFavBerries);
  const areaBonus = getOptimizerAreaBonus(targetIsland);

  optState.weeklyExportMessage = '';
  optState.weeklyProgress = {
    stage: 'Initializing 7-Day Weekly Planner...',
    percent: 4,
    evaluated: 0,
    bestWeeklyStr: 0
  };
  renderTeamOptimizer();

  const targetRecipeObj = optState.targetRecipeName
    ? { name: optState.targetRecipeName, minCooksPerDay: optState.targetMinCooks || 1 }
    : null;

  runWeeklySwapOptimizer({
    candidates: currentRoster,
    island: targetIsland,
    category: optState.selectedCategory || 'ALL',
    pinnedMonIds: optState.pinnedMonIds,
    perDayPins: optState.perDayPins,
    excludedMonIds: optState.excludedMonIds,
    favoriteBerries: expertCtx.favBerries,
    areaBonus,
    expertBonus: optState.expertBonus || 'none',
    expertSettings: expertCtx.isExpertMode ? expertCtx.expertSettings : null,
    eventConfig: expertCtx.eventConfig || null,
    isGoodCamp: getIsGoodCampActive(),
    isMaxSkillInvestment: isMaxSkillInvestment,
    benchmarkLevel: getBenchmarkLevel(),
    enforceBedtimeEnergy: optState.enforceBedtimeEnergy,
    morningTriggerBank: optState.morningTriggerBank,
    forceMaxEnergy: optState.forceMaxEnergy,
    basePotSize: optState.basePotSize || 87,
    bagCapacity: optState.bagCapacity || 700,
    initialBagObj: optState.autoSuggestPrep ? null : optState.initialBag,
    autoSuggestPrep: !!optState.autoSuggestPrep,
    swapBudgetMode: optState.swapBudgetMode || 'max_2',
    objective: optState.objective || 'total',
    targetRecipe: targetRecipeObj,
    speedPreset: optState.speedPreset || 'balanced'
  }, {
    onProgress: (prog) => {
      optState.weeklyProgress = prog;
      const fillEl = document.getElementById('weekly-opt-progress-fill');
      if (fillEl) fillEl.style.width = `${prog.percent || 0}%`;
      const textEl = document.getElementById('weekly-opt-progress-text');
      if (textEl) {
        textEl.innerHTML = `
          <span>${escapeHtml(prog.stage || 'Optimizing 7-Day Rotation...')} (<strong>${(prog.evaluated || 0).toLocaleString()}</strong> schedules)</span>
          <span>${prog.bestWeeklyStr ? `Best 7-Day: <strong>${Math.round(prog.bestWeeklyStr).toLocaleString()} Str</strong>` : `${prog.percent || 0}%`}</span>
        `;
      }
    },
    onDone: (result) => {
      if (result) result.signature = getOptimizerSignature('weekly');
      optState.lastWeeklyResult = result;
      optState.weeklyProgress = null;
      renderTeamOptimizer();
    },
    onError: (err) => {
      optState.weeklyProgress = null;
      renderTeamOptimizer();
      if (typeof window !== 'undefined' && typeof window.showAppToast === 'function') {
        window.showAppToast(`Weekly Optimization error: ${err.message}`, 'error');
      } else {
        alert(`Weekly Optimization error: ${err.message}`);
      }
    }
  });
}

function renderIntraDayResults(result) {
  if (!result || !result.bestPlan) {
    return `
      <div class="team-opt-empty-state">
        <p style="margin:0; font-size:0.9rem; color:#475569; font-weight:600;">
          Configure your switch schedule above (1, 2, or 3 switches/day) and click <strong>Run Intra-Day Multi-Switch Optimizer</strong>.
        </p>
        <p style="margin:6px 0 0 0; font-size:0.8rem; color:#64748b;">
          Automatically discovers Tasty Chance crit-stacking windows, Cooking Power-Up pot bursts, Farm-Then-Berry swaps, Healer Top-Up &amp; Bench, Overnight Berry rotations, and Special phase splits.
        </p>
      </div>
    `;
  }

  const plan = result.bestPlan;
  const baseline = result.staticBaseline;
  const gainSign = plan.gainVsStatic >= 0 ? '+' : '';
  const gainColor = plan.gainVsStatic > 0 ? '#16a34a' : '#64748b';
  const modeLabel = result.dayMode === 'sunday_peak' ? 'Sunday Peak (2x Pot / 3x Crit)' : 'Repeatable Daily';

  return `
    <div class="intraday-summary-card">
      <div class="intraday-summary-top">
        <div>
          <div class="intraday-summary-kicker">${escapeHtml(result.preset?.label || 'Intra-Day Rotation')} &bull; ${modeLabel} &bull; ${(result.elapsedMs / 1000).toFixed(2)}s</div>
          <div class="intraday-summary-score">
            <strong>${plan.totalStr.toLocaleString()}</strong> <span>Total Daily Str</span>
            <span class="intraday-gain-pill" style="color:${gainColor};">
              ${gainSign}${plan.gainVsStatic.toLocaleString()} (${gainSign}${plan.gainPct}%) vs Static
            </span>
          </div>
        </div>
        <div class="intraday-summary-metrics">
          <span><strong>Berry:</strong> ${plan.berryStr.toLocaleString()}</span>
          <span><strong>Meals:</strong> ${plan.mealStr.toLocaleString()}</span>
          <span><strong>Skills:</strong> ${plan.skillStr.toLocaleString()}</span>
          <span><strong>Switches:</strong> ${plan.totalSwitches} (${plan.totalMonSwaps} mons)</span>
        </div>
      </div>

      <div class="intraday-tags-row">
        ${(plan.strategyTags || []).map(tag => `<span class="intraday-strategy-tag">${escapeHtml(tag)}</span>`).join('')}
        ${!result.switchingWorthwhile ? `<span class="intraday-strategy-tag muted">Static 5-Mon Team is already optimal (&lt;0.25% gain from switching)</span>` : ''}
        ${baseline ? `<span class="intraday-baseline-note">Best Static Baseline: <strong>${baseline.totalStr.toLocaleString()} Str/d</strong></span>` : ''}
      </div>
    </div>

    <div class="intraday-blocks-timeline">
      ${(plan.blocks || []).map((blk, bIdx) => `
        <div class="intraday-block-card ${blk.isSleep ? 'sleep-block' : ''}">
          <div class="intraday-block-header">
            <div class="intraday-block-title">
              <span class="intraday-block-step">Block ${bIdx + 1}</span>
              <strong>${escapeHtml(blk.label)}</strong>
            </div>
            <div class="intraday-block-stats">
              <span class="intraday-block-str">${blk.totalStr.toLocaleString()} Str</span>
              <button type="button" class="secondary-btn intraday-load-block-btn" data-block-idx="${bIdx}" style="padding:3px 9px; font-size:0.72rem; font-weight:700;">
                Load in Team Analysis
              </button>
            </div>
          </div>

          ${blk.swappedOutNames && blk.swappedOutNames.length > 0 ? `
            <div class="intraday-swap-banner">
              <span class="swap-out-tag">OUT: ${blk.swappedOutNames.map(escapeHtml).join(', ')}</span>
              <span class="swap-in-tag">IN: ${blk.members.filter(m => m.isSwappedIn).map(m => escapeHtml(m.nickname)).join(', ')}</span>
            </div>
          ` : ''}

          <div class="intraday-members-grid">
            ${blk.members.map(m => `
              <div class="intraday-mon-chip ${m.isSwappedIn ? 'swapped-in' : ''}">
                <img src="${getSpriteFromMonData(m.monRef)}" class="intraday-mon-sprite" alt="${escapeHtml(m.species)}"/>
                <div class="intraday-mon-meta">
                  <div class="intraday-mon-name">${escapeHtml(m.nickname)}${m.isSwappedIn ? '<span class="in-badge">IN</span>' : ''}</div>
                  <div class="intraday-mon-sub">Lv.${m.level} &bull; ${m.startEnergy}%&rarr;${m.endEnergy}% E</div>
                </div>
              </div>
            `).join('')}
          </div>

          ${blk.meals && blk.meals.length > 0 ? `
            <div class="intraday-meals-strip">
              ${blk.meals.map(ml => `
                <div class="intraday-meal-pill">
                  <strong>${escapeHtml(ml.mealLabel)}:</strong> ${escapeHtml(ml.recipeName)}
                  <span class="intraday-meal-meta">Pot ${ml.potUsed}/${ml.potCap}${ml.potBonusAdded > 0 ? ` (+${ml.potBonusAdded})` : ''} &bull; Crit ${ml.critChancePct}% &bull; ${ml.expectedStr.toLocaleString()} Str</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

function startIntraDayOptimization(passedRoster) {
  const currentRoster = (passedRoster && passedRoster.length > 0) ? passedRoster : getCurrentRoster();
  if (!currentRoster || currentRoster.length < 5) {
    if (typeof window !== 'undefined' && typeof window.showAppToast === 'function') {
      window.showAppToast('Need at least 5 Pokémon in your Box to run the Intra-Day Switch Optimizer.', 'error');
    }
    return;
  }
  const targetIsland = currentIsland || optState.selectedIsland || 'Greengrass Isle';
  const effectiveFavBerries = (typeof getActiveFavoriteBerries === 'function' && getActiveFavoriteBerries().length > 0)
    ? getActiveFavoriteBerries()
    : (ISLAND_DB[targetIsland]?.berries || ['Grepa', 'Leppa', 'Oran']);

  const expertCtx = resolveOptimizerExpertContext(targetIsland, effectiveFavBerries);
  const areaBonus = getOptimizerAreaBonus(targetIsland);

  optState.intraDayProgress = { pct: 5, message: 'Initializing Intra-Day Multi-Switch search...' };
  renderTeamOptimizer();

  runIntraDaySwitchOptimizer({
    roster: currentRoster,
    island: targetIsland,
    favoriteBerries: expertCtx.favBerries,
    areaBonus,
    category: optState.selectedCategory || 'ALL',
    basePotSize: optState.basePotSize || 87,
    isMaxSkillInvestment,
    isGoodCamp: getIsGoodCampActive(),
    expertBonus: optState.expertBonus || 'none',
    expertSettings: expertCtx.isExpertMode ? expertCtx.expertSettings : null,
    eventConfig: expertCtx.eventConfig || null,
    benchmarkLevel: getBenchmarkLevel(),
    pinnedMonIds: optState.pinnedMonIds || [],
    excludedMonIds: optState.excludedMonIds || [],
    objective: optState.objective || 'total',
    targetRecipeName: optState.targetRecipeName || '',
    presetId: optState.intraDayPreset || '2_switches',
    dayMode: optState.intraDayMode || 'repeatable',
    maxSwapsPerBoundary: optState.intraDayMaxSwaps || 5,
    bagCapacity: optState.bagCapacity || 700,
    initialBag: optState.initialBag || null,
    forceMaxEnergy: optState.forceMaxEnergy,
    morningTriggerBank: optState.morningTriggerBank,
    enforceBedtimeEnergy: optState.enforceBedtimeEnergy,
    speedPreset: optState.speedPreset || 'balanced'
  }, {
    onProgress: (prog) => {
      optState.intraDayProgress = prog;
      const fill = document.querySelector('#team-optimizer-container .team-opt-progress-fill');
      if (fill) fill.style.width = `${prog.pct || 0}%`;
    },
    onComplete: (result) => {
      optState.lastIntraDayResult = result;
      optState.intraDayProgress = null;
      renderTeamOptimizer();
    },
    onError: (err) => {
      optState.intraDayProgress = null;
      renderTeamOptimizer();
      if (typeof window !== 'undefined' && typeof window.showAppToast === 'function') {
        window.showAppToast(`Intra-Day Optimizer error: ${err.message}`, 'error');
      }
    }
  });
}
