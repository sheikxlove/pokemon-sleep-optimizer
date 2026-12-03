---
name: pokemon-sleep-mechanics
description: >-
  Complete reference and level-by-level scaling tables for all Pokemon Sleep gameplay mechanics
  and all 32 Main Skills in the game and codebase, including Islands, Area Bonus (up to 95%),
  Expert Mode, 4-tier Energy speed brackets (0-39.9% = 1.00x), ERB (105% self wake vs 100% team
  cap vs 88% -Energy wake), Standard 3-Meal Energy Recovery, Natures, Subskills, Cooking/Pot
  Capacity (21-87, All Dishes mode), Special Pokemon team limits, Eon Duo (Latios Draco Meteor
  + Latias Heal Pulse), Mewtwo (Psystrike Berry Zone), Mew (Versatile dynamic trigger rates),
  Darkrai (Bad Dreams), Cresselia (Lunar Blessing), Shuckle (Berry Juice), Lucario (Aura Sphere),
  Mismagius (Mystical Fire), Heracross (Bulk Up), Delibird (Present), Plus/Minus, Nuzzle,
  Mimikyu (Disguise 3x Great Success), Super Luck (fixed 4,000/20,000 Dream Shards), and Skill Copy.
  Activate this skill whenever creating, modifying, auditing, or explaining gameplay math,
  skill scalings, energy curves, cooking solvers, or simulation logic.
---

# Pokemon Sleep Canonical Gameplay Mechanics & Complete 32-Skill Reference

Use this authoritative reference whenever working on `src/calculator.js`, `src/teamAnalysis.js`, `src/teamOptimizer.js`, `src/mainSkillsData.js`, `src/pokemonData.js`, `src/subskills.js`, or `src/eventPlanner.js`.

---

## 1. Islands, Favored Berries, Area Bonus & Expert Mode

### Standard Islands (`2.0x` Favored Berry Multiplier)
- **Greengrass Isle**: `3` random favored berries per week.
- **Cyan Beach**: `Oran` (Water), `Pecha` (Fairy), `Pamtre` (Flying).
- **Taupe Hollow**: `Leppa` (Fire), `Figy` (Ground), `Sitrus` (Rock).
- **Snowdrop Tundra**: `Rawst` (Ice), `Persim` (Normal), `Wiki` (Dark).
- **Lapis Lakeside**: `Durin` (Grass), `Mago` (Psychic), `Cheri` (Fighting).
- **Old Gold Power Plant (OGPP)**: `Grepa` (Electric), `Bluk` (Ghost), `Belue` (Steel).
- **Amber Canyon**: `Lum` (Bug), `Yache` (Dragon), `Chesto` (Poison).

### Area Bonus (`0%` to `95%` Cap)
$$\text{AreaMultiplier} = 1 + \frac{\text{AreaBonus}}{100} \quad (\text{Max } 1.95\times \text{ at } 95\%)$$
Applies to Berry Strength, Recipe/Filler Cooking Strength, and Direct Skill Strength.

### Expert Mode (`Greengrass Expert`, `Cyan Expert`)
- **Berry Slots**: `1` Main Favored Berry + `2` Sub Favored Berries (`2.0x` base; **`2.4x` on all 3 favored berries** exclusively when in Expert Mode and the weekly Expert bonus is `berry`; standard islands are strictly `2.0x`).
- **Helping Speed & Skill Level Modifiers**:
  - **Main Favored Berry**: `+10%` speed (`0.90x` interval) on Greengrass Expert, or `+20%` speed (`0.80x` interval) on Cyan Expert, plus **`+1` Main Skill Level**.
  - **Sub Favored Berries**: Normal base speed (`1.00x`).
  - **Non-Favored Berries**: `-15%` speed (`1.15x` interval) on Greengrass Expert, or `-35%` speed (`1.35x` interval) on Cyan Expert.
