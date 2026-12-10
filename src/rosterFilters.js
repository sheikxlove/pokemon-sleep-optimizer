// ============================================================================
// src/rosterFilters.js
// Shared Multi-Factor Roster Filter Metadata & Matching Logic
// Used by both Visual Dashboard (ui.js) and Team Slot Picker (teamAnalysis_ui.js)
// ============================================================================

import { getVal, slugify, getSpriteFromMonData } from './excelParser.js?v=162';
import { getPokemonStats, getMainSkillIconPath } from './pokemonData.js?v=162';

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
      "Skillful Help S",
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
    const useAll = filters.ingredientMatchMode === 'AND';
    const hasIng = useAll
      ? [...filters.ingredients].every(f => ingA === f || ingB === f || ingC === f)
      : [...filters.ingredients].some(f => ingA === f || ingB === f || ingC === f);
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

// ============================================================================
// UNIFIED ROSTER PICKER FILTER BAR & COMPACT POKEMON CARD (v131)
// Shared identically across Team Analysis Swap, Comparison Picker,
// Auto Team Generator (Pin/Exclude), and Meal & Recipe Planner (Pin/Exclude)
// ============================================================================
const UNIFIED_SUB_ACRONYMS = {
  "Berry Finding S": "BFS", "Helping Bonus": "HB", "Helping Speed M": "HSM", "Helping Speed S": "HSS",
  "Ingredient Finder M": "IFM", "Ingredient Finder S": "IFS", "Skill Trigger M": "STM", "Skill Trigger S": "STS",
  "Skill Level Up M": "SLUM", "Skill Level Up S": "SLUS", "Inventory Up L": "InvL", "Inventory Up M": "InvM",
  "Inventory Up S": "InvS", "Sleep EXP Bonus": "SEB", "Research EXP Bonus": "REB", "Dream Shard Bonus": "DSB",
  "Energy Recovery Bonus": "ERB"
};

const QUICK_SUBSKILL_FILTERS = [
  { name: 'Berry Finding S', abbr: 'BFS', cls: 'sub-gold' },
  { name: 'Helping Bonus', abbr: 'HB', cls: 'sub-gold' },
  { name: 'Helping Speed M', abbr: 'HSM', cls: 'sub-silver' },
  { name: 'Ingredient Finder M', abbr: 'IFM', cls: 'sub-silver' },
  { name: 'Skill Trigger M', abbr: 'STM', cls: 'sub-silver' }
];

function getUnifiedSubCls(name) {
  const lower = String(name || '').toLowerCase().trim();
  if (['berry finding s', 'helping bonus', 'skill level up m', 'sleep exp bonus', 'energy recovery bonus', 'dream shard bonus', 'research exp bonus'].includes(lower)) return 'sub-gold';
  if (['helping speed m', 'ingredient finder m', 'skill trigger m', 'skill level up s', 'inventory up l', 'inventory up m'].includes(lower)) return 'sub-silver';
  return 'sub-white';
}

function escapeUnifiedHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const UNIFIED_INGREDIENTS_LIST = [
  'Fancy Apple', 'Moomoo Milk', 'Greengrass Soybeans', 'Honey', 'Bean Sausage',
  'Warming Ginger', 'Snoozy Tomato', 'Fancy Egg', 'Pure Oil', 'Soft Potato',
  'Fiery Herb', 'Greengrass Corn', 'Soothing Cacao', 'Tasty Mushroom', 'Large Leek',
  'Plump Pumpkin', 'Rousing Coffee', 'Glossy Avocado', 'Snackable Nuts', 'Slowpoke Tail'
];

export function createUnifiedPickerState() {
  return {
    search: '',
    specialty: 'ALL',
    type: 'ALL',
    sleepType: 'ALL',
    subskill: 'ALL',
    ingredient: 'ALL',
    skill: 'ALL',
    activeDrawer: null // 'ingredients' | 'skills' | null
  };
}

