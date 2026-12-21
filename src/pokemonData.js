// ============================================================================
// src/pokemonData.js
// Sourced from Pokemon Information.js (Grok Data)
// ============================================================================
import { MAIN_SKILLS_DATA, getSkillResonanceBonus, applySkillResonanceBonus } from './mainSkillsData.js?v=301';
export { getSkillResonanceBonus, applySkillResonanceBonus };

export const POKEMON_BASE_STATS = {
  "bulbasaur": {
    "id": 1,
    "dex": 1,
    "name": "Bulbasaur",
    "specialty": "Ingredients",
    "berry": "Durin",
    "base_freq_s": 4400,
    "base_ing_rate": 0.257,
    "base_skill_rate": 0.019,
    "base_inventory": 11,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Honey",
          "count": 5
        },
        {
          "name": "Snoozy Tomato",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Honey",
          "count": 7
        },
        {
          "name": "Snoozy Tomato",
          "count": 7
        },
        {
          "name": "Soft Potato",
          "count": 6
        }
      ]
    }
  },
  "ivysaur": {
    "id": 2,
    "dex": 2,
    "name": "Ivysaur",
    "specialty": "Ingredients",
    "berry": "Durin",
    "base_freq_s": 3300,
    "base_ing_rate": 0.255,
    "base_skill_rate": 0.019,
    "base_inventory": 14,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Honey",
          "count": 5
        },
        {
          "name": "Snoozy Tomato",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Honey",
          "count": 7
        },
        {
          "name": "Snoozy Tomato",
          "count": 7
        },
        {
          "name": "Soft Potato",
          "count": 6
        }
      ]
    }
  },
  "venusaur": {
    "id": 3,
    "dex": 3,
    "name": "Venusaur",
    "specialty": "Ingredients",
    "berry": "Durin",
    "base_freq_s": 2800,
    "base_ing_rate": 0.266,
    "base_skill_rate": 0.021,
    "base_inventory": 27,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 6
        },
        {
          "name": "Honey",
          "count": 7
        },
        {
          "name": "Snoozy Tomato",
          "count": 7
        }
      ]
    }
  },
  "charmander": {
    "id": 4,
    "dex": 4,
    "name": "Charmander",
    "specialty": "Ingredients",
    "berry": "Leppa",
    "base_freq_s": 3500,
    "base_ing_rate": 0.201,
    "base_skill_rate": 0.011,
    "base_inventory": 12,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 5
        },
        {
          "name": "Warming Ginger",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 7
        },
        {
          "name": "Warming Ginger",
          "count": 7
        },
        {
          "name": "Fiery Herb",
          "count": 6
        }
      ]
    }
  },
  "charmeleon": {
    "id": 5,
    "dex": 5,
    "name": "Charmeleon",
    "specialty": "Ingredients",
    "berry": "Leppa",
    "base_freq_s": 3000,
    "base_ing_rate": 0.227,
    "base_skill_rate": 0.016,
    "base_inventory": 15,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 5
        },
        {
          "name": "Warming Ginger",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 7
        },
        {
          "name": "Warming Ginger",
          "count": 7
        },
        {
          "name": "Fiery Herb",
          "count": 6
        }
      ]
    }
  },
  "charizard": {
    "id": 6,
    "dex": 6,
    "name": "Charizard",
    "specialty": "Ingredients",
    "berry": "Leppa",
    "base_freq_s": 2400,
    "base_ing_rate": 0.224,
    "base_skill_rate": 0.016,
    "base_inventory": 29,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 6
        },
        {
          "name": "Warming Ginger",
          "count": 7
        },
        {
          "name": "Bean Sausage",
          "count": 7
        }
      ]
    }
  },
  "squirtle": {
    "id": 7,
    "dex": 7,
    "name": "Squirtle",
    "specialty": "Ingredients",
    "berry": "Oran",
    "base_freq_s": 4500,
    "base_ing_rate": 0.271,
    "base_skill_rate": 0.02,
    "base_inventory": 10,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 5
        },
        {
          "name": "Soothing Cacao",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 7
        },
        {
          "name": "Soothing Cacao",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 7
        }
      ]
    }
  },
  "wartortle": {
    "id": 8,
    "dex": 8,
    "name": "Wartortle",
    "specialty": "Ingredients",
    "berry": "Oran",
    "base_freq_s": 3400,
    "base_ing_rate": 0.271,
    "base_skill_rate": 0.02,
    "base_inventory": 14,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 5
        },
        {
          "name": "Soothing Cacao",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 7
        },
        {
          "name": "Soothing Cacao",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 7
        }
      ]
    }
  },
  "blastoise": {
    "id": 9,
    "dex": 9,
    "name": "Blastoise",
    "specialty": "Ingredients",
    "berry": "Oran",
    "base_freq_s": 2800,
    "base_ing_rate": 0.275,
    "base_skill_rate": 0.021,
    "base_inventory": 27,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 3
        },
        {
          "name": "Moomoo Milk",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 5
        },
        {
          "name": "Moomoo Milk",
          "count": 7
        },
        {
          "name": "Bean Sausage",
          "count": 7
        }
      ]
    }
  },
  "caterpie": {
    "id": 10,
    "dex": 10,
    "name": "Caterpie",
    "specialty": "Berries",
    "berry": "Lum",
    "base_freq_s": 4400,
    "base_ing_rate": 0.179,
    "base_skill_rate": 0.008,
    "base_inventory": 11,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Honey",
          "count": 2
        },
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Honey",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 3
        },
        {
          "name": "Greengrass Soybeans",
          "count": 4
        }
      ]
    }
  },
  "metapod": {
    "id": 11,
    "dex": 11,
    "name": "Metapod",
    "specialty": "Berries",
    "berry": "Lum",
    "base_freq_s": 4200,
    "base_ing_rate": 0.208,
    "base_skill_rate": 0.018,
    "base_inventory": 13,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Honey",
          "count": 2
        },
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Honey",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 3
        },
        {
          "name": "Greengrass Soybeans",
          "count": 4
        }
      ]
    }
  },
  "butterfree": {
    "id": 12,
    "dex": 12,
    "name": "Butterfree",
    "specialty": "Berries",
    "berry": "Lum",
    "base_freq_s": 2500,
    "base_ing_rate": 0.197,
    "base_skill_rate": 0.014,
    "base_inventory": 31,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Honey",
          "count": 2
        },
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 3
        }
      ]
    }
  },
  "rattata": {
    "id": 19,
    "dex": 19,
    "name": "Rattata",
    "specialty": "Berries",
    "berry": "Persim",
    "base_freq_s": 4900,
    "base_ing_rate": 0.237,
    "base_skill_rate": 0.03,
    "base_inventory": 10,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Greengrass Soybeans",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Greengrass Soybeans",
          "count": 3
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ]
    }
  },
  "raticate": {
    "id": 20,
    "dex": 20,
    "name": "Raticate",
    "specialty": "Berries",
    "berry": "Persim",
    "base_freq_s": 2950,
    "base_ing_rate": 0.237,
    "base_skill_rate": 0.03,
    "base_inventory": 21,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Greengrass Soybeans",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 3
        },
        {
          "name": "Greengrass Soybeans",
          "count": 3
        },
        {
          "name": "Fancy Apple",
          "count": 4
        }
      ]
    }
  },
  "ekans": {
    "id": 23,
    "dex": 23,
    "name": "Ekans",
    "specialty": "Berries",
    "berry": "Chesto",
    "base_freq_s": 5000,
    "base_ing_rate": 0.235,
    "base_skill_rate": 0.033,
    "base_inventory": 10,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Fancy Egg",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 3
        },
        {
          "name": "Fiery Herb",
          "count": 3
        }
      ]
    }
  },
  "arbok": {
    "id": 24,
    "dex": 24,
    "name": "Arbok",
    "specialty": "Berries",
    "berry": "Chesto",
    "base_freq_s": 3400,
    "base_ing_rate": 0.264,
    "base_skill_rate": 0.057,
    "base_inventory": 19,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Fancy Egg",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 3
        },
        {
          "name": "Fiery Herb",
          "count": 3
        },
        {
          "name": "Bean Sausage",
          "count": 4
        }
      ]
    }
  },
  "pikachu": {
    "id": 25,
    "dex": 25,
    "name": "Pikachu",
    "specialty": "Berries",
    "berry": "Grepa",
    "base_freq_s": 2700,
    "base_ing_rate": 0.207,
    "base_skill_rate": 0.021,
    "base_inventory": 17,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 3
        },
        {
          "name": "Fancy Egg",
          "count": 3
        }
      ]
    }
  },
  "pikachu_captain": {
    "id": 25,
    "dex": "025-captain",
    "name": "Pikachu (Captain)",
    "specialty": "Berries",
    "berry": "Grepa",
    "base_freq_s": 2500,
    "base_ing_rate": 0.175,
    "base_skill_rate": 0.018,
    "base_inventory": 21,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 1,
    "stage_to_final": 0,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 3
        },
        {
          "name": "Fancy Egg",
          "count": 3
        }
      ]
    }
  },
  "pikachu_halloween": {
    "id": 25,
    "dex": "025-halloween",
    "name": "Pikachu (Halloween)",
    "specialty": "Berries",
    "berry": "Grepa",
    "base_freq_s": 2500,
    "base_ing_rate": 0.218,
    "base_skill_rate": 0.028,
    "base_inventory": 18,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 0,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 3
        },
        {
          "name": "Fancy Egg",
          "count": 3
        }
      ]
    }
  },
  "pikachu_holiday": {
    "id": 25,
    "dex": "025-holiday",
    "name": "Pikachu (Holiday)",
    "specialty": "Skills",
    "berry": "Grepa",
    "base_freq_s": 2500,
    "base_ing_rate": 0.131,
    "base_skill_rate": 0.042,
    "base_inventory": 20,
    "sleep_type": "Snoozing",
    "pity_proc_count": 57,
    "main_skill": "Dream Shard Magnet S",
    "evo_stage": 1,
    "stage_to_final": 0,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 3
        },
        {
          "name": "Fancy Egg",
          "count": 3
        }
      ]
    }
  },
  "raichu": {
    "id": 26,
    "dex": 26,
    "name": "Raichu",
    "specialty": "Berries",
    "berry": "Grepa",
    "base_freq_s": 2200,
    "base_ing_rate": 0.224,
    "base_skill_rate": 0.032,
    "base_inventory": 31,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Warming Ginger",
          "count": 2
        },
        {
          "name": "Fancy Apple",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Warming Ginger",
          "count": 3
        },
        {
          "name": "Fancy Egg",
          "count": 3
        },
        {
          "name": "Fancy Apple",
          "count": 4
        }
      ]
    }
  },
  "sandshrew": {
    "id": 27,
    "dex": 27,
    "name": "Sandshrew",
    "specialty": "Skills",
    "berry": "Figy",
    "base_freq_s": 5300,
    "base_ing_rate": 0.1,
    "base_skill_rate": 0.046,
    "base_inventory": 11,
    "sleep_type": "Slumbering",
    "pity_proc_count": 40,
    "main_skill": "Ingredient Draw S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Plump Pumpkin",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Plump Pumpkin",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Plump Pumpkin",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 6
        },
        {
          "name": "Soft Potato",
          "count": 7
        }
      ]
    }
  },
  "sandslash": {
    "id": 28,
    "dex": 28,
    "name": "Sandslash",
    "specialty": "Skills",
    "berry": "Figy",
    "base_freq_s": 2800,
    "base_ing_rate": 0.108,
    "base_skill_rate": 0.043,
    "base_inventory": 22,
    "sleep_type": "Slumbering",
    "pity_proc_count": 51,
    "main_skill": "Ingredient Draw S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Plump Pumpkin",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Plump Pumpkin",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Plump Pumpkin",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 6
        },
        {
          "name": "Soft Potato",
          "count": 7
        }
      ]
    }
  },
  "clefairy": {
    "id": 35,
    "dex": 35,
    "name": "Clefairy",
    "specialty": "Berries",
    "berry": "Pecha",
    "base_freq_s": 4000,
    "base_ing_rate": 0.168,
    "base_skill_rate": 0.036,
    "base_inventory": 16,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Metronome",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 3
        },
        {
          "name": "Greengrass Soybeans",
          "count": 3
        }
      ]
    }
  },
  "clefable": {
    "id": 36,
    "dex": 36,
    "name": "Clefable",
    "specialty": "Berries",
    "berry": "Pecha",
    "base_freq_s": 2800,
    "base_ing_rate": 0.168,
    "base_skill_rate": 0.04,
    "base_inventory": 34,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Metronome",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Honey",
          "count": 2
        },
        {
          "name": "Fancy Apple",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 3
        },
        {
          "name": "Honey",
          "count": 3
        },
        {
          "name": "Fancy Apple",
          "count": 4
        }
      ]
    }
  },
  "vulpix": {
    "id": 37,
    "dex": 37,
    "name": "Vulpix",
    "specialty": "Berries",
    "berry": "Leppa",
    "base_freq_s": 4700,
    "base_ing_rate": 0.168,
    "base_skill_rate": 0.032,
    "base_inventory": 13,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Energizing Cheer S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 3
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ]
    }
  },
  "alolan_vulpix": {
    "id": "037-alolanvulpix",
    "dex": "037-alolanvulpix",
    "name": "Alolan Vulpix",
    "specialty": "Berries",
    "berry": "Rawst",
    "base_freq_s": 5600,
    "base_ing_rate": 0.23,
    "base_skill_rate": 0.028,
    "base_inventory": 10,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Extra Helpful S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 3
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ]
    }
  },
  "ninetales": {
    "id": 38,
    "dex": 38,
    "name": "Ninetales",
    "species": "Ninetales",
    "specialty": "Berries",
    "berry": "Leppa",
    "base_freq_s": 2600,
    "base_ing_rate": 0.164,
    "base_skill_rate": 0.029,
    "base_inventory": 28,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Energizing Cheer S",
    "evolution_info": {
      "stage": 2,
      "max_stages": 2,
      "evolves_from": "Vulpix",
      "evolves_to": [],
      "default_prior_evolutions": 1
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 3
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ]
    }
  },
  "alolan_ninetales": {
    "id": "038-01",
    "dex": "038-01",
    "name": "Alolan Ninetales",
    "species": "Ninetales (Alolan Form)",
    "specialty": "Berries",
    "berry": "Rawst",
    "base_freq_s": 2900,
    "base_ing_rate": 0.232,
    "base_skill_rate": 0.028,
    "base_inventory": 25,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Extra Helpful S",
    "evolution_info": {
      "stage": 2,
      "max_stages": 2,
      "evolves_from": "Alolan Vulpix",
      "evolves_to": [],
      "default_prior_evolutions": 1
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 3
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ]
    }
  },
  "jigglypuff": {
    "id": 39,
    "dex": 39,
    "name": "Jigglypuff",
    "specialty": "Skills",
    "berry": "Pecha",
    "base_freq_s": 3900,
    "base_ing_rate": 0.182,
    "base_skill_rate": 0.043,
    "base_inventory": 9,
    "sleep_type": "Snoozing",
    "pity_proc_count": 40,
    "main_skill": "Energy for Everyone S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Honey",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Honey",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 3
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ]
    }
  },
  "wigglytuff": {
    "id": 40,
    "dex": 40,
    "name": "Wigglytuff",
    "specialty": "Skills",
    "berry": "Pecha",
    "base_freq_s": 2750,
    "base_ing_rate": 0.191,
    "base_skill_rate": 0.04,
    "base_inventory": 32,
    "sleep_type": "Snoozing",
    "pity_proc_count": 52,
    "main_skill": "Energy for Everyone S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 3
        },
        {
          "name": "Honey",
          "count": 4
        }
      ]
    }
  },
  "diglett": {
    "id": 50,
    "dex": 50,
    "name": "Diglett",
    "specialty": "Ingredients",
    "berry": "Figy",
    "base_freq_s": 4300,
    "base_ing_rate": 0.192,
    "base_skill_rate": 0.021,
    "base_inventory": 10,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 5
        },
        {
          "name": "Large Leek",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 7
        },
        {
          "name": "Large Leek",
          "count": 4
        },
        {
          "name": "Greengrass Soybeans",
          "count": 8
        }
      ]
    }
  },
  "dugtrio": {
    "id": 51,
    "dex": 51,
    "name": "Dugtrio",
    "specialty": "Ingredients",
    "berry": "Figy",
    "base_freq_s": 2650,
    "base_ing_rate": 0.19,
    "base_skill_rate": 0.02,
    "base_inventory": 21,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Large Leek",
          "count": 3
        },
        {
          "name": "Snoozy Tomato",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Large Leek",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 7
        },
        {
          "name": "Greengrass Soybeans",
          "count": 8
        }
      ]
    }
  },
  "meowth": {
    "id": 52,
    "dex": 52,
    "name": "Meowth",
    "specialty": "Skills",
    "berry": "Persim",
    "base_freq_s": 4400,
    "base_ing_rate": 0.163,
    "base_skill_rate": 0.042,
    "base_inventory": 9,
    "sleep_type": "Snoozing",
    "pity_proc_count": 40,
    "main_skill": "Dream Shard Magnet S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ]
    }
  },
  "persian": {
    "id": 53,
    "dex": 53,
    "name": "Persian",
    "specialty": "Skills",
    "berry": "Persim",
    "base_freq_s": 2800,
    "base_ing_rate": 0.169,
    "base_skill_rate": 0.044,
    "base_inventory": 17,
    "sleep_type": "Snoozing",
    "pity_proc_count": 51,
    "main_skill": "Dream Shard Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ]
    }
  },
  "psyduck": {
    "id": 54,
    "dex": 54,
    "name": "Psyduck",
    "specialty": "Skills",
    "berry": "Oran",
    "base_freq_s": 5400,
    "base_ing_rate": 0.136,
    "base_skill_rate": 0.126,
    "base_inventory": 8,
    "sleep_type": "Dozing",
    "pity_proc_count": 40,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Fancy Apple",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 4
        },
        {
          "name": "Fancy Apple",
          "count": 6
        },
        {
          "name": "Bean Sausage",
          "count": 5
        }
      ]
    }
  },
  "golduck": {
    "id": 55,
    "dex": 55,
    "name": "Golduck",
    "specialty": "Skills",
    "berry": "Oran",
    "base_freq_s": 3400,
    "base_ing_rate": 0.162,
    "base_skill_rate": 0.125,
    "base_inventory": 19,
    "sleep_type": "Slumbering",
    "pity_proc_count": 42,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 5
        },
        {
          "name": "Fancy Apple",
          "count": 6
        },
        {
          "name": "Soothing Cacao",
          "count": 4
        }
      ]
    }
  },
  "mankey": {
    "id": 56,
    "dex": 56,
    "name": "Mankey",
    "specialty": "Berries",
    "berry": "Cheri",
    "base_freq_s": 4200,
    "base_ing_rate": 0.197,
    "base_skill_rate": 0.022,
    "base_inventory": 12,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Tasty Mushroom",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 4
        }
      ]
    }
  },
  "primeape": {
    "id": 57,
    "dex": 57,
    "name": "Primeape",
    "specialty": "Berries",
    "berry": "Cheri",
    "base_freq_s": 2800,
    "base_ing_rate": 0.2,
    "base_skill_rate": 0.024,
    "base_inventory": 22,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Tasty Mushroom",
          "count": 1
        },
        {
          "name": "Bean Sausage",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 4
        }
      ]
    }
  },
  "growlithe": {
    "id": 58,
    "dex": 58,
    "name": "Growlithe",
    "specialty": "Skills",
    "berry": "Leppa",
    "base_freq_s": 4300,
    "base_ing_rate": 0.138,
    "base_skill_rate": 0.05,
    "base_inventory": 8,
    "sleep_type": "Snoozing",
    "pity_proc_count": 40,
    "main_skill": "Extra Helpful S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 5
        },
        {
          "name": "Moomoo Milk",
          "count": 5
        }
      ]
    }
  },
  "hisuian_growlithe": {
    "id": "058-hisuiangrowlithe",
    "dex": "058-hisuiangrowlithe",
    "name": "Hisuian Growlithe",
    "specialty": "Skills",
    "berry": "Sitrus",
    "base_freq_s": 4400,
    "base_ing_rate": 0.141,
    "base_skill_rate": 0.049,
    "base_inventory": 9,
    "sleep_type": "Snoozing",
    "pity_proc_count": 40,
    "main_skill": "Skillful Help S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Tasty Mushroom",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 4
        },
        {
          "name": "Tasty Mushroom",
          "count": 3
        },
        {
          "name": "Warming Ginger",
          "count": 4
        }
      ]
    }
  },
  "arcanine": {
    "id": 59,
    "dex": 59,
    "name": "Arcanine",
    "specialty": "Skills",
    "berry": "Leppa",
    "base_freq_s": 2500,
    "base_ing_rate": 0.136,
    "base_skill_rate": 0.049,
    "base_inventory": 21,
    "sleep_type": "Snoozing",
    "pity_proc_count": 57,
    "main_skill": "Extra Helpful S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 3
        },
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 5
        },
        {
          "name": "Fiery Herb",
          "count": 4
        }
      ]
    }
  },
  "hisuian_arcanine": {
    "id": "059-hisuianarcanine",
    "dex": "059-hisuianarcanine",
    "name": "Hisuian Arcanine",
    "specialty": "Skills",
    "berry": "Sitrus",
    "base_freq_s": 2600,
    "base_ing_rate": 0.139,
    "base_skill_rate": 0.051,
    "base_inventory": 17,
    "sleep_type": "Snoozing",
    "pity_proc_count": 40,
    "main_skill": "Skillful Help S",
    "evo_stage": 2,
    "stage_to_final": 0,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Tasty Mushroom",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 4
        },
        {
          "name": "Tasty Mushroom",
          "count": 3
        },
        {
          "name": "Warming Ginger",
          "count": 4
        }
      ]
    }
  },
  "bellsprout": {
    "id": 69,
    "dex": 69,
    "name": "Bellsprout",
    "specialty": "Ingredients",
    "berry": "Durin",
    "base_freq_s": 5200,
    "base_ing_rate": 0.233,
    "base_skill_rate": 0.039,
    "base_inventory": 8,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 5
        },
        {
          "name": "Soft Potato",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 7
        },
        {
          "name": "Soft Potato",
          "count": 6
        },
        {
          "name": "Large Leek",
          "count": 4
        }
      ]
    }
  },
  "weepinbell": {
    "id": 70,
    "dex": 70,
    "name": "Weepinbell",
    "specialty": "Ingredients",
    "berry": "Durin",
    "base_freq_s": 3800,
    "base_ing_rate": 0.235,
    "base_skill_rate": 0.04,
    "base_inventory": 12,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 5
        },
        {
          "name": "Soft Potato",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 7
        },
        {
          "name": "Soft Potato",
          "count": 6
        },
        {
          "name": "Large Leek",
          "count": 4
        }
      ]
    }
  },
  "victreebel": {
    "id": 71,
    "dex": 71,
    "name": "Victreebel",
    "specialty": "Ingredients",
    "berry": "Durin",
    "base_freq_s": 2800,
    "base_ing_rate": 0.233,
    "base_skill_rate": 0.039,
    "base_inventory": 27,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Large Leek",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 6
        },
        {
          "name": "Snoozy Tomato",
          "count": 7
        }
      ]
    }
  },
  "geodude": {
    "id": 74,
    "dex": 74,
    "name": "Geodude",
    "specialty": "Ingredients",
    "berry": "Sitrus",
    "base_freq_s": 5700,
    "base_ing_rate": 0.281,
    "base_skill_rate": 0.052,
    "base_inventory": 9,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 5
        },
        {
          "name": "Soft Potato",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 7
        },
        {
          "name": "Soft Potato",
          "count": 6
        },
        {
          "name": "Tasty Mushroom",
          "count": 4
        }
      ]
    }
  },
  "graveler": {
    "id": 75,
    "dex": 75,
    "name": "Graveler",
    "specialty": "Ingredients",
    "berry": "Sitrus",
    "base_freq_s": 4000,
    "base_ing_rate": 0.272,
    "base_skill_rate": 0.048,
    "base_inventory": 12,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 5
        },
        {
          "name": "Soft Potato",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 7
        },
        {
          "name": "Soft Potato",
          "count": 6
        },
        {
          "name": "Tasty Mushroom",
          "count": 4
        }
      ]
    }
  },
  "golem": {
    "id": 76,
    "dex": 76,
    "name": "Golem",
    "specialty": "Ingredients",
    "berry": "Sitrus",
    "base_freq_s": 3100,
    "base_ing_rate": 0.28,
    "base_skill_rate": 0.052,
    "base_inventory": 26,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Greengrass Soybeans",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 6
        },
        {
          "name": "Greengrass Soybeans",
          "count": 7
        }
      ]
    }
  },
  "slowpoke": {
    "id": 79,
    "dex": 79,
    "name": "Slowpoke",
    "specialty": "Skills",
    "berry": "Oran",
    "base_freq_s": 5700,
    "base_ing_rate": 0.151,
    "base_skill_rate": 0.078,
    "base_inventory": 9,
    "sleep_type": "Snoozing",
    "pity_proc_count": 40,
    "main_skill": "Energizing Cheer S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Slowpoke Tail",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 4
        },
        {
          "name": "Slowpoke Tail",
          "count": 2
        },
        {
          "name": "Snoozy Tomato",
          "count": 5
        }
      ]
    }
  },
  "slowbro": {
    "id": 80,
    "dex": 80,
    "name": "Slowbro",
    "specialty": "Skills",
    "berry": "Oran",
    "base_freq_s": 3800,
    "base_ing_rate": 0.197,
    "base_skill_rate": 0.08,
    "base_inventory": 21,
    "sleep_type": "Snoozing",
    "pity_proc_count": 38,
    "main_skill": "Energizing Cheer S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Slowpoke Tail",
          "count": 1
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Slowpoke Tail",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 5
        }
      ]
    }
  },
  "magnemite": {
    "id": 81,
    "dex": 81,
    "name": "Magnemite",
    "specialty": "Skills",
    "berry": "Belue",
    "base_freq_s": 5800,
    "base_ing_rate": 0.182,
    "base_skill_rate": 0.064,
    "base_inventory": 8,
    "sleep_type": "Slumbering",
    "pity_proc_count": 40,
    "main_skill": "Cooking Power-Up S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Fiery Herb",
          "count": 3
        }
      ]
    }
  },
  "magneton": {
    "id": 82,
    "dex": 82,
    "name": "Magneton",
    "specialty": "Skills",
    "berry": "Belue",
    "base_freq_s": 4000,
    "base_ing_rate": 0.182,
    "base_skill_rate": 0.063,
    "base_inventory": 11,
    "sleep_type": "Slumbering",
    "pity_proc_count": 40,
    "main_skill": "Cooking Power-Up S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Fiery Herb",
          "count": 3
        }
      ]
    }
  },
  "farfetch'd": {
    "id": 83,
    "dex": 83,
    "name": "Farfetch'd",
    "specialty": "Ingredients",
    "berry": "Pamtre",
    "base_freq_s": 3000,
    "base_ing_rate": 0.16,
    "base_skill_rate": 0.043,
    "base_inventory": 18,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Large Leek",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Large Leek",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 8
        }
      ],
      "lvl60": [
        {
          "name": "Warming Ginger",
          "count": 12
        },
        {
          "name": "Bean Sausage",
          "count": 13
        },
        {
          "name": "Large Leek",
          "count": 7
        }
      ]
    }
  },
  "doduo": {
    "id": 84,
    "dex": 84,
    "name": "Doduo",
    "specialty": "Berries",
    "berry": "Pamtre",
    "base_freq_s": 3800,
    "base_ing_rate": 0.184,
    "base_skill_rate": 0.02,
    "base_inventory": 13,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ]
    }
  },
  "dodrio": {
    "id": 85,
    "dex": 85,
    "name": "Dodrio",
    "specialty": "Berries",
    "berry": "Pamtre",
    "base_freq_s": 2300,
    "base_ing_rate": 0.184,
    "base_skill_rate": 0.02,
    "base_inventory": 26,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ]
    }
  },
  "gastly": {
    "id": 92,
    "dex": 92,
    "name": "Gastly",
    "specialty": "Ingredients",
    "berry": "Bluk",
    "base_freq_s": 3800,
    "base_ing_rate": 0.144,
    "base_skill_rate": 0.015,
    "base_inventory": 10,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 5
        },
        {
          "name": "Tasty Mushroom",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 7
        },
        {
          "name": "Tasty Mushroom",
          "count": 6
        },
        {
          "name": "Pure Oil",
          "count": 8
        }
      ]
    }
  },
  "haunter": {
    "id": 93,
    "dex": 93,
    "name": "Haunter",
    "specialty": "Ingredients",
    "berry": "Bluk",
    "base_freq_s": 3000,
    "base_ing_rate": 0.157,
    "base_skill_rate": 0.022,
    "base_inventory": 14,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 5
        },
        {
          "name": "Tasty Mushroom",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 7
        },
        {
          "name": "Tasty Mushroom",
          "count": 6
        },
        {
          "name": "Pure Oil",
          "count": 8
        }
      ]
    }
  },
  "gengar": {
    "id": 94,
    "dex": 94,
    "name": "Gengar",
    "specialty": "Ingredients",
    "berry": "Bluk",
    "base_freq_s": 2200,
    "base_ing_rate": 0.166,
    "base_skill_rate": 0.024,
    "base_inventory": 28,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Tasty Mushroom",
          "count": 4
        },
        {
          "name": "Fiery Herb",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 6
        },
        {
          "name": "Fiery Herb",
          "count": 7
        },
        {
          "name": "Pure Oil",
          "count": 8
        }
      ]
    }
  },
  "onix": {
    "id": 95,
    "dex": 95,
    "name": "Onix",
    "specialty": "Berries",
    "berry": "Sitrus",
    "base_freq_s": 3100,
    "base_ing_rate": 0.132,
    "base_skill_rate": 0.023,
    "base_inventory": 22,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 3
        },
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 4
        }
      ]
    }
  },
  "cubone": {
    "id": 104,
    "dex": 104,
    "name": "Cubone",
    "specialty": "Berries",
    "berry": "Figy",
    "base_freq_s": 4800,
    "base_ing_rate": 0.223,
    "base_skill_rate": 0.044,
    "base_inventory": 10,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Warming Ginger",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Warming Ginger",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 3
        }
      ]
    }
  },
  "marowak": {
    "id": 105,
    "dex": 105,
    "name": "Marowak",
    "specialty": "Berries",
    "berry": "Figy",
    "base_freq_s": 3300,
    "base_ing_rate": 0.225,
    "base_skill_rate": 0.045,
    "base_inventory": 20,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Warming Ginger",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Warming Ginger",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 3
        },
        {
          "name": "Warming Ginger",
          "count": 4
        }
      ]
    }
  },
  "chansey": {
    "id": 113,
    "dex": 113,
    "name": "Chansey",
    "specialty": "Ingredients",
    "berry": "Persim",
    "base_freq_s": 3300,
    "base_ing_rate": 0.236,
    "base_skill_rate": 0.023,
    "base_inventory": 20,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Energy for Everyone S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 7
        },
        {
          "name": "Fancy Egg",
          "count": 7
        },
        {
          "name": "Honey",
          "count": 8
        }
      ]
    }
  },
  "kangaskhan": {
    "id": 115,
    "dex": 115,
    "name": "Kangaskhan",
    "specialty": "Ingredients",
    "berry": "Persim",
    "base_freq_s": 2650,
    "base_ing_rate": 0.222,
    "base_skill_rate": 0.032,
    "base_inventory": 21,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 8
        },
        {
          "name": "Soft Potato",
          "count": 6
        },
        {
          "name": "Warming Ginger",
          "count": 7
        }
      ]
    }
  },
  "mr_mime": {
    "id": 122,
    "dex": 122,
    "name": "Mr. Mime",
    "specialty": "Ingredients",
    "berry": "Mago",
    "base_freq_s": 2800,
    "base_ing_rate": 0.216,
    "base_skill_rate": 0.039,
    "base_inventory": 22,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Mimic (Skill Copy)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Large Leek",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 6
        },
        {
          "name": "Snoozy Tomato",
          "count": 7
        }
      ]
    }
  },
  "pinsir": {
    "id": 127,
    "dex": 127,
    "name": "Pinsir",
    "specialty": "Ingredients",
    "berry": "Lum",
    "base_freq_s": 2400,
    "base_ing_rate": 0.216,
    "base_skill_rate": 0.031,
    "base_inventory": 24,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength M",
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Honey",
          "count": 5
        },
        {
          "name": "Fancy Apple",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Honey",
          "count": 7
        },
        {
          "name": "Bean Sausage",
          "count": 7
        },
        {
          "name": "Fancy Apple",
          "count": 8
        }
      ]
    }
  },
  "ditto": {
    "id": 132,
    "dex": 132,
    "name": "Ditto",
    "specialty": "Ingredients",
    "berry": "Persim",
    "base_freq_s": 3500,
    "base_ing_rate": 0.201,
    "base_skill_rate": 0.036,
    "base_inventory": 17,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Transform (Skill Copy)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Large Leek",
          "count": 3
        },
        {
          "name": "Pure Oil",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Slowpoke Tail",
          "count": 3
        },
        {
          "name": "Large Leek",
          "count": 5
        },
        {
          "name": "Pure Oil",
          "count": 7
        }
      ]
    }
  },
  "eevee": {
    "id": 133,
    "dex": 133,
    "name": "Eevee",
    "specialty": "Skills",
    "berry": "Persim",
    "base_freq_s": 3700,
    "base_ing_rate": 0.192,
    "base_skill_rate": 0.055,
    "base_inventory": 12,
    "sleep_type": "Snoozing",
    "pity_proc_count": 40,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ]
    }
  },
  "eevee_halloween": {
    "id": 133,
    "dex": "133-halloween2026",
    "name": "Eevee (Halloween)",
    "specialty": "Skills",
    "berry": "Persim",
    "base_freq_s": 3200,
    "base_ing_rate": 0.12,
    "base_skill_rate": 0.046,
    "base_inventory": 18,
    "sleep_type": "Snoozing",
    "pity_proc_count": 45,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 1,
    "stage_to_final": 0,
    "ingredients": {
      "lvl1": [
        {
          "name": "Plump Pumpkin",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Plump Pumpkin",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Plump Pumpkin",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 6
        },
        {
          "name": "Moomoo Milk",
          "count": 9
        }
      ]
    }
  },
  "eevee_holiday": {
    "id": 133,
    "dex": "133-holiday",
    "name": "Eevee (Holiday)",
    "specialty": "Berries",
    "berry": "Persim",
    "base_freq_s": 3100,
    "base_ing_rate": 0.156,
    "base_skill_rate": 0.032,
    "base_inventory": 20,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Dream Shard Magnet S",
    "evo_stage": 1,
    "stage_to_final": 0,
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ]
    }
  },
  "vaporeon": {
    "id": 134,
    "dex": 134,
    "name": "Vaporeon",
    "specialty": "Skills",
    "berry": "Oran",
    "base_freq_s": 3100,
    "base_ing_rate": 0.212,
    "base_skill_rate": 0.061,
    "base_inventory": 18,
    "sleep_type": "Slumbering",
    "pity_proc_count": 46,
    "main_skill": "Ingredient Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ]
    }
  },
  "jolteon": {
    "id": 135,
    "dex": 135,
    "name": "Jolteon",
    "specialty": "Skills",
    "berry": "Grepa",
    "base_freq_s": 2200,
    "base_ing_rate": 0.151,
    "base_skill_rate": 0.039,
    "base_inventory": 22,
    "sleep_type": "Snoozing",
    "pity_proc_count": 65,
    "main_skill": "Extra Helpful S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 3
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ]
    }
  },
  "flareon": {
    "id": 136,
    "dex": 136,
    "name": "Flareon",
    "specialty": "Skills",
    "berry": "Leppa",
    "base_freq_s": 2700,
    "base_ing_rate": 0.185,
    "base_skill_rate": 0.052,
    "base_inventory": 19,
    "sleep_type": "Snoozing",
    "pity_proc_count": 53,
    "main_skill": "Cooking Power-Up S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ]
    }
  },
  "dratini": {
    "id": 147,
    "dex": 147,
    "name": "Dratini",
    "specialty": "Ingredients",
    "berry": "Yache",
    "base_freq_s": 5000,
    "base_ing_rate": 0.25,
    "base_skill_rate": 0.02,
    "base_inventory": 9,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 5
        },
        {
          "name": "Greengrass Corn",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 7
        },
        {
          "name": "Greengrass Corn",
          "count": 7
        },
        {
          "name": "Pure Oil",
          "count": 8
        }
      ]
    }
  },
  "dragonair": {
    "id": 148,
    "dex": 148,
    "name": "Dragonair",
    "specialty": "Ingredients",
    "berry": "Yache",
    "base_freq_s": 3800,
    "base_ing_rate": 0.262,
    "base_skill_rate": 0.025,
    "base_inventory": 12,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 5
        },
        {
          "name": "Greengrass Corn",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 7
        },
        {
          "name": "Greengrass Corn",
          "count": 7
        },
        {
          "name": "Pure Oil",
          "count": 8
        }
      ]
    }
  },
  "dragonite": {
    "id": 149,
    "dex": 149,
    "name": "Dragonite",
    "specialty": "Ingredients",
    "berry": "Yache",
    "base_freq_s": 2600,
    "base_ing_rate": 0.264,
    "base_skill_rate": 0.026,
    "base_inventory": 30,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Corn",
          "count": 4
        },
        {
          "name": "Fiery Herb",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 7
        },
        {
          "name": "Greengrass Corn",
          "count": 7
        },
        {
          "name": "Pure Oil",
          "count": 8
        }
      ]
    }
  },
  "mewtwo": {
    "id": 150,
    "dex": 150,
    "name": "Mewtwo",
    "classification": "Special Pokémon",
    "specialty": "Skills",
    "berry": "Mago",
    "base_freq_s": 2300,
    "base_ing_rate": 0.16,
    "base_skill_rate": 0.029,
    "base_inventory": 24,
    "sleep_type": "Snoozing",
    "pity_proc_count": 62,
    "main_skill": "Psystrike (Berry Zone)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 3
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ]
    }
  },
  "mew": {
    "id": 151,
    "dex": 151,
    "name": "Mew",
    "classification": "Special Pokémon",
    "specialty": "All",
    "berry": "Mago",
    "berry_count": 2,
    "base_freq_s": 2900,
    "base_ing_rate": 0.2,
    "base_skill_rate": 0.04,
    "base_inventory": 26,
    "sleep_type": "Snoozing",
    "pity_proc_count": 49,
    "main_skill": "Versatile (Metronome)",
    "evolution_info": {
      "stage": 1,
      "max_stages": 1,
      "prior_evolutions": 0,
      "default_prior_evolutions": 0,
      "evolves_from": null,
      "evolution_cost": {
        "candies": 0,
        "items": []
      }
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Large Leek",
          "count": 2
        },
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Greengrass Soybeans",
          "count": 2
        },
        {
          "name": "Glossy Avocado",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Large Leek",
          "count": 3
        },
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Fiery Herb",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Greengrass Soybeans",
          "count": 5
        },
        {
          "name": "Glossy Avocado",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Large Leek",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 6
        },
        {
          "name": "Fiery Herb",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 7
        },
        {
          "name": "Pure Oil",
          "count": 6
        },
        {
          "name": "Greengrass Soybeans",
          "count": 7
        },
        {
          "name": "Glossy Avocado",
          "count": 4
        },
        {
          "name": "Slowpoke Tail",
          "count": 2
        }
      ]
    }
  },
  "chikorita": {
    "id": 152,
    "dex": 152,
    "name": "Chikorita",
    "specialty": "Berries",
    "berry": "Durin",
    "base_freq_s": 4400,
    "base_ing_rate": 0.169,
    "base_skill_rate": 0.039,
    "base_inventory": 12,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 5
        },
        {
          "name": "Large Leek",
          "count": 3
        }
      ]
    }
  },
  "bayleef": {
    "id": 153,
    "dex": 153,
    "name": "Bayleef",
    "specialty": "Berries",
    "berry": "Durin",
    "base_freq_s": 3300,
    "base_ing_rate": 0.168,
    "base_skill_rate": 0.038,
    "base_inventory": 17,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 5
        },
        {
          "name": "Large Leek",
          "count": 3
        }
      ]
    }
  },
  "meganium": {
    "id": 154,
    "dex": 154,
    "name": "Meganium",
    "specialty": "Berries",
    "berry": "Durin",
    "base_freq_s": 2800,
    "base_ing_rate": 0.175,
    "base_skill_rate": 0.046,
    "base_inventory": 30,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 4
        },
        {
          "name": "Large Leek",
          "count": 3
        },
        {
          "name": "Honey",
          "count": 5
        }
      ]
    }
  },
  "cyndaquil": {
    "id": 155,
    "dex": 155,
    "name": "Cyndaquil",
    "specialty": "Berries",
    "berry": "Leppa",
    "base_freq_s": 3500,
    "base_ing_rate": 0.186,
    "base_skill_rate": 0.021,
    "base_inventory": 14,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Warming Ginger",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Warming Ginger",
          "count": 2
        },
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Fiery Herb",
          "count": 3
        },
        {
          "name": "Pure Oil",
          "count": 3
        }
      ]
    }
  },
  "quilava": {
    "id": 156,
    "dex": 156,
    "name": "Quilava",
    "specialty": "Berries",
    "berry": "Leppa",
    "base_freq_s": 3000,
    "base_ing_rate": 0.211,
    "base_skill_rate": 0.041,
    "base_inventory": 18,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Warming Ginger",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Warming Ginger",
          "count": 2
        },
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Fiery Herb",
          "count": 3
        },
        {
          "name": "Pure Oil",
          "count": 3
        }
      ]
    }
  },
  "typhlosion": {
    "id": 157,
    "dex": 157,
    "name": "Typhlosion",
    "specialty": "Berries",
    "berry": "Leppa",
    "base_freq_s": 2400,
    "base_ing_rate": 0.208,
    "base_skill_rate": 0.039,
    "base_inventory": 33,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Warming Ginger",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 3
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 3
        }
      ]
    }
  },
  "totodile": {
    "id": 158,
    "dex": 158,
    "name": "Totodile",
    "specialty": "Berries",
    "berry": "Oran",
    "base_freq_s": 4500,
    "base_ing_rate": 0.253,
    "base_skill_rate": 0.052,
    "base_inventory": 11,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 3
        }
      ]
    }
  },
  "croconaw": {
    "id": 159,
    "dex": 159,
    "name": "Croconaw",
    "specialty": "Berries",
    "berry": "Oran",
    "base_freq_s": 3400,
    "base_ing_rate": 0.253,
    "base_skill_rate": 0.052,
    "base_inventory": 15,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 3
        }
      ]
    }
  },
  "feraligatr": {
    "id": 160,
    "dex": 160,
    "name": "Feraligatr",
    "specialty": "Berries",
    "berry": "Oran",
    "base_freq_s": 2800,
    "base_ing_rate": 0.257,
    "base_skill_rate": 0.055,
    "base_inventory": 29,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 3
        },
        {
          "name": "Bean Sausage",
          "count": 4
        }
      ]
    }
  },
  "pichu": {
    "id": 172,
    "dex": 172,
    "name": "Pichu",
    "specialty": "Berries",
    "berry": "Grepa",
    "base_freq_s": 4300,
    "base_ing_rate": 0.21,
    "base_skill_rate": 0.023,
    "base_inventory": 10,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 3
        },
        {
          "name": "Fancy Egg",
          "count": 3
        }
      ]
    }
  },
  "cleffa": {
    "id": 173,
    "dex": 173,
    "name": "Cleffa",
    "specialty": "Berries",
    "berry": "Pecha",
    "base_freq_s": 5600,
    "base_ing_rate": 0.164,
    "base_skill_rate": 0.034,
    "base_inventory": 10,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Metronome",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 3
        },
        {
          "name": "Greengrass Soybeans",
          "count": 3
        }
      ]
    }
  },
  "igglybuff": {
    "id": 174,
    "dex": 174,
    "name": "Igglybuff",
    "specialty": "Skills",
    "berry": "Pecha",
    "base_freq_s": 5200,
    "base_ing_rate": 0.17,
    "base_skill_rate": 0.038,
    "base_inventory": 8,
    "sleep_type": "Slumbering",
    "pity_proc_count": 40,
    "main_skill": "Energy for Everyone S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Honey",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Honey",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 3
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ]
    }
  },
  "togepi": {
    "id": 175,
    "dex": 175,
    "name": "Togepi",
    "specialty": "Skills",
    "berry": "Pecha",
    "base_freq_s": 4800,
    "base_ing_rate": 0.151,
    "base_skill_rate": 0.049,
    "base_inventory": 8,
    "sleep_type": "Slumbering",
    "pity_proc_count": 40,
    "main_skill": "Metronome",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 3
        }
      ]
    }
  },
  "togetic": {
    "id": 176,
    "dex": 176,
    "name": "Togetic",
    "specialty": "Skills",
    "berry": "Pecha",
    "base_freq_s": 3800,
    "base_ing_rate": 0.163,
    "base_skill_rate": 0.056,
    "base_inventory": 10,
    "sleep_type": "Snoozing",
    "pity_proc_count": 40,
    "main_skill": "Metronome",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 3
        }
      ]
    }
  },
  "natu": {
    "id": 177,
    "dex": 177,
    "name": "Natu",
    "specialty": "Berries",
    "berry": "Mago",
    "base_freq_s": 4500,
    "base_ing_rate": 0.185,
    "base_skill_rate": 0.016,
    "base_inventory": 11,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 3
        },
        {
          "name": "Fancy Apple",
          "count": 5
        }
      ]
    }
  },
  "xatu": {
    "id": 178,
    "dex": 178,
    "name": "Xatu",
    "specialty": "Berries",
    "berry": "Mago",
    "base_freq_s": 2500,
    "base_ing_rate": 0.191,
    "base_skill_rate": 0.025,
    "base_inventory": 24,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 3
        },
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Fancy Apple",
          "count": 5
        }
      ]
    }
  },
  "mareep": {
    "id": 179,
    "dex": 179,
    "name": "Mareep",
    "specialty": "Skills",
    "berry": "Grepa",
    "base_freq_s": 4600,
    "base_ing_rate": 0.128,
    "base_skill_rate": 0.047,
    "base_inventory": 9,
    "sleep_type": "Snoozing",
    "pity_proc_count": 40,
    "main_skill": "Charge Strength M",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Fancy Egg",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 4
        }
      ]
    }
  },
  "flaaffy": {
    "id": 180,
    "dex": 180,
    "name": "Flaaffy",
    "specialty": "Skills",
    "berry": "Grepa",
    "base_freq_s": 3300,
    "base_ing_rate": 0.127,
    "base_skill_rate": 0.046,
    "base_inventory": 11,
    "sleep_type": "Snoozing",
    "pity_proc_count": 43,
    "main_skill": "Charge Strength M",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Fancy Egg",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 4
        }
      ]
    }
  },
  "ampharos": {
    "id": 181,
    "dex": 181,
    "name": "Ampharos",
    "specialty": "Skills",
    "berry": "Grepa",
    "base_freq_s": 2500,
    "base_ing_rate": 0.13,
    "base_skill_rate": 0.047,
    "base_inventory": 25,
    "sleep_type": "Snoozing",
    "pity_proc_count": 57,
    "main_skill": "Charge Strength M",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Fancy Egg",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Fiery Herb",
          "count": 4
        }
      ]
    }
  },
  "sudowoodo": {
    "id": 185,
    "dex": 185,
    "name": "Sudowoodo",
    "specialty": "Skills",
    "berry": "Sitrus",
    "base_freq_s": 4000,
    "base_ing_rate": 0.217,
    "base_skill_rate": 0.072,
    "base_inventory": 21,
    "sleep_type": "Slumbering",
    "pity_proc_count": 36,
    "main_skill": "Charge Strength M",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        },
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Snoozy Tomato",
          "count": 4
        }
      ]
    }
  },
  "wooper": {
    "id": 194,
    "dex": 194,
    "name": "Wooper",
    "specialty": "Ingredients",
    "berry": "Oran",
    "base_freq_s": 5900,
    "base_ing_rate": 0.201,
    "base_skill_rate": 0.038,
    "base_inventory": 10,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Tasty Mushroom",
          "count": 5
        },
        {
          "name": "Soft Potato",
          "count": 6
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 7
        },
        {
          "name": "Soft Potato",
          "count": 10
        },
        {
          "name": "Bean Sausage",
          "count": 12
        }
      ]
    }
  },
  "paldean_wooper": {
    "id": "194-paldeanwooper",
    "dex": "194-paldeanwooper",
    "name": "Paldean Wooper",
    "specialty": "Ingredients",
    "berry": "Chesto",
    "base_freq_s": 6400,
    "base_ing_rate": 0.209,
    "base_skill_rate": 0.056,
    "base_inventory": 9,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 5
        },
        {
          "name": "Rousing Coffee",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 7
        },
        {
          "name": "Rousing Coffee",
          "count": 7
        },
        {
          "name": "Soft Potato",
          "count": 9
        }
      ]
    }
  },
  "quagsire": {
    "id": 195,
    "dex": 195,
    "name": "Quagsire",
    "specialty": "Ingredients",
    "berry": "Oran",
    "base_freq_s": 3400,
    "base_ing_rate": 0.19,
    "base_skill_rate": 0.032,
    "base_inventory": 21,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 6
        },
        {
          "name": "Tasty Mushroom",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 10
        },
        {
          "name": "Tasty Mushroom",
          "count": 7
        },
        {
          "name": "Bean Sausage",
          "count": 12
        }
      ]
    }
  },
  "espeon": {
    "id": 196,
    "dex": 196,
    "name": "Espeon",
    "specialty": "Skills",
    "berry": "Mago",
    "base_freq_s": 2400,
    "base_ing_rate": 0.164,
    "base_skill_rate": 0.044,
    "base_inventory": 21,
    "sleep_type": "Snoozing",
    "pity_proc_count": 60,
    "main_skill": "Charge Strength M",
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 1
        },
        {
          "name": "Moomoo Milk",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        },
        {
          "name": "Moomoo Milk",
          "count": 4
        }
      ]
    }
  },
  "umbreon": {
    "id": 197,
    "dex": 197,
    "name": "Umbreon",
    "specialty": "Skills",
    "berry": "Wiki",
    "base_freq_s": 3200,
    "base_ing_rate": 0.219,
    "base_skill_rate": 0.101,
    "base_inventory": 19,
    "sleep_type": "Dozing",
    "pity_proc_count": 45,
    "main_skill": "Moonlight (Charge Energy S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 1
        },
        {
          "name": "Moomoo Milk",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        },
        {
          "name": "Moomoo Milk",
          "count": 4
        }
      ]
    }
  },
  "murkrow": {
    "id": 198,
    "dex": 198,
    "name": "Murkrow",
    "specialty": "Skills",
    "berry": "Wiki",
    "base_freq_s": 3600,
    "base_ing_rate": 0.141,
    "base_skill_rate": 0.062,
    "base_inventory": 13,
    "sleep_type": "Dozing",
    "pity_proc_count": 40,
    "main_skill": "Super Luck (Ingredient Draw S)",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Rousing Coffee",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Rousing Coffee",
          "count": 2
        },
        {
          "name": "Greengrass Soybeans",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Rousing Coffee",
          "count": 4
        },
        {
          "name": "Greengrass Soybeans",
          "count": 6
        },
        {
          "name": "Fiery Herb",
          "count": 4
        }
      ]
    }
  },
  "slowking": {
    "id": 199,
    "dex": 199,
    "name": "Slowking",
    "specialty": "Skills",
    "berry": "Oran",
    "base_freq_s": 3400,
    "base_ing_rate": 0.166,
    "base_skill_rate": 0.087,
    "base_inventory": 22,
    "sleep_type": "Snoozing",
    "pity_proc_count": 42,
    "main_skill": "Energizing Cheer S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Slowpoke Tail",
          "count": 1
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Slowpoke Tail",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 5
        }
      ]
    }
  },
  "misdreavus": {
    "id": 200,
    "dex": 200,
    "name": "Misdreavus",
    "specialty": "Skills",
    "berry": "Bluk",
    "base_freq_s": 2800,
    "base_ing_rate": 0.15,
    "base_skill_rate": 0.047,
    "base_inventory": 13,
    "sleep_type": "Dozing",
    "pity_proc_count": 51,
    "main_skill": "Cooking Power-Up S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soft Potato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 2
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Rousing Coffee",
          "count": 3
        },
        {
          "name": "Snoozy Tomato",
          "count": 4
        }
      ]
    }
  },
  "wobbuffet": {
    "id": 202,
    "dex": 202,
    "name": "Wobbuffet",
    "specialty": "Skills",
    "berry": "Mago",
    "base_freq_s": 3500,
    "base_ing_rate": 0.211,
    "base_skill_rate": 0.082,
    "base_inventory": 21,
    "sleep_type": "Snoozing",
    "pity_proc_count": 41,
    "main_skill": "Energizing Cheer S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Tasty Mushroom",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 3
        }
      ]
    }
  },
  "steelix": {
    "id": 208,
    "dex": 208,
    "name": "Steelix",
    "specialty": "Berries",
    "berry": "Belue",
    "base_freq_s": 3000,
    "base_ing_rate": 0.154,
    "base_skill_rate": 0.032,
    "base_inventory": 30,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 3
        },
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 4
        }
      ]
    }
  },
  "shuckle": {
    "id": 213,
    "dex": 213,
    "name": "Shuckle",
    "specialty": "Skills",
    "berry": "Lum",
    "base_freq_s": 3600,
    "base_ing_rate": 0.205,
    "base_skill_rate": 0.059,
    "base_inventory": 16,
    "sleep_type": "Dozing",
    "pity_proc_count": 40,
    "main_skill": "Berry Juice (Energy for Everyone S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 4
        },
        {
          "name": "Rousing Coffee",
          "count": 3
        }
      ]
    }
  },
  "heracross": {
    "id": 214,
    "dex": 214,
    "name": "Heracross",
    "specialty": "Skills",
    "berry": "Lum",
    "base_freq_s": 2300,
    "base_ing_rate": 0.158,
    "base_skill_rate": 0.047,
    "base_inventory": 20,
    "sleep_type": "Dozing",
    "pity_proc_count": 62,
    "main_skill": "Bulk Up (Cooking Assist S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Tasty Mushroom",
          "count": 1
        },
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 4
        }
      ]
    }
  },
  "sneasel": {
    "id": 215,
    "dex": 215,
    "name": "Sneasel",
    "specialty": "Berries",
    "berry": "Wiki",
    "base_freq_s": 3200,
    "base_ing_rate": 0.255,
    "base_skill_rate": 0.019,
    "base_inventory": 17,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Tasty Chance S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Fancy Egg",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 3
        },
        {
          "name": "Greengrass Soybeans",
          "count": 4
        }
      ]
    }
  },
  "delibird": {
    "id": 225,
    "dex": 225,
    "name": "Delibird",
    "specialty": "Ingredients",
    "berry": "Pamtre",
    "base_freq_s": 2500,
    "base_ing_rate": 0.188,
    "base_skill_rate": 0.03,
    "base_inventory": 20,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Present (Ingredient Magnet S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 6
        },
        {
          "name": "Fancy Egg",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 5
        },
        {
          "name": "Fancy Apple",
          "count": 9
        },
        {
          "name": "Fancy Egg",
          "count": 7
        }
      ]
    }
  },
  "houndour": {
    "id": 228,
    "dex": 228,
    "name": "Houndour",
    "specialty": "Berries",
    "berry": "Wiki",
    "base_freq_s": 4900,
    "base_ing_rate": 0.201,
    "base_skill_rate": 0.037,
    "base_inventory": 10,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength M",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Large Leek",
          "count": 3
        },
        {
          "name": "Fiery Herb",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        }
      ]
    }
  },
  "houndoom": {
    "id": 229,
    "dex": 229,
    "name": "Houndoom",
    "specialty": "Berries",
    "berry": "Wiki",
    "base_freq_s": 3300,
    "base_ing_rate": 0.203,
    "base_skill_rate": 0.04,
    "base_inventory": 21,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength M",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Large Leek",
          "count": 3
        },
        {
          "name": "Fiery Herb",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        }
      ]
    }
  },
  "blissey": {
    "id": 242,
    "dex": 242,
    "name": "Blissey",
    "specialty": "Ingredients",
    "berry": "Persim",
    "base_freq_s": 3100,
    "base_ing_rate": 0.238,
    "base_skill_rate": 0.023,
    "base_inventory": 31,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Energy for Everyone S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 7
        },
        {
          "name": "Fancy Egg",
          "count": 7
        },
        {
          "name": "Honey",
          "count": 8
        }
      ]
    }
  },
  "raikou": {
    "id": 243,
    "dex": 243,
    "name": "Raikou",
    "specialty": "Skills",
    "berry": "Grepa",
    "base_freq_s": 2100,
    "base_ing_rate": 0.192,
    "base_skill_rate": 0.019,
    "base_inventory": 22,
    "sleep_type": "Snoozing",
    "pity_proc_count": 68,
    "main_skill": "Helper Boost",
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Large Leek",
          "count": 2
        },
        {
          "name": "Fiery Herb",
          "count": 3
        },
        {
          "name": "Bean Sausage",
          "count": 4
        }
      ]
    }
  },
  "entei": {
    "id": 244,
    "dex": 244,
    "name": "Entei",
    "specialty": "Skills",
    "berry": "Leppa",
    "base_freq_s": 2400,
    "base_ing_rate": 0.187,
    "base_skill_rate": 0.023,
    "base_inventory": 19,
    "sleep_type": "Snoozing",
    "pity_proc_count": 60,
    "main_skill": "Helper Boost",
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 3
        },
        {
          "name": "Snoozy Tomato",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 4
        }
      ]
    }
  },
  "suicune": {
    "id": 245,
    "dex": 245,
    "name": "Suicune",
    "specialty": "Skills",
    "berry": "Oran",
    "base_freq_s": 2700,
    "base_ing_rate": 0.277,
    "base_skill_rate": 0.026,
    "base_inventory": 17,
    "sleep_type": "Slumbering",
    "pity_proc_count": 53,
    "main_skill": "Helper Boost",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 3
        }
      ]
    }
  },
  "larvitar": {
    "id": 246,
    "dex": 246,
    "name": "Larvitar",
    "specialty": "Ingredients",
    "berry": "Sitrus",
    "base_freq_s": 4800,
    "base_ing_rate": 0.238,
    "base_skill_rate": 0.041,
    "base_inventory": 9,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Warming Ginger",
          "count": 5
        },
        {
          "name": "Greengrass Soybeans",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Warming Ginger",
          "count": 7
        },
        {
          "name": "Greengrass Soybeans",
          "count": 8
        },
        {
          "name": "Bean Sausage",
          "count": 8
        }
      ]
    }
  },
  "pupitar": {
    "id": 247,
    "dex": 247,
    "name": "Pupitar",
    "specialty": "Ingredients",
    "berry": "Sitrus",
    "base_freq_s": 3600,
    "base_ing_rate": 0.247,
    "base_skill_rate": 0.045,
    "base_inventory": 13,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Warming Ginger",
          "count": 5
        },
        {
          "name": "Greengrass Soybeans",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Warming Ginger",
          "count": 7
        },
        {
          "name": "Greengrass Soybeans",
          "count": 8
        },
        {
          "name": "Bean Sausage",
          "count": 8
        }
      ]
    }
  },
  "tyranitar": {
    "id": 248,
    "dex": 248,
    "name": "Tyranitar",
    "specialty": "Ingredients",
    "berry": "Wiki",
    "base_freq_s": 2700,
    "base_ing_rate": 0.266,
    "base_skill_rate": 0.052,
    "base_inventory": 29,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 5
        },
        {
          "name": "Warming Ginger",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 8
        },
        {
          "name": "Bean Sausage",
          "count": 8
        },
        {
          "name": "Warming Ginger",
          "count": 7
        }
      ]
    }
  },
  "treecko": {
    "id": 252,
    "dex": 252,
    "name": "Treecko",
    "specialty": "Skills",
    "berry": "Durin",
    "base_freq_s": 4500,
    "base_ing_rate": 0.172,
    "base_skill_rate": 0.035,
    "base_inventory": 8,
    "sleep_type": "Dozing",
    "pity_proc_count": 40,
    "main_skill": "Berry Burst",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Rousing Coffee",
          "count": 3
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ]
    }
  },
  "grovyle": {
    "id": 253,
    "dex": 253,
    "name": "Grovyle",
    "specialty": "Skills",
    "berry": "Durin",
    "base_freq_s": 3300,
    "base_ing_rate": 0.15,
    "base_skill_rate": 0.035,
    "base_inventory": 11,
    "sleep_type": "Dozing",
    "pity_proc_count": 43,
    "main_skill": "Berry Burst",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Rousing Coffee",
          "count": 3
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ]
    }
  },
  "sceptile": {
    "id": 254,
    "dex": 254,
    "name": "Sceptile",
    "specialty": "Skills",
    "berry": "Durin",
    "base_freq_s": 2300,
    "base_ing_rate": 0.107,
    "base_skill_rate": 0.03,
    "base_inventory": 27,
    "sleep_type": "Dozing",
    "pity_proc_count": 62,
    "main_skill": "Berry Burst",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Rousing Coffee",
          "count": 3
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ]
    }
  },
  "torchic": {
    "id": 255,
    "dex": 255,
    "name": "Torchic",
    "specialty": "Berries",
    "berry": "Leppa",
    "base_freq_s": 4300,
    "base_ing_rate": 0.16,
    "base_skill_rate": 0.044,
    "base_inventory": 12,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Tasty Mushroom",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Greengrass Soybeans",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 4
        },
        {
          "name": "Greengrass Soybeans",
          "count": 6
        },
        {
          "name": "Pure Oil",
          "count": 5
        }
      ]
    }
  },
  "combusken": {
    "id": 256,
    "dex": 256,
    "name": "Combusken",
    "specialty": "Berries",
    "berry": "Cheri",
    "base_freq_s": 3400,
    "base_ing_rate": 0.17,
    "base_skill_rate": 0.052,
    "base_inventory": 16,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Tasty Mushroom",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Greengrass Soybeans",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 4
        },
        {
          "name": "Greengrass Soybeans",
          "count": 6
        },
        {
          "name": "Pure Oil",
          "count": 5
        }
      ]
    }
  },
  "blaziken": {
    "id": 257,
    "dex": 257,
    "name": "Blaziken",
    "specialty": "Berries",
    "berry": "Cheri",
    "base_freq_s": 2600,
    "base_ing_rate": 0.153,
    "base_skill_rate": 0.049,
    "base_inventory": 32,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Tasty Mushroom",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Greengrass Soybeans",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 6
        },
        {
          "name": "Pure Oil",
          "count": 5
        },
        {
          "name": "Tasty Mushroom",
          "count": 4
        }
      ]
    }
  },
  "mudkip": {
    "id": 258,
    "dex": 258,
    "name": "Mudkip",
    "specialty": "Berries",
    "berry": "Oran",
    "base_freq_s": 4700,
    "base_ing_rate": 0.192,
    "base_skill_rate": 0.024,
    "base_inventory": 11,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Tasty Chance S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Corn",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Corn",
          "count": 2
        },
        {
          "name": "Moomoo Milk",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Corn",
          "count": 4
        },
        {
          "name": "Moomoo Milk",
          "count": 5
        },
        {
          "name": "Tasty Mushroom",
          "count": 3
        }
      ]
    }
  },
  "marshtomp": {
    "id": 259,
    "dex": 259,
    "name": "Marshtomp",
    "specialty": "Berries",
    "berry": "Figy",
    "base_freq_s": 3500,
    "base_ing_rate": 0.168,
    "base_skill_rate": 0.028,
    "base_inventory": 16,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Tasty Chance S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Corn",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Corn",
          "count": 2
        },
        {
          "name": "Moomoo Milk",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Corn",
          "count": 4
        },
        {
          "name": "Moomoo Milk",
          "count": 5
        },
        {
          "name": "Tasty Mushroom",
          "count": 3
        }
      ]
    }
  },
  "swampert": {
    "id": 260,
    "dex": 260,
    "name": "Swampert",
    "specialty": "Berries",
    "berry": "Figy",
    "base_freq_s": 2800,
    "base_ing_rate": 0.146,
    "base_skill_rate": 0.034,
    "base_inventory": 30,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Tasty Chance S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Corn",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Corn",
          "count": 2
        },
        {
          "name": "Moomoo Milk",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 3
        },
        {
          "name": "Greengrass Corn",
          "count": 4
        },
        {
          "name": "Moomoo Milk",
          "count": 5
        }
      ]
    }
  },
  "ralts": {
    "id": 280,
    "dex": 280,
    "name": "Ralts",
    "specialty": "Skills",
    "berry": "Mago",
    "base_freq_s": 4800,
    "base_ing_rate": 0.145,
    "base_skill_rate": 0.043,
    "base_inventory": 9,
    "sleep_type": "Snoozing",
    "pity_proc_count": 40,
    "main_skill": "Energy for Everyone S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ]
    }
  },
  "kirlia": {
    "id": 281,
    "dex": 281,
    "name": "Kirlia",
    "specialty": "Skills",
    "berry": "Mago",
    "base_freq_s": 3500,
    "base_ing_rate": 0.146,
    "base_skill_rate": 0.043,
    "base_inventory": 13,
    "sleep_type": "Snoozing",
    "pity_proc_count": 41,
    "main_skill": "Energy for Everyone S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ]
    }
  },
  "gardevoir": {
    "id": 282,
    "dex": 282,
    "name": "Gardevoir",
    "specialty": "Skills",
    "berry": "Mago",
    "base_freq_s": 2400,
    "base_ing_rate": 0.144,
    "base_skill_rate": 0.042,
    "base_inventory": 28,
    "sleep_type": "Snoozing",
    "pity_proc_count": 60,
    "main_skill": "Energy for Everyone S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ]
    }
  },
  "slakoth": {
    "id": 287,
    "dex": 287,
    "name": "Slakoth",
    "specialty": "Berries",
    "berry": "Persim",
    "base_freq_s": 4900,
    "base_ing_rate": 0.216,
    "base_skill_rate": 0.019,
    "base_inventory": 7,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 4
        },
        {
          "name": "Fancy Apple",
          "count": 4
        }
      ]
    }
  },
  "vigoroth": {
    "id": 288,
    "dex": 288,
    "name": "Vigoroth",
    "specialty": "Berries",
    "berry": "Persim",
    "base_freq_s": 3200,
    "base_ing_rate": 0.204,
    "base_skill_rate": 0.015,
    "base_inventory": 9,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 4
        },
        {
          "name": "Fancy Apple",
          "count": 4
        }
      ]
    }
  },
  "slaking": {
    "id": 289,
    "dex": 289,
    "name": "Slaking",
    "specialty": "Berries",
    "berry": "Persim",
    "base_freq_s": 3600,
    "base_ing_rate": 0.339,
    "base_skill_rate": 0.067,
    "base_inventory": 26,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Honey",
          "count": 2
        },
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 4
        }
      ]
    }
  },
  "sableye": {
    "id": 302,
    "dex": 302,
    "name": "Sableye",
    "specialty": "Skills",
    "berry": "Wiki",
    "base_freq_s": 3600,
    "base_ing_rate": 0.188,
    "base_skill_rate": 0.068,
    "base_inventory": 16,
    "sleep_type": "Dozing",
    "pity_proc_count": 40,
    "main_skill": "Dream Shard Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 3
        },
        {
          "name": "Tasty Mushroom",
          "count": 3
        },
        {
          "name": "Pure Oil",
          "count": 4
        }
      ]
    }
  },
  "mawile": {
    "id": 303,
    "dex": 303,
    "name": "Mawile",
    "specialty": "Ingredients",
    "berry": "Belue",
    "base_freq_s": 3200,
    "base_ing_rate": 0.204,
    "base_skill_rate": 0.038,
    "base_inventory": 17,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Hyper Cutter (Ingredient Draw S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Corn",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Corn",
          "count": 6
        },
        {
          "name": "Pure Oil",
          "count": 7
        },
        {
          "name": "Snoozy Tomato",
          "count": 8
        }
      ]
    }
  },
  "aron": {
    "id": 304,
    "dex": 304,
    "name": "Aron",
    "specialty": "Ingredients",
    "berry": "Belue",
    "base_freq_s": 5700,
    "base_ing_rate": 0.273,
    "base_skill_rate": 0.046,
    "base_inventory": 10,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 5
        },
        {
          "name": "Rousing Coffee",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 7
        },
        {
          "name": "Rousing Coffee",
          "count": 5
        },
        {
          "name": "Greengrass Soybeans",
          "count": 7
        }
      ]
    }
  },
  "lairon": {
    "id": 305,
    "dex": 305,
    "name": "Lairon",
    "specialty": "Ingredients",
    "berry": "Belue",
    "base_freq_s": 4200,
    "base_ing_rate": 0.277,
    "base_skill_rate": 0.048,
    "base_inventory": 13,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 5
        },
        {
          "name": "Rousing Coffee",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 7
        },
        {
          "name": "Rousing Coffee",
          "count": 5
        },
        {
          "name": "Greengrass Soybeans",
          "count": 7
        }
      ]
    }
  },
  "aggron": {
    "id": 306,
    "dex": 306,
    "name": "Aggron",
    "specialty": "Ingredients",
    "berry": "Belue",
    "base_freq_s": 3000,
    "base_ing_rate": 0.285,
    "base_skill_rate": 0.052,
    "base_inventory": 28,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Rousing Coffee",
          "count": 3
        },
        {
          "name": "Bean Sausage",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 7
        },
        {
          "name": "Rousing Coffee",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 7
        }
      ]
    }
  },
  "plusle": {
    "id": 311,
    "dex": 311,
    "name": "Plusle",
    "specialty": "Skills",
    "berry": "Grepa",
    "base_freq_s": 2400,
    "base_ing_rate": 0.103,
    "base_skill_rate": 0.049,
    "base_inventory": 16,
    "sleep_type": "Snoozing",
    "pity_proc_count": 60,
    "main_skill": "Plus (Ingredient Magnet S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Rousing Coffee",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Rousing Coffee",
          "count": 2
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Large Leek",
          "count": 3
        },
        {
          "name": "Rousing Coffee",
          "count": 4
        },
        {
          "name": "Moomoo Milk",
          "count": 6
        }
      ]
    }
  },
  "minun": {
    "id": 312,
    "dex": 312,
    "name": "Minun",
    "specialty": "Skills",
    "berry": "Grepa",
    "base_freq_s": 2400,
    "base_ing_rate": 0.174,
    "base_skill_rate": 0.049,
    "base_inventory": 16,
    "sleep_type": "Snoozing",
    "pity_proc_count": 60,
    "main_skill": "Minus (Cooking Power-Up S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Honey",
          "count": 2
        },
        {
          "name": "Fancy Egg",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Honey",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 3
        },
        {
          "name": "Moomoo Milk",
          "count": 4
        }
      ]
    }
  },
  "gulpin": {
    "id": 316,
    "dex": 316,
    "name": "Gulpin",
    "specialty": "Skills",
    "berry": "Chesto",
    "base_freq_s": 5900,
    "base_ing_rate": 0.214,
    "base_skill_rate": 0.063,
    "base_inventory": 8,
    "sleep_type": "Dozing",
    "pity_proc_count": 40,
    "main_skill": "Dream Shard Magnet S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        },
        {
          "name": "Tasty Mushroom",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 4
        }
      ]
    }
  },
  "swalot": {
    "id": 317,
    "dex": 317,
    "name": "Swalot",
    "specialty": "Skills",
    "berry": "Chesto",
    "base_freq_s": 3500,
    "base_ing_rate": 0.21,
    "base_skill_rate": 0.07,
    "base_inventory": 24,
    "sleep_type": "Dozing",
    "pity_proc_count": 41,
    "main_skill": "Dream Shard Magnet S",
    "evolution_info": {
      "stage": 2,
      "max_stages": 2,
      "evolves_from": "Gulpin",
      "evolves_to": [],
      "default_prior_evolutions": 1
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        },
        {
          "name": "Tasty Mushroom",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 4
        }
      ]
    }
  },
  "trapinch": {
    "id": 328,
    "dex": 328,
    "name": "Trapinch",
    "specialty": "Ingredients",
    "berry": "Figy",
    "base_freq_s": 5000,
    "base_ing_rate": 0.152,
    "base_skill_rate": 0.031,
    "base_inventory": 8,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Glossy Avocado",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Glossy Avocado",
          "count": 5
        },
        {
          "name": "Fiery Herb",
          "count": 6
        }
      ],
      "lvl60": [
        {
          "name": "Glossy Avocado",
          "count": 7
        },
        {
          "name": "Fiery Herb",
          "count": 9
        },
        {
          "name": "Greengrass Soybeans",
          "count": 12
        }
      ]
    }
  },
  "vibrava": {
    "id": 329,
    "dex": 329,
    "name": "Vibrava",
    "specialty": "Ingredients",
    "berry": "Figy",
    "base_freq_s": 3700,
    "base_ing_rate": 0.155,
    "base_skill_rate": 0.034,
    "base_inventory": 12,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Glossy Avocado",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Glossy Avocado",
          "count": 5
        },
        {
          "name": "Fiery Herb",
          "count": 6
        }
      ],
      "lvl60": [
        {
          "name": "Glossy Avocado",
          "count": 7
        },
        {
          "name": "Fiery Herb",
          "count": 9
        },
        {
          "name": "Greengrass Soybeans",
          "count": 12
        }
      ]
    }
  },
  "flygon": {
    "id": 330,
    "dex": 330,
    "name": "Flygon",
    "specialty": "Ingredients",
    "berry": "Figy",
    "base_freq_s": 2700,
    "base_ing_rate": 0.172,
    "base_skill_rate": 0.039,
    "base_inventory": 27,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Glossy Avocado",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Glossy Avocado",
          "count": 5
        },
        {
          "name": "Fiery Herb",
          "count": 6
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 12
        },
        {
          "name": "Glossy Avocado",
          "count": 7
        },
        {
          "name": "Fiery Herb",
          "count": 9
        }
      ]
    }
  },
  "swablu": {
    "id": 333,
    "dex": 333,
    "name": "Swablu",
    "specialty": "Berries",
    "berry": "Pamtre",
    "base_freq_s": 4200,
    "base_ing_rate": 0.177,
    "base_skill_rate": 0.032,
    "base_inventory": 12,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Greengrass Soybeans",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Fancy Apple",
          "count": 5
        }
      ]
    }
  },
  "altaria": {
    "id": 334,
    "dex": 334,
    "name": "Altaria",
    "specialty": "Berries",
    "berry": "Yache",
    "base_freq_s": 3500,
    "base_ing_rate": 0.258,
    "base_skill_rate": 0.061,
    "base_inventory": 19,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 3
        },
        {
          "name": "Fancy Egg",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 5
        },
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 4
        }
      ]
    }
  },
  "shuppet": {
    "id": 353,
    "dex": 353,
    "name": "Shuppet",
    "specialty": "Berries",
    "berry": "Bluk",
    "base_freq_s": 3900,
    "base_ing_rate": 0.171,
    "base_skill_rate": 0.026,
    "base_inventory": 11,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Tasty Mushroom",
          "count": 3
        }
      ]
    }
  },
  "banette": {
    "id": 354,
    "dex": 354,
    "name": "Banette",
    "specialty": "Berries",
    "berry": "Bluk",
    "base_freq_s": 2600,
    "base_ing_rate": 0.179,
    "base_skill_rate": 0.033,
    "base_inventory": 24,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Tasty Mushroom",
          "count": 3
        }
      ]
    }
  },
  "absol": {
    "id": 359,
    "dex": 359,
    "name": "Absol",
    "specialty": "Ingredients",
    "berry": "Wiki",
    "base_freq_s": 2950,
    "base_ing_rate": 0.178,
    "base_skill_rate": 0.038,
    "base_inventory": 21,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength M",
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 8
        },
        {
          "name": "Soothing Cacao",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 7
        },
        {
          "name": "Fancy Apple",
          "count": 12
        },
        {
          "name": "Soothing Cacao",
          "count": 7
        }
      ]
    }
  },
  "wynaut": {
    "id": 360,
    "dex": 360,
    "name": "Wynaut",
    "specialty": "Skills",
    "berry": "Mago",
    "base_freq_s": 5800,
    "base_ing_rate": 0.213,
    "base_skill_rate": 0.069,
    "base_inventory": 7,
    "sleep_type": "Slumbering",
    "pity_proc_count": 40,
    "main_skill": "Energizing Cheer S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Tasty Mushroom",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 3
        }
      ]
    }
  },
  "spheal": {
    "id": 363,
    "dex": 363,
    "name": "Spheal",
    "specialty": "Berries",
    "berry": "Rawst",
    "base_freq_s": 5600,
    "base_ing_rate": 0.224,
    "base_skill_rate": 0.023,
    "base_inventory": 9,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        }
      ]
    }
  },
  "spheal_holiday": {
    "id": "363-01",
    "dex": "363-01",
    "name": "Spheal (Holiday)",
    "species": "Spheal (Holiday)",
    "classification": "Special Costume Pokémon",
    "specialty": "Skills",
    "berry": "Rawst",
    "base_freq_s": 3300,
    "base_ing_rate": 0.214,
    "base_skill_rate": 0.05,
    "base_inventory": 20,
    "sleep_type": "Slumbering",
    "pity_proc_count": 44,
    "main_skill": "Tasty Chance S",
    "evolution_info": {
      "stage": 1,
      "max_stages": 1,
      "evolves_from": null,
      "evolves_to": [],
      "default_prior_evolutions": 0
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        }
      ]
    }
  },
  "sealeo": {
    "id": 364,
    "dex": 364,
    "name": "Sealeo",
    "specialty": "Berries",
    "berry": "Rawst",
    "base_freq_s": 4000,
    "base_ing_rate": 0.221,
    "base_skill_rate": 0.021,
    "base_inventory": 13,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        }
      ]
    }
  },
  "walrein": {
    "id": 365,
    "dex": 365,
    "name": "Walrein",
    "specialty": "Berries",
    "berry": "Rawst",
    "base_freq_s": 3000,
    "base_ing_rate": 0.223,
    "base_skill_rate": 0.022,
    "base_inventory": 28,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 4
        }
      ]
    }
  },
  "bagon": {
    "id": 371,
    "dex": 371,
    "name": "Bagon",
    "specialty": "Berries",
    "berry": "Yache",
    "base_freq_s": 5300,
    "base_ing_rate": 0.209,
    "base_skill_rate": 0.027,
    "base_inventory": 9,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Cooking Power-Up S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soft Potato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 4
        }
      ]
    }
  },
  "shelgon": {
    "id": 372,
    "dex": 372,
    "name": "Shelgon",
    "specialty": "Berries",
    "berry": "Yache",
    "base_freq_s": 3800,
    "base_ing_rate": 0.206,
    "base_skill_rate": 0.027,
    "base_inventory": 14,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Cooking Power-Up S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soft Potato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 4
        }
      ]
    }
  },
  "salamence": {
    "id": 373,
    "dex": 373,
    "name": "Salamence",
    "specialty": "Berries",
    "berry": "Yache",
    "base_freq_s": 2800,
    "base_ing_rate": 0.217,
    "base_skill_rate": 0.034,
    "base_inventory": 32,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Cooking Power-Up S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Soft Potato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        }
      ]
    }
  },
  "latias": {
    "id": 380,
    "dex": 380,
    "name": "Latias",
    "specialty": "Skills",
    "berry": "Yache",
    "base_freq_s": 2800,
    "base_ing_rate": 0.114,
    "base_skill_rate": 0.049,
    "base_inventory": 19,
    "sleep_type": "Dozing",
    "pity_proc_count": 51,
    "main_skill": "Heal Pulse (Energizing Cheer S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        },
        {
          "name": "Plump Pumpkin",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Plump Pumpkin",
          "count": 2
        },
        {
          "name": "Snoozy Tomato",
          "count": 4
        },
        {
          "name": "Tasty Mushroom",
          "count": 2
        }
      ]
    }
  },
  "latios": {
    "id": 381,
    "dex": 381,
    "name": "Latios",
    "specialty": "Skills",
    "berry": "Yache",
    "base_freq_s": 2800,
    "base_ing_rate": 0.198,
    "base_skill_rate": 0.03,
    "base_inventory": 19,
    "sleep_type": "Dozing",
    "pity_proc_count": 51,
    "main_skill": "Draco Meteor (Berry Burst)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 3
        },
        {
          "name": "Moomoo Milk",
          "count": 4
        }
      ]
    }
  },
  "turtwig": {
    "id": 387,
    "dex": 387,
    "name": "Turtwig",
    "specialty": "Skills",
    "berry": "Durin",
    "base_freq_s": 4500,
    "base_ing_rate": 0.132,
    "base_skill_rate": 0.041,
    "base_inventory": 12,
    "sleep_type": "Dozing",
    "pity_proc_count": 40,
    "main_skill": "Energy for Everyone S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Tasty Mushroom",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 5
        },
        {
          "name": "Warming Ginger",
          "count": 6
        }
      ]
    }
  },
  "grotle": {
    "id": 388,
    "dex": 388,
    "name": "Grotle",
    "specialty": "Skills",
    "berry": "Durin",
    "base_freq_s": 3700,
    "base_ing_rate": 0.15,
    "base_skill_rate": 0.046,
    "base_inventory": 14,
    "sleep_type": "Dozing",
    "pity_proc_count": 40,
    "main_skill": "Energy for Everyone S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Tasty Mushroom",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 5
        },
        {
          "name": "Warming Ginger",
          "count": 6
        }
      ]
    }
  },
  "torterra": {
    "id": 389,
    "dex": 389,
    "name": "Torterra",
    "specialty": "Skills",
    "berry": "Figy",
    "base_freq_s": 2900,
    "base_ing_rate": 0.156,
    "base_skill_rate": 0.048,
    "base_inventory": 27,
    "sleep_type": "Slumbering",
    "pity_proc_count": 49,
    "main_skill": "Energy for Everyone S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Tasty Mushroom",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 3
        },
        {
          "name": "Tasty Mushroom",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Warming Ginger",
          "count": 6
        },
        {
          "name": "Soft Potato",
          "count": 5
        },
        {
          "name": "Tasty Mushroom",
          "count": 4
        }
      ]
    }
  },
  "chimchar": {
    "id": 390,
    "dex": 390,
    "name": "Chimchar",
    "specialty": "Skills",
    "berry": "Leppa",
    "base_freq_s": 4100,
    "base_ing_rate": 0.114,
    "base_skill_rate": 0.033,
    "base_inventory": 10,
    "sleep_type": "Snoozing",
    "pity_proc_count": 40,
    "main_skill": "Berry Burst",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Rousing Coffee",
          "count": 3
        }
      ]
    }
  },
  "monferno": {
    "id": 391,
    "dex": 391,
    "name": "Monferno",
    "specialty": "Skills",
    "berry": "Cheri",
    "base_freq_s": 3100,
    "base_ing_rate": 0.114,
    "base_skill_rate": 0.033,
    "base_inventory": 14,
    "sleep_type": "Slumbering",
    "pity_proc_count": 46,
    "main_skill": "Berry Burst",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Rousing Coffee",
          "count": 3
        }
      ]
    }
  },
  "infernape": {
    "id": 392,
    "dex": 392,
    "name": "Infernape",
    "specialty": "Skills",
    "berry": "Cheri",
    "base_freq_s": 2400,
    "base_ing_rate": 0.106,
    "base_skill_rate": 0.033,
    "base_inventory": 28,
    "sleep_type": "Slumbering",
    "pity_proc_count": 60,
    "main_skill": "Berry Burst",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Warming Ginger",
          "count": 3
        },
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Rousing Coffee",
          "count": 3
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Fiery Herb",
          "count": 4
        }
      ]
    }
  },
  "piplup": {
    "id": 393,
    "dex": 393,
    "name": "Piplup",
    "specialty": "Berries",
    "berry": "Oran",
    "base_freq_s": 4500,
    "base_ing_rate": 0.159,
    "base_skill_rate": 0.026,
    "base_inventory": 11,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Extra Helpful S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Large Leek",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Large Leek",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 4
        }
      ]
    }
  },
  "prinplup": {
    "id": 394,
    "dex": 394,
    "name": "Prinplup",
    "specialty": "Berries",
    "berry": "Oran",
    "base_freq_s": 3700,
    "base_ing_rate": 0.163,
    "base_skill_rate": 0.035,
    "base_inventory": 15,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Extra Helpful S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Large Leek",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Large Leek",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 4
        }
      ]
    }
  },
  "empoleon": {
    "id": 395,
    "dex": 395,
    "name": "Empoleon",
    "specialty": "Berries",
    "berry": "Belue",
    "base_freq_s": 3200,
    "base_ing_rate": 0.168,
    "base_skill_rate": 0.038,
    "base_inventory": 28,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Extra Helpful S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 2
        },
        {
          "name": "Large Leek",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Large Leek",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 4
        }
      ]
    }
  },
  "shinx": {
    "id": 403,
    "dex": 403,
    "name": "Shinx",
    "specialty": "Ingredients",
    "berry": "Grepa",
    "base_freq_s": 4400,
    "base_ing_rate": 0.181,
    "base_skill_rate": 0.018,
    "base_inventory": 11,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Cooking Power-Up S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 5
        },
        {
          "name": "Pure Oil",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 7
        },
        {
          "name": "Pure Oil",
          "count": 7
        },
        {
          "name": "Rousing Coffee",
          "count": 5
        }
      ]
    }
  },
  "luxio": {
    "id": 404,
    "dex": 404,
    "name": "Luxio",
    "specialty": "Ingredients",
    "berry": "Grepa",
    "base_freq_s": 3200,
    "base_ing_rate": 0.182,
    "base_skill_rate": 0.018,
    "base_inventory": 16,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Cooking Power-Up S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 5
        },
        {
          "name": "Pure Oil",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 7
        },
        {
          "name": "Pure Oil",
          "count": 7
        },
        {
          "name": "Rousing Coffee",
          "count": 5
        }
      ]
    }
  },
  "luxray": {
    "id": 405,
    "dex": 405,
    "name": "Luxray",
    "specialty": "Ingredients",
    "berry": "Grepa",
    "base_freq_s": 2400,
    "base_ing_rate": 0.2,
    "base_skill_rate": 0.023,
    "base_inventory": 31,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Cooking Power-Up S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 7
        },
        {
          "name": "Rousing Coffee",
          "count": 5
        },
        {
          "name": "Snoozy Tomato",
          "count": 7
        }
      ]
    }
  },
  "drifloon": {
    "id": 425,
    "dex": 425,
    "name": "Drifloon",
    "specialty": "Skills",
    "berry": "Bluk",
    "base_freq_s": 4800,
    "base_ing_rate": 0.137,
    "base_skill_rate": 0.071,
    "base_inventory": 9,
    "sleep_type": "Dozing",
    "pity_proc_count": 40,
    "main_skill": "Stockpile (Charge Strength S)",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Corn",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Corn",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Corn",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 4
        }
      ]
    }
  },
  "drifblim": {
    "id": 426,
    "dex": 426,
    "name": "Drifblim",
    "specialty": "Skills",
    "berry": "Bluk",
    "base_freq_s": 2500,
    "base_ing_rate": 0.128,
    "base_skill_rate": 0.063,
    "base_inventory": 22,
    "sleep_type": "Dozing",
    "pity_proc_count": 57,
    "main_skill": "Stockpile (Charge Strength S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Corn",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 3
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 4
        }
      ]
    }
  },
  "mismagius": {
    "id": 429,
    "dex": 429,
    "name": "Mismagius",
    "specialty": "Skills",
    "berry": "Bluk",
    "base_freq_s": 2400,
    "base_ing_rate": 0.142,
    "base_skill_rate": 0.036,
    "base_inventory": 22,
    "sleep_type": "Dozing",
    "pity_proc_count": 60,
    "main_skill": "Mystical Fire (Cooking Advance S)",
    "evolution_info": {
      "stage": 2,
      "max_stages": 2,
      "evolves_from": "Misdreavus",
      "default_prior_evolutions": 1
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Soft Potato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 2
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Rousing Coffee",
          "count": 3
        },
        {
          "name": "Snoozy Tomato",
          "count": 4
        }
      ]
    }
  },
  "honchkrow": {
    "id": 430,
    "dex": 430,
    "name": "Honchkrow",
    "specialty": "Skills",
    "berry": "Wiki",
    "base_freq_s": 3200,
    "base_ing_rate": 0.143,
    "base_skill_rate": 0.067,
    "base_inventory": 23,
    "sleep_type": "Dozing",
    "pity_proc_count": 45,
    "main_skill": "Super Luck (Ingredient Draw S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Rousing Coffee",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 3
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 4
        },
        {
          "name": "Greengrass Soybeans",
          "count": 6
        },
        {
          "name": "Rousing Coffee",
          "count": 4
        }
      ]
    }
  },
  "bonsly": {
    "id": 438,
    "dex": 438,
    "name": "Bonsly",
    "specialty": "Skills",
    "berry": "Sitrus",
    "base_freq_s": 6300,
    "base_ing_rate": 0.189,
    "base_skill_rate": 0.061,
    "base_inventory": 8,
    "sleep_type": "Slumbering",
    "pity_proc_count": 40,
    "main_skill": "Charge Strength M",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        },
        {
          "name": "Greengrass Soybeans",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 4
        },
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Tasty Mushroom",
          "count": 2
        }
      ]
    }
  },
  "mime_jr": {
    "id": 439,
    "dex": 439,
    "name": "Mime Jr.",
    "specialty": "Ingredients",
    "berry": "Mago",
    "base_freq_s": 4300,
    "base_ing_rate": 0.201,
    "base_skill_rate": 0.032,
    "base_inventory": 10,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Mimic (Skill Copy)",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 5
        },
        {
          "name": "Soft Potato",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 7
        },
        {
          "name": "Soft Potato",
          "count": 6
        },
        {
          "name": "Large Leek",
          "count": 4
        }
      ]
    }
  },
  "happiny": {
    "id": 440,
    "dex": 440,
    "name": "Happiny",
    "specialty": "Ingredients",
    "berry": "Persim",
    "base_freq_s": 5400,
    "base_ing_rate": 0.21,
    "base_skill_rate": 0.013,
    "base_inventory": 7,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Energy for Everyone S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 5
        },
        {
          "name": "Soft Potato",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 7
        },
        {
          "name": "Soft Potato",
          "count": 7
        },
        {
          "name": "Honey",
          "count": 8
        }
      ]
    }
  },
  "spiritomb": {
    "id": 442,
    "dex": 442,
    "name": "Spiritomb",
    "specialty": "Ingredients",
    "berry": "Wiki",
    "base_freq_s": 3500,
    "base_ing_rate": 0.198,
    "base_skill_rate": 0.036,
    "base_inventory": 27,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Extra Helpful S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Plump Pumpkin",
          "count": 3
        },
        {
          "name": "Tasty Mushroom",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Large Leek",
          "count": 6
        },
        {
          "name": "Plump Pumpkin",
          "count": 5
        },
        {
          "name": "Tasty Mushroom",
          "count": 7
        }
      ]
    }
  },
  "riolu": {
    "id": 447,
    "dex": 447,
    "name": "Riolu",
    "specialty": "Skills",
    "berry": "Cheri",
    "base_freq_s": 4200,
    "base_ing_rate": 0.126,
    "base_skill_rate": 0.038,
    "base_inventory": 9,
    "sleep_type": "Slumbering",
    "pity_proc_count": 40,
    "main_skill": "Dream Shard Magnet S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Soft Potato",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 4
        }
      ]
    }
  },
  "riolu_holiday": {
    "id": 447,
    "dex": "447-holiday",
    "name": "Riolu (Holiday)",
    "species": "Riolu (Holiday)",
    "classification": "Special Costume Pokémon",
    "specialty": "Skills",
    "berry": "Cheri",
    "base_freq_s": 2900,
    "base_ing_rate": 0.258,
    "base_skill_rate": 0.045,
    "base_inventory": 18,
    "sleep_type": "Slumbering",
    "pity_proc_count": 50,
    "main_skill": "Skillful Help S",
    "evo_stage": 1,
    "stage_to_final": 0,
    "evolution_info": {
      "stage": 1,
      "max_stages": 1,
      "evolves_from": null,
      "evolves_to": [],
      "default_prior_evolutions": 0
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Snackable Nuts",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Snackable Nuts",
          "count": 2
        },
        {
          "name": "Soft Potato",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Snackable Nuts",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 3
        },
        {
          "name": "Fancy Egg",
          "count": 4
        }
      ]
    }
  },
  "lucario": {
    "id": 448,
    "dex": 448,
    "name": "Lucario",
    "specialty": "Skills",
    "berry": "Cheri",
    "base_freq_s": 2600,
    "base_ing_rate": 0.15,
    "base_skill_rate": 0.051,
    "base_inventory": 19,
    "sleep_type": "Slumbering",
    "pity_proc_count": 55,
    "main_skill": "Aura Sphere (Dream Shard Magnet S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 2
        },
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 4
        }
      ]
    }
  },
  "croagunk": {
    "id": 453,
    "dex": 453,
    "name": "Croagunk",
    "specialty": "Ingredients",
    "berry": "Chesto",
    "base_freq_s": 5600,
    "base_ing_rate": 0.228,
    "base_skill_rate": 0.042,
    "base_inventory": 10,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 7
        },
        {
          "name": "Bean Sausage",
          "count": 8
        }
      ]
    }
  },
  "toxicroak": {
    "id": 454,
    "dex": 454,
    "name": "Toxicroak",
    "specialty": "Ingredients",
    "berry": "Chesto",
    "base_freq_s": 3400,
    "base_ing_rate": 0.229,
    "base_skill_rate": 0.043,
    "base_inventory": 19,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 7
        },
        {
          "name": "Bean Sausage",
          "count": 8
        }
      ]
    }
  },
  "snover": {
    "id": 459,
    "dex": 459,
    "name": "Snover",
    "specialty": "Ingredients",
    "berry": "Rawst",
    "base_freq_s": 5600,
    "base_ing_rate": 0.251,
    "base_skill_rate": 0.044,
    "base_inventory": 10,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 5
        },
        {
          "name": "Fancy Egg",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 7
        },
        {
          "name": "Fancy Egg",
          "count": 7
        },
        {
          "name": "Tasty Mushroom",
          "count": 5
        }
      ]
    }
  },
  "abomasnow": {
    "id": 460,
    "dex": 460,
    "name": "Abomasnow",
    "specialty": "Ingredients",
    "berry": "Rawst",
    "base_freq_s": 3000,
    "base_ing_rate": 0.25,
    "base_skill_rate": 0.044,
    "base_inventory": 26,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Egg",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 5
        },
        {
          "name": "Fancy Egg",
          "count": 7
        },
        {
          "name": "Snoozy Tomato",
          "count": 7
        }
      ]
    }
  },
  "weavile": {
    "id": 461,
    "dex": 461,
    "name": "Weavile",
    "specialty": "Berries",
    "berry": "Wiki",
    "base_freq_s": 2700,
    "base_ing_rate": 0.251,
    "base_skill_rate": 0.018,
    "base_inventory": 26,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Tasty Chance S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Fancy Egg",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 3
        },
        {
          "name": "Greengrass Soybeans",
          "count": 4
        }
      ]
    }
  },
  "magnezone": {
    "id": 462,
    "dex": 462,
    "name": "Magnezone",
    "specialty": "Skills",
    "berry": "Belue",
    "base_freq_s": 3100,
    "base_ing_rate": 0.179,
    "base_skill_rate": 0.062,
    "base_inventory": 23,
    "sleep_type": "Slumbering",
    "pity_proc_count": 46,
    "main_skill": "Cooking Power-Up S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 2
        },
        {
          "name": "Fiery Herb",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Fiery Herb",
          "count": 3
        }
      ]
    }
  },
  "togekiss": {
    "id": 468,
    "dex": 468,
    "name": "Togekiss",
    "specialty": "Skills",
    "berry": "Pecha",
    "base_freq_s": 2600,
    "base_ing_rate": 0.158,
    "base_skill_rate": 0.053,
    "base_inventory": 26,
    "sleep_type": "Snoozing",
    "pity_proc_count": 55,
    "main_skill": "Metronome",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Egg",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Warming Ginger",
          "count": 2
        },
        {
          "name": "Fancy Egg",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 3
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Fancy Egg",
          "count": 4
        }
      ]
    }
  },
  "leafeon": {
    "id": 470,
    "dex": 470,
    "name": "Leafeon",
    "specialty": "Skills",
    "berry": "Durin",
    "base_freq_s": 3000,
    "base_ing_rate": 0.205,
    "base_skill_rate": 0.069,
    "base_inventory": 18,
    "sleep_type": "Dozing",
    "pity_proc_count": 48,
    "main_skill": "Energizing Cheer S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 1
        },
        {
          "name": "Moomoo Milk",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        },
        {
          "name": "Moomoo Milk",
          "count": 4
        }
      ]
    }
  },
  "glaceon": {
    "id": 471,
    "dex": 471,
    "name": "Glaceon",
    "specialty": "Skills",
    "berry": "Rawst",
    "base_freq_s": 3200,
    "base_ing_rate": 0.219,
    "base_skill_rate": 0.063,
    "base_inventory": 17,
    "sleep_type": "Slumbering",
    "pity_proc_count": 45,
    "main_skill": "Cooking Power-Up S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 1
        },
        {
          "name": "Moomoo Milk",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        },
        {
          "name": "Moomoo Milk",
          "count": 4
        }
      ]
    }
  },
  "gallade": {
    "id": 475,
    "dex": 475,
    "name": "Gallade",
    "specialty": "Skills",
    "berry": "Cheri",
    "base_freq_s": 2400,
    "base_ing_rate": 0.147,
    "base_skill_rate": 0.054,
    "base_inventory": 29,
    "sleep_type": "Slumbering",
    "pity_proc_count": 60,
    "main_skill": "Extra Helpful S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ]
    }
  },
  "cresselia": {
    "id": 488,
    "dex": 488,
    "name": "Cresselia",
    "specialty": "Skills",
    "berry": "Mago",
    "base_freq_s": 2300,
    "base_ing_rate": 0.239,
    "base_skill_rate": 0.041,
    "base_inventory": 22,
    "sleep_type": "Snoozing",
    "pity_proc_count": 62,
    "main_skill": "Lunar Blessing (Energy for Everyone S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Warming Ginger",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Warming Ginger",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Snoozy Tomato",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 3
        }
      ]
    }
  },
  "darkrai": {
    "id": 491,
    "dex": 491,
    "name": "Darkrai",
    "classification": "Special Pokémon",
    "specialty": "All",
    "berry": "Wiki",
    "berry_count": 2,
    "base_freq_s": 2900,
    "base_ing_rate": 0.192,
    "base_skill_rate": 0.023,
    "base_inventory": 28,
    "sleep_type": "Dozing",
    "pity_proc_count": 49,
    "main_skill": "Bad Dreams (Charge Strength M)",
    "evolution_info": {
      "stage": 1,
      "max_stages": 1,
      "prior_evolutions": 0,
      "default_prior_evolutions": 0,
      "evolves_from": null,
      "evolves_to": []
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 2
        },
        {
          "name": "Greengrass Soybeans",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 5
        },
        {
          "name": "Fiery Herb",
          "count": 3
        },
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 4
        },
        {
          "name": "Greengrass Soybeans",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 3
        },
        {
          "name": "Rousing Coffee",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 7
        },
        {
          "name": "Fiery Herb",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 6
        },
        {
          "name": "Moomoo Milk",
          "count": 6
        },
        {
          "name": "Honey",
          "count": 6
        },
        {
          "name": "Greengrass Soybeans",
          "count": 6
        },
        {
          "name": "Greengrass Corn",
          "count": 4
        },
        {
          "name": "Rousing Coffee",
          "count": 4
        }
      ]
    }
  },
  "munna": {
    "id": 517,
    "dex": 517,
    "name": "Munna",
    "specialty": "Berries",
    "berry": "Mago",
    "base_freq_s": 5700,
    "base_ing_rate": 0.197,
    "base_skill_rate": 0.043,
    "base_inventory": 12,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Dream Shard Magnet S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 3
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ]
    }
  },
  "musharna": {
    "id": 518,
    "dex": 518,
    "name": "Musharna",
    "specialty": "Berries",
    "berry": "Mago",
    "base_freq_s": 2800,
    "base_ing_rate": 0.188,
    "base_skill_rate": 0.041,
    "base_inventory": 29,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Dream Shard Magnet S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        },
        {
          "name": "Honey",
          "count": 3
        }
      ]
    }
  },
  "cottonee": {
    "id": 546,
    "dex": 546,
    "name": "Cottonee",
    "specialty": "Ingredients",
    "berry": "Pecha",
    "base_freq_s": 4600,
    "base_ing_rate": 0.2,
    "base_skill_rate": 0.035,
    "base_inventory": 10,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snackable Nuts",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Snackable Nuts",
          "count": 5
        },
        {
          "name": "Glossy Avocado",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Snackable Nuts",
          "count": 7
        },
        {
          "name": "Glossy Avocado",
          "count": 5
        },
        {
          "name": "Snoozy Tomato",
          "count": 7
        }
      ]
    }
  },
  "whimsicott": {
    "id": 547,
    "dex": 547,
    "name": "Whimsicott",
    "specialty": "Ingredients",
    "berry": "Pecha",
    "base_freq_s": 2400,
    "base_ing_rate": 0.199,
    "base_skill_rate": 0.038,
    "base_inventory": 22,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snackable Nuts",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Snackable Nuts",
          "count": 5
        },
        {
          "name": "Glossy Avocado",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Snackable Nuts",
          "count": 7
        },
        {
          "name": "Glossy Avocado",
          "count": 5
        },
        {
          "name": "Snoozy Tomato",
          "count": 7
        }
      ]
    }
  },
  "dwebble": {
    "id": 557,
    "dex": 557,
    "name": "Dwebble",
    "specialty": "Skills",
    "berry": "Lum",
    "base_freq_s": 4300,
    "base_ing_rate": 0.175,
    "base_skill_rate": 0.054,
    "base_inventory": 8,
    "sleep_type": "Dozing",
    "pity_proc_count": 40,
    "main_skill": "Ingredient Draw S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Glossy Avocado",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Glossy Avocado",
          "count": 2
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Glossy Avocado",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 5
        },
        {
          "name": "Pure Oil",
          "count": 5
        }
      ]
    }
  },
  "crustle": {
    "id": 558,
    "dex": 558,
    "name": "Crustle",
    "specialty": "Skills",
    "berry": "Lum",
    "base_freq_s": 3200,
    "base_ing_rate": 0.239,
    "base_skill_rate": 0.064,
    "base_inventory": 22,
    "sleep_type": "Dozing",
    "pity_proc_count": 45,
    "main_skill": "Ingredient Draw S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Glossy Avocado",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Glossy Avocado",
          "count": 2
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 5
        },
        {
          "name": "Glossy Avocado",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 5
        }
      ]
    }
  },
  "foongus": {
    "id": 590,
    "dex": 590,
    "name": "Foongus",
    "specialty": "Ingredients",
    "berry": "Chesto",
    "base_freq_s": 5700,
    "base_ing_rate": 0.174,
    "base_skill_rate": 0.035,
    "base_inventory": 12,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Tasty Mushroom",
          "count": 5
        },
        {
          "name": "Fancy Egg",
          "count": 7
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 7
        },
        {
          "name": "Fancy Egg",
          "count": 10
        },
        {
          "name": "Snoozy Tomato",
          "count": 11
        }
      ]
    }
  },
  "amoonguss": {
    "id": 591,
    "dex": 591,
    "name": "Amoonguss",
    "specialty": "Ingredients",
    "berry": "Chesto",
    "base_freq_s": 3500,
    "base_ing_rate": 0.204,
    "base_skill_rate": 0.047,
    "base_inventory": 19,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Tasty Mushroom",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Tasty Mushroom",
          "count": 5
        },
        {
          "name": "Fancy Egg",
          "count": 7
        }
      ],
      "lvl60": [
        {
          "name": "Tasty Mushroom",
          "count": 7
        },
        {
          "name": "Fancy Egg",
          "count": 10
        },
        {
          "name": "Snoozy Tomato",
          "count": 11
        }
      ]
    }
  },
  "rufflet": {
    "id": 627,
    "dex": 627,
    "name": "Rufflet",
    "specialty": "Skills",
    "berry": "Pamtre",
    "base_freq_s": 3800,
    "base_ing_rate": 0.125,
    "base_skill_rate": 0.031,
    "base_inventory": 10,
    "sleep_type": "Slumbering",
    "pity_proc_count": 40,
    "main_skill": "Berry Burst",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 3
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ]
    }
  },
  "braviary": {
    "id": 628,
    "dex": 628,
    "name": "Braviary",
    "specialty": "Skills",
    "berry": "Pamtre",
    "base_freq_s": 2400,
    "base_ing_rate": 0.121,
    "base_skill_rate": 0.035,
    "base_inventory": 23,
    "sleep_type": "Slumbering",
    "pity_proc_count": 60,
    "main_skill": "Berry Burst",
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Greengrass Corn",
          "count": 3
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ]
    }
  },
  "tyrunt": {
    "id": 696,
    "dex": 696,
    "name": "Tyrunt",
    "specialty": "Berries",
    "berry": "Sitrus",
    "base_freq_s": 5200,
    "base_ing_rate": 0.203,
    "base_skill_rate": 0.024,
    "base_inventory": 11,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Cooking Power-Up S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Fancy Apple",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ]
    }
  },
  "tyrantrum": {
    "id": 697,
    "dex": 697,
    "name": "Tyrantrum",
    "specialty": "Berries",
    "berry": "Sitrus",
    "base_freq_s": 2800,
    "base_ing_rate": 0.178,
    "base_skill_rate": 0.029,
    "base_inventory": 28,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Cooking Power-Up S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Bean Sausage",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Bean Sausage",
          "count": 2
        },
        {
          "name": "Fancy Apple",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 4
        },
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ]
    }
  },
  "sylveon": {
    "id": 700,
    "dex": 700,
    "name": "Sylveon",
    "specialty": "Skills",
    "berry": "Pecha",
    "base_freq_s": 2600,
    "base_ing_rate": 0.178,
    "base_skill_rate": 0.04,
    "base_inventory": 20,
    "sleep_type": "Snoozing",
    "pity_proc_count": 55,
    "main_skill": "Energy for Everyone S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ]
    }
  },
  "hawlucha": {
    "id": 701,
    "dex": 701,
    "name": "Hawlucha",
    "specialty": "Skills",
    "berry": "Pamtre",
    "base_freq_s": 2400,
    "base_ing_rate": 0.192,
    "base_skill_rate": 0.052,
    "base_inventory": 21,
    "sleep_type": "Slumbering",
    "pity_proc_count": 60,
    "main_skill": "Ingredient Draw S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fiery Herb",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fiery Herb",
          "count": 2
        },
        {
          "name": "Warming Ginger",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Fiery Herb",
          "count": 4
        },
        {
          "name": "Warming Ginger",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 5
        }
      ]
    }
  },
  "dedenne": {
    "id": 702,
    "dex": 702,
    "name": "Dedenne",
    "specialty": "Skills",
    "berry": "Grepa",
    "base_freq_s": 2500,
    "base_ing_rate": 0.177,
    "base_skill_rate": 0.045,
    "base_inventory": 19,
    "sleep_type": "Snoozing",
    "pity_proc_count": 57,
    "main_skill": "Tasty Chance S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 1
        },
        {
          "name": "Fancy Apple",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Greengrass Corn",
          "count": 2
        },
        {
          "name": "Fancy Apple",
          "count": 4
        }
      ]
    }
  },
  "pumpkaboo": {
    "id": 710,
    "dex": 710,
    "name": "Pumpkaboo (Medium)",
    "specialty": "Ingredients",
    "berry": "Bluk",
    "base_freq_s": 5400,
    "base_ing_rate": 0.12,
    "base_skill_rate": 0.049,
    "base_inventory": 11,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Plump Pumpkin",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Plump Pumpkin",
          "count": 5
        },
        {
          "name": "Greengrass Soybeans",
          "count": 11
        }
      ],
      "lvl60": [
        {
          "name": "Plump Pumpkin",
          "count": 7
        },
        {
          "name": "Greengrass Soybeans",
          "count": 18
        },
        {
          "name": "Soft Potato",
          "count": 15
        }
      ]
    }
  },
  "pumpkaboo_jumbo": {
    "id": "710-pumpkaboojumbovariety",
    "dex": "710-pumpkaboojumbovariety",
    "name": "Pumpkaboo (Jumbo)",
    "specialty": "Ingredients",
    "berry": "Bluk",
    "base_freq_s": 5600,
    "base_ing_rate": 0.12,
    "base_skill_rate": 0.049,
    "base_inventory": 21,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Plump Pumpkin",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Plump Pumpkin",
          "count": 5
        },
        {
          "name": "Greengrass Soybeans",
          "count": 11
        }
      ],
      "lvl60": [
        {
          "name": "Plump Pumpkin",
          "count": 7
        },
        {
          "name": "Greengrass Soybeans",
          "count": 18
        },
        {
          "name": "Soft Potato",
          "count": 15
        }
      ]
    }
  },
  "pumpkaboo_large": {
    "id": "710-pumpkaboolargevariety",
    "dex": "710-pumpkaboolargevariety",
    "name": "Pumpkaboo (Large)",
    "specialty": "Ingredients",
    "berry": "Bluk",
    "base_freq_s": 5500,
    "base_ing_rate": 0.12,
    "base_skill_rate": 0.049,
    "base_inventory": 15,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Plump Pumpkin",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Plump Pumpkin",
          "count": 5
        },
        {
          "name": "Greengrass Soybeans",
          "count": 11
        }
      ],
      "lvl60": [
        {
          "name": "Plump Pumpkin",
          "count": 7
        },
        {
          "name": "Greengrass Soybeans",
          "count": 18
        },
        {
          "name": "Soft Potato",
          "count": 15
        }
      ]
    }
  },
  "pumpkaboo_small": {
    "id": "710-pumpkaboosmallvariety",
    "dex": "710-pumpkaboosmallvariety",
    "name": "Pumpkaboo (Small)",
    "specialty": "Ingredients",
    "berry": "Bluk",
    "base_freq_s": 5300,
    "base_ing_rate": 0.12,
    "base_skill_rate": 0.049,
    "base_inventory": 7,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Plump Pumpkin",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Plump Pumpkin",
          "count": 5
        },
        {
          "name": "Greengrass Soybeans",
          "count": 11
        }
      ],
      "lvl60": [
        {
          "name": "Plump Pumpkin",
          "count": 7
        },
        {
          "name": "Greengrass Soybeans",
          "count": 18
        },
        {
          "name": "Soft Potato",
          "count": 15
        }
      ]
    }
  },
  "gourgeist": {
    "id": 711,
    "dex": 711,
    "name": "Gourgeist (Medium)",
    "specialty": "Ingredients",
    "berry": "Bluk",
    "base_freq_s": 3200,
    "base_ing_rate": 0.13,
    "base_skill_rate": 0.049,
    "base_inventory": 19,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Plump Pumpkin",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 11
        },
        {
          "name": "Plump Pumpkin",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 15
        },
        {
          "name": "Greengrass Soybeans",
          "count": 18
        },
        {
          "name": "Plump Pumpkin",
          "count": 7
        }
      ]
    }
  },
  "gourgeist_jumbo": {
    "id": "711-gourgeistjumbovariety",
    "dex": "711-gourgeistjumbovariety",
    "name": "Gourgeist (Jumbo)",
    "specialty": "Ingredients",
    "berry": "Bluk",
    "base_freq_s": 3400,
    "base_ing_rate": 0.13,
    "base_skill_rate": 0.049,
    "base_inventory": 25,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 2,
    "stage_to_final": 0,
    "ingredients": {
      "lvl1": [
        {
          "name": "Plump Pumpkin",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Plump Pumpkin",
          "count": 5
        },
        {
          "name": "Greengrass Soybeans",
          "count": 11
        }
      ],
      "lvl60": [
        {
          "name": "Plump Pumpkin",
          "count": 7
        },
        {
          "name": "Greengrass Soybeans",
          "count": 18
        },
        {
          "name": "Soft Potato",
          "count": 15
        }
      ]
    }
  },
  "gourgeist_large": {
    "id": "711-gourgeistlargevariety",
    "dex": "711-gourgeistlargevariety",
    "name": "Gourgeist (Large)",
    "specialty": "Ingredients",
    "berry": "Bluk",
    "base_freq_s": 3300,
    "base_ing_rate": 0.13,
    "base_skill_rate": 0.049,
    "base_inventory": 19,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 2,
    "stage_to_final": 0,
    "ingredients": {
      "lvl1": [
        {
          "name": "Plump Pumpkin",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Plump Pumpkin",
          "count": 5
        },
        {
          "name": "Greengrass Soybeans",
          "count": 11
        }
      ],
      "lvl60": [
        {
          "name": "Plump Pumpkin",
          "count": 7
        },
        {
          "name": "Greengrass Soybeans",
          "count": 18
        },
        {
          "name": "Soft Potato",
          "count": 15
        }
      ]
    }
  },
  "gourgeist_small": {
    "id": "711-gourgeistsmallvariety",
    "dex": "711-gourgeistsmallvariety",
    "name": "Gourgeist (Small)",
    "specialty": "Ingredients",
    "berry": "Bluk",
    "base_freq_s": 3100,
    "base_ing_rate": 0.13,
    "base_skill_rate": 0.049,
    "base_inventory": 10,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 2,
    "stage_to_final": 0,
    "ingredients": {
      "lvl1": [
        {
          "name": "Plump Pumpkin",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Plump Pumpkin",
          "count": 5
        },
        {
          "name": "Greengrass Soybeans",
          "count": 11
        }
      ],
      "lvl60": [
        {
          "name": "Plump Pumpkin",
          "count": 7
        },
        {
          "name": "Greengrass Soybeans",
          "count": 18
        },
        {
          "name": "Soft Potato",
          "count": 15
        }
      ]
    }
  },
  "noibat": {
    "id": 714,
    "dex": 714,
    "name": "Noibat",
    "specialty": "Skills",
    "berry": "Yache",
    "base_freq_s": 5100,
    "base_ing_rate": 0.198,
    "base_skill_rate": 0.048,
    "base_inventory": 7,
    "sleep_type": "Dozing",
    "pity_proc_count": 40,
    "main_skill": "Charge Strength M",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Large Leek",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Large Leek",
          "count": 2
        },
        {
          "name": "Bean Sausage",
          "count": 3
        }
      ]
    }
  },
  "noivern": {
    "id": 715,
    "dex": 715,
    "name": "Noivern",
    "specialty": "Skills",
    "berry": "Yache",
    "base_freq_s": 2700,
    "base_ing_rate": 0.195,
    "base_skill_rate": 0.048,
    "base_inventory": 23,
    "sleep_type": "Dozing",
    "pity_proc_count": 53,
    "main_skill": "Charge Strength M",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Large Leek",
          "count": 1
        },
        {
          "name": "Fancy Apple",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 3
        },
        {
          "name": "Large Leek",
          "count": 2
        },
        {
          "name": "Fancy Apple",
          "count": 4
        }
      ]
    }
  },
  "grubbin": {
    "id": 736,
    "dex": 736,
    "name": "Grubbin",
    "specialty": "Ingredients",
    "berry": "Lum",
    "base_freq_s": 4600,
    "base_ing_rate": 0.155,
    "base_skill_rate": 0.029,
    "base_inventory": 11,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Rousing Coffee",
          "count": 5
        },
        {
          "name": "Tasty Mushroom",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Rousing Coffee",
          "count": 7
        },
        {
          "name": "Tasty Mushroom",
          "count": 7
        },
        {
          "name": "Honey",
          "count": 11
        }
      ]
    }
  },
  "charjabug": {
    "id": 737,
    "dex": 737,
    "name": "Charjabug",
    "specialty": "Ingredients",
    "berry": "Lum",
    "base_freq_s": 3300,
    "base_ing_rate": 0.154,
    "base_skill_rate": 0.028,
    "base_inventory": 15,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Rousing Coffee",
          "count": 5
        },
        {
          "name": "Tasty Mushroom",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Rousing Coffee",
          "count": 7
        },
        {
          "name": "Tasty Mushroom",
          "count": 7
        },
        {
          "name": "Honey",
          "count": 11
        }
      ]
    }
  },
  "vikavolt": {
    "id": 738,
    "dex": 738,
    "name": "Vikavolt",
    "specialty": "Ingredients",
    "berry": "Lum",
    "base_freq_s": 2800,
    "base_ing_rate": 0.194,
    "base_skill_rate": 0.051,
    "base_inventory": 29,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Rousing Coffee",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Rousing Coffee",
          "count": 5
        },
        {
          "name": "Tasty Mushroom",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Honey",
          "count": 11
        },
        {
          "name": "Rousing Coffee",
          "count": 7
        },
        {
          "name": "Tasty Mushroom",
          "count": 7
        }
      ]
    }
  },
  "cutiefly": {
    "id": 742,
    "dex": 742,
    "name": "Cutiefly",
    "specialty": "Ingredients",
    "berry": "Pecha",
    "base_freq_s": 4500,
    "base_ing_rate": 0.199,
    "base_skill_rate": 0.019,
    "base_inventory": 9,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Draw S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Honey",
          "count": 5
        },
        {
          "name": "Pure Oil",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Honey",
          "count": 7
        },
        {
          "name": "Pure Oil",
          "count": 6
        },
        {
          "name": "Greengrass Corn",
          "count": 5
        }
      ]
    }
  },
  "ribombee": {
    "id": 743,
    "dex": 743,
    "name": "Ribombee",
    "specialty": "Ingredients",
    "berry": "Pecha",
    "base_freq_s": 2300,
    "base_ing_rate": 0.194,
    "base_skill_rate": 0.025,
    "base_inventory": 24,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Ingredient Draw S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Honey",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 4
        },
        {
          "name": "Honey",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Pure Oil",
          "count": 6
        },
        {
          "name": "Greengrass Corn",
          "count": 5
        },
        {
          "name": "Honey",
          "count": 7
        }
      ]
    }
  },
  "stufful": {
    "id": 759,
    "dex": 759,
    "name": "Stufful",
    "specialty": "Ingredients",
    "berry": "Cheri",
    "base_freq_s": 4100,
    "base_ing_rate": 0.225,
    "base_skill_rate": 0.011,
    "base_inventory": 13,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Corn",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Corn",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 6
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Corn",
          "count": 7
        },
        {
          "name": "Bean Sausage",
          "count": 10
        },
        {
          "name": "Fancy Egg",
          "count": 9
        }
      ]
    }
  },
  "bewear": {
    "id": 760,
    "dex": 760,
    "name": "Bewear",
    "specialty": "Ingredients",
    "berry": "Cheri",
    "base_freq_s": 2800,
    "base_ing_rate": 0.229,
    "base_skill_rate": 0.013,
    "base_inventory": 25,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Corn",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Corn",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 6
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Corn",
          "count": 7
        },
        {
          "name": "Fancy Egg",
          "count": 9
        },
        {
          "name": "Bean Sausage",
          "count": 10
        }
      ]
    }
  },
  "comfey": {
    "id": 764,
    "dex": 764,
    "name": "Comfey",
    "specialty": "Ingredients",
    "berry": "Pecha",
    "base_freq_s": 2500,
    "base_ing_rate": 0.167,
    "base_skill_rate": 0.035,
    "base_inventory": 20,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Energizing Cheer S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Corn",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Warming Ginger",
          "count": 6
        },
        {
          "name": "Greengrass Corn",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Warming Ginger",
          "count": 9
        },
        {
          "name": "Greengrass Corn",
          "count": 7
        },
        {
          "name": "Soothing Cacao",
          "count": 7
        }
      ]
    }
  },
  "togedemaru": {
    "id": 777,
    "dex": 777,
    "name": "Togedemaru",
    "specialty": "Skills",
    "berry": "Belue",
    "base_freq_s": 2700,
    "base_ing_rate": 0.169,
    "base_skill_rate": 0.055,
    "base_inventory": 18,
    "sleep_type": "Slumbering",
    "pity_proc_count": 53,
    "main_skill": "Nuzzle (Energizing Cheer S)",
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Glossy Avocado",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Glossy Avocado",
          "count": 2
        }
      ]
    }
  },
  "mimikyu": {
    "id": 778,
    "dex": 778,
    "name": "Mimikyu",
    "specialty": "Skills",
    "berry": "Bluk",
    "base_freq_s": 2500,
    "base_ing_rate": 0.153,
    "base_skill_rate": 0.035,
    "base_inventory": 19,
    "sleep_type": "Dozing",
    "pity_proc_count": 57,
    "main_skill": "Disguise (Berry Burst)",
    "evolution_info": {
      "stage": 1,
      "max_stages": 1,
      "evolves_from": null,
      "evolves_to": [],
      "default_prior_evolutions": 0
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 2
        },
        {
          "name": "Rousing Coffee",
          "count": 1
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Rousing Coffee",
          "count": 2
        },
        {
          "name": "Tasty Mushroom",
          "count": 2
        }
      ]
    }
  },
  "drampa": {
    "id": 780,
    "dex": 780,
    "name": "Drampa",
    "specialty": "Ingredients",
    "berry": "Yache",
    "base_freq_s": 3500,
    "base_ing_rate": 0.294,
    "base_skill_rate": 0.046,
    "base_inventory": 25,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Tasty Chance S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Glossy Avocado",
          "count": 3
        },
        {
          "name": "Greengrass Soybeans",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 7
        },
        {
          "name": "Glossy Avocado",
          "count": 4
        },
        {
          "name": "Bean Sausage",
          "count": 7
        }
      ]
    }
  },
  "cramorant": {
    "id": 845,
    "dex": 845,
    "name": "Cramorant",
    "specialty": "Ingredients",
    "berry": "Pamtre",
    "base_freq_s": 2700,
    "base_ing_rate": 0.165,
    "base_skill_rate": 0.039,
    "base_inventory": 19,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Tasty Chance S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Pure Oil",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Pure Oil",
          "count": 5
        },
        {
          "name": "Soft Potato",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 8
        },
        {
          "name": "Pure Oil",
          "count": 7
        },
        {
          "name": "Soft Potato",
          "count": 7
        }
      ]
    }
  },
  "toxel": {
    "id": 848,
    "dex": 848,
    "name": "Toxel",
    "specialty": "Skills",
    "berry": "Chesto",
    "base_freq_s": 5600,
    "base_ing_rate": 0.209,
    "base_skill_rate": 0.048,
    "base_inventory": 6,
    "sleep_type": "Slumbering",
    "pity_proc_count": 40,
    "main_skill": "Ingredient Magnet S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Fancy Apple",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ]
    }
  },
  "toxtricity_amped": {
    "id": "849-01",
    "dex": "849-01",
    "name": "Toxtricity (Amped)",
    "species": "Toxtricity (Amped Form)",
    "specialty": "Skills",
    "berry": "Chesto",
    "base_freq_s": 3100,
    "base_ing_rate": 0.239,
    "base_skill_rate": 0.064,
    "base_inventory": 23,
    "sleep_type": "Dozing",
    "pity_proc_count": 46,
    "main_skill": "Plus (Ingredient Magnet S)",
    "evolution_info": {
      "stage": 2,
      "max_stages": 2,
      "evolves_from": "Toxel",
      "evolves_to": [],
      "default_prior_evolutions": 1
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Fancy Apple",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ]
    }
  },
  "toxtricity_low_key": {
    "id": "849-02",
    "dex": "849-02",
    "name": "Toxtricity (Low Key)",
    "species": "Toxtricity (Low Key Form)",
    "specialty": "Skills",
    "berry": "Chesto",
    "base_freq_s": 3100,
    "base_ing_rate": 0.239,
    "base_skill_rate": 0.064,
    "base_inventory": 23,
    "sleep_type": "Dozing",
    "pity_proc_count": 46,
    "main_skill": "Minus (Cooking Power-Up S)",
    "evolution_info": {
      "stage": 2,
      "max_stages": 2,
      "evolves_from": "Toxel",
      "evolves_to": [],
      "default_prior_evolutions": 1
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Moomoo Milk",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 2
        },
        {
          "name": "Fancy Apple",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Moomoo Milk",
          "count": 4
        },
        {
          "name": "Fancy Apple",
          "count": 4
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ]
    }
  },
  "sprigatito": {
    "id": 906,
    "dex": 906,
    "name": "Sprigatito",
    "specialty": "Ingredients",
    "berry": "Durin",
    "base_freq_s": 4600,
    "base_ing_rate": 0.208,
    "base_skill_rate": 0.023,
    "base_inventory": 10,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Cooking Power-Up S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soft Potato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 5
        },
        {
          "name": "Moomoo Milk",
          "count": 6
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 7
        },
        {
          "name": "Moomoo Milk",
          "count": 9
        },
        {
          "name": "Warming Ginger",
          "count": 8
        }
      ]
    }
  },
  "floragato": {
    "id": 907,
    "dex": 907,
    "name": "Floragato",
    "specialty": "Ingredients",
    "berry": "Durin",
    "base_freq_s": 3500,
    "base_ing_rate": 0.209,
    "base_skill_rate": 0.023,
    "base_inventory": 14,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Cooking Power-Up S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soft Potato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 5
        },
        {
          "name": "Moomoo Milk",
          "count": 6
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 7
        },
        {
          "name": "Moomoo Milk",
          "count": 9
        },
        {
          "name": "Warming Ginger",
          "count": 8
        }
      ]
    }
  },
  "meowscarada": {
    "id": 908,
    "dex": 908,
    "name": "Meowscarada",
    "specialty": "Ingredients",
    "berry": "Wiki",
    "base_freq_s": 2600,
    "base_ing_rate": 0.19,
    "base_skill_rate": 0.022,
    "base_inventory": 28,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Cooking Power-Up S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Soft Potato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Moomoo Milk",
          "count": 6
        },
        {
          "name": "Soft Potato",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Warming Ginger",
          "count": 8
        },
        {
          "name": "Moomoo Milk",
          "count": 9
        },
        {
          "name": "Soft Potato",
          "count": 7
        }
      ]
    }
  },
  "fuecoco": {
    "id": 909,
    "dex": 909,
    "name": "Fuecoco",
    "specialty": "Ingredients",
    "berry": "Leppa",
    "base_freq_s": 4200,
    "base_ing_rate": 0.254,
    "base_skill_rate": 0.053,
    "base_inventory": 11,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 7
        },
        {
          "name": "Bean Sausage",
          "count": 6
        },
        {
          "name": "Fiery Herb",
          "count": 5
        }
      ]
    }
  },
  "crocalor": {
    "id": 910,
    "dex": 910,
    "name": "Crocalor",
    "specialty": "Ingredients",
    "berry": "Leppa",
    "base_freq_s": 3100,
    "base_ing_rate": 0.247,
    "base_skill_rate": 0.05,
    "base_inventory": 16,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Apple",
          "count": 7
        },
        {
          "name": "Bean Sausage",
          "count": 6
        },
        {
          "name": "Fiery Herb",
          "count": 5
        }
      ]
    }
  },
  "skeledirge": {
    "id": 911,
    "dex": 911,
    "name": "Skeledirge",
    "specialty": "Ingredients",
    "berry": "Bluk",
    "base_freq_s": 2700,
    "base_ing_rate": 0.268,
    "base_skill_rate": 0.062,
    "base_inventory": 29,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Fancy Apple",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Fancy Apple",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 4
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 6
        },
        {
          "name": "Fancy Apple",
          "count": 7
        },
        {
          "name": "Fiery Herb",
          "count": 5
        }
      ]
    }
  },
  "quaxly": {
    "id": 912,
    "dex": 912,
    "name": "Quaxly",
    "specialty": "Ingredients",
    "berry": "Oran",
    "base_freq_s": 4800,
    "base_ing_rate": 0.261,
    "base_skill_rate": 0.028,
    "base_inventory": 10,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength M",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 5
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 7
        },
        {
          "name": "Large Leek",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 6
        }
      ]
    }
  },
  "quaxwell": {
    "id": 913,
    "dex": 913,
    "name": "Quaxwell",
    "specialty": "Ingredients",
    "berry": "Oran",
    "base_freq_s": 3600,
    "base_ing_rate": 0.259,
    "base_skill_rate": 0.027,
    "base_inventory": 14,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength M",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 5
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Greengrass Soybeans",
          "count": 7
        },
        {
          "name": "Large Leek",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 6
        }
      ]
    }
  },
  "quaquaval": {
    "id": 914,
    "dex": 914,
    "name": "Quaquaval",
    "specialty": "Ingredients",
    "berry": "Cheri",
    "base_freq_s": 2600,
    "base_ing_rate": 0.232,
    "base_skill_rate": 0.024,
    "base_inventory": 29,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength M",
    "ingredients": {
      "lvl1": [
        {
          "name": "Greengrass Soybeans",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Greengrass Soybeans",
          "count": 5
        },
        {
          "name": "Large Leek",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Large Leek",
          "count": 4
        },
        {
          "name": "Pure Oil",
          "count": 6
        },
        {
          "name": "Greengrass Soybeans",
          "count": 7
        }
      ]
    }
  },
  "pawmi": {
    "id": 921,
    "dex": 921,
    "name": "Pawmi",
    "specialty": "Skills",
    "berry": "Grepa",
    "base_freq_s": 4600,
    "base_ing_rate": 0.111,
    "base_skill_rate": 0.036,
    "base_inventory": 9,
    "sleep_type": "Snoozing",
    "pity_proc_count": 40,
    "main_skill": "Energy for Everyone S",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Moomoo Milk",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 4
        },
        {
          "name": "Moomoo Milk",
          "count": 6
        },
        {
          "name": "Fancy Egg",
          "count": 5
        }
      ]
    }
  },
  "pawmo": {
    "id": 922,
    "dex": 922,
    "name": "Pawmo",
    "specialty": "Skills",
    "berry": "Grepa",
    "base_freq_s": 3300,
    "base_ing_rate": 0.109,
    "base_skill_rate": 0.036,
    "base_inventory": 12,
    "sleep_type": "Snoozing",
    "pity_proc_count": 43,
    "main_skill": "Energy for Everyone S",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Moomoo Milk",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Soothing Cacao",
          "count": 4
        },
        {
          "name": "Moomoo Milk",
          "count": 6
        },
        {
          "name": "Fancy Egg",
          "count": 5
        }
      ]
    }
  },
  "pawmot": {
    "id": 923,
    "dex": 923,
    "name": "Pawmot",
    "specialty": "Skills",
    "berry": "Grepa",
    "base_freq_s": 2400,
    "base_ing_rate": 0.141,
    "base_skill_rate": 0.039,
    "base_inventory": 28,
    "sleep_type": "Snoozing",
    "pity_proc_count": 60,
    "main_skill": "Energy for Everyone S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Soothing Cacao",
          "count": 2
        },
        {
          "name": "Moomoo Milk",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Fancy Egg",
          "count": 5
        },
        {
          "name": "Soothing Cacao",
          "count": 4
        },
        {
          "name": "Moomoo Milk",
          "count": 6
        }
      ]
    }
  },
  "tinkatink": {
    "id": 957,
    "dex": 957,
    "name": "Tinkatink",
    "specialty": "Berries",
    "berry": "Pecha",
    "base_freq_s": 4500,
    "base_ing_rate": 0.202,
    "base_skill_rate": 0.016,
    "base_inventory": 12,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength M",
    "evo_stage": 1,
    "stage_to_final": 2,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 3
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ]
    }
  },
  "tinkatuff": {
    "id": 958,
    "dex": 958,
    "name": "Tinkatuff",
    "specialty": "Berries",
    "berry": "Pecha",
    "base_freq_s": 3300,
    "base_ing_rate": 0.186,
    "base_skill_rate": 0.018,
    "base_inventory": 16,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength M",
    "evo_stage": 2,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 3
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ]
    }
  },
  "tinkaton": {
    "id": 959,
    "dex": 959,
    "name": "Tinkaton",
    "specialty": "Berries",
    "berry": "Pecha",
    "base_freq_s": 2400,
    "base_ing_rate": 0.185,
    "base_skill_rate": 0.02,
    "base_inventory": 30,
    "sleep_type": "Snoozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Strength M",
    "ingredients": {
      "lvl1": [
        {
          "name": "Snoozy Tomato",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Snoozy Tomato",
          "count": 2
        },
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl60": [
        {
          "name": "Snoozy Tomato",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 3
        },
        {
          "name": "Soft Potato",
          "count": 3
        }
      ]
    }
  },
  "cetoddle": {
    "id": 974,
    "dex": 974,
    "name": "Cetoddle",
    "specialty": "Ingredients",
    "berry": "Rawst",
    "base_freq_s": 5100,
    "base_ing_rate": 0.223,
    "base_skill_rate": 0.042,
    "base_inventory": 12,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "ingredients": {
      "lvl1": [
        {
          "name": "Soft Potato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Soft Potato",
          "count": 7
        },
        {
          "name": "Bean Sausage",
          "count": 9
        },
        {
          "name": "Plump Pumpkin",
          "count": 4
        }
      ]
    }
  },
  "cetitan": {
    "id": 975,
    "dex": 975,
    "name": "Cetitan",
    "specialty": "Ingredients",
    "berry": "Rawst",
    "base_freq_s": 2800,
    "base_ing_rate": 0.209,
    "base_skill_rate": 0.042,
    "base_inventory": 30,
    "sleep_type": "Slumbering",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Soft Potato",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Soft Potato",
          "count": 5
        },
        {
          "name": "Bean Sausage",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Bean Sausage",
          "count": 9
        },
        {
          "name": "Soft Potato",
          "count": 7
        },
        {
          "name": "Plump Pumpkin",
          "count": 4
        }
      ]
    }
  },
  "clodsire": {
    "id": 980,
    "dex": 980,
    "name": "Clodsire",
    "specialty": "Ingredients",
    "berry": "Chesto",
    "base_freq_s": 3500,
    "base_ing_rate": 0.208,
    "base_skill_rate": 0.055,
    "base_inventory": 25,
    "sleep_type": "Dozing",
    "pity_proc_count": 78,
    "main_skill": "Charge Energy S",
    "ingredients": {
      "lvl1": [
        {
          "name": "Soothing Cacao",
          "count": 2
        }
      ],
      "lvl30": [
        {
          "name": "Rousing Coffee",
          "count": 4
        },
        {
          "name": "Soothing Cacao",
          "count": 5
        }
      ],
      "lvl60": [
        {
          "name": "Rousing Coffee",
          "count": 7
        },
        {
          "name": "Soft Potato",
          "count": 9
        },
        {
          "name": "Soothing Cacao",
          "count": 7
        }
      ]
    }
  },
  "snom": {
    "id": 872,
    "dex": 872,
    "name": "Snom",
    "specialty": "Skills",
    "berry": "Rawst",
    "base_freq_s": 5800,
    "base_ing_rate": 0.154,
    "base_skill_rate": 0.046,
    "base_inventory": 8,
    "sleep_type": "Dozing",
    "pity_proc_count": 25,
    "main_skill": "Energy for Everyone S",
    "evo_stage": 1,
    "stage_to_final": 1,
    "evolution_info": {
      "stage": 1,
      "max_stages": 2,
      "evolves_from": null,
      "evolves_to": ["Frosmoth"],
      "default_prior_evolutions": 0
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Rousing Coffee",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Rousing Coffee",
          "count": 2
        },
        {
          "name": "Snackable Nuts",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Rousing Coffee",
          "count": 4
        },
        {
          "name": "Snackable Nuts",
          "count": 5
        },
        {
          "name": "Honey",
          "count": 5
        }
      ]
    }
  },
  "frosmoth": {
    "id": 873,
    "dex": 873,
    "name": "Frosmoth",
    "specialty": "Skills",
    "berry": "Rawst",
    "base_freq_s": 3100,
    "base_ing_rate": 0.176,
    "base_skill_rate": 0.051,
    "base_inventory": 21,
    "sleep_type": "Dozing",
    "pity_proc_count": 46,
    "main_skill": "Energy for Everyone S",
    "evo_stage": 2,
    "stage_to_final": 0,
    "evolution_info": {
      "stage": 2,
      "max_stages": 2,
      "evolves_from": "Snom",
      "evolves_to": [],
      "default_prior_evolutions": 1
    },
    "ingredients": {
      "lvl1": [
        {
          "name": "Rousing Coffee",
          "count": 1
        }
      ],
      "lvl30": [
        {
          "name": "Rousing Coffee",
          "count": 2
        },
        {
          "name": "Snackable Nuts",
          "count": 3
        }
      ],
      "lvl60": [
        {
          "name": "Rousing Coffee",
          "count": 4
        },
        {
          "name": "Snackable Nuts",
          "count": 5
        },
        {
          "name": "Honey",
          "count": 5
        }
      ]
    }
  }
};



