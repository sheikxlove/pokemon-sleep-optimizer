// ============================================================================
// src/mealPlanner_ui.js
// UNIFIED MEAL & RECIPE PLANNER
// Combines Recipe Discovery / Recommender with High-Speed Meal Team Solver,
// Available Ingredients Pool Preview, Pinning, and Hybrid Off-Type Fill.
// Redesigned with Zero Dropdowns, Auto-Sort by Highest Power, Recipe Avatars,
// Event / Expert Bonuses, and Full Skill Ingredient Integration.
// ============================================================================

import {
  globalData,
  currentIsland,
  ISLAND_DB,
  currentAreaBonus,
  getSavedIslandAreaBonus,
  getActiveFavoriteBerries,
  isMaxSkillInvestment,
  activeMealIngredients,
  getExpertSettings,
  getBenchmarkLevel,
  getHBMode,
  setHBMode,
  getTeammateHBStacks,
  setTeammateHBStacks,
  getSoloEnergyMode,
  setSoloEnergyMode,
  setMaxSkillInvestment,
  TEAM_COLORS,
  getIsGoodCampActive,
  setIsGoodCampActive,
  subscribeGlobalBuffs,
  getRecipeEffectivePower,
  getRecipeLevel,
  getBasePotCapacity
} from './state.js?v=304';
import { renderAllEventStatusBanners } from './eventPlanner_ui.js?v=304';
import { calcProduction, isSubskillUnlocked, isMonMinted, resolveEffectiveNature } from './calculator.js?v=304';
import { getPokemonStats } from './pokemonData.js?v=304';
import { BERRY_DATA } from './berryData.js?v=304';
import { getCurrentRoster, getVal, getSpriteFromMonData, slugify, formatTime } from './excelParser.js?v=304';
import {
  getEffectiveEventConfigForTab,
  resolveEffectiveBerriesAndExpert,
  computeCookingEventMetrics,
  subscribeGlobalEventChanges,
  getEventPresetDisplayName
} from './eventPlanner.js?v=304';
import { getSpecialFlag, isLegalSpecialTeam } from './teamOptimizer.js?v=304';
import { recipeSlugify, escapeHtml } from './ui.js?v=304';
import { openSharedRosterPickerModal, loadGeneratedTeamIntoAnalysis } from './teamAnalysis_ui.js?v=304';
import { renderIcon } from './icons.js?v=304';
import {
  createUnifiedPickerState,
  filterRosterByUnifiedState,
  renderUnifiedRosterFilterBar,
  attachUnifiedRosterFilterListeners,
  renderUnifiedPickerCard
} from './rosterFilters.js?v=304';

// ============================================================================
// 1. CONSTANTS & INGREDIENT REGISTRY
// ============================================================================
export const ALL_INGREDIENTS_LIST = [
  { name: 'Fancy Apple', slug: 'fancyapple' },
  { name: 'Moomoo Milk', slug: 'moomoomilk' },
  { name: 'Greengrass Soybeans', slug: 'greengrasssoybeans' },
  { name: 'Honey', slug: 'honey' },
  { name: 'Pure Oil', slug: 'pureoil' },
  { name: 'Large Leek', slug: 'largeleek' },
  { name: 'Soft Potato', slug: 'softpotato' },
  { name: 'Fiery Herb', slug: 'fieryherb' },
  { name: 'Bean Sausage', slug: 'beansausage' },
  { name: 'Snoozy Tomato', slug: 'snoozytomato' },
  { name: 'Tasty Mushroom', slug: 'tastymushroom' },
  { name: 'Warming Ginger', slug: 'warmingginger' },
  { name: 'Soothing Cacao', slug: 'soothingcacao' },
  { name: 'Greengrass Corn', slug: 'greengrasscorn' },
  { name: 'Slowpoke Tail', slug: 'slowpoketail' },
  { name: 'Rousing Coffee', slug: 'rousingcoffee' },
  { name: 'Glossy Avocado', slug: 'glossyavocado' },
  { name: 'Fancy Egg', slug: 'fancyegg' },
  { name: 'Plump Pumpkin', slug: 'plumppumpkin' },
  { name: 'Snackable Nuts', slug: 'snackablenuts' }
];

export const ISLAND_FILTER_PILLS = [
  { label: 'All', value: 'ALL' },
  { label: `<img src="assets/Islands/Greengrass_Isle.png" class="meal-island-pill-art" alt=""/> Greengrass`, value: 'Greengrass Isle' },
  { label: `<img src="assets/Islands/Cyan_Beach.png" class="meal-island-pill-art" alt=""/> Cyan`, value: 'Cyan Beach' },
  { label: `<img src="assets/Islands/Taupe_Hollow.png" class="meal-island-pill-art" alt=""/> Taupe`, value: 'Taupe Hollow' },
  { label: `<img src="assets/Islands/Snowdrop_Tundra.png" class="meal-island-pill-art" alt=""/> Snowdrop`, value: 'Snowdrop Tundra' },
  { label: `<img src="assets/Islands/Lapis_Lakeside.png" class="meal-island-pill-art" alt=""/> Lapis`, value: 'Lapis Lakeside' },
  { label: `<img src="assets/Islands/Old_Gold_Power_Plant.png" class="meal-island-pill-art" alt=""/> OGPP`, value: 'Old Gold Power Plant' },
  { label: `<img src="assets/Islands/Amber_Canyon.png" class="meal-island-pill-art" alt=""/> Amber`, value: 'Amber Canyon' },
  { label: `<img src="assets/Islands/greengrassexpert.png" class="meal-island-pill-art" alt=""/> GG Expert`, value: 'Greengrass Expert' },
  { label: `<img src="assets/Islands/Cyan Beach Expert.png" class="meal-island-pill-art" alt=""/> Cyan Expert`, value: 'Cyan Expert' }
];

export const TYPE_FILTER_PILLS = [
  'Water', 'Fire', 'Grass', 'Electric', 'Fairy', 'Flying', 'Psychic',
  'Normal', 'Dark', 'Ice', 'Fighting', 'Ground', 'Rock',
  'Steel', 'Ghost', 'Poison', 'Bug', 'Dragon'
];

const ISLAND_ART_MAP = {
  'Greengrass Isle': 'assets/Islands/Greengrass_Isle.png',
  'Cyan Beach': 'assets/Islands/Cyan_Beach.png',
  'Taupe Hollow': 'assets/Islands/Taupe_Hollow.png',
  'Snowdrop Tundra': 'assets/Islands/Snowdrop_Tundra.png',
  'Lapis Lakeside': 'assets/Islands/Lapis_Lakeside.png',
  'Old Gold Power Plant': 'assets/Islands/Old_Gold_Power_Plant.png',
  'Amber Canyon': 'assets/Islands/Amber_Canyon.png',
  'Greengrass Expert': 'assets/Islands/greengrassexpert.png',
  'Cyan Expert': 'assets/Islands/Cyan Beach Expert.png'
};

const MEAL_MINT_ICON_PATH = 'assets/icons/120px-Sleep_Neutralizing_Mint.png';
const MEAL_SUB_ABBREVS = {
  'Berry Finding S': 'BFS', 'Helping Bonus': 'HB', 'Helping Speed M': 'HSM', 'Helping Speed S': 'HSS',
  'Ingredient Finder M': 'IFM', 'Ingredient Finder S': 'IFS', 'Skill Trigger M': 'STM', 'Skill Trigger S': 'STS',
  'Skill Level Up M': 'SLUM', 'Skill Level Up S': 'SLUS', 'Inventory Up L': 'InvL', 'Inventory Up M': 'InvM',
  'Inventory Up S': 'InvS', 'Sleep EXP Bonus': 'SEB', 'Dream Shard Bonus': 'DSB',
  'Energy Recovery Bonus': 'ERB', 'Research EXP Bonus': 'ResEXP'
};
const MEAL_GOLD_SUBS = new Set(['Berry Finding S', 'Helping Bonus', 'Sleep EXP Bonus', 'Dream Shard Bonus', 'Energy Recovery Bonus', 'Research EXP Bonus', 'Skill Level Up M']);
const MEAL_SILVER_SUBS = new Set(['Helping Speed M', 'Ingredient Finder M', 'Skill Trigger M', 'Inventory Up L', 'Inventory Up M', 'Skill Level Up S']);

function getMealSubskillAtLevel(subs, targetLvl) {
  if (!Array.isArray(subs)) return null;
  const legacyLvl = targetLvl === 70 ? 75 : (targetLvl === 80 ? 100 : targetLvl);
  return subs.find(s => {
    const l = parseInt(s?.level) || 0;
    return l === targetLvl || l === legacyLvl;
  }) || null;
}

// Active Local State for the Meal & Recipe Planner
let plannerState = {
  selectedRecipeName: '"Bounce" Curry Udon',
  selectedCategory: 'ALL', // 'ALL' | 'Curry' | 'Salad' | 'Dessert'
  potCapacity: 87, // Base Pot Capacity (21–87)
  targetFarmingWindow: 3, // 1 (1 Cook), 3 (3 Cooks / 1 Day), 21 (21 Cooks / 1 Week)
  optimizationStrategy: 'power', // 'power' | 'efficiency' (Str/Slot-Hr) | 'slots' (Str/Slot)
  showOnlyMakeable: false,
  dishFitsPotOnly: true,
  dishMinPower: 0, // 0 | 30000 | 60000 | 100000
  dishFilterIngs: [], // array of ingredient names
  dishIngPopoverOpen: false,
  recipeSearchQuery: '',
  filterTypeOrIsland: 'ALL',
  filterCustomTag: 'ALL',
  groupMode: 'all', // 'all' | 'island' | 'types'
  selectedTypes: [], // e.g. ['Ice'] when groupMode === 'types'
  typePopoverOpen: false,
  maxOffTypeAllowed: 1, // 0 (Pure) | 1 (+1 Off) | 2 (+2 Off) | 5 (Any)
  pinnedMonIds: [],
  excludedMonIds: [],
  allowOffTypeBypass: true,
  solvePlannedMealsMode: false,
  _lastPlannedMealsSig: '',
  poolDisplayMode: 'best', // 'best' (Top Single Producer) | 'sum' (Box Sum)
  solverViewMode: 'single', // 'single' (1 Static Team) | 'rotation' (Shift 1 -> Swap -> Shift 2)
  // Legacy local flags kept permanently neutral (Event Planner + Global Buffs drive all bonuses; Magnet never counted)
  bonusExtraIng: false,
  bonusSkillRate: false,
  bonusSkillLevel: 0,
  bonusSpeedBoost: 0,
  bonusDishMultiplier: 1.0,
  bonusGoodCamp: false,
  countIngredientMagnet: false,
  showAllRecipes: false // Grid expansion state (show top 9 vs all)
};

// Keep Pin / Exclude modals open across multi-select clicks + unified picker filter state
let activeOpenModal = null; // 'pin' | 'exclude' | null
let lastModalScrollTop = 0;
let mealPinFilterState = createUnifiedPickerState();
let mealExcludeFilterState = createUnifiedPickerState();

// Sync with global buffs & global event planner
subscribeGlobalBuffs(() => {
  plannerState.bonusGoodCamp = getIsGoodCampActive();
  invalidateYieldCache();
});
subscribeGlobalEventChanges(() => {
  invalidateYieldCache();
});

// Cached production yields & solved recipe teams for fast tab switching (< 30ms warm)
let cachedMonYields = new Map();
let persistentSimCache = new Map();
let lastSimCacheSig = '';

function getEffectiveMonLevel(mon) {
  const bench = getBenchmarkLevel();
  const actualLvl = Math.max(1, parseInt(mon.Level) || 30);
  if (!bench || bench === 'current' || bench === 'C') return actualLvl;
  const parsed = parseInt(bench, 10);
  return (!isNaN(parsed) && parsed > 0) ? parsed : actualLvl;
}

function getPlannerIslandContext() {
  const globalEvt = getEffectiveEventConfigForTab('mealPlanner');
  const selectedIsland = ISLAND_DB[plannerState.filterTypeOrIsland] ? plannerState.filterTypeOrIsland : currentIsland;
  const islandDef = ISLAND_DB[selectedIsland] || ISLAND_DB['Greengrass Isle'];
  const areaBonus = ISLAND_DB[plannerState.filterTypeOrIsland]
    ? getSavedIslandAreaBonus(selectedIsland)
    : (currentAreaBonus || 0);

  const baseFavBerries = Array.isArray(islandDef.berries)
    ? [...islandDef.berries]
    : getActiveFavoriteBerries();

  const globalExp = getExpertSettings();
  let expertSettings = null;
  if (islandDef.expertBonus) {
    expertSettings = (globalExp && globalExp.island === selectedIsland)
      ? { ...globalExp, isExpertMode: true }
      : {
          island: selectedIsland,
          isExpertMode: true,
          mainBerry: (globalExp && globalExp.mainBerry) || (Array.isArray(islandDef.berries) ? islandDef.berries[0] : ''),
          subBerries: (globalExp && Array.isArray(globalExp.subBerries) && globalExp.subBerries.length > 0)
            ? globalExp.subBerries
            : (Array.isArray(islandDef.berries) ? islandDef.berries.slice(1) : []),
          bonus: (globalExp && globalExp.bonus) || 'berry'
        };
  } else if (selectedIsland === currentIsland) {
    expertSettings = globalExp;
  }

  const resolved = resolveEffectiveBerriesAndExpert({
    favoriteBerries: baseFavBerries,
    expertSettings,
    eventConfig: globalEvt,
    islandName: selectedIsland
  });

  return {
    globalEvt,
    selectedIsland,
    areaBonus,
    favoriteBerries: resolved.favoriteBerries || baseFavBerries,
    expertSettings: resolved.expertSettings || expertSettings
  };
}

export function getEffectivePotCapacity() {
  const globalEvt = getEffectiveEventConfigForTab('mealPlanner');
  const cooking = globalEvt?.cooking || {};
  const clampedBase = getBasePotCapacity();
  plannerState.potCapacity = clampedBase;
  const potFlatBonus = Math.max(0, Number(cooking.potFlatBonus) || 0);
  const eventPotMult = (Number(cooking.potSizeMult) && Number(cooking.potSizeMult) > 0) ? Number(cooking.potSizeMult) : 1.0;
  const campMult = (plannerState.bonusGoodCamp || getIsGoodCampActive()) ? 1.5 : 1.0;
  return Math.round((clampedBase + potFlatBonus) * campMult * eventPotMult);
}

export function getDishPower(recipe, areaBonus = null) {
  if (!recipe) return 0;
  const ctx = getPlannerIslandContext();
  const areaB = (areaBonus !== null && areaBonus !== undefined) ? areaBonus : ctx.areaBonus;
  const areaMult = 1.0 + (Number(areaB) / 100.0);
  const globalDishMult = Number(ctx.globalEvt?.cooking?.dishStrengthMult) || 1.0;
  const mult = Math.max(plannerState.bonusDishMultiplier || 1.0, globalDishMult);
  const power = getRecipeEffectivePower(recipe);
  return Math.floor(power * areaMult * mult);
}

// ============================================================================
// 2. HELPER: EXTRACT ACCURATE DAILY INGREDIENT YIELDS (INCL. SKILLS & BONUSES)
// ============================================================================
export function getMonDailyIngredients(mon, externalHB = null) {
  const isCampActive = plannerState.bonusGoodCamp || getIsGoodCampActive();
  const ctx = getPlannerIslandContext();
  const lvl = getEffectiveMonLevel(mon);
  const soloEnergyMode = getSoloEnergyMode();
  const useExplicitTeamHB = externalHB !== null && externalHB !== undefined;
  const effExternalHB = useExplicitTeamHB ? Math.max(0, Number(externalHB) || 0) : 0;
  const effHBMode = 'self';
  const customSkill = mon['Main Skill'] || mon.mainSkill || mon.customSkill || null;
  const ingA = mon['Ingredient A'] || null;
  const ingB = mon['Ingredient B'] || '';
  const ingC = mon['Ingredient C'] || '';
  const globalEvtSig = ctx.globalEvt ? JSON.stringify({
    r: ctx.globalEvt.rules || [],
    c: ctx.globalEvt.cooking || {},
    ob: ctx.globalEvt.overrideBerries || null,
    oe: ctx.globalEvt.overrideExpert || null
  }) : 'noevt';
  const expSig = ctx.expertSettings
    ? `${ctx.expertSettings.island || ''}|${ctx.expertSettings.mainBerry || ''}|${(ctx.expertSettings.subBerries || []).join(',')}|${ctx.expertSettings.bonus || ''}`
    : 'noexp';

  const cacheKey = [
    mon.id || (mon.Pokemon + '_' + mon.Nickname),
    lvl,
    mon.Nature || 'Hardy',
    isMonMinted(mon) ? 'm1' : 'm0',
    parseInt(mon['Skill Seeds']) || 0,
    parseInt(mon.Evolutions) || 0,
    customSkill || '',
    ingA || '',
    ingB,
    ingC,
    ctx.selectedIsland,
    ctx.areaBonus,
    (ctx.favoriteBerries || []).join(','),
    expSig,
    isMaxSkillInvestment ? 'ms1' : 'ms0',
    soloEnergyMode,
    effHBMode,
    'hb' + effExternalHB,
    plannerState.bonusExtraIng ? 'ing1' : 'ing0',
    plannerState.bonusSkillRate ? 'sk15' : 'sk10',
    plannerState.bonusSkillLevel,
    plannerState.bonusSpeedBoost,
    isCampActive ? 'camp1' : 'camp0',
    plannerState.countIngredientMagnet ? 'mag1' : 'mag0',
    globalEvtSig
  ].join('_');

  if (cachedMonYields.has(cacheKey)) {
    return cachedMonYields.get(cacheKey);
  }

  const species = mon.Pokemon || mon.name || mon.species;
  const stats = getPokemonStats(species);
  if (!stats) return {};

  const nature = resolveEffectiveNature(mon.Nature || 'Hardy', isMonMinted(mon));
  let subskills = [];
  try {
    subskills = typeof mon.Subskills === 'string' ? JSON.parse(mon.Subskills) : (mon.Subskills || []);
  } catch (e) {
    subskills = [];
  }
  const evos = parseInt(mon.Evolutions) || 0;
  const seeds = parseInt(mon['Skill Seeds']) || 0;

  // Event config for calcProduction (merge Global Event Planner rules + local quick bonuses with enabled: true)
  const localRules = [];
  if (plannerState.bonusExtraIng) {
    localRules.push({ enabled: true, extraIngDrop: 1 });
  }
  if (plannerState.bonusSkillRate) {
    localRules.push({ enabled: true, skillTriggerMult: 1.5 });
  }
  if (plannerState.bonusSkillLevel > 0) {
    localRules.push({ enabled: true, skillLevelBoost: plannerState.bonusSkillLevel });
  }

  const eventConfig = {
    ...(ctx.globalEvt || {}),
    rules: [
      ...((ctx.globalEvt && Array.isArray(ctx.globalEvt.rules)) ? ctx.globalEvt.rules : []),
      ...localRules
    ],
    isGoodCamp: isCampActive,
    _externalHBStacks: effExternalHB,
    _hbMode: effHBMode,
    _energyMode: soloEnergyMode
  };

  const prod = calcProduction(
    stats.name, lvl, nature, subskills, ingB, ingC,
    evos, seeds, ctx.favoriteBerries, ctx.areaBonus,
    isMaxSkillInvestment, activeMealIngredients, ctx.expertSettings,
    eventConfig, customSkill, ingA
  );

  // Speed multiplier adjustment (-10% interval = 1/0.90 = 1.111x; -25% interval = 1/0.75 = 1.333x)
  let speedMultiplier = 1.0;
  if (plannerState.bonusSpeedBoost > 0 && plannerState.bonusSpeedBoost < 1) {
    speedMultiplier *= (1 / (1 - plannerState.bonusSpeedBoost));
  }

  const yields = {};

  if (prod && !prod.error) {
    // 1. Direct slot yields
    if (Array.isArray(prod.slotYields)) {
      prod.slotYields.forEach(s => {
        if (s && s.name && s.amount > 0) {
          yields[s.name] = (yields[s.name] || 0) + (s.amount * speedMultiplier);
        }
      });
    }

    // 2. Skill yields (Ingredient Draw S, Super Luck, Hyper Cutter, Plus/Minus, Ingredient Magnet S, Bulk Up, Present)
    if (Array.isArray(prod.skillYields)) {
      prod.skillYields.forEach(y => {
        // Specific Draw Skills (Sandslash, Crustle, Ribombee, Hawlucha, Mawile, Honchkrow) & Plus Slot A
        if (y.isDrawSkill && Array.isArray(y.drawPool) && y.drawShare > 0) {
          y.drawPool.forEach(ingName => {
            yields[ingName] = (yields[ingName] || 0) + (y.drawShare * speedMultiplier);
          });
        }
        // Random Ingredient Skills (Ingredient Magnet S / Present / Bulk Up) split across all 20 ingredients
        else if (plannerState.countIngredientMagnet && y.type === 'ingredients' && !y.isDrawSkill && y.dailyYield > 0) {
          const avgPerIng = (y.dailyYield * speedMultiplier) / ALL_INGREDIENTS_LIST.length;
          ALL_INGREDIENTS_LIST.forEach(ing => {
            yields[ing.name] = (yields[ing.name] || 0) + avgPerIng;
          });
          yields._magnetYield = (yields._magnetYield || 0) + (y.dailyYield * speedMultiplier);
        }
        // Pot Expansion Skills (Cooking Power-Up S / Minus / Mystical Fire)
        else if (y.type === 'pot_expansion' || (y.formatted && y.formatted.includes('Pot'))) {
          yields._potExpansion = (yields._potExpansion || 0) + (y.dailyYield * speedMultiplier);
        }
      });
    }

    // Direct fallback check from actualIngredients
    if (Array.isArray(prod.actualIngredients)) {
      prod.actualIngredients.forEach(i => {
        if (i && i.name && i.dailyYield > 0 && !yields[i.name]) {
          yields[i.name] = i.dailyYield * speedMultiplier;
        }
      });
    }
  }

  // Fallback to table amounts if calcProduction returned nothing
  if (Object.keys(yields).length === 0) {
    ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach((k, idx) => {
      const ingName = mon[k];
      const amtKey = idx === 0 ? 'Amount A' : idx === 1 ? 'Amount B' : 'Amount C';
      const amt = parseFloat(mon[amtKey]) || 0;
      if (ingName && amt > 0) {
        yields[ingName] = (yields[ingName] || 0) + amt;
      }
    });
  }

  cachedMonYields.set(cacheKey, yields);
  return yields;
}

