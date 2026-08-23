import re

with open('src/ui.js', 'r', encoding='utf-8') as f:
    code = f.read()

# 1. Add atgConfig and currentModalContext at the top
config_code = """
export let atgConfig = {
  island: 'Greengrass Isle',
  favoriteBerries: [],
  meals: { 1: null, 2: null, 3: null },
  category: 'Curry',
  levelBenchmark: 'C',
  areaBonus: 0,
  maxSkillSeeds: false
};
export let currentModalContext = 'global';
"""
code = code.replace("export let currentRenderedRows = [];", config_code + "\nexport let currentRenderedRows = [];")

# 2. Modify openIslandModal
island_modal_old = """export function openIslandModal() {
  document.getElementById('island-picker-modal').style.display = 'flex';
  renderIslandGrid();
}"""
island_modal_new = """export function openIslandModal(context = 'global') {
  currentModalContext = context;
  document.getElementById('island-picker-modal').style.display = 'flex';
  renderIslandGrid();
}"""
code = code.replace(island_modal_old, island_modal_new)

# 3. Modify renderIslandGrid
grid_old = """  islands.forEach(island => {
    const isExpert = island.includes('Expert');
    const badgeHtml = isExpert ? `<div style="position:absolute; top:-5px; right:-5px; background:#ef4444; color:white; font-size:0.6rem; padding:2px 4px; border-radius:4px; font-weight:bold; z-index:10;">EXPERT</div>` : '';
    const card = document.createElement('div');
    card.className = `island-card ${currentIsland === island ? 'active' : ''}`;
    card.style.position = 'relative';
    card.innerHTML = `
      ${badgeHtml}
      <img src="${getIslandImage(island)}" alt="${island}" onerror="this.onerror=null; this.src=window.FALLBACK_IMAGE_DATA_URI">
      <span class="island-name">${island}</span>
    `;
    card.addEventListener('click', () => {
      setCurrentIsland(island);
      renderIslandGrid();
      updateIslandTriggerCard();
      renderApp();
    });
    grid.appendChild(card);
  });

  if (currentIsland === 'Greengrass Isle' || currentIsland === 'Greengrass Expert') {"""

grid_new = """  const activeIsland = currentModalContext === 'atg' ? atgConfig.island : currentIsland;

  islands.forEach(island => {
    const isExpert = island.includes('Expert');
    const badgeHtml = isExpert ? `<div style="position:absolute; top:-5px; right:-5px; background:#ef4444; color:white; font-size:0.6rem; padding:2px 4px; border-radius:4px; font-weight:bold; z-index:10;">EXPERT</div>` : '';
    const card = document.createElement('div');
    card.className = `island-card ${activeIsland === island ? 'active' : ''}`;
    card.style.position = 'relative';
    card.innerHTML = `
      ${badgeHtml}
      <img src="${getIslandImage(island)}" alt="${island}" onerror="this.onerror=null; this.src=window.FALLBACK_IMAGE_DATA_URI">
      <span class="island-name">${island}</span>
    `;
    card.addEventListener('click', () => {
      if (currentModalContext === 'atg') {
        atgConfig.island = island;
        if (island !== 'Greengrass Isle' && island !== 'Greengrass Expert') {
           atgConfig.favoriteBerries = [];
        }
        updateIslandTriggerCard();
        pulseGeneratorBtn();
      } else {
        setCurrentIsland(island);
        updateIslandTriggerCard();
        renderApp();
      }
      renderIslandGrid();
    });
    grid.appendChild(card);
  });

  if (activeIsland === 'Greengrass Isle' || activeIsland === 'Greengrass Expert') {"""
code = code.replace(grid_old, grid_new)


