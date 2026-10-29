// ============================================================================
// src/teamAnalysis_ui.js
// Dedicated Team Analysis Tab UI & Interaction Controller
// ============================================================================

import { simulateTeam } from './teamAnalysis.js?v=6';
import { 
  globalData, 
  getAccountKey, 
  ISLAND_DB, 
  currentIsland, 
  islandAreaBonuses, 
  getActiveFavoriteBerries,
  isMaxSkillInvestment,
  activeMealIngredients,
  getExpertSettings
} from './state.js?v=6';
import { slugify, getVal, getSpriteFromMonData } from './excelParser.js?v=6';
import { POKEMON_BASE_STATS, getPokemonStats, MAIN_SKILLS_DB } from './pokemonData.js?v=6';
import { calcProduction } from './calculator.js?v=6';

const TEAM_STORAGE_KEY = 'team_analysis';

const SUBSKILL_ACRONYMS = {
  "Berry Finding S": "BFS",
  "Helping Bonus": "HB",
  "Helping Speed M": "HSM",
  "Helping Speed S": "HSS",
  "Ingredient Finder M": "IFM",
  "Ingredient Finder S": "IFS",
  "Skill Trigger M": "STM",
  "Skill Trigger S": "STS",
  "Skill Level Up M": "SLUM",
  "Skill Level Up S": "SLUS",
  "Inventory Up L": "InvL",
  "Inventory Up M": "InvM",
  "Inventory Up S": "InvS",
  "Sleep EXP Bonus": "SEB",
  "Research EXP Bonus": "REB",
  "Dream Shard Bonus": "DSB",
  "Energy Recovery Bonus": "ERB"
};

function getSubskillBadgeInfo(name) {
  const cleanName = (name || '').trim();
  const acronym = SUBSKILL_ACRONYMS[cleanName] || cleanName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 4);
  const lower = cleanName.toLowerCase();
  let cls = 'sub-white';
  if (['berry finding s', 'helping bonus', 'skill level up m', 'sleep exp bonus', 'energy recovery bonus'].includes(lower)) {
    cls = 'sub-gold';
  } else if (['helping speed m', 'ingredient finder m', 'skill trigger m', 'inventory up l'].includes(lower)) {
    cls = 'sub-silver';
  }
  return { acronym, cls, fullName: cleanName };
}

// Local UI state (initialized with safe defaults, populated dynamically in loadTeamState)
let teamState = {
  island: "Greengrass Isle",
  areaBonus: 0,
  expertBonus: "none", // 'none', 'berry', 'ingredient', 'skill'
  period: "daily", // 'daily' | 'weekly'
  benchmarkLevel: "Actual", // 'Actual', '30', '50', '60', '70', '80', 'MAX'
  sectionVisibility: {
    totalStrength: true,
    berryStats: true,
    ingredientStats: true,
    skillStats: true,
    frequencyInventory: true,
    energyMultiplier: true
  },
  // 5 slots: each is { monNickname: null, overrideLevel: null }
  slots: [
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null },
    { monNickname: null, overrideLevel: null }
  ]
};

let activeSlotPickerIndex = null;

export function initTeamAnalysisTab() {
  loadTeamState();
  setupGlobalControls();
  setupPickerModal();
  renderTeamAnalysisTab();
}

function loadTeamState() {
  try {
    const raw = localStorage.getItem(getAccountKey(TEAM_STORAGE_KEY));
    if (raw) {
      const parsed = JSON.parse(raw);
      teamState = { ...teamState, ...parsed };
      if (!teamState.island && currentIsland) teamState.island = currentIsland;
      if (teamState.areaBonus === undefined && islandAreaBonuses) {
        teamState.areaBonus = islandAreaBonuses[teamState.island] || 0;
      }
      if (!teamState.slots || teamState.slots.length !== 5) {
        teamState.slots = [
          { monNickname: null, overrideLevel: null },
          { monNickname: null, overrideLevel: null },
          { monNickname: null, overrideLevel: null },
          { monNickname: null, overrideLevel: null },
          { monNickname: null, overrideLevel: null }
        ];
      }
    } else {
      // Default slots: populate with first 5 Pokémon from active box if available
      if (globalData && globalData.length > 0) {
        teamState.slots = globalData.slice(0, 5).map(m => ({
          monNickname: getVal(m, 'Nickname') || getVal(m, 'Pokemon'),
          overrideLevel: null
        }));
        while (teamState.slots.length < 5) {
          teamState.slots.push({ monNickname: null, overrideLevel: null });
        }
      }
    }
  } catch(e) {
    console.error("Failed to load teamState:", e);
  }
}

function saveTeamState() {
  try {
    localStorage.setItem(getAccountKey(TEAM_STORAGE_KEY), JSON.stringify(teamState));
  } catch(e) {
    console.error("Failed to save teamState:", e);
  }
}

