import os
import re

files = [os.path.join('src', f) for f in os.listdir('src') if f.endswith('.js')]
files.append('index.html')

TARGET_V = '101'

for path in files:
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    content = re.sub(r'(\.js|\.css)\?v=\d+', rf'\1?v={TARGET_V}', content)
    
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)

print(f'Cache busted to v={TARGET_V}')
