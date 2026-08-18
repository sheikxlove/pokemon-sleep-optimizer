// ============================================================================
// src/ui.js
// UI Rendering and DOM Interactions
// ============================================================================

import {
  globalData,
  activeHighlights,
  toggleActiveHighlight,
  clearActiveHighlights,
  currentView,
  toggleCurrentView,
  sortColumn,
  sortDirection,
  setSortColumn,
  setSortDirection,
  toggleSortDirection,
  activeModalSlot,
  setActiveModalSlot,
  draftCandyList,
  isDraftDirty,
  updateCandyCountDraft,
  setGlobalData,
  clearRoster,
  EVOLUTION_FAMILY_MAP
} from './state.js?v=4';

import { slugify, getVal, getSpriteFromMonData } from './excelParser.js?v=4';
import { calcProduction, INGREDIENT_BASE_STRENGTH } from "./calculator.js?v=4";
import { POKEMON_BASE_STATS, getPokemonStats } from "./pokemonData.js?v=4";
import { runIngredientOptimizer, runRecipeRecommender, runAnchorOptimizer } from './optimizer.js?v=4';

export function getToggleVal(groupId) {
  const group = document.getElementById(groupId);
  if (!group) return null;
  const active = group.querySelector('.toggle-btn.active');
  return active ? active.dataset.val : null;
}

export function setupToggleGroup(groupId, callback = null) {
  const group = document.getElementById(groupId);
  if (!group) return;
  const btns = group.querySelectorAll('.toggle-btn');
  btns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      btns.forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      if (callback) callback();
    });
  });
}

export function switchTab(targetId) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  const targetBtn = document.querySelector(`.tab-btn[data-target="${targetId}"]`);
  if (targetBtn) targetBtn.classList.add('active');

  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active-tab'));
  const targetContent = document.getElementById(targetId);
  if (targetContent) targetContent.classList.add('active-tab');

  if (targetId === 'bag-tab') renderCandyBagTab();
  if (targetId === 'ingredient-tab') renderIngredientIconGrid();
  if (targetId === 'meal-tab') renderRecipeGrid();
  if (targetId === 'recommender-tab') runRecipeRecommender();
  if (targetId === 'custom-team-tab') runAnchorOptimizer();
}

export function toggleMainView() {
  const trackContainer = document.getElementById('infographic-container');
  const tableSection = document.getElementById('roster-table-section');
  const toggleBtn = document.getElementById('view-toggle-btn');
  
  toggleCurrentView();

  if (currentView === 'track') {
    if (trackContainer) trackContainer.style.display = 'block';
    if (tableSection) tableSection.style.display = 'none';
    if (toggleBtn) toggleBtn.textContent = '📋 Switch to Data Table View';
  } else {
    if (trackContainer) trackContainer.style.display = 'none';
    if (tableSection) tableSection.style.display = 'block';
    if (toggleBtn) toggleBtn.textContent = '📈 Switch to Track Map View';
  }
}

export function updateDraftStatusBanner() {
  const banner = document.getElementById('bag-status-banner');
  if (!banner) return;
  if (isDraftDirty) {
    banner.textContent = "⚠️ Unsaved Edits (Click 'Save Changes' to Commit)";
    banner.className = "bag-status-dirty";
  } else {
    banner.textContent = "✓ Inventory is Saved";
    banner.className = "bag-status-clean";
  }
}

export function renderCandyBagTab() {
  const itemsContainer = document.getElementById('bag-items-grid');
  const candiesContainer = document.getElementById('bag-candies-grid');
  const searchInput = document.getElementById('bag-candy-search');
  const sortSelect = document.getElementById('bag-sort-select');
  if (!itemsContainer || !candiesContainer) return;

  const itemStore = JSON.parse(localStorage.getItem('item_inventory') || '{"current":{}}');
  const fallbackItems = typeof window.DEFAULT_ITEM_INVENTORY !== 'undefined' ? window.DEFAULT_ITEM_INVENTORY : {};
  const itemsObj = itemStore.current || fallbackItems;

  itemsContainer.innerHTML = '';
  const handy = itemsObj.handy_candies || {};

  itemsContainer.innerHTML += `
    <div class="bag-item-card">
      <img src="assets/items/handy_candy_s.png" class="bag-item-icon" >
      <div class="bag-item-info">
        <span class="bag-item-name">Handy Candy S</span>
        <span class="bag-item-sub">${handy.handy_candy_s?.count || 0} items (${handy.handy_candy_s?.totalCandies || 0} candies)</span>
      </div>
      <span class="bag-item-count" style="margin-left:auto;">${handy.handy_candy_s?.totalCandies || 0}</span>
    </div>
    <div class="bag-item-card">
      <img src="assets/items/handy_candy_m.png" class="bag-item-icon" >
      <div class="bag-item-info">
        <span class="bag-item-name">Handy Candy M</span>
        <span class="bag-item-sub">${handy.handy_candy_m?.count || 0} items (${handy.handy_candy_m?.totalCandies || 0} candies)</span>
      </div>
      <span class="bag-item-count" style="margin-left:auto;">${handy.handy_candy_m?.totalCandies || 0}</span>
    </div>
    <div class="bag-item-card">
      <img src="assets/items/handy_candy_l.png" class="bag-item-icon" >
      <div class="bag-item-info">
        <span class="bag-item-name">Handy Candy L</span>
        <span class="bag-item-sub">${handy.handy_candy_l?.count || 0} items (${handy.handy_candy_l?.totalCandies || 0} candies)</span>
      </div>
      <span class="bag-item-count" style="margin-left:auto;">${handy.handy_candy_l?.totalCandies || 0}</span>
    </div>
  `;

  const types = itemsObj.type_candies || {};
  Object.keys(types).forEach(typeKey => {
    const tData = types[typeKey];
    if (tData.totalCandies > 0) {
      itemsContainer.innerHTML += `
        <div class="bag-item-card" style="border-left: 4px solid #2563eb;">
          <img src="assets/items/${typeKey}_candy.png" class="bag-item-icon" >
          <div class="bag-item-info">
            <span class="bag-item-name" style="text-transform: capitalize;">${typeKey}-Type Candy</span>
            <span class="bag-item-sub">${tData.s} Small, ${tData.m} Medium</span>
          </div>
          <span class="bag-item-count" style="background:#059669; margin-left:auto;">${tData.totalCandies}</span>
        </div>`;
    }
  });

  candiesContainer.innerHTML = '';
  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const sortOption = sortSelect ? sortSelect.value : 'count-desc';

  let displayList = draftCandyList.filter(item => {
    const textToSearch = `#${item.dex} ${item.species}`.toLowerCase();
    return !query || textToSearch.includes(query);
  });

  displayList.sort((a, b) => {
    if (sortOption === 'dex-asc') return a.dex - b.dex;
    if (sortOption === 'dex-desc') return b.dex - a.dex;
    if (sortOption === 'count-desc') return b.count - a.count || a.dex - b.dex;
    if (sortOption === 'count-asc') return a.count - b.count || a.dex - b.dex;
    if (sortOption === 'name-asc') return a.species.localeCompare(b.species);
    if (sortOption === 'name-desc') return b.species.localeCompare(a.species);
    return 0;
  });

  displayList.forEach(item => {
    const dexStr = String(item.dex).padStart(3, '0');
    const sprite = `assets/pokemon/${dexStr}.png`;

    const card = document.createElement('div');
    card.className = 'bag-candy-card';
    card.innerHTML = `
      <span class="bag-candy-dex">#${dexStr}</span>
      <img src="${sprite}" class="bag-candy-sprite" >
      <span class="bag-candy-title">${item.species}</span>
      <div class="bag-candy-controls">
        <button class="bag-btn-adjust" data-family="${item.familyId}" data-delta="-20">-20</button>
        <input type="number" class="bag-candy-input" data-family="${item.familyId}" value="${item.count}">
        <button class="bag-btn-adjust" data-family="${item.familyId}" data-delta="20">+20</button>
      </div>
    `;
    candiesContainer.appendChild(card);
  });

  // Attach event listeners instead of using inline onclick/onchange
  candiesContainer.querySelectorAll('.bag-btn-adjust').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const familyId = e.target.dataset.family;
      const delta = parseInt(e.target.dataset.delta);
      const item = draftCandyList.find(i => i.familyId === familyId);
      if (item) {
        updateCandyCountDraft(familyId, item.count + delta);
        renderCandyBagTab();
      }
    });
  });

  candiesContainer.querySelectorAll('.bag-candy-input').forEach(input => {
    input.addEventListener('change', (e) => {
      const familyId = e.target.dataset.family;
      const num = parseInt(e.target.value) || 0;
      updateCandyCountDraft(familyId, num);
      renderCandyBagTab();
    });
  });

  updateDraftStatusBanner();
}

