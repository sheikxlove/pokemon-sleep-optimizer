---
name: app-architecture-and-tabs
description: >-
  Complete architectural reference, module topology, function map, state/sync lifecycle, and
  canonical UI invariants for all 9 tabs and global modals of the Pokemon Sleep Optimizer web app
  (Visual Dashboard, Team Analysis Sandbox, Auto Team Generator, Production Comparison, Import
  Evaluator, Pokedex, Investment and Seed Optimizer, Meal and Recipe Planner, Candy and Item Bag,
  plus Account Isolation, Server Sync, Global Event Planner, and Cache Busting). Activate this
  skill whenever modifying UI controllers, adding features to any tab, debugging cross-tab state
  propagation, working on global modals or mobile layouts, or running regression verification.
---

# Pokemon Sleep Optimizer — App Architecture, 9-Tab Function Map & UI Invariants

Use this authoritative reference whenever editing UI controllers, adding or modifying features across the 9 tabs, touching global state/sync/modals, or auditing cross-tab behavior. For canonical gameplay math and 32-skill level-by-level scaling tables, activate `pokemon-sleep-mechanics` (`.agents/skills/pokemon-sleep-mechanics/SKILL.md`).

---

## 1. Global App Shell, State, Sync & Cross-Tab Architecture

### Entry Point & Active Module Topology (26 active JS files in `src/` + `recipes.js`)
- **Bootstrap (`src/main.js`)**:
  1. Calls `pullStateFromServer()` against local `server.py` (`/api/sync`).
  2. Sets active account (`Main` or `F2P`) via `setAccount()`, runs `initInventoryState()`, and awaits `loadRoster()`.
  3. Initializes global modals (`Island`, `Meal`, `Add/Edit Mon`, `Tag`, `Event Planner`, `Sync`) and all 9 tab controllers.
  4. Subscribes `subscribeGlobalEventChanges` to refresh every affected tab (`Dashboard`, `Evaluator`, `Comparison`, `Team Analysis`, `Auto Team Generator`, `Investment`, `Meal Planner`) and call `pushStateToServer()`.
- **Account Isolation (`src/state.js`)**:
  - `getAccountKey(baseKey)` namespaces account-scoped storage keys for `main` vs `f2p`.
  - **Per-account persisted state**: Roster (`pkmn_sleep_roster_*`), Island Area Bonuses (`island_area_bonuses_*`), Island & Expert context (`currentIsland`, `customFavoriteBerries`, `expertMainBerry`, `expertSubBerries`, `expertWeeklyBonus`), Global Buffs (`good_camp_active_*`, `hb_mode_*`, `teammate_hb_stacks_*`, `solo_energy_mode_*`), Candy Snapshot Store (`candy_snapshot_store_main` / `candy_snapshot_store_f2p`), Team Sessions, Comparison workspace, and Planned Meals.
  - **Account Switch & Sync Rule**: `switchAccount()` and `reloadAllTabsAfterStateSync()` (called on Server Pull, JSON File Import, and Clipboard Paste) MUST reload inventory, roster, planned meals, global event state, header/banners, compact controls, AND re-render all active tabs cleanly.
- **Exact Island Keying Rule (`src/state.js`)**:
  - `saveIslandAreaBonus` and `getSavedIslandAreaBonus` MUST key by exact island name (`Greengrass Isle` vs `Greengrass Expert`, `Cyan Beach` vs `Cyan Expert`) — never collapse Expert islands onto standard islands via first-word prefix fallback.
- **Global Modals & DOM Scoping Rules (`src/ui.js`, `index.html`)**:
  - **`#add-mon-modal`**: All `.evo-btn` and `.seed-btn` queries MUST stay scoped (`#add-mon-evos-grid .evo-btn`, `#add-mon-seeds-grid .seed-btn`) so they never collide with Import Evaluator's buttons; `openAddMonModal()` MUST clear all stale edit fields; Subskill header label is `Subskills (Lv. 10 - 80)`; supports `0-7` Skill Seeds (for Lv.8 DSM / Aura Sphere), Mew custom skill selection, display-name/Dex autocomplete, global Event Config live preview, and backdrop click-to-close.
  - **`#meal-picker-modal`**: Supports **`All Dishes` (`ALL`)**, `Curry`, `Salad`, and `Dessert` tabs.
  - **`#island-picker-modal`, `#sync-modal`, `#tag-modal`**: Support backdrop click-to-close; `#tag-modal` escapes quotes safely and includes mobile responsive CSS; `#mobile-header-island-btn` updates island artwork dynamically; `#open-event-modal-btn` always renders a visible SVG icon on mobile; never hardcode ephemeral tunnel URLs in `index.html`.
