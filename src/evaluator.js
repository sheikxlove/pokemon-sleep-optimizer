// ============================================================================
// src/evaluator.js
// Import Evaluator Logic: Theoretical Ceiling, Benchmarking, Verdict
// ============================================================================

import { globalData, getActiveFavoriteBerries, currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings, getHBMode } from './state.js?v=100';
import { calcProduction } from './calculator.js?v=100';
import { POKEMON_BASE_STATS, getPokemonStats } from './pokemonData.js?v=100';
import { slugify, getVal, getSpriteFromMonData } from './excelParser.js?v=100';
import { getEffectiveEventConfigForTab, resolveEffectiveBerriesAndExpert } from './eventPlanner.js?v=100';

export function calculateSpeciesCeiling(speciesData, benchmarkLevel, evolutions = 0, candidateArg1 = null, candidateArg2 = null, customEventCfg = undefined) {
  const eventCfg = customEventCfg !== undefined ? customEventCfg : getEffectiveEventConfigForTab('evaluator');
  const resolvedEnv = resolveEffectiveBerriesAndExpert(getActiveFavoriteBerries(), getExpertSettings(), eventCfg);
  const favBerries = resolvedEnv.favBerries;
  const expertSettings = resolvedEnv.expertSettings;
  const unlockedLevels = [10, 25, 50, 70, 80].filter(l => benchmarkLevel >= l);
  const defaultIngA = speciesData.ingredients?.lvl1?.[0]?.name;
  const defaultIngB = speciesData.ingredients?.lvl30?.[0]?.name;
  const defaultIngC = speciesData.ingredients?.lvl60?.[0]?.name;

  let ingA = defaultIngA;
  let ingB = defaultIngB;
  let ingC = defaultIngC;

  let customSkill = null;
  if (typeof candidateArg1 === 'string') {
    ingB = candidateArg1 || defaultIngB;
    ingC = candidateArg2 || defaultIngC;
  } else if (candidateArg1 && typeof candidateArg1 === 'object') {
    if (Array.isArray(candidateArg1)) {
      if (candidateArg1.length >= 1 && candidateArg1[0]) ingA = candidateArg1[0];
      if (candidateArg1.length >= 2 && candidateArg1[1]) ingB = candidateArg1[1];
      if (candidateArg1.length >= 3 && candidateArg1[2]) ingC = candidateArg1[2];
    } else {
      if (candidateArg1.ingA || candidateArg1[1]) ingA = candidateArg1.ingA || candidateArg1[1];
      if (candidateArg1.ingB || candidateArg1[30]) ingB = candidateArg1.ingB || candidateArg1[30];
      if (candidateArg1.ingC || candidateArg1[60]) ingC = candidateArg1.ingC || candidateArg1[60];
      if (candidateArg1.mainSkill || candidateArg1.customSkill) customSkill = candidateArg1.mainSkill || candidateArg1.customSkill;
    }
  }

  // 1. Max Berry Ceiling: Ideal speed nature (Adamant) + BFS + Helping Speed M + Helping Bonus + Helping Speed S
  const berryPriority = ["Berry Finding S", "Helping Speed M", "Helping Bonus", "Helping Speed S", "Inventory Up L"];
  const peakBerrySubs = unlockedLevels.map((lvl, idx) => ({ level: lvl, name: berryPriority[idx] }));
  const peakBerry = calcProduction(
    speciesData.name,
    benchmarkLevel,
    "Adamant",
    peakBerrySubs,
    ingB,
    ingC,
    evolutions,
    0,
    favBerries,
    currentAreaBonus,
    isMaxSkillInvestment,
    activeMealIngredients,
    expertSettings,
    eventCfg,
    customSkill,
    ingA
  );

  // 2. Spread-Constrained Ingredient Ceiling:
  // Fix candidate's exact chosen ingredient chain (Slot A, Slot B, Slot C)
  // Optimal Nature: Quiet (+Ing, -Exp)
  // Optimal Subskills: Ingredient Finder M + Ingredient Finder S + Helping Speed M + Helping Bonus (+ Helping Speed S)
  const ingPriority = ["Ingredient Finder M", "Ingredient Finder S", "Helping Speed M", "Helping Bonus", "Helping Speed S"];
  const peakIngSubs = unlockedLevels.map((lvl, idx) => ({ level: lvl, name: ingPriority[idx] }));

  const peakIng = calcProduction(
    speciesData.name,
    benchmarkLevel,
    "Quiet",
    peakIngSubs,
    ingB,
    ingC,
    evolutions,
    0,
    favBerries,
    currentAreaBonus,
    isMaxSkillInvestment,
    activeMealIngredients,
    expertSettings,
    eventCfg,
    customSkill,
    ingA
  );

  // 3. Max Skill Ceiling: Main Skill Chance Up nature (Sassy) + Skill Trigger M + Skill Trigger S + Helping Speed M + Helping Bonus + Helping Speed S
  const skillPriority = ["Skill Trigger M", "Skill Trigger S", "Helping Speed M", "Helping Bonus", "Helping Speed S"];
  const peakSkillSubs = unlockedLevels.map((lvl, idx) => ({ level: lvl, name: skillPriority[idx] }));
  const peakSkill = calcProduction(
    speciesData.name,
    benchmarkLevel,
    "Sassy",
    peakSkillSubs,
    ingB,
    ingC,
    evolutions,
    0,
    favBerries,
    currentAreaBonus,
    isMaxSkillInvestment,
    activeMealIngredients,
    expertSettings,
    eventCfg,
    customSkill,
    ingA
  );

  // 4. Per-Ingredient Theoretical Ceilings (Spread-Constrained)
  // Determine active ingredient slots up to benchmarkLevel
  const activeCandidateIngs = [];
  if (benchmarkLevel >= 1 && ingA) activeCandidateIngs.push(ingA);
  if (benchmarkLevel >= 30 && ingB) activeCandidateIngs.push(ingB);
  if (benchmarkLevel >= 60 && ingC) activeCandidateIngs.push(ingC);
  const distinctActiveIngs = Array.from(new Set(activeCandidateIngs.filter(Boolean)));
  if (distinctActiveIngs.length === 0 && ingA) distinctActiveIngs.push(ingA);

  const perIngredientCeilings = {};
  distinctActiveIngs.forEach(targetIng => {
    const targetMaxDaily = (peakIng.ingYields && peakIng.ingYields[targetIng]) || 0;
    perIngredientCeilings[targetIng] = {
      peakDaily: targetMaxDaily,
      ingA,
      ingB,
      ingC
    };
  });

  return { peakBerry, peakSkill, peakIng, perIngredientCeilings };
}