export function renderIngredientIconGrid() {
  const grid = document.getElementById('ingredient-icon-grid');
  const valInput = document.getElementById('selected-ingredient-val');
  if (!grid) return;

  if (!globalData || globalData.length === 0) {
    grid.innerHTML = '';
    runIngredientOptimizer();
    return;
  }

  grid.innerHTML = '';
  const ingredientsSet = new Set();

  globalData.forEach(mon => {
    ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach(key => {
      const name = getVal(mon, key);
      const amt = parseFloat(getVal(mon, key.replace('Ingredient', 'Amount'))) || 0;
      if (name && amt > 0) ingredientsSet.add(name);
    });
  });

  const sortedIngs = Array.from(ingredientsSet).sort();

  const globalBtn = document.createElement('div');
  globalBtn.className = 'ing-icon-btn global-card active';
  globalBtn.dataset.val = 'GLOBAL_ALL';
  globalBtn.innerHTML = `<span style="font-size:1.4rem;">🌟</span><span>All Ingredients</span>`;
  globalBtn.addEventListener('click', () => {
    document.querySelectorAll('#ingredient-icon-grid .ing-icon-btn').forEach(b => b.classList.remove('active'));
    globalBtn.classList.add('active');
    if (valInput) valInput.value = 'GLOBAL_ALL';
    runIngredientOptimizer();
  });
  grid.appendChild(globalBtn);

  sortedIngs.forEach(ing => {
    const btn = document.createElement('div');
    btn.className = 'ing-icon-btn';
    btn.dataset.val = ing;
    btn.innerHTML = `<img src="assets/ingredients/${slugify(ing)}.png" ><span>${ing}</span>`;
    btn.addEventListener('click', () => {
      document.querySelectorAll('#ingredient-icon-grid .ing-icon-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (valInput) valInput.value = ing;
      runIngredientOptimizer();
    });
    grid.appendChild(btn);
  });

  if (valInput) valInput.value = 'GLOBAL_ALL';
  runIngredientOptimizer();
}

export function renderRecipeGrid() {
  const cat = getToggleVal('meal-category-toggles');
  const grid = document.getElementById('recipe-icon-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const filtered = cat === 'ALL' ? window.RECIPES_DATA : window.RECIPES_DATA.filter(r => r.category === cat);
  
  filtered.forEach(recipe => {
    const btn = document.createElement('div');
    btn.className = 'recipe-icon-btn';
    btn.title = `${recipe.name} (${recipe.potSize} Pot)`;
    btn.dataset.val = recipe.name;
    btn.innerHTML = `<img src="assets/recipes/${recipe.image}" >`;
    btn.addEventListener('click', () => {
      document.querySelectorAll('.recipe-icon-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const valElem = document.getElementById('selected-recipe-val');
      if (valElem) valElem.value = recipe.name;
      displaySelectedRecipeInfo();
    });
    grid.appendChild(btn);
  });

  if (filtered.length > 0) {
    grid.firstChild.classList.add('active');
    const valElem = document.getElementById('selected-recipe-val');
    if (valElem) valElem.value = filtered[0].name;
    displaySelectedRecipeInfo();
  } else {
    const card = document.getElementById('selected-recipe-card');
    if (card) card.style.display = 'none';
  }
}

export function displaySelectedRecipeInfo() {
  const valElem = document.getElementById('selected-recipe-val');
  const selectedName = valElem ? valElem.value : '';
  const recipe = window.RECIPES_DATA.find(r => r.name === selectedName);
  const card = document.getElementById('selected-recipe-card');
  if (!recipe || !card) { if (card) card.style.display = 'none'; return; }
  card.style.display = 'flex';
  
  let ingListHTML = '';
  Object.keys(recipe.ingredients).forEach(ing => {
    ingListHTML += `<div class="recipe-ing-chip"><img src="assets/ingredients/${slugify(ing)}.png" ><span>${ing}: <strong>${recipe.ingredients[ing]}</strong>/cook</span></div>`;
  });

  card.innerHTML = `
    <img src="assets/recipes/${recipe.image}" class="recipe-card-img" >
    <div class="recipe-card-info">
      <h4>${recipe.name}</h4>
      <p class="recipe-meta">Pot Size: <strong>${recipe.potSize}</strong> &bull; Max Power: <strong>${(recipe.maxPower || recipe.basePower).toLocaleString()}</strong></p>
      <div class="recipe-ingredients-flex">${ingListHTML}</div>
    </div>`;
}

export function openMonPickerModal(slotIndex) {
  setActiveModalSlot(slotIndex);
  const numSpan = document.getElementById('modal-slot-num');
  const searchInput = document.getElementById('modal-mon-search');
  const modal = document.getElementById('mon-picker-modal');

  if (numSpan) numSpan.textContent = slotIndex;
  if (searchInput) searchInput.value = '';
  if (modal) modal.style.display = 'flex';
  renderModalMonGrid();
}

export function closeMonPickerModal() {
  const modal = document.getElementById('mon-picker-modal');
  if (modal) modal.style.display = 'none';
}

export function renderModalMonGrid() {
  const container = document.getElementById('modal-mon-grid');
  const searchInput = document.getElementById('modal-mon-search');
  if (!container) return;

  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
  container.innerHTML = '';

  const monGroupMap = {};
  globalData.forEach(mon => {
    const nick = (getVal(mon, 'Nickname') || getVal(mon, 'Pokemon') || 'Mon').toString().trim();
    if (!monGroupMap[nick]) monGroupMap[nick] = mon;
  });

  const sortedList = Object.values(monGroupMap).sort((a, b) => {
    const dexA = parseInt(getVal(a, 'National Dex #') || getVal(a, 'Dex')) || 9999;
    const dexB = parseInt(getVal(b, 'National Dex #') || getVal(b, 'Dex')) || 9999;
    return dexA - dexB;
  });

  sortedList.forEach(mon => {
    const nick = getVal(mon, 'Nickname') || getVal(mon, 'Pokemon');
    const species = getVal(mon, 'Pokemon') || '';
    const dex = getVal(mon, 'National Dex #') || getVal(mon, 'Dex') || '---';
    const spec = getVal(mon, 'Specialty') || '';

    const textToSearch = `${dex} ${nick} ${species} ${spec}`.toLowerCase();
    if (query && !textToSearch.includes(query)) return;

    const sprite = getSpriteFromMonData(mon);
    const ingA = getVal(mon, 'Ingredient A') || '';
    const ingB = getVal(mon, 'Ingredient B') || '';
    const ingC = getVal(mon, 'Ingredient C') || '';

    let ingHTML = '<div class="modal-ing-row">';
    if (ingA) ingHTML += `<img src="assets/ingredients/${slugify(ingA)}.png" title="${ingA}" >`;
    if (ingB) ingHTML += `<img src="assets/ingredients/${slugify(ingB)}.png" title="${ingB}" >`;
    if (ingC) ingHTML += `<img src="assets/ingredients/${slugify(ingC)}.png" title="${ingC}" >`;
    ingHTML += '</div>';

    const card = document.createElement('div');
    card.className = 'modal-mon-card';
    card.innerHTML = `
      <span class="modal-dex-badge">#${String(dex).padStart(3, '0')}</span>
      <img src="${sprite}" class="modal-mon-sprite" >
      <span class="modal-mon-nick">${nick}</span>
      <span class="modal-mon-species">${species}</span>
      ${spec ? `<span class="modal-mon-spec">${spec}</span>` : ''}
      ${ingHTML}
    `;

    card.addEventListener('click', () => selectMonForSlot(nick));
    container.appendChild(card);
  });
}

export function selectMonForSlot(nick) {
  const valInput = document.getElementById(`slot-mon-val-${activeModalSlot}`);
  const displayBtn = document.getElementById(`slot-name-display-${activeModalSlot}`);
  if (valInput) valInput.value = nick;
  if (displayBtn) displayBtn.textContent = nick;
  closeMonPickerModal();
  updateSlotDisplay(activeModalSlot);
}

export function clearSlot(slotIndex) {
  const valInput = document.getElementById(`slot-mon-val-${slotIndex}`);
  const displayBtn = document.getElementById(`slot-name-display-${slotIndex}`);
  if (valInput) valInput.value = '';
  if (displayBtn) displayBtn.textContent = '-- Open Slot --';
  updateSlotDisplay(slotIndex);
}

export function updateSlotDisplay(slotIndex) {
  const valInput = document.getElementById(`slot-mon-val-${slotIndex}`);
  const spriteImg = document.getElementById(`slot-sprite-${slotIndex}`);
  const readout = document.getElementById(`slot-ing-readout-${slotIndex}`);
  if (!spriteImg || !readout) return;

  const nick = valInput ? valInput.value : '';
  readout.innerHTML = '';

  if (!nick) {
    spriteImg.src = 'assets/pokemon/default.png';
    readout.innerHTML = '<span style="font-size:0.7rem; color:#94a3b8; font-weight:600;">Open for Auto-Fill</span>';
    return;
  }

  const statusVal = getToggleVal(`slot-status-toggles-${slotIndex}`) || 'Current';
  const entries = globalData.filter(m => (getVal(m, 'Nickname') || getVal(m, 'Pokemon')) === nick);

  let monEntry = null;
  if (statusVal === 'Current') {
    monEntry = entries.find(e => (getVal(e, 'Status') || '').toLowerCase() === 'current') || entries[0];
  } else {
    const targetLvl = parseInt(statusVal);
    monEntry = entries.find(e => parseInt(getVal(e, 'Level')) === targetLvl) || entries.find(e => (getVal(e, 'Status') || '').toLowerCase() === 'current') || entries[0];
  }

  if (monEntry) {
    spriteImg.src = getSpriteFromMonData(monEntry);
    const targetLvl = statusVal === 'Current' ? (parseInt(getVal(monEntry, 'Level')) || 30) : parseInt(statusVal);

    ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach((k, idx) => {
      const ingName = getVal(monEntry, k);
      const amt = parseFloat(getVal(monEntry, k.replace('Ingredient', 'Amount'))) || 0;
      if (ingName && amt > 0) {
        const isLocked = (idx === 1 && targetLvl < 30) || (idx === 2 && targetLvl < 60);
        readout.innerHTML += `
          <div class="slot-ing-item ${isLocked ? 'locked-ing' : ''}">
            <img src="assets/ingredients/${slugify(ingName)}.png" >
            ${ingName}: ${amt.toFixed(1)}/d ${isLocked ? `(Lv.${idx === 1 ? 30 : 60})` : ''}
          </div>`;
      }
    });
  }
}

export let activeBenchmark = '60';
export function setBenchmark(val) {
  activeBenchmark = val;
  document.querySelectorAll('#benchmark-toggles .toggle-btn').forEach(b => b.classList.remove('active'));
  const activeBtn = document.querySelector(`#benchmark-toggles .toggle-btn[data-val="${val}"]`);
  if (activeBtn) activeBtn.classList.add('active');
  renderApp();
}
window.setBenchmark = setBenchmark;

export function handleFilterChange() { renderApp(); }

export function getFilteredData() {
  const monGroupMap = {};
  globalData.forEach(mon => {
    const statusVal = (getVal(mon, 'Status') || '').toString().trim().toLowerCase();
    const nickname = (getVal(mon, 'Nickname') || getVal(mon, 'Pokemon') || 'Mon').toString().trim();
    if (!monGroupMap[nickname]) monGroupMap[nickname] = [];
    monGroupMap[nickname].push({ mon, statusVal });
  });

  const finalRows = [];
  Object.keys(monGroupMap).forEach(nickname => {
    const entries = monGroupMap[nickname];
    let match = entries.find(e => e.statusVal === 'current') || entries[0];
    if (match) finalRows.push(match.mon);
  });
  return finalRows;
}

export function renderApp() { 
  const data = getFilteredData(); 
  renderFilterChips(data); 
  renderTrackMap(data); 
  renderRosterTable(data); 
}

export function renderFilterChips(data) {
  const filterSection = document.getElementById('filter-section');
  const chipsContainer = document.getElementById('ingredient-filter-chips');
  if (!chipsContainer || !filterSection) return;

  chipsContainer.innerHTML = '';
  const uniqueIngredients = new Set();
  data.forEach(mon => { 
    ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach(key => { 
      const name = getVal(mon, key); 
      const amt = parseFloat(getVal(mon, key.replace('Ingredient', 'Amount'))) || 0; 
      if (name && amt > 0) uniqueIngredients.add(name); 
    }); 
  });

  if (uniqueIngredients.size === 0) { filterSection.style.display = 'none'; return; }
  filterSection.style.display = 'block';

  uniqueIngredients.forEach(ingName => {
    const chip = document.createElement('div');
    chip.className = `filter-chip ${activeHighlights.has(ingName) ? 'active' : ''}`;
    chip.innerHTML = `<img src="assets/ingredients/${slugify(ingName)}.png" style="width:28px;height:28px; display:block; margin:0 auto;" title="${ingName}" >`;
    chip.addEventListener('click', () => { 
      toggleActiveHighlight(ingName);
      renderApp(); 
    });
    chipsContainer.appendChild(chip);
  });
}

export function clearFilters() { clearActiveHighlights(); renderApp(); }

export function renderTrackMap(data) {
  const container = document.getElementById('production-tracks-container');
  if (!container) return;
  container.innerHTML = '';
  const ingredientMap = {};

  data.forEach(mon => {
    const species = getVal(mon, 'Pokemon') || 'Mon'; 
    const nickname = getVal(mon, 'Nickname') || species;

    ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach(key => {
      const ingName = getVal(mon, key); 
      const amt = parseFloat(getVal(mon, key.replace('Ingredient', 'Amount'))) || 0;
      if (ingName && amt > 0) { 
        if (!ingredientMap[ingName]) ingredientMap[ingName] = []; 
        ingredientMap[ingName].push({ nickname, species, amount: amt, monRef: mon }); 
      }
    });
  });

  let uniqueIngredients = Object.keys(ingredientMap);
  if (activeHighlights.size > 0) uniqueIngredients = uniqueIngredients.filter(ing => activeHighlights.has(ing));
  if (uniqueIngredients.length === 0) { container.innerHTML = '<p>No matching tracks.</p>'; return; }

  const tiers = ['tier-1', 'tier-2', 'tier-3', 'tier-4'];

  uniqueIngredients.forEach(ingName => {
    const producers = ingredientMap[ingName]; 
    producers.sort((a, b) => a.amount - b.amount);

    // Dynamic Scale Calculation per Ingredient Track
    const trackPeakYield = Math.max(...producers.map(p => p.amount), 0);
    const maxScale = Math.max(Math.ceil(trackPeakYield / 10) * 10, 10);
    const step = maxScale / 4;
    const tickValues = [0, Math.round(step), Math.round(step * 2), Math.round(step * 3), maxScale];

    const ingIcon = `assets/ingredients/${slugify(ingName)}.png`;
    const rowElem = document.createElement('div'); 
    rowElem.className = 'track-row';

    let rowHTML = `
      <div class="track-icon-wrapper">
        <img src="${ingIcon}" class="track-ing-icon" alt="${ingName}" title="${ingName}" >
      </div>
      <div class="track-line-wrapper">
        <div class="scale-ticks">${tickValues.map(t => `<span>${t}</span>`).join('')}</div>
        <div class="track-line"></div>`;

    let lastPos = -100;
    let currentTierIdx = 0;

    producers.forEach(p => {
      const percentPos = Math.min((p.amount / maxScale) * 100, 98); 
      const monSprite = getSpriteFromMonData(p.monRef);

      // Node collision prevention by checking distance to previous node
      if (Math.abs(percentPos - lastPos) < 5) {
        currentTierIdx = (currentTierIdx + 1) % tiers.length;
      } else {
        currentTierIdx = 0;
      }
      lastPos = percentPos;

      const tierClass = tiers[currentTierIdx];

      rowHTML += `
        <div class="pokemon-node ${tierClass}" style="left: ${percentPos.toFixed(1)}%;" title="${p.nickname}: ${p.amount.toFixed(1)}/day">
          <img src="${monSprite}" class="node-sprite" >
          <div class="node-identifier-box">
            <span class="node-nickname">${p.nickname}</span>
            <span class="node-amount">${p.amount.toFixed(1)}/d</span>
          </div>
        </div>`;
    });
    rowElem.innerHTML = rowHTML + `</div>`; 
    container.appendChild(rowElem);
  });
}

export function renderRosterTable(data) {
  const tbody = document.getElementById('roster-table-body'); 
  if (!tbody) return;
  tbody.innerHTML = '';
  if (!data || data.length === 0) { tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:20px;">Please upload your roster.xlsx file above to populate your Pokémon data.</td></tr>'; return; }
  
  let baseFiltered = data;
  if (activeHighlights.size > 0) baseFiltered = data.filter(mon => activeHighlights.has(getVal(mon, 'Ingredient A')) || activeHighlights.has(getVal(mon, 'Ingredient B')) || activeHighlights.has(getVal(mon, 'Ingredient C')));
  
  let filteredDataRows = baseFiltered.map((mon, idx) => {
    const species = getVal(mon, 'Pokemon') || '';
    const stats = getPokemonStats(species);
    const lvl = parseInt(getVal(mon, 'Level')) || 30;
    
    let simLvl = lvl;
    if (activeBenchmark !== 'Current') {
      simLvl = Math.max(lvl, parseInt(activeBenchmark) || lvl);
    }

    const nature = getVal(mon, 'Nature') || 'Hardy';
    let subskills = [];
    try { subskills = JSON.parse(getVal(mon, 'Subskills') || '[]'); } catch(e) {}
    
    let sim;
    if (stats) {
      sim = calcProduction(species, simLvl, nature, subskills, getVal(mon, 'Ingredient B'), getVal(mon, 'Ingredient C'), parseInt(getVal(mon, 'Evolutions')) || 0, parseInt(getVal(mon, 'Skill Seeds')) || 0);
    }
    
    return {
      globalIdx: globalData.indexOf(mon),
      mon: mon,
      dex: parseInt(getVal(mon, 'National Dex #') || getVal(mon, 'Dex')) || 9999,
      species: species,
      nickname: getVal(mon, 'Nickname') || species,
      level: lvl,
      simLvl: simLvl,
      nature: nature,
      subskills: subskills,
      statusVal: getVal(mon, 'Status'),
      stats: stats,
      calcBerries: sim ? parseFloat(sim.totalBerries) : 0,
      dailyBerryStr: sim ? sim.dailyBerryStrength : 0,
      calcSkills: sim ? parseFloat(sim.expectedSkills) : 0,
      dailySkillStr: sim ? sim.dailySkillStrength : 0,
      ingredientCount: sim ? sim.slotYields.reduce((sum, slot) => sum + (slot ? slot.amount : 0), 0) : 0,
      dailyIngStr: sim ? sim.dailyIngredientStrength : 0,
      strNum: sim ? (sim.dailyBerryStrength + sim.dailyIngredientStrength + sim.dailySkillStrength) : 0,
      simulatedSlotYields: sim ? sim.slotYields : []
    };
  });

  filteredDataRows.sort((a, b) => {
    let valA, valB;
    if (sortColumn === 'dex') { valA = parseInt(getVal(a, 'National Dex #') || getVal(a, 'Dex')) || 9999; valB = parseInt(getVal(b, 'National Dex #') || getVal(b, 'Dex')) || 9999; }
    else if (['amtA', 'amtB', 'amtC'].includes(sortColumn)) { const key = sortColumn.replace('amt', 'Amount '); valA = parseFloat(getVal(a, key)) || 0; valB = parseFloat(getVal(b, key)) || 0; }
    else { const colMap = { species: 'Pokemon', nickname: 'Nickname', level: 'Level', status: 'Status' }; valA = (getVal(a, colMap[sortColumn]) || '').toString().toLowerCase(); valB = (getVal(b, colMap[sortColumn]) || '').toString().toLowerCase(); }
    switch (sortColumn) {
      case 'dex': valA = a.dex; valB = b.dex; break;
      case 'species': valA = a.species.toLowerCase(); valB = b.species.toLowerCase(); break;
      case 'berries': valA = a.calcBerries; valB = b.calcBerries; break;
      case 'skills': valA = a.calcSkills; valB = b.calcSkills; break;
      case 'totalStr': valA = a.strNum; valB = b.strNum; break;
      case 'ingredientCount': valA = a.ingredientCount; valB = b.ingredientCount; break;
      default: valA = a.dex; valB = b.dex;
    }
    if (valA < valB) return sortDirection === 'asc' ? -1 : 1; if (valA > valB) return sortDirection === 'asc' ? 1 : -1; return 0;
  });

  document.querySelectorAll('.sortable-th').forEach(th => {
    th.classList.remove('active-sort'); const icon = th.querySelector('.sort-icon'); if (icon) icon.textContent = '↕';
    if (th.getAttribute('data-sort-col') === sortColumn) { th.classList.add('active-sort'); if (icon) icon.textContent = sortDirection === 'asc' ? '▲' : '▼'; }
  });

  const SUBSKILL_ABBREVS = {
    "Berry Finding S": "BFS", "Helping Bonus": "HB", "Helping Speed M": "HSM", "Helping Speed S": "HSS",
    "Ingredient Finder M": "IFM", "Ingredient Finder S": "IFS", "Skill Trigger M": "STM", "Skill Trigger S": "STS",
    "Skill Level Up M": "SLUM", "Skill Level Up S": "SLUS", "Inventory Up L": "InvL", "Inventory Up M": "InvM", "Inventory Up S": "InvS",
    "Sleep EXP Bonus": "SleepEXP", "Dream Shard Bonus": "DSB", "Energy Recovery Bonus": "ERB", "Research EXP Bonus": "ResEXP"
  };

  let htmlStr = '';
  filteredDataRows.forEach(row => {
    // Berry Column
    const berryName = row.stats ? row.stats.berry : '';
    const berryHTML = `
      <div style="display:flex; flex-direction:column; gap:2px; font-size:0.85rem;">
        <div style="display:flex; align-items:center; gap:4px;">
          <img src="assets/items/${slugify(berryName)}berry.png" style="width:20px;height:20px;" onerror="this.src='assets/items/sitrusberry.png'" />
          <strong>${row.calcBerries > 0 ? row.calcBerries.toFixed(1) : '---'}</strong>
        </div>
        <span style="font-size:0.8rem; color:#16a34a; font-weight:bold;">+${Math.floor(row.dailyBerryStr).toLocaleString()} Str</span>
      </div>
    `;

    // Main Skill Column
    let cleanSkillName = row.stats ? row.stats.main_skill : '';
    if (cleanSkillName && cleanSkillName.includes("(")) {
      const match = cleanSkillName.match(/\((.*?)\)/);
      if (match) cleanSkillName = match[1];
    }
    const skillLvl = row.skillLevel || 1;
    let skillYieldStr = '';
    
    if (row.skillValue > 0) {
      if (row.skillType === "strength") {
        skillYieldStr = `<span style="font-size:0.8rem; color:#0ea5e9; font-weight:bold;">+${Math.floor(row.dailySkillStr).toLocaleString()} Str</span>`;
      } else {
        skillYieldStr = `<span style="font-size:0.8rem; color:#10b981; font-weight:bold;">Yield: ${row.skillValue} ${row.skillType}</span>`;
      }
    } else {
       skillYieldStr = `<span style="font-size:0.8rem; color:#64748b; font-weight:bold;">Varies</span>`;
    }

    const skillHTML = `
      <div style="display:flex; flex-direction:column; gap:2px; font-size:0.85rem;">
        <div style="font-size:0.7rem; color:#64748b; line-height:1; font-weight:bold; white-space:nowrap;">${cleanSkillName} <span style="color:#0ea5e9;">(Lv. ${skillLvl})</span></div>
        <div style="display:flex; align-items:center; gap:4px;">
          <strong>${row.calcSkills > 0 ? row.calcSkills.toFixed(2) : '---'}</strong> procs
        </div>
        ${skillYieldStr}
      </div>
    `;
    
    // Consolidated Ingredients Column
    const aggIngs = {};
    if (row.ingredientCount > 0 && row.simulatedSlotYields) {
      row.simulatedSlotYields.forEach(sy => {
        if (!sy || sy.amount <= 0) return;
        if (!aggIngs[sy.name]) aggIngs[sy.name] = { amount: 0, strength: 0 };
        aggIngs[sy.name].amount += sy.amount;
        aggIngs[sy.name].strength += sy.amount * (INGREDIENT_BASE_STRENGTH[sy.name] || sy.value || 0);
      });
    }

    let ingHTML = `<div style="display:flex; flex-direction:column; gap:4px;">`;
    if (Object.keys(aggIngs).length > 0) {
      Object.entries(aggIngs).forEach(([iName, iData]) => {
        ingHTML += `
          <div style="display:flex; align-items:center; gap:6px; font-size:0.85rem; background:#f8fafc; padding:2px 6px; border-radius:6px; border:1px solid #e2e8f0; width:fit-content;">
            <img src="assets/ingredients/${slugify(iName)}.png" style="width:20px;height:20px;" />
            <strong style="width:32px;">${iData.amount.toFixed(1)}</strong>
            <span style="font-size:0.75rem; color:#d97706; font-weight:bold; margin-left:8px;">+${Math.floor(iData.strength).toLocaleString()}</span>
          </div>
        `;
      });
    } else {
      ingHTML += `<span style="color:#94a3b8; font-size:0.85rem;">---</span>`;
    }
    ingHTML += `</div>`;

    // Species Column: Ingredient Slots Preview
    const ingA = getVal(row.mon, 'Ingredient A') || (row.stats ? row.stats.ingredient : '');
    const ingB = getVal(row.mon, 'Ingredient B') || ingA;
    const ingC = getVal(row.mon, 'Ingredient C') || ingA;
    const slots = [ { lvl: 1, name: ingA }, { lvl: 30, name: ingB }, { lvl: 60, name: ingC } ];
    let ingPreviewHTML = `<div style="display:flex; gap:2px; margin-right:6px;">`;
    slots.forEach(slot => {
       const isLocked = row.simLvl < slot.lvl;
       const filter = isLocked ? `opacity:0.35; filter:grayscale(100%);` : ``;
       ingPreviewHTML += `<img src="assets/ingredients/${slugify(slot.name)}.png" style="width:22px;height:22px; ${filter}" title="${slot.name} (Lv ${slot.lvl})" />`;
    });
    ingPreviewHTML += `</div>`;

    // Species Column: Nature & Badges
    const natureHTML = `<span style="background:#e2e8f0; color:#334155; padding:2px 4px; border-radius:4px; font-weight:bold; font-size:0.65rem;">${row.nature}</span>`;
    let subskillHTML = '';
    row.subskills.forEach((sk) => {
       const isLocked = sk.level > row.simLvl;
       const filter = isLocked ? `opacity:0.4; filter:grayscale(100%);` : ``;
       const abbrev = SUBSKILL_ABBREVS[sk.name] || sk.name;
       subskillHTML += `<span style="background:#dbeafe; color:#1d4ed8; padding:2px 4px; border-radius:4px; font-weight:bold; font-size:0.6rem; white-space:nowrap; ${filter}" title="${sk.name} (Lv ${sk.level})">${abbrev}</span>`;
    });

    // Total Strength Gauge
    const totalStrNum = row.strNum || 1;
    const bPct = (row.dailyBerryStr / totalStrNum) * 100;
    const iPct = (row.dailyIngStr / totalStrNum) * 100;
    const sPct = (row.dailySkillStr / totalStrNum) * 100;
    const gaugeHTML = `
      <div style="display:flex; width:100%; height:6px; border-radius:3px; overflow:hidden; background:#e2e8f0; margin-top:4px;">
        <div style="width:${bPct}%; background:#16a34a;" title="Berry: ${bPct.toFixed(1)}%"></div>
        <div style="width:${iPct}%; background:#d97706;" title="Ingredient: ${iPct.toFixed(1)}%"></div>
        <div style="width:${sPct}%; background:#0ea5e9;" title="Skill: ${sPct.toFixed(1)}%"></div>
      </div>
    `;

    htmlStr += `
      <tr>
        <td>#${String(row.dex).padStart(3, '0')}</td>
        <td>
          <div style="display:flex; align-items:center; gap:10px;">
            <img src="${getSpriteFromMonData(row.mon)}" class="table-mon-icon" style="width:36px;height:36px;" >
            <div style="display:flex; flex-direction:column; justify-content:center; gap:3px;">
              <!-- Row 1: Nickname and Level -->
              <div style="display:flex; align-items:center; gap:6px;">
                <strong style="font-size:0.95rem; color:#1e293b; line-height:1;">${row.nickname}</strong>
                <span style="font-size:0.75rem; color:#64748b; font-weight:bold; line-height:1;">Lv. ${row.level} ${row.simLvl > row.level ? `<span style="color:#2563eb;">(Proj. ${row.simLvl})</span>` : ''}</span>
              </div>
              <!-- Row 2: Ingredients and Nature -->
              <div style="display:flex; align-items:center; gap:6px;">
                ${ingPreviewHTML}
                ${natureHTML}
              </div>
              <!-- Row 3: Subskills -->
              <div style="display:flex; align-items:center; gap:4px;">
                ${subskillHTML}
              </div>
            </div>
          </div>
        </td>
        <td>${berryHTML}</td>
        <td>${skillHTML}</td>
        <td>
          <div style="display:flex; flex-direction:column; min-width:80px;">
            <strong style="color:#15803d; font-size:1.1rem;">${Math.floor(row.strNum).toLocaleString()}</strong>
            ${gaugeHTML}
          </div>
        </td>
        <td>${ingHTML}</td>
        <td style="text-align:right;">
          <div style="display:inline-flex; gap:6px; align-items:center;">
            <a href="#" onclick="openEditMonModal(${row.globalIdx}); return false;" style="color:#2563eb; font-size:0.8rem; text-decoration:none; font-weight:bold;">Edit</a>
            <span style="color:#cbd5e1; font-size:0.8rem;">|</span>
            <a href="#" onclick="deleteRosterMon(${row.globalIdx}); return false;" style="color:#ef4444; font-size:0.8rem; text-decoration:none; font-weight:bold;">Delete</a>
          </div>
        </td>
      </tr>
    `;
  });
  tbody.innerHTML = htmlStr;
}

export function setupTableSortListeners() { 
  const select = document.getElementById('sort-select');
  const dirBtn = document.getElementById('sort-dir-btn');
  
  if (select) {
    select.addEventListener('change', (e) => {
      setSortColumn(e.target.value);
      updateActiveSortLabel();
      renderApp();
    });
  }
  
  if (dirBtn) {
    dirBtn.addEventListener('click', () => {
      setSortDirection(sortDirection === 'desc' ? 'asc' : 'desc');
      dirBtn.textContent = sortDirection === 'desc' ? '▼ Desc' : '▲ Asc';
      updateActiveSortLabel();
      renderApp();
    });
  }
}

function updateActiveSortLabel() {
  const select = document.getElementById('sort-select');
  const label = document.getElementById('active-sort-label');
  if (!select || !label) return;
  const colName = select.options[select.selectedIndex].text;
  const dirName = sortDirection === 'desc' ? '(High to Low)' : '(Low to High)';
  label.textContent = `Sorted by: ${colName} ${dirName}`;
}

export function exportInfographic() { 
  const target = document.getElementById('infographic-container');
  if (!target) return;
  window.html2canvas(target, { scale: 2, useCORS: true, backgroundColor: '#ffffff' }).then(canvas => { 
    const link = document.createElement('a'); 
    link.download = `pokemon-sleep-map.png`; 
    link.href = canvas.toDataURL('image/png'); 
    link.click(); 
  }); 
}

const NATURES = {
  "Hardy": "", "Lonely": "(+Spd, -Energy)", "Brave": "(+Spd, -EXP)", "Adamant": "(+Spd, -Ing)", "Naughty": "(+Spd, -Skill)",
  "Bold": "(+Energy, -Spd)", "Docile": "", "Relaxed": "(+Energy, -EXP)", "Impish": "(+Energy, -Ing)", "Lax": "(+Energy, -Skill)",
  "Timid": "(+EXP, -Spd)", "Hasty": "(+EXP, -Energy)", "Serious": "", "Jolly": "(+EXP, -Ing)", "Naive": "(+EXP, -Skill)",
  "Modest": "(+Ing, -Spd)", "Mild": "(+Ing, -Energy)", "Quiet": "(+Ing, -EXP)", "Bashful": "", "Rash": "(+Ing, -Skill)",
  "Calm": "(+Skill, -Spd)", "Gentle": "(+Skill, -Energy)", "Sassy": "(+Skill, -EXP)", "Careful": "(+Skill, -Ing)", "Quirky": ""
};


const SUBSKILLS = [
  "Berry Finding S", "Helping Bonus", "Helping Speed S", "Helping Speed M",
  "Ingredient Finder S", "Ingredient Finder M", "Skill Trigger S", "Skill Trigger M",
  "Skill Level Up S", "Skill Level Up M", "Inventory Up S", "Inventory Up M", "Inventory Up L",
  "Sleep EXP Bonus", "Research EXP Bonus", "Dream Shard Bonus"
];

let selectedNature = "Hardy";
let selectedIngs = { 1: null, 30: null, 60: null };
let selectedSubskills = { 10: null, 25: null, 50: null, 75: null, 100: null };let activeSubslot = null;
  
function renderSubskillPool() {
  const pool = document.getElementById('subskill-pool');
  if (!pool) return;
  pool.innerHTML = '';
  
  // Group by Effect
  const subskillGroups = {
    "Production": ["Berry Finding S", "Ingredient Finder M", "Ingredient Finder S"],
    "Speed & Support": ["Helping Bonus", "Helping Speed M", "Helping Speed S"],
    "Skill": ["Skill Trigger M", "Skill Trigger S", "Skill Level Up M", "Skill Level Up S"],
    "Inventory": ["Inventory Up L", "Inventory Up M", "Inventory Up S"],
    "Bonus": ["Sleep EXP Bonus", "Research EXP Bonus", "Dream Shard Bonus"]
  };
  
  const rarityColors = {
    "Berry Finding S": "gold", "Helping Bonus": "gold", "Skill Level Up M": "gold", "Sleep EXP Bonus": "gold", "Research EXP Bonus": "gold", "Dream Shard Bonus": "gold",
    "Helping Speed M": "silver", "Ingredient Finder M": "silver", "Skill Trigger M": "silver", "Skill Level Up S": "silver", "Inventory Up L": "silver",
    "Helping Speed S": "white", "Ingredient Finder S": "white", "Skill Trigger S": "white", "Inventory Up M": "white", "Inventory Up S": "white"
  };
  
  const styles = {
    "gold": { bg: '#fef08a', border: '#ca8a04', text: '#854d0e' },
    "silver": { bg: '#e2e8f0', border: '#94a3b8', text: '#334155' },
    "white": { bg: '#ffffff', border: '#cbd5e1', text: '#475569' }
  };
  
  const usedMap = {}; // name -> activeSlot
  Object.entries(selectedSubskills).forEach(([lvl, name]) => {
    if (name) usedMap[name] = lvl;
  });
  
  Object.entries(subskillGroups).forEach(([groupName, skills]) => {
    const groupDiv = document.createElement('div');
    groupDiv.style.marginBottom = '8px';
    groupDiv.innerHTML = `<div style="font-size:0.7rem; font-weight:bold; color:#64748b; margin-bottom:4px; text-transform:uppercase;">${groupName}</div>`;
    const chipContainer = document.createElement('div');
    chipContainer.style.display = 'flex';
    chipContainer.style.flexWrap = 'wrap';
    chipContainer.style.gap = '6px';
    
    skills.forEach(skill => {
      const chip = document.createElement('div');
      chip.style.padding = '4px 8px';
      chip.style.borderRadius = '12px';
      chip.style.fontSize = '0.75rem';
      chip.style.fontWeight = 'bold';
      chip.style.cursor = 'pointer';
      
      const rStyle = styles[rarityColors[skill]];
      const usedLvl = usedMap[skill];
      
      if (usedLvl) {
        chip.style.background = rStyle.bg;
        chip.style.border = `1px solid ${rStyle.border}`;
        chip.style.color = rStyle.text;
        chip.style.boxShadow = '0 0 0 2px #3b82f6';
        chip.innerHTML = `<span style="background:#3b82f6; color:white; padding:1px 4px; border-radius:4px; margin-right:4px;">Lv. ${usedLvl}</span>${skill}`;
      } else {
        chip.style.background = rStyle.bg;
        chip.style.border = `1px solid ${rStyle.border}`;
        chip.style.color = rStyle.text;
        chip.textContent = skill;
      }
      
      chip.addEventListener('click', () => {
        if (usedLvl) {
          // Unassign
          selectedSubskills[usedLvl] = null;
        } else {
          // Assign to lowest available
          const levels = [10, 25, 50, 75, 100];
          for (let l of levels) {
            if (!selectedSubskills[l]) {
              selectedSubskills[l] = skill;
              break;
            }
          }
        }
        renderSubskillPool();
        updateAddMonPreview();
      });
      
      chipContainer.appendChild(chip);
    });
    groupDiv.appendChild(chipContainer);
    pool.appendChild(groupDiv);
  });
}

export function handleSpeciesSelect(speciesName) {
  const stats = getPokemonStats(speciesName);
  if (!stats) return;

  // Set Evolution Button bounds based on family
  const slug = (speciesName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const familyId = EVOLUTION_FAMILY_MAP[slug] || `${slug}_family`;
  const familySize = Object.keys(EVOLUTION_FAMILY_MAP).filter(k => EVOLUTION_FAMILY_MAP[k] === familyId).length || 1;
  const maxEvos = Math.max(0, familySize - 1);
  
  document.querySelectorAll('.evo-btn').forEach(b => {
    const val = parseInt(b.dataset.val) || 0;
    if (val <= maxEvos) {
      b.style.display = 'inline-block';
    } else {
      b.style.display = 'none';
      b.classList.remove('active');
    }
  });

  // 1. Sprite
  const dex = String(stats.dex || '').padStart(3, '0');
  const spriteUrl = dex ? `assets/pokemon/${dex}.png` : `assets/pokemon/${slugify(speciesName)}.png`;
  const spriteEl = document.getElementById('add-mon-sprite');
  if (spriteEl) {
    spriteEl.src = spriteUrl;
    spriteEl.style.display = 'block';
  }

  // 2. Ingredients
  function renderIngOptions(lvl, options) {
    let html = '';
    options.forEach((opt, idx) => {
      html += `<div class="add-mon-ing-opt ${idx===0 ? 'active' : ''}" data-name="${opt.name}" data-lvl="${lvl}" style="display:flex; align-items:center; gap:4px; justify-content:center; cursor:pointer; padding:2px 4px; border-radius:16px; ${idx===0 ? 'background:#bfdbfe; border:1px solid #3b82f6;' : 'background:#f1f5f9; border:1px solid transparent;'}">
        <img src="assets/ingredients/${slugify(opt.name)}.png" style="width:24px;height:24px;" title="${opt.name}">
        <span style="font-size:0.75rem;font-weight:bold;color:#1e293b;">${opt.count}</span>
      </div>`;
    });
    return html;
  }

  const lvl1 = stats.ingredients.lvl1 || [];
  const ingAEl = document.getElementById('ing-img-A');
  if (ingAEl && lvl1.length > 0) {
    selectedIngs[1] = lvl1[0].name;
    ingAEl.innerHTML = renderIngOptions(1, lvl1);
  }

  const lvl30 = stats.ingredients.lvl30 || [];
  const ingBEl = document.getElementById('ing-img-B');
  if (ingBEl && lvl30.length > 0) {
    selectedIngs[30] = lvl30[0].name;
    ingBEl.innerHTML = renderIngOptions(30, lvl30);
  }

  const lvl60 = stats.ingredients.lvl60 || [];
  const ingCEl = document.getElementById('ing-img-C');
  if (ingCEl && lvl60.length > 0) {
    selectedIngs[60] = lvl60[0].name;
    ingCEl.innerHTML = renderIngOptions(60, lvl60);
  }
  
  document.querySelectorAll('.add-mon-ing-opt').forEach(opt => {
    opt.addEventListener('click', (e) => {
      const lvl = parseInt(opt.dataset.lvl);
      const name = opt.dataset.name;
      selectedIngs[lvl] = name;
      opt.parentElement.querySelectorAll('.add-mon-ing-opt').forEach(sibling => {
        sibling.style.background = 'transparent';
        sibling.style.border = '1px solid transparent';
        sibling.classList.remove('active');
      });
      opt.style.background = '#bfdbfe';
      opt.style.border = '1px solid #3b82f6';
      opt.classList.add('active');
      updateAddMonPreview();
    });
  });
}

export function updateAddMonPreview() {
  try {
    const species = document.getElementById('add-mon-species').value.trim();
    const level = parseInt(document.getElementById('add-mon-level').value) || 30;
    
    const evoBtn = document.querySelector('.evo-btn.active');
    const evos = evoBtn ? parseInt(evoBtn.dataset.val) : 0;
    
    const seedBtn = document.querySelector('.seed-btn.active');
    const seeds = seedBtn ? parseInt(seedBtn.dataset.val) : 0;
    
    const stats = getPokemonStats(species);
    if (!stats) return;

    const subskills = [];
    Object.entries(selectedSubskills).forEach(([lvl, name]) => {
      if (name) subskills.push({ level: parseInt(lvl), name });
    });

    const sim = calcProduction(stats.name, level, selectedNature, subskills, selectedIngs[30], selectedIngs[60], evos, seeds);
    
    // Update Berries
    document.getElementById('live-berries').textContent = Number(sim.totalBerries).toFixed(1);
    document.getElementById('live-berry-icon').src = `assets/items/${slugify(stats.berry)}berry.png`;
    document.getElementById('live-berry-name').textContent = stats.berry;
    document.getElementById('live-berry-str').textContent = `+${Math.floor(sim.dailyBerryStrength).toLocaleString()} Str`;

    // Update Skills
    document.getElementById('live-skills').textContent = Number(sim.expectedSkills).toFixed(2);
    document.getElementById('live-skill-name').textContent = stats.main_skill;
    document.getElementById('live-skill-rate').textContent = `Rate: ${Number((sim.skillRate || 0) * 100).toFixed(1)}%`;

    // Aggregate Ingredients
    const ingMap = {};
    sim.slotYields.forEach(sy => {
      if (!sy) return;
      if (!ingMap[sy.name]) ingMap[sy.name] = { count: 0 };
      ingMap[sy.name].count += sy.amount;
    });
    
    let ingHTML = '';
    Object.entries(ingMap).forEach(([name, data]) => {
      ingHTML += `<div style="display:flex;align-items:center;gap:4px;background:#475569;padding:2px 6px;border-radius:4px;"><img src="assets/ingredients/${slugify(name)}.png" style="width:16px;"><strong style="color:white;font-size:0.75rem;">${data.count.toFixed(1)}</strong></div>`;
    });
    document.getElementById('live-ings').innerHTML = ingHTML || '<span style="color:#94a3b8;">--</span>';
    document.getElementById('live-ing-str').textContent = `+${Math.floor(sim.dailyIngredientStrength).toLocaleString()} Str`;
    document.getElementById('live-ing-rate').textContent = `Rate: ${Number(sim.ingRate || 0).toFixed(1)}%`;

    // Update Total
    document.getElementById('live-str').textContent = Math.floor(sim.dailyBerryStrength + sim.dailyIngredientStrength + sim.dailySkillStrength).toLocaleString();
  } catch (err) {
    console.error("Auto-populate error:", err);
  }
}

export function setupAddMonModal() {
  const nGrid = document.getElementById('add-mon-nature-grid');
  if (nGrid) {
    nGrid.innerHTML = '';
    const natureCategories = {
      "Speed Up (+Spd)": ["Adamant", "Lonely", "Brave", "Naughty"],
      "Energy Up (+Eng)": ["Bold", "Relaxed", "Impish", "Lax"],
      "EXP Up (+EXP)": ["Timid", "Hasty", "Jolly", "Naive"],
      "Ingredient Up (+Ing)": ["Modest", "Mild", "Quiet", "Rash"],
      "Skill Up (+Skill)": ["Calm", "Gentle", "Sassy", "Careful"],
      "Neutral": ["Hardy", "Docile", "Serious", "Bashful", "Quirky"]
    };
    
    Object.entries(natureCategories).forEach(([cat, names]) => {
      const catDiv = document.createElement('div');
      catDiv.style.marginBottom = '6px';
      catDiv.innerHTML = `<div style="font-size:0.7rem; font-weight:bold; color:#64748b; margin-bottom:4px;">${cat}</div>`;
      
      const grid = document.createElement('div');
      grid.style.display = 'grid';
      grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
      grid.style.gap = '6px';
      
      names.forEach(n => {
        const eff = NATURES[n];
        const chip = document.createElement('div');
        chip.className = 'nature-chip';
        if (n === selectedNature) chip.classList.add('active');
        chip.innerHTML = `<strong>${n}</strong>${eff ? `<br><span style="font-size:0.6rem;">${eff}</span>` : ''}`;
        chip.addEventListener('click', () => {
          nGrid.querySelectorAll('.nature-chip').forEach(c => c.classList.remove('active'));
          chip.classList.add('active');
          selectedNature = n;
          document.getElementById('add-mon-nature-label').innerHTML = `<strong>${n}</strong> ${eff}`;
          nGrid.style.display = 'none';
          updateAddMonPreview();
        });
        grid.appendChild(chip);
      });
      catDiv.appendChild(grid);
      nGrid.appendChild(catDiv);
    });
    
    document.getElementById('add-mon-nature-toggle').addEventListener('click', () => {
      nGrid.style.display = nGrid.style.display === 'none' ? 'flex' : 'none';
    });
  }

  // Species autocomplete binding
  const spInput = document.getElementById('add-mon-species');
  if (spInput) {
    spInput.addEventListener('input', () => {
      const val = spInput.value.toLowerCase().trim();
      const dropdown = document.getElementById('add-mon-autocomplete');
      dropdown.innerHTML = '';
      if (!val) { dropdown.style.display = 'none'; return; }
      
      const exactMatch = Object.keys(POKEMON_BASE_STATS).find(k => k.toLowerCase() === val);
      if (exactMatch) {
        handleSpeciesSelect(exactMatch);
        updateAddMonPreview();
      } else {
        updateAddMonPreview(); // Will naturally clear preview if invalid
      }
      
      const matches = Object.keys(POKEMON_BASE_STATS).filter(k => k.toLowerCase().includes(val));
      if (matches.length > 0) {
        dropdown.style.display = 'block';
        matches.forEach(m => {
          const div = document.createElement('div');
          div.style.padding = '8px'; div.style.cursor = 'pointer';
          div.textContent = m;
          div.addEventListener('click', () => {
            spInput.value = m;
            dropdown.style.display = 'none';
            handleSpeciesSelect(m);
            updateAddMonPreview();
          });
          div.addEventListener('mouseover', () => div.style.background = '#f1f5f9');
          div.addEventListener('mouseout', () => div.style.background = 'white');
          dropdown.appendChild(div);
        });
      } else {
        dropdown.style.display = 'none';
      }
    });

    document.addEventListener('click', (e) => {
      if (e.target !== spInput) {
        const dropdown = document.getElementById('add-mon-autocomplete');
        if (dropdown) dropdown.style.display = 'none';
      }
    });
  }

  document.querySelectorAll('.evo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.evo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateAddMonPreview();
    });
  });

  document.querySelectorAll('.seed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.seed-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateAddMonPreview();
    });
  });
  
  ['add-mon-level'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', updateAddMonPreview);
      el.addEventListener('input', updateAddMonPreview);
    }
  });

  const autoPopBtn = document.getElementById('auto-populate-btn');
  if (autoPopBtn) {
    autoPopBtn.addEventListener('click', (e) => {
      e.preventDefault();
      console.log("⚡ Auto-Populate Button Clicked! Extracting modal values...");
      try {
        updateAddMonPreview(); // This function extracts all active modal values and updates DOM
        console.log("✅ Auto-Populate Production calculation complete and UI updated!");
      } catch (err) {
        console.error("❌ Error during Auto-Populate calculation or element binding:", err);
      }
    });
  }
}


