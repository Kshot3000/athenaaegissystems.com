/**
 * Draws the white paper's pictures from its own opening, and the site's share
 * card from its home screen, with Chromium:
 *   node tools/paper-art.mjs still    assets/paper/cover.webp      her and the orb, see-through
 *   node tools/paper-art.mjs pdf      assets/paper/pdf-cover.jpg   the PDF's cover
 *   node tools/paper-art.mjs card     assets/paper/share.jpg       the share card, 1200 x 630
 *   node tools/paper-art.mjs home     assets/share.jpg             the site's share card, 1200 x 630
 *   node tools/paper-art.mjs meet     assets/goddess/athena-light.webp   her alone, shown where the page cannot draw her
 *   node tools/paper-art.mjs figures  paper/<name>.jpg            the still under each moving figure
 * The clock is stepped by hand, so a computer without a graphics chip draws the same picture.
 */
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

const require = createRequire(import.meta.url), root = new URL("..", import.meta.url).pathname;
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(join(execSync("npm root -g").toString().trim(), "playwright"))); }
const bare = ".rail,.read,.title,#caption,.skip{display:none!important}body{--rail-w:0px!important}.railed main{margin:0!important}body::before,body::after{display:none}";
const ART = {
  still: { width: 1100, height: 1400, sharp: 1, file: "cover.webp", clear: true, css: `${bare}#night{display:none}html,body{background:#000!important}#top.cover{height:1400px}.paper main{padding:0}#stand{inset:12% 9% 0 -3%}` },
  pdf: { width: 1240, height: 1754, sharp: 1, file: "pdf-cover.jpg", css: `${bare}#top.cover{height:1754px}.paper main{padding:0}#stand{inset:0 -1% 24% -7%}` },
  card: { width: 1200, height: 630, sharp: 2, file: "share.jpg", css: `.rail,.read,.acts,.title .lead,#caption,.skip{display:none!important}body{--rail-w:0px!important;--u:19px!important}.railed main{margin:0!important}.paper main{padding:0 0 0 64px}#top.cover{height:630px;min-height:0}
    #stand{inset:14px 0 -180px 47%}.title{gap:20px}.title h1{font-size:104px}.title h1 span{font-size:36px;margin-top:.5em;max-width:15em}.kind{font-size:25px}.title .small{font-size:23px;color:var(--light)}` },
  home: { from: "", width: 1200, height: 630, sharp: 2, file: "../share.jpg", css: `.acts,#caption,.skip{display:none!important}.rail{opacity:0}body{--rail-w:0px!important;overflow:hidden}` },
  meet: { from: "", scene: "meet", width: 800, height: 1053, sharp: 1.52, size: [1216, 1600], file: "../goddess/athena-light.webp", css: `.rail,header,#caption,.skip,#meet .copy{display:none!important}body{--rail-w:0px!important}.railed main{margin:0!important}#meet .hold{display:block!important}#meet .stage{position:absolute;inset:0}` },
};
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : [...Object.keys(ART), "figures"];
const types = { ".html": "text/html", ".css": "text/css", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };
const server = createServer(async (ask, reply) => {
  try { const path = decodeURIComponent(new URL(ask.url, "http://x").pathname).replace(/\/$/, "/index.html"), data = await readFile(join(root, path)); reply.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); reply.end(data); } catch { reply.writeHead(404); reply.end(); }
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await mkdir(join(root, "assets/paper"), { recursive: true });

for (const name of wanted.filter(name => ART[name])) {
  const { from = "whitepaper.html", scene, width, height, sharp, size = name === "still" ? [880, 1120] : [width, height], file, css, clear } = ART[name], page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: sharp })).newPage();
  page.setDefaultTimeout(150000); page.on("pageerror", error => { throw error; });
  await page.addInitScript(() => {
    let queue = [], time = 0; window.ratio = .3;
    Object.defineProperty(window, "devicePixelRatio", { get: () => window.ratio, set() {} });
    window.requestAnimationFrame = task => queue.push(task); window.cancelAnimationFrame = () => {};
    window.step = (frames, by) => { for (let i = 0; i < frames; i++) { time += by; const now = queue; queue = []; for (const task of now) task(time); } };
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/${from}`);
  await page.addStyleTag({ content: `*{transition:none!important}${css}` });
  if (name === "card") await page.evaluate(() => { document.querySelector(".title .small").textContent = "athenaaegissystems.com/whitepaper"; });
  await page.waitForFunction(() => { window.step(1, 1); return document.documentElement.classList.contains("alive"); }, null, { polling: 200 });
  // A scene further down the page: go there, and let the page measure itself again without its words.
  if (scene) await page.evaluate(id => { document.documentElement.style.scrollBehavior = "auto"; dispatchEvent(new Event("resize")); scrollTo(0, document.getElementById(id).offsetTop + innerHeight * .03); }, scene);
  for (let i = 0; i < (scene ? 18 : 10); i++) { await page.evaluate(() => window.step(20, 29)); await page.waitForTimeout(20); }
  await page.evaluate(n => { window.ratio = n; window.step(3, 29); }, Math.max(sharp, 1.6)); await page.waitForTimeout(500); await page.evaluate(() => { window.step(2, 29); document.querySelector("#stand img")?.remove(); });
  const shot = await page.screenshot({ type: "png" });
  // A see-through picture is taken twice, on black and on white. Her light is added to what is behind it, which no
  // see-through picture can hold, so each dot is made as solid as its light is bright: on the dark page that looks the same.
  const pale = clear && (await page.addStyleTag({ content: "html,body{background:#fff!important}" }), await page.screenshot({ type: "png" }));
  // The browser itself makes the smaller file.
  const data = await page.evaluate(async ([source, light, type, w, h]) => {
    const read = async from => { const image = new Image(); image.src = `data:image/png;base64,${from}`; await image.decode();
      const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h; const pen = canvas.getContext("2d", { willReadFrequently: true }); pen.imageSmoothingQuality = "high"; pen.drawImage(image, 0, 0, w, h); return { canvas, pen }; };
    const dark = await read(source);
    if (light) {
      const sheet = dark.pen.getImageData(0, 0, w, h), on = sheet.data, off = (await read(light)).pen.getImageData(0, 0, w, h).data;
      for (let i = 0; i < on.length; i += 4) {
        const solid = Math.max(255 - Math.max(off[i] - on[i], off[i + 1] - on[i + 1], off[i + 2] - on[i + 2]), on[i], on[i + 1], on[i + 2]);
        for (let k = 0; k < 3; k++) on[i + k] = solid ? Math.min(255, on[i + k] * 255 / solid) : 0;
        on[i + 3] = solid;
      }
      dark.pen.putImageData(sheet, 0, 0);
    }
    return dark.canvas.toDataURL(type, .87).split(",")[1];
  }, [shot.toString("base64"), pale ? pale.toString("base64") : "", file.endsWith("webp") ? "image/webp" : "image/jpeg", ...size]);
  await writeFile(join(root, "assets/paper", file), Buffer.from(data, "base64")); console.log(file);
}
if (wanted.includes("figures")) {
  const page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/whitepaper.html`);
  const stills = await page.evaluate(async () => {
    const { FILMS, drawFilm } = await import("./site/figures.mjs"), art = new Image(), made = {}; art.src = "./assets/olympus/orb.webp"; await art.decode();
    await Promise.all(['500 20px Cinzel', '400 20px "DM Sans"', '600 20px "DM Sans"'].map(font => document.fonts.load(font)));
    const { readStars } = await import("./site/figures.mjs"), picture = async src => { const image = new Image(); image.src = src; await image.decode(); return image; };
    const maps = { day: await picture("./assets/earth/day.webp"), night: await picture("./assets/earth/night.webp"), sky: await picture("./assets/earth/sky-small.webp") };
    const heavens = { band: await picture("./assets/sky/milky-way.webp"), stars: readStars(await (await fetch("./assets/sky/stars.bin")).arrayBuffer()) };
    for (const [name, film] of Object.entries(FILMS)) {
      const canvas = document.createElement("canvas"), size = film.earth ? 2400 : 1600; canvas.width = size; canvas.height = size * .625;
      drawFilm(canvas.getContext("2d"), name, film.still, { art, maps, heavens }); made[name] = canvas.toDataURL("image/jpeg", .86).split(",")[1];
    }
    return made;
  });
  for (const [name, data] of Object.entries(stills)) await writeFile(join(root, "paper", `${name}.jpg`), Buffer.from(data, "base64"));
  console.log(Object.keys(stills).join(" "));
}
await browser.close(); server.close();
