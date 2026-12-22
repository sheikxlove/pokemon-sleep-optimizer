// ============================================================================
// src/eventPlanner.js
// Generalized Event Bonus & Weekly Planner Engine
// Supports Presets, Targeted Helper Bonus Rules (Condition -> Effect),
// Custom Favorite Berry Pinning (Standard & Expert 2.4x/2.0x),
// Cooking/Pot/Extra Tasty Scaling, Dish Energy (+15/d), and Custom Presets.
// ============================================================================

import { MAIN_SKILLS_DB } from './pokemonData.js?v=310';

export const CUSTOM_EVENT_PRESETS_KEY = 'custom_event_presets';
export const GLOBAL_EVENT_CONFIG_KEY = 'global_event_planner';
export const GLOBAL_EVENT_TAB_OVERRIDES_KEY = 'global_event_tab_overrides';
export const EVENT_TAB_KEYS = ['dashboard', 'evaluator', 'comparison', 'teamAnalysis', 'teamOptimizer', 'investment', 'mealPlanner'];

export const TYPE_BERRY_LIST = [
  { type: 'Normal',   berry: 'Persim', emoji: '' },
  { type: 'Fire',     berry: 'Leppa',  emoji: '' },
  { type: 'Water',    berry: 'Oran',   emoji: '' },
  { type: 'Electric', berry: 'Grepa',  emoji: '' },
  { type: 'Grass',    berry: 'Durin',  emoji: '' },
  { type: 'Ice',      berry: 'Rawst',  emoji: '' },
  { type: 'Fighting', berry: 'Cheri',  emoji: '' },
  { type: 'Poison',   berry: 'Chesto', emoji: '' },
  { type: 'Ground',   berry: 'Figy',   emoji: '' },
  { type: 'Flying',   berry: 'Pamtre', emoji: '' },
  { type: 'Psychic',  berry: 'Mago',   emoji: '' },
  { type: 'Bug',      berry: 'Lum',    emoji: '' },
  { type: 'Rock',     berry: 'Sitrus', emoji: '' },
  { type: 'Ghost',    berry: 'Bluk',   emoji: '' },
  { type: 'Dragon',   berry: 'Yache',  emoji: '' },
  { type: 'Dark',     berry: 'Wiki',   emoji: '' },
  { type: 'Steel',    berry: 'Belue',  emoji: '' },
  { type: 'Fairy',    berry: 'Pecha',  emoji: '' }
];

export const TYPE_TO_BERRY = Object.fromEntries(TYPE_BERRY_LIST.map(x => [x.type, x.berry]));
export const BERRY_TO_TYPE = Object.fromEntries(TYPE_BERRY_LIST.map(x => [x.berry, x.type]));
export const BERRY_TO_EMOJI = Object.fromEntries(TYPE_BERRY_LIST.map(x => [x.berry, x.emoji]));

export const SKILL_EFFECT_OPTIONS = [
  { id: 'ingredients',   label: 'Ingredient-Gathering (Magnet / Draw)' },
  { id: 'energy',        label: 'Energy Recovery (E4E / Cheer / Charge)' },
  { id: 'berries',       label: 'Berry Burst / Draco Meteor' },
  { id: 'strength',      label: 'Charge Strength / Berry Zone' },
  { id: 'pot_expansion', label: 'Cooking Power-Up (Pot Size)' },
  { id: 'tasty_chance',  label: 'Tasty Chance (Extra Tasty Crit)' },
  { id: 'extra_helps',   label: 'Extra Helpful / Helper Boost' },
  { id: 'dream_shards',  label: 'Dream Shard Magnet' }
];

export const SKILL_EFFECT_SHORT_LABELS = {
  all: 'Skill Out',
  ingredients: 'Skill Ing',
  energy: 'Skill Energy',
  berries: 'Skill Berries',
  strength: 'Skill Str',
  pot_expansion: 'Skill Pot',
  tasty_chance: 'Tasty Crit',
  extra_helps: 'Extra Helps',
  dream_shards: 'Skill Shards'
};

export function createEmptyRule(overrides = {}) {
  return {
    id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    enabled: true,
    badgeEmoji: '',
    targetMode: 'all', // 'all' | 'berry_type' | 'specialty' | 'skill_effect'
    berries: [],       // e.g. ['Bluk', 'Leppa']
    specialties: [],   // e.g. ['Berries', 'Ingredients', 'Skills']
    skillEffects: ['ingredients'], // e.g. ['ingredients']
    berryStrengthMult: 1.0, // 1.0 | 1.25 | 1.5 | 2.0 | custom
    extraBerryDrop: 0,      // 0 | 1 | 2
    extraIngDrop: 0,       // 0 | 1 | 2
    extraSpecificIng: '',  // e.g. 'Snackable Nuts' (Bountiful Banquet +1 featured ing per regular ing help)
    extraSpecificIngQty: 0, // 0 | 1 | 2
    carryLimitBonus: 0,    // 0 | 5 | 10 | 15 | custom
    carryLimitMult: 1.0,   // 1.0 | 1.5 (Buncha Berries 1.5x carry limit)
    helpingSpeedMult: 1.0, // 1.0 | 1.1 | 1.2 | 1.25 | custom
    skillTriggerMult: 1.0, // 1.0 | 1.25 | 1.5 | 2.0 | custom
    skillLevelBoost: 0,    // 0 | 1 | 2 | 3 | 5
    skillEffectMult: 1.0,  // 1.0 | 1.25 | 1.4 | 1.5 | 2.0 | custom
    skillEffectTarget: 'all', // 'all' | effect category id
    ...overrides
  };
}

export function createDefaultEventConfig() {
  return {
    presetId: 'standard', // 'standard' | 'type_spotlight' | 'cooking_week' | 'all_skill_week' | 'custom' | 'saved:<id>'
    spotlightTypes: ['Ghost'],
    rules: [],
    berryOverride: {
      enabled: false,
      useExpertSlots: false,
      pinnedBerries: [],
      expertMainBerry: '',
      expertSubBerries: []
    },
    cooking: {
      dishStrengthMult: 1.0, // 1.0 | 1.25 | 1.5 | 2.0 | custom
      potSizeMult: 1.0,      // 1.0 | 1.5 | 2.0 | 3.0 | 4.0 | custom
      potFlatBonus: 0,       // +0 | +10 | +20 | +30 | custom
      basePotSize: 87,
      bonusMealEnergy: false, // +5 Energy per meal (+15 daily across 3 meals)
      forcedDishCategory: '', // '' | 'ALL' | 'Curry' | 'Salad' | 'Dessert'
      featuredIngredient: '', // e.g. 'Snackable Nuts' (conditional dish & filler mult)
      featuredIngDishMult: 1.0, // e.g. 1.5 (1.5x ONLY on recipes containing featuredIngredient + 1.5x filler)
      extraTastyChanceBonus: 0 // additive weekday/Sunday Extra Tasty crit chance (e.g. 0.10 for +10%)
    },
    research: {
      candyMult: 1.0,        // Informational: Sleep Research Candy multiplier (1.0 | 1.5 | 2.0 | 3.0)
      dreamShardMult: 1.0,   // Informational: Sleep Research Dream Shard multiplier (1.0 | 1.5 | 2.0 | 3.0)
      sleepExpMult: 1.0,     // Informational: Sleep EXP multiplier (1.0 | 1.5 | 2.0 | 3.0)
      drowsyPowerMult: 1.0,  // Informational: Drowsy Power multiplier (1.0 | 1.5 | 2.0 | 4.0)
      candyBoostMode: 'none' // Informational: 'none' | 'mini' | 'full'
    }
  };
}

