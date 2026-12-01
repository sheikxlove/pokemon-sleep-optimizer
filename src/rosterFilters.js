// ============================================================================
// src/rosterFilters.js
// Shared Multi-Factor Roster Filter Metadata & Matching Logic
// Used by both Visual Dashboard (ui.js) and Team Slot Picker (teamAnalysis_ui.js)
// ============================================================================

import { getVal } from './excelParser.js?v=109';
import { getPokemonStats } from './pokemonData.js?v=109';

export const ALL_BERRIES_LIST = [
  "Grepa", "Pecha", "Oran", "Persim", "Rawst", "Cheri", "Chesto", "Wiki", "Lum",
  "Figy", "Sitrus", "Leppa", "Pamtre", "Mago", "Durin", "Bluk", "Belue", "Yache"
];

export const SKILL_FILTER_CATEGORIES = [
  {
    category: "Energy Recovery",
    skills: [
      "Energy for Everyone S",
      "Lunar Blessing",
      "Berry Juice",
      "Energizing Cheer S",
      "Heal Pulse",
      "Nuzzle",
      "Charge Energy S",
      "Moonlight"
    ]
  },
  {
    category: "Strength & Berry Burst",
    skills: [
      "Charge Strength S",
      "Charge Strength M",
      "Aura Sphere",
      "Berry Burst",
      "Disguise",
      "Draco Meteor",
      "Psystrike (Berry Zone)",
      "Bad Dreams",
      "Stockpile"
    ]
  },
  {
    category: "Ingredients & Cooking",
    skills: [
      "Ingredient Magnet S",
      "Present",
      "Ingredient Draw S",
      "Hyper Cutter",
      "Super Luck",
      "Plus",
      "Minus",
      "Bulk Up (Cooking Assist S)",
      "Cooking Power-Up S",
      "Tasty Chance S",
      "Mystical Fire (Cooking Advance S)"
    ]
  },
  {
    category: "Support & Utility",
    skills: [
      "Extra Helpful S",
      "Helper Boost",
      "Dream Shard Magnet S",
      "Metronome",
      "Versatile",
      "Skill Copy",
      "Transform",
      "Mimic"
    ]
  }
];

export const SUBSKILL_FILTER_TIERS = [
  {
    tier: "Gold (Special)",
    skills: ["Energy Recovery Bonus", "Berry Finding S", "Helping Bonus", "Skill Level Up M", "Sleep EXP Bonus", "Dream Shard Bonus", "Research EXP Bonus"],
    baseBg: '#fef08a',
    activeBg: '#ca8a04',
    baseColor: '#854d0e',
    activeColor: '#ffffff',
    border: '#ca8a04'
  },
  {
    tier: "Silver",
    skills: ["Helping Speed M", "Ingredient Finder M", "Skill Trigger M", "Skill Level Up S", "Inventory Up L", "Inventory Up M"],
    baseBg: '#e2e8f0',
    activeBg: '#475569',
    baseColor: '#334155',
    activeColor: '#ffffff',
    border: '#94a3b8'
  },
  {
    tier: "White",
    skills: ["Helping Speed S", "Ingredient Finder S", "Skill Trigger S", "Inventory Up S"],
    baseBg: '#f8fafc',
    activeBg: '#64748b',
    baseColor: '#475569',
    activeColor: '#ffffff',
    border: '#cbd5e1'
  }
];

export const SUBSKILL_FILTER_ABBREVS = {
  "Berry Finding S": "BFS", "Helping Bonus": "HB", "Helping Speed M": "HSM", "Helping Speed S": "HSS",
  "Ingredient Finder M": "IFM", "Ingredient Finder S": "IFS", "Skill Trigger M": "STM", "Skill Trigger S": "STS",
  "Skill Level Up M": "SLUM", "Skill Level Up S": "SLUS", "Inventory Up L": "InvL", "Inventory Up M": "InvM", "Inventory Up S": "InvS",
  "Sleep EXP Bonus": "SleepEXP", "Dream Shard Bonus": "DSB", "Energy Recovery Bonus": "ERB", "Research EXP Bonus": "ResEXP"
};

export const BERRY_SLEEP_TYPE_MAP = {
  'Belue': 'Steel', 'Bluk': 'Ghost', 'Cheri': 'Fighting', 'Chesto': 'Poison',
  'Durin': 'Grass', 'Figy': 'Ground', 'Grepa': 'Electric', 'Leppa': 'Fire',
  'Lum': 'Bug', 'Mago': 'Psychic', 'Oran': 'Water', 'Pamtre': 'Flying',
  'Pecha': 'Fairy', 'Persim': 'Normal', 'Rawst': 'Ice', 'Sitrus': 'Rock',
  'Wiki': 'Dark', 'Yache': 'Dragon'
};

