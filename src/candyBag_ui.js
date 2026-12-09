// ============================================================================
// src/candyBag_ui.js
// Modern Compact UI for Pokémon Candies & Item Inventory Bag
// Snapshot Delta Tracking, Embedded Analytics Chart & Multi-Mode View
// ============================================================================

import {
  activeAccount,
  getAccountKey,
  draftCandyList,
  baselineCandyList,
  draftItemInventory,
  baselineItemInventory,
  isDraftDirty,
  updateCandyCountDraft,
  updateItemCountDraft,
  commitBagDraft,
  discardBagDraft,
  exportDataJSFile,
  getCandyDelta,
  getItemDelta,
  getSessionDeltaCount,
  getDirtyEditsCount,
  getActiveSnapshot,
  getComparisonSnapshot,
  setActiveSnapshotId,
  setComparisonSnapshotId,
  createNewSnapshot,
  candySnapshotStore,
  getFamilyIdFromSpecies,
  globalData
} from './state.js?v=146';
import { getCurrentRoster, SPRITE_CACHE_V } from './excelParser.js?v=146';
import { renderIcon } from './icons.js?v=146';

// Component Local UI State
let activeFilter = 'all'; // 'all' (default) | 'in_box' | 'changed' | 'non_zero'
let searchQuery = '';
let activeSort = 'count-desc'; // 'count-desc' (default) | 'count-asc' | 'delta-desc' | 'dex-asc' | 'dex-desc' | 'name-asc' | 'name-desc'
let activeDensity = 'cards'; // 'cards' (default) | 'table'
let chartMode = 'top12'; // 'top12' (default) | 'changes'
let isChartCollapsed = false;
let isReservesCollapsed = false;
let reservesShowAll = false;

export function getBoxFamilyIds() {
  const set = new Set();

  const addMonFamily = (mon) => {
    if (!mon) return;
    const rawSpecies = mon.Pokemon || mon.pokemon || mon.species || mon.Name || mon.name || '';
    if (!rawSpecies) return;

    // 1. Direct resolved family
    const famId = getFamilyIdFromSpecies(rawSpecies);
    if (famId) {
      set.add(famId);
      set.add(famId.replace(/_family$/, ''));
    }

    // 2. Direct slug
    const directSlug = rawSpecies.toLowerCase().replace(/[^a-z0-9]/g, '');
    set.add(directSlug);

    // 3. Cleaned slug (without parentheticals like (Shiny), (Alolan), (Paldean), (Amped), etc.)
    const cleanSpecies = rawSpecies.replace(/\s*\([^)]*\)/g, '').trim();
    if (cleanSpecies) {
      const cleanFamId = getFamilyIdFromSpecies(cleanSpecies);
      if (cleanFamId) {
        set.add(cleanFamId);
        set.add(cleanFamId.replace(/_family$/, ''));
      }
      const cleanSlug = cleanSpecies.toLowerCase().replace(/[^a-z0-9]/g, '');
      set.add(cleanSlug);
    }
  };

  // Check active account roster only (never bleed across Main and F2P accounts)
  const roster = (typeof getCurrentRoster === 'function' ? getCurrentRoster() : []) || [];
  if (roster.length > 0) {
    roster.forEach(addMonFamily);
  } else if (Array.isArray(globalData) && globalData.length > 0) {
    globalData.forEach(addMonFamily);
  } else {
    try {
      const raw = localStorage.getItem(getAccountKey('pkmn_sleep_roster'));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) parsed.forEach(addMonFamily);
      }
    } catch (e) {}
  }

  return set;
}

export function calculateWildcardTotalCandies(itemsObj) {
  let total = 0;
  const handy = itemsObj?.handy_candies || {};
  total += (handy.handy_candy_s?.count || 0) * (handy.handy_candy_s?.yieldPerItem || 3);
  total += (handy.handy_candy_m?.count || 0) * (handy.handy_candy_m?.yieldPerItem || 20);
  total += (handy.handy_candy_l?.count || 0) * (handy.handy_candy_l?.yieldPerItem || 100);

  const types = itemsObj?.type_candies || {};
  Object.keys(types).forEach(typeKey => {
    const tData = types[typeKey] || {};
    total += (tData.s || 0) * 4 + (tData.m || 0) * 25;
  });
  return total;
}

export function updateDraftStatusBanner() {
  const banner = document.getElementById('bag-status-banner');
  if (!banner) return;
  const dirtyCount = getDirtyEditsCount();
  const activeSnap = getActiveSnapshot();
  if (dirtyCount > 0) {
    banner.textContent = `Unsaved Edits (${dirtyCount} change${dirtyCount === 1 ? '' : 's'})`;
    banner.className = "bag-status-dirty";
  } else {
    banner.textContent = `Inventory is Saved (${activeSnap?.displayDate || 'Current'})`;
    banner.className = "bag-status-clean";
  }
}