export function normalizeEventConfig(raw) {
  const def = createDefaultEventConfig();
  if (!raw || typeof raw !== 'object') return def;
  return {
    presetId: raw.presetId || 'standard',
    officialTitle: raw.officialTitle || '',
    spotlightTypes: Array.isArray(raw.spotlightTypes) && raw.spotlightTypes.length > 0
      ? [...raw.spotlightTypes]
      : ['Ghost'],
    rules: Array.isArray(raw.rules)
      ? raw.rules.map(r => createEmptyRule(r))
      : [],
    berryOverride: {
      enabled: !!(raw.berryOverride && raw.berryOverride.enabled),
      useExpertSlots: !!(raw.berryOverride && raw.berryOverride.useExpertSlots),
      pinnedBerries: Array.isArray(raw.berryOverride?.pinnedBerries) ? [...raw.berryOverride.pinnedBerries] : [],
      expertMainBerry: raw.berryOverride?.expertMainBerry || '',
      expertSubBerries: Array.isArray(raw.berryOverride?.expertSubBerries) ? [...raw.berryOverride.expertSubBerries] : []
    },
    cooking: {
      dishStrengthMult: Number(raw.cooking?.dishStrengthMult) || 1.0,
      potSizeMult: Number(raw.cooking?.potSizeMult) || 1.0,
      potFlatBonus: Math.max(0, Number(raw.cooking?.potFlatBonus) || 0),
      basePotSize: Math.max(21, Math.min(87, Number(raw.cooking?.basePotSize) || 87)),
      bonusMealEnergy: !!(raw.cooking && raw.cooking.bonusMealEnergy),
      forcedDishCategory: String(raw.cooking?.forcedDishCategory || ''),
      featuredIngredient: String(raw.cooking?.featuredIngredient || ''),
      featuredIngDishMult: Number(raw.cooking?.featuredIngDishMult) || 1.0,
      extraTastyChanceBonus: Math.max(0, Math.min(0.70, Number(raw.cooking?.extraTastyChanceBonus) || 0))
    },
    research: {
      candyMult: Number(raw.research?.candyMult) || 1.0,
      dreamShardMult: Number(raw.research?.dreamShardMult) || 1.0,
      sleepExpMult: Number(raw.research?.sleepExpMult) || 1.0,
      drowsyPowerMult: Number(raw.research?.drowsyPowerMult) || 1.0,
      candyBoostMode: String(raw.research?.candyBoostMode || 'none')
    }
  };
}

/**
 * Builds an EventConfig for one of the built-in presets or loads a saved preset.
 */
export function buildPresetEventConfig(presetId, currentConfig = null, savedPresets = []) {
  const prev = normalizeEventConfig(currentConfig);

  if (presetId && presetId.startsWith('saved:')) {
    const savedId = presetId.slice('saved:'.length);
    const found = savedPresets.find(p => p.id === savedId);
    if (found && found.config) {
      const loaded = normalizeEventConfig(JSON.parse(JSON.stringify(found.config)));
      loaded.presetId = presetId;
      return loaded;
    }
  }

  if (presetId === 'standard') {
    return {
      ...createDefaultEventConfig(),
      spotlightTypes: prev.spotlightTypes,
      // Keep manual berry override only if user isn't clearing, or reset cleanly for Standard Week
      berryOverride: {
        ...prev.berryOverride,
        enabled: false
      }
    };
  }

  if (presetId === 'type_spotlight') {
    const types = (prev.spotlightTypes && prev.spotlightTypes.length > 0) ? prev.spotlightTypes : ['Ghost'];
    const berries = types.map(t => TYPE_TO_BERRY[t]).filter(Boolean);
    const isHalloweenTheme = types.includes('Ghost') || types.includes('Dark');
    return {
      presetId: 'type_spotlight',
      spotlightTypes: [...types],
      rules: [
        createEmptyRule({
          id: 'rule_spotlight',
          badgeEmoji: isHalloweenTheme ? '' : '',
          targetMode: 'berry_type',
          berries: [...berries],
          extraIngDrop: 1,
          skillTriggerMult: 1.25,
          skillLevelBoost: 3,
          skillEffectMult: 1.0,
          skillEffectTarget: 'all'
        })
      ],
      berryOverride: {
        ...prev.berryOverride,
        enabled: true,
        pinnedBerries: [...berries],
        expertMainBerry: berries[0] || prev.berryOverride.expertMainBerry || '',
        expertSubBerries: berries.slice(1, 3)
      },
      cooking: {
        dishStrengthMult: 1.0,
        potSizeMult: 1.0,
        basePotSize: prev.cooking.basePotSize || 87,
        bonusMealEnergy: false
      }
    };
  }

  if (presetId === 'cooking_week') {
    return {
      presetId: 'cooking_week',
      spotlightTypes: prev.spotlightTypes,
      rules: [
        createEmptyRule({
          id: 'rule_cooking_ing_spec',
          badgeEmoji: '',
          targetMode: 'specialty',
          specialties: ['Ingredients'],
          extraIngDrop: 1,
          skillTriggerMult: 1.0,
          skillLevelBoost: 0,
          skillEffectMult: 1.0,
          skillEffectTarget: 'ingredients'
        }),
        createEmptyRule({
          id: 'rule_cooking_ing_skills',
          badgeEmoji: '',
          targetMode: 'skill_effect',
          skillEffects: ['ingredients'],
          extraIngDrop: 0,
          skillTriggerMult: 1.0,
          skillLevelBoost: 0,
          skillEffectMult: 1.5,
          skillEffectTarget: 'ingredients'
        })
      ],
      berryOverride: {
        ...prev.berryOverride
      },
      cooking: {
        dishStrengthMult: 1.25,
        potSizeMult: 2.0, // 2x Pot Size Mon-Sat, 4x Sunday
        basePotSize: prev.cooking.basePotSize || 87,
        bonusMealEnergy: true // +5 Energy recovery per meal (+15/day)
      }
    };
  }

  if (presetId === 'all_skill_week') {
    return {
      presetId: 'all_skill_week',
      spotlightTypes: prev.spotlightTypes,
      rules: [
        createEmptyRule({
          id: 'rule_all_skill_trigger',
          badgeEmoji: '',
          targetMode: 'all',
          extraIngDrop: 0,
          skillTriggerMult: 1.25,
          skillLevelBoost: 0,
          skillEffectMult: 1.0,
          skillEffectTarget: 'all'
        })
      ],
      berryOverride: {
        ...prev.berryOverride
      },
      cooking: {
        dishStrengthMult: 1.25,
        potSizeMult: 1.0,
        basePotSize: prev.cooking.basePotSize || 87,
        bonusMealEnergy: false
      }
    };
  }

  // 'custom'
  const next = JSON.parse(JSON.stringify(prev));
  next.presetId = 'custom';
  if (next.rules.length === 0) {
    next.rules.push(createEmptyRule({
      targetMode: 'all',
      extraIngDrop: 1,
      skillTriggerMult: 1.25
    }));
  }
  return next;
}