export const POKEMON_TYPES_LIST = [
  'Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice',
  'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug',
  'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'
];

export const SLEEP_TYPES_LIST = ['Dozing', 'Snoozing', 'Slumbering'];

export const EVO_STAGE_FILTERS = ['Stage 1', 'Stage 2', 'Stage 3', 'Final Evolution'];

export const NATURE_STAT_EFFECTS = {
  Hardy: { up: '', down: '' },
  Docile: { up: '', down: '' },
  Serious: { up: '', down: '' },
  Bashful: { up: '', down: '' },
  Quirky: { up: '', down: '' },
  Lonely: { up: 'Spd', down: 'En' },
  Brave: { up: 'Spd', down: 'EXP' },
  Adamant: { up: 'Spd', down: 'Ing' },
  Naughty: { up: 'Spd', down: 'Skill' },
  Bold: { up: 'En', down: 'Spd' },
  Relaxed: { up: 'En', down: 'EXP' },
  Impish: { up: 'En', down: 'Ing' },
  Lax: { up: 'En', down: 'Skill' },
  Timid: { up: 'EXP', down: 'Spd' },
  Hasty: { up: 'EXP', down: 'En' },
  Jolly: { up: 'EXP', down: 'Ing' },
  Naive: { up: 'EXP', down: 'Skill' },
  Modest: { up: 'Ing', down: 'Spd' },
  Mild: { up: 'Ing', down: 'En' },
  Quiet: { up: 'Ing', down: 'EXP' },
  Rash: { up: 'Ing', down: 'Skill' },
  Calm: { up: 'Skill', down: 'Spd' },
  Gentle: { up: 'Skill', down: 'En' },
  Sassy: { up: 'Skill', down: 'EXP' },
  Careful: { up: 'Skill', down: 'Ing' }
};

/** Matches a filter main-skill category entry against a Pokemon's skill string (including variants). */
export function isSkillMatch(filterSkill, monSkill) {
  if (!filterSkill || !monSkill) return false;
  const f = filterSkill.trim().toLowerCase();
  const m = monSkill.trim().toLowerCase();
  if (f === m) return true;

  const mMatch = m.match(/^(.*?)\s*\((.*?)\)$/);
  const mBase = mMatch ? mMatch[1].trim() : m;
  const mVariant = mMatch ? mMatch[2].trim() : '';

  const fMatch = f.match(/^(.*?)\s*\((.*?)\)$/);
  const fBase = fMatch ? fMatch[1].trim() : f;
  const fVariant = fMatch ? fMatch[2].trim() : '';

  if (fBase === mBase || fBase === mVariant || (fVariant && (fVariant === mBase || fVariant === mVariant))) {
    return true;
  }

  if (f.includes('mystical fire') || f.includes('cooking advance')) {
    if (m.includes('mystical fire') || m.includes('cooking advance')) return true;
  }
  if (f.includes('psystrike') || f.includes('berry zone')) {
    if (m.includes('psystrike') || m.includes('berry zone')) return true;
  }
  if (f.includes('bulk up') || f.includes('cooking assist')) {
    return m.includes('bulk up') || m.includes('cooking assist');
  }
  if (f.includes('ingredient draw')) {
    return m.includes('ingredient draw') || m.includes('hyper cutter') || m.includes('super luck');
  }
  if (f === 'berry juice' && m.includes('berry juice')) return true;
  if (f === 'nuzzle') return m.includes('nuzzle');
  if (f === 'minus') return m.startsWith('minus') || m.includes('minus (');
  if (f === 'plus') return m.startsWith('plus') || m.includes('plus (');
  if (f === 'present') return m.includes('present');
  if (f === 'disguise') return m.includes('disguise');
  if (f === 'stockpile') return m.includes('stockpile');
  if (f === 'mimic') return m.includes('mimic');
  if (f === 'versatile') return m.includes('versatile');
  if (f.includes('energy for everyone') && m.includes('energy for everyone')) return true;
  if (f.includes('energizing cheer')) {
    if (m.includes('energizing cheer') || m.includes('nuzzle') || m.includes('heal pulse')) return true;
  }
  if (f === 'heal pulse' && m.includes('heal pulse')) return true;
  if (f.includes('berry burst') && (m.includes('berry burst') || m.includes('disguise'))) return true;
  if (f.includes('ingredient magnet') && (m.includes('ingredient magnet') || m.includes('present'))) return true;
  if ((f.includes('skill copy') || f.includes('transform')) && (m.includes('skill copy') || m.includes('transform') || m.includes('mimic'))) return true;

  return m.includes(fBase) || (Boolean(fVariant) && m.includes(fVariant));
}