export function getPokemonStats(name) {
  if (!name) return null;
  const normInput = name.replace(/[^a-z0-9]/gi, '').toLowerCase();

  // 1. Direct key match
  if (POKEMON_BASE_STATS[normInput]) return POKEMON_BASE_STATS[normInput];

  // 2. Target key match normalized
  const targetKey = Object.keys(POKEMON_BASE_STATS).find(
    k => k.replace(/[^a-z0-9]/gi, '').toLowerCase() === normInput
  );
  if (targetKey) return POKEMON_BASE_STATS[targetKey];

  // 3. Name or species field match
  const match = Object.values(POKEMON_BASE_STATS).find(p => {
    if (p.name && p.name.replace(/[^a-z0-9]/gi, '').toLowerCase() === normInput) return true;
    if (p.species && p.species.replace(/[^a-z0-9]/gi, '').toLowerCase() === normInput) return true;
    if (p.id && String(p.id).replace(/[^a-z0-9]/gi, '').toLowerCase() === normInput) return true;
    if (p.dex && String(p.dex).replace(/[^a-z0-9]/gi, '').toLowerCase() === normInput) return true;
    return false;
  });
  if (match) return match;

  // 4. Aliases
  if (['alolanninetales', 'ninetalesalolanform', 'ninetalesalola', 'ninetalesalolan', 'alolaninetales'].includes(normInput)) {
    return POKEMON_BASE_STATS['alolan_ninetales'];
  }
  if (['sphealholiday', 'sphealholidayform', 'holidayspheal'].includes(normInput)) {
    return POKEMON_BASE_STATS['spheal_holiday'];
  }
  if (['ninetales', 'kantonianninetales', 'kantoninetales', 'ninetaleskanto'].includes(normInput)) {
    return POKEMON_BASE_STATS['ninetales'];
  }
  if (['toxtricityamped', 'toxtricityampedform', 'ampedtoxtricity', '84901', '8491'].includes(normInput)) {
    return POKEMON_BASE_STATS['toxtricity_amped'];
  }
  if (['toxtricitylowkey', 'toxtricitylowkeyform', 'lowkeytoxtricity', '84902', '8492', '8001'].includes(normInput)) {
    return POKEMON_BASE_STATS['toxtricity_low_key'];
  }
  if (normInput === 'toxtricity') {
    return POKEMON_BASE_STATS['toxtricity_amped'];
  }
  if (['mew', '151', '0151'].includes(normInput)) {
    return POKEMON_BASE_STATS['mew'];
  }
  if (['darkrai', '491', '0491'].includes(normInput)) {
    return POKEMON_BASE_STATS['darkrai'];
  }

  return null;
}

