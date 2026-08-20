const fs = require('fs');

// Read Grok's file
let grokContent = fs.readFileSync('Pokemon Information.js', 'utf8');
// Convert to parseable JSON by evaluating it
grokContent = grokContent.replace('const POKEMON_DATABASE =', 'module.exports =');
fs.writeFileSync('temp_grok.js', grokContent);

const grokData = require('./temp_grok.js');

// Read Original File
let dbContent = fs.readFileSync('src/pokemonData.js', 'utf8');
const match = dbContent.match(/export const POKEMON_BASE_STATS = (\{[\s\S]*\});/);

if (!match) {
    console.error("Could not find POKEMON_BASE_STATS in src/pokemonData.js");
    process.exit(1);
}

let db;
try {
    db = JSON.parse(match[1]);
} catch (e) {
    // If it's not strictly JSON (has trailing commas, etc), eval it
    db = eval('(' + match[1] + ')');
}

// Merge
let updated = 0;
for (const grokKey in grokData) {
    const g = grokData[grokKey];
    
    // Find matching key in DB (it could be lowercase, or different formatting like "mime_jr")
    let targetKey = Object.keys(db).find(k => db[k].dex === g.pokedexNumber || db[k].id === g.pokedexNumber || k.toLowerCase() === grokKey.toLowerCase());
    
    if (!targetKey && g.pokedexNumber) {
        // Create if missing?
        targetKey = grokKey.toLowerCase().replace(/[^a-z0-9]/g, '_');
        db[targetKey] = { id: g.pokedexNumber };
    }
    
    if (targetKey) {
        let t = db[targetKey];
        t.name = grokKey;
        t.dex = g.pokedexNumber;
        t.sleep_type = g.sleepType;
        t.specialty = g.specialty;
        t.berry = g.berryType ? g.berryType.replace(' Berry', '') : t.berry;
        t.base_freq_s = g.helpFrequency;
        t.base_inventory = g.baseCarryLimit;
        t.base_ing_rate = g.baseIngredientDropRate;
        t.base_skill_rate = g.baseSkillTriggerRate;
        t.pity_proc_count = g.pityProcHelpCountLimit;
        t.main_skill = g.mainSkill;
        
        // Map ingredientPools to ingredients
        if (g.ingredientPools) {
            t.ingredients = {
                lvl1: g.ingredientPools.lv1 || [],
                lvl30: g.ingredientPools.lv30 || [],
                lvl60: g.ingredientPools.lv60 || []
            };
            // Delete old ingredientSlots to avoid duplication
            delete t.ingredientSlots;
        }
        
        updated++;
    }
}

const newJson = JSON.stringify(db, null, 2);
const newContent = dbContent.substring(0, match.index) + 
                   'export const POKEMON_BASE_STATS = ' + newJson + ';\n' + 
                   dbContent.substring(match.index + match[0].length);

fs.writeFileSync('src/pokemonData.js', newContent);
console.log(`Merged ${updated} Pokemon from Grok's file into src/pokemonData.js!`);
fs.unlinkSync('temp_grok.js');
