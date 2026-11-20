// ============================================================================
// src/main.js
// Entry Point and Event Binding
// ============================================================================

import { 
  initInventoryState, commitBagDraft, discardBagDraft, exportDataJSFile, loadRoster, globalData, setAccount,
  pullStateFromServer, pushStateToServer, buildFullSyncBundle, applyFullSyncBundle, serverSyncMeta
} from './state.js?v=102';
import { handleFileSelect } from './excelParser.js?v=102';
import { runIngredientOptimizer, solveSelectedMeal, runRecipeRecommender, runAnchorOptimizer } from './optimizer.js?v=102';
import { 
  handleFilterChange, exportInfographic, clearFilters, toggleMainView, 
  switchTab, renderRecipeGrid, setupToggleGroup, updateSlotDisplay, 
  closeMonPickerModal, renderModalMonGrid, renderCandyBagTab,
  clearSlot, openMonPickerModal, renderApp, renderIngredientIconGrid, setupTableSortListeners,
  openAddMonModal, closeAddMonModal, handleSaveNewMon, handleClearRoster, setupIslandModal,
  setupMaxSkillToggle, setupLevelDeltasToggle, setupMealModal, loadPlannedMealsFromStorage,
  openIslandModal, closeIslandModal, openMealModal, closeMealModal,
  initTagModal, setupAddMonModal, initGlobalBuffControls, syncAllCompactControls
} from './ui.js?v=102';
import { initInvestmentSeedUI, renderInvestmentSeedTab } from './investmentSeed_ui.js?v=102';
import { initMealPlannerUI, renderMealRecipePlannerTab } from './mealPlanner_ui.js?v=102';
import { initEvaluatorForm, renderEvaluatorTab } from './evaluator_ui.js?v=102';
import { initTeamAnalysisTab, reloadTeamStateAndRender } from './teamAnalysis_ui.js?v=102';
import { initTeamOptimizer, renderTeamOptimizerTab } from './teamOptimizer_ui.js?v=102';
import { initComparisonTab, reloadComparisonStateAndRender } from './comparison_ui.js?v=102';
import { initPokedexTab, renderPokedexTab, exportSpeciesJson, filterPokedexBySpecies, resetPokedexFilters } from './pokedex_ui.js?v=102';
import { initGlobalEventPlannerUI, renderHeaderEventButton, renderAllEventStatusBanners } from './eventPlanner_ui.js?v=102';
import { subscribeGlobalEventChanges, loadGlobalEventState } from './eventPlanner.js?v=102';

function bindEvent(id, event, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(event, fn);
}

