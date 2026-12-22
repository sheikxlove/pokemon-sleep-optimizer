// ============================================================================
// src/investmentSeed_ui.js
// UNIFIED INVESTMENT & SEED OPTIMIZER
// Combines Level/Candy Investment Priority, Smart Optimal Stopping Points,
// Box Leader Benchmarking, and Main/Sub Skill Seed ROI.
// ============================================================================

import {
  globalData,
  getAccountKey,
  currentIsland,
  ISLAND_DB,
  currentAreaBonus,
  getSavedIslandAreaBonus,
  getActiveFavoriteBerries,
  isMaxSkillInvestment,
  activeMealIngredients,
  getExpertSettings,
  getFamilyIdFromSpecies,
  getEffectiveSpeciesCandy,
  getHBMode,
  getActiveSnapshot,
  getRecipeLevel
} from './state.js?v=310';
import { calcProduction, isMonMinted, resolveEffectiveNature, MINT_ICON_PATH } from './calculator.js?v=310';
import { getPokemonStats, MAIN_SKILLS_DB, getMainSkillIconPath } from './pokemonData.js?v=310';
import { BERRY_DATA } from './berryData.js?v=310';
import { getCurrentRoster, getVal, getSpriteFromMonData, slugify } from './excelParser.js?v=310';
import { getEffectiveEventConfigForTab, resolveEffectiveBerriesAndExpert } from './eventPlanner.js?v=310';
import { renderAllEventStatusBanners } from './eventPlanner_ui.js?v=310';
import { renderIcon } from './icons.js?v=310';

const escapeHtml = (str) => String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// ============================================================================
// 1. CANONICAL EXP GROWTH TIERS (600/900/1080/1320), NATURE EXP & DREAM SHARDS
// ============================================================================
export const CUMULATIVE_CANDIES = [
  0, 0, 1, 3, 6, 10, 15, 20, 26, 33, 40,
  48, 57, 66, 76, 86, 96, 108, 119, 131, 144,
  157, 171, 185, 199, 214, 230, 246, 262, 278, 296,
  313, 331, 349, 368, 387, 407, 427, 447, 468, 489,
  511, 533, 555, 577, 600, 624, 648, 672, 696, 721,
  789, 867, 950, 1035, 1122, 1211, 1302, 1394, 1487, 1581,
  1678, 1790, 1907, 2028, 2153, 2280, 2409, 2540, 2673, 2807,
  2942, 3096, 3259, 3427, 3600, 3778, 3961, 4150, 4345, 4546
];

// Official Pokémon Sleep Dream Shard cost per candy fed at current level (Lv. 1..80, calibrated to Serebii: Lv.1=14, Lv.30=128, Lv.50=309, Lv.60=651, Lv.65=932)
export const DREAM_SHARDS_PER_CANDY = [
  0,
  14, 16, 18, 20, 23, 26, 29, 32, 35, 38,
  41, 44, 48, 52, 56, 60, 64, 68, 72, 76,
  81, 86, 91, 95, 100, 105, 111, 116, 122, 128,
  134, 141, 148, 155, 162, 169, 177, 185, 193, 201,
  210, 220, 230, 240, 251, 262, 273, 285, 297, 309,
  332, 357, 383, 411, 440, 476, 515, 557, 602, 651,
  702, 756, 812, 871, 932, 995, 1060, 1127, 1196, 1268,
  1342, 1418, 1496, 1576, 1658, 1742, 1828, 1916, 2006, 2098
];

const EXP_TIER_900_FAMILIES = new Set([
  'dratini_family', 'larvitar_family', 'bagon_family', 'beldum_family',
  'gible_family', 'deino_family', 'goomy_family', 'jangmoo_family',
  'dreepy_family', 'frigibax_family'
]);
const EXP_TIER_1080_SPECIES = new Set([
  'raikou', 'entei', 'suicune', 'cresselia', 'latios', 'latias', 'mew'
]);
const EXP_TIER_1320_SPECIES = new Set([
  'darkrai', 'mewtwo'
]);

export const EXP_UP_NATURES = new Set(['Timid', 'Hasty', 'Jolly', 'Naive']);
export const EXP_DOWN_NATURES = new Set(['Brave', 'Relaxed', 'Quiet', 'Sassy']);

export function getSpeciesExpTier(speciesName) {
  const clean = (speciesName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (EXP_TIER_1320_SPECIES.has(clean)) return 1320;
  if (EXP_TIER_1080_SPECIES.has(clean)) return 1080;
  const famId = getFamilyIdFromSpecies(speciesName);
  if (famId && EXP_TIER_900_FAMILIES.has(famId)) return 900;
  return 600;
}

export function getCandyExpForLevel(lvl, nature = 'Hardy') {
  const baseExp = lvl < 25 ? 35 : (lvl < 30 ? 30 : 25);
  if (EXP_UP_NATURES.has(nature)) return Math.round(baseExp * 1.18);   // +18%: 41 / 35 / 30
  if (EXP_DOWN_NATURES.has(nature)) return Math.round(baseExp * 0.82); // -18%: 29 / 25 / 21
  return baseExp;
}

export function calculateLevelingCosts(fromLevel, toLevel, speciesName = '', nature = 'Hardy') {
  const from = Math.max(1, Math.min(80, parseInt(fromLevel) || 1));
  const to = Math.max(1, Math.min(80, parseInt(toLevel) || 1));
  const expTier = getSpeciesExpTier(speciesName);
  const expNatureMod = EXP_UP_NATURES.has(nature) ? '+18%' : (EXP_DOWN_NATURES.has(nature) ? '-18%' : '0%');
  if (to <= from) {
    return { candiesNeeded: 0, dreamShardsNeeded: 0, expTier, expNatureMod };
  }

  const tierMult = expTier / 600;
  let totalCandies = 0;
  let totalShards = 0;
  let carryExp = 0;

  for (let lvl = from; lvl < to; lvl++) {
    const baseStepCandies = Math.max(1, (CUMULATIVE_CANDIES[lvl + 1] || 0) - (CUMULATIVE_CANDIES[lvl] || 0));
    const baseStepExp = baseStepCandies * (lvl < 25 ? 35 : (lvl < 30 ? 30 : 25));
    const reqExp = Math.round(baseStepExp * tierMult);
    const expPerCandy = getCandyExpForLevel(lvl, nature);
    const neededExp = Math.max(0, reqExp - carryExp);
    const candiesThisLvl = neededExp > 0 ? Math.ceil(neededExp / expPerCandy) : 0;
    carryExp = (candiesThisLvl * expPerCandy) - neededExp;
    totalCandies += candiesThisLvl;
    totalShards += candiesThisLvl * (DREAM_SHARDS_PER_CANDY[lvl] || 651);
  }

  return {
    candiesNeeded: totalCandies,
    dreamShardsNeeded: totalShards,
    expTier,
    expNatureMod
  };
}

export function getCandiesBetweenLevels(fromLevel, toLevel, speciesName = '', nature = 'Hardy') {
  return calculateLevelingCosts(fromLevel, toLevel, speciesName, nature).candiesNeeded;
}

// Complete ingredient list with standard display names and asset slugs
export const ALL_INGREDIENTS = [
  { name: 'Fancy Apple', slug: 'fancyapple' },
  { name: 'Moomoo Milk', slug: 'moomoomilk' },
  { name: 'Greengrass Soybeans', slug: 'greengrasssoybeans' },
  { name: 'Honey', slug: 'honey' },
  { name: 'Pure Oil', slug: 'pureoil' },
  { name: 'Large Leek', slug: 'largeleek' },
  { name: 'Soft Potato', slug: 'softpotato' },
  { name: 'Fiery Herb', slug: 'fieryherb' },
  { name: 'Bean Sausage', slug: 'beansausage' },
  { name: 'Snoozy Tomato', slug: 'snoozytomato' },
  { name: 'Tasty Mushroom', slug: 'tastymushroom' },
  { name: 'Warming Ginger', slug: 'warmingginger' },
  { name: 'Soothing Cacao', slug: 'soothingcacao' },
  { name: 'Greengrass Corn', slug: 'greengrasscorn' },
  { name: 'Slowpoke Tail', slug: 'slowpoketail' },
  { name: 'Rousing Coffee', slug: 'rousingcoffee' },
  { name: 'Glossy Avocado', slug: 'glossyavocado' },
  { name: 'Fancy Egg', slug: 'fancyegg' },
  { name: 'Plump Pumpkin', slug: 'plumppumpkin' },
  { name: 'Snackable Nuts', slug: 'snackablenuts' }
];

export const SUBSKILL_ABBREVS = {
  "Berry Finding S": "BFS", "Helping Bonus": "HB", "Helping Speed M": "HSM", "Helping Speed S": "HSS",
  "Ingredient Finder M": "IFM", "Ingredient Finder S": "IFS", "Skill Trigger M": "STM", "Skill Trigger S": "STS",
  "Skill Level Up M": "SLUM", "Skill Level Up S": "SLUS", "Inventory Up L": "InvL", "Inventory Up M": "InvM", "Inventory Up S": "InvS",
  "Sleep EXP Bonus": "SleepEXP", "Dream Shard Bonus": "DSB", "Energy Recovery Bonus": "ERB", "Research EXP Bonus": "ResEXP"
};

export const GOLD_SUBS = new Set(["Berry Finding S", "Helping Bonus", "Skill Level Up M", "Sleep EXP Bonus", "Research EXP Bonus", "Dream Shard Bonus", "Energy Recovery Bonus"]);
export const SILVER_SUBS = new Set(["Helping Speed M", "Ingredient Finder M", "Skill Trigger M", "Skill Level Up S", "Inventory Up L", "Inventory Up M"]);

// Helper: Get subskill at effective level (handles 70/75 and 80/100)
export function getSubskillAtLevel(parsedSubskills, targetLvl) {
  if (!Array.isArray(parsedSubskills)) return null;
  return parsedSubskills.find(s => {
    const raw = parseInt(s.level) || 0;
    const eff = raw === 75 ? 70 : (raw === 100 ? 80 : raw);
    return eff === targetLvl || raw === targetLvl;
  }) || null;
}

// Active Local State for the Unified Optimizer Tab
let optFocus = 'strength'; // 'strength' | 'ingredient' | 'berry' | 'skill'
let optIngredient = 'ALL';
let optSkillSubMode = 'all'; // 'all' | 'strength' | 'berry_burst' | 'berry_zone' | 'team_energy' | 'self_energy' | 'cooking_pot' | 'tasty_crit' | 'skill_ingredients' | 'extra_helps' | 'dream_shards'
let optEnergyRanking = 'energy'; // 'energy' (Most Team Energy/d) | 'pace' (Fastest Trigger Pace)
let optBerryIsland = 'current'; // 'current' | 'ALL_BERRIES' | island name (incl. Greengrass Expert, Cyan Expert)
let optBerryFilter = 'ALL'; // 'ALL' (all 3 island berries) | specific berry name
let optSortBy = 'roi'; // 'roi' | 'delta' | 'output' | 'shortfall' | 'level'
let optSearchQuery = '';
let optOnlyReadyCandies = false;
let optShowLowGain = false;
let optShowOutclassed = false;
let optMaxLevelCap = 70; // Default to current in-game max level (Lv. 70); configurable 50/60/70/80
let optSeedScope = 'levels_only'; // 'levels_only' (actual current Main Skill Lv.) | 'with_seeds' (Max Main Skill Seeds)
let optSeedScopeLoadedAcct = null;

function loadOptSeedScope() {
  try {
    const key = typeof getAccountKey === 'function' ? getAccountKey('inv_seed_scope') : 'inv_seed_scope';
    if (optSeedScopeLoadedAcct === key) return optSeedScope;
    optSeedScopeLoadedAcct = key;
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    optSeedScope = (saved === 'with_seeds') ? 'with_seeds' : 'levels_only';
    const prefKey = typeof getAccountKey === 'function' ? getAccountKey('inv_ui_prefs') : 'inv_ui_prefs_main';
    const rawPrefs = typeof localStorage !== 'undefined' ? localStorage.getItem(prefKey) : null;
    if (rawPrefs) {
      const p = JSON.parse(rawPrefs);
      if (['strength', 'ingredient', 'berry', 'skill'].includes(p.optFocus)) optFocus = p.optFocus;
      if (typeof p.optIngredient === 'string') optIngredient = p.optIngredient;
      if (typeof p.optSkillSubMode === 'string') optSkillSubMode = p.optSkillSubMode;
      if (['roi', 'delta', 'output', 'shortfall', 'level'].includes(p.optSortBy)) optSortBy = p.optSortBy;
      if (typeof p.optOnlyReadyCandies === 'boolean') optOnlyReadyCandies = p.optOnlyReadyCandies;
      if ([25, 30, 50, 60, 70, 80].includes(Number(p.optMaxLevelCap))) optMaxLevelCap = Number(p.optMaxLevelCap);
    }
  } catch (e) {
    optSeedScope = 'levels_only';
  }
  return optSeedScope;
}

function saveInvUIPrefs() {
  try {
    const prefKey = typeof getAccountKey === 'function' ? getAccountKey('inv_ui_prefs') : 'inv_ui_prefs_main';
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(prefKey, JSON.stringify({
        optFocus, optIngredient, optSkillSubMode, optSortBy, optOnlyReadyCandies, optMaxLevelCap
      }));
    }
    if (typeof window !== 'undefined' && typeof window.scheduleCloudSave === 'function') {
      window.scheduleCloudSave();
    }
  } catch (e) {}
}

function saveOptSeedScope(scope) {
  optSeedScope = (scope === 'with_seeds') ? 'with_seeds' : 'levels_only';
  try {
    const key = typeof getAccountKey === 'function' ? getAccountKey('inv_seed_scope') : 'inv_seed_scope';
    optSeedScopeLoadedAcct = key;
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, optSeedScope);
    if (typeof window !== 'undefined' && typeof window.scheduleCloudSave === 'function') {
      window.scheduleCloudSave();
    }
  } catch (e) {}
}

// ============================================================================
// 2. SKILL SUB-TYPE MAPPING (MULTI-MODE FOR HYBRIDS) & INGREDIENT POOL HELPERS
// ============================================================================
export function getSkillSubModesForMon(mon, stats, sim) {
  const rawSkill = (mon?.['Main Skill'] || mon?.mainSkill || mon?.customSkill || stats?.main_skill?.name || stats?.main_skill || '').toString();
  const lower = rawSkill.toLowerCase();
  const yields = sim?.skillYields || [];
  const modes = new Set();

  // 1. Charge Strength (incl. Bad Dreams, Stockpile, Aura Sphere, Psystrike direct strength)
  if (lower.includes('charge strength') || lower.includes('bad dreams') || lower.includes('stockpile') || lower.includes('aura sphere') || lower.includes('psystrike')) {
    modes.add('strength');
  }
  // 2. Berry Burst (incl. Draco Meteor, Disguise, Lunar Blessing)
  if (lower.includes('berry burst') || lower.includes('draco meteor') || lower.includes('disguise') || lower.includes('lunar blessing')) {
    modes.add('berry_burst');
  }
  // 3. Berry Zone (Psystrike)
  if (lower.includes('psystrike') || lower.includes('berry zone') || lower.includes('mago zone')) {
    modes.add('berry_zone');
  }
  // 4. Team Energy (E4E, Lunar Blessing, Energizing Cheer, Heal Pulse, Nuzzle, Berry Juice, paired Minus)
  if (lower.includes('energy for everyone') || lower.includes('lunar blessing') || lower.includes('energizing cheer') || lower.includes('heal pulse') || lower.includes('nuzzle') || lower.includes('berry juice') || lower.startsWith('minus') || lower.includes('minus (')) {
    modes.add('team_energy');
  }
  // 5. Self Energy (Charge Energy S, Moonlight)
  if (lower.includes('charge energy') || lower.includes('moonlight')) {
    modes.add('self_energy');
  }
  // 6. Pot Expansion (Cooking Power-Up S, Minus, Mystical Fire)
  if (lower.includes('cooking power-up') || lower.startsWith('minus') || lower.includes('minus (') || lower.includes('mystical fire') || lower.includes('cooking advance') || yields.some(y => y.type === 'pot_expansion' || y.type === 'pot_size' || (y.name && y.name.includes('Pot')) || (y.formatted && y.formatted.includes('Pot')))) {
    modes.add('cooking_pot');
  }
  // 7. Tasty Crit Chance (Tasty Chance S, Mystical Fire, Bulk Up)
  if (lower.includes('tasty chance') || lower.includes('cooking advance') || lower.includes('mystical fire') || lower.includes('bulk up') || lower.includes('cooking assist') || yields.some(y => y.type === 'tasty_chance' || (y.name && (y.name.includes('Tasty') || y.name.includes('Crit'))) || (y.formatted && (y.formatted.includes('Crit') || y.formatted.includes('Tasty'))))) {
    modes.add('tasty_crit');
  }
  // 8. Skill Ingredients (Ingredient Magnet, Draw, Hyper Cutter, Super Luck, Plus, Present, Bulk Up)
  if (lower.includes('ingredient magnet') || lower.includes('ingredient draw') || lower.includes('hyper cutter') || lower.includes('super luck') || lower.startsWith('plus') || lower.includes('plus (') || lower.includes('present') || lower.includes('bulk up') || lower.includes('cooking assist') || yields.some(y => y.type === 'ingredients')) {
    modes.add('skill_ingredients');
  }
  // 9. Extra Helps (Extra Helpful S, Helper Boost, Heal Pulse)
  if (lower.includes('extra helpful') || lower.includes('helper boost') || lower.includes('heal pulse') || yields.some(y => (y.type === 'item_proc' || y.type === 'item_proc_items') && (y.name || '').toLowerCase().includes('help'))) {
    modes.add('extra_helps');
  }
  // 10. Dream Shards (Dream Shard Magnet S, Aura Sphere, Super Luck)
  if (lower.includes('dream shard') || lower.includes('aura sphere') || lower.includes('super luck') || yields.some(y => y.type === 'dream_shards')) {
    modes.add('dream_shards');
  }

  if (modes.size === 0) modes.add('other');
  return modes;
}