export let editingMonIndex = null;

export function openAddMonModal() {
  editingMonIndex = null;
  const m = document.getElementById('add-mon-modal');
  if (m) m.style.display = 'flex';
  document.getElementById('add-mon-title').textContent = 'Add New Pokémon';
  // Reset fields
  document.getElementById('add-mon-species').value = '';
  document.getElementById('add-mon-nick').value = '';
  document.getElementById('add-mon-level').value = 30;
  
  document.querySelectorAll('.evo-btn').forEach(b => {
    b.classList.remove('active');
    b.style.display = 'none';
  });
  document.querySelector('.evo-btn[data-val="0"]').classList.add('active');
  document.querySelector('.evo-btn[data-val="0"]').style.display = 'inline-block';
  
  document.querySelectorAll('.seed-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('.seed-btn[data-val="0"]').classList.add('active');
  selectedNature = "Hardy";
  document.getElementById('add-mon-nature-label').textContent = "Hardy";
  
  selectedSubskills = { 10: null, 25: null, 50: null, 75: null, 100: null };
  renderSubskillPool();

  document.getElementById('live-berries').textContent = '0.0';
  document.getElementById('live-skills').textContent = '0.0';
  document.getElementById('live-ings').innerHTML = '<span style="color:#94a3b8;">--</span>';
  document.getElementById('live-str').textContent = '0';
  setupAddMonModal();
}

export function closeAddMonModal() {
  const m = document.getElementById('add-mon-modal');
  if (m) m.style.display = 'none';
}


export function handleSaveNewMon() {
  const species = document.getElementById('add-mon-species').value.trim();
  if (!species || !getPokemonStats(species)) {
    alert("Please select a valid Pokémon species.");
    return;
  }
  
  const nick = document.getElementById('add-mon-nick').value.trim() || species;
  const level = parseInt(document.getElementById('add-mon-level').value) || 30;
  
  const evoBtn = document.querySelector('.evo-btn.active');
  const evos = evoBtn ? parseInt(evoBtn.dataset.val) : 0;
  
  const seedBtn = document.querySelector('.seed-btn.active');
  const seeds = seedBtn ? parseInt(seedBtn.dataset.val) : 0;

  
  const subskills = [];
  Object.entries(selectedSubskills).forEach(([lvl, name]) => {
    if (name) subskills.push({ level: parseInt(lvl), name });
  });

  const mon = {
    "Pokemon": species,
    "Nickname": nick,
    "Level": level,
    "Nature": selectedNature,
    "Evolutions": evos,
    "Skill Seeds": seeds,
    "Ingredient A": selectedIngs[1],
    "Ingredient B": selectedIngs[30] || selectedIngs[1],
    "Ingredient C": selectedIngs[60] || selectedIngs[1],
    "Subskills": JSON.stringify(subskills),
    "Status": "Current",
    "National Dex #": getPokemonStats(species).dex
  };

  if (editingMonIndex !== null) {
    globalData[editingMonIndex] = mon;
    editingMonIndex = null;
  } else {
    globalData.push(mon);
  }
  setGlobalData(globalData);
  closeAddMonModal();
  renderApp();
}

export function handleClearRoster() {
  if (confirm("Are you sure you want to completely clear your Pokémon roster? This action cannot be undone unless you upload a new roster.xlsx file.")) {
    clearRoster();
    renderApp();
  }
}
export function openEditMonModal(idx) {
  const mon = globalData[idx];
  if (!mon) return;
  
  editingMonIndex = idx;
  const m = document.getElementById('add-mon-modal');
  if (m) m.style.display = 'flex';
  document.getElementById('add-mon-title').textContent = 'Edit Pokémon';
  
  document.getElementById('add-mon-species').value = mon.Pokemon || '';
  handleSpeciesSelect(mon.Pokemon || '');
  
  document.getElementById('add-mon-nick').value = mon.Nickname || '';
  document.getElementById('add-mon-level').value = mon.Level || 30;
  
  selectedNature = mon.Nature || 'Hardy';
  document.getElementById('add-mon-nature-label').innerHTML = `<strong>${selectedNature}</strong>`;
  
  selectedIngs[1] = mon['Ingredient A'] || '';
  selectedIngs[30] = mon['Ingredient B'] || '';
  selectedIngs[60] = mon['Ingredient C'] || '';
  
  selectedSubskills = { 10: null, 25: null, 50: null, 75: null, 100: null };
  try {
     const parsed = JSON.parse(mon.Subskills || '[]');
     parsed.forEach(sk => selectedSubskills[sk.level] = sk.name);
  } catch(e) {}
  renderSubskillPool();
  
  document.querySelectorAll('.evo-btn').forEach(b => b.classList.remove('active'));
  const evoNode = document.querySelector(`.evo-btn[data-val="${mon.Evolutions || 0}"]`);
  if (evoNode) evoNode.classList.add('active');

  document.querySelectorAll('.seed-btn').forEach(b => b.classList.remove('active'));
  const seedNode = document.querySelector(`.seed-btn[data-val="${mon['Skill Seeds'] || 0}"]`);
  if (seedNode) seedNode.classList.add('active');

  setupAddMonModal();
  updateAddMonPreview();
}

export function deleteRosterMon(idx) {
  const mon = globalData[idx];
  if (!mon) return;
  if (confirm(`Are you sure you want to delete ${mon.Nickname || mon.Pokemon}?`)) {
    globalData.splice(idx, 1);
    setGlobalData(globalData);
    renderApp();
  }
}

// Bind globals for inline HTML event handlers
window.openEditMonModal = openEditMonModal;
window.deleteRosterMon = deleteRosterMon;
window.openAddMonModal = openAddMonModal;
window.closeAddMonModal = closeAddMonModal;
