// ============================================================================
// src/evaluator.js
// Import Evaluator Logic: Theoretical Ceiling, Benchmarking, Verdict
// ============================================================================

import { globalData, getActiveFavoriteBerries, currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings, getHBMode } from './state.js?v=262';
import { calcProduction, isMonMinted, resolveEffectiveNature } from './calculator.js?v=262';
import { POKEMON_BASE_STATS, getPokemonStats } from './pokemonData.js?v=262';
import { slugify, getVal, getSpriteFromMonData } from './excelParser.js?v=262';
import { getEffectiveEventConfigForTab, resolveEffectiveBerriesAndExpert } from './eventPlanner.js?v=262';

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

export function calculateSpeciesCeiling(speciesData, benchmarkLevel, evolutions = 0, candidateArg1 = null, candidateArg2 = null, customEventCfg = null) {
  // Pure Neutral Baseline inside Pokémon Evaluator (no Island/Expert/Area/Meal/Event rollover from other tabs)
  const eventCfg = null;
  const favBerries = [];
  const expertSettings = null;
  const unlockedLevels = [10, 25, 50, 70, 80].filter(l => benchmarkLevel >= l);
  const defaultIngA = speciesData.ingredients?.lvl1?.[0]?.name;
  const defaultIngB = speciesData.ingredients?.lvl30?.[0]?.name;
  const defaultIngC = speciesData.ingredients?.lvl60?.[0]?.name;

  let ingA = defaultIngA;
  let ingB = defaultIngB;
  let ingC = defaultIngC;

  let customSkill = null;
  let skillSeeds = 0;
  let sleepHours = 0;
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
      if (candidateArg1.skillSeeds != null) skillSeeds = Math.max(0, parseInt(candidateArg1.skillSeeds, 10) || 0);
      if (candidateArg1.sleepHours != null) sleepHours = Math.max(0, parseInt(candidateArg1.sleepHours, 10) || 0);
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
      skillSeeds,
      favBerries,
      0,
      isMaxSkillInvestment,
      {},
      expertSettings,
      eventCfg,
      customSkill,
      ingA,
      sleepHours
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

  // 5. Peak Total Daily Strength Ceiling (exact combinatorial sweep over top natures & production subskills)
  const topTotalNatures = ["Adamant", "Brave", "Sassy", "Careful", "Quiet", "Modest", "Naughty"];
  const topTotalSubs = [
    "Berry Finding S",
    "Skill Trigger M",
    "Skill Trigger S",
    "Helping Speed M",
    "Helping Bonus",
    "Helping Speed S",
    "Ingredient Finder M"
  ];
  const kSlots = unlockedLevels.length;
  const subCombos = [];
  const buildCombos = (startIdx, chosen) => {
    if (chosen.length === kSlots) {
      subCombos.push(chosen.slice());
      return;
    }
    for (let i = startIdx; i < topTotalSubs.length; i++) {
      chosen.push(topTotalSubs[i]);
      buildCombos(i + 1, chosen);
      chosen.pop();
    }
  };
  buildCombos(0, []);

  let peakTotalStr = Math.max(
    1,
    parseFloat(peakBerry?.totalStrength) || 0,
    parseFloat(peakSkill?.totalStrength) || 0,
    parseFloat(peakIng?.totalStrength) || 0
  );
  for (let nIdx = 0; nIdx < topTotalNatures.length; nIdx++) {
    const nat = topTotalNatures[nIdx];
    for (let cIdx = 0; cIdx < subCombos.length; cIdx++) {
      const p = runIdeal(nat, subCombos[cIdx]);
      const t = parseFloat(p?.totalStrength) || 0;
      if (t > peakTotalStr) peakTotalStr = t;
    }
  }

  return { peakBerry, peakSkill, peakIng, peakIngBuildDesc, perIngredientCeilings, peakTotalStr };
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

export function generateBoxBenchmarks(candidateOutput, speciesData, benchmarkLevel, specialty = speciesData.specialty, customEventCfg = null, excludeBoxId = null) {
  let results = [];
  const rawRoster = Array.isArray(globalData) ? globalData : (globalData.roster || []);
  const roster = excludeBoxId ? rawRoster.filter(m => m && m.id !== excludeBoxId) : rawRoster;
  
  if (roster.length === 0) return results;

  // Pure Neutral Baseline inside Pokémon Evaluator (no Island/Expert/Area/Meal/Event rollover from other tabs)
  const eventCfg = null;
  const favBerries = [];
  const expertSettings = null;

  // Helper to extract mon data cleanly
  const extractMonData = (m) => {
    const species = getVal(m, 'Pokemon') || m.species || '';
    const stats = getPokemonStats(species);
    const nickname = getVal(m, 'Nickname') || m.nickname || species;
    const level = parseInt(getVal(m, 'Level') || m.level) || 30;
    const nature = getVal(m, 'Nature') || m.nature || 'Hardy';
    const minted = isMonMinted(m);
    const effectiveNature = resolveEffectiveNature(nature, minted);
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

    return { mon: m, species, nickname, level, nature, minted, effectiveNature, subskills, ingA, ingB, ingC, evos, seeds, mainSkill };
  };

  // Apples-to-apples Box Benchmarking: simulate every roster Pokemon at the active benchmarkLevel
  const simLevel = Number.isFinite(Number(benchmarkLevel)) ? Number(benchmarkLevel) : 30;
  const calcMonProd = (info) => {
    return calcProduction(
      info.species,
      simLevel,
      info.effectiveNature,
      info.subskills,
      info.ingB,
      info.ingC,
      info.evos,
      info.seeds,
      favBerries,
      0,
      isMaxSkillInvestment,
      {},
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
        simLevel,
        nature: info.nature,
        minted: info.minted,
        sprite: getSpriteFromMonData(m),
        val: parseFloat(prod.totalBerries) || 0
      };
    });

    scores.sort((a, b) => b.val - a.val);
    const leader = scores[0];
    const scoresWithCand = [...scores, { isCandidate: true, val: candBerryVal }].sort((a, b) => (b.val - a.val) || ((b.isCandidate ? 1 : 0) - (a.isCandidate ? 1 : 0)));
    const rank = scoresWithCand.findIndex(s => s.isCandidate) + 1;
    const diff = candBerryVal - leader.val;
    const pctOfLeader = leader.val > 0 ? (candBerryVal / leader.val) * 100 : 100;

    results.push({
      label: `${berryLabel} Leader`,
      shortLabel: `${speciesData.berry} Berry`,
      simLevel,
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
        simLevel,
        nature: info.nature,
        minted: info.minted,
        sprite: getSpriteFromMonData(m),
        val: parseFloat(prod.expectedSkills) || 0
      };
    });

    scores.sort((a, b) => b.val - a.val);
    const leader = scores[0];
    const scoresWithCand = [...scores, { isCandidate: true, val: candSkillVal }].sort((a, b) => (b.val - a.val) || ((b.isCandidate ? 1 : 0) - (a.isCandidate ? 1 : 0)));
    const rank = scoresWithCand.findIndex(s => s.isCandidate) + 1;
    const diff = candSkillVal - leader.val;
    const pctOfLeader = leader.val > 0 ? (candSkillVal / leader.val) * 100 : 100;

    results.push({
      label: `Main Skill Leader`,
      shortLabel: candidateOutput.mainSkill || speciesData.main_skill || 'Main Skill',
      simLevel,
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
          simLevel,
          nature: info.nature,
          minted: info.minted,
          sprite: getSpriteFromMonData(m),
          val: ingAmt
        });
      }
    });

    if (scores.length > 0) {
      scores.sort((a, b) => b.val - a.val);
      const leader = scores[0];
      const scoresWithCand = [...scores, { isCandidate: true, val: candVal }].sort((a, b) => (b.val - a.val) || ((b.isCandidate ? 1 : 0) - (a.isCandidate ? 1 : 0)));
      const rank = scoresWithCand.findIndex(s => s.isCandidate) + 1;
      const diff = candVal - leader.val;
      const pctOfLeader = leader.val > 0 ? (candVal / leader.val) * 100 : 100;

      results.push({
        label: `${ingName} Leader`,
        shortLabel: ingName,
        simLevel,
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
        shortLabel: ingName,
        simLevel,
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

// ============================================================================
// "How Many More?" Species Catch Probability Engine (Canonical Pokemon Sleep)
// Computes catch odds simultaneously across Total Strength, Berry Output,
// Ingredient Count, and Skill Triggers using FL guaranteed gold subskills,
// canonical 25 natures, 17 unique subskills, and 1/3-2/3 ingredient spreads.
// ============================================================================
const HMM_NATURES = [
  'Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty',
  'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax',
  'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive',
  'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash',
  'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky'
];

const HMM_GOLD_SUBSKILLS = [
  'Berry Finding S', 'Helping Bonus', 'Skill Level Up M',
  'Sleep EXP Bonus', 'Research EXP Bonus', 'Dream Shard Bonus', 'Energy Recovery Bonus'
];

const HMM_NON_GOLD_SUBSKILLS = [
  'Helping Speed M', 'Ingredient Finder M', 'Skill Trigger M', 'Skill Level Up S', 'Inventory Up L',
  'Helping Speed S', 'Ingredient Finder S', 'Skill Trigger S', 'Inventory Up M', 'Inventory Up S'
];

const HMM_ALL_SUBSKILLS = [...HMM_GOLD_SUBSKILLS, ...HMM_NON_GOLD_SUBSKILLS];

const HMM_SEED_UPGRADES = {
  'Helping Speed S': 'Helping Speed M',
  'Ingredient Finder S': 'Ingredient Finder M',
  'Skill Trigger S': 'Skill Trigger M',
  'Skill Level Up S': 'Skill Level Up M',
  'Inventory Up S': 'Inventory Up M',
  'Inventory Up M': 'Inventory Up L'
};

function sampleWithoutReplacement(pool, count, rng) {
  const arr = pool.slice();
  const out = [];
  const n = Math.min(count, arr.length);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(rng() * (arr.length - i));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
    out.push(arr[i]);
  }
  return out;
}

function summarizeCatchOdds(betterCount, totalCount, spreadMult = 1.0) {
  const rawP = totalCount > 0 ? (betterCount / totalCount) : 0;
  const p = Math.max(0, Math.min(1, rawP * spreadMult));
  if (p <= 0) {
    return {
      beatProbabilityPct: 0,
      expectedCatches: Infinity,
      medianCatches50: Infinity,
      catches90: Infinity,
      betterCount,
      verdictLabel: 'Settle'
    };
  }
  if (p >= 0.9999) {
    return {
      beatProbabilityPct: 100,
      expectedCatches: 1,
      medianCatches50: 1,
      catches90: 1,
      betterCount,
      verdictLabel: 'Keep Searching'
    };
  }
  const expected = 1 / p;
  const med50 = Math.max(1, Math.ceil(Math.log(0.5) / Math.log(1 - p)));
  const c90 = Math.max(1, Math.ceil(Math.log(0.1) / Math.log(1 - p)));
  let verdictLabel = 'Keep Searching';
  if (med50 > 20) verdictLabel = 'Settle';
  else if (med50 >= 10) verdictLabel = 'Temp Invest';
  return {
    beatProbabilityPct: p * 100,
    expectedCatches: expected,
    medianCatches50: med50,
    catches90: c90,
    betterCount,
    verdictLabel
  };
}

/**
 * Catch-driven overall Verdict using How Many More? median (50%) catches on the active Focus track:
 *   > 20 catches  -> Settle (permanent investment)
 *   10-20 catches -> Temp Investment (solid bridge while hunting)
 *   < 10 catches  -> Keep Searching
 */
export function determineCatchVerdict(hmm, focusSpecialty = 'All') {
  if (!hmm) return { score: 'Keep Searching', cls: 'verdict-search', catches: 1 };
  const f = String(focusSpecialty || 'All');
  const track = f === 'Berries'
    ? hmm.berryOutput
    : (f === 'Ingredients'
        ? hmm.ingredientCount
        : (f === 'Skills' ? hmm.skillTriggers : hmm.totalStrength));
  const med = track ? track.medianCatches50 : 1;
  const catchesTxt = !Number.isFinite(med) || med > 999 ? '999+' : String(Math.round(med));
  if (med > 20) {
    return { score: `Settle (~${catchesTxt} catches to beat)`, cls: 'verdict-god', catches: med };
  }
  if (med >= 10) {
    return { score: `Temp Investment (~${catchesTxt} catches to beat)`, cls: 'verdict-solid', catches: med };
  }
  return { score: `Keep Searching (~${catchesTxt} catches to beat)`, cls: 'verdict-search', catches: med };
}

export function calculateHowManyMore(candidate, options = {}) {
  const stats = getPokemonStats(candidate?.species);
  if (!stats) return null;

  const evalLevel = Math.max(10, parseInt(options.evalLevel, 10) || 60);
  const friendshipLevel = parseInt(options.friendshipLevel, 10) || 1;
  const spreadConstraint = options.spreadConstraint || 'any'; // 'any' | 'exact' | 'mono_a'
  const subskillSeeds = Math.max(0, Math.min(2, parseInt(options.subskillSeeds, 10) || 0));
  const includeHBBonus = !!options.includeHBBonus;
  const sampleCount = Math.max(400, Math.min(3000, parseInt(options.sampleCount, 10) || 1500));

  const goldSlots = friendshipLevel >= 100 ? 3 : (friendshipLevel >= 40 ? 2 : (friendshipLevel >= 10 ? 1 : 0));
  // Pure Neutral Baseline inside Pokémon Evaluator (no Island/Expert/Area/Meal/Event rollover from other tabs)
  const eventCfg = null;
  const favBerries = [];
  const expertSettings = null;

  const ingA = candidate.ingredients?.[1] || stats.ingredients?.lvl1?.[0]?.name || '';
  const ingB = candidate.ingredients?.[30] || stats.ingredients?.lvl30?.[0]?.name || ingA;
  const ingC = candidate.ingredients?.[60] || stats.ingredients?.lvl60?.[0]?.name || ingB;
  const evos = parseInt(candidate.evolutions, 10) || 0;
  const customSkill = candidate.mainSkill || null;

  const unlockedSlots = [10, 25, 50, 70, 80].filter(l => evalLevel >= l);
  const candSubs = unlockedSlots
    .map(l => ({ level: l, name: candidate.subskills?.[l] || null }))
    .filter(s => s.name);

  // Evaluate intrinsic roll quality at Max Main Skill Level for both candidate & wild rolls
  // so How Many More? catch odds never shift when changing Main Skill Seeds / current skill level.
  const candProd = calcProduction(
    stats.name, evalLevel, candidate.effectiveNature || candidate.nature || 'Hardy', candSubs,
    ingB, ingC, evos, 0, favBerries, 0, true,
    {}, expertSettings, eventCfg, customSkill, ingA
  );

  const candHbMult = (includeHBBonus && candProd.hasHB) ? 1.20 : 1.0;
  const candTotal = (candProd.totalStrength || 0) * candHbMult;
  const candBerry = (candProd.dailyBerryStrength || 0) * candHbMult;
  const candIngMap = getCombinedIngMap(candProd);
  const candIngCount = ((spreadConstraint === 'mono_a')
    ? (candIngMap[ingA] || 0)
    : Object.values(candIngMap).reduce((s, v) => s + v, 0)) * candHbMult;
  const candSkills = Number(candProd.expectedSkills || 0) * candHbMult;

  // Canonical ingredient spread pools & probabilities
  const pool30 = Array.isArray(stats.ingredients?.lvl30) && stats.ingredients.lvl30.length > 0
    ? stats.ingredients.lvl30.map(x => x.name) : [ingA];
  const pool60 = Array.isArray(stats.ingredients?.lvl60) && stats.ingredients.lvl60.length > 0
    ? stats.ingredients.lvl60.map(x => x.name) : [ingA];

  // Exact spread probability for spreadConstraint
  let spreadOdds = 1.0;
  if (spreadConstraint === 'exact' || spreadConstraint === 'mono_a') {
    const targetB = spreadConstraint === 'mono_a' ? ingA : ingB;
    const targetC = spreadConstraint === 'mono_a' ? ingA : ingC;
    let p30 = 1.0;
    if (evalLevel >= 30 && pool30.length >= 2) {
      p30 = (targetB === pool30[0]) ? (1 / 3) : (2 / 3);
    }
    let p60 = 1.0;
    if (evalLevel >= 60 && pool60.length >= 3) {
      p60 = 1 / 3;
    } else if (evalLevel >= 60 && pool60.length === 2) {
      p60 = (targetC === pool60[0]) ? (1 / 3) : (2 / 3);
    }
    spreadOdds = p30 * p60;
  }

  // Deterministic PRNG (Mulberry32) so results don't jitter on every re-render
  let seed = 13374209 ^ (stats.dex || 1) ^ (evalLevel * 31) ^ (friendshipLevel * 97) ^ (subskillSeeds * 7);
  const rng = () => {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  let betterTotal = 0;
  let betterBerry = 0;
  let betterIng = 0;
  let betterSkill = 0;

  for (let i = 0; i < sampleCount; i++) {
    const nat = HMM_NATURES[Math.floor(rng() * HMM_NATURES.length)];

    // Draw 5 unique subskills respecting Friendship Level guaranteed Gold slots
    const drawnGold = goldSlots > 0 ? sampleWithoutReplacement(HMM_GOLD_SUBSKILLS, goldSlots, rng) : [];
    const remainingPool = HMM_ALL_SUBSKILLS.filter(s => !drawnGold.includes(s));
    const drawnRest = sampleWithoutReplacement(remainingPool, 5 - drawnGold.length, rng);
    const full5 = [...drawnGold, ...drawnRest];

    // Apply optional Subskill Seeds to unlocked slots (prioritize production S->M upgrades)
    if (subskillSeeds > 0) {
      let seedsLeft = subskillSeeds;
      const ownedSet = new Set(full5);
      for (let sIdx = 0; sIdx < unlockedSlots.length && seedsLeft > 0; sIdx++) {
        const upg = HMM_SEED_UPGRADES[full5[sIdx]];
        if (upg && !ownedSet.has(upg)) {
          ownedSet.delete(full5[sIdx]);
          full5[sIdx] = upg;
          ownedSet.add(upg);
          seedsLeft--;
        }
      }
    }

    const rollSubs = unlockedSlots.map((lvl, idx) => ({ level: lvl, name: full5[idx] }));

    // Ingredient spread for this roll
    let rollB = ingB;
    let rollC = ingC;
    if (spreadConstraint === 'mono_a') {
      rollB = ingA;
      rollC = ingA;
    } else if (spreadConstraint === 'any') {
      if (pool30.length >= 2) {
        rollB = rng() < (1 / 3) ? pool30[0] : pool30[1];
      } else {
        rollB = pool30[0] || ingA;
      }
      if (pool60.length >= 3) {
        const r60 = rng();
        rollC = r60 < (1 / 3) ? pool60[0] : (r60 < (2 / 3) ? pool60[1] : pool60[2]);
      } else if (pool60.length === 2) {
        rollC = rng() < (1 / 3) ? pool60[0] : pool60[1];
      } else {
        rollC = pool60[0] || rollB;
      }
    }

    const rollProd = calcProduction(
      stats.name, evalLevel, nat, rollSubs,
      rollB, rollC, evos, 0, favBerries, 0, true,
      {}, expertSettings, eventCfg, customSkill, ingA
    );

    const rollHbMult = (includeHBBonus && rollProd.hasHB) ? 1.20 : 1.0;
    if ((rollProd.totalStrength || 0) * rollHbMult > candTotal + 1e-3) betterTotal++;
    if ((rollProd.dailyBerryStrength || 0) * rollHbMult > candBerry + 1e-3) betterBerry++;
    const rIngMap = getCombinedIngMap(rollProd);
    const rIngCount = ((spreadConstraint === 'mono_a')
      ? (rIngMap[ingA] || 0)
      : Object.values(rIngMap).reduce((s, v) => s + v, 0)) * rollHbMult;
    if (rIngCount > candIngCount + 1e-3) betterIng++;
    if (Number(rollProd.expectedSkills || 0) * rollHbMult > candSkills + 1e-4) betterSkill++;
  }

  return {
    evalLevel,
    friendshipLevel,
    goldSlotsGuaranteed: goldSlots,
    spreadConstraint,
    spreadOddsPct: spreadOdds * 100,
    subskillSeeds,
    sampleCount,
    totalStrength: summarizeCatchOdds(betterTotal, sampleCount, spreadOdds),
    berryOutput: summarizeCatchOdds(betterBerry, sampleCount, spreadOdds),
    ingredientCount: summarizeCatchOdds(betterIng, sampleCount, spreadOdds),
    skillTriggers: summarizeCatchOdds(betterSkill, sampleCount, spreadOdds)
  };
}

