/**
 * The page's one long shot. It opens on her home screen from the app: the orb,
 * the stars round it and Athena beside it, over Olympus at night. As you
 * scroll, the orb goes to its seat among the tabs and her stars become
 * everything she shows you, then her again. Each section holds still while
 * you read; its `.stage` box says where its shape belongs, so the drawing
 * always follows the layout.
 */
import { GROUPS } from "./abilities.mjs";
import { createHome } from "./home.mjs";
import { ORB, createOrb } from "./light-orb.mjs";
import { AWAKE, createNight, runOut } from "./night.mjs";
import { PLAIN, easeSky, moonSpot, readSky } from "./sky-hour.mjs";
import { strongCard } from "./card.mjs";
import { advanceSpeech } from "./athena-head.mjs";
import { CLOSE, STATUE, gestureOf, groundOf, headPose, statuePlace, statuePose } from "./statue.mjs";
import { drift, earth, halo, herself, knight, month, orbits, shield, tube } from "./shapes.mjs";
import { MIDDLE, PLACES, POSTS, SOURCES, STORIES, dayName, orbSize, ringOf, seatNames } from "./month.mjs";
import { createShots } from "./shots.mjs";
import { createSpace, picture, pixels } from "./stars.mjs";
import { ago, countryAt, dayAt, happening, readCountries, spotOf, starTime, sunOver } from "./earth-now.mjs";
import { createVoice, settle } from "./voice.mjs";

const $ = id => document.getElementById(id), root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 760px)"), roomy = matchMedia("(min-width: 1120px) and (min-height: 541px)");
const coarse = matchMedia("(pointer: coarse)").matches, small = coarse || Math.min(screen.width, screen.height) < 700;
const TINT = [.384, .898, 1], AMBER = [.773, .651, .42], GATHER = 5.5;   // seconds for her stars to form her
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t);
const make = (tag, text = "", kind = "") => { const node = document.createElement(tag); if (text) node.textContent = text; if (kind) node.className = kind; return node; };

const LINES = {
  arrive: { id: "hello", words: "I am Athena. I live on your own device, and I answer to you. Scroll, and I will show you my world." },
  month: { id: "month", words: "Ask me what people are saying about anything. Every light here is one public post, and the gold ring is today." },
  world: { id: "world", words: "This is Earth, as the sun is lighting it at this moment. Ask me what is going on in the world, and I will take you to each place." },
  planets: { id: "sky", words: "Here are the planets, where they really stand tonight." },
  chess: { id: "chess", words: "Shall we play? You have the white pieces. Take your time." },
  aegis: { id: "aegis", words: "Before I change anything that matters, I stop, and I ask you." },
  home: { id: "home", words: "Everything you have seen is made of the same stars. When you are ready, bring me home." },
};
const links = [...document.querySelectorAll("header nav a")], scenes = [...document.querySelectorAll(".scene")].map(node => ({ node, id: node.dataset.scene, hold: node.querySelector(".hold"), stage: node.querySelector(".stage"), box: null }));
const at = id => scenes.findIndex(s => s.id === id);

// --- The page's ordinary parts, which work without any drawing ---------------
const caption = text => { $("caption").textContent = text; };
const voice = createVoice({ caption, changed(on) {
  $("voice").setAttribute("aria-pressed", String(on)); $("voice").querySelector("span").textContent = on ? "Voice on" : "Hear her";
  $("voice").setAttribute("aria-label", on ? "Turn her voice off" : "Hear her"); $("hear").textContent = on ? "Stop her voice" : "Hear her speak"; $("touch").setAttribute("aria-label", on ? "Stop her voice" : "Hear Athena speak");
} });
const here = () => scenes[Math.round(where)]?.id;
let pulse = 0;   // the orb answers a press
for (const id of ["voice", "hear", "touch"]) $(id).addEventListener("click", () => { pulse = 1; void voice.toggle(LINES[here()] ?? LINES.arrive); });

for (const [id, { url, size }] of Object.entries(JSON.parse($("release").textContent))) {
  if (!/^https:\/\//.test(url)) continue;
  const row = document.querySelector(`[data-package="${id}"]`), link = make("a", size ? `Download, ${size}` : "Download", "gold");
  link.setAttribute("aria-label", `Download ${row.querySelector("h3").textContent}`); row.querySelector(".soon").replaceWith(link);
  // Nobody downloads her before accepting the user agreement: until the box is ticked there is no address to follow.
  const box = document.getElementById("agree"), first = document.getElementById("agree-first"), draw = () => {
    if (box.checked) { link.href = url; link.removeAttribute("role"); link.removeAttribute("tabindex"); link.removeAttribute("aria-disabled"); first.textContent = ""; }
    else { link.removeAttribute("href"); link.setAttribute("role", "link"); link.tabIndex = 0; link.setAttribute("aria-disabled", "true"); }
  };
  const ask = event => { if (box.checked || event.type === "keydown" && event.key !== "Enter") return; event.preventDefault(); first.textContent = "Tick the box first."; box.focus(); };
  box.addEventListener("change", draw); link.addEventListener("click", ask); link.addEventListener("keydown", ask); draw();
}
for (const node of $("ask").querySelectorAll("button")) node.addEventListener("click", () => {
  $("ask-words").textContent = node.dataset.answer === "yes" ? "You allowed it once, so she would open Boiler letter.txt now. Next time she asks again." : "You said no, so nothing was opened.";
});

// --- What she can do: six groups, one picture at a time ----------------------
const mark = id => { const icon = make("i", "", "mark-icon"); icon.style.setProperty("--icon", `url(${new URL(`./assets/marks/${id}.svg`, document.baseURI)})`); return icon; };
let shownNow = "";
/** On a phone the names stand in a strip that scrolls sideways: the chosen one moves to its middle. */
const toMiddle = strip => { const on = strip.querySelector('[aria-pressed="true"]'); if (on && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: strip.scrollLeft + on.getBoundingClientRect().left - strip.getBoundingClientRect().left - (strip.clientWidth - on.offsetWidth) / 2, behavior: still.matches ? "auto" : "smooth" }); };
function showAbility(one) {
  const figure = $("ability"), image = figure.querySelector("img"), icon = mark(one.id); shownNow = one.id;
  for (const b of $("ability-list").children) b.setAttribute("aria-pressed", String(b.dataset.id === one.id));
  toMiddle($("ability-list"));
  figure.querySelector(".mark-icon").replaceWith(icon); figure.querySelector("strong").textContent = `“${one.say}”`; figure.querySelector("p").textContent = one.words;
  if (!one.shown) { figure.dataset.bare = "true"; return; }
  // The old picture stays until the new one is ready, so nothing flashes.
  const next = new Image(); next.src = `./assets/app/${one.shown}.webp`;
  next.decode().then(() => { if (shownNow !== one.id) return; image.src = next.src; image.alt = `${one.name} in the app`; delete figure.dataset.bare; }, () => { if (shownNow === one.id) figure.dataset.bare = "true"; });
}
function showGroup(id, ability) {
  const group = GROUPS.find(g => g.id === id);
  for (const b of $("group-list").children) b.setAttribute("aria-pressed", String(b.dataset.id === id));
  toMiddle($("group-list"));
  $("ability-list").replaceChildren(...group.all.map(one => { const b = make("button"); b.type = "button"; b.dataset.id = one.id; b.append(mark(one.id), make("span", one.name)); b.addEventListener("click", () => showAbility(one)); return b; }));
  showAbility(group.all.find(one => one.id === ability) ?? group.all[0]);
}
for (const { id, name } of GROUPS) { const b = make("button", name); b.type = "button"; b.dataset.id = id; b.addEventListener("click", () => showGroup(id)); $("group-list").append(b); }
showGroup("world");
const home = createHome({ box: $("home"), under: document.querySelector(".under"), touch: $("touch"), open(group, ability) { showGroup(group, ability); $("explore").scrollIntoView({ behavior: still.matches ? "auto" : "smooth" }); } });

