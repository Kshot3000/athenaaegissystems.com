/** Drives the real page in Chromium: the drawing, the globe, chess, phone width and the plain fallback. */
import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(join(execSync("npm root -g").toString().trim(), "playwright"))); }
const root = new URL("..", import.meta.url).pathname;
const types = { ".html": "text/html", ".css": "text/css", ".mjs": "text/javascript", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".mp3": "audio/mpeg", ".woff2": "font/woff2" };
const server = createServer(async (ask, reply) => {
  let path = normalize(decodeURIComponent(new URL("http://x" + ask.url).pathname)).replace(/\/$/, "/index.html");
  if (!extname(path)) path += ".html";   // as GitHub Pages does
  try { const data = await readFile(join(root, path)); reply.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); reply.end(data); } catch { reply.writeHead(404, { "content-type": "text/html" }); reply.end(await readFile(join(root, "404.html"))); }
});
await new Promise(done => server.listen(0, done));
const home = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });

async function visit(options, { feeds = "live", init, path = "" } = {}) {
  const context = await browser.newContext(options), page = await context.newPage(), wrong = [];
  page.on("pageerror", error => wrong.push(error.stack));
  page.on("console", line => { if (line.type() === "error" && !/ERR_FAILED/.test(line.text()) || /could not start|did not load/.test(line.text())) wrong.push(line.text()); });
  await page.route(url => !url.href.startsWith(home), route => {
    const url = route.request().url();
    if (feeds === "live" && url.includes("earthquake.usgs.gov")) return route.fulfill({ headers: { "access-control-allow-origin": "*" }, json: { features: [{ properties: { mag: 6.1, place: "<b>test</b> sea", time: Date.now() - 3600e3, url: "javascript:alert(1)" }, geometry: { coordinates: [140, 36, 10] } }] } });
    return route.abort();
  });
  if (init) await page.addInitScript(init);
  await page.goto(home + path);
  return { context, page, wrong };
}
const ready = page => page.waitForFunction(() => document.querySelectorAll("#planet-list button").length === 10, null, { polling: 200, timeout: 40000 });
const go = async (page, id) => { await page.evaluate(id => { document.documentElement.style.scrollBehavior = "auto"; const n = document.getElementById(id); scrollTo(0, id === "top" ? 0 : n.offsetTop + 2); }, id); await page.waitForFunction(id => id === "questions" || document.getElementById(id).dataset.scene === document.documentElement.dataset.scene, id, { polling: 100 }); };
const fits = async (page, name) => {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(wide <= 0, `${name}: ${wide}px too wide`);
};

