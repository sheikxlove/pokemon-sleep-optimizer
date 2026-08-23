import re

# -------------------------------------------------------------
# 1. REFACTOR index.html
# -------------------------------------------------------------
with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

# Replace the interior of #auto-team-tab
atg_regex = r'<div id="auto-team-tab" class="tab-content">.*?<button id="atg-generate-btn"'
atg_new = """<div id="auto-team-tab" class="tab-content">
      <div style="background:white; padding:20px; border-radius:12px; margin-bottom:20px; box-shadow:0 4px 12px rgba(0,0,0,0.05); border:1px solid #e2e8f0;">
        <h2 style="margin:0 0 16px 0; font-size:1.4rem; color:#1e293b;">Auto-Team Generator</h2>
        
        <div id="atg-flat-ui-container" style="margin-bottom:16px;">
          <!-- Inline Island Buttons -->
          <div style="margin-bottom:20px; padding-bottom:16px; border-bottom:1px solid #e2e8f0;">
            <h3 style="margin:0 0 12px 0; font-size:1.1rem; color:#475569;">1. Select Island</h3>
            <div id="atg-inline-islands" style="display:flex; flex-wrap:wrap; gap:8px;"></div>
            <div id="atg-inline-gg-berries" style="margin-top:12px; display:none; flex-wrap:wrap; gap:8px; padding:12px; background:#f8fafc; border-radius:8px; border:1px solid #cbd5e1;"></div>
          </div>
          
          <!-- Inline Category Buttons -->
          <div style="margin-bottom:20px; padding-bottom:16px; border-bottom:1px solid #e2e8f0;">
            <h3 style="margin:0 0 12px 0; font-size:1.1rem; color:#475569;">2. Select Recipe Category</h3>
            <div id="atg-inline-categories" style="display:flex; flex-wrap:wrap; gap:8px;"></div>
          </div>

          <!-- Inline Meal Slots -->
          <div style="margin-bottom:20px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
               <h3 style="margin:0; font-size:1.1rem; color:#475569;">3. Select 3 Meals</h3>
               <button id="atg-clear-meals-btn" style="background:#ef4444; color:white; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-weight:bold; font-size:0.8rem;">Clear All</button>
            </div>
            
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:16px;">
               <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px;">
                 <h4 style="margin:0 0 12px 0; color:#1e293b; text-align:center; padding-bottom:8px; border-bottom:2px solid #cbd5e1;">Breakfast</h4>
                 <div id="atg-inline-slot-1" style="display:flex; flex-direction:column; gap:6px;"></div>
               </div>
               <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px;">
                 <h4 style="margin:0 0 12px 0; color:#1e293b; text-align:center; padding-bottom:8px; border-bottom:2px solid #cbd5e1;">Lunch</h4>
                 <div id="atg-inline-slot-2" style="display:flex; flex-direction:column; gap:6px;"></div>
               </div>
               <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px;">
                 <h4 style="margin:0 0 12px 0; color:#1e293b; text-align:center; padding-bottom:8px; border-bottom:2px solid #cbd5e1;">Dinner</h4>
                 <div id="atg-inline-slot-3" style="display:flex; flex-direction:column; gap:6px;"></div>
               </div>
            </div>
          </div>
        </div>
        
        <button id="atg-generate-btn\""""

html = re.sub(atg_regex, atg_new, html, flags=re.DOTALL)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)


# -------------------------------------------------------------
# 2. REFACTOR src/ui.js
# -------------------------------------------------------------
with open('src/ui.js', 'r', encoding='utf-8') as f:
    ui = f.read()

