// ============================================================================
// COMPLETE OFFICIAL POKÉMON SLEEP RECIPE DATABASE (81 Official Dishes)
// Verified against Serebii Separate Base Power (Lv. 1) & Level 70 Value (3.58x)
// ============================================================================

const RECIPE_LEVEL_BONUSES = {
  1: 1.00, 10: 1.18, 20: 1.35, 30: 1.61, 40: 1.96,
  50: 2.42, 55: 2.71, 60: 3.03, 65: 3.34, 70: 3.58
};

function getRecipeLevelBonus(level = 70) {
  const lvl = Math.max(1, Math.min(70, Math.round(Number(level) || 70)));
  if (RECIPE_LEVEL_BONUSES[lvl] !== undefined) return RECIPE_LEVEL_BONUSES[lvl];
  const milestones = [
    { lvl: 1, mult: 1.00 },
    { lvl: 10, mult: 1.18 },
    { lvl: 20, mult: 1.35 },
    { lvl: 30, mult: 1.61 },
    { lvl: 40, mult: 1.96 },
    { lvl: 50, mult: 2.42 },
    { lvl: 55, mult: 2.71 },
    { lvl: 60, mult: 3.03 },
    { lvl: 65, mult: 3.34 },
    { lvl: 70, mult: 3.58 }
  ];
  for (let i = 0; i < milestones.length - 1; i++) {
    const m1 = milestones[i];
    const m2 = milestones[i + 1];
    if (lvl >= m1.lvl && lvl <= m2.lvl) {
      const frac = (lvl - m1.lvl) / (m2.lvl - m1.lvl);
      return Number((m1.mult + frac * (m2.mult - m1.mult)).toFixed(4));
    }
  }
  return 3.58;
}

function calcRecipePowerAtLevel(basePower, level = 70) {
  const mult = getRecipeLevelBonus(level);
  return Math.round((Number(basePower) || 0) * mult);
}

