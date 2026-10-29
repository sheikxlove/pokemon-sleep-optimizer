// ============================================================================
// src/excelParser.js
// 4. ROBUST NULL-SAFE EXCEL FILE PARSER
// ============================================================================

import { globalData, setGlobalData } from './state.js?v=6';
import { renderApp, renderIngredientIconGrid, setupTableSortListeners } from './ui.js?v=6';

export function handleFileSelect(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (evt) {
    try {
      const data = new Uint8Array(evt.target.result);
      const workbook = window.XLSX.read(data, { type: 'array' });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawData = window.XLSX.utils.sheet_to_json(worksheet);

      if (!rawData || rawData.length === 0) return alert("No data found.");

      const cleanedData = rawData.map(row => {
        const cleaned = {};
        Object.keys(row).forEach(key => {
          if (key) cleaned[key.trim()] = row[key];
        });
        return cleaned;
      });
      
      setGlobalData(cleanedData);

      const uploadStatus = document.getElementById('upload-status');
      if (uploadStatus) uploadStatus.textContent = `✅ Loaded ${cleanedData.length} rows.`;
      
      renderApp();
      renderIngredientIconGrid();
      setupTableSortListeners();
    } catch (err) { 
      console.error(err); 
      alert("Error reading Excel file."); 
    }
  };
  reader.readAsArrayBuffer(file);
}

export function getVal(mon, keyName) {
  if (!mon || !keyName) return undefined;

  const targetKey = keyName.trim().toLowerCase();

  // Fallback for missing Ingredient A/B/C if mon.ingredients array exists
  if (targetKey === 'ingredient a' && mon.ingredients && mon.ingredients[0]) {
    return typeof mon.ingredients[0] === 'object' ? mon.ingredients[0].name || mon.ingredients[0].id : mon.ingredients[0];
  }
  if (targetKey === 'ingredient b' && mon.ingredients && mon.ingredients[1]) {
    return typeof mon.ingredients[1] === 'object' ? mon.ingredients[1].name || mon.ingredients[1].id : mon.ingredients[1];
  }
  if (targetKey === 'ingredient c' && mon.ingredients && mon.ingredients[2]) {
    return typeof mon.ingredients[2] === 'object' ? mon.ingredients[2].name || mon.ingredients[2].id : mon.ingredients[2];
  }

  const foundKey = Object.keys(mon).find(k => k.trim().toLowerCase() === targetKey);
  const val = foundKey ? mon[foundKey] : undefined;
  
  if (val === null || val === undefined || (typeof val === 'number' && isNaN(val))) return undefined;
  return val;
}

export function slugify(text) {
  return text ? text.toString().toLowerCase().trim().replace(/[^a-z0-9]/g, '') : 'default';
}

export function getSpriteFromMonData(mon) {
  const rawDex = getVal(mon, 'National Dex #') || getVal(mon, 'Dex');
  if (rawDex) {
    const dexNum = String(rawDex).trim().replace(/[^0-9]/g, '');
    if (dexNum) return `assets/pokemon/${dexNum.padStart(3, '0')}.png`;
  }
  return `assets/pokemon/${slugify(getVal(mon, 'Pokemon') || 'default')}.png`;
}

export function formatTime(hours) {
  if (hours === Infinity) return "Shortfall (Missing)";
  const d = Math.floor(hours / 24);
  const h = Math.floor(hours % 24);
  const m = Math.round((hours % 1) * 60);
  return d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`;
}

export function getYield(mon, targetName) {
  let sum = 0;
  ['Ingredient A', 'Ingredient B', 'Ingredient C'].forEach(k => {
    if (getVal(mon, k) === targetName) {
      const amtKey = k.replace('Ingredient', 'Amount');
      sum += parseFloat(getVal(mon, amtKey)) || 0;
    }
  });
  return sum;
}

export function getCurrentRoster() {
  if (!globalData || !Array.isArray(globalData)) return [];

  const currentEntries = [];
  const nonCurrentEntries = [];

  globalData.forEach(mon => {
    const status = (getVal(mon, 'Status') || 'Current').toString().trim().toLowerCase();
    if (status === 'current') {
      currentEntries.push(mon);
    } else {
      nonCurrentEntries.push(mon);
    }
  });

  const roster = [...currentEntries];

  if (nonCurrentEntries.length > 0) {
    const currentKeys = new Set(
      currentEntries.map(m => {
        const nick = (getVal(m, 'Nickname') || getVal(m, 'Pokemon') || '').toString().trim().toLowerCase();
        const species = (getVal(m, 'Pokemon') || '').toString().trim().toLowerCase();
        return species + ':::' + nick;
      })
    );

    nonCurrentEntries.forEach(mon => {
      const nick = (getVal(mon, 'Nickname') || getVal(mon, 'Pokemon') || '').toString().trim().toLowerCase();
      const species = (getVal(mon, 'Pokemon') || '').toString().trim().toLowerCase();
      const key = species + ':::' + nick;
      if (!currentKeys.has(key)) {
        roster.push(mon);
        currentKeys.add(key);
      }
    });
  }

  return roster;
}

export async function handleFactoryReset() {
  if (!confirm("Are you sure you want to hard reset to the default roster? This will overwrite your current data.")) return;
  
  try {
    const response = await fetch('roster.xlsx');
    if (!response.ok) throw new Error("Could not find default roster.xlsx");
    
    const arrayBuffer = await response.arrayBuffer();
    const data = new Uint8Array(arrayBuffer);
    const workbook = window.XLSX.read(data, { type: 'array' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawData = window.XLSX.utils.sheet_to_json(worksheet);

    if (!rawData || rawData.length === 0) throw new Error("Default data is empty.");

    const cleanedData = rawData.map(row => {
      const cleaned = {};
      Object.keys(row).forEach(key => {
        if (key) cleaned[key.trim()] = row[key];
      });
      return cleaned;
    });
    
    setGlobalData(cleanedData);
    alert("Successfully reset to default roster.");
    renderApp();
    renderIngredientIconGrid();
    setupTableSortListeners();
  } catch (err) {
    console.error(err);
    alert("Error performing factory reset: " + err.message);
  }
}
