const fs = require('fs');
const statePath = 'src/state.js';
let content = fs.readFileSync(statePath, 'utf8');

const newLoadRoster = `export async function loadRoster() {
  let saved = localStorage.getItem('pkmn_sleep_roster');
  if (!saved) {
    try {
      const res = await fetch('pokemonPersonalRoster.json');
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          saved = JSON.stringify(data);
          localStorage.setItem('pkmn_sleep_roster', saved);
        }
      }
    } catch(e) {
      console.log('No static json found');
    }
  }
  
  if (saved) {
    try {
      globalData = JSON.parse(saved);
    } catch (e) {
      console.error("Failed to parse saved roster", e);
      globalData = [];
    }
  } else {
    globalData = [];
  }
}`;

content = content.replace(/export function loadRoster\(\) \{[\s\S]*?\}\n/, newLoadRoster + '\n');
fs.writeFileSync(statePath, content);
