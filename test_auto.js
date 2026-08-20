import { POKEMON_BASE_STATS } from './src/pokemonData.js';
import { calcProduction } from './src/calculator.js';

console.log("Stats found:", !!POKEMON_BASE_STATS["Pikachu"]);
try {
  const sim = calcProduction("Pikachu", 30, "Hardy", [], null, null, 0, 0);
  console.log("Sim total berries:", sim.totalBerries);
} catch (e) {
  console.error("Error:", e);
}
