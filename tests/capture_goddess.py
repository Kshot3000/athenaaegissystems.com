"""Regenerate website/OG preview images from the corrected live browser UI.

Run from checkout: python -m pip install playwright pillow
python -m playwright install chromium
python tests/capture_goddess.py
Review captures before copying them into assets/goddess/stills.
"""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from pathlib import Path
from io import BytesIO
import os
import json
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "qa-screenshots" / "goddess-aligned"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", 0),
                                 partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
    Thread(target=server.serve_forever, daemon=True).start()
    records = []
    errors = []
    try:
        with sync_playwright() as pw:
            opts = {"headless": True}
            if os.environ.get("ATHENA_REVIEW_CHROME"):
                opts["executable_path"] = os.environ["ATHENA_REVIEW_CHROME"]
            browser = pw.chromium.launch(**opts)
            for device, width, states in (
                ("desktop", 1500, ("idle", "listening", "speaking", "thinking", "blocked", "review", "selected", "reading", "reduced", "paused")),
                ("developer", 1500, ("idle",)),
                ("mobile", 430, ("idle", "listening", "speaking", "thinking", "blocked")),
            ):
                context = browser.new_context(viewport={"width": width, "height": 1000},
                                              device_scale_factor=1, reduced_motion="reduce")
                page = context.new_page()
                page.on("pageerror", lambda e: errors.append(str(e)))
                for state in states:
                    url = f"http://127.0.0.1:{server.server_port}/terminal-preview.html?device={device}&state={state}&capture=1"
                    page.goto(url, wait_until="load")
                    app = page.locator(".gw-app")
                    assert app.count() == 1
                    assert page.locator("#head > svg").get_attribute("x") == "206"
                    origin = page.locator("#head").evaluate("el=>getComputedStyle(el).transformOrigin")
                    assert origin.startswith("356px 403px"), origin
                    page.evaluate("document.fonts.ready")
                    image = Image.open(BytesIO(app.screenshot(animations="disabled"))).convert("RGB")
                    name = "windows-developer" if device == "developer" else ("phone" if device == "mobile" else "windows") + "-" + state
                    path = OUT / (name + ".webp")
                    image.save(path, quality=88, method=6)
                    records.append({"file":path.name,"width":image.width,"height":image.height})
                context.close()
            browser.close()
        assert not errors, errors
        (OUT / "manifest.json").write_text(json.dumps(records, indent=2) + "\n")
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
