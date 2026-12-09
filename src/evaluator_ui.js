import { calculateSpeciesCeiling, detectHybrids, determineVerdict, generateBoxBenchmarks } from './evaluator.js?v=155';
import { calcProduction, INGREDIENT_BASE_STRENGTH } from './calculator.js?v=155';
import { saveRoster, globalData, EVOLUTION_FAMILY_MAP, getActiveFavoriteBerries, currentAreaBonus, isMaxSkillInvestment, activeMealIngredients, getExpertSettings } from './state.js?v=155';
import { renderApp } from './ui.js?v=155';
import { POKEMON_BASE_STATS, getPokemonStats, MEW_VERSATILE_SKILLS } from './pokemonData.js?v=155';
import { slugify, getVal, SPRITE_CACHE_V } from './excelParser.js?v=155';
import { getEffectiveEventConfigForTab, resolveEffectiveBerriesAndExpert } from './eventPlanner.js?v=155';
import { renderIcon } from './icons.js?v=155';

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
  subskills: { 10: null, 25: null, 50: null, 70: null, 80: null },
  ingredients: { 1: null, 30: null, 60: null },
  evolutions: 0,
  skillSeeds: 0,
  focus: "Auto",
  includeHBBonus: false, // Default OFF (recommended): prevents HB +20% verdict inflation
  activeSubslot: null // Track currently focused slot for direct badge assignment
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

  const mobBadge = document.getElementById('eval-mob-verdict-badge');
  if (mobBadge) {
    mobBadge.className = 'eval-mob-verdict-badge';
    mobBadge.textContent = '';
  }

  resetLiveBanner();
}

export function initEvaluatorForm() {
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

function setupNaturePicker() {
  const nGrid = document.getElementById('eval-nature-grid');
  if (!nGrid) return;
  nGrid.innerHTML = '';

  const natureCategories = {
    "Speed Up (+Spd)": ["Adamant", "Lonely", "Brave", "Naughty"],
    "Energy Up (+Eng)": ["Bold", "Relaxed", "Impish", "Lax"],
    "EXP Up (+EXP)": ["Timid", "Hasty", "Jolly", "Naive"],
    "Ingredient Up (+Ing)": ["Modest", "Mild", "Quiet", "Rash"],
    "Skill Up (+Skill)": ["Calm", "Gentle", "Sassy", "Careful"],
    "Neutral": ["Hardy", "Docile", "Serious", "Bashful", "Quirky"]
  };

  Object.entries(natureCategories).forEach(([cat, names]) => {
    const catDiv = document.createElement('div');
    catDiv.style.marginBottom = '6px';
    catDiv.innerHTML = `<div style="font-size:0.7rem; font-weight:bold; color:#64748b; margin-bottom:4px;">${cat}</div>`;

    const grid = document.createElement('div');
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
    grid.style.gap = '6px';

    names.forEach(n => {
      const eff = NATURES[n];
      const chip = document.createElement('div');
      chip.className = 'nature-chip';
      if (n === formState.nature) chip.classList.add('active');
      chip.innerHTML = `<strong>${n}</strong>${eff ? `<br><span style="font-size:0.6rem;">${eff}</span>` : ''}`;
      chip.addEventListener('click', () => {
        nGrid.querySelectorAll('.nature-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        formState.nature = n;
        document.getElementById('eval-nature-label').innerHTML = `<strong>${n}</strong> ${eff}`;
        nGrid.style.display = 'none';
        renderEvaluatorTab();
      });
      grid.appendChild(chip);
    });
    catDiv.appendChild(grid);
    nGrid.appendChild(catDiv);
  });

  const toggle = document.getElementById('eval-nature-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      nGrid.style.display = nGrid.style.display === 'none' ? 'flex' : 'none';
    });
  }
}