/**
 * Saved Custom Event Presets in localStorage
 */
export function loadSavedEventPresets() {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(CUSTOM_EVENT_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

export function saveCustomEventPreset(name, eventConfig) {
  const cleanName = (name || '').trim();
  if (!cleanName) return null;
  const list = loadSavedEventPresets();
  const cloned = normalizeEventConfig(JSON.parse(JSON.stringify(eventConfig)));
  cloned.presetId = 'custom';

  const existingIdx = list.findIndex(p => p.name.toLowerCase() === cleanName.toLowerCase());
  let savedEntry;
  if (existingIdx >= 0) {
    savedEntry = {
      ...list[existingIdx],
      name: cleanName,
      config: cloned,
      updatedAt: Date.now()
    };
    list[existingIdx] = savedEntry;
  } else {
    savedEntry = {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: cleanName,
      config: cloned,
      updatedAt: Date.now()
    };
    list.push(savedEntry);
  }
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(CUSTOM_EVENT_PRESETS_KEY, JSON.stringify(list));
  }
  return savedEntry;
}

export function deleteCustomEventPreset(presetId) {
  const cleanId = presetId.startsWith('saved:') ? presetId.slice('saved:'.length) : presetId;
  const list = loadSavedEventPresets().filter(p => p.id !== cleanId);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(CUSTOM_EVENT_PRESETS_KEY, JSON.stringify(list));
  }
  return list;
}

/**
 * Resolves MAIN_SKILLS_DB entry for a Pokémon's main_skill / skill_variant.
 */
export function resolveSkillEntryForStats(stats, speciesName = '', customSkill = null) {
  if (!stats) return { cleanSkillName: '', skillData: null };
  let rawSkill = (customSkill && String(customSkill).trim())
    ? String(customSkill).trim()
    : (typeof stats.main_skill === 'object' ? stats.main_skill.name : (stats.main_skill || ''));
  let cleanSkillName = rawSkill.trim();
  if (cleanSkillName.startsWith('Versatile (')) {
    const vm = cleanSkillName.match(/^Versatile\s*\((.*?)\)$/i);
    if (vm) cleanSkillName = vm[1].trim();
  }
  let parsedVariant = stats.skill_variant || null;

  if (!MAIN_SKILLS_DB[cleanSkillName] && cleanSkillName.includes('(')) {
    const match = cleanSkillName.match(/(.*?)\s*\((.*?)\)/);
    if (match) {
      const p1 = match[1].trim();
      const p2 = match[2].trim();
      if (MAIN_SKILLS_DB[p1]) {
        cleanSkillName = p1;
        if (!parsedVariant) parsedVariant = p2;
      } else if (MAIN_SKILLS_DB[p2]) {
        cleanSkillName = p2;
      } else {
        cleanSkillName = p1;
        if (!parsedVariant) parsedVariant = p2;
      }
    }
  }

  const variants = MAIN_SKILLS_DB[cleanSkillName];
  let skillData = null;
  if (variants && variants.length > 0) {
    if (parsedVariant) {
      skillData = variants.find(s => s.skill_variant === parsedVariant) || variants[0];
    } else if (speciesName) {
      skillData = variants.find(s => s.skill_variant && s.skill_variant.toLowerCase() === speciesName.toLowerCase())
        || variants.find(s => s.skill_name === cleanSkillName)
        || variants[0];
    } else {
      skillData = variants[0];
    }
  }
  if (skillData && skillData.skill_name) {
    cleanSkillName = skillData.skill_name;
  }
  return { cleanSkillName, skillData };
}

/**
 * Classifies an individual skill component into a normalized effect category.
 * Multi-effect skills (e.g. Present, Bulk Up, Mystical Fire, Lunar Blessing, Heal Pulse)
 * classify each component independently so targeted multipliers only scale the matching effect.
 */
export function classifySkillComponentEffect(component, cleanSkillName = '') {
  if (!component) return 'other';
  const cn = component.component_name || '';
  const mt = component.metric_type || '';

  if (cn.includes('Species Count') || cn.includes('Recovery Weighting') || cn === 'Target Weighting') {
    return 'meta';
  }
  if (cn.includes('Condition (') || cn.includes('By Pokémon')) {
    return 'meta';
  }

  if (mt === 'ingredients') return 'ingredients';
  if (mt === 'pot_expansion' || cn.includes('Pot')) return 'pot_expansion';
  if (mt === 'tasty_chance' || cn.includes('Tasty') || cn.includes('Crit Rate')) return 'tasty_chance';
  if (mt === 'energy') return 'energy';
  if (mt === 'berries') return 'berries';
  if (mt === 'strength' || mt === 'strength_random' || mt === 'zone_multiplier') return 'strength';
  if (mt === 'dream_shards') return 'dream_shards';
  if (mt === 'item_proc') {
    if (cn.includes('Extra Helps') || cleanSkillName.includes('Helpful') || cleanSkillName === 'Helper Boost') {
      return 'extra_helps';
    }
    if (cn.includes('Pot') || cleanSkillName === 'Cooking Power-Up S') return 'pot_expansion';
    if (cn.includes('Tasty') || cleanSkillName === 'Tasty Chance S') return 'tasty_chance';
  }
  return 'other';
}

export function getSkillEffectCategoriesForMon(stats, speciesName = '', customSkill = null) {
  const { cleanSkillName, skillData } = resolveSkillEntryForStats(stats, speciesName, customSkill);
  const cats = new Set();
  if (skillData && Array.isArray(skillData.components)) {
    skillData.components.forEach(comp => {
      const cat = classifySkillComponentEffect(comp, cleanSkillName);
      if (cat && cat !== 'meta' && cat !== 'other') {
        cats.add(cat);
      }
    });
  }
  // Super Luck (Honchkrow / Murkrow) embeds fixed 4,000 / 20,000 Dream Shard rolls inside its Ingredient Draw component
  const rawLower = ((customSkill || stats?.main_skill || '') + ' ' + cleanSkillName).toLowerCase();
  const spLower = (speciesName || '').toLowerCase();
  if (rawLower.includes('super luck') || spLower === 'honchkrow' || spLower === 'murkrow') {
    cats.add('dream_shards');
  }
  return cats;
}

