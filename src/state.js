import { calcProduction } from "./calculator.js?v=6";
import { getPokemonStats } from "./pokemonData.js?v=6";
// ============================================================================
// src/state.js
// 1. EVOLUTION FAMILY LOOKUP DICTIONARY & CONFIG
// ============================================================================

export const EVOLUTION_FAMILY_MAP = {
  // Gen 1
  "bulbasaur": "bulbasaur_family", "ivysaur": "bulbasaur_family", "venusaur": "bulbasaur_family",
  "charmander": "charmander_family", "charmeleon": "charmander_family", "charizard": "charmander_family",
  "squirtle": "squirtle_family", "wartortle": "squirtle_family", "blastoise": "squirtle_family",
  "caterpie": "caterpie_family", "metapod": "caterpie_family", "butterfree": "caterpie_family",
  "rattata": "rattata_family", "raticate": "rattata_family",
  "ekans": "ekans_family", "arbok": "ekans_family",
  "pichu": "pikachu_family", "pikachu": "pikachu_family", "raichu": "pikachu_family",
  "sandshrew": "sandshrew_family", "sandslash": "sandshrew_family",
  "cleffa": "clefairy_family", "clefairy": "clefairy_family", "clefable": "clefairy_family",
  "vulpix": "vulpix_family", "ninetales": "vulpix_family",
  "igglybuff": "jigglypuff_family", "jigglypuff": "jigglypuff_family", "wigglytuff": "jigglypuff_family",
  "diglett": "diglett_family", "dugtrio": "diglett_family",
  "meowth": "meowth_family", "persian": "meowth_family",
  "psyduck": "psyduck_family", "golduck": "psyduck_family",
  "mankey": "mankey_family", "primeape": "mankey_family", "annihilape": "mankey_family",
  "growlithe": "growlithe_family", "arcanine": "growlithe_family",
  "bellsprout": "bellsprout_family", "weepinbell": "bellsprout_family", "victreebel": "bellsprout_family",
  "geodude": "geodude_family", "graveler": "geodude_family", "golem": "geodude_family",
  "slowpoke": "slowpoke_family", "slowbro": "slowpoke_family", "slowking": "slowpoke_family",
  "magnemite": "magnemite_family", "magneton": "magnemite_family", "magnezone": "magnemite_family",
  "farfetchd": "farfetchd_family",
  "doduo": "doduo_family", "dodrio": "doduo_family",
  "gastly": "gastly_family", "haunter": "gastly_family", "gengar": "gastly_family",
  "onix": "onix_family", "steelix": "onix_family",
  "cubone": "cubone_family", "marowak": "cubone_family",
  "happiny": "chansey_family", "chansey": "chansey_family", "blissey": "chansey_family",
  "kangaskhan": "kangaskhan_family",
  "mimejr": "mr_mime_family", "mrmime": "mr_mime_family",
  "pinsir": "pinsir_family",
  "ditto": "ditto_family",
  "eevee": "eevee_family", "vaporeon": "eevee_family", "jolteon": "eevee_family", "flareon": "eevee_family", 
  "espeon": "eevee_family", "umbreon": "eevee_family", "leafeon": "eevee_family", "glaceon": "eevee_family", "sylveon": "eevee_family",
  "dratini": "dratini_family", "dragonair": "dratini_family", "dragonite": "dratini_family",
  "mew": "mew_family",
  "mewtwo": "mewtwo_family",

  // Gen 2
  "chikorita": "chikorita_family", "bayleef": "chikorita_family", "meganium": "chikorita_family",
  "cyndaquil": "cyndaquil_family", "quilava": "cyndaquil_family", "typhlosion": "cyndaquil_family",
  "totodile": "totodile_family", "croconaw": "totodile_family", "feraligatr": "totodile_family",
  "togepi": "togepi_family", "togetic": "togepi_family", "togekiss": "togepi_family",
  "natu": "natu_family", "xatu": "natu_family",
  "mareep": "mareep_family", "flaaffy": "mareep_family", "ampharos": "mareep_family",
  "bonsly": "sudowoodo_family", "sudowoodo": "sudowoodo_family",
  "wooper": "wooper_family", "quagsire": "wooper_family", "clodsire": "wooper_family",
  "murkrow": "murkrow_family", "honchkrow": "murkrow_family",
  "misdreavus": "misdreavus_family", "mismagius": "misdreavus_family",
  "wobbuffet": "wobbuffet_family", "wynaut": "wobbuffet_family",
  "shuckle": "shuckle_family",
  "heracross": "heracross_family",
  "sneasel": "sneasel_family", "weavile": "sneasel_family",
  "delibird": "delibird_family",
  "houndour": "houndour_family", "houndoom": "houndour_family",
  "raikou": "raikou_family", "entei": "entei_family", "suicune": "suicune_family",
  "larvitar": "larvitar_family", "pupitar": "larvitar_family", "tyranitar": "larvitar_family",

  // Gen 3
  "treecko": "treecko_family", "grovyle": "treecko_family", "sceptile": "treecko_family",
  "torchic": "torchic_family", "combusken": "torchic_family", "blaziken": "torchic_family",
  "mudkip": "mudkip_family", "marshtomp": "mudkip_family", "swampert": "mudkip_family",
  "ralts": "ralts_family", "kirlia": "ralts_family", "gardevoir": "ralts_family", "gallade": "ralts_family",
  "slakoth": "slakoth_family", "vigoroth": "slakoth_family", "slaking": "slakoth_family",
  "sableye": "sableye_family",
  "mawile": "mawile_family",
  "aron": "aron_family", "lairon": "aron_family", "aggron": "aron_family",
  "plusle": "plusle_family", "minun": "minun_family",
  "gulpin": "gulpin_family", "swalot": "gulpin_family",
  "trapinch": "trapinch_family", "vibrava": "trapinch_family", "flygon": "trapinch_family",
  "swablu": "swablu_family", "altaria": "swablu_family",
  "shuppet": "shuppet_family", "banette": "shuppet_family",
  "absol": "absol_family",
  "spheal": "spheal_family", "sealeo": "spheal_family", "walrein": "spheal_family",
  "bagon": "bagon_family", "shelgon": "bagon_family", "salamence": "bagon_family",
  "latias": "latias_family", "latios": "latios_family",

  // Gen 4
  "turtwig": "turtwig_family", "grotle": "turtwig_family", "torterra": "turtwig_family",
  "chimchar": "chimchar_family", "monferno": "chimchar_family", "infernape": "chimchar_family",
  "piplup": "piplup_family", "prinplup": "piplup_family", "empoleon": "piplup_family",
  "shinx": "shinx_family", "luxio": "shinx_family", "luxray": "shinx_family",
  "riolu": "lucario_family", "lucario": "lucario_family",
  "drifloon": "drifloon_family", "drifblim": "drifloon_family",
  "spiritomb": "spiritomb_family",
  "croagunk": "croagunk_family", "toxicroak": "croagunk_family",
  "snover": "snover_family", "abomasnow": "snover_family",
  "cresselia": "cresselia_family", "darkrai": "darkrai_family",

  // Gen 5+
  "munna": "munna_family", "musharna": "munna_family",
  "dwebble": "dwebble_family", "crustle": "dwebble_family",
  "foongus": "foongus_family", "amoonguss": "foongus_family",
  "rufflet": "rufflet_family", "braviary": "rufflet_family",
  "tyrunt": "tyrunt_family", "tyrantrum": "tyrunt_family",
  "hawlucha": "hawlucha_family",
  "dedenne": "dedenne_family",
  "pumpkaboo": "pumpkaboo_family", "gourgeist": "pumpkaboo_family",
  "noibat": "noibat_family", "noivern": "noibat_family",
  "grubbin": "grubbin_family", "charjabug": "grubbin_family", "vikavolt": "grubbin_family",
  "cutiefly": "cutiefly_family", "ribombee": "cutiefly_family",
  "stufful": "stufful_family", "bewear": "stufful_family",
  "comfey": "comfey_family",
  "togedemaru": "togedemaru_family",
  "mimikyu": "mimikyu_family",
  "drampa": "drampa_family", "cramorant": "cramorant_family",
  "toxel": "toxel_family", "toxtricity": "toxel_family",
  "sprigatito": "sprigatito_family", "floragato": "sprigatito_family", "meowscarada": "sprigatito_family",
  "fuecoco": "fuecoco_family", "crocalor": "fuecoco_family", "skeledirge": "fuecoco_family",
  "quaxly": "quaxly_family", "quaxwell": "quaxly_family", "quaquaval": "quaxly_family",
  "pawmi": "pawmi_family", "pawmo": "pawmi_family", "pawmot": "pawmi_family",
  "tinkatink": "tinkatink_family", "tinkatuff": "tinkatink_family", "tinkaton": "tinkatink_family",
  "cetoddle": "cetoddle_family", "cetitan": "cetoddle_family"
};

