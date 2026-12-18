import { calculateSpeciesCeiling, detectHybrids, determineVerdict, determineCatchVerdict, generateBoxBenchmarks, calculateHowManyMore } from './evaluator.js?v=299';
import { calcProduction, INGREDIENT_BASE_STRENGTH, isMonMinted, resolveEffectiveNature, MINT_ICON_PATH } from './calculator.js?v=299';
import { saveRoster, globalData, EVOLUTION_FAMILY_MAP, getActiveFavoriteBerries, currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings } from './state.js?v=299';
import { renderApp, openAddMonModalForSandbox, getSpeciesMaxSkillLevel } from './ui.js?v=299';
import { openSharedRosterPickerModal } from './teamAnalysis_ui.js?v=299';
import { POKEMON_BASE_STATS, getPokemonStats, MEW_VERSATILE_SKILLS, getMainSkillIconPath, getGoodNightRibbonBonus } from './pokemonData.js?v=299';
import { slugify, getVal, SPRITE_CACHE_V } from './excelParser.js?v=299';
import { getEffectiveEventConfigForTab, resolveEffectiveBerriesAndExpert } from './eventPlanner.js?v=299';
import { renderIcon } from './icons.js?v=299';

const NATURES = {
  "Hardy": "", "Lonely": "(+Spd, -Energy)", "Brave": "(+Spd, -EXP)", "Adamant": "(+Spd, -Ing)", "Naughty": "(+Spd, -Skill)",
  "Bold": "(+Energy, -Spd)", "Docile": "", "Relaxed": "(+Energy, -EXP)", "Impish": "(+Energy, -Ing)", "Lax": "(+Energy, -Skill)",
  "Timid": "(+EXP, -Spd)", "Hasty": "(+EXP, -Energy)", "Serious": "", "Jolly": "(+EXP, -Ing)", "Naive": "(+EXP, -Skill)",
  "Modest": "(+Ing, -Spd)", "Mild": "(+Ing, -Energy)", "Quiet": "(+Ing, -EXP)", "Bashful": "", "Rash": "(+Ing, -Skill)",
  "Calm": "(+Skill, -Spd)", "Gentle": "(+Skill, -Energy)", "Sassy": "(+Skill, -EXP)", "Careful": "(+Skill, -Ing)", "Quirky": ""
};

const subskillGroups = {
  "Production": ["Berry Finding S", "Ingredient Finder M", "Ingredient Finder S"],
  "Speed & Support": ["Helping Bonus", "Helping Speed M", "Helping Speed S"],
  "Skill": ["Skill Trigger M", "Skill Trigger S", "Skill Level Up M", "Skill Level Up S"],
  "Inventory": ["Inventory Up L", "Inventory Up M", "Inventory Up S"],
  "Bonus": ["Energy Recovery Bonus", "Sleep EXP Bonus", "Research EXP Bonus", "Dream Shard Bonus"]
};

const rarityColors = {
  "Berry Finding S": "gold", "Helping Bonus": "gold", "Skill Level Up M": "gold", "Sleep EXP Bonus": "gold", "Research EXP Bonus": "gold", "Dream Shard Bonus": "gold", "Energy Recovery Bonus": "gold",
  "Helping Speed M": "silver", "Ingredient Finder M": "silver", "Skill Trigger M": "silver", "Skill Level Up S": "silver", "Inventory Up L": "silver",
  "Helping Speed S": "white", "Ingredient Finder S": "white", "Skill Trigger S": "white", "Inventory Up M": "white", "Inventory Up S": "white"
};

const rarityStyles = {
  "gold": { bg: '#fef08a', border: '#ca8a04', text: '#854d0e' },
  "silver": { bg: '#e2e8f0', border: '#94a3b8', text: '#334155' },
  "white": { bg: '#ffffff', border: '#cbd5e1', text: '#475569' }
};

export let formState = {
  species: "Charizard", // Sensible default so preview is immediately alive
  nickname: "",
  level: 30,
  nature: "Hardy",
  minted: false,
  subskills: { 10: null, 25: null, 50: null, 70: null, 80: null },
  ingredients: { 1: null, 30: null, 60: null },
  evolutions: 0,
  skillSeeds: 0,
  mainSkillLevel: 1,
  sleepHours: 0,
  focus: "Auto",
  includeHBBonus: false, // Default OFF (recommended): prevents HB +20% verdict inflation
  activeSubslot: null, // Track currently focused slot for direct badge assignment
  sourceBoxId: null // Box Pokémon ID when loaded via Load from Box (excluded from self-comparison)
};

export function isValidCandidate(candidate) {
  if (!candidate) return false;
  const sp = candidate.species || candidate.speciesId || candidate.name || candidate.Pokemon;
  if (!sp) return false;
  const stats = getPokemonStats(sp);
  if (!stats) return false;
  return Boolean(stats.name && stats.berry && stats.base_freq_s);
}

export function resetLiveBanner() {
  const berryEl = document.getElementById('eval-live-berries');
  if (berryEl) berryEl.textContent = '0.0';

  const berryIcon = document.getElementById('eval-live-berry-icon');
  if (berryIcon) berryIcon.src = 'assets/items/grepaberry.png';

  const berryName = document.getElementById('eval-live-berry-name');
  if (berryName) berryName.textContent = 'Berry';

  const berryStr = document.getElementById('eval-live-berry-str');
  if (berryStr) berryStr.textContent = '+0';

  const skillEl = document.getElementById('eval-live-skills');
  if (skillEl) skillEl.textContent = '0.0';

  const skillName = document.getElementById('eval-live-skill-name');
  if (skillName) skillName.textContent = 'Main Skill';

  const skillRate = document.getElementById('eval-live-skill-rate');
  if (skillRate) skillRate.textContent = 'Rate: 0%';

  const liveIngs = document.getElementById('eval-live-ings');
  if (liveIngs) liveIngs.innerHTML = '<span style="color:#94a3b8;">--</span>';

  const liveIngStr = document.getElementById('eval-live-ing-str');
  if (liveIngStr) liveIngStr.textContent = '+0';

  const liveIngRate = document.getElementById('eval-live-ing-rate');
  if (liveIngRate) liveIngRate.textContent = 'Rate: 0%';

  const liveStr = document.getElementById('eval-live-str');
  if (liveStr) liveStr.textContent = '0';
}

export function wipeEvaluatorReport(msg = "Please select a valid candidate Pokémon.") {
  const prodStats = document.getElementById('eval-production-stats');
  if (prodStats) prodStats.innerHTML = `<p style="color:#64748b; font-size:0.9rem; margin:10px 0;">${msg}</p>`;

  const ceilStats = document.getElementById('eval-ceiling-stats');
  if (ceilStats) ceilStats.innerHTML = `<p style="color:#64748b; font-size:0.9rem; margin:10px 0;">${msg}</p>`;

  const benchmarks = document.getElementById('eval-benchmarks');
  if (benchmarks) benchmarks.innerHTML = `<p style="color:#64748b; font-size:0.9rem; margin:10px 0;">${msg}</p>`;

  const verdict = document.getElementById('eval-verdict-container');
  if (verdict) {
    verdict.className = 'verdict-banner';
    verdict.textContent = '';
  }

  const tags = document.getElementById('eval-tags-container');
  if (tags) tags.innerHTML = '';
  const tagsRow = document.getElementById('eval-tags-row');
  if (tagsRow) tagsRow.style.display = 'none';

  const mobBadge = document.getElementById('eval-mob-verdict-badge');
  if (mobBadge) {
    mobBadge.className = 'eval-mob-verdict-badge';
    mobBadge.textContent = '';
  }

  resetLiveBanner();
}

let hmmState = {
  friendshipLevel: 10, // 1 | 10 | 40 | 100
  spreadConstraint: 'any', // 'any' | 'exact' | 'mono_a'
  subskillSeeds: 0 // 0 | 1 | 2
};

function fmtCatches(n) {
  if (!Number.isFinite(n) || n > 9999) return '999+';
  return Math.round(n).toLocaleString();
}

