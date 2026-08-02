// ============================================================================
// src/optimizer.js
// 6. TAB 2: ROSTER-WIDE INVESTMENT PRIORITY ENGINE & TAB 3/4/5 SOLVERS
// ============================================================================

import { globalData, getFamilyIdFromSpecies, getEffectiveSpeciesCandy, COST_TABLE, TEAM_COLORS } from './state.js';
import { getVal, getYield, getCurrentRoster, slugify, getSpriteFromMonData, formatTime } from './excelParser.js';
import { getToggleVal } from './ui.js';

export function getRecipeDemandMap() {
  const demand = {};
  if (typeof window.RECIPES_DATA === 'undefined') return demand;

  window.RECIPES_DATA.forEach(recipe => {
    if (recipe.potSize <= 115) {
      Object.keys(recipe.ingredients).forEach(ing => {
        const dailyReq = recipe.ingredients[ing] * 3;
        if (!demand[ing] || dailyReq > demand[ing]) demand[ing] = dailyReq;
      });
    }
  });
  return demand;
}

export function runIngredientOptimizer() {
  const valInput = document.getElementById('selected-ingredient-val');
  const resultsContainer = document.getElementById('optimizer-results'); 
  if (!valInput || !resultsContainer) return;

  const focusIng = valInput.value || 'GLOBAL_ALL';
  resultsContainer.innerHTML = '';

  if (!globalData || globalData.length === 0) {
    resultsContainer.innerHTML = `<p style="padding:10px; color:#64748b;">Upload your <strong>roster.xlsx</strong> file above to run the Investment Priority Engine.</p>`;
    return;
  }

  const currentRoster = getCurrentRoster();
  const recipeDemandMap = getRecipeDemandMap();

  const monGroupMap = {}; 
  globalData.forEach(mon => { 
    const nickname = (getVal(mon, 'Nickname') || getVal(mon, 'Pokemon') || 'Mon').toString().trim(); 
    if (!monGroupMap[nickname]) monGroupMap[nickname] = []; 
    monGroupMap[nickname].push(mon); 
  });

  const getTopCurrentProducer = (ing) => {
    let topMon = null, topYield = 0;
    currentRoster.forEach(m => {
      const y = getYield(m, ing);
      if (y > topYield) { topYield = y; topMon = m; }
    });
    return { topMon, topYield };
  };

  const candidateUpgrades = [];
  let ingredientsToEval = focusIng === 'GLOBAL_ALL' ? 
    Array.from(new Set(globalData.flatMap(m => ['Ingredient A', 'Ingredient B', 'Ingredient C'].map(k => getVal(m, k)).filter(Boolean)))) : 
    [focusIng];

  ingredientsToEval.forEach(ingName => {
    const { topMon, topYield } = getTopCurrentProducer(ingName);
    const topNick = topMon ? (getVal(topMon, 'Nickname') || getVal(topMon, 'Pokemon')) : null;

    const slotEfficiencyFloor = topYield > 0 ? Math.max(18.0, topYield * 0.35) : 10.0;

    Object.keys(monGroupMap).forEach(nickname => {
      const entries = monGroupMap[nickname];
      const baseEntry = entries.find(e => parseInt(getVal(e, 'Level')) === 30) || entries.find(e => (getVal(e, 'Status') || '').toLowerCase() === 'current') || entries[0];
      const baseLevel = parseInt(getVal(baseEntry, 'Level')) || 30;

      [50, 60, 70].forEach(targetLvl => {
        const targetEntry = entries.find(e => parseInt(getVal(e, 'Level')) === targetLvl);
        if (!targetEntry || targetLvl <= baseLevel) return;

        ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach((ingKey, idx) => {
          if (getVal(targetEntry, ingKey) !== ingName) return;
          if (idx === 1 && targetLvl < 30) return;
          if (idx === 2 && targetLvl < 60) return;

          const targetAmt = parseFloat(getVal(targetEntry, ingKey.replace('Ingredient', 'Amount'))) || 0;
          const baseAmt = getYield(baseEntry, ingName);
          const yieldGain = targetAmt - baseAmt;

          if (yieldGain <= 0 || targetAmt < slotEfficiencyFloor) return;

          const isSameAsTop = topNick && nickname === topNick;
          const combined2SlotYield = isSameAsTop ? targetAmt : (topYield + targetAmt);
          const slotsUsed = isSameAsTop ? 1 : 2;
          const yieldPerSlot = combined2SlotYield / slotsUsed;

          const recipeReq = recipeDemandMap[ingName] || 30;
          const percentGain = baseAmt > 0 ? (yieldGain / baseAmt) * 100 : 100;

          if (targetLvl === 70 && (percentGain < 15.0 || yieldGain < 5.0)) return;

          const rawSpeciesName = getVal(targetEntry, 'Pokemon') || nickname;
          const familyId = getFamilyIdFromSpecies(rawSpeciesName);
          const monType = getVal(targetEntry, 'Type') || '';
          const candyInfo = getEffectiveSpeciesCandy(familyId, monType);
          
          const reqCandy = COST_TABLE[targetLvl] ? COST_TABLE[targetLvl].candy : 500;
          const candyShortfall = Math.max(0, reqCandy - candyInfo.combinedDedicated);
          const candyFeasibilityMult = candyShortfall === 0 ? 1.0 : Math.max(0.35, 1.0 - (candyShortfall / reqCandy));

          const costFactor = COST_TABLE[targetLvl] ? COST_TABLE[targetLvl].index : 1.0;
          const deficitWeight = Math.max(0.6, (1.8 - (combined2SlotYield / recipeReq)));

          const priorityScore = ((yieldPerSlot * deficitWeight * (1 + yieldGain / 20)) / costFactor) * candyFeasibilityMult;

          candidateUpgrades.push({
            mon: targetEntry,
            nickname,
            targetLevel: targetLvl,
            baseLevel,
            ingName,
            baseAmt,
            targetAmt,
            yieldGain,
            percentGain,
            topNick,
            topYield,
            isSameAsTop,
            combined2SlotYield,
            slotsUsed,
            yieldPerSlot,
            recipeReq,
            candyInfo,
            reqCandy,
            candyShortfall,
            priorityScore
          });
        });
      });
    });
  });

  candidateUpgrades.sort((a, b) => b.priorityScore - a.priorityScore);

  if (candidateUpgrades.length === 0) {
    resultsContainer.innerHTML = `<p style="padding:10px;">No Pokémon in your roster meet the Slot Efficiency Floor to justify a team slot for ${focusIng === 'GLOBAL_ALL' ? 'your roster' : focusIng}.</p>`;
    return;
  }

  candidateUpgrades.slice(0, 10).forEach((item, idx) => {
    const sprite = getSpriteFromMonData(item.mon);
    const recipeCoverPct = Math.min(100, Math.round((item.combined2SlotYield / item.recipeReq) * 100));

    const maxBarScale = Math.max(item.combined2SlotYield, item.recipeReq, 100);
    const basePct = item.isSameAsTop ? 0 : Math.round((item.topYield / maxBarScale) * 100);
    const addedPct = Math.round((item.targetAmt / maxBarScale) * 100);

    let stackDescription = item.isSameAsTop ?
      `<strong>Solo Upgraded Slot:</strong> ${item.targetAmt.toFixed(1)}/d` :
      `<strong>2-Slot Combo Stack:</strong> ${item.topNick} (${item.topYield.toFixed(1)}/d) + ${item.nickname} (${item.targetAmt.toFixed(1)}/d) = <strong>${item.combined2SlotYield.toFixed(1)}/d</strong>`;

    let candyBadge = item.candyShortfall === 0 ?
      `<span class="tag-badge gap-fill">🍬 Candy Available (${item.candyInfo.combinedDedicated}/${item.reqCandy})</span>` :
      `<span class="tag-badge bottleneck">⚠️ Shortfall: -${item.candyShortfall} Candies Needed</span>`;

    resultsContainer.innerHTML += `
      <div class="priority-card">
        <div class="priority-card-header">
          <span class="priority-rank-badge">Rank #${idx + 1}</span>
          <span class="priority-score-tag">Slot Output: ${item.yieldPerSlot.toFixed(1)}/d per mon</span>
        </div>

        <div class="priority-mon-flex">
          <img src="${sprite}" class="priority-mon-sprite" onerror="this.src='https://via.placeholder.com/52?text=Mon'">
          <div class="priority-details">
            <h4>${item.nickname} &rarr; Upgrade to Lv. ${item.targetLevel}</h4>
            <div class="priority-ing-tag">
              <img src="assets/ingredients/${slugify(item.ingName)}.png" onerror="this.src='https://via.placeholder.com/18'">
              <span>${item.ingName}: <strong>+${item.yieldGain.toFixed(1)}/d Gain</strong> (Reaches ${item.targetAmt.toFixed(1)}/d)</span>
            </div>
          </div>
        </div>

        <div class="priority-visual-container">
          <div class="priority-stat-row">
            <span>${stackDescription}</span>
            <span style="color:${recipeCoverPct >= 100 ? '#10b981' : '#d97706'}">${recipeCoverPct}% Dish Demand</span>
          </div>
          <div class="priority-visual-bar-track">
            ${!item.isSameAsTop ? `<div class="priority-bar-base" style="width: ${basePct}%;" title="Top Producer: ${item.topYield.toFixed(1)}/d"></div>` : ''}
            <div class="priority-bar-added" style="width: ${addedPct}%;" title="This Upgrade: ${item.targetAmt.toFixed(1)}/d"></div>
          </div>
          <div class="priority-stat-row" style="font-size:0.7rem; color:#64748b;">
            <span>${item.isSameAsTop ? `Upgraded Slot Yield: ${item.targetAmt.toFixed(1)}/d` : `Base (${item.topYield.toFixed(1)}/d) + Upgraded (${item.targetAmt.toFixed(1)}/d)`}</span>
            <span>3x Dish Demand Target: ${item.recipeReq.toFixed(0)}/d</span>
          </div>
        </div>

        <div class="priority-badge-row" style="margin-top:4px;">
          ${candyBadge}
          ${item.combined2SlotYield >= item.recipeReq ? `<span class="tag-badge gap-fill">✓ Completely Sustains Dish Target</span>` : `<span class="tag-badge bottleneck">⚠️ Needs ${item.recipeReq.toFixed(0)}/d for Top Dishes</span>`}
        </div>
      </div>`;
  });
}

