// ============================================================================
// src/teamAnalysis_ui.js
// Dedicated Team Analysis Tab UI & Interaction Controller
// ============================================================================

import { simulateTeam } from './teamAnalysis.js?v=309';
import {
  globalData,
  getAccountKey,
  ISLAND_DB,
  currentIsland,
  islandAreaBonuses,
  getActiveFavoriteBerries,
  isMaxSkillInvestment,
  activeMealIngredients,
  getExpertSettings,
  expertMainBerry,
  expertSubBerries,
  expertWeeklyBonus,
  pushStateToServer,
  getBenchmarkLevel,
  normalizeBenchmarkLevel,
  isCurrentBenchmark,
  setCurrentIsland,
  setExpertWeeklyBonus,
  getIsGoodCampActive,
  setIsGoodCampActive,
  setMaxSkillInvestment,
  setBenchmark,
  setBasePotCapacity,
  getRecipeLevel
} from './state.js?v=309';
import { slugify, getVal, getSpriteFromMonData } from './excelParser.js?v=309';
import { POKEMON_BASE_STATS, getPokemonStats, MAIN_SKILLS_DB, getMainSkillIconPath } from './pokemonData.js?v=309';
import { renderIcon } from './icons.js?v=309';
import { calcProduction, isMonMinted, MINT_ICON_PATH } from './calculator.js?v=309';
import {
  TYPE_BERRY_LIST,
  TYPE_TO_BERRY,
  BERRY_TO_TYPE,
  SKILL_EFFECT_OPTIONS,
  SKILL_EFFECT_SHORT_LABELS,
  createEmptyRule,
  createDefaultEventConfig,
  normalizeEventConfig,
  buildPresetEventConfig,
  loadSavedEventPresets,
  saveCustomEventPreset,
  deleteCustomEventPreset,
  resolveEffectiveBerriesAndExpert,
  computeCookingEventMetrics,
  isEventActive,
  getEventPresetDisplayName,
  getEventSummaryBadges,
  getEffectiveEventConfigForTab,
  getGlobalEventConfig,
  setGlobalEventConfig,
  subscribeGlobalEventChanges
} from './eventPlanner.js?v=309';
import { getActiveOfficialEvent } from './eventPlanner_ui.js?v=309';
import { initTeamOptimizer, renderTeamOptimizer } from './teamOptimizer_ui.js?v=309';
import { getSnorlaxRankForStrength, getSnorlaxRankIconPath } from './researchAreasData.js?v=309';
import { getSpecialFlag, isLegalSpecialTeam } from './teamOptimizer.js?v=309';
import {
  ALL_BERRIES_LIST,
  SKILL_FILTER_CATEGORIES,
  SUBSKILL_FILTER_TIERS,
  SUBSKILL_FILTER_ABBREVS,
  POKEMON_TYPES_LIST,
  SLEEP_TYPES_LIST,
  EVO_STAGE_FILTERS,
  NATURE_STAT_EFFECTS,
  BERRY_SLEEP_TYPE_MAP,
  parseMonSubskillNames,
  parseMonTags,
  matchesMultiFactorFilters
} from './rosterFilters.js?v=309';

const TEAM_STORAGE_KEY = 'team_analysis';

const SUBSKILL_ACRONYMS = {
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

function getSubskillBadgeInfo(name) {
  const cleanName = (name || '').trim();
  const acronym = SUBSKILL_ACRONYMS[cleanName] || cleanName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 4);
  const lower = cleanName.toLowerCase();
  let cls = 'sub-white';
  if (['berry finding s', 'helping bonus', 'skill level up m', 'sleep exp bonus', 'energy recovery bonus', 'dream shard bonus', 'research exp bonus'].includes(lower)) {
    cls = 'sub-gold';
  } else if (['helping speed m', 'ingredient finder m', 'skill trigger m', 'skill level up s', 'inventory up l', 'inventory up m'].includes(lower)) {
    cls = 'sub-silver';
  }
  return { acronym, cls, fullName: cleanName };
}

// Local UI state (initialized with safe defaults, populated dynamically in loadTeamState)
export let teamState = {
  island: "Greengrass Isle",
  areaBonus: 0,
  expertBonus: "none", // 'none', 'berry', 'ingredient', 'skill'
  period: "daily", // 'daily' | 'weekly'
  benchmarkLevel: "Actual", // 'Actual', '30', '50', '60', '70', '80', 'MAX'
  sleepSwapMode: true,
  morningTriggerBank: false,
  forceMaxEnergy: false,
  basePotSize: 87,
  dishCategory: "ALL",
  detailsExpanded: false,
  sectionVisibility: {
    totalStrength: true,
    berryStats: true,
    ingredientStats: true,
    skillStats: true,
    frequencyInventory: true,
    energyMultiplier: true
  },
  // 5 slots: each is { monNickname: null, overrideLevel: null }
  slots: [
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null }
  ],
  eventConfig: createDefaultEventConfig(),
  sessions: [],
  activeSessionId: null
};

const TEAM_ISLAND_ART_MAP = {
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

const TEAM_ISLAND_SHORT_MAP = {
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

let activeSlotPickerIndex = null;
let activeMobileCarouselSlot = 0;
let eventDrawerOpen = false;
let activeExpertPinSlot = 'main'; // 'main' | 'sub1' | 'sub2'
let inlineRenamingSessionId = null;

export function updateTeamIslandTriggerCard() {
  const { favBerries, expertSettings, isExpertMode } = resolveTeamIslandContext();
  const islandNameEl = document.getElementById('team-active-island-name');
  const cardEl = document.getElementById('team-island-trigger-card');
  const berrySlotsEl = document.getElementById('team-island-berry-slots');

  const bonus = teamState.areaBonus || 0;
  if (islandNameEl) {
    islandNameEl.textContent = `${teamState.island}${bonus ? ` (+${bonus}%)` : ''}`;
  }
  if (cardEl) {
    const artEl = cardEl.querySelector('.active-island-art');
    if (artEl) {
      artEl.src = TEAM_ISLAND_ART_MAP[teamState.island] || "assets/Islands/Greengrass_Isle.png";
      artEl.alt = teamState.island;
    }
  }
  if (berrySlotsEl) {
    const activeBonus = (expertSettings && (expertSettings.expertWeeklyBonus || expertSettings.bonus)) || '';
    const isBerryBonus = activeBonus === 'berry' || !!(expertSettings && expertSettings.pinMain24x);
    let bHtml = '';
    favBerries.forEach(b => {
      let roleClass = '';
      let roleText = b;
      if (isExpertMode && expertSettings) {
        if (expertSettings.expertMainBerry === b || expertSettings.mainBerry === b) {
          roleClass = 'main-fav';
          roleText = isBerryBonus ? `${b} (Main 2.4x)` : `${b} (Main 2.0x)`;
        } else {
          roleClass = 'sub-fav';
          roleText = isBerryBonus ? `${b} (2.4x)` : b;
        }
      }
      bHtml += `
        <span class="island-berry-pill-clean icon-only ${roleClass}" title="${roleText} Berry">
          <img src="assets/items/${slugify(b)}berry.png" class="island-berry-icon-mini" alt="${b}">
        </span>
      `;
    });
    if (isExpertMode && activeBonus && activeBonus !== 'none') {
      const badgeMap = {
        berry: { icon: 'assets/icons/Berry Icon.webp', cls: 'spec-berry', text: '2.4x', title: 'Expert Berry Bonus (2.4x)' },
        ingredient: { icon: 'assets/icons/Ingredient Icon.webp', cls: 'spec-ing', text: '+1/+2', title: 'Expert Ingredient Bonus (+1/+2)' },
        skill: { icon: 'assets/icons/Skill Icon.webp', cls: 'spec-skill', text: '1.25x', title: 'Expert Skill Bonus (1.25x)' }
      };
      const meta = badgeMap[activeBonus];
      bHtml += meta ? `
        <span class="island-bonus-pill-clean active" style="display:inline-flex;align-items:center;gap:4px;" title="${meta.title}">
          <img src="${meta.icon}" class="spec-badge-icon ${meta.cls} spec-size-xs" alt="" />
          <span>${meta.text}</span>
        </span>
      ` : `<span class="island-bonus-pill-clean active" title="Active Weekly Bonus">${activeBonus}</span>`;
    }
    berrySlotsEl.innerHTML = bHtml;
  }
  if (typeof window !== 'undefined' && typeof window.syncMobileHeaderIslandPill === 'function') {
    window.syncMobileHeaderIslandPill();
  }
}

if (typeof window !== 'undefined') {
  window.getActiveTeamIslandContext = () => ({
    island: teamState.island || 'Greengrass Isle',
    areaBonus: teamState.areaBonus || 0
  });
  window.getTeamAnalysisIsland = () => teamState.island || "Greengrass Isle";
  window.setTeamAnalysisIsland = (islandName) => {
    if (ISLAND_DB[islandName]) {
      teamState.island = islandName;
      if (islandAreaBonuses) {
        teamState.areaBonus = islandAreaBonuses[islandName] || 0;
      }
      syncActiveSessionFromState();
      saveTeamState();
      updateTeamIslandTriggerCard();
      renderEventPlannerUI();
      renderTeamAnalysisTab();
    }
  };
  window.syncTeamIslandBonus = (islandName, bonusVal) => {
    if (teamState.island === islandName) {
      teamState.areaBonus = bonusVal;
      syncActiveSessionFromState();
      saveTeamState();
      updateTeamIslandTriggerCard();
      renderTeamAnalysisTab();
    }
  };
  window.updateTeamIslandTriggerCard = updateTeamIslandTriggerCard;
}

function escapeSafeText(str) {
  return String(str ?? '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
}

function getLivePlannedMealsSnapshot() {
  if (typeof window !== 'undefined' && typeof window.getPlannedMealsSummary === 'function') {
    return window.getPlannedMealsSummary();
  }
  return [];
}

function resolveSessionMembers(slotsArr) {
  const activeBench = getBenchmarkLevel();
  const isCurBench = isCurrentBenchmark(activeBench);
  return (slotsArr || []).slice(0, 5).map(s => {
    if (!s || (!s.monNickname && !s.monId && !s.customMon)) return null;
    const mon = s.customMon || (globalData || []).find((m, idx) => {
      if (s.monId && (m.id === s.monId || `mon_${idx}` === s.monId)) return true;
      const nick = getVal(m, 'Nickname') || getVal(m, 'Pokemon');
      return nick === s.monNickname;
    });
    if (!mon) return null;
    const nick = getVal(mon, 'Nickname') || getVal(mon, 'Pokemon');
    const species = getVal(mon, 'Pokemon') || '';
    const actualLvl = parseInt(getVal(mon, 'Level') || mon.level) || 30;
    const effLvl = s.overrideLevel || (!isCurBench ? (activeBench === 'MAX' ? 100 : (parseInt(activeBench) || actualLvl)) : actualLvl);
    return {
      nick,
      species,
      level: effLvl,
      sprite: getSpriteFromMonData(mon)
    };
  });
}

function buildCurrentEventSnapshot() {
  const effEv = getEffectiveEventConfigForTab('teamAnalysis');
  if (effEv && isEventActive(effEv)) {
    const officialEv = getActiveOfficialEvent(effEv);
    return {
      mode: 'event',
      name: getEventPresetDisplayName(effEv) || 'Event Week',
      presetId: effEv.presetId || effEv.officialEventId || null,
      imageUrl: officialEv?.imageUrl || null,
      savedAt: new Date().toISOString()
    };
  }
  return {
    mode: 'standard',
    name: 'Standard Week',
    presetId: null,
    imageUrl: null,
    savedAt: new Date().toISOString()
  };
}

function formatShortSavedDate(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

function resolveSessionEventMeta(sess) {
  if (sess && sess.eventSnapshot && sess.eventSnapshot.mode) {
    const snap = sess.eventSnapshot;
    const savedAt = snap.savedAt || sess.updatedAt || null;
    const ageDays = savedAt ? ((Date.now() - new Date(savedAt).getTime()) / 86400000) : 0;
    const dateSuffix = (snap.mode === 'event' && savedAt && ageDays >= 7)
      ? ` (${formatShortSavedDate(savedAt)})`
      : '';
    return {
      mode: snap.mode,
      label: snap.mode === 'event' ? `${snap.name || 'Event Week'}${dateSuffix}` : 'Standard Week',
      imageUrl: snap.imageUrl || null,
      isLegacy: false,
      tooltip: snap.mode === 'event'
        ? `Event Week: ${snap.name || 'Event'}${savedAt ? ` • Saved ${formatShortSavedDate(savedAt)}` : ''}`
        : `Standard Week (No event bonuses)${savedAt ? ` • Updated ${formatShortSavedDate(savedAt)}` : ''}`
    };
  }
  if (sess && sess.eventConfig && isEventActive(sess.eventConfig)) {
    const legacyName = getEventPresetDisplayName(sess.eventConfig) || 'Custom Event';
    return {
      mode: 'event',
      label: `${legacyName} (Legacy)`,
      imageUrl: null,
      isLegacy: true,
      tooltip: `Saved under older event config (${legacyName}). Switch to this team to refresh with your current week.`
    };
  }
  return {
    mode: 'legacy',
    label: 'Standard / Legacy',
    imageUrl: null,
    isLegacy: true,
    tooltip: 'Saved before event-week tracking. Switch to this team to update with your current Standard or Event Week.'
  };
}

function ensureTeamSessionsInitialized() {
  if (!Array.isArray(teamState.sessions) || teamState.sessions.length === 0) {
    const defaultId = 'session_1';
    teamState.sessions = [
      {
        id: defaultId,
        name: 'Team 1',
        island: teamState.island || 'Greengrass Isle',
        areaBonus: teamState.areaBonus || 0,
        basePotSize: Math.max(21, Math.min(87, Number(teamState.basePotSize) || 87)),
        dishCategory: teamState.dishCategory || 'ALL',
        slots: JSON.parse(JSON.stringify(teamState.slots || [])),
        forceMaxEnergy: !!teamState.forceMaxEnergy,
        eventConfig: JSON.parse(JSON.stringify(teamState.eventConfig || createDefaultEventConfig())),
        eventSnapshot: buildCurrentEventSnapshot(),
        updatedAt: new Date().toISOString(),
        plannedMeals: getLivePlannedMealsSnapshot(),
        dailyIngredients: [],
        lastDailyStrength: 0,
        lastWeeklyStrength: 0,
        memberPreviews: resolveSessionMembers(teamState.slots)
      }
    ];
    teamState.activeSessionId = defaultId;
  }
  if (!teamState.activeSessionId || !teamState.sessions.some(s => s.id === teamState.activeSessionId)) {
    teamState.activeSessionId = teamState.sessions[0].id;
  }
}

export function syncActiveSessionFromState(simResult = null) {
  ensureTeamSessionsInitialized();
  const active = teamState.sessions.find(s => s.id === teamState.activeSessionId);
  if (!active) return;
  active.island = teamState.island || 'Greengrass Isle';
  active.areaBonus = teamState.areaBonus || 0;
  active.basePotSize = Math.max(21, Math.min(87, Number(teamState.basePotSize) || 87));
  active.dishCategory = teamState.dishCategory || 'ALL';
  active.slots = JSON.parse(JSON.stringify(teamState.slots || []));
  active.forceMaxEnergy = !!teamState.forceMaxEnergy;
  active.eventConfig = JSON.parse(JSON.stringify(teamState.eventConfig || createDefaultEventConfig()));
  active.eventSnapshot = buildCurrentEventSnapshot();
  active.updatedAt = new Date().toISOString();
  active.plannedMeals = getLivePlannedMealsSnapshot();
  active.memberPreviews = resolveSessionMembers(teamState.slots);
  if (simResult && Array.isArray(simResult.members)) {
    const mult = simResult.periodMultiplier || 1;
    active.memberPreviews = active.memberPreviews.map((p, idx) => {
      const m = simResult.members[idx];
      if (!p || !m) return p;
      const bCount = Number((Number(m.dailyBerries || 0) / mult).toFixed(1));
      const iCount = Number(((m.ingYields || []).reduce((s, y) => s + (y?.amount || 0), 0) / mult).toFixed(1));
      const sProcs = Number((Number(m.expectedSkills || 0) / mult).toFixed(1));
      const tStr = Math.round((m.totalStrength || 0) / mult);
      const bSlug = slugify(m.berryName || m.config?.stats?.berry || 'grepa');
      const skIcon = getMainSkillIconPath(m.skillName || m.config?.stats?.main_skill || '') || 'assets/main_skill_seed.png';
      const nat = m.config?.nature || '';
      const sharePct = Number((m.teamSharePct || 0).toFixed(0));
      const bPct = Number((m.berryPct || 0).toFixed(0));
      const iPct = Number((m.ingPct || 0).toFixed(0));
      const sPct = Number((m.skillPct || 0).toFixed(0));
      const iList = (m.ingYields || [])
        .map(y => ({ name: y.name, qty: Number(((y.amount || 0) / mult).toFixed(1)) }))
        .filter(y => y.qty > 0)
        .slice(0, 3);
      return { ...p, berryCount: bCount, ingCount: iCount, ingList: iList, skillProcs: sProcs, totalStr: tStr, berrySlug: bSlug, skillIcon: skIcon, nature: nat, sharePct, bPct, iPct, sPct };
    });
  }
  active.previewSprites = active.memberPreviews.map(m => (m ? m.sprite : null));
  if (simResult) {
    active.lastDailyStrength = Math.round(simResult.dailyEquivalentStrength || 0);
    active.lastWeeklyStrength = Math.round(simResult.weeklyEquivalentStrength || 0);
    const mult = simResult.periodMultiplier || 1;
    active.dailyIngredients = (simResult.ingredientBasket || []).map(item => ({
      name: item.name,
      qty: Number((item.dailyQty !== undefined ? item.dailyQty : ((item.qty || 0) / mult)).toFixed(1))
    }));
  }
}

export function switchTeamSession(sessionId, closeModalAfter = false) {
  ensureTeamSessionsInitialized();
  if (teamState.activeSessionId === sessionId) {
    if (closeModalAfter) closeTeamSessionsModal();
    return;
  }
  syncActiveSessionFromState();
  const target = teamState.sessions.find(s => s.id === sessionId);
  if (!target) return;

  teamState.activeSessionId = target.id;
  teamState.island = target.island || teamState.island || 'Greengrass Isle';
  if (islandAreaBonuses && teamState.island) {
    teamState.areaBonus = islandAreaBonuses[teamState.island] ?? (target.areaBonus || 0);
  } else {
    teamState.areaBonus = target.areaBonus || 0;
  }
  teamState.slots = JSON.parse(JSON.stringify(target.slots || [
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null }
  ]));
  while (teamState.slots.length < 5) {
    teamState.slots.push({ monNickname: null, overrideLevel: null });
  }
  if (target.basePotSize !== undefined) {
    teamState.basePotSize = Math.max(21, Math.min(87, Number(target.basePotSize) || 87));
  }
  if (target.dishCategory) {
    teamState.dishCategory = target.dishCategory;
  }
  if (target.forceMaxEnergy !== undefined) {
    teamState.forceMaxEnergy = !!target.forceMaxEnergy;
  }
  if (target.eventConfig) {
    teamState.eventConfig = normalizeEventConfig(target.eventConfig);
  }
  if (Array.isArray(target.plannedMeals) && typeof window !== 'undefined' && typeof window.applyPlannedMealsSummary === 'function') {
    window.applyPlannedMealsSummary(target.plannedMeals);
  }

  saveTeamState();
  syncGlobalControlVisuals();
  updateTeamIslandTriggerCard();
  renderEventPlannerUI();
  renderTeamAnalysisTab();
  if (closeModalAfter) closeTeamSessionsModal();
}

export function createNewTeamSession() {
  ensureTeamSessionsInitialized();
  syncActiveSessionFromState();
  const nextNum = teamState.sessions.length + 1;
  const newId = `session_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const emptySlots = [
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null }
  ];
  const newSession = {
    id: newId,
    name: `Team ${nextNum}`,
    island: teamState.island || 'Greengrass Isle',
    areaBonus: teamState.areaBonus || 0,
    basePotSize: Math.max(21, Math.min(87, Number(teamState.basePotSize) || 87)),
    dishCategory: teamState.dishCategory || 'ALL',
    slots: emptySlots,
    forceMaxEnergy: !!teamState.forceMaxEnergy,
    eventConfig: JSON.parse(JSON.stringify(teamState.eventConfig || createDefaultEventConfig())),
    eventSnapshot: buildCurrentEventSnapshot(),
    updatedAt: new Date().toISOString(),
    plannedMeals: [],
    dailyIngredients: [],
    lastDailyStrength: 0,
    lastWeeklyStrength: 0,
    memberPreviews: [null, null, null, null, null]
  };
  teamState.sessions.push(newSession);
  switchTeamSession(newId, false);
  renderTeamSessionsStrip();
}

export function duplicateActiveTeamSession(sourceSessionId = null) {
  ensureTeamSessionsInitialized();
  syncActiveSessionFromState();
  const sid = sourceSessionId || teamState.activeSessionId;
  const src = teamState.sessions.find(s => s.id === sid) || teamState.sessions[0];
  const newId = `session_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const copySession = {
    ...JSON.parse(JSON.stringify(src)),
    id: newId,
    name: `${src.name} (Copy)`
  };
  teamState.sessions.push(copySession);
  switchTeamSession(newId, false);
  renderTeamSessionsStrip();
}

export function deleteTeamSessionById(sessionId) {
  ensureTeamSessionsInitialized();
  if (teamState.sessions.length <= 1) {
    teamState.slots = [
      { monNickname: null, overrideLevel: null },
      { monNickname: null, overrideLevel: null },
      { monNickname: null, overrideLevel: null },
      { monNickname: null, overrideLevel: null },
      { monNickname: null, overrideLevel: null }
    ];
    syncActiveSessionFromState();
    saveTeamState();
    renderTeamAnalysisTab();
    return;
  }
  const idx = teamState.sessions.findIndex(s => s.id === sessionId);
  if (idx === -1) return;
  const wasActive = (sessionId === teamState.activeSessionId);
  teamState.sessions.splice(idx, 1);
  if (wasActive) {
    const nextSession = teamState.sessions[Math.max(0, idx - 1)] || teamState.sessions[0];
    teamState.activeSessionId = null;
    switchTeamSession(nextSession.id, false);
  } else {
    saveTeamState();
    renderTeamSessionsStrip();
  }
}

export function openTeamSessionsModal() {
  ensureTeamSessionsInitialized();
  const modal = document.getElementById('team-sessions-modal');
  if (modal) {
    renderTeamSessionsStrip();
    modal.style.display = 'flex';
  }
}

export function closeTeamSessionsModal() {
  inlineRenamingSessionId = null;
  const modal = document.getElementById('team-sessions-modal');
  if (modal) modal.style.display = 'none';
}

if (typeof window !== 'undefined') {
  window.openTeamSessionsModal = openTeamSessionsModal;
  window.closeTeamSessionsModal = closeTeamSessionsModal;
}

export function renderTeamSessionsStrip() {
  ensureTeamSessionsInitialized();
  const isWeekly = teamState.period === 'weekly';
  const activeSess = teamState.sessions.find(s => s.id === teamState.activeSessionId) || teamState.sessions[0];

  // 1. Update compact trigger pill in main control bar & mobile badge
  const btnNameEl = document.getElementById('team-active-session-name');
  const btnStrEl = document.getElementById('team-active-session-str');
  const btnCountEl = document.getElementById('team-sessions-count-badge');
  const mobSessBtn = document.getElementById('team-mobile-sessions-btn');
  if (activeSess) {
    const activeStr = isWeekly
      ? (activeSess.lastWeeklyStrength || ((activeSess.lastDailyStrength || 0) * 7))
      : (activeSess.lastDailyStrength || 0);
    const activeSuffix = isWeekly ? 'Str/wk' : 'Str/d';
    if (btnNameEl) {
      const miniSprites = (activeSess.memberPreviews || resolveSessionMembers(activeSess.slots) || [])
        .filter(Boolean)
        .slice(0, 5)
        .map(m => `<img src="${m.sprite}" class="sessions-btn-mini-sprite" alt="${escapeSafeText(m.nick)}" onerror="this.src='assets/pokemon/default.png'" />`)
        .join('');
      btnNameEl.innerHTML = `${miniSprites ? `<span class="sessions-btn-sprites">${miniSprites}</span>` : ''}<span class="sessions-btn-title-txt">${escapeSafeText(activeSess.name || 'Team 1')}</span>`;
    }
    if (btnStrEl) {
      btnStrEl.innerHTML = `<img src="assets/icons/Sleep_Strength_Icon_S.png" class="sessions-btn-str-ico" alt="" />${activeStr.toLocaleString()}/${isWeekly ? 'wk' : 'd'}`;
    }
    if (btnCountEl) btnCountEl.textContent = String(teamState.sessions.length);
    if (mobSessBtn) mobSessBtn.textContent = `${activeSess.name || 'Team 1'} (${teamState.sessions.length})`;
  }

  // 2. Render rich cards inside the Team Sessions Popup Modal
  const modalList = document.getElementById('team-sessions-modal-list');
  if (!modalList) return;
  modalList.innerHTML = '';

  teamState.sessions.forEach(sess => {
    const isActive = sess.id === teamState.activeSessionId;
    const card = document.createElement('div');
    card.className = `session-modal-card ${isActive ? 'active' : ''}`;
    card.dataset.sessionId = sess.id;

    const previews = Array.isArray(sess.memberPreviews) && sess.memberPreviews.length === 5
      ? sess.memberPreviews
      : resolveSessionMembers(sess.slots);

    const monsHtml = [0, 1, 2, 3, 4].map(i => {
      const m = previews[i];
      if (!m) {
        return `
          <div class="session-modal-mon empty">
            <span class="session-modal-mon-plus">+</span>
            <span class="session-modal-mon-name">Slot ${i + 1}</span>
          </div>
        `;
      }
      const hasMiniStats = Number.isFinite(m.totalStr);
      const fmtCompactStr = (v) => v >= 100000 ? `${(v / 1000).toFixed(0)}k` : (v >= 10000 ? `${(v / 1000).toFixed(1)}k` : v.toLocaleString());
      const ingIconsMiniHtml = Array.isArray(m.ingList) && m.ingList.length > 0
        ? `<div class="session-mon-ings-row">${m.ingList.map(ig => `<span title="${escapeSafeText(ig.name)}: ${ig.qty}/d"><img src="assets/ingredients/${slugify(ig.name)}.png" alt="${escapeSafeText(ig.name)}" onerror="this.style.display='none'"/>${ig.qty}</span>`).join('')}</div>`
        : '';
      const miniStatsHtml = hasMiniStats ? `
        <div class="session-mon-stats-row">
          <span title="Berries/d"><img src="assets/items/${m.berrySlug || 'grepa'}berry.png" onerror="this.src='assets/icons/Berry Icon.webp'" alt=""/>${m.berryCount}</span>
          <span title="Total Ingredients/d"><img src="assets/icons/Ingredient Icon.webp" class="spec-badge-icon spec-ing" alt=""/>${m.ingCount}</span>
          <span title="Skill Procs/d"><img src="assets/icons/Skill Icon.webp" class="spec-badge-icon spec-skill" alt=""/>${m.skillProcs}</span>
        </div>
        ${ingIconsMiniHtml}
        <div class="session-mon-str-footer">
          <strong class="session-mon-str-val" title="Daily Strength"><img src="assets/icons/Sleep_Strength_Icon_S.png" alt=""/>${fmtCompactStr(m.totalStr)}/d</strong>
          ${Number.isFinite(m.sharePct) ? `<span class="session-mon-share">${m.sharePct}% share</span>` : ''}
        </div>
      ` : '';
      return `
        <div class="session-modal-mon ${hasMiniStats ? 'has-stats' : ''}" title="${escapeSafeText(m.nick)} (Lv.${m.level}${m.nature ? ', ' + m.nature : ''})">
          <div class="session-modal-mon-top">
            <img src="${m.sprite}" alt="${escapeSafeText(m.nick)}" onerror="this.src='assets/pokemon/default.png'" />
            <div class="session-modal-mon-meta">
              <span class="session-modal-mon-name">${escapeSafeText(m.nick)}</span>
              <span class="session-modal-mon-lvl">Lv.${m.level}${m.nature ? ` &middot; ${escapeSafeText(m.nature)}` : ''}</span>
            </div>
          </div>
          ${miniStatsHtml}
        </div>
      `;
    }).join('');

    const dailyIngs = Array.isArray(sess.dailyIngredients) ? sess.dailyIngredients : [];
    const ingsHtml = dailyIngs.length > 0
      ? dailyIngs.map(ing => `
          <span class="session-modal-ing-chip" title="${escapeSafeText(ing.name)}: ${Number(ing.qty || 0).toFixed(1)}/d">
            <img src="assets/ingredients/${slugify(ing.name)}.png" alt="${escapeSafeText(ing.name)}" onerror="this.style.display='none'" />
            <strong>${Number(ing.qty || 0).toFixed(0)}</strong>
          </span>
        `).join('')
      : `<span class="session-modal-muted">No daily ingredients recorded yet</span>`;

    const mealsList = Array.isArray(sess.plannedMeals) ? sess.plannedMeals : [];
    const sessSlotSvgs = {
      1: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v8"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="M16 18a4 4 0 0 0-8 0"/></svg>',
      2: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#eab308" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
      3: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>'
    };
    const mealsHtml = mealsList.length > 0
      ? mealsList.map(m => {
        const slotNum = m.slot || 1;
        const slotLbl = slotNum === 1 ? 'Breakfast' : (slotNum === 2 ? 'Lunch' : 'Dinner');
        const rLvl = getRecipeLevel(m.name);
        return `
          <div class="session-meal-icon-slot" title="${slotLbl}: ${escapeSafeText(m.name)} (Lv.${rLvl})">
            <span class="session-meal-time-ico">${sessSlotSvgs[slotNum] || ''}</span>
            <span class="recipe-dish-wrap">
              <img src="assets/dishes/${m.image}" class="session-meal-dish-art" alt="${escapeSafeText(m.name)}" onerror="this.onerror=null; this.src='assets/recipes/${slugify(m.name)}.png'" />
              <span class="recipe-lvl-sub">${rLvl}</span>
            </span>
          </div>
        `;
      }).join('')
      : `<span class="session-modal-muted">None</span>`;

    const dailyVal = Math.round(sess.lastDailyStrength || 0);
    const weeklyVal = Math.round(sess.lastWeeklyStrength || (dailyVal * 7));
    const evMeta = resolveSessionEventMeta(sess);
    const weekPillCls = evMeta.mode === 'event' ? 'is-event' : (evMeta.mode === 'legacy' ? 'is-legacy' : 'is-standard');
    const weekThumbHtml = evMeta.imageUrl
      ? `<img src="${evMeta.imageUrl}" class="session-week-thumb" alt="" onerror="this.style.display='none'" />`
      : (evMeta.mode === 'event' ? renderIcon('sparkles', { size: 11, className: 'w-3 h-3' }) : renderIcon('calendar', { size: 11, className: 'w-3 h-3' }));
    const weekBadgeHtml = `<span class="session-week-pill ${weekPillCls}" title="${escapeSafeText(evMeta.tooltip)}">${weekThumbHtml}<span>${escapeSafeText(evMeta.label)}</span></span>`;
    const maxEnergyBadgeHtml = sess.forceMaxEnergy
      ? `<span class="session-energy-tag is-max">Max Energy</span>`
      : '';
    const isRenaming = (inlineRenamingSessionId === sess.id);
    const safeName = escapeSafeText(sess.name || 'Team');
    const delLabel = teamState.sessions.length <= 1 ? 'Clear' : 'Delete';

    card.innerHTML = `
      <div class="session-modal-card-top">
        <div class="session-modal-title-group">
          ${isRenaming
        ? `<input type="text" id="team-session-inline-rename" class="session-inline-rename-input modal-rename" value="${safeName}" maxlength="32" />`
        : `<strong class="session-modal-name">${safeName}</strong>`
      }
          ${isActive ? `<span class="session-active-pill">Active</span>` : ''}
          <span class="session-card-island">${escapeSafeText(sess.island || 'Greengrass Isle')}</span>
          ${weekBadgeHtml}
          ${maxEnergyBadgeHtml}
        </div>
        <div class="session-modal-card-actions">
          ${!isActive ? `<button type="button" class="team-session-action-btn primary session-switch-btn">Switch</button>` : ''}
          <button type="button" class="team-session-action-btn session-rename-btn">Rename</button>
          <button type="button" class="team-session-action-btn session-dup-one-btn">Duplicate</button>
          <button type="button" class="team-session-action-btn danger session-del-one-btn">${delLabel}</button>
        </div>
      </div>

      <div class="session-modal-card-body">
        <div class="session-modal-mons-row">${monsHtml}</div>
        <div class="session-modal-details-row">
          <div class="session-modal-detail-col">
            <div class="session-modal-detail-lbl">Daily Ingredients (/d):</div>
            <div class="session-modal-ings-row">${ingsHtml}</div>
          </div>
          <div class="session-modal-detail-col">
            <div class="session-modal-detail-lbl">Selected Meal Plan:</div>
            <div class="session-modal-meals-row">${mealsHtml}</div>
          </div>
          <div class="session-modal-str-box">
            <div class="session-modal-str-daily">${dailyVal.toLocaleString()} <span>Str/d</span></div>
            <div class="session-modal-str-weekly">Weekly: ${weeklyVal.toLocaleString()} Str</div>
            ${(() => {
              const sRank = getSnorlaxRankForStrength(sess.island || 'Greengrass Isle', weeklyVal);
              const sRankIco = sRank ? getSnorlaxRankIconPath(sRank.rank) : '';
              return sRank ? `<div class="session-modal-rank-pill"><img src="${sRankIco}" alt="" onerror="this.style.display='none'"/><span>${escapeSafeText(sRank.rank)}</span></div>` : '';
            })()}
          </div>
        </div>
      </div>
    `;

    if (isRenaming) {
      const inp = card.querySelector('#team-session-inline-rename');
      if (inp) {
        const commitRename = () => {
          const val = (inp.value || '').trim();
          if (val) sess.name = val;
          inlineRenamingSessionId = null;
          saveTeamState();
          renderTeamSessionsStrip();
        };
        inp.addEventListener('click', e => e.stopPropagation());
        inp.addEventListener('keydown', e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commitRename();
          } else if (e.key === 'Escape') {
            inlineRenamingSessionId = null;
            renderTeamSessionsStrip();
          }
        });
        inp.addEventListener('blur', commitRename);
      }
    }

    const switchBtn = card.querySelector('.session-switch-btn');
    if (switchBtn) {
      switchBtn.addEventListener('click', e => {
        e.stopPropagation();
        switchTeamSession(sess.id, true);
      });
    }
    const renBtn = card.querySelector('.session-rename-btn');
    if (renBtn) {
      renBtn.addEventListener('click', e => {
        e.stopPropagation();
        inlineRenamingSessionId = sess.id;
        renderTeamSessionsStrip();
        const inp = document.getElementById('team-session-inline-rename');
        if (inp) {
          inp.focus();
          inp.select();
        }
      });
    }
    const dupOneBtn = card.querySelector('.session-dup-one-btn');
    if (dupOneBtn) {
      dupOneBtn.addEventListener('click', e => {
        e.stopPropagation();
        duplicateActiveTeamSession(sess.id);
      });
    }
    const delOneBtn = card.querySelector('.session-del-one-btn');
    if (delOneBtn) {
      delOneBtn.addEventListener('click', e => {
        e.stopPropagation();
        deleteTeamSessionById(sess.id);
      });
    }
    if (!isRenaming && !isActive) {
      card.addEventListener('click', () => switchTeamSession(sess.id, true));
    }

    modalList.appendChild(card);
  });
}

export function initTeamAnalysisTab() {
  window.toggleMobileTeamControls = function () {
    const bar = document.getElementById('team-controls-bar');
    const btn = document.getElementById('team-mobile-settings-toggle');
    if (!bar) return;
    bar.classList.toggle('mob-controls-open');
    if (btn) btn.classList.toggle('active', bar.classList.contains('mob-controls-open'));
  };

  window.toggleTeamDockExpand = function () {
    const dock = document.getElementById('team-aggregate-dock');
    const lbl = document.getElementById('team-dock-expand-label');
    if (!dock) return;
    const expanded = dock.classList.toggle('dock-expanded');
    if (lbl) lbl.textContent = expanded ? 'Hide Details' : 'Basket & Share';
  };

  const carousel = document.getElementById('team-slots-grid');
  if (carousel) {
    let scrollTimer = null;
    carousel.addEventListener('scroll', () => {
      if (window.innerWidth > 768) return;
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        const cards = carousel.querySelectorAll('.team-member-col-card');
        if (!cards.length) return;
        const center = carousel.scrollLeft + carousel.clientWidth / 2;
        let closestIdx = 0;
        let minDist = Infinity;
        cards.forEach((c, idx) => {
          const cardCenter = c.offsetLeft + c.offsetWidth / 2;
          const dist = Math.abs(center - cardCenter);
          if (dist < minDist) {
            minDist = dist;
            closestIdx = idx;
          }
        });
        if (closestIdx !== activeMobileCarouselSlot) {
          activeMobileCarouselSlot = closestIdx;
          document.querySelectorAll('#team-mobile-slot-bar .team-mob-slot-btn').forEach((b, idx) => {
            b.classList.toggle('active', idx === activeMobileCarouselSlot);
          });
        }
      }, 60);
    }, { passive: true });
  }

  loadTeamState();
  setupGlobalControls();
  setupEventPlannerControls();
  setupPickerModal();
  updateTeamIslandTriggerCard();
  renderEventPlannerUI();
  initTeamOptimizer();
  renderTeamAnalysisTab();

  subscribeGlobalEventChanges((nextCfg, meta) => {
    teamState.eventConfig = normalizeEventConfig(nextCfg);
    const forcedCat = teamState.eventConfig?.cooking?.forcedDishCategory;
    if (forcedCat && ['ALL', 'Curry', 'Salad', 'Dessert'].includes(forcedCat) && (!meta || meta.reason === 'config')) {
      teamState.dishCategory = forcedCat;
      syncGlobalControlVisuals();
      if (typeof window.applyForcedEventDishCategory === 'function') {
        window.applyForcedEventDishCategory(forcedCat);
      }
    }
    renderEventPlannerUI();
    const modal = document.getElementById('team-picker-modal');
    if (modal && modal.style.display !== 'none') {
      updatePickerContextHeader();
      renderPickerMonGrid();
    }
  });
}