function renderHowManyMorePanel(evalLevel) {
  const ctrlEl = document.getElementById('eval-hmm-controls');
  const resEl = document.getElementById('eval-hmm-results');
  if (!ctrlEl || !resEl) return null;

  ctrlEl.innerHTML = `
    <div class="eval-hmm-pills-bar">
      <div class="eval-hmm-pill-grp">
        <span class="eval-hmm-lbl">Friendship</span>
        <div class="eval-hmm-seg">
          ${[
            { v: 1, l: '0 Gold', t: 'Friendship Level 1–9 (0 guaranteed Gold slots)' },
            { v: 10, l: '1 Gold', t: 'Friendship Level 10–39 (1 guaranteed Gold at Lv.10)' },
            { v: 40, l: '2 Gold', t: 'Friendship Level 40–99 (2 guaranteed Gold at Lv.10/25)' },
            { v: 100, l: '3 Gold', t: 'Friendship Level 100+ (3 guaranteed Gold at Lv.10/25/50)' }
          ].map(o => `<button type="button" class="eval-hmm-chip ${hmmState.friendshipLevel === o.v ? 'active' : ''}" data-hmm-fl="${o.v}" title="${o.t}">${o.l}</button>`).join('')}
        </div>
      </div>
      <div class="eval-hmm-pill-grp">
        <span class="eval-hmm-lbl">Spread</span>
        <div class="eval-hmm-seg">
          <button type="button" class="eval-hmm-chip ${hmmState.spreadConstraint === 'any' ? 'active' : ''}" data-hmm-spread="any" title="Any random ingredient spread">Any</button>
          <button type="button" class="eval-hmm-chip ${hmmState.spreadConstraint === 'exact' ? 'active' : ''}" data-hmm-spread="exact" title="Must match your exact A/B/C ingredient spread">Exact</button>
          <button type="button" class="eval-hmm-chip ${hmmState.spreadConstraint === 'mono_a' ? 'active' : ''}" data-hmm-spread="mono_a" title="Must roll Mono-A (AAA) spread">Mono</button>
        </div>
      </div>
      <div class="eval-hmm-pill-grp">
        <span class="eval-hmm-lbl eval-hmm-seed-lbl"><img src="assets/items/subskillseed.png" class="eval-hmm-seed-ico" alt="Subskill Seed" onerror="this.style.display='none'"/>Seeds</span>
        <div class="eval-hmm-seg">
          ${[0, 1, 2].map(s => `<button type="button" class="eval-hmm-chip ${hmmState.subskillSeeds === s ? 'active' : ''}" data-hmm-seeds="${s}" title="Simulate using up to ${s} Subskill Seed${s === 1 ? '' : 's'} on new catches">${s}</button>`).join('')}
        </div>
      </div>
    </div>
  `;

  ctrlEl.querySelectorAll('[data-hmm-fl]').forEach(b => {
    b.addEventListener('click', () => {
      hmmState.friendshipLevel = parseInt(b.dataset.hmmFl, 10) || 1;
      renderEvaluatorTab();
    });
  });
  ctrlEl.querySelectorAll('[data-hmm-spread]').forEach(b => {
    b.addEventListener('click', () => {
      hmmState.spreadConstraint = b.dataset.hmmSpread || 'any';
      renderEvaluatorTab();
    });
  });
  ctrlEl.querySelectorAll('[data-hmm-seeds]').forEach(b => {
    b.addEventListener('click', () => {
      hmmState.subskillSeeds = parseInt(b.dataset.hmmSeeds, 10) || 0;
      renderEvaluatorTab();
    });
  });

  const effectiveNat = resolveEffectiveNature(formState.nature, formState.minted);
  const hmm = calculateHowManyMore({
    ...formState,
    effectiveNature: effectiveNat
  }, {
    evalLevel: evalLevel || 60,
    friendshipLevel: hmmState.friendshipLevel,
    spreadConstraint: hmmState.spreadConstraint,
    subskillSeeds: hmmState.subskillSeeds,
    includeHBBonus: !!formState.includeHBBonus,
    sampleCount: 1500
  });

  if (!hmm) {
    resEl.innerHTML = '<div style="font-size:0.76rem; color:var(--text-muted);">Select a species to compute catch odds.</div>';
    return null;
  }

  const statCards = [
    { key: 'totalStrength', label: 'Total Strength', icon: 'assets/icons/Sleep_Strength_Icon_S.png', icoCls: 'eval-hmm-stat-ico', data: hmm.totalStrength },
    { key: 'berryOutput', label: 'Berry Output', icon: 'assets/icons/Berry Icon.webp', icoCls: 'eval-hmm-stat-ico spec-badge-icon spec-berry', data: hmm.berryOutput },
    { key: 'ingredientCount', label: 'Ingredient Count', icon: 'assets/icons/Ingredient Icon.webp', icoCls: 'eval-hmm-stat-ico spec-badge-icon spec-ing', data: hmm.ingredientCount },
    { key: 'skillTriggers', label: 'Skill Triggers', icon: 'assets/icons/Skill Icon.webp', icoCls: 'eval-hmm-stat-ico spec-badge-icon spec-skill', data: hmm.skillTriggers }
  ];

  const headerHtml = `
    <div class="eval-hmm-table-hdr">
      <span>Stat</span>
      <span title="Median catches for a 50% coin-flip chance of finding a better one">50% Odds</span>
      <span title="Catches needed for a 90% chance of finding a better one">90% Odds</span>
      <span title="Chance any single new catch beats your Pokémon">Wild Beat %</span>
      <span style="text-align:right;">Verdict</span>
    </div>
  `;

  resEl.innerHTML = headerHtml + statCards.map(sc => {
    const d = sc.data;
    const pTxt = d.beatProbabilityPct <= 0 ? '<0.1%' : (d.beatProbabilityPct < 1 ? `${d.beatProbabilityPct.toFixed(2)}%` : `${d.beatProbabilityPct.toFixed(1)}%`);
    const tierCls = d.medianCatches50 > 20 ? 'tier-god' : (d.medianCatches50 >= 10 ? 'tier-solid' : 'tier-hunt');
    return `
      <div class="eval-hmm-row ${tierCls}">
        <div class="eval-hmm-row-lbl">
          <img src="${sc.icon}" class="${sc.icoCls}" alt="" onerror="this.style.display='none'"/>
          <span>${sc.label}</span>
        </div>
        <div class="eval-hmm-cell-num" title="50% chance to find a better ${sc.label} within ~${fmtCatches(d.medianCatches50)} catches"><span class="eval-hmm-mob-lbl">50%:</span> <strong>~${fmtCatches(d.medianCatches50)}</strong> <small>catches</small></div>
        <div class="eval-hmm-cell-num" title="90% chance to find a better ${sc.label} within ~${fmtCatches(d.catches90)} catches"><span class="eval-hmm-mob-lbl">90%:</span> <strong>~${fmtCatches(d.catches90)}</strong></div>
        <div class="eval-hmm-cell-pct" title="${pTxt} of wild catches beat your Pokémon in ${sc.label}"><span class="eval-hmm-mob-lbl">Beat:</span> ${pTxt}</div>
        <span class="eval-hmm-row-verdict">${d.verdictLabel}</span>
      </div>
    `;
  }).join('');

  return hmm;
}

const EVAL_SUBSKILL_CODES = {
  "Berry Finding S": "BFS", "Helping Bonus": "HB", "Helping Speed M": "HSM", "Helping Speed S": "HSS",
  "Ingredient Finder M": "IFM", "Ingredient Finder S": "IFS", "Skill Trigger M": "STM", "Skill Trigger S": "STS",
  "Skill Level Up M": "SLUM", "Skill Level Up S": "SLUS", "Inventory Up L": "InvL", "Inventory Up M": "InvM", "Inventory Up S": "InvS",
  "Energy Recovery Bonus": "ERB", "Sleep EXP Bonus": "SEB", "Research EXP Bonus": "REB", "Dream Shard Bonus": "DSB"
};

function openEvalLoadFromBox() {
  openSharedRosterPickerModal({
    mode: 'pick',
    closeOnSelect: true,
    neutralBaseline: true,
    title: () => 'Load Box Pokémon into Evaluator',
    getSelectedIds: () => [],
    checkSpecialLimit: false,
    onToggle: (monId, monObj) => {
      const mon = monObj || (globalData || []).find(m => m.id === monId);
      if (mon) {
        setEvaluatorCandidate(mon);
      }
    }
  });
}

function openEvalCandidateModal(isNew = false) {
  let initialData = null;
  if (!isNew && formState && formState.species) {
    const subArr = [];
    [10, 25, 50, 70, 80].forEach(lvl => {
      if (formState.subskills?.[lvl]) {
        subArr.push({ level: lvl, name: formState.subskills[lvl] });
      }
    });
    initialData = {
      Pokemon: formState.species,
      Nickname: formState.nickname || formState.species,
      Level: formState.level || 30,
      Nature: formState.nature || 'Hardy',
      Mint: !!formState.minted,
      Evolutions: formState.evolutions || 0,
      'Skill Seeds': formState.skillSeeds || 0,
      'Sleep Hours': formState.sleepHours || 0,
      'Ingredient A': formState.ingredients?.[1] || '',
      'Ingredient B': formState.ingredients?.[30] || '',
      'Ingredient C': formState.ingredients?.[60] || '',
      Subskills: JSON.stringify(subArr),
      'Main Skill': formState.mainSkill || ''
    };
  }
  openAddMonModalForSandbox({
    title: isNew ? 'New Candidate Pokémon' : `Edit Candidate (${formState.nickname || formState.species})`,
    initialData,
    onSave: (mon) => {
      if (mon) setEvaluatorCandidate(mon);
    }
  });
}

export function initEvaluatorForm() {
  window.openEvalCandidateModal = openEvalCandidateModal;
  window.openEvalLoadFromBox = openEvalLoadFromBox;
  window.handleEvalAddToBox = handleAddToBox;

  // Wire Load from Box & New Candidate Modal Buttons
  const loadBoxBtn = document.getElementById('eval-load-box-btn');
  if (loadBoxBtn && !loadBoxBtn._bound) {
    loadBoxBtn._bound = true;
    loadBoxBtn.addEventListener('click', openEvalLoadFromBox);
  }
  const newCandBtn = document.getElementById('eval-new-candidate-btn');
  if (newCandBtn && !newCandBtn._bound) {
    newCandBtn._bound = true;
    newCandBtn.addEventListener('click', () => openEvalCandidateModal(true));
  }
  const resetBtn = document.getElementById('eval-reset-btn');
  if (resetBtn && !resetBtn._bound) {
    resetBtn._bound = true;
    resetBtn.addEventListener('click', () => {
      formState.nickname = '';
      formState.level = 30;
      formState.nature = 'Hardy';
      formState.minted = false;
      formState.subskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
      formState.skillSeeds = 0;
      formState.mainSkillLevel = 1;
      formState.sleepHours = 0;
      formState.activeSubslot = null;
      formState.sourceBoxId = null;
      const lvlEl = document.getElementById('eval-level');
      if (lvlEl) lvlEl.value = 30;
      const nickEl = document.getElementById('eval-nickname');
      if (nickEl) nickEl.value = '';
      const sleepEl = document.getElementById('eval-sleep-hours');
      if (sleepEl) sleepEl.value = 0;
      updateEvalNatureUI();
      renderSubskillPool();
      if (formState.species) selectSpecies(formState.species, false);
    });
  }
  window.switchEvalMobilePane = function(pane) {
    const setupPane = document.getElementById('eval-setup-pane');
    const reportPane = document.getElementById('eval-report-pane');
    document.querySelectorAll('#eval-mobile-tabs .eval-mob-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.evalPane === pane);
    });
    if (setupPane && reportPane) {
      setupPane.classList.toggle('mobile-active-pane', pane === 'setup');
      reportPane.classList.toggle('mobile-active-pane', pane === 'report');
    }
  };

  setupNaturePicker();
  setupSpeciesAutocomplete();
  setupEvolutionSteppers();
  setupSkillSeedSteppers();
  setupSlotBadges();
  setupSubskillPool();
  setupBenchmarkAndFocusToggles();
  setupInputs();

  // Initialize with Charizard or first available species
  if (POKEMON_BASE_STATS["charizard"]) {
    selectSpecies("Charizard");
  } else {
    const firstKey = Object.keys(POKEMON_BASE_STATS)[0];
    if (firstKey) selectSpecies(POKEMON_BASE_STATS[firstKey].name);
  }
}

function updateEvalNatureUI() {
  const lbl = document.getElementById('eval-nature-label');
  const nat = formState.nature || 'Hardy';
  const minted = !!formState.minted;
  if (lbl) {
    const eff = minted ? '(Minted / Neutral)' : (NATURES[nat] || '(Neutral)');
    lbl.innerHTML = `${minted ? `<img src="${MINT_ICON_PATH}" class="mint-badge-ico" alt="Minted" /> ` : ''}<strong>${nat}</strong> <span style="font-size:0.75rem; color:#64748b;">${eff}</span>`;
  }
  const mintBtn = document.getElementById('eval-mint-btn');
  if (mintBtn) {
    mintBtn.classList.toggle('active', minted);
    mintBtn.setAttribute('aria-pressed', minted ? 'true' : 'false');
  }
}

