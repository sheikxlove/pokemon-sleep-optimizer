// ============================================================================
// src/teamOptimizer.js
// 100% Exact, Exhaustive Multi-Threaded Web Worker Team Optimizer
// Enforces official Pokémon Sleep "Special Pokémon 1-Per-Team Rule"
// with the explicit "Latios + Latias Eon Duo Exception".
// ============================================================================

import {
  calcFrequency,
  calcIngRate,
  calcProduction,
  INGREDIENT_BASE_STRENGTH,
  BERRY_INFO,
  NATURE_FREQ_MULT,
  NATURE_SKILL_MULT,
  NATURE_ENERGY_MULT,
  SUBSKILL_SKILL,
  SUBSKILL_ING,
  SUBSKILL_SPEED,
  isSubskillUnlocked,
  SECONDS_IN_DAY
} from './calculator.js?v=102';
import { getBerryStrength } from './berryData.js?v=102';
import {
  POKEMON_BASE_STATS,
  getPokemonStats,
  MAIN_SKILLS_DB,
  getSkillResonanceBonus,
  getMewBaseSkillRate
} from './pokemonData.js?v=102';
import { getIsGoodCampActive, getHBMode, getBenchmarkLevel, isCurrentBenchmark } from './state.js?v=102';
import {
  evaluateMonEventModifiers,
  computeCookingEventMetrics,
  getComponentEffectMultiplier
} from './eventPlanner.js?v=102';
import { getVal } from './excelParser.js?v=102';

// ----------------------------------------------------------------------------
// 1. SPECIAL / LEGENDARY POKÉMON DEFINITIONS & INTEGER FLAGS
// ----------------------------------------------------------------------------
export const SPECIAL_POKEMON_SET = new Set([
  'raikou', 'entei', 'suicune', 'cresselia', 'darkrai', 'mew', 'mewtwo', 'latios', 'latias'
]);

/**
 * Returns fast integer flag:
 * 0 = Standard Pokémon (unlimited per team)
 * 1 = Standard Special Pokémon (Raikou, Entei, Suicune, Cresselia, Darkrai, Mew, Mewtwo, etc.)
 * 2 = Latios
 * 3 = Latias
 */
export function getSpecialFlag(speciesName, stats = null) {
  if (!speciesName) return 0;
  const lower = speciesName.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (lower.includes('latios')) return 2;
  if (lower.includes('latias')) return 3;
  if (
    SPECIAL_POKEMON_SET.has(lower) ||
    (stats && (stats.classification === 'Special Pokémon' || stats.isSpecial || stats.isLegendary))
  ) {
    return 1;
  }
  return 0;
}

/**
 * Validates whether a full 5-member team satisfies the Special Pokémon Legality Rule:
 * - At most ONE Special Pokémon (flag > 0)
 * - EXCEPT if the only Special Pokémon are exactly ONE Latios (2) and ONE Latias (3).
 */
export function isLegalSpecialTeam(f1, f2, f3, f4, f5) {
  let specCount = 0;
  let hasLatios = false;
  let hasLatias = false;

  const flags = Array.isArray(f1) ? f1 : [f1, f2, f3, f4, f5];
  for (let i = 0; i < flags.length; i++) {
    const f = flags[i] || 0;
    if (f > 0) {
      specCount++;
      if (f === 2) {
        if (hasLatios) return false;
        hasLatios = true;
      } else if (f === 3) {
        if (hasLatias) return false;
        hasLatias = true;
      }
    }
  }

  if (specCount <= 1) return true;
  if (specCount === 2 && hasLatios && hasLatias) return true;
  return false;
}

// ----------------------------------------------------------------------------
// 2. CANONICAL INGREDIENTS LIST & INDEXING (Exact 20 Official Ingredients: 0..19)
// ----------------------------------------------------------------------------
export const CANONICAL_INGREDIENTS = [
  'Fancy Apple',         // 0
  'Moomoo Milk',         // 1
  'Greengrass Soybeans', // 2
  'Honey',               // 3
  'Bean Sausage',        // 4
  'Warming Ginger',      // 5
  'Snoozy Tomato',       // 6
  'Fancy Egg',           // 7
  'Pure Oil',            // 8
  'Soft Potato',         // 9
  'Fiery Herb',          // 10
  'Greengrass Corn',     // 11
  'Soothing Cacao',      // 12
  'Rousing Coffee',      // 13
  'Slowpoke Tail',       // 14
  'Large Leek',          // 15
  'Tasty Mushroom',      // 16
  'Glossy Avocado',      // 17
  'Plump Pumpkin',       // 18
  'Snackable Nuts'       // 19
];

export const NUM_INGREDIENTS = CANONICAL_INGREDIENTS.length;
export const INGREDIENTS_ORDER = CANONICAL_INGREDIENTS;

export const INGREDIENT_INDEX_MAP = {};
CANONICAL_INGREDIENTS.forEach((name, i) => {
  INGREDIENT_INDEX_MAP[name] = i;
});

export const INGREDIENT_BASE_VALS = CANONICAL_INGREDIENTS.map(name => INGREDIENT_BASE_STRENGTH[name] || 90);

// Pre-sorted ingredient indices by base strength descending (Slowpoke Tail -> Apple)
export const SORTED_ING_INDICES = INGREDIENT_BASE_VALS
  .map((val, idx) => ({ val, idx }))
  .sort((a, b) => b.val - a.val)
  .map(x => x.idx);

export const FLOAT_STRIDE = 80;
export const INT_STRIDE = 16;
export const LUT_NEG_OFFSET = 200; // Covers -100.0 to +400.0 energy/day in 0.5 increments (for Darkrai non-Dark drain)
export const LUT_INFLOW_STEPS = 1001; // (-100.0 .. +400.0) in 0.5 increments
export const LUT_BANK_MAX = 120;

/**
 * Legacy helper retained for backward compatibility; returns single 100%-baseline LUT.
 */
export function buildEnergyLookupTables(morningBase = 100, morningBank = 0, bonusMealEnergy = false) {
  const speedTable = new Float32Array(500);
  const bedtimeEnergyTable = new Int16Array(500);
  const steps = 96; // 96 10-minute intervals in 16 waking hours (-96 natural energy decay)

  for (let heal = 0; heal < 500; heal++) {
    const stepInflow = heal / steps;
    let e = Math.min(150, morningBase + morningBank);
    let totalSpd = 0;
    for (let s = 0; s < steps; s++) {
      if (s === 8 || s === 40 || s === 72) {
        const mealGain = (e >= 81 ? 1 : (e >= 61 ? 2 : (e >= 41 ? 3 : (e >= 21 ? 4 : 5)))) + (bonusMealEnergy ? 5 : 0);
        e = Math.min(150, e + mealGain);
      }
      let spd = 1.0;
      if (e >= 80) spd = 2.2222;
      else if (e >= 60) spd = 1.92;
      else if (e >= 40) spd = 1.72;
      else spd = 1.00;
      totalSpd += spd;
      e = Math.min(150, Math.max(0, e + stepInflow - 1.0));
    }
    const avgSpd = totalSpd / steps;
    speedTable[heal] = avgSpd;
    bedtimeEnergyTable[heal] = Math.round(e);
  }
  return { speedTable, bedtimeEnergyTable };
}

/**
 * Builds O(1) lookup tables parameterized by:
 * - erbTier: 0 (100% morning wake baseline), 1 (105% morning wake baseline for ERB holder), 2 (88% morning wake baseline for -Energy nature with 0x team ERB)
 * - bankVal: 0..120 (0 when morningTriggerBank is false, 0..120 when true)
 * - healHalf: 0..1000 (daily net inflow -100.0..+400.0 in 0.5 increments via LUT_NEG_OFFSET)
 * Exact 1:1 math with simulateDailyEnergyCurve in teamAnalysis.js.
 */
export function buildMultiTierEnergyTables(hasMorningBank = false, bonusMealEnergy = false) {
  const erbBases = [100, 105, 88];
  const bankStride = hasMorningBank ? (LUT_BANK_MAX + 1) : 1;
  const totalEntries = erbBases.length * bankStride * LUT_INFLOW_STEPS;
  const speedTable = new Float32Array(totalEntries);
  const bedtimeEnergyTable = new Int16Array(totalEntries);
  const steps = 96;

  for (let erb = 0; erb < erbBases.length; erb++) {
    const morningBase = erbBases[erb];
    for (let bank = 0; bank < bankStride; bank++) {
      const initEnergy = Math.min(150, morningBase + (hasMorningBank ? bank : 0));
      const baseOffset = (erb * bankStride + bank) * LUT_INFLOW_STEPS;
      for (let h = 0; h < LUT_INFLOW_STEPS; h++) {
        const stepInflow = ((h - LUT_NEG_OFFSET) * 0.5) / steps;
        let e = initEnergy;
        let totalSpd = 0;
        for (let s = 0; s < steps; s++) {
          if (s === 8 || s === 40 || s === 72) {
            const mealGain = (e >= 81 ? 1 : (e >= 61 ? 2 : (e >= 41 ? 3 : (e >= 21 ? 4 : 5)))) + (bonusMealEnergy ? 5 : 0);
            e = Math.min(150, e + mealGain);
          }
          let spd = 1.0;
          if (e >= 80) spd = 2.2222;
          else if (e >= 60) spd = 1.92;
          else if (e >= 40) spd = 1.72;
          else spd = 1.00;
          totalSpd += spd;
          e = Math.min(150, Math.max(0, e + stepInflow - 1.0));
        }
        const avgSpd = totalSpd / steps;
        speedTable[baseOffset + h] = avgSpd;
        bedtimeEnergyTable[baseOffset + h] = Math.round(e);
      }
    }
  }
  return { speedTable, bedtimeEnergyTable, bankStride };
}

// Skill type codes for fast typed evaluations
export const SKILL_CODE = {
  NORMAL: 0,
  HELPER_BOOST_ELECTRIC: 1, // Raikou (INSTANT_TEAM_HELPS)
  HELPER_BOOST_FIRE: 2,     // Entei (INSTANT_TEAM_HELPS)
  HELPER_BOOST_WATER: 3,    // Suicune (INSTANT_TEAM_HELPS)
  BERRY_BURST_LATIOS: 4,    // Draco Meteor (TEAMMATE_BERRY_PULL)
  BERRY_BURST_GENERIC: 5,   // Mimikyu / Swalot / Braviary (TEAMMATE_BERRY_PULL)
  PLUS: 6,
  MINUS: 7,
  EXTRA_HELPFUL: 8,         // EXTRA_HELPFUL_TARGETED
  COOKING_POWER_UP: 9,      // POT_EXPANSION
  TASTY_CHANCE: 10,         // CRIT_BOOST
  PSYSTRIKE: 11,
  ENERGY_TEAM: 12,          // E4E, Lunar Blessing
  ENERGY_CHEER: 13,         // Energizing Cheer S
  ENERGY_HEAL_PULSE: 14,    // Heal Pulse (2 allies)
  ENERGY_SELF: 15,          // Charge Energy S
  SKILL_COPY: 16,           // Transform / Mimic (SKILL_COPY)
  ENERGY_NUZZLE: 17,        // Nuzzle (Targeted Energy)
  BAD_DREAMS: 18            // Bad Dreams (Darkrai team non-Dark energy drain + direct strength)
};

export function hashSpeciesId(speciesName) {
  const clean = (speciesName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  let h = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    h ^= clean.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h | 0) || 1;
}

// Type index mappings
export const TYPE_INDEX_MAP = {
  'electric': 0, 'fire': 1, 'water': 2, 'grass': 3, 'psychic': 4,
  'dragon': 5, 'dark': 6, 'ice': 7, 'normal': 8, 'fighting': 9,
  'flying': 10, 'poison': 11, 'ground': 12, 'rock': 13, 'bug': 14,
  'ghost': 15, 'steel': 16, 'fairy': 17
};

export function getPokemonTypeIndex(stats, speciesName = '') {
  if (!stats) return -1;
  const berryName = (stats.berry || '').toLowerCase().replace(/\s*berry$/, '').trim();
  const berryToType = {
    'grepa': 0, 'leppa': 1, 'oran': 2, 'durin': 3, 'mago': 4,
    'yache': 5, 'wiki': 6, 'rawst': 7, 'persim': 8, 'cheri': 9,
    'pamtre': 10, 'chesto': 11, 'figy': 12, 'sitrus': 13, 'lum': 14,
    'bluk': 15, 'belue': 16, 'pecha': 17
  };
  return berryToType[berryName] !== undefined ? berryToType[berryName] : -1;
}

// ----------------------------------------------------------------------------
// 3. CANONICAL SKILL METADATA & PRE-COMPUTED CANDIDATE MATRIX BUILDER
// ----------------------------------------------------------------------------
function resolveOptSkillMetadata(mainSkillName, variant = null) {
  let raw = (mainSkillName || '').trim();
  let clean = raw;
  let v = variant;
  if (clean.startsWith('Versatile (')) {
    const vm = clean.match(/^Versatile\s*\((.*?)\)$/i);
    if (vm) clean = vm[1].trim();
  }
  if (clean.includes('(')) {
    const match = clean.match(/(.*?)\s*\((.*?)\)/);
    if (match) {
      if (MAIN_SKILLS_DB[match[1].trim()]) {
        clean = match[1].trim();
        if (!v) v = match[2].trim();
      } else if (MAIN_SKILLS_DB[match[2].trim()]) {
        clean = match[2].trim();
      }
    }
  }
  const variants = MAIN_SKILLS_DB[clean];
  let data = null;
  if (variants && variants.length > 0) {
    if (v) {
      data = variants.find(s => s.skill_name === clean && s.skill_variant === v)
        || variants.find(s => s.skill_variant === v)
        || variants.find(s => s.skill_name === clean)
        || variants[0];
    } else {
      data = variants.find(s => s.skill_name === clean) || variants[0];
    }
  }
  return { cleanName: clean, skillData: data };
}

