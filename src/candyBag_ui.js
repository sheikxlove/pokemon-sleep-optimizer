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
  renameSnapshot,
  deleteSnapshot,
  importSnapshotHistory,
  exportSnapshotsJSON,
  exportSnapshotsCSV,
  candySnapshotStore,
  getFamilyIdFromSpecies,
  globalData
} from './state.js?v=298';
import { getCurrentRoster, SPRITE_CACHE_V } from './excelParser.js?v=298';
import { renderIcon } from './icons.js?v=298';

// Component Local UI State
let activeFilter = 'all'; // 'all' (default) | 'in_box' | 'changed' | 'non_zero'
let searchQuery = '';
let activeSort = 'count-desc'; // 'count-desc' (default) | 'count-asc' | 'delta-desc' | 'dex-asc' | 'dex-desc' | 'name-asc' | 'name-desc'
let activeDensity = 'cards'; // 'cards' (default) | 'table'
let chartMode = 'trend'; // 'trend' | 'top12' | 'changes'
let trendFocusFamilyId = null; // null = Total Bag, or familyId string for single-family curve
let trendSpeciesQuery = '';
let isChartCollapsed = false;
let snapshotsModalOpen = false;
let reservesModalOpen = false;
let reservesShowAll = false;
let quickEditMode = false;
let editingSnapshotId = null;
let bulkModalOpen = false;
let bulkModalTab = 'export'; // 'export' | 'import'
let exportSelectedSnapId = null;
let bulkPasteText = '';
let bulkNewSnapLabel = '';
let bulkNewSnapDate = '';

function getCleanCandySpeciesName(name) {
  const raw = String(name || '').trim();
  if (/^misdreavus\s*\/\s*mismagius$/i.test(raw) || /^mismagius$/i.test(raw)) {
    return 'Misdreavus';
  }
  return raw;
}

function triggerBlobDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportSingleSnapshotJSON(snap) {
  if (!snap) return;
  const datePart = snap.date || new Date().toISOString().split('T')[0];
  const payload = {
    version: 2,
    exportedMode: 'single_date',
    exportedDate: datePart,
    activeSnapshotId: snap.id,
    snapshots: [snap]
  };
  triggerBlobDownload(JSON.stringify(payload, null, 2), `candy_snapshot_${datePart}.json`, 'application/json');
}

function exportBlankTemplateCSV(candyList = []) {
  const rows = ['Dex,Family,Count'];
  candyList.forEach(item => {
    const cleanName = getCleanCandySpeciesName(item.species);
    rows.push(`${item.dex},"${cleanName.replace(/"/g, '""')}",0`);
  });
  triggerBlobDownload(rows.join('\n'), 'candy_template_blank.csv', 'text/csv;charset=utf-8;');
}

function exportCurrentTemplateCSV(candyList = []) {
  const rows = ['Dex,Family,Count'];
  candyList.forEach(item => {
    const cleanName = getCleanCandySpeciesName(item.species);
    rows.push(`${item.dex},"${cleanName.replace(/"/g, '""')}",${Number(item.count) || 0}`);
  });
  triggerBlobDownload(rows.join('\n'), 'candy_template_current.csv', 'text/csv;charset=utf-8;');
}

