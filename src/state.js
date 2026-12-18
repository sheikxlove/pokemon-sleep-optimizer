import { calcProduction } from "./calculator.js?v=292";
import { getPokemonStats, POKEMON_BASE_STATS } from "./pokemonData.js?v=292";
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
  "pichu": "pikachu_family", "pikachu": "pikachu_family", "raichu": "pikachu_family", "pikachu_halloween": "pikachu_family", "pikachu_holiday": "pikachu_family", "pikachu_captain": "pikachu_family",
  "sandshrew": "sandshrew_family", "sandslash": "sandshrew_family",
  "cleffa": "clefairy_family", "clefairy": "clefairy_family", "clefable": "clefairy_family",
  "vulpix": "vulpix_family", "ninetales": "vulpix_family",
  "alolan_vulpix": "vulpix_family", "alolanvulpix": "vulpix_family", "vulpixalolan": "vulpix_family", "vulpixalolanform": "vulpix_family", "alolanninetales": "vulpix_family", "alolan_ninetales": "vulpix_family", "ninetales_alolan": "vulpix_family", "ninetalesalolan": "vulpix_family", "ninetalesalolanform": "vulpix_family",
  "igglybuff": "jigglypuff_family", "jigglypuff": "jigglypuff_family", "wigglytuff": "jigglypuff_family",
  "diglett": "diglett_family", "dugtrio": "diglett_family",
  "meowth": "meowth_family", "persian": "meowth_family",
  "psyduck": "psyduck_family", "golduck": "psyduck_family",
  "mankey": "mankey_family", "primeape": "mankey_family",
  "growlithe": "growlithe_family", "arcanine": "growlithe_family", "hisuian_growlithe": "growlithe_family", "hisuiangrowlithe": "growlithe_family", "growlithehisuian": "growlithe_family", "growlithehisuianform": "growlithe_family", "hisuian_arcanine": "growlithe_family", "hisuianarcanine": "growlithe_family", "arcaninehisuian": "growlithe_family", "arcaninehisuianform": "growlithe_family",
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
  "eevee": "eevee_family", "eevee_holiday": "eevee_family", "eevee_halloween": "eevee_family", "vaporeon": "eevee_family", "jolteon": "eevee_family", "flareon": "eevee_family",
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
  "wooper": "wooper_family", "quagsire": "wooper_family", "clodsire": "wooper_family", "wooperpaldean": "wooper_family", "paldeanwooper": "wooper_family", "wooperpaldeanform": "wooper_family", "clodsirepaldean": "wooper_family",
  "murkrow": "murkrow_family", "honchkrow": "murkrow_family",
  "misdreavus": "misdreavus_family", "mismagius": "misdreavus_family",
  "wynaut": "wobbuffet_family", "wobbuffet": "wobbuffet_family",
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
  "spheal_holiday": "spheal_family", "sphealholiday": "spheal_family", "holidayspheal": "spheal_family",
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
  "cottonee": "cottonee_family", "whimsicott": "cottonee_family",
  "dwebble": "dwebble_family", "crustle": "dwebble_family",
  "foongus": "foongus_family", "amoonguss": "foongus_family",
  "rufflet": "rufflet_family", "braviary": "rufflet_family",
  "tyrunt": "tyrunt_family", "tyrantrum": "tyrunt_family",
  "hawlucha": "hawlucha_family",
  "dedenne": "dedenne_family",
  "pumpkaboo": "pumpkaboo_family", "pumpkaboomedium": "pumpkaboo_family", "pumpkaboo_small": "pumpkaboo_family", "pumpkaboosmall": "pumpkaboo_family", "pumpkaboo_large": "pumpkaboo_family", "pumpkaboolarge": "pumpkaboo_family", "pumpkaboo_jumbo": "pumpkaboo_family", "pumpkaboojumbo": "pumpkaboo_family", "gourgeist": "pumpkaboo_family", "gourgeistmedium": "pumpkaboo_family", "gourgeist_small": "pumpkaboo_family", "gourgeistsmall": "pumpkaboo_family", "gourgeist_large": "pumpkaboo_family", "gourgeistlarge": "pumpkaboo_family", "gourgeist_jumbo": "pumpkaboo_family", "gourgeistjumbo": "pumpkaboo_family",
  "noibat": "noibat_family", "noivern": "noibat_family",
  "grubbin": "grubbin_family", "charjabug": "grubbin_family", "vikavolt": "grubbin_family",
  "cutiefly": "cutiefly_family", "ribombee": "cutiefly_family",
  "stufful": "stufful_family", "bewear": "stufful_family",
  "comfey": "comfey_family",
  "togedemaru": "togedemaru_family",
  "mimikyu": "mimikyu_family",
  "drampa": "drampa_family", "cramorant": "cramorant_family",
  "toxel": "toxel_family", "toxtricity": "toxel_family", "toxtricityamped": "toxel_family", "toxtricitylowkey": "toxel_family", "toxtricityampedform": "toxel_family", "toxtricitylowkeyform": "toxel_family", "84901": "toxel_family", "84902": "toxel_family", "8001": "toxel_family",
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

export let activeAccount = (typeof localStorage !== 'undefined' ? localStorage.getItem('active_account') : null) || 'main';

export function setAccount(accountName) {
  activeAccount = accountName;
  localStorage.setItem('active_account', accountName);
  loadAreaBonuses();
  loadIslandContext();
  currentAreaBonus = getSavedIslandAreaBonus(currentIsland);
  isGoodCampActive = (typeof localStorage !== 'undefined' ? localStorage.getItem(getAccountKey('good_camp_active')) === 'true' : false);
  hbMode = (typeof localStorage !== 'undefined' ? (localStorage.getItem(getAccountKey('hb_mode')) || 'team') : 'team');
  teammateHBStacks = (typeof localStorage !== 'undefined' ? (parseInt(localStorage.getItem(getAccountKey('teammate_hb_stacks'))) || 0) : 0);
  soloEnergyMode = (typeof localStorage !== 'undefined' ? (localStorage.getItem(getAccountKey('solo_energy_mode')) || 'max') : 'max');
  loadRecipeLevels();
  notifyGlobalBuffsChanged();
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

export let candySnapshotStore = (typeof window !== 'undefined' && window.CANDY_SNAPSHOT_STORE)
  ? window.CANDY_SNAPSHOT_STORE
  : (typeof CANDY_SNAPSHOT_STORE !== 'undefined' ? CANDY_SNAPSHOT_STORE : { snapshots: [] });
export let activeSnapshotId = 'entry_2';
export let comparisonSnapshotId = 'entry_1';

export function getActiveSnapshot() {
  if (!candySnapshotStore?.snapshots?.length) return null;
  return candySnapshotStore.snapshots.find(s => s.id === activeSnapshotId) || candySnapshotStore.snapshots[candySnapshotStore.snapshots.length - 1];
}

export function getComparisonSnapshot() {
  if (!candySnapshotStore?.snapshots?.length) return null;
  return candySnapshotStore.snapshots.find(s => s.id === comparisonSnapshotId) || candySnapshotStore.snapshots[0];
}

export function setActiveSnapshotId(id) {
  activeSnapshotId = id;
  if (candySnapshotStore) candySnapshotStore.activeSnapshotId = id;
  saveSnapshotStore();
  reloadDraftFromLocalStorage();
  pushStateToServer();
  safeRenderCandyBag();
}

export function setComparisonSnapshotId(id) {
  comparisonSnapshotId = id;
  if (candySnapshotStore) candySnapshotStore.comparisonSnapshotId = id;
  saveSnapshotStore();
  reloadDraftFromLocalStorage();
  pushStateToServer();
  safeRenderCandyBag();
}

export function saveSnapshotStore() {
  const storeKey = getAccountKey('candy_snapshot_store');
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(storeKey, JSON.stringify(candySnapshotStore));
  }
}

export let draftCandyList = [];
export let baselineCandyList = [];
export let draftItemInventory = {};
export let baselineItemInventory = {};
export let isDraftDirty = false;

function safeUpdateDraftUI() {
  if (typeof window !== 'undefined' && typeof window.updateDraftStatusBanner === 'function') {
    window.updateDraftStatusBanner();
  }
}

function safeRenderCandyBag() {
  if (typeof window !== 'undefined' && typeof window.renderCandyBagTab === 'function') {
    window.renderCandyBagTab();
  }
}

export function setIsDraftDirty(val) {
  isDraftDirty = val;
}

