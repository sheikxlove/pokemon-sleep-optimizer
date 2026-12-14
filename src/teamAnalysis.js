// ============================================================================
// src/teamAnalysis.js
// Dedicated Cross-Team Synergy & Simulation Engine
// ============================================================================

import {
  calcFrequency,
  calcIngRate,
  formatTime,
  calcProduction,
  getAverageIngredientStrength,
  INGREDIENT_BASE_STRENGTH,
  BERRY_INFO,
  NATURE_SKILL_MULT,
  NATURE_FREQ_MULT,
  NATURE_ENERGY_MULT,
  SUBSKILL_SKILL,
  SECONDS_IN_DAY,
  isMonMinted,
  resolveEffectiveNature
} from './calculator.js?v=217';
import { getIsGoodCampActive, getBenchmarkLevel, isCurrentBenchmark, getRecipeEffectivePower } from './state.js?v=217';
import { getBerryStrength } from './berryData.js?v=217';
import { POKEMON_BASE_STATS, getPokemonStats, MAIN_SKILLS_DB, getMewBaseSkillRate, getMewVersatileCandiesPerProc, getSkillResonanceBonus, applySkillResonanceBonus, getGoodNightRibbonBonus, getMonSleepHours } from './pokemonData.js?v=217';
import { renderIcon } from './icons.js?v=217';
import { slugify, getVal, getSpriteFromMonData } from './excelParser.js?v=217';
import {
  evaluateMonEventModifiers,
  getComponentEffectMultiplier,
  computeCookingEventMetrics
} from './eventPlanner.js?v=217';

// ----------------------------------------------------------------------------
// DYNAMIC 24-HOUR ENERGY CURVE & HEALER STRATEGY ENGINE
// ----------------------------------------------------------------------------
/**
 * Simulates the exact Pokémon Sleep 24-hour energy decay, 3-meal energy recovery, and speed brackets:
 * - Energy depletes at -1 energy per 10 minutes
 * - 3 Daily Meals recover +1 (81–150%), +2 (61–80%), +3 (41–60%), +4 (21–40%), or +5 (0–20%) Energy
 * - Speed Brackets:
 *   80–150%: 2.22x speed (0.45x interval)
 *   60–79%:  1.92x speed (0.52x interval)
 *   40–59%:  1.72x speed (0.58x interval)
 *   0–39.9%: 1.00x normal frequency (1.00x interval)
 */
export function simulateDailyEnergyCurve(dailyHealPerMember, options = {}) {
  const {
    morningBase = 100,
    hasMorningBank = false,
    morningBankEnergy = 0,
    forceMaxEnergy = false,
    includeStandardMealRecovery = true,
    bonusMealEnergy = false
  } = options;

  if (forceMaxEnergy) {
    return {
      avgSpeedMultiplier: 2.2222,
      bedtimeEnergy: 150,
      dailyHealPerMember,
      isReadyForSleepSwap: true,
      energyShortTier: 'Max',
      energySpeedText: '2.22x',
      energyTierLabel: '2.22x Speed (Max Energy)'
    };
  }

  const steps = 96; // 96 10-minute intervals in 16 waking hours (-96 natural energy decay)
  const stepInflow = (Number(dailyHealPerMember) || 0) / steps;
  let energy = Math.min(150, morningBase + (hasMorningBank ? morningBankEnergy : 0));
  let totalSpeed = 0;

  for (let s = 0; s < steps; s++) {
    // 3 Daily Meals (Breakfast s=8, Lunch s=40, Dinner s=72)
    if (s === 8 || s === 40 || s === 72) {
      let mealGain = 0;
      if (includeStandardMealRecovery) {
        mealGain += energy >= 81 ? 1 : (energy >= 61 ? 2 : (energy >= 41 ? 3 : (energy >= 21 ? 4 : 5)));
      }
      if (bonusMealEnergy) {
        mealGain += 5;
      }
      if (mealGain > 0) {
        energy = Math.min(150, energy + mealGain);
      }
    }

    let speed = 1.0;
    if (energy >= 80) {
      speed = 2.2222;
    } else if (energy >= 60) {
      speed = 1.92;
    } else if (energy >= 40) {
      speed = 1.72;
    } else {
      speed = 1.00;
    }
    totalSpeed += speed;

    energy = Math.min(150, Math.max(0, energy + stepInflow - 1.0));
  }

  const bedtimeEnergy = Math.round(energy);
  const avgSpeedMultiplier = totalSpeed / steps;
  const isReadyForSleepSwap = bedtimeEnergy >= 130;

  let energyTierLabel = '1.00x Normal Speed (0–39% Energy)';
  let energyShortTier = '<40%';
  if (avgSpeedMultiplier >= 2.22) {
    energyTierLabel = '2.22x Speed (General Decay · Full 81%+)';
    energyShortTier = '81%+';
  } else if (avgSpeedMultiplier >= 2.05) {
    energyTierLabel = `${avgSpeedMultiplier.toFixed(2)}x Speed (General Decay · High)`;
    energyShortTier = '81%+';
  } else if (avgSpeedMultiplier >= 1.85) {
    energyTierLabel = `${avgSpeedMultiplier.toFixed(2)}x Speed (General Decay · 60–79%)`;
    energyShortTier = '60–79%';
  } else if (avgSpeedMultiplier >= 1.60) {
    energyTierLabel = `${avgSpeedMultiplier.toFixed(2)}x Speed (General Decay · 40–59%)`;
    energyShortTier = '40–59%';
  } else {
    energyTierLabel = `${avgSpeedMultiplier.toFixed(2)}x Speed (General Decay · <40%)`;
    energyShortTier = '<40%';
  }
  const energySpeedText = `${avgSpeedMultiplier.toFixed(2)}x`;

  return {
    avgSpeedMultiplier,
    bedtimeEnergy,
    dailyHealPerMember,
    isReadyForSleepSwap,
    energyShortTier,
    energySpeedText,
    energyTierLabel
  };
}

/**
 * Simulates a full 5-slot Pokémon team taking into account cross-team interactions:
 * - Helping Bonus (HB) subskill stacking across the entire team (capped at 25%)
 * - Dynamic Energy Decay vs Double-Healer / Sleep-Swap curve (Bedtime 130-150% Target)
 * - Strict Pot Space Capped Cooking Solver (Excess ingredients beyond 3x Pot = 0 Strength!)
 * - Draco Meteor / Berry Burst secondary draws resolved against the exact 4 teammates
 * - Generalized Event Bonus & Weekly Planner modifiers (Condition -> Effect)
 * - Daily vs. Weekly scaling
 */
/**
 * Exact Optimal 3-Meal Combination Solver (replaces myopic greedy 1-meal loop).
 * Evaluates all feasible non-decreasing triples (0, 1, 2, or 3 recipes) from the top affordable
 * recipes plus strictly pot-capped filler (including random Magnet/Present/Bulk Up filler that
 * NEVER unlocks recipes). Shared 1:1 with teamOptimizer.js and weeklyOptimizer.js.
 */
export function solveOptimal3MealsForPool(
  dailyPoolInput,
  candidateRecipes,
  dailyMaxPotSlots,
  randomFillerQty = 0,
  randomFillerBaseVal = getAverageIngredientStrength(''),
  targetRecipe = null,
  featuredOpts = null
) {
  const basePool = { ...(dailyPoolInput || {}) };
  const featIng = String(featuredOpts?.featuredIngredient || '').trim();
  const featMult = (featIng && (Number(featuredOpts?.featuredIngDishMult) || 1.0) > 1.0)
    ? Number(featuredOpts.featuredIngDishMult)
    : 1.0;
  const affordable = [];
  for (const rec of (candidateRecipes || [])) {
    if (!rec || !rec.ingredients) continue;
    let ok = true;
    for (const [ingName, reqCount] of Object.entries(rec.ingredients)) {
      if ((basePool[ingName] || 0) < reqCount) {
        ok = false;
        break;
      }
    }
    if (ok) {
      const basePow = getRecipeEffectivePower(rec) || rec.basePower || 0;
      const hasFeat = featIng && (rec.ingredients[featIng] || 0) > 0;
      affordable.push({
        rec,
        power: hasFeat ? (basePow * featMult) : basePow,
        entries: Object.entries(rec.ingredients),
        reqSum: Object.values(rec.ingredients).reduce((s, n) => s + n, 0)
      });
    }
  }
  affordable.sort((a, b) => b.power - a.power);

  // Keep top 12 affordable recipes (always retaining targetRecipe if specified and affordable)
  let topAff = affordable.slice(0, 12);
  let targetAffIdx = -1;
  if (targetRecipe && targetRecipe.name) {
    targetAffIdx = topAff.findIndex(x => x.rec.name === targetRecipe.name);
    if (targetAffIdx === -1) {
      const found = affordable.find(x => x.rec.name === targetRecipe.name);
      if (found) {
        topAff.push(found);
        targetAffIdx = topAff.length - 1;
      }
    }
  }
  const minTargetCooks = (targetRecipe && targetRecipe.name) ? Math.max(1, Math.min(3, Number(targetRecipe.minCooksPerDay) || 1)) : 0;

  const evalFiller = (poolState, remPot) => {
    if (remPot <= 0) return { fillerPower: 0, fillerUsed: 0, randomFillerUsed: 0, fillerUsedMap: {} };
    const items = [];
    for (const [name, qty] of Object.entries(poolState)) {
      if (qty > 0) {
        const bv = (INGREDIENT_BASE_STRENGTH[name] || 90) * ((featIng && name === featIng) ? featMult : 1.0);
        items.push({ name, qty, baseVal: bv, isRandom: false });
      }
    }
    if (randomFillerQty > 0) {
      items.push({ name: '__RANDOM_FILLER__', qty: randomFillerQty, baseVal: randomFillerBaseVal, isRandom: true });
    }
    items.sort((a, b) => b.baseVal - a.baseVal);

    let rem = remPot;
    let fillerPower = 0;
    let fillerUsed = 0;
    let randomFillerUsed = 0;
    const fillerUsedMap = {};
    for (const item of items) {
      if (rem <= 0) break;
      const useAmt = Math.min(item.qty, rem);
      fillerPower += useAmt * item.baseVal;
      fillerUsed += useAmt;
      rem -= useAmt;
      if (item.isRandom) randomFillerUsed += useAmt;
      else fillerUsedMap[item.name] = (fillerUsedMap[item.name] || 0) + useAmt;
    }
    return { fillerPower, fillerUsed, randomFillerUsed, fillerUsedMap };
  };

  let bestTotal = -1;
  let bestCombo = [];

  const testState = (poolState, combo, recPow, recIngUsed, targetCount) => {
    if (minTargetCooks > 0 && targetCount < minTargetCooks) return;
    const remPot = Math.max(0, dailyMaxPotSlots - recIngUsed);
    const f = evalFiller(poolState, remPot);
    const total = recPow + f.fillerPower;
    if (total > bestTotal) {
      bestTotal = total;
      bestCombo = combo;
    }
  };

  // Depth 0: 0 recipes (filler only)
  testState(basePool, [], 0, 0, 0);

  const canAfford = (poolState, item) => {
    for (let i = 0; i < item.entries.length; i++) {
      if ((poolState[item.entries[i][0]] || 0) < item.entries[i][1]) return false;
    }
    return true;
  };
  const applySub = (poolState, item) => {
    for (let i = 0; i < item.entries.length; i++) poolState[item.entries[i][0]] -= item.entries[i][1];
  };
  const applyAdd = (poolState, item) => {
    for (let i = 0; i < item.entries.length; i++) poolState[item.entries[i][0]] += item.entries[i][1];
  };

  const K = topAff.length;
  const workPool = { ...basePool };

  for (let a = 0; a < K; a++) {
    const ra = topAff[a];
    if (!canAfford(workPool, ra)) continue;
    applySub(workPool, ra);
    const tA = (a === targetAffIdx) ? 1 : 0;
    testState(workPool, [ra], ra.power, ra.reqSum, tA);

    for (let b = a; b < K; b++) {
      const rb = topAff[b];
      if (!canAfford(workPool, rb)) continue;
      applySub(workPool, rb);
      const tB = tA + ((b === targetAffIdx) ? 1 : 0);
      testState(workPool, [ra, rb], ra.power + rb.power, ra.reqSum + rb.reqSum, tB);

      for (let c = b; c < K; c++) {
        const rc = topAff[c];
        if (!canAfford(workPool, rc)) continue;
        applySub(workPool, rc);
        const tC = tB + ((c === targetAffIdx) ? 1 : 0);
        testState(workPool, [ra, rb, rc], ra.power + rb.power + rc.power, ra.reqSum + rb.reqSum + rc.reqSum, tC);
        applyAdd(workPool, rc);
      }
      applyAdd(workPool, rb);
    }
    applyAdd(workPool, ra);
  }

  // Reconstruct final exact maps for the winning combo
  const finalPool = { ...basePool };
  const recipeUsedMap = {};
  const cookedRecipesList = [];
  let recipeIngredientsUsed = 0;
  let totalRecipePower = 0;
  for (const item of bestCombo) {
    for (const [ingName, reqCount] of item.entries) {
      finalPool[ingName] = Math.max(0, (finalPool[ingName] || 0) - reqCount);
      recipeUsedMap[ingName] = (recipeUsedMap[ingName] || 0) + reqCount;
      recipeIngredientsUsed += reqCount;
    }
    totalRecipePower += item.power;
    cookedRecipesList.push(item.rec);
  }
  const remPot = Math.max(0, dailyMaxPotSlots - recipeIngredientsUsed);
  const filler = evalFiller(finalPool, remPot);

  return {
    cookedRecipesList,
    recipeUsedMap,
    recipeIngredientsUsed,
    totalRecipePower,
    totalFillerPower: filler.fillerPower,
    totalFillerUsed: filler.fillerUsed,
    randomFillerUsed: filler.randomFillerUsed,
    fillerUsedMap: filler.fillerUsedMap,
    remainingPool: finalPool,
    targetSatisfied: minTargetCooks === 0 || bestTotal >= 0
  };
}

