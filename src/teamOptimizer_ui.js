// ============================================================================
// src/teamOptimizer_ui.js
// UI Controller for Multi-Threaded Web Worker Team Optimizer in Team Analysis
// ============================================================================

import {
  runExhaustiveTeamOptimizer,
  stopTeamOptimizer,
  getIsOptimizerRunning,
  getSpecialFlag,
  isLegalSpecialTeam
} from './teamOptimizer.js?v=102';
import {
  getCurrentRoster,
  getVal,
  getSpriteFromMonData,
  slugify
} from './excelParser.js?v=102';
import {
  ISLAND_DB,
  currentIsland,
  islandAreaBonuses,
  getActiveFavoriteBerries,
  isMaxSkillInvestment,
  getIsGoodCampActive,
  getHBMode,
  getBenchmarkLevel,
  isCurrentBenchmark,
  expertWeeklyBonus,
  setExpertWeeklyBonus
} from './state.js?v=102';
import { getPokemonStats } from './pokemonData.js?v=102';
import { renderIcon } from './icons.js?v=102';
import { escapeHtml, recipeSlugify } from './ui.js?v=102';
import { loadTeamIntoSandbox } from './teamAnalysis_ui.js?v=102';
import { simulateTeam } from './teamAnalysis.js?v=102';
import {
  resolveEffectiveBerriesAndExpert,
  getEffectiveEventConfigForTab,
  computeCookingEventMetrics,
  getEventSummaryBadges
} from './eventPlanner.js?v=102';

// Local UI state for Optimizer
let optState = {
  selectedIsland: 'Greengrass Isle',
  greengrassBerries: ['Grepa', 'Leppa', 'Oran'],
  selectedCategory: 'ALL', // 'ALL' | 'Curry' | 'Salad' | 'Dessert'
  basePotSize: 87,
  expertBonus: 'none', // 'none' | 'berry' | 'ingredient' | 'skill'
  _syncedWeeklyBonus: undefined, // last global island-modal weekly bonus mirrored into the pills
  pinnedMonIds: [],
  excludedMonIds: [],
  searchMode: 'exhaustive', // 'exhaustive' | 'quick'
  enforceBedtimeEnergy: false,
  morningTriggerBank: false,
  forceMaxEnergy: false,
  showCalcParams: false,
  lastResults: null,
  streamingBest: null,
  progressInfo: null,
  showPinModal: false,
  showExcludeModal: false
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
  'Cyan Expert': 'assets/Islands/Cyan Beach Expert.jpeg'
};

// Available Islands definition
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
  renderTeamOptimizer();
}

export function renderTeamOptimizerTab() {
  if (currentIsland) {
    optState.selectedIsland = currentIsland;
  }
  // When the shared island modal changes the Expert weekly bonus on an Expert island,
  // mirror it into this tab's pills (the user can still override with the pills afterwards).
  if (ISLAND_DB[currentIsland]?.expertBonus && expertWeeklyBonus !== optState._syncedWeeklyBonus) {
    optState.expertBonus = expertWeeklyBonus || 'none';
    optState._syncedWeeklyBonus = expertWeeklyBonus;
  }
  if (typeof window.syncAllCompactControls === 'function') {
    window.syncAllCompactControls();
  }
  renderTeamOptimizer();
}

// ----------------------------------------------------------------------------
// Expert-bonus context (single source of truth shared by the Web Worker, the
// per-Pokemon breakdown simulation and the status label)
// ----------------------------------------------------------------------------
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
  if (bonus === 'berry') parts.push(`Berry <b>&times;2.4</b> on main fav ${main} &bull; subs &times;2.0`);
  else if (bonus === 'ingredient') parts.push('Ingredient <b>+1</b> (<b>+2</b> specialists) on favorite-berry Pok&eacute;mon');
  else if (bonus === 'skill') parts.push('Skill trigger <b>&times;1.25</b> on favorite-berry Pok&eacute;mon');
  else parts.push(`No weekly bonus &bull; main fav ${main} &times;2.0`);
  return `<span class="opt-expert-status-on" title="${speedTooltip}">&#10003; ${parts.join('')}</span>`;
}

function getOptimizerAreaBonus(island) {
  return (islandAreaBonuses && islandAreaBonuses[island]) || 0;
}

