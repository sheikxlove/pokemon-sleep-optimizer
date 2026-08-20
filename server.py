import http.server
import socketserver
import socket
import json
import os
import sys

PORT = 1997
ROSTER_FILE = "pokemonPersonalRoster.json"

class APIHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        if self.path == '/api/roster':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            
            if os.path.exists(ROSTER_FILE):
                try:
                    with open(ROSTER_FILE, 'r', encoding='utf-8') as f:
                        data = json.load(f)
                        self.wfile.write(json.dumps(data).encode('utf-8'))
                except Exception as e:
                    print(f"[ERROR] Failed to read/parse {ROSTER_FILE}: {e}", file=sys.stderr)
                    self.wfile.write(b'[]')
            else:
                print(f"[WARNING] {ROSTER_FILE} not found. Returning empty array.", file=sys.stderr)
                self.wfile.write(b'[]')
        else:
            super().do_GET()

    def do_POST(self):
        if self.path == '/api/roster':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                data = json.loads(post_data.decode('utf-8'))
                
                with open(ROSTER_FILE, 'w', encoding='utf-8') as f:
                    json.dump(data, f, indent=4)
                    
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"status": "success"}).encode('utf-8'))
            except Exception as e:
                print(f"[ERROR] Failed to write to {ROSTER_FILE}: {e}", file=sys.stderr)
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

if __name__ == "__main__":
    Handler = APIHandler
    socketserver.TCPServer.allow_reuse_address = True
    
    with socketserver.TCPServer(("0.0.0.0", PORT), Handler) as httpd:
        local_ip = get_ip()
        print("\n" + "="*50)
        print("🚀 Pokémon Sleep Optimizer Server Started!")
        print("="*50)
        print(f"Local Access:  http://localhost:{PORT}")
        print(f"Mobile Access: http://{local_ip}:{PORT}")
        print("="*50 + "\n")
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server...")
            httpd.server_close()