export function detectHybrids(nature, subskills, specialty) {
  const isBFS = subskills.includes("Berry Finding S");
  const hasSkillTriggers = subskills.includes("Skill Trigger M") || subskills.includes("Skill Trigger S") || ["Sassy", "Careful", "Gentle", "Calm"].includes(nature);
  const hasIngFinders = subskills.includes("Ingredient Finder M") || subskills.includes("Ingredient Finder S") || ["Quiet", "Mild", "Rash", "Modest"].includes(nature);
  
  let tags = [];
  
  if (specialty === "Berries") {
    if (hasSkillTriggers) tags.push({ label: "Hybrid (Berry / Skill)", type: "hybrid" });
    if (hasIngFinders) tags.push({ label: "Hybrid (Berry / Ingredient)", type: "hybrid" });
    if (tags.length === 0) tags.push({ label: "Pure Specialist", type: "specialist" });
  } else if (specialty === "Ingredients") {
    if (isBFS) tags.push({ label: "Hybrid (Ingredient / Berry)", type: "hybrid" });
    if (hasSkillTriggers) tags.push({ label: "Hybrid (Ingredient / Skill)", type: "hybrid" });
    if (tags.length === 0) tags.push({ label: "Pure Specialist", type: "specialist" });
  } else if (specialty === "Skills") {
    if (isBFS) tags.push({ label: "Hybrid (Skill / Berry)", type: "hybrid" });
    if (hasIngFinders) tags.push({ label: "Hybrid (Skill / Ingredient)", type: "hybrid" });
    if (tags.length === 0) tags.push({ label: "Pure Specialist", type: "specialist" });
  } else if (specialty === "All") {
    tags.push({ label: "Omni Specialist (All)", type: "specialist" });
    if (isBFS) tags.push({ label: "Berry Finding", type: "hybrid" });
    if (hasIngFinders) tags.push({ label: "Ingredient Finding", type: "hybrid" });
    if (hasSkillTriggers) tags.push({ label: "Skill Triggering", type: "hybrid" });
  }
  
  return tags;
}

