// ============================================================================
// src/pokedex_ui.js
// Pokédex Reference & Database Management Tab
// ============================================================================

import { POKEMON_BASE_STATS, getPokemonStats, MEW_VERSATILE_SKILLS, getMainSkillIconPath, getRemainingEvolutions } from './pokemonData.js?v=265';
import { renderIcon } from './icons.js?v=265';
import { renderChartsView } from './charts_ui.js?v=265';
import { MAIN_SKILLS_DATA } from './mainSkillsData.js?v=265';
import { EVOLUTION_FAMILY_MAP } from './state.js?v=265';
import { slugify, SPRITE_CACHE_V } from './excelParser.js?v=265';
import { RESEARCH_AREAS_DATA, EXPERT_SNORLAX_RANKS, getPokemonIslands, getSnorlaxRankIconPath } from './researchAreasData.js?v=265';

const ISLAND_ART_LOOKUP = {
  'Greengrass Isle': 'assets/Islands/Greengrass_Isle.png',
  'Cyan Beach': 'assets/Islands/Cyan_Beach.png',
  'Taupe Hollow': 'assets/Islands/Taupe_Hollow.png',
  'Snowdrop Tundra': 'assets/Islands/Snowdrop_Tundra.png',
  'Lapis Lakeside': 'assets/Islands/Lapis_Lakeside.png',
  'Old Gold Power Plant': 'assets/Islands/Old_Gold_Power_Plant.png',
  'Amber Canyon': 'assets/Islands/Amber_Canyon.png'
};

export const POKEMON_TYPES = {
  Normal: '#a8a878',
  Fire: '#f08030',
  Water: '#6890f0',
  Electric: '#f8d030',
  Grass: '#78c850',
  Ice: '#98d8d8',
  Fighting: '#c03028',
  Poison: '#a040a0',
  Ground: '#e0c068',
  Flying: '#a890f0',
  Psychic: '#f85888',
  Bug: '#a8b820',
  Rock: '#b8a038',
  Ghost: '#705898',
  Dragon: '#7038f8',
  Dark: '#705848',
  Steel: '#b8b8d0',
  Fairy: '#ee99ac'
};

export const BERRY_TO_TYPE = {
  'Belue': 'Steel',
  'Bluk': 'Ghost',
  'Cheri': 'Fighting',
  'Chesto': 'Poison',
  'Durin': 'Grass',
  'Figy': 'Ground',
  'Grepa': 'Electric',
  'Leppa': 'Fire',
  'Lum': 'Bug',
  'Mago': 'Psychic',
  'Oran': 'Water',
  'Pamtre': 'Flying',
  'Pecha': 'Fairy',
  'Persim': 'Normal',
  'Rawst': 'Ice',
  'Sitrus': 'Rock',
  'Wiki': 'Dark',
  'Yache': 'Dragon'
};

export const TYPE_TO_BERRY = {
  'Steel': 'Belue',
  'Ghost': 'Bluk',
  'Fighting': 'Cheri',
  'Poison': 'Chesto',
  'Grass': 'Durin',
  'Ground': 'Figy',
  'Electric': 'Grepa',
  'Fire': 'Leppa',
  'Bug': 'Lum',
  'Psychic': 'Mago',
  'Water': 'Oran',
  'Flying': 'Pamtre',
  'Fairy': 'Pecha',
  'Normal': 'Persim',
  'Ice': 'Rawst',
  'Rock': 'Sitrus',
  'Dark': 'Wiki',
  'Dragon': 'Yache'
};

export const TYPE_LIST = [
  'Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice',
  'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug',
  'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'
];

const PDX_INGREDIENTS = [
  'Bean Sausage', 'Fancy Apple', 'Fancy Egg', 'Fiery Herb', 'Glossy Avocado',
  'Greengrass Corn', 'Greengrass Soybeans', 'Honey', 'Large Leek', 'Moomoo Milk',
  'Plump Pumpkin', 'Pure Oil', 'Rousing Coffee', 'Slowpoke Tail', 'Snoozy Tomato',
  'Soft Potato', 'Soothing Cacao', 'Tasty Mushroom', 'Warming Ginger'
];

const PDX_SKILL_GROUPS = [
  {
    title: 'Energy Recovery',
    skills: [
      'Energy for Everyone S', 'Lunar Blessing', 'Berry Juice', 'Energizing Cheer S',
      'Heal Pulse', 'Nuzzle', 'Charge Energy S', 'Moonlight'
    ]
  },
  {
    title: 'Strength & Berry Burst',
    skills: [
      'Charge Strength S', 'Charge Strength M', 'Aura Sphere', 'Berry Burst',
      'Disguise', 'Draco Meteor', 'Psystrike', 'Bad Dreams', 'Stockpile'
    ]
  },
  {
    title: 'Ingredients & Cooking',
    skills: [
      'Ingredient Magnet S', 'Present', 'Ingredient Draw S', 'Hyper Cutter',
      'Super Luck', 'Plus', 'Minus', 'Bulk Up', 'Cooking Power-Up S', 'Tasty Chance S', 'Mystical Fire'
    ]
  },
  {
    title: 'Extra Helps & Utility',
    skills: [
      'Extra Helpful S', 'Helper Boost', 'Dream Shard Magnet S', 'Metronome', 'Skill Copy', 'Versatile'
    ]
  }
];

let pokedexFilterState = {
  view: 'pokedex', // 'pokedex' | 'charts' | 'areas'
  selectedArea: 'Greengrass Isle',
  areaRankMode: 'standard', // 'standard' | 'expert'
  search: '',
  island: 'ALL',
  stage: 'ALL',
  specialty: 'ALL',
  type: 'ALL',
  berry: 'ALL',
  ingredient: 'ALL',
  mainSkill: 'ALL',
  sleepType: 'ALL',
  sort: 'dex-asc',
  auditOnly: false
};

function parseDexSortVal(rawDex) {
  if (typeof rawDex === 'number') return rawDex;
  if (!rawDex) return 0;
  const str = String(rawDex).trim();
  if (str.includes('-')) {
    const parts = str.split('-');
    const major = parseInt(parts[0], 10) || 0;
    const minor = parseInt(parts[1], 10) || 0;
    return major + (minor * 0.001);
  }
  return parseInt(str, 10) || 0;
}

// ============================================================================
// AUDIT LOGIC
// ============================================================================

export function auditSpecies(speciesKey, stats) {
  const issues = [];
  if (!stats) {
    return { isComplete: false, issues: ['Species record missing'] };
  }

  if (!stats.name) issues.push('Missing species name');
  if (stats.dex === undefined && stats.id === undefined) issues.push('Missing National Dex ID');
  if (!stats.specialty) issues.push('Missing specialty designation');
  if (!stats.berry) issues.push('Missing native berry assignment');
  if (!stats.base_freq_s || stats.base_freq_s <= 0) issues.push('Invalid or missing base frequency');
  if (!stats.base_inventory || stats.base_inventory <= 0) issues.push('Invalid or missing carry limit');
  if (stats.base_ing_rate === undefined || stats.base_ing_rate <= 0) issues.push('Missing ingredient rate');
  if (stats.base_skill_rate === undefined || stats.base_skill_rate <= 0) issues.push('Missing skill trigger rate');
  if (!stats.sleep_type) issues.push('Missing sleep type categorization');
  if (!stats.main_skill) {
    issues.push('Missing main skill definition');
  } else {
    const skCheck = resolveSkillDetails(stats.main_skill);
    if (!skCheck || skCheck.isFallback) {
      issues.push(`Unresolved main skill: ${stats.main_skill}`);
    }
  }

  const ings = stats.ingredients || {};
  const l1 = ings.lvl1 || [];
  const l30 = ings.lvl30 || [];
  const l60 = ings.lvl60 || [];

  if (!Array.isArray(l1) || l1.length === 0 || l1.some(i => !i.name || !i.count || i.count <= 0)) {
    issues.push('Incomplete / corrupt Slot A (Lv. 1) ingredient pool');
  }
  if (!Array.isArray(l30) || l30.length === 0 || l30.some(i => !i.name || !i.count || i.count <= 0)) {
    issues.push('Incomplete / corrupt Slot B (Lv. 30) ingredient pool');
  }
  if (!Array.isArray(l60) || l60.length === 0 || l60.some(i => !i.name || !i.count || i.count <= 0)) {
    issues.push('Incomplete / corrupt Slot C (Lv. 60) ingredient pool');
  }

  return {
    isComplete: issues.length === 0,
    issues
  };
}

