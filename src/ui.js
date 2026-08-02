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
  clearRoster
} from './state.js';

import { slugify, getVal, getSpriteFromMonData } from './excelParser.js';
import { runIngredientOptimizer, runRecipeRecommender, runAnchorOptimizer } from './optimizer.js';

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
      <img src="assets/items/handy_candy_s.png" class="bag-item-icon" onerror="this.src='https://via.placeholder.com/36?text=🍬'">
      <div class="bag-item-info">
        <span class="bag-item-name">Handy Candy S</span>
        <span class="bag-item-sub">${handy.handy_candy_s?.count || 0} items (${handy.handy_candy_s?.totalCandies || 0} candies)</span>
      </div>
      <span class="bag-item-count" style="margin-left:auto;">${handy.handy_candy_s?.totalCandies || 0}</span>
    </div>
    <div class="bag-item-card">
      <img src="assets/items/handy_candy_m.png" class="bag-item-icon" onerror="this.src='https://via.placeholder.com/36?text=🍬'">
      <div class="bag-item-info">
        <span class="bag-item-name">Handy Candy M</span>
        <span class="bag-item-sub">${handy.handy_candy_m?.count || 0} items (${handy.handy_candy_m?.totalCandies || 0} candies)</span>
      </div>
      <span class="bag-item-count" style="margin-left:auto;">${handy.handy_candy_m?.totalCandies || 0}</span>
    </div>
    <div class="bag-item-card">
      <img src="assets/items/handy_candy_l.png" class="bag-item-icon" onerror="this.src='https://via.placeholder.com/36?text=🍬'">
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
          <img src="assets/items/${typeKey}_candy.png" class="bag-item-icon" onerror="this.src='https://via.placeholder.com/36?text=🍬'">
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
      <img src="${sprite}" class="bag-candy-sprite" onerror="this.src='https://via.placeholder.com/44?text=Mon'">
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
    btn.innerHTML = `<img src="assets/ingredients/${slugify(ing)}.png" onerror="this.src='https://via.placeholder.com/36?text=?'"><span>${ing}</span>`;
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
    btn.innerHTML = `<img src="assets/recipes/${recipe.image}" onerror="this.src='https://via.placeholder.com/40'">`;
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
    ingListHTML += `<div class="recipe-ing-chip"><img src="assets/ingredients/${slugify(ing)}.png" onerror="this.src='https://via.placeholder.com/20?text=?'"><span>${ing}: <strong>${recipe.ingredients[ing]}</strong>/cook</span></div>`;
  });

  card.innerHTML = `
    <img src="assets/recipes/${recipe.image}" class="recipe-card-img" onerror="this.src='https://via.placeholder.com/64?text=Dish'">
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
    if (ingA) ingHTML += `<img src="assets/ingredients/${slugify(ingA)}.png" title="${ingA}" onerror="this.src='https://via.placeholder.com/20'">`;
    if (ingB) ingHTML += `<img src="assets/ingredients/${slugify(ingB)}.png" title="${ingB}" onerror="this.src='https://via.placeholder.com/20'">`;
    if (ingC) ingHTML += `<img src="assets/ingredients/${slugify(ingC)}.png" title="${ingC}" onerror="this.src='https://via.placeholder.com/20'">`;
    ingHTML += '</div>';

    const card = document.createElement('div');
    card.className = 'modal-mon-card';
    card.innerHTML = `
      <span class="modal-dex-badge">#${String(dex).padStart(3, '0')}</span>
      <img src="${sprite}" class="modal-mon-sprite" onerror="this.src='https://via.placeholder.com/50'">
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
            <img src="assets/ingredients/${slugify(ingName)}.png" onerror="this.src='https://via.placeholder.com/16'">
            ${ingName}: ${amt.toFixed(1)}/d ${isLocked ? `(Lv.${idx === 1 ? 30 : 60})` : ''}
          </div>`;
      }
    });
  }
}

export function handleFilterChange() { renderApp(); }

export function getFilteredData() {
  const statusSelect = document.getElementById('status-filter');
  const selectedStatus = statusSelect ? statusSelect.value : 'Potential_60';
  if (selectedStatus === 'ALL') return globalData;

  const monGroupMap = {};
  globalData.forEach(mon => {
    const statusVal = (getVal(mon, 'Status') || '').toString().trim().toLowerCase();
    const nickname = (getVal(mon, 'Nickname') || getVal(mon, 'Pokemon') || 'Mon').toString().trim();
    const lvl = parseInt(getVal(mon, 'Level')) || 0;
    if (!monGroupMap[nickname]) monGroupMap[nickname] = [];
    monGroupMap[nickname].push({ mon, statusVal, lvl });
  });

  const finalRows = [];
  Object.keys(monGroupMap).forEach(nickname => {
    const entries = monGroupMap[nickname];
    let match = null;
    if (selectedStatus === 'Current') match = entries.find(e => e.statusVal === 'current');
    else if (selectedStatus === 'Potential_50') match = entries.find(e => e.statusVal === 'potential' && e.lvl === 50) || entries.find(e => e.statusVal === 'current' && e.lvl <= 50);
    else if (selectedStatus === 'Potential_60') match = entries.find(e => e.statusVal === 'potential' && e.lvl === 60) || entries.find(e => e.statusVal === 'potential' && e.lvl === 50) || entries.find(e => e.statusVal === 'current');
    else if (selectedStatus === 'Potential_70') match = entries.find(e => e.statusVal === 'potential' && e.lvl === 70) || entries.find(e => e.statusVal === 'potential' && e.lvl === 60) || entries.find(e => e.statusVal === 'potential' && e.lvl === 50) || entries.find(e => e.statusVal === 'current');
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
    chip.innerHTML = `<img src="assets/ingredients/${slugify(ingName)}.png" onerror="this.src='https://via.placeholder.com/20?text=?'"><span>${ingName}</span>`;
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
        <img src="${ingIcon}" class="track-ing-icon" alt="${ingName}" title="${ingName}" onerror="this.src='https://via.placeholder.com/44?text=?'">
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
          <img src="${monSprite}" class="node-sprite" onerror="this.src='https://via.placeholder.com/36?text=Mon'">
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
  
  let filteredDataRows = data;
  if (activeHighlights.size > 0) filteredDataRows = data.filter(mon => activeHighlights.has(getVal(mon, 'Ingredient A')) || activeHighlights.has(getVal(mon, 'Ingredient B')) || activeHighlights.has(getVal(mon, 'Ingredient C')));
  
  filteredDataRows.sort((a, b) => {
    let valA, valB;
    if (sortColumn === 'dex') { valA = parseInt(getVal(a, 'National Dex #') || getVal(a, 'Dex')) || 9999; valB = parseInt(getVal(b, 'National Dex #') || getVal(b, 'Dex')) || 9999; }
    else if (['amtA', 'amtB', 'amtC'].includes(sortColumn)) { const key = sortColumn.replace('amt', 'Amount '); valA = parseFloat(getVal(a, key)) || 0; valB = parseFloat(getVal(b, key)) || 0; }
    else { const colMap = { species: 'Pokemon', nickname: 'Nickname', level: 'Level', status: 'Status' }; valA = (getVal(a, colMap[sortColumn]) || '').toString().toLowerCase(); valB = (getVal(b, colMap[sortColumn]) || '').toString().toLowerCase(); }
    if (valA < valB) return sortDirection === 'asc' ? -1 : 1; if (valA > valB) return sortDirection === 'asc' ? 1 : -1; return 0;
  });

  document.querySelectorAll('.sortable-th').forEach(th => {
    th.classList.remove('active-sort'); const icon = th.querySelector('.sort-icon'); if (icon) icon.textContent = '↕';
    if (th.getAttribute('data-sort-col') === sortColumn) { th.classList.add('active-sort'); if (icon) icon.textContent = sortDirection === 'asc' ? '▲' : '▼'; }
  });

  filteredDataRows.forEach(mon => {
    const dex = getVal(mon, 'National Dex #') || getVal(mon, 'Dex') || '---';
    const formatIngCell = (name, amt) => {
      if (!name || amt <= 0) return '---'; const icon = `assets/ingredients/${slugify(name)}.png`; return `<div class="table-ing-cell"><img src="${icon}" class="table-ing-icon" onerror="this.src='https://via.placeholder.com/20?text=?'"><span>${name} (<strong>${amt.toFixed(1)}/d</strong>)</span></div>`;
    };
    tbody.innerHTML += `<tr><td>#${String(dex).padStart(3, '0')}</td><td><div class="table-mon-cell"><img src="${getSpriteFromMonData(mon)}" class="table-mon-icon" onerror="this.src='https://via.placeholder.com/28?text=Mon'"><span>${getVal(mon, 'Pokemon') || '---'}</span></div></td><td><strong>${getVal(mon, 'Nickname') || getVal(mon, 'Pokemon')}</strong></td><td>Lv. ${getVal(mon, 'Level') || '?'}</td><td>${getVal(mon, 'Status') || 'Current'}</td><td>${formatIngCell(getVal(mon, 'Ingredient A'), parseFloat(getVal(mon, 'Amount A')) || 0)}</td><td>${formatIngCell(getVal(mon, 'Ingredient B'), parseFloat(getVal(mon, 'Amount B')) || 0)}</td><td>${formatIngCell(getVal(mon, 'Ingredient C'), parseFloat(getVal(mon, 'Amount C')) || 0)}</td></tr>`;
  });
}

