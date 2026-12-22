// ============================================================================
// src/comparison_ui.js
// UI & Interaction Controller for the "Production Comparison" Tab
// Supports 2–5 isolated comparison columns, Box Import, Inline Sandbox Quick Edit,
// 1-Click Slot Cloning, Relative Leader Delta Badges, SVG Scaling Curves, and
// Optimal Milestone & Ingredient Dilution Breakpoint Analysis.
// ============================================================================

import {
    COMP_STORAGE_KEY,
    CURVE_SAMPLE_LEVELS,
    SUBSKILL_SHORT_CODES,
    SUBSKILL_SEED_UPGRADES,
    describeEnergyBaseline,
    createEmptyComparisonSlot,
    createCustomCandidateSlot,
    importMonToComparisonSlot,
    normalizeComparisonSlot,
    cloneComparisonSlot,
    createDefaultComparisonState,
    evaluateSlotAtLevel,
    extractFocusMetricValue,
    resolveSharedSkillMetricDescriptor,
    analyzeComparisonWorkspace
} from './comparison.js?v=310';

import {
    globalData,
    getAccountKey,
    ISLAND_DB,
    currentIsland,
    islandAreaBonuses,
    getActiveFavoriteBerries,
    isMaxSkillInvestment,
    getMaxSkillSeeds,
    getIsGoodCampActive,
    getExpertSettings,
    expertWeeklyBonus,
    getSoloEnergyMode,
    activeMealIngredients,
    pushStateToServer,
    getHBMode,
    setHBMode,
    getTeammateHBStacks,
    setTeammateHBStacks
} from './state.js?v=310';

import { slugify, getVal, getSpriteFromMonData, SPRITE_CACHE_V } from './excelParser.js?v=310';
import { renderIcon } from './icons.js?v=310';
import { POKEMON_BASE_STATS, getPokemonStats, MAIN_SKILLS_DB, MEW_VERSATILE_SKILLS, getMainSkillIconPath } from './pokemonData.js?v=310';
import {
    createUnifiedPickerState,
    filterRosterByUnifiedState,
    renderUnifiedRosterFilterBar,
    attachUnifiedRosterFilterListeners
} from './rosterFilters.js?v=310';
import {
    TYPE_BERRY_LIST,
    BERRY_TO_TYPE,
    normalizeEventConfig,
    buildPresetEventConfig,
    loadSavedEventPresets,
    resolveEffectiveBerriesAndExpert,
    getEffectiveEventConfigForTab,
    getGlobalEventConfig
} from './eventPlanner.js?v=310';
import { openSharedRosterPickerModal } from './teamAnalysis_ui.js?v=310';
import { renderAllEventStatusBanners } from './eventPlanner_ui.js?v=310';
import { openAddMonModalForSandbox } from './ui.js?v=310';

const COMP_ISLAND_ART_MAP = {
    "Greengrass Isle": "assets/Islands/Greengrass_Isle.png",
    "Cyan Beach": "assets/Islands/Cyan_Beach.png",
    "Taupe Hollow": "assets/Islands/Taupe_Hollow.png",
    "Snowdrop Tundra": "assets/Islands/Snowdrop_Tundra.png",
    "Lapis Lakeside": "assets/Islands/Lapis_Lakeside.png",
    "Old Gold Power Plant": "assets/Islands/Old_Gold_Power_Plant.png",
    "Amber Canyon": "assets/Islands/Amber_Canyon.png",
    "Greengrass Expert": "assets/Islands/Greengrass_Isle.png",
    "Cyan Expert": "assets/Islands/Cyan_Beach.png"
};

const COMP_SLOT_COLORS = ['#2563eb', '#16a34a', '#ea580c', '#9333ea', '#e11d48'];
let compChartYMode = 'zero'; // 'zero' | 'zoom'
let compChartLvlRange = 'all'; // 'all' (10-80) | 'mid' (30-65/70) | 'endgame' (50-80)
let compChartShowCeilings = true; // Toggle Species Ideal Potential Ceiling curves on/off

const NATURES_INFO = {
    "Hardy": "", "Lonely": "(+Spd, -Energy)", "Brave": "(+Spd, -EXP)", "Adamant": "(+Spd, -Ing)", "Naughty": "(+Spd, -Skill)",
    "Bold": "(+Energy, -Spd)", "Docile": "", "Relaxed": "(+Energy, -EXP)", "Impish": "(+Energy, -Ing)", "Lax": "(+Energy, -Skill)",
    "Timid": "(+EXP, -Spd)", "Hasty": "(+EXP, -Energy)", "Serious": "", "Jolly": "(+EXP, -Ing)", "Naive": "(+EXP, -Skill)",
    "Modest": "(+Ing, -Spd)", "Mild": "(+Ing, -Energy)", "Quiet": "(+Ing, -EXP)", "Bashful": "", "Rash": "(+Ing, -Skill)",
    "Calm": "(+Skill, -Spd)", "Gentle": "(+Skill, -Energy)", "Sassy": "(+Skill, -EXP)", "Careful": "(+Skill, -Ing)", "Quirky": ""
};

const NATURE_GROUPS = {
    "Speed Up (+Spd)": ["Adamant", "Lonely", "Brave", "Naughty"],
    "Ingredient Up (+Ing)": ["Quiet", "Rash", "Mild", "Modest"],
    "Skill Up (+Skill)": ["Careful", "Sassy", "Gentle", "Calm"],
    "Energy / EXP": ["Impish", "Lax", "Relaxed", "Bold", "Jolly", "Naive", "Hasty", "Timid"],
    "Neutral": ["Hardy", "Docile", "Serious", "Bashful", "Quirky"]
};

const SUBSKILL_POOL_GROUPS = {
    "Production": ["Berry Finding S", "Ingredient Finder M", "Ingredient Finder S"],
    "Speed & Support": ["Helping Bonus", "Helping Speed M", "Helping Speed S"],
    "Skill": ["Skill Trigger M", "Skill Trigger S", "Skill Level Up M", "Skill Level Up S"],
    "Inventory & Bonus": ["Inventory Up L", "Inventory Up M", "Inventory Up S", "Energy Recovery Bonus", "Sleep EXP Bonus", "Research EXP Bonus", "Dream Shard Bonus"]
};

export function getSubskillChipClass(name) {
    const lower = (name || '').trim().toLowerCase();
    if (['berry finding s', 'helping bonus', 'skill level up m', 'sleep exp bonus', 'research exp bonus', 'dream shard bonus', 'energy recovery bonus'].includes(lower)) {
        return 'sub-gold';
    }
    if (['helping speed m', 'ingredient finder m', 'skill trigger m', 'skill level up s', 'inventory up l'].includes(lower)) {
        return 'sub-silver';
    }
    return 'sub-white';
}

export function getSpriteForSpeciesOrSlot(slot) {
    if (!slot || !slot.species) return 'assets/pokemon/default.png';
    if (slot.boxMonId && globalData) {
        const found = globalData.find(m => m.id === slot.boxMonId);
        if (found) return getSpriteFromMonData(found);
    }
    const stats = getPokemonStats(slot.species);
    let dex = stats?.dex || stats?.dex_num || stats?.id;
    if (!dex && typeof DEFAULT_CANDY_INVENTORY !== 'undefined') {
        const candyItem = DEFAULT_CANDY_INVENTORY.find(
            c => c.species && c.species.toLowerCase() === slot.species.toLowerCase()
        );
        if (candyItem && candyItem.dex) dex = candyItem.dex;
    }
    if (!dex && typeof window !== 'undefined' && window.DEFAULT_CANDY_INVENTORY) {
        const candyItem = window.DEFAULT_CANDY_INVENTORY.find(
            c => c.species && c.species.toLowerCase() === slot.species.toLowerCase()
        );
        if (candyItem && candyItem.dex) dex = candyItem.dex;
    }
    if (dex) {
        const padded = String(dex).padStart(3, '0');
        return `assets/pokemon/${padded}.png?v=${SPRITE_CACHE_V}`;
    }
    return getSpriteFromMonData({ Pokemon: slot.species, 'National Dex #': stats?.dex || stats?.id });
}

let compState = createDefaultComparisonState();
let editingSlotIds = new Set(); // Track which slotIds currently have Quick Edit open
let focusedSubskillMilestoneBySlot = {}; // slotId -> 10|25|50|70|80
let activeCompPickerSlotIdx = null;
let activeMobileCompSlot = 0;
let mobileCompViewMode = (typeof localStorage !== 'undefined' && localStorage.getItem('ps_comp_mob_view')) || 'single'; // 'single' | 'stack'
let lastCompMobileBreakpoint = (typeof window !== 'undefined' && window.innerWidth <= 768);
let berryPinStripOpen = false;

function applyMobileCompSlotVisibility(grid) {
    if (!grid) return;
    const isStack = mobileCompViewMode === 'stack';
    grid.classList.toggle('mob-stack-all', isStack);
    const cards = grid.querySelectorAll('.comp-slot-card');
    if (activeMobileCompSlot >= cards.length) {
        activeMobileCompSlot = Math.max(0, cards.length - 1);
    }
    cards.forEach((c, idx) => {
        c.classList.toggle('mob-slot-active', idx === activeMobileCompSlot);
    });
    const viewToggle = document.getElementById('comp-mob-view-toggle');
    if (viewToggle) {
        viewToggle.querySelectorAll('[data-mobview]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mobview === mobileCompViewMode);
        });
    }
}

const COMP_PICKER_STORAGE_KEY = 'comp_picker_saved_filters';

const ALL_INGREDIENTS = [
    "Fancy Apple", "Moomoo Milk", "Honey", "Bean Sausage", "Warming Ginger",
    "Snoozy Tomato", "Fancy Egg", "Pure Oil", "Soft Potato", "Fiery Herb",
    "Greengrass Corn", "Soothing Cacao", "Glossy Avocado", "Tasty Mushroom",
    "Large Leek", "Plump Pumpkin", "Slowpoke Tail", "Rousing Coffee", "Greengrass Soybeans",
    "Snackable Nuts"
];

const ALL_BERRIES = [
    "Grepa", "Durin", "Leppa", "Pecha", "Persim", "Oran", "Rawst", "Lum",
    "Mago", "Sitrus", "Figy", "Wiki", "Chesto", "Pamtre", "Bluk", "Yache",
    "Belue", "Cheri"
];

const MAIN_SKILL_CATEGORY_MAP = {
    healer: [
        'energy for everyone s', 'moonlight', 'energizing cheer s',
        'charge energy s', 'heal pulse', 'lunar blessing', 'berry juice', 'nuzzle'
    ],
    berryBurst: [
        'berry burst', 'disguise', 'draco meteor', 'psystrike (berry zone)'
    ],
    chargeStr: [
        'charge strength s', 'charge strength m', 'aura sphere',
        'bad dreams', 'stockpile'
    ],
    potCooking: [
        'cooking power-up s', 'tasty chance s', 'mystical fire (cooking advance s)',
        'bulk up', 'cooking assist s', 'minus'
    ],
    ingMagnet: [
        'ingredient magnet s', 'ingredient draw s', 'hyper cutter', 'super luck',
        'plus', 'present', 'helper boost', 'extra helpful s',
        'metronome', 'versatile', 'skill copy', 'transform', 'mimic'
    ]
};

function loadSavedPickerFilter() {
    try {
        const raw = localStorage.getItem(COMP_PICKER_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            return {
                sortKey: parsed.sortKey || 'focus',
                role: parsed.role || 'all',
                ingredient: parsed.ingredient || null,
                berry: parsed.berry || null,
                type: parsed.type || null,
                subskill: parsed.subskill || 'all',
                skillCategory: parsed.skillCategory || 'all',
                query: ''
            };
        }
    } catch (e) { }
    return {
        sortKey: 'focus',
        role: 'all',
        ingredient: null,
        berry: null,
        type: null,
        subskill: 'all',
        skillCategory: 'all',
        query: ''
    };
}

let compPickerFilter = loadSavedPickerFilter();
let compUnifiedFilterState = createUnifiedPickerState();

function renderCompUnifiedFilterBar() {
    const wrap = document.getElementById('comp-picker-unified-wrap');
    if (!wrap) return;
    wrap.innerHTML = renderUnifiedRosterFilterBar('comp-picker-upf', compUnifiedFilterState);
    attachUnifiedRosterFilterListeners(wrap, 'comp-picker-upf', compUnifiedFilterState, (reason) => {
        if (reason !== 'search') {
            renderCompUnifiedFilterBar();
        }
        renderCompPickerGrid();
    });
}

function savePickerFilter() {
    try {
        const toSave = {
            sortKey: compPickerFilter.sortKey || 'focus',
            role: compPickerFilter.role || 'all',
            ingredient: compPickerFilter.ingredient || null,
            berry: compPickerFilter.berry || null,
            type: compPickerFilter.type || null,
            subskill: compPickerFilter.subskill || 'all',
            skillCategory: compPickerFilter.skillCategory || 'all'
        };
        localStorage.setItem(COMP_PICKER_STORAGE_KEY, JSON.stringify(toSave));
    } catch (e) { }
}

export function initComparisonTab() {
    window.toggleMobileCompControls = function () {
        const bar = document.getElementById('comp-controls-bar');
        const btn = document.getElementById('comp-mobile-settings-toggle');
        if (!bar) return;
        bar.classList.toggle('mob-controls-open');
        if (btn) btn.classList.toggle('active', bar.classList.contains('mob-controls-open'));
    };

    const mobViewToggle = document.getElementById('comp-mob-view-toggle');
    if (mobViewToggle) {
        mobViewToggle.querySelectorAll('[data-mobview]').forEach(btn => {
            btn.addEventListener('click', () => {
                mobileCompViewMode = btn.dataset.mobview === 'stack' ? 'stack' : 'single';
                try { localStorage.setItem('ps_comp_mob_view', mobileCompViewMode); } catch (e) { }
                applyMobileCompSlotVisibility(document.getElementById('comp-slots-grid'));
            });
        });
    }

    let compResizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(compResizeTimer);
        compResizeTimer = setTimeout(() => {
            const isMob = window.innerWidth <= 768;
            if (isMob !== lastCompMobileBreakpoint) {
                lastCompMobileBreakpoint = isMob;
                const compTab = document.getElementById('comparison-tab');
                if (compTab && compTab.classList.contains('active')) {
                    renderComparisonTab();
                }
            }
        }, 120);
    }, { passive: true });

    loadComparisonState();
    setupComparisonControls();
    setupCompPickerModal();
    renderComparisonTab();
}

export function reloadComparisonStateAndRender() {
    editingSlotIds.clear();
    loadComparisonState();
    syncComparisonControlVisuals();
    renderComparisonTab();
}

const COMP_SESSIONS_STORAGE_KEY = 'pks_comp_sessions_v1';
let compSessionsStore = { activeId: null, sessions: [] };

function ensureFiveCompSlots(slots) {
    const arr = Array.isArray(slots) ? slots.slice(0, 5).map(s => normalizeComparisonSlot(s)) : [];
    while (arr.length < 5) arr.push(createEmptyComparisonSlot());
    return arr;
}

function loadCompSessions() {
    try {
        const key = getAccountKey(COMP_SESSIONS_STORAGE_KEY);
        const raw = localStorage.getItem(key);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.sessions) && parsed.sessions.length > 0) {
                compSessionsStore = parsed;
                return;
            }
        }
    } catch (e) { }
    const defId = 'cs_' + Date.now();
    compSessionsStore = {
        activeId: defId,
        sessions: [{
            id: defId,
            name: 'Comp 1',
            focusMode: compState?.focusMode || 'totalStrength',
            focusIngredient: compState?.focusIngredient || 'Tasty Mushroom',
            slots: ensureFiveCompSlots(compState?.slots)
        }]
    };
}

function saveCompSessions() {
    try {
        const key = getAccountKey(COMP_SESSIONS_STORAGE_KEY);
        localStorage.setItem(key, JSON.stringify(compSessionsStore));
    } catch (e) { }
}

function syncActiveCompSession(analysis = null) {
    if (!compSessionsStore.sessions || compSessionsStore.sessions.length === 0) {
        loadCompSessions();
    }
    let active = compSessionsStore.sessions.find(s => s.id === compSessionsStore.activeId);
    if (!active) {
        active = compSessionsStore.sessions[0];
        compSessionsStore.activeId = active.id;
    }
    active.focusMode = compState.focusMode;
    active.focusIngredient = compState.focusIngredient;
    active.island = compState.island || currentIsland || 'Greengrass Isle';
    active.areaBonus = compState.areaBonus || 0;
    active.slots = ensureFiveCompSlots(compState.slots);
    if (analysis && Array.isArray(analysis.slotCards)) {
        active.slotOutputs = analysis.slotCards.map(sc => {
            if (sc.isEmpty) return null;
            const st = sc.eval?.stats || getPokemonStats(sc.slot?.species);
            return {
                val: sc.focusMetric?.shortFormatted || '',
                pctText: sc.deltaBadge?.isLeader ? '#1 Leader' : (sc.deltaBadge?.pctOfLeader != null ? `${Math.round(sc.deltaBadge.pctOfLeader)}%` : ''),
                isLeader: !!(sc.deltaBadge && sc.deltaBadge.isLeader),
                berrySlug: slugify(st?.berry || 'grepa'),
                nature: sc.slot?.nature || ''
            };
        });
    }
    saveCompSessions();
    updateCompSessionsButtonLabels();
}

function getCompFocusIconMeta(focusMode, focusIngredient) {
    if (focusMode === 'specificIngredient') {
        return { src: `assets/ingredients/${slugify(focusIngredient || 'Pure Oil')}.png`, cls: '' };
    }
    if (focusMode === 'berryOutput') return { src: 'assets/icons/Berry Icon.webp', cls: 'spec-badge-icon spec-berry' };
    if (focusMode === 'mainSkill') return { src: 'assets/icons/Skill Icon.webp', cls: 'spec-badge-icon spec-skill' };
    return { src: 'assets/icons/Sleep_Strength_Icon_S.png', cls: '' };
}

function updateCompSessionsButtonLabels() {
    const active = compSessionsStore.sessions.find(s => s.id === compSessionsStore.activeId) || compSessionsStore.sessions[0];
    const total = compSessionsStore.sessions.length || 1;
    const fMode = active?.focusMode || compState.focusMode || 'totalStrength';
    const fIng = active?.focusIngredient || compState.focusIngredient || 'Pure Oil';
    const fMeta = getCompFocusIconMeta(fMode, fIng);
    const activeSprites = ensureFiveCompSlots(active?.slots || compState.slots)
        .filter(sl => sl && !sl.isEmpty && sl.species)
        .slice(0, 5)
        .map(sl => `<img src="${getSpriteForSpeciesOrSlot(sl)}" class="comp-sess-btn-sprite" alt="" onerror="this.src='assets/pokemon/default.png'"/>`)
        .join('');
    const deskBtn = document.getElementById('comp-sessions-btn');
    if (deskBtn) {
        deskBtn.innerHTML = `<img src="${fMeta.src}" class="comp-sess-btn-focus-ico ${fMeta.cls}" alt="" onerror="this.style.display='none'"/>${activeSprites ? `<span class="comp-sess-btn-sprites">${activeSprites}</span>` : ''}<span>${active ? active.name : 'Comp 1'}</span><span class="sessions-btn-count">${total}</span>`;
    }
    const mobBtn = document.getElementById('comp-mobile-sessions-btn');
    if (mobBtn) {
        mobBtn.innerHTML = `<img src="${fMeta.src}" class="comp-sess-btn-focus-ico ${fMeta.cls}" alt="" onerror="this.style.display='none'"/><span>${active ? active.name : 'Comp 1'} (${total})</span>`;
    }
}

