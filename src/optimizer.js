// ============================================================================
// src/optimizer.js
// 6. TAB 2: ROSTER-WIDE INVESTMENT PRIORITY ENGINE & TAB 3/4/5 SOLVERS
// ============================================================================

import { globalData, getFamilyIdFromSpecies, getEffectiveSpeciesCandy, COST_TABLE, TEAM_COLORS, getActiveFavoriteBerries, currentAreaBonus, isMaxSkillInvestment, activeMealIngredients } from './state.js?v=6';
import { calcProduction } from './calculator.js?v=6';
import { getVal, getYield, getCurrentRoster, slugify, getSpriteFromMonData, formatTime } from './excelParser.js?v=6';
import { getToggleVal } from './ui.js?v=6';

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

export function simulateEntry(baseEntry, targetLvl) {
  if (!baseEntry) return null;
  const species = getVal(baseEntry, 'Pokemon') || 'Mon';
  const nature = getVal(baseEntry, 'Nature') || 'Hardy';
  let subskills = [];
  try {
    const rawSub = getVal(baseEntry, 'Subskills');
    if (rawSub) subskills = JSON.parse(rawSub);
  } catch(e) {}
  const evos = parseInt(getVal(baseEntry, 'Evolutions')) || 0;
  const seeds = parseInt(getVal(baseEntry, 'Skill Seeds')) || 0;
  const ingB = getVal(baseEntry, 'Ingredient B');
  const ingC = getVal(baseEntry, 'Ingredient C');
  
  const res = calcProduction(species, targetLvl, nature, subskills, ingB, ingC, evos, seeds, getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients);
  if (!res || res.error) return null;

  const mockEntry = { ...baseEntry, 'Level': targetLvl };
  mockEntry['Amount A'] = res.slotYields[0] ? parseFloat(res.slotYields[0].amount.toFixed(2)) : 0;
  mockEntry['Amount B'] = res.slotYields[1] ? parseFloat(res.slotYields[1].amount.toFixed(2)) : 0;
  mockEntry['Amount C'] = res.slotYields[2] ? parseFloat(res.slotYields[2].amount.toFixed(2)) : 0;
  return mockEntry;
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

      [30, 50, 60, 70].forEach(targetLvl => {
        if (targetLvl <= baseLevel) return;
        const targetEntry = simulateEntry(baseEntry, targetLvl);
        if (!targetEntry) return;

        ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach((ingKey, idx) => {
          if (getVal(targetEntry, ingKey) !== ingName) return;
          if (idx === 1 && targetLvl < 30) return;
          if (idx === 2 && targetLvl < 60) return;

          const targetAmt = getYield(targetEntry, ingName);
          const baseAmt = getYield(baseEntry, ingName);
          const yieldGain = targetAmt - baseAmt;

          if (yieldGain <= 0 || targetAmt < slotEfficiencyFloor) return;

          const isSameAsTop = topNick && nickname === topNick;
          const combined2SlotYield = isSameAsTop ? targetAmt : (topYield + targetAmt);
          const slotsUsed = isSameAsTop ? 1 : 2;
          const yieldPerSlot = combined2SlotYield / slotsUsed;

          const recipeReq = recipeDemandMap[ingName] || 30;
          const percentGain = baseAmt > 0 ? (yieldGain / baseAmt) * 100 : 100;

          // Check diminishing return threshold for Lv. 70 over Lv. 60 benchmark
          if (targetLvl === 70) {
            const entry60 = simulateEntry(baseEntry, 60);
            const amt60 = entry60 ? getYield(entry60, ingName) : 0;
            if (amt60 > 0) {
              const gainOver60Pct = ((targetAmt - amt60) / amt60) * 100;
              if (gainOver60Pct <= 15.0) return;
            } else if (percentGain < 15.0 || yieldGain < 5.0) {
              return;
            }
          }

          const rawSpeciesName = getVal(targetEntry, 'Pokemon') || nickname;
          const familyId = getFamilyIdFromSpecies(rawSpeciesName);
          const monType = getVal(targetEntry, 'Type') || '';
          const candyInfo = getEffectiveSpeciesCandy(familyId, monType);
          
          const reqCandy = COST_TABLE[targetLvl] ? COST_TABLE[targetLvl].candy : 500;
          const candyShortfall = Math.max(0, reqCandy - candyInfo.combinedDedicated);
          const candyFeasibilityMult = candyShortfall === 0 ? 1.0 : Math.max(0.35, 1.0 - (candyShortfall / reqCandy));

          const costFactor = COST_TABLE[targetLvl] ? COST_TABLE[targetLvl].index : 1.0;
          const deficitWeight = Math.max(0.6, (1.8 - (combined2SlotYield / recipeReq)));

          // Overproduction Penalty
          const isOverproducing = isSameAsTop ? (baseAmt >= recipeReq) : (topYield >= recipeReq || combined2SlotYield >= recipeReq * 1.5);
          const overproductionPenalty = isOverproducing ? (isSameAsTop ? 0.1 : 0.15) : 1.0;

          // Level 60 Slot Dilution Penalty
          let slotDilutionLoss = 0;
          const baseIngA = getVal(baseEntry, 'Ingredient A');
          if (targetLvl >= 60 && baseIngA) {
            const yieldA_base = getYield(baseEntry, baseIngA);
            const yieldA_target = getYield(targetEntry, baseIngA);
            if (yieldA_target < yieldA_base) {
              slotDilutionLoss = yieldA_base - yieldA_target;
            }
          }
          const dilutionPenaltyMult = slotDilutionLoss > 0 ? Math.max(0.2, 1.0 - (slotDilutionLoss / getYield(baseEntry, baseIngA))) : 1.0;

          const priorityScore = ((yieldPerSlot * deficitWeight * (1 + yieldGain / 20)) / costFactor) * candyFeasibilityMult * overproductionPenalty * dilutionPenaltyMult;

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
            priorityScore,
            slotDilutionLoss,
            baseIngA
          });
        });
      });
    });
  });

  // Deduplicate candidates per Pokémon + ingredient to keep the single highest-impact upgrade
  const topPerMonMap = new Map();
  candidateUpgrades.forEach(cand => {
    const dedupKey = `${cand.nickname}_${cand.ingName}`;
    if (!topPerMonMap.has(dedupKey) || cand.priorityScore > topPerMonMap.get(dedupKey).priorityScore) {
      topPerMonMap.set(dedupKey, cand);
    }
  });

  const deduplicatedCandidates = Array.from(topPerMonMap.values());
  deduplicatedCandidates.sort((a, b) => b.priorityScore - a.priorityScore);

  if (deduplicatedCandidates.length === 0) {
    resultsContainer.innerHTML = `<p style="padding:10px;">No Pokémon in your roster meet the Slot Efficiency Floor to justify a team slot for ${focusIng === 'GLOBAL_ALL' ? 'your roster' : focusIng}.</p>`;
    return;
  }

  deduplicatedCandidates.slice(0, 10).forEach((item, idx) => {
    const sprite = getSpriteFromMonData(item.mon);
    const recipeCoverPct = Math.min(100, Math.round((item.combined2SlotYield / item.recipeReq) * 100));

    const maxBarScale = Math.max(item.combined2SlotYield, item.recipeReq, 10);
    const basePct = item.isSameAsTop ?
      Math.round((item.baseAmt / maxBarScale) * 100) :
      Math.round((item.topYield / maxBarScale) * 100);
    const addedPct = item.isSameAsTop ?
      Math.round((item.yieldGain / maxBarScale) * 100) :
      Math.round((item.targetAmt / maxBarScale) * 100);

    let stackDescription = item.isSameAsTop ?
      `<strong>Solo Upgraded Slot:</strong> Base ${item.baseAmt.toFixed(1)}/d + Gain (+${item.yieldGain.toFixed(1)}/d) = <strong>${item.targetAmt.toFixed(1)}/d</strong>` :
      `<strong>2-Slot Combo Stack:</strong> ${item.topNick} (${item.topYield.toFixed(1)}/d) + ${item.nickname} (${item.targetAmt.toFixed(1)}/d) = <strong>${item.combined2SlotYield.toFixed(1)}/d</strong>`;

    const directCandies = item.candyInfo.directSpecies || 0;
    const typeCandies = item.candyInfo.typeReserves || 0;
    const combinedCandies = item.candyInfo.combinedDedicated || 0;
    const candyDetailsStr = `${directCandies} direct${typeCandies > 0 ? ` + ${typeCandies} type` : ''} (${combinedCandies}/${item.reqCandy} req)`;

    let candyBadge = item.candyShortfall === 0 ?
      `<span class="tag-badge gap-fill">🍬 Candy Ready: ${candyDetailsStr}</span>` :
      `<span class="tag-badge bottleneck">⚠️ Candy Shortfall: ${candyDetailsStr} (-${item.candyShortfall} needed)</span>`;

    let dilutionBadge = item.slotDilutionLoss > 0 ?
      `<span class="tag-badge bottleneck">⚠️ Slot Dilution: -${item.slotDilutionLoss.toFixed(1)}/d ${item.baseIngA} at Lv.${item.targetLevel}</span>` : '';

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
            <div class="priority-bar-base" style="width: ${basePct}%;" title="${item.isSameAsTop ? `Base Yield: ${item.baseAmt.toFixed(1)}/d` : `Top Producer: ${item.topYield.toFixed(1)}/d`}"></div>
            <div class="priority-bar-added" style="width: ${addedPct}%;" title="${item.isSameAsTop ? `Upgrade Gain: +${item.yieldGain.toFixed(1)}/d` : `Candidate Output: ${item.targetAmt.toFixed(1)}/d`}"></div>
          </div>
          <div class="priority-stat-row" style="font-size:0.7rem; color:#64748b;">
            <span>${item.isSameAsTop ? `Base (${item.baseAmt.toFixed(1)}/d) + Upgrade (+${item.yieldGain.toFixed(1)}/d)` : `Base (${item.topYield.toFixed(1)}/d) + Upgraded (${item.targetAmt.toFixed(1)}/d)`}</span>
            <span>3x Dish Demand Target: ${item.recipeReq.toFixed(0)}/d</span>
          </div>
        </div>

        <div class="priority-badge-row" style="margin-top:4px;">
          ${candyBadge}
          ${item.combined2SlotYield >= item.recipeReq ? `<span class="tag-badge gap-fill">✓ Completely Sustains Dish Target</span>` : `<span class="tag-badge bottleneck">⚠️ Needs ${item.recipeReq.toFixed(0)}/d for Top Dishes</span>`}
          ${dilutionBadge}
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
    let totalDeficit = 0;
    Object.keys(targetIngs).forEach(ing => {
      const req = targetIngs[ing];
      if (req > 0) {
        if (daily[ing] === 0) { missingCount++; maxHours = Infinity; }
        else maxHours = Math.max(maxHours, req / (daily[ing] / 24));
        // Calculate deficit from the 24-hour target
        totalDeficit += Math.max(0, req - daily[ing]);
      }
    });
    return { missingCount, maxHours, daily, totalDeficit };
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
      
      // Prefer lowest total deficit (covers base requirements first). If deficit is tied, prefer fastest maxHours
      if (metric.totalDeficit < bestMetric.totalDeficit || (metric.totalDeficit === bestMetric.totalDeficit && metric.maxHours < bestMetric.maxHours)) {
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
        if (metric.totalDeficit < currentMetric.totalDeficit || (metric.totalDeficit === currentMetric.totalDeficit && metric.maxHours < currentMetric.maxHours)) {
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
      if (metric.missingCount > finalMetric.missingCount || metric.maxHours > finalMetric.maxHours || metric.totalDeficit > finalMetric.totalDeficit) prunedTeam.push(team[i]); 
    }
  }
  
  return { team: prunedTeam, metric: evaluate(prunedTeam) };
}

export function renderEmptyRosterPrompt(container) {
  if (!container) return;
  container.style.display = 'block';
  container.innerHTML = `
    <div class="empty-roster-prompt">
      <span style="font-size: 2.2rem; display: block; margin-bottom: 8px;">📁</span>
      <h3 style="font-size: 1.1rem; color: #334155; margin: 0 0 6px;">No Roster Data Loaded</h3>
      <p style="font-size: 0.88rem; color: #64748b; margin: 0;">Please upload your <strong>roster.xlsx</strong> file using the header upload box above to populate your Pokémon box.</p>
    </div>`;
}

export function solveSelectedMeal() {
  const valElem = document.getElementById('selected-recipe-val');
  const selectedName = valElem ? valElem.value : '';
  const recipe = (window.RECIPES_DATA || []).find(r => r.name === selectedName);
  const batchMultiplier = parseInt(getToggleVal('meal-batch-toggles')) || 3;
  const strategy = getToggleVal('meal-strategy-toggles') || 'speed';
  const resultsContainer = document.getElementById('meal-team-results');

  if (!resultsContainer) return;

  if (!globalData || globalData.length === 0) {
    renderEmptyRosterPrompt(resultsContainer);
    return;
  }

  if (!recipe) {
    resultsContainer.style.display = 'block';
    resultsContainer.innerHTML = `<p style="padding: 10px;">Please select a recipe from the grid above.</p>`;
    return;
  }

  const timeLimit = batchMultiplier * 8; 
  const targetIngs = {};
  Object.keys(recipe.ingredients).forEach(ing => targetIngs[ing] = recipe.ingredients[ing] * batchMultiplier);

  const currentRoster = getCurrentRoster();
  const baseResult = findBestTeam(currentRoster, targetIngs, strategy, timeLimit);

  if (baseResult.team.length === 0) {
    resultsContainer.style.display = 'block';
    resultsContainer.innerHTML = `<p style="padding: 10px;">No Pokémon in your box produce ingredients for ${recipe.name}.</p>`;
    return;
  }

  resultsContainer.style.display = 'block';
  const timeBadge = document.getElementById('team-total-time');
  if (timeBadge) timeBadge.textContent = `⏱️ Farming Time: ${formatTime(baseResult.metric.maxHours)}`;

  const teamGrid = document.getElementById('team-members-grid');
  if (teamGrid) {
    teamGrid.innerHTML = '';
    baseResult.team.forEach((mon, idx) => {
      const color = TEAM_COLORS[idx % TEAM_COLORS.length];
      const sprite = getSpriteFromMonData(mon);
      const nick = getVal(mon, 'Nickname') || getVal(mon, 'Pokemon');
      let contribs = '';
      Object.keys(targetIngs).forEach(ing => {
        const y = getYield(mon, ing) * (batchMultiplier / 3);
        if (y > 0) contribs += `<div>${ing}: <strong>${y.toFixed(1)}</strong></div>`;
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
      const totalTeamYield = baseResult.metric.daily[ing] * (batchMultiplier / 3);
      let segmentsHTML = '';
      baseResult.team.forEach((mon, idx) => {
        const y = getYield(mon, ing) * (batchMultiplier / 3);
        if (y > 0) segmentsHTML += `<div class="stacked-segment" style="width: ${(y / Math.max(req, totalTeamYield)) * 100}%; background-color: ${TEAM_COLORS[idx]}"></div>`;
      });
      let statusText = totalTeamYield >= req ? `<span style="color:#10b981">✓ Covers ${totalTeamYield.toFixed(0)}</span>` : `<span style="color:#ef4444">⚠ Shortfall (${totalTeamYield.toFixed(0)}/${req})</span>`;
      chartBody.innerHTML += `<div class="chart-row"><div class="chart-label-row"><span><img src="assets/ingredients/${slugify(ing)}.png" class="chart-ing-icon" onerror="this.src='https://via.placeholder.com/16'">${ing} (Target: ${req})</span><span>${statusText}</span></div><div class="stacked-bar-bg">${segmentsHTML}</div></div>`;
    });

    let legendHTML = '<div class="chart-legend">';
    baseResult.team.forEach((mon, idx) => legendHTML += `<div class="legend-item"><div class="legend-color-box" style="background-color: ${TEAM_COLORS[idx]}"></div>${getVal(mon, 'Nickname') || getVal(mon, 'Pokemon')}</div>`);
    chartBody.innerHTML += legendHTML + '</div>';

    // Level-Up Investment Simulation
    const opps = [];
    currentRoster.forEach((mon) => {
      const nickname = (getVal(mon, 'Nickname') || getVal(mon, 'Pokemon')).trim();
      const currentLvl = parseInt(getVal(mon, 'Level')) || 0;
      
      [30, 50, 60, 70].forEach(targetLvl => {
        if (targetLvl <= currentLvl) return;
        
        let targetEntry = simulateEntry(mon, targetLvl);
        if (!targetEntry) return;
        
        const hypoRoster = currentRoster.map(m => m === mon ? targetEntry : m);
        const hypoResult = findBestTeam(hypoRoster, targetIngs, strategy, Infinity);
        
        const wasPicked = hypoResult.team.some(m => (getVal(m, 'Nickname') || getVal(m, 'Pokemon')).trim() === nickname && parseInt(getVal(m, 'Level')) === targetLvl);
        if (!wasPicked) return;

        let isUnlock = false;
        let timeSaved = 0;
        let deficitSaved = 0;
        
        if (baseResult.metric.missingCount > 0) {
          if (hypoResult.metric.missingCount < baseResult.metric.missingCount) {
            isUnlock = true;
            timeSaved = 9999;
          } else if (hypoResult.metric.totalDeficit < baseResult.metric.totalDeficit) {
            deficitSaved = baseResult.metric.totalDeficit - hypoResult.metric.totalDeficit;
            timeSaved = 5000 + deficitSaved; 
          }
        } else if (hypoResult.metric.missingCount === 0 && baseResult.metric.maxHours !== Infinity) {
          timeSaved = baseResult.metric.maxHours - hypoResult.metric.maxHours;
        }

        if (timeSaved > 0 && isFinite(timeSaved)) {
          opps.push({ nickname, targetLvl, timeSaved, deficitSaved, isUnlock, sprite: getSpriteFromMonData(targetEntry) });
        }
      });
    });

    opps.sort((a, b) => b.timeSaved - a.timeSaved);
    const topOpps = opps.slice(0, 5);
    
    if (topOpps.length > 0) {
      let oppsHTML = '<div class="investment-opps" style="margin-top:20px; padding:15px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px;">';
      oppsHTML += '<h4 style="margin:0 0 10px; color:#1e293b; font-size:1rem;">📈 Investment Opportunities</h4>';
      oppsHTML += '<ul style="margin:0; padding-left:0px; list-style:none; color:#334155; font-size:0.85rem; line-height:1.6;">';
      topOpps.forEach(opp => {
        if (opp.isUnlock) {
          oppsHTML += `<li style="display:flex; align-items:center; gap:6px; margin-bottom:6px;"><img src="${opp.sprite}" style="width:24px; height:24px; object-fit:contain;" onerror="this.src='https://via.placeholder.com/24'"> <span>Leveled <strong>${opp.nickname}</strong> to Lv.${opp.targetLvl} ➔ <span style="color:#10b981; font-weight:bold;">Unlocks missing ingredient!</span></span></li>`;
        } else if (opp.deficitSaved > 0) {
          oppsHTML += `<li style="display:flex; align-items:center; gap:6px; margin-bottom:6px;"><img src="${opp.sprite}" style="width:24px; height:24px; object-fit:contain;" onerror="this.src='https://via.placeholder.com/24'"> <span>Leveled <strong>${opp.nickname}</strong> to Lv.${opp.targetLvl} ➔ <span style="color:#0284c7; font-weight:bold;">Reduces deficit by ${opp.deficitSaved.toFixed(1)}/day</span></span></li>`;
        } else {
          oppsHTML += `<li style="display:flex; align-items:center; gap:6px; margin-bottom:6px;"><img src="${opp.sprite}" style="width:24px; height:24px; object-fit:contain;" onerror="this.src='https://via.placeholder.com/24'"> <span>Leveled <strong>${opp.nickname}</strong> to Lv.${opp.targetLvl} ➔ Saves <strong>${formatTime(opp.timeSaved)}</strong> on ${batchMultiplier}-Meal Target</span></li>`;
        }
      });
      oppsHTML += '</ul></div>';
      chartBody.innerHTML += oppsHTML;
    }
  }
}

export function runRecipeRecommender() {
  const potLimit = parseInt(getToggleVal('rec-pot-toggles')) || 81;
  const batch = parseInt(getToggleVal('rec-batch-toggles')) || 3;
  const strategy = getToggleVal('rec-strategy-toggles') || 'speed';
  const resultsContainer = document.getElementById('recommender-results');
  
  if (!resultsContainer) return;

  if (!globalData || globalData.length === 0) {
    renderEmptyRosterPrompt(resultsContainer);
    return;
  }

  const timeLimit = batch * 8; 
  const currentRoster = getCurrentRoster();
  const validRecipes = (window.RECIPES_DATA || []).filter(r => r.potSize <= potLimit);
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

  resultsContainer.style.display = 'block';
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
  const resultsContainer = document.getElementById('custom-team-results');
  if (!resultsContainer) return;

  if (!globalData || globalData.length === 0) {
    renderEmptyRosterPrompt(resultsContainer);
    return;
  }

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
  const validRecipes = (window.RECIPES_DATA || []).filter(r => r.potSize <= potLimit);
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

  resultsContainer.style.display = 'block';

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