export function doesMonMatchRule(stats, rule, speciesName = '', customSkill = null) {
  if (!stats || !rule || !rule.enabled) return false;
  const mode = rule.targetMode || 'all';

  if (mode === 'all') return true;

  if (mode === 'berry_type') {
    if (!Array.isArray(rule.berries) || rule.berries.length === 0) return false;
    const monBerry = (stats.berry || '').replace(/\s*Berry$/i, '').trim();
    return rule.berries.includes(monBerry);
  }

  if (mode === 'specialty') {
    if (!Array.isArray(rule.specialties) || rule.specialties.length === 0) return true; // All
    return rule.specialties.includes(stats.specialty);
  }

  if (mode === 'skill_effect') {
    if (!Array.isArray(rule.skillEffects) || rule.skillEffects.length === 0) return false;
    const monCats = getSkillEffectCategoriesForMon(stats, speciesName, customSkill);
    return rule.skillEffects.some(eff => monCats.has(eff));
  }

  return false;
}

export function getComponentEffectMultiplier(skillEffectMults, effectCategory) {
  if (!skillEffectMults) return 1.0;
  const allMult = skillEffectMults.all || 1.0;
  const catMult = (effectCategory && skillEffectMults[effectCategory]) ? skillEffectMults[effectCategory] : 1.0;
  return allMult * catMult;
}

/**
 * Evaluates all active Helper Bonus Rules in `eventConfig` against a single Pokémon.
 */
export function evaluateMonEventModifiers(stats, eventConfig, speciesName = '', customSkill = null) {
  const empty = {
    matched: false,
    berryStrengthMult: 1.0,
    extraBerryDrop: 0,
    extraIngDrop: 0,
    extraSpecificIngs: {},
    carryLimitBonus: 0,
    carryLimitMult: 1.0,
    helpingSpeedMult: 1.0,
    skillTriggerMult: 1.0,
    skillLevelBoost: 0,
    skillEffectMults: {},
    badges: []
  };
  if (!stats || !eventConfig || !Array.isArray(eventConfig.rules) || eventConfig.rules.length === 0) {
    return empty;
  }

  let berryStrengthMult = 1.0;
  let extraBerryDrop = 0;
  let extraIngDrop = 0;
  const extraSpecificIngs = {};
  let carryLimitBonus = 0;
  let carryLimitMult = 1.0;
  let helpingSpeedMult = 1.0;
  let skillTriggerMult = 1.0;
  let skillLevelBoost = 0;
  const skillEffectMults = {};
  let matched = false;
  let ingEmoji = eventConfig.presetId === 'type_spotlight' ? '' : '';

  const monCats = getSkillEffectCategoriesForMon(stats, speciesName, customSkill);

  eventConfig.rules.forEach(rule => {
    if (!doesMonMatchRule(stats, rule, speciesName, customSkill)) return;
    matched = true;
    if (rule.badgeEmoji && (Number(rule.extraIngDrop) || 0) > 0) {
      ingEmoji = rule.badgeEmoji;
    }

    const bMult = Number(rule.berryStrengthMult) || 1.0;
    if (bMult > 0 && bMult !== 1.0) berryStrengthMult *= bMult;

    const addBerry = Math.max(0, Number(rule.extraBerryDrop) || 0);
    if (addBerry > 0) extraBerryDrop += addBerry;

    const addIng = Math.max(0, Number(rule.extraIngDrop) || 0);
    if (addIng > 0) extraIngDrop += addIng;

    const specIng = String(rule.extraSpecificIng || '').trim();
    const specQty = Math.max(0, Number(rule.extraSpecificIngQty) || 0);
    if (specIng && specQty > 0) {
      extraSpecificIngs[specIng] = (extraSpecificIngs[specIng] || 0) + specQty;
    }

    const addCarry = Math.max(0, Number(rule.carryLimitBonus) || 0);
    if (addCarry > 0) carryLimitBonus += addCarry;

    const cMult = Number(rule.carryLimitMult) || 1.0;
    if (cMult > 0 && cMult !== 1.0) carryLimitMult *= cMult;

    const spdMult = Number(rule.helpingSpeedMult) || 1.0;
    if (spdMult > 0 && spdMult !== 1.0) helpingSpeedMult *= spdMult;

    const trigMult = Number(rule.skillTriggerMult) || 1.0;
    if (trigMult > 0 && trigMult !== 1.0) skillTriggerMult *= trigMult;

    const lvlBoost = Math.max(0, parseInt(rule.skillLevelBoost) || 0);
    if (lvlBoost > 0) skillLevelBoost += lvlBoost;

    const effMult = Number(rule.skillEffectMult) || 1.0;
    const effTarget = rule.skillEffectTarget || 'all';
    if (effMult > 0 && effMult !== 1.0) {
      // Only record effect multiplier if 'all' or this Pokémon's skill actually has that component
      if (effTarget === 'all' || monCats.has(effTarget)) {
        skillEffectMults[effTarget] = (skillEffectMults[effTarget] || 1.0) * effMult;
      }
    }
  });

  if (!matched) return empty;

  const badges = [];
  if (Math.abs(berryStrengthMult - 1.0) > 0.001) {
    const cleanMult = Number(berryStrengthMult.toFixed(2));
    badges.push({
      key: 'berry_mult',
      text: `${cleanMult}x Berry`,
      shortText: `${cleanMult}x Berry`,
      cls: 'ev-buff-berry',
      title: `Event Bonus: ${cleanMult}x Berry Strength multiplier`
    });
  }
  if (extraBerryDrop > 0) {
    badges.push({
      key: 'berry_drop',
      text: `+${extraBerryDrop} Berry`,
      shortText: `+${extraBerryDrop} Berry`,
      cls: 'ev-buff-berry',
      title: `Event Bonus: +${extraBerryDrop} extra berry per berry help`
    });
  }
  if (extraIngDrop > 0) {
    badges.push({
      key: 'ing',
      text: `${ingEmoji ? ingEmoji + ' ' : ''}+${extraIngDrop} Ing`,
      shortText: `+${extraIngDrop} Ing`,
      cls: 'ev-buff-ing',
      title: `Event Bonus: +${extraIngDrop} flat ingredient per regular ingredient help across unlocked slots`
    });
  }
  if (carryLimitBonus > 0) {
    badges.push({
      key: 'carry',
      text: `+${carryLimitBonus} Carry`,
      shortText: `+${carryLimitBonus} Carry`,
      cls: 'ev-buff-lvl',
      title: `Event Bonus: +${carryLimitBonus} carry limit capacity`
    });
  }
  if (Math.abs(skillTriggerMult - 1.0) > 0.001) {
    const cleanMult = Number(skillTriggerMult.toFixed(2));
    badges.push({
      key: 'trigger',
      text: `${cleanMult}x Proc`,
      shortText: `${cleanMult}x Proc`,
      cls: 'ev-buff-trig',
      title: `Event Bonus: ${cleanMult}x Main Skill trigger rate`
    });
  }
  if (skillLevelBoost > 0) {
    badges.push({
      key: 'skill_lvl',
      text: `+${skillLevelBoost} Lv`,
      shortText: `+${skillLevelBoost}`,
      cls: 'ev-buff-lvl',
      title: `Event Bonus: +${skillLevelBoost} temporary Main Skill level (capped at natural max level)`
    });
  }
  Object.entries(skillEffectMults).forEach(([effKey, multVal]) => {
    if (Math.abs(multVal - 1.0) > 0.001) {
      const cleanMult = Number(multVal.toFixed(2));
      const shortLabel = SKILL_EFFECT_SHORT_LABELS[effKey] || 'Skill';
      badges.push({
        key: `eff_${effKey}`,
        text: `${cleanMult}x ${shortLabel}`,
        shortText: `${cleanMult}x ${shortLabel}`,
        cls: 'ev-buff-eff',
        title: `Event Bonus: ${cleanMult}x output on ${shortLabel} main skill component`
      });
    }
  });

  Object.entries(extraSpecificIngs).forEach(([ingName, qty]) => {
    if (qty > 0) {
      badges.push({
        key: `spec_ing_${ingName}`,
        text: `+${qty} ${ingName}`,
        shortText: `+${qty} ${ingName}`,
        cls: 'ev-buff-ing',
        title: `Event Bonus: +${qty} ${ingName} per regular ingredient help`
      });
    }
  });
  if (Math.abs(carryLimitMult - 1.0) > 0.001) {
    const cleanMult = Number(carryLimitMult.toFixed(2));
    badges.push({
      key: 'carry_mult',
      text: `${cleanMult}x Carry`,
      shortText: `${cleanMult}x Carry`,
      cls: 'ev-buff-carry',
      title: `Event Bonus: ${cleanMult}x Carry Limit multiplier`
    });
  }
  if (Math.abs(helpingSpeedMult - 1.0) > 0.001) {
    const cleanMult = Number(helpingSpeedMult.toFixed(2));
    badges.push({
      key: 'speed_mult',
      text: `${cleanMult}x Speed`,
      shortText: `${cleanMult}x Speed`,
      cls: 'ev-buff-trig',
      title: `Event Bonus: ${cleanMult}x Helping Speed multiplier`
    });
  }

  return {
    matched: badges.length > 0,
    berryStrengthMult,
    extraBerryDrop,
    extraIngDrop,
    extraSpecificIngs,
    carryLimitBonus,
    carryLimitMult,
    helpingSpeedMult,
    skillTriggerMult,
    skillLevelBoost,
    skillEffectMults,
    badges
  };
}