createShots();

// --- Last 30 days: one real month as a tunnel of light ------------------------
// `out` is 1 while the whole month is seen from outside, and 0 inside it, at a story. A phone is always inside.
const tunnel = { yaw: 0, pitch: 0, zoom: 1, focus: [0, 0, 0], chosen: -1, out: 0, pins: [], days: [], names: [], seats: new Map(), laid: "" }, told = $("month-card");
const OUT = { yaw: .82, pitch: .48, deep: .32 };   // from where the whole month is seen
$("month-key").append(...SOURCES.flatMap(([name, color], i) => { const found = POSTS.filter(post => post[0] === i).length; if (!found) return []; const row = make("li", `${name} `); row.style.setProperty("--dot", color); row.append(make("b", String(found))); return row; }));
function tellStory(index) {
  tunnel.chosen = index < 0 ? -1 : index % STORIES.length; const story = STORIES[tunnel.chosen]; told.hidden = !story; $("month-start").hidden = Boolean(story);
  tunnel.pins.forEach((pin, i) => pin.classList.toggle("lit", i === tunnel.chosen)); if (!story) { $("month-start").firstElementChild.focus({ preventScroll: true }); return; }
  const [words, note] = told.querySelectorAll("p"), source = make("a", "Source"); source.href = story.link;
  told.querySelector("h3").textContent = story.title; words.textContent = story.words; note.textContent = `${story.note} ${tunnel.chosen + 1} of ${STORIES.length}. `; note.append(source);
}
for (const [i, story] of STORIES.entries()) { const pin = make("button", "", "pin mark tale"); pin.type = "button"; pin.style.setProperty("--dot", SOURCES[POSTS[story.post][0]][1]); pin.setAttribute("aria-label", story.title); pin.addEventListener("click", () => tellStory(i)); document.body.append(pin); tunnel.pins.push(pin); }
for (const [i, story] of STORIES.entries()) {   // seen from outside, the stories are named above and below the month, each with a line to its orb
  const name = make("button", story.title, "pin story"), wire = make("i", "", "pin wire"); name.type = "button"; wire.setAttribute("aria-hidden", "true");
  for (const node of [name, wire]) node.style.setProperty("--dot", SOURCES[POSTS[story.post][0]][1]);
  name.addEventListener("click", () => tellStory(i)); document.body.append(wire); tunnel.names.push({ name, wire });
}
document.body.append(...tunnel.names.map(({ name }) => name));   // after every line, so no line is drawn across a name
for (const age of [0, 7, 14, 21, 28]) { const label = make("span", age ? dayName(age, "short") : "Today", age ? "pin day" : "pin day now"); label.setAttribute("aria-hidden", "true"); document.body.append(label); tunnel.days.push({ age, label }); }
$("month-start").addEventListener("click", () => tellStory(0));
for (const b of told.querySelectorAll("[data-go]")) b.addEventListener("click", () => { const by = Number(b.dataset.go); tellStory(by ? (tunnel.chosen + by + STORIES.length) % STORIES.length : -1); });

// --- Earth -------------------------------------------------------------------
const globe = { lat: 18, lon: 0, toLat: null, toLon: null, spin: 0, held: false }, card = $("world-card");
let stops = [], stop = 0, countries = null, saved = null;
{ const sun = sunOver(new Date()); globe.lon = sun.lon - 34; }
const turnTo = (lat, lon) => { globe.toLat = clamp(lat, -60, 60); globe.toLon = lon; globe.spin = 0; };
function showCard(title, words, note, link) {
  card.hidden = false; card.querySelector("h3").textContent = title; const [p, q] = card.querySelectorAll("p"); p.textContent = words; q.textContent = note;
  if (link) { const a = make("a", "Source"); a.href = link; q.append(" ", a); }
}
function goStop(index) {
  stop = (index + stops.length) % stops.length; const s = stops[stop]; turnTo(s.lat, s.lon);
  showCard(s.title, s.where, `${ago(s.when, saved ? saved.getTime() : Date.now())}${saved ? " when saved" : ""}. ${s.source}. ${stop + 1} of ${stops.length}.`, s.link);
  card.querySelector(".acts").hidden = false;
  stops.forEach((t, i) => t.pin.classList.toggle("lit", i === stop));
}
$("happening").addEventListener("click", async () => {
  const button = $("happening"); button.disabled = true; button.textContent = "Looking";
  try {
    const found = await happening(); for (const s of stops) s.pin.remove(); ({ stops, saved } = found);
    stops = stops.map((s, i) => { const pin = make("button", "", "pin mark"); pin.type = "button"; pin.setAttribute("aria-label", `${s.title}, ${s.where}`); pin.addEventListener("click", () => goStop(i)); document.body.append(pin); return { ...s, pin }; });
    $("world-note").textContent = saved ? `The live feeds could not be reached, so these were saved on ${saved.toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric" })}.` : "Live from the US Geological Survey and NASA.";
    goStop(0);
  } catch { showCard("I can't reach the news of the world", "Neither the live feeds nor the saved copy would open. Try again in a moment.", ""); card.querySelector(".acts").hidden = true; }
  button.disabled = false; button.textContent = "Look again";
});
for (const b of card.querySelectorAll("[data-go]")) b.addEventListener("click", () => goStop(stop + Number(b.dataset.go)));
async function askCountry(lat, lon) {
  countries ??= fetch("./assets/earth/countries.json").then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then(readCountries);
  let name; try { name = countryAt(await countries, lat, lon); } catch { countries = null; return; }
  const now = dayAt(lat, lon, new Date());
  showCard(name ?? "Open water", `It is ${now.clock} there by the sun, and ${now.light}.`, `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? "south" : "north"}, ${Math.abs(lon).toFixed(1)}° ${lon < 0 ? "west" : "east"}. Clocks may differ from sun time.`); card.querySelector(".acts").hidden = true;
}
/** Dragging a stage: calls move with the drag in pixels, and tap when it was not one. */
function draggable(node, { move, tap, hold = () => {} }) {
  let from = null, far = 0;
  node.addEventListener("pointerdown", e => { from = { x: e.clientX, y: e.clientY }; far = 0; node.setPointerCapture(e.pointerId); hold(true); });
  node.addEventListener("pointermove", e => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; from = { x: e.clientX, y: e.clientY }; far += Math.abs(dx) + Math.abs(dy); if (far > 6) move(dx, dy); });
  for (const kind of ["pointerup", "pointercancel"]) node.addEventListener(kind, e => { if (!from) return; from = null; hold(false); if (kind === "pointerup" && far <= 6) tap?.(e.clientX, e.clientY); });
}
draggable($("tunnel"), { move(dx, dy) { tunnel.yaw = clamp(tunnel.yaw + dx * .003, -.7, .7); tunnel.pitch = clamp(tunnel.pitch + dy * .003, -.5, .5); } });
draggable($("globe"), {
  hold(on) { globe.held = on; if (on) { globe.toLat = globe.toLon = null; globe.spin = 0; } },
  move(dx, dy) { const k = 57 / globeSpot.scale; globe.spin = -dx * k; globe.lon -= dx * k; globe.lat = clamp(globe.lat + dy * k, -75, 75); },
  tap(px, py) {
    const x = (px - globeSpot.x) / globeSpot.scale, y = (globeSpot.y - py) / globeSpot.scale, r = Math.hypot(x, y); if (r >= 1) return;
    const v = back(globeTurn(), [x, y, Math.sqrt(1 - r * r)]); void askCountry(Math.asin(clamp(v[1], -1, 1)) * 180 / Math.PI, Math.atan2(v[0], v[2]) * 180 / Math.PI);
  },
});
$("globe").addEventListener("keydown", e => { const by = { ArrowLeft: [0, -12], ArrowRight: [0, 12], ArrowUp: [10, 0], ArrowDown: [-10, 0] }[e.key]; if (!by) return; e.preventDefault(); turnTo((globe.toLat ?? globe.lat) + by[0], (globe.toLon ?? globe.lon) + by[1]); });