export function findBestTeam(roster, targetIngs, strategy = 'speed', timeLimit = Infinity, lockedAnchors = []) {
  const evaluate = (t) => {
    let daily = {};
    Object.keys(targetIngs).forEach(ing => daily[ing] = 0);
    t.forEach(mon => Object.keys(targetIngs).forEach(ing => daily[ing] += getYield(mon, ing)));
    let missingCount = 0, maxHours = 0;
    Object.keys(targetIngs).forEach(ing => {
      if (targetIngs[ing] > 0) {
        if (daily[ing] === 0) { missingCount++; maxHours = Infinity; }
        else maxHours = Math.max(maxHours, targetIngs[ing] / (daily[ing] / 24));
      }
    });
    return { missingCount, maxHours, daily };
  };

  let team = [...lockedAnchors];
  const availableRoster = roster.filter(m => !lockedAnchors.includes(m));

  while (team.length < 5) {
    let currentMetric = evaluate(team);
    if (strategy === 'efficiency' && currentMetric.missingCount === 0 && currentMetric.maxHours <= timeLimit) break;

    let bestMon = null, bestMetric = currentMetric;
    for (let i = 0; i < availableRoster.length; i++) {
      if (team.includes(availableRoster[i])) continue;
      let test = [...team, availableRoster[i]], metric = evaluate(test);
      if (metric.missingCount < bestMetric.missingCount || (metric.missingCount === bestMetric.missingCount && metric.maxHours < bestMetric.maxHours)) {
        bestMetric = metric; bestMon = availableRoster[i];
      }
    }
    if (bestMon) team.push(bestMon); else break;
  }

  let improved = true;
  while(improved) {
    improved = false;
    let currentMetric = evaluate(team);
    for (let i = 0; i < team.length; i++) {
      if (lockedAnchors.includes(team[i])) continue;
      for (let j = 0; j < availableRoster.length; j++) {
        if (team.includes(availableRoster[j])) continue;
        let testTeam = [...team]; testTeam[i] = availableRoster[j];
        let metric = evaluate(testTeam);
        if (metric.missingCount < currentMetric.missingCount || (metric.missingCount === currentMetric.missingCount && metric.maxHours < currentMetric.maxHours)) {
          team = testTeam; currentMetric = metric; improved = true; break;
        }
      }
      if (improved) break;
    }
  }

  let prunedTeam = [];
  let finalMetric = evaluate(team);
  for (let i = 0; i < team.length; i++) {
    if (lockedAnchors.includes(team[i])) { prunedTeam.push(team[i]); continue; }
    let testTeam = team.filter((_, idx) => idx !== i);
    let metric = evaluate(testTeam);
    if (strategy === 'efficiency') {
      if (metric.missingCount > 0 || metric.maxHours > timeLimit) prunedTeam.push(team[i]);
    } else {
      if (metric.missingCount > finalMetric.missingCount || metric.maxHours > finalMetric.maxHours) prunedTeam.push(team[i]); 
    }
  }
  
  return { team: prunedTeam, metric: evaluate(prunedTeam) };
}

