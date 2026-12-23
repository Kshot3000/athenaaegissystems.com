"""Checks on the files themselves: links, pictures, credits and honest downloads."""
import html
import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
PAGES = sorted(ROOT.glob("*.html"))
sys.path.insert(0, str(ROOT / "tools"))
import stamp  # noqa: E402


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids, self.links, self.images, self.tags = [], [], [], []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags.append((tag, attrs))
        if "id" in attrs:
            self.ids.append(attrs["id"])
        for name in ("href", "src"):
            if attrs.get(name):
                self.links.append(attrs[name])
        if tag == "img":
            self.images.append(attrs)


class SiteTest(unittest.TestCase):
    def test_every_local_link_leads_somewhere(self):
        ids = {p.name: Page(p).ids for p in PAGES}
        for path in PAGES:
            for link in Page(path).links:
                if re.match(r"(https?:|mailto:)", link):
                    continue
                file, _, anchor = link.partition("#")
                target = path.name if not file else re.sub(r"\?v=\w+$", "", file).removeprefix("./").lstrip("/") or "index.html"
                if "." not in target:   # GitHub Pages serves whitepaper.html as /whitepaper
                    target += ".html"
                with self.subTest(page=path.name, link=link):
                    self.assertTrue((ROOT / target).is_file())
                    if anchor:
                        self.assertIn(anchor, ids[target])

    def test_pages_are_sound(self):
        for path in PAGES:
            page = Page(path)
            with self.subTest(page=path.name):
                self.assertEqual(len(page.ids), len(set(page.ids)))
                self.assertTrue(all("alt" in image for image in page.images))
                self.assertIn(("html", {"lang": "en"}), page.tags)

    def test_files_named_in_the_code_exist(self):
        for path in (ROOT / "site").glob("*.mjs"):
            code = path.read_text(encoding="utf-8")
            for name in re.findall(r"""["'`](\./assets/[^"'`$]+)["'`]""", code):
                with self.subTest(file=path.name, name=name):
                    self.assertTrue((ROOT / name).exists())
            for name in re.findall(r"""(?:from|import\() ?["'](\.[^"']+)["']""", code):
                with self.subTest(file=path.name, name=name):
                    self.assertTrue((path.parent / name).resolve().is_file())

    def test_downloads_are_never_faked(self):
        text = (ROOT / "index.html").read_text(encoding="utf-8")
        release = json.loads(re.search(r'id="release">(.*?)</script>', text, re.S).group(1))
        self.assertEqual(set(release), set(re.findall(r'data-package="([^"]+)"', text)))
        for name, entry in release.items():
            with self.subTest(package=name):
                self.assertTrue(entry["url"] == "" or entry["url"].startswith("https://"))
        # The page says "Not out yet" by itself; only an address changes that.
        self.assertEqual(text.count('class="soon">Not out yet<'), len(release))

    def test_every_script_and_style_carries_its_version(self):
        for name in stamp.PAGES:
            page = (ROOT / name).read_text(encoding="utf-8")
            self.assertEqual(page, stamp.stamped(page), f"{name}: run python3 tools/stamp.py")

    def test_the_white_paper_is_made_from_its_text(self):
        page, text = (ROOT / "whitepaper.html").read_text(encoding="utf-8"), (ROOT / "paper/athena-white-paper.md").read_text(encoding="utf-8")
        titles = [html.unescape(re.sub("<[^>]+>", "", t)) for t in re.findall(r"<h2 id=[^>]+>(.*?)</h2>", page)]
        self.assertEqual(titles, re.findall(r"^## (.+)$", text.replace("'", "’"), re.M))
        cited = {int(n) for group in re.findall(r"\[(\d+(?:, ?\d+)*)\](?!\()", text) for n in group.split(",")}
        self.assertEqual(cited, set(range(1, page.count('<li id="source-') + 1)))
        self.assertEqual(page.count('class="film"'), text.count("](video/"))

    def test_old_prices_are_gone(self):
        for path in PAGES:
            self.assertNotRegex(path.read_text(encoding="utf-8"), r"\$\d|one-time(?! code)|proprietary")

    def test_credits_ship_with_the_work(self):
        credits = (ROOT / "credits.html").read_text(encoding="utf-8")
        for name in ("Solar System Scope", "Nestaeric", "Shady Tex", "CC BY 4.0", "NASA", "Kokoro", "three.js", "chess.js"):
            self.assertIn(name, credits)


if __name__ == "__main__":
    unittest.main()