/**
 * Resolves the effective Favorite Berries array and Expert Settings for Team Analysis & Slot Picker,
 * incorporating Island defaults, Spotlight Berries, and Custom Favorite Berry Pinning (including
 * Expert Mode 1 Main Favorite Berry @ 2.4x + 2 Sub-Favorite Berries @ 2.0x).
 * Supports both options object: { islandName, islandInfo, defaultFavBerries, expertBonus, eventConfig }
 * and positional args: (defaultFavBerries, expertSettings, eventConfig).
 */
export function resolveEffectiveBerriesAndExpert(arg1 = {}, arg2 = null, arg3 = null) {
  let islandName = 'Greengrass Isle';
  let islandInfo = null;
  let defaultFavBerries = [];
  let expertBonus = 'none';
  let eventConfig = null;
  let incomingExpertSettings = null;

  if (Array.isArray(arg1)) {
    // Positional call: (defaultFavBerries, expertSettings, eventConfig)
    defaultFavBerries = arg1;
    if (typeof arg2 === 'object' && arg2 !== null) {
      incomingExpertSettings = arg2;
      islandName = arg2.island || islandName;
      expertBonus = arg2.bonus || expertBonus;
    } else if (typeof arg2 === 'string') {
      expertBonus = arg2;
    }
    eventConfig = arg3;
  } else if (arg1 && typeof arg1 === 'object') {
    islandName = arg1.islandName || islandName;
    islandInfo = arg1.islandInfo || null;
    defaultFavBerries = arg1.defaultFavBerries || [];
    expertBonus = arg1.expertBonus || 'none';
    eventConfig = arg1.eventConfig || null;
  }

  const override = eventConfig?.berryOverride;
  const isExpertMode = !!(
    (islandInfo ? islandInfo.expertBonus : (typeof islandName === 'string' && islandName.includes('Expert'))) ||
    (incomingExpertSettings && (incomingExpertSettings.useExpertSlots || incomingExpertSettings.isExpertMode || (typeof incomingExpertSettings.island === 'string' && incomingExpertSettings.island.includes('Expert'))))
  );
  const spotlightBerries = (eventConfig?.presetId === 'type_spotlight' && Array.isArray(eventConfig.spotlightTypes))
    ? eventConfig.spotlightTypes.map(t => TYPE_TO_BERRY[t]).filter(Boolean)
    : [];

  let favBerries = [...(defaultFavBerries || [])];

  if (isExpertMode) {
    let mainBerry = '';
    let subBerries = [];

    if (override && override.enabled && (override.expertMainBerry || (override.expertSubBerries && override.expertSubBerries.length > 0))) {
      mainBerry = override.expertMainBerry || defaultFavBerries[0] || '';
      subBerries = (override.expertSubBerries || []).filter(b => b && b !== mainBerry).slice(0, 2);
    } else if (incomingExpertSettings) {
      mainBerry = incomingExpertSettings.expertMainBerry || incomingExpertSettings.mainBerry || defaultFavBerries[0] || '';
      subBerries = (incomingExpertSettings.expertSubBerries || incomingExpertSettings.subBerries || defaultFavBerries.slice(1, 3)).filter(b => b && b !== mainBerry).slice(0, 2);
    } else {
      mainBerry = defaultFavBerries[0] || '';
      subBerries = defaultFavBerries.slice(1, 3).filter(b => b && b !== mainBerry);
    }

    // Merge any active spotlight berries into open slots if not already present
    spotlightBerries.forEach(sb => {
      if (sb === mainBerry || subBerries.includes(sb)) return;
      if (!mainBerry) mainBerry = sb;
      else if (subBerries.length < 2) subBerries.push(sb);
    });

    favBerries = [mainBerry, ...subBerries].filter(Boolean);

    const hasBerryBonus24x = expertBonus === 'berry';
    const expertSettings = {
      isExpertMode: true,
      useExpertSlots: true,
      island: islandName,
      bonus: expertBonus,
      expertMainBerry: mainBerry || 'Grepa',
      mainBerry: mainBerry || 'Grepa',
      expertSubBerries: subBerries,
      subBerries,
      // 2.4x applies ONLY in Expert Mode when the weekly Berry bonus is selected (applies to all 3 favored berries)
      berryBonus24x: hasBerryBonus24x,
      pinMain24x: hasBerryBonus24x
    };
    return { favBerries, expertSettings, isExpertMode: true };
  }

  // Standard Island (strictly 2.0x favored berries; never 2.4x)
  if (override && override.enabled) {
    if (override.useExpertSlots && (override.expertMainBerry || (override.expertSubBerries && override.expertSubBerries.length > 0))) {
      favBerries = [override.expertMainBerry, ...(override.expertSubBerries || [])].filter(Boolean);
    } else if (Array.isArray(override.pinnedBerries) && override.pinnedBerries.length > 0) {
      favBerries = [...override.pinnedBerries];
    }
  }
  spotlightBerries.forEach(sb => {
    if (!favBerries.includes(sb)) {
      favBerries.push(sb);
    }
  });

  return { favBerries, expertSettings: (incomingExpertSettings && (incomingExpertSettings.useExpertSlots || incomingExpertSettings.isExpertMode)) ? incomingExpertSettings : { useExpertSlots: false, isExpertMode: false }, isExpertMode: false };
}

