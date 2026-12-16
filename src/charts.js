// ============================================================================
// src/charts.js
// Live Production Infographics Engine (Berry Strength, Ingredient Count, Main Skill)
// Powered directly by calcProduction() with Base Species + My Box Overlay
// ============================================================================

import { calcProduction, INGREDIENT_BASE_STRENGTH, BERRY_INFO, isMonMinted, resolveEffectiveNature } from './calculator.js?v=253';
import { POKEMON_BASE_STATS, getPokemonStats, getMainSkillIconPath, getRemainingEvolutions } from './pokemonData.js?v=253';
import { normalizeEventConfig, createDefaultEventConfig } from './eventPlanner.js?v=253';
import { activeMealIngredients, getRecipeEffectivePower } from './state.js?v=253';

export const ISLAND_BERRY_GROUPS = [
  {
    island: 'Cyan Beach',
    shortName: 'Cyan',
    color: '#0284c7',
    bgTint: 'rgba(14, 165, 233, 0.08)',
    berries: ['Oran', 'Pamtre', 'Pecha']
  },
  {
    island: 'Taupe Hollow',
    shortName: 'Taupe',
    color: '#b45309',
    bgTint: 'rgba(217, 119, 6, 0.08)',
    berries: ['Figy', 'Leppa', 'Sitrus']
  },
  {
    island: 'Snowdrop Tundra',
    shortName: 'Snowdrop',
    color: '#475569',
    bgTint: 'rgba(100, 116, 139, 0.08)',
    berries: ['Wiki', 'Rawst', 'Persim']
  },
  {
    island: 'Lapis Lakeside',
    shortName: 'Lapis',
    color: '#15803d',
    bgTint: 'rgba(22, 163, 74, 0.08)',
    berries: ['Durin', 'Mago', 'Cheri']
  },
  {
    island: 'Old Gold Power Plant',
    shortName: 'OGPP',
    color: '#a16207',
    bgTint: 'rgba(234, 179, 8, 0.09)',
    berries: ['Belue', 'Grepa', 'Bluk']
  },
  {
    island: 'Amber Canyon',
    shortName: 'Amber',
    color: '#9333ea',
    bgTint: 'rgba(147, 51, 234, 0.08)',
    berries: ['Yache', 'Lum', 'Chesto']
  }
];

export const CHART_INGREDIENTS_ORDER = [
  'Fiery Herb',
  'Fancy Apple',
  'Warming Ginger',
  'Moomoo Milk',
  'Honey',
  'Bean Sausage',
  'Soft Potato',
  'Snoozy Tomato',
  'Greengrass Corn',
  'Fancy Egg',
  'Greengrass Soybeans',
  'Rousing Coffee',
  'Pure Oil',
  'Glossy Avocado',
  'Soothing Cacao',
  'Tasty Mushroom',
  'Large Leek',
  'Plump Pumpkin',
  'Snackable Nuts',
  'Slowpoke Tail'
];

export const BASE_BUILD_PRESETS = {
  neutral: { label: 'Neutral', nature: 'Hardy', subskills: [] },
  bfs: { label: '+BFS', nature: 'Hardy', subskills: [{ level: 10, name: 'Berry Finding S' }] },
  ifm: { label: '+IFM', nature: 'Hardy', subskills: [{ level: 10, name: 'Ingredient Finder M' }] },
  stm: { label: '+STM', nature: 'Hardy', subskills: [{ level: 10, name: 'Skill Trigger M' }] },
  hsm: { label: '+HSM', nature: 'Hardy', subskills: [{ level: 10, name: 'Helping Speed M' }] },
  bfs_hsm: { label: '+BFS +HSM', nature: 'Adamant', subskills: [{ level: 10, name: 'Berry Finding S' }, { level: 25, name: 'Helping Speed M' }] },
  ifm_hsm: { label: '+IFM +HSM', nature: 'Quiet', subskills: [{ level: 10, name: 'Ingredient Finder M' }, { level: 25, name: 'Helping Speed M' }] },
  stm_hsm: { label: '+STM +HSM', nature: 'Careful', subskills: [{ level: 10, name: 'Skill Trigger M' }, { level: 25, name: 'Helping Speed M' }] }
};

function getVal(obj, key) {
  if (!obj) return undefined;
  if (obj[key] !== undefined) return obj[key];
  const low = key.toLowerCase();
  for (const k of Object.keys(obj)) {
    if (k.toLowerCase() === low) return obj[k];
  }
  return undefined;
}

export function createDefaultChartsState() {
  return {
    chartType: 'total', // 'total' | 'berry' | 'ingredient' | 'mainskill'
    level: 60,
    referenceMode: 'base', // 'base' | 'optimal'
    preset: 'neutral', // 'neutral' | 'bfs' | 'ifm' | 'stm' | 'hsm' | 'bfs_hsm' | 'ifm_hsm' | 'stm_hsm'
    boxMode: 'overlay', // 'base' | 'overlay' | 'box_only'
    boxLevelMode: 'benchmark', // 'benchmark' | 'actual'
    stageScope: 'final', // 'final' | 'all'
    specialty: 'ALL', // 'ALL' | 'Berries' | 'Ingredients' | 'Skills' | 'All'
    ribbon2000h: false,
    favored2x: false,
    sneakySnacking: false,
    showNumbers: true,
    layoutMode: 'ranked', // 'ranked' (zero-overlap even spacing) | 'proportional' (relaxed numeric)
    topN: 8, // 8 | 12 | 0 (all)
    bestRecipeMatch: false, // Value each ingredient at highest-power matching recipe (using saved Recipe Levels)
    filterIngredients: [], // OR-matched ingredient names
    filterTypes: [], // OR-matched pokemon types
    filterSpecialties: [], // OR-matched specialties
    filterSkills: [], // OR-matched main skills
    filterSubskills: [], // OR-matched box subskills
    filterTags: [], // OR-matched box tags
    filterSkill: 'ALL',
    filterSubskill: 'ALL',
    energyMode: 'max', // 'max' | 'decay'
    goodCamp: false,
    maxSkillSeeds: false,
    useGlobalEvent: false,
    ingSpreadMode: 'top', // 'top' | 'aaa' | 'abb' | 'all'
    skillMetric: 'procs', // 'procs' | 'output'
    search: ''
  };
}

function formatCompactNum(val, decimals = 1) {
  const n = Number(val) || 0;
  if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return decimals === 0 ? String(Math.round(n)) : n.toFixed(decimals);
}

const OPTIMAL_SUBSKILL_POOL = [
  'Berry Finding S',
  'Helping Bonus',
  'Helping Speed M',
  'Helping Speed S',
  'Ingredient Finder M',
  'Ingredient Finder S',
  'Skill Trigger M',
  'Skill Trigger S'
];