export function getSkillSubModeForMon(mon, stats, sim) {
  return [...getSkillSubModesForMon(mon, stats, sim)][0] || 'other';
}

export function isMonMatchingSkillSubMode(mon, stats, sim, subMode) {
  if (subMode === 'all') {
    const rawSpecialty = (stats?.specialty || mon.Specialty || '').toString().toLowerCase();
    return rawSpecialty.includes('skill') || rawSpecialty === 'all';
  }
  return getSkillSubModesForMon(mon, stats, sim).has(subMode);
}

// Get deterministic or draw pool of ingredients for Pokémon with canonical Ingredient Draw / Plus skills
export function getMonSkillIngDrawPool(mon, stats, sim) {
  if (sim && Array.isArray(sim.skillYields)) {
    const drawItem = sim.skillYields.find(y => y.isDrawSkill && Array.isArray(y.drawPool));
    if (drawItem) return drawItem.drawPool;
  }

  const rawSkill = (mon?.['Main Skill'] || mon?.mainSkill || mon?.customSkill || stats?.main_skill?.name || stats?.main_skill || '').toString();
  const sp = (stats?.name || mon?.Pokemon || '').toLowerCase();

  if (sp === 'crustle' || sp === 'dwebble') return ["Glossy Avocado", "Soft Potato", "Pure Oil"];
  if (sp === 'mawile') return ["Soft Potato", "Pure Oil", "Snoozy Tomato", "Greengrass Corn"];
  if (sp === 'honchkrow' || sp === 'murkrow') return ["Tasty Mushroom", "Bean Sausage", "Greengrass Soybeans", "Rousing Coffee"];
  if (sp === 'ribombee' || sp === 'cutiefly') return ["Honey", "Greengrass Corn", "Pure Oil"];
  if (sp === 'sandslash' || sp === 'sandshrew') return ["Plump Pumpkin", "Soft Potato", "Greengrass Corn"];
  if (sp === 'hawlucha') return ["Fiery Herb", "Bean Sausage", "Warming Ginger"];
  if (rawSkill.toLowerCase().startsWith('plus') || rawSkill.toLowerCase().includes('plus (')) {
    const defLvl1 = mon?.['Ingredient A'] || stats?.ingredients?.lvl1?.[0]?.name || 'Fancy Apple';
    return [defLvl1];
  }
  return null;
}

// Check if Pokémon produces a specific ingredient via slots or main skill
export function doesMonProduceIngredient(mon, stats, targetIng, sim) {
  if (!targetIng || targetIng === 'ALL') return true;

  // Check slots
  const ingA = mon['Ingredient A'] || stats?.ingredients?.lvl1?.[0]?.name || stats?.ingredient || '';
  const ingB = mon['Ingredient B'] || ingA;
  const ingC = mon['Ingredient C'] || ingA;
  if (ingA === targetIng || ingB === targetIng || ingC === targetIng) return true;

  // Check skill draws
  const skillDraws = getMonSkillIngDrawPool(mon, stats, sim);
  if (skillDraws && skillDraws.includes(targetIng)) return true;

  // Check Ingredient Magnet / Present / Bulk Up (random ingredients across all 20)
  const rawSkill = (mon?.['Main Skill'] || mon?.mainSkill || mon?.customSkill || stats?.main_skill?.name || stats?.main_skill || '').toString();
  if (rawSkill.includes('Ingredient Magnet') || rawSkill.includes('Present') || rawSkill.includes('Bulk Up') || rawSkill.includes('Cooking Assist')) return true;

  return false;
}

// ============================================================================
// 3. SMART LEVEL CAP & OPTIMAL STOPPING POINT DETECTION (Lv. 10 - Lv. 80)
// ============================================================================
export function getOptimalBenchmarkCap(mon, stats, currentFocus, focusIngredient, maxLevelCap = optMaxLevelCap) {
  const curLvl = Math.max(1, parseInt(mon.Level) || 30);
  const capLimit = Math.max(curLvl, parseInt(maxLevelCap) || 70);
  const clampCap = (res) => {
    if (!res) return res;
    if (res.targetLevel > capLimit) {
      return {
        ...res,
        targetLevel: capLimit,
        badgeLabel: curLvl >= capLimit ? `At Max Cap: Lv. ${capLimit}` : `Target Cap: Lv. ${capLimit}`,
        reason: curLvl >= capLimit
          ? `Already at selected level cap (Lv. ${capLimit}). Increase Level Cap to project higher.`
          : `Capped at Lv. ${capLimit} (selected max level cap).`
      };
    }
    return res;
  };
  return clampCap(getRawOptimalBenchmarkCap(mon, stats, currentFocus, focusIngredient));
}

function getRawOptimalBenchmarkCap(mon, stats, currentFocus, focusIngredient) {
  const curLvl = Math.max(1, parseInt(mon.Level) || 30);
  const rawSpecialty = (stats?.specialty || mon.Specialty || 'Berries').toString().toLowerCase();

  let parsedSubskills = [];
  try {
    parsedSubskills = typeof mon.Subskills === 'string' ? JSON.parse(mon.Subskills) : (mon.Subskills || []);
  } catch (e) {
    parsedSubskills = [];
  }

  const sub25 = getSubskillAtLevel(parsedSubskills, 25);
  const sub50 = getSubskillAtLevel(parsedSubskills, 50);
  const sub70 = getSubskillAtLevel(parsedSubskills, 70);
  const sub80 = getSubskillAtLevel(parsedSubskills, 80);

  // A. SKILL SPECIALISTS
  if (rawSpecialty.includes('skill')) {
    const isSkillSub = (sub) => sub && /Skill Trigger|Helping Speed|Helping Bonus|Berry Finding S|Skill Level Up/i.test(sub.name);

    // Slot 5 (Lv. 80): Check if slot 5 has relevant trigger/speed/level/berry subskill
    if (isSkillSub(sub80)) {
      return {
        targetLevel: 80,
        badgeType: 'target',
        badgeLabel: 'Optimal Level Cap: Lv. 80',
        reason: `Unlocks ${sub80.name} at Lv. 80 for maximum trigger frequency & potency.`
      };
    }

    // Slot 4 (Lv. 70): Check if slot 4 has relevant subskill
    if (isSkillSub(sub70)) {
      return {
        targetLevel: 70,
        badgeType: 'target',
        badgeLabel: 'Optimal Level Cap: Lv. 70',
        reason: `Unlocks ${sub70.name} at Lv. 70. Significant trigger & speed boost.`
      };
    }

    // Slots 4 and 5 contain zero relevant subskills for its role
    if (curLvl >= 50) {
      return {
        targetLevel: curLvl,
        badgeType: 'stop',
        badgeLabel: `Optimal Cap: Lv. ${curLvl}`,
        reason: 'Optimal trigger threshold reached. Shift investment strictly to Main & Subskill Seeds.'
      };
    }

    if (curLvl < 25 && isSkillSub(sub25) && !isSkillSub(sub50)) {
      return {
        targetLevel: 25,
        badgeType: 'stop',
        badgeLabel: 'Optimal Level Cap: Lv. 25',
        reason: 'Key skill trigger unlocks at Lv. 25. Stop here and invest seeds.'
      };
    }

    return {
      targetLevel: 50,
      badgeType: 'stop',
      badgeLabel: 'Optimal Level Cap: Lv. 50',
      reason: 'Triggers maxed at Lv. 50. Main & Sub Seeds yield far higher ROI than Lv. 60+.'
    };
  }

  // B. INGREDIENT SPECIALISTS / PRODUCERS
  if (rawSpecialty.includes('ingredient') || currentFocus === 'ingredient') {
    const ingA = mon['Ingredient A'] || stats?.ingredient || '';
    const ingB = mon['Ingredient B'] || ingA;
    const ingC = mon['Ingredient C'] || ingA;

    const isIngSub = (sub) => sub && /Ingredient Finder|Helping Speed|Helping Bonus|Skill Trigger|Inventory Up L/i.test(sub.name);

    // Evaluate dilution at Lv. 30 and Lv. 60
    const isAAB = ingA && ingB && ingC && ingA === ingB && ingB !== ingC;
    const isABB = ingA && ingB && ingC && ingA !== ingB && ingB === ingC;
    const isABC = ingA && ingB && ingC && ingA !== ingB && ingB !== ingC && ingA !== ingC;

    const isFocusA = focusIngredient && focusIngredient !== 'ALL' && focusIngredient === ingA;
    const isFocusB = focusIngredient && focusIngredient !== 'ALL' && focusIngredient === ingB;
    const isFocusC = focusIngredient && focusIngredient !== 'ALL' && focusIngredient === ingC;

    // If focusing strictly on Slot A while neither Slot B nor Slot C matches (ABB/ABC focusing A), stop before Lv. 30 dilution
    if (curLvl < 30 && isFocusA && !isFocusB && !isFocusC) {
      return {
        targetLevel: Math.max(curLvl, 29),
        badgeType: 'stop',
        badgeLabel: 'Stop at Lv. 29 — Lv. 30 Dilutes Target',
        reason: `Dilution Risk: Lv. 30 unlocks ${ingB} and reduces ${focusIngredient} drop rate.`
      };
    }

    const isDilutedAt60 = (isABB && isFocusA) ||
      (isAAB && (isFocusA || (currentFocus === 'ingredient' && focusIngredient === 'ALL'))) ||
      (isABC && (isFocusA || isFocusB));

    if (isDilutedAt60) {
      return {
        targetLevel: curLvl < 50 ? 50 : curLvl,
        badgeType: 'stop',
        badgeLabel: 'Stop at Lv. 50 — Lv. 60 Dilutes Target',
        reason: `Dilution Risk: Lv. 60 unlocks ${ingC} and reduces ${focusIngredient || ingA} drop rate.`
      };
    }

    // Lv. 60 does not dilute target ingredient!
    if (isIngSub(sub80)) {
      return {
        targetLevel: 80,
        badgeType: 'target',
        badgeLabel: 'Target: Lv. 80',
        reason: `Unlocks ${sub80.name} at Lv. 80 for peak ingredient yield.`
      };
    }

    if (isIngSub(sub70)) {
      return {
        targetLevel: 70,
        badgeType: 'target',
        badgeLabel: 'Target: Lv. 70',
        reason: `Unlocks ${sub70.name} at Lv. 70. Significant output jump.`
      };
    }

    if (curLvl < 60) {
      return {
        targetLevel: 60,
        badgeType: 'target',
        badgeLabel: 'Target: Lv. 60',
        reason: `Unlocks 3rd ingredient slot (${ingC}) and expands daily dish capacity.`
      };
    }

    return {
      targetLevel: curLvl,
      badgeType: 'stop',
      badgeLabel: `Optimal Cap: Lv. ${curLvl}`,
      reason: '3rd ingredient slot active. Slots 4 & 5 lack ingredient subskills.'
    };
  }

  // C. BERRY SPECIALISTS & GENERAL / TOTAL STRENGTH
  const isBerrySpeedSub = (sub) => sub && /Berry Finding S|Helping Bonus|Helping Speed/i.test(sub.name);

  if (isBerrySpeedSub(sub80)) {
    return {
      targetLevel: 80,
      badgeType: 'milestone',
      badgeLabel: 'Milestone: Lv. 80',
      reason: `Unlocks ${sub80.name} at Lv. 80 with late-game berry power scaling.`
    };
  }

  if (isBerrySpeedSub(sub70)) {
    return {
      targetLevel: 70,
      badgeType: 'milestone',
      badgeLabel: 'Milestone: Lv. 70',
      reason: `Unlocks ${sub70.name} at Lv. 70 & massive base berry strength scaling.`
    };
  }

  if (curLvl < 25) {
    return {
      targetLevel: 25,
      badgeType: 'milestone',
      badgeLabel: 'Milestone: Lv. 25',
      reason: 'Unlocks Lv. 25 subskill milestone & boosts base berry strength.'
    };
  }
  if (curLvl < 50) {
    return {
      targetLevel: 50,
      badgeType: 'milestone',
      badgeLabel: 'Milestone: Lv. 50',
      reason: 'Unlocks Lv. 50 subskill milestone & major berry power jump.'
    };
  }
  if (curLvl < 60) {
    return {
      targetLevel: 60,
      badgeType: 'milestone',
      badgeLabel: 'Milestone: Lv. 60',
      reason: 'Exponential berry level power scaling.'
    };
  }
  if (curLvl < 70) {
    return {
      targetLevel: 70,
      badgeType: 'milestone',
      badgeLabel: 'Milestone: Lv. 70',
      reason: 'Exponential berry power scaling to Lv. 70.'
    };
  }
  return {
    targetLevel: 80,
    badgeType: 'milestone',
    badgeLabel: 'Milestone: Lv. 80',
    reason: 'End-game berry power scaling at Lv. 80.'
  };
}

// ============================================================================
// 4. CANDIDATE PRODUCTION SIMULATOR
// ============================================================================
function simulateMonAtLevel(mon, targetLevel, extraSeeds = 0, islandContext = null, overrideMaxSkill = null) {
  const species = mon.Pokemon || mon.name || mon.species;
  const stats = getPokemonStats(species);
  if (!stats) return null;

  const nature = resolveEffectiveNature(mon.Nature || 'Hardy', isMonMinted(mon));
  let subskills = [];
  try {
    subskills = typeof mon.Subskills === 'string' ? JSON.parse(mon.Subskills) : (mon.Subskills || []);
  } catch (e) {
    subskills = [];
  }

  let evos = parseInt(mon.Evolutions);
  if (isNaN(evos)) evos = parseInt(mon['Prior Evolutions']);
  if (isNaN(evos)) evos = stats?.evolution_info?.default_prior_evolutions ?? 0;
  const seeds = (parseInt(mon['Skill Seeds']) || 0) + extraSeeds;
  const ingA = mon['Ingredient A'] || null;
  const ingB = mon['Ingredient B'] || '';
  const ingC = mon['Ingredient C'] || '';
  const customSkill = mon['Main Skill'] || mon.mainSkill || mon.customSkill || null;

  const eventCfg = getEffectiveEventConfigForTab('investment');
  let favBerries = getActiveFavoriteBerries();
  let areaBonus = currentAreaBonus;
  let expertSettings = getExpertSettings();

  if (islandContext && islandContext !== 'current') {
    if (typeof islandContext === 'string' && islandContext.startsWith('BERRY:')) {
      const singleBerry = islandContext.slice(6);
      favBerries = [singleBerry];
      expertSettings = null;
    } else if (ISLAND_DB[islandContext]) {
      const isData = ISLAND_DB[islandContext];
      favBerries = isData.type === 'fixed' ? (isData.berries || []) : favBerries;
      areaBonus = getSavedIslandAreaBonus(islandContext);
      expertSettings = isData.expertBonus
        ? { ...(getExpertSettings() || {}), island: islandContext, useExpertSlots: true, isExpertMode: true }
        : null;
    }
  }

  const resolved = resolveEffectiveBerriesAndExpert(favBerries, expertSettings, eventCfg);
  const useMaxSkill = overrideMaxSkill !== null ? !!overrideMaxSkill : (optSeedScope === 'with_seeds');

  return calcProduction(
    stats.name, targetLevel, nature, subskills, ingB, ingC,
    evos, seeds, resolved.favBerries, areaBonus,
    useMaxSkill, activeMealIngredients, resolved.expertSettings,
    eventCfg, customSkill, ingA
  );
}