- **Cache Busting (`bust_cache.py`) & Server (`server.py`)**:
  - `python3 server.py` serves directly from the workspace root on port `1997` and handles `/api/sync` (`appStateSync.json`).
  - Every JS/CSS/HTML edit must increment `TARGET_V` in `bust_cache.py` and run `python3 bust_cache.py`.

---

## 2. Tab-by-Tab Function Map & Invariants (All 9 Tabs)

### Tab 1 — Visual Dashboard (`dashboard-tab`)
- **Files**: `src/ui.js`, `src/rosterFilters.js`, `src/calculator.js`
- **Key Functions**: `renderApp`, `renderRosterTable`, `renderTrackMap`, `getDashboardEffectiveContext`, `getCompactControlsBarHTML`, `syncAllCompactControls`, `matchesMultiFactorFilters`, `setShowLevelDeltas`, `exportInfographic`
- **Canonical Invariants**:
  - **Solo Energy Toggle (Desktop + Mobile)**: `pill-solo-energy` switches between `Max Energy (2.22x)` and `Normal Energy Curve` (`_energyMode: 'decay'` via `simulateSoloDailyEnergyFactor` in `src/calculator.js` — never flat `1.00x` or hardcoded `1.65x`).
  - **Mew & Slot A**: Passes `mon['Main Skill']` (`customSkill`) and `mon['Ingredient A']` (`ing1Name`) into `calcProduction` and displays Mew's chosen skill name.
  - **Sorting & Deltas**: `level` sorts numerically, `berries` sorts by `dailyBerryStr`, `species`/`nickname` sorts alphabetically; `Level Deltas` respects `hbMode` without double-counting HB Team Aura and honors `isMaxSkillInvestment`; itemized ingredient pills scale by `effectiveTargetPotMult`.
  - **Filters (`src/rosterFilters.js`)**: Includes `'All'` specialty filter pill on mobile and maps all 32 Main Skills accurately (`Bulk Up`, `Draco Meteor`, `Heal Pulse`, `Psystrike`, `Versatile`, etc.); no dead `POKEMON_TYPES` dictionary.

### Tab 2 — Team Analysis Sandbox (`team-analysis-tab`)
- **Files**: `src/teamAnalysis.js`, `src/teamAnalysis_ui.js`
- **Key Functions**: `simulateTeam`, `simulateDailyEnergyCurve`, `renderTeamAnalysisTab`, `resolveTeamIslandContext`, `switchTeamSession`, `createNewTeamSession`, `openTeamSessionsModal`, `loadTeamIntoSandbox`
- **Canonical Invariants**:
  - **Sleep Swap Slots A/B**: Removed permanently (do not re-add cosmetic slots); bedtime energy target (`sleepSwapMode`: `130-150%` bedtime energy vs general decay) remains an active simulation toggle.
  - **1-Special-Pokemon Limit (Eon Duo Exception)**: `#team-picker-modal` enforces at most 1 Special Pokemon (`Raikou`, `Entei`, `Suicune`, `Cresselia`, `Darkrai`, `Mewtwo`, `Mew`, `Latios`, `Latias`) per 5-member team, except `Latios + Latias` together.
  - **Swap Picker Preview**: Passes active Event Planner config, Mew `customSkill`, and `ingA` into `calcProduction`.
  - **Session Persistence**: Each Team Session saves `island`, `basePotSize` (`21-87`), `dishCategory` (`ALL`/`Curry`/`Salad`/`Dessert`), and energy mode; Weekly mode scales per-card chips and labels to `/wk`.
  - **Event Banner**: Targets `#team-event-banner` (never `#teamAnalysis-event-banner`).