export function reloadTeamStateAndRender() {
  loadTeamState();
  syncGlobalControlVisuals();
  updateTeamIslandTriggerCard();
  renderEventPlannerUI();
  initTeamOptimizer();
  renderTeamAnalysisTab();
}
if (typeof window !== 'undefined') {
  window.reloadTeamStateAndRender = reloadTeamStateAndRender;
}

function syncGlobalControlVisuals() {
  const maxEnBtn = document.getElementById('team-pill-max-energy');
  if (maxEnBtn) {
    maxEnBtn.classList.toggle('active', !!teamState.forceMaxEnergy);
  }
  const deskMaxSkillBtn = document.getElementById('team-pill-max-skills');
  if (deskMaxSkillBtn) {
    deskMaxSkillBtn.classList.toggle('active', !!isMaxSkillInvestment);
    deskMaxSkillBtn.setAttribute('aria-pressed', isMaxSkillInvestment ? 'true' : 'false');
  }
  const deskGctBtn = document.getElementById('team-good-camp-btn');
  if (deskGctBtn) {
    const gctOn = !!getIsGoodCampActive();
    deskGctBtn.classList.toggle('active', gctOn);
    deskGctBtn.setAttribute('aria-pressed', gctOn ? 'true' : 'false');
  }

  document.querySelectorAll('#team-period-toggles .toggle-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.val === teamState.period);
  });
  const activeBench = getBenchmarkLevel();
  teamState.benchmarkLevel = activeBench;
  document.querySelectorAll('#team-benchmark-bar .toggle-btn').forEach(b => {
    const bLvl = normalizeBenchmarkLevel(b.dataset.level ?? b.dataset.val);
    b.classList.toggle('active', bLvl === activeBench);
  });

  const potInp = document.getElementById('team-base-pot-input');
  if (potInp) potInp.value = teamState.basePotSize || 87;

  // Sync always-visible Mobile Settings Strip (v194)
  const mobMaxSkillBtn = document.getElementById('team-mob-max-skills-btn');
  if (mobMaxSkillBtn) mobMaxSkillBtn.classList.toggle('active', !!isMaxSkillInvestment);
  const mobGctBtn = document.getElementById('team-mob-gct-btn');
  if (mobGctBtn) mobGctBtn.classList.toggle('active', !!getIsGoodCampActive());
  const mobEnBtn = document.getElementById('team-mob-energy-btn');
  if (mobEnBtn) mobEnBtn.classList.toggle('active', !!teamState.forceMaxEnergy);
  const mobEnLbl = document.getElementById('team-mob-energy-lbl');
  if (mobEnLbl) mobEnLbl.textContent = teamState.forceMaxEnergy ? '150%' : 'Curve';
  const mobPotInp = document.getElementById('team-mob-pot-input');
  if (mobPotInp) mobPotInp.value = teamState.basePotSize || 87;
  const mobPeriodBtn = document.getElementById('team-mob-period-btn');
  if (mobPeriodBtn) mobPeriodBtn.classList.toggle('active', teamState.period === 'weekly');
  const mobPeriodLbl = document.getElementById('team-mob-period-lbl');
  if (mobPeriodLbl) mobPeriodLbl.textContent = teamState.period === 'weekly' ? 'Weekly' : 'Daily';
  document.querySelectorAll('#team-mob-benchmark-bar .opt-mob-lv-btn').forEach(b => {
    const bLvl = normalizeBenchmarkLevel(b.dataset.level);
    b.classList.toggle('active', bLvl === activeBench);
  });

  const metricMap = {
    'toggle-metric-total': 'totalStrength',
    'toggle-metric-berry': 'berryStats',
    'toggle-metric-ing': 'ingredientStats',
    'toggle-metric-skill': 'skillStats',
    'toggle-metric-freq': 'frequencyInventory',
    'toggle-metric-energy': 'energyMultiplier'
  };
  Object.entries(metricMap).forEach(([elemId, stateKey]) => {
    const el = document.getElementById(elemId);
    if (el) el.classList.toggle('active', !!teamState.sectionVisibility[stateKey]);
  });
}

export function resolveTeamIslandContext() {
  if (!teamState.island) {
    teamState.island = currentIsland || "Greengrass Isle";
  }
  if (islandAreaBonuses && teamState.island) {
    teamState.areaBonus = islandAreaBonuses[teamState.island] || 0;
  }
  const islandInfo = ISLAND_DB[teamState.island] || ISLAND_DB["Greengrass Isle"];
  let defaultFavBerries = [];
  if (islandInfo.expertBonus) {
    const expertSelected = [expertMainBerry, ...(expertSubBerries || [])].filter(Boolean);
    defaultFavBerries = expertSelected.length > 0
      ? expertSelected
      : (Array.isArray(islandInfo.berries) ? [...islandInfo.berries] : getActiveFavoriteBerries());
  } else if (islandInfo.type === "fixed") {
    defaultFavBerries = Array.isArray(islandInfo.berries) ? [...islandInfo.berries] : [];
  } else {
    defaultFavBerries = getActiveFavoriteBerries();
  }

  if (islandInfo.expertBonus) {
    if (expertWeeklyBonus !== teamState._syncedWeeklyBonus) {
      teamState.expertBonus = expertWeeklyBonus || 'none';
      teamState._syncedWeeklyBonus = expertWeeklyBonus;
    }
  } else {
    teamState.expertBonus = 'none';
  }

  const activeTeamExpertBonus = islandInfo.expertBonus ? (teamState.expertBonus || 'none') : 'none';
  const effectiveEventConfig = getEffectiveEventConfigForTab('teamAnalysis');
  const resolved = resolveEffectiveBerriesAndExpert({
    islandName: teamState.island,
    islandInfo,
    defaultFavBerries,
    expertBonus: activeTeamExpertBonus,
    eventConfig: effectiveEventConfig
  });

  return {
    islandInfo,
    defaultFavBerries,
    favBerries: resolved.favBerries,
    expertSettings: resolved.expertSettings,
    isExpertMode: resolved.isExpertMode
  };
}

function loadTeamState() {
  try {
    const raw = localStorage.getItem(getAccountKey(TEAM_STORAGE_KEY));
    if (raw) {
      const parsed = JSON.parse(raw);
      teamState = { ...teamState, ...parsed };
      if (!teamState.island) teamState.island = currentIsland || "Greengrass Isle";
      if (teamState.areaBonus === undefined && islandAreaBonuses) {
        teamState.areaBonus = islandAreaBonuses[teamState.island] || 0;
      }
      if (!teamState.slots || teamState.slots.length !== 5) {
        teamState.slots = [
          { monNickname: null, overrideLevel: null },
          { monNickname: null, overrideLevel: null },
          { monNickname: null, overrideLevel: null },
          { monNickname: null, overrideLevel: null },
          { monNickname: null, overrideLevel: null }
        ];
      }
      if (teamState.sleepSwapMode === undefined) teamState.sleepSwapMode = true;
      if (teamState.morningTriggerBank === undefined) teamState.morningTriggerBank = false;
      if (teamState.forceMaxEnergy === undefined) teamState.forceMaxEnergy = false;
      if (!teamState.basePotSize || teamState.basePotSize === 69) {
        teamState.basePotSize = 87;
      } else {
        teamState.basePotSize = Math.max(21, Math.min(87, Number(teamState.basePotSize) || 87));
      }
      if (!teamState.dishCategory) teamState.dishCategory = 'ALL';
      if (!teamState.sleepSwapSlots || teamState.sleepSwapSlots.length !== 2) {
        teamState.sleepSwapSlots = [
          { monNickname: null, monId: null },
          { monNickname: null, monId: null }
        ];
      }
    } else {
      // Default slots: populate with first 5 Pokémon from active box if available
      if (globalData && globalData.length > 0) {
        teamState.slots = globalData.slice(0, 5).map(m => ({
          monNickname: getVal(m, 'Nickname') || getVal(m, 'Pokemon'),
          overrideLevel: null
        }));
        while (teamState.slots.length < 5) {
          teamState.slots.push({ monNickname: null, overrideLevel: null });
        }
      }
    }
    teamState.eventConfig = normalizeEventConfig(teamState.eventConfig);
    ensureTeamSessionsInitialized();
  } catch (e) {
    console.error("Failed to load teamState:", e);
    teamState.eventConfig = createDefaultEventConfig();
    ensureTeamSessionsInitialized();
  }
}

function saveTeamState() {
  try {
    localStorage.setItem(getAccountKey(TEAM_STORAGE_KEY), JSON.stringify(teamState));
    pushStateToServer();
  } catch (e) {
    console.error("Failed to save teamState:", e);
  }
}

function setupGlobalControls() {
  // 0. Multi-Team Sessions Popup Modal & Action Buttons
  const openSessBtn = document.getElementById('team-open-sessions-modal-btn');
  if (openSessBtn) openSessBtn.addEventListener('click', openTeamSessionsModal);

  const sessModal = document.getElementById('team-sessions-modal');
  const closeSessBtn = document.getElementById('team-sessions-close-btn');
  if (closeSessBtn) closeSessBtn.addEventListener('click', closeTeamSessionsModal);
  if (sessModal) {
    sessModal.addEventListener('click', e => {
      if (e.target === sessModal) closeTeamSessionsModal();
    });
  }

  const newSessBtn = document.getElementById('team-session-new-btn');
  if (newSessBtn) newSessBtn.addEventListener('click', createNewTeamSession);

  const dupSessBtn = document.getElementById('team-session-dup-btn');
  if (dupSessBtn) dupSessBtn.addEventListener('click', () => duplicateActiveTeamSession());

  // 1. Max Energy Pill Toggle (Matches Visual Dashboard: OFF = General Decay, ON = Max Energy 2.22x)
  const maxEnBtn = document.getElementById('team-pill-max-energy');
  if (maxEnBtn) {
    maxEnBtn.addEventListener('click', () => {
      teamState.forceMaxEnergy = !teamState.forceMaxEnergy;
      syncGlobalControlVisuals();
      syncActiveSessionFromState();
      saveTeamState();
      renderTeamAnalysisTab();
    });
  }

  // 2. Period Toggle (Daily vs. Weekly)
  document.querySelectorAll('#team-period-toggles .toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#team-period-toggles .toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      teamState.period = btn.dataset.val;
      saveTeamState();
      renderEventPlannerUI();
      renderTeamAnalysisTab();
    });
  });

  // 3. Benchmark Bar (handled cleanly by unified delegated .benchmark-btn listener; sync state on click)
  document.querySelectorAll('#team-benchmark-bar .toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      teamState.benchmarkLevel = normalizeBenchmarkLevel(btn.dataset.level ?? btn.dataset.val);
      saveTeamState();
    });
  });

  // 4. Sync All Pokémon Button
  const syncBtn = document.getElementById('team-sync-benchmarks-btn');
  if (syncBtn) {
    syncBtn.addEventListener('click', () => {
      teamState.slots.forEach(slot => {
        slot.overrideLevel = null;
      });
      saveTeamState();
      renderTeamAnalysisTab();
    });
  }

  // 4b. Base Pot Size (21-87) Control (Meal Plan handles dish filtering)
  const potInp = document.getElementById('team-base-pot-input');
  if (potInp) {
    potInp.addEventListener('change', (e) => {
      const clamped = Math.max(21, Math.min(87, parseInt(e.target.value, 10) || 87));
      teamState.basePotSize = clamped;
      e.target.value = clamped;
      saveTeamState();
      renderTeamAnalysisTab();
    });
  }

  // 4c. Always-Visible Mobile Settings Strip Listeners (v199: MAX/GCT handled natively via delegated global classes)
  const mobEnBtn = document.getElementById('team-mob-energy-btn');
  if (mobEnBtn) {
    mobEnBtn.addEventListener('click', () => {
      teamState.forceMaxEnergy = !teamState.forceMaxEnergy;
      saveTeamState();
      syncGlobalControlVisuals();
      renderTeamAnalysisTab();
    });
  }
  const mobPotInp = document.getElementById('team-mob-pot-input');
  if (mobPotInp) {
    mobPotInp.addEventListener('change', (e) => {
      const clamped = Math.max(21, Math.min(87, parseInt(e.target.value, 10) || 87));
      teamState.basePotSize = clamped;
      e.target.value = clamped;
      saveTeamState();
      renderTeamAnalysisTab();
    });
  }
  const mobPeriodBtn = document.getElementById('team-mob-period-btn');
  if (mobPeriodBtn) {
    mobPeriodBtn.addEventListener('click', () => {
      teamState.period = teamState.period === 'weekly' ? 'daily' : 'weekly';
      saveTeamState();
      syncGlobalControlVisuals();
      renderEventPlannerUI();
      renderTeamAnalysisTab();
    });
  }
  document.querySelectorAll('#team-mob-benchmark-bar .opt-mob-lv-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.querySelector(`#team-benchmark-bar .toggle-btn[data-level="${btn.dataset.level}"]`);
      if (target) target.click();
    });
  });

  // 5. Section Metric Visibility Toggles
  const metricMap = {
    'toggle-metric-total': 'totalStrength',
    'toggle-metric-berry': 'berryStats',
    'toggle-metric-ing': 'ingredientStats',
    'toggle-metric-skill': 'skillStats',
    'toggle-metric-freq': 'frequencyInventory',
    'toggle-metric-energy': 'energyMultiplier'
  };

  Object.entries(metricMap).forEach(([elemId, stateKey]) => {
    const el = document.getElementById(elemId);
    if (el) {
      el.addEventListener('click', () => {
        teamState.sectionVisibility[stateKey] = !teamState.sectionVisibility[stateKey];
        el.classList.toggle('active', teamState.sectionVisibility[stateKey]);
        if ((stateKey === 'frequencyInventory' || stateKey === 'energyMultiplier') && teamState.sectionVisibility[stateKey] && !teamState.detailsExpanded) {
          teamState.detailsExpanded = true;
          syncDetailsToggleButtonUI();
        }
        saveTeamState();
        renderTeamAnalysisTab();
      });
    }
  });

  // 6. Expand All Details / Compact View toggle + Energy Curve Modal
  const detailsToggleBtn = document.getElementById('team-toggle-details-btn');
  if (detailsToggleBtn) {
    detailsToggleBtn.addEventListener('click', () => {
      teamState.detailsExpanded = !teamState.detailsExpanded;
      expandedDetailSlots.clear();
      syncDetailsToggleButtonUI();
      saveTeamState();
      renderTeamAnalysisTab();
    });
  }

  const openEnergyBtn = document.getElementById('team-open-energy-modal-btn');
  const energyModal = document.getElementById('team-energy-curve-modal');
  const closeEnergyBtn = document.getElementById('team-energy-modal-close-btn');
  if (openEnergyBtn && energyModal) {
    openEnergyBtn.addEventListener('click', () => {
      renderTeamEnergyCurveModal();
      energyModal.style.display = 'flex';
    });
  }
  if (closeEnergyBtn && energyModal) {
    closeEnergyBtn.addEventListener('click', () => {
      energyModal.style.display = 'none';
    });
  }
  if (energyModal) {
    energyModal.addEventListener('click', (e) => {
      if (e.target === energyModal) energyModal.style.display = 'none';
    });
  }

  syncDetailsToggleButtonUI();
  syncGlobalControlVisuals();
}

let lastTeamSimResult = null;
let expandedDetailSlots = new Set();

function syncDetailsToggleButtonUI() {
  const btn = document.getElementById('team-toggle-details-btn');
  const lbl = document.getElementById('team-toggle-details-lbl');
  if (btn) btn.classList.toggle('active', !!teamState.detailsExpanded);
  if (lbl) lbl.textContent = teamState.detailsExpanded ? 'Compact View' : 'Expand Details';
}