async function initApp() {
  // Automatically sync cross-device state from local server if reachable
  await pullStateFromServer();
  const currentAccount = localStorage.getItem('active_account') || 'main';
  setAccount(currentAccount);
  initInventoryState();
  await loadRoster();
  setupIslandModal();
  setupMaxSkillToggle();
  setupLevelDeltasToggle();
  setupMealModal();
  setupAddMonModal();
  initTagModal();
  initGlobalBuffControls();
  updateSyncStatusUI(serverSyncMeta);
  
  document.querySelectorAll('#account-switcher .toggle-btn').forEach(btn => {
    if (btn.dataset.account === currentAccount) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Tab clicks are handled via inline onclick="window.switchTab(...)" in index.html to avoid double invocation.

  try {
    renderApp();
  } catch (e) {
    console.error("Dashboard render error:", e);
  }

  try {
    renderIngredientIconGrid();
  } catch (e) {
    console.error("Ingredient Grid render error:", e);
  }

  try {
    setupTableSortListeners();
  } catch (e) {
    console.error("Table Sort error:", e);
  }

  try {
    initInvestmentSeedUI();
  } catch (e) {
    console.error("Investment & Seed Optimizer init error:", e);
  }

  try {
    initEvaluatorForm();
  } catch (e) {
    console.error("Evaluator Form init error:", e);
  }

  try {
    initTeamAnalysisTab();
  } catch (e) {
    console.error("Team Analysis init error:", e);
  }

  try {
    initTeamOptimizer();
  } catch (e) {
    console.error("Team Optimizer init error:", e);
  }

  try {
    initComparisonTab();
  } catch (e) {
    console.error("Production Comparison init error:", e);
  }

  try {
    initPokedexTab();
  } catch (e) {
    console.error("Pokédex init error:", e);
  }

  try {
    initGlobalEventPlannerUI();
    subscribeGlobalEventChanges(() => {
      try { renderApp(); } catch(e) {}
      try { renderEvaluatorTab(); } catch(e) {}
      try { reloadComparisonStateAndRender(); } catch(e) {}
      try { reloadTeamStateAndRender(); } catch(e) {}
      try { renderTeamOptimizerTab(); } catch(e) {}
      try { renderInvestmentSeedTab(); } catch(e) {}
      try { renderMealRecipePlannerTab(); } catch(e) {}
      pushStateToServer();
    });
  } catch (e) {
    console.error("Global Event Planner init error:", e);
  }

  try {
    initMealPlannerUI();
  } catch (e) {
    console.error("Meal & Recipe Planner init error:", e);
  }

  bindEvent('add-mon-btn', 'click', openAddMonModal);
  bindEvent('close-add-modal-btn', 'click', closeAddMonModal);
  bindEvent('save-new-mon-btn', 'click', handleSaveNewMon);
  bindEvent('clear-roster-btn', 'click', handleClearRoster);

  bindEvent('excel-upload', 'change', handleFileSelect);
  bindEvent('status-filter', 'change', handleFilterChange);
  bindEvent('export-btn', 'click', exportInfographic);
  bindEvent('clear-filters-btn', 'click', clearFilters);
  bindEvent('view-toggle-btn', 'click', toggleMainView);

  // Tab listeners moved up

  bindEvent('optimize-btn', 'click', runIngredientOptimizer);
  bindEvent('solve-meal-btn', 'click', solveSelectedMeal);
  bindEvent('run-recommender-btn', 'click', runRecipeRecommender);

  setupToggleGroup('meal-category-toggles', renderRecipeGrid);
  setupToggleGroup('meal-batch-toggles');
  setupToggleGroup('meal-strategy-toggles');
  setupToggleGroup('rec-pot-toggles', runRecipeRecommender);
  setupToggleGroup('rec-batch-toggles', runRecipeRecommender);
  setupToggleGroup('rec-strategy-toggles', runRecipeRecommender);

  for (let i = 1; i <= 5; i++) {
    setupToggleGroup(`slot-status-toggles-${i}`, () => updateSlotDisplay(i));
  }
  setupToggleGroup('custom-pot-toggles', runAnchorOptimizer);
  setupToggleGroup('custom-batch-toggles', runAnchorOptimizer);
  bindEvent('calculate-custom-team-btn', 'click', runAnchorOptimizer);

  bindEvent('close-modal-btn', 'click', closeMonPickerModal);
  bindEvent('modal-mon-search', 'input', renderModalMonGrid);
  bindEvent('bag-candy-search', 'input', renderCandyBagTab);

  if (typeof window.renderMealRecipePlannerTab === 'function') {
    try { window.renderMealRecipePlannerTab(); } catch(e) {}
  }

  renderCandyBagTab();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initApp().catch(err => console.error("INIT APP ERROR:", err)));
} else {
  initApp().catch(err => console.error("INIT APP ERROR:", err));
}

async function reloadAllTabsAfterStateSync() {
  const syncedAccount = localStorage.getItem('active_account') || 'main';
  setAccount(syncedAccount);
  document.querySelectorAll('#account-switcher .toggle-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.account === syncedAccount);
  });
  initInventoryState();
  await loadRoster();
  loadPlannedMealsFromStorage();
  loadGlobalEventState();
  renderHeaderEventButton();
  renderAllEventStatusBanners();
  syncAllCompactControls();

  renderApp();
  renderCandyBagTab();
  reloadTeamStateAndRender();
  reloadComparisonStateAndRender();
  renderEvaluatorTab();
  try { renderTeamOptimizerTab(); } catch (e) {}
  try { renderInvestmentSeedTab(); } catch (e) {}
  try { renderMealRecipePlannerTab(); } catch (e) {}
}

// Expose required functions for inline HTML attributes
window.switchAccount = async function(accountName) {
  setAccount(accountName);
  
  // Update UI toggles
  document.querySelectorAll('#account-switcher .toggle-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.account === accountName);
  });

  // Reload isolated data
  initInventoryState();
  await loadRoster();
  loadPlannedMealsFromStorage();
  loadGlobalEventState();
  renderHeaderEventButton();
  renderAllEventStatusBanners();
  syncAllCompactControls();
  
  // Rerender all tabs cleanly
  renderApp();
  renderCandyBagTab();
  reloadTeamStateAndRender();
  reloadComparisonStateAndRender();
  renderEvaluatorTab();
  try { renderTeamOptimizerTab(); } catch (e) {}
  try { renderInvestmentSeedTab(); } catch (e) {}
  try { renderMealRecipePlannerTab(); } catch (e) {}
};

function showSyncFeedback(text, isError = false) {
  const box = document.getElementById('sync-feedback-msg');
  if (!box) return;
  box.style.display = 'block';
  box.style.background = isError ? '#fef2f2' : '#ecfdf5';
  box.style.color = isError ? '#dc2626' : '#059669';
  box.style.border = `1px solid ${isError ? '#fecaca' : '#a7f3d0'}`;
  box.textContent = text;
}