export const COST_TABLE = {
  50: { candy: 721, shards: 143660, index: 1.0 },
  60: { candy: 1581, shards: 515678, index: 2.2 },
  70: { candy: 2807, shards: 1656593, index: 5.5 }
};
export const TEAM_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

// ============================================================================
// 2. IN-MEMORY DRAFT & LOCALSTORAGE STATE MANAGER
// ============================================================================

export let activeAccount = localStorage.getItem('active_account') || 'main';

export function setAccount(accountName) {
  activeAccount = accountName;
  localStorage.setItem('active_account', accountName);
}

export function getAccountKey(baseKey) {
  let mappedBase = baseKey;
  if (baseKey === 'pkmn_sleep_roster') {
    mappedBase = 'pokemon_roster';
  }
  
  const accountKey = `${mappedBase}_${activeAccount}`;
  
  if (activeAccount === 'main' && !localStorage.getItem(accountKey)) {
    const legacyValue = localStorage.getItem(baseKey);
    if (legacyValue) {
      localStorage.setItem(accountKey, legacyValue);
    }
  }
  return accountKey;
}

export let draftCandyList = [];
export let isDraftDirty = false;

import { updateDraftStatusBanner, renderCandyBagTab } from './ui.js?v=6';

export function setIsDraftDirty(val) {
  isDraftDirty = val;
}

