# Pokemon Sleep Optimizer — Workspace Rules & Canonical Mechanics Invariants

Always enforce these gameplay mechanics and repository rules when modifying calculation engines (`src/calculator.js`, `src/teamAnalysis.js`, `src/teamOptimizer.js`, `src/mainSkillsData.js`, `src/pokemonData.js`, `src/subskills.js`, `src/eventPlanner.js`) or UI controllers.
- For exhaustive 32-skill level-by-level scaling tables and formulas, activate and read `pokemon-sleep-mechanics` (`.agents/skills/pokemon-sleep-mechanics/SKILL.md`).
- For the 9-tab function map, account/sync lifecycle, global modal scoping rules, and tab-specific UI invariants, activate and read `app-architecture-and-tabs` (`.agents/skills/app-architecture-and-tabs/SKILL.md`).

## 1. Engine Parity Rule
Any gameplay mechanic change MUST be applied in lockstep across all three simulation engines:
1. **Solo Production Engine**: `src/calculator.js` (`calcProduction`)
2. **5-Member Team Synergy Sandbox**: `src/teamAnalysis.js` (`simulateTeam`, `simulateDailyEnergyCurve`)
3. **Multi-Threaded Web Worker Auto Team Generator**: `src/teamOptimizer.js` (`buildMultiTierEnergyTables`, worker evaluation kernel)

## 2. Islands, Area Bonus & Expert Mode Invariants
- **Area Bonus Cap**: Multiplies Berry, Cooking/Meal, and Direct Skill Strength by `1 + AreaBonus / 100`. Maximum Area Bonus cap is **95% (`1.95x`)**.
- **Favored Berries**: `2.0x` Berry Strength on standard islands (`3` fixed berries on Cyan Beach, Taupe Hollow, Snowdrop Tundra, Lapis Lakeside, Old Gold Power Plant, Amber Canyon; `3` random on Greengrass Isle).
- **Expert Mode (`Greengrass Expert`, `Cyan Expert`)**: `1` Main Favored Berry + `2` Sub Favored Berries (`2.0x` base; **`2.4x` on all 3 favored berries** exclusively when in Expert Mode and the weekly Expert bonus is `berry`; standard islands are always `2.0x`). Main Favored gets `+10%` speed (`+20%` on Cyan Expert) and `+1` Main Skill Level; Non-Favored gets `-15%` speed (`-35%` on Cyan Expert).

## 3. Energy Decay, Speed Brackets, ERB & Meal Recovery Invariants
- **Natural Energy Decay**: `-1` Energy per `10` minutes (`-96` over `16` waking hours; `-144` over `24` hours). Maximum Energy cap is **150%**.
- **4 Energy Speed Brackets**:
  - `80–150%`: **`2.2222x` speed** (`0.45x` interval)
  - `60–79.9%`: **`1.92x` speed** (`0.52x` interval)
  - `40–59.9%`: **`1.72x` speed** (`0.58x` interval)
  - `0–39.9%`: **`1.00x` normal base frequency** (`1.00x` interval — never apply a speed bonus below `40%`)
- **Sleep Recovery, `Energy Recovery Bonus (ERB)` & `-Energy` Natures**:
  - `ERB` multiplies sleep recovery by `+14%` per holder (`1.14x`, `1.28x`, etc.) and never acts as daytime skill healing.
  - **Self `105%` vs. Team `100%` Wake Cap**: **Only the individual Pokemon with `ERB` unlocked on itself wakes up at `105%` Energy.** All other teammates are capped at **`100%`**.
  - **Energy Recovery Natures**: `+Energy Recovery` (`Bold`, `Impish`, `Lax`, `Relaxed`) = **`1.20x` (`+20%`)**; `-Energy Recovery` (`Lonely`, `Mild`, `Hasty`, `Gentle`) = **`0.88x` (`-12%`)** — wakes at **`88%` Energy** when the team has `0x ERB`, or `88 * 1.14 = 100.32 -> 100%` with teammate `ERB` (`105%` if self holds `ERB`).
- **Standard (Non-Event) 3-Meal Energy Recovery**:
  - At each of the 3 daily meals (Breakfast `s=8`, Lunch `s=40`, Dinner `s=72`), every active helper recovers Energy based on its current Energy before the meal: `81–150%` = **`+1`**, `61–80%` = **`+2`**, `41–60%` = **`+3`**, `21–40%` = **`+4`**, `0–20%` = **`+5`** (plus `+5` when an Event Meal Energy bonus is active).