function renderCompSessionsModalList() {
    const listEl = document.getElementById('comp-sessions-list');
    if (!listEl) return;
    listEl.innerHTML = '';
    compSessionsStore.sessions.forEach((sess) => {
        const isActive = sess.id === compSessionsStore.activeId;
        const fMeta = getCompFocusIconMeta(sess.focusMode, sess.focusIngredient);
        const focusBadge = sess.focusMode === 'specificIngredient'
            ? `<span class="comp-sess-meta-pill"><img src="${fMeta.src}" class="comp-sess-meta-icon" alt="" onerror="this.style.display='none'"/>${sess.focusIngredient || 'Ingredient'}/d</span>`
            : (sess.focusMode === 'berryOutput'
                ? `<span class="comp-sess-meta-pill"><img src="${fMeta.src}" class="comp-sess-meta-icon ${fMeta.cls}" alt=""/>Berry Str</span>`
                : (sess.focusMode === 'mainSkill'
                    ? `<span class="comp-sess-meta-pill"><img src="${fMeta.src}" class="comp-sess-meta-icon ${fMeta.cls}" alt=""/>Main Skill</span>`
                    : `<span class="comp-sess-meta-pill"><img src="${fMeta.src}" class="comp-sess-meta-icon" alt=""/>Total Str</span>`));
        const isleName = sess.island || currentIsland || 'Greengrass Isle';
        const isleArt = COMP_ISLAND_ART_MAP[isleName] || `assets/Islands/${isleName.replace(/ /g, '_')}.png`;
        const islandPill = `<span class="comp-sess-island-pill" title="${isleName}${sess.areaBonus ? ` (+${sess.areaBonus}%)` : ''}"><img src="${isleArt}" class="comp-sess-isle-ico" alt="" onerror="this.style.display='none'"/><span>${isleName}${sess.areaBonus ? ` +${sess.areaBonus}%` : ''}</span></span>`;
        const spritesHtml = ensureFiveCompSlots(sess.slots).map((sl, sIdx) => {
            if (!sl || sl.isEmpty || !sl.species) {
                return `<div class="comp-sess-slot-chip empty"><span class="comp-sess-empty-dot">+ Slot ${sIdx + 1}</span></div>`;
            }
            const sp = getSpriteForSpeciesOrSlot(sl);
            const outObj = Array.isArray(sess.slotOutputs) ? sess.slotOutputs[sIdx] : null;
            const dispName = sl.nickname || sl.species;
            const lvl = sl.overrideLevel || sl.actualLevel || 30;
            const nat = outObj?.nature || sl.nature || '';
            const st = getPokemonStats(sl.species);
            const tileIconSrc = sess.focusMode === 'berryOutput'
                ? `assets/items/${outObj?.berrySlug || slugify(st?.berry || 'grepa')}berry.png`
                : fMeta.src;
            const tileIconCls = sess.focusMode === 'berryOutput' ? '' : fMeta.cls;
            return `
              <div class="comp-sess-slot-chip rich ${outObj?.isLeader ? 'leader' : ''}" title="${dispName} (Lv.${lvl}${nat ? ', ' + nat : ''})${outObj?.val ? ': ' + outObj.val : ''}">
                <div class="comp-sess-slot-top">
                  <img src="${sp}" class="comp-sess-mini-sprite" alt="${dispName}" onerror="this.src='assets/pokemon/default.png'"/>
                  <div class="comp-sess-slot-id">
                    <span class="comp-sess-slot-nick">${dispName}</span>
                    <span class="comp-sess-slot-lvl">Lv.${lvl}${nat ? ` &middot; ${nat}` : ''}</span>
                  </div>
                </div>
                <div class="comp-sess-slot-val-row">
                  <span class="comp-sess-val-left"><img src="${tileIconSrc}" class="comp-sess-val-ico ${tileIconCls}" alt="" onerror="this.style.display='none'"/><strong class="comp-sess-slot-out">${outObj?.val || '--'}</strong></span>
                  ${outObj?.pctText ? `<span class="comp-sess-pct-tag ${outObj.isLeader ? 'leader' : ''}">${outObj.pctText}</span>` : ''}
                </div>
              </div>
            `;
        }).join('');
        const row = document.createElement('div');
        row.className = `comp-session-row comp-session-card-v2 ${isActive ? 'active' : ''}`;
        row.innerHTML = `
          <div class="comp-sess-card-hdr" data-sess-switch="${sess.id}">
            <div class="comp-sess-title-row">
              <strong class="comp-sess-name">${sess.name}</strong>
              ${isActive ? '<span class="comp-sess-active-tag">Active</span>' : ''}
              ${focusBadge}
              ${islandPill}
            </div>
            <div class="comp-sess-actions">
              <button type="button" class="secondary-btn comp-sess-act-btn" data-sess-rename="${sess.id}" title="Rename session">Rename</button>
              ${compSessionsStore.sessions.length > 1 ? `<button type="button" class="secondary-btn comp-sess-act-btn danger" data-sess-del="${sess.id}" title="Delete session">&times;</button>` : ''}
            </div>
          </div>
          <div class="comp-sess-sprites comp-sess-slots-grid" data-sess-switch-body="${sess.id}">${spritesHtml}</div>
        `;
        const triggerSwitch = () => {
            compSessionsStore.activeId = sess.id;
            compState.slots = ensureFiveCompSlots(sess.slots);
            if (sess.focusMode) compState.focusMode = sess.focusMode;
            if (sess.focusIngredient) compState.focusIngredient = sess.focusIngredient;
            saveCompSessions();
            saveComparisonState();
            closeCompSessionsModal();
            syncComparisonControlVisuals();
            renderComparisonTab();
        };
        row.querySelector('[data-sess-switch]').addEventListener('click', triggerSwitch);
        row.querySelector('[data-sess-switch-body]').addEventListener('click', triggerSwitch);
        row.querySelector('[data-sess-rename]').addEventListener('click', (e) => {
            e.stopPropagation();
            const nextName = prompt('Rename comparison session:', sess.name);
            if (nextName && nextName.trim()) {
                sess.name = nextName.trim().slice(0, 32);
                saveCompSessions();
                updateCompSessionsButtonLabels();
                renderCompSessionsModalList();
            }
        });
        const delBtn = row.querySelector('[data-sess-del]');
        if (delBtn) {
            delBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (compSessionsStore.sessions.length <= 1) return;
                compSessionsStore.sessions = compSessionsStore.sessions.filter(s => s.id !== sess.id);
                if (compSessionsStore.activeId === sess.id) {
                    const fallback = compSessionsStore.sessions[0];
                    compSessionsStore.activeId = fallback.id;
                    compState.slots = ensureFiveCompSlots(fallback.slots);
                    saveComparisonState();
                    renderComparisonTab();
                }
                saveCompSessions();
                updateCompSessionsButtonLabels();
                renderCompSessionsModalList();
            });
        }
        listEl.appendChild(row);
    });
}

export function openCompSessionsModal() {
    syncActiveCompSession();
    renderCompSessionsModalList();
    const modal = document.getElementById('comp-sessions-modal');
    if (modal) modal.style.display = 'flex';
}

export function closeCompSessionsModal() {
    const modal = document.getElementById('comp-sessions-modal');
    if (modal) modal.style.display = 'none';
}

if (typeof window !== 'undefined') {
    window.openCompSessionsModal = openCompSessionsModal;
    window.closeCompSessionsModal = closeCompSessionsModal;
}

function loadComparisonState() {
    try {
        const key = getAccountKey(COMP_STORAGE_KEY);
        const raw = localStorage.getItem(key);
        const def = createDefaultComparisonState();
        if (raw) {
            const parsed = JSON.parse(raw);
            compState = {
                ...def,
                ...parsed,
                eventConfig: normalizeEventConfig(parsed.eventConfig)
            };
            compState.slots = ensureFiveCompSlots(compState.slots);
        } else {
            compState = def;
            compState.island = currentIsland || 'Greengrass Isle';
            compState.areaBonus = islandAreaBonuses?.[compState.island] || 0;

            // Seed initial comparison slots from the active box if available so view is alive immediately
            if (Array.isArray(globalData) && globalData.length >= 2) {
                compState.slots = ensureFiveCompSlots(globalData.slice(0, 3).map(m => importMonToComparisonSlot(m)));
            } else {
                compState.slots = ensureFiveCompSlots([
                    createCustomCandidateSlot('Gengar', {
                        nickname: 'Gengar (AAB)',
                        actualLevel: 50,
                        nature: 'Rash',
                        ingB: 'Tasty Mushroom',
                        ingC: 'Fiery Herb',
                        subskills: { 10: 'Ingredient Finder M', 25: 'Helping Speed M', 50: 'Berry Finding S', 70: null, 80: null },
                        evolutions: 2
                    }),
                    createCustomCandidateSlot('Quagsire', {
                        nickname: 'Quagsire (AAA)',
                        actualLevel: 50,
                        nature: 'Quiet',
                        ingB: 'Tasty Mushroom',
                        ingC: 'Tasty Mushroom',
                        subskills: { 10: 'Ingredient Finder M', 25: 'Ingredient Finder S', 50: 'Helping Speed M', 70: null, 80: null },
                        evolutions: 1
                    })
                ]);
            }
        }
    } catch (e) {
        console.error('Failed to load prod_comparison state:', e);
        compState = createDefaultComparisonState();
    }
    loadCompSessions();
    updateCompSessionsButtonLabels();
}

function saveComparisonState() {
    try {
        compState.slots = ensureFiveCompSlots(compState.slots);
        const key = getAccountKey(COMP_STORAGE_KEY);
        localStorage.setItem(key, JSON.stringify(compState));
        syncActiveCompSession();
        pushStateToServer();
    } catch (e) {
        console.error('Failed to save prod_comparison state:', e);
    }
}

function resolveDefaultIslandBerries(islandName) {
    const islandInfo = ISLAND_DB[islandName] || ISLAND_DB['Greengrass Isle'];
    if (!islandInfo) return [];
    if (islandInfo.expertBonus) {
        const globalFavs = currentIsland === islandName ? getActiveFavoriteBerries() : [];
        return globalFavs.length > 0
            ? globalFavs
            : (Array.isArray(islandInfo.berries) ? [...islandInfo.berries] : getActiveFavoriteBerries());
    }
    if (islandInfo.type === 'fixed') {
        return Array.isArray(islandInfo.berries) ? [...islandInfo.berries] : [];
    }
    return getActiveFavoriteBerries();
}

function populateCompEventPresetDropdown() {
    const sel = document.getElementById('comp-event-preset-select');
    if (!sel) return;
    const savedPresets = loadSavedEventPresets();
    const baseHtml = `
    <option value="standard">Standard Week (1.0x)</option>
    <option value="type_spotlight">Type Spotlight Event</option>
    <option value="cooking_week">Cooking Week</option>
    <option value="all_skill_week">All-Skill Week</option>
  `;
    const savedHtml = savedPresets.length > 0
        ? `<optgroup label="Saved Custom Presets">${savedPresets.map(p => {
            const safe = String(p.name || 'Custom').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
            return `<option value="saved:${p.id}">${safe}</option>`;
        }).join('')}</optgroup>`
        : '';
    sel.innerHTML = baseHtml + savedHtml;
    const cur = compState.eventConfig?.presetId || 'standard';
    const hasOpt = Array.from(sel.options).some(o => o.value === cur);
    sel.value = hasOpt ? cur : 'standard';
}

function syncComparisonControlVisuals() {
    document.querySelectorAll('#comp-focus-toggles .toggle-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.focus === compState.focusMode);
    });

    const ingWrap = document.getElementById('comp-focus-ing-wrap');
    if (ingWrap) ingWrap.style.display = compState.focusMode === 'specificIngredient' ? 'inline-flex' : 'none';

    const skillWrap = document.getElementById('comp-focus-skill-wrap');
    if (skillWrap) skillWrap.style.display = compState.focusMode === 'mainSkill' ? 'inline-flex' : 'none';

    document.querySelectorAll('#comp-skill-mode-toggles .toggle-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.smode === (compState.mainSkillMetricMode || 'output'));
    });

    // Max Energy Single Compact Toggle Visual Sync
    const maxEnergyBtn = document.getElementById('comp-max-energy-toggle');
    if (maxEnergyBtn) {
        const isPeak = (compState.energyMode || 'peak') === 'peak';
        maxEnergyBtn.classList.toggle('active', isPeak);
        maxEnergyBtn.textContent = isPeak ? 'Max Energy (Peak)' : 'Daily Decay';
        maxEnergyBtn.title = isPeak ? 'Always >80% Energy (2.22x Speed) - Click to toggle Daily Decay' : 'Standard Daily Decay (1.65x Speed) - Click to toggle Max Energy';
    }

    // Global Max Main Skill Seeds Toggle Visual Sync
    const maxSeedsCheckbox = document.getElementById('comp-max-seeds-checkbox');
    const maxSeedsWrap = document.getElementById('comp-max-seeds-wrap');
    if (maxSeedsCheckbox) {
        maxSeedsCheckbox.checked = !!compState.isMaxSkillInvestment;
    }
    if (maxSeedsWrap) {
        maxSeedsWrap.classList.toggle('active', !!compState.isMaxSkillInvestment);
    }

    const activeHB = compState.externalHBStacks !== undefined ? compState.externalHBStacks : getTeammateHBStacks();
    document.querySelectorAll('#comp-hb-toggles .toggle-btn').forEach(b => {
        b.classList.toggle('active', parseInt(b.dataset.hb) === activeHB);
    });

    document.querySelectorAll('#comp-benchmark-bar .toggle-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.val === String(compState.benchmarkLevel));
    });

    // Sync always-visible Mobile Settings Strip (v197)
    const mobMaxBtn = document.getElementById('comp-mob-max-skills-btn');
    if (mobMaxBtn) mobMaxBtn.classList.toggle('active', !!isMaxSkillInvestment);
    const mobGctBtn = document.getElementById('comp-mob-gct-btn');
    if (mobGctBtn) mobGctBtn.classList.toggle('active', !!getIsGoodCampActive());
    const isMaxEn = getSoloEnergyMode() === 'max';
    const mobEnBtn = document.getElementById('comp-mob-energy-btn');
    if (mobEnBtn) mobEnBtn.classList.toggle('active', isMaxEn);
    const mobEnLbl = document.getElementById('comp-mob-energy-lbl');
    if (mobEnLbl) mobEnLbl.textContent = isMaxEn ? '150%' : 'Curve';
    const isHbFull = getHBMode() === 'team';
    const hbStacks = getTeammateHBStacks() || 0;
    const deskHbBtn = document.getElementById('comp-hb-mode-btn');
    if (deskHbBtn) deskHbBtn.classList.toggle('active', isHbFull);
    const deskHbLbl = document.getElementById('comp-hb-mode-lbl');
    if (deskHbLbl) deskHbLbl.textContent = isHbFull ? 'ON' : 'OFF';
    const deskHbVal = document.getElementById('comp-hb-count-val');
    if (deskHbVal) deskHbVal.textContent = `+${hbStacks}`;
    const mobHbBtn = document.getElementById('comp-mob-hb-mode-btn');
    if (mobHbBtn) mobHbBtn.classList.toggle('active', isHbFull);
    const mobHbLbl = document.getElementById('comp-mob-hb-mode-lbl');
    if (mobHbLbl) mobHbLbl.textContent = isHbFull ? 'ON' : 'OFF';
    const mobHbVal = document.getElementById('comp-mob-hb-count-val');
    if (mobHbVal) mobHbVal.textContent = `+${hbStacks}`;
    document.querySelectorAll('#comp-teammate-hb-pills, #comp-mob-hb-minus').forEach(el => {
        const stepper = el.closest('.mob-hb-stepper') || el;
        if (stepper) stepper.classList.toggle('hb-stepper-muted', !isHbFull);
    });
    document.querySelectorAll('#comp-mob-benchmark-bar .opt-mob-lv-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.val === String(compState.benchmarkLevel));
    });
    document.querySelectorAll('#comp-mob-focus-pills .opt-mob-dish-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.focus === compState.focusMode);
    });

    populateCompEventPresetDropdown();
}

