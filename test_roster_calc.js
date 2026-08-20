import fs from 'fs';
import { calcProduction } from './src/calculator.js';
import { getPokemonStats } from './src/pokemonData.js';

const roster = JSON.parse(fs.readFileSync('pokemonPersonalRoster.json', 'utf8'));
roster.forEach(mon => {
  try {
    const stats = getPokemonStats(mon.Pokemon);
    if (!stats) return;
    const lvl = parseInt(mon['Level']) || 30;
    const nature = mon['Nature'] || 'Hardy';
    const evos = parseInt(mon['Evolutions']) || 0;
    const seeds = parseInt(mon['Skill Seeds']) || 0;
    let subskills = [];
    try { subskills = JSON.parse(mon['Subskills']); } catch (e) {}
    calcProduction(stats.name, lvl, nature, subskills, mon['Ingredient B'], mon['Ingredient C'], evos, seeds);
  } catch (e) {
    console.log("ERROR ON MON:", mon.Pokemon, e);
  }
});
console.log("Done testing");
