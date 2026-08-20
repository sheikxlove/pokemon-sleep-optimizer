with open('src/ui.js', 'r', encoding='utf-8') as f:
    text = f.read()

def check_balance(text):
    stack = []
    lines = text.split('\n')
    for i, line in enumerate(lines):
        # Extremely naive string stripping so we don't count braces inside strings
        # This will fail on complex template literals, but good enough for a basic check
        in_str = False
        str_char = ''
        for j, char in enumerate(line):
            if char in ("'", '"', '`'):
                if not in_str:
                    in_str = True
                    str_char = char
                elif str_char == char:
                    # check for escape
                    if j > 0 and line[j-1] != '\\':
                        in_str = False
            
            if not in_str:
                if char == '{':
                    stack.append((i+1, j))
                elif char == '}':
                    if not stack:
                        print(f"Unmatched closing brace at line {i+1}")
                        return False
                    stack.pop()
    if stack:
        print(f"Unmatched opening braces: {stack}")
        return False
    return True

print("Braces matched:", check_balance(text))
