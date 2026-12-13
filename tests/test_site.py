"""Dependency-free static-site checks for the public Athena/Aegis website."""
import re
import unittest
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
PAGES = sorted(ROOT.glob("*.html"))
PUBLIC = {p.name for p in PAGES if p.name != "404.html"}


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.refs = []
        self.tags = []
        self.images = []
        self.meta = {}
        self.titles = []
        self.h1_count = 0

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        self.tags.append(tag)
        if values.get("id"):
            self.ids.append(values["id"])
        if tag == "h1":
            self.h1_count += 1
        if tag == "meta":
            key = values.get("name") or values.get("property")
            if key:
                self.meta[key] = values.get("content", "")
        if tag in ("a", "link") and values.get("href"):
            self.refs.append(values["href"])
        if tag in ("img", "script", "source") and values.get("src"):
            self.refs.append(values["src"])
        if tag == "source" and values.get("srcset"):
            for item in values["srcset"].split(","):
                self.refs.append(item.strip().split(" ")[0])
        if tag == "img":
            self.images.append(values)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)


def load_pages():
    data = {}
    for page in PAGES:
        parser = PageParser()
        parser.feed(page.read_text(encoding="utf-8"))
        parser.close()
        data[page.name] = parser
    return data


class SiteIntegrity(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = load_pages()

    def test_has_expected_pages(self):
        self.assertGreaterEqual(len(PUBLIC), 7)
        for name in ("index.html", "athena.html", "aegis.html", "experience.html",
                     "editions.html", "integration.html", "legal.html", "404.html"):
            self.assertTrue((ROOT / name).is_file(), name)

    def test_semantics_and_unique_ids(self):
        for name, parser in self.pages.items():
            with self.subTest(page=name):
                self.assertEqual(1, parser.h1_count, "exactly one H1")
                self.assertIn("main", parser.tags)
                self.assertEqual(len(parser.ids), len(set(parser.ids)), "duplicate id")
                for img in parser.images:
                    self.assertIn("alt", img, "image needs alt text, possibly empty if decorative")

    def test_internal_urls_and_anchors(self):
        for name, parser in self.pages.items():
            for ref in parser.refs:
                with self.subTest(source=name, href=ref):
                    url = urlsplit(ref)
                    if url.scheme or url.netloc or ref.startswith("//"):
                        continue
                    relative = unquote(url.path or name).replace("\\", "/").lstrip("/") or "index.html"
                    target = (ROOT / relative).resolve()
                    self.assertTrue(target.is_relative_to(ROOT), "link escapes site root")
                    self.assertTrue(target.exists(), "missing local link or asset")
                    if url.fragment and target.suffix.lower() == ".html":
                        other = self.pages.get(target.name)
                        self.assertIsNotNone(other, "target page not parsed")
                        if other:
                            self.assertIn(unquote(url.fragment), other.ids, "missing anchor")

    def test_stylesheet_assets(self):
        for path in ROOT.glob("*.css"):
            content = path.read_text(encoding="utf-8")
            for raw in re.findall(r"url\(\s*([^)]*?)\s*\)", content):
                ref = raw.strip(" \t\r\n\"'")
                if not ref or ref.startswith(("data:", "http:", "https:", "#")):
                    continue
                with self.subTest(stylesheet=path.name, url=ref):
                    asset = unquote(ref).split("?")[0].split("#")[0]
                    self.assertTrue((path.parent / asset).exists())

    def test_sharing_metadata(self):
        for name in PUBLIC:
            with self.subTest(page=name):
                content = (ROOT / name).read_text(encoding="utf-8")
                self.assertIn('<link rel="canonical"', content)
                self.assertEqual(content.count('name="twitter:card"'), 1)
                for field in ("og:title", "og:description", "og:image:alt"):
                    self.assertTrue(self.pages[name].meta.get(field), field)
                self.assertIn('property="og:image"', content)
                self.assertIn('property="og:url"', content)
                self.assertIn("<title>", content)

    def test_nested_not_found_links_resolve_from_site_root(self):
        for ref in self.pages["404.html"].refs:
            if not ref.startswith("#"):
                self.assertTrue(ref.startswith("/"), ref)

    def test_paired_art_and_release_clarity(self):
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        editions = (ROOT / "editions.html").read_text(encoding="utf-8")
        scenery = (ROOT / "living-realms.css").read_text(encoding="utf-8")
        self.assertIn("assets/goddess/source/athena-launch.webp", home)
        # 2026-12-11: Aegis is the flaming Spartan shield, not a warrior,
        # and the app imagery is real captures, not prototype stills.
        self.assertIn("assets/aegis-flaming-shield.webp", home)
        self.assertIn("assets/app-20261212/desktop-main.webp", home)
        self.assertIn("athena-water.webp", scenery)
        for warrior in ("aegis-cybernetic", "aegis-spartan-patrol", "aegis-fire.webp", "aegis-spartan-guardian"):
            self.assertNotIn(warrior, home + scenery)
            self.assertNotIn(warrior, (ROOT / "aegis.html").read_text(encoding="utf-8"))
        self.assertIn("Qwen3.5-4B", editions)
        self.assertNotIn("Google Play release planned", editions)
        self.assertIn("not yet available", editions)

    def test_claims_match_current_app_plan(self):
        # Kyle 2026-12-07: the Developer Edition app was abolished.
        for name in self.pages:
            text = (ROOT / name).read_text(encoding="utf-8")
            self.assertNotIn("Developer Edition", text, name)
        script = (ROOT / "goddess-workspace.js").read_text(encoding="utf-8")
        self.assertNotIn("Developer Edition", script)

    def test_model_tiers_match_the_locked_plan(self):
        # Kyle 2026-12-12 (docs/MODEL_POLICY.md in the Athena repo):
        # capable PC = Qwen4-35B-A3B, lighter PC = Qwen3.5-4B, phone =
        # Qwen3.5-4B on Hexagon, separate 0.8B Lite on CPU.
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        editions = (ROOT / "editions.html").read_text(encoding="utf-8")
        athena = (ROOT / "athena.html").read_text(encoding="utf-8")
        self.assertIn("<span>WINDOWS / PLANNED</span><strong>Qwen4-35B-A3B</strong><small>Capable PCs · Qwen3.5-4B on lighter PCs", home)
        self.assertIn("<span>ANDROID / PLANNED</span><strong>Qwen3.5-4B</strong>", home)
        self.assertIn("href=\"./editions.html#mobile\"><span>ANDROID / PLANNED</span><strong>Qwen3.5-4B</strong><small>Aegis included", home)
        self.assertIn("ATHENA MOBILE</strong><small>Planned: Qwen3.5-4B + Aegis", athena)
        self.assertIn('<p class="edition-model">Qwen4-35B-A3B <span>planned for capable PCs · Qwen3.5-4B on lighter PCs', editions)
        self.assertIn('<p class="edition-model">Qwen3.5-4B <span>Standard · requires compatible Snapdragon Hexagon hardware', editions)
        self.assertIn("Qwen3.5-4B for the current Windows bundle and Android Standard", home)
        self.assertIn("Lite · runs on the CPU", editions)
        for page in (home, athena, editions):
            self.assertIn("Qwen3.5-0.8B", page)
            self.assertNotIn("Qwen3.5-2B", page)
        # The superseded plans must not come back: 2B as the phone
        # model, 27B on PC, or one 4B for every PC.
        for name, text in (("index.html", home), ("editions.html", editions), ("athena.html", athena)):
            self.assertNotRegex(text, r"<strong>Qwen3\.5-2B</strong>|Qwen3\.5-2B \+ Aegis|edition-model\">Qwen3\.5-2B|27B", name)
            self.assertNotIn("The standard PC release will be one signed Windows installer containing Athena, Aegis, the Qwen3.5-4B model", text, name)
        # The scripted prototype (and its model chip) was removed 2026-12-11.
        script = (ROOT / "goddess-workspace.js").read_text(encoding="utf-8")
        self.assertNotIn("gw-orb", script)
        preview = (ROOT / "terminal-preview.js").read_text(encoding="utf-8")
        self.assertNotIn("27B", preview)
        self.assertIn("Qwen4-35B-A3B on capable PCs, Qwen3.5-4B on lighter PCs and on phones", preview)

    def test_pricing_is_one_time_everywhere(self):
        # Owner, 2026-12-10: "its one time pricing". No page or script may
        # describe a subscription, a monthly charge or a plan.
        import re
        files = [*self.pages, *(p.name for p in ROOT.glob("*.js"))]
        for name in files:
            text = (ROOT / name).read_text(encoding="utf-8")
            self.assertNotRegex(text, r"(?i)\$1\.99\s*(/|a|per)\s*month|\$1\.99 (subscription|plan)|while you subscribe|One subscription", name)
            for price in re.findall(r"\$1\.99[^<\"]{0,24}", text):
                self.assertNotIn("month", price, name)

    def test_current_gui_only(self):
        for name, parser in self.pages.items():
            for ref in parser.refs:
                self.assertNotRegex(ref, r"athena-constellation-(windows|android|developer|aegis|reduced)|(?:athena|aegis)-(?:pc|mobile)-(?:concept|terminal|transparent)|athena-aegis-platform-promo")
        preview = (ROOT / "terminal-preview.html").read_text()
        for token in ('assets/app-20261212/desktop-main.webp', 'assets/app-20261212/phone-main.webp',
                      'assets/app-20261212/desktop-tools.webp', 'assets/app-20261212/desktop-conversation.webp'):
            self.assertIn(token, preview)
        # No scripted prototype, floating orbs or fictional data may return.
        for fiction in ('gw-app', 'gw-orb', 'tides.md', 'Harbor study', 'goddess/stills/'):
            self.assertNotIn(fiction, preview)
        self.assertNotIn("$1.99/month", preview)
        self.assertIn("Desktop layout captured in a browser with no model running", preview)
        self.assertIn("This browser preview shows 16 available tools and 55 planned", preview)

    def test_sitemap_and_vector_art(self):
        ET.parse(ROOT / "sitemap.xml")
        for image in (ROOT / "assets").glob("*.svg"):
            with self.subTest(svg=image.name):
                ET.parse(image)
        content = (ROOT / "CNAME").read_text(encoding="utf-8").strip()
        self.assertEqual("athenaaegissystems.com", content)


    def test_real_captures_carry_cache_bust(self):
        # 2026-12-11: prototype stills (with repainted pixels) are gone from
        # every page; real captures and every changed CSS/JS carry the new
        # cache-bust so browsers and the CDN stop serving the old site.
        import re
        for page in self.pages:
            text = (ROOT / page).read_text(encoding="utf-8")
            self.assertNotIn("assets/app-20261211/", text, page)
            self.assertNotIn("goddess/stills/", text, page)
            self.assertNotIn("prerecorded voice samples", text, page)
            for ref in re.findall(r"(?:assets/app-20261212/[a-z0-9-]+\.webp|assets/aegis-flaming-shield\.webp|goddess-workspace\.(?:css|js)|guardian\.css|living-realms\.css)[^\"' )]*", text):
                version = "20261212-stars" if ref.startswith("assets/app-20261212/") else "20261211-real-app"
                self.assertTrue(ref.endswith("?v=" + version), f"{page}: {ref}")
                self.assertTrue((ROOT / ref.split("?")[0]).is_file(), ref)


if __name__ == "__main__":
    unittest.main()
