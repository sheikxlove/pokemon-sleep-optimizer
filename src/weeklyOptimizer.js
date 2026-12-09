// ============================================================================
// src/weeklyOptimizer.js
// 7-Day Weekly Swap Optimizer (Monday -> Sunday) & Box-Realistic Sunday Prep
// 1:1 Engine Parity with src/teamAnalysis.js and src/teamOptimizer.js
// ============================================================================

import {
  buildCandidateMatrix,
  buildSparseRecipeTable,
  solveOptimal3MealsTyped,
  isLegalSpecialTeam,
  buildRoleCapFlags,
  isRoleStackCapped,
  getSpecialFlag,
  selectGuaranteedCandidatePool,
  runFullBoxDiscovery,
  evaluateCandidateTeamFast,
  buildMultiTierEnergyTables,
  FLOAT_STRIDE,
  INT_STRIDE,
  NUM_INGREDIENTS,
  CANONICAL_INGREDIENTS,
  INGREDIENT_INDEX_MAP,
  INGREDIENT_BASE_VALS,
  SORTED_ING_INDICES,
  RANDOM_FILLER_BASE_VAL,
  LUT_NEG_OFFSET,
  LUT_INFLOW_STEPS,
  SKILL_CODE
} from './teamOptimizer.js?v=153';
import { computeCookingEventMetrics } from './eventPlanner.js?v=153';
import { getPokemonStats, MAIN_SKILLS_DB } from './pokemonData.js?v=153';
import { getBenchmarkLevel, isCurrentBenchmark, getRecipeEffectivePower } from './state.js?v=153';

export const WEEK_DAYS = [
  { idx: 0, key: 'mon', short: 'Mon', label: 'Monday' },
  { idx: 1, key: 'tue', short: 'Tue', label: 'Tuesday' },
  { idx: 2, key: 'wed', short: 'Wed', label: 'Wednesday' },
  { idx: 3, key: 'thu', short: 'Thu', label: 'Thursday' },
  { idx: 4, key: 'fri', short: 'Fri', label: 'Friday' },
  { idx: 5, key: 'sat', short: 'Sat', label: 'Saturday' },
  { idx: 6, key: 'sun', short: 'Sun', label: 'Sunday' }
];

export const SWAP_BUDGET_PRESETS = {
  sunday_only: { id: 'sunday_only', label: 'Core + Sunday Only', maxDailySwaps: 0, sundayFree: true },
  max_1: { id: 'max_1', label: 'Max 1 Swap/Day', maxDailySwaps: 1, sundayFree: false },
  max_2: { id: 'max_2', label: 'Light Rotation (Max 2/Day)', maxDailySwaps: 2, sundayFree: false },
  free: { id: 'free', label: 'Full Free Swap', maxDailySwaps: 5, sundayFree: true }
};

const HELPER_BOOST_TBL = [
  null,
  [2, 2, 3, 4, 6],
  [3, 3, 4, 5, 7],
  [3, 3, 5, 6, 8],
  [4, 4, 6, 7, 9],
  [4, 5, 7, 8, 10],
  [5, 6, 8, 9, 11]
];

// Full-range O(1) energy LUT cache keyed by bonusMealEnergy (covers ANY starting energy 0..150)
const _fullEnergyLUTCache = new Map();

/**
 * Builds O(1) lookup tables for arbitrary starting energy 0..150 (151 rows)
 * x daily net inflow -100..+400 in 0.5 steps (1001 cols).
 * Matches simulateDailyEnergyCurve & buildMultiTierEnergyTables 1:1.
 */
export function buildFullEnergyLUT(bonusMealEnergy = false) {
  const key = bonusMealEnergy ? 'bonus' : 'std';
  if (_fullEnergyLUTCache.has(key)) return _fullEnergyLUTCache.get(key);

  const energyRows = 151;
  const totalEntries = energyRows * LUT_INFLOW_STEPS;
  const speedLUT = new Float32Array(totalEntries);
  const bedtimeLUT = new Int16Array(totalEntries);
  const steps = 96;
  const bonusAdd = bonusMealEnergy ? 5 : 0;

  for (let startE = 0; startE < energyRows; startE++) {
    const rowOffset = startE * LUT_INFLOW_STEPS;
    for (let h = 0; h < LUT_INFLOW_STEPS; h++) {
      const stepInflow = ((h - LUT_NEG_OFFSET) * 0.5) / steps;
      let e = startE;
      let totalSpd = 0.0;
      for (let s = 0; s < steps; s++) {
        if (s === 8 || s === 40 || s === 72) {
          const mealGain = (e >= 81 ? 1 : (e >= 61 ? 2 : (e >= 41 ? 3 : (e >= 21 ? 4 : 5)))) + bonusAdd;
          e = Math.min(150, e + mealGain);
        }
        let spd = 1.0;
        if (e >= 80) spd = 2.2222;
        else if (e >= 60) spd = 1.92;
        else if (e >= 40) spd = 1.72;
        totalSpd += spd;
        e = Math.min(150, Math.max(0, e + stepInflow - 1.0));
      }
      speedLUT[rowOffset + h] = totalSpd / steps;
      bedtimeLUT[rowOffset + h] = Math.round(e);
    }
  }

  const out = { speedLUT, bedtimeLUT, inflowSteps: LUT_INFLOW_STEPS, negOffset: LUT_NEG_OFFSET };
  _fullEnergyLUTCache.set(key, out);
  return out;
}

/**
 * Helper to serialize category recipes cleanly for both main thread & worker.
 */
export function getCategoryRecipesForWeekly(category = 'ALL', recipesOverride = null) {
  const allRecipes = Array.isArray(recipesOverride)
    ? recipesOverride
    : ((typeof globalThis !== 'undefined' && Array.isArray(globalThis.RECIPES_DATA))
      ? globalThis.RECIPES_DATA
      : ((typeof window !== 'undefined' && Array.isArray(window.RECIPES_DATA)) ? window.RECIPES_DATA : []));
  const catLower = (category || 'ALL').toLowerCase();
  const list = (catLower === 'all')
    ? allRecipes
    : allRecipes.filter(r => (r.category || '').toLowerCase().startsWith(catLower.slice(0, 4)));

  return list.map(r => {
    const reqIndices = [];
    const reqCounts = [];
    const ingReq = new Array(NUM_INGREDIENTS).fill(0);
    let potSize = 0;
    for (const [ingName, qty] of Object.entries(r.ingredients || {})) {
      const idx = INGREDIENT_INDEX_MAP[ingName];
      if (idx !== undefined && qty > 0) {
        reqIndices.push(idx);
        reqCounts.push(qty);
        ingReq[idx] = qty;
        potSize += qty;
      }
    }
    return {
      name: r.name,
      category: r.category,
      maxPower: getRecipeEffectivePower(r) || r.basePower || 0,
      basePower: r.basePower || 0,
      potSize,
      reqIndices,
      reqCounts,
      ingReq
    };
  }).sort((a, b) => b.maxPower - a.maxPower);
}

/**
 * Counts how many Pokemon in dayB were NOT present in dayA (0..5).
 */
export function countSwapsBetweenDays(dayA, dayB) {
  let shared = 0;
  for (let i = 0; i < 5; i++) {
    const idB = dayB[i];
    if (idB === dayA[0] || idB === dayA[1] || idB === dayA[2] || idB === dayA[3] || idB === dayA[4]) {
      shared++;
    }
  }
  return 5 - shared;
}

/**
 * Computes Box-Realistic Auto-Suggest Sunday Night Prep.
 * Inspects the user's actual eligible Box (at active Benchmark Level) to guarantee
 * 100% of suggested ingredients are farmable via unlocked slots A/B/C, deterministic Draw, or Plus Slot A.
 */
export function computeBoxRealisticSundayPrep(eligiblePool, catRecipes, envOptions = {}, bagCapacity = 700, targetRecipeName = '') {
  const cap = Math.max(100, Math.min(1000, Math.round(Number(bagCapacity) || 700)));
  const initialBag = new Int32Array(NUM_INGREDIENTS);
  if (!Array.isArray(eligiblePool) || eligiblePool.length === 0) {
    return { initialBag, shoppingList: [], farmableMask: new Uint8Array(NUM_INGREDIENTS), targetRecipeNames: [], totalItems: 0, bagCapacity: cap };
  }

  const matrix = buildCandidateMatrix(eligiblePool, envOptions);
  const fData = matrix.floatBuffer;
  const iData = matrix.intBuffer;
  const N = matrix.candidateCount;

  const farmableMask = new Uint8Array(NUM_INGREDIENTS);
  const bestFarmer = new Array(NUM_INGREDIENTS).fill(null);

  for (let i = 0; i < N; i++) {
    const fOff = i * FLOAT_STRIDE;
    const iOff = i * INT_STRIDE;
    const mon = eligiblePool[i];
    const helpsPerDay = fData[fOff + 0] * 2.0; // Realistic ~2.0x speed daily estimate
    const procsPerDay = helpsPerDay * fData[fOff + 8];
    const dCount = iData[iOff + 13];
    const isPlus = iData[iOff + 4] === SKILL_CODE.PLUS;
    const plusSlotA = iData[iOff + 10];

    for (let k = 0; k < NUM_INGREDIENTS; k++) {
      let dailyQty = helpsPerDay * fData[fOff + 24 + k];
      for (let d = 0; d < dCount; d++) {
        if (iData[iOff + 14 + d] === k) {
          dailyQty += procsPerDay * fData[fOff + 44 + d];
        }
      }
      if (isPlus && plusSlotA === k && fData[fOff + 77] > 0) {
        dailyQty += procsPerDay * fData[fOff + 77];
      }
      if (dailyQty > 0.05) {
        farmableMask[k] = 1;
        if (!bestFarmer[k] || dailyQty > bestFarmer[k].dailyQty) {
          bestFarmer[k] = {
            mon,
            name: mon.Nickname || mon.Pokemon,
            species: mon.Pokemon,
            dailyQty: Math.round(dailyQty * 10) / 10
          };
        }
      }
    }
  }

  // Pick top 100%-farmable category recipes (preferring locked targetRecipe if farmable)
  const recipes = Array.isArray(catRecipes) && catRecipes.length > 0
    ? catRecipes
    : getCategoryRecipesForWeekly(envOptions.category || 'ALL');
  const maxSunPot = Math.max(87, Math.round((envOptions.basePotSize || 87) * (envOptions.isGoodCamp ? 1.5 : 1.0) * 2.0));

  const farmableRecipes = recipes.filter(r =>
    r.reqIndices.length > 0 &&
    r.potSize <= maxSunPot &&
    r.reqIndices.every(idx => farmableMask[idx] === 1)
  );
  // Prefer recipes whose required ingredients are realistically farmable (>= 12/d best farmer)
  const realisticRecipes = farmableRecipes.filter(r =>
    r.reqIndices.every(idx => (bestFarmer[idx]?.dailyQty || 0) >= 12)
  );
  const candidateRecipes = realisticRecipes.length > 0 ? realisticRecipes : farmableRecipes;

  let chosenRecipes = [];
  if (targetRecipeName) {
    const locked = farmableRecipes.find(r => r.name === targetRecipeName);
    if (locked) chosenRecipes.push(locked);
  }
  for (let i = 0; i < candidateRecipes.length && chosenRecipes.length < 2; i++) {
    if (!chosenRecipes.includes(candidateRecipes[i])) {
      chosenRecipes.push(candidateRecipes[i]);
    }
  }

  const roleMap = new Array(NUM_INGREDIENTS).fill('');
  let used = 0;

  if (chosenRecipes.length > 0) {
    // Stock ~65-72% of bag capacity with exact ratios for the top farmable recipes,
    // capped at <= 3.0 days of realistic pre-week farming per ingredient.
    const recipeBudget = Math.floor(cap * 0.72);
    const primary = chosenRecipes[0];
    const secondary = chosenRecipes[1] || null;
    const primaryMeals = Math.max(1, Math.min(6, Math.floor((recipeBudget * (secondary ? 0.68 : 1.0)) / Math.max(1, primary.potSize))));

    for (let r = 0; r < primary.reqIndices.length; r++) {
      const idx = primary.reqIndices[r];
      const maxThreeDay = Math.max(1, Math.floor((bestFarmer[idx]?.dailyQty || 0) * 3.0));
      const want = Math.min(primary.reqCounts[r] * primaryMeals, maxThreeDay);
      const add = Math.min(cap - used, Math.max(0, want - initialBag[idx]));
      if (add > 0) {
        initialBag[idx] += add;
        used += add;
        roleMap[idx] = `Core (${primary.name})`;
      }
    }

    if (secondary && used < recipeBudget) {
      const secMeals = Math.max(1, Math.min(4, Math.floor((recipeBudget - used) / Math.max(1, secondary.potSize))));
      for (let r = 0; r < secondary.reqIndices.length; r++) {
        const idx = secondary.reqIndices[r];
        const maxThreeDay = Math.max(1, Math.floor((bestFarmer[idx]?.dailyQty || 0) * 3.0));
        const want = Math.min(initialBag[idx] + secondary.reqCounts[r] * secMeals, maxThreeDay);
        const add = Math.min(cap - used, Math.max(0, want - initialBag[idx]));
        if (add > 0) {
          initialBag[idx] += add;
          used += add;
          if (!roleMap[idx]) roleMap[idx] = `Backup (${secondary.name})`;
        }
      }
    }
  }

  // Fill remaining capacity up to bagCapacity with realistic High-Value Box-farmable filler ingredients:
  // Gate: bestFarmer.dailyQty >= 25/d (eliminates unrealistic ~5/d Slowpoke Tail stockpiles) and <= 2.5d cap per filler.
  let remaining = cap - used;
  if (remaining > 0) {
    let farmableFillers = SORTED_ING_INDICES.filter(idx => farmableMask[idx] === 1 && (bestFarmer[idx]?.dailyQty || 0) >= 25);
    if (farmableFillers.length === 0) {
      farmableFillers = SORTED_ING_INDICES.filter(idx => farmableMask[idx] === 1 && (bestFarmer[idx]?.dailyQty || 0) >= 12);
    }
    if (farmableFillers.length === 0) {
      farmableFillers = SORTED_ING_INDICES.filter(idx => farmableMask[idx] === 1);
    }
    if (farmableFillers.length > 0) {
      const maxFillers = Math.min(6, farmableFillers.length);
      for (let f = 0; f < maxFillers && remaining > 0; f++) {
        const idx = farmableFillers[f];
        const daily = bestFarmer[idx]?.dailyQty || 0;
        const maxFillerTotal = Math.max(1, Math.floor(daily * 2.5));
        const headroom = Math.max(0, maxFillerTotal - initialBag[idx]);
        if (headroom <= 0) continue;
        const share = Math.min(remaining, headroom);
        if (share > 0) {
          initialBag[idx] += share;
          used += share;
          remaining -= share;
          if (!roleMap[idx]) roleMap[idx] = 'High-Value Filler';
        }
      }
    }
  }

  let totalItems = 0;
  const shoppingList = [];
  for (let k = 0; k < NUM_INGREDIENTS; k++) {
    if (initialBag[k] > 0) {
      totalItems += initialBag[k];
      const bf = bestFarmer[k];
      const bfDaily = bf ? bf.dailyQty : 0;
      shoppingList.push({
        ingIdx: k,
        name: CANONICAL_INGREDIENTS[k],
        qty: initialBag[k],
        baseVal: INGREDIENT_BASE_VALS[k],
        role: roleMap[k] || 'Stockpile',
        bestFarmerName: bf ? bf.name : 'Box Producer',
        bestFarmerSpecies: bf ? bf.species : '',
        bestFarmerDaily: bfDaily,
        prepDays: bfDaily > 0 ? Number((initialBag[k] / bfDaily).toFixed(1)) : 0
      });
    }
  }
  shoppingList.sort((a, b) => b.qty - a.qty || b.baseVal - a.baseVal);

  return {
    initialBag,
    shoppingList,
    farmableMask,
    targetRecipeNames: chosenRecipes.map(r => r.name),
    totalItems,
    bagCapacity: cap
  };
}

