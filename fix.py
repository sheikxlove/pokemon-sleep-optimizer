with open('index.html', 'r') as f:
    html = f.read()

# Add export button
html = html.replace('<button id="add-mon-btn" class="primary-btn" style="padding:8px 16px;">➕ Add Pokémon</button>', '<button id="add-mon-btn" class="primary-btn" style="padding:8px 16px;">➕ Add Pokémon</button>\n        <button onclick="handleExportRoster()" class="secondary-btn" style="padding:8px 16px; border-color:#2563eb; color:#2563eb; border-width:2px;">💾 Export Backup</button>')

# Wrap table
html = html.replace('<table class="roster-table">', '<div style="overflow-x: auto; -webkit-overflow-scrolling: touch;">\n        <table class="roster-table">')
html = html.replace('</table>\n      </section>', '</table>\n        </div>\n      </section>')

with open('index.html', 'w') as f:
    f.write(html)
