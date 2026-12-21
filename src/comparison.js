// ============================================================================
// src/comparison.js
// Isolated Side-by-Side Production Comparison & Optimal Breakpoint Engine
// Evaluates 2 to 5 Pokémon independently under shared baseline conditions,
// computes Relative Leader Deltas, and detects Optimal Level Breakpoints &
// Ingredient Dilution Stopping Points (e.g., A-A-B / A-B-C Lv. 60 dilution).
// ============================================================================

import { calcProduction, ENERGY_FACTOR, INGREDIENT_BASE_STRENGTH, isMonMinted, resolveEffectiveNature } from './calculator.js?v=303';
import { POKEMON_BASE_STATS, getPokemonStats } from './pokemonData.js?v=303';
import { getVal } from './excelParser.js?v=303';
import { getTeammateHBStacks, getHBMode } from './state.js?v=303';
import {
  createDefaultEventConfig,
  normalizeEventConfig,
  resolveEffectiveBerriesAndExpert
} from './eventPlanner.js?v=303';

export const COMP_STORAGE_KEY = 'prod_comparison';
export const MILESTONE_LEVELS = [30, 50, 60, 70, 80];
export const CURVE_SAMPLE_LEVELS = [10, 25, 30, 50, 60, 70, 80];

export const SUBSKILL_SHORT_CODES = {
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

export const SUBSKILL_SEED_UPGRADES = {
  "Helping Speed S": "Helping Speed M",
  "Ingredient Finder S": "Ingredient Finder M",
  "Skill Trigger S": "Skill Trigger M",
  "Skill Level Up S": "Skill Level Up M",
  "Inventory Up S": "Inventory Up M",
  "Inventory Up M": "Inventory Up L"
};

/**
 * Resolves the shared baseline energy speed multiplier across all compared slots.
 */
export function resolveBaselineEnergyFactor(energyMode = 'peak', customEnergyMult = 2.2222, eventConfig = null) {
  if (energyMode === 'peak') {
    return ENERGY_FACTOR; // 2.2222x (>80% Always Peak)
  }
  if (energyMode === 'decay') {
    // Standard 24h unhealed daily decay = 1.65x (+15 flat meal energy lifts curve to ~1.85x)
    const hasMealEnergy = !!(eventConfig?.cooking?.bonusMealEnergy);
    return hasMealEnergy ? 1.85 : 1.65;
  }
  // 'custom'
  const parsed = Number(customEnergyMult);
  if (!Number.isFinite(parsed)) return ENERGY_FACTOR;
  return Math.max(1.0, Math.min(2.2222, parsed));
}

export function describeEnergyBaseline(energyMode = 'peak', customEnergyMult = 2.2222, eventConfig = null) {
  if (energyMode === 'peak') return `Max Energy (${ENERGY_FACTOR.toFixed(2)}x)`;
  if (energyMode === 'decay') {
    const hasMealEnergy = !!(eventConfig?.cooking?.bonusMealEnergy);
    return hasMealEnergy
      ? 'Normal 24h Energy Curve (+Event Meal Energy & Self-Heal)'
      : 'Normal 24h Energy Curve (3 Meals & Self-Heal)';
  }
  const mult = resolveBaselineEnergyFactor(energyMode, customEnergyMult, eventConfig);
  return `Custom Energy (${mult.toFixed(2)}x)`;
}

export function createEmptyComparisonSlot() {
  return {
    slotId: `cslot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    isEmpty: true,
    sourceType: 'empty', // 'empty' | 'box' | 'custom'
    boxMonId: null,
    species: '',
    nickname: '',
    actualLevel: 30,
    overrideLevel: null,
    nature: 'Hardy',
    ingA: '',
    ingB: '',
    ingC: '',
    subskills: { 10: null, 25: null, 50: null, 70: null, 80: null },
    evolutions: 0,
    skillSeeds: 0
  };
}

export function createCustomCandidateSlot(speciesName = 'Charizard', overrides = {}) {
  const stats = getPokemonStats(speciesName) || Object.values(POKEMON_BASE_STATS)[0];
  const spName = stats ? stats.name : speciesName;
  const lvl1Opt = Array.isArray(stats?.ingredients?.lvl1) ? stats.ingredients.lvl1[0] : stats?.ingredients?.lvl1;
  const ingA = lvl1Opt?.name || 'Bean Sausage';
  const ingB = stats?.ingredients?.lvl30?.[0]?.name || ingA;
  const ingC = stats?.ingredients?.lvl60?.[0]?.name || ingB;

  return normalizeComparisonSlot({
    slotId: `cslot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    isEmpty: false,
    sourceType: 'custom',
    boxMonId: null,
    species: spName,
    nickname: spName,
    actualLevel: 30,
    overrideLevel: null,
    nature: 'Hardy',
    ingA,
    ingB,
    ingC,
    subskills: { 10: null, 25: null, 50: null, 70: null, 80: null },
    evolutions: 0,
    skillSeeds: 0,
    ...overrides
  });
}