const OPTIMAL_SUB_SHORT = {
  'Berry Finding S': 'BFS',
  'Helping Bonus': 'HB',
  'Helping Speed M': 'HSM',
  'Helping Speed S': 'HSS',
  'Ingredient Finder M': 'IFM',
  'Ingredient Finder S': 'IFS',
  'Skill Trigger M': 'STM',
  'Skill Trigger S': 'STS'
};

const OPTIMAL_NATURES_POOL = ['Adamant', 'Brave', 'Quiet', 'Careful', 'Sassy'];
const UNLOCK_LEVELS = [10, 25, 50, 70, 80];
const dynamicOptimalCache = new Map();

export function buildBestRecipeMealMap() {
  const recipes = (typeof window !== 'undefined' && Array.isArray(window.RECIPES_DATA)) ? window.RECIPES_DATA : [];
  const map = {};
  recipes.forEach(recipe => {
    const ings = recipe?.ingredients || {};
    let totalIngStr = 0;
    Object.entries(ings).forEach(([name, count]) => {
      totalIngStr += (Number(count) || 0) * (INGREDIENT_BASE_STRENGTH[name] || 90);
    });
    const effPower = Number(getRecipeEffectivePower(recipe)) || Number(recipe.basePower) || 0;
    const rawMult = (totalIngStr > 0 && effPower > 0) ? (effPower / totalIngStr) : 1;
    const mult = Number.isFinite(rawMult) ? rawMult : 1;
    Object.entries(ings).forEach(([ing, count]) => {
      const cnt = Number(count) || 0;
      if (cnt <= 0) return;
      if (!map[ing] || mult > map[ing].multiplier || (mult === map[ing].multiplier && effPower > map[ing].recipePower)) {
        map[ing] = { target: 999, multiplier: mult, recipeName: recipe.name, recipePower: effPower };
      }
    });
  });
  return map;
}

export function resolveChartMealMap(opts) {
  if (opts?.bestRecipeMatch) {
    return buildBestRecipeMealMap();
  }
  return activeMealIngredients || {};
}

function getMealMapSig(mealMap, bestRecipeMatch) {
  if (bestRecipeMatch) return 'best_recipe';
  const keys = Object.keys(mealMap || {}).sort();
  if (keys.length === 0) return 'none';
  return keys.map(k => `${k}:${Number(mealMap[k]?.multiplier || 1).toFixed(2)}:${Math.round(mealMap[k]?.target || 0)}`).join(',');
}

function pickBestPowerIng(optsList, fallbackName) {
  if (!Array.isArray(optsList) || optsList.length === 0) return fallbackName;
  let best = optsList[0];
  let bestScore = -1;
  optsList.forEach(o => {
    const score = (INGREDIENT_BASE_STRENGTH[o.name] || 90) * (Number(o.count) || 1);
    if (score > bestScore) {
      bestScore = score;
      best = o;
    }
  });
  return best?.name || fallbackName;
}

/**
 * Dynamically solves the true optimal (Nature + Unlocked Subskills) build for any species
 * at the active Benchmark Level & chart objective using calcProduction() directly.
 */
function solveDynamicOptimalBuild(stats, opts, isoEvent, ingA, ingB, ingC, favBerries, sleepHrs, targetIng = null, mealMap = {}) {
  const maxSkill = !!(opts.maxSkillSeeds || opts.chartType === 'total' || opts.chartType === 'mainskill');
  const mealSig = getMealMapSig(mealMap, opts.bestRecipeMatch);
  const cacheKey = [
    stats.name, opts.level, opts.chartType, opts.skillMetric, opts.sneakySnacking ? 1 : 0,
    favBerries.length ? 1 : 0, opts.goodCamp ? 1 : 0, opts.energyMode, maxSkill ? 1 : 0,
    sleepHrs, ingA, ingB, ingC, targetIng || '', mealSig
  ].join('|');
  if (dynamicOptimalCache.has(cacheKey)) {
    return dynamicOptimalCache.get(cacheKey);
  }

  const unlockedLvls = UNLOCK_LEVELS.filter(l => l <= (opts.level || 60));
  const evoCount = Math.max(0, (stats.evo_stage || 1) - 1);

  const scoreProd = (prod) => {
    if (!prod || prod.error) return -1;
    if (opts.chartType === 'berry' || opts.chartType === 'total') {
      return computeBerryDisplayValue(prod, opts).val;
    }
    if (opts.chartType === 'ingredient' && targetIng) {
      let c = Number(prod.ingYields?.[targetIng] || 0);
      if (Array.isArray(prod.skillYields)) {
        prod.skillYields.forEach(sy => {
          if (Array.isArray(sy.pool) && sy.pool.includes(targetIng) && Number.isFinite(sy.drawShare)) {
            c += sy.drawShare;
          }
        });
      }
      return c;
    }
    if (opts.chartType === 'mainskill') {
      if (opts.skillMetric === 'output') {
        const s = Number(prod.dailySkillStrength || 0);
        if (s > 0) return s;
        return Array.isArray(prod.skillYields) && prod.skillYields[0] ? Number(prod.skillYields[0].dailyYield || 0) : 0;
      }
      return Number(prod.expectedSkills || 0);
    }
    return Number(prod.totalStrength || 0);
  };

  const evalBuild = (nature, chosenNames) => {
    const subs = chosenNames.map((nm, i) => ({ level: unlockedLvls[i] || 80, name: nm }));
    const prod = calcProduction(
      stats.name, opts.level, nature, subs,
      ingB, ingC, evoCount, 0,
      favBerries, 0, maxSkill, mealMap || {}, null, isoEvent, null, ingA, sleepHrs
    );
    return { score: scoreProd(prod), prod };
  };

  // Pass 1: Greedy subskill selection under neutral-ish speed nature (Brave has 0 prod penalty)
  let chosen = [];
  for (let slot = 0; slot < unlockedLvls.length; slot++) {
    let bestName = null;
    let bestScore = -1;
    for (const cand of OPTIMAL_SUBSKILL_POOL) {
      if (chosen.includes(cand)) continue;
      const { score } = evalBuild('Brave', [...chosen, cand]);
      if (score > bestScore) {
        bestScore = score;
        bestName = cand;
      }
    }
    if (bestName) chosen.push(bestName);
  }

  // Pass 2: Sweep all 5 production-optimal natures
  let bestNature = 'Brave';
  let bestEval = evalBuild(bestNature, chosen);
  for (const nat of OPTIMAL_NATURES_POOL) {
    if (nat === bestNature) continue;
    const ev = evalBuild(nat, chosen);
    if (ev.score > bestEval.score) {
      bestNature = nat;
      bestEval = ev;
    }
  }

  // Pass 3: 1-swap polish under winning nature (catches synergies like Adamant + BFS vs Quiet + IFM)
  let improved = true;
  let guard = 0;
  while (improved && guard < 2) {
    improved = false;
    guard++;
    for (let i = 0; i < chosen.length; i++) {
      for (const cand of OPTIMAL_SUBSKILL_POOL) {
        if (chosen.includes(cand)) continue;
        const next = [...chosen];
        next[i] = cand;
        const ev = evalBuild(bestNature, next);
        if (ev.score > bestEval.score + 1e-6) {
          chosen = next;
          bestEval = ev;
          improved = true;
        }
      }
    }
    // Re-check nature if subskills shifted
    if (improved) {
      for (const nat of OPTIMAL_NATURES_POOL) {
        const ev = evalBuild(nat, chosen);
        if (ev.score > bestEval.score + 1e-6) {
          bestNature = nat;
          bestEval = ev;
        }
      }
    }
  }

  const subskills = chosen.map((nm, i) => ({ level: unlockedLvls[i] || 80, name: nm }));
  const shortCodes = chosen.map(nm => OPTIMAL_SUB_SHORT[nm] || nm).join('/');
  const result = {
    label: `Optimal (${bestNature} • ${shortCodes})`,
    nature: bestNature,
    subskills,
    maxSkill,
    prod: bestEval.prod
  };
  dynamicOptimalCache.set(cacheKey, result);
  return result;
}

