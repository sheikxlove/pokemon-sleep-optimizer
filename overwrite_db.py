import re
import json

# 1. Read Grok's source of truth
with open("Pokemon Information.js", "r") as f:
    text = f.read()

text = text.replace('const POKEMON_DATABASE =', '')
text = text.replace('module.exports = { POKEMON_DATABASE };', '')
text = text.strip()
if text.endswith(';'):
    text = text[:-1]

# Add quotes to keys
text = re.sub(r'([{,]\s*)([a-zA-Z0-9_]+)\s*:', r'\1"\2":', text)
text = re.sub(r',\s*}', '}', text)
text = re.sub(r',\s*]', ']', text)

try:
    grokData = json.loads(text)
except Exception as e:
    print("Failed to parse Grok data:", e)
    exit(1)

# 2. Build entirely new dictionary
new_db = {}
for original_name, g in grokData.items():
    key = original_name.lower().replace(' ', '_').replace('-', '_').replace('.', '')
    
    berry = g.get('berryType', '')
    if berry.endswith(' Berry'):
        berry = berry[:-6]
        
    pools = g.get('ingredientPools', {})
        
    entry = {
        "id": g.get("pokedexNumber"),
        "dex": g.get("pokedexNumber"),
        "name": original_name,
        "specialty": g.get("specialty"),
        "berry": berry,
        "base_freq_s": g.get("helpFrequency"),
        "base_ing_rate": g.get("baseIngredientDropRate"),
        "base_skill_rate": g.get("baseSkillTriggerRate"),
        "base_inventory": g.get("baseCarryLimit"),
        "sleep_type": g.get("sleepType"),
        "pity_proc_count": g.get("pityProcHelpCountLimit"),
        "main_skill": g.get("mainSkill"),
        "ingredients": {
            "lvl1": pools.get("lv1", []),
            "lvl30": pools.get("lv30", []),
            "lvl60": pools.get("lv60", [])
        }
    }
    
    new_db[key] = entry

# 3. Overwrite pokemonData.js completely
new_json = json.dumps(new_db, indent=2)
output_js = f"""// ============================================================================
// src/pokemonData.js
// Sourced from Pokemon Information.js (Grok Data)
// ============================================================================

export const POKEMON_BASE_STATS = {new_json};

export function getPokemonStats(name) {{
  if (!name) return null;
  const key = name.toLowerCase().replace(/ /g, '_').replace(/-/g, '_').replace(/\\./g, '');
  return POKEMON_BASE_STATS[key] || POKEMON_BASE_STATS[name.toLowerCase()];
}}
"""

with open("src/pokemonData.js", "w") as f:
    f.write(output_js)

print(f"Completely rebuilt src/pokemonData.js with {len(new_db)} Pokemon from Grok's file!")