// --- Small vector work. Matrices are column by column, as WebGL wants them ---
const times = (m, [x, y, z]) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
const back = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
const join = (a, b) => [0, 3, 6].flatMap(i => times(a, b.slice(i, i + 3)));
/** Turn about the upright axis, then tip toward the viewer. */
function turned(yaw, pitch) { const [c, s, d, t] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]; return [c, t * s, -d * s, 0, d, t, s, -t * c, d * c]; }
const globeTurn = () => turned(-globe.lon * Math.PI / 180, globe.lat * Math.PI / 180);
const EYE = STATUE.eye;

// --- Planets -----------------------------------------------------------------
const sky = { yaw: .6, pitch: .82, zoom: 1, toZoom: 1, focus: [0, 0, 0], chosen: null, bodies: [], facts: null, spin: 0 };
const PLANETS = ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"];
draggable($("orrery"), { move(dx, dy) { sky.yaw += dx * .006; sky.pitch = clamp(sky.pitch + dy * .005, .08, 1.45); } });
function choosePlanet(id) {
  sky.chosen = id; const made = $("planet-card"), body = sky.bodies.find(b => b.id === id);
  for (const b of $("planet-list").children) b.setAttribute("aria-pressed", String((b.dataset.id || null) === id));
  sky.toZoom = body ? .34 / body.size : 1;
  // With no planet chosen, the way out to the rest of the universe stands there instead of a card.
  const date = new Date(); made.hidden = !body; $("planet-near").hidden = !!body;
  if (!body) { $("planet-near").textContent = sky.facts.overview(date).replace("Here is the solar system as it stands now. ", ""); return; }
  made.querySelector("h3").textContent = body.name; made.querySelector("p").textContent = sky.facts.tellOf(id, date);
  made.querySelector(".small").textContent = `Picture: ${sky.facts.bodyById(id).map}`;
}
async function openSky(space) {
  const facts = sky.facts = await import("./solar-source.mjs"), date = new Date(), reach = 14 * Math.sqrt(30.5);
  const squeeze = ([x, y, z]) => { const far = Math.hypot(x, y, z) || 1, k = 14 * Math.sqrt(far) / far / reach; return [x * k, y * k, z * k]; };
  sky.bodies = ["sun", ...PLANETS].map(id => {
    const b = facts.bodyById(id), { north, prime } = facts.stanceOf(id, date), east = [north[1] * prime[2] - north[2] * prime[1], north[2] * prime[0] - north[0] * prime[2], north[0] * prime[1] - north[1] * prime[0]];
    return { id, name: b.name, at: facts.mapPlace(id, date).map(n => n / reach), size: facts.mapRadius(id) / reach * (id === "sun" ? 1.1 : 2.2), stance: [...east, ...north, ...prime], map: null };
  });
  const all = make("button", "All"); all.type = "button"; all.addEventListener("click", () => choosePlanet(null)); $("planet-list").append(all);
  for (const body of sky.bodies) {
    const chip = make("button", body.name); chip.type = "button"; chip.dataset.id = body.id; chip.addEventListener("click", () => choosePlanet(body.id)); $("planet-list").append(chip);
    body.pin = make("button", body.name, "pin"); body.pin.type = "button"; body.pin.tabIndex = -1; body.pin.addEventListener("click", () => choosePlanet(body.id)); document.body.append(body.pin);
  }
  choosePlanet(null);
  const paths = PLANETS.map(id => facts.pathOf(id, date, 160).map(squeeze)), belt = [2.2, 3.2].map(au => 14 * Math.sqrt(au) / reach);
  // Pictures come after the shape, so nothing waits for them.
  void Promise.all(sky.bodies.map(async body => { if (body.id === "earth") return; try { body.map = space.texture(await picture(`./assets/planets/${body.id}.webp`), { repeat: true }); if (body.id === "saturn") body.ring = space.texture(await picture("./assets/planets/saturn-ring.webp")); } catch { /* it stays a point of light */ } }));
  return { paths, belt };
}

// --- Chess -------------------------------------------------------------------
let board = null, boardLive = false;
$("chess-start").addEventListener("click", async () => {
  const button = $("chess-start"); button.disabled = true; button.textContent = "Setting the board";
  try {
    const canvas = $("board"); canvas.hidden = false;
    const { createBoard } = await import("./board.mjs");
    board = await createBoard({ canvas, words: $("chess-words"), status: $("chess-status"), form: $("chess-form"), back: $("chess-back"), fresh: $("chess-new"), level: $("chess-level"), phone: small, motion: () => !still.matches, voice: () => voice.level() });
    $("chess-open").hidden = true; $("chess-game").hidden = false; canvas.classList.add("set"); $("chess-move").focus({ preventScroll: true }); if (coarse) $("chess-move").blur();
  } catch { $("board").hidden = true; button.disabled = false; button.textContent = "The board did not load. Try again"; }
});