export function initInventoryState() {
  if (!localStorage.getItem(getAccountKey('candy_inventory'))) {
    localStorage.setItem(getAccountKey('candy_inventory'), JSON.stringify({
      current: typeof DEFAULT_CANDY_INVENTORY !== 'undefined' ? DEFAULT_CANDY_INVENTORY : [],
      history: [{ timestamp: new Date().toISOString(), action: "INITIAL_PHOTO_IMPORT", source: "Bag Import" }]
    }));
  }

  if (!localStorage.getItem(getAccountKey('item_inventory'))) {
    localStorage.setItem(getAccountKey('item_inventory'), JSON.stringify({
      current: typeof DEFAULT_ITEM_INVENTORY !== 'undefined' ? DEFAULT_ITEM_INVENTORY : {},
      history: [{ timestamp: new Date().toISOString(), action: "INITIAL_PHOTO_IMPORT", source: "Item Stash Import" }]
    }));
  }

  reloadDraftFromLocalStorage();
}

export function reloadDraftFromLocalStorage() {
  const store = JSON.parse(localStorage.getItem(getAccountKey('candy_inventory')) || '{"current":[]}');
  const baseList = typeof DEFAULT_CANDY_INVENTORY !== 'undefined' ? DEFAULT_CANDY_INVENTORY : [];
  draftCandyList = JSON.parse(JSON.stringify(store.current || baseList));
  isDraftDirty = false;
  updateDraftStatusBanner();
}