function getBuildForSpecies(stats, opts) {
  const p = BASE_BUILD_PRESETS[opts.preset] || BASE_BUILD_PRESETS.neutral;
  return { label: p.label, nature: p.nature, subskills: p.subskills, maxSkill: false };
}

function computeSpreadCode(ingA, ingB, ingC) {
  const bCode = ingB === ingA ? 'A' : 'B';
  const cCode = ingC === ingA ? 'A' : (ingC === ingB ? bCode : 'C');
  return `A${bCode}${cCode}`;
}

function computeBerryDisplayValue(prod, opts) {
  const rawBerryStr = Number(prod.dailyBerryStrength || 0);
  const rawBerries = Number(prod.totalBerries || 0);
  const helpsPerDay = Number(prod.helpsPerDay || 0);
  const berryPerHelp = Number(prod.berryPerHelp || 1);

  let effBerryStr = rawBerryStr;
  let effBerries = rawBerries;
  let sneakyGainPct = 0;

  if (opts.chartType === 'berry' && opts.sneakySnacking && rawBerries > 0 && helpsPerDay > 0) {
    const singleBerryStr = rawBerryStr / rawBerries;
    const sneakyBerries = helpsPerDay * berryPerHelp;
    effBerries = sneakyBerries;
    effBerryStr = Math.round(sneakyBerries * singleBerryStr);
    sneakyGainPct = rawBerryStr > 0 ? Math.round(((effBerryStr - rawBerryStr) / rawBerryStr) * 100) : 0;
  }

  const val = opts.chartType === 'total'
    ? Math.round(prod.totalStrength || 0)
    : effBerryStr;
  return { val, effBerryStr, effBerries, sneakyGainPct };
}

function buildIsolatedEventConfig(opts, globalEventConfig) {
  const baseCfg = (opts.useGlobalEvent && globalEventConfig)
    ? normalizeEventConfig(globalEventConfig)
    : createDefaultEventConfig();
  return {
    ...baseCfg,
    _period: 'daily',
    isGoodCamp: !!opts.goodCamp,
    _energyMode: opts.energyMode === 'decay' ? 'decay' : 'max',
    _overrideEnergyFactor: opts.energyMode === 'decay' ? undefined : 2.2222222222222223
  };
}

function getActiveRefKinds(opts) {
  if (opts.referenceMode === 'both') return ['base', 'optimal'];
  if (opts.referenceMode === 'optimal') return ['optimal'];
  return ['base'];
}

function getBuildForKind(stats, opts, refKind) {
  return getBuildForSpecies(stats, { ...opts, referenceMode: refKind === 'optimal' ? 'optimal' : 'base' });
}

function getAllUniqueSpecies() {
  const seen = new Set();
  const list = [];
  Object.values(POKEMON_BASE_STATS).forEach(st => {
    if (!st || !st.name || seen.has(st.name)) return;
    seen.add(st.name);
    list.push(st);
  });
  return list;
}

function isPreEvolutionSpecies(stats) {
  if (!stats) return false;
  if (getRemainingEvolutions(stats.name) > 0) return true;
  if (typeof stats.stage_to_final === 'number' && stats.stage_to_final > 0) return true;
  if (Array.isArray(stats.evolution_info?.evolves_to) && stats.evolution_info.evolves_to.length > 0) return true;
  return false;
}

const BERRY_TO_TYPE = {
  Belue: 'Steel', Bluk: 'Ghost', Cheri: 'Fighting', Chesto: 'Poison',
  Durin: 'Grass', Figy: 'Ground', Grepa: 'Electric', Leppa: 'Fire',
  Lum: 'Bug', Mago: 'Psychic', Oran: 'Water', Pamtre: 'Flying',
  Pecha: 'Fairy', Persim: 'Normal', Rawst: 'Ice', Sitrus: 'Rock',
  Wiki: 'Dark', Yache: 'Dragon'
};

function parseChartMonTags(mon) {
  if (!mon) return [];
  if (Array.isArray(mon.tags)) return mon.tags.map(t => String(t).trim()).filter(Boolean);
  if (typeof mon.tags === 'string') return mon.tags.split(',').map(t => t.trim()).filter(Boolean);
  const raw = getVal(mon, 'Tags');
  if (Array.isArray(raw)) return raw.map(t => String(t).trim()).filter(Boolean);
  if (typeof raw === 'string') return raw.split(',').map(t => t.trim()).filter(Boolean);
  return [];
}

function passesExtraChartFilters(stats, opts, userSubskills = null, userIngs = null, userMon = null) {
  if (!stats) return false;
  if (Array.isArray(opts.filterTypes) && opts.filterTypes.length > 0) {
    const resolvedType = (BERRY_TO_TYPE[stats.berry] || stats.type || '').toLowerCase();
    if (!opts.filterTypes.some(ft => String(ft).toLowerCase() === resolvedType)) return false;
  }
  if (Array.isArray(opts.filterSpecialties) && opts.filterSpecialties.length > 0) {
    const sp = String(stats.specialty || '').toLowerCase();
    if (!opts.filterSpecialties.some(fs => String(fs).toLowerCase() === sp)) return false;
  }
  if (Array.isArray(opts.filterSkills) && opts.filterSkills.length > 0) {
    const sk = (typeof stats.main_skill === 'object' ? stats.main_skill.name : (stats.main_skill || '')).toLowerCase();
    if (!opts.filterSkills.some(f => sk.includes(String(f).toLowerCase()))) return false;
  } else if (opts.filterSkill && opts.filterSkill !== 'ALL') {
    const sk = typeof stats.main_skill === 'object' ? stats.main_skill.name : (stats.main_skill || '');
    if (!sk.toLowerCase().includes(opts.filterSkill.toLowerCase())) return false;
  }
  if (Array.isArray(opts.filterIngredients) && opts.filterIngredients.length > 0) {
    let pool;
    if (Array.isArray(userIngs)) {
      pool = userIngs;
    } else {
      const l1 = Array.isArray(stats.ingredients?.lvl1) ? stats.ingredients.lvl1 : [stats.ingredients?.lvl1].filter(Boolean);
      const l30 = stats.ingredients?.lvl30 || [];
      const l60 = stats.ingredients?.lvl60 || [];
      pool = [...l1, ...l30, ...l60].map(o => o?.name).filter(Boolean);
    }
    const anyMatch = opts.filterIngredients.some(f => pool.includes(f));
    if (!anyMatch) return false;
  }
  if (Array.isArray(opts.filterSubskills) && opts.filterSubskills.length > 0) {
    if (!Array.isArray(userSubskills)) return false;
    const names = userSubskills.map(s => s?.name).filter(Boolean);
    if (!opts.filterSubskills.some(req => names.includes(req))) return false;
  } else if (opts.filterSubskill && opts.filterSubskill !== 'ALL' && Array.isArray(userSubskills)) {
    const hasSub = userSubskills.some(s => s && s.name === opts.filterSubskill);
    if (!hasSub) return false;
  }
  if (Array.isArray(opts.filterTags) && opts.filterTags.length > 0) {
    if (!userMon) return false;
    const mTags = parseChartMonTags(userMon);
    if (!opts.filterTags.some(tg => mTags.includes(tg))) return false;
  }
  return true;
}