export function determineVerdict(candidateOutput, ceiling, specialty) {
  let pct = 0;
  // If candidate has Helping Bonus and HB Mode is team, credit its true team-wide speed valuation (~25% speed value, +20% over solo)
  const isHBAura = candidateOutput.hasHB && (typeof getHBMode !== 'function' || getHBMode() === 'team');
  const hbTeamMult = isHBAura ? 1.20 : 1.0;

  if (specialty === "Berries") {
    const candBerry = (parseFloat(candidateOutput.totalBerries) || 0) * hbTeamMult;
    const peakBerry = parseFloat(ceiling.peakBerry?.totalBerries) || 1;
    pct = candBerry / peakBerry;
  } else if (specialty === "Ingredients") {
    // Check if per-ingredient ceilings exist
    const perIng = ceiling.perIngredientCeilings;
    const candIngMap = candidateOutput.ingYields || {};
    
    if (perIng && Object.keys(perIng).length > 0) {
      // Evaluate based on the highest-performing ingredient target (primary target)
      // or weighted average across unlocked target ingredients
      let bestItemPct = 0;
      let totalWeightedPct = 0;
      let totalYield = 0;

      Object.entries(perIng).forEach(([name, data]) => {
        const candYield = (candIngMap[name] || 0) * hbTeamMult;
        const peakYield = data.peakDaily || 1;
        const itemPct = Math.min(1, Math.max(0, candYield / peakYield));
        if (itemPct > bestItemPct) bestItemPct = itemPct;
        totalWeightedPct += itemPct * candYield;
        totalYield += candYield;
      });

      const avgWeightedPct = totalYield > 0 ? (totalWeightedPct / totalYield) : bestItemPct;
      // Blend 60% best ingredient target + 40% weighted average
      pct = (bestItemPct * 0.6) + (avgWeightedPct * 0.4);
    } else {
      const candIng = (Object.values(candIngMap).reduce((a, b) => a + b, 0)) * hbTeamMult;
      const peakIng = Object.values(ceiling.peakIng?.ingYields || {}).reduce((a, b) => a + b, 0) || 1;
      pct = candIng / peakIng;
    }
  } else if (specialty === "Skills") {
    const candSkill = (parseFloat(candidateOutput.expectedSkills) || 0) * hbTeamMult;
    const peakSkill = parseFloat(ceiling.peakSkill?.expectedSkills) || 1;
    pct = candSkill / peakSkill;
  } else if (specialty === "All") {
    const candTotalStr = parseFloat(candidateOutput.totalStrength || candidateOutput.totalDailyStrength) || 
      ((parseFloat(candidateOutput.dailyBerryStrength) || 0) + (parseFloat(candidateOutput.dailyIngredientStrength) || 0) + (parseFloat(candidateOutput.dailySkillStrength) || 0));
    const getCeilStr = (prod) => prod ? ((parseFloat(prod.dailyBerryStrength) || 0) + (parseFloat(prod.dailyIngredientStrength) || 0) + (parseFloat(prod.dailySkillStrength) || 0)) : 1;
    const peakStr = Math.max(getCeilStr(ceiling.peakBerry), getCeilStr(ceiling.peakIng), getCeilStr(ceiling.peakSkill), 1);
    pct = (candTotalStr * (isHBAura && !candidateOutput.hbTeamAuraStrength ? 1.20 : 1.0)) / peakStr;
  }

  const p = Math.min(100, Math.max(0, pct * 100));
  if (p >= 90) return { score: "God Roll (Stop Searching)", pct: p, cls: "verdict-god" };
  if (p >= 80) return { score: "High-Value Settle ", pct: p, cls: "verdict-settle" };
  if (p >= 70) return { score: "Decent Placeholder ", pct: p, cls: "verdict-placeholder" };
  return { score: "Keep Searching ", pct: p, cls: "verdict-search" };
}

