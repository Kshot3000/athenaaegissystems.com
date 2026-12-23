/** Prints whitepaper.html to assets/paper/athena-white-paper.pdf with Chromium, in the dark design of paper-pdf.css. Needs pdftotext. */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { createRequire } from "node:module";
import { execFileSync, execSync } from "node:child_process";

const require = createRequire(import.meta.url), root = new URL("..", import.meta.url).pathname, file = join(root, "assets/paper/athena-white-paper.pdf");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(join(execSync("npm root -g").toString().trim(), "playwright"))); }
const types = { ".html": "text/html", ".css": "text/css", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const server = createServer(async (ask, reply) => {
  const path = decodeURIComponent(new URL(ask.url, "http://x").pathname);
  if (/cover\.mjs|figures\.mjs/.test(path)) { reply.writeHead(404); return reply.end(); }   // the PDF holds still
  try { const data = await readFile(join(root, path)); reply.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); reply.end(data); } catch { reply.writeHead(404); reply.end(); }
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const home = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
await page.goto(`${home}whitepaper.html`);
await page.emulateMedia({ media: "screen", reducedMotion: "reduce" });
await page.addStyleTag({ url: `${home}tools/paper-pdf.css` });
await page.evaluate(async () => {
  document.querySelector(".contents").open = true;
  for (const image of document.images) { image.loading = "eager"; await image.decode().catch(() => {}); }
  await document.fonts.load("500 20px Cinzel"); await document.fonts.ready;
});
const print = () => page.pdf({ path: file, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
await print();
// The contents need page numbers, which are known only once it is printed. So it is printed twice.
const flat = text => text.replace(/[\s\u00ad]+/g, "").toLowerCase();
const pages = execFileSync("pdftotext", ["-layout", file, "-"], { maxBuffer: 1 << 26 }).toString().split("\f").map(text => text.split("\n").map(flat).filter(Boolean));
const heads = (lines, title) => lines.some((_, i) => [1, 2, 3].some(n => lines.slice(i, i + n).join("") === title));   // alone on its line, or on up to three
await page.evaluate(places => { document.querySelectorAll(".contents nav a").forEach((a, i) => { a.dataset.page = places[i] || ""; }); },
  (await page.$$eval(".contents nav a", all => all.map(a => a.textContent))).map(title => pages.findIndex((lines, i) => i > 1 && heads(lines, flat(title))) + 1));
await print();
await browser.close(); server.close(); console.log(`${pages.length - 1} pages`);