function setupComparisonControls() {
    // 0. Always-Visible Mobile Settings Strip Listeners (v199: MAX/GCT/Energy/HB handled natively via delegated global classes)
    const deskHbMinus = document.getElementById('comp-hb-minus');
    if (deskHbMinus) {
        deskHbMinus.addEventListener('click', () => {
            const cur = getTeammateHBStacks() || 0;
            if (cur > 0) {
                setTeammateHBStacks(cur - 1);
                syncComparisonControlVisuals();
                renderComparisonTab();
            }
        });
    }
    const deskHbPlus = document.getElementById('comp-hb-plus');
    if (deskHbPlus) {
        deskHbPlus.addEventListener('click', () => {
            if (getHBMode() !== 'team') setHBMode('team');
            const cur = getTeammateHBStacks() || 0;
            if (cur < 4) {
                setTeammateHBStacks(cur + 1);
            }
            syncComparisonControlVisuals();
            renderComparisonTab();
        });
    }
    const newSessBtn = document.getElementById('comp-sessions-new-btn');
    if (newSessBtn) {
        newSessBtn.addEventListener('click', () => {
            const nextNum = (compSessionsStore.sessions.length || 0) + 1;
            const id = 'cs_' + Date.now();
            const freshSlots = ensureFiveCompSlots([]);
            compSessionsStore.sessions.push({
                id,
                name: `Comp ${nextNum}`,
                focusMode: compState.focusMode,
                focusIngredient: compState.focusIngredient,
                slots: freshSlots
            });
            compSessionsStore.activeId = id;
            compState.slots = freshSlots;
            saveCompSessions();
            saveComparisonState();
            closeCompSessionsModal();
            renderComparisonTab();
        });
    }
    const ingTriggerBtn = document.getElementById('comp-focus-ing-trigger-btn');
    const ingPopover = document.getElementById('comp-focus-ing-popover');
    if (ingTriggerBtn && ingPopover) {
        ingTriggerBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = ingPopover.style.display !== 'none';
            ingPopover.style.display = isOpen ? 'none' : 'grid';
        });
        document.addEventListener('click', (e) => {
            if (ingPopover.style.display !== 'none' && !ingPopover.contains(e.target) && e.target !== ingTriggerBtn && !ingTriggerBtn.contains(e.target)) {
                ingPopover.style.display = 'none';
            }
        });
    }
    const mobHbMinus = document.getElementById('comp-mob-hb-minus');
    if (mobHbMinus) {
        mobHbMinus.addEventListener('click', () => {
            const cur = getTeammateHBStacks() || 0;
            if (cur > 0) {
                setTeammateHBStacks(cur - 1);
                syncComparisonControlVisuals();
                renderComparisonTab();
            }
        });
    }
    const mobHbPlus = document.getElementById('comp-mob-hb-plus');
    if (mobHbPlus) {
        mobHbPlus.addEventListener('click', () => {
            if (getHBMode() !== 'team') setHBMode('team');
            const cur = getTeammateHBStacks() || 0;
            if (cur < 4) {
                setTeammateHBStacks(cur + 1);
            }
            syncComparisonControlVisuals();
            renderComparisonTab();
        });
    }
    document.querySelectorAll('#comp-mob-benchmark-bar .opt-mob-lv-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const deskBtn = document.querySelector(`#comp-benchmark-bar .toggle-btn[data-val="${btn.dataset.val}"]`);
            if (deskBtn) deskBtn.click();
        });
    });
    document.querySelectorAll('#comp-mob-focus-pills .opt-mob-dish-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            compState.focusMode = btn.dataset.focus;
            saveComparisonState();
            syncComparisonControlVisuals();
            renderComparisonTab();
        });
    });
    // 1. Comparison Focus Toggles
    document.querySelectorAll('#comp-focus-toggles .toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            compState.focusMode = btn.dataset.focus;
            saveComparisonState();
            syncComparisonControlVisuals();
            renderComparisonTab();
        });
    });

    // Specific Ingredient Dropdown
    const ingSelect = document.getElementById('comp-focus-ing-select');
    if (ingSelect) {
        ingSelect.addEventListener('change', (e) => {
            compState.focusIngredient = e.target.value;
            saveComparisonState();
            renderComparisonTab();
        });
    }

    // Main Skill Sub-Mode Toggles (Skill Output vs Procs/day)
    document.querySelectorAll('#comp-skill-mode-toggles .toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            compState.mainSkillMetricMode = btn.dataset.smode;
            saveComparisonState();
            syncComparisonControlVisuals();
            renderComparisonTab();
        });
    });

    // 2. Expert Bonus Toggles
    document.querySelectorAll('#comp-expert-toggles .toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            compState.expertBonus = btn.dataset.val;
            saveComparisonState();
            syncComparisonControlVisuals();
            renderComparisonTab();
        });
    });

    // 4. Event Bonus Planner Button & Preset Selector
    const compEventBtn = document.getElementById('comp-open-event-btn');
    if (compEventBtn) {
        compEventBtn.addEventListener('click', () => {
            if (typeof window.openEventPlannerModal === 'function') {
                window.openEventPlannerModal('comparison');
            }
        });
    }

    const evSelect = document.getElementById('comp-event-preset-select');
    if (evSelect) {
        evSelect.addEventListener('change', (e) => {
            const val = e.target.value;
            compState.eventConfig = buildPresetEventConfig(val, compState.eventConfig, loadSavedEventPresets());
            const islandInfo = ISLAND_DB[compState.island] || ISLAND_DB['Greengrass Isle'];
            if ((islandInfo && islandInfo.expertBonus) || compState.expertBonus !== 'none') {
                compState.eventConfig.berryOverride.useExpertSlots = true;
            }
            saveComparisonState();
            renderComparisonTab();
        });
    }

    const pinBtn = document.getElementById('comp-berry-pin-btn');
    if (pinBtn) {
        pinBtn.addEventListener('click', () => {
            berryPinStripOpen = !berryPinStripOpen;
            renderComparisonTab();
        });
    }

    // 5. Single Compact Max Energy Toggle
    const maxEnergyBtn = document.getElementById('comp-max-energy-toggle');
    if (maxEnergyBtn) {
        maxEnergyBtn.addEventListener('click', () => {
            compState.energyMode = (compState.energyMode || 'peak') === 'peak' ? 'decay' : 'peak';
            saveComparisonState();
            syncComparisonControlVisuals();
            renderComparisonTab();
        });
    }

    // 5b. Global Max Main Skill Seeds Toggle Checkbox
    const maxSeedsCheckbox = document.getElementById('comp-max-seeds-checkbox');
    const maxSeedsWrap = document.getElementById('comp-max-seeds-wrap');
    if (maxSeedsCheckbox) {
        maxSeedsCheckbox.addEventListener('change', () => {
            compState.isMaxSkillInvestment = maxSeedsCheckbox.checked;
            saveComparisonState();
            syncComparisonControlVisuals();
            renderComparisonTab();
        });
    }
    if (maxSeedsWrap) {
        maxSeedsWrap.addEventListener('click', (e) => {
            if (e.target !== maxSeedsCheckbox) {
                if (maxSeedsCheckbox) {
                    maxSeedsCheckbox.checked = !maxSeedsCheckbox.checked;
                    compState.isMaxSkillInvestment = maxSeedsCheckbox.checked;
                    saveComparisonState();
                    syncComparisonControlVisuals();
                    renderComparisonTab();
                }
            }
        });
    }

    // 6. External Helping Bonus Stacks Override (0..4)
    document.querySelectorAll('#comp-hb-toggles .toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const stacks = parseInt(btn.dataset.hb) || 0;
            compState.externalHBStacks = stacks;
            setTeammateHBStacks(stacks);
            saveComparisonState();
            syncComparisonControlVisuals();
            renderComparisonTab();
        });
    });

    // 7. Global Level Sync Bar + Sync All + Add Slot
    document.querySelectorAll('#comp-benchmark-bar .toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            compState.benchmarkLevel = btn.dataset.val;
            saveComparisonState();
            syncComparisonControlVisuals();
            renderComparisonTab();
        });
    });

    const syncAllBtn = document.getElementById('comp-sync-levels-btn');
    if (syncAllBtn) {
        syncAllBtn.addEventListener('click', () => {
            compState.slots.forEach(s => {
                if (s) s.overrideLevel = null;
            });
            saveComparisonState();
            renderComparisonTab();
        });
    }

    const addSlotBtn = document.getElementById('comp-add-slot-btn');
    if (addSlotBtn) {
        addSlotBtn.addEventListener('click', () => {
            if (compState.slots.length >= 5) return;
            compState.slots.push(createEmptyComparisonSlot());
            activeMobileCompSlot = compState.slots.length - 1;
            saveComparisonState();
            renderComparisonTab();
        });
    }

    const runQuickFillSimilar = (mode) => {
        const anchor = compState.slots.find(s => s && !s.isEmpty);
        if (!anchor) return;
        const anchorStats = getPokemonStats(anchor.species);
        const targetIng = (compState.focusMode === 'specificIngredient' && compState.focusIngredient)
            ? compState.focusIngredient
            : (anchor.ingA || anchorStats?.ingredients?.lvl1?.[0]?.name || '');
        const targetSkill = (anchor.mainSkill || anchorStats?.main_skill?.name || anchorStats?.main_skill || '').toString().toLowerCase().trim();
        const existingIds = new Set(compState.slots.filter(s => s && !s.isEmpty).map(s => s.boxMonId || `${s.species}|${s.nickname}|${s.actualLevel}`));

        const matches = (globalData || []).filter(mon => {
            const sp = getVal(mon, 'Pokemon') || mon.species || mon.name || '';
            const st = getPokemonStats(sp);
            if (!st) return false;
            const nick = getVal(mon, 'Nickname') || sp;
            const lvl = parseInt(getVal(mon, 'Level')) || 30;
            const key = mon.id || `${sp}|${nick}|${lvl}`;
            if (existingIds.has(key)) return false;

            if (mode === 'ingredient') {
                if (!targetIng) return false;
                const iA = getVal(mon, 'Ingredient A') || st.ingredients?.lvl1?.[0]?.name || '';
                const iB = getVal(mon, 'Ingredient B') || '';
                const iC = getVal(mon, 'Ingredient C') || '';
                return iA === targetIng || iB === targetIng || iC === targetIng;
            } else {
                if (!targetSkill) return false;
                const sk = (getVal(mon, 'Main Skill') || mon.mainSkill || st.main_skill?.name || st.main_skill || '').toString().toLowerCase().trim();
                return sk === targetSkill || (sk && targetSkill && (sk.includes(targetSkill.split('(')[0].trim()) || targetSkill.includes(sk.split('(')[0].trim())));
            }
        });

        // Sort matches by Level desc (strongest box contenders first)
        matches.sort((a, b) => (parseInt(getVal(b, 'Level')) || 0) - (parseInt(getVal(a, 'Level')) || 0));

        // Ensure up to 5 slots exist and fill empty slots
        while (compState.slots.length < 5 && compState.slots.filter(s => s && !s.isEmpty).length + matches.length > compState.slots.length) {
            compState.slots.push(createEmptyComparisonSlot());
        }
        let mIdx = 0;
        for (let i = 0; i < compState.slots.length && mIdx < matches.length; i++) {
            if (!compState.slots[i] || compState.slots[i].isEmpty) {
                compState.slots[i] = importMonToComparisonSlot(matches[mIdx++]);
            }
        }
        if (mode === 'ingredient' && targetIng) {
            compState.focusMode = 'specificIngredient';
            compState.focusIngredient = targetIng;
        } else if (mode === 'skill') {
            compState.focusMode = 'mainSkill';
        }
        saveComparisonState();
        renderComparisonTab();
    };

    const sameIngBtn = document.getElementById('comp-fill-same-ing-btn');
    if (sameIngBtn) sameIngBtn.addEventListener('click', () => runQuickFillSimilar('ingredient'));

    const sameSkillBtn = document.getElementById('comp-fill-same-skill-btn');
    if (sameSkillBtn) sameSkillBtn.addEventListener('click', () => runQuickFillSimilar('skill'));

    syncComparisonControlVisuals();
}

// ============================================================================
// MAIN COMPARISON WORKSPACE RENDERER
// ============================================================================

export function renderComparisonTab() {
    const grid = document.getElementById('comp-slots-grid');
    if (!grid) return;

    if (currentIsland) compState.island = currentIsland;
    if (islandAreaBonuses && compState.island) compState.areaBonus = islandAreaBonuses[compState.island] || 0;

    populateCompEventPresetDropdown();

    const defaultFavBerries = resolveDefaultIslandBerries(compState.island);
    const effectiveEventConfig = getEffectiveEventConfigForTab('comparison');
    const activeEnergyMode = getSoloEnergyMode() === 'decay' ? 'decay' : 'peak';
    const analysis = analyzeComparisonWorkspace(compState, {
        ISLAND_DB,
        defaultFavBerries,
        isMaxSkillInvestment: getMaxSkillSeeds(),
        externalHBStacks: getHBMode() === 'team' ? getTeammateHBStacks() : 0,
        expertSettings: getExpertSettings(),
        expertBonus: expertWeeklyBonus || 'none',
        energyMode: activeEnergyMode,
        eventConfig: effectiveEventConfig,
        activeMealIngredients
    });

    // Keep focusIngredient synced with resolved ingredient
    compState.focusIngredient = analysis.focusIngredient;

    // Update Specific Ingredient Matrix Trigger & Popover (Visual Dashboard Style)
    const ingTriggerIcon = document.getElementById('comp-focus-ing-trigger-icon');
    const ingTriggerName = document.getElementById('comp-focus-ing-trigger-name');
    const ingPopover = document.getElementById('comp-focus-ing-popover');
    if (ingTriggerIcon && analysis.focusIngredient) {
        ingTriggerIcon.src = `assets/ingredients/${slugify(analysis.focusIngredient)}.png`;
        ingTriggerIcon.style.display = '';
    }
    if (ingTriggerName) {
        ingTriggerName.textContent = analysis.focusIngredient || 'Select Ingredient';
    }
    if (ingPopover) {
        const { activeIngredients, otherIngredients } = analysis.availableIngredients;
        const combined = [...activeIngredients, ...otherIngredients.filter(i => !activeIngredients.includes(i))];
        ingPopover.innerHTML = combined.map(i => {
            const isAct = i === analysis.focusIngredient;
            const isCompared = activeIngredients.includes(i);
            return `
        <button type="button" class="comp-ing-matrix-item icon-only ${isAct ? 'active' : ''} ${isCompared ? 'in-slots' : ''}" data-ing="${i}" title="${i}${isCompared ? ' (produced by compared slots)' : ''}" aria-label="${i}">
          <img src="assets/ingredients/${slugify(i)}.png" class="comp-ing-matrix-img" alt="${i}" onerror="this.onerror=null; this.src='assets/ingredients/fancyapple.png'">
        </button>
      `;
        }).join('');

        ingPopover.querySelectorAll('.comp-ing-matrix-item').forEach(btn => {
            btn.addEventListener('click', () => {
                compState.focusIngredient = btn.dataset.ing;
                ingPopover.style.display = 'none';
                saveComparisonState();
                renderComparisonTab();
            });
        });
    }

    // Update Island Favorite Berries preview & Spotlight / Berry Pin strips
    const favPreview = document.getElementById('comp-fav-berries-preview');
    if (favPreview) {
        const { favBerries, expertSettings } = analysis.baselineEnv;
        favPreview.innerHTML = favBerries.length > 0
            ? favBerries.map(b => {
                const isMain = !!(expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots) && expertSettings.mainBerry === b);
                const is24x = !!(expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots) && expertSettings.bonus === 'berry');
                const multLbl = is24x ? (isMain ? '2.4x Main' : '2.4x Sub') : (isMain ? '2.0x Main' : '2.0x Fav');
                return `<span style="display:inline-flex;align-items:center;gap:1px;" title="${b} (${multLbl})">${isMain ? '<span style="font-size:0.68rem;">Main</span>' : ''}<img src="assets/items/${slugify(b)}berry.png" style="width:19px;height:19px;vertical-align:middle;"></span>`;
            }).join(' ')
            : `<span style="font-size:0.72rem; color:#94a3b8;">None</span>`;
    }

    renderCompSubBars(analysis);

    // Update Add Slot button state (2..5 columns)
    const addSlotBtn = document.getElementById('comp-add-slot-btn');
    if (addSlotBtn) {
        const count = compState.slots.length;
        addSlotBtn.textContent = count >= 5 ? `Max 5 Slots` : `Add Slot (${count}/5)`;
        addSlotBtn.disabled = count >= 5;
    }

    // Mobile Island pill (with berries, Expert Bonus badge & chevron) + quick slot selector bar
    const mobIslandPill = document.getElementById('comp-mobile-island-pill');
    if (mobIslandPill) {
        const { favBerries, expertSettings } = analysis.baselineEnv;
        const islandArt = COMP_ISLAND_ART_MAP[compState.island] || 'assets/Islands/Greengrass_Isle.png';
        const mobBerriesHtml = (favBerries || []).map(b => {
            const isMain = !!(expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots) && expertSettings.mainBerry === b);
            const roleCls = (expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots)) ? (isMain ? 'main-fav' : 'sub-fav') : '';
            return `<span class="island-berry-pill-clean icon-only ${roleCls}" title="${b} Berry"><img src="assets/items/${slugify(b)}berry.png" class="island-berry-icon-mini" alt="${b}" onerror="this.onerror=null; this.src='assets/berries/${slugify(b)}.png'"></span>`;
        }).join('');
        const expBonusKey = (expertSettings && (expertSettings.isExpertMode || expertSettings.useExpertSlots)) ? (expertSettings.bonus || 'none') : 'none';
        const expMap = {
            berry: { icon: 'assets/icons/Berry Icon.webp', cls: 'spec-berry', txt: '2.4x', tip: 'Expert Berry Bonus (2.4x)' },
            ingredient: { icon: 'assets/icons/Ingredient Icon.webp', cls: 'spec-ing', txt: '+1/+2', tip: 'Expert Ingredient Bonus (+1/+2)' },
            skill: { icon: 'assets/icons/Skill Icon.webp', cls: 'spec-skill', txt: '1.25x', tip: 'Expert Skill Bonus (1.25x)' }
        };
        const expBadge = expMap[expBonusKey]
            ? `<span class="mob-expert-bonus-pill" title="${expMap[expBonusKey].tip}"><img src="${expMap[expBonusKey].icon}" class="spec-badge-icon ${expMap[expBonusKey].cls} spec-size-xs" alt="" /><span>${expMap[expBonusKey].txt}</span></span>`
            : '';
        mobIslandPill.innerHTML = `
            <img src="${islandArt}" class="opt-mob-island-thumb" alt="" onerror="this.style.display='none'"/>
            <span class="mob-ctx-island-name">${compState.island}${compState.areaBonus ? ` (+${compState.areaBonus}%)` : ''}</span>
            <span class="mob-island-berries-inline">${mobBerriesHtml}${expBadge}</span>
            <svg class="mob-island-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        `;
    }

    renderAllEventStatusBanners();
    renderMobileCompSlotBar(analysis, grid);

    // Configure dynamic column count (2 to 5 side-by-side columns on desktop)
    const colCount = Math.max(2, Math.min(5, compState.slots.length));
    grid.style.setProperty('--comp-cols', String(colCount));
    grid.innerHTML = '';

    const energyDesc = describeEnergyBaseline(
        activeEnergyMode,
        compState.customEnergyMult,
        effectiveEventConfig
    );

    analysis.slotCards.forEach((sc, idx) => {
        const cardEl = buildComparisonSlotCard(sc, idx, analysis, energyDesc);
        grid.appendChild(cardEl);
    });
    applyMobileCompSlotVisibility(grid);

    // Render Bottom Level Scaling & Optimal Breakpoint Matrix
    syncActiveCompSession(analysis);
    renderLevelScalingMatrixSection(analysis);
}

function renderCompSubBars() {
    // Event targeting & berry pinning are managed centrally via the Global Event Planner modal.
    const spotBar = document.getElementById('comp-spotlight-strip');
    if (spotBar) {
        spotBar.style.display = 'none';
        spotBar.innerHTML = '';
    }
    const pinStrip = document.getElementById('comp-berry-pin-strip');
    if (pinStrip) {
        pinStrip.style.display = 'none';
        pinStrip.innerHTML = '';
    }
}