function buildSmoothSplinePath(pts) {
  if (!Array.isArray(pts) || pts.length < 2) return '';
  let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

function exportSingleSnapshotCSV(snap, candyList = []) {
  if (!snap) return;
  const datePart = snap.date || new Date().toISOString().split('T')[0];
  const rows = [`Dex,Family,"${(snap.displayDate || datePart).replace(/"/g, '""')}"`];
  candyList.forEach(item => {
    const cleanName = getCleanCandySpeciesName(item.species);
    const val = getSnapshotFamilyCount(snap, item);
    rows.push(`${item.dex},"${cleanName.replace(/"/g, '""')}",${val}`);
  });
  triggerBlobDownload(rows.join('\n'), `candy_snapshot_${datePart}.csv`, 'text/csv;charset=utf-8;');
}

// Helpers for Multi-Snapshot History Computation
function getSnapshotFamilyCount(snap, item) {
  if (!snap || !item) return 0;
  const pc = snap.pokemon_candies || {};
  const famId = item.familyId || '';
  const slug = famId.replace(/_family$/, '');
  const specSlug = (item.species || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const val = pc[slug] ?? pc[famId] ?? pc[specSlug] ?? 0;
  return Number(val) || 0;
}

function getSnapshotTotalSpeciesCandies(snap) {
  if (!snap || !snap.pokemon_candies) return 0;
  return Object.values(snap.pokemon_candies).reduce((sum, v) => sum + (Number(v) || 0), 0);
}

function getSnapshotWildcardCandies(snap) {
  if (!snap || !snap.items) return 0;
  const it = snap.items;
  let total = 0;
  total += (Number(it.handy_candy_s) || 0) * 3;
  total += (Number(it.handy_candy_m) || 0) * 20;
  total += (Number(it.handy_candy_l) || 0) * 100;
  Object.keys(it).forEach(k => {
    if (k.startsWith('candy_') && k.endsWith('_s')) total += (Number(it[k]) || 0) * 4;
    else if (k.startsWith('candy_') && k.endsWith('_m')) total += (Number(it[k]) || 0) * 25;
  });
  return total;
}

function getDaysBetweenSnapshots(olderSnap, newerSnap) {
  if (!olderSnap?.date || !newerSnap?.date) return 0;
  const t1 = Date.parse(olderSnap.date + 'T00:00:00Z');
  const t2 = Date.parse(newerSnap.date + 'T00:00:00Z');
  if (isNaN(t1) || isNaN(t2)) return 0;
  return Math.max(0, Math.round((t2 - t1) / 86400000));
}

function renderMiniSparklineSvg(values) {
  if (!Array.isArray(values) || values.length < 2) return '';
  const w = 54;
  const h = 16;
  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const span = Math.max(1, maxV - minV);
  const pts = values.map((v, idx) => {
    const x = values.length === 1 ? w / 2 : 3 + (idx / (values.length - 1)) * (w - 6);
    const y = h - 3 - ((v - minV) / span) * (h - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const lastDiff = values[values.length - 1] - values[0];
  const stroke = lastDiff > 0 ? '#16a34a' : lastDiff < 0 ? '#dc2626' : '#64748b';
  const lastPt = pts[pts.length - 1].split(',');
  return `<svg class="bag-mini-sparkline" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <polyline fill="none" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" points="${pts.join(' ')}" />
    <circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="2.1" fill="${stroke}" />
  </svg>`;
}

function parseBulkCandyText(rawText) {
  const lines = String(rawText || '').split(/\r?\n/);
  const bySlug = new Map();
  draftCandyList.forEach(item => {
    const famSlug = item.familyId.replace(/_family$/, '');
    const spSlug = item.species.toLowerCase().replace(/[^a-z0-9]/g, '');
    bySlug.set(famSlug, item);
    bySlug.set(spSlug, item);
    bySlug.set(item.familyId.toLowerCase(), item);
  });

  const matched = [];
  const unmatched = [];
  const seenFamilies = new Map();

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) return;
    // Skip CSV header row
    if (/^(dex|species|pokemon|family)\s*[,\t:]/i.test(line)) return;

    // Support: "Pikachu 1535", "Pikachu: 1535", "Pikachu, 1535", "Pikachu +45", "025, Pikachu, 1535"
    let namePart = '';
    let numPart = '';
    const csvParts = line.split(/[,\t]+/).map(s => s.trim()).filter(Boolean);
    if (csvParts.length >= 3 && /^\d+$/.test(csvParts[0])) {
      namePart = csvParts[1];
      numPart = csvParts[csvParts.length - 1];
    } else if (csvParts.length >= 2) {
      namePart = csvParts[0];
      numPart = csvParts[csvParts.length - 1];
    } else {
      const m = line.match(/^(.+?)[\s:=]+([+-]?\d+)\s*$/);
      if (m) {
        namePart = m[1].trim();
        numPart = m[2].trim();
      }
    }

    if (!namePart || !/^[+-]?\d+$/.test(numPart)) {
      unmatched.push({ lineNo: idx + 1, raw: line, reason: 'Could not parse name and count' });
      return;
    }

    const cleanName = namePart.replace(/^#?\d+\s*/, '').replace(/\s*cand(y|ies)$/i, '').trim();
    const rawSlug = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '');
    let item = bySlug.get(rawSlug);
    if (!item) {
      const resolvedFam = getFamilyIdFromSpecies(cleanName);
      if (resolvedFam) {
        item = bySlug.get(resolvedFam.toLowerCase()) || bySlug.get(resolvedFam.replace(/_family$/, '').toLowerCase());
      }
    }
    if (!item) {
      // Partial prefix fallback (unique match)
      const candidates = draftCandyList.filter(c => c.species.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(rawSlug) && rawSlug.length >= 3);
      if (candidates.length === 1) item = candidates[0];
    }

    if (!item) {
      unmatched.push({ lineNo: idx + 1, raw: line, reason: `Unknown Pokémon/family "${cleanName}"` });
      return;
    }

    const isRelative = numPart.startsWith('+') || numPart.startsWith('-');
    const parsedNum = parseInt(numPart, 10);
    const oldCount = Number(item.count) || 0;
    const newCount = Math.max(0, isRelative ? oldCount + parsedNum : parsedNum);

    seenFamilies.set(item.familyId, {
      item,
      oldCount,
      newCount,
      delta: newCount - oldCount,
      inputName: cleanName
    });
  });

  seenFamilies.forEach(entry => matched.push(entry));
  return { matched, unmatched };
}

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
  const compSpeciesCandies = baselineCandyList.reduce((acc, item) => acc + (Number(item.count) || 0), 0);
  const netSpeciesDelta = totalSpeciesCandies - compSpeciesCandies;
  const daysElapsed = getDaysBetweenSnapshots(compSnap, activeSnap);
  const weeksElapsed = daysElapsed > 0 ? daysElapsed / 7 : 0;
  const candiesPerWeek = weeksElapsed > 0 ? Math.round(netSpeciesDelta / weeksElapsed) : null;
  const accountLabel = (activeAccount || 'main').toUpperCase();

  // Render Full HTML Component (Clean Visual Dashboard Parity — Snapshots & Import/Export in Pop-Up Modals)
  const sortBase = activeSort.startsWith('count-') ? 'count'
    : (activeSort.startsWith('dex-') ? 'dex'
    : (activeSort.startsWith('name-') ? 'name' : 'delta'));
  const sortDirArrow = activeSort.endsWith('-asc') ? '&uarr;' : '&darr;';
  if (!exportSelectedSnapId || !snapshots.some(s => s.id === exportSelectedSnapId)) {
    exportSelectedSnapId = activeSnap.id;
  }

  bagTab.innerHTML = `
    <section class="bag-section bag-modern-shell">
      <div class="bag-split-layout">
        <!-- LEFT STICKY SIDEBAR (KPIs, Reserves, Vertical Filters, Snapshots & Import/Export) -->
        <aside class="bag-sidebar">
          <div class="bag-side-card">
            <div class="bag-side-top-row">
              <span class="bag-active-date-pill" title="Active snapshot: ${escapeHtml(activeSnap.label)} (${escapeHtml(activeSnap.displayDate)})">
                ${escapeHtml(activeSnap.displayDate)}
              </span>
              <span id="bag-status-banner" class="${dirtyCount > 0 ? 'bag-status-dirty' : 'bag-status-clean'}">
                ${dirtyCount > 0 ? `${dirtyCount} unsaved` : `Saved`}
              </span>
            </div>

            <div class="bag-side-kpi-grid">
              <div class="bag-side-kpi">
                <span class="bag-side-kpi-lbl">Species Candies</span>
                <strong class="bag-side-kpi-val">${totalSpeciesCandies.toLocaleString()}</strong>
              </div>
              <button type="button" id="bag-open-reserves-btn" class="bag-side-kpi clickable" title="Open Handy &amp; Type Candy Reserves Manager">
                <span class="bag-side-kpi-lbl"><img src="assets/items/handy_candy_s.png" class="bag-side-kpi-ico" alt=""/> Wildcards</span>
                <strong class="bag-side-kpi-val">${totalWildcardCandies.toLocaleString()}</strong>
              </button>
            </div>

            ${dirtyCount > 0 ? `
              <div class="bag-side-save-row">
                <button type="button" id="bag-save-btn" class="primary-btn bag-side-btn-primary">Save Changes</button>
                <button type="button" id="bag-discard-btn" class="secondary-btn bag-side-btn-sm">Discard</button>
              </div>
            ` : ''}
          </div>

          <div class="bag-side-nav-group">
            <div class="bag-side-section-lbl">Filter Species</div>
            <button type="button" class="bag-side-nav-item bag-filter-pill ${activeFilter === 'all' ? 'active' : ''}" data-filter="all">
              <span>All Species</span>
              <span class="bag-side-nav-cnt">${allCount}</span>
            </button>
            <button type="button" class="bag-side-nav-item bag-filter-pill ${activeFilter === 'in_box' ? 'active' : ''}" data-filter="in_box">
              <span>In My Box</span>
              <span class="bag-side-nav-cnt">${inBoxCount}</span>
            </button>
            <button type="button" class="bag-side-nav-item bag-filter-pill ${activeFilter === 'changed' ? 'active' : ''}" data-filter="changed">
              <span>Changed</span>
              <span class="bag-side-nav-cnt ${changedCount > 0 ? 'highlight' : ''}">${changedCount}</span>
            </button>
            <button type="button" class="bag-side-nav-item bag-filter-pill ${activeFilter === 'non_zero' ? 'active' : ''}" data-filter="non_zero">
              <span>Non-Zero</span>
              <span class="bag-side-nav-cnt">${nonZeroCount}</span>
            </button>
          </div>

          <div class="bag-side-tools-group">
            <div class="bag-side-section-lbl">History &amp; Data</div>
            <button type="button" id="bag-open-snapshots-btn" class="bag-side-tool-btn" title="Open Snapshots Timeline &amp; Inventory Analytics">
              ${renderIcon('barChart', { size: 15, className: 'icon-sky' })}
              <span>Snapshots (${snapshots.length})</span>
              ${deltaCount > 0 ? `<span class="bag-snap-delta-chip">${netSpeciesDelta >= 0 ? '+' : ''}${netSpeciesDelta.toLocaleString()}</span>` : ''}
            </button>
            <button type="button" id="bag-bulk-import-btn" class="bag-side-tool-btn" title="Export or Import a specific date or full candy history">
              ${renderIcon('download', { size: 15 })}
              <span>Import / Export</span>
            </button>
            <button type="button" id="bag-reset-all-btn" class="bag-side-tool-btn danger" title="Reset all candies to 0">
              ${renderIcon('refreshCw', { size: 14 })}
              <span>Reset Bag to 0</span>
            </button>
          </div>
        </aside>

        <!-- RIGHT MAIN WORKSPACE (Flat Utility Strip + Full-Height Airy Candy Grid) -->
        <div class="bag-main-col">
          <div class="bag-flat-top-bar">
            <div class="bag-search-box bag-pill-search bag-main-search">
              ${renderIcon('search', { size: 14, className: 'bag-search-ico' })}
              <input type="text" id="bag-candy-search" placeholder="Search species or Dex #..." value="${escapeHtml(searchQuery)}" />
              ${searchQuery ? `<button type="button" id="bag-search-clear" class="bag-search-clear-btn" title="Clear search">&times;</button>` : ''}
            </div>

            <div class="bag-sort-density-wrap bag-toolbar-right">
              <div id="bag-sort-pills" class="toggle-group mini-toggles">
                <button type="button" class="toggle-btn ${sortBase === 'count' ? 'active' : ''}" data-sort-key="count" title="Sort by Candy Count (click again to reverse)">Candies${sortBase === 'count' ? ` ${sortDirArrow}` : ''}</button>
                <button type="button" class="toggle-btn ${sortBase === 'delta' ? 'active' : ''}" data-sort-key="delta" title="Sort by Largest Change (+/-)">Delta</button>
                <button type="button" class="toggle-btn ${sortBase === 'dex' ? 'active' : ''}" data-sort-key="dex" title="Sort by Dex # (click again to reverse)">Dex #${sortBase === 'dex' ? ` ${sortDirArrow}` : ''}</button>
                <button type="button" class="toggle-btn ${sortBase === 'name' ? 'active' : ''}" data-sort-key="name" title="Sort Alphabetically (click again to reverse)">A&ndash;Z${sortBase === 'name' ? ` ${sortDirArrow}` : ''}</button>
              </div>

              <button type="button" id="bag-quick-edit-toggle-btn" class="bag-quick-edit-pill ${quickEditMode ? 'active' : ''}" title="Fast-entry mode: shows +1/+5/+10/+50 buttons and focuses the first count for Enter-to-next">
                ${quickEditMode ? 'Quick Edit: ON' : 'Quick Edit'}
              </button>

              <div class="bag-density-toggle toggle-group mini-toggles">
                <button type="button" class="toggle-btn bag-density-btn ${activeDensity === 'cards' ? 'active' : ''}" data-density="cards" title="Modern Cards View">Cards</button>
                <button type="button" class="toggle-btn bag-density-btn ${activeDensity === 'table' ? 'active' : ''}" data-density="table" title="Table Ledger View">Ledger</button>
              </div>
            </div>
          </div>

          <!-- MAIN SPECIES CONTAINER (NO INNER SCROLLBOX TRAP) -->
          ${displayList.length === 0 ? `
            <div class="bag-empty-state">
              <p><strong>No Pokémon found</strong> matching the current filter or search query.</p>
              <button id="bag-reset-filters-btn" class="secondary-btn" style="margin-top:8px;">Reset Filters</button>
            </div>
          ` : activeDensity === 'cards' ? `
            <div id="bag-candies-grid" class="bag-candies-grid bag-modern-grid ${quickEditMode ? 'quick-edit-on' : ''}">
              ${displayList.map(item => renderSpeciesCard(item, snapshots, activeSnap)).join('')}
            </div>
          ` : `
            <div id="bag-candies-ledger-wrap" class="bag-candies-ledger-wrap ${quickEditMode ? 'quick-edit-on' : ''}">
              <table class="bag-candies-ledger-table">
                <thead>
                  <tr>
                    <th style="width: 60px;">Dex #</th>
                    <th style="width: 50px;">Sprite</th>
                    <th>Family / Species</th>
                    <th style="width: 100px; text-align: center;">Baseline (${compSnap.displayDate})</th>
                    <th style="width: 120px; text-align: center;">Current (${activeSnap.displayDate})</th>
                    <th style="width: 90px; text-align: center;">Delta (&Delta;)</th>
                    <th style="width: 220px; text-align: right;">Quick Adjust</th>
                  </tr>
                </thead>
                <tbody>
                  ${displayList.map(item => renderLedgerRow(item, snapshots, activeSnap)).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>

      <!-- POP-UP MODAL FOR SNAPSHOTS & INVENTORY ANALYTICS -->
      ${snapshotsModalOpen ? renderSnapshotsModal(snapshots, activeSnap, compSnap, totalSpeciesCandies, netSpeciesDelta, deltaCount, candiesPerWeek, daysElapsed) : ''}

      <!-- POP-UP MODAL FOR HANDY & TYPE CANDY RESERVES -->
      ${reservesModalOpen ? `
        <div id="bag-reserves-modal" class="bag-bulk-modal-overlay">
          <div class="bag-bulk-modal-card" style="max-width:780px;">
            <div class="bag-bulk-modal-header">
              <div>
                <h3 style="margin:0;font-size:1rem;font-weight:800;color:var(--text-heading);">Handy &amp; Type Candy Reserves</h3>
                <div style="font-size:0.76rem;color:var(--text-muted);margin-top:2px;">Total Wildcard Pool: <strong>${totalWildcardCandies.toLocaleString()}</strong> Candies</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                <button type="button" id="bag-toggle-reserves-filter-btn" class="secondary-btn bag-mini-btn">
                  ${reservesShowAll ? 'Active Only' : 'All 18 Types'}
                </button>
                <button type="button" id="bag-reserves-close-btn" class="modal-close-btn" aria-label="Close">&times;</button>
              </div>
            </div>
            <div id="bag-reserves-ribbon" class="bag-reserves-ribbon" style="display:flex;margin-top:12px;max-height:58vh;overflow-y:auto;">
              ${renderReservesPills(draftItemInventory, baselineItemInventory, reservesShowAll)}
            </div>
            <div class="bag-bulk-footer">
              <button type="button" id="bag-reserves-done-btn" class="secondary-btn">Close</button>
              <button type="button" id="bag-reserves-save-btn" class="primary-btn">Save &amp; Close</button>
            </div>
          </div>
        </div>
      ` : ''}

      ${bulkModalOpen ? renderBulkImportModal(snapshots, activeSnap) : ''}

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

function renderAnalyticsChartBody(mode, snapshots = [], activeSnap = null) {
  if (mode === 'trend') {
    const snaps = Array.isArray(snapshots) ? snapshots : [];
    if (snaps.length === 0) {
      return `<div class="bag-chart-empty">No snapshots recorded yet. Click <strong>+ New Snapshot</strong> to start tracking.</div>`;
    }
    const focusItem = trendFocusFamilyId ? draftCandyList.find(c => c.familyId === trendFocusFamilyId) : null;
    const points = snaps.map(s => {
      const isAct = activeSnap && s.id === activeSnap.id;
      let val = 0;
      let spTotal = 0;
      let wcTotal = 0;
      if (focusItem) {
        val = isAct ? (Number(focusItem.count) || 0) : getSnapshotFamilyCount(s, focusItem);
        spTotal = val;
      } else {
        spTotal = isAct
          ? draftCandyList.reduce((acc, it) => acc + (Number(it.count) || 0), 0)
          : getSnapshotTotalSpeciesCandies(s);
        wcTotal = isAct
          ? calculateWildcardTotalCandies(draftItemInventory)
          : getSnapshotWildcardCandies(s);
        val = spTotal + wcTotal;
      }
      return {
        id: s.id,
        date: s.displayDate || s.date || s.id,
        label: s.label || s.id,
        val,
        spTotal,
        wcTotal
      };
    });

    const w = 700;
    const h = 180;
    const padL = 56;
    const padR = 32;
    const padT = 26;
    const padB = 36;
    const allVals = focusItem ? points.map(p => p.val) : [...points.map(p => p.val), ...points.map(p => p.spTotal)];
    const minV = Math.min(...allVals);
    const maxV = Math.max(...allVals);
    const yMin = Math.max(0, Math.floor(minV * 0.93));
    const yMax = Math.max(yMin + 10, Math.ceil(maxV * 1.05));
    const ySpan = Math.max(1, yMax - yMin);

    const coords = points.map((p, idx) => {
      const x = points.length === 1
        ? (padL + (w - padL - padR) / 2)
        : padL + (idx / (points.length - 1)) * (w - padL - padR);
      const y = h - padB - ((p.val - yMin) / ySpan) * (h - padT - padB);
      const spY = h - padB - ((p.spTotal - yMin) / ySpan) * (h - padT - padB);
      const prevDelta = idx > 0 ? (p.val - points[idx - 1].val) : 0;
      return { ...p, x, y, spY, prevDelta };
    });

    const splineLine = buildSmoothSplinePath(coords);
    const areaPath = coords.length >= 2
      ? `${splineLine} L ${coords[coords.length - 1].x.toFixed(1)},${(h - padB).toFixed(1)} L ${coords[0].x.toFixed(1)},${(h - padB).toFixed(1)} Z`
      : '';
    const spCoords = coords.map(c => ({ x: c.x, y: c.spY }));
    const spSplineLine = (!focusItem && coords.length >= 2) ? buildSmoothSplinePath(spCoords) : '';

    // Quick-pick species candidates (search match or top 5 biggest gainers/reserves)
    const q = trendSpeciesQuery.trim().toLowerCase();
    const quickSpecies = q
      ? draftCandyList.filter(it => getCleanCandySpeciesName(it.species).toLowerCase().includes(q) || String(it.dex).includes(q)).slice(0, 8)
      : [...draftCandyList].sort((a, b) => Math.abs(getCandyDelta(b.familyId)) - Math.abs(getCandyDelta(a.familyId)) || b.count - a.count).slice(0, 6);

    return `
      <div class="bag-trend-wrap">
        <!-- IN-MODAL CONFIGURABLE SPECIES CANDY SCOPE BAR -->
        <div class="bag-trend-scope-bar">
          <span class="bag-trend-scope-lbl">Chart Scope:</span>
          <button type="button" id="bag-trend-reset-total-btn" class="bag-scope-pill ${!focusItem ? 'active' : ''}">Total Bag</button>
          <div class="bag-trend-search-wrap">
            <input type="text" id="bag-trend-species-search" class="bag-trend-search-input" placeholder="Inspect a Pokémon's candy..." value="${escapeHtml(trendSpeciesQuery)}" />
          </div>
          <div class="bag-trend-quick-chips">
            ${quickSpecies.map(it => {
              const nm = getCleanCandySpeciesName(it.species);
              const isSel = focusItem && focusItem.familyId === it.familyId;
              return `
                <button type="button" class="bag-scope-chip ${isSel ? 'active' : ''}" data-trend-family="${it.familyId}" title="Plot ${escapeHtml(nm)} candy history">
                  <img src="assets/pokemon/${String(it.dex).padStart(3, '0')}.png?v=${SPRITE_CACHE_V}" class="bag-scope-chip-ico" alt="" onerror="this.src='assets/pokemon/025.png'"/>
                  <span>${escapeHtml(nm)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="bag-trend-legend-row">
          <div class="bag-trend-focus-label">
            ${focusItem
              ? `<img src="assets/pokemon/${String(focusItem.dex).padStart(3, '0')}.png?v=${SPRITE_CACHE_V}" class="bag-chart-mon-sprite" alt="" /> <strong>${escapeHtml(getCleanCandySpeciesName(focusItem.species))} Candy</strong>`
              : `<strong>Total Bag</strong> <span class="bag-legend-dot solid"></span> Species + Wildcards <span class="bag-legend-dot dashed"></span> Species Only`
            }
          </div>
          <div id="bag-trend-hover-readout" class="bag-trend-hover-readout">Hover a point for breakdown</div>
        </div>

        <div class="bag-trend-svg-box">
          <svg viewBox="0 0 ${w} ${h}" class="bag-trend-svg" preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id="bagTrendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#2563eb" stop-opacity="0.28" />
                <stop offset="100%" stop-color="#2563eb" stop-opacity="0.01" />
              </linearGradient>
            </defs>
            <line x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="var(--border-default, #e2e8f0)" stroke-dasharray="3,4" />
            <line x1="${padL}" y1="${((padT + h - padB) / 2).toFixed(1)}" x2="${w - padR}" y2="${((padT + h - padB) / 2).toFixed(1)}" stroke="var(--border-default, #e2e8f0)" stroke-dasharray="3,4" />
            <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="var(--border-strong, #cbd5e1)" />
            <text x="${padL - 8}" y="${padT + 4}" text-anchor="end" font-size="10" fill="#64748b">${yMax.toLocaleString()}</text>
            <text x="${padL - 8}" y="${h - padB + 4}" text-anchor="end" font-size="10" fill="#64748b">${yMin.toLocaleString()}</text>
            ${areaPath ? `<path d="${areaPath}" fill="url(#bagTrendFill)" />` : ''}
            ${spSplineLine ? `<path d="${spSplineLine}" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="4,4" stroke-linecap="round" />` : ''}
            ${splineLine ? `<path d="${splineLine}" fill="none" stroke="#2563eb" stroke-width="2.8" stroke-linecap="round" />` : ''}
            ${coords.map((c, idx) => {
              const tip = focusItem
                ? `${c.date}: ${c.val.toLocaleString()} candies${idx > 0 ? ` (${c.prevDelta >= 0 ? '+' : ''}${c.prevDelta.toLocaleString()})` : ''}`
                : `${c.date}: ${c.val.toLocaleString()} Total (${c.spTotal.toLocaleString()} Species + ${c.wcTotal.toLocaleString()} Wildcards)${idx > 0 ? ` [${c.prevDelta >= 0 ? '+' : ''}${c.prevDelta.toLocaleString()}]` : ''}`;
              return `
                <g class="bag-trend-pt-group" data-pt-tip="${escapeHtml(tip)}">
                  <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="12" fill="transparent" />
                  <circle class="bag-trend-pt-dot" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5" fill="#ffffff" stroke="#2563eb" stroke-width="2.6" />
                  <text x="${c.x.toFixed(1)}" y="${(c.y - 11).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--text-heading, #0f172a)">${c.val.toLocaleString()}</text>
                  <text x="${c.x.toFixed(1)}" y="${h - 14}" text-anchor="middle" font-size="10" font-weight="700" fill="#64748b">#${idx + 1} ${escapeHtml(c.date)}</text>
                  <title>${escapeHtml(tip)}</title>
                </g>
              `;
            }).join('')}
          </svg>
        </div>
      </div>
    `;
  }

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

function renderSpeciesCard(item, snapshots = [], activeSnap = null) {
  const dexStr = String(item.dex).padStart(3, '0');
  const sprite = `assets/pokemon/${dexStr}.png?v=${SPRITE_CACHE_V}`;
  const displayName = getCleanCandySpeciesName(item.species);
  const delta = getCandyDelta(item.familyId);
  const histVals = snapshots.map(s => (activeSnap && s.id === activeSnap.id) ? (Number(item.count) || 0) : getSnapshotFamilyCount(s, item));
  const histTitle = snapshots.map((s, i) => `${s.displayDate}: ${histVals[i].toLocaleString()}`).join(' -> ');

  return `
    <div class="bag-candy-card bag-modern-card ${delta !== 0 ? 'card-modified' : ''}" data-family="${item.familyId}">
      <div class="bag-card-top-row">
        <span class="bag-candy-dex">#${dexStr}</span>
        ${snapshots.length >= 2 ? `
          <button type="button" class="bag-sparkline-btn" data-trend-family="${item.familyId}" title="History (${snapshots.length} pts): ${escapeHtml(histTitle)} — Click to view in Snapshots">
            ${renderMiniSparklineSvg(histVals)}
          </button>
        ` : ''}
        <span class="bag-delta-badge ${delta > 0 ? 'pos' : delta < 0 ? 'neg' : 'neutral'}" style="${delta === 0 ? 'visibility:hidden;' : ''}">
          ${delta > 0 ? `+${delta}` : delta}
        </span>
      </div>
      <div class="bag-modern-sprite-ring">
        <img src="${sprite}" class="bag-candy-sprite bag-modern-sprite" alt="${escapeHtml(displayName)}" onerror="this.src='assets/pokemon/025.png'" />
      </div>
      <span class="bag-candy-title bag-modern-title" title="${escapeHtml(displayName)}">${escapeHtml(displayName)}</span>
      <div class="bag-candy-controls bag-pill-stepper">
        <button type="button" class="bag-btn-adjust bag-step-btn" data-family="${item.familyId}" data-delta="-20" title="-20 candies">&minus;20</button>
        <input type="number" class="bag-candy-input bag-step-input" data-family="${item.familyId}" value="${item.count}" />
        <button type="button" class="bag-btn-adjust bag-step-btn" data-family="${item.familyId}" data-delta="20" title="+20 candies">+20</button>
      </div>
      ${quickEditMode ? `
        <div class="bag-quick-bump-row">
          <button type="button" class="bag-btn-adjust quick" data-family="${item.familyId}" data-delta="1">+1</button>
          <button type="button" class="bag-btn-adjust quick" data-family="${item.familyId}" data-delta="5">+5</button>
          <button type="button" class="bag-btn-adjust quick" data-family="${item.familyId}" data-delta="10">+10</button>
          <button type="button" class="bag-btn-adjust quick" data-family="${item.familyId}" data-delta="50">+50</button>
        </div>
      ` : ''}
    </div>
  `;
}

function renderLedgerRow(item, snapshots = [], activeSnap = null) {
  const dexStr = String(item.dex).padStart(3, '0');
  const sprite = `assets/pokemon/${dexStr}.png?v=${SPRITE_CACHE_V}`;
  const displayName = getCleanCandySpeciesName(item.species);
  const delta = getCandyDelta(item.familyId);
  const baseItem = baselineCandyList.find(b => b.familyId === item.familyId);
  const baseCount = baseItem ? baseItem.count : 0;
  const histVals = snapshots.map(s => (activeSnap && s.id === activeSnap.id) ? (Number(item.count) || 0) : getSnapshotFamilyCount(s, item));
  const histTitle = snapshots.map((s, i) => `${s.displayDate}: ${histVals[i].toLocaleString()}`).join(' -> ');

  return `
    <tr class="bag-ledger-row ${delta !== 0 ? 'row-modified' : ''}" data-family="${item.familyId}">
      <td class="bag-ledger-dex">#${dexStr}</td>
      <td class="bag-ledger-sprite-cell">
        <img src="${sprite}" class="bag-ledger-sprite" alt="${escapeHtml(displayName)}" onerror="this.src='assets/pokemon/025.png'" />
      </td>
      <td class="bag-ledger-name-cell">
        <div style="display:flex;align-items:center;gap:8px;">
          <div>
            <strong>${escapeHtml(displayName)}</strong>
            <span class="bag-ledger-sub">${item.familyId}</span>
          </div>
          ${snapshots.length >= 2 ? `
            <button type="button" class="bag-sparkline-btn" data-trend-family="${item.familyId}" title="History: ${escapeHtml(histTitle)} — Click to view in Snapshots">
              ${renderMiniSparklineSvg(histVals)}
            </button>
          ` : ''}
        </div>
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
        ${quickEditMode ? `<button class="bag-btn-adjust quick" data-family="${item.familyId}" data-delta="1">+1</button>` : ''}
        <button class="bag-btn-adjust" data-family="${item.familyId}" data-delta="5">+5</button>
        ${quickEditMode ? `<button class="bag-btn-adjust quick" data-family="${item.familyId}" data-delta="10">+10</button>` : ''}
        <button class="bag-btn-adjust" data-family="${item.familyId}" data-delta="20">+20</button>
        ${quickEditMode ? `<button class="bag-btn-adjust quick" data-family="${item.familyId}" data-delta="50">+50</button>` : ''}
        <button class="bag-btn-reset-single" data-family="${item.familyId}" title="Reset to baseline snapshot" style="display:inline-flex;align-items:center;justify-content:center;">${renderIcon('refreshCw', { size: 13 })}</button>
      </td>
    </tr>
  `;
}

function renderSnapshotsModal(snapshots, activeSnap, compSnap, totalSpeciesCandies, netSpeciesDelta, deltaCount, candiesPerWeek, daysElapsed) {
  const wcTotal = calculateWildcardTotalCandies(draftItemInventory);
  const combinedTotal = totalSpeciesCandies + wcTotal;
  let topGainer = null;
  draftCandyList.forEach(item => {
    const d = getCandyDelta(item.familyId);
    if (d > 0 && (!topGainer || d > topGainer.delta)) {
      topGainer = { item, delta: d };
    }
  });

  return `
    <div id="bag-snapshots-modal" class="bag-bulk-modal-overlay">
      <div class="bag-bulk-modal-card bag-snap-modal-card">
        <div class="bag-bulk-modal-header">
          <div>
            <h3 style="margin:0;font-size:1.08rem;font-weight:900;color:var(--text-heading);">Snapshots &amp; Inventory Analytics</h3>
            <div style="font-size:0.76rem;color:var(--text-muted);margin-top:2px;">
              Track total bag growth or pick any Pokémon's candy curve across <strong>${snapshots.length}</strong> snapshots.
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <button type="button" id="bag-new-snapshot-btn" class="primary-btn bag-mini-btn">+ New Snapshot</button>
            <button type="button" id="bag-snapshots-close-btn" class="modal-close-btn" aria-label="Close">&times;</button>
          </div>
        </div>

        <!-- 3 MODERN KPI STAT CARDS -->
        <div class="bag-analytics-kpi-row">
          <div class="bag-analytics-kpi-card">
            <span class="bag-akpi-lbl">Total Bag</span>
            <strong class="bag-akpi-val">${combinedTotal.toLocaleString()}</strong>
            <span class="bag-akpi-sub">${totalSpeciesCandies.toLocaleString()} Species + ${wcTotal.toLocaleString()} Wildcards</span>
          </div>
          <div class="bag-analytics-kpi-card">
            <span class="bag-akpi-lbl">Weekly Pace (${daysElapsed}d)</span>
            <strong class="bag-akpi-val ${candiesPerWeek !== null ? (candiesPerWeek >= 0 ? 'pos' : 'neg') : ''}">
              ${candiesPerWeek !== null ? `${candiesPerWeek >= 0 ? '+' : ''}${candiesPerWeek.toLocaleString()}/wk` : '—'}
            </strong>
            <span class="bag-akpi-sub">${netSpeciesDelta >= 0 ? '+' : ''}${netSpeciesDelta.toLocaleString()} across ${deltaCount} families</span>
          </div>
          <div class="bag-analytics-kpi-card ${topGainer ? 'clickable' : ''}" ${topGainer ? `data-trend-family="${topGainer.item.familyId}" title="Click to inspect ${escapeHtml(getCleanCandySpeciesName(topGainer.item.species))} trend"` : ''}>
            <span class="bag-akpi-lbl">Biggest Gainer</span>
            ${topGainer ? `
              <div class="bag-akpi-gainer-row">
                <img src="assets/pokemon/${String(topGainer.item.dex).padStart(3, '0')}.png?v=${SPRITE_CACHE_V}" class="bag-akpi-sprite" alt="" onerror="this.src='assets/pokemon/025.png'"/>
                <div>
                  <strong class="bag-akpi-val pos">+${topGainer.delta.toLocaleString()}</strong>
                  <span class="bag-akpi-sub">${escapeHtml(getCleanCandySpeciesName(topGainer.item.species))}</span>
                </div>
              </div>
            ` : `<strong class="bag-akpi-val">—</strong><span class="bag-akpi-sub">No gains vs baseline</span>`}
          </div>
        </div>

        <div class="bag-snap-modal-timeline">
          <div class="bag-timeline-pills-row">
            ${snapshots.map((s, idx) => {
              const isAct = s.id === activeSnap.id;
              const isComp = s.id === compSnap.id;
              const snapTotal = isAct ? totalSpeciesCandies : getSnapshotTotalSpeciesCandies(s);
              const shortDate = String(s.displayDate || s.date || '').replace(/,\s*\d{4}$/, '');
              const totalK = snapTotal >= 1000 ? `${(snapTotal / 1000).toFixed(1)}k` : snapTotal.toLocaleString();
              return `
                <div class="bag-snap-pill compact ${isAct ? 'is-active' : ''} ${isComp ? 'is-baseline' : ''}" data-snap-id="${escapeHtml(s.id)}">
                  <button type="button" class="bag-snap-main-btn" data-snap-select="${escapeHtml(s.id)}" title="${escapeHtml(s.label)} (${escapeHtml(s.displayDate)}) — ${snapTotal.toLocaleString()} species candies">
                    <span class="bag-snap-idx">#${idx + 1}</span>
                    <span class="bag-snap-date">${escapeHtml(shortDate)}</span>
                    <span class="bag-snap-total">${totalK}</span>
                  </button>
                  <div class="bag-snap-pill-actions">
                    ${isAct ? `<span class="bag-snap-role-tag active">Act</span>` : ''}
                    ${isComp ? `<span class="bag-snap-role-tag baseline">Base</span>` : `<button type="button" class="bag-snap-vs-btn" data-snap-compare="${escapeHtml(s.id)}" title="Compare as Baseline">vs</button>`}
                    <button type="button" class="bag-snap-edit-btn" data-snap-edit="${escapeHtml(s.id)}" title="Rename or change date">Edit</button>
                    ${snapshots.length > 1 ? `<button type="button" class="bag-snap-del-btn" data-snap-delete="${escapeHtml(s.id)}" title="Delete snapshot">&times;</button>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          ${editingSnapshotId ? (() => {
            const editSnap = snapshots.find(s => s.id === editingSnapshotId);
            if (!editSnap) return '';
            return `
              <div class="bag-snap-inline-editor">
                <span class="bag-snap-edit-title">Edit:</span>
                <input type="text" id="bag-snap-edit-label" class="bag-snap-edit-input" value="${escapeHtml(editSnap.label)}" placeholder="Label" />
                <input type="date" id="bag-snap-edit-date" class="bag-snap-edit-date" value="${escapeHtml(editSnap.date || '')}" />
                <button type="button" id="bag-snap-edit-save-btn" class="primary-btn bag-mini-btn">Save</button>
                <button type="button" id="bag-snap-edit-cancel-btn" class="secondary-btn bag-mini-btn">Cancel</button>
              </div>
            `;
          })() : ''}
        </div>

        <div class="bag-snap-modal-analytics">
          <div class="bag-chart-mode-pills">
            <button type="button" class="bag-chart-pill ${chartMode === 'trend' ? 'active' : ''}" data-mode="trend">History Trend (${snapshots.length} pts)</button>
            <button type="button" class="bag-chart-pill ${chartMode === 'top12' ? 'active' : ''}" data-mode="top12">Top 12 Reserves</button>
            <button type="button" class="bag-chart-pill ${chartMode === 'changes' ? 'active' : ''}" data-mode="changes">Changes: ${activeSnap.displayDate} vs. ${compSnap.displayDate} (${deltaCount})</button>
          </div>
          <div id="bag-chart-body" class="bag-chart-body bag-modal-chart-body">
            ${renderAnalyticsChartBody(chartMode, snapshots, activeSnap)}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderBulkImportModal(snapshots = [], activeSnap = null) {
  const today = new Date().toISOString().split('T')[0];
  const defaultLabel = bulkNewSnapLabel || `Entry #${snapshots.length + 1}`;
  const defaultDate = bulkNewSnapDate || today;
  const parsed = parseBulkCandyText(bulkPasteText);
  const selectedExportSnap = snapshots.find(s => s.id === exportSelectedSnapId) || activeSnap || snapshots[snapshots.length - 1];

  return `
    <div id="bag-bulk-import-modal" class="bag-bulk-modal-overlay">
      <div class="bag-bulk-modal-card" style="max-width:760px;">
        <div class="bag-bulk-modal-header">
          <div>
            <h3 style="margin:0;font-size:1.05rem;font-weight:800;color:var(--text-heading);">Candy Import &amp; Export</h3>
            <div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px;">Export or import a specific snapshot date, or back up your entire ${snapshots.length}-date history.</div>
          </div>
          <button type="button" id="bag-bulk-close-btn" class="modal-close-btn" aria-label="Close">&times;</button>
        </div>

        <div class="bag-bulk-tabs">
          <button type="button" class="bag-bulk-tab-btn ${bulkModalTab === 'export' ? 'active' : ''}" data-bulk-tab="export">Export Candy Data</button>
          <button type="button" class="bag-bulk-tab-btn ${bulkModalTab === 'import' ? 'active' : ''}" data-bulk-tab="import">Import Candy Data</button>
        </div>

        ${bulkModalTab === 'export' ? `
          <div class="bag-bulk-body">
            <div class="bag-backup-grid">
              <div class="bag-backup-card">
                <h4>Export Specific Date</h4>
                <p>Pick any saved snapshot date to download only that date's candy inventory.</p>
                <div class="bag-io-date-pills">
                  ${snapshots.map((s, idx) => `
                    <button type="button" class="bag-io-date-pill ${selectedExportSnap && s.id === selectedExportSnap.id ? 'active' : ''}" data-export-snap-id="${escapeHtml(s.id)}">
                      #${idx + 1} ${escapeHtml(s.displayDate || s.date || s.label)}
                    </button>
                  `).join('')}
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
                  <button type="button" id="bag-export-single-json-btn" class="primary-btn bag-mini-btn">Export Date JSON</button>
                  <button type="button" id="bag-export-single-csv-btn" class="secondary-btn bag-mini-btn">Export Date CSV</button>
                </div>
              </div>
              <div class="bag-backup-card">
                <h4>Export Whole History</h4>
                <p>Download all <strong>${snapshots.length}</strong> dated snapshots together for full backup or device transfer.</p>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
                  <button type="button" id="bag-export-json-btn" class="primary-btn bag-mini-btn">Full History JSON</button>
                  <button type="button" id="bag-export-csv-btn" class="secondary-btn bag-mini-btn">Full History CSV</button>
                  <button type="button" id="bag-export-btn" class="secondary-btn bag-mini-btn" title="Download candies.js">candies.js</button>
                </div>
              </div>
            </div>
          </div>
        ` : `
          <div class="bag-bulk-body">
            <div class="bag-backup-card" style="margin-bottom:12px;">
              <h4>Import Whole History or Single-Date JSON File</h4>
              <p>Upload any exported JSON (full history or single-date snapshot) to merge into your timeline without overwriting other dates.</p>
              <div style="margin-top:8px;">
                <input type="file" id="bag-import-json-file" accept=".json,application/json" style="font-size:0.8rem;max-width:100%;" />
              </div>
            </div>

            <div class="bag-backup-card">
              <div class="bag-import-template-hdr">
                <div>
                  <h4 style="margin:0;">Import Specific Date (CSV File or Quick Paste)</h4>
                  <div class="bag-import-fmt-chips">
                    <span class="bag-fmt-chip">Pikachu 1650</span>
                    <span class="bag-fmt-chip">Gardevoir +45</span>
                    <span class="bag-fmt-chip">CSV: Dex,Family,Count</span>
                  </div>
                </div>
                <div class="bag-import-template-btns">
                  <button type="button" id="bag-dl-blank-csv-btn" class="secondary-btn bag-mini-btn" title="Download blank CSV template with all 109 species set to 0">Blank CSV Template</button>
                  <button type="button" id="bag-dl-current-csv-btn" class="secondary-btn bag-mini-btn" title="Download current bag CSV so you only edit changed rows">Current Bag CSV</button>
                  <button type="button" id="bag-insert-example-btn" class="secondary-btn bag-mini-btn" title="Fill an example into the paste box">Insert Example</button>
                </div>
              </div>
              <div class="bag-bulk-snap-meta-row" style="margin-top:10px;">
                <div class="bag-bulk-field">
                  <label>Snapshot Date</label>
                  <input type="date" id="bag-bulk-snap-date" value="${escapeHtml(defaultDate)}" />
                </div>
                <div class="bag-bulk-field">
                  <label>Label (Optional)</label>
                  <input type="text" id="bag-bulk-snap-label" value="${escapeHtml(defaultLabel)}" placeholder="e.g. Entry #${snapshots.length + 1}" />
                </div>
                <div class="bag-bulk-field">
                  <label>Load CSV / Text File</label>
                  <input type="file" id="bag-import-csv-file" accept=".csv,.txt,text/csv,text/plain" style="font-size:0.78rem;max-width:100%;" />
                </div>
              </div>

              <label class="bag-bulk-textarea-label" style="margin-top:8px;">
                Or paste lines (<code>Pikachu 1650</code>, <code>Gardevoir +45</code>, <code>Misdreavus: 844</code>, or CSV <code>Family,Count</code>):
              </label>
              <textarea id="bag-bulk-paste-textarea" class="bag-bulk-textarea" rows="5" placeholder="Pikachu 1650&#10;Gardevoir +45&#10;Misdreavus: 844">${escapeHtml(bulkPasteText)}</textarea>

              <div class="bag-bulk-preview-box">
                <div class="bag-bulk-preview-head">
                  <span class="bag-bulk-match-pill ok">Matched: <strong>${parsed.matched.length}</strong></span>
                  ${parsed.unmatched.length > 0 ? `<span class="bag-bulk-match-pill warn">Unmatched: <strong>${parsed.unmatched.length}</strong></span>` : ''}
                </div>
                ${parsed.matched.length > 0 ? `
                  <div class="bag-bulk-preview-list">
                    ${parsed.matched.slice(0, 30).map(m => `
                      <div class="bag-bulk-preview-row">
                        <img src="assets/pokemon/${String(m.item.dex).padStart(3, '0')}.png?v=${SPRITE_CACHE_V}" class="bag-chart-mon-sprite" alt="${escapeHtml(getCleanCandySpeciesName(m.item.species))}" onerror="this.src='assets/pokemon/025.png'" />
                        <span class="bag-bulk-prev-name">${escapeHtml(getCleanCandySpeciesName(m.item.species))}</span>
                        <span class="bag-bulk-prev-nums">${m.oldCount.toLocaleString()} &rarr; <strong>${m.newCount.toLocaleString()}</strong></span>
                        <span class="bag-delta-badge ${m.delta > 0 ? 'pos' : m.delta < 0 ? 'neg' : 'neutral'}">${m.delta > 0 ? `+${m.delta}` : m.delta}</span>
                      </div>
                    `).join('')}
                    ${parsed.matched.length > 30 ? `<div style="font-size:0.75rem;color:var(--text-muted);padding:4px 0;">...and ${parsed.matched.length - 30} more matched families</div>` : ''}
                  </div>
                ` : `<div style="font-size:0.78rem;color:var(--text-muted);padding:6px 0;">Upload a CSV file or paste candy counts above to preview matched families.</div>`}
                ${parsed.unmatched.length > 0 ? `
                  <div class="bag-bulk-unmatched-box">
                    ${parsed.unmatched.slice(0, 6).map(u => `<div>Line ${u.lineNo}: <code>${escapeHtml(u.raw)}</code> — ${escapeHtml(u.reason)}</div>`).join('')}
                  </div>
                ` : ''}
              </div>

              <div class="bag-bulk-footer">
                <button type="button" id="bag-bulk-apply-active-btn" class="secondary-btn" ${parsed.matched.length === 0 ? 'disabled' : ''}>Apply to Active Date</button>
                <button type="button" id="bag-bulk-save-new-btn" class="primary-btn" ${parsed.matched.length === 0 ? 'disabled' : ''}>Save as Dated Snapshot</button>
              </div>
            </div>
          </div>
        `}
      </div>
    </div>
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

  // 1-Click Zero-Prompt New Snapshot
  const newSnapBtn = container.querySelector('#bag-new-snapshot-btn');
  if (newSnapBtn) {
    newSnapBtn.addEventListener('click', () => {
      const today = new Date().toISOString().split('T')[0];
      const count = (candySnapshotStore?.snapshots?.length || 0) + 1;
      const created = createNewSnapshot(`Entry #${count}`, today);
      if (created && created.id) {
        editingSnapshotId = created.id;
        renderCandyBagTab();
      }
    });
  }

  // Zero-Dropdown Clickable Snapshot Timeline Listeners
  container.querySelectorAll('[data-snap-select]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.snapSelect;
      if (id) {
        editingSnapshotId = null;
        setActiveSnapshotId(id);
      }
    });
  });

  container.querySelectorAll('[data-snap-compare]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.snapCompare;
      if (id) setComparisonSnapshotId(id);
    });
  });

  container.querySelectorAll('[data-snap-edit]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.snapEdit;
      editingSnapshotId = (editingSnapshotId === id) ? null : id;
      renderCandyBagTab();
    });
  });

  container.querySelectorAll('[data-snap-delete]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.snapDelete;
      const snap = (candySnapshotStore?.snapshots || []).find(s => s.id === id);
      if (snap && confirm(`Delete snapshot "${snap.label}" (${snap.displayDate})?`)) {
        if (editingSnapshotId === id) editingSnapshotId = null;
        deleteSnapshot(id);
      }
    });
  });

  const editSaveBtn = container.querySelector('#bag-snap-edit-save-btn');
  if (editSaveBtn && editingSnapshotId) {
    editSaveBtn.addEventListener('click', () => {
      const lbl = container.querySelector('#bag-snap-edit-label')?.value || '';
      const dt = container.querySelector('#bag-snap-edit-date')?.value || '';
      const targetId = editingSnapshotId;
      editingSnapshotId = null;
      renameSnapshot(targetId, lbl, dt);
    });
  }
  const editCancelBtn = container.querySelector('#bag-snap-edit-cancel-btn');
  if (editCancelBtn) {
    editCancelBtn.addEventListener('click', () => {
      editingSnapshotId = null;
      renderCandyBagTab();
    });
  }

  // Snapshots & Analytics Pop-Up Modal Trigger & Close
  container.querySelector('#bag-open-snapshots-btn')?.addEventListener('click', () => {
    snapshotsModalOpen = true;
    renderCandyBagTab();
  });
  const snapOverlay = container.querySelector('#bag-snapshots-modal');
  if (snapOverlay) {
    const closeSnaps = () => {
      snapshotsModalOpen = false;
      editingSnapshotId = null;
      renderCandyBagTab();
    };
    container.querySelector('#bag-snapshots-close-btn')?.addEventListener('click', closeSnaps);
    snapOverlay.addEventListener('click', (e) => {
      if (e.target === snapOverlay) closeSnaps();
    });
  }

  // Import / Export Modal Trigger
  const bulkBtn = container.querySelector('#bag-bulk-import-btn');
  if (bulkBtn) {
    bulkBtn.addEventListener('click', () => {
      bulkModalOpen = true;
      bulkModalTab = 'export';
      exportSelectedSnapId = getActiveSnapshot()?.id || null;
      bulkNewSnapDate = new Date().toISOString().split('T')[0];
      bulkNewSnapLabel = `Entry #${(candySnapshotStore?.snapshots?.length || 0) + 1}`;
      renderCandyBagTab();
    });
  }

  const bulkOverlay = container.querySelector('#bag-bulk-import-modal');
  if (bulkOverlay) {
    const closeBulk = () => {
      bulkModalOpen = false;
      renderCandyBagTab();
    };
    container.querySelector('#bag-bulk-close-btn')?.addEventListener('click', closeBulk);
    bulkOverlay.addEventListener('click', (e) => {
      if (e.target === bulkOverlay) closeBulk();
    });
    container.querySelectorAll('[data-bulk-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        bulkModalTab = btn.dataset.bulkTab || 'export';
        renderCandyBagTab();
      });
    });
    container.querySelectorAll('[data-export-snap-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        exportSelectedSnapId = btn.dataset.exportSnapId || null;
        renderCandyBagTab();
      });
    });
    container.querySelector('#bag-export-single-json-btn')?.addEventListener('click', () => {
      const snaps = candySnapshotStore?.snapshots || [];
      const target = snaps.find(s => s.id === exportSelectedSnapId) || getActiveSnapshot();
      exportSingleSnapshotJSON(target);
    });
    container.querySelector('#bag-export-single-csv-btn')?.addEventListener('click', () => {
      const snaps = candySnapshotStore?.snapshots || [];
      const target = snaps.find(s => s.id === exportSelectedSnapId) || getActiveSnapshot();
      exportSingleSnapshotCSV(target, draftCandyList);
    });
    container.querySelector('#bag-dl-blank-csv-btn')?.addEventListener('click', () => exportBlankTemplateCSV(draftCandyList));
    container.querySelector('#bag-dl-current-csv-btn')?.addEventListener('click', () => exportCurrentTemplateCSV(draftCandyList));
    container.querySelector('#bag-insert-example-btn')?.addEventListener('click', () => {
      bulkPasteText = 'Pikachu 1650\nGardevoir +45\nMisdreavus: 844\n004, Charmander, 1620';
      renderCandyBagTab();
    });
    const csvFileInput = container.querySelector('#bag-import-csv-file');
    if (csvFileInput) {
      csvFileInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          bulkPasteText = String(reader.result || '');
          const dateMatch = file.name.match(/(\d{4}-\d{2}-\d{2})/);
          if (dateMatch) bulkNewSnapDate = dateMatch[1];
          renderCandyBagTab();
        };
        reader.readAsText(file);
      });
    }
    const pasteArea = container.querySelector('#bag-bulk-paste-textarea');
    if (pasteArea) {
      pasteArea.addEventListener('input', (e) => {
        const pos = e.target.selectionStart;
        bulkPasteText = e.target.value;
        bulkNewSnapLabel = container.querySelector('#bag-bulk-snap-label')?.value || bulkNewSnapLabel;
        bulkNewSnapDate = container.querySelector('#bag-bulk-snap-date')?.value || bulkNewSnapDate;
        renderCandyBagTab();
        const ref = document.getElementById('bag-bulk-paste-textarea');
        if (ref) {
          ref.focus();
          ref.setSelectionRange(pos, pos);
        }
      });
    }
    container.querySelector('#bag-bulk-snap-label')?.addEventListener('input', (e) => {
      bulkNewSnapLabel = e.target.value;
    });
    container.querySelector('#bag-bulk-snap-date')?.addEventListener('change', (e) => {
      bulkNewSnapDate = e.target.value;
    });

    const applyBulkChanges = (asNewSnapshot) => {
      const parsed = parseBulkCandyText(bulkPasteText);
      if (!parsed.matched.length) return;
      if (asNewSnapshot) {
        const label = container.querySelector('#bag-bulk-snap-label')?.value?.trim() || `Entry #${(candySnapshotStore?.snapshots?.length || 0) + 1}`;
        const dateStr = container.querySelector('#bag-bulk-snap-date')?.value || new Date().toISOString().split('T')[0];
        createNewSnapshot(label, dateStr);
      }
      parsed.matched.forEach(m => {
        updateCandyCountDraft(m.item.familyId, m.newCount);
      });
      commitBagDraft(false);
      bulkPasteText = '';
      bulkModalOpen = false;
      chartMode = 'trend';
      renderCandyBagTab();
    };

    container.querySelector('#bag-bulk-apply-active-btn')?.addEventListener('click', () => applyBulkChanges(false));
    container.querySelector('#bag-bulk-save-new-btn')?.addEventListener('click', () => applyBulkChanges(true));

    container.querySelector('#bag-export-json-btn')?.addEventListener('click', () => exportSnapshotsJSON());
    container.querySelector('#bag-export-csv-btn')?.addEventListener('click', () => exportSnapshotsCSV());
    const importFileInput = container.querySelector('#bag-import-json-file');
    if (importFileInput) {
      importFileInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || '{}'));
            const res = importSnapshotHistory(parsed);
            bulkModalOpen = false;
            chartMode = 'trend';
            if (typeof window.showSyncFeedback === 'function') {
              window.showSyncFeedback(`Imported snapshots: +${res.added} added, ${res.updated} updated`);
            }
            renderCandyBagTab();
          } catch (err) {
            alert('Invalid JSON snapshot file.');
          }
        };
        reader.readAsText(file);
      });
    }
  }

  // Quick Edit Mode Toggle (auto-focus first input when turned ON)
  const quickEditBtn = container.querySelector('#bag-quick-edit-toggle-btn');
  if (quickEditBtn) {
    quickEditBtn.addEventListener('click', () => {
      quickEditMode = !quickEditMode;
      renderCandyBagTab();
      if (quickEditMode) {
        const firstInput = document.querySelector('#bag-tab .bag-candy-input');
        if (firstInput) {
          firstInput.focus();
          firstInput.select();
        }
      }
    });
  }

  // In-Modal Species Candy Search & Chart Point Hover Readout
  const trendSearchInput = container.querySelector('#bag-trend-species-search');
  if (trendSearchInput) {
    trendSearchInput.addEventListener('input', (e) => {
      trendSpeciesQuery = e.target.value;
      renderCandyBagTab();
      const ref = document.getElementById('bag-trend-species-search');
      if (ref) {
        ref.focus();
        ref.setSelectionRange(ref.value.length, ref.value.length);
      }
    });
  }
  const hoverReadout = container.querySelector('#bag-trend-hover-readout');
  if (hoverReadout) {
    container.querySelectorAll('.bag-trend-pt-group').forEach(g => {
      g.addEventListener('mouseenter', () => {
        hoverReadout.textContent = g.dataset.ptTip || '';
        hoverReadout.classList.add('active');
      });
      g.addEventListener('mouseleave', () => {
        hoverReadout.textContent = 'Hover a point for breakdown';
        hoverReadout.classList.remove('active');
      });
    });
  }

  container.querySelectorAll('[data-trend-family]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      trendFocusFamilyId = btn.dataset.trendFamily || null;
      chartMode = 'trend';
      snapshotsModalOpen = true;
      renderCandyBagTab();
    });
  });

  const resetTrendBtn = container.querySelector('#bag-trend-reset-total-btn');
  if (resetTrendBtn) {
    resetTrendBtn.addEventListener('click', () => {
      trendFocusFamilyId = null;
      renderCandyBagTab();
    });
  }

  // 2. Wildcard Reserves Pop-Up Modal Toggles
  container.querySelector('#bag-open-reserves-btn')?.addEventListener('click', () => {
    reservesModalOpen = true;
    renderCandyBagTab();
  });
  const reservesOverlay = container.querySelector('#bag-reserves-modal');
  if (reservesOverlay) {
    const closeReserves = () => {
      reservesModalOpen = false;
      renderCandyBagTab();
    };
    container.querySelector('#bag-reserves-close-btn')?.addEventListener('click', closeReserves);
    container.querySelector('#bag-reserves-done-btn')?.addEventListener('click', closeReserves);
    container.querySelector('#bag-reserves-save-btn')?.addEventListener('click', () => {
      commitBagDraft(false);
      reservesModalOpen = false;
      renderCandyBagTab();
    });
    reservesOverlay.addEventListener('click', (e) => {
      if (e.target === reservesOverlay) closeReserves();
    });
  }

  const toggleReservesFilterBtn = container.querySelector('#bag-toggle-reserves-filter-btn');
  if (toggleReservesFilterBtn) {
    toggleReservesFilterBtn.addEventListener('click', () => {
      reservesShowAll = !reservesShowAll;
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

  // Toolbar: Sort pills (click active pill to flip Asc/Desc)
  container.querySelectorAll('#bag-sort-pills button[data-sort-key]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.sortKey || 'count';
      if (key === 'count') {
        activeSort = activeSort === 'count-desc' ? 'count-asc' : 'count-desc';
      } else if (key === 'dex') {
        activeSort = activeSort === 'dex-asc' ? 'dex-desc' : 'dex-asc';
      } else if (key === 'name') {
        activeSort = activeSort === 'name-asc' ? 'name-desc' : 'name-asc';
      } else {
        activeSort = 'delta-desc';
      }
      renderCandyBagTab();
    });
  });

  // Toolbar: Density (Cards vs Ledger only — Quick Edit handled separately)
  container.querySelectorAll('.bag-density-btn[data-density]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      activeDensity = e.currentTarget.dataset.density || 'cards';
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

  // Species Controls: Input Direct Edit (+ Enter auto-advance in Quick Edit mode)
  const candyInputs = Array.from(container.querySelectorAll('.bag-candy-input'));
  candyInputs.forEach((input, idx) => {
    input.addEventListener('change', (e) => {
      const familyId = e.target.dataset.family;
      const num = Math.max(0, parseInt(e.target.value) || 0);
      updateCandyCountDraft(familyId, num);
      renderCandyBagTab();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const familyId = e.target.dataset.family;
        const num = Math.max(0, parseInt(e.target.value) || 0);
        const nextFam = candyInputs[idx + 1]?.dataset?.family;
        updateCandyCountDraft(familyId, num);
        renderCandyBagTab();
        if (nextFam) {
          const nextEl = document.querySelector(`.bag-candy-input[data-family="${nextFam}"]`);
          if (nextEl) {
            nextEl.focus();
            nextEl.select();
          }
        }
      }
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
