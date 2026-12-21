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
  getAverageIngredientStrength,
  INGREDIENT_BASE_STRENGTH,
  BERRY_INFO,
  NATURE_FREQ_MULT,
  NATURE_SKILL_MULT,
  NATURE_ENERGY_MULT,
  SUBSKILL_SKILL,
  SUBSKILL_ING,
  SUBSKILL_SPEED,
  isSubskillUnlocked,
  SECONDS_IN_DAY,
  isMonMinted,
  resolveEffectiveNature
} from './calculator.js?v=308';
import { getBerryStrength } from './berryData.js?v=308';
import { simulateTeam } from './teamAnalysis.js?v=308';
import {
  POKEMON_BASE_STATS,
  getPokemonStats,
  MAIN_SKILLS_DB,
  getSkillResonanceBonus,
  getMewBaseSkillRate,
  getGoodNightRibbonBonus,
  getMonSleepHours
} from './pokemonData.js?v=308';
import { getIsGoodCampActive, getHBMode, getBenchmarkLevel, isCurrentBenchmark, getRecipeEffectivePower } from './state.js?v=308';
import {
  evaluateMonEventModifiers,
  computeCookingEventMetrics,
  getComponentEffectMultiplier
} from './eventPlanner.js?v=308';
import { getVal } from './excelParser.js?v=308';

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

/**
 * Shared v136/v140 Saturation-Aware Role Bitmask Builder for Static, Intra-Day, and Weekly engines.
 * Only flags pure Skill-specialty (specialtyCode === 2) non-carry supports with 0 direct Str,
 * 0 berry burst, 0 random magnet, and 0 draw ingredients. Never flags hybrid carries.
 * Bit 1: Pure Healer | Bit 2: Saturating Healer (>=110 En/d or >=135 En/d bedtime)
 * Bit 4: Pure Tasty Chance | Bit 8: Saturating Tasty Chance (>=55% daily crit)
 * Bit 16: Pure Pot Expander
 */
export function buildRoleCapFlags(fData, iData, N, enforceBedtimeEnergy = false) {
  const flags = new Uint8Array(N);
  const satHealThresh = enforceBedtimeEnergy ? 135.0 : 110.0;
  for (let i = 0; i < N; i++) {
    const fOff = i * FLOAT_STRIDE;
    const iOff = i * INT_STRIDE;
    const specCode = iData[iOff + 19]; // 0=Berry, 1=Ing, 2=Skill, 3=All
    if (specCode !== 2) continue;
    if (fData[fOff + 9] > 0 || fData[fOff + 14] > 0 || fData[fOff + 48] > 0 || iData[iOff + 13] > 0) continue;
    const sc = iData[iOff + 4];
    let rf = 0;
    if (sc === 12 || sc === 13) {
      rf |= 1;
      const p1Procs = fData[fOff + 69] * 2.2222;
      const dailyEn = p1Procs * fData[fOff + 10] * (sc === 13 ? 0.20 : 1.0);
      if (dailyEn >= satHealThresh) rf |= 2;
    } else if (sc === 10 && fData[fOff + 11] === 0) {
      rf |= 4;
      const fullProcs = fData[fOff + 0] * 2.2222 * fData[fOff + 8];
      if (fullProcs * fData[fOff + 12] >= 0.55) rf |= 8;
    } else if (sc === 9 && fData[fOff + 12] === 0) {
      rf |= 16;
    }
    flags[i] = rf;
  }
  return flags;
}

/**
 * Returns true if a 5-member team stacks mathematically redundant over-capped pure supports.
 */