function renderMobileCompSlotBar(analysis, grid) {
    const bar = document.getElementById('comp-mobile-slot-bar');
    if (!bar) return;
    bar.innerHTML = '';

    if (activeMobileCompSlot >= analysis.slotCards.length) {
        activeMobileCompSlot = Math.max(0, analysis.slotCards.length - 1);
    }

    const activeCount = analysis.slotCards.filter(c => !c.isEmpty).length;

    analysis.slotCards.forEach((sc, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isLeader = !sc.isEmpty && !!sc.deltaBadge?.isLeader && activeCount > 1;
        btn.className = `team-mob-slot-btn ${idx === activeMobileCompSlot ? 'active' : ''} ${isLeader ? 'mob-slot-leader' : ''}`;
        if (!sc.isEmpty) {
            const spUrl = getSpriteForSpeciesOrSlot(sc.slot);
            const focusShort = sc.focusMetric?.shortFormatted || '';
            btn.innerHTML = `
        <span class="mob-slot-idx" style="color:${isLeader ? '#16a34a' : COMP_SLOT_COLORS[idx % COMP_SLOT_COLORS.length]};">${isLeader ? '#1' : `S${idx + 1}`}</span>
        <img src="${spUrl}" class="mob-slot-mini-sprite" alt="${sc.slot.nickname}" onerror="this.onerror=null; this.src='assets/pokemon/default.png'" />
        <span class="mob-slot-mini-name">${sc.slot.nickname}</span>
        ${focusShort ? `<span class="mob-slot-mini-val ${isLeader ? 'leader' : ''}">${focusShort}</span>` : ''}
      `;
        } else {
            btn.innerHTML = `
        <span class="mob-slot-idx">S${idx + 1}</span>
        <span class="mob-slot-empty-plus">+</span>
        <span class="mob-slot-mini-name">Empty</span>
      `;
        }
        btn.addEventListener('click', () => {
            activeMobileCompSlot = idx;
            bar.querySelectorAll('.team-mob-slot-btn').forEach((b, j) => b.classList.toggle('active', j === idx));
            applyMobileCompSlotVisibility(grid);
            if (mobileCompViewMode === 'stack') {
                const cards = grid.querySelectorAll('.comp-slot-card');
                if (cards[idx]) {
                    cards[idx].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            }
        });
        bar.appendChild(btn);
    });
}

// ============================================================================
// INDIVIDUAL COMPARISON CARD + INLINE SANDBOX QUICK EDITOR
// ============================================================================

function openCompSlotSandboxModal(idx, existingSlot = null) {
    let initialData = null;
    if (existingSlot && existingSlot.species) {
        const subArr = [];
        [10, 25, 50, 70, 80].forEach(lvl => {
            if (existingSlot.subskills?.[lvl]) {
                subArr.push({ level: lvl, name: existingSlot.subskills[lvl] });
            }
        });
        initialData = {
            Pokemon: existingSlot.species,
            Nickname: existingSlot.nickname || existingSlot.species,
            Level: existingSlot.overrideLevel ?? existingSlot.actualLevel ?? 30,
            Nature: existingSlot.nature || 'Hardy',
            Mint: !!existingSlot.isMinted,
            Evolutions: existingSlot.evolutions || 0,
            'Skill Seeds': existingSlot.skillSeeds || 0,
            'Sleep Hours': existingSlot.sleepHours || 0,
            'Ingredient A': existingSlot.ingA || '',
            'Ingredient B': existingSlot.ingB || '',
            'Ingredient C': existingSlot.ingC || '',
            Subskills: JSON.stringify(subArr),
            'Main Skill': existingSlot.customSkill || ''
        };
    }
    openAddMonModalForSandbox({
        title: existingSlot ? `Edit Slot ${idx + 1} Build` : `New Sandbox Build (Slot ${idx + 1})`,
        initialData,
        onSave: (mon) => {
            const imported = importMonToComparisonSlot(mon, idx);
            if (imported) {
                imported.sourceType = 'sandbox';
                imported.boxMonId = null;
                compState.slots[idx] = imported;
                saveComparisonState();
                renderComparisonTab();
            }
        }
    });
}

function buildComparisonSlotCard(sc, idx, analysis, energyDesc) {
    const slot = sc.slot;
    const slotColor = COMP_SLOT_COLORS[idx % COMP_SLOT_COLORS.length];
    const canRemoveColumn = compState.slots.length > 2;
    const card = document.createElement('div');
    const isLeaderCard = !!(sc.deltaBadge && sc.deltaBadge.isLeader);
    card.className = `comp-slot-card team-member-col-card ${isLeaderCard ? 'comp-leader-card' : ''}`;
    card.style.setProperty('--slot-accent', slotColor);

    // Empty Slot View (Always 5 Fixed Slots — Matches Team Analysis & Evaluator Load from Box)
    if (sc.isEmpty) {
        card.innerHTML = `
      <div class="comp-slot-toolbar">
        <span class="comp-slot-tag" style="color:${slotColor};">S${idx + 1}</span>
      </div>
      <div class="team-col-header empty-header comp-empty-box unified-empty-slot">
        <span class="empty-slot-label">SLOT ${idx + 1}</span>
        <div class="empty-slot-actions">
          <button type="button" class="secondary-btn comp-ws-btn empty-slot-act-btn" data-act="load-box" title="Import an existing Pokémon from your Box">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            <span>Load from Box</span>
          </button>
          <button type="button" class="secondary-btn comp-ws-btn empty-slot-act-btn" data-act="new-sandbox" title="Test a custom Pokémon that is not in your Box">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>Custom Build</span>
          </button>
        </div>
      </div>
    `;
        card.querySelector('[data-act="load-box"]').addEventListener('click', () => openCompPickerModal(idx));
        card.querySelector('[data-act="new-sandbox"]').addEventListener('click', () => {
            openCompSlotSandboxModal(idx, null);
        });
        return card;
    }

    // Populated Slot View
    const ev = sc.eval;
    const prod = ev.prod;
    const stats = ev.stats;
    const sprite = getSpriteForSpeciesOrSlot(slot);
    const isEditing = editingSlotIds.has(slot.slotId);
    const berryName = prod.berryName || stats.berry || 'Grepa';
    const berrySlug = slugify(berryName);
    const isFav = !!prod.isFavorite;
    const berryMult = prod.berryMultiplier || (isFav ? 2.0 : 1.0);
    const hasOverrideLvl = slot.overrideLevel !== null && slot.overrideLevel !== undefined;

    // Strict Single-Line 5-Column Subskill Badges (Matching Visual Dashboard & Team Analysis 1:1)
    const subPillsHtml = [10, 25, 50, 70, 80].map(lvl => {
        const sName = slot.subskills?.[lvl];
        if (!sName) {
            return `<span class="ta-dash-sub-badge sub-locked" title="Lv.${lvl}: Empty">--</span>`;
        }
        const unlocked = ev.level >= lvl;
        const rawCls = getSubskillChipClass(sName);
        const code = SUBSKILL_SHORT_CODES[sName] || sName.slice(0, 3).toUpperCase();
        return `<span class="ta-dash-sub-badge ${unlocked ? rawCls : 'sub-locked'}" title="Lv.${lvl}: ${sName} (${unlocked ? 'Active' : 'Unlocks at Lv.' + lvl})">${code}</span>`;
    }).join('');

    // Contextual Inline Modifiers (placed beside Berry, Ingredients, Main Skill & Frequency; toggled via Modifiers ON/OFF)
    const expSet = analysis?.baselineEnv?.expertSettings;
    const isExpActive = !!(expSet && (expSet.isExpertMode || expSet.useExpertSlots));
    const isCyanExp = (compState.island || '').toLowerCase().includes('cyan');
    const berryModParts = [];
    if (isFav) {
        const is24x = isExpActive && expSet.bonus === 'berry';
        berryModParts.push(`<span class="inline-mod-tag mod-berry" title="Favored Berry (${is24x ? '2.4x Expert' : '2.0x'})">${is24x ? '2.4x' : '2.0x'}</span>`);
    }
    const ingModParts = [];
    if (isExpActive && expSet.bonus === 'ingredient' && isFav) {
        ingModParts.push(`<span class="inline-mod-tag mod-ing" title="Expert Ingredient Bonus (+1/+2)">+1/+2</span>`);
    }
    const skillModParts = [];
    if (isExpActive && expSet.bonus === 'skill' && isFav) {
        skillModParts.push(`<span class="inline-mod-tag mod-skill" title="Expert Skill Trigger Bonus (1.25x)">1.25x</span>`);
    }
    if (isExpActive && expSet.mainBerry === berryName) {
        skillModParts.push(`<span class="inline-mod-tag mod-skill" title="Expert Main Berry: +1 Main Skill Lv">+1 Lv</span>`);
    }
    const freqModParts = [];
    if (isExpActive && expSet.mainBerry === berryName) {
        const spdPct = isCyanExp ? '+20%' : '+10%';
        freqModParts.push(`<span class="inline-mod-tag mod-spd-pos" title="Expert Main Berry Speed Boost (${spdPct})">${spdPct}</span>`);
    } else if (isExpActive && !isFav) {
        const penPct = isCyanExp ? '-35%' : '-15%';
        freqModParts.push(`<span class="inline-mod-tag mod-spd-neg" title="Expert Non-Favored Speed Penalty (${penPct})">${penPct}</span>`);
    }
    if (prod.eventBadges && prod.eventBadges.length > 0) {
        prod.eventBadges.forEach(b => {
            const txt = String(b.text || '');
            const lo = txt.toLowerCase();
            if (lo.includes('ing')) ingModParts.push(`<span class="inline-mod-tag mod-ing" title="${b.title || txt}">${txt}</span>`);
            else if (lo.includes('proc') || lo.includes('skill') || lo.includes('lv')) skillModParts.push(`<span class="inline-mod-tag mod-skill" title="${b.title || txt}">${txt}</span>`);
            else if (lo.includes('spd') || lo.includes('freq') || lo.includes('help')) freqModParts.push(`<span class="inline-mod-tag mod-spd-pos" title="${b.title || txt}">${txt}</span>`);
            else if (lo.includes('berry')) berryModParts.push(`<span class="inline-mod-tag mod-berry" title="${b.title || txt}">${txt}</span>`);
        });
    }
    const berryModHtml = berryModParts.join('');
    const ingModHtml = ingModParts.join('');
    const skillModHtml = skillModParts.join('');
    const freqModHtml = freqModParts.join('');
    const eventBadgesHtml = '';

    // Inline Subscript Ingredient Chain (A/B/C with drop counts, matching Team Analysis)
    const ingACount = stats.ingredients?.lvl1?.find(i => i.name === slot.ingA)?.count || stats.ingredients?.lvl1?.[0]?.count || 1;
    const ingBCount = stats.ingredients?.lvl30?.find(i => i.name === slot.ingB)?.count || stats.ingredients?.lvl30?.[0]?.count || 2;
    const ingCCount = stats.ingredients?.lvl60?.find(i => i.name === slot.ingC)?.count || stats.ingredients?.lvl60?.[0]?.count || 3;
    const ingChainHtml = `
      <div class="ta-ing-sub-chain" title="Spread: ${slot.ingA} (${ingACount}) / ${slot.ingB} (${ingBCount}) / ${slot.ingC} (${ingCCount})">
        <span class="ta-ing-sub-item" title="Lv.1 A: ${slot.ingA} x${ingACount}"><img src="assets/ingredients/${slugify(slot.ingA)}.png" alt="${slot.ingA}" onerror="this.style.display='none'" /><sub>${ingACount}</sub></span>
        <span class="ta-ing-sub-item ${ev.level < 30 ? 'locked' : ''}" title="Lv.30 B: ${slot.ingB} x${ingBCount}"><img src="assets/ingredients/${slugify(slot.ingB)}.png" alt="${slot.ingB}" onerror="this.style.display='none'" /><sub>${ingBCount}</sub></span>
        <span class="ta-ing-sub-item ${ev.level < 60 ? 'locked' : ''}" title="Lv.60 C: ${slot.ingC} x${ingCCount}"><img src="assets/ingredients/${slugify(slot.ingC)}.png" alt="${slot.ingC}" onerror="this.style.display='none'" /><sub>${ingCCount}</sub></span>
      </div>
    `;

    // Relative Delta Banner
    const db = sc.deltaBadge;
    const deltaBannerCls = db.isLeader ? 'leader' : (db.isZero ? 'zero' : 'runner-up');

    // Ingredient Yields Grid (highlights focus ingredient if Specific Ingredient focus is active!)
    const ingEntries = Object.entries(ev.combinedIngYields || {}).filter(([, amt]) => amt > 0.01);
    const ingGridHtml = ingEntries.length > 0
        ? ingEntries.map(([name, amt]) => {
            const isFocusIng = analysis.focusMode === 'specificIngredient' && name === analysis.focusIngredient;
            return `
          <div class="ing-chip ${isFocusIng ? 'comp-target-ing-glow' : ''}" title="${name}: ${amt.toFixed(1)}/day">
            <img src="assets/ingredients/${slugify(name)}.png" class="comp-ing-chip-icon" alt="${name}" onerror="this.style.display='none'">
            <span>${amt.toFixed(1)}</span>
          </div>
        `;
        }).join('')
        : `<span style="font-size:0.72rem; color:#94a3b8;">No unlocked drops</span>`;

    // Main Skill Header Icon & Styled Chips (Matching Team Analysis)
    const rawSkillName = slot.mainSkill || stats.main_skill || prod.mainSkill || '';
    const skillIconUrl = getMainSkillIconPath(rawSkillName);
    const skillBoostHtml = prod.rawSkillLevelBoost > 0
        ? `<span class="skill-boost-pill" title="Base Lv.${prod.unboostedSkillLevel} +${prod.rawSkillLevelBoost} Event Boost (capped at Lv.${prod.maxSkillLevel})">[+${prod.rawSkillLevelBoost}]</span>`
        : '';

    const compStrIcon = `<img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-chip-icon" alt="Str" />`;
    const compEnIcon = `<img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-chip-icon" alt="En" />`;
    const compIngIcon = `<img src="assets/icons/Sleep_Ingredient_Icon_S.png" class="ta-chip-icon" alt="Ing" />`;
    const compPotIcon = `<img src="assets/icons/Sleep_Pot_Icon_S.png" class="ta-chip-icon" alt="Pot" />`;
    const compTastyIcon = `<img src="assets/icons/Sleep_Tasty_Icon_S.png" class="ta-chip-icon" alt="Tasty" />`;
    const compShardIcon = `<img src="assets/icons/120px-Sleep_Skill_Dream_Shard_Magnet_S.png" class="ta-chip-icon" alt="Shards" />`;
    const compGenBerryIcon = `<img src="assets/icons/Sleep_Berry_Icon_S.png" class="ta-chip-icon" alt="Berries" />`;
    const compZoneIcon = `<img src="assets/icons/120px-Sleep_Skill_Berry_Zone.png" class="ta-chip-icon" alt="Zone" />`;

    const skillChipsArr = [];
    if (prod.skillYields && prod.skillYields.length > 0) {
        prod.skillYields.forEach(sy => {
            const rawText = (sy.formatted || '').replace(/<[^>]+>/g, '').trim();
            if (!rawText) return;
            // 1. Deterministic Ingredient Draw (Crustle, Mawile, Honchkrow, Ribombee, Sandslash, Hawlucha, Delibird, Plus)
            if (sy.isDrawSkill && Array.isArray(sy.drawPool) && sy.drawPool.length > 0) {
                const share = Number(sy.drawShare || ((sy.dailyYield || 0) / sy.drawPool.length));
                const poolChips = sy.drawPool.map(pName => {
                    const pSlug = slugify(pName);
                    return `<span class="rx-val-chip ing" title="${pName}: +${share.toFixed(1)}/d"><img src="assets/ingredients/${pSlug}.png" class="ta-chip-icon" alt="${pName}" onerror="this.style.display='none'" />+${share.toFixed(1)}</span>`;
                }).join('');
                skillChipsArr.push(poolChips);
                if (Number(sy.rawStr) > 0) {
                    skillChipsArr.push(`<span class="rx-val-chip str" title="Estimated Ingredient Draw Strength">${compStrIcon}+${Math.floor(sy.rawStr).toLocaleString()}</span>`);
                }
                return;
            }
            // 2. Berry Burst / Lunar Blessing / Draco Meteor / Disguise
            if (sy.type === 'berries_self' || sy.type === 'berries') {
                const bSlug = slugify(sy.berryName || berryName);
                const bAmt = Number(sy.dailyYield || 0).toFixed(1);
                skillChipsArr.push(`<span class="rx-val-chip" style="background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;" title="${berryName} Berries: +${bAmt}/d"><img src="assets/berries/${bSlug}.png" class="ta-chip-icon" alt="${berryName}" onerror="this.src='assets/items/${bSlug}berry.png'" />+${bAmt}</span>`);
                const bStr = Number(sy.skillBerryStrength || sy.rawStr || 0);
                if (bStr > 0) {
                    skillChipsArr.push(`<span class="rx-val-chip str">${compStrIcon}+${Math.floor(bStr).toLocaleString()}</span>`);
                }
                return;
            }
            if (sy.type === 'berries_team') {
                const tAmt = Number(sy.dailyYield || 0).toFixed(1);
                skillChipsArr.push(`<span class="rx-val-chip" style="background:#fdf2f8;border:1px solid #fbcfe8;color:#9d174d;" title="Team Berries: +${tAmt}/d">${compGenBerryIcon}+${tAmt} Team</span>`);
                return;
            }
            // 3. Berry Zone (Mewtwo Psystrike)
            if (sy.type === 'zone_multiplier') {
                const zStr = Math.round(Number(sy.zoneBonusStr || 0)).toLocaleString();
                const zPct = Number(sy.bAvg || 0).toFixed(1);
                skillChipsArr.push(`<span class="rx-val-chip helps" title="Mago Berry Zone (+${zPct}% avg)">${compZoneIcon}+${zStr} (${zPct}%)</span>`);
                return;
            }
            // 4. Dream Shards
            if (sy.type === 'dream_shards' || rawText.includes('Shard')) {
                const m = rawText.match(/([+-]?[\d,.]+)/);
                skillChipsArr.push(`<span class="rx-val-chip helps" title="${rawText}">${compShardIcon}${m ? `+${m[1].replace(/^\+/, '')}` : rawText}</span>`);
                return;
            }
            // 5. Pot Expansion
            if (sy.type === 'pot_expansion' || rawText.includes('Pot')) {
                const m = rawText.match(/([+-]?[\d,.]+)/);
                skillChipsArr.push(`<span class="rx-val-chip pot" title="${rawText}">${compPotIcon}${m ? `+${m[1].replace(/^\+/, '')}` : rawText} Pot</span>`);
                return;
            }
            // 6. Tasty Chance / Crit
            if (sy.isTasty || sy.type === 'tasty_chance' || rawText.includes('Crit') || rawText.includes('Tasty')) {
                const m = rawText.match(/([+-]?[\d,.]+%)/);
                skillChipsArr.push(`<span class="rx-val-chip crit" title="${rawText}">${compTastyIcon}${m ? `+${m[1].replace(/^\+/, '')}` : rawText} Crit</span>`);
                return;
            }
            // 7. Energy
            if (sy.type === 'energy' || rawText.includes('Energy')) {
                const m = rawText.match(/([+-]?[\d,.]+)/);
                skillChipsArr.push(`<span class="rx-val-chip en" title="${rawText}">${compEnIcon}${m ? `${m[1].startsWith('-') ? m[1] : '+' + m[1].replace(/^\+/, '')}` : rawText} En</span>`);
                return;
            }
            // 8. Random Ingredient Magnet / Bulk Up / Present
            if (sy.type === 'ingredients' || rawText.includes('Ing')) {
                const m = rawText.match(/([+-]?[\d,.]+)/);
                skillChipsArr.push(`<span class="rx-val-chip ing" title="${rawText}">${compIngIcon}${m ? `+${m[1].replace(/^\+/, '')}` : rawText} Ing</span>`);
                if (Number(sy.rawStr) > 0) {
                    skillChipsArr.push(`<span class="rx-val-chip str">${compStrIcon}+${Math.floor(sy.rawStr).toLocaleString()}</span>`);
                }
                return;
            }
            // 9. Extra Helpful / Helper Boost / Heal Pulse Items
            if (sy.type === 'item_proc' || sy.type === 'item_proc_items') {
                const helpsAmt = Number(sy.dailyYield || 0).toFixed(1);
                skillChipsArr.push(`<span class="rx-val-chip helps" title="Extra Helps: +${helpsAmt}/d"><img src="assets/icons/120px-Sleep_Skill_Extra_Helpful_S.png" class="ta-chip-icon" alt="Helps" />+${helpsAmt} Helps</span>`);
                if (Number(ev.skillStrength) > 0) {
                    skillChipsArr.push(`<span class="rx-val-chip str">${compStrIcon}+${Math.floor(ev.skillStrength).toLocaleString()}</span>`);
                }
                return;
            }
            if (sy.type === 'item_proc_str') {
                // Already rendered alongside item_proc_items above (prevents duplicate Heal Pulse strength chip)
                return;
            }
            // 9B. Skillful Help S (Hisuian Growlithe / Arcanine teammate skill activation rolls)
            if (sy.type === 'skill_activation_rolls') {
                const rolls = Number(sy.dailyYield || 0).toFixed(2);
                skillChipsArr.push(`<span class="rx-val-chip helps" title="${rawText}"><img src="assets/icons/120px-Sleep_Skill_Extra_Helpful_S.png" class="ta-chip-icon" alt="Skillful Help" />+${rolls} Skill Procs</span>`);
                return;
            }
            // 10. Charge Strength / Fallback
            if (sy.type === 'strength' || sy.type === 'strength_random' || rawText.includes('Str')) {
                const m = rawText.match(/([+-]?[\d,.]+)/);
                skillChipsArr.push(`<span class="rx-val-chip str" title="${rawText}">${compStrIcon}${m ? `+${m[1].replace(/^\+/, '')}` : rawText}</span>`);
            } else {
                skillChipsArr.push(`<span class="rx-val-chip str" title="${rawText}">${rawText}</span>`);
            }
        });
    }
    const skillLinesHtml = skillChipsArr.length > 0
        ? `<div class="rx-skill-base-vals">${skillChipsArr.join('')}</div>`
        : `<div class="rx-skill-base-vals"><span class="rx-val-chip str">${compStrIcon}+${(ev.skillStrength || 0).toLocaleString()}</span></div>`;

    // Breakpoint Summary Pills on Card Footer
    const bp = sc.breakpoints;
    const spikePillHtml = bp?.spikeBadge
        ? `<div class="comp-bp-mini-pill ${bp.spikeBadge.type === 'none' ? 'muted' : 'spike'}" title="${bp.spikeBadge.detail || ''}">${bp.spikeBadge.text}</div>`
        : '';
    const stopClass = bp?.stoppingWarning?.type === 'worth_it'
        ? 'safe'
        : (bp?.stoppingWarning?.type === 'diminishing' ? 'diminish' : 'warn');
    const stopPillHtml = bp?.stoppingWarning
        ? `<div class="comp-bp-mini-pill ${stopClass}" title="${bp.stoppingWarning.text}">${bp.stoppingWarning.shortText}</div>`
        : '';

    const hbStacks = Number(analysis?.baselineEnv?.externalHBStacks) || 0;

    card.innerHTML = `
    <!-- Slot Action Toolbar & Leader Badge Strip (Team Analysis Parity) -->
    <div class="comp-slot-toolbar compact-header-strip">
      <div class="comp-slot-hdr-top">
        <span class="comp-slot-tag" style="color:${slotColor};">S${idx + 1}</span>
        <div class="species-actions-row ta-slot-actions-row comp-ta-actions">
          <button type="button" class="species-act-link edit" data-act="quick-edit" title="Edit Species, Level, Nature, Mint, Ingredients & Subskills">Edit</button>
          <span class="species-act-divider">|</span>
          <button type="button" class="species-act-link duplicate" data-act="load-box" title="Swap with a Pokémon from your Box">Swap</button>
          <span class="species-act-divider">|</span>
          <button type="button" class="species-act-link clone" data-act="clone-slot" title="Duplicate into another slot to test What-If changes">Duplicate</button>
          <span class="species-act-divider">|</span>
          <button type="button" class="species-act-link delete clear-x-btn" data-act="clear-slot" title="Clear Slot ${idx + 1}" aria-label="Clear Slot ${idx + 1}">&times;</button>
        </div>
      </div>
      <span class="comp-delta-pill ${deltaBannerCls}" title="${db.subText || db.text}">${db.text}</span>
    </div>

    <!-- Standardized Card Header: Identity & Build Row (Matching Team Analysis) -->
    <div class="team-col-header comp-compact-identity">
      <div style="display:flex; align-items:center; gap:8px; width:100%;">
        <img src="${sprite}" style="width:40px; height:40px; object-fit:contain; flex-shrink:0;" onerror="this.onerror=null; this.src='assets/pokemon/default.png'">
        <div style="display:flex; flex-direction:column; overflow:hidden; flex:1; min-width:0; gap:2px;">
          <div style="display:flex; align-items:baseline; justify-content:space-between; gap:4px; width:100%;">
            <strong style="font-size:0.86rem; color:#0f172a; white-space:nowrap; text-overflow:ellipsis; overflow:hidden;" title="${slot.nickname} (${slot.species})">${slot.nickname}</strong>
            ${(typeof sc.speciesCeilingPct === 'number') ? `
              <span class="comp-ceiling-badge" title="${sc.slot.species} Absolute Potential Ceiling @ Lv.${ev.level}: ${sc.speciesCeilingVal} (${sc.speciesCeilingDesc || 'Optimal roll'})">
                <strong>${sc.speciesCeilingPct}%</strong>
              </span>
            ` : ''}
          </div>
          <div style="font-size:0.69rem; color:#64748b; display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
            <span class="comp-lvl-stepper" title="Tweak this card's level independently">
              <button type="button" class="comp-lvl-step-btn" data-lvl-delta="-1">−</button>
              <strong>Lv.${ev.level}</strong>
              <button type="button" class="comp-lvl-step-btn" data-lvl-delta="1">+</button>
            </span>
            ${hasOverrideLvl ? `<button type="button" class="comp-lvl-reset-pin" data-act="reset-lvl" title="Pinned to Lv.${ev.level} — click to re-sync with Global Benchmark">${renderIcon('refreshCw', { size: 11 })}</button>` : ''}
            <span>&bull; <strong style="color:#1e293b;">${slot.nature}</strong></span>
          </div>
          <div class="ta-identity-drops-row">
            <span class="ta-berry-inline-pill ${isFav ? 'fav-berry-glow' : ''}" title="${berryName} Berry (x${prod.berryPerHelp} per help)">
              <img src="assets/berries/${berrySlug}.png" alt="${berryName}" onerror="this.src='assets/items/${berrySlug}berry.png'">
              <span>x${prod.berryPerHelp}</span>
            </span>
            ${ingChainHtml}
          </div>
        </div>
      </div>
      ${eventBadgesHtml}
      <div class="ta-dash-subskills-row" style="margin-top:4px;">
        ${subPillsHtml}
      </div>
    </div>

    <!-- Total Output Block (Matching Team Analysis) -->
    <div class="team-metric-block rx-total-output-block ${analysis.focusMode === 'totalStrength' ? 'comp-focus-block' : ''}">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:4px;">
        <span style="font-size:0.65rem; color:#64748b; font-weight:800; text-transform:uppercase; line-height:1.15;">TOTAL<br>OUTPUT</span>
        <span class="ta-str-readout" style="font-size:1.0rem; font-weight:900; color:#15803d; white-space:nowrap;">
          <img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-str-icon" alt="Str" />+${ev.totalStrength.toLocaleString()} <span style="font-size:0.68rem; font-weight:800;">/d</span>
        </span>
      </div>
      <div class="team-contrib-bar" style="height:4px; margin:3px 0;">
        <div style="flex: 0 0 ${ev.berryPct}%; height:100%; background:#16a34a; min-width:0;"></div>
        <div style="flex: 0 0 ${ev.ingPct}%; height:100%; background:#f97316; min-width:0;"></div>
        <div style="flex: 0 0 ${ev.skillPct}%; height:100%; background:#3b82f6; min-width:0;"></div>
      </div>
      <div class="rx-ratio-row">
        <span style="color:#16a34a;">${ev.berryPct.toFixed(0)}% B</span>
        <span>|</span>
        <span style="color:#f97316;">${ev.ingPct.toFixed(0)}% I</span>
        <span>|</span>
        <span style="color:#2563eb;">${ev.skillPct.toFixed(0)}% S</span>
      </div>
    </div>

    <!-- Berry Stats Block (Matching Team Analysis) -->
    <div class="team-metric-block rx-direct-berry-block ${isFav ? 'fav-berry-block-glow' : ''} ${analysis.focusMode === 'berryOutput' ? 'comp-focus-block' : ''}">
      <div class="berry-row flex items-center justify-center gap-2">
        <img src="assets/berries/${berrySlug}.png" class="w-5 h-5 inline object-contain ${isFav ? 'fav-berry-icon-glow' : ''}" alt="${berryName}" onerror="this.src='assets/items/${berrySlug}berry.png'" />
        <span class="font-bold">${ev.dailyBerries.toFixed(1)}/d</span>
        <span class="text-gray-400">&middot;</span>
        <span class="ta-str-readout font-bold text-green-600"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-str-icon" alt="Str" />+${ev.berryStrength.toLocaleString()}</span>
        ${berryModHtml}
      </div>
    </div>

    <!-- Ingredient Stats Block (Matching Team Analysis) -->
    <div class="team-metric-block rx-direct-ing-block ${analysis.focusMode === 'specificIngredient' ? 'comp-focus-block' : ''}">
      <div class="rx-ing-header">
        <span>INGREDIENTS (${ev.totalRegularIngPerDay.toFixed(1)}/D) ${ingModHtml}</span>
        <strong class="ta-str-readout" style="color:#f97316;"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-str-icon" alt="Str" />+${ev.ingStrength.toLocaleString()}</strong>
      </div>
      <div class="rx-ing-chips-row">
        ${ingGridHtml}
      </div>
    </div>

    <!-- Main Skill Block (Matching Team Analysis) -->
    <div class="team-metric-block rx-direct-skill-block ${analysis.focusMode === 'mainSkill' ? 'comp-focus-block' : ''}">
      <div class="rx-skill-box-header">
        <div style="display:flex; align-items:center; gap:5px; min-width:0;">
          <img src="${skillIconUrl}" class="ta-main-skill-icon" alt="" />
          <strong class="rx-skill-name">${rawSkillName} ${skillBoostHtml}</strong>
        </div>
        <span class="rx-skill-meta">${ev.expectedSkills.toFixed(2)} procs (Lv. ${prod.skillLevel}) ${skillModHtml}</span>
      </div>
      ${skillLinesHtml}
      ${(prod.hasHB && prod.hbTeamAuraStrength > 0 && getHBMode() === 'team') ? `
        <div class="hb-team-aura-badge" style="margin-top:4px; display:inline-flex; align-items:center; gap:4px;" title="Helping Bonus speeds up all 4 teammates by 5% each (+22.1% net team output)">
          <img src="assets/icons/Sleep_Help_Icon_S.png" class="ta-dock-icon" alt="HB" /> HB Aura: +${Math.round(prod.hbTeamAuraStrength).toLocaleString()}
        </div>
      ` : ''}
    </div>

    <!-- Footer Stats Badges Row: Freq, Pack, Energy Band & Breakpoints -->
    <div class="comp-footer-badges-row">
      <span class="comp-footer-badge" title="Frequency: ${prod.frequencyFormatted} (${prod.helpsPerDay} helps/day)">${prod.frequencyFormatted} ${freqModHtml}</span>
      <span class="comp-footer-badge" title="Carry Limit: ${prod.inventory} | Full Pack in ~${prod.timeToFullPackFormatted}">${prod.inventory} (~${prod.timeToFullPackFormatted})</span>
      <span class="comp-footer-badge energy inline-flex items-center gap-1 ${prod.energyFactor >= 2.2 ? 'band-peak' : (prod.energyFactor >= 1.8 ? 'band-high' : 'band-normal')}" title="${energyDesc}${hbStacks > 0 ? ` • +${hbStacks} Ext HB` : ''}"><img src="assets/icons/Sleep_Energy_Icon_S.png" class="ta-dock-icon" alt="En" /> ${prod.energyFactor >= 2.2 ? '2.22x' : `${prod.energyFactor.toFixed(2)}x`}${hbStacks > 0 ? ` +${hbStacks}HB` : ''}</span>
      ${spikePillHtml}
      ${stopPillHtml}
    </div>
  `;

    // Wire Slot Toolbar Buttons
    card.querySelector('[data-act="load-box"]').addEventListener('click', () => openCompPickerModal(idx));
    card.querySelector('[data-act="quick-edit"]').addEventListener('click', () => {
        openCompSlotSandboxModal(idx, slot);
    });

    card.querySelector('[data-act="clone-slot"]').addEventListener('click', () => {
        const cloned = cloneComparisonSlot(slot);
        const openEmptyIdx = compState.slots.findIndex(s => s && s.isEmpty);
        let targetIdx = -1;
        if (openEmptyIdx >= 0) {
            compState.slots[openEmptyIdx] = cloned;
            targetIdx = openEmptyIdx;
        } else if (compState.slots.length < 5) {
            compState.slots.push(cloned);
            targetIdx = compState.slots.length - 1;
        } else {
            // All 5 slots full: place right next to current slot (or last slot) after confirmation
            targetIdx = idx < 4 ? idx + 1 : 4;
            compState.slots[targetIdx] = cloned;
        }
        editingSlotIds.add(cloned.slotId);
        focusedSubskillMilestoneBySlot[cloned.slotId] = 10;
        activeMobileCompSlot = targetIdx;
        saveComparisonState();
        renderComparisonTab();
    });

    card.querySelector('[data-act="clear-slot"]').addEventListener('click', () => {
        editingSlotIds.delete(slot.slotId);
        compState.slots[idx] = createEmptyComparisonSlot();
        saveComparisonState();
        renderComparisonTab();
    });

    // Wire Individual Level Stepper Buttons
    card.querySelectorAll('.comp-lvl-step-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const delta = parseInt(btn.dataset.lvlDelta) || 0;
            const nextLvl = Math.max(1, Math.min(100, ev.level + delta));
            slot.overrideLevel = nextLvl;
            saveComparisonState();
            renderComparisonTab();
        });
    });

    const resetLvlBtn = card.querySelector('[data-act="reset-lvl"]');
    if (resetLvlBtn) {
        resetLvlBtn.addEventListener('click', () => {
            slot.overrideLevel = null;
            saveComparisonState();
            renderComparisonTab();
        });
    }

    // Mount Inline Sandbox Quick Editor if active
    if (isEditing) {
        const mount = card.querySelector('.comp-quick-editor-mount');
        if (mount) {
            mount.appendChild(buildInlineQuickEditor(slot, idx, ev.level));
        }
    }

    return card;
}