function setupSpeciesAutocomplete() {
  const spInput = document.getElementById('eval-species-input');
  const dropdown = document.getElementById('eval-species-autocomplete');
  if (!spInput || !dropdown) return;

  spInput.addEventListener('input', () => {
    const rawVal = spInput.value.trim();
    const val = rawVal.toLowerCase();
    dropdown.innerHTML = '';
    if (!rawVal) {
      dropdown.style.display = 'none';
      formState.species = '';
      wipeEvaluatorReport("Please select a valid candidate Pokémon.");
      return;
    }

    // Try resolving directly via getPokemonStats (handles name, base name, dex ID, and alias)
    const exactOrResolved = getPokemonStats(rawVal);
    if (exactOrResolved && (exactOrResolved.name.toLowerCase() === val || (exactOrResolved.dex && String(exactOrResolved.dex) === rawVal) || (exactOrResolved.id && String(exactOrResolved.id) === rawVal))) {
      selectSpecies(exactOrResolved.name);
    }

    const matches = Object.values(POKEMON_BASE_STATS).filter(p => {
      if (p.name && p.name.toLowerCase().includes(val)) return true;
      if (p.species && p.species.toLowerCase().includes(val)) return true;
      if (p.dex && String(p.dex).toLowerCase().includes(val)) return true;
      if (p.id && String(p.id).toLowerCase().includes(val)) return true;
      return false;
    });

    if (matches.length > 0) {
      dropdown.style.display = 'block';
      matches.slice(0, 10).forEach(m => {
        const div = document.createElement('div');
        div.style.padding = '8px';
        div.style.cursor = 'pointer';
        div.textContent = m.name;
        div.addEventListener('click', () => {
          spInput.value = m.name;
          dropdown.style.display = 'none';
          selectSpecies(m.name);
        });
        div.addEventListener('mouseover', () => div.style.background = '#f1f5f9');
        div.addEventListener('mouseout', () => div.style.background = 'white');
        dropdown.appendChild(div);
      });
    } else {
      dropdown.style.display = 'none';
      if (!exactOrResolved) {
        wipeEvaluatorReport("Please select a valid candidate Pokémon.");
      }
    }
  });

  spInput.addEventListener('change', () => {
    const rawVal = spInput.value.trim();
    if (rawVal) {
      const stats = getPokemonStats(rawVal);
      if (stats) {
        selectSpecies(stats.name);
      } else {
        wipeEvaluatorReport("Please select a valid candidate Pokémon.");
      }
    } else {
      wipeEvaluatorReport("Please select a valid candidate Pokémon.");
    }
  });

  spInput.addEventListener('blur', () => {
    const rawVal = spInput.value.trim();
    if (rawVal) {
      const stats = getPokemonStats(rawVal);
      if (stats && formState.species !== stats.name) {
        selectSpecies(stats.name);
      }
    }
  });

  document.addEventListener('click', (e) => {
    if (e.target !== spInput) {
      dropdown.style.display = 'none';
    }
  });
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

  // Sprite
  const dex = String(stats.dex || stats.id || '').padStart(3, '0');
  const spriteUrl = (dex ? `assets/pokemon/${dex}.png` : `assets/pokemon/${slugify(stats.name)}.png`) + `?v=${SPRITE_CACHE_V}`;
  const spriteEl = document.getElementById('eval-mon-sprite');
  if (spriteEl) {
    spriteEl.src = spriteUrl;
    spriteEl.onerror = function() { this.onerror = null; this.src = 'assets/pokemon/default.png'; };
    spriteEl.style.display = 'block';
  }

  // Evolutions stepper bounds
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

  document.querySelectorAll('#eval-evos-grid .evo-btn').forEach(b => {
    const val = parseInt(b.dataset.val) || 0;
    if (val <= maxEvos) {
      b.style.display = 'inline-block';
    } else {
      b.style.display = 'none';
      if (b.classList.contains('active')) {
        b.classList.remove('active');
      }
    }
  });

  const chosenEvos = preserveEvos ? Math.min(maxEvos, Math.max(0, formState.evolutions || 0)) : basePriorEvos;
  document.querySelectorAll('#eval-evos-grid .evo-btn').forEach(b => b.classList.remove('active'));
  const targetBtn = document.querySelector(`#eval-evos-grid .evo-btn[data-val="${chosenEvos}"]`) || document.querySelector('#eval-evos-grid .evo-btn[data-val="0"]');
  if (targetBtn) {
    targetBtn.classList.add('active');
    formState.evolutions = chosenEvos;
  }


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
      renderEvaluatorTab();
    });
  });
}

