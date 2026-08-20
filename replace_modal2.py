with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

new_modal = """
  <div id="add-mon-modal" class="modal-overlay" style="display: none; z-index:9999;">
    <div class="modal-content" style="max-width: 900px; width: 95%; max-height: 90vh; overflow-y: auto;">
      <div class="modal-header">
        <h3 id="add-mon-title">Add New Pokémon</h3>
        <button id="close-add-modal-btn" class="modal-close-btn">✕</button>
      </div>
      
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap: 20px; padding: 15px 0;">
        <!-- Left Column: Config & Live Preview -->
        <div style="display: flex; flex-direction: column; gap: 15px;">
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
          
          <div>
            <label style="font-size:0.85rem; font-weight:bold; color:#475569;">Nickname (Optional)</label>
            <input type="text" id="add-mon-nick" placeholder="Nickname" style="width:100%; padding:8px; border:1px solid #cbd5e1; border-radius:6px;">
          </div>
          
          <!-- Nature -->
          <div>
            <label style="font-size:0.85rem; font-weight:bold; color:#475569;">Nature</label>
            <div style="display:flex; justify-content:space-between; align-items:center; background:#f1f5f9; padding:8px; border-radius:6px; cursor:pointer;" id="add-mon-nature-toggle">
              <span id="add-mon-nature-label" style="font-weight:500;">Hardy (Neutral)</span>
              <span>▼</span>
            </div>
            <div id="add-mon-nature-grid" style="display:none; flex-direction:column; gap:6px; margin-top:8px; max-height:250px; overflow-y:auto; padding-right:5px;">
              <!-- Nature categories injected here -->
            </div>
          </div>
          
          <!-- Ingredients -->
          <div>
            <label style="font-size:0.85rem; font-weight:bold; color:#475569;">Ingredients</label>
            <div style="display: flex; gap: 10px; margin-top: 5px;">
              <div class="ing-slot-box" id="ing-slot-A" data-lvl="1" style="flex:1; border:2px solid #3b82f6; border-radius:8px; padding:10px; text-align:center; cursor:pointer; background:#eff6ff;">
                <div style="font-size:0.7rem; color:#64748b; margin-bottom:5px;">Lv. 1</div>
                <div id="ing-img-A">?</div>
              </div>
              <div class="ing-slot-box" id="ing-slot-B" data-lvl="30" style="flex:1; border:1px solid #cbd5e1; border-radius:8px; padding:10px; text-align:center; cursor:pointer; background:#f8fafc;">
                <div style="font-size:0.7rem; color:#64748b; margin-bottom:5px;">Lv. 30</div>
                <div id="ing-img-B">?</div>
              </div>
              <div class="ing-slot-box" id="ing-slot-C" data-lvl="60" style="flex:1; border:1px solid #cbd5e1; border-radius:8px; padding:10px; text-align:center; cursor:pointer; background:#f8fafc;">
                <div style="font-size:0.7rem; color:#64748b; margin-bottom:5px;">Lv. 60</div>
                <div id="ing-img-C">?</div>
              </div>
            </div>
            <div id="ing-options-panel" style="display:none; margin-top:10px; background:#f1f5f9; padding:10px; border-radius:8px;">
              <div style="font-size:0.75rem; color:#475569; margin-bottom:8px;" id="ing-options-title">Select Ingredient:</div>
              <div id="ing-options-grid" style="display:flex; gap:10px;"></div>
            </div>
          </div>
          
          <!-- Evos / Seeds -->
          <div style="display:flex; gap:15px;">
            <div style="flex:1;">
              <label style="font-size:0.85rem; font-weight:bold; color:#475569;">Prior Evolutions</label>
              <div id="add-mon-evos-grid" style="display:flex; gap:5px; margin-top:5px;">
                <button class="evo-btn active" data-val="0">0</button>
                <button class="evo-btn" data-val="1" style="display:none;">1</button>
                <button class="evo-btn" data-val="2" style="display:none;">2</button>
              </div>
            </div>
            <div style="flex:1;">
              <label style="font-size:0.85rem; font-weight:bold; color:#475569;">Skill Seeds</label>
              <div id="add-mon-seeds-grid" style="display:flex; flex-wrap:wrap; gap:5px; margin-top:5px;">
                <button class="seed-btn active" data-val="0">0</button>
                <button class="seed-btn" data-val="1">1</button>
                <button class="seed-btn" data-val="2">2</button>
                <button class="seed-btn" data-val="3">3</button>
                <button class="seed-btn" data-val="4">4</button>
                <button class="seed-btn" data-val="5">5</button>
                <button class="seed-btn" data-val="6">6</button>
              </div>
            </div>
          </div>

          <div style="flex-grow:1;"></div>

          <!-- Detailed Live Preview -->
          <div style="background:#1e293b; color:white; padding:15px; border-radius:12px; box-shadow:0 4px 6px rgba(0,0,0,0.1); margin-top: 15px;">
            <div style="font-size:0.8rem; text-transform:uppercase; letter-spacing:1px; color:#94a3b8; margin-bottom:10px; font-weight:bold;">Live Daily Production</div>
            
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
              <!-- Berries -->
              <div style="background:#334155; padding:10px; border-radius:8px;">
                <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
                  <img id="live-berry-icon" src="https://via.placeholder.com/20" style="width:20px;">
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
          
        </div>
        
        <!-- Right Column: Subskills -->
        <div style="display: flex; flex-direction: column; gap: 15px;">
          <!-- Subskills -->
          <div>
            <label style="font-size:0.85rem; font-weight:bold; color:#475569;">Subskills</label>
            <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 5px;">
              <!-- 5 active slots -->
              <div class="subskill-slot active-slot" data-lvl="10" id="subslot-10">
                <span class="sub-lvl">Lv 10</span><span class="sub-name" id="subname-10">Select a subskill...</span><span class="sub-clear" style="display:none;">✕</span>
              </div>
              <div class="subskill-slot" data-lvl="25" id="subslot-25">
                <span class="sub-lvl">Lv 25</span><span class="sub-name" id="subname-25">Select a subskill...</span><span class="sub-clear" style="display:none;">✕</span>
              </div>
              <div class="subskill-slot" data-lvl="50" id="subslot-50">
                <span class="sub-lvl">Lv 50</span><span class="sub-name" id="subname-50">Select a subskill...</span><span class="sub-clear" style="display:none;">✕</span>
              </div>
              <div class="subskill-slot" data-lvl="75" id="subslot-75">
                <span class="sub-lvl">Lv 75</span><span class="sub-name" id="subname-75">Select a subskill...</span><span class="sub-clear" style="display:none;">✕</span>
              </div>
              <div class="subskill-slot" data-lvl="100" id="subslot-100">
                <span class="sub-lvl">Lv 100</span><span class="sub-name" id="subname-100">Select a subskill...</span><span class="sub-clear" style="display:none;">✕</span>
              </div>
            </div>
            
            <!-- Subskill Pool -->
            <div id="subskill-pool" style="display:flex; flex-direction:column; gap:12px; margin-top:10px; max-height:100%; overflow-y:auto; padding:10px; background:#f8fafc; border-radius:8px; border:1px solid #e2e8f0;">
              <!-- Tiered Chips injected via JS -->
            </div>
          </div>
          
        </div>
      </div>
      
      <div style="display:flex; gap:10px; margin-top:10px;">
        <button id="save-new-mon-btn" class="primary-btn" style="flex:1; padding:12px; font-size:1.1rem;">Save Pokémon</button>
      </div>
    </div>
  </div>
"""

part1 = html.split('<div id="add-mon-modal"')[0]
part2 = '<script src="recipes.js?v=2"></script>' + html.split('<script src="recipes.js?v=2"></script>')[1]

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(part1 + new_modal + '\n  ' + part2)