/** The sky behind the month: the bright heart of the Milky Way up to the right of it, its band falling away to the lower left. */
const MONTH_SKY = (() => {
  const unit = v => { const long = Math.hypot(...v); return v.map(n => n / long); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], square = (a, b) => unit(a.map((n, k) => n - dot(a, b) * b[k]));
  // Its heart and its pole among the stars (right ascension 266.4 and 192.9 degrees, declination -28.9 and 27.1), and where each is to be seen.
  const heart = spotOf(-28.9, 266.4), pole = square(spotOf(27.1, 192.9), heart), third = cross(heart, pole), h = unit([.56, .50, -1]), p = square([-.6, .8, 0], h), t = cross(h, p);
  return [0, 1, 2].flatMap(col => [0, 1, 2].map(row => h[row] * heart[col] + p[row] * pole[col] + t[row] * third[col]));
})();

// --- Where the page is -------------------------------------------------------
let where = 0, width = 1, height = 1, unit = 16, globeSpot = { x: 0, y: 0, scale: 1 };
const olympus = {};   // how high Olympus is, and how far down its foot stands
const rest = { x: 0, y: 0, across: 100 }, seat = { x: 0, y: 0, across: 40 };   // the orb: on her home screen, and among the tabs
/** `glide`: a stage that only made room for a card moves its shape there gently. */
function measure(glide = false) {
  width = innerWidth; height = innerHeight; unit = parseFloat(getComputedStyle(document.body).fontSize);
  for (const s of scenes) { const a = s.hold.getBoundingClientRect(), b = s.stage.getBoundingClientRect(); s.goal = { x: b.left, y: b.top - a.top, width: b.width, height: b.height }; if (!glide || !s.box) s.box = { ...s.goal }; }
  const middle = $("home").getBoundingClientRect(), hold = scenes[0].hold.getBoundingClientRect(), at = home.arrange(), dock = document.querySelector(".seat").getBoundingClientRect();
  Object.assign(rest, { x: middle.left + at.x, y: middle.top - hold.top + at.y, across: at.across });
  // On an upright screen all of Olympus stands under her words, and on the last one, which is full of them, above them.
  const words = $("home").querySelector(".under").getBoundingClientRect().bottom - hold.top, end = scenes.at(-1).goal;
  olympus.home = { high: height > width ? clamp((height - words - unit) / .64, height * .28, Math.min(height, width * 1.34)) : Math.max(height, width / 2), low: height };
  olympus.end = narrow.matches ? { high: end.y + end.height, low: end.y + end.height + unit * 2, from: end.height < 90 ? width * 2 : undefined } : { ...olympus.home, from: end.x };
  Object.assign(seat, { x: dock.left + dock.width / 2, y: dock.top + dock.height / 2, across: dock.width * .86 });
}
function locate() {
  let sum = 0;
  for (const s of scenes.slice(1)) sum += clamp((innerHeight - s.node.getBoundingClientRect().top) / (innerHeight * .95));
  where = sum;
}
addEventListener("scroll", locate, { passive: true });
const again = () => { measure(); locate(); }, watch = new ResizeObserver(again);
watch.observe(root); watch.observe(document.querySelector(".rail")); addEventListener("resize", again);   // the bar too: a phone settles its width late, and says nothing
const room = new ResizeObserver(() => measure(true)); for (const s of scenes) room.observe(s.stage);
void document.fonts.ready.then(() => measure());   // the letters move the tabs a little

