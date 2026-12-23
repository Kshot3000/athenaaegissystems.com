"""Stamps the pages with the version of every script and style they use.

Browsers keep a file for ten minutes, so after a change a visitor could get a
new script next to an old one. Each page lists its scripts and styles with a
mark made from what is in them: a changed file has a new address.

    python3 tools/stamp.py
"""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGES = ("index.html", "whitepaper.html")


def mark(path):
    return f"{path}?v={hashlib.sha256((ROOT / path).read_bytes()).hexdigest()[:8]}"


def stamped(html):
    """The page with every address up to date."""
    scripts = {f"./{path}": f"./{mark(path)}" for path in sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / "site").glob("*.mjs"))}
    html = re.sub(r'<script type="importmap">.*?</script>\n', "", html, flags=re.S)
    table = '<script type="importmap">' + json.dumps({"imports": scripts}, separators=(",", ":")) + "</script>\n"
    html = html.replace('<script type="module"', table + '<script type="module"', 1)
    return re.sub(r'((?:href|src)="\./)((?:site/)?[\w-]+\.(?:css|mjs))(?:\?v=\w+)?"', lambda m: f'{m[1]}{mark(m[2])}"', html)


if __name__ == "__main__":
    for name in PAGES:
        page = ROOT / name
        page.write_text(stamped(page.read_text(encoding="utf-8")), encoding="utf-8")
        print(name)