export function invalidateYieldCache() {
  cachedMonYields.clear();
  persistentSimCache.clear();
  lastSimCacheSig = '';
}

// Shared Filter Roster modal state for Meal & Recipe Planner
const mealFilterSets = {
  ingredients: new Set(),
  skills: new Set(),
  types: new Set(),
  specialties: new Set(),
  subskills: new Set(),
  tags: new Set()
};

function getMealActiveFilterCount() {
  return mealFilterSets.ingredients.size + mealFilterSets.skills.size + mealFilterSets.types.size +
    mealFilterSets.specialties.size + mealFilterSets.subskills.size + mealFilterSets.tags.size;
}

function getTypeBerryIcon(typeName) {
  const target = String(typeName || '').toLowerCase();
  const entry = Object.entries(BERRY_DATA || {}).find(([, info]) => String(info?.type || '').toLowerCase() === target);
  const bKey = entry ? entry[0] : 'oran';
  return `assets/berries/${bKey}.png`;
}

function isGroupFilterActive() {
  return plannerState.groupMode === 'island' ||
    (plannerState.groupMode === 'types' && plannerState.selectedTypes.length > 0) ||
    getMealActiveFilterCount() > 0 ||
    (plannerState.filterTypeOrIsland && plannerState.filterTypeOrIsland !== 'ALL') ||
    (plannerState.filterCustomTag && plannerState.filterCustomTag !== 'ALL');
}

function getActiveGroupLabel() {
  if (plannerState.groupMode === 'island') {
    return `${currentIsland} Fav`;
  }
  if (plannerState.groupMode === 'types' && plannerState.selectedTypes.length > 0) {
    return plannerState.selectedTypes.length <= 2
      ? plannerState.selectedTypes.join(' + ')
      : `${plannerState.selectedTypes[0]} +${plannerState.selectedTypes.length - 1}`;
  }
  if (getMealActiveFilterCount() > 0) return 'Filtered Group';
  return 'Full Box';
}

function clearMealFilterSets() {
  Object.values(mealFilterSets).forEach(s => s.clear());
  plannerState.filterTypeOrIsland = 'ALL';
  plannerState.filterCustomTag = 'ALL';
  plannerState.groupMode = 'all';
  plannerState.selectedTypes = [];
  plannerState.typePopoverOpen = false;
  persistentSimCache.clear();
}

// Helper: Check if mon matches the active filter
export function isMonMatchingFilter(mon, filterTypeOrIsland, filterCustomTag) {
  const monIdStr = String(mon.id);
  if (plannerState.excludedMonIds.some(x => String(x) === monIdStr)) return false;

  const species = mon.Pokemon || mon.name || mon.species;
  const stats = getPokemonStats(species);

  // Quick Group Focus checks (Island Favored Berries or Picked Types)
  if (plannerState.groupMode === 'island') {
    const ctx = getPlannerIslandContext();
    const favs = Array.isArray(ctx.favoriteBerries) ? ctx.favoriteBerries : [];
    if (favs.length > 0 && (!stats || !favs.includes(stats.berry))) return false;
  } else if (plannerState.groupMode === 'types' && plannerState.selectedTypes.length > 0) {
    const bKey = (stats?.berry || '').toLowerCase();
    const mType = BERRY_DATA[bKey] ? BERRY_DATA[bKey].type : (mon.Type || '');
    if (!plannerState.selectedTypes.some(t => t.toLowerCase() === String(mType).toLowerCase())) return false;
  }

  // Shared Filter Roster modal checks (OR within each category, AND across categories)
  if (mealFilterSets.types.size > 0) {
    const bKey = (stats?.berry || '').toLowerCase();
    const mType = BERRY_DATA[bKey] ? BERRY_DATA[bKey].type : (mon.Type || '');
    if (![...mealFilterSets.types].some(t => t.toLowerCase() === String(mType).toLowerCase())) return false;
  }
  if (mealFilterSets.specialties.size > 0) {
    const sp = stats?.specialty || mon.Specialty || '';
    if (![...mealFilterSets.specialties].some(s => s.toLowerCase() === String(sp).toLowerCase())) return false;
  }
  if (mealFilterSets.ingredients.size > 0) {
    const mIngs = [mon['Ingredient A'], mon['Ingredient B'], mon['Ingredient C']].filter(Boolean);
    if (![...mealFilterSets.ingredients].some(i => mIngs.includes(i))) return false;
  }
  if (mealFilterSets.skills.size > 0) {
    const sk = String(mon['Main Skill'] || (typeof stats?.main_skill === 'object' ? stats.main_skill.name : stats?.main_skill) || '').toLowerCase();
    if (![...mealFilterSets.skills].some(f => sk.includes(f.toLowerCase()))) return false;
  }
  if (mealFilterSets.subskills.size > 0) {
    let subs = [];
    try { subs = typeof mon.Subskills === 'string' ? JSON.parse(mon.Subskills) : (mon.Subskills || []); } catch (e) { subs = []; }
    const sNames = subs.map(s => s?.name).filter(Boolean);
    if (![...mealFilterSets.subskills].some(req => sNames.includes(req))) return false;
  }
  if (mealFilterSets.tags.size > 0) {
    const tags = Array.isArray(mon.tags) ? mon.tags : [];
    if (![...mealFilterSets.tags].some(t => tags.includes(t))) return false;
  }

  // Custom tag check
  if (filterCustomTag && filterCustomTag !== 'ALL') {
    const tags = Array.isArray(mon.tags) ? mon.tags : [];
    if (!tags.includes(filterCustomTag)) return false;
  }

  // Type or Island check
  if (!filterTypeOrIsland || filterTypeOrIsland === 'ALL') return true;
  if (!stats) return false;

  const berryName = stats.berry || '';
  const berryKey = berryName.toLowerCase();
  const monType = BERRY_DATA[berryKey] ? BERRY_DATA[berryKey].type : (mon.Type || '');

  // Check if filter is an Island
  if (ISLAND_DB[filterTypeOrIsland]) {
    const island = ISLAND_DB[filterTypeOrIsland];
    if (Array.isArray(island.berries)) {
      return island.berries.includes(berryName);
    }
    const activeFavs = getActiveFavoriteBerries();
    if (currentIsland === filterTypeOrIsland && Array.isArray(activeFavs) && activeFavs.length > 0) {
      return activeFavs.includes(berryName);
    }
    return true;
  }

  // Check if filter is a Pokémon Type
  return monType.toLowerCase() === filterTypeOrIsland.toLowerCase();
}

// ============================================================================
// 3. FAST & ROBUST COMBINATORIAL MEAL TEAM SOLVER
// ============================================================================
export function solveMealTeam({
  recipe,
  batchMultiplier = 3,
  windowDays = null,
  strategy = 'power',
  allRoster = [],
  filterTypeOrIsland = 'ALL',
  filterCustomTag = 'ALL',
  pinnedMonIds = [],
  excludedMonIds = [],
  allowOffTypeBypass = true,
  maxOffTypeAllowed = null
}) {
  const resolvedMaxOff = (maxOffTypeAllowed !== null && maxOffTypeAllowed !== undefined)
    ? Math.max(0, Number(maxOffTypeAllowed))
    : (allowOffTypeBypass ? 5 : 0);
  const canUseOffType = resolvedMaxOff > 0;
  if (!recipe || !recipe.ingredients) {
    return {
      team: [],
      metrics: {
        coveragePct: 0,
        totalDeficit: 0,
        farmingHours: 0,
        isCompleteCoverage: false,
        deficitDetails: {},
        dailyProduced: {},
        offFilterCount: 0
      }
    };
  }

  const targetIngs = {};
  let totalRequired = 0;
  Object.keys(recipe.ingredients).forEach(ing => {
    const req = recipe.ingredients[ing] * batchMultiplier;
    targetIngs[ing] = req;
    totalRequired += req;
  });

  const excludedSet = new Set((excludedMonIds || []).map(x => String(x)));
  const pinnedSet = new Set((pinnedMonIds || []).map(x => String(x)));

  // Separate allRoster into on-filter and off-filter sets (excluding blacklisted)
  const availableRoster = allRoster.filter(m => !excludedSet.has(String(m.id)));
  const onFilterRoster = [];
  const offFilterRoster = [];

  availableRoster.forEach(mon => {
    if (isMonMatchingFilter(mon, filterTypeOrIsland, filterCustomTag)) {
      onFilterRoster.push(mon);
    } else {
      offFilterRoster.push(mon);
    }
  });

  // Extract pinned Pokémon (always kept in team)
  const pinnedMons = availableRoster.filter(m => pinnedSet.has(String(m.id)));
  const pinnedMonObjSet = new Set(pinnedMons);

  // Round-robin balanced candidate pool across ALL required ingredients so no ingredient's
  // top producers are ever truncated on multi-ingredient dishes or 3-meal combined plans.
  const targetIngKeys = Object.keys(targetIngs);
  const perIngRanked = targetIngKeys.map(ing => {
    const rankedOn = onFilterRoster
      .filter(m => !pinnedMonObjSet.has(m) && (getMonDailyIngredients(m)[ing] || 0) > 0.05)
      .sort((a, b) => (getMonDailyIngredients(b)[ing] || 0) - (getMonDailyIngredients(a)[ing] || 0));
    const rankedOff = canUseOffType
      ? offFilterRoster
          .filter(m => !pinnedMonObjSet.has(m) && (getMonDailyIngredients(m)[ing] || 0) > 0.05)
          .sort((a, b) => (getMonDailyIngredients(b)[ing] || 0) - (getMonDailyIngredients(a)[ing] || 0))
      : [];
    return { ing, rankedOn, rankedOff };
  });

  const nonPinnedList = [];
  const addedSet = new Set();
  const MAX_POOL = 12;
  const tryAdd = (m) => {
    if (!m || addedSet.has(m) || pinnedMonObjSet.has(m) || nonPinnedList.length >= MAX_POOL) return;
    addedSet.add(m);
    nonPinnedList.push(m);
  };

  // Pass 1..3: round-robin #1, #2, #3 on-filter producer per required ingredient
  for (let rank = 0; rank < 3 && nonPinnedList.length < MAX_POOL; rank++) {
    for (let i = 0; i < perIngRanked.length && nonPinnedList.length < MAX_POOL; i++) {
      tryAdd(perIngRanked[i].rankedOn[rank]);
    }
  }
  // Pass 4..5: round-robin #1, #2 off-filter producer per required ingredient (when off-type allowed)
  if (canUseOffType) {
    for (let rank = 0; rank < 2 && nonPinnedList.length < MAX_POOL; rank++) {
      for (let i = 0; i < perIngRanked.length && nonPinnedList.length < MAX_POOL; i++) {
        tryAdd(perIngRanked[i].rankedOff[rank]);
      }
    }
  }
  // Pass 6: top multi-ingredient total coverage specialists for remaining slots
  if (nonPinnedList.length < MAX_POOL) {
    const poolSource = canUseOffType ? availableRoster : onFilterRoster;
    const multiRanked = poolSource
      .filter(m => !pinnedMonObjSet.has(m) && !addedSet.has(m))
      .map(m => {
        const y = getMonDailyIngredients(m);
        let cov = 0;
        for (let k = 0; k < targetIngKeys.length; k++) {
          const ing = targetIngKeys[k];
          cov += Math.min(targetIngs[ing], y[ing] || 0);
        }
        return { m, cov };
      })
      .filter(x => x.cov > 0.05)
      .sort((a, b) => b.cov - a.cov);
    for (let i = 0; i < multiRanked.length && nonPinnedList.length < MAX_POOL; i++) {
      tryAdd(multiRanked[i].m);
    }
  }

  const candidatePool = [...pinnedMons, ...nonPinnedList];
  const effectivePotCap = getEffectivePotCapacity();
  const potNeededPerCook = Math.max(0, (recipe.potSize || 15) - effectivePotCap);

  if (candidatePool.length === 0) {
    const emptyDeficitDetails = {};
    Object.keys(targetIngs).forEach(ing => {
      emptyDeficitDetails[ing] = {
        req: targetIngs[ing],
        produced: 0,
        deficit: targetIngs[ing]
      };
    });
    return {
      team: [],
      metrics: {
        coveragePct: 0,
        totalDeficit: totalRequired,
        farmingHours: Infinity,
        offFilterCount: 0,
        dailyProduced: {},
        isCompleteCoverage: false,
        potNeededPerCook,
        effectivePotCap,
        teamPotExpansion: 0,
        potCovered: potNeededPerCook <= 0,
        deficitDetails: emptyDeficitDetails
      }
    };
  }

  // Evaluate candidate teams from 0 extra slots up to neededSlots (leaving unnecessary slots as Flex Slots)
  const onFilterSet = new Set(onFilterRoster);
  const nonPinnedCandidates = nonPinnedList;
  const maxTeamSlots = 5;
  const neededSlots = Math.max(0, maxTeamSlots - pinnedMons.length);
  const resolvedWindowDays = (windowDays !== null && windowDays !== undefined && Number(windowDays) > 0)
    ? Number(windowDays)
    : (batchMultiplier === 1 ? (1 / 3) : (batchMultiplier === 21 ? 7 : 1));
  const windowHours = resolvedWindowDays * 24;
  const windowRatio = resolvedWindowDays;

  // Precompute per-candidate metadata ONCE (zero JSON.parse or cache-key building inside combo loop!)
  const candMeta = new Map();
  const allPoolMons = [...pinnedMons, ...nonPinnedCandidates];
  for (let i = 0; i < allPoolMons.length; i++) {
    const m = allPoolMons[i];
    if (candMeta.has(m)) continue;
    let subs = [];
    try { subs = typeof m.Subskills === 'string' ? JSON.parse(m.Subskills) : (m.Subskills || []); } catch (e) {}
    const lvl = getEffectiveMonLevel(m);
    const hasHB = subs.some(sk => (sk.name === 'Helping Bonus' || (sk.name && sk.name.toLowerCase().includes('helping bonus'))) && isSubskillUnlocked(sk, lvl));
    candMeta.set(m, {
      sFlag: getSpecialFlag(m.Pokemon || m.name || m.species),
      hasHB,
      isOff: !onFilterSet.has(m),
      yieldsByHB: [null, null, null, null, null]
    });
  }
  const getCachedCandYield = (m, extHB) => {
    const meta = candMeta.get(m);
    const idx = Math.max(0, Math.min(4, extHB));
    if (!meta.yieldsByHB[idx]) meta.yieldsByHB[idx] = getMonDailyIngredients(m, idx);
    return meta.yieldsByHB[idx];
  };

  let bestTeam = null;
  let bestScore = -Infinity;
  let bestMetrics = null;

  // Generate combinations helper
  function getCombinations(arr, k) {
    if (k === 0) return [[]];
    if (arr.length < k) return [];
    const result = [];
    function backtrack(start, combo) {
      if (combo.length === k) {
        result.push([...combo]);
        return;
      }
      for (let i = start; i < arr.length; i++) {
        combo.push(arr[i]);
        backtrack(i + 1, combo);
        combo.pop();
      }
    }
    backtrack(0, []);
    return result;
  }

  const maxPossible = Math.min(neededSlots, nonPinnedCandidates.length);
  const pinnedOffCount = pinnedMons.reduce((acc, m) => acc + (onFilterSet.has(m) ? 0 : 1), 0);
  const effectiveOffCap = Math.max(resolvedMaxOff, pinnedOffCount);
  // Test smaller team sizes first across ALL strategies so we never stuff Flex Slots with unneeded helpers
  const sizesToTest = Array.from({ length: maxPossible + 1 }, (_, i) => i);

  for (const extraCount of sizesToTest) {
    if ((strategy === 'slots' || strategy === 'efficiency') && bestMetrics && bestMetrics.isCompleteCoverage) {
      break;
    }

    const combos = getCombinations(nonPinnedCandidates, extraCount);

    for (let ci = 0; ci < combos.length; ci++) {
      const combo = combos[ci];
      const fullTeam = pinnedMons.length > 0 ? [...pinnedMons, ...combo] : combo;
      const tLen = fullTeam.length;
      if (tLen === 0) continue;

      // Strictly enforce Off-Type Allowance (Pure = 0, +1 Off = 1, +2 Off = 2, Any = 5)
      let quickOffCnt = 0;
      for (let i = 0; i < tLen; i++) {
        if (candMeta.get(fullTeam[i]).isOff) quickOffCnt++;
      }
      if (quickOffCnt > effectiveOffCap) continue;

      // Enforce 1-Special-Pokemon-per-team rule (with Latios + Latias Eon Duo exception)
      const f0 = tLen > 0 ? candMeta.get(fullTeam[0]).sFlag : 0;
      const f1 = tLen > 1 ? candMeta.get(fullTeam[1]).sFlag : 0;
      const f2 = tLen > 2 ? candMeta.get(fullTeam[2]).sFlag : 0;
      const f3 = tLen > 3 ? candMeta.get(fullTeam[3]).sFlag : 0;
      const f4 = tLen > 4 ? candMeta.get(fullTeam[4]).sFlag : 0;
      if (!isLegalSpecialTeam(f0, f1, f2, f3, f4)) continue;

      // Count total Helping Bonus on this fullTeam using precomputed hasHB
      let countHB = 0;
      for (let i = 0; i < tLen; i++) {
        if (candMeta.get(fullTeam[i]).hasHB) countHB++;
      }

      const dailyProduced = {};
      for (let k = 0; k < targetIngKeys.length; k++) dailyProduced[targetIngKeys[k]] = 0;

      let offFilterCount = 0;
      let teamMagnetSurplus = 0;
      let teamPotExpansion = 0;
      for (let i = 0; i < tLen; i++) {
        const mon = fullTeam[i];
        const meta = candMeta.get(mon);
        const extHB = countHB - (meta.hasHB ? 1 : 0);
        const yields = getCachedCandYield(mon, extHB);
        for (let k = 0; k < targetIngKeys.length; k++) {
          const ing = targetIngKeys[k];
          dailyProduced[ing] += (yields[ing] || 0);
        }
        if (yields._magnetYield) teamMagnetSurplus += yields._magnetYield;
        if (yields._potExpansion) teamPotExpansion += yields._potExpansion;
        if (meta.isOff) offFilterCount++;
      }

      // Pure ingredient deficit and farming time (never distorted by pot deficit)
      let totalDeficit = 0;
      let maxHours = 0;
      const deficitDetails = {};

      for (let k = 0; k < targetIngKeys.length; k++) {
        const ing = targetIngKeys[k];
        const req = targetIngs[ing];
        const prodDaily = dailyProduced[ing];
        const windowProduced = prodDaily * windowRatio;
        const def = req > windowProduced ? (req - windowProduced) : 0;
        deficitDetails[ing] = { req, produced: windowProduced, deficit: def };
        totalDeficit += def;

        if (prodDaily <= 0) {
          maxHours = Infinity;
        } else {
          const hoursNeeded = (req / (prodDaily / 24));
          if (hoursNeeded > maxHours) maxHours = hoursNeeded;
        }
      }

      // Track pot expansion requirement separately as informational metadata
      const totalPotNeeded = potNeededPerCook * batchMultiplier;
      const windowPotProduced = teamPotExpansion * (windowHours / 24);
      const potCovered = potNeededPerCook <= 0 || windowPotProduced >= totalPotNeeded;

      const coveragePct = totalRequired > 0
        ? Math.max(0, Math.min(100, ((totalRequired - totalDeficit) / totalRequired) * 100))
        : 100;

      // Scoring: Coverage -> On-Filter -> Strategy (Speed/Power vs Fewest Slots / Efficiency) while preserving Flex Slots
      const freeSlotBonus = (5 - fullTeam.length) * ((strategy === 'slots' || strategy === 'efficiency') ? 2500 : 120);
      let score = (coveragePct * 100000) - (offFilterCount * 5000) + freeSlotBonus;
      if (strategy === 'speed' || strategy === 'power') {
        const speedBonus = isFinite(maxHours) ? Math.max(0, 1000 - maxHours * 8) : -5000;
        score += speedBonus;
      }

      if (score > bestScore) {
        bestScore = score;
        bestTeam = fullTeam;
        bestMetrics = {
          coveragePct,
          totalDeficit,
          farmingHours: maxHours,
          offFilterCount,
          dailyProduced,
          teamMagnetSurplus,
          teamPotExpansion,
          potNeededPerCook,
          effectivePotCap,
          potCovered,
          deficitDetails,
          isCompleteCoverage: totalDeficit <= 0.001
        };
      }
    }
  }

  // Format final team members with contribution badges
  let finalHBCount = 0;
  (bestTeam || []).forEach(m => {
    let subs = [];
    try { subs = typeof m.Subskills === 'string' ? JSON.parse(m.Subskills) : (m.Subskills || []); } catch(e){}
    const lvl = getEffectiveMonLevel(m);
    if (subs.some(sk => (sk.name === 'Helping Bonus' || (sk.name && sk.name.toLowerCase().includes('helping bonus'))) && isSubskillUnlocked(sk, lvl))) {
      finalHBCount++;
    }
  });

  const formattedTeam = (bestTeam || []).map((mon, idx) => {
    let subs = [];
    try { subs = typeof mon.Subskills === 'string' ? JSON.parse(mon.Subskills) : (mon.Subskills || []); } catch(e){}
    const lvl = getEffectiveMonLevel(mon);
    const hasOwnHB = subs.some(sk => (sk.name === 'Helping Bonus' || (sk.name && sk.name.toLowerCase().includes('helping bonus'))) && isSubskillUnlocked(sk, lvl));
    const extHB = finalHBCount - (hasOwnHB ? 1 : 0);
    const yields = getMonDailyIngredients(mon, extHB);
    const isPinned = pinnedSet.has(String(mon.id));
    const isOffFilter = !onFilterRoster.includes(mon);

    let topIng = '';
    let topAmt = 0;
    Object.keys(targetIngs).forEach(ing => {
      const amt = yields[ing] || 0;
      if (amt > topAmt) {
        topAmt = amt;
        topIng = ing;
      }
    });

    return {
      mon,
      idx,
      effLvl: lvl,
      color: TEAM_COLORS[idx % TEAM_COLORS.length],
      isPinned,
      isOffFilter,
      offFilterCovers: isOffFilter ? topIng : null,
      yields
    };
  });

  const fallbackDeficitDetails = {};
  Object.keys(targetIngs).forEach(ing => {
    fallbackDeficitDetails[ing] = {
      req: targetIngs[ing],
      produced: 0,
      deficit: targetIngs[ing]
    };
  });

  return {
    team: formattedTeam,
    metrics: bestMetrics || {
      coveragePct: 0,
      totalDeficit: totalRequired,
      farmingHours: Infinity,
      isCompleteCoverage: false,
      offFilterCount: 0,
      dailyProduced: {},
      teamPotExpansion: 0,
      potNeededPerCook,
      effectivePotCap,
      potCovered: potNeededPerCook <= 0,
      deficitDetails: fallbackDeficitDetails
    }
  };
}

