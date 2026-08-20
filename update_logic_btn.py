import re

with open('ui_modal_logic.js', 'r', encoding='utf-8') as f:
    js = f.read()

# Replace window._EVO_MAP with EVOLUTION_FAMILY_MAP
js = js.replace('window._EVO_MAP', 'EVOLUTION_FAMILY_MAP')

# Add button click logic for evo-btn and seed-btn
btn_logic = """
  // Evo buttons
  document.querySelectorAll('.evo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.evo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateAddMonPreview();
    });
  });
  
  // Seed buttons
  document.querySelectorAll('.seed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.seed-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateAddMonPreview();
    });
  });
  
  // Input listeners
"""

js = re.sub(r'  // Input listeners', btn_logic, js, flags=re.DOTALL)

# Update `updateAddMonPreview` to read from the active buttons instead of the number inputs
preview_replacement = """export function updateAddMonPreview() {
  const species = document.getElementById('add-mon-species').value.trim();
  const level = parseInt(document.getElementById('add-mon-level').value) || 30;
  
  const evoBtn = document.querySelector('.evo-btn.active');
  const evos = evoBtn ? parseInt(evoBtn.dataset.val) : 0;
  
  const seedBtn = document.querySelector('.seed-btn.active');
  const seeds = seedBtn ? parseInt(seedBtn.dataset.val) : 0;
"""

js = re.sub(r'export function updateAddMonPreview\(\) \{.*?(?=  const stats = getPokemonStats\(species\);)', preview_replacement, js, flags=re.DOTALL)

# Update `handleSaveNewMon` to read from active buttons too
save_replacement = """  const level = parseInt(document.getElementById('add-mon-level').value) || 30;
  
  const evoBtn = document.querySelector('.evo-btn.active');
  const evos = evoBtn ? parseInt(evoBtn.dataset.val) : 0;
  
  const seedBtn = document.querySelector('.seed-btn.active');
  const seeds = seedBtn ? parseInt(seedBtn.dataset.val) : 0;
"""

js = re.sub(r'  const level = parseInt\(document\.getElementById\(\'add-mon-level\'\)\.value\) \|\| 30;\s*const evos = [^\n]*\s*const seeds = [^\n]*', save_replacement, js, flags=re.DOTALL)


# Reset active buttons on modal open
open_replacement = """export function openAddMonModal() {
  const m = document.getElementById('add-mon-modal');
  if (m) m.style.display = 'flex';
  document.getElementById('add-mon-title').textContent = 'Add New Pokémon';
  // Reset fields
  document.getElementById('add-mon-species').value = '';
  document.getElementById('add-mon-nick').value = '';
  document.getElementById('add-mon-level').value = 30;
  
  document.querySelectorAll('.evo-btn').forEach(b => {
    b.classList.remove('active');
    b.style.display = 'none';
  });
  document.querySelector('.evo-btn[data-val="0"]').classList.add('active');
  document.querySelector('.evo-btn[data-val="0"]').style.display = 'inline-block';
  
  document.querySelectorAll('.seed-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('.seed-btn[data-val="0"]').classList.add('active');
"""

js = re.sub(r'export function openAddMonModal\(\) \{.*?(?=  selectedNature = "Hardy";)', open_replacement, js, flags=re.DOTALL)

with open('ui_modal_logic.js', 'w', encoding='utf-8') as f:
    f.write(js)

