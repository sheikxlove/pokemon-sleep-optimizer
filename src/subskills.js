// ============================================================================
// src/subskills.js
// Central Subskill Definitions & Metadata for Pokémon Sleep
// ============================================================================

export const SUBSKILLS_DATA = [
  {
    name: "Energy Recovery Bonus",
    acronym: "ERB",
    tier: "gold",
    category: "Bonus",
    description: "Multiplies Energy restored to the team from sleep sessions by 1.14x (team sleep recovery capped at 100%; the Pokémon with ERB wakes up at 105% Energy).",
    energyMultiplierSingle: 1.14,
    energyMultiplierCapped: 1.28,
    maxStackMultiplier: 1.28,
    selfWakeCap: 105,
    teamWakeCap: 100
  },
  {
    name: "Berry Finding S",
    acronym: "BFS",
    tier: "gold",
    category: "Production",
    description: "Increases the number of Berries the Pokémon finds at one time by 1."
  },
  {
    name: "Helping Bonus",
    acronym: "HB",
    tier: "gold",
    category: "Speed & Support",
    description: "Increases the helping speed of all Pokémon on the team by 5% (up to 25% team cap)."
  },
  {
    name: "Skill Level Up M",
    acronym: "SLUM",
    tier: "gold",
    category: "Skill",
    description: "Increases the level of the Pokémon's Main Skill by 2."
  },
  {
    name: "Sleep EXP Bonus",
    acronym: "SleepEXP",
    tier: "gold",
    category: "Bonus",
    description: "Increases EXP earned by all Pokémon on the team from sleep sessions by 14%."
  },
  {
    name: "Dream Shard Bonus",
    acronym: "DSB",
    tier: "gold",
    category: "Bonus",
    description: "Increases Dream Shards obtained from research by 6%."
  },
  {
    name: "Research EXP Bonus",
    acronym: "ResEXP",
    tier: "gold",
    category: "Bonus",
    description: "Increases Research EXP obtained from research by 6%."
  },
  {
    name: "Helping Speed M",
    acronym: "HSM",
    tier: "silver",
    category: "Speed & Support",
    description: "Increases the helping speed of the Pokémon by 14%."
  },
  {
    name: "Helping Speed S",
    acronym: "HSS",
    tier: "white",
    category: "Speed & Support",
    description: "Increases the helping speed of the Pokémon by 7%."
  },
  {
    name: "Ingredient Finder M",
    acronym: "IFM",
    tier: "silver",
    category: "Production",
    description: "Increases the chance of finding ingredients by 36%."
  },
  {
    name: "Ingredient Finder S",
    acronym: "IFS",
    tier: "white",
    category: "Production",
    description: "Increases the chance of finding ingredients by 18%."
  },
  {
    name: "Skill Trigger M",
    acronym: "STM",
    tier: "silver",
    category: "Skill",
    description: "Increases the chance of the Pokémon's Main Skill being triggered by 36%."
  },
  {
    name: "Skill Trigger S",
    acronym: "STS",
    tier: "white",
    category: "Skill",
    description: "Increases the chance of the Pokémon's Main Skill being triggered by 18%."
  },
  {
    name: "Skill Level Up S",
    acronym: "SLUS",
    tier: "silver",
    category: "Skill",
    description: "Increases the level of the Pokémon's Main Skill by 1."
  },
  {
    name: "Inventory Up L",
    acronym: "InvL",
    tier: "silver",
    category: "Inventory",
    description: "Increases the maximum number of items the Pokémon can carry by 18."
  },
  {
    name: "Inventory Up M",
    acronym: "InvM",
    tier: "silver",
    category: "Inventory",
    description: "Increases the maximum number of items the Pokémon can carry by 12."
  },
  {
    name: "Inventory Up S",
    acronym: "InvS",
    tier: "white",
    category: "Inventory",
    description: "Increases the maximum number of items the Pokémon can carry by 6."
  }
];

export const ALL_SUBSKILL_NAMES = SUBSKILLS_DATA.map(s => s.name);

export const SUBSKILL_DEFINITIONS = Object.fromEntries(
  SUBSKILLS_DATA.map(s => [s.name, s])
);

export const SUBSKILL_ACRONYMS = {
  ...Object.fromEntries(SUBSKILLS_DATA.map(s => [s.name, s.acronym])),
  "Sleep EXP Bonus": "SleepEXP",
  "Research EXP Bonus": "ResEXP"
};

export const SUBSKILL_SHORT_CODES = {
  ...Object.fromEntries(SUBSKILLS_DATA.map(s => [s.name, s.acronym])),
  "Sleep EXP Bonus": "SEB",
  "Research EXP Bonus": "REB"
};

export const SUBSKILL_TIERS = Object.fromEntries(
  SUBSKILLS_DATA.map(s => [s.name, s.tier])
);

export const GOLD_SUBSKILLS = new Set(
  SUBSKILLS_DATA.filter(s => s.tier === 'gold').map(s => s.name)
);

export const SILVER_SUBSKILLS = new Set(
  SUBSKILLS_DATA.filter(s => s.tier === 'silver').map(s => s.name)
);

export const WHITE_SUBSKILLS = new Set(
  SUBSKILLS_DATA.filter(s => s.tier === 'white').map(s => s.name)
);

export const SUBSKILL_GROUPS = {
  "Production": ["Berry Finding S", "Ingredient Finder M", "Ingredient Finder S"],
  "Speed & Support": ["Helping Bonus", "Helping Speed M", "Helping Speed S"],
  "Skill": ["Skill Trigger M", "Skill Trigger S", "Skill Level Up M", "Skill Level Up S"],
  "Inventory": ["Inventory Up L", "Inventory Up M", "Inventory Up S"],
  "Bonus": ["Energy Recovery Bonus", "Sleep EXP Bonus", "Research EXP Bonus", "Dream Shard Bonus"]
};

export const SUBSKILL_TIER_STYLES = {
  "gold": { bg: '#fef08a', border: '#ca8a04', text: '#854d0e', badgeCls: 'sub-gold', mobCls: 'mob-sub-gold' },
  "silver": { bg: '#e2e8f0', border: '#94a3b8', text: '#334155', badgeCls: 'sub-silver', mobCls: 'mob-sub-silver' },
  "white": { bg: '#ffffff', border: '#cbd5e1', text: '#475569', badgeCls: 'sub-white', mobCls: 'mob-sub-white' }
};

/**
 * Returns the effective team sleep energy multiplier and morning wake baseline
 * given an active ERB count across the team, whether this specific Pokémon has ERB,
 * and its nature Energy Recovery multiplier (e.g. 0.88 for -Energy natures).
 * - Only the Pokémon with ERB can wake up with 105% energy.
 * - Teammates without ERB are capped at 100% (or 88% for -Energy nature when erbCount === 0).
 */
export function calculateSleepEnergyMultiplier(erbCount = 0, selfHasERB = false, natureEnergyMult = 1.0) {
  if (erbCount <= 0) {
    const base = natureEnergyMult < 1.0 ? Math.round(100 * natureEnergyMult) : 100;
    return { multiplier: 1.0, baselineEnergy: base, selfBaselineEnergy: base, teamBaselineEnergy: 100, bonusEnergy: 0 };
  }
  const mult = Number(Math.min(1.70, 1 + 0.14 * erbCount).toFixed(2));
  const selfBase = selfHasERB ? 105 : 100;
  return {
    multiplier: mult,
    baselineEnergy: selfBase,
    selfBaselineEnergy: 105,
    teamBaselineEnergy: 100,
    bonusEnergy: selfHasERB ? 5 : 0
  };
}