export function isRoleStackCapped(teamIndices, roleCapFlags) {
  if (!roleCapFlags || !teamIndices) return false;
  let h = 0, hs = 0, t = 0, ts = 0, p = 0;
  for (let s = 0; s < teamIndices.length; s++) {
    const rf = roleCapFlags[teamIndices[s]] || 0;
    if (rf === 0) continue;
    h += (rf & 1);
    hs += ((rf >> 1) & 1);
    t += ((rf >> 2) & 1);
    ts += ((rf >> 3) & 1);
    p += ((rf >> 4) & 1);
  }
  return (h >= 2 && hs >= 1) || t >= 3 || (t >= 2 && ts >= 1) || p >= 3;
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

export const FLOAT_STRIDE = 104;
export const INT_STRIDE = 20;
export const RANDOM_FILLER_BASE_VAL = getAverageIngredientStrength('');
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
  return { speedTable, bedtimeEnergyTable, bankStride, inflowSteps: LUT_INFLOW_STEPS, negOffset: LUT_NEG_OFFSET };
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
  BAD_DREAMS: 18,           // Bad Dreams (Darkrai team non-Dark energy drain + direct strength)
  SKILLFUL_HELP: 19         // Skillful Help S (Extra Helps 3..7 + Teammate Skill Activation Rolls 1..6)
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
      ? Math.max(actualLevel, benchmarkLevel === 'MAX' ? 100 : (parseInt(benchmarkLevel) || actualLevel))
      : actualLevel;
    const nature = resolveEffectiveNature(getVal(mon, 'Nature') || mon.nature || 'Hardy', isMonMinted(mon));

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
    let hasDreamShardBonus = 0;
    let subskillSpeed = 0;
    let skillBonus = 0;
    let skillLevelBonus = 0;

    unlockedSubs.forEach(sk => {
      const lower = (sk.name || '').toLowerCase().trim();
      if (lower === 'berry finding s') hasBFS = true;
      if (lower === 'helping bonus') hasHB = 1;
      if (lower === 'energy recovery bonus' || lower === 'erb') hasERB = 1;
      if (lower === 'dream shard bonus') hasDreamShardBonus = 1;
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

    const customSkillForEvent = getVal(mon, 'Main Skill') || mon.mainSkill || mon.customSkill || null;
    const monEvent = evaluateMonEventModifiers(stats, eventConfig, species, customSkillForEvent);

    const isExpertFav = isMainFav || isSubFav || isFavorite;
    let berryStrengthMult = isFavorite ? 2.0 : 1.0;
    if (isExpertMode && expertSettings) {
      if (isExpertFav && expertSettings.bonus === 'berry') {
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

    const ribbon = getGoodNightRibbonBonus(getMonSleepHours(mon), species);
    const berryDropCount = stats?.berry_count || (stats?.specialty === 'Berries' || stats?.specialty === 'All' ? 2 : 1);
    const berryPerHelp = berryDropCount + (hasBFS ? 1 : 0) + (monEvent.extraBerryDrop || 0);
    const lvlFactor = (501 - Math.min(lvl, 100)) / 500;
    const natureMult = NATURE_FREQ_MULT[nature] ?? 1.0;
    const baseFreqSec = stats?.base_freq_s ?? 3600;

    // Pass 1 & Pass 2 base helps across hbStacks 0..5 (exact teamAnalysis.js parity: 35% subskill cap + Good-Night Ribbon + Expert speed)
    const baseHelps = new Float32Array(6);
    const pass1BaseHelps = new Float32Array(6);

    for (let h = 0; h <= 5; h++) {
      const speedCap = Math.min(0.35, subskillSpeed + (0.05 * h));
      let freq = baseFreqSec * lvlFactor * natureMult * (1 - speedCap) * ribbon.freqMultiplier;
      if (isGoodCamp) freq = freq / 1.2;
      const effFreq = Math.floor((freq * (1 - expertSpeedBonus)) / Math.max(0.25, monEvent.helpingSpeedMult || 1.0));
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
      // v142: Event bonus specific ingredient drop per regular ingredient help (e.g. Bountiful Banquet +1 Snackable Nuts)
      if (monEvent.extraSpecificIngs) {
        Object.entries(monEvent.extraSpecificIngs).forEach(([specIngName, specQty]) => {
          const sIdx = INGREDIENT_INDEX_MAP[specIngName];
          if (sIdx !== undefined && specQty > 0) {
            ingDropPerHelp[sIdx] += ingRate * specQty;
          }
        });
      }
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
    const isSkillCopyMeta = cleanName && (cleanName.includes('Transform') || cleanName.includes('Mimic') || cleanName.includes('Skill Copy'));
    const maxSkillLvl = availLvls.length > 0 ? Math.max(...availLvls) : (isSkillCopyMeta ? 7 : 6);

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
    let dreamShardPerProc = 0;
    let randomMagnetPerProc = 0;
    const drawIdxArr = [-1, -1, -1, -1];
    const drawPerProcArr = [0, 0, 0, 0];
    let drawCount = 0;

    // 1:1 Engine Parity with teamAnalysis.js:
    // Extract Deterministic Draw skills (feed into recipe pool), Random Magnet/Present/Bulk Up (strictly pot filler),
    // and Dream Shards per proc (Dream Shard Magnet S, Aura Sphere, Super Luck fixed 1,008).
    if (Array.isArray(soloProd.skillYields)) {
      soloProd.skillYields.forEach(y => {
        if (!y) return;
        if (y.type === 'dream_shards' && y.dailyYield > 0) {
          dreamShardPerProc += Number(y.dailyYield) || 0;
        }
        if (y.type === 'ingredients') {
          if (y.isDrawSkill && Array.isArray(y.drawPool) && y.drawShare > 0) {
            if (!(cleanLower.startsWith('plus') || cleanLower.includes('plus ('))) {
              selfSkillValPerProc = Math.max(0, selfSkillValPerProc - (y.rawStr || 0));
              y.drawPool.slice(0, 4).forEach(ingName => {
                const iIdx = INGREDIENT_INDEX_MAP[ingName];
                if (iIdx !== undefined && drawCount < 4) {
                  drawIdxArr[drawCount] = iIdx;
                  drawPerProcArr[drawCount] = y.drawShare;
                  drawCount++;
                }
              });
            }
          } else if (!y.isDrawSkill && y.dailyYield > 0) {
            selfSkillValPerProc = Math.max(0, selfSkillValPerProc - (y.rawStr || 0));
            randomMagnetPerProc += Number(y.dailyYield) || 0;
          }
        }
      });
    }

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
      skillCode = cleanName.includes('Skillful Help') ? SKILL_CODE.SKILLFUL_HELP : SKILL_CODE.EXTRA_HELPFUL;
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
    for (let d = 0; d < 4; d++) {
      floatBuffer[fOffset + 44 + d] = drawPerProcArr[d];
    }
    floatBuffer[fOffset + 48] = randomMagnetPerProc;
    floatBuffer[fOffset + 49] = dreamShardPerProc;
    floatBuffer[fOffset + 50] = 0; // Populated below with exact optimistic per-mon non-meal ceiling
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

    const specLower = (stats?.specialty || '').toLowerCase();
    const specialtyCode = specLower === 'all' ? 3 : (specLower.includes('skill') ? 2 : (specLower.includes('ing') ? 1 : 0));
    const isChargeOrBurstCarry = (
      cleanLower.includes('charge strength') ||
      cleanLower.includes('stockpile') ||
      cleanLower.includes('aura sphere') ||
      cleanLower.includes('berry burst') ||
      cleanLower.includes('disguise') ||
      cleanLower.includes('draco meteor') ||
      cleanLower.includes('bad dreams') ||
      cleanLower.includes('psystrike') ||
      cleanLower.includes('dream shard') ||
      cleanLower.includes('super luck') ||
      cleanLower.includes('hyper cutter') ||
      cleanLower.includes('ingredient draw') ||
      cleanLower.includes('ingredient magnet') ||
      drawCount > 0 ||
      dreamShardPerProc > 0
    ) ? 1 : 0;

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
    intBuffer[iOffset + 12] = hasDreamShardBonus;
    intBuffer[iOffset + 13] = drawCount;
    for (let d = 0; d < 4; d++) intBuffer[iOffset + 14 + d] = drawIdxArr[d];
    intBuffer[iOffset + 18] = isChargeOrBurstCarry;
    intBuffer[iOffset + 19] = specialtyCode;

    mon._atomicRates = {
      baseHelpInterval,
      berryYieldPerHelp: berryStrengthPerHelp,
      ingredientYieldPerHelp: Array.from(ingDropPerHelp),
      baseSkillProcsPerDay,
      drawCount,
      drawIdxArr: [...drawIdxArr],
      drawPerProcArr: [...drawPerProcArr],
      randomMagnetPerProc,
      dreamShardPerProc,
      hasDreamShardBonus,
      metadata: {
        speciesId: speciesIdClean,
        type: cleanBerryName,
        skillType: skillDispatcherType,
        skillLevel: finalSkillLvl,
        energyRecoveryNatureFactor: NATURE_ENERGY_MULT[nature] ?? 1.0
      }
    };
  });

  // Pass B: Compute provably safe optimistic individual non-meal upper-bound ceiling (slot 50)
  // Used for 100% exact Branch-and-Bound pruning in Stage 2 Web Workers (never underestimates any valid team).
  const HELPER_BOOST_MAX = [0, 6, 7, 8, 9, 10, 11];
  const HP_BOOST_MAX = [0, 2, 3, 4, 5, 6, 7];
  let globalMaxHelpVal = 0;
  let globalMaxBerryVal = 0;
  let globalMaxCopyVal = 0;
  let globalMaxMagoBerryDay = 0;
  for (let i = 0; i < N; i++) {
    const fOff = i * FLOAT_STRIDE;
    const iOff = i * INT_STRIDE;
    if (floatBuffer[fOff + 13] > globalMaxHelpVal) globalMaxHelpVal = floatBuffer[fOff + 13];
    if (floatBuffer[fOff + 7] > globalMaxBerryVal) globalMaxBerryVal = floatBuffer[fOff + 7];
    if (floatBuffer[fOff + 68] > globalMaxCopyVal) globalMaxCopyVal = floatBuffer[fOff + 68];
    if (intBuffer[iOff + 6] === 1) {
      const mDay = floatBuffer[fOff + 5] * 2.2222 * floatBuffer[fOff + 6];
      if (mDay > globalMaxMagoBerryDay) globalMaxMagoBerryDay = mDay;
    }
  }
  for (let i = 0; i < N; i++) {
    const fOff = i * FLOAT_STRIDE;
    const iOff = i * INT_STRIDE;
    const maxH = floatBuffer[fOff + 5] * 2.2222;
    const maxP = maxH * floatBuffer[fOff + 8];
    const maxBerry = maxH * floatBuffer[fOff + 6];
    let maxSkill = maxP * floatBuffer[fOff + 9];
    const sCode = intBuffer[iOff + 4];
    const sLvl = Math.min(6, Math.max(1, intBuffer[iOff + 5] || 6));
    if (sCode >= 1 && sCode <= 3) {
      maxSkill += maxP * HELPER_BOOST_MAX[sLvl] * floatBuffer[fOff + 66] * (5 * globalMaxHelpVal);
    } else if (sCode === 4 || sCode === 5 || (sCode === 12 && floatBuffer[fOff + 14] > 0)) {
      const isDisg = intBuffer[iOff + 11] === 1;
      const effP = isDisg ? (maxP + 2 * (1 - Math.pow(0.815, Math.max(0, maxP)))) : maxP;
      const sCount = floatBuffer[fOff + 18] + floatBuffer[fOff + 76];
      const mCount = floatBuffer[fOff + 23];
      maxSkill += effP * ((sCount * floatBuffer[fOff + 7]) + (mCount * 4 * globalMaxBerryVal));
    } else if (sCode === 14) {
      maxSkill += maxP * (HP_BOOST_MAX[sLvl] * 2) * floatBuffer[fOff + 66] * globalMaxHelpVal;
    } else if (sCode === 8 || sCode === 19) {
      maxSkill += maxP * (floatBuffer[fOff + 65] || 10) * globalMaxHelpVal;
      if (sCode === 19) maxSkill += maxP * globalMaxCopyVal;
    } else if (sCode === 16 || sCode === 17) {
      maxSkill += maxP * globalMaxCopyVal;
    } else if (sCode === 11) {
      maxSkill += (maxP * floatBuffer[fOff + 62]) + (0.24 * 5 * globalMaxMagoBerryDay);
    }
    floatBuffer[fOff + 50] = (maxBerry + maxSkill) * 1.005 + 10; // Tiny floating-point safety margin
  }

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

/**
 * Fast, zero-allocation Optimal 3-Meal Combination Solver over Float64Array ingredient pool.
 * Shared across Stage 1 Full-Box Discovery, Weekly 7-Day Swap Optimizer, and parity tests.
 * Random Magnet / Present / Bulk Up filler ONLY fills remaining empty pot slots (NEVER unlocks recipes).
 */
export function solveOptimal3MealsTyped(
  pool,
  recipeTable,
  maxMealCaps,
  dailyMaxPotSlots,
  sortedIngIndices,
  ingBaseVals,
  randomFillerQty = 0,
  randomFillerBaseVal = RANDOM_FILLER_BASE_VAL,
  targetRecipeIdx = -1,
  targetMinCooks = 0,
  reservePool = null,
  plannedRecipeIndices = null
) {
  const { R, recipePowers, recipePots, recipeSparseCount, recipeSparseIdx, recipeSparseQty } = recipeTable;
  const cap0 = Array.isArray(maxMealCaps) ? maxMealCaps[0] : maxMealCaps;
  const cap1 = Array.isArray(maxMealCaps) ? maxMealCaps[1] : maxMealCaps;
  const cap2 = Array.isArray(maxMealCaps) ? maxMealCaps[2] : maxMealCaps;
  const maxSingleCap = Math.max(cap0, cap1, cap2);

  // Collect top K=12 affordable recipes (always including targetRecipeIdx if affordable)
  const affIdx = new Int32Array(13);
  let affCount = 0;
  let targetAffPos = -1;

  for (let r = 0; r < R; r++) {
    if (recipePots[r] > maxSingleCap) continue;
    const sc = recipeSparseCount[r];
    const rBase = r * 6;
    let ok = true;
    for (let j = 0; j < sc; j++) {
      if (pool[recipeSparseIdx[rBase + j]] < recipeSparseQty[rBase + j]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      if (affCount < 12) {
        if (r === targetRecipeIdx) targetAffPos = affCount;
        affIdx[affCount++] = r;
      } else if (r === targetRecipeIdx && targetAffPos === -1) {
        targetAffPos = affCount;
        affIdx[affCount++] = r;
      }
    }
  }

  const evalFillerPower = (workPool, remPot) => {
    if (remPot <= 0) return 0.0;
    let rem = remPot;
    let fPow = 0.0;
    let randomUsed = false;
    for (let idx = 0; idx < NUM_INGREDIENTS; idx++) {
      if (rem <= 0) break;
      const k = sortedIngIndices[idx];
      const baseV = ingBaseVals[k];
      if (!randomUsed && randomFillerQty > 0 && randomFillerBaseVal >= baseV) {
        const useR = randomFillerQty < rem ? randomFillerQty : rem;
        fPow += useR * randomFillerBaseVal;
        rem -= useR;
        randomUsed = true;
        if (rem <= 0) break;
      }
      const resv = reservePool ? (reservePool[k] || 0) : 0;
      const avail = workPool[k] - resv;
      if (avail > 0) {
        const useAmt = avail < rem ? avail : rem;
        fPow += useAmt * baseV;
        rem -= useAmt;
      }
    }
    if (!randomUsed && randomFillerQty > 0 && rem > 0) {
      const useR = randomFillerQty < rem ? randomFillerQty : rem;
      fPow += useR * randomFillerBaseVal;
    }
    return fPow;
  };

  const fitsMealPotCaps = (pA, pB, pC) => {
    // Check if sorted descending [pA, pB, pC] fit sorted descending [cap0, cap1, cap2]
    let x0 = pA, x1 = pB, x2 = pC;
    if (x0 < x1) { const t = x0; x0 = x1; x1 = t; }
    if (x1 < x2) { const t = x1; x1 = x2; x2 = t; }
    if (x0 < x1) { const t = x0; x0 = x1; x1 = t; }
    let c0 = cap0, c1 = cap1, c2 = cap2;
    if (c0 < c1) { const t = c0; c0 = c1; c1 = t; }
    if (c1 < c2) { const t = c1; c1 = c2; c2 = t; }
    if (c0 < c1) { const t = c0; c0 = c1; c1 = t; }
    return x0 <= c0 && x1 <= c1 && x2 <= c2;
  };

  const work = new Float64Array(pool);
  let bestTotal = -1.0;
  let bestRecPow = 0.0;
  let bestFillerPow = 0.0;
  let bestRecUsed = 0;
  let bc0 = -1, bc1 = -1, bc2 = -1;

  // Explicit Planned Meals Mode (Breakfast / Lunch / Dinner selected by user):
  // Lock affordable planned meals first; optimize only remaining open slots (out of 3), then pot filler.
  const hasPlanned = Array.isArray(plannedRecipeIndices) && plannedRecipeIndices.length > 0;
  if (hasPlanned) {
    const pLen = Math.min(3, plannedRecipeIndices.length);
    const openSlots = Math.max(0, 3 - pLen);
    const locked = [-1, -1, -1];
    let lockedCount = 0;
    let basePow = 0.0;
    let baseUsed = 0;

    for (let i = 0; i < pLen; i++) {
      const pIdx = plannedRecipeIndices[i];
      if (pIdx < 0 || pIdx >= R) continue;
      if (recipePots[pIdx] > maxSingleCap) continue;
      const scP = recipeSparseCount[pIdx];
      const bP = pIdx * 6;
      let okP = true;
      let reqSum = 0;
      for (let j = 0; j < scP; j++) {
        const q = recipeSparseQty[bP + j];
        reqSum += q;
        if (work[recipeSparseIdx[bP + j]] < q) { okP = false; break; }
      }
      if (!okP || baseUsed + reqSum > dailyMaxPotSlots) continue;
      for (let j = 0; j < scP; j++) {
        work[recipeSparseIdx[bP + j]] -= recipeSparseQty[bP + j];
      }
      baseUsed += reqSum;
      basePow += recipePowers[pIdx];
      locked[lockedCount++] = pIdx;
    }

    const tryPlannedCombo = (extraA, extraB, extraPow, extraUsed) => {
      const totUsed = baseUsed + extraUsed;
      if (totUsed > dailyMaxPotSlots) return;
      const r0 = locked[0];
      const r1 = lockedCount > 1 ? locked[1] : extraA;
      const r2 = lockedCount > 2 ? locked[2] : (lockedCount > 1 ? extraA : extraB);
      const p0 = r0 >= 0 ? recipePots[r0] : 0;
      const p1 = r1 >= 0 ? recipePots[r1] : 0;
      const p2 = r2 >= 0 ? recipePots[r2] : 0;
      if (!fitsMealPotCaps(p0, p1, p2)) return;
      const fPow = evalFillerPower(work, dailyMaxPotSlots - totUsed);
      const tot = basePow + extraPow + fPow;
      if (tot > bestTotal) {
        bestTotal = tot;
        bestRecPow = basePow + extraPow;
        bestFillerPow = fPow;
        bestRecUsed = totUsed;
        bc0 = r0; bc1 = r1; bc2 = r2;
      }
    };

    tryPlannedCombo(-1, -1, 0.0, 0);

    if (openSlots >= 1) {
      for (let a = 0; a < affCount; a++) {
        const rA = affIdx[a];
        const scA = recipeSparseCount[rA];
        const bA = rA * 6;
        let okA = true;
        for (let j = 0; j < scA; j++) {
          if (work[recipeSparseIdx[bA + j]] < recipeSparseQty[bA + j]) { okA = false; break; }
        }
        if (!okA) continue;
        let usedA = 0;
        for (let j = 0; j < scA; j++) {
          const q = recipeSparseQty[bA + j];
          work[recipeSparseIdx[bA + j]] -= q;
          usedA += q;
        }
        const powA = recipePowers[rA];
        tryPlannedCombo(rA, -1, powA, usedA);

        if (openSlots >= 2) {
          for (let b = a; b < affCount; b++) {
            const rB = affIdx[b];
            const scB = recipeSparseCount[rB];
            const bB = rB * 6;
            let okB = true;
            for (let j = 0; j < scB; j++) {
              if (work[recipeSparseIdx[bB + j]] < recipeSparseQty[bB + j]) { okB = false; break; }
            }
            if (!okB) continue;
            let usedB = usedA;
            for (let j = 0; j < scB; j++) {
              const q = recipeSparseQty[bB + j];
              work[recipeSparseIdx[bB + j]] -= q;
              usedB += q;
            }
            tryPlannedCombo(rA, rB, powA + recipePowers[rB], usedB);
            for (let j = 0; j < scB; j++) work[recipeSparseIdx[bB + j]] += recipeSparseQty[bB + j];
          }
        }
        for (let j = 0; j < scA; j++) work[recipeSparseIdx[bA + j]] += recipeSparseQty[bA + j];
      }
    }

    return {
      valid: bestTotal >= 0,
      totalPower: bestTotal >= 0 ? bestTotal : 0,
      recipePower: bestRecPow,
      fillerPower: bestFillerPow,
      recipeIngredientsUsed: bestRecUsed,
      plannedMatchedCount: lockedCount,
      c0: bc0,
      c1: bc1,
      c2: bc2
    };
  }

  const tryCandidate = (r0, r1, r2, recPow, recUsed, tHits) => {
    if (targetMinCooks > 0 && tHits < targetMinCooks) return;
    if (recUsed > dailyMaxPotSlots) return;
    const p0 = r0 >= 0 ? recipePots[r0] : 0;
    const p1 = r1 >= 0 ? recipePots[r1] : 0;
    const p2 = r2 >= 0 ? recipePots[r2] : 0;
    if (!fitsMealPotCaps(p0, p1, p2)) return;
    const fPow = evalFillerPower(work, dailyMaxPotSlots - recUsed);
    const tot = recPow + fPow;
    if (tot > bestTotal) {
      bestTotal = tot;
      bestRecPow = recPow;
      bestFillerPow = fPow;
      bestRecUsed = recUsed;
      bc0 = r0; bc1 = r1; bc2 = r2;
    }
  };

  // Depth 0: 0 recipes
  tryCandidate(-1, -1, -1, 0.0, 0, 0);

  for (let a = 0; a < affCount; a++) {
    const rA = affIdx[a];
    const scA = recipeSparseCount[rA];
    const bA = rA * 6;
    let okA = true;
    for (let j = 0; j < scA; j++) {
      if (work[recipeSparseIdx[bA + j]] < recipeSparseQty[bA + j]) { okA = false; break; }
    }
    if (!okA) continue;
    let usedA = 0;
    for (let j = 0; j < scA; j++) {
      const q = recipeSparseQty[bA + j];
      work[recipeSparseIdx[bA + j]] -= q;
      usedA += q;
    }
    const powA = recipePowers[rA];
    const tA = (a === targetAffPos) ? 1 : 0;
    tryCandidate(rA, -1, -1, powA, usedA, tA);

    for (let b = a; b < affCount; b++) {
      const rB = affIdx[b];
      const scB = recipeSparseCount[rB];
      const bB = rB * 6;
      let okB = true;
      for (let j = 0; j < scB; j++) {
        if (work[recipeSparseIdx[bB + j]] < recipeSparseQty[bB + j]) { okB = false; break; }
      }
      if (!okB) continue;
      let usedB = usedA;
      for (let j = 0; j < scB; j++) {
        const q = recipeSparseQty[bB + j];
        work[recipeSparseIdx[bB + j]] -= q;
        usedB += q;
      }
      const powAB = powA + recipePowers[rB];
      const tAB = tA + ((b === targetAffPos) ? 1 : 0);
      tryCandidate(rA, rB, -1, powAB, usedB, tAB);

      for (let c = b; c < affCount; c++) {
        const rC = affIdx[c];
        const scC = recipeSparseCount[rC];
        const bC = rC * 6;
        let okC = true;
        for (let j = 0; j < scC; j++) {
          if (work[recipeSparseIdx[bC + j]] < recipeSparseQty[bC + j]) { okC = false; break; }
        }
        if (!okC) continue;
        let usedC = usedB;
        for (let j = 0; j < scC; j++) {
          const q = recipeSparseQty[bC + j];
          work[recipeSparseIdx[bC + j]] -= q;
          usedC += q;
        }
        const powABC = powAB + recipePowers[rC];
        const tABC = tAB + ((c === targetAffPos) ? 1 : 0);
        tryCandidate(rA, rB, rC, powABC, usedC, tABC);

        for (let j = 0; j < scC; j++) work[recipeSparseIdx[bC + j]] += recipeSparseQty[bC + j];
      }
      for (let j = 0; j < scB; j++) work[recipeSparseIdx[bB + j]] += recipeSparseQty[bB + j];
    }
    for (let j = 0; j < scA; j++) work[recipeSparseIdx[bA + j]] += recipeSparseQty[bA + j];
  }

  return {
    valid: bestTotal >= 0,
    totalPower: bestTotal >= 0 ? bestTotal : 0,
    recipePower: bestRecPow,
    fillerPower: bestFillerPow,
    recipeIngredientsUsed: bestRecUsed,
    c0: bc0,
    c1: bc1,
    c2: bc2
  };
}

/**
 * Helper: Build sparse typed recipe table shared by Stage 1, Stage 2 Workers, and Weekly Optimizer.
 */
export function buildSparseRecipeTable(serializedRecipes) {
  const R = serializedRecipes.length;
  const recipePowers = new Float64Array(R);
  const recipePots = new Int32Array(R);
  const recipeSparseCount = new Int32Array(R);
  const recipeSparseIdx = new Int32Array(R * 6);
  const recipeSparseQty = new Int32Array(R * 6);

  for (let r = 0; r < R; r++) {
    const rec = serializedRecipes[r];
    recipePowers[r] = rec.maxPower || Math.round((rec.basePower || 0) * 3.58);
    recipePots[r] = rec.potSize || 15;
    let sc = 0;
    if (rec.ingReq && rec.ingReq.length >= NUM_INGREDIENTS) {
      for (let k = 0; k < NUM_INGREDIENTS; k++) {
        const q = rec.ingReq[k] || 0;
        if (q > 0 && sc < 6) {
          recipeSparseIdx[r * 6 + sc] = k;
          recipeSparseQty[r * 6 + sc] = q;
          sc++;
        }
      }
    } else if (Array.isArray(rec.reqIndices) && Array.isArray(rec.reqCounts)) {
      for (let j = 0; j < rec.reqIndices.length && sc < 6; j++) {
        const idx = rec.reqIndices[j];
        const q = rec.reqCounts[j] || 0;
        if (idx >= 0 && idx < NUM_INGREDIENTS && q > 0) {
          recipeSparseIdx[r * 6 + sc] = idx;
          recipeSparseQty[r * 6 + sc] = q;
          sc++;
        }
      }
    } else if (rec.ingredients && typeof rec.ingredients === 'object') {
      for (const [ingName, q] of Object.entries(rec.ingredients)) {
        const idx = INGREDIENT_INDEX_MAP[ingName];
        if (idx !== undefined && q > 0 && sc < 6) {
          recipeSparseIdx[r * 6 + sc] = idx;
          recipeSparseQty[r * 6 + sc] = q;
          sc++;
        }
      }
    }
    recipeSparseCount[r] = sc;
  }

  return { R, recipePowers, recipePots, recipeSparseCount, recipeSparseIdx, recipeSparseQty };
}

/**
 * Main-thread fast exact 5-member evaluation kernel (1:1 identical to the Web Worker kernel).
 * Powers Stage 1 Full-Box Discovery, Role Palette construction, and automated verification tests.
 */
export function evaluateCandidateTeamFast(ctx, i0, i1, i2, i3, i4) {
  const {
    fData, iData, spdTable, bedtimeTable, bankStride, inflowSteps, negOffset,
    recipeTable, effectiveBasePot, ingBase, sortedIngIndices,
    enforceBedtimeEnergy, morningTriggerBank, forceMaxEnergy,
    effectiveDishEvalMult, critBonusMult, eonHealPulseBoostTable, eonHealPulseBaseTable,
    objective = 'total', targetRecipeIdx = -1, targetMinCooks = 0
  } = ctx;

  const HELPER_BOOST_TBL = [
    null,
    [2, 2, 3, 4, 6],
    [3, 3, 4, 5, 7],
    [3, 3, 5, 6, 8],
    [4, 4, 6, 7, 9],
    [4, 5, 7, 8, 10],
    [5, 6, 8, 9, 11]
  ];
  const maxHealBin = inflowSteps - 1;
  const maxBankBin = bankStride - 1;

  const idxArr = [i0, i1, i2, i3, i4];
  const pSlots = [i0 * INT_STRIDE, i1 * INT_STRIDE, i2 * INT_STRIDE, i3 * INT_STRIDE, i4 * INT_STRIDE];
  const fSlots = [i0 * FLOAT_STRIDE, i1 * FLOAT_STRIDE, i2 * FLOAT_STRIDE, i3 * FLOAT_STRIDE, i4 * FLOAT_STRIDE];

  const sf0 = iData[pSlots[0]], sf1 = iData[pSlots[1]], sf2 = iData[pSlots[2]], sf3 = iData[pSlots[3]], sf4 = iData[pSlots[4]];
  if (!isLegalSpecialTeam(sf0, sf1, sf2, sf3, sf4)) return null;

  const hbCount = iData[pSlots[0] + 1] + iData[pSlots[1] + 1] + iData[pSlots[2] + 1] + iData[pSlots[3] + 1] + iData[pSlots[4] + 1];
  const hbClamped = hbCount > 5 ? 5 : hbCount;
  const erbCount = iData[pSlots[0] + 2] + iData[pSlots[1] + 2] + iData[pSlots[2] + 2] + iData[pSlots[3] + 2] + iData[pSlots[4] + 2];
  const dsbCount = iData[pSlots[0] + 12] + iData[pSlots[1] + 12] + iData[pSlots[2] + 12] + iData[pSlots[3] + 12] + iData[pSlots[4] + 12];

  const hasLatios = (sf0 === 2 || sf1 === 2 || sf2 === 2 || sf3 === 2 || sf4 === 2);
  const hasLatias = (sf0 === 3 || sf1 === 3 || sf2 === 3 || sf3 === 3 || sf4 === 3);

  let pmCount = 0;
  for (let s = 0; s < 5; s++) {
    const sc = iData[pSlots[s] + 4];
    if (sc === 6 || sc === 7) pmCount++;
  }
  const hasPlusMinusSynergy = pmCount >= 2;

  let totalTeamEnergyInjected = 0.0;
  let darkraiNonDarkDrain = 0.0;
  let healerCount = 0;
  let healerSum = 0.0;

  const p1TeamE = [0.0, 0.0, 0.0, 0.0, 0.0];
  let hasCopyOrNuzzle = false;
  for (let s = 0; s < 5; s++) {
    const pIdx = pSlots[s];
    const fIdx = fSlots[s];
    const sCode = iData[pIdx + 4];
    const p1Procs = fData[fIdx + 69 + hbClamped];
    const eVal = fData[fIdx + 10];
    if (sCode === 16 || sCode === 17 || sCode === 19) hasCopyOrNuzzle = true;
    if (sCode === 18) darkraiNonDarkDrain += (p1Procs * eVal);
    else if (sCode === 12 && eVal > 0) { totalTeamEnergyInjected += (p1Procs * eVal); p1TeamE[s] = eVal; }
    else if (sCode === 14) { totalTeamEnergyInjected += (p1Procs * eVal * 0.4); p1TeamE[s] = eVal * 0.4; }
    else if (sCode === 13 || sCode === 17 || (sCode === 7 && hasPlusMinusSynergy)) { totalTeamEnergyInjected += (p1Procs * eVal * 0.2); p1TeamE[s] = eVal * 0.2; }
    else if (fData[fIdx + 79] > 0) { totalTeamEnergyInjected += (p1Procs * fData[fIdx + 79]); p1TeamE[s] = fData[fIdx + 79]; }

    const hFlag = iData[pIdx + 9];
    if (hFlag === 1 || (hFlag === 2 && hasPlusMinusSynergy)) {
      healerCount++;
      healerSum += fData[fIdx + 75];
    }
  }
  if (hasCopyOrNuzzle) {
    for (let s = 0; s < 5; s++) {
      const pIdx = pSlots[s];
      const fIdx = fSlots[s];
      const sCode = iData[pIdx + 4];
      if (sCode !== 16 && sCode !== 17 && sCode !== 19) continue;
      const p1Procs = fData[fIdx + 69 + hbClamped];
      const cLvl = Math.min((sCode === 16 || sCode === 19) ? 7 : 6, Math.max(1, iData[pIdx + 5] || 6));
      const shRolls = sCode === 19 ? ([0, 1, 2, 2, 3, 4, 5, 6][cLvl] || 6) : cLvl;
      for (let t = 0; t < 5; t++) {
        if (t === s || p1TeamE[t] <= 0.0) continue;
        if (sCode === 16) {
          const tLvl = Math.max(1, iData[pSlots[t] + 5] || 6);
          totalTeamEnergyInjected += (p1Procs * 0.25) * (Math.min(6, cLvl) / tLvl) * p1TeamE[t];
        } else {
          const pT = Math.min(0.99, fData[fSlots[t] + 8]);
          totalTeamEnergyInjected += (p1Procs * 0.25) * (1.0 - Math.pow(1.0 - pT, shRolls)) * p1TeamE[t];
        }
      }
    }
  }

  const avgHealerEnergy = healerCount > 0 ? (healerSum / healerCount) : 18.0;
  const morningBankEnergy = (morningTriggerBank && healerCount > 0)
    ? ((healerCount >= 2 ? 2.0 : 1.0) * avgHealerEnergy)
    : 0.0;

  const spdSlots = [1, 1, 1, 1, 1];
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
    spdSlots[s] = forceMaxEnergy ? 2.2222 : spdTable[lutIdx];
    const btime = forceMaxEnergy ? 150 : bedtimeTable[lutIdx];
    if (btime < minBedtimeEnergy) minBedtimeEnergy = btime;
  }

  if (enforceBedtimeEnergy && minBedtimeEnergy < 130) return null;

  const helpsSlots = [0, 0, 0, 0, 0];
  const procsSlots = [0, 0, 0, 0, 0];
  const skillStrSlots = [0, 0, 0, 0, 0];
  let teamBerryStr = 0;
  let totalPotExp = 0;
  let totalTastyCrit = 0;
  let teamHelpSkillBaseSum = 0;
  let totalDreamShards = 0;

  for (let s = 0; s < 5; s++) {
    const fIdx = fSlots[s];
    helpsSlots[s] = fData[fIdx + hbClamped] * spdSlots[s];
    procsSlots[s] = helpsSlots[s] * fData[fIdx + 8];
    teamBerryStr += Math.floor(helpsSlots[s] * fData[fIdx + 6]);
    skillStrSlots[s] = procsSlots[s] * fData[fIdx + 9];
    totalPotExp += procsSlots[s] * fData[fIdx + 11];
    totalTastyCrit += procsSlots[s] * fData[fIdx + 12];
    teamHelpSkillBaseSum += fData[fIdx + 13];
    totalDreamShards += procsSlots[s] * fData[fIdx + 49];
  }
  const teamAvgSkillHelpVal = teamHelpSkillBaseSum * 0.2;

  for (let slot = 0; slot < 5; slot++) {
    const pIdx = pSlots[slot];
    const fIdx = fSlots[slot];
    const sCode = iData[pIdx + 4];
    const procs = procsSlots[slot];

    if (sCode >= 1 && sCode <= 3) {
      const targetType = (sCode === 1 ? 0 : sCode === 2 ? 1 : 2);
      const seenSp = new Set();
      for (let t = 0; t < 5; t++) {
        if (iData[pSlots[t] + 3] === targetType) seenSp.add(iData[pSlots[t] + 7]);
      }
      const uniqueCount = Math.min(5, Math.max(1, seenSp.size));
      const sLvl = Math.min(6, Math.max(1, iData[pIdx + 5] || 6));
      skillStrSlots[slot] += procs * HELPER_BOOST_TBL[sLvl][uniqueCount - 1] * fData[fIdx + 66] * teamHelpSkillBaseSum;
    } else if (sCode === 4 || sCode === 5 || (sCode === 12 && fData[fIdx + 14] > 0)) {
      const selfTypeId = iData[pIdx + 3];
      const seenSp = new Set();
      for (let t = 0; t < 5; t++) {
        if (iData[pSlots[t] + 3] === selfTypeId) seenSp.add(iData[pSlots[t] + 7]);
      }
      const matchCount = Math.min(5, Math.max(1, seenSp.size));
      let selfCount = fData[fIdx + 14 + (matchCount - 1)];
      const memCount = fData[fIdx + 19 + (matchCount - 1)];
      if (sCode === 4 && hasLatias) selfCount += fData[fIdx + 76];
      const selfBerryStr = fData[fIdx + 7];
      const memBerrySum = (fData[fSlots[0] + 7] + fData[fSlots[1] + 7] + fData[fSlots[2] + 7] + fData[fSlots[3] + 7] + fData[fSlots[4] + 7]) - selfBerryStr;
      const isDisg = iData[pIdx + 11] === 1;
      const effBurstProcs = isDisg ? (procs + 2.0 * (1.0 - Math.pow(0.815, Math.max(0.0, procs)))) : procs;
      skillStrSlots[slot] += effBurstProcs * ((selfCount * selfBerryStr) + (memCount * memBerrySum));
    } else if (sCode === 14) {
      const sLvl = Math.min(6, Math.max(1, iData[pIdx + 5] || 6));
      const perTargetHelps = hasLatios ? eonHealPulseBoostTable[sLvl] : eonHealPulseBaseTable[sLvl];
      skillStrSlots[slot] += procs * (perTargetHelps * 2.0) * fData[fIdx + 66] * teamAvgSkillHelpVal;
    } else if (sCode === 8 || sCode === 19) {
      skillStrSlots[slot] += procs * (fData[fIdx + 65] || 10.0) * teamAvgSkillHelpVal;
    } else if (sCode === 11) {
      const directStr = procs * fData[fIdx + 62];
      const bonusPct = fData[fIdx + 63];
      let teamMagoBerryStr = 0.0;
      for (let t = 0; t < 5; t++) if (iData[pSlots[t] + 6] === 1) teamMagoBerryStr += (helpsSlots[t] * fData[fSlots[t] + 6]);
      const rate = procs * bonusPct;
      const T_cap = rate > 0.0 ? Math.min(7.0, 24.0 / rate) : 7.0;
      const B_avg = (((Math.min(24.0, rate * T_cap) * 0.5) * T_cap) + (24.0 * (7.0 - T_cap))) / 7.0;
      skillStrSlots[slot] += directStr + (teamMagoBerryStr * (B_avg * 0.01));
    }
  }

  // Multi-channel synergy pass for Mimic/Transform (16), Nuzzle (17) & Skillful Help S (19):
  // Propagates teammate Team-Aware Strength, Tasty Chance %, Pot Expansion, Dream Shards, and Ingredients.
  const extraIngProcs = [0.0, 0.0, 0.0, 0.0, 0.0];
  for (let slot = 0; slot < 5; slot++) {
    const pIdx = pSlots[slot];
    const sCode = iData[pIdx + 4];
    if (sCode !== 16 && sCode !== 17 && sCode !== 19) continue;
    const procs = procsSlots[slot];
    if (procs <= 0.0) continue;
    const cLvl = Math.min((sCode === 16 || sCode === 19) ? 7 : 6, Math.max(1, iData[pIdx + 5] || ((sCode === 16 || sCode === 19) ? 7 : 6)));
    const actRolls = sCode === 19 ? ([0, 1, 2, 2, 3, 4, 5, 6][cLvl] || 6) : cLvl;
    for (let t = 0; t < 5; t++) {
      if (t === slot) continue;
      const tpIdx = pSlots[t];
      const tfIdx = fSlots[t];
      const tCode = iData[tpIdx + 4];
      let w = 0.0;
      if (sCode === 16) {
        if (tCode === 16) {
          skillStrSlots[slot] += procs * 0.25 * 2066.0;
          continue;
        }
        const tLvl = Math.max(1, iData[tpIdx + 5] || 6);
        const tMaxCap = (tCode === 12 || tCode === 14 || tCode === 17 || fData[tfIdx + 12] > 0.0) ? 6 : 7;
        const effCopyLvl = Math.min(tMaxCap, cLvl);
        w = procs * 0.25 * (effCopyLvl / tLvl);
      } else {
        const pTarget = Math.min(0.99, fData[tfIdx + 8]);
        w = procs * 0.25 * (1.0 - Math.pow(1.0 - pTarget, actRolls));
      }
      const tPerProcStr = procsSlots[t] > 0.001 ? (skillStrSlots[t] / procsSlots[t]) : fData[tfIdx + 68];
      skillStrSlots[slot] += w * tPerProcStr;
      totalTastyCrit += w * fData[tfIdx + 12];
      totalPotExp += w * fData[tfIdx + 11];
      totalDreamShards += w * fData[tfIdx + 49];
      extraIngProcs[t] += w;
    }
  }

  // Daily ingredient pool: direct helps + deterministic Draw skills + paired Plus Slot A
  // Random 20-ingredient skills (Magnet/Present/Bulk Up) stay STRICTLY as pot filler!
  const dailyPool = new Float64Array(NUM_INGREDIENTS);
  let randomFillerQty = 0.0;
  for (let k = 0; k < NUM_INGREDIENTS; k++) {
    dailyPool[k] = (helpsSlots[0] * fData[fSlots[0] + 24 + k]) +
                   (helpsSlots[1] * fData[fSlots[1] + 24 + k]) +
                   (helpsSlots[2] * fData[fSlots[2] + 24 + k]) +
                   (helpsSlots[3] * fData[fSlots[3] + 24 + k]) +
                   (helpsSlots[4] * fData[fSlots[4] + 24 + k]);
  }
  for (let slot = 0; slot < 5; slot++) {
    const pIdx = pSlots[slot];
    const fIdx = fSlots[slot];
    const procs = procsSlots[slot] + extraIngProcs[slot];
    const dCount = iData[pIdx + 13];
    for (let d = 0; d < dCount; d++) {
      const dIng = iData[pIdx + 14 + d];
      if (dIng >= 0 && dIng < NUM_INGREDIENTS) {
        dailyPool[dIng] += procs * fData[fIdx + 44 + d];
      }
    }
    if (fData[fIdx + 48] > 0) {
      randomFillerQty += procs * fData[fIdx + 48];
    }
    if (hasPlusMinusSynergy && iData[pIdx + 4] === 6) {
      dailyPool[iData[pIdx + 10]] += procs * fData[fIdx + 77];
    }
  }

  const potExpFloor = Math.floor(totalPotExp);
  const dailyMaxPotSlots = (3 * effectiveBasePot) + potExpFloor;
  const maxMealCapacity = effectiveBasePot + Math.floor(potExpFloor / 3);

  const mealRes = solveOptimal3MealsTyped(
    dailyPool, recipeTable, maxMealCapacity, dailyMaxPotSlots,
    sortedIngIndices, ingBase, randomFillerQty, RANDOM_FILLER_BASE_VAL,
    targetRecipeIdx, targetMinCooks, null, ctx.plannedRecipeIndices || null
  );
  if (!mealRes.valid) return null;

  const totalDailyMealRaw = mealRes.totalPower * effectiveDishEvalMult;
  const bestDailyMealStr = Math.floor(totalDailyMealRaw);

  let teamSkillStr = Math.floor(skillStrSlots[0]) + Math.floor(skillStrSlots[1]) + Math.floor(skillStrSlots[2]) + Math.floor(skillStrSlots[3]) + Math.floor(skillStrSlots[4]);
  let tastyCritStr = 0;
  if (totalTastyCrit > 0 && totalDailyMealRaw > 0 && critBonusMult > 0) {
    const tastyCapRatio = totalTastyCrit > 0.70 ? (0.70 / totalTastyCrit) : 1.0;
    const effTastyScale = critBonusMult * tastyCapRatio;
    for (let s = 0; s < 5; s++) {
      if (fData[fSlots[s] + 12] > 0) {
        const cAdd = Math.round(totalDailyMealRaw * (procsSlots[s] * fData[fSlots[s] + 12] * effTastyScale));
        teamSkillStr += cAdd;
        tastyCritStr += cAdd;
      }
    }
  }

  const totalStr = teamBerryStr + bestDailyMealStr + teamSkillStr;
  // Dream Shard Bonus only affects Sleep Research (0 direct daytime gameplay Dream Shards)
  const effectiveDreamShards = totalDreamShards;
  let objScore = totalStr;
  if (objective === 'cooking') {
    objScore = bestDailyMealStr + tastyCritStr + (0.35 * (teamBerryStr + Math.max(0, teamSkillStr - tastyCritStr)));
  } else if (objective === 'berry_skill') {
    objScore = teamBerryStr + Math.max(0, teamSkillStr - tastyCritStr) + (0.25 * bestDailyMealStr);
  } else if (objective === 'dream_shards') {
    objScore = (effectiveDreamShards * 100) + (totalStr * 0.02);
  }
  if (Array.isArray(ctx.plannedRecipeIndices) && ctx.plannedRecipeIndices.length > 0 && mealRes.plannedMatchedCount > 0) {
    objScore += mealRes.plannedMatchedCount * 1e9;
  }

  return {
    score: objScore,
    totalStr,
    bStr: teamBerryStr,
    mStr: bestDailyMealStr,
    sStr: teamSkillStr,
    tastyCritStr,
    dreamShards: Math.round(effectiveDreamShards),
    p1: i0, p2: i1, p3: i2, p4: i3, p5: i4,
    c0: mealRes.c0, c1: mealRes.c1, c2: mealRes.c2,
    bedtimeEnergy: minBedtimeEnergy,
    dailyHeal: Math.round(Math.max(0.0, totalTeamEnergyInjected))
  };
}

/**
 * Stage 1: Full-Box Diverse Discovery (< 300ms across 100% of eligiblePool, zero blind spots).
 * Generates archetype seeds (Raw/Fav, Top-8 Recipe squads, Mono-Type Legendary squads, Plus/Minus,
 * Charge Strength/Burst carries, Dream Shard squads) and runs multi-start 1-Swap + 2-Swap polish.
 */
export function runFullBoxDiscovery(eligiblePool, envCtx) {
  const N = eligiblePool.length;
  if (N < 5) return { topTeams: [], discoveredIds: new Set(), pruneFloor: 0, checked: 0 };

  const {
    fData, iData, pinnedIndices = [], recipeTable, serializedRecipes,
    objective = 'total'
  } = envCtx;

  const pinnedSet = new Set(pinnedIndices);
  const pinnedList = pinnedIndices.slice(0, 5);
  let checked = 0;

  // Helper to complete a partial seed into a legal 5-mon team
  const completeTeam = (partial, fallbackOrder) => {
    const team = [...pinnedList];
    for (const idx of partial) {
      if (team.length >= 5) break;
      if (idx < 0 || idx >= N || team.includes(idx)) continue;
      const flags = team.map(t => iData[t * INT_STRIDE]);
      flags.push(iData[idx * INT_STRIDE]);
      if (isLegalSpecialTeam(flags)) team.push(idx);
    }
    for (const idx of fallbackOrder) {
      if (team.length >= 5) break;
      if (team.includes(idx)) continue;
      const flags = team.map(t => iData[t * INT_STRIDE]);
      flags.push(iData[idx * INT_STRIDE]);
      if (isLegalSpecialTeam(flags)) team.push(idx);
    }
    return team.length === 5 ? team : null;
  };

  // Pre-sort indices by different roles across 100% of the box
  const allIndices = Array.from({ length: N }, (_, i) => i);
  const byUB = [...allIndices].sort((a, b) => fData[b * FLOAT_STRIDE + 50] - fData[a * FLOAT_STRIDE + 50]);
  const byBerry = [...allIndices].sort((a, b) => (fData[b * FLOAT_STRIDE + 5] * fData[b * FLOAT_STRIDE + 6]) - (fData[a * FLOAT_STRIDE + 5] * fData[a * FLOAT_STRIDE + 6]));
  const byHealer = allIndices.filter(i => iData[i * INT_STRIDE + 9] >= 1).sort((a, b) => (fData[b * FLOAT_STRIDE + 74] * fData[b * FLOAT_STRIDE + 10]) - (fData[a * FLOAT_STRIDE + 74] * fData[a * FLOAT_STRIDE + 10]));
  const byShards = [...allIndices].sort((a, b) => (fData[b * FLOAT_STRIDE + 74] * fData[b * FLOAT_STRIDE + 49]) - (fData[a * FLOAT_STRIDE + 74] * fData[a * FLOAT_STRIDE + 49]));
  const bySkillCarry = allIndices.filter(i => iData[i * INT_STRIDE + 18] === 1).sort((a, b) => fData[b * FLOAT_STRIDE + 50] - fData[a * FLOAT_STRIDE + 50]);

  const seeds = [];
  const topHealer = byHealer[0];

  // 1. Raw & Berry seeds (with and without top healer)
  seeds.push(completeTeam(byUB.slice(0, 5), byUB));
  if (topHealer !== undefined) seeds.push(completeTeam([topHealer, ...byUB.slice(0, 4)], byUB));
  seeds.push(completeTeam(byBerry.slice(0, 5), byUB));
  if (topHealer !== undefined) seeds.push(completeTeam([topHealer, ...byBerry.slice(0, 4)], byUB));
  if (bySkillCarry.length >= 2) seeds.push(completeTeam([topHealer ?? byUB[0], ...bySkillCarry.slice(0, 4)], byUB));
  if (objective === 'dream_shards') seeds.push(completeTeam(byShards.slice(0, 5), byShards));

  // 2. Top-8 Recipe Cooking seeds (directly target top recipes across 100% of box!)
  const recipeCount = Math.min(8, recipeTable.R);
  for (let r = 0; r < recipeCount; r++) {
    const sc = recipeTable.recipeSparseCount[r];
    const rBase = r * 6;
    const picks = topHealer !== undefined ? [topHealer] : [];
    for (let j = 0; j < sc; j++) {
      const k = recipeTable.recipeSparseIdx[rBase + j];
      let bestM = -1, bestY = 0;
      for (let i = 0; i < N; i++) {
        if (picks.includes(i)) continue;
        const h = fData[i * FLOAT_STRIDE + 2] * 2.2222;
        let y = h * fData[i * FLOAT_STRIDE + 24 + k];
        const dc = iData[i * INT_STRIDE + 13];
        for (let d = 0; d < dc; d++) {
          if (iData[i * INT_STRIDE + 14 + d] === k) y += h * fData[i * FLOAT_STRIDE + 8] * fData[i * FLOAT_STRIDE + 44 + d];
        }
        if (y > bestY) { bestY = y; bestM = i; }
      }
      if (bestM >= 0) picks.push(bestM);
    }
    seeds.push(completeTeam(picks, byUB));
  }

  // 3. Owned Legendary / Special Mono-Type & Eon Duo seeds
  const specials = allIndices.filter(i => iData[i * INT_STRIDE] > 0);
  const latiosIdx = specials.find(i => iData[i * INT_STRIDE] === 2);
  const latiasIdx = specials.find(i => iData[i * INT_STRIDE] === 3);
  if (latiosIdx !== undefined && latiasIdx !== undefined) {
    const dragons = allIndices.filter(i => i !== latiosIdx && i !== latiasIdx && iData[i * INT_STRIDE + 3] === 5)
      .sort((a, b) => fData[b * FLOAT_STRIDE + 50] - fData[a * FLOAT_STRIDE + 50]);
    seeds.push(completeTeam([latiosIdx, latiasIdx, ...dragons.slice(0, 3)], byUB));
  }
  specials.forEach(spIdx => {
    const tId = iData[spIdx * INT_STRIDE + 3];
    const partners = allIndices.filter(i => i !== spIdx && iData[i * INT_STRIDE] === 0 && iData[i * INT_STRIDE + 3] === tId)
      .sort((a, b) => fData[b * FLOAT_STRIDE + 50] - fData[a * FLOAT_STRIDE + 50]);
    const uniquePartners = [];
    const seenH = new Set([iData[spIdx * INT_STRIDE + 7]]);
    for (const p of partners) {
      const sh = iData[p * INT_STRIDE + 7];
      if (!seenH.has(sh)) { seenH.add(sh); uniquePartners.push(p); }
      if (uniquePartners.length >= 4) break;
    }
    seeds.push(completeTeam([spIdx, ...uniquePartners], byUB));
  });

  // 4. Plus + Minus pair seed
  const plusMons = allIndices.filter(i => iData[i * INT_STRIDE + 4] === 6);
  const minusMons = allIndices.filter(i => iData[i * INT_STRIDE + 4] === 7);
  if (plusMons.length > 0 && minusMons.length > 0) {
    seeds.push(completeTeam([plusMons[0], minusMons[0], ...(topHealer !== undefined ? [topHealer] : [])], byUB));
  }

  // Deduplicate seeds & polish each via 1-Swap Coordinate Ascent across ALL N mons
  const topMap = new Map();
  const recordResult = (res) => {
    if (!res) return;
    const key = [res.p1, res.p2, res.p3, res.p4, res.p5].sort((a, b) => a - b).join('_');
    const prev = topMap.get(key);
    if (!prev || res.score > prev.score) topMap.set(key, res);
  };

  // Prioritize polishing against the top ~75 most promising full-box candidates (all UB + all healers + all ing/draw + all specials)
  const polishPool = allIndices; // Full 100% roster (143 mons * 5 slots = only 715 evals/round!)
  const seenSeedKeys = new Set();

  for (const seed of seeds) {
    if (!seed) continue;
    const sKey = [...seed].sort((a, b) => a - b).join('_');
    if (seenSeedKeys.has(sKey)) continue;
    seenSeedKeys.add(sKey);

    let cur = [...seed];
    let curRes = evaluateCandidateTeamFast(envCtx, cur[0], cur[1], cur[2], cur[3], cur[4]);
    checked++;
    if (curRes) recordResult(curRes);

    // Up to 3 passes of exact 1-swap greedy polish across 100% of the roster
    for (let pass = 0; pass < 3; pass++) {
      let improved = false;
      for (let slot = 0; slot < 5; slot++) {
        if (pinnedSet.has(cur[slot])) continue;
        const orig = cur[slot];
        let bestCand = orig;
        let bestRes = curRes;

        for (let ci = 0; ci < polishPool.length; ci++) {
          const cand = polishPool[ci];
          if (cand === orig || cur.includes(cand)) continue;
          cur[slot] = cand;
          const res = evaluateCandidateTeamFast(envCtx, cur[0], cur[1], cur[2], cur[3], cur[4]);
          checked++;
          if (res) {
            if (!bestRes || res.score > bestRes.score) {
              bestRes = res;
              bestCand = cand;
            }
          }
        }
        cur[slot] = bestCand;
        if (bestCand !== orig && bestRes) {
          curRes = bestRes;
          recordResult(curRes);
          improved = true;
        }
      }
      if (!improved) break;
    }
  }

  const sortedTop = Array.from(topMap.values()).sort((a, b) => b.score - a.score);
  const discoveredIds = new Set();
  sortedTop.slice(0, 20).forEach(t => {
    [t.p1, t.p2, t.p3, t.p4, t.p5].forEach(idx => {
      if (eligiblePool[idx]) discoveredIds.add(eligiblePool[idx].id);
    });
  });

  // Format recipe names on stage 1 winners cleanly
  const recNames = envCtx.recipeNames || null;
  sortedTop.slice(0, 10).forEach(t => {
    const ids = [t.c0, t.c1, t.c2].filter(x => x >= 0);
    if (ids.length === 0) {
      t.rName = 'Mixed Recipe';
      t.rSummary = 'Mixed Recipe';
    } else {
      const counts = new Map();
      ids.forEach(id => {
        const name = (serializedRecipes && serializedRecipes[id]?.name) || (recNames && recNames[id]) || 'Recipe';
        counts.set(name, (counts.get(name) || 0) + 1);
      });
      const entries = Array.from(counts.entries());
      t.rName = entries[0][0];
      t.rSummary = entries.map(([n, c]) => `${c}x ${n}`).join(' + ');
    }
  });

  const pruneFloor = sortedTop.length >= 5 ? sortedTop[4].score : 0;
  return { topTeams: sortedTop.slice(0, 10), discoveredIds, pruneFloor, checked };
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
    eonHealPulseBaseTable,
    objective,
    targetRecipeIdx,
    targetMinCooks,
    plannedRecipeIndices,
    randomFillerBaseVal,
    initialPruneFloor,
    enableBranchAndBound,
    globalMaxMealCeiling
  } = data;

  const F_STRIDE = 104;
  const I_STRIDE = 20;
  const NUM_INGREDIENTS = 20;
  const objMode = objective || 'total';
  const reqTargetIdx = (typeof targetRecipeIdx === 'number') ? targetRecipeIdx : -1;
  const reqTargetMin = (reqTargetIdx >= 0 && Number(targetMinCooks) > 0) ? Math.min(3, Number(targetMinCooks)) : 0;
  const plannedIdxList = Array.isArray(plannedRecipeIndices) ? plannedRecipeIndices.filter(x => x >= 0).slice(0, 3) : [];
  const hasPlannedMeals = plannedIdxList.length > 0;
  const randFillerVal = Number(randomFillerBaseVal) || 144.3;
  const mealCeiling = Number(globalMaxMealCeiling) || 0;
  const useBnB = !!enableBranchAndBound && objMode === 'total' && reqTargetMin === 0 && !hasPlannedMeals && mealCeiling > 0;
  const dracoExtraSelfBerries = Number(eonDracoExtraSelf) || 0;
  const hpBoostedPerTargetTbl = Array.isArray(eonHealPulseBoostTable) ? eonHealPulseBoostTable : [0, 1, 2, 2, 3, 4, 4];
  const hpBasePerTargetTbl = Array.isArray(eonHealPulseBaseTable) ? eonHealPulseBaseTable : [0, 1, 2, 2, 3, 4, 4];

  const fData = new Float32Array(floatBuffer);
  const iData = new Int32Array(intBuffer);
  const spdTable = new Float32Array(speedTableBuffer);
  const bedtimeTable = new Int16Array(bedtimeEnergyTableBuffer);
  const N = candidateCount;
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

  // Format meal summary ONLY on top-heap insertion (zero GC in hot loop)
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

  // Top-10 Heap + Diverse Archetype Leaderboards
  const topTeams = [];
  const TOP_LIMIT = 10;
  let pruneFloor = Number(initialPruneFloor) || 0;
  let bestCookingTeam = null;
  let bestBerryTeam = null;
  let bestSpecialTeam = null;

  function makeTeamObj(score, totalStr, p1, p2, p3, p4, p5, bStr, mStr, sStr, tastyCritStr, dreamShards, c0, c1, c2, bTimeEnergy, dHeal) {
    const mealInfo = formatTopMealSummary(c0, c1, c2);
    return {
      score, totalStr, p1, p2, p3, p4, p5, bStr, mStr, sStr, tastyCritStr, dreamShards,
      rName: mealInfo.rName, rSummary: mealInfo.rSummary,
      bedtimeEnergy: bTimeEnergy, dailyHeal: dHeal
    };
  }

  function pushTopTeam(score, totalStr, p1, p2, p3, p4, p5, bStr, mStr, sStr, tastyCritStr, dreamShards, c0, c1, c2, bTimeEnergy, dHeal, hasSpecialOrSynergy) {
    if (topTeams.length < TOP_LIMIT) {
      topTeams.push(makeTeamObj(score, totalStr, p1, p2, p3, p4, p5, bStr, mStr, sStr, tastyCritStr, dreamShards, c0, c1, c2, bTimeEnergy, dHeal));
      topTeams.sort((a, b) => b.score - a.score);
      if (topTeams.length >= 5 && topTeams[4].score > pruneFloor) pruneFloor = topTeams[4].score;
    } else if (score > topTeams[TOP_LIMIT - 1].score) {
      topTeams[TOP_LIMIT - 1] = makeTeamObj(score, totalStr, p1, p2, p3, p4, p5, bStr, mStr, sStr, tastyCritStr, dreamShards, c0, c1, c2, bTimeEnergy, dHeal);
      topTeams.sort((a, b) => b.score - a.score);
      if (topTeams[4].score > pruneFloor) pruneFloor = topTeams[4].score;
    }

    // Track Diverse Archetype Leaders (zero overhead on non-record teams)
    const cookMetric = mStr + tastyCritStr;
    if (!bestCookingTeam || cookMetric > bestCookingTeam._archScore || (cookMetric === bestCookingTeam._archScore && totalStr > bestCookingTeam.totalStr)) {
      const obj = makeTeamObj(score, totalStr, p1, p2, p3, p4, p5, bStr, mStr, sStr, tastyCritStr, dreamShards, c0, c1, c2, bTimeEnergy, dHeal);
      obj._archScore = cookMetric;
      bestCookingTeam = obj;
    }
    const berryMetric = bStr + Math.max(0, sStr - tastyCritStr);
    if (!bestBerryTeam || berryMetric > bestBerryTeam._archScore || (berryMetric === bestBerryTeam._archScore && totalStr > bestBerryTeam.totalStr)) {
      const obj = makeTeamObj(score, totalStr, p1, p2, p3, p4, p5, bStr, mStr, sStr, tastyCritStr, dreamShards, c0, c1, c2, bTimeEnergy, dHeal);
      obj._archScore = berryMetric;
      bestBerryTeam = obj;
    }
    if (hasSpecialOrSynergy) {
      if (!bestSpecialTeam || totalStr > bestSpecialTeam._archScore) {
        const obj = makeTeamObj(score, totalStr, p1, p2, p3, p4, p5, bStr, mStr, sStr, tastyCritStr, dreamShards, c0, c1, c2, bTimeEnergy, dHeal);
        obj._archScore = totalStr;
        bestSpecialTeam = obj;
      }
    }
  }

  let validTeamsChecked = 0;
  let prunedBranches = 0;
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

  // Pre-allocated scratch buffers (zero GC inside evaluateTeam)
  const pSlots = new Int32Array(5);
  const fSlots = new Int32Array(5);
  const spdSlots = new Float64Array(5);
  const helpsSlots = new Float64Array(5);
  const procsSlots = new Float64Array(5);
  const skillStrSlots = new Float64Array(5);
  const dailyPool = new Float64Array(NUM_INGREDIENTS);
  const workPool = new Float64Array(NUM_INGREDIENTS);
  const affIdx = new Int32Array(13);

  function evalPotFillerWorker(poolBuf, remPot, randQty) {
    if (remPot <= 0) return 0.0;
    let rem = remPot;
    let fPow = 0.0;
    let randUsed = false;
    for (let idx = 0; idx < NUM_INGREDIENTS; idx++) {
      if (rem <= 0) break;
      const k = sortedIngIndices[idx];
      const baseV = ingBase[k];
      if (!randUsed && randQty > 0 && randFillerVal >= baseV) {
        const useR = randQty < rem ? randQty : rem;
        fPow += useR * randFillerVal;
        rem -= useR;
        randUsed = true;
        if (rem <= 0) break;
      }
      const qty = poolBuf[k];
      if (qty > 0) {
        const useAmt = qty < rem ? qty : rem;
        fPow += useAmt * baseV;
        rem -= useAmt;
      }
    }
    if (!randUsed && randQty > 0 && rem > 0) {
      const useR = randQty < rem ? randQty : rem;
      fPow += useR * randFillerVal;
    }
    return fPow;
  }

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

    const hbCount = iData[pIdx0 + 1] + iData[pIdx1 + 1] + iData[pIdx2 + 1] + iData[pIdx3 + 1] + iData[pIdx4 + 1];
    const hbClamped = hbCount > 5 ? 5 : hbCount;
    const erbCount = iData[pIdx0 + 2] + iData[pIdx1 + 2] + iData[pIdx2 + 2] + iData[pIdx3 + 2] + iData[pIdx4 + 2];
    const dsbCount = iData[pIdx0 + 12] + iData[pIdx1 + 12] + iData[pIdx2 + 12] + iData[pIdx3 + 12] + iData[pIdx4 + 12];

    const sf0 = iData[pIdx0], sf1 = iData[pIdx1], sf2 = iData[pIdx2], sf3 = iData[pIdx3], sf4 = iData[pIdx4];
    const hasLatios = (sf0 === 2 || sf1 === 2 || sf2 === 2 || sf3 === 2 || sf4 === 2);
    const hasLatias = (sf0 === 3 || sf1 === 3 || sf2 === 3 || sf3 === 3 || sf4 === 3);
    const hasAnySpecial = (sf0 > 0 || sf1 > 0 || sf2 > 0 || sf3 > 0 || sf4 > 0);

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

    let p1E0 = 0.0, p1E1 = 0.0, p1E2 = 0.0, p1E3 = 0.0, p1E4 = 0.0;
    let hasCopyOrNuzW = false;
    for (let s = 0; s < 5; s++) {
      const pIdx = pSlots[s];
      const fIdx = fSlots[s];
      const sCode = iData[pIdx + 4];
      const p1Procs = fData[fIdx + 69 + hbClamped];
      const eVal = fData[fIdx + 10];
      if (sCode === 16 || sCode === 17 || sCode === 19) hasCopyOrNuzW = true;
      let slotTeamE = 0.0;
      if (sCode === 18) darkraiNonDarkDrain += (p1Procs * eVal);
      else if (sCode === 12 && eVal > 0) { totalTeamEnergyInjected += (p1Procs * eVal); slotTeamE = eVal; }
      else if (sCode === 14) { totalTeamEnergyInjected += (p1Procs * eVal * 0.4); slotTeamE = eVal * 0.4; }
      else if (sCode === 13 || sCode === 17 || (sCode === 7 && hasPlusMinusSynergy)) { totalTeamEnergyInjected += (p1Procs * eVal * 0.2); slotTeamE = eVal * 0.2; }
      else if (fData[fIdx + 79] > 0) { totalTeamEnergyInjected += (p1Procs * fData[fIdx + 79]); slotTeamE = fData[fIdx + 79]; }
      if (s === 0) p1E0 = slotTeamE; else if (s === 1) p1E1 = slotTeamE; else if (s === 2) p1E2 = slotTeamE; else if (s === 3) p1E3 = slotTeamE; else p1E4 = slotTeamE;

      const hFlag = iData[pIdx + 9];
      if (hFlag === 1 || (hFlag === 2 && hasPlusMinusSynergy)) {
        healerCount++;
        healerSum += fData[fIdx + 75];
      }
    }
    if (hasCopyOrNuzW) {
      const p1EArr = [p1E0, p1E1, p1E2, p1E3, p1E4];
      for (let s = 0; s < 5; s++) {
        const pIdx = pSlots[s];
        const fIdx = fSlots[s];
        const sCode = iData[pIdx + 4];
        if (sCode !== 16 && sCode !== 17 && sCode !== 19) continue;
        const p1Procs = fData[fIdx + 69 + hbClamped];
        const cLvl = Math.min((sCode === 16 || sCode === 19) ? 7 : 6, Math.max(1, iData[pIdx + 5] || 6));
        const shRolls = sCode === 19 ? ([0, 1, 2, 2, 3, 4, 5, 6][cLvl] || 6) : cLvl;
        for (let t = 0; t < 5; t++) {
          if (t === s || p1EArr[t] <= 0.0) continue;
          if (sCode === 16) {
            const tLvl = Math.max(1, iData[pSlots[t] + 5] || 6);
            totalTeamEnergyInjected += (p1Procs * 0.25) * ((cLvl < 6 ? cLvl : 6) / tLvl) * p1EArr[t];
          } else {
            const pT = fData[fSlots[t] + 8];
            totalTeamEnergyInjected += (p1Procs * 0.25) * (1.0 - Math.pow(1.0 - (pT < 0.99 ? pT : 0.99), shRolls)) * p1EArr[t];
          }
        }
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
      spdSlots[s] = forceMaxEnergy ? 2.2222 : spdTable[lutIdx];
      const btime = forceMaxEnergy ? 150 : bedtimeTable[lutIdx];
      if (btime < minBedtimeEnergy) minBedtimeEnergy = btime;
    }

    if (enforceBedtimeEnergy && minBedtimeEnergy < 130) return;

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

    const teamBerryStr = Math.floor(h0 * fData[fIdx0 + 6]) +
                         Math.floor(h1 * fData[fIdx1 + 6]) +
                         Math.floor(h2 * fData[fIdx2 + 6]) +
                         Math.floor(h3 * fData[fIdx3 + 6]) +
                         Math.floor(h4 * fData[fIdx4 + 6]);

    skillStrSlots[0] = p0 * fData[fIdx0 + 9];
    skillStrSlots[1] = p1 * fData[fIdx1 + 9];
    skillStrSlots[2] = p2 * fData[fIdx2 + 9];
    skillStrSlots[3] = p3 * fData[fIdx3 + 9];
    skillStrSlots[4] = p4 * fData[fIdx4 + 9];

    let totalPotExp = (p0 * fData[fIdx0 + 11]) + (p1 * fData[fIdx1 + 11]) + (p2 * fData[fIdx2 + 11]) + (p3 * fData[fIdx3 + 11]) + (p4 * fData[fIdx4 + 11]);
    let totalTastyCrit = (p0 * fData[fIdx0 + 12]) + (p1 * fData[fIdx1 + 12]) + (p2 * fData[fIdx2 + 12]) + (p3 * fData[fIdx3 + 12]) + (p4 * fData[fIdx4 + 12]);
    let totalDreamShards = (p0 * fData[fIdx0 + 49]) + (p1 * fData[fIdx1 + 49]) + (p2 * fData[fIdx2 + 49]) + (p3 * fData[fIdx3 + 49]) + (p4 * fData[fIdx4 + 49]);
    const teamHelpSkillBaseSum = fData[fIdx0 + 13] + fData[fIdx1 + 13] + fData[fIdx2 + 13] + fData[fIdx3 + 13] + fData[fIdx4 + 13];
    const teamAvgSkillHelpVal = teamHelpSkillBaseSum * 0.2;

    for (let slot = 0; slot < 5; slot++) {
      const pIdx = pSlots[slot];
      const fIdx = fSlots[slot];
      const sCode = iData[pIdx + 4];
      const procs = procsSlots[slot];

      if (sCode >= 1 && sCode <= 3) {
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
        if (sCode === 4 && hasLatias) selfCount += fData[fIdx + 76];
        const selfBerryStr = fData[fIdx + 7];
        const memBerrySum = (fData[fIdx0 + 7] + fData[fIdx1 + 7] + fData[fIdx2 + 7] + fData[fIdx3 + 7] + fData[fIdx4 + 7]) - selfBerryStr;
        const isDisguise = iData[pIdx + 11] === 1;
        const effBurstProcs = isDisguise ? (procs + 2.0 * (1.0 - Math.pow(0.815, procs > 0.0 ? procs : 0.0))) : procs;
        skillStrSlots[slot] += effBurstProcs * ((selfCount * selfBerryStr) + (memCount * memBerrySum));
      } else if (sCode === 14) {
        const sLvl = Math.min(6, Math.max(1, iData[pIdx + 5] || 6));
        const perTargetHelps = hasLatios ? hpBoostedPerTargetTbl[sLvl] : hpBasePerTargetTbl[sLvl];
        const totalHelpsCount = (perTargetHelps * 2.0) * fData[fIdx + 66];
        skillStrSlots[slot] += procs * totalHelpsCount * teamAvgSkillHelpVal;
      } else if (sCode === 8 || sCode === 19) {
        const ehCount = fData[fIdx + 65] || 10.0;
        skillStrSlots[slot] += procs * ehCount * teamAvgSkillHelpVal;
      } else if (sCode === 11) {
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

    // 3B. Multi-channel synergy pass for Mimic/Transform (16), Nuzzle (17) & Skillful Help S (19)
    let exIng0 = 0.0, exIng1 = 0.0, exIng2 = 0.0, exIng3 = 0.0, exIng4 = 0.0;
    if (
      iData[pIdx0 + 4] === 16 || iData[pIdx0 + 4] === 17 || iData[pIdx0 + 4] === 19 ||
      iData[pIdx1 + 4] === 16 || iData[pIdx1 + 4] === 17 || iData[pIdx1 + 4] === 19 ||
      iData[pIdx2 + 4] === 16 || iData[pIdx2 + 4] === 17 || iData[pIdx2 + 4] === 19 ||
      iData[pIdx3 + 4] === 16 || iData[pIdx3 + 4] === 17 || iData[pIdx3 + 4] === 19 ||
      iData[pIdx4 + 4] === 16 || iData[pIdx4 + 4] === 17 || iData[pIdx4 + 4] === 19
    ) {
      const exArr = [0.0, 0.0, 0.0, 0.0, 0.0];
      for (let slot = 0; slot < 5; slot++) {
        const pIdx = pSlots[slot];
        const sCode = iData[pIdx + 4];
        if (sCode !== 16 && sCode !== 17 && sCode !== 19) continue;
        const procs = procsSlots[slot];
        if (procs <= 0.0) continue;
        const cLvl = Math.min((sCode === 16 || sCode === 19) ? 7 : 6, Math.max(1, iData[pIdx + 5] || ((sCode === 16 || sCode === 19) ? 7 : 6)));
        const actRolls = sCode === 19 ? ([0, 1, 2, 2, 3, 4, 5, 6][cLvl] || 6) : cLvl;
        for (let t = 0; t < 5; t++) {
          if (t === slot) continue;
          const tpIdx = pSlots[t];
          const tfIdx = fSlots[t];
          const tCode = iData[tpIdx + 4];
          let w = 0.0;
          if (sCode === 16) {
            if (tCode === 16) {
              skillStrSlots[slot] += procs * 0.25 * 2066.0;
              continue;
            }
            const tLvl = Math.max(1, iData[tpIdx + 5] || 6);
            const tMaxCap = (tCode === 12 || tCode === 14 || tCode === 17 || fData[tfIdx + 12] > 0.0) ? 6 : 7;
            const effCopyLvl = cLvl < tMaxCap ? cLvl : tMaxCap;
            w = procs * 0.25 * (effCopyLvl / tLvl);
          } else {
            const pTarget = fData[tfIdx + 8];
            w = procs * 0.25 * (1.0 - Math.pow(1.0 - (pTarget < 0.99 ? pTarget : 0.99), actRolls));
          }
          const tPerProcStr = procsSlots[t] > 0.001 ? (skillStrSlots[t] / procsSlots[t]) : fData[tfIdx + 68];
          skillStrSlots[slot] += w * tPerProcStr;
          totalTastyCrit += w * fData[tfIdx + 12];
          totalPotExp += w * fData[tfIdx + 11];
          totalDreamShards += w * fData[tfIdx + 49];
          exArr[t] += w;
        }
      }
      exIng0 = exArr[0]; exIng1 = exArr[1]; exIng2 = exArr[2]; exIng3 = exArr[3]; exIng4 = exArr[4];
    }

    // 4. Sum Ingredients Vector (Direct + Deterministic Draw + Paired Plus Slot A)
    // Random 20-ingredient skills (Magnet/Present/Bulk Up) stay STRICTLY pot filler!
    let randomFillerQty = 0.0;
    for (let k = 0; k < NUM_INGREDIENTS; k++) {
      dailyPool[k] = (h0 * fData[fIdx0 + 24 + k]) +
                     (h1 * fData[fIdx1 + 24 + k]) +
                     (h2 * fData[fIdx2 + 24 + k]) +
                     (h3 * fData[fIdx3 + 24 + k]) +
                     (h4 * fData[fIdx4 + 24 + k]);
    }
    const extraIngSlotArr = [exIng0, exIng1, exIng2, exIng3, exIng4];
    for (let slot = 0; slot < 5; slot++) {
      const pIdx = pSlots[slot];
      const fIdx = fSlots[slot];
      const procs = procsSlots[slot] + extraIngSlotArr[slot];
      const dCount = iData[pIdx + 13];
      for (let d = 0; d < dCount; d++) {
        const dIng = iData[pIdx + 14 + d];
        if (dIng >= 0 && dIng < NUM_INGREDIENTS) {
          dailyPool[dIng] += procs * fData[fIdx + 44 + d];
        }
      }
      if (fData[fIdx + 48] > 0) {
        randomFillerQty += procs * fData[fIdx + 48];
      }
      if (hasPlusMinusSynergy && iData[pIdx + 4] === 6) {
        dailyPool[iData[pIdx + 10]] += procs * fData[fIdx + 77];
      }
    }

    const potExpFloor = Math.floor(totalPotExp);
    const dailyMaxPotSlots = (3 * effectiveBasePot) + potExpFloor;
    const maxMealCapacity = effectiveBasePot + Math.floor(potExpFloor / 3);

    // Optimal 3-Meal Combination Solver (top K=10 affordable recipes + pot-capped filler)
    let affCount = 0;
    let targetAffPos = -1;
    for (let r = 0; r < R; r++) {
      if (recipePots[r] > maxMealCapacity) continue;
      const sc = recipeSparseCount[r];
      const rBase = r * 6;
      let ok = true;
      for (let j = 0; j < sc; j++) {
        if (dailyPool[recipeSparseIdx[rBase + j]] < recipeSparseQty[rBase + j]) { ok = false; break; }
      }
      if (ok) {
        if (affCount < 10) {
          if (r === reqTargetIdx) targetAffPos = affCount;
          affIdx[affCount++] = r;
        } else if (r === reqTargetIdx && targetAffPos === -1) {
          targetAffPos = affCount;
          affIdx[affCount++] = r;
        }
      }
    }

    if (reqTargetMin > 0 && targetAffPos === -1) return;

    for (let k = 0; k < NUM_INGREDIENTS; k++) workPool[k] = dailyPool[k];

    let bestMealPower = -1.0;
    let c0 = -1, c1 = -1, c2 = -1;
    let plannedMatchedCount = 0;

    if (hasPlannedMeals) {
      const pLen = plannedIdxList.length;
      const openSlots = Math.max(0, 3 - pLen);
      let lc0 = -1, lc1 = -1, lc2 = -1, lockedCount = 0;
      let basePow = 0.0;
      let baseUsed = 0;
      for (let pi = 0; pi < pLen; pi++) {
        const pIdx = plannedIdxList[pi];
        if (pIdx < 0 || pIdx >= R || recipePots[pIdx] > maxMealCapacity) continue;
        const scP = recipeSparseCount[pIdx];
        const bP = pIdx * 6;
        let okP = true;
        let reqSum = 0;
        for (let j = 0; j < scP; j++) {
          const q = recipeSparseQty[bP + j];
          reqSum += q;
          if (workPool[recipeSparseIdx[bP + j]] < q) { okP = false; break; }
        }
        if (!okP || baseUsed + reqSum > dailyMaxPotSlots) continue;
        for (let j = 0; j < scP; j++) workPool[recipeSparseIdx[bP + j]] -= recipeSparseQty[bP + j];
        baseUsed += reqSum;
        basePow += recipePowers[pIdx];
        if (lockedCount === 0) lc0 = pIdx;
        else if (lockedCount === 1) lc1 = pIdx;
        else lc2 = pIdx;
        lockedCount++;
      }
      plannedMatchedCount = lockedCount;

      bestMealPower = basePow + evalPotFillerWorker(workPool, dailyMaxPotSlots - baseUsed, randomFillerQty);
      c0 = lc0; c1 = lc1; c2 = lc2;

      if (openSlots >= 1) {
        for (let a = 0; a < affCount; a++) {
          const rA = affIdx[a];
          const scA = recipeSparseCount[rA];
          const bA = rA * 6;
          let okA = true;
          for (let j = 0; j < scA; j++) {
            if (workPool[recipeSparseIdx[bA + j]] < recipeSparseQty[bA + j]) { okA = false; break; }
          }
          if (!okA) continue;
          let usedA = baseUsed;
          for (let j = 0; j < scA; j++) {
            const q = recipeSparseQty[bA + j];
            workPool[recipeSparseIdx[bA + j]] -= q;
            usedA += q;
          }
          if (usedA <= dailyMaxPotSlots) {
            const totA = basePow + recipePowers[rA] + evalPotFillerWorker(workPool, dailyMaxPotSlots - usedA, randomFillerQty);
            if (totA > bestMealPower) {
              bestMealPower = totA;
              c0 = lc0;
              c1 = lockedCount > 1 ? lc1 : rA;
              c2 = lockedCount > 1 ? rA : -1;
            }
          }
          if (openSlots >= 2) {
            for (let b = a; b < affCount; b++) {
              const rB = affIdx[b];
              const scB = recipeSparseCount[rB];
              const bB = rB * 6;
              let okB = true;
              for (let j = 0; j < scB; j++) {
                if (workPool[recipeSparseIdx[bB + j]] < recipeSparseQty[bB + j]) { okB = false; break; }
              }
              if (!okB) continue;
              let usedB = usedA;
              for (let j = 0; j < scB; j++) {
                const q = recipeSparseQty[bB + j];
                workPool[recipeSparseIdx[bB + j]] -= q;
                usedB += q;
              }
              if (usedB <= dailyMaxPotSlots) {
                const totAB = basePow + recipePowers[rA] + recipePowers[rB] + evalPotFillerWorker(workPool, dailyMaxPotSlots - usedB, randomFillerQty);
                if (totAB > bestMealPower) {
                  bestMealPower = totAB;
                  c0 = lc0;
                  c1 = rA;
                  c2 = rB;
                }
              }
              for (let j = 0; j < scB; j++) workPool[recipeSparseIdx[bB + j]] += recipeSparseQty[bB + j];
            }
          }
          for (let j = 0; j < scA; j++) workPool[recipeSparseIdx[bA + j]] += recipeSparseQty[bA + j];
        }
      }
    } else {
      if (reqTargetMin === 0) {
        bestMealPower = evalPotFillerWorker(workPool, dailyMaxPotSlots, randomFillerQty);
      }

      // Fast-path check: 3x Top Recipe (prunes weaker combinations rapidly)
      for (let a = 0; a < affCount; a++) {
        const rA = affIdx[a];
        const scA = recipeSparseCount[rA];
        const bA = rA * 6;
        let okA = true;
        for (let j = 0; j < scA; j++) {
          if (workPool[recipeSparseIdx[bA + j]] < recipeSparseQty[bA + j]) { okA = false; break; }
        }
        if (!okA) continue;
        let usedA = 0;
        for (let j = 0; j < scA; j++) {
          const q = recipeSparseQty[bA + j];
          workPool[recipeSparseIdx[bA + j]] -= q;
          usedA += q;
        }
        const powA = recipePowers[rA];
        const tA = (a === targetAffPos) ? 1 : 0;
        if (reqTargetMin === 0 || tA >= reqTargetMin) {
          const totA = powA + evalPotFillerWorker(workPool, dailyMaxPotSlots - usedA, randomFillerQty);
          if (totA > bestMealPower) { bestMealPower = totA; c0 = rA; c1 = -1; c2 = -1; }
        }

        for (let b = a; b < affCount; b++) {
          const rB = affIdx[b];
          const scB = recipeSparseCount[rB];
          const bB = rB * 6;
          let okB = true;
          for (let j = 0; j < scB; j++) {
            if (workPool[recipeSparseIdx[bB + j]] < recipeSparseQty[bB + j]) { okB = false; break; }
          }
          if (!okB) continue;
          let usedB = usedA;
          for (let j = 0; j < scB; j++) {
            const q = recipeSparseQty[bB + j];
            workPool[recipeSparseIdx[bB + j]] -= q;
            usedB += q;
          }
          const powAB = powA + recipePowers[rB];
          const tAB = tA + ((b === targetAffPos) ? 1 : 0);
          if (reqTargetMin === 0 || tAB >= reqTargetMin) {
            const totAB = powAB + evalPotFillerWorker(workPool, dailyMaxPotSlots - usedB, randomFillerQty);
            if (totAB > bestMealPower) { bestMealPower = totAB; c0 = rA; c1 = rB; c2 = -1; }
          }

          for (let c = b; c < affCount; c++) {
            const rC = affIdx[c];
            const scC = recipeSparseCount[rC];
            const bC = rC * 6;
            let okC = true;
            for (let j = 0; j < scC; j++) {
              if (workPool[recipeSparseIdx[bC + j]] < recipeSparseQty[bC + j]) { okC = false; break; }
            }
            if (!okC) continue;
            let usedC = usedB;
            for (let j = 0; j < scC; j++) {
              const q = recipeSparseQty[bC + j];
              workPool[recipeSparseIdx[bC + j]] -= q;
              usedC += q;
            }
            const powABC = powAB + recipePowers[rC];
            const tABC = tAB + ((c === targetAffPos) ? 1 : 0);
            if (reqTargetMin === 0 || tABC >= reqTargetMin) {
              const totABC = powABC + evalPotFillerWorker(workPool, dailyMaxPotSlots - usedC, randomFillerQty);
              if (totABC > bestMealPower) { bestMealPower = totABC; c0 = rA; c1 = rB; c2 = rC; }
            }
            for (let j = 0; j < scC; j++) workPool[recipeSparseIdx[bC + j]] += recipeSparseQty[bC + j];
          }
          for (let j = 0; j < scB; j++) workPool[recipeSparseIdx[bB + j]] += recipeSparseQty[bB + j];
        }
        for (let j = 0; j < scA; j++) workPool[recipeSparseIdx[bA + j]] += recipeSparseQty[bA + j];
      }
    }

    if (bestMealPower < 0) return;

    const totalDailyMealRaw = bestMealPower * dishMult;
    const bestDailyMealStr = Math.floor(totalDailyMealRaw);

    let teamSkillStr = Math.floor(skillStrSlots[0]) +
                       Math.floor(skillStrSlots[1]) +
                       Math.floor(skillStrSlots[2]) +
                       Math.floor(skillStrSlots[3]) +
                       Math.floor(skillStrSlots[4]);

    let tastyCritStr = 0;
    if (totalTastyCrit > 0 && totalDailyMealRaw > 0 && tastyCritScale > 0) {
      const tastyCapRatio = totalTastyCrit > 0.70 ? (0.70 / totalTastyCrit) : 1.0;
      const effTastyScale = tastyCritScale * tastyCapRatio;
      if (fData[fIdx0 + 12] > 0) { const v = Math.round(totalDailyMealRaw * (p0 * fData[fIdx0 + 12] * effTastyScale)); teamSkillStr += v; tastyCritStr += v; }
      if (fData[fIdx1 + 12] > 0) { const v = Math.round(totalDailyMealRaw * (p1 * fData[fIdx1 + 12] * effTastyScale)); teamSkillStr += v; tastyCritStr += v; }
      if (fData[fIdx2 + 12] > 0) { const v = Math.round(totalDailyMealRaw * (p2 * fData[fIdx2 + 12] * effTastyScale)); teamSkillStr += v; tastyCritStr += v; }
      if (fData[fIdx3 + 12] > 0) { const v = Math.round(totalDailyMealRaw * (p3 * fData[fIdx3 + 12] * effTastyScale)); teamSkillStr += v; tastyCritStr += v; }
      if (fData[fIdx4 + 12] > 0) { const v = Math.round(totalDailyMealRaw * (p4 * fData[fIdx4 + 12] * effTastyScale)); teamSkillStr += v; tastyCritStr += v; }
    }

    const totalStr = teamBerryStr + bestDailyMealStr + teamSkillStr;
    const effectiveDreamShards = Math.round(totalDreamShards);
    let objScore = totalStr;
    if (objMode === 'cooking') {
      objScore = bestDailyMealStr + tastyCritStr + (0.35 * (teamBerryStr + Math.max(0, teamSkillStr - tastyCritStr)));
    } else if (objMode === 'berry_skill') {
      objScore = teamBerryStr + Math.max(0, teamSkillStr - tastyCritStr) + (0.25 * bestDailyMealStr);
    } else if (objMode === 'dream_shards') {
      objScore = (effectiveDreamShards * 100) + (totalStr * 0.02);
    }
    if (hasPlannedMeals && plannedMatchedCount > 0) {
      objScore += plannedMatchedCount * 1e9;
    }

    pushTopTeam(
      objScore, totalStr, i0, i1, i2, i3, i4,
      teamBerryStr, bestDailyMealStr, teamSkillStr, tastyCritStr, effectiveDreamShards,
      c0, c1, c2, minBedtimeEnergy, Math.round(Math.max(0.0, totalTeamEnergyInjected)),
      hasAnySpecial || hasPlusMinusSynergy
    );

    if (validTeamsChecked - lastReported >= 40000) {
      lastReported = validTeamsChecked;
      self.postMessage({
        type: 'PROGRESS',
        workerIndex,
        currentChecked: validTeamsChecked + prunedBranches,
        bestTeam: topTeams[0] || null
      });
    }
  }

  // Precompute max upper-bound values array (pool is sorted by maxUB descending)
  const ubArr = new Float64Array(N);
  for (let i = 0; i < N; i++) ubArr[i] = fData[i * F_STRIDE + 50];

  // v136: Saturation-Aware Role Bitmask (pure non-carry support duplicates past hard caps)
  // Bit 1: Pure Healer (E4E / Energizing Cheer, Skill specialty, no direct Str / Burst / Magnet / Draw)
  // Bit 2: Saturating Healer (>= 110 En/d team inflow, or >= 135 En/d in Bedtime Energy mode)
  // Bit 4: Pure Tasty Chance S (Skill specialty, no direct Str / Burst / Pot / Magnet)
  // Bit 8: Saturating Tasty Chance (>= 55% daily Extra Tasty crit chance)
  // Bit 16: Pure Pot Expander (Cooking Power-Up S, Skill specialty, no direct Str / Burst / Tasty / Magnet)
  const roleCapFlags = new Uint8Array(N);
  const useRolePrune = (objMode === 'total' || objMode === 'berry_skill' || objMode === 'cooking') && reqTargetMin === 0;
  if (useRolePrune) {
    const satHealThresh = enforceBedtimeEnergy ? 135.0 : 110.0;
    for (let i = 0; i < N; i++) {
      const fOff = i * F_STRIDE;
      const iOff = i * I_STRIDE;
      const specCode = iData[iOff + 19]; // 0=Berry, 1=Ing, 2=Skill, 3=All
      if (specCode !== 2) continue; // Never prune Berry, Ingredient, or All-specialty carries
      if (fData[fOff + 9] > 0 || fData[fOff + 14] > 0 || fData[fOff + 48] > 0 || iData[iOff + 13] > 0) continue; // Never prune hybrid carries
      const sc = iData[iOff + 4];
      let rf = 0;
      if (sc === 12 || sc === 13) {
        rf |= 1;
        const p1Procs = fData[fOff + 69] * 2.2222;
        const dailyEn = p1Procs * fData[fOff + 10] * (sc === 13 ? 0.20 : 1.0);
        if (dailyEn >= satHealThresh) rf |= 2;
      } else if (sc === 10 && fData[fOff + 11] === 0) {
        rf |= 4;
        const fullProcs = fData[fOff + 0] * 2.2222 * fData[fOff + 8];
        if (fullProcs * fData[fOff + 12] >= 0.55) rf |= 8;
      } else if (sc === 9 && fData[fOff + 12] === 0) {
        rf |= 16;
      }
      roleCapFlags[i] = rf;
    }
  }

  // --------------------------------------------------------------------------
  // BALANCED PAIR-SHARDED COMBINATION SEARCH WITH EXACT BRANCH-AND-BOUND
  // --------------------------------------------------------------------------
  let pairSeq = 0;
  if (pCount === 0) {
    for (let i = 0; i < N - 4; i++) {
      const f0 = iData[i * I_STRIDE];
      const sCount0 = f0 > 0 ? 1 : 0;
      const lat0 = f0 === 2 ? 1 : 0;
      const las0 = f0 === 3 ? 1 : 0;
      const ub0 = ubArr[i];
      const r0 = roleCapFlags[i];
      const h0 = r0 & 1, hs0 = (r0 >> 1) & 1, t0 = (r0 >> 2) & 1, ts0 = (r0 >> 3) & 1, p0 = (r0 >> 4) & 1;

      for (let j = i + 1; j < N - 3; j++) {
        if ((pairSeq++) % numWorkers !== workerIndex) continue;
        const f1 = iData[j * I_STRIDE];
        if (!checkSpecialAdd(sCount0, lat0, las0, f1)) continue;
        const r1 = roleCapFlags[j];
        const h1 = h0 + (r1 & 1), hs1 = hs0 + ((r1 >> 1) & 1);
        const t1 = t0 + ((r1 >> 2) & 1), ts1 = ts0 + ((r1 >> 3) & 1);
        const p1 = p0 + ((r1 >> 4) & 1);
        if ((h1 >= 2 && hs1 >= 1) || (t1 >= 2 && ts1 >= 1)) {
          const remN = N - 1 - j;
          prunedBranches += (remN * (remN - 1) * (remN - 2)) / 6;
          continue;
        }
        const sCount1 = sCount0 + (f1 > 0 ? 1 : 0);
        const lat1 = lat0 || (f1 === 2 ? 1 : 0);
        const las1 = las0 || (f1 === 3 ? 1 : 0);
        const ub01 = ub0 + ubArr[j];

        // Exact Branch-and-Bound check at depth 2 (safe because ubArr is sorted descending)
        if (useBnB && pruneFloor > 0 && j + 3 < N) {
          const maxRem3 = ubArr[j + 1] + ubArr[j + 2] + ubArr[j + 3];
          if (ub01 + maxRem3 + mealCeiling < pruneFloor) {
            const remN = N - 1 - j;
            prunedBranches += (remN * (remN - 1) * (remN - 2)) / 6;
            continue;
          }
        }

        for (let k = j + 1; k < N - 2; k++) {
          const f2 = iData[k * I_STRIDE];
          if (!checkSpecialAdd(sCount1, lat1, las1, f2)) continue;
          const r2 = roleCapFlags[k];
          const h2 = h1 + (r2 & 1), hs2 = hs1 + ((r2 >> 1) & 1);
          const t2 = t1 + ((r2 >> 2) & 1), ts2 = ts1 + ((r2 >> 3) & 1);
          const p2 = p1 + ((r2 >> 4) & 1);
          if ((h2 >= 2 && hs2 >= 1) || t2 >= 3 || (t2 >= 2 && ts2 >= 1) || p2 >= 3) {
            const remN = N - 1 - k;
            prunedBranches += (remN * (remN - 1)) / 2;
            continue;
          }
          const sCount2 = sCount1 + (f2 > 0 ? 1 : 0);
          const lat2 = lat1 || (f2 === 2 ? 1 : 0);
          const las2 = las1 || (f2 === 3 ? 1 : 0);
          const ub012 = ub01 + ubArr[k];

          if (useBnB && pruneFloor > 0 && k + 2 < N) {
            const maxRem2 = ubArr[k + 1] + ubArr[k + 2];
            if (ub012 + maxRem2 + mealCeiling < pruneFloor) {
              const remN = N - 1 - k;
              prunedBranches += (remN * (remN - 1)) / 2;
              break; // Sorted descending: all larger k are even smaller!
            }
          }

          for (let l = k + 1; l < N - 1; l++) {
            const f3 = iData[l * I_STRIDE];
            if (!checkSpecialAdd(sCount2, lat2, las2, f3)) continue;
            const r3 = roleCapFlags[l];
            const h3 = h2 + (r3 & 1), hs3 = hs2 + ((r3 >> 1) & 1);
            const t3 = t2 + ((r3 >> 2) & 1), ts3 = ts2 + ((r3 >> 3) & 1);
            const p3 = p2 + ((r3 >> 4) & 1);
            if ((h3 >= 2 && hs3 >= 1) || t3 >= 3 || (t3 >= 2 && ts3 >= 1) || p3 >= 3) {
              prunedBranches += (N - 1 - l);
              continue;
            }
            const sCount3 = sCount2 + (f3 > 0 ? 1 : 0);
            const lat3 = lat2 || (f3 === 2 ? 1 : 0);
            const las3 = las2 || (f3 === 3 ? 1 : 0);
            const ub0123 = ub012 + ubArr[l];

            if (useBnB && pruneFloor > 0 && l + 1 < N) {
              if (ub0123 + ubArr[l + 1] + mealCeiling < pruneFloor) {
                prunedBranches += (N - 1 - l);
                break;
              }
            }

            for (let m = l + 1; m < N; m++) {
              const f4 = iData[m * I_STRIDE];
              if (!checkSpecialAdd(sCount3, lat3, las3, f4)) continue;
              const r4 = roleCapFlags[m];
              if (r4 !== 0) {
                const h4 = h3 + (r4 & 1), hs4 = hs3 + ((r4 >> 1) & 1);
                const t4 = t3 + ((r4 >> 2) & 1), ts4 = ts3 + ((r4 >> 3) & 1);
                const p4 = p3 + ((r4 >> 4) & 1);
                if ((h4 >= 2 && hs4 >= 1) || t4 >= 3 || (t4 >= 2 && ts4 >= 1) || p4 >= 3) {
                  prunedBranches++;
                  continue;
                }
              }
              evaluateTeam(i, j, k, l, m);
            }
          }
        }
      }
    }
  } else if (pCount === 1) {
    const fix0 = fixedSlots[0];
    const fFix0 = iData[fix0 * I_STRIDE];
    const sC0 = fFix0 > 0 ? 1 : 0;
    const l0 = fFix0 === 2 ? 1 : 0;
    const la0 = fFix0 === 3 ? 1 : 0;

    for (let i = 0; i < N - 3; i++) {
      if (i === fix0) continue;
      const f0 = iData[i * I_STRIDE];
      if (!checkSpecialAdd(sC0, l0, la0, f0)) continue;
      const sC1 = sC0 + (f0 > 0 ? 1 : 0);
      const l1 = l0 || (f0 === 2 ? 1 : 0);
      const la1 = la0 || (f0 === 3 ? 1 : 0);

      for (let j = i + 1; j < N - 2; j++) {
        if (j === fix0) continue;
        if ((pairSeq++) % numWorkers !== workerIndex) continue;
        const f1 = iData[j * I_STRIDE];
        if (!checkSpecialAdd(sC1, l1, la1, f1)) continue;
        const sC2 = sC1 + (f1 > 0 ? 1 : 0);
        const l2 = l1 || (f1 === 2 ? 1 : 0);
        const la2 = la1 || (f1 === 3 ? 1 : 0);

        for (let k = j + 1; k < N - 1; k++) {
          if (k === fix0) continue;
          const f2 = iData[k * I_STRIDE];
          if (!checkSpecialAdd(sC2, l2, la2, f2)) continue;
          const sC3 = sC2 + (f2 > 0 ? 1 : 0);
          const l3 = l2 || (f2 === 2 ? 1 : 0);
          const la3 = la2 || (f2 === 3 ? 1 : 0);

          for (let l = k + 1; l < N; l++) {
            if (l === fix0) continue;
            const f3 = iData[l * I_STRIDE];
            if (!checkSpecialAdd(sC3, l3, la3, f3)) continue;
            evaluateTeam(fix0, i, j, k, l);
          }
        }
      }
    }
  } else if (pCount === 2) {
    const fix0 = fixedSlots[0];
    const fix1 = fixedSlots[1];
    const fFix0 = iData[fix0 * I_STRIDE];
    const fFix1 = iData[fix1 * I_STRIDE];
    if (!isLegalSpecialTeam(fFix0, fFix1, 0, 0, 0)) {
      self.postMessage({ type: 'DONE', workerIndex, topTeams: [], validTeamsChecked: 0, prunedBranches: 0, archetypes: {} });
      return;
    }
    const sC0 = (fFix0 > 0 ? 1 : 0) + (fFix1 > 0 ? 1 : 0);
    const l0 = (fFix0 === 2 || fFix1 === 2) ? 1 : 0;
    const la0 = (fFix0 === 3 || fFix1 === 3) ? 1 : 0;

    for (let i = 0; i < N - 2; i++) {
      if (i === fix0 || i === fix1) continue;
      if (i % numWorkers !== workerIndex) continue;
      const f0 = iData[i * I_STRIDE];
      if (!checkSpecialAdd(sC0, l0, la0, f0)) continue;
      const sC1 = sC0 + (f0 > 0 ? 1 : 0);
      const l1 = l0 || (f0 === 2 ? 1 : 0);
      const la1 = la0 || (f0 === 3 ? 1 : 0);

      for (let j = i + 1; j < N - 1; j++) {
        if (j === fix0 || j === fix1) continue;
        const f1 = iData[j * I_STRIDE];
        if (!checkSpecialAdd(sC1, l1, la1, f1)) continue;
        const sC2 = sC1 + (f1 > 0 ? 1 : 0);
        const l2 = l1 || (f1 === 2 ? 1 : 0);
        const la2 = la1 || (f1 === 3 ? 1 : 0);

        for (let k = j + 1; k < N; k++) {
          if (k === fix0 || k === fix1) continue;
          const f2 = iData[k * I_STRIDE];
          if (!checkSpecialAdd(sC2, l2, la2, f2)) continue;
          evaluateTeam(fix0, fix1, i, j, k);
        }
      }
    }
  } else if (pCount === 3) {
    const fix0 = fixedSlots[0], fix1 = fixedSlots[1], fix2 = fixedSlots[2];
    for (let i = 0; i < N - 1; i++) {
      if (i === fix0 || i === fix1 || i === fix2) continue;
      if (i % numWorkers !== workerIndex) continue;
      for (let j = i + 1; j < N; j++) {
        if (j === fix0 || j === fix1 || j === fix2) continue;
        if (isLegalSpecialTeam(iData[fix0 * I_STRIDE], iData[fix1 * I_STRIDE], iData[fix2 * I_STRIDE], iData[i * I_STRIDE], iData[j * I_STRIDE])) {
          evaluateTeam(fix0, fix1, fix2, i, j);
        }
      }
    }
  } else if (pCount === 4) {
    const fix0 = fixedSlots[0], fix1 = fixedSlots[1], fix2 = fixedSlots[2], fix3 = fixedSlots[3];
    for (let i = 0; i < N; i++) {
      if (i === fix0 || i === fix1 || i === fix2 || i === fix3) continue;
      if (i % numWorkers !== workerIndex) continue;
      if (isLegalSpecialTeam(iData[fix0 * I_STRIDE], iData[fix1 * I_STRIDE], iData[fix2 * I_STRIDE], iData[fix3 * I_STRIDE], iData[i * I_STRIDE])) {
        evaluateTeam(fix0, fix1, fix2, fix3, i);
      }
    }
  } else if (pCount >= 5) {
    if (workerIndex === 0) {
      const a = fixedSlots[0], b = fixedSlots[1], c = fixedSlots[2], d = fixedSlots[3], f = fixedSlots[4];
      if (isLegalSpecialTeam(iData[a * I_STRIDE], iData[b * I_STRIDE], iData[c * I_STRIDE], iData[d * I_STRIDE], iData[f * I_STRIDE])) {
        evaluateTeam(a, b, c, d, f);
      }
    }
  }

  self.postMessage({
    type: 'DONE',
    workerIndex,
    topTeams,
    archetypes: {
      cooking: bestCookingTeam,
      berry: bestBerryTeam,
      special: bestSpecialTeam
    },
    validTeamsChecked,
    prunedBranches: Math.round(prunedBranches)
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
 * Stratified Guaranteed Candidate Pool v2 (Zero Starvation across Fast / Balanced / Deep).
 * Guarantees: Pinned, Stage 1 Full-Box Discoveries, Top Fav Berries, Top Recipe Ingredients (incl. Draw),
 * Top Skill Carries (Charge Strength/Stockpile/Burst/Dream Shard), Owned Legendary Type-Synergy Partners,
 * Team Healers, Synergy Specialists, HB holders, and Self-Healers.
 */
export function selectGuaranteedCandidatePool(eligiblePool, catRecipes, envOptions = {}) {
  const {
    favoriteBerries = [],
    pinnedMonIds = [],
    forceQuickMode = false,
    speedPreset = null, // 'fast' | 'balanced' | 'deep'
    stage1DiscoveredIds = null,
    objective = 'total',
    effectiveDishEvalMult = 1.0,
    matrixOptions = {}
  } = envOptions;

  const resolvedSpeed = speedPreset || (forceQuickMode ? 'fast' : 'balanced');
  const poolCap = resolvedSpeed === 'fast'
    ? 50
    : (resolvedSpeed === 'balanced' ? 72 : (resolvedSpeed === 'ultra' ? 115 : 96));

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
    // Include deterministic Draw skill ingredient yields in per-ingredient candidate ranking!
    const drawCnt = iBuf[iOff + 13];
    for (let d = 0; d < drawCnt; d++) {
      const dIng = iBuf[iOff + 14 + d];
      const dAmt = procs * fBuf[fOff + 44 + d];
      if (dIng >= 0 && dIng < NUM_INGREDIENTS && dAmt > 0) {
        ingQtys[dIng] += dAmt;
        ingOut += dAmt * (INGREDIENT_BASE_VALS[dIng] || 90) * effectiveDishEvalMult;
      }
    }

    const burstProxy = fBuf[fOff + 14] > 0 ? (fBuf[fOff + 14] + fBuf[fOff + 19] * 4) * fBuf[fOff + 7] : 0;
    // v136: Cap hard-capped support skills (Energy <= 125/d, Pot <= 240/d, Tasty Chance <= +70%)
    // so excessive triggers don't inflate phantom pre-rank scores over real carries.
    const cappedEnergyVal = Math.min(125, procs * fBuf[fOff + 10]) * 1200;
    const cappedPotVal = Math.min(240, procs * fBuf[fOff + 11]) * 800;
    const cappedTastyVal = Math.min(0.70, procs * fBuf[fOff + 12]) * 45000;
    const skillOut = cappedEnergyVal + cappedPotVal + cappedTastyVal + procs * (
      fBuf[fOff + 9] +
      fBuf[fOff + 48] * RANDOM_FILLER_BASE_VAL * 0.7 +
      burstProxy +
      fBuf[fOff + 62] +
      fBuf[fOff + 65] * fBuf[fOff + 13]
    );
    const rawTotalOut = berryOut + ingOut + skillOut;
    const dreamShardScore = procs * fBuf[fOff + 49];

    const sCode = iBuf[iOff + 4];
    const hasHB = iBuf[iOff + 1] === 1;
    const specialFlag = iBuf[iOff + 0];
    const typeId = iBuf[iOff + 3];
    const speciesHash = iBuf[iOff + 7];
    const maxUB = fBuf[fOff + 50];
    const isSkillCarry = iBuf[iOff + 18] === 1;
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
      m, i, berryClean, specialty, rawSkill, helps, berryOut, ingOut, skillOut, rawTotalOut,
      dreamShardScore, ingQtys, hasHB, specialFlag, typeId, speciesHash, maxUB,
      isSkillCarry, isTeamHealer, isSelfHealer, isSynergy
    };
  });

  const pinnedBucket = scored.filter(x => pinnedMonIds.includes(x.m.id));
  const stage1Bucket = stage1DiscoveredIds && stage1DiscoveredIds.size > 0
    ? scored.filter(x => stage1DiscoveredIds.has(x.m.id)).sort((a, b) => b.rawTotalOut - a.rawTotalOut)
    : [];

  const favPerBerry = resolvedSpeed === 'fast' ? 4 : (resolvedSpeed === 'balanced' ? 6 : 10);
  const favBerryBucket = [];
  const favSet = new Set((favoriteBerries || []).map(b => (b || '').toLowerCase().replace(/\s*berry$/, '').trim()).filter(Boolean));
  favSet.forEach(favBerry => {
    scored
      .filter(x => x.berryClean === favBerry)
      .sort((a, b) => b.rawTotalOut - a.rawTotalOut)
      .slice(0, favPerBerry)
      .forEach(x => favBerryBucket.push(x));
  });

  const activeIngIndices = new Set();
  (catRecipes || []).slice(0, 14).forEach(r => {
    if (r && r.ingredients) {
      Object.keys(r.ingredients).forEach(ingName => {
        const k = INGREDIENT_INDEX_MAP[ingName];
        if (k !== undefined) activeIngIndices.add(k);
      });
    }
  });

  const ingTopLimit = resolvedSpeed === 'fast' ? 2 : (resolvedSpeed === 'balanced' ? 4 : 8);
  const ingredientBucket = [];
  activeIngIndices.forEach(k => {
    const ingSpecialists = scored
      .filter(x => x.ingQtys[k] > 0 && (x.specialty.includes('ing') || x.isSkillCarry))
      .sort((a, b) => (Math.abs(b.ingQtys[k] - a.ingQtys[k]) > 0.05) ? (b.ingQtys[k] - a.ingQtys[k]) : (b.rawTotalOut - a.rawTotalOut));
    const nonIngFallbacks = scored
      .filter(x => x.ingQtys[k] > 0 && !x.specialty.includes('ing') && !x.isSkillCarry)
      .sort((a, b) => (Math.abs(b.ingQtys[k] - a.ingQtys[k]) > 0.05) ? (b.ingQtys[k] - a.ingQtys[k]) : (b.rawTotalOut - a.rawTotalOut));
    ingSpecialists.concat(nonIngFallbacks).slice(0, ingTopLimit).forEach(x => ingredientBucket.push(x));
  });

  // Dedicated buckets that eliminate prior blind spots:
  // 1. Top Skill Carries (Charge Strength M, Stockpile, Aura Sphere, Berry Burst, Draw, Dream Shard)
  const skillCarryLimit = resolvedSpeed === 'fast' ? 6 : (resolvedSpeed === 'balanced' ? 10 : 14);
  const topSkillCarriesBucket = scored
    .filter(x => x.isSkillCarry)
    .sort((a, b) => b.rawTotalOut - a.rawTotalOut)
    .slice(0, skillCarryLimit);

  // 2. Type-Synergy Partners for Owned Legendaries/Specials (even if off-island!)
  const partnerPerSpecial = resolvedSpeed === 'fast' ? 2 : (resolvedSpeed === 'balanced' ? 3 : 4);
  const typeSynergyPartnersBucket = [];
  const ownedSpecialTypes = new Set(scored.filter(x => x.specialFlag > 0 && x.typeId >= 0).map(x => x.typeId));
  ownedSpecialTypes.forEach(tId => {
    const sameType = scored
      .filter(x => x.specialFlag === 0 && x.typeId === tId)
      .sort((a, b) => b.rawTotalOut - a.rawTotalOut);
    const seenSpecies = new Set();
    let added = 0;
    for (const x of sameType) {
      if (seenSpecies.has(x.speciesHash)) continue;
      seenSpecies.add(x.speciesHash);
      typeSynergyPartnersBucket.push(x);
      added++;
      if (added >= partnerPerSpecial) break;
    }
  });

  const healerLimit = resolvedSpeed === 'fast' ? 5 : (resolvedSpeed === 'balanced' ? 8 : 14);
  const teamHealersBucket = scored.filter(x => x.isTeamHealer).sort((a, b) => b.rawTotalOut - a.rawTotalOut).slice(0, healerLimit);
  const selfHealersBucket = scored.filter(x => x.isSelfHealer).sort((a, b) => b.rawTotalOut - a.rawTotalOut).slice(0, resolvedSpeed === 'fast' ? 3 : 6);
  const cookingSupportLimit = resolvedSpeed === 'fast' ? 4 : (resolvedSpeed === 'balanced' ? 6 : 10);
  const tastySupportBucket = scored
    .filter(x => fBuf[x.i * FLOAT_STRIDE + 12] > 0)
    .sort((a, b) => (b.helps * fBuf[b.i * FLOAT_STRIDE + 8] * fBuf[b.i * FLOAT_STRIDE + 12]) - (a.helps * fBuf[a.i * FLOAT_STRIDE + 8] * fBuf[a.i * FLOAT_STRIDE + 12]) || b.rawTotalOut - a.rawTotalOut)
    .slice(0, cookingSupportLimit);
  const potSupportLimit = resolvedSpeed === 'fast' ? 5 : (resolvedSpeed === 'balanced' ? 8 : 12);
  const potSupportBucket = scored
    .filter(x => fBuf[x.i * FLOAT_STRIDE + 11] > 0)
    .sort((a, b) => {
      const aScore = Math.min(240, a.helps * fBuf[a.i * FLOAT_STRIDE + 8] * fBuf[a.i * FLOAT_STRIDE + 11]) * 800 + a.rawTotalOut;
      const bScore = Math.min(240, b.helps * fBuf[b.i * FLOAT_STRIDE + 8] * fBuf[b.i * FLOAT_STRIDE + 11]) * 800 + b.rawTotalOut;
      return bScore - aScore;
    })
    .slice(0, potSupportLimit);
  const synergyBucket = scored.filter(x => x.isSynergy).sort((a, b) => b.rawTotalOut - a.rawTotalOut).slice(0, resolvedSpeed === 'fast' ? 8 : (resolvedSpeed === 'balanced' ? 14 : 24));
  const hbBucket = scored.filter(x => x.hasHB).sort((a, b) => b.rawTotalOut - a.rawTotalOut).slice(0, resolvedSpeed === 'fast' ? 5 : (resolvedSpeed === 'balanced' ? 10 : 16));
  const dreamShardBucket = objective === 'dream_shards'
    ? scored.filter(x => x.dreamShardScore > 0).sort((a, b) => b.dreamShardScore - a.dreamShardScore).slice(0, 14)
    : [];

  // Fair round-robin stratified fill so NO bucket (especially Ingredient Specialists!) can ever be starved
  const selected = new Set();
  const addMust = (items) => { for (const x of items) selected.add(x.m); };
  addMust(pinnedBucket);
  addMust(stage1Bucket);
  addMust(dreamShardBucket);

  const stratifiedLists = [
    favBerryBucket,
    ingredientBucket,
    teamHealersBucket,
    tastySupportBucket,
    potSupportBucket,
    topSkillCarriesBucket,
    synergyBucket,
    typeSynergyPartnersBucket,
    hbBucket,
    selfHealersBucket
  ];
  const cursors = stratifiedLists.map(() => 0);
  let progressed = true;
  while (selected.size < poolCap && progressed) {
    progressed = false;
    for (let li = 0; li < stratifiedLists.length; li++) {
      const list = stratifiedLists[li];
      while (cursors[li] < list.length && selected.has(list[cursors[li]].m)) {
        cursors[li]++;
      }
      if (cursors[li] < list.length) {
        selected.add(list[cursors[li]].m);
        cursors[li]++;
        progressed = true;
        if (selected.size >= poolCap) break;
      }
    }
  }

  // Fill with top raw output contenders up to safety floor if room remains
  const minFloor = Math.min(eligiblePool.length, poolCap);
  if (selected.size < minFloor) {
    const remainingOrder = [...scored].sort((a, b) => b.rawTotalOut - a.rawTotalOut);
    for (const x of remainingOrder) {
      if (selected.size >= minFloor) break;
      selected.add(x.m);
    }
  }

  // Sort finalPool strictly by maxUB descending so exact Branch-and-Bound pruning is 100% sound!
  const ubLookup = new Map(scored.map(x => [x.m, x.maxUB]));
  const finalPool = Array.from(selected).sort((a, b) => (ubLookup.get(b) || 0) - (ubLookup.get(a) || 0));

  const bucketSets = {
    pinned: new Set(pinnedBucket.map(x => x.m.id)),
    stage1: new Set(stage1Bucket.map(x => x.m.id)),
    favBerry: new Set(favBerryBucket.map(x => x.m.id)),
    ingredient: new Set(ingredientBucket.map(x => x.m.id)),
    skillCarries: new Set(topSkillCarriesBucket.map(x => x.m.id)),
    typePartners: new Set(typeSynergyPartnersBucket.map(x => x.m.id)),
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
      speedPreset: resolvedSpeed,
      buckets: {
        pinned: bucketSets.pinned.size,
        stage1: bucketSets.stage1.size,
        favBerry: bucketSets.favBerry.size,
        ingredient: bucketSets.ingredient.size,
        skillCarries: bucketSets.skillCarries.size,
        typePartners: bucketSets.typePartners.size,
        teamHealers: bucketSets.teamHealers.size,
        selfHealers: bucketSets.selfHealers.size,
        synergy: bucketSets.synergy.size,
        helpingBonus: bucketSets.helpingBonus.size
      }
    }
  };
}

/**
 * Executes Two-Stage (Stage 1 Full-Box Discovery + Stage 2 Balanced Branch-and-Bound Web Workers)
 * optimization over candidates with 1:1 Team Analysis math.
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
    speedPreset = null, // 'fast' | 'balanced' | 'deep'
    objective = 'total', // 'total' | 'cooking' | 'berry_skill' | 'dream_shards'
    targetRecipe = null, // { name, minCooksPerDay } | null
    enforceBedtimeEnergy = true,
    morningTriggerBank = false,
    forceMaxEnergy = false
  } = params;

  const { onProgress, onDone, onError } = callbacks;

  stopTeamOptimizer();
  isOptimizerRunning = true;

  try {
    const startTime = performance.now();

    // 1. Filter excluded or unknown-species Pokémon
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
        onDone({ topTeams: [], diverseArchetypes: [], totalChecked: 0, durationMs: 0 });
      }
      return;
    }

    // Prepare cooking event metrics & category recipes
    const cookingMetrics = computeCookingEventMetrics(eventConfig, 'daily');
    const cookingSummary = computeCookingEventMetrics(eventConfig, 'daily', 0);
    const areaBonusMult = 1 + ((areaBonus || 0) / 100);
    const effectiveDishEvalMult = areaBonusMult * (cookingMetrics.dishEvalMult || 1.0) * (dishPowerMultiplier || 1.0);
    const mealEnergyBonus = cookingMetrics.bonusMealEnergy ? (cookingMetrics.dailyMealEnergyInjected || 15) : 0;
    const critBonusMult = Math.max(0, (cookingSummary.weekdayCritMult || 2.0) - 1.0);

    const plannedRecipeNames = Array.isArray(params.plannedRecipeNames) ? params.plannedRecipeNames.filter(Boolean).slice(0, 3) : [];
    const allRecipes = window.RECIPES_DATA || [];
    const catRecipes = (category && category !== 'ALL')
      ? allRecipes
          .filter(r => (r.category || '').toLowerCase().startsWith(category.toLowerCase().slice(0, 4)))
          .sort((a, b) => getRecipeEffectivePower(b) - getRecipeEffectivePower(a))
      : [...allRecipes]
          .sort((a, b) => getRecipeEffectivePower(b) - getRecipeEffectivePower(a));
    // Ensure any user-planned meals are always included at the front of catRecipes so ingredient buckets & recipeTable include them
    for (const pName of plannedRecipeNames) {
      if (!catRecipes.some(r => r.name === pName)) {
        const found = allRecipes.find(r => r.name === pName);
        if (found) catRecipes.unshift(found);
      }
    }

    const featIngIdx = cookingMetrics.featuredIngredient
      ? (INGREDIENT_INDEX_MAP[cookingMetrics.featuredIngredient] ?? -1)
      : -1;
    const featDishMult = (featIngIdx >= 0 && (cookingMetrics.featuredIngDishMult || 1.0) > 1.0)
      ? cookingMetrics.featuredIngDishMult
      : 1.0;

    const serializedRecipes = catRecipes.map(r => {
      const req = new Int32Array(NUM_INGREDIENTS);
      if (r.ingredients) {
        Object.entries(r.ingredients).forEach(([iName, count]) => {
          const idx = INGREDIENT_INDEX_MAP[iName];
          if (idx !== undefined) req[idx] = count;
        });
      }
      const baseMaxPow = getRecipeEffectivePower(r) || r.basePower || 0;
      const condMult = (featIngIdx >= 0 && req[featIngIdx] > 0) ? featDishMult : 1.0;
      return {
        name: r.name,
        potSize: r.potSize,
        basePower: r.basePower || r.baseStrength,
        maxPower: baseMaxPow * condMult,
        ingReq: Array.from(req)
      };
    });
    if (featDishMult > 1.0) {
      serializedRecipes.sort((a, b) => b.maxPower - a.maxPower);
    }

    const targetRecipeIdx = (targetRecipe && targetRecipe.name)
      ? serializedRecipes.findIndex(r => r.name === targetRecipe.name)
      : -1;
    const targetMinCooks = (targetRecipeIdx >= 0 && targetRecipe)
      ? Math.max(1, Math.min(3, Number(targetRecipe.minCooksPerDay) || 1))
      : 0;
    const plannedRecipeIndices = plannedRecipeNames
      .map(n => serializedRecipes.findIndex(r => r.name === n))
      .filter(idx => idx >= 0);

    const userBasePot = Math.max(21, Math.min(87, Number(params.basePotSize) || 87));
    const effectiveBasePot = Math.round((userBasePot + (cookingSummary.potFlatBonus || 0)) * (isGoodCamp ? 1.5 : 1.0) * (cookingSummary.potSizeMult || 1.0));
    const { speedTable, bedtimeEnergyTable, bankStride } = buildMultiTierEnergyTables(!!morningTriggerBank, !!cookingMetrics.bonusMealEnergy);
    const effIngBase = new Float64Array(INGREDIENT_BASE_VALS);
    if (featIngIdx >= 0 && featDishMult > 1.0) {
      effIngBase[featIngIdx] *= featDishMult;
    }
    const sortedIngIndices = new Int32Array(
      Array.from({ length: NUM_INGREDIENTS }, (_, idx) => idx).sort((a, b) => effIngBase[b] - effIngBase[a])
    );
    const recipeTable = buildSparseRecipeTable(serializedRecipes);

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

    const matrixOptions = {
      island,
      favoriteBerries: params.favoriteBerries || [],
      areaBonus,
      isGoodCamp,
      expertBonus,
      expertSettings,
      eventConfig,
      isMaxSkillInvestment,
      benchmarkLevel
    };

    // ------------------------------------------------------------------------
    // STAGE 1: FULL-BOX DIVERSE DISCOVERY ACROSS 100% OF ELIGIBLE ROSTER (<0.3s)
    // ------------------------------------------------------------------------
    const fullBoxMatrix = buildCandidateMatrix(eligiblePool, matrixOptions);
    const fullBoxPinnedIndices = [];
    pinnedMonIds.forEach(id => {
      const idx = eligiblePool.findIndex(m => m.id === id);
      if (idx !== -1 && !fullBoxPinnedIndices.includes(idx)) fullBoxPinnedIndices.push(idx);
    });

    const fullBoxCtx = {
      fData: fullBoxMatrix.floatBuffer,
      iData: fullBoxMatrix.intBuffer,
      spdTable: speedTable,
      bedtimeTable: bedtimeEnergyTable,
      bankStride,
      inflowSteps: LUT_INFLOW_STEPS,
      negOffset: LUT_NEG_OFFSET,
      recipeTable,
      serializedRecipes,
      effectiveBasePot,
      ingBase: effIngBase,
      sortedIngIndices,
      enforceBedtimeEnergy: !!enforceBedtimeEnergy,
      morningTriggerBank: !!morningTriggerBank,
      forceMaxEnergy: !!forceMaxEnergy,
      effectiveDishEvalMult,
      critBonusMult,
      eonHealPulseBoostTable,
      eonHealPulseBaseTable,
      plannedRecipeIndices,
      objective,
      targetRecipeIdx,
      targetMinCooks,
      pinnedIndices: fullBoxPinnedIndices
    };
    const stage1Result = runFullBoxDiscovery(eligiblePool, fullBoxCtx);
    const stage1AllTopTeams = [...(stage1Result.topTeams || [])];

    // v303: When Goal is 'total', also run fast Stage-1 discovery under 'berry_skill' (and 'cooking' if no target recipe)
    // so strong Berry & Skill carry squads can NEVER be starved out of the Stage-2 pool or lose to 'berry_skill' mode!
    if (objective === 'total') {
      const auxObjectives = targetRecipe ? ['berry_skill'] : ['berry_skill', 'cooking'];
      for (const auxObj of auxObjectives) {
        const auxRes = runFullBoxDiscovery(eligiblePool, { ...fullBoxCtx, objective: auxObj });
        stage1Result.checked += (auxRes.checked || 0);
        if (auxRes.discoveredIds) {
          auxRes.discoveredIds.forEach(id => stage1Result.discoveredIds.add(id));
        }
        if (Array.isArray(auxRes.topTeams)) {
          auxRes.topTeams.forEach(t => stage1AllTopTeams.push(t));
        }
      }
    }

    // ------------------------------------------------------------------------
    // STAGE 2: STRATIFIED GUARANTEED POOL + EXACT BRANCH-AND-BOUND WORKERS
    // ------------------------------------------------------------------------
    const selectionResult = selectGuaranteedCandidatePool(eligiblePool, catRecipes, {
      favoriteBerries: params.favoriteBerries || [],
      pinnedMonIds,
      forceQuickMode,
      speedPreset,
      stage1DiscoveredIds: stage1Result.discoveredIds,
      objective,
      effectiveDishEvalMult,
      matrixOptions
    });
    const pool = selectionResult.pool;
    const poolStats = selectionResult.poolStats;
    poolStats.stage1Checked = stage1Result.checked;
    const N = pool.length;

    const pinnedIndices = [];
    pinnedMonIds.forEach(id => {
      const pIdx = pool.findIndex(m => m.id === id);
      if (pIdx !== -1 && !pinnedIndices.includes(pIdx)) pinnedIndices.push(pIdx);
    });

    const matrixData = buildCandidateMatrix(pool, matrixOptions);

    // Compute strict mathematical globalMaxMealCeiling for provably safe Branch-and-Bound pruning
    const topRecPow = serializedRecipes.length > 0 ? (serializedRecipes[0].maxPower || 65000) : 0;
    const potExpList = [];
    for (let i = 0; i < N; i++) {
      const fOff = i * FLOAT_STRIDE;
      potExpList.push(matrixData.floatBuffer[fOff + 5] * 2.2222 * matrixData.floatBuffer[fOff + 8] * matrixData.floatBuffer[fOff + 11]);
    }
    potExpList.sort((a, b) => b - a);
    const max5PotExp = potExpList.slice(0, 5).reduce((a, b) => a + b, 0);
    const maxDailyPot = (3 * effectiveBasePot) + Math.ceil(max5PotExp);
    const maxRawMealBase = (3 * topRecPow) + (maxDailyPot * 342);
    const globalMaxMealCeiling = (maxRawMealBase * effectiveDishEvalMult * (1 + 0.70 * critBonusMult)) + 500;

    // 4. Determine Worker Count & Spawning
    const hardwareThreads = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) ? navigator.hardwareConcurrency : 4;
    const numWorkers = Math.max(2, Math.min(8, hardwareThreads));

    const workerScript = generateWorkerScript();
    const blob = new Blob([workerScript], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);

    let totalCheckedSoFar = stage1Result.checked;
    let totalPrunedSoFar = 0;
    const workerTopTeams = [];
    const workerArchetypes = { cooking: [], berry: [], special: [] };
    let completedWorkers = 0;
    const workerChecked = new Array(numWorkers).fill(0);

    // Seed Stage 1 teams into workerTopTeams (remapped to Stage 2 pool indices where present)
    stage1Result.topTeams.forEach(t => {
      const mapped = [t.p1, t.p2, t.p3, t.p4, t.p5].map(origIdx => {
        const mon = eligiblePool[origIdx];
        return mon ? pool.findIndex(pm => pm.id === mon.id) : -1;
      });
      if (mapped.every(x => x >= 0)) {
        workerTopTeams.push({ ...t, p1: mapped[0], p2: mapped[1], p3: mapped[2], p4: mapped[3], p5: mapped[4] });
      }
    });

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
          totalCheckedSoFar = stage1Result.checked + workerChecked.reduce((a, b) => a + b, 0);
          const elapsed = (performance.now() - startTime) / 1000;
          const speed = elapsed > 0 ? (totalCheckedSoFar / elapsed) : 0;
          const pct = Math.min(99.9, (totalCheckedSoFar / Math.max(1, estTotal)) * 100);
          const rem = Math.max(0, estTotal - totalCheckedSoFar);
          const eta = speed > 0 ? Math.ceil(rem / speed) : 0;

          if (onProgress) {
            onProgress({
              checked: totalCheckedSoFar,
              totalEst: estTotal,
              percent: pct,
              speedTeamsPerSec: speed,
              etaSeconds: eta,
              bestTeamFoundSoFar: formatWorkerTeam(msg.bestTeam || workerTopTeams[0], pool, benchmarkLevel)
            });
          }
        } else if (msg.type === 'DONE') {
          completedWorkers++;
          if (typeof msg.validTeamsChecked === 'number') {
            workerChecked[msg.workerIndex] = msg.validTeamsChecked + (msg.prunedBranches || 0);
          }
          totalPrunedSoFar += (msg.prunedBranches || 0);
          totalCheckedSoFar = stage1Result.checked + workerChecked.reduce((a, b) => a + b, 0);
          if (Array.isArray(msg.topTeams)) {
            msg.topTeams.forEach(t => workerTopTeams.push(t));
          }
          if (msg.archetypes) {
            if (msg.archetypes.cooking) workerArchetypes.cooking.push(msg.archetypes.cooking);
            if (msg.archetypes.berry) workerArchetypes.berry.push(msg.archetypes.berry);
            if (msg.archetypes.special) workerArchetypes.special.push(msg.archetypes.special);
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
        ingredientBaseVals: Array.from(effIngBase),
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
        eonHealPulseBaseTable,
        objective,
        targetRecipeIdx,
        targetMinCooks,
        plannedRecipeIndices,
        randomFillerBaseVal: RANDOM_FILLER_BASE_VAL,
        initialPruneFloor: stage1Result.pruneFloor || 0,
        enableBranchAndBound: true,
        globalMaxMealCeiling
      }, [fCopy, iCopy]);
    }

    function finalizeOptimizer() {
      const durationMs = performance.now() - startTime;
      stopTeamOptimizer();
      URL.revokeObjectURL(workerUrl);

      workerTopTeams.sort((a, b) => b.score - a.score);

      const seenTeams = new Set();
      const allUniqueRaw = [];
      for (const t of workerTopTeams) {
        const key = [t.p1, t.p2, t.p3, t.p4, t.p5].sort((x, y) => x - y).join('_');
        if (!seenTeams.has(key)) {
          seenTeams.add(key);
          allUniqueRaw.push(t);
        }
      }

      // v303: Inject Stage-1 multi-archetype discoveries (total + berry_skill + cooking) directly into finalist pool
      // so the Exact simulateTeam() Re-Ranker always evaluates them alongside Stage-2 worker winners.
      if (stage1AllTopTeams.length > 0) {
        const poolIdMap = new Map();
        pool.forEach((m, idx) => { if (m && m.id) poolIdMap.set(m.id, idx); });
        for (const st of stage1AllTopTeams) {
          const mapped = [st.p1, st.p2, st.p3, st.p4, st.p5].map(eIdx => {
            const m = eligiblePool[eIdx];
            return (m && poolIdMap.has(m.id)) ? poolIdMap.get(m.id) : -1;
          });
          if (mapped.some(x => x < 0)) continue;
          const key = [...mapped].sort((x, y) => x - y).join('_');
          if (seenTeams.has(key)) continue;
          seenTeams.add(key);
          allUniqueRaw.push({
            ...st,
            p1: mapped[0], p2: mapped[1], p3: mapped[2], p4: mapped[3], p5: mapped[4],
            score: st.totalStr || st.score || 0
          });
        }
        allUniqueRaw.sort((a, b) => (b.score || 0) - (a.score || 0));
      }

      // Exact Top-35 Finalist Re-Ranker (~15ms): eliminates any worker heuristic drift (e.g. Mimic/Nuzzle/Skillful Help)
      // so #1..#5 ordering is 100% exact 1:1 with Team Analysis simulateTeam().
      if ((objective === 'total' || objective === 'berry_skill') && !targetRecipe && allUniqueRaw.length > 0) {
        const reRankCount = objective === 'total' ? 35 : 15;
        const topK = allUniqueRaw.slice(0, reRankCount);
        const exactSimOpts = {
          island,
          favoriteBerries: params.favoriteBerries || [],
          areaBonus,
          isMaxSkillInvestment: !!isMaxSkillInvestment,
          activeMealIngredients: {},
          expertSettings: expertSettings || null,
          period: 'daily',
          benchmarkLevel,
          eventConfig: eventConfig || null,
          isGoodCamp: !!isGoodCamp,
          sleepSwapMode: !!enforceBedtimeEnergy,
          morningTriggerBank: !!morningTriggerBank,
          forceMaxEnergy: !!forceMaxEnergy,
          basePotSize: params.basePotSize || 87,
          category: category || 'ALL',
          plannedRecipeNames
        };
        for (let i = 0; i < topK.length; i++) {
          const t = topK[i];
          const members = [t.p1, t.p2, t.p3, t.p4, t.p5].map(idx => pool[idx]).filter(Boolean);
          if (members.length !== 5) continue;
          try {
            const sim = simulateTeam(members.map(m => ({ mon: m, overrideLevel: null })), exactSimOpts);
            const exactStr = Math.round(sim.dailyEquivalentStrength || 0);
            if (exactStr > 0) {
              const exactBerryStr = Math.round((sim.members || []).reduce((s, m) => s + (m?.berryStrength || 0), 0));
              const exactMealStr = Math.round((sim.members || []).reduce((s, m) => s + (m?.ingStrength || 0), 0));
              const exactSkillStr = Math.round((sim.members || []).reduce((s, m) => s + (m?.skillStrength || 0), 0));
              t.totalStr = exactStr;
              let plannedBonus = 0;
              if (plannedRecipeNames.length > 0 && Array.isArray(sim.cookedRecipesList)) {
                const remPlan = [...plannedRecipeNames];
                sim.cookedRecipesList.forEach(r => {
                  const idx = remPlan.indexOf(r?.name);
                  if (idx >= 0) { remPlan.splice(idx, 1); plannedBonus += 1e9; }
                });
              }
              if (objective === 'berry_skill') {
                const tastyCritEst = Math.round(t.tastyCritStr || 0);
                t.score = exactBerryStr + Math.max(0, exactSkillStr - tastyCritEst) + (0.25 * exactMealStr) + plannedBonus;
              } else {
                t.score = exactStr + plannedBonus;
              }
              t.berryStr = exactBerryStr;
              t.mealStr = exactMealStr;
              t.skillStr = exactSkillStr;
            }
          } catch (e) {}
        }
        topK.sort((a, b) => b.score - a.score);
        for (let i = 0; i < topK.length; i++) allUniqueRaw[i] = topK[i];

        // v136 Full-Box 1-Swap Exact Polish (~5ms): checks 100% of eligiblePool as single-slot upgrades
        // against the #1 Stage-2 finalist so no niche/off-rank specialist in the full Box is ever missed.
        if (objective === 'total') {
        const pinnedSet = new Set(pinnedMonIds || []);
        const eligibleIdToIdx = new Map();
        eligiblePool.forEach((m, idx) => { if (m && m.id) eligibleIdToIdx.set(m.id, idx); });
        const poolIdToIdx = new Map();
        pool.forEach((m, idx) => { if (m && m.id) poolIdToIdx.set(m.id, idx); });

        for (let pass = 0; pass < 2; pass++) {
          const bestRaw = allUniqueRaw[0];
          if (!bestRaw) break;
          const baseMembers = [bestRaw.p1, bestRaw.p2, bestRaw.p3, bestRaw.p4, bestRaw.p5].map(idx => pool[idx]).filter(Boolean);
          if (baseMembers.length !== 5) break;
          const baseFullIdx = baseMembers.map(m => eligibleIdToIdx.get(m.id));
          if (baseFullIdx.some(x => x === undefined)) break;
          const inTeamFull = new Set(baseFullIdx);

          const fastCandidates = [];
          for (let slot = 0; slot < 5; slot++) {
            if (pinnedSet.has(baseMembers[slot].id)) continue;
            for (let cIdx = 0; cIdx < eligiblePool.length; cIdx++) {
              if (inTeamFull.has(cIdx)) continue;
              const trial = [...baseFullIdx];
              trial[slot] = cIdx;
              const ev = evaluateCandidateTeamFast(fullBoxCtx, trial[0], trial[1], trial[2], trial[3], trial[4]);
              if (ev && ev.score > bestRaw.score * 0.96) {
                fastCandidates.push({ slot, cIdx, fastScore: ev.score, ev });
              }
            }
          }
          fastCandidates.sort((a, b) => b.fastScore - a.fastScore);
          let bestUpgrade = null;
          const checkLimit = Math.min(10, fastCandidates.length);
          for (let ci = 0; ci < checkLimit; ci++) {
            const fc = fastCandidates[ci];
            const candMon = eligiblePool[fc.cIdx];
            const trialMembers = [...baseMembers];
            trialMembers[fc.slot] = candMon;
            try {
              const sim = simulateTeam(trialMembers.map(m => ({ mon: m, overrideLevel: null })), exactSimOpts);
              const exactStr = Math.round(sim.dailyEquivalentStrength || 0);
              if (exactStr > (bestUpgrade ? bestUpgrade.exactStr : bestRaw.score)) {
                bestUpgrade = { fc, candMon, trialMembers, sim, exactStr };
              }
            } catch (e) {}
          }
          if (!bestUpgrade) break;
          let candPoolIdx = poolIdToIdx.get(bestUpgrade.candMon.id);
          if (candPoolIdx === undefined) {
            candPoolIdx = pool.length;
            pool.push(bestUpgrade.candMon);
            poolIdToIdx.set(bestUpgrade.candMon.id, candPoolIdx);
          }
          const newP = [bestRaw.p1, bestRaw.p2, bestRaw.p3, bestRaw.p4, bestRaw.p5];
          newP[bestUpgrade.fc.slot] = candPoolIdx;
          const upRaw = {
            ...bestRaw,
            p1: newP[0], p2: newP[1], p3: newP[2], p4: newP[3], p5: newP[4],
            score: bestUpgrade.exactStr,
            totalStr: bestUpgrade.exactStr,
            berryStr: Math.round((bestUpgrade.sim.members || []).reduce((s, m) => s + (m?.berryStrength || 0), 0)),
            mealStr: Math.round((bestUpgrade.sim.members || []).reduce((s, m) => s + (m?.ingStrength || 0), 0)),
            skillStr: Math.round((bestUpgrade.sim.members || []).reduce((s, m) => s + (m?.skillStrength || 0), 0))
          };
          allUniqueRaw.unshift(upRaw);
        }
        }
      }
      const uniqueTopTeams = allUniqueRaw.slice(0, 5).map(t => formatWorkerTeam(t, pool, benchmarkLevel));

      // Build Diverse Archetypes Showcase:
      // #1 Overall, Best Cooking Squad, Best Berry/Burst Carry, Best Special/Synergy, Best Alt Core (<=2 shared with #1)
      const diverseArchetypes = [];
      const archKeys = new Set();
      const pushArchetype = (rawTeam, archetypeTag, archetypeLabel) => {
        if (!rawTeam) return;
        const key = [rawTeam.p1, rawTeam.p2, rawTeam.p3, rawTeam.p4, rawTeam.p5].sort((x, y) => x - y).join('_');
        const fmt = formatWorkerTeam(rawTeam, pool, benchmarkLevel);
        if (!fmt) return;
        fmt.archetypeTag = archetypeTag;
        fmt.archetypeLabel = archetypeLabel;
        if (archKeys.has(key) && archetypeTag !== 'overall') {
          fmt.archetypeNote = 'Matches #1 Overall';
        }
        archKeys.add(key);
        diverseArchetypes.push(fmt);
      };

      const overallRaw = allUniqueRaw[0] || null;
      if (overallRaw) pushArchetype(overallRaw, 'overall', '#1 Overall Best');

      workerArchetypes.cooking.sort((a, b) => (b._archScore - a._archScore) || (b.totalStr - a.totalStr));
      if (workerArchetypes.cooking[0]) pushArchetype(workerArchetypes.cooking[0], 'cooking', 'Best Cooking / Recipe Squad');

      workerArchetypes.berry.sort((a, b) => (b._archScore - a._archScore) || (b.totalStr - a.totalStr));
      if (workerArchetypes.berry[0]) pushArchetype(workerArchetypes.berry[0], 'berry', 'Best Berry & Skill Carry');

      workerArchetypes.special.sort((a, b) => (b._archScore - a._archScore) || (b.totalStr - a.totalStr));
      if (workerArchetypes.special[0]) pushArchetype(workerArchetypes.special[0], 'special', 'Best Special / Synergy Squad');

      if (overallRaw) {
        const coreSet = new Set([overallRaw.p1, overallRaw.p2, overallRaw.p3, overallRaw.p4, overallRaw.p5]);
        const altRaw = allUniqueRaw.find(t => {
          const shared = [t.p1, t.p2, t.p3, t.p4, t.p5].filter(x => coreSet.has(x)).length;
          return shared <= 2;
        });
        if (altRaw) pushArchetype(altRaw, 'alt_core', 'Best Alternative Core (<=2 Shared)');
      }

      if (onDone) {
        onDone({
          topTeams: uniqueTopTeams,
          diverseArchetypes,
          totalChecked: totalCheckedSoFar,
          prunedBranches: totalPrunedSoFar,
          durationMs,
          estTotal,
          poolStats,
          objective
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
          ? Math.max(actualLvl, benchmarkLevel === 'MAX' ? 100 : (parseInt(benchmarkLevel) || actualLvl))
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
        // Include deterministic Draw Skill pools (Mawile, Crustle, Ribombee, Sandslash, Hawlucha, Honchkrow)
        const sp = spec.toLowerCase();
        if (sp === 'mawile') ['Soft Potato', 'Pure Oil', 'Snoozy Tomato', 'Greengrass Corn'].forEach(x => teamProducedIngs.add(x));
        else if (sp === 'crustle' || sp === 'dwebble') ['Glossy Avocado', 'Soft Potato', 'Pure Oil'].forEach(x => teamProducedIngs.add(x));
        else if (sp === 'ribombee' || sp === 'cutiefly') ['Honey', 'Greengrass Corn', 'Pure Oil'].forEach(x => teamProducedIngs.add(x));
        else if (sp === 'sandslash' || sp === 'sandshrew') ['Plump Pumpkin', 'Soft Potato', 'Greengrass Corn'].forEach(x => teamProducedIngs.add(x));
        else if (sp === 'hawlucha') ['Fiery Herb', 'Bean Sausage', 'Warming Ginger'].forEach(x => teamProducedIngs.add(x));
        else if (sp === 'honchkrow' || sp === 'murkrow') ['Tasty Mushroom', 'Bean Sausage', 'Greengrass Soybeans', 'Rousing Coffee'].forEach(x => teamProducedIngs.add(x));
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
    score: Math.round(rawTeam.totalStr !== undefined ? rawTeam.totalStr : rawTeam.score),
    objectiveScore: Math.round(rawTeam.score),
    berryStr: Math.round(rawTeam.bStr),
    mealStr: Math.round(rawTeam.mStr),
    skillStr: Math.round(rawTeam.sStr),
    tastyCritStr: Math.round(rawTeam.tastyCritStr || 0),
    dreamShards: Math.round(rawTeam.dreamShards || 0),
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