function buildInlineQuickEditor(slot, idx, currentEffectiveLevel) {
    const wrap = document.createElement('div');
    wrap.className = 'comp-inline-editor';

    const stats = getPokemonStats(slot.species);
    const lvl1Opts = Array.isArray(stats?.ingredients?.lvl1) ? stats.ingredients.lvl1 : [stats?.ingredients?.lvl1].filter(Boolean);
    const lvl30Opts = stats?.ingredients?.lvl30 || [];
    const lvl60Opts = stats?.ingredients?.lvl60 || [];
    const activeMilestone = focusedSubskillMilestoneBySlot[slot.slotId] || 10;

    wrap.innerHTML = `
    <div class="comp-editor-section">
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:6px;">
        <div style="position:relative;">
          <label class="comp-ed-label">Species</label>
          <input type="text" class="comp-ed-input comp-ed-species" value="${slot.species}" placeholder="Search species..." autocomplete="off" />
          <div class="comp-ed-species-dd" style="display:none;"></div>
        </div>
        <div>
          <label class="comp-ed-label">Label / Nickname</label>
          <input type="text" class="comp-ed-input comp-ed-nick" value="${slot.nickname.replace(/"/g, '&quot;')}" placeholder="Custom label..." />
        </div>
      </div>
    </div>

    <div class="comp-editor-section">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
        <div style="display:flex; align-items:center; gap:5px;">
          <label class="comp-ed-label" style="margin:0;">Level:</label>
          <input type="number" class="comp-ed-input comp-ed-lvl" min="1" max="100" value="${currentEffectiveLevel}" style="width:54px; padding:3px 5px; text-align:center;" />
        </div>
        <div class="comp-ed-quick-lvls">
          ${[30, 50, 60, 70, 80].map(l => `<button type="button" class="comp-mini-chip ${currentEffectiveLevel === l ? 'active' : ''}" data-qlvl="${l}">${l}</button>`).join('')}
        </div>
      </div>
    </div>

    <div class="comp-editor-section">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
        <label class="comp-ed-label" style="margin:0;">Nature</label>
        <button type="button" class="comp-ed-nature-toggle-btn" title="Click to choose Nature">
          <strong>${slot.nature || 'Hardy'}</strong>
          <span style="color:#64748b; font-weight:600;">${NATURES_INFO[slot.nature] || '(Neutral)'}</span>
        </button>
      </div>
      <div class="comp-ed-nature-matrix" style="display:none;">
        ${Object.entries(NATURE_GROUPS).map(([grp, list]) => `
          <div class="comp-ed-nat-grp">
            <span class="comp-ed-nat-grp-lbl">${grp}</span>
            <div class="comp-ed-nat-pills">
              ${list.map(n => `<button type="button" class="comp-ed-nat-pill ${slot.nature === n ? 'active' : ''}" data-nat="${n}" title="${n} ${NATURES_INFO[n] || '(Neutral)'}">${n}</button>`).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="comp-editor-section">
      <label class="comp-ed-label">Ingredient Spread (A / B / C)</label>
      <div class="comp-ed-ing-slots">
        <div class="comp-ed-ing-col">
          <span class="comp-ed-slot-hdr">Lv.1 (A)</span>
          <div class="comp-ed-ing-choices">
            ${lvl1Opts.map(o => `
              <button type="button" class="comp-ed-ing-btn ${slot.ingA === o.name ? 'active' : ''}" data-ing-slot="A" data-ing-name="${o.name}" title="Lv.1: ${o.name} (x${o.count})">
                <img src="assets/ingredients/${slugify(o.name)}.png" style="width:18px;height:18px;">
                <span>x${o.count}</span>
              </button>
            `).join('')}
          </div>
        </div>
        <div class="comp-ed-ing-col">
          <span class="comp-ed-slot-hdr">Lv.30 (B)</span>
          <div class="comp-ed-ing-choices">
            ${lvl30Opts.map(o => `
              <button type="button" class="comp-ed-ing-btn ${slot.ingB === o.name ? 'active' : ''}" data-ing-slot="B" data-ing-name="${o.name}" title="Lv.30: ${o.name} (x${o.count})">
                <img src="assets/ingredients/${slugify(o.name)}.png" style="width:18px;height:18px;">
                <span>x${o.count}</span>
              </button>
            `).join('')}
          </div>
        </div>
        <div class="comp-ed-ing-col">
          <span class="comp-ed-slot-hdr">Lv.60 (C)</span>
          <div class="comp-ed-ing-choices">
            ${lvl60Opts.map(o => `
              <button type="button" class="comp-ed-ing-btn ${slot.ingC === o.name ? 'active' : ''}" data-ing-slot="C" data-ing-name="${o.name}" title="Lv.60: ${o.name} (x${o.count})">
                <img src="assets/ingredients/${slugify(o.name)}.png" style="width:18px;height:18px;">
                <span>x${o.count}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    </div>

    ${stats.name === 'Mew' ? (() => {
      const curMewName = (slot.mainSkill || 'Versatile (Metronome)').replace(/^Versatile\s*\((.+)\)$/i, '$1').trim();
      const curMewObj = MEW_VERSATILE_SKILLS.find(sk => sk.name === curMewName) || MEW_VERSATILE_SKILLS[0];
      const curMewIcon = getMainSkillIconPath(curMewObj.name) || 'assets/icons/Skill Icon.webp';
      return `
      <div class="comp-editor-section">
        <label class="comp-ed-label">Mimicked Skill (Versatile)</label>
        <button type="button" class="comp-ed-mew-skill-btn" title="Click to choose Mew's Versatile mimicked skill">
          <img src="${curMewIcon}" style="width:18px;height:18px;object-fit:contain;" alt="" />
          <span><strong>${curMewObj.label}</strong> (${(curMewObj.rate * 100).toFixed(2)}%)</span>
        </button>
      </div>`;
    })() : ''}

    <div class="comp-editor-section">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <label class="comp-ed-label" style="margin:0;">Subskills (Tap slot, then pick pill)</label>
        <button type="button" class="comp-ed-clear-subs" style="background:none;border:none;color:#ef4444;font-size:0.68rem;font-weight:800;cursor:pointer;">Clear All</button>
      </div>
      <div class="comp-ed-sub-slots">
        ${[10, 25, 50, 70, 80].map(lvl => {
        const val = slot.subskills?.[lvl];
        const code = val ? (SUBSKILL_SHORT_CODES[val] || val.slice(0, 3)) : '--';
        const upg = val ? SUBSKILL_SEED_UPGRADES[val] : null;
        return `
            <div class="comp-ed-sub-slot ${activeMilestone === lvl ? 'slot-focused' : ''}" data-sub-lvl="${lvl}" title="Lv.${lvl}: ${val || 'Empty'} (Click to focus; double-click to clear)">
              <span class="s-lvl">Lv.${lvl}</span>
              <span class="s-val">${code}</span>
              ${upg ? `<button type="button" class="comp-sub-seed-btn" data-seed-lvl="${lvl}" title="Apply Subskill Seed: ${val} → ${upg}">${renderIcon('arrowUp', { size: 11, className: 'w-3 h-3 inline-block' })}</button>` : ''}
            </div>
          `;
    }).join('')}
      </div>
      <div class="comp-ed-sub-pool">
        ${Object.entries(SUBSKILL_POOL_GROUPS).map(([gName, list]) => `
          <div class="comp-ed-sub-group">
            <span class="comp-ed-sub-gtitle">${gName}</span>
            <div class="comp-ed-sub-chips">
              ${list.map(sName => {
        const usedLvl = [10, 25, 50, 70, 80].find(l => slot.subskills?.[l] === sName);
        const cls = getSubskillChipClass(sName);
        return `<button type="button" class="comp-ed-sub-chip ${cls} ${usedLvl ? 'assigned' : ''}" data-pick-sub="${sName}" title="${sName}">
                  ${SUBSKILL_SHORT_CODES[sName] || sName}${usedLvl ? ` (${usedLvl})` : ''}
                </button>`;
    }).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="comp-editor-section" style="border-bottom:none; padding-bottom:0;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <div>
          <label class="comp-ed-label">Evolutions</label>
          <div class="toggle-group mini-toggles">
            ${[0, 1, 2].map(v => `<button type="button" class="toggle-btn ${slot.evolutions === v ? 'active' : ''}" data-evo="${v}">${v}</button>`).join('')}
          </div>
        </div>
        <div>
          <label class="comp-ed-label">Main Skill Seeds</label>
          <div class="toggle-group mini-toggles">
            ${[0, 1, 2, 3, 4, 5, 6, 7].map(v => `<button type="button" class="toggle-btn ${slot.skillSeeds === v ? 'active' : ''}" data-mseed="${v}">${v}</button>`).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

    // Species search/autocomplete
    const spInput = wrap.querySelector('.comp-ed-species');
    const spDd = wrap.querySelector('.comp-ed-species-dd');
    spInput.addEventListener('input', () => {
        const q = spInput.value.toLowerCase().trim();
        spDd.innerHTML = '';
        if (!q) {
            spDd.style.display = 'none';
            return;
        }
        const matches = Object.values(POKEMON_BASE_STATS).filter(p => p.name.toLowerCase().includes(q)).slice(0, 8);
        if (matches.length === 0) {
            spDd.style.display = 'none';
            return;
        }
        spDd.style.display = 'block';
        matches.forEach(m => {
            const item = document.createElement('div');
            item.className = 'comp-ed-dd-item';
            item.textContent = `${m.name} (${m.specialty} • ${m.berry})`;
            item.addEventListener('click', () => {
                const oldSpecies = slot.species;
                slot.species = m.name;
                slot.mainSkill = null;
                slot.sourceType = 'custom';
                slot.boxMonId = null;
                if (!slot.nickname || slot.nickname.startsWith(oldSpecies)) {
                    slot.nickname = m.name;
                }
                compState.slots[idx] = normalizeComparisonSlot(slot);
                saveComparisonState();
                renderComparisonTab();
            });
            spDd.appendChild(item);
        });
    });

    spInput.addEventListener('change', () => {
        const val = spInput.value.trim();
        const stats = getPokemonStats(val);
        if (stats) {
            const oldSpecies = slot.species;
            slot.species = stats.name;
            slot.mainSkill = null;
            slot.sourceType = 'custom';
            slot.boxMonId = null;
            if (!slot.nickname || slot.nickname.startsWith(oldSpecies)) {
                slot.nickname = stats.name;
            }
            compState.slots[idx] = normalizeComparisonSlot(slot);
            saveComparisonState();
            renderComparisonTab();
        }
    });

    // Nickname edit (update on change/blur so typing never loses cursor focus)
    const nickInput = wrap.querySelector('.comp-ed-nick');
    nickInput.addEventListener('change', () => {
        slot.nickname = nickInput.value.trim() || slot.species;
        saveComparisonState();
        renderComparisonTab();
    });

    // Level numeric input + quick level chips
    const lvlInput = wrap.querySelector('.comp-ed-lvl');
    lvlInput.addEventListener('change', () => {
        const parsed = Math.max(1, Math.min(100, parseInt(lvlInput.value) || 30));
        slot.actualLevel = parsed;
        slot.overrideLevel = compState.benchmarkLevel === 'Actual' ? null : parsed;
        saveComparisonState();
        renderComparisonTab();
    });

    wrap.querySelectorAll('[data-qlvl]').forEach(btn => {
        btn.addEventListener('click', () => {
            const l = parseInt(btn.dataset.qlvl) || 30;
            slot.actualLevel = l;
            slot.overrideLevel = compState.benchmarkLevel === 'Actual' ? null : l;
            saveComparisonState();
            renderComparisonTab();
        });
    });

    // Nature Matrix toggle & pill buttons (zero <select>)
    const natToggleBtn = wrap.querySelector('.comp-ed-nature-toggle-btn');
    const natMatrix = wrap.querySelector('.comp-ed-nature-matrix');
    if (natToggleBtn && natMatrix) {
        natToggleBtn.addEventListener('click', () => {
            natMatrix.style.display = natMatrix.style.display === 'none' ? 'flex' : 'none';
        });
        natMatrix.querySelectorAll('.comp-ed-nat-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                slot.nature = btn.dataset.nat;
                slot.sourceType = 'custom';
                saveComparisonState();
                renderComparisonTab();
            });
        });
    }

    // Ingredient A / B / C buttons
    wrap.querySelectorAll('.comp-ed-ing-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const which = btn.dataset.ingSlot;
            const name = btn.dataset.ingName;
            if (which === 'A') slot.ingA = name;
            if (which === 'B') slot.ingB = name;
            if (which === 'C') slot.ingC = name;
            slot.sourceType = 'custom';
            saveComparisonState();
            renderComparisonTab();
        });
    });

    // Mew Versatile Skill Picker Modal button (zero <select>)
    const mewSkillBtn = wrap.querySelector('.comp-ed-mew-skill-btn');
    if (mewSkillBtn) {
        mewSkillBtn.addEventListener('click', () => {
            const curMewName = (slot.mainSkill || 'Versatile (Metronome)').replace(/^Versatile\s*\((.+)\)$/i, '$1').trim();
            if (typeof window.openMewSkillPickerModal === 'function') {
                window.openMewSkillPickerModal(curMewName, (pickedName) => {
                    slot.mainSkill = `Versatile (${pickedName})`;
                    slot.sourceType = 'custom';
                    saveComparisonState();
                    renderComparisonTab();
                });
            }
        });
    }


    // Subskill Slot Focus & Clear
    wrap.querySelectorAll('.comp-ed-sub-slot').forEach(el => {
        const lvl = parseInt(el.dataset.subLvl);
        el.addEventListener('click', (e) => {
            if (e.target.closest('.comp-sub-seed-btn')) return;
            if (focusedSubskillMilestoneBySlot[slot.slotId] === lvl && slot.subskills[lvl]) {
                // Clicking the already-focused occupied slot clears it
                slot.subskills[lvl] = null;
                slot.sourceType = 'custom';
                saveComparisonState();
            } else {
                focusedSubskillMilestoneBySlot[slot.slotId] = lvl;
            }
            renderComparisonTab();
        });
    });

    // 1-Click Subskill Seed Upgrade Button (e.g., IFS -> IFM, HSS -> HSM, STS -> STM)
    wrap.querySelectorAll('.comp-sub-seed-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const lvl = parseInt(btn.dataset.seedLvl);
            const cur = slot.subskills[lvl];
            const next = SUBSKILL_SEED_UPGRADES[cur];
            if (!next) return;
            // Avoid duplicate subskill across another milestone
            [10, 25, 50, 70, 80].forEach(other => {
                if (other !== lvl && slot.subskills[other] === next) {
                    slot.subskills[other] = null;
                }
            });
            slot.subskills[lvl] = next;
            slot.sourceType = 'custom';
            saveComparisonState();
            renderComparisonTab();
        });
    });


    // Subskill Pool Chips
    wrap.querySelectorAll('[data-pick-sub]').forEach(btn => {
        btn.addEventListener('click', () => {
            const sName = btn.dataset.pickSub;
            const existingLvl = [10, 25, 50, 70, 80].find(l => slot.subskills?.[l] === sName);
            if (existingLvl) {
                slot.subskills[existingLvl] = null;
                focusedSubskillMilestoneBySlot[slot.slotId] = existingLvl;
            } else {
                const targetLvl = focusedSubskillMilestoneBySlot[slot.slotId] || 10;
                slot.subskills[targetLvl] = sName;
                // Advance focus to next empty milestone
                const milestones = [10, 25, 50, 70, 80];
                const nextOpen = milestones.find(m => m > targetLvl && !slot.subskills[m])
                    || milestones.find(m => !slot.subskills[m])
                    || targetLvl;
                focusedSubskillMilestoneBySlot[slot.slotId] = nextOpen;
            }
            slot.sourceType = 'custom';
            saveComparisonState();
            renderComparisonTab();
        });
    });


    wrap.querySelector('.comp-ed-clear-subs').addEventListener('click', () => {
        slot.subskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
        focusedSubskillMilestoneBySlot[slot.slotId] = 10;
        slot.sourceType = 'custom';
        saveComparisonState();
        renderComparisonTab();
    });

    // Evolutions & Main Skill Seeds
    wrap.querySelectorAll('[data-evo]').forEach(btn => {
        btn.addEventListener('click', () => {
            slot.evolutions = parseInt(btn.dataset.evo) || 0;
            slot.sourceType = 'custom';
            saveComparisonState();
            renderComparisonTab();
        });
    });


    wrap.querySelectorAll('[data-mseed]').forEach(btn => {
        btn.addEventListener('click', () => {
            slot.skillSeeds = parseInt(btn.dataset.mseed) || 0;
            slot.sourceType = 'custom';
            saveComparisonState();
            renderComparisonTab();
        });
    });


    return wrap;
}

