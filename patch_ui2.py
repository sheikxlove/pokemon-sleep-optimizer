import re

with open('src/ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

# 1. Update handleSpeciesSelect to update the sprite
species_logic = """
function handleSpeciesSelect(species) {
  const stats = getPokemonStats(species);
  if (!stats) return;
  
  // Set Sprite
  const spriteEl = document.getElementById('add-mon-sprite');
  if (spriteEl) spriteEl.src = `assets/pokemon/${slugify(species)}.png`;
  
  const ings = stats.ingredients;
"""

js = re.sub(r'function handleSpeciesSelect\(species\) \{\s*const stats = getPokemonStats\(species\);\s*if \(\!stats\) return;\s*const ings = stats\.ingredients;', species_logic, js)

# 2. Update renderSubskillPool for categorization and active labels
pool_logic = """function renderSubskillPool() {
  const pool = document.getElementById('subskill-pool');
  if (!pool) return;
  pool.innerHTML = '';
  
  // Group by color
  const subskillTiers = {
    "Gold": ["Berry Finding S", "Helping Bonus", "Skill Level Up M", "Sleep EXP Bonus", "Research EXP Bonus", "Dream Shard Bonus"],
    "Silver": ["Helping Speed M", "Ingredient Finder M", "Skill Trigger M", "Skill Level Up S", "Inventory Up L"],
    "White": ["Helping Speed S", "Ingredient Finder S", "Skill Trigger S", "Inventory Up M", "Inventory Up S"]
  };
  
  const usedMap = {}; // name -> activeSlot
  Object.entries(selectedSubskills).forEach(([lvl, name]) => {
    if (name) usedMap[name] = lvl;
  });
  
  Object.entries(subskillTiers).forEach(([tier, skills]) => {
    const groupDiv = document.createElement('div');
    groupDiv.style.marginBottom = '5px';
    groupDiv.innerHTML = `<div style="font-size:0.7rem; font-weight:bold; color:#64748b; margin-bottom:4px;">${tier}</div>`;
    const chipContainer = document.createElement('div');
    chipContainer.style.display = 'flex';
    chipContainer.style.flexWrap = 'wrap';
    chipContainer.style.gap = '4px';
    
    skills.forEach(skill => {
      const chip = document.createElement('div');
      chip.className = 'sub-chip';
      
      const usedLvl = usedMap[skill];
      if (usedLvl) {
        chip.classList.add('selected');
        chip.innerHTML = `<span style="font-size:0.65rem; background:#cbd5e1; color:white; padding:1px 4px; border-radius:3px; margin-right:4px;">Lv.${usedLvl}</span>${skill}`;
      } else {
        chip.textContent = skill;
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
      chipContainer.appendChild(chip);
    });
    groupDiv.appendChild(chipContainer);
    pool.appendChild(groupDiv);
  });
}"""

js = re.sub(r'function renderSubskillPool\(\) \{.*?(?=let activeIngSlot = null;)', pool_logic + '\n\n', js, flags=re.DOTALL)


# 3. Update updateAddMonPreview
preview_logic = """export function updateAddMonPreview() {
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
  
  // Update Berries
  document.getElementById('live-berries').textContent = sim.totalBerries.toFixed(1);
  document.getElementById('live-berry-icon').src = `assets/berries/${slugify(stats.berry)}.png`;
  document.getElementById('live-berry-name').textContent = stats.berry;
  document.getElementById('live-berry-str').textContent = `+${Math.floor(sim.dailyBerryStrength).toLocaleString()} Str`;

  // Update Skills
  document.getElementById('live-skills').textContent = sim.expectedSkills.toFixed(2);
  document.getElementById('live-skill-name').textContent = stats.main_skill;
  document.getElementById('live-skill-rate').textContent = `Rate: ${(sim.skillRate * 100).toFixed(1)}%`;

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
  document.getElementById('live-ing-rate').textContent = `Rate: ${(sim.ingredientRate * 100).toFixed(1)}%`;

  // Update Total
  document.getElementById('live-str').textContent = Math.floor(sim.dailyBerryStrength + sim.dailyIngredientStrength + sim.dailySkillStrength).toLocaleString();
}"""

js = re.sub(r'export function updateAddMonPreview\(\) \{.*?(?=export function openAddMonModal\(\))', preview_logic + '\n\n', js, flags=re.DOTALL)


# 4. Update setupAddMonModal to render categorized Natures
setup_logic = """export function setupAddMonModal() {
  // Nature grid categorized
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
  }"""

js = re.sub(r'export function setupAddMonModal\(\) \{\s*// Nature grid\s*const nGrid = document\.getElementById\(\'add-mon-nature-grid\'\);\s*if \(nGrid\) \{.*?(?=  // Subskill slots)', setup_logic + '\n\n', js, flags=re.DOTALL)


with open('src/ui.js', 'w', encoding='utf-8') as f:
    f.write(js)