function getOptComponentValue(component, level, sameTypeCount = 1) {
  if (!component || !component.levels || component.levels.length === 0) return 0;
  const avail = component.levels.map(l => l.level).sort((a, b) => a - b);
  const target = Math.min(level, avail[avail.length - 1]);
  const found = component.levels.find(l => l.level === target) || component.levels[0];
  if (!found) return 0;
  if (typeof found.value === 'object') {
    if (found.value.base !== undefined) return found.value.base;
    const clampedCount = Math.min(5, Math.max(1, sameTypeCount));
    const typeKey = `same_type_x${clampedCount}`;
    if (found.value[typeKey]) return found.value[typeKey].self || 0;
    const speciesKey = `species_${clampedCount}`;
    if (found.value[speciesKey]) return found.value[speciesKey].self || 0;
    if (found.value.same_type_x1) return found.value.same_type_x1.self || 0;
    if (found.value.species_1) return found.value.species_1.self || 0;
    if (found.value.min !== undefined && found.value.max !== undefined) return (found.value.min + found.value.max) / 2;
    return 0;
  }
  return Number(found.value) || 0;
}

function getOptComponentTeamBonus(component, level, sameTypeCount = 1) {
  if (!component || !component.levels || component.levels.length === 0) return 0;
  const avail = component.levels.map(l => l.level).sort((a, b) => a - b);
  const target = Math.min(level, avail[avail.length - 1]);
  const found = component.levels.find(l => l.level === target) || component.levels[0];
  if (!found || typeof found.value !== 'object') return 0;
  if (found.value.team_bonus !== undefined) return found.value.team_bonus;
  const clampedCount = Math.min(5, Math.max(1, sameTypeCount));
  const typeKey = `same_type_x${clampedCount}`;
  if (found.value[typeKey]) return found.value[typeKey].member || 0;
  const speciesKey = `species_${clampedCount}`;
  if (found.value[speciesKey]) return found.value[speciesKey].member || 0;
  if (found.value.same_type_x1) return found.value.same_type_x1.member || 0;
  if (found.value.species_1) return found.value.species_1.member || 0;
  return 0;
}

/**
 * Pre-computes exact static & per-HB-stack metrics for every roster candidate
 * matching teamAnalysis.js simulateTeam 1:1.
 */
