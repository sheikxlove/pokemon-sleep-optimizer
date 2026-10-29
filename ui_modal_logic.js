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
let activeSubslot = null;
let selectedSubskills = { 10: null, 25: null, 50: null, 70: null, 80: null };

export function setupAddMonModal() {
  // Nature grid
  const nGrid = document.getElementById('add-mon-nature-grid');
  if (nGrid) {
    nGrid.innerHTML = '';
    Object.entries(NATURES).forEach(([n, eff]) => {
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
      nGrid.appendChild(chip);
    });
    
    document.getElementById('add-mon-nature-toggle').addEventListener('click', () => {
      nGrid.style.display = nGrid.style.display === 'none' ? 'grid' : 'none';
    });
  }

  // Subskill slots
  document.querySelectorAll('.subskill-slot').forEach(slot => {
    slot.addEventListener('click', () => {
      document.querySelectorAll('.subskill-slot').forEach(s => s.classList.remove('active-slot'));
      slot.classList.add('active-slot');
      activeSubslot = slot.dataset.lvl;
    });
    
    const clearBtn = slot.querySelector('.sub-clear');
    clearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const lvl = slot.dataset.lvl;
      selectedSubskills[lvl] = null;
      slot.querySelector('.sub-name').textContent = 'Select a subskill...';
      slot.classList.remove('has-skill');
      clearBtn.style.display = 'none';
      renderSubskillPool();
      updateAddMonPreview();
    });
  });

  renderSubskillPool();
  
  // Species autocomplete binding
  const spInput = document.getElementById('add-mon-species');
  if (spInput) {
    spInput.addEventListener('input', () => {
      const val = spInput.value.toLowerCase().trim();
      const dropdown = document.getElementById('add-mon-autocomplete');
      dropdown.innerHTML = '';
      if (!val) { dropdown.style.display = 'none'; return; }
      
      const matches = Object.keys(window.POKEMON_DATA).filter(k => k.toLowerCase().includes(val));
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
          div.addEventListener('mouseout', () => div.style.background = 'transparent');
          dropdown.appendChild(div);
        });
      } else {
        dropdown.style.display = 'none';
      }
    });
  }


  // Evo buttons
  document.querySelectorAll('.evo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.evo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateAddMonPreview();
    });
  });
  
  // Seed buttons
  document.querySelectorAll('.seed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.seed-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateAddMonPreview();
    });
  });
  
  // Input listeners

  ['add-mon-level', 'add-mon-evos', 'add-mon-seeds'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', updateAddMonPreview);
  });
}

function renderSubskillPool() {
  const pool = document.getElementById('subskill-pool');
  if (!pool) return;
  pool.innerHTML = '';
  const used = Object.values(selectedSubskills).filter(Boolean);
  
  SUBSKILLS.forEach(skill => {
    const chip = document.createElement('div');
    chip.className = 'sub-chip';
    chip.textContent = skill;
    if (used.includes(skill)) {
      chip.classList.add('selected');
    } else {
      chip.addEventListener('click', () => {
        if (!activeSubslot) activeSubslot = Object.keys(selectedSubskills).find(k => !selectedSubskills[k]);
        if (!activeSubslot) return;
        
        selectedSubskills[activeSubslot] = skill;
        const slot = document.getElementById(`subslot-${activeSubslot}`);
        slot.querySelector('.sub-name').textContent = skill;
        slot.querySelector('.sub-clear').style.display = 'inline-block';
        slot.classList.add('has-skill');
        
        activeSubslot = null;
        document.querySelectorAll('.subskill-slot').forEach(s => s.classList.remove('active-slot'));
        const next = Object.keys(selectedSubskills).find(k => !selectedSubskills[k]);
        if (next) {
          activeSubslot = next;
          document.getElementById(`subslot-${next}`).classList.add('active-slot');
        }
        
        renderSubskillPool();
        updateAddMonPreview();
      });
    }
    pool.appendChild(chip);
  });
}

let activeIngSlot = null;
function handleSpeciesSelect(species) {
  const stats = getPokemonStats(species);
  if (!stats) return;
  
  const ings = stats.ingredients;
  const ingA = ings.lvl1[0];
  const possibleB = ings.lvl30.map(i => i.name);
  const possibleC = ings.lvl60.map(i => i.name);
  
  selectedIngs[1] = ingA.name;
  selectedIngs[30] = possibleB[0];
  selectedIngs[60] = possibleC[0];
  
  updateIngVisuals(stats);

  // Update Evolution Buttons dynamically based on family size
  // Assuming EVOLUTION_FAMILY_MAP is imported in ui.js (which it should be or we'll fetch it from window/state)
  // Let's hardcode a quick check for family max
  let maxEvos = 0;
  try {
    const familyId = EVOLUTION_FAMILY_MAP[species.toLowerCase()];
    if (familyId) {
      const familySize = Object.keys(EVOLUTION_FAMILY_MAP).filter(k => EVOLUTION_FAMILY_MAP[k] === familyId).length;
      maxEvos = familySize - 1; 
      if (maxEvos > 2) maxEvos = 2; // Cap at 2
      if (maxEvos < 0) maxEvos = 0;
    }
  } catch (e) {
    maxEvos = 2; // fallback
  }

  // If no family map, we can just use 2 as max
  document.querySelectorAll('.evo-btn').forEach(btn => {
    const val = parseInt(btn.dataset.val);
    btn.style.display = (val <= maxEvos) ? 'inline-block' : 'none';
  });
}


