// ============================================================================
// src/main.js
// Entry Point and Event Binding
// ============================================================================

import { initInventoryState, commitBagDraft, discardBagDraft, exportDataJSFile, loadRoster, globalData, setAccount } from './state.js?v=6';
import { handleFileSelect } from './excelParser.js?v=6';
import { runIngredientOptimizer, solveSelectedMeal, runRecipeRecommender, runAnchorOptimizer } from './optimizer.js?v=6';
import { 
  handleFilterChange, exportInfographic, clearFilters, toggleMainView, 
  switchTab, renderRecipeGrid, setupToggleGroup, updateSlotDisplay, 
  closeMonPickerModal, renderModalMonGrid, renderCandyBagTab,
  clearSlot, openMonPickerModal, renderApp, renderIngredientIconGrid, setupTableSortListeners,
  openAddMonModal, closeAddMonModal, handleSaveNewMon, handleClearRoster, setupIslandModal,
  setupMaxSkillToggle, setupMealModal, openIslandModal, closeIslandModal, openMealModal, closeMealModal
} from './ui.js?v=6';
import { setupSeedOptimizerListeners } from './seedOptimizer.js?v=6';
import { initEvaluatorForm } from './evaluator_ui.js?v=6';
import { initTeamAnalysisTab } from './teamAnalysis_ui.js?v=6';

function bindEvent(id, event, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(event, fn);
}

async function initApp() {
  initInventoryState();
  await loadRoster();
  setupIslandModal();
  setupMaxSkillToggle();
  setupMealModal();
  
  const currentAccount = localStorage.getItem('active_account') || 'main';
  document.querySelectorAll('#account-switcher .toggle-btn').forEach(btn => {
    if (btn.dataset.account === currentAccount) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  const tabBtns = document.querySelectorAll('.tab-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.target));
  });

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
    setupSeedOptimizerListeners();
  } catch (e) {
    console.error("Seed Optimizer error:", e);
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

  if (typeof window.RECIPES_DATA !== 'undefined') {
    renderRecipeGrid();
  }

  renderCandyBagTab();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

// Expose required functions for inline HTML attributes
window.switchAccount = async function(accountName) {
  setAccount(accountName);
  
  // Update UI toggles
  document.querySelectorAll('#account-switcher .toggle-btn').forEach(btn => {
    if (btn.dataset.account === accountName) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Reload isolated data
  initInventoryState();
  await loadRoster();
  
  // Rerender app state
  renderApp();
  renderCandyBagTab();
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