export function buildCandidateMatrix(candidates, envOptions = {}) {
  const {
    island = 'Greengrass Isle',
    favoriteBerries = [],
    areaBonus = 0,
    isGoodCamp = getIsGoodCampActive(),
    expertBonus = 'none',
    expertSettings = null,
    eventConfig = null,
    isMaxSkillInvestment = false,
    benchmarkLevel = getBenchmarkLevel()
  } = envOptions;

  const areaBonusMult = 1 + (areaBonus / 100);
  const N = candidates.length;
  const cookingMetrics = computeCookingEventMetrics(eventConfig, 'daily');
  const floatBuffer = new Float32Array(N * FLOAT_STRIDE);
  const intBuffer = new Int32Array(N * INT_STRIDE);

  const dracoSkillDef = Array.isArray(MAIN_SKILLS_DB['Draco Meteor']) ? MAIN_SKILLS_DB['Draco Meteor'][0] : MAIN_SKILLS_DB['Draco Meteor'];
  const dracoDuoBonus = getSkillResonanceBonus(dracoSkillDef);
  const baseDracoExtraSelf = Number(dracoDuoBonus?.extraSelfBerries) || 0;

  candidates.forEach((mon, idx) => {
    const species = getVal(mon, 'Pokemon') || mon.species || mon.name || '';
    const stats = getPokemonStats(species);
    const actualLevel = Math.max(1, parseInt(getVal(mon, 'Level') || mon.level) || 30);
    const lvl = !isCurrentBenchmark(benchmarkLevel)
      ? (benchmarkLevel === 'MAX' ? 100 : (parseInt(benchmarkLevel) || actualLevel))
      : actualLevel;
    const nature = getVal(mon, 'Nature') || mon.nature || 'Hardy';

    let rawSubs = getVal(mon, 'Subskills') || mon.subskills || [];
    if (typeof rawSubs === 'string') {
      try { rawSubs = JSON.parse(rawSubs); } catch (e) { rawSubs = []; }
    }

    // Match teamAnalysis.js milestone subskill unlocking ([10, 25, 50, 70, 80] with 75->70, 100->80)
    const unlockedSubs = [];
    const milestoneLevels = [10, 25, 50, 70, 80];
    milestoneLevels.forEach(ms => {
      const found = rawSubs.find(s => parseInt(s.level) === ms || (parseInt(s.level) === 75 && ms === 70) || (parseInt(s.level) === 100 && ms === 80));
      if (lvl >= ms && found && found.name) {
        unlockedSubs.push({ level: ms, name: found.name });
      }
    });

    let hasBFS = false;
    let hasHB = 0;
    let hasERB = 0;
    let subskillSpeed = 0;
    let skillBonus = 0;
    let skillLevelBonus = 0;

    unlockedSubs.forEach(sk => {
      const lower = (sk.name || '').toLowerCase().trim();
      if (lower === 'berry finding s') hasBFS = true;
      if (lower === 'helping bonus') hasHB = 1;
      if (lower === 'energy recovery bonus' || lower === 'erb') hasERB = 1;
      if (lower === 'helping speed m') subskillSpeed += 0.14;
      else if (lower === 'helping speed s') subskillSpeed += 0.07;
      skillBonus += SUBSKILL_SKILL[lower] ?? 0;
      if (lower === 'skill level up m') skillLevelBonus += 2;
      if (lower === 'skill level up s') skillLevelBonus += 1;
    });

    const specialFlag = getSpecialFlag(species, stats);
    const typeId = getPokemonTypeIndex(stats, species);
    const berryName = stats?.berry ?? 'Grepa';
    const cleanBerryName = berryName.toLowerCase().replace(/\s*berry$/, '').trim();
    const isMagoBerry = cleanBerryName === 'mago' ? 1 : 0;
    const isDarkType = cleanBerryName === 'wiki' ? 1 : 0;

    let baseBerryStr = getBerryStrength(cleanBerryName, lvl);
    if (!baseBerryStr || isNaN(baseBerryStr)) baseBerryStr = BERRY_INFO[berryName] ?? 25;
    const berryStrengthBase = Number(baseBerryStr) || 25;

    const isFavorite = Array.isArray(favoriteBerries) ? favoriteBerries.includes(berryName) : false;
    const isExpertMode = !!(expertSettings && (
      expertSettings.useExpertSlots || expertSettings.isExpertMode ||
      (typeof expertSettings.island === 'string' && expertSettings.island.includes('Expert'))
    ));
    const isMainFav = isExpertMode && (expertSettings.mainBerry === berryName || expertSettings.expertMainBerry === berryName);
    const isSubFav = isExpertMode && Array.isArray(expertSettings.subBerries || expertSettings.expertSubBerries) &&
      (expertSettings.subBerries || expertSettings.expertSubBerries).includes(berryName);

    const monEvent = evaluateMonEventModifiers(stats, eventConfig, species);

    let berryStrengthMult = isFavorite ? 2.0 : 1.0;
    if (isExpertMode && expertSettings) {
      if (isMainFav && (expertSettings.bonus === 'berry' || expertSettings.pinMain24x)) {
        berryStrengthMult = 2.4;
      } else if (isMainFav || isSubFav) {
        berryStrengthMult = 2.0;
      }
    }
    berryStrengthMult *= (monEvent.berryStrengthMult || 1.0);

    const finalBerryStrength = berryStrengthBase * berryStrengthMult;
    const finalBerryStrWithArea = finalBerryStrength * areaBonusMult;

    let expertSpeedBonus = 0;
    let expertSkillLvlBonus = 0;
    if (isExpertMode && expertSettings) {
      const isCyanExpert = expertSettings.island === 'Cyan Expert';
      if (isMainFav) {
        expertSpeedBonus = isCyanExpert ? 0.20 : 0.10;
        expertSkillLvlBonus = 1;
      } else if (!isSubFav) {
        expertSpeedBonus = isCyanExpert ? -0.35 : -0.15;
      }
    }

    const berryDropCount = stats?.berry_count || (stats?.specialty === 'Berries' || stats?.specialty === 'All' ? 2 : 1);
    const berryPerHelp = berryDropCount + (hasBFS ? 1 : 0) + (monEvent.extraBerryDrop || 0);
    const lvlFactor = (501 - Math.min(lvl, 100)) / 500;
    const natureMult = NATURE_FREQ_MULT[nature] ?? 1.0;
    const baseFreqSec = stats?.base_freq_s ?? 3600;

    // Pass 1 & Pass 2 base helps across hbStacks 0..5 (exact teamAnalysis.js parity: 35% subskill cap + Expert speed)
    const baseHelps = new Float32Array(6);
    const pass1BaseHelps = new Float32Array(6);

    for (let h = 0; h <= 5; h++) {
      const speedCap = Math.min(0.35, subskillSpeed + (0.05 * h));
      let freq = baseFreqSec * lvlFactor * natureMult * (1 - speedCap);
      if (isGoodCamp) freq = freq / 1.2;
      const effFreq = Math.floor(freq * (1 - expertSpeedBonus));
      baseHelps[h] = SECONDS_IN_DAY / Math.max(1, effFreq);
      pass1BaseHelps[h] = baseHelps[h] * 2.2222;
    }

    const ingRate = calcIngRate(stats?.base_ing_rate ?? 0.20, nature, unlockedSubs, lvl);

    // Ingredients (exact match with teamAnalysis.js:194-196 & 588-615)
    const ings = stats?.ingredients || {};
    let lvl1Opt = Array.isArray(ings.lvl1) ? ings.lvl1[0] : ings.lvl1;
    const ingA = getVal(mon, 'Ingredient A') || mon.ingredients?.[0] || lvl1Opt?.name || 'Fancy Apple';
    if (Array.isArray(ings.lvl1) && ingA) {
      const found1 = ings.lvl1.find(i => i.name === ingA);
      if (found1) lvl1Opt = found1;
    }
    const ingB = getVal(mon, 'Ingredient B') || mon.ingredients?.ing30 || ings.lvl30?.[0]?.name || ingA;
    const ingC = getVal(mon, 'Ingredient C') || mon.ingredients?.ing60 || ings.lvl60?.[0]?.name || ingB;

    const actualIngredients = [];
    if (lvl1Opt) actualIngredients.push({ lvl: 1, name: lvl1Opt.name, count: lvl1Opt.count });
    else actualIngredients.push({ lvl: 1, name: ingA, count: 1 });
    const chosen30 = (ings.lvl30 || []).find(i => i.name === ingB) || ings.lvl30?.[0];
    if (chosen30) actualIngredients.push({ lvl: 30, name: chosen30.name, count: chosen30.count });
    const chosen60 = (ings.lvl60 || []).find(i => i.name === ingC) || ings.lvl60?.[0];
    if (chosen60) actualIngredients.push({ lvl: 60, name: chosen60.name, count: chosen60.count });

    const unlockedIngs = actualIngredients.filter(i => lvl >= i.lvl);
    let expertIngBonus = 0;
    if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'ingredient') {
      expertIngBonus = stats?.specialty === 'Ingredients' ? 1.5 : 1.0;
    }
    const eventIngBonus = monEvent.extraIngDrop || 0;

    const ingDropPerHelp = new Float32Array(NUM_INGREDIENTS);
    let skillBonusIngValPerHelp = 0;
    if (unlockedIngs.length > 0) {
      const perSlotChance = ingRate / unlockedIngs.length;
      unlockedIngs.forEach(slot => {
        const iIdx = INGREDIENT_INDEX_MAP[slot.name];
        if (iIdx !== undefined) {
          ingDropPerHelp[iIdx] += perSlotChance * (slot.count + expertIngBonus + eventIngBonus);
          // Helper Boost & Extra Helpful & Heal Pulse extra helps use base ing.count (teamAnalysis.js:995, 1108)
          skillBonusIngValPerHelp += perSlotChance * slot.count * (INGREDIENT_BASE_VALS[iIdx] || 90) * cookingMetrics.dishEvalMult * areaBonusMult;
        }
      });
    }

    // Skill rates (Pass 1 & Pass 2)
    const skillNatureMult = NATURE_SKILL_MULT[nature] ?? 1.0;
    let baseSkillRate = stats?.base_skill_rate ?? 0.03;
    const rawMainSkill = getVal(mon, 'Main Skill') || mon.mainSkill || mon.customSkill || stats?.main_skill || '';
    if (stats?.name === 'Mew') {
      baseSkillRate = getMewBaseSkillRate(rawMainSkill);
    }
    let actualSkillRate = baseSkillRate * skillNatureMult * (1 + skillBonus);
    if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'skill') {
      actualSkillRate *= 1.25;
    }
    actualSkillRate *= (monEvent.skillTriggerMult || 1.0);

    const { cleanName, skillData } = resolveOptSkillMetadata(rawMainSkill, stats?.skill_variant);
    const cleanLower = (cleanName || rawMainSkill || '').toLowerCase().trim();
    const components = skillData?.components || [];

    const availLvls = components.flatMap(c => (c.levels || []).map(l => l.level)).filter(n => Number.isFinite(n) && n > 1);
    const maxSkillLvl = availLvls.length > 0 ? Math.max(...availLvls) : 6;

    const evos = parseInt(getVal(mon, 'Evolutions') || mon.evolutions) || 0;
    const seeds = parseInt(getVal(mon, 'Skill Seeds') || mon.skillSeeds) || 0;
    const finalUnboostedLvl = isMaxSkillInvestment ? maxSkillLvl : Math.min(maxSkillLvl, 1 + evos + seeds + skillLevelBonus + expertSkillLvlBonus);
    const finalSkillLvl = Math.min(maxSkillLvl, finalUnboostedLvl + (monEvent.skillLevelBoost || 0));
    const pass1SkillLvl = finalSkillLvl;

    // Exact 1-proc solo Skill Value & Skill Copy value via calcProduction (teamAnalysis.js:1279, 1314)
    const soloEventCfg = eventConfig
      ? { ...eventConfig, _period: 'daily', _overrideExpectedSkills: 1 }
      : { rules: [], _period: 'daily', _overrideExpectedSkills: 1 };
    const soloProd = calcProduction(
      species, lvl, nature, unlockedSubs, ingB, ingC, evos, seeds,
      favoriteBerries, areaBonus, isMaxSkillInvestment, {}, expertSettings, soloEventCfg,
      rawMainSkill, ingA
    );
    const skillCopySoloVal = soloProd.dailySkillStrength || 1800;

    // Detect skill code & extract exact DB components matching teamAnalysis.js
    const isEnergizingCheerOnly = (cleanName === 'Energizing Cheer S' || cleanName === 'Nuzzle') && !cleanName.includes('Heal Pulse');
    const berryBurstComp = components.find(c => c.metric_type === 'berries' && (c.component_name.includes('Berry') || cleanName === 'Draco Meteor' || cleanName.includes('Lunar Blessing')));
    const extraHelpsComp = isEnergizingCheerOnly
      ? null
      : components.find(c => c.metric_type === 'item_proc' && (c.component_name.includes('Extra Helps') || cleanName.includes('Helpful') || cleanName.includes('Helper Boost')));
    const energyComp = components.find(c => c.metric_type === 'energy' && !c.component_name.includes('Target Weighting') && !c.component_name.includes('Recovery Weighting'));

    let skillCode = SKILL_CODE.NORMAL;
    let skillDispatcherType = 'DIRECT_STRENGTH';
    let selfSkillValPerProc = soloProd.dailySkillStrength || 0;
    let pass1EnergyPerProc = 0;
    let pass1BankContribution = 0;
    let isTeamHealer = 0;
    let potExpPerProc = 0;
    let tastyCritPerProc = 0;
    let extraHelpsPerProc = 0;
    let psystrikeDirectStr = 0;
    let psystrikeBonusPct = 0;

    const burstSelfByMatch = new Float32Array(5);
    const burstMemByMatch = new Float32Array(5);
    const berryEffMult = getComponentEffectMultiplier(monEvent?.skillEffectMults, 'berries');
    const extraHelpsEffMult = getComponentEffectMultiplier(monEvent?.skillEffectMults, 'extra_helps');
    const energyEffMult = getComponentEffectMultiplier(monEvent?.skillEffectMults, 'energy');
    const strEffMult = getComponentEffectMultiplier(monEvent?.skillEffectMults, 'strength');
    const potEffMult = getComponentEffectMultiplier(monEvent?.skillEffectMults, 'pot_expansion');
    const tastyEffMult = getComponentEffectMultiplier(monEvent?.skillEffectMults, 'tasty_chance');

    // Energy component resolution (Pass 1 & morning bank)
    if (energyComp) {
      let energyVal = getOptComponentValue(energyComp, pass1SkillLvl);
      if (cleanName === 'Minus' || cleanName.includes('Minus')) {
        const minusTable = [0, 8, 10, 13, 17, 23, 30, 35];
        energyVal = minusTable[Math.min(7, Math.max(1, pass1SkillLvl))] || 30;
      } else if (cleanName === 'Heal Pulse' || cleanName.includes('Heal Pulse')) {
        const hpTable = [0, 6, 8, 10, 13, 17, 22];
        energyVal = hpTable[Math.min(6, Math.max(1, pass1SkillLvl))] || 22;
      } else if (cleanName === 'Nuzzle' || cleanName.includes('Nuzzle')) {
        const nuzzleTable = [0, 9, 12, 16, 20, 27, 35];
        energyVal = nuzzleTable[Math.min(6, Math.max(1, pass1SkillLvl))] || 35;
      } else if (cleanName.includes('Energizing Cheer')) {
        const cheerTable = [0, 12, 15, 20, 25, 33, 44];
        energyVal = cheerTable[Math.min(6, Math.max(1, pass1SkillLvl))] || 44;
      }
      if (energyVal === 0) energyVal = 18;
      energyVal *= energyEffMult;

      if (cleanName === 'Bad Dreams' || cleanName.includes('Bad Dreams') || energyVal < 0) {
        skillCode = SKILL_CODE.BAD_DREAMS;
        pass1EnergyPerProc = Math.abs(energyVal);
      } else if (energyComp.target === 'team' || energyComp.target === 'all') {
        skillCode = SKILL_CODE.ENERGY_TEAM;
        pass1EnergyPerProc = energyVal;
      } else if (cleanName === 'Heal Pulse' || cleanName.includes('Heal Pulse')) {
        skillCode = SKILL_CODE.ENERGY_HEAL_PULSE;
        pass1EnergyPerProc = energyVal;
      } else if (cleanName === 'Minus' || cleanName.includes('Minus')) {
        skillCode = SKILL_CODE.MINUS;
        pass1EnergyPerProc = energyVal;
      } else if (energyComp.target === 'random_ally' || cleanName.includes('Energizing Cheer') || cleanName.includes('Nuzzle')) {
        skillCode = cleanName.includes('Nuzzle') ? SKILL_CODE.ENERGY_NUZZLE : SKILL_CODE.ENERGY_CHEER;
        pass1EnergyPerProc = energyVal;
      } else if (energyComp.target === 'self' || cleanName.includes('Charge Energy')) {
        skillCode = SKILL_CODE.ENERGY_SELF;
        pass1EnergyPerProc = energyVal;
      }

      // Check Team Healer status & Morning Trigger Bank value (teamAnalysis.js parity)
      if (
        (energyComp.target === 'team' || energyComp.target === 'all' || cleanName.includes('Energy for Everyone') || cleanName.includes('Lunar Blessing') || cleanName.includes('Heal Pulse') || cleanName.includes('Energizing Cheer') || cleanName.includes('Nuzzle') || cleanName.includes('Minus')) &&
        skillCode !== SKILL_CODE.BAD_DREAMS
      ) {
        isTeamHealer = cleanName.includes('Minus') ? 2 : 1; // 2 = conditional on Plus/Minus pair
        const bankMax = cleanName.includes('Minus') ? 7 : 6;
        const bankLvl = isMaxSkillInvestment ? bankMax : Math.min(bankMax, 1 + evos + seeds + skillLevelBonus);
        let bankE = getOptComponentValue(energyComp, bankLvl) || 18;
        if (cleanName.includes('Heal Pulse')) {
          const hpTable = [0, 6, 8, 10, 13, 17, 22];
          bankE = (hpTable[bankLvl] || 22) * (2 / 5);
        } else if (cleanName.includes('Nuzzle')) {
          const nuzzleTable = [0, 9, 12, 16, 20, 27, 35];
          bankE = (nuzzleTable[bankLvl] || 35) * 0.20;
        } else if (cleanName.includes('Energizing Cheer')) {
          const cheerTable = [0, 12, 15, 20, 25, 33, 44];
          bankE = (cheerTable[bankLvl] || 44) * 0.20;
        } else if (cleanName.includes('Minus')) {
          const minusTable = [0, 8, 10, 13, 17, 23, 30, 35];
          bankE = (minusTable[bankLvl] || 30) * 0.20;
        }
        pass1BankContribution = bankE;
      }
    }

    // Pot & Tasty Chance components extracted directly from MAIN_SKILLS_DB
    components.forEach(c => {
      const cn = (c.component_name || '').toLowerCase();
      if (cn.includes('condition (') || cn.includes('species count') || cn.includes('recovery weighting') || c.component_name === 'Target Weighting') return;
      if (cn.includes('chance') && !cn.includes('tasty') && !cn.includes('extra tasty')) return;
      const mt = c.metric_type;
      if (cn.includes('pot') || mt === 'pot_expansion' || cleanName === 'Cooking Power-Up S' || cleanName.includes('Minus')) {
        if (mt !== 'tasty_chance' && !cn.includes('tasty')) {
          potExpPerProc += getOptComponentValue(c, finalSkillLvl) * potEffMult;
        }
      }
      if (mt === 'tasty_chance' || cn.includes('tasty') || cn.includes('extra tasty')) {
        if (mt !== 'berries') {
          tastyCritPerProc += (getOptComponentValue(c, finalSkillLvl) * tastyEffMult) / 100.0;
        }
      }
    });

    // Cross-Team / Override Dispatcher Classification (overrides selfSkillValPerProc for cross-team handlers)
    if (berryBurstComp) {
      skillDispatcherType = 'TEAMMATE_BERRY_PULL';
      selfSkillValPerProc = 0; // Computed cross-team in Pass 2
      if (cleanLower.includes('draco meteor') || (specialFlag === 2 && cleanLower.includes('berry burst'))) {
        skillCode = SKILL_CODE.BERRY_BURST_LATIOS;
      } else if (!cleanLower.includes('lunar blessing')) {
        skillCode = SKILL_CODE.BERRY_BURST_GENERIC;
      } else {
        skillCode = SKILL_CODE.ENERGY_TEAM;
      }
      for (let mCount = 1; mCount <= 5; mCount++) {
        let sDrop = getOptComponentValue(berryBurstComp, finalSkillLvl, mCount);
        let tDrop = getOptComponentTeamBonus(berryBurstComp, finalSkillLvl, mCount);
        if (sDrop === 0) {
          sDrop = finalSkillLvl >= 6 ? 21 : (finalSkillLvl >= 4 ? 16 : 11);
          tDrop = finalSkillLvl >= 6 ? 5 : (finalSkillLvl >= 4 ? 3 : 2);
        }
        burstSelfByMatch[mCount - 1] = sDrop * berryEffMult;
        burstMemByMatch[mCount - 1] = tDrop * berryEffMult;
      }
    } else if (cleanLower.includes('helper boost')) {
      skillDispatcherType = 'INSTANT_TEAM_HELPS';
      selfSkillValPerProc = 0; // Computed cross-team in Pass 2
      if (cleanBerryName === 'grepa') skillCode = SKILL_CODE.HELPER_BOOST_ELECTRIC;
      else if (cleanBerryName === 'leppa') skillCode = SKILL_CODE.HELPER_BOOST_FIRE;
      else if (cleanBerryName === 'oran') skillCode = SKILL_CODE.HELPER_BOOST_WATER;
    } else if (cleanLower.includes('heal pulse')) {
      skillDispatcherType = 'ENERGY_TARGETED';
      skillCode = SKILL_CODE.ENERGY_HEAL_PULSE;
      selfSkillValPerProc = 0; // Computed cross-team in Pass 2
    } else if (extraHelpsComp) {
      skillDispatcherType = 'EXTRA_HELPFUL_TARGETED';
      skillCode = SKILL_CODE.EXTRA_HELPFUL;
      selfSkillValPerProc = 0; // Computed cross-team in Pass 2
      let helpsCount = getOptComponentValue(extraHelpsComp, finalSkillLvl);
      if (helpsCount === 0) helpsCount = 6 + (finalSkillLvl - 1);
      extraHelpsPerProc = helpsCount * extraHelpsEffMult;
    } else if (cleanLower.includes('psystrike') || components.some(c => c.metric_type === 'zone_multiplier')) {
      skillCode = SKILL_CODE.PSYSTRIKE;
      selfSkillValPerProc = 0; // Computed cross-team in Pass 2
      const directComp = components.find(c => c.metric_type === 'strength');
      const zoneComp = components.find(c => c.metric_type === 'zone_multiplier');
      let directDamage = getOptComponentValue(directComp, finalSkillLvl);
      if (directDamage === 0) directDamage = 1408;
      psystrikeDirectStr = directDamage * strEffMult * areaBonusMult;
      let zonePct = getOptComponentValue(zoneComp, finalSkillLvl);
      if (zonePct === 0) zonePct = 0.6;
      psystrikeBonusPct = zonePct * strEffMult;
    } else if (cleanLower.includes('transform') || cleanLower.includes('mimic') || cleanLower.includes('skill copy')) {
      skillCode = SKILL_CODE.SKILL_COPY;
      skillDispatcherType = 'SKILL_COPY';
      selfSkillValPerProc = 0; // Computed cross-team in Pass 2
    } else if (cleanLower.includes('tasty chance') && !cleanLower.includes('bulk up') && !cleanLower.includes('cooking assist')) {
      skillCode = SKILL_CODE.TASTY_CHANCE;
      skillDispatcherType = 'CRIT_BOOST';
      selfSkillValPerProc = 0;
    } else if (cleanLower.includes('cooking power-up') || cleanLower.startsWith('minus') || cleanLower.includes('mystical fire') || cleanLower.includes('cooking advance')) {
      skillCode = cleanLower.startsWith('minus') ? SKILL_CODE.MINUS : SKILL_CODE.COOKING_POWER_UP;
      skillDispatcherType = 'POT_EXPANSION';
      selfSkillValPerProc = 0;
    } else if (cleanLower.startsWith('plus')) {
      skillCode = SKILL_CODE.PLUS;
    }

    const berryStrengthPerHelp = (1 - ingRate) * berryPerHelp * finalBerryStrWithArea;
    const singleHelpSkillBaseValue = berryStrengthPerHelp + skillBonusIngValPerHelp;
    const soloHBStacks = hasHB ? 1 : 0;
    const baseHelpInterval = SECONDS_IN_DAY / Math.max(0.01, baseHelps[soloHBStacks]);
    const baseSkillProcsPerDay = baseHelps[soloHBStacks] * 2.2222 * actualSkillRate;
    const speciesIdClean = species.toLowerCase().replace(/[^a-z0-9]/g, '');

    // Populate Float32Array at offset (idx * FLOAT_STRIDE)
    const fOffset = idx * FLOAT_STRIDE;
    for (let h = 0; h <= 5; h++) floatBuffer[fOffset + h] = baseHelps[h];
    floatBuffer[fOffset + 6] = berryStrengthPerHelp;
    floatBuffer[fOffset + 7] = finalBerryStrWithArea;
    floatBuffer[fOffset + 8] = actualSkillRate;
    floatBuffer[fOffset + 9] = selfSkillValPerProc;
    floatBuffer[fOffset + 10] = pass1EnergyPerProc;
    floatBuffer[fOffset + 11] = potExpPerProc;
    floatBuffer[fOffset + 12] = tastyCritPerProc;
    floatBuffer[fOffset + 13] = singleHelpSkillBaseValue;
    for (let m = 0; m < 5; m++) {
      floatBuffer[fOffset + 14 + m] = burstSelfByMatch[m];
      floatBuffer[fOffset + 19 + m] = burstMemByMatch[m];
    }
    for (let i = 0; i < NUM_INGREDIENTS; i++) {
      floatBuffer[fOffset + 24 + i] = ingDropPerHelp[i];
    }
    floatBuffer[fOffset + 62] = psystrikeDirectStr;
    floatBuffer[fOffset + 63] = psystrikeBonusPct;
    floatBuffer[fOffset + 64] = NATURE_ENERGY_MULT[nature] ?? 1.0;
    floatBuffer[fOffset + 65] = extraHelpsPerProc;
    floatBuffer[fOffset + 66] = extraHelpsEffMult;
    floatBuffer[fOffset + 67] = berryEffMult;
    floatBuffer[fOffset + 68] = skillCopySoloVal;
    for (let h = 0; h <= 5; h++) floatBuffer[fOffset + 69 + h] = pass1BaseHelps[h] * actualSkillRate;
    floatBuffer[fOffset + 75] = pass1BankContribution;
    const dracoLvlExtra = (dracoDuoBonus?.extraSelfBerriesByLevel?.[String(Math.min(6, Math.max(1, finalSkillLvl)))] !== undefined)
      ? Number(dracoDuoBonus.extraSelfBerriesByLevel[String(Math.min(6, Math.max(1, finalSkillLvl)))])
      : baseDracoExtraSelf;
    floatBuffer[fOffset + 76] = (skillCode === SKILL_CODE.BERRY_BURST_LATIOS) ? (dracoLvlExtra * berryEffMult) : 0;
    const plusExtraTbl = [0, 6, 7, 9, 10, 12, 13, 14];
    const ingEffMult = getComponentEffectMultiplier(monEvent?.skillEffectMults, 'ingredients');
    floatBuffer[fOffset + 77] = (skillCode === SKILL_CODE.PLUS)
      ? ((plusExtraTbl[Math.min(7, Math.max(1, finalSkillLvl))] || 13) * ingEffMult)
      : 0;
    const slotAIngIdx = INGREDIENT_INDEX_MAP[ingA] !== undefined ? INGREDIENT_INDEX_MAP[ingA] : 0;
    floatBuffer[fOffset + 78] = (skillCode === SKILL_CODE.PLUS)
      ? (floatBuffer[fOffset + 77] * (INGREDIENT_BASE_VALS[slotAIngIdx] || 90) * cookingMetrics.dishEvalMult * areaBonusMult)
      : 0;
    // Slot 79: Moonlight (Umbreon) 45% Great Success teammate Energy heal expected value per member
    if (cleanLower.includes('moonlight')) {
      const moonAllyTbl = [0, 6.3, 7.7, 10.1, 13, 17.2, 22.8];
      floatBuffer[fOffset + 79] = (moonAllyTbl[Math.min(6, Math.max(1, pass1SkillLvl))] || 22.8) * energyEffMult * 0.45 * 0.20;
    } else {
      floatBuffer[fOffset + 79] = 0;
    }

    // Populate Int32Array at offset (idx * INT_STRIDE)
    const iOffset = idx * INT_STRIDE;
    intBuffer[iOffset + 0] = specialFlag;
    intBuffer[iOffset + 1] = hasHB;
    intBuffer[iOffset + 2] = hasERB;
    intBuffer[iOffset + 3] = typeId;
    intBuffer[iOffset + 4] = skillCode;
    intBuffer[iOffset + 5] = finalSkillLvl;
    intBuffer[iOffset + 6] = isMagoBerry;
    intBuffer[iOffset + 7] = hashSpeciesId(speciesIdClean);
    intBuffer[iOffset + 8] = isDarkType;
    intBuffer[iOffset + 9] = isTeamHealer;
    intBuffer[iOffset + 10] = slotAIngIdx;
    intBuffer[iOffset + 11] = (cleanLower.includes('disguise') || rawMainSkill.toLowerCase().includes('disguise')) ? 1 : 0;

    mon._atomicRates = {
      baseHelpInterval,
      berryYieldPerHelp: berryStrengthPerHelp,
      ingredientYieldPerHelp: Array.from(ingDropPerHelp),
      baseSkillProcsPerDay,
      metadata: {
        speciesId: speciesIdClean,
        type: cleanBerryName,
        skillType: skillDispatcherType,
        skillLevel: finalSkillLvl,
        energyRecoveryNatureFactor: NATURE_ENERGY_MULT[nature] ?? 1.0
      }
    };
  });

  return {
    floatBuffer,
    intBuffer,
    candidateCount: N,
    candidates,
    atomicRates: candidates.map(c => c._atomicRates)
  };
}