function updateIngVisuals(stats) {
  const boxA = document.getElementById('ing-slot-A');
  const boxB = document.getElementById('ing-slot-B');
  const boxC = document.getElementById('ing-slot-C');
  
  document.getElementById('ing-img-A').innerHTML = `<img src="assets/ingredients/${slugify(selectedIngs[1])}.png" style="width:30px;height:30px;"><div style="font-size:0.7rem;">${stats.ingredients.lvl1[0].amount}</div>`;
  
  const bObj = stats.ingredients.lvl30.find(i => i.name === selectedIngs[30]);
  document.getElementById('ing-img-B').innerHTML = `<img src="assets/ingredients/${slugify(selectedIngs[30])}.png" style="width:30px;height:30px;"><div style="font-size:0.7rem;">${bObj.amount}</div>`;
  
  const cObj = stats.ingredients.lvl60.find(i => i.name === selectedIngs[60]);
  document.getElementById('ing-img-C').innerHTML = `<img src="assets/ingredients/${slugify(selectedIngs[60])}.png" style="width:30px;height:30px;"><div style="font-size:0.7rem;">${cObj.amount}</div>`;

  [boxA, boxB, boxC].forEach(b => {
    b.onclick = () => {
      document.querySelectorAll('.ing-slot-box').forEach(el => el.classList.remove('active-slot'));
      b.classList.add('active-slot');
      activeIngSlot = parseInt(b.dataset.lvl);
      renderIngOptions(stats);
    };
  });
}

function renderIngOptions(stats) {
  const panel = document.getElementById('ing-options-panel');
  const grid = document.getElementById('ing-options-grid');
  panel.style.display = 'block';
  grid.innerHTML = '';
  
  let pool = [];
  if (activeIngSlot === 1) pool = stats.ingredients.lvl1;
  if (activeIngSlot === 30) pool = stats.ingredients.lvl30;
  if (activeIngSlot === 60) pool = stats.ingredients.lvl60;
  
  pool.forEach(ing => {
    const div = document.createElement('div');
    div.className = 'ing-opt-chip';
    div.innerHTML = `<img src="assets/ingredients/${slugify(ing.name)}.png" style="width:24px;height:24px;"><span style="font-size:0.75rem;">${ing.amount}</span>`;
    div.onclick = () => {
      selectedIngs[activeIngSlot] = ing.name;
      updateIngVisuals(stats);
      panel.style.display = 'none';
      updateAddMonPreview();
    };
    grid.appendChild(div);
  });
}

export function updateAddMonPreview() {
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

  const sim = calcProduction(species, level, selectedNature, subskills, selectedIngs[30], selectedIngs[60], evos, seeds);
  
  document.getElementById('live-berries').textContent = sim.totalBerries;
  document.getElementById('live-skills').textContent = sim.expectedSkills;
  
  let ingHTML = '';
  sim.slotYields.forEach(sy => {
    if (!sy) return;
    ingHTML += `<div style="display:flex;align-items:center;gap:4px;"><img src="assets/ingredients/${slugify(sy.name)}.png" style="width:20px;"><strong style="color:white;font-size:0.8rem;">${sy.amount.toFixed(1)}</strong></div>`;
  });
  document.getElementById('live-ings').innerHTML = ingHTML || '<span style="color:#94a3b8;">--</span>';
  
  document.getElementById('live-str').textContent = (sim.dailyBerryStrength + sim.dailyIngredientStrength + sim.dailySkillStrength).toLocaleString();
}

export function openAddMonModal() {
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
  document.querySelectorAll('.sub-clear').forEach(el => el.style.display='none');
  document.querySelectorAll('.sub-name').forEach(el => el.textContent='Select a subskill...');
  document.querySelectorAll('.subskill-slot').forEach(s => s.classList.remove('has-skill'));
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

import { setGlobalData } from './state.js';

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
  [10, 25, 50, 70, 80].forEach(lvl => {
    if (selectedSubskills[lvl]) subskills.push({ level: lvl, name: selectedSubskills[lvl] });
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

  globalData.push(mon);
  setGlobalData(globalData);
  closeAddMonModal();
  renderApp();
}