function setupGlobalControls() {
  // 1. Island Selector
  const islandSelect = document.getElementById('team-island-select');
  if (islandSelect) {
    islandSelect.value = teamState.island;
    islandSelect.addEventListener('change', (e) => {
      teamState.island = e.target.value;
      teamState.areaBonus = islandAreaBonuses[teamState.island] || 0;
      const abInput = document.getElementById('team-area-bonus-input');
      if (abInput) abInput.value = teamState.areaBonus;
      saveTeamState();
      renderTeamAnalysisTab();
    });
  }

  // 2. Area Bonus Input
  const abInput = document.getElementById('team-area-bonus-input');
  if (abInput) {
    abInput.value = teamState.areaBonus;
    abInput.addEventListener('input', (e) => {
      teamState.areaBonus = Math.max(0, Math.min(85, parseInt(e.target.value) || 0));
      saveTeamState();
      renderTeamAnalysisTab();
    });
  }

  // 3. Expert Bonus Toggles
  document.querySelectorAll('#team-expert-toggles .toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#team-expert-toggles .toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      teamState.expertBonus = btn.dataset.val;
      saveTeamState();
      renderTeamAnalysisTab();
    });
  });

  // 4. Period Toggle (Daily vs. Weekly)
  document.querySelectorAll('#team-period-toggles .toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#team-period-toggles .toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      teamState.period = btn.dataset.val;
      saveTeamState();
      renderTeamAnalysisTab();
    });
  });

  // 5. Benchmark Bar
  document.querySelectorAll('#team-benchmark-bar .toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#team-benchmark-bar .toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      teamState.benchmarkLevel = btn.dataset.val;
      saveTeamState();
      renderTeamAnalysisTab();
    });
  });

  // 6. Sync All Pokémon Button
  const syncBtn = document.getElementById('team-sync-benchmarks-btn');
  if (syncBtn) {
    syncBtn.addEventListener('click', () => {
      teamState.slots.forEach(slot => {
        slot.overrideLevel = null;
      });
      saveTeamState();
      renderTeamAnalysisTab();
    });
  }

  // 7. Section Metric Visibility Toggles
  const metricMap = {
    'toggle-metric-total': 'totalStrength',
    'toggle-metric-berry': 'berryStats',
    'toggle-metric-ing': 'ingredientStats',
    'toggle-metric-skill': 'skillStats',
    'toggle-metric-freq': 'frequencyInventory',
    'toggle-metric-energy': 'energyMultiplier'
  };

  Object.entries(metricMap).forEach(([elemId, stateKey]) => {
    const el = document.getElementById(elemId);
    if (el) {
      el.addEventListener('click', () => {
        teamState.sectionVisibility[stateKey] = !teamState.sectionVisibility[stateKey];
        el.classList.toggle('active', teamState.sectionVisibility[stateKey]);
        saveTeamState();
        renderTeamAnalysisTab();
      });
    }
  });
}

let pickerState = {
  sortKey: 'totalStr', // 'totalStr' | 'berryStr' | 'ingYield' | 'skillProcs' | 'level'
  roleFilter: 'all', // 'all' | 'Berries' | 'Ingredients' | 'Skills'
  favBerryOnly: false
};

function setupPickerModal() {
  const modal = document.getElementById('team-picker-modal');
  const closeBtn = document.getElementById('team-picker-close-btn');
  const searchInput = document.getElementById('team-picker-search');

  if (closeBtn && modal) {
    closeBtn.addEventListener('click', () => modal.style.display = 'none');
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.style.display = 'none';
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => renderPickerMonGrid());
  }

  // Sort Pills
  document.querySelectorAll('#team-picker-sort-pills .team-picker-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#team-picker-sort-pills .team-picker-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      pickerState.sortKey = btn.dataset.sort;
      renderPickerMonGrid();
    });
  });

  // Role Filter Pills
  document.querySelectorAll('#team-picker-role-pills .team-picker-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#team-picker-role-pills .team-picker-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      pickerState.roleFilter = btn.dataset.role;
      renderPickerMonGrid();
    });
  });

  // Favorite Berry Filter Toggle
  const favBtn = document.getElementById('team-picker-fav-filter-btn');
  if (favBtn) {
    favBtn.addEventListener('click', () => {
      pickerState.favBerryOnly = !pickerState.favBerryOnly;
      favBtn.classList.toggle('active', pickerState.favBerryOnly);
      renderPickerMonGrid();
    });
  }
}

function openTeamPicker(slotIndex) {
  activeSlotPickerIndex = slotIndex;
  const modal = document.getElementById('team-picker-modal');
  const title = document.getElementById('team-picker-title');
  const search = document.getElementById('team-picker-search');
  const ctxSpan = document.getElementById('team-picker-island-ctx');

  if (title) title.textContent = `Select Pokémon for Slot ${slotIndex + 1}`;
  if (search) search.value = '';

  // Get active island context
  const islandInfo = ISLAND_DB[teamState.island] || ISLAND_DB["Greengrass Isle"];
  const isExpert = islandInfo.expertBonus;
  const favBerries = isExpert ? getActiveFavoriteBerries() : (islandInfo.type === "fixed" ? islandInfo.berries : getActiveFavoriteBerries());

  if (ctxSpan) {
    const berryIcons = favBerries.map(b => `<img src="assets/items/${slugify(b)}berry.png" style="width:14px;height:14px;vertical-align:middle;">`).join(' ');
    ctxSpan.innerHTML = `🏝️ ${teamState.island} (+${teamState.areaBonus}% Bonus) &bull; Fav: ${berryIcons}`;
  }

  if (modal) modal.style.display = 'flex';
  renderPickerMonGrid();
}