export function updateCandyCountDraft(familyId, newCount) {
  const item = draftCandyList.find(i => i.familyId === familyId);
  if (item) {
    item.count = Math.max(0, newCount);
    isDraftDirty = true;
    updateDraftStatusBanner();
  }
}

export function commitBagDraft() {
  const store = JSON.parse(localStorage.getItem(getAccountKey('candy_inventory')) || '{"current":[],"history":[]}');
  const oldList = store.current || [];
  const timestamp = new Date().toISOString();
  const logs = [];

  draftCandyList.forEach(newItem => {
    const oldItem = oldList.find(o => o.familyId === newItem.familyId);
    const oldQty = oldItem ? oldItem.count : 0;
    const diff = newItem.count - oldQty;

    if (diff !== 0) {
      logs.push({
        timestamp,
        familyId: newItem.familyId,
        species: newItem.species,
        change: diff,
        oldTotal: oldQty,
        newTotal: newItem.count,
        source: "Explicit User Save"
      });
    }
  });

  store.current = JSON.parse(JSON.stringify(draftCandyList));
  store.history = [...(store.history || []), ...logs];

  localStorage.setItem(getAccountKey('candy_inventory'), JSON.stringify(store));
  isDraftDirty = false;
  updateDraftStatusBanner();
  alert("✅ Bag changes saved successfully!");
  renderCandyBagTab();
}

export function discardBagDraft() {
  reloadDraftFromLocalStorage();
  renderCandyBagTab();
  alert("🔄 Temporary test edits discarded. Restored last saved inventory.");
}