function renderTeamEnergyCurveModal() {
  const body = document.getElementById('team-energy-curve-modal-body');
  if (!body) return;
  const sim = lastTeamSimResult;
  if (!sim || !Array.isArray(sim.members) || !sim.members.some(Boolean)) {
    body.innerHTML = `<div style="padding:24px; text-align:center; color:var(--text-muted); font-weight:600;">Add at least one Pokémon to your team to view the 16-hour Energy Curve.</div>`;
    return;
  }

  const slotColors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];
  const steps = 96; // 16 waking hours in 10-min intervals
  const bonusMealEnergy = !!(sim.cookingSummary && sim.cookingSummary.bonusMealEnergy);
  const dailyHealBase = Number(sim.dailyHealPerMember || 0);
  const hasBank = !!teamState.morningTriggerBank;
  const forceMax = !!teamState.forceMaxEnergy;

  // Build 16h trajectories for each active slot
  const series = [];
  sim.members.forEach((m, idx) => {
    if (!m) return;
    const pts = [];
    if (forceMax) {
      for (let s = 0; s <= steps; s++) pts.push(150);
    } else {
      const erbSelf = m.config?.subskills?.some(sk => (sk.name || '').toLowerCase() === 'energy recovery bonus' && sk.level <= m.level);
      const natMult = Number(m.energyNatureMult || 1.0);
      const teamErb = Number(sim.totalERBCount || 0);
      let startE = 100 * natMult * (1 + teamErb * 0.14);
      startE = Math.min(erbSelf ? 105 : 100, startE);
      if (hasBank) startE = Math.min(150, startE + Math.min(36, dailyHealBase * 0.25));
      const selfHeal = Number(m.personalEnergyHeal || 0);
      const stepInflow = ((dailyHealBase * natMult) + (selfHeal * natMult)) / steps;
      let e = startE;
      pts.push(e);
      for (let s = 0; s < steps; s++) {
        if (s === 8 || s === 40 || s === 72) {
          let mg = e >= 81 ? 1 : (e >= 61 ? 2 : (e >= 41 ? 3 : (e >= 21 ? 4 : 5)));
          if (bonusMealEnergy) mg += 5;
          e = Math.min(150, e + mg);
        }
        e = Math.min(150, Math.max(0, e + stepInflow - 1.0));
        pts.push(e);
      }
    }
    series.push({
      idx,
      color: slotColors[idx],
      nick: m.config.nickname,
      sprite: getSpriteFromMonData(m.config.mon),
      bedtime: Math.round(pts[pts.length - 1]),
      mult: Number(m.energyMultiplier || 1).toFixed(2),
      pts
    });
  });

  // SVG dimensions
  const W = 680, H = 220, padL = 38, padR = 16, padT = 16, padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const xAt = (s) => padL + (s / steps) * plotW;
  const yAt = (e) => padT + (1 - Math.min(150, Math.max(0, e)) / 150) * plotH;

  const brackets = [
    { e: 80, lbl: '80% (2.22x)', col: '#16a34a' },
    { e: 60, lbl: '60% (1.92x)', col: '#eab308' },
    { e: 40, lbl: '40% (1.72x)', col: '#f97316' }
  ];
  const meals = [
    { s: 8, lbl: 'Breakfast' },
    { s: 40, lbl: 'Lunch' },
    { s: 72, lbl: 'Dinner' }
  ];

  const linesSvg = series.map(sr => {
    const d = sr.pts.map((e, s) => `${s === 0 ? 'M' : 'L'}${xAt(s).toFixed(1)},${yAt(e).toFixed(1)}`).join(' ');
    return `<path d="${d}" fill="none" stroke="${sr.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>`;
  }).join('');

  body.innerHTML = `
    <div class="ta-energy-modal-kpis">
      <div class="ta-energy-kpi-card">
        <span class="ta-energy-kpi-lbl">Avg Speed Mult</span>
        <strong class="ta-energy-kpi-val">${sim.teamEnergyMultiplier || '1.00'}x</strong>
      </div>
      <div class="ta-energy-kpi-card">
        <span class="ta-energy-kpi-lbl">Team Heal / Day</span>
        <strong class="ta-energy-kpi-val">+${Math.round(dailyHealBase)} En</strong>
      </div>
      <div class="ta-energy-kpi-card">
        <span class="ta-energy-kpi-lbl">Bedtime Energy</span>
        <strong class="ta-energy-kpi-val">${forceMax ? '150%' : `${Math.round(sim.bedtimeEndingEnergy || 0)}%`}</strong>
      </div>
      <div class="ta-energy-kpi-card">
        <span class="ta-energy-kpi-lbl">Sleep Swap Ready</span>
        <strong class="ta-energy-kpi-val">${sim.isReadyForSleepSwap ? 'Yes (130%+)' : 'No'}</strong>
      </div>
    </div>

    <div class="ta-energy-chart-wrap">
      <svg viewBox="0 0 ${W} ${H}" class="ta-energy-svg" role="img" aria-label="16-Hour Team Energy Curve">
        <rect x="${padL}" y="${padT}" width="${plotW}" height="${yAt(80) - padT}" fill="rgba(22,163,74,0.06)"/>
        <rect x="${padL}" y="${yAt(80)}" width="${plotW}" height="${yAt(60) - yAt(80)}" fill="rgba(234,179,8,0.05)"/>
        <rect x="${padL}" y="${yAt(60)}" width="${plotW}" height="${yAt(40) - yAt(60)}" fill="rgba(249,115,22,0.05)"/>
        ${brackets.map(b => `
          <line x1="${padL}" y1="${yAt(b.e).toFixed(1)}" x2="${W - padR}" y2="${yAt(b.e).toFixed(1)}" stroke="${b.col}" stroke-dasharray="4 4" stroke-width="1" opacity="0.6"/>
          <text x="${padL - 5}" y="${(yAt(b.e) + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="var(--text-muted)" font-weight="700">${b.e}%</text>
        `).join('')}
        <text x="${padL - 5}" y="${(yAt(150) + 6).toFixed(1)}" text-anchor="end" font-size="9.5" fill="var(--text-muted)" font-weight="700">150%</text>
        <text x="${padL - 5}" y="${(yAt(0)).toFixed(1)}" text-anchor="end" font-size="9.5" fill="var(--text-muted)" font-weight="700">0%</text>
        ${meals.map(ml => `
          <line x1="${xAt(ml.s).toFixed(1)}" y1="${padT}" x2="${xAt(ml.s).toFixed(1)}" y2="${H - padB}" stroke="#94a3b8" stroke-dasharray="2 3" stroke-width="1" opacity="0.5"/>
          <text x="${xAt(ml.s).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="9.5" fill="var(--text-muted)" font-weight="700">${ml.lbl}</text>
        `).join('')}
        <text x="${padL}" y="${H - 10}" text-anchor="start" font-size="9.5" fill="var(--text-muted)" font-weight="700">Wake (0h)</text>
        <text x="${W - padR}" y="${H - 10}" text-anchor="end" font-size="9.5" fill="var(--text-muted)" font-weight="700">Bed (16h)</text>
        ${linesSvg}
      </svg>
    </div>

    <div class="ta-energy-modal-legend">
      ${series.map(sr => `
        <div class="ta-energy-legend-chip">
          <span class="ta-energy-dot" style="background:${sr.color};"></span>
          <img src="${sr.sprite}" class="ta-energy-legend-ico" alt="" onerror="this.style.display='none'"/>
          <strong>${escapeSafeText(sr.nick)}</strong>
          <span class="ta-energy-legend-meta">${sr.mult}x &middot; Bed ${sr.bedtime}%</span>
        </div>
      `).join('')}
    </div>

    <div class="ta-energy-modal-controls">
      <button type="button" id="ta-modal-toggle-max-en" class="ta-ws-action-btn ${teamState.forceMaxEnergy ? 'active' : ''}">Max Energy (150%): ${teamState.forceMaxEnergy ? 'ON' : 'OFF'}</button>
      <button type="button" id="ta-modal-toggle-bank" class="ta-ws-action-btn ${teamState.morningTriggerBank ? 'active' : ''}">Morning Bank: ${teamState.morningTriggerBank ? 'ON' : 'OFF'}</button>
    </div>
  `;

  const maxBtn = body.querySelector('#ta-modal-toggle-max-en');
  if (maxBtn) {
    maxBtn.addEventListener('click', () => {
      teamState.forceMaxEnergy = !teamState.forceMaxEnergy;
      saveTeamState();
      syncGlobalControlVisuals();
      renderTeamAnalysisTab();
      renderTeamEnergyCurveModal();
    });
  }
  const bankBtn = body.querySelector('#ta-modal-toggle-bank');
  if (bankBtn) {
    bankBtn.addEventListener('click', () => {
      teamState.morningTriggerBank = !teamState.morningTriggerBank;
      saveTeamState();
      renderTeamAnalysisTab();
      renderTeamEnergyCurveModal();
    });
  }
}

// ============================================================================
// EVENT BONUS & WEEKLY PLANNER UI CONTROLLER
// ============================================================================

function populateEventPresetDropdowns() {
  const savedPresets = loadSavedEventPresets();
  const baseOptionsHtml = `
    <option value="standard">Standard Week (No Event)</option>
    <option value="type_spotlight">Type Spotlight Event (Halloween / Type Week)</option>
    <option value="cooking_week">Cooking Week (Packed Portions)</option>
    <option value="all_skill_week">Collaboration / All-Skill Week</option>
    <option value="custom">Custom Event Builder</option>
  `;
  const savedGroupHtml = savedPresets.length > 0
    ? `<optgroup label="Saved Custom Presets">${savedPresets.map(p => {
      const safeName = String(p.name || 'Custom').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
      return `<option value="saved:${p.id}">${safeName}</option>`;
    }).join('')}</optgroup>`
    : '';

  const currentVal = teamState.eventConfig?.presetId || 'standard';
  ['event-preset-select', 'picker-event-preset-select'].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    sel.innerHTML = baseOptionsHtml + savedGroupHtml;
    const exists = Array.from(sel.options).some(o => o.value === currentVal);
    sel.value = exists ? currentVal : 'custom';
  });
}

function refreshLiveAfterEventEdit() {
  setGlobalEventConfig(teamState.eventConfig, { silent: true });
  saveTeamState();
  renderEventPlannerUI();
  initTeamOptimizer();
  renderTeamAnalysisTab();
  const modal = document.getElementById('team-picker-modal');
  if (modal && modal.style.display !== 'none') {
    updatePickerContextHeader();
    renderPickerMonGrid();
  }
}

function promoteToCustomIfBuiltIn() {
  const pid = teamState.eventConfig?.presetId || 'standard';
  if (pid && pid !== 'custom' && !pid.startsWith('saved:')) {
    teamState.eventConfig.presetId = 'custom';
  }
}

function applyEventPresetSelection(presetId) {
  const savedList = loadSavedEventPresets();
  const islandInfo = ISLAND_DB[teamState.island] || ISLAND_DB["Greengrass Isle"];
  const nextCfg = buildPresetEventConfig(presetId, teamState.eventConfig, savedList);
  if ((islandInfo && islandInfo.expertBonus) || teamState.expertBonus !== 'none') {
    nextCfg.berryOverride.useExpertSlots = true;
  }
  teamState.eventConfig = nextCfg;
  setGlobalEventConfig(nextCfg);

  if (presetId === 'custom' && typeof window !== 'undefined' && typeof window.openEventPlannerModal === 'function') {
    window.openEventPlannerModal('teamAnalysis');
  }

  const nameInput = document.getElementById('event-custom-preset-name');
  if (nameInput) {
    if (presetId.startsWith('saved:')) {
      const found = savedList.find(p => `saved:${p.id}` === presetId);
      nameInput.value = found ? found.name : '';
    } else if (presetId !== 'custom') {
      nameInput.value = '';
    }
  }

  refreshLiveAfterEventEdit();
}

function setupEventPlannerControls() {
  const mainSelect = document.getElementById('event-preset-select');
  if (mainSelect) {
    mainSelect.addEventListener('change', (e) => {
      applyEventPresetSelection(e.target.value);
    });
  }

  const expandBtn = document.getElementById('event-expand-btn');
  if (expandBtn) {
    expandBtn.addEventListener('click', () => {
      if (typeof window !== 'undefined' && typeof window.openEventPlannerModal === 'function') {
        window.openEventPlannerModal('teamAnalysis');
      } else {
        eventDrawerOpen = !eventDrawerOpen;
        renderEventPlannerUI();
      }
    });
  }

  const resetBtn = document.getElementById('event-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      const defCfg = createDefaultEventConfig();
      teamState.eventConfig = defCfg;
      setGlobalEventConfig(defCfg);
      const nameInput = document.getElementById('event-custom-preset-name');
      if (nameInput) nameInput.value = '';
      refreshLiveAfterEventEdit();
    });
  }

  const addRuleBtn = document.getElementById('event-add-rule-btn');
  if (addRuleBtn) {
    addRuleBtn.addEventListener('click', () => {
      promoteToCustomIfBuiltIn();
      teamState.eventConfig.rules.push(createEmptyRule({
        targetMode: 'all',
        extraIngDrop: 1
      }));
      refreshLiveAfterEventEdit();
    });
  }

  const savePresetBtn = document.getElementById('event-save-preset-btn');
  if (savePresetBtn) {
    savePresetBtn.addEventListener('click', () => {
      const nameInput = document.getElementById('event-custom-preset-name');
      const rawName = nameInput ? nameInput.value.trim() : '';
      const fallbackName = rawName || window.prompt('Enter a name for this Custom Event Preset:', 'My Custom Event') || '';
      if (!fallbackName.trim()) return;
      const saved = saveCustomEventPreset(fallbackName.trim(), teamState.eventConfig);
      if (saved) {
        if (nameInput) nameInput.value = saved.name;
        teamState.eventConfig.presetId = `saved:${saved.id}`;
        const origLabel = savePresetBtn.textContent;
        savePresetBtn.textContent = 'Saved!';
        setTimeout(() => { savePresetBtn.textContent = origLabel; }, 1400);
        refreshLiveAfterEventEdit();
      }
    });
  }

  const delPresetBtn = document.getElementById('event-delete-preset-btn');
  if (delPresetBtn) {
    delPresetBtn.addEventListener('click', () => {
      const pid = teamState.eventConfig?.presetId || '';
      if (!pid.startsWith('saved:')) return;
      deleteCustomEventPreset(pid);
      teamState.eventConfig.presetId = 'custom';
      const nameInput = document.getElementById('event-custom-preset-name');
      if (nameInput) nameInput.value = '';
      refreshLiveAfterEventEdit();
    });
  }

  const pinToggleBtn = document.getElementById('event-berry-pin-toggle');
  if (pinToggleBtn) {
    pinToggleBtn.addEventListener('click', () => {
      const ov = teamState.eventConfig.berryOverride;
      ov.enabled = !ov.enabled;
      if (ov.enabled) {
        const islandInfo = ISLAND_DB[teamState.island] || ISLAND_DB["Greengrass Isle"];
        if ((islandInfo && islandInfo.expertBonus) || teamState.expertBonus !== 'none') {
          ov.useExpertSlots = true;
        }
      }
      promoteToCustomIfBuiltIn();
      refreshLiveAfterEventEdit();
    });
  }

  const pinClearBtn = document.getElementById('event-berry-pin-clear');
  if (pinClearBtn) {
    pinClearBtn.addEventListener('click', () => {
      teamState.eventConfig.berryOverride = {
        ...teamState.eventConfig.berryOverride,
        enabled: false,
        pinnedBerries: [],
        expertMainBerry: '',
        expertSubBerries: []
      };
      activeExpertPinSlot = 'main';
      promoteToCustomIfBuiltIn();
      refreshLiveAfterEventEdit();
    });
  }

  // Dish Strength Multiplier Toggles
  document.querySelectorAll('#event-dish-mult-toggles .toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      teamState.eventConfig.cooking.dishStrengthMult = Number(btn.dataset.val) || 1.0;
      promoteToCustomIfBuiltIn();
      refreshLiveAfterEventEdit();
    });
  });

  // Pot Size Multiplier Toggles
  document.querySelectorAll('#event-pot-mult-toggles .toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      teamState.eventConfig.cooking.potSizeMult = Number(btn.dataset.val) || 1.0;
      promoteToCustomIfBuiltIn();
      refreshLiveAfterEventEdit();
    });
  });

  // Dish Energy Recovery Bonus (+5 Energy/Meal = +15/d)
  const mealEnergyBtn = document.getElementById('event-meal-energy-toggle');
  if (mealEnergyBtn) {
    mealEnergyBtn.addEventListener('click', () => {
      teamState.eventConfig.cooking.bonusMealEnergy = !teamState.eventConfig.cooking.bonusMealEnergy;
      promoteToCustomIfBuiltIn();
      refreshLiveAfterEventEdit();
    });
  }
}

function renderEventPlannerUI() {
  const globalCfg = getGlobalEventConfig();
  const cfg = normalizeEventConfig(globalCfg || teamState.eventConfig);
  teamState.eventConfig = cfg;

  populateEventPresetDropdowns();

  const panel = document.getElementById('team-event-planner-panel');
  const active = isEventActive(cfg);
  if (panel) panel.classList.toggle('has-active-event', active);

  // Summary Badges (both main bar & picker modal bar)
  const summaryChips = getEventSummaryBadges(cfg);
  const summaryHtml = summaryChips.length > 0
    ? summaryChips.map(c => `<span class="ev-summary-chip ${c.cls || ''}">${c.text}</span>`).join('')
    : `<span class="ev-chip-muted">Standard Week (1.0x Normal)</span>`;

  const mainStrip = document.getElementById('event-active-summary-pills');
  if (mainStrip) mainStrip.innerHTML = summaryHtml;
  const pickerStrip = document.getElementById('picker-event-summary-badges');
  if (pickerStrip) pickerStrip.innerHTML = summaryHtml;

  // Reset & Expand buttons
  const resetBtn = document.getElementById('event-reset-btn');
  if (resetBtn) resetBtn.style.display = active ? 'inline-flex' : 'none';

  const expandBtn = document.getElementById('event-expand-btn');
  if (expandBtn) {
    expandBtn.textContent = 'Event Bonus';
    expandBtn.classList.toggle('active', active);
  }

  const drawer = document.getElementById('event-planner-drawer');
  if (drawer) {
    drawer.style.display = 'none';
  }

  // Delete Custom Preset button visibility
  const delBtn = document.getElementById('event-delete-preset-btn');
  if (delBtn) {
    delBtn.style.display = (cfg.presetId && cfg.presetId.startsWith('saved:')) ? 'inline-flex' : 'none';
  }

  // Quick Spotlight Type Selector Bar
  renderSpotlightQuickBar(cfg);

  // Helper Bonus Rules List
  renderEventRulesList(cfg);

  // Custom Favorite Berry Override Section
  renderBerryOverridePanel(cfg);

  // Cooking & Dish Multipliers + Meal Energy UI
  const cookMetrics = computeCookingEventMetrics(cfg, teamState.period, 0);
  document.querySelectorAll('#event-dish-mult-toggles .toggle-btn').forEach(b => {
    b.classList.toggle('active', Math.abs((Number(b.dataset.val) || 1.0) - cookMetrics.dishStrengthMult) < 0.001);
  });
  const dishCap = document.getElementById('event-dish-mult-caption');
  if (dishCap) {
    dishCap.innerHTML = `Weekday Extra Tasty: <strong>${cookMetrics.weekdayCritMult.toFixed(2)}x</strong> &bull; Sunday Extra Tasty: <strong>${cookMetrics.sundayCritMult.toFixed(2)}x</strong>`;
  }

  document.querySelectorAll('#event-pot-mult-toggles .toggle-btn').forEach(b => {
    b.classList.toggle('active', Math.abs((Number(b.dataset.val) || 1.0) - cookMetrics.potSizeMult) < 0.001);
  });
  const potCap = document.getElementById('event-pot-mult-caption');
  if (potCap) {
    potCap.innerHTML = `Mon–Sat: <strong>${cookMetrics.weekdayMealPot}/meal</strong> (${cookMetrics.weekdayPotMult}x) &bull; Sun: <strong>${cookMetrics.sundayMealPot}/meal</strong> (${cookMetrics.sundayPotMult}x) &bull; Wk Avg: <strong>${cookMetrics.weeklyWeightedPotMult.toFixed(2)}x</strong>`;
  }

  const mealEnergyBtn = document.getElementById('event-meal-energy-toggle');
  const mealEnergyState = document.getElementById('event-meal-energy-state');
  if (mealEnergyBtn) mealEnergyBtn.classList.toggle('active', !!cfg.cooking.bonusMealEnergy);
  if (mealEnergyState) {
    mealEnergyState.textContent = cfg.cooking.bonusMealEnergy ? 'ON (+15/d)' : 'OFF';
    mealEnergyState.classList.toggle('on', !!cfg.cooking.bonusMealEnergy);
  }
}

function renderSpotlightQuickBar(cfg) {
  const bar = document.getElementById('event-spotlight-quick-bar');
  const strip = document.getElementById('event-spotlight-types-strip');
  if (!bar || !strip) return;

  if (cfg.presetId !== 'type_spotlight') {
    bar.style.display = 'none';
    return;
  }
  bar.style.display = 'flex';
  strip.innerHTML = '';

  const selectedTypes = Array.isArray(cfg.spotlightTypes) ? cfg.spotlightTypes : ['Ghost'];
  TYPE_BERRY_LIST.forEach(entry => {
    const isSel = selectedTypes.includes(entry.type);
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `event-type-chip ${isSel ? 'active' : ''}`;
    chip.title = `${entry.type} (${entry.berry} Berry) — Click to toggle Type Spotlight`;
    chip.innerHTML = `
      <img src="assets/items/${slugify(entry.berry)}berry.png" class="event-chip-berry-img" onerror="this.style.display='none'">
      <span>${entry.emoji} ${entry.type}</span>
    `;
    chip.addEventListener('click', () => {
      let nextTypes = [...selectedTypes];
      if (isSel) {
        if (nextTypes.length > 1) {
          nextTypes = nextTypes.filter(t => t !== entry.type);
        }
      } else {
        nextTypes.push(entry.type);
      }
      teamState.eventConfig.spotlightTypes = nextTypes;
      teamState.eventConfig = buildPresetEventConfig('type_spotlight', teamState.eventConfig, loadSavedEventPresets());
      const islandInfo = ISLAND_DB[teamState.island] || ISLAND_DB["Greengrass Isle"];
      if ((islandInfo && islandInfo.expertBonus) || teamState.expertBonus !== 'none') {
        teamState.eventConfig.berryOverride.useExpertSlots = true;
      }
      refreshLiveAfterEventEdit();
    });
    strip.appendChild(chip);
  });
}

function renderEventRulesList(cfg) {
  const listEl = document.getElementById('event-rules-list');
  if (!listEl) return;
  listEl.innerHTML = '';

  if (!cfg.rules || cfg.rules.length === 0) {
    listEl.innerHTML = `
      <div class="event-empty-rules">
        No active Helper Bonus Rules. Select a preset above or click <strong>Add Rule</strong> to create targeted stat buffs.
      </div>
    `;
    return;
  }

  cfg.rules.forEach((rule, idx) => {
    const card = document.createElement('div');
    card.className = `event-rule-card ${rule.enabled ? '' : 'rule-disabled'}`;

    // Header Row: Enable toggle + Target Filter Select + Delete button
    const header = document.createElement('div');
    header.className = 'event-rule-header';
    header.innerHTML = `
      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; flex:1;">
        <button type="button" class="event-rule-enable-btn ${rule.enabled ? 'on' : ''}" title="Enable or pause this rule">
          ${rule.enabled ? 'ON' : 'OFF'}
        </button>
        <span class="event-rule-idx">Rule #${idx + 1}:</span>
        <div class="toggle-group mini-toggles event-rule-mode-pills">
          <button type="button" class="toggle-btn ${rule.targetMode === 'all' ? 'active' : ''}" data-rmode="all">All</button>
          <button type="button" class="toggle-btn ${rule.targetMode === 'berry_type' ? 'active' : ''}" data-rmode="berry_type">Type</button>
          <button type="button" class="toggle-btn ${rule.targetMode === 'specialty' ? 'active' : ''}" data-rmode="specialty">Specialty</button>
          <button type="button" class="toggle-btn ${rule.targetMode === 'skill_effect' ? 'active' : ''}" data-rmode="skill_effect">Skill</button>
        </div>
      </div>
      <button type="button" class="event-rule-del-btn" title="Remove rule">&times;</button>
    `;

    header.querySelector('.event-rule-enable-btn').addEventListener('click', () => {
      rule.enabled = !rule.enabled;
      promoteToCustomIfBuiltIn();
      refreshLiveAfterEventEdit();
    });

    header.querySelectorAll('[data-rmode]').forEach(btn => {
      btn.addEventListener('click', () => {
        rule.targetMode = btn.dataset.rmode;
        if (rule.targetMode === 'berry_type' && (!rule.berries || rule.berries.length === 0)) {
          rule.berries = ['Bluk'];
        }
        if (rule.targetMode === 'specialty' && (!rule.specialties || rule.specialties.length === 0)) {
          rule.specialties = ['Ingredients'];
        }
        if (rule.targetMode === 'skill_effect' && (!rule.skillEffects || rule.skillEffects.length === 0)) {
          rule.skillEffects = ['ingredients'];
        }
        promoteToCustomIfBuiltIn();
        refreshLiveAfterEventEdit();
      });
    });

    header.querySelector('.event-rule-del-btn').addEventListener('click', () => {
      cfg.rules.splice(idx, 1);
      promoteToCustomIfBuiltIn();
      refreshLiveAfterEventEdit();
    });

    card.appendChild(header);

    // Target Condition Filter Body
    const condBox = document.createElement('div');
    condBox.className = 'event-rule-cond-box';

    if (rule.targetMode === 'all') {
      condBox.innerHTML = `<span class="event-sub-caption">Applies to all 5 helper Pokémon slots regardless of type or specialty.</span>`;
    } else if (rule.targetMode === 'berry_type') {
      const chipWrap = document.createElement('div');
      chipWrap.className = 'event-type-chip-grid compact';
      TYPE_BERRY_LIST.forEach(entry => {
        const isSel = (rule.berries || []).includes(entry.berry);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `event-type-chip mini ${isSel ? 'active' : ''}`;
        btn.title = `${entry.type} / ${entry.berry} Berry`;
        btn.innerHTML = `<img src="assets/items/${slugify(entry.berry)}berry.png" class="event-chip-berry-img" onerror="this.style.display='none'"><span>${entry.type}/${entry.berry}</span>`;
        btn.addEventListener('click', () => {
          rule.berries = Array.isArray(rule.berries) ? rule.berries : [];
          if (isSel) {
            rule.berries = rule.berries.filter(b => b !== entry.berry);
          } else {
            rule.berries.push(entry.berry);
          }
          promoteToCustomIfBuiltIn();
          refreshLiveAfterEventEdit();
        });
        chipWrap.appendChild(btn);
      });
      condBox.appendChild(chipWrap);
    } else if (rule.targetMode === 'specialty') {
      const specWrap = document.createElement('div');
      specWrap.className = 'event-pill-row';
      const specs = [
        { val: 'Berries', label: 'Berries' },
        { val: 'Ingredients', label: `${renderIcon('utensilsCrossed', { size: 12, className: 'w-3 h-3 icon-emerald' })} Ingredients` },
        { val: 'Skills', label: 'Skills' }
      ];
      const allActive = !rule.specialties || rule.specialties.length === 0 || rule.specialties.length === 3;
      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = `event-choice-pill ${allActive ? 'active' : ''}`;
      allBtn.textContent = 'All Specialties';
      allBtn.addEventListener('click', () => {
        rule.specialties = [];
        promoteToCustomIfBuiltIn();
        refreshLiveAfterEventEdit();
      });
      specWrap.appendChild(allBtn);

      specs.forEach(sp => {
        const isSel = !allActive && (rule.specialties || []).includes(sp.val);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `event-choice-pill ${isSel ? 'active' : ''}`;
        btn.innerHTML = sp.label;
        btn.addEventListener('click', () => {
          let cur = allActive ? [] : [...(rule.specialties || [])];
          if (cur.includes(sp.val)) cur = cur.filter(x => x !== sp.val);
          else cur.push(sp.val);
          rule.specialties = cur;
          promoteToCustomIfBuiltIn();
          refreshLiveAfterEventEdit();
        });
        specWrap.appendChild(btn);
      });
      condBox.appendChild(specWrap);
    } else if (rule.targetMode === 'skill_effect') {
      const effWrap = document.createElement('div');
      effWrap.className = 'event-pill-row';
      SKILL_EFFECT_OPTIONS.forEach(opt => {
        const isSel = (rule.skillEffects || []).includes(opt.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `event-choice-pill ${isSel ? 'active' : ''}`;
        btn.innerHTML = opt.label;
        btn.addEventListener('click', () => {
          let cur = Array.isArray(rule.skillEffects) ? [...rule.skillEffects] : [];
          if (cur.includes(opt.id)) {
            if (cur.length > 1) cur = cur.filter(x => x !== opt.id);
          } else {
            cur.push(opt.id);
          }
          rule.skillEffects = cur;
          if (rule.skillEffects.length === 1 && rule.skillEffectTarget !== 'all') {
            rule.skillEffectTarget = rule.skillEffects[0];
          }
          promoteToCustomIfBuiltIn();
          refreshLiveAfterEventEdit();
        });
        effWrap.appendChild(btn);
      });
      condBox.appendChild(effWrap);
    }

    card.appendChild(condBox);

    // Modifiers Grid: Extra Ing Drop (+0/+1/+2), Skill Trigger (1x/1.25x/1.5x), Temp Skill Lv (+0..+3), Skill Effect Mult (1x/1.25x/1.5x/2x + Target)
    const modGrid = document.createElement('div');
    modGrid.className = 'event-rule-mods-grid';

    // 1. Extra Ingredient Drop
    const ingGroup = buildMiniModToggleGroup(
      `${renderIcon('utensilsCrossed', { size: 12, className: 'w-3 h-3 icon-emerald' })} Extra Ing Drop (Reg. Helps)`,
      [
        { val: 0, label: '+0' },
        { val: 1, label: '+1' },
        { val: 2, label: '+2' }
      ],
      Number(rule.extraIngDrop) || 0,
      (val) => {
        rule.extraIngDrop = Number(val);
        promoteToCustomIfBuiltIn();
        refreshLiveAfterEventEdit();
      }
    );

    // 2. Skill Trigger Multiplier
    const trigGroup = buildMiniModToggleGroup(
      'Skill Trigger Rate',
      [
        { val: 1.0, label: '1.0x' },
        { val: 1.25, label: '1.25x' },
        { val: 1.5, label: '1.5x' }
      ],
      Number(rule.skillTriggerMult) || 1.0,
      (val) => {
        rule.skillTriggerMult = Number(val);
        promoteToCustomIfBuiltIn();
        refreshLiveAfterEventEdit();
      }
    );

    // 3. Temporary Skill Level Boost
    const lvlGroup = buildMiniModToggleGroup(
      'Temp Skill Level (Max Cap)',
      [
        { val: 0, label: '+0' },
        { val: 1, label: '+1' },
        { val: 2, label: '+2' },
        { val: 3, label: '+3' }
      ],
      Number(rule.skillLevelBoost) || 0,
      (val) => {
        rule.skillLevelBoost = Number(val);
        promoteToCustomIfBuiltIn();
        refreshLiveAfterEventEdit();
      }
    );

    // 4. Skill Effect Multiplier + Targeted Component Select
    const effGroup = document.createElement('div');
    effGroup.className = 'event-mod-box event-mod-wide';
    const effTitleRow = document.createElement('div');
    effTitleRow.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:4px;';
    effTitleRow.innerHTML = `<span class="event-mod-label">Skill Effect Output Mult:</span>`;

    const effTargetPills = document.createElement('div');
    effTargetPills.className = 'toggle-group mini-toggles';
    effTargetPills.innerHTML = `
      <button type="button" class="toggle-btn ${rule.skillEffectTarget === 'all' ? 'active' : ''}" data-eff-tgt="all">All</button>
      ${SKILL_EFFECT_OPTIONS.map(o => `<button type="button" class="toggle-btn ${rule.skillEffectTarget === o.id ? 'active' : ''}" data-eff-tgt="${o.id}">${SKILL_EFFECT_SHORT_LABELS[o.id] || o.id}</button>`).join('')}
    `;
    effTargetPills.querySelectorAll('[data-eff-tgt]').forEach(btn => {
      btn.addEventListener('click', () => {
        rule.skillEffectTarget = btn.dataset.effTgt;
        promoteToCustomIfBuiltIn();
        refreshLiveAfterEventEdit();
      });
    });
    effTitleRow.appendChild(effTargetPills);
    effGroup.appendChild(effTitleRow);

    const effBtns = document.createElement('div');
    effBtns.className = 'toggle-group mini-toggles';
    [1.0, 1.25, 1.5, 2.0].forEach(v => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `toggle-btn ${Math.abs((Number(rule.skillEffectMult) || 1.0) - v) < 0.001 ? 'active' : ''}`;
      b.textContent = `${v.toFixed(v === 1.25 ? 2 : 1)}x`;
      b.addEventListener('click', () => {
        rule.skillEffectMult = v;
        promoteToCustomIfBuiltIn();
        refreshLiveAfterEventEdit();
      });
      effBtns.appendChild(b);
    });
    effGroup.appendChild(effBtns);

    modGrid.appendChild(ingGroup);
    modGrid.appendChild(trigGroup);
    modGrid.appendChild(lvlGroup);
    modGrid.appendChild(effGroup);
    card.appendChild(modGrid);

    listEl.appendChild(card);
  });
}