function setupNaturePicker() {
  updateEvalNatureUI();
  const toggle = document.getElementById('eval-nature-toggle');
  if (toggle && !toggle._bound) {
    toggle._bound = true;
    toggle.addEventListener('click', () => {
      if (typeof window.openNaturePickerModal === 'function') {
        window.openNaturePickerModal(formState.nature, !!formState.minted, (pickedNat, pickedMinted) => {
          formState.nature = pickedNat;
          formState.minted = !!pickedMinted;
          updateEvalNatureUI();
          renderEvaluatorTab();
        });
      }
    });
  }
  const mintBtn = document.getElementById('eval-mint-btn');
  if (mintBtn && !mintBtn._bound) {
    mintBtn._bound = true;
    mintBtn.addEventListener('click', () => {
      formState.minted = !formState.minted;
      updateEvalNatureUI();
      renderEvaluatorTab();
    });
  }
}

function setupSpeciesAutocomplete() {
  const openPicker = () => {
    if (typeof window.openSpeciesPickerModal === 'function') {
      window.openSpeciesPickerModal(formState.species || '', (chosen) => {
        if (chosen) selectSpecies(chosen);
      });
    }
  };
  const spTrigger = document.getElementById('eval-species-trigger');
  const spriteTrigger = document.getElementById('eval-sprite-trigger');
  if (spTrigger && !spTrigger._bound) {
    spTrigger._bound = true;
    spTrigger.addEventListener('click', openPicker);
  }
  if (spriteTrigger && !spriteTrigger._bound) {
    spriteTrigger._bound = true;
    spriteTrigger.addEventListener('click', openPicker);
  }
}

function getEvalUnlockedSLUBonus(level) {
  let bonus = 0;
  Object.entries(formState.subskills || {}).forEach(([lvl, name]) => {
    if (!name || Number(lvl) > level) return;
    const low = String(name).toLowerCase().trim();
    if (low === 'skill level up m') bonus += 2;
    else if (low === 'skill level up s') bonus += 1;
  });
  return bonus;
}

function syncEvalMainSkillLevelUI(stats, desiredLevel = null) {
  const level = parseInt(document.getElementById('eval-level')?.value) || formState.level || 30;
  const evos = formState.evolutions || 0;
  const customSkill = (stats && stats.name === 'Mew') ? (formState.mainSkill || 'Versatile (Metronome)') : null;
  const dispSkill = customSkill || (stats ? stats.main_skill : 'Main Skill');
  const maxLvl = stats ? getSpeciesMaxSkillLevel(stats, customSkill) : 6;
  const freeFloor = Math.min(maxLvl, 1 + evos + getEvalUnlockedSLUBonus(level));

  if (desiredLevel !== null) {
    formState.mainSkillLevel = Math.max(freeFloor, Math.min(maxLvl, desiredLevel));
  } else {
    const impliedFromSeeds = freeFloor + (formState.skillSeeds || 0);
    formState.mainSkillLevel = Math.max(freeFloor, Math.min(maxLvl, formState.mainSkillLevel || impliedFromSeeds));
  }
  formState.skillSeeds = Math.max(0, formState.mainSkillLevel - freeFloor);

  const iconPath = getMainSkillIconPath(dispSkill);
  const lvlIcon = document.getElementById('eval-skill-level-icon');
  if (lvlIcon && iconPath) lvlIcon.src = iconPath;

  const impliedEl = document.getElementById('eval-seeds-implied');
  if (impliedEl) {
    impliedEl.textContent = formState.skillSeeds > 0 ? `+${formState.skillSeeds} Seed${formState.skillSeeds > 1 ? 's' : ''}` : 'Base';
  }

  document.querySelectorAll('#eval-seeds-grid .seed-btn').forEach(btn => {
    const lvlVal = parseInt(btn.dataset.lvl, 10) || 1;
    if (lvlVal <= maxLvl) {
      btn.style.display = 'inline-block';
      btn.disabled = lvlVal < freeFloor;
      btn.classList.toggle('disabled', lvlVal < freeFloor);
      btn.classList.toggle('active', lvlVal === formState.mainSkillLevel);
    } else {
      btn.style.display = 'none';
      btn.classList.remove('active');
    }
  });
}

function updateEvalRibbonPreview() {
  const el = document.getElementById('eval-ribbon-preview');
  if (!el) return;
  const r = getGoodNightRibbonBonus(formState.sleepHours || 0, formState.species || '');
  if (!r || r.tier === 0) {
    el.innerHTML = `<span style="color:#64748b;">No Ribbon (&lt;200h)</span>`;
    return;
  }
  const freqTxt = r.freqReduction > 0 ? `, -${Math.round(r.freqReduction * 100)}% Freq` : '';
  el.innerHTML = `
    <img src="${r.assetUrl}" alt="Ribbon Lv.${r.tier}" style="width:22px; height:22px; object-fit:contain;" />
    <span style="color:var(--text-primary); font-weight:700;">Lv.${r.tier}</span>
    <span style="color:#15803d; font-weight:700;">(+${r.carryBonus} Pack${freqTxt})</span>
  `;
}

export function selectSpecies(speciesName, preserveEvos = false) {
  const stats = getPokemonStats(speciesName);
  if (!stats) {
    wipeEvaluatorReport("Please select a valid candidate Pokémon.");
    return;
  }

  formState.species = stats.name;
  const spInput = document.getElementById('eval-species-input');
  if (spInput && spInput.value !== stats.name) spInput.value = stats.name;
  const spTrigName = document.getElementById('eval-species-trigger-name');
  if (spTrigName) {
    spTrigName.textContent = stats.name;
    spTrigName.classList.remove('am-species-trigger-placeholder');
  }

  // Sprite
  const dexRaw = String(stats.dex || stats.id || '');
  const dexFile = dexRaw.includes('-') ? dexRaw : dexRaw.padStart(3, '0');
  const spriteUrl = (dexRaw ? `assets/pokemon/${dexFile}.png` : `assets/pokemon/${slugify(stats.name)}.png`) + `?v=${SPRITE_CACHE_V}`;
  const spriteEl = document.getElementById('eval-mon-sprite');
  if (spriteEl) {
    spriteEl.src = spriteUrl;
    spriteEl.onerror = function() { this.onerror = null; this.src = 'assets/pokemon/default.png'; };
    spriteEl.style.display = 'block';
  }

  // Evolutions stepper bounds (adaptable — hide when 0-evo species)
  let maxEvos = 0;
  let basePriorEvos = 0;
  if (stats?.evolution_info) {
    maxEvos = stats.evolution_info.max_stages ? stats.evolution_info.max_stages - 1 : 1;
    basePriorEvos = stats.evolution_info.default_prior_evolutions !== undefined ? stats.evolution_info.default_prior_evolutions : 0;
  } else {
    const slug = (stats.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const familyId = EVOLUTION_FAMILY_MAP[slug] || `${slug}_family`;
    const familyMembers = Object.keys(EVOLUTION_FAMILY_MAP).filter(k => EVOLUTION_FAMILY_MAP[k] === familyId);
    const familySize = familyMembers.length || 1;
    maxEvos = Math.max(0, familySize - 1);
    basePriorEvos = familyMembers.indexOf(slug) > 0 ? familyMembers.indexOf(slug) : 0;
  }

  const evosWrap = document.getElementById('eval-evos-wrap');
  if (evosWrap) evosWrap.style.display = maxEvos > 0 ? 'block' : 'none';

  document.querySelectorAll('#eval-evos-grid .evo-btn').forEach(b => {
    const val = parseInt(b.dataset.val) || 0;
    if (val <= maxEvos) {
      b.style.display = 'inline-block';
    } else {
      b.style.display = 'none';
      b.classList.remove('active');
    }
  });

  const chosenEvos = preserveEvos ? Math.min(maxEvos, Math.max(0, formState.evolutions || 0)) : basePriorEvos;
  document.querySelectorAll('#eval-evos-grid .evo-btn').forEach(b => b.classList.remove('active'));
  const targetBtn = document.querySelector(`#eval-evos-grid .evo-btn[data-val="${chosenEvos}"]`) || document.querySelector('#eval-evos-grid .evo-btn[data-val="0"]');
  if (targetBtn) {
    targetBtn.classList.add('active');
    formState.evolutions = chosenEvos;
  }

  // Sync Main Skill Level & Ribbon preview
  const desiredSkillLvl = preserveEvos ? (1 + chosenEvos + getEvalUnlockedSLUBonus(formState.level || 30) + (formState.skillSeeds || 0)) : null;
  syncEvalMainSkillLevelUI(stats, desiredSkillLvl);
  updateEvalRibbonPreview();


  // Ingredients Options
  function renderIngOptions(lvl, options) {
    let html = '';
    options.forEach((opt, idx) => {
      const isSelected = formState.ingredients[lvl] ? formState.ingredients[lvl] === opt.name : idx === 0;
      html += `<div class="eval-ing-opt ${isSelected ? 'active' : ''}" data-name="${opt.name}" data-lvl="${lvl}" style="display:flex; align-items:center; gap:4px; justify-content:center; cursor:pointer; padding:2px 4px; border-radius:16px; ${isSelected ? 'background:#bfdbfe; border:1px solid #3b82f6;' : 'background:#f1f5f9; border:1px solid transparent;'}">
        <img src="assets/ingredients/${slugify(opt.name)}.png" style="width:24px;height:24px;" title="${opt.name}">
        <span style="font-size:0.75rem;font-weight:bold;color:#1e293b;">${opt.count}</span>
      </div>`;
    });
    return html;
  }

  const lvl1 = stats.ingredients.lvl1 || [];
  const ingAEl = document.getElementById('eval-ing-img-A');
  if (ingAEl && lvl1.length > 0) {
    if (!formState.ingredients[1] || !lvl1.some(i => i.name === formState.ingredients[1])) {
      formState.ingredients[1] = lvl1[0].name;
    }
    ingAEl.innerHTML = renderIngOptions(1, lvl1);
  }

  const lvl30 = stats.ingredients.lvl30 || [];
  const ingBEl = document.getElementById('eval-ing-img-B');
  if (ingBEl && lvl30.length > 0) {
    if (!formState.ingredients[30] || !lvl30.some(i => i.name === formState.ingredients[30])) {
      formState.ingredients[30] = lvl30[0].name;
    }
    ingBEl.innerHTML = renderIngOptions(30, lvl30);
  }

  const lvl60 = stats.ingredients.lvl60 || [];
  const ingCEl = document.getElementById('eval-ing-img-C');
  if (ingCEl && lvl60.length > 0) {
    if (!formState.ingredients[60] || !lvl60.some(i => i.name === formState.ingredients[60])) {
      formState.ingredients[60] = lvl60[0].name;
    }
    ingCEl.innerHTML = renderIngOptions(60, lvl60);
  }

  document.querySelectorAll('.eval-ing-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      const lvl = parseInt(opt.dataset.lvl);
      const name = opt.dataset.name;
      formState.ingredients[lvl] = name;
      opt.parentElement.querySelectorAll('.eval-ing-opt').forEach(sibling => {
        sibling.style.background = '#f1f5f9';
        sibling.style.border = '1px solid transparent';
        sibling.classList.remove('active');
      });
      opt.style.background = '#bfdbfe';
      opt.style.border = '1px solid #3b82f6';
      opt.classList.add('active');
      renderEvaluatorTab();
    });
  });

  const skillContainer = document.getElementById('eval-skill-container');
  const skillLabelEl = document.getElementById('eval-mew-skill-label');
  const skillIconEl = document.getElementById('eval-mew-skill-icon');
  if (skillContainer) {
    if (stats.name === 'Mew') {
      skillContainer.style.display = 'flex';
      if (!formState.mainSkill) formState.mainSkill = 'Versatile (Metronome)';
      const curName = String(formState.mainSkill).replace(/^Versatile\s*\((.+)\)$/i, '$1').trim();
      const curObj = MEW_VERSATILE_SKILLS.find(sk => sk.name === curName) || MEW_VERSATILE_SKILLS[0];
      if (skillLabelEl) skillLabelEl.textContent = `${curObj.label} (${(curObj.rate * 100).toFixed(2)}%)`;
      if (skillIconEl) skillIconEl.src = getMainSkillIconPath(curObj.name) || 'assets/icons/Skill Icon.webp';
    } else {
      skillContainer.style.display = 'none';
      formState.mainSkill = null;
    }
  }

  renderEvaluatorTab();
}