export const MAIN_SKILLS_DB = {};
if (typeof MAIN_SKILLS_DATA !== 'undefined') {
  MAIN_SKILLS_DATA.forEach(skill => {
    if (!MAIN_SKILLS_DB[skill.skill_name]) {
      MAIN_SKILLS_DB[skill.skill_name] = [];
    }
    MAIN_SKILLS_DB[skill.skill_name].push(skill);

    if (skill.skill_variant && skill.skill_variant !== skill.skill_name) {
      if (!MAIN_SKILLS_DB[skill.skill_variant]) {
        MAIN_SKILLS_DB[skill.skill_variant] = [];
      }
      MAIN_SKILLS_DB[skill.skill_variant].push(skill);

      const fullCompoundName = `${skill.skill_name} (${skill.skill_variant})`;
      if (!MAIN_SKILLS_DB[fullCompoundName]) {
        MAIN_SKILLS_DB[fullCompoundName] = [];
      }
      if (!MAIN_SKILLS_DB[fullCompoundName].includes(skill)) {
        MAIN_SKILLS_DB[fullCompoundName].push(skill);
      }
    }

    if (skill.skill_name.includes('(')) {
      const baseName = skill.skill_name.replace(/\s*\(.*?\)/, '').trim();
      if (!MAIN_SKILLS_DB[baseName]) {
        MAIN_SKILLS_DB[baseName] = [];
      }
      if (!MAIN_SKILLS_DB[baseName].includes(skill)) {
        MAIN_SKILLS_DB[baseName].push(skill);
      }
    }
  });
}

