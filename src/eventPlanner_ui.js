// ============================================================================
// src/eventPlanner_ui.js
// Universal Global Event Planner Modal & Per-Tab Status Banners Controller
// ============================================================================

import {
  TYPE_BERRY_LIST,
  BERRY_TO_TYPE,
  TYPE_TO_BERRY,
  BERRY_TO_EMOJI,
  SKILL_EFFECT_OPTIONS,
  SKILL_EFFECT_SHORT_LABELS,
  createEmptyRule,
  createDefaultEventConfig,
  normalizeEventConfig,
  isEventActive,
  getEventPresetDisplayName,
  getEventSummaryBadges,
  loadSavedEventPresets,
  saveCustomEventPreset,
  deleteCustomEventPreset,
  buildPresetEventConfig,
  getGlobalEventConfig,
  setGlobalEventConfig,
  getTabEventOverrides,
  isTabEventEnabled,
  setTabEventEnabled,
  getEffectiveEventConfigForTab,
  subscribeGlobalEventChanges,
  notifyGlobalEventChanges,
  saveGlobalEventState,
  loadGlobalEventState,
  EVENT_TAB_KEYS
} from './eventPlanner.js?v=300';

import {
  pushStateToServer,
  currentIsland,
  ISLAND_DB
} from './state.js?v=300';
import { renderIcon } from './icons.js?v=300';

let modalInitialized = false;
let activeModalTabContext = 'dashboard';
let activeMatrixRuleIdx = 0;
let matrixDelegationBound = false;
let pendingEventNotifyTimer = null;
let pendingEventNotifyMeta = null;
let officialEventNewsCache = null; // { schemaVersion, fetchedAtIso, events: [...] }
let officialEventNewsLoading = false;
let officialEventSyncNotice = ''; // Optional status/error note shown after Sync News Now

const OFFICIAL_EVENTS_LS_KEY = 'pkmn_sleep_official_events_cache';
const OFFICIAL_EVENTS_MIN_SCHEMA = 2;

async function fetchOfficialEventNews(force = false) {
  if (officialEventNewsLoading) return officialEventNewsCache;
  officialEventNewsLoading = true;
  if (force) officialEventSyncNotice = '';
  if (!officialEventNewsCache && typeof localStorage !== 'undefined') {
    try {
      const saved = localStorage.getItem(OFFICIAL_EVENTS_LS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.events) && parsed.events.length > 0 && (parsed.schemaVersion || 1) >= OFFICIAL_EVENTS_MIN_SCHEMA) {
          officialEventNewsCache = parsed;
        }
      }
    } catch (e) {}
  }
  renderOfficialEventsPanel();
  try {
    let loaded = null;
    let usedLiveApi = false;
    const apiBase = (window.location.protocol === 'http:' || window.location.protocol === 'https:') ? '' : 'http://localhost:1997';
    // 1. Try live local server.py API first
    try {
      const endpoint = force ? `${apiBase}/api/event-news/refresh` : `${apiBase}/api/event-news`;
      const resp = await fetch(endpoint, { method: force ? 'POST' : 'GET' });
      if (resp.ok) {
        const json = await resp.json();
        if (json && Array.isArray(json.events) && json.events.length > 0) {
          loaded = json;
          usedLiveApi = true;
        }
      }
    } catch (e) {}

    // 2. Static fallback for GitHub Pages / mobile PWA (data/officialEvents.json)
    if (!loaded) {
      const cacheBust = force ? Date.now() : Math.floor(Date.now() / 3600000);
      const staticResp = await fetch(`./data/officialEvents.json?t=${cacheBust}`);
      if (staticResp.ok) {
        const json = await staticResp.json();
        if (json && Array.isArray(json.events) && json.events.length > 0) {
          loaded = json;
        }
      }
    }

    if (loaded) {
      officialEventNewsCache = loaded;
      if (typeof localStorage !== 'undefined') {
        try { localStorage.setItem(OFFICIAL_EVENTS_LS_KEY, JSON.stringify(loaded)); } catch (e) {}
      }
      if (force) {
        if (loaded.error) {
          officialEventSyncNotice = 'Offline — showing cached events';
        } else if (usedLiveApi) {
          officialEventSyncNotice = 'Synced live from pokemonsleep.net';
        } else {
          officialEventSyncNotice = 'Loaded latest saved feed';
        }
      }
    } else if (force) {
      officialEventSyncNotice = 'Unable to refresh — showing cached events';
    }
  } catch (e) {
    if (force) officialEventSyncNotice = 'Offline — showing cached events';
  } finally {
    officialEventNewsLoading = false;
    renderOfficialEventsPanel();
    renderAllEventStatusBanners();
  }
  return officialEventNewsCache;
}

const SPECIALTY_ICON_MAP = {
  Berries: 'assets/icons/Berry Icon.webp',
  Ingredients: 'assets/icons/Ingredient Icon.webp',
  Skills: 'assets/icons/Skill Icon.webp',
  All: 'assets/icons/All Speciality Icon.webp'
};

const SKILL_EFFECT_ICON_MAP = {
  all: 'assets/icons/Skill Icon.webp',
  ingredients: 'assets/icons/120px-Sleep_Skill_Ingredient_Magnet_S.png',
  energy: 'assets/icons/120px-Sleep_Skill_Energizing_Cheer_S.png',
  berries: 'assets/icons/120px-Sleep_Skill_Berry_Burst.png',
  strength: 'assets/icons/120px-Sleep_Skill_Charge_Strength_S.png',
  pot_expansion: 'assets/icons/120px-Sleep_Skill_Cooking_Power-Up_S.png',
  tasty_chance: 'assets/icons/120px-Sleep_Skill_Tasty_Chance_S.png',
  extra_helps: 'assets/icons/120px-Sleep_Skill_Extra_Helpful_S.png',
  dream_shards: 'assets/icons/120px-Sleep_Skill_Dream_Shard_Magnet_S.png'
};

const INGREDIENT_CHIP_SLUG_MAP = {
  'snackable nuts': 'snackablenuts',
  'glossy avocado': 'glossyavocado',
  'plump pumpkin': 'plumppumpkin',
  'rousing coffee': 'rousingcoffee',
  'greengrass corn': 'greengrasscorn',
  'slowpoke tail': 'slowpoketail',
  'large leek': 'largeleek',
  'tasty mushroom': 'tastymushroom',
  'soothing cacao': 'soothingcacao',
  'fiery herb': 'fieryherb',
  'soft potato': 'softpotato',
  'pure oil': 'pureoil',
  'fancy egg': 'fancyegg',
  'snoozy tomato': 'snoozytomato',
  'warming ginger': 'warmingginger',
  'bean sausage': 'beansausage',
  'honey': 'honey',
  'greengrass soybeans': 'greengrasssoybeans',
  'moomoo milk': 'moomoomilk',
  'fancy apple': 'fancyapple'
};

function getEventChipIconsHtml(text) {
  const raw = String(text || '');
  const low = raw.toLowerCase();
  const icons = [];
  const pushImg = (src, alt = '', cls = '') => {
    if (!src || icons.some(x => x.src === src)) return;
    icons.push({ src, alt, cls });
  };

  // 1. Target prefix icons (Type or Specialty)
  const colonIdx = raw.indexOf(':');
  if (colonIdx > 0) {
    const pfx = raw.slice(0, colonIdx);
    const pfxLow = pfx.toLowerCase();
    for (const item of TYPE_BERRY_LIST) {
      if (pfxLow.includes(item.type.toLowerCase())) {
        pushImg(`assets/icons/120px-${item.type}_icon_Sleep.png`, item.type);
        break;
      }
    }
    if (pfxLow.includes('skill')) pushImg(SPECIALTY_ICON_MAP.Skills, 'Skills', 'spec-skill');
    else if (pfxLow.includes('ingredient')) pushImg(SPECIALTY_ICON_MAP.Ingredients, 'Ingredients', 'spec-ing');
    else if (pfxLow.includes('berr')) pushImg(SPECIALTY_ICON_MAP.Berries, 'Berries', 'spec-berry');
  }

  // 2. Named ingredient chip (e.g. Snackable Nuts)
  for (const [ingName, slug] of Object.entries(INGREDIENT_CHIP_SLUG_MAP)) {
    if (low.includes(ingName)) {
      pushImg(`assets/ingredients/${slug}.png`, ingName);
      break;
    }
  }

  // 3. Favorite Berry chip (e.g. Bluk Fav / Mago Fav)
  if (low.includes('fav') || low.includes('berry')) {
    for (const item of TYPE_BERRY_LIST) {
      if (low.includes(item.berry.toLowerCase())) {
        pushImg(`assets/berries/${item.berry.toLowerCase()}.png`, item.berry);
        break;
      }
    }
  }

  // 4. Effect / Stat icons
  if (low.includes('shard')) {
    pushImg(SKILL_EFFECT_ICON_MAP.dream_shards, 'Dream Shards');
  } else if (low.includes('skill lv') || low.includes('skill level') || /\+\s*\d+\s*skill/.test(low)) {
    pushImg('assets/main_skill_seed.png', 'Main Skill Level');
  } else if (low.includes('skill trigger') || low.includes('skill rate') || /\d+(?:\.\d+)?x\s*skill/.test(low)) {
    pushImg(SPECIALTY_ICON_MAP.Skills, 'Main Skill Trigger Rate', 'spec-skill');
  } else if (low.includes('pot')) {
    pushImg(SKILL_EFFECT_ICON_MAP.pot_expansion, 'Pot');
  } else if (low.includes('dish') || low.includes('meal str') || low.includes('all dishes')) {
    pushImg('assets/icons/Sleep_Pot_Icon_S.png', 'Dish');
  } else if (low.includes('meal en') || low.includes('energy')) {
    pushImg('assets/icons/Sleep_Energy_Icon_S.png', 'Energy');
  } else if (low.includes('carry')) {
    pushImg('assets/icons/Sleep_Help_Icon_S.png', 'Carry');
  } else if (low.includes('ing')) {
    pushImg('assets/icons/Sleep_Ingredient_Icon_S.png', 'Ingredient');
  } else if (low.includes('tasty') || low.includes('crit')) {
    pushImg('assets/icons/Sleep_Tasty_Icon_S.png', 'Tasty');
  } else if (low.includes('berry') && icons.length === 0) {
    pushImg('assets/icons/Sleep_Berry_Icon_S.png', 'Berry');
  }

  return icons.slice(0, 2).map(ic =>
    `<img src="${ic.src}" class="ev-chip-icon ${ic.cls || ''}" alt="${ic.alt}" loading="lazy" onerror="this.style.display='none'" />`
  ).join('');
}

function getCompactChipLabel(text) {
  const raw = String(text || '').trim();
  // Strip target prefix (e.g. "Skills/All: ", "Ghost: ", "Ingredients/All: ") since the icon already shows it
  const body = raw.includes(':') ? raw.slice(raw.indexOf(':') + 1).trim() : raw;
  const low = body.toLowerCase();

  // Named ingredient chip (e.g. "Snackable Nuts") -> icon alone is enough!
  for (const ingName of Object.keys(INGREDIENT_CHIP_SLUG_MAP)) {
    if (low === ingName) return '';
  }
  if (low === 'all dishes') return 'All';
  if (low.endsWith(' fav')) return 'Fav';

  // Extract compact numeric multiplier or flat bonus ("1.5x", "+3", "+10", "+30")
  const m = body.match(/([+-]?\d+(?:\.\d+)?x|[+-]\d+)/i);
  if (m) return m[1];
  return body;
}