function renderPickerMonGrid() {
  const grid = document.getElementById('team-picker-grid');
  const searchInput = document.getElementById('team-picker-search');
  if (!grid) return;
  grid.innerHTML = '';

  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const roster = globalData || [];

  // Island context
  const islandInfo = ISLAND_DB[teamState.island] || ISLAND_DB["Greengrass Isle"];
  const isExpert = islandInfo.expertBonus;
  const favBerries = isExpert ? getActiveFavoriteBerries() : (islandInfo.type === "fixed" ? islandInfo.berries : getActiveFavoriteBerries());

  let expertSettings = null;
  if (teamState.expertBonus !== "none") {
    expertSettings = {
      island: teamState.island,
      bonus: teamState.expertBonus,
      mainBerry: favBerries[0] || "Grepa",
      subBerries: favBerries.slice(1)
    };
  }

  // 1. Calculate production on active island for each roster entry
  const computedList = roster.map(mon => {
    const nick = (getVal(mon, 'Nickname') || getVal(mon, 'Pokemon') || 'Mon').toString().trim();
    const species = getVal(mon, 'Pokemon') || '';
    const stats = getPokemonStats(species);
    if (!stats) return null;

    const actualLevel = parseInt(getVal(mon, 'Level') || mon.level) || 30;
    
    // Resolve level according to active benchmark level
    let effLevel = actualLevel;
    if (teamState.benchmarkLevel !== "Actual") {
      effLevel = teamState.benchmarkLevel === 'MAX' ? 100 : (parseInt(teamState.benchmarkLevel) || actualLevel);
    }

    const nature = getVal(mon, 'Nature') || mon.nature || 'Hardy';
    let rawSubs = getVal(mon, 'Subskills') || mon.subskills || [];
    if (typeof rawSubs === 'string') {
      try { rawSubs = JSON.parse(rawSubs); } catch(e) { rawSubs = []; }
    }
    const unlockedSubs = [];
    const milestoneLevels = [10, 25, 50, 70, 80];
    milestoneLevels.forEach(lvl => {
      if (effLevel >= lvl) {
        const found = rawSubs.find(s => parseInt(s.level) === lvl || (parseInt(s.level) === 75 && lvl === 70) || (parseInt(s.level) === 100 && lvl === 80));
        if (found && found.name) unlockedSubs.push({ level: lvl, name: found.name });
      }
    });

    const ingA = getVal(mon, 'Ingredient A') || mon.ingredients?.[0] || stats.ingredients.lvl1[0]?.name;
    const ingB = getVal(mon, 'Ingredient B') || mon.ingredients?.ing30 || (stats.ingredients.lvl30[0]?.name || ingA);
    const ingC = getVal(mon, 'Ingredient C') || mon.ingredients?.ing60 || (stats.ingredients.lvl60[0]?.name || ingB);
    const evos = parseInt(getVal(mon, 'Evolutions') || mon.evolutions) || 0;
    const seeds = parseInt(getVal(mon, 'Skill Seeds') || mon.skillSeeds) || 0;

    const prod = calcProduction(
      stats.name,
      effLevel,
      nature,
      unlockedSubs,
      ingB,
      ingC,
      evos,
      seeds,
      favBerries,
      teamState.areaBonus,
      isMaxSkillInvestment,
      activeMealIngredients,
      expertSettings
    );

    const isFav = favBerries.includes(stats.berry);
    const totalDailyIng = Object.values(prod.ingYields || {}).reduce((a, b) => a + b, 0);

    return {
      mon,
      nick,
      species,
      level: effLevel,
      actualLevel,
      nature,
      stats,
      berry: stats.berry,
      isFav,
      ingA,
      ingB,
      ingC,
      totalStr: prod.totalStrength || 0,
      berryStr: prod.dailyBerryStrength || 0,
      dailyBerries: parseFloat(prod.totalBerries) || 0,
      ingYield: totalDailyIng,
      ingStr: prod.dailyIngredientStrength || 0,
      skillProcs: parseFloat(prod.expectedSkills) || 0,
      skillStr: prod.dailySkillStrength || 0
    };
  }).filter(Boolean);

  // 2. Filter
  let filtered = computedList.filter(item => {
    // Role filter
    if (pickerState.roleFilter !== 'all' && item.stats.specialty !== pickerState.roleFilter) {
      return false;
    }

    // Favorite berry filter
    if (pickerState.favBerryOnly && !item.isFav) {
      return false;
    }

    // Query match with dynamic skill effect inspection
    if (query) {
      const q = query.toLowerCase().trim();
      const mainSkill = item.stats.main_skill || '';
      
      // Dynamic skill effect inspection from MAIN_SKILLS_DB
      let effectKeywords = [];
      const cleanSkill = mainSkill.split('(')[0].trim();
      const skillEntry = MAIN_SKILLS_DB[cleanSkill]?.[0] || MAIN_SKILLS_DB[mainSkill]?.[0];
      if (skillEntry && skillEntry.components) {
        skillEntry.components.forEach(c => {
          if (c.metric_type === 'energy') effectKeywords.push('energy', 'heal', 'e4e', 'recovery', 'stamina');
          if (c.metric_type === 'berries') effectKeywords.push('berry', 'burst', 'extra berry', 'berries');
          if (c.metric_type === 'item_proc') effectKeywords.push('extra help', 'helpful', 'helper boost', 'tick');
          if (c.metric_type === 'pot_size' || c.metric_type === 'pot_expansion') effectKeywords.push('pot', 'cooking power', 'pot expand', 'pot expansion');
          if (c.metric_type === 'tasty_chance' || c.metric_type === 'extra_tasty_chance' || c.metric_type === 'crit_chance') effectKeywords.push('tasty', 'crit', 'extra tasty', 'tasty chance');
          if (c.metric_type === 'dream_shards') effectKeywords.push('shard', 'dream shards');
          if (c.metric_type === 'ingredients') effectKeywords.push('ingredient magnet', 'ing magnet');
        });
      }

      const text = `${item.nick} ${item.species} ${item.nature} ${item.ingA} ${item.ingB} ${item.ingC} ${mainSkill} ${effectKeywords.join(' ')}`.toLowerCase();
      if (!text.includes(q)) return false;
    }

    return true;
  });

  // 3. Sort
  filtered.sort((a, b) => {
    switch (pickerState.sortKey) {
      case 'berryStr':
        return b.berryStr - a.berryStr;
      case 'ingYield':
        return b.ingYield - a.ingYield;
      case 'skillProcs':
        return b.skillProcs - a.skillProcs;
      case 'level':
        return b.level - a.level;
      case 'totalStr':
      default:
        return b.totalStr - a.totalStr;
    }
  });

  // 4. Render Clear Slot Card first
  const clearCard = document.createElement('div');
  clearCard.className = 'team-picker-card empty-action';
  clearCard.innerHTML = `
    <div style="font-size:1.8rem; margin-bottom:4px;">🗑️</div>
    <strong style="color:#ef4444; font-size:0.85rem;">Clear Slot</strong>
  `;
  clearCard.addEventListener('click', () => {
    if (activeSlotPickerIndex !== null) {
      teamState.slots[activeSlotPickerIndex].monNickname = null;
      teamState.slots[activeSlotPickerIndex].overrideLevel = null;
      saveTeamState();
      document.getElementById('team-picker-modal').style.display = 'none';
      renderTeamAnalysisTab();
    }
  });
  grid.appendChild(clearCard);

  // 5. Render Pokémon Cards
  filtered.forEach(item => {
    const sprite = getSpriteFromMonData(item.mon);
    const card = document.createElement('div');
    card.className = `team-picker-card ${item.isFav ? 'is-favorite-card' : ''}`;

    const favBadge = item.isFav ? `<span class="picker-fav-badge">⭐ Fav</span>` : '';

    const ingIconsHtml = `
      <div style="display:flex; align-items:center; gap:3px;">
        <img src="assets/ingredients/${slugify(item.ingA)}.png" style="width:14px;height:14px;" title="Lv.1: ${item.ingA}">
        <img src="assets/ingredients/${slugify(item.ingB)}.png" style="width:14px;height:14px;" title="Lv.30: ${item.ingB}">
        <img src="assets/ingredients/${slugify(item.ingC)}.png" style="width:14px;height:14px;" title="Lv.60: ${item.ingC}">
      </div>
    `;

    card.innerHTML = `
      ${favBadge}
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
        <img src="${sprite}" style="width:40px; height:40px; object-fit:contain; flex-shrink:0;" onerror="this.src='assets/pokemon/default.png'">
        <div style="overflow:hidden; flex:1;">
          <div style="font-weight:800; font-size:0.85rem; color:#0f172a; white-space:nowrap; text-overflow:ellipsis; overflow:hidden;">${item.nick}</div>
          <div style="font-size:0.72rem; color:#64748b;">
            Lv. ${item.level} &bull; <span style="color:#334155; font-weight:600;">${item.nature}</span>
          </div>
        </div>
      </div>

      <!-- Island Adjusted Strength -->
      <div style="display:flex; justify-content:space-between; align-items:baseline; margin-top:2px;">
        <span style="font-size:0.7rem; font-weight:bold; color:#64748b; text-transform:uppercase;">Strength:</span>
        <strong style="font-size:0.95rem; color:#15803d; font-weight:900;">+${item.totalStr.toLocaleString()}</strong>
      </div>

      <!-- Secondary Metric Line -->
      <div style="display:flex; justify-content:space-between; font-size:0.72rem; color:#475569; margin-top:3px; border-top:1px solid #f1f5f9; padding-top:4px;">
        <span title="Daily Berries">🍓 <strong>${item.dailyBerries.toFixed(1)}</strong></span>
        <span title="Daily Ingredients">🥗 <strong>${item.ingYield.toFixed(1)}</strong></span>
        <span title="Daily Skill Procs">⚡ <strong>${item.skillProcs.toFixed(1)}</strong></span>
      </div>

      <!-- Role & Ingredients Footer -->
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:5px;">
        <span style="font-size:0.68rem; font-weight:700; color:#64748b; text-transform:uppercase;">${item.stats.specialty}</span>
        ${ingIconsHtml}
      </div>
    `;

    card.addEventListener('click', () => {
      if (activeSlotPickerIndex !== null) {
        teamState.slots[activeSlotPickerIndex].monNickname = item.nick;
        teamState.slots[activeSlotPickerIndex].monId = item.mon.id;
        saveTeamState();
        document.getElementById('team-picker-modal').style.display = 'none';
        renderTeamAnalysisTab();
      }
    });

    grid.appendChild(card);
  });
}

