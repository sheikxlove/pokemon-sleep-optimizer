import re

with open('src/ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

setup_logic = """export function setupAddMonModal() {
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
    if (el) el.addEventListener('change', updateAddMonPreview);
  });
}
"""

js = js.replace('export function openAddMonModal() {', setup_logic + '\n\nexport function openAddMonModal() {')

with open('src/ui.js', 'w', encoding='utf-8') as f:
    f.write(js)