function passesSpeciesFilters(stats, opts) {
  if (!stats) return false;
  if (opts.stageScope === 'final' && isPreEvolutionSpecies(stats)) {
    return false;
  }
  if (opts.specialty && opts.specialty !== 'ALL' && stats.specialty !== opts.specialty) {
    return false;
  }
  if (!passesExtraChartFilters(stats, opts, null, null)) return false;
  return true;
}

function parseUserSubskills(mon) {
  let raw = getVal(mon, 'Subskills') || mon.subskills || [];
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw); } catch (e) { raw = []; }
  }
  const out = [];
  if (Array.isArray(raw)) {
    raw.forEach(s => {
      if (!s || !s.name) return;
      const lvl = parseInt(s.level);
      const mapped = lvl === 75 ? 70 : (lvl === 100 ? 80 : lvl);
      if ([10, 25, 50, 70, 80].includes(mapped)) out.push({ level: mapped, name: String(s.name).trim() });
    });
  } else if (raw && typeof raw === 'object') {
    [[10, 10], [25, 25], [50, 50], [70, 70], [75, 70], [80, 80], [100, 80]].forEach(([src, dst]) => {
      if (raw[src] && !out.some(x => x.level === dst)) {
        out.push({ level: dst, name: String(raw[src]).trim() });
      }
    });
  }
  return out;
}

function getUserMonEvalParams(mon, opts) {
  const species = String(getVal(mon, 'Pokemon') || mon.species || '').trim();
  const stats = getPokemonStats(species);
  if (!stats) return null;
  const nickname = String(getVal(mon, 'Nickname') || stats.name).trim();
  const actualLevel = Math.max(1, Math.min(100, parseInt(getVal(mon, 'Level') || mon.level) || 30));
  const evalLevel = opts.boxLevelMode === 'actual' ? actualLevel : Math.max(1, opts.level || 60);
  const rawNature = String(getVal(mon, 'Nature') || mon.nature || 'Hardy').trim();
  const nature = resolveEffectiveNature(rawNature, isMonMinted(mon));
  const subskills = parseUserSubskills(mon);
  const lvl1Opt = Array.isArray(stats.ingredients?.lvl1) ? stats.ingredients.lvl1[0] : stats.ingredients?.lvl1;
  const ingA = getVal(mon, 'Ingredient A') || mon.ingredients?.[0] || lvl1Opt?.name || 'Fancy Apple';
  const ingB = getVal(mon, 'Ingredient B') || mon.ingredients?.ing30 || stats.ingredients?.lvl30?.[0]?.name || ingA;
  const ingC = getVal(mon, 'Ingredient C') || mon.ingredients?.ing60 || stats.ingredients?.lvl60?.[0]?.name || ingB;
  const evolutions = Math.max(0, parseInt(getVal(mon, 'Evolutions') || mon.evolutions) || 0);
  const skillSeeds = Math.max(0, parseInt(getVal(mon, 'Skill Seeds') || mon.skillSeeds) || 0);
  const sleepHours = Math.max(0, parseInt(getVal(mon, 'Sleep Hours') ?? mon.sleepHours) || 0);
  const mainSkill = getVal(mon, 'Main Skill') || mon.mainSkill || mon.customSkill || null;
  return {
    mon, stats, nickname, actualLevel, evalLevel, nature, subskills,
    ingA, ingB, ingC, evolutions, skillSeeds, sleepHours, mainSkill
  };
}

/**
 * Applies Top-N capping (always preserving all User Box Pokémon!) and positions pins
 * using either 'ranked' (guaranteed zero-overlap even spacing) or 'proportional'
 * (numeric scale with collision-relaxation + 2-tier lollipop stagger).
 */
export function assignTwoTierOffsets(points, minVal, maxVal, opts = {}) {
  let list = [...points].sort((a, b) => a.value - b.value || (a.isUserMon ? 1 : -1));
  const topN = Number(opts.topN) || 0;
  if (topN > 0 && list.length > topN) {
    const userPts = list.filter(p => p.isUserMon);
    const refPts = list.filter(p => !p.isUserMon);
    const keepRef = refPts.slice(-topN);
    list = [...keepRef, ...userPts].sort((a, b) => a.value - b.value || (a.isUserMon ? 1 : -1));
  }

  const n = list.length;
  if (n === 0) return [];

  if ((opts.layoutMode || 'ranked') === 'ranked') {
    list.forEach((pt, idx) => {
      pt.pct = n === 1 ? 50 : 4 + (idx / (n - 1)) * 92;
      pt.tier = (n > 9 && idx % 2 === 1) ? 1 : 0;
    });
    return list;
  }

  const vals = list.map(p => p.value);
  const localMin = Math.min(...vals, minVal);
  const localMax = Math.max(...vals, maxVal);
  const span = Math.max(1e-6, localMax - localMin);
  list.forEach(pt => {
    pt.pct = 3 + Math.max(0, Math.min(1, (pt.value - localMin) / span)) * 94;
  });

  const minGap = 3.8;
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < n; i++) {
      const diff = list[i].pct - list[i - 1].pct;
      if (diff < minGap) {
        const push = (minGap - diff) / 2;
        list[i - 1].pct = Math.max(2, list[i - 1].pct - push);
        list[i].pct = Math.min(98, list[i].pct + push);
      }
    }
  }

  let lastTier0Pct = -999;
  let lastTier1Pct = -999;
  const thresholdPct = 4.6;
  list.forEach(pt => {
    if (pt.pct - lastTier0Pct >= thresholdPct) {
      pt.tier = 0;
      lastTier0Pct = pt.pct;
    } else if (pt.pct - lastTier1Pct >= thresholdPct) {
      pt.tier = 1;
      lastTier1Pct = pt.pct;
    } else {
      pt.tier = (pt.pct - lastTier0Pct >= pt.pct - lastTier1Pct) ? 0 : 1;
      if (pt.tier === 0) lastTier0Pct = pt.pct;
      else lastTier1Pct = pt.pct;
    }
  });
  return list;
}