export function renderTeamAnalysisTab() {
  const container = document.getElementById('team-slots-grid');
  if (!container) return;

  // 1. Resolve slots against active roster
  const resolvedSlots = teamState.slots.map(s => {
    if (!s.monNickname && !s.monId) return null;
    const mon = (globalData || []).find(m => {
      if (s.monId && m.id === s.monId) return true;
      const n = (getVal(m, 'Nickname') || getVal(m, 'Pokemon') || '').toString().trim();
      return s.monNickname && n.toLowerCase() === s.monNickname.toLowerCase();
    });
    return mon ? { mon, overrideLevel: s.overrideLevel } : null;
  });

  // 2. Resolve island & favorite berries
  const islandInfo = ISLAND_DB[teamState.island] || ISLAND_DB["Greengrass Isle"];
  const isExpert = islandInfo.expertBonus;
  let favBerries = [];
  if (isExpert) {
    favBerries = getActiveFavoriteBerries();
  } else {
    favBerries = islandInfo.type === "fixed" ? islandInfo.berries : getActiveFavoriteBerries();
  }

  // Update Island Berries preview in control bar
  const berriesSlot = document.getElementById('team-island-berries-preview');
  if (berriesSlot) {
    berriesSlot.innerHTML = favBerries.map(b => 
      `<img src="assets/items/${slugify(b)}berry.png" style="width:20px; height:20px; vertical-align:middle;" title="${b}">`
    ).join(' ');
  }

  // 3. Run cross-team simulation
  let expertSettings = null;
  if (teamState.expertBonus !== "none") {
    expertSettings = {
      island: teamState.island,
      bonus: teamState.expertBonus,
      mainBerry: favBerries[0] || "Grepa",
      subBerries: favBerries.slice(1)
    };
  }

  const simResult = simulateTeam(resolvedSlots, {
    island: teamState.island,
    favoriteBerries: favBerries,
    areaBonus: teamState.areaBonus,
    isMaxSkillInvestment,
    activeMealIngredients,
    expertSettings,
    period: teamState.period,
    benchmarkLevel: teamState.benchmarkLevel
  });

  // 4. Render 5-Column Cards
  container.innerHTML = '';
  const vis = teamState.sectionVisibility;

  for (let i = 0; i < 5; i++) {
    const member = simResult.members[i];
    const slotData = teamState.slots[i];
    const card = document.createElement('div');
    card.className = 'team-member-col-card';

    if (!member) {
      // Empty Slot
      card.innerHTML = `
        <div class="team-col-header empty-header">
          <span style="font-size:0.75rem; font-weight:bold; color:#64748b; text-transform:uppercase;">Slot ${i + 1}</span>
          <div style="font-size:2rem; margin:16px 0; color:#cbd5e1;">➕</div>
          <button class="primary-btn team-swap-btn" data-slot="${i}">Select Pokémon</button>
        </div>
      `;
      card.querySelector('.team-swap-btn').addEventListener('click', () => openTeamPicker(i));
      container.appendChild(card);
      continue;
    }

    const cfg = member.config;
    const stats = cfg.stats;
    const sprite = getSpriteFromMonData(cfg.mon);
    const berryName = stats.berry || 'Sitrus';
    const berrySlug = slugify(berryName);
    const berryCount = member.berryPerHelp || (stats.specialty === 'Berries' ? 2 : 1) + (member.hasBFS ? 1 : 0);
    const isFav = member.isFavorite;

    // Render all 5 milestone subskill slots (Lv. 10, 25, 50, 70, 80)
    const milestoneSlots = member.config.allSubskills || [10, 25, 50, 70, 80].map(lvl => {
      const found = cfg.subskills.find(s => s.level === lvl);
      return { level: lvl, name: found ? found.name : null, unlocked: member.level >= lvl };
    });

    const subHTML = milestoneSlots.map(s => {
      if (!s.name) {
        return `<div class="team-subskill-pill sub-locked" title="Lv.${s.level}: Not Unlocked"><span class="sub-lvl">${s.level}</span><span class="sub-code">--</span></div>`;
      }
      const info = getSubskillBadgeInfo(s.name);
      const isUnlocked = s.unlocked;
      const chipClass = isUnlocked ? info.cls : 'sub-locked';
      return `<div class="team-subskill-pill ${chipClass}" title="Lv.${s.level}: ${info.fullName} (${isUnlocked ? 'Active' : 'Locked until Lv.' + s.level})"><span class="sub-lvl">${s.level}</span><span class="sub-code">${info.acronym}</span></div>`;
    }).join('');

    // Ingredient preview chain (A, B, C)
    const ingChainHTML = `
      <div style="display:flex; align-items:center; gap:2px;">
        <img src="assets/ingredients/${slugify(cfg.ingA)}.png" style="width:14px; height:14px;" title="A: ${cfg.ingA}">
        <img src="assets/ingredients/${slugify(cfg.ingB)}.png" style="width:14px; height:14px;" title="B: ${cfg.ingB}">
        <img src="assets/ingredients/${slugify(cfg.ingC)}.png" style="width:14px; height:14px;" title="C: ${cfg.ingC}">
      </div>
    `;

    const berryMultiplier = member.berryMultiplier || (isFav ? 2.0 : 1.0);

    card.innerHTML = `
      <!-- Header -->
      <div class="team-col-header">
        <div style="display:flex; justify-content:space-between; align-items:center; width:100%; margin-bottom:4px;">
          <span style="font-size:0.72rem; font-weight:800; color:#64748b; text-transform:uppercase;">Slot ${i + 1}</span>
          <button class="team-swap-btn" data-slot="${i}">Swap 🔄</button>
        </div>
        <div style="display:flex; align-items:center; gap:6px; width:100%;">
          <img src="${sprite}" style="width:42px; height:42px; object-fit:contain; flex-shrink:0;" onerror="this.src='assets/pokemon/default.png'">
          <div style="display:flex; flex-direction:column; overflow:hidden; flex:1; min-width:0;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:4px;">
              <strong style="font-size:0.9rem; color:#0f172a; white-space:nowrap; text-overflow:ellipsis; overflow:hidden;">${cfg.nickname}</strong>
            </div>
            <div style="font-size:0.72rem; color:#64748b; margin-bottom:2px;">
              Lv.${member.level} ${member.level !== cfg.actualLevel ? `<span style="color:#2563eb; font-weight:bold;">(Proj)</span>` : ''} &bull; <span style="color:#1e293b; font-weight:600;">${cfg.nature}</span>
            </div>
            <!-- Header Native Berry Badge -->
            <div style="display:flex; align-items:center; gap:4px;">
              <span class="team-header-berry-badge ${isFav ? 'fav-berry-glow' : ''}" title="${berryName} Berry (x${berryCount}/help)${isFav ? ` - Island Favorite (${berryMultiplier.toFixed(1)}x)!` : ''}">
                <img src="assets/items/${berrySlug}berry.png" style="width:14px; height:14px; vertical-align:middle;">
                <span>x${berryCount} ${berryName}</span>
                ${isFav ? `<span style="color:#eab308; font-size:0.65rem;">★</span>` : ''}
              </span>
            </div>
          </div>
        </div>
        <!-- Role & Ing Chain -->
        <div style="display:flex; justify-content:space-between; align-items:center; width:100%; margin-top:4px; border-top:1px solid #f1f5f9; padding-top:3px;">
          <div style="font-size:0.68rem; color:#475569; font-weight:700;">${stats.specialty}</div>
          ${ingChainHTML}
        </div>
        <!-- Subskills 5-Milestone Row -->
        <div class="team-subskills-row">
          ${subHTML}
        </div>
      </div>

      <!-- Section: Total Strength -->
      ${vis.totalStrength ? `
        <div class="team-metric-block total-str-block">
          <div style="display:flex; justify-content:space-between; align-items:baseline;">
            <span style="font-size:0.68rem; color:#64748b; font-weight:bold; text-transform:uppercase;">Total Output</span>
            <span style="font-size:1.15rem; font-weight:900; color:#15803d;">
              +${member.totalStrength.toLocaleString()} <span style="font-size:0.68rem; font-weight:bold;">Str</span>
            </span>
          </div>
          <!-- Stacked Contribution Bar -->
          <div class="team-contrib-bar" title="Berry: ${member.berryPct.toFixed(1)}% | Ing: ${member.ingPct.toFixed(1)}% | Skill: ${member.skillPct.toFixed(1)}%">
            <div style="flex: 0 0 ${member.berryPct}%; height:100%; background:#16a34a; min-width:0;"></div>
            <div style="flex: 0 0 ${member.ingPct}%; height:100%; background:#f97316; min-width:0;"></div>
            <div style="flex: 0 0 ${member.skillPct}%; height:100%; background:#3b82f6; min-width:0;"></div>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:0.68rem; color:#64748b; margin-top:2px;">
            <span style="color:#16a34a; font-weight:bold;">${member.berryPct.toFixed(0)}% B</span>
            <span style="color:#f97316; font-weight:bold;">${member.ingPct.toFixed(0)}% I</span>
            <span style="color:#3b82f6; font-weight:bold;">${member.skillPct.toFixed(0)}% S</span>
          </div>
        </div>
      ` : ''}

      <!-- Section: Dedicated Berry Stats (Normalized Structural Order) -->
      ${vis.berryStats ? `
        <div class="team-metric-block berry-stats-block">
          <!-- Top Row: Berry Icon + Count/day on Left, Strength on Right -->
          <div style="display:flex; justify-content:space-between; align-items:flex-start; width:100%; gap:6px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:6px; min-width:0;">
              <img src="assets/items/${berrySlug}berry.png" style="width:24px; height:24px; object-fit:contain; flex-shrink:0;" title="${berryName} Berry">
              <div style="display:flex; align-items:baseline; gap:3px; min-width:0; white-space:nowrap; text-overflow:ellipsis;">
                <strong style="font-size:0.92rem; color:#1e293b;">${member.dailyBerries}</strong>
                <span style="font-size:0.68rem; color:#64748b;">${teamState.period === 'weekly' ? 'berries/wk' : 'berries/day'}</span>
              </div>
            </div>
            <div style="font-size:0.88rem; font-weight:900; color:#16a34a; white-space:nowrap; text-align:right;">
              +${member.berryStrength.toLocaleString()} <span style="font-size:0.68rem; font-weight:bold;">Str</span>
            </div>
          </div>

          <!-- Bottom Row: Favorite Berry Multiplier Badge + Output Share -->
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:2px;">
            <div>
              ${isFav ? `<span class="team-fav-tag" title="Island Favorite Berry Multiplier">⭐ ${berryMultiplier.toFixed(1)}x Fav</span>` : `<span style="font-size:0.65rem; color:#94a3b8; font-weight:600;">1.0x Normal</span>`}
            </div>
            <span style="font-size:0.68rem; font-weight:bold; color:#16a34a; background:#f0fdf4; padding:1px 5px; border-radius:4px;">
              ${member.berryPct.toFixed(0)}% output
            </span>
          </div>
        </div>
      ` : ''}

      <!-- Section: Ingredient Stats (Large Ingredient Icon Grid, Compact, No Text Labels) -->
      ${vis.ingredientStats ? `
        <div class="team-metric-block ingredients-block">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:0.68rem; color:#64748b; font-weight:bold; text-transform:uppercase;">Ingredients</span>
            <span style="font-size:0.75rem; font-weight:bold; color:#f97316;">+${member.ingStrength.toLocaleString()} Str</span>
          </div>
          <div class="team-ing-grid">
            ${member.ingYields.length > 0 ? member.ingYields.map(ing => `
              <div class="team-ing-pill" title="${ing.name}: ${ing.amount.toFixed(1)}${teamState.period === 'weekly' ? '/wk' : '/d'}">
                <img src="assets/ingredients/${slugify(ing.name)}.png" class="team-ing-icon">
                <span class="team-ing-qty">${ing.amount.toFixed(1)}</span>
              </div>
            `).join('') : '<span style="font-size:0.72rem; color:#94a3b8;">No unlocked drops</span>'}
          </div>
        </div>
      ` : ''}

      <!-- Section: Main Skill (Visual Table-Style Block) -->
      ${vis.skillStats ? `
        <div class="team-metric-block skill-stats-block">
          <!-- Line 1: Full skill name and level in accent text (natural wrap, no ellipses) -->
          <div class="team-skill-title" style="white-space: normal; word-break: break-word;">
            ${member.skillName} <span class="skill-lvl-accent">(Lv. ${member.skillLevel})</span>
          </div>

          <!-- Line 2: Bold daily proc frequency (X.XX procs/day) -->
          <div class="team-skill-procs">
            <strong>${member.expectedSkills}</strong> ${teamState.period === 'weekly' ? 'procs/wk' : 'procs/day'}
          </div>

          <!-- Line 3+: Color-Coded Production Breakdown -->
          <div class="team-skill-breakdown">
            ${(member.skillBreakdown && member.skillBreakdown.length > 0) ? member.skillBreakdown.map(sy => {
              const text = sy.formatted || sy.text || '';
              if (text.startsWith('<')) {
                return `<div class="team-skill-line">${text}</div>`;
              }
              let color = '#64748b';
              if (text.includes('🔮') || sy.type === 'berry_zone' || sy.type === 'zone_multiplier') color = '#a855f7';
              else if (text.includes(' Str') || text.includes('(+')) color = '#0ea5e9';
              if (text.includes('Ing/day') || text.includes('Ing/wk')) color = '#10b981';
              if (text.includes('Energy')) color = '#f59e0b';
              if (text.includes('Shards')) color = '#8b5cf6';
              if (text.includes('Pot/day') || text.includes('Pot/wk') || text.includes('Pot Size')) color = '#ef4444';
              if (text.includes('Crit Rate') || text.includes('Tasty Chance')) color = '#ec4899';
              return `<div class="team-skill-line" style="color:${color}; font-weight:bold;">${text}</div>`;
            }).join('') : `<div class="team-skill-line" style="color:#64748b; font-weight:bold;">Varies</div>`}
          </div>
        </div>
      ` : ''}

      <!-- Merged Section: Combined Frequency, Carry Limit & Energy Multiplier Band -->
      ${(vis.frequencyInventory || vis.energyMultiplier) ? `
        <div class="team-metric-block freq-pack-block">
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.72rem; line-height:1.2;">
            <div>
              <span style="color:#64748b;">Freq:</span> <strong style="color:#0f172a;">${member.frequencyFormatted}</strong>
              <span style="color:#94a3b8; font-size:0.65rem; margin-left:3px;">(${member.helpsPerDay}${teamState.period === 'weekly' ? '/w' : '/d'})</span>
            </div>
            <div title="Carry Limit: ${member.inventory} | Time to Full Pack: ~${member.timeToFullPackFormatted}">
              <span style="color:#64748b;">Pack:</span> <strong style="color:#b45309;">${member.inventory} (~${member.timeToFullPackFormatted})</strong>
            </div>
          </div>
          <div class="team-energy-band-row" title="${member.teamEnergyStatus || member.energyMultiplier + 'x Speed'}">
            <span class="team-energy-pill ${member.energyMultiplier >= 2.2 ? 'band-peak' : (member.energyMultiplier >= 1.8 ? 'band-high' : 'band-normal')}">
              ⚡ ${member.teamEnergyStatus || member.energyMultiplier + 'x Speed'}
            </span>
          </div>
        </div>
      ` : ''}
    `;

    card.querySelector('.team-swap-btn').addEventListener('click', () => openTeamPicker(i));
    container.appendChild(card);
  }

  // 5. Update Bottom Team Aggregate Summary Dock
  updateTeamAggregateDock(simResult);
}

