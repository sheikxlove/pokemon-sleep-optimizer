import re

with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

# 1. Update Species row to include Sprite
species_replacement = """
          <!-- Basic Info -->
          <div style="display: flex; gap: 10px; align-items:flex-end;">
            <div style="width: 50px; height: 50px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; display:flex; align-items:center; justify-content:center;">
              <img id="add-mon-sprite" src="https://via.placeholder.com/50?text=?" style="max-width:100%; max-height:100%;">
            </div>
            <div style="flex: 2; position: relative;">
              <label style="font-size:0.85rem; font-weight:bold; color:#475569;">Species</label>
              <input type="text" id="add-mon-species" placeholder="e.g. Charizard" style="width:100%; padding:8px; border:1px solid #cbd5e1; border-radius:6px;" autocomplete="off">
              <div id="add-mon-autocomplete" class="autocomplete-dropdown" style="display:none; position:absolute; top:100%; left:0; right:0; background:white; border:1px solid #cbd5e1; border-radius:4px; max-height:200px; overflow-y:auto; z-index:10;"></div>
            </div>
            <div style="flex: 1;">
              <label style="font-size:0.85rem; font-weight:bold; color:#475569;">Level</label>
              <input type="number" id="add-mon-level" value="30" min="1" max="100" style="width:100%; padding:8px; border:1px solid #cbd5e1; border-radius:6px;">
            </div>
          </div>
"""

html = re.sub(r'          <!-- Basic Info -->\s*<div style="display: flex; gap: 10px;">\s*<div style="flex: 2; position: relative;">.*?</div>\s*</div>\s*</div>', species_replacement, html, flags=re.DOTALL)


# 2. Re-do the Live Preview Section
live_preview_replacement = """
          <!-- Live Preview moved to bottom of Left Column -->
          <div style="background:#1e293b; color:white; padding:15px; border-radius:12px; box-shadow:0 4px 6px rgba(0,0,0,0.1); margin-top: 15px;">
            <div style="font-size:0.8rem; text-transform:uppercase; letter-spacing:1px; color:#94a3b8; margin-bottom:10px; font-weight:bold;">Live Daily Production</div>
            
            <!-- Grid for detailed stats -->
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
              
              <!-- Berries -->
              <div style="background:#334155; padding:10px; border-radius:8px;">
                <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
                  <img id="live-berry-icon" src="assets/berries/oran.png" onerror="this.src='https://via.placeholder.com/20'" style="width:20px;">
                  <span style="font-size:0.75rem; color:#cbd5e1; font-weight:bold;" id="live-berry-name">Berry</span>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:flex-end;">
                  <div style="font-size:1.2rem; font-weight:bold; color:#facc15;" id="live-berries">0.0</div>
                  <div style="font-size:0.7rem; color:#94a3b8;">count/day</div>
                </div>
                <div style="font-size:0.85rem; color:#4ade80; margin-top:4px;" id="live-berry-str">+0 Str</div>
              </div>
              
              <!-- Skills -->
              <div style="background:#334155; padding:10px; border-radius:8px;">
                <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
                  <span style="font-size:0.75rem; color:#cbd5e1; font-weight:bold;">Main Skill</span>
                </div>
                <div style="font-size:0.75rem; color:#60a5fa; font-weight:bold; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" id="live-skill-name">--</div>
                <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-top:4px;">
                  <div style="font-size:1.1rem; font-weight:bold; color:#60a5fa;" id="live-skills">0.0</div>
                  <div style="font-size:0.7rem; color:#94a3b8;">procs/day</div>
                </div>
                <div style="font-size:0.75rem; color:#cbd5e1; margin-top:4px;" id="live-skill-rate">Rate: 0%</div>
              </div>

              <!-- Ingredients -->
              <div style="grid-column: 1 / -1; background:#334155; padding:10px; border-radius:8px;">
                <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                  <span style="font-size:0.75rem; color:#cbd5e1; font-weight:bold;">Ingredients</span>
                  <span style="font-size:0.75rem; color:#cbd5e1;" id="live-ing-rate">Rate: 0%</span>
                </div>
                <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;" id="live-ings">
                  <span style="color:#94a3b8; font-size:0.8rem;">--</span>
                </div>
                <div style="font-size:0.85rem; color:#4ade80; margin-top:6px;" id="live-ing-str">+0 Str</div>
              </div>
              
            </div>

            <!-- Total -->
            <div style="margin-top:15px; padding-top:15px; border-top:1px solid #475569; display:flex; justify-content:space-between; align-items:center;">
              <div style="font-size:0.85rem; color:#cbd5e1; font-weight:bold;">TOTAL STRENGTH</div>
              <div style="font-size:1.6rem; font-weight:bold; color:#4ade80;" id="live-str">0</div>
            </div>
          </div>
"""

html = re.sub(r'          <!-- Live Preview moved to bottom of Left Column -->.*?</div>\s*</div>', live_preview_replacement, html, flags=re.DOTALL)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)

