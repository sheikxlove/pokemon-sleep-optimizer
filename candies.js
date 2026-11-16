// ============================================================================
// CANDIES & ITEM INVENTORY DATASETS (MULTI-SNAPSHOT DATE HISTORY)
// ============================================================================

const DEFAULT_CANDY_INVENTORY = [
  {
    "dex": 1,
    "species": "Bulbasaur",
    "familyId": "bulbasaur_family",
    "count": 721
  },
  {
    "dex": 4,
    "species": "Charmander",
    "familyId": "charmander_family",
    "count": 1610
  },
  {
    "dex": 7,
    "species": "Squirtle",
    "familyId": "squirtle_family",
    "count": 1586
  },
  {
    "dex": 10,
    "species": "Caterpie",
    "familyId": "caterpie_family",
    "count": 2423
  },
  {
    "dex": 19,
    "species": "Rattata",
    "familyId": "rattata_family",
    "count": 254
  },
  {
    "dex": 23,
    "species": "Ekans",
    "familyId": "ekans_family",
    "count": 489
  },
  {
    "dex": 25,
    "species": "Pikachu",
    "familyId": "pikachu_family",
    "count": 1535
  },
  {
    "dex": 27,
    "species": "Sandshrew",
    "familyId": "sandshrew_family",
    "count": 721
  },
  {
    "dex": 35,
    "species": "Clefairy",
    "familyId": "clefairy_family",
    "count": 975
  },
  {
    "dex": 37,
    "species": "Vulpix",
    "familyId": "vulpix_family",
    "count": 329
  },
  {
    "dex": 39,
    "species": "Jigglypuff",
    "familyId": "jigglypuff_family",
    "count": 1268
  },
  {
    "dex": 50,
    "species": "Diglett",
    "familyId": "diglett_family",
    "count": 619
  },
  {
    "dex": 52,
    "species": "Meowth",
    "familyId": "meowth_family",
    "count": 1518
  },
  {
    "dex": 54,
    "species": "Psyduck",
    "familyId": "psyduck_family",
    "count": 56
  },
  {
    "dex": 56,
    "species": "Mankey",
    "familyId": "mankey_family",
    "count": 1772
  },
  {
    "dex": 58,
    "species": "Growlithe",
    "familyId": "growlithe_family",
    "count": 895
  },
  {
    "dex": 69,
    "species": "Bellsprout",
    "familyId": "bellsprout_family",
    "count": 107
  },
  {
    "dex": 74,
    "species": "Geodude",
    "familyId": "geodude_family",
    "count": 286
  },
  {
    "dex": 79,
    "species": "Slowpoke",
    "familyId": "slowpoke_family",
    "count": 698
  },
  {
    "dex": 81,
    "species": "Magnemite",
    "familyId": "magnemite_family",
    "count": 592
  },
  {
    "dex": 83,
    "species": "Farfetch'd",
    "familyId": "farfetchd_family",
    "count": 226
  },
  {
    "dex": 84,
    "species": "Doduo",
    "familyId": "doduo_family",
    "count": 139
  },
  {
    "dex": 92,
    "species": "Gastly",
    "familyId": "gastly_family",
    "count": 174
  },
  {
    "dex": 95,
    "species": "Onix",
    "familyId": "onix_family",
    "count": 1015
  },
  {
    "dex": 104,
    "species": "Cubone",
    "familyId": "cubone_family",
    "count": 1533
  },
  {
    "dex": 113,
    "species": "Chansey",
    "familyId": "chansey_family",
    "count": 225
  },
  {
    "dex": 115,
    "species": "Kangaskhan",
    "familyId": "kangaskhan_family",
    "count": 506
  },
  {
    "dex": 122,
    "species": "Mr. Mime",
    "familyId": "mr_mime_family",
    "count": 81
  },
  {
    "dex": 127,
    "species": "Pinsir",
    "familyId": "pinsir_family",
    "count": 922
  },
  {
    "dex": 132,
    "species": "Ditto",
    "familyId": "ditto_family",
    "count": 253
  },
  {
    "dex": 133,
    "species": "Eevee",
    "familyId": "eevee_family",
    "count": 321
  },
  {
    "dex": 147,
    "species": "Dratini",
    "familyId": "dratini_family",
    "count": 306
  },
  {
    "dex": 150,
    "species": "Mewtwo",
    "familyId": "mewtwo_family",
    "count": 1001
  },
  {
    "dex": 151,
    "species": "Mew",
    "familyId": "mew_family",
    "count": 854
  },
  {
    "dex": 152,
    "species": "Chikorita",
    "familyId": "chikorita_family",
    "count": 695
  },
  {
    "dex": 155,
    "species": "Cyndaquil",
    "familyId": "cyndaquil_family",
    "count": 1438
  },
  {
    "dex": 158,
    "species": "Totodile",
    "familyId": "totodile_family",
    "count": 527
  },
  {
    "dex": 175,
    "species": "Togepi",
    "familyId": "togepi_family",
    "count": 104
  },
  {
    "dex": 177,
    "species": "Natu",
    "familyId": "natu_family",
    "count": 1406
  },
  {
    "dex": 179,
    "species": "Mareep",
    "familyId": "mareep_family",
    "count": 1819
  },
  {
    "dex": 185,
    "species": "Sudowoodo",
    "familyId": "sudowoodo_family",
    "count": 1779
  },
  {
    "dex": 194,
    "species": "Wooper",
    "familyId": "wooper_family",
    "count": 424
  },
  {
    "dex": 198,
    "species": "Murkrow",
    "familyId": "murkrow_family",
    "count": 342
  },
  {
    "dex": 200,
    "species": "Misdreavus / Mismagius",
    "familyId": "misdreavus_family",
    "count": 844
  },
  {
    "dex": 202,
    "species": "Wobbuffet",
    "familyId": "wobbuffet_family",
    "count": 263
  },
  {
    "dex": 213,
    "species": "Shuckle",
    "familyId": "shuckle_family",
    "count": 260
  },
  {
    "dex": 214,
    "species": "Heracross",
    "familyId": "heracross_family",
    "count": 94
  },
  {
    "dex": 215,
    "species": "Sneasel",
    "familyId": "sneasel_family",
    "count": 647
  },
  {
    "dex": 225,
    "species": "Delibird",
    "familyId": "delibird_family",
    "count": 101
  },
  {
    "dex": 228,
    "species": "Houndour",
    "familyId": "houndour_family",
    "count": 986
  },
  {
    "dex": 243,
    "species": "Raikou",
    "familyId": "raikou_family",
    "count": 109
  },
  {
    "dex": 244,
    "species": "Entei",
    "familyId": "entei_family",
    "count": 666
  },
  {
    "dex": 245,
    "species": "Suicune",
    "familyId": "suicune_family",
    "count": 153
  },
  {
    "dex": 246,
    "species": "Larvitar",
    "familyId": "larvitar_family",
    "count": 626
  },
  {
    "dex": 252,
    "species": "Treecko",
    "familyId": "treecko_family",
    "count": 2417
  },
  {
    "dex": 255,
    "species": "Torchic",
    "familyId": "torchic_family",
    "count": 358
  },
  {
    "dex": 258,
    "species": "Mudkip",
    "familyId": "mudkip_family",
    "count": 25
  },
  {
    "dex": 280,
    "species": "Ralts",
    "familyId": "ralts_family",
    "count": 914
  },
  {
    "dex": 287,
    "species": "Slakoth",
    "familyId": "slakoth_family",
    "count": 652
  },
  {
    "dex": 302,
    "species": "Sableye",
    "familyId": "sableye_family",
    "count": 202
  },
  {
    "dex": 303,
    "species": "Mawile",
    "familyId": "mawile_family",
    "count": 597
  },
  {
    "dex": 304,
    "species": "Aron",
    "familyId": "aron_family",
    "count": 144
  },
  {
    "dex": 311,
    "species": "Plusle",
    "familyId": "plusle_family",
    "count": 333
  },
  {
    "dex": 312,
    "species": "Minun",
    "familyId": "minun_family",
    "count": 518
  },
  {
    "dex": 316,
    "species": "Gulpin",
    "familyId": "gulpin_family",
    "count": 1022
  },
  {
    "dex": 328,
    "species": "Trapinch",
    "familyId": "trapinch_family",
    "count": 776
  },
  {
    "dex": 334,
    "species": "Swablu",
    "familyId": "swablu_family",
    "count": 226
  },
  {
    "dex": 353,
    "species": "Shuppet",
    "familyId": "shuppet_family",
    "count": 546
  },
  {
    "dex": 359,
    "species": "Absol",
    "familyId": "absol_family",
    "count": 157
  },
  {
    "dex": 363,
    "species": "Spheal",
    "familyId": "spheal_family",
    "count": 425
  },
  {
    "dex": 371,
    "species": "Bagon",
    "familyId": "bagon_family",
    "count": 151
  },
  {
    "dex": 380,
    "species": "Latias",
    "familyId": "latias_family",
    "count": 302
  },
  {
    "dex": 381,
    "species": "Latios",
    "familyId": "latios_family",
    "count": 816
  },
  {
    "dex": 387,
    "species": "Turtwig",
    "familyId": "turtwig_family",
    "count": 188
  },
  {
    "dex": 390,
    "species": "Chimchar",
    "familyId": "chimchar_family",
    "count": 1180
  },
  {
    "dex": 393,
    "species": "Piplup",
    "familyId": "piplup_family",
    "count": 1347
  },
  {
    "dex": 403,
    "species": "Shinx",
    "familyId": "shinx_family",
    "count": 188
  },
  {
    "dex": 425,
    "species": "Drifloon",
    "familyId": "drifloon_family",
    "count": 684
  },
  {
    "dex": 442,
    "species": "Spiritomb",
    "familyId": "spiritomb_family",
    "count": 111
  },
  {
    "dex": 447,
    "species": "Riolu / Lucario",
    "familyId": "lucario_family",
    "count": 216
  },
  {
    "dex": 453,
    "species": "Croagunk",
    "familyId": "croagunk_family",
    "count": 1492
  },
  {
    "dex": 459,
    "species": "Snover",
    "familyId": "snover_family",
    "count": 100
  },
  {
    "dex": 488,
    "species": "Cresselia",
    "familyId": "cresselia_family",
    "count": 99
  },
  {
    "dex": 491,
    "species": "Darkrai",
    "familyId": "darkrai_family",
    "count": 1252
  },
  {
    "dex": 517,
    "species": "Munna",
    "familyId": "munna_family",
    "count": 9
  },
  {
    "dex": 546,
    "species": "Cottonee",
    "familyId": "cottonee_family",
    "count": 0
  },
  {
    "dex": 557,
    "species": "Dwebble",
    "familyId": "dwebble_family",
    "count": 351
  },
  {
    "dex": 591,
    "species": "Amoonguss",
    "familyId": "foongus_family",
    "count": 498
  },
  {
    "dex": 627,
    "species": "Rufflet",
    "familyId": "rufflet_family",
    "count": 1392
  },
  {
    "dex": 696,
    "species": "Tyrunt",
    "familyId": "tyrunt_family",
    "count": 680
  },
  {
    "dex": 701,
    "species": "Hawlucha",
    "familyId": "hawlucha_family",
    "count": 280
  },
  {
    "dex": 702,
    "species": "Dedenne",
    "familyId": "dedenne_family",
    "count": 186
  },
  {
    "dex": 710,
    "species": "Pumpkaboo",
    "familyId": "pumpkaboo_family",
    "count": 94
  },
  {
    "dex": 714,
    "species": "Noibat",
    "familyId": "noibat_family",
    "count": 253
  },
  {
    "dex": 736,
    "species": "Grubbin",
    "familyId": "grubbin_family",
    "count": 424
  },
  {
    "dex": 742,
    "species": "Cutiefly",
    "familyId": "cutiefly_family",
    "count": 838
  },
  {
    "dex": 759,
    "species": "Stufful",
    "familyId": "stufful_family",
    "count": 80
  },
  {
    "dex": 764,
    "species": "Comfey",
    "familyId": "comfey_family",
    "count": 609
  },
  {
    "dex": 777,
    "species": "Togedemaru",
    "familyId": "togedemaru_family",
    "count": 82
  },
  {
    "dex": 778,
    "species": "Mimikyu",
    "familyId": "mimikyu_family",
    "count": 448
  },
  {
    "dex": 780,
    "species": "Drampa",
    "familyId": "drampa_family",
    "count": 46
  },
  {
    "dex": 845,
    "species": "Cramorant",
    "familyId": "cramorant_family",
    "count": 220
  },
  {
    "dex": 848,
    "species": "Toxel",
    "familyId": "toxel_family",
    "count": 992
  },
  {
    "dex": 906,
    "species": "Sprigatito",
    "familyId": "sprigatito_family",
    "count": 368
  },
  {
    "dex": 909,
    "species": "Fuecoco",
    "familyId": "fuecoco_family",
    "count": 1244
  },
  {
    "dex": 912,
    "species": "Quaxly",
    "familyId": "quaxly_family",
    "count": 1160
  },
  {
    "dex": 921,
    "species": "Pawmi",
    "familyId": "pawmi_family",
    "count": 1096
  },
  {
    "dex": 959,
    "species": "Tinkaton",
    "familyId": "tinkatink_family",
    "count": 811
  },
  {
    "dex": 974,
    "species": "Cetoddle",
    "familyId": "cetoddle_family",
    "count": 392
  }
];