/**
 * Pass 1 Helper: Pre-Compute Individual Atomic Rates (Teammate-Independent)
 */
export function precomputeCandidateAtomicRates(candidates, envOptions = {}) {
  return buildCandidateMatrix(candidates, envOptions);
}

// ----------------------------------------------------------------------------
// 4. EMBEDDED INLINE WEB WORKER SCRIPT (ZERO DEPENDENCY, MAX PERFORMANCE)
// ----------------------------------------------------------------------------
export function generateWorkerScript() {
  return `
self.onmessage = function(e) {
  const data = e.data;
  if (!data) return;

  const {
    workerIndex,
    numWorkers,
    candidateCount,
    floatBuffer,
    intBuffer,
    pinnedIndices,
    categoryRecipes,
    effectiveBasePot,
    ingredientBaseVals,
    sortedIngIndices,
    speedTableBuffer,
    bedtimeEnergyTableBuffer,
    lutBankStride,
    lutInflowSteps,
    lutNegOffset,
    enforceBedtimeEnergy,
    morningTriggerBank,
    forceMaxEnergy,
    mealEnergyBonus,
    effectiveDishEvalMult,
    critBonusMult,
    eonDracoExtraSelf,
    eonHealPulseBoostTable,
    eonHealPulseBaseTable
  } = data;

  const F_STRIDE = 80;
  const I_STRIDE = 16;
  const NUM_INGREDIENTS = 20;
  const dracoExtraSelfBerries = Number(eonDracoExtraSelf) || 0;
  const hpBoostedPerTargetTbl = Array.isArray(eonHealPulseBoostTable) ? eonHealPulseBoostTable : [0, 1, 2, 2, 3, 4, 4];
  const hpBasePerTargetTbl = Array.isArray(eonHealPulseBaseTable) ? eonHealPulseBaseTable : [0, 1, 2, 2, 3, 4, 4];

  const fData = new Float32Array(floatBuffer);
  const iData = new Int32Array(intBuffer);
  const spdTable = new Float32Array(speedTableBuffer);
  const bedtimeTable = new Int16Array(bedtimeEnergyTableBuffer);
  const N = candidateCount;
  const mealEnergyFlat = Number(mealEnergyBonus) || 0.0;
  const dishMult = Number(effectiveDishEvalMult) || 1.0;
  const tastyCritScale = Number(critBonusMult) || 0.0;
  const bankStride = Number(lutBankStride) || 1;
  const inflowSteps = Number(lutInflowSteps) || 1001;
  const negOffset = Number(lutNegOffset) || 0;
  const maxHealBin = inflowSteps - 1;
  const maxBankBin = bankStride - 1;
  const HELPER_BOOST_TBL = [
    null,
    [2, 2, 3, 4, 6],
    [3, 3, 4, 5, 7],
    [3, 3, 5, 6, 8],
    [4, 4, 6, 7, 9],
    [4, 5, 7, 8, 10],
    [5, 6, 8, 9, 11]
  ];

  // Sparse Recipe Table (up to 6 distinct ingredients per recipe, fast O(k) check)
  const R = categoryRecipes.length;
  const recipePowers = new Float64Array(R);
  const recipePots = new Int32Array(R);
  const recipeSparseCount = new Int32Array(R);
  const recipeSparseIdx = new Int32Array(R * 6);
  const recipeSparseQty = new Int32Array(R * 6);

  for (let r = 0; r < R; r++) {
    const rec = categoryRecipes[r];
    recipePowers[r] = rec.maxPower || Math.round((rec.basePower || 0) * 3.58);
    recipePots[r] = rec.potSize || 15;
    let sc = 0;
    for (let k = 0; k < NUM_INGREDIENTS; k++) {
      const q = (rec.ingReq && rec.ingReq[k]) || 0;
      if (q > 0 && sc < 6) {
        recipeSparseIdx[r * 6 + sc] = k;
        recipeSparseQty[r * 6 + sc] = q;
        sc++;
      }
    }
    recipeSparseCount[r] = sc;
  }

  const ingBase = new Float64Array(ingredientBaseVals);

  // Format meal summary ONLY on top-5 heap insertion (zero GC in hot loop)
  function formatTopMealSummary(c0, c1, c2) {
    if (c0 < 0 && c1 < 0 && c2 < 0) return { rName: 'Mixed Recipe', rSummary: 'Mixed Recipe' };
    const counts = [];
    const ids = [c0, c1, c2];
    for (let i = 0; i < 3; i++) {
      const id = ids[i];
      if (id < 0) continue;
      let existing = null;
      for (let j = 0; j < counts.length; j++) {
        if (counts[j].id === id) { existing = counts[j]; break; }
      }
      if (existing) existing.cnt++;
      else counts.push({ id, cnt: 1, name: categoryRecipes[id].name });
    }
    if (counts.length === 0) return { rName: 'Mixed Recipe', rSummary: 'Mixed Recipe' };
    const primary = counts[0].name;
    const summary = counts.map(c => c.cnt + 'x ' + c.name).join(' + ');
    return { rName: primary, rSummary: summary };
  }

  // Top 5 Heap tracking
  const topTeams = [];
  function pushTopTeam(score, p1, p2, p3, p4, p5, bStr, mStr, sStr, c0, c1, c2, bTimeEnergy, dHeal) {
    if (topTeams.length < 5) {
      const mealInfo = formatTopMealSummary(c0, c1, c2);
      topTeams.push({
        score, p1, p2, p3, p4, p5, bStr, mStr, sStr,
        rName: mealInfo.rName, rSummary: mealInfo.rSummary,
        bedtimeEnergy: bTimeEnergy, dailyHeal: dHeal
      });
      topTeams.sort((a, b) => b.score - a.score);
    } else if (score > topTeams[4].score) {
      const mealInfo = formatTopMealSummary(c0, c1, c2);
      topTeams[4] = {
        score, p1, p2, p3, p4, p5, bStr, mStr, sStr,
        rName: mealInfo.rName, rSummary: mealInfo.rSummary,
        bedtimeEnergy: bTimeEnergy, dailyHeal: dHeal
      };
      topTeams.sort((a, b) => b.score - a.score);
    }
  }

  let validTeamsChecked = 0;
  let lastReported = 0;

  function checkSpecialAdd(specCount, hasLatios, hasLatias, nextFlag) {
    if (nextFlag === 0) return true;
    if (specCount >= 2) return false;
    if (specCount === 1) {
      if (hasLatios === 1 && nextFlag === 3) return true;
      if (hasLatias === 1 && nextFlag === 2) return true;
      return false;
    }
    return true;
  }

  function isLegalSpecialTeam(f0, f1, f2, f3, f4) {
    let specCount = 0;
    let hasLatios = 0;
    let hasLatias = 0;
    if (f0 > 0) { specCount++; if (f0 === 2) hasLatios++; else if (f0 === 3) hasLatias++; }
    if (f1 > 0) { specCount++; if (f1 === 2) hasLatios++; else if (f1 === 3) hasLatias++; }
    if (f2 > 0) { specCount++; if (f2 === 2) hasLatios++; else if (f2 === 3) hasLatias++; }
    if (f3 > 0) { specCount++; if (f3 === 2) hasLatios++; else if (f3 === 3) hasLatias++; }
    if (f4 > 0) { specCount++; if (f4 === 2) hasLatios++; else if (f4 === 3) hasLatias++; }
    if (hasLatios > 1 || hasLatias > 1) return false;
    if (specCount <= 1) return true;
    if (specCount === 2 && hasLatios === 1 && hasLatias === 1) return true;
    return false;
  }

  // Pre-allocated scratch buffers (zero allocation inside evaluateTeam)
  const pSlots = new Int32Array(5);
  const fSlots = new Int32Array(5);
  const spdSlots = new Float64Array(5);
  const helpsSlots = new Float64Array(5);
  const procsSlots = new Float64Array(5);
  const skillStrSlots = new Float64Array(5);
  const teamIngYields = new Float64Array(NUM_INGREDIENTS);
  const dailyPool = new Float64Array(NUM_INGREDIENTS);

  const pCount = pinnedIndices ? pinnedIndices.length : 0;
  const fixedSlots = pinnedIndices || [];

  function evaluateTeam(i0, i1, i2, i3, i4) {
    validTeamsChecked++;

    const pIdx0 = i0 * I_STRIDE;
    const pIdx1 = i1 * I_STRIDE;
    const pIdx2 = i2 * I_STRIDE;
    const pIdx3 = i3 * I_STRIDE;
    const pIdx4 = i4 * I_STRIDE;

    pSlots[0] = pIdx0; pSlots[1] = pIdx1; pSlots[2] = pIdx2; pSlots[3] = pIdx3; pSlots[4] = pIdx4;

    const fIdx0 = i0 * F_STRIDE;
    const fIdx1 = i1 * F_STRIDE;
    const fIdx2 = i2 * F_STRIDE;
    const fIdx3 = i3 * F_STRIDE;
    const fIdx4 = i4 * F_STRIDE;

    fSlots[0] = fIdx0; fSlots[1] = fIdx1; fSlots[2] = fIdx2; fSlots[3] = fIdx3; fSlots[4] = fIdx4;

    // 1. Helping Bonus, Dark count & Eon Duo Detection
    const hbCount = iData[pIdx0 + 1] + iData[pIdx1 + 1] + iData[pIdx2 + 1] + iData[pIdx3 + 1] + iData[pIdx4 + 1];
    const hbClamped = hbCount > 5 ? 5 : hbCount;

    const nonDarkCount = (iData[pIdx0 + 8] ? 0 : 1) +
                         (iData[pIdx1 + 8] ? 0 : 1) +
                         (iData[pIdx2 + 8] ? 0 : 1) +
                         (iData[pIdx3 + 8] ? 0 : 1) +
                         (iData[pIdx4 + 8] ? 0 : 1);

    const sf0 = iData[pIdx0];
    const sf1 = iData[pIdx1];
    const sf2 = iData[pIdx2];
    const sf3 = iData[pIdx3];
    const sf4 = iData[pIdx4];
    const hasLatios = (sf0 === 2 || sf1 === 2 || sf2 === 2 || sf3 === 2 || sf4 === 2);
    const hasLatias = (sf0 === 3 || sf1 === 3 || sf2 === 3 || sf3 === 3 || sf4 === 3);

    // 2. Pass 1 Energy Injection & Individual Slot Energy Curve Simulation (1:1 simulateTeam parity)
    // Only the slot with ERB wakes at 105% energy; -Energy nature wakes at 88% if 0x ERB on team; others wake at 100%.
    const erbCount = iData[pIdx0 + 2] + iData[pIdx1 + 2] + iData[pIdx2 + 2] + iData[pIdx3 + 2] + iData[pIdx4 + 2];
    const pmCount = ((iData[pIdx0 + 4] === 6 || iData[pIdx0 + 4] === 7) ? 1 : 0) +
                    ((iData[pIdx1 + 4] === 6 || iData[pIdx1 + 4] === 7) ? 1 : 0) +
                    ((iData[pIdx2 + 4] === 6 || iData[pIdx2 + 4] === 7) ? 1 : 0) +
                    ((iData[pIdx3 + 4] === 6 || iData[pIdx3 + 4] === 7) ? 1 : 0) +
                    ((iData[pIdx4 + 4] === 6 || iData[pIdx4 + 4] === 7) ? 1 : 0);
    const hasPlusMinusSynergy = pmCount >= 2;

    let totalTeamEnergyInjected = 0.0;
    let darkraiNonDarkDrain = 0.0;
    let healerCount = 0;
    let healerSum = 0.0;

    for (let s = 0; s < 5; s++) {
      const pIdx = pSlots[s];
      const fIdx = fSlots[s];
      const sCode = iData[pIdx + 4];
      const p1Procs = fData[fIdx + 69 + hbClamped];
      const eVal = fData[fIdx + 10];
      if (sCode === 18) { // Bad Dreams (Darkrai non-Dark drain: applies only to non-Dark teammates)
        darkraiNonDarkDrain += (p1Procs * eVal);
      } else if (sCode === 12 && eVal > 0) { // E4E / Lunar Blessing
        totalTeamEnergyInjected += (p1Procs * eVal);
      } else if (sCode === 14) { // Heal Pulse (2 targets)
        totalTeamEnergyInjected += (p1Procs * eVal * 0.4);
      } else if (sCode === 13 || sCode === 17 || (sCode === 7 && hasPlusMinusSynergy)) { // Energizing Cheer / Nuzzle / Paired Minus (1 ally)
        totalTeamEnergyInjected += (p1Procs * eVal * 0.2);
      } else if (fData[fIdx + 79] > 0) { // Moonlight (Umbreon) 45% Great Success teammate heal
        totalTeamEnergyInjected += (p1Procs * fData[fIdx + 79]);
      }
      const hFlag = iData[pIdx + 9];
      if (hFlag === 1 || (hFlag === 2 && hasPlusMinusSynergy)) {
        healerCount++;
        healerSum += fData[fIdx + 75];
      }
    }

    const avgHealerEnergy = healerCount > 0 ? (healerSum / healerCount) : 18.0;
    const morningBankEnergy = (morningTriggerBank && healerCount > 0)
      ? ((healerCount >= 2 ? 2.0 : 1.0) * avgHealerEnergy)
      : 0.0;

    let minBedtimeEnergy = 150;

    for (let s = 0; s < 5; s++) {
      const pIdx = pSlots[s];
      const fIdx = fSlots[s];
      const sCode = iData[pIdx + 4];
      const slotHasERB = iData[pIdx + 2] > 0 ? 1 : 0;
      const nat = fData[fIdx + 64] || 1.0;
      const tierIdx = slotHasERB ? 1 : ((nat < 1.0 && erbCount === 0) ? 2 : 0);
      const tierBaseOffset = tierIdx * bankStride * inflowSteps;
      const selfE = (sCode === 15) ? (fData[fIdx + 69 + hbClamped] * fData[fIdx + 10]) : 0.0;
      const selfBank = (morningTriggerBank && sCode === 15) ? fData[fIdx + 10] : 0.0;
      const slotDrain = iData[pIdx + 8] === 0 ? darkraiNonDarkDrain : 0.0;
      const mInflow = (totalTeamEnergyInjected * nat) + (selfE * nat) - slotDrain;
      let hBin = Math.round(mInflow * 2.0) + negOffset;
      if (hBin < 0) hBin = 0;
      else if (hBin > maxHealBin) hBin = maxHealBin;

      let bBin = 0;
      if (morningTriggerBank) {
        bBin = Math.round((morningBankEnergy * nat) + (selfBank * nat));
        if (bBin < 0) bBin = 0;
        else if (bBin > maxBankBin) bBin = maxBankBin;
      }

      const lutIdx = tierBaseOffset + (bBin * inflowSteps) + hBin;
      const spd = forceMaxEnergy ? 2.2222 : spdTable[lutIdx];
      const btime = forceMaxEnergy ? 150 : bedtimeTable[lutIdx];
      spdSlots[s] = spd;
      if (btime < minBedtimeEnergy) minBedtimeEnergy = btime;
    }

    if (enforceBedtimeEnergy && minBedtimeEnergy < 130) {
      return;
    }

    // 3. Pass 2 Helps, Berries & Skill Procs
    const h0 = fData[fIdx0 + hbClamped] * spdSlots[0];
    const h1 = fData[fIdx1 + hbClamped] * spdSlots[1];
    const h2 = fData[fIdx2 + hbClamped] * spdSlots[2];
    const h3 = fData[fIdx3 + hbClamped] * spdSlots[3];
    const h4 = fData[fIdx4 + hbClamped] * spdSlots[4];
    helpsSlots[0] = h0; helpsSlots[1] = h1; helpsSlots[2] = h2; helpsSlots[3] = h3; helpsSlots[4] = h4;

    const p0 = h0 * fData[fIdx0 + 8];
    const p1 = h1 * fData[fIdx1 + 8];
    const p2 = h2 * fData[fIdx2 + 8];
    const p3 = h3 * fData[fIdx3 + 8];
    const p4 = h4 * fData[fIdx4 + 8];
    procsSlots[0] = p0; procsSlots[1] = p1; procsSlots[2] = p2; procsSlots[3] = p3; procsSlots[4] = p4;

    // Exact per-member floored Berry Strength (matches simulateTeam:1353)
    const teamBerryStr = Math.floor(h0 * fData[fIdx0 + 6]) +
                         Math.floor(h1 * fData[fIdx1 + 6]) +
                         Math.floor(h2 * fData[fIdx2 + 6]) +
                         Math.floor(h3 * fData[fIdx3 + 6]) +
                         Math.floor(h4 * fData[fIdx4 + 6]);

    // Initialize direct per-slot skill strength
    skillStrSlots[0] = p0 * fData[fIdx0 + 9];
    skillStrSlots[1] = p1 * fData[fIdx1 + 9];
    skillStrSlots[2] = p2 * fData[fIdx2 + 9];
    skillStrSlots[3] = p3 * fData[fIdx3 + 9];
    skillStrSlots[4] = p4 * fData[fIdx4 + 9];

    const totalPotExp = (p0 * fData[fIdx0 + 11]) + (p1 * fData[fIdx1 + 11]) + (p2 * fData[fIdx2 + 11]) + (p3 * fData[fIdx3 + 11]) + (p4 * fData[fIdx4 + 11]);
    const totalTastyCrit = (p0 * fData[fIdx0 + 12]) + (p1 * fData[fIdx1 + 12]) + (p2 * fData[fIdx2 + 12]) + (p3 * fData[fIdx3 + 12]) + (p4 * fData[fIdx4 + 12]);
    const teamHelpSkillBaseSum = fData[fIdx0 + 13] + fData[fIdx1 + 13] + fData[fIdx2 + 13] + fData[fIdx3 + 13] + fData[fIdx4 + 13];
    const teamAvgSkillHelpVal = teamHelpSkillBaseSum * 0.2;

    // Cross-Team Skill Dispatcher
    for (let slot = 0; slot < 5; slot++) {
      const pIdx = pSlots[slot];
      const fIdx = fSlots[slot];
      const sCode = iData[pIdx + 4];
      const procs = procsSlots[slot];

      if (sCode >= 1 && sCode <= 3) {
        // INSTANT_TEAM_HELPS (Helper Boost: Raikou, Entei, Suicune) - unique matching species on team
        const targetType = (sCode === 1 ? 0 : sCode === 2 ? 1 : 2);
        let uniqueSpeciesCount = 0;
        const sp0 = iData[pIdx0 + 3] === targetType ? iData[pIdx0 + 7] : 0;
        const sp1 = iData[pIdx1 + 3] === targetType ? iData[pIdx1 + 7] : 0;
        const sp2 = iData[pIdx2 + 3] === targetType ? iData[pIdx2 + 7] : 0;
        const sp3 = iData[pIdx3 + 3] === targetType ? iData[pIdx3 + 7] : 0;
        const sp4 = iData[pIdx4 + 3] === targetType ? iData[pIdx4 + 7] : 0;
        if (sp0 > 0) uniqueSpeciesCount++;
        if (sp1 > 0 && sp1 !== sp0) uniqueSpeciesCount++;
        if (sp2 > 0 && sp2 !== sp0 && sp2 !== sp1) uniqueSpeciesCount++;
        if (sp3 > 0 && sp3 !== sp0 && sp3 !== sp1 && sp3 !== sp2) uniqueSpeciesCount++;
        if (sp4 > 0 && sp4 !== sp0 && sp4 !== sp1 && sp4 !== sp2 && sp4 !== sp3) uniqueSpeciesCount++;
        if (uniqueSpeciesCount < 1) uniqueSpeciesCount = 1;
        else if (uniqueSpeciesCount > 5) uniqueSpeciesCount = 5;

        const sLvl = Math.min(6, Math.max(1, iData[pIdx + 5] || 6));
        const extraHelpsPerMember = HELPER_BOOST_TBL[sLvl][uniqueSpeciesCount - 1] * fData[fIdx + 66];
        skillStrSlots[slot] += procs * extraHelpsPerMember * teamHelpSkillBaseSum;
      } else if (sCode === 4 || sCode === 5 || (sCode === 12 && fData[fIdx + 14] > 0)) {
        // TEAMMATE_BERRY_PULL (Draco Meteor, Berry Burst / Disguise, Lunar Blessing) - unique matching species on team
        const selfTypeId = iData[pIdx + 3];
        let matchCount = 0;
        const msp0 = iData[pIdx0 + 3] === selfTypeId ? iData[pIdx0 + 7] : 0;
        const msp1 = iData[pIdx1 + 3] === selfTypeId ? iData[pIdx1 + 7] : 0;
        const msp2 = iData[pIdx2 + 3] === selfTypeId ? iData[pIdx2 + 7] : 0;
        const msp3 = iData[pIdx3 + 3] === selfTypeId ? iData[pIdx3 + 7] : 0;
        const msp4 = iData[pIdx4 + 3] === selfTypeId ? iData[pIdx4 + 7] : 0;
        if (msp0 > 0) matchCount++;
        if (msp1 > 0 && msp1 !== msp0) matchCount++;
        if (msp2 > 0 && msp2 !== msp0 && msp2 !== msp1) matchCount++;
        if (msp3 > 0 && msp3 !== msp0 && msp3 !== msp1 && msp3 !== msp2) matchCount++;
        if (msp4 > 0 && msp4 !== msp0 && msp4 !== msp1 && msp4 !== msp2 && msp4 !== msp3) matchCount++;
        if (matchCount < 1) matchCount = 1;
        else if (matchCount > 5) matchCount = 5;

        let selfCount = fData[fIdx + 14 + (matchCount - 1)];
        const memCount = fData[fIdx + 19 + (matchCount - 1)];
        if (sCode === 4 && hasLatias) {
          selfCount += fData[fIdx + 76];
        }
        const selfBerryStr = fData[fIdx + 7];
        const memBerrySum = (fData[fIdx0 + 7] + fData[fIdx1 + 7] + fData[fIdx2 + 7] + fData[fIdx3 + 7] + fData[fIdx4 + 7]) - selfBerryStr;
        const isDisguise = iData[pIdx + 11] === 1;
        const effBurstProcs = isDisguise ? (procs + 2.0 * (1.0 - Math.pow(0.815, procs > 0.0 ? procs : 0.0))) : procs;
        skillStrSlots[slot] += effBurstProcs * ((selfCount * selfBerryStr) + (memCount * memBerrySum));
      } else if (sCode === 17) {
        // Nuzzle (Energizing Cheer S): Lucky Teammate Main Skill Activation Bonus
        const sLvl = Math.min(6, Math.max(1, iData[pIdx + 5] || 6));
        let actSum = 0.0;
        for (let t = 0; t < 5; t++) {
          if (t === slot) continue;
          const tfIdx = fSlots[t];
          const pTarget = fData[tfIdx + 8];
          const pAct = 1.0 - Math.pow(1.0 - (pTarget < 0.99 ? pTarget : 0.99), sLvl);
          actSum += pAct * fData[tfIdx + 68];
        }
        skillStrSlots[slot] += procs * (actSum * 0.25);
      } else if (sCode === 14) {
        // Heal Pulse (Latias): Extra Helps on 2 targets (DB Eon Duo resonance when Latios is on team)
        const sLvl = Math.min(6, Math.max(1, iData[pIdx + 5] || 6));
        const perTargetHelps = hasLatios ? hpBoostedPerTargetTbl[sLvl] : hpBasePerTargetTbl[sLvl];
        const totalHelpsCount = (perTargetHelps * 2.0) * fData[fIdx + 66];
        skillStrSlots[slot] += procs * totalHelpsCount * teamAvgSkillHelpVal;
      } else if (sCode === 8) {
        // EXTRA_HELPFUL_TARGETED (Extra Helpful S)
        const ehCount = fData[fIdx + 65] || 10.0;
        skillStrSlots[slot] += procs * ehCount * teamAvgSkillHelpVal;
      } else if (sCode === 16) {
        // SKILL_COPY (Transform / Mimic): exact average of other 4 teammates' 1-proc calcProduction values
        let copySum = 0.0;
        for (let t = 0; t < 5; t++) {
          if (t === slot) continue;
          copySum += fData[fSlots[t] + 68];
        }
        skillStrSlots[slot] += procs * (copySum * 0.25);
      } else if (sCode === 11) {
        // Psystrike (Berry Zone): exact 7-day T_cap ramp formula matching teamAnalysis.js:1239-1258
        const directStr = procs * fData[fIdx + 62];
        const bonusPct = fData[fIdx + 63];
        let teamMagoBerryStr = 0.0;
        if (iData[pIdx0 + 6] === 1) teamMagoBerryStr += (h0 * fData[fIdx0 + 6]);
        if (iData[pIdx1 + 6] === 1) teamMagoBerryStr += (h1 * fData[fIdx1 + 6]);
        if (iData[pIdx2 + 6] === 1) teamMagoBerryStr += (h2 * fData[fIdx2 + 6]);
        if (iData[pIdx3 + 6] === 1) teamMagoBerryStr += (h3 * fData[fIdx3 + 6]);
        if (iData[pIdx4 + 6] === 1) teamMagoBerryStr += (h4 * fData[fIdx4 + 6]);
        const rate = procs * bonusPct;
        const T_cap = rate > 0.0 ? Math.min(7.0, 24.0 / rate) : 7.0;
        const rampAvg = (Math.min(24.0, rate * T_cap) * 0.5) * T_cap;
        const plateauAvg = 24.0 * (7.0 - T_cap);
        const B_avg = (rampAvg + plateauAvg) / 7.0;
        skillStrSlots[slot] += directStr + (teamMagoBerryStr * (B_avg * 0.01));
      }
    }

    // 4. Sum Ingredients Vector & 3-Meal Greedy Cooking Solver (1:1 simulateTeam:1439-1518 parity)
    for (let k = 0; k < NUM_INGREDIENTS; k++) {
      const amt = (h0 * fData[fIdx0 + 24 + k]) +
                  (h1 * fData[fIdx1 + 24 + k]) +
                  (h2 * fData[fIdx2 + 24 + k]) +
                  (h3 * fData[fIdx3 + 24 + k]) +
                  (h4 * fData[fIdx4 + 24 + k]);
      teamIngYields[k] = amt;
      dailyPool[k] = amt;
    }
    if (hasPlusMinusSynergy) {
      for (let slot = 0; slot < 5; slot++) {
        const pIdx = pSlots[slot];
        if (iData[pIdx + 4] === 6) {
          const slotAIngIdx = iData[pIdx + 10];
          const extraAmt = procsSlots[slot] * fData[fSlots[slot] + 77];
          teamIngYields[slotAIngIdx] += extraAmt;
          dailyPool[slotAIngIdx] += extraAmt;
        }
      }
    }

    const potExpFloor = Math.floor(totalPotExp);
    const dailyMaxPotSlots = (3 * effectiveBasePot) + potExpFloor;
    const maxMealCapacity = effectiveBasePot + Math.floor(potExpFloor / 3);

    let recipeIngredientsUsed = 0;
    let totalRecipePower = 0.0;
    let c0 = -1, c1 = -1, c2 = -1;

    for (let meal = 0; meal < 3; meal++) {
      for (let r = 0; r < R; r++) {
        if (recipePots[r] > maxMealCapacity) continue;
        const sc = recipeSparseCount[r];
        const rBase = r * 6;
        let canMake = true;
        for (let j = 0; j < sc; j++) {
          if (dailyPool[recipeSparseIdx[rBase + j]] < recipeSparseQty[rBase + j]) {
            canMake = false;
            break;
          }
        }
        if (canMake) {
          for (let j = 0; j < sc; j++) {
            const k = recipeSparseIdx[rBase + j];
            const req = recipeSparseQty[rBase + j];
            dailyPool[k] -= req;
            recipeIngredientsUsed += req;
          }
          totalRecipePower += recipePowers[r];
          if (meal === 0) c0 = r;
          else if (meal === 1) c1 = r;
          else c2 = r;
          break;
        }
      }
    }

    let remainingPotSpace = dailyMaxPotSlots - recipeIngredientsUsed;
    if (remainingPotSpace < 0) remainingPotSpace = 0;
    let totalFillerPower = 0.0;
    if (remainingPotSpace > 0) {
      for (let idx = 0; idx < NUM_INGREDIENTS; idx++) {
        if (remainingPotSpace <= 0) break;
        const k = sortedIngIndices[idx];
        const qty = dailyPool[k];
        if (qty > 0) {
          const useAmt = qty < remainingPotSpace ? qty : remainingPotSpace;
          totalFillerPower += useAmt * ingBase[k];
          remainingPotSpace -= useAmt;
        }
      }
    }

    const totalDailyMealRaw = (totalRecipePower + totalFillerPower) * dishMult;
    const bestDailyMealStr = Math.floor(totalDailyMealRaw);

    let teamSkillStr = Math.floor(skillStrSlots[0]) +
                       Math.floor(skillStrSlots[1]) +
                       Math.floor(skillStrSlots[2]) +
                       Math.floor(skillStrSlots[3]) +
                       Math.floor(skillStrSlots[4]);

    if (totalTastyCrit > 0 && totalDailyMealRaw > 0 && tastyCritScale > 0) {
      const tastyCapRatio = totalTastyCrit > 0.70 ? (0.70 / totalTastyCrit) : 1.0;
      const effTastyScale = tastyCritScale * tastyCapRatio;
      if (fData[fIdx0 + 12] > 0) teamSkillStr += Math.round(totalDailyMealRaw * (p0 * fData[fIdx0 + 12] * effTastyScale));
      if (fData[fIdx1 + 12] > 0) teamSkillStr += Math.round(totalDailyMealRaw * (p1 * fData[fIdx1 + 12] * effTastyScale));
      if (fData[fIdx2 + 12] > 0) teamSkillStr += Math.round(totalDailyMealRaw * (p2 * fData[fIdx2 + 12] * effTastyScale));
      if (fData[fIdx3 + 12] > 0) teamSkillStr += Math.round(totalDailyMealRaw * (p3 * fData[fIdx3 + 12] * effTastyScale));
      if (fData[fIdx4 + 12] > 0) teamSkillStr += Math.round(totalDailyMealRaw * (p4 * fData[fIdx4 + 12] * effTastyScale));
    }

    const totalScore = teamBerryStr + bestDailyMealStr + teamSkillStr;
    pushTopTeam(totalScore, i0, i1, i2, i3, i4, teamBerryStr, bestDailyMealStr, teamSkillStr, c0, c1, c2, minBedtimeEnergy, Math.round(Math.max(0.0, totalTeamEnergyInjected)));

    if (validTeamsChecked - lastReported >= 50000) {
      lastReported = validTeamsChecked;
      self.postMessage({
        type: 'PROGRESS',
        workerIndex,
        currentChecked: validTeamsChecked,
        bestTeam: topTeams[0] || null
      });
    }
  }

  // --------------------------------------------------------------------------
  // NESTED COMBINATION SEARCH WITH EARLY LOOP-LEVEL PRUNING
  // --------------------------------------------------------------------------
  if (pCount === 0) {
    // 5 Free Slots: Outer loop partitioned among workers
    for (let i = 0; i < N - 4; i++) {
      if (i % numWorkers !== workerIndex) continue;
      const f0 = iData[i * 16];
      const sCount0 = f0 > 0 ? 1 : 0;
      const lat0 = f0 === 2 ? 1 : 0;
      const las0 = f0 === 3 ? 1 : 0;

      for (let j = i + 1; j < N - 3; j++) {
        const f1 = iData[j * 16];
        if (!checkSpecialAdd(sCount0, lat0, las0, f1)) continue;
        const sCount1 = sCount0 + (f1 > 0 ? 1 : 0);
        const lat1 = lat0 || (f1 === 2 ? 1 : 0);
        const las1 = las0 || (f1 === 3 ? 1 : 0);

        for (let k = j + 1; k < N - 2; k++) {
          const f2 = iData[k * 16];
          if (!checkSpecialAdd(sCount1, lat1, las1, f2)) continue;
          const sCount2 = sCount1 + (f2 > 0 ? 1 : 0);
          const lat2 = lat1 || (f2 === 2 ? 1 : 0);
          const las2 = las1 || (f2 === 3 ? 1 : 0);

          for (let l = k + 1; l < N - 1; l++) {
            const f3 = iData[l * 16];
            if (!checkSpecialAdd(sCount2, lat2, las2, f3)) continue;
            const sCount3 = sCount2 + (f3 > 0 ? 1 : 0);
            const lat3 = lat2 || (f3 === 2 ? 1 : 0);
            const las3 = las2 || (f3 === 3 ? 1 : 0);

            for (let m = l + 1; m < N; m++) {
              const f4 = iData[m * 16];
              if (!checkSpecialAdd(sCount3, lat3, las3, f4)) continue;
              evaluateTeam(i, j, k, l, m);
            }
          }
        }
      }
    }
  } else if (pCount === 1) {
    const fix0 = fixedSlots[0];
    const fFix0 = iData[fix0 * 16];
    const sC0 = fFix0 > 0 ? 1 : 0;
    const l0 = fFix0 === 2 ? 1 : 0;
    const la0 = fFix0 === 3 ? 1 : 0;

    for (let i = 0; i < N - 3; i++) {
      if (i === fix0) continue;
      if (i % numWorkers !== workerIndex) continue;
      const f0 = iData[i * 16];
      if (!checkSpecialAdd(sC0, l0, la0, f0)) continue;
      const sC1 = sC0 + (f0 > 0 ? 1 : 0);
      const l1 = l0 || (f0 === 2 ? 1 : 0);
      const la1 = la0 || (f0 === 3 ? 1 : 0);

      for (let j = i + 1; j < N - 2; j++) {
        if (j === fix0) continue;
        const f1 = iData[j * 16];
        if (!checkSpecialAdd(sC1, l1, la1, f1)) continue;
        const sC2 = sC1 + (f1 > 0 ? 1 : 0);
        const l2 = l1 || (f1 === 2 ? 1 : 0);
        const la2 = la1 || (f1 === 3 ? 1 : 0);

        for (let k = j + 1; k < N - 1; k++) {
          if (k === fix0) continue;
          const f2 = iData[k * 16];
          if (!checkSpecialAdd(sC2, l2, la2, f2)) continue;
          const sC3 = sC2 + (f2 > 0 ? 1 : 0);
          const l3 = l2 || (f2 === 2 ? 1 : 0);
          const la3 = la2 || (f2 === 3 ? 1 : 0);

          for (let l = k + 1; l < N; l++) {
            if (l === fix0) continue;
            const f3 = iData[l * 16];
            if (!checkSpecialAdd(sC3, l3, la3, f3)) continue;
            evaluateTeam(fix0, i, j, k, l);
          }
        }
      }
    }
  } else if (pCount === 2) {
    const fix0 = fixedSlots[0];
    const fix1 = fixedSlots[1];
    const fFix0 = iData[fix0 * 16];
    const fFix1 = iData[fix1 * 16];
    if (!isLegalSpecialTeam(fFix0, fFix1, 0, 0, 0)) {
      self.postMessage({ type: 'DONE', workerIndex, topTeams: [], validTeamsChecked: 0 });
      return;
    }
    const sC0 = (fFix0 > 0 ? 1 : 0) + (fFix1 > 0 ? 1 : 0);
    const l0 = (fFix0 === 2 || fFix1 === 2) ? 1 : 0;
    const la0 = (fFix0 === 3 || fFix1 === 3) ? 1 : 0;

    for (let i = 0; i < N - 2; i++) {
      if (i === fix0 || i === fix1) continue;
      if (i % numWorkers !== workerIndex) continue;
      const f0 = iData[i * 16];
      if (!checkSpecialAdd(sC0, l0, la0, f0)) continue;
      const sC1 = sC0 + (f0 > 0 ? 1 : 0);
      const l1 = l0 || (f0 === 2 ? 1 : 0);
      const la1 = la0 || (f0 === 3 ? 1 : 0);

      for (let j = i + 1; j < N - 1; j++) {
        if (j === fix0 || j === fix1) continue;
        const f1 = iData[j * 16];
        if (!checkSpecialAdd(sC1, l1, la1, f1)) continue;
        const sC2 = sC1 + (f1 > 0 ? 1 : 0);
        const l2 = l1 || (f1 === 2 ? 1 : 0);
        const la2 = la1 || (f1 === 3 ? 1 : 0);

        for (let k = j + 1; k < N; k++) {
          if (k === fix0 || k === fix1) continue;
          const f2 = iData[k * 16];
          if (!checkSpecialAdd(sC2, l2, la2, f2)) continue;
          evaluateTeam(fix0, fix1, i, j, k);
        }
      }
    }
  } else if (pCount === 3) {
    const fix0 = fixedSlots[0];
    const fix1 = fixedSlots[1];
    const fix2 = fixedSlots[2];
    for (let i = 0; i < N - 1; i++) {
      if (i === fix0 || i === fix1 || i === fix2) continue;
      if (i % numWorkers !== workerIndex) continue;
      for (let j = i + 1; j < N; j++) {
        if (j === fix0 || j === fix1 || j === fix2) continue;
        const f0 = iData[fix0 * 16];
        const f1 = iData[fix1 * 16];
        const f2 = iData[fix2 * 16];
        const f3 = iData[i * 16];
        const f4 = iData[j * 16];
        if (isLegalSpecialTeam(f0, f1, f2, f3, f4)) {
          evaluateTeam(fix0, fix1, fix2, i, j);
        }
      }
    }
  } else if (pCount === 4) {
    const fix0 = fixedSlots[0];
    const fix1 = fixedSlots[1];
    const fix2 = fixedSlots[2];
    const fix3 = fixedSlots[3];
    for (let i = 0; i < N; i++) {
      if (i === fix0 || i === fix1 || i === fix2 || i === fix3) continue;
      if (i % numWorkers !== workerIndex) continue;
      const f0 = iData[fix0 * 16];
      const f1 = iData[fix1 * 16];
      const f2 = iData[fix2 * 16];
      const f3 = iData[fix3 * 16];
      const f4 = iData[i * 16];
      if (isLegalSpecialTeam(f0, f1, f2, f3, f4)) {
        evaluateTeam(fix0, fix1, fix2, fix3, i);
      }
    }
  } else if (pCount >= 5) {
    if (workerIndex === 0) {
      const a = fixedSlots[0], b = fixedSlots[1], c = fixedSlots[2], d = fixedSlots[3], f = fixedSlots[4];
      if (isLegalSpecialTeam(iData[a * 16], iData[b * 16], iData[c * 16], iData[d * 16], iData[f * 16])) {
        evaluateTeam(a, b, c, d, f);
      }
    }
  }

  // Done
  self.postMessage({
    type: 'DONE',
    workerIndex,
    topTeams,
    validTeamsChecked
  });
};
`;
}

