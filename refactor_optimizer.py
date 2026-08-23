import re

with open('src/ui.js', 'r', encoding='utf-8') as f:
    ui_code = f.read()

ui_code = ui_code.replace("const bestTeam = findOptimalTeam(roster, targetCategory, atgLockedSlots);", "const bestTeam = findOptimalTeam(roster, atgConfig, atgLockedSlots);")
with open('src/ui.js', 'w', encoding='utf-8') as f:
    f.write(ui_code)


with open('src/optimizer.js', 'r', encoding='utf-8') as f:
    opt_code = f.read()

# Replace findOptimalTeam definition
old_def = """export function findOptimalTeam(roster, targetCategory = 'Any', lockedSlots = []) {"""
new_def = """export function findOptimalTeam(roster, config, lockedSlots = []) {"""
opt_code = opt_code.replace(old_def, new_def)

# Replace candidates evaluation
old_eval = """      const res = calcProduction(
        getVal(mon, 'Pokemon'), getVal(mon, 'Level'), getVal(mon, 'Nature'),
        getVal(mon, 'Subskills') ? JSON.parse(getVal(mon, 'Subskills')) : [],
        getVal(mon, 'Ingredient B'), getVal(mon, 'Ingredient C'),
        parseInt(getVal(mon, 'Evolutions')) || 0, parseInt(getVal(mon, 'Skill Seeds')) || 0,
        getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients
      );"""

new_eval = """      const res = calcProduction(
        getVal(mon, 'Pokemon'), getVal(mon, 'Level'), getVal(mon, 'Nature'),
        getVal(mon, 'Subskills') ? JSON.parse(getVal(mon, 'Subskills')) : [],
        getVal(mon, 'Ingredient B'), getVal(mon, 'Ingredient C'),
        parseInt(getVal(mon, 'Evolutions')) || 0, parseInt(getVal(mon, 'Skill Seeds')) || 0,
        config.favoriteBerries, config.areaBonus, config.maxSkillSeeds, null
      );"""
opt_code = opt_code.replace(old_eval, new_eval)

# Inner loop eval
old_eval2 = """       const res = calcProduction(
        getVal(mon, 'Pokemon'), getVal(mon, 'Level'), getVal(mon, 'Nature'),
        getVal(mon, 'Subskills') ? JSON.parse(getVal(mon, 'Subskills')) : [],
        getVal(mon, 'Ingredient B'), getVal(mon, 'Ingredient C'),
        parseInt(getVal(mon, 'Evolutions')) || 0, parseInt(getVal(mon, 'Skill Seeds')) || 0,
        getActiveFavoriteBerries(), currentAreaBonus, isMaxSkillInvestment, activeMealIngredients,
        teamContext
      );"""
new_eval2 = """       const res = calcProduction(
        getVal(mon, 'Pokemon'), getVal(mon, 'Level'), getVal(mon, 'Nature'),
        getVal(mon, 'Subskills') ? JSON.parse(getVal(mon, 'Subskills')) : [],
        getVal(mon, 'Ingredient B'), getVal(mon, 'Ingredient C'),
        parseInt(getVal(mon, 'Evolutions')) || 0, parseInt(getVal(mon, 'Skill Seeds')) || 0,
        config.favoriteBerries, config.areaBonus, config.maxSkillSeeds, null,
        teamContext
      );"""
opt_code = opt_code.replace(old_eval2, new_eval2)

# Now to replace the teamYields evaluation at the end of the combo loop
# The loop ends with:
#      Object.keys(res.ingYields).forEach(ing => {
#        teamYields[ing] = (teamYields[ing] || 0) + res.ingYields[ing];
#      });
#    });
#
#    // Score heuristics
#    const mealScore = ...

old_score_regex = r"// Score heuristics.*?if \(totalScore > bestTeam\.score\) \{"
new_score = """// Score recipes precisely
    let recipeDishPower = 0;
    let surplusIngredientStrength = 0;
    const availableIngs = { ...teamYields };
    const activeMeals = [config.meals[1], config.meals[2], config.meals[3]].filter(m => m !== null);
    
    // Evaluate if recipes can be fully completed
    activeMeals.forEach(m => {
       let canMake = true;
       Object.keys(m.ingredients).forEach(ing => {
         const prettyIng = ing.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
         if ((availableIngs[prettyIng] || 0) < m.ingredients[ing]) canMake = false;
       });
       
       if (canMake) {
         recipeDishPower += (m.maxPower || m.basePower || 0);
         Object.keys(m.ingredients).forEach(ing => {
            const prettyIng = ing.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
            availableIngs[prettyIng] -= m.ingredients[ing];
         });
       }
    });

    // Surplus gives raw strength
    Object.keys(availableIngs).forEach(ing => {
       surplusIngredientStrength += availableIngs[ing] * (INGREDIENT_BASE_STRENGTH[ing] || 100);
    });

    totalScore += recipeDishPower;
    totalScore += surplusIngredientStrength;
    
    if (totalScore > bestTeam.score) {"""

import re
opt_code = re.sub(old_score_regex, new_score, opt_code, flags=re.DOTALL)


with open('src/optimizer.js', 'w', encoding='utf-8') as f:
    f.write(opt_code)

print("Optimizer and UI call refactored.")
