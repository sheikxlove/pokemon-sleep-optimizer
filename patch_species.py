import re

with open('src/ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

# Add handleSpeciesSelect right before updateIngVisuals
logic = """
function handleSpeciesSelect(species) {
  const stats = getPokemonStats(species);
  if (!stats) return;
  
  // Set Sprite
  const spriteEl = document.getElementById('add-mon-sprite');
  if (spriteEl) spriteEl.src = `assets/pokemon/${String(stats.dex).padStart(3, '0')}.png`;
  
  const ings = stats.ingredients;
  const ingA = ings.lvl1[0];
  const possibleB = ings.lvl30.map(i => i.name);
  const possibleC = ings.lvl60.map(i => i.name);
  
  selectedIngs[1] = ingA.name;
  selectedIngs[30] = possibleB[0];
  selectedIngs[60] = possibleC[0];
  
  updateIngVisuals(stats);

  // Update Evolution Buttons dynamically based on family size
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

  document.querySelectorAll('.evo-btn').forEach(btn => {
    const val = parseInt(btn.dataset.val);
    btn.style.display = (val <= maxEvos) ? 'inline-block' : 'none';
  });
}

function updateIngVisuals(stats) {
"""

js = js.replace('function updateIngVisuals(stats) {', logic)

with open('src/ui.js', 'w', encoding='utf-8') as f:
    f.write(js)
