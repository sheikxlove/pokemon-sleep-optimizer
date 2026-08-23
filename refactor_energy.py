import re

# 1. Update index.html
with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

toggle_old = r'<label for="max-skill-toggle" style="margin-bottom:0; cursor:pointer;">Project Max Skill Seeds</label>'
toggle_new = """<label for="max-skill-toggle" style="margin-bottom:0; cursor:pointer;">Project Max Skill Seeds</label>
          <input type="checkbox" id="max-energy-toggle" style="width:18px; height:18px; cursor:pointer; margin-left: 12px;">
          <label for="max-energy-toggle" style="margin-bottom:0; cursor:pointer;">100% Energy / Never Sleep</label>"""
html = html.replace(toggle_old, toggle_new)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)


# 2. Update src/ui.js
with open('src/ui.js', 'r', encoding='utf-8') as f:
    ui = f.read()

# Remove the renderAtgFlatUI() from applyFilters() if it's there
ui = ui.replace("  renderActiveFilterBadges();\n  renderAtgFlatUI();", "  renderActiveFilterBadges();")

# Inject setupMaxEnergyToggle
setup_energy_code = """
window.isAlwaysMaxEnergy = false;
export function setupMaxEnergyToggle() {
  const toggle = document.getElementById('max-energy-toggle');
  if (toggle) {
    toggle.checked = window.isAlwaysMaxEnergy;
    toggle.addEventListener('change', (e) => {
      window.isAlwaysMaxEnergy = e.target.checked;
      renderApp();
    });
  }
}
"""
ui = ui + "\n" + setup_energy_code

# Inject renderAtgFlatUI() into initAutoTeamGenerator()
ui = ui.replace("export function initAutoTeamGenerator() {", "export function initAutoTeamGenerator() {\n  renderAtgFlatUI();")

with open('src/ui.js', 'w', encoding='utf-8') as f:
    f.write(ui)


# 3. Update src/main.js
with open('src/main.js', 'r', encoding='utf-8') as f:
    main = f.read()

main = main.replace("setupMaxSkillToggle,", "setupMaxSkillToggle, setupMaxEnergyToggle,")
main = main.replace("setupMaxSkillToggle();", "setupMaxSkillToggle();\n  setupMaxEnergyToggle();")

with open('src/main.js', 'w', encoding='utf-8') as f:
    f.write(main)


# 4. Update src/calculator.js
with open('src/calculator.js', 'r', encoding='utf-8') as f:
    calc = f.read()

calc_old = """  // Determine dynamic energy multiplier
  let energyMult = 1.0;
  if (teamContext) {"""
calc_new = """  // Determine dynamic energy multiplier
  let energyMult = 1.0;
  if (window.isAlwaysMaxEnergy) {
    energyMult = 2.2222;
  } else if (teamContext) {"""
calc = calc.replace(calc_old, calc_new)

with open('src/calculator.js', 'w', encoding='utf-8') as f:
    f.write(calc)

print("Energy toggle added and flat UI bug fixed.")