# 4. Modify renderGGBerryPicker
berry_picker_regex = r"function renderGGBerryPicker\(\) \{.*?\n\s+grid\.appendChild\(div\);\n\s+\}\);\n\}"
berry_old_match = re.search(berry_picker_regex, code, re.DOTALL)
if berry_old_match:
    berry_old = berry_old_match.group(0)
    berry_new = """function renderGGBerryPicker() {
  const grid = document.getElementById('gg-berry-grid');
  if (!grid || !window.BERRY_DATA) return;
  grid.innerHTML = '';

  const grouped = {};
  window.BERRY_DATA.forEach(b => {
    const type = b.type || 'Other';
    if (!grouped[type]) grouped[type] = [];
    grouped[type].push(b);
  });
  
  const activeBerries = currentModalContext === 'atg' ? atgConfig.favoriteBerries : getActiveFavoriteBerries();

  Object.keys(grouped).forEach(type => {
    const div = document.createElement('div');
    div.innerHTML = `<div style="font-weight:bold; margin:8px 0; font-size:0.8rem; color:#94a3b8; text-transform:uppercase;">${type}</div>`;
    const flex = document.createElement('div');
    flex.style.display = 'flex'; flex.style.gap = '8px'; flex.style.flexWrap = 'wrap';

    grouped[type].forEach(b => {
      const isFav = activeBerries.includes(b.name);
      const card = document.createElement('div');
      card.className = `berry-pill ${isFav ? 'active' : ''}`;
      card.innerHTML = `<img src="assets/items/${slugify(b.name)}berry.png" onerror="this.onerror=null; this.src=window.FALLBACK_IMAGE_DATA_URI"><span>${b.name}</span>`;
      card.addEventListener('click', () => {
         if (currentModalContext === 'atg') {
             let idx = atgConfig.favoriteBerries.indexOf(b.name);
             if (idx > -1) {
                 atgConfig.favoriteBerries.splice(idx, 1);
             } else if (atgConfig.favoriteBerries.length < 3) {
                 atgConfig.favoriteBerries.push(b.name);
             }
             updateIslandTriggerCard();
             pulseGeneratorBtn();
         } else {
             const newFavs = [...getActiveFavoriteBerries()];
             let idx = newFavs.indexOf(b.name);
             if (idx > -1) {
                 newFavs.splice(idx, 1);
             } else if (newFavs.length < 3) {
                 newFavs.push(b.name);
             }
             setCustomFavoriteBerry(0, newFavs[0] || '');
             setCustomFavoriteBerry(1, newFavs[1] || '');
             setCustomFavoriteBerry(2, newFavs[2] || '');
             updateIslandTriggerCard();
             renderApp();
         }
         renderGGBerryPicker();
      });
      flex.appendChild(card);
    });
    div.appendChild(flex);
    grid.appendChild(div);
  });
}"""
    code = code.replace(berry_old, berry_new)
else:
    print("Failed to match renderGGBerryPicker")


# MEAL MODAL LOGIC
code = code.replace(
    "export function openMealModal() {",
    "export function openMealModal(context = 'global') {\n  currentModalContext = context;"
)

meal_summary_old = """function updateModalMealSummary() {
  const container = document.getElementById('modal-meal-summary-slots');
  if (!container) return;
  container.innerHTML = '';
  
  const totalSlots = 3;
  for(let i=1; i<=totalSlots; i++) {
    const m = activeMealSlots[i];
    const el = document.createElement('div');"""

meal_summary_new = """function updateModalMealSummary() {
  const container = document.getElementById('modal-meal-summary-slots');
  if (!container) return;
  container.innerHTML = '';
  
  const activeMeals = currentModalContext === 'atg' ? atgConfig.meals : activeMealSlots;
  
  const totalSlots = 3;
  for(let i=1; i<=totalSlots; i++) {
    const m = activeMeals[i];
    const el = document.createElement('div');"""
code = code.replace(meal_summary_old, meal_summary_new)

meal_summary_old2 = """      activeMealSlots[i] = null;
      updateModalMealSummary();
      updateMealTriggerCard();
      renderRecipeGrid();
      renderApp();"""
meal_summary_new2 = """      if (currentModalContext === 'atg') {
        atgConfig.meals[i] = null;
        updateModalMealSummary();
        updateMealTriggerCard();
        renderRecipeGrid();
        pulseGeneratorBtn();
      } else {
        activeMealSlots[i] = null;
        updateModalMealSummary();
        updateMealTriggerCard();
        renderRecipeGrid();
        renderApp();
      }"""
code = code.replace(meal_summary_old2, meal_summary_new2)

