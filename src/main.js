// ============================================================================
// src/main.js
// Entry Point and Event Binding
// ============================================================================

import { initInventoryState, commitBagDraft, discardBagDraft, exportDataJSFile, loadRoster, globalData } from './state.js?v=6';
import { handleFileSelect, handleFactoryReset } from './excelParser.js?v=6';
import { runIngredientOptimizer, solveSelectedMeal, runRecipeRecommender, runAnchorOptimizer } from './optimizer.js?v=6';
import { 
  handleFilterChange, exportInfographic, clearFilters, toggleMainView, 
  switchTab, renderRecipeGrid, setupToggleGroup, updateSlotDisplay, 
  closeMonPickerModal, renderModalMonGrid, renderCandyBagTab,
  clearSlot, openMonPickerModal, renderApp, renderIngredientIconGrid, setupTableSortListeners,
  openAddMonModal, closeAddMonModal, handleSaveNewMon, handleClearRoster, setupIslandModal,
  setupMaxSkillToggle, setupMealModal, openIslandModal, closeIslandModal, openMealModal, closeMealModal
} from './ui.js?v=6';

function bindEvent(id, event, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(event, fn);
}

document.addEventListener('DOMContentLoaded', async () => {
  initInventoryState();
  await loadRoster();
  setupIslandModal();
  setupMaxSkillToggle();
  setupMealModal();
  renderApp();
  renderIngredientIconGrid();
  setupTableSortListeners();

  bindEvent('add-mon-btn', 'click', openAddMonModal);
  bindEvent('close-add-modal-btn', 'click', closeAddMonModal);
  bindEvent('save-new-mon-btn', 'click', handleSaveNewMon);
  bindEvent('clear-roster-btn', 'click', handleClearRoster);
  bindEvent('factory-reset-btn', 'click', handleFactoryReset);

  bindEvent('excel-upload', 'change', handleFileSelect);
  bindEvent('status-filter', 'change', handleFilterChange);
  bindEvent('export-btn', 'click', exportInfographic);
  bindEvent('clear-filters-btn', 'click', clearFilters);
  bindEvent('view-toggle-btn', 'click', toggleMainView);

  const tabBtns = document.querySelectorAll('.tab-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.target));
  });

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
});

// Expose required functions for inline HTML attributes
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
