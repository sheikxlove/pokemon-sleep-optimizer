import subprocess

files = ['src/main.js', 'src/state.js', 'src/ui.js']
for f in files:
    try:
        result = subprocess.run(['osascript', '-l', 'JavaScript', '-e', f'try {{ ObjC.import("Foundation"); var content = $.NSString.stringWithContentsOfFileEncodingError("{f}", $.NSUTF8StringEncoding, null).js; eval(content); }} catch(e) {{ console.log("{f} error: " + e); }}'], check=True, capture_output=True, text=True)
        print(f"Output for {f}:")
        print(result.stdout)
        print(result.stderr)
    except Exception as e:
        print(e)