- **Weekly Rotating Expert Bonus** (applies to all 3 Favored Berry helpers):
  - `berry`: **All 3 Favored Berries (Main + 2 Subs) become `2.4x`** (never active on standard islands).
  - `ingredient`: **`+1` extra ingredient** per ingredient drop (`+1.5` weighted average for Ingredient Specialists covering their `+1` Lv.1/30 and `+2` Lv.60 bonus).
  - `skill`: **`1.25x` Skill Trigger Rate**.

---

## 2. Energy System, Sleep Recovery, ERB & Standard Meal Recovery

### Natural Decay & 4 Speed Brackets
- **Decay Rate**: `-1` Energy per `10` minutes (`-96` Energy across `16` waking hours = `96` ten-minute steps; `-144` across `24` hours).
- **Maximum Energy Cap**: `150%`.

| Current Energy | Frequency Interval Multiplier | Effective Speed Multiplier |
| :--- | :--- | :--- |
| **`80% – 150%`** | `0.45x` | **`2.2222x`** |
| **`60% – 79.9%`** | `0.52x` | **`1.9231x`** (`1.92x`) |
| **`40% – 59.9%`** | `0.58x` | **`1.7241x`** (`1.72x`) |
| **`0% – 39.9%`** | `1.00x` | **`1.0000x` (Normal Base Frequency)** |

### Morning Wake Energy, `ERB`, and `-Energy Recovery` Natures
$$\text{RawSleepRecovery} = \text{SleepScore} \times \text{NatureEnergyMult} \times (1 + 0.14 \times N_{\text{ERB}})$$
- **Self `105%` vs. Team `100%` Wake Cap**:
  - Only the individual helper with `Energy Recovery Bonus (ERB)` unlocked on itself (`selfHasERB === true`) wakes at **`105%` Energy**.
  - All other teammates without `ERB` on themselves are capped at **`100%` Energy**.
  - `ERB` **never** injects daytime healing during waking simulation.
- **`-Energy Recovery` Natures (`Lonely`, `Mild`, `Hasty`, `Gentle` = `0.88x`, `-12%`)**:
  - With `0x ERB` on the team: **`88%` morning wake Energy**.
  - With `>= 1x ERB` on a teammate: `88 * 1.14 = 100.32%` -> capped at **`100%`** (or **`105%`** if the `-Energy` helper itself holds `ERB`).
- **`+Energy Recovery` Natures (`Bold`, `Impish`, `Lax`, `Relaxed` = `1.20x`, `+20%`)**:
  - Multiplies sleep recovery and active daytime skill heals received by that helper (`E4E`, `Lunar Blessing`, `Berry Juice`, `Heal Pulse`, `Energizing Cheer`, `Nuzzle`, `Charge Energy`, `Moonlight`, paired `Minus`) by **`1.20x`** (**`0.88x`** for `-Energy` natures).

### Standard (Non-Event) 3-Meal Energy Recovery
At Breakfast (`s = 8`), Lunch (`s = 40`), and Dinner (`s = 72`), every active helper recovers Energy based on its current Energy right before the meal:

| Current Energy Before Meal | Standard Meal Energy Recovered | With Event Meal Energy Bonus (`+5`) |
| :--- | :--- | :--- |
| **`81% – 150%`** | **`+1` Energy** | `+6` Energy |
| **`61% – 80%`** | **`+2` Energy** | `+7` Energy |
| **`41% – 60%`** | **`+3` Energy** | `+8` Energy |
| **`21% – 40%`** | **`+4` Energy** | `+9` Energy |
| **`0% – 20%`** | **`+5` Energy** | `+10` Energy |

---

## 3. Natures, Subskills, Helping Frequency & Special Team Constraints

$$\text{Frequency} = \text{BaseFreq} \times \left(1 - (\text{Level} - 1) \times 0.002\right) \times \text{NatureSpeedMult} \times \max\left(0.65,\; 1 - \text{SubskillSpeedBonus}\right) \div \text{GoodCampMult}$$

