"""Turns the white paper's Markdown into whitepaper.html, and the page into its PDF.

    pip install markdown-it-py
    python3 tools/paper.py            # paper/athena-white-paper.md -> whitepaper.html
    node tools/paper-art.mjs          # its opening -> the share card, the PDF's cover and the still
    node tools/paper-pdf.mjs          # whitepaper.html -> assets/paper/athena-white-paper.pdf

The Markdown opens with a "# Title", then one line with the subtitle, one line
"Version 1.0, December 2026", and "## Abstract". Every "##" becomes a line in the
contents. "[3]" links to number 3 of the list under "## Sources". A picture on a
line of its own becomes a figure: ![what it shows](name.svg "Its caption").
"""
import html
import math
import random
import re
import sys
from pathlib import Path

from markdown_it import MarkdownIt

import stamp

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "paper" / "athena-white-paper.md"
PDF = "./assets/paper/athena-white-paper.pdf"
SITE = "https://athenaaegissystems.com"
INTRODUCTION = "I am Athena. This paper explains how I think, what I remember, and why I ask before I act. I run on your own computer, and my code is open for anyone to read. Hold me to it."


def slug(text, seen):
    base = re.sub(r"[^a-z0-9]+", "-", re.sub(r"^[\d.]+\s*", "", text.lower())).strip("-") or "part"
    name, n = base, 2
    while name in seen:
        name, n = f"{base}-{n}", n + 1
    seen.add(name)
    return name


def plain(token):
    return "".join(t.content for t in token.children if t.type in ("text", "code_inline"))


def body(markdown):
    """The text as HTML, and its contents as (id, title)."""
    md = MarkdownIt("commonmark", {"html": False, "typographer": True}).enable(["table", "replacements", "smartquotes"])
    tokens, seen, contents, sources = md.parse(markdown), {"main", "top"}, [], False
    for i, token in enumerate(tokens):
        if token.type == "heading_open":
            title = plain(tokens[i + 1])
            token.attrSet("id", slug(title, seen))
            if token.tag == "h2":
                contents.append((token.attrGet("id"), title))
                sources = title.lower().endswith("sources")
        elif token.type == "ordered_list_open" and sources:
            token.attrSet("class", "sources")
        elif token.type == "inline" and not sources:
            token.children = [t for child in token.children for t in cite(child)]
    text = md.renderer.render(tokens, md.options, {})
    count = iter(range(1, 1000))
    text = re.sub(r'(<ol class="sources".*?</ol>)', lambda m: re.sub(r"<li>", lambda _: f'<li id="source-{next(count)}">', m[1]), text, flags=re.S)
    text = re.sub(r'<p><img src="([^"]+)" alt="([^"]*)"(?: title="([^"]*)")? ?/?></p>', figure, text)
    text = re.sub(r'<h2 id="([^"]+)">(\d+)\. ', lambda m: f'{constellation(int(m[2]))}\n<h2 id="{m[1]}"><span class="number">{m[2]}.</span> ', text)
    text = text.replace("<table>", '<div class="wide" tabindex="0"><table>').replace("</table>", "</table></div>")
    return text, contents


def constellation(number):
    """A little constellation over each chapter: chapter 3 has three gold stars."""
    dice, count = random.Random(number * 7 + 2), max(1, number)
    span, tall = 34 + 30 * count, 52
    gold = [(22 + 30 * i + dice.uniform(-4, 4), tall / 2 + (dice.uniform(6, 17) * (1 if i % 2 else -1) if count > 1 else 0)) for i in range(count)]
    line = "".join(f'<path d="M{a[0] + (b[0] - a[0]) * .24:.1f} {a[1] + (b[1] - a[1]) * .24:.1f}L{b[0] - (b[0] - a[0]) * .24:.1f} {b[1] - (b[1] - a[1]) * .24:.1f}"/>' for a, b in zip(gold, gold[1:]))
    dust = "".join(f'<circle cx="{dice.uniform(2, span + 60):.1f}" cy="{dice.uniform(3, tall - 3):.1f}" r="{dice.uniform(.5, 1.2):.1f}"/>' for _ in range(7 + count * 2))
    ray = lambda x, y, n: f"M{x:.1f} {y - n:.1f}Q{x:.1f} {y:.1f} {x + n:.1f} {y:.1f}Q{x:.1f} {y:.1f} {x:.1f} {y + n:.1f}Q{x:.1f} {y:.1f} {x - n:.1f} {y:.1f}Q{x:.1f} {y:.1f} {x:.1f} {y - n:.1f}Z"
    stars = "".join(f'<path d="{ray(x, y, 11)}"/><circle cx="{x:.1f}" cy="{y:.1f}" r="2.4"/>' for x, y in gold)
    return f'<svg class="stars" viewBox="0 0 {math.ceil(span + 62)} {tall}" width="{math.ceil(span + 62)}" height="{tall}" aria-hidden="true"><g class="line">{line}</g><g class="dust">{dust}</g><g class="gold-star">{stars}</g></svg>'


def cite(token):
    """[3] and [3, 5] become links to the sources."""
    if token.type != "text" or not re.search(r"\[\d+(?:, ?\d+)*\]", token.content):
        return [token]
    out = []
    for part in re.split(r"(\[\d+(?:, ?\d+)*\])", token.content):
        new = token.copy()
        new.content = part
        if re.fullmatch(r"\[\d+(?:, ?\d+)*\]", part):
            new.type = "html_inline"
            new.content = '<span class="cite">[' + ", ".join(f'<a href="#source-{n}">{n}</a>' for n in re.findall(r"\d+", part)) + "]</span>"
        out.append(new)
    return out