function setupSkillSeedSteppers() {
  document.querySelectorAll('#eval-seeds-grid .seed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#eval-seeds-grid .seed-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      formState.skillSeeds = parseInt(btn.dataset.val) || 0;
      renderEvaluatorTab();
    });
  });
}

function setupSlotBadges() {
  document.querySelectorAll('#eval-assigned-slots .eval-slot-badge').forEach(badge => {
    badge.addEventListener('click', () => {
      const lvl = parseInt(badge.dataset.lvl);
      if (formState.activeSubslot === lvl) {
        // Toggle unselect active slot
        formState.activeSubslot = null;
        badge.classList.remove('active-slot');
      } else {
        document.querySelectorAll('#eval-assigned-slots .eval-slot-badge').forEach(b => b.classList.remove('active-slot'));
        formState.activeSubslot = lvl;
        badge.classList.add('active-slot');
      }
    });
  });

  const clearBtn = document.getElementById('eval-clear-subskills-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      formState.subskills = { 10: null, 25: null, 50: null, 70: null, 80: null };
      formState.activeSubslot = null;
      document.querySelectorAll('#eval-assigned-slots .eval-slot-badge').forEach(b => b.classList.remove('active-slot'));
      renderSubskillPool();
      renderEvaluatorTab();
    });
  }
}

