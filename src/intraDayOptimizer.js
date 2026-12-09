// ============================================================================
// src/intraDayOptimizer.js
// Intra-Day Multi-Switch Optimizer (Meal-Aligned & Day/Night Rotations)
// 1:1 Engine Parity with src/teamAnalysis.js, src/teamOptimizer.js & src/weeklyOptimizer.js
// ============================================================================

import {
  buildCandidateMatrix,
  buildSparseRecipeTable,
  selectGuaranteedCandidatePool,
  isLegalSpecialTeam,
  buildRoleCapFlags,
  isRoleStackCapped,
  getSpecialFlag,
  runFullBoxDiscovery,
  FLOAT_STRIDE,
  INT_STRIDE,
  NUM_INGREDIENTS,
  CANONICAL_INGREDIENTS,
  INGREDIENT_INDEX_MAP,
  INGREDIENT_BASE_VALS,
  SORTED_ING_INDICES,
  RANDOM_FILLER_BASE_VAL,
  SKILL_CODE
} from './teamOptimizer.js?v=154';
import { getCategoryRecipesForWeekly, countSwapsBetweenDays } from './weeklyOptimizer.js?v=154';
import { computeCookingEventMetrics } from './eventPlanner.js?v=154';
import { getPokemonStats } from './pokemonData.js?v=154';
import { getBenchmarkLevel, isCurrentBenchmark } from './state.js?v=154';

const HELPER_BOOST_TBL = [
  null,
  [2, 2, 3, 4, 6],
  [3, 3, 4, 5, 7],
  [3, 3, 5, 6, 8],
  [4, 4, 6, 7, 9],
  [4, 5, 7, 8, 10],
  [5, 6, 8, 9, 11]
];

export const INTRADAY_PRESETS = {
  '1_switch': {
    id: '1_switch',
    label: '1 Switch (Day + Night)',
    switches: 1,
    blocks: [
      { id: 'day', label: 'Daytime (Wake -> Dinner)', hours: 16, steps: 96, isSleep: false, mealSteps: [8, 40, 72], mealLabels: ['Breakfast', 'Lunch', 'Dinner'] },
      { id: 'night', label: 'Overnight Sleep (8h)', hours: 8, steps: 48, isSleep: true, mealSteps: [], mealLabels: [] }
    ]
  },
  '2_switches': {
    id: '2_switches',
    label: '2 Switches (Morning / Afternoon / Night)',
    switches: 2,
    blocks: [
      { id: 'morning', label: 'Morning & Lunch (8h)', hours: 8, steps: 48, isSleep: false, mealSteps: [8, 40], mealLabels: ['Breakfast', 'Lunch'] },
      { id: 'afternoon', label: 'Afternoon & Dinner (8h)', hours: 8, steps: 48, isSleep: false, mealSteps: [24], mealLabels: ['Dinner'] },
      { id: 'night', label: 'Overnight Sleep (8h)', hours: 8, steps: 48, isSleep: true, mealSteps: [], mealLabels: [] }
    ]
  },
  '3_switches': {
    id: '3_switches',
    label: '3 Switches (Every Meal + Night)',
    switches: 3,
    blocks: [
      { id: 'breakfast', label: 'Morning -> Breakfast (4h)', hours: 4, steps: 24, isSleep: false, mealSteps: [8], mealLabels: ['Breakfast'] },
      { id: 'lunch', label: 'Midday -> Lunch (6h)', hours: 6, steps: 36, isSleep: false, mealSteps: [16], mealLabels: ['Lunch'] },
      { id: 'dinner', label: 'Afternoon -> Dinner (6h)', hours: 6, steps: 36, isSleep: false, mealSteps: [12], mealLabels: ['Dinner'] },
      { id: 'night', label: 'Overnight Sleep (8h)', hours: 8, steps: 48, isSleep: true, mealSteps: [], mealLabels: [] }
    ]
  }
};

let _intraDayCancelRequested = false;
let _intraDayRunning = false;

export function getIsIntraDayOptimizerRunning() {
  return _intraDayRunning;
}

export function stopIntraDayOptimizer() {
  _intraDayCancelRequested = true;
}

/**
 * Solves the single highest-value affordable recipe for one meal window,
 * strictly respecting potCap, consuming required ingredients + filler from `bag`,
 * and applying Extra Tasty crit multiplier.
 */
function solveSingleMeal(bag, recipeTable, potCap, randomFillerQty, sortedIngIndices, ingBase, dishBaseMult, critMult, targetRecipeIdx = -1) {
  const numRecipes = recipeTable.count;
  let bestIdx = -1;
  let bestScore = -1;
  let bestReqTotal = 0;

  for (let r = 0; r < numRecipes; r++) {
    const rPot = recipeTable.potSize[r];
    if (rPot > potCap) continue;
    const reqStart = recipeTable.reqOffsets[r];
    const reqLen = recipeTable.reqLengths[r];
    let canCook = true;
    for (let j = 0; j < reqLen; j++) {
      const ingIdx = recipeTable.reqIngIdx[reqStart + j];
      const need = recipeTable.reqIngQty[reqStart + j];
      if (bag[ingIdx] < need) {
        canCook = false;
        break;
      }
    }
    if (!canCook) continue;

    // Prioritize target recipe if requested, otherwise highest recipe strength
    let score = recipeTable.maxPower[r];
    if (targetRecipeIdx === r) score += 1e9;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = r;
      bestReqTotal = rPot;
    }
  }

  let recipeBasePower = 0;
  let remainingPot = potCap;
  if (bestIdx >= 0) {
    recipeBasePower = recipeTable.maxPower[bestIdx];
    const reqStart = recipeTable.reqOffsets[bestIdx];
    const reqLen = recipeTable.reqLengths[bestIdx];
    for (let j = 0; j < reqLen; j++) {
      const ingIdx = recipeTable.reqIngIdx[reqStart + j];
      const need = recipeTable.reqIngQty[reqStart + j];
      bag[ingIdx] = Math.max(0, bag[ingIdx] - need);
    }
    remainingPot = Math.max(0, potCap - bestReqTotal);
  }

  // Fill remaining pot slots with highest-value surplus ingredients in bag, then random Magnet filler
  let fillerPower = 0;
  let usedFiller = 0;
  for (let si = 0; si < NUM_INGREDIENTS && remainingPot > 0.01; si++) {
    const k = sortedIngIndices[si];
    const avail = bag[k];
    if (avail > 0.01) {
      const take = Math.min(avail, remainingPot);
      bag[k] -= take;
      remainingPot -= take;
      fillerPower += take * ingBase[k];
      usedFiller += take;
    }
  }
  let usedRandomFiller = 0;
  if (remainingPot > 0.01 && randomFillerQty > 0.01) {
    usedRandomFiller = Math.min(randomFillerQty, remainingPot);
    fillerPower += usedRandomFiller * RANDOM_FILLER_BASE_VAL;
    remainingPot -= usedRandomFiller;
  }

  const baseMealStr = (recipeBasePower + fillerPower) * dishBaseMult;
  const expectedMealStr = baseMealStr * critMult;

  return {
    recipeIdx: bestIdx,
    potCap,
    potUsed: Math.round(potCap - remainingPot),
    baseMealStr,
    expectedMealStr,
    usedRandomFiller
  };
}

/**
 * Simulates a multi-block Intra-Day Schedule with continuous per-Pokemon Energy,
 * exact step-by-step decay/healing/meal recovery, meal-by-meal cooking & pot expansion,
 * Markov Extra Tasty Crit carry-over, persistent Mewtwo Mago Zone, and sustainability check.
 */