const DEFAULT_ITEM_INVENTORY = {
  "handy_candies": {
    "handy_candy_s": {
      "count": 369,
      "yieldPerItem": 3,
      "totalCandies": 1107
    },
    "handy_candy_m": {
      "count": 11,
      "yieldPerItem": 20,
      "totalCandies": 220
    },
    "handy_candy_l": {
      "count": 4,
      "yieldPerItem": 100,
      "totalCandies": 400
    }
  },
  "type_candies": {
    "normal": {
      "s": 5,
      "m": 0,
      "totalCandies": 20
    },
    "fire": {
      "s": 0,
      "m": 0,
      "totalCandies": 0
    },
    "water": {
      "s": 5,
      "m": 0,
      "totalCandies": 20
    },
    "electric": {
      "s": 0,
      "m": 0,
      "totalCandies": 0
    },
    "grass": {
      "s": 5,
      "m": 0,
      "totalCandies": 20
    },
    "ice": {
      "s": 15,
      "m": 0,
      "totalCandies": 60
    },
    "fighting": {
      "s": 0,
      "m": 5,
      "totalCandies": 125
    },
    "poison": {
      "s": 5,
      "m": 4,
      "totalCandies": 120
    },
    "ground": {
      "s": 5,
      "m": 1,
      "totalCandies": 45
    },
    "flying": {
      "s": 5,
      "m": 0,
      "totalCandies": 20
    },
    "psychic": {
      "s": 38,
      "m": 7,
      "totalCandies": 327
    },
    "bug": {
      "s": 0,
      "m": 0,
      "totalCandies": 0
    },
    "rock": {
      "s": 15,
      "m": 0,
      "totalCandies": 60
    },
    "ghost": {
      "s": 9,
      "m": 3,
      "totalCandies": 111
    },
    "dragon": {
      "s": 4,
      "m": 0,
      "totalCandies": 16
    },
    "steel": {
      "s": 20,
      "m": 2,
      "totalCandies": 130
    },
    "dark": {
      "s": 8,
      "m": 1,
      "totalCandies": 57
    },
    "fairy": {
      "s": 5,
      "m": 0,
      "totalCandies": 20
    }
  },
  "items": {
    "handy_candy_s": 369,
    "handy_candy_m": 11,
    "handy_candy_l": 4,
    "candy_normal_s": 5,
    "candy_water_s": 5,
    "candy_grass_s": 5,
    "candy_ice_s": 15,
    "candy_fighting_m": 5,
    "candy_poison_s": 5,
    "candy_poison_m": 4,
    "candy_ground_s": 5,
    "candy_ground_m": 1,
    "candy_flying_s": 5,
    "candy_psychic_s": 38,
    "candy_psychic_m": 7,
    "candy_rock_s": 15,
    "candy_ghost_s": 9,
    "candy_ghost_m": 3,
    "candy_dragon_s": 4,
    "candy_dark_s": 8,
    "candy_dark_m": 1,
    "candy_steel_s": 20,
    "candy_steel_m": 2,
    "candy_fairy_s": 5
  }
};