// ----------------------------------------------------------------------------
// 5. ORCHESTRATOR & WEB WORKER CONTROLLER
// ----------------------------------------------------------------------------
let activeWorkers = [];
let isOptimizerRunning = false;

export function stopTeamOptimizer() {
  if (activeWorkers.length > 0) {
    activeWorkers.forEach(w => {
      try { w.terminate(); } catch (e) { }
    });
    activeWorkers = [];
  }
  isOptimizerRunning = false;
}

export function getIsOptimizerRunning() {
  return isOptimizerRunning;
}

/**
 * Selects the guaranteed archetype candidate pool without dropping pure berry carries,
 * recipe ingredient specialists, healers, synergy specialists, or Helping Bonus holders.
 */
export function selectGuaranteedCandidatePool(eligiblePool, catRecipes, envOptions = {}) {
  const {
    favoriteBerries = [],
    pinnedMonIds = [],
    forceQuickMode = false,
    effectiveDishEvalMult = 1.0,
    matrixOptions = {}
  } = envOptions;

  const preMatrix = buildCandidateMatrix(eligiblePool, matrixOptions);
  const fBuf = preMatrix.floatBuffer;
  const iBuf = preMatrix.intBuffer;

  const scored = eligiblePool.map((m, i) => {
    const fOff = i * FLOAT_STRIDE;
    const iOff = i * INT_STRIDE;
    const species = getVal(m, 'Pokemon') || m.species || m.name || '';
    const stats = getPokemonStats(species) || {};
    const berryClean = (stats.berry || 'Grepa').toLowerCase().replace(/\s*berry$/, '').trim();
    const specialty = (stats.specialty || '').toLowerCase();
    const rawSkill = (getVal(m, 'Main Skill') || m.mainSkill || m.customSkill || stats.main_skill || '').toLowerCase().trim();

    const helps = fBuf[fOff + 2] * 2.2222;
    const berryOut = helps * fBuf[fOff + 6];
    const procs = helps * fBuf[fOff + 8];
    const ingQtys = new Float64Array(NUM_INGREDIENTS);
    let ingOut = 0;
    for (let k = 0; k < NUM_INGREDIENTS; k++) {
      const qty = helps * fBuf[fOff + 24 + k];
      ingQtys[k] = qty;
      ingOut += qty * (INGREDIENT_BASE_VALS[k] || 90) * effectiveDishEvalMult;
    }

    const burstProxy = fBuf[fOff + 14] > 0 ? (fBuf[fOff + 14] + fBuf[fOff + 19] * 4) * fBuf[fOff + 7] : 0;
    const skillOut = procs * (
      fBuf[fOff + 9] +
      fBuf[fOff + 10] * 1200 +
      fBuf[fOff + 11] * 800 +
      fBuf[fOff + 12] * 45000 +
      burstProxy +
      fBuf[fOff + 62] +
      fBuf[fOff + 65] * fBuf[fOff + 13]
    );
    const rawTotalOut = berryOut + ingOut + skillOut;

    const sCode = iBuf[iOff + 4];
    const hasHB = iBuf[iOff + 1] === 1;
    const specialFlag = iBuf[iOff + 0];
    const isTeamHealer = iBuf[iOff + 9] >= 1 ||
      rawSkill.includes('energy for everyone') ||
      rawSkill.includes('berry juice') ||
      rawSkill.includes('lunar blessing') ||
      rawSkill.includes('heal pulse') ||
      rawSkill.includes('energizing cheer') ||
      rawSkill.includes('nuzzle') ||
      rawSkill.includes('minus');
    const isSelfHealer = sCode === SKILL_CODE.ENERGY_SELF || rawSkill.includes('charge energy');
    const isSynergy = specialFlag > 0 ||
      (sCode >= 1 && sCode <= 8) ||
      sCode === SKILL_CODE.COOKING_POWER_UP ||
      sCode === SKILL_CODE.TASTY_CHANCE ||
      sCode === SKILL_CODE.PSYSTRIKE ||
      sCode === SKILL_CODE.SKILL_COPY ||
      sCode === SKILL_CODE.BAD_DREAMS ||
      rawSkill.includes('helper boost') ||
      rawSkill.includes('berry burst') ||
      rawSkill.includes('disguise') ||
      rawSkill.includes('draco meteor') ||
      rawSkill.includes('tasty chance') ||
      rawSkill.includes('bulk up') ||
      rawSkill.includes('cooking assist') ||
      rawSkill.includes('cooking power-up') ||
      rawSkill.includes('mystical fire') ||
      rawSkill.includes('cooking advance') ||
      rawSkill.includes('psystrike') ||
      rawSkill.includes('plus') ||
      rawSkill.includes('minus') ||
      rawSkill.includes('extra helpful') ||
      rawSkill.includes('transform') ||
      rawSkill.includes('mimic') ||
      rawSkill.includes('skill copy');

    return {
      m,
      i,
      berryClean,
      specialty,
      rawSkill,
      helps,
      berryOut,
      ingOut,
      skillOut,
      rawTotalOut,
      ingQtys,
      hasHB,
      specialFlag,
      isTeamHealer,
      isSelfHealer,
      isSynergy
    };
  });

  const pinnedBucket = scored.filter(x => pinnedMonIds.includes(x.m.id));
  const favBerryBucket = [];
  const favSet = new Set((favoriteBerries || []).map(b => (b || '').toLowerCase().replace(/\s*berry$/, '').trim()).filter(Boolean));
  favSet.forEach(favBerry => {
    scored
      .filter(x => x.berryClean === favBerry)
      .sort((a, b) => b.rawTotalOut - a.rawTotalOut)
      .slice(0, 10)
      .forEach(x => favBerryBucket.push(x));
  });

  const activeIngIndices = new Set();
  (catRecipes || []).forEach(r => {
    if (r && r.ingredients) {
      Object.keys(r.ingredients).forEach(ingName => {
        const k = INGREDIENT_INDEX_MAP[ingName];
        if (k !== undefined) activeIngIndices.add(k);
      });
    }
  });

  const ingredientBucket = [];
  const ingTopLimit = forceQuickMode ? 5 : 10;
  activeIngIndices.forEach(k => {
    // Prioritize true Ingredient specialists first, filling from general producers only if < ingTopLimit
    const ingSpecialists = scored
      .filter(x => x.ingQtys[k] > 0 && x.specialty.includes('ing'))
      .sort((a, b) => {
        const qtyDiff = b.ingQtys[k] - a.ingQtys[k];
        if (Math.abs(qtyDiff) > 0.05) return qtyDiff;
        return b.rawTotalOut - a.rawTotalOut;
      });
    const nonIngFallbacks = scored
      .filter(x => x.ingQtys[k] > 0 && !x.specialty.includes('ing'))
      .sort((a, b) => {
        const qtyDiff = b.ingQtys[k] - a.ingQtys[k];
        if (Math.abs(qtyDiff) > 0.05) return qtyDiff;
        return b.rawTotalOut - a.rawTotalOut;
      });
    ingSpecialists.concat(nonIngFallbacks)
      .slice(0, ingTopLimit)
      .forEach(x => ingredientBucket.push(x));
  });

  const teamHealersBucket = scored.filter(x => x.isTeamHealer).sort((a, b) => b.rawTotalOut - a.rawTotalOut);
  const selfHealersBucket = scored.filter(x => x.isSelfHealer).sort((a, b) => b.rawTotalOut - a.rawTotalOut).slice(0, 10);
  const synergyBucket = scored.filter(x => x.isSynergy).sort((a, b) => b.rawTotalOut - a.rawTotalOut);
  const hbBucket = scored.filter(x => x.hasHB).sort((a, b) => b.rawTotalOut - a.rawTotalOut);

  const selected = new Set();
  const addWithCap = (items, limit = Infinity) => {
    for (const x of items) {
      if (selected.size >= limit && limit !== Infinity) break;
      selected.add(x.m);
    }
  };

  const quickCap = forceQuickMode ? 42 : Infinity;
  addWithCap(pinnedBucket, Infinity);
  addWithCap(favBerryBucket, quickCap);
  addWithCap(teamHealersBucket, quickCap);
  addWithCap(synergyBucket, quickCap);
  addWithCap(hbBucket, quickCap);
  addWithCap(ingredientBucket, quickCap);
  addWithCap(selfHealersBucket, quickCap);

  // Fill with top raw output contenders up to safety floor if room remains
  const minFloor = forceQuickMode ? 36 : 48;
  if (selected.size < minFloor) {
    const remainingOrder = [...scored].sort((a, b) => b.rawTotalOut - a.rawTotalOut);
    for (const x of remainingOrder) {
      if (selected.size >= minFloor) break;
      selected.add(x.m);
    }
  }

  const scoreLookup = new Map(scored.map(x => [x.m, x.rawTotalOut]));
  const finalPool = Array.from(selected).sort((a, b) => (scoreLookup.get(b) || 0) - (scoreLookup.get(a) || 0));

  const bucketSets = {
    pinned: new Set(pinnedBucket.map(x => x.m.id)),
    favBerry: new Set(favBerryBucket.map(x => x.m.id)),
    ingredient: new Set(ingredientBucket.map(x => x.m.id)),
    teamHealers: new Set(teamHealersBucket.map(x => x.m.id)),
    selfHealers: new Set(selfHealersBucket.map(x => x.m.id)),
    synergy: new Set(synergyBucket.map(x => x.m.id)),
    helpingBonus: new Set(hbBucket.map(x => x.m.id))
  };

  return {
    pool: finalPool,
    poolStats: {
      totalEligible: eligiblePool.length,
      selectedCount: finalPool.length,
      buckets: {
        pinned: bucketSets.pinned.size,
        favBerry: bucketSets.favBerry.size,
        ingredient: bucketSets.ingredient.size,
        teamHealers: bucketSets.teamHealers.size,
        selfHealers: bucketSets.selfHealers.size,
        synergy: bucketSets.synergy.size,
        helpingBonus: bucketSets.helpingBonus.size
      }
    }
  };
}