export function solveSelectedMeal() {
  const valElem = document.getElementById('selected-recipe-val');
  const selectedName = valElem ? valElem.value : '';
  const recipe = window.RECIPES_DATA.find(r => r.name === selectedName);
  const batchMultiplier = parseInt(getToggleVal('meal-batch-toggles')) || 3;
  const strategy = getToggleVal('meal-strategy-toggles') || 'speed';
  const resultsContainer = document.getElementById('meal-team-results');

  if (!recipe || !globalData || globalData.length === 0) return alert("Upload data first.");

  const timeLimit = batchMultiplier * 8; 
  const targetIngs = {};
  Object.keys(recipe.ingredients).forEach(ing => targetIngs[ing] = recipe.ingredients[ing] * batchMultiplier);

  const currentRoster = getCurrentRoster();
  const baseResult = findBestTeam(currentRoster, targetIngs, strategy, timeLimit);

  if (!resultsContainer) return;

  if (baseResult.team.length === 0) {
    resultsContainer.style.display = 'block';
    resultsContainer.innerHTML = `<p style="padding: 10px;">No Pokémon in your box produce ingredients for ${recipe.name}.</p>`;
    return;
  }

  resultsContainer.style.display = 'block';
  const timeBadge = document.getElementById('team-total-time');
  if (timeBadge) timeBadge.textContent = `⏱️ Team Time: ${formatTime(baseResult.metric.maxHours)}`;

  const teamGrid = document.getElementById('team-members-grid');
  if (teamGrid) {
    teamGrid.innerHTML = '';
    baseResult.team.forEach((mon, idx) => {
      const color = TEAM_COLORS[idx % TEAM_COLORS.length];
      const sprite = getSpriteFromMonData(mon);
      const nick = getVal(mon, 'Nickname') || getVal(mon, 'Pokemon');
      let contribs = '';
      Object.keys(targetIngs).forEach(ing => {
        const y = getYield(mon, ing);
        if (y > 0) contribs += `<div>${ing}: <strong>${y.toFixed(1)}/d</strong></div>`;
      });
      teamGrid.innerHTML += `
        <div class="solver-card" style="border-top: 4px solid ${color}">
          <div class="solver-card-header"><img src="${sprite}" class="solver-mon-sprite" onerror="this.src='https://via.placeholder.com/38?text=Mon'">
            <div><strong>${nick}</strong><div class="solver-mon-meta">Lv. ${getVal(mon, 'Level')}</div></div>
          </div>
          <div class="solver-card-body" style="font-size:0.75rem; color:#334155;">${contribs}</div>
        </div>`;
    });
  }

  const chartBody = document.getElementById('efficiency-chart-body');
  if (chartBody) {
    chartBody.innerHTML = '';
    Object.keys(targetIngs).forEach(ing => {
      const req = targetIngs[ing];
      const totalTeamDaily = baseResult.metric.daily[ing];
      let segmentsHTML = '';
      baseResult.team.forEach((mon, idx) => {
        const y = getYield(mon, ing);
        if (y > 0) segmentsHTML += `<div class="stacked-segment" style="width: ${(y / Math.max(req, totalTeamDaily)) * 100}%; background-color: ${TEAM_COLORS[idx]}"></div>`;
      });
      let statusText = totalTeamDaily >= req ? `<span style="color:#10b981">✓ Covers ${totalTeamDaily.toFixed(0)}/d</span>` : `<span style="color:#ef4444">⚠ Shortfall (${totalTeamDaily.toFixed(0)}/${req})</span>`;
      chartBody.innerHTML += `<div class="chart-row"><div class="chart-label-row"><span><img src="assets/ingredients/${slugify(ing)}.png" class="chart-ing-icon" onerror="this.src='https://via.placeholder.com/16'">${ing} (Target: ${req})</span><span>${statusText}</span></div><div class="stacked-bar-bg">${segmentsHTML}</div></div>`;
    });

    let legendHTML = '<div class="chart-legend">';
    baseResult.team.forEach((mon, idx) => legendHTML += `<div class="legend-item"><div class="legend-color-box" style="background-color: ${TEAM_COLORS[idx]}"></div>${getVal(mon, 'Nickname') || getVal(mon, 'Pokemon')}</div>`);
    chartBody.innerHTML += legendHTML + '</div>';
  }
}