/**
 * Computes Cooking, Pot Size, and Weekday vs. Sunday Extra Tasty multipliers.
 * - Weekday Extra Tasty: 10% base chance @ 2.0x * dishStrengthMult -> E_wd = 1.10 * D
 * - Sunday Extra Tasty:  30% base chance @ 3.0x * dishStrengthMult -> E_sun = 1.60 * D
 * - Pot Size Multipliers:
 *   - 1.0x: 1.0x Mon-Sat, 2.0x Sun (Standard week baseline = 1.00x relative eval mult)
 *   - 1.5x: 1.5x Mon-Sat, 3.0x Sun (1.71x weekly weighted pot capacity)
 *   - 2.0x: 2.0x Mon-Sat, 4.0x Sun (Cooking Week: 2.29x weekly weighted pot capacity)
 *   - 4.0x: 4.0x Sunday peak focus (Sunday 3.0x Extra Tasty weighting)
 */
export function computeCookingEventMetrics(eventConfig, period = 'daily', extraDailyTastyPct = 0) {
  const cooking = eventConfig?.cooking ? eventConfig.cooking : (eventConfig || {});
  const dishMult = Number(cooking.dishStrengthMult) || 1.0;
  const potToggle = Number(cooking.potSizeMult) || 1.0;
  const potFlatBonus = Math.max(0, Number(cooking.potFlatBonus) || 0);
  const basePot = Math.max(21, Math.min(87, Number(cooking.basePotSize) || 87)) + potFlatBonus;
  const bonusMealEnergy = !!cooking.bonusMealEnergy;
  const forcedDishCategory = String(cooking.forcedDishCategory || '');
  const featuredIngredient = String(cooking.featuredIngredient || '').trim();
  const featuredIngDishMult = featuredIngredient ? (Number(cooking.featuredIngDishMult) || 1.0) : 1.0;
  const extraTastyChanceBonus = Math.max(0, Math.min(0.70, Number(cooking.extraTastyChanceBonus) || 0));

  let weekdayPotMult = 1.0;
  let sundayPotMult = 2.0;
  let isSundayPeakMode = false;

  if (potToggle === 4.0) {
    weekdayPotMult = 4.0;
    sundayPotMult = 4.0;
    isSundayPeakMode = true;
  } else if (potToggle !== 1.0 && potToggle > 0) {
    weekdayPotMult = potToggle;
    sundayPotMult = potToggle * 2.0;
  }

  const weeklyWeightedPotMult = isSundayPeakMode
    ? 4.0
    : ((6 * weekdayPotMult + sundayPotMult) / 7);

  const effectiveTargetPotMult = period === 'weekly'
    ? weeklyWeightedPotMult
    : weekdayPotMult;

  const extraCrit = Math.min(0.70, Math.max(0, (Number(extraDailyTastyPct) || 0) / 100) + extraTastyChanceBonus);
  const pWd = Math.min(0.80, 0.10 + extraCrit);
  const pSun = Math.min(1.00, 0.30 + extraCrit);

  const weekdayCritMult = 2.0 * dishMult;
  const sundayCritMult = 3.0 * dishMult;

  const expectedWdMult = dishMult * (1 + pWd);         // Base @ 1.0x, 0 extra crit = 1.10
  const expectedSunMult = dishMult * (1 + 2 * pSun);   // Base @ 1.0x, 0 extra crit = 1.60

  const baseWdExpected = 1.10;
  const baseWkExpected = (6 * 1.0 * 1.10 + 1 * 2.0 * 1.60) / 8; // 1.225

  const currentWkExpected = isSundayPeakMode
    ? expectedSunMult
    : ((6 * weekdayPotMult * expectedWdMult + 1 * sundayPotMult * expectedSunMult) / (6 * weekdayPotMult + sundayPotMult));

  // Relative dish evaluation multiplier applied to cooked ingredients (1.0x in Standard Week)
  let dishEvalMult = dishMult;
  if (isSundayPeakMode) {
    // Sunday 4.0x mode captures Sunday's 3.0x Extra Tasty @ 30% base crit vs weekday 1.10x
    dishEvalMult = period === 'weekly'
      ? (expectedSunMult / baseWkExpected)
      : (expectedSunMult / baseWdExpected);
  } else if (period === 'weekly') {
    dishEvalMult = (6 * weekdayPotMult * (1.10 * dishMult) + 1 * sundayPotMult * (1.60 * dishMult))
      / ((6 * weekdayPotMult + sundayPotMult) * baseWkExpected);
  }

  // Keep exact 1.0 when Standard Week (1.0x dish, 1.0x pot) so non-event numbers stay bit-identical
  if (dishMult === 1.0 && potToggle === 1.0) {
    dishEvalMult = 1.0;
  }

  const weekdayMealPot = Math.round(basePot * weekdayPotMult);
  const sundayMealPot = Math.round(basePot * sundayPotMult);

  return {
    dishStrengthMult: dishMult,
    potSizeMult: potToggle,
    potFlatBonus,
    weekdayPotMult,
    sundayPotMult,
    weeklyWeightedPotMult,
    effectiveTargetPotMult,
    weekdayMealPot,
    sundayMealPot,
    weekdayCritMult,
    sundayCritMult,
    expectedWdMult,
    expectedSunMult,
    currentWkExpected,
    dishEvalMult,
    bonusMealEnergy,
    dailyMealEnergyInjected: bonusMealEnergy ? 15 : 0,
    forcedDishCategory,
    featuredIngredient,
    featuredIngDishMult,
    extraTastyChanceBonus
  };
}