const checks = {
  async desktop() {
    const { context, page, wrong } = await visit({ viewport: { width: 1396, height: 889 } }); await ready(page);
    assert.equal(await page.evaluate(() => document.documentElement.className), "alive");
    assert.equal(await page.evaluate(() => document.querySelectorAll(".star:not([hidden])").length), 18);
    const over = await page.evaluate(() => { const at = [...document.querySelectorAll(".star:not([hidden]),.under,#touch")].map(n => [n.textContent, n.getBoundingClientRect()]), hits = []; at.forEach(([a, p], i) => at.slice(i + 1).forEach(([b, q]) => { if (p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom) hits.push(`${a} on ${b}`); })); return hits; });
    assert.deepEqual(over, [], "nothing lies on anything");
    await page.locator(".star", { hasText: "Night sky" }).click(); await page.waitForFunction(() => document.documentElement.dataset.scene === "explore", null, { polling: 100 });
    assert.equal(await page.locator("#group-list [aria-pressed=true]").textContent(), "World"); assert.match(await page.locator("#ability p").textContent(), /constellation/);
    for (const group of await page.locator("#group-list button").all()) { await group.click(); for (const one of await page.locator("#ability-list button").all()) { await one.click(); await page.waitForFunction(id => document.querySelector("#ability img").src.endsWith(`/${id}.webp`), await one.getAttribute("data-id"), { polling: 50 }); } }
    assert.equal(await page.locator('header nav [aria-current]').textContent(), "Explore");
    await go(page, "month"); await page.click("#month-start button"); assert.match(await page.locator("#month-card h3").textContent(), /dying star/); await page.locator('#month-card [data-go="-1"]').click(); assert.match(await page.locator("#month-card .small").textContent(), /5 of 5/);
    await page.locator('#month-card [data-go="0"]').click(); assert.ok(await page.locator("#month-card").isHidden());
    for (const button of await page.locator(".shots button").all()) { const said = await button.textContent(); await button.scrollIntoViewIfNeeded(); await button.click(); assert.equal(await page.locator("#shot strong").textContent(), `“${said}”`); await page.waitForFunction(() => { const i = document.querySelector("#shot img"); return i.complete && i.naturalWidth === 1440; }, null, { polling: 50 }); await page.click("#shot [data-close]"); }
    await go(page, "world"); await page.click("#happening"); await page.locator("#world-card h3").getByText("Magnitude 6.1").waitFor();
    assert.equal(await page.locator("#world-card p").first().textContent(), "<b>test</b> sea", "feed text stays text");
    assert.equal(await page.locator("#world-card a").count(), 0, "only https links");
    const box = await page.locator("#globe").boundingBox(); await page.mouse.click(box.x + box.width / 2 + 20, box.y + box.height / 2 + 20);
    await page.locator("#world-card p").getByText("by the sun").waitFor();
    await go(page, "planets"); await page.locator('[data-id="saturn"]').click(); assert.match(await page.locator("#planet-card p").first().textContent(), /km from Earth/);
    await go(page, "aegis"); await page.locator('[data-answer="no"]').click(); assert.match(await page.locator("#ask-words").textContent(), /nothing was opened/);
    await fits(page, "desktop"); assert.deepEqual(wrong, []); await context.close();
  },
  async chess() {
    const { context, page, wrong } = await visit({ viewport: { width: 900, height: 640 } }); await ready(page);
    await go(page, "chess"); await page.click("#chess-start"); await page.locator("#chess-status").getByText("Your move").waitFor({ timeout: 30000 });
    await page.fill("#chess-move", "e4"); await page.press("#chess-move", "Enter");
    await page.waitForFunction(() => document.getElementById("chess-status").textContent === "Your move" && !/board is set/.test(document.getElementById("chess-words").textContent), null, { polling: 200, timeout: 40000 });
    await page.click("#chess-back"); assert.match(await page.locator("#chess-words").textContent(), /move is back/);
    assert.deepEqual(wrong, []); await context.close();
  },
  async phone() {
    const { context, page, wrong } = await visit({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }, { feeds: "down" }); await ready(page);
    for (const id of ["meet", "explore", "month", "world", "planets", "chess", "aegis", "download"]) {
      await go(page, id); await fits(page, id);
      const cut = await page.evaluate(id => { const c = document.querySelector(`#${id} .copy`).getBoundingClientRect(); return Math.round(Math.max(c.bottom - innerHeight, 60 - c.top)); }, id);
      assert.ok(cut <= 0, `${id}: words are cut off by ${cut}px`);
    }
    // No download before the user agreement is accepted.
    await go(page, "download"); const gets = page.locator("#packages a.gold"), address = () => gets.evaluateAll(all => all.map(one => one.getAttribute("href")));
    assert.deepEqual(await address(), [null, null]); await gets.first().click({ force: true }); assert.match(await page.locator("#agree-first").textContent(), /Tick the box/); assert.ok(page.url().startsWith(home));
    await page.check("#agree"); assert.ok((await address()).every(one => one?.startsWith("https://github.com/Kshot3000/Athena-Open-Source-/releases/download/"))); assert.equal(await page.locator("#agree-first").textContent(), "");
    await go(page, "top"); const under = await page.evaluate(() => { const b = document.querySelector(".under").getBoundingClientRect(), o = document.getElementById("touch").getBoundingClientRect(); return [b.bottom - innerHeight, o.width, o.bottom - b.top]; });
    assert.ok(under[0] <= 0 && under[1] > 180 && under[2] <= 0, `the orb and the words fit: ${under}`);
    await go(page, "world"); await page.click("#happening"); await page.locator("#world-note").getByText("saved on").waitFor();
    assert.deepEqual(wrong, []); await context.close();
  },
  async slash() {
    const { context, page } = await visit({ viewport: { width: 1396, height: 889 }, reducedMotion: "reduce" }, { path: "whitepaper/?from=chat#abstract" });
    await page.waitForURL(home + "whitepaper?from=chat#abstract"); assert.match(await page.title(), /open-source AI/);
    for (const lost of ["assets/", "nothing/", "/example.com/"]) {
      await page.goto(home + lost); await page.waitForFunction(() => document.querySelector("main").style.visibility !== "hidden"); await page.waitForTimeout(300);
      assert.equal(page.url(), home + lost); assert.ok(await page.getByText("There is nothing here but stars").isVisible());
    }
    await context.close();
  },
  async paper() {
    const { context, page, wrong } = await visit({ viewport: { width: 1396, height: 889 } }, { path: "whitepaper" });
    await page.waitForFunction(() => document.documentElement.classList.contains("alive"), null, { polling: 200, timeout: 40000 });
    await page.click("#introduce"); await page.locator("#caption").getByText("I am Athena").waitFor(); await page.click("#introduce");
    for (const link of (await page.locator(".rail nav a").all()).slice(-3)) { const id = (await link.getAttribute("href")).slice(1); await link.click(); await page.waitForFunction(id => document.querySelector(".rail nav [aria-current]")?.hash === `#${id}`, id, { polling: 100 }); }
    assert.equal(await page.locator(".film canvas").count(), await page.locator(".film").count(), "every figure is drawn");
    assert.ok((await context.request.get(home + (await page.locator(".title .gold").getAttribute("href")).slice(2))).ok(), "the PDF is there");
    await fits(page, "paper"); assert.deepEqual(wrong, []); await context.close();
    const phone = await visit({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" }, { path: "whitepaper" });
    await phone.page.locator(".contents summary").click(); await phone.page.locator(".contents nav a").last().click(); await phone.page.waitForFunction(() => scrollY > 3000, null, { polling: 100 });
    assert.ok(await phone.page.locator("#stand img").evaluate(image => image.naturalWidth > 0), "the still opening shows");
    await fits(phone.page, "paper on a phone"); assert.deepEqual(phone.wrong, []); await phone.context.close();
  },
  async plain() {   // no WebGL 2, and motion turned down
    const { context, page, wrong } = await visit({ viewport: { width: 1000, height: 700 }, reducedMotion: "reduce" }, { init: () => { HTMLCanvasElement.prototype.getContext = () => null; } });
    await page.waitForFunction(() => document.documentElement.classList.contains("flat"), null, { polling: 100 });
    assert.ok(await page.locator(".still").isVisible()); await fits(page, "plain"); assert.deepEqual(wrong, []); await context.close();
  },
  async voice() {
    const { context, page, wrong } = await visit({ viewport: { width: 800, height: 600 } });
    await page.click("#hear"); await page.locator("#caption").getByText("I am Athena").waitFor(); await page.click("#hear");
    await page.waitForFunction(() => document.getElementById("caption").textContent === ""); assert.deepEqual(wrong, []);
    // Every recording is speech at the same loudness. One was once nearly full-volume noise.
    for (const file of (await readdir(join(root, "assets/voice"))).filter(name => name.endsWith(".mp3"))) {
      const loud = await page.evaluate(async file => { const tape = (await new OfflineAudioContext(1, 1, 24000).decodeAudioData(await (await fetch(`./assets/voice/${file}`)).arrayBuffer())).getChannelData(0); return Math.sqrt(tape.reduce((sum, v) => sum + v * v, 0) / tape.length); }, file);
      assert.ok(loud > .05 && loud < .2, `${file} is not speech: loudness ${loud.toFixed(2)}`);
    }
    await context.close();
  },
};
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(checks);
let failed = 0;
for (const name of names) { try { await checks[name](); console.log("ok  ", name); } catch (error) { failed++; console.log("FAIL", name, error.message.slice(0, 600)); } }
await browser.close(); server.close(); process.exit(failed ? 1 : 0);
