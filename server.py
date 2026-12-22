"""Serves the app and stores cards in data.json next to this file."""

import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data.json"
PORT = 8771


def ensure_data():
    if not DATA.exists():
        write_items([])


def read_items():
    if not DATA.exists():
        return []
    try:
        payload = json.loads(DATA.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return []
    items = payload.get("items", [])
    return items if isinstance(items, list) else []


def write_items(items):
    DATA.write_text(
        json.dumps({"items": items}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        path = urlparse(self.path).path
        if path in {"/data.json", "/data.example.json"}:
            self.send_error(404)
            return
        if path == "/api/items":
            body = json.dumps({"items": read_items()}, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def do_POST(self):
        if urlparse(self.path).path != "/api/items":
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length)
        try:
            payload = json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError:
            self.send_error(400)
            return
        text = str(payload.get("text", "")).strip()
        created_at = str(payload.get("createdAt", "")).strip()
        item_id = str(payload.get("id", "")).strip()
        if not text or not created_at or not item_id:
            self.send_error(400)
            return
        item = {"id": item_id, "text": text, "createdAt": created_at}
        if "x" in payload and "y" in payload:
            item["x"] = float(payload["x"])
            item["y"] = float(payload["y"])
        paper = str(payload.get("paper", "")).strip()
        if paper:
            item["paper"] = paper
        items = read_items()
        items.append(item)
        write_items(items)
        body = json.dumps({"ok": True}, ensure_ascii=False).encode("utf-8")
        self.send_response(201)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_PUT(self):
        path = urlparse(self.path).path
        prefix = "/api/items/"
        if not path.startswith(prefix):
            self.send_error(404)
            return
        item_id = path[len(prefix):]
        length = int(self.headers.get("Content-Length", "0"))
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
        except json.JSONDecodeError:
            self.send_error(400)
            return
        items = read_items()
        found = False
        for item in items:
            if item.get("id") != item_id:
                continue
            if "text" in payload:
                text = str(payload.get("text", "")).strip()
                if not text:
                    self.send_error(400)
                    return
                item["text"] = text
            if "x" in payload and "y" in payload:
                item["x"] = float(payload["x"])
                item["y"] = float(payload["y"])
            found = True
            break
        if not found:
            self.send_error(404)
            return
        write_items(items)
        body = b'{"ok": true}'
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_DELETE(self):
        path = urlparse(self.path).path
        prefix = "/api/items/"
        if not path.startswith(prefix):
            self.send_error(404)
            return
        item_id = path[len(prefix):]
        items = [item for item in read_items() if item.get("id") != item_id]
        write_items(items)
        body = b'{"ok": true}'
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    ensure_data()
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"http://127.0.0.1:{PORT}", flush=True)
    server.serve_forever()
