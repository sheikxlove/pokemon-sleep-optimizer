import re

with open('src/ui.js', 'r', encoding='utf-8') as f:
    ui = f.read()

# Add BERRY_DATA import
if 'import { BERRY_DATA }' not in ui:
    # Find the imports section and add it
    ui = ui.replace(
        "import { POKEMON_BASE_STATS, getPokemonStats, MAIN_SKILLS_DB } from \"./pokemonData.js?v=20\";",
        "import { POKEMON_BASE_STATS, getPokemonStats, MAIN_SKILLS_DB } from \"./pokemonData.js?v=20\";\nimport { BERRY_DATA } from './berryData.js?v=20';"
    )

# Replace window.BERRY_DATA usage
ui = ui.replace("if (!grid || !window.BERRY_DATA) return;", "if (!grid) return;")
ui = ui.replace("window.BERRY_DATA.forEach(b => {", "Object.values(BERRY_DATA).forEach(b => {")
ui = ui.replace("window.BERRY_DATA.map(b => {", "Object.values(BERRY_DATA).map(b => {")

with open('src/ui.js', 'w', encoding='utf-8') as f:
    f.write(ui)

print("Berry bug fixed.")
