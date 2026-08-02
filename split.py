import re

with open('app.js', 'r') as f:
    lines = f.readlines()

def get_block(start_str, end_str=None):
    start_idx = -1
    for i, line in enumerate(lines):
        if start_str in line:
            start_idx = i
            break
    if start_idx == -1: return []
    
    if end_str is None:
        return lines[start_idx:]
        
    end_idx = -1
    for i in range(start_idx + 1, len(lines)):
        if end_str in line:
            end_idx = i
            break
    return lines[start_idx:end_idx]

# Let's just output the whole file and then I'll use multi_replace_file_content or write_to_file.
# Wait, it's easier to just use write_to_file for each file directly in python.