export function exportDataJSFile() {
  const candyStore = JSON.parse(localStorage.getItem(getAccountKey('candy_inventory')) || '{"current":[]}');
  const list = candyStore.current || draftCandyList;
  const jsonStr = JSON.stringify(list, null, 2);

  const blob = new Blob([`const DEFAULT_CANDY_INVENTORY = ${jsonStr};`], { type: "application/javascript" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "candies.js?v=6";
  a.click();
  URL.revokeObjectURL(url);
}

export function getFamilyIdFromSpecies(speciesName) {
  if (!speciesName) return "default_family";
  const slug = speciesName.toLowerCase().replace(/[^a-z0-9]/g, '');
  return EVOLUTION_FAMILY_MAP[slug] || `${slug}_family`;
}

export function getEffectiveSpeciesCandy(familyId, pokemonType) {
  const fallbackList = typeof DEFAULT_CANDY_INVENTORY !== 'undefined' ? DEFAULT_CANDY_INVENTORY : [];
  const list = draftCandyList.length > 0 ? draftCandyList : fallbackList;
  const itemStore = JSON.parse(localStorage.getItem(getAccountKey('item_inventory')) || '{"current":{}}');
  const items = itemStore.current || (typeof DEFAULT_ITEM_INVENTORY !== 'undefined' ? DEFAULT_ITEM_INVENTORY : {});

  const speciesEntry = list.find(i => i.familyId === familyId);
  const directSpecies = speciesEntry ? speciesEntry.count : 0;

  const typeKey = (pokemonType || '').toLowerCase();
  const typeCandyObj = items.type_candies?.[typeKey];
  const typeReserves = typeCandyObj ? typeCandyObj.totalCandies : 0;

  const handyCandies = items.handy_candies || {};
  const universalReserves = (handyCandies.handy_candy_s?.totalCandies || 0) +
                            (handyCandies.handy_candy_m?.totalCandies || 0) +
                            (handyCandies.handy_candy_l?.totalCandies || 0);

  return {
    directSpecies,
    typeReserves,
    universalReserves,
    combinedDedicated: directSpecies + typeReserves,
    totalWithUniversal: directSpecies + typeReserves + universalReserves
  };
}

// Global UI / Filter States
export let globalData = [];
export function setGlobalData(data) { 
  globalData = data; 
  saveRoster();
}

export async function loadRoster() {
  let saved = null;
  try {
    const apiBase = (window.location.protocol === 'http:' || window.location.protocol === 'https:') ? '' : 'http://localhost:1997';
    const res = await fetch(`${apiBase}/api/roster?account=${activeAccount}`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.length > 0) {
        saved = JSON.stringify(data);
      }
    } else {
      console.error(`API returned ${res.status}, falling back to localStorage`);
    }
  } catch(e) {
    console.error('Server unreachable, falling back to localStorage:', e);
  }

  if (!saved || saved === '[]') {
    saved = localStorage.getItem(getAccountKey('pkmn_sleep_roster'));
    // Fallback to legacy un-suffixed key if active account is 'main' and suffixed key is empty
    if ((!saved || saved === '[]') && activeAccount === 'main') {
      saved = localStorage.getItem('pkmn_sleep_roster');
      if (saved && saved !== '[]') {
        console.log("Migrating legacy pkmn_sleep_roster to _main account");
      }
    }
  }

  // Fallback: Direct static JSON file fetch (for static hosts or offline caches)
  if (!saved || saved === '[]') {
    try {
      const staticFile = activeAccount === 'main' ? 'pokemonPersonalRoster.json' : `pokemonPersonalRoster_${activeAccount}.json`;
      const staticRes = await fetch(staticFile);
      if (staticRes.ok) {
        const data = await staticRes.json();
        if (data && data.length > 0) {
          saved = JSON.stringify(data);
          console.log(`Loaded ${data.length} pokemon from static fallback ${staticFile}`);
        }
      }
    } catch (err) {
      console.warn('Failed to load static roster file fallback:', err);
    }
  }

  if (saved && saved !== '[]') {
    try {
      globalData = JSON.parse(saved);
      
      // Migration: Ensure unique IDs, canonical names, and verify ingredient validity
      let requiresSave = false;
      globalData.forEach((mon, idx) => {
        if (!mon.id) {
          mon.id = 'mon_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).substr(2, 6);
          requiresSave = true;
        }
        const stats = getPokemonStats(mon.Pokemon);
        if (stats) {
          if (mon.Pokemon !== stats.name) {
            mon.Pokemon = stats.name;
            requiresSave = true;
          }
          if (!mon.Specialty) {
            mon.Specialty = stats.specialty;
            requiresSave = true;
          }
          if (!mon.Dex && stats.dex) {
            mon.Dex = stats.dex;
            requiresSave = true;
          }
          if (!mon['National Dex #'] && stats.dex) {
            mon['National Dex #'] = stats.dex;
            requiresSave = true;
          }

          const ingA = mon['Ingredient A'];
          const ingB = mon['Ingredient B'];
          const ingC = mon['Ingredient C'];
          
          if (ingB && !stats.ingredients.lvl30.some(i => i.name === ingB)) { mon['Ingredient B'] = ingA; requiresSave = true; }
          if (ingC && !stats.ingredients.lvl60.some(i => i.name === ingC)) { mon['Ingredient C'] = ingA; requiresSave = true; }
          
          // Subskill level migration (75 -> 70, 100 -> 80)
          const rawSub = mon['Subskills'];
          let parsedSub = [];
          if (rawSub) {
            try {
              parsedSub = JSON.parse(rawSub);
              let changed = false;
              parsedSub.forEach(sk => {
                if (parseInt(sk.level) === 75) { sk.level = 70; changed = true; }
                if (parseInt(sk.level) === 100) { sk.level = 80; changed = true; }
              });
              if (changed) { mon['Subskills'] = JSON.stringify(parsedSub); requiresSave = true; }
            } catch(e) {}
          }

          // Recalculate Yields to fix old duplicate amount bugs
          const lvl = parseInt(mon['Level']) || 30;
          const nature = mon['Nature'] || 'Hardy';
          const evos = parseInt(mon['Evolutions']) || 0;
          const seeds = parseInt(mon['Skill Seeds']) || 0;
          const res = calcProduction(stats.name, lvl, nature, parsedSub, mon['Ingredient B'], mon['Ingredient C'], evos, seeds, getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings());
          
          if (res && !res.error && res.slotYields) {
            const newA = res.slotYields[0] ? parseFloat(res.slotYields[0].amount.toFixed(2)) : 0;
            const newB = res.slotYields[1] ? parseFloat(res.slotYields[1].amount.toFixed(2)) : 0;
            const newC = res.slotYields[2] ? parseFloat(res.slotYields[2].amount.toFixed(2)) : 0;
            
            if (mon['Amount A'] !== newA || mon['Amount B'] !== newB || mon['Amount C'] !== newC) {
              mon['Amount A'] = newA;
              mon['Amount B'] = newB;
              mon['Amount C'] = newC;
              requiresSave = true;
            }
          }
        }
      });
      if (!globalData.some(m => (m.Pokemon || '').toLowerCase() === 'mismagius')) {
        globalData.push({
          id: 'mon_mismagius_default_' + Date.now(),
          Pokemon: 'Mismagius',
          Nickname: 'Sorceress',
          Level: 50,
          Nature: 'Sassy',
          Evolutions: 1,
          'Skill Seeds': 0,
          'Ingredient A': 'Soft Potato',
          'Ingredient B': 'Rousing Coffee',
          'Ingredient C': 'Soft Potato',
          Subskills: JSON.stringify([
            { level: 10, name: 'Skill Trigger M' },
            { level: 25, name: 'Helping Speed M' },
            { level: 50, name: 'Skill Trigger S' },
            { level: 70, name: 'Helping Bonus' },
            { level: 80, name: 'Inventory Up L' }
          ]),
          Status: 'Current',
          Specialty: 'Skills',
          Dex: 429,
          'National Dex #': 429,
          'Amount A': 14.8,
          'Amount B': 29.6,
          'Amount C': 59.2
        });
        requiresSave = true;
      }
      if (requiresSave) {
        saveRoster();
      }
    } catch (e) {
      console.error("Failed to parse saved roster", e);
      globalData = [];
    }
  } else {
    globalData = [];
  }
}

export async function saveRoster() {
  const dataStr = JSON.stringify(globalData);
  localStorage.setItem(getAccountKey('pkmn_sleep_roster'), dataStr);
  try {
    const apiBase = (window.location.protocol === 'http:' || window.location.protocol === 'https:') ? '' : 'http://localhost:1997';
    await fetch(`${apiBase}/api/roster?account=${activeAccount}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: dataStr
    });
  } catch(e) {
    console.error('Failed to save to server API:', e);
  }
}

export async function clearRoster() {
  globalData = [];
  localStorage.removeItem(getAccountKey('pkmn_sleep_roster'));
  try {
    const apiBase = (window.location.protocol === 'http:' || window.location.protocol === 'https:') ? '' : 'http://localhost:1997';
    await fetch(`${apiBase}/api/roster?account=${activeAccount}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '[]'
    });
  } catch(e) {}
}