const CANDY_SNAPSHOT_STORE = {
  "snapshots": [
    {
      "id": "entry_1",
      "label": "Entry #1 (Baseline)",
      "date": "2026-08-01",
      "displayDate": "Aug 1, 2026",
      "items": {
        "handy_candy_s": 0,
        "handy_candy_m": 0,
        "handy_candy_l": 0
      },
      "pokemon_candies": {
        "caterpie": 2187,
        "treecko": 2037,
        "mareep": 1654,
        "sudowoodo": 1674,
        "mankey": 1772,
        "charmander": 1474,
        "squirtle": 1467,
        "pikachu": 1332,
        "cubone": 1406,
        "meowth": 1524,
        "croagunk": 1443,
        "cyndaquil": 1221,
        "natu": 1006,
        "rufflet": 1215,
        "piplup": 1040,
        "jigglypuff": 1207,
        "darkrai": 1051,
        "fuecoco": 1162,
        "chimchar": 919,
        "quaxly": 967,
        "pawmi": 1172,
        "gulpin": 1172,
        "onix": 904,
        "mewtwo": 0,
        "toxel": 934,
        "houndour": 844,
        "clefairy": 946,
        "pinsir": 799,
        "ralts": 404,
        "growlithe": 819,
        "mew": 293,
        "misdreavus": 0,
        "cutiefly": 759,
        "latios": 785,
        "tinkatink": 0,
        "trapinch": 638,
        "sandshrew": 673,
        "bulbasaur": 543,
        "slowpoke": 647,
        "chikorita": 551,
        "drifloon": 656,
        "tyrunt": 609,
        "entei": 642,
        "slakoth": 559,
        "sneasel": 536,
        "larvitar": 520,
        "diglett": 616,
        "comfey": 580,
        "mawile": 551,
        "magnemite": 484,
        "shuppet": 244,
        "totodile": 325,
        "minun": 485,
        "kangaskhan": 501,
        "foongus": 0,
        "ekans": 419,
        "mimikyu": 322,
        "spheal": 300,
        "grubbin": 355,
        "wooper": 898,
        "cetoddle": 361,
        "sprigatito": 2161,
        "torchic": 194,
        "dwebble": 336,
        "murkrow": 312,
        "plusle": 279,
        "vulpix": 1737,
        "eevee": 368,
        "dratini": 195,
        "latias": 228,
        "geodude": 251,
        "hawlucha": 0,
        "wobbuffet": 185,
        "shuckle": 162,
        "rattata": 251,
        "noibat": 126,
        "ditto": 1566,
        "swablu": 113,
        "farfetchd": 138,
        "chansey": 484,
        "cramorant": 130,
        "lucario": 214,
        "sableye": 178,
        "turtwig": 831,
        "shinx": 178,
        "dedenne": 116,
        "gastly": 325,
        "absol": 146,
        "suicune": 100,
        "bagon": 65,
        "aron": 54,
        "doduo": 1517,
        "spiritomb": 438,
        "raikou": 101,
        "bellsprout": 394,
        "togepi": 41,
        "delibird": 61,
        "snover": 4,
        "cresselia": 168,
        "heracross": 657,
        "pumpkaboo": 9,
        "togedemaru": 24,
        "mrmime": 807,
        "stufful": 149,
        "psyduck": 8,
        "drampa": 9,
        "mudkip": 150,
        "munna": 169
      }
    },
    {
      "id": "entry_2",
      "label": "Entry #2 (Latest Update)",
      "date": "2026-11-06",
      "displayDate": "Nov 6, 2026",
      "items": {
        "handy_candy_s": 369,
        "handy_candy_m": 11,
        "handy_candy_l": 4,
        "candy_normal_s": 5,
        "candy_water_s": 5,
        "candy_grass_s": 5,
        "candy_ice_s": 15,
        "candy_fighting_m": 5,
        "candy_poison_s": 5,
        "candy_poison_m": 4,
        "candy_ground_s": 5,
        "candy_ground_m": 1,
        "candy_flying_s": 5,
        "candy_psychic_s": 38,
        "candy_psychic_m": 7,
        "candy_rock_s": 15,
        "candy_ghost_s": 9,
        "candy_ghost_m": 3,
        "candy_dragon_s": 4,
        "candy_dark_s": 8,
        "candy_dark_m": 1,
        "candy_steel_s": 20,
        "candy_steel_m": 2,
        "candy_fairy_s": 5
      },
      "pokemon_candies": {
        "caterpie": 2423,
        "treecko": 2417,
        "mareep": 1819,
        "sudowoodo": 1779,
        "mankey": 1772,
        "charmander": 1610,
        "squirtle": 1586,
        "pikachu": 1535,
        "cubone": 1533,
        "meowth": 1518,
        "croagunk": 1492,
        "cyndaquil": 1438,
        "natu": 1406,
        "rufflet": 1392,
        "piplup": 1347,
        "jigglypuff": 1268,
        "darkrai": 1252,
        "fuecoco": 1244,
        "chimchar": 1180,
        "quaxly": 1160,
        "pawmi": 1096,
        "gulpin": 1022,
        "onix": 1015,
        "mewtwo": 1001,
        "toxel": 992,
        "houndour": 986,
        "clefairy": 975,
        "pinsir": 922,
        "ralts": 914,
        "growlithe": 895,
        "mew": 854,
        "misdreavus": 844,
        "cutiefly": 838,
        "latios": 816,
        "tinkatink": 811,
        "trapinch": 776,
        "sandshrew": 721,
        "bulbasaur": 721,
        "slowpoke": 698,
        "chikorita": 695,
        "drifloon": 684,
        "tyrunt": 680,
        "entei": 666,
        "slakoth": 652,
        "sneasel": 647,
        "larvitar": 626,
        "diglett": 619,
        "comfey": 609,
        "mawile": 597,
        "magnemite": 592,
        "shuppet": 546,
        "totodile": 527,
        "minun": 518,
        "kangaskhan": 506,
        "foongus": 498,
        "ekans": 489,
        "mimikyu": 448,
        "spheal": 425,
        "grubbin": 424,
        "wooper": 424,
        "cetoddle": 392,
        "sprigatito": 368,
        "torchic": 358,
        "dwebble": 351,
        "murkrow": 342,
        "plusle": 333,
        "vulpix": 329,
        "eevee": 321,
        "dratini": 306,
        "latias": 302,
        "geodude": 286,
        "hawlucha": 280,
        "wobbuffet": 263,
        "shuckle": 260,
        "rattata": 254,
        "noibat": 253,
        "ditto": 253,
        "swablu": 226,
        "farfetchd": 226,
        "chansey": 225,
        "cramorant": 220,
        "lucario": 216,
        "sableye": 202,
        "turtwig": 188,
        "shinx": 188,
        "dedenne": 186,
        "gastly": 174,
        "absol": 157,
        "suicune": 153,
        "bagon": 151,
        "aron": 144,
        "doduo": 139,
        "spiritomb": 111,
        "raikou": 109,
        "bellsprout": 107,
        "togepi": 104,
        "delibird": 101,
        "snover": 100,
        "cresselia": 99,
        "heracross": 94,
        "pumpkaboo": 94,
        "togedemaru": 82,
        "mrmime": 81,
        "stufful": 80,
        "psyduck": 56,
        "drampa": 46,
        "mudkip": 25,
        "munna": 9
      }
    }
  ]
};

if (typeof window !== 'undefined') {
  window.DEFAULT_CANDY_INVENTORY = DEFAULT_CANDY_INVENTORY;
  window.DEFAULT_ITEM_INVENTORY = DEFAULT_ITEM_INVENTORY;
  window.CANDY_SNAPSHOT_STORE = CANDY_SNAPSHOT_STORE;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    DEFAULT_CANDY_INVENTORY,
    DEFAULT_ITEM_INVENTORY,
    CANDY_SNAPSHOT_STORE
  };
}
