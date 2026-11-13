import subprocess
import re
import time
import sys

def main():
    cmd = [
        "ssh",
        "-o", "StrictHostKeyChecking=no",
        "-o", "ServerAliveInterval=20",
        "-o", "ServerAliveCountMax=3",
        "-o", "ExitOnForwardFailure=yes",
        "-R", "80:localhost:1997",
        "nokey@localhost.run"
    ]
    while True:
        try:
            print("[TUNNEL] Starting ssh tunnel to localhost.run...", flush=True)
            proc = subprocess.Popen(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1
            )
            for line in proc.stdout:
                sys.stdout.write(line)
                sys.stdout.flush()
                m = re.search(r'(https://[a-zA-Z0-9-]+\.lhr\.life)', line)
                if m:
                    tunnel_url = m.group(1)
                    print(f"\n[TUNNEL ACTIVE] Detected URL: {tunnel_url}\n", flush=True)
                    with open("tunnel_url.txt", "w", encoding="utf-8") as f:
                        f.write(tunnel_url)
            proc.wait()
            print("[TUNNEL] Process exited, reconnecting in 3 seconds...", flush=True)
        except Exception as e:
            print(f"[TUNNEL ERROR] {e}", flush=True)
        time.sleep(3)

if __name__ == "__main__":
    main()

