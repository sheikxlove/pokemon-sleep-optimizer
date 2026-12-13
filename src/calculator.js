// ============================================================================
// src/calculator.js
// Pokémon Sleep Production Formula Engine
// Checkpoint [2026-08-02] - Test run with initial Pokémon set
//
// FORMULA: Frequency = Floor( BaseFreq * (501 - Level) / 500 * NatureMult * (1 - SpeedBonus) )
// HelpsPerDay = (86400 / Frequency) * EnergyFactor
// IngYield/day = HelpsPerDay * IngRate * avgIngCount
//
// ENERGY FACTOR: 1 / 0.45 (Exact 2.222... multiplier for 100% energy)
// ============================================================================

export const ENERGY_FACTOR = 2.2222;
export const SECONDS_IN_DAY = 86400;

export const BERRY_INFO = {
  "Durin": 30, "Leppa": 27, "Oran": 24, "Grepa": 25, 
  "Mago": 26, "Pecha": 26, "Persim": 28, "Rawst": 32, "Lum": 24,
  "Sitrus": 30, "Figy": 29, "Wiki": 31, "Chesto": 32, "Pamtre": 24,
  "Bluk": 26, "Yache": 35, "Belue": 33, "Cheri": 27
};

export const INGREDIENT_BASE_STRENGTH = {
  "Fancy Apple": 90,
  "Moomoo Milk": 98,
  "Greengrass Soybeans": 100,
  "Honey": 101,
  "Bean Sausage": 103,
  "Warming Ginger": 109,
  "Snoozy Tomato": 110,
  "Snackable Nuts": 112,
  "Fancy Egg": 115,
  "Pure Oil": 121,
  "Soft Potato": 124,
  "Fiery Herb": 130,
  "Greengrass Corn": 140,
  "Soothing Cacao": 151,
  "Rousing Coffee": 153,
  "Glossy Avocado": 162,
  "Tasty Mushroom": 167,
  "Large Leek": 185,
  "Plump Pumpkin": 250,
  "Slowpoke Tail": 342
};

export function getAverageIngredientStrength(speciesName = '', activeMealIngredients = {}) {
  let pool = Object.keys(INGREDIENT_BASE_STRENGTH);
  
  if (speciesName) {
    const sp = speciesName.toLowerCase();
    if (sp === 'crustle' || sp === 'dwebble') pool = ["Glossy Avocado", "Soft Potato", "Pure Oil"];
    else if (sp === 'ribombee' || sp === 'cutiefly') pool = ["Honey", "Greengrass Corn", "Pure Oil"];
    else if (sp === 'sandslash' || sp === 'sandshrew') pool = ["Plump Pumpkin", "Soft Potato", "Greengrass Corn"];
    else if (sp === 'hawlucha') pool = ["Fiery Herb", "Bean Sausage", "Warming Ginger"];
    else if (sp === 'mawile') pool = ["Soft Potato", "Pure Oil", "Snoozy Tomato", "Greengrass Corn"];
    else if (sp === 'honchkrow' || sp === 'murkrow') pool = ["Tasty Mushroom", "Bean Sausage", "Greengrass Soybeans", "Rousing Coffee"];
  }

  if (!pool.length) return 0;
  
  const sum = pool.reduce((acc, curr) => {
    const base = INGREDIENT_BASE_STRENGTH[curr] || 0;
    const mealData = activeMealIngredients[curr];
    const mult = mealData ? mealData.multiplier : 1;
    return acc + (base * mult);
  }, 0);
  
  return sum / pool.length;
}

import { 
  POKEMON_BASE_STATS, 
  getPokemonStats,
  MAIN_SKILLS_DB,
  getMewBaseSkillRate,
  getMewVersatileCandiesPerProc,
  getGoodNightRibbonBonus
} from './pokemonData.js?v=205';
import { renderIcon } from './icons.js?v=205';
import { getBerryStrength } from './berryData.js?v=205';
import {
  evaluateMonEventModifiers,
  classifySkillComponentEffect,
  getComponentEffectMultiplier,
  computeCookingEventMetrics
} from './eventPlanner.js?v=205';
import { getIsGoodCampActive, getHBMode, getTeammateHBStacks, getSoloEnergyMode } from './state.js?v=205';
export { POKEMON_BASE_STATS, getPokemonStats };

// Nature speed multipliers (applied to help frequency, lower is faster)
export const NATURE_FREQ_MULT = {
  "Lonely":0.9,"Adamant":0.9,"Naughty":0.9,"Brave":0.9,
  "Bold":1.075,"Modest":1.075,"Calm":1.075,"Timid":1.075,
  "Hardy":1.0,"Docile":1.0,"Serious":1.0,"Bashful":1.0,"Quirky":1.0,
  "Impish":1.0,"Lax":1.0,"Relaxed":1.0,"Mild":1.0,"Rash":1.0,
  "Quiet":1.0,"Gentle":1.0,"Careful":1.0,"Sassy":1.0,"Hasty":1.0,
  "Jolly":1.0,"Naive":1.0
};

// Nature ingredient rate multipliers
export const NATURE_ING_MULT = {
  "Modest":1.2,"Mild":1.2,"Rash":1.2,"Quiet":1.2,
  "Adamant":0.8,"Impish":0.8,"Careful":0.8,"Jolly":0.8
};

// Nature skill rate multipliers
export const NATURE_SKILL_MULT = {
  "Calm":1.2,"Gentle":1.2,"Careful":1.2,"Sassy":1.2,
  "Naughty":0.8,"Lax":0.8,"Rash":0.8,"Naive":0.8
};

// Nature energy recovery multipliers (+20% / -12%)
export const NATURE_ENERGY_MULT = {
  "Bold": 1.2, "Impish": 1.2, "Lax": 1.2, "Relaxed": 1.2,
  "Lonely": 0.88, "Mild": 0.88, "Hasty": 0.88, "Gentle": 0.88
};

export const MINT_ICON_PATH = 'assets/icons/120px-Sleep_Neutralizing_Mint.png';

export function isMonMinted(mon) {
  if (!mon) return false;
  if (mon.Mint === true || mon.minted === true || mon.mint === true) return true;
  const raw = String(mon.Mint ?? mon.minted ?? mon.mint ?? '').trim().toLowerCase();
  return raw === 'true' || raw === 'yes' || raw === '1' || raw === 'minted';
}

export function resolveEffectiveNature(natureName, isMinted = false) {
  if (isMinted) return 'Hardy';
  return natureName || 'Hardy';
}

/**
 * Canonical 24-hour normal energy decay curve for solo production (when Max Energy is OFF):
 * - 96 ten-minute waking intervals (-1 Energy/step)
 * - 4 canonical speed brackets: >=80% 2.2222x, >=60% 1.92x, >=40% 1.72x, <40% 1.00x
 * - Standard 3-Meal Energy Recovery at s=8, 40, 72 (+1..+5 by current energy, +5 on Meal Energy events)
 * - Morning wake: 105% if self has ERB, 88% if -Energy nature without ERB, 100% otherwise
 * - Includes the Pokemon's own self/team energy recovery skill scaled by its Nature Energy multiplier
 */