export function simulateIntraDaySchedule(blockTeams, ctx, detailed = false) {
  const {
    fData, iData, candidateCount,
    blocks, recipeTable, recipeNames,
    baseMealPot, dishStrengthMult, areaBonusMult,
    sortedIngIndices, ingBase,
    dayMode = 'repeatable', // 'repeatable' | 'sunday_peak'
    bonusMealEnergy = false,
    forceMaxEnergy = false,
    morningTriggerBank = false,
    bagCapacity = 700,
    initialBag = null,
    objective = 'total',
    targetRecipeIdx = -1,
    eonHealPulseBaseTable, eonHealPulseBoostTable
  } = ctx;

  const numBlocks = blocks.length;
  const isSundayPeak = dayMode === 'sunday_peak';
  const baseCritChance = isSundayPeak ? 0.30 : 0.10;
  const critFactor = isSundayPeak ? 3.0 : 2.0;
  const maxCritChance = isSundayPeak ? 1.00 : 0.80;
  const dishBaseMult = dishStrengthMult * areaBonusMult;
  const bonusMealAdd = bonusMealEnergy ? 5 : 0;

  // Validate Special Pokemon legality per block
  for (let b = 0; b < numBlocks; b++) {
    const t = blockTeams[b];
    if (!isLegalSpecialTeam(
      iData[t[0] * INT_STRIDE],
      iData[t[1] * INT_STRIDE],
      iData[t[2] * INT_STRIDE],
      iData[t[3] * INT_STRIDE],
      iData[t[4] * INT_STRIDE]
    )) {
      return null;
    }
  }

  // Starting ingredient bag
  const bag = new Float64Array(NUM_INGREDIENTS);
  if (initialBag) {
    let sum = 0;
    for (let k = 0; k < NUM_INGREDIENTS; k++) {
      const v = Math.max(0, Number(initialBag[k]) || 0);
      bag[k] = v;
      sum += v;
    }
    if (sum > bagCapacity) {
      let over = sum - bagCapacity;
      for (let si = NUM_INGREDIENTS - 1; si >= 0 && over > 0; si--) {
        const k = sortedIngIndices[si];
        const cut = Math.min(bag[k], over);
        bag[k] -= cut;
        over -= cut;
      }
    }
  }

  // Starting per-Pokemon morning energy (sleep team from last night = final sleep block in repeatable mode)
  const monEnergy = new Float32Array(candidateCount);
  monEnergy.fill(100);
  const sleepTeam = blockTeams[numBlocks - 1];
  let sleepERB = 0;
  for (let s = 0; s < 5; s++) sleepERB += iData[sleepTeam[s] * INT_STRIDE + 2];
  for (let s = 0; s < 5; s++) {
    const mIdx = sleepTeam[s];
    const hasSelfERB = iData[mIdx * INT_STRIDE + 2] > 0;
    const nat = fData[mIdx * FLOAT_STRIDE + 64] || 1.0;
    monEnergy[mIdx] = hasSelfERB ? 105 : ((nat < 1.0 && sleepERB === 0) ? 88 : 100);
  }

  // Track which mons were active during daytime blocks vs overnight sleep block
  const seenDaytime = new Uint8Array(candidateCount);
  const inOvernight = new Uint8Array(candidateCount);
  for (let s = 0; s < 5; s++) inOvernight[sleepTeam[s]] = 1;

  // Persistent intra-day state across blocks
  let carriedTastyBonus = 0.0; // +0.00 .. +0.70
  let carriedPotBonus = 0.0;   // +0 .. +200
  let magoZonePct = 0.0;       // 0 .. 24.0%
  let randomFillerPool = 0.0;

  // Steady-state repeatable morning carryover: when no custom initialBag is supplied,
  // waking up from last night's sleep block (blockTeams[numBlocks - 1]) yields morning
  // ingredients + banked pot/tasty procs BEFORE Breakfast is cooked.
  const hasCustomInitialBag = initialBag && initialBag.length >= NUM_INGREDIENTS && Array.from(initialBag).some(v => v > 0);
  if (!hasCustomInitialBag && dayMode === 'repeatable') {
    const sleepBlk = blocks[numBlocks - 1];
    const sleepFrac = (sleepBlk?.hours || 8) / 24.0;
    const sleepHB = Math.min(5,
      iData[sleepTeam[0] * INT_STRIDE + 1] + iData[sleepTeam[1] * INT_STRIDE + 1] + iData[sleepTeam[2] * INT_STRIDE + 1] + iData[sleepTeam[3] * INT_STRIDE + 1] + iData[sleepTeam[4] * INT_STRIDE + 1]
    );
    let sleepPlusMinus = 0;
    for (let s = 0; s < 5; s++) {
      const sc = iData[sleepTeam[s] * INT_STRIDE + 4];
      if (sc === SKILL_CODE.PLUS || sc === SKILL_CODE.MINUS) sleepPlusMinus++;
    }
    const sleepHasPM = sleepPlusMinus >= 2;
    for (let s = 0; s < 5; s++) {
      const fOff = sleepTeam[s] * FLOAT_STRIDE;
      const iOff = sleepTeam[s] * INT_STRIDE;
      const helps = fData[fOff + sleepHB] * 1.9 * sleepFrac;
      for (let k = 0; k < NUM_INGREDIENTS; k++) {
        const drop = fData[fOff + 24 + k];
        if (drop > 0) bag[k] += helps * drop * 0.55;
      }
      const procs = Math.min(1.5, helps * fData[fOff + 8]);
      const sc = iData[iOff + 4];
      const drawCnt = iData[iOff + 13];
      for (let d = 0; d < drawCnt; d++) {
        const dIdx = iData[iOff + 14 + d];
        const dAmt = fData[fOff + 44 + d];
        if (dIdx >= 0 && dIdx < NUM_INGREDIENTS && dAmt > 0) bag[dIdx] += procs * dAmt;
      }
      if (sc === SKILL_CODE.PLUS && sleepHasPM) {
        const slotA = iData[iOff + 10];
        if (slotA >= 0 && slotA < NUM_INGREDIENTS) bag[slotA] += procs * fData[fOff + 77];
      }
      if (fData[fOff + 48] > 0) randomFillerPool += procs * fData[fOff + 48];
      if (fData[fOff + 11] > 0 && (sc !== SKILL_CODE.MINUS || sleepHasPM)) {
        carriedPotBonus = Math.min(200, carriedPotBonus + procs * fData[fOff + 11]);
      }
      if (fData[fOff + 12] > 0) {
        carriedTastyBonus = Math.min(0.70, carriedTastyBonus + procs * fData[fOff + 12]);
      }
    }
  }

  let totalBerryStr = 0;
  let totalMealStr = 0;
  let totalSkillStr = 0;
  let totalTastyCritBonusStr = 0;
  let totalDreamShards = 0;
  let totalSwitches = 0;
  let totalMonSwaps = 0;

  const blockDetails = detailed ? new Array(numBlocks) : null;
  const blockRolesUsed = {
    tastyChance: false,
    potExpansion: false,
    healerBench: false,
    overnightBerry: false,
    ingBurst: false,
    specialRotation: false,
    mewtwoZone: false
  };
  let seenSpecials = new Set();

  for (let b = 0; b < numBlocks; b++) {
    const blk = blocks[b];
    const team = blockTeams[b];
    const dayFrac = blk.hours / 24.0;
    const steps = blk.steps;
    const isSleep = !!blk.isSleep;

    if (b > 0) {
      const sw = countSwapsBetweenDays(blockTeams[b - 1], team);
      if (sw > 0) {
        totalSwitches++;
        totalMonSwaps += sw;
      }
    }

    const pSlots = [
      team[0] * INT_STRIDE, team[1] * INT_STRIDE, team[2] * INT_STRIDE,
      team[3] * INT_STRIDE, team[4] * INT_STRIDE
    ];
    const fSlots = [
      team[0] * FLOAT_STRIDE, team[1] * FLOAT_STRIDE, team[2] * FLOAT_STRIDE,
      team[3] * FLOAT_STRIDE, team[4] * FLOAT_STRIDE
    ];

    if (!isSleep) {
      for (let s = 0; s < 5; s++) seenDaytime[team[s]] = 1;
    }
    for (let s = 0; s < 5; s++) {
      const sf = iData[pSlots[s]];
      if (sf > 0) seenSpecials.add(team[s]);
    }

    const hbCount = Math.min(5,
      iData[pSlots[0] + 1] + iData[pSlots[1] + 1] + iData[pSlots[2] + 1] + iData[pSlots[3] + 1] + iData[pSlots[4] + 1]
    );

    // Synergy flags for this block
    let hasLatios = false, hasLatias = false;
    let plusMinusCount = 0;
    for (let s = 0; s < 5; s++) {
      const sf = iData[pSlots[s]];
      if (sf === 2) hasLatios = true;
      else if (sf === 3) hasLatias = true;
      const sc = iData[pSlots[s] + 4];
      if (sc === SKILL_CODE.PLUS || sc === SKILL_CODE.MINUS) plusMinusCount++;
    }
    const hasEonDuo = hasLatios && hasLatias;
    const hasPlusMinus = plusMinusCount >= 2;

    // Pass 1: Estimate team heal / drain inflow during this block
    let teamHealDay = 0;
    let darkraiDrainDay = 0;
    const selfHealDay = [0, 0, 0, 0, 0];
    let morningBankTotal = 0;
    const p1TeamE = [0, 0, 0, 0, 0];
    let hasCopyOrNuz = false;
    for (let s = 0; s < 5; s++) {
      const sc = iData[pSlots[s] + 4];
      const fOff = fSlots[s];
      const procsDay = fData[fOff + 69 + hbCount]; // already 2.0x-speed Pass 1 daily procs
      const ePerProc = fData[fOff + 10];
      if (sc === SKILL_CODE.SKILL_COPY || sc === SKILL_CODE.ENERGY_NUZZLE || sc === SKILL_CODE.SKILLFUL_HELP) hasCopyOrNuz = true;
      if (b === 0 && morningTriggerBank) {
        morningBankTotal += fData[fOff + 75];
      }
      if (sc === SKILL_CODE.ENERGY_TEAM && ePerProc > 0) {
        teamHealDay += procsDay * ePerProc;
        p1TeamE[s] = ePerProc;
      } else if (sc === SKILL_CODE.ENERGY_HEAL_PULSE) {
        teamHealDay += procsDay * ePerProc * 0.4;
        p1TeamE[s] = ePerProc * 0.4;
      } else if (sc === SKILL_CODE.ENERGY_CHEER || sc === SKILL_CODE.ENERGY_NUZZLE || (sc === SKILL_CODE.MINUS && hasPlusMinus)) {
        teamHealDay += procsDay * ePerProc * 0.2;
        p1TeamE[s] = ePerProc * 0.2;
      } else if (sc === SKILL_CODE.ENERGY_SELF) {
        selfHealDay[s] += procsDay * ePerProc;
        if (fData[fOff + 79] > 0) { teamHealDay += procsDay * fData[fOff + 79]; p1TeamE[s] = fData[fOff + 79]; }
      } else if (ePerProc < 0) {
        darkraiDrainDay += procsDay * (-ePerProc);
      }
    }
    if (hasCopyOrNuz) {
      for (let s = 0; s < 5; s++) {
        const sc = iData[pSlots[s] + 4];
        if (sc !== SKILL_CODE.SKILL_COPY && sc !== SKILL_CODE.ENERGY_NUZZLE && sc !== SKILL_CODE.SKILLFUL_HELP) continue;
        const procsDay = fData[fSlots[s] + 69 + hbCount];
        const cLvl = Math.min((sc === SKILL_CODE.SKILL_COPY || sc === SKILL_CODE.SKILLFUL_HELP) ? 7 : 6, Math.max(1, iData[pSlots[s] + 5] || 6));
        const shRolls = sc === SKILL_CODE.SKILLFUL_HELP ? ([0, 1, 2, 2, 3, 4, 5, 6][cLvl] || 6) : cLvl;
        for (let t = 0; t < 5; t++) {
          if (t === s || p1TeamE[t] <= 0) continue;
          if (sc === SKILL_CODE.SKILL_COPY) {
            const tLvl = Math.max(1, iData[pSlots[t] + 5] || 6);
            teamHealDay += (procsDay * 0.25) * (Math.min(6, cLvl) / tLvl) * p1TeamE[t];
          } else {
            const pT = Math.min(0.99, fData[fSlots[t] + 8] || 0.04);
            teamHealDay += (procsDay * 0.25) * (1 - Math.pow(1 - pT, shRolls)) * p1TeamE[t];
          }
        }
      }
    }

    // Simulate step-by-step energy across this block for each of the 5 active members
    const blockStartE = [0, 0, 0, 0, 0];
    const blockEndE = [0, 0, 0, 0, 0];
    const avgSpdMult = [1, 1, 1, 1, 1];
    const mealStepSet = blk.mealSteps || [];

    for (let s = 0; s < 5; s++) {
      const mIdx = team[s];
      const fOff = fSlots[s];
      const natMult = fData[fOff + 64] || 1.0;
      const isDark = iData[pSlots[s] + 8] > 0;
      let e = monEnergy[mIdx];
      if (b === 0 && morningBankTotal > 0) {
        e = Math.min(150, e + morningBankTotal * natMult);
      }
      blockStartE[s] = e;

      if (forceMaxEnergy) {
        avgSpdMult[s] = 2.2222;
        blockEndE[s] = 150;
        monEnergy[mIdx] = 150;
        continue;
      }

      const netInflowBlock = ((teamHealDay + selfHealDay[s]) * natMult - (isDark ? 0 : darkraiDrainDay)) * dayFrac;
      const stepInflow = isSleep ? 0 : (netInflowBlock / Math.max(1, steps));
      let spdSum = 0;

      for (let st = 0; st < steps; st++) {
        if (!isSleep && mealStepSet.length > 0) {
          for (let mi = 0; mi < mealStepSet.length; mi++) {
            if (st === mealStepSet[mi]) {
              const mealGain = (e >= 81 ? 1 : (e >= 61 ? 2 : (e >= 41 ? 3 : (e >= 21 ? 4 : 5)))) + bonusMealAdd;
              e = Math.min(150, e + mealGain);
            }
          }
        }
        let spd = 1.0;
        if (e >= 80) spd = 2.2222;
        else if (e >= 60) spd = 1.92;
        else if (e >= 40) spd = 1.72;
        spdSum += spd;
        e = Math.min(150, Math.max(0, e + stepInflow - 1.0));
      }
      avgSpdMult[s] = spdSum / Math.max(1, steps);
      blockEndE[s] = e;
      monEnergy[mIdx] = e;
    }

    // Compute helps, berries, ingredients, and skill procs for this block
    const blockHelps = [0, 0, 0, 0, 0];
    const blockProcs = [0, 0, 0, 0, 0];
    let blockBerryStr = 0;
    let blockSkillStr = 0;
    let blockPotProcsVal = 0;
    let blockTastyProcsVal = 0;
    let blockMagoGain = 0;
    let blockDreamShards = 0;

    // Count unique species per type for Helper Boost / Draco Meteor / Lunar Blessing
    const uniqueTypeCounts = new Int8Array(18);
    for (let s = 0; s < 5; s++) {
      const tId = iData[pSlots[s] + 3];
      const spHash = iData[pSlots[s] + 7];
      let dup = false;
      for (let prev = 0; prev < s; prev++) {
        if (iData[pSlots[prev] + 7] === spHash) { dup = true; break; }
      }
      if (!dup && tId >= 0 && tId < 18) uniqueTypeCounts[tId]++;
    }

    // First pass: direct helps, berries, ingredients, direct skills, pot, tasty
    let teamSingleHelpAvg = 0;
    let maxSlotBerryStr = 0;
    for (let s = 0; s < 5; s++) {
      const fOff = fSlots[s];
      const iOff = pSlots[s];
      const baseH = fData[fOff + hbCount];
      const helps = baseH * avgSpdMult[s] * dayFrac;
      blockHelps[s] = helps;

      // In sleep block, sneaky snacking converts full helps to berries after inventory fills (~65% berry-focused overnight)
      const bStrPerHelp = fData[fOff + 6];
      const finalBerryArea = fData[fOff + 7];
      const isMago = iData[iOff + 6] > 0;
      const magoMult = isMago ? (1 + magoZonePct / 100) : 1.0;

      const monBerryStr = helps * bStrPerHelp * magoMult;
      blockBerryStr += monBerryStr;
      if (finalBerryArea > maxSlotBerryStr) maxSlotBerryStr = finalBerryArea;
      teamSingleHelpAvg += fData[fOff + 13] * 0.2;

      // Ingredients (reduced during overnight sleep due to inventory cap, ~55% collected in morning)
      const ingScale = isSleep ? 0.55 : 1.0;
      for (let k = 0; k < NUM_INGREDIENTS; k++) {
        const drop = fData[fOff + 24 + k];
        if (drop > 0) {
          bag[k] += helps * drop * ingScale;
        }
      }

      // Skill procs (overnight capped at ~1.5 max banked triggers per mon)
      const rawProcs = helps * fData[fOff + 8];
      const procs = isSleep ? Math.min(1.5, rawProcs) : rawProcs;
      blockProcs[s] = procs;

      const sc = iData[iOff + 4];
      const sLvl = Math.min(7, Math.max(1, iData[iOff + 5]));

      // Direct skill value
      blockSkillStr += procs * fData[fOff + 9];

      // Deterministic Draw skills & paired Plus Slot A -> feed directly into live bag
      const drawCount = iData[iOff + 13];
      if (drawCount > 0) {
        for (let d = 0; d < drawCount; d++) {
          const dIdx = iData[iOff + 14 + d];
          const dAmt = fData[fOff + 44 + d];
          if (dIdx >= 0 && dIdx < NUM_INGREDIENTS && dAmt > 0) {
            bag[dIdx] += procs * dAmt;
          }
        }
      }
      if (sc === SKILL_CODE.PLUS && hasPlusMinus) {
        const slotA = iData[iOff + 10];
        const plusQty = fData[fOff + 77];
        if (slotA >= 0 && slotA < NUM_INGREDIENTS && plusQty > 0) {
          bag[slotA] += procs * plusQty;
        }
      }

      // Random Magnet filler (pot filler only, never unlocks recipes)
      if (fData[fOff + 48] > 0) {
        randomFillerPool += procs * fData[fOff + 48];
      }

      // Dream Shards
      if (fData[fOff + 49] > 0) {
        blockDreamShards += procs * fData[fOff + 49];
      }

      // Pot Expansion (Cooking Power-Up S, paired Minus)
      if (fData[fOff + 11] > 0 && (sc !== SKILL_CODE.MINUS || hasPlusMinus)) {
        blockPotProcsVal += procs * fData[fOff + 11];
        if (!isSleep) blockRolesUsed.potExpansion = true;
      }

      // Tasty Chance S / Bulk Up / Mystical Fire
      if (fData[fOff + 12] > 0) {
        blockTastyProcsVal += procs * fData[fOff + 12];
        if (!isSleep) blockRolesUsed.tastyChance = true;
      }

      // Psystrike (Mewtwo): Direct Strength + Persistent Mago Zone
      if (sc === SKILL_CODE.PSYSTRIKE) {
        blockSkillStr += procs * fData[fOff + 62];
        blockMagoGain += procs * fData[fOff + 63];
        blockRolesUsed.mewtwoZone = true;
      }
    }

    // Second pass: cross-team skills (Berry Burst, Draco Meteor, Lunar Blessing, Helper Boost, Extra Helpful, Heal Pulse, Skill Copy)
    for (let s = 0; s < 5; s++) {
      const fOff = fSlots[s];
      const iOff = pSlots[s];
      const procs = blockProcs[s];
      if (procs <= 0) continue;
      const sc = iData[iOff + 4];
      const sLvl = Math.min(6, Math.max(1, iData[iOff + 5]));

      if (sc === SKILL_CODE.HELPER_BOOST_ELECTRIC || sc === SKILL_CODE.HELPER_BOOST_FIRE || sc === SKILL_CODE.HELPER_BOOST_WATER) {
        const tId = iData[iOff + 3];
        const matchCnt = Math.min(5, Math.max(1, uniqueTypeCounts[tId] || 1));
        const hPerMem = (HELPER_BOOST_TBL[sLvl]?.[matchCnt - 1] || 3) * (fData[fOff + 66] || 1.0);
        for (let m = 0; m < 5; m++) {
          blockSkillStr += procs * hPerMem * fData[fSlots[m] + 13];
        }
      } else if (sc === SKILL_CODE.BERRY_BURST_LATIOS || sc === SKILL_CODE.BERRY_BURST_GENERIC || (sc === SKILL_CODE.ENERGY_TEAM && fData[fOff + 14] > 0)) {
        const tId = iData[iOff + 3];
        const matchIdx = Math.min(4, Math.max(0, (uniqueTypeCounts[tId] || 1) - 1));
        const isDisguise = iData[iOff + 11] === 1;
        const effProcs = isDisguise
          ? (procs + 2 * (1 - Math.pow(1 - 0.185, Math.max(0, procs))))
          : procs;
        const selfBerries = fData[fOff + 14 + matchIdx] + (sc === SKILL_CODE.BERRY_BURST_LATIOS && hasEonDuo ? fData[fOff + 76] : 0);
        const memBerries = fData[fOff + 19 + matchIdx];
        const selfMago = iData[iOff + 6] > 0 ? (1 + magoZonePct / 100) : 1.0;
        blockSkillStr += effProcs * selfBerries * fData[fOff + 7] * selfMago;
        for (let m = 0; m < 5; m++) {
          if (m === s) continue;
          const mMago = iData[pSlots[m] + 6] > 0 ? (1 + magoZonePct / 100) : 1.0;
          blockSkillStr += effProcs * memBerries * fData[fSlots[m] + 7] * mMago;
        }
      } else if (sc === SKILL_CODE.EXTRA_HELPFUL || sc === SKILL_CODE.SKILLFUL_HELP) {
        const extraH = fData[fOff + 65] || 5;
        blockSkillStr += procs * extraH * teamSingleHelpAvg;
      } else if (sc === SKILL_CODE.ENERGY_HEAL_PULSE) {
        const hTbl = hasEonDuo ? eonHealPulseBoostTable : eonHealPulseBaseTable;
        const extraH = (hTbl[sLvl] || 2) * 2; // 2 targets
        blockSkillStr += procs * extraH * teamSingleHelpAvg;
      }
    }

    // Third pass: Mimic/Transform (SKILL_COPY), Nuzzle (ENERGY_NUZZLE) & Skillful Help S (SKILLFUL_HELP)
    // Propagates ALL 6 channels from the 4 teammates: Strength, Tasty Chance %, Pot Expansion, Dream Shards, Ingredients.
    for (let s = 0; s < 5; s++) {
      const iOff = pSlots[s];
      const sc = iData[iOff + 4];
      if (sc !== SKILL_CODE.SKILL_COPY && sc !== SKILL_CODE.ENERGY_NUZZLE && sc !== SKILL_CODE.SKILLFUL_HELP) continue;
      const procs = blockProcs[s];
      if (procs <= 0) continue;
      const cLvl = Math.min((sc === SKILL_CODE.SKILL_COPY || sc === SKILL_CODE.SKILLFUL_HELP) ? 7 : 6, Math.max(1, iData[iOff + 5] || ((sc === SKILL_CODE.SKILL_COPY || sc === SKILL_CODE.SKILLFUL_HELP) ? 7 : 6)));
      const actRolls = sc === SKILL_CODE.SKILLFUL_HELP ? ([0, 1, 2, 2, 3, 4, 5, 6][cLvl] || 6) : cLvl;
      for (let m = 0; m < 5; m++) {
        if (m === s) continue;
        const mIOff = pSlots[m];
        const mFOff = fSlots[m];
        const mSc = iData[mIOff + 4];
        let w = 0;
        if (sc === SKILL_CODE.SKILL_COPY) {
          if (mSc === SKILL_CODE.SKILL_COPY) {
            blockSkillStr += procs * 0.25 * 2066;
            continue;
          }
          const tLvl = Math.max(1, iData[mIOff + 5] || 6);
          const tMaxCap = (mSc === SKILL_CODE.ENERGY_TEAM || mSc === SKILL_CODE.ENERGY_HEAL_PULSE || mSc === SKILL_CODE.ENERGY_NUZZLE || fData[mFOff + 12] > 0) ? 6 : 7;
          const effCopyLvl = Math.min(tMaxCap, cLvl);
          w = procs * 0.25 * (effCopyLvl / tLvl);
        } else {
          const pTarget = Math.min(0.99, fData[mFOff + 8] || 0.04);
          w = procs * 0.25 * (1 - Math.pow(1 - pTarget, actRolls));
        }
        // Propagate Direct Strength, Tasty Chance %, Pot Expansion, Dream Shards, Deterministic Draw & Random Magnet Ingredients
        blockSkillStr += w * (fData[mFOff + 9] || fData[mFOff + 68] || 0);
        if (fData[mFOff + 12] > 0) {
          blockTastyProcsVal += w * fData[mFOff + 12];
          if (!isSleep) blockRolesUsed.tastyChance = true;
        }
        if (fData[mFOff + 11] > 0 && (mSc !== SKILL_CODE.MINUS || hasPlusMinus)) {
          blockPotProcsVal += w * fData[mFOff + 11];
          if (!isSleep) blockRolesUsed.potExpansion = true;
        }
        if (fData[mFOff + 49] > 0) {
          blockDreamShards += w * fData[mFOff + 49];
        }
        const dCount = iData[mIOff + 13];
        if (dCount > 0) {
          for (let d = 0; d < dCount; d++) {
            const ingIdx = iData[mIOff + 14 + d];
            const dQty = fData[mFOff + 44 + d];
            if (ingIdx >= 0 && ingIdx < NUM_INGREDIENTS && dQty > 0) {
              bag[ingIdx] += w * dQty;
            }
          }
        }
        if (fData[mFOff + 48] > 0) {
          randomFillerPool += w * fData[mFOff + 48];
        }
        if (mSc === SKILL_CODE.PLUS && hasPlusMinus) {
          const slotA = iData[mIOff + 10];
          const plusQty = fData[mFOff + 77];
          if (slotA >= 0 && slotA < NUM_INGREDIENTS && plusQty > 0) {
            bag[slotA] += w * plusQty;
          }
        }
      }
    }

    // Update persistent Mago Berry Zone
    if (blockMagoGain > 0) {
      magoZonePct = Math.min(24.0, magoZonePct + blockMagoGain);
    }

    // Enforce bag capacity before meals
    let bagTotal = 0;
    for (let k = 0; k < NUM_INGREDIENTS; k++) bagTotal += bag[k];
    if (bagTotal > bagCapacity) {
      let over = bagTotal - bagCapacity;
      for (let si = NUM_INGREDIENTS - 1; si >= 0 && over > 0; si--) {
        const k = sortedIngIndices[si];
        const cut = Math.min(bag[k], over);
        bag[k] -= cut;
        over -= cut;
      }
    }

    // Accumulate pot & tasty procs into meals belonging to this block
    const numMealsInBlock = blk.mealLabels.length;
    const blockMeals = [];
    let blockMealStr = 0;
    let blockTastyBonusStr = 0;

    if (numMealsInBlock > 0) {
      const potPerMeal = blockPotProcsVal / numMealsInBlock;
      const tastyPerMeal = blockTastyProcsVal / numMealsInBlock;

      for (let m = 0; m < numMealsInBlock; m++) {
        carriedPotBonus = Math.min(200, carriedPotBonus + potPerMeal);
        carriedTastyBonus = Math.min(0.70, carriedTastyBonus + tastyPerMeal);

        const mealPotCap = Math.round(baseMealPot + carriedPotBonus);
        const pCrit = Math.min(maxCritChance, baseCritChance + carriedTastyBonus);
        const critMult = 1 + pCrit * (critFactor - 1);

        const mealRes = solveSingleMeal(
          bag, recipeTable, mealPotCap, randomFillerPool,
          sortedIngIndices, ingBase, dishBaseMult, critMult, targetRecipeIdx
        );
        randomFillerPool = Math.max(0, randomFillerPool - mealRes.usedRandomFiller);

        const baseOnlyCritMult = 1 + baseCritChance * (critFactor - 1);
        const extraTastyGain = mealRes.expectedMealStr - (mealRes.baseMealStr * baseOnlyCritMult);
        blockMealStr += mealRes.expectedMealStr;
        blockTastyBonusStr += Math.max(0, extraTastyGain);

        if (detailed) {
          blockMeals.push({
            mealLabel: blk.mealLabels[m],
            recipeName: mealRes.recipeIdx >= 0 ? recipeNames[mealRes.recipeIdx] : 'Mixed Pot Filler',
            potCap: mealPotCap,
            potUsed: mealRes.potUsed,
            potBonusAdded: Math.round(carriedPotBonus),
            critChancePct: Number((pCrit * 100).toFixed(1)),
            expectedStr: Math.round(mealRes.expectedMealStr)
          });
        }

        // Pot resets after cooking; Markov Tasty Chance decays by (1 - pCrit)
        carriedPotBonus = 0;
        carriedTastyBonus = carriedTastyBonus * (1 - pCrit);
      }
    } else {
      // Overnight block carries pot & tasty procs forward cleanly (not wasted)
      carriedPotBonus = Math.min(200, carriedPotBonus + blockPotProcsVal);
      carriedTastyBonus = Math.min(0.70, carriedTastyBonus + blockTastyProcsVal);
    }

    totalBerryStr += blockBerryStr;
    totalMealStr += blockMealStr;
    totalSkillStr += blockSkillStr;
    totalTastyCritBonusStr += blockTastyBonusStr;
    totalDreamShards += blockDreamShards;

    if (detailed) {
      const prevTeam = b > 0 ? blockTeams[b - 1] : null;
      const swappedIn = [];
      const swappedOut = [];
      if (prevTeam) {
        for (let s = 0; s < 5; s++) {
          if (!prevTeam.includes(team[s])) swappedIn.push(team[s]);
          if (!team.includes(prevTeam[s])) swappedOut.push(prevTeam[s]);
        }
      }
      blockDetails[b] = {
        id: blk.id,
        label: blk.label,
        hours: blk.hours,
        isSleep,
        teamIndices: [...team],
        swappedIn,
        swappedOut,
        startEnergy: blockStartE.map(v => Math.round(v)),
        endEnergy: blockEndE.map(v => Math.round(v)),
        berryStr: Math.round(blockBerryStr),
        mealStr: Math.round(blockMealStr),
        skillStr: Math.round(blockSkillStr),
        totalStr: Math.round(blockBerryStr + blockMealStr + blockSkillStr),
        meals: blockMeals,
        magoZonePct: Number(magoZonePct.toFixed(1))
      };
    }
  }

  // Repeatable Daily Sustainability Penalty:
  // Any Pokemon active during the day that does NOT sleep overnight only gets +5% box sleep recovery.
  // If it ends the day below 80% energy, apply a realistic penalty so repeatable plans stay healthy.
  let sustainabilityPenalty = 0;
  let minBenchedEnergy = 150;
  let benchedDrainedCount = 0;
  for (let i = 0; i < candidateCount; i++) {
    if (seenDaytime[i] && !inOvernight[i]) {
      const endE = monEnergy[i];
      if (endE < minBenchedEnergy) minBenchedEnergy = endE;
      if (dayMode === 'repeatable' && endE < 80) {
        benchedDrainedCount++;
        // Smooth penalty: drained bench mon cannot repeat tomorrow without healer top-up
        sustainabilityPenalty += (80 - endE) * 1800;
      }
    }
  }

  // Detect human-readable strategy tags
  if (seenSpecials.size >= 2) blockRolesUsed.specialRotation = true;
  if (numBlocks >= 2) {
    const day0 = blockTeams[0];
    const night = blockTeams[numBlocks - 1];
    // Healer in early block swapped out before later waking block or night
    for (let s = 0; s < 5; s++) {
      if (iData[day0[s] * INT_STRIDE + 9] > 0 && !blockTeams[numBlocks - 2].includes(day0[s])) {
        blockRolesUsed.healerBench = true;
      }
      if (iData[day0[s] * INT_STRIDE + 19] === 1 && !night.includes(day0[s])) {
        blockRolesUsed.ingBurst = true;
      }
    }
    for (let s = 0; s < 5; s++) {
      if (!day0.includes(night[s]) && iData[night[s] * INT_STRIDE + 19] === 0) {
        blockRolesUsed.overnightBerry = true;
      }
    }
  }

  const rawTotalStr = totalBerryStr + totalMealStr + totalSkillStr;
  let objectiveScore = rawTotalStr;
  if (objective === 'cooking') {
    objectiveScore = totalMealStr * 1.45 + totalBerryStr * 0.65 + totalSkillStr * 0.85;
  } else if (objective === 'berry_skill') {
    objectiveScore = totalBerryStr + totalSkillStr + totalMealStr * 0.35;
  } else if (objective === 'dream_shards') {
    objectiveScore = totalDreamShards * 45 + rawTotalStr * 0.25;
  }
  const finalScore = objectiveScore - sustainabilityPenalty;

  const strategyTags = [];
  if (blockRolesUsed.tastyChance && totalSwitches > 0) strategyTags.push('Tasty Chance Crit Window');
  if (blockRolesUsed.potExpansion && totalSwitches > 0) strategyTags.push('Pot Expansion Burst');
  if (blockRolesUsed.healerBench) strategyTags.push('Healer Top-Up & Bench');
  if (blockRolesUsed.ingBurst && totalSwitches > 0) strategyTags.push('Farm-Then-Berry');
  if (blockRolesUsed.overnightBerry && totalSwitches > 0) strategyTags.push('Overnight Berry Swap');
  if (blockRolesUsed.specialRotation) strategyTags.push('Special Phase Rotation');
  if (blockRolesUsed.mewtwoZone && totalSwitches > 0) strategyTags.push('Mewtwo Mago Zone');
  if (strategyTags.length === 0) strategyTags.push(totalSwitches > 0 ? 'Multi-Block Rotation' : 'Static Optimal Core');

  return {
    score: finalScore,
    totalStr: Math.round(rawTotalStr),
    berryStr: Math.round(totalBerryStr),
    mealStr: Math.round(totalMealStr),
    skillStr: Math.round(totalSkillStr),
    tastyCritBonusStr: Math.round(totalTastyCritBonusStr),
    dreamShards: Math.round(totalDreamShards),
    totalSwitches,
    totalMonSwaps,
    benchedDrainedCount,
    minBenchedEnergy: Math.round(minBenchedEnergy),
    strategyTags,
    blockTeams: blockTeams.map(t => [...t]),
    blockDetails
  };
}