function updateSlotBadgesUI() {
  const levels = [10, 25, 50, 70, 80];
  levels.forEach(lvl => {
    const badge = document.querySelector(`#eval-assigned-slots .eval-slot-badge[data-lvl="${lvl}"]`);
    if (!badge) return;
    const txt = badge.querySelector('.slot-text');
    const skill = formState.subskills[lvl];
    if (skill) {
      txt.textContent = skill;
      const color = rarityColors[skill];
      const rStyle = rarityStyles[color] || rarityStyles.white;
      badge.style.background = rStyle.bg;
      badge.style.borderColor = rStyle.border;
      txt.style.color = rStyle.text;
    } else {
      txt.textContent = '--';
      badge.style.background = '#f1f5f9';
      badge.style.borderColor = '#cbd5e1';
      txt.style.color = '#64748b';
    }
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
    groupDiv.style.marginBottom = '6px';
    groupDiv.innerHTML = `<div style="font-size:0.7rem; font-weight:bold; color:#64748b; margin-bottom:4px; text-transform:uppercase;">${groupName}</div>`;

    const chipContainer = document.createElement('div');
    chipContainer.style.display = 'flex';
    chipContainer.style.flexWrap = 'wrap';
    chipContainer.style.gap = '8px';

    skills.forEach(skill => {
      const chip = document.createElement('div');
      chip.style.borderRadius = '12px';
      chip.style.fontSize = '0.75rem';
      chip.style.fontWeight = 'bold';
      chip.style.cursor = 'pointer';
      chip.style.transition = 'all 0.15s ease';

      const rStyle = rarityStyles[rarityColors[skill]] || rarityStyles.white;
      const usedLvl = usedMap[skill];

      if (usedLvl) {
        chip.className = 'subskill-pill-assigned';
        chip.style.background = rStyle.bg;
        chip.style.border = `1px solid ${rStyle.border}`;
        chip.style.color = rStyle.text;
        chip.style.boxShadow = '0 0 0 2px #2563eb';
        chip.innerHTML = `<span class="subskill-level-badge">Lv. ${usedLvl}</span><span>${skill}</span>`;
      } else {
        chip.className = '';
        chip.style.display = 'inline-flex';
        chip.style.alignItems = 'center';
        chip.style.gap = '6px';
        chip.style.padding = '4px 8px';
        chip.style.background = rStyle.bg;
        chip.style.border = `1px solid ${rStyle.border}`;
        chip.style.color = rStyle.text;
        chip.textContent = skill;
      }

      chip.addEventListener('click', () => {
        if (usedLvl) {
          // Unassign if already used
          formState.subskills[usedLvl] = null;
        } else if (formState.activeSubslot) {
          // Assign directly to active slot
          formState.subskills[formState.activeSubslot] = skill;
          formState.activeSubslot = null;
          document.querySelectorAll('#eval-assigned-slots .eval-slot-badge').forEach(b => b.classList.remove('active-slot'));
        } else {
          // Assign to next available level slot
          const levels = [10, 25, 50, 70, 80];
          for (let l of levels) {
            if (!formState.subskills[l]) {
              formState.subskills[l] = skill;
              break;
            }
          }
        }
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
      renderEvaluatorTab();
    };
    lvlInput.addEventListener('input', handleLvl);
    lvlInput.addEventListener('change', handleLvl);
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
  const benchmarkLevel = (benchToggle === 'Current' || benchToggle === 'C') ? curLvl : Math.max(curLvl, parseInt(benchToggle) || curLvl);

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

  const evalEventCfg = getEffectiveEventConfigForTab('evaluator');
  const resolvedEnv = resolveEffectiveBerriesAndExpert(getActiveFavoriteBerries(), getExpertSettings(), evalEventCfg);

  // Run calculation with active game settings
  const prod = calcProduction(
    spData.name,
    benchmarkLevel,
    formState.nature,
    subskills,
    ingB,
    ingC,
    formState.evolutions,
    formState.skillSeeds,
    resolvedEnv.favBerries,
    currentAreaBonus,
    isMaxSkillInvestment,
    activeMealIngredients,
    resolvedEnv.expertSettings,
    evalEventCfg,
    formState.mainSkill || null,
    ingA || null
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
    const mealData = activeMealIngredients[name];
    const areaBonusMult = 1 + ((currentAreaBonus || 0) / 100);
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

  const prodHtml = `
    <div style="display:flex; flex-direction:column; gap:8px;">
      <!-- Berry Row -->
      <div style="display:flex; align-items:center; gap:8px;">
        <img src="assets/items/${slugify(spData.berry)}berry.png" alt="${spData.berry}" style="width:22px; height:22px; object-fit:contain;" onerror="this.onerror=null; this.src='assets/items/sitrusberry.png'">
        <span style="font-size:0.92rem; color:#1e293b;">
          <strong>Berry:</strong> ${berryCount} berries/day (+${berryStr.toLocaleString()} Str)
        </span>
      </div>

      <!-- Skill Row -->
      <div style="display:flex; align-items:center; gap:8px;">
        <img src="assets/main_skill_seed.png" alt="Skill" style="width:22px; height:22px; object-fit:contain;" onerror="this.style.display='none'">
        <span style="font-size:0.92rem; color:#1e293b;">
          <strong>Skills:</strong> ${skillCount} procs/day <span style="color:#64748b; font-size:0.82rem;">(${dispMainSkill})</span>
        </span>
      </div>

      <!-- Ingredients Row Header & Itemized List -->
      <div>
        <div style="display:flex; align-items:center; gap:8px;">
          <img src="assets/ingredients/${slugify(ingYieldsList[0]?.name || 'fancyapple')}.png" alt="Ingredients" style="width:22px; height:22px; object-fit:contain;" onerror="this.style.display='none'">
          <span style="font-size:0.92rem; color:#1e293b;">
            <strong>Ingredients:</strong> ${ingCount} ings/day (+${ingStr.toLocaleString()} Str)
          </span>
        </div>
        ${ingYieldsList.length > 0 ? `
          <div style="margin-left:30px; display:flex; flex-direction:column; gap:4px; margin-top:4px;">
            ${ingYieldsList.map(ing => `
              <div style="display:flex; align-items:center; gap:6px; font-size:0.85rem; color:#334155;">
                <img src="assets/ingredients/${slugify(ing.name)}.png" alt="${ing.name}" style="width:18px; height:18px; object-fit:contain;" />
                <span>${ing.name}: <strong>${ing.amount.toFixed(1)}/day</strong> (+${Math.round(ing.strength).toLocaleString()} str)</span>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    </div>
  `;
  document.getElementById('eval-production-stats').innerHTML = prodHtml;

  // 3. Hybrid / Specialist Detection Tags
  const subNames = subskills.map(s => s.name);
  const tags = detectHybrids(formState.nature, subNames, spData.specialty);
  document.getElementById('eval-tags-container').innerHTML = tags.map(t => `<span class="tag ${t.type}">${t.label}</span>`).join('');

  // 4. Theoretical Species Ceiling & Verdict
  const evalFocus = formState.focus === "Auto" ? spData.specialty : formState.focus;
  const candidateUnlockedIngs = [];
  if (benchmarkLevel >= 1 && ingA) candidateUnlockedIngs.push(ingA);
  if (benchmarkLevel >= 30 && ingB) candidateUnlockedIngs.push(ingB);
  if (benchmarkLevel >= 60 && ingC) candidateUnlockedIngs.push(ingC);
  const distinctCandidateIngs = Array.from(new Set(candidateUnlockedIngs.filter(Boolean)));
  const ingsToDisplay = distinctCandidateIngs.length > 0 ? distinctCandidateIngs : [ingA || spData.ingredients?.lvl1?.[0]?.name || 'Fancy Apple'];

  const ceil = calculateSpeciesCeiling(spData, benchmarkLevel, formState.evolutions, { ingA, ingB, ingC, mainSkill: formState.mainSkill }, null, evalEventCfg);

  const includeHBBonus = !!formState.includeHBBonus;
  const hbDisplayMult = (includeHBBonus && prod.hasHB) ? 1.20 : 1.0;

  const v = determineVerdict(prod, ceil, evalFocus, includeHBBonus);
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
  const peakBerryVal = parseFloat(ceil.peakBerry?.totalBerries) || 1;
  const peakSkillVal = parseFloat(ceil.peakSkill?.expectedSkills) || 1;

  // Bounded percentages [0, 100]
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
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.85rem; margin-bottom:3px;">
          <span style="font-weight:bold; color:#1e293b; display:flex; align-items:center; gap:6px;">
            <img src="assets/ingredients/${slugify(ingName)}.png" style="width:18px; height:18px; object-fit:contain;" onerror="this.style.display='none'">
            ${ingName} Potential
          </span>
          <span style="font-weight:bold; color:${color}; font-size:0.85rem;">
            ${itemPct.toFixed(1)}% of Peak
          </span>
        </div>
        <div style="font-size:0.8rem; color:#475569; margin-bottom:4px;">
          Candidate: <strong>${candYield.toFixed(1)}</strong> / ${peakYield.toFixed(1)} items/day (${itemPct.toFixed(1)}% of Build Peak)
        </div>
        <div style="width:100%; background:#e2e8f0; border-radius:9999px; height:6px; overflow:hidden;">
          <div style="width:${itemPct.toFixed(1)}%; background:${grad}; height:100%; border-radius:9999px; transition:width 0.3s ease;"></div>
        </div>
      </div>
    `;
  });

  document.getElementById('eval-ceiling-stats').innerHTML = `
    <div style="display:flex; flex-direction:column; gap:12px;">
      <!-- Berry Ceiling -->
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.85rem; margin-bottom:3px;">
          <span style="font-weight:bold; color:#1e293b; display:flex; align-items:center; gap:6px;">
            <img src="assets/items/${slugify(spData.berry)}berry.png" style="width:18px; height:18px; object-fit:contain;" onerror="this.onerror=null; this.src='assets/items/sitrusberry.png'">
            Berry Ceiling
          </span>
          <span style="font-weight:bold; color:${getColor(bPct)}; font-size:0.85rem;">
            ${bPct.toFixed(1)}% of Peak
          </span>
        </div>
        <div style="font-size:0.8rem; color:#475569; margin-bottom:4px;">
          Candidate: <strong>${candBerry.toFixed(1)}</strong> / ${peakBerryVal.toFixed(1)} berries/day
        </div>
        <div style="width:100%; background:#e2e8f0; border-radius:9999px; height:6px; overflow:hidden;">
          <div style="width:${bPct.toFixed(1)}%; background:linear-gradient(90deg, #f59e0b, #ef4444); height:100%; border-radius:9999px; transition:width 0.3s ease;"></div>
        </div>
      </div>

      <!-- Itemized Per-Ingredient Ceilings -->
      ${ingCeilingsHtml}

      <!-- Skill Trigger Ceiling -->
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.85rem; margin-bottom:3px;">
          <span style="font-weight:bold; color:#1e293b; display:flex; align-items:center; gap:6px;">
            <img src="assets/main_skill_seed.png" style="width:18px; height:18px; object-fit:contain;" onerror="this.style.display='none'">
            Skill Trigger Ceiling
          </span>
          <span style="font-weight:bold; color:${getColor(sPct)}; font-size:0.85rem;">
            ${sPct.toFixed(1)}% of Peak
          </span>
        </div>
        <div style="font-size:0.8rem; color:#475569; margin-bottom:4px;">
          Candidate: <strong>${candSkill.toFixed(2)}</strong> / ${peakSkillVal.toFixed(2)} procs/day
        </div>
        <div style="width:100%; background:#e2e8f0; border-radius:9999px; height:6px; overflow:hidden;">
          <div style="width:${sPct.toFixed(1)}%; background:linear-gradient(90deg, #3b82f6, #6366f1); height:100%; border-radius:9999px; transition:width 0.3s ease;"></div>
        </div>
      </div>
    </div>
  `;

  // 5. Box Benchmarking
  const benches = generateBoxBenchmarks(prod, spData, benchmarkLevel, evalFocus, evalEventCfg);
  if (benches.length === 0) {
    document.getElementById('eval-benchmarks').innerHTML = '<p style="color:#64748b;">No comparable Pokémon in active box.</p>';
  } else {
    document.getElementById('eval-benchmarks').innerHTML = benches.map(b => {
      const dec = b.unit === 'procs' ? 2 : 1;
      const diffFormatted = b.diff >= 0 ? `+${b.diff.toFixed(dec)}` : `${b.diff.toFixed(dec)}`;
      const pctFormatted = `${b.pctOfLeader.toFixed(1)}%`;
      
      let deltaColor = '#dc2626'; // Red if behind leader
      let deltaBadge = `${diffFormatted} / ${pctFormatted} of Leader`;
      if (b.diff > 0) {
        deltaColor = '#16a34a'; // Green if ahead of leader
        deltaBadge = `${diffFormatted} / ${pctFormatted} of Leader (${renderIcon('star', { size: 12, className: 'w-3 h-3 icon-amber' })} New #1!)`;
      } else if (b.diff === 0) {
        deltaColor = '#2563eb'; // Blue if tied
        deltaBadge = `Tied with Leader (${pctFormatted})`;
      }

      return `
        <div class="benchmark-comparison-card" style="background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:10px; margin-bottom:8px; box-shadow:0 1px 2px rgba(0,0,0,0.03);">
          <!-- Category Header & Rank -->
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; border-bottom:1px solid #f1f5f9; padding-bottom:5px;">
            <div style="display:flex; align-items:center; gap:6px;">
              <img src="${b.icon}" style="width:20px; height:20px; object-fit:contain;" onerror="this.style.display='none'">
              <span style="font-weight:bold; font-size:0.85rem; color:#1e293b;">${b.label}</span>
            </div>
            <span style="font-size:0.75rem; font-weight:bold; padding:2px 8px; border-radius:12px; background:#f1f5f9; color:#475569;">
              Rank #${b.rank} of ${b.totalProducers}
            </span>
          </div>

          ${b.leader ? `
            <!-- Leader Row -->
            <div style="display:flex; align-items:center; justify-content:space-between; background:#f8fafc; padding:6px 10px; border-radius:6px; margin-bottom:6px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <img src="${b.leader.sprite}" style="width:28px; height:28px; object-fit:contain; border-radius:4px;" onerror="this.onerror=null; this.src='assets/pokemon/default.png'">
                <div style="font-size:0.82rem; color:#0f172a;">
                  <span style="color:#64748b; font-size:0.72rem; font-weight:600; text-transform:uppercase;">Leader:</span>
                  <strong>${b.leader.nickname}</strong>
                  <span style="color:#64748b; font-size:0.78rem;">(Lv. ${b.leader.level})</span>
                </div>
              </div>
              <div style="font-weight:bold; color:#0284c7; font-size:0.85rem;">
                ${b.leader.val.toFixed(dec)} ${b.unit}/day
              </div>
            </div>

            <!-- Candidate Row & Direct Delta Comparison -->
            <div style="display:flex; align-items:center; justify-content:space-between; padding:2px 4px; font-size:0.82rem;">
              <div style="color:#334155;">
                <span style="color:#64748b; font-weight:600;">Candidate:</span>
                <strong>${b.candidateVal.toFixed(dec)} ${b.unit}/day</strong>
              </div>
              <div style="font-weight:bold; color:${deltaColor}; font-size:0.8rem;">
                (${deltaBadge})
              </div>
            </div>
          ` : `
            <!-- First producer in box -->
            <div style="padding:6px 10px; font-size:0.82rem; color:#16a34a; background:#f0fdf4; border-radius:6px;">
              <span style="color:#64748b; font-weight:600;">Candidate:</span>
              <strong>${b.candidateVal.toFixed(dec)} ${b.unit}/day</strong>
              <span style="margin-left:6px; font-weight:bold;">(${renderIcon('star', { size: 12, className: 'w-3 h-3 icon-amber' })} First in Box — Category Leader!)</span>
            </div>
          `}
        </div>
      `;
    }).join('');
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
    "Evolutions": formState.evolutions,
    "Skill Seeds": formState.skillSeeds,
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
  formState.nickname = candidate.nickname || candidate.Nickname || '';
  formState.level = Math.max(1, Math.min(100, parseInt(candidate.level || candidate.Level) || 10));
  formState.nature = candidate.nature || candidate.Nature || 'Hardy';
  formState.evolutions = parseInt(candidate.priorEvolutions ?? candidate.evolutions ?? candidate.Evolutions) || 0;
  formState.skillSeeds = parseInt(candidate.skillSeeds ?? candidate['Skill Seeds']) || 0;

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

  const lvlInput = document.getElementById('eval-level');
  if (lvlInput) lvlInput.value = formState.level;

  const nickInput = document.getElementById('eval-nickname');
  if (nickInput) nickInput.value = formState.nickname;

  const natLabel = document.getElementById('eval-nature-label');
  if (natLabel) natLabel.innerHTML = `<strong>${formState.nature}</strong> ${NATURES[formState.nature] || ''}`;

  document.querySelectorAll('#eval-nature-grid .nature-chip').forEach(c => {
    c.classList.toggle('active', c.querySelector('strong')?.textContent.trim() === formState.nature);
  });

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

  document.querySelectorAll('#eval-seeds-grid .seed-btn').forEach(b => {
    b.classList.toggle('active', parseInt(b.dataset.val) === formState.skillSeeds);
  });

  renderSubskillPool();
  selectSpecies(stats.name, true);
}

if (typeof window !== 'undefined') {
  window.formState = formState;
  window.renderEvaluatorTab = renderEvaluatorTab;
  window.selectSpecies = selectSpecies;
  window.setEvaluatorCandidate = setEvaluatorCandidate;
  window.loadCandidatePokemon = setEvaluatorCandidate;
  window.isValidCandidate = isValidCandidate;
  window.wipeEvaluatorReport = wipeEvaluatorReport;
}