export function getCandyDelta(familyId) {
  const cur = draftCandyList.find(i => i.familyId === familyId);
  const base = baselineCandyList.find(b => b.familyId === familyId);
  const curCount = cur ? cur.count : 0;
  const baseCount = base ? base.count : 0;
  return curCount - baseCount;
}

export function getItemDelta(category, itemKey, subKey) {
  if (category === 'handy') {
    const cur = draftItemInventory?.handy_candies?.[itemKey]?.count || 0;
    const base = baselineItemInventory?.handy_candies?.[itemKey]?.count || 0;
    return cur - base;
  }
  if (category === 'type') {
    const curVal = draftItemInventory?.type_candies?.[itemKey]?.[subKey] || 0;
    const baseVal = baselineItemInventory?.type_candies?.[itemKey]?.[subKey] || 0;
    return curVal - baseVal;
  }
  return 0;
}

export function getSessionDeltaCount() {
  let count = 0;
  draftCandyList.forEach(item => {
    if (getCandyDelta(item.familyId) !== 0) count++;
  });
  if (draftItemInventory?.handy_candies) {
    ['handy_candy_s', 'handy_candy_m', 'handy_candy_l'].forEach(k => {
      if (getItemDelta('handy', k) !== 0) count++;
    });
  }
  if (draftItemInventory?.type_candies) {
    Object.keys(draftItemInventory.type_candies).forEach(typeKey => {
      if (getItemDelta('type', typeKey, 's') !== 0) count++;
      if (getItemDelta('type', typeKey, 'm') !== 0) count++;
    });
  }
  return count;
}

