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
  "Soft Potato": 124, "Fiery Herb": 130, "Greengrass Corn": 140, "Soothing Cacao": 151,
  "Glossy Avocado": 162, "Tasty Mushroom": 167, "Large Leek": 185, 
  "Plump Pumpkin": 250, "Slowpoke Tail": 342,
  "Rousing Coffee": 100, "Greengrass Soybeans": 100
};

export function getAverageIngredientStrength(speciesName = '', activeMealIngredients = {}) {
  let pool = Object.keys(INGREDIENT_BASE_STRENGTH);
  
  if (speciesName) {
    const sp = speciesName.toLowerCase();
    if (sp === 'crustle') pool = ["Glossy Avocado", "Soft Potato", "Pure Oil"];
    else if (sp === 'ribombee') pool = ["Honey", "Greengrass Corn", "Pure Oil"];
    else if (sp === 'sandslash') pool = ["Plump Pumpkin", "Soft Potato", "Greengrass Corn"];
    else if (sp === 'hawlucha') pool = ["Fiery Herb", "Bean Sausage", "Warming Ginger"];
    else if (sp === 'cramorant') pool = ["Soft Potato", "Pure Oil", "Glossy Avocado"];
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
  MAIN_SKILLS_DB 
} from './pokemonData.js?v=6';
import { getBerryStrength } from './berryData.js?v=6';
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

export function isSubskillUnlocked(sk, currentLevel) {
  if (!sk || !sk.name) return false;
  const rawLvl = parseInt(sk.level);
  const effLvl = rawLvl === 75 ? 70 : (rawLvl === 100 ? 80 : rawLvl);
  return currentLevel >= effLvl;
}

export function calcFrequency(baseFreqSecs, level, nature, subskills=[]) {
  const lvlFactor = (501 - Math.min(level, 100)) / 500;
  const natureMult = NATURE_FREQ_MULT[nature] ?? 1.0;
  let speedBonus = 0;
  subskills.forEach(sk => { 
    if (isSubskillUnlocked(sk, level)) speedBonus += SUBSKILL_SPEED[sk.name.toLowerCase().trim()] ?? 0; 
  });
  // Speed bonus from subskills is capped at 35%
  speedBonus = Math.min(speedBonus, 0.35);
  return Math.floor(baseFreqSecs * lvlFactor * natureMult * (1 - speedBonus));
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

export function calcProduction(speciesName, level, natureName, subskills, ing30Name, ing60Name, evolutions = 0, skillSeeds = 0, activeFavoriteBerries = [], areaBonus = 0, isMaxSkillInvestment = false, activeMealIngredients = {}, expertSettings = null) {
  const stats = getPokemonStats(speciesName);
  if (!stats) return { error: "Species not found" };

  const berryName = stats.berry ?? "Grepa";
  const cleanBerryName = berryName.toLowerCase().replace(/\s*berry$/, '').trim();
  let baseBerryStr = getBerryStrength(cleanBerryName, level);
  if (!baseBerryStr || isNaN(baseBerryStr)) {
    baseBerryStr = BERRY_INFO[berryName] ?? 25;
  }
  const berryStrengthBase = Number(baseBerryStr) || 0;
  
  const isExpertMode = !!expertSettings;
  const isMainFav = isExpertMode && expertSettings.mainBerry === berryName;
  const isSubFav = isExpertMode && Array.isArray(expertSettings.subBerries) && expertSettings.subBerries.includes(berryName);
  const isFavorite = Array.isArray(activeFavoriteBerries) ? activeFavoriteBerries.includes(berryName) : false;
  
  let berryStrengthMult = isFavorite ? 2.0 : 1.0;
  if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'berry') {
    berryStrengthMult = 2.4;
  }
  const berryStrength = berryStrengthBase * berryStrengthMult;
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

  const baseFrequency = calcFrequency(stats.base_freq_s, level, natureName, subskills);
  // Apply expert speed modifier: baseFreq * (1 - expertSpeedBonus)
  // If expertSpeedBonus is -0.35, frequency becomes baseFreq * 1.35 (slower)
  const frequency = Math.floor(baseFrequency * (1 - expertSpeedBonus));
  let helpsPerDay = (SECONDS_IN_DAY / frequency) * ENERGY_FACTOR;
  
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
  
  let actualSkillRate = stats.base_skill_rate * skillNatureMult * (1 + skillBonus);
  if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'skill') {
    actualSkillRate *= 1.25;
  }
  const expectedSkills = helpsPerDay * actualSkillRate;
  
  // Calculate Base Berry Metrics for Extra Helps scaling
  let bfsBonus = 0;
  if (subskills.some(sk => sk.name === "Berry Finding S" && isSubskillUnlocked(sk, level))) {
    bfsBonus = 1;
  }
  const berryDropCount = stats.specialty === "Berries" ? 2 : 1;
  const totalBerryPerHelp = berryDropCount + bfsBonus;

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
  
  // Calculate Daily Skill Output
  let dailySkillStrength = 0;
  
  // Clean main skill name (handle Bad Dreams/Present prefixes)
  let rawSkill = typeof (stats.main_skill) === 'object' ? stats.main_skill.name : (stats.main_skill || '');
  let cleanSkillName = rawSkill.trim();
  let parsedVariant = stats.skill_variant || null;
  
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
       skillData = skillVariants.find(s => s.skill_variant && s.skill_variant.toLowerCase() === speciesName.toLowerCase()) || skillVariants.find(s => s.skill_name === "Heal Pulse") || skillVariants[0];
    }
  }
  
  if (skillData) {
    cleanSkillName = skillData.skill_name;
  }
  
  let finalSkillLevel = 1;
  let skillYields = [];

  if (skillData && skillData.components && skillData.components.length > 0) {
     const maxLevelRaw = Math.max(...skillData.components.map(c => c.levels.length > 0 ? c.levels.length : 7));
     const maxLevel = isFinite(maxLevelRaw) ? maxLevelRaw : 7;
     
     if (isMaxSkillInvestment) {
       finalSkillLevel = maxLevel;
     } else {
       finalSkillLevel = Math.min(1 + evolutions + skillSeeds + skillLevelBonus, maxLevel);
     }
     
     skillData.components.forEach(component => {
       // Skip components that are pure conditional modifiers with no direct output value
       const cn = component.component_name;
       if (cn.includes("Species Count") || cn.includes("Recovery Weighting") || cn === "Target Weighting") return;
       // Skip Chance components that are clearly modifiers (not Tasty Chance which IS the output)
       if (cn.includes("Chance") && !cn.includes("Tasty") && !cn.includes("Candies")) return;
       // Skip conditional bonuses that require specific team composition
       if (cn.includes("Condition (") || cn.includes("By Pokémon")) return;
       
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
         
         if (levelData) {
            if (typeof levelData.value === 'object') {
              if (Array.isArray(levelData.value)) {
                compSkillValue = levelData.value[0].count || levelData.value[0].amount || levelData.value[0].value || 0;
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
            // Heal Pulse targets TWO random Pokémon.
            // This means the total team energy generated and the total team Extra Helps generated per trigger are doubled.
            compSkillValue *= 2;
          }
          
          let compDailyYield = compSkillValue * expectedSkills;
          let compFormatted = "";
          let pool = [];
          let B_avg = 0;
          let soloZoneBonusStr = 0;

          const isPotComp = cn.includes("Pot") || compSkillType === "pot_expansion" || cleanSkillName === "Cooking Power-Up S";
          const isTastyComp = cn.includes("Tasty") || cn.includes("Crit") || compSkillType === "tasty_chance" || cleanSkillName === "Tasty Chance S";

          if (isPotComp) {
            if (cleanSkillName.includes("Mystical Fire") || cleanSkillName.includes("Cooking Advance")) {
              compFormatted = `🍲 +${compDailyYield.toFixed(1)} Pot Size/day`;
            } else {
              compFormatted = `🍲 +${compDailyYield.toFixed(1)} Pot/day`;
            }
          } else if (isTastyComp) {
            if (cleanSkillName.includes("Mystical Fire") || cleanSkillName.includes("Cooking Advance")) {
              compFormatted = `✨ +${compDailyYield.toFixed(1)}% Tasty Chance/day`;
            } else {
              compFormatted = `✨ +${compDailyYield.toFixed(1)}% Crit Rate/day`;
            }
          } else if (cleanSkillName === "Ingredient Magnet S" || cleanSkillName.includes("Ingredient Draw") || compSkillType === "ingredients") {
           const avgIngStr = getAverageIngredientStrength(speciesName, activeMealIngredients);
           const rawStr = compDailyYield * avgIngStr * areaBonusMult;
           dailySkillStrength += rawStr;
           
           pool = Object.keys(INGREDIENT_BASE_STRENGTH);
           const sp = speciesName ? speciesName.toLowerCase() : '';
           if (sp === 'crustle') pool = ["Glossy Avocado", "Soft Potato", "Pure Oil"];
           else if (sp === 'ribombee') pool = ["Honey", "Greengrass Corn", "Pure Oil"];
           else if (sp === 'sandslash') pool = ["Plump Pumpkin", "Soft Potato", "Greengrass Corn"];
           else if (sp === 'hawlucha') pool = ["Fiery Herb", "Bean Sausage", "Warming Ginger"];
           else if (sp === 'cramorant') pool = ["Soft Potato", "Pure Oil", "Glossy Avocado"];
           
           if (cleanSkillName.includes("Ingredient Draw")) {
             const share = compDailyYield / pool.length;
             const ingIconsHtml = pool.map(name => {
               const slug = name.toLowerCase().replace(/\s+/g,'');
               const glow = activeMealIngredients[name] ? 'box-shadow: 0 0 6px 2px #fbbf24; border-radius: 50%;' : '';
               return `<div style="display:flex; align-items:center; gap:2px;"><img src="assets/ingredients/${slug}.png" style="width:26px;height:26px;vertical-align:middle;${glow}" onerror="this.style.display='none'" title="${name}"/> <span style="font-size:0.75rem; font-weight:bold; color:#64748b;">+${share.toFixed(1)}</span></div>`;
             }).join(' ');
             compFormatted = `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:2px;">${ingIconsHtml}</div><div style="font-size:0.75rem; font-weight:bold; color:#0ea5e9;">(+${Math.floor(rawStr).toLocaleString()} Str)</div>`;
           } else if (cleanSkillName === "Present" || cleanSkillName === "Ingredient Magnet S") {
             compFormatted = `<div style="display:flex; align-items:center;"><img src="assets/ingredients/fancyapple.png" style="width:26px;height:26px;vertical-align:middle;margin-right:4px;" onerror="this.style.display='none'"/>+${compDailyYield.toFixed(1)} Ing/day</div><div style="font-size:0.75rem; font-weight:bold; color:#0ea5e9;">(+${Math.floor(rawStr).toLocaleString()} Str)</div>`;
           } else {
             compFormatted = `+${compDailyYield.toFixed(1)} Ing/day (+${Math.floor(rawStr).toLocaleString()} Str)`;
           }
         } else if (compSkillType === "strength" || compSkillType === "strength_random") {
            if (cleanSkillName === "Dream Shard Magnet S") return;
            const rawStr = compDailyYield * areaBonusMult;
            dailySkillStrength += rawStr;
            if (cleanSkillName.includes("Psystrike")) {
              compFormatted = `✨ +${Math.round(rawStr).toLocaleString()} Str (Direct Damage)`;
            } else {
              compFormatted = `⚡️ +${Math.floor(rawStr).toLocaleString()} Str`;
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
           let bfsBerryBonus = 0;
           if (subskills.some(sk => sk.name === "Berry Finding S" && isSubskillUnlocked(sk, level))) bfsBerryBonus = 1;
           const totalBerryPerHelp = (stats.specialty === "Berries" ? 2 : 1) + bfsBerryBonus;
           const totalMagoBerries = helpsWithBerry * totalBerryPerHelp;
           const soloBerryStr = totalMagoBerries * berryStrength * areaBonusMult;
           soloZoneBonusStr = soloBerryStr * (B_avg / 100);

           dailySkillStrength += soloZoneBonusStr;
           compFormatted = `🔮 +${Math.round(soloZoneBonusStr).toLocaleString()} Str (Mago Zone: ~${B_avg.toFixed(1)}% Avg Boost)`;
         } else if (compSkillType === "energy") {
           if (cleanSkillName === "Lunar Blessing") {
             compFormatted = `⚡ +${compDailyYield.toFixed(1)} Energy/day (Team)`;
           } else if (cleanSkillName === "Energy for Everyone S") {
             const selfEnergy = `⚡ +${compDailyYield.toFixed(1)} Energy/day (Self)`;
             const teamEnergy = `⚡ +${(compDailyYield * 4).toFixed(1)} Energy/day (All 4 Teammates)`;
             compFormatted = `${selfEnergy}<br>${teamEnergy}`;
           } else if (cleanSkillName === "Heal Pulse" && !rawSkill.includes("Heal Pulse")) {
             compFormatted = `⚡ +${compDailyYield.toFixed(1)} Energy/day (1 random teammate)`;
           } else {
             compFormatted = `⚡ +${compDailyYield.toFixed(1)} Energy/day`;
           }
         } else if (compSkillType === "dream_shards") {
           compFormatted = `💠 +${Math.floor(compDailyYield).toLocaleString()} Shards/day`;
         } else if (compSkillType === "berries") {
           if (component.component_name.includes("Berry Burst") || cleanSkillName === "Draco Meteor" || cleanSkillName === "Lunar Blessing") {
              const rawStr = compDailyYield * berryStrength * areaBonusMult;
              dailySkillStrength += rawStr;
              const selfBerriesFormatted = `+${compDailyYield.toFixed(1)} <img src="assets/items/${berryName.toLowerCase()}berry.png" style="width:20px;height:20px;vertical-align:middle;" onerror="this.style.display='none'"/>/day (+${Math.floor(rawStr).toLocaleString()} Str)`;
              skillYields.push({ type: compSkillType + "_self", value: compSkillValue, dailyYield: compDailyYield, formatted: selfBerriesFormatted });
              
              if (compTeamBonus > 0) {
                const teamDailyYield = compTeamBonus * 4 * expectedSkills;
                const teamBerriesFormatted = `+${teamDailyYield.toFixed(1)} Team Berries/day (Strength varies)`;
                skillYields.push({ type: compSkillType + "_team", value: compTeamBonus * 4, dailyYield: teamDailyYield, formatted: teamBerriesFormatted });
              }
              return; // Skip normal berries block
           } else {
             const rawStr = compDailyYield * berryStrength * areaBonusMult;
             dailySkillStrength += rawStr;
             compFormatted = `<img src="assets/items/${berryName.toLowerCase()}berry.png" style="width:26px;height:26px;vertical-align:middle;margin-right:2px;" onerror="this.style.display='none'"/>+${compDailyYield.toFixed(1)} Berries/day (+${Math.floor(rawStr).toLocaleString()} Str)`;
           }
         } else if (compSkillType === "item_proc") {
              const cn = component.component_name;
              if (cleanSkillName.includes("Helpful") || cleanSkillName === "Helper Boost" || cn.includes("Extra Helps")) {
                const expectedHelps = cleanSkillName.includes("Helpful") ? compDailyYield * 0.20 : compDailyYield;
                
                let totalBerryPerHelp = 1;
                if (stats.specialty === "Berries") totalBerryPerHelp += 1;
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
                 const strLine = `+${Math.floor(rawStr).toLocaleString()} Str`;
                 skillYields.push({ type: compSkillType + "_items", value: compSkillValue, dailyYield: compDailyYield, formatted: helpsLine });
                 skillYields.push({ type: compSkillType + "_str", value: compSkillValue, dailyYield: compDailyYield, formatted: strLine });
                 return;
               } else {
                 compFormatted = `<div style="display:flex; align-items:center; flex-wrap:wrap; gap:4px;"><img src="assets/items/${berryName.toLowerCase()}berry.png" style="width:26px;height:26px;vertical-align:middle;margin-right:1px;" onerror="this.style.display='none'"/>+${extraBerries.toFixed(1)} ${ingIconsHtml}</div><div style="font-weight:bold; color:#0ea5e9;">+${Math.floor(rawStr).toLocaleString()} Str</div>`;
               }
             } else if (component.component_name.includes("Candies")) {
             const expectedCandies = compDailyYield * 0.20; // user requested 1/5 probability
             compFormatted = `<div style="display:flex; align-items:center;"><img src="assets/items/handy_candy_s.png" style="width:26px;height:26px;vertical-align:middle;margin-right:4px;" onerror="this.style.display='none'"/>+${expectedCandies.toFixed(2)} Candy/day</div>`;
           } else {
             const displayType = compSkillType.replace('_', ' ');
             compFormatted = `+${compDailyYield.toFixed(1)} ${displayType}`;
           }
         }

         // Skip zero-value components to avoid blank "0 berries" lines
         if (compSkillValue === 0 && compDailyYield === 0) return;

         skillYields.push({
           type: compSkillType,
           value: compSkillValue,
           dailyYield: compDailyYield,
           formatted: compFormatted,
           ...(compSkillType === 'zone_multiplier' ? {
             bAvg: B_avg,
             zoneBonusStr: soloZoneBonusStr
           } : {}),
           ...(cleanSkillName.includes("Ingredient Draw") && pool.length > 0 ? {
             pool,
             drawShare: compDailyYield / pool.length,
             drawPerProc: compSkillValue / pool.length
           } : {})
         });
       }
     });
  }

  const ingYields = {};
  const slotYields = [];
  let unlockedSlots = actualIngredients.length;
  let dailyIngredientStrength = 0;
  
  if (actualIngredients.length > 0) {
    const helpsWithIng = helpsPerDay * ingRate;
    const helpsPerSlot = helpsWithIng / unlockedSlots;
    
    // Expert Ingredient Bonus
    let expertIngBonus = 0;
    if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'ingredient') {
      expertIngBonus = stats.specialty === "Ingredients" ? 1.5 : 1.0;
    }
    
    actualIngredients.forEach(ing => {
      const effectiveCount = ing.count + expertIngBonus;
      const slotAmt = helpsPerSlot * effectiveCount;
      ingYields[ing.name] = (ingYields[ing.name] || 0) + slotAmt;
      slotYields.push({ name: ing.name, amount: slotAmt });
    });
    
    Object.entries(ingYields).forEach(([name, amt]) => {
      const mealData = activeMealIngredients[name];
      if (mealData) {
        const base = INGREDIENT_BASE_STRENGTH[name] ?? 90;
        const boostedQty = Math.min(amt, mealData.target);
        const excessQty = Math.max(0, amt - mealData.target);
        dailyIngredientStrength += ((boostedQty * base * mealData.multiplier) + (excessQty * base)) * areaBonusMult;
      } else {
        dailyIngredientStrength += amt * (INGREDIENT_BASE_STRENGTH[name] ?? 90) * areaBonusMult;
      }
    });
  }

  // Calculate Berry Math
  
  const helpsWithBerry = helpsPerDay * (1 - ingRate);
  const totalBerries = helpsWithBerry * totalBerryPerHelp;
  const dailyBerryStrength = totalBerries * berryStrength * areaBonusMult;

  let inventory = (stats.base_inventory || 15);
  if (subskills.some(sk => sk.name === "Inventory Up L" && isSubskillUnlocked(sk, level))) inventory += 18;
  if (subskills.some(sk => sk.name === "Inventory Up M" && isSubskillUnlocked(sk, level))) inventory += 12;
  if (subskills.some(sk => sk.name === "Inventory Up S" && isSubskillUnlocked(sk, level))) inventory += 6;

  // Final Safety Fallbacks
  if (isNaN(dailyBerryStrength) || !isFinite(dailyBerryStrength)) dailyBerryStrength = 0;
  if (isNaN(dailyIngredientStrength) || !isFinite(dailyIngredientStrength)) dailyIngredientStrength = 0;
  if (isNaN(dailySkillStrength) || !isFinite(dailySkillStrength)) dailySkillStrength = 0;

  return {
    specialty: stats.specialty,
    mainSkill: cleanSkillName,
    frequencyFormatted: formatTime(frequency),
    helpsPerDay: helpsPerDay.toFixed(2),
    ingRate: (ingRate * 100).toFixed(2),
    skillRate: actualSkillRate,
    expectedSkills: expectedSkills.toFixed(2),
    inventory: inventory,
    skillLevel: skillYields.length > 0 ? Math.max(finalSkillLevel, skillYields[0].value > 0 ? finalSkillLevel : 1) : finalSkillLevel,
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
    dailyBerryStrength: Math.floor(dailyBerryStrength),
    dailyIngredientStrength: Math.floor(dailyIngredientStrength),
    dailySkillStrength: Math.floor(dailySkillStrength),
    totalStrength: Math.floor(dailyBerryStrength + dailyIngredientStrength + dailySkillStrength)
  };
}
