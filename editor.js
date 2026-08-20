import { POKEMON_BASE_STATS } from './src/pokemonData.js?v=2';

let db = {};
let currentEditingId = null;
let currentEditingSlot = null; // 'lvl1', 'lvl30', or 'lvl60'
let currentEditingIndex = 0;
let selectedPokemon = new Set();
let bulkMode = null;

const INGREDIENTS = {
  1: { name: "Honey" },
  2: { name: "Snoozy Tomato" },
  3: { name: "Soothing Cacao" },
  4: { name: "Fancy Apple" },
  5: { name: "Greengrass Soybeans" },
  6: { name: "Bean Sausage" },
  7: { name: "Glossy Avocado" },
  8: { name: "Soft Potato" },
  9: { name: "Fiery Herb" },
  10: { name: "Warming Ginger" },
  11: { name: "Pure Oil" },
  12: { name: "Moomoo Milk" },
  13: { name: "Fancy Egg" },
  14: { name: "Large Leek" },
  15: { name: "Tasty Mushroom" },
  16: { name: "Slowpoke Tail" },
  17: { name: "Greengrass Corn" },
  18: { name: "Plump Pumpkin" },
  19: { name: "Rousing Coffee" }
};

const ING_NAME_MAP = {};
Object.keys(INGREDIENTS).forEach(k => {
  ING_NAME_MAP[INGREDIENTS[k].name.toLowerCase()] = parseInt(k);
});

function getIngImg(id) {
  if (!INGREDIENTS[id]) return 'assets/ingredients/honey.png';
  const cleanName = INGREDIENTS[id].name.toLowerCase().replace(/\s/g, '');
  return `assets/ingredients/${cleanName}.png`;
}

function normalizeDB(data) {
  let normalized = {};
  for (const k in data) {
    let mon = JSON.parse(JSON.stringify(data[k]));
    let ingNormalized = { lvl1: [], lvl30: [], lvl60: [] };
    const source = mon.ingredients || mon.ingredientSlots;
    
    if (source) {
      ['lvl1', 'lvl30', 'lvl60'].forEach(lvl => {
        let pool = source[lvl];
        if (pool) {
          if (Array.isArray(pool)) ingNormalized[lvl] = pool;
          else ingNormalized[lvl] = [pool]; // convert obj to array
        }
      });
    }
    
    // Ensure defaults so UI doesn't crash
    if (ingNormalized.lvl1.length === 0) ingNormalized.lvl1.push({ name: 'Honey', count: 1 });
    if (ingNormalized.lvl30.length === 0) ingNormalized.lvl30.push({ name: 'Honey', count: 1 });
    if (ingNormalized.lvl60.length === 0) ingNormalized.lvl60.push({ name: 'Honey', count: 1 });
    
    // Sort ingredients to always be A, B, C order
    if (ingNormalized.lvl1.length > 0) {
      const ingA = ingNormalized.lvl1[0].name;
      let ingB = null;
      
      if (ingNormalized.lvl30.length > 1) {
        const bObj = ingNormalized.lvl30.find(i => i.name !== ingA);
        if (bObj) ingB = bObj.name;
      }
      
      const getSortWeight = (name) => {
        if (name === ingA) return 1;
        if (name === ingB) return 2;
        return 3;
      };
      
      ingNormalized.lvl30.sort((a, b) => getSortWeight(a.name) - getSortWeight(b.name));
      ingNormalized.lvl60.sort((a, b) => getSortWeight(a.name) - getSortWeight(b.name));
    }
    
    mon.ingredients = ingNormalized;
    delete mon.ingredientSlots; // strip variations
    normalized[k] = mon;
  }
  return normalized;
}

function init() {
  const saved = localStorage.getItem('pokeDbLive');
  let baseData = JSON.parse(JSON.stringify(POKEMON_BASE_STATS));
  
  if (saved) {
    try {
      db = JSON.parse(saved);
      // Ensure all base pokemon exist in db (in case new ones added)
      for (const k in baseData) {
        if (!db[k]) db[k] = baseData[k];
      }
    } catch(e) {
      db = baseData;
    }
  } else {
    db = baseData;
  }

  // Deep normalize all entries
  db = normalizeDB(db);

  populateFilters();
  setupEventListeners();
  renderGrid();
  lucide.createIcons();
}

function updateBulkActionBar() {
  const bar = document.getElementById('bulkActionBar');
  if (selectedPokemon.size > 0) {
    document.getElementById('bulkCount').innerText = selectedPokemon.size;
    bar.classList.add('active');
  } else {
    bar.classList.remove('active');
  }
}