// ============================================================================
// 4. MAIN RENDER FUNCTION: UNIFIED MEAL & RECIPE PLANNER TAB
// ============================================================================
export function renderMealRecipePlannerTab() {
  const container = document.getElementById('meal-recipe-container');
  if (!container) return;

  // Sync with global Good Camp ticket state
  plannerState.bonusGoodCamp = getIsGoodCampActive();

  const currentRoster = getCurrentRoster();
  const allRecipes = window.RECIPES_DATA || [];

  if (!currentRoster || currentRoster.length === 0) {
    container.innerHTML = `
      <div class="meal-empty-card">
        <p>No Pokémon roster found. Upload or save your roster to run the Meal &amp; Recipe Planner.</p>
      </div>
    `;
    return;
  }

  // 1. Filtered Roster for Ingredient Pool
  const filteredRoster = currentRoster.filter(m => isMonMatchingFilter(m, plannerState.filterTypeOrIsland, plannerState.filterCustomTag));

  // Compute live ingredient production pool and top 3 producers per ingredient
  const ingPoolMaxMap = {};
  const ingProducersMap = {};
  ALL_INGREDIENTS_LIST.forEach(ing => {
    ingPoolMaxMap[ing.name] = 0;
    ingProducersMap[ing.name] = [];
  });

  filteredRoster.forEach(mon => {
    const yields = getMonDailyIngredients(mon);
    ALL_INGREDIENTS_LIST.forEach(ing => {
      const amt = yields[ing.name] || 0;
      if (amt > 0.05) {
        ingPoolMaxMap[ing.name] = (ingPoolMaxMap[ing.name] || 0) + amt;
        ingProducersMap[ing.name].push({ mon, amt });
      }
    });
  });

  // Filter 0/d ingredients out completely and sort High -> Low
  const visibleIngPool = ALL_INGREDIENTS_LIST
    .map(ing => ({
      name: ing.name,
      slug: ing.slug,
      totalYield: ingPoolMaxMap[ing.name] || 0,
      topProducers: (ingProducersMap[ing.name] || []).sort((a, b) => b.amt - a.amt).slice(0, 3)
    }))
    .filter(item => item.totalYield > 0.05)
    .sort((a, b) => b.totalYield - a.totalYield);

  // 2. Filter and Sort Recipes
  const effectivePot = getEffectivePotCapacity();

  // Category, Search, Fits Pot, Min Strength & Ingredient Filters
  let visibleRecipes = allRecipes.filter(r => {
    if (plannerState.selectedCategory !== 'ALL' && r.category !== plannerState.selectedCategory) return false;
    if (plannerState.dishFitsPotOnly && (r.potSize || 0) > effectivePot) return false;
    if (plannerState.dishMinPower > 0 && getDishPower(r) < plannerState.dishMinPower) return false;
    if (plannerState.dishFilterIngs.length > 0) {
      const rIngs = Object.keys(r.ingredients || {});
      if (!plannerState.dishFilterIngs.every(reqIng => rIngs.includes(reqIng))) return false;
    }
    if (plannerState.recipeSearchQuery) {
      const q = plannerState.recipeSearchQuery.toLowerCase().trim();
      const matchName = r.name.toLowerCase().includes(q);
      const matchIng = Object.keys(r.ingredients || {}).some(i => i.toLowerCase().includes(q));
      if (!matchName && !matchIng) return false;
    }
    return true;
  });

  // Pre-solve simulation cache persisted across warm tab switches (keyed by full solver environment signature)
  const ctxForSig = getPlannerIslandContext();
  const solverSig = [
    currentRoster.length,
    currentRoster.map(m => `${m.id || ''}:${m.Level || ''}`).join(','),
    getBenchmarkLevel(),
    ctxForSig.selectedIsland,
    ctxForSig.areaBonus,
    (ctxForSig.favoriteBerries || []).join(','),
    isMaxSkillInvestment ? 1 : 0,
    getSoloEnergyMode(),
    plannerState.filterTypeOrIsland,
    plannerState.filterCustomTag,
    plannerState.groupMode,
    plannerState.selectedTypes.join(','),
    plannerState.maxOffTypeAllowed,
    [...mealFilterSets.types].join(','),
    [...mealFilterSets.specialties].join(','),
    [...mealFilterSets.ingredients].join(','),
    [...mealFilterSets.skills].join(','),
    [...mealFilterSets.subskills].join(','),
    [...mealFilterSets.tags].join(','),
    plannerState.pinnedMonIds.join(','),
    plannerState.excludedMonIds.join(','),
    plannerState.targetFarmingWindow,
    plannerState.optimizationStrategy,
    effectivePot,
    plannerState.bonusExtraIng ? 1 : 0,
    plannerState.bonusSkillRate ? 1 : 0,
    plannerState.bonusSkillLevel,
    plannerState.bonusSpeedBoost,
    plannerState.bonusGoodCamp ? 1 : 0,
    plannerState.countIngredientMagnet ? 1 : 0,
    ctxForSig.globalEvt ? JSON.stringify(ctxForSig.globalEvt.rules || []) : ''
  ].join('|');

  if (solverSig !== lastSimCacheSig) {
    persistentSimCache.clear();
    lastSimCacheSig = solverSig;
  }

  function getCachedSim(recipe, overrideMaxOff = null) {
    const offKey = overrideMaxOff !== null ? `::off${overrideMaxOff}` : '';
    const cacheKey = `${recipe.name}${offKey}`;
    if (!persistentSimCache.has(cacheKey)) {
      const effMaxOff = overrideMaxOff !== null ? overrideMaxOff : plannerState.maxOffTypeAllowed;
      const sim = solveMealTeam({
        recipe,
        batchMultiplier: plannerState.targetFarmingWindow,
        strategy: plannerState.optimizationStrategy,
        allRoster: currentRoster,
        filterTypeOrIsland: plannerState.filterTypeOrIsland,
        filterCustomTag: plannerState.filterCustomTag,
        pinnedMonIds: plannerState.pinnedMonIds,
        excludedMonIds: plannerState.excludedMonIds,
        allowOffTypeBypass: effMaxOff > 0,
        maxOffTypeAllowed: effMaxOff
      });
      persistentSimCache.set(cacheKey, sim);
    }
    return persistentSimCache.get(cacheKey);
  }

  // Makeable filter
  if (plannerState.showOnlyMakeable) {
    visibleRecipes = visibleRecipes.filter(r => {
      const res = getCachedSim(r);
      return res.metrics.isCompleteCoverage;
    });
  }

  // AUTO-SORT DISHES: 3 Value-Driven Lenses (Power | Efficiency Str/Slot-Hr | Str/Slot)
  const cooksInWindow = Math.max(1, Number(plannerState.targetFarmingWindow) || 3);
  const getEfficiencyStrPerSlotHr = (recipe, sim) => {
    const pwr = getDishPower(recipe) * cooksInWindow;
    const slots = Math.max(1, (sim?.team || []).length);
    const hrs = (sim?.metrics?.farmingHours && isFinite(sim.metrics.farmingHours)) ? Math.max(0.5, sim.metrics.farmingHours) : Infinity;
    return isFinite(hrs) ? (pwr / (slots * hrs)) : 0;
  };

  visibleRecipes.sort((a, b) => {
    const simA = getCachedSim(a);
    const simB = getCachedSim(b);

    const covA = simA.metrics.isCompleteCoverage ? 1 : 0;
    const covB = simB.metrics.isCompleteCoverage ? 1 : 0;

    // 1. Complete coverage first
    if (covA !== covB) return covB - covA;

    const pA = getDishPower(a);
    const pB = getDishPower(b);
    const sA = Math.max(1, (simA.team || []).length);
    const sB = Math.max(1, (simB.team || []).length);

    // 2. Strategy sort
    if (plannerState.optimizationStrategy === 'efficiency') {
      const eA = getEfficiencyStrPerSlotHr(a, simA);
      const eB = getEfficiencyStrPerSlotHr(b, simB);
      if (Math.abs(eB - eA) > 1) return eB - eA;
    } else if (plannerState.optimizationStrategy === 'slots') {
      const psA = pA / sA;
      const psB = pB / sB;
      if (Math.abs(psB - psA) > 1) return psB - psA;
    }

    // Default tie-breaker: Highest Dish Power Descending
    return pB - pA;
  });

  // Live Group Insight Banner: Pure Group (0 Off-Type) vs Unlocked with +1 Off-Type
  const groupActive = isGroupFilterActive();
  const groupLabel = getActiveGroupLabel();
  let groupInsightData = null;
  if (groupActive) {
    const catPool = allRecipes.filter(r => {
      if (plannerState.selectedCategory !== 'ALL' && r.category !== plannerState.selectedCategory) return false;
      if (plannerState.dishFitsPotOnly && (r.potSize || 0) > effectivePot) return false;
      return true;
    });
    let bestPure = null;
    let bestPlusOne = null;
    catPool.forEach(r => {
      const pwr = getDishPower(r);
      const s0 = getCachedSim(r, 0);
      if (s0?.metrics?.isCompleteCoverage && (!bestPure || pwr > bestPure.pwr)) {
        bestPure = { recipe: r, sim: s0, pwr };
      }
      const s1 = getCachedSim(r, 1);
      if (s1?.metrics?.isCompleteCoverage && (s1.metrics.offFilterCount || 0) <= 1 && (!bestPlusOne || pwr > bestPlusOne.pwr)) {
        bestPlusOne = { recipe: r, sim: s1, pwr };
      }
    });
    groupInsightData = { bestPure, bestPlusOne };
  }

  // Detect live Planned Meals from Row 1's Meals card (1–3 slots: Breakfast / Lunch / Dinner)
  const plannedSummary = (typeof window !== 'undefined' && typeof window.getPlannedMealsSummary === 'function')
    ? window.getPlannedMealsSummary()
    : [];
  const plannedMealsSig = plannedSummary.map(s => `${s.slot}:${s.name}`).join('|');
  if (plannedMealsSig !== plannerState._lastPlannedMealsSig) {
    plannerState._lastPlannedMealsSig = plannedMealsSig;
    plannerState.solvePlannedMealsMode = plannedSummary.length > 0;
  }
  if (plannedSummary.length === 0) {
    plannerState.solvePlannedMealsMode = false;
  }

  let plannedCombinedRecipe = null;
  if (plannedSummary.length > 0) {
    const combinedIngs = {};
    let totalCombinedPower = 0;
    let maxSlotPot = 0;
    const matchedDishes = [];
    plannedSummary.forEach(entry => {
      const found = allRecipes.find(r => r.name === entry.name || r.name.replace(/[""''`]/g, '').toLowerCase() === (entry.name || '').replace(/[""''`]/g, '').toLowerCase());
      if (found) {
        matchedDishes.push({ slot: entry.slot, recipe: found });
        totalCombinedPower += getDishPower(found);
        if ((found.potSize || 0) > maxSlotPot) maxSlotPot = found.potSize || 0;
        Object.entries(found.ingredients || {}).forEach(([ingName, qty]) => {
          combinedIngs[ingName] = (combinedIngs[ingName] || 0) + (Number(qty) || 0);
        });
      }
    });
    if (matchedDishes.length > 0) {
      plannedCombinedRecipe = {
        name: matchedDishes.length === 1
          ? matchedDishes[0].recipe.name
          : `Planned Meal Plan (${matchedDishes.length} Meals/Day)`,
        category: matchedDishes[0].recipe.category || 'ALL',
        potSize: maxSlotPot,
        ingredients: combinedIngs,
        basePower: totalCombinedPower,
        isPlannedCombined: true,
        plannedDishes: matchedDishes
      };
    }
  }

  // Ensure selected active recipe is valid (and respects Fits Pot when active)
  let activeRecipe = allRecipes.find(r => r.name === plannerState.selectedRecipeName || r.name.replace(/[""''`]/g, '').toLowerCase() === (plannerState.selectedRecipeName || '').replace(/[""''`]/g, '').toLowerCase());
  if (!activeRecipe || (plannerState.dishFitsPotOnly && (activeRecipe.potSize || 0) > effectivePot && visibleRecipes.length > 0)) {
    activeRecipe = visibleRecipes[0] || allRecipes[0];
    if (activeRecipe) plannerState.selectedRecipeName = activeRecipe.name;
  }

  const isSolvingPlanned = Boolean(plannerState.solvePlannedMealsMode && plannedCombinedRecipe);
  const solverTargetRecipe = isSolvingPlanned ? plannedCombinedRecipe : activeRecipe;
  const plannedBatchMult = plannerState.targetFarmingWindow === 21 ? 7 : 1;
  const plannedWindowDays = plannerState.targetFarmingWindow === 21
    ? 7
    : ((plannerState.targetFarmingWindow === 1 && plannedSummary.length === 1) ? (1 / 3) : 1);
  const activeSolvedResult = isSolvingPlanned
    ? solveMealTeam({
        recipe: plannedCombinedRecipe,
        batchMultiplier: plannedBatchMult,
        windowDays: plannedWindowDays,
        strategy: plannerState.optimizationStrategy,
        allRoster: currentRoster,
        filterTypeOrIsland: plannerState.filterTypeOrIsland,
        filterCustomTag: plannerState.filterCustomTag,
        pinnedMonIds: plannerState.pinnedMonIds,
        excludedMonIds: plannerState.excludedMonIds,
        allowOffTypeBypass: plannerState.maxOffTypeAllowed > 0,
        maxOffTypeAllowed: plannerState.maxOffTypeAllowed
      })
    : getCachedSim(activeRecipe);

  const rotationPlan = computeMealSwapRotation(
    solverTargetRecipe,
    currentRoster,
    isSolvingPlanned ? plannedBatchMult : plannerState.targetFarmingWindow,
    plannerState.excludedMonIds,
    plannerState.pinnedMonIds,
    isSolvingPlanned ? plannedWindowDays : (plannerState.targetFarmingWindow === 1 ? (1 / 3) : (plannerState.targetFarmingWindow === 21 ? 7 : 1))
  );

  // Number of recipes to display (Top 9 vs All)
  const displayLimit = plannerState.showAllRecipes ? visibleRecipes.length : 9;
  const displayedRecipes = visibleRecipes.slice(0, displayLimit);
  const hasMoreRecipes = visibleRecipes.length > 9;

  const activeIslandArt = ISLAND_ART_MAP[currentIsland] || 'assets/Islands/Greengrass_Isle.png';
  const activeBenchRaw = getBenchmarkLevel();
  const activeBenchNorm = (!activeBenchRaw || activeBenchRaw === 'current' || activeBenchRaw === 'C') ? 'C' : String(activeBenchRaw);
  const isCampOn = Boolean(getIsGoodCampActive());
  const isMaxEnergyOn = getSoloEnergyMode() === 'max';

  // Build HTML Markup (1:1 Visual Dashboard / Investment Optimizer Settings Parity)
  const html = `
    <!-- TOP SETTINGS CONFIGURATION CARD (Matches Visual Dashboard, Team Analysis & Investment Optimizer) -->
    <div class="controls-bar dashboard-controls-bar meal-header-card card">
      <!-- ROW 1: Benchmark Level | Target Island | Planned Meals (Multi-Meal) | Event Planner -->
      <div class="dashboard-ctrl-row-1 meal-ctrl-row-1">
        <div class="ctrl-subgroup benchmark-subgroup dash-bench-stacked">
          <span class="ctrl-row-label dash-bench-top-lbl">Benchmark Level</span>
          <div class="toggle-group mini-toggles" id="meal-benchmark-toggles">
            ${['C', '25', '30', '50', '60', '70', '80'].map(lvl => `
              <button type="button" class="toggle-btn meal-bench-btn ${activeBenchNorm === lvl ? 'active' : ''}" data-level="${lvl}">${lvl}</button>
            `).join('')}
          </div>
        </div>

        <div class="ctrl-subgroup island-subgroup">
          <span class="ctrl-row-label">Island:</span>
          <div class="trigger-card compact-island-card island-trigger-card" onclick="window.openIslandModal('meal-recipe-tab')" title="Change Active Island &amp; Expert Settings">
            <img class="compact-island-art active-island-art" src="${activeIslandArt}" alt="${currentIsland}" onerror="this.src='assets/Islands/Greengrass_Isle.png'" />
            <div class="island-info">
              <span class="active-island-name">${currentIsland}${currentAreaBonus ? ` (+${currentAreaBonus}%)` : ''}</span>
              <div class="island-berry-slots"></div>
            </div>
          </div>
        </div>

        <div class="ctrl-subgroup meal-subgroup">
          <span class="ctrl-row-label">Meals:</span>
          <div id="meal-tab-meal-trigger-card" class="trigger-card compact-meal-card meal-trigger-card"
            onclick="window.openMealModal && window.openMealModal()" title="Select 1–3 planned meals to solve a combined cooking team">
            <div class="meal-info">
              <div class="active-meal-icons meal-slots-icon-strip">
                <div class="meal-slot-icon-box preview-slot-1" id="meal-preview-slot-1" data-slot="1"></div>
                <div class="meal-slot-icon-box preview-slot-2" id="meal-preview-slot-2" data-slot="2"></div>
                <div class="meal-slot-icon-box preview-slot-3" id="meal-preview-slot-3" data-slot="3"></div>
              </div>
              <button type="button" class="meal-card-clear-btn"
                onclick="event.stopPropagation(); window.clearAllPlannedMeals && window.clearAllPlannedMeals();"
                title="Clear all planned meals" aria-label="Clear all planned meals">
                <svg class="meal-clear-icon" viewBox="0 0 24 24" width="13" height="13" fill="none"
                  stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18" /><path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div id="mealPlanner-event-banner" class="tab-event-status-banner dashboard-row1-event-card"></div>
      </div>

      <!-- ROW 2: Global Buff Switches (Max Skill Seeds, Good Camp, Max Energy) -->
      <div class="dashboard-ctrl-row-2 meal-ctrl-row-2">
        <button type="button" id="meal-max-skill-btn" class="pill-switch pill-max-skills has-large-icon ${isMaxSkillInvestment ? 'active' : ''}" title="Project Main Skills at maximum skill level">
          <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
          <span class="pill-label"><img src="assets/main_skill_seed.png" class="pill-label-icon" alt="" /> Max Skill Seeds</span>
        </button>

        <button type="button" id="bonus-good-camp-btn" class="pill-switch pill-good-camp has-large-icon ${isCampOn ? 'active' : ''}" title="Good Camp Ticket (+20% Speed &amp; +50% Pot Capacity)">
          <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
          <span class="pill-label"><img src="assets/good_camp_ticket.png" class="pill-label-icon" alt="" /> Good Camp</span>
        </button>

        <button type="button" id="meal-max-energy-btn" class="pill-switch pill-solo-energy has-large-icon ${isMaxEnergyOn ? 'active' : ''}" title="Max Energy (2.22x speed) vs 24h natural decay">
          <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
          <span class="pill-label"><img src="assets/icons/Sleep_Energy_Icon_S.png" class="pill-label-icon" alt="" /> Max Energy</span>
        </button>

        <button type="button" class="meal-synced-pot-pill" onclick="window.openRecipeLevelsModal && window.openRecipeLevelsModal()" title="Configured globally in Recipes &amp; Cooking Pot modal (click to edit)">
          <img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-dock-icon" alt="Pot" />
          <span>Pot: <strong>${plannerState.potCapacity}</strong>${effectivePot !== plannerState.potCapacity ? ` &rarr; <strong>${effectivePot}</strong>` : ''}</span>
        </button>

        <div class="ctrl-subgroup" style="gap:6px;">
          <span class="ctrl-row-label">Dish Type:</span>
          <div class="toggle-group mini-toggles" id="meal-top-cat-toggles">
            <button type="button" class="toggle-btn meal-cat-btn ${plannerState.selectedCategory === 'ALL' ? 'active' : ''}" data-cat="ALL"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-dock-icon" alt="" /> All</button>
            <button type="button" class="toggle-btn meal-cat-btn ${plannerState.selectedCategory === 'Curry' ? 'active' : ''}" data-cat="Curry"><img src="assets/recipes/cutsukiyakicurry.png" class="ta-dock-icon" alt="" onerror="this.style.display='none'" /> Curries</button>
            <button type="button" class="toggle-btn meal-cat-btn ${plannerState.selectedCategory === 'Salad' ? 'active' : ''}" data-cat="Salad"><img src="assets/recipes/beanhamsalad.png" class="ta-dock-icon" alt="" onerror="this.style.display='none'" /> Salads</button>
            <button type="button" class="toggle-btn meal-cat-btn ${plannerState.selectedCategory === 'Dessert' ? 'active' : ''}" data-cat="Dessert"><img src="assets/recipes/bigmalasada.png" class="ta-dock-icon" alt="" onerror="this.style.display='none'" /> Desserts</button>
          </div>
        </div>
      </div>

      <!-- DEDICATED 2-ROW SQUAD & SCOPE BAR -->
      <div class="meal-squad-scope-bar meal-scope-two-row">
        <!-- Scope Row 1: Window | Group | Off-Type -->
        <div class="meal-scope-row meal-scope-row-1">
          <div class="ctrl-subgroup" style="gap:5px;">
            <span class="ctrl-row-label">Window:</span>
            <div class="toggle-group mini-toggles" id="farming-window-toggles">
              <button type="button" class="toggle-btn meal-toggle-btn ${plannerState.targetFarmingWindow === 1 ? 'active' : ''}" data-val="1">1 Cook</button>
              <button type="button" class="toggle-btn meal-toggle-btn ${plannerState.targetFarmingWindow === 3 ? 'active' : ''}" data-val="3">1 Day</button>
              <button type="button" class="toggle-btn meal-toggle-btn ${plannerState.targetFarmingWindow === 21 ? 'active' : ''}" data-val="21">1 Wk</button>
            </div>
          </div>

          <div class="ctrl-subgroup" style="gap:5px;">
            <span class="ctrl-row-label">Group:</span>
            <div class="toggle-group mini-toggles" id="meal-group-mode-toggles">
              <button type="button" class="toggle-btn meal-group-btn ${plannerState.groupMode === 'all' ? 'active' : ''}" data-gmode="all">Full Box</button>
              <button type="button" class="toggle-btn meal-group-btn ${plannerState.groupMode === 'island' ? 'active' : ''}" data-gmode="island" title="Filter to Pokémon matching ${escapeHtml(currentIsland)}'s favored berries">Island Fav</button>
            </div>
          </div>

          ${groupActive ? `
            <div class="ctrl-subgroup" style="gap:5px;">
              <span class="ctrl-row-label">Off-Type:</span>
              <div class="toggle-group mini-toggles" id="meal-offtype-cap-toggles">
                <button type="button" class="toggle-btn meal-offcap-btn ${plannerState.maxOffTypeAllowed === 0 ? 'active' : ''}" data-offcap="0" title="Strictly 0 off-type helpers (Pure ${escapeHtml(groupLabel)} only)">Pure (0)</button>
                <button type="button" class="toggle-btn meal-offcap-btn ${plannerState.maxOffTypeAllowed === 1 ? 'active' : ''}" data-offcap="1" title="Allow at most 1 off-type helper to complete dishes">+1 Off</button>
                <button type="button" class="toggle-btn meal-offcap-btn ${plannerState.maxOffTypeAllowed === 2 ? 'active' : ''}" data-offcap="2" title="Allow up to 2 off-type helpers">+2 Off</button>
                <button type="button" class="toggle-btn meal-offcap-btn ${plannerState.maxOffTypeAllowed >= 5 ? 'active' : ''}" data-offcap="5" title="Allow any number of off-type helpers">Any</button>
              </div>
            </div>
          ` : ''}
        </div>

        <!-- Scope Row 2: Filter Roster (Left) | Pin & Exclude (Right) -->
        <div class="meal-scope-row meal-scope-row-2">
          <div class="meal-compact-filter-left">
            ${(() => {
              const fCount = getMealActiveFilterCount();
              return `
                <button type="button" id="meal-filter-modal-btn" class="dashboard-filter-btn ${fCount > 0 ? 'active' : ''}">
                  Filter Roster${fCount > 0 ? ` (${fCount})` : ''}
                </button>
                ${(fCount > 0 || plannerState.groupMode !== 'all') ? `<button type="button" id="meal-filter-reset-btn" class="dashboard-reset-btn">Reset</button>` : ''}
              `;
            })()}
            <span class="meal-pool-count-pill">${filteredRoster.length}/${currentRoster.length} Mons</span>
          </div>

          <div class="meal-action-group meal-scope-right">
            <button id="meal-pin-btn" class="meal-action-pill ${plannerState.pinnedMonIds.length > 0 ? 'active' : ''}" title="Pin up to 5 Pokémon; remaining slots are auto-filled by the solver">
              Pin (${plannerState.pinnedMonIds.length}/5)
            </button>
            ${plannerState.pinnedMonIds.length > 0 ? `
              <button type="button" id="meal-best-for-pinned-btn" class="primary-btn meal-best-pinned-btn" title="Find the highest-power 100% makeable meal using your pinned Pokémon + auto-filled teammates">
                Best Meal for Pinned
              </button>
            ` : ''}
            <button id="meal-exclude-btn" class="meal-action-pill ${plannerState.excludedMonIds.length > 0 ? 'active' : ''}" title="Exclude Pokémon from solver">
              Exclude (${plannerState.excludedMonIds.length})
            </button>
            ${plannerState.excludedMonIds.length > 0 ? `
              <button type="button" id="meal-clear-excluded-btn" class="meal-reset-link">Clear Excluded</button>
            ` : ''}
          </div>
        </div>
      </div>

      ${groupInsightData ? (() => {
        const bp = groupInsightData.bestPure;
        const b1 = groupInsightData.bestPlusOne;
        const unlocksHigher = b1 && (!bp || b1.pwr > bp.pwr);
        const offHelper = b1?.sim?.team?.find(s => s.isOffFilter);
        const pDiff = (b1 && bp) ? (b1.pwr - bp.pwr) : (b1 ? b1.pwr : 0);
        const winMult = Math.max(1, Number(plannerState.targetFarmingWindow) || 3);
        const renderInsightIngs = (rec) => {
          if (!rec || !rec.ingredients) return '';
          return `<div class="meal-insight-ings-row">${Object.entries(rec.ingredients).map(([iName, qty]) => {
            const totalQty = Math.round((Number(qty) || 0) * winMult);
            return `
              <span class="meal-insight-ing-chip" title="${escapeHtml(iName)}: ${qty}/cook &times; ${winMult} = ${totalQty}">
                <img src="assets/ingredients/${slugify(iName)}.png" class="meal-insight-ing-ico" alt="${escapeHtml(iName)}" onerror="this.style.display='none'"/>
                <strong>${totalQty}</strong>
              </span>
            `;
          }).join('')}</div>`;
        };
        return `
          <div class="meal-group-insight-banner">
            <div class="meal-insight-card pure ${bp ? 'clickable' : ''}" ${bp ? `data-insight-recipe="${escapeHtml(bp.recipe.name)}" data-insight-off="0"` : ''}>
              <div class="meal-insight-kicker">
                <span>Pure ${escapeHtml(groupLabel)} Best (0 Off-Type)</span>
                ${bp ? `<span class="meal-insight-pot-pill"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="meal-insight-pot-ico" alt=""/> ${bp.recipe.potSize}</span>` : ''}
              </div>
              ${bp ? `
                <div class="meal-insight-main">
                  <img src="assets/dishes/${bp.recipe.image || `${recipeSlugify(bp.recipe.name)}.png`}" class="meal-insight-dish-img" alt="" onerror="this.style.display='none'"/>
                  <div class="meal-insight-txt">
                    <strong>${escapeHtml(bp.recipe.name)}</strong>
                    <div class="meal-insight-metrics">
                      <span class="meal-insight-m"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="meal-insight-mini-ico" alt=""/> <strong>${bp.pwr.toLocaleString()}</strong></span>
                      <span class="meal-insight-m">${renderIcon('users', { size: 13 })} ${bp.sim.team.length}/5</span>
                      <span class="meal-insight-m">${renderIcon('clock', { size: 13 })} ${isFinite(bp.sim.metrics.farmingHours) ? `${bp.sim.metrics.farmingHours.toFixed(1)}h` : 'Ready'}</span>
                    </div>
                  </div>
                </div>
                ${renderInsightIngs(bp.recipe)}
              ` : `<div class="meal-insight-empty">No 100% makeable dish with 0 off-type helpers.</div>`}
            </div>
            <div class="meal-insight-card plusone ${b1 ? 'clickable' : ''}" ${b1 ? `data-insight-recipe="${escapeHtml(b1.recipe.name)}" data-insight-off="1"` : ''}>
              <div class="meal-insight-kicker">
                <span>Unlocked with +1 Off-Type</span>
                <div style="display:flex;align-items:center;gap:6px;">
                  ${b1 ? `<span class="meal-insight-pot-pill"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="meal-insight-pot-ico" alt=""/> ${b1.recipe.potSize}</span>` : ''}
                  ${unlocksHigher && pDiff > 0 ? `<span class="meal-insight-gain"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="meal-insight-mini-ico" alt=""/> +${pDiff.toLocaleString()}</span>` : ''}
                </div>
              </div>
              ${b1 ? `
                <div class="meal-insight-main">
                  <img src="assets/dishes/${b1.recipe.image || `${recipeSlugify(b1.recipe.name)}.png`}" class="meal-insight-dish-img" alt="" onerror="this.style.display='none'"/>
                  <div class="meal-insight-txt">
                    <strong>${escapeHtml(b1.recipe.name)}</strong>
                    <div class="meal-insight-metrics">
                      <span class="meal-insight-m"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="meal-insight-mini-ico" alt=""/> <strong>${b1.pwr.toLocaleString()}</strong></span>
                      <span class="meal-insight-m">${renderIcon('users', { size: 13 })} ${b1.sim.team.length}/5</span>
                      <span class="meal-insight-m">${renderIcon('clock', { size: 13 })} ${isFinite(b1.sim.metrics.farmingHours) ? `${b1.sim.metrics.farmingHours.toFixed(1)}h` : 'Ready'}</span>
                      ${offHelper ? `<span class="meal-insight-m"><img src="${getSpriteFromMonData(offHelper.mon)}" class="meal-insight-helper-ico" alt=""/> <strong>${escapeHtml(offHelper.mon.Nickname || offHelper.mon.Pokemon)}</strong></span>` : '<span class="meal-insight-m">Pure Group</span>'}
                    </div>
                  </div>
                </div>
                ${renderInsightIngs(b1.recipe)}
              ` : `<div class="meal-insight-empty">No 100% makeable dish even with +1 off-type helper.</div>`}
            </div>
          </div>
        `;
      })() : ''}

      ${plannerState.pinnedMonIds.length > 0 ? (() => {
        const pinnedChips = plannerState.pinnedMonIds.map(pid => {
          const pm = currentRoster.find(m => String(m.id) === String(pid));
          if (!pm) return '';
          const pName = pm.Nickname || pm.Pokemon;
          const pSprite = getSpriteFromMonData(pm);
          return `
            <span class="meal-pinned-chip" title="${escapeHtml(pName)} (${escapeHtml(pm.Pokemon)})">
              <img src="${pSprite}" class="meal-pinned-chip-sprite" alt="${escapeHtml(pName)}" onerror="this.src='assets/pokemon/default.png'"/>
              <span class="meal-pinned-chip-name">${escapeHtml(pName)}</span>
              <button type="button" class="meal-pinned-chip-x" data-unpin-id="${escapeHtml(String(pid))}" title="Unpin ${escapeHtml(pName)}" aria-label="Unpin">&times;</button>
            </span>
          `;
        }).filter(Boolean).join('');
        return `
          <div class="meal-pinned-strip">
            <span class="meal-pinned-strip-lbl">Pinned Squad (${plannerState.pinnedMonIds.length}/5):</span>
            <div class="meal-pinned-chips-wrap">${pinnedChips}</div>
            <button type="button" id="meal-clear-pins-btn" class="meal-reset-link">Clear Pins</button>
          </div>
        `;
      })() : ''}

      <!-- AVAILABLE INGREDIENT POOL STRIP (Top Producer vs Box Sum Toggle) -->
      <div class="meal-ing-pool-strip">
        <div class="meal-pool-title">
          <span>Available Ingredients (${visibleIngPool.length} Active):</span>
          <div class="meal-pool-mode-wrap">
            <div class="toggle-group mini-toggles" id="meal-pool-mode-toggles">
              <button type="button" class="toggle-btn ${plannerState.poolDisplayMode === 'best' ? 'active' : ''}" data-pmode="best" title="Show your single strongest producer's daily yield per ingredient">Top Producer</button>
              <button type="button" class="toggle-btn ${plannerState.poolDisplayMode === 'sum' ? 'active' : ''}" data-pmode="sum" title="Show combined daily yield across all filtered Pokémon">Box Sum</button>
            </div>
          </div>
        </div>
        <div class="meal-pool-chips-row">
          ${visibleIngPool.length > 0 ? (() => {
            const poolScale = plannerState.targetFarmingWindow === 1 ? (1 / 3) : (plannerState.targetFarmingWindow === 21 ? 7 : 1);
            const poolUnit = plannerState.targetFarmingWindow === 1 ? '/8h' : (plannerState.targetFarmingWindow === 21 ? '/wk' : '/d');
            return [...visibleIngPool].sort((a, b) => {
              const valA = plannerState.poolDisplayMode === 'best' ? (a.topProducers?.[0]?.amt || 0) : a.totalYield;
              const valB = plannerState.poolDisplayMode === 'best' ? (b.topProducers?.[0]?.amt || 0) : b.totalYield;
              return valB - valA;
            }).map(ing => {
              const bestOne = ing.topProducers?.[0];
              const bestVal = bestOne ? bestOne.amt : 0;
              const dispVal = (plannerState.poolDisplayMode === 'best' ? bestVal : ing.totalYield) * poolScale;
              const topList = ing.topProducers.map(p => `${p.mon.Nickname || p.mon.Pokemon}: ${(p.amt * poolScale).toFixed(1)}${poolUnit}`).join(', ');
              const isWeak = plannerState.poolDisplayMode === 'best' && bestVal < 35;
              return `
                <div class="meal-pool-chip active ${isWeak ? 'is-weak-farmer' : ''}" title="${ing.name}\nBest Farmer: ${bestOne ? `${bestOne.mon.Nickname || bestOne.mon.Pokemon} (${(bestVal * poolScale).toFixed(1)}${poolUnit})` : 'None'}\nBox Sum: ${(ing.totalYield * poolScale).toFixed(1)}${poolUnit}\nTop 3: ${topList || 'None'}">
                  <img src="assets/ingredients/${ing.slug}.png" class="meal-pool-icon" alt="${ing.name}" onerror="this.src='assets/items/apple.png'"/>
                  <span class="meal-pool-count">${Math.round(dispVal)}${poolUnit}</span>
                </div>
              `;
            }).join('');
          })() : `
            <div class="meal-pool-empty-msg">No ingredient producers in current filter. Try relaxing island or type filters.</div>
          `}
        </div>
      </div>
    </div>

    <!-- COMPACT ACTIVE DISH TEAM SOLVER (Single Merged Header + Team + Compact Bars) -->
    <div class="meal-stage-card stage-2-card meal-solver-compact-card" id="meal-stage-2-container">
      ${renderSolverStageBody(solverTargetRecipe, activeSolvedResult, rotationPlan, { isSolvingPlanned, plannedCombinedRecipe, plannedSummary, effectivePot })}
    </div>

    <!-- TOP RECIPES DISCOVERY GRID (With Rank Controls Directly Next to Dishes) -->
    <div class="meal-stage-card">
      <div class="meal-stage-header meal-dishes-hdr">
        <div class="meal-stage-title-wrap">
          <span class="meal-stage-number">Top Dishes</span>
          <h3 class="meal-stage-title">Recipes (${visibleRecipes.length})</h3>
        </div>
        <div class="meal-dishes-rank-bar">
          <span class="ctrl-row-label">Rank:</span>
          <div class="toggle-group mini-toggles" id="strategy-toggles">
            <button type="button" class="toggle-btn meal-toggle-btn ${plannerState.optimizationStrategy === 'power' ? 'active' : ''}" data-val="power" title="Strongest makeable dish overall">Power</button>
            <button type="button" class="toggle-btn meal-toggle-btn ${plannerState.optimizationStrategy === 'efficiency' ? 'active' : ''}" data-val="efficiency" title="Highest Dish Strength per Team-Slot-Hour (rewards strong dishes that finish fast with fewer slots)">Efficiency (Str/Slot&middot;hr)</button>
            <button type="button" class="toggle-btn meal-toggle-btn ${plannerState.optimizationStrategy === 'slots' ? 'active' : ''}" data-val="slots" title="Highest Dish Strength per Team Slot used (best for static teams with open Flex Slots)">Str / Slot</button>
          </div>
        </div>
      </div>

      <!-- Modern Pill Search + Icon-Led Dish Filters (Fits Pot | Strength | 5x4 Ing Matrix | Makeable) -->
      <div class="meal-rec-search-strip meal-dish-filters-bar">
        <div class="meal-modern-search-wrap">
          ${renderIcon('search', { size: 14, className: 'meal-search-ico' })}
          <input type="text" id="recipe-search-input" class="meal-modern-search-input" placeholder="Search dishes..." value="${escapeHtml(plannerState.recipeSearchQuery)}"/>
          ${plannerState.recipeSearchQuery ? `<button type="button" id="meal-recipe-search-clear" class="meal-search-clear-x" title="Clear search">&times;</button>` : ''}
        </div>

        <button type="button" id="meal-dish-fitspot-btn" class="meal-modern-filter-pill ${plannerState.dishFitsPotOnly ? 'active' : ''}" title="Only show dishes that fit within your ${effectivePot} effective pot cap">
          <img src="assets/icons/Sleep_Pot_Icon_S.png" class="meal-filter-pill-ico" alt=""/>
          <span>&le;${effectivePot}</span>
        </button>

        <div class="meal-inline-minstr-wrap" title="Filter dishes by minimum Dish Strength">
          <img src="assets/icons/Sleep_Strength_Icon_S.png" class="meal-filter-pill-ico" alt="Min Str"/>
          <div class="toggle-group mini-toggles" id="meal-dish-minstr-toggles">
            ${[
              { val: 0, lbl: 'All' },
              { val: 30000, lbl: '30k+' },
              { val: 60000, lbl: '60k+' },
              { val: 100000, lbl: '100k+' }
            ].map(opt => `<button type="button" class="toggle-btn meal-minstr-btn ${plannerState.dishMinPower === opt.val ? 'active' : ''}" data-minstr="${opt.val}">${opt.lbl}</button>`).join('')}
          </div>
        </div>

        <div class="meal-ing-filter-anchor">
          <button type="button" id="meal-dish-ing-filter-btn" class="meal-modern-filter-pill ${plannerState.dishFilterIngs.length > 0 ? 'active' : ''}" title="Filter dishes by required ingredients (5x4 icon matrix)">
            <img src="assets/icons/Sleep_Ingredient_Icon_S.png" class="meal-filter-pill-ico" alt=""/>
            <span>Ing${plannerState.dishFilterIngs.length > 0 ? ` (${plannerState.dishFilterIngs.length})` : ''}</span>
          </button>

          ${plannerState.dishIngPopoverOpen ? `
            <div class="meal-ing-matrix-popover" id="meal-dish-ing-popover">
              <div class="meal-type-pop-hdr">
                <span>Filter by Ingredient${plannerState.dishFilterIngs.length > 0 ? ` (${plannerState.dishFilterIngs.length})` : ''}:</span>
                <div style="display:flex;gap:6px;align-items:center;">
                  ${plannerState.dishFilterIngs.length > 0 ? `<button type="button" id="meal-dish-ing-clear" class="meal-reset-link">Clear</button>` : ''}
                  <button type="button" id="meal-dish-ing-done" class="primary-btn" style="padding:2px 9px;font-size:0.72rem;">Done</button>
                </div>
              </div>
              <div class="meal-ing-matrix-grid">
                ${ALL_INGREDIENTS_LIST.map(ing => {
                  const isSel = plannerState.dishFilterIngs.includes(ing.name);
                  return `
                    <button type="button" class="meal-ing-matrix-cell meal-dish-ing-chip ${isSel ? 'active' : ''}" data-ding="${escapeHtml(ing.name)}" title="${escapeHtml(ing.name)}" aria-label="${escapeHtml(ing.name)}">
                      <img src="assets/ingredients/${ing.slug}.png" class="meal-ing-matrix-ico" alt="${escapeHtml(ing.name)}" onerror="this.style.display='none'"/>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}
        </div>

        <button type="button" id="meal-dish-makeable-btn" class="meal-modern-filter-pill ${plannerState.showOnlyMakeable ? 'active' : ''}" title="Only show 100% makeable dishes">
          <span>Makeable</span>
        </button>

        ${(!plannerState.dishFitsPotOnly || plannerState.dishMinPower > 0 || plannerState.dishFilterIngs.length > 0 || plannerState.showOnlyMakeable || plannerState.recipeSearchQuery) ? `
          <button type="button" id="meal-dish-filters-reset-btn" class="dashboard-reset-btn">Reset</button>
        ` : ''}
      </div>

      <!-- Recipes Grid: Clean 3-Column, No Inner Scrollbox Trap -->
      <div class="meal-recipes-grid">
        ${displayedRecipes.length > 0 ? displayedRecipes.map(r => renderRecipeDiscoveryCard(r, currentRoster, getCachedSim(r))).join('') : `
          <div class="meal-no-recipes">
            No recipes matched your search, pot capacity, or makeable filters.
          </div>
        `}
      </div>

      <!-- Expand / Collapse All Dishes Button -->
      ${hasMoreRecipes ? `
        <div class="meal-expand-wrap">
          <button type="button" id="meal-expand-recipes-btn" class="meal-expand-btn">
            ${plannerState.showAllRecipes ? 'Collapse to Top 9 Dishes' : `Show All ${visibleRecipes.length} Dishes`}
          </button>
        </div>
      ` : ''}
    </div>
  `;

  const prevScrollY = window.scrollY;
  container.innerHTML = html;
  renderAllEventStatusBanners();
  if (typeof window.updateIslandTriggerCard === 'function') window.updateIslandTriggerCard();
  if (typeof window.updateMealTriggerCard === 'function') window.updateMealTriggerCard();
  if (typeof window.syncAllCompactControls === 'function') window.syncAllCompactControls();
  window.scrollTo(0, prevScrollY);
  bindEvents(container, currentRoster, visibleRecipes, getCachedSim);

  // Restore open modal and its scroll position across multi-select toggles
  if (activeOpenModal === 'pin' || activeOpenModal === 'exclude') {
    const modalEl = container.querySelector(activeOpenModal === 'pin' ? '#meal-pin-modal' : '#meal-exclude-modal');
    if (modalEl) {
      modalEl.style.display = 'flex';
      const gridEl = modalEl.querySelector('.upf-modal-grid') || modalEl.querySelector('.meal-modal-grid');
      if (gridEl && lastModalScrollTop > 0) {
        gridEl.scrollTop = lastModalScrollTop;
      }
    }
  }
}

// Render individual recipe discovery card in Stage 1
function renderRecipeDiscoveryCard(recipe, currentRoster, sim) {
  const isSelected = recipe.name === plannerState.selectedRecipeName || recipe.name.replace(/[""''`]/g, '').toLowerCase() === (plannerState.selectedRecipeName || '').replace(/[""''`]/g, '').toLowerCase();
  const slug = recipeSlugify(recipe.name);
  const dishImg = recipe.image || `${slug}.png`;
  const safeRecipeName = escapeHtml(recipe.name);

  const covPct = Math.round(sim?.metrics?.coveragePct || 0);
  const potNeeded = sim?.metrics?.potNeededPerCook || 0;
  const team = sim?.team || [];
  const slotsUsed = team.length;
  const flexSlots = Math.max(0, 5 - slotsUsed);
  const powerVal = getDishPower(recipe);
  const pwrPerSlot = slotsUsed > 0 ? Math.round(powerVal / slotsUsed) : 0;
  const offCnt = sim?.metrics?.offFilterCount || 0;
  const groupActive = isGroupFilterActive();

  let statusBadge = '';
  if (covPct >= 100) {
    const hours = (sim?.metrics?.farmingHours != null && isFinite(sim.metrics.farmingHours)) ? `${sim.metrics.farmingHours.toFixed(1)}h` : 'Ready';
    statusBadge = `<span class="rec-status-pill green">100% &bull; ${renderIcon('clock', { size: 11 })} ${hours}</span>`;
  } else if (covPct > 0) {
    statusBadge = `<span class="rec-status-pill yellow">${covPct}%</span>`;
  } else {
    statusBadge = `<span class="rec-status-pill red">0%</span>`;
  }
  if (slotsUsed > 0) {
    statusBadge += ` <span class="rec-status-pill neutral" title="${slotsUsed} farming slots used (${flexSlots} open Flex Slots)">${renderIcon('users', { size: 11 })} ${slotsUsed}/5</span>`;
  }
  if (groupActive && covPct > 0) {
    statusBadge += offCnt === 0
      ? ` <span class="rec-status-pill pure">Pure ${escapeHtml(getActiveGroupLabel())}</span>`
      : ` <span class="rec-status-pill offtype">+${offCnt} Off-Type</span>`;
  }
  const cooksInWin = Math.max(1, Number(plannerState.targetFarmingWindow) || 3);
  const fHrs = (sim?.metrics?.farmingHours && isFinite(sim.metrics.farmingHours)) ? Math.max(0.5, sim.metrics.farmingHours) : Infinity;
  const strPerSlotHr = (slotsUsed > 0 && isFinite(fHrs)) ? Math.round((powerVal * cooksInWin) / (slotsUsed * fHrs)) : 0;
  if (plannerState.optimizationStrategy === 'efficiency' && strPerSlotHr > 0) {
    statusBadge += ` <span class="rec-status-pill eff" title="Strength per Team-Slot-Hour">${(strPerSlotHr / 1000).toFixed(1)}k/slot&middot;hr</span>`;
  } else if (plannerState.optimizationStrategy === 'slots' && pwrPerSlot > 0) {
    statusBadge += ` <span class="rec-status-pill eff" title="Dish Power per Team Slot">${(pwrPerSlot / 1000).toFixed(1)}k/slot</span>`;
  }
  if (potNeeded > 0) {
    statusBadge += ` <span class="rec-status-pill yellow" title="Recipe requires ${recipe.potSize} pot slots vs ${sim?.metrics?.effectivePotCap || getEffectivePotCapacity()} effective pot cap"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="rec-inline-ico" alt=""/> +${potNeeded}</span>`;
  }

  // Render team avatars directly onto card
  const avatarsHtml = team.map(slot => {
    const sprite = getSpriteFromMonData(slot.mon);
    const monName = slot.mon.Nickname || slot.mon.Pokemon;
    const ringCls = slot.isOffFilter ? 'offtype-ring' : '';
    const badgeTitle = `${monName}${slot.isOffFilter ? ' (Off-Type Fill)' : ''}`;
    return `
      <img src="${sprite}" class="rec-team-avatar ${ringCls}" alt="${monName}" title="${badgeTitle}" onerror="this.src='assets/pokemon/default.png'"/>
    `;
  }).join('');

  const rLvl = getRecipeLevel(recipe.name);
  return `
    <div class="rec-dish-card ${isSelected ? 'selected' : ''}" data-recipe="${safeRecipeName}">
      <div class="rec-card-top">
        <span class="recipe-dish-wrap rec-dish-wrap" title="${safeRecipeName} (Lv.${rLvl})">
          <img src="assets/dishes/${dishImg}" class="rec-dish-img" alt="${safeRecipeName}" onerror="this.onerror=null; this.src='assets/recipes/${slug}.png'; if(this.src.endsWith('${slug}.png')) this.onerror=function(){this.src='assets/icons/Sleep_Pot_Icon_S.png';};"/>
          <span class="recipe-lvl-sub">${rLvl}</span>
        </span>
        <div class="rec-dish-info">
          <div class="rec-dish-title">${safeRecipeName}</div>
          <div class="rec-dish-meta">
            <span class="rec-meta-ico-pair"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="rec-inline-ico" alt="Pot"/> <strong>${recipe.potSize}</strong></span>
            <span class="rec-meta-ico-pair"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="rec-inline-ico" alt="Power"/> <strong>${powerVal.toLocaleString()}</strong></span>
          </div>
          <div class="rec-status-wrap">${statusBadge}</div>
        </div>
      </div>

      <!-- Optimal Team Avatars -->
      <div class="rec-team-avatars-row">
        <span class="rec-team-label">Team:</span>
        <div class="rec-avatars-list">
          ${avatarsHtml || '<span class="rec-avatars-empty">No candidates</span>'}
        </div>
      </div>

      <!-- Window-Scaled Ingredient Chips -->
      <div class="rec-ings-strip">
        ${Object.keys(recipe.ingredients).map(ing => {
          const perCook = recipe.ingredients[ing];
          const winQty = Math.round(perCook * cooksInWin);
          const ingSlug = slugify(ing);
          return `
            <span class="rec-ing-chip" title="${escapeHtml(ing)}: ${perCook}/cook &times; ${cooksInWin} = ${winQty}">
              <img src="assets/ingredients/${ingSlug}.png" class="rec-ing-icon" alt="${ing}" onerror="this.src='assets/items/apple.png'"/>
              <span>${winQty}</span>
            </span>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

// ============================================================================
// 4B. SWAP ROTATION SCHEDULER (SHIFT 1 -> SWAP -> SHIFT 2 WITH EXACT HOURS)
// ============================================================================
function computeMealSwapRotation(recipe, roster, batchMult = 1, excludedIds = [], pinnedIds = [], windowDays = 1) {
  if (!recipe || !recipe.ingredients || !Array.isArray(roster) || roster.length === 0) {
    return null;
  }
  const exSet = new Set((excludedIds || []).map(x => String(x)));
  const pinSet = new Set((pinnedIds || []).map(x => String(x)));
  const avail = roster.filter(m => !exSet.has(String(m.id)));
  if (avail.length === 0) return null;

  const reqEntries = Object.entries(recipe.ingredients)
    .map(([name, qty]) => ({ name, req: (Number(qty) || 0) * Math.max(1, batchMult) }))
    .filter(e => e.req > 0);
  if (reqEntries.length === 0) return null;

  const winHours = Math.max(8, (Number(windowDays) || 1) * 24);
  const monMap = new Map();

  // Anchor pinned Pokémon in Shift 1 first and credit their yields across the window
  const remainingReqs = reqEntries.map(e => ({ ...e }));
  const pinnedAvail = avail.filter(m => pinSet.has(String(m.id)));
  pinnedAvail.forEach(pm => {
    const y = getMonDailyIngredients(pm) || {};
    const key = String(pm.id || `${pm.Pokemon}_${pm.Nickname}`);
    const rec = { mon: pm, yields: y, assignments: [], hoursNeeded: 0, isPinned: true };
    remainingReqs.forEach(entry => {
      if (entry.req <= 0.05) return;
      const rate = Number(y[entry.name]) || 0;
      if (rate > 0.1) {
        const producedInWindow = (rate / 24) * winHours;
        const used = Math.min(entry.req, producedInWindow);
        const hrs = (used / rate) * 24;
        rec.assignments.push({ ing: entry.name, req: Math.round(used), dailyRate: rate, hours: hrs });
        if (hrs > rec.hoursNeeded) rec.hoursNeeded = hrs;
        entry.req = Math.max(0, entry.req - used);
      }
    });
    if (rec.assignments.length === 0) rec.hoursNeeded = winHours;
    monMap.set(key, rec);
  });

  // For each remaining ingredient requirement, pick the fastest producer
  remainingReqs.forEach(({ name, req }) => {
    if (req <= 0.05) return;
    let best = null;
    avail.forEach(m => {
      const y = getMonDailyIngredients(m) || {};
      const rate = Number(y[name]) || 0;
      if (rate > 0.1 && (!best || rate > best.rate)) {
        best = { mon: m, rate, yields: y };
      }
    });
    if (!best) return;
    const key = String(best.mon.id || `${best.mon.Pokemon}_${best.mon.Nickname}`);
    if (!monMap.has(key)) {
      monMap.set(key, { mon: best.mon, yields: best.yields, assignments: [], hoursNeeded: 0, isPinned: pinSet.has(String(best.mon.id)) });
    }
    const rec = monMap.get(key);
    const hrs = (req / best.rate) * 24;
    rec.assignments.push({ ing: name, req: Math.round(req), dailyRate: best.rate, hours: hrs });
    if (hrs > rec.hoursNeeded) rec.hoursNeeded = hrs;
  });

  // Sort pinned farmers first, then longest farm time first
  const farmers = Array.from(monMap.values()).sort((a, b) => {
    if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
    return b.hoursNeeded - a.hoursNeeded;
  });
  if (farmers.length === 0) return null;

  // Shift 1: up to 5 farmers simultaneously
  const shift1 = farmers.slice(0, 5);
  const overflow = farmers.slice(5);

  const slotEndTimes = shift1.map(f => f.hoursNeeded);
  const swaps = [];
  overflow.forEach(nextFarmer => {
    let earliestIdx = 0;
    for (let i = 1; i < slotEndTimes.length; i++) {
      if (slotEndTimes[i] < slotEndTimes[earliestIdx]) earliestIdx = i;
    }
    const swapAt = slotEndTimes[earliestIdx];
    const replacedMon = shift1[earliestIdx];
    const finishAt = swapAt + nextFarmer.hoursNeeded;
    slotEndTimes[earliestIdx] = finishAt;
    swaps.push({
      slotIdx: earliestIdx,
      swapAtHours: swapAt,
      outFarmer: replacedMon,
      inFarmer: nextFarmer,
      finishAtHours: finishAt
    });
  });

  const totalHours = Math.max(...slotEndTimes, 0);
  const windowHours = winHours;
  const freeHours = Math.max(0, windowHours - totalHours);

  return {
    shift1,
    swaps,
    totalHours,
    windowHours,
    freeHours,
    hasSwaps: swaps.length > 0
  };
}

function renderSwapRotationSchedule(rotationPlan, recipe = null) {
  if (!rotationPlan || !rotationPlan.shift1 || rotationPlan.shift1.length === 0) {
    return `<div class="meal-rot-empty">Not enough ingredient producers in your filtered roster to build a swap schedule.</div>`;
  }

  const targetIngSet = new Set(Object.keys(recipe?.ingredients || {}));
  const fmtHrs = (h) => `${Math.max(0.1, Number(h) || 0).toFixed(1)}h`;
  const renderFarmerCard = (f, timeLabel, idx) => {
    const mon = f.mon;
    const sprite = getSpriteFromMonData(mon);
    const name = escapeHtml(mon.Nickname || mon.Pokemon);
    const spec = mon.Pokemon;
    const stats = getPokemonStats(spec);
    const effLvl = getEffectiveMonLevel(mon);
    const rawNature = mon.Nature || 'Hardy';
    const isMinted = isMonMinted(mon);
    const color = TEAM_COLORS[idx % TEAM_COLORS.length];

    const ingA = mon['Ingredient A'] || stats?.ingredients?.lvl1?.[0]?.name || '';
    const ingB = mon['Ingredient B'] || stats?.ingredients?.lvl30?.[0]?.name || ingA;
    const ingC = mon['Ingredient C'] || stats?.ingredients?.lvl60?.[0]?.name || ingB;
    const ingACnt = stats?.ingredients?.lvl1?.find(x => x.name === ingA)?.count || stats?.ingredients?.lvl1?.[0]?.count || 1;
    const ingBCnt = stats?.ingredients?.lvl30?.find(x => x.name === ingB)?.count || stats?.ingredients?.lvl30?.[0]?.count || 2;
    const ingCCnt = stats?.ingredients?.lvl60?.find(x => x.name === ingC)?.count || stats?.ingredients?.lvl60?.[0]?.count || 3;
    const poolHtml = [
      { lvl: 1, name: ingA, cnt: ingACnt },
      { lvl: 30, name: ingB, cnt: ingBCnt },
      { lvl: 60, name: ingC, cnt: ingCCnt }
    ].filter(s => s.name).map(s => {
      const isLocked = effLvl < s.lvl;
      const isMatch = targetIngSet.has(s.name);
      return `<span class="ta-ing-sub-item ${isLocked ? 'locked' : ''} ${isMatch ? 'meal-match' : ''}" title="${s.name} x${s.cnt} (Lv.${s.lvl})"><img src="assets/ingredients/${slugify(s.name)}.png" alt="${s.name}" onerror="this.style.display='none'"/><sub>${s.cnt}</sub></span>`;
    }).join('');

    let subskills = [];
    try {
      subskills = typeof mon.Subskills === 'string' ? JSON.parse(mon.Subskills) : (mon.Subskills || []);
    } catch (e) { subskills = []; }
    const subsHtml = [10, 25, 50, 70, 80].map(lvl => {
      const sk = getMealSubskillAtLevel(subskills, lvl);
      if (!sk) return `<span class="inv-sub-pill-mini empty locked">--</span>`;
      const abbr = MEAL_SUB_ABBREVS[sk.name] || sk.name;
      const tierCls = MEAL_GOLD_SUBS.has(sk.name) ? 'sub-gold' : (MEAL_SILVER_SUBS.has(sk.name) ? 'sub-silver' : 'sub-white');
      const stCls = effLvl >= lvl ? 'unlocked' : 'locked';
      return `<span class="inv-sub-pill-mini ${tierCls} ${stCls}" title="Lv.${lvl}: ${sk.name}">${abbr}</span>`;
    }).join('');

    const ingsHtml = f.assignments.map(a => `
      <span class="meal-slot-prod-chip meal-match" title="${escapeHtml(a.ing)}: need ${Math.round(a.req)} (${a.dailyRate.toFixed(1)}/d)">
        <img src="assets/ingredients/${slugify(a.ing)}.png" alt="${escapeHtml(a.ing)}" onerror="this.style.display='none'"/>
        <strong>${Math.round(a.req)}</strong>
      </span>
    `).join('');

    return `
      <div class="solver-slot-card active-member meal-vd-slot-card" style="border-top: 3px solid ${color};">
        <div class="slot-card-header meal-vd-hdr">
          <img src="${sprite}" class="slot-mon-sprite" alt="${name}" onerror="this.src='assets/pokemon/default.png'"/>
          <div class="slot-mon-meta">
            <div class="slot-mon-name-line">
              <strong class="slot-mon-name" title="${name}">${name}</strong>
              <span class="meal-rot-time-pill">${timeLabel}</span>
            </div>
            <div class="slot-mon-sub-line">
              <span class="meal-slot-lvl-tag">Lv.${effLvl}</span>
              <span class="meal-slot-spec">${escapeHtml(spec)}</span>
              <span class="ta-nature-pill meal-slot-nat">${isMinted ? `<img src="${MEAL_MINT_ICON_PATH}" class="mint-badge-ico" alt="Mint"/> ` : ''}${rawNature}</span>
            </div>
          </div>
        </div>
        <div class="meal-vd-slot-body">
          <div class="meal-vd-pool-row">
            <span class="meal-vd-mini-lbl">Pool:</span>
            <div class="ta-ing-sub-chain meal-vd-ing-chain">${poolHtml}</div>
          </div>
          <div class="meal-vd-prod-row">
            <span class="meal-vd-mini-lbl">Target:</span>
            <div class="meal-vd-prod-chips">${ingsHtml || '<span class="text-muted">—</span>'}</div>
          </div>
          <div class="inv-sub-pills-row meal-vd-subs-row">${subsHtml}</div>
        </div>
      </div>
    `;
  };

  const shift1Html = rotationPlan.shift1.map((f, idx) => renderFarmerCard(f, `Keep ${fmtHrs(f.hoursNeeded)}`, idx)).join('');
  const swapsHtml = rotationPlan.swaps.length > 0
    ? `
      <div class="meal-rot-swaps-block">
        <div class="meal-rot-phase-lbl swap-lbl">Shift 2 Swaps (Swap Out Finished Farmer &rarr; Swap In Next)</div>
        <div class="meal-rot-swaps-list">
          ${rotationPlan.swaps.map(sw => `
            <div class="meal-rot-swap-row">
              <span class="meal-rot-swap-at">At ${fmtHrs(sw.swapAtHours)}</span>
              <span class="meal-rot-swap-out">Out: <strong>${escapeHtml(sw.outFarmer.mon.Nickname || sw.outFarmer.mon.Pokemon)}</strong></span>
              <span class="meal-rot-swap-arrow">&rarr;</span>
              <span class="meal-rot-swap-in">In: <strong>${escapeHtml(sw.inFarmer.mon.Nickname || sw.inFarmer.mon.Pokemon)}</strong> (${fmtHrs(sw.inFarmer.hoursNeeded)}, done @ ${fmtHrs(sw.finishAtHours)})</span>
              <div class="meal-rot-ings">${sw.inFarmer.assignments.map(a => `<span class="meal-rot-ing-chip"><img src="assets/ingredients/${slugify(a.ing)}.png" alt="" onerror="this.style.display='none'"/><strong>${Math.round(a.req)}</strong></span>`).join('')}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `
    : `<div class="meal-rot-noswap-note">All required ingredients fit in Shift 1 (no mid-day farmer swap required). Bench each farmer as soon as their timer finishes to run Berry/Skill specialists!</div>`;

  return `
    <div class="meal-rot-wrap meal-rot-compact">
      <div class="meal-rot-phase-row">
        <span class="meal-rot-phase-lbl">Shift 1 &bull; Total <strong>${fmtHrs(rotationPlan.totalHours)}</strong> / ${rotationPlan.windowHours}h</span>
        <span class="meal-rot-free-pill">${rotationPlan.freeHours > 0 ? `+${fmtHrs(rotationPlan.freeHours)} Free for Berry/Skill Team` : 'Full-Window Farming'}</span>
      </div>
      <div class="solver-team-grid">${shift1Html}</div>
      ${rotationPlan.swaps.length > 0 ? swapsHtml : ''}
    </div>
  `;
}

// Render Compact Stage 2 Solver Body (Single Merged Header + Team + Compact Coverage Strip)
function renderSolverStageBody(recipe, solvedResult, rotationPlan = null, headerCtx = {}) {
  const slug = recipeSlugify(recipe.name);
  const dishImg = recipe.image || `${slug}.png`;
  const safeRecipeName = escapeHtml(recipe.name);
  const { isSolvingPlanned = false, plannedCombinedRecipe = null, plannedSummary = [], effectivePot = getEffectivePotCapacity() } = headerCtx || {};
  const metrics = solvedResult?.metrics || {
    coveragePct: 0,
    totalDeficit: 0,
    farmingHours: Infinity,
    isCompleteCoverage: false,
    potNeededPerCook: 0,
    effectivePotCap: effectivePot,
    potCovered: true,
    deficitDetails: {},
    dailyProduced: {},
    offFilterCount: 0
  };
  const team = solvedResult?.team || [];
  const powerVal = Math.round(recipe.isPlannedCombined ? (recipe.basePower || 0) : getDishPower(recipe));
  const rLvl = recipe.isPlannedCombined ? '' : getRecipeLevel(recipe.name);
  const teamIdsJson = escapeHtml(JSON.stringify(team.map(s => s?.mon?.id).filter(Boolean)));
  const dishVisualHtml = (recipe.isPlannedCombined && Array.isArray(recipe.plannedDishes) && recipe.plannedDishes.length > 0)
    ? `<div class="solver-planned-dishes-strip">
        ${recipe.plannedDishes.map(pd => {
          const ps = recipeSlugify(pd.recipe.name);
          const pi = pd.recipe.image || `${ps}.png`;
          const pl = getRecipeLevel(pd.recipe.name);
          const sLbl = pd.slot === 1 ? 'B' : (pd.slot === 2 ? 'L' : 'D');
          return `
            <span class="recipe-dish-wrap solver-dish-wrap solver-dish-compact solver-planned-dish-item" title="${sLbl}: ${escapeHtml(pd.recipe.name)} (Lv.${pl})">
              <img src="assets/dishes/${pi}" class="solver-dish-img" alt="${escapeHtml(pd.recipe.name)}" onerror="this.onerror=null; this.src='assets/recipes/${ps}.png';"/>
              <span class="recipe-lvl-sub">${pl}</span>
            </span>
          `;
        }).join('')}
      </div>`
    : `<span class="recipe-dish-wrap solver-dish-wrap solver-dish-compact" title="${safeRecipeName} (Lv.${rLvl})">
        <img src="assets/dishes/${dishImg}" class="solver-dish-img" alt="${safeRecipeName}" onerror="this.onerror=null; this.src='assets/recipes/${slug}.png'; if(this.src.endsWith('${slug}.png')) this.onerror=function(){this.src='assets/icons/Sleep_Pot_Icon_S.png';};"/>
        <span class="recipe-lvl-sub">${rLvl}</span>
      </span>`;

  let covPillHtml = '';
  if (metrics.isCompleteCoverage) {
    const hrs = isFinite(metrics.farmingHours) ? `${metrics.farmingHours.toFixed(1)}h` : 'Ready';
    covPillHtml = `<span class="solver-cov-pill ok">100% &bull; ${renderIcon('clock', { size: 12 })} ${hrs}</span>`;
  } else {
    const missingItems = [];
    if (metrics.deficitDetails) {
      Object.keys(metrics.deficitDetails).forEach(ing => {
        const d = metrics.deficitDetails[ing];
        if (d && d.deficit > 0) {
          const fmtDef = d.deficit < 1 ? d.deficit.toFixed(1) : d.deficit.toFixed(0);
          missingItems.push({ ing, fmtDef });
        }
      });
    }
    const missingHtml = missingItems.slice(0, 2).map(m => `<img src="assets/ingredients/${slugify(m.ing)}.png" class="solver-pill-ing-ico" alt="${escapeHtml(m.ing)}" title="${escapeHtml(m.ing)}" onerror="this.style.display='none'"/>-${m.fmtDef}`).join(' ');
    const missingTitle = missingItems.map(m => `-${m.fmtDef} ${m.ing}`).join(', ');
    covPillHtml = `<span class="solver-cov-pill warn" title="Missing: ${escapeHtml(missingTitle)}">${metrics.coveragePct.toFixed(0)}%${missingHtml ? ` (${missingHtml})` : ''}</span>`;
  }

  return `
    <!-- SINGLE MERGED COMPACT ACTIVE DISH HEADER -->
    <div class="solver-compact-top-bar">
      <div class="solver-compact-dish-left">
        ${dishVisualHtml}
        <div class="solver-compact-dish-info">
          <div class="solver-compact-title-row">
            <span class="meal-stage-number">${isSolvingPlanned ? 'Planned' : 'Active'}</span>
            <h4 class="solver-dish-name">${safeRecipeName}</h4>
          </div>
          <div class="solver-dish-meta-row">
            ${covPillHtml}
            <span class="solver-badge pot"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="rec-inline-ico" alt="Pot"/> ${recipe.potSize}</span>
            <span class="solver-badge power"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="rec-inline-ico" alt="Power"/> ${powerVal.toLocaleString()}</span>
            <span class="solver-badge slots">${renderIcon('users', { size: 12 })} ${team.length}/5</span>
            ${metrics.potNeededPerCook > 0 ? `<span class="solver-badge pot-warn"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="rec-inline-ico" alt="Pot"/> +${metrics.potNeededPerCook}</span>` : ''}
          </div>
        </div>
      </div>

      <div class="solver-compact-actions-right">
        ${plannedCombinedRecipe ? `
          <button type="button" id="meal-toggle-planned-mode-btn" class="meal-action-pill ${isSolvingPlanned ? 'active' : ''}" title="Switch between solving all Planned Meals together or a single dish">
            ${isSolvingPlanned ? `Planned (${plannedSummary.length})` : `Solve Planned (${plannedSummary.length})`}
          </button>
        ` : ''}
        <div class="toggle-group mini-toggles" id="meal-solver-view-toggles">
          <button type="button" class="toggle-btn ${plannerState.solverViewMode === 'single' ? 'active' : ''}" data-sview="single">Team</button>
          <button type="button" class="toggle-btn ${plannerState.solverViewMode === 'rotation' ? 'active' : ''}" data-sview="rotation" title="Keep duration &amp; swap schedule">Rotation${rotationPlan?.hasSwaps ? ` (+${rotationPlan.swaps.length})` : ''}</button>
        </div>
        <button type="button" onclick="window.openRecipeLevelsModal && window.openRecipeLevelsModal()" class="secondary-btn solver-mini-btn">Recipe Lv</button>
        ${team.length > 0 ? `<button type="button" id="meal-send-to-ta-btn" class="primary-btn solver-mini-btn" data-team-ids="${teamIdsJson}" data-recipe-name="${safeRecipeName}" title="Send squad to Team Analysis">Team Analysis &rarr;</button>` : ''}
      </div>
    </div>

    <!-- TEAM SLOTS / ROTATION -->
    <div class="solver-team-section solver-compact-body">
      ${plannerState.solverViewMode === 'rotation'
        ? renderSwapRotationSchedule(rotationPlan, recipe)
        : `<div class="solver-team-grid">${renderTeamSlotCards(team, recipe)}</div>`}
    </div>

    <!-- COMPACT INGREDIENT COVERAGE STRIP -->
    <div class="solver-coverage-section solver-compact-bars">
      <div class="solver-bars-grid">
        ${renderIngredientCoverageBars(recipe, metrics)}
      </div>
    </div>
  `;
}

// Render 5 Visual Dashboard-Style Team Slot Cards (Nature, A/B/C Pool, Daily Produced Ingredients, 5 Color-Coded Subskills, Swap & Exclude)
function renderTeamSlotCards(team, recipe) {
  const cardsHtml = [];
  const maxSlots = 5;
  const targetIngSet = new Set(Object.keys(recipe?.ingredients || {}));

  for (let i = 0; i < maxSlots; i++) {
    const slotData = team[i];
    if (slotData) {
      const mon = slotData.mon;
      const monId = String(mon.id || '');
      const sprite = getSpriteFromMonData(mon);
      const name = mon.Nickname || mon.Pokemon;
      const spec = mon.Pokemon;
      const stats = getPokemonStats(spec);
      const effLvl = slotData.effLvl || getEffectiveMonLevel(mon);
      const actualLvl = Math.max(1, parseInt(mon.Level) || 30);
      const lvlLabel = effLvl !== actualLvl ? `Lv.${effLvl}` : `Lv.${actualLvl}`;
      const rawNature = mon.Nature || 'Hardy';
      const isMinted = isMonMinted(mon);

      // A / B / C Ingredient Pool (Visual Dashboard style with counts + golden match highlight)
      const ingA = mon['Ingredient A'] || stats?.ingredients?.lvl1?.[0]?.name || '';
      const ingB = mon['Ingredient B'] || stats?.ingredients?.lvl30?.[0]?.name || ingA;
      const ingC = mon['Ingredient C'] || stats?.ingredients?.lvl60?.[0]?.name || ingB;
      const ingACnt = stats?.ingredients?.lvl1?.find(x => x.name === ingA)?.count || stats?.ingredients?.lvl1?.[0]?.count || 1;
      const ingBCnt = stats?.ingredients?.lvl30?.find(x => x.name === ingB)?.count || stats?.ingredients?.lvl30?.[0]?.count || 2;
      const ingCCnt = stats?.ingredients?.lvl60?.find(x => x.name === ingC)?.count || stats?.ingredients?.lvl60?.[0]?.count || 3;
      const poolSlots = [
        { lvl: 1, name: ingA, cnt: ingACnt },
        { lvl: 30, name: ingB, cnt: ingBCnt },
        { lvl: 60, name: ingC, cnt: ingCCnt }
      ].filter(s => s.name);
      const poolHtml = poolSlots.map(s => {
        const isLocked = effLvl < s.lvl;
        const isMatch = targetIngSet.has(s.name);
        return `<span class="ta-ing-sub-item ${isLocked ? 'locked' : ''} ${isMatch ? 'meal-match' : ''}" title="${s.name} x${s.cnt} (Lv.${s.lvl})${isMatch ? ' — Needed for dish' : ''}"><img src="assets/ingredients/${slugify(s.name)}.png" alt="${s.name}" onerror="this.style.display='none'"/><sub>${s.cnt}</sub></span>`;
      }).join('');

      // Daily Produced Ingredients for this Pokémon
      const monYields = slotData.yields || getMonDailyIngredients(mon) || {};
      const prodEntries = Object.entries(monYields)
        .filter(([k, v]) => !k.startsWith('_') && Number(v) > 0.1)
        .sort((a, b) => {
          const aMatch = targetIngSet.has(a[0]) ? 1 : 0;
          const bMatch = targetIngSet.has(b[0]) ? 1 : 0;
          if (bMatch !== aMatch) return bMatch - aMatch;
          return Number(b[1]) - Number(a[1]);
        })
        .slice(0, 4);
      const prodHtml = prodEntries.map(([iName, amt]) => {
        const isMatch = targetIngSet.has(iName);
        return `<span class="meal-slot-prod-chip ${isMatch ? 'meal-match' : ''}" title="${escapeHtml(iName)}: ${Number(amt).toFixed(1)}/day"><img src="assets/ingredients/${slugify(iName)}.png" alt="${escapeHtml(iName)}" onerror="this.style.display='none'"/><strong>${Number(amt).toFixed(1)}</strong></span>`;
      }).join('');

      // All 5 Color-Coded Subskill Badges
      let subskills = [];
      try {
        subskills = typeof mon.Subskills === 'string' ? JSON.parse(mon.Subskills) : (mon.Subskills || []);
      } catch (e) { subskills = []; }
      const subsHtml = [10, 25, 50, 70, 80].map(lvl => {
        const sk = getMealSubskillAtLevel(subskills, lvl);
        if (!sk) return `<span class="inv-sub-pill-mini empty locked">--</span>`;
        const abbr = MEAL_SUB_ABBREVS[sk.name] || sk.name;
        const tierCls = MEAL_GOLD_SUBS.has(sk.name) ? 'sub-gold' : (MEAL_SILVER_SUBS.has(sk.name) ? 'sub-silver' : 'sub-white');
        const stCls = effLvl >= lvl ? 'unlocked' : 'locked';
        return `<span class="inv-sub-pill-mini ${tierCls} ${stCls}" title="Lv.${lvl}: ${sk.name}">${abbr}</span>`;
      }).join('');

      // Contribution badge
      let badgeHtml = '';
      if (slotData.isPinned) {
        badgeHtml = `<span class="slot-badge-pinned">Pinned</span>`;
      } else if (slotData.isOffFilter) {
        badgeHtml = `<span class="slot-badge-offtype">Off-Filter</span>`;
      } else if (slotData.offFilterCovers) {
        badgeHtml = `<span class="slot-badge-primary">${escapeHtml(slotData.offFilterCovers)}</span>`;
      }

      cardsHtml.push(`
        <div class="solver-slot-card active-member meal-vd-slot-card" style="border-top: 3px solid ${slotData.color};">
          <div class="slot-card-header meal-vd-hdr">
            <img src="${sprite}" class="slot-mon-sprite" alt="${escapeHtml(name)}" onerror="this.src='assets/pokemon/default.png'"/>
            <div class="slot-mon-meta">
              <div class="slot-mon-name-line">
                <strong class="slot-mon-name" title="${escapeHtml(name)}">${escapeHtml(name)}</strong>
                <span class="meal-slot-lvl-tag">${lvlLabel}</span>
              </div>
              <div class="slot-mon-sub-line">
                <span class="meal-slot-spec">${escapeHtml(spec)}</span>
                <span class="ta-nature-pill meal-slot-nat" title="${isMinted ? 'Minted (Neutral)' : rawNature}">${isMinted ? `<img src="${MEAL_MINT_ICON_PATH}" class="mint-badge-ico" alt="Mint"/> ` : ''}${rawNature}</span>
                ${badgeHtml}
              </div>
            </div>
          </div>

          <div class="meal-vd-slot-body">
            <div class="meal-vd-pool-row">
              <span class="meal-vd-mini-lbl">Pool:</span>
              <div class="ta-ing-sub-chain meal-vd-ing-chain">${poolHtml}</div>
            </div>
            <div class="meal-vd-prod-row">
              <span class="meal-vd-mini-lbl">Yield/d:</span>
              <div class="meal-vd-prod-chips">${prodHtml || '<span class="text-muted">—</span>'}</div>
            </div>
            <div class="inv-sub-pills-row meal-vd-subs-row">${subsHtml}</div>
          </div>
        </div>
      `);
    } else {
      cardsHtml.push(`
        <div class="solver-slot-card flex-slot meal-vd-flex-card">
          <div class="flex-slot-content">
            <div class="flex-slot-title">Flex Slot ${i + 1}</div>
            <div class="flex-slot-desc">Free slot for berries, healer, or pot expansion</div>
            <button type="button" class="meal-slot-act-btn swap meal-slot-add-pin-btn" title="Pin a Pokémon from your box into this flex slot">+ Pin Pokémon</button>
          </div>
        </div>
      `);
    }
  }

  return cardsHtml.join('');
}

// Render Ingredient Coverage Bars
function renderIngredientCoverageBars(recipe, metrics) {
  if (!metrics || !metrics.deficitDetails) return '';

  return Object.keys(recipe.ingredients).map(ing => {
    const rawDetails = metrics.deficitDetails[ing];
    const req = Number(rawDetails?.req != null ? rawDetails.req : (recipe.ingredients[ing] * plannerState.targetFarmingWindow));
    const produced = Number(rawDetails?.produced != null ? rawDetails.produced : 0);
    const deficit = Number(rawDetails?.deficit != null ? rawDetails.deficit : (typeof rawDetails === 'number' ? rawDetails : Math.max(0, req - produced)));
    const isCovered = deficit <= 0;
    const surplus = Math.max(0, produced - req);

    const fillPct = Math.min(100, (produced / Math.max(1, req)) * 100);

    return `
      <div class="solver-bar-card">
        <div class="bar-header">
          <div class="bar-ing-title">
            <img src="assets/ingredients/${slugify(ing)}.png" class="bar-ing-icon" alt="${ing}" onerror="this.src='assets/items/apple.png'"/>
            <strong>${ing}</strong>
          </div>
          <div class="bar-status ${isCovered ? 'covered' : 'deficit'}" title="${isCovered ? `Covered (+${surplus.toFixed(1)} surplus)` : `Deficit: -${deficit.toFixed(1)} needed`}">
            ${isCovered ? `+${surplus.toFixed(1)}` : `-${deficit.toFixed(1)}`}
          </div>
        </div>
        <div class="bar-track">
          <div class="bar-fill ${isCovered ? 'full' : 'partial'}" style="width: ${fillPct}%;"></div>
        </div>
        <div class="bar-footer">
          <span>Produced: <strong>${produced.toFixed(1)}</strong></span>
          <span>Target: <strong>${req}</strong></span>
        </div>
      </div>
    `;
  }).join('');
}

// Unified Pin Modal Markup (identical to Auto Team Generator)
function renderPinModal(roster) {
  const filtered = filterRosterByUnifiedState(roster, mealPinFilterState);
  return `
    <div id="meal-pin-modal" class="meal-modal-backdrop" style="display:none;">
      <div class="meal-modal-box upf-modal-shell">
        <div class="meal-modal-header">
          <div>
            <h3>Pin Required Pok&eacute;mon (${plannerState.pinnedMonIds.length}/2 Pinned)</h3>
            <p class="meal-modal-desc" style="margin:2px 0 0 0;">Lock up to 2 Pok&eacute;mon onto your farming team. Filter by name, type, specialty, or subskill.</p>
          </div>
          <button id="close-pin-modal" class="meal-modal-close">&times;</button>
        </div>
        ${renderUnifiedRosterFilterBar('meal-pin-upf', mealPinFilterState)}
        <div class="upf-modal-grid meal-modal-grid" id="meal-pin-grid">
          ${filtered.length > 0 ? filtered.map(mon => {
            const isPinned = plannerState.pinnedMonIds.includes(mon.id);
            const isExcluded = plannerState.excludedMonIds.includes(mon.id);
            return renderUnifiedPickerCard(mon, {
              isSelected: isPinned,
              selectedCls: 'selected',
              isBlocked: isExcluded,
              blockedReason: isExcluded ? 'Excluded' : '',
              dataAttr: `data-id="${mon.id}"`,
              badgeText: isPinned ? 'Pinned' : ''
            });
          }).join('') : `<div style="grid-column:1/-1;text-align:center;padding:24px;color:#64748b;font-size:0.84rem;">No Pok&eacute;mon match your active filters.</div>`}
        </div>
        <div class="meal-modal-footer">
          <span style="font-size:0.74rem;color:#64748b;margin-right:auto;">Showing ${filtered.length} of ${roster.length} Pok&eacute;mon</span>
          <button type="button" id="done-pin-modal" class="primary-btn" style="padding:7px 18px;font-weight:700;">Done</button>
        </div>
      </div>
    </div>
  `;
}

// Unified Exclude Modal Markup (identical to Auto Team Generator)
function renderExcludeModal(roster) {
  const filtered = filterRosterByUnifiedState(roster, mealExcludeFilterState);
  return `
    <div id="meal-exclude-modal" class="meal-modal-backdrop" style="display:none;">
      <div class="meal-modal-box upf-modal-shell">
        <div class="meal-modal-header">
          <div>
            <h3>Exclude Pok&eacute;mon from Solver (${plannerState.excludedMonIds.length} Excluded)</h3>
            <p class="meal-modal-desc" style="margin:2px 0 0 0;">Toggle Pok&eacute;mon to exclude from the solver (sleeping, on another island, or leveling up).</p>
          </div>
          <button id="close-exclude-modal" class="meal-modal-close">&times;</button>
        </div>
        ${renderUnifiedRosterFilterBar('meal-exclude-upf', mealExcludeFilterState)}
        <div class="upf-modal-grid meal-modal-grid" id="meal-exclude-grid">
          ${filtered.length > 0 ? filtered.map(mon => {
            const isExcluded = plannerState.excludedMonIds.includes(mon.id);
            const isPinned = plannerState.pinnedMonIds.includes(mon.id);
            return renderUnifiedPickerCard(mon, {
              isSelected: isExcluded,
              selectedCls: 'excluded',
              isBlocked: isPinned,
              blockedReason: isPinned ? 'Pinned' : '',
              dataAttr: `data-id="${mon.id}"`,
              badgeText: isExcluded ? 'Excluded' : ''
            });
          }).join('') : `<div style="grid-column:1/-1;text-align:center;padding:24px;color:#64748b;font-size:0.84rem;">No Pok&eacute;mon match your active filters.</div>`}
        </div>
        <div class="meal-modal-footer">
          <span style="font-size:0.74rem;color:#64748b;margin-right:auto;">Showing ${filtered.length} of ${roster.length} Pok&eacute;mon</span>
          <button type="button" id="done-exclude-modal" class="primary-btn" style="padding:7px 18px;font-weight:700;">Done</button>
        </div>
      </div>
    </div>
  `;
}

// ============================================================================
// 5. EVENT LISTENERS & LOCAL BINDINGS
// ============================================================================
function bindEvents(container, currentRoster, visibleRecipes = [], getCachedSim = null) {
  // Benchmark Level pills (C / 25 / 30 / 50 / 60 / 70 / 80)
  container.querySelectorAll('#meal-benchmark-toggles .meal-bench-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const lvl = e.currentTarget.dataset.level;
      invalidateYieldCache();
      if (typeof window.setBenchmark === 'function') {
        window.setBenchmark(lvl);
      } else if (typeof window.applyGlobalBenchmark === 'function') {
        window.applyGlobalBenchmark(lvl);
      }
    });
  });

  // Note: #meal-max-skill-btn (.pill-max-skills), #bonus-good-camp-btn (.pill-good-camp),
  // and #meal-max-energy-btn (.pill-solo-energy) are handled by ui.js's unified global buff
  // delegation (which updates global state, syncs controls, and calls refreshActiveTab()).

  // Toggle between Planned Meals combined solver and single active dish
  const togglePlannedBtn = container.querySelector('#meal-toggle-planned-mode-btn');
  if (togglePlannedBtn) {
    togglePlannedBtn.addEventListener('click', () => {
      plannerState.solvePlannedMealsMode = !plannerState.solvePlannedMealsMode;
      renderMealRecipePlannerTab();
    });
  }

  // Best Meal for Pinned Team (evaluates all recipes in active Dish Type, auto-fills remaining slots)
  const bestForPinnedBtn = container.querySelector('#meal-best-for-pinned-btn');
  if (bestForPinnedBtn && getCachedSim) {
    bestForPinnedBtn.addEventListener('click', () => {
      const allRecipes = window.RECIPES_DATA || [];
      const catPool = allRecipes.filter(r => plannerState.selectedCategory === 'ALL' || r.category === plannerState.selectedCategory);
      const effPot = getEffectivePotCapacity();
      let bestFullFit = null;
      let bestFullAnyPot = null;
      let bestPartial = null;
      catPool.forEach(r => {
        const sim = getCachedSim(r);
        if (!sim || !sim.metrics) return;
        const pwr = getDishPower(r);
        const fitsPot = (r.potSize || 0) <= effPot || sim.metrics.potCovered;
        if (sim.metrics.isCompleteCoverage) {
          if (fitsPot && (!bestFullFit || pwr > bestFullFit.pwr)) bestFullFit = { r, pwr, cov: 100 };
          if (!bestFullAnyPot || pwr > bestFullAnyPot.pwr) bestFullAnyPot = { r, pwr, cov: 100 };
        }
        const score = (sim.metrics.coveragePct || 0) * 1000000 + pwr;
        if (!bestPartial || score > bestPartial.score) bestPartial = { r, score, cov: Math.round(sim.metrics.coveragePct || 0) };
      });
      const chosen = bestFullFit || bestFullAnyPot || bestPartial;
      if (chosen && chosen.r) {
        plannerState.solvePlannedMealsMode = false;
        plannerState.selectedRecipeName = chosen.r.name;
        renderMealRecipePlannerTab();
        if (typeof window.showAppToast === 'function') {
          window.showAppToast(`Best dish for pinned squad: ${chosen.r.name} (${chosen.cov}% covered)`, 'success');
        }
        const stage2 = document.getElementById('meal-stage-2-container');
        if (stage2) stage2.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  // Available Ingredients Pool mode toggle (Top Producer vs Box Sum)
  container.querySelectorAll('#meal-pool-mode-toggles [data-pmode]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      plannerState.poolDisplayMode = e.currentTarget.dataset.pmode || 'best';
      renderMealRecipePlannerTab();
    });
  });

  // Solver View toggle (Single Team vs Swap Rotation Schedule)
  container.querySelectorAll('#meal-solver-view-toggles [data-sview]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      plannerState.solverViewMode = e.currentTarget.dataset.sview || 'single';
      renderMealRecipePlannerTab();
    });
  });

  const getMealPickerIslandOverride = () => ({
    island: currentIsland,
    areaBonus: currentAreaBonus || 0,
    favoriteBerries: getActiveFavoriteBerries() || [],
    expertSettings: getExpertSettings() || null
  });

  // 1-Click Pin / Unpin button directly on each solved team card
  container.querySelectorAll('.meal-slot-pin-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const monId = String(e.currentTarget.dataset.pinMonId || '');
      if (!monId) return;
      if (plannerState.pinnedMonIds.some(x => String(x) === monId)) {
        plannerState.pinnedMonIds = plannerState.pinnedMonIds.filter(x => String(x) !== monId);
      } else {
        if (plannerState.pinnedMonIds.length >= 5) {
          if (typeof window.showAppToast === 'function') {
            window.showAppToast('You can pin a maximum of 5 Pokémon.', 'error');
          }
          return;
        }
        const nextIds = [...plannerState.pinnedMonIds, monId];
        const nextMons = currentRoster.filter(m => nextIds.includes(String(m.id)));
        const sFlags = nextMons.map(m => getSpecialFlag(m.Pokemon || m.name || m.species));
        if (!isLegalSpecialTeam(sFlags[0] || 0, sFlags[1] || 0, sFlags[2] || 0, sFlags[3] || 0, sFlags[4] || 0)) {
          if (typeof window.showAppToast === 'function') {
            window.showAppToast('Only 1 Special Pokémon may be fielded per team (except the Latios + Latias Eon Duo).', 'error');
          }
          return;
        }
        plannerState.pinnedMonIds.push(monId);
        plannerState.excludedMonIds = plannerState.excludedMonIds.filter(x => String(x) !== monId);
      }
      persistentSimCache.clear();
      renderMealRecipePlannerTab();
    });
  });

  // Live Pinned Squad chip 1-click unpin buttons
  container.querySelectorAll('.meal-pinned-chip-x').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const monId = String(e.currentTarget.dataset.unpinId || '');
      if (!monId) return;
      plannerState.pinnedMonIds = plannerState.pinnedMonIds.filter(x => String(x) !== monId);
      persistentSimCache.clear();
      renderMealRecipePlannerTab();
    });
  });

  // Separate Clear Excluded button
  const clearExclBtn = container.querySelector('#meal-clear-excluded-btn');
  if (clearExclBtn) {
    clearExclBtn.addEventListener('click', () => {
      plannerState.excludedMonIds = [];
      persistentSimCache.clear();
      renderMealRecipePlannerTab();
    });
  }

  // Per-Slot Remove / Replace button (unpins if pinned, or excludes if auto-filled)
  container.querySelectorAll('.meal-slot-remove-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const monId = String(e.currentTarget.dataset.removeMonId || '');
      const wasPinned = e.currentTarget.dataset.isPinned === '1';
      if (!monId) return;
      if (wasPinned) {
        plannerState.pinnedMonIds = plannerState.pinnedMonIds.filter(x => x !== monId);
      } else if (!plannerState.excludedMonIds.includes(monId)) {
        plannerState.excludedMonIds.push(monId);
      }
      persistentSimCache.clear();
      renderMealRecipePlannerTab();
    });
  });

  // Flex Slot "+ Pin Pokémon" button
  container.querySelectorAll('.meal-slot-add-pin-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const pinBtn = container.querySelector('#meal-pin-btn');
      if (pinBtn) pinBtn.click();
    });
  });

  // Base Pot Capacity adjustable input (21–87)
  const potInput = container.querySelector('#meal-base-pot-input');
  if (potInput) {
    potInput.addEventListener('change', (e) => {
      const clamped = Math.max(21, Math.min(87, parseInt(e.target.value, 10) || 87));
      plannerState.potCapacity = clamped;
      renderMealRecipePlannerTab();
    });
  }

  // Pot capacity quick preset buttons (21 / 57 / 69 / 87)
  container.querySelectorAll('#pot-capacity-toggles .meal-toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const val = parseInt(e.currentTarget.dataset.val, 10) || 87;
      plannerState.potCapacity = Math.max(21, Math.min(87, val));
      renderMealRecipePlannerTab();
    });
  });

  // Farming window toggles
  container.querySelectorAll('#farming-window-toggles .meal-toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      plannerState.targetFarmingWindow = parseInt(e.currentTarget.dataset.val) || 3;
      renderMealRecipePlannerTab();
    });
  });

  // Strategy toggles
  container.querySelectorAll('#strategy-toggles .meal-toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      plannerState.optimizationStrategy = e.currentTarget.dataset.val || 'power';
      renderMealRecipePlannerTab();
    });
  });

  // Event & Expert Mode Bonus Toggles
  const bonusExtraIngBtn = container.querySelector('#bonus-extra-ing-btn');
  if (bonusExtraIngBtn) {
    bonusExtraIngBtn.addEventListener('click', () => {
      plannerState.bonusExtraIng = !plannerState.bonusExtraIng;
      invalidateYieldCache();
      renderMealRecipePlannerTab();
    });
  }

  const bonusSkillRateBtn = container.querySelector('#bonus-skill-rate-btn');
  if (bonusSkillRateBtn) {
    bonusSkillRateBtn.addEventListener('click', () => {
      plannerState.bonusSkillRate = !plannerState.bonusSkillRate;
      invalidateYieldCache();
      renderMealRecipePlannerTab();
    });
  }

  const bonusSkillLvlBtn = container.querySelector('#bonus-skill-level-btn');
  if (bonusSkillLvlBtn) {
    bonusSkillLvlBtn.addEventListener('click', () => {
      plannerState.bonusSkillLevel = plannerState.bonusSkillLevel === 0 ? 1 : (plannerState.bonusSkillLevel === 1 ? 3 : 0);
      invalidateYieldCache();
      renderMealRecipePlannerTab();
    });
  }

  const bonusSpeedBtn = container.querySelector('#bonus-speed-btn');
  if (bonusSpeedBtn) {
    bonusSpeedBtn.addEventListener('click', () => {
      plannerState.bonusSpeedBoost = plannerState.bonusSpeedBoost === 0 ? 0.10 : (plannerState.bonusSpeedBoost === 0.10 ? 0.25 : 0);
      invalidateYieldCache();
      renderMealRecipePlannerTab();
    });
  }

  const bonusDishBtn = container.querySelector('#bonus-dish-power-btn');
  if (bonusDishBtn) {
    bonusDishBtn.addEventListener('click', () => {
      plannerState.bonusDishMultiplier = plannerState.bonusDishMultiplier > 1.0 ? 1.0 : 1.5;
      renderMealRecipePlannerTab();
    });
  }

  // Shared Filter Roster Modal button for Meal Pool
  const filterModalBtn = container.querySelector('#meal-filter-modal-btn');
  if (filterModalBtn) {
    filterModalBtn.addEventListener('click', () => {
      if (typeof window.openFilterModal === 'function') {
        window.openFilterModal({
          title: 'Filter Meal Pool',
          filters: mealFilterSets,
          onChange: () => {
            persistentSimCache.clear();
            renderMealRecipePlannerTab();
          },
          onReset: () => {
            clearMealFilterSets();
            renderMealRecipePlannerTab();
          }
        });
      }
    });
  }
  const filterResetBtn = container.querySelector('#meal-filter-reset-btn');
  if (filterResetBtn) {
    filterResetBtn.addEventListener('click', () => {
      clearMealFilterSets();
      renderMealRecipePlannerTab();
    });
  }

  // Group Focus Mode toggles (Full Box | Island Fav | Pick Type)
  container.querySelectorAll('#meal-group-mode-toggles .meal-group-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const mode = e.currentTarget.dataset.gmode || 'all';
      if (mode === 'types') {
        plannerState.groupMode = 'types';
        plannerState.typePopoverOpen = !plannerState.typePopoverOpen;
      } else {
        plannerState.groupMode = mode;
        plannerState.typePopoverOpen = false;
      }
      persistentSimCache.clear();
      renderMealRecipePlannerTab();
    });
  });

  // 18-Type Picker Popover chips
  container.querySelectorAll('#meal-type-picker-popover .meal-type-chip').forEach(chip => {
    chip.addEventListener('click', (e) => {
      const t = e.currentTarget.dataset.ptype;
      if (!t) return;
      plannerState.groupMode = 'types';
      if (plannerState.selectedTypes.includes(t)) {
        plannerState.selectedTypes = plannerState.selectedTypes.filter(x => x !== t);
      } else {
        plannerState.selectedTypes = [...plannerState.selectedTypes, t];
      }
      if (plannerState.selectedTypes.length === 0) plannerState.groupMode = 'all';
      persistentSimCache.clear();
      renderMealRecipePlannerTab();
    });
  });
  container.querySelector('#meal-type-pop-clear')?.addEventListener('click', () => {
    plannerState.selectedTypes = [];
    plannerState.groupMode = 'all';
    persistentSimCache.clear();
    renderMealRecipePlannerTab();
  });
  container.querySelector('#meal-type-pop-done')?.addEventListener('click', () => {
    plannerState.typePopoverOpen = false;
    renderMealRecipePlannerTab();
  });

  // Off-Type Allowance segmented pills (Pure 0 | +1 Off | +2 Off | Any)
  container.querySelectorAll('#meal-offtype-cap-toggles .meal-offcap-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const cap = parseInt(e.currentTarget.dataset.offcap, 10);
      plannerState.maxOffTypeAllowed = isNaN(cap) ? 1 : cap;
      plannerState.allowOffTypeBypass = plannerState.maxOffTypeAllowed > 0;
      persistentSimCache.clear();
      renderMealRecipePlannerTab();
    });
  });

  // Pure vs +1 Off-Type Insight Banner click -> jump directly to dish with that off-type cap
  container.querySelectorAll('.meal-insight-card.clickable').forEach(card => {
    card.addEventListener('click', (e) => {
      const recName = e.currentTarget.dataset.insightRecipe;
      const offCap = parseInt(e.currentTarget.dataset.insightOff, 10);
      if (!recName) return;
      if (!isNaN(offCap)) {
        plannerState.maxOffTypeAllowed = offCap;
        plannerState.allowOffTypeBypass = offCap > 0;
      }
      plannerState.solvePlannedMealsMode = false;
      plannerState.selectedRecipeName = recName;
      persistentSimCache.clear();
      renderMealRecipePlannerTab();
      const stage2 = document.getElementById('meal-stage-2-container');
      if (stage2) stage2.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  });

  // Recipe category buttons
  container.querySelectorAll('.meal-cat-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      plannerState.selectedCategory = e.currentTarget.dataset.cat || 'ALL';
      renderMealRecipePlannerTab();
    });
  });

  // Recipe search input
  const searchInput = container.querySelector('#recipe-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      plannerState.recipeSearchQuery = e.target.value;
      renderMealRecipePlannerTab();
      const newInput = document.getElementById('recipe-search-input');
      if (newInput) {
        newInput.focus();
        newInput.setSelectionRange(newInput.value.length, newInput.value.length);
      }
    });
  }

  // Dish Filters: Fits Pot, Min Strength, Ingredient Filter Popover & Reset
  container.querySelector('#meal-dish-fitspot-btn')?.addEventListener('click', () => {
    plannerState.dishFitsPotOnly = !plannerState.dishFitsPotOnly;
    renderMealRecipePlannerTab();
  });
  container.querySelectorAll('#meal-dish-minstr-toggles .meal-minstr-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      plannerState.dishMinPower = parseInt(e.currentTarget.dataset.minstr, 10) || 0;
      renderMealRecipePlannerTab();
    });
  });
  container.querySelector('#meal-dish-ing-filter-btn')?.addEventListener('click', () => {
    plannerState.dishIngPopoverOpen = !plannerState.dishIngPopoverOpen;
    renderMealRecipePlannerTab();
  });
  container.querySelectorAll('#meal-dish-ing-popover .meal-dish-ing-chip').forEach(chip => {
    chip.addEventListener('click', (e) => {
      const ing = e.currentTarget.dataset.ding;
      if (!ing) return;
      if (plannerState.dishFilterIngs.includes(ing)) {
        plannerState.dishFilterIngs = plannerState.dishFilterIngs.filter(x => x !== ing);
      } else {
        plannerState.dishFilterIngs = [...plannerState.dishFilterIngs, ing];
      }
      renderMealRecipePlannerTab();
    });
  });
  container.querySelector('#meal-dish-ing-clear')?.addEventListener('click', () => {
    plannerState.dishFilterIngs = [];
    renderMealRecipePlannerTab();
  });
  container.querySelector('#meal-dish-ing-done')?.addEventListener('click', () => {
    plannerState.dishIngPopoverOpen = false;
    renderMealRecipePlannerTab();
  });
  container.querySelector('#meal-dish-filters-reset-btn')?.addEventListener('click', () => {
    plannerState.dishFitsPotOnly = true;
    plannerState.dishMinPower = 0;
    plannerState.dishFilterIngs = [];
    plannerState.dishIngPopoverOpen = false;
    plannerState.showOnlyMakeable = false;
    plannerState.recipeSearchQuery = '';
    renderMealRecipePlannerTab();
  });

  container.querySelector('#meal-recipe-search-clear')?.addEventListener('click', () => {
    plannerState.recipeSearchQuery = '';
    renderMealRecipePlannerTab();
  });
  container.querySelector('#meal-dish-makeable-btn')?.addEventListener('click', () => {
    plannerState.showOnlyMakeable = !plannerState.showOnlyMakeable;
    renderMealRecipePlannerTab();
  });

  // Makeable only checkbox
  const makeableToggle = container.querySelector('#makeable-only-toggle');
  if (makeableToggle) {
    makeableToggle.addEventListener('change', (e) => {
      plannerState.showOnlyMakeable = e.target.checked;
      renderMealRecipePlannerTab();
    });
  }

  // Recipe discovery card click -> Load into Stage 1 Detail Solver above without page jumping
  container.querySelectorAll('.rec-dish-card').forEach(card => {
    card.addEventListener('click', (e) => {
      const recName = e.currentTarget.dataset.recipe;
      if (recName) {
        plannerState.solvePlannedMealsMode = false;
        plannerState.selectedRecipeName = recName;
        renderMealRecipePlannerTab();
      }
    });
  });

  // Expand / Collapse Recipes button
  const expandBtn = container.querySelector('#meal-expand-recipes-btn');
  if (expandBtn) {
    expandBtn.addEventListener('click', () => {
      plannerState.showAllRecipes = !plannerState.showAllRecipes;
      renderMealRecipePlannerTab();
    });
  }

  // 1-Click Send Solved Squad to Team Analysis (transfers Island, Area Bonus, Expert, Pot, Benchmark, Buffs & Dish)
  const sendTaBtn = container.querySelector('#meal-send-to-ta-btn');
  if (sendTaBtn) {
    sendTaBtn.addEventListener('click', () => {
      try {
        const ids = JSON.parse(sendTaBtn.dataset.teamIds || '[]');
        const rName = sendTaBtn.dataset.recipeName || plannerState.selectedRecipeName;
        const ctx = getPlannerIslandContext();
        const allRecipes = window.RECIPES_DATA || [];
        const matchedRec = allRecipes.find(r => r.name === rName);
        const dishCat = matchedRec?.category || (plannerState.selectedCategory !== 'ALL' ? plannerState.selectedCategory : 'ALL');

        if (rName && matchedRec && typeof window !== 'undefined' && typeof window.applyPlannedMealsSummary === 'function') {
          window.applyPlannedMealsSummary([
            { slot: 1, name: matchedRec.name },
            { slot: 2, name: matchedRec.name },
            { slot: 3, name: matchedRec.name }
          ]);
        }

        if (Array.isArray(ids) && ids.length > 0) {
          loadGeneratedTeamIntoAnalysis(ids, {
            island: ctx.selectedIsland,
            areaBonus: ctx.areaBonus,
            favoriteBerries: ctx.favoriteBerries,
            expertSettings: ctx.expertSettings,
            dishCategory: dishCat,
            potSize: getBasePotCapacity(),
            benchmark: getBenchmarkLevel(),
            goodCamp: getIsGoodCampActive(),
            maxSkillSeeds: isMaxSkillInvestment,
            sessionName: `Meal: ${rName}`
          });
        }
      } catch (err) {
        console.error('Failed to send meal squad to Team Analysis:', err);
      }
    });
  }

  // Pin button -> open shared Visual Dashboard Roster Picker modal (up to 5 pinned, sorted by Ing, pinned floated to top)
  const pinBtn = container.querySelector('#meal-pin-btn');
  if (pinBtn) {
    pinBtn.addEventListener('click', () => {
      openSharedRosterPickerModal({
        mode: 'pin',
        closeOnSelect: false,
        defaultSort: 'ingYield',
        floatSelectedFirst: true,
        maxSelected: 5,
        islandOverride: getMealPickerIslandOverride(),
        title: () => `Pin Required Pokémon (${plannerState.pinnedMonIds.length}/5)`,
        getSelectedIds: () => plannerState.pinnedMonIds,
        checkSpecialLimit: true,
        onClearAll: () => {
          plannerState.pinnedMonIds = [];
          persistentSimCache.clear();
          renderMealRecipePlannerTab();
        },
        onToggle: (monId) => {
          const id = String(monId);
          if (plannerState.pinnedMonIds.some(x => String(x) === id)) {
            plannerState.pinnedMonIds = plannerState.pinnedMonIds.filter(x => String(x) !== id);
          } else {
            if (plannerState.pinnedMonIds.length >= 5) {
              if (typeof window.showAppToast === 'function') {
                window.showAppToast('You can pin a maximum of 5 Pokémon.', 'error');
              }
              return;
            }
            const nextIds = [...plannerState.pinnedMonIds, id];
            const nextMons = currentRoster.filter(m => nextIds.includes(String(m.id)));
            const sFlags = nextMons.map(m => getSpecialFlag(m.Pokemon || m.name || m.species));
            if (!isLegalSpecialTeam(sFlags[0] || 0, sFlags[1] || 0, sFlags[2] || 0, sFlags[3] || 0, sFlags[4] || 0)) {
              if (typeof window.showAppToast === 'function') {
                window.showAppToast('Only 1 Special Pokémon may be fielded per team (except the Latios + Latias Eon Duo).', 'error');
              }
              return;
            }
            plannerState.pinnedMonIds.push(id);
            plannerState.excludedMonIds = plannerState.excludedMonIds.filter(x => String(x) !== id);
          }
          persistentSimCache.clear();
          renderMealRecipePlannerTab();
        }
      });
    });
  }

  // Exclude button -> open shared Visual Dashboard Roster Picker modal (mode: 'exclude', sorted by Ing, excluded floated to top)
  const excludeBtn = container.querySelector('#meal-exclude-btn');
  if (excludeBtn) {
    excludeBtn.addEventListener('click', () => {
      openSharedRosterPickerModal({
        mode: 'exclude',
        closeOnSelect: false,
        defaultSort: 'ingYield',
        floatSelectedFirst: true,
        islandOverride: getMealPickerIslandOverride(),
        title: () => `Exclude Pokémon from Meal Solver (${plannerState.excludedMonIds.length})`,
        getSelectedIds: () => plannerState.excludedMonIds,
        checkSpecialLimit: false,
        onClearAll: () => {
          plannerState.excludedMonIds = [];
          persistentSimCache.clear();
          renderMealRecipePlannerTab();
        },
        onToggle: (monId) => {
          const id = String(monId);
          if (plannerState.excludedMonIds.some(x => String(x) === id)) {
            plannerState.excludedMonIds = plannerState.excludedMonIds.filter(x => String(x) !== id);
          } else {
            plannerState.excludedMonIds.push(id);
            plannerState.pinnedMonIds = plannerState.pinnedMonIds.filter(x => String(x) !== id);
          }
          persistentSimCache.clear();
          renderMealRecipePlannerTab();
        }
      });
    });
  }

  // Legacy modal fallback cleanup (unused now that shared picker handles Pin/Exclude)
  const pinModal = null;
  if (false && pinModal) {
    const closePin = () => {
      activeOpenModal = null;
      lastModalScrollTop = 0;
      pinModal.style.display = 'none';
    };
    container.querySelector('#close-pin-modal')?.addEventListener('click', closePin);
    container.querySelector('#done-pin-modal')?.addEventListener('click', closePin);
    pinModal.addEventListener('click', (e) => { if (e.target === pinModal) closePin(); });

    const restoreSearchFocus = (inputId, reason) => {
      if (reason !== 'search') return;
      const el = document.getElementById(inputId);
      if (el) {
        el.focus();
        const len = el.value.length;
        try { el.setSelectionRange(len, len); } catch (e) {}
      }
    };

    attachUnifiedRosterFilterListeners(pinModal, 'meal-pin-upf', mealPinFilterState, (reason) => {
      activeOpenModal = 'pin';
      renderMealRecipePlannerTab();
      restoreSearchFocus('meal-pin-upf-search', reason);
    });

    pinModal.querySelectorAll('.upf-mon-card').forEach(item => {
      item.addEventListener('click', () => {
        if (item.dataset.blocked === 'true' || item.classList.contains('is-special-blocked')) return;
        const id = item.dataset.id;
        const gridEl = pinModal.querySelector('.upf-modal-grid');
        lastModalScrollTop = gridEl ? gridEl.scrollTop : 0;
        if (plannerState.pinnedMonIds.includes(id)) {
          plannerState.pinnedMonIds = plannerState.pinnedMonIds.filter(x => x !== id);
        } else {
          if (plannerState.pinnedMonIds.length >= 2) {
            if (typeof window !== 'undefined' && typeof window.showAppToast === 'function') {
              window.showAppToast('You can pin a maximum of 2 required Pokémon.', 'error');
            } else {
              alert('You can pin a maximum of 2 required Pokémon.');
            }
            return;
          }
          // Enforce 1-Special-Pokemon-per-team rule (with Latios + Latias Eon Duo exception)
          const nextPinnedIds = [...plannerState.pinnedMonIds, id];
          const nextPinnedMons = currentRoster.filter(m => nextPinnedIds.includes(String(m.id)));
          const sFlags = nextPinnedMons.map(m => getSpecialFlag(m.Pokemon || m.name || m.species));
          if (!isLegalSpecialTeam(sFlags[0] || 0, sFlags[1] || 0, 0, 0, 0)) {
            if (typeof window !== 'undefined' && typeof window.showAppToast === 'function') {
              window.showAppToast('Only 1 Special Pokémon may be fielded per team (except the Latios + Latias Eon Duo).', 'error');
            } else {
              alert('Only 1 Special Pokémon may be fielded per team (except the Latios + Latias Eon Duo).');
            }
            return;
          }
          plannerState.pinnedMonIds.push(id);
        }
        activeOpenModal = 'pin';
        renderMealRecipePlannerTab();
      });
    });
  }

  // Legacy exclude modal fallback (unused — shared picker handles Exclude above)
  const excludeModal = null;
  if (false && excludeModal) {
    excludeBtn.addEventListener('click', () => {
      activeOpenModal = 'exclude';
      lastModalScrollTop = 0;
      excludeModal.style.display = 'flex';
    });
    const closeExclude = () => {
      activeOpenModal = null;
      lastModalScrollTop = 0;
      excludeModal.style.display = 'none';
    };
    container.querySelector('#close-exclude-modal')?.addEventListener('click', closeExclude);
    container.querySelector('#done-exclude-modal')?.addEventListener('click', closeExclude);
    excludeModal.addEventListener('click', (e) => { if (e.target === excludeModal) closeExclude(); });

    attachUnifiedRosterFilterListeners(excludeModal, 'meal-exclude-upf', mealExcludeFilterState, (reason) => {
      activeOpenModal = 'exclude';
      renderMealRecipePlannerTab();
      if (reason === 'search') {
        const el = document.getElementById('meal-exclude-upf-search');
        if (el) {
          el.focus();
          const len = el.value.length;
          try { el.setSelectionRange(len, len); } catch (e) {}
        }
      }
    });

    excludeModal.querySelectorAll('.upf-mon-card').forEach(item => {
      item.addEventListener('click', () => {
        if (item.dataset.blocked === 'true' || item.classList.contains('is-special-blocked')) return;
        const id = item.dataset.id;
        const gridEl = excludeModal.querySelector('.upf-modal-grid');
        lastModalScrollTop = gridEl ? gridEl.scrollTop : 0;
        if (plannerState.excludedMonIds.includes(id)) {
          plannerState.excludedMonIds = plannerState.excludedMonIds.filter(x => x !== id);
        } else {
          plannerState.excludedMonIds.push(id);
        }
        activeOpenModal = 'exclude';
        renderMealRecipePlannerTab();
      });
    });
  }

  // Clear Pins button (only clears pins, preserving exclusions)
  const resetPinsBtn = container.querySelector('#meal-clear-pins-btn');
  if (resetPinsBtn) {
    resetPinsBtn.addEventListener('click', () => {
      plannerState.pinnedMonIds = [];
      persistentSimCache.clear();
      renderMealRecipePlannerTab();
    });
  }
}

export function initMealPlannerUI() {
  window.renderMealRecipePlannerTab = renderMealRecipePlannerTab;
  window.toggleMealBypass = function() {
    plannerState.allowOffTypeBypass = !plannerState.allowOffTypeBypass;
    renderMealRecipePlannerTab();
  };
}