- **Nature Speed**: `+Spd` (`Lonely`, `Adamant`, `Naughty`, `Brave`) = `0.90x` interval (`+10%`); `-Spd` (`Bold`, `Modest`, `Calm`, `Timid`) = `1.075x` interval (`-7.5%`).
- **Nature Ing / Skill**: `+20%` (`1.20x`) / `-20%` (`0.80x`).
- **Nature Energy Recovery**: `+20%` (`1.20x`: `Bold`, `Impish`, `Lax`, `Relaxed`) / `-12%` (`0.88x`: `Lonely`, `Mild`, `Hasty`, `Gentle`).
- **Nature EXP Gains**: `+18%` (`1.18x`: `Timid`, `Hasty`, `Jolly`, `Naive`) / `-18%` (`0.82x`: `Brave`, `Relaxed`, `Quiet`, `Sassy`).
- **Subskill Unlock Levels (Canonical In-Game)**: Slots 1–5 unlock at **`Lv.10 / Lv.25 / Lv.50 / Lv.70 / Lv.80`** (changed from `75/100` to `70/80` in Version 3.6.0).
- **Subskill Additive Stacks**:
  - **Speed**: `HSS` (`+7%`) + `HSM` (`+14%`) + team `Helping Bonus` (`+5%` per holder, up to `+25%`), capped at **`35%` total reduction (`0.65x` minimum interval multiplier)**.
  - **Ingredient Finder**: `IFS` (`+18%`) + `IFM` (`+36%`) = `+54%` (`1.54x`).
  - **Skill Trigger**: `STS` (`+18%`) + `STM` (`+36%`) = `+54%` (`1.54x`).
  - **Skill Level Up**: `SLUS` (`+1`), `SLUM` (`+2`), plus `+1` per manual evolution (capped at the skill's natural max level `6`, `7`, or `8`, plus any Event Skill Level bonus).
  - **Inventory**: `InvS` (`+6`), `InvM` (`+12`), `InvL` (`+18`), plus `+5` per manual evolution (`floor(inv * 1.2)` with Good Camp Ticket).
  - **Berry Finding S (`BFS`)**: `+1` Berry per berry help (`3` for Berry Specialists, `2` for Ingredient/Skill Specialists).
- **Special Pokemon Team Limit & Eon Duo Exception**:
  - Only **1 Special Pokemon** (`Raikou`, `Entei`, `Suicune`, `Cresselia`, `Darkrai`, `Mewtwo`, `Mew`, `Latios`, `Latias`) is permitted on an active 5-member team, **with the explicit exception of Latios + Latias (Eon Duo)**, which can be fielded together simultaneously.

---

## 4. Cooking, Pot Capacity (`21–87`), Dish Categories (`ALL`) & Extra Tasty

- **Base Pot Capacity**: Adjustable from **`21` to `87`** (default max **`87`**, i.e., `261` base daily slots across 3 meals).
- **Effective Meal Pot Capacity**:
  $$\text{MealPot} = \text{round}\left((\text{BasePot} + \text{EventFlatBonus}) \times \text{GoodCampPotMult} \times \text{EventPotMult}\right) + \text{SkillPotExpansion}$$
- **Weekly Dish Categories**:
  - **`All Dishes` (`ALL`)**: Evaluates all Curries, Salads, and Desserts simultaneously (used during open-dish cooking events).
  - **`Curries` (`Curry`)**, **`Salads` (`Salad`)**, **`Desserts` (`Dessert`)**: Filters candidate recipes to the selected weekly category.
- **Recipe Bonus (Dish-Specific), Max Recipe Level 70 & Filler Strength**:
  - **Dish-Specific Recipe Bonus**: Varies from dish to dish (larger/more complex recipes carry higher dish bonuses, baked directly into each dish's Lv.1 `basePower` in `recipes.js`).
  - **Recipe Level Bonus (Max Level `70`)**: Recipe levels scale up to **Max Level `70`** and apply strictly to the recipe's required ingredients (never to extra filler ingredients). Always read each recipe's stored `basePower` / `maxPower` directly from `recipes.js` rather than assuming or hardcoding unverified intermediate level multipliers.
  - **Extra Pot Filler Ingredients**: Contribute `1.0x` base ingredient strength (`INGREDIENT_BASE_STRENGTH[name]`, with no dish recipe bonus or recipe level bonus).
  - Multiplied by `EventDishStrengthMult`, `AreaBonusMult`, and expected **Extra Tasty Crit Multiplier** (Mon–Sat `2.0x` at `10%` base chance; Sunday `3.0x` at `30%` base chance; `Tasty Chance S`, `Bulk Up`, and `Mystical Fire` stack up to `+70%` bonus cap).

---

## 5. Complete Reference for All 32 Main Skills

### Category A: Legendary, Mythical & Eon Duo Signature Skills (8 Skills)

1. **`Draco Meteor (Berry Burst)` — Latios** *(Eon Duo Partner: **Latias**)*
   - Scales with the number of **unique Dragon-type (`Yache`) species** on the active 5-member team (`1..5` unique species, similar to `Helper Boost`), collecting Self Berries + each teammate's Berries:
     - `Lv.1`: `12+1` | `14+1` | `18+1` | `18+2` | `20+2`
     - `Lv.2`: `21+1` | `24+1` | `29+1` | `30+2` | `33+2`
     - `Lv.3`: `29+1` | `29+2` | `35+2` | `37+3` | `41+3`
     - `Lv.4`: `38+1` | `39+2` | `42+3` | `45+4` | `49+4`
     - `Lv.5`: `43+2` | `44+3` | `48+4` | `49+5` | `53+5`
     - `Lv.6`: `48+3` | `50+4` | `55+4` | `55+5` | `58+5`
   - **Eon Duo Resonance (Latias `#380` on Team)**: Adds **`+2 / +4 / +6 / +8 / +9 / +10`** extra Self Berries per proc across `Lv.1–6`. Never alters base trigger rate.

2. **`Heal Pulse (Energizing Cheer S)` — Latias** *(Eon Duo Partner: **Latios**)*
   - Restores Energy to **2 random teammates** (heavily weighted toward the 2 lowest-Energy allies: `87.75%` 1st lowest, `54.06%` 2nd lowest) AND grants instant **Extra Helps** from those 2 targets.
   - **Energy per target (`Lv.1–6`)**: `6 / 8 / 10 / 13 / 17 / 22` per target (`12 / 16 / 20 / 26 / 34 / 44` total across 2 targets; expected share per team member = `2/5` of per-target heal per proc).
   - **Extra Helps per target (`Lv.1–6`)**:
     - Base (without Latios): **`1 / 2 / 2 / 3 / 4 / 4`** helps/target (`2..8` total helps).
     - **Eon Duo Resonance (Latios `#381` on Team)**: **`+1 / +1 / +2 / +2 / +2 / +3`** -> **`2 / 3 / 4 / 5 / 6 / 7`** helps/target (`4..14` total helps). Never alters base trigger rate.

3. **`Psystrike (Berry Zone)` — Mewtwo**
   - **Direct Snorlax Strength (`Lv.1–6`)**: **`1,408 / 2,002 / 2,762 / 3,813 / 5,264 / 7,274`**.
   - **Mago Berry Zone Buff (`Lv.1–6`)**: Increases all **Mago Berry** strength collected by the team by **`+0.6% / +0.8% / +1.0% / +1.2% / +1.6% / +2.0%`** per trigger, stacking cumulatively up to a **`+24%` hard cap** for the entire week (persists even after swapping Mewtwo out).
   - 7-day average bonus model: $T_{\text{cap}} = \min\left(7,\; \frac{24}{P \cdot b}\right)$, $B_{\text{avg}} = \frac{\frac{1}{2}\min(24, P \cdot b \cdot T_{\text{cap}})\cdot T_{\text{cap}} + 24(7 - T_{\text{cap}})}{7}$.

4. **`Versatile (Metronome)` — Mew** *(All-Specialty Mythical)*
   - Uses **Eureka Seeds (Mew)** to unlock, switch, and lock among **13 selectable Main Skills** without resetting Main Skill Level.
   - **Dynamic Base Skill Trigger Rate (`getMewBaseSkillRate`)**:
     - **`6.40%`**: `Charge Strength S`, `Charge Strength S (Random)`, `Charge Energy S`
     - **`4.39%`**: `Energizing Cheer S`
     - **`4.00%`**: `Charge Strength M`, `Dream Shard Magnet S`, `Extra Helpful S`, `Ingredient Magnet S`, `Cooking Power-Up S`, `Metronome`, `Tasty Chance S`
     - **`3.37%`**: `Energy for Everyone S`
     - **`2.84%`**: `Berry Burst`

5. **`Bad Dreams (Charge Strength M)` — Darkrai** *(All-Specialty Mythical)*
   - **Direct Snorlax Strength (`Lv.1–7`)**: **`2,640 / 3,753 / 5,178 / 7,149 / 9,870 / 13,638 / 18,515`**.
   - **Energy Drain**: Reduces Energy of every **non-Dark-type (`non-Wiki` berry)** teammate by **`-12` Energy** per trigger (`0` drain on Dark-type teammates).

6. **`Lunar Blessing (Energy for Everyone S)` — Cresselia**
   - **Team Energy (`Lv.1–6`)**: **`+3 / +4 / +5 / +7 / +9 / +11`** Energy to all 5 team members.
   - **Berry Burst by unique Psychic-type (`Mago`) species (`1..5`)**:
     - `Lv.1`: `5+1` | `7+1` | `9+1` | `12+1` | `14+2`
     - `Lv.2`: `9+1` | `12+1` | `15+1` | `16+2` | `19+3`
     - `Lv.3`: `13+1` | `17+1` | `18+2` | `20+3` | `24+4`
     - `Lv.4`: `17+1` | `19+2` | `25+2` | `28+3` | `29+5`
     - `Lv.5`: `21+1` | `24+2` | `27+3` | `28+5` | `30+7`
     - `Lv.6`: `25+1` | `29+2` | `30+4` | `31+6` | `32+9`

7. **`Helper Boost` — Raikou (Electric), Entei (Fire), Suicune (Water)**
   - Instantly grants helps from **all 5 team members**.
   - Base (`Lv.1–6`): **`2 / 3 / 3 / 4 / 4 / 5`** helps/member; scales with `1..5` unique same-type species on the team (at `Lv.6`: **`5 / 6 / 8 / 9 / 11`** helps/member = up to `55` instant helps per trigger).

8. **`Berry Juice (Energy for Everyone S)` — Shuckle**
   - **Team Energy (`Lv.1–6`)**: **`+5 / +7 / +9 / +11.4 / +15 / +18.1`** Energy to all 5 team members.
   - **Bonus Item**: **`18.5%` chance** per trigger to also produce `x1` Berry Juice item.

---

### Category B: Energy Recovery Skills (5 Skills)

| Main Skill | Users | Lv.1 | Lv.2 | Lv.3 | Lv.4 | Lv.5 | Lv.6 | Target & Special Mechanics |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`Energy for Everyone S`** | Wigglytuff, Chansey, Blissey, Gardevoir, Torterra, Sylveon, Pawmot | `5` | `7` | `9` | `11.4` | `15` | `18.1` | Restores Energy to all 5 team members. |
| **`Energizing Cheer S`** | Slowbro, Slowking, Wobbuffet, Leafeon, Comfey, Ninetales | `12` | `15` | `20` | `25` | `33` | `44` | 1 random teammate (`65%` lowest-Energy ally, `8.75%` each other). |
| **`Nuzzle (Energizing Cheer S)`** | Togedemaru | `9` | `12` | `16` | `20` | `27` | `35` | 1 random teammate + lucky **Teammate Main Skill Activation** ($P_{\text{act}} = 1 - (1 - P_{\text{targetRate}})^{\text{SkillLv}}$). |
| **`Charge Energy S`** | Raticate, Arbok, Victreebel, Dodrio, Marowak, Dragonite, Quagsire, Tyranitar, Blaziken, Aggron, Altaria, Whimsicott, Skeledirge, Cetitan, Clodsire | `12` | `16.2` | `21.2` | `26.6` | `33.6` | `43.4` | Restores Energy to self only. |
| **`Moonlight (Charge Energy S)`** | Umbreon *(not Clefable)* | `12` | `16.2` | `21.2` | `26.6` | `33.6` | `43.4` | Self heal + `45%` Great Success to heal 1 random teammate (`6.3 / 7.7 / 10.1 / 13 / 17.2 / 22.8`). |

---

### Category C: Direct Strength, Stockpile, Berry Burst & Extra Helpful Skills (7 Skills)

| Main Skill | Users | Lv.1 | Lv.2 | Lv.3 | Lv.4 | Lv.5 | Lv.6 | Lv.7 | Notes |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`Charge Strength S` (Fixed)** | Raichu, Dugtrio, Golduck, Primeape, Golem, Farfetch'd, Gengar, Meganium, Typhlosion, Feraligatr, Flygon, Shuppet, Banette, Toxicroak, Abomasnow, Gourgeist, Vikavolt, Bewear, Amoonguss | `400` | `569` | `785` | `1,083` | `1,496` | `2,066` | `3,212` | Multiplied by Area Bonus. |
| **`Charge Strength S` (Random Avg)** | Variable variant (`min~max` avg) | `500` | `711.5` | `981.5` | `1,354` | `1,870` | `2,582.5` | `4,015` | Range `200~800` up to `1,606~6,424`. |
| **`Stockpile (Charge Strength S)`** | Drifblim | `640` | `910` | `1,256` | `1,734` | `2,394` | `3,308` | `4,805` | Expected Strength/trigger across Stockpile (max 10 stacks) & Spit Up. |
| **`Charge Strength M`** | Pinsir, Ampharos, Sudowoodo, Espeon, Houndour, Houndoom, Absol, Noivern, Quaquaval, Tinkaton | `880` | `1,251` | `1,726` | `2,383` | `3,290` | `4,546` | `6,858` | Multiplied by Area Bonus. |
| **`Berry Burst`** | Sceptile, Infernape, Braviary | `11+1` | `14+2` | `21+2` | `24+3` | `27+4` | `30+5` | — | Self Berries + each of the 4 teammates' Berries. |
| **`Disguise (Berry Burst)`** | Mimikyu | `8+1` | `10+2` | `15+2` | `17+3` | `19+4` | `21+5` | — | **Once-per-day `3x` Great Success (`18.5%`/proc)** in both Solo & Team: $P_{\text{eff}} = P + 2(1 - (1 - 0.185)^P)$. |
| **`Extra Helpful S`** | Arcanine, Jolteon, Empoleon, Spiritomb, Gallade, Alolan Ninetales | `6` | `7` | `8` | `9` | `10` | `11` | `12` | Instant helps from 1 random teammate. |

---

### Category D: Ingredient, Cooking, Pot Capacity, Tasty Chance & Plus/Minus Skills (9 Skills)

| Main Skill | Users | Component | Lv.1 | Lv.2 | Lv.3 | Lv.4 | Lv.5 | Lv.6 | Lv.7 | Special Mechanics |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`Ingredient Magnet S`** | Venusaur, Charizard, Blastoise, Butterfree, Onix, Kangaskhan, Vaporeon, Xatu, Steelix, Slaking, Walrein | Random Ing | `6` | `8` | `11` | `14` | `17` | `21` | `24` | Drawn uniformly across unlocked ingredients. |
| **`Present (Ingredient Magnet S)`** | Delibird | Random Ing | `4` | `6` | `8` | `10` | `12` | `15` | `17` | Also `33.33%` chance to award `4` candies. |
| **`Plus (Ingredient Magnet S)`** | Plusle, Toxtricity (Amped) | Base / Paired Slot A | `5` / `+6` | `7` / `+7` | `9` / `+9` | `11` / `+10` | `13` / `+12` | `16` / `+13` | `18` / `+14` | Extra Slot A (Lv.1) ingredient triggers when `2+` active `Plus`/`Minus` helpers are on team. |
| **`Minus (Cooking Power-Up S)`** | Minun, Toxtricity (Low Key) | Base Pot / Paired En | `+5` / `+8` | `+7` / `+10` | `+9` / `+13` | `+12` / `+17` | `+16` / `+23` | `+20` / `+30` | `+24` / `+35` | Random-ally Energy recovery triggers when `2+` active `Plus`/`Minus` helpers are on team. |
| **`Bulk Up (Cooking Assist S)`** | Heracross | Random Ing / Tasty% | `6` / `+1%` | `8` / `+2%` | `11` / `+2%` | `14` / `+3%` | `17` / `+3%` | `21` / `+4%` | `24` / `+5%` | Hybrid Ingredient Magnet + Extra Tasty Crit Chance. |
| **`Mystical Fire (Cooking Advance S)`** | Mismagius | Pot / Tasty% | `+7` / `+1%` | `+10` / `+2%` | `+12` / `+2%` | `+17` / `+3%` | `+22` / `+3%` | `+27` / `+4%` | `+31` / `+5%` | Hybrid Pot Expansion + Extra Tasty Crit Chance. |
| **`Cooking Power-Up S`** | Flareon, Salamence, Luxray, Magnezone, Glaceon, Tyrantrum, Meowscarada | Pot Capacity | `+7` | `+10` | `+12` | `+17` | `+22` | `+27` | `+31` | Expands next meal's Pot Capacity. |
| **`Tasty Chance S`** | Swampert, Weavile, Dedenne, Drampa, Cramorant, Spheal (Holiday) | Extra Tasty% | `+4%` | `+5%` | `+6%` | `+7%` | `+8%` | `+10%` | — | Stacks up to `+70%` bonus until Extra Tasty meal or site change. |
| **`Ingredient Draw S` / `Hyper Cutter` / `Super Luck`** | **Base**: Sandslash, Crustle, Ribombee, Hawlucha; **Hyper Cutter**: Mawile; **Super Luck**: Honchkrow | Drawn Ing | `5` | `6` | `8` | `11` | `13` | `16` | `18` | **Hyper Cutter**: `16.67%` chance for `2x` (`10..36`). **Super Luck**: `86%` ing + fixed **`4,000` (`11.2%`)** & **`20,000` (`2.8%`)** Dream Shards (`1,008` expected/proc) at **all levels**. |

---

### Category E: Dream Shards, Skill Copy & Metronome Skills (3 Skills)

| Main Skill | Users | Lv.1 | Lv.2 | Lv.3 | Lv.4 | Lv.5 | Lv.6 | Lv.7 | Lv.8 | Special Mechanics |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`Dream Shard Magnet S`** | Persian *(Kantonian only)*, Sableye, Swalot, Musharna | `240` | `340` | `480` | `670` | `920` | `1,260` | `1,800` | `2,500` | Fixed variant shown; Variable (`#1~#2`) averages `300 / 425 / 600 / 837.5 / 1,150 / 1,575 / 2,250 / 2,875`. |
| **`Aura Sphere (Dream Shard Magnet S)`** | Lucario | `240` / `200` | `340` / `285` | `480` / `393` | `670` / `542` | `920` / `748` | `1,260` / `1,033` | `1,800` / `1,501` | `2,500` / `2,042` | Grants both Dream Shards (`240..2,500`) and direct Snorlax Strength (`200..2,042`). |
| **`Transform` / `Mimic (Skill Copy)` & `Metronome`** | **Transform**: Ditto; **Mimic**: Mr. Mime; **Metronome**: Clefable, Togekiss | — | — | — | — | — | — | — | — | `Skill Copy` copies 1 random teammate's Main Skill at the copier's skill level (modeled as avg of other 4 teammates); `Metronome` triggers a random eligible Main Skill. |