export function auditEntireDatabase() {
  const allKeys = Object.keys(POKEMON_BASE_STATS);
  const total = allKeys.length;
  let verified = 0;
  let incomplete = 0;
  const issueReport = {};

  allKeys.forEach(k => {
    const res = auditSpecies(k, POKEMON_BASE_STATS[k]);
    if (res.isComplete) {
      verified++;
    } else {
      incomplete++;
      issueReport[k] = res.issues;
    }
  });

  return { total, verified, incomplete, issueReport };
}

// ============================================================================
// EVOLUTION & SKILL RESOLVERS
// ============================================================================

export function resolveEvolutionDetails(speciesKey, stats) {
  const slug = slugify(stats?.name || speciesKey);
  const baseSlug = slug.startsWith('toxtricity') ? 'toxtricity' : slug;
  const familyId = EVOLUTION_FAMILY_MAP[baseSlug] || `${baseSlug}_family`;

  // Explicit override if configured in data
  if (stats?.evolution_info) {
    const info = stats.evolution_info;
    const stage = info.stage || 1;
    const maxStages = info.max_stages || 3;
    const priorEvos = info.default_prior_evolutions || (stage - 1);
    return {
      stage,
      maxStages,
      priorEvos,
      evolvesFrom: info.evolves_from || null,
      evolvesTo: info.evolves_to ? (Array.isArray(info.evolves_to) ? info.evolves_to : [info.evolves_to]) : [],
      familyId
    };
  }

  // Filter out pure lookup aliases (e.g., alternate hyphen/space spellings) while keeping canonical family stages
  const rawFamilySlugs = Object.keys(EVOLUTION_FAMILY_MAP).filter(k => EVOLUTION_FAMILY_MAP[k] === familyId);
  const canonicalSeen = new Set();
  const allFamilySlugs = rawFamilySlugs.filter(s => {
    const matchedKey = Object.keys(POKEMON_BASE_STATS).find(k => slugify(k) === s);
    if (!matchedKey) return false;
    const canonName = POKEMON_BASE_STATS[matchedKey]?.name || matchedKey;
    if (canonicalSeen.has(canonName)) return false;
    canonicalSeen.add(canonName);
    return true;
  });

  // Helper to map slug to formal display name
  const toDisplayName = (s) => {
    const foundKey = Object.keys(POKEMON_BASE_STATS).find(k => slugify(k) === s);
    if (foundKey && POKEMON_BASE_STATS[foundKey]?.name) return POKEMON_BASE_STATS[foundKey].name;
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  // Branching: Eevee Family
  if (familyId === 'eevee_family') {
    if (slug === 'eevee') {
      return {
        stage: 1,
        maxStages: 2,
        priorEvos: 0,
        evolvesFrom: null,
        evolvesTo: ['Vaporeon', 'Jolteon', 'Flareon', 'Espeon', 'Umbreon', 'Leafeon', 'Glaceon', 'Sylveon'],
        familyId
      };
    }
    return {
      stage: 2,
      maxStages: 2,
      priorEvos: 1,
      evolvesFrom: 'Eevee',
      evolvesTo: [],
      familyId
    };
  }

  // Branching: Slowpoke Family
  if (familyId === 'slowpoke_family') {
    if (slug === 'slowpoke') {
      return {
        stage: 1,
        maxStages: 2,
        priorEvos: 0,
        evolvesFrom: null,
        evolvesTo: ['Slowbro', 'Slowking'],
        familyId
      };
    }
    return {
      stage: 2,
      maxStages: 2,
      priorEvos: 1,
      evolvesFrom: 'Slowpoke',
      evolvesTo: [],
      familyId
    };
  }

  // Branching: Ralts Family
  if (familyId === 'ralts_family') {
    if (slug === 'ralts') {
      return { stage: 1, maxStages: 3, priorEvos: 0, evolvesFrom: null, evolvesTo: ['Kirlia'], familyId };
    }
    if (slug === 'kirlia') {
      return { stage: 2, maxStages: 3, priorEvos: 1, evolvesFrom: 'Ralts', evolvesTo: ['Gardevoir', 'Gallade'], familyId };
    }
    return { stage: 3, maxStages: 3, priorEvos: 2, evolvesFrom: 'Kirlia', evolvesTo: [], familyId };
  }

  // Branching: Wooper Family
  if (familyId === 'wooper_family') {
    if (slug === 'wooper') {
      return { stage: 1, maxStages: 2, priorEvos: 0, evolvesFrom: null, evolvesTo: ['Quagsire', 'Clodsire'], familyId };
    }
    return { stage: 2, maxStages: 2, priorEvos: 1, evolvesFrom: 'Wooper', evolvesTo: [], familyId };
  }

  // Linear Families or Single Stage
  if (allFamilySlugs.length <= 1) {
    return {
      stage: 1,
      maxStages: 1,
      priorEvos: 0,
      evolvesFrom: null,
      evolvesTo: [],
      familyId
    };
  }

  const idx = allFamilySlugs.indexOf(baseSlug);
  const stage = (idx >= 0 ? idx + 1 : 1);
  const maxStages = allFamilySlugs.length;
  const priorEvos = stage > 1 ? stage - 1 : 0;
  const evolvesFrom = idx > 0 ? toDisplayName(allFamilySlugs[idx - 1]) : null;
  const evolvesTo = (idx >= 0 && idx < allFamilySlugs.length - 1) ? [toDisplayName(allFamilySlugs[idx + 1])] : [];

  return { stage, maxStages, priorEvos, evolvesFrom, evolvesTo, familyId };
}

export function resolveSkillDetails(skillName) {
  if (!skillName) {
    return {
      cleanName: 'None',
      maxLevel: 1,
      description: 'No main skill assigned.',
      scalingText: 'No Scaling'
    };
  }

  // 1. Try exact match
  let skill = MAIN_SKILLS_DATA.find(s => s.skill_name === skillName || s.skill_variant === skillName);

  // 2. Try OUTER compound skill name FIRST (e.g. "Draco Meteor (Berry Burst)" -> Draco Meteor, "Heal Pulse (Energizing Cheer S)" -> Heal Pulse, "Bad Dreams (Charge Strength M)" -> Bad Dreams, etc.)
  if (!skill && skillName.includes('(')) {
    const outerName = skillName.replace(/\s*\(.*?\)/, '').trim();
    const innerMatch = skillName.match(/\((.*?)\)/);
    const innerName = innerMatch && innerMatch[1] ? innerMatch[1].trim() : '';

    if (outerName.toLowerCase() === 'versatile') {
      skill = MAIN_SKILLS_DATA.find(s => s.skill_name === 'Versatile' || s.skill_name === innerName || s.skill_variant === innerName);
    } else {
      skill = MAIN_SKILLS_DATA.find(s =>
        s.skill_name === outerName ||
        s.skill_variant === outerName ||
        (s.skill_name && s.skill_name.toLowerCase().startsWith(outerName.toLowerCase()))
      );
      if (!skill && innerName) {
        skill = MAIN_SKILLS_DATA.find(s => s.skill_name === innerName || s.skill_variant === innerName);
      }
    }
  }

  if (!skill) {
    return {
      cleanName: skillName,
      maxLevel: 6,
      description: `Activates ${skillName} during production help.`,
      scalingText: 'Lv. 1 -> 6',
      isFallback: true
    };
  }

  // Determine max level and values across components
  let maxLevel = 6;
  let lv1Val = null;
  let maxVal = null;

  const compLv1Vals = [];
  if (skill.components && skill.components.length > 0) {
    skill.components.forEach(c => {
      if (c.levels && c.levels.length > 0) {
        const cMax = Math.max(...c.levels.map(l => l.level));
        if (cMax > maxLevel || compLv1Vals.length === 0) maxLevel = cMax;
        const lv1Obj = c.levels.find(l => l.level === 1) || c.levels[0];
        const val = lv1Obj ? (lv1Obj.raw_text || (typeof lv1Obj.value === 'object' ? (lv1Obj.value.same_type_x1?.self ?? lv1Obj.value.species_1?.self ?? '--') : lv1Obj.value)) : null;
        compLv1Vals.push(val);
      }
    });
    const primary = skill.components[0];
    if (primary.levels && primary.levels.length > 0) {
      maxLevel = Math.max(...primary.levels.map(l => l.level));
      const lv1Obj = primary.levels.find(l => l.level === 1) || primary.levels[0];
      const maxObj = primary.levels.find(l => l.level === maxLevel) || primary.levels[primary.levels.length - 1];
      const extractText = (obj) => {
        if (!obj) return null;
        if (obj.raw_text) return obj.raw_text;
        if (typeof obj.value === 'object' && obj.value !== null) {
          const v1 = obj.value.same_type_x1 || obj.value.species_1;
          if (v1 && v1.self !== undefined) return `${v1.self} self / ${v1.member ?? 0} team`;
          return null;
        }
        return obj.value;
      };
      lv1Val = extractText(lv1Obj);
      maxVal = extractText(maxObj);
    }
  }

  // Format description replacing (#), (#1), (#2), (#3)... cleanly
  let desc = skill.description || `Triggers ${skill.skill_name}.`;
  if (lv1Val !== null) {
    desc = desc.replace(/\(#1\)/g, String(lv1Val)).replace(/\(#\)/g, String(lv1Val));
  }
  compLv1Vals.forEach((v, idx) => {
    if (v !== null && v !== undefined) {
      desc = desc.replace(new RegExp(`\\(#${idx + 1}\\)`, 'g'), String(v));
    }
  });
  desc = desc.replace(/\(#\d*\)/g, '--');

  let scalingText = `Max Lv. ${maxLevel}`;
  if (lv1Val !== null && maxVal !== null && lv1Val !== maxVal) {
    scalingText = `Lv. 1 (${lv1Val}) -> Lv. ${maxLevel} (${maxVal})`;
  }

  return {
    cleanName: skill.skill_name,
    variant: skill.skill_variant,
    maxLevel,
    description: desc,
    scalingText,
    isFallback: false
  };
}

export function formatFrequency(seconds) {
  if (!seconds || seconds <= 0) return '0s (00m 00s)';
  const totalSec = Math.round(seconds);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  const h = Math.floor(m / 60);
  const remM = m % 60;

  let timeStr = '';
  if (h > 0) {
    timeStr = `${h}h ${String(remM).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  } else {
    timeStr = `${String(remM).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  }

  return `${totalSec.toLocaleString()}s (${timeStr})`;
}

// ============================================================================
// POKÉDEX UI CARD GENERATOR
// ============================================================================

export function renderSpeciesAuditCard(speciesKey, stats) {
  const audit = auditSpecies(speciesKey, stats);
  const evo = resolveEvolutionDetails(speciesKey, stats);
  const skill = resolveSkillDetails(stats.main_skill);

  const dexNum = stats.dex || stats.id || 0;
  const dexFileStem = String(dexNum).includes('-') ? String(dexNum) : String(dexNum).padStart(3, '0');
  const dexDisplay = String(dexNum).split('-')[0].padStart(3, '0');
  const spriteSrc = `assets/pokemon/${dexFileStem}.png?v=${SPRITE_CACHE_V}`;
  const availableIslands = getPokemonIslands(speciesKey) || getPokemonIslands(stats.name);

  const berryName = stats.berry || 'Sitrus';
  const berrySlug = slugify(berryName);
  const berryType = BERRY_TO_TYPE[berryName] || 'Normal';
  const typeColor = POKEMON_TYPES[berryType] || '#64748b';

  // Base berry count per help: Berries specialty = 2, others = 1
  const berryCountPerHelp = stats.berry_count || (stats.specialty === 'Berries' || stats.specialty === 'All' ? 2 : 1);

  // v2.9.0: base_inventory already reflects final stage carry limit regardless of catch stage
  const baseInv = stats.base_inventory || 0;
  let invSubtext = evo.maxStages > 1 ? `Stage ${evo.stage} carry (v2.9.0)` : `Single-stage carry`;

  // Specialty color pill
  const specialtyClass = `pokedex-spec-${slugify(stats.specialty || 'other')}`;

  // Sleep type color / icon
  let sleepClass = 'sleep-other';
  if (stats.sleep_type === 'Dozing') { sleepClass = 'sleep-dozing'; }
  else if (stats.sleep_type === 'Snoozing') { sleepClass = 'sleep-snoozing'; }
  else if (stats.sleep_type === 'Slumbering') { sleepClass = 'sleep-slumbering'; }

  // Evolution Line Badges
  let evoStageLabel = `Single Stage`;
  if (evo.maxStages > 1) {
    evoStageLabel = `Stage ${evo.stage} of ${evo.maxStages}`;
  }

  const evolvesFromHTML = evo.evolvesFrom
    ? `<button type="button" class="pokedex-evo-link-btn" onclick="window.filterPokedexBySpecies('${evo.evolvesFrom}')" title="Inspect ${evo.evolvesFrom}">${evo.evolvesFrom}</button>`
    : `<span style="color:#94a3b8; font-weight:600;">None (Base)</span>`;

  const evolvesToHTML = (evo.evolvesTo && evo.evolvesTo.length > 0)
    ? evo.evolvesTo.map(t => `<button type="button" class="pokedex-evo-link-btn" onclick="window.filterPokedexBySpecies('${t}')" title="Inspect ${t}">${t}</button>`).join(', ')
    : `<span style="color:#94a3b8; font-weight:600;">Fully Evolved</span>`;

  // Ingredient Pool Tiers
  const ings = stats.ingredients || {};
  const lvl1List = ings.lvl1 || [];
  const lvl30List = ings.lvl30 || [];
  const lvl60List = ings.lvl60 || [];

  const renderIngOptions = (list) => {
    if (!list || list.length === 0) {
      return `<div class="pokedex-ing-empty">Missing Ingredients</div>`;
    }
    return list.map(item => {
      const ingName = item.name || 'Unknown';
      const ingSlug = slugify(ingName);
      const count = item.count || 0;
      return `
        <div class="pokedex-ing-option-chip" title="${ingName} ×${count}">
          <img src="assets/ingredients/${ingSlug}.png" alt="${ingName}" onerror="this.onerror=null; this.src='assets/ingredients/fancyapple.png'" />
          <span class="pokedex-ing-name">${ingName}</span>
          <span class="pokedex-ing-count-badge">×${count}</span>
        </div>
      `;
    }).join('');
  };

  const mewVersatileHtml = (stats.name === 'Mew')
    ? `
      <!-- Mew Versatile Learnable Skills & Dynamic Trigger Rates Box -->
      <div class="pokedex-stat-cell pokedex-stat-cell-wide" style="background:#faf5ff; border:1px solid #e9d5ff; border-radius:8px; padding:10px; margin-top:2px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; flex-wrap:wrap; gap:4px;">
          <strong style="color:#7e22ce; font-size:0.85rem; display:inline-flex; align-items:center; gap:5px;"><img src="assets/icons/All Speciality Icon.webp" class="spec-badge-icon spec-all spec-size-xs" alt="All Specialty" /> <span>Versatile Learnable Main Skills &amp; Dynamic Trigger Rates</span></strong>
          <span style="font-size:0.72rem; color:#a855f7; font-weight:700;">Base Rate Dynamically Adapts</span>
        </div>
        <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap:6px;">
          ${MEW_VERSATILE_SKILLS.map(sk => `
            <div style="background:white; border:1px solid #f3e8ff; border-radius:6px; padding:4px 8px; display:flex; justify-content:space-between; align-items:center; font-size:0.75rem;">
              <span style="color:#334155; font-weight:600;">${sk.label}</span>
              <strong style="color:#7e22ce;">${(sk.rate * 100).toFixed(2)}%</strong>
            </div>
          `).join('')}
        </div>
      </div>
    `
    : '';

  const warningBannerHTML = (!audit.isComplete)
    ? `
      <div class="pokedex-card-warning-banner">
        <div style="flex:1;">
          <strong>Incomplete Species Configuration</strong>
          <div style="font-size:0.75rem; color:#991b1b; margin-top:2px;">
            ${audit.issues.join(' • ')}
          </div>
        </div>
      </div>
    `
    : '';

  return `
    <div class="pokedex-card ${audit.isComplete ? '' : 'pokedex-card-has-warning'}" id="pokedex-card-${slugify(stats.name)}" data-species="${stats.name}" data-dex="${dexNum}" data-specialty="${stats.specialty}" data-type="${berryType}" data-sleep="${stats.sleep_type}">
      
      <!-- TOP HEADER ROW -->
      <div class="pokedex-card-header">
        <div class="pokedex-card-portrait-wrap" style="border-color:${typeColor};">
          <img src="${spriteSrc}" alt="${stats.name}" class="pokedex-card-sprite" onerror="this.onerror=null; this.src='assets/pokemon/default.png'" />
        </div>

        <div class="pokedex-card-title-block">
          <div style="display:flex; align-items:baseline; gap:8px; flex-wrap:wrap;">
            <h3 class="pokedex-card-name">${stats.name}</h3>
            <span class="pokedex-dex-tag">#${dexDisplay}</span>
            ${stats.classification ? `<span class="pokedex-class-badge">${stats.classification}</span>` : ''}
          </div>

          <div class="pokedex-card-badge-row">
            <span class="pokedex-spec-pill ${specialtyClass}" style="display:inline-flex; align-items:center; gap:5px;">
              ${stats.specialty === 'Berries' ? `<img src="assets/icons/Berry Icon.webp" class="spec-badge-icon spec-berry spec-size-xs" alt="" />` : ''}
              ${stats.specialty === 'Ingredients' ? `<img src="assets/icons/Ingredient Icon.webp" class="spec-badge-icon spec-ing spec-size-xs" alt="" />` : ''}
              ${stats.specialty === 'Skills' ? `<img src="assets/icons/Skill Icon.webp" class="spec-badge-icon spec-skill spec-size-xs" alt="" />` : ''}
              ${stats.specialty === 'All' ? `<img src="assets/icons/All Speciality Icon.webp" class="spec-badge-icon spec-all spec-size-xs" alt="" />` : ''}
              <span>${stats.specialty}</span>
            </span>
            <span class="pokedex-sleep-pill ${sleepClass}">${stats.sleep_type}</span>
            <span class="pokedex-type-badge-sep" style="border-left: 3px solid ${typeColor};" title="${berryType} Type">
              <img src="assets/icons/120px-${berryType}_icon_Sleep.png" class="pokedex-type-icon" alt="${berryType}" onerror="this.style.display='none'" />
              <span>${berryType}</span>
            </span>
            <span class="pokedex-berry-pill pokedex-berry-badge-sep pdx-berry-badge-lg" title="${berryName} Berry (×${berryCountPerHelp} per help)">
              <img src="assets/berries/${berrySlug}.png" alt="${berryName}" onerror="this.onerror=null; this.src='assets/items/${berrySlug}berry.png'" />
              <strong>&times;${berryCountPerHelp}</strong>
            </span>
          </div>
          ${availableIslands.length > 0 ? `
            <div class="pokedex-island-pills-row" title="Discovered on Research Areas">
              ${availableIslands.map(isl => `
                <span class="pokedex-island-full-pill" title="Available on ${isl}">
                  <img src="${ISLAND_ART_LOOKUP[isl] || 'assets/Islands/Greengrass_Isle.png'}" alt="" onerror="this.style.display='none'"/>
                  <span>${isl}</span>
                </span>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="pokedex-card-header-status">
          <button type="button" class="pokedex-qa-btn eval pdx-eval-hdr-btn" onclick="window.evaluatePokedexSpecies && window.evaluatePokedexSpecies('${(stats.name || speciesKey).replace(/'/g, "\\'")}')" title="Open ${stats.name || speciesKey} in Pokémon Evaluator">Evaluate</button>
        </div>
      </div>

      ${warningBannerHTML}

      <!-- COMPACT 4-COLUMN BASE STATS STRIP -->
      <div class="pdx-stat-strip">
        <div class="pdx-stat-mini" title="Raw: ${stats.base_freq_s} seconds">
          <span class="pdx-stat-lbl">Base Freq</span>
          <strong class="pdx-stat-val">${formatFrequency(stats.base_freq_s).replace(/^[\d,]+s\s*\((.+)\)$/, '$1')}</strong>
          <span class="pdx-stat-sub">${stats.base_freq_s}s</span>
        </div>
        <div class="pdx-stat-mini" title="${invSubtext}">
          <span class="pdx-stat-lbl">Carry</span>
          <strong class="pdx-stat-val">${baseInv}</strong>
          <span class="pdx-stat-sub">${invSubtext.replace(/\s*\(v[\d.]+\)/, '')}</span>
        </div>
        <div class="pdx-stat-mini" title="Ingredient proc chance per help">
          <span class="pdx-stat-lbl">Ing %</span>
          <strong class="pdx-stat-val" style="color:#d97706;">${stats.base_ing_rate ? (stats.base_ing_rate * 100).toFixed(1) + '%' : '0.0%'}</strong>
          <span class="pdx-stat-sub">per help</span>
        </div>
        <div class="pdx-stat-mini" title="Skill trigger chance per help">
          <span class="pdx-stat-lbl">Skill %</span>
          <strong class="pdx-stat-val" style="color:#0284c7;">${stats.base_skill_rate ? (stats.base_skill_rate * 100).toFixed(1) + '%' : '0.0%'}</strong>
          <span class="pdx-stat-sub">${stats.pity_proc_count ? `Pity ${stats.pity_proc_count}` : 'No pity'}</span>
        </div>
      </div>

      <!-- COMPACT MAIN SKILL & EVOLUTION STRIPS -->
      <div class="pdx-compact-info-stack">
        <div class="pdx-compact-skill-bar">
          <div class="pdx-csb-top">
            <span class="pdx-csb-name">
              <img src="${getMainSkillIconPath(stats.main_skill)}" class="pdx-csb-ico" alt="" />
              <strong>${stats.main_skill}</strong>
            </span>
            <span class="pokedex-skill-scaling-badge">${skill.scalingText}</span>
          </div>
          <p class="pokedex-skill-desc pdx-compact-desc">${skill.description}</p>
        </div>

        <div class="pdx-compact-evo-bar">
          <div class="pdx-evo-inline-chain">
            <span class="pdx-evo-lbl">Evo:</span>
            <span class="pokedex-evo-names-wrap">${evolvesFromHTML}</span>
            <span class="pokedex-evo-arrow">&rarr;</span>
            <strong class="pdx-evo-cur">${stats.name}</strong>
            <span class="pokedex-evo-arrow">&rarr;</span>
            <span class="pokedex-evo-names-wrap">${evolvesToHTML}</span>
          </div>
          <span class="pokedex-evo-stage-badge">${evoStageLabel}</span>
        </div>

        ${mewVersatileHtml}
      </div>

      <!-- COMPACT INGREDIENT UNLOCK POOL (3 SLOTS) -->
      <div class="pokedex-ing-pool-section pdx-ing-compact">
        <div class="pokedex-ing-slots-grid pdx-ing-slots-compact">
          <div class="pokedex-ing-slot-col">
            <div class="pokedex-slot-header">
              <span class="pokedex-slot-tag slot-a">Lv.1</span>
            </div>
            <div class="pokedex-slot-options">${renderIngOptions(lvl1List)}</div>
          </div>
          <div class="pokedex-ing-slot-col">
            <div class="pokedex-slot-header">
              <span class="pokedex-slot-tag slot-b">Lv.30</span>
            </div>
            <div class="pokedex-slot-options">${renderIngOptions(lvl30List)}</div>
          </div>
          <div class="pokedex-ing-slot-col">
            <div class="pokedex-slot-header">
              <span class="pokedex-slot-tag slot-c">Lv.60</span>
            </div>
            <div class="pokedex-slot-options">${renderIngOptions(lvl60List)}</div>
          </div>
        </div>
      </div>

    </div>
  `;
}

// ============================================================================
// MAIN POKÉDEX TAB CONTROLLER
// ============================================================================

export function renderResearchAreasView() {
  const wrap = document.getElementById('pokedex-research-areas-view');
  if (!wrap) return;
  const areas = Object.values(RESEARCH_AREAS_DATA);
  const activeArea = RESEARCH_AREAS_DATA[pokedexFilterState.selectedArea] || areas[0];
  if (!activeArea) return;

  const fmt = n => Number(n || 0).toLocaleString();
  const expertKey = activeArea.name === 'Greengrass Isle'
    ? 'Greengrass Expert'
    : (activeArea.name === 'Cyan Beach' ? 'Cyan Expert' : null);
  const hasExpertRanks = !!(expertKey && EXPERT_SNORLAX_RANKS?.[expertKey]);
  const isExpertModeView = hasExpertRanks && pokedexFilterState.areaRankMode === 'expert';
  const activeRankList = isExpertModeView ? EXPERT_SNORLAX_RANKS[expertKey] : (activeArea.snorlaxRanks || []);
  const m20 = activeRankList[activeRankList.length - 1];

  const sleepSections = ['Dozing', 'Snoozing', 'Slumbering'].map(st => {
    const list = activeArea.spawnsBySleepType?.[st] || [];
    const cls = st === 'Dozing' ? 'sleep-dozing' : (st === 'Snoozing' ? 'sleep-snoozing' : 'sleep-slumbering');
    return `
      <div class="ra-sleep-group">
        <div class="ra-sleep-group-hdr">
          <span class="pokedex-sleep-pill ${cls}">${st}</span>
          <span class="ra-sleep-count">${list.length} Pok&eacute;mon</span>
        </div>
        <div class="ra-spawns-grid">
          ${list.map(sp => `
            <button type="button" class="ra-spawn-tile" onclick="window.filterPokedexBySpecies('${sp.name.replace(/'/g, "\\'")}')" title="Inspect ${sp.name} in Pokédex (${(sp.stars || []).join(', ')} Star)">
              <img src="${sp.sprite}?v=${SPRITE_CACHE_V}" alt="${sp.name}" loading="lazy" onerror="this.onerror=null; this.src='assets/pokemon/default.png'"/>
              <span class="ra-spawn-name">${sp.name}</span>
              ${sp.stars && sp.stars.length > 0 ? `<span class="ra-spawn-stars">${sp.stars.length} styles</span>` : ''}
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');

  wrap.innerHTML = `
    <div class="ra-island-selector-strip">
      ${areas.map(a => `
        <button type="button" class="ra-island-tab-btn ${a.name === activeArea.name ? 'active' : ''}" data-ra-island="${a.name}">
          <img src="${a.art}" alt="${a.name}" class="ra-island-thumb" onerror="this.style.display='none'"/>
          <div class="ra-island-tab-meta">
            <strong>${a.name}</strong>
            <span>${a.unlockGoal === 0 ? 'Starter Island' : `${a.unlockGoal} Sleep Styles`} &bull; ${a.totalAvailablePokemon} mons</span>
          </div>
        </button>
      `).join('')}
    </div>

    <div class="ra-hero-card">
      <img src="${activeArea.art}" alt="${activeArea.name}" class="ra-hero-art" onerror="this.style.display='none'"/>
      <div class="ra-hero-info">
        <div class="ra-hero-title-row">
          <h3>${activeArea.name}</h3>
          <span class="ra-unlock-pill">${activeArea.unlockGoal === 0 ? 'Unlocked at Start' : `Unlock: ${activeArea.unlockGoal} Sleep Styles`}</span>
          ${m20 ? `<span class="ra-m20-pill">Master 20: ${fmt(m20.strength)} Str</span>` : ''}
        </div>
        <div class="ra-hero-berries">
          <span class="ra-meta-label">Favored Berries:</span>
          ${activeArea.isRandomBerries
            ? `<span class="ra-random-berry-note">3 Random Berries rolled weekly</span>`
            : (activeArea.favoriteBerries || []).map(b => `
                <span class="ra-berry-chip">
                  <img src="assets/berries/${slugify(b)}.png" alt="${b}" onerror="this.style.display='none'"/>
                  <span>${b}</span>
                </span>
              `).join('')
          }
          <span class="ra-total-spawns-chip">${activeArea.totalAvailablePokemon} Available Pok&eacute;mon</span>
        </div>
      </div>
    </div>

    <div class="ra-content-layout">
      <div class="ra-ranks-card card">
        <div class="ra-card-hdr">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; width:100%;">
            <div>
              <h4>${isExpertModeView ? `${expertKey} ` : ''}Snorlax Rank Strength Thresholds (Basic 1 &ndash; Master 20)</h4>
              <span class="ra-card-sub">35 Ranks &bull; Weekly Strength targets${isExpertModeView ? ' (Official Expert Mode)' : ''}</span>
            </div>
            ${hasExpertRanks ? `
              <div class="toggle-group mini-toggles">
                <button type="button" class="toggle-btn ${!isExpertModeView ? 'active' : ''}" data-ra-rankmode="standard">Standard</button>
                <button type="button" class="toggle-btn ${isExpertModeView ? 'active' : ''}" data-ra-rankmode="expert">Expert Mode</button>
              </div>
            ` : ''}
          </div>
        </div>
        <div class="ra-ranks-grid">
          ${activeRankList.map(r => {
            const tier = r.rank.split(' ')[0].toLowerCase();
            const rIcon = getSnorlaxRankIconPath(r.rank);
            return `
              <div class="ra-rank-cell tier-${tier}" title="${r.rank}: ${fmt(r.strength)} Strength (${r.newStylesCount} styles unlocked${r.sampleMons?.length ? ': ' + r.sampleMons.join(', ') : ''})">
                <div class="ra-rank-top">
                  <strong class="ra-rank-name"><img src="${rIcon}" class="ra-rank-icon" alt="" onerror="this.style.display='none'"/>${r.rank}</strong>
                  ${r.newStylesCount > 0 ? `<span class="ra-rank-styles">+${r.newStylesCount}</span>` : ''}
                </div>
                <div class="ra-rank-str"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="opt-inline-str-icon" alt=""/>${fmt(r.strength)}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="ra-spawns-card card">
        <div class="ra-card-hdr">
          <h4>Available Pok&eacute;mon on ${activeArea.name}</h4>
          <span class="ra-card-sub">Click any Pok&eacute;mon to view full stats in Pok&eacute;dex</span>
        </div>
        ${sleepSections}
      </div>
    </div>
  `;

  wrap.querySelectorAll('[data-ra-island]').forEach(btn => {
    btn.addEventListener('click', () => {
      pokedexFilterState.selectedArea = btn.dataset.raIsland;
      pokedexFilterState.areaRankMode = 'standard';
      renderResearchAreasView();
    });
  });

  wrap.querySelectorAll('[data-ra-rankmode]').forEach(btn => {
    btn.addEventListener('click', () => {
      pokedexFilterState.areaRankMode = btn.dataset.raRankmode === 'expert' ? 'expert' : 'standard';
      renderResearchAreasView();
    });
  });
}

export function renderPokedexTab() {
  const speciesView = document.getElementById('pokedex-species-view');
  const areasView = document.getElementById('pokedex-research-areas-view');
  const chartsView = document.getElementById('pokedex-charts-view');
  const isAreas = pokedexFilterState.view === 'areas';
  const isCharts = pokedexFilterState.view === 'charts';
  if (speciesView) speciesView.style.display = (isAreas || isCharts) ? 'none' : '';
  if (areasView) areasView.style.display = isAreas ? '' : 'none';
  if (chartsView) chartsView.style.display = isCharts ? '' : 'none';
  document.querySelectorAll('#pokedex-subview-toggle button').forEach(b => {
    b.classList.toggle('active', b.dataset.pdxView === pokedexFilterState.view);
  });
  if (isAreas) {
    renderResearchAreasView();
    return;
  }
  if (isCharts) {
    renderChartsView();
    return;
  }

  const container = document.getElementById('pokedex-species-grid');
  if (!container) return;

  // 1. Audit entire database and update status counters
  const auditReport = auditEntireDatabase();
  const statTotalEl = document.getElementById('pokedex-stat-total');
  const statVerifiedEl = document.getElementById('pokedex-stat-verified');
  const statIssuesEl = document.getElementById('pokedex-stat-issues');
  const auditPillEl = document.getElementById('pokedex-audit-pill');

  if (statTotalEl) statTotalEl.textContent = auditReport.total;
  if (statVerifiedEl) statVerifiedEl.textContent = auditReport.verified;
  if (statIssuesEl) statIssuesEl.textContent = auditReport.incomplete;

  if (auditPillEl) {
    if (auditReport.incomplete === 0) {
      auditPillEl.className = 'pokedex-audit-pill-badge complete';
      auditPillEl.textContent = '100% Verified Database';
    } else {
      auditPillEl.className = 'pokedex-audit-pill-badge warning';
      auditPillEl.textContent = `${auditReport.incomplete} Incomplete Pools`;
    }
  }

  // 2. Filter & Sort species
  const allSpeciesKeys = Object.keys(POKEMON_BASE_STATS);
  const q = pokedexFilterState.search.trim().toLowerCase();
  const cleanQ = q.replace(/^#/, '');

  let filteredKeys = allSpeciesKeys.filter(k => {
    const stats = POKEMON_BASE_STATS[k];
    if (!stats) return false;

    // Search query filter (Species name, National Dex #, or key)
    if (q) {
      const name = (stats.name || '').toLowerCase();
      const speciesField = (stats.species || '').toLowerCase();
      const dexStr = String(stats.dex || stats.id || '');
      const paddedDex = dexStr.padStart(3, '0');
      const matchesSearch = name.includes(q) || speciesField.includes(q) || dexStr.includes(cleanQ) || paddedDex.includes(cleanQ) || k.toLowerCase().includes(q);
      if (!matchesSearch) return false;
    }

    // Specialty filter
    if (pokedexFilterState.specialty !== 'ALL') {
      if (stats.specialty !== pokedexFilterState.specialty) return false;
    }

    // Sleep type filter
    if (pokedexFilterState.sleepType !== 'ALL') {
      if (stats.sleep_type !== pokedexFilterState.sleepType) return false;
    }

    // Elemental Type filter
    if (pokedexFilterState.type !== 'ALL') {
      const bType = BERRY_TO_TYPE[stats.berry] || '';
      if (bType.toLowerCase() !== pokedexFilterState.type.toLowerCase()) return false;
    }

    // Native Berry filter
    if (pokedexFilterState.berry && pokedexFilterState.berry !== 'ALL') {
      if ((stats.berry || '').toLowerCase() !== pokedexFilterState.berry.toLowerCase()) return false;
    }

    // Ingredient filter (matches any Lv.1 / Lv.30 / Lv.60 pool slot)
    if (pokedexFilterState.ingredient && pokedexFilterState.ingredient !== 'ALL') {
      const targetIng = pokedexFilterState.ingredient.toLowerCase();
      const pools = [
        ...(stats.ingredients?.lvl1 || []),
        ...(stats.ingredients?.lvl30 || []),
        ...(stats.ingredients?.lvl60 || [])
      ];
      if (!pools.some(i => i && (i.name || '').toLowerCase() === targetIng)) return false;
    }

    // Main Skill filter
    if (pokedexFilterState.mainSkill && pokedexFilterState.mainSkill !== 'ALL') {
      const targetSkill = pokedexFilterState.mainSkill.toLowerCase();
      const monSkill = (stats.main_skill || '').toLowerCase();
      if (!monSkill.startsWith(targetSkill) && !monSkill.includes(targetSkill)) return false;
    }

    // Island / Research Area filter
    if (pokedexFilterState.island && pokedexFilterState.island !== 'ALL') {
      const islands = getPokemonIslands(k) || getPokemonIslands(stats.name);
      if (!islands.includes(pokedexFilterState.island)) return false;
    }

    // Evolution Stage filter (final vs pre-evolutions)
    if (pokedexFilterState.stage && pokedexFilterState.stage !== 'ALL') {
      const isPreEvo = getRemainingEvolutions(stats.name) > 0 || (typeof stats.stage_to_final === 'number' && stats.stage_to_final > 0);
      if (pokedexFilterState.stage === 'final' && isPreEvo) return false;
      if (pokedexFilterState.stage === 'pre' && !isPreEvo) return false;
    }

    // Audit Incomplete Only filter
    if (pokedexFilterState.auditOnly) {
      const audit = auditSpecies(k, stats);
      if (audit.isComplete) return false;
    }

    return true;
  });

  // Sort filtered keys
  filteredKeys.sort((aKey, bKey) => {
    const a = POKEMON_BASE_STATS[aKey];
    const b = POKEMON_BASE_STATS[bKey];
    const aDex = parseDexSortVal(a.dex || a.id || 0);
    const bDex = parseDexSortVal(b.dex || b.id || 0);

    switch (pokedexFilterState.sort) {
      case 'dex-desc':
        return bDex - aDex;
      case 'name-asc':
        return (a.name || '').localeCompare(b.name || '');
      case 'name-desc':
        return (b.name || '').localeCompare(a.name || '');
      case 'freq-asc':
        return (a.base_freq_s || 99999) - (b.base_freq_s || 99999);
      case 'freq-desc':
        return (b.base_freq_s || 0) - (a.base_freq_s || 0);
      case 'inventory-desc':
        return (b.base_inventory || 0) - (a.base_inventory || 0);
      case 'ingrate-desc':
        return (b.base_ing_rate || 0) - (a.base_ing_rate || 0);
      case 'skillrate-desc':
        return (b.base_skill_rate || 0) - (a.base_skill_rate || 0);
      case 'dex-asc':
      default:
        return aDex - bDex;
    }
  });

  // 3. Update Results Count
  const countEl = document.getElementById('pokedex-results-count');
  if (countEl) {
    if (filteredKeys.length === allSpeciesKeys.length) {
      countEl.textContent = `Showing all ${allSpeciesKeys.length} configured species`;
    } else {
      countEl.textContent = `Showing ${filteredKeys.length} of ${allSpeciesKeys.length} species`;
    }
  }

  // 4. Render Cards
  if (filteredKeys.length === 0) {
    container.innerHTML = `
      <div class="pokedex-empty-state">
        <h4 style="margin:0 0 6px 0; color:#334155; font-size:1.1rem;">No Pokémon Match Your Filters</h4>
        <p style="margin:0 0 16px 0; color:#64748b; font-size:0.88rem;">Try clearing your search query or broadening your specialty and elemental type filters.</p>
        <button type="button" class="primary-btn" onclick="window.resetPokedexFilters()" style="padding:8px 18px;">${renderIcon('refreshCw', { size: 14, className: 'inline mr-1' })} Reset All Filters</button>
      </div>
    `;
    return;
  }

  const html = filteredKeys.map(k => renderSpeciesAuditCard(k, POKEMON_BASE_STATS[k])).join('');
  container.innerHTML = html;
}

// ============================================================================
// EVENT LISTENERS & SETUP
// ============================================================================

export function filterPokedexBySpecies(speciesName) {
  pokedexFilterState.view = 'pokedex';
  const searchInput = document.getElementById('pokedex-search-input');
  const clearBtn = document.getElementById('pokedex-search-clear');
  if (searchInput) {
    searchInput.value = speciesName;
    if (clearBtn) clearBtn.style.display = 'block';
  }
  pokedexFilterState.search = speciesName;
  pokedexFilterState.island = 'ALL';
  pokedexFilterState.stage = 'ALL';
  pokedexFilterState.specialty = 'ALL';
  pokedexFilterState.type = 'ALL';
  pokedexFilterState.sleepType = 'ALL';
  pokedexFilterState.auditOnly = false;
  const islSel = document.getElementById('pokedex-island-select');
  const stgSel = document.getElementById('pokedex-stage-select');
  if (islSel) islSel.value = 'ALL';
  if (stgSel) stgSel.value = 'ALL';

  // Sync UI pill states
  syncPillStates();
  renderPokedexTab();

  // Scroll to top of Pokédex tab smoothly
  const tabEl = document.getElementById('pokedex-tab');
  if (tabEl) {
    tabEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export function resetPokedexFilters() {
  pokedexFilterState = {
    view: pokedexFilterState.view || 'pokedex',
    selectedArea: pokedexFilterState.selectedArea || 'Greengrass Isle',
    areaRankMode: pokedexFilterState.areaRankMode || 'standard',
    search: '',
    island: 'ALL',
    stage: 'ALL',
    specialty: 'ALL',
    type: 'ALL',
    berry: 'ALL',
    ingredient: 'ALL',
    mainSkill: 'ALL',
    sleepType: 'ALL',
    sort: 'dex-asc',
    auditOnly: false
  };

  const searchInput = document.getElementById('pokedex-search-input');
  const clearBtn = document.getElementById('pokedex-search-clear');
  if (searchInput) searchInput.value = '';
  if (clearBtn) clearBtn.style.display = 'none';

  syncPillStates();
  renderPokedexTab();
}

function syncPillStates() {
  document.querySelectorAll('#pokedex-specialty-pills .pokedex-filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.specialty === pokedexFilterState.specialty);
  });
  document.querySelectorAll('#pokedex-sleep-pills .pokedex-filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.sleep === pokedexFilterState.sleepType);
  });
  document.querySelectorAll('#pokedex-stage-pills .pokedex-filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.stage === pokedexFilterState.stage);
  });
  document.querySelectorAll('#pokedex-sort-pills .pokedex-filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.sort === pokedexFilterState.sort);
  });
  document.querySelectorAll('#pokedex-island-pills .pokedex-island-filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.island === pokedexFilterState.island);
  });
  document.querySelectorAll('#pokedex-berry-pills .pokedex-berry-filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.berry === pokedexFilterState.berry);
  });
  document.querySelectorAll('#pokedex-ing-pills .pdx-fm-ing-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.ing === pokedexFilterState.ingredient);
  });
  document.querySelectorAll('#pokedex-skill-pills .pdx-fm-skill-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.skill === pokedexFilterState.mainSkill);
  });

  const modalFilterCount = ['stage', 'sleepType', 'island', 'berry', 'ingredient', 'mainSkill']
    .filter(k => pokedexFilterState[k] && pokedexFilterState[k] !== 'ALL').length;
  const totalActiveCount = modalFilterCount
    + (pokedexFilterState.specialty && pokedexFilterState.specialty !== 'ALL' ? 1 : 0)
    + ((pokedexFilterState.search || '').trim() ? 1 : 0);

  const filterModalBtn = document.getElementById('pokedex-filter-modal-btn');
  if (filterModalBtn) {
    filterModalBtn.textContent = modalFilterCount > 0 ? `Filter Species (${modalFilterCount})` : 'Filter Species';
    filterModalBtn.classList.toggle('active', modalFilterCount > 0);
  }
  const resetBtn = document.getElementById('pokedex-reset-filters-btn');
  if (resetBtn) {
    resetBtn.style.display = totalActiveCount > 0 ? 'inline-flex' : 'none';
  }
}

export function exportSpeciesJson() {
  try {
    const jsonStr = JSON.stringify(POKEMON_BASE_STATS, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pokemon_sleep_species_pokedex_${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error('Failed to export species JSON:', err);
    alert('Failed to export species JSON: ' + err.message);
  }
}

export function initPokedexTab() {
  const container = document.getElementById('pokedex-tab');
  if (!container) return;

  // Fixed Evaluator Handoff: switch tab FIRST so Evaluator initializes, then load exact species & sprite
  window.evaluatePokedexSpecies = function(speciesName) {
    if (!speciesName) return;
    if (typeof window.switchTab === 'function') {
      window.switchTab('evaluator-tab');
    }
    if (typeof window.loadCandidateIntoEvaluator === 'function') {
      window.loadCandidateIntoEvaluator({ Pokemon: speciesName, Nickname: speciesName, Level: 30, Nature: 'Hardy' });
    }
  };

  window.openPokedexFilterModal = function() {
    const m = document.getElementById('pokedex-filter-modal');
    if (m) m.style.display = 'flex';
  };
  window.closePokedexFilterModal = function() {
    const m = document.getElementById('pokedex-filter-modal');
    if (m) m.style.display = 'none';
  };

  const filterModalBtn = document.getElementById('pokedex-filter-modal-btn');
  if (filterModalBtn && !filterModalBtn._bound) {
    filterModalBtn._bound = true;
    filterModalBtn.addEventListener('click', () => window.openPokedexFilterModal());
  }

  // 1. Build Ingredient Icon Grid inside #pokedex-filter-modal
  const ingBar = document.getElementById('pokedex-ing-pills');
  if (ingBar) {
    ingBar.innerHTML = PDX_INGREDIENTS.map(ing => {
      const slug = slugify(ing);
      return `
        <button type="button" class="pdx-fm-ing-btn" data-ing="${ing}" title="${ing}">
          <img src="assets/ingredients/${slug}.png" alt="${ing}" onerror="this.src='assets/items/apple.png'" />
        </button>
      `;
    }).join('');
    ingBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.pdx-fm-ing-btn');
      if (!btn) return;
      const val = btn.dataset.ing;
      pokedexFilterState.ingredient = (pokedexFilterState.ingredient === val) ? 'ALL' : val;
      syncPillStates();
      renderPokedexTab();
    });
  }

  // 1B. Build Categorized Main Skill Icon Pills inside #pokedex-filter-modal
  const skillBar = document.getElementById('pokedex-skill-pills');
  if (skillBar) {
    skillBar.innerHTML = PDX_SKILL_GROUPS.map(grp => `
      <div class="pdx-fm-skill-group">
        <div class="pdx-fm-subhdr">${grp.title}</div>
        <div class="pdx-fm-skill-row">
          ${grp.skills.map(sk => `
            <button type="button" class="pdx-fm-skill-btn" data-skill="${sk}" title="${sk}">
              <img src="${getMainSkillIconPath(sk)}" alt="" onerror="this.style.display='none'" />
              <span>${sk}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `).join('');
    skillBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.pdx-fm-skill-btn');
      if (!btn) return;
      const val = btn.dataset.skill;
      pokedexFilterState.mainSkill = (pokedexFilterState.mainSkill === val) ? 'ALL' : val;
      syncPillStates();
      renderPokedexTab();
    });
  }

  // 1A. Build Research Area Pills Bar (Full Names + Island Artwork)
  const islandBar = document.getElementById('pokedex-island-pills');
  if (islandBar) {
    let islHtml = `<button type="button" class="pokedex-island-filter-pill active" data-island="ALL">All Areas</button>`;
    Object.values(RESEARCH_AREAS_DATA).forEach(a => {
      islHtml += `
        <button type="button" class="pokedex-island-filter-pill" data-island="${a.name}" title="${a.name} (${a.totalAvailablePokemon} Pokémon)">
          <img src="${a.art}" alt="" onerror="this.style.display='none'"/>
          <span>${a.name}</span>
        </button>
      `;
    });
    islandBar.innerHTML = islHtml;
    islandBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.pokedex-island-filter-pill');
      if (!btn) return;
      pokedexFilterState.island = btn.dataset.island || 'ALL';
      syncPillStates();
      renderPokedexTab();
    });
  }

  // 1B. Build Separate Elemental Type Pills Bar (Non-Scrolling Wrap)
  const typeBar = document.getElementById('pokedex-type-pills');
  if (typeBar) {
    let typeHtml = `<button type="button" class="pokedex-type-pill active" data-type="ALL"><span>All Types</span></button>`;
    TYPE_LIST.forEach(typeName => {
      const color = POKEMON_TYPES[typeName] || '#64748b';
      typeHtml += `
        <button type="button" class="pokedex-type-pill pokedex-single-icon-pill" data-type="${typeName}" style="--pill-color:${color};" title="${typeName} Type">
          <img src="assets/icons/120px-${typeName}_icon_Sleep.png" class="pokedex-type-icon" alt="${typeName}" onerror="this.style.display='none'" />
        </button>
      `;
    });
    typeBar.innerHTML = typeHtml;
    typeBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.pokedex-type-pill');
      if (!btn) return;
      pokedexFilterState.type = btn.dataset.type || 'ALL';
      syncPillStates();
      renderPokedexTab();
    });
  }

  // 1C. Build Separate Native Berry Pills Bar (Non-Scrolling Wrap)
  const berryBar = document.getElementById('pokedex-berry-pills');
  if (berryBar) {
    let berryHtml = `<button type="button" class="pokedex-berry-filter-pill active" data-berry="ALL"><span>All Berries</span></button>`;
    TYPE_LIST.forEach(typeName => {
      const berryName = TYPE_TO_BERRY[typeName];
      const berrySlug = slugify(berryName || 'sitrus');
      const color = POKEMON_TYPES[typeName] || '#64748b';
      berryHtml += `
        <button type="button" class="pokedex-berry-filter-pill pokedex-single-icon-pill" data-berry="${berryName}" style="--pill-color:${color};" title="${berryName} Berry (${typeName})">
          <img src="assets/berries/${berrySlug}.png" alt="${berryName}" onerror="this.onerror=null; this.src='assets/items/${berrySlug}berry.png'" />
        </button>
      `;
    });
    berryBar.innerHTML = berryHtml;
    berryBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.pokedex-berry-filter-pill');
      if (!btn) return;
      pokedexFilterState.berry = btn.dataset.berry || 'ALL';
      syncPillStates();
      renderPokedexTab();
    });
  }

  // 2. Search Input Listener
  const searchInput = document.getElementById('pokedex-search-input');
  const clearBtn = document.getElementById('pokedex-search-clear');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      pokedexFilterState.search = e.target.value;
      if (clearBtn) {
        clearBtn.style.display = e.target.value.trim() ? 'inline-flex' : 'none';
      }
      syncPillStates();
      renderPokedexTab();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      clearBtn.style.display = 'none';
      pokedexFilterState.search = '';
      syncPillStates();
      renderPokedexTab();
    });
  }

  // 3. Subview, Stage & Sort Pill Listeners
  const subviewToggle = document.getElementById('pokedex-subview-toggle');
  if (subviewToggle) {
    subviewToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-pdx-view]');
      if (!btn) return;
      pokedexFilterState.view = btn.dataset.pdxView || 'pokedex';
      renderPokedexTab();
    });
  }

  const stageGroup = document.getElementById('pokedex-stage-pills');
  if (stageGroup) {
    stageGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.pokedex-filter-pill');
      if (!btn) return;
      pokedexFilterState.stage = btn.dataset.stage || 'ALL';
      syncPillStates();
      renderPokedexTab();
    });
  }

  const sortGroup = document.getElementById('pokedex-sort-pills');
  if (sortGroup) {
    sortGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.pokedex-filter-pill');
      if (!btn) return;
      pokedexFilterState.sort = btn.dataset.sort || 'dex-asc';
      syncPillStates();
      renderPokedexTab();
    });
  }

  // 4. Specialty Pills Listener
  const specGroup = document.getElementById('pokedex-specialty-pills');
  if (specGroup) {
    specGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.pokedex-filter-pill');
      if (!btn) return;
      pokedexFilterState.specialty = btn.dataset.specialty;
      syncPillStates();
      renderPokedexTab();
    });
  }

  // 5. Sleep Type Pills Listener
  const sleepGroup = document.getElementById('pokedex-sleep-pills');
  if (sleepGroup) {
    sleepGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.pokedex-filter-pill');
      if (!btn) return;
      pokedexFilterState.sleepType = btn.dataset.sleep;
      syncPillStates();
      renderPokedexTab();
    });
  }

  // 6. Reset Filters Button
  const resetBtn = document.getElementById('pokedex-reset-filters-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      resetPokedexFilters();
    });
  }

  // 7. Export JSON Button
  const exportBtn = document.getElementById('pokedex-export-json-btn');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      exportSpeciesJson();
    });
  }

  // 8. Incomplete Only Filter Toggle Card click
  const issuesCard = document.getElementById('pokedex-stat-card-issues');
  if (issuesCard) {
    issuesCard.addEventListener('click', () => {
      pokedexFilterState.auditOnly = !pokedexFilterState.auditOnly;
      issuesCard.classList.toggle('filter-active', pokedexFilterState.auditOnly);
      renderPokedexTab();
    });
  }

  // Expose global helpers
  if (typeof window !== 'undefined') {
    window.filterPokedexBySpecies = filterPokedexBySpecies;
    window.resetPokedexFilters = resetPokedexFilters;
    window.exportSpeciesJson = exportSpeciesJson;
    window.renderPokedexTab = renderPokedexTab;
  }
}
