"""Serves the app and stores cards in data.json next to this file."""

import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data.json"
PORT = 8771


DEFAULT_PALETTE = ["⭐", "❤️", "🌸", "🌈", "✨", "🎀", "🍀", "🍓", "☀️", "🌙", "🦋", "🐱", "🎵", "💪", "✅", "🔥"]


def empty_payload():
    return {"items": [], "stickers": [], "palette": list(DEFAULT_PALETTE)}


def ensure_data():
    if not DATA.exists():
        write_payload(empty_payload())


def read_payload():
    if not DATA.exists():
        return empty_payload()
    try:
        payload = json.loads(DATA.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return empty_payload()
    if not isinstance(payload, dict):
        return empty_payload()
    items = payload.get("items", [])
    stickers = payload.get("stickers", [])
    palette = payload.get("palette", DEFAULT_PALETTE)
    clean_palette = []
    if isinstance(palette, list):
        for entry in palette:
            emoji = str(entry).strip()
            if emoji and len(emoji) <= 16 and emoji not in clean_palette:
                clean_palette.append(emoji)
    return {
        "items": items if isinstance(items, list) else [],
        "stickers": stickers if isinstance(stickers, list) else [],
        "palette": clean_palette or list(DEFAULT_PALETTE),
    }


def write_payload(payload):
    DATA.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def read_items():
    return read_payload()["items"]


def write_items(items):
    payload = read_payload()
    payload["items"] = items
    write_payload(payload)


def read_stickers():
    return read_payload()["stickers"]


def write_stickers(stickers):
    payload = read_payload()
    payload["stickers"] = stickers
    write_payload(payload)


def read_palette():
    return read_payload()["palette"]


def write_palette(palette):
    payload = read_payload()
    payload["palette"] = palette
    write_payload(payload)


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
        if path == "/api/stickers":
            body = json.dumps({"stickers": read_stickers()}, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path == "/api/palette":
            self.send_json(200, {"palette": read_palette()})
            return
        super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        if path == "/api/stickers":
            self.create_sticker()
            return
        if path != "/api/items":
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
        if path == "/api/palette":
            payload = self.read_json()
            if payload is None or not isinstance(payload.get("palette"), list):
                self.send_error(400)
                return
            palette = []
            for entry in payload["palette"]:
                emoji = str(entry).strip()
                if emoji and len(emoji) <= 16 and emoji not in palette:
                    palette.append(emoji)
            write_palette(palette)
            self.send_json(200, {"ok": True, "palette": palette})
            return
        sticker_prefix = "/api/stickers/"
        if path.startswith(sticker_prefix):
            self.update_sticker(path[len(sticker_prefix):])
            return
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
        sticker_prefix = "/api/stickers/"
        if path.startswith(sticker_prefix):
            sticker_id = path[len(sticker_prefix):]
            stickers = [sticker for sticker in read_stickers() if sticker.get("id") != sticker_id]
            write_stickers(stickers)
            self.send_json(200, {"ok": True})
            return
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

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
        except json.JSONDecodeError:
            return None
        return payload if isinstance(payload, dict) else None

    def create_sticker(self):
        payload = self.read_json()
        if payload is None:
            self.send_error(400)
            return
        sticker_id = str(payload.get("id", "")).strip()
        emoji = str(payload.get("emoji", "")).strip()
        created_at = str(payload.get("createdAt", "")).strip()
        if not sticker_id or not emoji or not created_at or len(emoji) > 16:
            self.send_error(400)
            return
        sticker = {"id": sticker_id, "emoji": emoji, "createdAt": created_at}
        if "x" in payload and "y" in payload:
            sticker["x"] = float(payload["x"])
            sticker["y"] = float(payload["y"])
        if "rot" in payload:
            sticker["rot"] = float(payload["rot"])
        stickers = read_stickers()
        stickers.append(sticker)
        write_stickers(stickers)
        self.send_json(201, {"ok": True})

    def update_sticker(self, sticker_id):
        payload = self.read_json()
        if payload is None:
            self.send_error(400)
            return
        stickers = read_stickers()
        found = False
        for sticker in stickers:
            if sticker.get("id") != sticker_id:
                continue
            if "x" in payload and "y" in payload:
                sticker["x"] = float(payload["x"])
                sticker["y"] = float(payload["y"])
            found = True
            break
        if not found:
            self.send_error(404)
            return
        write_stickers(stickers)
        self.send_json(200, {"ok": True})


if __name__ == "__main__":
    ensure_data()
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"http://127.0.0.1:{PORT}", flush=True)
    server.serve_forever()