/** Signature of every input that changes the solver result (used to flag stale results) */
function getOptimizerSignature() {
  const island = currentIsland || optState.selectedIsland || 'Greengrass Isle';
  const defaultFavs = (typeof getActiveFavoriteBerries === 'function' && getActiveFavoriteBerries().length > 0)
    ? getActiveFavoriteBerries()
    : (ISLAND_DB[island]?.berries || []);
  const expertCtx = resolveOptimizerExpertContext(island, defaultFavs);
  return JSON.stringify([
    island, getOptimizerAreaBonus(island), optState.expertBonus, optState.selectedCategory,
    optState.basePotSize || 87,
    getIsGoodCampActive(), getBenchmarkLevel(), !!isMaxSkillInvestment,
    optState.enforceBedtimeEnergy, optState.morningTriggerBank, optState.forceMaxEnergy,
    [...optState.pinnedMonIds].sort(), [...optState.excludedMonIds].sort(),
    expertCtx.favBerries,
    expertCtx.eventConfig || null
  ]);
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

/**
 * Per-Pokemon daily output (Berry / Ingredient / Skill / Total) and itemized audit
 * simulated with exactly the same island / expert / camp / energy settings as the solver.
 */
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
      category: optState.selectedCategory || 'ALL'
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
      cookedRecipesCount: (sim.cookedRecipesList || []).length,
      cookedRecipesSummary: formatSimCookedSummary(sim.cookedRecipesList),
      totalTastyChance: sim.totalTastyChance || 0,
      critMultiplier: sim.cookingSummary?.weekdayCritMult || 2.0,
      dishStrengthMult: sim.cookingSummary?.dishStrengthMult || 1.0,
      hasEonDuo: !!sim.hasEonDuo,
      helperBoostActive: activeMembers.some(m => (m.skillName || '').includes('Helper Boost')),
      psystrikeActive: activeMembers.some(m => (m.skillName || '').includes('Psystrike')),
      isGoodCamp: getIsGoodCampActive(),
      expertBonus: ctx.expertSettings?.isExpertMode ? (ctx.expertSettings.bonus || 'none') : 'none',
      workerDiff: Math.abs((team.score || 0) - (sim.dailyEquivalentStrength || 0))
    };

    return { members, audit };
  } catch (err) {
    console.error('[TeamOptimizer] breakdown simulation failed:', err);
    return { members: [], audit: null };
  }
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
  const berryCountTxt = dp?.berry?.count ? `${dp.berry.count}/d | ` : '';
  const ingCountTxt = dp?.ingredient?.count ? `${dp.ingredient.count}/d | ` : '';
  const skillProcsTxt = dp?.skill?.procs ? `${dp.skill.procs}/d | ` : '';

  const sp = b.skillSynergyPanel || {
    skillName: dp?.skill?.skillName || 'Main Skill',
    skillLevel: dp?.skill?.skillLevel || 6,
    procsCount: dp?.skill?.procs || '0.00',
    baseSkillChipsHtml: `<span class="rx-val-chip str">${renderIcon('zap', { size: 11, className: 'icon-amber inline mr-0.5' })}+${fmt(b.skill)} Str</span>`,
    berryBurstStripHtml: '',
    incomingChipsHtml: ''
  };

  const shareVal = Number(b.teamSharePct || 0);
  const shareFormatted = shareVal.toFixed(1);

  return `
    <div class="opt-total-out-row">
      <span class="opt-total-out-label">TOTAL OUTPUT</span>
      <strong class="opt-total-out-val">+${fmt(b.total)} Str/d</strong>
    </div>
    <div class="opt-member-breakdown" title="Direct personal daily output">
      <div class="opt-mb-row berry"><span class="opt-mb-label">${berryImg}Berry</span><b>${berryCountTxt}${fmt(b.berry)} Str</b></div>
      <div class="opt-mb-row ing"><span class="opt-mb-label">${ingIcons}Ing</span><b>${ingCountTxt}${fmt(b.ing)} Str</b></div>
      <div class="opt-mb-row skill"><span class="opt-mb-label"><img src="assets/skills/charge_strength.png" style="width:14px;height:14px;object-fit:contain;" class="opt-mb-icon" alt="Skill" onerror="this.src='assets/main_skill_seed.png'"/>Skill</span><b>${skillProcsTxt}${fmt(b.skill)} Str</b></div>
    </div>
    <div class="team-metric-block rx-direct-skill-block" style="margin-top:4px;">
      <div class="rx-skill-box-header">
        <strong class="rx-skill-name">${sp.skillName}</strong>
        <span class="rx-skill-meta">${sp.procsCount} procs (Lv. ${sp.skillLevel})</span>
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

  let expertSummary = 'Standard Mode (Favored Berries 2.0x)';
  if (expertCtx?.isExpertMode) {
    const mainB = expertCtx.expertSettings?.expertMainBerry || expertCtx.expertSettings?.mainBerry || '';
    const bonus = optState.expertBonus || 'none';
    const isCyan = targetIsland === 'Cyan Expert';
    const mainSpd = isCyan ? '+20%' : '+10%';
    const offSpd = isCyan ? '-35%' : '-15%';
    const bonusDesc = bonus === 'berry'
      ? `Main Berry 2.4x (${mainB})`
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
          <span class="opt-param-chip">${optState.enforceBedtimeEnergy ? 'Bedtime >=130%' : 'All Energy'}</span>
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
            <li><strong>Morning Baseline:</strong> 100% team wake cap (105% for individual ERB holder${cookingMetrics?.bonusMealEnergy ? '; +15 Meal Energy' : ''})</li>
            <li><strong>Bedtime Target:</strong> ${optState.enforceBedtimeEnergy ? 'Strictly &ge;130% min slot bedtime (Sleep-Swap)' : 'Unfiltered (All energy curves evaluated)'}</li>
            <li><strong>Morning Trigger Bank:</strong> ${optState.morningTriggerBank ? 'Enabled (+1–2 banked healer triggers at wake)' : 'Disabled'}</li>
            <li><strong>Speed Curve:</strong> ${optState.forceMaxEnergy ? 'Force Max 150% Override (2.22x)' : '80%+: 2.22x | 60-79%: 1.92x | 40-59%: 1.72x | 0-39.9%: 1.00x'}</li>
          </ul>
        </div>

        <div class="team-opt-param-card">
          <div class="param-card-hdr">${renderIcon('cookingPot', { size: 14 })} Cooking Mode &amp; Pot Caps</div>
          <ul class="param-card-list">
            <li><strong>Meal Category:</strong> ${optState.selectedCategory} (3-Meal Greedy Solver + Pot Fillers)</li>
            <li><strong>Recipe Scaling:</strong> Lv. 1–70 maxPower (or basePower &times; 3.58)</li>
            <li><strong>Pot Capacity:</strong> ${effectivePot}/meal (${dailyBasePot}/day${isCamp ? ' w/ Good Camp 1.5x' : ''}) + Pot Up procs</li>
            <li><strong>Dish &amp; Tasty Crit:</strong> ${dishMult.toFixed(2)}x Dish &bull; ${critMult.toFixed(2)}x Crit (+${((critMult - 1) * 100).toFixed(0)}% per Tasty Chance%)</li>
          </ul>
        </div>

        <div class="team-opt-param-card">
          <div class="param-card-hdr">${renderIcon('zap', { size: 14 })} Synergy &amp; Pool Guarantees</div>
          <ul class="param-card-list">
            <li><strong>Helping Bonus:</strong> +5% Team Spd/stack (25% HB / 35% Total Subskill cap)</li>
            <li><strong>Helper Boost &amp; Bursts:</strong> Unique matching-type species scaling + live teammate Berry/Ing yields</li>
            <li><strong>Eon Duo &amp; Psystrike:</strong> Canonical DB Draco Meteor/Heal Pulse resonance; Psystrike 7-day 24% ramp</li>
            <li><strong>Skill Seeds / Pool:</strong> ${isMaxSkill ? 'Max Natural Skill Lv.' : 'Actual Evos + Seeds'} &bull; Top 10 Fav/Ing/Self-Healers + Healers + Synergy + HB guaranteed</li>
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
    ? `+${Math.round(team.mealStr * ((a.totalTastyChance / 100) * Math.max(0, a.critMultiplier - 1))).toLocaleString()} Crit Str`
    : '';

  const chips = [
    `<span class="opt-audit-chip berry">Fav Berry: ${a.favoredMatchCount}/5 (+${a.areaBonus}% Area)</span>`,
    expertLabel ? `<span class="opt-audit-chip expert">${expertLabel}</span>` : '',
    `<span class="opt-audit-chip hb">HB: +${a.hbBoostPct}% Spd (${a.hbCount} stacks)</span>`,
    `<span class="opt-audit-chip energy">Energy: Avg ${a.avgSpeedMult.toFixed(2)}x Spd &bull; Wake ${a.erbCount > 0 ? `105% ERB / 100% Team` : '100%'} &bull; End ${a.bedtimeEndingEnergy}%</span>`,
    `<span class="opt-audit-chip cook">Pot: ${Math.round(a.potUsed)}/${Math.round(a.dailyMaxPotSlots)} (${a.cookedRecipesCount}/3 Meals)</span>`,
    a.totalTastyChance > 0 ? `<span class="opt-audit-chip tasty">Tasty: +${a.totalTastyChance.toFixed(1)}% @ ${a.critMultiplier.toFixed(1)}x${critAddStr ? ` (${critAddStr})` : ''}</span>` : '',
    a.isGoodCamp ? `<span class="opt-audit-chip camp"><img src="assets/good_camp_ticket.png" alt="" class="w-3.5 h-3.5 inline object-contain" onerror="this.style.display='none'"/> Good Camp Active</span>` : '',
    a.hasEonDuo ? `<span class="opt-audit-chip synergy">Eon Duo DB Resonance</span>` : '',
    a.helperBoostActive ? `<span class="opt-audit-chip synergy">Helper Boost Type-Matched</span>` : '',
    a.psystrikeActive ? `<span class="opt-audit-chip synergy">Psystrike Mago Zone</span>` : ''
  ].filter(Boolean);

  return `
    <div class="opt-card-audit-strip" aria-label="Applied Modifiers Verification">
      <span class="opt-audit-prefix">${renderIcon('check', { size: 12 })} Applied:</span>
      ${chips.join('')}
    </div>
  `;
}

export function renderTeamOptimizer() {
  const container = document.getElementById('team-optimizer-container');
  if (!container) return;

  const currentRoster = getCurrentRoster();
  const isCamp = getIsGoodCampActive();
  const isRunning = getIsOptimizerRunning() || !!optState.progressInfo;

  const targetIsland = currentIsland || optState.selectedIsland || 'Greengrass Isle';
  optState.selectedIsland = targetIsland;
  const targetBonus = (islandAreaBonuses && islandAreaBonuses[targetIsland]) || 0;
  const artUrl = OPT_ISLAND_ART_MAP[targetIsland] || `assets/Islands/${targetIsland.replace(/ /g, '_')}.png`;
  const effectiveFavBerries = (typeof getActiveFavoriteBerries === 'function' && getActiveFavoriteBerries().length > 0)
    ? getActiveFavoriteBerries()
    : (ISLAND_DB[targetIsland]?.berries || ['Grepa', 'Leppa', 'Oran']);

  const expertCtx = resolveOptimizerExpertContext(targetIsland, effectiveFavBerries);

  container.innerHTML = `
    <div class="team-opt-card">
      <!-- HEADER -->
      <div class="team-opt-header" style="margin-bottom: 12px;">
        <div class="team-opt-title-wrap">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="team-opt-badge-exact">MULTI-THREADED WEB WORKER ENGINE</span>
            <span class="team-opt-badge-legal">1-PER-TEAM SPECIAL RULE ENFORCED</span>
            <span class="team-opt-badge-eon">EON DUO EXCEPTION ACTIVE</span>
          </div>
          <h3 class="team-opt-title">100% Exact Exhaustive Team Optimizer</h3>
          <p class="team-opt-desc">
            Evaluates cross-team Healer Energy curves, 0–5 Helping Bonus stacks, Helper Boost, Berry Burst, Draco Meteor, and 3x/day Recipe Power in parallel Web Workers without freezing the UI.
          </p>
        </div>
      </div>

      <!-- UPGRADED NATIVE SOLVER CONTROL BAR (IN-PLACE 2-ROW DESIGN) -->
      <div class="controls-bar dashboard-controls-bar team-opt-ctrl-bar" style="margin-bottom: 14px;">
        <!-- ROW 1: Benchmark + Max Skill Seeds + Good Camp + Bedtime Energy + Morning Trigger Bank + Force Max Energy -->
        <div class="dashboard-ctrl-row-1">
          <div class="ctrl-subgroup benchmark-subgroup">
            <span class="ctrl-row-label">Level Benchmark:</span>
            <div id="opt-benchmark-bar" class="toggle-group mini-toggles benchmark-toggles">
              ${(() => {
                const curB = getBenchmarkLevel();
                return ['C', '25', '30', '50', '60', '70', '80'].map(lvl =>
                  `<button type="button" class="toggle-btn benchmark-btn ${curB === lvl ? 'active' : ''}" data-level="${lvl}" data-val="${lvl}">${lvl}</button>`
                ).join('');
              })()}
            </div>
          </div>

          <div class="ctrl-subgroup toggles-subgroup">
            <button type="button" class="pill-switch pill-max-skills has-large-icon ${isMaxSkillInvestment ? 'active' : ''}" id="opt-pill-max-skills" title="Project main skill at natural maximum skill level across all helpers">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label">
                <img src="assets/main_skill_seed.png" style="width:30px;height:30px;object-fit:contain;" class="pill-label-icon" alt="Max Skill Seeds" onerror="this.style.display='none'"/>
                Max Skill Seeds
              </span>
            </button>

            <button type="button" class="pill-switch pill-good-camp has-large-icon ${isCamp ? 'active' : ''}" id="opt-pill-good-camp" title="Good Camp Ticket: +20% Helping Speed, +20% Carry Limit, 1.5x Pot Size">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label">
                <img src="assets/good_camp_ticket.png" style="width:30px;height:30px;object-fit:contain;" class="pill-label-icon" alt="Good Camp" onerror="this.src='assets/items/apple.png'"/>
                Good Camp
              </span>
            </button>

            <button type="button" class="pill-switch pill-sleep-swap ${optState.enforceBedtimeEnergy ? 'active' : ''}" id="opt-enforce-bedtime-btn" title="Enforces that the team sustains 100%+ energy all day and finishes at >=130% bedtime energy for sleep swapping">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label">130–150% Bedtime Energy</span>
            </button>

            <button type="button" class="pill-switch ${optState.morningTriggerBank ? 'active' : ''}" id="opt-morning-bank-btn" title="Accounts for +1–2 banked Healer skill triggers upon waking">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label">Morning Trigger Bank</span>
            </button>

            <button type="button" class="pill-switch pill-switch-gold ${optState.forceMaxEnergy ? 'active' : ''}" id="opt-force-max-btn" title="Locks team at permanent 150% energy (2.22x speed) ignoring decay">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label">Force Max Energy</span>
            </button>
          </div>
        </div>

        <!-- ROW 2: Target Island + Dish Category + Constraints (Pin / Exclude) + Compute Action -->
        <div class="dashboard-ctrl-row-2">
          <div class="ctrl-subgroup island-subgroup">
            <span class="ctrl-row-label">Target Island:</span>
            <div id="opt-island-trigger-card" class="trigger-card compact-island-card island-trigger-card" onclick="window.openIslandModal('team-optimizer-tab')">
              <img class="compact-island-art active-island-art" src="${artUrl}" alt="${targetIsland}" onerror="this.onerror=null; this.src='assets/Islands/Greengrass_Isle.png'" />
              <div class="island-info">
                <span class="active-island-name">${targetIsland} (+${targetBonus}%)</span>
                <div class="island-berry-slots">
                  ${(expertCtx.favBerries || effectiveFavBerries).map(b => `<span class="island-berry-pill" title="${b} Berry"><img src="assets/berries/${slugify(b)}.png" alt="${b}"><span>${b}</span></span>`).join('')}
                </div>
              </div>
            </div>
          </div>

          <div class="ctrl-subgroup expert-bonus-subgroup" style="gap:6px;">
            <span class="ctrl-row-label">EXPERT BONUS:</span>
            <div class="toggle-group mini-toggles expert-bonus-pills" id="opt-expert-bonus-pills">
              <button type="button" class="toggle-btn expert-bonus-pill ${optState.expertBonus === 'none' ? 'active' : ''}" data-expert="none" aria-pressed="${optState.expertBonus === 'none'}">None</button>
              <button type="button" class="toggle-btn expert-bonus-pill ${optState.expertBonus === 'berry' ? 'active' : ''}" data-expert="berry" aria-pressed="${optState.expertBonus === 'berry'}"><img src="assets/berries/oran.png" class="opt-pill-icon" alt="" onerror="this.style.display='none'"/> Berry (2.4x)</button>
              <button type="button" class="toggle-btn expert-bonus-pill ${optState.expertBonus === 'ingredient' ? 'active' : ''}" data-expert="ingredient" aria-pressed="${optState.expertBonus === 'ingredient'}"><img src="assets/ingredients/fancyapple.png" class="opt-pill-icon" alt="" onerror="this.style.display='none'"/> Ingredient (+1/+2)</button>
              <button type="button" class="toggle-btn expert-bonus-pill ${optState.expertBonus === 'skill' ? 'active' : ''}" data-expert="skill" aria-pressed="${optState.expertBonus === 'skill'}"><img src="assets/main_skill_seed.png" style="width:18px;height:18px;object-fit:contain;" class="opt-pill-icon" alt="" onerror="this.style.display='none'"/> Skill (1.25x)</button>
            </div>
            <span class="opt-expert-status" id="opt-expert-status">${renderExpertStatusText(expertCtx)}</span>
          </div>

          <div class="ctrl-subgroup" style="gap:6px;">
            <span class="ctrl-row-label">Dish Category:</span>
            <div class="toggle-group mini-toggles" id="opt-dish-pills">
              <button type="button" class="toggle-btn ${optState.selectedCategory === 'ALL' ? 'active' : ''}" data-cat="ALL">All Dishes</button>
              <button type="button" class="toggle-btn ${optState.selectedCategory === 'Curry' ? 'active' : ''}" data-cat="Curry"><img src="assets/dishes/cutsukiyakicurry.png" class="opt-pill-icon" alt="" onerror="this.outerHTML=window.renderIcon('soup',{size:16})"/> Curries</button>
              <button type="button" class="toggle-btn ${optState.selectedCategory === 'Salad' ? 'active' : ''}" data-cat="Salad"><img src="assets/dishes/beanhamsalad.png" class="opt-pill-icon" alt="" onerror="this.outerHTML=window.renderIcon('leaf',{size:16})"/> Salads</button>
              <button type="button" class="toggle-btn ${optState.selectedCategory === 'Dessert' ? 'active' : ''}" data-cat="Dessert"><img src="assets/dishes/bigmalasada.png" class="opt-pill-icon" alt="" onerror="this.outerHTML=window.renderIcon('cake',{size:16})"/> Desserts</button>
            </div>
            <label for="opt-base-pot-input" class="ctrl-row-label" style="margin-left:4px;">Pot:</label>
            <input type="number" id="opt-base-pot-input" min="21" max="87" step="3" value="${optState.basePotSize || 87}"
              style="width:48px; padding:2px 5px; font-size:0.74rem; height:28px; border:1px solid #cbd5e1; border-radius:6px; font-weight:700; text-align:center;"
              title="Base Pot Capacity (21 to 87)" />
          </div>

          <div class="ctrl-subgroup" style="gap:6px;">
            <button type="button" class="opt-pill ${optState.pinnedMonIds.length > 0 ? 'active-gold' : ''}" id="opt-open-pin-btn" style="padding:4px 9px; font-size:0.75rem;">
              Pin Pokémon (${optState.pinnedMonIds.length}/4)
            </button>
            <button type="button" class="opt-pill ${optState.excludedMonIds.length > 0 ? 'active-red' : ''}" id="opt-open-exclude-btn" style="padding:4px 9px; font-size:0.75rem;">
              Exclude Pokémon (${optState.excludedMonIds.length})
            </button>
            ${(optState.pinnedMonIds.length > 0 || optState.excludedMonIds.length > 0) ? `
              <button type="button" class="opt-pill opt-reset-pill" id="opt-clear-constraints-btn" style="padding:4px 8px; font-size:0.72rem;">
                Clear
              </button>
            ` : ''}
          </div>
        </div>

        <!-- COLLAPSIBLE ACTIVE CALCULATION PARAMETERS AUDIT PANEL -->
        ${renderActiveCalculationParamsPanel({
          targetIsland,
          targetBonus,
          expertCtx,
          isCamp,
          benchmarkLevel: getBenchmarkLevel(),
          isMaxSkill: isMaxSkillInvestment
        })}

        <!-- RUN EXHAUSTIVE COMPUTE ACTION BAR -->
        <div class="team-opt-compute-footer">
          ${isRunning ? `
            <button type="button" id="team-opt-stop-btn" class="team-opt-btn stop-btn" style="padding:8px 16px; font-size:0.84rem; font-weight:800;">
              Stop &amp; Keep Best
            </button>
          ` : `
            <button type="button" id="team-opt-run-btn" class="team-opt-btn run-btn" style="padding:8px 18px; font-size:0.86rem; font-weight:800;">
              Run Full Exhaustive Compute
            </button>
          `}
        </div>
      </div>

      <!-- ACTIVE CONSTRAINTS DISPLAY STRIP (IF ANY PINNED OR EXCLUDED) -->
      ${(optState.pinnedMonIds.length > 0 || optState.excludedMonIds.length > 0) ? `
        <div class="team-opt-active-constraints" style="margin-bottom:12px;">
          ${optState.pinnedMonIds.map(id => {
            const m = currentRoster.find(x => x.id === id);
            if (!m) return '';
            const nick = m.Nickname || m.Pokemon;
            return `
              <span class="opt-constraint-chip pin">
                Pinned: ${nick} (Lv. ${m.Level})
                <span class="opt-remove-chip" data-unpin="${id}">&times;</span>
              </span>
            `;
          }).join('')}
          ${optState.excludedMonIds.map(id => {
            const m = currentRoster.find(x => x.id === id);
            if (!m) return '';
            const nick = m.Nickname || m.Pokemon;
            return `
              <span class="opt-constraint-chip exclude">
                Excluded: ${nick}
                <span class="opt-remove-chip" data-unexclude="${id}">&times;</span>
              </span>
            `;
          }).join('')}
        </div>
      ` : ''}

      <!-- LIVE PROGRESS & STREAMING STATUS (SHOWN WHEN RUNNING) -->
      ${isRunning && optState.progressInfo ? `
        <div class="team-opt-progress-panel">
          <div class="team-opt-progress-bar-wrap">
            <div class="team-opt-progress-fill" style="width: ${optState.progressInfo.percent}%;"></div>
          </div>
          <div class="team-opt-progress-text-row">
            <span>Evaluating Legal Teams: <strong>${optState.progressInfo.checked.toLocaleString()} / ${Math.round(optState.progressInfo.totalEst).toLocaleString()}</strong> (${optState.progressInfo.percent.toFixed(1)}%)</span>
            <span>Speed: <strong>${(optState.progressInfo.speedTeamsPerSec / 1000000).toFixed(1)}M teams/sec</strong> &bull; ETA: <strong>${optState.progressInfo.etaSeconds}s</strong></span>
          </div>

          <!-- STREAMING BEST TEAM PREVIEW -->
          ${optState.progressInfo.bestTeamFoundSoFar ? `
            <div class="team-opt-streaming-preview">
              <div class="streaming-label">
                <span class="pulse-dot"></span>
                <strong>Current #1 Best Team Found So Far:</strong>
                <span style="color:#22c55e; font-weight:800; margin-left:6px;">${optState.progressInfo.bestTeamFoundSoFar.score.toLocaleString()} Total Str</span>
              </div>
              <div class="streaming-members-strip">
                ${optState.progressInfo.bestTeamFoundSoFar.members.map(m => `
                  <div class="streaming-member-chip">
                    <img src="${getSpriteFromMonData(m)}" class="streaming-sprite" alt="${m.Pokemon}"/>
                    <span>${m.Nickname || m.Pokemon} (Lv. ${m.Level})</span>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- TOP 5 MATHEMATICALLY PROVEN LEGAL TEAMS OUTPUT -->
      <div class="team-opt-results-section" id="team-opt-results-list">
        ${renderOptimizerResults(optState.lastResults)}
      </div>
    </div>

    <!-- PIN PICKER MODAL -->
    ${optState.showPinModal ? renderPinModal(currentRoster) : ''}

    <!-- EXCLUDE PICKER MODAL -->
    ${optState.showExcludeModal ? renderExcludeModal(currentRoster) : ''}
  `;

  attachOptimizerListeners(container, currentRoster);
}

function renderOptimizerResults(results) {
  if (!results || !Array.isArray(results.topTeams) || results.topTeams.length === 0) {
    return `
      <div class="team-opt-empty-banner">
        <p>Click <strong>Run Full Exhaustive Compute</strong> above to find the highest-scoring legal 5-Pokémon team for your island &amp; dish category.</p>
      </div>
    `;
  }

  const rankBadges = [
    { label: '#1 Optimal Legal Team', cls: 'rank-gold' },
    { label: '#2 Optimal Team', cls: 'rank-silver' },
    { label: '#3 Optimal Team', cls: 'rank-bronze' },
    { label: '#4 Team', cls: 'rank-standard' },
    { label: '#5 Team', cls: 'rank-standard' }
  ];

  const isStale = results.signature && results.signature !== getOptimizerSignature();

  return `
    ${isStale ? `<div class="opt-stale-banner">Island / bonus / camp settings changed since this compute &mdash; click <b>Run Full Exhaustive Compute</b> to refresh these teams.</div>` : ''}
    <div class="team-opt-results-header">
      <h4>Top 5 Mathematically Proven Legal Teams</h4>
      <span class="team-opt-results-sub">Checked ${results.totalChecked ? results.totalChecked.toLocaleString() : '0'} combinations${results.poolStats ? ` across ${results.poolStats.selectedCount}/${results.poolStats.totalEligible} guaranteed candidates` : ''} in ${((results.durationMs || 0) / 1000).toFixed(2)}s</span>
    </div>

    <div class="team-opt-cards-grid">
      ${results.topTeams.map((team, rankIdx) => {
        const rank = rankBadges[rankIdx] || { label: `#${rankIdx + 1} Team`, cls: 'rank-standard' };
        const recipeLabel = team.optimalRecipeSummary || team.optimalRecipeName || 'Optimal Recipe';
        return `
          <div class="opt-team-card">
            <!-- TOP CARD HEADER -->
            <div class="opt-card-header">
              <div class="opt-rank-block">
                <span class="opt-rank-badge ${rank.cls}">${rank.label}</span>
                ${renderLegalityBadge(team)}
              </div>
              <div class="opt-total-score-block">
                <span class="opt-score-label">Total Daily Output</span>
                <span class="opt-score-val">${team.score.toLocaleString()} Str</span>
              </div>
            </div>

            <!-- SUB-BREAKDOWN PILLS -->
            <div class="opt-subbreakdown-row">
              <span class="opt-breakdown-chip berry">
                <img src="assets/berries/oran.png" style="width:14px;height:14px;vertical-align:middle;margin-right:3px;" alt="" onerror="this.style.display='none'"/><strong>${team.berryStr.toLocaleString()}</strong> Berry Str
              </span>
              <span class="opt-breakdown-chip meal">
                <img src="assets/dishes/${recipeSlugify(team.optimalRecipeName || '')}.png" style="width:16px;height:16px;vertical-align:middle;margin-right:3px;" alt="" onerror="this.style.display='none'"/><strong>${team.mealStr.toLocaleString()}</strong> Daily Meal Str <span style="opacity:0.85;">(${escapeHtml(recipeLabel)})</span>
              </span>
              <span class="opt-breakdown-chip skill">
                <img src="assets/main_skill_seed.png" style="width:14px;height:14px;vertical-align:middle;margin-right:3px;" alt="" onerror="this.style.display='none'"/><strong>${team.skillStr.toLocaleString()}</strong> Skill &amp; Synergy
              </span>
              <span class="team-energy-badge-pill ${team.isReadyForSleepSwap ? 'ready' : (team.bedtimeEnergy >= 100 ? 'good' : 'warning')}">
                +${Math.round(team.dailyHeal || 0)} Energy &bull; Bedtime: ${Math.round(team.bedtimeEnergy || 0)}%
              </span>
            </div>

            <!-- ITEMIZED APPLIED MODIFIERS AUDIT STRIP -->
            ${renderCardAuditStrip(team)}

            <!-- 5 MEMBERS STRIP -->
            <div class="opt-members-strip">
              ${team.members.map((mon, mIdx) => {
                const sprite = getSpriteFromMonData(mon);
                const nick = mon.Nickname || mon.Pokemon;
                const spec = mon.Pokemon;
                const actualLvl = parseInt(mon.Level) || 30;
                const activeBench = getBenchmarkLevel();
                const effLvl = !isCurrentBenchmark(activeBench)
                  ? (activeBench === 'MAX' ? 100 : (parseInt(activeBench) || actualLvl))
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
                const hasHB = unlockedSubs.some(s => (s.name || '').toLowerCase() === 'helping bonus');
                const hasBFS = unlockedSubs.some(s => (s.name || '').toLowerCase() === 'berry finding s');
                const isEonMember = team.specialType === 'eon_duo' && (f === 2 || f === 3);
                const lvlLabel = effLvl !== actualLvl ? `Lv.${actualLvl}&rarr;${effLvl}` : `Lv.${effLvl}`;

                return `
                  <div class="opt-member-card ${f > 0 ? 'special-member' : ''} ${isEonMember ? 'eon-resonance-member' : ''}">
                    <div class="opt-member-avatar-wrap">
                      <img src="${sprite}" class="opt-member-sprite" alt="${nick}"/>
                      <span class="opt-member-lvl-pill">${lvlLabel}</span>
                      ${f > 0 ? `<span class="opt-special-star" title="Special / Legendary" style="font-size:0.6rem;font-weight:800;">SP</span>` : ''}
                    </div>
                    <div class="opt-member-info">
                      <strong class="opt-member-name" title="${nick}">${nick}</strong>
                      <span class="opt-member-spec">${spec}</span>
                      ${isEonMember ? `<span class="opt-eon-member-badge" title="Latios + Latias Synergy: Boosted Draco Meteor &amp; Heal Pulse yields">Eon Duo Synergy Active</span>` : ''}
                      <div class="opt-member-tags">
                        <span class="opt-mini-berry"><img src="assets/berries/${slugify(berry)}.png" style="width:12px;height:12px;vertical-align:middle;"/> ${berry}</span>
                        ${hasBFS ? '<span class="opt-mini-sub gold">BFS</span>' : ''}
                        ${hasHB ? '<span class="opt-mini-sub gold">HB</span>' : ''}
                      </div>
                    </div>
                    ${renderMemberBreakdown(team.breakdown && team.breakdown[mIdx])}
                  </div>
                `;
              }).join('')}
            </div>

            <!-- ACTIONS -->
            <div class="opt-card-actions">
              <button type="button" class="opt-load-team-btn" data-team-index="${rankIdx}">
                Load into Team Analysis
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderLegalityBadge(team) {
  if (team.specialType === 'eon_duo') {
    return `<span class="opt-legality-pill eon-duo">Eon Duo Synergy Active (Boosted Draco Meteor &amp; Heal Pulse)</span>`;
  }
  if (team.specialType === 'legendary') {
    return `<span class="opt-legality-pill legendary">${team.specialSummary}</span>`;
  }
  return `<span class="opt-legality-pill standard">Standard Legal Team</span>`;
}

function renderPinModal(currentRoster) {
  const pinnedSpecialFlags = optState.pinnedMonIds
    .map(id => currentRoster.find(x => x.id === id))
    .filter(Boolean)
    .map(x => getSpecialFlag(x.Pokemon, getPokemonStats(x.Pokemon)))
    .filter(f => f > 0);

  return `
    <div class="modal-overlay" id="opt-pin-modal">
      <div class="modal-content" style="max-width:650px; width:95%; max-height:85vh; display:flex; flex-direction:column;">
        <div class="modal-header">
          <h3>Pin Pokémon for Team (Up to 4)</h3>
          <button type="button" class="modal-close-btn" id="opt-close-pin-modal" aria-label="Close" title="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
        <div style="padding:10px 16px; background:#f8fafc; font-size:0.8rem; color:#64748b; border-bottom:1px solid #e2e8f0;">
          Select 1 to 4 Pokémon from your box to permanently lock into the optimizer's team search (1 Special Pokémon limit, except Latios + Latias Eon Duo).
        </div>
        <div class="opt-modal-body" style="padding:14px; overflow-y:auto; flex:1; display:grid; grid-template-columns:repeat(auto-fill, minmax(130px, 1fr)); gap:8px;">
          ${currentRoster.map(m => {
            const isPinned = optState.pinnedMonIds.includes(m.id);
            const sprite = getSpriteFromMonData(m);
            const nick = m.Nickname || m.Pokemon;
            const sf = getSpecialFlag(m.Pokemon, getPokemonStats(m.Pokemon));
            const isSpecialBlocked = !isPinned && sf > 0 && !isLegalSpecialTeam([...pinnedSpecialFlags, sf]);
            return `
              <div class="opt-select-card ${isPinned ? 'selected' : ''} ${isSpecialBlocked ? 'is-special-blocked' : ''}" data-toggle-pin="${m.id}" ${isSpecialBlocked ? 'data-blocked="true" style="opacity:0.48;cursor:not-allowed;" title="Special Pokemon Limit: Only 1 Special Pokemon allowed per team (except Latios + Latias Eon Duo)"' : ''}>
                <img src="${sprite}" style="width:40px;height:40px;display:block;margin:0 auto;" alt="${nick}"/>
                <strong style="display:block; font-size:0.8rem; text-align:center; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${nick}</strong>
                <span style="display:block; font-size:0.72rem; color:#64748b; text-align:center;">Lv. ${m.Level} &bull; ${m.Pokemon}</span>
                ${isSpecialBlocked ? '<span style="display:block; font-size:0.65rem; font-weight:800; color:#b91c1c; text-align:center; margin-top:2px;">Special Limit</span>' : ''}
              </div>
            `;
          }).join('')}
        </div>
        <div class="modal-footer" style="padding:10px 16px; display:flex; justify-content:flex-end;">
          <button type="button" class="primary-btn" id="opt-done-pin-btn">Done</button>
        </div>
      </div>
    </div>
  `;
}

function renderExcludeModal(currentRoster) {
  return `
    <div class="modal-overlay" id="opt-exclude-modal">
      <div class="modal-content" style="max-width:650px; width:95%; max-height:85vh; display:flex; flex-direction:column;">
        <div class="modal-header">
          <h3>Exclude Pokémon from Team Search</h3>
          <button type="button" class="modal-close-btn" id="opt-close-exclude-modal" aria-label="Close" title="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
        <div style="padding:10px 16px; background:#f8fafc; font-size:0.8rem; color:#64748b; border-bottom:1px solid #e2e8f0;">
          Select any Pokémon to exclude completely from team consideration.
        </div>
        <div class="opt-modal-body" style="padding:14px; overflow-y:auto; flex:1; display:grid; grid-template-columns:repeat(auto-fill, minmax(130px, 1fr)); gap:8px;">
          ${currentRoster.map(m => {
            const isExcluded = optState.excludedMonIds.includes(m.id);
            const sprite = getSpriteFromMonData(m);
            const nick = m.Nickname || m.Pokemon;
            return `
              <div class="opt-select-card ${isExcluded ? 'selected-red' : ''}" data-toggle-exclude="${m.id}">
                <img src="${sprite}" style="width:40px;height:40px;display:block;margin:0 auto;" alt="${nick}"/>
                <strong style="display:block; font-size:0.8rem; text-align:center; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${nick}</strong>
                <span style="display:block; font-size:0.72rem; color:#64748b; text-align:center;">Lv. ${m.Level} &bull; ${m.Pokemon}</span>
              </div>
            `;
          }).join('')}
        </div>
        <div class="modal-footer" style="padding:10px 16px; display:flex; justify-content:flex-end;">
          <button type="button" class="primary-btn" id="opt-done-exclude-btn">Done</button>
        </div>
      </div>
    </div>
  `;
}

function attachOptimizerListeners(container, currentRoster) {
  // Island Pills
  container.querySelectorAll('#opt-island-pills .opt-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      optState.selectedIsland = btn.dataset.island;
      renderTeamOptimizer();
    });
  });

  // Greengrass Berry Pills
  container.querySelectorAll('#opt-greengrass-berries .opt-berry-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      const berry = btn.dataset.berry;
      if (optState.greengrassBerries.includes(berry)) {
        if (optState.greengrassBerries.length > 1) {
          optState.greengrassBerries = optState.greengrassBerries.filter(b => b !== berry);
        }
      } else {
        if (optState.greengrassBerries.length >= 3) {
          optState.greengrassBerries.shift();
        }
        optState.greengrassBerries.push(berry);
      }
      renderTeamOptimizer();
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

  // Search Mode Pills
  const exBtn = container.querySelector('#opt-mode-exhaustive');
  if (exBtn) {
    exBtn.addEventListener('click', () => {
      optState.searchMode = 'exhaustive';
      renderTeamOptimizer();
    });
  }
  const qkBtn = container.querySelector('#opt-mode-quick');
  if (qkBtn) {
    qkBtn.addEventListener('click', () => {
      optState.searchMode = 'quick';
      renderTeamOptimizer();
    });
  }

  // Pin & Exclude modal toggles
  const openPinBtn = container.querySelector('#opt-open-pin-btn');
  if (openPinBtn) {
    openPinBtn.addEventListener('click', () => {
      optState.showPinModal = true;
      renderTeamOptimizer();
    });
  }
  const openExBtn = container.querySelector('#opt-open-exclude-btn');
  if (openExBtn) {
    openExBtn.addEventListener('click', () => {
      optState.showExcludeModal = true;
      renderTeamOptimizer();
    });
  }
  const clearConstBtn = container.querySelector('#opt-clear-constraints-btn');
  if (clearConstBtn) {
    clearConstBtn.addEventListener('click', () => {
      optState.pinnedMonIds = [];
      optState.excludedMonIds = [];
      renderTeamOptimizer();
    });
  }

  // Remove chips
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

  // Pin Modal interactions
  const pinModal = document.getElementById('opt-pin-modal');
  if (pinModal) {
    pinModal.querySelectorAll('[data-toggle-pin]').forEach(card => {
      card.addEventListener('click', () => {
        if (card.dataset.blocked === 'true') return;
        const id = card.dataset.togglePin;
        if (optState.pinnedMonIds.includes(id)) {
          optState.pinnedMonIds = optState.pinnedMonIds.filter(x => x !== id);
        } else {
          if (optState.pinnedMonIds.length < 4) {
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
        }
        renderTeamOptimizer();
      });
    });
    const closePin = document.getElementById('opt-close-pin-modal');
    if (closePin) closePin.addEventListener('click', () => { optState.showPinModal = false; renderTeamOptimizer(); });
    const donePin = document.getElementById('opt-done-pin-btn');
    if (donePin) donePin.addEventListener('click', () => { optState.showPinModal = false; renderTeamOptimizer(); });
  }

  // Exclude Modal interactions
  const exModal = document.getElementById('opt-exclude-modal');
  if (exModal) {
    exModal.querySelectorAll('[data-toggle-exclude]').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.toggleExclude;
        if (optState.excludedMonIds.includes(id)) {
          optState.excludedMonIds = optState.excludedMonIds.filter(x => x !== id);
        } else {
          optState.excludedMonIds.push(id);
        }
        renderTeamOptimizer();
      });
    });
    const closeEx = document.getElementById('opt-close-exclude-modal');
    if (closeEx) closeEx.addEventListener('click', () => { optState.showExcludeModal = false; renderTeamOptimizer(); });
    const doneEx = document.getElementById('opt-done-exclude-btn');
    if (doneEx) doneEx.addEventListener('click', () => { optState.showExcludeModal = false; renderTeamOptimizer(); });
  }

  // Healer Strategy & Energy Curve Pills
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

  // Active Calculation Parameters collapsible toggle state persistence
  const paramsDetails = container.querySelector('#team-opt-params-details');
  if (paramsDetails) {
    paramsDetails.addEventListener('toggle', () => {
      optState.showCalcParams = paramsDetails.open;
    });
  }

  // Load into Team Analysis sandbox button
  container.querySelectorAll('.opt-load-team-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const idx = parseInt(btn.dataset.teamIndex);
      const team = optState.lastResults && optState.lastResults.topTeams && optState.lastResults.topTeams[idx];
      if (!team) return;
      loadTeamIntoSandbox(team);
    });
  });

  // RUN & STOP BUTTONS
  const runBtn = container.querySelector('#team-opt-run-btn');
  if (runBtn) {
    runBtn.addEventListener('click', () => {
      startOptimization(getCurrentRoster());
    });
  }
  const stopBtn = container.querySelector('#team-opt-stop-btn');
  if (stopBtn) {
    stopBtn.addEventListener('click', () => {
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
          totalChecked: checkedCount,
          durationMs: Math.max(0, performance.now() - (runCtx.startTime || performance.now())),
          signature: getOptimizerSignature(),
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
    alert('No Pokémon found in your roster. Please add Pokémon to your Box first.');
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
    basePotSize: optState.basePotSize || 87,
    dishCategory: optState.selectedCategory || 'ALL',
    expertBonus: optState.expertBonus || 'none',
    enforceBedtimeEnergy: optState.enforceBedtimeEnergy,
    morningTriggerBank: optState.morningTriggerBank,
    forceMaxEnergy: optState.forceMaxEnergy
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
    forceQuickMode: optState.searchMode === 'quick',
    enforceBedtimeEnergy: optState.enforceBedtimeEnergy,
    morningTriggerBank: optState.morningTriggerBank,
    forceMaxEnergy: optState.forceMaxEnergy,
    basePotSize: optState.basePotSize || 87
  }, {
    onProgress: (prog) => {
      optState.progressInfo = prog;
      // Live progress UI update without full teardown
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
            <span style="color:#22c55e; font-weight:800; margin-left:6px;">${prog.bestTeamFoundSoFar.score.toLocaleString()} Total Str</span>
          </div>
          <div class="streaming-members-strip">
            ${prog.bestTeamFoundSoFar.members.map(m => `
              <div class="streaming-member-chip">
                <img src="${getSpriteFromMonData(m)}" class="streaming-sprite" alt="${m.Pokemon}"/>
                <span>${m.Nickname || m.Pokemon} (Lv. ${m.Level})</span>
              </div>
            `).join('')}
          </div>
        `;
      }
    },
    onDone: (result) => {
      (result.topTeams || []).forEach(t => {
        const res = computeTeamBreakdown(t, simCtx);
        t.breakdown = res.members || [];
        t.simAudit = res.audit || null;
        t.settings = settings;
      });
      result.signature = getOptimizerSignature();
      optState.lastResults = result;
      optState.progressInfo = null;
      optState._activeRunCtx = null;
      renderTeamOptimizer();
    },
    onError: (err) => {
      optState.progressInfo = null;
      optState._activeRunCtx = null;
      renderTeamOptimizer();
      alert(`Optimization error: ${err.message}`);
    }
  });
}
