import re

with open('src/ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

# 1. Update Sprite Logic
sprite_logic = """
function handleSpeciesSelect(species) {
  const stats = getPokemonStats(species);
  if (!stats) return;
  
  // Set Sprite
  const spriteEl = document.getElementById('add-mon-sprite');
  if (spriteEl) spriteEl.src = `assets/pokemon/${String(stats.dex).padStart(3, '0')}.png`;
"""
js = re.sub(r'function handleSpeciesSelect\(species\) \{.*?(?=  const ings = stats\.ingredients;)', sprite_logic.strip() + '\n', js, flags=re.DOTALL)


# 2. Update Ingredient Visuals (Inline options)
ing_logic = """
function updateIngVisuals(stats) {
  const boxA = document.getElementById('ing-img-A');
  const boxB = document.getElementById('ing-img-B');
  const boxC = document.getElementById('ing-img-C');
  
  const renderSlot = (container, lvl, selectedName) => {
    container.innerHTML = '';
    stats.ingredients[`lvl${lvl}`].forEach(ing => {
      const isSelected = ing.name === selectedName;
      const chip = document.createElement('div');
      chip.style.display = 'flex';
      chip.style.alignItems = 'center';
      chip.style.gap = '4px';
      chip.style.padding = '4px 8px';
      chip.style.borderRadius = '6px';
      chip.style.cursor = 'pointer';
      chip.style.background = isSelected ? '#eff6ff' : 'transparent';
      chip.style.border = isSelected ? '1px solid #3b82f6' : '1px solid transparent';
      
      chip.innerHTML = `<img src="assets/ingredients/${slugify(ing.name)}.png" style="width:20px;height:20px;"><span style="font-size:0.75rem; font-weight:bold; color:${isSelected ? '#1d4ed8' : '#64748b'};">${ing.count}</span>`;
      
      chip.onclick = () => {
        selectedIngs[lvl] = ing.name;
        updateIngVisuals(stats);
        updateAddMonPreview();
      };
      container.appendChild(chip);
    });
  };

  renderSlot(boxA, 1, selectedIngs[1]);
  renderSlot(boxB, 30, selectedIngs[30]);
  renderSlot(boxC, 60, selectedIngs[60]);
}

function renderIngOptions(stats) {
  // Deprecated
}
"""
js = re.sub(r'function updateIngVisuals\(stats\) \{.*?(?=export function updateAddMonPreview\(\))', ing_logic + '\n', js, flags=re.DOTALL)


# 3. Update Subskill Pool (No slots, group by effect, color by rarity)
pool_logic = """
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
"""
js = re.sub(r'function renderSubskillPool\(\) \{.*?(?=export function updateAddMonPreview\(\))', pool_logic + '\n', js, flags=re.DOTALL)


# 4. Remove active-slot manipulation in reset
reset_logic = """
  selectedSubskills = { 10: null, 25: null, 50: null, 75: null, 100: null };
  renderSubskillPool();
"""
js = re.sub(r'selectedSubskills = \{ 10: null, 25: null, 50: null, 75: null, 100: null \};.*?renderSubskillPool\(\);', reset_logic, js, flags=re.DOTALL)


with open('src/ui.js', 'w', encoding='utf-8') as f:
    f.write(js)