function renderEventChipHtml(text, chipCls = 'official-ev-chip', compact = false) {
  const iconsHtml = getEventChipIconsHtml(text);
  const label = compact ? getCompactChipLabel(text) : text;
  const labelHtml = label ? `<span>${label}</span>` : '';
  return `<span class="${chipCls}${compact ? ' compact' : ''}" title="${String(text || '').replace(/"/g, '&quot;')}">${iconsHtml}${labelHtml}</span>`;
}

function findOfficialPresetEntryById(evId) {
  if (!evId || !officialEventNewsCache?.events) return null;
  for (const ev of officialEventNewsCache.events) {
    if (ev.id === evId) return ev;
    if (Array.isArray(ev.weeks)) {
      const wk = ev.weeks.find(w => w.id === evId);
      if (wk) {
        return {
          ...wk,
          imageUrl: ev.imageUrl || '',
          url: ev.url || '',
          parentTitle: ev.title || ''
        };
      }
    }
  }
  return null;
}

function resolveCurrentOfficialEntry(eventsList) {
  const list = Array.isArray(eventsList) ? eventsList : [];
  const pickEv = list.find(ev => ev.status === 'live' && ev.hasGameplayBonus)
    || list.find(ev => ev.status === 'live')
    || list.find(ev => ev.status === 'upcoming' && ev.hasGameplayBonus)
    || list.find(ev => ev.hasGameplayBonus)
    || list[0]
    || null;
  if (!pickEv) return null;
  if (Array.isArray(pickEv.weeks) && pickEv.weeks.length > 0) {
    const pickWk = pickEv.weeks.find(w => w.status === 'live')
      || pickEv.weeks.find(w => w.status === 'upcoming')
      || pickEv.weeks[0];
    return {
      ...pickWk,
      imageUrl: pickEv.imageUrl || '',
      url: pickEv.url || '',
      parentTitle: pickEv.title || ''
    };
  }
  return pickEv;
}

export function getActiveOfficialEvent(cfg) {
  if (!cfg || !cfg.presetId || !officialEventNewsCache?.events) return null;
  return findOfficialPresetEntryById(cfg.presetId);
}

function renderCompactSummaryChipsHtml(cfg) {
  const officialEv = getActiveOfficialEvent(cfg);
  if (officialEv && Array.isArray(officialEv.summaryChips) && officialEv.summaryChips.length > 0) {
    return officialEv.summaryChips.map(c => renderEventChipHtml(c, 'official-ev-chip', true)).join('');
  }
  const rawBadges = getEventSummaryBadges(cfg);
  if (!rawBadges || rawBadges.length === 0) return '';
  const expanded = [];
  rawBadges.forEach(b => {
    const txt = String(b.text || '').trim();
    const colonIdx = txt.indexOf(':');
    if (colonIdx > 0 && txt.includes(',')) {
      const pfx = txt.slice(0, colonIdx).trim();
      const parts = txt.slice(colonIdx + 1).split(',').map(s => s.trim()).filter(Boolean);
      parts.forEach(p => expanded.push(`${pfx}: ${p}`));
    } else if (txt) {
      expanded.push(txt);
    }
  });
  return expanded.map(t => renderEventChipHtml(t, 'official-ev-chip', true)).join('');
}

const CANONICAL_EVENT_INGREDIENTS = [
  'Snackable Nuts', 'Glossy Avocado', 'Plump Pumpkin', 'Rousing Coffee',
  'Greengrass Corn', 'Slowpoke Tail', 'Large Leek', 'Tasty Mushroom',
  'Soothing Cacao', 'Fiery Herb', 'Soft Potato', 'Pure Oil',
  'Fancy Egg', 'Snoozy Tomato', 'Warming Ginger', 'Bean Sausage',
  'Honey', 'Greengrass Soybeans', 'Moomoo Milk', 'Fancy Apple'
];

function getIngIconPath(ingName) {
  if (!ingName) return '';
  const slug = INGREDIENT_CHIP_SLUG_MAP[String(ingName).toLowerCase().trim()]
    || String(ingName).toLowerCase().replace(/[^a-z0-9]+/g, '');
  return `assets/ingredients/${slug}.png`;
}

function renderOfficialEventsPanel() {
  const matrixBody = document.getElementById('global-event-matrix-body');
  if (!matrixBody || !matrixBody.parentElement) return;

  let panel = document.getElementById('modal-official-events-panel');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'modal-official-events-panel';
    panel.className = 'official-events-sync-panel';
    matrixBody.parentElement.insertBefore(panel, matrixBody);
  }

  const cfg = getGlobalEventConfig();
  const events = (officialEventNewsCache?.events || []).filter(ev => ev.status === 'live' || ev.status === 'upcoming' || ev.hasGameplayBonus).slice(0, 6);
  const syncedLabel = officialEventSyncNotice
    ? officialEventSyncNotice
    : (officialEventNewsCache?.fetchedAtIso
      ? `Synced ${officialEventNewsCache.fetchedAtIso.replace('T', ' ').slice(0, 16)}`
      : (officialEventNewsLoading ? 'Checking pokemonsleep.net...' : 'Daily auto-sync'));

  panel.innerHTML = `
    <div class="official-events-head">
      <div class="official-events-title-wrap">
        <span class="official-events-title">Official Events (<a class="official-events-site-link" href="https://www.pokemonsleep.net/en/news/" target="_blank" rel="noopener noreferrer">pokemonsleep.net</a>)</span>
        <span class="official-events-meta">${syncedLabel}</span>
      </div>
      <button type="button" id="official-events-sync-btn" class="secondary-btn" style="padding:3px 9px; font-size:0.72rem; font-weight:700;" ${officialEventNewsLoading ? 'disabled' : ''}>
        ${officialEventNewsLoading ? 'Syncing...' : 'Sync News Now'}
      </button>
    </div>
    <div class="official-events-grid">
      ${events.length > 0 ? events.map(ev => {
        const hasWeeks = Array.isArray(ev.weeks) && ev.weeks.length > 1;
        const badgeCls = ev.status === 'live' ? 'live' : (ev.status === 'upcoming' ? 'upcoming' : 'ended');
        const badgeTxt = ev.status === 'live' ? 'LIVE' : (ev.status === 'upcoming' ? 'UPCOMING' : 'RECENT');
        const bannerHtml = ev.imageUrl
          ? `<div class="official-ev-banner"><img src="${ev.imageUrl}" alt="${ev.title}" loading="lazy" onerror="this.parentElement.style.display='none'" /><span class="official-ev-badge overlay ${badgeCls}">${badgeTxt}</span>${hasWeeks ? `<span class="official-ev-multi-badge">${ev.weeks.length} Weeks</span>` : ''}</div>`
          : '';
        const newsLinkHtml = ev.url
          ? `<a class="official-ev-news-link" href="${ev.url}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" title="Read official announcement on pokemonsleep.net">News</a>`
          : '';

        if (hasWeeks) {
          const anyWeekActive = ev.weeks.some(w => cfg.presetId === w.id);
          const weeksHtml = ev.weeks.map(w => {
            const isWkActive = cfg.presetId === w.id;
            const wkChipsHtml = (w.summaryChips && w.summaryChips.length > 0)
              ? w.summaryChips.map(c => renderEventChipHtml(c, 'official-ev-chip', true)).join('')
              : `<span class="official-ev-chip muted compact" title="Research / Spawn Week">Research</span>`;
            return `
              <button type="button" class="official-ev-week-btn ${isWkActive ? 'active' : ''}" data-official-ev-id="${w.id}" title="${w.title} (${w.periodLabel})">
                <div class="official-ev-week-head">
                  <span class="official-ev-week-lbl">${w.label}</span>
                  <span class="official-ev-week-dates">${w.periodLabel || ''}</span>
                  <span class="official-ev-week-state">${isWkActive ? 'Enabled' : 'Enable'}</span>
                </div>
                <div class="official-ev-chips">${wkChipsHtml}</div>
              </button>
            `;
          }).join('');
          return `
            <div class="official-event-btn multi-week ${anyWeekActive ? 'active' : ''}" title="${ev.title} (${ev.periodLabel})">
              ${bannerHtml}
              <div class="official-ev-body">
                <div class="official-ev-top">
                  ${!ev.imageUrl ? `<span class="official-ev-badge ${badgeCls}">${badgeTxt}</span>` : ''}
                  <span class="official-ev-dates">${ev.periodLabel || ''}</span>
                  <span class="official-ev-top-right">${newsLinkHtml}</span>
                </div>
                <div class="official-ev-name">${ev.title}</div>
                <div class="official-ev-weeks">${weeksHtml}</div>
              </div>
            </div>
          `;
        }

        const isActive = cfg.presetId === ev.id;
        const chipsHtml = (ev.summaryChips && ev.summaryChips.length > 0)
          ? ev.summaryChips.map(c => renderEventChipHtml(c, 'official-ev-chip', true)).join('')
          : `<span class="official-ev-chip muted compact" title="Research / Spawn Event">Research</span>`;
        return `
          <button type="button" class="official-event-btn ${isActive ? 'active' : ''}" data-official-ev-id="${ev.id}" title="${ev.title} (${ev.periodLabel})">
            ${bannerHtml}
            <div class="official-ev-body">
              <div class="official-ev-top">
                ${!ev.imageUrl ? `<span class="official-ev-badge ${badgeCls}">${badgeTxt}</span>` : ''}
                <span class="official-ev-dates">${ev.periodLabel || ''}</span>
                <span class="official-ev-top-right">${newsLinkHtml}<span class="official-ev-state">${isActive ? 'Enabled' : 'Enable'}</span></span>
              </div>
              <div class="official-ev-name">${ev.title}</div>
              <div class="official-ev-chips">${chipsHtml}</div>
            </div>
          </button>
        `;
      }).join('') : `<div style="font-size:0.76rem; color:#64748b;">${officialEventNewsLoading ? 'Loading official event announcements...' : 'No recent official events cached yet. Click Sync News Now.'}</div>`}
    </div>
  `;

  const syncBtn = panel.querySelector('#official-events-sync-btn');
  if (syncBtn) {
    syncBtn.addEventListener('click', () => fetchOfficialEventNews(true));
  }
  panel.querySelectorAll('[data-official-ev-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const evId = btn.dataset.officialEvId;
      const cur = getGlobalEventConfig();
      if (cur.presetId === evId) {
        // Toggle off -> Standard Week
        commitEventConfigUpdate(createDefaultEventConfig(), { presetId: 'standard' }, true);
        return;
      }
      const found = findOfficialPresetEntryById(evId);
      if (!found || !found.config) return;
      const nextCfg = normalizeEventConfig(found.config);
      commitEventConfigUpdate(nextCfg, { presetId: nextCfg.presetId }, true);
    });
  });
}

function scheduleGlobalEventNotify(meta = {}) {
  pendingEventNotifyMeta = { ...(pendingEventNotifyMeta || {}), ...meta };
  if (pendingEventNotifyTimer !== null) {
    clearTimeout(pendingEventNotifyTimer);
  }
  pendingEventNotifyTimer = setTimeout(() => {
    pendingEventNotifyTimer = null;
    const finalMeta = pendingEventNotifyMeta || {};
    pendingEventNotifyMeta = null;
    notifyGlobalEventChanges(finalMeta);
  }, 40);
}