export function runRecipeRecommender() {
  const potLimit = parseInt(getToggleVal('rec-pot-toggles')) || 81;
  const batch = parseInt(getToggleVal('rec-batch-toggles')) || 3;
  const strategy = getToggleVal('rec-strategy-toggles') || 'speed';
  const resultsContainer = document.getElementById('recommender-results');
  
  if (!globalData || globalData.length === 0) return alert("Upload data first.");

  const timeLimit = batch * 8; 
  const currentRoster = getCurrentRoster();
  const validRecipes = window.RECIPES_DATA.filter(r => r.potSize <= potLimit);
  let evaluated = { 'Curry': [], 'Salad': [], 'Dessert': [] };

  validRecipes.forEach(recipe => {
    const targetIngs = {};
    Object.keys(recipe.ingredients).forEach(ing => targetIngs[ing] = recipe.ingredients[ing] * batch);
    
    const result = findBestTeam(currentRoster, targetIngs, strategy, timeLimit);
    if (result.metric.missingCount === 0 && result.metric.maxHours <= timeLimit) {
      const totalPower = (recipe.maxPower || recipe.basePower) * batch;
      const pph = totalPower / result.metric.maxHours;
      const slotEfficiency = pph / result.team.length;
      const score = strategy === 'speed' ? pph : slotEfficiency;
      evaluated[recipe.category].push({ recipe, result, pph, slotEfficiency, score, totalPower, batch });
    }
  });

  Object.keys(evaluated).forEach(cat => {
    evaluated[cat].sort((a, b) => strategy === 'efficiency' ? (a.result.team.length - b.result.team.length || b.pph - a.pph) : b.pph - a.pph);
  });

  if (resultsContainer) resultsContainer.style.display = 'block';
  const chartBox = document.getElementById('recommender-chart-body');
  if (!chartBox) return;

  chartBox.innerHTML = '';
  const chartColors = { 'Curry': '#f59e0b', 'Salad': '#10b981', 'Dessert': '#3b82f6' };
  
  let maxBarValue = 0;
  ['Curry', 'Salad', 'Dessert'].forEach(cat => { 
    if (evaluated[cat][0]) {
      const val = strategy === 'speed' ? evaluated[cat][0].pph : (5 - evaluated[cat][0].result.team.length);
      if (val > maxBarValue) maxBarValue = val;
    }
  });

  if (maxBarValue === 0) {
    chartBox.innerHTML = `<p style="padding:10px; font-weight: 600; color: #b45309;">None of your current teams can sustainably farm any meals within the required timeframe (${timeLimit} hours).</p>`;
    const listContainer = document.getElementById('recommender-lists-container');
    if (listContainer) listContainer.innerHTML = ''; 
    return;
  }

  ['Curry', 'Salad', 'Dessert'].forEach(cat => {
    const top = evaluated[cat][0];
    if (!top) return;
    const barText = strategy === 'speed' ? `${top.pph.toLocaleString(undefined, {maximumFractionDigits:0})} Power/Hr` : `${top.result.team.length} Team Members`;
    const widthPct = strategy === 'speed' ? (top.pph / maxBarValue) * 100 : 100;
    
    chartBox.innerHTML += `
      <div class="recommender-bar-row">
        <div class="recommender-bar-label"><img src="assets/recipes/${top.recipe.image}" onerror="this.src='https://via.placeholder.com/32'">${cat}</div>
        <div class="recommender-bar-track">
          <div class="recommender-bar-fill" style="width: ${widthPct}%; background-color: ${chartColors[cat]}">${barText}</div>
        </div>
      </div>`;
  });

  const listContainer = document.getElementById('recommender-lists-container');
  if (listContainer) {
    listContainer.innerHTML = '';
    ['Curry', 'Salad', 'Dessert'].forEach(cat => {
      if (evaluated[cat].length === 0) return;
      let html = `<div class="category-list-box"><h3>Top Sustainable ${cat}s for your Box</h3>`;
      evaluated[cat].slice(0, 3).forEach((item, idx) => {
        let teamSprites = '';
        item.result.team.forEach(mon => { teamSprites += `<img src="${getSpriteFromMonData(mon)}" class="mini-team-sprite" title="${getVal(mon, 'Nickname') || getVal(mon, 'Pokemon')}">`; });

        html += `
          <div class="top-recipe-card">
            <img src="assets/recipes/${item.recipe.image}" class="recipe-card-img" style="width:64px;height:64px;">
            <div class="top-recipe-info">
              <h4>#${idx + 1}: ${item.recipe.name}</h4>
              <div class="top-recipe-stats">
                <span>Pot: ${item.recipe.potSize}</span> | 
                <span>Batch Power: <strong>${item.totalPower.toLocaleString()}</strong></span> | 
                <span>⏱️ Time: ${formatTime(item.result.metric.maxHours)}</span>
              </div>
              <div style="margin-top: 8px;" class="top-recipe-team">${teamSprites}</div>
            </div>
            <div class="efficiency-score-badge" style="background-color:${chartColors[cat]}">
              ${strategy === 'speed' ? item.pph.toLocaleString(undefined, {maximumFractionDigits:0}) : item.result.team.length}
              <span>${strategy === 'speed' ? 'Power / Hr' : 'Mon Team'}</span>
            </div>
          </div>`;
      });
      listContainer.innerHTML += html + `</div>`;
    });
  }
}