export function isEventActive(eventConfig) {
  if (!eventConfig) return false;
  if (eventConfig.presetId && eventConfig.presetId !== 'standard') return true;
  if (Array.isArray(eventConfig.rules) && eventConfig.rules.some(r => {
    if (!r.enabled) return false;
    return (
      (Number(r.berryStrengthMult) || 1.0) !== 1.0 ||
      (Number(r.extraBerryDrop) || 0) > 0 ||
      (Number(r.extraIngDrop) || 0) > 0 ||
      (String(r.extraSpecificIng || '').trim() !== '' && (Number(r.extraSpecificIngQty) || 0) > 0) ||
      (Number(r.carryLimitBonus) || 0) > 0 ||
      (Number(r.carryLimitMult) || 1.0) !== 1.0 ||
      (Number(r.helpingSpeedMult) || 1.0) !== 1.0 ||
      (Number(r.skillTriggerMult) || 1.0) !== 1.0 ||
      (Number(r.skillLevelBoost) || 0) > 0 ||
      (Number(r.skillEffectMult) || 1.0) !== 1.0
    );
  })) return true;
  if (eventConfig.berryOverride?.enabled) return true;
  if ((Number(eventConfig.cooking?.dishStrengthMult) || 1.0) !== 1.0) return true;
  if ((Number(eventConfig.cooking?.potSizeMult) || 1.0) !== 1.0) return true;
  if ((Number(eventConfig.cooking?.potFlatBonus) || 0) > 0) return true;
  if (eventConfig.cooking?.bonusMealEnergy) return true;
  if (String(eventConfig.cooking?.forcedDishCategory || '') !== '') return true;
  if (String(eventConfig.cooking?.featuredIngredient || '').trim() !== '' && (Number(eventConfig.cooking?.featuredIngDishMult) || 1.0) !== 1.0) return true;
  if ((Number(eventConfig.cooking?.extraTastyChanceBonus) || 0) > 0) return true;
  if ((Number(eventConfig.research?.candyMult) || 1.0) !== 1.0) return true;
  if ((Number(eventConfig.research?.dreamShardMult) || 1.0) !== 1.0) return true;
  if ((Number(eventConfig.research?.sleepExpMult) || 1.0) !== 1.0) return true;
  if ((Number(eventConfig.research?.drowsyPowerMult) || 1.0) !== 1.0) return true;
  if (eventConfig.research?.candyBoostMode && eventConfig.research.candyBoostMode !== 'none') return true;
  return false;
}

/**
 * Resolves a clean human-readable preset name for banners, modal headers, and header pills.
 */
export function getEventPresetDisplayName(eventConfig, savedPresets = null) {
  if (!eventConfig) return 'Standard Week';
  const pid = eventConfig.presetId || 'standard';
  if (pid === 'standard') return 'Standard Week';
  if (pid === 'type_spotlight') {
    const types = Array.isArray(eventConfig.spotlightTypes) && eventConfig.spotlightTypes.length > 0
      ? eventConfig.spotlightTypes
      : ['Ghost'];
    return `Type Spotlight (${types.join(', ')})`;
  }
  if (pid === 'cooking_week') return 'Cooking Week (Packed Portions)';
  if (pid === 'all_skill_week') return 'Collaboration / All-Skill Week';
  if (pid.startsWith('official:') && eventConfig.officialTitle) {
    return eventConfig.officialTitle;
  }
  if (pid.startsWith('saved:')) {
    const list = Array.isArray(savedPresets) ? savedPresets : loadSavedEventPresets();
    const cleanId = pid.slice('saved:'.length);
    const found = list.find(p => p.id === cleanId);
    if (found && found.name) return found.name;
  }
  return 'Custom Event';
}

/**
 * Generates concise summary chips describing all currently active event modifiers.
 */
export function getEventSummaryBadges(eventConfig) {
  if (!eventConfig) return [];
  const chips = [];

  (eventConfig.rules || []).forEach(r => {
    if (!r.enabled) return;
    let scope = 'All';
    if (r.targetMode === 'berry_type' && r.berries?.length) {
      scope = r.berries.map(b => BERRY_TO_TYPE[b] || b).join('/');
    } else if (r.targetMode === 'specialty' && r.specialties?.length) {
      scope = r.specialties.join('/');
    } else if (r.targetMode === 'skill_effect' && r.skillEffects?.length) {
      scope = r.skillEffects.map(k => SKILL_EFFECT_SHORT_LABELS[k] || k).join('/');
    }

    const parts = [];
    if (r.berryStrengthMult && r.berryStrengthMult !== 1.0) parts.push(`${r.berryStrengthMult}x Berry`);
    if (r.extraBerryDrop > 0) parts.push(`+${r.extraBerryDrop} Berry`);
    if (r.extraIngDrop > 0) parts.push(`+${r.extraIngDrop} Ing`);
    if (r.extraSpecificIng && (Number(r.extraSpecificIngQty) || 0) > 0) parts.push(`+${r.extraSpecificIngQty} ${r.extraSpecificIng}`);
    if (r.carryLimitBonus > 0) parts.push(`+${r.carryLimitBonus} Carry`);
    if (r.carryLimitMult && r.carryLimitMult !== 1.0) parts.push(`${r.carryLimitMult}x Carry`);
    if (r.helpingSpeedMult && r.helpingSpeedMult !== 1.0) parts.push(`${r.helpingSpeedMult}x Speed`);
    if (r.skillTriggerMult && r.skillTriggerMult !== 1.0) parts.push(`${r.skillTriggerMult}x Skill`);
    if (r.skillLevelBoost > 0) parts.push(`+${r.skillLevelBoost} Lv`);
    if (r.skillEffectMult && r.skillEffectMult !== 1.0) {
      parts.push(`${r.skillEffectMult}x ${SKILL_EFFECT_SHORT_LABELS[r.skillEffectTarget] || 'Skill'}`);
    }
    if (parts.length > 0) {
      chips.push({ text: `${scope}: ${parts.join(', ')}`, cls: 'ev-chip-rule' });
    }
  });

  const cook = eventConfig.cooking || {};
  if ((Number(cook.dishStrengthMult) || 1.0) !== 1.0) {
    chips.push({ text: `${cook.dishStrengthMult}x Dish`, cls: 'ev-chip-cook' });
  }
  if ((Number(cook.potSizeMult) || 1.0) !== 1.0) {
    const p = Number(cook.potSizeMult);
    const lbl = p === 2.0 ? '2x Pot (4x Sun)' : (p === 1.5 ? '1.5x Pot (3x Sun)' : `${p}x Pot`);
    chips.push({ text: lbl, cls: 'ev-chip-cook' });
  }
  if ((Number(cook.potFlatBonus) || 0) > 0) {
    chips.push({ text: `+${Number(cook.potFlatBonus)} Pot`, cls: 'ev-chip-cook' });
  }
  if (cook.forcedDishCategory) {
    chips.push({ text: cook.forcedDishCategory === 'ALL' ? 'All Dishes' : `${cook.forcedDishCategory} Only`, cls: 'ev-chip-cook' });
  }
  if (cook.featuredIngredient && (Number(cook.featuredIngDishMult) || 1.0) !== 1.0) {
    chips.push({ text: `${cook.featuredIngredient}: ${cook.featuredIngDishMult}x Dish`, cls: 'ev-chip-cook' });
  }
  if ((Number(cook.extraTastyChanceBonus) || 0) > 0) {
    chips.push({ text: `+${Math.round(Number(cook.extraTastyChanceBonus) * 100)}% Tasty`, cls: 'ev-chip-cook' });
  }
  const res = eventConfig.research || {};
  if (res.candyBoostMode === 'mini') {
    chips.push({ text: 'Mini Candy Boost', cls: 'ev-chip-muted' });
  } else if (res.candyBoostMode === 'full') {
    chips.push({ text: 'Candy Boost', cls: 'ev-chip-muted' });
  }
  if ((Number(res.candyMult) || 1.0) !== 1.0) {
    chips.push({ text: `${res.candyMult}x Res. Candy`, cls: 'ev-chip-muted' });
  }
  if ((Number(res.dreamShardMult) || 1.0) !== 1.0) {
    chips.push({ text: `${res.dreamShardMult}x Res. Shards`, cls: 'ev-chip-muted' });
  }
  if ((Number(res.sleepExpMult) || 1.0) !== 1.0) {
    chips.push({ text: `${res.sleepExpMult}x Sleep EXP`, cls: 'ev-chip-muted' });
  }
  if ((Number(res.drowsyPowerMult) || 1.0) !== 1.0) {
    chips.push({ text: `${res.drowsyPowerMult}x Drowsy`, cls: 'ev-chip-muted' });
  }
  if (cook.bonusMealEnergy) {
    chips.push({ text: `+5 Energy/Meal (+15/d)`, cls: 'ev-chip-energy' });
  }
  if (eventConfig.berryOverride?.enabled) {
    const ov = eventConfig.berryOverride;
    if (ov.useExpertSlots && (ov.expertMainBerry || ov.expertSubBerries?.length)) {
      const parts = [];
      if (ov.expertMainBerry) parts.push(`${ov.expertMainBerry} (2.4x)`);
      if (ov.expertSubBerries?.length) parts.push(`${ov.expertSubBerries.join(', ')} (2.0x)`);
      chips.push({ text: parts.join(' • '), cls: 'ev-chip-berry' });
    } else if (ov.pinnedBerries?.length) {
      chips.push({ text: `Fav: ${ov.pinnedBerries.join(', ')}`, cls: 'ev-chip-berry' });
    }
  }

  return chips;
}