function buildMiniModToggleGroup(label, options, currentVal, onSelect) {
  const wrap = document.createElement('div');
  wrap.className = 'event-mod-box';
  const lbl = document.createElement('div');
  lbl.className = 'event-mod-label';
  lbl.innerHTML = label;
  wrap.appendChild(lbl);

  const grp = document.createElement('div');
  grp.className = 'toggle-group mini-toggles';
  options.forEach(opt => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `toggle-btn ${Math.abs(Number(currentVal) - Number(opt.val)) < 0.001 ? 'active' : ''}`;
    b.textContent = opt.label;
    b.addEventListener('click', () => onSelect(opt.val));
    grp.appendChild(b);
  });
  wrap.appendChild(grp);
  return wrap;
}

function renderBerryOverridePanel(cfg) {
  const toggleBtn = document.getElementById('event-berry-pin-toggle');
  const body = document.getElementById('event-berry-pin-body');
  if (!body) return;

  const ov = cfg.berryOverride;
  const islandInfo = ISLAND_DB[teamState.island] || ISLAND_DB["Greengrass Isle"];
  const forcedExpertByIsland = !!(islandInfo && islandInfo.expertBonus) || teamState.expertBonus !== 'none';
  const isExpertPinMode = forcedExpertByIsland || !!ov.useExpertSlots;

  if (toggleBtn) {
    toggleBtn.classList.toggle('active', !!ov.enabled);
    toggleBtn.textContent = ov.enabled ? 'Berries Pinned (ON)' : 'Pin Berries';
  }

  body.innerHTML = '';

  // Mode Bar: Standard Favorite Berries (2.0x) vs Expert Mode (1 Main @ 2.4x + 2 Sub @ 2.0x)
  const modeBar = document.createElement('div');
  modeBar.className = 'event-berry-mode-bar';
  modeBar.innerHTML = `
    <span class="event-sub-caption">${ov.enabled ? 'Active weekly berry pin:' : 'Click any berry below to pin weekly Favorite Berries:'}</span>
    <div class="toggle-group mini-toggles">
      <button type="button" class="toggle-btn ${!isExpertPinMode ? 'active' : ''}" data-bmode="standard" ${forcedExpertByIsland ? 'disabled title="Current island/bonus uses Expert Mode"' : ''}>${renderIcon('mapPin', { size: 13, className: 'w-3.5 h-3.5 icon-emerald' })} Standard (2.0x)</button>
      <button type="button" class="toggle-btn ${isExpertPinMode ? 'active' : ''}" data-bmode="expert">Expert (2.4x Main / 2.0x Sub)</button>
    </div>
  `;
  modeBar.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      const wantExpert = btn.dataset.bmode === 'expert';
      ov.useExpertSlots = wantExpert;
      ov.enabled = true;
      if (wantExpert && !ov.expertMainBerry && ov.pinnedBerries.length > 0) {
        ov.expertMainBerry = ov.pinnedBerries[0] || '';
        ov.expertSubBerries = ov.pinnedBerries.slice(1, 3);
      } else if (!wantExpert && ov.pinnedBerries.length === 0 && ov.expertMainBerry) {
        ov.pinnedBerries = [ov.expertMainBerry, ...(ov.expertSubBerries || [])].filter(Boolean);
      }
      promoteToCustomIfBuiltIn();
      refreshLiveAfterEventEdit();
    });
  });
  body.appendChild(modeBar);

  if (isExpertPinMode) {
    // 3 Interactive Slot Targets: Main (2.4x), Sub 1 (2.0x), Sub 2 (2.0x)
    const sub1 = ov.expertSubBerries?.[0] || '';
    const sub2 = ov.expertSubBerries?.[1] || '';
    const slotDefs = [
      { key: 'main', label: 'Main (2.4x)', berry: ov.expertMainBerry || '' },
      { key: 'sub1', label: 'Sub 1 (2.0x)', berry: sub1 },
      { key: 'sub2', label: 'Sub 2 (2.0x)', berry: sub2 }
    ];
    const slotsRow = document.createElement('div');
    slotsRow.className = 'event-expert-slots-row';
    slotDefs.forEach(sd => {
      const sb = document.createElement('button');
      sb.type = 'button';
      sb.className = `event-expert-slot-btn ${activeExpertPinSlot === sd.key ? 'slot-focused' : ''} ${sd.berry ? 'has-berry' : ''}`;
      sb.innerHTML = sd.berry
        ? `<span class="slot-role">${sd.label}</span><span class="slot-val"><img src="assets/items/${slugify(sd.berry)}berry.png" style="width:15px;height:15px;vertical-align:middle;"> ${sd.berry}</span>`
        : `<span class="slot-role">${sd.label}</span><span class="slot-val muted">Select below...</span>`;
      sb.addEventListener('click', () => {
        activeExpertPinSlot = sd.key;
        renderBerryOverridePanel(cfg);
      });
      slotsRow.appendChild(sb);
    });
    body.appendChild(slotsRow);

    const grid = document.createElement('div');
    grid.className = 'event-type-chip-grid compact';
    TYPE_BERRY_LIST.forEach(entry => {
      const isMain = ov.enabled && ov.expertMainBerry === entry.berry;
      const isSub = ov.enabled && (ov.expertSubBerries || []).includes(entry.berry);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `event-type-chip mini ${isMain ? 'active expert-main' : (isSub ? 'active' : '')}`;
      chip.title = `${entry.berry} (${entry.type}) — Assign to ${activeExpertPinSlot.toUpperCase()}`;
      chip.innerHTML = `
        <img src="assets/items/${slugify(entry.berry)}berry.png" class="event-chip-berry-img" onerror="this.style.display='none'">
        <span>${isMain ? '' : (isSub ? '' : '')}${entry.berry}</span>
      `;
      chip.addEventListener('click', () => {
        ov.enabled = true;
        ov.useExpertSlots = true;
        const curSubs = [ov.expertSubBerries?.[0] || '', ov.expertSubBerries?.[1] || ''];

        // Clicking an already-assigned berry removes it
        if (ov.expertMainBerry === entry.berry) {
          ov.expertMainBerry = '';
          activeExpertPinSlot = 'main';
        } else if (curSubs[0] === entry.berry) {
          curSubs[0] = '';
          ov.expertSubBerries = curSubs.filter(Boolean);
          activeExpertPinSlot = 'sub1';
        } else if (curSubs[1] === entry.berry) {
          curSubs[1] = '';
          ov.expertSubBerries = curSubs.filter(Boolean);
          activeExpertPinSlot = 'sub2';
        } else {
          if (activeExpertPinSlot === 'main') {
            ov.expertMainBerry = entry.berry;
            activeExpertPinSlot = !curSubs[0] ? 'sub1' : (!curSubs[1] ? 'sub2' : 'main');
          } else if (activeExpertPinSlot === 'sub1') {
            curSubs[0] = entry.berry;
            ov.expertSubBerries = curSubs.filter(Boolean);
            activeExpertPinSlot = !curSubs[1] ? 'sub2' : 'main';
          } else {
            if (!curSubs[0]) curSubs[0] = entry.berry;
            else curSubs[1] = entry.berry;
            ov.expertSubBerries = curSubs.filter(Boolean);
            activeExpertPinSlot = 'main';
          }
        }
        promoteToCustomIfBuiltIn();
        refreshLiveAfterEventEdit();
      });
      grid.appendChild(chip);
    });
    body.appendChild(grid);
  } else {
    // Standard Multi-Select Favorite Berry Pinning (e.g., Greengrass Isle)
    const grid = document.createElement('div');
    grid.className = 'event-type-chip-grid compact';
    TYPE_BERRY_LIST.forEach(entry => {
      const isPinned = ov.enabled && (ov.pinnedBerries || []).includes(entry.berry);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `event-type-chip mini ${isPinned ? 'active' : ''}`;
      chip.title = `${entry.berry} Berry (${entry.type}) — Pin as Favorite Berry (2.0x)`;
      chip.innerHTML = `
        <img src="assets/items/${slugify(entry.berry)}berry.png" class="event-chip-berry-img" onerror="this.style.display='none'">
        <span>${entry.berry} (${entry.type})</span>
      `;
      chip.addEventListener('click', () => {
        ov.enabled = true;
        ov.pinnedBerries = Array.isArray(ov.pinnedBerries) ? ov.pinnedBerries : [];
        if (ov.pinnedBerries.includes(entry.berry)) {
          ov.pinnedBerries = ov.pinnedBerries.filter(b => b !== entry.berry);
          if (ov.pinnedBerries.length === 0) ov.enabled = false;
        } else {
          ov.pinnedBerries.push(entry.berry);
        }
        promoteToCustomIfBuiltIn();
        refreshLiveAfterEventEdit();
      });
      grid.appendChild(chip);
    });
    body.appendChild(grid);
  }
}

let pickerState = {
  sortKey: 'totalStr', // 'totalStr' | 'berryStr' | 'ingYield' | 'skillProcs' | 'level' | 'dex' | 'species'
  sortDir: 'desc', // 'desc' | 'asc'
  sortTargetIng: null, // null | 'all' | specific ingredient name
  favBerryOnly: false,
  filterDrawerOpen: false,
  ingPopoverOpen: false
};

const pickerFilterState = {
  activePopover: null, // 'specialties' | 'sleepTypes' | 'ingredients' | 'berries' | 'skills' | 'subskills' | null
  types: new Set(),
  specialties: new Set(),
  sleepTypes: new Set(),
  ingredients: new Set(),
  berries: new Set(),
  evoStages: new Set(),
  skills: new Set(),
  subskills: new Set(),
  tags: new Set()
};

function countActivePickerFilters() {
  return (
    pickerFilterState.types.size +
    pickerFilterState.specialties.size +
    pickerFilterState.sleepTypes.size +
    pickerFilterState.ingredients.size +
    pickerFilterState.berries.size +
    pickerFilterState.skills.size +
    pickerFilterState.subskills.size +
    pickerFilterState.tags.size
  );
}

function resetPickerFilters() {
  pickerFilterState.activePopover = null;
  pickerFilterState.types.clear();
  pickerFilterState.specialties.clear();
  pickerFilterState.sleepTypes.clear();
  pickerFilterState.ingredients.clear();
  pickerFilterState.berries.clear();
  pickerFilterState.evoStages.clear();
  pickerFilterState.skills.clear();
  pickerFilterState.subskills.clear();
  pickerFilterState.tags.clear();
  pickerState.favBerryOnly = false;
  pickerState.sortTargetIng = null;
  const searchInput = document.getElementById('team-picker-search');
  if (searchInput) searchInput.value = '';
  const favBtn = document.getElementById('team-picker-fav-filter-btn');
  if (favBtn) favBtn.classList.remove('active');
  renderPickerFilterControls();
  renderPickerMonGrid();
}

function togglePickerFilter(cat, value) {
  if (!pickerFilterState[cat]) return;
  if (pickerFilterState[cat].has(value)) {
    pickerFilterState[cat].delete(value);
  } else {
    pickerFilterState[cat].add(value);
  }
  renderPickerFilterControls();
  renderPickerMonGrid();
}

function clearPickerCategory(cat) {
  if (!pickerFilterState[cat]) return;
  pickerFilterState[cat].clear();
  renderPickerFilterControls();
  renderPickerMonGrid();
}

const POPOVER_TITLES = {
  types: 'Type (Icons)',
  specialties: 'Specialty',
  sleepTypes: 'Sleep Type',
  ingredients: 'Ingredient (Icons Only)',
  berries: 'Berry (Icons Only)',
  skills: 'Main Skill',
  subskills: 'Subskill'
};

function renderPickerPopoverContent() {
  const drawerEl = document.getElementById('team-picker-inline-drawer');
  if (!drawerEl) return;

  const activeCat = pickerFilterState.activePopover;
  if (!activeCat) {
    drawerEl.style.display = 'none';
    drawerEl.innerHTML = '';
    return;
  }

  const data = globalData || [];
  let bodyHtml = '';

  if (activeCat === 'ingredients') {
    const allIngs = new Set();
    data.forEach(mon => {
      ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach(k => {
        const v = getVal(mon, k);
        if (v) allIngs.add(v);
      });
    });
    const listHtml = [...allIngs].sort().map(ing => {
      const active = pickerFilterState.ingredients.has(ing);
      return `
        <button type="button" class="picker-icon-filter-btn ${active ? 'active' : ''}" data-cat="ingredients" data-val="${escapeSafeText(ing)}" title="${escapeSafeText(ing)}">
          <img src="assets/ingredients/${slugify(ing)}.png" alt="${escapeSafeText(ing)}" draggable="false" />
        </button>
      `;
    }).join('');
    bodyHtml = `<div class="picker-filter-icon-grid">${listHtml}</div>`;
  } else if (activeCat === 'skills') {
    bodyHtml = SKILL_FILTER_CATEGORIES.map(cat => {
      const pills = cat.skills.map(sk => {
        const active = pickerFilterState.skills.has(sk);
        const skIcon = getMainSkillIconPath(sk);
        return `<button type="button" class="picker-text-filter-chip skill ${active ? 'active' : ''}" data-cat="skills" data-val="${escapeSafeText(sk)}" style="display:inline-flex;align-items:center;gap:4px;">${skIcon ? `<img src="${skIcon}" style="width:15px;height:15px;object-fit:contain;" alt="" onerror="this.style.display='none'" />` : ''}${escapeSafeText(sk)}</button>`;
      }).join('');
      return `
        <div class="picker-filter-subcat">
          <div class="picker-filter-sublabel">${cat.category}</div>
          <div class="picker-filter-chip-row">${pills}</div>
        </div>
      `;
    }).join('');
  }

  const activeCount = pickerFilterState[activeCat]?.size || 0;
  drawerEl.innerHTML = `
    <div class="upf-drawer-head">
      <span class="picker-popover-title">${POPOVER_TITLES[activeCat] || activeCat}</span>
      <div class="picker-popover-actions">
        ${activeCount > 0 ? `<button type="button" class="picker-popover-clear-btn" id="team-picker-pop-clear-btn">Clear</button>` : ''}
        <button type="button" class="picker-popover-close-btn" id="team-picker-pop-close-btn" title="Close">&times;</button>
      </div>
    </div>
    <div class="upf-drawer-body">${bodyHtml}</div>
  `;
  drawerEl.style.display = 'block';

  drawerEl.querySelectorAll('[data-cat][data-val]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePickerFilter(btn.dataset.cat, btn.dataset.val);
    });
  });

  const popClearBtn = drawerEl.querySelector('#team-picker-pop-clear-btn');
  if (popClearBtn) {
    popClearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      clearPickerCategory(activeCat);
    });
  }
  const popCloseBtn = drawerEl.querySelector('#team-picker-pop-close-btn');
  if (popCloseBtn) {
    popCloseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      pickerFilterState.activePopover = null;
      renderPickerFilterControls();
    });
  }
}

function renderPickerFilterControls() {
  // 1. Sync Specialty pills
  const specWrap = document.getElementById('team-picker-spec-pills');
  if (specWrap) {
    specWrap.querySelectorAll('[data-spec]').forEach(btn => {
      const sp = btn.dataset.spec;
      const isAct = sp === 'ALL' ? pickerFilterState.specialties.size === 0 : pickerFilterState.specialties.has(sp);
      btn.classList.toggle('active', isAct);
    });
  }

  // 2. Sync Quick Subskill pills
  const subWrap = document.getElementById('team-picker-sub-pills');
  if (subWrap) {
    subWrap.querySelectorAll('[data-sub]').forEach(btn => {
      const sb = btn.dataset.sub;
      const isAct = sb === 'ALL' ? pickerFilterState.subskills.size === 0 : pickerFilterState.subskills.has(sb);
      btn.classList.toggle('active', isAct);
    });
  }

  // 3. Render & Sync Inline 18 Official Type Icons (26px)
  const typeWrap = document.getElementById('team-picker-type-icons');
  if (typeWrap) {
    if (typeWrap.children.length === 0) {
      typeWrap.innerHTML = `
        <button type="button" class="upf-type-pill ${pickerFilterState.types.size === 0 ? 'active' : ''}" data-type="ALL">All Types</button>
        ${POKEMON_TYPES_LIST.map(tp => `
          <button type="button" class="upf-type-pill upf-type-icon-btn" data-type="${escapeSafeText(tp)}" title="${escapeSafeText(tp)} Type">
            <img src="assets/icons/120px-${tp}_icon_Sleep.png" alt="${escapeSafeText(tp)}" onerror="this.style.display='none'" />
          </button>
        `).join('')}
      `;
      typeWrap.querySelectorAll('[data-type]').forEach(btn => {
        btn.addEventListener('click', () => {
          const tp = btn.dataset.type;
          if (tp === 'ALL') {
            pickerFilterState.types.clear();
          } else {
            togglePickerFilter('types', tp);
            return;
          }
          renderPickerFilterControls();
          renderPickerMonGrid();
        });
      });
    }
    typeWrap.querySelectorAll('[data-type]').forEach(btn => {
      const tp = btn.dataset.type;
      const isAct = tp === 'ALL' ? pickerFilterState.types.size === 0 : pickerFilterState.types.has(tp);
      btn.classList.toggle('active', isAct);
    });
  }

  // 4. Sync Sleep Type pills
  const sleepWrap = document.getElementById('team-picker-sleep-pills');
  if (sleepWrap) {
    sleepWrap.querySelectorAll('[data-sleep]').forEach(btn => {
      btn.classList.toggle('active', pickerFilterState.sleepTypes.has(btn.dataset.sleep));
    });
  }

  // 5. Sync Inline Drawer Toggle Buttons (Ingredients / Main Skills)
  document.querySelectorAll('#team-picker-extra-row .upf-drawer-toggle-btn').forEach(btn => {
    const cat = btn.dataset.drawer;
    const isOpen = pickerFilterState.activePopover === cat;
    const count = pickerFilterState[cat]?.size || 0;
    btn.classList.toggle('active', isOpen || count > 0);
    const badge = btn.querySelector('.pill-badge');
    if (badge) {
      badge.style.display = count > 0 ? 'inline-flex' : 'none';
      badge.textContent = String(count);
    }
  });

  // 6. Tags inline strip
  const tagGrid = document.getElementById('picker-filter-tag-grid');
  if (tagGrid) {
    const allRosterTags = new Set();
    (globalData || []).forEach(mon => parseMonTags(mon).forEach(t => allRosterTags.add(t)));
    if (allRosterTags.size === 0) {
      tagGrid.innerHTML = '';
    } else {
      tagGrid.innerHTML = [...allRosterTags].sort().map(t => {
        const active = pickerFilterState.tags.has(t);
        return `<button type="button" class="picker-text-filter-chip tag ${active ? 'active' : ''}" data-cat="tags" data-val="${escapeSafeText(t)}">#${escapeSafeText(t)}</button>`;
      }).join('');
      tagGrid.querySelectorAll('[data-cat="tags"]').forEach(btn => {
        btn.addEventListener('click', () => togglePickerFilter('tags', btn.dataset.val));
      });
    }
  }

  const resetBtn = document.getElementById('team-picker-filter-reset-btn');
  const queryVal = document.getElementById('team-picker-search')?.value?.trim() || '';
  const activeFilterCount = countActivePickerFilters();
  const hasAnyFilter = activeFilterCount > 0 || pickerState.favBerryOnly || queryVal.length > 0;
  if (resetBtn) {
    resetBtn.style.display = hasAnyFilter ? 'inline-flex' : 'none';
  }

  const filterToggleBtn = document.getElementById('team-picker-filter-toggle-btn');
  const filterBadge = document.getElementById('team-picker-filter-badge');
  const nonSpecFilterCount = (
    pickerFilterState.types.size +
    pickerFilterState.sleepTypes.size +
    pickerFilterState.ingredients.size +
    pickerFilterState.berries.size +
    pickerFilterState.skills.size +
    pickerFilterState.subskills.size +
    pickerFilterState.tags.size
  );
  if (filterToggleBtn) {
    filterToggleBtn.classList.toggle('active', nonSpecFilterCount > 0);
  }
  if (filterBadge) {
    filterBadge.style.display = nonSpecFilterCount > 0 ? 'inline-flex' : 'none';
    filterBadge.textContent = String(nonSpecFilterCount);
  }
}

function setupPickerModal() {
  const modal = document.getElementById('team-picker-modal');
  const closeBtn = document.getElementById('team-picker-close-btn');
  const clearSlotBtn = document.getElementById('team-picker-clear-slot-btn');
  const searchInput = document.getElementById('team-picker-search');
  const filterResetBtn = document.getElementById('team-picker-filter-reset-btn');
  const sortPillsWrap = document.getElementById('team-picker-sort-pills');
  const favBtn = document.getElementById('team-picker-fav-filter-btn');
  const pillsWrap = document.getElementById('team-picker-filter-pills');

  if (closeBtn && modal) {
    closeBtn.addEventListener('click', () => {
      pickerFilterState.activePopover = null;
      modal.style.display = 'none';
      if (activeExternalPickerConfig) {
        const cb = activeExternalPickerConfig.onClose;
        activeExternalPickerConfig = null;
        if (typeof cb === 'function') cb();
      }
    });
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        pickerFilterState.activePopover = null;
        modal.style.display = 'none';
        if (activeExternalPickerConfig) {
          const cb = activeExternalPickerConfig.onClose;
          activeExternalPickerConfig = null;
          if (typeof cb === 'function') cb();
        }
        return;
      }
      const ingPop = document.getElementById('team-picker-sort-ing-popover');
      if (pickerState.ingPopoverOpen && ingPop && !ingPop.contains(e.target)) {
        pickerState.ingPopoverOpen = false;
        renderPickerMonGrid();
      }
      const anchor = document.getElementById('team-picker-filter-anchor');
      if (pickerFilterState.activePopover && anchor && !anchor.contains(e.target)) {
        pickerFilterState.activePopover = null;
        renderPickerFilterControls();
      }
    });
  }

  if (clearSlotBtn) {
    clearSlotBtn.addEventListener('click', () => {
      if (activeExternalPickerConfig) {
        if (typeof activeExternalPickerConfig.onClearAll === 'function') {
          activeExternalPickerConfig.onClearAll();
        }
        const titleEl = document.getElementById('team-picker-title');
        if (titleEl && typeof activeExternalPickerConfig.title === 'function') {
          const cnt = (activeExternalPickerConfig.getSelectedIds?.() || []).length;
          titleEl.textContent = activeExternalPickerConfig.title(cnt);
        }
        renderPickerMonGrid();
        return;
      }
      if (activeSlotPickerIndex !== null && activeSlotPickerIndex >= 0 && activeSlotPickerIndex < 5) {
        if (!teamState.slots[activeSlotPickerIndex]) {
          teamState.slots[activeSlotPickerIndex] = { monNickname: null, monId: null, overrideLevel: null };
        }
        teamState.slots[activeSlotPickerIndex].monNickname = null;
        teamState.slots[activeSlotPickerIndex].monId = null;
        teamState.slots[activeSlotPickerIndex].overrideLevel = null;
        pickerFilterState.activePopover = null;
        saveTeamState();
        if (modal) modal.style.display = 'none';
        renderTeamAnalysisTab();
      }
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      renderPickerFilterControls();
      renderPickerMonGrid();
    });
  }

  // Unified inline filter bindings (Specialty, Quick Subskills, Sleep Type, Ingredients/Skills Drawer)
  const specWrap = document.getElementById('team-picker-spec-pills');
  if (specWrap) {
    specWrap.querySelectorAll('[data-spec]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sp = btn.dataset.spec;
        if (sp === 'ALL') {
          pickerFilterState.specialties.clear();
        } else {
          if (pickerFilterState.specialties.has(sp)) pickerFilterState.specialties.delete(sp);
          else { pickerFilterState.specialties.clear(); pickerFilterState.specialties.add(sp); }
        }
        renderPickerFilterControls();
        renderPickerMonGrid();
      });
    });
  }

  const subWrap = document.getElementById('team-picker-sub-pills');
  if (subWrap) {
    subWrap.querySelectorAll('[data-sub]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sb = btn.dataset.sub;
        if (sb === 'ALL') {
          pickerFilterState.subskills.clear();
        } else {
          if (pickerFilterState.subskills.has(sb)) pickerFilterState.subskills.delete(sb);
          else { pickerFilterState.subskills.clear(); pickerFilterState.subskills.add(sb); }
        }
        renderPickerFilterControls();
        renderPickerMonGrid();
      });
    });
  }

  const sleepWrap = document.getElementById('team-picker-sleep-pills');
  if (sleepWrap) {
    sleepWrap.querySelectorAll('[data-sleep]').forEach(btn => {
      btn.addEventListener('click', () => {
        togglePickerFilter('sleepTypes', btn.dataset.sleep);
      });
    });
  }

  document.querySelectorAll('#team-picker-extra-row .upf-drawer-toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cat = btn.dataset.drawer;
      pickerFilterState.activePopover = (pickerFilterState.activePopover === cat) ? null : cat;
      renderPickerFilterControls();
    });
  });

  if (filterResetBtn) {
    filterResetBtn.addEventListener('click', resetPickerFilters);
  }

  const filterToggleBtn = document.getElementById('team-picker-filter-toggle-btn');
  if (filterToggleBtn) {
    filterToggleBtn.addEventListener('click', () => {
      if (typeof window !== 'undefined' && typeof window.openFilterModal === 'function') {
        window.openFilterModal({
          title: 'Filter Slot Candidates',
          filters: pickerFilterState,
          onChange: () => {
            renderPickerFilterControls();
            renderPickerMonGrid();
          },
          onReset: () => {
            resetPickerFilters();
          }
        });
      }
    });
  }

  const sortDirBtn = document.getElementById('team-picker-sort-dir-btn');
  if (sortDirBtn) {
    sortDirBtn.addEventListener('click', () => {
      pickerState.sortDir = pickerState.sortDir === 'desc' ? 'asc' : 'desc';
      sortDirBtn.textContent = pickerState.sortDir === 'desc' ? 'Desc' : 'Asc';
      renderPickerMonGrid();
    });
  }

  if (sortPillsWrap) {
    sortPillsWrap.querySelectorAll('.picker-sort-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextSort = btn.dataset.sort || 'totalStr';
        if (nextSort === 'ingYield') {
          if (pickerState.sortKey === 'ingYield') {
            pickerState.ingPopoverOpen = !pickerState.ingPopoverOpen;
          } else {
            pickerState.sortKey = 'ingYield';
            pickerState.ingPopoverOpen = true;
          }
        } else {
          pickerState.sortKey = nextSort;
          pickerState.ingPopoverOpen = false;
        }
        sortPillsWrap.querySelectorAll('.picker-sort-btn').forEach(b => {
          b.classList.toggle('active', b.dataset.sort === pickerState.sortKey);
        });
        renderPickerMonGrid();
      });
    });
  }

  if (favBtn) {
    favBtn.addEventListener('click', () => {
      pickerState.favBerryOnly = !pickerState.favBerryOnly;
      favBtn.classList.toggle('active', pickerState.favBerryOnly);
      renderPickerFilterControls();
      renderPickerMonGrid();
    });
  }
}

