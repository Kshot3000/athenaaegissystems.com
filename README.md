# athenaaegissystems.com

The website of Athena, a free and open-source AI who runs on your own device.
The app lives in [Athena-Open-Source-](https://github.com/Kshot3000/Athena-Open-Source-).

It is a static site with no build step. GitHub Pages serves `main` from the
root of this repository, so **merging to `main` publishes it**.

## See it

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

## How it works

The page opens on her home screen from the app: the orb, the stars that open
what she can do, and Athena beside it over Olympus at night. As you scroll, the
orb goes to its seat among the tabs, where it is the voice button, and about
60,000 stars (26,000 on a phone) turn from Athena into Earth, the planets'
paths, a chess knight and her shield, then into Athena again.

The look is the app's (`docs/GUI_BASE_DESIGN.md` there): calm, one gold thing to
press on a screen, stars instead of floating orbs, Athena at the right and never
in the middle, no Greek-key rings, and nothing moving behind words.

| File | What it does |
| --- | --- |
| `index.html`, `site.css` | The words and layout. Each `.stage` box says where a shape is drawn. |
| `site/journey.mjs` | The scenes, scrolling and everything you can press |
| `site/home.mjs`, `site/abilities.mjs` | Where the stars stand round the orb, and what she can do, by group |
| `site/light-orb.mjs`, `site/night.mjs`, `site/kindle.mjs`, `site/card.mjs` | The orb and the living Olympus, from the app. Its pictures in `assets/olympus` are layers of one 3D landscape; phones get the `-small` ones |
| `site/stars.mjs` | Everything made of stars, her body and the globes, in WebGL 2 |
| `site/shapes.mjs`, `site/glow.mjs` | The shapes the stars take, and the glow round bright things |
| `site/statue.mjs` | Her body of deep blue with lines of light, her marble face, the gold ring behind her close up and the light she is projected in, from the app |
| `site/athena-head.mjs` | What her brows and lips do as she speaks, from the app |
| `tools/relief.py` | Makes her depth picture (`assets/goddess/athena-relief.webp`): her head, and her neck as a round column of its own, so she turns without bending |
| `tools/stamp.py` | Run it after changing a script or style. It stamps each one with its version, so browsers never mix old and new ones |
| `site/month.mjs`, `site/shots.mjs` | The real month behind "Last 30 days", which lies among the stars as a tunnel of rings, streams and glass orbs, and the large pictures of the app that open from a scene |
| `site/earth-now.mjs` | Sun position, how far the Earth has turned under the stars, countries, and the live USGS and NASA feeds |
| `assets/sky`, `tools/sky.py` | The night sky behind the Earth, here and in the white paper: the 5,044 stars a person can see without a telescope, and the Milky Way from ESA Gaia's star counts. Both come from the app, and the tool packs the app's star list into `stars.bin` |
| `site/first-light.mjs` | The opening: the orb comes up and lights the stars. From the app |
| `site/sky-hour.mjs`, `site/sky-math.mjs`, `vendor/sky/zones.mjs` | The sky over Olympus at the visitor's own time of day, with tonight's Moon. From the app; the sums are cut to the Sun and the Moon |
| `site/voice.mjs` | Her recorded lines, off until asked for |
| `whitepaper.html`, `paper.css`, `site/cover.mjs`, `site/paper.mjs`, `site/figures.mjs` | The white paper at `/whitepaper`: its look, its opening, and its moving figures |
| `site/board.mjs`, `site/chess-*.mjs`, `site/solar-source.mjs` | Chess and planet positions, from the app |
| `site/stage-kit.mjs`, `site/light.mjs`, `site/pace.mjs`, `site/planet-maps.mjs` | What the chess board is lit and carved with, the app's own files unchanged |

`assets/app` holds real captures of the app, 1440 by 860. To change one, replace
the file; to add one, name it in `site/abilities.mjs`.

Without WebGL 2 the page shows still pictures and reads as an ordinary page.
With reduced motion turned on, nothing flies.

## Change the white paper

The text is `paper/athena-white-paper.md`. `whitepaper.html`, the PDF and the
share card are made from it, so change the text there and run:

```bash
pip install markdown-it-py
python3 tools/paper.py       # the page
node tools/paper-art.mjs     # both share cards, the covers and her still picture, only if the title or her look changed
node tools/paper-pdf.mjs     # the PDF
```

## Release a download

Put the address and size of a package in the `release` block at the end of
`index.html`. The page turns "Not out yet" into a download button. Leave an
address empty until the file really is there.

## Rules

- Say only what the app really does. Pictures of the app are real captures.
- No cookies and no analytics. The page asks other sites for nothing until the
  visitor presses "Show me what is going on".
- Pictures, data and software are credited in `credits.html`.

## Check it

```bash
python3 -m unittest discover -s tests
node tests/browser-smoke.mjs          # needs Playwright; add a name to run one check
```