function commitEventConfigUpdate(cfg, meta = {}, reRenderModal = true) {
  setGlobalEventConfig(cfg, { silent: true });
  if (reRenderModal) {
    renderModalBody();
  }
  renderHeaderEventButton();
  renderAllEventStatusBanners();
  scheduleGlobalEventNotify({ reason: 'config', ...meta });
}

function commitTabScopeUpdate(tabKey, enabled, meta = {}, reRenderModal = false) {
  setTabEventEnabled(tabKey, enabled, { silent: true });
  if (reRenderModal) {
    renderModalBody();
  }
  renderHeaderEventButton();
  renderAllEventStatusBanners();
  scheduleGlobalEventNotify({ reason: 'tabToggle', tabKey, enabled: !!enabled, ...meta });
}

export const TAB_LABELS = {
  dashboard: 'Visual Dashboard',
  evaluator: 'Import Evaluator',
  comparison: 'Production Comparison',
  teamAnalysis: 'Team Analysis',
  teamOptimizer: 'Auto Team Generator',
  investment: 'Investment & Seed',
  mealPlanner: 'Meal & Recipe'
};

export function setActiveEventTabContext(tabPanelId) {
  if (tabPanelId === 'dashboard-tab') activeModalTabContext = 'dashboard';
  else if (tabPanelId === 'evaluator-tab') activeModalTabContext = 'evaluator';
  else if (tabPanelId === 'comparison-tab') activeModalTabContext = 'comparison';
  else if (tabPanelId === 'team-analysis-tab') activeModalTabContext = 'teamAnalysis';
  else if (tabPanelId === 'team-optimizer-tab') activeModalTabContext = 'teamOptimizer';
  else if (tabPanelId === 'investment-seed-tab') activeModalTabContext = 'investment';
  else if (tabPanelId === 'meal-recipe-tab') activeModalTabContext = 'mealPlanner';
}
if (typeof window !== 'undefined') {
  window.setActiveEventTabContext = setActiveEventTabContext;
}

/**
 * Initializes the Global Event Planner UI, attaching window helpers and event listeners.
 */
export function initGlobalEventPlannerUI() {
  loadGlobalEventState();
  // Background daily check (server caches for 24h; never overwrites user's active event config)
  fetchOfficialEventNews(false);

  // Expose global window helpers for inline onclick handlers & cross-device server sync
  window.openEventPlannerModal = openEventPlannerModal;
  window.closeEventPlannerModal = closeEventPlannerModal;
  window.reloadGlobalEventPlannerUI = () => {
    loadGlobalEventState();
    renderHeaderEventButton();
    renderAllEventStatusBanners();
    const modal = document.getElementById('global-event-modal');
    if (modal && modal.style.display !== 'none' && !modal.classList.contains('hidden')) {
      renderModalBody();
    }
    notifyGlobalEventChanges({ reason: 'serverPull' });
  };
  window.setTabEventEnabled = (tabKey, enabled) => {
    commitTabScopeUpdate(tabKey, enabled, { source: 'tabToggle' }, false);
  };
  window.toggleTabEvent = (tabKey) => {
    const cur = isTabEventEnabled(tabKey);
    window.setTabEventEnabled(tabKey, !cur);
  };

  // Wire header button
  const headerBtn = document.getElementById('open-event-modal-btn');
  if (headerBtn) {
    headerBtn.addEventListener('click', () => openEventPlannerModal(activeModalTabContext));
  }

  // Mobile more modal event button if present
  const mobEventBtn = document.getElementById('mobile-open-event-btn');
  if (mobEventBtn) {
    mobEventBtn.addEventListener('click', () => {
      if (typeof window.closeMobileMoreSheet === 'function') window.closeMobileMoreSheet();
      openEventPlannerModal(activeModalTabContext);
    });
  }

  // Close modal events
  const closeBtn = document.getElementById('global-event-modal-close');
  if (closeBtn) closeBtn.addEventListener('click', closeEventPlannerModal);

  const overlay = document.getElementById('global-event-modal-overlay');
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeEventPlannerModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modal = document.getElementById('global-event-modal');
      if (modal && modal.style.display !== 'none' && !modal.classList.contains('hidden')) {
        closeEventPlannerModal();
      }
    }
  });

  // Track active tab context to open modal in context
  const navTabs = document.querySelectorAll('.app-nav .tab-btn');
  navTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      setActiveEventTabContext(btn.dataset.target || '');
    });
  });

  // Subscribe to changes to keep header button and banners synced
  subscribeGlobalEventChanges(() => {
    renderHeaderEventButton();
    renderAllEventStatusBanners();
  });

  renderHeaderEventButton();
  renderAllEventStatusBanners();
  modalInitialized = true;
}

/**
 * Updates the global app header event button with active event styling and summary badge.
 */
export function renderHeaderEventButton() {
  const headerBtn = document.getElementById('open-event-modal-btn');
  const badgeEl = document.getElementById('header-event-badge');
  const cfg = getGlobalEventConfig();
  const active = isEventActive(cfg);

  if (headerBtn) {
    if (active) {
      headerBtn.classList.add('event-active');
      const presetName = getEventPresetDisplayName(cfg);
      headerBtn.title = `Active Event: ${presetName} (Click to Configure)`;
    } else {
      headerBtn.classList.remove('event-active');
      headerBtn.title = 'Event Bonus & Weekly Planner';
    }
  }

  if (badgeEl) {
    if (active) {
      badgeEl.style.display = 'inline-block';
      badgeEl.textContent = 'ON';
    } else {
      badgeEl.style.display = 'none';
      badgeEl.textContent = '';
    }
  }

  // Also sync mobile pill if present
  const mobPill = document.getElementById('mobile-event-status-pill');
  if (mobPill) {
    if (active) {
      mobPill.style.display = 'inline-flex';
      mobPill.classList.add('active');
      mobPill.textContent = 'Event ON';
    } else {
      mobPill.style.display = 'none';
      mobPill.classList.remove('active');
    }
  }
}

/**
 * Renders all 4 per-tab Event Status Banners.
 */
export function renderAllEventStatusBanners() {
  EVENT_TAB_KEYS.forEach(tabKey => {
    const bannerEl = document.getElementById(`${tabKey}-event-banner`)
      || (tabKey === 'teamAnalysis' ? document.getElementById('team-event-banner') : null);
    if (bannerEl) {
      renderEventBannerForTab(tabKey, bannerEl);
    }
  });
  const mobDashBanner = document.getElementById('mob-dashboard-event-banner');
  if (mobDashBanner) {
    renderEventBannerForTab('dashboard', mobDashBanner);
  }
  const mobTeamBanner = document.getElementById('mob-team-event-banner');
  if (mobTeamBanner) {
    renderEventBannerForTab('teamAnalysis', mobTeamBanner);
  }
  const mobOptBanner = document.getElementById('mob-opt-event-banner');
  if (mobOptBanner) {
    renderEventBannerForTab('teamOptimizer', mobOptBanner);
  }
  const mobCompBanner = document.getElementById('mob-comp-event-banner');
  if (mobCompBanner) {
    renderEventBannerForTab('comparison', mobCompBanner);
  }
  const invBanner = document.getElementById('investment-event-banner');
  if (invBanner) {
    renderEventBannerForTab('investment', invBanner);
  }
  const mealBanner = document.getElementById('mealPlanner-event-banner');
  if (mealBanner) {
    renderEventBannerForTab('mealPlanner', mealBanner);
  }
}

/**
 * Renders the Event Status Banner for a specific tab.
 */
export function renderEventBannerForTab(tabKey, bannerEl) {
  if (!bannerEl) return;
  const cfg = getGlobalEventConfig();
  const active = isEventActive(cfg);

  const isDashInline = tabKey === 'dashboard' || tabKey === 'teamAnalysis' || tabKey === 'teamOptimizer' || tabKey === 'comparison' || tabKey === 'investment' || tabKey === 'mealPlanner';
  if (!active) {
    if (isDashInline) {
      bannerEl.style.display = 'flex';
      bannerEl.className = 'tab-event-status-banner dashboard-row1-event-card standard-state';
      bannerEl.innerHTML = `
        <div class="ev-r1-top">
          <div class="ev-r1-title" onclick="window.openEventPlannerModal('${tabKey}')" role="button" title="Standard Week (no event bonuses). Click to configure an event.">
            ${renderIcon('calendar', { size: 14, className: 'w-3.5 h-3.5 text-slate-400' })}
            <span class="ev-badge-name">Standard Week</span>
          </div>
          <div class="ev-banner-actions">
            <div class="ev-segmented-toggle" title="Switch between Standard Week and Event Week">
              <button type="button" class="ev-seg-btn active" onclick="window.openEventPlannerModal('${tabKey}')">Standard</button>
              <button type="button" class="ev-seg-btn" onclick="window.openEventPlannerModal('${tabKey}')">Event Week</button>
            </div>
          </div>
        </div>
        <div class="ev-r1-sub">Baseline simulation &bull; No event bonuses active</div>
      `;
      return;
    }
    bannerEl.style.display = 'none';
    bannerEl.innerHTML = '';
    bannerEl.className = 'tab-event-status-banner hidden';
    return;
  }

  bannerEl.style.display = 'flex';
  const isEnabled = isTabEventEnabled(tabKey);
  const presetName = getEventPresetDisplayName(cfg);
  const chipsHtml = renderCompactSummaryChipsHtml(cfg);
  const officialEv = getActiveOfficialEvent(cfg);
  const thumbHtml = (officialEv && officialEv.imageUrl)
    ? `<img src="${officialEv.imageUrl}" class="ev-banner-thumb" alt="" onerror="this.style.display='none'" />`
    : renderIcon('sparkles', { size: 14, className: 'icon-purple mr-1.5' });
  const tabLabel = TAB_LABELS[tabKey] || tabKey;

  const extraCls = isDashInline ? ' dashboard-row1-event-card' : '';

  if (isEnabled) {
    bannerEl.className = `tab-event-status-banner active-state${extraCls}`;
    if (isDashInline) {
      bannerEl.innerHTML = `
        <div class="ev-r1-top">
          <div class="ev-r1-title" onclick="window.openEventPlannerModal('${tabKey}')" role="button" title="${presetName} — Click to configure event rules">
            ${thumbHtml}
            <span class="ev-badge-name">${presetName}</span>
          </div>
          <div class="ev-banner-actions">
            <div class="ev-segmented-toggle" title="Toggle event simulation on ${tabLabel}">
              <button type="button" class="ev-seg-btn active" onclick="window.setTabEventEnabled('${tabKey}', true)">On</button>
              <button type="button" class="ev-seg-btn" onclick="window.setTabEventEnabled('${tabKey}', false)">Off</button>
            </div>
            <button type="button" class="ev-banner-config-btn" onclick="window.openEventPlannerModal('${tabKey}')" title="Configure Global Event Rules" aria-label="Configure Event Rules">
              ${renderIcon('sliders', { size: 13, className: 'w-3.5 h-3.5' })}
            </button>
          </div>
        </div>
        <div class="ev-r1-chips">
          ${chipsHtml || '<span class="official-ev-chip muted compact">Active</span>'}
        </div>
      `;
      return;
    }
    bannerEl.innerHTML = `
      <div class="ev-banner-left">
        <div class="ev-banner-badge" onclick="window.openEventPlannerModal('${tabKey}')" role="button" title="Event simulation active. Click to configure.">
          ${thumbHtml}
          <span class="ev-badge-label">EVENT:</span>
          <span class="ev-badge-name">${presetName}</span>
        </div>
        <div class="ev-banner-chips-wrap">
          ${chipsHtml || '<span class="official-ev-chip muted compact">Active</span>'}
        </div>
      </div>
      <div class="ev-banner-actions">
        <div class="ev-segmented-toggle" title="Toggle event simulation on ${tabLabel}">
          <button type="button" class="ev-seg-btn active" onclick="window.setTabEventEnabled('${tabKey}', true)">Event Applied</button>
          <button type="button" class="ev-seg-btn" onclick="window.setTabEventEnabled('${tabKey}', false)">Show Baseline</button>
        </div>
        <button type="button" class="ev-banner-config-btn" onclick="window.openEventPlannerModal('${tabKey}')" title="Configure Global Event Rules">
          ${renderIcon('sliders', { size: 13, className: 'w-3.5 h-3.5 mr-1' })}
          <span>Rules</span>
        </button>
      </div>
    `;
  } else {
    bannerEl.className = `tab-event-status-banner paused-state${extraCls}`;
    if (isDashInline) {
      bannerEl.innerHTML = `
        <div class="ev-r1-top">
          <div class="ev-r1-title" onclick="window.openEventPlannerModal('${tabKey}')" role="button" title="${presetName} paused on ${tabLabel}. Click to configure.">
            ${thumbHtml}
            <span class="ev-badge-paused-text">${presetName}</span>
          </div>
          <div class="ev-banner-actions">
            <button type="button" class="ev-banner-apply-btn" onclick="window.setTabEventEnabled('${tabKey}', true)">Apply</button>
            <button type="button" class="ev-banner-config-btn" onclick="window.openEventPlannerModal('${tabKey}')" title="Configure Global Event Rules" aria-label="Configure Event Rules">
              ${renderIcon('sliders', { size: 13, className: 'w-3.5 h-3.5' })}
            </button>
          </div>
        </div>
        <div class="ev-r1-sub">Paused &bull; Showing Standard baseline</div>
      `;
      return;
    }
    bannerEl.innerHTML = `
      <div class="ev-banner-left">
        <div class="ev-banner-badge paused" onclick="window.openEventPlannerModal('${tabKey}')" role="button" title="Viewing standard baseline. Click to configure event.">
          ${renderIcon('clock', { size: 14, className: 'text-slate-400 mr-1.5' })}
          <span class="ev-badge-label">BASELINE VIEW:</span>
          <span class="ev-badge-paused-text">${presetName} paused on this view</span>
        </div>
      </div>
      <div class="ev-banner-actions">
        <button type="button" class="ev-banner-apply-btn" onclick="window.setTabEventEnabled('${tabKey}', true)">
          ${renderIcon('check', { size: 13, className: 'w-3.5 h-3.5 mr-1' })}
          <span>Apply Event</span>
        </button>
        <button type="button" class="ev-banner-config-btn" onclick="window.openEventPlannerModal('${tabKey}')" title="Configure Global Event Rules">
          ${renderIcon('sliders', { size: 13, className: 'w-3.5 h-3.5 mr-1' })}
          <span>Rules</span>
        </button>
      </div>
    `;
  }
}

