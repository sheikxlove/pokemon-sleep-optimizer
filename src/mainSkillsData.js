export const MAIN_SKILLS_DATA = 
[
  {
    "skill_name": "Charge Strength S",
    "skill_variant": "#",
    "release_date": "2024-08-01",
    "description": "Increases Snorlax's Strength by (#1)",
    "is_complex": false,
    "components": [
      {
        "component_name": "Strength (Fixed)",
        "target": "all",
        "metric_type": "strength",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 400, "raw_text": "400"},
          {"level": 2, "value": 569, "raw_text": "569"},
          {"level": 3, "value": 785, "raw_text": "785"},
          {"level": 4, "value": 1083, "raw_text": "1,083"},
          {"level": 5, "value": 1496, "raw_text": "1,496"},
          {"level": 6, "value": 2066, "raw_text": "2,066"},
          {"level": 7, "value": 3212, "raw_text": "3,212"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Charge Strength M",
    "skill_variant": null,
    "release_date": "2024-08-01",
    "description": "Increases Snorlax's Strength by (#1)",
    "is_complex": false,
    "components": [
      {
        "component_name": "Strength (Fixed)",
        "target": "all",
        "metric_type": "strength",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 880, "raw_text": "880"},
          {"level": 2, "value": 1251, "raw_text": "1,251"},
          {"level": 3, "value": 1726, "raw_text": "1,726"},
          {"level": 4, "value": 2383, "raw_text": "2,383"},
          {"level": 5, "value": 3290, "raw_text": "3,290"},
          {"level": 6, "value": 4546, "raw_text": "4,546"},
          {"level": 7, "value": 6858, "raw_text": "6,858"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Charge Strength S",
    "skill_variant": "#1 ~ #2",
    "release_date": "2024-08-01",
    "description": "Increases Snorlax's Strength by anywhere from (#1) to (#2)",
    "is_complex": true,
    "components": [
      {
        "component_name": "Strength (Ranged)",
        "target": "all",
        "metric_type": "strength",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": {"min": 200, "max": 800}, "raw_text": "200 ~ 800"},
          {"level": 2, "value": {"min": 285, "max": 1138}, "raw_text": "285 ~ 1,138"},
          {"level": 3, "value": {"min": 393, "max": 1570}, "raw_text": "393 ~ 1,570"},
          {"level": 4, "value": {"min": 542, "max": 2166}, "raw_text": "542 ~ 2,166"},
          {"level": 5, "value": {"min": 748, "max": 2992}, "raw_text": "748 ~ 2,992"},
          {"level": 6, "value": {"min": 1033, "max": 4132}, "raw_text": "1,033 ~ 4,132"},
          {"level": 7, "value": {"min": 1606, "max": 6424}, "raw_text": "1,606 ~ 6,424"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Bad Dreams",
    "skill_variant": "Charge Strength M",
    "release_date": "2025-04-07",
    "description": "Increases Snorlax's Strength by (#1), but at the same time, reduces the Energy of helper Pokémon on your team that aren't Dark type by (#).",
    "is_complex": true,
    "components": [
      {
        "component_name": "Strength (Fixed)",
        "target": "all",
        "metric_type": "strength",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 2640, "raw_text": "2,640"},
          {"level": 2, "value": 3753, "raw_text": "3,753"},
          {"level": 3, "value": 5178, "raw_text": "5,178"},
          {"level": 4, "value": 7149, "raw_text": "7,149"},
          {"level": 5, "value": 9870, "raw_text": "9,870"},
          {"level": 6, "value": 13638, "raw_text": "13,638"},
          {"level": 7, "value": 18515, "raw_text": "18,515"}
        ]
      },
      {
        "component_name": "Energy Recovery (Static)",
        "target": "team",
        "metric_type": "energy",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": -12, "raw_text": "-12"},
          {"level": 2, "value": -12, "raw_text": "-12"},
          {"level": 3, "value": -12, "raw_text": "-12"},
          {"level": 4, "value": -12, "raw_text": "-12"},
          {"level": 5, "value": -12, "raw_text": "-12"},
          {"level": 6, "value": -12, "raw_text": "-12"},
          {"level": 7, "value": -12, "raw_text": "-12"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Aura Sphere",
    "skill_variant": "Dream Shard Magnet S",
    "release_date": "2026-08-06",
    "description": "Obtain (#1) Dream Shards Also increases Snorlax's Strength by (#).",
    "is_complex": true,
    "components": [
      {
        "component_name": "Strength (Fixed)",
        "target": "all",
        "metric_type": "strength",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 200, "raw_text": "200"},
          {"level": 2, "value": 285, "raw_text": "285"},
          {"level": 3, "value": 393, "raw_text": "393"},
          {"level": 4, "value": 542, "raw_text": "542"},
          {"level": 5, "value": 748, "raw_text": "748"},
          {"level": 6, "value": 1033, "raw_text": "1,033"},
          {"level": 7, "value": 1501, "raw_text": "1,501"},
          {"level": 8, "value": 2042, "raw_text": "2,042"}
        ]
      },
      {
        "component_name": "Dream Shards (Fixed)",
        "target": "all",
        "metric_type": "dream_shards",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 240, "raw_text": "240"},
          {"level": 2, "value": 340, "raw_text": "340"},
          {"level": 3, "value": 480, "raw_text": "480"},
          {"level": 4, "value": 670, "raw_text": "670"},
          {"level": 5, "value": 920, "raw_text": "920"},
          {"level": 6, "value": 1260, "raw_text": "1,260"},
          {"level": 7, "value": 1800, "raw_text": "1,800"},
          {"level": 8, "value": 2500, "raw_text": "2,500"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Dream Shard Magnet S",
    "skill_variant": "#",
    "release_date": "2024-08-01",
    "description": "Obtain (#1) Dream Shards",
    "is_complex": false,
    "components": [
      {
        "component_name": "Dream Shards (Fixed)",
        "target": "all",
        "metric_type": "dream_shards",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 240, "raw_text": "240"},
          {"level": 2, "value": 340, "raw_text": "340"},
          {"level": 3, "value": 480, "raw_text": "480"},
          {"level": 4, "value": 670, "raw_text": "670"},
          {"level": 5, "value": 920, "raw_text": "920"},
          {"level": 6, "value": 1260, "raw_text": "1,260"},
          {"level": 7, "value": 1800, "raw_text": "1,800"},
          {"level": 8, "value": 2500, "raw_text": "2,500"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Dream Shard Magnet S",
    "skill_variant": "#1 ~ #2",
    "release_date": "2024-08-01",
    "description": "Obtain (#1) to (#2) Dream Shards.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Dream Shards (Ranged)",
        "target": "all",
        "metric_type": "dream_shards",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": {"min": 120, "max": 480}, "raw_text": "120 ~ 480"},
          {"level": 2, "value": {"min": 170, "max": 680}, "raw_text": "170 ~ 680"},
          {"level": 3, "value": {"min": 240, "max": 960}, "raw_text": "240 ~ 960"},
          {"level": 4, "value": {"min": 335, "max": 1340}, "raw_text": "335 ~ 1,340"},
          {"level": 5, "value": {"min": 460, "max": 1840}, "raw_text": "460 ~ 1,840"},
          {"level": 6, "value": {"min": 630, "max": 2520}, "raw_text": "630 ~ 2,520"},
          {"level": 7, "value": {"min": 900, "max": 3600}, "raw_text": "900 ~ 3,600"},
          {"level": 8, "value": {"min": 1150, "max": 4600}, "raw_text": "1,150 ~ 4,600"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Energizing Cheer S",
    "skill_variant": null,
    "release_date": "2024-08-01",
    "description": "Restores (#1) Energy to one random Pokémon on your team",
    "is_complex": true,
    "components": [
      {
        "component_name": "Energy Recovery",
        "target": "random_ally",
        "metric_type": "energy",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 12, "raw_text": "+12"},
          {"level": 2, "value": 15, "raw_text": "+15"},
          {"level": 3, "value": 20, "raw_text": "+20"},
          {"level": 4, "value": 25, "raw_text": "+25"},
          {"level": 5, "value": 33, "raw_text": "+33"},
          {"level": 6, "value": 44, "raw_text": "+44"}
        ]
      },
      {
        "component_name": "Target Weighting",
        "target": "team",
        "metric_type": "energy",
        "data_classification": "Derived",
        "levels": [
          {
            "level": 6,
            "value": {
              "lowest_energy": {"chance": 65},
              "other_ranks": {"chance": 8.75}
            },
            "raw_text": "65% lowest energy Pokémon; 8.75% each of the other 4"
          }
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Nuzzle",
    "skill_variant": "Energizing Cheer S",
    "release_date": "2025-10-02",
    "description": "Restores (#1) Energy to one random Pokémon on your team. With luck, also activates that Pokémon's Main Skill.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Energy Recovery",
        "target": "random_ally",
        "metric_type": "energy",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 9, "raw_text": "+9"},
          {"level": 2, "value": 12, "raw_text": "+12"},
          {"level": 3, "value": 16, "raw_text": "+16"},
          {"level": 4, "value": 20, "raw_text": "+20"},
          {"level": 5, "value": 27, "raw_text": "+27"},
          {"level": 6, "value": 35, "raw_text": "+35"}
        ]
      },
      {
        "component_name": "Target Weighting",
        "target": "team",
        "metric_type": "energy",
        "data_classification": "Derived",
        "levels": [
          {
            "level": 6,
            "value": {
              "lowest_energy": {"chance": 65},
              "other_ranks": {"chance": 8.75}
            },
            "raw_text": "65% lowest energy Pokémon; 8.75% each of the other 4"
          }
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null,
      "activates_target_skill": true
    }
  },
  {
    "skill_name": "Charge Energy S",
    "skill_variant": null,
    "release_date": "2024-08-01",
    "description": "Restores (#1) Energy to the user.",
    "is_complex": false,
    "components": [
      {
        "component_name": "Energy Recovery",
        "target": "self",
        "metric_type": "energy",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 12, "raw_text": "+12"},
          {"level": 2, "value": 16.2, "raw_text": "+16.2"},
          {"level": 3, "value": 21.2, "raw_text": "+21.2"},
          {"level": 4, "value": 26.6, "raw_text": "+26.6"},
          {"level": 5, "value": 33.6, "raw_text": "+33.6"},
          {"level": 6, "value": 43.4, "raw_text": "+43.4"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Energy for Everyone S",
    "skill_variant": null,
    "release_date": "2024-08-01",
    "description": "Restores (#1) Energy to each helper Pokémon on your team.",
    "is_complex": false,
    "components": [
      {
        "component_name": "Energy Recovery",
        "target": "team",
        "metric_type": "energy",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 5, "raw_text": "+5"},
          {"level": 2, "value": 7, "raw_text": "+7"},
          {"level": 3, "value": 9, "raw_text": "+9"},
          {"level": 4, "value": 11.4, "raw_text": "+11.4"},
          {"level": 5, "value": 15, "raw_text": "+15"},
          {"level": 6, "value": 18.1, "raw_text": "+18.1"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Extra Helpful S",
    "skill_variant": null,
    "release_date": "2024-08-01",
    "description": "Instantly gets you × (#1) the usual help from a helper Pokémon.",
    "is_complex": false,
    "components": [
      {
        "component_name": "Extra Helps (Berry or Ingredient)",
        "target": "self",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 6, "raw_text": "6"},
          {"level": 2, "value": 7, "raw_text": "7"},
          {"level": 3, "value": 8, "raw_text": "8"},
          {"level": 4, "value": 9, "raw_text": "9"},
          {"level": 5, "value": 10, "raw_text": "10"},
          {"level": 6, "value": 11, "raw_text": "11"},
          {"level": 7, "value": 12, "raw_text": "12"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Skillful Help S",
    "skill_variant": "Extra Helpful S",
    "release_date": "2026-12-07",
    "description": "Instantly gets you × (#1) the usual help from a helper Pokémon. If you're lucky, that Pokémon will also gain a main skill activation bonus.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Extra Helps (Berry or Ingredient)",
        "target": "random_ally",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 3, "raw_text": "3"},
          {"level": 2, "value": 3, "raw_text": "3"},
          {"level": 3, "value": 4, "raw_text": "4"},
          {"level": 4, "value": 4, "raw_text": "4"},
          {"level": 5, "value": 5, "raw_text": "5"},
          {"level": 6, "value": 6, "raw_text": "6"},
          {"level": 7, "value": 7, "raw_text": "7"}
        ]
      },
      {
        "component_name": "Main Skill Activation Bonus",
        "target": "random_ally",
        "metric_type": "skill_activation_rolls",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 1, "raw_text": "1"},
          {"level": 2, "value": 2, "raw_text": "2"},
          {"level": 3, "value": 2, "raw_text": "2"},
          {"level": 4, "value": 3, "raw_text": "3"},
          {"level": 5, "value": 4, "raw_text": "4"},
          {"level": 6, "value": 5, "raw_text": "5"},
          {"level": 7, "value": 6, "raw_text": "6"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": "P(target triggers) = 1 - (1 - p_target)^k where k = [1, 2, 2, 3, 4, 5, 6] for Lv.1-7"
    }
  },
  {
    "skill_name": "Ingredient Magnet S",
    "skill_variant": null,
    "release_date": "2024-08-01",
    "description": "Gets you (#1) ingredients chosen at random.",
    "is_complex": false,
    "components": [
      {
        "component_name": "Ingredient Magnet",
        "target": "all",
        "metric_type": "ingredients",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 6, "raw_text": "6"},
          {"level": 2, "value": 8, "raw_text": "8"},
          {"level": 3, "value": 11, "raw_text": "11"},
          {"level": 4, "value": 14, "raw_text": "14"},
          {"level": 5, "value": 17, "raw_text": "17"},
          {"level": 6, "value": 21, "raw_text": "21"},
          {"level": 7, "value": 24, "raw_text": "24"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Disguise",
    "skill_variant": "Berry Burst",
    "release_date": "2024-10-28",
    "description": "Gets (#) Berries plus (#) of each of the Berries other Pokémon on your team collect.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Berry Burst (Can Crit)",
        "target": "all",
        "metric_type": "berries",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": {"base": 8, "team_bonus": 1}, "raw_text": "8 + 1"},
          {"level": 2, "value": {"base": 10, "team_bonus": 2}, "raw_text": "10 + 2"},
          {"level": 3, "value": {"base": 15, "team_bonus": 2}, "raw_text": "15 + 2"},
          {"level": 4, "value": {"base": 17, "team_bonus": 3}, "raw_text": "17 + 3"},
          {"level": 5, "value": {"base": 19, "team_bonus": 4}, "raw_text": "19 + 4"},
          {"level": 6, "value": {"base": 21, "team_bonus": 5}, "raw_text": "21 + 5"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": true,
      "crit_multiplier": 3,
      "trigger_probability_derived": 18.5,
      "notes": "Can only crit once per day"
    }
  },
  {
    "skill_name": "Berry Juice",
    "skill_variant": "Energy for Everyone S",
    "release_date": null,
    "description": null,
    "is_complex": true,
    "components": [
      {
        "component_name": "Energy Recovery",
        "target": "team",
        "metric_type": "energy",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 5, "raw_text": "+5"},
          {"level": 2, "value": 7, "raw_text": "+7"},
          {"level": 3, "value": 9, "raw_text": "+9"},
          {"level": 4, "value": 11.4, "raw_text": "+11.4"},
          {"level": 5, "value": 15, "raw_text": "+15"},
          {"level": 6, "value": 18.1, "raw_text": "+18.1"}
        ]
      },
      {
        "component_name": "Extra Items (By Chance)",
        "target": "all",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": {"item": "drink", "count": 1}, "raw_text": "x1"},
          {"level": 2, "value": {"item": "drink", "count": 1}, "raw_text": "x1"},
          {"level": 3, "value": {"item": "drink", "count": 1}, "raw_text": "x1"},
          {"level": 4, "value": {"item": "drink", "count": 1}, "raw_text": "x1"},
          {"level": 5, "value": {"item": "drink", "count": 1}, "raw_text": "x1"},
          {"level": 6, "value": {"item": "drink", "count": 1}, "raw_text": "x1"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": 18.5
    }
  },
  {
    "skill_name": "Berry Burst",
    "skill_variant": null,
    "release_date": "2025-01-20",
    "description": "Gets (#) Berries plus (#) of each of the Berries other Pokémon on your team collect.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Berry Burst",
        "target": "all",
        "metric_type": "berries",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": {"base": 11, "team_bonus": 1}, "raw_text": "11 + 1"},
          {"level": 2, "value": {"base": 14, "team_bonus": 2}, "raw_text": "14 + 2"},
          {"level": 3, "value": {"base": 21, "team_bonus": 2}, "raw_text": "21 + 2"},
          {"level": 4, "value": {"base": 24, "team_bonus": 3}, "raw_text": "24 + 3"},
          {"level": 5, "value": {"base": 27, "team_bonus": 4}, "raw_text": "27 + 4"},
          {"level": 6, "value": {"base": 30, "team_bonus": 5}, "raw_text": "30 + 5"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Ingredient Draw S",
    "skill_variant": null,
    "release_date": "2025-11-06",
    "description": "Gets (#) of one type of ingredient chosen randomly from a specific selection of ingredients. (Quantities and probabilities are accurate; specific ingredients vary by Pokémon.)",
    "is_complex": true,
    "components": [
      {
        "component_name": "Ingredient Draw",
        "target": "all",
        "metric_type": "ingredients",
        "data_classification": "Derived",
        "levels": [
          {"level": 1, "value": [{"item": "Soft Potato", "count": 5, "probability": 33.33}, {"item": "Pure Oil", "count": 5, "probability": 33.33}, {"item": "Glossy Avocado", "count": 5, "probability": 33.33}], "raw_text": "x5 each 33.33%"},
          {"level": 2, "value": [{"item": "Soft Potato", "count": 6, "probability": 33.33}, {"item": "Pure Oil", "count": 6, "probability": 33.33}, {"item": "Glossy Avocado", "count": 6, "probability": 33.33}], "raw_text": "x6 each 33.33%"},
          {"level": 3, "value": [{"item": "Soft Potato", "count": 8, "probability": 33.33}, {"item": "Pure Oil", "count": 8, "probability": 33.33}, {"item": "Glossy Avocado", "count": 8, "probability": 33.33}], "raw_text": "x8 each 33.33%"},
          {"level": 4, "value": [{"item": "Soft Potato", "count": 11, "probability": 33.33}, {"item": "Pure Oil", "count": 11, "probability": 33.33}, {"item": "Glossy Avocado", "count": 11, "probability": 33.33}], "raw_text": "x11 each 33.33%"},
          {"level": 5, "value": [{"item": "Soft Potato", "count": 13, "probability": 33.33}, {"item": "Pure Oil", "count": 13, "probability": 33.33}, {"item": "Glossy Avocado", "count": 13, "probability": 33.33}], "raw_text": "x13 each 33.33%"},
          {"level": 6, "value": [{"item": "Soft Potato", "count": 16, "probability": 33.33}, {"item": "Pure Oil", "count": 16, "probability": 33.33}, {"item": "Glossy Avocado", "count": 16, "probability": 33.33}], "raw_text": "x16 each 33.33%"},
          {"level": 7, "value": [{"item": "Soft Potato", "count": 18, "probability": 33.33}, {"item": "Pure Oil", "count": 18, "probability": 33.33}, {"item": "Glossy Avocado", "count": 18, "probability": 33.33}], "raw_text": "x18 each 33.33%"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Ingredient Draw S",
    "skill_variant": "Hawlucha",
    "release_date": "2025-11-06",
    "description": "Gets (#) of one type of ingredient chosen randomly from a specific selection of ingredients (Fiery Herb, Bean Sausage, Warming Ginger).",
    "is_complex": true,
    "components": [
      {
        "component_name": "Ingredient Draw",
        "target": "all",
        "metric_type": "ingredients",
        "data_classification": "Derived",
        "levels": [
          {"level": 1, "value": [{"item": "Fiery Herb", "count": 5, "probability": 33.33}, {"item": "Bean Sausage", "count": 5, "probability": 33.33}, {"item": "Warming Ginger", "count": 5, "probability": 33.33}], "raw_text": "x5 each 33.33%"},
          {"level": 2, "value": [{"item": "Fiery Herb", "count": 6, "probability": 33.33}, {"item": "Bean Sausage", "count": 6, "probability": 33.33}, {"item": "Warming Ginger", "count": 6, "probability": 33.33}], "raw_text": "x6 each 33.33%"},
          {"level": 3, "value": [{"item": "Fiery Herb", "count": 8, "probability": 33.33}, {"item": "Bean Sausage", "count": 8, "probability": 33.33}, {"item": "Warming Ginger", "count": 8, "probability": 33.33}], "raw_text": "x8 each 33.33%"},
          {"level": 4, "value": [{"item": "Fiery Herb", "count": 11, "probability": 33.33}, {"item": "Bean Sausage", "count": 11, "probability": 33.33}, {"item": "Warming Ginger", "count": 11, "probability": 33.33}], "raw_text": "x11 each 33.33%"},
          {"level": 5, "value": [{"item": "Fiery Herb", "count": 13, "probability": 33.33}, {"item": "Bean Sausage", "count": 13, "probability": 33.33}, {"item": "Warming Ginger", "count": 13, "probability": 33.33}], "raw_text": "x13 each 33.33%"},
          {"level": 6, "value": [{"item": "Fiery Herb", "count": 16, "probability": 33.33}, {"item": "Bean Sausage", "count": 16, "probability": 33.33}, {"item": "Warming Ginger", "count": 16, "probability": 33.33}], "raw_text": "x16 each 33.33%"},
          {"level": 7, "value": [{"item": "Fiery Herb", "count": 18, "probability": 33.33}, {"item": "Bean Sausage", "count": 18, "probability": 33.33}, {"item": "Warming Ginger", "count": 18, "probability": 33.33}], "raw_text": "x18 each 33.33%"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Transform",
    "skill_variant": "Skill Copy",
    "release_date": "2024-12-14",
    "description": "Copies and performs the main skill of one randomly selected Pokémon on the team.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Skill Copy",
        "target": "random_ally",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": []
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Hyper Cutter",
    "skill_variant": "Ingredient Draw S",
    "release_date": "2025-06-09",
    "description": "Gets (#) of one type of ingredient chosen randomly from a specific selection of ingredients. Sometimes gets an additional (#) ingredients. (Quantities and probabilities are accurate; specific ingredients vary by Pokémon.)",
    "is_complex": true,
    "components": [
      {
        "component_name": "Ingredient Draw",
        "target": "all",
        "metric_type": "ingredients",
        "data_classification": "Derived",
        "levels": [
          {"level": 1, "value": [{"item": "Soft Potato", "count": 5, "probability": 20.83}, {"item": "Pure Oil", "count": 5, "probability": 20.83}, {"item": "Snoozy Tomato", "count": 5, "probability": 20.83}, {"item": "Greengrass Corn", "count": 5, "probability": 20.83}, {"item": "Soft Potato", "count": 10, "probability": 4.17}, {"item": "Pure Oil", "count": 10, "probability": 4.17}, {"item": "Snoozy Tomato", "count": 10, "probability": 4.17}, {"item": "Greengrass Corn", "count": 10, "probability": 4.17}], "raw_text": "x5 (20.83%) / x10 (4.17%)"},
          {"level": 2, "value": [{"item": "Soft Potato", "count": 6, "probability": 20.83}, {"item": "Pure Oil", "count": 6, "probability": 20.83}, {"item": "Snoozy Tomato", "count": 6, "probability": 20.83}, {"item": "Greengrass Corn", "count": 6, "probability": 20.83}, {"item": "Soft Potato", "count": 12, "probability": 4.17}, {"item": "Pure Oil", "count": 12, "probability": 4.17}, {"item": "Snoozy Tomato", "count": 12, "probability": 4.17}, {"item": "Greengrass Corn", "count": 12, "probability": 4.17}], "raw_text": "x6 (20.83%) / x12 (4.17%)"},
          {"level": 3, "value": [{"item": "Soft Potato", "count": 8, "probability": 20.83}, {"item": "Pure Oil", "count": 8, "probability": 20.83}, {"item": "Snoozy Tomato", "count": 8, "probability": 20.83}, {"item": "Greengrass Corn", "count": 8, "probability": 20.83}, {"item": "Soft Potato", "count": 16, "probability": 4.17}, {"item": "Pure Oil", "count": 16, "probability": 4.17}, {"item": "Snoozy Tomato", "count": 16, "probability": 4.17}, {"item": "Greengrass Corn", "count": 16, "probability": 4.17}], "raw_text": "x8 (20.83%) / x16 (4.17%)"},
          {"level": 4, "value": [{"item": "Soft Potato", "count": 11, "probability": 20.83}, {"item": "Pure Oil", "count": 11, "probability": 20.83}, {"item": "Snoozy Tomato", "count": 11, "probability": 20.83}, {"item": "Greengrass Corn", "count": 11, "probability": 20.83}, {"item": "Soft Potato", "count": 22, "probability": 4.17}, {"item": "Pure Oil", "count": 22, "probability": 4.17}, {"item": "Snoozy Tomato", "count": 22, "probability": 4.17}, {"item": "Greengrass Corn", "count": 22, "probability": 4.17}], "raw_text": "x11 (20.83%) / x22 (4.17%)"},
          {"level": 5, "value": [{"item": "Soft Potato", "count": 13, "probability": 20.83}, {"item": "Pure Oil", "count": 13, "probability": 20.83}, {"item": "Snoozy Tomato", "count": 13, "probability": 20.83}, {"item": "Greengrass Corn", "count": 13, "probability": 20.83}, {"item": "Soft Potato", "count": 26, "probability": 4.17}, {"item": "Pure Oil", "count": 26, "probability": 4.17}, {"item": "Snoozy Tomato", "count": 26, "probability": 4.17}, {"item": "Greengrass Corn", "count": 26, "probability": 4.17}], "raw_text": "x13 (20.83%) / x26 (4.17%)"},
          {"level": 6, "value": [{"item": "Soft Potato", "count": 16, "probability": 20.83}, {"item": "Pure Oil", "count": 16, "probability": 20.83}, {"item": "Snoozy Tomato", "count": 16, "probability": 20.83}, {"item": "Greengrass Corn", "count": 16, "probability": 20.83}, {"item": "Soft Potato", "count": 32, "probability": 4.17}, {"item": "Pure Oil", "count": 32, "probability": 4.17}, {"item": "Snoozy Tomato", "count": 32, "probability": 4.17}, {"item": "Greengrass Corn", "count": 32, "probability": 4.17}], "raw_text": "x16 (20.83%) / x32 (4.17%)"},
          {"level": 7, "value": [{"item": "Soft Potato", "count": 18, "probability": 20.83}, {"item": "Pure Oil", "count": 18, "probability": 20.83}, {"item": "Snoozy Tomato", "count": 18, "probability": 20.83}, {"item": "Greengrass Corn", "count": 18, "probability": 20.83}, {"item": "Soft Potato", "count": 36, "probability": 4.17}, {"item": "Pure Oil", "count": 36, "probability": 4.17}, {"item": "Snoozy Tomato", "count": 36, "probability": 4.17}, {"item": "Greengrass Corn", "count": 36, "probability": 4.17}], "raw_text": "x18 (20.83%) / x36 (4.17%)"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Super Luck",
    "skill_variant": "Ingredient Draw S",
    "release_date": "2025-05-26",
    "description": "Gets (#) of one type of ingredient chosen randomly from a specific selection of ingredients. On rare occasions, you'll receive a great number of Dream Shards instead. (Quantities and probabilities are accurate; specific ingredients vary by Pokémon.)",
    "is_complex": true,
    "components": [
      {
        "component_name": "Ingredient Draw",
        "target": "all",
        "metric_type": "ingredients",
        "data_classification": "Derived",
        "levels": [
          {"level": 1, "value": [{"item": "Tasty Mushroom", "count": 5, "probability": 21.5}, {"item": "Bean Sausage", "count": 5, "probability": 21.5}, {"item": "Greengrass Soybeans", "count": 5, "probability": 21.5}, {"item": "Rousing Coffee", "count": 5, "probability": 21.5}, {"item": "Dream Shards", "count": 4000, "probability": 11.2}, {"item": "Dream Shards", "count": 20000, "probability": 2.8}], "raw_text": "x5 ingredients 21.50%; Dream Shards x4000 11.20% / x20000 2.80%"},
          {"level": 2, "value": [{"item": "Tasty Mushroom", "count": 6, "probability": 21.5}, {"item": "Bean Sausage", "count": 6, "probability": 21.5}, {"item": "Greengrass Soybeans", "count": 6, "probability": 21.5}, {"item": "Rousing Coffee", "count": 6, "probability": 21.5}, {"item": "Dream Shards", "count": 4000, "probability": 11.2}, {"item": "Dream Shards", "count": 20000, "probability": 2.8}], "raw_text": "x6 ingredients 21.50%; Dream Shards x4000 11.20% / x20000 2.80%"},
          {"level": 3, "value": [{"item": "Tasty Mushroom", "count": 8, "probability": 21.5}, {"item": "Bean Sausage", "count": 8, "probability": 21.5}, {"item": "Greengrass Soybeans", "count": 8, "probability": 21.5}, {"item": "Rousing Coffee", "count": 8, "probability": 21.5}, {"item": "Dream Shards", "count": 4000, "probability": 11.2}, {"item": "Dream Shards", "count": 20000, "probability": 2.8}], "raw_text": "x8 ingredients 21.50%; Dream Shards x4000 11.20% / x20000 2.80%"},
          {"level": 4, "value": [{"item": "Tasty Mushroom", "count": 11, "probability": 21.5}, {"item": "Bean Sausage", "count": 11, "probability": 21.5}, {"item": "Greengrass Soybeans", "count": 11, "probability": 21.5}, {"item": "Rousing Coffee", "count": 11, "probability": 21.5}, {"item": "Dream Shards", "count": 4000, "probability": 11.2}, {"item": "Dream Shards", "count": 20000, "probability": 2.8}], "raw_text": "x11 ingredients 21.50%; Dream Shards x4000 11.20% / x20000 2.80%"},
          {"level": 5, "value": [{"item": "Tasty Mushroom", "count": 13, "probability": 21.5}, {"item": "Bean Sausage", "count": 13, "probability": 21.5}, {"item": "Greengrass Soybeans", "count": 13, "probability": 21.5}, {"item": "Rousing Coffee", "count": 13, "probability": 21.5}, {"item": "Dream Shards", "count": 4000, "probability": 11.2}, {"item": "Dream Shards", "count": 20000, "probability": 2.8}], "raw_text": "x13 ingredients 21.50%; Dream Shards x4000 11.20% / x20000 2.80%"},
          {"level": 6, "value": [{"item": "Tasty Mushroom", "count": 16, "probability": 21.5}, {"item": "Bean Sausage", "count": 16, "probability": 21.5}, {"item": "Greengrass Soybeans", "count": 16, "probability": 21.5}, {"item": "Rousing Coffee", "count": 16, "probability": 21.5}, {"item": "Dream Shards", "count": 4000, "probability": 11.2}, {"item": "Dream Shards", "count": 20000, "probability": 2.8}], "raw_text": "x16 ingredients 21.50%; Dream Shards x4000 11.20% / x20000 2.80%"},
          {"level": 7, "value": [{"item": "Tasty Mushroom", "count": 18, "probability": 21.5}, {"item": "Bean Sausage", "count": 18, "probability": 21.5}, {"item": "Greengrass Soybeans", "count": 18, "probability": 21.5}, {"item": "Rousing Coffee", "count": 18, "probability": 21.5}, {"item": "Dream Shards", "count": 4000, "probability": 11.2}, {"item": "Dream Shards", "count": 20000, "probability": 2.8}], "raw_text": "x18 ingredients 21.50%; Dream Shards x4000 11.20% / x20000 2.80%"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Moonlight",
    "skill_variant": "Charge Energy S",
    "release_date": null,
    "description": null,
    "is_complex": true,
    "components": [
      {
        "component_name": "Energy Recovery",
        "target": "self",
        "metric_type": "energy",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 12, "raw_text": "+12"},
          {"level": 2, "value": 16.2, "raw_text": "+16.2"},
          {"level": 3, "value": 21.2, "raw_text": "+21.2"},
          {"level": 4, "value": 26.6, "raw_text": "+26.6"},
          {"level": 5, "value": 33.6, "raw_text": "+33.6"},
          {"level": 6, "value": 43.4, "raw_text": "+43.4"}
        ]
      },
      {
        "component_name": "Energy Recovery (By Chance)",
        "target": "self",
        "metric_type": "energy",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 6.3, "raw_text": "+6.3"},
          {"level": 2, "value": 7.7, "raw_text": "+7.7"},
          {"level": 3, "value": 10.1, "raw_text": "+10.1"},
          {"level": 4, "value": 13, "raw_text": "+13"},
          {"level": 5, "value": 17.2, "raw_text": "+17.2"},
          {"level": 6, "value": 22.8, "raw_text": "+22.8"}
        ]
      },
      {
        "component_name": "Recovery Weighting (At Skill Level 6 Max)",
        "target": "team",
        "metric_type": "energy",
        "data_classification": "Derived",
        "levels": [
          {
            "level": 6,
            "value": {
              "1st_lowest": {"chance": 65, "weighted_amount": 14.82},
              "2nd_lowest": {"chance": 8.75, "weighted_amount": 1.99},
              "3rd_lowest": {"chance": 8.75, "weighted_amount": 1.99},
              "4th_lowest": {"chance": 8.75, "weighted_amount": 1.99},
              "5th_lowest": {"chance": 8.75, "weighted_amount": 1.99}
            },
            "raw_text": "1st lowest 65% +14.82; others 8.75% +1.99"
          }
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": 45
    }
  },
  {
    "skill_name": "Plus",
    "skill_variant": "Ingredient Magnet S",
    "release_date": "2025-08-11",
    "description": "Gets you (#) ingredients chosen at random. Meet certain conditions (must have another Plus or Minus Pokémon on the same team) to get an additional (Ingredient) x(#). The additional ingredient is always the level 1 slot ingredient of that Pokémon.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Ingredient Magnet",
        "target": "all",
        "metric_type": "ingredients",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 5, "raw_text": "5"},
          {"level": 2, "value": 7, "raw_text": "7"},
          {"level": 3, "value": 9, "raw_text": "9"},
          {"level": 4, "value": 11, "raw_text": "11"},
          {"level": 5, "value": 13, "raw_text": "13"},
          {"level": 6, "value": 16, "raw_text": "16"},
          {"level": 7, "value": 18, "raw_text": "18"}
        ]
      },
      {
        "component_name": "Extra Ingredients",
        "target": "all",
        "metric_type": "ingredients",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 6, "raw_text": "6"},
          {"level": 2, "value": 7, "raw_text": "7"},
          {"level": 3, "value": 9, "raw_text": "9"},
          {"level": 4, "value": 10, "raw_text": "10"},
          {"level": 5, "value": 12, "raw_text": "12"},
          {"level": 6, "value": 13, "raw_text": "13"},
          {"level": 7, "value": 14, "raw_text": "14"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null,
      "condition": "Requires another Plus or Minus Pokémon on the same team for Extra Ingredients; additional ingredient = that Pokémon's level 1 slot ingredient"
    }
  },
  {
    "skill_name": "Minus",
    "skill_variant": "Cooking Power-Up S",
    "release_date": "2025-08-11",
    "description": "Gives you (#) more room in your cooking pot next time you cook. Restores energy to one random Pokémon on your team if there is another Plus or Minus Pokémon on the team.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Pot Capacity",
        "target": "self",
        "metric_type": "pot_expansion",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 5, "raw_text": "5"},
          {"level": 2, "value": 7, "raw_text": "7"},
          {"level": 3, "value": 9, "raw_text": "9"},
          {"level": 4, "value": 12, "raw_text": "12"},
          {"level": 5, "value": 16, "raw_text": "16"},
          {"level": 6, "value": 20, "raw_text": "20"},
          {"level": 7, "value": 24, "raw_text": "24"}
        ]
      },
      {
        "component_name": "Condition (Plus or Minus Energy Recovery)",
        "target": "random_ally",
        "metric_type": "energy",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 8, "raw_text": "+8"},
          {"level": 2, "value": 10, "raw_text": "+10"},
          {"level": 3, "value": 13, "raw_text": "+13"},
          {"level": 4, "value": 17, "raw_text": "+17"},
          {"level": 5, "value": 23, "raw_text": "+23"},
          {"level": 6, "value": 30, "raw_text": "+30"},
          {"level": 7, "value": 35, "raw_text": "+35"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null,
      "condition": "Requires another Plus or Minus Pokémon on the same team for energy restoration"
    }
  },
  {
    "skill_name": "Stockpile",
    "skill_variant": "Charge Strength S",
    "release_date": "2024-10-14",
    "description": "Randomly chooses Stockpile (up to 10 stacks) or Spit Up (releases accumulated Snorlax Strength and resets stacks to 0).",
    "is_complex": true,
    "components": [
      {
        "component_name": "Strength (Expected per Trigger)",
        "target": "all",
        "metric_type": "strength",
        "data_classification": "Derived",
        "levels": [
          {"level": 1, "value": 642, "raw_text": "642"},
          {"level": 2, "value": 913, "raw_text": "913"},
          {"level": 3, "value": 1259, "raw_text": "1,259"},
          {"level": 4, "value": 1739, "raw_text": "1,739"},
          {"level": 5, "value": 2400, "raw_text": "2,400"},
          {"level": 6, "value": 3316, "raw_text": "3,316"},
          {"level": 7, "value": 4817, "raw_text": "4,817"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Metronome",
    "skill_variant": null,
    "release_date": "2024-08-01",
    "description": "Uses one main skill chosen randomly from a large selection of main skills.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Metronome",
        "target": "self",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": []
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Heal Pulse",
    "skill_variant": "Energizing Cheer S",
    "release_date": "2026-04-06",
    "description": "Restores (#) Energy to two random Pokémon on your team and instantly gets you x(#) the usual help from those Pokémon. Meet certain conditions to boost effect.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Energy Recovery",
        "target": "random_ally",
        "metric_type": "energy",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 6, "raw_text": "+6"},
          {"level": 2, "value": 8, "raw_text": "+8"},
          {"level": 3, "value": 10, "raw_text": "+10"},
          {"level": 4, "value": 13, "raw_text": "+13"},
          {"level": 5, "value": 17, "raw_text": "+17"},
          {"level": 6, "value": 22, "raw_text": "+22"}
        ]
      },
      {
        "component_name": "Extra Helps (Berry or Ingredient)",
        "target": "self",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 1, "raw_text": "1"},
          {"level": 2, "value": 2, "raw_text": "2"},
          {"level": 3, "value": 2, "raw_text": "2"},
          {"level": 4, "value": 3, "raw_text": "3"},
          {"level": 5, "value": 4, "raw_text": "4"},
          {"level": 6, "value": 4, "raw_text": "4"}
        ]
      },
      {
        "component_name": "Recovery Weighting (At Skill Level 6 Max)",
        "target": "team",
        "metric_type": "energy",
        "data_classification": "Derived",
        "levels": [
          {
            "level": 6,
            "value": {
              "1st_lowest": {"chance": 87.75, "weighted_amount": 19.31},
              "2nd_lowest": {"chance": 54.063, "weighted_amount": 11.89},
              "3rd_lowest": {"chance": 19.396, "weighted_amount": 4.27},
              "4th_lowest": {"chance": 19.396, "weighted_amount": 4.27},
              "5th_lowest": {"chance": 19.396, "weighted_amount": 4.27}
            },
            "raw_text": "1st lowest 87.75% +19.31; 2nd 54.063% +11.89; others 19.396% +4.27"
          }
        ]
      },
      {
        "component_name": "Extra Helps Condition (Latios on Team)",
        "target": "self",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": {"base": 1, "extra": 1, "total": 2}, "raw_text": "1+1 = 2"},
          {"level": 2, "value": {"base": 2, "extra": 1, "total": 3}, "raw_text": "2+1 = 3"},
          {"level": 3, "value": {"base": 2, "extra": 2, "total": 4}, "raw_text": "2+2 = 4"},
          {"level": 4, "value": {"base": 3, "extra": 2, "total": 5}, "raw_text": "3+2 = 5"},
          {"level": 5, "value": {"base": 4, "extra": 2, "total": 6}, "raw_text": "4+2 = 6"},
          {"level": 6, "value": {"base": 4, "extra": 3, "total": 7}, "raw_text": "4+3 = 7"}
        ]
      }
    ],
    "duoBonus": {
      "partnerSpecies": "latios",
      "type": "extra_helps_by_level",
      "targets": 2,
      "baseByLevel": { "1": 1, "2": 2, "3": 2, "4": 3, "5": 4, "6": 4 },
      "extraByLevel": { "1": 1, "2": 1, "3": 2, "4": 2, "5": 2, "6": 3 },
      "extraHelpsPerTargetByLevel": { "1": 2, "2": 3, "3": 4, "4": 5, "5": 6, "6": 7 },
      "summary": "Latios #381 on Team: Boosts Heal Pulse extra helps (+1 to +3 helps/target)"
    },
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null,
      "condition": "Extra helps boosted by team conditions such as same-type species count or specific Pokémon (e.g. Latios #381)"
    }
  },
  {
    "skill_name": "Draco Meteor",
    "skill_variant": "Berry Burst",
    "release_date": "2026-06-08",
    "description": "Gets the Berries the Pokémon on your team (including itself) collect. Meet certain conditions to boost effect.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Berry Burst (By Species)",
        "target": "all",
        "metric_type": "berries",
        "data_classification": "Datamined",
        "levels": [
          { "level": 1, "value": { "species_1": {"self": 12, "member": 1}, "species_2": {"self": 14, "member": 1}, "species_3": {"self": 18, "member": 1}, "species_4": {"self": 18, "member": 2}, "species_5": {"self": 20, "member": 2} } },
          { "level": 2, "value": { "species_1": {"self": 21, "member": 1}, "species_2": {"self": 24, "member": 1}, "species_3": {"self": 29, "member": 1}, "species_4": {"self": 30, "member": 2}, "species_5": {"self": 33, "member": 2} } },
          { "level": 3, "value": { "species_1": {"self": 29, "member": 1}, "species_2": {"self": 29, "member": 2}, "species_3": {"self": 35, "member": 2}, "species_4": {"self": 37, "member": 3}, "species_5": {"self": 41, "member": 3} } },
          { "level": 4, "value": { "species_1": {"self": 38, "member": 1}, "species_2": {"self": 39, "member": 2}, "species_3": {"self": 42, "member": 3}, "species_4": {"self": 45, "member": 4}, "species_5": {"self": 49, "member": 4} } },
          { "level": 5, "value": { "species_1": {"self": 43, "member": 2}, "species_2": {"self": 44, "member": 3}, "species_3": {"self": 48, "member": 4}, "species_4": {"self": 49, "member": 5}, "species_5": {"self": 53, "member": 5} } },
          { "level": 6, "value": { "species_1": {"self": 48, "member": 3}, "species_2": {"self": 50, "member": 4}, "species_3": {"self": 55, "member": 4}, "species_4": {"self": 55, "member": 5}, "species_5": {"self": 58, "member": 5} } }
        ]
      },
      {
        "component_name": "Berry Burst (By Pokémon - Latias on Team)",
        "target": "all",
        "metric_type": "berries",
        "data_classification": "Datamined",
        "levels": [
          { "level": 1, "value": { "pokemon": "Latias #380", "count": 2 }, "raw_text": "Latias #380 on Team: +2" },
          { "level": 2, "value": { "pokemon": "Latias #380", "count": 4 }, "raw_text": "Latias #380 on Team: +4" },
          { "level": 3, "value": { "pokemon": "Latias #380", "count": 6 }, "raw_text": "Latias #380 on Team: +6" },
          { "level": 4, "value": { "pokemon": "Latias #380", "count": 8 }, "raw_text": "Latias #380 on Team: +8" },
          { "level": 5, "value": { "pokemon": "Latias #380", "count": 9 }, "raw_text": "Latias #380 on Team: +9" },
          { "level": 6, "value": { "pokemon": "Latias #380", "count": 10 }, "raw_text": "Latias #380 on Team: +10" }
        ]
      }
    ],
    "duoBonus": {
      "partnerSpecies": "latias",
      "type": "extra_self_berries",
      "extraSelfBerries": 10,
      "extraSelfBerriesByLevel": { "1": 2, "2": 4, "3": 6, "4": 8, "5": 9, "6": 10 },
      "summary": "Latias #380 on Team: +2/+4/+6/+8/+9/+10 Self Berries per Draco Meteor proc (Lv.1-6)"
    },
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null,
      "condition": "Baseline: Latios is the only Dragon-type on the field (species_1)"
    }
  },
  {
    "skill_name": "Helper Boost",
    "skill_variant": null,
    "release_date": "2024-08-01",
    "description": "Instantly gets you x(#) the usual help from all Pokémon on your team. Meet certain conditions to boost effect.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Extra Helps (Berry or Ingredient)",
        "target": "team",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 2, "raw_text": "2"},
          {"level": 2, "value": 3, "raw_text": "3"},
          {"level": 3, "value": 3, "raw_text": "3"},
          {"level": 4, "value": 4, "raw_text": "4"},
          {"level": 5, "value": 4, "raw_text": "4"},
          {"level": 6, "value": 5, "raw_text": "5"}
        ]
      },
      {
        "component_name": "Extra Helps by Species Count (At Skill Level 6 Max)",
        "target": "team",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": [
          {
            "level": 6,
            "value": {
              "0_species": {"base": 5, "extra": 0, "total": 5},
              "1_species": {"base": 5, "extra": 0, "total": 5},
              "2_species": {"base": 5, "extra": 1, "total": 6},
              "3_species": {"base": 5, "extra": 3, "total": 8},
              "4_species": {"base": 5, "extra": 4, "total": 9},
              "5_species": {"base": 5, "extra": 6, "total": 11}
            },
            "raw_text": "0–5 Species: 5/5/6/8/9/11 (Base + Extra)"
          }
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null,
      "condition": "Extra helps boosted by same-type species count or specific Pokémon on the team"
    }
  },
  {
    "skill_name": "Bulk Up",
    "skill_variant": "Cooking Assist S",
    "release_date": "2026-02-24",
    "description": "Gets you (#1) ingredients chosen at random. Also raises your Extra Tasty rate by (#)%. The effect lasts until you cook an Extra Tasty dish or change sites.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Ingredient Magnet",
        "target": "all",
        "metric_type": "ingredients",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 6, "raw_text": "6"},
          {"level": 2, "value": 8, "raw_text": "8"},
          {"level": 3, "value": 11, "raw_text": "11"},
          {"level": 4, "value": 14, "raw_text": "14"},
          {"level": 5, "value": 17, "raw_text": "17"},
          {"level": 6, "value": 21, "raw_text": "21"},
          {"level": 7, "value": 24, "raw_text": "24"}
        ]
      },
      {
        "component_name": "Tasty Chance",
        "target": "self",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 1, "raw_text": "+1%"},
          {"level": 2, "value": 2, "raw_text": "+2%"},
          {"level": 3, "value": 2, "raw_text": "+2%"},
          {"level": 4, "value": 3, "raw_text": "+3%"},
          {"level": 5, "value": 3, "raw_text": "+3%"},
          {"level": 6, "value": 4, "raw_text": "+4%"},
          {"level": 7, "value": 5, "raw_text": "+5%"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Tasty Chance S",
    "skill_variant": null,
    "release_date": "2024-08-01",
    "description": "Raises your Extra Tasty rate by (#)%. The effect lasts until you cook an Extra Tasty dish or change sites.",
    "is_complex": false,
    "components": [
      {
        "component_name": "Tasty Chance",
        "target": "self",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 4, "raw_text": "+4%"},
          {"level": 2, "value": 5, "raw_text": "+5%"},
          {"level": 3, "value": 6, "raw_text": "+6%"},
          {"level": 4, "value": 7, "raw_text": "+7%"},
          {"level": 5, "value": 8, "raw_text": "+8%"},
          {"level": 6, "value": 10, "raw_text": "+10%"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Cooking Power-Up S",
    "skill_variant": null,
    "release_date": "2023-07-17",
    "description": "Gives you more room in your cooking pot.",
    "is_complex": false,
    "components": [
      {
        "component_name": "Pot Capacity",
        "target": "self",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 7, "raw_text": "7"},
          {"level": 2, "value": 10, "raw_text": "10"},
          {"level": 3, "value": 12, "raw_text": "12"},
          {"level": 4, "value": 17, "raw_text": "17"},
          {"level": 5, "value": 22, "raw_text": "22"},
          {"level": 6, "value": 27, "raw_text": "27"},
          {"level": 7, "value": 31, "raw_text": "31"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Lunar Blessing",
    "skill_variant": "Energy for Everyone S",
    "release_date": "2025-03-31",
    "description": "Restores (#1) Energy to each helper Pokémon on your team and gets Berries the Pokémon on your team (including itself) collect.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Energy Recovery",
        "target": "team",
        "metric_type": "energy",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 3, "raw_text": "+3"},
          {"level": 2, "value": 4, "raw_text": "+4"},
          {"level": 3, "value": 5, "raw_text": "+5"},
          {"level": 4, "value": 7, "raw_text": "+7"},
          {"level": 5, "value": 9, "raw_text": "+9"},
          {"level": 6, "value": 11, "raw_text": "+11"}
        ]
      },
      {
        "component_name": "Berry Burst (By Species)",
        "target": "all",
        "metric_type": "berries",
        "data_classification": "Datamined",
        "levels": [
          {
            "level": 1,
            "value": {
              "same_type_x1": {"self": 5, "member": 1},
              "same_type_x2": {"self": 7, "member": 1},
              "same_type_x3": {"self": 9, "member": 1},
              "same_type_x4": {"self": 12, "member": 1},
              "same_type_x5": {"self": 14, "member": 2}
            }
          },
          {
            "level": 2,
            "value": {
              "same_type_x1": {"self": 9, "member": 1},
              "same_type_x2": {"self": 12, "member": 1},
              "same_type_x3": {"self": 15, "member": 1},
              "same_type_x4": {"self": 16, "member": 2},
              "same_type_x5": {"self": 19, "member": 3}
            }
          },
          {
            "level": 3,
            "value": {
              "same_type_x1": {"self": 13, "member": 1},
              "same_type_x2": {"self": 17, "member": 1},
              "same_type_x3": {"self": 18, "member": 2},
              "same_type_x4": {"self": 20, "member": 3},
              "same_type_x5": {"self": 24, "member": 4}
            }
          },
          {
            "level": 4,
            "value": {
              "same_type_x1": {"self": 17, "member": 1},
              "same_type_x2": {"self": 19, "member": 2},
              "same_type_x3": {"self": 25, "member": 2},
              "same_type_x4": {"self": 28, "member": 3},
              "same_type_x5": {"self": 29, "member": 5}
            }
          },
          {
            "level": 5,
            "value": {
              "same_type_x1": {"self": 21, "member": 1},
              "same_type_x2": {"self": 24, "member": 2},
              "same_type_x3": {"self": 27, "member": 3},
              "same_type_x4": {"self": 28, "member": 5},
              "same_type_x5": {"self": 30, "member": 7}
            }
          },
          {
            "level": 6,
            "value": {
              "same_type_x1": {"self": 25, "member": 1},
              "same_type_x2": {"self": 29, "member": 2},
              "same_type_x3": {"self": 30, "member": 4},
              "same_type_x4": {"self": 31, "member": 6},
              "same_type_x5": {"self": 32, "member": 9}
            }
          }
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  },
  {
    "skill_name": "Present",
    "skill_variant": "Ingredient Magnet S",
    "release_date": "2024-12-23",
    "description": "Gets you (#1) ingredients chosen at random. On rare occasions, gives (#) candies.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Ingredient Magnet",
        "target": "all",
        "metric_type": "ingredients",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 4, "raw_text": "4"},
          {"level": 2, "value": 6, "raw_text": "6"},
          {"level": 3, "value": 8, "raw_text": "8"},
          {"level": 4, "value": 10, "raw_text": "10"},
          {"level": 5, "value": 12, "raw_text": "12"},
          {"level": 6, "value": 15, "raw_text": "15"},
          {"level": 7, "value": 17, "raw_text": "17"}
        ]
      },
      {
        "component_name": "Extra Candies (By Chance)",
        "target": "all",
        "metric_type": "item_proc",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 4, "raw_text": "4"},
          {"level": 2, "value": 4, "raw_text": "4"},
          {"level": 3, "value": 4, "raw_text": "4"},
          {"level": 4, "value": 4, "raw_text": "4"},
          {"level": 5, "value": 4, "raw_text": "4"},
          {"level": 6, "value": 4, "raw_text": "4"},
          {"level": 7, "value": 4, "raw_text": "4"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": 33.333
    }
  },
  {
    "skill_name": "Psystrike (Berry Zone)",
    "skill_variant": "Psystrike",
    "release_date": "2026-10-18",
    "description": "Increases Snorlax's Strength by (#1) and increases the power of Mago Berries by (#2)% per proc (capped at +24%).",
    "is_complex": true,
    "components": [
      {
        "component_name": "Direct Strength",
        "target": "all",
        "metric_type": "strength",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 1408, "raw_text": "1,408"},
          {"level": 2, "value": 2002, "raw_text": "2,002"},
          {"level": 3, "value": 2762, "raw_text": "2,762"},
          {"level": 4, "value": 3813, "raw_text": "3,813"},
          {"level": 5, "value": 5264, "raw_text": "5,264"},
          {"level": 6, "value": 7274, "raw_text": "7,274"}
        ]
      },
      {
        "component_name": "Berry Zone (Mago)",
        "target": "team",
        "metric_type": "zone_multiplier",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 0.6, "raw_text": "+0.6%"},
          {"level": 2, "value": 0.8, "raw_text": "+0.8%"},
          {"level": 3, "value": 1.0, "raw_text": "+1.0%"},
          {"level": 4, "value": 1.2, "raw_text": "+1.2%"},
          {"level": 5, "value": 1.6, "raw_text": "+1.6%"},
          {"level": 6, "value": 2.0, "raw_text": "+2.0%"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "zone_target_berry": "Mago",
      "zone_hard_cap_percent": 24
    }
  },
  {
    "skill_name": "Mystical Fire (Cooking Advance S)",
    "skill_variant": "Cooking Advance S",
    "release_date": "2026-10-28",
    "description": "Gives you more room in your cooking pot and raises your Extra Tasty rate.",
    "is_complex": true,
    "components": [
      {
        "component_name": "Pot Expansion",
        "target": "self",
        "metric_type": "pot_expansion",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 7, "raw_text": "+7"},
          {"level": 2, "value": 10, "raw_text": "+10"},
          {"level": 3, "value": 12, "raw_text": "+12"},
          {"level": 4, "value": 17, "raw_text": "+17"},
          {"level": 5, "value": 22, "raw_text": "+22"},
          {"level": 6, "value": 27, "raw_text": "+27"},
          {"level": 7, "value": 31, "raw_text": "+31"}
        ]
      },
      {
        "component_name": "Extra Tasty Crit Rate",
        "target": "self",
        "metric_type": "tasty_chance",
        "data_classification": "Datamined",
        "levels": [
          {"level": 1, "value": 1, "raw_text": "+1%"},
          {"level": 2, "value": 2, "raw_text": "+2%"},
          {"level": 3, "value": 2, "raw_text": "+2%"},
          {"level": 4, "value": 3, "raw_text": "+3%"},
          {"level": 5, "value": 3, "raw_text": "+3%"},
          {"level": 6, "value": 4, "raw_text": "+4%"},
          {"level": 7, "value": 5, "raw_text": "+5"}
        ]
      }
    ],
    "mechanics": {
      "can_crit": false,
      "crit_multiplier": null,
      "trigger_probability_derived": null
    }
  }
];

/**
 * Look up the canonical duo/resonance bonus definition from a Main Skill record.
 * Returns null if the skill does not carry a resonance bonus.
 */
export function getSkillResonanceBonus(skillData) {
  if (!skillData) return null;
  const record = Array.isArray(skillData) ? skillData[0] : skillData;
  if (!record) return null;
  if (record.resonanceBonus || record.duoBonus || record.resonanceEffect) {
    return record.resonanceBonus || record.duoBonus || record.resonanceEffect;
  }
  const comps = Array.isArray(record.components) ? record.components : [];
  const latiosHelpsComp = comps.find(c => (c.component_name || '').includes('Latios on Team'));
  if (latiosHelpsComp && Array.isArray(latiosHelpsComp.levels)) {
    const extraHelpsPerTargetByLevel = {};
    latiosHelpsComp.levels.forEach(l => {
      if (l && l.value && l.value.total !== undefined) {
        extraHelpsPerTargetByLevel[l.level] = l.value.total;
      }
    });
    return {
      partnerSpecies: 'latios',
      type: 'extra_helps_by_level',
      targets: 2,
      extraHelpsPerTargetByLevel
    };
  }
  const latiasBurstComp = comps.find(c => (c.component_name || '').includes('Latias on Team'));
  if (latiasBurstComp && Array.isArray(latiasBurstComp.levels) && latiasBurstComp.levels[0]?.value?.count) {
    return {
      partnerSpecies: 'latias',
      type: 'extra_self_berries',
      extraSelfBerries: Number(latiasBurstComp.levels[0].value.count) || 10
    };
  }
  return null;
}

/**
 * Apply canonical DB resonance bonus parameters directly to a skill's output yields
 * when its required partner species is present on the team (never altering trigger rate).
 */
export function applySkillResonanceBonus(skillData, skillLevel, activeSpeciesSet, params = {}) {
  const result = { ...params, applied: false, resonanceBonus: null };
  const bonus = getSkillResonanceBonus(skillData);
  if (!bonus || !bonus.partnerSpecies) return result;
  const partner = String(bonus.partnerSpecies).toLowerCase().trim();
  const hasPartner = activeSpeciesSet && (
    (typeof activeSpeciesSet.has === 'function' && activeSpeciesSet.has(partner)) ||
    (Array.isArray(activeSpeciesSet) && activeSpeciesSet.includes(partner))
  );
  if (!hasPartner) return result;

  result.resonanceBonus = bonus;
  result.applied = true;
  if (bonus.type === 'extra_self_berries') {
    const lvlKey = String(Math.max(1, parseInt(skillLevel) || 1));
    const extraVal = (bonus.extraSelfBerriesByLevel && bonus.extraSelfBerriesByLevel[lvlKey] !== undefined)
      ? Number(bonus.extraSelfBerriesByLevel[lvlKey])
      : (Number(bonus.extraSelfBerries) || 0);
    result.selfBerries = (Number(result.selfBerries) || 0) + extraVal;
  } else if (bonus.type === 'extra_helps_by_level' && bonus.extraHelpsPerTargetByLevel) {
    const lvlKey = String(Math.max(1, parseInt(skillLevel) || 1));
    if (bonus.extraHelpsPerTargetByLevel[lvlKey] !== undefined) {
      result.helpsPerTarget = Number(bonus.extraHelpsPerTargetByLevel[lvlKey]);
    }
  }
  return result;
}
