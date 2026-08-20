import json
import os
import re

transcript_path = '/Users/sheikxlove/.gemini/antigravity-ide/brain/08d3fd1c-d6f0-44fd-8988-c6852d6395b7/.system_generated/logs/transcript_full.jsonl'

ui_content = None
main_content = None

with open(transcript_path, 'r') as f:
    for line in f:
        try:
            step = json.loads(line)
            if step.get('type') == 'VIEW_FILE' or step.get('type') == 'CODE_ACTION':
                # We can't easily parse CODE_ACTION without knowing the tool. But we can parse RUN_COMMAND if we cat'ed the file!
                pass
            if step.get('type') == 'RUN_COMMAND':
                if 'cat src/ui.js' in step.get('content', ''):
                    # Usually we cat the file and it's printed.
                    pass
        except:
            pass

# An easier way: grep the multi_replace_file_content tool calls from the transcript!
import sys
tool_calls_text = ""
with open(transcript_path, 'r') as f:
    for line in f:
        if 'multi_replace_file_content' in line or 'write_to_file' in line:
            tool_calls_text += line + "\n"
            
with open('tool_calls.jsonl', 'w') as out:
    out.write(tool_calls_text)