/**
 * Opens the Global Event Planner modal and renders its controls.
 */
export function openEventPlannerModal(sourceTabKey = 'dashboard') {
  activeModalTabContext = sourceTabKey;
  const modal = document.getElementById('global-event-modal');
  if (!modal) return;

  // Refresh official events in background if missing, old schema, or older than 6 hours
  const fetchedAtMs = (officialEventNewsCache?.fetchedAt || 0) * 1000;
  const isStale = !officialEventNewsCache
    || (officialEventNewsCache.schemaVersion || 1) < OFFICIAL_EVENTS_MIN_SCHEMA
    || !Array.isArray(officialEventNewsCache.events)
    || officialEventNewsCache.events.length === 0
    || (Date.now() - fetchedAtMs) > (6 * 3600 * 1000);
  if (isStale && !officialEventNewsLoading) {
    fetchOfficialEventNews(false);
  }

  renderModalBody();
  modal.style.display = 'flex';
  modal.classList.remove('hidden');
}

/**
 * Closes the Global Event Planner modal.
 */
export function closeEventPlannerModal() {
  const modal = document.getElementById('global-event-modal');
  if (!modal) return;
  modal.style.display = 'none';
  modal.classList.add('hidden');
}

/**
 * Re-renders the entire body of the Global Event Modal based on live state.
 */
