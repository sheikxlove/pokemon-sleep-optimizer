import json

with open('src/mainSkillsData.js', 'r') as f:
    content = f.read()

json_str = content[content.find('['):]
if json_str.endswith(';'):
    json_str = json_str[:-1]

try:
    data = json.loads(json_str)
    for skill in data:
        print(skill.get("skill_name"), skill.get("skill_variant"))
except Exception as e:
    print("Error:", e)