function setupEvolutionSteppers() {
  document.querySelectorAll('#eval-evos-grid .evo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#eval-evos-grid .evo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      formState.evolutions = parseInt(btn.dataset.val) || 0;
      const stats = getPokemonStats(formState.species);
      if (stats) syncEvalMainSkillLevelUI(stats);
      renderEvaluatorTab();
    });
  });
}

function setupSkillSeedSteppers() {
  document.querySelectorAll('#eval-seeds-grid .seed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      const lvlVal = parseInt(btn.dataset.lvl, 10) || 1;
      const stats = getPokemonStats(formState.species);
      syncEvalMainSkillLevelUI(stats, lvlVal);
      renderEvaluatorTab();
    });
  });
}

const EVAL_SUB_SHORT = {
  'Berry Finding S': 'BFS', 'Helping Bonus': 'HB', 'Helping Speed M': 'HSM', 'Helping Speed S': 'HSS',
  'Ingredient Finder M': 'IFM', 'Ingredient Finder S': 'IFS', 'Skill Trigger M': 'STM', 'Skill Trigger S': 'STS',
  'Skill Level Up M': 'SLUM', 'Skill Level Up S': 'SLUS', 'Inventory Up L': 'InvL', 'Inventory Up M': 'InvM',
  'Inventory Up S': 'InvS', 'Energy Recovery Bonus': 'ERB', 'Sleep EXP Bonus': 'SEB',
  'Research EXP Bonus': 'ResEXP', 'Dream Shard Bonus': 'DSB'
};
const EVAL_GOLD_SUBS = new Set(['Berry Finding S', 'Helping Bonus', 'Skill Level Up M', 'Sleep EXP Bonus', 'Research EXP Bonus', 'Dream Shard Bonus', 'Energy Recovery Bonus']);
const EVAL_SILVER_SUBS = new Set(['Helping Speed M', 'Ingredient Finder M', 'Skill Trigger M', 'Skill Level Up S', 'Inventory Up L', 'Inventory Up M']);

function setupSlotBadges() {
  const clearBtn = document.getElementById('eval-clear-subskills-btn');
  if (clearBtn && !clearBtn._bound) {
    clearBtn._bound = true;
    clearBtn.addEventListener('click', () => {
      formState.subskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
      formState.activeSubslot = null;
      const stats = getPokemonStats(formState.species);
      if (stats) syncEvalMainSkillLevelUI(stats);
      renderSubskillPool();
      renderEvaluatorTab();
    });
  }
}

function updateSlotBadgesUI() {
  const slotsContainer = document.getElementById('eval-assigned-slots');
  if (!slotsContainer) return;
  slotsContainer.className = 'team-subskills-row am-dash-subskills-row';
  slotsContainer.innerHTML = [10, 25, 50, 70, 80].map(lvl => {
    const assigned = formState.subskills[lvl];
    if (assigned) {
      const shortCode = EVAL_SUB_SHORT[assigned] || assigned.slice(0, 4);
      const tierCls = EVAL_GOLD_SUBS.has(assigned) ? 'sub-gold' : (EVAL_SILVER_SUBS.has(assigned) ? 'sub-silver' : 'sub-white');
      return `<button type="button" class="team-subskill-pill am-dash-sub-pill assigned ${tierCls}" data-lvl="${lvl}" title="Lv.${lvl}: ${assigned} (Click to remove)">
        <span class="sub-lvl">Lv.${lvl}</span>
        <span class="sub-code">${shortCode}</span>
      </button>`;
    }
    return `<div class="team-subskill-pill am-dash-sub-pill sub-locked" data-lvl="${lvl}" title="Lv.${lvl}: Empty">
      <span class="sub-lvl">Lv.${lvl}</span>
      <span class="sub-code">--</span>
    </div>`;
  }).join('');

  slotsContainer.querySelectorAll('.am-dash-sub-pill.assigned').forEach(p => {
    p.addEventListener('click', () => {
      const lvl = parseInt(p.dataset.lvl);
      formState.subskills[lvl] = null;
      const stats = getPokemonStats(formState.species);
      if (stats) syncEvalMainSkillLevelUI(stats);
      renderSubskillPool();
      renderEvaluatorTab();
    });
  });
}

function setupSubskillPool() {
  renderSubskillPool();
}

function renderSubskillPool() {
  const pool = document.getElementById('eval-subskill-pool');
  if (!pool) return;
  pool.innerHTML = '';

  const usedMap = {};
  Object.entries(formState.subskills).forEach(([lvl, name]) => {
    if (name) usedMap[name] = lvl;
  });

  updateSlotBadgesUI();

  Object.entries(subskillGroups).forEach(([groupName, skills]) => {
    const groupDiv = document.createElement('div');
    groupDiv.style.marginBottom = '3px';
    groupDiv.innerHTML = `<div style="font-size:0.62rem; font-weight:800; color:#64748b; margin-bottom:3px; text-transform:uppercase; letter-spacing:0.03em;">${groupName}</div>`;

    const chipContainer = document.createElement('div');
    chipContainer.style.display = 'flex';
    chipContainer.style.flexWrap = 'wrap';
    chipContainer.style.gap = '4px';

    skills.forEach(skill => {
      const chip = document.createElement('div');
      chip.style.borderRadius = '10px';
      chip.style.fontSize = '0.7rem';
      chip.style.fontWeight = '700';
      chip.style.cursor = 'pointer';
      chip.style.transition = 'all 0.12s ease';

      const rStyle = rarityStyles[rarityColors[skill]] || rarityStyles.white;
      const usedLvl = usedMap[skill];

      if (usedLvl) {
        chip.className = 'subskill-pill-assigned';
        chip.style.background = rStyle.bg;
        chip.style.border = `1px solid ${rStyle.border}`;
        chip.style.color = rStyle.text;
        chip.style.boxShadow = '0 0 0 1.5px #2563eb';
        chip.innerHTML = `<span class="subskill-level-badge">Lv.${usedLvl}</span><span>${skill}</span>`;
      } else {
        chip.className = '';
        chip.style.display = 'inline-flex';
        chip.style.alignItems = 'center';
        chip.style.gap = '4px';
        chip.style.padding = '3px 7px';
        chip.style.background = rStyle.bg;
        chip.style.border = `1px solid ${rStyle.border}`;
        chip.style.color = rStyle.text;
        chip.textContent = skill;
      }

      chip.addEventListener('click', () => {
        if (usedLvl) {
          formState.subskills[usedLvl] = null;
        } else {
          const levels = [10, 25, 50, 70, 80];
          for (let l of levels) {
            if (!formState.subskills[l]) {
              formState.subskills[l] = skill;
              break;
            }
          }
        }
        const stats = getPokemonStats(formState.species);
        if (stats) syncEvalMainSkillLevelUI(stats);
        renderSubskillPool();
        renderEvaluatorTab();
      });

      chipContainer.appendChild(chip);
    });

    groupDiv.appendChild(chipContainer);
    pool.appendChild(groupDiv);
  });
}

function setupBenchmarkAndFocusToggles() {
  document.querySelectorAll('#eval-benchmark-toggles .toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('#eval-benchmark-toggles .toggle-btn').forEach(b => b.classList.remove('active'));
      const targetBtn = e.target.closest('.toggle-btn') || e.target;
      targetBtn.classList.add('active');
      renderEvaluatorTab();
    });
  });

  document.querySelectorAll('#eval-focus-toggles .toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('#eval-focus-toggles .toggle-btn').forEach(b => b.classList.remove('active'));
      const targetBtn = e.target.closest('.toggle-btn') || e.target;
      targetBtn.classList.add('active');
      formState.focus = targetBtn.dataset.val;
      renderEvaluatorTab();
    });
  });
}

function setupInputs() {
  const lvlInput = document.getElementById('eval-level');
  if (lvlInput) {
    const handleLvl = () => {
      formState.level = Math.max(1, Math.min(100, parseInt(lvlInput.value) || 1));
      const stats = getPokemonStats(formState.species);
      if (stats) syncEvalMainSkillLevelUI(stats);
      renderEvaluatorTab();
    };
    lvlInput.addEventListener('input', handleLvl);
    lvlInput.addEventListener('change', handleLvl);
  }

  const sleepInput = document.getElementById('eval-sleep-hours');
  if (sleepInput) {
    const handleSleep = () => {
      formState.sleepHours = Math.max(0, parseInt(sleepInput.value, 10) || 0);
      updateEvalRibbonPreview();
      renderEvaluatorTab();
    };
    sleepInput.addEventListener('input', handleSleep);
    sleepInput.addEventListener('change', handleSleep);
  }

  const nickInput = document.getElementById('eval-nickname');
  if (nickInput) {
    nickInput.addEventListener('input', () => {
      formState.nickname = nickInput.value.trim();
    });
  }

  const addBtn = document.getElementById('eval-add-btn');
  if (addBtn) {
    addBtn.addEventListener('click', handleAddToBox);
  }

  const evalSkillPickBtn = document.getElementById('eval-open-mew-skill-btn');
  if (evalSkillPickBtn) {
    evalSkillPickBtn.addEventListener('click', () => {
      const curName = String(formState.mainSkill || 'Versatile (Metronome)').replace(/^Versatile\s*\((.+)\)$/i, '$1').trim();
      if (typeof window.openMewSkillPickerModal === 'function') {
        window.openMewSkillPickerModal(curName, (pickedName) => {
          formState.mainSkill = `Versatile (${pickedName})`;
          const curObj = MEW_VERSATILE_SKILLS.find(sk => sk.name === pickedName) || MEW_VERSATILE_SKILLS[0];
          const lbl = document.getElementById('eval-mew-skill-label');
          const ico = document.getElementById('eval-mew-skill-icon');
          if (lbl) lbl.textContent = `${curObj.label} (${(curObj.rate * 100).toFixed(2)}%)`;
          if (ico) ico.src = getMainSkillIconPath(curObj.name) || 'assets/icons/Skill Icon.webp';
          renderEvaluatorTab();
        });
      }
    });
  }

  const hbBonusBtn = document.getElementById('eval-hb-bonus-toggle');
  if (hbBonusBtn) {
    hbBonusBtn.classList.toggle('active', !!formState.includeHBBonus);
    hbBonusBtn.addEventListener('click', () => {
      formState.includeHBBonus = !formState.includeHBBonus;
      hbBonusBtn.classList.toggle('active', !!formState.includeHBBonus);
      renderEvaluatorTab();
    });
  }
}