export function getDirtyEditsCount() {
  const active = getActiveSnapshot();
  if (!active || !active.pokemon_candies) return 0;
  let edits = 0;
  draftCandyList.forEach(item => {
    const famKey = (item.familyId || '').replace(/_family$/, '').toLowerCase();
    const cleanSpec = (item.species || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    let savedVal = 0;
    if (active.pokemon_candies[famKey] !== undefined) {
      savedVal = active.pokemon_candies[famKey];
    } else if (active.pokemon_candies[cleanSpec] !== undefined) {
      savedVal = active.pokemon_candies[cleanSpec];
    } else if (famKey === 'mr_mime' && active.pokemon_candies.mrmime !== undefined) {
      savedVal = active.pokemon_candies.mrmime;
    }
    if (item.count !== savedVal) edits++;
  });

  const savedItems = active.items || {};
  ['handy_candy_s', 'handy_candy_m', 'handy_candy_l'].forEach(k => {
    const cur = draftItemInventory?.handy_candies?.[k]?.count || 0;
    const saved = savedItems[k] || 0;
    if (cur !== saved) edits++;
  });

  const types = draftItemInventory?.type_candies || {};
  Object.keys(types).forEach(t => {
    const curS = types[t]?.s || 0;
    const curM = types[t]?.m || 0;
    const savedS = savedItems[`candy_${t}_s`] || 0;
    const savedM = savedItems[`candy_${t}_m`] || 0;
    if (curS !== savedS || curM !== savedM) edits++;
  });

  return edits;
}

export function checkIsDirty() {
  isDraftDirty = getDirtyEditsCount() > 0;
  return isDraftDirty;
}

export function updateCandyCountDraft(familyId, newCount) {
  const item = draftCandyList.find(i => i.familyId === familyId);
  if (item) {
    item.count = Math.max(0, parseInt(newCount) || 0);
    checkIsDirty();
    safeUpdateDraftUI();
  }
}

export function updateItemCountDraft(category, itemKey, subKey, newCount) {
  const val = Math.max(0, parseInt(newCount) || 0);
  if (category === 'handy') {
    if (!draftItemInventory.handy_candies) draftItemInventory.handy_candies = {};
    if (!draftItemInventory.handy_candies[itemKey]) {
      const yieldPerItem = itemKey === 'handy_candy_l' ? 100 : itemKey === 'handy_candy_m' ? 20 : 3;
      draftItemInventory.handy_candies[itemKey] = { count: 0, yieldPerItem, totalCandies: 0 };
    }
    const item = draftItemInventory.handy_candies[itemKey];
    item.count = val;
    item.totalCandies = item.count * (item.yieldPerItem || 3);
  } else if (category === 'type') {
    if (!draftItemInventory.type_candies) draftItemInventory.type_candies = {};
    if (!draftItemInventory.type_candies[itemKey]) {
      draftItemInventory.type_candies[itemKey] = { s: 0, m: 0, totalCandies: 0 };
    }
    const tData = draftItemInventory.type_candies[itemKey];
    tData[subKey] = val;
    tData.totalCandies = (tData.s || 0) * 4 + (tData.m || 0) * 25;
  }
  checkIsDirty();
  safeUpdateDraftUI();
}

export function buildMasterCandyList() {
  const baseList = typeof DEFAULT_CANDY_INVENTORY !== 'undefined' ? DEFAULT_CANDY_INVENTORY : [];
  const mapByFamily = new Map();

  // 1. Seeded families from candies.js
  baseList.forEach(item => {
    if (item && item.familyId) {
      mapByFamily.set(item.familyId, { ...item });
    }
  });

  // 2. Ensure all families from POKEMON_BASE_STATS are included
  if (typeof POKEMON_BASE_STATS !== 'undefined' && POKEMON_BASE_STATS) {
    Object.keys(POKEMON_BASE_STATS).forEach(key => {
      const stats = POKEMON_BASE_STATS[key];
      if (!stats) return;
      const speciesName = stats.name || stats.species || key;
      const famId = getFamilyIdFromSpecies(speciesName);
      if (!famId || famId === 'default_family') return;

      if (!mapByFamily.has(famId)) {
        const dexNum = typeof stats.dex === 'number' ? stats.dex : (parseInt(stats.dex || stats.id) || 999);
        mapByFamily.set(famId, {
          dex: dexNum,
          species: speciesName,
          familyId: famId,
          count: 0
        });
      }
    });
  }

  // 3. Ensure all families from EVOLUTION_FAMILY_MAP are included
  Object.keys(EVOLUTION_FAMILY_MAP).forEach(slug => {
    const famId = EVOLUTION_FAMILY_MAP[slug];
    if (famId && !mapByFamily.has(famId)) {
      mapByFamily.set(famId, {
        dex: 999,
        species: slug.charAt(0).toUpperCase() + slug.slice(1),
        familyId: famId,
        count: 0
      });
    }
  });

  const list = Array.from(mapByFamily.values());
  list.sort((a, b) => (a.dex - b.dex) || a.species.localeCompare(b.species));
  return list;
}

export function convertSnapshotItemsToInventory(items = {}) {
  const allTypes = [
    'normal', 'fire', 'water', 'electric', 'grass', 'ice',
    'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
    'rock', 'ghost', 'dragon', 'steel', 'dark', 'fairy'
  ];

  if (items.handy_candies && items.type_candies) {
    return JSON.parse(JSON.stringify(items));
  }

  const sCount = items.handy_candy_s || 0;
  const mCount = items.handy_candy_m || 0;
  const lCount = items.handy_candy_l || 0;

  const handy_candies = {
    handy_candy_s: { count: sCount, yieldPerItem: 3, totalCandies: sCount * 3 },
    handy_candy_m: { count: mCount, yieldPerItem: 20, totalCandies: mCount * 20 },
    handy_candy_l: { count: lCount, yieldPerItem: 100, totalCandies: lCount * 100 }
  };

  const type_candies = {};
  allTypes.forEach(t => {
    const s = items[`candy_${t}_s`] || 0;
    const m = items[`candy_${t}_m`] || 0;
    type_candies[t] = {
      s,
      m,
      totalCandies: s * 4 + m * 25
    };
  });

  return { handy_candies, type_candies };
}

export function convertInventoryToSnapshotItems(inv = {}) {
  const items = {
    handy_candy_s: inv.handy_candies?.handy_candy_s?.count || 0,
    handy_candy_m: inv.handy_candies?.handy_candy_m?.count || 0,
    handy_candy_l: inv.handy_candies?.handy_candy_l?.count || 0
  };

  const types = inv.type_candies || {};
  Object.keys(types).forEach(t => {
    const tData = types[t] || {};
    if (tData.s) items[`candy_${t}_s`] = tData.s;
    if (tData.m) items[`candy_${t}_m`] = tData.m;
  });

  return items;
}

export function convertSnapshotCandiesToList(pokemonCandies = {}, masterList = []) {
  return masterList.map(item => {
    const famKey = (item.familyId || '').replace(/_family$/, '').toLowerCase();
    const cleanSpec = (item.species || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    let count = 0;
    if (pokemonCandies[famKey] !== undefined) {
      count = pokemonCandies[famKey];
    } else if (pokemonCandies[cleanSpec] !== undefined) {
      count = pokemonCandies[cleanSpec];
    } else if (pokemonCandies[item.familyId] !== undefined) {
      count = pokemonCandies[item.familyId];
    } else if (famKey === 'mr_mime' && pokemonCandies.mrmime !== undefined) {
      count = pokemonCandies.mrmime;
    } else if (famKey === 'mrmime' && pokemonCandies.mr_mime !== undefined) {
      count = pokemonCandies.mr_mime;
    }

    return {
      dex: item.dex,
      species: item.species,
      familyId: item.familyId,
      count: Math.max(0, parseInt(count) || 0)
    };
  });
}

export function convertListToSnapshotCandies(list = []) {
  const map = {};
  list.forEach(item => {
    const famKey = (item.familyId || '').replace(/_family$/, '').toLowerCase();
    map[famKey] = item.count;
  });
  return map;
}

export function initInventoryState() {
  const storeKey = getAccountKey('candy_snapshot_store');
  const defaultStore = (typeof window !== 'undefined' && window.CANDY_SNAPSHOT_STORE)
    ? window.CANDY_SNAPSHOT_STORE
    : (typeof CANDY_SNAPSHOT_STORE !== 'undefined' ? CANDY_SNAPSHOT_STORE : null);

  let loaded = null;
  try {
    loaded = JSON.parse(localStorage.getItem(storeKey));
  } catch(e) {}

  if (!loaded || !Array.isArray(loaded.snapshots) || loaded.snapshots.length === 0) {
    candySnapshotStore = JSON.parse(JSON.stringify(defaultStore || {
      seed_version: '2026_multi_snapshot_v2',
      activeSnapshotId: 'entry_2',
      comparisonSnapshotId: 'entry_1',
      snapshots: []
    }));
    candySnapshotStore.seed_version = '2026_multi_snapshot_v2';
    const snaps = candySnapshotStore.snapshots || [];
    activeSnapshotId = snaps.length ? snaps[snaps.length - 1].id : 'entry_2';
    comparisonSnapshotId = snaps.length >= 2 ? snaps[snaps.length - 2].id : (snaps[0]?.id || 'entry_1');
    candySnapshotStore.activeSnapshotId = activeSnapshotId;
    candySnapshotStore.comparisonSnapshotId = comparisonSnapshotId;
    saveSnapshotStore();
  } else {
    candySnapshotStore = loaded;
    // Non-destructive merge: add any new seed snapshots from candies.js that don't exist yet
    if (defaultStore && Array.isArray(defaultStore.snapshots)) {
      const existingIds = new Set(candySnapshotStore.snapshots.map(s => s.id));
      let mergedAny = false;
      defaultStore.snapshots.forEach(seedSnap => {
        if (seedSnap && seedSnap.id && !existingIds.has(seedSnap.id)) {
          candySnapshotStore.snapshots.push(JSON.parse(JSON.stringify(seedSnap)));
          mergedAny = true;
        }
      });
      if (mergedAny) {
        candySnapshotStore.snapshots.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
        candySnapshotStore.seed_version = '2026_multi_snapshot_v2';
        const len = candySnapshotStore.snapshots.length;
        candySnapshotStore.activeSnapshotId = candySnapshotStore.snapshots[len - 1].id;
        candySnapshotStore.comparisonSnapshotId = len >= 2 ? candySnapshotStore.snapshots[len - 2].id : candySnapshotStore.snapshots[0].id;
        saveSnapshotStore();
      }
    }
    const validIds = new Set(candySnapshotStore.snapshots.map(s => s.id));
    const len = candySnapshotStore.snapshots.length;
    activeSnapshotId = validIds.has(candySnapshotStore.activeSnapshotId)
      ? candySnapshotStore.activeSnapshotId
      : (len ? candySnapshotStore.snapshots[len - 1].id : 'entry_2');
    comparisonSnapshotId = validIds.has(candySnapshotStore.comparisonSnapshotId)
      ? candySnapshotStore.comparisonSnapshotId
      : (len >= 2 ? candySnapshotStore.snapshots[len - 2].id : activeSnapshotId);
  }

  reloadDraftFromLocalStorage();
}

export function reloadDraftFromLocalStorage() {
  const storeKey = getAccountKey('candy_snapshot_store');
  try {
    const loaded = JSON.parse(localStorage.getItem(storeKey));
    if (loaded && Array.isArray(loaded.snapshots)) {
      candySnapshotStore = loaded;
      if (loaded.activeSnapshotId) activeSnapshotId = loaded.activeSnapshotId;
      if (loaded.comparisonSnapshotId) comparisonSnapshotId = loaded.comparisonSnapshotId;
    }
  } catch(e) {}

  const activeSnap = getActiveSnapshot();
  const compSnap = getComparisonSnapshot();
  const masterCandies = buildMasterCandyList();

  if (activeSnap) {
    draftCandyList = convertSnapshotCandiesToList(activeSnap.pokemon_candies, masterCandies);
    draftItemInventory = convertSnapshotItemsToInventory(activeSnap.items);
  } else {
    draftCandyList = [...masterCandies];
    draftItemInventory = typeof DEFAULT_ITEM_INVENTORY !== 'undefined' ? JSON.parse(JSON.stringify(DEFAULT_ITEM_INVENTORY)) : {};
  }

  if (compSnap) {
    baselineCandyList = convertSnapshotCandiesToList(compSnap.pokemon_candies, masterCandies);
    baselineItemInventory = convertSnapshotItemsToInventory(compSnap.items);
  } else {
    baselineCandyList = JSON.parse(JSON.stringify(draftCandyList));
    baselineItemInventory = JSON.parse(JSON.stringify(draftItemInventory));
  }

  // Also sync legacy storage keys so old callers are safe
  const candyKey = getAccountKey('candy_inventory');
  const itemKey = getAccountKey('item_inventory');
  try {
    localStorage.setItem(candyKey, JSON.stringify({ current: draftCandyList, baseline: baselineCandyList, seed_version: '2026_multi_snapshot_v1' }));
    localStorage.setItem(itemKey, JSON.stringify({ current: draftItemInventory, baseline: baselineItemInventory, seed_version: '2026_multi_snapshot_v1' }));
  } catch(e) {}

  checkIsDirty();
  safeUpdateDraftUI();
}

export function commitBagDraft(asNewSnapshot = false, newLabel = null) {
  const activeSnap = getActiveSnapshot();
  const timestamp = new Date().toISOString();
  const today = timestamp.split('T')[0];

  if (asNewSnapshot) {
    const dateObj = new Date(today + 'T12:00:00Z');
    const displayDate = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const newId = 'entry_' + Date.now();
    const newSnap = {
      id: newId,
      label: newLabel || `Entry #${(candySnapshotStore?.snapshots?.length || 0) + 1} (${displayDate})`,
      date: today,
      displayDate: displayDate,
      items: convertInventoryToSnapshotItems(draftItemInventory),
      pokemon_candies: convertListToSnapshotCandies(draftCandyList)
    };
    if (!candySnapshotStore.snapshots) candySnapshotStore.snapshots = [];
    candySnapshotStore.snapshots.push(newSnap);
    candySnapshotStore.activeSnapshotId = newId;
    activeSnapshotId = newId;
  } else if (activeSnap) {
    activeSnap.pokemon_candies = convertListToSnapshotCandies(draftCandyList);
    activeSnap.items = convertInventoryToSnapshotItems(draftItemInventory);
    activeSnap.lastModified = timestamp;
  }

  saveSnapshotStore();

  const candyKey = getAccountKey('candy_inventory');
  const itemKey = getAccountKey('item_inventory');
  try {
    localStorage.setItem(candyKey, JSON.stringify({ current: draftCandyList, baseline: baselineCandyList, seed_version: '2026_multi_snapshot_v1' }));
    localStorage.setItem(itemKey, JSON.stringify({ current: draftItemInventory, baseline: baselineItemInventory, seed_version: '2026_multi_snapshot_v1' }));
  } catch(e) {}

  isDraftDirty = false;
  safeUpdateDraftUI();
  pushStateToServer();
  if (typeof window !== 'undefined' && typeof window.showSyncFeedback === 'function') {
    window.showSyncFeedback("Bag changes committed to snapshot!");
  } else {
    alert("Bag changes committed to snapshot!");
  }
  safeRenderCandyBag();
}

function formatSnapshotDisplayDate(dateStr) {
  const safe = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))
    ? String(dateStr)
    : new Date().toISOString().split('T')[0];
  const dateObj = new Date(safe + 'T12:00:00Z');
  return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function createNewSnapshot(label, dateStr, customCandiesObj = null, customItemsObj = null) {
  const today = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))
    ? String(dateStr)
    : new Date().toISOString().split('T')[0];
  const displayDate = formatSnapshotDisplayDate(today);
  const newId = 'entry_' + Date.now();
  const prevActiveId = activeSnapshotId || (candySnapshotStore?.snapshots?.length ? candySnapshotStore.snapshots[candySnapshotStore.snapshots.length - 1].id : null);
  const nextIndex = (candySnapshotStore?.snapshots?.length || 0) + 1;
  const newSnapshot = {
    id: newId,
    label: (label && String(label).trim()) ? String(label).trim() : `Entry #${nextIndex}`,
    date: today,
    displayDate: displayDate,
    items: customItemsObj ? JSON.parse(JSON.stringify(customItemsObj)) : convertInventoryToSnapshotItems(draftItemInventory),
    pokemon_candies: customCandiesObj ? JSON.parse(JSON.stringify(customCandiesObj)) : convertListToSnapshotCandies(draftCandyList)
  };
  if (!candySnapshotStore.snapshots) candySnapshotStore.snapshots = [];
  candySnapshotStore.snapshots.push(newSnapshot);
  candySnapshotStore.activeSnapshotId = newId;
  activeSnapshotId = newId;
  if (prevActiveId && prevActiveId !== newId) {
    candySnapshotStore.comparisonSnapshotId = prevActiveId;
    comparisonSnapshotId = prevActiveId;
  }
  saveSnapshotStore();
  reloadDraftFromLocalStorage();
  pushStateToServer();
  safeRenderCandyBag();
  if (typeof window !== 'undefined' && typeof window.showSyncFeedback === 'function') {
    window.showSyncFeedback(`Added snapshot #${candySnapshotStore.snapshots.length}: ${newSnapshot.label} (${displayDate})`);
  }
  return newSnapshot;
}