// Helper: Format hours into "Xh Ym"
function formatHoursMinutes(h) {
  if (!isFinite(h) || h <= 0) return '—';
  const hrs = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

// ============================================================================
// 5. FOCUS METRIC EXTRACTOR
// ============================================================================
export function extractFocusMetric(prod, currentFocus, focusIngredient, skillSubMode, energyRankMode = 'energy') {
  if (!prod || prod.error) {
    return { value: 0, unit: 'Str', display: '0 Str/d', label: '0 Str/d' };
  }

  // 1. INGREDIENTS FOCUS
  if (currentFocus === 'ingredient') {
    if (focusIngredient && focusIngredient !== 'ALL') {
      let slotCount = 0;
      if (Array.isArray(prod.slotYields)) {
        prod.slotYields.forEach(s => {
          if (s && s.name === focusIngredient) slotCount += (s.amount || 0);
        });
      }
      let skillCount = 0;
      if (Array.isArray(prod.actualIngredients)) {
        const found = prod.actualIngredients.find(i => i.name === focusIngredient);
        if (found && found.skillYield) skillCount += found.skillYield;
      }
      if (Array.isArray(prod.skillYields)) {
        prod.skillYields.forEach(y => {
          if (y.isDrawSkill && Array.isArray(y.drawPool) && y.drawPool.includes(focusIngredient)) {
            skillCount += (y.drawShare || 0);
          } else if (y.type === 'ingredients' && !y.isDrawSkill) {
            // Ingredient Magnet S / Present / Bulk Up: evenly distributed across all 20 official ingredients (1/20)
            skillCount += ((y.dailyYield || 0) / ALL_INGREDIENTS.length);
          }
        });
      }
      let totalCount = slotCount + skillCount;
      const isHBAura = prod.hasHB && getHBMode() === 'team';
      if (isHBAura) totalCount *= 1.221;
      return {
        value: totalCount,
        unit: `${focusIngredient}/d`,
        display: isHBAura ? `${(totalCount / 1.221).toFixed(1)} ${focusIngredient}/d (${renderIcon('star', { size: 12, className: 'w-3 h-3 icon-purple' })} ${totalCount.toFixed(1)} Pace)` : `${totalCount.toFixed(1)} ${focusIngredient}/d`,
        label: `${totalCount.toFixed(1)}/d`
      };
    } else {
      let totalIngs = 0;
      if (Array.isArray(prod.slotYields)) {
        prod.slotYields.forEach(s => totalIngs += (s.amount || 0));
      }
      if (Array.isArray(prod.actualIngredients)) {
        prod.actualIngredients.forEach(i => {
          if (i.skillYield) totalIngs += i.skillYield;
        });
      }
      if (Array.isArray(prod.skillYields)) {
        prod.skillYields.forEach(y => {
          if (y.type === 'ingredients') totalIngs += (y.dailyYield || 0);
        });
      }
      const isHBAura = prod.hasHB && getHBMode() === 'team';
      if (isHBAura) totalIngs *= 1.221;
      return {
        value: totalIngs,
        unit: 'Ing/d',
        display: isHBAura ? `${(totalIngs / 1.221).toFixed(1)} Ing/d (${renderIcon('star', { size: 12, className: 'w-3 h-3 icon-purple' })} ${totalIngs.toFixed(1)} Pace)` : `${totalIngs.toFixed(1)} Ing/d`,
        label: `${totalIngs.toFixed(1)} Ing/d`
      };
    }
  }

  // 2. BERRY FOCUS
  if (currentFocus === 'berry') {
    const rawBerryStr = prod.dailyBerryStrength || 0;
    const isHBAura = prod.hasHB && getHBMode() === 'team';
    const berryStr = isHBAura ? Math.round(rawBerryStr * 1.221) : rawBerryStr;
    return {
      value: berryStr,
      unit: 'Str',
      display: isHBAura ? `${Math.round(rawBerryStr).toLocaleString()} Berry Str/d (${renderIcon('star', { size: 12, className: 'w-3 h-3 icon-purple' })} ${Math.round(berryStr).toLocaleString()} Pace)` : `${Math.round(berryStr).toLocaleString()} Berry Str/d`,
      label: `${Math.round(berryStr).toLocaleString()} Str`
    };
  }

  // 3. SKILL SPECIALISTS FOCUS
  if (currentFocus === 'skill') {
    // A. Charge Strength
    if (skillSubMode === 'strength') {
      const skStr = prod.dailySkillStrength || 0;
      return {
        value: skStr,
        unit: 'Skill Str',
        display: `+${Math.round(skStr).toLocaleString()} Str/d`,
        label: `+${Math.round(skStr).toLocaleString()} Str`
      };
    }
    // B. Berry Burst
    if (skillSubMode === 'berry_burst') {
      const berries = prod.skillBerriesSelf || 0;
      const str = prod.skillBerryStrength || 0;
      return {
        value: str > 0 ? str : berries * 1000,
        unit: 'Berries/d',
        display: `+${berries.toFixed(1)} Berries/d (+${Math.round(str).toLocaleString()} Str)`,
        label: `+${berries.toFixed(1)} Berries`
      };
    }
    // C. Berry Zone
    if (skillSubMode === 'berry_zone') {
      const zoneStr = prod.dailySkillStrength || 0;
      return {
        value: zoneStr,
        unit: 'Zone Str',
        display: `+${Math.round(zoneStr).toLocaleString()} Zone Str/d`,
        label: `+${Math.round(zoneStr).toLocaleString()} Str`
      };
    }
    // D. Team Energy (E4E)
    if (skillSubMode === 'team_energy') {
      const procs = Number(prod.expectedSkills) || 0;
      let energy = 0;
      if (Array.isArray(prod.skillYields)) {
        prod.skillYields.forEach(y => {
          if (y.type === 'energy') energy += (y.dailyYield || 0);
        });
      }
      if (energyRankMode === 'pace') {
        const hours = procs > 0 ? (24 / procs) : Infinity;
        return {
          value: procs,
          unit: 'Procs/d',
          display: `${procs.toFixed(2)} Procs/d (~every ${formatHoursMinutes(hours)})`,
          label: `${procs.toFixed(2)} Procs`
        };
      }
      return {
        value: energy,
        unit: 'Energy/d',
        display: `+${energy.toFixed(1)} Team Energy/d`,
        label: `+${energy.toFixed(1)} Energy`
      };
    }
    // E. Self Energy
    if (skillSubMode === 'self_energy') {
      let energy = 0;
      if (Array.isArray(prod.skillYields)) {
        prod.skillYields.forEach(y => {
          if (y.type === 'energy') energy += (y.dailyYield || 0);
        });
      }
      return {
        value: energy,
        unit: 'Energy/d',
        display: `+${energy.toFixed(1)} Energy/d (Uptime ~100%)`,
        label: `+${energy.toFixed(1)} Energy`
      };
    }
    // F. Pot Expansion
    if (skillSubMode === 'cooking_pot') {
      let pot = 0;
      if (Array.isArray(prod.skillYields)) {
        prod.skillYields.forEach(y => {
          if (y.type === 'pot_expansion' || y.type === 'pot_size' || (y.name && y.name.includes('Pot')) || (y.formatted && y.formatted.includes('Pot'))) {
            pot += (y.dailyYield || 0);
          }
        });
      }
      return {
        value: pot,
        unit: 'Pot/d',
        display: `+${pot.toFixed(1)} Pot/d`,
        label: `+${pot.toFixed(1)} Pot`
      };
    }
    // G. Tasty Crit Chance
    if (skillSubMode === 'tasty_crit') {
      let crit = 0;
      if (Array.isArray(prod.skillYields)) {
        prod.skillYields.forEach(y => {
          if (y.type === 'tasty_chance' || (y.name && (y.name.includes('Tasty') || y.name.includes('Crit'))) || (y.formatted && (y.formatted.includes('Crit') || y.formatted.includes('Tasty')))) {
            crit += (y.dailyYield || 0);
          }
        });
      }
      return {
        value: crit,
        unit: '% Crit/d',
        display: `+${crit.toFixed(1)}% Crit/d`,
        label: `+${crit.toFixed(1)}% Crit`
      };
    }
    // H. Skill Ingredients
    if (skillSubMode === 'skill_ingredients') {
      let ings = 0;
      if (Array.isArray(prod.skillYields)) {
        prod.skillYields.forEach(y => {
          if (y.type === 'ingredients') ings += (y.dailyYield || 0);
        });
      }
      return {
        value: ings,
        unit: 'Ings/d',
        display: `+${ings.toFixed(1)} Bonus Ings/d`,
        label: `+${ings.toFixed(1)} Ings`
      };
    }
    // I. Extra Helps
    if (skillSubMode === 'extra_helps') {
      let helps = 0;
      if (Array.isArray(prod.skillYields)) {
        prod.skillYields.forEach(y => {
          const fmt = y.formatted || '';
          const yName = (y.name || '').toLowerCase();
          const isHelpProc = (y.type === 'item_proc' || y.type === 'item_proc_items')
            && (yName.includes('help') || (!fmt.includes('Pot') && !fmt.includes('Berry Juice') && !fmt.includes('Candy') && !fmt.includes('Crit') && !fmt.includes('Tasty')));
          if (isHelpProc) helps += (y.dailyYield || 0);
        });
      }
      return {
        value: helps,
        unit: 'Helps/d',
        display: `+${helps.toFixed(1)} Extra Helps/d`,
        label: `+${helps.toFixed(1)} Helps`
      };
    }
    // J. Dream Shards
    if (skillSubMode === 'dream_shards') {
      let shards = 0;
      if (Array.isArray(prod.skillYields)) {
        prod.skillYields.forEach(y => {
          if (y.type === 'dream_shards') shards += (y.dailyYield || 0);
        });
      }
      return {
        value: shards,
        unit: 'Shards/d',
        display: `+${Math.round(shards).toLocaleString()} Shards/d`,
        label: `+${Math.round(shards).toLocaleString()}`
      };
    }
    // Default Procs
    const procs = Number(prod.expectedSkills) || 0;
    return {
      value: procs,
      unit: 'Procs/d',
      display: `${procs.toFixed(2)} Procs/d`,
      label: `${procs.toFixed(2)} Procs`
    };
  }

  // 4. TOTAL STRENGTH (ALL FACTORS)
  const totalStr = prod.totalStrength || 0;
  return {
    value: totalStr,
    unit: 'Str',
    display: `${Math.round(totalStr).toLocaleString()} Str/d`,
    label: `${Math.round(totalStr).toLocaleString()} Str`
  };
}

// ============================================================================
// 6. SUBSKILL SEED & MAIN SKILL SEED UPGRADE OPPORTUNITIES (DYNAMIC UNITS)
// ============================================================================
export function getSubskillSeedOpportunity(mon, targetLevel) {
  let subskills = [];
  try {
    subskills = typeof mon.Subskills === 'string' ? JSON.parse(mon.Subskills) : (mon.Subskills || []);
  } catch (e) {
    subskills = [];
  }

  const allNames = subskills.map(s => s.name);
  const unlocked = subskills.filter(s => {
    const raw = parseInt(s.level) || 0;
    const eff = raw === 75 ? 70 : (raw === 100 ? 80 : raw);
    return eff <= targetLevel || raw <= targetLevel;
  }).map(s => s.name);

  // 1. Skill Trigger S -> Skill Trigger M
  if (unlocked.includes('Skill Trigger S') && !allNames.includes('Skill Trigger M')) {
    return { from: 'STS', to: 'STM', type: 'trigger', label: 'Sub Seed: Upgrade STS → STM (+18% Triggers)', short: 'STS → STM (+18%)' };
  }
  // 2. Ingredient Finder S -> Ingredient Finder M
  if (unlocked.includes('Ingredient Finder S') && !allNames.includes('Ingredient Finder M')) {
    return { from: 'IFS', to: 'IFM', type: 'ingredient', label: 'Sub Seed: Upgrade IFS → IFM (+18% Ing Rate)', short: 'IFS → IFM (+18%)' };
  }
  // 3. Helping Speed S -> Helping Speed M
  if (unlocked.includes('Helping Speed S') && !allNames.includes('Helping Speed M')) {
    return { from: 'HSS', to: 'HSM', type: 'speed', label: 'Sub Seed: Upgrade HSS → HSM (+7% Speed)', short: 'HSS → HSM (+7%)' };
  }
  // 4. Inventory Up S/M -> Inventory Up L
  if (unlocked.includes('Inventory Up M') && !allNames.includes('Inventory Up L')) {
    return { from: 'InvM', to: 'InvL', type: 'inventory', label: 'Sub Seed: Upgrade InvM → InvL (+6 Inv)', short: 'InvM → InvL (+6)' };
  }
  if (unlocked.includes('Inventory Up S') && !allNames.includes('Inventory Up M')) {
    return { from: 'InvS', to: 'InvM', type: 'inventory', label: 'Sub Seed: Upgrade InvS → InvM (+6 Inv)', short: 'InvS → InvM (+6)' };
  }
  // 5. Skill Level Up S -> Skill Level Up M
  if (unlocked.includes('Skill Level Up S') && !allNames.includes('Skill Level Up M')) {
    return { from: 'SLUS', to: 'SLUM', type: 'skill_level', label: 'Sub Seed: Upgrade SLUS → SLUM (+1 Skill Lv)', short: 'SLUS → SLUM (+1 Lv)' };
  }

  return null;
}

export function getSubskillSeedROI(mon, targetLevel, curFocus, curIng, skillMode, islandContext = null) {
  const opp = getSubskillSeedOpportunity(mon, targetLevel);
  if (!opp) return null;

  const baseSim = simulateMonAtLevel(mon, targetLevel, 0, islandContext);
  const baseMetric = extractFocusMetric(baseSim, curFocus, curIng, skillMode);

  let subskills = [];
  try {
    subskills = typeof mon.Subskills === 'string' ? JSON.parse(mon.Subskills) : (mon.Subskills || []);
  } catch (e) {
    subskills = [];
  }

  const fromName = opp.from === 'IFS' ? 'Ingredient Finder S'
    : (opp.from === 'STS' ? 'Skill Trigger S'
      : (opp.from === 'HSS' ? 'Helping Speed S'
        : (opp.from === 'InvM' ? 'Inventory Up M'
          : (opp.from === 'InvS' ? 'Inventory Up S' : 'Skill Level Up S'))));

  const toName = opp.to === 'IFM' ? 'Ingredient Finder M'
    : (opp.to === 'STM' ? 'Skill Trigger M'
      : (opp.to === 'HSM' ? 'Helping Speed M'
        : (opp.to === 'InvL' ? 'Inventory Up L'
          : (opp.to === 'InvM' ? 'Inventory Up M' : 'Skill Level Up M'))));

  const upgradedSubs = subskills.map(s => s.name === fromName ? { ...s, name: toName } : s);
  const upgradedMon = { ...mon, Subskills: upgradedSubs };

  const upSim = simulateMonAtLevel(upgradedMon, targetLevel, 0, islandContext);
  const upMetric = extractFocusMetric(upSim, curFocus, curIng, skillMode);

  const delta = Math.max(0, upMetric.value - baseMetric.value);

  // If in ingredient focus mode and delta is 0, check if general ingredient output gained
  if (curFocus === 'ingredient' && delta <= 0.05) {
    return null;
  }

  const formattedDelta = delta >= 100 ? Math.round(delta).toLocaleString() : delta.toFixed(1);

  return {
    ...opp,
    delta,
    short: delta > 0 ? `${opp.from}→${opp.to}: +${formattedDelta} ${upMetric.unit}` : opp.short,
    label: `Sub Seed: Upgrade ${opp.from} → ${opp.to} (+${formattedDelta} ${upMetric.unit})`
  };
}

export function getMainSkillSeedROI(mon, evalLvl, curFocus, curIng, skillMode, islandContext = null) {
  // Always simulate actual owned seeds (overrideMaxSkill = false) so Main Skill Seed ROI works even when global Max Seeds is ON
  const simBase = simulateMonAtLevel(mon, evalLvl, 0, islandContext, false);
  if (!simBase || simBase.error) return null;
  const currentSkillLvl = simBase.unboostedSkillLevel || simBase.skillLevel || 1;
  const maxSkillLvl = simBase.maxSkillLevel || 6;
  const seedsNeeded = Math.max(0, maxSkillLvl - currentSkillLvl);

  if (seedsNeeded <= 0) return null;

  const simWithSeeds = simulateMonAtLevel(mon, evalLvl, seedsNeeded, islandContext, false);
  if (!simWithSeeds || simWithSeeds.error) return null;
  const simCurrent = simBase;

  // 1. INGREDIENT FOCUS: Strictly in target ingredient units (+Ing/d per Seed)
  if (curFocus === 'ingredient') {
    const baseMetric = extractFocusMetric(simCurrent, 'ingredient', curIng);
    const seedMetric = extractFocusMetric(simWithSeeds, 'ingredient', curIng);
    const deltaIng = Math.max(0, seedMetric.value - baseMetric.value);
    const gainPerSeed = deltaIng / seedsNeeded;

    if (gainPerSeed <= 0.05) return null; // No ingredient gain from skill seeds

    const unit = curIng === 'ALL' ? 'Ing' : curIng;
    return {
      seedsNeeded,
      currentSkillLvl,
      maxSkillLvl,
      gainPerSeed,
      gainType: 'Ingredient',
      label: `Main Seed: +${gainPerSeed.toFixed(1)} ${unit}/Seed (Lv. ${currentSkillLvl} → ${maxSkillLvl})`,
      short: `+${gainPerSeed.toFixed(1)} ${unit}/Seed`
    };
  }

  // 2. SKILL FOCUS: Strict category units
  if (curFocus === 'skill') {
    if (skillMode === 'cooking_pot') {
      const potBase = extractFocusMetric(simCurrent, 'skill', 'ALL', 'cooking_pot').value;
      const potSeed = extractFocusMetric(simWithSeeds, 'skill', 'ALL', 'cooking_pot').value;
      const delta = Math.max(0, potSeed - potBase);
      const gainPerSeed = delta / seedsNeeded;
      if (gainPerSeed <= 0.05) return null;
      return {
        seedsNeeded, currentSkillLvl, maxSkillLvl, gainPerSeed, gainType: 'Pot',
        label: `Main Seed: +${gainPerSeed.toFixed(1)} Pot/Seed (Lv. ${currentSkillLvl} → ${maxSkillLvl})`,
        short: `+${gainPerSeed.toFixed(1)} Pot/Seed`
      };
    }

    if (skillMode === 'tasty_crit') {
      const critBase = extractFocusMetric(simCurrent, 'skill', 'ALL', 'tasty_crit').value;
      const critSeed = extractFocusMetric(simWithSeeds, 'skill', 'ALL', 'tasty_crit').value;
      const delta = Math.max(0, critSeed - critBase);
      const gainPerSeed = delta / seedsNeeded;
      if (gainPerSeed <= 0.05) return null;
      return {
        seedsNeeded, currentSkillLvl, maxSkillLvl, gainPerSeed, gainType: 'Crit',
        label: `Main Seed: +${gainPerSeed.toFixed(1)}% Crit/Seed (Lv. ${currentSkillLvl} → ${maxSkillLvl})`,
        short: `+${gainPerSeed.toFixed(1)}% Crit/Seed`
      };
    }

    if (skillMode === 'skill_ingredients') {
      const baseMetric = extractFocusMetric(simCurrent, 'skill', 'ALL', 'skill_ingredients');
      const seedMetric = extractFocusMetric(simWithSeeds, 'skill', 'ALL', 'skill_ingredients');
      const delta = Math.max(0, seedMetric.value - baseMetric.value);
      const gainPerSeed = delta / seedsNeeded;
      if (gainPerSeed <= 0.05) return null;
      return {
        seedsNeeded, currentSkillLvl, maxSkillLvl, gainPerSeed, gainType: 'Ingredient',
        label: `Main Seed: +${gainPerSeed.toFixed(1)} Ing/Seed (Lv. ${currentSkillLvl} → ${maxSkillLvl})`,
        short: `+${gainPerSeed.toFixed(1)} Ing/Seed`
      };
    }

    if (skillMode === 'team_energy' || skillMode === 'self_energy') {
      const eBase = (simCurrent.skillYields || []).filter(y => y.type === 'energy').reduce((s, y) => s + (y.dailyYield || 0), 0);
      const eSeed = (simWithSeeds.skillYields || []).filter(y => y.type === 'energy').reduce((s, y) => s + (y.dailyYield || 0), 0);
      const delta = Math.max(0, eSeed - eBase);
      const gainPerSeed = delta / seedsNeeded;
      if (gainPerSeed <= 0.05) return null;
      return {
        seedsNeeded, currentSkillLvl, maxSkillLvl, gainPerSeed, gainType: 'Energy',
        label: `Main Seed: +${gainPerSeed.toFixed(1)} Energy/Seed (Lv. ${currentSkillLvl} → ${maxSkillLvl})`,
        short: `+${gainPerSeed.toFixed(1)} Energy/Seed`
      };
    }

    if (skillMode === 'extra_helps') {
      const isHelpItem = (y) => {
        const fmt = y.formatted || '';
        const yName = (y.name || '').toLowerCase();
        return (y.type === 'item_proc' || y.type === 'item_proc_items')
          && (yName.includes('help') || (!fmt.includes('Pot') && !fmt.includes('Berry Juice') && !fmt.includes('Candy') && !fmt.includes('Crit') && !fmt.includes('Tasty')));
      };
      const hBase = (simCurrent.skillYields || []).filter(isHelpItem).reduce((s, y) => s + (y.dailyYield || 0), 0);
      const hSeed = (simWithSeeds.skillYields || []).filter(isHelpItem).reduce((s, y) => s + (y.dailyYield || 0), 0);
      const delta = Math.max(0, hSeed - hBase);
      const gainPerSeed = delta / seedsNeeded;
      if (gainPerSeed <= 0.05) return null;
      return {
        seedsNeeded, currentSkillLvl, maxSkillLvl, gainPerSeed, gainType: 'Helps',
        label: `Main Seed: +${gainPerSeed.toFixed(1)} Helps/Seed (Lv. ${currentSkillLvl} → ${maxSkillLvl})`,
        short: `+${gainPerSeed.toFixed(1)} Helps/Seed`
      };
    }

    if (skillMode === 'dream_shards') {
      const sBase = (simCurrent.skillYields || []).filter(y => y.type === 'dream_shards').reduce((s, y) => s + (y.dailyYield || 0), 0);
      const sSeed = (simWithSeeds.skillYields || []).filter(y => y.type === 'dream_shards').reduce((s, y) => s + (y.dailyYield || 0), 0);
      const delta = Math.max(0, sSeed - sBase);
      const gainPerSeed = delta / seedsNeeded;
      if (gainPerSeed <= 1) return null;
      return {
        seedsNeeded, currentSkillLvl, maxSkillLvl, gainPerSeed, gainType: 'Shards',
        label: `Main Seed: +${Math.round(gainPerSeed).toLocaleString()} Shards/Seed (Lv. ${currentSkillLvl} → ${maxSkillLvl})`,
        short: `+${Math.round(gainPerSeed).toLocaleString()} Shards/Seed`
      };
    }

    if (skillMode === 'berry_burst') {
      const bBase = simCurrent.skillBerriesSelf || 0;
      const bSeed = simWithSeeds.skillBerriesSelf || 0;
      const delta = Math.max(0, bSeed - bBase);
      const gainPerSeed = delta / seedsNeeded;
      if (gainPerSeed <= 0.05) return null;
      return {
        seedsNeeded, currentSkillLvl, maxSkillLvl, gainPerSeed, gainType: 'Berries',
        label: `Main Seed: +${gainPerSeed.toFixed(1)} Berries/Seed (Lv. ${currentSkillLvl} → ${maxSkillLvl})`,
        short: `+${gainPerSeed.toFixed(1)} Berries/Seed`
      };
    }

    // Default Procs or Strength
    const deltaStr = Math.max(0, (simWithSeeds.dailySkillStrength || simWithSeeds.totalStrength || 0) - (simCurrent.dailySkillStrength || simCurrent.totalStrength || 0));
    const gainPerSeed = deltaStr / seedsNeeded;
    if (gainPerSeed <= 10) return null;
    return {
      seedsNeeded, currentSkillLvl, maxSkillLvl, gainPerSeed, gainType: 'Strength',
      label: `Main Seed: +${Math.round(gainPerSeed).toLocaleString()} Str/Seed (Lv. ${currentSkillLvl} → ${maxSkillLvl})`,
      short: `+${Math.round(gainPerSeed).toLocaleString()} Str/Seed`
    };
  }

  // 3. GENERAL / TOTAL STRENGTH
  const deltaStr = Math.max(0, (simWithSeeds.totalStrength || 0) - (simCurrent.totalStrength || 0));
  const gainPerSeed = deltaStr / seedsNeeded;
  if (gainPerSeed <= 10) return null;
  return {
    seedsNeeded, currentSkillLvl, maxSkillLvl, gainPerSeed, gainType: 'Strength',
    label: `Main Seed: +${Math.round(gainPerSeed).toLocaleString()} Str/Seed (Lv. ${currentSkillLvl} → ${maxSkillLvl})`,
    short: `+${Math.round(gainPerSeed).toLocaleString()} Str/Seed`
  };
}

// ============================================================================
// 7. CANDY COST & LIVE BAG INVENTORY BINDING
// ============================================================================
export function evaluateCandyReadiness(mon, stats, curLvl, targetLvl) {
  const species = mon.Pokemon || mon.name || mon.species;
  const nature = resolveEffectiveNature(mon.Nature || 'Hardy', isMonMinted(mon));
  const costInfo = calculateLevelingCosts(curLvl, targetLvl, species, nature);
  const candiesNeeded = costInfo.candiesNeeded;
  const dreamShardsNeeded = costInfo.dreamShardsNeeded;
  const expTier = costInfo.expTier;
  const expNatureMod = costInfo.expNatureMod;
  const familyId = getFamilyIdFromSpecies(species);
  const berryKey = (stats?.berry || '').toLowerCase();
  const monType = (stats && stats.berry && BERRY_DATA[berryKey]) ? BERRY_DATA[berryKey].type : '';

  const candyInfo = getEffectiveSpeciesCandy(familyId, monType);
  const direct = candyInfo.directSpecies || 0;
  const typeRes = candyInfo.typeReserves || 0;
  const universal = candyInfo.universalReserves || 0;
  const combined = candyInfo.combinedDedicated || 0;
  const totalAll = candyInfo.totalWithUniversal || 0;

  const basePayload = {
    candiesNeeded,
    dreamShardsNeeded,
    expTier,
    expNatureMod,
    direct,
    typeRes,
    universal,
    combined,
    totalAll
  };

  if (candiesNeeded <= 0) {
    return {
      ...basePayload,
      statusClass: 'ready',
      badgeHtml: '<span class="inv-candy-badge inv-candy-ready">Target Reached (0 needed)</span>',
      detailHtml: 'Candidate is already at or above benchmark level.'
    };
  }

  if (direct >= candiesNeeded) {
    return {
      ...basePayload,
      statusClass: 'ready',
      badgeHtml: `<span class="inv-candy-badge inv-candy-ready">Ready: ${direct.toLocaleString()} / ${candiesNeeded.toLocaleString()} Candies</span>`,
      detailHtml: `<span class="inv-candy-sub">Direct species candy fully covers cost</span>`
    };
  }

  if (combined >= candiesNeeded) {
    const typeNeeded = candiesNeeded - direct;
    return {
      ...basePayload,
      statusClass: 'type-ready',
      badgeHtml: `<span class="inv-candy-badge inv-candy-type">Type Available: ${combined.toLocaleString()} / ${candiesNeeded.toLocaleString()}</span>`,
      detailHtml: `<span class="inv-candy-sub">${direct.toLocaleString()} Direct + ${typeNeeded.toLocaleString()} ${monType} Candies</span>`
    };
  }

  if (totalAll >= candiesNeeded) {
    const shortfall = candiesNeeded - combined;
    const handyMReq = Math.ceil(shortfall / 20);
    return {
      ...basePayload,
      statusClass: 'handy-needed',
      badgeHtml: `<span class="inv-candy-badge inv-candy-handy">Shortfall: -${shortfall.toLocaleString()} Candies</span>`,
      detailHtml: `<span class="inv-candy-sub">Requires ${handyMReq} Handy M (${universal.toLocaleString()} total pool)</span>`
    };
  }

  const severeShortfall = candiesNeeded - totalAll;
  return {
    ...basePayload,
    statusClass: 'severe',
    badgeHtml: `<span class="inv-candy-badge inv-candy-severe">Shortfall: -${severeShortfall.toLocaleString()} Candies</span>`,
    detailHtml: `<span class="inv-candy-sub">Exceeds direct, type (${monType}), and wildcard pool</span>`
  };
}

// Island artwork & short labels (including Expert Mode islands)
const INV_ISLAND_ART_MAP = {
  'Greengrass Isle': 'assets/Islands/Greengrass_Isle.png',
  'Greengrass Expert': 'assets/Islands/greengrassexpert.png',
  'Cyan Beach': 'assets/Islands/Cyan_Beach.png',
  'Cyan Expert': 'assets/Islands/Cyan Beach Expert.png',
  'Taupe Hollow': 'assets/Islands/Taupe_Hollow.png',
  'Snowdrop Tundra': 'assets/Islands/Snowdrop_Tundra.png',
  'Lapis Lakeside': 'assets/Islands/Lapis_Lakeside.png',
  'Old Gold Power Plant': 'assets/Islands/Old_Gold_Power_Plant.png',
  'Amber Canyon': 'assets/Islands/Amber_Canyon.png'
};

const INV_ISLAND_SHORT_NAMES = {
  'Greengrass Isle': 'Greengrass',
  'Greengrass Expert': 'GG Expert',
  'Cyan Beach': 'Cyan',
  'Cyan Expert': 'Cyan Expert',
  'Taupe Hollow': 'Taupe',
  'Snowdrop Tundra': 'Snowdrop',
  'Lapis Lakeside': 'Lapis',
  'Old Gold Power Plant': 'OGPP',
  'Amber Canyon': 'Amber'
};

const SKILL_ROLE_ICONS = [
  { id: 'all', label: 'All Main Skills', desc: 'All 32 Main Skills (Skill & All-Specialty Pokémon)', icon: 'assets/icons/Skill Icon.webp' },
  { id: 'team_energy', label: 'Team Healers', desc: 'Energy for Everyone, Energizing Cheer, Heal Pulse, Lunar Blessing, Berry Juice, Nuzzle, Minus', icon: 'assets/icons/Sleep_Energy_Icon_S.png' },
  { id: 'strength', label: 'Charge Strength', desc: 'Charge Strength S / M, Bad Dreams, Stockpile, Aura Sphere, Psystrike', icon: 'assets/icons/120px-Sleep_Skill_Charge_Strength_S.png' },
  { id: 'berry_burst', label: 'Berry Burst', desc: 'Berry Burst, Draco Meteor, Disguise, Lunar Blessing', icon: 'assets/icons/120px-Sleep_Skill_Berry_Burst.png' },
  { id: 'berry_zone', label: 'Berry Zone', desc: 'Psystrike (Mago Berry Zone)', icon: 'assets/icons/120px-Sleep_Skill_Berry_Zone.png' },
  { id: 'cooking_pot', label: 'Pot Expansion', desc: 'Cooking Power-Up S, Minus, Mystical Fire', icon: 'assets/icons/120px-Sleep_Skill_Cooking_Power-Up_S.png' },
  { id: 'tasty_crit', label: 'Tasty Chance (Crit)', desc: 'Tasty Chance S, Mystical Fire, Bulk Up', icon: 'assets/icons/120px-Sleep_Skill_Tasty_Chance_S.png' },
  { id: 'skill_ingredients', label: 'Ingredient Skills', desc: 'Ingredient Magnet, Ingredient Draw, Hyper Cutter, Super Luck, Plus, Bulk Up, Present', icon: 'assets/icons/120px-Sleep_Skill_Ingredient_Magnet_S.png' },
  { id: 'extra_helps', label: 'Extra Helps / Boost', desc: 'Extra Helpful S, Helper Boost, Heal Pulse', icon: 'assets/icons/120px-Sleep_Skill_Extra_Helpful_S.png' },
  { id: 'dream_shards', label: 'Dream Shards', desc: 'Dream Shard Magnet S, Aura Sphere, Super Luck', icon: 'assets/icons/120px-Sleep_Skill_Dream_Shard_Magnet_S.png' },
  { id: 'self_energy', label: 'Self Energy', desc: 'Charge Energy S, Moonlight', icon: 'assets/icons/120px-Sleep_Skill_Energizing_Cheer_S.png' },
  { id: 'other', label: 'Metronome & Copy', desc: 'Metronome, Versatile, Skill Copy, Transform, Mimic', icon: 'assets/icons/120px-Sleep_Skill_Metronome.png' }
];

function resolveSelectedBerryIslandMeta() {
  const isAllBerries = optBerryIsland === 'ALL_BERRIES';
  const islandName = isAllBerries ? currentIsland : (optBerryIsland === 'current' ? currentIsland : optBerryIsland);
  const info = ISLAND_DB[islandName] || ISLAND_DB['Greengrass Isle'];
  const capTitle = (s) => s ? (s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()) : '';
  let favoredBerries = [];
  if (isAllBerries) {
    favoredBerries = Object.keys(BERRY_DATA || {}).map(capTitle);
  } else if (info && info.type === 'fixed' && Array.isArray(info.berries)) {
    favoredBerries = [...info.berries];
  } else if (info && info.expertBonus) {
    const exp = typeof getExpertSettings === 'function' ? getExpertSettings() : null;
    const expList = [exp?.mainBerry, ...(exp?.subBerries || [])].filter(Boolean);
    favoredBerries = expList.length > 0 ? expList : (Array.isArray(info.berries) ? [...info.berries] : getActiveFavoriteBerries());
  } else {
    favoredBerries = getActiveFavoriteBerries();
  }
  const favLower = favoredBerries.map(b => b.toLowerCase());
  const filtLower = (optBerryFilter || 'ALL').toLowerCase();
  const activeBerries = (optBerryFilter !== 'ALL' && favLower.includes(filtLower))
    ? [favoredBerries[favLower.indexOf(filtLower)]]
    : favoredBerries;
  const activeBerriesLower = activeBerries.map(b => b.toLowerCase());
  const simIslandArg = isAllBerries
    ? (optBerryFilter !== 'ALL' ? `BERRY:${activeBerries[0]}` : 'current')
    : optBerryIsland;
  return {
    isAllBerries,
    islandName,
    isExpert: Boolean(info && info.expertBonus),
    favoredBerries,
    activeBerries,
    activeBerriesLower,
    simIslandArg
  };
}

// ============================================================================
// 8. MAIN RENDER FUNCTION: UNIFIED OPTIMIZER TAB (BOX-GAP & CONTENDER ENGINE)
// ============================================================================
export function renderInvestmentSeedTab() {
  const container = document.getElementById('investment-seed-container');
  if (!container) return;

  loadOptSeedScope();
  saveInvUIPrefs();
  const currentRoster = getCurrentRoster();

  if (!currentRoster || currentRoster.length === 0) {
    container.innerHTML = `
      <div class="inv-empty-card">
        <p>No Pokémon roster found. Upload or save your roster to run the Investment &amp; Seed Optimizer.</p>
      </div>
    `;
    return;
  }

  const berryMeta = resolveSelectedBerryIslandMeta();
  const simIslandArg = optFocus === 'berry' ? berryMeta.simIslandArg : 'current';

  // Quick box-gap scan for Ingredients (used for amber gap dots on icon strip & All-mode summary)
  const ingBestMap = {};
  ALL_INGREDIENTS.forEach(ing => { ingBestMap[ing.name] = 0; });
  const overallCurrentStrList = [];

  currentRoster.forEach(m => {
    const s = getPokemonStats(m.Pokemon || m.name || m.species);
    if (!s) return;
    const curLvl = Math.max(1, parseInt(m.Level) || 30);
    const prod = simulateMonAtLevel(m, curLvl, 0, simIslandArg);
    const totStr = Number(prod.totalStrength || 0);
    overallCurrentStrList.push({ mon: m, stats: s, curLvl, totalStrength: totStr, prod });
    if (optFocus === 'ingredient' || optFocus === 'strength') {
      ALL_INGREDIENTS.forEach(ing => {
        if (doesMonProduceIngredient(m, s, ing.name, prod)) {
          const val = extractFocusMetric(prod, 'ingredient', ing.name, 'all', 'energy').value;
          if (val > ingBestMap[ing.name]) ingBestMap[ing.name] = val;
        }
      });
    }
  });
  overallCurrentStrList.sort((a, b) => b.totalStrength - a.totalStrength);
  const boxTop5Anchor = overallCurrentStrList[Math.min(4, Math.max(0, overallCurrentStrList.length - 1))] || null;
  const boxTop5Floor = boxTop5Anchor ? boxTop5Anchor.totalStrength : 0;

  // 1. Identify Current Box Leader strictly within active focus / island-berry / ingredient / skill role
  let boxLeader = null;
  let maxLeaderMetric = -1;
  const skillRoleLeaders = {}; // Per-skill-category Box #1 leaders when Focus: Skills -> All Main Skills

  currentRoster.forEach(m => {
    const s = getPokemonStats(m.Pokemon || m.name || m.species);
    if (!s) return;
    const curLvl = Math.max(1, parseInt(m.Level) || 30);
    const prod = simulateMonAtLevel(m, curLvl, 0, simIslandArg);

    if (optFocus === 'ingredient' && optIngredient !== 'ALL') {
      if (!doesMonProduceIngredient(m, s, optIngredient, prod)) return;
    }
    if (optFocus === 'berry') {
      const mBerry = (s.berry || '').toLowerCase();
      if (!berryMeta.activeBerriesLower.includes(mBerry)) return;
    }
    if (optFocus === 'skill' && optSkillSubMode !== 'all') {
      if (!isMonMatchingSkillSubMode(m, s, prod, optSkillSubMode)) return;
    }

    const metric = extractFocusMetric(prod, optFocus, optIngredient, optSkillSubMode, optEnergyRanking);
    if (metric.value > maxLeaderMetric) {
      maxLeaderMetric = metric.value;
      boxLeader = { mon: m, stats: s, metric, prod, curLvl };
    }
    if (optFocus === 'skill' && optSkillSubMode === 'all') {
      const roleKey = getSkillSubModeForMon(m, s, prod);
      if (!skillRoleLeaders[roleKey] || metric.value > skillRoleLeaders[roleKey].metric.value) {
        skillRoleLeaders[roleKey] = { mon: m, stats: s, metric, prod, curLvl };
      }
    }
  });

  const defaultLeaderSprite = boxLeader ? getSpriteFromMonData(boxLeader.mon) : 'assets/pokemon/default.png';
  const baseBenchmarkAnchorVal = optFocus === 'strength'
    ? boxTop5Floor
    : (boxLeader ? boxLeader.metric.value : 0);

  // 2. Evaluate candidates & classify into Worth Investing / Low-Gain / Outclassed (+ Skills 2-Stage)
  let evaluated = [];

  currentRoster.forEach((mon, idx) => {
    const stats = getPokemonStats(mon.Pokemon || mon.name || mon.species);
    if (!stats) return;

    const curLvl = Math.max(1, parseInt(mon.Level) || 30);
    const simCurrent = simulateMonAtLevel(mon, curLvl, 0, simIslandArg);

    if (optFocus === 'ingredient' && optIngredient !== 'ALL') {
      if (!doesMonProduceIngredient(mon, stats, optIngredient, simCurrent)) return;
    }
    if (optFocus === 'berry') {
      const mBerry = (stats.berry || '').toLowerCase();
      if (!berryMeta.activeBerriesLower.includes(mBerry)) return;
    }
    if (optFocus === 'skill' && optSkillSubMode !== 'all') {
      if (!isMonMatchingSkillSubMode(mon, stats, simCurrent, optSkillSubMode)) return;
    }

    const capInfo = getOptimalBenchmarkCap(mon, stats, optFocus, optIngredient);
    const targetLvl = capInfo.targetLevel;
    const simTarget = simulateMonAtLevel(mon, targetLvl, 0, simIslandArg);

    const currentMetric = extractFocusMetric(simCurrent, optFocus, optIngredient, optSkillSubMode, optEnergyRanking);
    const targetMetric = extractFocusMetric(simTarget, optFocus, optIngredient, optSkillSubMode, optEnergyRanking);

    if (optFocus === 'skill' && optSkillSubMode !== 'all' && currentMetric.value <= 0 && targetMetric.value <= 0) {
      return;
    }

    const deltaVal = Math.max(0, targetMetric.value - currentMetric.value);
    const deltaPct = currentMetric.value > 0 ? ((deltaVal / currentMetric.value) * 100) : (targetMetric.value > 0 ? 100 : 0);

    const effLeader = (optFocus === 'skill' && optSkillSubMode === 'all')
      ? (skillRoleLeaders[getSkillSubModeForMon(mon, stats, simCurrent)] || boxLeader)
      : boxLeader;
    const effLeaderSprite = effLeader ? getSpriteFromMonData(effLeader.mon) : defaultLeaderSprite;
    const effBenchmarkAnchorVal = (optFocus === 'skill' && optSkillSubMode === 'all')
      ? (effLeader ? effLeader.metric.value : 0)
      : baseBenchmarkAnchorVal;

    let leaderCurrentMetricVal = effLeader ? effLeader.metric.value : 0;
    let leaderRaisedMetricVal = leaderCurrentMetricVal;
    if (effLeader && effLeader.curLvl < targetLvl) {
      const simLeaderRaised = simulateMonAtLevel(effLeader.mon, targetLvl, 0, simIslandArg);
      leaderRaisedMetricVal = extractFocusMetric(simLeaderRaised, optFocus, optIngredient, optSkillSubMode, optEnergyRanking).value;
    }

    const isCurrentLeader = effLeader && (effLeader.mon.id === mon.id || (effLeader.mon.Pokemon === mon.Pokemon && effLeader.curLvl === curLvl && effLeader.mon.Nickname === mon.Nickname));
    const overtakesRaised = targetMetric.value > leaderRaisedMetricVal;
    const candyEval = evaluateCandyReadiness(mon, stats, curLvl, targetLvl);
    const subSeed = getSubskillSeedROI(mon, targetLvl, optFocus, optIngredient, optSkillSubMode, simIslandArg);
    const mainSeed = getMainSkillSeedROI(mon, targetLvl, optFocus, optIngredient, optSkillSubMode, simIslandArg);
    const candyCost = Math.max(1, candyEval.candiesNeeded);
    const roiScore = deltaVal / candyCost;

    // For Skills Mode Option A: only project Max Seeds potential when Scope is '+ Max Seeds'
    let projectedSkillMaxVal = targetMetric.value;
    if (optFocus === 'skill' && optSeedScope === 'with_seeds' && mainSeed && mainSeed.seedsNeeded > 0) {
      const simMaxSeed = simulateMonAtLevel(mon, targetLvl, mainSeed.seedsNeeded, simIslandArg, false);
      projectedSkillMaxVal = Math.max(targetMetric.value, extractFocusMetric(simMaxSeed, 'skill', optIngredient, optSkillSubMode, optEnergyRanking).value);
    }

    // Strict Contender (75% of Leader / Gap Filler) & Substantial Gain Gates
    const effectiveTargetVal = (optFocus === 'skill' && optSeedScope === 'with_seeds') ? projectedSkillMaxVal : targetMetric.value;
    const isBoxGap = (optFocus === 'ingredient' && optIngredient !== 'ALL' && leaderCurrentMetricVal < 35)
      || (optFocus === 'berry' && leaderCurrentMetricVal < 25000)
      || (optFocus === 'skill' && leaderCurrentMetricVal <= 0);
    const pctOfAnchor = effBenchmarkAnchorVal > 0 ? (effectiveTargetVal / effBenchmarkAnchorVal) : 1;
    const passesContender = isBoxGap || isCurrentLeader || pctOfAnchor >= 0.75;

    let passesSubstantial = false;
    let skillStage = null; // 'seed_now' | 'level_first' | null
    if (optFocus === 'ingredient') {
      passesSubstantial = (deltaPct >= 15 && deltaVal >= 10) || (currentMetric.value === 0 && targetMetric.value >= 25);
    } else if (optFocus === 'berry') {
      passesSubstantial = deltaPct >= 15;
    } else if (optFocus === 'strength') {
      passesSubstantial = deltaPct >= 15;
    } else if (optFocus === 'skill') {
      const needsLevel = deltaPct >= 15 && candyEval.candiesNeeded > 0;
      const needsSeeds = optSeedScope === 'with_seeds' && Boolean(mainSeed && mainSeed.seedsNeeded > 0 && mainSeed.gainPerSeed > 0);
      if (needsLevel) {
        passesSubstantial = true;
        skillStage = 'level_first';
      } else if (needsSeeds) {
        passesSubstantial = true;
        skillStage = 'seed_now';
      }
    }

    let bucket = 'worth';
    if (!passesContender) {
      bucket = 'outclassed';
    } else if (!passesSubstantial) {
      bucket = 'low_gain';
    }

    const leaderSubsRaw = (() => {
      if (!effLeader?.mon?.Subskills) return [];
      try {
        const arr = typeof effLeader.mon.Subskills === 'string' ? JSON.parse(effLeader.mon.Subskills) : effLeader.mon.Subskills;
        return Array.isArray(arr)
          ? arr.filter(s => s && s.name && (parseInt(s.level) || 10) <= (effLeader.curLvl || 30)).slice(0, 3).map(s => SUBSKILL_ABBREVS[s.name] || s.name)
          : [];
      } catch (e) { return []; }
    })();

    evaluated.push({
      idx, mon, stats, curLvl, targetLvl, capInfo,
      simCurrent, simTarget, currentMetric, targetMetric,
      deltaVal, deltaPct, isCurrentLeader, overtakesRaised,
      leaderCurrentMetricVal, leaderRaisedMetricVal,
      boxLeaderMon: effLeader ? effLeader.mon : null,
      boxLeaderStats: effLeader ? effLeader.stats : null,
      boxLeaderName: effLeader ? (effLeader.mon.Nickname || effLeader.mon.Pokemon) : 'Leader',
      boxLeaderLevel: effLeader ? effLeader.curLvl : null,
      boxLeaderNature: effLeader?.mon?.Nature || '',
      boxLeaderTopSubs: leaderSubsRaw,
      leaderSprite: effLeaderSprite, candyEval, subSeed, mainSeed, roiScore,
      bucket, skillStage, pctOfAnchor
    });
  });

  // 3. Search & Candy-Ready filters
  if (optSearchQuery) {
    const q = optSearchQuery.toLowerCase().trim();
    evaluated = evaluated.filter(item => {
      const name = (item.mon.Pokemon || item.mon.name || '').toLowerCase();
      const nick = (item.mon.Nickname || '').toLowerCase();
      return name.includes(q) || nick.includes(q);
    });
  }
  if (optOnlyReadyCandies) {
    evaluated = evaluated.filter(item => item.candyEval.combined >= item.candyEval.candiesNeeded);
  }

  const sortFn = (a, b) => {
    if (optSortBy === 'roi') return b.roiScore - a.roiScore;
    if (optSortBy === 'delta') return b.deltaVal - a.deltaVal;
    if (optSortBy === 'output') return b.targetMetric.value - a.targetMetric.value;
    if (optSortBy === 'shortfall') return (a.candyEval.candiesNeeded - a.candyEval.combined) - (b.candyEval.candiesNeeded - b.candyEval.combined);
    if (optSortBy === 'level') return b.curLvl - a.curLvl;
    return b.roiScore - a.roiScore;
  };

  const worthList = evaluated.filter(e => e.bucket === 'worth').sort(sortFn);
  const lowGainList = evaluated.filter(e => e.bucket === 'low_gain').sort((a, b) => b.targetMetric.value - a.targetMetric.value);
  const outclassedList = evaluated.filter(e => e.bucket === 'outclassed').sort((a, b) => b.targetMetric.value - a.targetMetric.value);

  // Skills Mode Option A: split Worth Investing into Ready for Seeds Now vs Level First, Then Seed
  const skillSeedNowList = optFocus === 'skill'
    ? worthList.filter(e => e.skillStage === 'seed_now').sort((a, b) => (b.mainSeed?.gainPerSeed || 0) - (a.mainSeed?.gainPerSeed || 0))
    : [];
  const skillLevelFirstList = optFocus === 'skill'
    ? worthList.filter(e => e.skillStage === 'level_first').sort(sortFn)
    : [];

  // 4. Top 3 Quick-Action Summary Cards draw strictly from high-impact contenders (worthList)!
  const summaryPool = worthList.length > 0 ? worthList : lowGainList;
  const bestCandyCandidate = [...worthList].filter(e => e.candyEval.candiesNeeded > 0).sort((a, b) => b.roiScore - a.roiScore)[0] || null;
  const bestMainSeedCandidate = [...summaryPool].filter(e => e.mainSeed && e.mainSeed.gainPerSeed > 0).sort((a, b) => (b.mainSeed?.gainPerSeed || 0) - (a.mainSeed?.gainPerSeed || 0))[0] || null;
  const bestSubSeedCandidate = [...summaryPool].filter(e => e.subSeed && (e.subSeed.delta || 0) > 0).sort((a, b) => (b.subSeed.delta || 0) - (a.subSeed.delta || 0))[0] || null;

  const invIslandArt = INV_ISLAND_ART_MAP[currentIsland] || 'assets/Islands/Greengrass_Isle.png';
  const activeSnap = typeof getActiveSnapshot === 'function' ? getActiveSnapshot() : null;
  const activeSnapLabel = activeSnap ? (activeSnap.date || activeSnap.label || 'Bag Snapshot') : 'Live Bag';

  // Benchmark Banner (Current Box Leader or #5 Team Bar for All mode)
  let benchmarkBannerHtml = '';
  if (optFocus === 'strength' && boxTop5Anchor) {
    const gapIngs = ALL_INGREDIENTS.filter(ing => (ingBestMap[ing.name] || 0) < 35).slice(0, 6);
    benchmarkBannerHtml = `
      <div class="inv-leader-banner">
        <div class="inv-lb-left">
          <span class="inv-lb-tag">TOP-5 TEAM BAR</span>
          <strong>#5 Box Benchmark: ${Math.round(boxTop5Floor).toLocaleString()} Str/d</strong>
          <span class="inv-lb-sub">Showing upgrades reaching &ge;75% of #5 (${Math.round(boxTop5Floor * 0.75).toLocaleString()}+) with &ge;+15% gain</span>
        </div>
        ${gapIngs.length > 0 ? `
          <div class="inv-lb-gaps">
            <span class="inv-lb-gap-lbl">Ingredient Gaps (&lt;35/d):</span>
            ${gapIngs.map(g => `<button type="button" class="inv-gap-jump-icon" data-jump-ing="${g.name}" title="Jump to ${g.name} (Best: ${ingBestMap[g.name].toFixed(0)}/d)"><img src="assets/ingredients/${g.slug}.png" alt="${g.name}" /></button>`).join('')}
          </div>
        ` : ''}
      </div>
    `;
  } else if (boxLeader) {
    const scopeLabel = optFocus === 'ingredient'
      ? (optIngredient === 'ALL' ? 'All Ingredients' : optIngredient)
      : (optFocus === 'berry'
        ? (optBerryFilter !== 'ALL' ? `${optBerryFilter} Berry` : (berryMeta.isAllBerries ? 'All Berries' : `${berryMeta.islandName} (3 Berries)`))
        : (SKILL_ROLE_ICONS.find(r => r.id === optSkillSubMode)?.label || 'Skill Role'));
    benchmarkBannerHtml = `
      <div class="inv-leader-banner">
        <div class="inv-lb-left">
          <img src="${defaultLeaderSprite}" class="inv-lb-sprite" alt="" onerror="this.src='assets/pokemon/default.png'" />
          <div>
            <span class="inv-lb-tag">CURRENT #1 LEADER (${scopeLabel})</span>
            <div><strong>${boxLeader.mon.Nickname || boxLeader.mon.Pokemon}</strong> <span class="inv-lb-sub">Lv.${boxLeader.curLvl} &bull; <b>${boxLeader.metric.value.toLocaleString(undefined, { maximumFractionDigits: boxLeader.metric.value >= 100 ? 0 : 1 })} ${boxLeader.metric.unit}</b> (Contender bar &ge;75%: ${Math.round(boxLeader.metric.value * 0.75).toLocaleString()})</span></div>
          </div>
        </div>
        <div class="inv-lb-counts">
          <span class="inv-count-pill worth">${worthList.length} Worth Investing</span>
          <span class="inv-count-pill muted">${lowGainList.length} Low Gain</span>
          <span class="inv-count-pill muted">${outclassedList.length} Outclassed</span>
        </div>
      </div>
    `;
  }

  const renderTableBlock = (rows, emptyMsg) => `
    <div class="inv-table-card">
      <div class="inv-table-wrapper">
        <table class="inv-seed-table">
          <thead>
            <tr>
              <th style="width: 28%;">Pokémon &amp; Optimal Cap</th>
              <th style="width: 19%;">Current &rarr; Target (+&Delta;)</th>
              <th style="width: 19%;">vs. Box #1 (Now vs. Raised)</th>
              <th style="width: 17%;">Main / Sub Seed ROI</th>
              <th style="width: 17%;">Candy Cost vs. Bag Inventory</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length > 0 ? rows.map(renderCandidateRow).join('') : `
              <tr>
                <td colspan="5" style="text-align:center; padding: 24px; color:#64748b;">
                  ${emptyMsg}
                </td>
              </tr>
            `}
          </tbody>
        </table>
      </div>
    </div>
  `;

  let mainTablesHtml = '';
  if (optFocus === 'skill' && optSeedScope === 'with_seeds') {
    mainTablesHtml = `
      <div class="inv-stage-section-hdr seed-now">
        <span>Stage 1: Ready for Main Skill Seeds Now (${skillSeedNowList.length})</span>
        <span class="inv-stage-sub">Triggers already unlocked &bull; Ranked by highest gain per Main Skill Seed</span>
      </div>
      ${renderTableBlock(skillSeedNowList, 'No contenders currently ready for immediate Main Skill Seeds in this role.')}

      <div class="inv-stage-section-hdr level-first" style="margin-top:14px;">
        <span>Stage 2: Level First, Then Seed (${skillLevelFirstList.length})</span>
        <span class="inv-stage-sub">Unlock Lv.25 / Lv.50 trigger subskills before investing Main Skill Seeds</span>
      </div>
      ${renderTableBlock(skillLevelFirstList, 'No high-impact leveling contenders found for this skill role.')}
    `;
  } else {
    mainTablesHtml = renderTableBlock(
      worthList,
      'Your box has no high-impact upgrades meeting the &ge;75% contender and &ge;+15% substantial gain gates here. Expand Low-Gain or Outclassed below to inspect all.'
    );
  }

  // Build Visual Dashboard-style Island Berry Icons (omit when empty, matching Visual Dashboard)
  const invFavBerries = getActiveFavoriteBerries() || [];
  const invBerrySlotsHtml = invFavBerries.length > 0
    ? invFavBerries.map(b => `<img src="assets/items/${slugify(b)}berry.png" class="island-berry-icon-mini" alt="${b}" title="${b} Berry" onerror="this.onerror=null; this.src='assets/berries/${slugify(b)}.png'" />`).join('')
    : '';

  const subbarContent = optFocus !== 'strength' ? renderSubcontrolsBar(ingBestMap, berryMeta) : '';

  const html = `
    <!-- ROW 1: UNIFIED SETTINGS CONFIGURATION CARD (1:1 Visual Dashboard Parity) -->
    <div class="controls-bar dashboard-controls-bar inv-dash-controls-bar card">
      <div class="dashboard-ctrl-row-1 inv-ctrl-row-1">
        <div class="ctrl-subgroup benchmark-subgroup dash-bench-stacked">
          <span class="ctrl-row-label dash-bench-top-lbl">Benchmark Cap</span>
          <div class="toggle-group mini-toggles">
            ${[25, 30, 50, 60, 70, 80].map(cap => `<button type="button" class="toggle-btn inv-cap-pill ${optMaxLevelCap === cap ? 'active' : ''}" data-lvl-cap="${cap}">${cap}</button>`).join('')}
          </div>
        </div>

        <div class="ctrl-subgroup island-subgroup">
          <span class="ctrl-row-label">Island:</span>
          <div class="trigger-card compact-island-card island-trigger-card" onclick="window.openIslandModal('investment-seed-tab')" title="Change Active Island">
            <img class="compact-island-art active-island-art" src="${invIslandArt}" alt="Island" onerror="this.style.display='none'" />
            <div class="island-info">
              <span class="active-island-name">${currentIsland}${currentAreaBonus ? ` (+${currentAreaBonus}%)` : ''}</span>
              <div class="island-berry-slots">${invBerrySlotsHtml}</div>
            </div>
          </div>
        </div>

        <div class="ctrl-subgroup meal-subgroup">
          <span class="ctrl-row-label">Meals:</span>
          <div id="inv-meal-trigger-card" class="trigger-card compact-meal-card meal-trigger-card"
            onclick="window.openMealModal && window.openMealModal()" title="Click to plan meals (adjusts Ingredient &amp; Total Strength)">
            <div class="meal-info">
              <div id="inv-active-meal-icons" class="active-meal-icons meal-slots-icon-strip">
                <div class="meal-slot-icon-box preview-slot-1" id="inv-preview-slot-1" data-slot="1"></div>
                <div class="meal-slot-icon-box preview-slot-2" id="inv-preview-slot-2" data-slot="2"></div>
                <div class="meal-slot-icon-box preview-slot-3" id="inv-preview-slot-3" data-slot="3"></div>
              </div>
              <button type="button" class="meal-card-clear-btn"
                onclick="event.stopPropagation(); window.clearAllPlannedMeals && window.clearAllPlannedMeals();"
                title="Clear all planned meals" aria-label="Clear all planned meals">
                <svg class="meal-clear-icon" viewBox="0 0 24 24" width="13" height="13" fill="none"
                  stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div id="investment-event-banner" class="tab-event-status-banner dashboard-row1-event-card"></div>
      </div>
    </div>

    <!-- ROW 2: FOCUS, SEARCH, CANDY-READY & CLEAR SORT WORKSPACE BAR -->
    <div class="comp-workspace-bar inv-workspace-bar">
      <div class="inv-ws-top-line">
        <div class="inv-ws-focus-group">
          <span class="ctrl-row-label">Focus:</span>
          <div class="toggle-group mini-toggles inv-focus-seg">
            <button type="button" class="toggle-btn inv-focus-btn ${optFocus === 'strength' ? 'active' : ''}" data-focus="strength"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-dock-icon" alt="" /> Strength</button>
            <button type="button" class="toggle-btn inv-focus-btn ${optFocus === 'berry' ? 'active' : ''}" data-focus="berry"><img src="assets/icons/Berry Icon.webp" class="spec-badge-icon spec-berry spec-size-xs" alt="" /> Berries</button>
            <button type="button" class="toggle-btn inv-focus-btn ${optFocus === 'ingredient' ? 'active' : ''}" data-focus="ingredient"><img src="assets/icons/Ingredient Icon.webp" class="spec-badge-icon spec-ing spec-size-xs" alt="" /> Ing</button>
            <button type="button" class="toggle-btn inv-focus-btn ${optFocus === 'skill' ? 'active' : ''}" data-focus="skill"><img src="assets/icons/Skill Icon.webp" class="spec-badge-icon spec-skill spec-size-xs" alt="" /> Skills</button>
          </div>
        </div>

        <div class="inv-ws-scope-group">
          <span class="ctrl-row-label">Scope:</span>
          <div class="toggle-group mini-toggles inv-scope-seg" id="inv-seed-scope-toggle">
            <button type="button" class="toggle-btn inv-scope-btn ${optSeedScope === 'levels_only' ? 'active' : ''}" data-scope="levels_only" title="Evaluate pure candy &amp; level gains using each Pokémon's actual current Main Skill Level (no Main Skill Seeds)"><img src="assets/items/handy_candy_s.png" class="inv-scope-ico" alt="" onerror="this.style.display='none'"/> Levels Only</button>
            <button type="button" class="toggle-btn inv-scope-btn ${optSeedScope === 'with_seeds' ? 'active' : ''}" data-scope="with_seeds" title="Evaluate with Main Skill Seeds maxed to ceiling level"><img src="assets/main_skill_seed.png" class="inv-scope-ico" alt="" onerror="this.style.display='none'"/> + Max Seeds</button>
          </div>
        </div>

        <div class="inv-ws-search-group">
          <div class="inv-search-wrap inv-search-modern">
            <svg class="inv-search-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input type="text" id="inv-search-input" class="inv-input" placeholder="Search Pokémon..." value="${optSearchQuery}" />
            <button type="button" id="inv-search-clear-btn" class="inv-search-clear-x" style="display:${optSearchQuery ? 'inline-flex' : 'none'};" title="Clear search" aria-label="Clear search">&times;</button>
          </div>
          <label class="inv-ready-chip ${optOnlyReadyCandies ? 'active' : ''}" title="Show only Pokémon you already have enough candies to level up">
            <input type="checkbox" id="inv-ready-candy-toggle" ${optOnlyReadyCandies ? 'checked' : ''} />
            <img src="assets/items/handy_candy_s.png" class="inv-ready-ico" alt="" onerror="this.style.display='none'"/>
            <span>Candy-Ready</span>
          </label>
        </div>
      </div>

      ${subbarContent ? `<div class="inv-subcontrols-bar inv-compact-subbar">${subbarContent}</div>` : ''}
    </div>

    <!-- COMPACT TOP-3 SPOTLIGHT STRIP -->
    <div class="inv-summary-cards-grid inv-spotlight-strip">
      ${renderSummaryCards(bestCandyCandidate, bestMainSeedCandidate, bestSubSeedCandidate)}
    </div>

    <!-- SORT BAR (Directly below Top-3 Spotlight Pokémon, right above the table) -->
    <div class="inv-sort-bar-card card">
      <div class="inv-sort-wrap">
        <span class="ctrl-row-label">Sort:</span>
        <div id="inv-sort-pills" class="toggle-group mini-toggles">
          <button type="button" class="toggle-btn ${optSortBy === 'roi' ? 'active' : ''}" data-sort="roi" title="Best daily output gain per candy spent (highest efficiency)">Best / Candy</button>
          <button type="button" class="toggle-btn ${optSortBy === 'delta' ? 'active' : ''}" data-sort="delta" title="Largest raw daily output increase from Current to Target level">Biggest Gain</button>
          <button type="button" class="toggle-btn ${optSortBy === 'output' ? 'active' : ''}" data-sort="output" title="Highest projected daily output at Target level">Highest Target</button>
          <button type="button" class="toggle-btn ${optSortBy === 'shortfall' ? 'active' : ''}" data-sort="shortfall" title="Lowest candy cost needed to reach Target level">Fewest Candies</button>
          <button type="button" class="toggle-btn ${optSortBy === 'level' ? 'active' : ''}" data-sort="level" title="Highest current Pokémon level first">Highest Lv</button>
        </div>
      </div>
    </div>

    <!-- MAIN WORTH-INVESTING TABLE(S) -->
    ${mainTablesHtml}

    <!-- COLLAPSIBLE SECONDARY BUCKETS (Low-Gain & Outclassed) -->
    <div class="inv-secondary-buckets">
      ${lowGainList.length > 0 ? `
        <button type="button" class="inv-bucket-toggle" id="inv-toggle-low-gain">
          <span>${optShowLowGain ? 'Hide' : 'Show'} Already Optimal / Low-Gain (&lt;15% gain): <strong>${lowGainList.length}</strong></span>
          <span>${optShowLowGain ? '&#9652;' : '&#9662;'}</span>
        </button>
        ${optShowLowGain ? renderTableBlock(lowGainList, '') : ''}
      ` : ''}

      ${outclassedList.length > 0 ? `
        <button type="button" class="inv-bucket-toggle" id="inv-toggle-outclassed">
          <span>${optShowOutclassed ? 'Hide' : 'Show'} Outclassed by Box (&lt;75% of Leader): <strong>${outclassedList.length}</strong></span>
          <span>${optShowOutclassed ? '&#9652;' : '&#9662;'}</span>
        </button>
        ${optShowOutclassed ? renderTableBlock(outclassedList, '') : ''}
      ` : ''}
    </div>
  `;

  container.innerHTML = html;
  renderAllEventStatusBanners();
  if (typeof window.updateIslandTriggerCard === 'function') window.updateIslandTriggerCard();
  if (typeof window.updateMealTriggerCard === 'function') window.updateMealTriggerCard();
  if (typeof window.syncAllCompactControls === 'function') window.syncAllCompactControls();
  bindEvents(container);
}

// Context Subcontrols rendering based on active focus mode
function renderSubcontrolsBar(ingBestMap = {}, berryMeta = null) {
  // 1. INGREDIENT FOCUS: Compact Visual Dashboard-Style Trigger Pill + Anchored 5x4 Ingredient Matrix Popover
  if (optFocus === 'ingredient') {
    const isFiltered = optIngredient && optIngredient !== 'ALL';
    const selObj = isFiltered ? ALL_INGREDIENTS.find(i => i.name === optIngredient) : null;
    const trigIcon = selObj ? `assets/ingredients/${selObj.slug}.png` : 'assets/icons/Ingredient Icon.webp';
    const trigLabel = selObj ? selObj.name : 'All Ingredients';
    return `
      <div class="inv-sub-group inv-ing-subbar">
        <div class="inv-ing-trigger-anchor">
          <span class="ctrl-row-label">Ingredient:</span>
          <button type="button" id="inv-ing-picker-trigger" class="comp-ing-trigger-pill inv-skill-trigger-btn ${isFiltered ? 'filtered' : ''}" title="Open Ingredient Matrix to filter by a specific ingredient">
            <img src="${trigIcon}" class="${selObj ? 'comp-ing-trigger-img' : 'spec-badge-icon spec-ing spec-size-sm'}" alt="" onerror="this.style.display='none'"/>
            <span>${escapeHtml(trigLabel)}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          ${isFiltered ? `<button type="button" id="inv-ing-picker-clear" class="inv-skill-clear-btn" title="Show All Ingredients">&times;</button>` : ''}

          <!-- Anchored Visual Dashboard-Style 5x4 Ingredient Matrix Popover -->
          <div id="inv-ing-matrix-popover" class="inv-ing-popover-box" style="display:none;">
            <div class="inv-ing-pop-hdr">
              <span class="inv-ing-pop-title">Ingredient Matrix</span>
              <button type="button" class="inv-ing-pop-all-btn ${!isFiltered ? 'active' : ''}" data-ing="ALL">ALL</button>
            </div>
            <div class="inv-ing-pop-grid">
              ${ALL_INGREDIENTS.map(ing => {
                const best = ingBestMap[ing.name] || 0;
                const isGap = best < 35;
                const isMealIng = !!(activeMealIngredients && activeMealIngredients[ing.name]);
                return `
                  <button type="button" class="inv-ing-pop-item ${optIngredient === ing.name ? 'active' : ''} ${isGap ? 'has-gap' : ''} ${isMealIng ? 'meal-match' : ''}" data-ing="${ing.name}" title="${ing.name} (Box Best: ${best.toFixed(1)}/d${isGap ? ' — Box Gap!' : ''}${isMealIng ? ' — In Active Meal Plan' : ''})">
                    <img src="assets/ingredients/${ing.slug}.png" alt="${ing.name}" onerror="this.src='assets/items/apple.png'" />
                    ${isGap ? '<span class="inv-gap-dot" aria-hidden="true"></span>' : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // 2. BERRY FOCUS: Uses Row 1's Active Island automatically — only shows its Favored Berries + All 18 toggle
  if (optFocus === 'berry') {
    const bm = berryMeta || resolveSelectedBerryIslandMeta();
    return `
      <div class="inv-sub-group inv-berry-subbar">
        <div class="inv-icon-only-strip">
          <button type="button" class="inv-icon-btn inv-berry-chip ${optBerryFilter === 'ALL' && !bm.isAllBerries ? 'active' : ''}" data-berry="ALL" title="All ${bm.islandName} Favored Berries">
            <span class="inv-icon-all-txt">${bm.isAllBerries ? 'ALL 18' : `ALL ${bm.favoredBerries.length}`}</span>
          </button>
          ${bm.favoredBerries.map(bName => {
            const bSlug = slugify(bName);
            return `
              <button type="button" class="inv-icon-btn inv-berry-chip ${optBerryFilter === bName ? 'active' : ''}" data-berry="${bName}" title="${bName} Berry">
                <img src="assets/berries/${bSlug}.png" alt="${bName}" onerror="this.src='assets/items/${bSlug}berry.png'" />
              </button>
            `;
          }).join('')}
        </div>
        <button type="button" id="inv-all-berries-toggle" class="secondary-btn inv-all-berries-btn ${bm.isAllBerries ? 'active' : ''}" title="Toggle between ${currentIsland}'s favored berries and all 18 berry types">
          ${bm.isAllBerries ? `Use ${currentIsland} Berries` : 'All 18 Berries'}
        </button>
      </div>
    `;
  }

  // 3. SKILL FOCUS: Sleek Trigger Pill opening Visual Main Skill Picker Popup Modal
  if (optFocus === 'skill') {
    const activeRole = SKILL_ROLE_ICONS.find(r => r.id === optSkillSubMode) || SKILL_ROLE_ICONS[0];
    const isFiltered = activeRole.id !== 'all';
    const isSpecIco = activeRole.id === 'all';
    return `
      <div class="inv-sub-group inv-skill-subbar">
        <div class="inv-skill-trigger-wrap">
          <span class="ctrl-row-label">Skill Filter:</span>
          <button type="button" id="inv-skill-picker-trigger" class="comp-ing-trigger-pill inv-skill-trigger-btn ${isFiltered ? 'filtered' : ''}" title="Choose which Main Skill category to optimize">
            <img src="${activeRole.icon}" class="${isSpecIco ? 'spec-badge-icon spec-skill spec-size-sm' : 'comp-ing-trigger-img'}" alt="" onerror="this.style.display='none'"/>
            <span>${escapeHtml(activeRole.label)}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          ${isFiltered ? `<button type="button" id="inv-skill-picker-clear" class="inv-skill-clear-btn" title="Show All Main Skills">&times;</button>` : ''}
        </div>
        ${optSkillSubMode === 'team_energy' ? `
          <div class="inv-energy-toggle-wrap">
            <span class="ctrl-row-label">Rank By:</span>
            <div class="toggle-group mini-toggles">
              <button type="button" class="toggle-btn inv-energy-toggle-btn ${optEnergyRanking === 'energy' ? 'active' : ''}" data-energy-rank="energy">Team Energy/d</button>
              <button type="button" class="toggle-btn inv-energy-toggle-btn ${optEnergyRanking === 'pace' ? 'active' : ''}" data-energy-rank="pace">Trigger Pace</button>
            </div>
          </div>
        ` : ''}
      </div>

      <!-- Visual Main Skill Picker Popup Modal (All 32 Main Skills Categorized) -->
      <div id="inv-skill-picker-modal" class="modal-overlay" style="display:none; z-index:10045;">
        <div class="modal-content inv-skill-modal-box">
          <div class="inv-skill-modal-hdr">
            <div>
              <h3>Filter by Main Skill</h3>
              <p>All 32 Pok&eacute;mon Sleep Main Skills are organized below.</p>
            </div>
            <button type="button" id="inv-skill-modal-close" class="inv-skill-modal-x" aria-label="Close">&times;</button>
          </div>
          <div class="inv-skill-modal-grid">
            ${SKILL_ROLE_ICONS.map(role => {
              const isAct = optSkillSubMode === role.id;
              const isAll = role.id === 'all';
              return `
                <button type="button" class="inv-skill-modal-tile ${isAct ? 'active' : ''} ${isAll ? 'full-span' : ''}" data-skill-modal-id="${role.id}">
                  <img src="${role.icon}" class="${isAll ? 'spec-badge-icon spec-skill spec-size-md' : 'inv-skill-tile-ico'}" alt="" onerror="this.style.display='none'"/>
                  <div class="inv-skill-tile-txt">
                    <strong>${escapeHtml(role.label)}</strong>
                    <span>${escapeHtml(role.desc || '')}</span>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  return '';
}

// Compact Top-3 Spotlight Strip (Legible Bottom Metadata + Inline Icons)
function renderSummaryCards(candyMon, mainSeedMon, subSeedMon) {
  const cSprite = candyMon ? getSpriteFromMonData(candyMon.mon) : null;
  const cName = candyMon ? (candyMon.mon.Nickname || candyMon.mon.Pokemon) : 'None';
  const mSprite = mainSeedMon ? getSpriteFromMonData(mainSeedMon.mon) : null;
  const mName = mainSeedMon ? (mainSeedMon.mon.Nickname || mainSeedMon.mon.Pokemon) : 'None';
  const sSprite = subSeedMon ? getSpriteFromMonData(subSeedMon.mon) : null;
  const sName = subSeedMon ? (subSeedMon.mon.Nickname || subSeedMon.mon.Pokemon) : 'None';
  const spotGainIco = optFocus === 'ingredient'
    ? `<img src="assets/icons/Ingredient Icon.webp" class="spec-badge-icon spec-ing spec-size-xs" alt=""/>`
    : (optFocus === 'skill'
      ? `<img src="assets/icons/Skill Icon.webp" class="spec-badge-icon spec-skill spec-size-xs" alt=""/>`
      : `<img src="assets/icons/Sleep_Strength_Icon_S.png" class="inv-spot-meta-ico" alt=""/>`);

  return `
    <div class="inv-spot-pill gold-border">
      <div class="inv-spot-top">
        <span class="inv-spot-lbl"><img src="assets/items/handy_candy_s.png" class="inv-spot-ico" alt="" onerror="this.style.display='none'" /> Best Candy</span>
        ${candyMon ? `<span class="inv-spot-val">${spotGainIco} +${Math.round(candyMon.deltaVal).toLocaleString()}</span>` : ''}
      </div>
      <div class="inv-spot-body">
        ${cSprite ? `<img src="${cSprite}" class="inv-spot-sprite" alt="${escapeHtml(cName)}" onerror="this.src='assets/pokemon/default.png'"/>` : `<span class="inv-spot-empty-ico">&mdash;</span>`}
        <div class="inv-spot-info">
          <strong>${escapeHtml(cName)}</strong>
          ${candyMon
            ? `<span class="inv-spot-subline">Lv.${candyMon.curLvl}&rarr;${candyMon.targetLvl} &middot; <img src="assets/items/handy_candy_s.png" class="inv-spot-meta-ico" alt="" onerror="this.style.display='none'"/> ${candyMon.candyEval.candiesNeeded.toLocaleString()}</span>`
            : `<span class="text-muted">All at cap</span>`}
        </div>
        ${candyMon ? candyMon.candyEval.badgeHtml : ''}
      </div>
    </div>

    <div class="inv-spot-pill blue-border">
      <div class="inv-spot-top">
        <span class="inv-spot-lbl"><img src="assets/main_skill_seed.png" class="inv-spot-ico inv-seed-spot-lg" alt="" onerror="this.style.display='none'" /> Best Main Seed</span>
        ${mainSeedMon?.mainSeed ? `<span class="inv-spot-val">${spotGainIco} ${escapeHtml(String(mainSeedMon.mainSeed.short || '').replace(/\s*Str\/Seed\b/i, '/Seed'))}</span>` : ''}
      </div>
      <div class="inv-spot-body">
        ${mSprite ? `<img src="${mSprite}" class="inv-spot-sprite" alt="${escapeHtml(mName)}" onerror="this.src='assets/pokemon/default.png'"/>` : `<span class="inv-spot-empty-ico">&mdash;</span>`}
        <div class="inv-spot-info">
          <strong>${escapeHtml(mName)}</strong>
          ${mainSeedMon?.mainSeed
            ? `<span class="inv-spot-subline">Skill Lv.${mainSeedMon.mainSeed.currentSkillLvl}&rarr;${mainSeedMon.mainSeed.maxSkillLvl} &middot; <img src="assets/main_skill_seed.png" class="inv-spot-meta-ico" alt="" onerror="this.style.display='none'"/> &times;${mainSeedMon.mainSeed.seedsNeeded}</span>`
            : `<span class="text-muted">None available</span>`}
        </div>
      </div>
    </div>

    <div class="inv-spot-pill purple-border">
      <div class="inv-spot-top">
        <span class="inv-spot-lbl"><img src="assets/items/subskillseed.png" class="inv-spot-ico inv-seed-spot-lg" alt="" onerror="this.onerror=null;this.src='assets/main_skill_seed.png'" /> Best Sub Seed</span>
        ${subSeedMon?.subSeed ? `<span class="inv-spot-val">${escapeHtml(String(subSeedMon.subSeed.short || '').replace(/\s*Str\b/i, ''))}</span>` : ''}
      </div>
      <div class="inv-spot-body">
        ${sSprite ? `<img src="${sSprite}" class="inv-spot-sprite" alt="${escapeHtml(sName)}" onerror="this.src='assets/pokemon/default.png'"/>` : `<span class="inv-spot-empty-ico">&mdash;</span>`}
        <div class="inv-spot-info">
          <strong>${escapeHtml(sName)}</strong>
          ${subSeedMon?.subSeed
            ? `<span class="inv-spot-subline"><img src="assets/items/subskillseed.png" class="inv-spot-meta-ico" alt="" onerror="this.style.display='none'"/> ${escapeHtml(subSeedMon.subSeed.label.replace(/^(?:Sub Seed:\s*Upgrade\s*|Sub Seed:\s*|Upgrade\s*)/i, ''))}</span>`
            : `<span class="text-muted">None in range</span>`}
        </div>
      </div>
    </div>
  `;
}

// Candidate row in unified table
function renderCandidateRow(item) {
  const sprite = getSpriteFromMonData(item.mon);
  const name = item.mon.Nickname || item.mon.Pokemon;
  const spec = item.mon.Pokemon;
  const nature = item.mon.Nature || 'Hardy';
  const isMinted = isMonMinted(item.mon);

  // Cap badge styling
  let capBadgeClass = 'inv-cap-target';
  if (item.capInfo.badgeType === 'stop') capBadgeClass = 'inv-cap-stop';
  if (item.capInfo.badgeType === 'milestone') capBadgeClass = 'inv-cap-milestone';

  // Build Details: Berry, Ingredients with counts, Main Skill (Visual Dashboard Parity)
  const favBerries = getActiveFavoriteBerries() || [];
  const berryName = item.stats?.berry || '';
  const isFavBerry = berryName && favBerries.includes(berryName);
  const berryBadgeHtml = berryName
    ? `<span class="inv-dash-berry-pill ${isFavBerry ? 'fav' : ''}" title="${berryName} Berry${isFavBerry ? ' (Favored)' : ''}"><img src="assets/items/${slugify(berryName)}berry.png" alt="${berryName}" onerror="this.onerror=null; this.src='assets/berries/${slugify(berryName)}.png'"/></span>`
    : '';

  const ingA = item.mon['Ingredient A'] || item.stats?.ingredients?.lvl1?.[0]?.name || item.stats?.ingredient || '';
  const ingB = item.mon['Ingredient B'] || item.stats?.ingredients?.lvl30?.[0]?.name || ingA;
  const ingC = item.mon['Ingredient C'] || item.stats?.ingredients?.lvl60?.[0]?.name || ingA;
  const ingACnt = item.stats?.ingredients?.lvl1?.find(i => i.name === ingA)?.count || item.stats?.ingredients?.lvl1?.[0]?.count || 1;
  const ingBCnt = item.stats?.ingredients?.lvl30?.find(i => i.name === ingB)?.count || item.stats?.ingredients?.lvl30?.[0]?.count || 2;
  const ingCCnt = item.stats?.ingredients?.lvl60?.find(i => i.name === ingC)?.count || item.stats?.ingredients?.lvl60?.[0]?.count || 3;
  const ingSlots = [
    { lvl: 1, name: ingA, cnt: ingACnt },
    { lvl: 30, name: ingB, cnt: ingBCnt },
    { lvl: 60, name: ingC, cnt: ingCCnt }
  ];

  const ingChainHtml = ingSlots.map(slot => {
    const isUnlockedNow = item.curLvl >= slot.lvl;
    const isUnlockedAtTarget = item.targetLvl >= slot.lvl;
    const isMealMatch = !!(activeMealIngredients && activeMealIngredients[slot.name]);
    const slug = slugify(slot.name);
    let cls = 'ta-ing-sub-item inv-ing-sub-item';
    if (!isUnlockedNow && isUnlockedAtTarget) cls += ' will-unlock';
    else if (!isUnlockedNow) cls += ' locked';
    if (isMealMatch) cls += ' meal-match';
    return `<span class="${cls}" title="${slot.name} x${slot.cnt} (Lv. ${slot.lvl})${!isUnlockedNow && isUnlockedAtTarget ? ' — Unlocks by Target Level' : ''}${isMealMatch ? ' — In Active Meal Plan' : ''}"><img src="assets/ingredients/${slug}.png" alt="${slot.name}" onerror="this.src='assets/items/apple.png'"/><sub>${slot.cnt}</sub></span>`;
  }).join('');

  const mainSkillName = item.mon['Main Skill'] || item.stats?.main_skill || '';
  const targetSkillLvl = item.simTarget?.skillLevel || (1 + (parseInt(item.mon.Evolutions) || 0) + (parseInt(item.mon['Skill Seeds']) || 0));
  const mainSkillIcon = mainSkillName ? (getMainSkillIconPath(mainSkillName) || 'assets/main_skill_seed.png') : '';
  const mainSkillHtml = mainSkillName
    ? `<span class="inv-dash-skill-chip" title="${escapeHtml(mainSkillName)} (Lv.${targetSkillLvl})"><img src="${mainSkillIcon}" alt="" onerror="this.onerror=null; this.src='assets/main_skill_seed.png'"/><span>${escapeHtml(mainSkillName.split('(')[0].trim())}</span><strong>Lv.${targetSkillLvl}</strong></span>`
    : '';

  // Build Details: 5 Clean Visual Dashboard Subskill Pills (no cluttered 10/25/50 prefixes)
  let parsedSubskills = [];
  try {
    parsedSubskills = typeof item.mon.Subskills === 'string' ? JSON.parse(item.mon.Subskills) : (item.mon.Subskills || []);
  } catch (e) {
    parsedSubskills = [];
  }

  const subLevelKeys = [10, 25, 50, 70, 80];
  const subskillsHtml = subLevelKeys.map(lvl => {
    const sk = getSubskillAtLevel(parsedSubskills, lvl);
    if (!sk) {
      return `<span class="inv-sub-pill-mini empty locked" title="Lv.${lvl}: Empty">--</span>`;
    }
    const abbrev = SUBSKILL_ABBREVS[sk.name] || sk.name;
    let tierCls = 'sub-white';
    if (GOLD_SUBS.has(sk.name)) tierCls = 'sub-gold';
    else if (SILVER_SUBS.has(sk.name)) tierCls = 'sub-silver';

    let statusCls = '';
    if (item.curLvl >= lvl) {
      statusCls = 'unlocked';
    } else if (item.targetLvl >= lvl) {
      statusCls = 'will-unlock';
    } else {
      statusCls = 'locked';
    }

    return `<span class="inv-sub-pill-mini ${tierCls} ${statusCls}" title="Lv.${lvl}: ${sk.name}${statusCls === 'will-unlock' ? ' (Unlocks by target level)' : ''}">${abbrev}</span>`;
  }).join('');

  // Active Focus Metric Icon & Clean Number Formatting (no Str/d clutter)
  const focusMetricIconSrc = (() => {
    if (optFocus === 'berry' && berryName) return `assets/items/${slugify(berryName)}berry.png`;
    if (optFocus === 'ingredient' && optIngredient && optIngredient !== 'ALL') return `assets/ingredients/${slugify(optIngredient)}.png`;
    if (optFocus === 'ingredient') return 'assets/icons/Ingredient Icon.webp';
    if (optFocus === 'skill') return mainSkillIcon || 'assets/main_skill_seed.png';
    return 'assets/icons/Sleep_Strength_Icon_S.png';
  })();
  const isSpecIconMetric = focusMetricIconSrc.includes('Ingredient Icon.webp');
  const focusIconImgHtml = `<img src="${focusMetricIconSrc}" class="${isSpecIconMetric ? 'spec-badge-icon spec-ing spec-size-xs' : 'inv-metric-ico'}" alt="" onerror="this.style.display='none'"/>`;

  const fmtMetricNum = (val) => {
    const n = Number(val) || 0;
    if (optFocus === 'strength' || (optFocus === 'berry' && n >= 1000)) return Math.round(n).toLocaleString();
    if (optFocus === 'skill' && n < 25) return n.toFixed(2);
    return n >= 100 ? Math.round(n).toLocaleString() : n.toFixed(1);
  };

  // Visual Dashboard Target Output Breakdown: Berry + Actual Produced Ingredients (incl. Ingredient Draw skill pool) + Skill Procs
  const tBerries = Number(item.simTarget?.totalBerries || 0).toFixed(0);
  const tIngMap = {};
  const tIngFromSkill = new Set();
  Object.entries(item.simTarget?.ingYields || {}).forEach(([iName, amt]) => {
    if (Number(amt) > 0) tIngMap[iName] = (tIngMap[iName] || 0) + Number(amt);
  });
  if (Array.isArray(item.simTarget?.skillYields)) {
    item.simTarget.skillYields.forEach(y => {
      if (y && y.isDrawSkill && Array.isArray(y.drawPool) && (Number(y.drawShare) || 0) > 0) {
        const share = Number(y.drawShare) || 0;
        y.drawPool.forEach(iName => {
          tIngMap[iName] = (tIngMap[iName] || 0) + share;
          tIngFromSkill.add(iName);
        });
      }
    });
  }
  const tIngEntries = Object.entries(tIngMap)
    .filter(([, v]) => Number(v) > 0.05)
    .sort((a, b) => Number(b[1]) - Number(a[1]));
  const tIngsHtml = tIngEntries.length > 0
    ? tIngEntries.map(([iName, amt]) => {
        const isMealMatch = !!(activeMealIngredients && activeMealIngredients[iName]);
        const drawNote = tIngFromSkill.has(iName) ? ' (incl. Ingredient Draw)' : '';
        return `<span class="inv-tb-item ${isMealMatch ? 'meal-match' : ''}" title="${escapeHtml(iName)}: ${Number(amt).toFixed(1)}/d${drawNote}${isMealMatch ? ' — Boosted by Active Meal Plan' : ''}"><img src="assets/ingredients/${slugify(iName)}.png" alt="${escapeHtml(iName)}" onerror="this.style.display='none'"/><strong>${Number(amt).toFixed(1)}</strong></span>`;
      }).join('')
    : '';
  const tProcs = Number(item.simTarget?.expectedSkills || 0).toFixed(1);
  const targetBreakdownHtml = `
    <div class="inv-target-breakdown" title="Target Lv.${item.targetLvl} Daily Output">
      <span class="inv-tb-item">${berryName ? `<img src="assets/items/${slugify(berryName)}berry.png" alt="" onerror="this.style.display='none'"/>` : ''}<strong>${tBerries}</strong></span>
      ${tIngsHtml}
      <span class="inv-tb-item"><img src="assets/icons/Skill Icon.webp" class="spec-badge-icon spec-skill spec-size-xs" alt=""/><strong>${tProcs}</strong></span>
    </div>
  `;

  // Box #1 Comparison with Full Build Identity (Lv, Nature, Ingredient Spread, All 5 Subskills) & Actual #1 Output Value
  const leaderSpriteImg = `<img src="${item.leaderSprite}" class="inv-leader-sprite" alt="${escapeHtml(item.boxLeaderName)}" onerror="this.src='assets/pokemon/default.png'"/>`;
  const ldrMon = item.boxLeaderMon;
  const ldrStats = item.boxLeaderStats || (ldrMon ? getPokemonStats(ldrMon.Pokemon) : null);
  const ldrLvl = item.boxLeaderLevel || (ldrMon ? (parseInt(ldrMon.Level) || 30) : 30);
  const ldrNature = item.boxLeaderNature || (ldrMon?.Nature || 'Hardy');
  const ldrMinted = ldrMon ? isMonMinted(ldrMon) : false;

  let ldrSpreadHtml = '';
  let ldrSubsHtml = '';
  if (ldrMon) {
    const lA = ldrMon['Ingredient A'] || ldrStats?.ingredients?.lvl1?.[0]?.name || '';
    const lB = ldrMon['Ingredient B'] || ldrStats?.ingredients?.lvl30?.[0]?.name || lA;
    const lC = ldrMon['Ingredient C'] || ldrStats?.ingredients?.lvl60?.[0]?.name || lB;
    const lACnt = ldrStats?.ingredients?.lvl1?.find(i => i.name === lA)?.count || ldrStats?.ingredients?.lvl1?.[0]?.count || 1;
    const lBCnt = ldrStats?.ingredients?.lvl30?.find(i => i.name === lB)?.count || ldrStats?.ingredients?.lvl30?.[0]?.count || 2;
    const lCCnt = ldrStats?.ingredients?.lvl60?.find(i => i.name === lC)?.count || ldrStats?.ingredients?.lvl60?.[0]?.count || 3;
    const lSlots = [
      { lvl: 1, name: lA, cnt: lACnt },
      { lvl: 30, name: lB, cnt: lBCnt },
      { lvl: 60, name: lC, cnt: lCCnt }
    ].filter(s => s.name);
    ldrSpreadHtml = `<div class="ta-ing-sub-chain inv-ldr-spread">${lSlots.map(s => {
      const isMatch = !!(activeMealIngredients && activeMealIngredients[s.name]);
      return `<span class="ta-ing-sub-item ${ldrLvl < s.lvl ? 'locked' : ''} ${isMatch ? 'meal-match' : ''}" title="${s.name} x${s.cnt} (Lv.${s.lvl})"><img src="assets/ingredients/${slugify(s.name)}.png" alt="${s.name}" onerror="this.style.display='none'"/><sub>${s.cnt}</sub></span>`;
    }).join('')}</div>`;

    let ldrParsedSubs = [];
    try {
      ldrParsedSubs = typeof ldrMon.Subskills === 'string' ? JSON.parse(ldrMon.Subskills) : (ldrMon.Subskills || []);
    } catch (e) { ldrParsedSubs = []; }
    ldrSubsHtml = `<div class="inv-sub-pills-row inv-ldr-subs">${[10, 25, 50, 70, 80].map(lvl => {
      const sk = getSubskillAtLevel(ldrParsedSubs, lvl);
      if (!sk) return `<span class="inv-sub-pill-mini empty locked">--</span>`;
      const abbrev = SUBSKILL_ABBREVS[sk.name] || sk.name;
      const tierCls = GOLD_SUBS.has(sk.name) ? 'sub-gold' : (SILVER_SUBS.has(sk.name) ? 'sub-silver' : 'sub-white');
      const stCls = ldrLvl >= lvl ? 'unlocked' : 'locked';
      return `<span class="inv-sub-pill-mini ${tierCls} ${stCls}" title="Lv.${lvl}: ${sk.name}">${abbrev}</span>`;
    }).join('')}</div>`;
  }

  let vsLeaderNowHtml = '';
  let vsLeaderRaisedHtml = '';
  if (item.isCurrentLeader) {
    vsLeaderNowHtml = `
      <div class="inv-lead-crown" title="Current #1 in Box">
        ${leaderSpriteImg}
        <strong>#1 in Box</strong>
      </div>
      <div class="inv-leader-val-row">${focusIconImgHtml} <strong>${fmtMetricNum(item.targetMetric.value)}</strong></div>
    `;
  } else {
    const diffNow = item.targetMetric.value - item.leaderCurrentMetricVal;
    const pctOfLead = Math.round(Math.max(0, (item.targetMetric.value / (item.leaderCurrentMetricVal || 1)) * 100));
    const pctBadgeCls = diffNow > 0 ? 'pos' : (pctOfLead >= 85 ? 'near' : 'neutral');
    const pctBadgeTxt = diffNow > 0 ? `+${Math.round((diffNow / (item.leaderCurrentMetricVal || 1)) * 100)}%` : `${pctOfLead}%`;
    const ldrNatPillHtml = `<span class="ta-nature-pill inv-ldr-nat" title="${ldrMinted ? 'Minted (Neutral)' : ldrNature}">${ldrMinted ? `<img src="${MINT_ICON_PATH}" class="mint-badge-ico" alt="Mint"/> ` : ''}${ldrNature}</span>`;
    vsLeaderNowHtml = `
      <div class="inv-leader-hdr-line">
        ${leaderSpriteImg}
        <div class="inv-leader-ident-col">
          <div class="inv-leader-name-row">
            <strong class="inv-leader-name" title="${escapeHtml(item.boxLeaderName)}">${escapeHtml(item.boxLeaderName)}</strong>
            <span class="inv-ldr-lvl">Lv.${ldrLvl}</span>
          </div>
          <div class="inv-leader-val-row" title="Box #1 ${escapeHtml(item.boxLeaderName)} current output">
            <span class="inv-ldr-lbl">#1:</span> ${focusIconImgHtml} <strong>${fmtMetricNum(item.leaderCurrentMetricVal)}</strong>
            <span class="inv-leader-pct-pill ${pctBadgeCls}">${pctBadgeTxt}</span>
          </div>
        </div>
      </div>
      <div class="inv-ldr-spread-row">
        ${ldrSpreadHtml}
        ${ldrNatPillHtml}
      </div>
      ${ldrSubsHtml}
    `;
    if (item.overtakesRaised) {
      vsLeaderRaisedHtml = `<span class="inv-bench-tag overtakes" title="Overtakes #1 even if both are raised to Lv.${item.targetLvl}">Overtakes @ Lv.${item.targetLvl}</span>`;
    } else if (item.boxLeaderLevel && item.boxLeaderLevel < item.targetLvl) {
      const diffRaisedPct = Math.round(((item.leaderRaisedMetricVal - item.targetMetric.value) / (item.targetMetric.value || 1)) * 100);
      vsLeaderRaisedHtml = `<span class="inv-bench-tag trails" title="If #1 is also raised to Lv.${item.targetLvl}: ${fmtMetricNum(item.leaderRaisedMetricVal)} (+${diffRaisedPct}%)">#1 Raised: ${fmtMetricNum(item.leaderRaisedMetricVal)} (+${diffRaisedPct}%)</span>`;
    }
  }

  // Clean, Non-Repetitive Main & Sub Skill Seed ROI Pills (28px icons)
  let seedPillsHtml = '';
  if (item.subSeed) {
    const rawShort = String(item.subSeed.short || '');
    const parts = rawShort.split(':');
    const subTitle = parts[0] ? parts[0].replace('->', ' → ').trim() : 'Subskill Seed';
    const subGain = parts[1] ? parts[1].replace(/\s*Str\b/i, '').trim() : '';
    seedPillsHtml += `
      <div class="inv-seed-pill sub-seed-pill" title="${escapeHtml(item.subSeed.label)}">
        <img src="assets/items/subskillseed.png" class="inv-seed-icon-xl" alt="Sub Seed" onerror="this.style.display='none'"/>
        <div class="inv-seed-txt-col">
          <strong>${escapeHtml(subTitle)}</strong>
          ${subGain ? `<span class="inv-seed-gain-pos">${escapeHtml(subGain)}</span>` : ''}
        </div>
      </div>
    `;
  }
  if (item.mainSeed) {
    const mainGain = String(item.mainSeed.short || '').replace(/\s*Str\/Seed\b/i, '/Seed').trim();
    seedPillsHtml += `
      <div class="inv-seed-pill main-seed-pill" title="${escapeHtml(item.mainSeed.label)}">
        <img src="assets/main_skill_seed.png" class="inv-seed-icon-xl" alt="Main Seed" onerror="this.style.display='none'"/>
        <div class="inv-seed-txt-col">
          <strong>Lv.${item.mainSeed.currentSkillLvl} &rarr; ${item.mainSeed.maxSkillLvl} (${item.mainSeed.seedsNeeded})</strong>
          <span class="inv-seed-gain-pos">${escapeHtml(mainGain)}</span>
        </div>
      </div>
    `;
  }
  if (!seedPillsHtml) {
    seedPillsHtml = `<span class="text-muted" style="font-size:0.74rem;">&mdash;</span>`;
  }

  const showSpecSub = spec && spec.toLowerCase() !== String(name || '').toLowerCase();
  const capReasonRaw = String(item.capInfo.reason || '').trim();
  const showCapReason = capReasonRaw && !/^capped at lv\.\s*\d+\s*\(selected max level cap\)\.?$/i.test(capReasonRaw);

  // Visual Gain Bar percentages (Current vs Target)
  const barMax = Math.max(1, item.targetMetric.value || 1);
  const curBarPct = Math.min(100, Math.max(6, Math.round(((item.currentMetric.value || 0) / barMax) * 100)));
  const gainBarPct = Math.max(0, 100 - curBarPct);

  return `
    <tr class="inv-row" data-search="${(`${name} ${spec}`).toLowerCase().replace(/"/g, '&quot;')}">
      <!-- COL 1: Visual Dashboard Species / Build & Optimal Cap -->
      <td class="inv-col-mon">
        <div class="inv-mon-flex">
          <img src="${sprite}" class="inv-table-sprite" alt="${escapeHtml(name)}" onerror="this.src='assets/pokemon/default.png'"/>
          <div class="inv-mon-meta">
            <div class="inv-mon-title">
              <strong title="${escapeHtml(name)}">${escapeHtml(name)}</strong>
              ${showSpecSub ? `<span class="inv-spec-tag" title="${escapeHtml(spec)}">${escapeHtml(spec)}</span>` : ''}
              <span class="inv-level-step-inline">Lv.${item.curLvl} <span class="inv-lvl-arrow">&rarr;</span> <strong>${item.targetLvl}</strong></span>
            </div>
            <div class="inv-dash-meta-row">
              ${berryBadgeHtml}
              <div class="ta-ing-sub-chain inv-ing-chain">
                ${ingChainHtml}
              </div>
              <span class="ta-nature-pill inv-nature-pill" title="${isMinted ? 'Neutralizing Mint applied (treated as Neutral)' : nature}">${isMinted ? `<img src="${MINT_ICON_PATH}" class="mint-badge-ico" alt="Minted" /> ` : ''}${nature}</span>
            </div>
            ${mainSkillHtml ? `<div class="inv-dash-skill-row">${mainSkillHtml}</div>` : ''}
            <div class="inv-sub-pills-row">
              ${subskillsHtml}
            </div>
            ${(item.simTarget && item.simTarget.hasHB && item.simTarget.hbTeamAuraStrength > 0 && getHBMode() === 'team') ? `
              <div class="hb-team-aura-badge" style="margin-top:3px;" title="Helping Bonus speeds up all 4 teammates by 5% each (+22.1% net team output)">
                ${renderIcon('star', { size: 12, className: 'w-3 h-3 icon-purple' })} HB Aura: +${Math.round(item.simTarget.hbTeamAuraStrength).toLocaleString()}
              </div>
            ` : ''}
            ${(item.capInfo.badgeType === 'stop' && showCapReason) ? `
              <div class="inv-cap-row-inline">
                <span class="inv-cap-badge ${capBadgeClass}" title="${escapeHtml(capReasonRaw)}">${item.capInfo.badgeLabel}</span>
                <span class="inv-cap-reason-inline" title="${escapeHtml(capReasonRaw)}">${escapeHtml(capReasonRaw)}</span>
              </div>
            ` : ''}
          </div>
        </div>
      </td>

      <!-- COL 2: Clean Current → Target (+Δ) + Actual Target Output Breakdown -->
      <td class="inv-col-output">
        <div class="inv-output-pair">
          ${focusIconImgHtml}
          <span class="inv-output-cur-val">${fmtMetricNum(item.currentMetric.value)}</span>
          <span class="inv-lvl-arrow">&rarr;</span>
          ${focusIconImgHtml}
          <strong class="inv-output-tgt-val">${fmtMetricNum(item.targetMetric.value)}</strong>
        </div>
        <div class="inv-output-delta-line">
          <span class="inv-delta-pill-clean">+${fmtMetricNum(item.deltaVal)}${item.deltaPct > 0 ? ` (+${Math.round(item.deltaPct)}%)` : ''}</span>
        </div>
        ${targetBreakdownHtml}
      </td>

      <!-- COL 3: vs. Box #1 (Shows Actual #1 Output Value & Icon) -->
      <td class="inv-col-bench">
        <div class="inv-bench-container">
          ${vsLeaderNowHtml}
          ${vsLeaderRaisedHtml}
        </div>
      </td>

      <!-- COL 4: Main / Sub Seed ROI -->
      <td class="inv-col-seeds">
        <div class="inv-seeds-stack">
          ${seedPillsHtml}
        </div>
      </td>

      <!-- COL 5: Candy & Dream Shard Cost -->
      <td class="inv-col-candy">
        <div class="inv-candy-cell" title="${item.candyEval.expTier} EXP Tier${item.candyEval.expNatureMod !== '0%' ? ` • ${item.candyEval.expNatureMod} EXP Nature` : ''}">
          <div class="inv-cost-chips">
            <span class="inv-cost-chip candy"><img src="assets/items/handy_candy_s.png" class="inv-cost-ico" alt="" onerror="this.style.display='none'"/><strong>${item.candyEval.candiesNeeded.toLocaleString()}</strong></span>
            ${item.candyEval.dreamShardsNeeded > 0 ? `<span class="inv-cost-chip shards"><img src="assets/items/dreamshard.png" class="inv-cost-ico" alt="" onerror="this.style.display='none'"/><strong>${item.candyEval.dreamShardsNeeded >= 1000 ? `${(item.candyEval.dreamShardsNeeded / 1000).toFixed(1)}k` : item.candyEval.dreamShardsNeeded}</strong></span>` : ''}
          </div>
          <div class="inv-candy-status-wrap">${item.candyEval.badgeHtml}</div>
        </div>
      </td>
    </tr>
  `;
}

// ============================================================================
// 9. EVENT LISTENERS & LOCAL BINDINGS
// ============================================================================
function bindEvents(container) {
  // Focus buttons
  container.querySelectorAll('.inv-focus-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const focus = e.currentTarget.dataset.focus;
      if (focus && focus !== optFocus) {
        optFocus = focus;
        if (focus === 'berry') {
          optBerryIsland = 'current';
          optBerryFilter = 'ALL';
        }
        renderInvestmentSeedTab();
      }
    });
  });

  // Scope buttons (Levels Only vs. + Max Seeds)
  container.querySelectorAll('.inv-scope-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const scope = e.currentTarget.dataset.scope;
      if (scope && scope !== optSeedScope) {
        saveOptSeedScope(scope);
        renderInvestmentSeedTab();
      }
    });
  });

  // Berry Focus: All 18 Berries toggle (default uses Row 1's Active Island automatically)
  const allBerriesBtn = container.querySelector('#inv-all-berries-toggle');
  if (allBerriesBtn) {
    allBerriesBtn.addEventListener('click', () => {
      optBerryIsland = (optBerryIsland === 'ALL_BERRIES') ? 'current' : 'ALL_BERRIES';
      optBerryFilter = 'ALL';
      renderInvestmentSeedTab();
    });
  }

  // Skill Focus: Visual Main Skill Picker Popup Modal
  const skillTriggerBtn = container.querySelector('#inv-skill-picker-trigger');
  const skillModal = container.querySelector('#inv-skill-picker-modal');
  const skillModalClose = container.querySelector('#inv-skill-modal-close');
  if (skillTriggerBtn && skillModal) {
    skillTriggerBtn.addEventListener('click', () => {
      skillModal.style.display = 'flex';
    });
    const closeSkillModal = () => { skillModal.style.display = 'none'; };
    if (skillModalClose) skillModalClose.addEventListener('click', closeSkillModal);
    skillModal.addEventListener('click', (e) => {
      if (e.target === skillModal) closeSkillModal();
    });
    skillModal.querySelectorAll('.inv-skill-modal-tile').forEach(tile => {
      tile.addEventListener('click', () => {
        const sub = tile.dataset.skillModalId || 'all';
        closeSkillModal();
        if (sub !== optSkillSubMode) {
          optSkillSubMode = sub;
          renderInvestmentSeedTab();
        }
      });
    });
  }
  const skillClearBtn = container.querySelector('#inv-skill-picker-clear');
  if (skillClearBtn) {
    skillClearBtn.addEventListener('click', () => {
      optSkillSubMode = 'all';
      renderInvestmentSeedTab();
    });
  }

  // Anchored 5x4 Ingredient Matrix Popover trigger, clear, outside-click & item selection
  const ingTrigBtn = container.querySelector('#inv-ing-picker-trigger');
  const ingPopBox = container.querySelector('#inv-ing-matrix-popover');
  const ingClearBtn = container.querySelector('#inv-ing-picker-clear');
  if (ingTrigBtn && ingPopBox) {
    ingTrigBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = ingPopBox.style.display !== 'none';
      ingPopBox.style.display = isOpen ? 'none' : 'block';
    });
    if (!window._invIngPopOutsideBound) {
      window._invIngPopOutsideBound = true;
      document.addEventListener('click', (e) => {
        const pop = document.getElementById('inv-ing-matrix-popover');
        const trig = document.getElementById('inv-ing-picker-trigger');
        if (pop && pop.style.display !== 'none' && !pop.contains(e.target) && (!trig || !trig.contains(e.target))) {
          pop.style.display = 'none';
        }
      });
    }
  }
  if (ingClearBtn) {
    ingClearBtn.addEventListener('click', () => {
      optIngredient = 'ALL';
      renderInvestmentSeedTab();
    });
  }
  container.querySelectorAll('.inv-ing-pop-item, .inv-ing-pop-all-btn, .inv-ing-chip').forEach(chip => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      const ing = e.currentTarget.dataset.ing;
      if (ingPopBox) ingPopBox.style.display = 'none';
      if (ing && ing !== optIngredient) {
        optIngredient = ing;
        renderInvestmentSeedTab();
      }
    });
  });

  // Berry island buttons (incl. Expert Mode & All Berries)
  container.querySelectorAll('.inv-island-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const isName = e.currentTarget.dataset.island;
      if (isName) {
        optBerryIsland = isName;
        optBerryFilter = 'ALL';
        renderInvestmentSeedTab();
      }
    });
  });

  // Berry icon-only filter buttons
  container.querySelectorAll('.inv-berry-chip').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const b = e.currentTarget.dataset.berry;
      if (b && b !== optBerryFilter) {
        optBerryFilter = b;
        renderInvestmentSeedTab();
      }
    });
  });

  // Quick ingredient gap jump buttons in All mode banner
  container.querySelectorAll('.inv-gap-jump-icon').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const ing = e.currentTarget.dataset.jumpIng;
      if (ing) {
        optFocus = 'ingredient';
        optIngredient = ing;
        renderInvestmentSeedTab();
      }
    });
  });

  // Collapsible Low-Gain / Outclassed toggles
  const lowGainBtn = container.querySelector('#inv-toggle-low-gain');
  if (lowGainBtn) {
    lowGainBtn.addEventListener('click', () => {
      optShowLowGain = !optShowLowGain;
      renderInvestmentSeedTab();
    });
  }
  const outclassedBtn = container.querySelector('#inv-toggle-outclassed');
  if (outclassedBtn) {
    outclassedBtn.addEventListener('click', () => {
      optShowOutclassed = !optShowOutclassed;
      renderInvestmentSeedTab();
    });
  }

  // Skill sub-pills
  container.querySelectorAll('.inv-sub-pill').forEach(pill => {
    pill.addEventListener('click', (e) => {
      const sub = e.currentTarget.dataset.submode;
      if (sub && sub !== optSkillSubMode) {
        optSkillSubMode = sub;
        renderInvestmentSeedTab();
      }
    });
  });

  // Energy toggle buttons
  container.querySelectorAll('.inv-energy-toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const rankMode = e.currentTarget.dataset.energyRank;
      if (rankMode && rankMode !== optEnergyRanking) {
        optEnergyRanking = rankMode;
        renderInvestmentSeedTab();
      }
    });
  });

  // Search input (in-place DOM filtering so mobile virtual keyboard never drops focus)
  const searchInput = container.querySelector('#inv-search-input');
  const searchClearBtn = container.querySelector('#inv-search-clear-btn');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      optSearchQuery = e.target.value;
      if (searchClearBtn) searchClearBtn.style.display = optSearchQuery ? 'inline-flex' : 'none';
      const q = optSearchQuery.toLowerCase().trim();
      const rows = container.querySelectorAll('.inv-seed-table tr.inv-row');
      if (rows.length > 0) {
        rows.forEach(tr => {
          const hay = tr.dataset.search || '';
          tr.style.display = (!q || hay.includes(q)) ? '' : 'none';
        });
      } else {
        renderInvestmentSeedTab();
      }
    });
  }
  if (searchClearBtn) {
    searchClearBtn.addEventListener('click', () => {
      optSearchQuery = '';
      if (searchInput) searchInput.value = '';
      searchClearBtn.style.display = 'none';
      container.querySelectorAll('.inv-seed-table tr.inv-row').forEach(tr => { tr.style.display = ''; });
    });
  }

  // Sort pills
  container.querySelectorAll('#inv-sort-pills button[data-sort]').forEach(btn => {
    btn.addEventListener('click', () => {
      optSortBy = btn.dataset.sort || 'roi';
      renderInvestmentSeedTab();
    });
  });

  // Max Target Level Cap pills (Lv. 50 / 60 / 70 / 80)
  container.querySelectorAll('.inv-cap-pill').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const cap = parseInt(e.currentTarget.dataset.lvlCap) || 70;
      if (cap !== optMaxLevelCap) {
        optMaxLevelCap = cap;
        renderInvestmentSeedTab();
      }
    });
  });

  // Ready candy checkbox
  const readyToggle = container.querySelector('#inv-ready-candy-toggle');
  if (readyToggle) {
    readyToggle.addEventListener('change', (e) => {
      optOnlyReadyCandies = e.target.checked;
      renderInvestmentSeedTab();
    });
  }
}

export function initInvestmentSeedUI() {
  window.renderInvestmentSeedTab = renderInvestmentSeedTab;
}