export const MEW_VERSATILE_SKILLS = [
  { name: "Charge Strength S (Random)", rate: 0.0640, label: "Charge Strength S (Random)" },
  { name: "Charge Strength S", rate: 0.0640, label: "Charge Strength S" },
  { name: "Charge Energy S", rate: 0.0640, label: "Charge Energy S" },
  { name: "Energizing Cheer S", rate: 0.0439, label: "Energizing Cheer S" },
  { name: "Charge Strength M", rate: 0.0400, label: "Charge Strength M" },
  { name: "Dream Shard Magnet S", rate: 0.0400, label: "Dream Shard Magnet S" },
  { name: "Extra Helpful S", rate: 0.0400, label: "Extra Helpful S" },
  { name: "Ingredient Magnet S", rate: 0.0400, label: "Ingredient Magnet S" },
  { name: "Cooking Power-Up S", rate: 0.0400, label: "Cooking Power-Up S" },
  { name: "Metronome", rate: 0.0400, label: "Metronome (Default)" },
  { name: "Tasty Chance S", rate: 0.0400, label: "Tasty Chance S" },
  { name: "Energy for Everyone S", rate: 0.0337, label: "Energy for Everyone S" },
  { name: "Berry Burst", rate: 0.0284, label: "Berry Burst" }
];