export function updateSyncStatusUI(meta = serverSyncMeta) {
  const dot = document.getElementById('sync-status-dot');
  const badge = document.getElementById('sync-modal-status-badge');
  const lanBox = document.getElementById('sync-lan-url-box');
  const lanText = document.getElementById('sync-lan-url-text');

  if (dot) {
    dot.classList.toggle('online', !!meta.connected);
  }
  if (badge) {
    if (meta.connected) {
      badge.textContent = 'Live Synced';
      badge.style.background = '#dcfce7';
      badge.style.color = '#166534';
    } else {
      badge.textContent = 'Offline / Portable Mode';
      badge.style.background = '#f1f5f9';
      badge.style.color = '#64748b';
    }
  }
  if (lanBox && lanText) {
    if (meta.connected) {
      lanBox.style.display = 'block';
      const activeUrl = meta.tunnelUrl || (meta.serverIp ? `http://${meta.serverIp}:${meta.port || 1997}` : null);
      if (activeUrl) {
        lanText.textContent = activeUrl;
        const qrImg = document.getElementById('sync-qr-img');
        if (qrImg) {
          qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(activeUrl)}`;
        }
      }
    } else {
      lanBox.style.display = 'none';
    }
  }
}

if (typeof window !== 'undefined') {
  window.updateSyncStatusUI = updateSyncStatusUI;
}

window.openSyncModal = function() {
  const modal = document.getElementById('sync-modal');
  const fb = document.getElementById('sync-feedback-msg');
  if (fb) fb.style.display = 'none';
  window.updateSyncStatusUI(serverSyncMeta);
  if (modal) modal.style.display = 'flex';
};

window.closeSyncModal = function() {
  const modal = document.getElementById('sync-modal');
  if (modal) modal.style.display = 'none';
};

window.handleServerSyncNow = async function(mode) {
  if (mode === 'push') {
    const ok = await pushStateToServer();
    if (ok) {
      showSyncFeedback('Pushed Main & F2P rosters, teams, and bonuses to local server!');
    } else {
      showSyncFeedback('Local Python server not reachable. Use Export/Copy Sync below!', true);
    }
  } else {
    const ok = await pullStateFromServer();
    if (ok) {
      await reloadAllTabsAfterStateSync();
      showSyncFeedback('Pulled latest rosters, teams, and island bonuses from server!');
    } else {
      showSyncFeedback('Local Python server not reachable. Use Import/Paste Sync below!', true);
    }
  }
};

window.exportSyncBackupFile = function() {
  const bundle = buildFullSyncBundle();
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateSlug = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `pokemon-sleep-sync-${dateSlug}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showSyncFeedback('Sync backup JSON downloaded!');
};

window.importSyncBackupFile = function(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      await applyFullSyncBundle(parsed, true);
      await reloadAllTabsAfterStateSync();
      showSyncFeedback('Sync file imported! Main & F2P rosters and teams updated.');
    } catch (err) {
      showSyncFeedback('Invalid sync file format.', true);
    }
    event.target.value = '';
  };
  reader.readAsText(file);
};

window.copySyncCodeToClipboard = async function() {
  try {
    const bundle = buildFullSyncBundle();
    await navigator.clipboard.writeText(JSON.stringify(bundle));
    showSyncFeedback('Full state sync code copied to clipboard!');
  } catch (e) {
    showSyncFeedback('Unable to access clipboard. Use Export Sync File instead.', true);
  }
};

window.pasteSyncCodeFromClipboard = async function() {
  try {
    const text = await navigator.clipboard.readText();
    const parsed = JSON.parse(text);
    await applyFullSyncBundle(parsed, true);
    await reloadAllTabsAfterStateSync();
    showSyncFeedback('Sync code applied! Rosters & teams are up to date.');
  } catch (e) {
    showSyncFeedback('Clipboard did not contain a valid sync code.', true);
  }
};

window.switchTab = switchTab;
window.clearSlot = clearSlot;
window.openMonPickerModal = openMonPickerModal;
window.commitBagDraft = commitBagDraft;
window.discardBagDraft = discardBagDraft;
window.exportDataJSFile = exportDataJSFile;
window.renderCandyBagTab = renderCandyBagTab;
window.openIslandModal = openIslandModal;
window.closeIslandModal = closeIslandModal;
window.openMealModal = openMealModal;
window.closeMealModal = closeMealModal;
window.renderPokedexTab = renderPokedexTab;
window.renderInvestmentSeedTab = renderInvestmentSeedTab;
window.renderMealRecipePlannerTab = renderMealRecipePlannerTab;
window.exportSpeciesJson = exportSpeciesJson;
window.filterPokedexBySpecies = filterPokedexBySpecies;
window.resetPokedexFilters = resetPokedexFilters;
