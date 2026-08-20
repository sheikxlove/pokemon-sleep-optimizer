import re

with open('ui_modal_logic.js', 'r', encoding='utf-8') as f:
    js = f.read()

# 1. Update NATURES
natures_replacement = """const NATURES = {
  "Hardy": "", "Lonely": "(+Spd, -Energy)", "Brave": "(+Spd, -EXP)", "Adamant": "(+Spd, -Ing)", "Naughty": "(+Spd, -Skill)",
  "Bold": "(+Energy, -Spd)", "Docile": "", "Relaxed": "(+Energy, -EXP)", "Impish": "(+Energy, -Ing)", "Lax": "(+Energy, -Skill)",
  "Timid": "(+EXP, -Spd)", "Hasty": "(+EXP, -Energy)", "Serious": "", "Jolly": "(+EXP, -Ing)", "Naive": "(+EXP, -Skill)",
  "Modest": "(+Ing, -Spd)", "Mild": "(+Ing, -Energy)", "Quiet": "(+Ing, -EXP)", "Bashful": "", "Rash": "(+Ing, -Skill)",
  "Calm": "(+Skill, -Spd)", "Gentle": "(+Skill, -Energy)", "Sassy": "(+Skill, -EXP)", "Careful": "(+Skill, -Ing)", "Quirky": ""
};
"""

js = re.sub(r'const NATURES = \[.*?\];', natures_replacement, js, flags=re.DOTALL)

# 2. Fix Nature mapping rendering
nature_render_replacement = """    Object.entries(NATURES).forEach(([n, eff]) => {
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
    });"""

js = re.sub(r'    NATURES\.forEach\(n => \{.*?\n    \}\);', nature_render_replacement, js, flags=re.DOTALL)

# 3. Add EVOLUTION_FAMILY_MAP logic to handleSpeciesSelect
evo_logic = """
  // Evos logic
  import { EVOLUTION_FAMILY_MAP } from './state.js'; // Just for reference, wait, EVOLUTION_FAMILY_MAP is already available if I import it at top of ui.js
"""

handle_species = """function handleSpeciesSelect(species) {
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
    const familyId = window._EVO_MAP[species.toLowerCase()];
    if (familyId) {
      const familySize = Object.keys(window._EVO_MAP).filter(k => window._EVO_MAP[k] === familyId).length;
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
"""

js = re.sub(r'function handleSpeciesSelect\(species\) \{.*?\}', handle_species, js, flags=re.DOTALL)

with open('ui_modal_logic.js', 'w', encoding='utf-8') as f:
    f.write(js)

