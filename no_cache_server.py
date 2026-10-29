import socketserver
from server import APIHandler, PORT

if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), APIHandler) as httpd:
        print(f"🚀 Pokémon Sleep Optimizer Server (no-cache) Started on port {PORT}!")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server...")
            httpd.server_close()