## 4. Subskills, Natures, Cooking & Special Pokemon Team Rules
- **Subskill Unlock Levels (Canonical In-Game)**: Slots 1–5 unlock at **`Lv.10 / Lv.25 / Lv.50 / Lv.70 / Lv.80`** (changed from `75/100` to `70/80` in Version 3.6.0).
- **Nature Multipliers**: Speed `+10%` (`0.90x` interval) / `-7.5%` (`1.075x` interval); Ing & Skill `+20%` (`1.20x`) / `-20%` (`0.80x`); Energy Recovery `+20%` (`1.20x`) / `-12%` (`0.88x`); EXP Gains `+18%` (`1.18x`) / `-18%` (`0.82x`).
- **Speed Subskill Cap**: `HSS` (`+7%`), `HSM` (`+14%`), and team `Helping Bonus (HB)` (`+5%` per holder) stack additively up to a hard cap of **`35%` speed reduction (`0.65x` minimum interval multiplier)**.
- **Base Pot Capacity**: Adjustable from **`21` to `87`** ingredients per meal (default max **`87`**, i.e., `261` base daily slots across 3 meals), before Good Camp (`1.5x`), `Cooking Power-Up S`, or Event multipliers/flat bonuses.
- **Weekly Dish Categories & Recipe Level 70**: Must support **`All Dishes` (`ALL`)**, **`Curries` (`Curry`)**, **`Salads` (`Salad`)**, and **`Desserts` (`Dessert`)** in both Team Analysis and Auto Team Generator. Dish recipe bonus varies from dish to dish (`recipes.js` `basePower`), and **Max Recipe Level is `70`** (use each recipe's stored `basePower` / `maxPower` from `recipes.js`; never invent or hardcode unverified intermediate per-level recipe multipliers).
- **Special Pokemon Limit & Eon Duo Exception**: Only **1 Special Pokemon** (Raikou, Entei, Suicune, Cresselia, Darkrai, Mewtwo, Mew, Latios, Latias) is allowed per active 5-member team, **EXCEPT Latios + Latias (Eon Duo)**, which may be fielded together and activate mutual skill resonance bonuses (`Draco Meteor` `+2/+4/+6/+8/+9/+10` extra Self Berries + `Heal Pulse` boosted Extra Helps).

## 5. High-Risk Main Skill Invariants (Never Regress)
- **Latios (`Draco Meteor (Berry Burst)`) & Latias (`Heal Pulse (Energizing Cheer S)`)**: `Draco Meteor` base berries scale by unique Dragon-type (`Yache`) species on the team (`1..5`, like `Helper Boost`) plus Latias Eon Duo bonus **`+2 / +4 / +6 / +8 / +9 / +10`** extra Self Berries (`Lv.1–6`). `Heal Pulse` restores **`6 / 8 / 10 / 13 / 17 / 22`** Energy to **2 random teammates** (`12..44` total) plus Extra Helps per target (`1/2/2/3/4/4` base, boosted to `2/3/4/5/6/7` when Latios is on team); never alter base trigger rates for Eon Duo.
- **Mewtwo (`Psystrike (Berry Zone)`)**: Direct Strength (`1,408..7,274`) + persistent weekly **Mago Berry Zone** (`+0.6%..+2.0%` per proc, **`+24%` hard cap**, persists even if Mewtwo is swapped out).
- **Mew (`Versatile (Metronome)`)**: All-specialty Mythical with 13 selectable skills via Eureka Seeds and skill-dependent base trigger rates (`6.40%` down to `2.84%` via `getMewBaseSkillRate`).
- **Darkrai (`Bad Dreams (Charge Strength M)`)**: All-specialty Mythical (`2,640..18,515` Str) draining **`-12` Energy** from non-Dark-type teammates per proc.
- **Heracross (`Bulk Up (Cooking Assist S)`)**: `6 / 8 / 11 / 14 / 17 / 21 / 24` random ingredients + `+1% / +2% / +2% / +3% / +3% / +4% / +5%` Extra Tasty Crit Chance (`Lv.1–7`).
- **`Energizing Cheer S` (`12/15/20/25/33/44`) & `Nuzzle` (`9/12/16/20/27/35` + teammate skill activation)**.
- **`Plus` (`5..18` random ing + `6..14` Slot A when paired) & `Minus` (`+5..+24` pot + `+8/10/13/17/23/30/35` Energy when paired)** activate when `2+` `Plus`/`Minus` helpers are on the team.
- **Mimikyu (`Disguise (Berry Burst)`)**: Once-per-day `3x` Great Success (`18.5%`/proc) in **both Solo and Team simulations**.
- **Honchkrow (`Super Luck (Ingredient Draw S)`)**: Fixed **`4,000` (`11.2%`)** and **`20,000` (`2.8%`)** Dream Shards (`1,008` expected/proc) at every skill level.
- **Species Reality Checks**: Only Kantonian `Persian` exists (has `Dream Shard Magnet S`; no Alolan Persian); `Clefable` & `Togekiss` have `Metronome` (`Umbreon` has `Moonlight`); `Cramorant` & `Spheal (Holiday)` have `Tasty Chance S`; `Farfetch'd` has `Charge Strength S`; `Drifblim` has `Stockpile`; `Delphox` and `Buzzwole` are not in the game.

## 6. Repository & Style Constraints
- **Zero-Emoji Policy**: Never use Unicode emojis in code, UI text, comments, commit messages, or responses; use project PNG assets (`assets/`) or SVG icons (`renderIcon` in `src/icons.js`).
- **Cache Busting**: After editing JS/CSS/HTML imports, increment `TARGET_V` in `bust_cache.py` and run `python3 bust_cache.py` so all `?v=N` query strings match.
- **Git Workflow**: Commit locally to `pre-release-edits-nov` and revert temporary test mutations (`git checkout -- appStateSync.json pokemonPersonalRoster.json`) before committing. Never push to `main` or any remote unless explicitly instructed.