export function filterRosterByUnifiedState(roster, state) {
  if (!Array.isArray(roster)) return [];
  const q = (state?.search || '').trim().toLowerCase();
  return roster.filter(mon => {
    if (!mon) return false;
    const species = (getVal(mon, 'Pokemon') || mon.Pokemon || '').toString();
    const nick = (getVal(mon, 'Nickname') || mon.Nickname || species).toString();
    const nature = (getVal(mon, 'Nature') || mon.Nature || '').toString();
    const stats = getPokemonStats(species);
    let monSkill = getVal(mon, 'Main Skill') || stats?.main_skill || '';
    if (typeof monSkill === 'object') monSkill = monSkill.name || '';
    if (q) {
      const ingA = (getVal(mon, 'Ingredient A') || '').toLowerCase();
      const ingB = (getVal(mon, 'Ingredient B') || '').toLowerCase();
      const ingC = (getVal(mon, 'Ingredient C') || '').toLowerCase();
      const subNames = parseMonSubskillNames(mon).join(' ');
      const hay = `${nick} ${species} ${nature} ${monSkill} ${ingA} ${ingB} ${ingC} ${subNames}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (state?.specialty && state.specialty !== 'ALL') {
      const spec = getVal(mon, 'Specialty') || stats?.specialty || '';
      if (spec !== state.specialty) return false;
    }
    if (state?.type && state.type !== 'ALL') {
      const tp = stats?.berry ? BERRY_SLEEP_TYPE_MAP[stats.berry] : '';
      if (!tp || tp.toLowerCase() !== state.type.toLowerCase()) return false;
    }
    if (state?.sleepType && state.sleepType !== 'ALL') {
      if ((stats?.sleep_type || '').toLowerCase() !== state.sleepType.toLowerCase()) return false;
    }
    if (state?.subskill && state.subskill !== 'ALL') {
      const names = parseMonSubskillNames(mon);
      if (!names.includes(state.subskill.toLowerCase())) return false;
    }
    if (state?.ingredient && state.ingredient !== 'ALL') {
      const a = getVal(mon, 'Ingredient A') || '';
      const b = getVal(mon, 'Ingredient B') || '';
      const c = getVal(mon, 'Ingredient C') || '';
      if (a !== state.ingredient && b !== state.ingredient && c !== state.ingredient) return false;
    }
    if (state?.skill && state.skill !== 'ALL') {
      if (!isSkillMatch(state.skill, String(monSkill))) return false;
    }
    return true;
  });
}

export function renderUnifiedRosterFilterBar(prefix, state, options = {}) {
  const st = state || createUnifiedPickerState();
  const hasActive = st.search || st.specialty !== 'ALL' || st.type !== 'ALL' || st.sleepType !== 'ALL' || st.subskill !== 'ALL' || st.ingredient !== 'ALL' || (st.skill && st.skill !== 'ALL');
  const specBtns = [
    { val: 'ALL', label: 'All', icon: '', cls: '' },
    { val: 'Berries', label: 'Berries', icon: 'assets/icons/Berry Icon.webp', cls: 'spec-badge-icon spec-berry spec-size-sm' },
    { val: 'Ingredients', label: 'Ingredients', icon: 'assets/icons/Ingredient Icon.webp', cls: 'spec-badge-icon spec-ing spec-size-sm' },
    { val: 'Skills', label: 'Skills', icon: 'assets/icons/Skill Icon.webp', cls: 'spec-badge-icon spec-skill spec-size-sm' },
    { val: 'All', label: 'All-Spec', icon: 'assets/icons/All Speciality Icon.webp', cls: 'spec-badge-icon spec-all spec-size-sm' }
  ];

  let drawerHtml = '';
  if (st.activeDrawer === 'ingredients') {
    drawerHtml = `
      <div class="upf-inline-drawer">
        <div class="upf-drawer-head">
          <span class="picker-popover-title">Ingredients</span>
          <div class="picker-popover-actions">
            ${st.ingredient !== 'ALL' ? `<button type="button" class="picker-popover-clear-btn" data-upf-ing="ALL">Clear</button>` : ''}
            <button type="button" class="picker-popover-close-btn" data-upf-drawer="CLOSE" title="Close">&times;</button>
          </div>
        </div>
        <div class="picker-filter-icon-grid">
          ${UNIFIED_INGREDIENTS_LIST.map(ing => `
            <button type="button" class="picker-icon-filter-btn ${st.ingredient === ing ? 'active' : ''}" data-upf-ing="${escapeUnifiedHtml(ing)}" title="${escapeUnifiedHtml(ing)}">
              <img src="assets/ingredients/${slugify(ing)}.png" alt="${escapeUnifiedHtml(ing)}" draggable="false" />
            </button>
          `).join('')}
        </div>
      </div>
    `;
  } else if (st.activeDrawer === 'skills') {
    drawerHtml = `
      <div class="upf-inline-drawer">
        <div class="upf-drawer-head">
          <span class="picker-popover-title">Main Skills</span>
          <div class="picker-popover-actions">
            ${st.skill && st.skill !== 'ALL' ? `<button type="button" class="picker-popover-clear-btn" data-upf-skill="ALL">Clear</button>` : ''}
            <button type="button" class="picker-popover-close-btn" data-upf-drawer="CLOSE" title="Close">&times;</button>
          </div>
        </div>
        ${SKILL_FILTER_CATEGORIES.map(cat => `
          <div class="picker-filter-subcat">
            <div class="picker-filter-sublabel">${cat.category}</div>
            <div class="picker-filter-chip-row">
              ${cat.skills.map(sk => {
                const icon = getMainSkillIconPath(sk);
                return `<button type="button" class="picker-text-filter-chip skill ${st.skill === sk ? 'active' : ''}" data-upf-skill="${escapeUnifiedHtml(sk)}" style="display:inline-flex;align-items:center;gap:4px;">${icon ? `<img src="${icon}" style="width:15px;height:15px;object-fit:contain;" alt="" onerror="this.style.display='none'" />` : ''}${escapeUnifiedHtml(sk)}</button>`;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  return `
    <div class="unified-picker-filters" data-upf-prefix="${prefix}">
      <div class="upf-row-top">
        <input type="search" id="${prefix}-search" class="modal-search-input upf-search-input" value="${escapeUnifiedHtml(st.search || '')}" placeholder="Search Pok&eacute;mon, nickname, nature, BFS, skill, or ingredient..." autocomplete="off" />
        <div class="toggle-group mini-toggles upf-spec-group">
          ${specBtns.map(b => `
            <button type="button" class="toggle-btn ${st.specialty === b.val ? 'active' : ''}" data-upf-spec="${b.val}">
              ${b.icon ? `<img src="${b.icon}" class="${b.cls || 'ta-dock-icon'}" alt=""/>` : ''}<span>${b.label}</span>
            </button>
          `).join('')}
        </div>
        <div class="toggle-group mini-toggles upf-sub-group">
          <button type="button" class="toggle-btn ${st.subskill === 'ALL' ? 'active' : ''}" data-upf-sub="ALL">Any Sub</button>
          ${QUICK_SUBSKILL_FILTERS.map(sf => `
            <button type="button" class="toggle-btn ${st.subskill === sf.name ? 'active' : ''}" data-upf-sub="${sf.name}" title="${sf.name}">${sf.abbr}</button>
          `).join('')}
        </div>
        ${hasActive ? `<button type="button" class="secondary-btn upf-clear-btn" data-upf-clear="1">Reset</button>` : ''}
      </div>
      <div class="upf-type-row">
        <button type="button" class="upf-type-pill ${st.type === 'ALL' ? 'active' : ''}" data-upf-type="ALL">All Types</button>
        ${POKEMON_TYPES_LIST.map(tp => `
          <button type="button" class="upf-type-pill upf-type-icon-btn ${st.type === tp ? 'active' : ''}" data-upf-type="${tp}" title="${tp} Type">
            <img src="assets/icons/120px-${tp}_icon_Sleep.png" alt="${tp}" onerror="this.style.display='none'"/>
          </button>
        `).join('')}
      </div>
      <div class="upf-extra-row">
        <button type="button" class="upf-drawer-toggle-btn ${st.activeDrawer === 'ingredients' || st.ingredient !== 'ALL' ? 'active' : ''}" data-upf-drawer="ingredients">
          <img src="assets/icons/Sleep_Ingredient_Icon_S.png" class="ta-dock-icon" alt="" />
          <span>${st.ingredient !== 'ALL' ? escapeUnifiedHtml(st.ingredient) : 'Ingredients'}</span>
        </button>
        <button type="button" class="upf-drawer-toggle-btn ${st.activeDrawer === 'skills' || (st.skill && st.skill !== 'ALL') ? 'active' : ''}" data-upf-drawer="skills">
          <img src="assets/icons/120px-Sleep_Skill_Charge_Strength_S.png" class="ta-dock-icon" alt="" />
          <span>${st.skill && st.skill !== 'ALL' ? escapeUnifiedHtml(st.skill) : 'Main Skills'}</span>
        </button>
        <div class="toggle-group mini-toggles">
          ${SLEEP_TYPES_LIST.map(slp => `
            <button type="button" class="toggle-btn ${st.sleepType === slp ? 'active' : ''}" data-upf-sleep="${slp}">${slp}</button>
          `).join('')}
        </div>
        ${options.extraRightHtml || ''}
      </div>
      ${drawerHtml}
    </div>
  `;
}

export function attachUnifiedRosterFilterListeners(root, prefix, state, onChange) {
  if (!root || !state) return;
  const searchEl = root.querySelector(`#${prefix}-search`);
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      state.search = e.target.value || '';
      if (typeof onChange === 'function') onChange('search');
    });
  }
  root.querySelectorAll(`[data-upf-prefix="${prefix}"] [data-upf-spec]`).forEach(btn => {
    btn.addEventListener('click', () => {
      state.specialty = btn.dataset.upfSpec || 'ALL';
      if (typeof onChange === 'function') onChange('filter');
    });
  });
  root.querySelectorAll(`[data-upf-prefix="${prefix}"] [data-upf-sub]`).forEach(btn => {
    btn.addEventListener('click', () => {
      state.subskill = btn.dataset.upfSub || 'ALL';
      if (typeof onChange === 'function') onChange('filter');
    });
  });
  root.querySelectorAll(`[data-upf-prefix="${prefix}"] [data-upf-type]`).forEach(btn => {
    btn.addEventListener('click', () => {
      state.type = btn.dataset.upfType || 'ALL';
      if (typeof onChange === 'function') onChange('filter');
    });
  });
  root.querySelectorAll(`[data-upf-prefix="${prefix}"] [data-upf-sleep]`).forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.upfSleep || 'ALL';
      state.sleepType = (state.sleepType === val) ? 'ALL' : val;
      if (typeof onChange === 'function') onChange('filter');
    });
  });
  root.querySelectorAll(`[data-upf-prefix="${prefix}"] [data-upf-drawer]`).forEach(btn => {
    btn.addEventListener('click', () => {
      const d = btn.dataset.upfDrawer;
      state.activeDrawer = (d === 'CLOSE' || state.activeDrawer === d) ? null : d;
      if (typeof onChange === 'function') onChange('drawer');
    });
  });
  root.querySelectorAll(`[data-upf-prefix="${prefix}"] [data-upf-ing]`).forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.upfIng || 'ALL';
      state.ingredient = (state.ingredient === val && val !== 'ALL') ? 'ALL' : val;
      if (typeof onChange === 'function') onChange('filter');
    });
  });
  root.querySelectorAll(`[data-upf-prefix="${prefix}"] [data-upf-skill]`).forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.upfSkill || 'ALL';
      state.skill = (state.skill === val && val !== 'ALL') ? 'ALL' : val;
      if (typeof onChange === 'function') onChange('filter');
    });
  });
  const clearBtn = root.querySelector(`[data-upf-prefix="${prefix}"] [data-upf-clear]`);
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      state.search = '';
      state.specialty = 'ALL';
      state.type = 'ALL';
      state.sleepType = 'ALL';
      state.subskill = 'ALL';
      state.ingredient = 'ALL';
      state.skill = 'ALL';
      state.activeDrawer = null;
      if (typeof onChange === 'function') onChange('reset');
    });
  }
}