export function renameSnapshot(id, newLabel, newDateStr) {
  if (!candySnapshotStore?.snapshots) return false;
  const snap = candySnapshotStore.snapshots.find(s => s.id === id);
  if (!snap) return false;
  if (newLabel && String(newLabel).trim()) {
    snap.label = String(newLabel).trim();
  }
  if (newDateStr && /^\d{4}-\d{2}-\d{2}$/.test(String(newDateStr).trim())) {
    snap.date = String(newDateStr).trim();
    snap.displayDate = formatSnapshotDisplayDate(snap.date);
  }
  saveSnapshotStore();
  pushStateToServer();
  safeRenderCandyBag();
  if (typeof window !== 'undefined' && typeof window.showSyncFeedback === 'function') {
    window.showSyncFeedback(`Updated snapshot: ${snap.label} (${snap.displayDate})`);
  }
  return true;
}

export function deleteSnapshot(id) {
  if (!candySnapshotStore?.snapshots || candySnapshotStore.snapshots.length <= 1) return false;
  const idx = candySnapshotStore.snapshots.findIndex(s => s.id === id);
  if (idx === -1) return false;
  const removed = candySnapshotStore.snapshots.splice(idx, 1)[0];
  const snaps = candySnapshotStore.snapshots;
  if (activeSnapshotId === id) {
    activeSnapshotId = snaps[snaps.length - 1].id;
    candySnapshotStore.activeSnapshotId = activeSnapshotId;
  }
  if (comparisonSnapshotId === id) {
    comparisonSnapshotId = snaps.length >= 2 ? snaps[snaps.length - 2].id : snaps[0].id;
    candySnapshotStore.comparisonSnapshotId = comparisonSnapshotId;
  }
  saveSnapshotStore();
  reloadDraftFromLocalStorage();
  pushStateToServer();
  safeRenderCandyBag();
  if (typeof window !== 'undefined' && typeof window.showSyncFeedback === 'function') {
    window.showSyncFeedback(`Deleted snapshot: ${removed.label}`);
  }
  return true;
}

export function importSnapshotHistory(payload) {
  if (!payload) return { added: 0, updated: 0 };
  const incomingList = Array.isArray(payload.snapshots)
    ? payload.snapshots
    : (payload.pokemon_candies ? [payload] : []);
  if (!incomingList.length) return { added: 0, updated: 0 };
  if (!candySnapshotStore.snapshots) candySnapshotStore.snapshots = [];
  let added = 0;
  let updated = 0;
  incomingList.forEach((rawSnap, idx) => {
    if (!rawSnap || typeof rawSnap !== 'object') return;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(rawSnap.date || ''))
      ? String(rawSnap.date)
      : new Date().toISOString().split('T')[0];
    const displayDate = rawSnap.displayDate || formatSnapshotDisplayDate(date);
    const id = rawSnap.id || `entry_imp_${Date.now()}_${idx}`;
    const cleanSnap = {
      id,
      label: rawSnap.label || `Imported (${displayDate})`,
      date,
      displayDate,
      items: rawSnap.items && typeof rawSnap.items === 'object' ? JSON.parse(JSON.stringify(rawSnap.items)) : {},
      pokemon_candies: rawSnap.pokemon_candies && typeof rawSnap.pokemon_candies === 'object' ? JSON.parse(JSON.stringify(rawSnap.pokemon_candies)) : {}
    };
    const existingIdx = candySnapshotStore.snapshots.findIndex(s => s.id === id);
    if (existingIdx >= 0) {
      candySnapshotStore.snapshots[existingIdx] = cleanSnap;
      updated++;
    } else {
      candySnapshotStore.snapshots.push(cleanSnap);
      added++;
    }
  });
  candySnapshotStore.snapshots.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const len = candySnapshotStore.snapshots.length;
  if (len > 0) {
    activeSnapshotId = candySnapshotStore.snapshots[len - 1].id;
    candySnapshotStore.activeSnapshotId = activeSnapshotId;
    comparisonSnapshotId = len >= 2 ? candySnapshotStore.snapshots[len - 2].id : activeSnapshotId;
    candySnapshotStore.comparisonSnapshotId = comparisonSnapshotId;
  }
  saveSnapshotStore();
  reloadDraftFromLocalStorage();
  pushStateToServer();
  safeRenderCandyBag();
  return { added, updated };
}