setup_meal_modal_old = """  const clearAllBtn = document.getElementById('modal-clear-all-meals-btn');
  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', () => {
      activeMealSlots[1] = null;
      activeMealSlots[2] = null;
      activeMealSlots[3] = null;
      updateModalMealSummary();
      updateMealTriggerCard();
      renderRecipeGrid();
      renderApp();
    });
  }"""
setup_meal_modal_new = """  const clearAllBtn = document.getElementById('modal-clear-all-meals-btn');
  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', () => {
      if (currentModalContext === 'atg') {
         atgConfig.meals[1] = null;
         atgConfig.meals[2] = null;
         atgConfig.meals[3] = null;
         updateModalMealSummary();
         updateMealTriggerCard();
         renderRecipeGrid();
         pulseGeneratorBtn();
      } else {
         activeMealSlots[1] = null;
         activeMealSlots[2] = null;
         activeMealSlots[3] = null;
         updateModalMealSummary();
         updateMealTriggerCard();
         renderRecipeGrid();
         renderApp();
      }
    });
  }"""
code = code.replace(setup_meal_modal_old, setup_meal_modal_new)


# Update updateIslandTriggerCard to support ATG state
trigger_island_old = """function updateIslandTriggerCard() {
  const nameEl = document.getElementById('active-island-name');
  const imgEl = document.getElementById('active-island-img');
  const berriesEl = document.getElementById('island-berry-slots');
  if (!nameEl || !imgEl || !berriesEl) return;

  nameEl.textContent = currentIsland;
  imgEl.src = getIslandImage(currentIsland);
  
  berriesEl.innerHTML = '';
  const berries = getActiveFavoriteBerries();
  berries.forEach(b => {
    berriesEl.innerHTML += `<img src="assets/items/${slugify(b)}berry.png" title="${b}">`;
  });

  // Update Auto-Team Generator trigger card if it exists
  const atgNameEl = document.getElementById('atg-island-trigger-name');
  const atgImgEl = document.getElementById('atg-island-trigger-img');
  if (atgNameEl) atgNameEl.textContent = currentIsland;
  if (atgImgEl) atgImgEl.src = getIslandImage(currentIsland);"""

trigger_island_new = """function updateIslandTriggerCard() {
  const nameEl = document.getElementById('active-island-name');
  const imgEl = document.getElementById('active-island-img');
  const berriesEl = document.getElementById('island-berry-slots');
  if (nameEl && imgEl && berriesEl) {
    nameEl.textContent = currentIsland;
    imgEl.src = getIslandImage(currentIsland);
    
    berriesEl.innerHTML = '';
    const berries = getActiveFavoriteBerries();
    berries.forEach(b => {
      berriesEl.innerHTML += `<img src="assets/items/${slugify(b)}berry.png" title="${b}">`;
    });
  }

  // Update Auto-Team Generator trigger card if it exists
  const atgNameEl = document.getElementById('atg-island-trigger-name');
  const atgImgEl = document.getElementById('atg-island-trigger-img');
  if (atgNameEl) atgNameEl.textContent = atgConfig.island;
  if (atgImgEl) atgImgEl.src = getIslandImage(atgConfig.island);"""
code = code.replace(trigger_island_old, trigger_island_new)

# Meal Trigger
trigger_meal_old = """export function updateMealTriggerCard() {
  const nameEl = document.getElementById('active-meal-name');
  if (!nameEl) return;
  
  const meals = [activeMealSlots[1], activeMealSlots[2], activeMealSlots[3]].filter(m => m !== null);
  
  if (meals.length === 0) {
    nameEl.textContent = 'None';
  } else {
    nameEl.textContent = `${meals.length} Meal${meals.length > 1 ? 's' : ''}`;
  }

  const atgNameEl = document.getElementById('atg-meal-trigger-name');
  if (atgNameEl) {
    if (meals.length === 0) {
      atgNameEl.textContent = 'None';
    } else {
      atgNameEl.textContent = `${meals.length} Meal${meals.length > 1 ? 's' : ''}`;
    }
  }
}"""