export function simulateSoloDailyEnergyFactor({
  frequency,
  actualSkillRate,
  natureName,
  subskills,
  level,
  cleanSkillName,
  rawSkill,
  skillData,
  finalSkillLevel,
  monEvent,
  bonusMealEnergy = false
}) {
  const hasERB = (subskills || []).some(
    sk => sk && sk.name && sk.name.toLowerCase().trim() === 'energy recovery bonus' && isSubskillUnlocked(sk, level)
  );
  const natEnergyMult = NATURE_ENERGY_MULT[natureName] ?? 1.0;
  const morningBase = hasERB ? 105 : (natEnergyMult < 1.0 ? 88 : 100);

  let selfEnergyPerProc = 0;
  if (skillData && Array.isArray(skillData.components)) {
    const cleanLower = (cleanSkillName || '').toLowerCase();
    const rawLower = (rawSkill || '').toLowerCase();
    const energyEffMult = getComponentEffectMultiplier(monEvent?.skillEffectMults, 'energy');
    const energyComps = skillData.components.filter(
      c => c.metric_type === 'energy' && !c.component_name.includes('Weighting') && !c.component_name.includes('Condition (')
    );
    energyComps.forEach(ec => {
      const lvls = ec.levels || [];
      const found = lvls.find(l => l.level === finalSkillLevel) || lvls[lvls.length - 1];
      const val = found && typeof found.value === 'number' ? found.value : 0;
      if (val <= 0) return;
      if (cleanLower.includes('bad dreams') || rawLower.includes('bad dreams')) return;
      if (ec.component_name.includes('By Chance') && (cleanLower.includes('moonlight') || rawLower.includes('moonlight'))) {
        selfEnergyPerProc += val * 0.45 * 0.20 * energyEffMult;
      } else if (cleanLower.includes('heal pulse') || rawLower.includes('heal pulse')) {
        selfEnergyPerProc += val * (2 / 5) * energyEffMult;
      } else if (ec.target === 'random_ally' || cleanLower.includes('energizing cheer') || cleanLower.includes('nuzzle')) {
        selfEnergyPerProc += val * 0.20 * energyEffMult;
      } else {
        selfEnergyPerProc += val * energyEffMult;
      }
    });
  }

  const runCurve = (dailySelfInflow) => {
    const steps = 96;
    const stepInflow = Math.max(0, dailySelfInflow) / steps;
    let energy = Math.min(150, morningBase);
    let totalSpeed = 0;
    for (let s = 0; s < steps; s++) {
      if (s === 8 || s === 40 || s === 72) {
        let mealGain = energy >= 81 ? 1 : (energy >= 61 ? 2 : (energy >= 41 ? 3 : (energy >= 21 ? 4 : 5)));
        if (bonusMealEnergy) mealGain += 5;
        energy = Math.min(150, energy + mealGain);
      }
      const speed = energy >= 80 ? 2.2222 : (energy >= 60 ? 1.92 : (energy >= 40 ? 1.72 : 1.00));
      totalSpeed += speed;
      energy = Math.min(150, Math.max(0, energy + stepInflow - 1.0));
    }
    return totalSpeed / steps;
  };

  if (selfEnergyPerProc <= 0 || !frequency || frequency <= 0) {
    return runCurve(0);
  }
  let avgMult = runCurve(0);
  for (let iter = 0; iter < 2; iter++) {
    const estProcs = (SECONDS_IN_DAY / frequency) * avgMult * actualSkillRate;
    avgMult = runCurve(estProcs * selfEnergyPerProc * natEnergyMult);
  }
  return avgMult;
}

// Subskill speed reduction bonus (additive)
export const SUBSKILL_SPEED = {
  "helping speed s":0.07,
  "helping speed m":0.14,
  "helping bonus":0.05
};

// Subskill ingredient bonus (multiplicative to ingRate)
export const SUBSKILL_ING = {
  "ingredient finder s":0.18,
  "ingredient finder m":0.36
};

// Subskill skill trigger bonus (multiplicative to skillRate)
export const SUBSKILL_SKILL = {
  "skill trigger s":0.18,
  "skill trigger m":0.36
};

export function isSubskillUnlocked(sk, currentLevel) {
  if (!sk || !sk.name) return false;
  const rawLvl = parseInt(sk.level);
  const effLvl = rawLvl === 75 ? 70 : (rawLvl === 100 ? 80 : rawLvl);
  return currentLevel >= effLvl;
}

export function calcFrequency(baseFreqSecs, level, nature, subskills=[], externalHBStacks = 0, isGoodCamp = false) {
  const lvlFactor = (501 - Math.min(level, 100)) / 500;
  const natureMult = NATURE_FREQ_MULT[nature] ?? 1.0;
  let speedBonus = Math.max(0, Number(externalHBStacks) || 0) * 0.05;
  subskills.forEach(sk => { 
    if (isSubskillUnlocked(sk, level)) speedBonus += SUBSKILL_SPEED[sk.name.toLowerCase().trim()] ?? 0; 
  });
  // Speed bonus from subskills + Helping Bonus stacks is capped at 35%
  speedBonus = Math.min(speedBonus, 0.35);
  let freq = baseFreqSecs * lvlFactor * natureMult * (1 - speedBonus);
  if (isGoodCamp) {
    freq = freq / 1.2;
  }
  return Math.floor(freq);
}

export function calcIngRate(baseIngRate, nature, subskills=[], level=30) {
  const natureMult = NATURE_ING_MULT[nature] ?? 1.0;
  let ingBonus = 0;
  subskills.forEach(sk => { 
    if (isSubskillUnlocked(sk, level)) ingBonus += SUBSKILL_ING[sk.name.toLowerCase().trim()] ?? 0; 
  });
  return Math.min(baseIngRate * natureMult * (1 + ingBonus), 1.0);
}

export function formatTime(s) { return `${Math.floor(s/60)}m ${s%60}s`; }