export function renderEvaluatorTab() {
  if (!formState || !formState.species) {
    wipeEvaluatorReport("Please select a valid candidate Pokémon.");
    return;
  }
  const spData = getPokemonStats(formState.species);
  if (!spData || !isValidCandidate(formState)) {
    wipeEvaluatorReport("Please select a valid candidate Pokémon.");
    return;
  }

  const curLvl = parseInt(document.getElementById('eval-level')?.value) || formState.level || 10;
  const benchToggle = document.querySelector('#eval-benchmark-toggles .toggle-btn.active')?.dataset.val || 'Current';
  const benchmarkLevel = (benchToggle === 'Current' || benchToggle === 'C') ? curLvl : (parseInt(benchToggle) || curLvl);

  const subskills = [];
  const unlocks = [10, 25, 50, 70, 80];
  unlocks.forEach(lvl => {
    if (benchmarkLevel >= lvl && formState.subskills[lvl]) {
      subskills.push({ level: lvl, name: formState.subskills[lvl] });
    }
  });

  const ingA = formState.ingredients[1] || spData.ingredients?.lvl1?.[0]?.name;
  const ingB = formState.ingredients[30] || spData.ingredients?.lvl30?.[0]?.name || ingA;
  const ingC = formState.ingredients[60] || spData.ingredients?.lvl60?.[0]?.name || ingB;

  // Pure Neutral Baseline inside Pokémon Evaluator (no Island/Expert/Area/Meal/Event rollover from other tabs)
  const evalEventCfg = null;
  const favBerries = [];
  const expertSettings = null;
  const evalAreaBonus = 0;
  const evalMealIngs = {};

  // Run calculation under pure neutral baseline (respecting Neutralizing Mint)
  const effectiveNature = resolveEffectiveNature(formState.nature, !!formState.minted);
  const prod = calcProduction(
    spData.name,
    benchmarkLevel,
    effectiveNature,
    subskills,
    ingB,
    ingC,
    formState.evolutions,
    formState.skillSeeds,
    favBerries,
    evalAreaBonus,
    isMaxSkillInvestment,
    evalMealIngs,
    expertSettings,
    evalEventCfg,
    formState.mainSkill || null,
    ingA || null,
    formState.sleepHours || 0
  );

  if (!prod || prod.error) {
    wipeEvaluatorReport("Please select a valid candidate Pokémon.");
    return;
  }

  // 1. Update Top Live Production Banner (Dark Bar)
  updateLiveBanner(prod, spData);

  // 2. Update 3-Track Production Daily Readout
  const safeNum = (val, dec = 1) => (val != null && !isNaN(val) ? Number(val).toFixed(dec) : (0).toFixed(dec));

  // Build candidate ingredient yields array properly
  const ingMap = {};
  (prod.slotYields || []).forEach(sy => {
    if (sy && sy.name) {
      ingMap[sy.name] = (ingMap[sy.name] || 0) + sy.amount;
    }
  });
  if (Object.keys(ingMap).length === 0 && prod.ingYields) {
    Object.assign(ingMap, prod.ingYields);
  }

  const dishEvalMult = Number(prod.dishEvalMult) || 1.0;
  const potTargetMult = Number(prod.effectiveTargetPotMult) || 1.0;
  const ingYieldsList = Object.entries(ingMap).map(([name, amount]) => {
    const base = INGREDIENT_BASE_STRENGTH[name] ?? 90;
    const mealData = null;
    const areaBonusMult = 1.0;
    let strength = 0;
    if (mealData) {
      const effTarget = mealData.target * potTargetMult;
      const boostedQty = Math.min(amount, effTarget);
      const excessQty = Math.max(0, amount - effTarget);
      strength = (((boostedQty * base * mealData.multiplier) + (excessQty * base)) * areaBonusMult) * dishEvalMult;
    } else {
      strength = (amount * base * areaBonusMult) * dishEvalMult;
    }
    return { name, amount, strength };
  });

  const totalDailyIngs = ingYieldsList.reduce((sum, item) => sum + item.amount, 0);

  const berryStr = Math.floor(prod.dailyBerryStrength || 0);
  const berryCount = safeNum(prod.totalBerries, 1);
  const skillCount = safeNum(prod.expectedSkills, 2);
  const ingCount = safeNum(totalDailyIngs, 1);
  const ingStr = Math.floor(prod.dailyIngredientStrength || 0);
  const dispMainSkill = formState.mainSkill || spData.main_skill || 'Main Skill';

  const includeHBBonus = !!formState.includeHBBonus;
  const hbDisplayMult = (includeHBBonus && prod.hasHB) ? 1.20 : 1.0;

  // Update HB +20% button state/label so it is obvious whether the candidate has Helping Bonus unlocked
  const hbLblEl = document.getElementById('eval-hb-bonus-label');
  const hbBtnEl = document.getElementById('eval-hb-bonus-toggle');
  if (hbLblEl) {
    hbLblEl.textContent = (includeHBBonus && !prod.hasHB) ? 'HB +20% (No HB)' : 'HB +20%';
  }
  if (hbBtnEl) {
    hbBtnEl.title = prod.hasHB
      ? 'ON: Credits +20% team speed value for this candidate\'s unlocked Helping Bonus (updates Daily Str, Ceiling, Verdict, and How Many More?).'
      : `This candidate does not have Helping Bonus unlocked at Lv.${benchmarkLevel} — add Helping Bonus to apply +20% team speed credit.`;
  }

  const skillIconSrc = getMainSkillIconPath(dispMainSkill) || 'assets/main_skill_seed.png';
  const baseTotalDayStr = Math.floor(prod.totalStrength != null ? prod.totalStrength : (berryStr + ingStr + (prod.dailySkillStrength || 0)));
  const totalDayStr = Math.floor(baseTotalDayStr * hbDisplayMult);
  const skillStr = Math.floor(prod.dailySkillStrength || 0);

  const rawSkillRate = Number(prod.skillRate);
  const rawIngRate = Number(prod.ingRate);
  const skillRateVal = Number.isFinite(rawSkillRate) ? (rawSkillRate > 1 ? rawSkillRate : rawSkillRate * 100) : null;
  const ingRateVal = Number.isFinite(rawIngRate) ? (rawIngRate > 1 ? rawIngRate : rawIngRate * 100) : null;
  const skillRatePct = skillRateVal != null ? `${skillRateVal.toFixed(1)}%` : '';
  const ingRatePct = ingRateVal != null ? `${ingRateVal.toFixed(1)}%` : '';

  const candNick = (formState.nickname || '').trim() || spData.name;
  const showSpecSub = candNick.toLowerCase() !== spData.name.toLowerCase();
  const dexRaw = spData.dex || spData.id || 0;
  const dexFile = dexRaw ? (/^\d+$/.test(String(dexRaw)) ? String(dexRaw).padStart(3, '0') : String(dexRaw)) : '';
  const spriteSrc = dexFile ? `assets/pokemon/${dexFile}.png?v=${SPRITE_CACHE_V}` : `assets/pokemon/${slugify(spData.name)}.png?v=${SPRITE_CACHE_V}`;
  const lvlBadgeHtml = (benchmarkLevel !== curLvl)
    ? `<span class="eval-dash-lvl">Lv. ${curLvl} &rarr; <strong>${benchmarkLevel}</strong></span>`
    : `<span class="eval-dash-lvl">Lv. ${curLvl}</span>`;

  const ingACnt = spData.ingredients?.lvl1?.find(i => i.name === ingA)?.count || spData.ingredients?.lvl1?.[0]?.count || 1;
  const ingBCnt = spData.ingredients?.lvl30?.find(i => i.name === ingB)?.count || spData.ingredients?.lvl30?.[0]?.count || 2;
  const ingCCnt = spData.ingredients?.lvl60?.find(i => i.name === ingC)?.count || spData.ingredients?.lvl60?.[0]?.count || 3;
  const spreadHtml = `
    <div class="ta-ing-sub-chain eval-dash-spread" title="${ingA} (${ingACnt}) / ${ingB} (${ingBCnt}) / ${ingC} (${ingCCnt})">
      <span class="ta-ing-sub-item"><img src="assets/ingredients/${slugify(ingA)}.png" alt="${ingA}" onerror="this.style.display='none'" /><sub>${ingACnt}</sub></span>
      <span class="ta-ing-sub-item ${benchmarkLevel < 30 ? 'locked' : ''}"><img src="assets/ingredients/${slugify(ingB)}.png" alt="${ingB}" onerror="this.style.display='none'" /><sub>${ingBCnt}</sub></span>
      <span class="ta-ing-sub-item ${benchmarkLevel < 60 ? 'locked' : ''}"><img src="assets/ingredients/${slugify(ingC)}.png" alt="${ingC}" onerror="this.style.display='none'" /><sub>${ingCCnt}</sub></span>
    </div>
  `;
  const naturePillHtml = `<span class="ta-nature-pill eval-dash-nature" title="${formState.nature} ${NATURES[formState.nature] || '(Neutral)'}${formState.minted ? ' — Minted (Neutralized)' : ''}">${formState.minted ? `<img src="${MINT_ICON_PATH}" class="eval-mint-mini" alt="Mint" onerror="this.style.display='none'"/>` : ''}${formState.nature || 'Hardy'}</span>`;

  const subBadgesHtml = [10, 25, 50, 70, 80].map(lvl => {
    const sName = formState.subskills?.[lvl];
    if (!sName) return `<span class="eval-dash-sub sub-locked" title="Lv.${lvl}: Empty">--</span>`;
    const unlocked = benchmarkLevel >= lvl;
    const rarity = rarityColors[sName] || 'white';
    const code = EVAL_SUBSKILL_CODES[sName] || sName.slice(0, 3).toUpperCase();
    return `<span class="eval-dash-sub ${unlocked ? `sub-${rarity}` : 'sub-locked'}" title="Lv.${lvl}: ${sName}${unlocked ? '' : ' (Locked)'}">${code}</span>`;
  }).join('');

  const strSum = Math.max(1, berryStr + ingStr + skillStr);
  const ratioBerryPct = Math.round((berryStr / strSum) * 100);
  const ratioIngPct = Math.round((ingStr / strSum) * 100);
  const ratioSkillPct = Math.max(0, 100 - ratioBerryPct - ratioIngPct);

  const skillExtraHtml = skillStr > 0
    ? `<span class="eval-dash-skill-val">+${skillStr.toLocaleString()} Str</span>`
    : (prod.skillYields?.energy > 0
      ? `<span class="eval-dash-skill-val energy">+${Number(prod.skillYields.energy).toFixed(1)} Energy</span>`
      : (prod.skillYields?.ingredients > 0
        ? `<span class="eval-dash-skill-val ing">+${Number(prod.skillYields.ingredients).toFixed(1)} Ing</span>`
        : ''));

  const prodHtml = `
    <div class="eval-dash-table-wrap">
      <div class="eval-dash-thead">
        <div>Species / Build</div>
        <div>Berry</div>
        <div>Ingredients</div>
        <div>Main Skill</div>
        <div class="eval-dash-th-right">Total Strength</div>
      </div>
      <div class="eval-dash-row">
        <div class="eval-dash-col-species">
          <img src="${spriteSrc}" class="eval-dash-sprite" alt="${spData.name}" onerror="this.onerror=null; this.src='assets/pokemon/default.png'">
          <div class="eval-dash-ident">
            <div class="eval-dash-actions">
              <button type="button" class="eval-dash-act edit" onclick="window.openEvalCandidateModal && window.openEvalCandidateModal(false)">Edit</button>
              <span class="eval-dash-sep">|</span>
              <button type="button" class="eval-dash-act swap" onclick="window.openEvalLoadFromBox && window.openEvalLoadFromBox()">Swap</button>
              <span class="eval-dash-sep">|</span>
              <button type="button" class="eval-dash-act save" onclick="window.handleEvalAddToBox && window.handleEvalAddToBox()">+ Add to Box</button>
            </div>
            <div class="eval-dash-name-row">
              <strong class="eval-dash-nick">${candNick}</strong>
              ${showSpecSub ? `<span class="eval-dash-spec">${spData.name}</span>` : ''}
              ${lvlBadgeHtml}
            </div>
            <div class="eval-dash-meta-row">
              ${spreadHtml}
              ${naturePillHtml}
            </div>
            <div class="eval-dash-subs-row">${subBadgesHtml}</div>
          </div>
        </div>

        <div class="eval-dash-col-berry" title="${spData.berry} Berry: ${berryCount}/day (+${berryStr.toLocaleString()} Str)">
          <div class="eval-dash-berry-top">
            <img src="assets/items/${slugify(spData.berry)}berry.png" class="eval-dash-berry-ico" alt="${spData.berry}" onerror="this.onerror=null; this.src='assets/berries/${slugify(spData.berry)}.png'">
            <strong class="eval-dash-metric-num">${berryCount}</strong>
          </div>
          <div class="eval-dash-str-green">+${berryStr.toLocaleString()} Str</div>
        </div>

        <div class="eval-dash-col-ing" title="Daily Ingredients: ${ingCount}/day (+${ingStr.toLocaleString()} Str)${ingRatePct ? ` (Ing Rate: ${ingRatePct})` : ''}">
          <div class="eval-dash-ing-pills">
            ${ingYieldsList.length > 0 ? ingYieldsList.map(ing => `
              <span class="eval-dash-ing-pill" title="${ing.name}: ${ing.amount.toFixed(1)}/d (+${Math.round(ing.strength).toLocaleString()} Str)">
                <img src="assets/ingredients/${slugify(ing.name)}.png" alt="${ing.name}" />
                <strong>${ing.amount.toFixed(1)}</strong>
              </span>
            `).join('') : '<span class="am-strip-muted">--</span>'}
          </div>
          <div class="eval-dash-str-orange">+${ingStr.toLocaleString()}${ingRatePct ? ` <span class="eval-dash-muted">&middot; ${ingRatePct}</span>` : ''}</div>
        </div>

        <div class="eval-dash-col-skill" title="${dispMainSkill} (Lv.${prod.skillLevel || 1}): ${skillCount} procs/day${skillRatePct ? ` (Trigger Rate: ${skillRatePct})` : ''}">
          <div class="eval-dash-skill-hdr">
            <img src="${skillIconSrc}" class="eval-dash-skill-ico" alt="Main Skill" onerror="this.onerror=null; this.src='assets/main_skill_seed.png'">
            <strong class="eval-dash-skill-name">${dispMainSkill}</strong>
            <span class="eval-dash-skill-lvl">(Lv. ${prod.skillLevel || 1})</span>
          </div>
          <div class="eval-dash-skill-sub">
            <strong>${skillCount}</strong> procs${skillRatePct ? ` <span class="eval-dash-muted">&middot; ${skillRatePct}</span>` : ''}
            ${skillExtraHtml ? ` &middot; ${skillExtraHtml}` : ''}
          </div>
        </div>

        <div class="eval-dash-col-total" title="${hbDisplayMult > 1 ? `Total Daily Strength including +20% HB Team Credit (Base: ${baseTotalDayStr.toLocaleString()})` : 'Total Daily Strength'}">
          <div class="eval-dash-total-val">${totalDayStr.toLocaleString()}</div>
          ${hbDisplayMult > 1 ? '<span class="eval-dash-hb-tag">+20% HB</span>' : ''}
          <div class="eval-dash-ratio-bar" title="${ratioBerryPct}% Berry | ${ratioIngPct}% Ing | ${ratioSkillPct}% Skill">
            <span class="ratio-b" style="width:${ratioBerryPct}%;"></span>
            <span class="ratio-i" style="width:${ratioIngPct}%;"></span>
            <span class="ratio-s" style="width:${ratioSkillPct}%;"></span>
          </div>
        </div>
      </div>
    </div>
  `;
  document.getElementById('eval-production-stats').innerHTML = prodHtml;
  const hmmResult = renderHowManyMorePanel(benchmarkLevel);

  // 3. Hybrid / Specialist Detection Tags (Always Visible Inline Row)
  const subNames = subskills.map(s => s.name);
  const tags = detectHybrids(formState.nature, subNames, spData.specialty);
  const tagsEl = document.getElementById('eval-tags-container');
  const tagsRow = document.getElementById('eval-tags-row');
  if (tagsEl) tagsEl.innerHTML = tags.map(t => `<span class="tag ${t.type}">${t.label}</span>`).join('');
  if (tagsRow) tagsRow.style.display = tags.length > 0 ? 'flex' : 'none';

  // 4. Theoretical Species Ceiling & Catch-Driven Verdict (<10 Keep Searching | 10-20 Temp Investment | >20 Settle)
  const evalFocus = formState.focus === "Auto" ? spData.specialty : formState.focus;
  const candidateUnlockedIngs = [];
  if (benchmarkLevel >= 1 && ingA) candidateUnlockedIngs.push(ingA);
  if (benchmarkLevel >= 30 && ingB) candidateUnlockedIngs.push(ingB);
  if (benchmarkLevel >= 60 && ingC) candidateUnlockedIngs.push(ingC);
  const distinctCandidateIngs = Array.from(new Set(candidateUnlockedIngs.filter(Boolean)));
  const ingsToDisplay = distinctCandidateIngs.length > 0 ? distinctCandidateIngs : [ingA || spData.ingredients?.lvl1?.[0]?.name || 'Fancy Apple'];

  const effectiveCeilSeeds = Math.max(formState.skillSeeds || 0, Math.max(0, (prod.skillLevel || 1) - (1 + (formState.evolutions || 0))));
  const ceil = calculateSpeciesCeiling(spData, benchmarkLevel, formState.evolutions, { ingA, ingB, ingC, mainSkill: formState.mainSkill, skillSeeds: effectiveCeilSeeds, sleepHours: formState.sleepHours || 0 }, null, evalEventCfg);

  const v = hmmResult ? determineCatchVerdict(hmmResult, evalFocus) : determineVerdict(prod, ceil, evalFocus, includeHBBonus);
  const verdictContainer = document.getElementById('eval-verdict-container');
  verdictContainer.className = `verdict-banner ${v.cls}`;
  verdictContainer.textContent = v.score + (formState.focus !== "Auto" ? ` (Focus: ${formState.focus})` : "") + (hbDisplayMult > 1 ? ' [HB +20%]' : '');

  const mobVerdictBadge = document.getElementById('eval-mob-verdict-badge');
  if (mobVerdictBadge) {
    const shortVerdict = (v.score || '').split('—')[0].split('(')[0].trim();
    mobVerdictBadge.textContent = shortVerdict ? `• ${shortVerdict}` : '';
    mobVerdictBadge.className = `eval-mob-verdict-badge ${v.cls}`;
  }

  // Candidate metric values (apply identical hbDisplayMult as determineVerdict so bars & verdict always match!)
  const candBerry = (parseFloat(prod.totalBerries) || 0) * hbDisplayMult;
  const candSkill = (parseFloat(prod.expectedSkills) || 0) * hbDisplayMult;

  // Peak metric values
  const peakTotalVal = Math.max(1, Math.floor(ceil.peakTotalStr || Math.max(
    parseFloat(ceil.peakBerry?.totalStrength) || 0,
    parseFloat(ceil.peakSkill?.totalStrength) || 0,
    parseFloat(ceil.peakIng?.totalStrength) || 0
  )));
  const peakBerryVal = parseFloat(ceil.peakBerry?.totalBerries) || 1;
  const peakSkillVal = parseFloat(ceil.peakSkill?.expectedSkills) || 1;

  // Bounded percentages [0, 100]
  const totalStrPct = Math.min(100, Math.max(0, (totalDayStr / peakTotalVal) * 100));
  const bPct = Math.min(100, Math.max(0, (candBerry / peakBerryVal) * 100));
  const sPct = Math.min(100, Math.max(0, (candSkill / peakSkillVal) * 100));

  const getColor = (pct) => {
    if (pct >= 85) return '#16a34a'; // Green (>=85%)
    if (pct >= 70) return '#0284c7'; // Blue (70-84%)
    if (pct >= 50) return '#d97706'; // Yellow/Amber (50-69%)
    return '#dc2626'; // Red (<50%)
  };

  const getGradient = (pct) => {
    if (pct >= 85) return 'linear-gradient(90deg, #10b981, #059669)';
    if (pct >= 70) return 'linear-gradient(90deg, #38bdf8, #0284c7)';
    if (pct >= 50) return 'linear-gradient(90deg, #fbbf24, #d97706)';
    return 'linear-gradient(90deg, #f87171, #dc2626)';
  };

  // Build per-ingredient ceiling HTML blocks (including deterministic draw skill yields)
  let ingCeilingsHtml = '';
  const candIngYields = { ...(prod.ingYields || {}) };
  if (Array.isArray(prod.skillYields)) {
    prod.skillYields.forEach(sy => {
      if (sy && sy.isDrawSkill && Array.isArray(sy.drawPool) && Number.isFinite(sy.drawShare)) {
        sy.drawPool.forEach(pIng => {
          candIngYields[pIng] = (candIngYields[pIng] || 0) + sy.drawShare;
        });
      }
    });
  }
  const allCeilIngs = Array.from(new Set([...ingsToDisplay, ...Object.keys(ceil.perIngredientCeilings || {})]));

  allCeilIngs.forEach(ingName => {
    const candYield = (candIngYields[ingName] || 0) * hbDisplayMult;
    const peakYield = ceil.perIngredientCeilings?.[ingName]?.peakDaily || 1;
    const itemPct = Math.min(100, Math.max(0, (candYield / peakYield) * 100));
    const color = getColor(itemPct);
    const grad = getGradient(itemPct);

    ingCeilingsHtml += `
      <div class="eval-ceil-row eval-ceil-row-labeled" title="${ingName}: ${candYield.toFixed(1)} / ${peakYield.toFixed(1)} per day (${itemPct.toFixed(1)}% of Species Max)">
        <div class="eval-ceil-lbl-col">
          <img src="assets/ingredients/${slugify(ingName)}.png" class="eval-ceil-ico" alt="${ingName}" onerror="this.style.display='none'">
          <span class="eval-ceil-name">${ingName}</span>
        </div>
        <span class="eval-ceil-nums"><strong>${candYield.toFixed(1)}</strong><span> / ${peakYield.toFixed(1)}</span></span>
        <div class="eval-ceil-bar-track"><div class="eval-ceil-bar-fill" style="width:${itemPct.toFixed(1)}%; background:${grad};"></div></div>
        <span class="eval-ceil-pct-pill" style="color:${color}; border-color:${color}44; background:${color}14;">${itemPct.toFixed(0)}%</span>
      </div>
    `;
  });

  document.getElementById('eval-ceiling-stats').innerHTML = `
    <div class="eval-ceil-list">
      <div class="eval-ceil-row eval-ceil-row-labeled" title="Total Daily Strength: ${totalDayStr.toLocaleString()} / ${peakTotalVal.toLocaleString()} (${totalStrPct.toFixed(1)}% of Species Max)">
        <div class="eval-ceil-lbl-col">
          <img src="assets/icons/Sleep_Strength_Icon_S.png" class="eval-ceil-ico" alt="Total Strength" onerror="this.style.display='none'">
          <span class="eval-ceil-name">Total Str</span>
        </div>
        <span class="eval-ceil-nums"><strong>${totalDayStr.toLocaleString()}</strong><span> / ${peakTotalVal.toLocaleString()}</span></span>
        <div class="eval-ceil-bar-track"><div class="eval-ceil-bar-fill" style="width:${totalStrPct.toFixed(1)}%; background:${getGradient(totalStrPct)};"></div></div>
        <span class="eval-ceil-pct-pill" style="color:${getColor(totalStrPct)}; border-color:${getColor(totalStrPct)}44; background:${getColor(totalStrPct)}14;">${totalStrPct.toFixed(0)}%</span>
      </div>
      <div class="eval-ceil-row eval-ceil-row-labeled" title="${spData.berry} Berry: ${candBerry.toFixed(1)} / ${peakBerryVal.toFixed(1)} per day (${bPct.toFixed(1)}% of Species Max)">
        <div class="eval-ceil-lbl-col">
          <img src="assets/items/${slugify(spData.berry)}berry.png" class="eval-ceil-ico" alt="${spData.berry}" onerror="this.onerror=null; this.src='assets/items/sitrusberry.png'">
          <span class="eval-ceil-name">Berries/d</span>
        </div>
        <span class="eval-ceil-nums"><strong>${candBerry.toFixed(1)}</strong><span> / ${peakBerryVal.toFixed(1)}</span></span>
        <div class="eval-ceil-bar-track"><div class="eval-ceil-bar-fill" style="width:${bPct.toFixed(1)}%; background:${getGradient(bPct)};"></div></div>
        <span class="eval-ceil-pct-pill" style="color:${getColor(bPct)}; border-color:${getColor(bPct)}44; background:${getColor(bPct)}14;">${bPct.toFixed(0)}%</span>
      </div>
      ${ingCeilingsHtml}
      <div class="eval-ceil-row eval-ceil-row-labeled" title="${dispMainSkill}: ${candSkill.toFixed(2)} / ${peakSkillVal.toFixed(2)} procs/day (${sPct.toFixed(1)}% of Species Max)">
        <div class="eval-ceil-lbl-col">
          <img src="${skillIconSrc}" class="eval-ceil-ico" alt="Skill" onerror="this.onerror=null; this.src='assets/main_skill_seed.png'">
          <span class="eval-ceil-name">Procs/d</span>
        </div>
        <span class="eval-ceil-nums"><strong>${candSkill.toFixed(2)}</strong><span> / ${peakSkillVal.toFixed(2)}</span></span>
        <div class="eval-ceil-bar-track"><div class="eval-ceil-bar-fill" style="width:${sPct.toFixed(1)}%; background:${getGradient(sPct)};"></div></div>
        <span class="eval-ceil-pct-pill" style="color:${getColor(sPct)}; border-color:${getColor(sPct)}44; background:${getColor(sPct)}14;">${sPct.toFixed(0)}%</span>
      </div>
    </div>
  `;

  // 5. Box Benchmarking (Enriched Rows + Explicit Benchmark Level Header Badge)
  const benchBadge = document.getElementById('eval-bench-lvl-badge');
  if (benchBadge) {
    const isCur = benchToggle === 'Current' || benchToggle === 'C';
    benchBadge.textContent = isCur
      ? `Box Simulated at Lv.${benchmarkLevel} (Current)`
      : `Box Simulated at Lv.${benchmarkLevel}`;
    benchBadge.title = `Every comparable Pokémon in your Box is simulated apples-to-apples at Lv.${benchmarkLevel} (matching your active Benchmark level).`;
  }

  const benches = generateBoxBenchmarks(prod, spData, benchmarkLevel, evalFocus, evalEventCfg, formState.sourceBoxId);
  if (benches.length === 0) {
    document.getElementById('eval-benchmarks').innerHTML = '<div style="color:#64748b; font-size:0.78rem; padding:4px 0;">No comparable Pokémon in active box.</div>';
  } else {
    document.getElementById('eval-benchmarks').innerHTML = `<div class="eval-bench-list">${benches.map(b => {
      const dec = b.unit === 'procs' ? 2 : 1;
      const unitLbl = b.unit === 'procs' ? 'procs/d' : '/d';
      const catName = b.shortLabel || b.label || '';
      const diffFormatted = b.diff >= 0 ? `+${b.diff.toFixed(dec)}` : `${b.diff.toFixed(dec)}`;
      const pctFormatted = `${b.pctOfLeader.toFixed(0)}%`;
      const isBestInBox = b.rank === 1 || b.diff >= -1e-4;
      const isNewLeader = b.diff > 1e-4;
      const deltaCls = isBestInBox ? 'ahead' : 'behind';
      const isSeedIcon = b.unit === 'procs' || String(b.icon || '').includes('main_skill_seed');
      const icoCls = `eval-bench-cat-ico${isSeedIcon ? ' is-skill-seed' : ''}`;

      if (!b.leader) {
        return `
          <div class="eval-bench-row is-first is-best-in-box" title="${b.label}: Best in Box at Lv.${benchmarkLevel}">
            <div class="eval-bench-cat">
              <img src="${b.icon}" class="${icoCls}" alt="${catName}" onerror="this.style.display='none'">
              <span class="eval-bench-cat-name">${catName}</span>
            </div>
            <span class="eval-bench-rank ahead">#1/1</span>
            <span class="eval-bench-vals"><strong>${b.candidateVal.toFixed(dec)}</strong>${unitLbl}</span>
            <span class="eval-bench-delta ahead eval-bench-best-badge">${renderIcon('star', { size: 11, className: 'w-3 h-3 icon-amber' })} Best in Box</span>
          </div>
        `;
      }

      const ldrLvlTxt = (b.leader.simLevel && b.leader.level && b.leader.level !== b.leader.simLevel)
        ? `Lv.${b.leader.level}→${b.leader.simLevel}`
        : `Lv.${b.leader.simLevel || b.leader.level || benchmarkLevel}`;
      const ldrNatTxt = b.leader.nature ? (b.leader.minted ? `${b.leader.nature} (Mint)` : b.leader.nature) : '';
      const deltaTextHtml = isBestInBox
        ? `<span class="eval-bench-best-badge">${renderIcon('star', { size: 11, className: 'w-3 h-3 icon-amber' })} Best in Box${isNewLeader ? ` (${diffFormatted})` : ''}</span>`
        : `${diffFormatted} (${pctFormatted})`;

      return `
        <div class="eval-bench-row eval-bench-row-rich ${isBestInBox ? 'is-best-in-box' : ''}" title="${b.label} (Simulated at Lv.${benchmarkLevel}) — Next Best in Box: ${b.leader.nickname} (${ldrLvlTxt}, ${ldrNatTxt}, ${b.leader.val.toFixed(dec)} ${b.unit}/d) vs Candidate: ${b.candidateVal.toFixed(dec)} ${b.unit}/d (${diffFormatted}, ${pctFormatted})">
          <div class="eval-bench-cat">
            <img src="${b.icon}" class="${icoCls}" alt="${catName}" onerror="this.style.display='none'">
            <span class="eval-bench-cat-name">${catName}</span>
          </div>
          <span class="eval-bench-rank ${isBestInBox ? 'ahead' : ''}">#${b.rank}/${b.totalProducers}</span>
          <div class="eval-bench-leader">
            <img src="${b.leader.sprite}" class="eval-bench-sprite" alt="${b.leader.nickname}" onerror="this.onerror=null; this.src='assets/pokemon/default.png'">
            <div class="eval-bench-ldr-col">
              <span class="eval-bench-lname">${b.leader.nickname}</span>
              <span class="eval-bench-lmeta">${ldrLvlTxt}${ldrNatTxt ? ` &middot; ${ldrNatTxt}` : ''}</span>
            </div>
          </div>
          <div class="eval-bench-cmp">
            <span class="eval-bench-lval" title="${isBestInBox ? 'Next Best in Box' : 'Box Leader'} at Lv.${benchmarkLevel}">${b.leader.val.toFixed(dec)}</span>
            <span class="eval-bench-vs">vs</span>
            <strong class="eval-bench-cval" title="Your Candidate at Lv.${benchmarkLevel}">${b.candidateVal.toFixed(dec)}</strong>
          </div>
          <span class="eval-bench-delta ${deltaCls}">${deltaTextHtml}</span>
        </div>
      `;
    }).join('')}</div>`;
  }
}