export function simulateTeam(teamSlots, options = {}) {
  const {
    island = "Greengrass Isle",
    favoriteBerries = [],
    areaBonus = 0,
    isMaxSkillInvestment = false,
    activeMealIngredients = {},
    expertSettings = null,
    period = "daily", // 'daily' | 'weekly'
    benchmarkLevel = getBenchmarkLevel(), // 'C', '25', '30', '50', '60', '70', '80'
    eventConfig = null,
    basePotSize = 87,
    category = "ALL",
    sleepSwapMode = true,
    morningTriggerBank = false,
    forceMaxEnergy = false
  } = options;

  const isGoodCamp = (options.isGoodCamp !== undefined)
    ? !!options.isGoodCamp
    : ((eventConfig && eventConfig.isGoodCamp !== undefined)
      ? !!eventConfig.isGoodCamp
      : getIsGoodCampActive());
  const periodMultiplier = period === "weekly" ? 7 : 1;
  const areaBonusMult = 1 + ((areaBonus || 0) / 100);
  const cookingMetrics = computeCookingEventMetrics(eventConfig, period);

  // 1. First Pass: Extract slot configurations and evaluate active Helping Bonuses & Energy Recovery Bonuses
  let totalHelpingBonusCount = 0;
  let totalERBCount = 0;
  const memberConfigs = teamSlots.map((slot, index) => {
    if (!slot || !slot.mon) return null;
    const mon = slot.mon;
    const species = getVal(mon, 'Pokemon') || mon.species || '';
    const stats = getPokemonStats(species);
    if (!stats) return null;

    const nickname = getVal(mon, 'Nickname') || mon.nickname || species;
    const actualLevel = parseInt(getVal(mon, 'Level') || mon.level) || 30;

    // Resolve effective level based on benchmark (floor semantics: never de-level below actualLevel)
    let effLevel = actualLevel;
    if (slot.overrideLevel) {
      effLevel = slot.overrideLevel === 'MAX' ? 100 : (parseInt(slot.overrideLevel) || actualLevel);
    } else if (!isCurrentBenchmark(benchmarkLevel)) {
      const benchTarget = benchmarkLevel === 'MAX' ? 100 : (parseInt(benchmarkLevel) || actualLevel);
      effLevel = Math.max(actualLevel, benchTarget);
    }

    const rawNature = getVal(mon, 'Nature') || mon.nature || 'Hardy';
    const minted = isMonMinted(mon);
    const nature = resolveEffectiveNature(rawNature, minted);

    // Extract subskills
    let rawSubs = getVal(mon, 'Subskills') || mon.subskills || [];
    if (typeof rawSubs === 'string') {
      try { rawSubs = JSON.parse(rawSubs); } catch (e) { rawSubs = []; }
    }
    const unlockedSubs = [];
    const allMilestoneSubs = [];
    let memberHasERB = false;
    const milestoneLevels = [10, 25, 50, 70, 80];
    milestoneLevels.forEach(lvl => {
      const found = rawSubs.find(s => parseInt(s.level) === lvl || (parseInt(s.level) === 75 && lvl === 70) || (parseInt(s.level) === 100 && lvl === 80));
      const subName = found && found.name ? found.name : null;
      const isUnlocked = effLevel >= lvl;
      allMilestoneSubs.push({ level: lvl, name: subName, unlocked: isUnlocked });
      if (isUnlocked && subName) {
        unlockedSubs.push({ level: lvl, name: subName });
        const lowerSub = subName.toLowerCase().trim();
        if (lowerSub === 'helping bonus') {
          totalHelpingBonusCount++;
        } else if (lowerSub === 'energy recovery bonus' || lowerSub === 'erb') {
          totalERBCount++;
          memberHasERB = true;
        }
      }
    });

    const ingA = getVal(mon, 'Ingredient A') || mon.ingredients?.[0] || stats.ingredients.lvl1[0]?.name;
    const ingB = getVal(mon, 'Ingredient B') || mon.ingredients?.ing30 || (stats.ingredients.lvl30[0]?.name || ingA);
    const ingC = getVal(mon, 'Ingredient C') || mon.ingredients?.ing60 || (stats.ingredients.lvl60[0]?.name || ingB);
    const evos = parseInt(getVal(mon, 'Evolutions') || mon.evolutions) || 0;
    const seeds = parseInt(getVal(mon, 'Skill Seeds') || mon.skillSeeds) || 0;
    const mainSkill = getVal(mon, 'Main Skill') || mon.mainSkill || mon.customSkill || stats.main_skill;

    return {
      slotIndex: index,
      mon,
      species,
      nickname,
      stats,
      level: effLevel,
      actualLevel,
      nature,
      subskills: unlockedSubs,
      allSubskills: allMilestoneSubs,
      hasERB: memberHasERB,
      ingA,
      ingB,
      ingC,
      evos,
      seeds,
      mainSkill
    };
  });

  // Helping Bonus speed boost is 5% per active Helping Bonus across the team, capped at 25%
  const teamHBSpeedBoost = Math.min(0.25, totalHelpingBonusCount * 0.05);

  // Detect Latios + Latias "Eon Duo" Mutual Synergy Bonus
  const teamSpeciesIds = memberConfigs
    .filter(Boolean)
    .map(cfg => (cfg.species || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
  const hasLatiosOnTeam = teamSpeciesIds.some(id => id.includes('latios'));
  const hasLatiasOnTeam = teamSpeciesIds.some(id => id.includes('latias'));
  const hasEonDuo = teamSpeciesIds.includes('latios') && teamSpeciesIds.includes('latias');
  const teamSpeciesSet = new Set(teamSpeciesIds);

  // Helper to dynamically inspect skill data from MAIN_SKILLS_DB
  function resolveSkillMetadata(mainSkillName, variant = null) {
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
      if (v) data = variants.find(s => s.skill_name === clean && s.skill_variant === v) || variants.find(s => s.skill_variant === v) || variants.find(s => s.skill_name === clean) || variants[0];
      else data = variants.find(s => s.skill_name === clean) || variants[0];
    }
    return { cleanName: clean, skillData: data };
  }

  // Helper to get component value at effective level
  function getComponentValue(component, level, sameTypeCount = 1) {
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

  function getComponentTeamBonus(component, level, sameTypeCount = 1) {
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

  // 2. Second Pass: Dynamically detect energy recovery components and calculate team energy injection
  let totalTeamEnergyInjected = 0;
  let darkraiDebuff = 0;
  let darkraiNonDarkDrain = 0;
  const slotSelfEnergy = [0, 0, 0, 0, 0];
  const slotSelfMorningBank = [0, 0, 0, 0, 0];
  const pass1TeamEnergyPerProc = [0, 0, 0, 0, 0];

  memberConfigs.forEach((cfg, idx) => {
    if (!cfg) return;
    const { cleanName, skillData } = resolveSkillMetadata(cfg.mainSkill || cfg.stats.main_skill, cfg.stats.skill_variant);
    if (!skillData || !skillData.components) return;

    const energyComp = skillData.components.find(c => c.metric_type === 'energy' && !c.component_name.includes('Target Weighting') && !c.component_name.includes('Recovery Weighting') && !c.component_name.includes('By Chance'));
    if (!energyComp) return;

    const monEvent = evaluateMonEventModifiers(cfg.stats, eventConfig, cfg.species, cfg.customSkill);
    const hasOwnHB = cfg.subskills.some(sk => sk.name.toLowerCase().trim() === 'helping bonus');
    const externalHB = Math.max(0, totalHelpingBonusCount - (hasOwnHB ? 1 : 0));

    // Estimate initial helps & skill rate respecting 35% subskill speed cap and Expert modifiers
    const isFavForExpert = favoriteBerries.includes(cfg.stats.berry);
    const isExpertEnv = !!(expertSettings && (expertSettings.useExpertSlots || expertSettings.isExpertMode || (typeof expertSettings.island === 'string' && expertSettings.island.includes('Expert'))));
    const expertMainB = expertSettings?.mainBerry || expertSettings?.expertMainBerry || '';
    const isMainFavP2 = isExpertEnv && isFavForExpert && expertMainB && cfg.stats.berry === expertMainB;
    const isCyanExpertP2 = isExpertEnv && typeof expertSettings?.island === 'string' && expertSettings.island.toLowerCase().includes('cyan');
    let p2ExpertSpeedBonus = 0;
    let p2ExpertSkillLvlBonus = 0;
    if (isExpertEnv) {
      if (isMainFavP2) {
        p2ExpertSpeedBonus = isCyanExpertP2 ? 0.20 : 0.10;
        p2ExpertSkillLvlBonus = 1;
      } else if (!isFavForExpert) {
        p2ExpertSpeedBonus = isCyanExpertP2 ? -0.35 : -0.15;
      }
    }
    const baseFreq = calcFrequency(cfg.stats.base_freq_s, cfg.level, cfg.nature, cfg.subskills, externalHB, isGoodCamp);
    const effFreq = Math.max(1, Math.floor((baseFreq * (1 - p2ExpertSpeedBonus)) / Math.max(0.25, monEvent.helpingSpeedMult || 1.0)));
    const initialHelps = (SECONDS_IN_DAY / effFreq) * 2.2222;

    const skillNatureMult = NATURE_SKILL_MULT[cfg.nature] ?? 1.0;
    let skillBonus = 0;
    let skillLevelBonus = p2ExpertSkillLvlBonus;
    cfg.subskills.forEach(sk => {
      const lower = sk.name.toLowerCase().trim();
      skillBonus += SUBSKILL_SKILL[lower] ?? 0;
      if (lower === "skill level up m") skillLevelBonus += 2;
      if (lower === "skill level up s") skillLevelBonus += 1;
    });
    let baseSkillRate = cfg.stats.base_skill_rate;
    if (cfg.stats.name === 'Mew') {
      baseSkillRate = getMewBaseSkillRate(cfg.mainSkill || cfg.stats.main_skill);
    }
    let skillRate = baseSkillRate * skillNatureMult * (1 + skillBonus);
    if (isExpertEnv && isFavForExpert && expertSettings.bonus === 'skill') {
      skillRate *= 1.25;
    }
    skillRate *= (monEvent.skillTriggerMult || 1.0);
    const procs = initialHelps * skillRate;

    const availLvls = skillData.components
      .flatMap(c => (c.levels || []).map(l => l.level))
      .filter(n => Number.isFinite(n) && n > 1);
    const maxLvl = availLvls.length > 0 ? Math.max(...availLvls) : 6;
    const baseSkillLvl = isMaxSkillInvestment ? maxLvl : Math.min(maxLvl, 1 + cfg.evos + cfg.seeds + skillLevelBonus);
    const effSkillLvl = Math.min(maxLvl, baseSkillLvl + (monEvent.skillLevelBoost || 0));

    let energyVal = getComponentValue(energyComp, effSkillLvl);
    if (cleanName === 'Minus' || cleanName.includes('Minus')) {
      const plusMinusTeamCount = memberConfigs.filter(m => m && ((m.mainSkill || m.stats?.main_skill || '').includes('Plus') || (m.mainSkill || m.stats?.main_skill || '').includes('Minus'))).length;
      if (plusMinusTeamCount < 2) return;
      const minusEnergyTbl = [0, 8, 10, 13, 17, 23, 30, 35];
      energyVal = minusEnergyTbl[Math.min(7, Math.max(1, effSkillLvl))] || 30;
    } else if (cleanName === 'Heal Pulse' || cleanName.includes('Heal Pulse')) {
      const hpTable = [0, 6, 8, 10, 13, 17, 22];
      energyVal = hpTable[Math.min(6, Math.max(1, effSkillLvl))] || 22;
    } else if (cleanName === 'Nuzzle' || cleanName.includes('Nuzzle')) {
      const nuzzleTable = [0, 9, 12, 16, 20, 27, 35];
      energyVal = nuzzleTable[Math.min(6, Math.max(1, effSkillLvl))] || 35;
    } else if (cleanName.includes('Energizing Cheer')) {
      const cheerTable = [0, 12, 15, 20, 25, 33, 44];
      energyVal = cheerTable[Math.min(6, Math.max(1, effSkillLvl))] || 44;
    }
    if (energyVal === 0) energyVal = 18; // fallback
    const energyEffMult = getComponentEffectMultiplier(monEvent.skillEffectMults, 'energy');
    energyVal *= energyEffMult;

    // Dynamic Distribution based on component target
    if (energyComp.target === 'team' || energyComp.target === 'all') {
      if (cleanName === 'Bad Dreams' || cleanName.includes('Bad Dreams') || energyVal < 0) {
        const drainAmt = Math.abs(energyVal);
        darkraiNonDarkDrain += (procs * drainAmt);
        const nonDarkCount = memberConfigs.filter(m => m && m.stats && m.stats.berry !== 'Wiki').length;
        darkraiDebuff += (procs * drainAmt * (nonDarkCount / 5));
      } else {
        totalTeamEnergyInjected += (procs * energyVal);
        pass1TeamEnergyPerProc[idx] = energyVal;
      }
    } else if (cleanName === 'Heal Pulse' || cleanName.includes('Heal Pulse')) {
      totalTeamEnergyInjected += (procs * energyVal * (2 / 5));
      pass1TeamEnergyPerProc[idx] = energyVal * (2 / 5);
    } else if (energyComp.target === 'random_ally' || cleanName.includes('Energizing Cheer') || cleanName.includes('Nuzzle') || cleanName.includes('Minus')) {
      totalTeamEnergyInjected += (procs * energyVal * 0.20);
      pass1TeamEnergyPerProc[idx] = energyVal * 0.20;
    } else if (energyComp.target === 'self' || cleanName.includes('Charge Energy')) {
      slotSelfEnergy[idx] += (procs * energyVal);
      if (morningTriggerBank) {
        slotSelfMorningBank[idx] += energyVal;
      }
      // Moonlight (Umbreon): 45% Great Success heals 1 random teammate (6.3 / 7.7 / 10.1 / 13 / 17.2 / 22.8)
      if (cleanName === 'Moonlight' || cleanName.includes('Moonlight')) {
        const moonAllyTbl = [0, 6.3, 7.7, 10.1, 13, 17.2, 22.8];
        const allyHeal = (moonAllyTbl[Math.min(6, Math.max(1, effSkillLvl))] || 22.8) * energyEffMult;
        totalTeamEnergyInjected += (procs * allyHeal * 0.45 * 0.20);
      }
    }
  });

  // Pass 1B: Mimic/Transform (Skill Copy), Nuzzle, and Skillful Help S propagating teammate Energy skills
  const SKILLFUL_HELP_ROLLS = [0, 1, 2, 2, 3, 4, 5, 6];
  memberConfigs.forEach((cfg, idx) => {
    if (!cfg) return;
    const { cleanName } = resolveSkillMetadata(cfg.mainSkill || cfg.stats.main_skill, cfg.stats.skill_variant);
    const isCopy = !!(cleanName && (cleanName.includes('Transform') || cleanName.includes('Mimic') || cleanName.includes('Skill Copy')));
    const isSkillful = !!(cleanName && cleanName.includes('Skillful Help'));
    const isNuzzle = !!(cleanName && cleanName.includes('Nuzzle'));
    if (!isCopy && !isSkillful && !isNuzzle) return;
    const monEvent = evaluateMonEventModifiers(cfg.stats, eventConfig, cfg.species, cfg.customSkill);
    let skillSubMult = 1.0;
    let speedSubReduction = 0;
    cfg.subskills.forEach(sk => {
      const l = (sk.name || '').toLowerCase().trim();
      if (l === 'skill trigger m') skillSubMult += 0.36;
      if (l === 'skill trigger s') skillSubMult += 0.18;
      if (l === 'helping speed m') speedSubReduction += 0.14;
      if (l === 'helping speed s') speedSubReduction += 0.07;
    });
    const totalSpeedRed = Math.min(0.35, speedSubReduction + (totalHelpingBonusCount * 0.05));
    const natSpeed = NATURE_FREQ_MULT[cfg.nature] ?? 1.0;
    const natSkill = NATURE_SKILL_MULT[cfg.nature] ?? 1.0;
    const baseFreq = (cfg.stats.base_freq_s || 3000) * (1 - (cfg.level - 1) * 0.002) * natSpeed * (1 - totalSpeedRed);
    const sRate = Math.min(0.95, (cfg.stats.base_skill_rate || 0.03) * skillSubMult * natSkill * (monEvent.skillTriggerMult || 1.0));
    const estProcs = ((86400 / Math.max(60, baseFreq)) * 2.0) * sRate;
    const activeOthers = memberConfigs.filter((m, oIdx) => m && oIdx !== idx).length;
    if (activeOthers > 0 && estProcs > 0) {
      let allyEnergySum = 0;
      const effLvl = Math.min(isSkillful ? 7 : 6, Math.max(1, (isMaxSkillInvestment ? (isSkillful ? 7 : 6) : (1 + (cfg.evos || 0) + (cfg.seeds || 0))) + (monEvent.skillLevelBoost || 0)));
      const rolls = isSkillful ? (SKILLFUL_HELP_ROLLS[effLvl] || 6) : effLvl;
      memberConfigs.forEach((other, oIdx) => {
        if (other && oIdx !== idx && pass1TeamEnergyPerProc[oIdx] > 0) {
          if (isCopy) {
            allyEnergySum += pass1TeamEnergyPerProc[oIdx];
          } else {
            const pTarget = Math.min(0.99, Math.max(0.01, other.stats?.base_skill_rate || 0.04));
            const pAct = 1 - Math.pow(1 - pTarget, rolls);
            allyEnergySum += pAct * pass1TeamEnergyPerProc[oIdx];
          }
        }
      });
      if (allyEnergySum > 0) {
        totalTeamEnergyInjected += (estProcs / activeOthers) * allyEnergySum;
      }
    }
  });

  // Calculate sleep energy multiplier & morning baseline from active ERB stacks:
  // Team sleep recovery is capped at 100%, except the Pokémon that has ERB unlocked, which wakes at 105% energy.
  // -Energy Recovery nature Pokémon wake at 88% when the team has 0x ERB, or 100% when teamed with >=1x ERB.
  const teamSleepEnergyMultiplier = totalERBCount > 0 ? Number(Math.min(1.70, 1 + 0.14 * totalERBCount).toFixed(2)) : 1.0;
  const morningEnergyBaseline = 100;
  const sleepBonusEnergy = totalERBCount > 0 ? 5 : 0;

  // Count active team healers for morning trigger bank modeling
  let healerCount = 0;
  let healerSum = 0;
  const plusMinusTeamCount = memberConfigs.filter(m => m && ((m.mainSkill || m.stats?.main_skill || '').includes('Plus') || (m.mainSkill || m.stats?.main_skill || '').includes('Minus'))).length;
  const hasPlusMinusSynergy = plusMinusTeamCount >= 2;
  memberConfigs.forEach(cfg => {
    if (!cfg) return;
    const { cleanName, skillData } = resolveSkillMetadata(cfg.mainSkill || cfg.stats.main_skill, cfg.stats.skill_variant);
    if (!skillData || !skillData.components) return;
    if ((cleanName === 'Minus' || cleanName.includes('Minus')) && !hasPlusMinusSynergy) return;
    const energyComp = skillData.components.find(c => c.metric_type === 'energy' && !c.component_name.includes('Target Weighting') && !c.component_name.includes('Recovery Weighting'));
    if (energyComp && (energyComp.target === 'team' || energyComp.target === 'all' || cleanName.includes('Energy for Everyone') || cleanName.includes('Lunar Blessing') || cleanName.includes('Heal Pulse') || cleanName.includes('Energizing Cheer') || cleanName.includes('Nuzzle') || (cleanName.includes('Minus') && hasPlusMinusSynergy))) {
      healerCount++;
      let sSkillLvlBonus = 0;
      cfg.subskills.forEach(sk => {
        const lower = sk.name.toLowerCase().trim();
        if (lower === 'skill level up m') sSkillLvlBonus += 2;
        if (lower === 'skill level up s') sSkillLvlBonus += 1;
      });
      const bankMax = cleanName.includes('Minus') ? 7 : 6;
      const bankLvl = isMaxSkillInvestment ? bankMax : Math.min(bankMax, 1 + cfg.evos + cfg.seeds + sSkillLvlBonus);
      let eVal = getComponentValue(energyComp, bankLvl) || 18;
      if (cleanName.includes('Heal Pulse')) {
        const hpTable = [0, 6, 8, 10, 13, 17, 22];
        eVal = (hpTable[bankLvl] || 22) * (2 / 5);
      } else if (cleanName.includes('Nuzzle')) {
        const nuzzleTable = [0, 9, 12, 16, 20, 27, 35];
        eVal = (nuzzleTable[bankLvl] || 35) * 0.20;
      } else if (cleanName.includes('Energizing Cheer')) {
        const cheerTable = [0, 12, 15, 20, 25, 33, 44];
        eVal = (cheerTable[bankLvl] || 44) * 0.20;
      } else if (cleanName.includes('Minus')) {
        const minusTable = [0, 8, 10, 13, 17, 23, 30, 35];
        eVal = (minusTable[bankLvl] || 30) * 0.20;
      }
      healerSum += eVal;
    }
  });

  const avgHealerEnergy = healerCount > 0 ? (healerSum / healerCount) : 18;
  const morningBankEnergy = (morningTriggerBank && healerCount > 0)
    ? ((healerCount >= 2 ? 2 : 1) * avgHealerEnergy)
    : 0;

  // Run dynamic energy curve simulation for EACH individual member slot!
  // Only the Pokémon with ERB wakes at 105% energy; -Energy nature wakes at 88% if 0x ERB on team; others wake at 100%.
  const memberEnergySims = memberConfigs.map((cfg, idx) => {
    if (!cfg) return null;
    const natMult = NATURE_ENERGY_MULT[cfg.nature] ?? 1.0;
    const isNonDark = cfg.stats && cfg.stats.berry !== 'Wiki';
    const memberDrain = isNonDark ? darkraiNonDarkDrain : 0;
    const memberTotalInflow = (totalTeamEnergyInjected * natMult) + (slotSelfEnergy[idx] * natMult) - memberDrain;
    const memberBank = (morningBankEnergy * natMult) + (slotSelfMorningBank[idx] * natMult);
    const memberMorningBase = cfg.hasERB ? 105 : (natMult < 1.0 && totalERBCount === 0 ? 88 : 100);
    return simulateDailyEnergyCurve(memberTotalInflow, {
      morningBase: memberMorningBase,
      hasMorningBank: !!morningTriggerBank,
      morningBankEnergy: memberBank,
      forceMaxEnergy: !!forceMaxEnergy,
      includeStandardMealRecovery: true,
      bonusMealEnergy: !!cookingMetrics.bonusMealEnergy
    });
  });

  // Fallback / Team overview sim using average
  const validSims = memberEnergySims.filter(Boolean);
  const minBedtimeEndingEnergy = validSims.length > 0 ? Math.min(...validSims.map(s => s.bedtimeEnergy)) : 100;
  const avgSpeedMult = validSims.length > 0 ? (validSims.reduce((a, b) => a + b.avgSpeedMultiplier, 0) / validSims.length) : 1.0;
  const isReadyForSleepSwap = minBedtimeEndingEnergy >= 130;

  const energySim = simulateDailyEnergyCurve(totalTeamEnergyInjected, {
    morningBase: morningEnergyBaseline,
    hasMorningBank: !!morningTriggerBank,
    morningBankEnergy,
    forceMaxEnergy: !!forceMaxEnergy,
    includeStandardMealRecovery: true,
    bonusMealEnergy: !!cookingMetrics.bonusMealEnergy
  });

  const teamEnergyMultiplier = avgSpeedMult;
  const mealEnergyTag = cookingMetrics.bonusMealEnergy ? " • +15 Dish Energy" : "";
  const erbEnergyTag = totalERBCount > 0 ? ` • ERB (105% Self / 100% Team Wake)` : "";
  const darkraiTag = darkraiDebuff > 0 ? ` • -${darkraiDebuff.toFixed(1)} Darkrai Drain (Non-Dark)` : "";
  const morningBankTag = morningBankEnergy > 0 ? ` • +${morningBankEnergy} Morning Bank` : "";
  const energyTags = `${mealEnergyTag}${erbEnergyTag}${darkraiTag}${morningBankTag}`;
  const teamEnergyStatus = `${energySim.energyTierLabel}${energyTags}`;

  // 3. Third Pass: Complete slot calculation with automatic dynamic skill effect resolution
  const membersResult = [];
  const teamIngredientBasket = {};

  // First collect base metrics for all active members (needed for cross-team extra helps & teammate berries)
  const activeMembersBase = memberConfigs.map((cfg, idx) => {
    if (!cfg) return null;
    const stats = cfg.stats;
    const monEvent = evaluateMonEventModifiers(stats, eventConfig, cfg.species, cfg.customSkill);

    const berryName = stats.berry ?? "Grepa";
    const cleanBerryName = berryName.toLowerCase().replace(/\s*berry$/, '').trim();
    let baseBerryStr = getBerryStrength(cleanBerryName, cfg.level);
    if (!baseBerryStr || isNaN(baseBerryStr)) baseBerryStr = BERRY_INFO[berryName] ?? 25;
    const berryStrengthBase = Number(baseBerryStr) || 0;

    const isExpertMode = !!(expertSettings && (
      expertSettings.useExpertSlots ||
      expertSettings.isExpertMode ||
      (typeof expertSettings.island === 'string' && expertSettings.island.includes('Expert'))
    ));
    const isMainFav = isExpertMode && (expertSettings.mainBerry === berryName || expertSettings.expertMainBerry === berryName);
    const isSubFav = isExpertMode && Array.isArray(expertSettings.subBerries || expertSettings.expertSubBerries) && (expertSettings.subBerries || expertSettings.expertSubBerries).includes(berryName);
    const isFavorite = favoriteBerries.includes(berryName);

    const isExpertFav = isMainFav || isSubFav || isFavorite;
    let berryStrengthMult = isFavorite ? 2.0 : 1.0;
    if (isExpertMode && expertSettings) {
      if (isExpertFav && expertSettings.bonus === 'berry') {
        berryStrengthMult = 2.4;
      } else if (isMainFav || isSubFav) {
        berryStrengthMult = 2.0;
      }
    }
    const finalBerryStrength = berryStrengthBase * berryStrengthMult * (monEvent.berryStrengthMult || 1.0);

    let expertSpeedBonus = 0;
    let expertSkillLvlBonus = 0;
    if (isExpertMode && expertSettings) {
      const isCyan = expertSettings.island === "Cyan Expert";
      if (isMainFav) {
        expertSpeedBonus = isCyan ? 0.20 : 0.10;
        expertSkillLvlBonus = 1;
      } else if (!isSubFav) {
        expertSpeedBonus = isCyan ? -0.35 : -0.15;
      }
    }

    let subskillSpeed = 0;
    cfg.subskills.forEach(sk => {
      const lower = sk.name.toLowerCase().trim();
      if (lower === 'helping speed m') subskillSpeed += 0.14;
      else if (lower === 'helping speed s') subskillSpeed += 0.07;
    });
    subskillSpeed += (totalHelpingBonusCount * 0.05);
    const cappedSubskillSpeed = Math.min(0.35, subskillSpeed);

    const spClean = (cfg.species || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const isEonMember = hasEonDuo && (spClean === 'latios' || spClean === 'latias');

    const ribbon = getGoodNightRibbonBonus(getMonSleepHours(cfg.mon), cfg.species);
    const lvlFactor = (501 - Math.min(cfg.level, 100)) / 500;
    const natureMult = NATURE_FREQ_MULT[cfg.nature] ?? 1.0;
    let baseFreq = stats.base_freq_s * lvlFactor * natureMult * (1 - cappedSubskillSpeed) * ribbon.freqMultiplier;
    if (isGoodCamp) {
      baseFreq = baseFreq / 1.2;
    }
    const effectiveFrequency = Math.floor((baseFreq * (1 - expertSpeedBonus)) / Math.max(0.25, monEvent.helpingSpeedMult || 1.0));
    const memberSim = memberEnergySims[idx] || energySim;
    const memberSpeedMult = memberSim.avgSpeedMultiplier;
    const helpsPerDay = (SECONDS_IN_DAY / Math.max(1, effectiveFrequency)) * memberSpeedMult;

    const ingRate = calcIngRate(stats.base_ing_rate, cfg.nature, cfg.subskills, cfg.level);

    const skillNatureMult = NATURE_SKILL_MULT[cfg.nature] ?? 1.0;
    let skillBonus = 0;
    let skillLevelBonus = expertSkillLvlBonus;
    cfg.subskills.forEach(sk => {
      const lower = sk.name.toLowerCase().trim();
      skillBonus += SUBSKILL_SKILL[lower] ?? 0;
      if (lower === "skill level up m") skillLevelBonus += 2;
      if (lower === "skill level up s") skillLevelBonus += 1;
    });
    let baseSkillRate = stats.base_skill_rate;
    if (stats.name === 'Mew') {
      baseSkillRate = getMewBaseSkillRate(cfg.mainSkill || stats.main_skill);
    }
    let actualSkillRate = baseSkillRate * skillNatureMult * (1 + skillBonus);
    if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'skill') {
      actualSkillRate *= 1.25;
    }
    actualSkillRate *= (monEvent.skillTriggerMult || 1.0);
    const expectedSkills = helpsPerDay * actualSkillRate;

    let bfsBonus = 0;
    if (cfg.subskills.some(sk => sk.name === "Berry Finding S")) bfsBonus = 1;
    const berryDropCount = stats.berry_count || (stats.specialty === "Berries" || stats.specialty === "All" ? 2 : 1);
    const totalBerryPerHelp = berryDropCount + bfsBonus + (monEvent.extraBerryDrop || 0);

    const helpsWithBerry = helpsPerDay * (1 - ingRate);
    const dailyBerries = helpsWithBerry * totalBerryPerHelp;
    const dailyBerryStrength = dailyBerries * finalBerryStrength * areaBonusMult;

    // Ingredients (flat +N extraIngDrop applies ONLY to regular ingredient helps across unlocked slots)
    const ings = stats.ingredients;
    const actualIngredients = [];
    let lvl1Opt = Array.isArray(ings.lvl1) ? ings.lvl1[0] : ings.lvl1;
    if (Array.isArray(ings.lvl1) && cfg.ingA) {
      const found1 = ings.lvl1.find(i => i.name === cfg.ingA);
      if (found1) lvl1Opt = found1;
    }
    actualIngredients.push({ lvl: 1, name: lvl1Opt.name, count: lvl1Opt.count });
    let chosen30 = (ings.lvl30 || []).find(i => i.name === cfg.ingB) || ings.lvl30?.[0];
    if (chosen30) actualIngredients.push({ lvl: 30, name: chosen30.name, count: chosen30.count });
    let chosen60 = (ings.lvl60 || []).find(i => i.name === cfg.ingC) || ings.lvl60?.[0];
    if (chosen60) actualIngredients.push({ lvl: 60, name: chosen60.name, count: chosen60.count });

    const unlockedIngredients = actualIngredients.filter(i => cfg.level >= i.lvl);
    const memberIngYields = {};
    let dailyIngredientStrength = 0;

    let expertIngBonus = 0;
    if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'ingredient') {
      expertIngBonus = stats.specialty === "Ingredients" ? 1.5 : 1.0;
    }
    const eventIngBonus = monEvent.extraIngDrop || 0;

    if (unlockedIngredients.length > 0) {
      const helpsWithIng = helpsPerDay * ingRate;
      const helpsPerSlot = helpsWithIng / unlockedIngredients.length;
      unlockedIngredients.forEach(ing => {
        const effectiveCount = ing.count + expertIngBonus + eventIngBonus;
        const slotAmt = helpsPerSlot * effectiveCount;
        memberIngYields[ing.name] = (memberIngYields[ing.name] || 0) + slotAmt;
        teamIngredientBasket[ing.name] = (teamIngredientBasket[ing.name] || 0) + (slotAmt * periodMultiplier);
      });

      // v142: Event bonus specific ingredient drop per regular ingredient help (e.g. Bountiful Banquet +1 Snackable Nuts)
      if (monEvent.extraSpecificIngs) {
        Object.entries(monEvent.extraSpecificIngs).forEach(([specIngName, specQty]) => {
          if (specIngName && specQty > 0) {
            const specAmt = helpsWithIng * specQty;
            memberIngYields[specIngName] = (memberIngYields[specIngName] || 0) + specAmt;
            teamIngredientBasket[specIngName] = (teamIngredientBasket[specIngName] || 0) + (specAmt * periodMultiplier);
          }
        });
      }

      Object.entries(memberIngYields).forEach(([name, amt]) => {
        const base = INGREDIENT_BASE_STRENGTH[name] ?? 90;
        const mealData = activeMealIngredients[name];
        if (mealData) {
          const scaledTarget = (mealData.target || 0) * cookingMetrics.effectiveTargetPotMult;
          const boostedQty = Math.min(amt, scaledTarget);
          const excessQty = Math.max(0, amt - scaledTarget);
          dailyIngredientStrength += ((boostedQty * base * mealData.multiplier) + (excessQty * base)) * cookingMetrics.dishEvalMult * areaBonusMult;
        } else {
          dailyIngredientStrength += amt * base * cookingMetrics.dishEvalMult * areaBonusMult;
        }
      });
    }

    // v2.9.0: base_inventory already includes stage carry limit regardless of catch stage
    let inventory = (stats.base_inventory || 15) + (ribbon.carryBonus || 0) + (monEvent.carryLimitBonus || 0);
    if (cfg.subskills.some(sk => sk.name === "Inventory Up L")) inventory += 18;
    if (cfg.subskills.some(sk => sk.name === "Inventory Up M")) inventory += 12;
    if (cfg.subskills.some(sk => sk.name === "Inventory Up S")) inventory += 6;
    if ((monEvent.carryLimitMult || 1.0) !== 1.0) {
      inventory = Math.round(inventory * monEvent.carryLimitMult);
    }
    if (isGoodCamp) {
      inventory = Math.floor(inventory * 1.2);
    }

    const avgIngCount = unlockedIngredients.length > 0
      ? unlockedIngredients.reduce((sum, i) => sum + i.count + expertIngBonus + eventIngBonus, 0) / unlockedIngredients.length
      : 1;
    const avgItemsPerHelp = ((1 - ingRate) * totalBerryPerHelp) + (ingRate * avgIngCount);
    const helpsToFill = inventory / Math.max(0.1, avgItemsPerHelp);
    const secondsToFull = helpsToFill * (effectiveFrequency / memberSpeedMult);
    const timeToFullPackFormatted = formatTime(Math.round(secondsToFull));

    // Skill Data & effective skill level (strictly capped at natural max level; honors Mew custom mainSkill)
    const { cleanName, skillData } = resolveSkillMetadata(cfg.mainSkill || stats.main_skill, stats.skill_variant);
    const isSkillCopyMeta = cleanName && (cleanName.includes('Transform') || cleanName.includes('Mimic') || cleanName.includes('Skill Copy'));
    let maxLvl = isSkillCopyMeta ? 7 : 6;
    if (skillData && skillData.components) {
      const availLvls = skillData.components
        .flatMap(c => (c.levels || []).map(l => l.level))
        .filter(n => Number.isFinite(n) && n > 1);
      if (availLvls.length > 0) maxLvl = Math.max(...availLvls);
    }
    const unboostedSkillLvl = isMaxSkillInvestment ? maxLvl : Math.min(maxLvl, 1 + cfg.evos + cfg.seeds + skillLevelBonus);
    const finalSkillLvl = Math.min(maxLvl, unboostedSkillLvl + (monEvent.skillLevelBoost || 0));

    const memberEventBadges = [...(monEvent.badges || [])];
    const resonanceBonus = getSkillResonanceBonus(skillData);
    if (isEonMember && resonanceBonus) {
      memberEventBadges.unshift({
        text: 'Eon Duo Synergy Active',
        cls: 'ev-badge-eon',
        title: resonanceBonus.summary || 'Canonical Eon Duo Skill Effect Boost'
      });
    }

    const spriteUrl = getSpriteFromMonData(cfg.mon);
    const hasOwnHB = cfg.subskills.some(sk => sk.name.toLowerCase().trim() === 'helping bonus');

    return {
      cfg,
      idx,
      stats,
      monEvent,
      spriteUrl,
      hasOwnHB,
      cleanSkillName: cleanName,
      skillData,
      finalSkillLvl,
      unboostedSkillLvl,
      maxSkillLvl: maxLvl,
      rawSkillLevelBoost: monEvent.skillLevelBoost || 0,
      eventBadges: memberEventBadges,
      isEonMember,
      berryName,
      finalBerryStrength,
      totalBerryPerHelp,
      bfsBonus,
      isFavorite,
      isMainFav,
      berryStrengthMult,
      effectiveFrequency,
      helpsPerDay,
      memberSim,
      memberSpeedMult,
      ingRate,
      actualSkillRate,
      expectedSkills,
      dailyBerries,
      dailyBerryStrength,
      unlockedIngredients,
      memberIngYields,
      dailyIngredientStrength,
      inventory,
      timeToFullPackFormatted
    };
  });

  // Track Outgoing and Incoming Synergy per slot for Part 2 Granular Attribution
  const synergyOutgoingMap = [[], [], [], [], []];
  const synergyIncomingMap = [[], [], [], [], []];
  const personalSkillStrArr = [0, 0, 0, 0, 0];
  const skillPanelDetailArr = [null, null, null, null, null];
  const memberRandomFillerDaily = [0, 0, 0, 0, 0];
  let teamRandomFillerDaily = 0;
  const pUnit = period === 'weekly' ? 'wk' : 'd';

  // Second pass on members: Calculate skill effects with live teammate resolution
  activeMembersBase.forEach((baseMon, idx) => {
    if (!baseMon) {
      membersResult.push(null);
      return;
    }

    const {
      cfg,
      stats,
      monEvent,
      spriteUrl,
      cleanSkillName,
      skillData,
      finalSkillLvl,
      unboostedSkillLvl,
      maxSkillLvl,
      rawSkillLevelBoost,
      eventBadges,
      berryName,
      finalBerryStrength,
      totalBerryPerHelp,
      bfsBonus,
      isFavorite,
      isMainFav,
      berryStrengthMult,
      effectiveFrequency,
      helpsPerDay,
      memberSim,
      memberSpeedMult,
      ingRate,
      actualSkillRate,
      expectedSkills,
      dailyBerries,
      dailyBerryStrength,
      memberIngYields,
      dailyIngredientStrength,
      inventory,
      timeToFullPackFormatted
    } = baseMon;

    let dailySkillStrength = 0;
    let personalDailySkillStr = 0;
    let skillDescription = "";
    let skillBreakdown = [];

    // Dynamically inspect components from skillData
    const components = skillData?.components || [];
    const isEnergizingCheerOnly = (cleanSkillName === 'Energizing Cheer S' || cleanSkillName === 'Nuzzle') && !cleanSkillName.includes('Heal Pulse');
    const berryBurstComp = components.find(c => c.metric_type === 'berries' && (c.component_name.includes('Berry') || cleanSkillName === 'Draco Meteor' || cleanSkillName.includes('Lunar Blessing')));
    const extraHelpsComp = isEnergizingCheerOnly
      ? null
      : components.find(c => c.metric_type === 'item_proc' && (c.component_name.includes('Extra Helps') || cleanSkillName.includes('Helpful') || cleanSkillName === 'Helper Boost' || cleanSkillName.includes('Helper Boost')));
    const energyComp = components.find(c => c.metric_type === 'energy' && !c.component_name.includes('Weighting'));

    // Record Energy Outgoing / Incoming Synergies from this member
    if (energyComp && (!(cleanSkillName === 'Minus' || cleanSkillName.includes('Minus')) || hasPlusMinusSynergy)) {
      const cheerTable = [0, 12, 15, 20, 25, 33, 44];
      const nuzzleTable = [0, 9, 12, 16, 20, 27, 35];
      const minusEnergyTable = [0, 8, 10, 13, 17, 23, 30, 35];
      const healPulseEnergyTable = [0, 6, 8, 10, 13, 17, 22];
      let baseE = (cleanSkillName === 'Heal Pulse' || cleanSkillName.includes('Heal Pulse'))
        ? (healPulseEnergyTable[Math.min(6, Math.max(1, finalSkillLvl))] || 22)
        : (cleanSkillName === 'Nuzzle' || cleanSkillName.includes('Nuzzle')
          ? (nuzzleTable[Math.min(6, Math.max(1, finalSkillLvl))] || 35)
          : (cleanSkillName.includes('Energizing Cheer')
            ? (cheerTable[Math.min(6, Math.max(1, finalSkillLvl))] || 44)
            : (cleanSkillName.includes('Minus')
              ? (minusEnergyTable[Math.min(7, Math.max(1, finalSkillLvl))] || 30)
              : (getComponentValue(energyComp, finalSkillLvl) || 18))));
      baseE *= getComponentEffectMultiplier(monEvent?.skillEffectMults, 'energy');

      if (cleanSkillName === 'Heal Pulse' || cleanSkillName.includes('Heal Pulse')) {
        synergyOutgoingMap[idx].push({
          type: 'heal_pulse',
          label: 'Heal Pulse',
          text: `Heal Pulse: 2 Targets x ${Math.round(baseE)} En (+Helps)`
        });
        const perMemberExpectedE = expectedSkills * (2 / 5) * baseE * periodMultiplier;
        activeMembersBase.forEach((tMon, tIdx) => {
          if (!tMon) return;
          const tNat = NATURE_ENERGY_MULT[tMon.cfg.nature] ?? 1.0;
          const incE = Math.round(perMemberExpectedE * tNat);
          if (incE > 0) {
            synergyIncomingMap[tIdx].push({
              type: 'heal_pulse_in',
              sourceNickname: cfg.nickname,
              sourceSpecies: cfg.species,
              sourceSprite: spriteUrl,
              valText: `+${incE} En`,
              badgeHtml: `<span class="synergy-chip" title="Heal Pulse: +${incE} En from ${cfg.nickname}"><img src="${spriteUrl}" class="ta-support-sprite rounded-full" alt="${cfg.nickname}" onerror="this.src='assets/pokemon/default.png'"/> <img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-chip-icon" alt="En" /> +${incE} En</span>`
            });
          }
        });
      } else if (energyComp.target === 'team' || energyComp.target === 'all' || cleanSkillName.includes('Energy for Everyone') || cleanSkillName.includes('Lunar Blessing')) {
        if (baseE > 0 && !cleanSkillName.includes('Bad Dreams')) {
          const perMemberE = expectedSkills * baseE * periodMultiplier;
          if (!berryBurstComp) {
            const isBerryJuice = cleanSkillName === 'Berry Juice' || cleanSkillName.includes('Berry Juice') || (stats?.name === 'Shuckle');
            skillPanelDetailArr[idx] = {
              kind: 'e4e',
              energyAll: Math.round(perMemberE),
              perProcE: Math.round(baseE),
              berryJuiceCount: isBerryJuice ? (expectedSkills * 0.185 * periodMultiplier) : 0
            };
          }
          synergyOutgoingMap[idx].push({
            type: 'e4e',
            label: 'E4E',
            text: `E4E: +${Math.round(baseE)} En All`
          });
          activeMembersBase.forEach((tMon, tIdx) => {
            if (!tMon) return;
            const tNat = NATURE_ENERGY_MULT[tMon.cfg.nature] ?? 1.0;
            const incE = Math.round(perMemberE * tNat);
            synergyIncomingMap[tIdx].push({
              type: 'energy_in',
              sourceNickname: cfg.nickname,
              sourceSpecies: cfg.species,
              sourceSprite: spriteUrl,
              valText: `+${incE} En`,
              badgeHtml: `<span class="synergy-chip" title="${cleanSkillName}: +${incE} En from ${cfg.nickname}"><img src="${spriteUrl}" class="ta-support-sprite rounded-full" alt="${cfg.nickname}" onerror="this.src='assets/pokemon/default.png'"/> <img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-chip-icon" alt="En" /> +${incE} En</span>`
            });
          });
        }
      } else if (energyComp.target === 'random_ally' || cleanSkillName.includes('Energizing Cheer') || cleanSkillName.includes('Nuzzle') || (cleanSkillName.includes('Minus') && hasPlusMinusSynergy)) {
        const outLbl = cleanSkillName.includes('Minus') ? 'Minus' : (cleanSkillName.includes('Nuzzle') ? 'Nuzzle' : 'Cheer');
        synergyOutgoingMap[idx].push({
          type: 'cheer',
          label: outLbl,
          text: `${outLbl}: +${Math.round(baseE)} En Target`
        });
        const perMemberExpectedE = expectedSkills * 0.20 * baseE * periodMultiplier;
        const cheerTargets = [];
        activeMembersBase.forEach((tMon, tIdx) => {
          if (!tMon) return;
          const tNat = NATURE_ENERGY_MULT[tMon.cfg.nature] ?? 1.0;
          const incE = Math.round(perMemberExpectedE * tNat);
          if (incE > 0) {
            cheerTargets.push({
              spriteUrl: tMon.spriteUrl,
              nickname: tMon.cfg.nickname,
              dailyE: incE
            });
            synergyIncomingMap[tIdx].push({
              type: 'energy_in',
              sourceNickname: cfg.nickname,
              sourceSpecies: cfg.species,
              sourceSprite: spriteUrl,
              valText: `+${incE} En`,
              badgeHtml: `<span class="synergy-chip" title="Cheer: +${incE} En from ${cfg.nickname}"><img src="${spriteUrl}" class="ta-support-sprite rounded-full" alt="${cfg.nickname}" onerror="this.src='assets/pokemon/default.png'"/> <img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-chip-icon" alt="En" /> +${incE} En</span>`
            });
          }
        });
        skillPanelDetailArr[idx] = {
          kind: 'cheer',
          perProcE: Math.round(baseE),
          totalCheerE: Math.round(expectedSkills * baseE * periodMultiplier),
          targets: cheerTargets
        };
      }
    }

    if (berryBurstComp) {
      // Count UNIQUE matching berry-type species on the active team (for Draco Meteor & Lunar Blessing)
      const sameBerryCount = Math.min(5, Math.max(1, new Set(
        activeMembersBase
          .filter(m => m && m.berryName === berryName)
          .map(m => (m.cfg.species || '').toLowerCase().trim())
      ).size));
      let selfDrop = getComponentValue(berryBurstComp, finalSkillLvl, sameBerryCount);
      let teamDrop = getComponentTeamBonus(berryBurstComp, finalSkillLvl, sameBerryCount);
      if (selfDrop === 0) {
        selfDrop = finalSkillLvl >= 6 ? 21 : (finalSkillLvl >= 4 ? 16 : 11);
        teamDrop = finalSkillLvl >= 6 ? 5 : (finalSkillLvl >= 4 ? 3 : 2);
      }
      // Canonical DB Duo / Resonance bonus (e.g. Draco Meteor: Latias #380 on Team -> extraSelfBerries)
      const dracoResonance = applySkillResonanceBonus(skillData, finalSkillLvl, teamSpeciesSet, { selfBerries: selfDrop });
      if (dracoResonance.applied) {
        selfDrop = dracoResonance.selfBerries;
      }
      const berryEffMult = getComponentEffectMultiplier(monEvent?.skillEffectMults, 'berries');
      selfDrop *= berryEffMult;
      teamDrop *= berryEffMult;

      // Mimikyu Disguise (Berry Burst): 18.5% chance per proc for 3x Great Success (capped at once per day)
      const isDisguiseBurst = cleanSkillName.includes('Disguise') || (cfg.mainSkill || '').includes('Disguise');
      const burstEffectiveProcs = isDisguiseBurst
        ? (expectedSkills + 2 * (1 - Math.pow(1 - 0.185, Math.max(0, expectedSkills))))
        : expectedSkills;

      const selfBerryDaily = burstEffectiveProcs * selfDrop;
      const selfBerryStr = selfBerryDaily * finalBerryStrength * areaBonusMult;
      dailySkillStrength += selfBerryStr;
      personalDailySkillStr += selfBerryStr;

      // Draw from exact active teammates
      let teamBerryStrTotal = 0;
      let otherTeammateDrops = 0;
      let otherCount = 0;
      const bCleanSelf = berryName.toLowerCase().replace(/\s*berry$/, '').trim();
      const berryHarvestByType = {
        [bCleanSelf]: (selfBerryDaily * periodMultiplier)
      };

      activeMembersBase.forEach((other, oIdx) => {
        if (oIdx !== idx && other) {
          otherCount++;
          const otherBerryStr = other.finalBerryStrength * areaBonusMult;
          const otherDrawDaily = burstEffectiveProcs * teamDrop;
          const otherStrGain = otherDrawDaily * otherBerryStr;
          teamBerryStrTotal += otherStrGain;
          otherTeammateDrops += otherDrawDaily;

          const oBerryClean = (other.berryName || 'grepa').toLowerCase().replace(/\s*berry$/, '').trim();
          berryHarvestByType[oBerryClean] = (berryHarvestByType[oBerryClean] || 0) + (otherDrawDaily * periodMultiplier);
        }
      });

      // If less than 4 teammates, fill missing with baseline
      if (otherCount < 4) {
        const missingCount = 4 - otherCount;
        const fallbackDrawDaily = missingCount * burstEffectiveProcs * teamDrop;
        const fallbackStr = fallbackDrawDaily * finalBerryStrength * areaBonusMult;
        teamBerryStrTotal += fallbackStr;
        otherTeammateDrops += fallbackDrawDaily;
        berryHarvestByType[bCleanSelf] = (berryHarvestByType[bCleanSelf] || 0) + (fallbackDrawDaily * periodMultiplier);
      }

      dailySkillStrength += teamBerryStrTotal;
      synergyOutgoingMap[idx].push({
        type: 'berry_pull',
        label: cleanSkillName,
        text: `Teammate Berries Harvested: +${(otherTeammateDrops * periodMultiplier).toFixed(1)} berries (+${Math.round(teamBerryStrTotal * periodMultiplier).toLocaleString()} Str)`
      });

      const bClean = bCleanSelf;
      skillDescription = `+${(selfBerryDaily * periodMultiplier).toFixed(1)} Berries/Self + exact team drops`;
      skillBreakdown = [
        {
          type: 'berry_self',
          formatted: `<span style="display:inline-flex; align-items:center; gap:3px;"><img src="assets/berries/${bClean}.png" style="width:16px;height:16px;vertical-align:middle;object-fit:contain;" onerror="this.style.display='none'"/><span style="color:#16a34a; font-weight:800;">+${(selfBerryDaily * periodMultiplier).toFixed(1)} Berries/${periodMultiplier === 7 ? 'wk' : 'day'}</span></span> <span style="color:#0ea5e9; font-weight:700;">(Self: +${Math.round(selfBerryStr * periodMultiplier).toLocaleString()} Str)</span>`
        },
        {
          type: 'berry_team',
          formatted: `<span style="display:inline-flex; align-items:center; gap:3px;"><img src="assets/berries/${bClean}.png" style="width:16px;height:16px;vertical-align:middle;object-fit:contain;" onerror="this.style.display='none'"/><span style="color:#16a34a; font-weight:800;">+${(otherTeammateDrops * periodMultiplier).toFixed(1)} Team Berries/${periodMultiplier === 7 ? 'wk' : 'day'}</span></span> <span style="color:#0ea5e9; font-weight:700;">(Team: +${Math.round(teamBerryStrTotal * periodMultiplier).toLocaleString()} Str)</span>`
        }
      ];

      let burstTeamEnergy = 0;
      if (energyComp) {
        const eVal = (getComponentValue(energyComp, finalSkillLvl) || 5) * getComponentEffectMultiplier(monEvent?.skillEffectMults, 'energy');
        const dailyEnergy = expectedSkills * eVal * periodMultiplier;
        burstTeamEnergy = Math.round(dailyEnergy);
        skillBreakdown.push({
          type: 'energy',
          formatted: `<span style="color:#10b981; font-weight:800; display:inline-flex; align-items:center; gap:3px;">${renderIcon('heartPulse', { className: 'icon-emerald' })} +${dailyEnergy.toFixed(1)} Energy/${periodMultiplier === 7 ? 'wk' : 'day'}</span> <span style="color:#64748b; font-weight:600;">(Team)</span>`
        });
      }

      skillPanelDetailArr[idx] = {
        kind: (cleanSkillName.includes('Lunar Blessing') || burstTeamEnergy > 0) ? 'lunar_blessing' : 'berry_burst',
        selfStr: Math.round(selfBerryStr * periodMultiplier),
        totalStr: Math.round((selfBerryStr + teamBerryStrTotal) * periodMultiplier),
        berryHarvestByType,
        teamEnergy: burstTeamEnergy
      };
    } else if (cleanSkillName.includes('Helper Boost')) {
      // INSTANT_TEAM_HELPS (Helper Boost: Raikou, Entei, Suicune) - count unique matching species in team[5]
      const uniqueMatchingSpecies = new Set(
        activeMembersBase
          .filter(m => m && m.berryName === berryName)
          .map(m => (m.cfg.species || '').toLowerCase().trim())
      ).size;
      const clampedUnique = Math.min(5, Math.max(1, uniqueMatchingSpecies));
      // Official Serebii Helper Boost per-level x unique same-type species table (Lv.1-6)
      const HELPER_BOOST_TABLE = {
        1: [0, 2, 2, 3, 4, 6],
        2: [0, 3, 3, 4, 5, 7],
        3: [0, 3, 3, 5, 6, 8],
        4: [0, 4, 4, 6, 7, 9],
        5: [0, 4, 5, 7, 8, 10],
        6: [0, 5, 6, 8, 9, 11]
      };
      const hbRow = HELPER_BOOST_TABLE[Math.min(6, Math.max(1, finalSkillLvl))] || HELPER_BOOST_TABLE[6];
      const extraHelpsPerMember = hbRow[clampedUnique] * getComponentEffectMultiplier(monEvent?.skillEffectMults, 'extra_helps');
      const totalHelpsGranted = expectedSkills * extraHelpsPerMember * 5;

      let totalExtraStr = 0;
      let totalTeammateExtraStr = 0;
      let totalExtraBerries = 0;
      const totalExtraIngs = {};
      const beneficiariesList = [];

      activeMembersBase.forEach((targetMon, tIdx) => {
        const mon = targetMon || baseMon;
        const shareHelps = expectedSkills * extraHelpsPerMember;
        const monBerryDrops = shareHelps * (1 - mon.ingRate) * mon.totalBerryPerHelp;
        const monBerryStr = monBerryDrops * mon.finalBerryStrength * areaBonusMult;
        let monIngStr = 0;
        const monIngHelps = shareHelps * mon.ingRate;
        const monIngMap = {};
        if (mon.unlockedIngredients.length > 0) {
          const perSlot = monIngHelps / mon.unlockedIngredients.length;
          mon.unlockedIngredients.forEach(ing => {
            const count = perSlot * ing.count;
            totalExtraIngs[ing.name] = (totalExtraIngs[ing.name] || 0) + count;
            monIngMap[ing.name] = (monIngMap[ing.name] || 0) + count;
            const baseStr = INGREDIENT_BASE_STRENGTH[ing.name] ?? 90;
            monIngStr += (count * baseStr * cookingMetrics.dishEvalMult * areaBonusMult);
          });
        }
        const monTotalGain = monBerryStr + monIngStr;
        totalExtraBerries += monBerryDrops;
        totalExtraStr += monTotalGain;
        if (tIdx === idx) {
          personalDailySkillStr += monTotalGain;
        } else {
          totalTeammateExtraStr += monTotalGain;
        }
        if (targetMon) {
          const tBerrySlug = (targetMon.berryName || 'grepa').toLowerCase().replace(/\s*berry$/, '').trim();
          const bonusBerries = (monBerryDrops * periodMultiplier).toFixed(1);
          const totalMonIngCount = Object.values(monIngMap).reduce((a, b) => a + b, 0) * periodMultiplier;
          const bonusIngs = totalMonIngCount.toFixed(1);
          const topIngEntry = Object.entries(monIngMap).sort((a, b) => b[1] - a[1])[0];
          const topIngName = topIngEntry ? topIngEntry[0] : (targetMon.unlockedIngredients?.[0]?.name || 'Fancy Apple');
          const topIngSlug = slugify(topIngName);
          const bonusStr = Math.round(monTotalGain * periodMultiplier).toLocaleString();

          beneficiariesList.push({
            spriteUrl: targetMon.spriteUrl,
            nickname: targetMon.cfg.nickname,
            helps: (shareHelps * periodMultiplier).toFixed(1),
            berrySlug: tBerrySlug,
            berryCount: bonusBerries,
            ings: Object.entries(monIngMap).map(([iName, cnt]) => ({
              slug: slugify(iName),
              name: iName,
              count: (cnt * periodMultiplier).toFixed(1)
            }))
          });
          const helpsVal = Math.round(shareHelps * periodMultiplier);
          if (helpsVal > 0 || monTotalGain > 0) {
            synergyIncomingMap[tIdx].push({
              type: 'boost_in',
              sourceNickname: cfg.nickname,
              sourceSpecies: cfg.species,
              sourceSprite: spriteUrl,
              valText: `+${bonusBerries} ${targetMon.berryName} · +${bonusIngs} ${topIngName} (+${bonusStr} Str)`,
              badgeHtml: `<span class="synergy-chip" title="${cleanSkillName} from ${cfg.nickname}: +${bonusBerries} ${targetMon.berryName} Berries · +${bonusIngs} ${topIngName} (+${bonusStr} Str)"><img src="${spriteUrl}" class="ta-chip-icon rounded-full" alt="${cfg.nickname}" onerror="this.src='assets/pokemon/default.png'" /> <img src="assets/berries/${tBerrySlug}.png" class="ta-chip-icon" alt="${targetMon.berryName}" /> +${bonusBerries} &middot; <img src="assets/ingredients/${topIngSlug}.png" class="ta-chip-icon" alt="${topIngName}" /> +${bonusIngs} (<img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-chip-icon" alt="Str" /> +${bonusStr})</span>`
            });
          }
        }
      });

      dailySkillStrength += totalExtraStr;
      skillPanelDetailArr[idx] = {
        kind: 'extra_helps',
        helpsPerProc: Math.round(extraHelpsPerMember),
        totalStr: Math.round(totalExtraStr * periodMultiplier),
        beneficiaries: beneficiariesList
      };
      const typeLabel = berryName === 'Grepa' ? 'Electric' : (berryName === 'Leppa' ? 'Fire' : (berryName === 'Oran' ? 'Water' : berryName));
      synergyOutgoingMap[idx].push({
        type: 'helper_boost',
        label: 'Helper Boost',
        text: `Boost: +${Math.round(extraHelpsPerMember)} Helps ${typeLabel}`
      });

      const bClean = berryName.toLowerCase().replace(/\s*berry$/, '').trim();
      const ingIconsSnippet = Object.entries(totalExtraIngs).slice(0, 3).map(([iName, amt]) => {
        const slug = slugify(iName);
        return `<img src="assets/ingredients/${slug}.png" style="width:16px;height:16px;vertical-align:middle;" onerror="this.style.display='none'"/>+${(amt * periodMultiplier).toFixed(1)}`;
      }).join(' ');

      skillBreakdown = [
        {
          type: 'extra_helps',
          formatted: `<div style="display:flex; align-items:center; gap:3px; flex-wrap:wrap;"><img src="assets/berries/${bClean}.png" style="width:16px;height:16px;vertical-align:middle;"/>+${(totalExtraBerries * periodMultiplier).toFixed(1)} ${ingIconsSnippet}</div>`
        },
        {
          type: 'strength',
          formatted: `+${Math.round(totalExtraStr * periodMultiplier).toLocaleString()} Str (${clampedUnique} Unique ${typeLabel})`
        }
      ];
      skillDescription = `+${Math.round(totalExtraStr * periodMultiplier).toLocaleString()} Str`;
    } else if (extraHelpsComp) {
      // EXTRA_HELPFUL_TARGETED (Extra Helpful S & Heal Pulse extra helps)
      let helpsCount = getComponentValue(extraHelpsComp, finalSkillLvl);
      if (helpsCount === 0) helpsCount = 6 + (finalSkillLvl - 1);
      if (cleanSkillName === 'Heal Pulse' || cleanSkillName.includes('Heal Pulse')) {
        const hpResonance = applySkillResonanceBonus(skillData, finalSkillLvl, teamSpeciesSet, { helpsPerTarget: helpsCount });
        helpsCount = (hpResonance.applied ? hpResonance.helpsPerTarget : helpsCount) * (hpResonance.resonanceBonus?.targets || 2);
      }
      helpsCount *= getComponentEffectMultiplier(monEvent?.skillEffectMults, 'extra_helps');
      const totalHelpsGranted = expectedSkills * helpsCount;

      let totalExtraStr = 0;
      let totalExtraBerries = 0;
      const totalExtraIngs = {};
      const extraBerryByType = {};
      const beneficiariesList = [];

      activeMembersBase.forEach((targetMon, tIdx) => {
        const mon = targetMon || baseMon;
        const shareHelps = totalHelpsGranted / 5;
        const monBerryDrops = shareHelps * (1 - mon.ingRate) * mon.totalBerryPerHelp;
        const monBerryStr = monBerryDrops * mon.finalBerryStrength * areaBonusMult;
        const tBerrySlug = (mon.berryName || 'grepa').toLowerCase().replace(/\s*berry$/, '').trim();
        extraBerryByType[tBerrySlug] = (extraBerryByType[tBerrySlug] || 0) + (monBerryDrops * periodMultiplier);
        let monIngStr = 0;

        const monIngHelps = shareHelps * mon.ingRate;
        const monIngMap = {};
        if (mon.unlockedIngredients.length > 0) {
          const perSlot = monIngHelps / mon.unlockedIngredients.length;
          mon.unlockedIngredients.forEach(ing => {
            const count = perSlot * ing.count;
            totalExtraIngs[ing.name] = (totalExtraIngs[ing.name] || 0) + count;
            monIngMap[ing.name] = (monIngMap[ing.name] || 0) + count;
            const baseStr = INGREDIENT_BASE_STRENGTH[ing.name] ?? 90;
            monIngStr += (count * baseStr * cookingMetrics.dishEvalMult * areaBonusMult);
          });
        }
        const monTotalGain = monBerryStr + monIngStr;
        totalExtraBerries += monBerryDrops;
        totalExtraStr += monTotalGain;
        if (tIdx === idx) {
          personalDailySkillStr += monTotalGain;
        }
        if (targetMon) {
          const bonusBerries = (monBerryDrops * periodMultiplier).toFixed(1);
          const totalMonIngCount = Object.values(monIngMap).reduce((a, b) => a + b, 0) * periodMultiplier;
          const bonusIngs = totalMonIngCount.toFixed(1);
          const topIngEntry = Object.entries(monIngMap).sort((a, b) => b[1] - a[1])[0];
          const topIngName = topIngEntry ? topIngEntry[0] : (targetMon.unlockedIngredients?.[0]?.name || 'Fancy Apple');
          const topIngSlug = slugify(topIngName);
          const bonusStr = Math.round(monTotalGain * periodMultiplier).toLocaleString();

          beneficiariesList.push({
            spriteUrl: targetMon.spriteUrl,
            nickname: targetMon.cfg.nickname,
            helps: (shareHelps * periodMultiplier).toFixed(1),
            berrySlug: tBerrySlug,
            berryCount: bonusBerries,
            ings: Object.entries(monIngMap).map(([iName, cnt]) => ({
              slug: slugify(iName),
              name: iName,
              count: (cnt * periodMultiplier).toFixed(1)
            }))
          });
          const helpsVal = Math.round(shareHelps * periodMultiplier);
          if (helpsVal > 0 || monTotalGain > 0) {
            synergyIncomingMap[tIdx].push({
              type: 'boost_in',
              sourceNickname: cfg.nickname,
              sourceSpecies: cfg.species,
              sourceSprite: spriteUrl,
              valText: `+${bonusBerries} ${targetMon.berryName} · +${bonusIngs} ${topIngName} (+${bonusStr} Str)`,
              badgeHtml: `<span class="synergy-chip" title="${cleanSkillName} from ${cfg.nickname}: +${bonusBerries} ${targetMon.berryName} Berries · +${bonusIngs} ${topIngName} (+${bonusStr} Str)"><img src="${spriteUrl}" class="ta-support-sprite rounded-full" alt="${cfg.nickname}" onerror="this.src='assets/pokemon/default.png'" /> <img src="assets/berries/${tBerrySlug}.png" class="ta-chip-icon" alt="${targetMon.berryName}" /> +${bonusBerries} &middot; <img src="assets/ingredients/${topIngSlug}.png" class="ta-chip-icon" alt="${topIngName}" /> +${bonusIngs} (<img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-chip-icon" alt="Str" /> +${bonusStr})</span>`
            });
          }
        }
      });

      dailySkillStrength += totalExtraStr;
      if (cleanSkillName === 'Heal Pulse' || cleanSkillName.includes('Heal Pulse')) {
        const healPulseEnergyTable = [0, 6, 8, 10, 13, 17, 22];
        const perTargetE = (healPulseEnergyTable[Math.min(6, Math.max(1, finalSkillLvl))] || 22) * getComponentEffectMultiplier(monEvent?.skillEffectMults, 'energy');
        const otherTargets = activeMembersBase.filter((om, oIdx) => om && oIdx !== idx);
        const targetPool = otherTargets.length >= 2 ? otherTargets.slice(0, 2) : activeMembersBase.filter(Boolean).slice(0, 2);
        skillPanelDetailArr[idx] = {
          kind: 'heal_pulse',
          perProcTargetE: Math.round(perTargetE),
          totalPerTargetE: Math.round(perTargetE * expectedSkills * periodMultiplier),
          perTargetE: Math.round(perTargetE * expectedSkills * periodMultiplier),
          targets: targetPool.map(tm => ({
            spriteUrl: tm.spriteUrl,
            nickname: tm.cfg.nickname
          })),
          totalStr: Math.round(totalExtraStr * periodMultiplier),
          extraBerryByType,
          extraIngs: Object.entries(totalExtraIngs).map(([iName, cnt]) => ({
            slug: slugify(iName),
            name: iName,
            count: (cnt * periodMultiplier).toFixed(1)
          }))
        };
      } else {
        skillPanelDetailArr[idx] = {
          kind: 'extra_helps',
          helpsPerProc: Math.round(helpsCount),
          totalStr: Math.round(totalExtraStr * periodMultiplier),
          beneficiaries: beneficiariesList
        };
        synergyOutgoingMap[idx].push({
          type: 'extra_helps',
          label: cleanSkillName,
          text: `Extra Helps: +${Math.round(helpsCount)} Helps`
        });
      }

      const bClean = berryName.toLowerCase().replace(/\s*berry$/, '').trim();
      let ingIconsSnippet = Object.entries(totalExtraIngs).slice(0, 3).map(([iName, amt]) => {
        const slug = slugify(iName);
        return `<img src="assets/ingredients/${slug}.png" style="width:16px;height:16px;vertical-align:middle;" onerror="this.style.display='none'"/>+${(amt * periodMultiplier).toFixed(1)}`;
      }).join(' ');

      skillBreakdown = [
        {
          type: 'extra_helps',
          formatted: `<div style="display:flex; align-items:center; gap:3px; flex-wrap:wrap;"><img src="assets/berries/${bClean}.png" style="width:16px;height:16px;vertical-align:middle;"/>+${(totalExtraBerries * periodMultiplier).toFixed(1)} ${ingIconsSnippet}</div>`
        },
        {
          type: 'strength',
          formatted: `+${Math.round(totalExtraStr * periodMultiplier).toLocaleString()} Str`
        }
      ];

      if (energyComp) {
        const cheerTable = [0, 12, 15, 20, 25, 33, 44];
        const nuzzleTable = [0, 9, 12, 16, 20, 27, 35];
        const healPulseEnergyTable = [0, 6, 8, 10, 13, 17, 22];
        const baseE = (cleanSkillName === 'Heal Pulse' || cleanSkillName.includes('Heal Pulse'))
          ? (healPulseEnergyTable[Math.min(6, Math.max(1, finalSkillLvl))] || 22) * 2
          : (cleanSkillName.includes('Nuzzle')
            ? (nuzzleTable[Math.min(6, Math.max(1, finalSkillLvl))] || 35)
            : (cleanSkillName.includes('Energizing Cheer')
              ? (cheerTable[Math.min(6, Math.max(1, finalSkillLvl))] || 44)
              : (getComponentValue(energyComp, finalSkillLvl) || 18)));
        const eVal = baseE * getComponentEffectMultiplier(monEvent?.skillEffectMults, 'energy');
        const dailyEnergy = expectedSkills * eVal * periodMultiplier;
        skillBreakdown.unshift({
          type: 'energy',
          formatted: `<span style="color:#10b981; font-weight:800; display:inline-flex; align-items:center; gap:3px;">${renderIcon('heartPulse', { className: 'icon-emerald' })} +${dailyEnergy.toFixed(1)} Energy/${periodMultiplier === 7 ? 'wk' : 'day'}</span> <span style="color:#64748b; font-weight:600;">(2 Lowest Allies)</span>`
        });
      }

      skillDescription = `+${Math.round(totalExtraStr * periodMultiplier).toLocaleString()} Str`;
    } else if (cleanSkillName.includes("Psystrike") || components.some(c => c.metric_type === 'zone_multiplier')) {
      const directComp = components.find(c => c.metric_type === 'strength');
      const zoneComp = components.find(c => c.metric_type === 'zone_multiplier');
      const strEffMult = getComponentEffectMultiplier(monEvent?.skillEffectMults, 'strength');

      let directDamage = getComponentValue(directComp, finalSkillLvl);
      if (directDamage === 0) directDamage = 1408;
      directDamage *= strEffMult;
      const directDaily = expectedSkills * directDamage;
      const directStr = directDaily * areaBonusMult;

      let procBonusPercent = getComponentValue(zoneComp, finalSkillLvl);
      if (procBonusPercent === 0) procBonusPercent = 0.6;
      procBonusPercent *= strEffMult;
      const P = expectedSkills;
      const rawTcap = (P * procBonusPercent > 0) ? (24 / (P * procBonusPercent)) : 7;
      const T_cap = Math.min(7, rawTcap);
      const rampAvg = (Math.min(24, P * procBonusPercent * T_cap) / 2) * T_cap;
      const plateauAvg = 24 * (7 - T_cap);
      const B_avg = (rampAvg + plateauAvg) / 7;

      // Detect all Mago Berry producers across all 5 slots (e.g., Gardevoir, Espeon, Mewtwo)
      let totalTeamMagoBerryDailyStr = 0;
      activeMembersBase.forEach(member => {
        if (member) {
          const mBerry = member.berryName || member.stats?.berry;
          if (mBerry && mBerry.toLowerCase().includes("mago")) {
            totalTeamMagoBerryDailyStr += member.dailyBerryStrength;
          }
        }
      });

      const teamZoneBonusDailyStr = totalTeamMagoBerryDailyStr * (B_avg / 100);
      dailySkillStrength += (directStr + teamZoneBonusDailyStr);
      personalDailySkillStr += directStr;

      skillDescription = `+${Math.round((directStr + teamZoneBonusDailyStr) * periodMultiplier).toLocaleString()} Str`;
      skillBreakdown = [
        {
          type: 'strength',
          formatted: `${renderIcon('sparkles', { className: 'icon-purple' })} +${Math.round(directStr * periodMultiplier).toLocaleString()} Str`
        },
        {
          type: 'berry_zone',
          formatted: `${renderIcon('orbit', { className: 'icon-purple' })} +${Math.round(teamZoneBonusDailyStr * periodMultiplier).toLocaleString()} Berry Zone Str (${B_avg.toFixed(1)}% Ave Str)`
        }
      ];
    } else if (cleanSkillName.includes('Transform') || cleanSkillName.includes('Mimic') || cleanSkillName.includes('Skill Copy')) {
      // SKILL_COPY (Transform / Mimic: Ditto, Mr. Mime, Lv. 1-7):
      // Average of copying the other 4 active teammates' main skills at Math.min(targetMaxLvl, copierSkillLvl),
      // propagating ALL 6 channels: Direct Strength, Tasty Chance %, Pot Expansion, Ingredients, Dream Shards, Energy.
      let copyDirectStrDaily = 0;
      let copyPotDaily = 0;
      let copyTastyDaily = 0;
      let copyShardsDaily = 0;
      let copyIngDaily = 0;
      let copyTeamEnergyDaily = 0;
      let otherActiveCount = 0;
      const otherList = activeMembersBase.filter((other, oIdx) => oIdx !== idx && other);
      otherActiveCount = otherList.length;

      if (otherActiveCount > 0) {
        const weightPerAlly = expectedSkills / otherActiveCount;
        otherList.forEach(other => {
          const oSkillClean = other.cleanSkillName || '';
          const isOtherCopy = oSkillClean.includes('Transform') || oSkillClean.includes('Mimic') || oSkillClean.includes('Skill Copy');
          if (isOtherCopy) {
            // Canonical in-game fallback: copying Skill Copy executes Charge Strength S at copier's level
            const csFallbackTbl = [0, 400, 569, 785, 1083, 1496, 2066, 3002];
            copyDirectStrDaily += weightPerAlly * (csFallbackTbl[Math.min(7, Math.max(1, finalSkillLvl))] || 2066) * areaBonusMult;
            return;
          }
          const clampedCopyLvl = Math.min(other.maxSkillLvl || 6, finalSkillLvl);
          // Check if copied teammate skill restores team/ally energy (E4E, Lunar Blessing, Berry Juice, Heal Pulse, Cheer, Nuzzle, Minus)
          const oEnComp = (other.skillData?.components || []).find(c => c.metric_type === 'energy' && !c.component_name.includes('Weighting'));
          if (oEnComp && !oSkillClean.includes('Bad Dreams') && !oSkillClean.includes('Charge Energy') && (!(oSkillClean.includes('Minus')) || hasPlusMinusSynergy)) {
            const cheerTbl = [0, 12, 15, 20, 25, 33, 44];
            const nuzzleTbl = [0, 9, 12, 16, 20, 27, 35];
            const hpTbl = [0, 6, 8, 10, 13, 17, 22];
            const minusTbl = [0, 8, 10, 13, 17, 23, 30, 35];
            const isTeamE = oEnComp.target === 'team' || oEnComp.target === 'all' || oSkillClean.includes('Energy for Everyone') || oSkillClean.includes('Lunar Blessing') || oSkillClean.includes('Berry Juice');
            const isHpE = oSkillClean.includes('Heal Pulse');
            const isNuzE = oSkillClean.includes('Nuzzle');
            const isChrE = oSkillClean.includes('Energizing Cheer') || oEnComp.target === 'random_ally';
            const isMinE = oSkillClean.includes('Minus');
            if (isTeamE || isHpE || isNuzE || isChrE || isMinE) {
              let ePerProc = isHpE
                ? (hpTbl[Math.min(6, clampedCopyLvl)] || 22) * 2
                : (isNuzE
                  ? (nuzzleTbl[Math.min(6, clampedCopyLvl)] || 35)
                  : (isChrE
                    ? (cheerTbl[Math.min(6, clampedCopyLvl)] || 44)
                    : (isMinE
                      ? (minusTbl[Math.min(7, clampedCopyLvl)] || 30)
                      : (getComponentValue(oEnComp, clampedCopyLvl) || 18) * 5)));
              ePerProc *= getComponentEffectMultiplier(monEvent?.skillEffectMults, 'energy');
              copyTeamEnergyDaily += weightPerAlly * ePerProc;
            }
          }
          const otherSim = calcProduction(
            other.cfg.species,
            other.cfg.level,
            other.cfg.nature,
            other.cfg.subskills.filter(s => {
              const l = (s.name || '').toLowerCase();
              return l !== 'skill level up m' && l !== 'skill level up s';
            }),
            other.cfg.ingB,
            other.cfg.ingC,
            0,
            Math.max(0, clampedCopyLvl - 1),
            favoriteBerries,
            areaBonus,
            false,
            activeMealIngredients,
            expertSettings,
            eventConfig ? { ...eventConfig, _period: 'daily', _overrideExpectedSkills: 1 } : { rules: [], _period: 'daily', _overrideExpectedSkills: 1 },
            other.cfg.mainSkill,
            other.cfg.ingA
          );
          let procDirectStr = otherSim.dailySkillStrength || 0;
          if (Array.isArray(otherSim.skillYields)) {
            otherSim.skillYields.forEach(y => {
              if (!y) return;
              const txt = y.formatted || '';
              if (y.type === 'ingredients') {
                procDirectStr = Math.max(0, procDirectStr - (y.rawStr || 0));
                if (y.isDrawSkill && Array.isArray(y.drawPool) && y.drawShare > 0) {
                  y.drawPool.forEach(ingName => {
                    const addQty = weightPerAlly * y.drawShare;
                    teamIngredientBasket[ingName] = (teamIngredientBasket[ingName] || 0) + (addQty * periodMultiplier);
                    memberIngYields[ingName] = (memberIngYields[ingName] || 0) + addQty;
                    copyIngDaily += addQty;
                  });
                } else if (!y.isDrawSkill && y.dailyYield > 0) {
                  const addFill = weightPerAlly * y.dailyYield;
                  memberRandomFillerDaily[idx] += addFill;
                  teamRandomFillerDaily += addFill;
                  copyIngDaily += addFill;
                }
              } else if (y.type === 'berries_self' && y.skillBerryStrength > 0) {
                // Copier triggers Berry Burst / Lunar Blessing using its own berry strength
                const copierSelfStr = (y.dailyYield || y.value || 0) * baseMon.finalBerryStrength * areaBonusMult;
                procDirectStr = Math.max(0, procDirectStr - y.skillBerryStrength) + copierSelfStr;
              } else if (y.type === 'berries_team' && (y.dailyYield || y.value) > 0) {
                // Include the 4 teammates' berry burst strength (omitted by Solo calcProduction)
                const perAllyBerries = (y.dailyYield || y.value) / 4;
                let teamBurstStr = 0;
                activeMembersBase.forEach((tm, tIdx) => {
                  if (tm && tIdx !== idx) teamBurstStr += perAllyBerries * tm.finalBerryStrength * areaBonusMult;
                });
                procDirectStr += teamBurstStr;
              } else if (y.type === 'dream_shards' && y.dailyYield > 0) {
                copyShardsDaily += weightPerAlly * y.dailyYield;
              }
              if (txt.includes('Pot Size') || txt.includes('Pot/') || /\+[\d.]+\s*Pot\b/i.test(txt)) {
                const mPot = txt.match(/\+([\d.]+)\s*Pot/i);
                if (mPot) copyPotDaily += weightPerAlly * (parseFloat(mPot[1]) || 0);
              }
              if (txt.includes('Tasty Chance') || txt.includes('Crit Rate')) {
                const mTasty = txt.match(/\+([\d.]+)%\s*(Tasty|Crit)/i);
                if (mTasty) copyTastyDaily += weightPerAlly * (parseFloat(mTasty[1]) || 0);
              }
            });
          }
          copyDirectStrDaily += weightPerAlly * procDirectStr;
        });
      }

      dailySkillStrength = copyDirectStrDaily;
      personalDailySkillStr = dailySkillStrength;
      skillBreakdown = [];
      if (copyTeamEnergyDaily > 0.5) {
        const totalCopiedEn = Math.round(copyTeamEnergyDaily * periodMultiplier);
        const perMemberCopiedEn = (copyTeamEnergyDaily / 5) * periodMultiplier;
        skillBreakdown.push({
          type: 'energy_copied',
          dailyYield: totalCopiedEn,
          formatted: `<img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-chip-icon" alt="En"/> +${totalCopiedEn.toLocaleString()} En/${periodMultiplier === 7 ? 'wk' : 'd'} (Copied)`
        });
        activeMembersBase.forEach((tMon, tIdx) => {
          if (!tMon) return;
          const tNat = NATURE_ENERGY_MULT[tMon.cfg.nature] ?? 1.0;
          const incE = Math.round(perMemberCopiedEn * tNat);
          if (incE > 0) {
            synergyIncomingMap[tIdx].push({
              type: 'energy_in',
              sourceNickname: cfg.nickname,
              sourceSpecies: cfg.species,
              sourceSprite: spriteUrl,
              valText: `+${incE} En`,
              badgeHtml: `<span class="synergy-chip" title="Mimic Copied Energy: +${incE} En from ${cfg.nickname}"><img src="${spriteUrl}" class="ta-support-sprite rounded-full" alt="${cfg.nickname}" onerror="this.src='assets/pokemon/default.png'"/> <img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-chip-icon" alt="En" /> +${incE} En</span>`
            });
          }
        });
      }
      if (copyDirectStrDaily > 0) {
        skillBreakdown.push({
          type: 'strength',
          formatted: `<img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-chip-icon" alt="Str"/> +${Math.round(copyDirectStrDaily * periodMultiplier).toLocaleString()} Str (Copied)`
        });
      }
      if (copyTastyDaily > 0.05) {
        skillBreakdown.push({
          type: 'tasty_chance',
          formatted: `<img src="assets/icons/Sleep_Tasty_Icon_S.png" class="ta-chip-icon" alt="Crit"/> +${(copyTastyDaily * periodMultiplier).toFixed(1)}% Crit Rate (Copied)`
        });
      }
      if (copyPotDaily > 0.05) {
        skillBreakdown.push({
          type: 'pot_size',
          formatted: `<img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-chip-icon" alt="Pot"/> +${(copyPotDaily * periodMultiplier).toFixed(1)} Pot (Copied)`
        });
      }
      if (copyIngDaily > 0.05) {
        skillBreakdown.push({
          type: 'ingredients_copied',
          formatted: `<img src="assets/icons/Sleep_Ingredient_Icon_S.png" class="ta-chip-icon" alt="Ing"/> +${(copyIngDaily * periodMultiplier).toFixed(1)} Ing (Copied)`
        });
      }
      if (copyShardsDaily > 1) {
        skillBreakdown.push({
          type: 'dream_shards',
          dailyYield: copyShardsDaily * periodMultiplier,
          formatted: `<img src="assets/items/dreamshard.png" class="ta-chip-icon" alt="Shards"/> +${Math.round(copyShardsDaily * periodMultiplier).toLocaleString()} Shards (Copied)`
        });
      }
      if (skillBreakdown.length === 0) {
        skillBreakdown.push({
          type: 'strength',
          formatted: `${renderIcon('sparkles', { className: 'icon-purple' })} Skill Copy (Lv.${finalSkillLvl})`
        });
      }
      skillDescription = skillBreakdown[0].formatted;
    } else {
      // Standard Solo/Shared Production Fallback for all other skills (Magnet, Charge Strength, Shards, Pot, etc.)
      const simEventCfg = eventConfig
        ? { ...eventConfig, _period: period, _overrideExpectedSkills: expectedSkills }
        : { rules: [], _period: period, _overrideExpectedSkills: expectedSkills };

      const sim = calcProduction(
        cfg.species,
        cfg.level,
        cfg.nature,
        cfg.subskills,
        cfg.ingB,
        cfg.ingC,
        cfg.evos,
        cfg.seeds,
        favoriteBerries,
        areaBonus,
        isMaxSkillInvestment,
        activeMealIngredients,
        expertSettings,
        simEventCfg,
        cfg.mainSkill,
        cfg.ingA
      );

      dailySkillStrength = sim.dailySkillStrength || 0;

      // 1:1 Engine Parity: Route skill-generated ingredients into pot-capped cooking instead of uncapped solo skillStrength
      if (Array.isArray(sim.skillYields)) {
        sim.skillYields.forEach(y => {
          if (!y || y.type !== 'ingredients') return;
          // A. Deterministic Draw Skills (Mawile, Crustle, Ribombee, Sandslash, Hawlucha, Honchkrow): feed exact pool into recipe unlocking
          if (y.isDrawSkill && Array.isArray(y.drawPool) && y.drawShare > 0) {
            if (cleanSkillName.includes('Plus') && !hasPlusMinusSynergy) return;
            dailySkillStrength = Math.max(0, dailySkillStrength - (y.rawStr || 0));
            y.drawPool.forEach(ingName => {
              teamIngredientBasket[ingName] = (teamIngredientBasket[ingName] || 0) + (y.drawShare * periodMultiplier);
              memberIngYields[ingName] = (memberIngYields[ingName] || 0) + y.drawShare;
            });
          }
          // B. Random 20-Ingredient Skills (Ingredient Magnet S, Present, Bulk Up, Plus random base): strictly pot-capped filler (never unlocks recipes)
          else if (!y.isDrawSkill && y.dailyYield > 0) {
            dailySkillStrength = Math.max(0, dailySkillStrength - (y.rawStr || 0));
            memberRandomFillerDaily[idx] += y.dailyYield;
            teamRandomFillerDaily += y.dailyYield;
          }
        });
      }
      personalDailySkillStr = dailySkillStrength;

      // Plus (Ingredient Magnet S) Pair Synergy Bonus: when 2+ Plus/Minus helpers are on the team,
      // grants additional +6/+7/+9/+10/+12/+13/+14 of the user's Slot A (Lv.1) ingredient per proc.
      if ((cleanSkillName === 'Plus' || cleanSkillName.includes('Plus')) && hasPlusMinusSynergy) {
        const plusExtraTbl = [0, 6, 7, 9, 10, 12, 13, 14];
        const extraPerProc = (plusExtraTbl[Math.min(7, Math.max(1, finalSkillLvl))] || 13) * getComponentEffectMultiplier(monEvent?.skillEffectMults, 'ingredients');
        const extraDailySlotA = expectedSkills * extraPerProc;
        const slotAIngName = cfg.ingA || 'Rousing Coffee';
        // Add paired Slot A ingredients to team basket & member yields (scored once in pot-capped cooking; do not double-count into skillStrength)
        teamIngredientBasket[slotAIngName] = (teamIngredientBasket[slotAIngName] || 0) + (extraDailySlotA * periodMultiplier);
        memberIngYields[slotAIngName] = (memberIngYields[slotAIngName] || 0) + extraDailySlotA;
        if (sim.skillYields) {
          sim.skillYields.push({
            type: 'ingredients_plus_synergy',
            formatted: `<span class="inline-flex items-center gap-1"><img src="assets/ingredients/${slugify(slotAIngName)}.png" style="width:16px;height:16px;vertical-align:middle;" onerror="this.style.display='none'"/>+${(extraDailySlotA * periodMultiplier).toFixed(1)} ${slotAIngName} (Plus Synergy)</span>`
          });
        }
      }

      // Minus (Cooking Power-Up S) Pair Synergy Bonus: when 2+ Plus/Minus helpers are on the team,
      // restores +8/+10/+13/+17/+23/+30/+35 Energy to 1 random teammate per proc.
      if ((cleanSkillName === 'Minus' || cleanSkillName.includes('Minus')) && hasPlusMinusSynergy) {
        const minusEnergyTbl = [0, 8, 10, 13, 17, 23, 30, 35];
        const minusPerProcE = (minusEnergyTbl[Math.min(7, Math.max(1, finalSkillLvl))] || 30) * getComponentEffectMultiplier(monEvent?.skillEffectMults, 'energy');
        const minusDailyE = expectedSkills * minusPerProcE * periodMultiplier;
        if (sim.skillYields) {
          sim.skillYields.push({
            type: 'energy',
            formatted: `<span class="inline-flex items-center gap-1">${renderIcon('heartPulse', { className: 'icon-emerald' })} +${minusDailyE.toFixed(1)} Energy (Minus Synergy)</span>`
          });
        }
      }

      // Nuzzle (Energizing Cheer S) & Skillful Help S: Lucky Teammate Main Skill Activation Bonus (all 6 channels)
      const isNuzzleBonus = cleanSkillName === 'Nuzzle' || cleanSkillName.includes('Nuzzle');
      const isSkillfulHelpBonus = cleanSkillName.includes('Skillful Help');
      if (isNuzzleBonus || isSkillfulHelpBonus) {
        const bonusRolls = isSkillfulHelpBonus
          ? ([0, 1, 2, 2, 3, 4, 5, 6][Math.min(7, Math.max(1, finalSkillLvl))] || 6)
          : Math.max(1, finalSkillLvl);
        const bonusLabel = isSkillfulHelpBonus ? 'Skillful Help S' : 'Nuzzle';
        let nuzzleDirectStrDaily = 0;
        let nuzzlePotDaily = 0;
        let nuzzleTastyDaily = 0;
        let nuzzleIngDaily = 0;
        let nuzzleShardsDaily = 0;
        const otherList = activeMembersBase.filter((other, oIdx) => oIdx !== idx && other);
        const otherActiveCount = otherList.length;

        if (otherActiveCount > 0) {
          otherList.forEach(other => {
            const pTarget = Math.min(0.99, Math.max(0.01, other.actualSkillRate || 0.04));
            const pActivate = 1 - Math.pow(1 - pTarget, bonusRolls);
            const wAlly = (expectedSkills / otherActiveCount) * pActivate;
            const otherOneProcSim = calcProduction(
              other.cfg.species,
              other.cfg.level,
              other.cfg.nature,
              other.cfg.subskills,
              other.cfg.ingB,
              other.cfg.ingC,
              other.cfg.evos,
              other.cfg.seeds,
              favoriteBerries,
              areaBonus,
              isMaxSkillInvestment,
              activeMealIngredients,
              expertSettings,
              eventConfig ? { ...eventConfig, _period: 'daily', _overrideExpectedSkills: 1 } : { rules: [], _period: 'daily', _overrideExpectedSkills: 1 },
              other.cfg.mainSkill,
              other.cfg.ingA
            );
            let procDirectStr = otherOneProcSim.dailySkillStrength || 0;
            let allyShardsDaily = 0;
            let allyPotDaily = 0;
            let allyTastyDaily = 0;
            if (Array.isArray(otherOneProcSim.skillYields)) {
              otherOneProcSim.skillYields.forEach(y => {
                if (!y) return;
                const txt = y.formatted || '';
                if (y.type === 'ingredients') {
                  procDirectStr = Math.max(0, procDirectStr - (y.rawStr || 0));
                  if (y.isDrawSkill && Array.isArray(y.drawPool) && y.drawShare > 0) {
                    y.drawPool.forEach(ingName => {
                      const addQty = wAlly * y.drawShare;
                      teamIngredientBasket[ingName] = (teamIngredientBasket[ingName] || 0) + (addQty * periodMultiplier);
                      memberIngYields[ingName] = (memberIngYields[ingName] || 0) + addQty;
                      nuzzleIngDaily += addQty;
                    });
                  } else if (!y.isDrawSkill && y.dailyYield > 0) {
                    const addFill = wAlly * y.dailyYield;
                    memberRandomFillerDaily[idx] += addFill;
                    teamRandomFillerDaily += addFill;
                    nuzzleIngDaily += addFill;
                  }
                } else if (y.type === 'berries_team' && (y.dailyYield || y.value) > 0) {
                  // Triggered ally executes Berry Burst / Lunar Blessing across the other 4 members
                  const perAllyBerries = (y.dailyYield || y.value) / 4;
                  let teamBurstStr = 0;
                  activeMembersBase.forEach((tm, tIdx) => {
                    if (tm && tIdx !== other.idx) teamBurstStr += perAllyBerries * tm.finalBerryStrength * areaBonusMult;
                  });
                  procDirectStr += teamBurstStr;
                } else if (y.type === 'dream_shards' && y.dailyYield > 0) {
                  allyShardsDaily += wAlly * y.dailyYield;
                  nuzzleShardsDaily += wAlly * y.dailyYield;
                }
                if (txt.includes('Pot Size') || txt.includes('Pot/') || /\+[\d.]+\s*Pot\b/i.test(txt)) {
                  const mPot = txt.match(/\+([\d.]+)\s*Pot/i);
                  if (mPot) {
                    const addP = wAlly * (parseFloat(mPot[1]) || 0);
                    allyPotDaily += addP;
                    nuzzlePotDaily += addP;
                  }
                }
                if (txt.includes('Tasty Chance') || txt.includes('Crit Rate')) {
                  const mTasty = txt.match(/\+([\d.]+)%\s*(Tasty|Crit)/i);
                  if (mTasty) {
                    const addT = wAlly * (parseFloat(mTasty[1]) || 0);
                    allyTastyDaily += addT;
                    nuzzleTastyDaily += addT;
                  }
                }
              });
            }
            const allyStrDaily = wAlly * procDirectStr;
            nuzzleDirectStrDaily += allyStrDaily;

            // Surface Nuzzle / Skillful Help S Lucky Main Skill Activation Bonus in TEAM SUPPORT on each teammate!
            const triggeredProcsPeriod = wAlly * periodMultiplier;
            if (triggeredProcsPeriod >= 0.05) {
              const tipParts = [`+${triggeredProcsPeriod.toFixed(2)} Extra Skill Procs from ${cfg.nickname} (${bonusLabel})`];
              if (allyShardsDaily > 0) tipParts.push(`+${Math.round(allyShardsDaily * periodMultiplier).toLocaleString()} Shards`);
              if (allyStrDaily > 0) tipParts.push(`+${Math.round(allyStrDaily * periodMultiplier).toLocaleString()} Str`);
              if (allyTastyDaily > 0.05) tipParts.push(`+${(allyTastyDaily * periodMultiplier).toFixed(1)}% Crit`);
              if (allyPotDaily > 0.05) tipParts.push(`+${(allyPotDaily * periodMultiplier).toFixed(1)} Pot`);
              synergyIncomingMap[other.idx].push({
                type: 'nuzzle_proc_in',
                sourceNickname: cfg.nickname,
                sourceSpecies: cfg.species,
                sourceSprite: spriteUrl,
                valText: `+${triggeredProcsPeriod.toFixed(1)} Procs`,
                badgeHtml: `<span class="synergy-chip" title="${tipParts.join(' • ')}"><img src="${spriteUrl}" class="ta-support-sprite rounded-full" alt="${cfg.nickname}" onerror="this.src='assets/pokemon/default.png'"/> <img src="assets/icons/120px-Sleep_Skill_Extra_Helpful_S.png" class="ta-chip-icon" alt="Proc" /> +${triggeredProcsPeriod.toFixed(1)} Procs</span>`
              });
            }
          });
        }

        if (nuzzleDirectStrDaily > 0) {
          dailySkillStrength += nuzzleDirectStrDaily;
          if (sim.skillYields) {
            sim.skillYields.push({
              type: 'nuzzle_skill_activation',
              formatted: `<img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-chip-icon" alt="Str"/> +${Math.round(nuzzleDirectStrDaily * periodMultiplier).toLocaleString()} Str (Nuzzle Trigger)`
            });
          }
        }
        if (nuzzleTastyDaily > 0.05 && sim.skillYields) {
          sim.skillYields.push({
            type: 'tasty_chance',
            formatted: `<img src="assets/icons/Sleep_Tasty_Icon_S.png" class="ta-chip-icon" alt="Crit"/> +${(nuzzleTastyDaily * periodMultiplier).toFixed(1)}% Crit Rate (Nuzzle)`
          });
        }
        if (nuzzlePotDaily > 0.05 && sim.skillYields) {
          sim.skillYields.push({
            type: 'pot_size',
            formatted: `<img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-chip-icon" alt="Pot"/> +${(nuzzlePotDaily * periodMultiplier).toFixed(1)} Pot (Nuzzle)`
          });
        }
        if (nuzzleIngDaily > 0.05 && sim.skillYields) {
          sim.skillYields.push({
            type: 'ingredients_nuzzle',
            formatted: `<img src="assets/icons/Sleep_Ingredient_Icon_S.png" class="ta-chip-icon" alt="Ing"/> +${(nuzzleIngDaily * periodMultiplier).toFixed(1)} Ing (Nuzzle)`
          });
        }
        if (nuzzleShardsDaily > 1 && sim.skillYields) {
          sim.skillYields.push({
            type: 'dream_shards',
            dailyYield: nuzzleShardsDaily,
            formatted: `<img src="assets/items/dreamshard.png" class="ta-chip-icon" alt="Shards"/> +${Math.round(nuzzleShardsDaily * periodMultiplier).toLocaleString()} Shards (Nuzzle)`
          });
        }
      }

      if (sim.skillYields && sim.skillYields.length > 0) {
        skillBreakdown = sim.skillYields.map(sy => {
          let scaledFormatted = sy.formatted;
          if (periodMultiplier === 7) {
            scaledFormatted = scaledFormatted.replace(/\/day/g, '/wk');
          }
          return {
            type: sy.type,
            formatted: scaledFormatted,
            isDrawSkill: Boolean(sy.isDrawSkill),
            drawPool: sy.drawPool || null,
            drawShare: sy.drawShare ? (sy.drawShare * periodMultiplier) : 0,
            rawStr: sy.rawStr ? (sy.rawStr * periodMultiplier) : 0,
            dailyYield: sy.dailyYield ? (sy.dailyYield * periodMultiplier) : 0
          };
        });
        skillDescription = sim.skillYields[0].formatted;
      } else {
        skillBreakdown = [{ formatted: "Varies" }];
        skillDescription = "Varies";
      }
    }

    // Skillful Help S: Lucky Teammate Main Skill Activation Bonus (Lv.1-7: 1/2/2/3/4/5/6 rolls, all 6 channels)
    if (cleanSkillName && cleanSkillName.includes('Skillful Help')) {
      const shRolls = [0, 1, 2, 2, 3, 4, 5, 6][Math.min(7, Math.max(1, finalSkillLvl))] || 6;
      let shDirectStrDaily = 0;
      let shPotDaily = 0;
      let shTastyDaily = 0;
      let shIngDaily = 0;
      let shShardsDaily = 0;
      const otherList = activeMembersBase.filter((other, oIdx) => oIdx !== idx && other);
      const otherActiveCount = otherList.length;
      if (otherActiveCount > 0) {
        otherList.forEach(other => {
          const pTarget = Math.min(0.99, Math.max(0.01, other.actualSkillRate || 0.04));
          const pActivate = 1 - Math.pow(1 - pTarget, shRolls);
          const wAlly = (expectedSkills / otherActiveCount) * pActivate;
          const otherOneProcSim = calcProduction(
            other.cfg.species, other.cfg.level, other.cfg.nature, other.cfg.subskills,
            other.cfg.ingB, other.cfg.ingC, other.cfg.evos, other.cfg.seeds,
            favoriteBerries, areaBonus, isMaxSkillInvestment, activeMealIngredients, expertSettings,
            eventConfig ? { ...eventConfig, _period: 'daily', _overrideExpectedSkills: 1 } : { rules: [], _period: 'daily', _overrideExpectedSkills: 1 },
            other.cfg.mainSkill, other.cfg.ingA
          );
          let procDirectStr = otherOneProcSim.dailySkillStrength || 0;
          let allyShardsDaily = 0;
          let allyPotDaily = 0;
          let allyTastyDaily = 0;
          if (Array.isArray(otherOneProcSim.skillYields)) {
            otherOneProcSim.skillYields.forEach(y => {
              if (!y) return;
              const txt = y.formatted || '';
              if (y.type === 'ingredients') {
                procDirectStr = Math.max(0, procDirectStr - (y.rawStr || 0));
                if (y.isDrawSkill && Array.isArray(y.drawPool) && y.drawShare > 0) {
                  y.drawPool.forEach(ingName => {
                    const addQty = wAlly * y.drawShare;
                    teamIngredientBasket[ingName] = (teamIngredientBasket[ingName] || 0) + (addQty * periodMultiplier);
                    memberIngYields[ingName] = (memberIngYields[ingName] || 0) + addQty;
                    shIngDaily += addQty;
                  });
                } else if (!y.isDrawSkill && y.dailyYield > 0) {
                  const addFill = wAlly * y.dailyYield;
                  memberRandomFillerDaily[idx] += addFill;
                  teamRandomFillerDaily += addFill;
                  shIngDaily += addFill;
                }
              } else if (y.type === 'berries_team' && (y.dailyYield || y.value) > 0) {
                const perAllyBerries = (y.dailyYield || y.value) / 4;
                let teamBurstStr = 0;
                activeMembersBase.forEach((tm, tIdx) => {
                  if (tm && tIdx !== other.idx) teamBurstStr += perAllyBerries * tm.finalBerryStrength * areaBonusMult;
                });
                procDirectStr += teamBurstStr;
              } else if (y.type === 'dream_shards' && y.dailyYield > 0) {
                allyShardsDaily += wAlly * y.dailyYield;
                shShardsDaily += wAlly * y.dailyYield;
              }
              if (txt.includes('Pot Size') || txt.includes('Pot/') || /\+[\d.]+\s*Pot\b/i.test(txt)) {
                const mPot = txt.match(/\+([\d.]+)\s*Pot/i);
                if (mPot) {
                  const addP = wAlly * (parseFloat(mPot[1]) || 0);
                  allyPotDaily += addP;
                  shPotDaily += addP;
                }
              }
              if (txt.includes('Tasty Chance') || txt.includes('Crit Rate')) {
                const mTasty = txt.match(/\+([\d.]+)%\s*(Tasty|Crit)/i);
                if (mTasty) {
                  const addT = wAlly * (parseFloat(mTasty[1]) || 0);
                  allyTastyDaily += addT;
                  shTastyDaily += addT;
                }
              }
            });
          }
          const allyStrDaily = wAlly * procDirectStr;
          shDirectStrDaily += allyStrDaily;

          const triggeredProcsPeriod = wAlly * periodMultiplier;
          if (triggeredProcsPeriod >= 0.05) {
            const tipParts = [`+${triggeredProcsPeriod.toFixed(2)} Extra Skill Procs from ${cfg.nickname} (Skillful Help S)`];
            if (allyShardsDaily > 0) tipParts.push(`+${Math.round(allyShardsDaily * periodMultiplier).toLocaleString()} Shards`);
            if (allyStrDaily > 0) tipParts.push(`+${Math.round(allyStrDaily * periodMultiplier).toLocaleString()} Str`);
            if (allyTastyDaily > 0.05) tipParts.push(`+${(allyTastyDaily * periodMultiplier).toFixed(1)}% Crit`);
            if (allyPotDaily > 0.05) tipParts.push(`+${(allyPotDaily * periodMultiplier).toFixed(1)} Pot`);
            synergyIncomingMap[other.idx].push({
              type: 'nuzzle_proc_in',
              sourceNickname: cfg.nickname,
              sourceSpecies: cfg.species,
              sourceSprite: spriteUrl,
              valText: `+${triggeredProcsPeriod.toFixed(1)} Procs`,
              badgeHtml: `<span class="synergy-chip" title="${tipParts.join(' • ')}"><img src="${spriteUrl}" class="ta-support-sprite rounded-full" alt="${cfg.nickname}" onerror="this.src='assets/pokemon/default.png'"/> <img src="assets/icons/120px-Sleep_Skill_Extra_Helpful_S.png" class="ta-chip-icon" alt="Proc" /> +${triggeredProcsPeriod.toFixed(1)} Procs</span>`
            });
          }
        });
      }
      if (shDirectStrDaily > 0) {
        dailySkillStrength += shDirectStrDaily;
        skillBreakdown.push({
          type: 'skillful_help_activation',
          formatted: `<img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-chip-icon" alt="Str"/> +${Math.round(shDirectStrDaily * periodMultiplier).toLocaleString()} Str (Skill Bonus)`
        });
      }
      if (shTastyDaily > 0.05) {
        skillBreakdown.push({
          type: 'tasty_chance',
          formatted: `<img src="assets/icons/Sleep_Tasty_Icon_S.png" class="ta-chip-icon" alt="Crit"/> +${(shTastyDaily * periodMultiplier).toFixed(1)}% Crit Rate`
        });
      }
      if (shPotDaily > 0.05) {
        skillBreakdown.push({
          type: 'pot_size',
          formatted: `<img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-chip-icon" alt="Pot"/> +${(shPotDaily * periodMultiplier).toFixed(1)} Pot`
        });
      }
      if (shShardsDaily > 1) {
        skillBreakdown.push({
          type: 'dream_shards',
          dailyYield: shShardsDaily * periodMultiplier,
          formatted: `<img src="assets/icons/120px-Sleep_Skill_Dream_Shard_Magnet_S.png" class="ta-chip-icon" alt="Shards"/> +${Math.round(shShardsDaily * periodMultiplier).toLocaleString()} Shards`
        });
      }
    }

    personalSkillStrArr[idx] = personalDailySkillStr;
    const scaledBerryStrength = Math.floor(dailyBerryStrength) * periodMultiplier;
    const scaledIngStrength = Math.floor(dailyIngredientStrength) * periodMultiplier;
    const scaledSkillStrength = Math.floor(dailySkillStrength) * periodMultiplier;
    const totalMemberStrength = scaledBerryStrength + scaledIngStrength + scaledSkillStrength;

    membersResult.push({
      slotIndex: idx,
      config: cfg,
      spriteUrl,
      periodMultiplier,
      level: cfg.level,
      frequencyFormatted: formatTime(effectiveFrequency),
      helpsPerDay: (helpsPerDay * periodMultiplier).toFixed(1),
      energyMultiplier: memberSpeedMult,
      bedtimeEnergy: memberSim.bedtimeEnergy,
      inventory,
      timeToFullPackFormatted,
      dailyBerries: (dailyBerries * periodMultiplier).toFixed(1),
      berryName,
      berryPerHelp: totalBerryPerHelp,
      hasBFS: bfsBonus > 0,
      isFavorite,
      isMainFav,
      berryMultiplier: berryStrengthMult,
      berryStrength: scaledBerryStrength,
      ingYields: Object.entries(memberIngYields).map(([name, amount]) => ({
        name,
        amount: amount * periodMultiplier
      })),
      ingStrength: scaledIngStrength,
      expectedSkills: (expectedSkills * periodMultiplier).toFixed(2),
      skillStrength: scaledSkillStrength,
      skillDescription,
      skillBreakdown,
      skillName: stats.main_skill || cleanSkillName,
      skillLevel: finalSkillLvl,
      unboostedSkillLevel: unboostedSkillLvl,
      maxSkillLevel: maxSkillLvl,
      rawSkillLevelBoost,
      eventBadges,
      totalStrength: totalMemberStrength,
      teamEnergyStatus: `${memberSim.energyTierLabel}${energyTags}`,
      energyBand: memberSim.energyTierLabel,
      energyShortTier: memberSim.energyShortTier || (forceMaxEnergy ? 'Max' : '81%+'),
      energySpeedText: memberSim.energySpeedText || `${Number(memberSpeedMult || 1).toFixed(2)}x`,
      hasERB: !!cfg.hasERB,
      // Strength breakdown percentages
      berryPct: totalMemberStrength > 0 ? (scaledBerryStrength / totalMemberStrength) * 100 : 0,
      ingPct: totalMemberStrength > 0 ? (scaledIngStrength / totalMemberStrength) * 100 : 0,
      skillPct: totalMemberStrength > 0 ? (scaledSkillStrength / totalMemberStrength) * 100 : 0
    });
  });

  // 4. Team Aggregates & Team Buff Evaluation
  let totalTeamPotExpansion = 0;
  let totalTeamTastyChance = 0;
  const memberDailyTastyPct = [0, 0, 0, 0, 0];
  membersResult.forEach((m, mIdx) => {
    if (!m) return;
    if (m.skillBreakdown && m.skillBreakdown.length > 0) {
      m.skillBreakdown.forEach(sb => {
        const text = sb.formatted || '';
        if (text.includes('Pot Size') || text.includes('Pot/') || /\+[\d.]+\s*Pot\b/i.test(text)) {
          const match = text.match(/\+([\d.]+)\s*Pot/i);
          if (match) {
            totalTeamPotExpansion += parseFloat(match[1]) || 0;
          }
        }
        if (text.includes('Tasty Chance') || text.includes('Crit Rate')) {
          const match = text.match(/\+([\d.]+)%\s*(Tasty|Crit)/i);
          if (match) {
            const val = parseFloat(match[1]) || 0;
            totalTeamTastyChance += val;
            memberDailyTastyPct[mIdx] += val;
          }
        }
      });
    }
  });

  const dailyTastyCritBonus = totalTeamTastyChance;
  const fullCookingSummary = computeCookingEventMetrics(eventConfig, period, dailyTastyCritBonus / 3);

  // --------------------------------------------------------------------------
  // STRICT POT SPACE CAP & 3 DAILY MEALS SOLVER
  // Excess ingredients beyond 3x Pot Capacity yield 0 Snorlax Strength!
  // --------------------------------------------------------------------------
  const basePot = (basePotSize || 87) + (fullCookingSummary.potFlatBonus || 0);
  const isGoodCampActive = isGoodCamp;
  const campMultiplier = isGoodCampActive ? 1.5 : 1.0;
  const eventPotMultiplier = fullCookingSummary.potSizeMult || 1.0;
  const effectivePotPerMeal = Math.round(basePot * campMultiplier * eventPotMultiplier);
  const dailyMaxPotSlots = (3 * effectivePotPerMeal) + Math.floor(totalTeamPotExpansion);

  // Total daily ingredients produced (direct + deterministic Draw + Plus Slot A + random Magnet/Present/Bulk Up filler)
  const totalDailyIngs = Object.values(teamIngredientBasket).reduce((sum, qty) => sum + (qty / periodMultiplier), 0) + teamRandomFillerDaily;
  const RANDOM_FILLER_BASE_VAL = getAverageIngredientStrength('');

  // Available recipes from database
  const allRecipes = (typeof window !== 'undefined' && window.RECIPES_DATA) ? window.RECIPES_DATA : [];
  let candidateRecipes = [...allRecipes];
  if (category && category !== 'ALL') {
    const catPrefix = category.toLowerCase().slice(0, 4);
    candidateRecipes = candidateRecipes.filter(r => (r.category || '').toLowerCase().startsWith(catPrefix));
  }
  // Allow recipes that fit within single-meal pot capacity
  const maxMealCapacity = effectivePotPerMeal + Math.floor(totalTeamPotExpansion / 3);
  candidateRecipes = candidateRecipes.filter(r => (r.potSize || 15) <= maxMealCapacity);
  candidateRecipes.sort((a, b) => getRecipeEffectivePower(b) - getRecipeEffectivePower(a));

  // Daily ingredient pool for cooking
  const dailyPool = {};
  Object.entries(teamIngredientBasket).forEach(([name, qty]) => {
    dailyPool[name] = qty / periodMultiplier;
  });

  let recipeIngredientsUsed = 0;
  let totalRecipePower = 0;
  let totalFillerPower = 0;
  let totalFillerUsed = 0;
  let randomFillerUsed = 0;
  let recipeUsedMap = {};
  let fillerUsedMap = {};
  let cookedRecipesList = [];
  const plannedRecipeNames = Array.isArray(options.plannedRecipeNames) ? options.plannedRecipeNames.filter(Boolean).slice(0, 3) : [];
  const hasPlannedMeals = Boolean(plannedRecipeNames.length === 0 && activeMealIngredients && Object.keys(activeMealIngredients).length > 0);

  if (plannedRecipeNames.length > 0) {
    // Explicit Planned Meals Mode (Auto Team Generator / Meal Plan Parity):
    // Lock each affordable planned meal first; fill only remaining open slots (out of 3) optimally, then pot filler.
    const allRecs = (typeof window !== 'undefined' && Array.isArray(window.RECIPES_DATA)) ? window.RECIPES_DATA : candidateRecipes;
    const featIng = cookingMetrics?.featuredIngredient || null;
    const featMult = (featIng && (cookingMetrics?.featuredIngDishMult || 1.0) > 1.0) ? cookingMetrics.featuredIngDishMult : 1.0;
    const maxMealCap = Math.floor(dailyMaxPotSlots / 3);
    const workPool = { ...dailyPool };
    const lockedItems = [];

    for (const rName of plannedRecipeNames) {
      const rec = allRecs.find(r => r && r.name === rName);
      if (!rec || !rec.ingredients) continue;
      if ((rec.potSize || 0) > maxMealCap) continue;
      const entries = Object.entries(rec.ingredients);
      const reqSum = entries.reduce((s, [, q]) => s + (q || 0), 0);
      if (recipeIngredientsUsed + reqSum > dailyMaxPotSlots) continue;
      let ok = true;
      for (const [ingN, reqQ] of entries) {
        if ((workPool[ingN] || 0) < reqQ) { ok = false; break; }
      }
      if (!ok) continue;
      for (const [ingN, reqQ] of entries) {
        workPool[ingN] = Math.max(0, (workPool[ingN] || 0) - reqQ);
        recipeUsedMap[ingN] = (recipeUsedMap[ingN] || 0) + reqQ;
        recipeIngredientsUsed += reqQ;
      }
      const basePow = getRecipeEffectivePower(rec) || rec.basePower || 0;
      const hasFeat = featIng && (rec.ingredients[featIng] || 0) > 0;
      totalRecipePower += hasFeat ? (basePow * featMult) : basePow;
      cookedRecipesList.push(rec);
      lockedItems.push(rec);
    }

    const openSlots = Math.max(0, 3 - plannedRecipeNames.length);
    let remPot = Math.max(0, dailyMaxPotSlots - recipeIngredientsUsed);
    if (openSlots > 0 && remPot > 0) {
      // Fill only the remaining open meal slot(s) with best affordable category recipe(s)
      const openSol = solveOptimal3MealsForPool(
        workPool,
        candidateRecipes,
        remPot,
        0,
        RANDOM_FILLER_BASE_VAL,
        null,
        cookingMetrics
      );
      const pickedOpen = (openSol.cookedRecipesList || []).slice(0, openSlots);
      for (const rec of pickedOpen) {
        if (!rec || !rec.ingredients) continue;
        const entries = Object.entries(rec.ingredients);
        const reqSum = entries.reduce((s, [, q]) => s + (q || 0), 0);
        if (recipeIngredientsUsed + reqSum > dailyMaxPotSlots) continue;
        let ok = true;
        for (const [ingN, reqQ] of entries) {
          if ((workPool[ingN] || 0) < reqQ) { ok = false; break; }
        }
        if (!ok) continue;
        for (const [ingN, reqQ] of entries) {
          workPool[ingN] = Math.max(0, (workPool[ingN] || 0) - reqQ);
          recipeUsedMap[ingN] = (recipeUsedMap[ingN] || 0) + reqQ;
          recipeIngredientsUsed += reqQ;
        }
        const basePow = getRecipeEffectivePower(rec) || rec.basePower || 0;
        const hasFeat = featIng && (rec.ingredients[featIng] || 0) > 0;
        totalRecipePower += hasFeat ? (basePow * featMult) : basePow;
        cookedRecipesList.push(rec);
      }
      remPot = Math.max(0, dailyMaxPotSlots - recipeIngredientsUsed);
    }

    // Fill remaining pot space with surplus ingredients + random filler
    const surplusIngs = Object.entries(workPool)
      .map(([name, qty]) => ({
        name,
        qty,
        baseVal: (INGREDIENT_BASE_STRENGTH[name] || 90) * ((featIng && name === featIng) ? featMult : 1.0),
        isRandom: false
      }))
      .filter(item => item.qty > 0);
    if (teamRandomFillerDaily > 0) {
      surplusIngs.push({ name: '__RANDOM_FILLER__', qty: teamRandomFillerDaily, baseVal: RANDOM_FILLER_BASE_VAL, isRandom: true });
    }
    surplusIngs.sort((a, b) => b.baseVal - a.baseVal);
    for (const item of surplusIngs) {
      if (remPot <= 0) break;
      const useAmt = Math.min(item.qty, remPot);
      totalFillerPower += useAmt * item.baseVal;
      if (item.isRandom) randomFillerUsed += useAmt;
      else fillerUsedMap[item.name] = (fillerUsedMap[item.name] || 0) + useAmt;
      totalFillerUsed += useAmt;
      remPot -= useAmt;
    }
  } else if (hasPlannedMeals) {
    // Evaluate against the user's selected Meal Plan targets & multipliers
    Object.entries(activeMealIngredients).forEach(([ingName, mealData]) => {
      const avail = dailyPool[ingName] || 0;
      if (avail <= 0) return;
      const target = (Number(mealData.target) || 0) * (cookingMetrics.effectiveTargetPotMult || 1.0);
      const mult = Number(mealData.multiplier) || 1.0;
      const baseVal = INGREDIENT_BASE_STRENGTH[ingName] || 90;
      const remainingCap = Math.max(0, dailyMaxPotSlots - recipeIngredientsUsed);
      const useAmt = Math.min(avail, target, remainingCap);
      if (useAmt > 0) {
        dailyPool[ingName] -= useAmt;
        recipeUsedMap[ingName] = (recipeUsedMap[ingName] || 0) + useAmt;
        recipeIngredientsUsed += useAmt;
        totalRecipePower += useAmt * baseVal * mult;
      }
    });

    // Fill remaining pot space up to dailyMaxPotSlots (random Magnet/Present/Bulk Up strictly as pot filler)
    let remainingPotSpace = Math.max(0, dailyMaxPotSlots - recipeIngredientsUsed);
    const surplusIngs = Object.entries(dailyPool)
      .map(([name, qty]) => ({ name, qty, baseVal: INGREDIENT_BASE_STRENGTH[name] || 90, isRandom: false }))
      .filter(item => item.qty > 0);
    if (teamRandomFillerDaily > 0) {
      surplusIngs.push({ name: '__RANDOM_FILLER__', qty: teamRandomFillerDaily, baseVal: RANDOM_FILLER_BASE_VAL, isRandom: true });
    }
    surplusIngs.sort((a, b) => b.baseVal - a.baseVal);

    for (const item of surplusIngs) {
      if (remainingPotSpace <= 0) break;
      const useAmt = Math.min(item.qty, remainingPotSpace);
      totalFillerPower += useAmt * item.baseVal;
      if (item.isRandom) randomFillerUsed += useAmt;
      else fillerUsedMap[item.name] = (fillerUsedMap[item.name] || 0) + useAmt;
      totalFillerUsed += useAmt;
      remainingPotSpace -= useAmt;
    }
  } else {
    // Exact Optimal 3-Meal Combination Solver (1:1 parity with teamOptimizer.js)
    const mealSol = solveOptimal3MealsForPool(
      dailyPool,
      candidateRecipes,
      dailyMaxPotSlots,
      teamRandomFillerDaily,
      RANDOM_FILLER_BASE_VAL,
      options.targetRecipe || null,
      cookingMetrics
    );
    cookedRecipesList = mealSol.cookedRecipesList;
    recipeUsedMap = mealSol.recipeUsedMap;
    recipeIngredientsUsed = mealSol.recipeIngredientsUsed;
    totalRecipePower = mealSol.totalRecipePower;
    totalFillerPower = mealSol.totalFillerPower;
    totalFillerUsed = mealSol.totalFillerUsed;
    randomFillerUsed = mealSol.randomFillerUsed;
    fillerUsedMap = mealSol.fillerUsedMap;
  }

  const potUsed = recipeIngredientsUsed + totalFillerUsed;
  const bagSurplus = Math.max(0, totalDailyIngs - potUsed);

  // Total daily ingredient strength strictly pot-capped (cookingMetrics.dishEvalMult already includes event dishStrengthMult)
  const totalDailyIngredientStrength = (totalRecipePower + totalFillerPower) * areaBonusMult * cookingMetrics.dishEvalMult;
  const scaledTotalTeamIngStr = Math.floor(totalDailyIngredientStrength * periodMultiplier);

  // Distribute pot-capped ingredient strength back to each member (incl. random Magnet/Present/Bulk Up pot filler share)
  let totalTeamPotValue = 0;
  const memberPotValues = membersResult.map((m, mIdx) => {
    if (!m) return 0;
    let monPotVal = 0;
    (m.ingYields || []).forEach(({ name, amount }) => {
      const dailyMonAmt = amount / periodMultiplier;
      const totalProduced = teamIngredientBasket[name] ? (teamIngredientBasket[name] / periodMultiplier) : 0;
      if (totalProduced > 0) {
        const baseVal = INGREDIENT_BASE_STRENGTH[name] || 90;
        const rUsed = recipeUsedMap[name] || 0;
        const fUsed = fillerUsedMap[name] || 0;
        const rMult = (hasPlannedMeals && activeMealIngredients[name]) ? (Number(activeMealIngredients[name].multiplier) || 1.0) : 1.0;
        const monShareVal = dailyMonAmt * (((rUsed * rMult) + fUsed) / totalProduced) * baseVal;
        monPotVal += monShareVal;
      }
    });
    if (memberRandomFillerDaily[mIdx] > 0 && teamRandomFillerDaily > 0 && randomFillerUsed > 0) {
      const usedShare = memberRandomFillerDaily[mIdx] * (randomFillerUsed / teamRandomFillerDaily);
      monPotVal += usedShare * RANDOM_FILLER_BASE_VAL;
    }
    totalTeamPotValue += monPotVal;
    return monPotVal;
  });

  const critMultiplier = fullCookingSummary.weekdayCritMult || 2.0;
  const totalRawDailyTastyPct = memberDailyTastyPct.reduce((a, b) => a + (b || 0), 0);
  const tastyCapScale = totalRawDailyTastyPct > 70 ? (70 / totalRawDailyTastyPct) : 1.0;

  membersResult.forEach((m, mIdx) => {
    if (!m) return;
    const share = totalTeamPotValue > 0 ? (memberPotValues[mIdx] / totalTeamPotValue) : (1 / 5);
    m.ingStrength = Math.floor(totalDailyIngredientStrength * share) * periodMultiplier;

    // Model Tasty Chance S / Crit Boost as Tangible Cooking Skill Strength (capped at +70% bonus):
    // Expected Daily Crit Bonus = Daily Base Meal Output * (Daily Tasty Chance Proc % * (Crit Multiplier - 1))
    const dailyTastyPct = (memberDailyTastyPct[mIdx] || 0) * tastyCapScale;
    if (dailyTastyPct > 0 && totalDailyIngredientStrength > 0) {
      const expectedDailyCritBonus = totalDailyIngredientStrength * ((dailyTastyPct / 100) * (critMultiplier - 1));
      const scaledCritBonus = Math.round(expectedDailyCritBonus) * periodMultiplier;
      if (scaledCritBonus > 0) {
        m.skillStrength += scaledCritBonus;
        personalSkillStrArr[mIdx] = (personalSkillStrArr[mIdx] || 0) + expectedDailyCritBonus;
        if (Array.isArray(m.skillBreakdown)) {
          m.skillBreakdown.push({
            type: 'crit_strength',
            formatted: `+${scaledCritBonus.toLocaleString()} Crit Meal Str`
          });
        }
      }
    }

    m.totalStrength = m.berryStrength + m.ingStrength + m.skillStrength;
    m.berryPct = m.totalStrength > 0 ? (m.berryStrength / m.totalStrength) * 100 : 0;
    m.ingPct = m.totalStrength > 0 ? (m.ingStrength / m.totalStrength) * 100 : 0;
    m.skillPct = m.totalStrength > 0 ? (m.skillStrength / m.totalStrength) * 100 : 0;
  });

  // Compute Helping Bonus Aura Outgoing & Incoming + Eon Duo Incoming + Finalize Direct Production
  const hbMembers = activeMembersBase.filter(bm => bm && bm.hasOwnHB);
  let totalTeamBerryJuice = 0;
  let totalTeamCandies = 0;
  membersResult.forEach((m, mIdx) => {
    if (!m) return;
    const baseMon = activeMembersBase[mIdx];
    const bClean = (m.berryName || 'grepa').toLowerCase().replace(/\s*berry$/, '').trim();
    const totalIngCount = (m.ingYields || []).reduce((acc, item) => acc + item.amount, 0);
    const personalSkillVal = Math.round((personalSkillStrArr[mIdx] || 0) * periodMultiplier);
    const personalHealVal = Math.round((slotSelfEnergy[mIdx] || 0) * periodMultiplier);

    m.directProduction = {
      berry: {
        count: m.dailyBerries,
        strength: m.berryStrength,
        berryName: m.berryName,
        berryImg: `assets/berries/${bClean}.png`
      },
      ingredient: {
        count: totalIngCount.toFixed(1),
        strength: m.ingStrength,
        yields: (m.ingYields || []).map(y => ({
          name: y.name,
          amount: y.amount,
          img: `assets/ingredients/${slugify(y.name)}.png`
        }))
      },
      skill: {
        procs: m.expectedSkills,
        directStrength: personalSkillVal,
        personalHeal: personalHealVal,
        skillName: m.skillName,
        skillLevel: m.skillLevel
      }
    };

    if (baseMon && baseMon.hasOwnHB) {
      synergyOutgoingMap[mIdx].push({
        type: 'hb_aura',
        label: 'Helping Bonus',
        text: 'HB Aura: +5% Team Spd'
      });
    }

    m.synergyOutgoing = synergyOutgoingMap[mIdx];
    m.synergyIncoming = synergyIncomingMap[mIdx];

    // Build Standardized RaenonX-Style Direct Skill Box & Bottom Synergy Attribution
    const detail = skillPanelDetailArr[mIdx];
    const baseSkillChips = [];
    let berryBurstStripHtml = '';
    let helpsPerProcBadge = '';

    const strIcon = `<img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-chip-icon" alt="Str" />`;
    const enTeamIcon = `<img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-chip-icon" alt="En" />`;
    const enSelfIcon = `<img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-chip-icon" alt="En" />`;
    const helpIcon = `<img src="assets/icons/120px-Sleep_Skill_Extra_Helpful_S.png" class="ta-chip-icon" alt="Helps" />`;
    const potIcon = `<img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-chip-icon" alt="Pot" />`;
    const tastyIcon = `<img src="assets/icons/Sleep_Tasty_Icon_S.png" class="ta-chip-icon" alt="Tasty" />`;
    const ingSkillIcon = `<img src="assets/icons/Sleep_Ingredient_Icon_S.png" class="ta-chip-icon" alt="Ing" />`;

    if (detail && (detail.kind === 'lunar_blessing' || detail.kind === 'berry_burst')) {
      baseSkillChips.push(`<span class="rx-val-chip str">${strIcon}+${detail.totalStr.toLocaleString()}</span>`);
      if (detail.teamEnergy > 0) {
        baseSkillChips.push(`<span class="rx-val-chip en">${enTeamIcon}+${detail.teamEnergy} En</span>`);
      }
      berryBurstStripHtml = Object.entries(detail.berryHarvestByType || {})
        .filter(([, cnt]) => cnt > 0.05)
        .map(([bSlug, cnt]) => `<span class="berry-chip"><img src="assets/berries/${bSlug}.png" class="ta-chip-icon" alt="${bSlug}" /> ${cnt.toFixed(1)}/${pUnit}</span>`)
        .join('');
    } else if (detail && detail.kind === 'heal_pulse') {
      const hpTotal = detail.totalPerTargetE ?? detail.perTargetE;
      const hpProc = detail.perProcTargetE ?? 22;
      baseSkillChips.push(`<span class="rx-val-chip en" title="Heal Pulse: +${hpProc} En x2 targets/proc (+${(hpTotal * 2).toLocaleString()} total En/${pUnit} across team)">${enTeamIcon}+${hpTotal.toLocaleString()} En x2</span>`);
      if (detail.totalStr > 0) {
        baseSkillChips.push(`<span class="rx-val-chip str">${strIcon}+${detail.totalStr.toLocaleString()}</span>`);
      }
    } else if (detail && detail.kind === 'extra_helps') {
      helpsPerProcBadge = `+${detail.helpsPerProc} Helps`;
      baseSkillChips.push(`<span class="rx-val-chip helps">${helpIcon}+${detail.helpsPerProc} Helps/proc</span>`);
      if (detail.totalStr > 0) {
        baseSkillChips.push(`<span class="rx-val-chip str">${strIcon}+${detail.totalStr.toLocaleString()}</span>`);
      }
    } else if (detail && detail.kind === 'e4e') {
      baseSkillChips.push(`<span class="rx-val-chip en">${enTeamIcon}+${detail.energyAll} En/${pUnit}</span>`);
      if (detail.berryJuiceCount > 0) {
        totalTeamBerryJuice += detail.berryJuiceCount;
        const pOpt = period === 'weekly' ? '/wk' : '';
        baseSkillChips.push(`<span class="rx-val-chip juice" title="Berry Juice (18.5% chance/proc): +${detail.berryJuiceCount.toFixed(2)}/${pUnit}"><img src="assets/items/berryjuice.png?v=187" class="ta-chip-icon" alt="Berry Juice" onerror="this.style.display='none'" />+${detail.berryJuiceCount.toFixed(2)}${pOpt}</span>`);
      }
      if (m.skillStrength > 0) {
        baseSkillChips.push(`<span class="rx-val-chip str">${strIcon}+${m.skillStrength.toLocaleString()}</span>`);
      }
    } else if (detail && detail.kind === 'cheer') {
      const cheerTotal = detail.totalCheerE ?? detail.perProcE;
      baseSkillChips.push(`<span class="rx-val-chip en" title="+${detail.perProcE} En/proc (+${cheerTotal.toLocaleString()} total En/${pUnit})">${enTeamIcon}+${cheerTotal.toLocaleString()} En/${pUnit}</span>`);
      (m.skillBreakdown || []).forEach(sb => {
        if (sb.type === 'dream_shards' && sb.dailyYield > 0) {
          baseSkillChips.push(`<span class="rx-val-chip helps"><img src="assets/icons/120px-Sleep_Skill_Dream_Shard_Magnet_S.png" class="ta-chip-icon" alt="Shards" />+${Math.round(sb.dailyYield).toLocaleString()}</span>`);
          return;
        }
        const rawText = (sb.formatted || sb.text || '').replace(/<[^>]+>/g, '').trim();
        const potMatch = rawText.match(/\+([\d.]+)\s*Pot/i);
        const tastyMatch = rawText.match(/\+([\d.]+)%\s*(?:Tasty|Crit)/i);
        const ingMatch = rawText.match(/\+([\d.]+)\s*Ing/i);
        if (potMatch) baseSkillChips.push(`<span class="rx-val-chip pot">${potIcon}+${potMatch[1]} Pot</span>`);
        else if (tastyMatch) baseSkillChips.push(`<span class="rx-val-chip crit">${tastyIcon}+${tastyMatch[1]}% Crit</span>`);
        else if (ingMatch) baseSkillChips.push(`<span class="rx-val-chip ing">${ingSkillIcon}+${ingMatch[1]} Ing</span>`);
      });
      if (m.skillStrength > 0) {
        baseSkillChips.push(`<span class="rx-val-chip str">${strIcon}+${m.skillStrength.toLocaleString()}</span>`);
      } else if (baseSkillChips.length === 1) {
        baseSkillChips.push(`<span class="rx-val-chip str">${strIcon}0</span>`);
      }
    } else {
      if (personalHealVal > 0) {
        baseSkillChips.push(`<span class="rx-val-chip en">${enSelfIcon}+${personalHealVal} En</span>`);
      }
      (m.skillBreakdown || []).forEach(sb => {
        if (sb.type === 'energy_copied' && sb.dailyYield > 0) {
          baseSkillChips.push(`<span class="rx-val-chip en" title="Copied team/ally Energy (+${Math.round(sb.dailyYield).toLocaleString()} total En/${pUnit})">${enTeamIcon}+${Math.round(sb.dailyYield).toLocaleString()} En/${pUnit}</span>`);
          return;
        }
        if (sb.type === 'dream_shards' && sb.dailyYield > 0) {
          baseSkillChips.push(`<span class="rx-val-chip helps"><img src="assets/icons/120px-Sleep_Skill_Dream_Shard_Magnet_S.png" class="ta-chip-icon" alt="Shards" />+${Math.round(sb.dailyYield).toLocaleString()}</span>`);
          return;
        }
        if (sb.isDrawSkill && Array.isArray(sb.drawPool) && sb.drawPool.length > 0 && sb.drawShare > 0) {
          sb.drawPool.forEach(pName => {
            const pSlug = slugify(pName);
            baseSkillChips.push(`<span class="rx-val-chip ing" title="${pName} drawn by skill (+${sb.drawShare.toFixed(1)}/${pUnit}, scored in Ingredient Basket &amp; Cooking)"><img src="assets/ingredients/${pSlug}.png" class="ta-chip-icon" alt="${pName}" onerror="this.style.display='none'" />+${sb.drawShare.toFixed(1)}</span>`);
          });
          return;
        }
        const rawText = (sb.formatted || sb.text || '').replace(/<[^>]+>/g, '').trim();
        if (!rawText || rawText === 'Varies') return;
        const ingMatch = rawText.match(/\+([\d.]+)\s*Ing/i);
        const potMatch = rawText.match(/\+([\d.]+)\s*Pot/i);
        const tastyMatch = rawText.match(/\+([\d.]+)%\s*(?:Tasty|Crit)/i);
        const shardMatch = rawText.match(/\+([\d,]+)\s*Shard/i);
        if (ingMatch) {
          baseSkillChips.push(`<span class="rx-val-chip ing">${ingSkillIcon}+${ingMatch[1]} Ing</span>`);
        } else if (potMatch) {
          baseSkillChips.push(`<span class="rx-val-chip pot">${potIcon}+${potMatch[1]} Pot</span>`);
        } else if (tastyMatch) {
          baseSkillChips.push(`<span class="rx-val-chip crit">${tastyIcon}+${tastyMatch[1]}% Crit</span>`);
        } else if (shardMatch) {
          baseSkillChips.push(`<span class="rx-val-chip helps"><img src="assets/icons/120px-Sleep_Skill_Dream_Shard_Magnet_S.png" class="ta-chip-icon" alt="Shards" />+${shardMatch[1]}</span>`);
        }
      });
      if (m.skillStrength > 0) {
        baseSkillChips.push(`<span class="rx-val-chip str">${strIcon}+${m.skillStrength.toLocaleString()}</span>`);
      }
    }

    // Bonus Candy Production: Delibird Present (33.33% x 4 candies/proc) & Mew Versatile (Lv.1-5: 1, Lv.6: 2, Lv.7: 3, Lv.8: 4)
    const procsScaled = parseFloat(m.expectedSkills) || 0;
    const isMewMember = baseMon?.cfg?.stats?.name === 'Mew';
    const isPresentSkill = (m.skillName || '').toLowerCase().includes('present') || (baseMon?.cfg?.stats?.name === 'Delibird');
    let memberCandies = 0;
    let candyTooltip = '';
    if (isMewMember && procsScaled > 0) {
      const perProcC = getMewVersatileCandiesPerProc(m.skillLevel || 1);
      memberCandies += procsScaled * perProcC;
      candyTooltip = `Mew Versatile Bonus (+${perProcC} Team Candy/proc at Lv.${m.skillLevel || 1})`;
    }
    if (isPresentSkill && procsScaled > 0) {
      memberCandies += procsScaled * 4 * (1 / 3);
      candyTooltip = candyTooltip
        ? `${candyTooltip} + Present (33.33% for 4 candies/proc)`
        : `Present Bonus Candies (33.33% chance for 4 candies/proc)`;
    }
    if (memberCandies > 0.01) {
      totalTeamCandies += memberCandies;
      const pOpt = period === 'weekly' ? '/wk' : '';
      baseSkillChips.push(`<span class="rx-val-chip candy" title="${candyTooltip}: +${memberCandies.toFixed(2)}/${pUnit}"><img src="assets/items/handycandys.png?v=187" class="ta-chip-icon" alt="Candy" onerror="this.style.display='none'" />+${memberCandies.toFixed(1)}${pOpt}</span>`);
    }

    const incomingChipsHtml = (synergyIncomingMap[mIdx] || [])
      .map(inc => inc.badgeHtml)
      .filter(Boolean)
      .join('');

    m.skillSynergyPanel = {
      skillName: m.skillName,
      skillLevel: m.skillLevel,
      procsCount: m.expectedSkills,
      procsText: `${m.expectedSkills} procs`,
      triggerRateText: `${((baseMon?.actualSkillRate || 0) * 100).toFixed(1)}%`,
      helpsPerProcBadge,
      baseSkillChipsHtml: baseSkillChips.join(''),
      berryBurstStripHtml,
      incomingChipsHtml
    };
  });

  const totalTeamStrength = membersResult.reduce((sum, m) => sum + (m ? m.totalStrength : 0), 0);
  const totalDailyBerries = membersResult.reduce((sum, m) => sum + (m ? parseFloat(m.dailyBerries) : 0), 0);
  const totalDailySkills = membersResult.reduce((sum, m) => sum + (m ? parseFloat(m.expectedSkills) : 0), 0);

  // Compute contribution shares for each member
  membersResult.forEach(m => {
    if (m) {
      m.teamSharePct = totalTeamStrength > 0 ? (m.totalStrength / totalTeamStrength) * 100 : 0;
    }
  });

  return {
    period,
    periodMultiplier,
    hasEonDuo,
    totalHelpingBonusCount,
    teamHBSpeedBoost: (teamHBSpeedBoost * 100).toFixed(0),
    totalERBCount,
    teamSleepEnergyMultiplier,
    morningEnergyBaseline,
    sleepBonusEnergy,
    teamEnergyMultiplier: teamEnergyMultiplier.toFixed(2),
    darkraiDebuff: darkraiDebuff.toFixed(1),
    totalTeamStrength,
    dailyEquivalentStrength: period === "weekly" ? Math.round(totalTeamStrength / 7) : totalTeamStrength,
    weeklyEquivalentStrength: period === "daily" ? totalTeamStrength * 7 : totalTeamStrength,
    totalDailyBerries: totalDailyBerries.toFixed(1),
    totalDailyIngs: (totalDailyIngs * periodMultiplier).toFixed(1),
    totalDailySkills: totalDailySkills.toFixed(2),
    totalPotExpansion: totalTeamPotExpansion * periodMultiplier,
    totalTastyChance: totalTeamTastyChance * periodMultiplier,
    totalTeamBerryJuice,
    totalTeamCandies,
    cookingSummary: fullCookingSummary,
    potUsed: potUsed * periodMultiplier,
    dailyMaxPotSlots: dailyMaxPotSlots * periodMultiplier,
    bagSurplus: bagSurplus * periodMultiplier,
    cookedRecipesList,
    hasPlannedMeals,
    energySim,
    dailyHealPerMember: totalTeamEnergyInjected,
    bedtimeEndingEnergy: minBedtimeEndingEnergy,
    isReadyForSleepSwap,
    members: membersResult,
    ingredientBasket: Object.entries(teamIngredientBasket)
      .map(([name, qty]) => {
        const dailyQty = qty / periodMultiplier;
        const usedInPot = (recipeUsedMap[name] || 0) + (fillerUsedMap[name] || 0);
        const inSurplus = Math.max(0, dailyQty - usedInPot);
        return {
          name,
          qty,
          dailyQty,
          inPot: usedInPot * periodMultiplier,
          inSurplus: inSurplus * periodMultiplier
        };
      })
      .sort((a, b) => b.qty - a.qty)
  };
}
