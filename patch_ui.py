import re

with open('src/ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

with open('ui_modal_logic.js', 'r', encoding='utf-8') as f:
    new_logic = f.read()

# The old logic is from `export function openAddMonModal` to the end of the file.
js = re.sub(
    r'export function openAddMonModal\(\) \{.*',
    new_logic,
    js,
    flags=re.DOTALL
)

with open('src/ui.js', 'w', encoding='utf-8') as f:
    f.write(js)
