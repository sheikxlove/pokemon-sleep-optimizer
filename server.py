import http.server
import socketserver
import socket
import ssl
import json
import os
import sys
import urllib.parse

PORT = 1997
ROSTER_FILE = "pokemonPersonalRoster.json"
CERT_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cert.pem")
KEY_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "key.pem")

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
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == '/api/roster':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            
            qs = urllib.parse.parse_qs(parsed.query)
            account = qs.get('account', ['main'])[0]
            roster_file = ROSTER_FILE if account == 'main' else f"pokemonPersonalRoster_{account}.json"
            
            if os.path.exists(roster_file):
                try:
                    with open(roster_file, 'r', encoding='utf-8') as f:
                        data = json.load(f)
                        self.wfile.write(json.dumps(data).encode('utf-8'))
                except Exception as e:
                    print(f"[ERROR] Failed to read/parse {roster_file}: {e}", file=sys.stderr)
                    self.wfile.write(b'[]')
            else:
                print(f"[WARNING] {roster_file} not found. Returning empty array.", file=sys.stderr)
                self.wfile.write(b'[]')
        else:
            super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == '/api/roster':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            qs = urllib.parse.parse_qs(parsed.query)
            account = qs.get('account', ['main'])[0]
            roster_file = ROSTER_FILE if account == 'main' else f"pokemonPersonalRoster_{account}.json"
            
            try:
                data = json.loads(post_data.decode('utf-8'))
                
                with open(roster_file, 'w', encoding='utf-8') as f:
                    json.dump(data, f, indent=4)
                    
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
        # Auto-detect TLS handshake (0x16) vs plain HTTP
        try:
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