function updateLiveBanner(sim, stats) {
  // Berries
  const berryEl = document.getElementById('eval-live-berries');
  if (berryEl) berryEl.textContent = Number(sim.totalBerries || 0).toFixed(1);

  const berryIcon = document.getElementById('eval-live-berry-icon');
  if (berryIcon) berryIcon.src = `assets/items/${slugify(stats.berry)}berry.png`;

  const berryName = document.getElementById('eval-live-berry-name');
  if (berryName) berryName.textContent = stats.berry || 'Berry';

  const berryStr = document.getElementById('eval-live-berry-str');
  if (berryStr) berryStr.textContent = `+${Math.floor(sim.dailyBerryStrength || 0).toLocaleString()}`;

  // Main Skill
  const skillEl = document.getElementById('eval-live-skills');
  if (skillEl) skillEl.textContent = Number(sim.expectedSkills || 0).toFixed(2);

  const skillName = document.getElementById('eval-live-skill-name');
  if (skillName) {
    const boostTag = sim.rawSkillLevelBoost > 0 ? ` <span class="skill-boost-pill">+${sim.rawSkillLevelBoost}</span>` : '';
    const dispSkill = formState.mainSkill || stats.main_skill || 'Main Skill';
    skillName.innerHTML = `${dispSkill} <span style="color:#0ea5e9;font-size:0.75rem;">(Lv. ${sim.skillLevel || 1})</span>${boostTag}`;
  }

  const skillRate = document.getElementById('eval-live-skill-rate');
  if (skillRate) {
    const trigTag = sim.skillTriggerMult > 1.0 ? ` (${sim.skillTriggerMult}x)` : '';
    skillRate.textContent = `Rate: ${Number((sim.skillRate || 0) * 100).toFixed(1)}%${trigTag}`;
  }

  // Ingredients
  const ingMap = {};
  (sim.slotYields || []).forEach(sy => {
    if (!sy) return;
    if (!ingMap[sy.name]) ingMap[sy.name] = { count: 0 };
    ingMap[sy.name].count += sy.amount;
  });

  let ingHTML = '';
  Object.entries(ingMap).forEach(([name, data]) => {
    ingHTML += `<div style="display:flex;align-items:center;gap:4px;background:#475569;padding:2px 6px;border-radius:4px;">
      <img src="assets/ingredients/${slugify(name)}.png" style="width:16px;">
      <strong style="color:white;font-size:0.75rem;">${data.count.toFixed(1)}</strong>
    </div>`;
  });
  const liveIngs = document.getElementById('eval-live-ings');
  if (liveIngs) liveIngs.innerHTML = ingHTML || '<span style="color:#94a3b8;">--</span>';

  const liveIngStr = document.getElementById('eval-live-ing-str');
  if (liveIngStr) liveIngStr.textContent = `+${Math.floor(sim.dailyIngredientStrength || 0).toLocaleString()}`;

  const liveIngRate = document.getElementById('eval-live-ing-rate');
  if (liveIngRate) liveIngRate.textContent = `Rate: ${Number(sim.ingRate || 0).toFixed(1)}%`;

  // Total Strength (includes HB Team Aura when active)
  const liveStr = document.getElementById('eval-live-str');
  if (liveStr) {
    const total = Math.floor(sim.totalStrength != null ? sim.totalStrength : ((sim.dailyBerryStrength || 0) + (sim.dailyIngredientStrength || 0) + (sim.dailySkillStrength || 0)));
    liveStr.textContent = total.toLocaleString();
  }
}