function updatePickerContextHeader() {
  const isNeutral = Boolean(activeExternalPickerConfig && activeExternalPickerConfig.neutralBaseline);
  const ctxSpan = document.getElementById('team-picker-island-ctx');
  const favBtn = document.getElementById('team-picker-fav-btn');
  if (favBtn) {
    favBtn.style.display = isNeutral ? 'none' : '';
    if (isNeutral) pickerState.favBerryOnly = false;
  }
  if (isNeutral) {
    if (ctxSpan) {
      ctxSpan.innerHTML = `<span class="eval-baseline-note">Neutral Baseline (No Island / No Events)</span>`;
    }
    const mealCtxEl = document.getElementById('team-picker-meal-ctx');
    if (mealCtxEl) {
      mealCtxEl.style.display = 'none';
      mealCtxEl.innerHTML = '';
    }
    return;
  }
  const ov = activeExternalPickerConfig?.islandOverride || null;
  const baseCtx = resolveTeamIslandContext();
  const effIsland = ov?.island || teamState.island;
  const effBonus = ov?.areaBonus != null ? ov.areaBonus : teamState.areaBonus;
  const favBerries = ov?.favoriteBerries || baseCtx.favBerries;
  const expertSettings = ov ? ov.expertSettings : baseCtx.expertSettings;
  if (ctxSpan) {
    const berryIcons = favBerries.length > 0
      ? favBerries.map(b => {
        const isMain = !!(expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots) && expertSettings.mainBerry === b);
        const is24x = !!(expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots) && expertSettings.bonus === 'berry');
        const multLbl = is24x ? (isMain ? '2.4x Main' : '2.4x Sub') : (isMain ? '2.0x Main' : '2.0x Fav');
        return `<span style="display:inline-flex;align-items:center;gap:2px;" title="${b} (${multLbl})"><img src="assets/items/${slugify(b)}berry.png" style="width:14px;height:14px;vertical-align:middle;"></span>`;
      }).join(' ')
      : '<span style="color:#94a3b8;">None pinned</span>';
    ctxSpan.innerHTML = `${renderIcon('mapPin', { size: 13, className: 'w-3.5 h-3.5 icon-emerald' })} ${effIsland} (+${effBonus}% Bonus) &bull; Fav: ${berryIcons}`;
  }

  const mealCtxEl = document.getElementById('team-picker-meal-ctx');
  if (mealCtxEl) {
    const plannedMeals = getLivePlannedMealsSnapshot();
    const ingKeys = Object.keys(activeMealIngredients || {});
    if (plannedMeals.length > 0 || ingKeys.length > 0) {
      const mealPills = plannedMeals.map(m => {
        const slotLbl = m.slot === 1 ? 'B' : (m.slot === 2 ? 'L' : 'D');
        return `
          <span class="picker-meal-ctx-pill" title="${escapeSafeText(m.name)}">
            <span class="slot-prefix">${slotLbl}</span>
            <img src="assets/dishes/${m.image}" alt="" onerror="this.onerror=null; this.src='assets/recipes/${slugify(m.name)}.png'" />
            <span>${escapeSafeText(m.name)}</span>
          </span>
        `;
      }).join('');
      mealCtxEl.style.display = 'flex';
      mealCtxEl.innerHTML = `
        <span class="picker-meal-ctx-lbl">Meal Factored Into Strength:</span>
        <div class="picker-meal-ctx-list">${mealPills}</div>
      `;
    } else {
      mealCtxEl.style.display = 'none';
      mealCtxEl.innerHTML = '';
    }
  }
}

let activeExternalPickerConfig = null;

function openTeamPicker(slotIndex) {
  activeExternalPickerConfig = null;
  activeSlotPickerIndex = slotIndex;
  pickerFilterState.activePopover = null;
  pickerState.ingPopoverOpen = false;
  pickerState.filterDrawerOpen = false;
  const modal = document.getElementById('team-picker-modal');
  const title = document.getElementById('team-picker-title');
  const search = document.getElementById('team-picker-search');
  const clearSlotBtn = document.getElementById('team-picker-clear-slot-btn');

  if (title) {
    title.textContent = `Select Pokémon for Slot ${slotIndex + 1}`;
  }
  if (clearSlotBtn) {
    clearSlotBtn.textContent = 'Clear Slot';
    clearSlotBtn.style.display = '';
  }
  if (search) search.value = '';

  const sortPillsWrap = document.getElementById('team-picker-sort-pills');
  if (sortPillsWrap) {
    sortPillsWrap.querySelectorAll('.picker-sort-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.sort === (pickerState.sortKey || 'totalStr'));
    });
  }
  const sortDirBtn = document.getElementById('team-picker-sort-dir-btn');
  if (sortDirBtn) {
    sortDirBtn.textContent = pickerState.sortDir === 'asc' ? 'Asc' : 'Desc';
  }

  if (modal) modal.style.display = 'flex';
  try {
    updatePickerContextHeader();
    renderPickerFilterControls();
    renderPickerMonGrid();
  } catch (err) {
    console.error('[TeamPicker] Failed to render slot picker:', err);
  }
}

export function openSharedRosterPickerModal(config) {
  if (!config) return;
  activeExternalPickerConfig = config;
  activeSlotPickerIndex = null;
  pickerFilterState.activePopover = null;
  pickerState.ingPopoverOpen = false;
  pickerState.filterDrawerOpen = false;

  const modal = document.getElementById('team-picker-modal');
  const title = document.getElementById('team-picker-title');
  const search = document.getElementById('team-picker-search');
  const clearSlotBtn = document.getElementById('team-picker-clear-slot-btn');

  if (title) {
    const cnt = (config.getSelectedIds?.() || []).length;
    title.textContent = typeof config.title === 'function' ? config.title(cnt) : (config.title || 'Select Pokémon');
  }
  if (clearSlotBtn) {
    clearSlotBtn.textContent = 'Clear All';
    clearSlotBtn.style.display = typeof config.onClearAll === 'function' ? '' : 'none';
  }
  if (search) search.value = '';

  const sortPillsWrap = document.getElementById('team-picker-sort-pills');
  if (sortPillsWrap) {
    sortPillsWrap.querySelectorAll('.picker-sort-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.sort === (pickerState.sortKey || 'totalStr'));
    });
  }
  const sortDirBtn = document.getElementById('team-picker-sort-dir-btn');
  if (sortDirBtn) {
    sortDirBtn.textContent = pickerState.sortDir === 'asc' ? 'Asc' : 'Desc';
  }

  if (modal) modal.style.display = 'flex';
  try {
    updatePickerContextHeader();
    renderPickerFilterControls();
    renderPickerMonGrid();
  } catch (err) {
    console.error('[TeamPicker] Failed to render shared roster picker:', err);
  }
}
if (typeof window !== 'undefined') {
  window.openTeamPicker = openTeamPicker;
  window.openSharedRosterPickerModal = openSharedRosterPickerModal;
}

function renderPickerMonGrid() {
  const grid = document.getElementById('team-picker-grid');
  const searchInput = document.getElementById('team-picker-search');
  const countEl = document.getElementById('team-picker-count-label');
  if (!grid) return;
  grid.innerHTML = '';

  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const roster = globalData || [];

  const { favBerries, expertSettings } = resolveTeamIslandContext();
  const effectiveEventConfig = getEffectiveEventConfigForTab('teamAnalysis');
  const periodMult = teamState.period === 'weekly' ? 7 : 1;
  const hasMealFilterBoost = Boolean(activeMealIngredients && Object.keys(activeMealIngredients).length > 0);

  const currentSlotCfg = (activeSlotPickerIndex !== null && activeSlotPickerIndex >= 0 && activeSlotPickerIndex < 5)
    ? (teamState.slots?.[activeSlotPickerIndex] || null)
    : null;

  const extCfg = activeExternalPickerConfig;
  const extSelectedIds = extCfg ? (extCfg.getSelectedIds?.() || []) : [];

  // Collect Special Pokémon flags already occupying the other 4 slots (or currently pinned mons in Pin mode)
  const otherSlotSpecialFlags = [];
  if (extCfg && extCfg.checkSpecialLimit) {
    extSelectedIds.forEach(pid => {
      const pm = roster.find(m => m.id === pid);
      if (pm) {
        const sp = getVal(pm, 'Pokemon') || '';
        const sf = getSpecialFlag(sp, getPokemonStats(sp));
        if (sf > 0) otherSlotSpecialFlags.push(sf);
      }
    });
  } else if (!extCfg) {
    for (let sIdx = 0; sIdx < 5; sIdx++) {
      if (sIdx === activeSlotPickerIndex) continue;
      const sc = teamState.slots?.[sIdx];
      if (!sc || (!sc.monNickname && !sc.monId)) continue;
      const existingMon = roster.find(m =>
        (sc.monId && m.id && m.id === sc.monId) ||
        (sc.monNickname && ((getVal(m, 'Nickname') || getVal(m, 'Pokemon') || '').toString().trim().toLowerCase() === sc.monNickname.toLowerCase()))
      );
      if (existingMon) {
        const existingSpecies = getVal(existingMon, 'Pokemon') || '';
        const sf = getSpecialFlag(existingSpecies, getPokemonStats(existingSpecies));
        if (sf > 0) otherSlotSpecialFlags.push(sf);
      }
    }
  }

  // 1. Calculate production on active island + active meal plan + global event for each roster entry
  const computedList = roster.map(mon => {
    const nick = (getVal(mon, 'Nickname') || getVal(mon, 'Pokemon') || 'Mon').toString().trim();
    const species = getVal(mon, 'Pokemon') || '';
    const stats = getPokemonStats(species);
    if (!stats) return null;

    const actualLevel = parseInt(getVal(mon, 'Level') || mon.level) || 30;
    const activeBench = getBenchmarkLevel();
    let effLevel = actualLevel;
    if (!isCurrentBenchmark(activeBench)) {
      const benchTarget = activeBench === 'MAX' ? 100 : (parseInt(activeBench) || actualLevel);
      effLevel = benchTarget;
    }

    const nature = getVal(mon, 'Nature') || mon.nature || 'Hardy';
    let rawSubs = getVal(mon, 'Subskills') || mon.subskills || [];
    if (typeof rawSubs === 'string') {
      try { rawSubs = JSON.parse(rawSubs); } catch (e) { rawSubs = []; }
    }
    const unlockedSubs = [];
    const milestoneLevels = [10, 25, 50, 70, 80];
    const allMilestoneSubs = milestoneLevels.map(lvl => {
      const found = (Array.isArray(rawSubs) ? rawSubs : []).find(
        s => parseInt(s?.level) === lvl || (parseInt(s?.level) === 75 && lvl === 70) || (parseInt(s?.level) === 100 && lvl === 80)
      );
      const subName = found && found.name ? found.name : null;
      const unlocked = effLevel >= lvl;
      if (subName && unlocked) unlockedSubs.push({ level: lvl, name: subName });
      return { level: lvl, name: subName, unlocked };
    });

    const ingA = getVal(mon, 'Ingredient A') || mon.ingredients?.[0] || stats.ingredients.lvl1[0]?.name;
    const ingB = getVal(mon, 'Ingredient B') || mon.ingredients?.ing30 || (stats.ingredients.lvl30[0]?.name || ingA);
    const ingC = getVal(mon, 'Ingredient C') || mon.ingredients?.ing60 || (stats.ingredients.lvl60[0]?.name || ingB);
    const evos = parseInt(getVal(mon, 'Evolutions') || mon.evolutions) || 0;
    const seeds = parseInt(getVal(mon, 'Skill Seeds') || mon.skillSeeds) || 0;
    const customSkill = getVal(mon, 'Main Skill') || mon.mainSkill || mon.customSkill || null;

    const isNeutralPicker = Boolean(extCfg && extCfg.neutralBaseline);
    const isMinted = isMonMinted(mon);
    const effPickerEvCfg = isNeutralPicker
      ? (isMinted ? { rules: [], _isMinted: true } : null)
      : (effectiveEventConfig
          ? { ...effectiveEventConfig, _isMinted: isMinted }
          : (isMinted ? { rules: [], _isMinted: true } : null));
    const pickerFavBerries = isNeutralPicker ? [] : favBerries;
    const pickerAreaBonus = isNeutralPicker ? 0 : teamState.areaBonus;
    const pickerMealIngs = isNeutralPicker ? {} : activeMealIngredients;
    const pickerExpert = isNeutralPicker ? null : expertSettings;
    const prod = calcProduction(
      stats.name,
      effLevel,
      nature,
      unlockedSubs,
      ingB,
      ingC,
      evos,
      seeds,
      pickerFavBerries,
      pickerAreaBonus,
      isMaxSkillInvestment,
      pickerMealIngs,
      pickerExpert,
      effPickerEvCfg,
      customSkill,
      ingA
    );

    const isFav = pickerFavBerries.includes(stats.berry);
    const isMain24x = !!(isFav && pickerExpert && (pickerExpert.isExpertMode || pickerExpert.useExpertSlots) && pickerExpert.bonus === 'berry');
    const totalDailyIng = Object.values(prod.ingYields || {}).reduce((a, b) => a + b, 0);
    const matchesMeal = hasMealFilterBoost && (
      Boolean(activeMealIngredients[ingA]) ||
      (effLevel >= 30 && Boolean(activeMealIngredients[ingB])) ||
      (effLevel >= 60 && Boolean(activeMealIngredients[ingC]))
    );
    const monType = BERRY_SLEEP_TYPE_MAP[stats.berry] || BERRY_TO_TYPE[stats.berry] || '';
    const isExtSelected = extCfg ? extSelectedIds.some(x => String(x) === String(mon.id)) : false;
    const isSelectedInSlot = extCfg ? isExtSelected : Boolean(
      currentSlotCfg && (
        (currentSlotCfg.monId && mon.id && currentSlotCfg.monId === mon.id) ||
        (currentSlotCfg.monNickname && currentSlotCfg.monNickname.toLowerCase() === nick.toLowerCase())
      )
    );
    const specialFlag = getSpecialFlag(species, stats);
    const isSpecialBlocked = extCfg
      ? Boolean(extCfg.checkSpecialLimit && !isExtSelected && specialFlag > 0 && !isLegalSpecialTeam([...otherSlotSpecialFlags, specialFlag]))
      : (specialFlag > 0 && !isLegalSpecialTeam([...otherSlotSpecialFlags, specialFlag]));
    const isExtMaxBlocked = Boolean(extCfg && extCfg.maxSelected && !isExtSelected && extSelectedIds.length >= extCfg.maxSelected);

    return {
      mon,
      nick,
      species,
      dex: Number(stats.id || stats.dex || 9999),
      level: effLevel,
      actualLevel,
      nature,
      isMinted,
      stats,
      customSkill,
      specialFlag,
      isSpecialBlocked,
      isExtSelected,
      isExtMaxBlocked,
      berry: stats.berry,
      monType,
      allMilestoneSubs,
      isFav,
      isMain24x,
      matchesMeal,
      isSelectedInSlot,
      ingA,
      ingB,
      ingC,
      subskillNames: parseMonSubskillNames(mon),
      tagsList: parseMonTags(mon),
      skillLevel: prod.skillLevel,
      skillYields: prod.skillYields || [],
      ingYieldMap: prod.ingYields || {},
      ingBreakdown: prod.ingBreakdown || null,
      totalStr: Math.round((prod.totalStrength || 0) * periodMult),
      berryStr: Math.round((prod.dailyBerryStrength || 0) * periodMult),
      dailyBerries: (parseFloat(prod.totalBerries) || 0) * periodMult,
      ingYield: totalDailyIng * periodMult,
      ingStr: Math.round((prod.dailyIngredientStrength || 0) * periodMult),
      skillProcs: (parseFloat(prod.expectedSkills) || 0) * periodMult,
      skillStr: Math.round((prod.dailySkillStrength || 0) * periodMult)
    };
  }).filter(Boolean);

  // Determine effective specific-ingredient sort target (if any)
  let effectiveTargetIng = null;
  if (pickerState.sortTargetIng && pickerState.sortTargetIng !== 'all') {
    effectiveTargetIng = pickerState.sortTargetIng;
  } else if (pickerState.sortTargetIng !== 'all' && pickerFilterState.ingredients.size === 1) {
    effectiveTargetIng = [...pickerFilterState.ingredients][0];
  }

  // Render floating 4x5 Ingredient Sort Popover (Matches Visual Dashboard)
  const ingPop = document.getElementById('team-picker-sort-ing-popover');
  if (ingPop) {
    if (pickerState.sortKey === 'ingYield' && pickerState.ingPopoverOpen) {
      const allIngsSet = new Set();
      roster.forEach(mon => {
        ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach(k => {
          const v = getVal(mon, k);
          if (v) allIngsSet.add(v);
        });
      });
      const sortedIngs = [...allIngsSet].sort();
      ingPop.style.display = 'block';
      ingPop.innerHTML = `
        <div class="dash-ing-pop-hdr">
          <span>Sort by Ingredient Yield</span>
          <button type="button" class="dash-ing-pop-all ${!effectiveTargetIng ? 'active' : ''}" data-ing="all">All Ingredients</button>
        </div>
        <div class="dash-ing-pop-grid">
          ${sortedIngs.map(ing => `
            <button type="button" class="dash-ing-pop-item ${effectiveTargetIng === ing ? 'active' : ''}" data-ing="${escapeSafeText(ing)}" title="${escapeSafeText(ing)}">
              <img src="assets/ingredients/${slugify(ing)}.png" alt="${escapeSafeText(ing)}" />
            </button>
          `).join('')}
        </div>
      `;
      ingPop.querySelectorAll('[data-ing]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          pickerState.sortTargetIng = btn.dataset.ing === 'all' ? 'all' : btn.dataset.ing;
          pickerState.ingPopoverOpen = false;
          renderPickerMonGrid();
        });
      });
    } else {
      ingPop.style.display = 'none';
      ingPop.innerHTML = '';
    }
  }

  // 2. Filter across Multi-Factor Popover Filters, Favorite Berry & All-Factor Text Search
  let filtered = computedList.filter(item => {
    if (pickerState.favBerryOnly && !item.isFav) {
      return false;
    }

    if (!matchesMultiFactorFilters(item.mon, pickerFilterState)) {
      return false;
    }

    if (query) {
      const q = query.toLowerCase().trim();
      const mainSkill = item.stats.main_skill || '';

      let effectKeywords = [];
      const cleanSkill = mainSkill.split('(')[0].trim();
      const skillEntry = MAIN_SKILLS_DB[cleanSkill]?.[0] || MAIN_SKILLS_DB[mainSkill]?.[0];
      if (skillEntry && skillEntry.components) {
        skillEntry.components.forEach(c => {
          if (c.metric_type === 'energy') effectKeywords.push('energy', 'heal', 'e4e', 'recovery', 'stamina');
          if (c.metric_type === 'berries') effectKeywords.push('berry', 'burst', 'extra berry', 'berries');
          if (c.metric_type === 'item_proc') effectKeywords.push('extra help', 'helpful', 'helper boost', 'tick');
          if (c.metric_type === 'pot_size' || c.metric_type === 'pot_expansion') effectKeywords.push('pot', 'cooking power', 'pot expand', 'pot expansion');
          if (c.metric_type === 'tasty_chance' || c.metric_type === 'extra_tasty_chance' || c.metric_type === 'crit_chance') effectKeywords.push('tasty', 'crit', 'extra tasty', 'tasty chance');
          if (c.metric_type === 'dream_shards') effectKeywords.push('shard', 'dream shards');
          if (c.metric_type === 'ingredients') effectKeywords.push('ingredient magnet', 'ing magnet');
        });
      }

      const subKeywords = item.subskillNames.map(sn => {
        const ab = Object.entries(SUBSKILL_FILTER_ABBREVS).find(([full]) => full.toLowerCase() === sn)?.[1] || '';
        return `${sn} ${ab}`;
      }).join(' ');
      const tagKeywords = item.tagsList.map(t => `${t} #${t}`).join(' ');
      const favKeyword = item.isFav ? 'favorite fav' : '';

      const text = `${item.nick} ${item.species} ${item.stats.specialty} ${item.stats.sleep_type || ''} ${item.monType} ${item.berry} ${item.nature} ${item.ingA} ${item.ingB} ${item.ingC} ${mainSkill} ${effectKeywords.join(' ')} ${subKeywords} ${tagKeywords} ${favKeyword}`.toLowerCase();
      if (!text.includes(q)) return false;
    }

    return true;
  });

  // 3. Sort (7 Visual Dashboard Modes + Asc/Desc; optionally float pinned/excluded items to top)
  const dirMul = pickerState.sortDir === 'asc' ? -1 : 1;
  const floatSelected = Boolean(extCfg && extCfg.floatSelectedFirst);
  filtered.sort((a, b) => {
    if (floatSelected && a.isExtSelected !== b.isExtSelected) {
      return a.isExtSelected ? -1 : 1;
    }
    let cmp = 0;
    switch (pickerState.sortKey) {
      case 'berryStr':
        cmp = b.berryStr - a.berryStr;
        break;
      case 'ingYield': {
        if (effectiveTargetIng) {
          const aSpec = ((a.ingYieldMap && a.ingYieldMap[effectiveTargetIng]) || 0) * periodMult;
          const bSpec = ((b.ingYieldMap && b.ingYieldMap[effectiveTargetIng]) || 0) * periodMult;
          if (bSpec !== aSpec) { cmp = bSpec - aSpec; break; }
        }
        cmp = b.ingYield - a.ingYield;
        break;
      }
      case 'skillProcs':
        cmp = b.skillProcs - a.skillProcs;
        break;
      case 'level':
        cmp = b.level - a.level;
        break;
      case 'dex':
        cmp = a.dex - b.dex;
        return pickerState.sortDir === 'asc' ? -cmp : cmp;
      case 'species':
        cmp = (a.nick || a.species).localeCompare(b.nick || b.species);
        return pickerState.sortDir === 'asc' ? -cmp : cmp;
      case 'totalStr':
      default:
        cmp = b.totalStr - a.totalStr;
        break;
    }
    return cmp * dirMul;
  });

  if (countEl) {
    countEl.textContent = `${filtered.length} / ${computedList.length} Pokémon`;
  }

  if (filtered.length === 0) {
    grid.innerHTML = `<div style="grid-column: 1 / -1; text-align:center; padding:32px 14px; color:var(--text-muted); font-size:0.84rem; font-weight:600;">No Pokémon match your search or selected filters.</div>`;
    return;
  }

  // 4. Render Unified Box/Roster-Style Cards (2-Column Grid Desktop, 1-Column Stack Mobile)
  const pUnit = teamState.period === 'weekly' ? '/wk' : '/d';
  const strHeaderLbl = teamState.period === 'weekly' ? 'WEEKLY STR' : 'DAILY STR';
  filtered.forEach(item => {
    const sprite = getSpriteFromMonData(item.mon);
    const matchA = Boolean(activeMealIngredients && activeMealIngredients[item.ingA]);
    const matchB = Boolean(item.level >= 30 && activeMealIngredients && activeMealIngredients[item.ingB]);
    const matchC = Boolean(item.level >= 60 && activeMealIngredients && activeMealIngredients[item.ingC]);

    const subChipsHtml = item.allMilestoneSubs.map(s => {
      if (!s.name) {
        return `<span class="mob-sub-badge mob-sub-white locked" title="Lv.${s.level}: Empty">--</span>`;
      }
      const info = getSubskillBadgeInfo(s.name);
      const mobCls = info.cls === 'sub-gold' ? 'mob-sub-gold' : (info.cls === 'sub-silver' ? 'mob-sub-silver' : 'mob-sub-white');
      return `<span class="mob-sub-badge ${mobCls} ${s.unlocked ? '' : 'locked'}" title="Lv.${s.level}: ${escapeSafeText(info.fullName)} (${s.unlocked ? 'Unlocked' : 'Locked'})">${escapeSafeText(info.acronym)}</span>`;
    }).join('');

    const natEffect = NATURE_STAT_EFFECTS[item.nature] || { up: '', down: '' };
    const natTooltip = item.isMinted
      ? `Neutralizing Mint Applied — ${item.nature} treated as Neutral (1.0x)`
      : (natEffect.up ? `${item.nature} (+${natEffect.up}, -${natEffect.down})` : `${item.nature} (Neutral)`);
    const natHtml = item.isMinted
      ? `<span class="ta-nature-pill is-minted" title="${escapeSafeText(natTooltip)}"><img src="${MINT_ICON_PATH}" class="mint-badge-ico" alt="Minted" />${escapeSafeText(item.nature)}</span>`
      : `<span class="ta-nature-pill" title="${escapeSafeText(natTooltip)}">${escapeSafeText(item.nature)}</span>`;

    const ingSlotChainHtml = `
      <div class="picker-dash-ing-slots">
        <span class="ta-ing-sub-item ${matchA ? 'meal-matched-circle' : ''}" title="Lv.1: ${escapeSafeText(item.ingA)}">
          <img src="assets/ingredients/${slugify(item.ingA)}.png" alt="${escapeSafeText(item.ingA)}" />
        </span>
        <span class="ta-ing-sub-item ${matchB ? 'meal-matched-circle' : ''} ${item.level < 30 ? 'locked' : ''}" title="Lv.30: ${escapeSafeText(item.ingB)}">
          <img src="assets/ingredients/${slugify(item.ingB)}.png" alt="${escapeSafeText(item.ingB)}" />
        </span>
        <span class="ta-ing-sub-item ${matchC ? 'meal-matched-circle' : ''} ${item.level < 60 ? 'locked' : ''}" title="Lv.60: ${escapeSafeText(item.ingC)}">
          <img src="assets/ingredients/${slugify(item.ingC)}.png" alt="${escapeSafeText(item.ingC)}" />
        </span>
      </div>
    `;

    const ingEntries = Object.entries(item.ingYieldMap || {}).filter(([, amt]) => amt > 0.01);
    const mobIngPillsHtml = ingEntries.length > 0
      ? ingEntries.map(([iName, amt]) => {
        const isMatched = Boolean(activeMealIngredients && activeMealIngredients[iName]);
        const scaledAmt = amt * periodMult;
        return `
          <span class="mob-ing-mini-pill ${isMatched ? 'matched' : ''}" title="${escapeSafeText(iName)}: ${scaledAmt.toFixed(1)}${pUnit}">
            <img src="assets/ingredients/${slugify(iName)}.png" class="w-[18px] h-[18px] inline object-contain" alt="${escapeSafeText(iName)}" onerror="this.style.display='none'" />
            <strong>${scaledAmt.toFixed(1)}</strong>
          </span>
        `;
      }).join('')
      : `<span style="color:var(--text-muted); font-size:0.75rem;">---</span>`;

    const displaySkillName = item.customSkill || item.stats.main_skill || 'Main Skill';
    const cleanSkillDisplay = displaySkillName.split('(')[0].trim() || displaySkillName;
    const skillIconPath = getMainSkillIconPath(displaySkillName) || 'assets/icons/120px-Sleep_Skill_Charge_Strength_S.png';
    const skillYieldHtml = (item.skillYields || []).slice(0, 2).map(sy => {
      let fmt = String(sy.formatted || '').replace(/<br\s*\/?>/gi, ' · ');
      if (periodMult === 7) fmt = fmt.replace(/\/day/g, '/wk');
      return `<span class="box-skill-yield-item picker-card-skill-yield">${fmt}</span>`;
    }).join('<span class="text-gray-300" style="margin:0 4px;">&middot;</span>');

    const bPct = item.totalStr > 0 ? Math.min(100, (item.berryStr / item.totalStr) * 100) : 0;
    const iPct = item.totalStr > 0 ? Math.min(100, (item.ingStr / item.totalStr) * 100) : 0;
    const sPct = item.totalStr > 0 ? Math.max(0, 100 - bPct - iPct) : 0;

    const statusBadge = extCfg
      ? (item.isExtSelected
        ? `<span class="picker-status-pill ${extCfg.mode === 'exclude' ? 'excluded' : 'pinned'}">${extCfg.mode === 'exclude' ? 'EXCLUDED' : 'PINNED'}</span>`
        : (item.isSpecialBlocked
          ? `<span class="picker-status-pill blocked" title="Only 1 Special Pokemon allowed per team (except Latios + Latias Eon Duo)">Special Limit</span>`
          : (item.isExtMaxBlocked ? `<span class="picker-status-pill blocked">Max ${extCfg.maxSelected}</span>` : '')))
      : (item.isSelectedInSlot
        ? `<span class="picker-status-pill in-slot">In Slot</span>`
        : (item.isSpecialBlocked ? `<span class="picker-status-pill blocked" title="Only 1 Special Pokemon allowed per team (except Latios + Latias Eon Duo)">Special Limit</span>` : ''));
    const speciesSub = item.nick.toLowerCase() !== item.species.toLowerCase()
      ? `<span class="mob-card-species">${escapeSafeText(item.species)}</span>`
      : '';
    const lvlBadgeHtml = item.level !== item.actualLevel
      ? `<span class="mob-card-lvl-badge" style="color:#2563eb;">Lv.${item.actualLevel}&rarr;${item.level}</span>`
      : `<span class="mob-card-lvl-badge">Lv.${item.level}</span>`;

    const isCardBlocked = item.isSpecialBlocked || item.isExtMaxBlocked;
    const selectThisMon = () => {
      if (isCardBlocked) return;
      if (extCfg) {
        if (typeof extCfg.onToggle === 'function') {
          extCfg.onToggle(item.mon.id, item.mon);
        }
        if (extCfg.closeOnSelect) {
          const pickerModal = document.getElementById('team-picker-modal');
          if (pickerModal) pickerModal.style.display = 'none';
          const cb = extCfg.onClose;
          activeExternalPickerConfig = null;
          if (typeof cb === 'function') cb();
          return;
        }
        const titleEl = document.getElementById('team-picker-title');
        if (titleEl && typeof extCfg.title === 'function') {
          const cnt = (extCfg.getSelectedIds?.() || []).length;
          titleEl.textContent = extCfg.title(cnt);
        }
        renderPickerMonGrid();
        return;
      }
      if (activeSlotPickerIndex !== null && activeSlotPickerIndex >= 0 && activeSlotPickerIndex < 5) {
        if (!teamState.slots[activeSlotPickerIndex]) {
          teamState.slots[activeSlotPickerIndex] = { monNickname: null, monId: null, overrideLevel: null };
        }
        teamState.slots[activeSlotPickerIndex].monNickname = item.nick;
        teamState.slots[activeSlotPickerIndex].monId = item.mon.id || null;
        pickerFilterState.activePopover = null;
        pickerState.ingPopoverOpen = false;
        pickerState.filterDrawerOpen = false;
        saveTeamState();
        const pickerModal = document.getElementById('team-picker-modal');
        if (pickerModal) pickerModal.style.display = 'none';
        const fModal = document.getElementById('team-picker-filter-modal');
        if (fModal) fModal.style.display = 'none';
        renderTeamAnalysisTab();
      }
    };

    const card = document.createElement('div');
    const extCardCls = extCfg && item.isExtSelected
      ? (extCfg.mode === 'exclude' ? 'is-excluded-mon' : 'is-pinned-mon')
      : (!extCfg && item.isSelectedInSlot ? 'is-active-slot-mon' : '');
    card.className = `mob-roster-card picker-roster-card ${item.isFav ? 'mob-fav-card' : ''} ${extCardCls} ${isCardBlocked ? 'is-special-blocked' : ''}`;
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', isCardBlocked ? '-1' : '0');
    if (item.isSpecialBlocked) {
      card.setAttribute('aria-disabled', 'true');
      card.title = 'Special Pokemon Limit: Only 1 Special Pokemon allowed per team (except Latios + Latias Eon Duo).';
    } else if (item.isExtMaxBlocked) {
      card.setAttribute('aria-disabled', 'true');
      card.title = `Maximum ${extCfg.maxSelected} pinned Pokémon reached.`;
    }

    card.innerHTML = `
      <!-- Header Row: Sprite, Identity, Status Pill -->
      <div class="mob-card-top">
        <div class="mob-card-sprite-wrap">
          <img src="${sprite}" class="mob-card-sprite" alt="${escapeSafeText(item.species)}" onerror="this.onerror=null; this.src='assets/pokemon/default.png'" />
        </div>
        <div class="mob-card-ident">
          <div class="mob-card-title-row">
            <strong class="mob-card-nick">${escapeSafeText(item.nick)}</strong>
            ${speciesSub}
            ${statusBadge}
          </div>
          <div class="mob-card-meta-row">
            ${lvlBadgeHtml}
            ${ingSlotChainHtml}
            ${natHtml}
          </div>
          <div class="mob-card-subs-row">
            ${subChipsHtml}
          </div>
        </div>
      </div>

      <!-- 3-Column Mid Stats Grid: Berry | Ingredients | Total Strength -->
      <div class="mob-card-mid-grid">
        <div class="mob-mid-cell mob-mid-berry">
          <div class="mob-mid-header">
            <img src="assets/berries/${slugify(item.berry)}.png" class="w-[22px] h-[22px] inline object-contain ${item.isFav ? 'fav-berry-icon-glow' : ''}" alt="${escapeSafeText(item.berry)}" onerror="this.onerror=null; this.src='assets/items/${slugify(item.berry)}berry.png'" />
            <strong>${item.dailyBerries.toFixed(1)}${pUnit}</strong>
            ${item.isFav ? `<span class="mob-fav-mini">${item.isMain24x ? '2.4x' : 'Fav'}</span>` : ''}
          </div>
          <div class="mob-mid-val-row">
            <strong class="mob-mid-sub" style="color:#16a34a;">+${item.berryStr.toLocaleString()} Str</strong>
          </div>
        </div>

        <div class="mob-mid-cell mob-mid-ings-col">
          <div class="mob-mid-ings">
            ${mobIngPillsHtml}
          </div>
          <div class="mob-mid-val-row">
            <strong class="mob-mid-sub" style="color:#d97706;">+${item.ingStr.toLocaleString()} Str</strong>
          </div>
        </div>

        <div class="mob-mid-cell mob-mid-str-col">
          <span class="mob-card-str-label">${strHeaderLbl}</span>
          <strong class="mob-card-str-val">${item.totalStr.toLocaleString()} Str</strong>
          <div class="picker-dash-gauge" title="Berry ${bPct.toFixed(0)}% | Ing ${iPct.toFixed(0)}% | Skill ${sPct.toFixed(0)}%">
            <span style="width:${bPct}%; background:#16a34a;"></span>
            <span style="width:${iPct}%; background:#f97316;"></span>
            <span style="width:${sPct}%; background:#3b82f6;"></span>
          </div>
        </div>
      </div>

      <!-- Bottom Full-Width Main Skill Strip -->
      <div class="main-skill-container w-full bg-gray-50 rounded-lg p-2 mt-2 border border-gray-100 text-left">
        <div class="flex items-center justify-between text-xs font-bold text-gray-800 mb-0.5">
          <div class="flex items-center gap-1.5" style="min-width:0;">
            <img src="${skillIconPath}" class="vd-skill-hdr-icon" alt="" onerror="this.style.display='none'" />
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeSafeText(cleanSkillDisplay)} (Lv.${item.skillLevel})</span>
          </div>
          <span class="text-blue-600" style="white-space:nowrap;">${item.skillProcs.toFixed(2)} procs${pUnit}</span>
        </div>
        ${skillYieldHtml ? `<div class="picker-card-skill-row">${skillYieldHtml}</div>` : ''}
      </div>
    `;

    card.addEventListener('click', selectThisMon);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectThisMon();
      }
    });
    grid.appendChild(card);
  });
}

