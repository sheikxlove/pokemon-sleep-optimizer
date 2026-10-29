// ============================================================================
// src/teamAnalysis.js
// Dedicated Cross-Team Synergy & Simulation Engine
// ============================================================================

import { 
  calcFrequency, 
  calcIngRate, 
  formatTime, 
  calcProduction,
  INGREDIENT_BASE_STRENGTH, 
  BERRY_INFO,
  NATURE_SKILL_MULT,
  SUBSKILL_SKILL,
  SECONDS_IN_DAY
} from './calculator.js?v=6';
import { getBerryStrength } from './berryData.js?v=6';
import { POKEMON_BASE_STATS, getPokemonStats, MAIN_SKILLS_DB } from './pokemonData.js?v=6';
import { slugify, getVal } from './excelParser.js?v=6';

/**
 * Simulates a full 5-slot Pokémon team taking into account cross-team interactions:
 * - Helping Bonus (HB) subskill stacking across the entire team (capped at 25%)
 * - Team energy maintenance curve via E4E / Energizing Cheer / Heal Pulse
 * - Draco Meteor / Berry Burst secondary draws resolved against the exact 4 teammates
 * - Inventory limits & estimated sneaky snacking onset
 * - Daily vs. Weekly scaling
 */
export function simulateTeam(teamSlots, options = {}) {
  const {
    island = "Greengrass Isle",
    favoriteBerries = [],
    areaBonus = 0,
    isMaxSkillInvestment = false,
    activeMealIngredients = {},
    expertSettings = null,
    period = "daily", // 'daily' | 'weekly'
    benchmarkLevel = "Actual" // 'Actual', 30, 50, 60, 70, 80, 100
  } = options;

  const periodMultiplier = period === "weekly" ? 7 : 1;
  const areaBonusMult = 1 + ((areaBonus || 0) / 100);

  // 1. First Pass: Extract slot configurations and evaluate active Helping Bonuses
  let totalHelpingBonusCount = 0;
  const memberConfigs = teamSlots.map((slot, index) => {
    if (!slot || !slot.mon) return null;
    const mon = slot.mon;
    const species = getVal(mon, 'Pokemon') || mon.species || '';
    const stats = getPokemonStats(species);
    if (!stats) return null;

    const nickname = getVal(mon, 'Nickname') || mon.nickname || species;
    const actualLevel = parseInt(getVal(mon, 'Level') || mon.level) || 30;
    
    // Resolve effective level based on benchmark
    let effLevel = actualLevel;
    if (slot.overrideLevel) {
      effLevel = slot.overrideLevel === 'MAX' ? 100 : (parseInt(slot.overrideLevel) || actualLevel);
    } else if (benchmarkLevel !== "Actual") {
      effLevel = benchmarkLevel === 'MAX' ? 100 : (parseInt(benchmarkLevel) || actualLevel);
    }

    const nature = getVal(mon, 'Nature') || mon.nature || 'Hardy';
    
    // Extract subskills
    let rawSubs = getVal(mon, 'Subskills') || mon.subskills || [];
    if (typeof rawSubs === 'string') {
      try { rawSubs = JSON.parse(rawSubs); } catch(e) { rawSubs = []; }
    }
    const unlockedSubs = [];
    const allMilestoneSubs = [];
    const milestoneLevels = [10, 25, 50, 70, 80];
    milestoneLevels.forEach(lvl => {
      const found = rawSubs.find(s => parseInt(s.level) === lvl || (parseInt(s.level) === 75 && lvl === 70) || (parseInt(s.level) === 100 && lvl === 80));
      const subName = found && found.name ? found.name : null;
      const isUnlocked = effLevel >= lvl;
      allMilestoneSubs.push({ level: lvl, name: subName, unlocked: isUnlocked });
      if (isUnlocked && subName) {
        unlockedSubs.push({ level: lvl, name: subName });
        if (subName.toLowerCase().trim() === 'helping bonus') {
          totalHelpingBonusCount++;
        }
      }
    });

    const ingA = getVal(mon, 'Ingredient A') || mon.ingredients?.[0] || stats.ingredients.lvl1[0]?.name;
    const ingB = getVal(mon, 'Ingredient B') || mon.ingredients?.ing30 || (stats.ingredients.lvl30[0]?.name || ingA);
    const ingC = getVal(mon, 'Ingredient C') || mon.ingredients?.ing60 || (stats.ingredients.lvl60[0]?.name || ingB);
    const evos = parseInt(getVal(mon, 'Evolutions') || mon.evolutions) || 0;
    const seeds = parseInt(getVal(mon, 'Skill Seeds') || mon.skillSeeds) || 0;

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
      ingA,
      ingB,
      ingC,
      evos,
      seeds
    };
  });

  // Helping Bonus speed boost is 5% per active Helping Bonus across the team, capped at 25%
  const teamHBSpeedBoost = Math.min(0.25, totalHelpingBonusCount * 0.05);

  // Helper to dynamically inspect skill data from MAIN_SKILLS_DB
  function resolveSkillMetadata(mainSkillName, variant = null) {
    let raw = (mainSkillName || '').trim();
    let clean = raw;
    let v = variant;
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
      if (v) data = variants.find(s => s.skill_variant === v) || variants[0];
      else data = variants.find(s => s.skill_name === "Heal Pulse") || variants[0];
    }
    return { cleanName: clean, skillData: data };
  }

  // Helper to get component value at effective level
  function getComponentValue(component, level, sameTypeCount = 1) {
    if (!component || !component.levels || component.levels.length === 0) return 0;
    const avail = component.levels.map(l => l.level).sort((a,b) => a-b);
    const target = Math.min(level, avail[avail.length - 1]);
    const found = component.levels.find(l => l.level === target) || component.levels[0];
    if (!found) return 0;
    if (typeof found.value === 'object') {
      if (found.value.base !== undefined) return found.value.base;
      const typeKey = `same_type_x${Math.min(5, Math.max(1, sameTypeCount))}`;
      if (found.value[typeKey]) return found.value[typeKey].self || 0;
      if (found.value.same_type_x1) return found.value.same_type_x1.self || 0;
      if (found.value.species_1) return found.value.species_1.self || 0;
      if (found.value.min !== undefined && found.value.max !== undefined) return (found.value.min + found.value.max) / 2;
      return 0;
    }
    return Number(found.value) || 0;
  }

  function getComponentTeamBonus(component, level, sameTypeCount = 1) {
    if (!component || !component.levels || component.levels.length === 0) return 0;
    const avail = component.levels.map(l => l.level).sort((a,b) => a-b);
    const target = Math.min(level, avail[avail.length - 1]);
    const found = component.levels.find(l => l.level === target) || component.levels[0];
    if (!found || typeof found.value !== 'object') return 0;
    if (found.value.team_bonus !== undefined) return found.value.team_bonus;
    const typeKey = `same_type_x${Math.min(5, Math.max(1, sameTypeCount))}`;
    if (found.value[typeKey]) return found.value[typeKey].member || 0;
    if (found.value.same_type_x1) return found.value.same_type_x1.member || 0;
    if (found.value.species_1) return found.value.species_1.member || 0;
    return 0;
  }

  // 2. Second Pass: Dynamically detect energy recovery components and calculate team energy injection
  let totalTeamEnergyInjected = 0;
  memberConfigs.forEach(cfg => {
    if (!cfg) return;
    const { cleanName, skillData } = resolveSkillMetadata(cfg.stats.main_skill, cfg.stats.skill_variant);
    if (!skillData || !skillData.components) return;

    const energyComp = skillData.components.find(c => c.metric_type === 'energy' && !c.component_name.includes('Target Weighting') && !c.component_name.includes('Recovery Weighting'));
    if (!energyComp) return;

    // Estimate initial helps & skill rate for this mon
    const baseFreq = calcFrequency(cfg.stats.base_freq_s, cfg.level, cfg.nature, cfg.subskills);
    const effFreq = Math.floor(baseFreq * (1 - teamHBSpeedBoost));
    const initialHelps = (SECONDS_IN_DAY / Math.max(1, effFreq)) * 2.2222;

    const skillNatureMult = NATURE_SKILL_MULT[cfg.nature] ?? 1.0;
    let skillBonus = 0;
    let skillLevelBonus = 0;
    cfg.subskills.forEach(sk => {
      const lower = sk.name.toLowerCase().trim();
      skillBonus += SUBSKILL_SKILL[lower] ?? 0;
      if (lower === "skill level up m") skillLevelBonus += 2;
      if (lower === "skill level up s") skillLevelBonus += 1;
    });
    const skillRate = cfg.stats.base_skill_rate * skillNatureMult * (1 + skillBonus);
    const procs = initialHelps * skillRate;

    const maxLvl = Math.max(...skillData.components.map(c => c.levels?.length || 6), 6);
    const effSkillLvl = isMaxSkillInvestment ? maxLvl : Math.min(maxLvl, 1 + cfg.evos + cfg.seeds + skillLevelBonus);
    let energyVal = getComponentValue(energyComp, effSkillLvl);
    if (energyVal === 0) energyVal = 18; // fallback

    // Dynamic Distribution based on component target
    if (energyComp.target === 'team' || energyComp.target === 'all') {
      // E4E, Lunar Blessing, Berry Juice: flat injection across all 5 members
      totalTeamEnergyInjected += (procs * energyVal);
    } else if (energyComp.target === 'random_ally') {
      // Energizing Cheer S: 1 random ally (uniform 1/5 distribution across team)
      // Heal Pulse: targets 2 random allies
      const numTargets = cleanName === 'Heal Pulse' ? 2 : 1;
      totalTeamEnergyInjected += (procs * energyVal * numTargets) / 5;
    } else if (energyComp.target === 'self') {
      // Charge Energy S: Self only (1/5 of team contribution)
      totalTeamEnergyInjected += (procs * energyVal) / 5;
    }
  });

  // Calculate Team Energy Multiplier & Status Band
  let teamEnergyMultiplier = 1.55;
  let teamEnergyStatus = "Normal (<60% Decay)";
  if (totalTeamEnergyInjected >= 25) {
    teamEnergyMultiplier = 2.2222;
    teamEnergyStatus = "2.22x Speed / Sustains Peak Band >80%";
  } else if (totalTeamEnergyInjected >= 12) {
    teamEnergyMultiplier = 1.95;
    teamEnergyStatus = "1.95x Speed / Sustains 60–80% Band";
  } else if (totalTeamEnergyInjected > 0) {
    teamEnergyMultiplier = 1.75;
    teamEnergyStatus = "1.75x Speed / Partial Recovery";
  }

  // 3. Third Pass: Complete slot calculation with automatic dynamic skill effect resolution
  const membersResult = [];
  const teamIngredientBasket = {};

  // First collect base metrics for all active members (needed for cross-team extra helps & teammate berries)
  const activeMembersBase = memberConfigs.map((cfg, idx) => {
    if (!cfg) return null;
    const stats = cfg.stats;
    const berryName = stats.berry ?? "Grepa";
    const cleanBerryName = berryName.toLowerCase().replace(/\s*berry$/, '').trim();
    let baseBerryStr = getBerryStrength(cleanBerryName, cfg.level);
    if (!baseBerryStr || isNaN(baseBerryStr)) baseBerryStr = BERRY_INFO[berryName] ?? 25;
    const berryStrengthBase = Number(baseBerryStr) || 0;

    const isExpertMode = !!expertSettings;
    const isMainFav = isExpertMode && expertSettings.mainBerry === berryName;
    const isSubFav = isExpertMode && expertSettings.subBerries.includes(berryName);
    const isFavorite = favoriteBerries.includes(berryName);

    let berryStrengthMult = isFavorite ? 2.0 : 1.0;
    if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'berry') {
      berryStrengthMult = 2.4;
    }
    const finalBerryStrength = berryStrengthBase * berryStrengthMult;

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

    const baseFreq = calcFrequency(stats.base_freq_s, cfg.level, cfg.nature, cfg.subskills);
    const totalSpeedReduction = Math.min(0.35, expertSpeedBonus + teamHBSpeedBoost);
    const effectiveFrequency = Math.floor(baseFreq * (1 - totalSpeedReduction));
    const helpsPerDay = (SECONDS_IN_DAY / Math.max(1, effectiveFrequency)) * teamEnergyMultiplier;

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
    let actualSkillRate = stats.base_skill_rate * skillNatureMult * (1 + skillBonus);
    if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'skill') {
      actualSkillRate *= 1.25;
    }
    const expectedSkills = helpsPerDay * actualSkillRate;

    let bfsBonus = 0;
    if (cfg.subskills.some(sk => sk.name === "Berry Finding S")) bfsBonus = 1;
    const berryDropCount = stats.specialty === "Berries" ? 2 : 1;
    const totalBerryPerHelp = berryDropCount + bfsBonus;

    const helpsWithBerry = helpsPerDay * (1 - ingRate);
    const dailyBerries = helpsWithBerry * totalBerryPerHelp;
    const dailyBerryStrength = dailyBerries * finalBerryStrength * areaBonusMult;

    // Ingredients
    const ings = stats.ingredients;
    const actualIngredients = [];
    const lvl1Opt = Array.isArray(ings.lvl1) ? ings.lvl1[0] : ings.lvl1;
    actualIngredients.push({ lvl: 1, name: lvl1Opt.name, count: lvl1Opt.count });
    let chosen30 = (ings.lvl30 || []).find(i => i.name === cfg.ingB) || ings.lvl30?.[0];
    if (chosen30) actualIngredients.push({ lvl: 30, name: chosen30.name, count: chosen30.count });
    let chosen60 = (ings.lvl60 || []).find(i => i.name === cfg.ingC) || ings.lvl60?.[0];
    if (chosen60) actualIngredients.push({ lvl: 60, name: chosen60.name, count: chosen60.count });

    const unlockedIngredients = actualIngredients.filter(i => cfg.level >= i.lvl);
    const memberIngYields = {};
    let dailyIngredientStrength = 0;

    if (unlockedIngredients.length > 0) {
      const helpsWithIng = helpsPerDay * ingRate;
      const helpsPerSlot = helpsWithIng / unlockedIngredients.length;
      let expertIngBonus = 0;
      if (isExpertMode && isFavorite && expertSettings && expertSettings.bonus === 'ingredient') {
        expertIngBonus = stats.specialty === "Ingredients" ? 1.5 : 1.0;
      }
      unlockedIngredients.forEach(ing => {
        const effectiveCount = ing.count + expertIngBonus;
        const slotAmt = helpsPerSlot * effectiveCount;
        memberIngYields[ing.name] = (memberIngYields[ing.name] || 0) + slotAmt;
        teamIngredientBasket[ing.name] = (teamIngredientBasket[ing.name] || 0) + (slotAmt * periodMultiplier);
      });

      Object.entries(memberIngYields).forEach(([name, amt]) => {
        const base = INGREDIENT_BASE_STRENGTH[name] ?? 90;
        const mealData = activeMealIngredients[name];
        if (mealData) {
          const boostedQty = Math.min(amt, mealData.target);
          const excessQty = Math.max(0, amt - mealData.target);
          dailyIngredientStrength += ((boostedQty * base * mealData.multiplier) + (excessQty * base)) * areaBonusMult;
        } else {
          dailyIngredientStrength += amt * base * areaBonusMult;
        }
      });
    }

    let inventory = stats.base_inventory || 15;
    if (cfg.subskills.some(sk => sk.name === "Inventory Up L")) inventory += 18;
    if (cfg.subskills.some(sk => sk.name === "Inventory Up M")) inventory += 12;
    if (cfg.subskills.some(sk => sk.name === "Inventory Up S")) inventory += 6;

    const avgIngCount = unlockedIngredients.length > 0 
      ? unlockedIngredients.reduce((sum, i) => sum + i.count, 0) / unlockedIngredients.length 
      : 1;
    const avgItemsPerHelp = ((1 - ingRate) * totalBerryPerHelp) + (ingRate * avgIngCount);
    const helpsToFill = inventory / Math.max(0.1, avgItemsPerHelp);
    const secondsToFull = helpsToFill * (effectiveFrequency / teamEnergyMultiplier);
    const timeToFullPackFormatted = formatTime(Math.round(secondsToFull));

    // Skill Data & effective skill level
    const { cleanName, skillData } = resolveSkillMetadata(stats.main_skill, stats.skill_variant);
    let maxLvl = 6;
    if (skillData && skillData.components) {
      maxLvl = Math.max(...skillData.components.map(c => c.levels?.length || 6), 6);
    }
    const finalSkillLvl = isMaxSkillInvestment ? maxLvl : Math.min(maxLvl, 1 + cfg.evos + cfg.seeds + skillLevelBonus);

    return {
      cfg,
      idx,
      stats,
      cleanSkillName: cleanName,
      skillData,
      finalSkillLvl,
      berryName,
      finalBerryStrength,
      totalBerryPerHelp,
      bfsBonus,
      isFavorite,
      berryStrengthMult,
      effectiveFrequency,
      helpsPerDay,
      ingRate,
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

  // Second pass on members: Calculate skill effects with live teammate resolution
  activeMembersBase.forEach((baseMon, idx) => {
    if (!baseMon) {
      membersResult.push(null);
      return;
    }

    const {
      cfg,
      stats,
      cleanSkillName,
      skillData,
      finalSkillLvl,
      berryName,
      finalBerryStrength,
      totalBerryPerHelp,
      bfsBonus,
      isFavorite,
      berryStrengthMult,
      effectiveFrequency,
      helpsPerDay,
      ingRate,
      expectedSkills,
      dailyBerries,
      dailyBerryStrength,
      memberIngYields,
      dailyIngredientStrength,
      inventory,
      timeToFullPackFormatted
    } = baseMon;

    let dailySkillStrength = 0;
    let skillDescription = "";
    let skillBreakdown = [];

    // Dynamically inspect components from skillData
    const components = skillData?.components || [];
    const berryBurstComp = components.find(c => c.metric_type === 'berries' && (c.component_name.includes('Berry') || cleanSkillName === 'Draco Meteor' || cleanSkillName.includes('Lunar Blessing')));
    const extraHelpsComp = components.find(c => c.metric_type === 'item_proc' && (c.component_name.includes('Extra Helps') || cleanSkillName.includes('Helpful') || cleanSkillName === 'Helper Boost'));
    const energyComp = components.find(c => c.metric_type === 'energy' && !c.component_name.includes('Weighting'));

    if (berryBurstComp) {
      // Count matching berry types on the active team (for species/type scaling skills like Lunar Blessing)
      const sameBerryCount = activeMembersBase.filter(m => m && m.berryName === berryName).length;
      let selfDrop = getComponentValue(berryBurstComp, finalSkillLvl, sameBerryCount);
      let teamDrop = getComponentTeamBonus(berryBurstComp, finalSkillLvl, sameBerryCount);
      if (selfDrop === 0) {
        selfDrop = finalSkillLvl >= 6 ? 21 : (finalSkillLvl >= 4 ? 16 : 11);
        teamDrop = finalSkillLvl >= 6 ? 5 : (finalSkillLvl >= 4 ? 3 : 2);
      }

      const selfBerryDaily = expectedSkills * selfDrop;
      const selfBerryStr = selfBerryDaily * finalBerryStrength * areaBonusMult;
      dailySkillStrength += selfBerryStr;

      // Draw from exact active teammates
      let teamBerryStrTotal = 0;
      let otherTeammateDrops = 0;
      let otherCount = 0;
      activeMembersBase.forEach((other, oIdx) => {
        if (oIdx !== idx && other) {
          otherCount++;
          const otherBerryStr = other.finalBerryStrength * areaBonusMult;
          const otherDrawDaily = expectedSkills * teamDrop;
          teamBerryStrTotal += (otherDrawDaily * otherBerryStr);
          otherTeammateDrops += otherDrawDaily;
        }
      });

      // If less than 4 teammates, fill missing with baseline
      if (otherCount < 4) {
        const missingCount = 4 - otherCount;
        const fallbackDrawDaily = missingCount * expectedSkills * teamDrop;
        const fallbackStr = fallbackDrawDaily * finalBerryStrength * areaBonusMult;
        teamBerryStrTotal += fallbackStr;
        otherTeammateDrops += fallbackDrawDaily;
      }

      dailySkillStrength += teamBerryStrTotal;
      const bClean = berryName.toLowerCase().replace(/\s*berry$/, '').trim();
      skillDescription = `+${(selfBerryDaily * periodMultiplier).toFixed(1)} Berries/Self + exact team drops`;
      skillBreakdown = [
        {
          type: 'berry_self',
          formatted: `<span style="display:inline-flex; align-items:center; gap:3px;"><img src="assets/items/${bClean}berry.png" style="width:16px;height:16px;vertical-align:middle;object-fit:contain;" onerror="this.style.display='none'"/><span style="color:#16a34a; font-weight:800;">+${(selfBerryDaily * periodMultiplier).toFixed(1)} Berries/${periodMultiplier === 7 ? 'wk' : 'day'}</span></span> <span style="color:#0ea5e9; font-weight:700;">(Self: +${Math.round(selfBerryStr * periodMultiplier).toLocaleString()} Str)</span>`
        },
        {
          type: 'berry_team',
          formatted: `<span style="display:inline-flex; align-items:center; gap:3px;"><img src="assets/items/${bClean}berry.png" style="width:16px;height:16px;vertical-align:middle;object-fit:contain;" onerror="this.style.display='none'"/><span style="color:#16a34a; font-weight:800;">+${(otherTeammateDrops * periodMultiplier).toFixed(1)} Team Berries/${periodMultiplier === 7 ? 'wk' : 'day'}</span></span> <span style="color:#0ea5e9; font-weight:700;">(Team: +${Math.round(teamBerryStrTotal * periodMultiplier).toLocaleString()} Str)</span>`
        }
      ];

      // If skill also has energy (e.g. Lunar Blessing)
      if (energyComp) {
        const eVal = getComponentValue(energyComp, finalSkillLvl) || 5;
        const dailyEnergy = expectedSkills * eVal * periodMultiplier;
        skillBreakdown.push({
          type: 'energy',
          formatted: `<span style="color:#f59e0b; font-weight:800;">⚡ +${dailyEnergy.toFixed(1)} Energy/${periodMultiplier === 7 ? 'wk' : 'day'}</span> <span style="color:#64748b; font-weight:600;">(Team)</span>`
        });
      }
    } else if (extraHelpsComp) {
      // 2. DYNAMIC AUTOMATIC EXTRA HELP INJECTION:
      // When Extra Helpful triggers, 1 random teammate (uniform 1/5 distribution) gets extra helps!
      let helpsCount = getComponentValue(extraHelpsComp, finalSkillLvl);
      if (helpsCount === 0) helpsCount = 6 + (finalSkillLvl - 1);
      const totalHelpsGranted = expectedSkills * helpsCount;

      // Distribute uniformly across all 5 slots (each slot gets 1/5 of total helps)
      let totalExtraStr = 0;
      let totalExtraBerries = 0;
      const totalExtraIngs = {};

      activeMembersBase.forEach(targetMon => {
        const mon = targetMon || baseMon;
        const shareHelps = totalHelpsGranted / 5;
        const monBerryDrops = shareHelps * (1 - mon.ingRate) * mon.totalBerryPerHelp;
        const monBerryStr = monBerryDrops * mon.finalBerryStrength * areaBonusMult;
        totalExtraBerries += monBerryDrops;
        totalExtraStr += monBerryStr;

        const monIngHelps = shareHelps * mon.ingRate;
        if (mon.unlockedIngredients.length > 0) {
          const perSlot = monIngHelps / mon.unlockedIngredients.length;
          mon.unlockedIngredients.forEach(ing => {
            const count = perSlot * ing.count;
            totalExtraIngs[ing.name] = (totalExtraIngs[ing.name] || 0) + count;
            const baseStr = INGREDIENT_BASE_STRENGTH[ing.name] ?? 90;
            totalExtraStr += (count * baseStr * areaBonusMult);
          });
        }
      });

      dailySkillStrength += totalExtraStr;
      const bClean = berryName.toLowerCase().replace(/\s*berry$/, '').trim();

      // Format berry and ingredients snippet
      let ingIconsSnippet = Object.entries(totalExtraIngs).slice(0, 3).map(([iName, amt]) => {
        const slug = slugify(iName);
        return `<img src="assets/ingredients/${slug}.png" style="width:16px;height:16px;vertical-align:middle;" onerror="this.style.display='none'"/>+${(amt * periodMultiplier).toFixed(1)}`;
      }).join(' ');

      skillBreakdown = [
        {
          type: 'extra_helps',
          formatted: `<div style="display:flex; align-items:center; gap:3px; flex-wrap:wrap;"><img src="assets/items/${bClean}berry.png" style="width:16px;height:16px;vertical-align:middle;"/>+${(totalExtraBerries * periodMultiplier).toFixed(1)} ${ingIconsSnippet}</div>`
        },
        {
          type: 'strength',
          formatted: `+${Math.round(totalExtraStr * periodMultiplier).toLocaleString()} Str`
        }
      ];
      skillDescription = `+${Math.round(totalExtraStr * periodMultiplier).toLocaleString()} Str`;
    } else if (cleanSkillName.includes("Psystrike") || components.some(c => c.metric_type === 'zone_multiplier')) {
      const directComp = components.find(c => c.metric_type === 'strength');
      const zoneComp = components.find(c => c.metric_type === 'zone_multiplier');

      let directDamage = getComponentValue(directComp, finalSkillLvl);
      if (directDamage === 0) directDamage = 1408;
      const directDaily = expectedSkills * directDamage;
      const directStr = directDaily * areaBonusMult;

      let procBonusPercent = getComponentValue(zoneComp, finalSkillLvl);
      if (procBonusPercent === 0) procBonusPercent = 0.6;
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

      skillDescription = `+${Math.round((directStr + teamZoneBonusDailyStr) * periodMultiplier).toLocaleString()} Str`;
      skillBreakdown = [
        {
          type: 'strength',
          formatted: `✨ +${Math.round(directStr * periodMultiplier).toLocaleString()} Str (Direct Damage)`
        },
        {
          type: 'berry_zone',
          formatted: `🔮 +${Math.round(teamZoneBonusDailyStr * periodMultiplier).toLocaleString()} Str (Mago Zone: ~${B_avg.toFixed(1)}% Avg Boost across Team)`
        }
      ];
    } else {
      // Standard Solo/Shared Production Fallback for all other skills (Magnet, Charge Strength, Shards, Pot, etc.)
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
        expertSettings
      );

      const ratio = (sim && sim.expectedSkills > 0) ? (expectedSkills / sim.expectedSkills) : 1;
      dailySkillStrength = (sim.dailySkillStrength || 0) * ratio;

      if (sim.skillYields && sim.skillYields.length > 0) {
        skillBreakdown = sim.skillYields.map(sy => {
          let scaledFormatted = sy.formatted;
          if (periodMultiplier === 7) {
            scaledFormatted = scaledFormatted.replace(/\/day/g, '/wk');
          }
          return {
            type: sy.type,
            formatted: scaledFormatted
          };
        });
        skillDescription = sim.skillYields[0].formatted;
      } else {
        skillBreakdown = [{ formatted: "Varies" }];
        skillDescription = "Varies";
      }
    }

    const scaledBerryStrength = Math.floor(dailyBerryStrength * periodMultiplier);
    const scaledIngStrength = Math.floor(dailyIngredientStrength * periodMultiplier);
    const scaledSkillStrength = Math.floor(dailySkillStrength * periodMultiplier);
    const totalMemberStrength = scaledBerryStrength + scaledIngStrength + scaledSkillStrength;

    membersResult.push({
      slotIndex: idx,
      config: cfg,
      periodMultiplier,
      level: cfg.level,
      frequencyFormatted: formatTime(effectiveFrequency),
      helpsPerDay: (helpsPerDay * periodMultiplier).toFixed(1),
      energyMultiplier: teamEnergyMultiplier,
      inventory,
      timeToFullPackFormatted,
      dailyBerries: (dailyBerries * periodMultiplier).toFixed(1),
      berryName,
      berryPerHelp: totalBerryPerHelp,
      hasBFS: bfsBonus > 0,
      isFavorite,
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
      totalStrength: totalMemberStrength,
      teamEnergyStatus: teamEnergyStatus,
      energyBand: teamEnergyStatus,
      // Strength breakdown percentages
      berryPct: totalMemberStrength > 0 ? (scaledBerryStrength / totalMemberStrength) * 100 : 0,
      ingPct: totalMemberStrength > 0 ? (scaledIngStrength / totalMemberStrength) * 100 : 0,
      skillPct: totalMemberStrength > 0 ? (scaledSkillStrength / totalMemberStrength) * 100 : 0
    });
  });

  // 4. Team Aggregates
  const totalTeamStrength = membersResult.reduce((sum, m) => sum + (m ? m.totalStrength : 0), 0);
  const totalDailyBerries = membersResult.reduce((sum, m) => sum + (m ? parseFloat(m.dailyBerries) : 0), 0);
  const totalDailyIngs = Object.values(teamIngredientBasket).reduce((sum, qty) => sum + qty, 0);
  const totalDailySkills = membersResult.reduce((sum, m) => sum + (m ? parseFloat(m.expectedSkills) : 0), 0);

  // Compute team buff aggregates (Pot Expansion and Tasty Chance)
  let totalTeamPotExpansion = 0;
  let totalTeamTastyChance = 0;
  membersResult.forEach(m => {
    if (!m) return;
    if (m.skillBreakdown && m.skillBreakdown.length > 0) {
      m.skillBreakdown.forEach(sb => {
        const text = sb.formatted || '';
        if (text.includes('Pot Size') || text.includes('Pot/')) {
          const match = text.match(/\+([\d.]+)\s*Pot/i);
          if (match) {
            totalTeamPotExpansion += parseFloat(match[1]) || 0;
          }
        }
        if (text.includes('Tasty Chance') || text.includes('Crit Rate')) {
          const match = text.match(/\+([\d.]+)%\s*(Tasty|Crit)/i);
          if (match) {
            totalTeamTastyChance += parseFloat(match[1]) || 0;
          }
        }
      });
    }
  });

  // Compute contribution shares for each member
  membersResult.forEach(m => {
    if (m) {
      m.teamSharePct = totalTeamStrength > 0 ? (m.totalStrength / totalTeamStrength) * 100 : 0;
    }
  });

  return {
    period,
    periodMultiplier,
    totalHelpingBonusCount,
    teamHBSpeedBoost: (teamHBSpeedBoost * 100).toFixed(0),
    teamEnergyMultiplier: teamEnergyMultiplier.toFixed(2),
    totalTeamStrength,
    dailyEquivalentStrength: period === "weekly" ? Math.round(totalTeamStrength / 7) : totalTeamStrength,
    weeklyEquivalentStrength: period === "daily" ? totalTeamStrength * 7 : totalTeamStrength,
    totalDailyBerries: totalDailyBerries.toFixed(1),
    totalDailyIngs: totalDailyIngs.toFixed(1),
    totalDailySkills: totalDailySkills.toFixed(2),
    totalPotExpansion: totalTeamPotExpansion,
    totalTastyChance: totalTeamTastyChance,
    members: membersResult,
    ingredientBasket: Object.entries(teamIngredientBasket)
      .map(([name, qty]) => ({ name, qty }))
      .sort((a, b) => b.qty - a.qty)
  };
}
