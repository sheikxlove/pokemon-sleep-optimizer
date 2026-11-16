const POKEMON_DATABASE = {
  "Venusaur": {
    pokedexNumber: 3,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Durin Berry",
    berryYieldCount: 1,
    helpFrequency: 2800,
    baseCarryLimit: 27,
    baseIngredientDropRate: 0.266,
    baseSkillTriggerRate: 0.021,
    pityProcHelpCountLimit: 78,
    mainSkill: "Ingredient Magnet S",
    ingredientPools: {
      lv1: [{ name: "Honey", count: 2 }],
      lv30: [
        { name: "Snoozy Tomato", count: 4 },
        { name: "Honey", count: 5 }
      ],
      lv60: [
        { name: "Soft Potato", count: 6 },
        { name: "Honey", count: 7 },
        { name: "Snoozy Tomato", count: 7 }
      ]
    }
  },
  "Charizard": {
    pokedexNumber: 6,
    sleepType: "Snoozing",
    specialty: "Ingredients",
    berryType: "Leppa Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 29,
    baseIngredientDropRate: 0.224,
    baseSkillTriggerRate: 0.016,
    pityProcHelpCountLimit: 78,
    mainSkill: "Ingredient Magnet S",
    ingredientPools: {
      lv1: [{ name: "Bean Sausage", count: 2 }],
      lv30: [
        { name: "Warming Ginger", count: 4 },
        { name: "Bean Sausage", count: 5 }
      ],
      lv60: [
        { name: "Fiery Herb", count: 6 },
        { name: "Warming Ginger", count: 7 },
        { name: "Bean Sausage", count: 7 }
      ]
    }
  },
  "Blastoise": {
    pokedexNumber: 9,
    sleepType: "Slumbering",
    specialty: "Ingredients",
    berryType: "Oran Berry",
    berryYieldCount: 1,
    helpFrequency: 2800,
    baseCarryLimit: 27,
    baseIngredientDropRate: 0.275,
    baseSkillTriggerRate: 0.021,
    pityProcHelpCountLimit: 78,
    mainSkill: "Ingredient Magnet S",
    ingredientPools: {
      lv1: [{ name: "Moomoo Milk", count: 2 }],
      lv30: [
        { name: "Soothing Cacao", count: 3 },
        { name: "Moomoo Milk", count: 5 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 5 },
        { name: "Moomoo Milk", count: 7 },
        { name: "Bean Sausage", count: 7 }
      ]
    }
  },
  "Butterfree": {
    pokedexNumber: 12,
    sleepType: "Dozing",
    specialty: "Berries",
    berryType: "Lum Berry",
    berryYieldCount: 2,
    helpFrequency: 2500,
    baseCarryLimit: 31,
    baseIngredientDropRate: 0.197,
    baseSkillTriggerRate: 0.014,
    pityProcHelpCountLimit: 78,
    mainSkill: "Ingredient Magnet S",
    ingredientPools: {
      lv1: [{ name: "Honey", count: 1 }],
      lv30: [
        { name: "Honey", count: 2 },
        { name: "Snoozy Tomato", count: 2 }
      ],
      lv60: [
        { name: "Greengrass Soybeans", count: 4 },
        { name: "Honey", count: 4 },
        { name: "Snoozy Tomato", count: 3 }
      ]
    }
  },
  "Raticate": {
    pokedexNumber: 20,
    sleepType: "Snoozing",
    specialty: "Berries",
    berryType: "Persim Berry",
    berryYieldCount: 2,
    helpFrequency: 2950,
    baseCarryLimit: 21,
    baseIngredientDropRate: 0.237,
    baseSkillTriggerRate: 0.030,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [{ name: "Fancy Apple", count: 1 }],
      lv30: [
        { name: "Fancy Apple", count: 2 },
        { name: "Greengrass Soybeans", count: 2 }
      ],
      lv60: [
        { name: "Bean Sausage", count: 3 },
        { name: "Greengrass Soybeans", count: 3 },
        { name: "Fancy Apple", count: 4 }
      ]
    }
  },
  "Arbok": {
    pokedexNumber: 24,
    sleepType: "Dozing",
    specialty: "Berries",
    berryType: "Chesto Berry",
    berryYieldCount: 2,
    helpFrequency: 3400,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.264,
    baseSkillTriggerRate: 0.057,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [{ name: "Bean Sausage", count: 1 }],
      lv30: [
        { name: "Bean Sausage", count: 2 },
        { name: "Fancy Egg", count: 2 }
      ],
      lv60: [
        { name: "Fancy Egg", count: 3 },
        { name: "Fiery Herb", count: 3 },
        { name: "Bean Sausage", count: 4 }
      ]
    }
  },
  "Raichu": {
    pokedexNumber: 26,
    sleepType: "Snoozing",
    specialty: "Berries",
    berryType: "Grepa Berry",
    berryYieldCount: 2,
    helpFrequency: 2200,
    baseCarryLimit: 31,
    baseIngredientDropRate: 0.224,
    baseSkillTriggerRate: 0.032,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Fancy Apple", count: 1 }],
      lv30: [
        { name: "Warming Ginger", count: 2 },
        { name: "Fancy Apple", count: 2 }
      ],
      lv60: [
        { name: "Warming Ginger", count: 3 },
        { name: "Fancy Egg", count: 3 },
        { name: "Fancy Apple", count: 4 }
      ]
    }
  },
  "Sandslash": {
    pokedexNumber: 28,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Figy Berry",
    berryYieldCount: 1,
    helpFrequency: 2800,
    baseCarryLimit: 22,
    baseIngredientDropRate: 0.108,
    baseSkillTriggerRate: 0.043,
    pityProcHelpCountLimit: 51,
    mainSkill: "Ingredient Draw S",
    ingredientPools: {
      lv1: [{ name: "Plump Pumpkin", count: 1 }],
      lv30: [
        { name: "Plump Pumpkin", count: 2 },
        { name: "Greengrass Corn", count: 4 }
      ],
      lv60: [
        { name: "Plump Pumpkin", count: 4 },
        { name: "Greengrass Corn", count: 6 },
        { name: "Soft Potato", count: 7 }
      ]
    }
  },
  "Clefable": {
    pokedexNumber: 36,
    sleepType: "Snoozing",
    specialty: "Berries",
    berryType: "Pecha Berry",
    berryYieldCount: 2,
    helpFrequency: 2800,
    baseCarryLimit: 34,
    baseIngredientDropRate: 0.168,
    baseSkillTriggerRate: 0.036,
    pityProcHelpCountLimit: 78,
    mainSkill: "Metronome",
    ingredientPools: {
      lv1: [{ name: "Fancy Apple", count: 1 }],
      lv30: [
        { name: "Honey", count: 2 },
        { name: "Fancy Apple", count: 2 }
      ],
      lv60: [
        { name: "Greengrass Soybeans", count: 3 },
        { name: "Honey", count: 3 },
        { name: "Fancy Apple", count: 4 }
      ]
    }
  },
  "Wigglytuff": {
    pokedexNumber: 40,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Pecha Berry",
    berryYieldCount: 1,
    helpFrequency: 2750,
    baseCarryLimit: 32,
    baseIngredientDropRate: 0.191,
    baseSkillTriggerRate: 0.040,
    pityProcHelpCountLimit: 52,
    mainSkill: "Energy for Everyone S",
    ingredientPools: {
      lv1: [{ name: "Honey", count: 1 }],
      lv30: [
        { name: "Pure Oil", count: 2 },
        { name: "Honey", count: 2 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 2 },
        { name: "Pure Oil", count: 3 },
        { name: "Honey", count: 4 }
      ]
    }
  },
  "Dugtrio": {
    pokedexNumber: 51,
    sleepType: "Snoozing",
    specialty: "Ingredients",
    berryType: "Figy Berry",
    berryYieldCount: 1,
    helpFrequency: 2650,
    baseCarryLimit: 21,
    baseIngredientDropRate: 0.190,
    baseSkillTriggerRate: 0.020,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Snoozy Tomato", count: 2 }],
      lv30: [
        { name: "Large Leek", count: 3 },
        { name: "Snoozy Tomato", count: 5 }
      ],
      lv60: [
        { name: "Large Leek", count: 4 },
        { name: "Snoozy Tomato", count: 7 },
        { name: "Greengrass Soybeans", count: 8 }
      ]
    }
  },
  "Persian": {
    pokedexNumber: 53,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Persim Berry",
    berryYieldCount: 1,
    helpFrequency: 2800,
    baseCarryLimit: 17,
    baseIngredientDropRate: 0.169,
    baseSkillTriggerRate: 0.044,
    pityProcHelpCountLimit: 51,
    mainSkill: "Dream Shard Magnet S",
    ingredientPools: {
      lv1: [{ name: "Moomoo Milk", count: 1 }],
      lv30: [
        { name: "Moomoo Milk", count: 2 },
        { name: "Bean Sausage", count: 2 }
      ],
      lv60: [
        { name: "Moomoo Milk", count: 4 },
        { name: "Bean Sausage", count: 3 }
      ]
    }
  },
  "Golduck": {
    pokedexNumber: 55,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Oran Berry",
    berryYieldCount: 1,
    helpFrequency: 3400,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.162,
    baseSkillTriggerRate: 0.125,
    pityProcHelpCountLimit: 42,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Soothing Cacao", count: 1 }],
      lv30: [
        { name: "Fancy Apple", count: 4 },
        { name: "Soothing Cacao", count: 2 }
      ],
      lv60: [
        { name: "Bean Sausage", count: 5 },
        { name: "Fancy Apple", count: 6 },
        { name: "Soothing Cacao", count: 4 }
      ]
    }
  },
  "Primeape": {
    pokedexNumber: 57,
    sleepType: "Dozing",
    specialty: "Berries",
    berryType: "Cheri Berry",
    berryYieldCount: 2,
    helpFrequency: 2800,
    baseCarryLimit: 22,
    baseIngredientDropRate: 0.200,
    baseSkillTriggerRate: 0.024,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Bean Sausage", count: 1 }],
      lv30: [
        { name: "Tasty Mushroom", count: 1 },
        { name: "Bean Sausage", count: 2 }
      ],
      lv60: [
        { name: "Tasty Mushroom", count: 2 },
        { name: "Bean Sausage", count: 4 },
        { name: "Honey", count: 4 }
      ]
    }
  },
  "Arcanine": {
    pokedexNumber: 59,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Leppa Berry",
    berryYieldCount: 1,
    helpFrequency: 2500,
    baseCarryLimit: 21,
    baseIngredientDropRate: 0.136,
    baseSkillTriggerRate: 0.049,
    pityProcHelpCountLimit: 57,
    mainSkill: "Extra Helpful S",
    ingredientPools: {
      lv1: [{ name: "Fiery Herb", count: 1 }],
      lv30: [
        { name: "Bean Sausage", count: 3 },
        { name: "Fiery Herb", count: 2 }
      ],
      lv60: [
        { name: "Moomoo Milk", count: 5 },
        { name: "Bean Sausage", count: 5 },
        { name: "Fiery Herb", count: 4 }
      ]
    }
  },
  "Victreebel": {
    pokedexNumber: 71,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Durin Berry",
    berryYieldCount: 1,
    helpFrequency: 2800,
    baseCarryLimit: 27,
    baseIngredientDropRate: 0.233,
    baseSkillTriggerRate: 0.039,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [{ name: "Snoozy Tomato", count: 2 }],
      lv30: [
        { name: "Soft Potato", count: 4 },
        { name: "Snoozy Tomato", count: 5 }
      ],
      lv60: [
        { name: "Large Leek", count: 4 },
        { name: "Soft Potato", count: 6 },
        { name: "Snoozy Tomato", count: 7 }
      ]
    }
  },
  "Golem": {
    pokedexNumber: 76,
    sleepType: "Slumbering",
    specialty: "Ingredients",
    berryType: "Sitrus Berry",
    berryYieldCount: 1,
    helpFrequency: 3100,
    baseCarryLimit: 26,
    baseIngredientDropRate: 0.280,
    baseSkillTriggerRate: 0.052,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Greengrass Soybeans", count: 2 }],
      lv30: [
        { name: "Soft Potato", count: 4 },
        { name: "Greengrass Soybeans", count: 5 }
      ],
      lv60: [
        { name: "Tasty Mushroom", count: 4 },
        { name: "Soft Potato", count: 6 },
        { name: "Greengrass Soybeans", count: 7 }
      ]
    }
  },
  "Slowbro": {
    pokedexNumber: 80,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Oran Berry",
    berryYieldCount: 1,
    helpFrequency: 3800,
    baseCarryLimit: 21,
    baseIngredientDropRate: 0.197,
    baseSkillTriggerRate: 0.080,
    pityProcHelpCountLimit: 38,
    mainSkill: "Energizing Cheer S",
    ingredientPools: {
      lv1: [{ name: "Soothing Cacao", count: 1 }],
      lv30: [
        { name: "Slowpoke Tail", count: 1 },
        { name: "Soothing Cacao", count: 2 }
      ],
      lv60: [
        { name: "Slowpoke Tail", count: 2 },
        { name: "Soothing Cacao", count: 4 },
        { name: "Snoozy Tomato", count: 5 }
      ]
    }
  },
  "Farfetch'd": {
    pokedexNumber: 83,
    sleepType: "Slumbering",
    specialty: "Ingredients",
    berryType: "Pamtre Berry",
    berryYieldCount: 1,
    helpFrequency: 3000,
    baseCarryLimit: 18,
    baseIngredientDropRate: 0.160,
    baseSkillTriggerRate: 0.043,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Large Leek", count: 2 }],
      lv30: [
        { name: "Large Leek", count: 5 },
        { name: "Bean Sausage", count: 8 }
      ],
      lv60: [
        { name: "Warming Ginger", count: 12 },
        { name: "Bean Sausage", count: 13 },
        { name: "Large Leek", count: 7 }
      ]
    }
  },
  "Dodrio": {
    pokedexNumber: 85,
    sleepType: "Slumbering",
    specialty: "Berries",
    berryType: "Pamtre Berry",
    berryYieldCount: 2,
    helpFrequency: 2300,
    baseCarryLimit: 26,
    baseIngredientDropRate: 0.184,
    baseSkillTriggerRate: 0.020,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [{ name: "Greengrass Soybeans", count: 1 }],
      lv30: [
        { name: "Greengrass Soybeans", count: 2 },
        { name: "Soothing Cacao", count: 1 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 2 },
        { name: "Greengrass Soybeans", count: 4 },
        { name: "Bean Sausage", count: 3 }
      ]
    }
  },
  "Gengar": {
    pokedexNumber: 94,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Bluk Berry",
    berryYieldCount: 1,
    helpFrequency: 2200,
    baseCarryLimit: 28,
    baseIngredientDropRate: 0.161,
    baseSkillTriggerRate: 0.024,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Fiery Herb", count: 2 }],
      lv30: [
        { name: "Tasty Mushroom", count: 4 },
        { name: "Fiery Herb", count: 5 }
      ],
      lv60: [
        { name: "Tasty Mushroom", count: 6 },
        { name: "Fiery Herb", count: 7 },
        { name: "Pure Oil", count: 8 }
      ]
    }
  },
  "Onix": {
    pokedexNumber: 95,
    sleepType: "Slumbering",
    specialty: "Berries",
    berryType: "Sitrus Berry",
    berryYieldCount: 2,
    helpFrequency: 3100,
    baseCarryLimit: 22,
    baseIngredientDropRate: 0.132,
    baseSkillTriggerRate: 0.023,
    pityProcHelpCountLimit: 78,
    mainSkill: "Ingredient Magnet S",
    ingredientPools: {
      lv1: [{ name: "Snoozy Tomato", count: 1 }],
      lv30: [
        { name: "Bean Sausage", count: 2 },
        { name: "Snoozy Tomato", count: 2 }
      ],
      lv60: [
        { name: "Soft Potato", count: 3 },
        { name: "Bean Sausage", count: 4 },
        { name: "Snoozy Tomato", count: 4 }
      ]
    }
  },
  "Marowak": {
    pokedexNumber: 105,
    sleepType: "Slumbering",
    specialty: "Berries",
    berryType: "Figy Berry",
    berryYieldCount: 2,
    helpFrequency: 3300,
    baseCarryLimit: 20,
    baseIngredientDropRate: 0.225,
    baseSkillTriggerRate: 0.045,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [{ name: "Warming Ginger", count: 1 }],
      lv30: [
        { name: "Warming Ginger", count: 2 },
        { name: "Soothing Cacao", count: 2 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 3 },
        { name: "Warming Ginger", count: 4 }
      ]
    }
  },
  "Chansey": {
    pokedexNumber: 113,
    sleepType: "Snoozing",
    specialty: "Ingredients",
    berryType: "Persim Berry",
    berryYieldCount: 1,
    helpFrequency: 3300,
    baseCarryLimit: 20,
    baseIngredientDropRate: 0.236,
    baseSkillTriggerRate: 0.023,
    pityProcHelpCountLimit: 78,
    mainSkill: "Energy for Everyone S",
    ingredientPools: {
      lv1: [{ name: "Fancy Egg", count: 2 }],
      lv30: [
        { name: "Soft Potato", count: 4 },
        { name: "Fancy Egg", count: 5 }
      ],
      lv60: [
        { name: "Soft Potato", count: 7 },
        { name: "Fancy Egg", count: 7 },
        { name: "Honey", count: 8 }
      ]
    }
  },
  "Kangaskhan": {
    pokedexNumber: 115,
    sleepType: "Snoozing",
    specialty: "Ingredients",
    berryType: "Persim Berry",
    berryYieldCount: 1,
    helpFrequency: 2650,
    baseCarryLimit: 21,
    baseIngredientDropRate: 0.222,
    baseSkillTriggerRate: 0.032,
    pityProcHelpCountLimit: 78,
    mainSkill: "Ingredient Magnet S",
    ingredientPools: {
      lv1: [{ name: "Warming Ginger", count: 2 }],
      lv30: [
        { name: "Soft Potato", count: 4 },
        { name: "Warming Ginger", count: 5 }
      ],
      lv60: [
        { name: "Greengrass Soybeans", count: 6 },
        { name: "Soft Potato", count: 7 },
        { name: "Warming Ginger", count: 7 }
      ]
    }
  },
  "Mr. Mime": {
    pokedexNumber: 122,
    sleepType: "Snoozing",
    specialty: "Ingredients",
    berryType: "Mago Berry",
    berryYieldCount: 1,
    helpFrequency: 2800,
    baseCarryLimit: 22,
    baseIngredientDropRate: 0.216,
    baseSkillTriggerRate: 0.039,
    pityProcHelpCountLimit: 78,
    mainSkill: "Mimic (Skill Copy)",
    ingredientPools: {
      lv1: [{ name: "Snoozy Tomato", count: 2 }],
      lv30: [
        { name: "Soft Potato", count: 4 },
        { name: "Snoozy Tomato", count: 5 }
      ],
      lv60: [
        { name: "Large Leek", count: 4 },
        { name: "Soft Potato", count: 6 },
        { name: "Snoozy Tomato", count: 7 }
      ]
    }
  },
  "Pinsir": {
    pokedexNumber: 127,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Lum Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 24,
    baseIngredientDropRate: 0.216,
    baseSkillTriggerRate: 0.031,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength M",
    ingredientPools: {
      lv1: [{ name: "Honey", count: 2 }],
      lv30: [
        { name: "Honey", count: 5 },
        { name: "Fancy Apple", count: 5 }
      ],
      lv60: [
        { name: "Honey", count: 7 },
        { name: "Bean Sausage", count: 7 },
        { name: "Fancy Apple", count: 8 }
      ]
    }
  },
  "Ditto": {
    pokedexNumber: 132,
    sleepType: "Snoozing",
    specialty: "Ingredients",
    berryType: "Persim Berry",
    berryYieldCount: 1,
    helpFrequency: 3500,
    baseCarryLimit: 17,
    baseIngredientDropRate: 0.201,
    baseSkillTriggerRate: 0.036,
    pityProcHelpCountLimit: 78,
    mainSkill: "Transform (Skill Copy)",
    ingredientPools: {
      lv1: [{ name: "Pure Oil", count: 2 }],
      lv30: [
        { name: "Large Leek", count: 3 },
        { name: "Pure Oil", count: 5 }
      ],
      lv60: [
        { name: "Slowpoke Tail", count: 3 },
        { name: "Large Leek", count: 5 },
        { name: "Pure Oil", count: 7 }
      ]
    }
  },
    "Vaporeon": {
  pokedexNumber: 134,
  sleepType: "Slumbering",
  specialty: "Skills",
  berryType: "Oran Berry",
  berryYieldCount: 1,
  helpFrequency: 3100,
  baseCarryLimit: 18,
  baseIngredientDropRate: 0.212,
  baseSkillTriggerRate: 0.061,
  pityProcHelpCountLimit: 46,
  mainSkill: "Ingredient Magnet S",
  ingredientPools: {
    lv1: [
      { name: "Moomoo Milk", count: 1 }
    ],
    lv30: [
      { name: "Moomoo Milk", count: 2 },
      { name: "Soothing Cacao", count: 1 }
    ],
    lv60: [
      { name: "Moomoo Milk", count: 4 },
      { name: "Soothing Cacao", count: 2 },
      { name: "Bean Sausage", count: 3 }
    ]
  }
},
  "Jolteon": {
    pokedexNumber: 135,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Grepa Berry",
    berryYieldCount: 1,
    helpFrequency: 2200,
    baseCarryLimit: 22,
    baseIngredientDropRate: 0.151,
    baseSkillTriggerRate: 0.039,
    pityProcHelpCountLimit: 65,
    mainSkill: "Extra Helpful S",
    ingredientPools: {
      lv1: [{ name: "Moomoo Milk", count: 1 }],
      lv30: [
        { name: "Moomoo Milk", count: 2 },
        { name: "Soothing Cacao", count: 1 }
      ],
      lv60: [
        { name: "Moomoo Milk", count: 4 },
        { name: "Bean Sausage", count: 3 },
        { name: "Soothing Cacao", count: 2 }
      ]
    }
  },
     "Flareon": {
  pokedexNumber: 136,
  sleepType: "Snoozing",
  specialty: "Skills",
  berryType: "Leppa Berry",
  berryYieldCount: 1,
  helpFrequency: 2700,
  baseCarryLimit: 19,
  baseIngredientDropRate: 0.185,
  baseSkillTriggerRate: 0.052,
  pityProcHelpCountLimit: 53,
  mainSkill: "Cooking Power-Up S",
  ingredientPools: {
    lv1: [
      { name: "Moomoo Milk", count: 1 }
    ],
    lv30: [
      { name: "Moomoo Milk", count: 2 },
      { name: "Soothing Cacao", count: 1 }
    ],
    lv60: [
      { name: "Moomoo Milk", count: 4 },
      { name: "Soothing Cacao", count: 2 },
      { name: "Bean Sausage", count: 3 }
    ]
  }
},
  "Dragonite": {
    pokedexNumber: 149,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Yache Berry",
    berryYieldCount: 1,
    helpFrequency: 2600,
    baseCarryLimit: 30,
    baseIngredientDropRate: 0.264,
    baseSkillTriggerRate: 0.026,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [{ name: "Fiery Herb", count: 2 }],
      lv30: [
        { name: "Greengrass Corn", count: 4 },
        { name: "Fiery Herb", count: 5 }
      ],
      lv60: [
        { name: "Fiery Herb", count: 7 },
        { name: "Greengrass Corn", count: 7 },
        { name: "Pure Oil", count: 8 }
      ]
    }
  },
  "Meganium": {
    pokedexNumber: 154,
    sleepType: "Dozing",
    specialty: "Berries",
    berryType: "Durin Berry",
    berryYieldCount: 2,
    helpFrequency: 2800,
    baseCarryLimit: 30,
    baseIngredientDropRate: 0.175,
    baseSkillTriggerRate: 0.046,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Soothing Cacao", count: 1 }],
      lv30: [
        { name: "Soothing Cacao", count: 2 },
        { name: "Honey", count: 3 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 4 },
        { name: "Large Leek", count: 3 },
        { name: "Honey", count: 5 }
      ]
    }
  },
  "Typhlosion": {
    pokedexNumber: 157,
    sleepType: "Snoozing",
    specialty: "Berries",
    berryType: "Leppa Berry",
    berryYieldCount: 2,
    helpFrequency: 2400,
    baseCarryLimit: 33,
    baseIngredientDropRate: 0.208,
    baseSkillTriggerRate: 0.039,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Warming Ginger", count: 1 }],
      lv30: [
        { name: "Fiery Herb", count: 2 },
        { name: "Warming Ginger", count: 2 }
      ],
      lv60: [
        { name: "Fiery Herb", count: 3 },
        { name: "Warming Ginger", count: 4 },
        { name: "Pure Oil", count: 3 }
      ]
    }
  },
  "Feraligatr": {
    pokedexNumber: 160,
    sleepType: "Slumbering",
    specialty: "Berries",
    berryType: "Oran Berry",
    berryYieldCount: 2,
    helpFrequency: 2800,
    baseCarryLimit: 29,
    baseIngredientDropRate: 0.257,
    baseSkillTriggerRate: 0.055,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Bean Sausage", count: 1 }],
      lv30: [
        { name: "Bean Sausage", count: 2 },
        { name: "Pure Oil", count: 2 }
      ],
      lv60: [
        { name: "Pure Oil", count: 3 },
        { name: "Bean Sausage", count: 4 }
      ]
    }
  },
  "Xatu": {
    pokedexNumber: 178,
    sleepType: "Snoozing",
    specialty: "Berries",
    berryType: "Mago Berry",
    berryYieldCount: 2,
    helpFrequency: 2500,
    baseCarryLimit: 24,
    baseIngredientDropRate: 0.191,
    baseSkillTriggerRate: 0.025,
    pityProcHelpCountLimit: 78,
    mainSkill: "Ingredient Magnet S",
    ingredientPools: {
      lv1: [{ name: "Fancy Egg", count: 1 }],
      lv30: [
        { name: "Fancy Egg", count: 2 },
        { name: "Soothing Cacao", count: 2 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 3 },
        { name: "Fancy Egg", count: 4 },
        { name: "Fancy Apple", count: 5 }
      ]
    }
  },
  "Ampharos": {
    pokedexNumber: 181,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Grepa Berry",
    berryYieldCount: 1,
    helpFrequency: 2500,
    baseCarryLimit: 25,
    baseIngredientDropRate: 0.130,
    baseSkillTriggerRate: 0.047,
    pityProcHelpCountLimit: 57,
    mainSkill: "Charge Strength M",
    ingredientPools: {
      lv1: [{ name: "Fiery Herb", count: 1 }],
      lv30: [
        { name: "Fiery Herb", count: 2 },
        { name: "Fancy Egg", count: 3 }
      ],
      lv60: [
        { name: "Fancy Egg", count: 4 },
        { name: "Fiery Herb", count: 4 }
      ]
    }
  },
  "Sudowoodo": {
    pokedexNumber: 185,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Sitrus Berry",
    berryYieldCount: 1,
    helpFrequency: 4000,
    baseCarryLimit: 21,
    baseIngredientDropRate: 0.217,
    baseSkillTriggerRate: 0.072,
    pityProcHelpCountLimit: 36,
    mainSkill: "Charge Strength M",
    ingredientPools: {
      lv1: [{ name: "Snoozy Tomato", count: 1 }],
      lv30: [
        { name: "Greengrass Soybeans", count: 2 },
        { name: "Snoozy Tomato", count: 2 }
      ],
      lv60: [
        { name: "Greengrass Soybeans", count: 4 },
        { name: "Tasty Mushroom", count: 2 },
        { name: "Snoozy Tomato", count: 4 }
      ]
    }
  },
  "Quagsire": {
    pokedexNumber: 195,
    sleepType: "Slumbering",
    specialty: "Ingredients",
    berryType: "Oran Berry",
    berryYieldCount: 1,
    helpFrequency: 3400,
    baseCarryLimit: 21,
    baseIngredientDropRate: 0.190,
    baseSkillTriggerRate: 0.032,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [{ name: "Tasty Mushroom", count: 2 }],
      lv30: [
        { name: "Soft Potato", count: 6 },
        { name: "Tasty Mushroom", count: 5 }
      ],
      lv60: [
        { name: "Soft Potato", count: 8 },
        { name: "Tasty Mushroom", count: 7 },
        { name: "Bean Sausage", count: 10 }
      ]
    }
  },
  "Espeon": {
    pokedexNumber: 196,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Mago Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 21,
    baseIngredientDropRate: 0.164,
    baseSkillTriggerRate: 0.044,
    pityProcHelpCountLimit: 60,
    mainSkill: "Charge Strength M",
     ingredientPools: {
      lv1: [{ name: "Moomoo Milk", count: 1 }],
      lv30: [
        { name: "Soothing Cacao", count: 1 },
        { name: "Moomoo Milk", count: 2 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 2 },
        { name: "Bean Sausage", count: 3 },
        { name: "Moomoo Milk", count: 4 }
      ]
    }
  },
  "Umbreon": {
    pokedexNumber: 197,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Wiki Berry",
    berryYieldCount: 1,
    helpFrequency: 3200,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.219,
    baseSkillTriggerRate: 0.101,
    pityProcHelpCountLimit: 45,
    mainSkill: "Moonlight (Charge Energy S)",
    ingredientPools: {
      lv1: [{ name: "Moomoo Milk", count: 1 }],
      lv30: [
        { name: "Soothing Cacao", count: 1 },
        { name: "Moomoo Milk", count: 2 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 2 },
        { name: "Bean Sausage", count: 3 },
        { name: "Moomoo Milk", count: 4 }
      ]
    }
  },
  "Slowking": {
    pokedexNumber: 199,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Oran Berry",
    berryYieldCount: 1,
    helpFrequency: 3400,
    baseCarryLimit: 22,
    baseIngredientDropRate: 0.166,
    baseSkillTriggerRate: 0.087,
    pityProcHelpCountLimit: 42,
    mainSkill: "Energizing Cheer S",
    ingredientPools: {
      lv1: [{ name: "Soothing Cacao", count: 1 }],
      lv30: [
        { name: "Slowpoke Tail", count: 1 },
        { name: "Soothing Cacao", count: 2 }
      ],
      lv60: [
        { name: "Slowpoke Tail", count: 2 },
        { name: "Soothing Cacao", count: 4 },
        { name: "Snoozy Tomato", count: 5 }
      ]
    }
  },
  "Wobbuffet": {
    pokedexNumber: 202,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Mago Berry",
    berryYieldCount: 1,
    helpFrequency: 3500,
    baseCarryLimit: 21,
    baseIngredientDropRate: 0.211,
    baseSkillTriggerRate: 0.082,
    pityProcHelpCountLimit: 41,
    mainSkill: "Energizing Cheer S",
    ingredientPools: {
      lv1: [{ name: "Fancy Apple", count: 1 }],
      lv30: [
        { name: "Fancy Apple", count: 2 },
        { name: "Tasty Mushroom", count: 1 }
      ],
      lv60: [
        { name: "Fancy Apple", count: 4 },
        { name: "Tasty Mushroom", count: 2 },
        { name: "Pure Oil", count: 3 }
      ]
    }
  },
  "Steelix": {
    pokedexNumber: 208,
    sleepType: "Slumbering",
    specialty: "Berries",
    berryType: "Belue Berry",
    berryYieldCount: 2,
    helpFrequency: 3000,
    baseCarryLimit: 30,
    baseIngredientDropRate: 0.154,
    baseSkillTriggerRate: 0.032,
    pityProcHelpCountLimit: 78,
    mainSkill: "Ingredient Magnet S",
    ingredientPools: {
      lv1: [{ name: "Snoozy Tomato", count: 1 }],
      lv30: [
        { name: "Bean Sausage", count: 2 },
        { name: "Snoozy Tomato", count: 2 }
      ],
      lv60: [
        { name: "Soft Potato", count: 3 },
        { name: "Bean Sausage", count: 3 },
        { name: "Snoozy Tomato", count: 4 }
      ]
    }
  },
  "Shuckle": {
    pokedexNumber: 213,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Lum Berry",
    berryYieldCount: 1,
    helpFrequency: 3600,
    baseCarryLimit: 16,
    baseIngredientDropRate: 0.205,
    baseSkillTriggerRate: 0.059,
    pityProcHelpCountLimit: 40,
    mainSkill: "Berry Juice (Energy for Everyone S)",
    ingredientPools: {
      lv1: [{ name: "Pure Oil", count: 1 }],
      lv30: [
        { name: "Pure Oil", count: 2 },
        { name: "Rousing Coffee", count: 2 }
      ],
      lv60: [
        { name: "Pure Oil", count: 4 },
        { name: "Honey", count: 4 },
        { name: "Rousing Coffee", count: 3 }
      ]
    }
  },
  "Heracross": {
    pokedexNumber: 214,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Lum Berry",
    berryYieldCount: 1,
    helpFrequency: 2300,
    baseCarryLimit: 20,
    baseIngredientDropRate: 0.158,
    baseSkillTriggerRate: 0.047,
    pityProcHelpCountLimit: 62,
    mainSkill: "Bulk Up (Cooking Assist S)",
    ingredientPools: {
      lv1: [{ name: "Honey", count: 1 }],
      lv30: [
        { name: "Tasty Mushroom", count: 1 },
        { name: "Honey", count: 2 }
      ],
      lv60: [
        { name: "Tasty Mushroom", count: 2 },
        { name: "Honey", count: 4 },
        { name: "Bean Sausage", count: 4 }
      ]
    }
  },
  "Delibird": {
    pokedexNumber: 225,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Pamtre Berry",
    berryYieldCount: 1,
    helpFrequency: 2500,
    baseCarryLimit: 20,
    baseIngredientDropRate: 0.188,
    baseSkillTriggerRate: 0.030,
    pityProcHelpCountLimit: 78,
    mainSkill: "Present (Ingredient Magnet S)",
    ingredientPools: {
      lv1: [{ name: "Fancy Egg", count: 2 }],
      lv30: [
        { name: "Fancy Apple", count: 6 },
        { name: "Fancy Egg", count: 5 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 5 },
        { name: "Fancy Apple", count: 9 },
        { name: "Fancy Egg", count: 7 }
      ]
    }
  },
  "Houndour": {
    pokedexNumber: 228,
    sleepType: "Dozing",
    specialty: "Berries",
    berryType: "Wiki Berry",
    berryYieldCount: 2,
    helpFrequency: 4900,
    baseCarryLimit: 10,
    baseIngredientDropRate: 0.201,
    baseSkillTriggerRate: 0.037,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength M",
    ingredientPools: {
      lv1: [{ name: "Fiery Herb", count: 1 }],
      lv30: [
        { name: "Fiery Herb", count: 2 },
        { name: "Warming Ginger", count: 3 }
      ],
      lv60: [
        { name: "Large Leek", count: 3 },
        { name: "Fiery Herb", count: 4 },
        { name: "Warming Ginger", count: 4 }
      ]
    }
  },
  "Houndoom": {
    pokedexNumber: 229,
    sleepType: "Dozing",
    specialty: "Berries",
    berryType: "Wiki Berry",
    berryYieldCount: 2,
    helpFrequency: 3300,
    baseCarryLimit: 21,
    baseIngredientDropRate: 0.203,
    baseSkillTriggerRate: 0.040,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength M",
    ingredientPools: {
      lv1: [{ name: "Fiery Herb", count: 1 }],
      lv30: [
        { name: "Fiery Herb", count: 2 },
        { name: "Warming Ginger", count: 3 }
      ],
      lv60: [
        { name: "Large Leek", count: 3 },
        { name: "Fiery Herb", count: 4 },
        { name: "Warming Ginger", count: 4 }
      ]
    }
  },
  "Blissey": {
    pokedexNumber: 242,
    sleepType: "Snoozing",
    specialty: "Ingredients",
    berryType: "Persim Berry",
    berryYieldCount: 1,
    helpFrequency: 3100,
    baseCarryLimit: 31,
    baseIngredientDropRate: 0.238,
    baseSkillTriggerRate: 0.023,
    pityProcHelpCountLimit: 78,
    mainSkill: "Energy for Everyone S",
    ingredientPools: {
      lv1: [{ name: "Fancy Egg", count: 2 }],
      lv30: [
        { name: "Soft Potato", count: 4 },
        { name: "Fancy Egg", count: 5 }
      ],
      lv60: [
        { name: "Soft Potato", count: 7 },
        { name: "Fancy Egg", count: 7 },
        { name: "Honey", count: 8 }
      ]
    }
  },
  "Raikou": {
    pokedexNumber: 243,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Grepa Berry",
    berryYieldCount: 1,
    helpFrequency: 2100,
    baseCarryLimit: 22,
    baseIngredientDropRate: 0.192,
    baseSkillTriggerRate: 0.019,
    pityProcHelpCountLimit: 68,
    mainSkill: "Helper Boost",
    ingredientPools: {
      lv1: [{ name: "Bean Sausage", count: 1 }],
      lv30: [
        { name: "Fiery Herb", count: 2 },
        { name: "Bean Sausage", count: 2 }
      ],
      lv60: [
        { name: "Large Leek", count: 2 },
        { name: "Fiery Herb", count: 3 },
        { name: "Bean Sausage", count: 4 }
      ]
    }
  },
  "Entei": {
    pokedexNumber: 244,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Leppa Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.187,
    baseSkillTriggerRate: 0.023,
    pityProcHelpCountLimit: 60,
    mainSkill: "Helper Boost",
    ingredientPools: {
      lv1: [{ name: "Pure Oil", count: 1 }],
      lv30: [
        { name: "Pure Oil", count: 2 },
        { name: "Snoozy Tomato", count: 2 }
      ],
      lv60: [
        { name: "Tasty Mushroom", count: 3 },
        { name: "Snoozy Tomato", count: 4 },
        { name: "Pure Oil", count: 4 }
      ]
    }
  },
  "Suicune": {
    pokedexNumber: 245,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Oran Berry",
    berryYieldCount: 1,
    helpFrequency: 2700,
    baseCarryLimit: 17,
    baseIngredientDropRate: 0.277,
    baseSkillTriggerRate: 0.026,
    pityProcHelpCountLimit: 53,
    mainSkill: "Helper Boost",
    ingredientPools: {
      lv1: [{ name: "Fancy Apple", count: 1 }],
      lv30: [
        { name: "Fancy Apple", count: 2 },
        { name: "Pure Oil", count: 1 }
      ],
      lv60: [
        { name: "Fancy Apple", count: 4 },
        { name: "Greengrass Corn", count: 2 },
        { name: "Pure Oil", count: 3 }
      ]
    }
  },
  "Tyranitar": {
    pokedexNumber: 248,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Wiki Berry",
    berryYieldCount: 1,
    helpFrequency: 2700,
    baseCarryLimit: 29,
    baseIngredientDropRate: 0.266,
    baseSkillTriggerRate: 0.052,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [{ name: "Warming Ginger", count: 2 }],
      lv30: [
        { name: "Greengrass Soybeans", count: 5 },
        { name: "Warming Ginger", count: 5 }
      ],
      lv60: [
        { name: "Greengrass Soybeans", count: 8 },
        { name: "Bean Sausage", count: 7 },
        { name: "Warming Ginger", count: 7 }
      ]
    }
  },
  "Sceptile": {
    pokedexNumber: 254,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Durin Berry",
    berryYieldCount: 1,
    helpFrequency: 2300,
    baseCarryLimit: 27,
    baseIngredientDropRate: 0.107,
    baseSkillTriggerRate: 0.030,
    pityProcHelpCountLimit: 62,
    mainSkill: "Berry Burst",
    ingredientPools: {
      lv1: [{ name: "Fancy Egg", count: 1 }],
      lv30: [
        { name: "Fancy Egg", count: 2 },
        { name: "Rousing Coffee", count: 2 }
      ],
      lv60: [
        { name: "Fancy Egg", count: 4 },
        { name: "Rousing Coffee", count: 3 },
        { name: "Large Leek", count: 2 }
      ]
    }
  },
  "Blaziken": {
    pokedexNumber: 257,
    sleepType: "Slumbering",
    specialty: "Berries",
    berryType: "Cheri Berry",
    berryYieldCount: 2,
    helpFrequency: 2600,
    baseCarryLimit: 32,
    baseIngredientDropRate: 0.153,
    baseSkillTriggerRate: 0.049,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [{ name: "Tasty Mushroom", count: 1 }],
      lv30: [
        { name: "Tasty Mushroom", count: 2 },
        { name: "Greengrass Soybeans", count: 4 }
      ],
      lv60: [
        { name: "Greengrass Soybeans", count: 6 },
        { name: "Pure Oil", count: 5 },
        { name: "Tasty Mushroom", count: 4 }
      ]
    }
  },
  "Swampert": {
    pokedexNumber: 260,
    sleepType: "Slumbering",
    specialty: "Berries",
    berryType: "Figy Berry",
    berryYieldCount: 2,
    helpFrequency: 2800,
    baseCarryLimit: 30,
    baseIngredientDropRate: 0.146,
    baseSkillTriggerRate: 0.034,
    pityProcHelpCountLimit: 78,
    mainSkill: "Tasty Chance S",
    ingredientPools: {
      lv1: [{ name: "Greengrass Corn", count: 1 }],
      lv30: [
        { name: "Greengrass Corn", count: 2 },
        { name: "Moomoo Milk", count: 3 }
      ],
      lv60: [
        { name: "Tasty Mushroom", count: 3 },
        { name: "Greengrass Corn", count: 4 },
        { name: "Moomoo Milk", count: 5 }
      ]
    }
  },
  "Gardevoir": {
    pokedexNumber: 282,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Mago Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 28,
    baseIngredientDropRate: 0.144,
    baseSkillTriggerRate: 0.042,
    pityProcHelpCountLimit: 60,
    mainSkill: "Energy for Everyone S",
    ingredientPools: {
      lv1: [{ name: "Fancy Apple", count: 1 }],
      lv30: [
        { name: "Fancy Apple", count: 2 },
        { name: "Greengrass Corn", count: 1 }
      ],
      lv60: [
        { name: "Fancy Apple", count: 4 },
        { name: "Greengrass Corn", count: 2 },
        { name: "Large Leek", count: 2 }
      ]
    }
  },
  "Slaking": {
    pokedexNumber: 289,
    sleepType: "Snoozing",
    specialty: "Berries",
    berryType: "Persim Berry",
    berryYieldCount: 2,
    helpFrequency: 3600,
    baseCarryLimit: 26,
    baseIngredientDropRate: 0.339,
    baseSkillTriggerRate: 0.067,
    pityProcHelpCountLimit: 78,
    mainSkill: "Ingredient Magnet S",
    ingredientPools: {
      lv1: [{ name: "Snoozy Tomato", count: 1 }],
      lv30: [
        { name: "Honey", count: 2 },
        { name: "Snoozy Tomato", count: 2 }
      ],
      lv60: [
        { name: "Fancy Apple", count: 4 },
        { name: "Honey", count: 4 },
        { name: "Snoozy Tomato", count: 4 }
      ]
    }
  },
  "Sableye": {
    pokedexNumber: 302,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Wiki Berry",
    berryYieldCount: 1,
    helpFrequency: 3600,
    baseCarryLimit: 16,
    baseIngredientDropRate: 0.188,
    baseSkillTriggerRate: 0.068,
    pityProcHelpCountLimit: 40,
    mainSkill: "Dream Shard Magnet S",
    ingredientPools: {
      lv1: [{ name: "Pure Oil", count: 1 }],
      lv30: [
        { name: "Tasty Mushroom", count: 2 },
        { name: "Pure Oil", count: 2 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 3 },
        { name: "Tasty Mushroom", count: 3 },
        { name: "Pure Oil", count: 4 }
      ]
    }
  },
  "Mawile": {
    pokedexNumber: 303,
    sleepType: "Slumbering",
    specialty: "Ingredients",
    berryType: "Belue Berry",
    berryYieldCount: 1,
    helpFrequency: 3200,
    baseCarryLimit: 17,
    baseIngredientDropRate: 0.204,
    baseSkillTriggerRate: 0.038,
    pityProcHelpCountLimit: 78,
    mainSkill: "Hyper Cutter (Ingredient Draw S)",
    ingredientPools: {
      lv1: [{ name: "Pure Oil", count: 2 }],
      lv30: [
        { name: "Greengrass Corn", count: 4 },
        { name: "Pure Oil", count: 5 }
      ],
      lv60: [
        { name: "Greengrass Corn", count: 6 },
        { name: "Pure Oil", count: 7 },
        { name: "Snoozy Tomato", count: 8 }
      ]
    }
  },
  "Aggron": {
    pokedexNumber: 306,
    sleepType: "Slumbering",
    specialty: "Ingredients",
    berryType: "Belue Berry",
    berryYieldCount: 1,
    helpFrequency: 3000,
    baseCarryLimit: 28,
    baseIngredientDropRate: 0.285,
    baseSkillTriggerRate: 0.052,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [{ name: "Bean Sausage", count: 2 }],
      lv30: [
        { name: "Rousing Coffee", count: 3 },
        { name: "Bean Sausage", count: 5 }
      ],
      lv60: [
        { name: "Greengrass Soybeans", count: 8 },
        { name: "Rousing Coffee", count: 5 },
        { name: "Bean Sausage", count: 7 }
      ]
    }
  },
  "Plusle": {
    pokedexNumber: 311,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Grepa Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 16,
    baseIngredientDropRate: 0.103,
    baseSkillTriggerRate: 0.049,
    pityProcHelpCountLimit: 60,
    mainSkill: "Plus (Ingredient Magnet S)",
    ingredientPools: {
      lv1: [{ name: "Rousing Coffee", count: 1 }],
      lv30: [
        { name: "Rousing Coffee", count: 2 },
        { name: "Large Leek", count: 2 }
      ],
      lv60: [
        { name: "Large Leek", count: 3 },
        { name: "Rousing Coffee", count: 4 },
        { name: "Moomoo Milk", count: 6 }
      ]
    }
  },
  "Minun": {
    pokedexNumber: 312,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Grepa Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 16,
    baseIngredientDropRate: 0.174,
    baseSkillTriggerRate: 0.049,
    pityProcHelpCountLimit: 60,
    mainSkill: "Minus (Cooking Power-Up S)",
    ingredientPools: {
      lv1: [{ name: "Honey", count: 1 }],
      lv30: [
        { name: "Honey", count: 2 },
        { name: "Fancy Egg", count: 2 }
      ],
      lv60: [
        { name: "Honey", count: 3 },
        { name: "Fancy Egg", count: 3 },
        { name: "Soft Potato", count: 4 }
      ]
    }
  },
  "Swalot": {
    pokedexNumber: 317,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Chesto Berry",
    berryYieldCount: 1,
    helpFrequency: 3500,
    baseCarryLimit: 24,
    baseIngredientDropRate: 0.210,
    baseSkillTriggerRate: 0.070,
    pityProcHelpCountLimit: 41,
    mainSkill: "Dream Shard Magnet S",
    ingredientPools: {
      lv1: [{ name: "Greengrass Soybeans", count: 1 }],
      lv30: [
        { name: "Greengrass Soybeans", count: 2 },
        { name: "Tasty Mushroom", count: 1 }
      ],
      lv60: [
        { name: "Greengrass Soybeans", count: 4 },
        { name: "Tasty Mushroom", count: 2 },
        { name: "Honey", count: 4 }
      ]
    }
  },
  "Flygon": {
    pokedexNumber: 330,
    sleepType: "Slumbering",
    specialty: "Ingredients",
    berryType: "Figy Berry",
    berryYieldCount: 1,
    helpFrequency: 2700,
    baseCarryLimit: 27,
    baseIngredientDropRate: 0.172,
    baseSkillTriggerRate: 0.039,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Glossy Avocado", count: 2 }],
      lv30: [
        { name: "Glossy Avocado", count: 5 },
        { name: "Fiery Herb", count: 6 }
      ],
      lv60: [
        { name: "Greengrass Soybeans", count: 12 },
        { name: "Glossy Avocado", count: 7 },
        { name: "Fiery Herb", count: 9 }
      ]
    }
  },
  "Altaria": {
    pokedexNumber: 334,
    sleepType: "Dozing",
    specialty: "Berries",
    berryType: "Yache Berry",
    berryYieldCount: 2,
    helpFrequency: 3500,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.258,
    baseSkillTriggerRate: 0.061,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [{ name: "Fancy Egg", count: 1 }],
      lv30: [
        { name: "Greengrass Soybeans", count: 2 },
        { name: "Fancy Egg", count: 2 }
      ],
      lv60: [
        { name: "Fancy Apple", count: 3 },
        { name: "Greengrass Soybeans", count: 3 },
        { name: "Fancy Egg", count: 4 }
      ]
    }
  },
  "Shuppet": {
    pokedexNumber: 353,
    sleepType: "Dozing",
    specialty: "Berries",
    berryType: "Bluk Berry",
    berryYieldCount: 2,
    helpFrequency: 3900,
    baseCarryLimit: 11,
    baseIngredientDropRate: 0.179,
    baseSkillTriggerRate: 0.033,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Pure Oil", count: 1 }],
      lv30: [
        { name: "Pure Oil", count: 2 },
        { name: "Warming Ginger", count: 2 }
      ],
      lv60: [
        { name: "Pure Oil", count: 4 },
        { name: "Warming Ginger", count: 4 },
        { name: "Tasty Mushroom", count: 3 }
      ]
    }
  },
  "Banette": {
    pokedexNumber: 354,
    sleepType: "Dozing",
    specialty: "Berries",
    berryType: "Bluk Berry",
    berryYieldCount: 2,
    helpFrequency: 2600,
    baseCarryLimit: 24,
    baseIngredientDropRate: 0.179,
    baseSkillTriggerRate: 0.033,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [{ name: "Pure Oil", count: 1 }],
      lv30: [
        { name: "Pure Oil", count: 2 },
        { name: "Warming Ginger", count: 2 }
      ],
      lv60: [
        { name: "Pure Oil", count: 4 },
        { name: "Warming Ginger", count: 4 },
        { name: "Tasty Mushroom", count: 3 }
      ]
    }
  },
  "Absol": {
    pokedexNumber: 359,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Wiki Berry",
    berryYieldCount: 1,
    helpFrequency: 2950,
    baseCarryLimit: 21,
    baseIngredientDropRate: 0.178,
    baseSkillTriggerRate: 0.038,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength M",
    ingredientPools: {
      lv1: [{ name: "Soothing Cacao", count: 2 }],
      lv30: [
        { name: "Fancy Apple", count: 8 },
        { name: "Soothing Cacao", count: 5 }
      ],
      lv60: [
        { name: "Tasty Mushroom", count: 6 },
        { name: "Fancy Apple", count: 10 },
        { name: "Soothing Cacao", count: 7 }
      ]
    }
  },
  "Walrein": {
    pokedexNumber: 365,
    sleepType: "Slumbering",
    specialty: "Berries",
    berryType: "Rawst Berry",
    berryYieldCount: 2,
    helpFrequency: 3000,
    baseCarryLimit: 28,
    baseIngredientDropRate: 0.223,
    baseSkillTriggerRate: 0.022,
    pityProcHelpCountLimit: 78,
    mainSkill: "Ingredient Magnet S",
    ingredientPools: {
      lv1: [{ name: "Pure Oil", count: 1 }],
      lv30: [
        { name: "Pure Oil", count: 2 },
        { name: "Bean Sausage", count: 3 }
      ],
      lv60: [
        { name: "Pure Oil", count: 4 },
        { name: "Warming Ginger", count: 4 },
        { name: "Bean Sausage", count: 4 }
      ]
    }
  },
  "Salamence": {
    pokedexNumber: 373,
    sleepType: "Dozing",
    specialty: "Berries",
    berryType: "Yache Berry",
    berryYieldCount: 2,
    helpFrequency: 2800,
    baseCarryLimit: 32,
    baseIngredientDropRate: 0.217,
    baseSkillTriggerRate: 0.034,
    pityProcHelpCountLimit: 78,
    mainSkill: "Cooking Power-Up S",
    ingredientPools: {
      lv1: [{ name: "Soft Potato", count: 1 }],
      lv30: [
        { name: "Soft Potato", count: 2 },
        { name: "Warming Ginger", count: 3 }
      ],
      lv60: [
        { name: "Bean Sausage", count: 4 },
        { name: "Soft Potato", count: 4 },
        { name: "Warming Ginger", count: 4 }
      ]
    }
  },
  "Latias": {
    pokedexNumber: 380,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Yache Berry",
    berryYieldCount: 1,
    helpFrequency: 2800,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.114,
    baseSkillTriggerRate: 0.049,
    pityProcHelpCountLimit: 51,
    mainSkill: "Heal Pulse (Energizing Cheer S)",
    ingredientPools: {
      lv1: [{ name: "Snoozy Tomato", count: 1 }],
      lv30: [
        { name: "Snoozy Tomato", count: 2 },
        { name: "Plump Pumpkin", count: 1 }
      ],
      lv60: [
        { name: "Plump Pumpkin", count: 2 },
        { name: "Snoozy Tomato", count: 4 },
        { name: "Tasty Mushroom", count: 2 }
      ]
    }
  },
  "Latios": {
    pokedexNumber: 381,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Yache Berry",
    berryYieldCount: 1,
    helpFrequency: 2800,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.198,
    baseSkillTriggerRate: 0.030,
    pityProcHelpCountLimit: 51,
    mainSkill: "Draco Meteor (Berry Burst)",
    ingredientPools: {
      lv1: [{ name: "Snoozy Tomato", count: 1 }],
      lv30: [
        { name: "Fancy Egg", count: 2 },
        { name: "Snoozy Tomato", count: 2 }
      ],
      lv60: [
        { name: "Snoozy Tomato", count: 4 },
        { name: "Fancy Egg", count: 3 },
        { name: "Moomoo Milk", count: 4 }
      ]
    }
  },
  "Torterra": {
    pokedexNumber: 389,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Figy Berry",
    berryYieldCount: 1,
    helpFrequency: 2900,
    baseCarryLimit: 27,
    baseIngredientDropRate: 0.156,
    baseSkillTriggerRate: 0.048,
    pityProcHelpCountLimit: 49,
    mainSkill: "Energy for Everyone S",
    ingredientPools: {
      lv1: [{ name: "Tasty Mushroom", count: 1 }],
      lv30: [
        { name: "Soft Potato", count: 3 },
        { name: "Tasty Mushroom", count: 2 }
      ],
      lv60: [
        { name: "Warming Ginger", count: 6 },
        { name: "Soft Potato", count: 5 },
        { name: "Tasty Mushroom", count: 4 }
      ]
    }
  },
  "Infernape": {
    pokedexNumber: 392,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Cheri Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 28,
    baseIngredientDropRate: 0.106,
    baseSkillTriggerRate: 0.033,
    pityProcHelpCountLimit: 60,
    mainSkill: "Berry Burst",
    ingredientPools: {
      lv1: [{ name: "Fiery Herb", count: 1 }],
      lv30: [
        { name: "Warming Ginger", count: 3 },
        { name: "Fiery Herb", count: 2 }
      ],
      lv60: [
        { name: "Rousing Coffee", count: 3 },
        { name: "Warming Ginger", count: 5 },
        { name: "Fiery Herb", count: 4 }
      ]
    }
  },
  "Empoleon": {
    pokedexNumber: 395,
    sleepType: "Slumbering",
    specialty: "Berries",
    berryType: "Belue Berry",
    berryYieldCount: 2,
    helpFrequency: 3200,
    baseCarryLimit: 28,
    baseIngredientDropRate: 0.168,
    baseSkillTriggerRate: 0.038,
    pityProcHelpCountLimit: 78,
    mainSkill: "Extra Helpful S",
    ingredientPools: {
      lv1: [{ name: "Fancy Egg", count: 1 }],
      lv30: [
        { name: "Fancy Egg", count: 2 },
        { name: "Large Leek", count: 1 }
      ],
      lv60: [
        { name: "Fancy Egg", count: 4 },
        { name: "Large Leek", count: 2 },
        { name: "Honey", count: 4 }
      ]
    }
  },
  "Luxray": {
    pokedexNumber: 405,
    sleepType: "Snoozing",
    specialty: "Ingredients",
    berryType: "Grepa Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 31,
    baseIngredientDropRate: 0.200,
    baseSkillTriggerRate: 0.023,
    pityProcHelpCountLimit: 78,
    mainSkill: "Cooking Power-Up S",
    ingredientPools: {
      lv1: [{ name: "Snoozy Tomato", count: 2 }],
      lv30: [
        { name: "Pure Oil", count: 4 },
        { name: "Snoozy Tomato", count: 5 }
      ],
      lv60: [
        { name: "Pure Oil", count: 6 },
        { name: "Rousing Coffee", count: 5 },
        { name: "Snoozy Tomato", count: 7 }
      ]
    }
  },
  "Drifblim": {
    pokedexNumber: 426,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Bluk Berry",
    berryYieldCount: 1,
    helpFrequency: 2500,
    baseCarryLimit: 22,
    baseIngredientDropRate: 0.128,
    baseSkillTriggerRate: 0.063,
    pityProcHelpCountLimit: 57,
    mainSkill: "Stockpile (Charge Strength S)",
    ingredientPools: {
      lv1: [{ name: "Greengrass Corn", count: 1 }],
      lv30: [
        { name: "Pure Oil", count: 2 },
        { name: "Greengrass Corn", count: 2 }
      ],
      lv60: [
        { name: "Soft Potato", count: 3 },
        { name: "Pure Oil", count: 3 },
        { name: "Greengrass Corn", count: 4 }
      ]
    }
  },
  "Honchkrow": {
    pokedexNumber: 430,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Wiki Berry",
    berryYieldCount: 1,
    helpFrequency: 3200,
    baseCarryLimit: 23,
    baseIngredientDropRate: 0.143,
    baseSkillTriggerRate: 0.067,
    pityProcHelpCountLimit: 45,
    mainSkill: "Super Luck (Ingredient Draw S)",
    ingredientPools: {
      lv1: [{ name: "Rousing Coffee", count: 1 }],
      lv30: [
        { name: "Greengrass Soybeans", count: 3 },
        { name: "Rousing Coffee", count: 2 }
      ],
      lv60: [
        { name: "Fiery Herb", count: 4 },
        { name: "Greengrass Soybeans", count: 6 },
        { name: "Rousing Coffee", count: 4 }
      ]
    }
  },
  "Spiritomb": {
    pokedexNumber: 442,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Wiki Berry",
    berryYieldCount: 1,
    helpFrequency: 3500,
    baseCarryLimit: 27,
    baseIngredientDropRate: 0.198,
    baseSkillTriggerRate: 0.036,
    pityProcHelpCountLimit: 78,
    mainSkill: "Extra Helpful S",
    ingredientPools: {
      lv1: [{ name: "Tasty Mushroom", count: 2 }],
      lv30: [
        { name: "Plump Pumpkin", count: 3 },
        { name: "Tasty Mushroom", count: 5 }
      ],
      lv60: [
        { name: "Large Leek", count: 6 },
        { name: "Plump Pumpkin", count: 5 },
        { name: "Tasty Mushroom", count: 7 }
      ]
    }
  },
  "Lucario": {
    pokedexNumber: 448,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Cheri Berry",
    berryYieldCount: 1,
    helpFrequency: 2600,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.15,
    baseSkillTriggerRate: 0.051,
    pityProcHelpCountLimit: 55,
    mainSkill: "Dream Shard Magnet S",
    ingredientPools: {
      lv1: [
        { name: "Pure Oil", count: 1 }
      ],
      lv30: [
        { name: "Soft Potato", count: 2 },
        { name: "Pure Oil", count: 2 }
      ],
      lv60: [
        { name: "Pure Oil", count: 4 },
        { name: "Fancy Egg", count: 4 },
        { name: "Soft Potato", count: 4 }
      ]
    }
  },
  "Toxicroak": {
    pokedexNumber: 454,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Chesto Berry",
    berryYieldCount: 1,
    helpFrequency: 3400,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.229,
    baseSkillTriggerRate: 0.043,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [
        { name: "Pure Oil", count: 2 }
      ],
      lv30: [
        { name: "Pure Oil", count: 4 },
        { name: "Bean Sausage", count: 5 }
      ],
      lv60: [
        { name: "Pure Oil", count: 7 },
        { name: "Bean Sausage", count: 8 }
      ]
    }
  },
  "Abomasnow": {
    pokedexNumber: 460,
    sleepType: "Slumbering",
    specialty: "Ingredients",
    berryType: "Rawst Berry",
    berryYieldCount: 1,
    helpFrequency: 3000,
    baseCarryLimit: 26,
    baseIngredientDropRate: 0.25,
    baseSkillTriggerRate: 0.044,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [
        { name: "Snoozy Tomato", count: 2 }
      ],
      lv30: [
        { name: "Fancy Egg", count: 4 },
        { name: "Snoozy Tomato", count: 5 }
      ],
      lv60: [
        { name: "Tasty Mushroom", count: 5 },
        { name: "Fancy Egg", count: 7 },
        { name: "Snoozy Tomato", count: 7 }
      ]
    }
  },
  "Weavile": {
    pokedexNumber: 461,
    sleepType: "Dozing",
    specialty: "Berries",
    berryType: "Wiki Berry",
    berryYieldCount: 2,
    helpFrequency: 2700,
    baseCarryLimit: 26,
    baseIngredientDropRate: 0.251,
    baseSkillTriggerRate: 0.018,
    pityProcHelpCountLimit: 78,
    mainSkill: "Tasty Chance S",
    ingredientPools: {
      lv1: [
        { name: "Bean Sausage", count: 1 }
      ],
      lv30: [
        { name: "Pure Oil", count: 2 },
        { name: "Bean Sausage", count: 2 }
      ],
      lv60: [
        { name: "Soft Potato", count: 3 },
        { name: "Pure Oil", count: 3 },
        { name: "Bean Sausage", count: 4 }
      ]
    }
  },
  "Magnezone": {
    pokedexNumber: 462,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Grepa Berry",
    berryYieldCount: 1,
    helpFrequency: 3100,
    baseCarryLimit: 23,
    baseIngredientDropRate: 0.179,
    baseSkillTriggerRate: 0.062,
    pityProcHelpCountLimit: 46,
    mainSkill: "Cooking Power-Up S",
    ingredientPools: {
      lv1: [
        { name: "Pure Oil", count: 1 }
      ],
      lv30: [
        { name: "Pure Oil", count: 2 },
        { name: "Fiery Herb", count: 2 }
      ],
      lv60: [
        { name: "Pure Oil", count: 4 },
        { name: "Fiery Herb", count: 3 }
      ]
    }
  },
  "Togekiss": {
    pokedexNumber: 468,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Pecha Berry",
    berryYieldCount: 1,
    helpFrequency: 2600,
    baseCarryLimit: 26,
    baseIngredientDropRate: 0.158,
    baseSkillTriggerRate: 0.053,
    pityProcHelpCountLimit: 55,
    mainSkill: "Metronome",
    ingredientPools: {
      lv1: [
        { name: "Fancy Egg", count: 1 }
      ],
      lv30: [
        { name: "Warming Ginger", count: 2 },
        { name: "Fancy Egg", count: 2 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 3 },
        { name: "Warming Ginger", count: 4 },
        { name: "Fancy Egg", count: 4 }
      ]
    }
  },
  "Leafeon": {
    pokedexNumber: 470,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Durin Berry",
    berryYieldCount: 1,
    helpFrequency: 3000,
    baseCarryLimit: 18,
    baseIngredientDropRate: 0.205,
    baseSkillTriggerRate: 0.069,
    pityProcHelpCountLimit: 48,
    mainSkill: "Energizing Cheer S",
    ingredientPools: {
      lv1: [{ name: "Moomoo Milk", count: 1 }],
      lv30: [
        { name: "Soothing Cacao", count: 1 },
        { name: "Moomoo Milk", count: 2 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 2 },
        { name: "Bean Sausage", count: 3 },
        { name: "Moomoo Milk", count: 4 }
      ]
    }
  },
   "Glaceon": {
    pokedexNumber: 471,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Rawst Berry",
    berryYieldCount: 1,
    helpFrequency: 3200,
    baseCarryLimit: 17,
    baseIngredientDropRate: 0.219,
    baseSkillTriggerRate: 0.063,
    pityProcHelpCountLimit: 45,
    mainSkill: "Cooking Power-Up S",
    ingredientPools: {
      lv1: [{ name: "Moomoo Milk", count: 1 }],
      lv30: [
        { name: "Soothing Cacao", count: 1 },
        { name: "Moomoo Milk", count: 2 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 2 },
        { name: "Bean Sausage", count: 3 },
        { name: "Moomoo Milk", count: 4 }
      ]
    }
  },
  "Gallade": {
    pokedexNumber: 475,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Mago Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 29,
    baseIngredientDropRate: 0.147,
    baseSkillTriggerRate: 0.054,
    pityProcHelpCountLimit: 60,
    mainSkill: "Extra Helpful S",
    ingredientPools: {
      lv1: [{ name: "Fancy Apple", count: 1 }],
      lv30: [
        { name: "Fancy Apple", count: 2 },
        { name: "Greengrass Corn", count: 1 }
      ],
      lv60: [
        { name: "Fancy Apple", count: 4 },
        { name: "Greengrass Corn", count: 2 },
        { name: "Large Leek", count: 2 }
      ]
    }
  },
  "Cresselia": {
    pokedexNumber: 488,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Mago Berry",
    berryYieldCount: 1,
    helpFrequency: 2300,
    baseCarryLimit: 22,
    baseIngredientDropRate: 0.239,
    baseSkillTriggerRate: 0.041,
    pityProcHelpCountLimit: 62,
    mainSkill: "Lunar Blessing (Energy for Everyone S)",
    ingredientPools: {
      lv1: [
        { name: "Warming Ginger", count: 1 }
      ],
      lv30: [
        { name: "Warming Ginger", count: 2 },
        { name: "Soothing Cacao", count: 2 }
      ],
      lv60: [
        { name: "Warming Ginger", count: 4 },
        { name: "Snoozy Tomato", count: 5 },
        { name: "Soothing Cacao", count: 3 }
      ]
    }
  },
  "Darkrai": {
    pokedexNumber: 491,
    sleepType: "Dozing",
    specialty: "All",
    berryType: "Wiki Berry",
    berryYieldCount: 2,
    helpFrequency: 2900,
    baseCarryLimit: 28,
    baseIngredientDropRate: 0.192,
    baseSkillTriggerRate: 0.023,
    pityProcHelpCountLimit: 49,
    mainSkill: "Bad Dreams (Charge Strength M)",
    classification: "Special Pokémon",
    ingredientPools: {
      lv1: [
        { name: "Fancy Apple", count: 2 },
        { name: "Fiery Herb", count: 2 },
        { name: "Bean Sausage", count: 2 },
        { name: "Moomoo Milk", count: 2 },
        { name: "Honey", count: 2 },
        { name: "Snoozy Tomato", count: 2 },
        { name: "Greengrass Corn", count: 2 },
        { name: "Rousing Coffee", count: 2 }
      ],
      lv30: [
        { name: "Fancy Apple", count: 5 },
        { name: "Fiery Herb", count: 3 },
        { name: "Bean Sausage", count: 4 },
        { name: "Moomoo Milk", count: 4 },
        { name: "Honey", count: 4 },
        { name: "Snoozy Tomato", count: 4 },
        { name: "Greengrass Corn", count: 3 },
        { name: "Rousing Coffee", count: 3 }
      ],
      lv60: [
        { name: "Fancy Apple", count: 7 },
        { name: "Fiery Herb", count: 5 },
        { name: "Bean Sausage", count: 6 },
        { name: "Moomoo Milk", count: 6 },
        { name: "Honey", count: 6 },
        { name: "Snoozy Tomato", count: 6 },
        { name: "Greengrass Corn", count: 4 },
        { name: "Rousing Coffee", count: 4 }
      ]
    }
  },
  "Mew": {
    pokedexNumber: 151,
    sleepType: "Snoozing",
    specialty: "All",
    berryType: "Mago Berry",
    berryYieldCount: 2,
    helpFrequency: 2900,
    baseCarryLimit: 26,
    baseIngredientDropRate: 0.200,
    baseSkillTriggerRate: 0.040,
    pityProcHelpCountLimit: 49,
    mainSkill: "Versatile (Metronome)",
    classification: "Special Pokémon",
    ingredientPools: {
      lv1: [
        { name: "Large Leek", count: 2 },
        { name: "Fancy Egg", count: 2 },
        { name: "Fiery Herb", count: 2 },
        { name: "Bean Sausage", count: 2 },
        { name: "Pure Oil", count: 2 },
        { name: "Greengrass Soybeans", count: 2 },
        { name: "Glossy Avocado", count: 2 }
      ],
      lv30: [
        { name: "Large Leek", count: 3 },
        { name: "Fancy Egg", count: 4 },
        { name: "Fiery Herb", count: 4 },
        { name: "Bean Sausage", count: 4 },
        { name": "Pure Oil", count: 4 },
        { name: "Greengrass Soybeans", count: 5 },
        { name: "Glossy Avocado", count: 3 }
      ],
      lv60: [
        { name: "Large Leek", count: 4 },
        { name: "Fancy Egg", count: 6 },
        { name: "Fiery Herb", count: 5 },
        { name: "Bean Sausage", count: 7 },
        { name: "Pure Oil", count: 6 },
        { name: "Greengrass Soybeans", count: 7 },
        { name: "Glossy Avocado", count: 4 },
        { name: "Slowpoke Tail", count: 2 }
      ]
    }
  },
  "Musharna": {
    pokedexNumber: 518,
    sleepType: "Snoozing",
    specialty: "Berries",
    berryType: "Mago Berry",
    berryYieldCount: 2,
    helpFrequency: 2800,
    baseCarryLimit: 29,
    baseIngredientDropRate: 0.188,
    baseSkillTriggerRate: 0.041,
    pityProcHelpCountLimit: 78,
    mainSkill: "Dream Shard Magnet S",
    ingredientPools: {
      lv1: [
        { name: "Moomoo Milk", count: 1 }
      ],
      lv30: [
        { name: "Moomoo Milk", count: 2 },
        { name: "Honey", count: 2 }
      ],
      lv60: [
        { name: "Moomoo Milk", count: 4 },
        { name: "Rousing Coffee", count: 2 },
        { name: "Honey", count: 4 }
      ]
    }
  },
  "Whimsicott": {
    pokedexNumber: 547,
    sleepType: "Snoozing",
    specialty: "Ingredients",
    berryType: "Pecha Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 22,
    baseIngredientDropRate: 0.199,
    baseSkillTriggerRate: 0.038,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [{ name: "Snackable Nuts", count: 2 }],
      lv30: [
        { name: "Snackable Nuts", count: 5 },
        { name: "Glossy Avocado", count: 3 }
      ],
      lv60: [
        { name: "Snackable Nuts", count: 7 },
        { name: "Glossy Avocado", count: 5 },
        { name: "Snoozy Tomato", count: 7 }
      ]
    }
  },
  "Crustle": {
    pokedexNumber: 558,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Sitrus Berry",
    berryYieldCount: 1,
    helpFrequency: 3200,
    baseCarryLimit: 22,
    baseIngredientDropRate: 0.239,
    baseSkillTriggerRate: 0.064,
    pityProcHelpCountLimit: 45,
    mainSkill: "Ingredient Draw S",
    ingredientPools: {
      lv1: [
        { name: "Glossy Avocado", count: 1 }
      ],
      lv30: [
        { name: "Glossy Avocado", count: 2 },
        { name: "Soft Potato", count: 3 }
      ],
      lv60: [
        { name: "Pure Oil", count: 5 },
        { name: "Glossy Avocado", count: 4 },
        { name: "Soft Potato", count: 5 }
      ]
    }
  },
  "Braviary": {
    pokedexNumber: 628,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Pamtre Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 23,
    baseIngredientDropRate: 0.121,
    baseSkillTriggerRate: 0.035,
    pityProcHelpCountLimit: 60,
    mainSkill: "Berry Burst",
    ingredientPools: {
      lv1: [
        { name: "Bean Sausage", count: 1 }
      ],
      lv30: [
        { name: "Soft Potato", count: 2 },
        { name: "Bean Sausage", count: 2 }
      ],
      lv60: [
        { name: "Fiery Herb", count: 3 },
        { name: "Soft Potato", count: 3 },
        { name: "Bean Sausage", count: 4 }
      ]
    }
  },
  "Tyrantrum": {
    pokedexNumber: 697,
    sleepType: "Slumbering",
    specialty: "Berries",
    berryType: "Yache Berry",
    berryYieldCount: 2,
    helpFrequency: 2800,
    baseCarryLimit: 28,
    baseIngredientDropRate: 0.178,
    baseSkillTriggerRate: 0.029,
    pityProcHelpCountLimit: 78,
    mainSkill: "Cooking Power-Up S",
    ingredientPools: {
      lv1: [
        { name: "Warming Ginger", count: 1 }
      ],
      lv30: [
        { name: "Soft Potato", count: 2 },
        { name: "Warming Ginger", count: 2 }
      ],
      lv60: [
        { name: "Bean Sausage", count: 3 },
        { name: "Soft Potato", count: 3 },
        { name: "Warming Ginger", count: 4 }
      ]
    }
  },
  "Sylveon": {
    pokedexNumber: 700,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Pecha Berry",
    berryYieldCount: 1,
    helpFrequency: 2600,
    baseCarryLimit: 20,
    baseIngredientDropRate: 0.178,
    baseSkillTriggerRate: 0.04,
    pityProcHelpCountLimit: 55,
    mainSkill: "Energy for Everyone S",
    ingredientPools: {
      lv1: [
        { name: "Fancy Egg", count: 1 }
      ],
      lv30: [
        { name: "Moomoo Milk", count: 2 },
        { name: "Fancy Egg", count: 2 }
      ],
      lv60: [
        { name: "Soft Potato", count: 3 },
        { name: "Moomoo Milk", count: 3 },
        { name: "Fancy Egg", count: 4 }
      ]
    }
  },
  "Dedenne": {
    pokedexNumber: 702,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Grepa Berry",
    berryYieldCount: 1,
    helpFrequency: 2500,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.177,
    baseSkillTriggerRate: 0.045,
    pityProcHelpCountLimit: 57,
    mainSkill: "Tasty Chance S",
    ingredientPools: {
      lv1: [
        { name: "Fancy Apple", count: 1 }
      ],
      lv30: [
        { name: "Soothing Cacao", count: 1 },
        { name: "Fancy Apple", count: 2 }
      ],
      lv60: [
        { name: "Soothing Cacao", count: 2 },
        { name: "Greengrass Corn", count: 2 },
        { name: "Fancy Apple", count: 4 }
      ]
    }
  },
  "Gourgeist": {
    pokedexNumber: 711,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Bluk Berry",
    berryYieldCount: 1,
    helpFrequency: 3200,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.13,
    baseSkillTriggerRate: 0.049,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [
        { name: "Plump Pumpkin", count: 2 }
      ],
      lv30: [
        { name: "Greengrass Soybeans", count: 11 },
        { name: "Plump Pumpkin", count: 5 }
      ],
      lv60: [
        { name: "Soft Potato", count: 15 },
        { name: "Greengrass Soybeans", count: 18 },
        { name: "Plump Pumpkin", count: 7 }
      ]
    }
  },
  "Noivern": {
    pokedexNumber: 715,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Yache Berry",
    berryYieldCount: 1,
    helpFrequency: 2700,
    baseCarryLimit: 23,
    baseIngredientDropRate: 0.195,
    baseSkillTriggerRate: 0.048,
    pityProcHelpCountLimit: 53,
    mainSkill: "Charge Strength M",
    ingredientPools: {
      lv1: [
        { name: "Fancy Apple", count: 1 }
      ],
      lv30: [
        { name: "Large Leek", count: 1 },
        { name: "Fancy Apple", count: 2 }
      ],
      lv60: [
        { name: "Bean Sausage", count: 3 },
        { name: "Large Leek", count: 2 },
        { name: "Fancy Apple", count: 4 }
      ]
    }
  },
  "Vikavolt": {
    pokedexNumber: 738,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Lum Berry",
    berryYieldCount: 1,
    helpFrequency: 2800,
    baseCarryLimit: 29,
    baseIngredientDropRate: 0.194,
    baseSkillTriggerRate: 0.051,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [
        { name: "Rousing Coffee", count: 2 }
      ],
      lv30: [
        { name: "Rousing Coffee", count: 5 },
        { name: "Tasty Mushroom", count: 4 }
      ],
      lv60: [
        { name: "Honey", count: 8 },
        { name: "Rousing Coffee", count: 7 },
        { name: "Tasty Mushroom", count: 6 }
      ]
    }
  },
  "Ribombee": {
    pokedexNumber: 743,
    sleepType: "Snoozing",
    specialty: "Ingredients",
    berryType: "Pecha Berry",
    berryYieldCount: 1,
    helpFrequency: 2300,
    baseCarryLimit: 24,
    baseIngredientDropRate: 0.194,
    baseSkillTriggerRate: 0.025,
    pityProcHelpCountLimit: 78,
    mainSkill: "Ingredient Draw S",
    ingredientPools: {
      lv1: [
        { name: "Honey", count: 2 }
      ],
      lv30: [
        { name: "Pure Oil", count: 4 },
        { name: "Honey", count: 5 }
      ],
      lv60: [
        { name: "Pure Oil", count: 6 },
        { name: "Greengrass Corn", count: 5 },
        { name: "Honey", count: 7 }
      ]
    }
  },
  "Bewear": {
    pokedexNumber: 760,
    sleepType: "Slumbering",
    specialty: "Ingredients",
    berryType: "Cheri Berry",
    berryYieldCount: 1,
    helpFrequency: 2800,
    baseCarryLimit: 25,
    baseIngredientDropRate: 0.229,
    baseSkillTriggerRate: 0.013,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [
        { name: "Greengrass Corn", count: 2 }
      ],
      lv30: [
        { name: "Greengrass Corn", count: 5 },
        { name: "Bean Sausage", count: 6 }
      ],
      lv60: [
        { name: "Greengrass Corn", count: 7 },
        { name: "Fancy Egg", count: 10 },
        { name: "Bean Sausage", count: 8 }
      ]
    }
  },
  "Comfey": {
    pokedexNumber: 764,
    sleepType: "Snoozing",
    specialty: "Ingredients",
    berryType: "Pecha Berry",
    berryYieldCount: 1,
    helpFrequency: 2500,
    baseCarryLimit: 20,
    baseIngredientDropRate: 0.167,
    baseSkillTriggerRate: 0.035,
    pityProcHelpCountLimit: 78,
    mainSkill: "Energizing Cheer S",
    ingredientPools: {
      lv1: [
        { name: "Greengrass Corn", count: 2 }
      ],
      lv30: [
        { name: "Warming Ginger", count: 6 },
        { name: "Greengrass Corn", count: 5 }
      ],
      lv60: [
        { name: "Warming Ginger", count: 9 },
        { name: "Greengrass Corn", count: 7 },
        { name: "Soothing Cacao", count: 7 }
      ]
    }
  },
  "Togedemaru": {
    pokedexNumber: 777,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Grepa Berry",
    berryYieldCount: 1,
    helpFrequency: 2700,
    baseCarryLimit: 18,
    baseIngredientDropRate: 0.169,
    baseSkillTriggerRate: 0.055,
    pityProcHelpCountLimit: 53,
    mainSkill: "Nuzzle (Energizing Cheer S)",
    ingredientPools: {
      lv1: [
        { name: "Moomoo Milk", count: 1 }
      ],
      lv30: [
        { name: "Moomoo Milk", count: 2 },
        { name: "Glossy Avocado", count: 1 }
      ],
      lv60: [
        { name: "Moomoo Milk", count: 4 },
        { name: "Soothing Cacao", count: 2 },
        { name: "Glossy Avocado", count: 2 }
      ]
    }
  },
  "Mimikyu": {
    pokedexNumber: 778,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Bluk Berry",
    berryYieldCount: 1,
    helpFrequency: 2500,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.153,
    baseSkillTriggerRate: 0.035,
    pityProcHelpCountLimit: 57,
    mainSkill: "Disguise (Berry Burst)",
    ingredientPools: {
      lv1: [
        { name: "Fancy Apple", count: 1 }
      ],
      lv30: [
        { name: "Fancy Apple", count: 2 },
        { name: "Rousing Coffee", count: 2 }
      ],
      lv60: [
        { name: "Fancy Apple", count: 4 },
        { name: "Rousing Coffee", count: 2 },
        { name: "Tasty Mushroom", count: 2 }
      ]
    }
  },
  "Drampa": {
    pokedexNumber: 780,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Yache Berry",
    berryYieldCount: 1,
    helpFrequency: 3500,
    baseCarryLimit: 25,
    baseIngredientDropRate: 0.294,
    baseSkillTriggerRate: 0.046,
    pityProcHelpCountLimit: 78,
    mainSkill: "Tasty Chance S",
    ingredientPools: {
      lv1: [
        { name: "Greengrass Soybeans", count: 2 }
      ],
      lv30: [
        { name: "Glossy Avocado", count: 3 },
        { name: "Greengrass Soybeans", count: 5 }
      ],
      lv60: [
        { name: "Greengrass Soybeans", count: 7 },
        { name: "Glossy Avocado", count: 4 },
        { name: "Bean Sausage", count: 7 }
      ]
    }
  },
  "Cramorant": {
    pokedexNumber: 845,
    sleepType: "Slumbering",
    specialty: "Ingredients",
    berryType: "Oran Berry",
    berryYieldCount: 1,
    helpFrequency: 2700,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.165,
    baseSkillTriggerRate: 0.039,
    pityProcHelpCountLimit: 78,
    mainSkill: "Tasty Chance S",
    ingredientPools: {
      lv1: [
        { name: "Pure Oil", count: 2 }
      ],
      lv30: [
        { name: "Pure Oil", count: 5 },
        { name: "Soft Potato", count: 4 }
      ],
      lv60: [
        { name: "Fancy Egg", count: 8 },
        { name: "Pure Oil", count: 7 },
        { name: "Soft Potato", count: 6 }
      ]
    }
  },
  "Toxtricity Amped": {
    pokedexNumber: 849,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Grepa Berry",
    berryYieldCount: 1,
    helpFrequency: 3100,
    baseCarryLimit: 23,
    baseIngredientDropRate: 0.239,
    baseSkillTriggerRate: 0.064,
    pityProcHelpCountLimit: 46,
    mainSkill: "Plus (Ingredient Magnet S)",
    ingredientPools: {
      lv1: [
        { name: "Soft Potato", count: 1 }
      ],
      lv30: [
        { name: "Rousing Coffee", count: 2 },
        { name: "Soft Potato", count: 2 }
      ],
      lv60: [
        { name: "Fancy Egg", count: 3 },
        { name: "Rousing Coffee", count: 3 },
        { name: "Soft Potato", count: 4 }
      ]
    }
  },
  "Toxtricity Low Key": {
    pokedexNumber: 849,
    sleepType: "Dozing",
    specialty: "Skills",
    berryType: "Grepa Berry",
    berryYieldCount: 1,
    helpFrequency: 3100,
    baseCarryLimit: 23,
    baseIngredientDropRate: 0.239,
    baseSkillTriggerRate: 0.064,
    pityProcHelpCountLimit: 46,
    mainSkill: "Minus (Cooking Power-Up S)",
    ingredientPools: {
      lv1: [
        { name: "Soft Potato", count: 1 }
      ],
      lv30: [
        { name: "Rousing Coffee", count: 2 },
        { name: "Soft Potato", count: 2 }
      ],
      lv60: [
        { name: "Fancy Egg", count: 3 },
        { name: "Rousing Coffee", count: 3 },
        { name: "Soft Potato", count: 4 }
      ]
    }
  },
  "Meowscarada": {
    pokedexNumber: 908,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Durin Berry",
    berryYieldCount: 1,
    helpFrequency: 2600,
    baseCarryLimit: 28,
    baseIngredientDropRate: 0.19,
    baseSkillTriggerRate: 0.022,
    pityProcHelpCountLimit: 78,
    mainSkill: "Cooking Power-Up S",
    ingredientPools: {
      lv1: [
        { name: "Soft Potato", count: 2 }
      ],
      lv30: [
        { name: "Moomoo Milk", count: 6 },
        { name: "Soft Potato", count: 5 }
      ],
      lv60: [
        { name: "Warming Ginger", count: 7 },
        { name: "Moomoo Milk", count: 8 },
        { name: "Soft Potato", count: 7 }
      ]
    }
  },
  "Skeledirge": {
    pokedexNumber: 911,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Leppa Berry",
    berryYieldCount: 1,
    helpFrequency: 2700,
    baseCarryLimit: 29,
    baseIngredientDropRate: 0.268,
    baseSkillTriggerRate: 0.062,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [
        { name: "Fancy Apple", count: 2 }
      ],
      lv30: [
        { name: "Fancy Apple", count: 5 },
        { name: "Bean Sausage", count: 4 }
      ],
      lv60: [
        { name: "Bean Sausage", count: 6 },
        { name: "Fancy Apple", count: 7 },
        { name: "Fiery Herb", count: 5 }
      ]
    }
  },
  "Quaquaval": {
    pokedexNumber: 914,
    sleepType: "Slumbering",
    specialty: "Ingredients",
    berryType: "Cheri Berry",
    berryYieldCount: 1,
    helpFrequency: 2600,
    baseCarryLimit: 29,
    baseIngredientDropRate: 0.232,
    baseSkillTriggerRate: 0.024,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength M",
    ingredientPools: {
      lv1: [
        { name: "Greengrass Soybeans", count: 2 }
      ],
      lv30: [
        { name: "Greengrass Soybeans", count: 5 },
        { name: "Large Leek", count: 3 }
      ],
      lv60: [
        { name: "Large Leek", count: 4 },
        { name: "Pure Oil", count: 6 },
        { name: "Greengrass Soybeans", count: 7 }
      ]
    }
  },
  "Pawmot": {
    pokedexNumber: 923,
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Grepa Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 28,
    baseIngredientDropRate: 0.141,
    baseSkillTriggerRate: 0.039,
    pityProcHelpCountLimit: 60,
    mainSkill: "Energy for Everyone S",
    ingredientPools: {
      lv1: [
        { name: "Soothing Cacao", count: 1 }
      ],
      lv30: [
        { name: "Soothing Cacao", count: 2 },
        { name: "Moomoo Milk", count: 4 }
      ],
      lv60: [
        { name: "Fancy Egg", count: 5 },
        { name: "Soothing Cacao", count: 4 },
        { name: "Moomoo Milk", count: 6 }
      ]
    }
  },
  "Cetitan": {
    pokedexNumber: 975,
    sleepType: "Slumbering",
    specialty: "Ingredients",
    berryType: "Rawst Berry",
    berryYieldCount: 1,
    helpFrequency: 2800,
    baseCarryLimit: 30,
    baseIngredientDropRate: 0.209,
    baseSkillTriggerRate: 0.042,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [
        { name: "Soft Potato", count: 2 }
      ],
      lv30: [
        { name: "Soft Potato", count: 5 },
        { name: "Bean Sausage", count: 6 }
      ],
      lv60: [
        { name: "Bean Sausage", count: 8 },
        { name: "Soft Potato", count: 7 },
        { name: "Plump Pumpkin", count: 4 }
      ]
    }
  },
  "Clodsire": {
    pokedexNumber: 980,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Chesto Berry",
    berryYieldCount: 1,
    helpFrequency: 3500,
    baseCarryLimit: 25,
    baseIngredientDropRate: 0.208,
    baseSkillTriggerRate: 0.055,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Energy S",
    ingredientPools: {
      lv1: [
        { name: "Soothing Cacao", count: 2 }
      ],
      lv30: [
        { name: "Rousing Coffee", count: 4 },
        { name: "Soothing Cacao", count: 5 }
      ],
      lv60: [
        { name: "Rousing Coffee", count: 6 },
        { name: "Soft Potato", count: 10 },
        { name: "Soothing Cacao", count: 7 }
      ]
    }
  },
  "Amoonguss": {
    pokedexNumber: 591,
    sleepType: "Dozing",
    specialty: "Ingredients",
    berryType: "Chesto Berry",
    berryYieldCount: 1,
    helpFrequency: 3500,
    baseCarryLimit: 19,
    baseIngredientDropRate: 0.204,
    baseSkillTriggerRate: 0.047,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength S",
    ingredientPools: {
      lv1: [
        { name: "Tasty Mushroom", count: 2 }
      ],
      lv30: [
        { name: "Tasty Mushroom", count: 5 },
        { name: "Fancy Egg", count: 7 }
      ],
      lv60: [
        { name: "Tasty Mushroom", count: 7 },
        { name: "Fancy Egg", count: 10 },
        { name: "Snoozy Tomato", count: 11 }
      ]
    }
  },
  "Tinkaton": {
    pokedexNumber: 959,
    sleepType: "Snoozing",
    specialty: "Berries",
    berryType: "Pecha Berry",
    berryYieldCount: 2,
    helpFrequency: 2400,
    baseCarryLimit: 30,
    baseIngredientDropRate: 0.185,
    baseSkillTriggerRate: 0.020,
    pityProcHelpCountLimit: 78,
    mainSkill: "Charge Strength M",
    ingredientPools: {
      lv1: [
        { name: "Snoozy Tomato", count: 1 }
      ],
      lv30: [
        { name: "Snoozy Tomato", count: 2 },
        { name: "Soothing Cacao", count: 2 }
      ],
      lv60: [
        { name: "Snoozy Tomato", count: 4 },
        { name: "Soothing Cacao", count: 3 },
        { name: "Soft Potato", count: 3 }
      ]
    }
  },
  "Hawlucha": {
    pokedexNumber: 701,
    sleepType: "Slumbering",
    specialty: "Skills",
    berryType: "Pamtre Berry",
    berryYieldCount: 1,
    helpFrequency: 2400,
    baseCarryLimit: 21,
    baseIngredientDropRate: 0.192,
    baseSkillTriggerRate: 0.052,
    pityProcHelpCountLimit: 60,
    mainSkill: "Ingredient Draw S",
    ingredientPools: {
      lv1: [
        { name: "Fiery Herb", count: 1 }
      ],
      lv30: [
        { name: "Fiery Herb", count: 2 },
        { name: "Warming Ginger", count: 3 }
      ],
      lv60: [
        { name: "Fiery Herb", count: 4 },
        { name: "Warming Ginger", count: 4 },
        { name: "Bean Sausage", count: 5 }
      ]
    }
  },
  "Mewtwo": {
    pokedexNumber: 150,
    classification: "Special Pokémon",
    sleepType: "Snoozing",
    specialty: "Skills",
    berryType: "Mago Berry",
    berryYieldCount: 1,
    helpFrequency: 2300,
    baseCarryLimit: 24,
    baseIngredientDropRate: 0.160,
    baseSkillTriggerRate: 0.029,
    pityProcHelpCountLimit: 62,
    mainSkill: "Psystrike (Berry Zone)",
    ingredientPools: {
      lv1: [
        { name: "Greengrass Soybeans", count: 1 }
      ],
      lv30: [
        { name: "Greengrass Soybeans", count: 2 },
        { name: "Greengrass Corn", count: 2 }
      ],
      lv60: [
        { name: "Greengrass Soybeans", count: 4 },
        { name: "Greengrass Corn", count: 3 },
        { name: "Soft Potato", count: 3 }
      ]
    }
  }
};

module.exports = { POKEMON_DATABASE };


