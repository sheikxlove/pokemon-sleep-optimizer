const RECIPES_DATA = [
  // -----------------------
  // 1. CURRIES & STEWS
  // -----------------------
  {
    name: 'Bounce Curry Udon',
    category: 'Curry',
    potSize: 112,
    basePower: 25539,
    maxPower: 91430,
    image: 'bouncecurryudon.png',
    ingredients: { "Warming Ginger": 39, "Tasty Mushroom": 31, "Fiery Herb": 22, "Bean Sausage": 20 }
  },
  {
    name: 'Greengrass Curry Bun',
    category: 'Curry',
    potSize: 63,
    basePower: 10945,
    maxPower: 39183,
    image: 'greengrasscurrybun.png',
    ingredients: { "Warming Ginger": 20, "Fiery Herb": 20, "Greengrass Soybeans": 8, "Pure Oil": 15 }
  },
  {
    name: '"Cut" Sukiyaki Curry',
    category: 'Curry',
    potSize: 101,
    basePower: 20655,
    maxPower: 73945,
    image: 'cutsukiyakicurry.png',
    ingredients: { "Large Leek": 27, "Bean Sausage": 26, "Honey": 26, "Fancy Egg": 22 }
  },
  {
    name: '"Hidden Power" Perk-Up Stew',
    category: 'Curry',
    potSize: 92,
    basePower: 19061,
    maxPower: 68238,
    image: 'hiddenpowerperk-upstew.png',
    ingredients: { "Greengrass Soybeans": 28, "Snoozy Tomato": 25, "Tasty Mushroom": 23, "Rousing Coffee": 16 }
  },
  {
    name: '"Role Play" Pumpkaboo Stew',
    category: 'Curry',
    potSize: 69,
    basePower: 15621,
    maxPower: 55923,
    image: 'roleplaypumpkaboostew.png',
    ingredients: { "Plump Pumpkin": 10, "Bean Sausage": 16, "Soft Potato": 18, "Tasty Mushroom": 25 }
  },
  {
    name: '"Inferno" Corn Keema Curry',
    category: 'Curry',
    potSize: 77,
    basePower: 13690,
    maxPower: 49010,
    image: 'infernocornkeemacurry.png',
    ingredients: { "Fiery Herb": 27, "Bean Sausage": 24, "Greengrass Corn": 14, "Warming Ginger": 12 }
  },
  {
    name: 'Ninja Curry',
    category: 'Curry',
    potSize: 50,
    basePower: 9445,
    maxPower: 33813,
    image: 'ninjacurry.png',
    ingredients: { "Greengrass Soybeans": 24, "Bean Sausage": 9, "Large Leek": 12, "Tasty Mushroom": 5 }
  },
  {
    name: '"Dream Eater" Butter Curry',
    category: 'Curry',
    potSize: 55,
    basePower: 9010,
    maxPower: 32256,
    image: 'dreameaterbuttercurry.png',
    ingredients: { "Soft Potato": 18, "Snoozy Tomato": 15, "Soothing Cacao": 12, "Moomoo Milk": 10 }
  },
  {
    name: 'Grilled Tail Curry',
    category: 'Curry',
    potSize: 33,
    basePower: 7483,
    maxPower: 26789,
    image: 'grilledtailcurry.png',
    ingredients: { "Slowpoke Tail": 8, "Fiery Herb": 25 }
  },

  // -----------------------
  // 2. SALADS
  // -----------------------
  {
    name: '"Scald" Chunky Salad',
    category: 'Salad',
    potSize: 95,
    basePower: 25356,
    maxPower: 90774,
    image: 'scaldchunkysalad.png',
    ingredients: { "Plump Pumpkin": 20, "Soft Potato": 30, "Greengrass Corn": 18, "Tasty Mushroom": 27 }
  },
  {
    name: '"Bulldoze" Guacamole and Chips',
    category: 'Salad',
    potSize: 105,
    basePower: 25162,
    maxPower: 90080,
    image: 'bulldozeguacamoleandchips.png',
    ingredients: { "Glossy Avocado": 28, "Greengrass Corn": 25, "Fiery Herb": 30, "Greengrass Soybeans": 22 }
  },
  {
    name: '"Overgrow" Avocado Gratin',
    category: 'Salad',
    potSize: 115,
    basePower: 24802,
    maxPower: 88791,
    image: 'overgrowavocadogratin.png',
    ingredients: { "Glossy Avocado": 22, "Soft Potato": 20, "Moomoo Milk": 41, "Pure Oil": 32 }
  },
  {
    name: '"Defiant" Coffee-Dressed Salad',
    category: 'Salad',
    potSize: 100,
    basePower: 20218,
    maxPower: 72380,
    image: 'defiantcoffee-dressedsalad.png',
    ingredients: { "Rousing Coffee": 28, "Bean Sausage": 28, "Pure Oil": 22, "Soft Potato": 22 }
  },
  {
    name: '"Apple Acid" Yogurt-Dressed Salad',
    category: 'Salad',
    potSize: 104,
    basePower: 19293,
    maxPower: 69069,
    image: 'appleacidyogurt-dressedsalad.png',
    ingredients: { "Fancy Egg": 35, "Fancy Apple": 28, "Snoozy Tomato": 23, "Moomoo Milk": 18 }
  },
  {
    name: '"Petal Blizzard" Layered Salad',
    category: 'Salad',
    potSize: 69,
    basePower: 11881,
    maxPower: 42534,
    image: 'petalblizzardlayeredsalad.png',
    ingredients: { "Fancy Egg": 25, "Pure Oil": 17, "Soft Potato": 15, "Bean Sausage": 12 }
  },
  {
    name: 'Ninja Salad',
    category: 'Salad',
    potSize: 57,
    basePower: 11659,
    maxPower: 41739,
    image: 'ninjasalad.png',
    ingredients: { "Large Leek": 15, "Greengrass Soybeans": 19, "Tasty Mushroom": 12, "Warming Ginger": 11 }
  },
  {
    name: 'Greengrass Salad',
    category: 'Salad',
    potSize: 62,
    basePower: 11395,
    maxPower: 40787,
    image: 'greengrasssalad.png',
    ingredients: { "Pure Oil": 22, "Greengrass Corn": 17, "Snoozy Tomato": 14, "Soft Potato": 9 }
  },
  {
    name: '"Cross Chop" Salad',
    category: 'Salad',
    potSize: 56,
    basePower: 8755,
    maxPower: 31343,
    image: 'crosschopsalad.png',
    ingredients: { "Fancy Egg": 20, "Bean Sausage": 15, "Greengrass Corn": 11, "Snoozy Tomato": 10 }
  },
  {
    name: 'Slowpoke Tail Pepper Salad',
    category: 'Salad',
    potSize: 35,
    basePower: 8169,
    maxPower: 29245,
    image: 'slowpoketailpeppersalad.png',
    ingredients: { "Slowpoke Tail": 10, "Fiery Herb": 10, "Pure Oil": 15 }
  },
  {
    name: '"Calm Mind" Fruit Salad',
    category: 'Salad',
    potSize: 49,
    basePower: 7675,
    maxPower: 27477,
    image: 'calmmindfruitsalad.png',
    ingredients: { "Fancy Apple": 21, "Honey": 16, "Greengrass Corn": 12 }
  },
  {
    name: 'Luscious Avocado Salad',
    category: 'Salad',
    potSize: 42,
    basePower: 7125,
    maxPower: 25508,
    image: 'lusciousavocadosalad.png',
    ingredients: { "Glossy Avocado": 14, "Greengrass Soybeans": 18, "Pure Oil": 10 }
  },

  // -----------------------
  // 3. DESSERTS & DRINKS
  // -----------------------
  {
    name: '"Honey Gather" Chocolate Waffles',
    category: 'Dessert',
    potSize: 115,
    basePower: 25484,
    maxPower: 91233,
    image: 'honeygatherchocolatewaffles.png',
    ingredients: { "Honey": 38, "Greengrass Corn": 28, "Pure Oil": 28, "Soothing Cacao": 21 }
  },
  {
    name: '"Scary Face" Pancakes',
    category: 'Dessert',
    potSize: 103,
    basePower: 24354,
    maxPower: 87187,
    image: 'scaryfacepancakes.png',
    ingredients: { "Plump Pumpkin": 18, "Fancy Egg": 24, "Honey": 32, "Snoozy Tomato": 29 }
  },
  {
    name: 'Clodsire Éclair',
    category: 'Dessert',
    potSize: 102,
    basePower: 20885,
    maxPower: 74768,
    image: 'clodsireeclair.png',
    ingredients: { "Soothing Cacao": 30, "Moomoo Milk": 26, "Rousing Coffee": 24, "Honey": 22 }
  },
  {
    name: '"Zing Zap" Spiced Cola',
    category: 'Dessert',
    potSize: 87,
    basePower: 17494,
    maxPower: 62629,
    image: 'zingzapspicedcola.png',
    ingredients: { "Fancy Apple": 35, "Warming Ginger": 20, "Large Leek": 20, "Rousing Coffee": 12 }
  },
  {
    name: '"Flower Gift" Macarons',
    category: 'Dessert',
    potSize: 77,
    basePower: 13834,
    maxPower: 49526,
    image: 'flowergiftmacarons.png',
    ingredients: { "Soothing Cacao": 25, "Fancy Egg": 25, "Honey": 17, "Moomoo Milk": 10 }
  },
  {
    name: '"Teatime" Corn Scones',
    category: 'Dessert',
    potSize: 67,
    basePower: 10925,
    maxPower: 39112,
    image: 'teatimecornscones.png',
    ingredients: { "Warming Ginger": 20, "Fancy Apple": 20, "Greengrass Corn": 18, "Moomoo Milk": 9 }
  },
  {
    name: '"Leaf Tornado" Smoothie',
    category: 'Dessert',
    potSize: 48,
    basePower: 8165,
    maxPower: 29231,
    image: 'leaftornadosmoothie.png',
    ingredients: { "Glossy Avocado": 18, "Snoozy Tomato": 16, "Moomoo Milk": 14 }
  },
  {
    name: 'Jigglypuff\'s Fruity Flan',
    category: 'Dessert',
    potSize: 55,
    basePower: 7594,
    maxPower: 27187,
    image: 'jigglypuffsfruityflan.png',
    ingredients: { "Honey": 20, "Fancy Egg": 15, "Moomoo Milk": 10, "Fancy Apple": 10 }
  },
  {
    name: '"Mold Breaker" Corn Tiramisu',
    category: 'Dessert',
    potSize: 40,
    basePower: 7125,
    maxPower: 25508,
    image: 'moldbreakercorntiramisu.png',
    ingredients: { "Rousing Coffee": 14, "Greengrass Corn": 14, "Moomoo Milk": 12 }
  },
  {
    name: '"Early Bird" Coffee Jelly',
    category: 'Dessert',
    potSize: 42,
    basePower: 6793,
    maxPower: 24319,
    image: 'earlybirdcoffeejelly.png',
    ingredients: { "Rousing Coffee": 16, "Moomoo Milk": 14, "Honey": 12 }
  },
  {
    name: '"Explosion" Popcorn',
    category: 'Dessert',
    potSize: 36,
    basePower: 6048,
    maxPower: 21652,
    image: 'explosionpopcorn.png',
    ingredients: { "Greengrass Corn": 15, "Pure Oil": 14, "Moomoo Milk": 7 }
  }
];

window.RECIPES_DATA = RECIPES_DATA;