// ============================================================================
// src/charts_ui.js
// Interactive Production Infographics UI (Sub-View inside Pokédex Tab)
// Berry Strength (6 Islands / 18 Berries), Ingredient Count (20 Ing + Tail Inset),
// Main Skill Triggers/Output, 2-Tier Lollipop Stagger, and My Box Overlay
// ============================================================================

import {
  createDefaultChartsState,
  buildBerryChartData,
  buildIngredientChartData,
  buildMainSkillChartData,
  BASE_BUILD_PRESETS,
  CHART_INGREDIENTS_ORDER,
  buildBestRecipeMealMap
} from './charts.js?v=278';
import { globalData, activeMealIngredients } from './state.js?v=278';
import { getCurrentRoster, getSpriteFromMonData, SPRITE_CACHE_V } from './excelParser.js?v=278';
import { getEffectiveEventConfigForTab } from './eventPlanner.js?v=278';
import { renderIcon, renderSpecialtyIcon } from './icons.js?v=278';

const chartsState = createDefaultChartsState();
let lastRenderedData = null;
const chartsFilterSets = {
  ingredients: new Set(),
  skills: new Set(),
  types: new Set(),
  specialties: new Set(),
  subskills: new Set(),
  tags: new Set()
};

function syncChartsFilterSetsToState() {
  chartsState.filterIngredients = Array.from(chartsFilterSets.ingredients);
  chartsState.filterSkills = Array.from(chartsFilterSets.skills);
  chartsState.filterTypes = Array.from(chartsFilterSets.types);
  chartsState.filterSpecialties = Array.from(chartsFilterSets.specialties);
  chartsState.filterSubskills = Array.from(chartsFilterSets.subskills);
  chartsState.filterTags = Array.from(chartsFilterSets.tags);
}

function getChartsActiveFilterCount() {
  return chartsFilterSets.ingredients.size + chartsFilterSets.skills.size + chartsFilterSets.types.size +
    chartsFilterSets.specialties.size + chartsFilterSets.subskills.size + chartsFilterSets.tags.size;
}

