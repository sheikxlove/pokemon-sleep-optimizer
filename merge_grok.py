import re
import json

with open("Pokemon Information.js", "r") as f:
    text = f.read()

# Clean up JS boilerplate
text = text.replace('const POKEMON_DATABASE =', '')
text = text.replace('module.exports = { POKEMON_DATABASE };', '')
text = text.strip()
if text.endswith(';'):
    text = text[:-1]

# Add quotes to unquoted keys
text = re.sub(r'([{,]\s*)([a-zA-Z0-9_]+)\s*:', r'\1"\2":', text)

# Remove trailing commas
text = re.sub(r',\s*}', '}', text)
text = re.sub(r',\s*]', ']', text)

try:
    grokData = json.loads(text)
except Exception as e:
    print("JSON Decode Error:", e)
    import traceback
    traceback.print_exc()
    exit(1)

with open("src/pokemonData.js", "r") as f:
    dbContent = f.read()

match = re.search(r'export const POKEMON_BASE_STATS = (\{[\s\S]*?\});\n', dbContent)
if not match:
    match = re.search(r'export const POKEMON_BASE_STATS = (\{[\s\S]*\});', dbContent)

try:
    db = json.loads(match.group(1))
except Exception as e:
    print("Failed to load DB JSON:", e)
    exit(1)

updated = 0
for grokKey, g in grokData.items():
    targetKey = None
    for k, v in db.items():
        if v.get('dex') == g.get('pokedexNumber') or v.get('id') == g.get('pokedexNumber') or k.lower() == grokKey.lower():
            targetKey = k
            break
            
    if targetKey:
        t = db[targetKey]
        t['name'] = grokKey
        t['dex'] = g.get('pokedexNumber')
        t['sleep_type'] = g.get('sleepType')
        t['specialty'] = g.get('specialty')
        if 'berryType' in g:
            t['berry'] = g['berryType'].replace(' Berry', '')
        t['base_freq_s'] = g.get('helpFrequency')
        t['base_inventory'] = g.get('baseCarryLimit')
        t['base_ing_rate'] = g.get('baseIngredientDropRate')
        t['base_skill_rate'] = g.get('baseSkillTriggerRate')
        t['pity_proc_count'] = g.get('pityProcHelpCountLimit')
        t['main_skill'] = g.get('mainSkill')
        
        if 'ingredientPools' in g:
            pools = g['ingredientPools']
            t['ingredients'] = {
                'lvl1': pools.get('lv1', []),
                'lvl30': pools.get('lv30', []),
                'lvl60': pools.get('lv60', [])
            }
            if 'ingredientSlots' in t:
                del t['ingredientSlots']
                
        updated += 1

newJson = json.dumps(db, indent=2)
newContent = dbContent[:match.start(1)] + newJson + dbContent[match.end(1):]

with open("src/pokemonData.js", "w") as f:
    f.write(newContent)

print(f"Merged {updated} Pokemon from Grok's file!")
