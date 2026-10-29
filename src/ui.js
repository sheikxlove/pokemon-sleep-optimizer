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
  EVOLUTION_FAMILY_MAP,
  ISLAND_DB,
  currentIsland,
  setCurrentIsland,
  setCustomFavoriteBerry,
  getActiveFavoriteBerries,
  customFavoriteBerries,
  currentAreaBonus,
  setAreaBonus,
  isMaxSkillInvestment,
  setMaxSkillInvestment,
  activeMealIngredients,
  setActiveMealIngredients,
  expertMainBerry,
  expertSubBerries,
  expertWeeklyBonus,
  setExpertMainBerry,
  setExpertSubBerries,
  setExpertWeeklyBonus,
  getExpertSettings,
  islandAreaBonuses
} from './state.js?v=6';

import { slugify, getVal, getSpriteFromMonData, getCurrentRoster } from './excelParser.js?v=6';
import { calcProduction, INGREDIENT_BASE_STRENGTH } from "./calculator.js?v=6";
import { POKEMON_BASE_STATS, getPokemonStats, MAIN_SKILLS_DB } from "./pokemonData.js?v=6";
import { runIngredientOptimizer, runRecipeRecommender, runAnchorOptimizer } from './optimizer.js?v=6';
import { runSeedOptimizer } from './seedOptimizer.js?v=6';
import { renderTeamAnalysisTab } from './teamAnalysis_ui.js?v=6';
export let currentRenderedRows = [];

export function setupMaxSkillToggle() {
  const toggle = document.getElementById('max-skill-toggle');
  if (!toggle) return;
  toggle.checked = isMaxSkillInvestment;
  toggle.addEventListener('change', (e) => {
    setMaxSkillInvestment(e.target.checked);
    renderApp();
  });
}

export function setupIslandModal() {
  const bonusInput = document.getElementById('modal-area-bonus-input');
  if (bonusInput) {
    bonusInput.value = currentAreaBonus;
    bonusInput.addEventListener('input', (e) => {
      setAreaBonus(e.target.value);
      renderApp();
    });
  }
  updateIslandTriggerCard();
}

function updateIslandTriggerCard() {
  const nameEl = document.getElementById('active-island-name');
  const berriesEl = document.getElementById('island-berry-slots');
  if (!nameEl || !berriesEl) return;

  nameEl.textContent = currentIsland;
  
  berriesEl.innerHTML = '';
  const berries = getActiveFavoriteBerries();
  berries.forEach(b => {
    berriesEl.innerHTML += `<img src="assets/items/${slugify(b)}berry.png" title="${b}">`;
  });
}

export function openIslandModal() {
  document.getElementById('island-picker-modal').style.display = 'flex';
  renderIslandGrid();
}

export function closeIslandModal() {
  document.getElementById('island-picker-modal').style.display = 'none';
}

function renderIslandGrid() {
  const grid = document.getElementById('island-grid');
  if (!grid) return;
  grid.innerHTML = '';

  const islands = [
    "Greengrass Isle", "Cyan Beach", "Taupe Hollow", "Snowdrop Tundra", 
    "Lapis Lakeside", "Old Gold Power Plant", "Amber Canyon",
    "Greengrass Expert", "Cyan Expert"
  ];

  const themeMap = {
    "Greengrass Isle": "theme-greengrass",
    "Greengrass Expert": "theme-greengrass",
    "Cyan Beach": "theme-cyan",
    "Cyan Expert": "theme-cyan",
    "Taupe Hollow": "theme-taupe",
    "Snowdrop Tundra": "theme-snowdrop",
    "Lapis Lakeside": "theme-lapis",
    "Old Gold Power Plant": "theme-oldgold",
    "Amber Canyon": "theme-amber"
  };

  islands.forEach(island => {
    const card = document.createElement('div');
    const isActive = currentIsland === island;
    const themeClass = themeMap[island] || 'theme-default';
    card.className = `island-card ${themeClass} ${isActive ? 'active' : ''}`;
    
    const islandData = ISLAND_DB[island];
    let berriesHTML = '';
    
    if (islandData.type === 'custom') {
      berriesHTML = `<div class="theme-accent-text" style="font-size:0.75rem; margin-top:8px; font-weight:bold;">Custom Berries</div>`;
    } else {
      const bHtml = islandData.berries.map(b => `<img src="assets/items/${slugify(b)}berry.png" style="width:16px; height:16px;" title="${b}">`).join('');
      berriesHTML = `<div style="display:flex; justify-content:center; gap:4px; margin-top:8px;">${bHtml}</div>`;
    }

    const savedBonus = islandAreaBonuses[island] || 0;
    const areaBonusHTML = `
      <div class="theme-border-top" style="margin-top:12px; padding-top:12px; display:flex; flex-direction:column; align-items:center; gap:4px;" onclick="event.stopPropagation()">
        <div class="theme-accent-text" style="font-size:0.7rem; font-weight:bold; text-transform:uppercase;">Area Bonus</div>
        <div style="display:flex; align-items:center; gap:4px;">
          <input type="number" id="inline-area-bonus-${island.replace(/ /g, '_')}" class="theme-input" min="0" max="85" value="${savedBonus}" style="width:50px; padding:4px 6px; border-radius:4px; border:1px solid; font-weight:bold; font-size:0.85rem; text-align:center; background:#fff;">
          <span class="theme-accent-text" style="font-size:0.85rem; font-weight:bold;">%</span>
        </div>
      </div>
    `;

    card.innerHTML = `
      <div class="island-name" style="font-size:0.9rem; font-weight:bold;">${island}</div>
      ${berriesHTML}
      ${areaBonusHTML}
    `;
    
    if (!isActive) {
      card.addEventListener('click', () => {
        setCurrentIsland(island);
        renderIslandGrid();
        updateIslandTriggerCard();
        setTimeout(() => renderApp(), 0);
      });
    }

    grid.appendChild(card);

    // Bind Area Bonus Input for EVERY card
    const inlineInput = document.getElementById(`inline-area-bonus-${island.replace(/ /g, '_')}`);
    if (inlineInput) {
      inlineInput.addEventListener('input', (e) => {
        const val = Math.max(0, Math.min(85, parseInt(e.target.value) || 0));
        islandAreaBonuses[island] = val;
        localStorage.setItem('island_area_bonuses', JSON.stringify(islandAreaBonuses));
        if (isActive) {
          setAreaBonus(val);
          setTimeout(() => renderApp(), 0);
        }
      });
    }
  });

  const islandData = ISLAND_DB[currentIsland];
  const settingsPanel = document.getElementById('island-settings-panel');
  const berryPickerPanel = document.getElementById('berry-picker-panel');
  const expertBonusSection = document.getElementById('expert-bonus-section');
  const titleEl = document.getElementById('berry-picker-title');

  if (islandData && islandData.type === 'custom' && !islandData.expertBonus) {
    settingsPanel.style.display = 'block';
    berryPickerPanel.style.display = 'block';
    expertBonusSection.style.display = 'none';
    if (titleEl) titleEl.textContent = `${currentIsland}: Select 3 Favorite Berries`;
    renderUnifiedBerryPicker();
  } else if (islandData && islandData.expertBonus) {
    settingsPanel.style.display = 'block';
    berryPickerPanel.style.display = 'block';
    expertBonusSection.style.display = 'block';
    if (titleEl) titleEl.textContent = `${currentIsland} Expert Settings`;
    renderUnifiedBerryPicker();
  } else {
    settingsPanel.style.display = 'none';
  }
}

// Attach a global function for the weekly bonus buttons
window.selectExpertBonus = function(bonus) {
  if (expertWeeklyBonus === bonus) {
    setExpertWeeklyBonus(null);
  } else {
    setExpertWeeklyBonus(bonus);
  }
  renderUnifiedBerryPicker();
  updateIslandTriggerCard();
  setTimeout(() => renderApp(), 0);
};
function renderUnifiedBerryPicker() {
  const islandData = ISLAND_DB[currentIsland];
  const isExpert = islandData && islandData.expertBonus;
  const isCyan = currentIsland === 'Cyan Expert';
  const cyanRestricted = ["Oran", "Pecha", "Pamtre"];

  let slots = [null, null, null];
  if (isExpert) {
    slots[0] = expertMainBerry || null;
    slots[1] = expertSubBerries[0] || null;
    slots[2] = expertSubBerries[1] || null;
  } else {
    slots[0] = customFavoriteBerries[0] || null;
    slots[1] = customFavoriteBerries[1] || null;
    slots[2] = customFavoriteBerries[2] || null;
  }

  const slotsContainer = document.getElementById('berry-target-slots');
  if (slotsContainer) {
    slotsContainer.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const b = slots[i];
      const slotEl = document.createElement('div');
      slotEl.style.width = '48px';
      slotEl.style.height = '48px';
      slotEl.style.borderRadius = '8px';
      slotEl.style.border = b ? '2px solid #3b82f6' : '2px dashed #cbd5e1';
      slotEl.style.background = b ? '#eff6ff' : '#f8fafc';
      slotEl.style.display = 'flex';
      slotEl.style.alignItems = 'center';
      slotEl.style.justifyContent = 'center';
      slotEl.style.cursor = b ? 'pointer' : 'default';
      slotEl.style.position = 'relative';

      if (b) {
        slotEl.innerHTML = `<img src="assets/items/${slugify(b)}berry.png" style="width:32px; height:32px;" title="${b}">
                            <span style="position:absolute; top:-6px; right:-6px; background:#3b82f6; color:white; font-size:0.6rem; font-weight:bold; width:16px; height:16px; border-radius:50%; display:flex; align-items:center; justify-content:center;">${i+1}</span>`;
        slotEl.addEventListener('click', () => removeBerry(b, isExpert, i));
      } else {
        const lbl = (isExpert && i === 0) ? "Main" : `Slot ${i+1}`;
        slotEl.innerHTML = `<span style="color:#94a3b8; font-size:0.75rem; font-weight:bold;">${lbl}</span>`;
      }
      slotsContainer.appendChild(slotEl);
    }
  }

  const gridContainer = document.getElementById('berry-chip-grid');
  if (gridContainer) {
    gridContainer.innerHTML = '';
    const allBerries = [
      "Grepa", "Pecha", "Oran", "Persim", "Rawst", "Cheri", "Chesto", "Wiki", "Lum",
      "Figy", "Sitrus", "Leppa", "Pamtre", "Mago", "Durin", "Bluk", "Belue", "Yache"
    ];

    allBerries.forEach(b => {
      let isSelected = false;
      let slotIndex = -1;

      if (isExpert) {
        if (expertMainBerry === b) { isSelected = true; slotIndex = 0; }
        else if (expertSubBerries.includes(b)) { isSelected = true; slotIndex = expertSubBerries.indexOf(b) + 1; }
      } else {
        if (customFavoriteBerries.includes(b)) { isSelected = true; slotIndex = customFavoriteBerries.indexOf(b); }
      }

      const chip = document.createElement('div');
      chip.style.padding = '4px 8px';
      chip.style.borderRadius = '16px';
      chip.style.border = isSelected ? '2px solid #3b82f6' : '1px solid #cbd5e1';
      chip.style.background = isSelected ? '#eff6ff' : '#fff';
      chip.style.display = 'flex';
      chip.style.alignItems = 'center';
      chip.style.gap = '6px';
      chip.style.cursor = 'pointer';

      chip.innerHTML = `<img src="assets/items/${slugify(b)}berry.png" style="width:20px;height:20px;">
                        <span style="font-size:0.8rem; font-weight:bold; color:${isSelected ? '#1d4ed8' : '#475569'};">${b}</span>`;

      chip.addEventListener('click', () => {
        if (isSelected) {
          removeBerry(b, isExpert, slotIndex);
        } else {
          addBerry(b, isExpert, isCyan, cyanRestricted);
        }
      });
      gridContainer.appendChild(chip);
    });
  }

  const clearBtn = document.getElementById('clear-berries-btn');
  if (clearBtn) {
    const newBtn = clearBtn.cloneNode(true);
    clearBtn.parentNode.replaceChild(newBtn, clearBtn);
    newBtn.addEventListener('click', () => {
      if (isExpert) {
        setExpertMainBerry("");
        setExpertSubBerries([]);
      } else {
        customFavoriteBerries.length = 0;
      }
      renderUnifiedBerryPicker();
      updateIslandTriggerCard();
      setTimeout(() => renderApp(), 0);
    });
  }
  
  if (isExpert) {
    ['berry', 'ingredient', 'skill'].forEach(bonus => {
      const btn = document.getElementById(`btn-bonus-${bonus}`);
      if (btn) {
        if (expertWeeklyBonus === bonus) {
          btn.style.background = '#dbeafe';
          btn.style.borderColor = '#3b82f6';
          btn.style.color = '#1e40af';
        } else {
          btn.style.background = '#fff';
          btn.style.borderColor = '#cbd5e1';
          btn.style.color = '#475569';
        }
      }
    });
  }
}