export function getMewBaseSkillRate(skillName) {
  if (!skillName) return 0.040;
  let cleanName = skillName.trim();
  const match = cleanName.match(/^Versatile\s*\((.*?)\)$/i);
  if (match) {
    cleanName = match[1].trim();
  }
  const cleanLower = cleanName.toLowerCase();
  if (cleanLower.includes('charge strength s')) {
    return 0.0640;
  }
  if (cleanLower.includes('charge energy s')) {
    return 0.0640;
  }
  if (cleanLower.includes('energizing cheer s')) {
    return 0.0439;
  }
  if (cleanLower.includes('charge strength m')) {
    return 0.0400;
  }
  if (cleanLower.includes('dream shard magnet s')) {
    return 0.0400;
  }
  if (cleanLower.includes('extra helpful s')) {
    return 0.0400;
  }
  if (cleanLower.includes('ingredient magnet s')) {
    return 0.0400;
  }
  if (cleanLower.includes('cooking power-up s')) {
    return 0.0400;
  }
  if (cleanLower.includes('metronome')) {
    return 0.0400;
  }
  if (cleanLower.includes('tasty chance s')) {
    return 0.0400;
  }
  if (cleanLower.includes('energy for everyone s')) {
    return 0.0337;
  }
  if (cleanLower.includes('berry burst')) {
    return 0.0284;
  }
  return 0.0400;
}