function populateFilters() {
  const mainSkills = new Set();
  
  for (const k in db) {
    const skill = db[k].main_skill || db[k].mainSkill;
    if (skill) mainSkills.add(skill);
  }
  
  const skillSelect = document.getElementById('filter-mainskill');
  if (skillSelect) {
    Array.from(mainSkills).sort().forEach(skill => {
      const opt = document.createElement('div');
      opt.className = 'chip';
      opt.dataset.value = skill.toLowerCase();
      opt.innerText = skill;
      skillSelect.appendChild(opt);
    });
  }
  
  const ingSelect = document.getElementById('filter-ingredient');
  if (ingSelect) {
    Object.entries(INGREDIENTS).sort((a,b) => a[1].name.localeCompare(b[1].name)).forEach(([id, ing]) => {
      const opt = document.createElement('div');
      opt.className = 'chip';
      opt.dataset.value = ing.name.toLowerCase();
      opt.title = ing.name;
      opt.style.padding = '0.4rem';
      opt.innerHTML = `<img src="${getIngImg(id)}" style="width:24px; height:24px; vertical-align:middle;">`;
      ingSelect.appendChild(opt);
    });
  }
}

function setupEventListeners() {
  document.getElementById('searchInput').addEventListener('input', renderGrid);
  
  // Use event delegation for chips so dynamically added ones work
  document.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip) {
      const parent = chip.closest('.chip-group');
      if (parent) {
        if (chip.classList.contains('active') && chip.dataset.value !== 'all') {
          chip.classList.remove('active');
          const allChip = parent.querySelector('.chip[data-value="all"]');
          if (allChip) allChip.classList.add('active');
        } else {
          parent.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
          chip.classList.add('active');
        }
        renderGrid();
      }
    }
  });

  document.getElementById('themeToggle').addEventListener('click', () => {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    html.setAttribute('data-theme', current === 'dark' ? 'light' : 'dark');
    lucide.createIcons();
  });

  document.getElementById('exportBtn').addEventListener('click', exportData);
  
  const resetBtn = document.getElementById('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (confirm("Reset everything to the freshly updated Grok database? All your manual edits will be lost!")) {
        localStorage.removeItem('pokeDbLive');
        location.reload();
      }
    });
  }
  
  document.getElementById('closeModalBtn').addEventListener('click', closeModal);
  document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
  document.getElementById('saveModalBtn').addEventListener('click', saveModal);
  
  document.getElementById('applyIngredientBtn').addEventListener('click', applyIngredientSelection);

  // Bulk Edit Event Listeners
  document.getElementById('btnBulkClear').addEventListener('click', () => {
    selectedPokemon.clear();
    renderGrid();
    updateBulkActionBar();
  });

  document.getElementById('btnBulkSkill').addEventListener('click', () => {
    bulkMode = 'skill';
    document.getElementById('bulkModalTitle').innerText = 'Bulk Edit Main Skill';
    let skillOptionsHtml = '';
    document.querySelectorAll('#filter-mainskill .chip').forEach(chip => {
      if (chip.dataset.value !== 'all') {
        skillOptionsHtml += `<option value="${chip.innerText}">${chip.innerText}</option>`;
      }
    });
    document.getElementById('bulkModalBody').innerHTML = `
      <div class="form-group">
        <label>Select New Main Skill</label>
        <select id="bulkSelectVal" class="filter-select" style="width:100%; border-radius:8px;">
          ${skillOptionsHtml}
        </select>
      </div>
    `;
    document.getElementById('bulkModal').classList.add('active');
  });

  document.getElementById('btnBulkIngredient').addEventListener('click', () => {
    bulkMode = 'ingredient';
    document.getElementById('bulkModalTitle').innerText = 'Bulk Edit Ingredient';
    let ingOptionsHtml = '';
    Object.values(INGREDIENTS).sort((a,b) => a.name.localeCompare(b.name)).forEach(ing => {
      ingOptionsHtml += `<option value="${ing.name}">${ing.name}</option>`;
    });
    document.getElementById('bulkModalBody').innerHTML = `
      <div class="form-group" style="margin-bottom:1rem;">
        <label>Target Slot</label>
        <select id="bulkSlotTarget" class="filter-select" style="width:100%; border-radius:8px;">
          <option value="lvl1-0">Level 1</option>
          <option value="lvl30-0">Level 30 (Slot 1)</option>
          <option value="lvl30-1">Level 30 (Slot 2)</option>
          <option value="lvl60-0">Level 60 (Slot 1)</option>
          <option value="lvl60-1">Level 60 (Slot 2)</option>
          <option value="lvl60-2">Level 60 (Slot 3)</option>
        </select>
      </div>
      <div class="form-group" style="margin-bottom:1rem;">
        <label>New Ingredient</label>
        <select id="bulkSelectVal" class="filter-select" style="width:100%; border-radius:8px;">
          ${ingOptionsHtml}
        </select>
      </div>
      <div class="form-group">
        <label>Quantity</label>
        <input type="number" id="bulkQtyVal" value="1" min="1" max="15" />
      </div>
    `;
    document.getElementById('bulkModal').classList.add('active');
  });

  document.getElementById('closeBulkModalBtn').addEventListener('click', () => document.getElementById('bulkModal').classList.remove('active'));
  document.getElementById('cancelBulkModalBtn').addEventListener('click', () => document.getElementById('bulkModal').classList.remove('active'));

  document.getElementById('saveBulkModalBtn').addEventListener('click', () => {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    
    if (bulkMode === 'skill') {
      const val = document.getElementById('bulkSelectVal').value;
      selectedPokemon.forEach(key => {
        db[key].main_skill = val;
        db[key].lastUpdated = now;
      });
    } else if (bulkMode === 'ingredient') {
      const val = document.getElementById('bulkSelectVal').value;
      const slot = document.getElementById('bulkSlotTarget').value.split('-'); // e.g. ["lvl30", "1"]
      const lvl = slot[0];
      const idx = parseInt(slot[1]);
      const qty = parseInt(document.getElementById('bulkQtyVal').value);
      
      selectedPokemon.forEach(key => {
        const mon = db[key];
        if (mon.ingredients[lvl] && mon.ingredients[lvl][idx]) {
          mon.ingredients[lvl][idx].name = val;
          mon.ingredients[lvl][idx].count = qty;
          mon.lastUpdated = now;
        }
      });
    }
    
    localStorage.setItem('pokeDbLive', JSON.stringify(db));
    document.getElementById('bulkModal').classList.remove('active');
    selectedPokemon.clear();
    updateBulkActionBar();
    renderGrid();
  });
}