/**
 * Executes multi-threaded exhaustive optimization over candidates with 1:1 Team Analysis math.
 */
export async function runExhaustiveTeamOptimizer(params = {}, callbacks = {}) {
  const {
    candidates = [],
    island = 'Greengrass Isle',
    category = 'Curry',
    pinnedMonIds = [],
    excludedMonIds = [],
    isGoodCamp = getIsGoodCampActive(),
    areaBonus = 0,
    expertBonus = 'none',
    expertSettings = null,
    eventConfig = null,
    isMaxSkillInvestment = false,
    benchmarkLevel = getBenchmarkLevel(),
    dishPowerMultiplier = 1.0,
    forceQuickMode = false,
    enforceBedtimeEnergy = true,
    morningTriggerBank = false,
    forceMaxEnergy = false
  } = params;

  const { onProgress, onDone, onError } = callbacks;

  stopTeamOptimizer();
  isOptimizerRunning = true;

  try {
    // 1. Filter excluded or unknown-species Pokémon (matches teamAnalysis.js:154 !stats guard)
    const eligiblePool = candidates.filter(m => {
      if (excludedMonIds.includes(m.id)) return false;
      const spec = getVal(m, 'Pokemon') || m.species || m.name || '';
      return !!getPokemonStats(spec);
    });
    if (eligiblePool.length < 5) {
      isOptimizerRunning = false;
      if (onError) {
        onError(new Error(`At least 5 eligible Pokémon are needed to generate a team (found ${eligiblePool.length}). Check your exclusions or add more Pokémon to your Box.`));
      } else if (onDone) {
        onDone({ topTeams: [], totalChecked: 0, durationMs: 0 });
      }
      return;
    }

    // Prepare cooking event metrics & category recipes (identical sorting to teamAnalysis.js:1455)
    const cookingMetrics = computeCookingEventMetrics(eventConfig, 'daily');
    const cookingSummary = computeCookingEventMetrics(eventConfig, 'daily', 0);
    const areaBonusMult = 1 + ((areaBonus || 0) / 100);
    // cookingMetrics.dishEvalMult already incorporates cookingSummary.dishStrengthMult
    const effectiveDishEvalMult = areaBonusMult * (cookingMetrics.dishEvalMult || 1.0) * (dishPowerMultiplier || 1.0);
    const mealEnergyBonus = cookingMetrics.bonusMealEnergy ? (cookingMetrics.dailyMealEnergyInjected || 15) : 0;
    const critBonusMult = Math.max(0, (cookingSummary.weekdayCritMult || 2.0) - 1.0);

    const allRecipes = window.RECIPES_DATA || [];
    const catRecipes = (category && category !== 'ALL')
      ? allRecipes
          .filter(r => (r.category || '').toLowerCase().startsWith(category.toLowerCase().slice(0, 4)))
          .sort((a, b) => (b.maxPower || Math.round((b.basePower || 0) * 3.58)) - (a.maxPower || Math.round((a.basePower || 0) * 3.58)))
      : [...allRecipes]
          .sort((a, b) => (b.maxPower || Math.round((b.basePower || 0) * 3.58)) - (a.maxPower || Math.round((a.basePower || 0) * 3.58)));

    // 2. Guaranteed Archetype Candidate Pool Selection (never drops pure berry carries or recipe/synergy specialists)
    const selectionResult = selectGuaranteedCandidatePool(eligiblePool, catRecipes, {
      favoriteBerries: params.favoriteBerries || [],
      pinnedMonIds,
      forceQuickMode,
      effectiveDishEvalMult,
      matrixOptions: {
        island,
        favoriteBerries: params.favoriteBerries || [],
        areaBonus,
        isGoodCamp,
        expertBonus,
        expertSettings,
        eventConfig,
        isMaxSkillInvestment,
        benchmarkLevel
      }
    });
    const pool = selectionResult.pool;
    const poolStats = selectionResult.poolStats;
    const N = pool.length;

    // Map pinnedMonIds to pool indices
    const pinnedIndices = [];
    pinnedMonIds.forEach(id => {
      const pIdx = pool.findIndex(m => m.id === id);
      if (pIdx !== -1 && !pinnedIndices.includes(pIdx)) {
        pinnedIndices.push(pIdx);
      }
    });

    // 3. Build Pre-Computed Typed Array Matrices on Final Pool
    const matrixData = buildCandidateMatrix(pool, {
      island,
      favoriteBerries: params.favoriteBerries || [],
      areaBonus,
      isGoodCamp,
      expertBonus,
      expertSettings,
      eventConfig,
      isMaxSkillInvestment,
      benchmarkLevel
    });

    // Serialize category recipes for sparse worker table
    const serializedRecipes = catRecipes.map(r => {
      const req = new Int32Array(NUM_INGREDIENTS);
      if (r.ingredients) {
        Object.entries(r.ingredients).forEach(([iName, count]) => {
          const idx = INGREDIENT_INDEX_MAP[iName];
          if (idx !== undefined) req[idx] = count;
        });
      }
      return {
        name: r.name,
        potSize: r.potSize,
        basePower: r.basePower || r.baseStrength,
        maxPower: r.maxPower || Math.round(((r.basePower || r.baseStrength || 0)) * 3.58),
        ingReq: Array.from(req)
      };
    });

    const userBasePot = Math.max(21, Math.min(87, Number(params.basePotSize) || 87));
    const effectiveBasePot = Math.round((userBasePot + (cookingSummary.potFlatBonus || 0)) * (isGoodCamp ? 1.5 : 1.0) * (cookingSummary.potSizeMult || 1.0));
    const { speedTable, bedtimeEnergyTable, bankStride } = buildMultiTierEnergyTables(!!morningTriggerBank, !!cookingMetrics.bonusMealEnergy);
    const sortedIngIndices = new Int32Array(SORTED_ING_INDICES);

    // Pull canonical Eon Duo resonance parameters from Main Skills DB
    const dracoSkillDef = Array.isArray(MAIN_SKILLS_DB['Draco Meteor']) ? MAIN_SKILLS_DB['Draco Meteor'][0] : MAIN_SKILLS_DB['Draco Meteor'];
    const hpSkillDef = Array.isArray(MAIN_SKILLS_DB['Heal Pulse']) ? MAIN_SKILLS_DB['Heal Pulse'][0] : MAIN_SKILLS_DB['Heal Pulse'];
    const dracoDuoBonus = getSkillResonanceBonus(dracoSkillDef);
    const hpDuoBonus = getSkillResonanceBonus(hpSkillDef);
    const eonDracoExtraSelf = Number(dracoDuoBonus?.extraSelfBerries) || 0;
    const hpBaseComp = (hpSkillDef?.components || []).find(c => c.metric_type === 'item_proc' && !(c.component_name || '').includes('Latios'));
    const eonHealPulseBaseTable = [0, 1, 2, 3, 4, 5, 6].map(lv => {
      if (lv === 0) return 0;
      const found = (hpBaseComp?.levels || []).find(l => l.level === lv);
      return found ? Number(found.value) : 1;
    });
    const eonHealPulseBoostTable = [0, 1, 2, 3, 4, 5, 6].map(lv => {
      if (lv === 0) return 0;
      return Number(hpDuoBonus?.extraHelpsPerTargetByLevel?.[lv] ?? eonHealPulseBaseTable[lv]);
    });

    // 4. Determine Worker Count & Spawning
    const hardwareThreads = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) ? navigator.hardwareConcurrency : 4;
    const numWorkers = Math.max(2, Math.min(8, hardwareThreads));

    const workerScript = generateWorkerScript();
    const blob = new Blob([workerScript], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);

    const startTime = performance.now();
    let totalCheckedSoFar = 0;
    const workerTopTeams = [];
    let completedWorkers = 0;
    let globalBestScore = 0;
    const workerChecked = new Array(numWorkers).fill(0);

    // Estimate total combinations for percentage & ETA
    let estTotal = 1;
    const freeSlots = Math.max(0, 5 - pinnedIndices.length);
    const freePool = Math.max(1, N - pinnedIndices.length);
    if (freeSlots === 5) estTotal = (freePool * (freePool - 1) * (freePool - 2) * (freePool - 3) * (freePool - 4)) / 120;
    else if (freeSlots === 4) estTotal = (freePool * (freePool - 1) * (freePool - 2) * (freePool - 3)) / 24;
    else if (freeSlots === 3) estTotal = (freePool * (freePool - 1) * (freePool - 2)) / 6;
    else if (freeSlots === 2) estTotal = (freePool * (freePool - 1)) / 2;
    else if (freeSlots === 1) estTotal = freePool;
    else estTotal = 1;

    activeWorkers = [];

    for (let w = 0; w < numWorkers; w++) {
      const worker = new Worker(workerUrl);
      activeWorkers.push(worker);

      worker.onmessage = function (evt) {
        const msg = evt.data;
        if (!msg) return;

        if (msg.type === 'PROGRESS') {
          if (typeof msg.currentChecked === 'number') {
            workerChecked[msg.workerIndex] = msg.currentChecked;
          }
          totalCheckedSoFar = workerChecked.reduce((a, b) => a + b, 0);
          const elapsed = (performance.now() - startTime) / 1000;
          const speed = elapsed > 0 ? (totalCheckedSoFar / elapsed) : 0;
          const pct = Math.min(99.9, (totalCheckedSoFar / Math.max(1, estTotal)) * 100);
          const rem = Math.max(0, estTotal - totalCheckedSoFar);
          const eta = speed > 0 ? Math.ceil(rem / speed) : 0;

          if (msg.bestTeam && msg.bestTeam.score > globalBestScore) {
            globalBestScore = msg.bestTeam.score;
          }

          if (onProgress) {
            onProgress({
              checked: totalCheckedSoFar,
              totalEst: estTotal,
              percent: pct,
              speedTeamsPerSec: speed,
              etaSeconds: eta,
              bestTeamFoundSoFar: formatWorkerTeam(msg.bestTeam, pool, benchmarkLevel)
            });
          }
        } else if (msg.type === 'DONE') {
          completedWorkers++;
          if (typeof msg.validTeamsChecked === 'number') {
            workerChecked[msg.workerIndex] = msg.validTeamsChecked;
          }
          totalCheckedSoFar = workerChecked.reduce((a, b) => a + b, 0);
          if (Array.isArray(msg.topTeams)) {
            msg.topTeams.forEach(t => workerTopTeams.push(t));
          }

          if (completedWorkers >= numWorkers) {
            finalizeOptimizer();
          }
        }
      };

      worker.onerror = function (err) {
        console.error('Worker error details:', err.message, 'line:', err.lineno, 'col:', err.colno, err);
        completedWorkers++;
        if (completedWorkers >= numWorkers) {
          finalizeOptimizer();
        }
      };

      const fCopy = matrixData.floatBuffer.buffer.slice(0);
      const iCopy = matrixData.intBuffer.buffer.slice(0);

      worker.postMessage({
        workerIndex: w,
        numWorkers,
        candidateCount: N,
        floatBuffer: fCopy,
        intBuffer: iCopy,
        pinnedIndices,
        categoryRecipes: serializedRecipes,
        effectiveBasePot,
        ingredientBaseVals: INGREDIENT_BASE_VALS,
        sortedIngIndices,
        speedTableBuffer: speedTable.buffer.slice(0),
        bedtimeEnergyTableBuffer: bedtimeEnergyTable.buffer.slice(0),
        lutBankStride: bankStride,
        lutInflowSteps: LUT_INFLOW_STEPS,
        lutNegOffset: LUT_NEG_OFFSET,
        enforceBedtimeEnergy: !!enforceBedtimeEnergy,
        morningTriggerBank: !!morningTriggerBank,
        forceMaxEnergy: !!forceMaxEnergy,
        mealEnergyBonus,
        effectiveDishEvalMult,
        critBonusMult,
        eonDracoExtraSelf,
        eonHealPulseBoostTable,
        eonHealPulseBaseTable
      }, [fCopy, iCopy]);
    }

    function finalizeOptimizer() {
      const durationMs = performance.now() - startTime;
      stopTeamOptimizer();
      URL.revokeObjectURL(workerUrl);

      workerTopTeams.sort((a, b) => b.score - a.score);

      const seenTeams = new Set();
      const uniqueTopTeams = [];
      for (const t of workerTopTeams) {
        const key = [t.p1, t.p2, t.p3, t.p4, t.p5].sort((x, y) => x - y).join('_');
        if (!seenTeams.has(key)) {
          seenTeams.add(key);
          uniqueTopTeams.push(formatWorkerTeam(t, pool, benchmarkLevel));
          if (uniqueTopTeams.length >= 5) break;
        }
      }

      if (onDone) {
        onDone({
          topTeams: uniqueTopTeams,
          totalChecked: totalCheckedSoFar,
          durationMs,
          estTotal,
          poolStats
        });
      }
    }
  } catch (err) {
    stopTeamOptimizer();
    console.error('Optimizer error:', err);
    if (onError) onError(err);
  }
}