export let activeHighlights = new Set();
export function clearActiveHighlights() { activeHighlights.clear(); }
export function toggleActiveHighlight(ingName) {
  if (activeHighlights.has(ingName)) {
    activeHighlights.delete(ingName);
  } else {
    activeHighlights.add(ingName);
  }
}

export let currentView = 'table';
export function toggleCurrentView() {
  currentView = currentView === 'table' ? 'track' : 'table';
}

export let sortColumn = 'totalStr';
export let sortDirection = 'desc';
export function setSortColumn(col) { sortColumn = col; }
export function setSortDirection(dir) { sortDirection = dir; }
export function toggleSortDirection() { sortDirection = sortDirection === 'asc' ? 'desc' : 'asc'; }

export let activeModalSlot = 1;
export function setActiveModalSlot(slot) { activeModalSlot = slot; }

// ============================================================================
// 2. ISLAND DATABASE & FAVORITE BERRIES
// ============================================================================
export const ISLAND_DB = {
  "Greengrass Isle": { type: "custom", defaultBerries: [] },
  "Cyan Beach": { type: "fixed", berries: ["Oran", "Pecha", "Pamtre"] },
  "Taupe Hollow": { type: "fixed", berries: ["Figy", "Leppa", "Sitrus"] },
  "Snowdrop Tundra": { type: "fixed", berries: ["Wiki", "Persim", "Rawst"] },
  "Lapis Lakeside": { type: "fixed", berries: ["Mago", "Durin", "Cheri"] },
  "Old Gold Power Plant": { type: "fixed", berries: ["Grepa", "Bluk", "Belue"] },
  "Amber Canyon": { type: "fixed", berries: ["Chesto", "Lum", "Yache"] },
  "Greengrass Expert": { type: "custom", defaultBerries: [], expertBonus: true },
  "Cyan Expert": { type: "fixed", berries: ["Oran", "Pecha", "Pamtre"], expertBonus: true }
};