function buildMobileTeamSlotHTML({
  slotIndex, member, cfg, stats, sprite, berryName, berrySlug, berryCount, isFav,
  subHTML, ingChainHTML, eventBadgesHtml, dp, sp, pSuffix, vis, skillIconUrl,
  specAccentCls = 'ta-spec-skill', isSlotDetailsOpen = false,
  berryModHtml = '', ingModHtml = '', skillModHtml = '', freqModHtml = ''
}) {
  const isMobMinted = isMonMinted(cfg.mon);
  const mobNatureHtml = isMobMinted
    ? `<span class="ta-nature-pill is-minted" title="Neutralizing Mint Applied — ${escapeSafeText(cfg.nature)} treated as Neutral"><img src="${MINT_ICON_PATH}" class="mint-badge-ico" alt="Minted" />${escapeSafeText(cfg.nature)}</span>`
    : `<span class="ta-nature-pill">${escapeSafeText(cfg.nature)}</span>`;

  const showSpeciesSub = cfg.nickname && stats.name && cfg.nickname.trim().toLowerCase() !== stats.name.trim().toLowerCase();

  return `
    <div class="ta-mob-card-inner ta-modern-inner">
      <!-- 1. Modern Hero Identity Header -->
      <div class="ta-hero-top">
        <div class="ta-hero-meta-bar">
          <span class="ta-slot-num-pill">#${slotIndex + 1}</span>
          <div class="ta-icon-actions-row ta-slot-actions-row">
            <button type="button" class="ta-icon-act-btn edit team-edit-btn" data-mon-id="${escapeSafeText(cfg.mon?.id || '')}" title="Edit ${escapeSafeText(cfg.nickname)}" aria-label="Edit">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
            </button>
            <button type="button" class="ta-icon-act-btn swap team-swap-btn" data-slot="${slotIndex}" title="Swap Pokémon" aria-label="Swap">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
            </button>
            <button type="button" class="ta-icon-act-btn danger team-clear-btn" data-slot="${slotIndex}" title="Clear Slot ${slotIndex + 1}" aria-label="Clear">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>

        <div class="ta-hero-ident">
          <div class="ta-avatar-frame ${specAccentCls}">
            <img src="${sprite}" alt="${escapeSafeText(cfg.nickname)}" onerror="this.onerror=null; this.src='assets/pokemon/default.png'" />
          </div>
          <div class="ta-hero-text">
            <strong class="ta-hero-nick">${escapeSafeText(cfg.nickname)}</strong>
            ${showSpeciesSub ? `<span class="ta-hero-species">${escapeSafeText(stats.name)}</span>` : ''}
            <div class="ta-hero-badges-row">
              <span class="ta-lv-pill ${member.level !== cfg.actualLevel ? 'is-bench' : ''}">${member.level !== cfg.actualLevel ? `Lv.${cfg.actualLevel}&rarr;${member.level}` : `Lv.${member.level}`}</span>
              ${mobNatureHtml}
            </div>
          </div>
        </div>

        <div class="ta-loadout-strip">
          <span class="team-header-berry-badge ${isFav ? 'fav-berry-glow' : ''}" title="${berryName} Berry (x${berryCount}/help)">
            <img src="assets/berries/${berrySlug}.png" class="w-4 h-4 inline ${isFav ? 'fav-berry-icon-glow' : ''}" alt="${berryName}" />
            <span>x${berryCount}</span>
          </span>
          ${ingChainHTML}
        </div>

        ${eventBadgesHtml}
        <div class="ta-sub-grid-5">${subHTML}</div>
      </div>

      <!-- 2. Borderless Hero Strength KPI + Split Bar -->
      ${vis.totalStrength ? `
        <div class="ta-kpi-surface">
          <div class="ta-kpi-top">
            <span class="ta-kpi-lbl">Output</span>
            <span class="ta-kpi-val">
              <img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-str-icon" alt="Str" />+${member.totalStrength.toLocaleString()}<span class="ta-kpi-unit">${pSuffix}</span>
            </span>
          </div>
          <div class="ta-kpi-split-bar" title="Berry: ${member.berryPct.toFixed(0)}% | Ing: ${member.ingPct.toFixed(0)}% | Skill: ${member.skillPct.toFixed(0)}%">
            <div style="flex: 0 0 ${member.berryPct}%; background:#16a34a;"></div>
            <div style="flex: 0 0 ${member.ingPct}%; background:#f97316;"></div>
            <div style="flex: 0 0 ${member.skillPct}%; background:#3b82f6;"></div>
          </div>
          <div class="ta-kpi-ratio-row">
            <span class="r-b">${member.berryPct.toFixed(0)}% Berry</span>
            <span class="r-i">${member.ingPct.toFixed(0)}% Ing</span>
            <span class="r-s">${member.skillPct.toFixed(0)}% Skill</span>
          </div>
        </div>
      ` : ''}

      <!-- 3. Unified Hairline Production List -->
      ${(vis.berryStats || vis.ingredientStats || vis.skillStats) ? `
        <div class="ta-prod-list">
          ${vis.berryStats ? `
            <div class="ta-prod-row ta-prod-berry ${isFav ? 'is-fav' : ''}">
              <div class="ta-prod-row-left">
                <img src="assets/berries/${berrySlug}.png" class="ta-prod-ico ${isFav ? 'fav-berry-icon-glow' : ''}" alt="${berryName}" onerror="this.style.display='none'" />
                <span class="ta-prod-qty">${member.dailyBerries}${pSuffix}</span>
                ${berryModHtml}
              </div>
              <span class="ta-prod-val val-berry">+${member.berryStrength.toLocaleString()}</span>
            </div>
          ` : ''}

          ${vis.ingredientStats ? `
            <div class="ta-prod-row ta-prod-ing">
              <div class="ta-prod-ing-top">
                <div class="ta-prod-row-left">
                  <img src="assets/icons/Ingredient Icon.webp" class="spec-badge-icon spec-ing spec-size-xs" alt="" />
                  <span class="ta-prod-qty">${dp.ingredient.count}${pSuffix}</span>
                  ${ingModHtml}
                </div>
                <span class="ta-prod-val val-ing">+${member.ingStrength.toLocaleString()}</span>
              </div>
              <div class="ta-prod-ing-chips">
                ${(member.ingYields || []).length > 0 ? member.ingYields.map(ing => {
      const isMatched = Boolean(activeMealIngredients && activeMealIngredients[ing.name]);
      return `
                  <span class="ta-prod-ing-chip ${isMatched ? 'meal-matched-glow' : ''}" title="${ing.name}: ${ing.amount.toFixed(1)}${pSuffix}">
                    <img src="assets/ingredients/${slugify(ing.name)}.png" alt="${ing.name}" onerror="this.style.display='none'" />
                    <strong>${ing.amount.toFixed(1)}</strong>
                  </span>
                `;
    }).join('') : '<span class="ta-prod-empty">0.0</span>'}
              </div>
            </div>
          ` : ''}

          ${vis.skillStats ? `
            <div class="ta-prod-row ta-prod-skill">
              <div class="ta-prod-skill-top">
                <div class="ta-prod-row-left" style="min-width:0;">
                  <img src="${skillIconUrl}" class="ta-prod-ico" alt="" />
                  <strong class="ta-prod-skill-name">${escapeSafeText(sp.skillName)}</strong>
                </div>
                <span class="ta-prod-skill-meta">Lv.${sp.skillLevel} &middot; ${sp.procsCount}/d ${skillModHtml}</span>
              </div>
              <div class="ta-prod-skill-chips">
                ${sp.baseSkillChipsHtml || `<span class="rx-val-chip str"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="w-3.5 h-3.5 inline mr-0.5" alt="Str" />+${(member.skillStrength || 0).toLocaleString()}</span>`}
              </div>
              ${sp.berryBurstStripHtml ? `<div class="rx-berry-burst-strip">${sp.berryBurstStripHtml}</div>` : ''}
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- 4. Collapsible Deep-Dive Details Drawer -->
      ${(sp.incomingChipsHtml || vis.frequencyInventory || vis.energyMultiplier) ? `
        <div class="ta-card-details-wrap ${isSlotDetailsOpen ? 'is-open' : ''}">
          <button type="button" class="ta-card-details-toggle" data-slot="${slotIndex}" aria-expanded="${isSlotDetailsOpen ? 'true' : 'false'}">
            <span>${isSlotDetailsOpen ? 'Hide Details' : 'Freq, Energy & Support'}</span>
            <span class="ta-details-mini-summary">${member.frequencyFormatted} &middot; ${member.energySpeedText || (Number(member.energyMultiplier || 1).toFixed(2) + 'x')}</span>
            <svg class="ta-details-chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="ta-card-details-body" style="${isSlotDetailsOpen ? '' : 'display:none;'}">
            ${sp.incomingChipsHtml ? `
              <div class="rx-synergy-attribution-panel">
                <div class="ta-synergy-section-hdr">TEAM SUPPORT</div>
                <div class="ta-synergy-chips-wrap">${sp.incomingChipsHtml}</div>
              </div>
            ` : ''}
            ${(vis.frequencyInventory || vis.energyMultiplier) ? `
              <div class="team-metric-block freq-pack-block">
                <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.7rem; line-height:1.2;">
                  <div><span style="color:var(--text-muted);">Freq:</span> <strong>${member.frequencyFormatted}</strong> ${freqModHtml}</div>
                  <div><span style="color:var(--text-muted);">Pack:</span> <strong>${member.inventory} (~${member.timeToFullPackFormatted})</strong></div>
                </div>
                <div class="team-energy-band-row">
                  <span class="team-energy-pill ${member.energyMultiplier >= 2.2 ? 'band-peak' : (member.energyMultiplier >= 1.8 ? 'band-high' : 'band-normal')}">
                    <img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-chip-icon" alt="Energy" />
                    <strong>${member.energySpeedText || (Number(member.energyMultiplier || 1).toFixed(2) + 'x')}</strong>
                    <span class="energy-tier-sep">&middot;</span>
                    <span class="energy-tier-lbl">${escapeSafeText(member.energyShortTier || (teamState.forceMaxEnergy ? 'Max' : '81%+'))}</span>
                  </span>
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      ` : ''}

      <!-- 5. Slim Team Share Footer -->
      <div class="ta-share-slim">
        <div class="ta-share-slim-row">
          <span>Share</span>
          <strong>${(member.teamSharePct || 0).toFixed(1)}%</strong>
        </div>
        <div class="team-share-bar-track">
          <div class="team-share-bar-fill" style="width: ${Math.min(100, Math.max(0, member.teamSharePct || 0))}%;"></div>
        </div>
      </div>
    </div>
  `;
}

export function renderTeamAnalysisTab() {
  const container = document.getElementById('team-slots-grid');
  if (!container) return;

  // 1. Resolve slots against active roster (or inline custom sandbox mon)
  const resolvedSlots = teamState.slots.map(s => {
    if (!s || (!s.monNickname && !s.monId && !s.customMon)) return null;
    const mon = s.customMon || (globalData || []).find(m => {
      if (s.monId && m.id === s.monId) return true;
      const n = (getVal(m, 'Nickname') || getVal(m, 'Pokemon') || '').toString().trim();
      return s.monNickname && n.toLowerCase() === s.monNickname.toLowerCase();
    });
    return mon ? { mon, overrideLevel: s.overrideLevel } : null;
  });

  // 2. Resolve island, custom pinned favorite berries & Expert 2.4x/2.0x settings
  const { favBerries, expertSettings } = resolveTeamIslandContext();
  updateTeamIslandTriggerCard();

  // Update Island Berries preview in control bar
  const berriesSlot = document.getElementById('team-island-berries-preview');
  if (berriesSlot) {
    berriesSlot.innerHTML = favBerries.length > 0
      ? favBerries.map(b => {
        const isMain = !!(expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots) && expertSettings.mainBerry === b);
        const is24x = !!(expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots) && expertSettings.bonus === 'berry');
        const multLbl = is24x ? (isMain ? '2.4x Main Fav' : '2.4x Sub Fav') : (isMain ? '2.0x Main Fav' : '2.0x Fav');
        return `<span style="display:inline-flex;align-items:center;gap:1px;" title="${b} Berry (${multLbl})">${isMain ? '<span style="font-size:0.68rem;">Main</span>' : ''}<img src="assets/items/${slugify(b)}berry.png" style="width:20px; height:20px; vertical-align:middle;"></span>`;
      }).join(' ')
      : `<span style="font-size:0.72rem; color:#94a3b8;">None</span>`;
  }

  // 3. Run cross-team simulation with active Event Bonus & Weekly Planner rules
  const currentBench = getBenchmarkLevel();
  teamState.benchmarkLevel = currentBench;
  syncGlobalControlVisuals();
  const simResult = simulateTeam(resolvedSlots, {
    island: teamState.island,
    favoriteBerries: favBerries,
    areaBonus: teamState.areaBonus,
    isMaxSkillInvestment,
    activeMealIngredients,
    expertSettings,
    period: teamState.period,
    benchmarkLevel: currentBench,
    eventConfig: getEffectiveEventConfigForTab('teamAnalysis'),
    sleepSwapMode: teamState.sleepSwapMode,
    morningTriggerBank: teamState.morningTriggerBank,
    forceMaxEnergy: teamState.forceMaxEnergy,
    basePotSize: teamState.basePotSize || 87,
    category: teamState.dishCategory || 'ALL'
  });

  // Sync active session preview & strength
  lastTeamSimResult = simResult;
  syncDetailsToggleButtonUI();
  syncActiveSessionFromState(simResult);
  saveTeamState();
  renderTeamSessionsStrip();

  // 4. Render 5-Column Cards & Mobile 5-Slot Quick Selector Bar
  container.innerHTML = '';
  const mobCtxPill = document.getElementById('team-mobile-ctx-pill');
  if (mobCtxPill) {
    const islandArt = TEAM_ISLAND_ART_MAP[teamState.island] || 'assets/Islands/Greengrass_Isle.png';
    const mobBerriesHtml = (favBerries || []).map(b => {
      const isMain = !!(expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots) && expertSettings.mainBerry === b);
      const roleCls = (expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots)) ? (isMain ? 'main-fav' : 'sub-fav') : '';
      return `<span class="island-berry-pill-clean icon-only ${roleCls}" title="${b} Berry"><img src="assets/items/${slugify(b)}berry.png" class="island-berry-icon-mini" alt="${b}" onerror="this.onerror=null; this.src='assets/berries/${slugify(b)}.png'"></span>`;
    }).join('');
    const expBonusKey = (expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots)) ? (expertSettings.bonus || 'none') : 'none';
    const expMap = {
      berry: { icon: 'assets/icons/Berry Icon.webp', cls: 'spec-berry', txt: '2.4x', tip: 'Expert Berry Bonus (2.4x)' },
      ingredient: { icon: 'assets/icons/Ingredient Icon.webp', cls: 'spec-ing', txt: '+1/+2', tip: 'Expert Ingredient Bonus (+1/+2)' },
      skill: { icon: 'assets/icons/Skill Icon.webp', cls: 'spec-skill', txt: '1.25x', tip: 'Expert Skill Bonus (1.25x)' }
    };
    const expBadge = expMap[expBonusKey]
      ? `<span class="mob-expert-bonus-pill" title="${expMap[expBonusKey].tip}"><img src="${expMap[expBonusKey].icon}" class="spec-badge-icon ${expMap[expBonusKey].cls} spec-size-xs" alt="" /><span>${expMap[expBonusKey].txt}</span></span>`
      : '';
    mobCtxPill.innerHTML = `
      <img src="${islandArt}" class="opt-mob-island-thumb" alt="" onerror="this.style.display='none'"/>
      <span class="mob-ctx-island-name">${teamState.island}${teamState.areaBonus ? ` (+${teamState.areaBonus}%)` : ''}</span>
      <span class="mob-island-berries-inline">${mobBerriesHtml}${expBadge}</span>
      <svg class="mob-island-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
    `;
  }

  const mobSlotBar = document.getElementById('team-mobile-slot-bar');
  if (mobSlotBar) {
    mobSlotBar.innerHTML = '';
    for (let sIdx = 0; sIdx < 5; sIdx++) {
      const m = simResult.members[sIdx];
      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.className = `team-mob-slot-btn ${sIdx === activeMobileCarouselSlot ? 'active' : ''}`;
      if (m) {
        const spUrl = getSpriteFromMonData(m.config.mon);
        sBtn.innerHTML = `
          <span class="mob-slot-idx">S${sIdx + 1}</span>
          <img src="${spUrl}" class="mob-slot-mini-sprite" alt="${m.config.nickname}" onerror="this.onerror=null; this.src='assets/pokemon/default.png'" />
          <span class="mob-slot-mini-name">${m.config.nickname}</span>
        `;
      } else {
        sBtn.innerHTML = `
          <span class="mob-slot-idx">S${sIdx + 1}</span>
          <span class="mob-slot-empty-plus">+</span>
          <span class="mob-slot-mini-name">Slot ${sIdx + 1}</span>
        `;
      }
      sBtn.addEventListener('click', () => {
        activeMobileCarouselSlot = sIdx;
        mobSlotBar.querySelectorAll('.team-mob-slot-btn').forEach((b, j) => b.classList.toggle('active', j === sIdx));
        const cards = container.querySelectorAll('.team-member-col-card');
        if (cards[sIdx]) {
          cards[sIdx].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
        if (!m) {
          openTeamPicker(sIdx);
        }
      });
      mobSlotBar.appendChild(sBtn);
    }
  }

  const vis = teamState.sectionVisibility;

  for (let i = 0; i < 5; i++) {
    const member = simResult.members[i];
    const slotData = teamState.slots[i];
    const card = document.createElement('div');
    card.className = 'team-member-col-card';
    card.dataset.slotIndex = i;

    if (!member) {
      // Empty Slot — Consistent Evaluator-style Load from Box + Custom Build buttons
      card.innerHTML = `
        <div class="team-col-header empty-header unified-empty-slot">
          <span class="empty-slot-label">SLOT ${i + 1}</span>
          <div class="empty-slot-actions">
            <button type="button" class="secondary-btn comp-ws-btn empty-slot-act-btn" data-act="load-box" data-slot="${i}" title="Import an existing Pokémon from your Box">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>Load from Box</span>
            </button>
            <button type="button" class="secondary-btn comp-ws-btn empty-slot-act-btn" data-act="custom-build" data-slot="${i}" title="Test a custom Pokémon that is not in your Box">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>Custom Build</span>
            </button>
          </div>
        </div>
      `;
      card.querySelector('[data-act="load-box"]').addEventListener('click', (e) => {
        e.stopPropagation();
        openTeamPicker(i);
      });
      card.querySelector('[data-act="custom-build"]').addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof window.openAddMonModalForSandbox === 'function') {
          window.openAddMonModalForSandbox({
            title: `Custom Pokémon for Slot ${i + 1}`,
            initialData: null,
            onSave: (mon) => {
              if (!mon) return;
              teamState.slots[i] = {
                monNickname: mon.Nickname || mon.Pokemon || 'Custom',
                monId: null,
                customMon: { ...mon, id: `ta_custom_${Date.now()}_${i}` },
                overrideLevel: null
              };
              saveTeamState();
              renderTeamAnalysisTab();
            }
          });
        }
      });
      container.appendChild(card);
      continue;
    }

    const cfg = member.config;
    const stats = cfg.stats;
    const specLower = String(stats.specialty || '').toLowerCase();
    const specAccentCls = specLower.includes('berry') ? 'ta-spec-berry'
      : (specLower.includes('ing') ? 'ta-spec-ingredient'
        : (specLower.includes('all') ? 'ta-spec-all' : 'ta-spec-skill'));
    card.classList.add('ta-modern-card', specAccentCls);
    const isSlotDetailsOpen = !!teamState.detailsExpanded || expandedDetailSlots.has(i);
    const sprite = getSpriteFromMonData(cfg.mon);
    const berryName = stats.berry || 'Sitrus';
    const berrySlug = slugify(berryName);
    const berryCount = member.berryPerHelp || (stats.specialty === 'Berries' ? 2 : 1) + (member.hasBFS ? 1 : 0);
    const isFav = member.isFavorite;

    // Render all 5 milestone subskill slots (Lv. 10, 25, 50, 70, 80) in Visual Dashboard badge style
    const milestoneSlots = member.config.allSubskills || [10, 25, 50, 70, 80].map(lvl => {
      const found = cfg.subskills.find(s => s.level === lvl);
      return { level: lvl, name: found ? found.name : null, unlocked: member.level >= lvl };
    });

    const subHTML = milestoneSlots.map(s => {
      if (!s.name) {
        return `<span class="ta-dash-sub-badge sub-locked" title="Lv.${s.level}: Empty">--</span>`;
      }
      const info = getSubskillBadgeInfo(s.name);
      const isUnlocked = s.unlocked;
      const chipClass = isUnlocked ? info.cls : 'sub-locked';
      return `<span class="ta-dash-sub-badge ${chipClass}" title="Lv.${s.level}: ${info.fullName} (${isUnlocked ? 'Active' : 'Locked until Lv.' + s.level})">${info.acronym}</span>`;
    }).join('');

    // Resolve drop counts for Ingredient A (Lv.1), B (Lv.30), C (Lv.60)
    const getIngDropCount = (lvlKey, ingName) => {
      const pool = stats?.ingredients?.[lvlKey];
      if (Array.isArray(pool)) {
        const hit = pool.find(x => x.name === ingName);
        if (hit && hit.count) return hit.count;
        if (pool[0] && pool[0].count) return pool[0].count;
      }
      return '';
    };
    const cntA = getIngDropCount('lvl1', cfg.ingA);
    const cntB = getIngDropCount('lvl30', cfg.ingB);
    const cntC = getIngDropCount('lvl60', cfg.ingC);

    // Ingredient preview chain (A, B, C) with compact subscript drop counts & circular top-half meal-match highlight ONLY
    const matchA = Boolean(activeMealIngredients && activeMealIngredients[cfg.ingA]);
    const matchB = Boolean(member.level >= 30 && activeMealIngredients && activeMealIngredients[cfg.ingB]);
    const matchC = Boolean(member.level >= 60 && activeMealIngredients && activeMealIngredients[cfg.ingC]);
    const ingChainHTML = `
      <div class="ta-ing-sub-chain">
        <span class="ta-ing-sub-item ${matchA ? 'meal-matched-circle' : ''}" title="Lv.1: ${cfg.ingA} x${cntA}${matchA ? ' (Active Meal Match!)' : ''}">
          <img src="assets/ingredients/${slugify(cfg.ingA)}.png" alt="${cfg.ingA}" /><sub>${cntA}</sub>
        </span>
        <span class="ta-ing-sub-item ${matchB ? 'meal-matched-circle' : ''} ${member.level < 30 ? 'locked' : ''}" title="Lv.30: ${cfg.ingB} x${cntB}${matchB ? ' (Active Meal Match!)' : ''}">
          <img src="assets/ingredients/${slugify(cfg.ingB)}.png" alt="${cfg.ingB}" /><sub>${cntB}</sub>
        </span>
        <span class="ta-ing-sub-item ${matchC ? 'meal-matched-circle' : ''} ${member.level < 60 ? 'locked' : ''}" title="Lv.60: ${cfg.ingC} x${cntC}${matchC ? ' (Active Meal Match!)' : ''}">
          <img src="assets/ingredients/${slugify(cfg.ingC)}.png" alt="${cfg.ingC}" /><sub>${cntC}</sub>
        </span>
      </div>
    `;

    const berryMultiplier = member.berryMultiplier || (isFav ? 2.0 : 1.0);
    const hasEventBadges = Array.isArray(member.eventBadges) && member.eventBadges.length > 0;
    const isExpActive = !!(expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots));
    const isCyanExp = (teamState.island || '').toLowerCase().includes('cyan');
    const evBadgesList = hasEventBadges ? member.eventBadges : [];
    const berryModParts = [];
    if (isFav) {
      const is24x = isExpActive && expertSettings.bonus === 'berry';
      berryModParts.push(`<span class="inline-mod-tag mod-berry" title="Favored Berry (${is24x ? '2.4x Expert' : '2.0x'})">${is24x ? '2.4x' : '2.0x'}</span>`);
    }
    const ingModParts = [];
    if (isExpActive && expertSettings.bonus === 'ingredient' && isFav) {
      ingModParts.push(`<span class="inline-mod-tag mod-ing" title="Expert Ingredient Bonus (+1/+2)">+1/+2</span>`);
    }
    const skillModParts = [];
    if (isExpActive && expertSettings.bonus === 'skill' && isFav) {
      skillModParts.push(`<span class="inline-mod-tag mod-skill" title="Expert Skill Trigger Bonus (1.25x)">1.25x</span>`);
    }
    if (isExpActive && member.isMainFav) {
      skillModParts.push(`<span class="inline-mod-tag mod-skill" title="Expert Main Berry: +1 Main Skill Lv">+1 Lv</span>`);
    }
    const freqModParts = [];
    if (isExpActive && member.isMainFav) {
      const spdPct = isCyanExp ? '+20%' : '+10%';
      freqModParts.push(`<span class="inline-mod-tag mod-spd-pos" title="Expert Main Berry Speed Boost (${spdPct})">${spdPct}</span>`);
    } else if (isExpActive && !isFav) {
      const penPct = isCyanExp ? '-35%' : '-15%';
      freqModParts.push(`<span class="inline-mod-tag mod-spd-neg" title="Expert Non-Favored Speed Penalty (${penPct})">${penPct}</span>`);
    }
    evBadgesList.forEach(b => {
      const txt = String(b.text || '');
      const lo = txt.toLowerCase();
      if (lo.includes('ing')) ingModParts.push(`<span class="inline-mod-tag mod-ing" title="${b.title || txt}">${txt}</span>`);
      else if (lo.includes('proc') || lo.includes('skill') || lo.includes('lv')) skillModParts.push(`<span class="inline-mod-tag mod-skill" title="${b.title || txt}">${txt}</span>`);
      else if (lo.includes('spd') || lo.includes('freq') || lo.includes('help')) freqModParts.push(`<span class="inline-mod-tag mod-spd-pos" title="${b.title || txt}">${txt}</span>`);
      else if (lo.includes('berry')) berryModParts.push(`<span class="inline-mod-tag mod-berry" title="${b.title || txt}">${txt}</span>`);
    });
    const berryModHtml = berryModParts.join('');
    const ingModHtml = ingModParts.join('');
    const skillModHtml = skillModParts.join('');
    const freqModHtml = freqModParts.join('');
    const eventBadgesHtml = '';

    const skillBoostHtml = member.rawSkillLevelBoost > 0
      ? `<span class="skill-boost-pill" title="Base Lv. ${member.unboostedSkillLevel} +${member.rawSkillLevelBoost} Event Boost (strictly capped at natural max Lv. ${member.maxSkillLevel})">[Boosted +${member.rawSkillLevelBoost}]</span>`
      : '';

    if (hasEventBadges) {
      card.classList.add('has-event-buffs');
    }

    const dp = member.directProduction || {
      berry: { count: member.dailyBerries, strength: member.berryStrength, berryName, berryImg: `assets/berries/${berrySlug}.png` },
      ingredient: { count: (member.ingYields || []).reduce((a, b) => a + b.amount, 0).toFixed(1), strength: member.ingStrength, yields: member.ingYields || [] },
      skill: { procs: member.expectedSkills, directStrength: member.skillStrength, personalHeal: 0 }
    };
    const pSuffix = teamState.period === 'weekly' ? '/wk' : '/d';
    const sp = member.skillSynergyPanel || {
      skillName: member.skillName,
      skillLevel: member.skillLevel,
      procsCount: member.expectedSkills,
      procsText: `${member.expectedSkills} procs`,
      triggerRateText: '0.0%',
      helpsPerProcBadge: '',
      baseSkillChipsHtml: `<span class="rx-val-chip str">+${(member.skillStrength || 0).toLocaleString()} Str</span>`,
      berryBurstStripHtml: '',
      incomingChipsHtml: ''
    };

    const skillIconUrl = getMainSkillIconPath(sp.skillName);

    const isCardMinted = isMonMinted(cfg.mon);
    const deskNatureHtml = isCardMinted
      ? `<span class="ta-nature-pill is-minted" title="Neutralizing Mint Applied — ${escapeSafeText(cfg.nature)} treated as Neutral (1.0x)"><img src="${MINT_ICON_PATH}" class="mint-badge-ico" alt="Minted" />${escapeSafeText(cfg.nature)}</span>`
      : `<span class="ta-nature-pill">${escapeSafeText(cfg.nature)}</span>`;

    const showSpeciesSub = cfg.nickname && stats.name && cfg.nickname.trim().toLowerCase() !== stats.name.trim().toLowerCase();
    const deskCardHtml = `
      <div class="ta-desk-card-inner ta-modern-inner">
        <!-- 1. Modern Hero Identity Header -->
        <div class="ta-hero-top">
          <div class="ta-hero-meta-bar">
            <span class="ta-slot-num-pill">#${i + 1}</span>
            <div class="ta-icon-actions-row ta-slot-actions-row">
              <button type="button" class="ta-icon-act-btn edit team-edit-btn" data-mon-id="${escapeSafeText(cfg.mon?.id || '')}" title="Edit ${escapeSafeText(cfg.nickname)}" aria-label="Edit">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              </button>
              <button type="button" class="ta-icon-act-btn swap team-swap-btn" data-slot="${i}" title="Swap Pokémon in Slot ${i + 1}" aria-label="Swap">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
              </button>
              <button type="button" class="ta-icon-act-btn danger team-clear-btn" data-slot="${i}" title="Clear Slot ${i + 1}" aria-label="Clear">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>

          <div class="ta-hero-ident">
            <div class="ta-avatar-frame ${specAccentCls}">
              <img src="${sprite}" alt="${escapeSafeText(cfg.nickname)}" onerror="this.onerror=null; this.src='assets/pokemon/default.png'">
            </div>
            <div class="ta-hero-text">
              <strong class="ta-hero-nick" title="${escapeSafeText(cfg.nickname)}">${escapeSafeText(cfg.nickname)}</strong>
              ${showSpeciesSub ? `<span class="ta-hero-species">${escapeSafeText(stats.name)}</span>` : ''}
              <div class="ta-hero-badges-row">
                <span class="ta-lv-pill ${member.level !== cfg.actualLevel ? 'is-bench' : ''}">${member.level !== cfg.actualLevel ? `Lv.${cfg.actualLevel}&rarr;${member.level}` : `Lv.${member.level}`}</span>
                ${deskNatureHtml}
              </div>
            </div>
          </div>

          <div class="ta-loadout-strip">
            <span class="team-header-berry-badge ${isFav ? 'fav-berry-glow' : ''}" title="${berryName} Berry (x${berryCount}/help)${isFav ? ` - Island Favorite (${berryMultiplier.toFixed(1)}x)!` : ''}">
              <img src="assets/berries/${berrySlug}.png" class="w-4 h-4 inline ${isFav ? 'fav-berry-icon-glow' : ''}" alt="${berryName}">
              <span>x${berryCount}</span>
            </span>
            ${ingChainHTML}
          </div>

          ${eventBadgesHtml}
          <div class="ta-sub-grid-5">
            ${subHTML}
          </div>
        </div>

        <!-- 2. Borderless Hero Strength KPI + Proportional Split Bar -->
        ${vis.totalStrength ? `
          <div class="ta-kpi-surface">
            <div class="ta-kpi-top">
              <span class="ta-kpi-lbl">Output</span>
              <span class="ta-kpi-val">
                <img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-str-icon" alt="Str" />+${member.totalStrength.toLocaleString()}<span class="ta-kpi-unit">${pSuffix}</span>
              </span>
            </div>
            <div class="ta-kpi-split-bar" title="Berry: ${member.berryPct.toFixed(1)}% | Ing: ${member.ingPct.toFixed(1)}% | Skill: ${member.skillPct.toFixed(1)}%">
              <div style="flex: 0 0 ${member.berryPct}%; background:#16a34a;"></div>
              <div style="flex: 0 0 ${member.ingPct}%; background:#f97316;"></div>
              <div style="flex: 0 0 ${member.skillPct}%; background:#3b82f6;"></div>
            </div>
            <div class="ta-kpi-ratio-row">
              <span class="r-b">${member.berryPct.toFixed(0)}% Berry</span>
              <span class="r-i">${member.ingPct.toFixed(0)}% Ing</span>
              <span class="r-s">${member.skillPct.toFixed(0)}% Skill</span>
            </div>
          </div>
        ` : ''}

        <!-- 3. Unified Hairline Production List (Berry / Ingredients / Main Skill) -->
        ${(vis.berryStats || vis.ingredientStats || vis.skillStats) ? `
          <div class="ta-prod-list">
            ${vis.berryStats ? `
              <div class="ta-prod-row ta-prod-berry ${isFav ? 'is-fav' : ''}">
                <div class="ta-prod-row-left">
                  <img src="assets/berries/${berrySlug}.png" class="ta-prod-ico ${isFav ? 'fav-berry-icon-glow' : ''}" alt="${berryName}" onerror="this.style.display='none'" />
                  <span class="ta-prod-qty">${member.dailyBerries}${pSuffix}</span>
                  ${berryModHtml}
                </div>
                <span class="ta-prod-val val-berry">+${member.berryStrength.toLocaleString()}</span>
              </div>
            ` : ''}

            ${vis.ingredientStats ? `
              <div class="ta-prod-row ta-prod-ing">
                <div class="ta-prod-ing-top">
                  <div class="ta-prod-row-left">
                    <img src="assets/icons/Ingredient Icon.webp" class="spec-badge-icon spec-ing spec-size-xs" alt="" />
                    <span class="ta-prod-qty">${dp.ingredient.count}${pSuffix}</span>
                    ${ingModHtml}
                  </div>
                  <span class="ta-prod-val val-ing">+${member.ingStrength.toLocaleString()}</span>
                </div>
                <div class="ta-prod-ing-chips">
                  ${member.ingYields.length > 0 ? member.ingYields.map(ing => {
      const isMatched = Boolean(activeMealIngredients && activeMealIngredients[ing.name]);
      return `
                    <span class="ta-prod-ing-chip ${isMatched ? 'meal-matched-glow' : ''}" title="${ing.name}: ${ing.amount.toFixed(1)}${pSuffix}${isMatched ? ' (Active Meal Match!)' : ''}">
                      <img src="assets/ingredients/${slugify(ing.name)}.png" alt="${ing.name}" onerror="this.style.display='none'" />
                      <strong>${ing.amount.toFixed(1)}</strong>
                    </span>
                  `;
    }).join('') : '<span class="ta-prod-empty">0.0</span>'}
                </div>
              </div>
            ` : ''}

            ${vis.skillStats ? `
              <div class="ta-prod-row ta-prod-skill">
                <div class="ta-prod-skill-top">
                  <div class="ta-prod-row-left" style="min-width:0;">
                    <img src="${skillIconUrl}" class="ta-prod-ico" alt="" />
                    <strong class="ta-prod-skill-name" title="${escapeSafeText(sp.skillName)}">${escapeSafeText(sp.skillName)}</strong>
                  </div>
                  <span class="ta-prod-skill-meta">Lv.${sp.skillLevel} &middot; ${sp.procsCount}/d ${skillModHtml}</span>
                </div>
                <div class="ta-prod-skill-chips">
                  ${sp.baseSkillChipsHtml || `<span class="rx-val-chip str"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="w-3.5 h-3.5 inline mr-0.5" alt="Str" />+${(member.skillStrength || 0).toLocaleString()}</span>`}
                </div>
                ${sp.berryBurstStripHtml ? `<div class="rx-berry-burst-strip">${sp.berryBurstStripHtml}</div>` : ''}
              </div>
            ` : ''}
          </div>
        ` : ''}

        <!-- 4. Collapsible Deep-Dive Details Drawer (Team Support + Freq / Pack / Energy) -->
        ${(sp.incomingChipsHtml || vis.frequencyInventory || vis.energyMultiplier) ? `
          <div class="ta-card-details-wrap ${isSlotDetailsOpen ? 'is-open' : ''}">
            <button type="button" class="ta-card-details-toggle" data-slot="${i}" aria-expanded="${isSlotDetailsOpen ? 'true' : 'false'}">
              <span>${isSlotDetailsOpen ? 'Hide Details' : 'Freq, Energy & Support'}</span>
              <span class="ta-details-mini-summary">${member.frequencyFormatted} &middot; ${member.energySpeedText || (Number(member.energyMultiplier || 1).toFixed(2) + 'x')}</span>
              <svg class="ta-details-chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <div class="ta-card-details-body" style="${isSlotDetailsOpen ? '' : 'display:none;'}">
              ${sp.incomingChipsHtml ? `
                <div class="rx-synergy-attribution-panel">
                  <div class="ta-synergy-section-hdr">TEAM SUPPORT</div>
                  <div class="ta-synergy-chips-wrap">${sp.incomingChipsHtml}</div>
                </div>
              ` : ''}
              ${(vis.frequencyInventory || vis.energyMultiplier) ? `
                <div class="team-metric-block freq-pack-block">
                  <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.68rem; line-height:1.2;">
                    <div>
                      <span style="color:#64748b;">Freq:</span> <strong style="color:#0f172a;">${member.frequencyFormatted}</strong> ${freqModHtml}
                      <span style="color:#94a3b8; font-size:0.62rem;">(${member.helpsPerDay}${pSuffix})</span>
                    </div>
                    <div title="Carry Limit: ${member.inventory} | Time to Full Pack: ~${member.timeToFullPackFormatted}">
                      <span style="color:#64748b;">Pack:</span> <strong style="color:#b45309;">${member.inventory} (~${member.timeToFullPackFormatted})</strong>
                    </div>
                  </div>
                  <div class="team-energy-band-row" title="${escapeSafeText(member.teamEnergyStatus || (member.energyMultiplier + 'x Speed'))}">
                    <span class="team-energy-pill ${member.energyMultiplier >= 2.2 ? 'band-peak' : (member.energyMultiplier >= 1.8 ? 'band-high' : 'band-normal')}">
                      <img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-chip-icon" alt="Energy" />
                      <strong>${member.energySpeedText || (Number(member.energyMultiplier || 1).toFixed(2) + 'x')}</strong>
                      <span class="energy-tier-sep">&middot;</span>
                      ${renderIcon('activity', { size: 11, className: 'energy-tier-icon' })}
                      <span class="energy-tier-lbl">${escapeSafeText(member.energyShortTier || (teamState.forceMaxEnergy ? 'Max' : '81%+'))}</span>
                    </span>
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        ` : ''}

        <!-- 5. Slim Anchored Team Share Footer -->
        <div class="ta-share-slim" title="Team Contribution Share: ${(member.teamSharePct || 0).toFixed(1)}% of total team output">
          <div class="ta-share-slim-row">
            <span>Share</span>
            <strong>${(member.teamSharePct || 0).toFixed(1)}%</strong>
          </div>
          <div class="team-share-bar-track">
            <div class="team-share-bar-fill" style="width: ${Math.min(100, Math.max(0, member.teamSharePct || 0))}%;"></div>
          </div>
        </div>
      </div>
    `;

    const mobCardHtml = buildMobileTeamSlotHTML({
      slotIndex: i, member, cfg, stats, sprite, berryName, berrySlug, berryCount, isFav,
      subHTML, ingChainHTML, eventBadgesHtml, dp, sp, pSuffix, vis, skillIconUrl,
      specAccentCls, isSlotDetailsOpen, berryModHtml, ingModHtml, skillModHtml, freqModHtml
    });

    card.innerHTML = deskCardHtml + mobCardHtml;
    card.querySelectorAll('.team-swap-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openTeamPicker(i);
      });
    });
    card.querySelectorAll('.team-edit-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const curSlot = teamState.slots[i];
        if (curSlot && curSlot.customMon && typeof window.openAddMonModalForSandbox === 'function') {
          window.openAddMonModalForSandbox({
            title: `Edit Custom Pokémon (Slot ${i + 1})`,
            initialData: curSlot.customMon,
            onSave: (updated) => {
              if (!updated) return;
              teamState.slots[i] = {
                ...curSlot,
                monNickname: updated.Nickname || updated.Pokemon || 'Custom',
                customMon: { ...updated, id: curSlot.customMon.id || `ta_custom_${Date.now()}_${i}` }
              };
              saveTeamState();
              renderTeamAnalysisTab();
            }
          });
          return;
        }
        const monId = btn.dataset.monId;
        if (monId && typeof window.openEditMonModal === 'function') {
          window.openEditMonModal(monId);
        }
      });
    });
    card.querySelectorAll('.ta-card-details-toggle').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const wrap = btn.closest('.ta-card-details-wrap');
        const bodyEl = wrap ? wrap.querySelector('.ta-card-details-body') : null;
        if (!wrap || !bodyEl) return;
        const willOpen = !wrap.classList.contains('is-open');
        wrap.classList.toggle('is-open', willOpen);
        bodyEl.style.display = willOpen ? '' : 'none';
        btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        const lblSpan = btn.querySelector('span');
        if (lblSpan) lblSpan.textContent = willOpen ? 'Hide Details' : 'Freq, Energy & Support';
        if (willOpen) expandedDetailSlots.add(i);
        else expandedDetailSlots.delete(i);
      });
    });
    card.querySelectorAll('.team-clear-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sIdx = parseInt(btn.dataset.slot, 10);
        if (!Number.isNaN(sIdx) && sIdx >= 0 && sIdx < 5) {
          teamState.slots[sIdx] = { monNickname: null, monId: null, overrideLevel: null };
          saveTeamState();
          renderTeamAnalysisTab();
        }
      });
    });
    container.appendChild(card);
  }

  // 5. Update Inline Team Aggregate Summary Card
  updateTeamAggregateDock(simResult);
}