### Tab 3 — Auto Team Generator (`team-optimizer-tab`)
- **Files**: `src/teamOptimizer.js`, `src/teamOptimizer_ui.js`
- **Key Functions**: `runExhaustiveTeamOptimizer`, `selectGuaranteedCandidatePool`, `buildCandidateMatrix`, `buildMultiTierEnergyTables`, `generateWorkerScript`, `stopTeamOptimizer`, `renderTeamOptimizerTab`
- **Canonical Invariants**:
  - **1:1 Parity with `teamAnalysis.js`**: Inline Web Worker (`generateWorkerScript`) must mirror every mechanic in `teamAnalysis.js` — 4-tier energy brackets (`0-39.9% = 1.00x`), negative net energy LUT (`LUT_NEG_OFFSET = 200` for Darkrai non-Dark drain), `Draco Meteor` & `Lunar Blessing` unique species count, `Helper Boost` Lv.1-6 scaling, `Plus` single-credited Slot A bonus, `Minus` Lv.7 morning bank, `Moonlight` 45% Great Success ally heal, `Skill Copy` at copier's skill level, `Psystrike` 7-day Berry Zone ramp, Event `dishStrengthMult` (no double-multiplication) and `potSizeMult`, and Tasty Chance `+70%` bonus cap.
  - **Candidate Pool (`selectGuaranteedCandidatePool`)**: Guarantees **top 10** per favored berry, **top 10** per recipe ingredient, **top 10** self healers, plus all team healers, synergy mons (`Plus`/`Minus`/`Extra Helpful S`/`Skill Copy`), and HB holders.
  - **Controls & Safety**: `Stop & Keep Best` promotes `bestTeamFoundSoFar` into `optState.lastResults`; `#opt-pin-modal` blocks illegal Special Pokemon pins; `getOptimizerSignature()` includes `expertCtx.eventConfig`; Event Planner includes `teamOptimizer` in `EVENT_TAB_KEYS`.

### Tab 4 — Production Comparison (`comparison-tab`)
- **Files**: `src/comparison.js`, `src/comparison_ui.js`
- **Key Functions**: `analyzeComparisonWorkspace`, `evaluateSlotAtLevel`, `analyzeSlotBreakpoints`, `buildSpeciesIdealCandidate`, `renderComparisonTab`, `openCompPickerModal`
- **Canonical Invariants**:
  - **Full Global Wiring**: Respects `getEffectiveEventConfigForTab('comparison')`, global `Max Skill Seeds`, `+HB` stacks (`0..4`), Expert Weekly Bonus, and `Max Energy` ON/OFF (using canonical 24h normal energy curve via `_energyMode: 'decay'`, never hardcoded `1.65x`).
  - **Breakpoints & Seeds**: Stopping-level dilution labels read `Stop at Lv. 29 (Lv. 30 dilutes)` / `Stop at Lv. 59 (Lv. 60 dilutes)`; supports `0-7` Skill Seeds; Box Picker uses canonical `MAIN_SKILL_CATEGORY_MAP` without erroneous draw pools (`Cramorant`/`Farfetch'd`/`Toxtricity Low Key` removed); Subskill Seed button and mobile `#1` leader tab render visible labels/icons.

### Tab 5 — Import Evaluator (`evaluator-tab`)
- **Files**: `src/evaluator.js`, `src/evaluator_ui.js`
- **Key Functions**: `calculateSpeciesCeiling`, `determineVerdict`, `generateBoxBenchmarks`, `detectHybrids`, `renderEvaluatorTab`, `setEvaluatorCandidate`, `selectSpecies`
- **Canonical Invariants**:
  - **Helping Bonus Team Credit (`+20%`) Toggle**: Explicit toggle, **default OFF (recommended)**, applied identically to BOTH `determineVerdict` AND Ceiling progress bars so percentages never contradict each other.
  - **Ingredient Draw & `Plus` Ceilings**: For `Ingredient Draw S`, `Hyper Cutter`, `Super Luck`, `Plus`, and skill-based ingredient gatherers, `calculateSpeciesCeiling` evaluates Skill-focused AND Hybrid subskill builds alongside pure Ingredient Finder and selects the highest daily ingredient output.
  - **Apples-to-Apples Box Benchmarking**: Simulates roster Pokemon at the active `benchmarkLevel` (`25 / 30 / 50 / 60 / 70 / 80`, default `30`), using event-resolved berries and Mew's custom skill.
  - **Candidate Preservation & Save**: `handleAddToBox` persists `"Main Skill"` and `"Specialty"`; `setEvaluatorCandidate` preserves `Evolutions`, migrates legacy `75/100` subskill levels to `70/80`, and syncs seed buttons (`0-7`).