/**
 * Helper to solve a single day's 3 meals against a shared persistent bag,
 * supporting separate per-meal pot caps (for Sunday Breakfast Sat-Carry Pot +200),
 * smart Mon-Sat ingredient reservation, and strict pot-capped random Magnet filler.
 */
function solveDayMealsFromBag(
  bag,
  recipeTable,
  mealCaps,
  randomFillerQty,
  sortedIngIndices,
  ingBase,
  isSunday,
  reserveRatio,
  reserveMask,
  bagCapacity,
  targetRecipeIdx,
  targetMinCooks,
  detailed = false
) {
  const { R, recipePowers: maxPower, recipePots: potSize, recipeSparseCount, recipeSparseIdx, recipeSparseQty } = recipeTable;
  // Sort meal caps descending so largest recipe goes into largest meal (Sunday Breakfast with Sat-carry pot!)
  const cap0 = mealCaps[0], cap1 = mealCaps[1], cap2 = mealCaps[2];
  const maxSingleCap = Math.max(cap0, cap1, cap2);

  // Filter affordable recipes that fit in at least one meal cap and have positive bag stock for all required ingredients
  const candIds = [];
  for (let r = 0; r < R; r++) {
    if (potSize[r] > maxSingleCap) continue;
    const off = r * 6;
    const len = recipeSparseCount[r];
    let ok = len > 0;
    for (let j = 0; ok && j < len; j++) {
      if (bag[recipeSparseIdx[off + j]] < recipeSparseQty[off + j]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      candIds.push(r);
      if (candIds.length >= 14) break;
    }
  }

  if (targetRecipeIdx >= 0 && targetMinCooks > 0 && !candIds.includes(targetRecipeIdx)) {
    const off = targetRecipeIdx * 6;
    const len = recipeSparseCount[targetRecipeIdx];
    let ok = len > 0 && potSize[targetRecipeIdx] <= maxSingleCap;
    for (let j = 0; ok && j < len; j++) {
      if (bag[recipeSparseIdx[off + j]] < recipeSparseQty[off + j]) ok = false;
    }
    if (ok) candIds.push(targetRecipeIdx);
  }

  const K = candIds.length;
  // Sort meal cap indices descending: orderCaps[0] >= orderCaps[1] >= orderCaps[2]
  const capOrder = [0, 1, 2].sort((a, b) => mealCaps[b] - mealCaps[a]);
  const sCap0 = mealCaps[capOrder[0]];
  const sCap1 = mealCaps[capOrder[1]];
  const sCap2 = mealCaps[capOrder[2]];

  let bestScore = -1;
  let bestTriple = [-1, -1, -1];
  const usedQty = new Float64Array(NUM_INGREDIENTS);

  // Helper to evaluate a sorted triple of recipe indices (each -1 or recipe idx)
  const testTriple = (a, b, c) => {
    if (targetRecipeIdx >= 0 && targetMinCooks > 0) {
      let tCnt = 0;
      if (a === targetRecipeIdx) tCnt++;
      if (b === targetRecipeIdx) tCnt++;
      if (c === targetRecipeIdx) tCnt++;
      if (tCnt < targetMinCooks) return;
    }

    // Order the 3 recipes by potSize descending so largest pot fits largest meal cap
    let r0 = a, r1 = b, r2 = c;
    const p0 = r0 >= 0 ? potSize[r0] : 0;
    const p1 = r1 >= 0 ? potSize[r1] : 0;
    const p2 = r2 >= 0 ? potSize[r2] : 0;
    let rp0 = p0, rp1 = p1, rp2 = p2;
    if (rp0 < rp1) { const t = r0; r0 = r1; r1 = t; const tp = rp0; rp0 = rp1; rp1 = tp; }
    if (rp1 < rp2) { const t = r1; r1 = r2; r2 = t; const tp = rp1; rp1 = rp2; rp2 = tp; }
    if (rp0 < rp1) { const t = r0; r0 = r1; r1 = t; const tp = rp0; rp0 = rp1; rp1 = tp; }

    if (rp0 > sCap0 || rp1 > sCap1 || rp2 > sCap2) return;

    usedQty.fill(0);
    let rPow = 0;
    const arr = [r0, r1, r2];
    for (let m = 0; m < 3; m++) {
      const r = arr[m];
      if (r < 0) continue;
      rPow += maxPower[r];
      const off = r * 6;
      const len = recipeSparseCount[r];
      for (let j = 0; j < len; j++) {
        const ing = recipeSparseIdx[off + j];
        usedQty[ing] += recipeSparseQty[off + j];
        if (usedQty[ing] > bag[ing] + 1e-6) return;
      }
    }

    // Approximate filler contribution for triple ranking (respecting reservation on Mon-Sat)
    const remPot = (sCap0 - rp0) + (sCap1 - rp1) + (sCap2 - rp2);
    let fillPow = 0;
    if (remPot > 0) {
      let space = remPot;
      if (randomFillerQty > 0) {
        const takeRand = Math.min(space, randomFillerQty);
        fillPow += takeRand * RANDOM_FILLER_BASE_VAL;
        space -= takeRand;
      }
      if (space > 0) {
        if (isSunday || reserveRatio <= 0.01) {
          for (let si = 0; si < NUM_INGREDIENTS && space > 0; si++) {
            const k = sortedIngIndices[si];
            const avail = Math.floor(bag[k] - usedQty[k]);
            if (avail > 0) {
              const take = avail < space ? avail : space;
              fillPow += take * ingBase[k];
              space -= take;
            }
          }
        } else {
          // On Mon-Sat with reservation: only count low-priority excess ingredients as Mon-Sat filler
          // AND reward conserving high-value / recipe ingredients for Sunday (at small preservation weight)
          for (let si = NUM_INGREDIENTS - 1; si >= 0 && space > 0; si--) {
            const k = sortedIngIndices[si];
            if (reserveMask && reserveMask[k]) continue;
            const avail = Math.floor(bag[k] - usedQty[k]);
            if (avail > 0) {
              const take = avail < space ? avail : space;
              fillPow += take * ingBase[k];
              space -= take;
            }
          }
        }
      }
    }

    const totalVal = rPow + fillPow;
    if (totalVal > bestScore) {
      bestScore = totalVal;
      bestTriple = [r0, r1, r2];
    }
  };

  // Evaluate 0, 1, 2, 3 recipe combinations
  testTriple(-1, -1, -1);
  for (let a = 0; a < K; a++) {
    const ra = candIds[a];
    testTriple(ra, -1, -1);
    for (let b = a; b < K; b++) {
      const rb = candIds[b];
      testTriple(ra, rb, -1);
      for (let c = b; c < K; c++) {
        testTriple(ra, rb, candIds[c]);
      }
    }
  }

  if (bestScore < 0) {
    return { valid: false, mealPowers: [0, 0, 0], mealRecipes: [-1, -1, -1], potUsed: 0 };
  }

  // Assign chosen recipes to the actual Breakfast/Lunch/Dinner slots:
  // On Sunday (or whenever Breakfast has the highest cap / carried Tasty crit), put highest-power recipe in meal 0!
  const chosenR = [...bestTriple];
  // Sort chosen recipes descending by (potSize > cap check satisfied, then maxPower)
  const slotRecipes = [-1, -1, -1];
  for (let k = 0; k < 3; k++) {
    slotRecipes[capOrder[k]] = chosenR[k];
  }
  // If all caps are equal (typical Mon-Fri), ensure highest-power recipe is placed in slot 0 (Breakfast)
  if (cap0 === cap1 && cap1 === cap2) {
    slotRecipes.sort((x, y) => (y >= 0 ? maxPower[y] : 0) - (x >= 0 ? maxPower[x] : 0));
  }

  // Deduct recipe ingredients from persistent bag
  const mealPowers = [0, 0, 0];
  const mealRemPot = [0, 0, 0];
  let potUsed = 0;

  for (let m = 0; m < 3; m++) {
    const r = slotRecipes[m];
    if (r >= 0) {
      mealPowers[m] = maxPower[r];
      mealRemPot[m] = Math.max(0, mealCaps[m] - potSize[r]);
      potUsed += potSize[r];
      const off = r * 6;
      const len = recipeSparseCount[r];
      for (let j = 0; j < len; j++) {
        const ing = recipeSparseIdx[off + j];
        bag[ing] = Math.max(0, bag[ing] - recipeSparseQty[off + j]);
      }
    } else {
      mealRemPot[m] = mealCaps[m];
    }
  }

  // Fill remaining empty pot slots per meal (Breakfast -> Lunch -> Dinner so Sunday Breakfast gets highest fillers!)
  // Step 1: Spend strictly pot-capped random Magnet/Present/Bulk Up filler first (it cannot unlock recipes)
  let remRandom = randomFillerQty;
  for (let m = 0; m < 3 && remRandom > 0; m++) {
    if (mealRemPot[m] <= 0) continue;
    const take = Math.min(mealRemPot[m], remRandom);
    mealPowers[m] += take * RANDOM_FILLER_BASE_VAL;
    mealRemPot[m] -= take;
    potUsed += take;
    remRandom -= take;
  }

  // Step 2: Fill remaining empty pot slots from bag:
  // - On Sunday (or reserveRatio === 0): spend highest-value remaining ingredients freely!
  // - On Mon-Sat with reservation: keep reserved ingredients up to (bagCapacity * reserveRatio) for upcoming recipes & Sunday 2x pot,
  //   spending ONLY non-reserved / lowest-value excess ingredients (and any bag overflow above reserveCap).
  if (isSunday || reserveRatio <= 0.01) {
    for (let m = 0; m < 3; m++) {
      let space = mealRemPot[m];
      for (let si = 0; si < NUM_INGREDIENTS && space > 0; si++) {
        const k = sortedIngIndices[si];
        const avail = Math.floor(bag[k]);
        if (avail > 0) {
          const take = avail < space ? avail : space;
          bag[k] -= take;
          mealPowers[m] += take * ingBase[k];
          space -= take;
          potUsed += take;
        }
      }
      mealRemPot[m] = space;
    }
  } else {
    const targetReserveTotal = Math.floor(bagCapacity * reserveRatio);
    let curBagSum = 0;
    for (let k = 0; k < NUM_INGREDIENTS; k++) curBagSum += bag[k];

    // Spend non-reserved ingredients first (lowest value first), and only dip into reserved ingredients if bag > targetReserveTotal
    for (let m = 0; m < 3; m++) {
      let space = mealRemPot[m];
      // Pass 1: spend unreserved low-value ingredients when bag exceeds 55% of targetReserveTotal or unreserved
      for (let si = NUM_INGREDIENTS - 1; si >= 0 && space > 0; si--) {
        const k = sortedIngIndices[si];
        if (reserveMask && reserveMask[k]) continue;
        const avail = Math.floor(bag[k]);
        if (avail > 0) {
          const take = avail < space ? avail : space;
          bag[k] -= take;
          curBagSum -= take;
          mealPowers[m] += take * ingBase[k];
          space -= take;
          potUsed += take;
        }
      }
      // Pass 2: if bag still exceeds targetReserveTotal, bleed off lowest-value reserved items into pot instead of wasting to cap overflow
      if (space > 0 && curBagSum > targetReserveTotal) {
        let excess = Math.floor(curBagSum - targetReserveTotal);
        for (let si = NUM_INGREDIENTS - 1; si >= 0 && space > 0 && excess > 0; si--) {
          const k = sortedIngIndices[si];
          const avail = Math.floor(bag[k]);
          if (avail > 0) {
            const take = Math.min(avail, space, excess);
            bag[k] -= take;
            curBagSum -= take;
            excess -= take;
            mealPowers[m] += take * ingBase[k];
            space -= take;
            potUsed += take;
          }
        }
      }
      mealRemPot[m] = space;
    }
  }

  return {
    valid: true,
    mealPowers,
    mealRecipes: slotRecipes,
    potUsed
  };
}

/**
 * Exact 7-Day Sequential Weekly Schedule Simulator (Monday -> Sunday).
 * Enforces:
 *  1. Strict Persistent 7-Day Energy + Morning Swaps (+5% Box Sleep Recovery for benched mons)
 *  2. Auto-relaxation of enforceBedtimeEnergy (>=130%) on Sunday night
 *  3. Shared Ingredient Bag (<= bagCapacity) + Smart Mon-Sat Reservation
 *  4. Exact Markov Extra Tasty Crit Carry-Over (+70% cap, Mon-Sat 10%@2x -> Sun 30%@3x)
 *  5. Saturday Post-Dinner Pot Expansion Carry-Over into Sunday Breakfast (up to +200, zero double-counting)
 *  6. Persistent Weekly Psystrike Mago Berry Zone (+24% cap persists Wed-Sun even after Mewtwo swaps out)
 *  7. 1:1 Engine Parity on Helping Bonus, Helper Boost, Berry Burst, Draco Meteor, Heal Pulse, Eon Duo,
 *     Skill Copy, Plus/Minus, Bad Dreams, Disguise, Deterministic Draw vs Random Magnet filler, Dream Shards.
 */
export function simulateWeeklySchedule(dayTeams, ctx, detailed = false) {
  const {
    fData, iData, candidateCount,
    speedLUT, bedtimeLUT, inflowSteps, negOffset,
    recipeTable, recipeNames,
    weekdayBasePot, sundayBasePot,
    dishStrengthMult, areaBonusMult,
    sortedIngIndices, ingBase,
    enforceBedtimeEnergy, morningTriggerBank, forceMaxEnergy,
    eonHealPulseBoostTable, eonHealPulseBaseTable,
    bagCapacity = 700,
    initialBag = null,
    reserveRatio = 0.72,
    reserveMask = null,
    enableSatPotCarry = true,
    objective = 'total',
    targetRecipeIdx = -1,
    targetMinCooks = 0
  } = ctx;

  const maxHealBin = inflowSteps - 1;
  const dishBaseMult = dishStrengthMult * areaBonusMult;

  // Persistent weekly state
  const bag = new Float64Array(NUM_INGREDIENTS);
  if (initialBag) {
    let sumInit = 0;
    for (let k = 0; k < NUM_INGREDIENTS; k++) {
      const v = Math.max(0, Number(initialBag[k]) || 0);
      bag[k] = v;
      sumInit += v;
    }
    if (sumInit > bagCapacity) {
      let over = sumInit - bagCapacity;
      for (let si = NUM_INGREDIENTS - 1; si >= 0 && over > 0; si--) {
        const k = sortedIngIndices[si];
        const cut = Math.min(bag[k], over);
        bag[k] -= cut;
        over -= cut;
      }
    }
  }

  // Persistent per-Pokemon morning energy across Mon..Sun
  // Benched mons start rested at 100%; Monday's active 5 wake from Sunday night sleep together
  const monEnergy = new Float32Array(candidateCount);
  monEnergy.fill(100);
  {
    const monTeam = dayTeams[0];
    let monTeamERB = 0;
    for (let s = 0; s < 5; s++) monTeamERB += iData[monTeam[s] * INT_STRIDE + 2];
    for (let s = 0; s < 5; s++) {
      const mIdx = monTeam[s];
      const hasSelfERB = iData[mIdx * INT_STRIDE + 2] > 0;
      const nat = fData[mIdx * FLOAT_STRIDE + 64] || 1.0;
      monEnergy[mIdx] = hasSelfERB ? 105 : ((nat < 1.0 && monTeamERB === 0) ? 88 : 100);
    }
  }

  let carriedTastyBonus = 0.0; // Persistent Markov Extra Tasty Chance (+0.00 .. +0.70)
  let satCarryPot = 0;         // Saturday post-dinner pot carry-over into Sunday Breakfast (<= 200)
  let magoZonePct = 0.0;       // Persistent weekly Psystrike Mago Berry Zone (0 .. 24.0%)

  let totalWeeklyBerry = 0;
  let totalWeeklyMeal = 0;
  let totalWeeklySkill = 0;
  let totalWeeklyTastyCrit = 0;
  let totalWeeklyDreamShards = 0;
  let cumulativeDrowsyStr = 0;
  let totalSwaps = 0;
  let constraintPenalty = 0;

  const dayDetails = detailed ? new Array(7) : null;
  const activeFlag = new Uint8Array(candidateCount);

  for (let d = 0; d < 7; d++) {
    const team = dayTeams[d];
    const pSlots = [
      team[0] * INT_STRIDE, team[1] * INT_STRIDE, team[2] * INT_STRIDE,
      team[3] * INT_STRIDE, team[4] * INT_STRIDE
    ];
    const fSlots = [
      team[0] * FLOAT_STRIDE, team[1] * FLOAT_STRIDE, team[2] * FLOAT_STRIDE,
      team[3] * FLOAT_STRIDE, team[4] * FLOAT_STRIDE
    ];

    const sf0 = iData[pSlots[0]], sf1 = iData[pSlots[1]], sf2 = iData[pSlots[2]], sf3 = iData[pSlots[3]], sf4 = iData[pSlots[4]];
    if (!isLegalSpecialTeam(sf0, sf1, sf2, sf3, sf4)) return null;

    if (d > 0) totalSwaps += countSwapsBetweenDays(dayTeams[d - 1], team);

    const hbCount = iData[pSlots[0] + 1] + iData[pSlots[1] + 1] + iData[pSlots[2] + 1] + iData[pSlots[3] + 1] + iData[pSlots[4] + 1];
    const hbClamped = hbCount > 5 ? 5 : hbCount;
    const erbCount = iData[pSlots[0] + 2] + iData[pSlots[1] + 2] + iData[pSlots[2] + 2] + iData[pSlots[3] + 2] + iData[pSlots[4] + 2];
    const dsbCount = iData[pSlots[0] + 12] + iData[pSlots[1] + 12] + iData[pSlots[2] + 12] + iData[pSlots[3] + 12] + iData[pSlots[4] + 12];

    const hasLatios = (sf0 === 2 || sf1 === 2 || sf2 === 2 || sf3 === 2 || sf4 === 2);
    const hasLatias = (sf0 === 3 || sf1 === 3 || sf2 === 3 || sf3 === 3 || sf4 === 3);

    let pmCount = 0;
    for (let s = 0; s < 5; s++) {
      const sc = iData[pSlots[s] + 4];
      if (sc === 6 || sc === 7) pmCount++;
    }
    const hasPlusMinusSynergy = pmCount >= 2;

    // Pass 1: Energy inflow & morning trigger bank
    let totalTeamEnergyInjected = 0.0;
    let darkraiNonDarkDrain = 0.0;
    let healerCount = 0;
    let healerSum = 0.0;

    const p1TeamE = [0.0, 0.0, 0.0, 0.0, 0.0];
    let hasCopyOrNuzzle = false;
    for (let s = 0; s < 5; s++) {
      const pIdx = pSlots[s];
      const fIdx = fSlots[s];
      const sCode = iData[pIdx + 4];
      const p1Procs = fData[fIdx + 69 + hbClamped];
      const eVal = fData[fIdx + 10];
      if (sCode === 16 || sCode === 17 || sCode === 19) hasCopyOrNuzzle = true;
      if (sCode === 18) darkraiNonDarkDrain += (p1Procs * eVal);
      else if (sCode === 12 && eVal > 0) { totalTeamEnergyInjected += (p1Procs * eVal); p1TeamE[s] = eVal; }
      else if (sCode === 14) { totalTeamEnergyInjected += (p1Procs * eVal * 0.4); p1TeamE[s] = eVal * 0.4; }
      else if (sCode === 13 || sCode === 17 || (sCode === 7 && hasPlusMinusSynergy)) { totalTeamEnergyInjected += (p1Procs * eVal * 0.2); p1TeamE[s] = eVal * 0.2; }
      else if (fData[fIdx + 79] > 0) { totalTeamEnergyInjected += (p1Procs * fData[fIdx + 79]); p1TeamE[s] = fData[fIdx + 79]; }

      const hFlag = iData[pIdx + 9];
      if (hFlag === 1 || (hFlag === 2 && hasPlusMinusSynergy)) {
        healerCount++;
        healerSum += fData[fIdx + 75];
      }
    }
    if (hasCopyOrNuzzle) {
      for (let s = 0; s < 5; s++) {
        const pIdx = pSlots[s];
        const fIdx = fSlots[s];
        const sCode = iData[pIdx + 4];
        if (sCode !== 16 && sCode !== 17 && sCode !== 19) continue;
        const p1Procs = fData[fIdx + 69 + hbClamped];
        const cLvl = Math.min((sCode === 16 || sCode === 19) ? 7 : 6, Math.max(1, iData[pIdx + 5] || 6));
        const shRolls = sCode === 19 ? ([0, 1, 2, 2, 3, 4, 5, 6][cLvl] || 6) : cLvl;
        for (let t = 0; t < 5; t++) {
          if (t === s || p1TeamE[t] <= 0.0) continue;
          if (sCode === 16) {
            const tLvl = Math.max(1, iData[pSlots[t] + 5] || 6);
            totalTeamEnergyInjected += (p1Procs * 0.25) * (Math.min(6, cLvl) / tLvl) * p1TeamE[t];
          } else {
            const pT = Math.min(0.99, fData[fSlots[t] + 8]);
            totalTeamEnergyInjected += (p1Procs * 0.25) * (1.0 - Math.pow(1.0 - pT, shRolls)) * p1TeamE[t];
          }
        }
      }
    }

    const avgHealerEnergy = healerCount > 0 ? (healerSum / healerCount) : 18.0;
    const morningBankEnergy = (morningTriggerBank && healerCount > 0)
      ? ((healerCount >= 2 ? 2.0 : 1.0) * avgHealerEnergy)
      : 0.0;

    // Persistent energy lookup for Day d
    const startE = [0, 0, 0, 0, 0];
    const bedE = [0, 0, 0, 0, 0];
    const spdSlots = [1, 1, 1, 1, 1];
    let minBedtimeE = 150;

    for (let s = 0; s < 5; s++) {
      const mIdx = team[s];
      const pIdx = pSlots[s];
      const fIdx = fSlots[s];
      const sCode = iData[pIdx + 4];
      const nat = fData[fIdx + 64] || 1.0;

      const curStart = monEnergy[mIdx];
      startE[s] = Math.round(curStart);

      const selfE = (sCode === 15) ? (fData[fIdx + 69 + hbClamped] * fData[fIdx + 10]) : 0.0;
      const selfBank = (morningTriggerBank && sCode === 15) ? fData[fIdx + 10] : 0.0;
      const slotDrain = iData[pIdx + 8] === 0 ? darkraiNonDarkDrain : 0.0;

      const mInflow = (totalTeamEnergyInjected * nat) + (selfE * nat) - slotDrain;
      let hBin = Math.round(mInflow * 2.0) + negOffset;
      if (hBin < 0) hBin = 0;
      else if (hBin > maxHealBin) hBin = maxHealBin;

      let initE = Math.round(curStart + (morningTriggerBank ? ((morningBankEnergy * nat) + (selfBank * nat)) : 0));
      if (initE < 0) initE = 0;
      else if (initE > 150) initE = 150;

      const lutIdx = (initE * inflowSteps) + hBin;
      spdSlots[s] = forceMaxEnergy ? 2.2222 : speedLUT[lutIdx];
      bedE[s] = forceMaxEnergy ? 150 : bedtimeLUT[lutIdx];
      if (bedE[s] < minBedtimeE) minBedtimeE = bedE[s];
    }

    // Enforce bedtime >= 130% on Mon-Sat (d = 0..5); AUTOMATICALLY RELAX on Sunday (d = 6)!
    if (enforceBedtimeEnergy && d < 6 && minBedtimeE < 130) {
      constraintPenalty += (130 - minBedtimeE) * 50000;
    }

    // Pass 2: Production & cross-team synergies
    const helpsSlots = [0, 0, 0, 0, 0];
    const procsSlots = [0, 0, 0, 0, 0];
    const skillStrSlots = [0, 0, 0, 0, 0];
    let dayBerryStr = 0;
    let totalPotExp = 0;
    let dayTastyCrit = 0;
    let teamHelpSkillBaseSum = 0;
    let dayDreamShards = 0;

    for (let s = 0; s < 5; s++) {
      const fIdx = fSlots[s];
      helpsSlots[s] = fData[fIdx + hbClamped] * spdSlots[s];
      procsSlots[s] = helpsSlots[s] * fData[fIdx + 8];
      dayBerryStr += Math.floor(helpsSlots[s] * fData[fIdx + 6]);
      skillStrSlots[s] = procsSlots[s] * fData[fIdx + 9];
      totalPotExp += procsSlots[s] * fData[fIdx + 11];
      dayTastyCrit += procsSlots[s] * fData[fIdx + 12];
      teamHelpSkillBaseSum += fData[fIdx + 13];
      dayDreamShards += procsSlots[s] * fData[fIdx + 49];
    }
    const teamAvgSkillHelpVal = teamHelpSkillBaseSum * 0.2;

    // Persistent Weekly Psystrike (Mago Berry Zone) tracking:
    // Increases up to +24% when Mewtwo is fielded, and PERSISTS Wed-Sun even when Mewtwo is swapped out!
    const magoZoneStartPct = magoZonePct;
    let dayMagoZoneGain = 0.0;

    for (let slot = 0; slot < 5; slot++) {
      const pIdx = pSlots[slot];
      const fIdx = fSlots[slot];
      const sCode = iData[pIdx + 4];
      const procs = procsSlots[slot];

      if (sCode >= 1 && sCode <= 3) {
        const targetType = (sCode === 1 ? 0 : sCode === 2 ? 1 : 2);
        const seenSp = new Set();
        for (let t = 0; t < 5; t++) {
          if (iData[pSlots[t] + 3] === targetType) seenSp.add(iData[pSlots[t] + 7]);
        }
        const uniqueCount = Math.min(5, Math.max(1, seenSp.size));
        const sLvl = Math.min(6, Math.max(1, iData[pIdx + 5] || 6));
        skillStrSlots[slot] += procs * HELPER_BOOST_TBL[sLvl][uniqueCount - 1] * fData[fIdx + 66] * teamHelpSkillBaseSum;
      } else if (sCode === 4 || sCode === 5 || (sCode === 12 && fData[fIdx + 14] > 0)) {
        const selfTypeId = iData[pIdx + 3];
        const seenSp = new Set();
        for (let t = 0; t < 5; t++) {
          if (iData[pSlots[t] + 3] === selfTypeId) seenSp.add(iData[pSlots[t] + 7]);
        }
        const matchCount = Math.min(5, Math.max(1, seenSp.size));
        let selfCount = fData[fIdx + 14 + (matchCount - 1)];
        const memCount = fData[fIdx + 19 + (matchCount - 1)];
        if (sCode === 4 && hasLatias) selfCount += fData[fIdx + 76];
        const selfBerryStr = fData[fIdx + 7];
        const memBerrySum = (fData[fSlots[0] + 7] + fData[fSlots[1] + 7] + fData[fSlots[2] + 7] + fData[fSlots[3] + 7] + fData[fSlots[4] + 7]) - selfBerryStr;
        const isDisg = iData[pIdx + 11] === 1;
        const effBurstProcs = isDisg ? (procs + 2.0 * (1.0 - Math.pow(0.815, Math.max(0.0, procs)))) : procs;
        skillStrSlots[slot] += effBurstProcs * ((selfCount * selfBerryStr) + (memCount * memBerrySum));
      } else if (sCode === 14) {
        const sLvl = Math.min(6, Math.max(1, iData[pIdx + 5] || 6));
        const perTargetHelps = hasLatios ? eonHealPulseBoostTable[sLvl] : eonHealPulseBaseTable[sLvl];
        skillStrSlots[slot] += procs * (perTargetHelps * 2.0) * fData[fIdx + 66] * teamAvgSkillHelpVal;
      } else if (sCode === 8 || sCode === 19) {
        skillStrSlots[slot] += procs * (fData[fIdx + 65] || 10.0) * teamAvgSkillHelpVal;
      } else if (sCode === 11) {
        // Mewtwo direct strength; Mago Berry Zone ramp applied team-wide right below
        skillStrSlots[slot] += procs * fData[fIdx + 62];
        dayMagoZoneGain += procs * fData[fIdx + 63];
      }
    }

    // Multi-channel synergy pass for Mimic/Transform (16), Nuzzle (17) & Skillful Help S (19)
    const extraIngProcs = [0.0, 0.0, 0.0, 0.0, 0.0];
    for (let slot = 0; slot < 5; slot++) {
      const pIdx = pSlots[slot];
      const sCode = iData[pIdx + 4];
      if (sCode !== 16 && sCode !== 17 && sCode !== 19) continue;
      const procs = procsSlots[slot];
      if (procs <= 0.0) continue;
      const cLvl = Math.min((sCode === 16 || sCode === 19) ? 7 : 6, Math.max(1, iData[pIdx + 5] || ((sCode === 16 || sCode === 19) ? 7 : 6)));
      const actRolls = sCode === 19 ? ([0, 1, 2, 2, 3, 4, 5, 6][cLvl] || 6) : cLvl;
      for (let t = 0; t < 5; t++) {
        if (t === slot) continue;
        const tpIdx = pSlots[t];
        const tfIdx = fSlots[t];
        const tCode = iData[tpIdx + 4];
        let w = 0.0;
        if (sCode === 16) {
          if (tCode === 16) {
            skillStrSlots[slot] += procs * 0.25 * 2066.0;
            continue;
          }
          const tLvl = Math.max(1, iData[tpIdx + 5] || 6);
          const tMaxCap = (tCode === 12 || tCode === 14 || tCode === 17 || fData[tfIdx + 12] > 0.0) ? 6 : 7;
          const effCopyLvl = Math.min(tMaxCap, cLvl);
          w = procs * 0.25 * (effCopyLvl / tLvl);
        } else {
          const pTarget = Math.min(0.99, fData[tfIdx + 8]);
          w = procs * 0.25 * (1.0 - Math.pow(1.0 - pTarget, actRolls));
        }
        const tPerProcStr = procsSlots[t] > 0.001 ? (skillStrSlots[t] / procsSlots[t]) : fData[tfIdx + 68];
        skillStrSlots[slot] += w * tPerProcStr;
        dayTastyCrit += w * fData[tfIdx + 12];
        totalPotExp += w * fData[tfIdx + 11];
        dayDreamShards += w * fData[tfIdx + 49];
        extraIngProcs[t] += w;
      }
    }

    const nextMagoZonePct = Math.min(24.0, magoZonePct + dayMagoZoneGain);
    const effMagoZonePct = (magoZonePct + nextMagoZonePct) * 0.5;
    let magoZoneBonusStr = 0;
    if (effMagoZonePct > 0.001) {
      let teamMagoBerryStr = 0.0;
      for (let t = 0; t < 5; t++) {
        if (iData[pSlots[t] + 6] === 1) {
          teamMagoBerryStr += (helpsSlots[t] * fData[fSlots[t] + 6]);
        }
      }
      magoZoneBonusStr = Math.round(teamMagoBerryStr * (effMagoZonePct * 0.01));
    }
    magoZonePct = nextMagoZonePct;

    // Add Day d's direct + deterministic Draw + paired Plus Slot A ingredients to shared bag
    let randomFillerQty = 0.0;
    let bagTotal = 0.0;
    for (let k = 0; k < NUM_INGREDIENTS; k++) {
      const gained = (helpsSlots[0] * fData[fSlots[0] + 24 + k]) +
                     (helpsSlots[1] * fData[fSlots[1] + 24 + k]) +
                     (helpsSlots[2] * fData[fSlots[2] + 24 + k]) +
                     (helpsSlots[3] * fData[fSlots[3] + 24 + k]) +
                     (helpsSlots[4] * fData[fSlots[4] + 24 + k]);
      bag[k] += gained;
    }
    for (let slot = 0; slot < 5; slot++) {
      const pIdx = pSlots[slot];
      const fIdx = fSlots[slot];
      const procs = procsSlots[slot] + extraIngProcs[slot];
      const dCount = iData[pIdx + 13];
      for (let di = 0; di < dCount; di++) {
        const dIng = iData[pIdx + 14 + di];
        if (dIng >= 0 && dIng < NUM_INGREDIENTS) {
          bag[dIng] += procs * fData[fIdx + 44 + di];
        }
      }
      if (fData[fIdx + 48] > 0) {
        randomFillerQty += procs * fData[fIdx + 48];
      }
      if (hasPlusMinusSynergy && iData[pIdx + 4] === 6) {
        bag[iData[pIdx + 10]] += procs * fData[fIdx + 77];
      }
    }
    for (let k = 0; k < NUM_INGREDIENTS; k++) bagTotal += bag[k];
    if (bagTotal > bagCapacity) {
      // Trim excess above bagCapacity from lowest-value non-reserved items first, then lowest-value overall
      let over = bagTotal - bagCapacity;
      if (reserveMask) {
        for (let si = NUM_INGREDIENTS - 1; si >= 0 && over > 0; si--) {
          const k = sortedIngIndices[si];
          if (reserveMask[k]) continue;
          const cut = Math.min(bag[k], over);
          bag[k] -= cut;
          over -= cut;
        }
      }
      for (let si = NUM_INGREDIENTS - 1; si >= 0 && over > 0; si--) {
        const k = sortedIngIndices[si];
        const cut = Math.min(bag[k], over);
        bag[k] -= cut;
        over -= cut;
      }
    }

    // Compute Day d per-meal pot caps (with Saturday Post-Dinner Pot Pre-Stacking into Sunday Breakfast;
    // disabled in drowsy_frontload mode so Pot Expansion fires early in the week at 7x-2x instead of hoarding for 1x Sunday)
    const isSunday = (d === 6);
    const potExpTotal = Math.floor(totalPotExp);
    let potExpToday = potExpTotal;
    let satCarriedThisDay = 0;
    if (d === 5 && enableSatPotCarry && objective !== 'drowsy_frontload' && potExpTotal > 0) {
      // Final-third Saturday evening Pot Expansion carries into Sunday Breakfast (deducted from Saturday -> zero double-counting!)
      satCarriedThisDay = Math.min(200, Math.floor(potExpTotal * 0.33));
      satCarryPot = satCarriedThisDay;
      potExpToday = potExpTotal - satCarriedThisDay;
    }

    const basePot = isSunday ? sundayBasePot : weekdayBasePot;
    const perMealExp = Math.floor(potExpToday / 3);
    const remExp = potExpToday - (perMealExp * 3);
    const mealCaps = [
      basePot + perMealExp + (isSunday ? satCarryPot : 0),
      basePot + perMealExp,
      basePot + perMealExp + remExp
    ];

    const effReserveRatio = (objective === 'drowsy_frontload') ? 0.0 : reserveRatio;
    const mealSolve = solveDayMealsFromBag(
      bag, recipeTable, mealCaps, randomFillerQty,
      sortedIngIndices, ingBase,
      isSunday, effReserveRatio, reserveMask, bagCapacity,
      targetRecipeIdx, targetMinCooks, detailed
    );

    if (!mealSolve.valid) {
      if (targetRecipeIdx >= 0 && targetMinCooks > 0) {
        constraintPenalty += 500000;
      }
    }

    // Exact Markov Extra Tasty Crit Carry-Over across Breakfast, Lunch, Dinner (and Sat Dinner -> Sun Breakfast!)
    const dayBaseCrit = isSunday ? 0.30 : 0.10;
    const dayMaxCrit = isSunday ? 1.00 : 0.80;
    const dayCritGain = isSunday ? 2.0 : 1.0; // 3.0x on Sunday (+2.0x), 2.0x on Mon-Sat (+1.0x)
    const perMealTastyAdd = dayTastyCrit / 3.0;
    const tastyStartOfDay = carriedTastyBonus;

    let dayMealStr = 0;
    let dayTastyCritStr = 0;
    const mealCritProbs = detailed ? [0, 0, 0] : null;

    for (let m = 0; m < 3; m++) {
      carriedTastyBonus = Math.min(0.70, carriedTastyBonus + perMealTastyAdd);
      const pCrit = Math.min(dayMaxCrit, dayBaseCrit + carriedTastyBonus);
      const rawStr = (mealSolve.mealPowers[m] || 0) * dishBaseMult;
      const baseMealExpected = rawStr * (1.0 + (dayBaseCrit * dayCritGain));
      const skillCritExpected = rawStr * (Math.max(0.0, pCrit - dayBaseCrit) * dayCritGain);
      dayMealStr += baseMealExpected;
      dayTastyCritStr += skillCritExpected;
      if (mealCritProbs) mealCritProbs[m] = Math.round(pCrit * 1000) / 10;
      // Markov reset when crit hits: remaining expected carried bonus = carried * (1 - pCrit)
      carriedTastyBonus = carriedTastyBonus * (1.0 - pCrit);
    }

    dayMealStr = Math.floor(dayMealStr);
    dayTastyCritStr = Math.round(dayTastyCritStr);

    const daySkillStr =
      Math.floor(skillStrSlots[0]) + Math.floor(skillStrSlots[1]) + Math.floor(skillStrSlots[2]) +
      Math.floor(skillStrSlots[3]) + Math.floor(skillStrSlots[4]) +
      magoZoneBonusStr + dayTastyCritStr;

    const effDayDreamShards = Math.round(dayDreamShards + (dsbCount * 1500));
    const dayTotalStr = dayBerryStr + dayMealStr + daySkillStr;
    const dayWeight = 7 - d; // Mon=7x, Tue=6x, Wed=5x, Thu=4x, Fri=3x, Sat=2x, Sun=1x

    totalWeeklyBerry += dayBerryStr;
    totalWeeklyMeal += dayMealStr;
    totalWeeklySkill += daySkillStr;
    totalWeeklyTastyCrit += dayTastyCritStr;
    totalWeeklyDreamShards += effDayDreamShards;
    cumulativeDrowsyStr += dayTotalStr * dayWeight;

    // Overnight Sleep Recovery (Morning Swap Model):
    // Active 5 mons sleep together overnight; benched Box mons recover +5% Box Sleep Recovery (capped at 100%, never reducing >100%)
    if (d < 6) {
      activeFlag.fill(0);
      for (let s = 0; s < 5; s++) {
        const mIdx = team[s];
        activeFlag[mIdx] = 1;
        const hasSelfERB = iData[pSlots[s] + 2] > 0;
        const selfWakeCap = hasSelfERB ? 105 : 100;
        const nat = fData[fSlots[s] + 64] || 1.0;
        const sleepGain = 100.0 * nat * (1.0 + 0.14 * erbCount);
        monEnergy[mIdx] = Math.max(bedE[s], Math.min(selfWakeCap, Math.round(bedE[s] + sleepGain)));
      }
      for (let j = 0; j < candidateCount; j++) {
        if (activeFlag[j] === 0) {
          if (monEnergy[j] < 100) {
            monEnergy[j] = Math.min(100, monEnergy[j] + 5);
          }
        }
      }
    }

    if (detailed) {
      let endBagCount = 0;
      const topBagItems = [];
      for (let k = 0; k < NUM_INGREDIENTS; k++) {
        const q = Math.floor(bag[k]);
        endBagCount += q;
        if (q > 0) topBagItems.push({ ingIdx: k, name: CANONICAL_INGREDIENTS[k], qty: q, baseVal: ingBase[k] });
      }
      topBagItems.sort((a, b) => b.qty - a.qty || b.baseVal - a.baseVal);

      const mealsList = mealSolve.mealRecipes.map((rIdx, m) => ({
        slot: m === 0 ? 'Breakfast' : (m === 1 ? 'Lunch' : 'Dinner'),
        recipeIdx: rIdx,
        name: (rIdx >= 0 && recipeNames && recipeNames[rIdx]) ? recipeNames[rIdx] : 'Mixed Dish',
        potCap: mealCaps[m],
        critPct: mealCritProbs[m]
      }));

      dayDetails[d] = {
        dayIdx: d,
        dayKey: WEEK_DAYS[d].key,
        dayShort: WEEK_DAYS[d].short,
        dayLabel: WEEK_DAYS[d].label,
        isSunday,
        teamIndices: [...team],
        startEnergies: startE,
        bedtimeEnergies: bedE,
        minBedtimeEnergy: minBedtimeE,
        dailyHeal: Math.round(Math.max(0, totalTeamEnergyInjected)),
        berryStr: dayBerryStr,
        mealStr: dayMealStr,
        skillStr: daySkillStr,
        tastyCritStr: dayTastyCritStr,
        totalStr: dayTotalStr,
        drowsyWeight: dayWeight,
        drowsyContribution: dayTotalStr * dayWeight,
        dreamShards: effDayDreamShards,
        meals: mealsList,
        mealCaps,
        potUsed: Math.round(mealSolve.potUsed || 0),
        satCarryPotApplied: isSunday ? satCarryPot : 0,
        satCarryPotSaved: satCarriedThisDay,
        tastyStartPct: Math.round(tastyStartOfDay * 1000) / 10,
        tastyEndPct: Math.round(carriedTastyBonus * 1000) / 10,
        magoZoneStartPct: Math.round(magoZoneStartPct * 10) / 10,
        magoZoneEndPct: Math.round(magoZonePct * 10) / 10,
        magoZoneBonusStr,
        endBagCount,
        bagCapacity,
        topBagItems: topBagItems.slice(0, 6),
        swapsFromPrev: d > 0 ? countSwapsBetweenDays(dayTeams[d - 1], team) : 0
      };
    }
  }

  const totalWeeklyStr = totalWeeklyBerry + totalWeeklyMeal + totalWeeklySkill;
  let objScore = totalWeeklyStr;
  if (objective === 'drowsy_frontload') {
    objScore = cumulativeDrowsyStr;
  } else if (objective === 'cooking') {
    objScore = totalWeeklyMeal + totalWeeklyTastyCrit + (0.35 * (totalWeeklyBerry + Math.max(0, totalWeeklySkill - totalWeeklyTastyCrit)));
  } else if (objective === 'berry_skill') {
    objScore = totalWeeklyBerry + Math.max(0, totalWeeklySkill - totalWeeklyTastyCrit) + (0.25 * totalWeeklyMeal);
  } else if (objective === 'dream_shards') {
    objScore = (totalWeeklyDreamShards * 100) + (totalWeeklyStr * 0.02);
  }

  // Tiny tie-breaker favoring fewer unnecessary swaps when scores are identical
  const penalizedScore = objScore - constraintPenalty - (totalSwaps * 15);

  return {
    score: penalizedScore,
    rawObjScore: objScore,
    totalWeeklyStr,
    cumulativeDrowsyStr,
    totalWeeklyBerry,
    totalWeeklyMeal,
    totalWeeklySkill,
    totalWeeklyTastyCrit,
    totalWeeklyDreamShards,
    totalSwaps,
    feasible: constraintPenalty === 0,
    days: dayDetails
  };
}

/**
 * Checks whether a 7-day schedule obeys the active swap budget & per-day pin constraints.
 */
export function isLegalWeeklyTransition(dayTeams, swapMode, perDayPinIndices, globalPinIndices) {
  const preset = SWAP_BUDGET_PRESETS[swapMode] || SWAP_BUDGET_PRESETS.max_2;
  for (let d = 0; d < 7; d++) {
    const team = dayTeams[d];
    // Ensure 5 distinct indices
    for (let a = 0; a < 5; a++) {
      for (let b = a + 1; b < 5; b++) {
        if (team[a] === team[b]) return false;
      }
    }
    // Check global pins
    for (let p = 0; p < globalPinIndices.length; p++) {
      if (!team.includes(globalPinIndices[p])) return false;
    }
    // Check per-day pins
    const dPins = perDayPinIndices[d] || [];
    for (let p = 0; p < dPins.length; p++) {
      if (!team.includes(dPins[p])) return false;
    }
    // Check swap limit vs previous day
    if (d > 0) {
      if (swapMode === 'sunday_only') {
        if (d < 6) {
          // Allow only forced differences from explicit per-day pins if user set them
          const prevPins = perDayPinIndices[d - 1] || [];
          const curPins = perDayPinIndices[d] || [];
          const forcedMinSwaps = curPins.filter(x => !prevPins.includes(x)).length;
          if (countSwapsBetweenDays(dayTeams[d - 1], team) > forcedMinSwaps) return false;
        }
      } else if (preset.maxDailySwaps < 5) {
        const prevPins = perDayPinIndices[d - 1] || [];
        const curPins = perDayPinIndices[d] || [];
        const forcedMinSwaps = curPins.filter(x => !prevPins.includes(x)).length;
        const allowed = Math.max(preset.maxDailySwaps, forcedMinSwaps);
        if (countSwapsBetweenDays(dayTeams[d - 1], team) > allowed) return false;
      }
    }
  }
  return true;
}

/**
 * Builds a diverse Daily Role Palette (~30-45 strong legal 5-mon squads) from the candidate pool:
 * - Stage 1 Full-Box Discovery winners (Berry, Cooking, Mono-Type Legendary, Plus/Minus, Charge Carry, Dream Shard)
 * - Top Sunday Crit + Pot Burst squads (Dedenne/Cramorant + Magnezone/Flareon/Glaceon/Meowscarada)
 * - Top Mewtwo Psystrike Mago-Ramp squads (if Mewtwo owned)
 * - Top Category Recipe Ingredient Stockpiler squads
 */
function buildWeeklyRolePalette(pool, matrix, simCtx, globalPinIndices, perDayPinIndices, catRecipes) {
  const N = matrix.candidateCount;
  const fData = matrix.floatBuffer;
  const iData = matrix.intBuffer;
  const palette = [];
  const seenKey = new Set();

  const addTeam = (arr) => {
    if (!arr || arr.length !== 5) return;
    const uniq = Array.from(new Set(arr)).filter(idx => idx >= 0 && idx < N);
    if (uniq.length !== 5) return;
    const flags = uniq.map(i => iData[i * INT_STRIDE + 0]);
    if (!isLegalSpecialTeam(flags)) return;
    const sorted = [...uniq].sort((a, b) => a - b);
    const key = sorted.join(',');
    if (seenKey.has(key)) return;
    seenKey.add(key);
    palette.push(sorted);
  };

  // Helper to complete a partial seed into a legal 5-mon team respecting globalPinIndices
  const fillSeed = (seedArr, rankerFn) => {
    const team = [...globalPinIndices];
    for (const idx of seedArr) {
      if (team.length >= 5) break;
      if (idx < 0 || idx >= N || team.includes(idx)) continue;
      const flags = [...team.map(i => iData[i * INT_STRIDE + 0]), iData[idx * INT_STRIDE + 0]];
      if (isLegalSpecialTeam(flags)) team.push(idx);
    }
    if (team.length < 5) {
      const scored = [];
      for (let i = 0; i < N; i++) {
        if (team.includes(i)) continue;
        scored.push({ idx: i, val: rankerFn(i) });
      }
      scored.sort((a, b) => b.val - a.val);
      for (let j = 0; j < scored.length && team.length < 5; j++) {
        const idx = scored[j].idx;
        const flags = [...team.map(i => iData[i * INT_STRIDE + 0]), iData[idx * INT_STRIDE + 0]];
        if (isLegalSpecialTeam(flags)) team.push(idx);
      }
    }
    if (team.length === 5) addTeam(team);
    return team.length === 5 ? team : null;
  };

  // 1. Run Stage 1 Full-Box Discovery for Total, Cooking, Berry/Skill, and Dream Shards
  const baseObj = simCtx.objective || 'total';
  const objectivesToSeed = Array.from(new Set([baseObj, 'total', 'cooking', 'berry_skill']));
  const baseRanking = (i) => fData[i * FLOAT_STRIDE + 50];

  for (const obj of objectivesToSeed) {
    const disc = runFullBoxDiscovery(pool, {
      ...simCtx,
      objective: obj,
      pinnedIndices: globalPinIndices
    });
    if (disc && Array.isArray(disc.topTeams)) {
      for (const t of disc.topTeams.slice(0, 6)) {
        addTeam([t.p1, t.p2, t.p3, t.p4, t.p5]);
      }
    }
  }

  // 2. Specialized Weekly Role Squads:
  // (a) Top Tasty Crit + Pot Expansion (Sunday / Saturday-Prestack squad)
  const critList = [];
  const potList = [];
  const healerList = [];
  const mewtwoList = [];
  const magoList = [];

  for (let i = 0; i < N; i++) {
    const fOff = i * FLOAT_STRIDE;
    const iOff = i * INT_STRIDE;
    const maxP = fData[fOff + 0] * 2.2222 * fData[fOff + 8];
    if (fData[fOff + 12] > 0) critList.push({ idx: i, val: maxP * fData[fOff + 12] });
    if (fData[fOff + 11] > 0) potList.push({ idx: i, val: maxP * fData[fOff + 11] });
    if (iData[iOff + 9] >= 1) healerList.push({ idx: i, val: maxP * fData[fOff + 10] });
    if (iData[iOff + 4] === SKILL_CODE.PSYSTRIKE) mewtwoList.push({ idx: i, val: fData[fOff + 50] });
    if (iData[iOff + 6] === 1) magoList.push({ idx: i, val: fData[fOff + 0] * 2.2222 * fData[fOff + 6] });
  }
  critList.sort((a, b) => b.val - a.val);
  potList.sort((a, b) => b.val - a.val);
  healerList.sort((a, b) => b.val - a.val);
  magoList.sort((a, b) => b.val - a.val);

  const topHealer = healerList[0]?.idx;
  // Sunday Burst: Top Crit + Top Pot + Top Healer + Top Berry/Skill
  if (critList.length > 0 || potList.length > 0) {
    const sunSeed = [];
    if (topHealer !== undefined) sunSeed.push(topHealer);
    if (critList[0]) sunSeed.push(critList[0].idx);
    if (potList[0]) sunSeed.push(potList[0].idx);
    fillSeed(sunSeed, baseRanking);

    // Double Crit + Pot for Saturday/Sunday high-multiplier cook
    const dblCritSeed = [];
    if (topHealer !== undefined) dblCritSeed.push(topHealer);
    if (critList[0]) dblCritSeed.push(critList[0].idx);
    if (critList[1]) dblCritSeed.push(critList[1].idx);
    if (potList[0]) dblCritSeed.push(potList[0].idx);
    fillSeed(dblCritSeed, baseRanking);
  }

  // (b) Mewtwo Mago Zone Ramp squad (Mon-Tue) + Mago Carry squad (Wed-Sun)
  if (mewtwoList.length > 0) {
    const mwSeed = [mewtwoList[0].idx];
    if (topHealer !== undefined) mwSeed.push(topHealer);
    for (let m = 0; m < Math.min(3, magoList.length); m++) mwSeed.push(magoList[m].idx);
    fillSeed(mwSeed, baseRanking);

    // Post-Mewtwo Mago carry squad (without Mewtwo, reaping +24% Mago Zone!)
    const postMwSeed = [];
    if (topHealer !== undefined) postMwSeed.push(topHealer);
    for (let m = 0; m < Math.min(4, magoList.length); m++) {
      if (magoList[m].idx !== mewtwoList[0].idx) postMwSeed.push(magoList[m].idx);
    }
    fillSeed(postMwSeed, baseRanking);
  }

  // (c) Top-6 Recipe Stockpiler Squads (best farmer for each required ingredient of top category dishes)
  for (let r = 0; r < Math.min(6, catRecipes.length); r++) {
    const rec = catRecipes[r];
    const ingSeed = [];
    if (topHealer !== undefined) ingSeed.push(topHealer);
    for (const reqIdx of rec.reqIndices) {
      let bestI = -1, bestY = 0;
      for (let i = 0; i < N; i++) {
        if (ingSeed.includes(i) || globalPinIndices.includes(i)) continue;
        const fOff = i * FLOAT_STRIDE;
        const iOff = i * INT_STRIDE;
        const h = fData[fOff + 0] * 2.0;
        let y = h * fData[fOff + 24 + reqIdx];
        const dc = iData[iOff + 13];
        for (let di = 0; di < dc; di++) {
          if (iData[iOff + 14 + di] === reqIdx) y += h * fData[fOff + 8] * fData[fOff + 44 + di];
        }
        if (y > bestY) { bestY = y; bestI = i; }
      }
      if (bestI >= 0) ingSeed.push(bestI);
    }
    fillSeed(ingSeed, baseRanking);
  }

  // (d) Pure Healer + Top 4 Raw Carries (recovery / stamina day)
  if (healerList.length > 0) {
    fillSeed([healerList[0].idx], baseRanking);
    if (healerList.length > 1) fillSeed([healerList[1].idx], baseRanking);
  }
  // (e) Pure 5-Carry (no healer — Sunday burn-down squad since Sunday bedtime is relaxed!)
  fillSeed([], baseRanking);

  // Ensure every per-day pinned combination has at least one valid palette team
  for (let d = 0; d < 7; d++) {
    const dPins = perDayPinIndices[d] || [];
    if (dPins.length > 0) {
      fillSeed(dPins, baseRanking);
    }
  }

  return palette;
}

/**
 * Projects an arbitrary 7-day schedule onto the exact feasible region for pins + swap budget + Special legality.
 */
function repairDayTeam(baseTeam, prevTeam, mustInclude, maxSwaps, N, iData, fData) {
  const team = [];
  for (const idx of mustInclude) {
    if (idx >= 0 && idx < N && !team.includes(idx)) {
      const flags = [...team.map(i => iData[i * INT_STRIDE + 0]), iData[idx * INT_STRIDE + 0]];
      if (isLegalSpecialTeam(flags)) team.push(idx);
    }
  }

  // Prefer keeping members from prevTeam first if swap budget is tight
  const preferred = [];
  if (prevTeam && maxSwaps < 5) {
    const keptFromPrev = baseTeam.filter(x => prevTeam.includes(x) && !team.includes(x));
    const newFromBase = baseTeam.filter(x => !prevTeam.includes(x) && !team.includes(x));
    const otherPrev = prevTeam.filter(x => !baseTeam.includes(x) && !team.includes(x));
    // Must keep at least (5 - maxSwaps) members from prevTeam (modulo forced pins)
    const minKeep = Math.max(0, 5 - maxSwaps);
    const keepPool = [...keptFromPrev, ...otherPrev];
    for (const idx of keepPool) {
      if (team.length >= 5) break;
      const alreadyKept = team.filter(x => prevTeam.includes(x)).length;
      if (alreadyKept >= minKeep && !keptFromPrev.includes(idx)) break;
      const flags = [...team.map(i => iData[i * INT_STRIDE + 0]), iData[idx * INT_STRIDE + 0]];
      if (isLegalSpecialTeam(flags)) team.push(idx);
    }
    preferred.push(...newFromBase, ...otherPrev);
  } else {
    preferred.push(...baseTeam);
  }

  for (const idx of preferred) {
    if (team.length >= 5) break;
    if (team.includes(idx)) continue;
    const flags = [...team.map(i => iData[i * INT_STRIDE + 0]), iData[idx * INT_STRIDE + 0]];
    if (isLegalSpecialTeam(flags)) team.push(idx);
  }

  // Fallback fill from highest upper-bound candidates if still < 5
  for (let i = 0; i < N && team.length < 5; i++) {
    if (team.includes(i)) continue;
    if (prevTeam && maxSwaps < 5) {
      const wouldSwaps = [...team, i].filter(x => !prevTeam.includes(x)).length;
      if (wouldSwaps > maxSwaps) continue;
    }
    const flags = [...team.map(x => iData[x * INT_STRIDE + 0]), iData[i * INT_STRIDE + 0]];
    if (isLegalSpecialTeam(flags)) team.push(i);
  }
  for (let i = 0; i < N && team.length < 5; i++) {
    if (team.includes(i)) continue;
    const flags = [...team.map(x => iData[x * INT_STRIDE + 0]), iData[i * INT_STRIDE + 0]];
    if (isLegalSpecialTeam(flags)) team.push(i);
  }
  return team;
}

/**
 * Deterministic fast PRNG (Mulberry32) so multi-start worker seeds are reproducible & evenly spread.
 */
function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Core Multi-Start Simulated Annealing + Coordinate Descent Weekly Optimizer.
 * Runs synchronously (also invoked in parallel time-sliced chunks / Web Workers).
 */
export function runWeeklySearchCore(simCtx, palette, options = {}) {
  const {
    swapBudgetMode = 'max_2',
    globalPinIndices = [],
    perDayPinIndices = [[], [], [], [], [], [], []],
    iterations = 3500,
    seed = 1337,
    onTick = null,
    shouldAbort = null
  } = options;

  const N = simCtx.candidateCount;
  const iData = simCtx.iData;
  const fData = simCtx.fData;
  const rng = createRng(seed);
  const preset = SWAP_BUDGET_PRESETS[swapBudgetMode] || SWAP_BUDGET_PRESETS.max_2;

  const mustByDay = WEEK_DAYS.map(d => Array.from(new Set([...globalPinIndices, ...(perDayPinIndices[d.idx] || [])])));

  const makeRepairedSchedule = (rawDays) => {
    const out = new Array(7);
    for (let d = 0; d < 7; d++) {
      let maxSwaps = 5;
      if (d > 0) {
        if (swapBudgetMode === 'sunday_only') maxSwaps = (d < 6) ? 0 : 5;
        else maxSwaps = preset.maxDailySwaps;
        const forced = (perDayPinIndices[d] || []).filter(x => !(perDayPinIndices[d - 1] || []).includes(x)).length;
        maxSwaps = Math.max(maxSwaps, forced);
      }
      out[d] = repairDayTeam(rawDays[d], d > 0 ? out[d - 1] : null, mustByDay[d], maxSwaps, N, iData, fData);
    }
    return out;
  };

  // 1. Evaluate all Palette teams as Static 7-Day Baselines (same 5 mons Mon-Sun, respecting global pins)
  let bestStaticTeam = null;
  let bestStaticEval = null;
  let bestSchedule = null;
  let bestEval = null;
  let bestReserveRatio = simCtx.reserveRatio;
  let evaluatedCount = 0;

  const isFrontLoad = simCtx.objective === 'drowsy_frontload';
  const reserveChoices = isFrontLoad ? [0.0, 0.25, 0.45] : [0.0, 0.55, 0.72, 0.85];
  const initReserves = isFrontLoad ? [0.0] : [0.0, 0.72];

  for (let p = 0; p < palette.length; p++) {
    const base = palette[p];
    const staticDays = makeRepairedSchedule([base, base, base, base, base, base, base]);
    for (const rr of initReserves) {
      const ev = simulateWeeklySchedule(staticDays, { ...simCtx, reserveRatio: rr }, false);
      evaluatedCount++;
      if (!ev) continue;
      // Only treat strictly identical Mon-Sun as true static baseline when no conflicting per-day pins exist
      const isTrulyStatic = staticDays.every((dt, idx) => idx === 0 || countSwapsBetweenDays(staticDays[0], dt) === 0);
      if (isTrulyStatic && (!bestStaticEval || ev.score > bestStaticEval.score)) {
        bestStaticEval = ev;
        bestStaticTeam = staticDays.map(x => [...x]);
      }
      if (!bestEval || ev.score > bestEval.score) {
        bestEval = ev;
        bestSchedule = staticDays.map(x => [...x]);
        bestReserveRatio = rr;
      }
    }
  }

  // Also test Core + Sunday Swap combinations (or Mon-Wed Front-Load Burst + Thu-Sun Sustain in drowsy_frontload mode) right away!
  const topPalCount = Math.min(palette.length, 12);
  for (let a = 0; a < Math.min(topPalCount, 8); a++) {
    for (let b = 0; b < topPalCount; b++) {
      if (a === b) continue;
      const raw = isFrontLoad
        ? [palette[a], palette[a], palette[a], palette[b], palette[b], palette[b], palette[b]]
        : [palette[a], palette[a], palette[a], palette[a], palette[a], palette[a], palette[b]];
      const sched = makeRepairedSchedule(raw);
      const seedRR = isFrontLoad ? 0.0 : 0.72;
      const ev = simulateWeeklySchedule(sched, { ...simCtx, reserveRatio: seedRR }, false);
      evaluatedCount++;
      if (ev && (!bestEval || ev.score > bestEval.score)) {
        bestEval = ev;
        bestSchedule = sched.map(x => [...x]);
        bestReserveRatio = seedRR;
      }
    }
  }

  if (!bestSchedule) {
    const fallback = makeRepairedSchedule(new Array(7).fill([0, 1, 2, 3, 4]));
    bestSchedule = fallback;
    bestEval = simulateWeeklySchedule(fallback, simCtx, false);
    bestStaticTeam = fallback;
    bestStaticEval = bestEval;
  }
  if (!bestStaticTeam) {
    bestStaticTeam = bestSchedule.map(x => [...x]);
    bestStaticEval = bestEval;
  }

  // 2. Multi-Start Simulated Annealing across 4 move operators
  let curSchedule = bestSchedule.map(x => [...x]);
  let curReserve = bestReserveRatio;
  let curEval = bestEval;
  const startTemp = Math.max(15000, Math.abs(bestEval.rawObjScore || bestEval.totalWeeklyStr || 500000) * 0.035);

  for (let iter = 0; iter < iterations; iter++) {
    if (shouldAbort && shouldAbort()) break;
    const progress = iter / Math.max(1, iterations);
    const temp = startTemp * Math.pow(0.015, progress);

    // Periodic restart from bestSchedule to intensify around global optimum
    if (iter > 0 && iter % Math.max(400, Math.floor(iterations / 4)) === 0) {
      curSchedule = bestSchedule.map(x => [...x]);
      curReserve = bestReserveRatio;
      curEval = bestEval;
    }

    const cand = curSchedule.map(x => [...x]);
    let candReserve = curReserve;
    const opRoll = rng();

    if (opRoll < 0.56) {
      // Operator 1: Single-Slot Swap on Day d (or Mon-Sat core if sunday_only)
      const d = (swapBudgetMode === 'sunday_only')
        ? (rng() < 0.45 ? 6 : 0)
        : Math.floor(rng() * 7);
      const slot = Math.floor(rng() * 5);
      const replacement = Math.floor(rng() * N);
      if (swapBudgetMode === 'sunday_only' && d === 0) {
        for (let wd = 0; wd < 6; wd++) cand[wd][slot] = replacement;
      } else {
        cand[d][slot] = replacement;
      }
    } else if (opRoll < 0.78 && palette.length > 1) {
      // Operator 2: Whole-Day (or Multi-Day Block) Palette Swap
      const pIdx = Math.floor(rng() * palette.length);
      const palTeam = palette[pIdx];
      if (swapBudgetMode === 'sunday_only') {
        if (rng() < 0.5) {
          cand[6] = [...palTeam];
        } else {
          for (let wd = 0; wd < 6; wd++) cand[wd] = [...palTeam];
        }
      } else {
        const dStart = Math.floor(rng() * 7);
        const blockLen = 1 + Math.floor(rng() * Math.min(3, 7 - dStart));
        for (let dd = dStart; dd < dStart + blockLen; dd++) {
          cand[dd] = [...palTeam];
        }
      }
    } else if (opRoll < 0.93) {
      // Operator 3: Multi-Day Consistent Member Propagation (swap 1 member across a contiguous 2-4 day span)
      const dStart = (swapBudgetMode === 'sunday_only') ? 0 : Math.floor(rng() * 6);
      const dEnd = (swapBudgetMode === 'sunday_only') ? 5 : Math.min(6, dStart + 1 + Math.floor(rng() * 3));
      const oldMon = cand[dStart][Math.floor(rng() * 5)];
      const newMon = Math.floor(rng() * N);
      for (let dd = dStart; dd <= dEnd; dd++) {
        const pos = cand[dd].indexOf(oldMon);
        if (pos >= 0) cand[dd][pos] = newMon;
      }
    } else {
      // Operator 4: Tune Mon-Sat Reserve Ratio (0.0 vs 0.55 vs 0.72 vs 0.85)
      candReserve = reserveChoices[Math.floor(rng() * reserveChoices.length)];
    }

    const repaired = makeRepairedSchedule(cand);
    if (!isLegalWeeklyTransition(repaired, swapBudgetMode, perDayPinIndices, globalPinIndices)) continue;
    if (options.roleCapFlags && globalPinIndices.length === 0) {
      let overCapped = false;
      for (let d = 0; d < 7; d++) {
        if (mustByDay[d].length === 0 && isRoleStackCapped(repaired[d], options.roleCapFlags)) {
          overCapped = true;
          break;
        }
      }
      if (overCapped) continue;
    }

    const ev = simulateWeeklySchedule(repaired, { ...simCtx, reserveRatio: candReserve }, false);
    evaluatedCount++;
    if (!ev) continue;

    const delta = ev.score - curEval.score;
    if (delta >= 0 || rng() < Math.exp(delta / Math.max(1, temp))) {
      curSchedule = repaired;
      curReserve = candReserve;
      curEval = ev;
      if (ev.score > bestEval.score) {
        bestSchedule = repaired.map(x => [...x]);
        bestReserveRatio = candReserve;
        bestEval = ev;
      }
    }

    if (onTick && (iter % 180 === 0)) {
      onTick({ iter, iterations, evaluatedCount, bestEval, bestStaticEval });
    }
  }

  // 3. Final Greedy 1-Swap Coordinate Descent Polish across all 7 days x 5 slots x full candidate pool
  const polishCap = Math.min(N, 65);
  let improved = true;
  let polishPasses = 0;
  while (improved && polishPasses < 2) {
    improved = false;
    polishPasses++;
    const daysToPolish = (swapBudgetMode === 'sunday_only') ? [0, 6] : [0, 1, 2, 3, 4, 5, 6];
    for (const d of daysToPolish) {
      if (shouldAbort && shouldAbort()) break;
      for (let slot = 0; slot < 5; slot++) {
        const curMon = bestSchedule[d][slot];
        if (mustByDay[d].includes(curMon)) continue;
        for (let c = 0; c < polishCap; c++) {
          if (bestSchedule[d].includes(c)) continue;
          const cand = bestSchedule.map(x => [...x]);
          if (swapBudgetMode === 'sunday_only' && d === 0) {
            for (let wd = 0; wd < 6; wd++) cand[wd][slot] = c;
          } else {
            cand[d][slot] = c;
          }
          if (!isLegalWeeklyTransition(cand, swapBudgetMode, perDayPinIndices, globalPinIndices)) continue;
          const ev = simulateWeeklySchedule(cand, { ...simCtx, reserveRatio: bestReserveRatio }, false);
          evaluatedCount++;
          if (ev && ev.score > bestEval.score) {
            bestSchedule = cand;
            bestEval = ev;
            improved = true;
          }
        }
      }
    }
  }

  // 4. Final Polish on Static Baseline too so comparison is strictly fair (never comparing against a weak static team!)
  if (bestStaticTeam && bestStaticEval) {
    for (let slot = 0; slot < 5; slot++) {
      const curMon = bestStaticTeam[0][slot];
      if (globalPinIndices.includes(curMon)) continue;
      for (let c = 0; c < polishCap; c++) {
        if (bestStaticTeam[0].includes(c)) continue;
        const t0 = [...bestStaticTeam[0]];
        t0[slot] = c;
        if (!isLegalSpecialTeam(t0.map(i => iData[i * INT_STRIDE + 0]))) continue;
        const staticCand = [t0, t0, t0, t0, t0, t0, t0];
        const ev = simulateWeeklySchedule(staticCand, { ...simCtx, reserveRatio: bestReserveRatio }, false);
        evaluatedCount++;
        if (ev && ev.score > bestStaticEval.score) {
          bestStaticTeam = staticCand;
          bestStaticEval = ev;
        }
      }
    }
  }

  return {
    bestSchedule,
    bestReserveRatio,
    bestEval,
    bestStaticTeam,
    bestStaticEval,
    evaluatedCount
  };
}

// Active abort flag for Weekly Swap Optimizer
let _weeklyRunning = false;
let _weeklyAbort = false;

export function getIsWeeklyOptimizerRunning() {
  return _weeklyRunning;
}

export function stopWeeklyOptimizer() {
  _weeklyAbort = true;
  _weeklyRunning = false;
}

/**
 * Formats a detailed weekly simulation result with full Pokemon objects, IN/OUT swap diffs,
 * static baseline delta, and optional Box-Realistic Sunday Prep delta.
 */
function hydrateWeeklyResult({
  simDetail,
  staticDetail,
  noPrepDetail,
  prepInfo,
  pool,
  swapBudgetMode,
  reserveRatio,
  objective,
  evaluatedCount,
  durationMs,
  settings
}) {
  const uniqueIds = new Set();
  const days = (simDetail.days || []).map((day, dIdx) => {
    const members = day.teamIndices.map(idx => pool[idx]);
    members.forEach(m => { if (m) uniqueIds.add(m.id); });

    const prevMembers = dIdx > 0 ? simDetail.days[dIdx - 1].teamIndices.map(idx => pool[idx]) : [];
    const prevIds = new Set(prevMembers.map(m => m?.id));
    const curIds = new Set(members.map(m => m?.id));

    const swappedInIds = dIdx > 0 ? members.filter(m => m && !prevIds.has(m.id)).map(m => m.id) : [];
    const swappedOutMons = dIdx > 0 ? prevMembers.filter(m => m && !curIds.has(m.id)) : [];

    return {
      ...day,
      members,
      swappedInIds,
      swappedOutMons,
      settings
    };
  });

  const staticWeeklyStr = staticDetail ? staticDetail.totalWeeklyStr : simDetail.totalWeeklyStr;
  const gainVsStaticStr = simDetail.totalWeeklyStr - staticWeeklyStr;
  const gainVsStaticPct = staticWeeklyStr > 0 ? (gainVsStaticStr / staticWeeklyStr) * 100 : 0;

  const cumulativeDrowsyStr = simDetail.cumulativeDrowsyStr || 0;
  const staticDrowsyStr = staticDetail ? (staticDetail.cumulativeDrowsyStr || 0) : cumulativeDrowsyStr;
  const gainVsStaticDrowsyStr = cumulativeDrowsyStr - staticDrowsyStr;
  const gainVsStaticDrowsyPct = staticDrowsyStr > 0 ? (gainVsStaticDrowsyStr / staticDrowsyStr) * 100 : 0;

  const noPrepWeeklyStr = noPrepDetail ? noPrepDetail.totalWeeklyStr : null;
  const prepGainStr = (noPrepWeeklyStr !== null) ? (simDetail.totalWeeklyStr - noPrepWeeklyStr) : 0;
  const prepGainPct = (noPrepWeeklyStr !== null && noPrepWeeklyStr > 0) ? (prepGainStr / noPrepWeeklyStr) * 100 : 0;

  const noPrepDrowsyStr = noPrepDetail ? (noPrepDetail.cumulativeDrowsyStr || 0) : null;
  const prepGainDrowsyStr = (noPrepDrowsyStr !== null) ? (cumulativeDrowsyStr - noPrepDrowsyStr) : 0;
  const prepGainDrowsyPct = (noPrepDrowsyStr !== null && noPrepDrowsyStr > 0) ? (prepGainDrowsyStr / noPrepDrowsyStr) * 100 : 0;

  return {
    totalWeeklyStr: simDetail.totalWeeklyStr,
    cumulativeDrowsyStr,
    totalWeeklyBerry: simDetail.totalWeeklyBerry,
    totalWeeklyMeal: simDetail.totalWeeklyMeal,
    totalWeeklySkill: simDetail.totalWeeklySkill,
    totalWeeklyTastyCrit: simDetail.totalWeeklyTastyCrit,
    totalWeeklyDreamShards: simDetail.totalWeeklyDreamShards,
    totalSwaps: simDetail.totalSwaps,
    uniqueMonsCount: uniqueIds.size,
    feasible: simDetail.feasible,
    reserveRatio,
    swapBudgetMode,
    objective,
    days,
    staticBaseline: staticDetail ? {
      totalWeeklyStr: staticDetail.totalWeeklyStr,
      cumulativeDrowsyStr: staticDetail.cumulativeDrowsyStr || 0,
      totalWeeklyBerry: staticDetail.totalWeeklyBerry,
      totalWeeklyMeal: staticDetail.totalWeeklyMeal,
      totalWeeklySkill: staticDetail.totalWeeklySkill,
      members: staticDetail.days?.[0]?.teamIndices.map(idx => pool[idx]) || []
    } : null,
    gainVsStaticStr,
    gainVsStaticPct,
    gainVsStaticDrowsyStr,
    gainVsStaticDrowsyPct,
    prepInfo: prepInfo || null,
    noPrepWeeklyStr,
    prepGainStr,
    prepGainPct,
    noPrepDrowsyStr,
    prepGainDrowsyStr,
    prepGainDrowsyPct,
    evaluatedCount,
    durationMs,
    settings
  };
}

/**
 * Main Entry Point: Runs the 7-Day Weekly Swap Optimizer asynchronously in non-blocking
 * multi-start chunks so the browser UI remains responsive with live progress streaming.
 */
export async function runWeeklySwapOptimizer(params = {}, callbacks = {}) {
  const {
    candidates = [],
    island = 'Greengrass Isle',
    category = 'ALL',
    pinnedMonIds = [],
    perDayPins = {}, // { 0: [id], 6: [id], ... }
    excludedMonIds = [],
    favoriteBerries = ['Grepa', 'Leppa', 'Oran'],
    areaBonus = 0,
    expertBonus = 'none',
    expertSettings = null,
    eventConfig = null,
    isGoodCamp = false,
    isMaxSkillInvestment = false,
    benchmarkLevel = getBenchmarkLevel(),
    enforceBedtimeEnergy = false,
    morningTriggerBank = false,
    forceMaxEnergy = false,
    basePotSize = 87,
    bagCapacity = 700,
    initialBagObj = null, // { 'Fancy Apple': 40, ... }
    autoSuggestPrep = false,
    swapBudgetMode = 'max_2',
    objective = 'total',
    targetRecipe = null, // { name, minCooksPerDay }
    speedPreset = 'balanced' // 'fast' | 'balanced' | 'deep'
  } = params;

  const { onProgress, onDone, onError } = callbacks;
  const startTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());

  _weeklyRunning = true;
  _weeklyAbort = false;

  try {
    const excludedSet = new Set(excludedMonIds || []);
    const eligiblePool = (candidates || []).filter(m => m && !excludedSet.has(m.id));
    if (eligiblePool.length < 5) {
      throw new Error('At least 5 non-excluded Pokémon are required for Weekly Optimization.');
    }

    const cookingMetrics = computeCookingEventMetrics(eventConfig, 'daily');
    const featIngIdx = cookingMetrics.featuredIngredient
      ? (INGREDIENT_INDEX_MAP[cookingMetrics.featuredIngredient] ?? -1)
      : -1;
    const featDishMult = (featIngIdx >= 0 && (cookingMetrics.featuredIngDishMult || 1.0) > 1.0)
      ? cookingMetrics.featuredIngDishMult
      : 1.0;
    const effIngBase = new Float64Array(INGREDIENT_BASE_VALS);
    if (featIngIdx >= 0 && featDishMult > 1.0) effIngBase[featIngIdx] *= featDishMult;
    const effSortedIngs = Array.from({ length: NUM_INGREDIENTS }, (_, idx) => idx).sort((a, b) => effIngBase[b] - effIngBase[a]);
    const catRecipesRaw = getCategoryRecipesForWeekly(category);
    const catRecipes = (featIngIdx >= 0 && featDishMult > 1.0)
      ? catRecipesRaw.map(r => (r.reqIndices && r.reqIndices.includes(featIngIdx)) ? { ...r, maxPower: (r.maxPower || 0) * featDishMult } : r).sort((a, b) => (b.maxPower || 0) - (a.maxPower || 0))
      : catRecipesRaw;
    const envOptions = {
      island,
      favoriteBerries,
      areaBonus,
      expertBonus,
      expertSettings,
      eventConfig,
      isGoodCamp,
      isMaxSkillInvestment,
      benchmarkLevel,
      basePotSize,
      category
    };

    // Optional Box-Realistic Sunday Night Prep (runs on 100% of eligiblePool)
    let prepInfo = null;
    const initialBag = new Int32Array(NUM_INGREDIENTS);
    if (autoSuggestPrep) {
      prepInfo = computeBoxRealisticSundayPrep(
        eligiblePool, catRecipes, envOptions, bagCapacity, targetRecipe?.name || ''
      );
      for (let k = 0; k < NUM_INGREDIENTS; k++) initialBag[k] = prepInfo.initialBag[k];
    } else if (initialBagObj && typeof initialBagObj === 'object') {
      for (const [ingName, qty] of Object.entries(initialBagObj)) {
        const idx = INGREDIENT_INDEX_MAP[ingName];
        if (idx !== undefined && qty > 0) initialBag[idx] = Math.round(Number(qty) || 0);
      }
    }

    // Collect every globally pinned & per-day pinned ID so they are 100% guaranteed in pool
    const allForcedPinIds = new Set(pinnedMonIds || []);
    for (let d = 0; d < 7; d++) {
      const arr = perDayPins[d] || perDayPins[String(d)] || [];
      arr.forEach(id => allForcedPinIds.add(id));
    }

    if (onProgress) {
      onProgress({
        stage: 'Building Daily Role Palette & Box Candidate Pool...',
        percent: 8,
        evaluated: 0,
        bestWeeklyStr: 0
      });
    }
    await new Promise(r => setTimeout(r, 0));

    // Select strong stratified candidate pool (preserving 100% of pinned + healers + crit + pot + Mewtwo + carries + ing farmers)
    const poolRes = selectGuaranteedCandidatePool(eligiblePool, catRecipes, {
      ...envOptions,
      pinnedMonIds: Array.from(allForcedPinIds),
      speedPreset: speedPreset === 'fast' ? 'fast' : (speedPreset === 'ultra' ? 'ultra' : (speedPreset === 'deep' ? 'deep' : 'balanced')),
      objective
    });
    const pool = poolRes.pool || eligiblePool;

    const matrix = buildCandidateMatrix(pool, envOptions);
    const recipeTable = buildSparseRecipeTable(catRecipes);
    const recipeNames = catRecipes.map(r => r.name);

    // Build smart reserveMask: ingredients used by top 6 category recipes + top 6 high-value ingredients (>= 150 base)
    const reserveMask = new Uint8Array(NUM_INGREDIENTS);
    for (let r = 0; r < Math.min(6, catRecipes.length); r++) {
      for (const ingIdx of catRecipes[r].reqIndices) reserveMask[ingIdx] = 1;
    }
    for (let k = 0; k < NUM_INGREDIENTS; k++) {
      if (INGREDIENT_BASE_VALS[k] >= 150) reserveMask[k] = 1;
    }

    // Resolve target recipe lock
    let targetRecipeIdx = -1;
    let targetMinCooks = 0;
    if (targetRecipe && targetRecipe.name) {
      targetRecipeIdx = catRecipes.findIndex(r => r.name === targetRecipe.name);
      targetMinCooks = Math.max(1, Math.min(3, Number(targetRecipe.minCooksPerDay) || 1));
    }

    // Cooking metrics (weekday & Sunday pots + event bonus meal energy) — cookingMetrics resolved above
    const clampedPot = Math.max(21, Math.min(87, Number(basePotSize) || 87));
    const campPotMult = isGoodCamp ? 1.5 : 1.0;
    const flatPot = Number(cookingMetrics.potFlatBonus) || 0;
    const weekdayBasePot = Math.round((clampedPot + flatPot) * campPotMult * (cookingMetrics.weekdayPotMult || 1.0));
    const sundayBasePot = Math.round((clampedPot + flatPot) * campPotMult * (cookingMetrics.sundayPotMult || 2.0));
    const areaBonusMult = 1 + ((Number(areaBonus) || 0) / 100);
    const dishStrengthMult = Number(cookingMetrics.dishStrengthMult) || 1.0;

    // Eon Duo Heal Pulse tables
    const healPulseSkill = MAIN_SKILLS_DB['Heal Pulse (Energizing Cheer S)'];
    const eonHealPulseBaseTable = [0, 1, 2, 2, 3, 4, 4];
    const eonHealPulseBoostTable = [0, 2, 3, 4, 5, 6, 7];
    if (healPulseSkill?.synergy_bonuses?.[0]?.extraHelpsByLevel) {
      for (let lv = 1; lv <= 6; lv++) {
        const b = healPulseSkill.synergy_bonuses[0].extraHelpsByLevel[String(lv)];
        if (b !== undefined) eonHealPulseBoostTable[lv] = Number(b);
      }
    }

    const fullLUT = buildFullEnergyLUT(!!cookingMetrics.bonusMealEnergy);
    const multiTierLUT = buildMultiTierEnergyTables(!!morningTriggerBank, !!cookingMetrics.bonusMealEnergy);

    const idToPoolIdx = new Map();
    pool.forEach((m, idx) => idToPoolIdx.set(m.id, idx));

    const globalPinIndices = (pinnedMonIds || []).map(id => idToPoolIdx.get(id)).filter(x => x !== undefined);
    const perDayPinIndices = WEEK_DAYS.map(d => {
      const ids = perDayPins[d.idx] || perDayPins[String(d.idx)] || [];
      return ids.map(id => idToPoolIdx.get(id)).filter(x => x !== undefined);
    });

    const simCtx = {
      fData: matrix.floatBuffer,
      iData: matrix.intBuffer,
      candidateCount: matrix.candidateCount,
      speedLUT: fullLUT.speedLUT,
      bedtimeLUT: fullLUT.bedtimeLUT,
      spdTable: multiTierLUT.speedTable,
      bedtimeTable: multiTierLUT.bedtimeEnergyTable,
      bankStride: multiTierLUT.bankStride,
      inflowSteps: fullLUT.inflowSteps,
      negOffset: fullLUT.negOffset,
      recipeTable,
      recipeNames,
      effectiveBasePot: weekdayBasePot,
      weekdayBasePot,
      sundayBasePot,
      dishStrengthMult,
      areaBonusMult,
      effectiveDishEvalMult: (cookingMetrics.dishEvalMult || 1.0) * areaBonusMult,
      critBonusMult: Math.max(0, (cookingMetrics.weekdayCritMult || 2.0) - 1.0),
      sortedIngIndices: effSortedIngs,
      ingBase: effIngBase,
      enforceBedtimeEnergy: !!enforceBedtimeEnergy,
      morningTriggerBank: !!morningTriggerBank,
      forceMaxEnergy: !!forceMaxEnergy,
      eonHealPulseBoostTable,
      eonHealPulseBaseTable,
      bagCapacity: Math.max(100, Math.min(1000, Math.round(Number(bagCapacity) || 700))),
      initialBag,
      reserveRatio: objective === 'drowsy_frontload' ? 0.0 : 0.72,
      reserveMask,
      enableSatPotCarry: objective !== 'drowsy_frontload',
      objective,
      targetRecipeIdx,
      targetMinCooks
    };

    // Build Role Palette
    const palette = buildWeeklyRolePalette(pool, matrix, simCtx, globalPinIndices, perDayPinIndices, catRecipes);

    // Multi-start time-sliced SA restarts (keeps UI 60fps responsive!)
    const numRestarts = speedPreset === 'fast' ? 3 : (speedPreset === 'ultra' ? 10 : (speedPreset === 'deep' ? 8 : 5));
    const iterPerRestart = speedPreset === 'fast' ? 1400 : (speedPreset === 'ultra' ? 4200 : (speedPreset === 'deep' ? 3400 : 2200));
    const roleCapFlags = (objective === 'total' || objective === 'drowsy_frontload' || objective === 'berry_skill' || objective === 'cooking')
      ? buildRoleCapFlags(matrix.floatBuffer, matrix.intBuffer, matrix.candidateCount, !!enforceBedtimeEnergy)
      : null;

    let globalBest = null;
    let totalEvaluated = 0;

    for (let r = 0; r < numRestarts; r++) {
      if (_weeklyAbort) break;
      const res = runWeeklySearchCore(simCtx, palette, {
        swapBudgetMode,
        globalPinIndices,
        perDayPinIndices,
        roleCapFlags,
        iterations: iterPerRestart,
        seed: 7919 + (r * 104729),
        shouldAbort: () => _weeklyAbort
      });
      totalEvaluated += res.evaluatedCount;

      if (!globalBest || res.bestEval.score > globalBest.bestEval.score) {
        globalBest = {
          bestSchedule: res.bestSchedule,
          bestReserveRatio: res.bestReserveRatio,
          bestEval: res.bestEval,
          bestStaticTeam: (!globalBest || res.bestStaticEval.score > globalBest.bestStaticEval.score)
            ? res.bestStaticTeam : globalBest.bestStaticTeam,
          bestStaticEval: (!globalBest || res.bestStaticEval.score > globalBest.bestStaticEval.score)
            ? res.bestStaticEval : globalBest.bestStaticEval
        };
      } else if (res.bestStaticEval && res.bestStaticEval.score > globalBest.bestStaticEval.score) {
        globalBest.bestStaticTeam = res.bestStaticTeam;
        globalBest.bestStaticEval = res.bestStaticEval;
      }

      if (onProgress) {
        const pct = Math.min(96, Math.round(12 + ((r + 1) / numRestarts) * 84));
        onProgress({
          stage: `Optimizing 7-Day Rotation (Pass ${r + 1}/${numRestarts})...`,
          percent: pct,
          evaluated: totalEvaluated,
          bestWeeklyStr: globalBest.bestEval.totalWeeklyStr,
          staticWeeklyStr: globalBest.bestStaticEval.totalWeeklyStr
        });
      }
      await new Promise(resolve => setTimeout(resolve, 0));
    }

    // v140 Full-Box 1-Swap Final Polish across 100% of eligiblePool (Mon-Sun unpinned slots)
    let activePool = pool;
    let activeSimCtx = simCtx;
    if (pool.length < eligiblePool.length && !_weeklyAbort && globalBest && globalBest.bestSchedule) {
      const fullMatrix = buildCandidateMatrix(eligiblePool, envOptions);
      const fullIdToIdx = new Map();
      eligiblePool.forEach((m, idx) => { if (m && m.id) fullIdToIdx.set(m.id, idx); });
      const poolToFull = pool.map(m => fullIdToIdx.get(m.id));
      if (poolToFull.every(x => x !== undefined)) {
        const fullGlobalPins = globalPinIndices.map(i => poolToFull[i]);
        const fullPerDayPins = {};
        for (let d = 0; d < 7; d++) {
          fullPerDayPins[d] = (perDayPinIndices[d] || []).map(i => poolToFull[i]);
        }
        const fullMustByDay = Array.from({ length: 7 }, (_, d) => Array.from(new Set([...fullGlobalPins, ...(fullPerDayPins[d] || [])])));
        const fullSimCtx = {
          ...simCtx,
          fData: fullMatrix.floatBuffer,
          iData: fullMatrix.intBuffer,
          N: fullMatrix.candidateCount
        };
        let curSched = globalBest.bestSchedule.map(dayT => dayT.map(i => poolToFull[i]));
        let curEval = simulateWeeklySchedule(curSched, { ...fullSimCtx, reserveRatio: globalBest.bestReserveRatio }, false);
        let fullImproved = false;
        const daysToPolish = (swapBudgetMode === 'sunday_only') ? [0, 6] : [0, 1, 2, 3, 4, 5, 6];
        for (const d of daysToPolish) {
          if (_weeklyAbort) break;
          for (let slot = 0; slot < 5; slot++) {
            const curMon = curSched[d][slot];
            if (fullMustByDay[d].includes(curMon)) continue;
            for (let c = 0; c < eligiblePool.length; c++) {
              if (curSched[d].includes(c)) continue;
              const cand = curSched.map(x => [...x]);
              if (swapBudgetMode === 'sunday_only' && d === 0) {
                for (let wd = 0; wd < 6; wd++) cand[wd][slot] = c;
              } else {
                cand[d][slot] = c;
              }
              if (!isLegalWeeklyTransition(cand, swapBudgetMode, fullPerDayPins, fullGlobalPins)) continue;
              const ev = simulateWeeklySchedule(cand, { ...fullSimCtx, reserveRatio: globalBest.bestReserveRatio }, false);
              totalEvaluated++;
              if (ev && curEval && ev.score > curEval.score + 1) {
                curSched = cand;
                curEval = ev;
                fullImproved = true;
              }
            }
          }
        }
        if (fullImproved && curEval) {
          globalBest.bestSchedule = curSched;
          globalBest.bestEval = curEval;
          globalBest.bestStaticTeam = globalBest.bestStaticTeam.map(dayT => dayT.map(i => poolToFull[i]));
          activePool = eligiblePool;
          activeSimCtx = fullSimCtx;
        }
      }
    }

    // Compute exact detailed 7-day breakdown for Winner, Static Baseline, and (if Prep enabled) Without-Prep Baseline
    const bestDetail = simulateWeeklySchedule(
      globalBest.bestSchedule,
      { ...activeSimCtx, reserveRatio: globalBest.bestReserveRatio },
      true
    );
    const staticDetail = simulateWeeklySchedule(
      globalBest.bestStaticTeam,
      { ...activeSimCtx, reserveRatio: globalBest.bestReserveRatio },
      true
    );

    let noPrepDetail = null;
    if (autoSuggestPrep && prepInfo && prepInfo.totalItems > 0) {
      const zeroBag = new Int32Array(NUM_INGREDIENTS);
      const noPrepSwap = simulateWeeklySchedule(
        globalBest.bestSchedule,
        { ...activeSimCtx, initialBag: zeroBag, reserveRatio: globalBest.bestReserveRatio },
        false
      );
      const noPrepStatic = simulateWeeklySchedule(
        globalBest.bestStaticTeam,
        { ...activeSimCtx, initialBag: zeroBag, reserveRatio: globalBest.bestReserveRatio },
        false
      );
      noPrepDetail = (noPrepStatic && (!noPrepSwap || noPrepStatic.totalWeeklyStr > noPrepSwap.totalWeeklyStr))
        ? noPrepStatic
        : noPrepSwap;
    }

    const durationMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime;
    const settings = {
      island,
      areaBonus,
      basePotSize: clampedPot,
      dishCategory: category,
      expertBonus,
      enforceBedtimeEnergy: !!enforceBedtimeEnergy,
      morningTriggerBank: !!morningTriggerBank,
      forceMaxEnergy: !!forceMaxEnergy
    };

    const hydrated = hydrateWeeklyResult({
      simDetail: bestDetail,
      staticDetail,
      noPrepDetail,
      prepInfo,
      pool: activePool,
      swapBudgetMode,
      reserveRatio: globalBest.bestReserveRatio,
      objective,
      evaluatedCount: totalEvaluated,
      durationMs,
      settings
    });

    _weeklyRunning = false;
    if (onDone) onDone(hydrated);
    return hydrated;
  } catch (err) {
    _weeklyRunning = false;
    if (onError) onError(err);
    else throw err;
    return null;
  }
}