export function exportSnapshotsJSON() {
  const store = candySnapshotStore || { snapshots: [] };
  const today = new Date().toISOString().split('T')[0];
  const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pokemon_sleep_candy_snapshots_${today}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportSnapshotsCSV() {
  const snaps = candySnapshotStore?.snapshots || [];
  const master = buildMasterCandyList();
  const header = ['Dex', 'Family', ...snaps.map(s => `"${(s.displayDate || s.date || s.id).replace(/"/g, '""')}"`)];
  const rows = [header.join(',')];
  master.forEach(item => {
    const slug = item.familyId.replace(/_family$/, '');
    const vals = snaps.map(s => {
      const pc = s.pokemon_candies || {};
      const v = pc[slug] ?? pc[item.familyId] ?? pc[item.species.toLowerCase().replace(/[^a-z0-9]/g, '')] ?? 0;
      return Number(v) || 0;
    });
    rows.push([item.dex, `"${item.species.replace(/"/g, '""')}"`, ...vals].join(','));
  });
  const today = new Date().toISOString().split('T')[0];
  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pokemon_sleep_candy_history_${today}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function discardBagDraft() {
  const activeSnap = getActiveSnapshot();
  const masterCandies = buildMasterCandyList();
  if (activeSnap) {
    draftCandyList = convertSnapshotCandiesToList(activeSnap.pokemon_candies, masterCandies);
    draftItemInventory = convertSnapshotItemsToInventory(activeSnap.items);
  }
  isDraftDirty = false;
  safeUpdateDraftUI();
  safeRenderCandyBag();
  if (typeof window !== 'undefined' && typeof window.showSyncFeedback === 'function') {
    window.showSyncFeedback("Edits discarded. Restored saved snapshot.");
  } else {
    alert("Edits discarded. Restored saved snapshot.");
  }
}

export function exportDataJSFile() {
  const store = candySnapshotStore || { snapshots: [] };
  const content = `// ============================================================================
// CANDIES & ITEM INVENTORY DATASETS (MULTI-SNAPSHOT DATE HISTORY)
// ============================================================================

const DEFAULT_CANDY_INVENTORY = ${JSON.stringify(draftCandyList, null, 2)};

const DEFAULT_ITEM_INVENTORY = ${JSON.stringify(draftItemInventory, null, 2)};

const CANDY_SNAPSHOT_STORE = ${JSON.stringify(store, null, 2)};

if (typeof window !== 'undefined') {
  window.DEFAULT_CANDY_INVENTORY = DEFAULT_CANDY_INVENTORY;
  window.DEFAULT_ITEM_INVENTORY = DEFAULT_ITEM_INVENTORY;
  window.CANDY_SNAPSHOT_STORE = CANDY_SNAPSHOT_STORE;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    DEFAULT_CANDY_INVENTORY,
    DEFAULT_ITEM_INVENTORY,
    CANDY_SNAPSHOT_STORE
  };
}
`;

  const blob = new Blob([content], { type: "application/javascript" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "candies.js";
  a.click();
  URL.revokeObjectURL(url);
}

export function getFamilyIdFromSpecies(speciesName) {
  if (!speciesName) return "default_family";
  const raw = String(speciesName).toLowerCase().trim();
  const directSlug = raw.replace(/[^a-z0-9]/g, '');
  if (EVOLUTION_FAMILY_MAP[directSlug]) return EVOLUTION_FAMILY_MAP[directSlug];

  // Try stripping common parentheticals like (Alolan), (Paldean), (Amped), (Shiny), (Holiday), (Halloween), etc.
  const clean = raw.replace(/\s*\([^)]*\)/g, '').trim().replace(/[^a-z0-9]/g, '');
  if (clean && EVOLUTION_FAMILY_MAP[clean]) return EVOLUTION_FAMILY_MAP[clean];

  return `${directSlug}_family`;
}

export function getEffectiveSpeciesCandy(familyId, pokemonType) {
  const fallbackList = typeof DEFAULT_CANDY_INVENTORY !== 'undefined' ? DEFAULT_CANDY_INVENTORY : [];
  const list = draftCandyList.length > 0 ? draftCandyList : fallbackList;
  const fallbackItems = typeof DEFAULT_ITEM_INVENTORY !== 'undefined' ? DEFAULT_ITEM_INVENTORY : {};
  const items = (draftItemInventory && draftItemInventory.type_candies) ? draftItemInventory : fallbackItems;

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
export let currentLoadedRosterAccount = null;
export function setGlobalData(data) {
  globalData = data;
  currentLoadedRosterAccount = activeAccount;
  saveRoster();
}

export async function loadRoster() {
  let saved = null;
  const accountKey = getAccountKey('pkmn_sleep_roster');

  // 1. Check localStorage first (instant, pre-populated by pullStateFromServer)
  const cachedLocal = localStorage.getItem(accountKey);
  if (cachedLocal && cachedLocal !== '[]') {
    saved = cachedLocal;
  }
  if ((!saved || saved === '[]') && activeAccount === 'main') {
    const legacySaved = localStorage.getItem('pkmn_sleep_roster');
    if (legacySaved && legacySaved !== '[]') {
      saved = legacySaved;
    }
  }

  // 2. If not found in localStorage, fetch from API endpoint
  if (!saved || saved === '[]') {
    try {
      const apiBase = (window.location.protocol === 'http:' || window.location.protocol === 'https:') ? '' : 'http://localhost:1997';
      const res = await fetch(`${apiBase}/api/roster?account=${activeAccount}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          saved = JSON.stringify(data);
          localStorage.setItem(accountKey, saved);
        }
      } else {
        console.warn(`API returned ${res.status}, falling back to static file`);
      }
    } catch (e) {
      console.warn('Server unreachable, falling back to static file:', e);
    }
  }

  // 3. Fallback: Direct static JSON file fetch (for static hosts or offline caches)
  if (!saved || saved === '[]') {
    try {
      const staticFile = activeAccount === 'main' ? 'pokemonPersonalRoster.json' : `pokemonPersonalRoster_${activeAccount}.json`;
      const staticRes = await fetch(staticFile);
      if (staticRes.ok) {
        const data = await staticRes.json();
        if (data && data.length > 0) {
          saved = JSON.stringify(data);
          localStorage.setItem(accountKey, saved);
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
        if (!mon.tags) {
          mon.tags = [];
        } else if (typeof mon.tags === 'string') {
          try { mon.tags = JSON.parse(mon.tags); } catch(e) { mon.tags = [mon.tags]; }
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
          if (stats.dex) {
            if (!mon.Dex || (mon.Pokemon === 'Mimikyu' && mon.Dex === 777)) {
              mon.Dex = stats.dex;
              requiresSave = true;
            }
            if (!mon['National Dex #'] || (mon.Pokemon === 'Mimikyu' && mon['National Dex #'] === 777)) {
              mon['National Dex #'] = stats.dex;
              requiresSave = true;
            }
          }

          const lvl1List = stats.ingredients?.lvl1 || [];
          const trueSlotA = lvl1List[0]?.name;
          const hasValidSlotA = lvl1List.some(i => i.name === mon['Ingredient A']);
          if (!hasValidSlotA && trueSlotA) {
            mon['Ingredient A'] = trueSlotA;
            requiresSave = true;
          }

          const ingA = mon['Ingredient A'] || trueSlotA;
          const ingB = mon['Ingredient B'];
          const ingC = mon['Ingredient C'];

          if (ingB && !stats.ingredients.lvl30.some(i => i.name === ingB)) {
            mon['Ingredient B'] = stats.ingredients.lvl30[0]?.name || ingA;
            requiresSave = true;
          }
          if (ingC && !stats.ingredients.lvl60.some(i => i.name === ingC)) {
            mon['Ingredient C'] = stats.ingredients.lvl60[0]?.name || ingA;
            requiresSave = true;
          }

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
            } catch (e) { }
          }

          // Recalculate Yields to fix old duplicate amount bugs
          const lvl = parseInt(mon['Level']) || 30;
          const nature = mon['Nature'] || 'Hardy';
          const evos = parseInt(mon['Evolutions']) || 0;
          const seeds = parseInt(mon['Skill Seeds']) || 0;
          const res = calcProduction(stats.name, lvl, nature, parsedSub, mon['Ingredient B'], mon['Ingredient C'], evos, seeds, getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings(), null, mon['Main Skill'] || null, mon['Ingredient A'] || null);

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
  currentLoadedRosterAccount = activeAccount;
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
    pushStateToServer();
  } catch (e) {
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
  } catch (e) { }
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

export function getSavedIslandAreaBonus(islandName) {
  if (!islandName) return 0;
  if (islandAreaBonuses[islandName] !== undefined && !isNaN(islandAreaBonuses[islandName])) {
    return Number(islandAreaBonuses[islandName]);
  }
  const slug = islandName.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (islandAreaBonuses[slug] !== undefined && !isNaN(islandAreaBonuses[slug])) {
    return Number(islandAreaBonuses[slug]);
  }
  const underscore = islandName.toLowerCase().replace(/\s+/g, '_');
  if (islandAreaBonuses[underscore] !== undefined && !isNaN(islandAreaBonuses[underscore])) {
    return Number(islandAreaBonuses[underscore]);
  }
  // Legacy first-word prefix fallback ONLY for non-Expert standard islands
  if (!islandName.toLowerCase().includes('expert')) {
    const prefix = islandName.split(' ')[0].toLowerCase();
    if (islandAreaBonuses[prefix] !== undefined && !isNaN(islandAreaBonuses[prefix])) {
      return Number(islandAreaBonuses[prefix]);
    }
  }
  return 0;
}

export function saveIslandAreaBonus(islandName, bonus) {
  const val = Math.max(0, Math.min(95, parseInt(bonus) || 0));
  islandAreaBonuses[islandName] = val;
  const slug = islandName.toLowerCase().replace(/[^a-z0-9]/g, '');
  islandAreaBonuses[slug] = val;
  const underscore = islandName.toLowerCase().replace(/\s+/g, '_');
  islandAreaBonuses[underscore] = val;

  if (currentIsland === islandName) {
    currentAreaBonus = val;
  }

  try {
    const serialized = JSON.stringify(islandAreaBonuses);
    localStorage.setItem(getAccountKey('island_area_bonuses'), serialized);
  } catch (e) { }

  pushStateToServer();
}

export function loadAreaBonuses() {
  islandAreaBonuses = {};
  try {
    let saved = localStorage.getItem(getAccountKey('island_area_bonuses'));
    if (!saved && activeAccount === 'main') {
      saved = localStorage.getItem('island_area_bonuses');
    }
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        islandAreaBonuses = { ...parsed };
      }
    }
  } catch (e) { }
}
// Automatically load on init
loadAreaBonuses();

export function setAreaBonus(bonus) {
  saveIslandAreaBonus(currentIsland, bonus);
}

export let expertMainBerry = "";
export let expertSubBerries = [];
export let expertWeeklyBonus = "berry"; // 'berry', 'ingredient', 'skill'

// Independent per-tab Island Profiles (Visual Dashboard, Team Analysis, Auto Team Generator, Production Comparison)
const ISLAND_SCOPED_TABS = new Set(['dashboard-tab', 'team-analysis-tab', 'team-optimizer-tab', 'comparison-tab']);
export let activeIslandTabId = 'dashboard-tab';
let tabIslandProfiles = {};

function snapshotCurrentIslandProfile() {
  return {
    currentIsland,
    customFavoriteBerries: Array.isArray(customFavoriteBerries) ? customFavoriteBerries.slice(0, 3) : [],
    expertMainBerry: typeof expertMainBerry === 'string' ? expertMainBerry : '',
    expertSubBerries: Array.isArray(expertSubBerries) ? expertSubBerries.slice(0, 2) : [],
    expertWeeklyBonus: typeof expertWeeklyBonus === 'string' ? expertWeeklyBonus : 'berry'
  };
}

function applyIslandProfileSnapshot(prof) {
  if (!prof || typeof prof !== 'object') return;
  if (prof.currentIsland && ISLAND_DB[prof.currentIsland]) {
    currentIsland = prof.currentIsland;
  }
  if (Array.isArray(prof.customFavoriteBerries)) {
    customFavoriteBerries = prof.customFavoriteBerries.slice(0, 3);
  }
  if (typeof prof.expertMainBerry === 'string') expertMainBerry = prof.expertMainBerry;
  if (Array.isArray(prof.expertSubBerries)) expertSubBerries = prof.expertSubBerries.slice(0, 2);
  if (typeof prof.expertWeeklyBonus === 'string') expertWeeklyBonus = prof.expertWeeklyBonus;
  currentAreaBonus = getSavedIslandAreaBonus(currentIsland);
}

function saveIslandContext() {
  if (ISLAND_SCOPED_TABS.has(activeIslandTabId)) {
    tabIslandProfiles[activeIslandTabId] = snapshotCurrentIslandProfile();
  }
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(getAccountKey('island_context'), JSON.stringify(snapshotCurrentIslandProfile()));
    localStorage.setItem(getAccountKey('tab_island_profiles'), JSON.stringify(tabIslandProfiles));
  } catch (e) { }
}

export function loadIslandContext() {
  tabIslandProfiles = {};
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(getAccountKey('island_context'));
    if (raw) {
      applyIslandProfileSnapshot(JSON.parse(raw));
    }
    const rawProfiles = localStorage.getItem(getAccountKey('tab_island_profiles'));
    if (rawProfiles) {
      const parsedProfiles = JSON.parse(rawProfiles);
      if (parsedProfiles && typeof parsedProfiles === 'object') {
        tabIslandProfiles = parsedProfiles;
      }
    }
    if (ISLAND_SCOPED_TABS.has(activeIslandTabId)) {
      if (tabIslandProfiles[activeIslandTabId]) {
        applyIslandProfileSnapshot(tabIslandProfiles[activeIslandTabId]);
      } else {
        tabIslandProfiles[activeIslandTabId] = snapshotCurrentIslandProfile();
      }
    }
  } catch (e) { }
}

export function setActiveIslandTab(tabId) {
  if (!tabId || !ISLAND_SCOPED_TABS.has(tabId)) return;
  if (ISLAND_SCOPED_TABS.has(activeIslandTabId) && !tabIslandProfiles[activeIslandTabId]) {
    tabIslandProfiles[activeIslandTabId] = snapshotCurrentIslandProfile();
  }
  activeIslandTabId = tabId;
  if (tabIslandProfiles[tabId]) {
    applyIslandProfileSnapshot(tabIslandProfiles[tabId]);
  } else {
    tabIslandProfiles[tabId] = snapshotCurrentIslandProfile();
    saveIslandContext();
  }
}

export function setCurrentIsland(islandName) {
  if (ISLAND_DB[islandName]) {
    currentIsland = islandName;
    currentAreaBonus = getSavedIslandAreaBonus(currentIsland);

    if (ISLAND_DB[islandName].type === "custom") {
      if (customFavoriteBerries.length !== 3) {
        customFavoriteBerries = [...ISLAND_DB[islandName].defaultBerries];
      }
    }
    // Validate Cyan Expert Main Berry is one of Cyan Beach's 3 fixed berries (Oran/Pecha/Pamtre)
    if (islandName === "Cyan Expert") {
      const cyanFixed = ISLAND_DB["Cyan Expert"].berries || ["Oran", "Pecha", "Pamtre"];
      if (expertMainBerry && !cyanFixed.includes(expertMainBerry)) {
        expertMainBerry = cyanFixed[0];
        expertSubBerries = cyanFixed.slice(1, 3);
      }
    }
    saveIslandContext();
  }
}

export function setCustomFavoriteBerry(index, berryName) {
  if (index >= 0 && index < 3) {
    customFavoriteBerries[index] = berryName;
    saveIslandContext();
  }
}

export function setExpertMainBerry(b) { expertMainBerry = b; saveIslandContext(); }
export function setExpertSubBerries(arr) { expertSubBerries = arr; saveIslandContext(); }
export function setExpertWeeklyBonus(b) { expertWeeklyBonus = b; saveIslandContext(); }

loadIslandContext();

if (typeof window !== 'undefined') {
  window.setCurrentIsland = setCurrentIsland;
  window.setExpertMainBerry = setExpertMainBerry;
  window.setExpertSubBerries = setExpertSubBerries;
  window.setExpertWeeklyBonus = setExpertWeeklyBonus;
}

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
      subBerries: expertSubBerries,
      useExpertSlots: true,
      isExpertMode: true
    };
  }
  return null;
}

// ============================================================================
// 3. MAX SKILL SEEDS & MEAL PLANNING STATE
// ============================================================================

export let isMaxSkillInvestment = false;
export function getMaxSkillSeeds() {
  if (typeof window !== 'undefined' && window.appState && window.appState.maxSkillSeeds !== undefined) {
    return !!window.appState.maxSkillSeeds;
  }
  return !!isMaxSkillInvestment;
}
export function setMaxSkillInvestment(val) {
  isMaxSkillInvestment = !!val;
  if (typeof window !== 'undefined') {
    window.appState = window.appState || {};
    window.appState.maxSkillSeeds = isMaxSkillInvestment;
  }
  return isMaxSkillInvestment;
}

export function normalizeBenchmarkLevel(val) {
  const s = String(val ?? '60').trim();
  const lower = s.toLowerCase();
  if (['c', 'cur', 'current', 'actual'].includes(lower)) return 'C';
  if (['max', '100'].includes(lower)) return '100';
  return s;
}

export function isCurrentBenchmark(val) {
  return normalizeBenchmarkLevel(val) === 'C';
}

export function resolveBenchmarkLevel(actualLevel, benchmarkLevel = getBenchmarkLevel()) {
  const act = Math.max(1, parseInt(actualLevel, 10) || 1);
  if (!benchmarkLevel || isCurrentBenchmark(benchmarkLevel)) return act;
  const target = benchmarkLevel === 'MAX' ? 100 : (parseInt(benchmarkLevel, 10) || act);
  return Math.max(act, target);
}

export let activeBenchmark = (typeof localStorage !== 'undefined' && localStorage.getItem('pkmn_sleep_benchmark_level'))
  ? normalizeBenchmarkLevel(localStorage.getItem('pkmn_sleep_benchmark_level'))
  : '60';

if (typeof window !== 'undefined') {
  window.appState = window.appState || {};
  if (window.appState.benchmarkLevel === undefined) {
    window.appState.benchmarkLevel = activeBenchmark;
  } else {
    activeBenchmark = normalizeBenchmarkLevel(window.appState.benchmarkLevel);
    window.appState.benchmarkLevel = activeBenchmark;
  }
  if (window.appState.maxSkillSeeds === undefined) {
    window.appState.maxSkillSeeds = isMaxSkillInvestment;
  } else {
    isMaxSkillInvestment = !!window.appState.maxSkillSeeds;
  }
  if (window.appState.activeRoleFilter === undefined) {
    window.appState.activeRoleFilter = 'ALL';
  }
  if (window.appState.plannedMeals === undefined) {
    window.appState.plannedMeals = { 1: null, 2: null, 3: null };
  }
  if (window.appState.selectedMeal === undefined) {
    window.appState.selectedMeal = null;
  }
}

export function getBenchmarkLevel() {
  if (typeof window !== 'undefined' && window.appState && window.appState.benchmarkLevel !== undefined) {
    return normalizeBenchmarkLevel(window.appState.benchmarkLevel);
  }
  return normalizeBenchmarkLevel(activeBenchmark);
}

export function setBenchmark(val) {
  const normalized = normalizeBenchmarkLevel(val);
  activeBenchmark = normalized;
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem('pkmn_sleep_benchmark_level', normalized); } catch (e) {}
  }
  if (typeof window !== 'undefined') {
    window.appState = window.appState || {};
    window.appState.benchmarkLevel = normalized;
  }
  return normalized;
}

export let activeMealIngredients = {}; // Map of { "Ingredient Name": multiplier }
export function setActiveMealIngredients(map) {
  activeMealIngredients = map;
}

// Per-Account Recipe Levels (Lv. 1-70, defaults to Lv. 1 per Serebii exact tables)
export const DEFAULT_RECIPE_LEVEL = 1;
export const MAX_RECIPE_LEVEL_VAL = 70;
export let recipeLevelsMap = {};
const recipeLevelListeners = new Set();
let recipeLevelSyncTimer = null;

export function loadRecipeLevels() {
  if (typeof localStorage === 'undefined') {
    recipeLevelsMap = {};
    return recipeLevelsMap;
  }
  try {
    const raw = localStorage.getItem(getAccountKey('recipe_levels'));
    const parsed = raw ? JSON.parse(raw) : {};
    recipeLevelsMap = (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
  } catch (e) {
    recipeLevelsMap = {};
  }
  return recipeLevelsMap;
}

function saveRecipeLevels() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(getAccountKey('recipe_levels'), JSON.stringify(recipeLevelsMap));
  } catch (e) {}
  if (recipeLevelSyncTimer) clearTimeout(recipeLevelSyncTimer);
  recipeLevelSyncTimer = setTimeout(() => {
    pushStateToServer();
  }, 450);
}

export function subscribeRecipeLevelChanges(fn) {
  if (typeof fn === 'function') recipeLevelListeners.add(fn);
  return () => recipeLevelListeners.delete(fn);
}

export function notifyRecipeLevelsChanged() {
  recipeLevelListeners.forEach(fn => {
    try { fn(recipeLevelsMap); } catch (e) {}
  });
}

export function getRecipeLevel(recipeName) {
  if (!recipeName) return DEFAULT_RECIPE_LEVEL;
  const raw = recipeLevelsMap[recipeName];
  if (raw === undefined || raw === null || raw === '') return DEFAULT_RECIPE_LEVEL;
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n)) return DEFAULT_RECIPE_LEVEL;
  return Math.max(1, Math.min(MAX_RECIPE_LEVEL_VAL, n));
}

export function setRecipeLevel(recipeName, lvl, silent = false) {
  if (!recipeName) return;
  const clamped = Math.max(1, Math.min(MAX_RECIPE_LEVEL_VAL, Math.round(Number(lvl) || DEFAULT_RECIPE_LEVEL)));
  if (clamped === DEFAULT_RECIPE_LEVEL) {
    delete recipeLevelsMap[recipeName];
  } else {
    recipeLevelsMap[recipeName] = clamped;
  }
  saveRecipeLevels();
  if (!silent) notifyRecipeLevelsChanged();
}

export function setAllRecipeLevels(lvl) {
  const clamped = Math.max(1, Math.min(MAX_RECIPE_LEVEL_VAL, Math.round(Number(lvl) || DEFAULT_RECIPE_LEVEL)));
  const list = (typeof window !== 'undefined' && Array.isArray(window.RECIPES_DATA)) ? window.RECIPES_DATA : [];
  if (clamped === DEFAULT_RECIPE_LEVEL) {
    recipeLevelsMap = {};
  } else {
    const next = {};
    list.forEach(r => { if (r && r.name) next[r.name] = clamped; });
    recipeLevelsMap = next;
  }
  saveRecipeLevels();
  notifyRecipeLevelsChanged();
}

export function getRecipeEffectivePower(recipe) {
  if (!recipe) return 0;
  const lvl = getRecipeLevel(recipe.name);
  if (typeof window !== 'undefined' && typeof window.getRecipePowerAtLevel === 'function') {
    return window.getRecipePowerAtLevel(recipe, lvl);
  }
  if (Array.isArray(recipe.levelPowers) && recipe.levelPowers.length >= lvl) {
    return recipe.levelPowers[lvl - 1];
  }
  return Number(recipe.basePower || recipe.baseStrength || 0);
}

export function getAllRecipeEffectivePowersMap() {
  const list = (typeof window !== 'undefined' && Array.isArray(window.RECIPES_DATA)) ? window.RECIPES_DATA : [];
  const out = {};
  list.forEach(r => {
    if (r && r.name) out[r.name] = getRecipeEffectivePower(r);
  });
  return out;
}

loadRecipeLevels();

// ============================================================================
// 3B. GLOBAL BUFFS & HELPING BONUS STATE (PERSISTENT ACROSS ALL TABS)
// ============================================================================

export let isGoodCampActive = (typeof localStorage !== 'undefined' ? localStorage.getItem(getAccountKey('good_camp_active')) === 'true' : false);
export let hbMode = (typeof localStorage !== 'undefined' ? (localStorage.getItem(getAccountKey('hb_mode')) || 'team') : 'team');
export let teammateHBStacks = (typeof localStorage !== 'undefined' ? (parseInt(localStorage.getItem(getAccountKey('teammate_hb_stacks'))) || 0) : 0);
export let soloEnergyMode = (typeof localStorage !== 'undefined' ? (localStorage.getItem(getAccountKey('solo_energy_mode')) || 'max') : 'max');

export function getSoloEnergyMode() {
  return soloEnergyMode === 'decay' ? 'decay' : 'max';
}

export function setSoloEnergyMode(mode) {
  soloEnergyMode = (mode === 'decay' ? 'decay' : 'max');
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(getAccountKey('solo_energy_mode'), soloEnergyMode);
  }
  notifyGlobalBuffsChanged();
}

const buffListeners = new Set();
export function subscribeGlobalBuffs(fn) {
  buffListeners.add(fn);
  return () => buffListeners.delete(fn);
}

export function notifyGlobalBuffsChanged() {
  buffListeners.forEach(fn => {
    try { fn(); } catch (e) { console.error('Buff listener error:', e); }
  });
}

export function getIsGoodCampActive() {
  return isGoodCampActive;
}

export function setIsGoodCampActive(val) {
  isGoodCampActive = !!val;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(getAccountKey('good_camp_active'), isGoodCampActive ? 'true' : 'false');
  }
  notifyGlobalBuffsChanged();
}

export function getHBMode() {
  return hbMode;
}

export function setHBMode(mode) {
  hbMode = (mode === 'solo' ? 'solo' : 'team');
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(getAccountKey('hb_mode'), hbMode);
  }
  notifyGlobalBuffsChanged();
}

export function getTeammateHBStacks() {
  return teammateHBStacks;
}

export function setTeammateHBStacks(count) {
  teammateHBStacks = Math.max(0, Math.min(4, parseInt(count) || 0));
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(getAccountKey('teammate_hb_stacks'), String(teammateHBStacks));
  }
  notifyGlobalBuffsChanged();
}

// Global Base Cooking Pot Capacity (21–87, per-account, synced across Recipes modal & Meal Planner)
export const MIN_BASE_POT = 21;
export const MAX_BASE_POT = 87;
export function getBasePotCapacity() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(getAccountKey('base_pot_capacity'));
      if (raw !== null && raw !== '') {
        const parsed = parseInt(raw, 10);
        if (!isNaN(parsed)) return Math.max(MIN_BASE_POT, Math.min(MAX_BASE_POT, parsed));
      }
    }
  } catch (e) { /* ignore */ }
  return MAX_BASE_POT;
}

export function setBasePotCapacity(val) {
  const clamped = Math.max(MIN_BASE_POT, Math.min(MAX_BASE_POT, parseInt(val, 10) || MAX_BASE_POT));
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(getAccountKey('base_pot_capacity'), String(clamped));
    }
  } catch (e) { /* ignore */ }
  notifyGlobalBuffsChanged();
  return clamped;
}

// ============================================================================
// 4. CROSS-DEVICE STATE SYNC (LOCAL NETWORK SERVER + 1-TAP EXPORT/IMPORT)
// ============================================================================

export const SYNC_STORAGE_KEYS = [
  'global_event_planner',
  'global_event_tab_overrides',
  'team_analysis_main',
  'team_analysis_f2p',
  'prod_comparison_main',
  'prod_comparison_f2p',
  'custom_event_presets',
  'island_area_bonuses_main',
  'island_area_bonuses_f2p',
  'island_area_bonuses',
  'island_context_main',
  'island_context_f2p',
  'candy_snapshot_store_main',
  'candy_snapshot_store_f2p',
  'candy_inventory_main',
  'candy_inventory_f2p',
  'base_pot_capacity_main',
  'base_pot_capacity_f2p',
  'item_inventory_main',
  'item_inventory_f2p',
  'good_camp_active_main',
  'good_camp_active_f2p',
  'hb_mode_main',
  'hb_mode_f2p',
  'teammate_hb_stacks_main',
  'teammate_hb_stacks_f2p',
  'solo_energy_mode_main',
  'solo_energy_mode_f2p',
  'planned_meals_main',
  'planned_meals_f2p',
  'recipe_levels_main',
  'recipe_levels_f2p',
  'pkmn_sleep_benchmark_level',
  'pkmn_sleep_show_level_deltas',
  'comp_picker_saved_filters',
  'active_account'
];

export let serverSyncMeta = {
  connected: false,
  serverIp: null,
  tunnelUrl: null,
  port: 1997,
  lastSyncedAt: null
};

function notifySyncUI() {
  if (typeof window !== 'undefined' && typeof window.updateSyncStatusUI === 'function') {
    window.updateSyncStatusUI(serverSyncMeta);
  }
}

export function buildFullSyncBundle() {
  const storage = {};
  SYNC_STORAGE_KEYS.forEach(k => {
    const val = localStorage.getItem(k);
    if (val !== null) storage[k] = val;
  });

  let mainRoster = [];
  let f2pRoster = [];
  try {
    mainRoster = JSON.parse(localStorage.getItem('pkmn_sleep_roster_main') || localStorage.getItem('pokemon_roster_main') || '[]');
  } catch (e) { }
  try {
    f2pRoster = JSON.parse(localStorage.getItem('pkmn_sleep_roster_f2p') || localStorage.getItem('pokemon_roster_f2p') || '[]');
  } catch (e) { }

  if (currentLoadedRosterAccount === 'main' && globalData && globalData.length > 0) {
    mainRoster = globalData;
  } else if (currentLoadedRosterAccount === 'f2p' && globalData && globalData.length > 0) {
    f2pRoster = globalData;
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    rosters: {
      main: mainRoster,
      f2p: f2pRoster
    },
    storage
  };
}

export async function applyFullSyncBundle(bundle, pushBackToServer = false) {
  if (!bundle || typeof bundle !== 'object') return false;

  if (bundle.rosters) {
    if (Array.isArray(bundle.rosters.main) && bundle.rosters.main.length > 0) {
      const mStr = JSON.stringify(bundle.rosters.main);
      localStorage.setItem('pkmn_sleep_roster_main', mStr);
      localStorage.setItem('pokemon_roster_main', mStr);
    }
    if (Array.isArray(bundle.rosters.f2p) && bundle.rosters.f2p.length > 0) {
      const fStr = JSON.stringify(bundle.rosters.f2p);
      localStorage.setItem('pkmn_sleep_roster_f2p', fStr);
      localStorage.setItem('pokemon_roster_f2p', fStr);
    }
  }

  if (bundle.storage && typeof bundle.storage === 'object') {
    Object.entries(bundle.storage).forEach(([k, v]) => {
      if (v !== null && v !== undefined) {
        localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      }
    });
  }

  activeAccount = localStorage.getItem('active_account') || activeAccount || 'main';
  if (bundle.rosters) {
    const activeImported = activeAccount === 'f2p' ? bundle.rosters.f2p : bundle.rosters.main;
    if (Array.isArray(activeImported) && activeImported.length > 0) {
      globalData = activeImported;
      currentLoadedRosterAccount = activeAccount;
    }
  }
  loadAreaBonuses();
  currentAreaBonus = islandAreaBonuses[currentIsland] || 0;
  if (typeof window !== 'undefined' && typeof window.reloadGlobalEventPlannerUI === 'function') {
    window.reloadGlobalEventPlannerUI();
  }

  if (pushBackToServer) {
    await pushStateToServer();
  }
  return true;
}

export async function pushStateToServer() {
  try {
    const apiBase = (window.location.protocol === 'http:' || window.location.protocol === 'https:') ? '' : 'http://localhost:1997';
    const bundle = buildFullSyncBundle();
    const res = await fetch(`${apiBase}/api/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bundle)
    });
    if (res.ok) {
      const info = await res.json();
      serverSyncMeta.connected = true;
      serverSyncMeta.serverIp = info.serverIp || serverSyncMeta.serverIp;
      serverSyncMeta.port = info.port || 1997;
      serverSyncMeta.lastSyncedAt = Date.now();
      notifySyncUI();
      return true;
    }
  } catch (e) {
    serverSyncMeta.connected = false;
    notifySyncUI();
  }
  return false;
}

export async function pullStateFromServer() {
  try {
    const apiBase = (window.location.protocol === 'http:' || window.location.protocol === 'https:') ? '' : 'http://localhost:1997';
    const res = await fetch(`${apiBase}/api/state`);
    if (!res.ok) return false;

    const payload = await res.json();
    serverSyncMeta.connected = true;
    serverSyncMeta.serverIp = payload.serverIp || null;
    serverSyncMeta.tunnelUrl = payload.tunnelUrl || null;
    serverSyncMeta.port = payload.port || 1997;
    serverSyncMeta.lastSyncedAt = Date.now();

    const serverStorage = payload.storage || {};
    const hasServerStorage = Object.keys(serverStorage).length > 0;

    // Sync rosters from server into localStorage
    if (payload.rosters) {
      if (Array.isArray(payload.rosters.main) && payload.rosters.main.length > 0) {
        const mStr = JSON.stringify(payload.rosters.main);
        localStorage.setItem('pkmn_sleep_roster_main', mStr);
        localStorage.setItem('pokemon_roster_main', mStr);
      }
      if (Array.isArray(payload.rosters.f2p) && payload.rosters.f2p.length > 0) {
        const fStr = JSON.stringify(payload.rosters.f2p);
        localStorage.setItem('pkmn_sleep_roster_f2p', fStr);
        localStorage.setItem('pokemon_roster_f2p', fStr);
      }
    }

    if (hasServerStorage) {
      Object.entries(serverStorage).forEach(([k, v]) => {
        if (v !== null && v !== undefined) {
          // Keep device's own active_account if already chosen locally unless missing
          if (k === 'active_account' && localStorage.getItem('active_account')) return;
          localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
        }
      });
      loadAreaBonuses();
      currentAreaBonus = islandAreaBonuses[currentIsland] || 0;
      if (typeof window !== 'undefined' && typeof window.reloadGlobalEventPlannerUI === 'function') {
        window.reloadGlobalEventPlannerUI();
      }
    } else {
      // Server sync file was empty; seed server with local browser state if any exists
      const hasLocalData = SYNC_STORAGE_KEYS.some(k => localStorage.getItem(k) !== null);
      if (hasLocalData) {
        await pushStateToServer();
      }
    }

    notifySyncUI();
    return true;
  } catch (e) {
    serverSyncMeta.connected = false;
    notifySyncUI();
    return false;
  }
}

const MODIFIER_BADGES_STORAGE_KEY = 'pks_show_modifier_badges_v1';
let showModifierBadges = (() => {
  try {
    const saved = localStorage.getItem(MODIFIER_BADGES_STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  } catch (e) {
    return true;
  }
})();

export function getShowModifierBadges() {
  return !!showModifierBadges;
}

export function setShowModifierBadges(val) {
  showModifierBadges = !!val;
  try {
    localStorage.setItem(MODIFIER_BADGES_STORAGE_KEY, String(showModifierBadges));
  } catch (e) { }
  if (typeof document !== 'undefined' && document.body) {
    document.body.classList.toggle('hide-modifier-badges', !showModifierBadges);
  }
}