/**
 * Formats worker team indices into full Pokémon metadata objects with badges
 */
export function formatWorkerTeam(rawTeam, pool, benchmarkLevel = getBenchmarkLevel()) {
  if (!rawTeam) return null;
  const indices = [rawTeam.p1, rawTeam.p2, rawTeam.p3, rawTeam.p4, rawTeam.p5];
  const members = indices.map(idx => pool[idx] || null).filter(Boolean);

  let specialType = 'standard';
  let specialSummary = 'Standard Team';
  let hasLatios = false;
  let hasLatias = false;
  let specialMonName = '';

  members.forEach(m => {
    const f = getSpecialFlag(m.Pokemon, getPokemonStats(m.Pokemon));
    if (f === 2) hasLatios = true;
    if (f === 3) hasLatias = true;
    if (f > 0) specialMonName = m.Pokemon;
  });

  if (hasLatios && hasLatias) {
    specialType = 'eon_duo';
    specialSummary = 'Eon Duo Synergy Active (Boosted Draco Meteor & Heal Pulse)';
  } else if (specialMonName) {
    specialType = 'legendary';
    specialSummary = `Legendary Carry: ${specialMonName}`;
  }

  const bedtimeEnergy = rawTeam.bedtimeEnergy !== undefined ? rawTeam.bedtimeEnergy : 100;
  const dailyHeal = rawTeam.dailyHeal !== undefined ? rawTeam.dailyHeal : 0;
  const isReadyForSleepSwap = bedtimeEnergy >= 130;

  let optimalRecipeName = rawTeam.rName || 'Optimal Recipe';
  let optimalRecipeSummary = rawTeam.rSummary || optimalRecipeName;

  if (optimalRecipeName && optimalRecipeName !== 'Optimal Recipe' && optimalRecipeName !== 'Mixed Recipe') {
    const allRecipes = (typeof window !== 'undefined' && window.RECIPES_DATA) ? window.RECIPES_DATA : [];
    const recipeObj = allRecipes.find(r => r.name === optimalRecipeName);
    if (recipeObj && recipeObj.ingredients) {
      const teamProducedIngs = new Set();
      members.forEach(m => {
        const spec = m.Pokemon || m.name || '';
        const stats = getPokemonStats(spec);
        const actualLvl = parseInt(getVal(m, 'Level') || m.level) || 30;
        const lvl = !isCurrentBenchmark(benchmarkLevel)
          ? (benchmarkLevel === 'MAX' ? 100 : (parseInt(benchmarkLevel) || actualLvl))
          : actualLvl;
        const ingA = m['Ingredient A'] || stats?.ingredients?.lvl1?.[0]?.name;
        if (ingA) teamProducedIngs.add(ingA);
        if (lvl >= 30) {
          const ingB = m['Ingredient B'] || stats?.ingredients?.lvl30?.[0]?.name;
          if (ingB) teamProducedIngs.add(ingB);
        }
        if (lvl >= 60) {
          const ingC = m['Ingredient C'] || stats?.ingredients?.lvl60?.[0]?.name;
          if (ingC) teamProducedIngs.add(ingC);
        }
      });

      let missingCoreIng = false;
      for (const [ingName] of Object.entries(recipeObj.ingredients)) {
        if (!teamProducedIngs.has(ingName)) {
          missingCoreIng = true;
          break;
        }
      }
      if (missingCoreIng) {
        optimalRecipeName = 'Mixed Recipe';
        optimalRecipeSummary = 'Mixed Recipe';
      }
    }
  }

  return {
    score: Math.round(rawTeam.score),
    berryStr: Math.round(rawTeam.bStr),
    mealStr: Math.round(rawTeam.mStr),
    skillStr: Math.round(rawTeam.sStr),
    optimalRecipeName,
    optimalRecipeSummary,
    members,
    specialType,
    specialSummary,
    bedtimeEnergy,
    dailyHeal,
    isReadyForSleepSwap
  };
}