trigger_meal_new = """export function updateMealTriggerCard() {
  const nameEl = document.getElementById('active-meal-name');
  if (nameEl) {
    const meals = [activeMealSlots[1], activeMealSlots[2], activeMealSlots[3]].filter(m => m !== null);
    if (meals.length === 0) {
      nameEl.textContent = 'None';
    } else {
      nameEl.textContent = `${meals.length} Meal${meals.length > 1 ? 's' : ''}`;
    }
  }

  const atgNameEl = document.getElementById('atg-meal-trigger-name');
  if (atgNameEl) {
    const atgMeals = [atgConfig.meals[1], atgConfig.meals[2], atgConfig.meals[3]].filter(m => m !== null);
    if (atgMeals.length === 0) {
      atgNameEl.textContent = 'Configure Meals';
    } else {
      atgNameEl.textContent = `${atgMeals.length} Meal${atgMeals.length > 1 ? 's' : ''}`;
    }
  }
}"""
code = code.replace(trigger_meal_old, trigger_meal_new)

# renderRecipeGrid replacements
recipe_grid_regex = r"function renderRecipeGrid\(\) \{.*?\n\s+grid\.appendChild\(card\);\n\s+\}\);\n\}"
recipe_old_match = re.search(recipe_grid_regex, code, re.DOTALL)
if recipe_old_match:
    recipe_old = recipe_old_match.group(0)
    recipe_new = """function renderRecipeGrid() {
  const grid = document.getElementById('meal-recipe-grid');
  if (!grid) return;
  grid.innerHTML = '';
  
  const activeMeals = currentModalContext === 'atg' ? atgConfig.meals : activeMealSlots;
  
  const filtered = (window.RECIPES_DATA || []).filter(r => r.category.includes(mealModalActiveCat));
  
  filtered.forEach(r => {
    const hasSlot = [1,2,3].some(s => activeMeals[s]?.name === r.name);
    
    const card = document.createElement('div');
    card.className = `recipe-card ${hasSlot ? 'active' : ''}`;
    card.style.position = 'relative';
    
    let activePillsHtml = '';
    if (hasSlot) {
      [1,2,3].forEach(slot => {
        if (activeMeals[slot]?.name === r.name) {
          activePillsHtml += `<div style="background:#8b5cf6; color:white; font-size:0.65rem; padding:2px 6px; border-radius:12px; font-weight:bold; margin-right:4px; display:inline-block;">Slot ${slot}</div>`;
        }
      });
    }

    const powerFormatted = r.basePower ? Math.floor(r.basePower).toLocaleString() : (r.maxPower ? Math.floor(r.maxPower).toLocaleString() : '0');
    const lv70PowerFormatted = r.maxPower ? Math.floor(r.maxPower).toLocaleString() : '0';
    
    card.innerHTML = `
      ${activePillsHtml ? `<div style="position:absolute; top:-10px; right:10px;">${activePillsHtml}</div>` : ''}
      <img src="assets/recipes/${recipeSlugify(r.name)}.png" onerror="this.onerror=null; this.src=window.FALLBACK_IMAGE_DATA_URI">
      <div class="recipe-name">${r.name}</div>
      <div class="recipe-power">Lv 1: ${powerFormatted} | Lv 70: ${lv70PowerFormatted}</div>
      <div style="display:flex; justify-content:center; gap:8px; margin-top:8px;">
         <button class="recipe-action-btn" data-slot="1">S1</button>
         <button class="recipe-action-btn" data-slot="2">S2</button>
         <button class="recipe-action-btn" data-slot="3">S3</button>
      </div>
    `;

    card.querySelectorAll('.recipe-action-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const slot = parseInt(e.target.dataset.slot);
        
        if (currentModalContext === 'atg') {
          if (atgConfig.meals[slot]?.name === r.name) {
            atgConfig.meals[slot] = null;
          } else {
            atgConfig.meals[slot] = r;
          }
          updateModalMealSummary();
          updateMealTriggerCard();
          renderRecipeGrid();
          pulseGeneratorBtn();
        } else {
          if (activeMeals[slot]?.name === r.name) {
            activeMeals[slot] = null;
          } else {
            activeMeals[slot] = r;
          }
          updateModalMealSummary();
          updateMealTriggerCard();
          renderRecipeGrid();
          renderApp();
        }
      });
    });
    
    grid.appendChild(card);
  });
}"""
    code = code.replace(recipe_old, recipe_new)


with open('src/ui.js', 'w', encoding='utf-8') as f:
    f.write(code)

print("UI modals decoupled.")
