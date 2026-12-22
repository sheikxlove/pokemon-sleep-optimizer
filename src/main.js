// ============================================================================
// src/main.js
// Entry Point and Event Binding
// ============================================================================

import { 
  initInventoryState, commitBagDraft, discardBagDraft, exportDataJSFile, loadRoster, globalData, setAccount,
  pullStateFromServer, pushStateToServer, buildFullSyncBundle, applyFullSyncBundle, serverSyncMeta,
  subscribeRecipeLevelChanges, loadRecipeLevels
} from './state.js?v=310';
import { handleFileSelect } from './excelParser.js?v=310';
import { 
  handleFilterChange, exportInfographic, clearFilters, toggleMainView, 
  switchTab, renderCandyBagTab, renderApp, setupTableSortListeners,
  openAddMonModal, closeAddMonModal, handleSaveNewMon, handleClearRoster, setupIslandModal,
  setupMaxSkillToggle, setupLevelDeltasToggle, setupMealModal, loadPlannedMealsFromStorage,
  openIslandModal, closeIslandModal, openMealModal, closeMealModal,
  initTagModal, setupAddMonModal, initGlobalBuffControls, syncAllCompactControls
} from './ui.js?v=310';
import { initInvestmentSeedUI, renderInvestmentSeedTab } from './investmentSeed_ui.js?v=310';
import { initMealPlannerUI, renderMealRecipePlannerTab } from './mealPlanner_ui.js?v=310';
import { initEvaluatorForm, renderEvaluatorTab } from './evaluator_ui.js?v=310';
import { initTeamAnalysisTab, reloadTeamStateAndRender } from './teamAnalysis_ui.js?v=310';
import { initTeamOptimizer, renderTeamOptimizerTab } from './teamOptimizer_ui.js?v=310';
import { initComparisonTab, reloadComparisonStateAndRender } from './comparison_ui.js?v=310';
import { initCloudAuth } from './cloudSync.js?v=310';
import { initPokedexTab, renderPokedexTab, exportSpeciesJson, filterPokedexBySpecies, resetPokedexFilters } from './pokedex_ui.js?v=310';
import { initGlobalEventPlannerUI, renderHeaderEventButton, renderAllEventStatusBanners } from './eventPlanner_ui.js?v=310';
import { initRecipeLevelsModal } from './recipeLevels_ui.js?v=310';
import { subscribeGlobalEventChanges, loadGlobalEventState } from './eventPlanner.js?v=310';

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
  initRecipeLevelsModal();
  subscribeRecipeLevelChanges(() => {
    try { loadPlannedMealsFromStorage(); } catch (e) {}
    const activeTabEl = document.querySelector('.tab-content.active-tab');
    const activeTabId = activeTabEl ? activeTabEl.id : 'dashboard-tab';
    try {
      if (activeTabId === 'dashboard-tab') renderApp();
      else if (activeTabId === 'team-analysis-tab') reloadTeamStateAndRender();
      else if (activeTabId === 'team-optimizer-tab') renderTeamOptimizerTab();
      else if (activeTabId === 'meal-recipe-tab') renderMealRecipePlannerTab();
    } catch (e) {}
  });
  setupAddMonModal();
  initTagModal();
  initGlobalBuffControls();
  updateSyncStatusUI(serverSyncMeta);
  try { initCloudAuth(); } catch (e) { console.warn('Cloud auth init skipped:', e); }
  
  document.querySelectorAll('#account-switcher .toggle-btn').forEach(btn => {
    if (btn.dataset.account === currentAccount) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Tab clicks are handled via inline onclick="window.switchTab(...)" in index.html to avoid double invocation.

  try {
    if (typeof window.loadDashboardFilters === 'function') window.loadDashboardFilters(true);
    renderApp();
  } catch (e) {
    console.error("Dashboard render error:", e);
  }

  try {
    const savedTab = typeof localStorage !== 'undefined' ? localStorage.getItem('po_active_tab') : null;
    if (savedTab && savedTab !== 'dashboard-tab') {
      switchTab(savedTab);
    }
  } catch (e) {}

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
    let eventPushDebounceTimer = null;
    subscribeGlobalEventChanges((_cfg, _overrides, meta) => {
      const activeTabEl = document.querySelector('.tab-content.active-tab');
      const activeTabId = activeTabEl ? activeTabEl.id : 'dashboard-tab';
      try {
        if (activeTabId === 'dashboard-tab') {
          renderApp();
        } else if (activeTabId === 'evaluator-tab') {
          renderEvaluatorTab();
        } else if (activeTabId === 'comparison-tab') {
          reloadComparisonStateAndRender();
        } else if (activeTabId === 'team-analysis-tab') {
          reloadTeamStateAndRender();
        } else if (activeTabId === 'team-optimizer-tab') {
          renderTeamOptimizerTab();
        } else if (activeTabId === 'investment-seed-tab') {
          renderInvestmentSeedTab();
        } else if (activeTabId === 'meal-recipe-tab') {
          renderMealRecipePlannerTab();
        }
      } catch (e) {
        console.error('Active tab event recalculation error:', e);
      }
      // Never echo-push back to server immediately after a server pull
      if (meta && meta.reason === 'serverPull') return;
      if (eventPushDebounceTimer !== null) {
        clearTimeout(eventPushDebounceTimer);
      }
      eventPushDebounceTimer = setTimeout(() => {
        eventPushDebounceTimer = null;
        pushStateToServer();
      }, 250);
    });

    // Auto-pull latest server state (including Event Planner changes) when returning to an open tab
    let lastAutoPullTs = Date.now();
    const triggerBackgroundServerPull = async () => {
      if (document.hidden) return;
      if (!serverSyncMeta.connected) return;
      const now = Date.now();
      if ((now - lastAutoPullTs) < 15000) return;
      lastAutoPullTs = now;
      try {
        const prevEventRaw = localStorage.getItem('global_event_planner');
        const prevOverridesRaw = localStorage.getItem('global_event_tab_overrides');
        const ok = await pullStateFromServer();
        if (ok) {
          const nextEventRaw = localStorage.getItem('global_event_planner');
          const nextOverridesRaw = localStorage.getItem('global_event_tab_overrides');
          if ((nextEventRaw !== prevEventRaw || nextOverridesRaw !== prevOverridesRaw) && typeof window.reloadGlobalEventPlannerUI === 'function') {
            window.reloadGlobalEventPlannerUI();
          }
        }
      } catch (e) { /* ignore offline */ }
    };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) triggerBackgroundServerPull();
    });
    window.addEventListener('focus', () => {
      triggerBackgroundServerPull();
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

const dirtyAccountTabs = new Set();

function getActiveTabPanelId() {
  const activePanel = document.querySelector('.tab-content.active, .tab-panel.active');
  return activePanel ? activePanel.id : 'dashboard-tab';
}

function renderSingleTabForAccount(tabId) {
  dirtyAccountTabs.delete(tabId);
  try {
    if (tabId === 'dashboard-tab') {
      renderApp();
    } else if (tabId === 'team-analysis-tab') {
      reloadTeamStateAndRender();
    } else if (tabId === 'comparison-tab') {
      reloadComparisonStateAndRender();
    } else if (tabId === 'team-optimizer-tab') {
      renderTeamOptimizerTab();
    } else if (tabId === 'evaluator-tab') {
      renderEvaluatorTab();
    } else if (tabId === 'investment-seed-tab') {
      renderInvestmentSeedTab();
    } else if (tabId === 'meal-recipe-tab') {
      renderMealRecipePlannerTab();
    } else if (tabId === 'bag-tab' || tabId === 'candy-bag-tab') {
      renderCandyBagTab();
    } else if (tabId === 'pokedex-tab') {
      renderPokedexTab();
    } else {
      renderApp();
    }
  } catch (e) {
    console.error(`[AccountSwitch] Error rendering tab ${tabId}:`, e);
  }
}

function markAllOtherTabsDirty(activeTabId) {
  const allTabs = [
    'dashboard-tab', 'team-analysis-tab', 'comparison-tab', 'team-optimizer-tab',
    'evaluator-tab', 'investment-seed-tab', 'meal-recipe-tab', 'bag-tab', 'candy-bag-tab'
  ];
  allTabs.forEach(t => {
    if (t !== activeTabId) dirtyAccountTabs.add(t);
  });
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

  const activeId = getActiveTabPanelId();
  markAllOtherTabsDirty(activeId);
  renderSingleTabForAccount(activeId);
}

// Expose required functions for inline HTML attributes
window.switchAccount = async function(accountName) {
  // Instant visual feedback on toggle pills before async roster load
  document.querySelectorAll('#account-switcher .toggle-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.account === accountName);
  });
  setAccount(accountName);

  // Reload isolated data
  initInventoryState();
  await loadRoster();
  loadPlannedMealsFromStorage();
  loadGlobalEventState();
  renderHeaderEventButton();
  renderAllEventStatusBanners();
  syncAllCompactControls();

  // Render ONLY the currently active visible tab immediately; lazily refresh hidden tabs on visit
  const activeId = getActiveTabPanelId();
  markAllOtherTabsDirty(activeId);
  renderSingleTabForAccount(activeId);
};

function showSyncFeedback(text, isError = false) {
  const box = document.getElementById('sync-feedback-msg');
  if (box) {
    box.style.display = 'block';
    box.style.background = isError ? '#fef2f2' : '#ecfdf5';
    box.style.color = isError ? '#dc2626' : '#059669';
    box.style.border = `1px solid ${isError ? '#fecaca' : '#a7f3d0'}`;
    box.textContent = text;
  }
  if (typeof window.showAppToast === 'function') {
    window.showAppToast(text, isError ? 'error' : 'success');
  }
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
  const pullBtn = document.getElementById('sync-pull-btn');
  const pushBtn = document.getElementById('sync-push-btn');
  const activeBtn = mode === 'push' ? pushBtn : pullBtn;
  const origText = activeBtn ? activeBtn.textContent : '';
  if (activeBtn) {
    activeBtn.disabled = true;
    activeBtn.textContent = mode === 'push' ? 'Pushing...' : 'Pulling...';
  }
  try {
    if (mode === 'push') {
      const ok = await pushStateToServer();
      if (ok) {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        showSyncFeedback(`Pushed Main & F2P rosters, teams, and bonuses to local server (${timeStr})!`);
      } else {
        showSyncFeedback('Local Python server not reachable. Use Export/Copy Sync below!', true);
      }
    } else {
      const ok = await pullStateFromServer();
      if (ok) {
        await reloadAllTabsAfterStateSync();
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        showSyncFeedback(`Pulled latest rosters, teams, and island bonuses from server (${timeStr})!`);
      } else {
        showSyncFeedback('Local Python server not reachable. Use Import/Paste Sync below!', true);
      }
    }
  } finally {
    if (activeBtn) {
      activeBtn.disabled = false;
      activeBtn.textContent = origText;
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

window.switchTab = function(tabId) {
  const resolved = tabId === 'bag-tab' ? 'candy-bag-tab' : tabId;
  switchTab(tabId);
  if (dirtyAccountTabs.has(tabId) || dirtyAccountTabs.has(resolved)) {
    dirtyAccountTabs.delete(tabId);
    dirtyAccountTabs.delete(resolved);
    if (resolved === 'team-analysis-tab') {
      reloadTeamStateAndRender();
    } else if (resolved === 'comparison-tab') {
      reloadComparisonStateAndRender();
    } else if (resolved === 'dashboard-tab') {
      renderApp();
    }
  }
};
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
