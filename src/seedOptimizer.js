import { 
  globalData, 
  isMaxSkillInvestment,
  currentIsland,
  ISLAND_DB,
  currentAreaBonus,
  activeMealIngredients,
  getExpertSettings
} from './state.js?v=101';
import { calcProduction } from './calculator.js?v=101';
import { MAIN_SKILLS_DB, getPokemonStats } from './pokemonData.js?v=101';
import { getSpriteFromMonData } from './excelParser.js?v=101';

// Map specific skills to their benchmark optimal levels
const SKILL_BENCHMARKS = {
  "Energy for Everyone S": 6,
  "Ingredient Magnet S": 6,
  "Charge Strength M": 7,
  "Charge Strength S": 7,
  "Charge Strength S (Random)": 7,
  "Extra Helpful S": 6,
  "Helper Boost": 6,
  "Cooking Power-Up S": 6,
  "Tasty Chance S": 6,
  "Dream Shard Magnet S": 6,
  "Dream Shard Magnet S (Random)": 6,
  "Energizing Cheer S": 6,
  "Heal Pulse": 6,
  "Metronome": 6,
  "Lunar Blessing": 6,
  "Berry Burst": 6,
  "Draco Meteor": 6,
  "Mystical Fire (Cooking Advance S)": 7,
  "Cooking Advance S": 7,
  "Mystical Fire": 7
};

// Skill categories for filtering
const SKILL_CATEGORIES = {
  "strength": ["Charge Strength M", "Charge Strength S", "Charge Strength S (Random)"],
  "energy": ["Energy for Everyone S", "Energizing Cheer S", "Heal Pulse", "Lunar Blessing"],
  "help": ["Extra Helpful S", "Helper Boost"],
  "pot": ["Cooking Power-Up S", "Tasty Chance S", "Mystical Fire (Cooking Advance S)", "Cooking Advance S", "Mystical Fire"],
  "economy": ["Dream Shard Magnet S", "Dream Shard Magnet S (Random)", "Ingredient Magnet S"] // Delibird Present falls under Ingredient Magnet S variant
};

function getCategoryForSkill(skillName) {
  for (const [cat, skills] of Object.entries(SKILL_CATEGORIES)) {
    if (skills.includes(skillName)) return cat;
  }
  return "other";
}

export function setupSeedOptimizerListeners() {
  document.getElementById('seed-sort-select')?.addEventListener('change', runSeedOptimizer);
  document.getElementById('seed-target-mode')?.addEventListener('change', runSeedOptimizer);
  document.getElementById('seed-category-filter')?.addEventListener('change', runSeedOptimizer);
}

