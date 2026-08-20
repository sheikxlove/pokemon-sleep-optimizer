import re

with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

# 1. Update Ingredients HTML
new_ings = """
          <!-- Ingredients -->
          <div>
            <label style="font-size:0.85rem; font-weight:bold; color:#475569;">Ingredients</label>
            <div style="display: flex; gap: 8px; margin-top: 5px;">
              <div class="ing-slot-box" id="ing-slot-A" data-lvl="1" style="flex:1; border:1px solid #cbd5e1; border-radius:8px; padding:6px; text-align:center; background:#f8fafc;">
                <div style="font-size:0.7rem; color:#64748b; margin-bottom:4px; font-weight:bold;">Lv. 1</div>
                <div id="ing-img-A" style="display:flex; flex-direction:column; gap:4px;"></div>
              </div>
              <div class="ing-slot-box" id="ing-slot-B" data-lvl="30" style="flex:1; border:1px solid #cbd5e1; border-radius:8px; padding:6px; text-align:center; background:#f8fafc;">
                <div style="font-size:0.7rem; color:#64748b; margin-bottom:4px; font-weight:bold;">Lv. 30</div>
                <div id="ing-img-B" style="display:flex; flex-direction:column; gap:4px;"></div>
              </div>
              <div class="ing-slot-box" id="ing-slot-C" data-lvl="60" style="flex:1; border:1px solid #cbd5e1; border-radius:8px; padding:6px; text-align:center; background:#f8fafc;">
                <div style="font-size:0.7rem; color:#64748b; margin-bottom:4px; font-weight:bold;">Lv. 60</div>
                <div id="ing-img-C" style="display:flex; flex-direction:column; gap:4px;"></div>
              </div>
            </div>
          </div>
"""
html = re.sub(
    r'<!-- Ingredients -->.*?<div id="ing-options-panel".*?</div>\s*</div>',
    new_ings.strip(),
    html,
    flags=re.DOTALL
)

# 2. Update Subskills HTML (Remove slots, keep only pool)
new_subs = """
        <!-- Right Column: Subskills -->
        <div style="display: flex; flex-direction: column; gap: 15px;">
          <!-- Subskills -->
          <div>
            <label style="font-size:0.85rem; font-weight:bold; color:#475569;">Subskills</label>
            
            <!-- Subskill Pool -->
            <div id="subskill-pool" style="display:flex; flex-direction:column; gap:12px; margin-top:5px; max-height:100%; overflow-y:auto; padding:10px; background:#f8fafc; border-radius:8px; border:1px solid #e2e8f0;">
              <!-- Tiered Chips injected via JS -->
            </div>
          </div>
          
        </div>
"""
html = re.sub(
    r'<!-- Right Column: Subskills -->.*?</label>\s*<div style="display: flex; flex-direction: column; gap: 6px; margin-top: 5px;">.*?<!-- Subskill Pool -->.*?</div>\s*</div>\s*</div>\s*</div>',
    new_subs.strip() + '\n      </div>',
    html,
    flags=re.DOTALL
)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)