/**
 * Canonical Mew Versatile Candy Scaling per Trigger (Lv.1-8):
 * Lv.1-5: 1 candy/proc | Lv.6: 2 candies/proc | Lv.7: 3 candies/proc | Lv.8: 4 candies/proc
 */
export function getMewVersatileCandiesPerProc(skillLevel) {
  const lvl = Math.max(1, Math.min(8, Math.round(Number(skillLevel) || 1)));
  const tbl = [0, 1, 1, 1, 1, 1, 2, 3, 4];
  return tbl[lvl] || 1;
}


// ============================================================================
// GOOD-NIGHT RIBBON MECHANICS (Canonical Tiers 1-4: 200h / 500h / 1000h / 2000h)
// ============================================================================
const ONE_EVO_LEFT_SPECIES = new Set([
  'chansey', 'onix', 'houndour', 'shuppet', 'vigoroth', 'pikachu', 'eevee',
  'haunter', 'dragonair', 'pupitar', 'ivysaur', 'charmeleon', 'wartortle',
  'sneasel', 'swablu', 'combusken', 'kirlia', 'sealeo', 'riolu', 'snom', 'togetic',
  'magneton', 'lairon', 'shelgon', 'vibrava', 'graveler', 'weepinbell',
  'flaaffy', 'bayleef', 'quilava', 'croconaw', 'metapod', 'grotle',
  'monferno', 'prinplup', 'luxio', 'floragato', 'crocalor', 'quaxwell',
  'pawmo', 'tinkatuff', 'clefairy', 'jigglypuff', 'vulpix', 'alolanvulpix', 'vulpixalolan',
  'wooper', 'paldeanwooper', 'wooperpaldean', 'slowpoke', 'diglett', 'meowth', 'psyduck',
  'growlithe', 'hisuiangrowlithe', 'growlithehisuian', 'doduo', 'cubone', 'ekans', 'rattata',
  'natu', 'bonsly', 'wynaut', 'gulpin', 'wailmer', 'rufflet', 'tyrunt', 'cottonee', 'dwebble',
  'foongus', 'pumpkaboo', 'pumpkaboomedium', 'pumpkaboojumbo', 'pumpkaboolarge', 'pumpkaboosmall',
  'noibat', 'grubbin', 'charjabug', 'cutiefly', 'stufful', 'cetoddle', 'toxel',
  'croagunk', 'snover', 'drifloon', 'misdreavus', 'murkrow', 'munna',
  'mimejr', 'grovyle', 'marshtomp', 'mankey', 'sandshrew', 'spearow'
]);