// ============================================================================
// 1. BERRY STRENGTH INFOGRAPHIC DATA
// ============================================================================
export function buildBerryChartData(opts, userRoster = [], globalEventConfig = null) {
  const isoEvent = buildIsolatedEventConfig(opts, globalEventConfig);
  const mealMap = resolveChartMealMap(opts);
  const allSpecies = getAllUniqueSpecies();
  const baseBySpecies = new Map();
  const tracksByBerry = new Map();

  ISLAND_BERRY_GROUPS.forEach(grp => {
    grp.berries.forEach(b => {
      tracksByBerry.set(b, {
        key: b,
        label: b,
        island: grp.island,
        islandShort: grp.shortName,
        color: grp.color,
        bgTint: grp.bgTint,
        basePower: BERRY_INFO[b]?.base || 25,
        points: []
      });
    });
  });

  // Evaluate Reference Species (Base, Optimal, or Both)
  if (opts.boxMode !== 'box_only') {
    const refKinds = getActiveRefKinds(opts);
    allSpecies.forEach(stats => {
      if (!passesSpeciesFilters(stats, opts)) return;
      const track = tracksByBerry.get(stats.berry);
      if (!track) return;

      const lvl1Opt = Array.isArray(stats.ingredients?.lvl1) ? stats.ingredients.lvl1[0] : stats.ingredients?.lvl1;
      const ingA = lvl1Opt?.name || 'Fancy Apple';
      const defaultIngB = stats.ingredients?.lvl30?.[0]?.name || ingA;
      const defaultIngC = stats.ingredients?.lvl60?.[0]?.name || defaultIngB;
      const bestIngB = pickBestPowerIng(stats.ingredients?.lvl30, ingA);
      const bestIngC = pickBestPowerIng(stats.ingredients?.lvl60, bestIngB);
      const isNfe = isPreEvolutionSpecies(stats);
      const sleepHrs = (opts.ribbon2000h && isNfe) ? 2000 : 0;
      const favBerries = opts.favored2x ? [stats.berry] : [];

      refKinds.forEach(refKind => {
        const useB = refKind === 'optimal' ? bestIngB : defaultIngB;
        const useC = refKind === 'optimal' ? bestIngC : defaultIngC;
        let build;
        let prod;
        if (refKind === 'optimal') {
          build = solveDynamicOptimalBuild(stats, opts, isoEvent, ingA, useB, useC, favBerries, sleepHrs, null, mealMap);
          prod = build.prod;
        } else {
          build = getBuildForKind(stats, opts, refKind);
          prod = calcProduction(
            stats.name, opts.level, build.nature, build.subskills,
            useB, useC, Math.max(0, (stats.evo_stage || 1) - 1), 0,
            favBerries, 0, !!(build.maxSkill || opts.maxSkillSeeds), mealMap, null, isoEvent, null, ingA, sleepHrs
          );
        }
        if (!prod || prod.error) return;

        const { val, effBerryStr, effBerries, sneakyGainPct } = computeBerryDisplayValue(prod, opts);
        if (refKind === 'base' || !baseBySpecies.has(stats.name)) {
          baseBySpecies.set(stats.name, val);
        }
        track.points.push({
          id: `${refKind}_${stats.name}`,
          refKind,
          species: stats.name,
          dex: stats.dex || stats.id || 25,
          specialty: stats.specialty,
          berry: stats.berry,
          value: val,
          shortValue: formatCompactNum(val, 1),
          formatted: val.toLocaleString(),
          isUserMon: false,
          hasRibbon: sleepHrs >= 2000,
          buildSummary: `Lv.${opts.level} ${build.label}${sleepHrs >= 2000 ? ' (2000h)' : ''}${sneakyGainPct > 0 ? ` • Sneaky +${sneakyGainPct}%` : ''}`,
          dailyBerryStrength: effBerryStr,
          totalStrength: Math.round(prod.totalStrength || 0),
          berriesPerDay: effBerries.toFixed(1),
          berryPerHelp: prod.berryPerHelp || 1,
          frequencyFormatted: prod.frequencyFormatted || '--',
          helpsPerDay: prod.helpsPerDay || '--',
          ingRate: prod.ingRate || '--'
        });
      });
    });
  }

  // Evaluate User Box Overlay
  if (opts.boxMode !== 'base' && Array.isArray(userRoster)) {
    userRoster.forEach(mon => {
      const u = getUserMonEvalParams(mon, opts);
      if (!u) return;
      if (!passesSpeciesFilters(u.stats, opts)) return;
      if (!passesExtraChartFilters(u.stats, opts, u.subskills, [u.ingA, u.ingB, u.ingC], u.mon)) return;
      const track = tracksByBerry.get(u.stats.berry);
      if (!track) return;
      const favBerries = opts.favored2x ? [u.stats.berry] : [];
      const prod = calcProduction(
        u.stats.name, u.evalLevel, u.nature, u.subskills,
        u.ingB, u.ingC, u.evolutions, u.skillSeeds,
        favBerries, 0, !!opts.maxSkillSeeds, mealMap, null, isoEvent, u.mainSkill, u.ingA, u.sleepHours
      );
      if (!prod || prod.error) return;
      const { val, effBerryStr, effBerries, sneakyGainPct } = computeBerryDisplayValue(prod, opts);
      const baseVal = baseBySpecies.get(u.stats.name) || 0;
      const pctVsBase = baseVal > 0 ? Math.round(((val - baseVal) / baseVal) * 100) : null;
      track.points.push({
        id: `user_${mon.id || u.nickname}_${u.stats.name}`,
        refKind: 'user',
        species: u.stats.name,
        nickname: u.nickname,
        dex: u.stats.dex || u.stats.id || 25,
        specialty: u.stats.specialty,
        berry: u.stats.berry,
        value: val,
        shortValue: formatCompactNum(val, 1),
        formatted: val.toLocaleString(),
        isUserMon: true,
        hasRibbon: u.sleepHours >= 500,
        buildSummary: `Your ${u.nickname} (Lv.${u.evalLevel}, ${u.nature})${sneakyGainPct > 0 ? ` • Sneaky +${sneakyGainPct}%` : ''}`,
        pctVsBase,
        dailyBerryStrength: effBerryStr,
        totalStrength: Math.round(prod.totalStrength || 0),
        berriesPerDay: effBerries.toFixed(1),
        berryPerHelp: prod.berryPerHelp || 1,
        frequencyFormatted: prod.frequencyFormatted || '--',
        helpsPerDay: prod.helpsPerDay || '--',
        ingRate: prod.ingRate || '--'
      });
    });
  }

  const allVals = [];
  tracksByBerry.forEach(t => t.points.forEach(p => allVals.push(p.value)));
  const rawMax = allVals.length ? Math.max(...allVals) : 30000;
  const rawMin = allVals.length ? Math.min(...allVals) : 5000;
  const step = rawMax > 60000 ? 15000 : (rawMax > 40000 ? 10000 : (rawMax > 18000 ? 5000 : 2500));
  const axisMin = Math.max(0, Math.floor(rawMin / step) * step);
  const axisMax = Math.max(axisMin + step * 2, Math.ceil(rawMax / step) * step);
  const ticks = [];
  for (let v = axisMin; v <= axisMax; v += step) ticks.push(v);

  const groups = ISLAND_BERRY_GROUPS.map(grp => ({
    ...grp,
    tracks: grp.berries.map(b => {
      const t = tracksByBerry.get(b);
      t.points = assignTwoTierOffsets(t.points, axisMin, axisMax, opts);
      return t;
    })
  }));

  return {
    chartType: opts.chartType === 'total' ? 'total' : 'berry',
    axisMin,
    axisMax,
    ticks,
    unit: opts.chartType === 'total' ? 'Total Str/d' : 'Berry Str/d',
    groups
  };
}

