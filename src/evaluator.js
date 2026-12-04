// ============================================================================
// src/evaluator.js
// Import Evaluator Logic: Theoretical Ceiling, Benchmarking, Verdict
// ============================================================================

import { globalData, getActiveFavoriteBerries, currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings, getHBMode } from './state.js?v=118';
import { calcProduction } from './calculator.js?v=118';
import { POKEMON_BASE_STATS, getPokemonStats } from './pokemonData.js?v=118';
import { slugify, getVal, getSpriteFromMonData } from './excelParser.js?v=118';
import { getEffectiveEventConfigForTab, resolveEffectiveBerriesAndExpert } from './eventPlanner.js?v=118';

function getCombinedIngMap(prod) {
  const map = { ...(prod?.ingYields || {}) };
  if (Array.isArray(prod?.skillYields)) {
    prod.skillYields.forEach(sy => {
      if (sy && sy.isDrawSkill && Array.isArray(sy.drawPool) && Number.isFinite(sy.drawShare)) {
        sy.drawPool.forEach(ingName => {
          map[ingName] = (map[ingName] || 0) + sy.drawShare;
        });
      }
    });
  }
  return map;
}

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

  const runIdeal = (natureName, prioList) => {
    const subs = unlockedLevels.map((lvl, idx) => ({ level: lvl, name: prioList[idx] }));
    return calcProduction(
      speciesData.name,
      benchmarkLevel,
      natureName,
      subs,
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
  };

  // 1. Max Berry Ceiling: Ideal speed nature (Adamant) + BFS + Helping Speed M + Helping Bonus + Helping Speed S
  const peakBerry = runIdeal("Adamant", ["Berry Finding S", "Helping Speed M", "Helping Bonus", "Helping Speed S", "Inventory Up L"]);

  // 2. Max Skill Ceiling: Main Skill Chance Up nature (Sassy) + Skill Trigger M + Skill Trigger S + Helping Speed M + Helping Bonus + Helping Speed S
  const peakSkill = runIdeal("Sassy", ["Skill Trigger M", "Skill Trigger S", "Helping Speed M", "Helping Bonus", "Helping Speed S"]);

  // 3. Spread-Constrained Ingredient Ceiling:
  // Pure Ingredient build (Quiet + IFM/IFS/HSM/HB/HSS). For Ingredient Draw / Hyper Cutter / Super Luck / Plus
  // or Skill-based ingredient gatherers, also evaluate Skill-focused & Hybrid builds and take the true maximum!
  const pureIngProd = runIdeal("Quiet", ["Ingredient Finder M", "Ingredient Finder S", "Helping Speed M", "Helping Bonus", "Helping Speed S"]);
  const skillStr = (customSkill || speciesData.main_skill || '').toLowerCase();
  const isSkillIngHybridCandidate =
    skillStr.includes('ingredient draw') ||
    skillStr.includes('hyper cutter') ||
    skillStr.includes('super luck') ||
    skillStr.startsWith('plus') ||
    skillStr.includes('plus (') ||
    speciesData.specialty === 'Skills';

  const ingCandidates = [{ prod: pureIngProd, label: 'Pure Ingredient (Quiet + IFM/IFS/HSM/HB/HSS)' }];
  if (isSkillIngHybridCandidate) {
    ingCandidates.push(
      { prod: peakSkill, label: 'Skill-Focused (Sassy + STM/STS/HSM/HB/HSS)' },
      { prod: runIdeal("Quiet", ["Ingredient Finder M", "Skill Trigger M", "Helping Speed M", "Skill Trigger S", "Ingredient Finder S"]), label: 'Hybrid Ing/Skill (Quiet + IFM/STM/HSM/STS/IFS)' },
      { prod: runIdeal("Sassy", ["Skill Trigger M", "Ingredient Finder M", "Helping Speed M", "Ingredient Finder S", "Skill Trigger S"]), label: 'Hybrid Skill/Ing (Sassy + STM/IFM/HSM/IFS/STS)' }
    );
  }

  let peakIng = pureIngProd;
  let peakIngTotal = Object.values(getCombinedIngMap(pureIngProd)).reduce((a, b) => a + b, 0);
  let peakIngBuildDesc = ingCandidates[0].label;
  ingCandidates.forEach(cand => {
    const tot = Object.values(getCombinedIngMap(cand.prod)).reduce((a, b) => a + b, 0);
    if (tot > peakIngTotal) {
      peakIngTotal = tot;
      peakIng = cand.prod;
      peakIngBuildDesc = cand.label;
    }
  });

  // 4. Per-Ingredient Theoretical Ceilings (Spread-Constrained + Skill Draw Pool)
  const activeCandidateIngs = [];
  if (benchmarkLevel >= 1 && ingA) activeCandidateIngs.push(ingA);
  if (benchmarkLevel >= 30 && ingB) activeCandidateIngs.push(ingB);
  if (benchmarkLevel >= 60 && ingC) activeCandidateIngs.push(ingC);
  const peakCombinedMap = getCombinedIngMap(peakIng);
  Object.keys(peakCombinedMap).forEach(k => {
    if (peakCombinedMap[k] > 0) activeCandidateIngs.push(k);
  });
  const distinctActiveIngs = Array.from(new Set(activeCandidateIngs.filter(Boolean)));
  if (distinctActiveIngs.length === 0 && ingA) distinctActiveIngs.push(ingA);

  const perIngredientCeilings = {};
  distinctActiveIngs.forEach(targetIng => {
    let bestDaily = 0;
    ingCandidates.forEach(cand => {
      const m = getCombinedIngMap(cand.prod);
      const val = m[targetIng] || 0;
      if (val > bestDaily) bestDaily = val;
    });
    perIngredientCeilings[targetIng] = {
      peakDaily: bestDaily,
      ingA,
      ingB,
      ingC
    };
  });

  return { peakBerry, peakSkill, peakIng, peakIngBuildDesc, perIngredientCeilings };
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

export function determineVerdict(candidateOutput, ceiling, specialty, includeHBBonus = false) {
  let pct = 0;
  // Explicit user-controlled Helping Bonus credit toggle (default OFF — recommended so verdict matches Ceiling progress bars accurately)
  const isHBAura = !!includeHBBonus && !!candidateOutput.hasHB;
  const hbTeamMult = isHBAura ? 1.20 : 1.0;

  if (specialty === "Berries") {
    const candBerry = (parseFloat(candidateOutput.totalBerries) || 0) * hbTeamMult;
    const peakBerry = parseFloat(ceiling.peakBerry?.totalBerries) || 1;
    pct = candBerry / peakBerry;
  } else if (specialty === "Ingredients") {
    const perIng = ceiling.perIngredientCeilings;
    const candIngMap = getCombinedIngMap(candidateOutput);
    
    if (perIng && Object.keys(perIng).length > 0) {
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
      pct = (bestItemPct * 0.6) + (avgWeightedPct * 0.4);
    } else {
      const candIng = (Object.values(candIngMap).reduce((a, b) => a + b, 0)) * hbTeamMult;
      const peakIng = Object.values(getCombinedIngMap(ceiling.peakIng)).reduce((a, b) => a + b, 0) || 1;
      pct = candIng / peakIng;
    }
  } else if (specialty === "Skills") {
    const candSkill = (parseFloat(candidateOutput.expectedSkills) || 0) * hbTeamMult;
    const peakSkill = parseFloat(ceiling.peakSkill?.expectedSkills) || 1;
    pct = candSkill / peakSkill;
  } else if (specialty === "All") {
    const candBaseStr = parseFloat(candidateOutput.baseSelfStrength) ||
      ((parseFloat(candidateOutput.dailyBerryStrength) || 0) + (parseFloat(candidateOutput.dailyIngredientStrength) || 0) + (parseFloat(candidateOutput.dailySkillStrength) || 0));
    const getCeilStr = (prod) => prod ? ((parseFloat(prod.dailyBerryStrength) || 0) + (parseFloat(prod.dailyIngredientStrength) || 0) + (parseFloat(prod.dailySkillStrength) || 0)) : 1;
    const peakStr = Math.max(getCeilStr(ceiling.peakBerry), getCeilStr(ceiling.peakIng), getCeilStr(ceiling.peakSkill), 1);
    pct = (candBaseStr * hbTeamMult) / peakStr;
  }

  const p = Math.min(100, Math.max(0, pct * 100));
  if (p >= 90) return { score: "God Roll (Stop Searching)", pct: p, cls: "verdict-god" };
  if (p >= 80) return { score: "High-Value Settle", pct: p, cls: "verdict-settle" };
  if (p >= 70) return { score: "Decent Placeholder", pct: p, cls: "verdict-placeholder" };
  return { score: "Keep Searching", pct: p, cls: "verdict-search" };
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
    const stats = getPokemonStats(species);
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
    const ingA = getVal(m, 'Ingredient A') || (m.ingredients && m.ingredients[0]) || stats?.ingredients?.lvl1?.[0]?.name || '';
    const ingB = getVal(m, 'Ingredient B') || m.ingredients?.ing30 || ingA;
    const ingC = getVal(m, 'Ingredient C') || m.ingredients?.ing60 || ingB;
    let evos = parseInt(getVal(m, 'Evolutions'));
    if (isNaN(evos)) evos = parseInt(getVal(m, 'Prior Evolutions'));
    if (isNaN(evos)) evos = stats?.evolution_info?.default_prior_evolutions ?? 0;
    const seeds = parseInt(getVal(m, 'Skill Seeds')) || 0;
    const mainSkill = getVal(m, 'Main Skill') || m.mainSkill || m.customSkill || null;

    return { mon: m, species, nickname, level, nature, subskills, ingA, ingB, ingC, evos, seeds, mainSkill };
  };

  // Apples-to-apples Box Benchmarking: simulate every roster Pokemon at the active benchmarkLevel
  const simLevel = Number.isFinite(Number(benchmarkLevel)) ? Number(benchmarkLevel) : 30;
  const calcMonProd = (info) => {
    return calcProduction(
      info.species,
      simLevel,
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
      return sd && (favBerries || []).includes(sd.berry);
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

  // 2. Main Skill Ranking (respects custom Main Skill for Mew Versatile)
  const targetSkillName = (candidateOutput.mainSkill || speciesData.main_skill || '').toLowerCase();
  let sameSkill = roster.filter(m => {
    const spName = getVal(m, 'Pokemon') || m.species || '';
    const sd = getPokemonStats(spName);
    if (!sd) return false;
    const monSkill = (getVal(m, 'Main Skill') || m.mainSkill || m.customSkill || sd.main_skill || '').toLowerCase();
    return monSkill === targetSkillName || (targetSkillName && monSkill.includes(targetSkillName));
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