export function setupTableSortListeners() { 
  document.querySelectorAll('.sortable-th').forEach(header => { 
    header.addEventListener('click', () => { 
      const col = header.getAttribute('data-sort-col'); 
      if (sortColumn === col) toggleSortDirection();
      else { setSortColumn(col); setSortDirection('asc'); } 
      renderRosterTable(getFilteredData()); 
    }); 
  }); 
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

export function openAddMonModal() {
  const m = document.getElementById('add-mon-modal');
  if (m) m.style.display = 'flex';
}

export function closeAddMonModal() {
  const m = document.getElementById('add-mon-modal');
  if (m) m.style.display = 'none';
}

export function handleSaveNewMon() {
  const species = document.getElementById('add-mon-species').value.trim();
  const nick = document.getElementById('add-mon-nick').value.trim() || species;
  const level = parseInt(document.getElementById('add-mon-level').value) || 30;
  const spec = document.getElementById('add-mon-spec').value;
  const ingA = document.getElementById('add-mon-ingA').value.trim();
  const amtA = parseFloat(document.getElementById('add-mon-amtA').value) || 0;
  const ingB = document.getElementById('add-mon-ingB').value.trim();
  const amtB = parseFloat(document.getElementById('add-mon-amtB').value) || 0;
  const ingC = document.getElementById('add-mon-ingC').value.trim();
  const amtC = parseFloat(document.getElementById('add-mon-amtC').value) || 0;

  if (!species || !ingA) {
    alert("Species and Ingredient A are required.");
    return;
  }

  const newMon = {
    'Pokemon': species,
    'Nickname': nick,
    'Level': level,
    'Specialty': spec,
    'Ingredient A': ingA,
    'Amount A': amtA,
    'Ingredient B': ingB,
    'Amount B': amtB,
    'Ingredient C': ingC,
    'Amount C': amtC,
    'Status': 'Current'
  };

  const newData = [...globalData, newMon];
  setGlobalData(newData);

  closeAddMonModal();
  renderApp();
  // Clear inputs
  document.getElementById('add-mon-species').value = '';
  document.getElementById('add-mon-nick').value = '';
  document.getElementById('add-mon-ingA').value = '';
  document.getElementById('add-mon-ingB').value = '';
  document.getElementById('add-mon-ingC').value = '';
}

export function handleClearRoster() {
  if (confirm("Are you sure you want to clear your entire roster? This cannot be undone.")) {
    clearRoster();
    renderApp();
  }
}