// ============================================================================
// 2. INGREDIENT COUNT INFOGRAPHIC DATA
// ============================================================================
export function buildIngredientChartData(opts, userRoster = [], globalEventConfig = null) {
  const presetObj = BASE_BUILD_PRESETS[opts.preset] || BASE_BUILD_PRESETS.neutral;
  const isoEvent = buildIsolatedEventConfig(opts, globalEventConfig);
  const allSpecies = getAllUniqueSpecies();
  const tracksByIng = new Map();
  const baseBestBySpeciesIng = new Map();

  CHART_INGREDIENTS_ORDER.forEach(ing => {
    tracksByIng.set(ing, {
      key: ing,
      label: ing,
      basePower: INGREDIENT_BASE_STRENGTH[ing] || 100,
      isInset: ing === 'Slowpoke Tail',
      points: []
    });
  });

  if (opts.boxMode !== 'box_only') {
    const refKinds = getActiveRefKinds(opts);
    allSpecies.forEach(stats => {
      if (!passesSpeciesFilters(stats, opts)) return;
      const lvl1Opts = Array.isArray(stats.ingredients?.lvl1) ? stats.ingredients.lvl1 : [stats.ingredients?.lvl1].filter(Boolean);
      const lvl30Opts = stats.ingredients?.lvl30 || [];
      const lvl60Opts = stats.ingredients?.lvl60 || [];
      const ingA = lvl1Opts[0]?.name || 'Fancy Apple';
      const isNfe = isPreEvolutionSpecies(stats);
      const sleepHrs = (opts.ribbon2000h && isNfe) ? 2000 : 0;

      const possibleIngs = new Set([ingA]);
      if (opts.level >= 30) lvl30Opts.forEach(o => possibleIngs.add(o.name));
      if (opts.level >= 60) lvl60Opts.forEach(o => possibleIngs.add(o.name));

      refKinds.forEach(refKind => {
        const build = getBuildForKind(stats, opts, refKind);
        possibleIngs.forEach(targetIng => {
          const track = tracksByIng.get(targetIng);
          if (!track) return;

          const bCandidates = (opts.level >= 30 && lvl30Opts.length) ? lvl30Opts : [{ name: ingA }];
          const cCandidates = (opts.level >= 60 && lvl60Opts.length) ? lvl60Opts : [{ name: bCandidates[0]?.name || ingA }];

          const spreadResults = [];
          const seenCombo = new Set();

          bCandidates.forEach(bOpt => {
            cCandidates.forEach(cOpt => {
              const bName = bOpt?.name || ingA;
              const cName = cOpt?.name || bName;
              const hasTarget = (ingA === targetIng) || (opts.level >= 30 && bName === targetIng) || (opts.level >= 60 && cName === targetIng);
              if (!hasTarget) return;

              const spreadCode = computeSpreadCode(ingA, bName, cName);
              if (opts.ingSpreadMode === 'aaa') {
                if (!(ingA === targetIng && (opts.level < 30 || bName === targetIng) && (opts.level < 60 || cName === targetIng))) return;
              } else if (opts.ingSpreadMode === 'abb') {
                if (!(ingA !== targetIng && opts.level >= 30 && bName === targetIng && (opts.level < 60 || cName === targetIng))) return;
              }

              const comboKey = `${ingA}|${bName}|${cName}`;
              if (seenCombo.has(comboKey)) return;
              seenCombo.add(comboKey);

              let prod;
              let buildLabel = build.label;
              if (refKind === 'optimal') {
                const dyn = solveDynamicOptimalBuild(stats, opts, isoEvent, ingA, bName, cName, [], sleepHrs, targetIng);
                prod = dyn.prod;
                buildLabel = dyn.label;
              } else {
                prod = calcProduction(
                  stats.name, opts.level, build.nature, build.subskills,
                  bName, cName, Math.max(0, (stats.evo_stage || 1) - 1), 0,
                  [], 0, !!(build.maxSkill || opts.maxSkillSeeds), {}, null, isoEvent, null, ingA, sleepHrs
                );
              }
              if (!prod || prod.error) return;
              let count = Number(prod.ingYields?.[targetIng] || 0);
              if (Array.isArray(prod.skillYields)) {
                prod.skillYields.forEach(sy => {
                  if (Array.isArray(sy.pool) && sy.pool.includes(targetIng) && Number.isFinite(sy.drawShare)) {
                    count += sy.drawShare;
                  }
                });
              }
              if (count <= 0) return;

              spreadResults.push({
                ingA, ingB: bName, ingC: cName,
                spreadCode,
                buildLabel,
                value: Math.round(count * 10) / 10,
                frequencyFormatted: prod.frequencyFormatted || '--',
                helpsPerDay: prod.helpsPerDay || '--',
                ingRate: prod.ingRate || '--'
              });
            });
          });

          if (!spreadResults.length) return;
          spreadResults.sort((a, b) => b.value - a.value);
          if (refKind === 'base' || !baseBestBySpeciesIng.has(`${stats.name}::${targetIng}`)) {
            baseBestBySpeciesIng.set(`${stats.name}::${targetIng}`, spreadResults[0].value);
          }

          const distinctByYield = [];
          const seenYields = new Set();
          spreadResults.forEach(sr => {
            const yKey = sr.value.toFixed(1);
            if (!seenYields.has(yKey)) {
              seenYields.add(yKey);
              distinctByYield.push(sr);
            }
          });

          const toEmit = opts.ingSpreadMode === 'all' ? distinctByYield.slice(0, 3) : [distinctByYield[0]];
          toEmit.forEach((sr, sIdx) => {
            const minCut = targetIng === 'Slowpoke Tail' ? 1 : 15;
            if (sr.value < minCut) return;
            track.points.push({
              id: `${refKind}_${stats.name}_${targetIng}_${sr.spreadCode}_${sIdx}`,
              refKind,
              species: stats.name,
              dex: stats.dex || stats.id || 25,
              specialty: stats.specialty,
              ingredient: targetIng,
              spread: [sr.ingA, sr.ingB, sr.ingC],
              spreadCode: sr.spreadCode,
              value: sr.value,
              shortValue: String(Math.round(sr.value)),
              formatted: `${sr.value.toFixed(1)}/d`,
              isUserMon: false,
              hasRibbon: sleepHrs >= 2000,
              frequencyFormatted: sr.frequencyFormatted,
              helpsPerDay: sr.helpsPerDay,
              ingRate: sr.ingRate,
              buildSummary: `Lv.${opts.level} ${sr.buildLabel || build.label} • ${sr.spreadCode} (${sr.ingA} / ${sr.ingB} / ${sr.ingC})`
            });
          });
        });
      });
    });
  }

  // Evaluate User Box Overlay on Ingredient Tracks
  if (opts.boxMode !== 'base' && Array.isArray(userRoster)) {
    userRoster.forEach(mon => {
      const u = getUserMonEvalParams(mon, opts);
      if (!u) return;
      if (!passesSpeciesFilters(u.stats, opts)) return;
      if (!passesExtraChartFilters(u.stats, opts, u.subskills, [u.ingA, u.ingB, u.ingC], u.mon)) return;
      const prod = calcProduction(
        u.stats.name, u.evalLevel, u.nature, u.subskills,
        u.ingB, u.ingC, u.evolutions, u.skillSeeds,
        [], 0, !!opts.maxSkillSeeds, resolveChartMealMap(opts), null, isoEvent, u.mainSkill, u.ingA, u.sleepHours
      );
      if (!prod || prod.error) return;
      const yields = { ...(prod.ingYields || {}) };
      if (Array.isArray(prod.skillYields)) {
        prod.skillYields.forEach(sy => {
          if (Array.isArray(sy.pool) && Number.isFinite(sy.drawShare)) {
            sy.pool.forEach(pIng => { yields[pIng] = (yields[pIng] || 0) + sy.drawShare; });
          }
        });
      }
      const userSpreadCode = computeSpreadCode(u.ingA, u.ingB, u.ingC);
      Object.entries(yields).forEach(([ingName, rawAmt]) => {
        const track = tracksByIng.get(ingName);
        if (!track) return;
        if (opts.ingSpreadMode === 'aaa') {
          if (!(u.ingA === ingName && (u.evalLevel < 30 || u.ingB === ingName) && (u.evalLevel < 60 || u.ingC === ingName))) return;
        } else if (opts.ingSpreadMode === 'abb') {
          if (!(u.ingA !== ingName && u.evalLevel >= 30 && u.ingB === ingName && (u.evalLevel < 60 || u.ingC === ingName))) return;
        }
        const val = Math.round((Number(rawAmt) || 0) * 10) / 10;
        const minCut = ingName === 'Slowpoke Tail' ? 1 : 12;
        if (val < minCut) return;
        const baseVal = baseBestBySpeciesIng.get(`${u.stats.name}::${ingName}`) || 0;
        const pctVsBase = baseVal > 0 ? Math.round(((val - baseVal) / baseVal) * 100) : null;
        track.points.push({
          id: `user_${mon.id || u.nickname}_${ingName}`,
          refKind: 'user',
          species: u.stats.name,
          nickname: u.nickname,
          dex: u.stats.dex || u.stats.id || 25,
          specialty: u.stats.specialty,
          ingredient: ingName,
          spread: [u.ingA, u.ingB, u.ingC],
          spreadCode: userSpreadCode,
          value: val,
          shortValue: String(Math.round(val)),
          formatted: `${val.toFixed(1)}/d`,
          isUserMon: true,
          hasRibbon: u.sleepHours >= 500,
          pctVsBase,
          frequencyFormatted: prod.frequencyFormatted || '--',
          helpsPerDay: prod.helpsPerDay || '--',
          ingRate: prod.ingRate || '--',
          buildSummary: `Your ${u.nickname} (Lv.${u.evalLevel}, ${u.nature} • ${userSpreadCode})`
        });
      });
    });
  }

  const mainTracks = [];
  let tailTrack = null;
  const mainVals = [];
  tracksByIng.forEach(t => {
    if (t.isInset) {
      tailTrack = t;
    } else {
      mainTracks.push(t);
      t.points.forEach(p => mainVals.push(p.value));
    }
  });

  const rawMax = mainVals.length ? Math.max(...mainVals) : 100;
  const axisMin = 20;
  const axisMax = Math.max(100, Math.ceil(rawMax / 10) * 10);
  const ticks = [];
  for (let v = axisMin; v <= axisMax; v += 10) ticks.push(v);

  mainTracks.forEach(t => {
    t.points = assignTwoTierOffsets(t.points, axisMin, axisMax, opts);
  });

  if (tailTrack) {
    const tailMax = Math.max(20, Math.ceil(Math.max(...tailTrack.points.map(p => p.value), 15) / 5) * 5);
    tailTrack.axisMin = 0;
    tailTrack.axisMax = tailMax;
    tailTrack.ticks = [];
    for (let v = 0; v <= tailMax; v += 5) tailTrack.ticks.push(v);
    tailTrack.points = assignTwoTierOffsets(tailTrack.points, 0, tailMax, opts);
  }

  return {
    chartType: 'ingredient',
    axisMin,
    axisMax,
    ticks,
    unit: 'Ing/d',
    tracks: mainTracks,
    tailTrack
  };
}