# Add the renderAtgFlatUI logic
atg_logic = """
// --- FLAT ATG UI ---
export function renderAtgFlatUI() {
  const islandsContainer = document.getElementById('atg-inline-islands');
  if (!islandsContainer) return;

  // Render Islands
  const islands = [
    "Greengrass Isle", "Cyan Beach", "Taupe Hollow", "Snowdrop Tundra", 
    "Lapis Lakeside", "Old Gold Power Plant", "Amber Canyon",
    "Greengrass Expert", "Cyan Expert"
  ];
  islandsContainer.innerHTML = islands.map(island => {
    const active = atgConfig.island === island;
    const bg = active ? '#3b82f6' : '#f1f5f9';
    const fg = active ? 'white' : '#334155';
    return `<button onclick="window.setAtgIsland('${island}')" style="background:${bg}; color:${fg}; border:1px solid #cbd5e1; padding:8px 16px; border-radius:20px; font-weight:bold; cursor:pointer;">${island}</button>`;
  }).join('');

  // Render GG Berries
  const ggContainer = document.getElementById('atg-inline-gg-berries');
  if (atgConfig.island === 'Greengrass Isle' || atgConfig.island === 'Greengrass Expert') {
    ggContainer.style.display = 'flex';
    ggContainer.innerHTML = '<span style="font-weight:bold; margin-right:8px; display:flex; align-items:center;">Berries:</span>' + window.BERRY_DATA.map(b => {
      const active = atgConfig.favoriteBerries.includes(b.name);
      const bg = active ? '#10b981' : '#f1f5f9';
      const fg = active ? 'white' : '#334155';
      return `<button onclick="window.toggleAtgBerry('${b.name}')" style="display:flex; align-items:center; gap:4px; background:${bg}; color:${fg}; border:1px solid #cbd5e1; padding:4px 12px; border-radius:20px; font-weight:bold; cursor:pointer;"><img src="assets/items/${slugify(b.name)}berry.png" style="width:16px;height:16px;" onerror="this.onerror=null; this.src=window.FALLBACK_IMAGE_DATA_URI">${b.name}</button>`;
    }).join('');
  } else {
    ggContainer.style.display = 'none';
  }

  // Render Categories
  const catsContainer = document.getElementById('atg-inline-categories');
  const categories = ['Curry', 'Salad', 'Dessert', 'None'];
  catsContainer.innerHTML = categories.map(cat => {
    const active = atgConfig.category === cat;
    const bg = active ? '#8b5cf6' : '#f1f5f9';
    const fg = active ? 'white' : '#334155';
    return `<button onclick="window.setAtgCategory('${cat}')" style="background:${bg}; color:${fg}; border:1px solid #cbd5e1; padding:8px 16px; border-radius:20px; font-weight:bold; cursor:pointer;">${cat}</button>`;
  }).join('');

  // Render Meals
  [1,2,3].forEach(slot => {
    const slotContainer = document.getElementById(`atg-inline-slot-${slot}`);
    if (!slotContainer) return;
    
    if (atgConfig.category === 'None') {
      slotContainer.innerHTML = '<div style="color:#94a3b8; text-align:center; padding:12px;">No Category Selected</div>';
      return;
    }
    
    let html = '';
    // Empty option
    const isEmptyActive = atgConfig.meals[slot] === null;
    html += `<button onclick="window.setAtgMeal(${slot}, null)" style="background:${isEmptyActive?'#ef4444':'white'}; color:${isEmptyActive?'white':'#64748b'}; border:1px solid #cbd5e1; padding:8px; border-radius:8px; text-align:left; cursor:pointer; font-weight:bold;">[Empty / None]</button>`;
    
    const filtered = (window.RECIPES_DATA || []).filter(r => r.category.includes(atgConfig.category));
    filtered.forEach(r => {
      const active = atgConfig.meals[slot]?.name === r.name;
      const bg = active ? '#fffbeb' : 'white';
      const border = active ? '#f59e0b' : '#cbd5e1';
      html += `
        <button onclick="window.setAtgMeal(${slot}, '${r.name}')" style="display:flex; align-items:center; gap:8px; background:${bg}; border:1px solid ${border}; padding:8px; border-radius:8px; cursor:pointer; text-align:left; transition:all 0.1s;">
          <img src="assets/recipes/${recipeSlugify(r.name)}.png" style="width:32px;height:32px;" onerror="this.onerror=null; this.src=window.FALLBACK_IMAGE_DATA_URI">
          <div style="flex:1;">
             <div style="font-weight:bold; color:#1e293b; font-size:0.9rem; line-height:1.2;">${r.name}</div>
             <div style="font-size:0.75rem; color:#64748b;">Lv70: ${r.maxPower}</div>
          </div>
        </button>
      `;
    });
    slotContainer.innerHTML = html;
  });
  
  const clearBtn = document.getElementById('atg-clear-meals-btn');
  if (clearBtn && !clearBtn.hasAttribute('data-bound')) {
     clearBtn.addEventListener('click', () => {
       atgConfig.meals[1] = null;
       atgConfig.meals[2] = null;
       atgConfig.meals[3] = null;
       renderAtgFlatUI();
     });
     clearBtn.setAttribute('data-bound', 'true');
  }
}

window.setAtgIsland = (island) => {
  atgConfig.island = island;
  if (!island.includes('Greengrass')) atgConfig.favoriteBerries = [];
  renderAtgFlatUI();
};
window.toggleAtgBerry = (berry) => {
  const idx = atgConfig.favoriteBerries.indexOf(berry);
  if (idx > -1) {
     atgConfig.favoriteBerries.splice(idx, 1);
  } else if (atgConfig.favoriteBerries.length < 3) {
     atgConfig.favoriteBerries.push(berry);
  }
  renderAtgFlatUI();
};
window.setAtgCategory = (cat) => {
  atgConfig.category = cat;
  renderAtgFlatUI();
};
window.setAtgMeal = (slot, recipeName) => {
  if (recipeName === null) {
    atgConfig.meals[slot] = null;
  } else {
    const r = window.RECIPES_DATA.find(x => x.name === recipeName);
    atgConfig.meals[slot] = r;
  }
  renderAtgFlatUI();
};
"""