function renderGrid() {
  const grid = document.getElementById('pokemonGrid');
  const search = document.getElementById('searchInput').value.toLowerCase();
  
  const specFilter = document.querySelector('#filter-specialty .active')?.dataset.value || 'all';
  const sleepFilter = document.querySelector('#filter-sleep .active')?.dataset.value || 'all';
  
  const activeSkill = document.querySelector('#filter-mainskill .active')?.dataset.value || 'all';
  const activeIng = document.querySelector('#filter-ingredient .active')?.dataset.value || 'all';

  grid.innerHTML = `
    <div class="matrix-header matrix-row">
      <div>Select</div>
      <div>Pokémon</div>
      <div>Badges</div>
      <div>Freq</div>
      <div>Carry</div>
      <div>Ing %</div>
      <div>Skill %</div>
      <div>Main Skill</div>
      <div>Ingredients</div>
      <div></div>
    </div>
  `;
  
  const entries = Object.entries(db).sort((a, b) => {
    const aId = a[1].dex || a[1].id || 0;
    const bId = b[1].dex || b[1].id || 0;
    return aId - bId;
  });
  
  let count = 0;

  let skillOptionsHtml = '';
  document.querySelectorAll('#filter-mainskill .chip').forEach(opt => {
    if (opt.dataset.value !== 'all') {
      skillOptionsHtml += `<option value="${opt.innerText}">${opt.innerText}</option>`;
    }
  });

  entries.forEach(([key, mon]) => {
    if (search && !mon.name.toLowerCase().includes(search) && mon.dex != search && mon.id != search) return;
    
    const specialty = (mon.specialty || '').toLowerCase();
    const sleepType = (mon.sleep_type || '').toLowerCase();
    const skill = (mon.main_skill || mon.mainSkill || '').toLowerCase();
    
    if (specFilter !== 'all' && !specialty.includes(specFilter)) return;
    if (sleepFilter !== 'all' && !sleepType.includes(sleepFilter)) return;
    
    if (activeSkill !== 'all' && skill !== activeSkill) return;
    
    if (activeIng !== 'all') {
      let hasIng = false;
      ['lvl1', 'lvl30', 'lvl60'].forEach(lvl => {
        if (mon.ingredients[lvl] && mon.ingredients[lvl].some(i => i.name.toLowerCase() === activeIng)) {
          hasIng = true;
        }
      });
      if (!hasIng) return;
    }
    
    count++;
    
    const card = document.createElement('div');
    card.className = 'pokemon-card matrix-row';
    card.dataset.specialty = specialty.includes('ingredient') ? 'ingredient' : (specialty.includes('berry') ? 'berry' : 'skill');
    
    const dexNum = mon.dex || mon.id || 0;
    const dexPadded = String(dexNum).padStart(3, '0');
    
    let ingHtml = '';
    ['lvl1', 'lvl30', 'lvl60'].forEach(level => {
      const poolArr = mon.ingredients[level];
      if (poolArr && poolArr.length > 0) {
        ingHtml += `<div style="display:flex; gap:0.25rem; align-items:center; padding:0 0.5rem; border-right:1px solid rgba(255,255,255,0.1);">
                      <span style="font-size:0.75rem; font-weight:bold; color:var(--text-secondary);">${level.replace('lvl','L')}</span>`;
        poolArr.forEach((ing, index) => {
          const id = ING_NAME_MAP[ing.name?.toLowerCase()] || 1;
          const countAmt = ing.count || ing.qty || 1;
          ingHtml += `
            <div class="ingredient-slot grid-ing-slot" data-key="${key}" data-lvl="${level}" data-idx="${index}" data-id="${id}" data-qty="${countAmt}" style="transform:scale(0.8); transform-origin:center; margin:-6px; cursor:pointer;" title="${ing.name}">
              <img src="${getIngImg(id)}" class="ingredient-icon" onerror="this.src='https://via.placeholder.com/32?text=?';this.onerror=null;">
              <span class="ingredient-qty" style="font-size:0.9rem;">${countAmt}</span>
            </div>
          `;
        });
        ingHtml += `</div>`;
      }
    });

    const lastUpdated = mon.lastUpdated ? `<i data-lucide="clock" style="width:14px; height:14px;"></i> Updated: ${mon.lastUpdated}` : `<i data-lucide="clock" style="width:14px; height:14px;"></i> Original`;
    const mainSkill = mon.main_skill || mon.mainSkill || 'Unknown Skill';
    
    let finalSkillHtml = skillOptionsHtml;
    if (!finalSkillHtml.includes(`value="${mainSkill}"`)) {
      finalSkillHtml += `<option value="${mainSkill}">${mainSkill}</option>`;
    }

    card.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:center;">
        <input type="checkbox" class="bulk-cb" data-key="${key}" style="width:18px; height:18px; cursor:pointer;" ${selectedPokemon.has(key) ? 'checked' : ''} />
      </div>
      
      <div style="display:flex; align-items:center; gap:0.75rem;">
        <div style="position:relative; width:44px; height:44px;">
          <img src="assets/pokemon/${dexPadded}.png" style="width:100%; height:100%; object-fit:contain; position:absolute; top:0; left:0; z-index:2;" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
        </div>
        <div style="line-height:1.2;">
          <div style="font-weight:bold; font-size:1rem; color:var(--text-primary);">${mon.name}</div>
          <div style="font-size:0.8rem; color:var(--text-secondary);">#${dexPadded}</div>
        </div>
      </div>
      
      <div style="display:flex; flex-direction:column; justify-content:center; gap:0.35rem;">
        <span class="badge badge-specialty" style="padding:0.2rem 0.5rem; font-size:0.75rem;">${mon.specialty}</span>
        ${mon.berry ? `<span class="badge" style="background:var(--accent-secondary); color:black; font-weight:bold; padding:0.2rem 0.5rem; font-size:0.75rem;"><img src="assets/items/${mon.berry.toLowerCase().replace(/\s/g, '')}berry.png" class="berry-icon" onerror="this.style.display='none'">${mon.berry}</span>` : ''}
      </div>

      <div style="font-weight:bold; font-size:0.95rem; color:var(--text-primary); text-align:center;">${mon.base_freq_s || 0}s</div>
      <div style="font-weight:bold; font-size:0.95rem; color:var(--text-primary); text-align:center;">${mon.base_inventory || 0}</div>
      <div style="font-weight:bold; font-size:0.95rem; color:var(--text-primary); text-align:center;">${((mon.base_ing_rate || 0) * 100).toFixed(1)}%</div>
      <div style="font-weight:bold; font-size:0.95rem; color:var(--text-primary); text-align:center;">${((mon.base_skill_rate || 0) * 100).toFixed(1)}%</div>
      
      <div style="background:rgba(0,0,0,0.15); border:1px solid var(--card-border); padding:0.35rem 0.5rem; border-radius:8px; display:flex; align-items:center; gap:0.35rem;">
        <i data-lucide="zap" style="width:14px; height:14px; color:var(--accent-primary);"></i> 
        <select class="quick-skill-select" style="flex:1; background:transparent; border:none; color:var(--text-primary); font-weight:bold; font-size:0.85rem; outline:none; cursor:pointer;">
          ${finalSkillHtml.replace(`value="${mainSkill}"`, `value="${mainSkill}" selected`)}
        </select>
      </div>

      <div style="display:flex; align-items:center;">
        ${ingHtml}
      </div>
      
      <button class="btn-icon edit-btn" style="width:36px; height:36px;" title="${mon.lastUpdated ? 'Updated: '+mon.lastUpdated : 'Original'}"><i data-lucide="edit-2" style="width:16px; height:16px;"></i></button>
    `;
    
    card.querySelector('.edit-btn').addEventListener('click', () => openModal(key));
    
    card.querySelector('.bulk-cb').addEventListener('change', (e) => {
      if (e.target.checked) selectedPokemon.add(key);
      else selectedPokemon.delete(key);
      updateBulkActionBar();
    });
    
    card.querySelector('.quick-skill-select').addEventListener('change', (e) => {
      db[key].main_skill = e.target.value;
      const now = new Date();
      db[key].lastUpdated = now.toISOString().replace('T', ' ').substring(0, 19);
      localStorage.setItem('pokeDbLive', JSON.stringify(db));
    });
    
    card.querySelectorAll('.grid-ing-slot').forEach(slot => {
      slot.addEventListener('click', (e) => {
        const tgt = e.currentTarget;
        currentEditingId = tgt.dataset.key;
        openIngredientPicker(tgt.dataset.lvl, parseInt(tgt.dataset.idx), parseInt(tgt.dataset.id), parseInt(tgt.dataset.qty), tgt);
      });
    });
    
    grid.appendChild(card);
  });
  
  document.getElementById('countDisplay').innerText = `Showing ${count} Pokémon`;
  lucide.createIcons();
}

function openModal(key) {
  currentEditingId = key;
  const mon = db[key];
  
  const dexNum = mon.dex || mon.id || 0;
  
  document.getElementById('modalTitle').innerText = `Edit ${mon.name} #${dexNum}`;
  document.getElementById('editMainSkill').value = mon.main_skill || mon.mainSkill || '';
  document.getElementById('editBerry').value = mon.berry || '';
  
  // Set specialty dropdown safely
  const spec = (mon.specialty || "Ingredients");
  const specDropdown = document.getElementById('editSpecialty');
  let matched = false;
  for (let i = 0; i < specDropdown.options.length; i++) {
    if (specDropdown.options[i].value.toLowerCase() === spec.toLowerCase()) {
      specDropdown.selectedIndex = i;
      matched = true;
      break;
    }
  }
  if (!matched) specDropdown.value = "Ingredients";

  document.getElementById('editFreq').value = mon.base_freq_s || 0;
  document.getElementById('editCarry').value = mon.base_inventory || 0;
  document.getElementById('editIngRate').value = ((mon.base_ing_rate || 0) * 100).toFixed(2);
  document.getElementById('editSkillRate').value = ((mon.base_skill_rate || 0) * 100).toFixed(2);
  
  renderModalIngredients(mon);
  
  document.getElementById('ingredientPicker').style.display = 'none';
  document.getElementById('editorModal').classList.add('active');
}

// ... (skip down to saveModal) ...

function renderModalIngredients(mon) {
  const container = document.getElementById('modalIngredients');
  container.innerHTML = '';
  
  ['lvl1', 'lvl30', 'lvl60'].forEach(level => {
    const poolArr = mon.ingredients[level];
    
    const levelGroup = document.createElement('div');
    levelGroup.style.display = 'flex';
    levelGroup.style.gap = '0.5rem';
    levelGroup.style.alignItems = 'center';
    levelGroup.style.background = 'rgba(0,0,0,0.2)';
    levelGroup.style.padding = '0.5rem';
    levelGroup.style.borderRadius = '8px';
    levelGroup.style.width = '100%';
    levelGroup.style.marginBottom = '0.5rem';
    
    const label = document.createElement('div');
    label.style.fontSize = '0.8rem';
    label.style.fontWeight = 'bold';
    label.style.width = '40px';
    label.style.color = 'var(--text-secondary)';
    label.innerText = level.toUpperCase();
    levelGroup.appendChild(label);
    
    poolArr.forEach((ing, index) => {
      const id = ING_NAME_MAP[ing.name?.toLowerCase()] || 1;
      const countAmt = ing.count || ing.qty || 1;
      
      const slot = document.createElement('div');
      slot.className = 'ingredient-slot';
      slot.style.transform = 'scale(0.85)';
      slot.innerHTML = `
        <img src="${getIngImg(id)}" class="ingredient-icon" onerror="this.src='https://via.placeholder.com/32';">
        <span class="ingredient-qty">${countAmt}</span>
      `;
      slot.addEventListener('click', () => openIngredientPicker(level, index, id, countAmt, slot));
      levelGroup.appendChild(slot);
    });
    
    container.appendChild(levelGroup);
  });
}

function openIngredientPicker(level, index, currentId, currentQty, slotEl) {
  currentEditingSlot = level;
  currentEditingIndex = index;
  const picker = document.getElementById('ingredientPicker');
  const grid = document.getElementById('pickerGrid');
  
  document.querySelectorAll('#modalIngredients .ingredient-slot').forEach(s => s.style.border = 'none');
  slotEl.style.border = '2px solid var(--accent-primary)';
  slotEl.style.borderRadius = '8px';
  slotEl.style.padding = '4px';
  
  grid.innerHTML = '';
  Object.entries(INGREDIENTS).forEach(([id, data]) => {
    const item = document.createElement('div');
    item.className = `picker-item ${currentId == id ? 'selected' : ''}`;
    item.dataset.id = id;
    item.innerHTML = `
      <img src="${getIngImg(id)}" class="ingredient-icon" title="${data.name}" onerror="this.src='https://via.placeholder.com/32';">
    `;
    item.addEventListener('click', () => {
      grid.querySelectorAll('.picker-item').forEach(i => i.classList.remove('selected'));
      item.classList.add('selected');
    });
    grid.appendChild(item);
  });
  
  document.getElementById('pickerQty').value = currentQty;
  picker.style.display = 'block';
}

function applyIngredientSelection() {
  if (!currentEditingSlot || currentEditingId === null) return;
  
  const selectedEl = document.querySelector('#pickerGrid .selected');
  if (!selectedEl) return;
  
  const newId = parseInt(selectedEl.dataset.id);
  const newName = INGREDIENTS[newId].name;
  const newQty = parseInt(document.getElementById('pickerQty').value);
  
  const mon = db[currentEditingId];
  mon.ingredients[currentEditingSlot][currentEditingIndex].name = newName;
  mon.ingredients[currentEditingSlot][currentEditingIndex].count = newQty;
  
  const now = new Date();
  mon.lastUpdated = now.toISOString().replace('T', ' ').substring(0, 19);
  localStorage.setItem('pokeDbLive', JSON.stringify(db));
  
  if (document.getElementById('editorModal').classList.contains('active')) {
    renderModalIngredients(mon);
  } else {
    renderGrid();
  }
  document.getElementById('ingredientPicker').style.display = 'none';
}

function closeModal() {
  document.getElementById('editorModal').classList.remove('active');
  currentEditingId = null;
  currentEditingSlot = null;
}

function saveModal() {
  if (!currentEditingId) return;
  
  const mon = db[currentEditingId];
  mon.main_skill = document.getElementById('editMainSkill').value;
  mon.berry = document.getElementById('editBerry').value;
  mon.specialty = document.getElementById('editSpecialty').value;
  mon.base_freq_s = parseInt(document.getElementById('editFreq').value);
  mon.base_inventory = parseInt(document.getElementById('editCarry').value);
  mon.base_ing_rate = parseFloat(document.getElementById('editIngRate').value) / 100.0;
  mon.base_skill_rate = parseFloat(document.getElementById('editSkillRate').value) / 100.0;
  
  const now = new Date();
  mon.lastUpdated = now.toISOString().replace('T', ' ').substring(0, 19);
  
  localStorage.setItem('pokeDbLive', JSON.stringify(db));
  
  closeModal();
  renderGrid();
}

function exportData() {
  const payload = `export const POKEMON_BASE_STATS = ${JSON.stringify(db, null, 2)};\n`;
  const blob = new Blob([payload], { type: 'application/javascript' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pokemonData.js';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

document.addEventListener('DOMContentLoaded', init);