async function begin() {
  measure(); locate();
  home.dawn.seen(where < .05 && !still.matches && !narrow.matches);
  const count = small ? 26000 : 60000, space = await createSpace($("space"), { count, detail: small ? .7 : 1 });
  const night = space && createNight($("night"), { lunar: roomy.matches, small }), ball = $("orb"), orb = space && createOrb(ball.firstElementChild), strong = strongCard(orb?.card);
  if (!space || !night || !orb) { root.classList.add("flat"); home.dawn.end(); return; }
  const her = herself(space.stars, STATUE), shapes = { drift: space.shape(drift(count)), halo: space.shape(halo(count)), her: space.shape(her) }, maps = {};
  let started = performance.now(), last = started, seconds = 0, formed = still.matches ? 1 : 0, quality = 1, slow = 0, quick = 0, wasHere = "", loud = 0, murmur = 0, hum = 0, speech = null, heat = 0, talk = 0, turn_ = 0, painted = "";
  let woken = where < .05 && !still.matches ? 0 : AWAKE;   // how far the light of the orb has run out over the world, which it wakes as the page opens
  let hour = PLAIN, hourNow = PLAIN, hours = 0;   // the sky over Olympus, and the one outside that it moves towards
  const arms = [0, 0], face = headPose({}), glance = { x: 0, y: 0, until: 0 };   // where she looks: at your pointer for a while, else about
  const swing = { x: 0, y: 0, toX: 0, toY: 0 };
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { swing.toX = e.clientX / width * 2 - 1; swing.toY = e.clientY / height * 2 - 1; glance.x = e.clientX; glance.y = e.clientY; glance.until = performance.now() + 5000; } }, { passive: true });
  // The orb feels a hand: its water leans toward a mouse or finger on it, and a press sends a wave out from there.
  const hand = [0, 0, 0], poke = [0, 0, -1]; let near = null, ball_ = null;
  const feel = (e, press) => {
    near = null; if (!ball_ || where > .4 || still.matches) return;
    const x = (e.clientX - ball_.x) / ball_.across * 2, y = (ball_.y - e.clientY) / ball_.across * 2, off = Math.hypot(x, y); if (off > 1.5) return;
    near = [x, y, Math.min(1, (1.5 - off) * 2)]; if (hand[2] < .02) { hand[0] = x; hand[1] = y; }   // it comes in where the hand is, not from where it left
    if (press && off < 1.05) poke.splice(0, 3, x, y, 0);
  };
  addEventListener("pointermove", e => feel(e), { passive: true }); addEventListener("pointerdown", e => feel(e, true), { passive: true });
  for (const end of ["pointerup", "pointercancel"]) addEventListener(end, e => { if (e.pointerType !== "mouse") near = null; }, { passive: true });
  document.addEventListener("pointerleave", () => { near = null; });

  /** Where a scene's shape is right now. */
  function pose(index) {
    const { id, box } = scenes[index], x = box.x + box.width / 2, y = box.y + box.height / 2, least = Math.min(box.width, box.height), t = seconds;
    const hers = extra => {
      const zoom = extra.zoom ?? 1, place = statuePlace({ x: box.x, y: extra.top ?? 24, width: box.width, height: height - (extra.top ?? 24) - (extra.foot ?? 0), zoom });
      const p = statuePose({ seconds: t, turn: swing.x * .2, lift: swing.y * .05 });
      return { shape: shapes.her, her: true, x: place.middle.x, y: place.middle.y, scale: place.tall, turn: turned(p.yaw, p.pitch), bob: p.bob, fade: place.fade, size: Math.max(1.7, place.tall / 400) };
    };
    // Close up, as in the app: from her waist to the gold ring behind her crown, with her plate of light at `foot`.
    const near = ({ foot, high, wide, turn, size, room = Infinity }) => {
      const ground = groundOf(CLOSE), tall = Math.min(high / (ground + .06), box.width * wide), p = statuePose({ seconds: t, turn, lift: swing.y * .05 });
      return { shape: shapes.her, her: true, x, y: foot + tall * (.5 - ground), scale: tall, turn: turned(p.yaw, p.pitch), bob: p.bob, fade: CLOSE, zoom: 1, column: Math.min(.8, room / tall), size: size ?? clamp(tall / 400, 1.7, 2.4) };
    };
    const thing = (shape, scale, yaw, pitch, extra) => ({ shape: shape ?? shapes.drift, x, y, scale: shape ? scale : Math.max(width, height) * .5, turn: turned(yaw, pitch), size: 2.3, ...extra });
    const phone = narrow.matches;
    switch (id) {
      case "arrive": {   // small, in her own column at the right, as in the app
        if (!roomy.matches) return { shape: shapes.halo, x: rest.x, y: rest.y, scale: rest.across / 2, turn: turned(t * .05, .2), size: 1.5, shown: .8 };
        return near({ foot: height - unit * 3.1, high: height * .66, wide: 3.2, turn: -.10 + swing.x * .06, size: 1.6, room: box.width * 1.2 });   // her light ends before the words beside her
      }
      case "meet": { const foot = phone ? box.y + box.height : height - unit * 1.5; return near({ foot, high: foot - (phone ? 74 : 40), wide: phone ? 2.75 : 3, turn: swing.x * .2 }); }
      case "explore": return { ...thing(null, 0, 0, 0), shown: .2 };   // there are words here, so her stars only rest
      case "month": {   // from outside it lies across its stage; inside, you look down it
        const o = tunnel.out, fit = monthFit(box), within = least * (phone ? .30 : .285) * tunnel.zoom;
        return thing(shapes.month, Math.exp(mix(Math.log(within), Math.log(fit.scale), o)), tunnel.yaw * mix(1, .5, o) + mix(.13, .035, o) * Math.sin(t * .17) + swing.x * mix(.12, .03, o) + o * OUT.yaw, tunnel.pitch * mix(1, .5, o) + mix(.08, .02, o) * Math.sin(t * .23) + swing.y * mix(.08, .02, o) + o * OUT.pitch,
          { x: x + fit.x * o, y: y + fit.y * o, focus: tunnel.focus, deep: mix(1, OUT.deep, o), size: 2.1, wall: phone ? undefined : box.x - unit * .5 });
      }
      case "world": return thing(shapes.earth, least * (phone ? .47 : .46), 0, 0, { turn: globeTurn(), solid: 1, deep: 0, size: 1.9 });
      case "planets": { const scale = Math.min(box.width * .52, box.height * .78) * sky.zoom, turn = turned(sky.yaw, sky.pitch); return thing(shapes.orbits, scale, 0, 0, { turn, focus: sky.focus, deep: .12 / Math.max(1, sky.zoom), size: 1.9 }); }
      case "chess": return thing(board ? null : shapes.knight, least * .82, .5 * Math.sin(t * .35) - .35, .06, {});
      case "aegis": return thing(shapes.shield, least * .92, .32 * Math.sin(t * .4), .1, { size: 2.4 });
      default: {   // the whole of her, standing before Olympus
        if (phone) return hers({ top: 58, foot: height - box.y - box.height - 60 });
        const tall = Math.min((height - unit * 4) * .98, box.width * 1.45), spot = hers({}); return { ...spot, x: box.x + box.width * .5, y: height - unit * 2.4 - tall * .485, scale: tall, fade: [1.2, 1.3], size: Math.max(1.5, tall / 420) };
      }
    }
  }
  const project = (spot, point) => {
    const v = times(spot.turn, spot.her ? point : point.map((n, k) => n - (spot.focus?.[k] ?? 0)));
    if (spot.her) v[1] += spot.bob;
    const near = EYE / (EYE - clamp(v[2] * (spot.deep ?? 1), -4, 1.4)); return { x: spot.x + v[0] * spot.scale * near, y: spot.y - v[1] * spot.scale * near, z: v[2], near };
  };
  /** Tonight's Moon, in the free sky above her on her home screen. A narrow window has no room for it. */
  function placeMoon() {
    const { box } = scenes[0], radius = unit * 1.7, her = Math.min(height * .66, box.width * 1.46); if (!roomy.matches || !hour.face) return null;
    const spot = moonSpot(hour, { left: box.x + unit, right: box.x + box.width - unit * 1.5, top: unit * 2.5, bottom: height - unit * 4.6 - her }, radius);
    return { ...spot, radius, shown: clamp((Math.hypot(rest.x - spot.x, rest.y - spot.y) - rest.across / 2 - radius) / (unit * 4)) * clamp(1 - where * 1.6) };
  }
  /** Where the night sky of a scene may show: beside the words, or above them on a phone. */
  const skyBox = index => { const { box } = scenes[index]; return narrow.matches ? [0, 0, width, box.y + box.height] : [box.x, 0, width, height]; };
  /** How large the whole month is drawn from outside so that it fills its stage, where its middle then lies, and half its height. */
  function monthFit(box) {
    const spot = { x: 0, y: 0, scale: 1, turn: turned(OUT.yaw, OUT.pitch), focus: MIDDLE, deep: OUT.deep }; let [left, right, top, low] = [9, -9, 9, -9];
    for (const age of [0, 29]) for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, v = project(spot, [Math.cos(a), Math.sin(a), ringOf(age).z]); left = Math.min(left, v.x); right = Math.max(right, v.x); top = Math.min(top, v.y); low = Math.max(low, v.y); }
    const scale = Math.max(20, Math.min((box.width - 36) / (right - left), (box.height - 330) / (low - top)));
    return { scale, x: -(left + right) / 2 * scale, y: -(top + low) / 2 * scale, half: (low - top) / 2 * scale };
  }
  const wholeMonth = () => !narrow.matches && scenes[at("month")].box.width >= 500;
  tunnel.out = wholeMonth() ? 1 : 0; if (tunnel.out) tunnel.focus = [...MIDDLE];
  const show = (node, on) => { const v = on ? "visible" : "hidden"; if (node.style.visibility !== v) node.style.visibility = v; };

  function draw(now) {
    const passed = Math.min(.1, (now - last) / 1000); last = now;
    const calm = still.matches, moved = calm ? 0 : passed; seconds += moved;
    if (formed < 1) formed = Math.min(1, formed + Math.min(.05, passed) / GATHER * (where > .05 ? 5 : 1));
    for (const k of ["x", "y"]) swing[k] = mix(swing[k], calm ? 0 : swing[`to${k.toUpperCase()}`], 1 - Math.exp(-passed * 3));
    for (const s of scenes) for (const k in s.goal) s.box[k] = calm || Math.abs(s.box[k] - s.goal[k]) < .3 ? s.goal[k] : mix(s.box[k], s.goal[k], 1 - Math.exp(-passed * 4));
    const heard = voice.level(); space.hear(heard, passed); loud = mix(loud, heard, 1 - Math.exp(-passed * 12)); [murmur, hum] = settle(murmur, hum, loud, passed); speech = advanceSpeech(speech, voice.mouth(), passed * 1000);

    let from = Math.min(scenes.length - 1, Math.floor(where + 1e-4)), t = clamp(where - from); const next = Math.min(scenes.length - 1, from + 1);
    if (calm) t = Math.round(t);
    const id = scenes[Math.round(where)].id;
    if (id !== wasHere) { if (wasHere) home.dawn.end(); wasHere = id; root.dataset.scene = id; for (const link of links) { if (link.hash === `#${scenes[Math.round(where)].node.id}`) link.setAttribute("aria-current", "true"); else link.removeAttribute("aria-current"); } voice.arrive(LINES[id]); }
    const show_ = i => i === from ? 1 - t : i === next ? t : 0;

    // Earth turns slowly by itself until it is asked for something.
    if (globe.toLon !== null) { const ease = calm ? 1 : 1 - Math.exp(-passed * 2.6), way = ((globe.toLon - globe.lon) % 360 + 540) % 360 - 180; globe.lon += way * ease; globe.lat += (globe.toLat - globe.lat) * ease; }
    else if (!globe.held) { globe.spin *= Math.exp(-passed * 2.4); globe.lon += globe.spin + moved * 1.6; }
    { const target = sky.bodies.find(b => b.id === sky.chosen), ease = calm ? 1 : 1 - Math.exp(-passed * 2.4); sky.zoom = Math.exp(mix(Math.log(sky.zoom), Math.log(sky.toZoom), ease)); sky.focus = sky.focus.map((n, k) => mix(n, target?.at[k] ?? 0, calm ? 1 : 1 - Math.exp(-passed * 4))); if (!target) sky.yaw += moved * .012; }

    { const story = PLACES[STORIES[tunnel.chosen]?.post], whole = !story && wholeMonth(), aim = story ? [story[0], story[1], story[2] - 1] : whole ? MIDDLE : [0, 0, 0], ease = calm ? 1 : 1 - Math.exp(-passed * 1.9);
      tunnel.focus = tunnel.focus.map((n, k) => mix(n, aim[k], ease)); tunnel.zoom = mix(tunnel.zoom, story ? 1.7 : 1, ease); tunnel.out = Math.abs(tunnel.out - (whole ? 1 : 0)) < .002 ? (whole ? 1 : 0) : mix(tunnel.out, whole ? 1 : 0, ease); if (story) { tunnel.yaw *= 1 - ease * .3; tunnel.pitch *= 1 - ease * .3; } }

    const a = pose(from), b = next === from ? a : pose(next), sharpness = Math.min(small ? 1.75 : 1.6, devicePixelRatio || 1) * quality;
    const k = soft(t);
    // Olympus stands behind her home screen and behind the end. In between there are words, so the night holds still.
    const hill = clamp(1 - where * 1.25) + show_(scenes.length - 1), focus = { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) }, ultra = strong && quality === 1;
    const ride = soft(clamp(where * 1.15)), orbNow = { x: mix(rest.x, seat.x, ride), y: mix(rest.y, seat.y, ride), across: Math.exp(mix(Math.log(rest.across), Math.log(seat.across), ride)) };
    talk = mix(talk, loud > .015 ? 1 : 0, 1 - Math.exp(-passed * 5)); pulse *= Math.exp(-passed / .32); heat += moved * mix(.02, .1, talk);
    const level = talk * .06 + hum * .42 + pulse * .4, tint = TINT.map((n, i) => mix(n, AMBER[i], show_(at("aegis"))));
    woken = calm ? AWAKE : runOut(woken, passed * (where < .05 ? 1 : 6));   // whoever scrolls on doesn't wait for it
    ball_ = orbNow; if (where > .4) near = null;
    hand.forEach((n, i) => { hand[i] = mix(n, near?.[i] ?? (i < 2 ? n : 0), 1 - Math.exp(-passed / (i < 2 ? .13 : near ? .26 : .62))); }); if (poke[2] >= 0) poke[2] = poke[2] > 2.6 ? -1 : poke[2] + passed;
    const scenery = `${width} ${height} ${from} ${t.toFixed(3)} ${quality} ${hours} ${woken.toFixed(2)}`;
    if (hour !== hourNow) hour = calm || Math.abs(hour.moon - hourNow.moon) + Math.abs(hour.stars - hourNow.stars) + Math.abs(hour.low[0] - hourNow.low[0]) < .002 ? hourNow : easeSky(hour, hourNow, 1 - Math.exp(-passed / 1.4));
    if (scenery !== painted || !calm && hill > .02 && (ultra || turn_++ % 2 === 0)) {
      const lamp = where < 1 ? { x: mix(rest.x, focus.x, ride), y: mix(rest.y, focus.y, ride), across: rest.across * (1 - ride) } : { ...focus, across: 0 };
      if (night.draw({ width, height, seconds, level: where < 1 ? level : 0, tint, look: calm ? { x: 0, y: 0 } : swing, sharpness: small ? 1.25 * quality : ultra ? 1 : .72 * quality, shown: Math.min(1, hill), orb: lamp, sky: hour === PLAIN ? PLAIN : easeSky(PLAIN, hour, Math.min(1, hill)), moon: placeMoon(), moving: !calm && hill > .5, wake: woken, aside: roomy.matches || narrow.matches ? 0 : .2, world: where < 1 ? olympus.home : olympus.end })) painted = scenery;
    }
    { // It opens on its goldest minutes, so its clock starts at 100.
      const size = orbNow.across / ORB.share; ball.style.width = ball.style.height = `${size.toFixed(1)}px`; ball.style.transform = `translate3d(${(orbNow.x - size / 2).toFixed(2)}px,${(orbNow.y - size / 2).toFixed(2)}px,0)`;
      orb.draw({ size, seconds: seconds + 100, level, color: TINT, sharpness: strong ? quality : quality * .8, large: strong, phone: small, heat: heat + 2, sound: hum * .7, stir: loud, ward: 0, ripple: talk, swirl: 0, fault: 0, hand, poke }); }
    $("home").style.opacity = clamp(1 - where * 2.4).toFixed(2);
    space.begin({ width, height, sharpness });

    // Globes come first, so her stars shine over them.
    const iw = at("world"), ip = at("planets"), seeWorld = show_(iw), seeSky = show_(ip), world = seeWorld || seeSky ? pose(iw) : null;
    if (world) globeSpot = world;
    const lean = soft(clamp(seeSky));
    if (seeWorld > 0 || seeSky > 0) {
      const inSky = pose(ip), sun = sunOver(new Date()), turn = globeTurn();
      // Behind the Earth stand the stars that are behind it at this minute. Turn it, and you walk round it.
      if (seeWorld > 0) space.sky({ x: world.x, y: world.y, far: world.scale * 2.6, stance: turn, hour: starTime(new Date()), box: skyBox(iw), shown: soft(seeWorld) });
      const list = (seeSky > 0 ? sky.bodies : []).map(body => ({ body, spot: project(inSky, body.at) })).sort((p, q) => p.spot.z - q.spot.z);
      for (const { body, spot } of list) {
        const radius = body.size * inSky.scale * spot.near, off = spot.x < -radius * 4 || spot.x > width + radius * 4;
        const far = times(inSky.turn, body.at.map(n => -n)), long = Math.hypot(...far) || 1, light = far.map(n => n / long);
        const aside = sky.chosen && body.id !== sky.chosen && spot.x - radius < inSky.x - scenes[ip].box.width / 2 ? 1 - lean * clamp((sky.zoom - 1) / 3) : 1;
        if (body.id === "earth") { body.seen = { ...spot, radius, light }; if (from === iw) continue; drawEarth(spot, radius, light, aside); continue; }
        const alpha = soft(clamp(seeSky * 1.6 - .6)) * aside; if (!off) space.globe({ x: spot.x, y: spot.y, radius, kind: body.id === "sun" ? 2 : body.id === "saturn" ? 3 : 1, day: body.map, night: body.ring, stance: join(inSky.turn, body.stance), sun: light, shown: alpha, seconds });
      }
      function drawEarth(spot, radius, light, shown) { space.globe({ x: spot.x, y: spot.y, radius, kind: 0, day: maps.day, night: maps.night, stance: turn, sun: light, shown, seconds }); }
      if (seeWorld > 0) { // Earth is the same globe in both scenes: it shrinks into its place among the planets.
        const small_ = sky.bodies.find(p => p.id === "earth")?.seen, k = from === iw && small_ ? lean : 0, lit = times(turn, spotOf(sun.lat, sun.lon));
        const light = lit.map((n, i) => mix(n, small_?.light[i] ?? n, k)), long = Math.hypot(...light) || 1;
        drawEarth({ x: mix(world.x, small_?.x ?? 0, k), y: mix(world.y, small_?.y ?? 0, k) }, Math.exp(mix(Math.log(world.scale), Math.log(small_?.radius ?? 1), k)), light.map(n => n / long), from === iw ? 1 : soft(clamp(t * 1.9 - .9)));
      }
    }

    const im = at("month"), seeMonth = show_(im);
    if (seeMonth > 0) {   // the Milky Way stands behind the month, and the month is drawn under its own stars
      const { box } = scenes[im];
      space.sky({ x: box.x + box.width * .5, y: box.y + box.height * .5, far: Math.max(box.width, box.height) * 1.05, stance: MONTH_SKY, box: skyBox(im), shown: soft(seeMonth), strength: .2, stars: .85 });
      space.month({ spot: pose(im), seconds, shown: soft(clamp(seeMonth * 1.7 - .7)), chosen: STORIES[tunnel.chosen]?.post ?? -1 });
    }

    { // Her eyes arrive first, then her head.
      const seer = a.her ? a : b, hold = n => clamp(n, -1, 1),
        toward = !calm && where < .5 && talk > .3 ? { x: -.55, y: .1 } : !calm && now < glance.until && seer.her ? { x: hold((glance.x - seer.x) / (width * .4)), y: hold((seer.y - seer.scale * .39 - glance.y) / (height * .6)) } : null;
      const aim = headPose({ seconds, toward, voice: calm ? 0 : hum }), share = 1 - Math.exp(-passed / .33), quick_ = 1 - Math.exp(-passed / .09);
      for (const way of ["yaw", "pitch", "roll"]) face[way] += (aim[way] - face[way]) * share;
      for (const axis of ["x", "y"]) face.gaze[axis] += (aim.gaze[axis] - face.gaze[axis]) * quick_;
      face.lids = calm ? 0 : aim.lids;
      const raised = gestureOf({ seconds, voice: loud, state: loud > .02 ? "speaking" : "standby", toward: 0 }), slowly = 1 - Math.exp(-passed / .52);
      arms.forEach((n, i) => { arms[i] = n + (raised[i] - n) * slowly; });
    }
    // Her body, waking once her stars are in place.
    const hers = [a, b].map((s, i) => ({ s, much: s.her ? (a.her && b.her ? 1 : i ? t : 1 - t) : 0 })).sort((p, q) => q.much - p.much)[0];
    const stand = a.her && b.her && a !== b ? { ...a, x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), scale: Math.exp(mix(Math.log(a.scale), Math.log(b.scale), k)), fade: a.fade.map((n, i) => mix(n, b.fade[i], t)), column: mix(a.column, b.column, t) } : hers.s;
    const wake = hers.much ? clamp((Math.min(formed, hers.much) - .5) / .5) : 0, energy = .06 + loud * .9;
    const heart = { x: stand.x, y: stand.y - stand.scale * (.5 - .385) }, fade = stand.her ? stand.fade : [1.2, 1.3], { zoom = 0, column } = stand;
    if (wake > 0) space.body({ middle: stand, tall: stand.scale, fade, turn: stand.turn, bob: stand.bob, wake, star: heart, energy, tint: TINT, seconds, face, arms, voice: loud, speech, zoom, column });
    if (a.her && b.her) for (const s of [a, b]) Object.assign(s, { x: stand.x, y: stand.y, scale: stand.scale });
    const lit = formed < 1 ? { from: { ...pose(at("chess")), shape: shapes.drift, x: width / 2, y: height / 2, scale: Math.max(width, height) * .62, turn: turned(seconds * .06, .1), solid: 0, her: false }, to: t < .5 ? a : b, mixed: formed } : { from: a, to: b, mixed: a === b ? 0 : t };
    space.dust({ ...lit, seconds, energy, tint: TINT, fade, tall: stand.her ? stand.scale : 1000, share: quality < .6 ? .55 : 1, size: mix(lit.from.size ?? 2.2, lit.to.size ?? 2.2, lit.mixed), power: mix(1.5, 1.05, seeWorld), face, arms, wake, zoom });

    if (quality > .55) space.finish(.9 + loud * .8);

    // Buttons that ride on the drawing.
    for (const s of stops) { const v = project(world ?? globeSpot, spotOf(s.lat, s.lon)), on = seeWorld > .97 && v.z > .1; show(s.pin, on); if (on) s.pin.style.transform = `translate3d(${v.x.toFixed(1)}px,${v.y.toFixed(1)}px,0)`; }
    const inside = seeMonth > .97 ? { ...pose(im), edge: scenes[im].box.x } : null, outside = Boolean(inside) && tunnel.out > .93;
    tunnel.pins.forEach((pin, i) => { const v = inside && tunnel.out < .5 && project(inside, PLACES[STORIES[i].post]), on = Boolean(v) && v.z < 1.2 && v.near > .5 && v.x > inside.edge; show(pin, on); if (on) pin.style.transform = `translate3d(${v.x.toFixed(1)}px,${v.y.toFixed(1)}px,0)`; });
    if (outside) {   // the names keep their seats while the month sways; only their lines follow
      const { box } = scenes[im], laid = [box.x, box.y, box.width, box.height, width, height].map(Math.round).join(" ");
      if (laid !== tunnel.laid) {
        tunnel.laid = laid; const fit = monthFit(box), steady = { x: box.x + box.width / 2 + fit.x, y: box.y + box.height / 2 + fit.y, scale: fit.scale, turn: turned(OUT.yaw, OUT.pitch), focus: MIDDLE, deep: OUT.deep }, middle = box.y + box.height / 2;
        tunnel.seats = seatNames(STORIES.map((story, id) => { const spot = PLACES[story.post], v = project(steady, spot), node = tunnel.names[id].name; return { id, x: v.x, up: v.y < project(steady, [0, 0, spot[2]]).y, wide: node.offsetWidth, high: node.offsetHeight }; }),
          { left: box.x + 2, right: Math.min(width - 6, box.x + box.width + 28), top: 8, bottom: height - 8, above: middle - fit.half - 14, below: middle + fit.half + 30, pitch: 50 });
      }
    }
    tunnel.names.forEach(({ name, wire }, id) => {
      const seat = outside && tunnel.seats.get(id); show(name, Boolean(seat)); show(wire, Boolean(seat)); if (!seat) return;
      const [, , heat] = POSTS[STORIES[id].post], v = project(inside, PLACES[STORIES[id].post]), reach = orbSize(heat) * inside.scale * v.near + 3;
      const fromY = seat.up ? seat.y + name.offsetHeight : seat.y, toY = v.y + (seat.up ? -reach : reach), dx = v.x - seat.x, dy = toY - fromY;
      name.style.transform = `translate3d(${seat.x.toFixed(1)}px,${seat.y.toFixed(1)}px,0) translateX(-50%)`;
      wire.style.width = `${Math.hypot(dx, dy).toFixed(1)}px`; wire.style.transform = `translate3d(${seat.x.toFixed(1)}px,${fromY.toFixed(1)}px,0) rotate(${Math.atan2(dy, dx).toFixed(4)}rad)`;
    });
    for (const { age, label } of tunnel.days) {
      const { z, r } = ringOf(age); let v = inside && project(inside, [0, -r, z]);
      if (v && tunnel.out > .5) for (let k = -9; k <= 9; k++) { const a = -Math.PI / 2 + k * .12, lower = project(inside, [Math.cos(a) * r, Math.sin(a) * r, z]); if (lower.y > v.y) v = lower; }   // seen from outside, a ring's lowest point is not its foot
      const on = Boolean(v) && !narrow.matches && v.z * inside.deep < 1.2 && v.near > .7 && v.y < height - 30 && v.x > inside.edge + 40; show(label, on); if (on) label.style.transform = `translate3d(${v.x.toFixed(1)}px,${v.y.toFixed(1)}px,0) translateX(-50%)`; }
    const named = [];
    for (const body of sky.bodies.slice().reverse()) {   // a name that would cover another stays off
      const spot = from === ip ? a : b, p = project(spot, body.at), clear = !named.some(n => Math.abs(n.x - p.x) < 62 && Math.abs(n.y - p.y) < 26), on = seeSky > .97 && !sky.chosen && clear;
      show(body.pin, on); if (!on) continue; named.push(p);
      body.pin.style.transform = `translate3d(${p.x.toFixed(1)}px,${(p.y + body.size * spot.scale + 2).toFixed(1)}px,0) translateX(-50%)`;
    }
    const wantBoard = board && show_(at("chess")) > .1; if (board && wantBoard !== boardLive) { boardLive = wantBoard; wantBoard ? board.start() : board.stop(); }
    if (board) $("board").style.opacity = soft(clamp(show_(at("chess")) * 1.4 - .4)).toFixed(2);

    // A slow machine gets fewer pixels, never a slideshow.
    if (now - started > 3000 && !document.hidden) { passed > .03 ? (slow++, quick = 0) : (quick++, slow = Math.max(0, slow - .5)); if (slow > 24 && quality > .4) { quality *= .8; slow = 0; } }
    if (!space.lost && !night.lost && !orb.lost) requestAnimationFrame(draw); else root.classList.add("flat");
  }
  await Promise.all([night.ready, orb.ready]);
  if (night.lost || orb.lost) { root.classList.add("flat"); return; }
  requestAnimationFrame(now => { started = last = now; root.classList.add("alive"); home.dawn.lit(); draw(now); });

  // The sky over Olympus follows the visitor's own day, worked out here from the time zone. Without it, it stays night.
  void readSky({ place: () => null }).then(read => {
    const look = () => { if (document.hidden) return; hourNow = read(); hours++; };
    look(); setInterval(look, 60000); document.addEventListener("visibilitychange", look);
  }).catch(() => {});

  // The other shapes, one at a time so the opening stays smooth.
  const pause = () => new Promise(done => setTimeout(done, 60)), size = small ? "-small" : "";
  shapes.knight = space.shape(knight(count)); await pause();
  shapes.shield = space.shape(shield(count)); await pause();
  shapes.month = space.shape(month(count)); space.tube(tube()); await pause();
  await Promise.allSettled([
    (async () => {
      const [day, night, land] = await Promise.all([picture(`./assets/earth/day${size}.webp`), picture(`./assets/earth/night${size}.webp`), picture("./assets/earth/land.webp")]);
      shapes.earth = space.shape(earth(count, pixels(land, 720, 360), pixels(night, 720, 360), 720, 360)); maps.day = space.texture(day, { repeat: true }); maps.night = space.texture(night, { repeat: true });
    })(),
    openSky(space).then(({ paths, belt }) => { shapes.orbits = space.shape(orbits(count, paths, belt)); }),
    (async () => { const [list, band] = await Promise.all([fetch("./assets/sky/stars.bin").then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }), picture("./assets/sky/milky-way.webp")]); space.heavens(list, band); })(),
  ]).then(all => { for (const r of all) if (r.status === "rejected") console.warn("Part of the sky did not load:", r.reason); });
}
begin().catch(error => { console.warn("The drawing could not start:", error); root.classList.add("flat"); });