/**
 * Loads the 5 members of an optimized team directly into the active team slots
 * (kept for backwards compatibility - delegates to loadTeamIntoSandbox without switching tabs)
 */
export function loadOptimizedTeamIntoSlots(members) {
  if (!Array.isArray(members)) return;
  applyMembersToSandboxSlots(members);
  saveTeamState();
  renderTeamAnalysisTab();
}

function applyMembersToSandboxSlots(members) {
  for (let i = 0; i < 5; i++) {
    const raw = members[i];
    if (typeof raw === 'string' || typeof raw === 'number') {
      const strId = String(raw);
      const found = (globalData || []).find(m =>
        String(m.id || '') === strId ||
        String(getVal(m, 'Nickname') || '').toLowerCase() === strId.toLowerCase() ||
        String(getVal(m, 'Pokemon') || '').toLowerCase() === strId.toLowerCase()
      );
      if (found) {
        teamState.slots[i] = {
          monNickname: getVal(found, 'Nickname') || getVal(found, 'Pokemon'),
          monId: found.id || null,
          overrideLevel: null
        };
      } else {
        teamState.slots[i] = { monNickname: strId, monId: strId, overrideLevel: null };
      }
      continue;
    }
    const mon = raw?.rawMon || raw;
    if (mon) {
      teamState.slots[i] = {
        monNickname: getVal(mon, 'Nickname') || getVal(mon, 'Pokemon'),
        monId: mon.id || null,
        overrideLevel: null
      };
    } else {
      teamState.slots[i] = { monNickname: null, monId: null, overrideLevel: null };
    }
  }
}

export function loadGeneratedTeamIntoAnalysis(teamPokemonIds, extraSettings = null) {
  return loadTeamIntoSandbox(teamPokemonIds, extraSettings);
}

/**
 * loadTeamIntoSandbox(teamResult, extraSettings)
 * 1. Preserves the currently active Team Analysis session untouched
 * 2. Creates a BRAND-NEW saved Team Session named after the generated team & island
 * 3. Copies all 5 Pokemon + exact optimizer configurations (island, area bonus, expert bonus,
 *    pot size, dish category, benchmark level, Good Camp, Max Skill Seeds, and energy toggles)
 * 4. Switches to the Team Analysis tab and renders the new session immediately
 */