const RECIPES_DATA = [
  // --------------------------------------------------------------------------
  // 1. CURRIES & STEWS (25 Recipes)
  // --------------------------------------------------------------------------
  {
    name: '"Bounce" Curry Udon',
    category: 'Curry',
    potSize: 112,
    basePower: 25539,
    baseStrength: 25539,
    maxPower: 91430,
    image: 'bouncecurryudon.png',
    ingredients: {"Warming Ginger": 39, "Tasty Mushroom": 31, "Fiery Herb": 22, "Bean Sausage": 20}
  },
  {
    name: '"Overgrow" Avocado Gratin',
    category: 'Curry',
    potSize: 115,
    basePower: 24802,
    baseStrength: 24802,
    maxPower: 88791,
    image: 'overgrowavocadogratin.png',
    ingredients: {"Moomoo Milk": 41, "Pure Oil": 32, "Glossy Avocado": 22, "Soft Potato": 20}
  },
  {
    name: '"Cut" Sukiyaki Curry',
    category: 'Curry',
    potSize: 101,
    basePower: 20655,
    baseStrength: 20655,
    maxPower: 73945,
    image: 'cutsukiyakicurry.png',
    ingredients: {"Large Leek": 27, "Bean Sausage": 26, "Honey": 26, "Fancy Egg": 22}
  },
  {
    name: '"Hidden Power" Perk-Up Stew',
    category: 'Curry',
    potSize: 92,
    basePower: 18939,
    baseStrength: 18939,
    maxPower: 67802,
    image: 'hiddenpowerperkupstew.png',
    ingredients: {"Greengrass Soybeans": 28, "Snoozy Tomato": 25, "Tasty Mushroom": 23, "Rousing Coffee": 16}
  },
  {
    name: '"Role Play" Pumpkaboo Stew',
    category: 'Curry',
    potSize: 69,
    basePower: 15621,
    baseStrength: 15621,
    maxPower: 55923,
    image: 'roleplaypumpkaboostew.png',
    ingredients: {"Tasty Mushroom": 25, "Soft Potato": 18, "Bean Sausage": 16, "Plump Pumpkin": 10}
  },
  {
    name: '"Inferno" Corn Keema Curry',
    category: 'Curry',
    potSize: 77,
    basePower: 13690,
    baseStrength: 13690,
    maxPower: 49010,
    image: 'infernocornkeemacurry.png',
    ingredients: {"Fiery Herb": 27, "Bean Sausage": 24, "Greengrass Corn": 14, "Warming Ginger": 12}
  },
  {
    name: 'Greengrass Curry Bun',
    category: 'Curry',
    potSize: 63,
    basePower: 10945,
    baseStrength: 10945,
    maxPower: 39183,
    image: 'greengrasscurrybun.png',
    ingredients: {"Warming Ginger": 20, "Fiery Herb": 20, "Pure Oil": 15, "Greengrass Soybeans": 8}
  },
  {
    name: 'Ninja Curry',
    category: 'Curry',
    potSize: 50,
    basePower: 9445,
    baseStrength: 9445,
    maxPower: 33813,
    image: 'ninjacurry.png',
    ingredients: {"Greengrass Soybeans": 24, "Large Leek": 12, "Bean Sausage": 9, "Tasty Mushroom": 5}
  },
  {
    name: '"Dream Eater" Butter Curry',
    category: 'Curry',
    potSize: 55,
    basePower: 9010,
    baseStrength: 9010,
    maxPower: 32256,
    image: 'dreameaterbuttercurry.png',
    ingredients: {"Soft Potato": 18, "Snoozy Tomato": 15, "Soothing Cacao": 12, "Moomoo Milk": 10}
  },
  {
    name: 'Seed Bomb Naan and Curry',
    category: 'Curry',
    potSize: 39,
    basePower: 7950,
    baseStrength: 7950,
    maxPower: 28461,
    image: 'seedbombnaanandcurry.png',
    ingredients: {"Snackable Nuts": 15, "Plump Pumpkin": 12, "Greengrass Corn": 12}
  },
  {
    name: 'Grilled Tail Curry',
    category: 'Curry',
    potSize: 33,
    basePower: 7483,
    baseStrength: 7483,
    maxPower: 26789,
    image: 'grilledtailcurry.png',
    ingredients: {"Fiery Herb": 25, "Slowpoke Tail": 8}
  },
  {
    name: 'Spicy Leek Curry',
    category: 'Curry',
    potSize: 32,
    basePower: 5900,
    baseStrength: 5900,
    maxPower: 21122,
    image: 'spicyleekcurry.png',
    ingredients: {"Large Leek": 14, "Warming Ginger": 10, "Fiery Herb": 8}
  },
  {
    name: '"Dizzy Punch" Spicy Curry',
    category: 'Curry',
    potSize: 33,
    basePower: 5702,
    baseStrength: 5702,
    maxPower: 20413,
    image: 'dizzypunchspicycurry.png',
    ingredients: {"Rousing Coffee": 11, "Fiery Herb": 11, "Honey": 11}
  },
  {
    name: '"Limber" Corn Stew',
    category: 'Curry',
    potSize: 30,
    basePower: 4670,
    baseStrength: 4670,
    maxPower: 16719,
    image: 'limbercornstew.png',
    ingredients: {"Greengrass Corn": 14, "Moomoo Milk": 8, "Soft Potato": 8}
  },
  {
    name: '"Egg Bomb" Curry',
    category: 'Curry',
    potSize: 35,
    basePower: 4523,
    baseStrength: 4523,
    maxPower: 16192,
    image: 'eggbombcurry.png',
    ingredients: {"Honey": 12, "Fancy Apple": 11, "Fancy Egg": 8, "Soft Potato": 4}
  },
  {
    name: '"Spore" Mushroom Curry',
    category: 'Curry',
    potSize: 23,
    basePower: 4162,
    baseStrength: 4162,
    maxPower: 14900,
    image: 'sporemushroomcurry.png',
    ingredients: {"Tasty Mushroom": 14, "Soft Potato": 9}
  },
  {
    name: '"Bulk Up" Bean Curry',
    category: 'Curry',
    potSize: 26,
    basePower: 3274,
    baseStrength: 3274,
    maxPower: 11721,
    image: 'bulkupbeancurry.png',
    ingredients: {"Greengrass Soybeans": 12, "Bean Sausage": 6, "Fiery Herb": 4, "Fancy Egg": 4}
  },
  {
    name: 'Soft Potato Chowder',
    category: 'Curry',
    potSize: 22,
    basePower: 3181,
    baseStrength: 3181,
    maxPower: 11388,
    image: 'softpotatochowder.png',
    ingredients: {"Moomoo Milk": 10, "Soft Potato": 8, "Tasty Mushroom": 4}
  },
  {
    name: 'Melty Omelette Curry',
    category: 'Curry',
    potSize: 16,
    basePower: 2093,
    baseStrength: 2093,
    maxPower: 7493,
    image: 'meltyomelettecurry.png',
    ingredients: {"Fancy Egg": 10, "Snoozy Tomato": 6}
  },
  {
    name: '"Solar Power" Tomato Curry',
    category: 'Curry',
    potSize: 15,
    basePower: 2078,
    baseStrength: 2078,
    maxPower: 7439,
    image: 'solarpowertomatocurry.png',
    ingredients: {"Snoozy Tomato": 10, "Fiery Herb": 5}
  },
  {
    name: '"Drought" Katsu Curry',
    category: 'Curry',
    potSize: 15,
    basePower: 1941,
    baseStrength: 1941,
    maxPower: 6949,
    image: 'droughtkatsucurry.png',
    ingredients: {"Bean Sausage": 10, "Pure Oil": 5}
  },
  {
    name: 'Hearty Cheeseburger Curry',
    category: 'Curry',
    potSize: 16,
    basePower: 1910,
    baseStrength: 1910,
    maxPower: 6838,
    image: 'heartycheeseburgercurry.png',
    ingredients: {"Moomoo Milk": 8, "Bean Sausage": 8}
  },
  {
    name: 'Beanburger Curry',
    category: 'Curry',
    potSize: 7,
    basePower: 856,
    baseStrength: 856,
    maxPower: 3064,
    image: 'beanburgercurry.png',
    ingredients: {"Bean Sausage": 7}
  },
  {
    name: 'Mild Honey Curry',
    category: 'Curry',
    potSize: 7,
    basePower: 839,
    baseStrength: 839,
    maxPower: 3004,
    image: 'mildhoneycurry.png',
    ingredients: {"Honey": 7}
  },
  {
    name: 'Simple Chowder',
    category: 'Curry',
    potSize: 7,
    basePower: 814,
    baseStrength: 814,
    maxPower: 2914,
    image: 'simplechowder.png',
    ingredients: {"Moomoo Milk": 7}
  },
  {
    name: 'Fancy Apple Curry',
    category: 'Curry',
    potSize: 7,
    basePower: 748,
    baseStrength: 748,
    maxPower: 2678,
    image: 'fancyapplecurry.png',
    ingredients: {"Fancy Apple": 7}
  },

  // --------------------------------------------------------------------------
  // 2. SALADS (27 Recipes)
  // --------------------------------------------------------------------------
  {
    name: 'Grass Knot Salad Wrap',
    category: 'Salad',
    potSize: 121,
    basePower: 26350,
    baseStrength: 26350,
    maxPower: 94333,
    image: 'grassknotsaladwrap.png',
    ingredients: {"Snackable Nuts": 30, "Warming Ginger": 36, "Snoozy Tomato": 33, "Glossy Avocado": 22}
  },
  {
    name: '"Scald" Chunky Salad',
    category: 'Salad',
    potSize: 95,
    basePower: 25356,
    baseStrength: 25356,
    maxPower: 90774,
    image: 'scaldchunkysalad.png',
    ingredients: {"Soft Potato": 30, "Tasty Mushroom": 27, "Plump Pumpkin": 20, "Greengrass Corn": 18}
  },
  {
    name: '"Bulldoze" Guacamole and Chips',
    category: 'Salad',
    potSize: 105,
    basePower: 25162,
    baseStrength: 25162,
    maxPower: 90080,
    image: 'bulldozeguacamoleandchips.png',
    ingredients: {"Fiery Herb": 30, "Glossy Avocado": 28, "Greengrass Corn": 25, "Greengrass Soybeans": 22}
  },
  {
    name: '"Defiant" Coffee-Dressed Salad',
    category: 'Salad',
    potSize: 100,
    basePower: 20218,
    baseStrength: 20218,
    maxPower: 72380,
    image: 'defiantcoffeedressedsalad.png',
    ingredients: {"Rousing Coffee": 28, "Bean Sausage": 28, "Pure Oil": 22, "Soft Potato": 22}
  },
  {
    name: '"Apple Acid" Yogurt-Dressed Salad',
    category: 'Salad',
    potSize: 104,
    basePower: 19293,
    baseStrength: 19293,
    maxPower: 69069,
    image: 'appleacidyogurtdressedsalad.png',
    ingredients: {"Fancy Egg": 35, "Fancy Apple": 28, "Snoozy Tomato": 23, "Moomoo Milk": 18}
  },
  {
    name: '"Petal Blizzard" Layered Salad',
    category: 'Salad',
    potSize: 69,
    basePower: 11811,
    baseStrength: 11811,
    maxPower: 42283,
    image: 'petalblizzardlayeredsalad.png',
    ingredients: {"Fancy Egg": 25, "Pure Oil": 17, "Soft Potato": 15, "Bean Sausage": 12}
  },
  {
    name: 'Ninja Salad',
    category: 'Salad',
    potSize: 57,
    basePower: 11659,
    baseStrength: 11659,
    maxPower: 41739,
    image: 'ninjasalad.png',
    ingredients: {"Greengrass Soybeans": 19, "Large Leek": 15, "Tasty Mushroom": 12, "Warming Ginger": 11}
  },
  {
    name: 'Greengrass Salad',
    category: 'Salad',
    potSize: 62,
    basePower: 11393,
    baseStrength: 11393,
    maxPower: 40787,
    image: 'greengrasssalad.png',
    ingredients: {"Pure Oil": 22, "Greengrass Corn": 17, "Snoozy Tomato": 14, "Soft Potato": 9}
  },
  {
    name: '"Cross Chop" Salad',
    category: 'Salad',
    potSize: 56,
    basePower: 8755,
    baseStrength: 8755,
    maxPower: 31343,
    image: 'crosschopsalad.png',
    ingredients: {"Fancy Egg": 20, "Bean Sausage": 15, "Greengrass Corn": 11, "Snoozy Tomato": 10}
  },
  {
    name: 'Slowpoke Tail Pepper Salad',
    category: 'Salad',
    potSize: 35,
    basePower: 8169,
    baseStrength: 8169,
    maxPower: 29245,
    image: 'slowpoketailpeppersalad.png',
    ingredients: {"Pure Oil": 15, "Slowpoke Tail": 10, "Fiery Herb": 10}
  },
  {
    name: '"Calm Mind" Fruit Salad',
    category: 'Salad',
    potSize: 49,
    basePower: 7675,
    baseStrength: 7675,
    maxPower: 27477,
    image: 'calmmindfruitsalad.png',
    ingredients: {"Fancy Apple": 21, "Honey": 16, "Greengrass Corn": 12}
  },
  {
    name: 'Luscious Avocado Salad',
    category: 'Salad',
    potSize: 42,
    basePower: 7125,
    baseStrength: 7125,
    maxPower: 25508,
    image: 'lusciousavocadosalad.png',
    ingredients: {"Greengrass Soybeans": 18, "Glossy Avocado": 14, "Pure Oil": 10}
  },
  {
    name: '"Spore" Mushroom Salad',
    category: 'Salad',
    potSize: 33,
    basePower: 5859,
    baseStrength: 5859,
    maxPower: 20975,
    image: 'sporemushroomsalad.png',
    ingredients: {"Tasty Mushroom": 17, "Snoozy Tomato": 8, "Pure Oil": 8}
  },
  {
    name: '"Overheat" Ginger Salad',
    category: 'Salad',
    potSize: 35,
    basePower: 5225,
    baseStrength: 5225,
    maxPower: 18706,
    image: 'overheatgingersalad.png',
    ingredients: {"Fiery Herb": 17, "Warming Ginger": 10, "Snoozy Tomato": 8}
  },
  {
    name: '"Gluttony" Potato Salad',
    category: 'Salad',
    potSize: 36,
    basePower: 5040,
    baseStrength: 5040,
    maxPower: 18043,
    image: 'gluttonypotatosalad.png',
    ingredients: {"Soft Potato": 14, "Fancy Egg": 9, "Bean Sausage": 7, "Fancy Apple": 6}
  },
  {
    name: '"Contrary" Chocolate Meat Salad',
    category: 'Salad',
    potSize: 23,
    basePower: 3665,
    baseStrength: 3665,
    maxPower: 13121,
    image: 'contrarychocolatemeatsalad.png',
    ingredients: {"Soothing Cacao": 14, "Bean Sausage": 9}
  },
  {
    name: '"Water Veil" Tofu Salad',
    category: 'Salad',
    potSize: 24,
    basePower: 3113,
    baseStrength: 3113,
    maxPower: 11145,
    image: 'waterveiltofusalad.png',
    ingredients: {"Greengrass Soybeans": 15, "Snoozy Tomato": 9}
  },
  {
    name: '"Superpower" Extreme Salad',
    category: 'Salad',
    potSize: 23,
    basePower: 3046,
    baseStrength: 3046,
    maxPower: 10905,
    image: 'superpowerextremesalad.png',
    ingredients: {"Bean Sausage": 9, "Warming Ginger": 6, "Fancy Egg": 5, "Soft Potato": 3}
  },
  {
    name: 'Moomoo Caprese Salad',
    category: 'Salad',
    potSize: 23,
    basePower: 2942,
    baseStrength: 2942,
    maxPower: 10532,
    image: 'moomoocapresesalad.png',
    ingredients: {"Moomoo Milk": 12, "Snoozy Tomato": 6, "Pure Oil": 5}
  },
  {
    name: '"Immunity" Leek Salad',
    category: 'Salad',
    potSize: 15,
    basePower: 2845,
    baseStrength: 2845,
    maxPower: 10185,
    image: 'immunityleeksalad.png',
    ingredients: {"Large Leek": 10, "Warming Ginger": 5}
  },
  {
    name: '"Fury Attack" Corn Salad',
    category: 'Salad',
    potSize: 17,
    basePower: 2785,
    baseStrength: 2785,
    maxPower: 9970,
    image: 'furyattackcornsalad.png',
    ingredients: {"Greengrass Corn": 9, "Pure Oil": 8}
  },
  {
    name: 'Dazzling Apple Cheese Salad',
    category: 'Salad',
    potSize: 23,
    basePower: 2655,
    baseStrength: 2655,
    maxPower: 9505,
    image: 'dazzlingapplecheesesalad.png',
    ingredients: {"Fancy Apple": 15, "Moomoo Milk": 5, "Pure Oil": 3}
  },
  {
    name: '"Heat Wave" Tofu Salad',
    category: 'Salad',
    potSize: 16,
    basePower: 2114,
    baseStrength: 2114,
    maxPower: 7568,
    image: 'heatwavetofusalad.png',
    ingredients: {"Greengrass Soybeans": 10, "Fiery Herb": 6}
  },
  {
    name: '"Snow Cloak" Caesar Salad',
    category: 'Salad',
    potSize: 16,
    basePower: 1898,
    baseStrength: 1898,
    maxPower: 6795,
    image: 'snowcloakcaesarsalad.png',
    ingredients: {"Moomoo Milk": 10, "Bean Sausage": 6}
  },
  {
    name: 'Snoozy Tomato Salad',
    category: 'Salad',
    potSize: 8,
    basePower: 1045,
    baseStrength: 1045,
    maxPower: 3741,
    image: 'snoozytomatosalad.png',
    ingredients: {"Snoozy Tomato": 8}
  },
  {
    name: 'Bean Ham Salad',
    category: 'Salad',
    potSize: 8,
    basePower: 978,
    baseStrength: 978,
    maxPower: 3501,
    image: 'beanhamsalad.png',
    ingredients: {"Bean Sausage": 8}
  },
  {
    name: 'Fancy Apple Salad',
    category: 'Salad',
    potSize: 8,
    basePower: 855,
    baseStrength: 855,
    maxPower: 3061,
    image: 'fancyapplesalad.png',
    ingredients: {"Fancy Apple": 8}
  },

  // --------------------------------------------------------------------------
  // 3. DESSERTS & DRINKS (28 Recipes)
  // --------------------------------------------------------------------------
  {
    name: '"Honey Gather" Chocolate Waffles',
    category: 'Dessert',
    potSize: 115,
    basePower: 25484,
    baseStrength: 25484,
    maxPower: 91233,
    image: 'honeygatherchocolatewaffles.png',
    ingredients: {"Honey": 38, "Greengrass Corn": 28, "Pure Oil": 28, "Soothing Cacao": 21}
  },
  {
    name: '"Scary Face" Pancakes',
    category: 'Dessert',
    potSize: 103,
    basePower: 24354,
    baseStrength: 24354,
    maxPower: 87187,
    image: 'scaryfacepancakes.png',
    ingredients: {"Honey": 32, "Snoozy Tomato": 29, "Fancy Egg": 24, "Plump Pumpkin": 18}
  },
  {
    name: 'Clodsire Éclair',
    category: 'Dessert',
    potSize: 102,
    basePower: 20885,
    baseStrength: 20885,
    maxPower: 74768,
    image: 'clodsireeclair.png',
    ingredients: {"Soothing Cacao": 30, "Moomoo Milk": 26, "Rousing Coffee": 24, "Honey": 22}
  },
  {
    name: 'Slowpoke Tail Roll Cake',
    category: 'Dessert',
    potSize: 91,
    basePower: 19846,
    baseStrength: 19846,
    maxPower: 71049,
    image: 'slowpoketailrollcake.png',
    ingredients: {"Fancy Egg": 33, "Snackable Nuts": 26, "Greengrass Soybeans": 22, "Slowpoke Tail": 10}
  },
  {
    name: '"Zing Zap" Spiced Cola',
    category: 'Dessert',
    potSize: 87,
    basePower: 17494,
    baseStrength: 17494,
    maxPower: 62629,
    image: 'zingzapspicedcola.png',
    ingredients: {"Fancy Apple": 35, "Warming Ginger": 20, "Large Leek": 20, "Rousing Coffee": 12}
  },
  {
    name: '"Flower Gift" Macarons',
    category: 'Dessert',
    potSize: 77,
    basePower: 13834,
    baseStrength: 13834,
    maxPower: 49526,
    image: 'flowergiftmacarons.png',
    ingredients: {"Soothing Cacao": 25, "Fancy Egg": 25, "Honey": 17, "Moomoo Milk": 10}
  },
  {
    name: '"Teatime" Corn Scones',
    category: 'Dessert',
    potSize: 67,
    basePower: 10925,
    baseStrength: 10925,
    maxPower: 39112,
    image: 'teatimecornscones.png',
    ingredients: {"Fancy Apple": 20, "Warming Ginger": 20, "Greengrass Corn": 18, "Moomoo Milk": 9}
  },
  {
    name: '"Leaf Tornado" Smoothie',
    category: 'Dessert',
    potSize: 48,
    basePower: 8165,
    baseStrength: 8165,
    maxPower: 29231,
    image: 'leaftornadosmoothie.png',
    ingredients: {"Glossy Avocado": 18, "Snoozy Tomato": 16, "Moomoo Milk": 14}
  },
  {
    name: 'Jigglypuff\'s Fruity Flan',
    category: 'Dessert',
    potSize: 55,
    basePower: 7594,
    baseStrength: 7594,
    maxPower: 27187,
    image: 'jigglypuffsfruityflan.png',
    ingredients: {"Honey": 20, "Fancy Egg": 15, "Moomoo Milk": 10, "Fancy Apple": 10}
  },
  {
    name: '"Mold Breaker" Corn Tiramisu',
    category: 'Dessert',
    potSize: 40,
    basePower: 7125,
    baseStrength: 7125,
    maxPower: 25508,
    image: 'moldbreakercorntiramisu.png',
    ingredients: {"Rousing Coffee": 14, "Greengrass Corn": 14, "Moomoo Milk": 12}
  },
  {
    name: '"Early Bird" Coffee Jelly',
    category: 'Dessert',
    potSize: 42,
    basePower: 6793,
    baseStrength: 6793,
    maxPower: 24319,
    image: 'earlybirdcoffeejelly.png',
    ingredients: {"Rousing Coffee": 16, "Moomoo Milk": 14, "Honey": 12}
  },
  {
    name: '"Explosion" Popcorn',
    category: 'Dessert',
    potSize: 36,
    basePower: 6048,
    baseStrength: 6048,
    maxPower: 21652,
    image: 'explosionpopcorn.png',
    ingredients: {"Greengrass Corn": 15, "Pure Oil": 14, "Moomoo Milk": 7}
  },
  {
    name: '"Huge Power" Soy Donuts',
    category: 'Dessert',
    potSize: 35,
    basePower: 5547,
    baseStrength: 5547,
    maxPower: 19858,
    image: 'hugepowersoydonuts.png',
    ingredients: {"Greengrass Soybeans": 16, "Pure Oil": 12, "Soothing Cacao": 7}
  },
  {
    name: '"Neroli\'s" Restorative Tea',
    category: 'Dessert',
    potSize: 35,
    basePower: 4998,
    baseStrength: 4998,
    maxPower: 17893,
    image: 'nerolisrestorativetea.png',
    ingredients: {"Warming Ginger": 11, "Fancy Apple": 15, "Tasty Mushroom": 9}
  },
  {
    name: '"Steadfast" Ginger Cookies',
    category: 'Dessert',
    potSize: 35,
    basePower: 4921,
    baseStrength: 4921,
    maxPower: 17617,
    image: 'steadfastgingercookies.png',
    ingredients: {"Honey": 14, "Warming Ginger": 12, "Soothing Cacao": 5, "Fancy Egg": 4}
  },
  {
    name: '"Lovely Kiss" Smoothie',
    category: 'Dessert',
    potSize: 35,
    basePower: 4734,
    baseStrength: 4734,
    maxPower: 16948,
    image: 'lovelykisssmoothie.png',
    ingredients: {"Fancy Apple": 11, "Moomoo Milk": 9, "Honey": 7, "Soothing Cacao": 8}
  },
  {
    name: '"Petal Dance" Chocolate Tart',
    category: 'Dessert',
    potSize: 22,
    basePower: 3314,
    baseStrength: 3314,
    maxPower: 11864,
    image: 'petaldancechocolatetart.png',
    ingredients: {"Soothing Cacao": 11, "Fancy Apple": 11}
  },
  {
    name: '"Sweet Scent" Chocolate Cake',
    category: 'Dessert',
    potSize: 24,
    basePower: 3280,
    baseStrength: 3280,
    maxPower: 11742,
    image: 'sweetscentchocolatecake.png',
    ingredients: {"Honey": 9, "Soothing Cacao": 8, "Moomoo Milk": 7}
  },
  {
    name: '"Hustle" Protein Smoothie',
    category: 'Dessert',
    potSize: 23,
    basePower: 3198,
    baseStrength: 3198,
    maxPower: 11449,
    image: 'hustleproteinsmoothie.png',
    ingredients: {"Greengrass Soybeans": 15, "Soothing Cacao": 8}
  },
  {
    name: 'Big Malasada',
    category: 'Dessert',
    potSize: 23,
    basePower: 2927,
    baseStrength: 2927,
    maxPower: 10479,
    image: 'bigmalasada.png',
    ingredients: {"Pure Oil": 10, "Moomoo Milk": 7, "Honey": 6}
  },
  {
    name: '"Stalwart" Vegetable Juice',
    category: 'Dessert',
    potSize: 16,
    basePower: 2062,
    baseStrength: 2062,
    maxPower: 7382,
    image: 'stalwartvegetablejuice.png',
    ingredients: {"Snoozy Tomato": 9, "Fancy Apple": 7}
  },
  {
    name: '"Cloud Nine" Soy Cake',
    category: 'Dessert',
    potSize: 15,
    basePower: 1923,
    baseStrength: 1923,
    maxPower: 6884,
    image: 'cloudninesoycake.png',
    ingredients: {"Fancy Egg": 8, "Greengrass Soybeans": 7}
  },
  {
    name: '"Ember" Ginger Tea',
    category: 'Dessert',
    potSize: 16,
    basePower: 1913,
    baseStrength: 1913,
    maxPower: 6849,
    image: 'embergingertea.png',
    ingredients: {"Warming Ginger": 9, "Fancy Apple": 7}
  },
  {
    name: 'Fluffy Sweet Potatoes',
    category: 'Dessert',
    potSize: 14,
    basePower: 1907,
    baseStrength: 1907,
    maxPower: 6827,
    image: 'fluffysweetpotatoes.png',
    ingredients: {"Soft Potato": 9, "Moomoo Milk": 5}
  },
  {
    name: 'Lucky Chant Apple Pie',
    category: 'Dessert',
    potSize: 16,
    basePower: 1748,
    baseStrength: 1748,
    maxPower: 6258,
    image: 'luckychantapplepie.png',
    ingredients: {"Fancy Apple": 12, "Moomoo Milk": 4}
  },
  {
    name: '"Craft" Soda Pop',
    category: 'Dessert',
    potSize: 9,
    basePower: 1079,
    baseStrength: 1079,
    maxPower: 3863,
    image: 'craftsodapop.png',
    ingredients: {"Honey": 9}
  },
  {
    name: 'Fancy Apple Juice',
    category: 'Dessert',
    potSize: 8,
    basePower: 855,
    baseStrength: 855,
    maxPower: 3061,
    image: 'fancyapplejuice.png',
    ingredients: {"Fancy Apple": 8}
  },
  {
    name: 'Warm Moomoo Milk',
    category: 'Dessert',
    potSize: 7,
    basePower: 814,
    baseStrength: 814,
    maxPower: 2914,
    image: 'warmmoomoomilk.png',
    ingredients: {"Moomoo Milk": 7}
  }
];