function handleAddToBox() {
  if (!formState.species) return;
  const stats = getPokemonStats(formState.species);
  if (!stats) return;

  const nick = document.getElementById('eval-nickname')?.value.trim() || formState.species;
  const level = parseInt(document.getElementById('eval-level')?.value) || formState.level || 30;

  const subskills = [];
  Object.entries(formState.subskills).forEach(([lvl, name]) => {
    if (name) subskills.push({ level: parseInt(lvl), name });
  });

  const mon = {
    "id": 'mon_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
    "Pokemon": formState.species,
    "Nickname": nick,
    "Level": level,
    "Nature": formState.nature,
    "Mint": !!formState.minted,
    "Evolutions": formState.evolutions,
    "Skill Seeds": formState.skillSeeds,
    "Sleep Hours": formState.sleepHours || 0,
    "Ingredient A": formState.ingredients[1],
    "Ingredient B": formState.ingredients[30] || formState.ingredients[1],
    "Ingredient C": formState.ingredients[60] || formState.ingredients[1],
    "Subskills": JSON.stringify(subskills),
    "Main Skill": formState.mainSkill || stats.main_skill,
    "Specialty": stats.specialty,
    "Status": "Current",
    "National Dex #": stats.dex
  };

  globalData.push(mon);
  saveRoster();
  renderApp();
  renderEvaluatorTab();

  if (typeof window !== 'undefined' && typeof window.showAppToast === 'function') {
    window.showAppToast(`Added ${nick} to your box!`, 'success');
  } else {
    alert(`Added ${nick} to your box!`);
  }
}