def size(file):
    """Width and height of a JPEG, so the page keeps its place while the picture loads."""
    data, at = file.read_bytes(), 2
    while not 0xC0 <= data[at + 1] <= 0xC3:
        at += 2 + int.from_bytes(data[at + 2:at + 4])
    return int.from_bytes(data[at + 7:at + 9]), int.from_bytes(data[at + 5:at + 7])


def figure(m):
    src, alt, caption = m[1], *((s or "").replace("'", "’") for s in (m[2], m[3]))
    film = re.fullmatch(r"video/([a-z-]+)\.mp4", src)   # a moving figure, drawn by site/figures.mjs over its still
    if film:
        src = f"{film[1]}.jpg"
    file = ROOT / "paper" / src
    if not file.is_file():
        sys.exit(f"The picture {file} is missing.")
    if not alt:
        sys.exit(f"The picture {src} needs a description.")
    note = f"<figcaption>{caption}</figcaption>" if caption else ""
    room = ' width="{}" height="{}"'.format(*size(file)) if file.suffix == ".jpg" else ""
    kind = f' class="film" data-film="{film[1]}"' if film else ""
    return f'<figure{kind}><img src="./paper/{src}" alt="{alt}"{room} loading="lazy">{note}</figure>'


def page(markdown):
    head, rest = markdown.split("\n## ", 1)
    lines = [line.strip() for line in head.splitlines() if line.strip()]
    if len(lines) != 3 or not lines[0].startswith("# "):
        sys.exit('The paper must open with "# Title", a subtitle and a line with its version and date.')
    title, subtitle, version = (html.escape(x.replace("'", "’"), quote=True) for x in (lines[0][2:], lines[1], lines[2]))
    name, _, more = title.partition(": ")
    rest_of_name = f"<span>{more[0].upper()}{more[1:]}</span>" if more else ""
    text, contents = body("## " + rest)
    links = "\n".join(f'    <a href="#{i}">{html.escape(t)}</a>' for i, t in contents)
    return f"""<!doctype html>
<!-- Made by tools/paper.py from paper/athena-white-paper.md. Change the text there. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1">
<title>{title}</title>
<meta name="description" content="{subtitle}">
<meta name="theme-color" content="#050b18">
<link rel="canonical" href="{SITE}/whitepaper">
<meta property="og:type" content="article">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{subtitle}">
<meta property="og:url" content="{SITE}/whitepaper">
<meta property="og:image" content="{SITE}/assets/paper/share.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="./assets/icon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="./assets/icon-192.png">
<link rel="stylesheet" href="./site.css">
<link rel="stylesheet" href="./paper.css">
<script type="module" src="./site/paper.mjs"></script>
<script type="module" src="./site/cover.mjs"></script>
</head>
<body class="railed paper">
<a class="skip" href="#main">Skip to the paper</a>
<canvas id="night" aria-hidden="true"></canvas>
<div id="orb" aria-hidden="true"><canvas></canvas></div>
<canvas id="space" aria-hidden="true"></canvas>
<header class="rail">
  <a class="name" href="./">Athena</a>
  <a class="get" href="./">Back to her site</a>
  <nav aria-label="Contents">
{links}
  </nav>
  <i class="read" aria-hidden="true"></i>
</header>
<main id="main">
<section class="cover" id="top">
  <div class="title">
    <p class="kind">White paper</p>
    <h1>{name}{rest_of_name}</h1>
    <p class="lead">{subtitle}</p>
    <div class="acts"><a class="gold" href="{PDF}" download>Download PDF</a><button class="line" id="introduce" type="button" aria-pressed="false" data-words="{INTRODUCTION}" hidden><i class="mark-icon" style="--icon:url(./assets/marks/voice.svg)" aria-hidden="true"></i><span>Hear her introduce it</span></button></div>
    <p class="small">{version}</p>
  </div>
  <div id="stand"><img src="./assets/paper/cover.webp" width="880" height="1120" alt="Athena, a goddess made of blue and gold starlight, before a great orb of gold clouds and blue waves"></div>
  <p id="caption" role="status"></p>
</section>
<details class="contents"><summary>Contents</summary><nav aria-label="Contents of the paper">
{links}
</nav></details>
<article>
{text}</article>
<aside class="end"><img src="./assets/olympus/orb.webp" alt="" width="800" height="800" loading="lazy"><p class="lead">Read the code. Run the tests. Tell us what is wrong.</p><div class="acts"><a class="line" href="https://github.com/Kshot3000/Athena-Open-Source-">Read the code</a><a class="line" href="./">Meet Athena</a></div></aside>
</main>
<footer>
  <p class="name">Athena</p>
  <nav aria-label="More"><a href="./">Her site</a><a href="https://github.com/Kshot3000/Athena-Open-Source-">Source code</a><a href="./legal">Legal and privacy</a><a href="./credits">Credits</a></nav>
  <p class="small by">Built by <a rel="me" href="https://github.com/Kshot3000" aria-label="Kshot3000 on GitHub"><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>Kshot3000</a> <a rel="me" href="https://x.com/kshot9000" aria-label="kshot9000 on X"><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"/></svg>@kshot9000</a></p>
</footer>
</body>
</html>
"""


if __name__ == "__main__":
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else SOURCE
    (ROOT / "whitepaper.html").write_text(stamp.stamped(page(source.read_text(encoding="utf-8"))), encoding="utf-8")
    print("whitepaper.html")