export function loadTeamIntoSandbox(teamResult, extraSettings = null) {
  const members = Array.isArray(teamResult) ? teamResult : (teamResult && teamResult.members);
  if (!Array.isArray(members) || members.length === 0) {
    console.warn('[loadTeamIntoSandbox] No members to load', teamResult);
    return false;
  }

  ensureTeamSessionsInitialized();
  syncActiveSessionFromState();

  const st = extraSettings || ((!Array.isArray(teamResult) && teamResult && teamResult.settings) ? teamResult.settings : null);

  // Build unique descriptive session name (e.g. "Auto #1: Cyan Beach")
  const islandShort = (st?.island || teamState.island || 'Greengrass Isle')
    .replace(' Isle', '').replace(' Hollow', '').replace(' Tundra', '').replace(' Lakeside', '')
    .replace('Old Gold Power Plant', 'OGPP');
  const rankTag = st?.sessionName || (st?.rankLabel ? `Auto ${st.rankLabel}: ${islandShort}` : `Auto Team: ${islandShort}`);
  let finalName = rankTag;
  let suffix = 2;
  const existingNames = new Set((teamState.sessions || []).map(s => (s.name || '').toLowerCase()));
  while (existingNames.has(finalName.toLowerCase())) {
    finalName = `${rankTag} (${suffix++})`;
  }

  const newId = `session_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const newSession = {
    id: newId,
    name: finalName,
    island: (st?.island && ISLAND_DB[st.island]) ? st.island : (teamState.island || 'Greengrass Isle'),
    areaBonus: (st?.areaBonus !== undefined && Number.isFinite(Number(st.areaBonus)))
      ? Math.max(0, Math.min(95, Number(st.areaBonus)))
      : (teamState.areaBonus || 0),
    basePotSize: (st?.basePotSize !== undefined && Number.isFinite(Number(st.basePotSize)))
      ? Math.max(21, Math.min(87, Number(st.basePotSize)))
      : Math.max(21, Math.min(87, Number(teamState.basePotSize) || 87)),
    dishCategory: st?.dishCategory || teamState.dishCategory || 'ALL',
    expertBonus: st?.expertBonus || teamState.expertBonus || 'none',
    slots: [
      { monNickname: null, monId: null, overrideLevel: null },
      { monNickname: null, monId: null, overrideLevel: null },
      { monNickname: null, monId: null, overrideLevel: null },
      { monNickname: null, monId: null, overrideLevel: null },
      { monNickname: null, monId: null, overrideLevel: null }
    ],
    forceMaxEnergy: st?.forceMaxEnergy !== undefined ? !!st.forceMaxEnergy : !!teamState.forceMaxEnergy,
    morningTriggerBank: st?.morningTriggerBank !== undefined ? !!st.morningTriggerBank : !!teamState.morningTriggerBank,
    sleepSwapMode: st?.enforceBedtimeEnergy !== undefined ? !!st.enforceBedtimeEnergy : !!teamState.sleepSwapMode,
    eventConfig: st?.eventConfig
      ? JSON.parse(JSON.stringify(st.eventConfig))
      : JSON.parse(JSON.stringify(teamState.eventConfig || createDefaultEventConfig())),
    plannedMeals: Array.isArray(st?.plannedMeals) ? [...st.plannedMeals] : [],
    dailyIngredients: [],
    lastDailyStrength: 0,
    lastWeeklyStrength: 0,
    memberPreviews: [null, null, null, null, null]
  };

  teamState.sessions.push(newSession);
  teamState.activeSessionId = newId;

  // Apply 5 Pokemon members & all exact optimizer settings to active state
  applyMembersToSandboxSlots(members);

  teamState.island = newSession.island;
  teamState.areaBonus = newSession.areaBonus;
  teamState.basePotSize = newSession.basePotSize;
  teamState.dishCategory = newSession.dishCategory;
  teamState.expertBonus = newSession.expertBonus;
  teamState.forceMaxEnergy = newSession.forceMaxEnergy;
  teamState.morningTriggerBank = newSession.morningTriggerBank;
  teamState.sleepSwapMode = newSession.sleepSwapMode;
  teamState.eventConfig = JSON.parse(JSON.stringify(newSession.eventConfig));
  teamState.plannedMeals = [...newSession.plannedMeals];

  if (st) {
    if (st.island && ISLAND_DB[st.island] && currentIsland !== st.island) {
      setCurrentIsland(st.island);
    }
    if (st.island && ISLAND_DB[st.island]?.expertBonus && st.expertBonus !== undefined) {
      setExpertWeeklyBonus(st.expertBonus === 'none' ? null : st.expertBonus);
    }
    if (st.benchmarkLevel !== undefined && st.benchmarkLevel !== null) {
      setBenchmark(st.benchmarkLevel);
    }
    if (st.isGoodCamp !== undefined) {
      setIsGoodCampActive(!!st.isGoodCamp);
    }
    if (st.isMaxSkillInvestment !== undefined) {
      setMaxSkillInvestment(!!st.isMaxSkillInvestment);
    }
    if (st.basePotSize !== undefined && Number.isFinite(Number(st.basePotSize))) {
      setBasePotCapacity(newSession.basePotSize);
    }
  }

  syncActiveSessionFromState();
  saveTeamState();
  syncGlobalControlVisuals();
  updateTeamIslandTriggerCard();
  if (typeof window !== 'undefined' && typeof window.syncAllCompactControls === 'function') {
    window.syncAllCompactControls();
  }
  if (typeof window !== 'undefined' && typeof window.updateMealTriggerCard === 'function') {
    window.updateMealTriggerCard();
  }
  renderTeamSessionsStrip();

  // Switch tab first so the user always lands on Team Analysis
  if (typeof window !== 'undefined' && typeof window.switchTab === 'function') {
    window.switchTab('team-analysis-tab');
  }
  // Re-sync after switchTab so desktop & mobile controls always reflect the loaded session
  syncGlobalControlVisuals();
  updateTeamIslandTriggerCard();
  if (typeof window !== 'undefined' && typeof window.syncAllCompactControls === 'function') {
    window.syncAllCompactControls();
  }
  try {
    renderTeamAnalysisTab();
  } catch (err) {
    console.error('[loadTeamIntoSandbox] renderTeamAnalysisTab failed:', err);
  }

  if (typeof window !== 'undefined' && typeof window.showAppToast === 'function') {
    window.showAppToast(`Created new team "${finalName}" in Team Analysis`, 'success');
  }

  const slotsGrid = document.getElementById('team-slots-grid');
  if (slotsGrid && typeof slotsGrid.scrollIntoView === 'function') {
    slotsGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  return true;
}

/**
 * Exports a 7-day Weekly Swap Optimizer schedule as dedicated Team Sessions
 * ("Weekly: Mon" .. "Weekly: Sun") without overwriting any existing custom user sessions.
 */
export function saveWeeklyScheduleAsTeamSessions(weeklyResult) {
  if (!weeklyResult || !Array.isArray(weeklyResult.days) || weeklyResult.days.length === 0) {
    return { savedCount: 0, sessionNames: [] };
  }
  ensureTeamSessionsInitialized();
  syncActiveSessionFromState();

  const st = weeklyResult.settings || {};
  const targetIsland = (st.island && ISLAND_DB[st.island]) ? st.island : (teamState.island || 'Greengrass Isle');
  const targetAreaBonus = st.areaBonus !== undefined && Number.isFinite(Number(st.areaBonus))
    ? Math.max(0, Math.min(95, Number(st.areaBonus)))
    : (teamState.areaBonus || 0);
  const targetPot = st.basePotSize !== undefined && Number.isFinite(Number(st.basePotSize))
    ? Math.max(21, Math.min(87, Number(st.basePotSize)))
    : Math.max(21, Math.min(87, Number(teamState.basePotSize) || 87));
  const targetCat = st.dishCategory || teamState.dishCategory || 'ALL';
  const targetForceMax = st.forceMaxEnergy !== undefined ? !!st.forceMaxEnergy : !!teamState.forceMaxEnergy;

  const savedNames = [];
  const baseStamp = Date.now();

  weeklyResult.days.forEach((day, idx) => {
    const shortLabel = day.dayShort || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][idx] || `D${idx + 1}`;
    const sessionName = `Weekly: ${shortLabel}`;
    const members = Array.isArray(day.members) ? day.members : [];
    const slots = [0, 1, 2, 3, 4].map(sIdx => {
      const m = members[sIdx];
      if (!m) return { monNickname: null, monId: null, overrideLevel: null };
      return {
        monNickname: getVal(m, 'Nickname') || getVal(m, 'Pokemon'),
        monId: m.id || null,
        overrideLevel: null
      };
    });
    const previews = resolveSessionMembers(slots);
    const plannedMeals = (day.meals || [])
      .filter(m => m && m.name && m.name !== 'Mixed Dish')
      .map((m, mIdx) => ({ slot: mIdx + 1, name: m.name }));

    const existing = teamState.sessions.find(s => s.name === sessionName);
    const payload = {
      name: sessionName,
      isWeeklyExport: true,
      island: targetIsland,
      areaBonus: targetAreaBonus,
      basePotSize: targetPot,
      dishCategory: targetCat,
      slots,
      forceMaxEnergy: targetForceMax,
      eventConfig: JSON.parse(JSON.stringify(teamState.eventConfig || createDefaultEventConfig())),
      plannedMeals,
      dailyIngredients: [],
      lastDailyStrength: Math.round(day.totalStr || 0),
      lastWeeklyStrength: Math.round(weeklyResult.totalWeeklyStr || 0),
      memberPreviews: previews,
      previewSprites: previews.map(p => (p ? p.sprite : null))
    };

    if (existing) {
      Object.assign(existing, payload);
    } else {
      teamState.sessions.push({
        id: `weekly_${day.dayKey || idx}_${baseStamp}_${idx}`,
        ...payload
      });
    }
    savedNames.push(sessionName);
  });

  saveTeamState();
  renderTeamSessionsStrip();
  return { savedCount: savedNames.length, sessionNames: savedNames };
}

if (typeof window !== 'undefined') {
  window.loadTeamIntoSandbox = loadTeamIntoSandbox;
  window.loadGeneratedTeamIntoAnalysis = loadGeneratedTeamIntoAnalysis;
  window.saveWeeklyScheduleAsTeamSessions = saveWeeklyScheduleAsTeamSessions;
}

function renderTeamEnergyStrategyBar() {
  const energyBar = document.getElementById('team-energy-strategy-bar');
  if (!energyBar) return;
  energyBar.innerHTML = `
    <div class="team-energy-ctrl-row" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding:8px 12px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px;">
      <span style="font-size:0.75rem; font-weight:800; color:#475569; text-transform:uppercase; letter-spacing:0.04em;">Healer Strategy:</span>
      <button type="button" class="pill-switch ${teamState.sleepSwapMode ? 'active' : ''}" id="pill-sleep-swap" title="130–150% Bedtime Target: Maintain peak daytime speed (2.22x) and end day with >=130% energy so you can swap to Night Sleepers without sub-100% morning dips">
        <span class="pill-track">
          <span class="pill-check-icon">ON</span>
          <span class="pill-thumb"></span>
        </span>
        <span class="pill-label">130–150% Bedtime Target &amp; Sleep Swap</span>
      </button>

      <button type="button" class="pill-switch ${teamState.morningTriggerBank ? 'active' : ''}" id="pill-morning-bank" title="Morning Trigger Bank: Accounts for 1–2 queued Healer procs that bank overnight and trigger immediately upon waking">
        <span class="pill-track">
          <span class="pill-check-icon">ON</span>
          <span class="pill-thumb"></span>
        </span>
        <span class="pill-label">Morning Trigger Bank (+1–2 Wake Procs)</span>
      </button>

      <button type="button" class="pill-switch pill-switch-gold ${teamState.forceMaxEnergy ? 'active' : ''}" id="pill-force-max" title="Force Max Energy: Sandbox override locking all helpers at permanent 150% energy (2.22x speed) ignoring real-time energy decay">
        <span class="pill-track">
          <span class="pill-check-icon">ON</span>
          <span class="pill-thumb"></span>
        </span>
        <span class="pill-label">Force Max Energy (Sandbox)</span>
      </button>
    </div>
  `;

  const pSleep = energyBar.querySelector('#pill-sleep-swap');
  if (pSleep) {
    pSleep.addEventListener('click', () => {
      teamState.sleepSwapMode = !teamState.sleepSwapMode;
      saveTeamState();
      renderTeamAnalysisTab();
    });
  }
  const pBank = energyBar.querySelector('#pill-morning-bank');
  if (pBank) {
    pBank.addEventListener('click', () => {
      teamState.morningTriggerBank = !teamState.morningTriggerBank;
      saveTeamState();
      renderTeamAnalysisTab();
    });
  }
  const pMax = energyBar.querySelector('#pill-force-max');
  if (pMax) {
    pMax.addEventListener('click', () => {
      teamState.forceMaxEnergy = !teamState.forceMaxEnergy;
      saveTeamState();
      renderTeamAnalysisTab();
    });
  }
}

function updateTeamAggregateDock(sim) {
  const dailyEl = document.getElementById('team-dock-daily-str');
  const weeklyEl = document.getElementById('team-dock-weekly-str');
  const mobDailyEl = document.getElementById('team-dock-mob-daily');
  const mobWeeklyEl = document.getElementById('team-dock-mob-weekly');
  const basketEl = document.getElementById('team-dock-ing-basket');
  const shareBar = document.getElementById('team-dock-share-bar');
  const shareLegend = document.getElementById('team-dock-share-legend');
  const potEl = document.getElementById('team-dock-pot-summary');
  const energyEl = document.getElementById('team-dock-energy-sustainability');

  const projRank = getSnorlaxRankForStrength(teamState.island || currentIsland || 'Greengrass Isle', sim.weeklyEquivalentStrength);
  const rankTip = projRank.nextRank
    ? `Projected ${projRank.rank} on ${teamState.island || currentIsland} (Next: ${projRank.nextRank} at ${projRank.nextStrength.toLocaleString()} Str)`
    : `Projected ${projRank.rank} (Max Rank!) on ${teamState.island || currentIsland}`;
  const rankIcon = getSnorlaxRankIconPath(projRank.rank);
  const rankBadgeHtml = `<span class="snorlax-rank-pill hero-rank-lg" title="${rankTip}"><img src="${rankIcon}" class="snorlax-rank-icon" alt="" onerror="this.style.display='none'"/><span>${projRank.rank}</span></span>`;

  if (dailyEl) dailyEl.innerHTML = `<span class="inline-flex items-center gap-1"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-str-icon-lg" alt="Str" /> Daily: ${sim.dailyEquivalentStrength.toLocaleString()}</span>`;
  if (weeklyEl) weeklyEl.innerHTML = `<span class="inline-flex items-center gap-1">Weekly: ${sim.weeklyEquivalentStrength.toLocaleString()} ${rankBadgeHtml}</span>`;

  // Modern 3-Pill Berry / Meal / Skill Breakdown Strip in Zone 1
  const bmsEl = document.getElementById('team-dock-bms-strip');
  if (bmsEl) {
    const activeMembers = (sim.members || []).filter(Boolean);
    const sumBerry = Math.round(activeMembers.reduce((s, m) => s + (m.berryStrength || 0), 0));
    const sumIng = Math.round(activeMembers.reduce((s, m) => s + (m.ingStrength || 0), 0));
    const sumSkill = Math.round(activeMembers.reduce((s, m) => s + (m.skillStrength || 0), 0));
    const grand = Math.max(1, sumBerry + sumIng + sumSkill);
    const pUnitShort = teamState.period === 'weekly' ? '/wk' : '/d';
    bmsEl.innerHTML = `
      <span class="ta-bms-pill berry" title="Total Berry Strength: ${sumBerry.toLocaleString()}${pUnitShort} (${Math.round((sumBerry / grand) * 100)}%)">
        <img src="assets/icons/Berry Icon.webp" class="spec-badge-icon spec-berry spec-size-xs" alt="" />
        <strong>${sumBerry.toLocaleString()}</strong>
        <span class="ta-bms-pct">${Math.round((sumBerry / grand) * 100)}%</span>
      </span>
      <span class="ta-bms-pill ing" title="Total Meal & Ingredient Strength: ${sumIng.toLocaleString()}${pUnitShort} (${Math.round((sumIng / grand) * 100)}%)">
        <img src="assets/icons/Ingredient Icon.webp" class="spec-badge-icon spec-ing spec-size-xs" alt="" />
        <strong>${sumIng.toLocaleString()}</strong>
        <span class="ta-bms-pct">${Math.round((sumIng / grand) * 100)}%</span>
      </span>
      <span class="ta-bms-pill skill" title="Total Main Skill Strength: ${sumSkill.toLocaleString()}${pUnitShort} (${Math.round((sumSkill / grand) * 100)}%)">
        <img src="assets/icons/Skill Icon.webp" class="spec-badge-icon spec-skill spec-size-xs" alt="" />
        <strong>${sumSkill.toLocaleString()}</strong>
        <span class="ta-bms-pct">${Math.round((sumSkill / grand) * 100)}%</span>
      </span>
    `;
  }
  if (mobDailyEl) mobDailyEl.innerHTML = `<span class="inline-flex items-center gap-1"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-str-icon" alt="Str" /> Daily: ${sim.dailyEquivalentStrength.toLocaleString()}</span>`;
  if (mobWeeklyEl) mobWeeklyEl.innerHTML = `<span class="inline-flex items-center gap-1">Weekly: ${sim.weeklyEquivalentStrength.toLocaleString()} ${rankBadgeHtml}</span>`;

  const plannedMeals = getLivePlannedMealsSnapshot();

  // Pot Space Capped Cooking Summary
  if (potEl) {
    const potUsed = Math.round(sim.potUsed || 0);
    const maxPot = Math.round(sim.dailyMaxPotSlots || 0);
    const surplus = Math.round(sim.bagSurplus || 0);
    const pUnit = teamState.period === 'weekly' ? 'Ing/wk' : 'Ing/d';
    const mealsCount = teamState.period === 'weekly' ? ((sim.cookedRecipesList?.length || 3) * 7) : (sim.cookedRecipesList?.length || 3);
    let potHtml = `<img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-dock-icon" alt="Pot" /> Pot: <strong>${potUsed}/${maxPot}</strong> ${pUnit} (${mealsCount} Meals)`;
    if (surplus > 0) {
      potHtml += ` <span class="chip-surplus-tag" title="Surplus ingredients beyond pot capacity provide 0 Snorlax Strength. Add a Pot Expansion specialist or swap helpers to use them!">+${surplus} Surplus</span>`;
    }
    if (plannedMeals.length > 0) {
      const mealNames = plannedMeals.map(m => `${escapeSafeText(m.name)} (Lv.${getRecipeLevel(m.name)})`).join(' / ');
      const mealIcons = plannedMeals.map(m => {
        const slotLbl = m.slot === 1 ? 'B' : (m.slot === 2 ? 'L' : 'D');
        const rLvl = getRecipeLevel(m.name);
        return `<span class="team-dock-planned-item recipe-dish-wrap" title="${slotLbl}: ${escapeSafeText(m.name)} (Lv.${rLvl})"><img src="assets/dishes/${m.image}" class="ta-planned-dish-art" alt="${escapeSafeText(m.name)}" onerror="this.onerror=null; this.src='assets/recipes/${slugify(m.name)}.png'" /><span class="recipe-lvl-sub">${rLvl}</span></span>`;
      }).join('');
      potHtml += ` <span class="team-dock-planned-badge" title="Total Strength accounts for selected Meal Plan: ${mealNames}">Meals Included: ${mealIcons}</span>`;
    }
    potEl.innerHTML = potHtml;
  }

  // Energy Sustainability Badge removed per v182 (Max Energy toggle lives directly above)
  if (energyEl) {
    energyEl.innerHTML = '';
    energyEl.style.display = 'none';
  }

  const buffsEl = document.getElementById('team-dock-buffs');
  if (buffsEl) {
    let buffHtml = '';
    const periodLabel = teamState.period === 'weekly' ? '/wk' : '';
    if (sim.totalERBCount > 0) {
      buffHtml += `<span class="inline-flex items-center gap-1" style="font-size:0.7rem; font-weight:bold; color:#854d0e; background:#fef9c3; border:1px solid #fde047; border-radius:6px; padding:1px 6px;" title="Energy Recovery Bonus (${sim.totalERBCount} active): 105% morning wake energy for individual ERB holder(s), 100% cap for teammates"><img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-dock-icon" alt="ERB" /> ${sim.totalERBCount}x ERB (105% Self)</span>`;
    }
    if (sim.totalHelpingBonusCount > 0) {
      buffHtml += `<span class="sub-gold inline-flex items-center gap-1" style="font-size:0.7rem; font-weight:800; border-radius:6px; padding:2px 7px;" title="Helping Bonus (${sim.totalHelpingBonusCount} active): +${sim.teamHBSpeedBoost}% team helping speed">${sim.totalHelpingBonusCount}x HB (+${sim.teamHBSpeedBoost}% Spd)</span>`;
    }
    if (sim.totalPotExpansion > 0) {
      buffHtml += `<span class="inline-flex items-center gap-1" style="font-size:0.7rem; font-weight:bold; color:#b91c1c; background:#fee2e2; border:1px solid #fca5a5; border-radius:6px; padding:1px 6px;"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-dock-icon" alt="Pot" /> +${sim.totalPotExpansion.toFixed(1)} Pot${periodLabel}</span>`;
    }
    if (sim.totalTastyChance > 0) {
      buffHtml += `<span class="inline-flex items-center gap-1" style="font-size:0.7rem; font-weight:bold; color:#be185d; background:#fce7f3; border:1px solid #f9a8d4; border-radius:6px; padding:1px 6px;"><img src="assets/icons/Sleep_Tasty_Icon_S.png" class="ta-dock-icon" alt="Tasty" /> +${sim.totalTastyChance.toFixed(1)}% Tasty Chance${periodLabel}</span>`;
    }
    if (sim.totalTeamBerryJuice > 0.01) {
      buffHtml += `<span class="inline-flex items-center gap-1 rx-val-chip juice" style="font-size:0.7rem; font-weight:bold; border-radius:6px; padding:1px 6px;" title="Shuckle Berry Juice (18.5% chance/proc)"><img src="assets/items/berryjuice.png?v=187" class="ta-dock-icon" alt="Berry Juice" /> +${sim.totalTeamBerryJuice.toFixed(2)}${periodLabel}</span>`;
    }
    if (sim.totalTeamCandies > 0.01) {
      buffHtml += `<span class="inline-flex items-center gap-1 rx-val-chip candy" style="font-size:0.7rem; font-weight:bold; border-radius:6px; padding:1px 6px;" title="Team Bonus Candies (Mew Versatile / Delibird Present)"><img src="assets/items/handycandys.png?v=187" class="ta-dock-icon" alt="Candy" /> +${sim.totalTeamCandies.toFixed(1)}${periodLabel}</span>`;
    }
    if (sim.cookingSummary) {
      const cs = sim.cookingSummary;
      if (cs.potSizeMult && cs.potSizeMult !== 1.0) {
        buffHtml += `<span class="inline-flex items-center gap-1" style="font-size:0.7rem; font-weight:bold; color:#c2410c; background:#ffedd5; border:1px solid #fdba74; border-radius:6px; padding:1px 6px;" title="Mon–Sat: ${cs.weekdayMealPot}/meal (${cs.weekdayPotMult}x) • Sun: ${cs.sundayMealPot}/meal (${cs.sundayPotMult}x)"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-dock-icon" alt="Pot" /> Pot ${cs.weekdayMealPot}/${cs.sundayMealPot} (${cs.weeklyWeightedPotMult.toFixed(2)}x wk)</span>`;
      }
      if (cs.dishStrengthMult && cs.dishStrengthMult !== 1.0) {
        buffHtml += `<span class="inline-flex items-center gap-1" style="font-size:0.7rem; font-weight:bold; color:#854d0e; background:#fef9c3; border:1px solid #fde047; border-radius:6px; padding:1px 6px;" title="Weekday Crit: ${cs.weekdayCritMult.toFixed(2)}x • Sunday Crit: ${cs.sundayCritMult.toFixed(2)}x"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-dock-icon" alt="Dish Str" /> ${cs.dishStrengthMult}x Dish Str</span>`;
      }
      if (cs.bonusMealEnergy) {
        buffHtml += `<span class="inline-flex items-center gap-1" style="font-size:0.7rem; font-weight:bold; color:#15803d; background:#dcfce7; border:1px solid #86efac; border-radius:6px; padding:1px 6px;"><img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-dock-icon" alt="Energy" /> +15 Meal Energy/d</span>`;
      }
    }
    if (buffHtml) {
      buffsEl.style.display = 'flex';
      buffsEl.innerHTML = buffHtml;
    } else {
      buffsEl.style.display = 'none';
      buffsEl.innerHTML = '';
    }
  }

  // Consolidated Ingredient Basket with Icon-Only Badges (No Ingredient Words)
  if (basketEl) {
    if (sim.ingredientBasket.length > 0) {
      const pLabel = teamState.period === 'weekly' ? '/wk' : '/d';
      basketEl.innerHTML = sim.ingredientBasket.map(item => {
        const isMatched = Boolean(activeMealIngredients && activeMealIngredients[item.name]);
        return `
          <div class="team-basket-chip icon-only-chip ${isMatched ? 'meal-matched-glow' : ''}" title="${item.name} — Produced: ${item.qty.toFixed(1)}${pLabel} | Cooked in Pot: ${item.inPot.toFixed(1)}${pLabel} | Leftover Surplus: +${item.inSurplus.toFixed(1)}${pLabel}">
            <img src="assets/ingredients/${slugify(item.name)}.png" style="width:20px; height:20px;" alt="${item.name}">
            <strong>${item.qty.toFixed(0)}</strong>
            ${item.inSurplus >= 0.5 ? `<span class="chip-surplus-tag" title="${item.inSurplus.toFixed(0)} uncooked surplus">+${item.inSurplus.toFixed(0)}</span>` : ''}
          </div>
        `;
      }).join('');
    } else {
      basketEl.innerHTML = `<span style="color:#94a3b8; font-size:0.8rem;">No ingredients produced by current team slots.</span>`;
    }
  }

  // Team Contribution Share Bar (5 segments)
  const slotColors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];
  if (shareBar && shareLegend) {
    shareBar.innerHTML = '';
    shareLegend.innerHTML = '';

    sim.members.forEach((m, idx) => {
      const share = m ? m.teamSharePct : 0;
      const col = slotColors[idx];
      const nick = m ? m.config.nickname : `Slot ${idx + 1}`;

      // Segment
      const seg = document.createElement('div');
      seg.style.width = `${share}%`;
      seg.style.background = col;
      seg.style.height = '100%';
      seg.title = `${nick}: ${share.toFixed(1)}%`;
      shareBar.appendChild(seg);

      // Modern Avatar Legend Pill
      const leg = document.createElement('div');
      leg.className = 'ta-bento-legend-pill';
      const avSprite = m ? getSpriteFromMonData(m.config.mon) : '';
      leg.innerHTML = `
        <span class="ta-legend-dot" style="background:${col};"></span>
        ${avSprite ? `<img src="${avSprite}" class="ta-legend-avatar" alt="" onerror="this.style.display='none'"/>` : ''}
        <span class="ta-legend-name">${escapeSafeText(nick)}</span>
        <strong class="ta-legend-pct">${share.toFixed(1)}%</strong>
      `;
      shareLegend.appendChild(leg);
    });
  }

  // Ultra-Compact Mobile Top Summary Banner (< 768px)
  const mobDock = document.getElementById('team-dock-mobile-compact');
  if (mobDock) {
    const potUsed = Math.round(sim.potUsed || 0);
    const maxPot = Math.round(sim.dailyMaxPotSlots || 0);
    const surplus = Math.round(sim.bagSurplus || 0);
    const bedtime = Math.round(sim.bedtimeEndingEnergy || 0);
    const heal = Math.round(sim.dailyHealPerMember || 0);
    const decayMult = sim.teamEnergyMultiplier || '1.00';
    const periodLabel = teamState.period === 'weekly' ? '/wk' : '/d';

    const energyPill = teamState.forceMaxEnergy
      ? `<span class="ta-mob-pill energy-peak">Max Energy 2.22x</span>`
      : `<span class="ta-mob-pill ${sim.isReadyForSleepSwap ? 'energy-ready' : (bedtime >= 100 ? 'energy-good' : 'energy-warn')}">General Decay ${decayMult}x &middot; +${heal} En</span>`;

    const mealMobPill = plannedMeals.length > 0
      ? `<span class="ta-mob-pill meal-plan" title="Total Strength includes selected Meal Plan">${plannedMeals.map(m => {
          const rLvl = getRecipeLevel(m.name);
          return `<span class="recipe-dish-wrap recipe-dish-wrap-sm"><img src="assets/dishes/${m.image}" class="ta-mob-dish-art" alt="" onerror="this.onerror=null; this.src='assets/recipes/${slugify(m.name)}.png'" /><span class="recipe-lvl-sub">${rLvl}</span></span>`;
        }).join('')} Meals</span>`
      : '';

    const basketHtml = sim.ingredientBasket.length > 0
      ? sim.ingredientBasket.map(item => {
        const isMatched = Boolean(activeMealIngredients && activeMealIngredients[item.name]);
        return `
            <span class="ta-mob-ing-chip ${isMatched ? 'meal-matched-glow' : ''}" title="${item.name}: ${item.qty.toFixed(1)}${periodLabel}${isMatched ? ' (Active Meal Match)' : ''}">
              <img src="assets/ingredients/${slugify(item.name)}.png" class="w-3.5 h-3.5 object-contain" alt="${item.name}" onerror="this.style.display='none'" />
              <span>${item.qty.toFixed(0)}</span>
            </span>
          `;
      }).join('')
      : '<span class="ta-mob-muted">No ingredients produced</span>';

    const segmentsHtml = sim.members.map((m, idx) => {
      const share = m ? m.teamSharePct : 0;
      const col = slotColors[idx];
      const nick = m ? m.config.nickname : `Slot ${idx + 1}`;
      return `<div style="width:${share}%; background:${col}; height:100%;" title="${nick}: ${share.toFixed(1)}%"></div>`;
    }).join('');

    const activeMobMembers = (sim.members || []).filter(Boolean);
    const mobSumB = Math.round(activeMobMembers.reduce((s, m) => s + (m.berryStrength || 0), 0));
    const mobSumI = Math.round(activeMobMembers.reduce((s, m) => s + (m.ingStrength || 0), 0));
    const mobSumS = Math.round(activeMobMembers.reduce((s, m) => s + (m.skillStrength || 0), 0));
    const mobGrand = Math.max(1, mobSumB + mobSumI + mobSumS);

    const shareLegendHtml = sim.members.map((m, idx) => {
      if (!m) return '';
      const avSprite = getSpriteFromMonData(m.config.mon);
      return `
        <div class="ta-bento-legend-pill">
          <span class="ta-legend-dot" style="background:${slotColors[idx]};"></span>
          <img src="${avSprite}" class="ta-legend-avatar" alt="" onerror="this.style.display='none'"/>
          <span class="ta-legend-name">${escapeSafeText(m.config.nickname)}</span>
          <strong class="ta-legend-pct">${m.teamSharePct.toFixed(0)}%</strong>
        </div>
      `;
    }).join('');

    mobDock.innerHTML = `
      <div class="ta-mob-sum-head">
        <div class="ta-mob-sum-daily">Daily: <span>${sim.dailyEquivalentStrength.toLocaleString()}</span></div>
        <div class="ta-mob-sum-weekly">Weekly: ${sim.weeklyEquivalentStrength.toLocaleString()} ${rankBadgeHtml}</div>
      </div>
      <div class="ta-bento-bms-strip">
        <span class="ta-bms-pill berry"><img src="assets/icons/Berry Icon.webp" class="spec-badge-icon spec-berry spec-size-xs" alt="" /><strong>${mobSumB.toLocaleString()}</strong><span class="ta-bms-pct">${Math.round((mobSumB / mobGrand) * 100)}%</span></span>
        <span class="ta-bms-pill ing"><img src="assets/icons/Ingredient Icon.webp" class="spec-badge-icon spec-ing spec-size-xs" alt="" /><strong>${mobSumI.toLocaleString()}</strong><span class="ta-bms-pct">${Math.round((mobSumI / mobGrand) * 100)}%</span></span>
        <span class="ta-bms-pill skill"><img src="assets/icons/Skill Icon.webp" class="spec-badge-icon spec-skill spec-size-xs" alt="" /><strong>${mobSumS.toLocaleString()}</strong><span class="ta-bms-pct">${Math.round((mobSumS / mobGrand) * 100)}%</span></span>
      </div>
      <div class="ta-mob-pills-strip">
        <span class="ta-mob-pill">Pot: ${potUsed}/${maxPot}</span>
        <button type="button" id="team-mob-open-energy-btn" class="ta-mob-pill ta-mob-energy-trigger" title="View 16h Team Energy Curve">
          <img src="assets/icons/Sleep_Energy_Icon_S.png" class="w-3.5 h-3.5 inline object-contain" alt="" /> Energy Curve
        </button>
        ${mealMobPill}
        ${sim.totalHelpingBonusCount > 0 ? `<span class="ta-mob-pill hb">${sim.totalHelpingBonusCount}x HB (+${sim.teamHBSpeedBoost}%)</span>` : ''}
        ${sim.totalTastyChance > 0 ? `<span class="ta-mob-pill tasty">+${sim.totalTastyChance.toFixed(1)}% Tasty</span>` : ''}
        ${sim.totalTeamBerryJuice > 0.01 ? `<span class="ta-mob-pill juice"><img src="assets/items/berryjuice.png?v=187" class="w-3.5 h-3.5 inline object-contain" alt="Berry Juice" /> +${sim.totalTeamBerryJuice.toFixed(2)}${teamState.period === 'weekly' ? '/wk' : ''}</span>` : ''}
        ${sim.totalTeamCandies > 0.01 ? `<span class="ta-mob-pill candy"><img src="assets/items/handycandys.png?v=187" class="w-3.5 h-3.5 inline object-contain" alt="Candy" /> +${sim.totalTeamCandies.toFixed(1)}${teamState.period === 'weekly' ? '/wk' : ''}</span>` : ''}
        ${sim.totalERBCount > 0 ? `<span class="ta-mob-pill erb">${sim.totalERBCount}x ERB</span>` : ''}
        ${sim.totalPotExpansion > 0 ? `<span class="ta-mob-pill pot">+${sim.totalPotExpansion.toFixed(1)} Pot${periodLabel}</span>` : ''}
        ${surplus > 0 ? `<span class="ta-mob-pill warn">+${surplus} bag</span>` : ''}
      </div>
      <div class="ta-mob-basket-row">${basketHtml}</div>
      <div class="ta-bento-share-bar">${segmentsHtml}</div>
      <div class="ta-bento-share-legend">${shareLegendHtml}</div>
    `;
    const mobEnModalBtn = mobDock.querySelector('#team-mob-open-energy-btn');
    if (mobEnModalBtn) {
      mobEnModalBtn.addEventListener('click', () => {
        const em = document.getElementById('team-energy-curve-modal');
        if (em) {
          renderTeamEnergyCurveModal();
          em.style.display = 'flex';
        }
      });
    }
  }
}