// ============================================================================
// 3. MAIN SKILL TRIGGERS & OUTPUT INFOGRAPHIC DATA
// ============================================================================
export function buildMainSkillChartData(opts, userRoster = [], globalEventConfig = null) {
  const presetObj = BASE_BUILD_PRESETS[opts.preset] || BASE_BUILD_PRESETS.neutral;
  const isoEvent = buildIsolatedEventConfig(opts, globalEventConfig);
  const allSpecies = getAllUniqueSpecies();
  const tracksBySkill = new Map();
  const baseBySpecies = new Map();

  const ensureSkillTrack = (skillName) => {
    if (!tracksBySkill.has(skillName)) {
      tracksBySkill.set(skillName, {
        key: skillName,
        label: skillName,
        icon: getMainSkillIconPath(skillName) || 'assets/icons/Skill Icon.webp',
        points: []
      });
    }
    return tracksBySkill.get(skillName);
  };

  const extractSkillMetric = (prod) => {
    if (opts.skillMetric === 'output') {
      const str = Math.round(prod.dailySkillStrength || 0);
      if (str > 0) return { val: str, fmt: str.toLocaleString() };
      const firstYield = Array.isArray(prod.skillYields) && prod.skillYields[0] ? Number(prod.skillYields[0].dailyYield || 0) : 0;
      return { val: Math.round(firstYield * 10) / 10, fmt: firstYield.toFixed(1) };
    }
    const procs = Math.round((Number(prod.expectedSkills || 0)) * 100) / 100;
    return { val: procs, fmt: `${procs.toFixed(2)}/d` };
  };

  if (opts.boxMode !== 'box_only') {
    const refKinds = getActiveRefKinds(opts);
    allSpecies.forEach(stats => {
      if (!passesSpeciesFilters(stats, opts)) return;
      const skName = typeof stats.main_skill === 'object' ? stats.main_skill.name : (stats.main_skill || 'Charge Strength S');
      const track = ensureSkillTrack(skName);
      const lvl1Opt = Array.isArray(stats.ingredients?.lvl1) ? stats.ingredients.lvl1[0] : stats.ingredients?.lvl1;
      const ingA = lvl1Opt?.name || 'Fancy Apple';
      const ingB = stats.ingredients?.lvl30?.[0]?.name || ingA;
      const ingC = stats.ingredients?.lvl60?.[0]?.name || ingB;
      const isNfe = isPreEvolutionSpecies(stats);
      const sleepHrs = (opts.ribbon2000h && isNfe) ? 2000 : 0;

      refKinds.forEach(refKind => {
        let build;
        let prod;
        if (refKind === 'optimal') {
          build = solveDynamicOptimalBuild(stats, opts, isoEvent, ingA, ingB, ingC, [], sleepHrs, null);
          prod = build.prod;
        } else {
          build = getBuildForKind(stats, opts, refKind);
          prod = calcProduction(
            stats.name, opts.level, build.nature, build.subskills,
            ingB, ingC, Math.max(0, (stats.evo_stage || 1) - 1), 0,
            [], 0, !!(build.maxSkill || opts.maxSkillSeeds || opts.skillMetric === 'output'), {}, null, isoEvent, null, ingA, sleepHrs
          );
        }
        if (!prod || prod.error) return;
        const m = extractSkillMetric(prod);
        if (refKind === 'base' || !baseBySpecies.has(stats.name)) {
          baseBySpecies.set(stats.name, m.val);
        }
        track.points.push({
          id: `${refKind}_${stats.name}`,
          refKind,
          species: stats.name,
          dex: stats.dex || stats.id || 25,
          specialty: stats.specialty,
          mainSkill: skName,
          value: m.val,
          shortValue: opts.skillMetric === 'output' ? formatCompactNum(m.val, 1) : m.val.toFixed(1),
          formatted: m.fmt,
          procsPerDay: Number(prod.expectedSkills || 0).toFixed(2),
          skillStrength: Math.round(prod.dailySkillStrength || 0),
          frequencyFormatted: prod.frequencyFormatted || '--',
          helpsPerDay: prod.helpsPerDay || '--',
          ingRate: prod.ingRate || '--',
          isUserMon: false,
          hasRibbon: sleepHrs >= 2000,
          buildSummary: `Lv.${opts.level} ${build.label}`
        });
      });
    });
  }

  if (opts.boxMode !== 'base' && Array.isArray(userRoster)) {
    userRoster.forEach(mon => {
      const u = getUserMonEvalParams(mon, opts);
      if (!u) return;
      if (!passesSpeciesFilters(u.stats, opts)) return;
      if (!passesExtraChartFilters(u.stats, opts, u.subskills, [u.ingA, u.ingB, u.ingC], u.mon)) return;
      const skName = u.stats.name === 'Mew'
        ? 'Versatile (Metronome)'
        : (typeof u.stats.main_skill === 'object' ? u.stats.main_skill.name : (u.stats.main_skill || 'Charge Strength S'));
      const track = ensureSkillTrack(skName);
      const prod = calcProduction(
        u.stats.name, u.evalLevel, u.nature, u.subskills,
        u.ingB, u.ingC, u.evolutions, u.skillSeeds,
        [], 0, !!opts.maxSkillSeeds, resolveChartMealMap(opts), null, isoEvent, u.mainSkill, u.ingA, u.sleepHours
      );
      if (!prod || prod.error) return;
      const m = extractSkillMetric(prod);
      const baseVal = baseBySpecies.get(u.stats.name) || 0;
      const pctVsBase = baseVal > 0 ? Math.round(((m.val - baseVal) / baseVal) * 100) : null;
      track.points.push({
        id: `user_${mon.id || u.nickname}_${u.stats.name}`,
        refKind: 'user',
        species: u.stats.name,
        nickname: u.nickname,
        dex: u.stats.dex || u.stats.id || 25,
        specialty: u.stats.specialty,
        mainSkill: u.mainSkill || skName,
        value: m.val,
        shortValue: opts.skillMetric === 'output' ? formatCompactNum(m.val, 1) : m.val.toFixed(1),
        formatted: m.fmt,
        procsPerDay: Number(prod.expectedSkills || 0).toFixed(2),
        skillStrength: Math.round(prod.dailySkillStrength || 0),
        frequencyFormatted: prod.frequencyFormatted || '--',
        helpsPerDay: prod.helpsPerDay || '--',
        ingRate: prod.ingRate || '--',
        isUserMon: true,
        hasRibbon: u.sleepHours >= 500,
        pctVsBase,
        buildSummary: `Your ${u.nickname} (Lv.${u.evalLevel}, ${u.nature})`
      });
    });
  }

  const tracks = Array.from(tracksBySkill.values())
    .filter(t => t.points.length > 0)
    .sort((a, b) => {
      const maxB = Math.max(...b.points.map(p => p.value), 0);
      const maxA = Math.max(...a.points.map(p => p.value), 0);
      return maxB - maxA;
    });

  const allVals = [];
  tracks.forEach(t => t.points.forEach(p => allVals.push(p.value)));
  const rawMax = allVals.length ? Math.max(...allVals) : (opts.skillMetric === 'output' ? 30000 : 7);
  const step = opts.skillMetric === 'output'
    ? (rawMax > 40000 ? 10000 : (rawMax > 15000 ? 5000 : 2000))
    : (rawMax > 10 ? 2 : 1);
  const axisMin = 0;
  const axisMax = Math.max(step * 2, Math.ceil(rawMax / step) * step);
  const ticks = [];
  for (let v = axisMin; v <= axisMax; v += step) ticks.push(v);

  tracks.forEach(t => {
    t.points = assignTwoTierOffsets(t.points, axisMin, axisMax, opts);
  });

  return {
    chartType: 'mainskill',
    axisMin,
    axisMax,
    ticks,
    unit: opts.skillMetric === 'output' ? 'Skill Output/d' : 'Procs/d',
    tracks
  };
}