// ============================================================================
// UNIVERSAL GLOBAL EVENT STATE & INDEPENDENT PER-TAB OVERRIDES
// ============================================================================

let globalEventConfigState = createDefaultEventConfig();
let globalTabEventOverrides = {
  dashboard: true,
  evaluator: true,
  comparison: true,
  teamAnalysis: true,
  teamOptimizer: true,
  investment: true,
  mealPlanner: true
};

const globalEventListeners = new Set();

function safeGetStorage(key) {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}

function safeSetStorage(key, val) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, val);
  } catch (e) {}
}

export function createDefaultTabOverrides() {
  return {
    dashboard: true,
    evaluator: true,
    comparison: true,
    teamAnalysis: true,
    teamOptimizer: true,
    investment: true,
    mealPlanner: true
  };
}

export function normalizeTabOverrides(raw) {
  const def = createDefaultTabOverrides();
  if (!raw || typeof raw !== 'object') return def;
  EVENT_TAB_KEYS.forEach(k => {
    if (typeof raw[k] === 'boolean') def[k] = raw[k];
  });
  return def;
}

/**
 * Loads global event configuration & per-tab overrides from localStorage,
 * migrating any active legacy eventConfig from team_analysis or prod_comparison if needed.
 */
export function loadGlobalEventState() {
  const rawGlobal = safeGetStorage(GLOBAL_EVENT_CONFIG_KEY);
  if (rawGlobal) {
    try {
      globalEventConfigState = normalizeEventConfig(JSON.parse(rawGlobal));
    } catch (e) {
      globalEventConfigState = createDefaultEventConfig();
    }
  } else {
    // One-time seamless migration if user previously configured an event in Team Analysis or Comparison
    let migrated = null;
    for (const legacyKey of ['team_analysis_main', 'team_analysis_f2p', 'prod_comparison_main', 'prod_comparison_f2p']) {
      const legacyRaw = safeGetStorage(legacyKey);
      if (!legacyRaw) continue;
      try {
        const parsed = JSON.parse(legacyRaw);
        if (parsed && parsed.eventConfig && isEventActive(parsed.eventConfig)) {
          migrated = normalizeEventConfig(parsed.eventConfig);
          break;
        }
      } catch (e) {}
    }
    globalEventConfigState = migrated || createDefaultEventConfig();
    if (migrated) {
      safeSetStorage(GLOBAL_EVENT_CONFIG_KEY, JSON.stringify(globalEventConfigState));
    }
  }

  const rawOverrides = safeGetStorage(GLOBAL_EVENT_TAB_OVERRIDES_KEY);
  if (rawOverrides) {
    try {
      globalTabEventOverrides = normalizeTabOverrides(JSON.parse(rawOverrides));
    } catch (e) {
      globalTabEventOverrides = createDefaultTabOverrides();
    }
  } else {
    globalTabEventOverrides = createDefaultTabOverrides();
  }

  return {
    eventConfig: globalEventConfigState,
    tabOverrides: globalTabEventOverrides
  };
}

export function saveGlobalEventState() {
  safeSetStorage(GLOBAL_EVENT_CONFIG_KEY, JSON.stringify(globalEventConfigState));
  safeSetStorage(GLOBAL_EVENT_TAB_OVERRIDES_KEY, JSON.stringify(globalTabEventOverrides));
}

export function subscribeGlobalEventChanges(listener) {
  if (typeof listener === 'function') {
    globalEventListeners.add(listener);
  }
  return () => globalEventListeners.delete(listener);
}

export function notifyGlobalEventChanges(meta = {}) {
  globalEventListeners.forEach(fn => {
    try {
      fn(globalEventConfigState, globalTabEventOverrides, meta);
    } catch (e) {
      console.error('Global event listener error:', e);
    }
  });
}

export function getGlobalEventConfig() {
  return globalEventConfigState;
}

export function setGlobalEventConfig(nextConfig, options = {}) {
  globalEventConfigState = normalizeEventConfig(nextConfig);
  saveGlobalEventState();
  if (!options.silent) {
    notifyGlobalEventChanges({ reason: 'config', ...options });
  }
  return globalEventConfigState;
}

export function getTabEventOverrides() {
  return { ...globalTabEventOverrides };
}

export function isTabEventEnabled(tabKey) {
  if (!EVENT_TAB_KEYS.includes(tabKey)) return false;
  return globalTabEventOverrides[tabKey] !== false;
}

export function setTabEventEnabled(tabKey, enabled, options = {}) {
  if (!EVENT_TAB_KEYS.includes(tabKey)) return;
  globalTabEventOverrides[tabKey] = !!enabled;
  saveGlobalEventState();
  if (!options.silent) {
    notifyGlobalEventChanges({ reason: 'tabToggle', tabKey, enabled: !!enabled });
  }
}

/**
 * Returns the active global EventConfig ONLY if a global event is configured AND
 * enabled on `tabKey`. Returns `null` when viewing Standard Baseline on `tabKey`.
 */
export function getEffectiveEventConfigForTab(tabKey) {
  if (!isEventActive(globalEventConfigState)) return null;
  if (!isTabEventEnabled(tabKey)) return null;
  return globalEventConfigState;
}

// Initialize in-memory state immediately if localStorage is available
loadGlobalEventState();