function renderModalBody() {
  const cfg = getGlobalEventConfig();
  const overrides = getTabEventOverrides();
  const savedPresets = loadSavedEventPresets();

  // 1. Clean 3-Mode Switcher: Standard | Current Event | Custom (+ saved presets if any)
  const presetPills = document.getElementById('modal-event-preset-pills');
  if (presetPills) {
    const allOfficial = officialEventNewsCache?.events || [];
    const currentOfficial = resolveCurrentOfficialEntry(allOfficial);
    const isStandard = !isEventActive(cfg) || cfg.presetId === 'standard';
    const isOfficialActive = !isStandard && !!getActiveOfficialEvent(cfg);
    const isCustomActive = !isStandard && !isOfficialActive && !String(cfg.presetId || '').startsWith('saved:');

    let html = `
      <button type="button" class="toggle-btn ${isStandard ? 'active' : ''}" data-ep-mode="standard" title="No event modifiers active">Standard</button>
      <button type="button" class="toggle-btn ${isOfficialActive ? 'active' : ''}" data-ep-mode="current" title="${currentOfficial ? `Enable ${String(currentOfficial.title || 'Current Event').replace(/"/g, '&quot;')}` : 'Enable current official event'}">Current Event</button>
      <button type="button" class="toggle-btn ${isCustomActive ? 'active' : ''}" data-ep-mode="custom" title="Configure custom event modifiers below">Custom</button>
    `;
    if (savedPresets.length > 0) {
      html += savedPresets.map(p => {
        const val = `saved:${p.id}`;
        return `<button type="button" class="toggle-btn ${cfg.presetId === val ? 'active' : ''}" data-ep-preset="${val}">${p.name}</button>`;
      }).join('');
    }
    presetPills.innerHTML = html;
    presetPills.querySelectorAll('[data-ep-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.epMode;
        if (mode === 'standard') {
          commitEventConfigUpdate(createDefaultEventConfig(), { presetId: 'standard' }, true);
        } else if (mode === 'current') {
          if (currentOfficial && currentOfficial.config) {
            const nextCfg = normalizeEventConfig(currentOfficial.config);
            commitEventConfigUpdate(nextCfg, { presetId: nextCfg.presetId }, true);
          } else {
            fetchOfficialEventNews(true).then(() => renderModalBody());
          }
        } else if (mode === 'custom') {
          handlePresetSelection('custom');
        }
      });
    });
    presetPills.querySelectorAll('[data-ep-preset]').forEach(btn => {
      btn.addEventListener('click', () => handlePresetSelection(btn.dataset.epPreset));
    });
  }

  // 2. Preset summary chip preview in modal header
  const summaryStrip = document.getElementById('modal-event-summary-strip');
  if (summaryStrip) {
    const chipsHtml = renderCompactSummaryChipsHtml(cfg);
    if (chipsHtml) {
      summaryStrip.innerHTML = chipsHtml;
    } else {
      summaryStrip.innerHTML = `<span class="ev-chip-muted">Standard baseline (no event modifiers active)</span>`;
    }
  }
  renderOfficialEventsPanel();

  // 3. Reset Button
  const resetBtn = document.getElementById('modal-event-reset-btn');
  if (resetBtn) {
    resetBtn.style.display = isEventActive(cfg) ? 'inline-flex' : 'none';
    resetBtn.onclick = () => {
      const standardCfg = createDefaultEventConfig();
      commitEventConfigUpdate(standardCfg, { source: 'reset' }, true);
    };
  }

  // 4. Per-Tab Scope Toggles Bar (Compact inline segmented chips)
  const scopeToggles = document.getElementById('modal-event-scope-toggles');
  if (scopeToggles) {
    scopeToggles.innerHTML = EVENT_TAB_KEYS.map(k => {
      const isEnabled = overrides[k] !== false;
      const isCurrentContext = k === activeModalTabContext;
      return `
        <button type="button" class="modal-scope-chip ${isEnabled ? 'active' : 'paused'} ${isCurrentContext ? 'scope-focus' : ''}" 
                data-tab="${k}"
                onclick="window.toggleTabEventScope('${k}')" 
                title="${isEnabled ? 'Active' : 'Paused'} on ${TAB_LABELS[k]} (click to toggle)">
          <span class="scope-dot ${isEnabled ? 'dot-active' : 'dot-inactive'}"></span>
          <span class="scope-name">${TAB_LABELS[k]}</span>
          <span class="scope-status ${isEnabled ? 'on' : 'off'}">${isEnabled ? 'Active' : 'Paused'}</span>
        </button>
      `;
    }).join('');
  }

  window.toggleTabEventScope = (tabKey) => {
    const cur = isTabEventEnabled(tabKey);
    commitTabScopeUpdate(tabKey, !cur, { source: 'scopeToggle' }, true);
  };

  window.handleScopeCheckboxChange = (tabKey, checked) => {
    commitTabScopeUpdate(tabKey, checked, { source: 'scopeToggle' }, true);
  };

  // 5. Render RaenonX-Style Event Bonus Matrix
  renderRaenonXEventMatrix(cfg);

  // 6. Custom Preset Save / Delete Controls
  const presetNameInput = document.getElementById('modal-custom-preset-name');
  const savePresetBtn = document.getElementById('modal-save-preset-btn');
  const deletePresetBtn = document.getElementById('modal-delete-preset-btn');

  if (savePresetBtn && presetNameInput) {
    savePresetBtn.onclick = () => {
      const name = (presetNameInput.value || '').trim();
      if (!name) return;
      const saved = saveCustomEventPreset(name, cfg);
      cfg.presetId = `saved:${saved.id}`;
      presetNameInput.value = '';
      commitEventConfigUpdate(cfg, { source: 'savePreset' }, true);
    };
  }

  if (deletePresetBtn) {
    const isSaved = (cfg.presetId || '').startsWith('saved:');
    deletePresetBtn.style.display = isSaved ? 'inline-flex' : 'none';
    deletePresetBtn.onclick = () => {
      const cleanId = cfg.presetId.slice('saved:'.length);
      deleteCustomEventPreset(cleanId);
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'deletePreset' }, true);
    };
  }
}

/**
 * Handles preset dropdown selection.
 */
function handlePresetSelection(presetId) {
  const currentCfg = getGlobalEventConfig();
  const nextCfg = buildPresetEventConfig(presetId, currentCfg, loadSavedEventPresets());
  activeMatrixRuleIdx = 0;
  commitEventConfigUpdate(nextCfg, { source: 'presetSelect', presetId }, true);
}

function ensureEditableRule(cfg) {
  if (!Array.isArray(cfg.rules)) cfg.rules = [];
  if (cfg.rules.length === 0) {
    cfg.rules.push(createEmptyRule({ targetMode: 'all' }));
    activeMatrixRuleIdx = 0;
  }
  if (activeMatrixRuleIdx >= cfg.rules.length || activeMatrixRuleIdx < 0) {
    activeMatrixRuleIdx = 0;
  }
  return cfg.rules[activeMatrixRuleIdx];
}

function getPreviewRule(cfg) {
  if (!Array.isArray(cfg.rules) || cfg.rules.length === 0) {
    return createEmptyRule({ targetMode: 'all' });
  }
  if (activeMatrixRuleIdx >= cfg.rules.length || activeMatrixRuleIdx < 0) {
    activeMatrixRuleIdx = 0;
  }
  return cfg.rules[activeMatrixRuleIdx];
}

/**
 * Renders the RaenonX-style row-by-row Event Bonus Matrix inside #global-event-matrix-body.
 */
function renderRaenonXEventMatrix(cfg) {
  const container = document.getElementById('global-event-matrix-body');
  if (!container) return;

  const rule = getPreviewRule(cfg);
  const cook = cfg.cooking || { dishStrengthMult: 1.0, potSizeMult: 1.0, potFlatBonus: 0, basePotSize: 87, bonusMealEnergy: false };
  const res = cfg.research || { candyMult: 1.0, dreamShardMult: 1.0, sleepExpMult: 1.0, drowsyPowerMult: 1.0, candyBoostMode: 'none' };
  const ov = cfg.berryOverride || { enabled: false, useExpertSlots: false, pinnedBerries: [], expertMainBerry: '', expertSubBerries: [] };

  const bStrMult = Number(rule.berryStrengthMult) || 1.0;
  const cDishMult = Number(cook.dishStrengthMult) || 1.0;
  const featIng = String(cook.featuredIngredient || '');
  const featDishMult = Number(cook.featuredIngDishMult) || 1.0;
  const extraTastyBonus = Number(cook.extraTastyChanceBonus) || 0;
  const sEffMult = Number(rule.skillEffectMult) || 1.0;
  const extraBerry = Number(rule.extraBerryDrop) || 0;
  const extraIng = Number(rule.extraIngDrop) || 0;
  const extraSpecIng = String(rule.extraSpecificIng || '');
  const extraSpecQty = Number(rule.extraSpecificIngQty) || 0;
  const potMult = Number(cook.potSizeMult) || 1.0;
  const potFlat = Number(cook.potFlatBonus) || 0;
  const basePotSize = Math.max(21, Math.min(87, Number(cook.basePotSize) || 87));
  const mealEn = !!cook.bonusMealEnergy;
  const forcedCat = String(cook.forcedDishCategory || '');
  const carryBonus = Number(rule.carryLimitBonus) || 0;
  const carryMult = Number(rule.carryLimitMult) || 1.0;
  const speedMult = Number(rule.helpingSpeedMult) || 1.0;
  const sRateMult = Number(rule.skillTriggerMult) || 1.0;
  const sLvlBoost = Number(rule.skillLevelBoost) || 0;
  const sTarget = rule.skillEffectTarget || 'all';

  const ruleTabsHtml = (Array.isArray(cfg.rules) && cfg.rules.length > 1)
    ? `
      <div class="rx-rule-tabs-bar">
        ${cfg.rules.map((r, idx) => `
          <button type="button" class="rx-rule-tab-btn ${idx === activeMatrixRuleIdx ? 'active' : ''}" data-rule-tab="${idx}">
            Rule #${idx + 1} (${r.targetMode === 'all' ? 'All' : r.targetMode === 'berry_type' ? 'Berry' : r.targetMode === 'specialty' ? 'Specialty' : 'Skill'})
          </button>
        `).join('')}
        <button type="button" class="rx-rule-tab-btn add" id="rx-add-rule-tab-btn" title="Add another targeted rule">+ Rule</button>
        <button type="button" class="rx-rule-tab-btn del" id="rx-del-rule-tab-btn" title="Delete current rule">&times;</button>
      </div>
    `
    : `
      <button type="button" class="rx-add-rule-mini-btn" id="rx-add-rule-tab-btn" title="Add an additional targeted helper bonus rule">+ Add Rule</button>
    `;

  let targetSubRowHtml = '';
  if (rule.targetMode === 'berry_type') {
    const selBerries = Array.isArray(rule.berries) ? rule.berries : [];
    targetSubRowHtml = `
      <div class="rx-sub-picker-grid">
        ${TYPE_BERRY_LIST.map(item => {
          const isSel = selBerries.includes(item.berry);
          return `
            <button type="button" class="rx-berry-icon-pill ${isSel ? 'active' : ''}" data-action="toggle-rule-berry" data-val="${item.berry}" title="${item.berry} Berry">
              <img src="assets/berries/${item.berry.toLowerCase()}.png" alt="${item.berry}" draggable="false" />
            </button>
          `;
        }).join('')}
      </div>
    `;
  } else if (rule.targetMode === 'specialty') {
    const selSpecs = Array.isArray(rule.specialties) ? rule.specialties : [];
    const specs = [
      { name: 'Berries', cls: 'spec-berry' },
      { name: 'Ingredients', cls: 'spec-ing' },
      { name: 'Skills', cls: 'spec-skill' },
      { name: 'All', cls: 'spec-all' }
    ];
    targetSubRowHtml = `
      <div class="rx-sub-picker-row">
        ${specs.map(sp => `
          <button type="button" class="rx-pill-btn ${selSpecs.includes(sp.name) ? 'active' : ''}" data-action="toggle-rule-spec" data-val="${sp.name}">
            <img src="${SPECIALTY_ICON_MAP[sp.name]}" class="rx-pill-icon ${sp.cls}" alt="" />
            <span>${sp.name}</span>
          </button>
        `).join('')}
      </div>
    `;
  } else if (rule.targetMode === 'skill_effect') {
    const selEffs = Array.isArray(rule.skillEffects) ? rule.skillEffects : ['ingredients'];
    targetSubRowHtml = `
      <div class="rx-sub-picker-row">
        ${SKILL_EFFECT_OPTIONS.map(opt => `
          <button type="button" class="rx-pill-btn ${selEffs.includes(opt.id) ? 'active' : ''}" data-action="toggle-rule-eff" data-val="${opt.id}">
            ${SKILL_EFFECT_ICON_MAP[opt.id] ? `<img src="${SKILL_EFFECT_ICON_MAP[opt.id]}" class="rx-pill-icon" alt="" />` : ''}
            <span>${opt.label}</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  let eventBerrySubHtml = '';
  if (ov.enabled) {
    eventBerrySubHtml = `
      <div class="rx-event-berry-drawer">
        <div class="rx-event-berry-top">
          <span class="rx-sub-caption">Tap berry icons to pin favorite berries:</span>
          <label class="rx-expert-chk">
            <input type="checkbox" id="rx-expert-berry-toggle" ${ov.useExpertSlots ? 'checked' : ''} />
            <span>Expert Mode (2.4x Main / 2.0x Sub)</span>
          </label>
        </div>
        <div class="rx-sub-picker-grid">
          ${TYPE_BERRY_LIST.map(item => {
            let isSel = false;
            let badgeHtml = '';
            let badgeCls = '';
            if (ov.useExpertSlots) {
              if (ov.expertMainBerry === item.berry) {
                isSel = true;
                badgeHtml = '<span class="rx-berry-tag main">2.4x</span>';
                badgeCls = 'expert-main';
              } else if ((ov.expertSubBerries || []).includes(item.berry)) {
                isSel = true;
                badgeHtml = '<span class="rx-berry-tag sub">2.0x</span>';
                badgeCls = 'expert-sub';
              }
            } else {
              isSel = (ov.pinnedBerries || []).includes(item.berry);
            }
            return `
              <button type="button" class="rx-berry-icon-pill ${isSel ? 'active ' + badgeCls : ''}" data-action="toggle-pin-berry" data-val="${item.berry}" title="${item.berry} Berry">
                <img src="assets/berries/${item.berry.toLowerCase()}.png" alt="${item.berry}" draggable="false" />
                ${badgeHtml}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  const pinnedCount = ov.useExpertSlots
    ? ((ov.expertMainBerry ? 1 : 0) + (ov.expertSubBerries?.length || 0))
    : (ov.pinnedBerries?.length || 0);

  const prevScrollTop = container.scrollTop;
  container.innerHTML = `
    <!-- Target Scope Row -->
    <div class="rx-event-row target-row">
      <div class="rx-row-label">
        ${renderIcon('sliders', { size: 14, className: 'icon-purple' })}
        <span>Helper Target</span>
      </div>
      <div class="rx-row-controls">
        <div class="rx-pills-strip">
          <button type="button" class="rx-pill-btn ${rule.targetMode === 'all' ? 'active-base' : ''}" data-action="target-mode" data-val="all"><img src="${SPECIALTY_ICON_MAP.All}" class="rx-pill-icon spec-all" alt="" /><span>All Pokémon</span></button>
          <button type="button" class="rx-pill-btn ${rule.targetMode === 'berry_type' ? 'active' : ''}" data-action="target-mode" data-val="berry_type"><img src="${SPECIALTY_ICON_MAP.Berries}" class="rx-pill-icon spec-berry" alt="" /><span>By Berry</span></button>
          <button type="button" class="rx-pill-btn ${rule.targetMode === 'specialty' ? 'active' : ''}" data-action="target-mode" data-val="specialty"><img src="${SPECIALTY_ICON_MAP.Ingredients}" class="rx-pill-icon spec-ing" alt="" /><span>By Specialty</span></button>
          <button type="button" class="rx-pill-btn ${rule.targetMode === 'skill_effect' ? 'active' : ''}" data-action="target-mode" data-val="skill_effect"><img src="${SPECIALTY_ICON_MAP.Skills}" class="rx-pill-icon spec-skill" alt="" /><span>By Skill Effect</span></button>
          ${ruleTabsHtml}
        </div>
        ${targetSubRowHtml}
      </div>
    </div>

    <!-- 1. Berry Strength Multiplier -->
    <div class="rx-event-row">
      <div class="rx-row-label">
        <img src="assets/icons/Sleep_Berry_Icon_S.png" class="ta-dock-icon" alt="" />
        <span>Berry</span>
      </div>
      <div class="rx-row-controls">
        <div class="rx-pills-strip">
          <button type="button" class="rx-pill-btn ${Math.abs(bStrMult - 1.0) < 0.01 ? 'active-base' : ''}" data-action="rule-num" data-field="berryStrengthMult" data-val="1">Base (1.00x)</button>
          <button type="button" class="rx-pill-btn ${Math.abs(bStrMult - 1.25) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="berryStrengthMult" data-val="1.25">1.25x</button>
          <button type="button" class="rx-pill-btn ${Math.abs(bStrMult - 1.5) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="berryStrengthMult" data-val="1.5">1.50x</button>
          <button type="button" class="rx-pill-btn ${Math.abs(bStrMult - 2.0) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="berryStrengthMult" data-val="2">2.00x</button>
        </div>
      </div>
    </div>

    <!-- 2. Cooking Dish Multiplier, Featured Ingredient Dish & Extra Tasty Chance -->
    <div class="rx-event-row pot-row">
      <div class="rx-row-label">
        <img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-dock-icon" alt="" />
        <span>Cooking</span>
      </div>
      <div class="rx-row-controls rx-dual-subrows">
        <div class="rx-subrow">
          <span class="rx-subrow-lbl">All Dishes</span>
          <div class="rx-pills-strip">
            <button type="button" class="rx-pill-btn ${Math.abs(cDishMult - 1.0) < 0.01 ? 'active-base' : ''}" data-action="cook-num" data-field="dishStrengthMult" data-val="1">Base (1.00x)</button>
            <button type="button" class="rx-pill-btn ${Math.abs(cDishMult - 1.25) < 0.01 ? 'active' : ''}" data-action="cook-num" data-field="dishStrengthMult" data-val="1.25">1.25x</button>
            <button type="button" class="rx-pill-btn ${Math.abs(cDishMult - 1.5) < 0.01 ? 'active' : ''}" data-action="cook-num" data-field="dishStrengthMult" data-val="1.5">1.50x</button>
            <button type="button" class="rx-pill-btn ${Math.abs(cDishMult - 2.0) < 0.01 ? 'active' : ''}" data-action="cook-num" data-field="dishStrengthMult" data-val="2">2.00x</button>
          </div>
        </div>
        <div class="rx-subrow">
          <span class="rx-subrow-lbl">Featured Ing</span>
          <div style="display:flex; flex-direction:column; gap:5px; flex:1;">
            <div class="rx-pills-strip">
              <button type="button" class="rx-pill-btn ${!featIng ? 'active-base' : ''}" data-action="toggle-featured-ing" data-val="">None</button>
              <button type="button" class="rx-pill-btn ${!featIng || Math.abs(featDishMult - 1.0) < 0.01 ? 'active-base' : ''}" data-action="cook-num" data-field="featuredIngDishMult" data-val="1">1.00x</button>
              <button type="button" class="rx-pill-btn ${featIng && Math.abs(featDishMult - 1.25) < 0.01 ? 'active' : ''}" data-action="cook-num" data-field="featuredIngDishMult" data-val="1.25">1.25x</button>
              <button type="button" class="rx-pill-btn ${featIng && Math.abs(featDishMult - 1.5) < 0.01 ? 'active' : ''}" data-action="cook-num" data-field="featuredIngDishMult" data-val="1.5">1.50x</button>
              <button type="button" class="rx-pill-btn ${featIng && Math.abs(featDishMult - 2.0) < 0.01 ? 'active' : ''}" data-action="cook-num" data-field="featuredIngDishMult" data-val="2">2.00x</button>
            </div>
            <div class="rx-sub-picker-grid">
              ${CANONICAL_EVENT_INGREDIENTS.map(ing => `
                <button type="button" class="rx-berry-icon-pill ${featIng === ing ? 'active' : ''}" data-action="toggle-featured-ing" data-val="${ing}" title="${ing} (${featIng === ing ? 'Selected' : 'Click to set as Featured Dish Ingredient'})">
                  <img src="${getIngIconPath(ing)}" alt="${ing}" draggable="false" />
                </button>
              `).join('')}
            </div>
          </div>
        </div>
        <div class="rx-subrow">
          <span class="rx-subrow-lbl">Extra Tasty +</span>
          <div class="rx-pills-strip">
            <button type="button" class="rx-pill-btn ${Math.abs(extraTastyBonus) < 0.001 ? 'active-base' : ''}" data-action="cook-num" data-field="extraTastyChanceBonus" data-val="0">Base (+0%)</button>
            <button type="button" class="rx-pill-btn ${Math.abs(extraTastyBonus - 0.05) < 0.005 ? 'active' : ''}" data-action="cook-num" data-field="extraTastyChanceBonus" data-val="0.05">+5%</button>
            <button type="button" class="rx-pill-btn ${Math.abs(extraTastyBonus - 0.10) < 0.005 ? 'active' : ''}" data-action="cook-num" data-field="extraTastyChanceBonus" data-val="0.10">+10%</button>
            <button type="button" class="rx-pill-btn ${Math.abs(extraTastyBonus - 0.20) < 0.005 ? 'active' : ''}" data-action="cook-num" data-field="extraTastyChanceBonus" data-val="0.20">+20%</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. Skill Output Multiplier -->
    <div class="rx-event-row">
      <div class="rx-row-label">
        <img src="assets/icons/120px-Sleep_Skill_Charge_Strength_S.png" class="ta-dock-icon" alt="" />
        <span>Skill</span>
      </div>
      <div class="rx-row-controls">
        <div class="rx-pills-strip">
          <button type="button" class="rx-pill-btn ${Math.abs(sEffMult - 1.0) < 0.01 ? 'active-base' : ''}" data-action="rule-num" data-field="skillEffectMult" data-val="1">Base (1.00x)</button>
          <button type="button" class="rx-pill-btn ${Math.abs(sEffMult - 1.25) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="skillEffectMult" data-val="1.25">1.25x</button>
          <button type="button" class="rx-pill-btn ${Math.abs(sEffMult - 1.4) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="skillEffectMult" data-val="1.4">1.40x</button>
          <button type="button" class="rx-pill-btn ${Math.abs(sEffMult - 1.5) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="skillEffectMult" data-val="1.5">1.50x</button>
          <button type="button" class="rx-pill-btn ${Math.abs(sEffMult - 2.0) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="skillEffectMult" data-val="2">2.00x</button>
        </div>
      </div>
    </div>

    <!-- 4. Event Berry Override (Icons Only) -->
    <div class="rx-event-row">
      <div class="rx-row-label">
        <img src="assets/icons/Sleep_Berry_Icon_S.png" class="ta-dock-icon" alt="" />
        <span>Event Berry</span>
      </div>
      <div class="rx-row-controls">
        <div class="rx-pills-strip">
          <button type="button" class="rx-pill-btn ${!ov.enabled ? 'active-base' : ''}" data-action="event-berry-mode" data-val="base">Base (Island)</button>
          <button type="button" class="rx-pill-btn ${ov.enabled ? 'active' : ''}" data-action="event-berry-mode" data-val="custom">Custom Pin (${pinnedCount > 0 ? pinnedCount + ' pinned' : '-'})</button>
        </div>
        ${eventBerrySubHtml}
      </div>
    </div>

    <!-- 5. Berry Count + -->
    <div class="rx-event-row">
      <div class="rx-row-label">
        <img src="assets/icons/Sleep_Berry_Icon_S.png" class="ta-dock-icon" alt="" />
        <span>Berry Count +</span>
      </div>
      <div class="rx-row-controls">
        <div class="rx-pills-strip">
          <button type="button" class="rx-pill-btn ${extraBerry === 0 ? 'active-base' : ''}" data-action="rule-num" data-field="extraBerryDrop" data-val="0">Base (+0)</button>
          <button type="button" class="rx-pill-btn ${extraBerry === 1 ? 'active' : ''}" data-action="rule-num" data-field="extraBerryDrop" data-val="1">Custom (+1)</button>
          <button type="button" class="rx-pill-btn ${extraBerry === 2 ? 'active' : ''}" data-action="rule-num" data-field="extraBerryDrop" data-val="2">Custom (+2)</button>
        </div>
      </div>
    </div>

    <!-- 6. Ingredient Count + (Slot Bonus & Extra Specific Ingredient) -->
    <div class="rx-event-row pot-row">
      <div class="rx-row-label">
        <img src="assets/icons/Sleep_Ingredient_Icon_S.png" class="ta-dock-icon" alt="" />
        <span>Ingredient Count +</span>
      </div>
      <div class="rx-row-controls rx-dual-subrows">
        <div class="rx-subrow">
          <span class="rx-subrow-lbl">Slot Bonus</span>
          <div class="rx-pills-strip">
            <button type="button" class="rx-pill-btn ${extraIng === 0 ? 'active-base' : ''}" data-action="rule-num" data-field="extraIngDrop" data-val="0">Base (+0)</button>
            <button type="button" class="rx-pill-btn ${extraIng === 1 ? 'active' : ''}" data-action="rule-num" data-field="extraIngDrop" data-val="1">Default (+1)</button>
            <button type="button" class="rx-pill-btn ${extraIng === 2 ? 'active' : ''}" data-action="rule-num" data-field="extraIngDrop" data-val="2">Custom (+2)</button>
          </div>
        </div>
        <div class="rx-subrow">
          <span class="rx-subrow-lbl">Specific Ing</span>
          <div style="display:flex; flex-direction:column; gap:5px; flex:1;">
            <div class="rx-pills-strip">
              <button type="button" class="rx-pill-btn ${!extraSpecIng ? 'active-base' : ''}" data-action="toggle-extra-spec-ing" data-val="">None</button>
              <button type="button" class="rx-pill-btn ${!extraSpecIng || extraSpecQty === 0 ? 'active-base' : ''}" data-action="rule-num" data-field="extraSpecificIngQty" data-val="0">Base (+0)</button>
              <button type="button" class="rx-pill-btn ${extraSpecIng && extraSpecQty === 1 ? 'active' : ''}" data-action="rule-num" data-field="extraSpecificIngQty" data-val="1">+1</button>
              <button type="button" class="rx-pill-btn ${extraSpecIng && extraSpecQty === 2 ? 'active' : ''}" data-action="rule-num" data-field="extraSpecificIngQty" data-val="2">+2</button>
            </div>
            <div class="rx-sub-picker-grid">
              ${CANONICAL_EVENT_INGREDIENTS.map(ing => `
                <button type="button" class="rx-berry-icon-pill ${extraSpecIng === ing ? 'active' : ''}" data-action="toggle-extra-spec-ing" data-val="${ing}" title="${ing} (${extraSpecIng === ing ? 'Selected' : 'Click to drop +' + (extraSpecQty || 1) + ' per regular ing help'})">
                  <img src="${getIngIconPath(ing)}" alt="${ing}" draggable="false" />
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 7. Pot Capacity (Multiplier & Flat Bonus) -->
    <div class="rx-event-row pot-row">
      <div class="rx-row-label">
        <img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-dock-icon" alt="" />
        <span>Pot Capacity</span>
      </div>
      <div class="rx-row-controls rx-dual-subrows">
        <div class="rx-subrow">
          <span class="rx-subrow-lbl">Multiplier</span>
          <div class="rx-pills-strip">
            <button type="button" class="rx-pill-btn ${Math.abs(potMult - 1.0) < 0.01 ? 'active-base' : ''}" data-action="cook-num" data-field="potSizeMult" data-val="1">Base (1.00x)</button>
            <button type="button" class="rx-pill-btn ${Math.abs(potMult - 1.5) < 0.01 ? 'active' : ''}" data-action="cook-num" data-field="potSizeMult" data-val="1.5">1.50x</button>
            <button type="button" class="rx-pill-btn ${Math.abs(potMult - 2.0) < 0.01 ? 'active' : ''}" data-action="cook-num" data-field="potSizeMult" data-val="2">2.00x</button>
            <button type="button" class="rx-pill-btn ${Math.abs(potMult - 3.0) < 0.01 ? 'active' : ''}" data-action="cook-num" data-field="potSizeMult" data-val="3">3.00x</button>
            <button type="button" class="rx-pill-btn ${Math.abs(potMult - 4.0) < 0.01 ? 'active' : ''}" data-action="cook-num" data-field="potSizeMult" data-val="4">4.00x Sun</button>
          </div>
        </div>
        <div class="rx-subrow">
          <span class="rx-subrow-lbl">Flat Bonus</span>
          <div class="rx-pills-strip">
            <button type="button" class="rx-pill-btn ${potFlat === 0 ? 'active-base' : ''}" data-action="cook-num" data-field="potFlatBonus" data-val="0">Base (+0)</button>
            <button type="button" class="rx-pill-btn ${potFlat === 10 ? 'active' : ''}" data-action="cook-num" data-field="potFlatBonus" data-val="10">+10</button>
            <button type="button" class="rx-pill-btn ${potFlat === 20 ? 'active' : ''}" data-action="cook-num" data-field="potFlatBonus" data-val="20">+20</button>
            <button type="button" class="rx-pill-btn ${potFlat === 30 ? 'active' : ''}" data-action="cook-num" data-field="potFlatBonus" data-val="30">+30</button>
            <span class="rx-inline-base-pot">
              <label for="modal-base-pot-input">Base Pot (21–87):</label>
              <input type="number" id="modal-base-pot-input" min="21" max="87" value="${basePotSize}" />
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 8. Meal Energy Recovery -->
    <div class="rx-event-row">
      <div class="rx-row-label">
        <img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-dock-icon" alt="" />
        <span>Meal Energy Recovery</span>
      </div>
      <div class="rx-row-controls">
        <div class="rx-pills-strip">
          <button type="button" class="rx-pill-btn ${!mealEn ? 'active-base' : ''}" data-action="meal-energy" data-val="0">Base (0)</button>
          <button type="button" class="rx-pill-btn ${mealEn ? 'active' : ''}" data-action="meal-energy" data-val="1">+5 / meal (+15/d)</button>
        </div>
      </div>
    </div>

    <!-- 9. Carry Limit -->
    <div class="rx-event-row">
      <div class="rx-row-label">
        <img src="assets/icons/Sleep_Help_Icon_S.png" class="ta-dock-icon" alt="" />
        <span>Carry Limit</span>
      </div>
      <div class="rx-row-controls">
        <div class="rx-pills-strip">
          <button type="button" class="rx-pill-btn ${carryBonus === 0 ? 'active-base' : ''}" data-action="rule-num" data-field="carryLimitBonus" data-val="0">Base (+0)</button>
          <button type="button" class="rx-pill-btn ${carryBonus === 5 ? 'active' : ''}" data-action="rule-num" data-field="carryLimitBonus" data-val="5">+5</button>
          <button type="button" class="rx-pill-btn ${carryBonus === 10 ? 'active' : ''}" data-action="rule-num" data-field="carryLimitBonus" data-val="10">+10</button>
          <button type="button" class="rx-pill-btn ${carryBonus === 15 ? 'active' : ''}" data-action="rule-num" data-field="carryLimitBonus" data-val="15">+15</button>
          <button type="button" class="rx-pill-btn ${carryBonus === 20 ? 'active' : ''}" data-action="rule-num" data-field="carryLimitBonus" data-val="20">+20</button>
          <button type="button" class="rx-pill-btn ${Math.abs(carryMult - 1.5) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="carryLimitMult" data-val="${Math.abs(carryMult - 1.5) < 0.01 ? '1' : '1.5'}" title="Toggle 1.5x Carry Limit Multiplier (e.g. Buncha Berries Week)">1.5x Mult</button>
        </div>
      </div>
    </div>

    <!-- 9b. Helping Speed Multiplier -->
    <div class="rx-event-row">
      <div class="rx-row-label">
        <img src="assets/icons/Sleep_Help_Icon_S.png" class="ta-dock-icon" alt="" />
        <span>Helping Speed</span>
      </div>
      <div class="rx-row-controls">
        <div class="rx-pills-strip">
          <button type="button" class="rx-pill-btn ${Math.abs(speedMult - 1.0) < 0.01 ? 'active-base' : ''}" data-action="rule-num" data-field="helpingSpeedMult" data-val="1">Base (1.00x)</button>
          <button type="button" class="rx-pill-btn ${Math.abs(speedMult - 1.1) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="helpingSpeedMult" data-val="1.1">1.10x</button>
          <button type="button" class="rx-pill-btn ${Math.abs(speedMult - 1.2) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="helpingSpeedMult" data-val="1.2">1.20x</button>
          <button type="button" class="rx-pill-btn ${Math.abs(speedMult - 1.25) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="helpingSpeedMult" data-val="1.25">1.25x</button>
        </div>
      </div>
    </div>

    <!-- 9c. Forced Dish Category Lock -->
    <div class="rx-event-row">
      <div class="rx-row-label">
        <img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-dock-icon" alt="" />
        <span>Event Dish Type</span>
      </div>
      <div class="rx-row-controls">
        <div class="rx-pills-strip">
          <button type="button" class="rx-pill-btn ${forcedCat === '' ? 'active-base' : ''}" data-action="cook-str" data-field="forcedDishCategory" data-val="">Auto</button>
          <button type="button" class="rx-pill-btn ${forcedCat === 'ALL' ? 'active' : ''}" data-action="cook-str" data-field="forcedDishCategory" data-val="ALL">All Dishes</button>
          <button type="button" class="rx-pill-btn ${forcedCat === 'Curry' ? 'active' : ''}" data-action="cook-str" data-field="forcedDishCategory" data-val="Curry">Curries</button>
          <button type="button" class="rx-pill-btn ${forcedCat === 'Salad' ? 'active' : ''}" data-action="cook-str" data-field="forcedDishCategory" data-val="Salad">Salads</button>
          <button type="button" class="rx-pill-btn ${forcedCat === 'Dessert' ? 'active' : ''}" data-action="cook-str" data-field="forcedDishCategory" data-val="Dessert">Desserts</button>
        </div>
      </div>
    </div>

    <!-- 10. Skill Rate ^ -->
    <div class="rx-event-row">
      <div class="rx-row-label">
        <img src="assets/icons/120px-Sleep_Skill_Charge_Strength_S.png" class="ta-dock-icon" alt="" />
        <span>Skill Rate ^</span>
      </div>
      <div class="rx-row-controls">
        <div class="rx-pills-strip">
          <button type="button" class="rx-pill-btn ${Math.abs(sRateMult - 1.0) < 0.01 ? 'active-base' : ''}" data-action="rule-num" data-field="skillTriggerMult" data-val="1">Base (1.00x)</button>
          <button type="button" class="rx-pill-btn ${Math.abs(sRateMult - 1.25) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="skillTriggerMult" data-val="1.25">1.25x</button>
          <button type="button" class="rx-pill-btn ${Math.abs(sRateMult - 1.5) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="skillTriggerMult" data-val="1.5">1.50x</button>
          <button type="button" class="rx-pill-btn ${Math.abs(sRateMult - 2.0) < 0.01 ? 'active' : ''}" data-action="rule-num" data-field="skillTriggerMult" data-val="2">2.00x</button>
        </div>
      </div>
    </div>

    <!-- 11. Skill Level ^ -->
    <div class="rx-event-row">
      <div class="rx-row-label">
        <img src="assets/main_skill_seed.png" class="ta-dock-icon" alt="" />
        <span>Skill Level ^</span>
      </div>
      <div class="rx-row-controls">
        <div class="rx-pills-strip">
          <button type="button" class="rx-pill-btn ${sLvlBoost === 0 ? 'active-base' : ''}" data-action="rule-num" data-field="skillLevelBoost" data-val="0">Base (+0)</button>
          <button type="button" class="rx-pill-btn ${sLvlBoost === 1 ? 'active' : ''}" data-action="rule-num" data-field="skillLevelBoost" data-val="1">+1</button>
          <button type="button" class="rx-pill-btn ${sLvlBoost === 2 ? 'active' : ''}" data-action="rule-num" data-field="skillLevelBoost" data-val="2">+2</button>
          <button type="button" class="rx-pill-btn ${sLvlBoost === 3 ? 'active' : ''}" data-action="rule-num" data-field="skillLevelBoost" data-val="3">+3</button>
          <button type="button" class="rx-pill-btn ${sLvlBoost === 5 ? 'active' : ''}" data-action="rule-num" data-field="skillLevelBoost" data-val="5">+5</button>
        </div>
      </div>
    </div>

    <!-- 12. Skill Effect Boost ^ Target -->
    <div class="rx-event-row">
      <div class="rx-row-label">
        <img src="assets/icons/Sleep_Tasty_Icon_S.png" class="ta-dock-icon" alt="" />
        <span>Skill Effect Boost ^</span>
      </div>
      <div class="rx-row-controls">
        <div class="rx-pills-strip">
          <button type="button" class="rx-pill-btn ${sTarget === 'all' ? 'active-base' : ''}" data-action="rule-str" data-field="skillEffectTarget" data-val="all"><img src="${SKILL_EFFECT_ICON_MAP.all}" class="rx-pill-icon spec-skill" alt="" /><span>All Skills</span></button>
          <button type="button" class="rx-pill-btn ${sTarget === 'ingredients' ? 'active' : ''}" data-action="rule-str" data-field="skillEffectTarget" data-val="ingredients"><img src="${SKILL_EFFECT_ICON_MAP.ingredients}" class="rx-pill-icon" alt="" /><span>Ing Skills</span></button>
          <button type="button" class="rx-pill-btn ${sTarget === 'energy' ? 'active' : ''}" data-action="rule-str" data-field="skillEffectTarget" data-val="energy"><img src="${SKILL_EFFECT_ICON_MAP.energy}" class="rx-pill-icon" alt="" /><span>Energy Skills</span></button>
          <button type="button" class="rx-pill-btn ${sTarget === 'berries' ? 'active' : ''}" data-action="rule-str" data-field="skillEffectTarget" data-val="berries"><img src="${SKILL_EFFECT_ICON_MAP.berries}" class="rx-pill-icon" alt="" /><span>Berry Skills</span></button>
          <button type="button" class="rx-pill-btn ${sTarget === 'strength' ? 'active' : ''}" data-action="rule-str" data-field="skillEffectTarget" data-val="strength"><img src="${SKILL_EFFECT_ICON_MAP.strength}" class="rx-pill-icon" alt="" /><span>Strength</span></button>
          <button type="button" class="rx-pill-btn ${sTarget === 'pot_expansion' ? 'active' : ''}" data-action="rule-str" data-field="skillEffectTarget" data-val="pot_expansion"><img src="${SKILL_EFFECT_ICON_MAP.pot_expansion}" class="rx-pill-icon" alt="" /><span>Pot</span></button>
          <button type="button" class="rx-pill-btn ${sTarget === 'tasty_chance' ? 'active' : ''}" data-action="rule-str" data-field="skillEffectTarget" data-val="tasty_chance"><img src="${SKILL_EFFECT_ICON_MAP.tasty_chance}" class="rx-pill-icon" alt="" /><span>Tasty</span></button>
          <button type="button" class="rx-pill-btn ${sTarget === 'extra_helps' ? 'active' : ''}" data-action="rule-str" data-field="skillEffectTarget" data-val="extra_helps"><img src="${SKILL_EFFECT_ICON_MAP.extra_helps}" class="rx-pill-icon" alt="" /><span>Extra Helps</span></button>
          <button type="button" class="rx-pill-btn ${sTarget === 'dream_shards' ? 'active' : ''}" data-action="rule-str" data-field="skillEffectTarget" data-val="dream_shards"><img src="${SKILL_EFFECT_ICON_MAP.dream_shards}" class="rx-pill-icon" alt="" /><span>Dream Shards</span></button>
        </div>
      </div>
    </div>

    <!-- 13. Sleep Research & Candy Boost (Informational Only) -->
    <div class="rx-event-row pot-row">
      <div class="rx-row-label">
        <img src="assets/icons/120px-Sleep_Skill_Dream_Shard_Magnet_S.png" class="ta-dock-icon" alt="" />
        <span>Research (Info)</span>
      </div>
      <div class="rx-row-controls rx-dual-subrows">
        <div class="rx-subrow">
          <span class="rx-subrow-lbl">Candy Boost</span>
          <div class="rx-pills-strip">
            <button type="button" class="rx-pill-btn ${(res.candyBoostMode || 'none') === 'none' ? 'active-base' : ''}" data-action="research-str" data-field="candyBoostMode" data-val="none">Off</button>
            <button type="button" class="rx-pill-btn ${res.candyBoostMode === 'mini' ? 'active' : ''}" data-action="research-str" data-field="candyBoostMode" data-val="mini" title="Mini Candy Boost: 2x EXP for 4x Shards (up to 50/day)">Mini (50/d)</button>
            <button type="button" class="rx-pill-btn ${res.candyBoostMode === 'full' ? 'active' : ''}" data-action="research-str" data-field="candyBoostMode" data-val="full" title="Candy Boost: 2x EXP for 5x Shards (up to 500/day)">Full (500/d)</button>
          </div>
        </div>
        <div class="rx-subrow">
          <span class="rx-subrow-lbl">Res. Candy</span>
          <div class="rx-pills-strip">
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.candyMult) || 1.0) - 1.0) < 0.01 ? 'active-base' : ''}" data-action="research-num" data-field="candyMult" data-val="1">1.0x</button>
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.candyMult) || 1.0) - 1.5) < 0.01 ? 'active' : ''}" data-action="research-num" data-field="candyMult" data-val="1.5">1.5x</button>
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.candyMult) || 1.0) - 2.0) < 0.01 ? 'active' : ''}" data-action="research-num" data-field="candyMult" data-val="2">2.0x</button>
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.candyMult) || 1.0) - 3.0) < 0.01 ? 'active' : ''}" data-action="research-num" data-field="candyMult" data-val="3">3.0x</button>
          </div>
        </div>
        <div class="rx-subrow">
          <span class="rx-subrow-lbl">Res. Shards</span>
          <div class="rx-pills-strip">
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.dreamShardMult) || 1.0) - 1.0) < 0.01 ? 'active-base' : ''}" data-action="research-num" data-field="dreamShardMult" data-val="1">1.0x</button>
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.dreamShardMult) || 1.0) - 1.5) < 0.01 ? 'active' : ''}" data-action="research-num" data-field="dreamShardMult" data-val="1.5">1.5x</button>
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.dreamShardMult) || 1.0) - 2.0) < 0.01 ? 'active' : ''}" data-action="research-num" data-field="dreamShardMult" data-val="2">2.0x</button>
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.dreamShardMult) || 1.0) - 3.0) < 0.01 ? 'active' : ''}" data-action="research-num" data-field="dreamShardMult" data-val="3">3.0x</button>
          </div>
        </div>
        <div class="rx-subrow">
          <span class="rx-subrow-lbl">Sleep EXP</span>
          <div class="rx-pills-strip">
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.sleepExpMult) || 1.0) - 1.0) < 0.01 ? 'active-base' : ''}" data-action="research-num" data-field="sleepExpMult" data-val="1">1.0x</button>
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.sleepExpMult) || 1.0) - 1.5) < 0.01 ? 'active' : ''}" data-action="research-num" data-field="sleepExpMult" data-val="1.5">1.5x</button>
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.sleepExpMult) || 1.0) - 2.0) < 0.01 ? 'active' : ''}" data-action="research-num" data-field="sleepExpMult" data-val="2">2.0x</button>
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.sleepExpMult) || 1.0) - 3.0) < 0.01 ? 'active' : ''}" data-action="research-num" data-field="sleepExpMult" data-val="3">3.0x</button>
          </div>
        </div>
        <div class="rx-subrow">
          <span class="rx-subrow-lbl">Drowsy Pwr</span>
          <div class="rx-pills-strip">
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.drowsyPowerMult) || 1.0) - 1.0) < 0.01 ? 'active-base' : ''}" data-action="research-num" data-field="drowsyPowerMult" data-val="1">1.0x</button>
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.drowsyPowerMult) || 1.0) - 1.5) < 0.01 ? 'active' : ''}" data-action="research-num" data-field="drowsyPowerMult" data-val="1.5">1.5x</button>
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.drowsyPowerMult) || 1.0) - 2.0) < 0.01 ? 'active' : ''}" data-action="research-num" data-field="drowsyPowerMult" data-val="2">2.0x</button>
            <button type="button" class="rx-pill-btn ${Math.abs((Number(res.drowsyPowerMult) || 1.0) - 4.0) < 0.01 ? 'active' : ''}" data-action="research-num" data-field="drowsyPowerMult" data-val="4">4.0x</button>
          </div>
        </div>
      </div>
    </div>
  `;

  container.scrollTop = prevScrollTop;
  bindMatrixDelegationOnce(container);
}

function bindMatrixDelegationOnce(container) {
  if (!container || matrixDelegationBound) return;
  matrixDelegationBound = true;

  container.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn || !container.contains(btn)) return;

    const cfg = getGlobalEventConfig();

    if (btn.id === 'rx-add-rule-tab-btn') {
      ensureEditableRule(cfg);
      cfg.rules.push(createEmptyRule({ targetMode: 'berry_type', berries: ['Leppa'], extraIngDrop: 1 }));
      activeMatrixRuleIdx = cfg.rules.length - 1;
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'addRule' }, true);
      return;
    }

    if (btn.id === 'rx-del-rule-tab-btn') {
      if (Array.isArray(cfg.rules) && cfg.rules.length > 1) {
        cfg.rules.splice(activeMatrixRuleIdx, 1);
        activeMatrixRuleIdx = Math.max(0, activeMatrixRuleIdx - 1);
        cfg.presetId = 'custom';
        commitEventConfigUpdate(cfg, { source: 'deleteRule' }, true);
      }
      return;
    }

    if (btn.dataset.ruleTab !== undefined) {
      activeMatrixRuleIdx = Number(btn.dataset.ruleTab) || 0;
      renderModalBody();
      return;
    }

    const action = btn.dataset.action;
    if (!action) return;

    if (action === 'rule-num') {
      const r = ensureEditableRule(cfg);
      const field = btn.dataset.field;
      r[field] = Number(btn.dataset.val);
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: field }, true);
    } else if (action === 'rule-str') {
      const r = ensureEditableRule(cfg);
      const field = btn.dataset.field;
      r[field] = btn.dataset.val;
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: field }, true);
    } else if (action === 'cook-num') {
      const field = btn.dataset.field;
      cfg.cooking[field] = Number(btn.dataset.val);
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: field }, true);
    } else if (action === 'cook-str') {
      const field = btn.dataset.field;
      cfg.cooking[field] = btn.dataset.val;
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: field }, true);
    } else if (action === 'research-num') {
      if (!cfg.research) cfg.research = { candyMult: 1.0, dreamShardMult: 1.0, sleepExpMult: 1.0, drowsyPowerMult: 1.0, candyBoostMode: 'none' };
      const field = btn.dataset.field;
      cfg.research[field] = Number(btn.dataset.val);
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: field }, true);
    } else if (action === 'research-str') {
      if (!cfg.research) cfg.research = { candyMult: 1.0, dreamShardMult: 1.0, sleepExpMult: 1.0, drowsyPowerMult: 1.0, candyBoostMode: 'none' };
      const field = btn.dataset.field;
      cfg.research[field] = btn.dataset.val;
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: field }, true);
    } else if (action === 'toggle-featured-ing') {
      const val = String(btn.dataset.val || '').trim();
      const nextVal = (cfg.cooking.featuredIngredient === val) ? '' : val;
      cfg.cooking.featuredIngredient = nextVal;
      if (nextVal && (Number(cfg.cooking.featuredIngDishMult) || 1.0) <= 1.0) {
        cfg.cooking.featuredIngDishMult = 1.5;
      } else if (!nextVal) {
        cfg.cooking.featuredIngDishMult = 1.0;
      }
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'featuredIngredient' }, true);
    } else if (action === 'toggle-extra-spec-ing') {
      const r = ensureEditableRule(cfg);
      const val = String(btn.dataset.val || '').trim();
      const nextVal = (r.extraSpecificIng === val) ? '' : val;
      r.extraSpecificIng = nextVal;
      if (nextVal && (Number(r.extraSpecificIngQty) || 0) <= 0) {
        r.extraSpecificIngQty = 1;
      } else if (!nextVal) {
        r.extraSpecificIngQty = 0;
      }
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'extraSpecificIng' }, true);
    } else if (action === 'meal-energy') {
      cfg.cooking.bonusMealEnergy = btn.dataset.val === '1';
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'bonusMealEnergy' }, true);
    } else if (action === 'target-mode') {
      const r = ensureEditableRule(cfg);
      const mode = btn.dataset.val;
      r.targetMode = mode;
      if (mode === 'berry_type' && (!r.berries || r.berries.length === 0)) {
        r.berries = ['Bluk'];
      } else if (mode === 'specialty' && (!r.specialties || r.specialties.length === 0)) {
        r.specialties = ['Ingredients'];
      } else if (mode === 'skill_effect' && (!r.skillEffects || r.skillEffects.length === 0)) {
        r.skillEffects = ['ingredients'];
      }
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'targetMode' }, true);
    } else if (action === 'toggle-rule-berry') {
      const r = ensureEditableRule(cfg);
      const berry = btn.dataset.val;
      const list = [...(r.berries || [])];
      const idx = list.indexOf(berry);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(berry);
      r.berries = list;
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'toggleRuleBerry' }, true);
    } else if (action === 'toggle-rule-spec') {
      const r = ensureEditableRule(cfg);
      const sp = btn.dataset.val;
      const list = [...(r.specialties || [])];
      const idx = list.indexOf(sp);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(sp);
      r.specialties = list;
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'toggleRuleSpec' }, true);
    } else if (action === 'toggle-rule-eff') {
      const r = ensureEditableRule(cfg);
      const eff = btn.dataset.val;
      const list = [...(r.skillEffects || [])];
      const idx = list.indexOf(eff);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(eff);
      r.skillEffects = list;
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'toggleRuleEff' }, true);
    } else if (action === 'event-berry-mode') {
      const isCustom = btn.dataset.val === 'custom';
      cfg.berryOverride.enabled = isCustom;
      if (isCustom && (!cfg.berryOverride.pinnedBerries || cfg.berryOverride.pinnedBerries.length === 0) && !cfg.berryOverride.expertMainBerry) {
        cfg.berryOverride.pinnedBerries = ['Leppa'];
      }
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'eventBerryMode' }, true);
    } else if (action === 'toggle-pin-berry') {
      const berry = btn.dataset.val;
      const bOv = cfg.berryOverride;
      bOv.enabled = true;
      if (bOv.useExpertSlots) {
        if (!bOv.expertMainBerry) {
          bOv.expertMainBerry = berry;
        } else if (bOv.expertMainBerry === berry) {
          bOv.expertMainBerry = '';
        } else {
          const subs = [...(bOv.expertSubBerries || [])];
          const idx = subs.indexOf(berry);
          if (idx >= 0) subs.splice(idx, 1);
          else {
            if (subs.length >= 2) subs.shift();
            subs.push(berry);
          }
          bOv.expertSubBerries = subs;
        }
      } else {
        const list = [...(bOv.pinnedBerries || [])];
        const idx = list.indexOf(berry);
        if (idx >= 0) list.splice(idx, 1);
        else list.push(berry);
        bOv.pinnedBerries = list;
      }
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'togglePinnedBerry' }, true);
    }
  });

  container.addEventListener('change', (e) => {
    const target = e.target;
    if (!target || !container.contains(target)) return;
    const cfg = getGlobalEventConfig();

    if (target.id === 'rx-expert-berry-toggle') {
      cfg.berryOverride.useExpertSlots = !!target.checked;
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'expertBerryToggle' }, true);
    } else if (target.id === 'modal-base-pot-input') {
      const clamped = Math.max(21, Math.min(87, Number(target.value) || 87));
      cfg.cooking.basePotSize = clamped;
      target.value = clamped;
      cfg.presetId = 'custom';
      commitEventConfigUpdate(cfg, { source: 'basePotSize' }, true);
    }
  });
}
