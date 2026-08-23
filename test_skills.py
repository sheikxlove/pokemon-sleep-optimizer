import json
import re

with open("src/mainSkillsData.js", "r") as f:
    text = f.read()
    text = re.sub(r'export const MAIN_SKILLS = ', '', text)
    text = re.sub(r';$', '', text.strip())
    skills = json.loads(text)
    
swalot_skill = [s for s in skills if s["skill_name"] == "Dream Shard Magnet S"]
for s in swalot_skill:
    print(s["skill_variant"], [c["metric_type"] for c in s["components"]])