export function generateBoxBenchmarks(candidateOutput, speciesData, benchmarkLevel, specialty = speciesData.specialty, customEventCfg = undefined) {
  let results = [];
  const roster = Array.isArray(globalData) ? globalData : (globalData.roster || []);
  
  if (roster.length === 0) return results;

  const eventCfg = customEventCfg !== undefined ? customEventCfg : getEffectiveEventConfigForTab('evaluator');
  const resolvedEnv = resolveEffectiveBerriesAndExpert(getActiveFavoriteBerries(), getExpertSettings(), eventCfg);
  const favBerries = resolvedEnv.favBerries;
  const expertSettings = resolvedEnv.expertSettings;

  // Helper to extract mon data cleanly
  const extractMonData = (m) => {
    const species = getVal(m, 'Pokemon') || m.species || '';
    const nickname = getVal(m, 'Nickname') || m.nickname || species;
    const level = parseInt(getVal(m, 'Level') || m.level) || 30;
    const nature = getVal(m, 'Nature') || m.nature || 'Hardy';
    let subskills = [];
    const rawSubs = getVal(m, 'Subskills') || m.subskills;
    if (Array.isArray(rawSubs)) {
      subskills = rawSubs;
    } else if (typeof rawSubs === 'string') {
      try { subskills = JSON.parse(rawSubs); } catch(e) {}
    }
    const ingA = getVal(m, 'Ingredient A') || (m.ingredients && m.ingredients[0]) || '';
    const ingB = getVal(m, 'Ingredient B') || m.ingredients?.ing30 || ingA;
    const ingC = getVal(m, 'Ingredient C') || m.ingredients?.ing60 || ingB;
    const evos = parseInt(getVal(m, 'Evolutions') || getVal(m, 'Prior Evolutions')) || 0;
    const seeds = parseInt(getVal(m, 'Skill Seeds')) || 0;
    const mainSkill = getVal(m, 'Main Skill') || m.mainSkill || m.customSkill || null;

    return { mon: m, species, nickname, level, nature, subskills, ingA, ingB, ingC, evos, seeds, mainSkill };
  };

  const calcMonProd = (info) => {
    return calcProduction(
      info.species,
      info.level,
      info.nature,
      info.subskills,
      info.ingB,
      info.ingC,
      info.evos,
      info.seeds,
      favBerries,
      currentAreaBonus,
      isMaxSkillInvestment,
      activeMealIngredients,
      expertSettings,
      eventCfg,
      info.mainSkill,
      info.ingA
    );
  };

  // 1. Berry Ranking (Favorite Berry or Same Berry Type)
  const isFav = (favBerries || []).includes(speciesData.berry);
  let sameBerry = roster.filter(m => {
    const spName = getVal(m, 'Pokemon') || m.species || '';
    const sd = getPokemonStats(spName);
    return sd && sd.berry === speciesData.berry;
  });

  if (sameBerry.length === 0 && isFav) {
    // If no one in box matches the exact berry, check other favorite berry producers in box
    sameBerry = roster.filter(m => {
      const spName = getVal(m, 'Pokemon') || m.species || '';
      const sd = getPokemonStats(spName);
      return sd && (getActiveFavoriteBerries() || []).includes(sd.berry);
    });
  }

  const candBerryVal = parseFloat(candidateOutput.totalBerries) || 0;
  const berryLabel = isFav ? `Favorite Berry (${speciesData.berry})` : `${speciesData.berry} Berry`;
  const berryIcon = `assets/items/${slugify(speciesData.berry)}berry.png`;

  if (sameBerry.length > 0) {
    let scores = sameBerry.map(m => {
      const info = extractMonData(m);
      const prod = calcMonProd(info);
      return {
        name: info.nickname,
        nickname: info.nickname,
        species: info.species,
        level: info.level,
        sprite: getSpriteFromMonData(m),
        val: parseFloat(prod.totalBerries) || 0
      };
    });

    scores.sort((a, b) => b.val - a.val);
    const leader = scores[0];
    const scoresWithCand = [...scores, { isCandidate: true, val: candBerryVal }].sort((a, b) => b.val - a.val);
    const rank = scoresWithCand.findIndex(s => s.isCandidate) + 1;
    const diff = candBerryVal - leader.val;
    const pctOfLeader = leader.val > 0 ? (candBerryVal / leader.val) * 100 : 100;

    results.push({
      label: `${berryLabel} Leader`,
      icon: berryIcon,
      unit: 'berries',
      rank,
      totalProducers: scoresWithCand.length,
      leader,
      candidateVal: candBerryVal,
      diff,
      pctOfLeader,
      text: `Rank #${rank} of ${scoresWithCand.length} producers`
    });
  } else {
    results.push({
      label: `${berryLabel} Leader`,
      icon: berryIcon,
      unit: 'berries',
      rank: 1,
      totalProducers: 1,
      leader: null,
      candidateVal: candBerryVal,
      diff: 0,
      pctOfLeader: 100,
      text: `Rank #1 of 1 (New Berry Producer in Box)`
    });
  }

  // 2. Main Skill Ranking
  let sameSkill = roster.filter(m => {
    const spName = getVal(m, 'Pokemon') || m.species || '';
    const sd = getPokemonStats(spName);
    return sd && sd.main_skill === speciesData.main_skill;
  });
  if (sameSkill.length === 0) {
    sameSkill = roster.filter(m => {
      const spName = getVal(m, 'Pokemon') || m.species || '';
      const sd = getPokemonStats(spName);
      return sd && sd.specialty === 'Skills';
    });
  }

  const candSkillVal = parseFloat(candidateOutput.expectedSkills) || 0;
  const skillIcon = 'assets/main_skill_seed.png';

  if (sameSkill.length > 0) {
    let scores = sameSkill.map(m => {
      const info = extractMonData(m);
      const prod = calcMonProd(info);
      return {
        name: info.nickname,
        nickname: info.nickname,
        species: info.species,
        level: info.level,
        sprite: getSpriteFromMonData(m),
        val: parseFloat(prod.expectedSkills) || 0
      };
    });

    scores.sort((a, b) => b.val - a.val);
    const leader = scores[0];
    const scoresWithCand = [...scores, { isCandidate: true, val: candSkillVal }].sort((a, b) => b.val - a.val);
    const rank = scoresWithCand.findIndex(s => s.isCandidate) + 1;
    const diff = candSkillVal - leader.val;
    const pctOfLeader = leader.val > 0 ? (candSkillVal / leader.val) * 100 : 100;

    results.push({
      label: `Main Skill Leader`,
      icon: skillIcon,
      unit: 'procs',
      rank,
      totalProducers: scoresWithCand.length,
      leader,
      candidateVal: candSkillVal,
      diff,
      pctOfLeader,
      text: `Rank #${rank} of ${scoresWithCand.length} producers`
    });
  } else {
    results.push({
      label: `Main Skill Leader`,
      icon: skillIcon,
      unit: 'procs',
      rank: 1,
      totalProducers: 1,
      leader: null,
      candidateVal: candSkillVal,
      diff: 0,
      pctOfLeader: 100,
      text: `Rank #1 of 1 (New Skill Producer in Box)`
    });
  }

  // 3. Ingredient Leaders (for each ingredient the candidate brings)
  const candIngMap = {};
  (candidateOutput.slotYields || []).forEach(sy => {
    if (sy && sy.name) {
      candIngMap[sy.name] = (candIngMap[sy.name] || 0) + sy.amount;
    }
  });
  if (Object.keys(candIngMap).length === 0 && candidateOutput.ingYields) {
    Object.assign(candIngMap, candidateOutput.ingYields);
  }

  Object.entries(candIngMap).forEach(([ingName, candVal]) => {
    if (candVal <= 0) return;
    const ingIcon = `assets/ingredients/${slugify(ingName)}.png`;

    // Filter box Pokémon who produce this ingredient
    const ingUsers = roster.filter(m => {
      const spName = getVal(m, 'Pokemon') || m.species || '';
      const sd = getPokemonStats(spName);
      if (!sd) return false;
      const info = extractMonData(m);
      return (sd.ingredients.lvl1 && sd.ingredients.lvl1[0]?.name === ingName) ||
             info.ingA === ingName || info.ingB === ingName || info.ingC === ingName;
    });

    let scores = [];
    ingUsers.forEach(m => {
      const info = extractMonData(m);
      const prod = calcMonProd(info);
      const ingAmt = (prod.ingYields && prod.ingYields[ingName]) || 0;
      if (ingAmt > 0) {
        scores.push({
          name: info.nickname,
          nickname: info.nickname,
          species: info.species,
          level: info.level,
          sprite: getSpriteFromMonData(m),
          val: ingAmt
        });
      }
    });

    if (scores.length > 0) {
      scores.sort((a, b) => b.val - a.val);
      const leader = scores[0];
      const scoresWithCand = [...scores, { isCandidate: true, val: candVal }].sort((a, b) => b.val - a.val);
      const rank = scoresWithCand.findIndex(s => s.isCandidate) + 1;
      const diff = candVal - leader.val;
      const pctOfLeader = leader.val > 0 ? (candVal / leader.val) * 100 : 100;

      results.push({
        label: `${ingName} Leader`,
        icon: ingIcon,
        unit: 'ings',
        rank,
        totalProducers: scoresWithCand.length,
        leader,
        candidateVal: candVal,
        diff,
        pctOfLeader,
        text: `Rank #${rank} of ${scoresWithCand.length} producers`
      });
    } else {
      results.push({
        label: `${ingName} Leader`,
        icon: ingIcon,
        unit: 'ings',
        rank: 1,
        totalProducers: 1,
        leader: null,
        candidateVal: candVal,
        diff: 0,
        pctOfLeader: 100,
        text: `Rank #1 of 1 (New Ingredient in Box)`
      });
    }
  });

  return results;
}