function removeBerry(b, isExpert, slotIndex) {
  if (isExpert) {
    if (slotIndex === 0) setExpertMainBerry("");
    else {
      let subs = [...expertSubBerries];
      subs = subs.filter(x => x !== b);
      setExpertSubBerries(subs);
    }
  } else {
    const idx = customFavoriteBerries.indexOf(b);
    if (idx !== -1) customFavoriteBerries.splice(idx, 1);
  }
  renderUnifiedBerryPicker();
  updateIslandTriggerCard();
  setTimeout(() => renderApp(), 0);
}

function addBerry(b, isExpert, isCyan, cyanRestricted) {
  if (isExpert) {
    if (!expertMainBerry && (!isCyan || cyanRestricted.includes(b))) {
      setExpertMainBerry(b);
    } else if (expertSubBerries.length < 2) {
      setExpertSubBerries([...expertSubBerries, b]);
    } else if (!expertMainBerry && isCyan && !cyanRestricted.includes(b)) {
       let subs = [...expertSubBerries];
       subs.shift();
       subs.push(b);
       setExpertSubBerries(subs);
    } else {
      let subs = [...expertSubBerries];
      if (subs.length === 2) subs.shift();
      subs.push(b);
      setExpertSubBerries(subs);
    }
  } else {
    if (customFavoriteBerries.length < 3) {
      customFavoriteBerries.push(b);
    } else {
      customFavoriteBerries.shift();
      customFavoriteBerries.push(b);
    }
  }
  renderUnifiedBerryPicker();
  updateIslandTriggerCard();
  setTimeout(() => renderApp(), 0);
}

// ---------------------------------------------------------
// MEAL MODAL LOGIC
// ---------------------------------------------------------

export function recipeSlugify(name) {
  return name ? name.toString().replace(/[^a-zA-Z0-9]/g, '').toLowerCase() : 'default';
}

let activeMealSlots = {
  1: null,
  2: null,
  3: null
};

let mealModalActiveSlot = 1;
let mealModalActiveCat = 'Curry';
let isMealGridBuilt = false;

export function setupMealModal() {
  updateMealTriggerCard();
  updateModalMealSummary();

  document.querySelectorAll('#meal-modal-categories .toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('#meal-modal-categories .toggle-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      mealModalActiveCat = e.target.dataset.cat;
      if (isMealGridBuilt) updateMealRecipeVisibility();
    });
  });

  const clearAllBtn = document.getElementById('modal-clear-all-meals-btn');
  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', () => {
      activeMealSlots[1] = null;
      activeMealSlots[2] = null;
      activeMealSlots[3] = null;
      computeActiveMealIngredients();
      updateMealTriggerCard();
      updateModalMealSummary();
      if (isMealGridBuilt) updateMealRecipeVisibility();
      renderApp();
    });
  }
}

function updateModalMealSummary() {
  for (let i=1; i<=3; i++) {
    const el = document.getElementById(`modal-summary-slot-${i}`);
    if (!el) continue;
    const m = activeMealSlots[i];
    const p = i===1?'B':i===2?'L':'D';
    if (!m) {
      el.innerHTML = `<strong>${p}:</strong> None`;
    } else {
      el.innerHTML = `<strong>${p}:</strong> ${m.name}`;
    }
  }
}

function updateMealTriggerCard() {
  for (let i=1; i<=3; i++) {
    const p = document.getElementById(`preview-slot-` + i);
    if (!p) continue;
    const m = activeMealSlots[i];
    const prefix = i===1?'Breakfast':i===2?'Lunch':'Dinner';
    if (!m) {
      p.innerHTML = `${prefix}: None`;
      p.style.background = '#f1f5f9';
      p.style.color = '#475569';
    } else {
      p.innerHTML = `<img src="assets/recipes/${recipeSlugify(m.name)}.png" onerror="this.src='assets/items/apple.png'">${prefix}: ${m.name}`;
      p.style.background = '#dbeafe';
      p.style.color = '#1d4ed8';
    }
  }
}

function computeActiveMealIngredients() {
  const newActive = {};
  if (!window.RECIPES_DATA_MAP && window.RECIPES_DATA) {
    window.RECIPES_DATA_MAP = {};
    window.RECIPES_DATA.forEach(r => window.RECIPES_DATA_MAP[r.name] = r);
  }
  
  [1, 2, 3].forEach(slotId => {
    const recipeName = activeMealSlots[slotId]?.name;
    if (!recipeName || !window.RECIPES_DATA_MAP) return;
    
    const recipe = window.RECIPES_DATA_MAP[recipeName];
    if (recipe) {
      let totalIngStr = 0;
      Object.entries(recipe.ingredients || {}).forEach(([name, count]) => {
        totalIngStr += (Number(count) || 0) * (INGREDIENT_BASE_STRENGTH[name] || 90);
      });
      const maxPower = Number(recipe.maxPower) || 0;
      let multiplier = (totalIngStr > 0 && maxPower > 0) ? (maxPower / totalIngStr) : 1;
      if (isNaN(multiplier) || !isFinite(multiplier)) multiplier = 1;
      
      Object.entries(recipe.ingredients || {}).forEach(([ing, count]) => {
        if (!newActive[ing]) newActive[ing] = { target: 0, multiplier: 1 };
        newActive[ing].target += (Number(count) || 0);
        if (multiplier > newActive[ing].multiplier) {
          newActive[ing].multiplier = multiplier;
        }
      });
    }
  });
  setActiveMealIngredients(newActive);
}

export function openMealModal() {
  document.getElementById('meal-picker-modal').style.display = 'flex';
  if (!isMealGridBuilt) {
    buildMealRecipeGrid();
  }
  updateMealRecipeVisibility();
}

export function closeMealModal() {
  document.getElementById('meal-picker-modal').style.display = 'none';
}

function buildMealRecipeGrid() {
  const grid = document.getElementById('meal-recipe-grid');
  if (!grid || !window.RECIPES_DATA) return;
  grid.innerHTML = '';

  window.RECIPES_DATA.forEach(r => {
    const card = document.createElement('div');
    card.className = `modal-recipe-card recipe-card-item`;
    card.dataset.category = r.category;
    card.dataset.name = r.name;

    const ingsHtml = Object.entries(r.ingredients).map(([name, count]) => 
      `<div style="display:flex; align-items:center; font-size:0.7rem; color:#64748b;">
         <img src="assets/ingredients/${slugify(name)}.png" title="${name}"> x${count}
       </div>`
    ).join('');

    card.innerHTML = `
      <img src="assets/recipes/${recipeSlugify(r.name)}.png" onerror="this.src='assets/items/apple.png'">
      <div class="recipe-name">${r.name}</div>
      <div class="recipe-power">⚡ ${r.maxPower.toLocaleString()} Pwr (Lv. 70)</div>
      <div class="recipe-ings">${ingsHtml}</div>
      <div style="display:flex; gap:4px; margin-top:8px; justify-content:center; width:100%;" class="meal-slot-chips">
        <button class="slot-chip" data-slot="1" style="flex:1; padding:4px 0; border:1px solid #cbd5e1; background:white; color:#64748b; border-radius:4px; cursor:pointer; font-size:0.8rem; font-weight:bold; transition:all 0.15s ease;">B</button>
        <button class="slot-chip" data-slot="2" style="flex:1; padding:4px 0; border:1px solid #cbd5e1; background:white; color:#64748b; border-radius:4px; cursor:pointer; font-size:0.8rem; font-weight:bold; transition:all 0.15s ease;">L</button>
        <button class="slot-chip" data-slot="3" style="flex:1; padding:4px 0; border:1px solid #cbd5e1; background:white; color:#64748b; border-radius:4px; cursor:pointer; font-size:0.8rem; font-weight:bold; transition:all 0.15s ease;">D</button>
        <button class="slot-chip" data-slot="all" style="flex:1; padding:4px 0; border:1px solid #cbd5e1; background:white; color:#64748b; border-radius:4px; cursor:pointer; font-size:0.8rem; font-weight:bold; transition:all 0.15s ease;">All</button>
      </div>
    `;

    const chips = card.querySelectorAll('.slot-chip');
    chips.forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        const slot = chip.dataset.slot;
        if (slot === 'all') {
          activeMealSlots[1] = r;
          activeMealSlots[2] = r;
          activeMealSlots[3] = r;
        } else {
          if (activeMealSlots[slot]?.name === r.name) {
            activeMealSlots[slot] = null;
          } else {
            activeMealSlots[slot] = r;
          }
        }
        computeActiveMealIngredients();
        updateMealTriggerCard();
        updateModalMealSummary();
        updateMealRecipeVisibility();
        updateRosterMealSynergy();
      });
    });
    grid.appendChild(card);
  });
  isMealGridBuilt = true;
}