export function parseMonSubskillNames(mon) {
  let rawSubs = getVal(mon, 'Subskills') || mon?.subskills || [];
  if (typeof rawSubs === 'string') {
    try { rawSubs = JSON.parse(rawSubs); } catch (e) { rawSubs = []; }
  }
  return (Array.isArray(rawSubs) ? rawSubs : []).map(s => {
    const sName = typeof s === 'string' ? s : (s?.name || '');
    return sName.toLowerCase().trim();
  }).filter(Boolean);
}

export function parseMonTags(mon) {
  let rawTags = mon?.tags || getVal(mon, 'tags') || [];
  if (typeof rawTags === 'string') {
    try { rawTags = JSON.parse(rawTags); } catch (e) { rawTags = rawTags ? [rawTags] : []; }
  }
  return (Array.isArray(rawTags) ? rawTags : []).map(t => String(t).trim()).filter(Boolean);
}

/**
 * Evaluates a roster Pokemon against Visual Dashboard / Team Picker multi-category filter sets.
 */
export function matchesMultiFactorFilters(mon, filters) {
  if (!filters) return true;
  const ingA = getVal(mon, 'Ingredient A'), ingB = getVal(mon, 'Ingredient B'), ingC = getVal(mon, 'Ingredient C');
  if (filters.ingredients && filters.ingredients.size > 0) {
    const hasIng = [...filters.ingredients].every(f => ingA === f || ingB === f || ingC === f);
    if (!hasIng) return false;
  }
  const stats = getPokemonStats(getVal(mon, 'Pokemon') || '');
  if (filters.berries && filters.berries.size > 0) {
    const berryName = stats?.berry || '';
    if (!berryName || !filters.berries.has(berryName)) return false;
  }
  if (filters.types && filters.types.size > 0) {
    const berryType = stats?.berry ? BERRY_SLEEP_TYPE_MAP[stats.berry] : null;
    if (!berryType) return false;
    const matchFound = [...filters.types].some(t => t.toLowerCase() === berryType.toLowerCase());
    if (!matchFound) return false;
  }
  if (filters.sleepTypes && filters.sleepTypes.size > 0) {
    const sleepType = (stats?.sleep_type || '').toLowerCase();
    if (!sleepType) return false;
    const matchFound = [...filters.sleepTypes].some(st => st.toLowerCase() === sleepType);
    if (!matchFound) return false;
  }
  if (filters.evoStages && filters.evoStages.size > 0) {
    const evo = stats?.evolution_info;
    const stageNum = evo ? Number(evo.stage || 1) : 1;
    const maxStage = evo ? Number(evo.max_stages || stageNum) : stageNum;
    const matchFound = [...filters.evoStages].some(tag => {
      if (tag === 'Stage 1') return stageNum === 1;
      if (tag === 'Stage 2') return stageNum === 2;
      if (tag === 'Stage 3') return stageNum >= 3;
      if (tag === 'Final Evolution') return stageNum >= maxStage;
      return false;
    });
    if (!matchFound) return false;
  }
  if (filters.skills && filters.skills.size > 0) {
    let sk = getVal(mon, 'Main Skill');
    if (!sk) sk = stats?.main_skill || '';
    if (typeof sk === 'object') sk = sk.name || '';
    sk = typeof sk === 'string' ? sk : '';
    const matchFound = [...filters.skills].some(filterSkill => isSkillMatch(filterSkill, sk));
    if (!matchFound) return false;
  }
  if (filters.specialties && filters.specialties.size > 0) {
    const spec = getVal(mon, 'Specialty') || mon._stats?.specialty || mon.stats?.specialty || stats?.specialty || '';
    if (!filters.specialties.has(spec)) return false;
  }
  if (filters.subskills && filters.subskills.size > 0) {
    const monSubNames = parseMonSubskillNames(mon);
    const matchFound = [...filters.subskills].every(filterSub => monSubNames.includes(filterSub.toLowerCase().trim()));
    if (!matchFound) return false;
  }
  if (filters.tags && filters.tags.size > 0) {
    const monTagList = parseMonTags(mon).map(t => t.toLowerCase());
    const matchFound = [...filters.tags].every(filterTag => monTagList.includes(String(filterTag).toLowerCase().trim()));
    if (!matchFound) return false;
  }
  return true;
}