/**
 * Extracts a diverse Role Palette from the full eligible candidate pool so the
 * Intra-Day search explicitly explores Tasty Chance, Pot Expansion, Healers,
 * Ingredient Farmers, Berry Specialists, and Specials.
 */
function buildIntraDayRolePalette(matrix, recipeTable, pinnedIndices = []) {
  const { floatBuffer: fData, intBuffer: iData, candidateCount } = matrix;
  const set = new Set(pinnedIndices);
  const addTop = (scorer, limit) => {
    const ranked = [];
    for (let i = 0; i < candidateCount; i++) {
      const val = scorer(i);
      if (val > 0) ranked.push({ i, val });
    }
    ranked.sort((a, b) => b.val - a.val);
    for (let k = 0; k < Math.min(limit, ranked.length); k++) {
      set.add(ranked[k].i);
    }
  };

  // 1. Top Berry / Overall DPS specialists
  addTop(i => fData[i * FLOAT_STRIDE + 1] * fData[i * FLOAT_STRIDE + 6] + fData[i * FLOAT_STRIDE + 1] * fData[i * FLOAT_STRIDE + 8] * fData[i * FLOAT_STRIDE + 9], 10);
  // 2. Top Tasty Chance S / Crit Boosters
  addTop(i => fData[i * FLOAT_STRIDE + 1] * fData[i * FLOAT_STRIDE + 8] * fData[i * FLOAT_STRIDE + 12], 4);
  // 3. Top Pot Expanders (Cooking Power-Up S / Minus)
  addTop(i => fData[i * FLOAT_STRIDE + 1] * fData[i * FLOAT_STRIDE + 8] * fData[i * FLOAT_STRIDE + 11], 4);
  // 4. Top Team Healers
  addTop(i => (iData[i * INT_STRIDE + 9] > 0 ? fData[i * FLOAT_STRIDE + 1] * fData[i * FLOAT_STRIDE + 8] * fData[i * FLOAT_STRIDE + 10] : 0), 4);
  // 5. Top Ingredient Producers for the top 4 recipes in this category
  const topR = Math.min(4, recipeTable.count);
  const neededIngs = new Set();
  for (let r = 0; r < topR; r++) {
    const off = recipeTable.reqOffsets[r];
    const len = recipeTable.reqLengths[r];
    for (let j = 0; j < len; j++) neededIngs.add(recipeTable.reqIngIdx[off + j]);
  }
  neededIngs.forEach(ingIdx => {
    addTop(i => fData[i * FLOAT_STRIDE + 1] * fData[i * FLOAT_STRIDE + 24 + ingIdx], 2);
  });
  // 6. Top Special / Synergy / ERB Overnight helpers
  addTop(i => (iData[i * INT_STRIDE + 0] > 0 ? fData[i * FLOAT_STRIDE + 50] : 0), 4);
  addTop(i => (iData[i * INT_STRIDE + 2] > 0 ? fData[i * FLOAT_STRIDE + 1] * fData[i * FLOAT_STRIDE + 6] + 1000 : 0), 2);

  return Array.from(set);
}