export let currentIsland = "Greengrass Isle";
export let customFavoriteBerries = [...ISLAND_DB["Greengrass Isle"].defaultBerries];
export let currentAreaBonus = 0;
export let islandAreaBonuses = {};

export function loadAreaBonuses() {
  try {
    const saved = localStorage.getItem(getAccountKey('island_area_bonuses'));
    if (saved) {
      islandAreaBonuses = JSON.parse(saved);
    }
  } catch(e) {}
}
// Automatically load on init
loadAreaBonuses();

export function setAreaBonus(bonus) {
  currentAreaBonus = Math.max(0, Math.min(85, parseInt(bonus) || 0));
  islandAreaBonuses[currentIsland] = currentAreaBonus;
  localStorage.setItem(getAccountKey('island_area_bonuses'), JSON.stringify(islandAreaBonuses));
}

export function setCurrentIsland(islandName) {
  if (ISLAND_DB[islandName]) {
    currentIsland = islandName;
    currentAreaBonus = islandAreaBonuses[currentIsland] || 0;
    
    if (ISLAND_DB[islandName].type === "custom") {
      // Keep existing custom berries if switching between custom islands, or reset if they are empty
      if (customFavoriteBerries.length !== 3) {
        customFavoriteBerries = [...ISLAND_DB[islandName].defaultBerries];
      }
    }
  }
}

export function setCustomFavoriteBerry(index, berryName) {
  if (index >= 0 && index < 3) {
    customFavoriteBerries[index] = berryName;
  }
}

export let expertMainBerry = "";
export let expertSubBerries = [];
export let expertWeeklyBonus = "berry"; // 'berry', 'ingredient', 'skill'

export function setExpertMainBerry(b) { expertMainBerry = b; }
export function setExpertSubBerries(arr) { expertSubBerries = arr; }
export function setExpertWeeklyBonus(b) { expertWeeklyBonus = b; }

export function getActiveFavoriteBerries() {
  const island = ISLAND_DB[currentIsland];
  if (!island) return [];
  if (island.expertBonus) {
    const arr = [];
    if (expertMainBerry) arr.push(expertMainBerry);
    arr.push(...expertSubBerries);
    return arr;
  }
  return island.type === "fixed" ? island.berries : customFavoriteBerries;
}

export function getExpertSettings() {
  const island = ISLAND_DB[currentIsland];
  if (island && island.expertBonus) {
    return {
      island: currentIsland,
      bonus: expertWeeklyBonus,
      mainBerry: expertMainBerry,
      subBerries: expertSubBerries
    };
  }
  return null;
}

// ============================================================================
// 3. MAX SKILL SEEDS & MEAL PLANNING STATE
// ============================================================================

export let isMaxSkillInvestment = false;
export function setMaxSkillInvestment(val) {
  isMaxSkillInvestment = !!val;
}

export let activeMealIngredients = {}; // Map of { "Ingredient Name": multiplier }
export function setActiveMealIngredients(map) {
  activeMealIngredients = map;
}