# CORRECT REGEX FOR renderAutoTeamResult
render_res_old_regex = r"function renderAutoTeamResult\(bestTeam, lockedSlots = \[\]\) \{.*?(?=function renderActiveFilterBadges\(\) \{)"
render_res_new = """function generatePokemonCardHtml(row, isFavorite) {
    const highlightStyle = isFavorite ? `box-shadow: 0 0 0 2px #fbbf24, 0 0 8px #f59e0b; border-radius:50%; background:#fffbeb;` : ``;
    const starBadge = isFavorite ? `<span style="position:absolute; top:-6px; right:-6px; font-size:0.75rem; line-height:1; filter:drop-shadow(0 1px 1px rgba(0,0,0,0.3));">⭐</span>` : ``;
    
    const berryName = row.stats ? row.stats.berry : '';
    const berryHTML = `
      <div style="display:flex; flex-direction:column; gap:2px; font-size:0.85rem;">
        <div style="display:flex; align-items:center; gap:6px;">
          <div style="position:relative; ${highlightStyle}">
            <img src="assets/items/${slugify(berryName)}berry.png" style="width:26px;height:26px; display:block;" onerror="this.onerror=null; this.src=window.FALLBACK_IMAGE_DATA_URI" />
            ${starBadge}
          </div>
          <strong>${row.calcBerries > 0 ? row.calcBerries.toFixed(1) : '---'}</strong>
        </div>
        <span style="font-size:0.8rem; color:#16a34a; font-weight:bold;">+${Math.floor(row.dailyBerryStr).toLocaleString()} Str</span>
      </div>
    `;

    let cleanSkillName = row.stats ? row.stats.main_skill : '';
    const parenIdx = cleanSkillName.indexOf('(');
    if (parenIdx > 0) cleanSkillName = cleanSkillName.substring(0, parenIdx).trim();
    
    let skillYieldStr = '';
    if (row.skillYields && row.skillYields.length > 0) {
      skillYieldStr = row.skillYields.map(sy => {
        let color = '#64748b';
        if (sy.formatted.includes(' Str') || sy.formatted.includes('(+')) color = '#0ea5e9';
        if (sy.formatted.includes('Ing/day')) color = '#10b981';
        if (sy.formatted.includes('Energy')) color = '#f59e0b';
        if (sy.formatted.includes('Shards')) color = '#8b5cf6';
        if (sy.formatted.includes('Pot/day')) color = '#ef4444';
        if (sy.formatted.includes('Crit Rate')) color = '#ec4899';
        return `<div style="font-size:0.8rem; color:${color}; font-weight:bold;">${sy.formatted}</div>`;
      }).join('');
    } else {
       skillYieldStr = `<div style="font-size:0.8rem; color:#64748b; font-weight:bold;">---</div>`;
    }
    
    const skillHTML = `
      <div style="display:flex; flex-direction:column; gap:2px;">
        <div style="font-size:0.75rem; font-weight:bold; color:#1e293b; background:#f1f5f9; padding:2px 4px; border-radius:4px; display:inline-block; align-self:flex-start;">${cleanSkillName} (Lv ${row.skillLevel || 1})</div>
        <div style="font-size:0.75rem; color:#64748b; font-weight:bold;">${row.calcSkills > 0 ? row.calcSkills.toFixed(2) + ' procs/day' : '---'}</div>
        ${skillYieldStr}
        ${row.dailySkillStr > 0 ? `<div style="font-size:0.8rem; color:#0ea5e9; font-weight:bold; margin-top:2px;">+${Math.floor(row.dailySkillStr).toLocaleString()} Str</div>` : ''}
      </div>
    `;

    const ingHTML = `
      <div style="display:flex; flex-direction:column; gap:4px;">
        <div style="display:flex; gap:8px;">
          ${row.simulatedSlotYields.map(slot => {
            if (!slot) return `<div style="width:26px;height:26px;background:#f1f5f9;border-radius:4px;"></div>`;
            return `
              <div style="display:flex; flex-direction:column; align-items:center; gap:2px; position:relative;">
                <img src="assets/ingredients/${slugify(slot.name)}.png" style="width:26px;height:26px;" onerror="this.onerror=null; this.src=window.FALLBACK_IMAGE_DATA_URI" title="${slot.name}" />
                <span style="font-size:0.7rem; font-weight:bold; color:#64748b;">${slot.amount > 0 ? slot.amount.toFixed(1) : Math.round(slot.amount)}</span>
              </div>
            `;
          }).join('')}
        </div>
        <span style="font-size:0.8rem; color:#d97706; font-weight:bold;">+${Math.floor(row.dailyIngStr).toLocaleString()} Str</span>
      </div>
    `;

    const subskillsStr = row.subskills.slice(0,5).map(s => {
      const isGold = ["Berry Finding S", "Helping Bonus", "Skill Level Up M", "Sleep EXP Bonus", "Energy Recovery Bonus", "Dream Shard Bonus", "Research EXP Bonus"].includes(s);
      const isBlue = ["Helping Speed M", "Ingredient Finder M", "Skill Trigger M", "Inventory Up L"].includes(s);
      let bg = '#f1f5f9'; let col = '#475569'; let border = '#cbd5e1';
      if (isGold) { bg = '#fef3c7'; col = '#b45309'; border = '#fcd34d'; }
      else if (isBlue) { bg = '#e0f2fe'; col = '#0369a1'; border = '#bae6fd'; }
      const abbrev = window.SUBSKILL_ABBREVS ? window.SUBSKILL_ABBREVS[s] : s;
      return `<div style="font-size:0.65rem; background:${bg}; color:${col}; border:1px solid ${border}; padding:2px 6px; border-radius:12px; white-space:nowrap; font-weight:bold;">${abbrev || s}</div>`;
    }).join('');

    const totalStr = row.strNum || 0;
    const bPct = totalStr > 0 ? (row.dailyBerryStr / totalStr) * 100 : 0;
    const iPct = totalStr > 0 ? (row.dailyIngStr / totalStr) * 100 : 0;
    const sPct = totalStr > 0 ? (row.dailySkillStr / totalStr) * 100 : 0;

    const barHtml = `
      <div style="width:100%; height:8px; border-radius:4px; display:flex; overflow:hidden; background:#e2e8f0; margin-top:12px;">
        <div style="width:${bPct}%; background:#22c55e;" title="Berry: ${bPct.toFixed(1)}%"></div>
        <div style="width:${iPct}%; background:#f59e0b;" title="Ingredient: ${iPct.toFixed(1)}%"></div>
        <div style="width:${sPct}%; background:#0ea5e9;" title="Skill: ${sPct.toFixed(1)}%"></div>
      </div>
    `;

    return `
      <div class="roster-card" style="background:white; border:1px solid #e2e8f0; border-radius:12px; padding:16px; display:flex; flex-direction:column; gap:12px; box-shadow:0 2px 8px rgba(0,0,0,0.05); position:relative; overflow:hidden; min-width:280px; flex:1;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start;">
          <div style="display:flex; gap:12px; align-items:center;">
             <img src="${getSpriteFromMonData(row.mon)}" style="width:48px;height:48px;object-fit:contain;background:#f8fafc;border-radius:50%;padding:4px;border:1px solid #e2e8f0;" onerror="this.onerror=null; this.src=window.FALLBACK_IMAGE_DATA_URI"/>
             <div style="display:flex; flex-direction:column;">
                <span style="font-size:1.1rem; font-weight:900; color:#1e293b;">${row.nickname}</span>
                <div style="display:flex; gap:6px; font-size:0.8rem; color:#64748b; font-weight:bold;">
                   <span>Lv ${row.level}</span>
                   <span>•</span>
                   <span>${row.nature}</span>
                </div>
             </div>
          </div>
          <div style="font-size:1.2rem; font-weight:900; color:#8b5cf6;">
             ${Math.floor(totalStr).toLocaleString()}
          </div>
        </div>
        
        <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:4px;">
           ${subskillsStr}
        </div>
        
        <div style="display:grid; grid-template-columns:1fr 1.5fr 1.5fr; gap:12px; margin-top:8px; border-top:1px solid #e2e8f0; padding-top:12px;">
           ${berryHTML}
           ${ingHTML}
           ${skillHTML}
        </div>
        
        ${barHtml}
      </div>
    `;
}

function renderAutoTeamResult(bestTeam, lockedSlots = []) {
  const sb = document.getElementById('atg-team-sandbox');
  if (!bestTeam || !bestTeam.members.length) {
    sb.innerHTML = "No valid team found.";
    return;
  }
  
  sb.innerHTML = `<div style="display:flex; flex-wrap:wrap; gap:16px;"></div>`;
  const container = sb.firstElementChild;
  
  bestTeam.members.forEach((mon, idx) => {
     const level = parseInt(getVal(mon, 'Level')) || 1;
     const nature = getVal(mon, 'Nature') || 'Hardy';
     const subskills = getVal(mon, 'Subskills') ? JSON.parse(getVal(mon, 'Subskills')) : [];
     const ingB = getVal(mon, 'Ingredient B');
     const ingC = getVal(mon, 'Ingredient C');
     const evos = parseInt(getVal(mon, 'Evolutions')) || 0;
     const seeds = parseInt(getVal(mon, 'Skill Seeds')) || 0;
     
     const res = calcProduction(
       getVal(mon, 'Pokemon'), level, nature, subskills,
       ingB, ingC, evos, seeds,
       atgConfig.favoriteBerries, atgConfig.areaBonus, atgConfig.maxSkillSeeds, null
     );
     
     const row = {
       mon: mon,
       nickname: getVal(mon, 'Nickname') || getVal(mon, 'Pokemon'),
       level: level,
       nature: nature,
       subskills: subskills,
       stats: getPokemonStats(getVal(mon, 'Pokemon')),
       calcBerries: res ? res.totalBerries : 0,
       skillLevel: res ? res.skillLevel : 1,
       calcSkills: res ? res.expectedSkills : 0,
       dailyBerryStr: res ? res.dailyBerryStrength : 0,
       dailyIngStr: res ? res.dailyIngredientStrength : 0,
       dailySkillStr: res ? res.dailySkillStrength : 0,
       strNum: res ? res.totalStrength : 0,
       simulatedSlotYields: res ? res.slotYields : [],
       skillYields: res ? res.skillYields : []
     };
     
     container.innerHTML += generatePokemonCardHtml(row, atgConfig.favoriteBerries.includes(row.stats?.berry));
  });
}
"""
ui = re.sub(render_res_old_regex, render_res_new, ui, flags=re.DOTALL)

# Insert renderAtgFlatUI call at the bottom of DOMContentLoaded
init_regex = r"renderActiveFilterBadges\(\);\n"
ui = ui.replace(init_regex, "renderActiveFilterBadges();\n  renderAtgFlatUI();\n")
ui = ui + "\n" + atg_logic

window_abbrev = """
window.SUBSKILL_ABBREVS = {
    "Berry Finding S": "BFS", "Helping Bonus": "HB", "Helping Speed M": "HSM", "Helping Speed S": "HSS",
    "Ingredient Finder M": "IFM", "Ingredient Finder S": "IFS", "Skill Trigger M": "STM", "Skill Trigger S": "STS",
    "Skill Level Up M": "SLUM", "Skill Level Up S": "SLUS", "Inventory Up L": "InvL", "Inventory Up M": "InvM", "Inventory Up S": "InvS",
    "Sleep EXP Bonus": "SleepEXP", "Dream Shard Bonus": "DSB", "Energy Recovery Bonus": "ERB", "Research EXP Bonus": "ResEXP"
  };
"""
ui = window_abbrev + ui

with open('src/ui.js', 'w', encoding='utf-8') as f:
    f.write(ui)

print("UI state fully fixed and rendered.")