export function setEvaluatorCandidate(candidate) {
  if (!candidate) return;
  const spName = candidate.species || candidate.speciesId || candidate.name || candidate.Pokemon;
  const stats = getPokemonStats(spName);
  if (!stats) {
    wipeEvaluatorReport("Please select a valid candidate Pokémon.");
    return;
  }

  formState.species = stats.name;
  formState.sourceBoxId = candidate.id || null;
  formState.nickname = candidate.nickname || candidate.Nickname || '';
  formState.level = Math.max(1, Math.min(100, parseInt(candidate.level || candidate.Level) || 10));
  formState.nature = candidate.nature || candidate.Nature || 'Hardy';
  formState.minted = isMonMinted(candidate);
  formState.evolutions = parseInt(candidate.priorEvolutions ?? candidate.evolutions ?? candidate.Evolutions) || 0;
  formState.skillSeeds = parseInt(candidate.skillSeeds ?? candidate['Skill Seeds']) || 0;
  formState.sleepHours = Math.max(0, parseInt(candidate.sleepHours ?? candidate['Sleep Hours'] ?? candidate['Sleep Time']) || 0);

  // Subskills
  formState.subskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
  const rawSubs = candidate.subskills || candidate.Subskills || [];
  let parsedSubs = [];
  if (typeof rawSubs === 'string') {
    try { parsedSubs = JSON.parse(rawSubs); } catch (e) { parsedSubs = []; }
  } else if (Array.isArray(rawSubs)) {
    parsedSubs = rawSubs;
  } else if (typeof rawSubs === 'object') {
    Object.entries(rawSubs).forEach(([lvl, name]) => {
      let numLvl = parseInt(lvl);
      if (numLvl === 75) numLvl = 70;
      if (numLvl === 100) numLvl = 80;
      if (formState.subskills.hasOwnProperty(numLvl)) {
        formState.subskills[numLvl] = name;
      }
    });
  }

  if (Array.isArray(parsedSubs)) {
    parsedSubs.forEach((sk, idx) => {
      if (typeof sk === 'object' && sk) {
        let lvl = parseInt(sk.level || sk.lvl);
        if (lvl === 75) lvl = 70;
        if (lvl === 100) lvl = 80;
        if (formState.subskills.hasOwnProperty(lvl)) {
          formState.subskills[lvl] = sk.name;
        }
      } else if (typeof sk === 'string') {
        const slots = [10, 25, 50, 70, 80];
        if (slots[idx]) formState.subskills[slots[idx]] = sk;
      }
    });
  }

  // Check numbered subskill fields (e.g. Subskill 1, Subskill 2...)
  const slotMapping = [
    { lvl: 10, keys: ['Subskill 1', 'subskill1', 'subskill10', 'sub10'] },
    { lvl: 25, keys: ['Subskill 2', 'subskill2', 'subskill25', 'sub25'] },
    { lvl: 50, keys: ['Subskill 3', 'subskill3', 'subskill50', 'sub50'] },
    { lvl: 70, keys: ['Subskill 4', 'subskill4', 'subskill70', 'sub70'] },
    { lvl: 80, keys: ['Subskill 5', 'subskill5', 'subskill80', 'sub80'] }
  ];
  slotMapping.forEach(({ lvl, keys }) => {
    for (let k of keys) {
      if (candidate[k]) {
        formState.subskills[lvl] = candidate[k];
        break;
      }
    }
  });

  // Ingredients
  const ingA = candidate.ingA || candidate.ingredientA || candidate['Ingredient A'] || candidate.ingredients?.[1] || candidate.ingredients?.[0] || stats.ingredients?.lvl1?.[0]?.name;
  const ingB = candidate.ingB || candidate.ingredientB || candidate['Ingredient B'] || candidate.ingredients?.[30] || candidate.ingredients?.[1] || stats.ingredients?.lvl30?.[0]?.name;
  const ingC = candidate.ingC || candidate.ingredientC || candidate['Ingredient C'] || candidate.ingredients?.[60] || candidate.ingredients?.[2] || stats.ingredients?.lvl60?.[0]?.name;
  formState.ingredients = { 1: ingA, 30: ingB, 60: ingC };

  if (candidate.mainSkill || candidate.customSkill) {
    formState.mainSkill = candidate.mainSkill || candidate.customSkill;
  }
  if (candidate.focus || candidate.evaluationFocus) {
    formState.focus = candidate.focus || candidate.evaluationFocus;
  }

  // Update DOM inputs
  const spInput = document.getElementById('eval-species-input');
  if (spInput) spInput.value = stats.name;
  const spTrigName = document.getElementById('eval-species-trigger-name');
  if (spTrigName) {
    spTrigName.textContent = stats.name;
    spTrigName.classList.remove('am-species-trigger-placeholder');
  }

  const lvlInput = document.getElementById('eval-level');
  if (lvlInput) lvlInput.value = formState.level;

  const nickInput = document.getElementById('eval-nickname');
  if (nickInput) nickInput.value = formState.nickname;

  const sleepInput = document.getElementById('eval-sleep-hours');
  if (sleepInput) sleepInput.value = formState.sleepHours || 0;

  updateEvalNatureUI();

  if (candidate.benchmarkLevel) {
    document.querySelectorAll('#eval-benchmark-toggles .toggle-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.val === String(candidate.benchmarkLevel));
    });
  }

  if (formState.focus) {
    document.querySelectorAll('#eval-focus-toggles .toggle-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.val === formState.focus);
    });
  }

  renderSubskillPool();
  selectSpecies(stats.name, true);
}

if (typeof window !== 'undefined') {
  window.formState = formState;
  window.renderEvaluatorTab = renderEvaluatorTab;
  window.selectSpecies = selectSpecies;
  window.setEvaluatorCandidate = setEvaluatorCandidate;
  window.loadCandidatePokemon = setEvaluatorCandidate;
  window.loadCandidateIntoEvaluator = setEvaluatorCandidate;
  window.isValidCandidate = isValidCandidate;
  window.wipeEvaluatorReport = wipeEvaluatorReport;
}
