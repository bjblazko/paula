"""Lokaler Server für das Spiel, ohne Zwischenspeicher: Neuladen zeigt immer den neuesten Stand."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


ThreadingHTTPServer(("127.0.0.1", 8123), partial(Handler, directory=Path(__file__).parent.parent)).serve_forever()