function slugify(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function escapeHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function getSpecDotClass(spec) {
  const s = String(spec || '').toLowerCase();
  if (s.startsWith('berr')) return 'dot-berry';
  if (s.startsWith('ing')) return 'dot-ing';
  if (s.startsWith('skill')) return 'dot-skill';
  return 'dot-all';
}

function getActiveRoster() {
  const r = (typeof getCurrentRoster === 'function' ? getCurrentRoster() : []) || [];
  return r.length > 0 ? r : (Array.isArray(globalData) ? globalData : []);
}

function resolveSpeciesSprite(speciesName, dex) {
  if (typeof getSpriteFromMonData === 'function' && speciesName) {
    const resolved = getSpriteFromMonData({ Pokemon: speciesName });
    if (resolved) return resolved;
  }
  const dexStr = String(dex || 25).padStart(3, '0');
  return `assets/pokemon/${dexStr}.png?v=${SPRITE_CACHE_V}`;
}

function renderSpritePinHtml(pt, chartType, searchLower, denseTrack = false) {
  const spriteSrc = resolveSpeciesSprite(pt.species, pt.dex);
  const isSearchHit = searchLower && (
    (pt.species || '').toLowerCase().includes(searchLower) ||
    (pt.nickname || '').toLowerCase().includes(searchLower)
  );
  const isDimmed = searchLower && !isSearchHit;
  const tierCls = pt.tier === 1 ? 'tier-1' : 'tier-0';
  const refCls = pt.isUserMon ? 'is-user-mon' : (pt.refKind === 'optimal' ? 'is-optimal-ref' : 'is-base-ref');
  const hitCls = isSearchHit ? 'is-search-hit' : (isDimmed ? 'is-dimmed' : '');
  const denseCls = denseTrack ? 'is-dense-track' : '';

  // Mini 3-icon A/B/C ingredient stack for Ingredient chart (bottom-to-top: A -> B -> C)
  let spreadStackHtml = '';
  if (chartType === 'ingredient' && Array.isArray(pt.spread) && pt.spread.length === 3) {
    const rev = [pt.spread[2], pt.spread[1], pt.spread[0]];
    spreadStackHtml = `
      <span class="chart-abc-stack" aria-hidden="true">
        ${rev.map(ingName => `
          <img src="assets/ingredients/${slugify(ingName)}.png" class="chart-abc-dot ${ingName === pt.ingredient ? 'is-target' : ''}" alt="" onerror="this.style.display='none'" />
        `).join('')}
      </span>
    `;
  }

  const tooltipLines = [
    pt.isUserMon ? `YOUR ${pt.nickname} (${pt.species})` : `${pt.refKind === 'optimal' ? '[OPT] ' : ''}${pt.species}`,
    `${pt.formatted} | ${pt.buildSummary}`,
    pt.pctVsBase !== null && pt.pctVsBase !== undefined
      ? `${pt.pctVsBase >= 0 ? '+' : ''}${pt.pctVsBase}% vs Base`
      : ''
  ].filter(Boolean).join(' — ');

  return `
    <button type="button"
      class="chart-pin ${tierCls} ${refCls} ${hitCls} ${denseCls}"
      style="left: ${pt.pct.toFixed(2)}%;"
      data-pin-id="${escapeHtml(pt.id)}"
      data-species="${escapeHtml(pt.species)}"
      title="${escapeHtml(tooltipLines)}">
      <span class="chart-pin-stem"></span>
      <span class="chart-pin-body">
        ${spreadStackHtml}
        <span class="chart-pin-sprite-wrap">
          <img src="${spriteSrc}" class="chart-pin-sprite" alt="${escapeHtml(pt.species)}" loading="lazy" onerror="this.src='assets/pokemon/025.png'" />
          <span class="chart-spec-dot ${getSpecDotClass(pt.specialty)}"></span>
          ${pt.hasRibbon ? `<span class="chart-ribbon-pip" title="Good-Night Ribbon">R</span>` : ''}
          ${chartsState.showNumbers && pt.shortValue ? `<span class="chart-pin-num-badge ${pt.isUserMon ? 'user' : (pt.refKind === 'optimal' ? 'optimal' : '')}">${escapeHtml(pt.shortValue)}</span>` : ''}
        </span>
        ${pt.isUserMon ? `<span class="chart-user-tag">${escapeHtml(pt.nickname.slice(0, 10))}</span>` : ''}
      </span>
    </button>
  `;
}

function renderPosterRingLegend() {
  const parts = [];
  if (chartsState.boxMode !== 'box_only') {
    if (chartsState.referenceMode === 'base' || chartsState.referenceMode === 'both') {
      parts.push(`<span class="chart-leg-item"><span class="chart-leg-ring base"></span>Base</span>`);
    }
    if (chartsState.referenceMode === 'optimal' || chartsState.referenceMode === 'both') {
      parts.push(`<span class="chart-leg-item"><span class="chart-leg-ring optimal"></span>Optimal</span>`);
    }
  }
  if (chartsState.boxMode !== 'base') {
    parts.push(`<span class="chart-leg-item user-leg"><span class="chart-leg-ring"></span>Your Box</span>`);
  }
  return parts.join('');
}

function renderAxisHeaderHtml(ticks, axisMin, axisMax) {
  const span = Math.max(1e-6, axisMax - axisMin);
  return `
    <div class="chart-axis-row">
      <div class="chart-axis-spacer"></div>
      <div class="chart-axis-scale">
        ${ticks.map(t => {
          const pct = ((t - axisMin) / span) * 100;
          const lbl = t >= 1000 ? t.toLocaleString() : String(t);
          return `<span class="chart-axis-tick" style="left:${pct.toFixed(2)}%;">${lbl}</span>`;
        }).join('')}
      </div>
    </div>
  `;
}

function renderGridlinesHtml(ticks, axisMin, axisMax) {
  const span = Math.max(1e-6, axisMax - axisMin);
  return ticks.map(t => {
    const pct = ((t - axisMin) / span) * 100;
    return `<span class="chart-gridline" style="left:${pct.toFixed(2)}%;"></span>`;
  }).join('');
}

function renderBerryPosterHtml(data, searchLower) {
  const isTotal = data.chartType === 'total';
  const refLabel = chartsState.referenceMode === 'both'
    ? 'Base + Optimal'
    : (chartsState.referenceMode === 'optimal'
      ? 'Optimal Build'
      : (BASE_BUILD_PRESETS[chartsState.preset] || BASE_BUILD_PRESETS.neutral).label);
  return `
    <div class="chart-poster ${isTotal ? 'total-poster' : 'berry-poster'}">
      <div class="chart-poster-header">
        <div class="chart-poster-title-pill ${isTotal ? 'total-pill' : ''}">
          ${isTotal
            ? `<img src="assets/icons/Sleep_Strength_Icon_S.png" style="width:20px;height:20px;object-fit:contain;" alt="" />`
            : `<img src="assets/icons/Berry Icon.webp" class="spec-badge-icon spec-berry spec-size-md" alt="" />`}
          <span>Lv.${chartsState.level} ${isTotal ? 'Total Daily Strength' : 'Berry Strength'} (${refLabel}${!isTotal && chartsState.sneakySnacking ? ' • Sneaky Snacking' : ''}${chartsState.bestRecipeMatch ? ' • Best Recipe Match' : (Object.keys(activeMealIngredients || {}).length > 0 ? ' • Planned Meals' : '')}${chartsState.favored2x ? ' • 2x Favored' : ''}${chartsState.maxSkillSeeds ? ' • Max Seeds' : ''}${chartsState.goodCamp ? ' • Good Camp' : ''}${chartsState.ribbon2000h ? ' • 2000h Ribbon' : ''})</span>
        </div>
        <div class="chart-poster-legend">
          <span class="chart-leg-item"><span class="chart-spec-dot dot-berry"></span>Berries</span>
          <span class="chart-leg-item"><span class="chart-spec-dot dot-ing"></span>Ing</span>
          <span class="chart-leg-item"><span class="chart-spec-dot dot-skill"></span>Skills</span>
          <span class="chart-leg-item"><span class="chart-spec-dot dot-all"></span>All-Spec</span>
          ${renderPosterRingLegend()}
        </div>
      </div>

      <div class="chart-groups-stack">
        ${data.groups.map(grp => `
          <div class="chart-island-group" style="background:${grp.bgTint}; border-left: 4px solid ${grp.color};">
            <div class="chart-island-label" style="color:${grp.color};">
              <span>${grp.shortName}</span>
            </div>
            <div class="chart-island-tracks">
              ${grp.tracks.map(track => `
                <div class="chart-track-row">
                  <div class="chart-track-meta">
                    <img src="assets/berries/${slugify(track.key)}.png" class="chart-track-icon" alt="${track.label}" onerror="this.src='assets/items/${slugify(track.key)}berry.png'" />
                    <div class="chart-track-meta-txt">
                      <strong>${track.label}</strong>
                      <span>Base ${track.basePower}</span>
                    </div>
                  </div>
                  <div class="chart-track-lane">
                    <div class="chart-track-bar" style="background:${grp.color};"></div>
                    ${track.points.map(pt => renderSpritePinHtml(pt, 'berry', searchLower, track.points.length > 8)).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Multiplier Reference Legend (Inspired by Community Berry Poster) -->
      <div class="chart-mult-ref-card">
        <div class="chart-mult-ref-title">Speed Multiplier Reference (Relative to Neutral 100%)</div>
        <div class="chart-mult-ref-grid">
          <div class="chart-mult-row"><span>Neutral</span><div class="chart-mult-bar"><div style="width:58%;background:#94a3b8;"></div></div><strong>100%</strong></div>
          <div class="chart-mult-row"><span>+Speed Nature</span><div class="chart-mult-bar"><div style="width:65%;background:#3b82f6;"></div></div><strong>111%</strong></div>
          <div class="chart-mult-row"><span>Helping Speed M</span><div class="chart-mult-bar"><div style="width:68%;background:#2563eb;"></div></div><strong>116%</strong></div>
          <div class="chart-mult-row"><span>HSM + Speed Nature</span><div class="chart-mult-bar"><div style="width:75%;background:#16a34a;"></div></div><strong>129%</strong></div>
          <div class="chart-mult-row"><span>Subskill Speed Cap (35%)</span><div class="chart-mult-bar"><div style="width:90%;background:#d97706;"></div></div><strong>154%</strong></div>
          <div class="chart-mult-row"><span>Speed Cap + Speed Nature</span><div class="chart-mult-bar"><div style="width:100%;background:#dc2626;"></div></div><strong>171%</strong></div>
        </div>
      </div>
    </div>
  `;
}

function renderIngredientPosterHtml(data, searchLower) {
  const presetLabel = chartsState.referenceMode === 'both'
    ? 'Base + Optimal'
    : (chartsState.referenceMode === 'optimal'
      ? 'Optimal Build'
      : (BASE_BUILD_PRESETS[chartsState.preset] || BASE_BUILD_PRESETS.neutral).label);
  const tail = data.tailTrack;

  return `
    <div class="chart-poster ingredient-poster">
      <div class="chart-poster-header">
        <div class="chart-poster-title-pill ing-pill">
          <img src="assets/icons/Ingredient Icon.webp" class="spec-badge-icon spec-ing spec-size-md" alt="" />
          <span>Lv.${chartsState.level} Daily Ingredient Count (${presetLabel} • ${chartsState.ingSpreadMode === 'aaa' ? 'AAA Only' : chartsState.ingSpreadMode === 'abb' ? 'ABB Only' : chartsState.ingSpreadMode === 'all' ? 'All Spreads' : 'Top / Species'}${chartsState.goodCamp ? ' • Good Camp' : ''})</span>
        </div>
        <div class="chart-poster-legend">
          <span class="chart-leg-item">A/B/C Stack: Lv.60 (top) &bull; Lv.30 (mid) &bull; Lv.1 (bot)</span>
          ${renderPosterRingLegend()}
        </div>
      </div>

      <div class="chart-flat-tracks">
        ${data.tracks.map(track => `
          <div class="chart-track-row ing-row">
            <div class="chart-track-meta">
              <img src="assets/ingredients/${slugify(track.key)}.png" class="chart-track-icon" alt="${track.label}" onerror="this.src='assets/ingredients/fancyapple.png'" />
              <div class="chart-track-meta-txt">
                <strong>${track.label}</strong>
                <span>${track.basePower} Str</span>
              </div>
            </div>
            <div class="chart-track-lane">
              <div class="chart-track-bar ing-bar"></div>
              ${track.points.map(pt => renderSpritePinHtml(pt, 'ingredient', searchLower, track.points.length > 8)).join('')}
            </div>
          </div>
        `).join('')}
      </div>

      ${tail ? `
        <div class="chart-tail-inset">
          <div class="chart-tail-inset-title">
            <img src="assets/ingredients/slowpoketail.png" class="chart-track-icon" style="width:20px;height:20px;" alt="Slowpoke Tail" />
            <strong>Slowpoke Tail Inset</strong>
          </div>
          <div class="chart-track-row ing-row">
            <div class="chart-track-meta">
              <img src="assets/ingredients/slowpoketail.png" class="chart-track-icon" alt="Slowpoke Tail" />
              <div class="chart-track-meta-txt">
                <strong>Slowpoke Tail</strong>
                <span>342 Str</span>
              </div>
            </div>
            <div class="chart-track-lane">
              <div class="chart-track-bar ing-bar"></div>
              ${tail.points.map(pt => renderSpritePinHtml(pt, 'ingredient', searchLower)).join('')}
            </div>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function renderMainSkillPosterHtml(data, searchLower) {
  const presetLabel = chartsState.referenceMode === 'both'
    ? 'Base + Optimal'
    : (chartsState.referenceMode === 'optimal'
      ? 'Optimal Build'
      : (BASE_BUILD_PRESETS[chartsState.preset] || BASE_BUILD_PRESETS.neutral).label);

  return `
    <div class="chart-poster skill-poster">
      <div class="chart-poster-header">
        <div class="chart-poster-title-pill skill-pill">
          <img src="assets/icons/Skill Icon.webp" class="spec-badge-icon spec-skill spec-size-md" alt="" />
          <span>Lv.${chartsState.level} Main Skill ${chartsState.skillMetric === 'output' ? 'Daily Output' : 'Daily Triggers (Procs/d)'} (${presetLabel}${chartsState.maxSkillSeeds ? ' • Max Seeds' : ''}${chartsState.goodCamp ? ' • Good Camp' : ''})</span>
        </div>
        <div class="chart-poster-legend">
          <span class="chart-leg-item"><span class="chart-spec-dot dot-berry"></span>Berries</span>
          <span class="chart-leg-item"><span class="chart-spec-dot dot-ing"></span>Ing</span>
          <span class="chart-leg-item"><span class="chart-spec-dot dot-skill"></span>Skills</span>
          <span class="chart-leg-item"><span class="chart-spec-dot dot-all"></span>All-Spec</span>
          ${renderPosterRingLegend()}
        </div>
      </div>

      <div class="chart-flat-tracks">
        ${data.tracks.map(track => `
          <div class="chart-track-row skill-row">
            <div class="chart-track-meta skill-meta">
              <img src="${track.icon}" class="chart-track-icon" alt="${escapeHtml(track.label)}" onerror="this.src='assets/icons/Skill Icon.webp'" />
              <div class="chart-track-meta-txt">
                <strong title="${escapeHtml(track.label)}">${escapeHtml(track.label)}</strong>
                <span>${track.points.length} plotted</span>
              </div>
            </div>
            <div class="chart-track-lane">
              <div class="chart-track-bar skill-bar"></div>
              ${track.points.map(pt => renderSpritePinHtml(pt, 'mainskill', searchLower, track.points.length > 8)).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function getPresetChoicesForChart(chartType) {
  if (chartType === 'total') {
    return ['neutral', 'bfs', 'ifm', 'stm', 'hsm'];
  }
  if (chartType === 'berry') {
    return ['neutral', 'bfs', 'hsm', 'bfs_hsm'];
  }
  if (chartType === 'ingredient') {
    return ['neutral', 'ifm', 'hsm', 'ifm_hsm'];
  }
  return ['neutral', 'stm', 'hsm', 'stm_hsm'];
}

export function renderChartsView() {
  const mount = document.getElementById('infographics-charts-mount') || document.getElementById('pokedex-charts-view');
  if (!mount) return;

  // Default to Base Species cleanly if boxMode is unset
  if (!chartsState.boxMode) chartsState.boxMode = 'base';
  const isBoxView = chartsState.boxMode !== 'base';
  const isOverlayActive = chartsState.boxMode === 'overlay';

  const roster = getActiveRoster();
  const globalEventCfg = typeof getEffectiveEventConfigForTab === 'function'
    ? getEffectiveEventConfigForTab('pokedex')
    : null;

  const allowedPresets = getPresetChoicesForChart(chartsState.chartType);
  if (!allowedPresets.includes(chartsState.preset)) {
    chartsState.preset = 'neutral';
  }

  let data;
  if (chartsState.chartType === 'ingredient') {
    data = buildIngredientChartData(chartsState, roster, globalEventCfg);
  } else if (chartsState.chartType === 'mainskill') {
    data = buildMainSkillChartData(chartsState, roster, globalEventCfg);
  } else {
    data = buildBerryChartData(chartsState, roster, globalEventCfg);
  }
  lastRenderedData = data;

  const searchLower = (chartsState.search || '').trim().toLowerCase();
  const posterHtml = chartsState.chartType === 'ingredient'
    ? renderIngredientPosterHtml(data, searchLower)
    : (chartsState.chartType === 'mainskill'
      ? renderMainSkillPosterHtml(data, searchLower)
      : renderBerryPosterHtml(data, searchLower));

  mount.innerHTML = `
    <div class="charts-studio-wrap">
      <!-- TOP 2-MODE SWITCHER: BASE SPECIES vs. MY BOX -->
      <div class="charts-mode-bar">
        <div class="toggle-group mini-toggles" id="charts-dataset-mode-pills">
          <button type="button" class="toggle-btn ${!isBoxView ? 'active' : ''}" data-dmode="base">Base Species</button>
          <button type="button" class="toggle-btn ${isBoxView ? 'active' : ''}" data-dmode="box">My Box (${roster.length})</button>
        </div>
      </div>

      <!-- CARD 1: COMPACT SIMULATION BAR (Benchmark + Meals + Relevant Pill Switches) -->
      <div class="controls-bar dashboard-controls-bar charts-sim-card card">
        <div class="charts-sim-row-1">
          <div class="ctrl-subgroup charts-inline-group">
            <span class="ctrl-row-label">Benchmark:</span>
            <div class="toggle-group mini-toggles" id="charts-level-pills">
              ${[30, 50, 60, 70, 80].map(l => `
                <button type="button" class="toggle-btn ${chartsState.level === l ? 'active' : ''}" data-clvl="${l}">${l}</button>
              `).join('')}
            </div>
          </div>

          <div class="ctrl-subgroup meal-subgroup charts-meal-subgroup charts-inline-group">
            <span class="ctrl-row-label">Meals:</span>
            <div id="charts-meal-trigger-card" class="trigger-card compact-meal-card meal-trigger-card"
              onclick="window.openMealModal()" title="Plan Breakfast/Lunch/Dinner (auto-adjusts Ingredient &amp; Total Strength)">
              <div class="meal-info">
                <div class="active-meal-icons meal-slots-icon-strip">
                  <div class="meal-slot-icon-box preview-slot-1" id="charts-preview-slot-1" data-slot="1"></div>
                  <div class="meal-slot-icon-box preview-slot-2" id="charts-preview-slot-2" data-slot="2"></div>
                  <div class="meal-slot-icon-box preview-slot-3" id="charts-preview-slot-3" data-slot="3"></div>
                </div>
                <button type="button" class="meal-card-clear-btn"
                  onclick="event.stopPropagation(); window.clearAllPlannedMeals();" title="Clear planned meals"
                  aria-label="Clear planned meals">
                  <svg class="meal-clear-icon" viewBox="0 0 24 24" width="13" height="13" fill="none"
                    stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M18 6 6 18" /><path d="m6 6 12 12" />
                  </svg>
                </button>
              </div>
            </div>
            <button type="button" class="pill-switch ${chartsState.bestRecipeMatch ? 'active' : ''}" id="charts-best-recipe-btn"
              title="Value each ingredient at the highest-power recipe containing it (using your saved Recipe Levels)">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label">Best Meal</span>
            </button>
          </div>
        </div>

        <div class="charts-sim-row-2">
          <button type="button" class="pill-switch pill-max-skills has-large-icon ${chartsState.maxSkillSeeds ? 'active' : ''}" id="charts-maxseeds-btn" title="Project Main Skill at natural maximum skill level">
            <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
            <span class="pill-label"><img src="assets/main_skill_seed.png" class="pill-label-icon" alt="" /> Max Skill Seeds</span>
          </button>
          <button type="button" class="pill-switch pill-good-camp has-large-icon ${chartsState.goodCamp ? 'active' : ''}" id="charts-camp-btn" title="Good Camp Ticket (+20% Speed &amp; Carry)">
            <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
            <span class="pill-label"><img src="assets/good_camp_ticket.png" class="pill-label-icon" alt="" /> Good Camp</span>
          </button>
          <button type="button" class="pill-switch pill-solo-energy has-large-icon ${chartsState.energyMode === 'max' ? 'active' : ''}" id="charts-energy-btn" title="Max Energy (2.22x) vs 24h Decay">
            <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
            <span class="pill-label"><img src="assets/icons/Sleep_Energy_Icon_S.png" class="pill-label-icon" alt="" /> Max Energy</span>
          </button>
          ${(chartsState.chartType === 'berry' || chartsState.chartType === 'total') ? `
            <button type="button" class="pill-switch ${chartsState.favored2x ? 'active' : ''}" id="charts-fav2x-btn" title="Multiply all berries by 2.0x Favored Island bonus">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label">Fav 2x</span>
            </button>
          ` : ''}
          ${chartsState.chartType === 'berry' ? `
            <button type="button" class="pill-switch ${chartsState.sneakySnacking ? 'active' : ''}" id="charts-sneaky-btn" title="Sneaky Snacking: 100% of helps roll berries">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label">Sneaky Snacking</span>
            </button>
          ` : ''}
          ${(!isBoxView && chartsState.stageScope === 'all') ? `
            <button type="button" class="pill-switch has-large-icon ${chartsState.ribbon2000h ? 'active' : ''}" id="charts-ribbon-btn" title="Apply 2000h Good-Night Ribbon to NFE Pokémon">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label"><img src="assets/icons/120px-Good-Night_Ribbon_Level_4.png" class="pill-label-icon" alt="" /> 2000h Ribbon</span>
            </button>
          ` : ''}
          <button type="button" class="pill-switch ${chartsState.showNumbers ? 'active' : ''}" id="charts-numbers-btn" title="Show compact numeric output badges on sprite pins">
            <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
            <span class="pill-label">Values</span>
          </button>
        </div>
      </div>

      <!-- CARD 2: MODE-SPECIFIC CHART & DISPLAY BAR -->
      <div class="charts-workspace-card card">
        <div class="charts-ws-row-1">
          <div class="ctrl-subgroup charts-inline-group charts-type-group">
            <span class="ctrl-row-label">Chart:</span>
            <div class="toggle-group mini-toggles" id="charts-type-pills">
              <button type="button" class="toggle-btn ${chartsState.chartType === 'total' ? 'active' : ''}" data-ctype="total">
                <img src="assets/icons/Sleep_Strength_Icon_S.png" class="ta-dock-icon" alt="" /> <span>Total Strength</span>
              </button>
              <button type="button" class="toggle-btn ${chartsState.chartType === 'berry' ? 'active' : ''}" data-ctype="berry">
                ${renderSpecialtyIcon('Berries', { size: 'sm' })} <span>Berries</span>
              </button>
              <button type="button" class="toggle-btn ${chartsState.chartType === 'ingredient' ? 'active' : ''}" data-ctype="ingredient">
                ${renderSpecialtyIcon('Ingredients', { size: 'sm' })} <span>Ingredients</span>
              </button>
              <button type="button" class="toggle-btn ${chartsState.chartType === 'mainskill' ? 'active' : ''}" data-ctype="mainskill">
                ${renderSpecialtyIcon('Skills', { size: 'sm' })} <span>Main Skills</span>
              </button>
            </div>
          </div>

          <div class="charts-ws-right">
            <div class="inv-search-wrap inv-search-modern charts-search-modern">
              <svg class="inv-search-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input type="search" id="charts-search-input" class="inv-input" value="${escapeHtml(chartsState.search)}" placeholder="Spotlight Pokémon..." autocomplete="off" />
            </div>
            ${isBoxView ? (() => {
              const fCount = getChartsActiveFilterCount();
              return `
                <button type="button" id="charts-filter-modal-btn" class="dashboard-filter-btn ${fCount > 0 ? 'active' : ''}">Filter Roster${fCount > 0 ? ` (${fCount})` : ''}</button>
                ${fCount > 0 ? `<button type="button" id="charts-filter-reset-btn" class="dashboard-reset-btn">Reset</button>` : ''}
              `;
            })() : ''}
          </div>
        </div>

        <div class="charts-ws-row-2">
          ${!isBoxView ? `
            <!-- BASE SPECIES CONTROLS ONLY -->
            <div class="ctrl-subgroup charts-inline-group">
              <span class="ctrl-row-label">Build:</span>
              <div class="toggle-group mini-toggles" id="charts-refmode-pills">
                <button type="button" class="toggle-btn ${chartsState.referenceMode === 'base' ? 'active' : ''}" data-rmode="base">Base</button>
                <button type="button" class="toggle-btn ${chartsState.referenceMode === 'optimal' ? 'active' : ''}" data-rmode="optimal" title="Dynamic Optimal Build">Optimal</button>
                <button type="button" class="toggle-btn ${chartsState.referenceMode === 'both' ? 'active' : ''}" data-rmode="both" title="Base + Optimal">Both</button>
              </div>
            </div>

            ${chartsState.referenceMode !== 'optimal' ? `
              <div class="ctrl-subgroup charts-inline-group">
                <span class="ctrl-row-label">Preset:</span>
                <div class="toggle-group mini-toggles" id="charts-preset-pills">
                  ${allowedPresets.map(pk => `
                    <button type="button" class="toggle-btn ${chartsState.preset === pk ? 'active' : ''}" data-cpreset="${pk}">${BASE_BUILD_PRESETS[pk].label}</button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <div class="ctrl-subgroup charts-inline-group">
              <span class="ctrl-row-label">Stage:</span>
              <div class="toggle-group mini-toggles" id="charts-stage-pills">
                <button type="button" class="toggle-btn ${chartsState.stageScope === 'final' ? 'active' : ''}" data-cstage="final">Final</button>
                <button type="button" class="toggle-btn ${chartsState.stageScope === 'all' ? 'active' : ''}" data-cstage="all">All</button>
              </div>
            </div>
          ` : `
            <!-- MY BOX CONTROLS ONLY -->
            <div class="ctrl-subgroup charts-inline-group">
              <span class="ctrl-row-label">Level:</span>
              <div class="toggle-group mini-toggles" id="charts-boxlvl-pills">
                <button type="button" class="toggle-btn ${chartsState.boxLevelMode === 'benchmark' ? 'active' : ''}" data-blvl="benchmark" title="Evaluate Box at Benchmark Level">Bench Lv</button>
                <button type="button" class="toggle-btn ${chartsState.boxLevelMode === 'actual' ? 'active' : ''}" data-blvl="actual" title="Evaluate Box at Actual Level">Actual Lv</button>
              </div>
            </div>

            <button type="button" class="pill-switch ${isOverlayActive ? 'active' : ''}" id="charts-overlay-base-btn" title="Overlay Base Species pins alongside your Box Pokémon for comparison">
              <span class="pill-track"><span class="pill-check-icon">ON</span><span class="pill-thumb"></span></span>
              <span class="pill-label">Overlay Base</span>
            </button>
          `}

          ${chartsState.chartType === 'ingredient' ? `
            <div class="ctrl-subgroup charts-inline-group">
              <span class="ctrl-row-label">Spreads:</span>
              <div class="toggle-group mini-toggles" id="charts-spread-pills">
                <button type="button" class="toggle-btn ${chartsState.ingSpreadMode === 'top' ? 'active' : ''}" data-cspread="top">Top</button>
                <button type="button" class="toggle-btn ${chartsState.ingSpreadMode === 'aaa' ? 'active' : ''}" data-cspread="aaa">AAA</button>
                <button type="button" class="toggle-btn ${chartsState.ingSpreadMode === 'abb' ? 'active' : ''}" data-cspread="abb">ABB</button>
                <button type="button" class="toggle-btn ${chartsState.ingSpreadMode === 'all' ? 'active' : ''}" data-cspread="all">All</button>
              </div>
            </div>
          ` : ''}

          ${chartsState.chartType === 'mainskill' ? `
            <div class="ctrl-subgroup charts-inline-group">
              <span class="ctrl-row-label">Metric:</span>
              <div class="toggle-group mini-toggles" id="charts-skmetric-pills">
                <button type="button" class="toggle-btn ${chartsState.skillMetric === 'procs' ? 'active' : ''}" data-cskm="procs">Procs/d</button>
                <button type="button" class="toggle-btn ${chartsState.skillMetric === 'output' ? 'active' : ''}" data-cskm="output">Output</button>
              </div>
            </div>
          ` : ''}

          <div class="ctrl-subgroup charts-inline-group charts-layout-right">
            <div class="toggle-group mini-toggles" id="charts-layout-pills">
              <button type="button" class="toggle-btn ${chartsState.layoutMode === 'ranked' ? 'active' : ''}" data-clayout="ranked" title="Evenly spaced (zero overlap)">Ranked</button>
              <button type="button" class="toggle-btn ${chartsState.layoutMode === 'proportional' ? 'active' : ''}" data-clayout="proportional" title="Proportional scale">Prop</button>
            </div>
            <div class="toggle-group mini-toggles" id="charts-topn-pills">
              <button type="button" class="toggle-btn ${chartsState.topN === 8 ? 'active' : ''}" data-ctopn="8">Top 8</button>
              <button type="button" class="toggle-btn ${chartsState.topN === 12 ? 'active' : ''}" data-ctopn="12">12</button>
              <button type="button" class="toggle-btn ${chartsState.topN === 0 ? 'active' : ''}" data-ctopn="0">All</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 1B. LIVE HOVER INSPECTOR BAR -->
      <div id="charts-inspector-bar" class="charts-inspector-bar">
        <span class="charts-insp-hint">Hover any Pokémon to inspect exact Frequency, Helps/day, Ing %, Spread, and Daily Output (click to open in Pokédex).</span>
      </div>

      <!-- 2. SCROLLABLE INFOGRAPHIC POSTER -->
      <div class="charts-poster-scroll">
        ${posterHtml}
      </div>
    </div>
  `;

  if (typeof window.updateMealTriggerCard === 'function') {
    window.updateMealTriggerCard();
  }
  attachChartsListeners(mount);
}

function attachChartsListeners(mount) {
  mount.querySelectorAll('#charts-dataset-mode-pills [data-dmode]').forEach(btn => {
    btn.addEventListener('click', () => {
      const dm = btn.dataset.dmode;
      if (dm === 'base') {
        chartsState.boxMode = 'base';
      } else {
        chartsState.boxMode = chartsState._preferOverlay ? 'overlay' : 'box_only';
      }
      renderChartsView();
    });
  });
  const overlayBtn = mount.querySelector('#charts-overlay-base-btn');
  if (overlayBtn) {
    overlayBtn.addEventListener('click', () => {
      chartsState._preferOverlay = !chartsState._preferOverlay;
      chartsState.boxMode = chartsState._preferOverlay ? 'overlay' : 'box_only';
      renderChartsView();
    });
  }
  mount.querySelectorAll('#charts-type-pills [data-ctype]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.chartType = btn.dataset.ctype;
      renderChartsView();
    });
  });
  mount.querySelectorAll('#charts-refmode-pills [data-rmode]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.referenceMode = btn.dataset.rmode;
      renderChartsView();
    });
  });
  mount.querySelectorAll('#charts-boxmode-pills [data-bmode]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.boxMode = btn.dataset.bmode;
      renderChartsView();
    });
  });
  mount.querySelectorAll('#charts-boxlvl-pills [data-blvl]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.boxLevelMode = btn.dataset.blvl;
      renderChartsView();
    });
  });
  mount.querySelectorAll('#charts-level-pills [data-clvl]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.level = parseInt(btn.dataset.clvl, 10) || 60;
      renderChartsView();
    });
  });
  mount.querySelectorAll('#charts-preset-pills [data-cpreset]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.preset = btn.dataset.cpreset;
      renderChartsView();
    });
  });
  mount.querySelectorAll('#charts-stage-pills [data-cstage]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.stageScope = btn.dataset.cstage;
      renderChartsView();
    });
  });
  mount.querySelectorAll('#charts-bmetric-pills [data-cbm]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.berryMetric = btn.dataset.cbm;
      renderChartsView();
    });
  });
  mount.querySelectorAll('#charts-spread-pills [data-cspread]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.ingSpreadMode = btn.dataset.cspread;
      renderChartsView();
    });
  });
  mount.querySelectorAll('#charts-skmetric-pills [data-cskm]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.skillMetric = btn.dataset.cskm;
      renderChartsView();
    });
  });
  mount.querySelectorAll('#charts-spec-pills [data-cspec]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.specialty = btn.dataset.cspec;
      renderChartsView();
    });
  });

  mount.querySelectorAll('#charts-layout-pills [data-clayout]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.layoutMode = btn.dataset.clayout;
      renderChartsView();
    });
  });
  mount.querySelectorAll('#charts-topn-pills [data-ctopn]').forEach(btn => {
    btn.addEventListener('click', () => {
      chartsState.topN = parseInt(btn.dataset.ctopn, 10) || 0;
      renderChartsView();
    });
  });
  mount.querySelector('#charts-best-recipe-btn')?.addEventListener('click', () => {
    chartsState.bestRecipeMatch = !chartsState.bestRecipeMatch;
    renderChartsView();
  });
  mount.querySelector('#charts-filter-modal-btn')?.addEventListener('click', () => {
    if (typeof window.openFilterModal === 'function') {
      window.openFilterModal({
        title: 'Filter Infographics',
        filters: chartsFilterSets,
        onChange: () => {
          syncChartsFilterSetsToState();
          renderChartsView();
        },
        onReset: () => {
          syncChartsFilterSetsToState();
          renderChartsView();
        }
      });
    }
  });
  mount.querySelector('#charts-filter-reset-btn')?.addEventListener('click', () => {
    Object.values(chartsFilterSets).forEach(s => s.clear());
    syncChartsFilterSetsToState();
    renderChartsView();
  });

  mount.querySelector('#charts-energy-btn')?.addEventListener('click', () => {
    chartsState.energyMode = chartsState.energyMode === 'max' ? 'decay' : 'max';
    renderChartsView();
  });
  mount.querySelector('#charts-maxseeds-btn')?.addEventListener('click', () => {
    chartsState.maxSkillSeeds = !chartsState.maxSkillSeeds;
    renderChartsView();
  });
  mount.querySelector('#charts-camp-btn')?.addEventListener('click', () => {
    chartsState.goodCamp = !chartsState.goodCamp;
    renderChartsView();
  });
  mount.querySelector('#charts-fav2x-btn')?.addEventListener('click', () => {
    chartsState.favored2x = !chartsState.favored2x;
    renderChartsView();
  });
  mount.querySelector('#charts-sneaky-btn')?.addEventListener('click', () => {
    chartsState.sneakySnacking = !chartsState.sneakySnacking;
    renderChartsView();
  });
  mount.querySelector('#charts-ribbon-btn')?.addEventListener('click', () => {
    chartsState.ribbon2000h = !chartsState.ribbon2000h;
    renderChartsView();
  });
  mount.querySelector('#charts-numbers-btn')?.addEventListener('click', () => {
    chartsState.showNumbers = !chartsState.showNumbers;
    renderChartsView();
  });

  const searchInput = mount.querySelector('#charts-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const pos = e.target.selectionStart;
      chartsState.search = e.target.value;
      renderChartsView();
      const ref = document.getElementById('charts-search-input');
      if (ref) {
        ref.focus();
        ref.setSelectionRange(pos, pos);
      }
    });
  }

  // Build quick lookup map for Live Hover Inspector Bar
  const pointById = new Map();
  if (lastRenderedData) {
    if (Array.isArray(lastRenderedData.groups)) {
      lastRenderedData.groups.forEach(g => g.tracks.forEach(t => t.points.forEach(p => pointById.set(p.id, p))));
    }
    if (Array.isArray(lastRenderedData.tracks)) {
      lastRenderedData.tracks.forEach(t => t.points.forEach(p => pointById.set(p.id, p)));
    }
    if (lastRenderedData.tailTrack) {
      lastRenderedData.tailTrack.points.forEach(p => pointById.set(p.id, p));
    }
  }
  const inspBar = mount.querySelector('#charts-inspector-bar');

  // Hover & click any plotted Pokémon
  mount.querySelectorAll('.chart-pin[data-species]').forEach(pin => {
    const showInspector = () => {
      if (!inspBar) return;
      const pt = pointById.get(pin.dataset.pinId);
      if (!pt) return;
      const spriteSrc = resolveSpeciesSprite(pt.species, pt.dex);
      const unitLbl = lastRenderedData?.unit || '';
      const pctBadge = (pt.pctVsBase !== null && pt.pctVsBase !== undefined)
        ? `<span class="charts-insp-chip ${pt.pctVsBase >= 0 ? 'pos' : 'neg'}">${pt.pctVsBase >= 0 ? '+' : ''}${pt.pctVsBase}% vs Base</span>`
        : '';
      inspBar.innerHTML = `
        <img src="${spriteSrc}" class="charts-insp-sprite" alt="" onerror="this.src='assets/pokemon/025.png'" />
        <strong class="charts-insp-name">${pt.isUserMon ? `YOUR ${escapeHtml(pt.nickname)} (${escapeHtml(pt.species)})` : `${pt.refKind === 'optimal' ? '[Optimal] ' : ''}${escapeHtml(pt.species)}`}</strong>
        ${renderSpecialtyIcon(pt.specialty, { size: 'xs' })}
        <span class="charts-insp-chip val">${escapeHtml(pt.formatted)} ${escapeHtml(unitLbl)}</span>
        ${pt.spreadCode ? `<span class="charts-insp-chip">${escapeHtml(pt.spreadCode)}</span>` : ''}
        ${pt.berryPerHelp ? `<span class="charts-insp-chip">${pt.berryPerHelp} Berries/help</span>` : ''}
        <span class="charts-insp-chip">Freq: ${escapeHtml(pt.frequencyFormatted || '--')}</span>
        <span class="charts-insp-chip">${escapeHtml(String(pt.helpsPerDay || '--'))} helps/d</span>
        <span class="charts-insp-chip">Ing: ${escapeHtml(String(pt.ingRate || '--'))}%</span>
        ${pctBadge}
        <span class="charts-insp-sub">${escapeHtml(pt.buildSummary || '')}</span>
      `;
    };
    pin.addEventListener('mouseenter', showInspector);
    pin.addEventListener('focus', showInspector);
    pin.addEventListener('click', () => {
      const sp = pin.dataset.species;
      if (sp && typeof window.filterPokedexBySpecies === 'function') {
        const pdxBtn = document.querySelector('#pokedex-subview-toggle [data-pdx-view="pokedex"]');
        if (pdxBtn) pdxBtn.click();
        window.filterPokedexBySpecies(sp);
      }
    });
  });
}

if (typeof window !== 'undefined') {
  window.renderChartsView = renderChartsView;
}