### Tab 6 — Pokedex (`pokedex-tab`)
- **Files**: `src/pokedex_ui.js`, `src/pokemonData.js`, `src/mainSkillsData.js`, `src/state.js`
- **Key Functions**: `renderPokedexTab`, `auditSpecies`, `auditEntireDatabase`, `resolveSkillDetails`, `resolveEvolutionDetails`
- **Canonical Invariants**:
  - **Compound Skill Resolution**: `resolveSkillDetails` matches outer compound names (`Draco Meteor`, `Heal Pulse`, `Bad Dreams`, `Lunar Blessing`, `Mystical Fire`, `Bulk Up`, `Super Luck`, `Hyper Cutter`, `Plus`, `Minus`, `Present`, `Moonlight`, `Berry Juice`, `Nuzzle`, `Mimic`) BEFORE inner parentheticals, handles `Versatile (Metronome)`, and substitutes `(#)`, `(#1)`, `(#2)` placeholders cleanly.
  - **Evolution & Database Integrity**: `auditEntireDatabase().incomplete === 0`; `Mismagius` has `max_stages: 2`; `Spheal (Holiday)` is isolated in `spheal_holiday_family` (`1/1` costume); unreleased `Annihilape` is excluded from `mankey_family`.
  - Note: `POKEMON_BASE_STATS` currently lists final/featured species in several lines (e.g., `Wobbuffet` without `Wynaut`, `Walrein` without `Spheal`/`Sealeo`).

### Tab 7 — Investment & Seed Optimizer (`investment-seed-tab`)
- **Files**: `src/investmentSeed_ui.js`, `src/calculator.js`
- **Key Functions**: `calculateLevelingCosts`, `getSpeciesExpTier`, `getCandyExpForLevel`, `getSkillSubModesForMon`, `getOptimalBenchmarkCap`, `getSubskillSeedROI`, `getMainSkillSeedROI`, `evaluateCandyReadiness`, `renderInvestmentSeedTab`
- **Canonical Invariants**:
  - **Species EXP Tiers & Natures**: Uses canonical EXP tiers (`600` standard, `900` pseudo-legendaries, `1,080` Raikou/Entei/Suicune/Cresselia/Latios/Latias/Mew, `1,320` Darkrai/Mewtwo) and EXP Gains natures (`+18%` `Timid/Hasty/Jolly/Naive`, `-18%` `Brave/Relaxed/Quiet/Sassy`; base Candy EXP `35 / 30 / 25` at `Lv.1-24 / 25-29 / 30+`).
  - **Dream Shard Leveling Cost**: `DREAM_SHARDS_PER_CANDY` calibrated to Serebii (`Lv.1=14`, `Lv.30=128`, `Lv.50=309`, `Lv.60=651`, `Lv.65=932`) and surfaced in summary cards and table rows.
  - **Seed ROI Integrity**: `getMainSkillSeedROI` ALWAYS simulates actual owned seeds (`overrideMaxSkill = false`), even when global `Max Skill Seeds` is toggled ON; both Sub & Main Seed ROI align at `targetLvl`, respect `optBerryIsland` (Area Bonus + Expert Mode), and rank the "Best Subskill Seed ROI" card strictly by actual computed `subSeed.delta`.
  - **Hybrid Skills & Ingredient Math**: `getSkillSubModesForMon` returns a `Set` so hybrid skills (`Lunar Blessing`, `Bulk Up`, `Minus`, `Aura Sphere`, `Super Luck`, `Heal Pulse`, `Mystical Fire`, `Psystrike`) match every applicable sub-mode; Draw Skills route via `isDrawSkill && drawPool`; Magnet splits across **20** ingredients (`ALL_INGREDIENTS.length`).