export function isItemInBox(item, boxFamilyIds) {
  if (!item || !boxFamilyIds) return false;
  const famId = item.familyId || '';
  const cleanFam = famId.replace(/_family$/, '');
  const specSlug = (item.species || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const itemFam = item.species ? getFamilyIdFromSpecies(item.species) : '';
  const itemFamClean = itemFam.replace(/_family$/, '');
  return boxFamilyIds.has(famId) ||
         boxFamilyIds.has(cleanFam) ||
         boxFamilyIds.has(specSlug) ||
         (itemFam && (boxFamilyIds.has(itemFam) || boxFamilyIds.has(itemFamClean)));
}

export function renderCandyBagTab() {
  const bagTab = document.getElementById('bag-tab');
  if (!bagTab) return;

  const boxFamilyIds = getBoxFamilyIds();
  const totalWildcardCandies = calculateWildcardTotalCandies(draftItemInventory);
  const deltaCount = getSessionDeltaCount();
  const dirtyCount = getDirtyEditsCount();

  const activeSnap = getActiveSnapshot() || { id: 'entry_2', displayDate: 'Nov 6, 2026', label: 'Latest Update' };
  const compSnap = getComparisonSnapshot() || { id: 'entry_1', displayDate: 'Aug 1, 2026', label: 'Baseline' };
  const snapshots = candySnapshotStore?.snapshots || [compSnap, activeSnap];

  // Prepare counts for filter pills
  const inBoxCount = draftCandyList.filter(item => isItemInBox(item, boxFamilyIds)).length;
  const changedCount = draftCandyList.filter(item => getCandyDelta(item.familyId) !== 0).length;
  const nonZeroCount = draftCandyList.filter(item => item.count > 0).length;
  const allCount = draftCandyList.length;

  // Filter display list
  let displayList = [...draftCandyList];

  // Apply quick filter pill
  if (activeFilter === 'in_box' && boxFamilyIds.size > 0) {
    displayList = displayList.filter(item => isItemInBox(item, boxFamilyIds));
  } else if (activeFilter === 'changed') {
    displayList = displayList.filter(item => getCandyDelta(item.familyId) !== 0);
  } else if (activeFilter === 'non_zero') {
    displayList = displayList.filter(item => item.count > 0);
  }

  // Apply search query
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    displayList = displayList.filter(item => {
      const dexStr = String(item.dex).padStart(3, '0');
      const text = `#${dexStr} ${item.species} ${item.familyId}`.toLowerCase();
      return text.includes(q);
    });
  }

  // Apply sort
  displayList.sort((a, b) => {
    if (activeSort === 'count-desc') {
      return (b.count - a.count) || (a.dex - b.dex);
    }
    if (activeSort === 'count-asc') {
      return (a.count - b.count) || (a.dex - b.dex);
    }
    if (activeSort === 'delta-desc') {
      const deltaA = Math.abs(getCandyDelta(a.familyId));
      const deltaB = Math.abs(getCandyDelta(b.familyId));
      return (deltaB - deltaA) || (b.count - a.count);
    }
    if (activeSort === 'dex-asc') {
      return a.dex - b.dex;
    }
    if (activeSort === 'dex-desc') {
      return b.dex - a.dex;
    }
    if (activeSort === 'name-asc') {
      return a.species.localeCompare(b.species);
    }
    if (activeSort === 'name-desc') {
      return b.species.localeCompare(a.species);
    }
    return 0;
  });

  const totalSpeciesCandies = draftCandyList.reduce((acc, item) => acc + (Number(item.count) || 0), 0);
  const accountLabel = (activeAccount || 'main').toUpperCase();

  // Render Full HTML Component
  bagTab.innerHTML = `
    <section class="bag-section">
      <!-- 1. COMPACT ACTION HEADER -->
      <div class="bag-action-bar">
        <div class="bag-header-left">
          <h2 class="bag-title">Pokémon Candies &amp; Item Bag</h2>
          <span class="bag-subtitle">Snapshot History: <strong>${activeSnap.displayDate}</strong> vs. <strong>${compSnap.displayDate}</strong> • ${allCount} Families</span>
        </div>
        <div class="bag-header-actions">
          <button id="bag-save-btn" class="primary-btn bag-action-btn" title="Commit snapshot & save changes">Save Changes</button>
          <button id="bag-discard-btn" class="secondary-btn bag-action-btn" title="Revert unsaved edits">Discard Edits</button>
          <button id="bag-new-snapshot-btn" class="secondary-btn bag-action-btn" title="Create a new dated snapshot">New Snapshot</button>
          <button id="bag-export-btn" class="secondary-btn bag-action-btn" title="Download updated candies.js">Export JS Data</button>
          <button id="bag-reset-all-btn" class="secondary-btn bag-action-btn" style="border-color:#fca5a5;color:#dc2626;background:#fef2f2;font-weight:700;" title="Reset all Species, Handy, and Type Candies to 0 (Double Confirmation)">Reset All Candies to 0</button>
          <span id="bag-status-banner" class="${dirtyCount > 0 ? 'bag-status-dirty' : 'bag-status-clean'}">
            ${dirtyCount > 0 ? `Unsaved Edits (${dirtyCount} change${dirtyCount === 1 ? '' : 's'})` : `Inventory is Saved (${activeSnap.displayDate})`}
          </span>
        </div>
      </div>

      <!-- 2. SNAPSHOT COMPARATOR STRIP -->
      <div class="bag-snapshot-bar">
        <div class="bag-snapshot-controls">
          <span class="bag-snapshot-lead">Snapshot History:</span>
          <div class="bag-snapshot-select-group">
            <label for="bag-active-snapshot-select">Active:</label>
            <select id="bag-active-snapshot-select" class="bag-snapshot-select" title="Active snapshot to view and edit">
              ${snapshots.map(s => `
                <option value="${s.id}" ${s.id === activeSnap.id ? 'selected' : ''}>
                  ${s.displayDate} — ${s.label}
                </option>
              `).join('')}
            </select>
          </div>
          <span class="bag-snapshot-divider">vs. </span>
          <div class="bag-snapshot-select-group">
            <label for="bag-comparison-snapshot-select">Baseline:</label>
            <select id="bag-comparison-snapshot-select" class="bag-snapshot-select" title="Baseline snapshot for computing deltas">
              ${snapshots.map(s => `
                <option value="${s.id}" ${s.id === compSnap.id ? 'selected' : ''}>
                  ${s.displayDate} — ${s.label}
                </option>
              `).join('')}
            </select>
          </div>
          <span class="bag-snapshot-summary-pill">
            ${deltaCount} Delta${deltaCount === 1 ? '' : 's'} (${activeSnap.displayDate} vs. ${compSnap.displayDate})
          </span>
        </div>
      </div>

      <!-- 3. WILDCARD & TYPE CANDY RESERVES STRIP -->
      <div class="bag-reserves-container">
        <div class="bag-section-subhead">
          <div class="bag-subhead-left">
            <span class="bag-subhead-title">Wildcard &amp; Type Candy Reserves</span>
            <span class="bag-wildcard-total-badge">Total Wildcard Pool: <strong>${totalWildcardCandies.toLocaleString()}</strong> Candies</span>
          </div>
          <div class="bag-subhead-right">
            <button id="bag-toggle-reserves-filter-btn" class="bag-mini-btn" title="Toggle active reserves vs all 18 types">
              ${reservesShowAll ? 'Active Only' : 'All 18 Types'}
            </button>
            <button id="bag-collapse-reserves-btn" class="bag-mini-btn" title="Collapse or expand reserves">
              ${isReservesCollapsed ? 'Show Reserves' : 'Collapse'}
            </button>
          </div>
        </div>

        <div id="bag-reserves-ribbon" class="bag-reserves-ribbon" style="display: ${isReservesCollapsed ? 'none' : 'flex'};">
          ${renderReservesPills(draftItemInventory, baselineItemInventory, reservesShowAll)}
        </div>
      </div>

      <!-- 4. EMBEDDED ANALYTICS CHART -->
      <div class="bag-chart-container">
        <div class="bag-chart-header">
          <div class="bag-chart-title-wrap">
            <span class="bag-subhead-title" style="display:inline-flex;align-items:center;gap:5px;">${renderIcon('barChart', { size: 15, className: 'w-4 h-4 icon-sky' })} Inventory Analytics</span>
            <div class="bag-chart-mode-pills">
              <button class="bag-chart-pill ${chartMode === 'top12' ? 'active' : ''}" data-mode="top12">${renderIcon('barChart', { size: 13, className: 'w-3.5 h-3.5 icon-sky' })} Top 12 Candy Reserves</button>
              <button class="bag-chart-pill ${chartMode === 'changes' ? 'active' : ''}" data-mode="changes">
                Changes: ${activeSnap.displayDate} vs. ${compSnap.displayDate} (${deltaCount})
              </button>
            </div>
          </div>
          <button id="bag-chart-toggle-btn" class="bag-mini-btn" title="Collapse or expand analytics chart">
            ${isChartCollapsed ? 'Show Chart' : 'Hide Chart'}
          </button>
        </div>
        <div id="bag-chart-body" class="bag-chart-body" style="display: ${isChartCollapsed ? 'none' : 'block'};">
          ${renderAnalyticsChartBody(chartMode)}
        </div>
      </div>

      <!-- 4. SPECIES CANDIES SECTION -->
      <div class="bag-candies-section">
        <!-- TOOLBAR: SEARCH + PILLS + SORT + DENSITY -->
        <div class="bag-toolbar">
          <div class="bag-search-box">
            <input type="text" id="bag-candy-search" placeholder="Search species or Dex #..." value="${escapeHtml(searchQuery)}" />
            ${searchQuery ? `<button id="bag-search-clear" class="bag-search-clear-btn" title="Clear search">&times;</button>` : ''}
          </div>

          <div class="bag-filter-pills">
            <button class="bag-filter-pill ${activeFilter === 'in_box' ? 'active' : ''}" data-filter="in_box">
              In My Box <span class="bag-pill-badge">${inBoxCount}</span>
            </button>
            <button class="bag-filter-pill ${activeFilter === 'changed' ? 'active' : ''}" data-filter="changed">
              Changed <span class="bag-pill-badge ${changedCount > 0 ? 'highlight' : ''}">${changedCount}</span>
            </button>
            <button class="bag-filter-pill ${activeFilter === 'non_zero' ? 'active' : ''}" data-filter="non_zero">
              Non-Zero <span class="bag-pill-badge">${nonZeroCount}</span>
            </button>
            <button class="bag-filter-pill ${activeFilter === 'all' ? 'active' : ''}" data-filter="all">
              All Species <span class="bag-pill-badge">${allCount}</span>
            </button>
          </div>

          <div class="bag-sort-density-wrap">
            <div id="bag-sort-pills" class="toggle-group mini-toggles">
              <button type="button" class="toggle-btn ${activeSort === 'count-desc' ? 'active' : ''}" data-sort="count-desc" title="Candies (High to Low)">Candies &darr;</button>
              <button type="button" class="toggle-btn ${activeSort === 'count-asc' ? 'active' : ''}" data-sort="count-asc" title="Candies (Low to High)">Candies &uarr;</button>
              <button type="button" class="toggle-btn ${activeSort === 'delta-desc' ? 'active' : ''}" data-sort="delta-desc" title="Largest Change (+/-)">Delta</button>
              <button type="button" class="toggle-btn ${activeSort === 'dex-asc' ? 'active' : ''}" data-sort="dex-asc" title="Dex # (1 to 999)">Dex #</button>
              <button type="button" class="toggle-btn ${activeSort === 'name-asc' ? 'active' : ''}" data-sort="name-asc" title="Name (A to Z)">A&ndash;Z</button>
            </div>

            <div class="bag-density-toggle">
              <button class="bag-density-btn ${activeDensity === 'cards' ? 'active' : ''}" data-density="cards" title="Compact Cards View" style="display:inline-flex;align-items:center;gap:4px;">${renderIcon('package', { size: 13 })} Cards</button>
              <button class="bag-density-btn ${activeDensity === 'table' ? 'active' : ''}" data-density="table" title="Table Ledger View">Ledger</button>
            </div>
          </div>
        </div>

        <!-- MAIN SPECIES CONTAINER (CARDS OR TABLE LEDGER) -->
        ${displayList.length === 0 ? `
          <div class="bag-empty-state">
            <p><strong>No Pokémon found</strong> matching the current filter or search query.</p>
            <button id="bag-reset-filters-btn" class="secondary-btn" style="margin-top:8px;">Reset Filters</button>
          </div>
        ` : activeDensity === 'cards' ? `
          <div id="bag-candies-grid" class="bag-candies-grid">
            ${displayList.map(item => renderSpeciesCard(item)).join('')}
          </div>
        ` : `
          <div id="bag-candies-ledger-wrap" class="bag-candies-ledger-wrap">
            <table class="bag-candies-ledger-table">
              <thead>
                <tr>
                  <th style="width: 60px;">Dex #</th>
                  <th style="width: 50px;">Sprite</th>
                  <th>Family / Species</th>
                  <th style="width: 100px; text-align: center;">Baseline (${compSnap.displayDate})</th>
                  <th style="width: 120px; text-align: center;">Current (${activeSnap.displayDate})</th>
                  <th style="width: 90px; text-align: center;">Delta (Δ)</th>
                  <th style="width: 220px; text-align: right;">Quick Adjust</th>
                </tr>
              </thead>
              <tbody>
                ${displayList.map(item => renderLedgerRow(item)).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>

      <!-- DOUBLE SECURITY CONFIRMATION MODAL FOR RESET ALL CANDIES TO 0 -->
      <div id="bag-double-reset-modal" style="display:none;position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,0.68);backdrop-filter:blur(4px);align-items:center;justify-content:center;padding:16px;">
        <div style="background:#ffffff;border-radius:16px;max-width:480px;width:100%;padding:22px 24px;box-shadow:0 24px 48px rgba(15,23,42,0.28);border:1px solid #fecaca;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
            <div style="display:flex;align-items:center;gap:8px;color:#dc2626;font-weight:800;font-size:1.05rem;">
              ${renderIcon('alertTriangle', { size: 20, className: 'icon-rose' })}
              <span>Reset All Candies to 0 (${accountLabel} Account)</span>
            </div>
            <button type="button" id="bag-reset-modal-close-x" style="border:none;background:transparent;font-size:1.4rem;line-height:1;color:#64748b;cursor:pointer;">&times;</button>
          </div>

          <!-- STEP 1: WARNING ACKNOWLEDGMENT -->
          <div id="bag-reset-step-1">
            <p style="font-size:0.88rem;color:#334155;line-height:1.5;margin:0 0 12px 0;">
              <strong>Security Check 1 of 2:</strong> This action will zero out all <strong>${allCount} Species Candy families</strong> (${totalSpeciesCandies.toLocaleString()} candies), all <strong>Handy Candies (S/M/L)</strong>, and all <strong>18 Type Candies (S/M)</strong> (${totalWildcardCandies.toLocaleString()} wildcard candies) for your active <strong>${accountLabel}</strong> account so you can enter your own inventory from scratch.
            </p>
            <div style="background:#fff1f2;border:1px solid #fecdd3;border-radius:10px;padding:10px 12px;font-size:0.8rem;color:#9f1239;margin-bottom:16px;">
              Tip: If you want a backup before resetting, click <strong>Export JS Data</strong> or <strong>New Snapshot</strong> first.
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;">
              <button type="button" id="bag-reset-cancel-btn-1" class="secondary-btn" style="padding:8px 14px;">Cancel</button>
              <button type="button" id="bag-reset-step1-next-btn" class="primary-btn" style="background:#dc2626;border-color:#dc2626;padding:8px 14px;font-weight:700;">Continue to Final Confirmation</button>
            </div>
          </div>

          <!-- STEP 2: TYPE 'RESET' VERIFICATION -->
          <div id="bag-reset-step-2" style="display:none;">
            <p style="font-size:0.88rem;color:#334155;line-height:1.5;margin:0 0 10px 0;">
              <strong>Security Check 2 of 2:</strong> Type <code style="background:#fee2e2;color:#b91c1c;padding:2px 6px;border-radius:4px;font-weight:800;">RESET</code> in all caps below to confirm zeroing all candy counts for the <strong>${accountLabel}</strong> account:
            </p>
            <input type="text" id="bag-reset-confirm-input" placeholder="Type RESET to confirm" autocomplete="off" style="width:100%;box-sizing:border-box;padding:10px 12px;border:2px solid #fca5a5;border-radius:10px;font-size:0.95rem;font-weight:800;letter-spacing:0.06em;margin-bottom:16px;outline:none;" />
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <button type="button" id="bag-reset-back-btn" class="secondary-btn" style="padding:8px 12px;">Back</button>
              <div style="display:flex;gap:10px;">
                <button type="button" id="bag-reset-cancel-btn-2" class="secondary-btn" style="padding:8px 14px;">Cancel</button>
                <button type="button" id="bag-reset-confirm-submit-btn" class="primary-btn" disabled style="background:#dc2626;border-color:#dc2626;padding:8px 16px;font-weight:800;opacity:0.45;cursor:not-allowed;">Confirm Reset All to 0</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  // Attach All Event Listeners
  attachBagEventListeners(bagTab);
}

// ----------------------------------------------------------------------------
// Sub-renderers
// ----------------------------------------------------------------------------

function renderReservesPills(draftItems, baselineItems, showAll) {
  const handy = draftItems?.handy_candies || {};
  const types = draftItems?.type_candies || {};
  const baseHandy = baselineItems?.handy_candies || {};
  const baseTypes = baselineItems?.type_candies || {};

  const pills = [];

  // 1. Handy Candy S, M, L
  const handyConfigs = [
    { key: 'handy_candy_s', label: 'Handy S', icon: 'assets/items/handy_candy_s.png', yield: 3 },
    { key: 'handy_candy_m', label: 'Handy M', icon: 'assets/items/handy_candy_m.png', yield: 20 },
    { key: 'handy_candy_l', label: 'Handy L', icon: 'assets/items/handy_candy_l.png', yield: 100 }
  ];

  handyConfigs.forEach(cfg => {
    const curObj = handy[cfg.key] || { count: 0 };
    const baseObj = baseHandy[cfg.key] || { count: 0 };
    const curCount = curObj.count || 0;
    const baseCount = baseObj.count || 0;
    const delta = curCount - baseCount;
    const totalYield = curCount * cfg.yield;

    pills.push(`
      <div class="bag-reserve-pill">
        <img src="${cfg.icon}" class="bag-reserve-icon" alt="${cfg.label}" />
        <span class="bag-reserve-name">${cfg.label}</span>
        <div class="bag-reserve-stepper">
          <button class="bag-btn-mini-step" data-cat="handy" data-item="${cfg.key}" data-sub="count" data-delta="-1">-1</button>
          <input type="number" class="bag-reserve-input" data-cat="handy" data-item="${cfg.key}" data-sub="count" value="${curCount}" />
          <button class="bag-btn-mini-step" data-cat="handy" data-item="${cfg.key}" data-sub="count" data-delta="1">+1</button>
        </div>
        <span class="bag-reserve-yield">(${totalYield.toLocaleString()})</span>
        ${delta !== 0 ? `<span class="bag-delta-badge ${delta > 0 ? 'pos' : 'neg'}">${delta > 0 ? `+${delta}` : delta}</span>` : ''}
      </div>
    `);
  });

  // 2. Type Candies (18 types)
  const allTypeKeys = [
    'normal', 'fire', 'water', 'electric', 'grass', 'ice',
    'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
    'rock', 'ghost', 'dragon', 'steel', 'dark', 'fairy'
  ];

  allTypeKeys.forEach(tKey => {
    const curData = types[tKey] || { s: 0, m: 0, totalCandies: 0 };
    const baseData = baseTypes[tKey] || { s: 0, m: 0 };
    const curS = curData.s || 0;
    const curM = curData.m || 0;
    const baseS = baseData.s || 0;
    const baseM = baseData.m || 0;
    const deltaS = curS - baseS;
    const deltaM = curM - baseM;
    const totalCandies = curS * 4 + curM * 25;
    const hasCandies = totalCandies > 0 || deltaS !== 0 || deltaM !== 0;

    if (!showAll && !hasCandies) return;

    const deltaCandyTotal = (deltaS * 4) + (deltaM * 25);
    const capitalized = tKey.charAt(0).toUpperCase() + tKey.slice(1);

    pills.push(`
      <div class="bag-reserve-pill type-pill">
        <img src="assets/items/${tKey}_candy.png" class="bag-reserve-icon" alt="${capitalized}" />
        <span class="bag-reserve-name">${capitalized}</span>
        <div class="bag-type-subinputs">
          <span class="bag-type-label">S:</span>
          <div class="bag-reserve-stepper mini">
            <button class="bag-btn-mini-step" data-cat="type" data-item="${tKey}" data-sub="s" data-delta="-1">-</button>
            <input type="number" class="bag-reserve-input mini" data-cat="type" data-item="${tKey}" data-sub="s" value="${curS}" />
            <button class="bag-btn-mini-step" data-cat="type" data-item="${tKey}" data-sub="s" data-delta="1">+</button>
          </div>
          <span class="bag-type-label">M:</span>
          <div class="bag-reserve-stepper mini">
            <button class="bag-btn-mini-step" data-cat="type" data-item="${tKey}" data-sub="m" data-delta="-1">-</button>
            <input type="number" class="bag-reserve-input mini" data-cat="type" data-item="${tKey}" data-sub="m" value="${curM}" />
            <button class="bag-btn-mini-step" data-cat="type" data-item="${tKey}" data-sub="m" data-delta="1">+</button>
          </div>
        </div>
        <span class="bag-reserve-yield">(${totalCandies.toLocaleString()})</span>
        ${deltaCandyTotal !== 0 ? `
          <span class="bag-delta-badge ${deltaCandyTotal > 0 ? 'pos' : 'neg'}">
            ${deltaCandyTotal > 0 ? `+${deltaCandyTotal}` : deltaCandyTotal}
          </span>
        ` : ''}
      </div>
    `);
  });

  return pills.join('');
}

function renderAnalyticsChartBody(mode) {
  if (mode === 'top12') {
    // Top 12 by count
    const sorted = [...draftCandyList].sort((a, b) => b.count - a.count).slice(0, 12);
    if (sorted.length === 0) {
      return `<div class="bag-chart-empty">No species candy data available.</div>`;
    }
    const maxVal = Math.max(...sorted.map(s => s.count), 1);

    // Render as a 2-column sleek bar chart
    return `
      <div class="bag-chart-grid-2col">
        ${sorted.map(item => {
          const pct = Math.min(100, Math.max(4, Math.round((item.count / maxVal) * 100)));
          const dexStr = String(item.dex).padStart(3, '0');
          return `
            <div class="bag-chart-row">
              <img src="assets/pokemon/${dexStr}.png?v=${SPRITE_CACHE_V}" class="bag-chart-mon-sprite" alt="${item.species}" onerror="this.src='assets/pokemon/025.png'" />
              <span class="bag-chart-row-name" title="${item.species}">${item.species}</span>
              <div class="bag-chart-bar-track">
                <div class="bag-chart-bar-fill top12" style="width: ${pct}%;"></div>
              </div>
              <span class="bag-chart-row-val">${item.count.toLocaleString()}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // Session Changes mode (Δ ≠ 0)
  const changes = [];

  // Check species
  draftCandyList.forEach(item => {
    const delta = getCandyDelta(item.familyId);
    if (delta !== 0) {
      changes.push({
        type: 'species',
        name: item.species,
        dex: item.dex,
        delta,
        count: item.count
      });
    }
  });

  // Check items (convert Handy Candies into candy equivalents: S=3, M=20, L=100)
  if (draftItemInventory?.handy_candies) {
    [
      { key: 'handy_candy_s', label: 'Handy Candy S', yieldMult: 3 },
      { key: 'handy_candy_m', label: 'Handy Candy M', yieldMult: 20 },
      { key: 'handy_candy_l', label: 'Handy Candy L', yieldMult: 100 }
    ].forEach(({ key, label, yieldMult }) => {
      const rawDelta = getItemDelta('handy', key);
      if (rawDelta !== 0) {
        const cur = draftItemInventory.handy_candies[key]?.count || 0;
        const mult = draftItemInventory.handy_candies[key]?.yieldPerItem || yieldMult;
        changes.push({
          type: 'item',
          name: label,
          icon: `assets/items/${key}.png`,
          delta: rawDelta * mult,
          count: cur * mult
        });
      }
    });
  }

  if (draftItemInventory?.type_candies) {
    Object.keys(draftItemInventory.type_candies).forEach(tKey => {
      const deltaS = getItemDelta('type', tKey, 's');
      const deltaM = getItemDelta('type', tKey, 'm');
      if (deltaS !== 0 || deltaM !== 0) {
        const totalDeltaCandies = deltaS * 4 + deltaM * 25;
        const curData = draftItemInventory.type_candies[tKey] || { s: 0, m: 0 };
        const cap = tKey.charAt(0).toUpperCase() + tKey.slice(1);
        changes.push({
          type: 'item',
          name: `${cap} Type Candy`,
          icon: `assets/items/${tKey}_candy.png`,
          delta: totalDeltaCandies,
          count: (curData.s || 0) * 4 + (curData.m || 0) * 25
        });
      }
    });
  }

  if (changes.length === 0) {
    return `
      <div class="bag-chart-empty">
        <span style="display:inline-flex;align-items:center;">${renderIcon('alertTriangle', { size: 20, className: 'icon-sky' })}</span>
        <div>
          <strong>No session modifications yet.</strong>
          <div style="font-size:0.75rem; color:#64748b; margin-top:2px;">
            Adjust any candy count using <code>[-20]</code> / <code>[+20]</code> or typing a number to track real-time session changes.
          </div>
        </div>
      </div>
    `;
  }

  // Sort by largest absolute delta
  changes.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const maxAbs = Math.max(...changes.map(c => Math.abs(c.delta)), 1);

  return `
    <div class="bag-chart-grid-2col">
      ${changes.slice(0, 12).map(c => {
        const pct = Math.min(100, Math.max(6, Math.round((Math.abs(c.delta) / maxAbs) * 100)));
        const isPos = c.delta > 0;
        const sprite = c.type === 'species' ? `assets/pokemon/${String(c.dex).padStart(3, '0')}.png?v=${SPRITE_CACHE_V}` : c.icon;
        return `
          <div class="bag-chart-row">
            <img src="${sprite}" class="bag-chart-mon-sprite" alt="${c.name}" onerror="this.src='assets/pokemon/025.png'" />
            <span class="bag-chart-row-name" title="${c.name}">${c.name}</span>
            <div class="bag-chart-bar-track">
              <div class="bag-chart-bar-fill ${isPos ? 'delta-pos' : 'delta-neg'}" style="width: ${pct}%;"></div>
            </div>
            <span class="bag-chart-row-val ${isPos ? 'pos' : 'neg'}">${isPos ? `+${c.delta}` : c.delta}</span>
            <span class="bag-chart-total-sub">(Total: ${c.count})</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderSpeciesCard(item) {
  const dexStr = String(item.dex).padStart(3, '0');
  const sprite = `assets/pokemon/${dexStr}.png?v=${SPRITE_CACHE_V}`;
  const delta = getCandyDelta(item.familyId);

  return `
    <div class="bag-candy-card ${delta !== 0 ? 'card-modified' : ''}" data-family="${item.familyId}">
      <div class="bag-card-top-row">
        <span class="bag-candy-dex">#${dexStr}</span>
        <span class="bag-delta-badge ${delta > 0 ? 'pos' : delta < 0 ? 'neg' : 'neutral'}" style="${delta === 0 ? 'visibility:hidden;' : ''}">
          ${delta > 0 ? `+${delta}` : delta}
        </span>
      </div>
      <img src="${sprite}" class="bag-candy-sprite" alt="${item.species}" onerror="this.src='assets/pokemon/025.png'" />
      <span class="bag-candy-title" title="${item.species}">${item.species}</span>
      <div class="bag-candy-controls">
        <button class="bag-btn-adjust" data-family="${item.familyId}" data-delta="-20" title="-20 candies">-20</button>
        <input type="number" class="bag-candy-input" data-family="${item.familyId}" value="${item.count}" />
        <button class="bag-btn-adjust" data-family="${item.familyId}" data-delta="20" title="+20 candies">+20</button>
      </div>
    </div>
  `;
}

function renderLedgerRow(item) {
  const dexStr = String(item.dex).padStart(3, '0');
  const sprite = `assets/pokemon/${dexStr}.png?v=${SPRITE_CACHE_V}`;
  const delta = getCandyDelta(item.familyId);
  const baseItem = baselineCandyList.find(b => b.familyId === item.familyId);
  const baseCount = baseItem ? baseItem.count : 0;

  return `
    <tr class="bag-ledger-row ${delta !== 0 ? 'row-modified' : ''}" data-family="${item.familyId}">
      <td class="bag-ledger-dex">#${dexStr}</td>
      <td class="bag-ledger-sprite-cell">
        <img src="${sprite}" class="bag-ledger-sprite" alt="${item.species}" onerror="this.src='assets/pokemon/025.png'" />
      </td>
      <td class="bag-ledger-name-cell">
        <strong>${item.species}</strong>
        <span class="bag-ledger-sub">${item.familyId}</span>
      </td>
      <td class="bag-ledger-baseline">${baseCount.toLocaleString()}</td>
      <td class="bag-ledger-current-cell">
        <input type="number" class="bag-candy-input ledger" data-family="${item.familyId}" value="${item.count}" />
      </td>
      <td class="bag-ledger-delta-cell">
        <span class="bag-delta-badge ${delta > 0 ? 'pos' : delta < 0 ? 'neg' : 'neutral'}">
          ${delta > 0 ? `+${delta}` : delta}
        </span>
      </td>
      <td class="bag-ledger-actions">
        <button class="bag-btn-adjust" data-family="${item.familyId}" data-delta="-20">-20</button>
        <button class="bag-btn-adjust" data-family="${item.familyId}" data-delta="-5">-5</button>
        <button class="bag-btn-adjust" data-family="${item.familyId}" data-delta="5">+5</button>
        <button class="bag-btn-adjust" data-family="${item.familyId}" data-delta="20">+20</button>
        <button class="bag-btn-reset-single" data-family="${item.familyId}" title="Reset to baseline snapshot" style="display:inline-flex;align-items:center;justify-content:center;">${renderIcon('refreshCw', { size: 13 })}</button>
      </td>
    </tr>
  `;
}

function escapeHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ----------------------------------------------------------------------------
// Event Listeners Attachment
// ----------------------------------------------------------------------------

function attachBagEventListeners(container) {
  // 1. Action Header Buttons
  const saveBtn = container.querySelector('#bag-save-btn');
  if (saveBtn) saveBtn.addEventListener('click', () => commitBagDraft());

  const discardBtn = container.querySelector('#bag-discard-btn');
  if (discardBtn) discardBtn.addEventListener('click', () => discardBagDraft());

  const exportBtn = container.querySelector('#bag-export-btn');
  if (exportBtn) exportBtn.addEventListener('click', () => exportDataJSFile());

  // Double Security Confirmation Check for Reset All Candies to 0
  const resetAllBtn = container.querySelector('#bag-reset-all-btn');
  const resetModal = container.querySelector('#bag-double-reset-modal');
  const step1Box = container.querySelector('#bag-reset-step-1');
  const step2Box = container.querySelector('#bag-reset-step-2');
  const step1NextBtn = container.querySelector('#bag-reset-step1-next-btn');
  const step2BackBtn = container.querySelector('#bag-reset-back-btn');
  const confirmInput = container.querySelector('#bag-reset-confirm-input');
  const confirmSubmitBtn = container.querySelector('#bag-reset-confirm-submit-btn');

  const closeResetModal = () => {
    if (!resetModal) return;
    resetModal.style.display = 'none';
    if (step1Box) step1Box.style.display = 'block';
    if (step2Box) step2Box.style.display = 'none';
    if (confirmInput) confirmInput.value = '';
    if (confirmSubmitBtn) {
      confirmSubmitBtn.disabled = true;
      confirmSubmitBtn.style.opacity = '0.45';
      confirmSubmitBtn.style.cursor = 'not-allowed';
    }
  };

  if (resetAllBtn && resetModal) {
    resetAllBtn.addEventListener('click', () => {
      if (step1Box) step1Box.style.display = 'block';
      if (step2Box) step2Box.style.display = 'none';
      if (confirmInput) confirmInput.value = '';
      if (confirmSubmitBtn) {
        confirmSubmitBtn.disabled = true;
        confirmSubmitBtn.style.opacity = '0.45';
        confirmSubmitBtn.style.cursor = 'not-allowed';
      }
      resetModal.style.display = 'flex';
    });

    container.querySelector('#bag-reset-modal-close-x')?.addEventListener('click', closeResetModal);
    container.querySelector('#bag-reset-cancel-btn-1')?.addEventListener('click', closeResetModal);
    container.querySelector('#bag-reset-cancel-btn-2')?.addEventListener('click', closeResetModal);
    resetModal.addEventListener('click', (e) => {
      if (e.target === resetModal) closeResetModal();
    });

    if (step1NextBtn) {
      step1NextBtn.addEventListener('click', () => {
        if (step1Box) step1Box.style.display = 'none';
        if (step2Box) step2Box.style.display = 'block';
        if (confirmInput) {
          confirmInput.value = '';
          confirmInput.focus();
        }
      });
    }

    if (step2BackBtn) {
      step2BackBtn.addEventListener('click', () => {
        if (step2Box) step2Box.style.display = 'none';
        if (step1Box) step1Box.style.display = 'block';
      });
    }

    if (confirmInput && confirmSubmitBtn) {
      confirmInput.addEventListener('input', () => {
        const isReady = confirmInput.value.trim() === 'RESET';
        confirmSubmitBtn.disabled = !isReady;
        confirmSubmitBtn.style.opacity = isReady ? '1' : '0.45';
        confirmSubmitBtn.style.cursor = isReady ? 'pointer' : 'not-allowed';
      });

      confirmSubmitBtn.addEventListener('click', () => {
        if (confirmInput.value.trim() !== 'RESET') return;

        // 1. Zero all species candy counts
        draftCandyList.forEach(item => {
          updateCandyCountDraft(item.familyId, 0);
        });

        // 2. Zero all Handy Candies (S/M/L)
        ['handy_candy_s', 'handy_candy_m', 'handy_candy_l'].forEach(k => {
          updateItemCountDraft('handy', k, 'count', 0);
        });

        // 3. Zero all 18 Type Candies (S/M)
        const allTypeKeys = [
          'normal', 'fire', 'water', 'electric', 'grass', 'ice',
          'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
          'rock', 'ghost', 'dragon', 'steel', 'dark', 'fairy'
        ];
        allTypeKeys.forEach(tKey => {
          updateItemCountDraft('type', tKey, 's', 0);
          updateItemCountDraft('type', tKey, 'm', 0);
        });

        // 4. Commit and save to localStorage + server sync
        commitBagDraft();
        closeResetModal();
        renderCandyBagTab();
      });
    }
  }

  const newSnapBtn = container.querySelector('#bag-new-snapshot-btn');
  if (newSnapBtn) {
    newSnapBtn.addEventListener('click', () => {
      const today = new Date().toISOString().split('T')[0];
      const count = (candySnapshotStore?.snapshots?.length || 0) + 1;
      const label = prompt(`Enter a label for this new snapshot:`, `Entry #${count}`);
      if (!label) return;
      const dateStr = prompt("Enter snapshot date (YYYY-MM-DD):", today);
      createNewSnapshot(label, dateStr || today);
    });
  }

  // Snapshot Selectors
  const activeSnapSelect = container.querySelector('#bag-active-snapshot-select');
  if (activeSnapSelect) {
    activeSnapSelect.addEventListener('change', (e) => {
      setActiveSnapshotId(e.target.value);
    });
  }

  const compSnapSelect = container.querySelector('#bag-comparison-snapshot-select');
  if (compSnapSelect) {
    compSnapSelect.addEventListener('change', (e) => {
      setComparisonSnapshotId(e.target.value);
    });
  }

  // 2. Wildcard Reserves Toggles
  const toggleReservesFilterBtn = container.querySelector('#bag-toggle-reserves-filter-btn');
  if (toggleReservesFilterBtn) {
    toggleReservesFilterBtn.addEventListener('click', () => {
      reservesShowAll = !reservesShowAll;
      renderCandyBagTab();
    });
  }

  const collapseReservesBtn = container.querySelector('#bag-collapse-reserves-btn');
  if (collapseReservesBtn) {
    collapseReservesBtn.addEventListener('click', () => {
      isReservesCollapsed = !isReservesCollapsed;
      renderCandyBagTab();
    });
  }

  // Reserves Steppers
  container.querySelectorAll('.bag-btn-mini-step').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const cat = e.currentTarget.dataset.cat;
      const itemKey = e.currentTarget.dataset.item;
      const subKey = e.currentTarget.dataset.sub;
      const delta = parseInt(e.currentTarget.dataset.delta) || 0;

      let curVal = 0;
      if (cat === 'handy') {
        curVal = draftItemInventory?.handy_candies?.[itemKey]?.count || 0;
      } else if (cat === 'type') {
        curVal = draftItemInventory?.type_candies?.[itemKey]?.[subKey] || 0;
      }
      updateItemCountDraft(cat, itemKey, subKey, Math.max(0, curVal + delta));
      renderCandyBagTab();
    });
  });

  // Reserves Input Change
  container.querySelectorAll('.bag-reserve-input').forEach(input => {
    input.addEventListener('change', (e) => {
      const cat = e.target.dataset.cat;
      const itemKey = e.target.dataset.item;
      const subKey = e.target.dataset.sub;
      const val = Math.max(0, parseInt(e.target.value) || 0);
      updateItemCountDraft(cat, itemKey, subKey, val);
      renderCandyBagTab();
    });
  });

  // 3. Analytics Chart Controls
  const chartToggleBtn = container.querySelector('#bag-chart-toggle-btn');
  if (chartToggleBtn) {
    chartToggleBtn.addEventListener('click', () => {
      isChartCollapsed = !isChartCollapsed;
      renderCandyBagTab();
    });
  }

  container.querySelectorAll('.bag-chart-pill').forEach(pill => {
    pill.addEventListener('click', (e) => {
      chartMode = e.currentTarget.dataset.mode;
      renderCandyBagTab();
    });
  });

  // 4. Toolbar: Search
  const searchInput = container.querySelector('#bag-candy-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderCandyBagTab();
      // Keep search focused
      const refocused = document.getElementById('bag-candy-search');
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(refocused.value.length, refocused.value.length);
      }
    });
  }

  const searchClear = container.querySelector('#bag-search-clear');
  if (searchClear) {
    searchClear.addEventListener('click', () => {
      searchQuery = '';
      renderCandyBagTab();
    });
  }

  // Toolbar: Filter Pills
  container.querySelectorAll('.bag-filter-pill').forEach(pill => {
    pill.addEventListener('click', (e) => {
      activeFilter = e.currentTarget.dataset.filter;
      renderCandyBagTab();
    });
  });

  // Toolbar: Sort pills
  container.querySelectorAll('#bag-sort-pills button[data-sort]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeSort = btn.dataset.sort || 'count-desc';
      renderCandyBagTab();
    });
  });

  // Toolbar: Density
  container.querySelectorAll('.bag-density-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      activeDensity = e.currentTarget.dataset.density;
      renderCandyBagTab();
    });
  });

  const resetFiltersBtn = container.querySelector('#bag-reset-filters-btn');
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      activeFilter = 'all';
      searchQuery = '';
      renderCandyBagTab();
    });
  }

  // 5. Species Controls: Adjust Buttons
  container.querySelectorAll('.bag-btn-adjust').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const familyId = e.currentTarget.dataset.family;
      const delta = parseInt(e.currentTarget.dataset.delta) || 0;
      const item = draftCandyList.find(i => i.familyId === familyId);
      if (item) {
        updateCandyCountDraft(familyId, Math.max(0, item.count + delta));
        renderCandyBagTab();
      }
    });
  });

  // Species Controls: Input Direct Edit
  container.querySelectorAll('.bag-candy-input').forEach(input => {
    input.addEventListener('change', (e) => {
      const familyId = e.target.dataset.family;
      const num = Math.max(0, parseInt(e.target.value) || 0);
      updateCandyCountDraft(familyId, num);
      renderCandyBagTab();
    });
  });

  // Species Controls: Single Reset in Ledger
  container.querySelectorAll('.bag-btn-reset-single').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const familyId = e.currentTarget.dataset.family;
      const baseItem = baselineCandyList.find(b => b.familyId === familyId);
      const baseVal = baseItem ? baseItem.count : 0;
      updateCandyCountDraft(familyId, baseVal);
      renderCandyBagTab();
    });
  });
}