export function importMonToComparisonSlot(mon) {
  if (!mon) return createEmptyComparisonSlot();
  const species = (getVal(mon, 'Pokemon') || mon.species || '').toString().trim();
  const stats = getPokemonStats(species);
  if (!stats) return createEmptyComparisonSlot();

  const nickname = (getVal(mon, 'Nickname') || species).toString().trim();
  const actualLevel = Math.max(1, Math.min(100, parseInt(getVal(mon, 'Level') || mon.level) || 30));
  const nature = (getVal(mon, 'Nature') || mon.nature || 'Hardy').toString().trim();

  let rawSubs = getVal(mon, 'Subskills') || mon.subskills || [];
  if (typeof rawSubs === 'string') {
    try { rawSubs = JSON.parse(rawSubs); } catch (e) { rawSubs = []; }
  }
  const subskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
  if (Array.isArray(rawSubs)) {
    rawSubs.forEach(s => {
      if (!s || !s.name) return;
      const rawLvl = parseInt(s.level);
      const mapped = rawLvl === 75 ? 70 : (rawLvl === 100 ? 80 : rawLvl);
      if ([10, 25, 50, 70, 80].includes(mapped)) {
        subskills[mapped] = s.name.trim();
      }
    });
  } else if (rawSubs && typeof rawSubs === 'object') {
    const legacyPairs = [[10, 10], [25, 25], [50, 50], [70, 70], [75, 70], [80, 80], [100, 80]];
    legacyPairs.forEach(([srcKey, dstKey]) => {
      if (!subskills[dstKey] && rawSubs[srcKey]) subskills[dstKey] = String(rawSubs[srcKey]).trim();
    });
  }

  const lvl1Opt = Array.isArray(stats.ingredients?.lvl1) ? stats.ingredients.lvl1[0] : stats.ingredients?.lvl1;
  const defA = lvl1Opt?.name || 'Fancy Apple';
  const ingA = getVal(mon, 'Ingredient A') || mon.ingredients?.[0] || defA;
  const ingB = getVal(mon, 'Ingredient B') || mon.ingredients?.ing30 || stats.ingredients?.lvl30?.[0]?.name || ingA;
  const ingC = getVal(mon, 'Ingredient C') || mon.ingredients?.ing60 || stats.ingredients?.lvl60?.[0]?.name || ingB;
  const evolutions = Math.max(0, parseInt(getVal(mon, 'Evolutions') || mon.evolutions) || 0);
  const skillSeeds = Math.max(0, parseInt(getVal(mon, 'Skill Seeds') || mon.skillSeeds) || 0);
  const sleepHours = Math.max(0, parseInt(getVal(mon, 'Sleep Hours') ?? mon.sleepHours) || 0);

  return normalizeComparisonSlot({
    slotId: `cslot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    isEmpty: false,
    sourceType: 'box',
    boxMonId: mon.id || null,
    species: stats.name,
    nickname,
    actualLevel,
    overrideLevel: null,
    nature,
    minted: isMonMinted(mon),
    ingA,
    ingB,
    ingC,
    subskills,
    evolutions,
    skillSeeds,
    sleepHours,
    mainSkill: getVal(mon, 'Main Skill') || mon.mainSkill || mon.customSkill || null
  });
}

export function normalizeComparisonSlot(raw) {
  if (!raw || raw.isEmpty || !raw.species) {
    return createEmptyComparisonSlot();
  }
  const stats = getPokemonStats(raw.species);
  if (!stats) {
    return createEmptyComparisonSlot();
  }

  const lvl1Opts = Array.isArray(stats.ingredients?.lvl1) ? stats.ingredients.lvl1 : [stats.ingredients?.lvl1].filter(Boolean);
  const lvl30Opts = stats.ingredients?.lvl30 || [];
  const lvl60Opts = stats.ingredients?.lvl60 || [];

  const validA = lvl1Opts.some(o => o.name === raw.ingA) ? raw.ingA : (lvl1Opts[0]?.name || 'Fancy Apple');
  const validB = lvl30Opts.some(o => o.name === raw.ingB) ? raw.ingB : (lvl30Opts[0]?.name || validA);
  const validC = lvl60Opts.some(o => o.name === raw.ingC) ? raw.ingC : (lvl60Opts[0]?.name || validB);

  const normSubs = { 10: null, 25: null, 50: null, 70: null, 80: null };
  if (raw.subskills && typeof raw.subskills === 'object') {
    const legacyPairs = [[10, 10], [25, 25], [50, 50], [70, 70], [75, 70], [80, 80], [100, 80]];
    legacyPairs.forEach(([srcKey, dstKey]) => {
      if (!normSubs[dstKey] && raw.subskills[srcKey]) {
        normSubs[dstKey] = String(raw.subskills[srcKey]).trim();
      }
    });
  }

  const actualLevel = Math.max(1, Math.min(100, parseInt(raw.actualLevel) || 30));
  const overrideLevel = (raw.overrideLevel !== null && raw.overrideLevel !== undefined && raw.overrideLevel !== '')
    ? Math.max(1, Math.min(100, parseInt(raw.overrideLevel) || actualLevel))
    : null;

  return {
    slotId: raw.slotId || `cslot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    isEmpty: false,
    sourceType: raw.sourceType === 'box' ? 'box' : 'custom',
    boxMonId: raw.boxMonId || null,
    species: stats.name,
    nickname: (raw.nickname || stats.name).toString().trim(),
    actualLevel,
    overrideLevel,
    nature: raw.nature || 'Hardy',
    minted: !!(raw.minted || raw.Mint),
    ingA: validA,
    ingB: validB,
    ingC: validC,
    subskills: normSubs,
    evolutions: Math.max(0, Math.min(2, parseInt(raw.evolutions) || 0)),
    skillSeeds: Math.max(0, Math.min(7, parseInt(raw.skillSeeds) || 0)),
    sleepHours: Math.max(0, parseInt(raw.sleepHours) || 0),
    mainSkill: stats.name === 'Mew'
      ? (raw.mainSkill || 'Versatile (Metronome)')
      : (typeof stats.main_skill === 'object' ? stats.main_skill.name : stats.main_skill)
  };
}

export function cloneComparisonSlot(slot, overrides = {}) {
  const baseClone = JSON.parse(JSON.stringify(slot));
  const merged = { ...baseClone, ...overrides };
  const cloned = normalizeComparisonSlot(merged);
  cloned.slotId = `cslot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  cloned.sourceType = 'custom';
  cloned.boxMonId = null;
  if (!overrides.nickname && cloned.nickname && !cloned.nickname.includes('(Copy)')) {
    cloned.nickname = `${cloned.nickname} (Copy)`;
  }
  return cloned;
}

export function createDefaultComparisonState() {
  return {
    focusMode: 'totalStrength', // 'totalStrength' | 'berryOutput' | 'specificIngredient' | 'mainSkill'
    focusIngredient: 'Tasty Mushroom',
    mainSkillMetricMode: 'output', // 'output' | 'procs'
    island: 'Greengrass Isle',
    areaBonus: 0,
    expertBonus: 'none',
    energyMode: 'peak', // 'peak' | 'decay' | 'custom'
    customEnergyMult: 1.92,
    externalHBStacks: 0, // 0..4
    benchmarkLevel: 'Actual', // 'Actual' | '30' | '50' | '60' | '70' | '80'
    isMaxSkillInvestment: false, // Global Project Max Main Skill Seeds toggle
    eventConfig: createDefaultEventConfig(),
    slots: [
      createEmptyComparisonSlot(),
      createEmptyComparisonSlot(),
      createEmptyComparisonSlot(),
      createEmptyComparisonSlot(),
      createEmptyComparisonSlot()
    ]
  };
}

/**
 * Builds a theoretical optimal ceiling candidate for a species under current Comparison Focus.
 * Used as a species potential benchmark curve to show the absolute performance ceiling.
 */
export function buildSpeciesIdealCandidate(species, focusMode = 'totalStrength', focusIngredient = null, mainSkillOverride = null) {
  const stats = getPokemonStats(species);
  if (!stats) return null;

  const specialty = (stats.specialty || 'Berries').toLowerCase();

  let nature = 'Adamant';
  let ceilingDesc = 'Adamant (+Spd) • BFS / HSM / HSS / HB / InvL';
  let subskills = {
    10: 'Berry Finding S',
    25: 'Helping Speed M',
    50: 'Helping Speed S',
    70: 'Helping Bonus',
    80: 'Inventory Up L'
  };

  if (focusMode === 'specificIngredient') {
    nature = 'Quiet';
    ceilingDesc = 'Quiet (+Ing) • IFM / IFS / HSM / HSS / HB';
    subskills = {
      10: 'Ingredient Finder M',
      25: 'Ingredient Finder S',
      50: 'Helping Speed M',
      70: 'Helping Speed S',
      80: 'Helping Bonus'
    };
  } else if (focusMode === 'mainSkill') {
    nature = 'Sassy';
    ceilingDesc = 'Sassy (+Skill) • STM / STS / HSM / HSS / HB';
    subskills = {
      10: 'Skill Trigger M',
      25: 'Skill Trigger S',
      50: 'Helping Speed M',
      70: 'Helping Speed S',
      80: 'Helping Bonus'
    };
  } else if (focusMode === 'berryOutput') {
    nature = 'Adamant';
    ceilingDesc = 'Adamant (+Spd) • BFS / HSM / HSS / HB / InvL';
    subskills = {
      10: 'Berry Finding S',
      25: 'Helping Speed M',
      50: 'Helping Speed S',
      70: 'Helping Bonus',
      80: 'Inventory Up L'
    };
  } else {
    // Total Strength / Hybrid Focus: Tailor to specialty to ensure true theoretical max (include HB when Team Aura mode is active)
    const includeHB = (typeof getHBMode === 'function' ? getHBMode() : 'team') === 'team';
    if (specialty.includes('skill') || specialty === 'all') {
      nature = 'Sassy';
      ceilingDesc = includeHB
        ? 'Sassy (+Skill) • STM / STS / BFS / HSM / HB'
        : 'Sassy (+Skill) • STM / STS / BFS / HSM / HSS';
      subskills = {
        10: 'Skill Trigger M',
        25: 'Skill Trigger S',
        50: 'Berry Finding S',
        70: 'Helping Speed M',
        80: includeHB ? 'Helping Bonus' : 'Helping Speed S'
      };
    } else if (specialty.includes('ingredient')) {
      nature = 'Quiet';
      ceilingDesc = includeHB
        ? 'Quiet (+Ing) • IFM / IFS / BFS / HSM / HB'
        : 'Quiet (+Ing) • IFM / IFS / BFS / HSM / HSS';
      subskills = {
        10: 'Ingredient Finder M',
        25: 'Ingredient Finder S',
        50: 'Berry Finding S',
        70: 'Helping Speed M',
        80: includeHB ? 'Helping Bonus' : 'Helping Speed S'
      };
    } else {
      // Berry specialist
      nature = 'Adamant';
      ceilingDesc = 'Adamant (+Spd) • BFS / HSM / HSS / HB / InvL';
      subskills = {
        10: 'Berry Finding S',
        25: 'Helping Speed M',
        50: 'Helping Speed S',
        70: 'Helping Bonus',
        80: 'Inventory Up L'
      };
    }
  }

  const lvl1Opts = Array.isArray(stats.ingredients?.lvl1) ? stats.ingredients.lvl1 : [stats.ingredients?.lvl1].filter(Boolean);
  const lvl30Opts = stats.ingredients?.lvl30 || [];
  const lvl60Opts = stats.ingredients?.lvl60 || [];

  const getOptPower = o => (INGREDIENT_BASE_STRENGTH[o.name] || 90) * (o.count || 1);
  const bestB = [...lvl30Opts].sort((a, b) => getOptPower(b) - getOptPower(a))[0];
  const bestC = [...lvl60Opts].sort((a, b) => getOptPower(b) - getOptPower(a))[0];

  let ingA = lvl1Opts[0]?.name || 'Bean Sausage';
  let ingB = bestB?.name || lvl30Opts[0]?.name || ingA;
  let ingC = bestC?.name || lvl60Opts[0]?.name || ingB;

  if (focusMode === 'specificIngredient' && focusIngredient) {
    if (lvl1Opts.some(o => o.name === focusIngredient)) ingA = focusIngredient;
    if (lvl30Opts.some(o => o.name === focusIngredient)) ingB = focusIngredient;
    if (lvl60Opts.some(o => o.name === focusIngredient)) ingC = focusIngredient;
  }

  const cand = normalizeComparisonSlot({
    isCeiling: true,
    species: stats.name,
    nickname: `${stats.name} (Ceiling)`,
    nature,
    subskills,
    ingA,
    ingB,
    ingC,
    evolutions: 2,
    skillSeeds: 7,
    actualLevel: 80,
    mainSkill: (stats.name === 'Mew' && mainSkillOverride) ? mainSkillOverride : undefined
  });
  cand.ceilingDesc = ceilingDesc;
  return cand;
}

/**
 * Collects all ingredients produced by the active comparison slots (prioritized first)
 * plus remaining game ingredients so the Specific Ingredient dropdown is always rich and relevant.
 */
export function collectAvailableFocusIngredients(slots = []) {
  const activeSet = new Set();
  const drawPools = {
    crustle: ["Glossy Avocado", "Soft Potato", "Pure Oil"],
    dwebble: ["Glossy Avocado", "Soft Potato", "Pure Oil"],
    mawile: ["Soft Potato", "Pure Oil", "Snoozy Tomato", "Greengrass Corn"],
    honchkrow: ["Tasty Mushroom", "Bean Sausage", "Greengrass Soybeans", "Rousing Coffee"],
    murkrow: ["Tasty Mushroom", "Bean Sausage", "Greengrass Soybeans", "Rousing Coffee"],
    ribombee: ["Honey", "Greengrass Corn", "Pure Oil"],
    cutiefly: ["Honey", "Greengrass Corn", "Pure Oil"],
    sandslash: ["Plump Pumpkin", "Soft Potato", "Greengrass Corn"],
    sandshrew: ["Plump Pumpkin", "Soft Potato", "Greengrass Corn"],
    hawlucha: ["Fiery Herb", "Bean Sausage", "Warming Ginger"],
    plusle: ["Fancy Apple"],
    "toxtricity (amped)": ["Moomoo Milk"],
    "toxtricity (amped form)": ["Moomoo Milk"]
  };

  slots.forEach(s => {
    if (!s || s.isEmpty || !s.species) return;
    if (s.ingA) activeSet.add(s.ingA);
    if (s.ingB) activeSet.add(s.ingB);
    if (s.ingC) activeSet.add(s.ingC);
    const spLower = s.species.toLowerCase();
    if (drawPools[spLower]) {
      drawPools[spLower].forEach(i => activeSet.add(i));
    }
  });

  const activeIngredients = Array.from(activeSet);
  const allIngredients = Object.keys(INGREDIENT_BASE_STRENGTH);
  const otherIngredients = allIngredients.filter(i => !activeSet.has(i));

  return {
    activeIngredients,
    otherIngredients,
    all: [...activeIngredients, ...otherIngredients]
  };
}

/**
 * Resolves the effective evaluation level for a slot given the global benchmark and per-card override.
 */
export function resolveEffectiveSlotLevel(slot, benchmarkLevel = 'Actual') {
  if (!slot || slot.isEmpty) return 30;
  if (slot.overrideLevel !== null && slot.overrideLevel !== undefined) {
    return slot.overrideLevel;
  }
  const actLvl = slot.actualLevel || 30;
  if (benchmarkLevel && benchmarkLevel !== 'Actual' && benchmarkLevel !== 'Current' && benchmarkLevel !== 'C') {
    const parsed = parseInt(benchmarkLevel);
    if (Number.isFinite(parsed)) return parsed;
  }
  return actLvl;
}

/**
 * Evaluates a single comparison slot in complete isolation at `evalLevel` under shared `baselineEnv`.
 */
export function evaluateSlotAtLevel(slot, evalLevel, baselineEnv) {
  if (!slot || slot.isEmpty || !slot.species) return null;
  const stats = getPokemonStats(slot.species);
  if (!stats) return null;

  const subskillsArray = [10, 25, 50, 70, 80]
    .filter(lvl => !!slot.subskills?.[lvl])
    .map(lvl => ({ level: lvl, name: slot.subskills[lvl] }));

  const isolatedEventCfg = {
    ...normalizeEventConfig(baselineEnv.eventConfig),
    _period: 'daily',
    _externalHBStacks: Math.max(0, Math.min(4, parseInt(baselineEnv.externalHBStacks) || 0))
  };
  if (baselineEnv.energyMode === 'decay') {
    isolatedEventCfg._energyMode = 'decay';
  } else if (baselineEnv.energyMode === 'custom') {
    isolatedEventCfg._overrideEnergyFactor = resolveBaselineEnergyFactor('custom', baselineEnv.customEnergyMult, baselineEnv.eventConfig);
  } else {
    isolatedEventCfg._energyMode = 'max';
    isolatedEventCfg._overrideEnergyFactor = ENERGY_FACTOR;
  }

  const prod = calcProduction(
    stats.name,
    evalLevel,
    resolveEffectiveNature(slot.nature || 'Hardy', !!slot.minted),
    subskillsArray,
    slot.ingB,
    slot.ingC,
    slot.evolutions || 0,
    slot.skillSeeds || 0,
    baselineEnv.favBerries || [],
    baselineEnv.areaBonus || 0,
    !!baselineEnv.isMaxSkillInvestment,
    baselineEnv.activeMealIngredients || {},
    baselineEnv.expertSettings || null,
    isolatedEventCfg,
    slot.mainSkill || null,
    slot.ingA || null,
    slot.sleepHours || 0
  );

  if (!prod || prod.error) return null;

  // Compute deterministic specific ingredient yields (regular unlocked A/B/C drops + Ingredient Draw S pool share if any)
  const combinedIngYields = { ...(prod.ingYields || {}) };
  if (Array.isArray(prod.skillYields)) {
    prod.skillYields.forEach(sy => {
      if (Array.isArray(sy.pool) && sy.pool.length > 0 && Number.isFinite(sy.drawShare)) {
        sy.pool.forEach(pIng => {
          combinedIngYields[pIng] = (combinedIngYields[pIng] || 0) + sy.drawShare;
        });
      }
    });
  }

  const totalRegularIngPerDay = Object.values(prod.ingYields || {}).reduce((a, b) => a + b, 0);
  const totalCombinedIngPerDay = Object.values(combinedIngYields).reduce((a, b) => a + b, 0);

  const totalStr = prod.totalStrength || 0;
  const berryStr = prod.dailyBerryStrength || 0;
  const ingStr = prod.dailyIngredientStrength || 0;
  const skillStr = prod.dailySkillStrength || 0;

  return {
    level: evalLevel,
    stats,
    prod,
    combinedIngYields,
    totalRegularIngPerDay,
    totalCombinedIngPerDay,
    dailyBerries: parseFloat(prod.totalBerries) || 0,
    skillBerries: prod.skillBerriesSelf || 0,
    skillBerryStrength: prod.skillBerryStrength || 0,
    berryStrength: berryStr,
    ingStrength: ingStr,
    skillStrength: skillStr,
    totalStrength: totalStr,
    expectedSkills: parseFloat(prod.expectedSkills) || 0,
    berryPct: totalStr > 0 ? (berryStr / totalStr) * 100 : 0,
    ingPct: totalStr > 0 ? (ingStr / totalStr) * 100 : 0,
    skillPct: totalStr > 0 ? (skillStr / totalStr) * 100 : 0
  };
}

/**
 * Determines the shared skill comparison unit across populated evaluations when Focus === 'mainSkill'.
 */
export function resolveSharedSkillMetricDescriptor(evalList, mainSkillMetricMode = 'output') {
  if (mainSkillMetricMode === 'procs') {
    return { mode: 'procs', unit: 'procs/day', decimals: 2, prefix: '' };
  }

  const valid = evalList.filter(Boolean);
  if (valid.length === 0) {
    return { mode: 'strength', unit: 'Skill Str/day', decimals: 0, prefix: '+' };
  }

  const firstType = valid[0].prod.skillType || '';
  const allSameNonEmptyType = firstType && valid.every(e => e.prod.skillType === firstType);

  if (allSameNonEmptyType) {
    const typeUnitMap = {
      energy: { mode: 'yield', unit: 'Energy/day', decimals: 1, prefix: '+' },
      pot_expansion: { mode: 'yield', unit: 'Pot/day', decimals: 1, prefix: '+' },
      tasty_chance: { mode: 'yield', unit: '% Crit/day', decimals: 1, prefix: '+' },
      ingredients: { mode: 'yield', unit: 'Skill Ing/day', decimals: 1, prefix: '+' },
      berries: { mode: 'yield', unit: 'Skill Berries/day', decimals: 1, prefix: '+' },
      berries_self: { mode: 'yield', unit: 'Skill Berries/day', decimals: 1, prefix: '+' },
      dream_shards: { mode: 'yield', unit: 'Shards/day', decimals: 0, prefix: '+' }
    };
    if (typeUnitMap[firstType]) {
      return typeUnitMap[firstType];
    }
  }

  // Fallback to Skill Strength if any candidate deals skill strength, else dailySkillYield
  const anySkillStr = valid.some(e => (e.skillStrength || 0) > 0);
  if (anySkillStr) {
    return { mode: 'strength', unit: 'Skill Str/day', decimals: 0, prefix: '+' };
  }
  return { mode: 'yield', unit: 'Skill Output/day', decimals: 1, prefix: '+' };
}

/**
 * Extracts the numerical focus metric for Winner Highlighting, Relative Deltas, and Level Curves.
 */
export function extractFocusMetricValue(evalItem, focusMode, focusIngredient, skillDesc) {
  if (!evalItem) {
    return { value: 0, secondary: 0, formatted: '0', unit: '/day', decimals: 1, prefix: '' };
  }

  if (focusMode === 'berryOutput') {
    const skillBerryStr = evalItem.skillBerryStrength || 0;
    const skillBerries = evalItem.skillBerries || 0;
    const val = (evalItem.berryStrength || 0) + skillBerryStr;
    const berries = (evalItem.dailyBerries || 0) + skillBerries;
    return {
      value: val,
      secondary: berries,
      formatted: `+${Math.round(val).toLocaleString()} Str (${berries.toFixed(1)}/d)`,
      shortFormatted: `+${Math.round(val).toLocaleString()}`,
      subFormatted: `${berries.toFixed(1)} berries/d`,
      unit: 'Berry Str/day',
      decimals: 0,
      prefix: '+'
    };
  }

  if (focusMode === 'specificIngredient') {
    const ingName = focusIngredient || 'Fancy Apple';
    const qty = evalItem.combinedIngYields?.[ingName] || 0;
    const baseVal = INGREDIENT_BASE_STRENGTH[ingName] || 90;
    return {
      value: qty,
      secondary: Math.round(qty * baseVal),
      formatted: `${qty.toFixed(1)} /day`,
      shortFormatted: `${qty.toFixed(1)}`,
      subFormatted: `${ingName}/day`,
      unit: '/day',
      decimals: 1,
      prefix: ''
    };
  }

  if (focusMode === 'mainSkill') {
    const desc = skillDesc || { mode: 'strength', unit: 'Skill Str/day', decimals: 0, prefix: '+' };
    if (desc.mode === 'procs') {
      const p = evalItem.expectedSkills || 0;
      return {
        value: p,
        secondary: evalItem.skillStrength || 0,
        formatted: `${p.toFixed(2)} procs/day`,
        shortFormatted: `${p.toFixed(2)}`,
        subFormatted: `Lv.${evalItem.prod.skillLevel} ${evalItem.prod.mainSkill}`,
        unit: 'procs/day',
        decimals: 2,
        prefix: ''
      };
    }
    if (desc.mode === 'yield') {
      const y = Number(evalItem.prod.dailySkillYield) || 0;
      return {
        value: y,
        secondary: evalItem.expectedSkills || 0,
        formatted: `${desc.prefix}${y.toFixed(desc.decimals)} ${desc.unit}`,
        shortFormatted: `${desc.prefix}${y.toFixed(desc.decimals)}`,
        subFormatted: `${evalItem.expectedSkills.toFixed(2)} procs/d`,
        unit: desc.unit,
        decimals: desc.decimals,
        prefix: desc.prefix
      };
    }
    const s = evalItem.skillStrength || 0;
    return {
      value: s,
      secondary: evalItem.expectedSkills || 0,
      formatted: `+${Math.round(s).toLocaleString()} Str/day`,
      shortFormatted: `+${Math.round(s).toLocaleString()}`,
      subFormatted: `${evalItem.expectedSkills.toFixed(2)} procs/d`,
      unit: 'Str/day',
      decimals: 0,
      prefix: '+'
    };
  }

  // Default: 'totalStrength'
  const tot = evalItem.totalStrength || 0;
  return {
    value: tot,
    secondary: 0,
    formatted: `+${Math.round(tot).toLocaleString()} Str/day`,
    shortFormatted: `+${Math.round(tot).toLocaleString()}`,
    subFormatted: `B ${evalItem.berryPct.toFixed(0)}% • I ${evalItem.ingPct.toFixed(0)}% • S ${evalItem.skillPct.toFixed(0)}%`,
    unit: 'Str/day',
    decimals: 0,
    prefix: '+'
  };
}

function describeMilestoneUnlock(slot, level, focusMode, focusIngredient) {
  const tags = [];
  if (level === 30 && slot.ingB) {
    const isTarget = focusMode === 'specificIngredient' && slot.ingB === focusIngredient;
    tags.push(`Slot B: ${slot.ingB}${isTarget ? ' ' : ''}`);
  }
  if (level === 60 && slot.ingC) {
    const isTarget = focusMode === 'specificIngredient' && slot.ingC === focusIngredient;
    tags.push(`Slot C: ${slot.ingC}${isTarget ? ' ' : ''}`);
  }
  const sub = slot.subskills?.[level];
  if (sub) {
    tags.push(SUBSKILL_SHORT_CODES[sub] || sub);
  }
  return tags.join(' + ');
}

/**
 * Analyzes a single slot's level scaling across checkpoints (10, 25, 29, 30, 50, 59, 60, 70, 80)
 * to detect:
 *  1) Peak Power Spike Badge (milestone with largest % gain & its cause)
 *  2) Optimal Stopping Level Warning (e.g., A-A-B or A-B-C dilution at Lv. 30 or Lv. 60)
 */
export function analyzeSlotBreakpoints(slot, baselineEnv, focusMode, focusIngredient, skillDesc) {
  if (!slot || slot.isEmpty || !slot.species) return null;

  const checkpoints = [10, 25, 29, 30, 50, 59, 60, 70, 80];
  const evalByLevel = {};
  const metricByLevel = {};

  checkpoints.forEach(lvl => {
    const ev = evaluateSlotAtLevel(slot, lvl, baselineEnv);
    evalByLevel[lvl] = ev;
    metricByLevel[lvl] = extractFocusMetricValue(ev, focusMode, focusIngredient, skillDesc);
  });

  // 1. Largest Power Spike detection across unlock transitions
  const transitions = [
    { from: 10, to: 25 },
    { from: 25, to: 30 },
    { from: 30, to: 50 },
    { from: 50, to: 60 },
    { from: 60, to: 70 },
    { from: 70, to: 80 }
  ];

  const currentActualLvl = slot.overrideLevel ?? slot.actualLevel ?? 30;
  let bestSpike = null;
  let bestFutureSpike = null;
  transitions.forEach(({ from, to }) => {
    const vFrom = metricByLevel[from]?.value || 0;
    const vTo = metricByLevel[to]?.value || 0;
    const absGain = vTo - vFrom;
    if (absGain <= 0) return;

    let pctGain = 0;
    if (vFrom > 0.0001) {
      pctGain = ((vTo - vFrom) / vFrom) * 100;
    } else if (vTo > 0) {
      pctGain = 100;
    }

    const cause = describeMilestoneUnlock(slot, to, focusMode, focusIngredient) || 'Level Scaling';
    const spikeObj = {
      level: to,
      fromLevel: from,
      pctGain,
      absGain,
      cause,
      wasZeroUnlock: vFrom <= 0.0001 && vTo > 0
    };
    if (!bestSpike || pctGain > bestSpike.pctGain || (vFrom === 0 && absGain > bestSpike.absGain)) {
      bestSpike = spikeObj;
    }
    if (to > currentActualLvl) {
      if (!bestFutureSpike || pctGain > bestFutureSpike.pctGain || (vFrom === 0 && absGain > bestFutureSpike.absGain)) {
        bestFutureSpike = spikeObj;
      }
    }
  });

  // Overall peak checkpoint among [29, 30, 50, 59, 60, 70, 80]
  const peakCandidates = [29, 30, 50, 59, 60, 70, 80];
  let maxVal = -1;
  let maxLvl = 80;
  peakCandidates.forEach(lvl => {
    const v = metricByLevel[lvl]?.value || 0;
    if (v > maxVal + 1e-6) {
      maxVal = v;
      maxLvl = lvl;
    }
  });

  let spikeBadge = null;
  const chosenSpike = (bestFutureSpike && bestFutureSpike.pctGain >= 3) ? bestFutureSpike : null;
  if (maxVal > 0 && chosenSpike) {
    if (chosenSpike.wasZeroUnlock) {
      spikeBadge = {
        type: 'unlock',
        level: chosenSpike.level,
        text: `Unlocks at Lv. ${chosenSpike.level} (${chosenSpike.cause})`,
        detail: `Target output begins at Lv. ${chosenSpike.level} via ${chosenSpike.cause}.`
      };
    } else {
      const label = chosenSpike.pctGain >= 25 ? 'Next Major Spike' : 'Next Spike';
      spikeBadge = {
        type: 'spike',
        level: chosenSpike.level,
        text: `${label} at Lv. ${chosenSpike.level} (+${chosenSpike.pctGain.toFixed(0)}% from ${chosenSpike.cause})`,
        detail: `Jumps from ${metricByLevel[chosenSpike.fromLevel].shortFormatted} at Lv.${chosenSpike.fromLevel} to ${metricByLevel[chosenSpike.level].shortFormatted} at Lv.${chosenSpike.level}.`
      };
    }
  } else if (maxVal > 0 && bestSpike && currentActualLvl >= bestSpike.level) {
    const lv80Gain = (currentActualLvl < 80 && bestFutureSpike)
      ? ` Next: Lv.${bestFutureSpike.level} (+${bestFutureSpike.pctGain.toFixed(0)}%).`
      : '';
    spikeBadge = {
      type: 'none',
      level: currentActualLvl,
      text: `Past Main Spike (Lv. ${currentActualLvl})`,
      detail: `Already unlocked Lv.${bestSpike.level} (${bestSpike.cause}).${lv80Gain}`
    };
  } else if (maxVal <= 0 && focusMode === 'specificIngredient') {
    spikeBadge = {
      type: 'none',
      level: null,
      text: `Does not produce ${focusIngredient}`,
      detail: `Change Slot B/C ingredients in Quick Edit or choose another target ingredient.`
    };
  }

  // 2. Optimal Stopping Level & Dilution Detection with Strict >= 5% Minimum Worth-It Rule
  let stoppingWarning = null;
  const v29 = metricByLevel[29]?.value || 0;
  const v30 = metricByLevel[30]?.value || 0;
  const v50 = metricByLevel[50]?.value || 0;
  const v59 = metricByLevel[59]?.value || 0;
  const v60 = metricByLevel[60]?.value || 0;
  const v70 = metricByLevel[70]?.value || 0;
  const v80 = metricByLevel[80]?.value || 0;

  const peak1to29 = v29;
  const peak30to59 = Math.max(v30, v50, v59);
  const peak60plus = Math.max(v60, v70, v80);

  const dropAt30Pct = v29 > 0.001 ? ((v30 - v29) / v29) * 100 : 0;
  const dropAt60Pct = v59 > 0.001 ? ((v60 - v59) / v59) * 100 : 0;

  const gain70Pct = v60 > 0.001 ? ((v70 - v60) / v60) * 100 : 0;
  const gain80Pct = v60 > 0.001 ? ((v80 - v60) / v60) * 100 : 0;
  const maxGainPast60 = Math.max(gain70Pct, gain80Pct);

  if (maxVal > 0) {
    if (dropAt30Pct < -2.0 && peak1to29 > Math.max(peak30to59, peak60plus) + 0.01) {
      // Classic A-B-C where only Slot A matches target ingredient!
      stoppingWarning = {
        isWarning: true,
        type: 'dilution',
        stopRange: 'Lv. 1–29',
        gainPast60: maxGainPast60,
        text: `Stop at Lv. 29 (Lv. 30 [${slot.ingB}] dilutes target ingredient by ${Math.abs(dropAt30Pct).toFixed(0)}%)`,
        shortText: `Stop at Lv. 29 (Lv. 30 dilutes target ingredient)`
      };
    } else if (dropAt60Pct < -2.0 && peak30to59 > peak60plus + 0.01) {
      // Classic A-A-B or A-B-C Lv. 60 dilution!
      stoppingWarning = {
        isWarning: true,
        type: 'dilution',
        stopRange: 'Lv. 30–59',
        gainPast60: maxGainPast60,
        text: `Stop at Lv. 59 (Lv. 60 [${slot.ingC}] dilutes target ingredient by ${Math.abs(dropAt60Pct).toFixed(0)}%)`,
        shortText: `Stop at Lv. 59 (Lv. 60 dilutes target ingredient)`
      };
    } else if (dropAt60Pct < -2.0 && peak60plus >= peak30to59) {
      // Lv. 60 dips temporarily, but Lv. 70/80 subskill recovers
      stoppingWarning = {
        isWarning: true,
        type: 'dilution',
        stopRange: 'Hold Lv. 59 until 70+',
        gainPast60: maxGainPast60,
        text: `Hold at Lv. 59 (Lv. 60 [${slot.ingC}] dilutes target ingredient by ${Math.abs(dropAt60Pct).toFixed(0)}%) until Lv. 70/80 subskills recover`,
        shortText: `Hold at Lv. 59 until Lv. 70/80`
      };
    } else if (maxGainPast60 < 5.0) {
      // Diminishing Returns Rule: Pushing past Lv. 60 yields < 5% gain at both Lv. 70 and Lv. 80
      const g80Str = maxGainPast60 > 0 ? `+${maxGainPast60.toFixed(1)}%` : `${maxGainPast60.toFixed(1)}%`;
      stoppingWarning = {
        isWarning: true,
        type: 'diminishing',
        stopRange: 'Lv. 60',
        gainPast60: maxGainPast60,
        text: `Optimal Stop: Lv. 60 (<5% gain at 70/80: only ${g80Str} at Lv. 80)`,
        shortText: `Optimal Stop: Lv. 60 (<5% gain at 70/80)`
      };
    } else {
      // Meaningful Power Spike (>= 5% gain past Lv. 60)
      let targetLevelStr = 'Lv. 70/80';
      let bestGain = Math.round(maxGainPast60);
      if (gain70Pct >= 5.0 && gain80Pct >= 5.0) {
        targetLevelStr = 'Lv. 70/80';
        bestGain = Math.round(gain80Pct);
      } else if (gain80Pct >= 5.0) {
        targetLevelStr = 'Lv. 80';
        bestGain = Math.round(gain80Pct);
      } else if (gain70Pct >= 5.0) {
        targetLevelStr = 'Lv. 70';
        bestGain = Math.round(gain70Pct);
      }

      stoppingWarning = {
        isWarning: false,
        type: 'worth_it',
        stopRange: targetLevelStr,
        gainPast60: maxGainPast60,
        text: `Worth Pushing to ${targetLevelStr} (+${bestGain}% gain past Lv. 60)`,
        shortText: `Worth Pushing to ${targetLevelStr} (+${bestGain}% gain)`
      };
    }
  }

  return {
    evalByLevel,
    metricByLevel,
    bestSpike,
    spikeBadge,
    stoppingWarning,
    peakValue: maxVal,
    peakLevel: maxLvl
  };
}

/**
 * Full comparison orchestrator across 2–5 slots:
 * - Evaluates each slot at its current comparison level
 * - Computes Winner Highlighting & Relative Delta Badges
 * - Evaluates Milestone Scaling Matrix (Actual, 30, 50, 60, 70, 80) + Crossover Points
 * - Computes Optimal Power Spikes & Stopping Warnings per slot
 */
export function analyzeComparisonWorkspace(compState, globalHelpers = {}) {
  const {
    ISLAND_DB = {},
    defaultFavBerries = [],
    isMaxSkillInvestment = undefined,
    activeMealIngredients = {},
    eventConfig = undefined,
    expertSettings = undefined,
    expertBonus = undefined,
    externalHBStacks = undefined,
    energyMode = undefined
  } = globalHelpers;

  const islandName = compState.island || 'Greengrass Isle';
  const islandInfo = ISLAND_DB[islandName] || { type: 'custom', defaultBerries: [] };
  const effectiveEventCfg = eventConfig !== undefined ? eventConfig : compState.eventConfig;
  const effectiveExpertBonus = expertBonus !== undefined ? expertBonus : (compState.expertBonus || 'none');
  const resolvedEnv = expertSettings
    ? resolveEffectiveBerriesAndExpert(defaultFavBerries, expertSettings, effectiveEventCfg)
    : resolveEffectiveBerriesAndExpert({
        islandName,
        islandInfo,
        defaultFavBerries,
        expertBonus: effectiveExpertBonus,
        eventConfig: effectiveEventCfg
      });

  const effectiveMaxSeeds = isMaxSkillInvestment !== undefined
    ? !!isMaxSkillInvestment
    : !!compState.isMaxSkillInvestment;
  const isHBEnabled = (typeof getHBMode === 'function' ? getHBMode() : 'team') === 'team';
  const effectiveHBStacks = externalHBStacks !== undefined
    ? externalHBStacks
    : (!isHBEnabled ? 0 : (compState.externalHBStacks !== undefined ? compState.externalHBStacks : getTeammateHBStacks()));
  const effectiveEnergyMode = energyMode || compState.energyMode || 'peak';

  const baselineEnv = {
    island: islandName,
    areaBonus: compState.areaBonus || 0,
    favBerries: resolvedEnv.favBerries,
    expertSettings: resolvedEnv.expertSettings,
    isExpertMode: resolvedEnv.isExpertMode,
    energyMode: effectiveEnergyMode,
    customEnergyMult: compState.customEnergyMult ?? 1.92,
    externalHBStacks: effectiveHBStacks,
    isMaxSkillInvestment: effectiveMaxSeeds,
    activeMealIngredients,
    eventConfig: effectiveEventCfg
  };

  const slots = Array.isArray(compState.slots) ? compState.slots : [];
  const focusMode = compState.focusMode || 'totalStrength';
  const ingPool = collectAvailableFocusIngredients(slots);
  let focusIngredient = compState.focusIngredient;
  if (!focusIngredient || (ingPool.activeIngredients.length > 0 && !ingPool.all.includes(focusIngredient))) {
    focusIngredient = ingPool.activeIngredients[0] || ingPool.all[0] || 'Tasty Mushroom';
  }

  // 1. Evaluate all slots at their active comparison level
  const currentEvaluations = slots.map(slot => {
    if (!slot || slot.isEmpty) return null;
    const effLvl = resolveEffectiveSlotLevel(slot, compState.benchmarkLevel);
    return evaluateSlotAtLevel(slot, effLvl, baselineEnv);
  });

  const skillDesc = resolveSharedSkillMetricDescriptor(
    currentEvaluations,
    compState.mainSkillMetricMode || 'output'
  );

  // 2. Extract focus metrics & compute #1 Leader + Relative Delta Badges
  const focusMetrics = currentEvaluations.map(ev =>
    ev ? extractFocusMetricValue(ev, focusMode, focusIngredient, skillDesc) : null
  );

  const populatedValues = focusMetrics
    .map((m, idx) => (m ? { idx, val: m.value } : null))
    .filter(Boolean);

  const leaderValue = populatedValues.length > 0
    ? Math.max(...populatedValues.map(p => p.val))
    : 0;

  const slotCards = slots.map((slot, idx) => {
    const ev = currentEvaluations[idx];
    const fm = focusMetrics[idx];
    if (!slot || slot.isEmpty || !ev || !fm) {
      return {
        slotIndex: idx,
        slot,
        isEmpty: true,
        eval: null,
        focusMetric: null,
        deltaBadge: null,
        breakpoints: null
      };
    }

    const isLeader = leaderValue > 0 && Math.abs(fm.value - leaderValue) < 1e-4;
    let deltaBadge;
    if (leaderValue <= 0) {
      deltaBadge = {
        isLeader: false,
        isZero: true,
        pctOfLeader: 0,
        text: `0.0 ${fm.unit} (No Target Output)`,
        subText: fm.formatted
      };
    } else if (isLeader) {
      const tiedCount = populatedValues.filter(p => Math.abs(p.val - leaderValue) < 1e-4).length;
      deltaBadge = {
        isLeader: true,
        isZero: false,
        pctOfLeader: 100,
        text: tiedCount > 1 ? `Tied #1 Leader` : `#1 Leader`,
        subText: fm.formatted
      };
    } else {
      const pct = (fm.value / leaderValue) * 100;
      const diff = fm.value - leaderValue; // negative
      const diffStr = fm.decimals === 0
        ? `${Math.round(diff).toLocaleString()} ${fm.unit}`
        : `${diff.toFixed(fm.decimals)} ${fm.unit}`;
      deltaBadge = {
        isLeader: false,
        isZero: false,
        pctOfLeader: pct,
        text: `${pct.toFixed(1)}% of Leader (${diffStr})`,
        subText: fm.formatted
      };
    }

    const breakpoints = analyzeSlotBreakpoints(slot, baselineEnv, focusMode, focusIngredient, skillDesc);

    return {
      slotIndex: idx,
      slot,
      isEmpty: false,
      eval: ev,
      focusMetric: fm,
      deltaBadge,
      breakpoints
    };
  });

  // 3. Compute Species Absolute Potential Ceiling for each unique species (keyed by species + Mew skill)
  const activeSlots = slots.filter(s => s && !s.isEmpty && s.species);
  const ceilingKeys = [];
  const seenCeilKeys = new Set();
  activeSlots.forEach(s => {
    const key = s.species === 'Mew' ? `Mew::${s.mainSkill || 'Versatile (Metronome)'}` : s.species;
    if (!seenCeilKeys.has(key)) {
      seenCeilKeys.add(key);
      ceilingKeys.push({ key, species: s.species, mainSkill: s.species === 'Mew' ? s.mainSkill : null });
    }
  });
  const speciesCeilings = ceilingKeys.map(ck => {
    const idealSlot = buildSpeciesIdealCandidate(ck.species, focusMode, focusIngredient, ck.mainSkill);
    if (!idealSlot) return null;

    const curveEvaluations = {};
    const matrixEvaluations = {};

    CURVE_SAMPLE_LEVELS.forEach(lvl => {
      const ev = evaluateSlotAtLevel(idealSlot, lvl, { ...baselineEnv, isMaxSkillInvestment: true });
      curveEvaluations[lvl] = extractFocusMetricValue(ev, focusMode, focusIngredient, skillDesc);
    });

    MILESTONE_LEVELS.forEach(lvl => {
      const ev = evaluateSlotAtLevel(idealSlot, lvl, { ...baselineEnv, isMaxSkillInvestment: true });
      matrixEvaluations[lvl] = extractFocusMetricValue(ev, focusMode, focusIngredient, skillDesc);
    });

    return {
      key: ck.key,
      species: ck.species,
      idealSlot,
      curveEvaluations,
      matrixEvaluations,
      ceilingDesc: idealSlot.ceilingDesc || 'Optimal roll (Ideal Nature + BFS/IFM/HSM + Max Seeds)'
    };
  }).filter(Boolean);

  // Compute % of Species Potential Ceiling for each active slot card
  slotCards.forEach(sc => {
    if (sc.isEmpty || !sc.slot?.species) return;
    const key = sc.slot.species === 'Mew' ? `Mew::${sc.slot.mainSkill || 'Versatile (Metronome)'}` : sc.slot.species;
    const matchCeil = speciesCeilings.find(c => c.key === key) || speciesCeilings.find(c => c.species === sc.slot.species);
    if (matchCeil) {
      const effLvl = resolveEffectiveSlotLevel(sc.slot, compState.benchmarkLevel);
      const ceilEv = evaluateSlotAtLevel(matchCeil.idealSlot, effLvl, { ...baselineEnv, isMaxSkillInvestment: true });
      const ceilFm = extractFocusMetricValue(ceilEv, focusMode, focusIngredient, skillDesc);
      if (ceilFm?.value > 0) {
        const pct = ((sc.focusMetric?.value || 0) / ceilFm.value) * 100;
        sc.speciesCeilingPct = Math.min(100, Math.round(pct * 10) / 10);
      } else {
        sc.speciesCeilingPct = null;
      }
      sc.speciesCeilingVal = ceilFm?.shortFormatted || '';
      sc.speciesCeilingDesc = matchCeil.ceilingDesc;
    }
  });

  // 4. Build Milestone Comparison Matrix & Detect Crossover Points across [Actual, 30, 50, 60, 70, 80]
  const matrixBrackets = [
    { key: 'actual', label: 'Actual Lv.', level: null },
    ...MILESTONE_LEVELS.map(lvl => ({ key: `lv${lvl}`, label: `Lv. ${lvl}`, level: lvl }))
  ];

  let prevFixedWinnerIndices = null;
  const crossovers = [];

  const matrixRows = matrixBrackets.map(bracket => {
    const cells = slotCards.map(sc => {
      if (sc.isEmpty) return null;
      if (bracket.key === 'actual') {
        const actEv = evaluateSlotAtLevel(sc.slot, sc.slot.actualLevel, baselineEnv);
        const actFm = extractFocusMetricValue(actEv, focusMode, focusIngredient, skillDesc);
        return {
          slotIndex: sc.slotIndex,
          level: sc.slot.actualLevel,
          metric: actFm,
          unlockNote: `Lv. ${sc.slot.actualLevel}`
        };
      }
      const m = sc.breakpoints?.metricByLevel?.[bracket.level];
      const prevLvl = bracket.level === 30 ? 25 : (bracket.level === 50 ? 30 : (bracket.level === 60 ? 50 : (bracket.level === 70 ? 60 : 70)));
      const prevM = sc.breakpoints?.metricByLevel?.[prevLvl];
      let stepDeltaPct = null;
      if (prevM && prevM.value > 0.001 && m) {
        stepDeltaPct = ((m.value - prevM.value) / prevM.value) * 100;
      }
      return {
        slotIndex: sc.slotIndex,
        level: bracket.level,
        metric: m,
        stepDeltaPct,
        unlockNote: describeMilestoneUnlock(sc.slot, bracket.level, focusMode, focusIngredient)
      };
    });

    const validVals = cells.filter(Boolean).map(c => c.metric?.value || 0);
    const maxBracketVal = validVals.length > 0 ? Math.max(...validVals) : 0;
    const winnerIndices = [];
    cells.forEach(c => {
      if (!c) return;
      c.isWinner = maxBracketVal > 0 && Math.abs((c.metric?.value || 0) - maxBracketVal) < 1e-4;
      c.pctOfBracketWinner = maxBracketVal > 0 ? ((c.metric?.value || 0) / maxBracketVal) * 100 : 0;
      if (c.isWinner) winnerIndices.push(c.slotIndex);
    });

    // Detect crossover on fixed milestone brackets (30 -> 50 -> 60 -> 70 -> 80)
    let crossoverNote = null;
    if (bracket.level !== null && winnerIndices.length > 0) {
      if (prevFixedWinnerIndices && prevFixedWinnerIndices.length > 0) {
        const prevPrimary = prevFixedWinnerIndices[0];
        if (!winnerIndices.includes(prevPrimary)) {
          const newWinnerCard = slotCards[winnerIndices[0]];
          const oldWinnerCard = slotCards[prevPrimary];
          if (newWinnerCard && oldWinnerCard) {
            crossoverNote = `${newWinnerCard.slot.nickname} overtakes ${oldWinnerCard.slot.nickname} at Lv. ${bracket.level}`;
            crossovers.push({
              level: bracket.level,
              newWinnerSlot: winnerIndices[0],
              oldWinnerSlot: prevPrimary,
              text: crossoverNote
            });
          }
        }
      }
      prevFixedWinnerIndices = winnerIndices;
    }

    return {
      ...bracket,
      maxBracketVal,
      winnerIndices,
      crossoverNote,
      cells
    };
  });

  return {
    baselineEnv,
    focusMode,
    focusIngredient,
    availableIngredients: ingPool,
    skillDesc,
    leaderValue,
    slotCards,
    matrixRows,
    crossovers,
    speciesCeilings
  };
}
