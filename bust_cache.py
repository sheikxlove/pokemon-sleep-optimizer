import os
import re

files = [f for f in os.listdir('src') if f.endswith('.js')]
files.append('../index.html')

for filename in files:
    path = os.path.join('src', filename) if not filename.startswith('..') else filename[3:]
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Replace any ?v=X with ?v=4
    content = re.sub(r'\.js\?v=\d+', '.js?v=4', content)
    # Replace any .js' without ?v= with .js?v=4'
    content = re.sub(r'\.js(["\'])', r'.js?v=4\1', content)
    
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
