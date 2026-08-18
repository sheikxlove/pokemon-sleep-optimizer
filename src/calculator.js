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
  "Fancy Apple": 90, "Moomoo Milk": 98, "Honey": 101, "Bean Sausage": 103,
  "Warming Ginger": 109, "Snoozy Tomato": 110, "Fancy Egg": 115, "Pure Oil": 121,
  "Soft Potato": 124, "Fiery Herb": 130, "Soothing Cacao": 151,
  "Tasty Mushroom": 167, "Large Leek": 185, "Slowpoke Tail": 342,
  "Greengrass Corn": 140, "Rousing Coffee": 100, "Greengrass Soybeans": 100
};

import { 
  POKEMON_BASE_STATS, 
  getPokemonStats,
  MAIN_SKILL_VALUES 
} from './pokemonData.js?v=4';
export { POKEMON_BASE_STATS, getPokemonStats };

// Nature speed multipliers (applied to help frequency, lower is faster)
export const NATURE_FREQ_MULT = {
  "Lonely":0.9,"Adamant":0.9,"Naughty":0.9,"Brave":0.9,
  "Bold":1.07,"Modest":1.07,"Calm":1.07,"Timid":1.07,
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

export function calcFrequency(baseFreqSecs, level, nature, subskills=[]) {
  const lvlFactor = (501 - Math.min(level, 100)) / 500;
  const natureMult = NATURE_FREQ_MULT[nature] ?? 1.0;
  let speedBonus = 0;
  subskills.forEach(sk => { 
    if (level >= sk.level && sk.name) speedBonus += SUBSKILL_SPEED[sk.name.toLowerCase().trim()] ?? 0; 
  });
  // Speed bonus from subskills is capped at 35%
  speedBonus = Math.min(speedBonus, 0.35);
  return Math.floor(baseFreqSecs * lvlFactor * natureMult * (1 - speedBonus));
}

export function calcIngRate(baseIngRate, nature, subskills=[], level=30) {
  const natureMult = NATURE_ING_MULT[nature] ?? 1.0;
  let ingBonus = 0;
  subskills.forEach(sk => { 
    if (level >= sk.level && sk.name) ingBonus += SUBSKILL_ING[sk.name.toLowerCase().trim()] ?? 0; 
  });
  return Math.min(baseIngRate * natureMult * (1 + ingBonus), 1.0);
}

export function formatTime(s) { return `${Math.floor(s/60)}m ${s%60}s`; }

export function calcProduction(speciesName, level, natureName, subskills, ing30Name, ing60Name, evolutions = 0, skillSeeds = 0) {
  const stats = getPokemonStats(speciesName);
  if (!stats) return { error: "Species not found" };

  const frequency = calcFrequency(stats.base_freq_s, level, natureName, subskills);
  const helpsPerDay = (SECONDS_IN_DAY / frequency) * ENERGY_FACTOR;
  
  const ingRate = calcIngRate(stats.base_ing_rate, natureName, subskills, level);
  
  // Calculate skill rate
  const skillNatureMult = NATURE_SKILL_MULT[natureName] ?? 1.0;
  let skillBonus = 0;
  let skillLevelBonus = evolutions + skillSeeds;
  subskills.forEach(sk => {
    if (level >= sk.level && sk.name) {
      const lowerName = sk.name.toLowerCase().trim();
      skillBonus += SUBSKILL_SKILL[lowerName] ?? 0;
      if (lowerName === "skill level up m") skillLevelBonus += 2;
      if (lowerName === "skill level up s") skillLevelBonus += 1;
    }
  });
  
  const actualSkillRate = stats.base_skill_rate * skillNatureMult * (1 + skillBonus);
  const expectedSkills = helpsPerDay * actualSkillRate;
  const finalSkillLevel = Math.min(1 + skillLevelBonus, 7); // Max skill level is 7

  // Calculate Daily Skill Strength (Only for Charge Strength variants)
  let dailySkillStrength = 0;
  let skillValue = 0;
  let skillType = "";
  
  // Clean main skill name (handle Bad Dreams/Present prefixes)
  let cleanSkillName = stats.main_skill || "Unknown";
  if (cleanSkillName.includes("(")) {
    const match = cleanSkillName.match(/\((.*?)\)/);
    if (match) cleanSkillName = match[1];
  }
  
  const skillData = MAIN_SKILL_VALUES[cleanSkillName];
  if (skillData) {
     skillValue = skillData.vals[finalSkillLevel] || 0;
     skillType = skillData.type;
     if (skillType === "strength") {
       dailySkillStrength = skillValue * expectedSkills;
     }
  }

  // Construct ingredient array based on level and user overrides
  const allIngredients = [];
  const ings = stats.ingredients;

  const lvl1Opt = Array.isArray(ings.lvl1) ? ings.lvl1[0] : ings.lvl1;
  allIngredients.push({ lvl: 1, name: lvl1Opt.name, count: lvl1Opt.count });
  
  let chosen30 = ings.lvl30.find(i => i.name === ing30Name);
  if (!chosen30) chosen30 = ings.lvl30[0]; // default to first option
  allIngredients.push({ lvl: 30, name: chosen30.name, count: chosen30.count });
  
  let chosen60 = ings.lvl60.find(i => i.name === ing60Name);
  if (!chosen60) chosen60 = ings.lvl60[0];
  allIngredients.push({ lvl: 60, name: chosen60.name, count: chosen60.count });

  const actualIngredients = allIngredients.filter(ing => level >= ing.lvl);

  const ingYields = {};
  const slotYields = [];
  let unlockedSlots = actualIngredients.length;
  let dailyIngredientStrength = 0;
  
  if (unlockedSlots > 0) {
    const helpsWithIng = helpsPerDay * ingRate;
    const helpsPerSlot = helpsWithIng / unlockedSlots;

    actualIngredients.forEach(ing => {
      if (!ingYields[ing.name]) ingYields[ing.name] = 0;
      const slotAmt = helpsPerSlot * ing.count;
      ingYields[ing.name] += slotAmt;
      slotYields.push({ name: ing.name, amount: slotAmt });
    });
    
    Object.entries(ingYields).forEach(([name, amt]) => {
      dailyIngredientStrength += amt * (INGREDIENT_BASE_STRENGTH[name] ?? 90);
    });
  }

  // Calculate Berry Math
  const berryName = stats.berry ?? "Grepa";
  const baseBerryStr = BERRY_INFO[berryName] ?? 25;
  const berryStrength = Math.max(baseBerryStr, Math.round(baseBerryStr * Math.pow(1.025, level - 1)));
  
  let bfsBonus = 0;
  if (subskills.some(sk => sk.name && sk.name.toLowerCase().trim() === "berry finding s" && level >= sk.level)) {
    bfsBonus = 1;
  }
  const berryDropCount = stats.specialty === "Berries" ? 2 : 1;
  const totalBerryPerHelp = berryDropCount + bfsBonus;
  const helpsWithBerry = helpsPerDay * (1 - ingRate);
  const totalBerries = helpsWithBerry * totalBerryPerHelp;
  const dailyBerryStrength = totalBerries * berryStrength;

  let inventory = (stats.base_inventory || 15);
  if (subskills.some(sk => sk.name === "Inventory Up L" && level >= sk.level)) inventory += 18;
  if (subskills.some(sk => sk.name === "Inventory Up M" && level >= sk.level)) inventory += 12;
  if (subskills.some(sk => sk.name === "Inventory Up S" && level >= sk.level)) inventory += 6;

  return {
    specialty: stats.specialty,
    mainSkill: stats.main_skill || "Unknown",
    frequencyFormatted: formatTime(frequency),
    helpsPerDay: helpsPerDay.toFixed(2),
    ingRate: (ingRate * 100).toFixed(2),
    skillRate: actualSkillRate,
    expectedSkills: expectedSkills.toFixed(2),
    inventory: inventory,
    skillLevel: finalSkillLevel,
    skillValue: skillValue,
    skillType: skillType,
    unlockedSlots,
    ingYields,
    slotYields,
    allIngredients,
    actualIngredients,
    totalBerries: totalBerries.toFixed(2),
    dailyBerryStrength: Math.floor(dailyBerryStrength),
    dailyIngredientStrength: Math.floor(dailyIngredientStrength),
    dailySkillStrength: Math.floor(dailySkillStrength)
  };
}