const TWO_EVOS_LEFT_SPECIES = new Set([
  'pichu', 'bulbasaur', 'charmander', 'squirtle', 'caterpie', 'bellsprout',
  'geodude', 'gastly', 'dratini', 'chikorita', 'cyndaquil', 'totodile',
  'mareep', 'larvitar', 'treecko', 'torchic', 'mudkip', 'ralts', 'slakoth',
  'aron', 'trapinch', 'bagon', 'spheal', 'turtwig', 'chimchar', 'piplup',
  'shinx', 'sprigatito', 'fuecoco', 'quaxly', 'pawmi', 'happiny', 'cleffa',
  'igglybuff', 'togepi', 'magnemite', 'tinkatink'
]);

export function getRemainingEvolutions(speciesName) {
  if (!speciesName) return 0;
  const raw = String(speciesName).toLowerCase();
  if (raw.includes('holiday') || raw.includes('halloween') || raw.includes('captain')) return 0;
  const clean = raw.replace(/[^a-z0-9]/g, '');
  if (TWO_EVOS_LEFT_SPECIES.has(clean)) return 2;
  if (ONE_EVO_LEFT_SPECIES.has(clean)) return 1;
  return 0;
}

export function getMonSleepHours(mon) {
  if (!mon || typeof mon !== 'object') return 0;
  const raw = mon['Sleep Hours'] ?? mon['Ribbon Hours'] ?? mon.sleepHours ?? 0;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n);
}