function updateMealRecipeVisibility() {
  const cards = document.querySelectorAll('.recipe-card-item');
  cards.forEach(card => {
    if (card.dataset.category === mealModalActiveCat) {
      card.style.display = 'flex';
      const rName = card.dataset.name;
      
      const chips = card.querySelectorAll('.slot-chip');
      chips.forEach(chip => {
        const slot = chip.dataset.slot;
        if (slot === 'all') return;
        if (activeMealSlots[slot]?.name === rName) {
          chip.style.background = '#3b82f6';
          chip.style.color = 'white';
          chip.style.borderColor = '#3b82f6';
        } else {
          chip.style.background = 'white';
          chip.style.color = '#64748b';
          chip.style.borderColor = '#cbd5e1';
        }
      });
      
      const hasSlot = [1,2,3].some(s => activeMealSlots[s]?.name === rName);
      if (hasSlot) {
        card.style.borderColor = '#3b82f6';
        card.style.background = '#eff6ff';
      } else {
        card.style.borderColor = '#e2e8f0';
        card.style.background = '#ffffff';
      }
    } else {
      card.style.display = 'none';
    }
  });
}

function renderIslandBerrySlots() {
  const container = document.getElementById('island-berry-slots');
  if (!container) return;
  
  container.innerHTML = '';
  const island = ISLAND_DB[currentIsland];
  if (!island) return;

  if (island.type === 'fixed') {
    island.berries.forEach(b => {
      container.innerHTML += `<img src="assets/items/${slugify(b)}berry.png" style="width:24px;height:24px;background:#f1f5f9;border-radius:50%;padding:2px;" title="${b} Berry">`;
    });
  } else {
    const allBerries = [...new Set(Object.values(POKEMON_BASE_STATS).map(p => p.berry).filter(Boolean))].sort();
    
    for (let i = 0; i < 3; i++) {
      const selectHtml = document.createElement('select');
      selectHtml.style.cssText = "width:32px; height:32px; border-radius:50%; border:1px solid #cbd5e1; background:white; cursor:pointer; color:transparent; -webkit-appearance:none; padding:0;";
      
      selectHtml.style.backgroundImage = `url('assets/items/${slugify(customFavoriteBerries[i])}berry.png')`;
      selectHtml.style.backgroundPosition = 'center';
      selectHtml.style.backgroundSize = '22px';
      selectHtml.style.backgroundRepeat = 'no-repeat';
      
      allBerries.forEach(b => {
        const opt = document.createElement('option');
        opt.value = b;
        opt.textContent = b;
        opt.style.color = 'black';
        if (b === customFavoriteBerries[i]) opt.selected = true;
        selectHtml.appendChild(opt);
      });
      
      selectHtml.addEventListener('change', (e) => {
        setCustomFavoriteBerry(i, e.target.value);
        selectHtml.style.backgroundImage = `url('assets/items/${slugify(e.target.value)}berry.png')`;
        renderApp();
      });
      
      container.appendChild(selectHtml);
    }
  }
}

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

  if (targetId === 'team-analysis-tab') renderTeamAnalysisTab();
  if (targetId === 'bag-tab') renderCandyBagTab();
  if (targetId === 'ingredient-tab') renderIngredientIconGrid();
  if (targetId === 'seed-optimizer-tab') runSeedOptimizer();
  if (targetId === 'meal-tab') renderRecipeGrid();
  if (targetId === 'recommender-tab') runRecipeRecommender();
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
    btn.innerHTML = `<img src="assets/recipes/${recipeSlugify(recipe.name)}.png" onerror="this.src='assets/items/apple.png'">`;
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

  const rosterList = getCurrentRoster();

  const sortedList = [...rosterList].sort((a, b) => {
    const dexA = parseInt(getVal(a, 'National Dex #') || getVal(a, 'Dex')) || 9999;
    const dexB = parseInt(getVal(b, 'National Dex #') || getVal(b, 'Dex')) || 9999;
    return dexA - dexB;
  });

  sortedList.forEach(mon => {
    const nick = getVal(mon, 'Nickname') || getVal(mon, 'Pokemon');
    const species = getVal(mon, 'Pokemon') || '';
    const dex = getVal(mon, 'National Dex #') || getVal(mon, 'Dex') || '---';
    const spec = getVal(mon, 'Specialty') || '';
    const lvl = getVal(mon, 'Level') || 30;
    const nature = getVal(mon, 'Nature') || '';

    const textToSearch = `${dex} ${nick} ${species} ${spec} ${nature}`.toLowerCase();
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
      <span class="modal-mon-species">${species} (Lv.${lvl}${nature ? ` • ${nature}` : ''})</span>
      ${spec ? `<span class="modal-mon-spec">${spec}</span>` : ''}
      ${ingHTML}
    `;

    card.addEventListener('click', () => selectMonForSlot(mon));
    container.appendChild(card);
  });
}

export function selectMonForSlot(monOrNick) {
  const valInput = document.getElementById(`slot-mon-val-${activeModalSlot}`);
  const displayBtn = document.getElementById(`slot-name-display-${activeModalSlot}`);
  
  let mon = null;
  let nick = '';
  if (typeof monOrNick === 'object' && monOrNick !== null) {
    mon = monOrNick;
    nick = getVal(mon, 'Nickname') || getVal(mon, 'Pokemon');
  } else {
    nick = monOrNick;
    mon = globalData.find(m => (m.id && m.id === nick) || (getVal(m, 'Nickname') || getVal(m, 'Pokemon')) === nick);
  }

  if (valInput) {
    valInput.value = mon && mon.id ? mon.id : nick;
    valInput.dataset.monNick = nick;
  }
  if (displayBtn) displayBtn.textContent = nick;
  closeMonPickerModal();
  updateSlotDisplay(activeModalSlot);
}

export function clearSlot(slotIndex) {
  const valInput = document.getElementById(`slot-mon-val-${slotIndex}`);
  const displayBtn = document.getElementById(`slot-name-display-${slotIndex}`);
  if (valInput) {
    valInput.value = '';
    delete valInput.dataset.monNick;
  }
  if (displayBtn) displayBtn.textContent = '-- Open Slot --';
  updateSlotDisplay(slotIndex);
}

export function updateSlotDisplay(slotIndex) {
  const valInput = document.getElementById(`slot-mon-val-${slotIndex}`);
  const spriteImg = document.getElementById(`slot-sprite-${slotIndex}`);
  const readout = document.getElementById(`slot-ing-readout-${slotIndex}`);
  if (!spriteImg || !readout) return;

  const rawVal = valInput ? valInput.value : '';
  readout.innerHTML = '';

  if (!rawVal) {
    spriteImg.src = 'assets/pokemon/default.png';
    readout.innerHTML = '<span style="font-size:0.7rem; color:#94a3b8; font-weight:600;">Open for Auto-Fill</span>';
    return;
  }

  const statusVal = getToggleVal(`slot-status-toggles-${slotIndex}`) || 'Current';
  let monEntry = globalData.find(m => m.id && m.id === rawVal);
  if (!monEntry) {
    const entries = globalData.filter(m => (getVal(m, 'Nickname') || getVal(m, 'Pokemon')) === rawVal);
    if (statusVal === 'Current') {
      monEntry = entries.find(e => (getVal(e, 'Status') || '').toLowerCase() === 'current') || entries[0];
    } else {
      const targetLvl = parseInt(statusVal);
      monEntry = entries.find(e => parseInt(getVal(e, 'Level')) === targetLvl) || entries.find(e => (getVal(e, 'Status') || '').toLowerCase() === 'current') || entries[0];
    }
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
  return getCurrentRoster();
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

export function getInferedEvolutions(mon) {
  let evos = parseInt(getVal(mon, 'Evolutions'));
  if (isNaN(evos)) evos = parseInt(getVal(mon, 'Prior Evolutions'));
  if (!isNaN(evos)) return evos;
  
  const species = getVal(mon, 'Pokemon');
  const slug = (species || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const familyId = EVOLUTION_FAMILY_MAP[slug];
  if (!familyId) return 0;
  
  if (familyId === 'eevee_family') return slug === 'eevee' ? 0 : 1;
  if (familyId === 'slowpoke_family') return slug === 'slowpoke' ? 0 : 1;
  if (familyId === 'ralts_family') return slug === 'ralts' ? 0 : (slug === 'kirlia' ? 1 : 2);
  
  const familyMembers = Object.keys(EVOLUTION_FAMILY_MAP).filter(k => EVOLUTION_FAMILY_MAP[k] === familyId);
  const stage = familyMembers.indexOf(slug);
  return stage > 0 ? stage : 0;
}

export function renderRosterTable(data) {
  const tbody = document.getElementById('roster-table-body'); 
  if (!tbody) return;
  tbody.innerHTML = '';
  if (!data || data.length === 0) { tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:20px;">Please upload your roster.xlsx file above to populate your Pokémon data.</td></tr>'; return; }
  
  let baseFiltered = data;
  if (activeHighlights.size > 0) baseFiltered = data.filter(mon => activeHighlights.has(getVal(mon, 'Ingredient A')) || activeHighlights.has(getVal(mon, 'Ingredient B')) || activeHighlights.has(getVal(mon, 'Ingredient C')));

  // Apply multi-category filters
  if (hasActiveFilters()) {
    baseFiltered = baseFiltered.filter(mon => {
      const ingA = getVal(mon,'Ingredient A'), ingB = getVal(mon,'Ingredient B'), ingC = getVal(mon,'Ingredient C');
      if (activeFilters.ingredients.size > 0) {
        const hasIng = [...activeFilters.ingredients].every(f => ingA === f || ingB === f || ingC === f);
        if (!hasIng) return false;
      }
      if (activeFilters.skills.size > 0) {
        let sk = getVal(mon, 'Main Skill');
        if (!sk) {
          const stats = getPokemonStats(getVal(mon,'Pokemon') || '');
          sk = stats?.main_skill || '';
        }
        if (typeof sk === 'object') sk = sk.name || '';
        sk = typeof sk === 'string' ? sk : '';
        const base = sk.includes('(') ? sk.substring(0, sk.indexOf('(')).trim() : sk.trim();
        const matchFound = [...activeFilters.skills].some(f => f.toLowerCase() === base.toLowerCase());
        if (!matchFound) return false;
      }
      if (activeFilters.types.size > 0) {
        // Berry-based Sleep type lookup
        const stats = getPokemonStats(getVal(mon,'Pokemon') || '');
        const berryType = stats?.berry ? BERRY_SLEEP_TYPE[stats.berry] : null;
        if (!berryType) return false;
        const matchFound = [...activeFilters.types].some(t => t.toLowerCase() === berryType.toLowerCase());
        if (!matchFound) return false;
      }
      if (activeFilters.specialties.size > 0) {
        const spec = getVal(mon,'Specialty') || mon._stats?.specialty || mon.stats?.specialty || '';
        if (!activeFilters.specialties.has(spec)) return false;
      }
      return true;
    });
  }
  
  currentRenderedRows = baseFiltered.map((mon, idx) => {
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
      sim = calcProduction(species, simLvl, nature, subskills, getVal(mon, 'Ingredient B'), getVal(mon, 'Ingredient C'), getInferedEvolutions(mon), parseInt(getVal(mon, 'Skill Seeds')) || 0, getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings());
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
      cleanSkillName: (() => {
        const name = typeof (getVal(mon, 'Main Skill') || stats?.main_skill) === 'object' ? (getVal(mon, 'Main Skill') || stats?.main_skill).name : (getVal(mon, 'Main Skill') || stats?.main_skill || '');
        if (name.includes('(')) {
          const match = name.match(/(.*?)\s*\((.*?)\)/);
          if (match) return MAIN_SKILLS_DB[match[2].trim()] ? match[2].trim() : match[1].trim();
        }
        return name.trim();
      })(),
      skillLevel: sim ? sim.skillLevel : (parseInt(getVal(mon, 'Skill Level')) || 1),
      calcSkills: sim ? parseFloat(sim.expectedSkills) : 0,
      dailyBerryStr: sim ? sim.dailyBerryStrength : 0,
      dailyIngStr: sim ? sim.dailyIngredientStrength : 0,
      dailySkillStr: sim ? sim.dailySkillStrength : 0,
      ingredientCount: sim ? sim.slotYields.reduce((sum, slot) => sum + (slot ? slot.amount : 0), 0) : 0,
      strNum: sim ? (sim.dailyBerryStrength + sim.dailyIngredientStrength + sim.dailySkillStrength) : 0,
      simulatedSlotYields: sim ? sim.slotYields : [],
      skillType: sim ? sim.skillType : '',
      dailySkillYield: sim ? sim.dailySkillYield : 0,
      skillYields: sim ? sim.skillYields : []
    };
  });

  const sortSelectEl = document.getElementById('sort-select');
  const activeSortCol = sortSelectEl ? sortSelectEl.value : sortColumn;
  const sortDirBtnEl = document.getElementById('sort-dir-btn');
  const activeSortDir = sortDirBtnEl ? (sortDirBtnEl.textContent.includes('Asc') ? 'asc' : 'desc') : sortDirection;

  currentRenderedRows.sort((a, b) => {
    let valA, valB;
    if (activeSortCol === 'dex') { valA = parseInt(getVal(a, 'National Dex #') || getVal(a, 'Dex')) || 9999; valB = parseInt(getVal(b, 'National Dex #') || getVal(b, 'Dex')) || 9999; }
    if (['amtA', 'amtB', 'amtC'].includes(activeSortCol)) { 
      const key = activeSortCol.replace('amt', 'Amount '); 
      valA = parseFloat(getVal(a.mon, key)) || 0; 
      valB = parseFloat(getVal(b.mon, key)) || 0; 
    } else if (['species', 'nickname', 'level', 'status'].includes(activeSortCol)) { 
      const colMap = { species: 'Pokemon', nickname: 'Nickname', level: 'Level', status: 'Status' }; 
      valA = (getVal(a.mon, colMap[activeSortCol]) || '').toString().toLowerCase(); 
      valB = (getVal(b.mon, colMap[activeSortCol]) || '').toString().toLowerCase(); 
    } else {
      switch (activeSortCol) {
        case 'dex': valA = a.dex; valB = b.dex; break;
        case 'berries': valA = a.calcBerries; valB = b.calcBerries; break;
        case 'skills': valA = a.calcSkills; valB = b.calcSkills; break;
        case 'totalStr': valA = a.strNum; valB = b.strNum; break;
        case 'ingredientCount': valA = a.ingredientCount; valB = b.ingredientCount; break;
        default: valA = a.dex; valB = b.dex;
      }
    }
    if (valA < valB) return activeSortDir === 'asc' ? -1 : 1; if (valA > valB) return activeSortDir === 'asc' ? 1 : -1; return 0;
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
  currentRenderedRows.forEach(row => {
    // Berry Column
    const berryName = row.stats ? row.stats.berry : '';
    const isFavorite = getActiveFavoriteBerries().includes(berryName);
    const highlightStyle = isFavorite ? `box-shadow: 0 0 0 2px #fbbf24, 0 0 8px #f59e0b; border-radius:50%; background:#fffbeb;` : ``;
    const starBadge = isFavorite ? `<span style="position:absolute; top:-6px; right:-6px; font-size:0.75rem; line-height:1; filter:drop-shadow(0 1px 1px rgba(0,0,0,0.3));">⭐</span>` : ``;
    
    const berryHTML = `
      <div style="display:flex; flex-direction:column; gap:2px; font-size:0.85rem;">
        <div style="display:flex; align-items:center; gap:6px;">
          <div style="position:relative; ${highlightStyle}">
            <img src="assets/items/${slugify(berryName)}berry.png" style="width:26px;height:26px; display:block;" onerror="this.src='assets/items/sitrusberry.png'" />
            ${starBadge}
          </div>
          <strong>${row.calcBerries > 0 ? row.calcBerries.toFixed(1) : '---'}</strong>
        </div>
        <span style="font-size:0.8rem; color:#16a34a; font-weight:bold;">+${Math.floor(row.dailyBerryStr).toLocaleString()} Str</span>
      </div>
    `;

    // Main Skill Column
    let cleanSkillName = row.stats ? row.stats.main_skill : '';
    const skillLvl = row.skillLevel || 1;
    let skillYieldStr = '';
    
    if (row.skillYields && row.skillYields.length > 0) {
      skillYieldStr = row.skillYields.map(sy => {
        let color = '#64748b';
        if (sy.formatted.includes('🔮') || sy.type === 'zone_multiplier') color = '#a855f7';
        else if (sy.formatted.includes(' Str') || sy.formatted.includes('(+')) color = '#0ea5e9';
        if (sy.formatted.includes('Ing/day')) color = '#10b981';
        if (sy.formatted.includes('Energy')) color = '#f59e0b';
        if (sy.formatted.includes('Shards')) color = '#8b5cf6';
        if (sy.formatted.includes('Pot/day') || sy.formatted.includes('Pot Size') || sy.formatted.includes('Pot')) color = '#ef4444';
        if (sy.formatted.includes('Crit Rate') || sy.formatted.includes('Tasty Chance')) color = '#ec4899';
        return `<div style="font-size:0.8rem; color:${color}; font-weight:bold;">${sy.formatted}</div>`;
      }).join('');
    } else {
       skillYieldStr = `<div style="font-size:0.8rem; color:#64748b; font-weight:bold;">Varies</div>`;
    }

    const skillHTML = `
      <div style="display:flex; flex-direction:column; gap:2px; font-size:0.85rem;">
        <div style="font-size:0.7rem; color:#64748b; line-height:1.2; font-weight:bold; word-break:break-word;">${cleanSkillName} <span style="color:#0ea5e9;">(Lv. ${skillLvl})</span></div>
        <div style="display:flex; align-items:center; gap:4px;">
          <strong>${row.calcSkills > 0 ? row.calcSkills.toFixed(2) : '---'}</strong> procs/day
        </div>
        ${skillYieldStr}
      </div>
    `;
    
    // Consolidated Ingredients Column
    const aggIngs = {};
    const areaBonusMult = 1 + (currentAreaBonus / 100);
    if (row.ingredientCount > 0 && row.simulatedSlotYields) {
      row.simulatedSlotYields.forEach(sy => {
        if (!sy || sy.amount <= 0) return;
        if (!aggIngs[sy.name]) aggIngs[sy.name] = { amount: 0, strength: 0 };
        aggIngs[sy.name].amount += sy.amount;
      });
      Object.entries(aggIngs).forEach(([iName, iData]) => {
        const mealData = activeMealIngredients[iName];
        if (mealData) {
          const base = INGREDIENT_BASE_STRENGTH[iName] || 90;
          const boostedQty = Math.min(iData.amount, mealData.target);
          const excessQty = Math.max(0, iData.amount - mealData.target);
          aggIngs[iName].strength = ((boostedQty * base * mealData.multiplier) + (excessQty * base)) * areaBonusMult;
        } else {
          aggIngs[iName].strength = iData.amount * (INGREDIENT_BASE_STRENGTH[iName] || 90) * areaBonusMult;
        }
      });
    }

    let ingHTML = `<div style="display:flex; flex-direction:column; gap:4px;">`;
    if (Object.keys(aggIngs).length > 0) {
      Object.entries(aggIngs).forEach(([iName, iData]) => {
        const isMatched = !!activeMealIngredients[iName];
        const glowStyle = isMatched ? `box-shadow: 0 0 6px 2px rgba(16,185,129,0.4); background: #ecfdf5; border-color: #34d399;` : `background:#f8fafc; border:1px solid #e2e8f0;`;
        const valColor = isMatched ? `color:#059669;` : ``;
        ingHTML += `
          <div style="display:flex; align-items:center; gap:6px; font-size:0.85rem; padding:2px 6px; border-radius:6px; border:1px solid transparent; width:fit-content; ${glowStyle}">
            <img src="assets/ingredients/${slugify(iName)}.png" style="width:26px;height:26px;" />
            <strong style="width:32px; ${valColor}">${iData.amount.toFixed(1)}</strong>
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
       ingPreviewHTML += `<img src="assets/ingredients/${slugify(slot.name)}.png" style="width:26px;height:26px; ${filter}" title="${slot.name} (Lv ${slot.lvl})" />`;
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
    const bPct = (row.dailyBerryStr / totalStrNum) * 100 || 0;
    const iPct = (row.dailyIngStr / totalStrNum) * 100 || 0;
    const sPct = (row.dailySkillStr / totalStrNum) * 100 || 0;
    const gaugeHTML = `
      <div style="display:flex; width:100%; height:6px; border-radius:3px; overflow:hidden; background:#e2e8f0; margin-top:4px;">
        <div style="width:${bPct}%; background:#16a34a;" title="Berry: ${bPct.toFixed(1)}%"></div>
        <div style="width:${iPct}%; background:#d97706;" title="Ingredient: ${iPct.toFixed(1)}%"></div>
        <div style="width:${sPct}%; background:#0ea5e9;" title="Skill: ${sPct.toFixed(1)}%"></div>
      </div>
    `;

    htmlStr += `
      <tr>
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
        <td>${ingHTML}</td>
        <td>${skillHTML}</td>
        <td>
          <div style="display:flex; flex-direction:column; min-width:80px;">
            <strong style="color:#15803d; font-size:1.1rem;">${Math.floor(row.strNum).toLocaleString()}</strong>
            ${gaugeHTML}
          </div>
        </td>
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

// ============================================================================
// FILTER SYSTEM
// ============================================================================

// Type mapping for Pokémon (slug → type(s))
const POKEMON_TYPES = {
  bulbasaur:'Grass', ivysaur:'Grass', venusaur:'Grass', charmander:'Fire', charmeleon:'Fire', charizard:'Fire',
  squirtle:'Water', wartortle:'Water', blastoise:'Water', rattata:'Normal', raticate:'Normal',
  pikachu:'Electric', raichu:'Electric', sandshrew:'Ground', sandslash:'Ground', clefairy:'Fairy', clefable:'Fairy',
  vulpix:'Fire', ninetales:'Fire', jigglypuff:'Normal', wigglytuff:'Normal', psyduck:'Water', golduck:'Water',
  mankey:'Fighting', primeape:'Fighting', growlithe:'Fire', arcanine:'Fire', poliwag:'Water', poliwhirl:'Water', poliwrath:'Water',
  abra:'Psychic', kadabra:'Psychic', alakazam:'Psychic', machop:'Fighting', machoke:'Fighting', machamp:'Fighting',
  geodude:'Rock', graveler:'Rock', golem:'Rock', slowpoke:'Water', slowbro:'Water', slowking:'Water',
  magnemite:'Electric', magneton:'Electric', magnezone:'Electric', doduo:'Normal', dodrio:'Normal',
  seel:'Water', dewgong:'Water', gengar:'Ghost', drowzee:'Psychic', hypno:'Psychic', voltorb:'Electric', electrode:'Electric',
  exeggcute:'Grass', exeggutor:'Grass', cubone:'Ground', marowak:'Ground', lickitung:'Normal', lickilicky:'Normal',
  chansey:'Normal', blissey:'Normal', kangaskhan:'Normal', mr_mime:'Psychic', mrmime:'Psychic',
  scyther:'Bug', scizor:'Bug', jynx:'Ice', electabuzz:'Electric', electivire:'Electric',
  magmar:'Fire', magmortar:'Fire', pinsir:'Bug', tauros:'Normal', gyarados:'Water',
  lapras:'Water', eevee:'Normal', vaporeon:'Water', jolteon:'Electric', flareon:'Fire',
  espeon:'Psychic', umbreon:'Dark', leafeon:'Grass', glaceon:'Ice', sylveon:'Fairy',
  porygon:'Normal', porygon2:'Normal', porygonz:'Normal', snorlax:'Normal', dragonite:'Dragon',
  mew:'Psychic', mewtwo:'Psychic', chikorita:'Grass', bayleef:'Grass', meganium:'Grass',
  cyndaquil:'Fire', quilava:'Fire', typhlosion:'Fire', totodile:'Water', croconaw:'Water', feraligatr:'Water',
  hoothoot:'Normal', noctowl:'Normal', togepy:'Fairy', togetic:'Fairy', togekiss:'Fairy',
  mareep:'Electric', flaaffy:'Electric', ampharos:'Electric', bellossom:'Grass', sudowoodo:'Rock',
  politoed:'Water', jumpluff:'Grass', aipom:'Normal', ambipom:'Normal', sunflora:'Grass',
  wooper:'Water', quagsire:'Water', murkrow:'Dark', misdreavus:'Ghost', mismagius:'Ghost',
  girafarig:'Normal', dunsparce:'Normal', dudunsparce:'Normal', snubbull:'Fairy', granbull:'Fairy',
  heracross:'Bug', teddiursa:'Normal', ursaring:'Normal', ursaluna:'Normal',
  swinub:'Ice', piloswine:'Ice', mamoswine:'Ice', delibird:'Ice', houndour:'Dark', houndoom:'Dark',
  larvitar:'Rock', pupitar:'Rock', tyranitar:'Rock', lugia:'Psychic', ho_oh:'Fire', hooh:'Fire',
  celebi:'Grass', treecko:'Grass', grovyle:'Grass', sceptile:'Grass', torchic:'Fire', combusken:'Fire', blaziken:'Fire',
  mudkip:'Water', marshtomp:'Water', swampert:'Water', gardevoir:'Psychic', kirlia:'Psychic', ralts:'Psychic', gallade:'Psychic',
  masquerain:'Bug', breloom:'Grass', slakoth:'Normal', vigoroth:'Normal', slaking:'Normal',
  ninjask:'Bug', shedinja:'Bug', makuhita:'Fighting', hariyama:'Fighting', skitty:'Normal', delcatty:'Normal',
  mawile:'Fairy', aggron:'Steel', meditite:'Fighting', medicham:'Fighting', manectric:'Electric',
  plusle:'Electric', minun:'Electric', volbeat:'Bug', illumise:'Bug', roselia:'Grass', roserade:'Grass',
  wailmer:'Water', wailord:'Water', numel:'Fire', camerupt:'Fire', torkoal:'Fire',
  spoink:'Psychic', grumpig:'Psychic', trapinch:'Ground', vibrava:'Dragon', flygon:'Dragon',
  cacnea:'Grass', cacturne:'Grass', altaria:'Dragon', zangoose:'Normal', seviper:'Poison',
  lunatone:'Rock', solrock:'Rock', corphish:'Water', crawdaunt:'Water', feebas:'Water', milotic:'Water',
  absol:'Dark', snorunt:'Ice', glalie:'Ice', froslass:'Ice', spheal:'Ice', sealeo:'Ice', walrein:'Ice',
  clamperl:'Water', relicanth:'Water', luvdisc:'Water', bagon:'Dragon', shelgon:'Dragon', salamence:'Dragon',
  beldum:'Steel', metang:'Steel', metagross:'Steel', latias:'Dragon', latios:'Dragon',
  kyogre:'Water', groudon:'Ground', rayquaza:'Dragon', jirachi:'Steel', deoxys:'Psychic',
  turtwig:'Grass', grotle:'Grass', torterra:'Grass', chimchar:'Fire', monferno:'Fire', infernape:'Fire',
  piplup:'Water', prinplup:'Water', empoleon:'Water', starly:'Normal', staravia:'Normal', staraptor:'Normal',
  shinx:'Electric', luxio:'Electric', luxray:'Electric', budew:'Grass', riolu:'Fighting', lucario:'Fighting',
  hippopotas:'Ground', hippowdon:'Ground', croagunk:'Poison', toxicroak:'Poison',
  finneon:'Water', lumineon:'Water', snover:'Ice', abomasnow:'Ice', weavile:'Dark',
  electivire:'Electric', togekiss:'Fairy', leafeon:'Grass', glaceon:'Ice',
  gliscor:'Ground', mamoswine:'Ice', gallade:'Psychic', rotom:'Electric',
  dialga:'Steel', palkia:'Water', heatran:'Fire', regigigas:'Normal', giratina:'Ghost',
  cresselia:'Psychic', manaphy:'Water', darkrai:'Dark', shaymin:'Grass', arceus:'Normal',
  victini:'Psychic', snivy:'Grass', servine:'Grass', serperior:'Grass',
  tepig:'Fire', pignite:'Fire', emboar:'Fire', oshawott:'Water', dewott:'Water', samurott:'Water',
  lillipup:'Normal', herdier:'Normal', stoutland:'Normal', blitzle:'Electric', zebstrika:'Electric',
  drilbur:'Ground', excadrill:'Ground', audino:'Normal', tympole:'Water', palpitoad:'Water', seismitoad:'Water',
  sandile:'Ground', krokorok:'Ground', krookodile:'Ground', darumaka:'Fire', darmanitan:'Fire',
  maractus:'Grass', sigilyph:'Psychic', yamask:'Ghost', cofagrigus:'Ghost', tirtouga:'Water', carracosta:'Water',
  solosis:'Psychic', duosion:'Psychic', reuniclus:'Psychic', ducklett:'Water', swanna:'Water',
  vanillite:'Ice', vanillish:'Ice', vanilluxe:'Ice', deerling:'Normal', sawsbuck:'Normal',
  emolga:'Electric', joltik:'Bug', galvantula:'Bug', ferroseed:'Steel', ferrothorn:'Steel',
  eelektrik:'Electric', eelektross:'Electric', elgyem:'Psychic', beheeyem:'Psychic',
  litwick:'Ghost', lampent:'Ghost', chandelure:'Ghost', axew:'Dragon', fraxure:'Dragon', haxorus:'Dragon',
  cubchoo:'Ice', beartic:'Ice', cryogonal:'Ice', golett:'Ground', golurk:'Ground',
  pawniard:'Dark', bisharp:'Dark', bouffalant:'Normal', rufflet:'Normal', braviary:'Normal',
  vullaby:'Dark', mandibuzz:'Dark', heatmor:'Fire', durant:'Bug', deino:'Dragon', zweilous:'Dragon', hydreigon:'Dragon',
  larvesta:'Fire', volcarona:'Fire', cobalion:'Steel', terrakion:'Rock', virizion:'Grass',
  tornadus:'Flying', thundurus:'Electric', reshiram:'Dragon', zekrom:'Dragon', landorus:'Ground',
  kyurem:'Dragon', keldeo:'Water', meloetta:'Normal', genesect:'Bug',
  chespin:'Grass', quilladin:'Grass', chesnaught:'Grass', fennekin:'Fire', braixen:'Fire', delphox:'Fire',
  froakie:'Water', frogadier:'Water', greninja:'Water', bunnelby:'Normal', diggersby:'Normal',
  fletchling:'Normal', fletchinder:'Fire', talonflame:'Fire', scatterbug:'Bug', spewpa:'Bug', vivillon:'Bug',
  litleo:'Fire', pyroar:'Fire', flabebe:'Fairy', floette:'Fairy', florges:'Fairy',
  skiddo:'Grass', gogoat:'Grass', pancham:'Fighting', pangoro:'Fighting', furfrou:'Normal',
  espurr:'Psychic', meowstic:'Psychic', honedge:'Steel', doublade:'Steel', aegislash:'Steel',
  spritzee:'Fairy', aromatisse:'Fairy', swirlix:'Fairy', slurpuff:'Fairy',
  inkay:'Dark', malamar:'Dark', binacle:'Rock', barbaracle:'Rock', skrelp:'Poison', dragalge:'Dragon',
  clauncher:'Water', clawitzer:'Water', helioptile:'Electric', heliolisk:'Electric',
  tyrunt:'Rock', tyrantrum:'Rock', amaura:'Rock', aurorus:'Rock', sylveon:'Fairy',
  hawlucha:'Flying', dedenne:'Electric', carbink:'Rock', goomy:'Dragon', sliggoo:'Dragon', goodra:'Dragon',
  klefki:'Steel', phantump:'Ghost', trevenant:'Ghost', pumpkaboo:'Ghost', gourgeist:'Ghost',
  bergmite:'Ice', avalugg:'Ice', noibat:'Dragon', noivern:'Dragon', xerneas:'Fairy', yveltal:'Dark', zygarde:'Dragon',
  diancie:'Rock', hoopa:'Psychic', volcanion:'Fire',
  rowlet:'Grass', dartrix:'Grass', decidueye:'Ghost', litten:'Fire', torracat:'Fire', incineroar:'Fire',
  popplio:'Water', brionne:'Water', primarina:'Water', pikipek:'Normal', trumbeak:'Normal', toucannon:'Normal',
  yungoos:'Normal', gumshoos:'Normal', grubbin:'Bug', charjabug:'Bug', vikavolt:'Bug',
  crabrawler:'Fighting', crabominable:'Ice', oricorio:'Fire', cutiefly:'Fairy', ribombee:'Fairy',
  rockruff:'Rock', lycanroc:'Rock', wishiwashi:'Water', mareanie:'Poison', toxapex:'Poison',
  mudbray:'Ground', mudsdale:'Ground', fomantis:'Grass', lurantis:'Grass', morelull:'Grass', shiinotic:'Grass',
  salandit:'Poison', salazzle:'Poison', stufful:'Normal', bewear:'Normal', bounsweet:'Grass', steenee:'Grass', tsareena:'Grass',
  comfey:'Fairy', oranguru:'Normal', passimian:'Fighting', wimpod:'Bug', golisopod:'Bug',
  sandygast:'Ghost', palossand:'Ghost', pyukumuku:'Water', type_null:'Normal', silvally:'Normal',
  minior:'Rock', komala:'Normal', turtonator:'Dragon', togedemaru:'Electric', mimikyu:'Ghost',
  bruxish:'Water', drampa:'Dragon', dhelmise:'Ghost', jangmo_o:'Dragon', jangmoo:'Dragon', hakamo_o:'Dragon', kommo_o:'Dragon',
  tapu_koko:'Electric', tapukoko:'Electric', tapulele:'Psychic', tapu_lele:'Psychic',
  tapu_bulu:'Grass', tapubulu:'Grass', tapu_fini:'Water', tapufini:'Water',
  cosmog:'Psychic', cosmoem:'Psychic', solgaleo:'Psychic', lunala:'Psychic',
  nihilego:'Poison', buzzwole:'Bug', pheromosa:'Bug', xurkitree:'Electric', celesteela:'Steel',
  kartana:'Steel', guzzlord:'Dark', necrozma:'Psychic', magearna:'Fairy', marshadow:'Fighting', zeraora:'Electric',
  meltan:'Steel', melmetal:'Steel',
  grookey:'Grass', thwackey:'Grass', rillaboom:'Grass', scorbunny:'Fire', raboot:'Fire', cinderace:'Fire',
  sobble:'Water', drizzile:'Water', inteleon:'Water', skwovet:'Normal', greedent:'Normal',
  rookidee:'Flying', corvisquire:'Flying', corviknight:'Steel', blipbug:'Bug', dottler:'Bug', orbeetle:'Bug',
  nickit:'Dark', thievul:'Dark', gossifleur:'Grass', eldegoss:'Grass', wooloo:'Normal', dubwool:'Normal',
  chewtle:'Water', drednaw:'Water', yamper:'Electric', boltund:'Electric', rolycoly:'Rock', carkol:'Rock', coalossal:'Rock',
  applin:'Dragon', flapple:'Dragon', appletun:'Dragon', silicobra:'Ground', sandaconda:'Ground',
  cramorant:'Water', arrokuda:'Water', barraskewda:'Water', toxel:'Electric', toxtricity:'Electric',
  sizzlipede:'Fire', centiskorch:'Fire', clobbopus:'Fighting', grapploct:'Fighting',
  sinistea:'Ghost', polteageist:'Ghost', hatenna:'Psychic', hattrem:'Psychic', hatterene:'Psychic',
  impidimp:'Dark', morgrem:'Dark', grimmsnarl:'Dark', obstagoon:'Dark',
  perrserker:'Steel', cursola:'Ghost', sirfetchd:'Fighting', mr_rime:'Ice', mrrime:'Ice',
  runerigus:'Ground', milcery:'Fairy', alcremie:'Fairy', falinks:'Fighting', pincurchin:'Electric',
  snom:'Ice', frosmoth:'Ice', stonjourner:'Rock', eiscue:'Ice', indeedee:'Psychic',
  morpeko:'Electric', cufant:'Steel', copperajah:'Steel', dracozolt:'Dragon', arctozolt:'Electric',
  dracovish:'Water', arctovish:'Water', duraludon:'Dragon', dreepy:'Dragon', drakloak:'Dragon', dragapult:'Dragon',
  zacian:'Fairy', zamazenta:'Fighting', eternatus:'Poison', kubfu:'Fighting', urshifu:'Fighting',
  zarude:'Dark', regieleki:'Electric', regidrago:'Dragon', glastrier:'Ice', spectrier:'Ghost', calyrex:'Psychic',
  wyrdeer:'Normal', kleavor:'Bug', ursaluna:'Ground', basculegion:'Water', sneasler:'Fighting', overqwil:'Dark',
  enamorus:'Fairy',
  sprigatito:'Grass', floragato:'Grass', meowscarada:'Grass', fuecoco:'Fire', crocalor:'Fire', skeledirge:'Fire',
  quaxly:'Water', quaxwell:'Water', quaquaval:'Water', lechonk:'Normal', oinkologne:'Normal',
  tarountula:'Bug', spidops:'Bug', nymble:'Bug', lokix:'Bug', pawmi:'Electric', pawmo:'Electric', pawmot:'Electric',
  tandemaus:'Normal', maushold:'Normal', fidough:'Fairy', dachsbun:'Fairy',
  smoliv:'Grass', dolliv:'Grass', arboliva:'Grass', squawkabilly:'Normal',
  nacli:'Rock', naclstack:'Rock', garganacl:'Rock', charcadet:'Fire', armarouge:'Fire', ceruledge:'Fire',
  tadbulb:'Electric', bellibolt:'Electric', wattrel:'Electric', kilowattrel:'Electric',
  maschiff:'Dark', mabosstiff:'Dark', shroodle:'Poison', grafaiai:'Poison',
  bramblin:'Grass', brambleghast:'Ghost', toedscool:'Grass', toedscruel:'Grass',
  klawf:'Rock', capsakid:'Grass', scovillain:'Grass', rellor:'Bug', rabsca:'Psychic',
  flittle:'Psychic', espathra:'Psychic', tinkatink:'Fairy', tinkatuff:'Fairy', tinkaton:'Fairy',
  wiglett:'Water', wugtrio:'Water', bombirdier:'Dark', finizen:'Water', palafin:'Water',
  varoom:'Steel', revavroom:'Steel', cyclizar:'Dragon', orthworm:'Steel',
  glimmet:'Rock', glimmora:'Rock', greavard:'Ghost', houndstone:'Ghost',
  flamigo:'Flying', cetoddle:'Ice', cetitan:'Ice', veluza:'Water', dondozo:'Water',
  tatsugiri:'Dragon', annihilape:'Ghost', clodsire:'Poison', farigiraf:'Normal', dudunsparce:'Normal',
  kingambit:'Dark', great_tusk:'Fighting', scream_tail:'Fairy', brute_bonnet:'Grass', flutter_mane:'Fairy',
  slither_wing:'Bug', sandy_shocks:'Electric', iron_treads:'Ground', iron_bundle:'Ice',
  iron_hands:'Fighting', iron_jugulis:'Dark', iron_moth:'Fire', iron_thorns:'Rock',
  frigibax:'Dragon', arctibax:'Dragon', baxcalibur:'Dragon', gimmighoul:'Ghost', gholdengo:'Steel',
  wo_chien:'Dark', chien_pao:'Dark', ting_lu:'Dark', chi_yu:'Dark',
  roaring_moon:'Dragon', iron_valiant:'Fairy', koraidon:'Fighting', miraidon:'Electric',
  walking_wake:'Water', iron_leaves:'Grass',
};

const TYPE_COLORS = {
  Normal:'#a8a878', Fire:'#f08030', Water:'#6890f0', Electric:'#f8d030', Grass:'#78c850',
  Ice:'#98d8d8', Fighting:'#c03028', Poison:'#a040a0', Ground:'#e0c068', Flying:'#a890f0',
  Psychic:'#f85888', Bug:'#a8b820', Rock:'#b8a038', Ghost:'#705898', Dragon:'#7038f8',
  Dark:'#705848', Steel:'#b8b8d0', Fairy:'#ee99ac'
};

// Berry-to-Sleep-Type mapping (Pokémon Sleep typing is determined by berry)
const BERRY_SLEEP_TYPE = {
  'Belue':  'Steel',
  'Bluk':   'Ghost',
  'Cheri':  'Fighting',
  'Chesto': 'Poison',
  'Durin':  'Grass',
  'Figy':   'Ground',
  'Grepa':  'Electric',
  'Leppa':  'Fire',
  'Lum':    'Bug',
  'Mago':   'Psychic',
  'Oran':   'Water',
  'Pamtre': 'Flying',
  'Pecha':  'Fairy',
  'Persim': 'Normal',
  'Rawst':  'Ice',
  'Sitrus': 'Rock',
  'Wiki':   'Dark',
  'Yache':  'Dragon'
};

let activeFilters = { ingredients: new Set(), skills: new Set(), types: new Set(), specialties: new Set() };

function hasActiveFilters() {
  return activeFilters.ingredients.size > 0 || activeFilters.skills.size > 0 || activeFilters.types.size > 0 || activeFilters.specialties.size > 0;
}

export function openFilterModal() {
  const modal = document.getElementById('filter-modal');
  if (!modal) return;
  modal.style.display = 'flex';
  populateFilterModal();
}

export function closeFilterModal() {
  const modal = document.getElementById('filter-modal');
  if (modal) modal.style.display = 'none';
}

function populateFilterModal() {
  const data = globalData;
  if (!data) return;

  // Collect distinct values from roster
  const allIngs = new Set(), allTypes = new Set(), allSpecialties = new Set();
  data.forEach(mon => {
    ['Ingredient A','Ingredient B','Ingredient C'].forEach(k => { const v = getVal(mon, k); if (v) allIngs.add(v); });
    // Berry-based Sleep type from pokemonData
    const stats = getPokemonStats(getVal(mon,'Pokemon') || '');
    if (stats && stats.berry) {
      const t = BERRY_SLEEP_TYPE[stats.berry];
      if (t) allTypes.add(t);
    }
    const spec = getVal(mon,'Specialty') || stats?.specialty || '';
    if (spec) allSpecialties.add(spec);
  });

  // All skills from MAIN_SKILLS_DB keys (the authoritative source), excluding generic templates
  const allSkills = new Set(Object.keys(MAIN_SKILLS_DB).filter(k => !k.includes('#')).sort());

  // Ingredient grid — icon-only, no text labels, 30px icons
  const ingGrid = document.getElementById('filter-ing-grid');
  if (ingGrid) {
    ingGrid.innerHTML = [...allIngs].sort().map(ing => {
      const active = activeFilters.ingredients.has(ing);
      return `<div onclick="toggleFilter('ingredients','${ing}',this)" title="${ing}" style="display:flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:10px;border:2px solid ${active?'#3b82f6':'#e2e8f0'};background:${active?'#eff6ff':'white'};cursor:pointer;transition:all 0.15s;box-shadow:${active?'0 0 0 3px #93c5fd':'none'};">
        <img src="assets/ingredients/${slugify(ing)}.png" style="width:30px;height:30px;" draggable="false">
      </div>`;
    }).join('');
  }

  // Skill chips from MAIN_SKILLS_DB
  const skillGrid = document.getElementById('filter-skill-grid');
  if (skillGrid) {
    skillGrid.innerHTML = [...allSkills].sort().map(skill => {
      const active = activeFilters.skills.has(skill);
      return `<div onclick="toggleFilter('skills','${skill.replace(/'/g,"\'")}',this)" style="padding:5px 12px;border-radius:20px;border:2px solid ${active?'#0ea5e9':'#e2e8f0'};background:${active?'#f0f9ff':'#f8fafc'};color:${active?'#0369a1':'#475569'};cursor:pointer;font-size:0.78rem;font-weight:600;transition:all 0.15s;">${skill}</div>`;
    }).join('');
  }

  // Type badges using berry-based Sleep types
  const typeGrid = document.getElementById('filter-type-grid');
  if (typeGrid) {
    typeGrid.innerHTML = [...allTypes].sort().map(type => {
      const active = activeFilters.types.has(type);
      const bg = TYPE_COLORS[type] || '#94a3b8';
      return `<div onclick="toggleFilter('types','${type}',this)" style="padding:5px 14px;border-radius:20px;background:${active?bg:bg+'33'};color:${active?'white':'#334155'};border:2px solid ${bg};cursor:pointer;font-size:0.78rem;font-weight:700;transition:all 0.15s;">${type}</div>`;
    }).join('');
  }

  // Specialty chips
  const specGrid = document.getElementById('filter-specialty-grid');
  if (specGrid) {
    const specColors = { Berries:'#16a34a', Ingredients:'#d97706', Skills:'#0ea5e9' };
    specGrid.innerHTML = [...allSpecialties].sort().map(spec => {
      const active = activeFilters.specialties.has(spec);
      const bg = specColors[spec] || '#64748b';
      return `<div onclick="toggleFilter('specialties','${spec}',this)" style="padding:5px 14px;border-radius:20px;background:${active?bg:bg+'22'};color:${active?'white':'#334155'};border:2px solid ${bg};cursor:pointer;font-size:0.78rem;font-weight:700;transition:all 0.15s;">${spec}</div>`;
    }).join('');
  }
}

export function toggleFilter(category, value, el) {
  if (activeFilters[category].has(value)) {
    activeFilters[category].delete(value);
    el.style.borderColor = '#e2e8f0';
    el.style.background = 'white';
    el.style.color = '#334155';
  } else {
    activeFilters[category].add(value);
    // Re-populate to get consistent styling
    populateFilterModal();
  }
  
  // Auto-apply filters when toggled
  applyFilters();
}

export function applyFilters() {
  renderActiveFilterBadges();
  renderApp();
}

export function resetAllFilters() {
  activeFilters = { ingredients: new Set(), skills: new Set(), types: new Set(), specialties: new Set() };
  const badges = document.getElementById('active-filter-badges');
  const resetBtn = document.getElementById('reset-filters-btn');
  if (badges) { badges.innerHTML = ''; badges.style.display = 'none'; }
  if (resetBtn) resetBtn.style.display = 'none';
  renderApp();
}

function renderActiveFilterBadges() {
  const container = document.getElementById('active-filter-badges');
  const resetBtn = document.getElementById('reset-filters-btn');
  if (!container) return;
  if (!hasActiveFilters()) { container.innerHTML = ''; container.style.display = 'none'; if (resetBtn) resetBtn.style.display = 'none'; return; }

  container.style.display = 'flex';
  if (resetBtn) resetBtn.style.display = '';
  let html = '<span style="font-size:0.75rem;color:#64748b;font-weight:bold;align-self:center;">Filters:</span> ';
  const add = (set, color) => [...set].forEach(v => {
    html += `<span style="padding:2px 8px;border-radius:12px;background:${color};color:white;font-size:0.75rem;font-weight:bold;">${v}</span>`;
  });
  add(activeFilters.ingredients, '#d97706');
  add(activeFilters.skills, '#0ea5e9');
  add(activeFilters.types, '#7c3aed');
  add(activeFilters.specialties, '#16a34a');
  container.innerHTML = html;
}

export function getActiveFilters() { return activeFilters; }

// Expose to window
window.openFilterModal = openFilterModal;
window.closeFilterModal = closeFilterModal;
window.toggleFilter = toggleFilter;
window.applyFilters = applyFilters;
window.resetAllFilters = resetAllFilters;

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
let selectedSubskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
let activeSubslot = null;
  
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
          const levels = [10, 25, 50, 70, 80];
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
  const familyMembers = Object.keys(EVOLUTION_FAMILY_MAP).filter(k => EVOLUTION_FAMILY_MAP[k] === familyId);
  const familySize = familyMembers.length || 1;
  const maxEvos = Math.max(0, familySize - 1);
  const basePriorEvos = familyMembers.indexOf(slug) > 0 ? familyMembers.indexOf(slug) : 0;
  
  document.querySelectorAll('.evo-btn').forEach(b => {
    const val = parseInt(b.dataset.val) || 0;
    if (val <= maxEvos) {
      b.style.display = 'inline-block';
    } else {
      b.style.display = 'none';
      b.classList.remove('active');
    }
  });

  document.querySelectorAll('.evo-btn').forEach(b => b.classList.remove('active'));
  const targetEvoBtn = document.querySelector(`.evo-btn[data-val="${basePriorEvos}"]`) || document.querySelector('.evo-btn[data-val="0"]');
  if (targetEvoBtn) targetEvoBtn.classList.add('active');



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

    const sim = calcProduction(stats.name, level, selectedNature, subskills, selectedIngs[30], selectedIngs[60], evos, seeds, getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings());
    
    // Update Berries
    document.getElementById('live-berries').textContent = Number(sim.totalBerries).toFixed(1);
    document.getElementById('live-berry-icon').src = `assets/items/${slugify(stats.berry)}berry.png`;
    document.getElementById('live-berry-name').textContent = stats.berry;
    document.getElementById('live-berry-str').textContent = `+${Math.floor(sim.dailyBerryStrength).toLocaleString()} Str`;

    // Update Skills
    document.getElementById('live-skills').textContent = Number(sim.expectedSkills).toFixed(2);
    document.getElementById('live-skill-name').innerHTML = `${stats.main_skill} <span style="color:#0ea5e9;font-size:0.8rem;">(Lv. ${sim.skillLevel})</span>`;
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
          const displayName = POKEMON_BASE_STATS[m]?.name || m;
          div.textContent = displayName;
          div.addEventListener('click', () => {
            spInput.value = displayName;
            dropdown.style.display = 'none';
            handleSpeciesSelect(displayName);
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
  
  selectedSubskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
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
  const stats = getPokemonStats(species);
  if (!species || !stats) {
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
  [10, 25, 50, 70, 80].forEach(lvl => {
    if (selectedSubskills[lvl]) subskills.push({ level: lvl, name: selectedSubskills[lvl] });
  });

  const mon = editingMonIndex !== null ? { ...globalData[editingMonIndex] } : {};
  mon["Pokemon"] = species;
  mon["Nickname"] = nick;
  mon["Level"] = level;
  mon["Nature"] = selectedNature;
  mon["Evolutions"] = evos;
  mon["Skill Seeds"] = seeds;
  mon["Ingredient A"] = selectedIngs[1];
  mon["Ingredient B"] = selectedIngs[30] || selectedIngs[1];
  mon["Ingredient C"] = selectedIngs[60] || selectedIngs[1];
  mon["Subskills"] = JSON.stringify(subskills);
  mon["Status"] = mon["Status"] || "Current";
  mon["National Dex #"] = stats.dex;
  if (!mon.id) {
    mon.id = 'mon_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7);
  }

  // Pre-calculate ingredient amounts immediately
  try {
    const sim = calcProduction(species, level, selectedNature, subskills, mon["Ingredient B"], mon["Ingredient C"], evos, seeds, getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings());
    if (sim && sim.slotYields) {
      mon["Amount A"] = sim.slotYields[0] ? parseFloat(sim.slotYields[0].amount.toFixed(2)) : 0;
      mon["Amount B"] = sim.slotYields[1] ? parseFloat(sim.slotYields[1].amount.toFixed(2)) : 0;
      mon["Amount C"] = sim.slotYields[2] ? parseFloat(sim.slotYields[2].amount.toFixed(2)) : 0;
    }
  } catch(e) {}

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
export function openEditMonModal(idxOrId) {
  const idx = typeof idxOrId === 'number' ? idxOrId : globalData.findIndex(m => m.id === idxOrId);
  const mon = globalData[idx];
  if (!mon) return;
  
  editingMonIndex = idx;
  const m = document.getElementById('add-mon-modal');
  if (m) m.style.display = 'flex';
  document.getElementById('add-mon-title').textContent = 'Edit Pokémon';
  
  document.getElementById('add-mon-species').value = mon.Pokemon || '';
  // Save user's ingredient choices BEFORE handleSpeciesSelect resets them
  const savedIngA = mon['Ingredient A'] || '';
  const savedIngB = mon['Ingredient B'] || '';
  const savedIngC = mon['Ingredient C'] || '';
  handleSpeciesSelect(mon.Pokemon || '');
  // Restore the saved ingredient choices after species reset
  selectedIngs[1]  = savedIngA;
  selectedIngs[30] = savedIngB;
  selectedIngs[60] = savedIngC;
  // Highlight the correct ingredient option buttons
  document.querySelectorAll('.add-mon-ing-opt').forEach(opt => {
    const lvl = parseInt(opt.dataset.lvl);
    const matchVal = lvl === 1 ? savedIngA : lvl === 30 ? savedIngB : savedIngC;
    if (opt.dataset.name === matchVal) {
      opt.style.background = '#bfdbfe'; opt.style.border = '1px solid #3b82f6'; opt.classList.add('active');
    } else {
      opt.style.background = '#f1f5f9'; opt.style.border = '1px solid transparent'; opt.classList.remove('active');
    }
  });
  
  document.getElementById('add-mon-nick').value = mon.Nickname || '';
  document.getElementById('add-mon-level').value = mon.Level || 30;
  
  selectedNature = mon.Nature || 'Hardy';
  document.getElementById('add-mon-nature-label').innerHTML = `<strong>${selectedNature}</strong>`;
  
  selectedIngs[1] = mon['Ingredient A'] || '';
  selectedIngs[30] = mon['Ingredient B'] || '';
  selectedIngs[60] = mon['Ingredient C'] || '';
  
  selectedSubskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
  try {
     const parsed = JSON.parse(mon.Subskills || '[]');
     parsed.forEach(sk => {
       let lvl = parseInt(sk.level);
       if (lvl === 75) lvl = 70;
       if (lvl === 100) lvl = 80;
       if (selectedSubskills.hasOwnProperty(lvl)) {
         selectedSubskills[lvl] = sk.name;
       }
     });
  } catch(e) {}
  renderSubskillPool();
  
  document.querySelectorAll('.evo-btn').forEach(b => b.classList.remove('active'));
  const savedEvos = getInferedEvolutions(mon);
  const evoNode = document.querySelector(`.evo-btn[data-val="${savedEvos}"]`);
  if (evoNode) evoNode.classList.add('active');

  document.querySelectorAll('.seed-btn').forEach(b => b.classList.remove('active'));
  const savedSeeds = parseInt(getVal(mon, 'Skill Seeds')) || 0;
  const seedNode = document.querySelector(`.seed-btn[data-val="${savedSeeds}"]`);
  if (seedNode) seedNode.classList.add('active');

  setupAddMonModal();
  updateAddMonPreview();
}

export function deleteRosterMon(idxOrId) {
  const idx = typeof idxOrId === 'number' ? idxOrId : globalData.findIndex(m => m.id === idxOrId);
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

export function updateRosterMealSynergy() {
  if (!currentRenderedRows || !currentRenderedRows.length) return;
  const tbody = document.getElementById('roster-table-body');
  if (!tbody) return;

  const areaBonusMult = 1 + (currentAreaBonus / 100);

  currentRenderedRows.forEach((row, idx) => {
    const tr = tbody.children[idx];
    if (!tr) return;

    row.sim = calcProduction(
      row.species, row.simLvl, row.nature, row.subskills,
      getVal(row.mon, 'Ingredient B'), getVal(row.mon, 'Ingredient C'),
      getInferedEvolutions(row.mon), parseInt(getVal(row.mon, 'Skill Seeds')) || 0,
      getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings()
    );
    row.dailyIngStr = row.sim.dailyIngredientStrength;
    row.dailySkillStr = row.sim.dailySkillStrength;
    row.dailyBerryStr = row.sim.dailyBerryStrength;
    row.totalStr = row.sim.totalStrength;
    row.simulatedSlotYields = row.sim.slotYields;
    row.skillYields = row.sim.skillYields;

    const aggIngs = {};
    if (row.ingredientCount > 0 && row.simulatedSlotYields) {
      row.simulatedSlotYields.forEach(sy => {
        if (!sy || sy.amount <= 0) return;
        if (!aggIngs[sy.name]) aggIngs[sy.name] = { amount: 0, strength: 0 };
        aggIngs[sy.name].amount += sy.amount;
      });
      Object.entries(aggIngs).forEach(([iName, iData]) => {
        const mealData = activeMealIngredients[iName];
        if (mealData) {
          const base = INGREDIENT_BASE_STRENGTH[iName] || 90;
          const boostedQty = Math.min(iData.amount, mealData.target);
          const excessQty = Math.max(0, iData.amount - mealData.target);
          aggIngs[iName].strength = ((boostedQty * base * mealData.multiplier) + (excessQty * base)) * areaBonusMult;
        } else {
          aggIngs[iName].strength = iData.amount * (INGREDIENT_BASE_STRENGTH[iName] || 90) * areaBonusMult;
        }
      });
    }

    let ingHTML = `<div style="display:flex; flex-direction:column; gap:4px;">`;
    if (Object.keys(aggIngs).length > 0) {
      Object.entries(aggIngs).forEach(([iName, iData]) => {
        const isMatched = !!activeMealIngredients[iName];
        const glowStyle = isMatched ? `box-shadow: 0 0 6px 2px rgba(16,185,129,0.4); background: #ecfdf5; border-color: #34d399;` : `background:#f8fafc; border:1px solid #e2e8f0;`;
        const valColor = isMatched ? `color:#059669;` : ``;
        ingHTML += `
          <div style="display:flex; align-items:center; gap:6px; font-size:0.85rem; padding:2px 6px; border-radius:6px; border:1px solid transparent; width:fit-content; ${glowStyle}">
            <img src="assets/ingredients/${slugify(iName)}.png" style="width:26px;height:26px;" />
            <strong style="width:32px; ${valColor}">${iData.amount.toFixed(1)}</strong>
            <span style="font-size:0.75rem; color:#d97706; font-weight:bold; margin-left:8px;">+${Math.floor(iData.strength).toLocaleString()}</span>
          </div>
        `;
      });
    } else {
      ingHTML += `<span style="color:#94a3b8; font-size:0.85rem;">---</span>`;
    }
    ingHTML += `</div>`;

    let skillYieldStr = '';
    if (row.skillYields && row.skillYields.length > 0) {
      skillYieldStr = row.skillYields.map(sy => {
        let color = '#64748b';
        if (sy.formatted.includes('🔮') || sy.type === 'zone_multiplier') color = '#a855f7';
        else if (sy.formatted.includes(' Str') || sy.formatted.includes('(+')) color = '#0ea5e9';
        if (sy.formatted.includes('Ing/day')) color = '#10b981';
        if (sy.formatted.includes('Energy')) color = '#f59e0b';
        if (sy.formatted.includes('Shards')) color = '#8b5cf6';
        if (sy.formatted.includes('Pot/day') || sy.formatted.includes('Pot Size') || sy.formatted.includes('Pot')) color = '#ef4444';
        if (sy.formatted.includes('Crit Rate') || sy.formatted.includes('Tasty Chance')) color = '#ec4899';
        return `<div style="font-size:0.8rem; color:${color}; font-weight:bold;">${sy.formatted}</div>`;
      }).join('');
    } else {
       skillYieldStr = `<div style="font-size:0.8rem; color:#64748b; font-weight:bold;">Varies</div>`;
    }
    
    tr.children[2].innerHTML = ingHTML;
    
    const skillLvl = row.skillLevel || 1;
    tr.children[3].innerHTML = `
      <div style="display:flex; flex-direction:column; gap:2px; font-size:0.85rem;">
        <div style="font-size:0.7rem; color:#64748b; line-height:1.2; font-weight:bold; word-break:break-word;">${row.cleanSkillName} <span style="color:#0ea5e9;">(Lv. ${skillLvl})</span></div>
        <div style="display:flex; align-items:center; gap:4px;">
          <strong>${row.calcSkills > 0 ? row.calcSkills.toFixed(2) : '---'}</strong> procs/day
        </div>
        ${skillYieldStr}
      </div>
    `;

    const tStr = row.totalStr || 1;
    const bPct = (row.sim.dailyBerryStrength / tStr) * 100 || 0;
    const iPct = (row.sim.dailyIngredientStrength / tStr) * 100 || 0;
    const sPct = (row.sim.dailySkillStrength / tStr) * 100 || 0;
    const gaugeHTML = `
      <div style="display:flex; width:100%; height:6px; border-radius:3px; overflow:hidden; background:#e2e8f0; margin-top:4px;">
        <div style="width:${bPct}%; background:#16a34a;" title="Berry: ${bPct.toFixed(1)}%"></div>
        <div style="width:${iPct}%; background:#d97706;" title="Ingredient: ${iPct.toFixed(1)}%"></div>
        <div style="width:${sPct}%; background:#0ea5e9;" title="Skill: ${sPct.toFixed(1)}%"></div>
      </div>
    `;
    tr.children[4].innerHTML = `
      <div style="display:flex; flex-direction:column; min-width:80px;">
        <strong style="color:#15803d; font-size:1.1rem;">${Math.floor(row.totalStr).toLocaleString()}</strong>
        ${gaugeHTML}
      </div>
    `;
  });
}