export function calcProduction(speciesName, level, natureName, subskills, ing30Name, ing60Name, evolutions = 0, skillSeeds = 0, activeFavoriteBerries = [], areaBonus = 0, isMaxSkillInvestment = false, activeMealIngredients = {}, expertSettings = null, eventConfig = null, customSkill = null, ing1Name = null, sleepHours = 0) {
  if (eventConfig && eventConfig._isMinted) {
    natureName = 'Hardy';
  }
  const stats = getPokemonStats(speciesName);
  if (!stats) return { error: "Species not found" };

  const monEvent = evaluateMonEventModifiers(stats, eventConfig, speciesName, customSkill);
  const cookingMetrics = computeCookingEventMetrics(eventConfig, eventConfig?._period || 'daily');

  const berryName = stats.berry ?? "Grepa";
  const cleanBerryName = berryName.toLowerCase().replace(/\s*berry$/, '').trim();
  let baseBerryStr = getBerryStrength(cleanBerryName, level);
  if (!baseBerryStr || isNaN(baseBerryStr)) {
    baseBerryStr = BERRY_INFO[berryName] ?? 25;
  }
  const berryStrengthBase = Number(baseBerryStr) || 0;
  
  const isExpertMode = !!(expertSettings && (
    expertSettings.useExpertSlots ||
    expertSettings.isExpertMode ||
    (typeof expertSettings.island === 'string' && expertSettings.island.includes('Expert'))
  ));
  const isMainFav = isExpertMode && (expertSettings.mainBerry === berryName || expertSettings.expertMainBerry === berryName);
  const isSubFav = isExpertMode && Array.isArray(expertSettings.subBerries || expertSettings.expertSubBerries) && (expertSettings.subBerries || expertSettings.expertSubBerries).includes(berryName);
  const isFavorite = Array.isArray(activeFavoriteBerries) ? activeFavoriteBerries.includes(berryName) : false;
  
  const isExpertFav = isMainFav || isSubFav || isFavorite;
  let berryStrengthMult = isFavorite ? 2.0 : 1.0;
  if (isExpertMode && expertSettings) {
    if (isExpertFav && expertSettings.bonus === 'berry') {
      berryStrengthMult = 2.4;
    } else if (isMainFav || isSubFav) {
      berryStrengthMult = 2.0;
    }
  }
  const berryStrength = berryStrengthBase * berryStrengthMult * (monEvent.berryStrengthMult || 1.0);
  const areaBonusMult = 1 + (areaBonus / 100);

  // Expert Speed Modifiers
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

  const isGoodCamp = (eventConfig && eventConfig.isGoodCamp !== undefined)
    ? !!eventConfig.isGoodCamp
    : (typeof getIsGoodCampActive === 'function' ? getIsGoodCampActive() : false);

  const externalHBStacks = (eventConfig && typeof eventConfig._externalHBStacks === 'number')
    ? eventConfig._externalHBStacks
    : (typeof getTeammateHBStacks === 'function' ? getTeammateHBStacks() : 0);

  const activeHBMode = (eventConfig && eventConfig._hbMode)
    ? eventConfig._hbMode
    : (typeof getHBMode === 'function' ? getHBMode() : 'team');

  const ribbon = getGoodNightRibbonBonus(sleepHours, speciesName);
  const baseFrequency = calcFrequency(stats.base_freq_s, level, natureName, subskills, externalHBStacks, isGoodCamp);
  // Apply Good-Night Ribbon multiplicative frequency reduction (NFE only, outside 35% subskill cap) + Expert speed modifier + Event speed mult
  const frequency = Math.floor((baseFrequency * ribbon.freqMultiplier * (1 - expertSpeedBonus)) / Math.max(0.25, monEvent.helpingSpeedMult || 1.0));
  const ingRate = calcIngRate(stats.base_ing_rate, natureName, subskills, level);
  
  // Calculate skill rate
  const skillNatureMult = NATURE_SKILL_MULT[natureName] ?? 1.0;
  let skillBonus = 0;
  let skillLevelBonus = expertSkillLvlBonus;
  subskills.forEach(sk => {
    if (isSubskillUnlocked(sk, level)) {
      const lowerName = sk.name.toLowerCase().trim();
      skillBonus += SUBSKILL_SKILL[lowerName] ?? 0;
      if (lowerName === "skill level up m") skillLevelBonus += 2;
      if (lowerName === "skill level up s") skillLevelBonus += 1;
    }
  });
  
  let baseSkillRate = stats.base_skill_rate;
  if (stats.name === 'Mew' || (speciesName && speciesName.toLowerCase().includes('mew') && !speciesName.toLowerCase().includes('mewtwo'))) {
    baseSkillRate = getMewBaseSkillRate(customSkill || stats.main_skill);
  }

  let actualSkillRate = baseSkillRate * skillNatureMult * (1 + skillBonus);
  if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'skill') {
    actualSkillRate *= 1.25;
  }
  actualSkillRate *= (monEvent.skillTriggerMult || 1.0);

  // Resolve main skill metadata & final skill level early so solo normal energy curve knows self-healers
  let rawSkill = customSkill || (typeof (stats.main_skill) === 'object' ? stats.main_skill.name : (stats.main_skill || ''));
  let cleanSkillName = rawSkill.trim();
  let parsedVariant = stats.skill_variant || null;

  const versatileMatch = cleanSkillName.match(/^Versatile\s*\((.*?)\)$/i);
  if (versatileMatch) {
    cleanSkillName = versatileMatch[1].trim();
  }
  
  if (!MAIN_SKILLS_DB[cleanSkillName] && cleanSkillName.includes('(')) {
    const match = cleanSkillName.match(/(.*?)\s*\((.*?)\)/);
    if (match) {
      const part1 = match[1].trim();
      const part2 = match[2].trim();
      if (MAIN_SKILLS_DB[part1]) {
        cleanSkillName = part1;
        if (!parsedVariant) parsedVariant = part2;
      } else if (MAIN_SKILLS_DB[part2]) {
        cleanSkillName = part2;
      } else {
        cleanSkillName = part1;
        if (!parsedVariant) parsedVariant = part2;
      }
    }
  }
  
  const skillVariants = MAIN_SKILLS_DB[cleanSkillName];
  let skillData = null;
  if (skillVariants && skillVariants.length > 0) {
    if (parsedVariant) {
      skillData = skillVariants.find(s => s.skill_variant === parsedVariant) || skillVariants[0];
    } else {
      skillData = skillVariants.find(s => s.skill_variant && s.skill_variant.toLowerCase() === speciesName.toLowerCase()) || skillVariants.find(s => s.skill_name === cleanSkillName) || skillVariants[0];
    }
  }
  if (skillData) {
    cleanSkillName = skillData.skill_name;
  }

  let finalSkillLevel = 1;
  let unboostedSkillLevel = 1;
  const isSkillCopyName = cleanSkillName && (cleanSkillName.includes('Transform') || cleanSkillName.includes('Mimic') || cleanSkillName.includes('Skill Copy'));
  let maxSkillLevel = isSkillCopyName ? 7 : 6;
  if (skillData && skillData.components && skillData.components.length > 0) {
    const availMaxLevels = skillData.components
      .flatMap(c => (c.levels || []).map(l => l.level))
      .filter(n => Number.isFinite(n) && n > 1);
    const maxLevel = availMaxLevels.length > 0 ? Math.max(...availMaxLevels) : (isSkillCopyName ? 7 : 6);
    maxSkillLevel = maxLevel;
    if (isMaxSkillInvestment) {
      unboostedSkillLevel = maxLevel;
    } else {
      unboostedSkillLevel = Math.min(1 + evolutions + skillSeeds + skillLevelBonus, maxLevel);
    }
    finalSkillLevel = Math.min(unboostedSkillLevel + (monEvent.skillLevelBoost || 0), maxLevel);
  }

  // Determine solo energy factor: explicit numeric override > explicit _energyMode > global soloEnergyMode
  let soloEnergyFactor = ENERGY_FACTOR;
  if (eventConfig && typeof eventConfig._overrideEnergyFactor === 'number') {
    soloEnergyFactor = eventConfig._overrideEnergyFactor;
  } else {
    const activeSoloEnergyMode = (eventConfig && eventConfig._energyMode)
      ? eventConfig._energyMode
      : (typeof getSoloEnergyMode === 'function' ? getSoloEnergyMode() : 'max');
    if (activeSoloEnergyMode === 'decay') {
      soloEnergyFactor = simulateSoloDailyEnergyFactor({
        frequency,
        actualSkillRate,
        natureName,
        subskills,
        level,
        cleanSkillName,
        rawSkill,
        skillData,
        finalSkillLevel,
        monEvent,
        bonusMealEnergy: !!cookingMetrics.bonusMealEnergy
      });
    }
  }

  let helpsPerDay = (SECONDS_IN_DAY / frequency) * soloEnergyFactor;

  const expectedSkills = (eventConfig && typeof eventConfig._overrideExpectedSkills === 'number')
    ? eventConfig._overrideExpectedSkills
    : (helpsPerDay * actualSkillRate);
  
  // Calculate Base Berry Metrics for Extra Helps scaling
  let bfsBonus = 0;
  if (subskills.some(sk => sk.name === "Berry Finding S" && isSubskillUnlocked(sk, level))) {
    bfsBonus = 1;
  }
  const berryDropCount = stats.berry_count || (stats.specialty === "Berries" || stats.specialty === "All" ? 2 : 1);
  const totalBerryPerHelp = berryDropCount + bfsBonus + (monEvent.extraBerryDrop || 0);

  // Construct ingredient array based on level and user overrides
  const allIngredients = [];
  const ings = stats.ingredients;

  let lvl1Opt = Array.isArray(ings.lvl1) ? ings.lvl1[0] : ings.lvl1;
  if (Array.isArray(ings.lvl1) && ing1Name) {
    const found1 = ings.lvl1.find(i => i.name === ing1Name);
    if (found1) lvl1Opt = found1;
  }
  allIngredients.push({ lvl: 1, name: lvl1Opt.name, count: lvl1Opt.count });
  
  let chosen30 = ings.lvl30.find(i => i.name === ing30Name);
  if (!chosen30) chosen30 = ings.lvl30[0]; // default to first option
  allIngredients.push({ lvl: 30, name: chosen30.name, count: chosen30.count });
  
  let chosen60 = ings.lvl60.find(i => i.name === ing60Name);
  if (!chosen60) chosen60 = ings.lvl60[0];
  allIngredients.push({ lvl: 60, name: chosen60.name, count: chosen60.count });

  const actualIngredients = allIngredients.filter(ing => level >= ing.lvl);
  
  // Calculate Daily Skill Output
  let dailySkillStrength = 0;
  let skillBerriesSelf = 0;
  let skillBerriesTeam = 0;
  let skillBerryStrength = 0;
  let skillYields = [];

  if (skillData && skillData.components && skillData.components.length > 0) {
     skillData.components.forEach(component => {
       // Skip components that are pure conditional modifiers with no direct output value
       const cn = component.component_name;
       if (cn.includes("Species Count") || cn.includes("Recovery Weighting") || cn === "Target Weighting") return;
       // Keep Moonlight's "Energy Recovery (By Chance)" (45% teammate heal), skip other non-output Chance metadata
       const isMoonlightChance = (cleanSkillName === "Moonlight" || rawSkill.includes("Moonlight")) && cn.includes("Energy Recovery (By Chance)");
       if (cn.includes("Chance") && !cn.includes("Tasty") && !cn.includes("Candies") && !cn.includes("Extra Items") && !isMoonlightChance) return;
       // Skip conditional bonuses that require specific team composition
       if (cn.includes("Condition (") || cn.includes("By Pokémon") || (cleanSkillName.includes("Plus") && cn.includes("Extra Ingredients"))) return;
       
       // Skip Extra Helps if it's Energizing Cheer S / Nuzzle (not Heal Pulse)
       if (cleanSkillName === "Heal Pulse" && cn.includes("Extra Helps") && !rawSkill.includes("Heal Pulse")) return;
       
       let actualSkillLevel = finalSkillLevel;
       if (component.levels && component.levels.length > 0) {
         // Clamp to the max level AVAILABLE IN THIS COMPONENT (not just count)
         const availableLevels = component.levels.map(l => l.level).sort((a,b) => a-b);
         const maxAvail = availableLevels[availableLevels.length - 1];
         actualSkillLevel = Math.min(finalSkillLevel, maxAvail);
         // If exact level not present, fall back to nearest lower, then minimum
         if (!component.levels.find(l => l.level === actualSkillLevel)) {
           const lower = availableLevels.filter(l => l <= actualSkillLevel);
           actualSkillLevel = lower.length > 0 ? lower[lower.length - 1] : availableLevels[0];
         }
       }
       const levelData = component.levels.find(l => l.level === actualSkillLevel);
       
       if (levelData || component.levels.length === 0) {
         let compSkillType = component.metric_type;
         let compSkillValue = 0;
         let compTeamBonus = 0;
         let targetLabel = null;
         
         if (levelData) {
            if (typeof levelData.value === 'object') {
              if (Array.isArray(levelData.value)) {
                // Hyper Cutter (Mawile): 16.67% Great Success for 2x drops -> expected 1.1667x base count
                const baseDrawVal = levelData.value[0].count || levelData.value[0].amount || levelData.value[0].value || 0;
                const isHyperCutter = cleanSkillName.includes("Hyper Cutter") || (speciesName && speciesName.toLowerCase() === 'mawile');
                compSkillValue = isHyperCutter ? (baseDrawVal * (7 / 6)) : baseDrawVal;
              } else if (levelData.value.count !== undefined) {
                compSkillValue = levelData.value.count || 1;
              } else if (levelData.value.min !== undefined) {
                compSkillValue = (levelData.value.min + levelData.value.max) / 2;
              } else if (levelData.value.same_type_x1) {
               // Baseline assumption: only 1 of the same type on team
               compSkillValue = levelData.value.same_type_x1.self || 0;
               compTeamBonus = levelData.value.same_type_x1.member || 0;
             } else if (levelData.value.species_1) {
               // Baseline assumption: Latios is the only Dragon-type on field
               compSkillValue = levelData.value.species_1.self || 0;
               compTeamBonus = levelData.value.species_1.member || 0;
             } else if (levelData.value.base !== undefined) {
               compSkillValue = levelData.value.base;
               compTeamBonus = levelData.value.team_bonus || 0;
             } else if (levelData.value.pokemon !== undefined || levelData.value.condition !== undefined) {
               // Conditional bonus (e.g. "Latias on team" extra berries) - skip as unpredictable
               return;
             } else {
               compSkillValue = 0;
             }
           } else {
             compSkillValue = levelData.value || 0;
           }
         }
          if (cleanSkillName === "Heal Pulse") {
            // Heal Pulse targets TWO Pokémon (both 6/8/10/13/17/22 Energy per target -> 12..44 total, AND Extra Helps x2)
            compSkillValue *= 2;
          }
          if (isMoonlightChance) {
            // Moonlight 45% Great Success chance to heal 1 random teammate
            compSkillValue *= 0.45;
          }

          // Apply targeted Event Skill Effect Multiplier ONLY to matching effect component
          const compEffectCategory = classifySkillComponentEffect(component, cleanSkillName);
          const compEffectMult = getComponentEffectMultiplier(monEvent.skillEffectMults, compEffectCategory);
          compSkillValue *= compEffectMult;
          compTeamBonus *= compEffectMult;
          
          let compDailyYield = compSkillValue * expectedSkills;
          let compFormatted = "";
          let compRawStr = 0;
          let compIsTasty = false;
          let pool = [];
          let B_avg = 0;
          let soloZoneBonusStr = 0;
          let isDeterministicIngSkill = false;

          const isPotComp = cn.includes("Pot") || compSkillType === "pot_expansion" || cleanSkillName === "Cooking Power-Up S" || cleanSkillName.includes("Minus");
          const isTastyComp = (compSkillType === "tasty_chance" || cleanSkillName === "Tasty Chance S" || cleanSkillName.includes("Tasty Chance") || cleanSkillName.includes("Cooking Advance") || cleanSkillName.includes("Mystical Fire") || cn.includes("Tasty Chance") || cn.includes("Extra Tasty")) && compSkillType !== "berries";

          if (isPotComp) {
            compFormatted = `<span class="inline-flex items-center gap-1"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="vd-skill-prod-icon" alt="Pot" />+${compDailyYield.toFixed(1)} Pot</span>`;
          } else if (isTastyComp) {
            compIsTasty = true;
            compFormatted = `<span class="inline-flex items-center gap-1"><img src="assets/icons/Sleep_Tasty_Icon_S.png" class="vd-skill-prod-icon" alt="Crit" />+${compDailyYield.toFixed(1)}% Crit Rate</span>`;
          } else if (cleanSkillName === "Ingredient Magnet S" || cleanSkillName.includes("Ingredient Draw") || cleanSkillName.includes("Plus") || compSkillType === "ingredients") {
           const sp = speciesName ? speciesName.toLowerCase() : '';
           const isSuperLuck = cleanSkillName.includes("Super Luck") || sp === 'honchkrow' || sp === 'murkrow';
           const ingMultiplier = isSuperLuck ? 0.86 : 1.0;
           const avgIngStr = getAverageIngredientStrength(speciesName, activeMealIngredients);
           const rawStr = compDailyYield * ingMultiplier * avgIngStr * cookingMetrics.dishEvalMult * areaBonusMult;
           compRawStr = rawStr;
           dailySkillStrength += rawStr;
           
           pool = Object.keys(INGREDIENT_BASE_STRENGTH);
           if (cleanSkillName.includes("Hyper Cutter") || sp === 'mawile') {
             pool = ["Soft Potato", "Pure Oil", "Snoozy Tomato", "Greengrass Corn"];
           } else if (isSuperLuck) {
             pool = ["Tasty Mushroom", "Bean Sausage", "Greengrass Soybeans", "Rousing Coffee"];
           } else if (sp === 'crustle' || sp === 'dwebble') {
             pool = ["Glossy Avocado", "Soft Potato", "Pure Oil"];
           } else if (sp === 'ribombee' || sp === 'cutiefly') {
             pool = ["Honey", "Greengrass Corn", "Pure Oil"];
           } else if (sp === 'sandslash' || sp === 'sandshrew') {
             pool = ["Plump Pumpkin", "Soft Potato", "Greengrass Corn"];
           } else if (sp === 'hawlucha') {
             pool = ["Fiery Herb", "Bean Sausage", "Warming Ginger"];
           } else if (sp === 'delibird') {
             pool = ["Fancy Egg", "Fancy Apple"];
           } else if (cleanSkillName.includes("Plus") && (component.component_name === "Extra Ingredients" || component.component_name.includes("Extra"))) {
             const defLvl1 = stats.ingredients?.lvl1?.[0]?.name || stats.ingredients?.lvl1?.name || 'Fancy Apple';
             pool = [actualIngredients[0]?.name || defLvl1];
           }
           
           isDeterministicIngSkill = cleanSkillName.includes("Ingredient Draw") || cleanSkillName.includes("Hyper Cutter") || cleanSkillName.includes("Super Luck") || (cleanSkillName.includes("Plus") && component.component_name.includes("Extra"));

           if (cleanSkillName.includes("Ingredient Draw") || cleanSkillName.includes("Hyper Cutter") || cleanSkillName.includes("Super Luck")) {
             const share = isSuperLuck ? (compDailyYield * 0.215) : (compDailyYield / pool.length);
             const ingIconsHtml = pool.map(name => {
               const slug = name.toLowerCase().replace(/\s+/g,'');
               const glow = activeMealIngredients[name] ? 'box-shadow: 0 0 6px 2px #fbbf24; border-radius: 50%;' : '';
               return `<div style="display:flex; align-items:center; gap:2px;"><img src="assets/ingredients/${slug}.png" style="width:26px;height:26px;vertical-align:middle;${glow}" onerror="this.style.display='none'" title="${name}"/> <span style="font-size:0.75rem; font-weight:bold; color:#64748b;">+${share.toFixed(1)}</span></div>`;
             }).join(' ');

             if (isSuperLuck) {
               const shardEntries = (levelData && Array.isArray(levelData.value))
                 ? levelData.value.filter(v => v.item === "Dream Shards")
                 : [];
               let shardsPerProc = 0;
               shardEntries.forEach(entry => {
                 shardsPerProc += (entry.count || 0) * ((entry.probability || 0) / 100);
               });
               if (shardsPerProc === 0) {
                 // Fixed 4,000 (11.2%) and 20,000 (2.8%) Dream Shard rolls at all levels = 1,008 expected Shards/proc
                 shardsPerProc = 1008;
               }
               const shardEffMult = getComponentEffectMultiplier(monEvent.skillEffectMults, 'dream_shards');
               shardsPerProc *= shardEffMult;
               const dailyShards = expectedSkills * shardsPerProc;
               compFormatted = `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:2px;">${ingIconsHtml}</div><div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;"><span style="font-size:0.75rem; font-weight:bold; color:#0ea5e9; display:inline-flex; align-items:center; gap:3px;"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="vd-skill-prod-icon" alt="Str" />+${Math.floor(rawStr).toLocaleString()}</span><span style="font-size:0.75rem; font-weight:bold; color:#8b5cf6; display:inline-flex; align-items:center; gap:3px;"><img src="assets/icons/120px-Sleep_Skill_Dream_Shard_Magnet_S.png" class="vd-skill-prod-icon" alt="Shards" />+${Math.round(dailyShards).toLocaleString()} Shards</span></div>`;
               if (dailyShards > 0) {
                 skillYields.push({
                   type: 'dream_shards',
                   name: 'Dream Shards',
                   value: shardsPerProc,
                   dailyYield: dailyShards,
                   formatted: `<span class="inline-flex items-center gap-1"><img src="assets/icons/120px-Sleep_Skill_Dream_Shard_Magnet_S.png" class="vd-skill-prod-icon" alt="Shards" />+${Math.round(dailyShards).toLocaleString()} Shards</span>`
                 });
               }
             } else {
               compFormatted = `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:2px;">${ingIconsHtml}</div><div style="font-size:0.75rem; font-weight:bold; color:#0ea5e9; display:inline-flex; align-items:center; gap:3px;"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="vd-skill-prod-icon" alt="Str" />+${Math.floor(rawStr).toLocaleString()}</div>`;
             }
           } else if (cleanSkillName === "Present" || cleanSkillName === "Ingredient Magnet S" || cleanSkillName.includes("Plus")) {
             compFormatted = `<div style="display:flex; align-items:center; gap:4px;"><img src="assets/icons/Sleep_Ingredient_Icon_S.png" class="vd-skill-prod-icon" alt="Ing" /><span>+${compDailyYield.toFixed(1)} Ing</span></div><div style="font-size:0.75rem; font-weight:bold; color:#0ea5e9; display:inline-flex; align-items:center; gap:3px;"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="vd-skill-prod-icon" alt="Str" />+${Math.floor(rawStr).toLocaleString()}</div>`;
           } else {
             compFormatted = `<span class="inline-flex items-center gap-1"><img src="assets/icons/Sleep_Ingredient_Icon_S.png" class="vd-skill-prod-icon" alt="Ing" />+${compDailyYield.toFixed(1)} Ing <span class="vd-str-paren">(<img src="assets/icons/Sleep_Strength_Icon_S.png" class="vd-skill-prod-icon" alt="Str" />+${Math.floor(rawStr).toLocaleString()})</span></span>`;
           }
         } else if (compSkillType === "strength" || compSkillType === "strength_random") {
            if (cleanSkillName === "Dream Shard Magnet S") return;
            const rawStr = compDailyYield * areaBonusMult;
            compRawStr = rawStr;
            dailySkillStrength += rawStr;
            if (cleanSkillName.includes("Psystrike")) {
              compFormatted = `<span class="inline-flex items-center gap-1"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="vd-skill-prod-icon" alt="Str" />+${Math.round(rawStr).toLocaleString()}</span>`;
            } else {
              compFormatted = `<span class="inline-flex items-center gap-1"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="vd-skill-prod-icon" alt="Str" />+${Math.floor(rawStr).toLocaleString()}</span>`;
            }
         } else if (compSkillType === "zone_multiplier") {
           const procBonusPercent = compSkillValue;
           const P = expectedSkills;
           const rawTcap = (P * procBonusPercent > 0) ? (24 / (P * procBonusPercent)) : 7;
           const T_cap = Math.min(7, rawTcap);
           const rampAvg = (Math.min(24, P * procBonusPercent * T_cap) / 2) * T_cap;
           const plateauAvg = 24 * (7 - T_cap);
           B_avg = (rampAvg + plateauAvg) / 7;

           // In Solo (Visual Table):
           // Apply B_avg to Mewtwo's daily Mago Berry yield and attribute berry bonus strength directly into Mewtwo's Main Skill value column
           const helpsWithBerry = helpsPerDay * (1 - ingRate);
           const totalMagoBerries = helpsWithBerry * totalBerryPerHelp;
           const soloBerryStr = totalMagoBerries * berryStrength * areaBonusMult;
           soloZoneBonusStr = soloBerryStr * (B_avg / 100);

           dailySkillStrength += soloZoneBonusStr;
           compFormatted = `<span class="inline-flex items-center gap-1"><img src="assets/icons/120px-Sleep_Skill_Berry_Zone.png" class="vd-skill-prod-icon" alt="Zone" />+${Math.round(soloZoneBonusStr).toLocaleString()} Berry Zone (${B_avg.toFixed(1)}%)</span>`;
         } else if (compSkillType === "energy") {
           const enIcon = `<img src="assets/icons/Sleep_Energy_Icon_S.png" class="vd-skill-prod-icon" alt="Energy" />`;
           if (cleanSkillName === "Bad Dreams" || rawSkill.includes("Bad Dreams") || compSkillValue < 0) {
             compFormatted = `<span class="inline-flex items-center gap-1">${enIcon}${compDailyYield.toFixed(1)} Energy (Drain Non-Dark)</span>`;
           } else if (cleanSkillName === "Lunar Blessing") {
             compFormatted = `<span class="inline-flex items-center gap-1">${enIcon}+${compDailyYield.toFixed(1)} Energy (Team)</span>`;
           } else if (cleanSkillName === "Energy for Everyone S" || cleanSkillName === "Berry Juice") {
             const selfEnergy = `<span class="inline-flex items-center gap-1">${enIcon}+${compDailyYield.toFixed(1)} Energy (Self)</span>`;
             const teamEnergy = `<span class="inline-flex items-center gap-1">${enIcon}+${(compDailyYield * 4).toFixed(1)} Energy (Team)</span>`;
             compFormatted = `${selfEnergy}<br>${teamEnergy}`;
           } else if (cleanSkillName === "Heal Pulse" || rawSkill.includes("Heal Pulse")) {
             targetLabel = "Target: Lowest Energy Teammates";
             compFormatted = `<span class="inline-flex items-center gap-1">${enIcon}+${compDailyYield.toFixed(1)} Energy (Team)</span>`;
           } else if (cleanSkillName === "Energizing Cheer S" || rawSkill.includes("Energizing Cheer") || rawSkill.includes("Nuzzle")) {
             targetLabel = "Target: 1 Random Teammate";
             compFormatted = `<span class="inline-flex items-center gap-1">${enIcon}+${compDailyYield.toFixed(1)} Energy</span>`;
           } else if (isMoonlightChance) {
             compFormatted = `<span class="inline-flex items-center gap-1">${enIcon}+${compDailyYield.toFixed(1)} Energy (45% Ally)</span>`;
           } else {
             compFormatted = `<span class="inline-flex items-center gap-1">${enIcon}+${compDailyYield.toFixed(1)} Energy</span>`;
           }
         } else if (compSkillType === "dream_shards") {
           compFormatted = `<span class="inline-flex items-center gap-1"><img src="assets/icons/120px-Sleep_Skill_Dream_Shard_Magnet_S.png" class="vd-skill-prod-icon" alt="Shards" />+${Math.floor(compDailyYield).toLocaleString()} Shards</span>`;
         } else if (compSkillType === "berries") {
           if (component.component_name.includes("Berry Burst") || cleanSkillName === "Draco Meteor" || cleanSkillName === "Lunar Blessing" || cleanSkillName.includes("Disguise")) {
              const isDisguiseSkill = cleanSkillName.includes("Disguise") || rawSkill.includes("Disguise");
              const burstEffectiveProcs = isDisguiseSkill
                ? (expectedSkills + 2 * (1 - Math.pow(1 - 0.185, Math.max(0, expectedSkills))))
                : expectedSkills;
              compDailyYield = compSkillValue * burstEffectiveProcs;
              const rawStr = compDailyYield * berryStrength * areaBonusMult;
              dailySkillStrength += rawStr;
              skillBerriesSelf += compDailyYield;
              skillBerryStrength += rawStr;
              const selfBerriesFormatted = `<span class="inline-flex items-center gap-1"><img src="assets/berries/${berryName.toLowerCase()}.png" class="vd-skill-berry-icon" onerror="this.src='assets/items/${berryName.toLowerCase()}berry.png'"/>+${compDailyYield.toFixed(1)} <span class="vd-str-paren">(<img src="assets/icons/Sleep_Strength_Icon_S.png" class="vd-skill-prod-icon" alt="Str" />+${Math.floor(rawStr).toLocaleString()})</span></span>`;
              skillYields.push({ 
                type: compSkillType + "_self", 
                name: component.component_name,
                berryName,
                value: compSkillValue, 
                dailyYield: compDailyYield, 
                formatted: selfBerriesFormatted, 
                targetLabel: null,
                skillBerryStrength: rawStr 
              });
              
              if (compTeamBonus > 0) {
                const teamDailyYield = compTeamBonus * 4 * burstEffectiveProcs;
                skillBerriesTeam += teamDailyYield;
                const teamBerriesFormatted = `<span class="inline-flex items-center gap-1"><img src="assets/icons/Sleep_Berry_Icon_S.png" class="vd-skill-berry-icon" alt="Team Berries"/>+${teamDailyYield.toFixed(1)} Team Berries</span>`;
                skillYields.push({ 
                  type: compSkillType + "_team", 
                  name: 'Team Berries',
                  value: compTeamBonus * 4, 
                  dailyYield: teamDailyYield, 
                  formatted: teamBerriesFormatted, 
                  targetLabel: null,
                  skillBerryStrength: 0 
                });
              }
              return; // Skip normal berries block
           } else {
             const rawStr = compDailyYield * berryStrength * areaBonusMult;
             compRawStr = rawStr;
             dailySkillStrength += rawStr;
             compFormatted = `<span class="inline-flex items-center gap-1"><img src="assets/berries/${berryName.toLowerCase()}.png" class="vd-skill-berry-icon" onerror="this.src='assets/items/${berryName.toLowerCase()}berry.png'"/>+${compDailyYield.toFixed(1)} <span class="vd-str-paren">(<img src="assets/icons/Sleep_Strength_Icon_S.png" class="vd-skill-prod-icon" alt="Str" />+${Math.floor(rawStr).toLocaleString()})</span></span>`;
           }
         } else if (compSkillType === "item_proc") {
              const cn = component.component_name;
              if (cleanSkillName === "Berry Juice" || cn.includes("Berry Juice") || (levelData && levelData.value && levelData.value.item === "drink")) {
                const juiceRate = 0.185; // 18.5% datamined trigger probability
                compDailyYield = expectedSkills * juiceRate * (compSkillValue || 1);
                compFormatted = `<span class="inline-flex items-center gap-1" title="Berry Juice (18.5% chance/proc)"><img src="assets/items/berryjuice.png?v=187" class="vd-skill-prod-icon" alt="Berry Juice" onerror="this.style.display='none'"/>+${compDailyYield.toFixed(2)}</span>`;
              } else if (cleanSkillName.includes("Helpful") || cleanSkillName.includes("Skillful Help") || cleanSkillName === "Helper Boost" || cn.includes("Extra Helps")) {
                const expectedHelps = (cleanSkillName.includes("Helpful") || cleanSkillName.includes("Skillful Help")) ? compDailyYield * 0.20 : compDailyYield;
                
                let totalBerryPerHelp = stats.berry_count || (stats.specialty === "Berries" || stats.specialty === "All" ? 2 : 1);
                if (subskills.some(sk => sk.name === "Berry Finding S" && isSubskillUnlocked(sk, level))) totalBerryPerHelp += 1;
                
                const extraBerries = expectedHelps * (1 - ingRate) * totalBerryPerHelp;
                const extraIngs = expectedHelps * ingRate;
                
                const avgIngStr = getAverageIngredientStrength(speciesName, activeMealIngredients);
               
               const rawStr = (extraBerries * berryStrength + extraIngs * avgIngStr) * areaBonusMult;
               dailySkillStrength += rawStr;
               
               // Build per-ingredient icon+count display - sum by ingredient name
               const ingTotals = {};
               actualIngredients.forEach(ing => {
                 const totalCount = actualIngredients.reduce((s,i) => s + i.count, 0);
                 const share = ing.count / totalCount;
                 const name = ing.name;
                 ingTotals[name] = (ingTotals[name] || 0) + (extraIngs * share);
               });
               const ingIconsHtml = Object.entries(ingTotals).map(([name, qty]) => {
                 const slug = name.toLowerCase().replace(/\s+/g,'');
                 const glow = activeMealIngredients[name] ? 'box-shadow: 0 0 6px 2px #fbbf24; border-radius: 50%;' : '';
                 return `<img src="assets/ingredients/${slug}.png" style="width:26px;height:26px;vertical-align:middle;margin-right:1px;${glow}" onerror="this.style.display='none'"/>+${qty.toFixed(1)}`;
               }).join(' ');
               
               if (cleanSkillName === "Heal Pulse" && rawSkill.includes("Heal Pulse")) {
                 const helpsLine = `<div style="display:flex; align-items:center; flex-wrap:wrap; gap:4px;"><img src="assets/items/${berryName.toLowerCase()}berry.png" style="width:26px;height:26px;vertical-align:middle;margin-right:1px;" onerror="this.style.display='none'"/>+${extraBerries.toFixed(1)} ${ingIconsHtml}</div>`;
                 const strLine = `<span class="inline-flex items-center gap-1"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="vd-skill-prod-icon" alt="Str" />+${Math.floor(rawStr).toLocaleString()}</span>`;
                 skillYields.push({ type: compSkillType + "_items", name: component.component_name || 'Extra Helps', value: compSkillValue, dailyYield: compDailyYield, formatted: helpsLine });
                 skillYields.push({ type: compSkillType + "_str", name: 'Extra Helps Strength', value: compSkillValue, dailyYield: compDailyYield, formatted: strLine });
                 return;
               } else {
                 compFormatted = `<div style="display:flex; align-items:center; flex-wrap:wrap; gap:4px;"><img src="assets/items/${berryName.toLowerCase()}berry.png" style="width:26px;height:26px;vertical-align:middle;margin-right:1px;" onerror="this.style.display='none'"/>+${extraBerries.toFixed(1)} ${ingIconsHtml}</div><div style="font-weight:bold; color:#0ea5e9; display:inline-flex; align-items:center; gap:3px;"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="vd-skill-prod-icon" alt="Str" />+${Math.floor(rawStr).toLocaleString()}</div>`;
               }
             } else if (component.component_name.includes("Candies")) {
             const expectedCandies = compDailyYield * (1 / 3); // 33.33% canonical Present candy chance
             compDailyYield = expectedCandies;
             compFormatted = `<span class="inline-flex items-center gap-1" title="Present Bonus Candies (33.33% chance for 4 candies/proc)"><img src="assets/items/handycandys.png?v=187" class="vd-skill-prod-icon" alt="Candy" onerror="this.style.display='none'"/>+${expectedCandies.toFixed(2)}</span>`;
           } else {
             const displayType = compSkillType.replace('_', ' ');
             compFormatted = `+${compDailyYield.toFixed(1)} ${displayType}`;
           }
         } else if (compSkillType === "skill_activation_rolls") {
           const rollsVal = Math.max(1, Math.round(compSkillValue || 1));
           compFormatted = `<span class="inline-flex items-center gap-1" title="Grants ${rollsVal} teammate skill activation roll(s) per proc in 5-member teams"><img src="assets/icons/120px-Sleep_Skill_Extra_Helpful_S.png" class="vd-skill-prod-icon" alt="Bonus" />${rollsVal}x Ally Skill Roll${rollsVal > 1 ? 's' : ''}</span>`;
         }

         // Skip zero-value components to avoid blank "0 berries" lines
         if (compSkillValue === 0 && compDailyYield === 0) return;

         const isSuperLuckDraw = cleanSkillName.includes("Super Luck") || (speciesName && (speciesName.toLowerCase() === 'honchkrow' || speciesName.toLowerCase() === 'murkrow'));
         const drawIngMult = isSuperLuckDraw ? 0.86 : 1.0;

         skillYields.push({
           type: (compSkillType === "item_proc" && component.component_name.includes("Candies")) ? "item_proc_candy" : compSkillType,
           name: component.component_name || cleanSkillName,
           value: compSkillValue,
           dailyYield: compDailyYield,
           formatted: compFormatted,
           targetLabel: targetLabel,
           rawStr: compRawStr,
           ...(compIsTasty ? { isTasty: true } : {}),
           ...(compSkillType === 'zone_multiplier' ? {
             bAvg: B_avg,
             zoneBonusStr: soloZoneBonusStr
           } : {}),
           ...(isDeterministicIngSkill && pool && pool.length > 0 ? {
             isDrawSkill: true,
             drawPool: pool,
             pool,
             drawShare: (compDailyYield * drawIngMult) / pool.length,
             drawPerProc: (compSkillValue * drawIngMult) / pool.length
           } : {})
         });
       }
     });
  }

  // Mew Versatile Passive: Always grants Team Candies per skill trigger (Lv.1-5: 1 | Lv.6: 2 | Lv.7: 3 | Lv.8: 4)
  const isMewSpecies = stats.name === 'Mew' || (speciesName && speciesName.toLowerCase().includes('mew') && !speciesName.toLowerCase().includes('mewtwo') && !speciesName.toLowerCase().includes('meowth') && !speciesName.toLowerCase().includes('meowscarada'));
  if (isMewSpecies && expectedSkills > 0) {
    const mewCandiesPerProc = getMewVersatileCandiesPerProc(finalSkillLevel);
    const mewDailyCandies = expectedSkills * mewCandiesPerProc;
    skillYields.push({
      type: 'item_proc_candy',
      name: 'Versatile Team Candies',
      value: mewCandiesPerProc,
      dailyYield: mewDailyCandies,
      formatted: `<span class="inline-flex items-center gap-1" title="Mew Versatile Bonus: +${mewCandiesPerProc} Team Candy/proc at Skill Lv.${finalSkillLevel}"><img src="assets/items/handycandys.png?v=187" class="vd-skill-prod-icon" alt="Candy" onerror="this.style.display='none'"/>+${mewDailyCandies.toFixed(2)}</span>`,
      targetLabel: null,
      rawStr: 0
    });
  }

  const ingYields = {};
  const slotYields = [];
  let unlockedSlots = actualIngredients.length;
  let dailyIngredientStrength = 0;
  
  if (actualIngredients.length > 0) {
    const helpsWithIng = helpsPerDay * ingRate;
    const helpsPerSlot = helpsWithIng / unlockedSlots;
    
    // Expert & Event Flat Ingredient Drop Bonuses (regular helps ONLY, never applied to skill procs)
    let expertIngBonus = 0;
    if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'ingredient') {
      expertIngBonus = stats.specialty === "Ingredients" ? 1.5 : 1.0;
    }
    const eventIngBonus = monEvent.extraIngDrop || 0;
    
    actualIngredients.forEach(ing => {
      const effectiveCount = ing.count + expertIngBonus + eventIngBonus;
      const slotAmt = helpsPerSlot * effectiveCount;
      ingYields[ing.name] = (ingYields[ing.name] || 0) + slotAmt;
      slotYields.push({ name: ing.name, amount: slotAmt });
    });

    // v142: Event bonus specific ingredient drop per regular ingredient help (e.g. Bountiful Banquet +1 Snackable Nuts)
    if (monEvent.extraSpecificIngs) {
      Object.entries(monEvent.extraSpecificIngs).forEach(([specIngName, specQty]) => {
        if (specIngName && specQty > 0) {
          const specAmt = helpsWithIng * specQty;
          ingYields[specIngName] = (ingYields[specIngName] || 0) + specAmt;
        }
      });
    }
    
    const featIng = cookingMetrics.featuredIngredient || '';
    const featMult = (featIng && cookingMetrics.featuredIngDishMult > 1.0) ? cookingMetrics.featuredIngDishMult : 1.0;
    Object.entries(ingYields).forEach(([name, amt]) => {
      const ingMult = (featIng && name === featIng) ? featMult : 1.0;
      const mealData = activeMealIngredients[name];
      if (mealData) {
        const base = INGREDIENT_BASE_STRENGTH[name] ?? 90;
        const scaledTarget = (mealData.target || 0) * cookingMetrics.effectiveTargetPotMult;
        const boostedQty = Math.min(amt, scaledTarget);
        const excessQty = Math.max(0, amt - scaledTarget);
        dailyIngredientStrength += ((boostedQty * base * mealData.multiplier) + (excessQty * base)) * cookingMetrics.dishEvalMult * ingMult * areaBonusMult;
      } else {
        dailyIngredientStrength += amt * (INGREDIENT_BASE_STRENGTH[name] ?? 90) * cookingMetrics.dishEvalMult * ingMult * areaBonusMult;
      }
    });
  }

  // Calculate Berry Math
  
  const helpsWithBerry = helpsPerDay * (1 - ingRate);
  const totalBerries = helpsWithBerry * totalBerryPerHelp;
  const dailyBerryStrength = totalBerries * berryStrength * areaBonusMult;

  // v2.9.0: base_inventory already includes stage carry limit regardless of catch stage
  let inventory = (stats.base_inventory || 15) + (ribbon.carryBonus || 0) + (monEvent.carryLimitBonus || 0);
  if (subskills.some(sk => sk.name === "Inventory Up L" && isSubskillUnlocked(sk, level))) inventory += 18;
  if (subskills.some(sk => sk.name === "Inventory Up M" && isSubskillUnlocked(sk, level))) inventory += 12;
  if (subskills.some(sk => sk.name === "Inventory Up S" && isSubskillUnlocked(sk, level))) inventory += 6;
  if ((monEvent.carryLimitMult || 1.0) !== 1.0) {
    inventory = Math.round(inventory * monEvent.carryLimitMult);
  }
  if (isGoodCamp) {
    inventory = Math.floor(inventory * 1.2);
  }

  // Estimate Time-to-Full-Pack under active frequency & energy factor
  let avgIngPerIngHelp = 1;
  if (actualIngredients.length > 0) {
    let expIngBonus = 0;
    if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'ingredient') {
      expIngBonus = stats.specialty === "Ingredients" ? 1.5 : 1.0;
    }
    const evIngBonus = monEvent.extraIngDrop || 0;
    const evSpecBonus = Object.values(monEvent.extraSpecificIngs || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    avgIngPerIngHelp = (actualIngredients.reduce((s, ing) => s + ing.count + expIngBonus + evIngBonus, 0) / actualIngredients.length) + evSpecBonus;
  }
  const avgItemsPerHelp = ((1 - ingRate) * totalBerryPerHelp) + (ingRate * avgIngPerIngHelp);
  const helpsToFill = avgItemsPerHelp > 0 ? (inventory / avgItemsPerHelp) : 10;
  const secondsToFull = Math.round(helpsToFill * (frequency / Math.max(0.5, soloEnergyFactor)));
  const fullHours = Math.floor(secondsToFull / 3600);
  const fullMins = Math.floor((secondsToFull % 3600) / 60);
  const timeToFullPackFormatted = fullHours > 0 ? `${fullHours}h ${fullMins}m` : `${fullMins}m`;

  // Final Safety Fallbacks
  if (isNaN(dailyBerryStrength) || !isFinite(dailyBerryStrength)) dailyBerryStrength = 0;
  if (isNaN(dailyIngredientStrength) || !isFinite(dailyIngredientStrength)) dailyIngredientStrength = 0;
  if (isNaN(dailySkillStrength) || !isFinite(dailySkillStrength)) dailySkillStrength = 0;

  // Helping Bonus Full Team Valuation
  const hasHB = subskills.some(sk => sk.name.toLowerCase().trim() === 'helping bonus' && isSubskillUnlocked(sk, level));
  const baseSelfStrength = dailyBerryStrength + dailyIngredientStrength + dailySkillStrength;
  let hbTeamAuraStrength = 0;
  if (hasHB && activeHBMode === 'team') {
    hbTeamAuraStrength = Math.round(baseSelfStrength * 0.221);
  }

  return {
    specialty: stats.specialty,
    mainSkill: cleanSkillName,
    frequency,
    frequencyFormatted: formatTime(frequency),
    energyFactor: soloEnergyFactor,
    helpsPerDay: helpsPerDay.toFixed(2),
    ingRate: (ingRate * 100).toFixed(2),
    skillRate: actualSkillRate,
    expectedSkills: expectedSkills.toFixed(2),
    inventory: inventory,
    timeToFullPackFormatted,
    isGoodCamp,
    externalHBStacks,
    hbMode: activeHBMode,
    hasHB,
    hbTeamAuraStrength,
    hbAuraPct: 22.1,
    berryName,
    berryPerHelp: totalBerryPerHelp,
    hasBFS: bfsBonus > 0,
    isFavorite,
    isMainFav,
    berryMultiplier: berryStrengthMult,
    skillLevel: skillYields.length > 0 ? Math.max(finalSkillLevel, skillYields[0].value > 0 ? finalSkillLevel : 1) : finalSkillLevel,
    unboostedSkillLevel,
    maxSkillLevel,
    rawSkillLevelBoost: monEvent.skillLevelBoost || 0,
    eventBadges: monEvent.badges || [],
    extraIngDrop: monEvent.extraIngDrop || 0,
    skillTriggerMult: monEvent.skillTriggerMult || 1.0,
    dishEvalMult: cookingMetrics.dishEvalMult,
    effectiveTargetPotMult: cookingMetrics.effectiveTargetPotMult,
    bonusMealEnergy: !!cookingMetrics.bonusMealEnergy,
    skillValue: skillYields.length > 0 ? skillYields[0].value : 0,
    skillType: skillYields.length > 0 ? skillYields[0].type : '',
    dailySkillYield: skillYields.length > 0 ? skillYields[0].dailyYield : 0,
    skillYields: skillYields,
    unlockedSlots,
    ingYields,
    slotYields,
    allIngredients,
    actualIngredients,
    totalBerries: totalBerries.toFixed(2),
    skillBerriesSelf,
    skillBerriesTeam,
    totalSkillBerries: skillBerriesSelf + skillBerriesTeam,
    skillBerryStrength: Math.floor(skillBerryStrength),
    dailyBerryStrength: Math.floor(dailyBerryStrength),
    dailyIngredientStrength: Math.floor(dailyIngredientStrength),
    dailySkillStrength: Math.floor(dailySkillStrength),
    baseSelfStrength: Math.floor(baseSelfStrength),
    totalStrength: Math.floor(baseSelfStrength + hbTeamAuraStrength),
    ribbonTier: ribbon.tier,
    ribbonHours: ribbon.hours,
    ribbonCarryBonus: ribbon.carryBonus,
    ribbonFreqReduction: ribbon.freqReduction,
    ribbonAssetUrl: ribbon.assetUrl
  };
}
