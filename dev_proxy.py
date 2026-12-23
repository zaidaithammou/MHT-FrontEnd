"""Local dev proxy: serves this directory statically and forwards /api/v1/*
to the local FastAPI backend on :8000. Dev-only, not deployed.
Run from the frontend repo root: python dev_proxy.py → http://localhost:8137"""
import http.client
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

FRONTEND = os.path.dirname(os.path.abspath(__file__))
BACKEND = ("127.0.0.1", 8000)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=FRONTEND, **kw)

    def _proxy(self):
        body = None
        length = int(self.headers.get("Content-Length") or 0)
        if length:
            body = self.rfile.read(length)
        conn = http.client.HTTPConnection(*BACKEND, timeout=60)
        conn.request(self.command, self.path, body=body, headers={
            k: v for k, v in self.headers.items()
            if k.lower() not in ("host", "content-length", "connection")
        })
        resp = conn.getresponse()
        data = resp.read()
        self.send_response(resp.status)
        for k, v in resp.getheaders():
            if k.lower() in ("transfer-encoding", "connection", "content-length"):
                continue
            self.send_header(k, v)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
        conn.close()

    def do_GET(self):
        if self.path.startswith("/api/"):
            return self._proxy()
        super().do_GET()

    def do_POST(self):
        if self.path.startswith("/api/"):
            return self._proxy()
        self.send_error(404)

    def do_PUT(self):
        if self.path.startswith("/api/"):
            return self._proxy()
        self.send_error(404)

    def do_DELETE(self):
        if self.path.startswith("/api/"):
            return self._proxy()
        self.send_error(404)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8137), Handler).serve_forever()