export function runSeedOptimizer() {
  const container = document.getElementById('seed-roster-container');
  if (!container) return;

  const sortSelect = document.getElementById('seed-sort-select');
  const targetModeSelect = document.getElementById('seed-target-mode');
  const categorySelect = document.getElementById('seed-category-filter');

  const sortBy = sortSelect ? sortSelect.value : 'efficiency';
  const targetMode = targetModeSelect ? targetModeSelect.value : 'benchmark';
  const filterCat = categorySelect ? categorySelect.value : 'all';

  const islandData = ISLAND_DB[currentIsland];
  const expertSettings = islandData && islandData.expertBonus ? getExpertSettings() : null;

  let candidates = [];

  globalData.forEach((mon, index) => {
    const stats = getPokemonStats(mon.pokemon || mon.name || mon.Pokemon);
    if (!stats) return;

    // 1. Clean the skill name to query DB
    let rawSkill = typeof(stats.main_skill) === 'object' ? stats.main_skill.name : (stats.main_skill || '');
    let cleanSkillName = rawSkill.trim();
    if (cleanSkillName.includes('(')) {
      const match = cleanSkillName.match(/(.*?)\s*\((.*?)\)/);
      if (match) cleanSkillName = match[1].trim();
    }
    
    // Find skill max cap
    const skillVariants = MAIN_SKILLS_DB[cleanSkillName];
    if (!skillVariants || skillVariants.length === 0) return;
    
    // Check filter
    const cat = getCategoryForSkill(cleanSkillName);
    if (filterCat !== 'all' && cat !== filterCat) return;

    let maxCap = 6;
    if (skillVariants[0].components) {
      const maxLevels = skillVariants[0].components.map(c => c.levels ? c.levels.length : 7);
      maxCap = Math.max(...maxLevels);
      if (!isFinite(maxCap) || maxCap === 0) maxCap = 7;
    }

    // Determine target level
    let targetLevel = targetMode === 'benchmark' ? (SKILL_BENCHMARKS[cleanSkillName] || maxCap) : maxCap;

    // Run baseline calculation
    // calcProduction parameters: speciesName, level, natureName, subskills, ing30Name, ing60Name, evolutions, skillSeeds, activeFavoriteBerries, areaBonus, isMaxSkillInvestment, activeMealIngredients, expertSettings
    
    let parsedSubskills = [];
    try {
      parsedSubskills = JSON.parse(mon.Subskills || '[]');
    } catch(e) {}
    
    const lvl = parseInt(mon.Level) || 30;
    const nature = mon.Nature || 'Hardy';
    const evos = parseInt(mon.Evolutions) || 0;
    const currentSeeds = parseInt(mon['Skill Seeds']) || 0;
    const ing30 = mon['Ingredient B'] || '';
    const ing60 = mon['Ingredient C'] || '';

    const baseline = calcProduction(
      stats.name, lvl, nature, parsedSubskills, ing30, ing60,
      evos, currentSeeds,
      [], currentAreaBonus, false, activeMealIngredients, expertSettings
    );

    // Current skill level calculated inside calcProduction
    const currentLevel = baseline.skillLevel;
    if (currentLevel >= targetLevel) return; // Already at or past target/benchmark

    const seedsRequired = targetLevel - currentLevel;

    // Run projected calculation (We simulate reaching the target level)
    const projected = calcProduction(
      stats.name, lvl, nature, parsedSubskills, ing30, ing60,
      evos, currentSeeds + seedsRequired,
      [], currentAreaBonus, false, activeMealIngredients, expertSettings
    );

    // Deltas
    const deltaStr = projected.totalStrength - baseline.totalStrength;
    
    // Extract utility deltas
    let deltaEnergy = 0;
    let deltaShards = 0;
    let deltaCandy = 0;

    projected.skillYields.forEach(py => {
      const by = baseline.skillYields.find(b => b.type === py.type) || { dailyYield: 0 };
      const diff = py.dailyYield - by.dailyYield;
      
      if (py.type === "energy") deltaEnergy += diff;
      if (py.type === "dream_shards") deltaShards += diff;
      if (py.type === "item_proc" && cleanSkillName.includes("Candy")) deltaCandy += (diff * 0.20);
      if (py.type === "candies") deltaCandy += diff; // fallback
    });
    
    // specific Candy extraction logic
    if (rawSkill.includes("Present")) {
       // Candy is derived from item_proc (Ingredient Magnet S gives some candy implicitly in Present variant)
       const pyItems = projected.skillYields.find(y => y.type === 'item_proc');
       const byItems = baseline.skillYields.find(y => y.type === 'item_proc');
       if (pyItems && byItems) {
         deltaCandy += (pyItems.dailyYield - byItems.dailyYield) * 0.20;
       }
    }

    // Efficiency Score
    let efficiencyScore = 0;
    let efficiencyDisplay = "";
    
    // For pure utility, we might want to sort by that utility's efficiency if strength delta is 0 or low.
    if (cat === "economy" && cleanSkillName.includes("Shard")) {
      efficiencyScore = deltaShards / seedsRequired;
      efficiencyDisplay = `+${Math.round(efficiencyScore).toLocaleString()} Shards / Seed`;
    } else if (rawSkill.includes("Present")) {
      efficiencyScore = (deltaCandy * 1000) / seedsRequired; // Scale up to rank properly
      efficiencyDisplay = `+${(deltaCandy / seedsRequired).toFixed(2)} Candy / Seed`;
    } else if (cat === "energy") {
      efficiencyScore = deltaEnergy / seedsRequired;
      efficiencyDisplay = `+${efficiencyScore.toFixed(1)} Energy / Seed`;
    } else {
      efficiencyScore = deltaStr / seedsRequired;
      efficiencyDisplay = `+${Math.round(efficiencyScore).toLocaleString()} Str / Seed`;
    }

    candidates.push({
      index,
      mon,
      parsedSubskills,
      cleanSkillName,
      cat,
      currentLevel,
      targetLevel,
      seedsRequired,
      baseline,
      projected,
      deltaStr,
      deltaEnergy,
      deltaShards,
      deltaCandy,
      efficiencyScore,
      efficiencyDisplay
    });
  });

  // Sort candidates
  candidates.sort((a, b) => {
    if (sortBy === 'efficiency') return b.efficiencyScore - a.efficiencyScore;
    if (sortBy === 'gain') return b.deltaStr - a.deltaStr;
    if (sortBy === 'seeds') return a.seedsRequired - b.seedsRequired; // Less seeds first
    if (sortBy === 'level') return b.currentLevel - a.currentLevel; // Highest current level first
    return 0;
  });

  // Render Cards
  container.innerHTML = '';
  
  if (candidates.length === 0) {
    container.innerHTML = `<div style="text-align:center; padding:40px; color:#64748b; font-weight:bold;">No candidates found for the selected target mode and filter.</div>`;
    return;
  }

  candidates.forEach((cand, i) => {
    const card = document.createElement('div');
    card.className = 'seed-card';
    card.style.cssText = `
      background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; 
      display: flex; flex-direction: column; gap: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);
      position: relative; overflow: hidden;
    `;
    
    // Rank Badge
    const rankColor = i === 0 ? '#fbbf24' : i === 1 ? '#94a3b8' : i === 2 ? '#b45309' : '#3b82f6';
    const rankBadge = `<div style="position:absolute; top:0; left:0; background:${rankColor}; color:white; font-weight:bold; padding:4px 12px; border-bottom-right-radius:12px; font-size:0.85rem;">#${i+1}</div>`;
    
    // Header
    const spriteUrl = getSpriteFromMonData(cand.mon);
    const spriteHtml = `<img src="${spriteUrl}" style="width:100%; height:100%; object-fit:contain;" onerror="this.onerror=null; this.src='assets/pokemon/substitute.png'">`;
    const subskillsHtml = cand.parsedSubskills.map(s => `<span style="font-size:0.6rem; padding:2px 4px; background:#e2e8f0; border-radius:4px; color:#475569;">${s.name}</span>`).join(' ');
    
    // Core Yield string
    let mainDeltaStr = `+${Math.round(cand.deltaStr).toLocaleString()} Str/day`;
    if (cand.cat === "economy" && cand.cleanSkillName.includes("Shard")) {
      mainDeltaStr = `+${Math.round(cand.deltaShards).toLocaleString()} Shards/day`;
    } else if (cand.cleanSkillName.includes("Present")) {
      mainDeltaStr = `+${cand.deltaCandy.toFixed(2)} Candy/day`;
    } else if (cand.cat === "energy") {
      mainDeltaStr = `+${cand.deltaEnergy.toFixed(1)} Energy/day`;
    }

    card.innerHTML = `
      ${rankBadge}
      <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-top:16px;">
        <div style="display:flex; align-items:center; gap:12px;">
          <div style="width:50px; height:50px;">${spriteHtml}</div>
          <div>
            <div style="font-weight:bold; color:#1e293b; font-size:1.1rem;">${cand.mon.Pokemon || cand.mon.pokemon || 'Unknown'} <span style="font-size:0.8rem; color:#64748b; font-weight:normal;">Lv. ${cand.mon.Level || cand.mon.level || 30}</span></div>
            <div style="font-size:0.8rem; color:#475569;">${cand.mon.Nature || cand.mon.nature || 'Hardy'}</div>
            <div style="display:flex; gap:4px; margin-top:4px; flex-wrap:wrap;">${subskillsHtml}</div>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="background:#fefce8; color:#b45309; font-weight:bold; padding:4px 8px; border-radius:6px; font-size:0.85rem; border:1px solid #fde047;">
            ${cand.seedsRequired} Seeds Needed
          </div>
          <div style="font-size:0.75rem; color:#64748b; margin-top:4px; font-weight:bold;">${cand.efficiencyDisplay}</div>
        </div>
      </div>
      
      <div style="background:#f8fafc; border-radius:8px; padding:12px; border:1px solid #e2e8f0; display:flex; flex-direction:column; gap:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #cbd5e1; padding-bottom:8px;">
          <div style="font-weight:bold; color:#334155; font-size:0.9rem;">${cand.cleanSkillName}</div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="background:#e2e8f0; padding:2px 8px; border-radius:12px; font-size:0.8rem; font-weight:bold; color:#475569;">Lv. ${cand.currentLevel}</span>
            <span>&rarr;</span>
            <span style="background:#dbeafe; padding:2px 8px; border-radius:12px; font-size:0.8rem; font-weight:bold; color:#1d4ed8;">Lv. ${cand.targetLevel}</span>
          </div>
        </div>
        
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:12px; align-items:center;">
          <div>
            <div style="font-size:0.7rem; color:#64748b; font-weight:bold; text-transform:uppercase;">Before</div>
            <div style="font-size:0.85rem; color:#334155;">${Math.round(cand.baseline.totalStrength).toLocaleString()} Total Str</div>
          </div>
          <div>
            <div style="font-size:0.7rem; color:#64748b; font-weight:bold; text-transform:uppercase;">After</div>
            <div style="font-size:0.85rem; font-weight:bold; color:#0f766e;">${Math.round(cand.projected.totalStrength).toLocaleString()} Total Str</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:0.7rem; color:#64748b; font-weight:bold; text-transform:uppercase;">Net Gain</div>
            <div style="font-size:1rem; font-weight:bold; color:#16a34a;">${mainDeltaStr}</div>
          </div>
        </div>
      </div>
    `;
    
    container.appendChild(card);
  });
}