/**
 * Main entry point for the Intra-Day Multi-Switch Optimizer.
 */
export async function runIntraDaySwitchOptimizer(params = {}, callbacks = {}) {
  const {
    roster = [],
    island = 'Greengrass Isle',
    favoriteBerries = [],
    areaBonus = 0,
    category = 'ALL',
    basePotSize = 87,
    isMaxSkillInvestment = false,
    isGoodCamp = false,
    expertBonus = 'none',
    expertSettings = null,
    eventConfig = null,
    benchmarkLevel = getBenchmarkLevel(),
    pinnedMonIds = [],
    excludedMonIds = [],
    objective = 'total',
    targetRecipeName = '',
    presetId = '2_switches',
    dayMode = 'repeatable', // 'repeatable' | 'sunday_peak'
    maxSwapsPerBoundary = 5, // 2 = Quick Swaps, 5 = Full Rotation
    bagCapacity = 700,
    initialBag = null,
    recipesOverride = null,
    forceMaxEnergy = false,
    morningTriggerBank = false,
    enforceBedtimeEnergy = false,
    speedPreset = 'balanced' // 'fast' | 'balanced' | 'deep' | 'ultra'
  } = params;

  const { onProgress, onComplete, onError } = callbacks;
  _intraDayCancelRequested = false;
  _intraDayRunning = true;

  const tStart = performance.now();
  try {
    const preset = INTRADAY_PRESETS[presetId] || INTRADAY_PRESETS['2_switches'];
    const excludedSet = new Set(excludedMonIds || []);
    const pinnedSet = new Set(pinnedMonIds || []);

    const eligiblePool = roster.filter(m => !excludedSet.has(m._id || m.id || m.Nickname || m.Pokemon));
    if (eligiblePool.length < 5) {
      throw new Error('Need at least 5 eligible Pokemon in your box to run the Intra-Day Switch Optimizer.');
    }

    const cookingMetrics = computeCookingEventMetrics(eventConfig, 'daily');
    const featIngIdx = cookingMetrics.featuredIngredient
      ? (INGREDIENT_INDEX_MAP[cookingMetrics.featuredIngredient] ?? -1)
      : -1;
    const featDishMult = (featIngIdx >= 0 && (cookingMetrics.featuredIngDishMult || 1.0) > 1.0)
      ? cookingMetrics.featuredIngDishMult
      : 1.0;
    const catRecipesRaw = getCategoryRecipesForWeekly(category, recipesOverride);
    const catRecipes = (featIngIdx >= 0 && featDishMult > 1.0)
      ? catRecipesRaw.map(r => (r.reqIndices && r.reqIndices.includes(featIngIdx)) ? { ...r, maxPower: (r.maxPower || 0) * featDishMult } : r).sort((a, b) => (b.maxPower || 0) - (a.maxPower || 0))
      : catRecipesRaw;
    const effIngBase = new Float64Array(INGREDIENT_BASE_VALS);
    if (featIngIdx >= 0 && featDishMult > 1.0) effIngBase[featIngIdx] *= featDishMult;
    const effSortedIngs = Array.from({ length: NUM_INGREDIENTS }, (_, idx) => idx).sort((a, b) => effIngBase[b] - effIngBase[a]);
    const recipeTable = buildSparseRecipeTable(catRecipes);
    const recipeNames = catRecipes.map(r => r.name);
    const targetRecipeIdx = targetRecipeName
      ? recipeNames.findIndex(n => n.toLowerCase() === targetRecipeName.toLowerCase())
      : -1;

    const effBasePot = Math.max(21, Math.min(87, Number(basePotSize) || 87)) + (cookingMetrics.potFlatBonus || 0);
    const campPotMult = isGoodCamp ? 1.5 : 1.0;
    const potMult = (dayMode === 'sunday_peak')
      ? (cookingMetrics.sundayPotMult || 2.0)
      : (cookingMetrics.weekdayPotMult || 1.0);
    const baseMealPot = Math.round(effBasePot * campPotMult * potMult);

    const envOptions = {
      island,
      favoriteBerries,
      areaBonus,
      isMaxSkillInvestment,
      isGoodCamp,
      expertBonus,
      expertSettings,
      eventConfig,
      benchmarkLevel,
      basePotSize,
      category
    };

    if (onProgress) onProgress({ phase: 'matrix', pct: 10, message: 'Building candidate matrix & role palette...' });
    await new Promise(r => setTimeout(r, 0));

    const matrix = buildCandidateMatrix(eligiblePool, envOptions);
    const pinnedIndices = [];
    eligiblePool.forEach((m, idx) => {
      const id = m._id || m.id || m.Nickname || m.Pokemon;
      if (pinnedSet.has(id)) pinnedIndices.push(idx);
    });

    const initialBagArr = new Float64Array(NUM_INGREDIENTS);
    if (initialBag && typeof initialBag === 'object') {
      for (const [kName, qty] of Object.entries(initialBag)) {
        const idx = INGREDIENT_INDEX_MAP[kName];
        if (idx !== undefined && Number(qty) > 0) initialBagArr[idx] = Number(qty);
      }
    }

    const simCtx = {
      fData: matrix.floatBuffer,
      iData: matrix.intBuffer,
      candidateCount: matrix.candidateCount,
      blocks: preset.blocks,
      recipeTable,
      recipeNames,
      baseMealPot,
      dishStrengthMult: cookingMetrics.dishStrengthMult || 1.0,
      areaBonusMult: 1 + (Number(areaBonus) || 0) / 100,
      sortedIngIndices: effSortedIngs,
      ingBase: effIngBase,
      dayMode,
      bonusMealEnergy: !!cookingMetrics.bonusMealEnergy,
      forceMaxEnergy: !!forceMaxEnergy,
      morningTriggerBank: !!morningTriggerBank,
      bagCapacity,
      initialBag: initialBagArr,
      objective,
      targetRecipeIdx,
      eonHealPulseBaseTable: [0, 1, 2, 2, 3, 4, 4],
      eonHealPulseBoostTable: [0, 2, 3, 4, 5, 6, 7]
    };

    const basePalette = buildIntraDayRolePalette(matrix, recipeTable, pinnedIndices);
    // v140: Scale Intra-Day candidate palette with speedPreset (50/72/96/115) via selectGuaranteedCandidatePool
    const poolRes = selectGuaranteedCandidatePool(eligiblePool, catRecipes, {
      favoriteBerries,
      pinnedMonIds,
      speedPreset,
      objective,
      matrixOptions: envOptions
    });
    const eligibleIdToIdx = new Map();
    eligiblePool.forEach((m, idx) => {
      const id = m._id || m.id || m.Nickname || m.Pokemon;
      eligibleIdToIdx.set(id, idx);
    });
    const paletteSet = new Set(basePalette);
    (poolRes?.pool || []).forEach(m => {
      const id = m._id || m.id || m.Nickname || m.Pokemon;
      const idx = eligibleIdToIdx.get(id);
      if (idx !== undefined) paletteSet.add(idx);
    });
    const palette = Array.from(paletteSet);
    const roleCapFlags = (objective === 'total' || objective === 'berry_skill' || objective === 'cooking')
      ? buildRoleCapFlags(matrix.floatBuffer, matrix.intBuffer, matrix.candidateCount, !!enforceBedtimeEnergy)
      : null;
    const coordPasses = speedPreset === 'fast' ? 2 : (speedPreset === 'ultra' ? 5 : (speedPreset === 'deep' ? 4 : 3));
    const numBlocks = preset.blocks.length;

    // 1. Find strong Static 5-Mon Baseline (same 5 mons in every block)
    if (onProgress) onProgress({ phase: 'baseline', pct: 25, message: 'Computing static 5-Pokemon baseline...' });
    await new Promise(r => setTimeout(r, 0));

    // Seed static team from top 5 legal candidates in palette
    const makeLegalTeam = (preferredList) => {
      const team = [...pinnedIndices.slice(0, 5)];
      for (const idx of preferredList) {
        if (team.length >= 5) break;
        if (team.includes(idx)) continue;
        const cand = [...team, idx];
        if (cand.length < 5) {
          // Check special count legality partially
          let sp = 0, lat = false, las = false;
          for (const c of cand) {
            const f = matrix.intBuffer[c * INT_STRIDE];
            if (f === 2) lat = true;
            else if (f === 3) las = true;
            else if (f === 1) sp++;
          }
          const eonSp = (lat || las) ? 1 : 0;
          if (sp + eonSp > 1) continue;
        } else if (!isLegalSpecialTeam(
          matrix.intBuffer[cand[0] * INT_STRIDE],
          matrix.intBuffer[cand[1] * INT_STRIDE],
          matrix.intBuffer[cand[2] * INT_STRIDE],
          matrix.intBuffer[cand[3] * INT_STRIDE],
          matrix.intBuffer[cand[4] * INT_STRIDE]
        )) {
          continue;
        }
        team.push(idx);
      }
      for (let i = 0; i < matrix.candidateCount && team.length < 5; i++) {
        if (team.includes(i)) continue;
        const cand = [...team, i];
        if (cand.length === 5 && !isLegalSpecialTeam(
          matrix.intBuffer[cand[0] * INT_STRIDE],
          matrix.intBuffer[cand[1] * INT_STRIDE],
          matrix.intBuffer[cand[2] * INT_STRIDE],
          matrix.intBuffer[cand[3] * INT_STRIDE],
          matrix.intBuffer[cand[4] * INT_STRIDE]
        )) continue;
        team.push(i);
      }
      return team;
    };

    const byBerry = [...palette].sort((a, b) => (matrix.floatBuffer[b * FLOAT_STRIDE + 1] * matrix.floatBuffer[b * FLOAT_STRIDE + 6]) - (matrix.floatBuffer[a * FLOAT_STRIDE + 1] * matrix.floatBuffer[a * FLOAT_STRIDE + 6]));
    const byTasty = [...palette].filter(i => matrix.floatBuffer[i * FLOAT_STRIDE + 12] > 0).sort((a, b) => (matrix.floatBuffer[b * FLOAT_STRIDE + 1] * matrix.floatBuffer[b * FLOAT_STRIDE + 8] * matrix.floatBuffer[b * FLOAT_STRIDE + 12]) - (matrix.floatBuffer[a * FLOAT_STRIDE + 1] * matrix.floatBuffer[a * FLOAT_STRIDE + 8] * matrix.floatBuffer[a * FLOAT_STRIDE + 12]));
    const byPot = [...palette].filter(i => matrix.floatBuffer[i * FLOAT_STRIDE + 11] > 0).sort((a, b) => (matrix.floatBuffer[b * FLOAT_STRIDE + 1] * matrix.floatBuffer[b * FLOAT_STRIDE + 8] * matrix.floatBuffer[b * FLOAT_STRIDE + 11]) - (matrix.floatBuffer[a * FLOAT_STRIDE + 1] * matrix.floatBuffer[a * FLOAT_STRIDE + 8] * matrix.floatBuffer[a * FLOAT_STRIDE + 11]));
    const byHealer = [...palette].filter(i => matrix.intBuffer[i * INT_STRIDE + 9] > 0).sort((a, b) => (matrix.floatBuffer[b * FLOAT_STRIDE + 1] * matrix.floatBuffer[b * FLOAT_STRIDE + 8] * matrix.floatBuffer[b * FLOAT_STRIDE + 10]) - (matrix.floatBuffer[a * FLOAT_STRIDE + 1] * matrix.floatBuffer[a * FLOAT_STRIDE + 8] * matrix.floatBuffer[a * FLOAT_STRIDE + 10]));

    // Build Recipe-Core + Tasty Chance cooking seeds for the top 3 highest-power recipes
    const recipeCoreSeeds = [];
    const topRecIndices = [];
    for (let r = 0; r < recipeTable.count; r++) topRecIndices.push(r);
    topRecIndices.sort((a, b) => recipeTable.maxPower[b] - recipeTable.maxPower[a]);
    for (let ri = 0; ri < Math.min(4, topRecIndices.length); ri++) {
      const rIdx = topRecIndices[ri];
      const reqStart = recipeTable.reqOffsets[rIdx];
      const reqLen = recipeTable.reqLengths[rIdx];
      const reqList = [];
      for (let j = 0; j < reqLen; j++) {
        reqList.push({ ingIdx: recipeTable.reqIngIdx[reqStart + j], need: recipeTable.reqIngQty[reqStart + j] });
      }
      reqList.sort((a, b) => b.need - a.need);
      const corePicks = [];
      for (const req of reqList) {
        if (corePicks.length >= 3) break;
        const bestForIng = [...palette]
          .filter(i => !corePicks.includes(i) && matrix.floatBuffer[i * FLOAT_STRIDE + 24 + req.ingIdx] > 0)
          .sort((a, b) => (matrix.floatBuffer[b * FLOAT_STRIDE + 1] * matrix.floatBuffer[b * FLOAT_STRIDE + 24 + req.ingIdx]) - (matrix.floatBuffer[a * FLOAT_STRIDE + 1] * matrix.floatBuffer[a * FLOAT_STRIDE + 24 + req.ingIdx]))[0];
        if (bestForIng !== undefined) corePicks.push(bestForIng);
      }
      if (corePicks.length >= 2) {
        recipeCoreSeeds.push(makeLegalTeam([...corePicks, ...byTasty.slice(0, 1), ...byHealer.slice(0, 1), ...palette]));
        if (byPot.length > 0) {
          recipeCoreSeeds.push(makeLegalTeam([...corePicks.slice(0, 2), ...byTasty.slice(0, 1), ...byPot.slice(0, 1), ...byHealer.slice(0, 1), ...palette]));
        }
      }
    }

    // Evaluate multi-archetype Static Baselines (Berry/Skill + Recipe-Core Cooking + Tasty Chance)
    const staticInitCandidates = [
      makeLegalTeam([...byHealer.slice(0, 1), ...palette]),
      makeLegalTeam([...byTasty.slice(0, 1), ...byHealer.slice(0, 1), ...palette]),
      ...recipeCoreSeeds.slice(0, 3)
    ];

    let staticTeam = staticInitCandidates[0];
    let staticEval = null;
    for (const initT of staticInitCandidates) {
      let curT = [...initT];
      let curE = simulateIntraDaySchedule(Array.from({ length: numBlocks }, () => [...curT]), simCtx, false);
      for (let pass = 0; pass < 3; pass++) {
        let improved = false;
        for (let s = 0; s < 5; s++) {
          if (pinnedIndices.includes(curT[s])) continue;
          for (const cand of palette) {
            if (curT.includes(cand)) continue;
            const next = [...curT];
            next[s] = cand;
            const ev = simulateIntraDaySchedule(Array.from({ length: numBlocks }, () => [...next]), simCtx, false);
            if (ev && (!curE || ev.score > curE.score)) {
              curT = next;
              curE = ev;
              improved = true;
            }
          }
        }
        if (!improved) break;
      }
      if (curE && (!staticEval || curE.score > staticEval.score)) {
        staticTeam = curT;
        staticEval = curE;
      }
    }
    const staticDetailed = simulateIntraDaySchedule(Array.from({ length: numBlocks }, () => [...staticTeam]), simCtx, true);

    if (onProgress) onProgress({ phase: 'search', pct: 45, message: 'Exploring Recipe-Core Cooking, Tasty Chance, Pot Burst & Overnight Berry rotations...' });
    await new Promise(r => setTimeout(r, 0));

    // 2. Build Multi-Strategy Seeds (including Recipe-Core + Tasty Chance rotations)
    const overnightSeedTeam = makeLegalTeam(byBerry);
    const critSeedTeam = makeLegalTeam([...byTasty.slice(0, 1), ...byHealer.slice(0, 1), ...palette]);
    const potSeedTeam = makeLegalTeam([...byPot.slice(0, 1), ...byHealer.slice(0, 1), ...palette]);
    const critPotSeedTeam = makeLegalTeam([...byTasty.slice(0, 1), ...byPot.slice(0, 1), ...palette]);

    const seeds = [
      // Seed A: Static baseline -> evolve block-by-block
      Array.from({ length: numBlocks }, () => [...staticTeam]),
      // Seed B: Daytime Static -> Overnight Berry Swap
      Array.from({ length: numBlocks }, (_, b) => b === numBlocks - 1 ? [...overnightSeedTeam] : [...staticTeam]),
      // Seed C: Morning Tasty Chance -> Afternoon/Night Berry/Static
      Array.from({ length: numBlocks }, (_, b) => b === 0 ? [...critSeedTeam] : (b === numBlocks - 1 ? [...overnightSeedTeam] : [...staticTeam])),
      // Seed D: Morning/Midday Pot Burst -> Afternoon/Night Berry
      Array.from({ length: numBlocks }, (_, b) => b === 0 ? [...potSeedTeam] : (b === numBlocks - 1 ? [...overnightSeedTeam] : [...staticTeam])),
      // Seed E: Tasty + Pot Hybrid Early -> Berry Late
      Array.from({ length: numBlocks }, (_, b) => b === 0 ? [...critPotSeedTeam] : (b === numBlocks - 1 ? [...overnightSeedTeam] : [...staticTeam])),
      // Seed F+: Top Recipe-Core Cooking + Tasty Chance Daytime -> Overnight Berry Swap
      ...recipeCoreSeeds.slice(0, 2).map(rcTeam =>
        Array.from({ length: numBlocks }, (_, b) => b === numBlocks - 1 ? [...overnightSeedTeam] : [...rcTeam])
      )
    ];

    const isSwapBudgetLegal = (schedule) => {
      if (maxSwapsPerBoundary >= 5) return true;
      for (let b = 1; b < numBlocks; b++) {
        if (countSwapsBetweenDays(schedule[b - 1], schedule[b]) > maxSwapsPerBoundary) return false;
      }
      return true;
    };

    const optimizeSchedule = (initSchedule) => {
      let cur = initSchedule.map(t => [...t]);
      if (!isSwapBudgetLegal(cur)) {
        cur = Array.from({ length: numBlocks }, () => [...staticTeam]);
      }
      let curEval = simulateIntraDaySchedule(cur, simCtx, false);
      if (!curEval) return null;

      for (let pass = 0; pass < coordPasses; pass++) {
        if (_intraDayCancelRequested) break;
        let improved = false;
        for (let b = 0; b < numBlocks; b++) {
          for (let s = 0; s < 5; s++) {
            if (pinnedIndices.includes(cur[b][s])) continue;
            for (const cand of palette) {
              if (cur[b].includes(cand)) continue;
              const orig = cur[b][s];
              cur[b][s] = cand;
              if (roleCapFlags && pinnedIndices.length === 0 && isRoleStackCapped(cur[b], roleCapFlags)) {
                cur[b][s] = orig;
                continue;
              }
              if (isSwapBudgetLegal(cur)) {
                const ev = simulateIntraDaySchedule(cur, simCtx, false);
                if (ev && ev.score > curEval.score + 1) {
                  curEval = ev;
                  improved = true;
                  continue;
                }
              }
              cur[b][s] = orig;
            }
          }
        }
        if (!improved) break;
      }
      return simulateIntraDaySchedule(cur, simCtx, true);
    };

    const candidatesOut = staticDetailed ? [staticDetailed] : [];
    for (let si = 0; si < seeds.length; si++) {
      if (_intraDayCancelRequested) break;
      if (onProgress) {
        onProgress({
          phase: 'search',
          pct: 45 + Math.round(((si + 1) / seeds.length) * 50),
          message: `Refining strategy archetype ${si + 1}/${seeds.length}...`
        });
      }
      await new Promise(r => setTimeout(r, 0));
      const res = optimizeSchedule(seeds[si]);
      if (res) candidatesOut.push(res);
    }

    candidatesOut.sort((a, b) => b.score - a.score);

    // v140 Full-Box 1-Swap Final Polish on the winning Intra-Day schedule across 100% of eligiblePool
    if (candidatesOut.length > 0 && !_intraDayCancelRequested) {
      let bestPlan = candidatesOut[0];
      const cur = bestPlan.blockTeams.map(t => [...t]);
      let curScore = bestPlan.score;
      let polishImproved = false;
      for (let b = 0; b < numBlocks; b++) {
        for (let s = 0; s < 5; s++) {
          if (pinnedIndices.includes(cur[b][s])) continue;
          for (let cIdx = 0; cIdx < matrix.candidateCount; cIdx++) {
            if (cur[b].includes(cIdx)) continue;
            const orig = cur[b][s];
            cur[b][s] = cIdx;
            if (isSwapBudgetLegal(cur)) {
              const ev = simulateIntraDaySchedule(cur, simCtx, false);
              if (ev && ev.score > curScore + 1) {
                curScore = ev.score;
                polishImproved = true;
                continue;
              }
            }
            cur[b][s] = orig;
          }
        }
      }
      if (polishImproved) {
        const polishedDetailed = simulateIntraDaySchedule(cur, simCtx, true);
        if (polishedDetailed && polishedDetailed.score > bestPlan.score) {
          candidatesOut.unshift(polishedDetailed);
        }
      }
    }

    // Deduplicate plans by exact block-team signature
    const uniquePlans = [];
    const seenSigs = new Set();
    for (const plan of candidatesOut) {
      const sig = plan.blockTeams.map(t => [...t].sort((a, b) => a - b).join(',')).join('|');
      if (!seenSigs.has(sig)) {
        seenSigs.add(sig);
        uniquePlans.push(plan);
      }
    }

    const bestPlan = uniquePlans[0] || staticDetailed;
    const gainVsStatic = bestPlan.totalStr - staticDetailed.totalStr;
    const gainPct = staticDetailed.totalStr > 0 ? (gainVsStatic / staticDetailed.totalStr) * 100 : 0;

    // Only recommend switching if it beats static by > 0.25% (tie-breaker for collect-before-swap)
    const switchingWorthwhile = bestPlan.totalSwitches > 0 && gainPct >= 0.25;

    const formatPlan = (plan) => ({
      ...plan,
      gainVsStatic: plan.totalStr - staticDetailed.totalStr,
      gainPct: staticDetailed.totalStr > 0 ? Number((((plan.totalStr - staticDetailed.totalStr) / staticDetailed.totalStr) * 100).toFixed(2)) : 0,
      blocks: (plan.blockDetails || []).map(bd => ({
        ...bd,
        members: bd.teamIndices.map((idx, slotIdx) => {
          const mon = eligiblePool[idx];
          const species = mon.Pokemon || mon.Species || 'Unknown';
          const stats = getPokemonStats(species);
          const actualLvl = Math.max(1, parseInt(mon.Level) || 30);
          const effLvl = (!benchmarkLevel || isCurrentBenchmark(benchmarkLevel))
            ? actualLvl
            : Math.max(actualLvl, parseInt(benchmarkLevel, 10) || actualLvl);
          return {
            poolIdx: idx,
            id: mon._id || mon.id || mon.Nickname || species,
            monRef: mon,
            species,
            nickname: mon.Nickname || species,
            level: effLvl,
            berry: stats?.berry || 'Grepa',
            startEnergy: bd.startEnergy[slotIdx],
            endEnergy: bd.endEnergy[slotIdx],
            isSwappedIn: bd.swappedIn.includes(idx)
          };
        }),
        swappedOutNames: bd.swappedOut.map(idx => eligiblePool[idx]?.Nickname || eligiblePool[idx]?.Pokemon || 'Mon')
      }))
    });

    const payload = {
      preset,
      dayMode,
      switchingWorthwhile,
      elapsedMs: Math.round(performance.now() - tStart),
      paletteSize: palette.length,
      staticBaseline: formatPlan(staticDetailed),
      bestPlan: formatPlan(bestPlan),
      alternatives: uniquePlans.slice(1, 3).map(formatPlan)
    };

    _intraDayRunning = false;
    if (onProgress) onProgress({ phase: 'done', pct: 100, message: 'Intra-Day optimization complete!' });
    if (onComplete) onComplete(payload);
    return payload;
  } catch (err) {
    _intraDayRunning = false;
    if (onError) onError(err);
    throw err;
  }
}