// ============================================================================
// LEVEL SCALING CURVE (SVG) & OPTIMAL BREAKPOINT MATRIX RENDERER
// ============================================================================

function renderLevelScalingMatrixSection(analysis) {
    const crossoverBox = document.getElementById('comp-crossover-banners');
    const chartMount = document.getElementById('comp-scaling-chart');
    const tableMount = document.getElementById('comp-milestone-table-wrap');
    const bpCardsMount = document.getElementById('comp-breakpoint-cards');

    const activeCards = analysis.slotCards.filter(sc => !sc.isEmpty);
    if (activeCards.length === 0) {
        if (crossoverBox) crossoverBox.innerHTML = '';
        if (chartMount) chartMount.innerHTML = `<div class="comp-empty-matrix">Load at least one Pokémon above to view Milestone Scaling Curves & Optimal Breakpoints.</div>`;
        if (tableMount) tableMount.innerHTML = '';
        if (bpCardsMount) bpCardsMount.innerHTML = '';
        return;
    }

    // 1. Crossover Callouts
    if (crossoverBox) {
        if (analysis.crossovers.length > 0) {
            crossoverBox.style.display = 'flex';
            crossoverBox.innerHTML = analysis.crossovers.map(co => `
        <span class="comp-crossover-pill">${co.text}</span>
      `).join('');
        } else {
            crossoverBox.style.display = 'none';
            crossoverBox.innerHTML = '';
        }
    }

    // 2. Multi-Series SVG Level Scaling Curve (Lv. 10 -> 25 -> 30 -> 50 -> 60 -> 70 -> 80) + Zoom Controls
    if (chartMount) {
        chartMount.innerHTML = buildScalingCurveSVG(activeCards, analysis);
        chartMount.querySelectorAll('[data-chart-ymode]').forEach(btn => {
            btn.addEventListener('click', () => {
                compChartYMode = btn.dataset.chartYmode || 'zero';
                renderLevelScalingMatrixSection(analysis);
            });
        });
        chartMount.querySelectorAll('[data-chart-range]').forEach(btn => {
            btn.addEventListener('click', () => {
                compChartLvlRange = btn.dataset.chartRange || 'all';
                renderLevelScalingMatrixSection(analysis);
            });
        });
        const ceilBtn = chartMount.querySelector('[data-chart-ceilings]');
        if (ceilBtn) {
            ceilBtn.addEventListener('click', () => {
                compChartShowCeilings = !compChartShowCeilings;
                renderLevelScalingMatrixSection(analysis);
            });
        }
    }

    // 3. Transposed Milestone Comparison Matrix (Pokémon as Rows, Benchmark Levels as Columns)
    if (tableMount) {
        const focusMatHdr = getFocusHeaderBadgeHtml(analysis, true);
        const ceilBySpecies = new Map((analysis.speciesCeilings || []).map(c => [c.species, c]));
        const hasCeilings = ceilBySpecies.size > 0;
        const activeFocus = analysis.focusMode || 'totalStrength';
        const targetIng = analysis.focusIngredient || '';
        const favBerries = analysis.baselineEnv?.favBerries || [];

        const shortLvlLabel = (lbl) => {
            if (/actual|current/i.test(lbl)) return 'Cur';
            const m = String(lbl).match(/(\d+)/);
            return m ? m[1] : lbl;
        };

        const buildMatrixIdentityMeta = (sc, isMobileView = false) => {
            const slot = sc.slot;
            const ev = sc.eval;
            const stats = ev?.stats || getPokemonStats(slot.species) || {};
            const simLvl = ev?.level || slot.actualLevel || 30;
            const mainSkillName = slot.customSkill || slot.mainSkill || stats.main_skill || '';
            const skillLvl = ev?.prod?.skillLevel || (1 + (slot.evolutions || 0) + (slot.skillSeeds || 0));
            const isIngSkill = /ingredient\s*(magnet|draw)|hyper\s*cutter|super\s*luck|\bplus\b|bulk\s*up|berry\s*juice|metronome|present/i.test(mainSkillName);
            const isBerrySkill = /berry\s*burst|draco\s*meteor|disguise|extra\s*helpful|helper\s*boost|lunar\s*blessing|psystrike|metronome/i.test(mainSkillName);

            const showBerry = activeFocus === 'berryOutput' || activeFocus === 'totalStrength';
            const showIngs = activeFocus === 'specificIngredient' || activeFocus === 'totalStrength' || (activeFocus === 'mainSkill' && isIngSkill);
            const showSkill = activeFocus === 'mainSkill' || activeFocus === 'totalStrength' || (activeFocus === 'specificIngredient' && isIngSkill) || (activeFocus === 'berryOutput' && isBerrySkill);

            let berryHtml = '';
            if (showBerry && stats.berry) {
                const isFav = favBerries.includes(stats.berry);
                berryHtml = `<span class="comp-mat-focus-berry ${isFav ? 'fav' : ''}" title="${stats.berry} Berry${isFav ? ' (Favored)' : ''}"><img src="assets/items/${slugify(stats.berry)}berry.png" alt="${stats.berry}" onerror="this.onerror=null; this.src='assets/berries/${slugify(stats.berry)}.png'" /></span>`;
            }

            let ingsHtml = '';
            if (showIngs) {
                const ingACnt = stats.ingredients?.lvl1?.find(i => i.name === slot.ingA)?.count || stats.ingredients?.lvl1?.[0]?.count || 1;
                const ingBCnt = stats.ingredients?.lvl30?.find(i => i.name === slot.ingB)?.count || stats.ingredients?.lvl30?.[0]?.count || 2;
                const ingCCnt = stats.ingredients?.lvl60?.find(i => i.name === slot.ingC)?.count || stats.ingredients?.lvl60?.[0]?.count || 3;
                const slotsMeta = [
                    { name: slot.ingA, cnt: ingACnt, unlocked: true },
                    { name: slot.ingB, cnt: ingBCnt, unlocked: simLvl >= 30 },
                    { name: slot.ingC, cnt: ingCCnt, unlocked: simLvl >= 60 }
                ];
                ingsHtml = `<span class="ta-ing-sub-chain comp-mat-spread-chain">${slotsMeta.map(it => {
                    const isMatch = activeFocus === 'specificIngredient' && targetIng && it.name === targetIng;
                    return `<span class="ta-ing-sub-item ${!it.unlocked ? 'locked' : ''} ${isMatch ? 'ing-target-match' : ''}" title="${it.name} (x${it.cnt})"><img src="assets/ingredients/${slugify(it.name)}.png" alt="${it.name}" onerror="this.style.display='none'" /><sub>${it.cnt}</sub></span>`;
                }).join('')}</span>`;
            }

            let skillHtml = '';
            if (showSkill && mainSkillName) {
                const skIco = getMainSkillIconPath(mainSkillName) || 'assets/main_skill_seed.png';
                const shortSkillName = mainSkillName.split('(')[0].trim();
                skillHtml = `<span class="comp-mat-skill-pill" title="${mainSkillName} (Lv.${skillLvl})"><img src="${skIco}" alt="" onerror="this.onerror=null; this.src='assets/main_skill_seed.png'" />${activeFocus === 'mainSkill' ? `<span class="comp-mat-skill-txt">${shortSkillName}</span>` : ''}<strong>Lv.${skillLvl}</strong></span>`;
            }

            const natureHtml = `<span class="ta-nature-pill comp-mat-nat-pill" title="${slot.nature || 'Hardy'}${slot.isMinted ? ' (Minted)' : ''}">${slot.nature || 'Hardy'}</span>`;

            const subsHtml = [10, 25, 50, 70, 80].map(lvl => {
                const sName = slot.subskills?.[lvl];
                if (!sName) return `<span class="ta-dash-sub-badge comp-mat-sub-pill sub-locked">--</span>`;
                const unlocked = simLvl >= lvl;
                const rawCls = getSubskillChipClass(sName);
                const code = SUBSKILL_SHORT_CODES[sName] || sName.slice(0, 3).toUpperCase();
                return `<span class="ta-dash-sub-badge comp-mat-sub-pill ${unlocked ? rawCls : 'sub-locked'}" title="Lv.${lvl}: ${sName}${unlocked ? '' : ' (Locked)'}">${code}</span>`;
            }).join('');

            return `
              <div class="comp-mat-build-meta ${isMobileView ? 'mob' : 'desk'}">
                <div class="comp-mat-build-top">${berryHtml}${ingsHtml}${skillHtml}${natureHtml}</div>
                <div class="comp-mat-build-subs">${subsHtml}</div>
              </div>
            `;
        };

        // Desktop Transposed Table: Pokémon rows × Level columns (+ Lv.80 Ceiling column)
        const lvlColHeaders = analysis.matrixRows.map(row => `
          <th class="comp-mat-th lvl-col-hdr">
            <div class="comp-mat-lvl-th-wrap">
              <strong>${row.label}</strong>
              ${row.crossoverNote ? `<span class="comp-row-xover-pill" title="${row.crossoverNote}">Lead Shift</span>` : ''}
            </div>
          </th>
        `).join('');

        const ceilColHeader = hasCeilings
            ? `<th class="comp-mat-th ceiling-col-hdr"><div class="comp-mat-lvl-th-wrap"><span style="display:inline-flex;align-items:center;gap:3px;color:#92400e;">${renderIcon('star', { size: 12, className: 'icon-amber' })}<strong>Lv.80 Max</strong></span></div></th>`
            : '';

        const deskPokeRows = activeCards.map(sc => {
            const idx = sc.slotIndex;
            const col = COMP_SLOT_COLORS[idx % COMP_SLOT_COLORS.length];
            const sp = getSpriteForSpeciesOrSlot(sc.slot);
            const actLvl = sc.slot.actualLevel || 30;

            const lvlCellsHtml = analysis.matrixRows.map(row => {
                const cell = row.cells[idx];
                if (!cell) return `<td class="comp-mat-td empty-col">&mdash;</td>`;
                const m = cell.metric;
                const isWin = cell.isWinner && activeCards.length > 1;
                let stepHtml = '';
                if (typeof cell.stepDeltaPct === 'number' && Math.abs(cell.stepDeltaPct) >= 0.5) {
                    const isNeg = cell.stepDeltaPct < 0;
                    stepHtml = `<span class="comp-step-delta ${isNeg ? 'neg' : 'pos'}">${isNeg ? '' : '+'}${cell.stepDeltaPct.toFixed(0)}%</span>`;
                }
                return `
                  <td class="comp-mat-td ${isWin ? 'winner-cell' : ''} ${cell.stepDeltaPct < -2 ? 'dilution-cell' : ''}" title="${row.label}: ${m ? m.shortFormatted : '0'}${cell.unlockNote ? ` (${cell.unlockNote})` : ''}">
                    <div class="comp-mat-cell-stack">
                      <strong class="comp-mat-num">${m ? m.shortFormatted : '0'}</strong>
                      ${stepHtml ? `<div class="comp-mat-cell-sub">${stepHtml}</div>` : ''}
                    </div>
                  </td>
                `;
            }).join('');

            let ceilCellHtml = '';
            if (hasCeilings) {
                const ceil = ceilBySpecies.get(sc.slot.species);
                if (!ceil) {
                    ceilCellHtml = `<td class="comp-mat-td ceiling-cell non-match">&mdash;</td>`;
                } else {
                    const m80 = ceil.matrixEvaluations?.[80];
                    const slotLv80Val = sc.breakpoints?.metricByLevel?.[80]?.value ?? sc.focusMetric?.value ?? 0;
                    const pct80 = m80?.value > 0 ? Math.min(100, (slotLv80Val / m80.value) * 100) : sc.speciesCeilingPct;
                    ceilCellHtml = `
                      <td class="comp-mat-td ceiling-cell" title="${ceil.species} Optimal: ${ceil.ceilingDesc}">
                        <div class="comp-mat-cell-stack">
                          <strong style="color:#b45309;" class="comp-mat-num">${m80 ? m80.shortFormatted : '0'}</strong>
                          <span class="comp-step-delta ${pct80 !== null && pct80 !== undefined ? 'pos' : 'muted'}">${pct80 !== null && pct80 !== undefined ? `${pct80.toFixed(0)}%` : 'N/A'}</span>
                        </div>
                      </td>
                    `;
                }
            }

            return `
              <tr>
                <td class="comp-mat-poke-cell">
                  <div class="comp-mat-poke-ident">
                    <span class="comp-mob-ms-dot" style="background:${col};">S${idx + 1}</span>
                    <img src="${sp}" class="comp-mat-poke-sprite" alt="${sc.slot.nickname}" onerror="this.onerror=null; this.src='assets/pokemon/default.png'">
                    <div class="comp-mat-poke-body">
                      <div class="comp-mat-poke-title-line">
                        <strong class="comp-mat-poke-nick" title="${sc.slot.nickname} (${sc.slot.species})">${sc.slot.nickname}</strong>
                        <span class="comp-mat-poke-lvl">Lv.${actLvl}</span>
                      </div>
                      ${buildMatrixIdentityMeta(sc, false)}
                    </div>
                  </div>
                </td>
                ${lvlCellsHtml}
                ${ceilCellHtml}
              </tr>
            `;
        }).join('');

        // Mobile Transposed Matrix: 1 Compact Card per Pokémon × 6 Clean Level Columns (Zero Horizontal Scroll)
        const mobLvlHdrCells = analysis.matrixRows.map(row => `
          <div class="comp-mob-lvl-th ${row.crossoverNote ? 'has-xover' : ''}" title="${row.crossoverNote || row.label}">${shortLvlLabel(row.label)}</div>
        `).join('');

        const mobPokeCardsHtml = activeCards.map(sc => {
            const idx = sc.slotIndex;
            const col = COMP_SLOT_COLORS[idx % COMP_SLOT_COLORS.length];
            const sp = getSpriteForSpeciesOrSlot(sc.slot);
            const actLvl = sc.slot.actualLevel || 30;

            let ceilPillHtml = '';
            const ceil = ceilBySpecies.get(sc.slot.species);
            if (ceil) {
                const m80 = ceil.matrixEvaluations?.[80];
                const slotLv80Val = sc.breakpoints?.metricByLevel?.[80]?.value ?? sc.focusMetric?.value ?? 0;
                const pct80 = m80?.value > 0 ? Math.min(100, (slotLv80Val / m80.value) * 100) : sc.speciesCeilingPct;
                ceilPillHtml = `<span class="comp-mob-ceil-pill" title="${ceil.species} Optimal: ${ceil.ceilingDesc}">${renderIcon('star', { size: 10, className: 'icon-amber' })} ${m80 ? m80.shortFormatted : '0'}${pct80 != null ? ` (${pct80.toFixed(0)}%)` : ''}</span>`;
            }

            const mobLvlCells = analysis.matrixRows.map(row => {
                const cell = row.cells[idx];
                if (!cell) return `<div class="comp-mob-lvl-cell empty">&mdash;</div>`;
                const m = cell.metric;
                const isWin = cell.isWinner && activeCards.length > 1;
                let stepHtml = '';
                if (typeof cell.stepDeltaPct === 'number' && Math.abs(cell.stepDeltaPct) >= 0.5) {
                    const isNeg = cell.stepDeltaPct < 0;
                    stepHtml = `<span class="comp-mob-lvl-delta ${isNeg ? 'neg' : 'pos'}">${isNeg ? '' : '+'}${cell.stepDeltaPct.toFixed(0)}%</span>`;
                }
                return `
                  <div class="comp-mob-lvl-cell ${isWin ? 'winner-cell' : ''} ${cell.stepDeltaPct < -2 ? 'dilution-cell' : ''}" title="${row.label}: ${m ? m.shortFormatted : '0'}${cell.unlockNote ? ` (${cell.unlockNote})` : ''}">
                    <strong class="comp-mob-lvl-val">${m ? m.shortFormatted : '0'}</strong>
                    ${stepHtml}
                  </div>
                `;
            }).join('');

            return `
              <div class="comp-mob-poke-card" style="border-left: 3px solid ${col};">
                <div class="comp-mob-poke-hdr-wrap">
                  <div class="comp-mob-poke-top">
                    <div class="comp-mob-ms-slot">
                      <span class="comp-mob-ms-dot" style="background:${col};">S${idx + 1}</span>
                      <img src="${sp}" class="comp-mob-ms-sprite" alt="${sc.slot.nickname}" onerror="this.onerror=null; this.src='assets/pokemon/default.png'" />
                      <span class="comp-mob-ms-nick">${sc.slot.nickname}</span>
                      <span class="comp-mob-poke-lvl">Lv.${actLvl}</span>
                    </div>
                    ${ceilPillHtml}
                  </div>
                  ${buildMatrixIdentityMeta(sc, true)}
                </div>
                <div class="comp-mob-lvl-grid" style="grid-template-columns: repeat(${analysis.matrixRows.length}, minmax(0, 1fr));">
                  ${mobLvlCells}
                </div>
              </div>
            `;
        }).join('');

        tableMount.innerHTML = `
      <div class="comp-milestone-desktop-only">
        <table class="comp-milestone-table comp-milestone-transposed">
          <thead>
            <tr>
              <th class="comp-mat-th poke-col-hdr">${focusMatHdr}</th>
              ${lvlColHeaders}
              ${ceilColHeader}
            </tr>
          </thead>
          <tbody>
            ${deskPokeRows}
          </tbody>
        </table>
      </div>
      <div class="comp-milestone-mobile-list">
        <div class="comp-mob-transposed-hdr">
          <div class="comp-mob-transposed-top">
            ${focusMatHdr}
            <span class="comp-mob-transposed-hint">Levels</span>
          </div>
          <div class="comp-mob-lvl-hdr-grid" style="grid-template-columns: repeat(${analysis.matrixRows.length}, minmax(0, 1fr));">
            ${mobLvlHdrCells}
          </div>
        </div>
        ${mobPokeCardsHtml}
      </div>
    `;
    }

    // 4. Optimal Power Spike & Stopping Level Detection Cards (Mobile Roster-Card Parity)
    if (bpCardsMount) {
        bpCardsMount.innerHTML = activeCards.map(sc => {
            const idx = sc.slotIndex;
            const col = COMP_SLOT_COLORS[idx % COMP_SLOT_COLORS.length];
            const bp = sc.breakpoints;
            const slot = sc.slot;
            const ev = sc.eval;
            const stats = ev?.stats || getPokemonStats(slot.species) || {};
            const sp = getSpriteForSpeciesOrSlot(slot);
            const showSpec = (slot.nickname || '').toLowerCase() !== (slot.species || '').toLowerCase();
            const ingACnt = stats.ingredients?.lvl1?.find(i => i.name === slot.ingA)?.count || stats.ingredients?.lvl1?.[0]?.count || 1;
            const ingBCnt = stats.ingredients?.lvl30?.find(i => i.name === slot.ingB)?.count || stats.ingredients?.lvl30?.[0]?.count || 2;
            const ingCCnt = stats.ingredients?.lvl60?.find(i => i.name === slot.ingC)?.count || stats.ingredients?.lvl60?.[0]?.count || 3;
            const bpIngHtml = `
              <div class="ta-ing-sub-chain comp-bp-ing-chain" title="${slot.ingA} (${ingACnt}) / ${slot.ingB} (${ingBCnt}) / ${slot.ingC} (${ingCCnt})">
                <span class="ta-ing-sub-item"><img src="assets/ingredients/${slugify(slot.ingA)}.png" alt="${slot.ingA}" onerror="this.style.display='none'" /><sub>${ingACnt}</sub></span>
                <span class="ta-ing-sub-item ${(ev?.level || 30) < 30 ? 'locked' : ''}"><img src="assets/ingredients/${slugify(slot.ingB)}.png" alt="${slot.ingB}" onerror="this.style.display='none'" /><sub>${ingBCnt}</sub></span>
                <span class="ta-ing-sub-item ${(ev?.level || 30) < 60 ? 'locked' : ''}"><img src="assets/ingredients/${slugify(slot.ingC)}.png" alt="${slot.ingC}" onerror="this.style.display='none'" /><sub>${ingCCnt}</sub></span>
              </div>
            `;
            const bpSubsHtml = [10, 25, 50, 70, 80].map(lvl => {
                const sName = slot.subskills?.[lvl];
                if (!sName) return `<span class="ta-dash-sub-badge sub-locked">--</span>`;
                const unlocked = (ev?.level || 30) >= lvl;
                const rawCls = getSubskillChipClass(sName);
                const code = SUBSKILL_SHORT_CODES[sName] || sName.slice(0, 3).toUpperCase();
                return `<span class="ta-dash-sub-badge ${unlocked ? rawCls : 'sub-locked'}" title="Lv.${lvl}: ${sName}">${code}</span>`;
            }).join('');
            // Helper: highlight subskill short codes & [Ingredient Name] tokens with real badges/icons
            const SUB_CODE_TO_FULL = {
                BFS: 'Berry Finding S', HB: 'Helping Bonus', HSM: 'Helping Speed M', HSS: 'Helping Speed S',
                IFM: 'Ingredient Finder M', IFS: 'Ingredient Finder S', STM: 'Skill Trigger M', STS: 'Skill Trigger S',
                SLUM: 'Skill Level Up M', SLUS: 'Skill Level Up S', InvL: 'Inventory Up L', InvM: 'Inventory Up M', InvS: 'Inventory Up S'
            };
            const enrichBpText = (rawTxt) => {
                let s = String(rawTxt || '');
                // Replace [Ingredient Name] with inline ingredient art PNG + name
                s = s.replace(/\[([^\]]+)\]/g, (_, ingName) => {
                    const cleanIng = ingName.trim();
                    return `<span class="bp-inline-ing"><img src="assets/ingredients/${slugify(cleanIng)}.png" class="bp-inline-ico" alt="${cleanIng}" onerror="this.style.display='none'"/>${cleanIng}</span>`;
                });
                // Replace known subskill short codes with colored subskill tier pill
                s = s.replace(/\b(BFS|HB|HSM|HSS|IFM|IFS|STM|STS|SLUM|SLUS|InvL|InvM|InvS)\b/g, (code) => {
                    const full = SUB_CODE_TO_FULL[code] || code;
                    const cls = getSubskillChipClass(full);
                    return `<span class="ta-dash-sub-badge bp-inline-sub ${cls}" title="${full}">${code}</span>`;
                });
                return s;
            };

            const focusIconSrc = (() => {
                const f = compState.focusMode || 'totalStrength';
                if (f === 'berryOutput') return `assets/items/${slugify(stats.berry || 'grepa')}berry.png`;
                if (f === 'specificIngredient') return `assets/ingredients/${slugify(compState.focusIngredient || slot.ingA || 'fancyapple')}.png`;
                if (f === 'mainSkill') return getMainSkillIconPath(slot.mainSkill || stats.main_skill || '') || 'assets/main_skill_seed.png';
                return 'assets/icons/Sleep_Strength_Icon_S.png';
            })();
            const actualLvl = slot.actualLevel || 30;
            const simLvl = ev?.level || actualLvl;
            const lvlDisplayHtml = (simLvl !== actualLvl)
                ? `<span class="bp-lvl-arrow">Lv. ${actualLvl} <span class="bp-lvl-arrow-sym">&rarr;</span> <strong>${simLvl}</strong></span>`
                : `<span class="mob-card-lvl-badge">Lv.${simLvl}</span>`;

            const trendSvg = `<svg class="bp-status-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`;
            const checkSvg = `<svg class="bp-status-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`;
            const warnSvg = `<svg class="bp-status-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;

            const formatSpikeDetail = (rawDetail) => {
                const s = String(rawDetail || '').trim();
                const m = s.match(/Jumps from\s+([^\s]+)\s+at\s+Lv\.?\s*(\d+)\s+to\s+([^\s]+)\s+at\s+Lv\.?\s*(\d+)\.?/i);
                if (m) {
                    const [, valA, lvlA, valB, lvlB] = m;
                    return `<div class="bp-detail-stacked">
                      <div class="bp-lvl-arrow">Lv. ${lvlA} <span class="bp-lvl-arrow-sym">&rarr;</span> <strong>${lvlB}</strong></div>
                      <div class="bp-val-arrow"><img src="${focusIconSrc}" class="bp-inline-ico" alt="" onerror="this.style.display='none'"/><span>${valA}</span> <span class="bp-lvl-arrow-sym">&rarr;</span> <strong>${valB}</strong></div>
                    </div>`;
                }
                return `<img src="${focusIconSrc}" class="bp-inline-ico" alt="" onerror="this.style.display='none'"/><span>${enrichBpText(s)}</span>`;
            };

            const spikeHtml = bp?.spikeBadge
                ? `<div class="comp-bp-line spike">
                    <div class="bp-line-head">${trendSvg}<strong>${enrichBpText(bp.spikeBadge.text)}</strong></div>
                    ${bp.spikeBadge.detail ? `<div class="bp-line-detail">${formatSpikeDetail(bp.spikeBadge.detail)}</div>` : ''}
                  </div>`
                : '';
            const stopClass = bp?.stoppingWarning?.type === 'worth_it'
                ? 'safe'
                : (bp?.stoppingWarning?.type === 'diminishing' ? 'diminish' : 'warn');
            const stopSvg = stopClass === 'safe' ? checkSvg : warnSvg;
            const stopHtml = bp?.stoppingWarning
                ? `<div class="comp-bp-line ${stopClass}">
                    <div class="bp-line-head">${stopSvg}<strong>${enrichBpText(bp.stoppingWarning.text)}</strong></div>
                  </div>`
                : '';

            return `
        <div class="comp-bp-summary-card comp-bp-roster-card" style="border-left: 4px solid ${col};">
          <div class="comp-bp-roster-hdr">
            <img src="${sp}" class="comp-bp-roster-sprite" alt="${slot.species}" onerror="this.onerror=null; this.src='assets/pokemon/default.png'">
            <div class="comp-bp-roster-ident">
              <div class="comp-bp-roster-title-row">
                <span class="comp-bp-slot-dot" style="background:${col};">S${idx + 1}</span>
                <strong class="comp-bp-roster-nick" title="${slot.nickname} (${slot.species})">${slot.nickname}</strong>
                ${showSpec ? `<span class="comp-bp-roster-spec">${slot.species}</span>` : ''}
              </div>
              <div class="comp-bp-roster-meta-row">
                ${lvlDisplayHtml}
                ${bpIngHtml}
                <span class="ta-nature-pill">${slot.nature || 'Hardy'}</span>
              </div>
            </div>
          </div>
          <div class="ta-dash-subskills-row comp-bp-subs-row">${bpSubsHtml}</div>
          <div class="comp-bp-recs-wrap">
            ${spikeHtml}
            ${stopHtml}
          </div>
        </div>
      `;
        }).join('');
    }
}

function getFocusHeaderBadgeHtml(analysis, isCompactTable = false) {
    if (analysis.focusMode === 'specificIngredient') {
        const ing = analysis.focusIngredient || 'Ingredient';
        const label = isCompactTable ? `${ing}/d` : `${ing} / Day Scaling`;
        return `<span class="comp-focus-hdr-badge"><img src="assets/ingredients/${slugify(ing)}.png" class="comp-focus-metric-icon" alt="${ing}" onerror="this.style.display='none'" /><span>${label}</span></span>`;
    }
    if (analysis.focusMode === 'berryOutput') {
        const label = isCompactTable ? 'Berry Str' : 'Daily Berry Strength Scaling';
        return `<span class="comp-focus-hdr-badge"><img src="assets/icons/Sleep_Berry_Icon_S.png" class="comp-focus-metric-icon" alt="Berry" onerror="this.style.display='none'" /><span>${label}</span></span>`;
    }
    if (analysis.focusMode === 'mainSkill') {
        const sharedSkill = analysis.skillDesc?.sharedSkillName || '';
        const iconSrc = sharedSkill ? getMainSkillIconPath(sharedSkill) : 'assets/main_skill_seed.png';
        const unitLbl = analysis.skillDesc?.unit || 'procs/d';
        const label = isCompactTable ? (sharedSkill ? `${sharedSkill.split('(')[0].trim()}` : `Skill (${unitLbl})`) : `Main Skill (${unitLbl}) Scaling`;
        return `<span class="comp-focus-hdr-badge"><img src="${iconSrc}" class="comp-focus-metric-icon" alt="Skill" onerror="this.src='assets/main_skill_seed.png'" /><span>${label}</span></span>`;
    }
    const label = isCompactTable ? 'Total Str' : 'Total Daily Strength Scaling';
    return `<span class="comp-focus-hdr-badge"><img src="assets/icons/Sleep_Strength_Icon_S.png" class="comp-focus-metric-icon" alt="Strength" onerror="this.style.display='none'" /><span>${label}</span></span>`;
}

function buildScalingCurveSVG(activeCards, analysis) {
    const allLevels = CURVE_SAMPLE_LEVELS; // [10, 25, 30, 50, 60, 70, 80]
    const levels = compChartLvlRange === 'mid'
        ? allLevels.filter(l => l >= 30 && l <= 70)
        : (compChartLvlRange === 'endgame' ? allLevels.filter(l => l >= 50) : allLevels);

    let maxVal = 0;
    let minVal = Infinity;
    activeCards.forEach(sc => {
        levels.forEach(lvl => {
            const v = sc.breakpoints?.metricByLevel?.[lvl]?.value || 0;
            if (v > maxVal) maxVal = v;
            if (v < minVal) minVal = v;
        });
    });

    // Include species ceilings in scale calculation only when ceilings are shown
    if (compChartShowCeilings && Array.isArray(analysis.speciesCeilings)) {
        analysis.speciesCeilings.forEach(ceil => {
            levels.forEach(lvl => {
                const v = ceil.curveEvaluations?.[lvl]?.value || 0;
                if (v > maxVal) maxVal = v;
                if (v < minVal) minVal = v;
            });
        });
    }

    if (maxVal <= 0) maxVal = 10;
    if (!Number.isFinite(minVal) || minVal < 0) minVal = 0;

    const yMin = (compChartYMode === 'zoom' && maxVal > minVal)
        ? Math.max(0, minVal - (maxVal - minVal) * 0.04)
        : 0;
    const yMax = maxVal + Math.max((maxVal - yMin) * 0.08, maxVal * 0.04);
    const ySpan = Math.max(1e-6, yMax - yMin);

    const isMobileChart = (typeof window !== 'undefined' && window.innerWidth <= 768);
    const width = isMobileChart ? 420 : 1060;
    const height = isMobileChart ? 265 : 360;
    const padL = isMobileChart ? 44 : 70;
    const padR = isMobileChart ? 18 : 44;
    const padT = isMobileChart ? 24 : 36;
    const padB = isMobileChart ? 34 : 42;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const yFontSize = isMobileChart ? 10.5 : 13;
    const xFontSize = isMobileChart ? 11 : 14;
    const slotMarkerR = isMobileChart ? 12 : 18;
    const ceilMarkerR = isMobileChart ? 11 : 17;
    const slotImgSize = isMobileChart ? 18 : 28;
    const ceilImgSize = isMobileChart ? 16 : 26;
    const slotStrokeW = isMobileChart ? 2.6 : 3.4;
    const ceilStrokeW = isMobileChart ? 2.2 : 3;

    const xForIdx = (i) => levels.length <= 1 ? (padL + plotW / 2) : (padL + (i / (levels.length - 1)) * plotW);
    const yForVal = (v) => padT + plotH - (Math.max(0, v - yMin) / ySpan) * plotH;

    // Horizontal grid lines (4 steps)
    let gridLines = '';
    for (let g = 0; g <= 4; g++) {
        const val = yMin + (ySpan * g) / 4;
        const y = padT + plotH - (g / 4) * plotH;
        const label = val >= 1000 ? `${(val / 1000).toFixed(1)}k` : (val >= 20 ? Math.round(val) : val.toFixed(1));
        gridLines += `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-width="1.2" stroke-dasharray="4,4" />
      <text x="${padL - (isMobileChart ? 6 : 12)}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#475569" font-size="${yFontSize}" font-weight="700">${label}</text>
    `;
    }

    // X-axis milestone labels
    let xLabels = '';
    levels.forEach((lvl, i) => {
        const x = xForIdx(i);
        const xTxt = (isMobileChart && levels.length > 5) ? `${lvl}` : `Lv.${lvl}`;
        xLabels += `
      <line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="#f1f5f9" stroke-width="1.2" />
      <text x="${x.toFixed(1)}" y="${height - (isMobileChart ? 10 : 12)}" text-anchor="middle" fill="#334155" font-size="${xFontSize}" font-weight="800">${xTxt}</text>
    `;
    });

    // Distinct high-contrast colors for Species Potential Ceiling curves
    const COMP_CEILING_COLORS = ['#d97706', '#0891b2', '#db2777', '#4f46e5', '#059669'];

    let defsSvg = '';
    let linesSvg = '';
    let markersSvg = '';
    let legendHtml = '';

    // 1. Species Potential Ceiling Reference Curves (Rendered beneath active slot curves, toggleable via Ceilings button)
    if (compChartShowCeilings && Array.isArray(analysis.speciesCeilings)) {
        analysis.speciesCeilings.forEach((ceil, cIdx) => {
            const ceilCol = COMP_CEILING_COLORS[cIdx % COMP_CEILING_COLORS.length];
            const ceilSprite = getSpriteForSpeciesOrSlot({ species: ceil.species });
            const pts = levels.map((lvl, i) => {
                const m = ceil.curveEvaluations?.[lvl];
                const v = m?.value || 0;
                return { x: xForIdx(i), y: yForVal(v), lvl, label: m?.shortFormatted || '0' };
            });
            const polyPts = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
            linesSvg += `<polyline fill="none" stroke="${ceilCol}" stroke-width="${ceilStrokeW}" stroke-dasharray="${isMobileChart ? '6,4' : '8,5'}" stroke-linecap="round" stroke-linejoin="round" points="${polyPts}" opacity="0.9" />`;
            pts.forEach((p, pIdx) => {
                const clipId = `comp-clip-ceil-${cIdx}-${pIdx}`;
                const r = ceilMarkerR;
                const halfImg = ceilImgSize / 2;
                defsSvg += `<clipPath id="${clipId}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(r - 1.8).toFixed(1)}" /></clipPath>`;
                markersSvg += `
                  <g class="comp-svg-pt ceiling-pt">
                    <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="#fffbeb" stroke="${ceilCol}" stroke-width="${isMobileChart ? 2 : 2.8}" stroke-dasharray="4,2.5" />
                    <image href="${ceilSprite}" x="${(p.x - halfImg).toFixed(1)}" y="${(p.y - halfImg).toFixed(1)}" width="${ceilImgSize}" height="${ceilImgSize}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid meet" />
                    <circle cx="${(p.x + r * 0.72).toFixed(1)}" cy="${(p.y - r * 0.72).toFixed(1)}" r="${isMobileChart ? 3.2 : 4.5}" fill="${ceilCol}" stroke="#ffffff" stroke-width="1.2" />
                    <title>${ceil.species} Potential Ceiling @ Lv.${p.lvl}: ${p.label} (${ceil.ceilingDesc})</title>
                  </g>
                `;
            });

            legendHtml += `
        <span class="comp-chart-legend-item ceiling-legend" style="border-color:${ceilCol};">
          <span class="comp-legend-sprite-ring dashed" style="border-color:${ceilCol};"><img src="${ceilSprite}" alt="${ceil.species}" onerror="this.src='assets/pokemon/default.png'" /></span>
          <strong style="color:${ceilCol};">${ceil.species} Ceiling</strong>
          <span style="font-size:0.65rem; color:#64748b;">(${ceil.ceilingDesc.split('•')[0].trim()})</span>
        </span>
      `;
        });
    }

    // 2. Active Slot Curves & Large Circular Sprite-Icon Markers with Solid Colored Outlines
    activeCards.forEach((sc, sIdx) => {
        const col = COMP_SLOT_COLORS[sc.slotIndex % COMP_SLOT_COLORS.length];
        const slotSprite = getSpriteForSpeciesOrSlot(sc.slot);
        const pts = levels.map((lvl, i) => {
            const m = sc.breakpoints?.metricByLevel?.[lvl];
            const v = m?.value || 0;
            return { x: xForIdx(i), y: yForVal(v), lvl, label: m?.shortFormatted || '0' };
        });
        const polyPts = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        linesSvg += `<polyline fill="none" stroke="${col}" stroke-width="${slotStrokeW}" stroke-linecap="round" stroke-linejoin="round" points="${polyPts}" />`;
        pts.forEach((p, pIdx) => {
            const clipId = `comp-clip-slot-${sIdx}-${pIdx}`;
            const r = slotMarkerR;
            const halfImg = slotImgSize / 2;
            defsSvg += `<clipPath id="${clipId}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(r - 1.8).toFixed(1)}" /></clipPath>`;
            markersSvg += `
              <g class="comp-svg-pt slot-pt">
                <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="#ffffff" stroke="${col}" stroke-width="${isMobileChart ? 2.4 : 3.2}" />
                <image href="${slotSprite}" x="${(p.x - halfImg).toFixed(1)}" y="${(p.y - halfImg).toFixed(1)}" width="${slotImgSize}" height="${slotImgSize}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid meet" />
                <title>S${sc.slotIndex + 1} ${sc.slot.nickname} @ Lv.${p.lvl}: ${p.label}</title>
              </g>
            `;
        });

        legendHtml += `
      <span class="comp-chart-legend-item" style="border-color:${col};">
        <span class="comp-legend-sprite-ring" style="border-color:${col};"><img src="${slotSprite}" alt="${sc.slot.nickname}" onerror="this.src='assets/pokemon/default.png'" /></span>
        <strong>S${sc.slotIndex + 1}: ${sc.slot.nickname}</strong>
      </span>
    `;
    });

    const chartTitleHtml = getFocusHeaderBadgeHtml(analysis, false);

    return `
    <div class="comp-chart-header">
      <div class="comp-chart-title-row">
        <span class="comp-chart-title">${chartTitleHtml}</span>
        <div class="comp-chart-zoom-bar">
          <div class="comp-chart-ctrl-group">
            <span class="comp-zoom-lbl">Scale:</span>
            <div class="toggle-group mini-toggles">
              <button type="button" class="toggle-btn ${compChartYMode === 'zero' ? 'active' : ''}" data-chart-ymode="zero">From 0</button>
              <button type="button" class="toggle-btn ${compChartYMode === 'zoom' ? 'active' : ''}" data-chart-ymode="zoom">Zoom</button>
            </div>
          </div>
          <div class="comp-chart-ctrl-group">
            <span class="comp-zoom-lbl">Levels:</span>
            <div class="toggle-group mini-toggles">
              <button type="button" class="toggle-btn ${compChartLvlRange === 'all' ? 'active' : ''}" data-chart-range="all">10–80</button>
              <button type="button" class="toggle-btn ${compChartLvlRange === 'mid' ? 'active' : ''}" data-chart-range="mid">30–70</button>
              <button type="button" class="toggle-btn ${compChartLvlRange === 'endgame' ? 'active' : ''}" data-chart-range="endgame">50–80</button>
            </div>
          </div>
          <button type="button" class="pill-switch comp-chart-ceiling-toggle ${compChartShowCeilings ? 'active' : ''}" data-chart-ceilings="1" title="Toggle each species' dashed theoretical max-potential reference curve">
            <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
            <span class="pill-label">Ideal Ceiling</span>
          </button>
        </div>
      </div>
      <div class="comp-chart-legend">${legendHtml}</div>
    </div>
    <svg viewBox="0 0 ${width} ${height}" class="comp-scaling-svg" role="img" aria-label="Level Scaling Curve">
      <defs>${defsSvg}</defs>
      ${gridLines}
      ${xLabels}
      ${linesSvg}
      ${markersSvg}
    </svg>
  `;
}

// ============================================================================
// DEDICATED BOX PICKER MODAL FOR COMPARISON SLOTS
// ============================================================================

function syncCompPickerFilterVisuals() {
    document.querySelectorAll('#comp-picker-sort-pills .team-picker-pill').forEach(b => {
        b.classList.toggle('active', b.dataset.sort === compPickerFilter.sortKey);
    });
    document.querySelectorAll('#comp-picker-role-pills .team-picker-pill').forEach(b => {
        b.classList.toggle('active', b.dataset.role === compPickerFilter.role);
    });
    document.querySelectorAll('#comp-picker-skill-pills .team-picker-pill').forEach(b => {
        b.classList.toggle('active', b.dataset.skill === (compPickerFilter.skillCategory || 'all'));
    });
    document.querySelectorAll('#comp-picker-ing-icons .comp-picker-icon-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.ing === compPickerFilter.ingredient);
    });
    document.querySelectorAll('#comp-picker-berry-icons .comp-picker-icon-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.berry === compPickerFilter.berry);
    });
    document.querySelectorAll('#comp-picker-type-icons .upf-type-icon-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.type === compPickerFilter.type);
    });
    document.querySelectorAll('#comp-picker-sub-pills .team-picker-pill').forEach(b => {
        b.classList.toggle('active', b.dataset.sub === (compPickerFilter.subskill || 'all'));
    });
}

function setupCompPickerModal() {
    const modal = document.getElementById('comp-picker-modal');
    const closeBtn = document.getElementById('comp-picker-close-btn');
    const searchInput = document.getElementById('comp-picker-search');
    const resetBtn = document.getElementById('comp-picker-reset-btn');

    if (closeBtn && modal) {
        closeBtn.addEventListener('click', () => { modal.style.display = 'none'; });
    }
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.style.display = 'none';
        });
    }
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            compPickerFilter.query = e.target.value;
            renderCompPickerGrid();
        });
    }

    // Populate Clickable Ingredient Icons
    const ingStrip = document.getElementById('comp-picker-ing-icons');
    if (ingStrip && ingStrip.children.length === 0) {
        ingStrip.innerHTML = ALL_INGREDIENTS.map(ing => `
      <button type="button" class="comp-picker-icon-btn" data-ing="${ing}" title="${ing}">
        <img src="assets/ingredients/${slugify(ing)}.png" style="width:22px;height:22px;object-fit:contain;" alt="${ing}" onerror="this.onerror=null; this.src='assets/ingredients/fancyapple.png'">
      </button>
    `).join('');

        ingStrip.querySelectorAll('.comp-picker-icon-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const clickedIng = btn.dataset.ing;
                compPickerFilter.ingredient = (compPickerFilter.ingredient === clickedIng ? null : clickedIng);
                savePickerFilter();
                syncCompPickerFilterVisuals();
                renderCompPickerGrid();
            });
        });
    }

    // Populate Clickable Berry Icons
    const berryStrip = document.getElementById('comp-picker-berry-icons');
    if (berryStrip && berryStrip.children.length === 0) {
        berryStrip.innerHTML = ALL_BERRIES.map(berry => `
      <button type="button" class="comp-picker-icon-btn" data-berry="${berry}" title="${berry} Berry">
        <img src="assets/berries/${slugify(berry)}.png" style="width:22px;height:22px;object-fit:contain;" alt="${berry}" onerror="this.onerror=null; this.src='assets/items/${slugify(berry)}berry.png'">
      </button>
    `).join('');

        berryStrip.querySelectorAll('.comp-picker-icon-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const clickedBerry = btn.dataset.berry;
                compPickerFilter.berry = (compPickerFilter.berry === clickedBerry ? null : clickedBerry);
                savePickerFilter();
                syncCompPickerFilterVisuals();
                renderCompPickerGrid();
            });
        });
    }

    // Populate Clickable Type Icons (26px official icons)
    const typeStrip = document.getElementById('comp-picker-type-icons');
    if (typeStrip && typeStrip.children.length === 0) {
        const ALL_TYPES = ['Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'];
        typeStrip.innerHTML = ALL_TYPES.map(tp => `
      <button type="button" class="upf-type-pill upf-type-icon-btn" data-type="${tp}" title="${tp} Type">
        <img src="assets/icons/120px-${tp}_icon_Sleep.png" alt="${tp}" onerror="this.style.display='none'">
      </button>
    `).join('');

        typeStrip.querySelectorAll('.upf-type-icon-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const clickedType = btn.dataset.type;
                compPickerFilter.type = (compPickerFilter.type === clickedType ? null : clickedType);
                savePickerFilter();
                syncCompPickerFilterVisuals();
                renderCompPickerGrid();
            });
        });
    }

    // Quick Subskill Pills
    document.querySelectorAll('#comp-picker-sub-pills .team-picker-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            const clickedSub = btn.dataset.sub;
            compPickerFilter.subskill = (compPickerFilter.subskill === clickedSub && clickedSub !== 'all' ? 'all' : clickedSub);
            savePickerFilter();
            syncCompPickerFilterVisuals();
            renderCompPickerGrid();
        });
    });

    // Sort Pills
    document.querySelectorAll('#comp-picker-sort-pills .team-picker-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            compPickerFilter.sortKey = btn.dataset.sort;
            savePickerFilter();
            syncCompPickerFilterVisuals();
            renderCompPickerGrid();
        });
    });

    // Specialty / Role Pills
    document.querySelectorAll('#comp-picker-role-pills .team-picker-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            compPickerFilter.role = btn.dataset.role;
            savePickerFilter();
            syncCompPickerFilterVisuals();
            renderCompPickerGrid();
        });
    });

    // Main Skill Effect Category Pills
    document.querySelectorAll('#comp-picker-skill-pills .team-picker-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            const clickedSkill = btn.dataset.skill;
            compPickerFilter.skillCategory = (compPickerFilter.skillCategory === clickedSkill && clickedSkill !== 'all' ? 'all' : clickedSkill);
            savePickerFilter();
            syncCompPickerFilterVisuals();
            renderCompPickerGrid();
        });
    });

    // Reset Filters Button
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            compPickerFilter.role = 'all';
            compPickerFilter.ingredient = null;
            compPickerFilter.berry = null;
            compPickerFilter.type = null;
            compPickerFilter.subskill = 'all';
            compPickerFilter.skillCategory = 'all';
            compPickerFilter.query = '';
            if (searchInput) searchInput.value = '';
            savePickerFilter();
            syncCompPickerFilterVisuals();
            renderCompPickerGrid();
        });
    }
}

export function openCompPickerModal(slotIndex) {
    activeCompPickerSlotIdx = slotIndex;
    const curSlot = compState.slots[slotIndex];
    const currentId = curSlot?.boxMonId || null;
    openSharedRosterPickerModal({
        mode: 'pick',
        closeOnSelect: true,
        title: () => `Load Box Pokémon into Slot ${slotIndex + 1}`,
        getSelectedIds: () => (currentId ? [currentId] : []),
        checkSpecialLimit: false,
        onToggle: (monId, monObj) => {
            const targetMon = monObj || (globalData || []).find(m => m.id === monId);
            if (!targetMon) return;
            const imported = importMonToComparisonSlot(targetMon, slotIndex);
            if (imported) {
                compState.slots[slotIndex] = imported;
                saveComparisonState();
                renderComparisonTab();
            }
        }
    });
}

function renderCompPickerGrid() {
    const grid = document.getElementById('comp-picker-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const roster = filterRosterByUnifiedState(globalData || [], compUnifiedFilterState);
    const defaultFavBerries = resolveDefaultIslandBerries(compState.island);
    const islandInfo = ISLAND_DB[compState.island] || { type: 'custom', defaultBerries: [] };
    const effectiveEventConfig = getEffectiveEventConfigForTab('comparison');
    const resolvedEnv = resolveEffectiveBerriesAndExpert({
        islandName: compState.island,
        islandInfo,
        defaultFavBerries,
        expertSettings: getExpertSettings(),
        expertBonus: expertWeeklyBonus || 'none',
        eventConfig: effectiveEventConfig
    });

    const baselineEnv = {
        island: compState.island,
        areaBonus: compState.areaBonus || 0,
        favBerries: resolvedEnv.favBerries,
        expertSettings: resolvedEnv.expertSettings,
        energyMode: getSoloEnergyMode() === 'decay' ? 'decay' : 'max',
        customEnergyMult: compState.customEnergyMult,
        externalHBStacks: getHBMode() === 'team' ? getTeammateHBStacks() : 0,
        isMaxSkillInvestment: getMaxSkillSeeds(),
        activeMealIngredients,
        eventConfig: effectiveEventConfig
    };

    const items = roster.map(mon => {
        const slotObj = importMonToComparisonSlot(mon);
        if (slotObj.isEmpty) return null;
        const evalLvl = compState.benchmarkLevel !== 'Actual'
            ? (parseInt(compState.benchmarkLevel) || slotObj.actualLevel)
            : slotObj.actualLevel;
        const ev = evaluateSlotAtLevel(slotObj, evalLvl, baselineEnv);
        if (!ev) return null;
        const skillDesc = resolveSharedSkillMetricDescriptor([ev], compState.mainSkillMetricMode || 'output');
        const fm = extractFocusMetricValue(ev, compState.focusMode, compState.focusIngredient, skillDesc);
        return {
            mon,
            slotObj,
            ev,
            fm,
            berryType: BERRY_TO_TYPE[ev.stats.berry] || ''
        };
    }).filter(Boolean);

    const filtered = items;
    const countLbl = document.getElementById('comp-picker-count-label');
    if (countLbl) countLbl.textContent = `${filtered.length} / ${(globalData || []).length} Pokémon`;

    filtered.sort((a, b) => {
        switch (compPickerFilter.sortKey) {
            case 'totalStr': return b.ev.totalStrength - a.ev.totalStrength;
            case 'berryStr': return b.ev.berryStrength - a.ev.berryStrength;
            case 'ingYield': return b.ev.totalCombinedIngPerDay - a.ev.totalCombinedIngPerDay;
            case 'skillProcs': return b.ev.expectedSkills - a.ev.expectedSkills;
            case 'level': return b.ev.level - a.ev.level;
            case 'focus':
            default:
                if (Math.abs(b.fm.value - a.fm.value) > 1e-4) return b.fm.value - a.fm.value;
                return b.ev.totalStrength - a.ev.totalStrength;
        }
    });

    if (filtered.length === 0) {
        grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 28px 14px; color: #64748b; font-size: 0.88rem;">
        No box Pokémon match your active icon filters or search.
        <br><button type="button" id="comp-picker-empty-reset-btn" class="secondary-btn" style="margin-top: 8px; font-size: 0.78rem;">Reset Filters</button>
      </div>
    `;
        grid.querySelector('#comp-picker-empty-reset-btn')?.addEventListener('click', () => {
            Object.assign(compUnifiedFilterState, createUnifiedPickerState());
            renderCompPickerUnifiedBar();
            renderCompPickerGrid();
        });
        return;
    }

    filtered.forEach(it => {
        const sprite = getSpriteFromMonData(it.mon);
        const card = document.createElement('div');
        const isFav = !!it.ev.prod.isFavorite;
        card.className = `team-picker-card ${isFav ? 'is-favorite-card' : ''}`;
        card.innerHTML = `
      ${isFav ? `<span class="picker-fav-badge">Fav</span>` : ''}
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
        <img src="${sprite}" style="width:40px;height:40px;object-fit:contain;flex-shrink:0;" onerror="this.onerror=null; this.src='assets/pokemon/default.png'">
        <div style="overflow:hidden; flex:1;">
          <div style="font-weight:800; font-size:0.85rem; color:#0f172a; white-space:nowrap; text-overflow:ellipsis; overflow:hidden;">${it.slotObj.nickname}</div>
          <div style="font-size:0.72rem; color:#64748b;">Lv. ${it.ev.level} &bull; <strong>${it.slotObj.nature}</strong></div>
        </div>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:baseline; margin-top:2px; background:#f8fafc; padding:3px 6px; border-radius:5px;">
        <span style="font-size:0.68rem; font-weight:800; color:#475569; text-transform:uppercase;">Focus:</span>
        <strong style="font-size:0.88rem; color:#15803d; font-weight:900;">${it.fm.formatted}</strong>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:0.72rem; color:#475569; margin-top:4px; padding-top:4px; border-top:1px solid #f1f5f9;">
        <span title="Daily Berries"><img src="assets/berries/${slugify(it.ev.stats.berry || 'oran')}.png" style="width:13px;height:13px;vertical-align:middle;" alt=""/> <strong>${it.ev.dailyBerries.toFixed(1)}</strong></span>
        <span title="Daily Ingredients"><img src="assets/ingredients/fancyapple.png" style="width:13px;height:13px;vertical-align:middle;" alt=""/> <strong>${it.ev.totalCombinedIngPerDay.toFixed(1)}</strong></span>
        <span title="Daily Skill Procs"><img src="${getMainSkillIconPath(it.ev.stats.main_skill) || 'assets/icons/120px-Sleep_Skill_Charge_Strength_S.png'}" style="width:14px;height:14px;object-fit:contain;vertical-align:middle;" alt="" onerror="this.style.display='none'"/> <strong>${it.ev.expectedSkills.toFixed(1)}</strong></span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:5px;">
        <span style="font-size:0.68rem; font-weight:700; color:#64748b; text-transform:uppercase;">${it.ev.stats.specialty}</span>
        <div style="display:flex; align-items:center; gap:3px;">
          <img src="assets/ingredients/${slugify(it.slotObj.ingA)}.png" style="width:14px;height:14px;" title="A: ${it.slotObj.ingA}">
          <img src="assets/ingredients/${slugify(it.slotObj.ingB)}.png" style="width:14px;height:14px;" title="B: ${it.slotObj.ingB}">
          <img src="assets/ingredients/${slugify(it.slotObj.ingC)}.png" style="width:14px;height:14px;" title="C: ${it.slotObj.ingC}">
        </div>
      </div>
    `;
        card.addEventListener('click', () => {
            if (activeCompPickerSlotIdx !== null) {
                compState.slots[activeCompPickerSlotIdx] = it.slotObj;
                editingSlotIds.delete(it.slotObj.slotId);
                saveComparisonState();
                document.getElementById('comp-picker-modal').style.display = 'none';
                renderComparisonTab();
            }
        });
        grid.appendChild(card);
    });
}

export function addCompSlot() {
    if (compState.slots.length < 5) {
        compState.slots.push(createEmptyComparisonSlot());
        saveComparisonState();
        renderComparisonTab();
    }
    const targetIdx = compState.slots.findIndex(s => !s || s.isEmpty);
    if (targetIdx >= 0) {
        openCompPickerModal(targetIdx);
    }
}

if (typeof window !== 'undefined') {
    window.openCompPickerModal = openCompPickerModal;
    window.addCompSlot = addCompSlot;
} else if (typeof globalThis !== 'undefined') {
    globalThis.openCompPickerModal = openCompPickerModal;
    globalThis.addCompSlot = addCompSlot;
}
