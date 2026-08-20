import json
import os
import re

old_file = "Pokemon Personal Roster.js"
new_file = "pokemonPersonalRoster.json"

if os.path.exists(old_file):
    with open(old_file, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Strip any potential exports/variable declarations
    content = re.sub(r'^(export const [A-Za-z_]+ = |module\.exports = { [A-Za-z_]+: |module\.exports = |const [A-Za-z_]+ = )', '', content)
    content = re.sub(r'};?$', '', content.strip())
    content = re.sub(r';$', '', content.strip())
    
    try:
        data = json.loads(content)
        with open(new_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=4)
        print(f"Successfully migrated {old_file} to {new_file}")
        # Optionally delete old file
        # os.remove(old_file)
    except Exception as e:
        print(f"Failed to parse old file as JSON during migration: {e}")
        # Try evaluating it as a literal if it has unquoted keys using AST?
        try:
            import ast
            # Extremely unsafe but this is local script. Let's try demjson or simple replace
            # Actually, ast.literal_eval only works on Python dicts. 
            pass
        except:
            pass
else:
    print(f"{old_file} not found.")