function updateTeamAggregateDock(sim) {
  const dailyEl = document.getElementById('team-dock-daily-str');
  const weeklyEl = document.getElementById('team-dock-weekly-str');
  const basketEl = document.getElementById('team-dock-ing-basket');
  const shareBar = document.getElementById('team-dock-share-bar');
  const shareLegend = document.getElementById('team-dock-share-legend');

  if (dailyEl) dailyEl.textContent = `⚡ Daily: ${sim.dailyEquivalentStrength.toLocaleString()} Str`;
  if (weeklyEl) weeklyEl.textContent = `📅 Weekly: ${sim.weeklyEquivalentStrength.toLocaleString()} Str`;

  const buffsEl = document.getElementById('team-dock-buffs');
  if (buffsEl) {
    let buffHtml = '';
    const periodLabel = teamState.period === 'weekly' ? '/wk' : '/d';
    if (sim.totalPotExpansion > 0) {
      buffHtml += `<span style="font-size:0.75rem; font-weight:bold; color:#ef4444; background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.3); border-radius:6px; padding:2px 6px;">🍲 +${sim.totalPotExpansion.toFixed(1)} Pot${periodLabel}</span>`;
    }
    if (sim.totalTastyChance > 0) {
      buffHtml += `<span style="font-size:0.75rem; font-weight:bold; color:#ec4899; background:rgba(236,72,153,0.1); border:1px solid rgba(236,72,153,0.3); border-radius:6px; padding:2px 6px;">✨ +${sim.totalTastyChance.toFixed(1)}% Tasty Chance${periodLabel}</span>`;
    }
    if (buffHtml) {
      buffsEl.style.display = 'flex';
      buffsEl.innerHTML = buffHtml;
    } else {
      buffsEl.style.display = 'none';
      buffsEl.innerHTML = '';
    }
  }

  // Consolidated Ingredient Basket
  if (basketEl) {
    if (sim.ingredientBasket.length > 0) {
      basketEl.innerHTML = sim.ingredientBasket.map(item => `
        <div class="team-basket-chip">
          <img src="assets/ingredients/${slugify(item.name)}.png" style="width:18px; height:18px;">
          <span>${item.name}: <strong>${item.qty.toFixed(0)}</strong></span>
        </div>
      `).join('');
    } else {
      basketEl.innerHTML = `<span style="color:#94a3b8; font-size:0.85rem;">No ingredients produced by current team slots.</span>`;
    }
  }

  // Team Contribution Share Bar (5 segments)
  const slotColors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];
  if (shareBar && shareLegend) {
    shareBar.innerHTML = '';
    shareLegend.innerHTML = '';

    sim.members.forEach((m, idx) => {
      const share = m ? m.teamSharePct : 0;
      const col = slotColors[idx];
      const nick = m ? m.config.nickname : `Slot ${idx + 1}`;

      // Segment
      const seg = document.createElement('div');
      seg.style.width = `${share}%`;
      seg.style.background = col;
      seg.style.height = '100%';
      seg.title = `${nick}: ${share.toFixed(1)}%`;
      shareBar.appendChild(seg);

      // Legend Item
      const leg = document.createElement('div');
      leg.style.display = 'flex';
      leg.style.alignItems = 'center';
      leg.style.gap = '4px';
      leg.style.fontSize = '0.75rem';
      leg.style.color = '#334155';
      leg.innerHTML = `
        <span style="width:10px; height:10px; border-radius:2px; background:${col}; display:inline-block;"></span>
        <span><strong>${nick}:</strong> ${share.toFixed(1)}%</span>
      `;
      shareLegend.appendChild(leg);
    });
  }
}
