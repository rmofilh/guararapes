"""Servidor local do jogo, sem cache.

O `python3 -m http.server` deixa o navegador guardar os módulos JavaScript em cache;
depois de uma atualização do jogo, ele pode misturar arquivos velhos e novos e a tela
fica em branco. Este servidor manda o navegador sempre buscar a versão atual.

Uso:  python3 serve.py [porta]     (padrão 8080)
"""

import http.server
import os
import sys


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Expires", "0")
        super().end_headers()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    server = http.server.ThreadingHTTPServer(("", port), NoCacheHandler)
    print(f"Jogo em http://localhost:{port}  (Ctrl+C para parar)", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
