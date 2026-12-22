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

About 60,000 stars (26,000 on a phone) form Athena. As you scroll, the same
stars become Earth, the planets' paths, a chess knight, a strand of DNA and her
shield, then Athena again.

| File | What it does |
| --- | --- |
| `index.html`, `site.css` | The words and layout. Each `.stage` box says where a shape is drawn. |
| `site/journey.mjs` | The scenes, scrolling and everything you can press |
| `site/stars.mjs` | All WebGL 2 drawing except the chess board |
| `site/sky.mjs` | The living galaxy behind every scene, each scene's colours, and the glow |
| `site/shapes.mjs` | The shapes the stars take |
| `site/statue.mjs`, `site/core.mjs`, `site/worlds.mjs`, `site/athena-head.mjs` | Her body of light, her sculpted face, hair and crown, her core and the little worlds, from the app |
| `site/earth-now.mjs` | Sun position, countries, and the live USGS and NASA feeds |
| `site/voice.mjs` | Her recorded lines, off until asked for |
| `site/board.mjs`, `site/chess-*.mjs`, `site/solar-source.mjs` | Chess and planet positions, from the app |

Without WebGL 2 the page shows a picture of her and reads as an ordinary page.
With reduced motion turned on, nothing flies.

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
