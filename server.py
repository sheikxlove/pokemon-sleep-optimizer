import http.server
import socketserver
import socket
import select
import ssl
import json
import os
import sys
import time
import urllib.parse

PORT = 1997
ROSTER_FILE = "pokemonPersonalRoster.json"
STATE_SYNC_FILE = "appStateSync.json"
CERT_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cert.pem")
KEY_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "key.pem")

def read_json_file(filepath, default_val):
    if os.path.exists(filepath):
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as e:
            print(f"[ERROR] Failed to read/parse {filepath}: {e}", file=sys.stderr)
    return default_val

def write_json_file(filepath, data):
    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2)

class APIHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        if self.path.startswith('/assets/'):
            # Static icons, sprites, and item assets: allow caching but always revalidate replaced files
            self.send_header('Cache-Control', 'public, max-age=0, must-revalidate')
        elif self.path.startswith('/api/'):
            # API data: dynamic, never cache
            self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
            self.send_header('Pragma', 'no-cache')
            self.send_header('Expires', '0')
        else:
            # HTML/JS/CSS: cache with fast revalidation
            self.send_header('Cache-Control', 'no-cache')

        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == '/api/roster':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            
            qs = urllib.parse.parse_qs(parsed.query)
            account = qs.get('account', ['main'])[0]
            roster_file = ROSTER_FILE if account == 'main' else f"pokemonPersonalRoster_{account}.json"
            
            data = read_json_file(roster_file, [])
            self.wfile.write(json.dumps(data).encode('utf-8'))

        elif parsed.path == '/api/state':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()

            main_roster = read_json_file("pokemonPersonalRoster.json", [])
            f2p_roster = read_json_file("pokemonPersonalRoster_f2p.json", [])
            sync_state = read_json_file(STATE_SYNC_FILE, {"storage": {}, "updatedAt": 0})
            tunnel_url = ""
            if os.path.exists("tunnel_url.txt"):
                try:
                    with open("tunnel_url.txt", "r") as tf:
                        tunnel_url = tf.read().strip()
                except Exception:
                    pass

            payload = {
                "status": "ok",
                "serverIp": get_ip(),
                "port": PORT,
                "tunnelUrl": tunnel_url,
                "updatedAt": sync_state.get("updatedAt", 0),
                "rosters": {
                    "main": main_roster,
                    "f2p": f2p_roster
                },
                "storage": sync_state.get("storage", {})
            }
            self.wfile.write(json.dumps(payload).encode('utf-8'))

        elif parsed.path == '/api/event-news':
            try:
                import importlib
                sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "scripts"))
                import event_news_sync
                importlib.reload(event_news_sync)
                qs = urllib.parse.parse_qs(parsed.query)
                force = qs.get('force', ['0'])[0] in ('1', 'true', 'yes')
                payload = event_news_sync.sync_official_events(force=force)
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps(payload).encode('utf-8'))
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"error": str(e), "events": []}).encode('utf-8'))
        else:
            super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == '/api/event-news/refresh':
            try:
                import importlib
                sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "scripts"))
                import event_news_sync
                importlib.reload(event_news_sync)
                payload = event_news_sync.sync_official_events(force=True)
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps(payload).encode('utf-8'))
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"error": str(e), "events": []}).encode('utf-8'))

        elif parsed.path == '/api/roster':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            qs = urllib.parse.parse_qs(parsed.query)
            account = qs.get('account', ['main'])[0]
            roster_file = ROSTER_FILE if account == 'main' else f"pokemonPersonalRoster_{account}.json"
            
            try:
                data = json.loads(post_data.decode('utf-8'))
                write_json_file(roster_file, data)
                    
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"status": "success"}).encode('utf-8'))
            except Exception as e:
                print(f"[ERROR] Failed to write to {roster_file}: {e}", file=sys.stderr)
                self.send_response(400)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"status": "error", "message": str(e)}).encode('utf-8'))

        elif parsed.path == '/api/state':
            content_length = int(self.headers.get('Content-Length', 0))
            post_data = self.rfile.read(content_length)
            try:
                incoming = json.loads(post_data.decode('utf-8'))
                existing = read_json_file(STATE_SYNC_FILE, {"storage": {}, "updatedAt": 0})
                merged_storage = existing.get("storage", {})

                if isinstance(incoming.get("storage"), dict):
                    for k, v in incoming["storage"].items():
                        if v is not None:
                            merged_storage[k] = v

                rosters = incoming.get("rosters", {})
                if isinstance(rosters, dict):
                    main_inc = rosters.get("main")
                    f2p_inc = rosters.get("f2p")
                    # Prevent cross-contamination: main and f2p should never be identical lists
                    is_cross_contaminated = (
                        isinstance(main_inc, list) and isinstance(f2p_inc, list) and
                        len(main_inc) > 0 and len(main_inc) == len(f2p_inc) and
                        main_inc[0].get("Pokemon") == f2p_inc[0].get("Pokemon") and
                        main_inc[0].get("Nickname") == f2p_inc[0].get("Nickname")
                    )
                    existing_main = read_json_file("pokemonPersonalRoster.json", [])
                    if isinstance(main_inc, list) and len(main_inc) > 0 and not is_cross_contaminated:
                        # Safeguard: Do not accidentally overwrite 100+ pokemon with a small stub from a stale push
                        if not (len(existing_main) > 50 and len(main_inc) < 30):
                            write_json_file("pokemonPersonalRoster.json", main_inc)
                        else:
                            print(f"[WARN] Blocked suspicious overwrite of main roster ({len(existing_main)} -> {len(main_inc)})", file=sys.stderr)
                    if isinstance(f2p_inc, list) and len(f2p_inc) > 0:
                        write_json_file("pokemonPersonalRoster_f2p.json", f2p_inc)

                now_ts = int(time.time() * 1000)
                new_state = {
                    "storage": merged_storage,
                    "updatedAt": now_ts
                }
                write_json_file(STATE_SYNC_FILE, new_state)

                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({
                    "status": "success",
                    "updatedAt": now_ts,
                    "serverIp": get_ip(),
                    "port": PORT
                }).encode('utf-8'))
            except Exception as e:
                print(f"[ERROR] Failed to write state sync: {e}", file=sys.stderr)
                self.send_response(400)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"status": "error", "message": str(e)}).encode('utf-8'))
        else:
            self.send_error(404, "File not found")