### Tab 8 — Meal & Recipe Planner (`meal-recipe-tab`)
- **Files**: `src/mealPlanner_ui.js`, `src/calculator.js`, `src/teamOptimizer.js`
- **Key Functions**: `getEffectivePotCapacity`, `getDishPower`, `getMonDailyIngredients`, `solveMealTeam`, `renderMealRecipePlannerTab`, `invalidateYieldCache`
- **Canonical Invariants**:
  - **Adjustable Base Pot (`21-87`, default `87`)**: Number input + quick buttons (`21 / 57 / 69 / 87`); never include a pre-multiplied `131` preset that double-stacks with Good Camp `1.5x`.
  - **Pure Ingredient Coverage**: Do NOT force Pot Expansion mons into `solveMealTeam`'s candidate pool; compute `coveragePct` and `farmingHours` strictly from recipe ingredients and surface pot shortfall (`potNeededPerCook`) as a separate informational badge.
  - **Event & Formula Accuracy**: All quick bonus rules push `{ enabled: true, ... }` and merge with Global Event Planner (`getEffectiveEventConfigForTab('dashboard')`) without double-counting `bonusSkillLevel`; speed boost uses `1 / (1 - boost)`; Magnet divides by **20** (`ALL_INGREDIENTS_LIST.length`); meals/day capacity computes `(24 / farmingHours) * targetFarmingWindow`.
  - **Filters, Legality & UX**: Includes `Flying` type and Expert islands (`Greengrass Expert`, `Cyan Expert`); enforces 1-Special-per-team (Eon Duo exception) in both `solveMealTeam` and Pin modal; respects `getBenchmarkLevel()`, Mew `customSkill`, and Slot A `ingA`; yield cache key covers all state inputs; Pin and Exclude modals stay open across multi-select toggles.

### Tab 9 — Candy & Item Bag (`bag-tab`)
- **Files**: `src/candyBag_ui.js`, `src/state.js`
- **Key Functions**: `getBoxFamilyIds`, `calculateWildcardTotalCandies`, `renderCandyBagTab`, `updateDraftStatusBanner`
- **Canonical Invariants**:
  - **Scope**: Strictly focused on **Candies** (Species Candies, Handy Candies S/M/L, 18 Type Candies S/M — no Dream Clusters, Dream Shards, or Seed inventories).
  - **Double Security Reset (`#bag-reset-all-btn`)**: Resets all Species, Handy, and Type Candies for the active account to `0` ONLY after a 2-step modal check (Step 1 warning acknowledgment -> Step 2 typing exact `RESET` in all caps).
  - **Account Isolation & Chart Accuracy**: `getBoxFamilyIds()` reads ONLY the active account's roster (never bleeding between Main and F2P); the `Changes` chart converts Handy Candy deltas into candy equivalents (`S * 3`, `M * 20`, `L * 100`) before charting alongside Species and Type Candies; supports all 7 sorts (`count-desc/asc`, `delta-desc`, `dex-asc/desc`, `name-asc/desc`) and uses SVG `renderIcon(...)` icons with zero Unicode emojis/glyphs.

---

## 3. Standard Verification & Maintenance Gate
Before committing any change locally to `pre-release-edits-nov`:
1. Increment `TARGET_V` in `bust_cache.py` and run `python3 bust_cache.py`.
2. Run JavaScriptCore syntax + functional assertions across all 26 JS files + inline Web Worker script.
3. Run headless Chrome CDP verification on Desktop (`1280x900`) and Mobile (`390x844`) against `http://localhost:1997/`, verifying `0` console/page errors.
4. Confirm `0` Unicode emojis/glyphs in staged diffs and revert runtime sync files (`git checkout -- appStateSync.json pokemonPersonalRoster.json`) before committing locally. Never push to `main` or any remote unless explicitly instructed.