export function renderUnifiedPickerCard(mon, options = {}) {
  const {
    isSelected = false,
    selectedCls = 'selected',
    isBlocked = false,
    blockedReason = '',
    dataAttr = '',
    badgeText = ''
  } = options;
  const species = getVal(mon, 'Pokemon') || mon.Pokemon || '';
  const nick = getVal(mon, 'Nickname') || mon.Nickname || species;
  const lvl = parseInt(getVal(mon, 'Level') || mon.Level) || 30;
  const nature = getVal(mon, 'Nature') || mon.Nature || 'Hardy';
  const stats = getPokemonStats(species);
  const sprite = getSpriteFromMonData(mon);
  const berry = stats?.berry || 'Grepa';

  let subs = [];
  try { subs = typeof mon.Subskills === 'string' ? JSON.parse(mon.Subskills) : (mon.Subskills || []); } catch (e) { subs = []; }
  const ingA = getVal(mon, 'Ingredient A') || stats?.ingredients?.lvl1?.[0]?.name || '';
  const ingB = getVal(mon, 'Ingredient B') || stats?.ingredients?.lvl30?.[0]?.name || ingA;
  const ingC = getVal(mon, 'Ingredient C') || stats?.ingredients?.lvl60?.[0]?.name || ingA;
  const getCnt = (lk, nm) => {
    const p = stats?.ingredients?.[lk];
    if (Array.isArray(p)) { const h = p.find(x => x.name === nm); return h?.count || p[0]?.count || ''; }
    return '';
  };

  const subsHtml = [10, 25, 50, 70, 80].map((sl, i) => {
    const sObj = Array.isArray(subs) ? subs[i] : null;
    const nm = sObj?.name || '';
    if (!nm) return `<span class="ta-dash-sub-badge sub-locked">&mdash;</span>`;
    const abbr = UNIFIED_SUB_ACRONYMS[nm] || nm.slice(0, 3).toUpperCase();
    const cls = lvl >= sl ? getUnifiedSubCls(nm) : 'sub-locked';
    return `<span class="ta-dash-sub-badge ${cls}" title="Lv.${sl}: ${escapeUnifiedHtml(nm)}">${escapeUnifiedHtml(abbr)}</span>`;
  }).join('');

  return `
    <div class="upf-mon-card ${isSelected ? selectedCls : ''} ${isBlocked ? 'is-special-blocked' : ''}" ${dataAttr} ${isBlocked ? `data-blocked="true" title="${escapeUnifiedHtml(blockedReason)}"` : ''}>
      <div class="upf-mon-top">
        <img src="${sprite}" class="upf-mon-sprite" alt="${escapeUnifiedHtml(nick)}" onerror="this.onerror=null; this.src='assets/pokemon/default.png'"/>
        <div class="upf-mon-id">
          <div class="upf-mon-name-row">
            <strong class="upf-mon-name" title="${escapeUnifiedHtml(nick)} (${escapeUnifiedHtml(species)})">${escapeUnifiedHtml(nick)}</strong>
            <span class="upf-mon-lvl">Lv.${lvl}</span>
          </div>
          <span class="upf-mon-sub">${escapeUnifiedHtml(species)} &bull; ${escapeUnifiedHtml(nature)}</span>
        </div>
        ${badgeText ? `<span class="upf-mon-badge">${escapeUnifiedHtml(badgeText)}</span>` : ''}
      </div>
      <div class="upf-mon-drops">
        <span class="upf-berry-chip"><img src="assets/berries/${slugify(berry)}.png" alt="${escapeUnifiedHtml(berry)}" onerror="this.style.display='none'"/></span>
        <span class="upf-ing-chain">
          ${ingA ? `<span class="ta-ing-sub-item"><img src="assets/ingredients/${slugify(ingA)}.png" alt="" onerror="this.style.display='none'"/><sub>${getCnt('lvl1', ingA)}</sub></span>` : ''}
          ${ingB ? `<span class="ta-ing-sub-item ${lvl < 30 ? 'locked' : ''}"><img src="assets/ingredients/${slugify(ingB)}.png" alt="" onerror="this.style.display='none'"/><sub>${getCnt('lvl30', ingB)}</sub></span>` : ''}
          ${ingC ? `<span class="ta-ing-sub-item ${lvl < 60 ? 'locked' : ''}"><img src="assets/ingredients/${slugify(ingC)}.png" alt="" onerror="this.style.display='none'"/><sub>${getCnt('lvl60', ingC)}</sub></span>` : ''}
        </span>
      </div>
      <div class="ta-dash-subskills-row upf-mon-subs">${subsHtml}</div>
    </div>
  `;
}