export function runAnchorOptimizer() {
  if (!globalData || globalData.length === 0) return alert("Please upload your roster spreadsheet first.");

  const potLimit = parseInt(getToggleVal('custom-pot-toggles')) || 81;
  const batch = parseInt(getToggleVal('custom-batch-toggles')) || 3;
  const timeLimit = batch * 8; 

  const lockedAnchors = [];

  for (let i = 1; i <= 5; i++) {
    const valInput = document.getElementById(`slot-mon-val-${i}`);
    const nick = valInput ? valInput.value : '';
    if (!nick) continue;

    const statusVal = getToggleVal(`slot-status-toggles-${i}`) || 'Current';
    const entries = globalData.filter(m => (getVal(m, 'Nickname') || getVal(m, 'Pokemon')) === nick);

    let chosenMon = null;
    if (statusVal === 'Current') {
      chosenMon = entries.find(e => (getVal(e, 'Status') || '').toLowerCase() === 'current') || entries[0];
    } else {
      const targetLvl = parseInt(statusVal);
      chosenMon = entries.find(e => parseInt(getVal(e, 'Level')) === targetLvl) || entries.find(e => (getVal(e, 'Status') || '').toLowerCase() === 'current') || entries[0];
    }
    if (chosenMon) lockedAnchors.push(chosenMon);
  }

  const currentRoster = getCurrentRoster();
  const validRecipes = window.RECIPES_DATA.filter(r => r.potSize <= potLimit);
  const recipeEvaluations = [];

  validRecipes.forEach(recipe => {
    const targetIngs = {};
    Object.keys(recipe.ingredients).forEach(ing => targetIngs[ing] = recipe.ingredients[ing] * batch);

    const result = findBestTeam(currentRoster, targetIngs, 'speed', timeLimit, lockedAnchors);
    const isSustained = result.metric.missingCount === 0 && result.metric.maxHours <= timeLimit;
    const totalPower = (recipe.maxPower || recipe.basePower) * batch;
    const pph = result.metric.maxHours !== Infinity ? totalPower / result.metric.maxHours : 0;

    recipeEvaluations.push({ recipe, result, isSustained, totalPower, pph });
  });

  recipeEvaluations.sort((a, b) => a.isSustained !== b.isSustained ? (a.isSustained ? -1 : 1) : b.pph - a.pph);

  const resultsContainer = document.getElementById('custom-team-results');
  if (resultsContainer) resultsContainer.style.display = 'block';

  const listContainer = document.getElementById('custom-top-recipes-list');
  if (!listContainer) return;
  listContainer.innerHTML = '';

  recipeEvaluations.slice(0, 6).forEach((evalItem, idx) => {
    const r = evalItem.recipe;
    let teamSpritesHTML = '';
    evalItem.result.team.forEach(mon => {
      const isAnchor = lockedAnchors.includes(mon);
      teamSpritesHTML += `<img src="${getSpriteFromMonData(mon)}" class="mini-team-sprite ${isAnchor ? 'anchor-sprite' : ''}" title="${getVal(mon, 'Nickname') || getVal(mon, 'Pokemon')} ${isAnchor ? '[Anchor]' : '[Auto-Fill]'}">`;
    });

    const statusBadge = evalItem.isSustained ? 
      `<span style="color:#10b981; font-weight:800;">✓ Fully Sustained (${formatTime(evalItem.result.metric.maxHours)})</span>` : 
      `<span style="color:#ef4444; font-weight:800;">⚠ Takes ${formatTime(evalItem.result.metric.maxHours)} (Exceeds ${timeLimit}h Limit)</span>`;

    listContainer.innerHTML += `
      <div class="top-recipe-card">
        <img src="assets/recipes/${r.image}" class="recipe-card-img" style="width:64px;height:64px;">
        <div class="top-recipe-info">
          <h4>#${idx + 1}: ${r.name} <span style="font-size:0.8rem; font-weight:normal; color:#64748b;">(${r.category})</span></h4>
          <div class="top-recipe-stats">
            <span>Pot: ${r.potSize}</span> | 
            <span>Batch Power (${batch}x): <strong>${evalItem.totalPower.toLocaleString()}</strong></span> | 
            <span>Status: ${statusBadge}</span>
          </div>
          <div style="margin-top: 8px;" class="top-recipe-team">${teamSpritesHTML}</div>
        </div>
        <div class="efficiency-score-badge" style="background-color: ${evalItem.isSustained ? '#10b981' : '#64748b'}">
          ${evalItem.pph > 0 ? evalItem.pph.toLocaleString(undefined, {maximumFractionDigits:0}) : '0'}
          <span>Power / Hr</span>
        </div>
      </div>`;
  });
}
