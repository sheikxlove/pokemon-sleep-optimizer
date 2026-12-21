// ============================================================================
// src/recipeLevels_ui.js
// Dedicated Recipe Levels Manager Modal (Per-Account Lv. 1-70 Configuration)
// ============================================================================
import {
  getRecipeLevel,
  setRecipeLevel,
  setAllRecipeLevels,
  getRecipeEffectivePower,
  activeAccount,
  loadRecipeLevels,
  notifyRecipeLevelsChanged,
  getBasePotCapacity,
  setBasePotCapacity
} from './state.js?v=302';
import { slugify } from './excelParser.js?v=302';

let rlCategoryFilter = 'ALL';
let rlSearchQuery = '';
let rlSortBy = 'power-desc';
let rlDirtyNotifyTimer = null;
let rlHasPendingNotify = false;

function scheduleRecipeLevelsNotify() {
  rlHasPendingNotify = true;
  if (rlDirtyNotifyTimer) clearTimeout(rlDirtyNotifyTimer);
  rlDirtyNotifyTimer = setTimeout(() => {
    rlDirtyNotifyTimer = null;
    if (rlHasPendingNotify) {
      rlHasPendingNotify = false;
      notifyRecipeLevelsChanged();
    }
  }, 450);
}

function flushRecipeLevelsNotify() {
  if (rlDirtyNotifyTimer) {
    clearTimeout(rlDirtyNotifyTimer);
    rlDirtyNotifyTimer = null;
  }
  if (rlHasPendingNotify) {
    rlHasPendingNotify = false;
    notifyRecipeLevelsChanged();
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function openRecipeLevelsModal() {
  const modal = document.getElementById('recipe-levels-modal');
  if (!modal) return;
  loadRecipeLevels();
  modal.style.display = 'flex';
  renderRecipeLevelsModal();
}

export function closeRecipeLevelsModal() {
  const modal = document.getElementById('recipe-levels-modal');
  if (!modal) return;
  modal.style.display = 'none';
  flushRecipeLevelsNotify();
}

function syncRecipeModalPotUI() {
  const cur = getBasePotCapacity();
  const inp = document.getElementById('rl-pot-input');
  if (inp) inp.value = String(cur);
  document.querySelectorAll('#rl-pot-presets .rl-pot-preset-btn').forEach(b => {
    b.classList.toggle('active', parseInt(b.dataset.pot, 10) === cur);
  });
}

export function renderRecipeLevelsModal() {
  const listEl = document.getElementById('rl-modal-list');
  const acctBadge = document.getElementById('rl-account-badge');
  const statsEl = document.getElementById('rl-summary-stats');
  if (!listEl) return;

  if (acctBadge) {
    acctBadge.textContent = activeAccount === 'f2p' ? 'F2P Account' : 'Main Account';
  }
  syncRecipeModalPotUI();

  const allRecipes = (typeof window !== 'undefined' && Array.isArray(window.RECIPES_DATA))
    ? window.RECIPES_DATA
    : [];

  let filtered = allRecipes.filter(r => {
    if (rlCategoryFilter !== 'ALL' && (r.category || '').toLowerCase() !== rlCategoryFilter.toLowerCase()) {
      return false;
    }
    if (rlSearchQuery) {
      const q = rlSearchQuery.toLowerCase();
      const inName = (r.name || '').toLowerCase().includes(q);
      const inIng = Object.keys(r.ingredients || {}).some(k => k.toLowerCase().includes(q));
      if (!inName && !inIng) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (rlSortBy === 'level-desc') {
      return (getRecipeLevel(b.name) - getRecipeLevel(a.name)) || (getRecipeEffectivePower(b) - getRecipeEffectivePower(a));
    }
    if (rlSortBy === 'name-asc') {
      return (a.name || '').localeCompare(b.name || '');
    }
    if (rlSortBy === 'pot-desc') {
      return (b.potSize || 0) - (a.potSize || 0);
    }
    return getRecipeEffectivePower(b) - getRecipeEffectivePower(a);
  });

  if (statsEl) {
    const customCount = allRecipes.filter(r => getRecipeLevel(r.name) > 1).length;
    const avgLvl = allRecipes.length > 0
      ? (allRecipes.reduce((s, r) => s + getRecipeLevel(r.name), 0) / allRecipes.length).toFixed(1)
      : '1.0';
    statsEl.textContent = `${allRecipes.length} Official Recipes | ${customCount} Leveled (> Lv. 1) | Avg Lv. ${avgLvl}`;
  }

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="rl-empty-state">No recipes match "${escapeHtml(rlSearchQuery)}".</div>`;
    return;
  }

  listEl.innerHTML = filtered.map(r => {
    const lvl = getRecipeLevel(r.name);
    const power = getRecipeEffectivePower(r);
    const baseP = Number(r.basePower || 0);
    const maxP = Number(r.maxPower || 0);
    const bonusPct = baseP > 0 ? Math.round(((power / baseP) - 1) * 100) : 0;
    const safeName = escapeHtml(r.name);
    const ingHtml = Object.entries(r.ingredients || {})
      .map(([ingName, qty]) => `<span class="rl-ing-pill" title="${escapeHtml(ingName)} x${qty}"><img src="assets/ingredients/${slugify(ingName)}.png" alt="" onerror="this.style.display='none'" />${qty}</span>`)
      .join('');

    return `
      <div class="rl-dish-row" data-recipe="${safeName}">
        <img class="rl-dish-img" src="assets/dishes/${r.image || ''}" alt="${safeName}" onerror="this.onerror=null; this.src='assets/recipes/${slugify(r.name)}.png'" />
        <div class="rl-dish-info">
          <div class="rl-dish-title-row">
            <strong class="rl-dish-name">${safeName}</strong>
            <span class="rl-cat-badge cat-${(r.category || '').toLowerCase()}">${escapeHtml(r.category || '')}</span>
            <span class="rl-pot-badge inline-flex items-center gap-1"><img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-dock-icon" alt="Pot" />${r.potSize || 0}</span>
          </div>
          <div class="rl-dish-sub-row">
            <div class="rl-ing-strip">${ingHtml}</div>
            <div class="rl-power-readout" data-power-for="${safeName}">
              <strong class="rl-power-val inline-flex items-center gap-1"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-dock-icon" alt="Str" />${power.toLocaleString()}</strong>
              <span class="rl-power-meta">${bonusPct > 0 ? `+${bonusPct}%` : 'Base'} &middot; Max ${maxP.toLocaleString()}</span>
            </div>
          </div>
        </div>
        <div class="rl-level-ctrl">
          <button type="button" class="rl-step-btn rl-step-jump" data-step="-5" data-recipe="${safeName}" title="Decrease by 5">-5</button>
          <button type="button" class="rl-step-btn" data-step="-1" data-recipe="${safeName}" aria-label="Decrease level">-</button>
          <input type="number" class="rl-level-input" min="1" max="70" value="${lvl}" data-recipe="${safeName}" aria-label="Recipe level for ${safeName}" />
          <button type="button" class="rl-step-btn" data-step="1" data-recipe="${safeName}" aria-label="Increase level">+</button>
          <button type="button" class="rl-step-btn rl-step-jump" data-step="5" data-recipe="${safeName}" title="Increase by 5">+5</button>
          <button type="button" class="rl-step-btn rl-step-max" data-set-lvl="70" data-recipe="${safeName}" title="Set to Max Lv. 70">70</button>
        </div>
      </div>
    `;
  }).join('');
}

function updateSingleRowPowerUI(recipeName, newLvl) {
  const allRecipes = (typeof window !== 'undefined' && Array.isArray(window.RECIPES_DATA)) ? window.RECIPES_DATA : [];
  const r = allRecipes.find(x => x.name === recipeName);
  if (!r) return;
  const power = getRecipeEffectivePower(r);
  const baseP = Number(r.basePower || 0);
  const maxP = Number(r.maxPower || 0);
  const bonusPct = baseP > 0 ? Math.round(((power / baseP) - 1) * 100) : 0;

  const listEl = document.getElementById('rl-modal-list');
  if (!listEl) return;
  const rows = listEl.querySelectorAll('.rl-dish-row');
  for (const row of rows) {
    if (row.dataset.recipe === recipeName) {
      const inp = row.querySelector('.rl-level-input');
      if (inp && Number(inp.value) !== newLvl) inp.value = newLvl;
      const valEl = row.querySelector('.rl-power-val');
      const metaEl = row.querySelector('.rl-power-meta');
      if (valEl) valEl.innerHTML = `<img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-dock-icon" alt="Str" />${power.toLocaleString()}`;
      if (metaEl) metaEl.textContent = `${bonusPct > 0 ? `+${bonusPct}%` : 'Base'} · Max ${maxP.toLocaleString()}`;
      break;
    }
  }
}

export function initRecipeLevelsModal() {
  const modal = document.getElementById('recipe-levels-modal');
  const openBtn = document.getElementById('open-recipe-levels-btn');
  const closeBtn = document.getElementById('close-recipe-levels-modal');
  const searchInp = document.getElementById('rl-search-input');
  const sortPills = document.getElementById('rl-sort-pills');
  const listEl = document.getElementById('rl-modal-list');

  if (openBtn) {
    openBtn.addEventListener('click', openRecipeLevelsModal);
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', closeRecipeLevelsModal);
  }
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeRecipeLevelsModal();
    });
  }

  document.querySelectorAll('#recipe-levels-modal .rl-cat-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      rlCategoryFilter = btn.dataset.cat || 'ALL';
      document.querySelectorAll('#recipe-levels-modal .rl-cat-tab').forEach(b => b.classList.toggle('active', b === btn));
      renderRecipeLevelsModal();
    });
  });

  if (searchInp) {
    searchInp.addEventListener('input', (e) => {
      rlSearchQuery = (e.target.value || '').trim();
      renderRecipeLevelsModal();
    });
  }

  if (sortPills) {
    sortPills.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-sort]');
      if (!btn) return;
      rlSortBy = btn.dataset.sort || 'power-desc';
      sortPills.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
      renderRecipeLevelsModal();
    });
  }

  document.querySelectorAll('#recipe-levels-modal .rl-bulk-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetLvl = parseInt(btn.dataset.lvl, 10) || 1;
      setAllRecipeLevels(targetLvl);
      renderRecipeLevelsModal();
    });
  });

  if (listEl) {
    listEl.addEventListener('click', (e) => {
      const stepBtn = e.target.closest('.rl-step-btn');
      if (!stepBtn) return;
      const rName = stepBtn.dataset.recipe;
      const next = stepBtn.dataset.setLvl
        ? parseInt(stepBtn.dataset.setLvl, 10)
        : Math.max(1, Math.min(70, getRecipeLevel(rName) + (parseInt(stepBtn.dataset.step, 10) || 0)));
      setRecipeLevel(rName, next, true);
      updateSingleRowPowerUI(rName, next);
      scheduleRecipeLevelsNotify();
    });

    listEl.addEventListener('focusin', (e) => {
      const inp = e.target.closest('.rl-level-input');
      if (inp) inp.select();
    });

    listEl.addEventListener('input', (e) => {
      const inp = e.target.closest('.rl-level-input');
      if (!inp) return;
      const raw = inp.value.trim();
      if (raw === '') return;
      const parsed = Math.max(1, Math.min(70, Math.round(Number(raw) || 1)));
      const rName = inp.dataset.recipe;
      setRecipeLevel(rName, parsed, true);
      const allRecipes = (typeof window !== 'undefined' && Array.isArray(window.RECIPES_DATA)) ? window.RECIPES_DATA : [];
      const r = allRecipes.find(x => x.name === rName);
      if (r) {
        const power = getRecipeEffectivePower(r);
        const baseP = Number(r.basePower || 0);
        const maxP = Number(r.maxPower || 0);
        const bonusPct = baseP > 0 ? Math.round(((power / baseP) - 1) * 100) : 0;
        const row = inp.closest('.rl-dish-row');
        const valEl = row?.querySelector('.rl-power-val');
        const metaEl = row?.querySelector('.rl-power-meta');
        if (valEl) valEl.innerHTML = `<img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-dock-icon" alt="Str" />${power.toLocaleString()}`;
        if (metaEl) metaEl.textContent = `${bonusPct > 0 ? `+${bonusPct}%` : 'Base'} · Max ${maxP.toLocaleString()}`;
      }
      scheduleRecipeLevelsNotify();
    });

    listEl.addEventListener('change', (e) => {
      const inp = e.target.closest('.rl-level-input');
      if (!inp) return;
      const rName = inp.dataset.recipe;
      const next = Math.max(1, Math.min(70, Math.round(Number(inp.value) || 1)));
      inp.value = next;
      setRecipeLevel(rName, next, true);
      updateSingleRowPowerUI(rName, next);
      scheduleRecipeLevelsNotify();
    });
  }

  // Global Base Cooking Pot Controls (21–87)
  const applyPotVal = (val) => {
    setBasePotCapacity(val);
    syncRecipeModalPotUI();
    scheduleRecipeLevelsNotify();
  };
  document.getElementById('rl-pot-minus')?.addEventListener('click', () => applyPotVal(getBasePotCapacity() - 3));
  document.getElementById('rl-pot-plus')?.addEventListener('click', () => applyPotVal(getBasePotCapacity() + 3));
  document.getElementById('rl-pot-input')?.addEventListener('change', (e) => applyPotVal(e.target.value));
  document.querySelectorAll('#rl-pot-presets .rl-pot-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => applyPotVal(btn.dataset.pot));
  });

  if (typeof window !== 'undefined') {
    window.openRecipeLevelsModal = openRecipeLevelsModal;
    window.closeRecipeLevelsModal = closeRecipeLevelsModal;
  }
}