// Attach to window object for browser access
if (typeof window !== "undefined") {
  window.RECIPES_DATA = RECIPES_DATA;
  window.RECIPE_LEVEL_BONUSES = RECIPE_LEVEL_BONUSES;
  window.getRecipeLevelBonus = getRecipeLevelBonus;
  window.calcRecipePowerAtLevel = calcRecipePowerAtLevel;
}
if (typeof globalThis !== "undefined") {
  globalThis.RECIPES_DATA = RECIPES_DATA;
  globalThis.RECIPE_LEVEL_BONUSES = RECIPE_LEVEL_BONUSES;
  globalThis.getRecipeLevelBonus = getRecipeLevelBonus;
  globalThis.calcRecipePowerAtLevel = calcRecipePowerAtLevel;
}
if (typeof self !== "undefined") {
  self.RECIPES_DATA = RECIPES_DATA;
  self.RECIPE_LEVEL_BONUSES = RECIPE_LEVEL_BONUSES;
  self.getRecipeLevelBonus = getRecipeLevelBonus;
  self.calcRecipePowerAtLevel = calcRecipePowerAtLevel;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    RECIPES_DATA,
    RECIPE_LEVEL_BONUSES,
    getRecipeLevelBonus,
    calcRecipePowerAtLevel
  };
}