import math

# Drampa stats
base_freq_s = 3500
base_ing_rate = 0.294
base_skill_rate = 0.046
level = 50
nature = "Brave"
subskills = []

# calcFrequency
lvlMult = 1 - ((level - 1) * 0.002)
natureMult = 0.9 # Brave
subBonus = 0
frequency = base_freq_s * lvlMult * natureMult * (1 - subBonus)
print("frequency:", frequency)

# helpsPerDay
SECONDS_IN_DAY = 86400
ENERGY_FACTOR = 2.2222
helpsPerDay = (SECONDS_IN_DAY / frequency) * ENERGY_FACTOR
print("helpsPerDay:", helpsPerDay)

# calcIngRate
nature_ing_mult = 1.0 # Brave
bonus = 0
ingRate = base_ing_rate * nature_ing_mult * (1 + bonus)
print("ingRate:", ingRate)

# berry math
baseBerryStr = 25 # Yache not in dict
berryStrength = max(baseBerryStr, round(baseBerryStr * math.pow(1.025, level - 1)))
totalBerryPerHelp = 1
helpsWithBerry = helpsPerDay * (1 - ingRate)
totalBerries = helpsWithBerry * totalBerryPerHelp
dailyBerryStrength = totalBerries * berryStrength
print("dailyBerryStrength:", dailyBerryStrength)

# ing yields
unlockedSlots = 2
helpsWithIng = helpsPerDay * ingRate
helpsPerSlot = helpsWithIng / unlockedSlots

ingYields = {}
ingYields["Greengrass Soybeans"] = helpsPerSlot * 2
ingYields["Greengrass Soybeans"] += helpsPerSlot * 5

dailyIngredientStrength = 0
for name, amt in ingYields.items():
    dailyIngredientStrength += amt * 90 # fallback
print("dailyIngredientStrength:", dailyIngredientStrength)

# skill strength
dailySkillStrength = 0
print("dailySkillStrength:", dailySkillStrength)

totalStr = dailyBerryStrength + dailyIngredientStrength + dailySkillStrength
print("totalStr:", totalStr)