export function getGoodNightRibbonTierFromHours(sleepHours) {
  const h = Math.max(0, Number(sleepHours) || 0);
  if (h >= 2000) return 4;
  if (h >= 1000) return 3;
  if (h >= 500) return 2;
  if (h >= 200) return 1;
  return 0;
}

export function getGoodNightRibbonAsset(tier) {
  const t = Math.max(0, Math.min(4, Math.floor(Number(tier) || 0)));
  return t > 0 ? `assets/icons/120px-Good-Night_Ribbon_Level_${t}.png` : null;
}

/**
 * Canonical Good-Night Ribbon bonuses:
 * - Carry Limit (All Pokemon): T1 +1, T2 +3, T3 +6, T4 +8
 * - Multiplicative Frequency Reduction (outside 35% subskill cap, NFE only):
 *   1 Evo Left: T2/T3 -5% (0.95x), T4 -12% (0.88x)
 *   2 Evos Left: T2/T3 -11% (0.89x), T4 -25% (0.75x)
 */
export function getGoodNightRibbonBonus(sleepHours, speciesName) {
  const hours = Math.max(0, Math.floor(Number(sleepHours) || 0));
  const tier = getGoodNightRibbonTierFromHours(hours);
  const remainingEvos = getRemainingEvolutions(speciesName);
  const carryTable = [0, 1, 3, 6, 8];
  const carryBonus = carryTable[tier] || 0;

  let freqReduction = 0;
  if (remainingEvos === 1) {
    if (tier >= 4) freqReduction = 0.12;
    else if (tier >= 2) freqReduction = 0.05;
  } else if (remainingEvos === 2) {
    if (tier >= 4) freqReduction = 0.25;
    else if (tier >= 2) freqReduction = 0.11;
  }

  return {
    hours,
    tier,
    remainingEvos,
    carryBonus,
    freqReduction,
    freqMultiplier: 1 - freqReduction,
    assetUrl: getGoodNightRibbonAsset(tier)
  };
}


// ============================================================================
// CANONICAL PRIOR EVOLUTIONS & MAIN SKILL ICON HELPERS (All 126 Species)
// ============================================================================
const MAX_PRIOR_EVOS_BY_SPECIES = {"abomasnow": 1, "absol": 0, "aggron": 2, "alolanninetales": 1, "altaria": 1, "amoonguss": 1, "ampharos": 2, "arbok": 1, "arcanine": 1, "banette": 1, "bewear": 1, "blastoise": 2, "blaziken": 2, "blissey": 2, "braviary": 1, "butterfree": 2, "cetitan": 1, "chansey": 1, "charizard": 2, "clefable": 2, "clodsire": 1, "comfey": 0, "cramorant": 0, "cresselia": 0, "crustle": 1, "darkrai": 0, "dedenne": 0, "delibird": 0, "ditto": 0, "dodrio": 1, "dragonite": 2, "drampa": 0, "drifblim": 1, "dugtrio": 1, "empoleon": 2, "entei": 0, "espeon": 1, "farfetch'd": 0, "feraligatr": 2, "flareon": 1, "flygon": 2, "frosmoth": 1, "gallade": 2, "gardevoir": 2, "gengar": 2, "glaceon": 1, "golduck": 1, "golem": 2, "gourgeist": 1, "hawlucha": 0, "heracross": 0, "honchkrow": 1, "houndoom": 1, "houndour": 0, "infernape": 2, "jolteon": 1, "kangaskhan": 0, "latias": 0, "latios": 0, "leafeon": 1, "lucario": 1, "luxray": 2, "magnezone": 2, "marowak": 1, "mawile": 0, "meganium": 2, "meowscarada": 2, "mew": 0, "mewtwo": 0, "mimikyu": 0, "minun": 0, "mismagius": 1, "mrmime": 1, "musharna": 1, "ninetales": 1, "noivern": 1, "onix": 0, "pawmot": 2, "persian": 1, "pinsir": 0, "plusle": 0, "primeape": 1, "quagsire": 1, "quaquaval": 2, "raichu": 2, "raikou": 0, "raticate": 1, "ribombee": 1, "rioluholiday": 0, "sableye": 0, "salamence": 2, "sandslash": 1, "sceptile": 2, "shuckle": 0, "shuppet": 0, "skeledirge": 2, "slaking": 2, "slowbro": 1, "slowking": 1, "sphealholiday": 0, "spiritomb": 0, "steelix": 1, "sudowoodo": 1, "suicune": 0, "swalot": 1, "swampert": 2, "sylveon": 1, "tinkaton": 2, "togedemaru": 0, "togekiss": 2, "torterra": 2, "toxicroak": 1, "toxtricityamped": 1, "toxtricitylowkey": 1, "typhlosion": 2, "tyranitar": 2, "tyrantrum": 1, "umbreon": 1, "vaporeon": 1, "venusaur": 2, "victreebel": 2, "vikavolt": 2, "walrein": 2, "weavile": 1, "whimsicott": 1, "wigglytuff": 2, "wobbuffet": 1, "xatu": 1};

export function getMaxPriorEvolutions(speciesName) {
  if (!speciesName) return 0;
  const stats = getPokemonStats(speciesName);
  if (stats && typeof stats.evo_stage === 'number' && stats.evo_stage >= 1) {
    return Math.max(0, stats.evo_stage - 1);
  }
  const clean = String(speciesName).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (Object.prototype.hasOwnProperty.call(MAX_PRIOR_EVOS_BY_SPECIES, clean)) {
    return MAX_PRIOR_EVOS_BY_SPECIES[clean];
  }
  return 0;
}

export function getMainSkillIconPath(skillName) {
  const s = String(skillName || '').toLowerCase();
  if (s.includes('berry zone') || s.includes('psystrike')) return 'assets/icons/120px-Sleep_Skill_Berry_Zone.png';
  if (s.includes('berry burst') || s.includes('disguise') || s.includes('draco meteor')) return 'assets/icons/120px-Sleep_Skill_Berry_Burst.png';
  if (s.includes('charge energy') || s.includes('moonlight')) return 'assets/icons/120px-Sleep_Skill_Energizing_Cheer_S.png';
  if (s.includes('energy for everyone') || s.includes('energizing cheer') || s.includes('heal pulse') || s.includes('lunar blessing') || s.includes('berry juice') || s.includes('nuzzle')) return 'assets/icons/120px-Sleep_Icon_Energy.png';
  if (s.includes('stockpile')) return 'assets/icons/120px-Sleep_Skill_Stockpile.png';
  if (s.includes('charge strength') || s.includes('bad dreams')) return 'assets/icons/120px-Sleep_Skill_Charge_Strength_S.png';
  if (s.includes('cooking advance') || s.includes('mystical fire')) return 'assets/icons/120px-Sleep_Skill_Cooking_Advance_S.png';
  if (s.includes('cooking assist') || s.includes('bulk up')) return 'assets/icons/120px-Sleep_Skill_Cooking_Assist_S.png';
  if (s.includes('cooking power-up') || s.includes('minus')) return 'assets/icons/120px-Sleep_Skill_Cooking_Power-Up_S.png';
  if (s.includes('tasty chance')) return 'assets/icons/120px-Sleep_Skill_Tasty_Chance_S.png';
  if (s.includes('ingredient draw') || s.includes('super luck') || s.includes('hyper cutter')) return 'assets/icons/120px-Sleep_Skill_Ingredient_Draw_S.png';
  if (s.includes('ingredient magnet') || s.includes('plus') || s.includes('present')) return 'assets/icons/120px-Sleep_Skill_Ingredient_Magnet_S.png';
  if (s.includes('extra helpful') || s.includes('skillful help') || s.includes('helper boost')) return 'assets/icons/120px-Sleep_Skill_Extra_Helpful_S.png';
  if (s.includes('dream shard') || s.includes('aura sphere')) return 'assets/icons/120px-Sleep_Skill_Dream_Shard_Magnet_S.png';
  if (s.includes('skill copy') || s.includes('transform') || s.includes('mimic')) return 'assets/icons/120px-Sleep_Skill_Skill_Copy.png';
  if (s.includes('metronome') || s.includes('versatile')) return 'assets/icons/120px-Sleep_Skill_Metronome.png';
  return 'assets/icons/Skill Icon.webp';
}