def get_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('10.255.255.255', 1))
        IP = s.getsockname()[0]
    except Exception:
        IP = '127.0.0.1'
    finally:
        s.close()
    return IP

class ThreadedTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    daemon_threads = True
    allow_reuse_address = True

    def finish_request(self, request, client_address):
        # Auto-detect TLS handshake (0x16) vs plain HTTP without blocking
        try:
            r, _, _ = select.select([request], [], [], 0.5)
            if r:
                header = request.recv(1, socket.MSG_PEEK)
                if header == b'\x16' and os.path.exists(CERT_FILE) and os.path.exists(KEY_FILE):
                    ctx = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
                    ctx.load_cert_chain(certfile=CERT_FILE, keyfile=KEY_FILE)
                    request = ctx.wrap_socket(request, server_side=True)
        except Exception:
            pass
        super().finish_request(request, client_address)

    def handle_error(self, request, client_address):
        # Suppress harmless BrokenPipeError and ConnectionResetError when clients disconnect
        exc_type, exc_val, _ = sys.exc_info()
        if exc_type in (BrokenPipeError, ConnectionResetError):
            return
        super().handle_error(request, client_address)

if __name__ == "__main__":
    Handler = APIHandler
    
    with ThreadedTCPServer(("0.0.0.0", PORT), Handler) as httpd:
        local_ip = get_ip()
        print("\n" + "="*50)
        print("🚀 Pokémon Sleep Optimizer Server Started (Dual HTTP/HTTPS)!")
        print("="*50)
        print(f"Local Access:   http://localhost:{PORT}")
        print(f"Mobile (HTTP):  http://{local_ip}:{PORT}")
        print(f"Mobile (HTTPS): https://{local_ip}:{PORT}")
        print("="*50 + "\n")
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server...")
            httpd.server_close()
