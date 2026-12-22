/**
 * The page's one long shot. Her stars gather into Athena, and as you scroll
 * the same stars become everything she shows you, then her again. Each
 * section holds still while you read; its `.stage` box says where its shape
 * belongs, so the drawing always follows the layout.
 */
import { SPREAD, createWorlds, worldOf } from "./worlds.mjs";
import { toneOf } from "./athena-head.mjs";
import { STATUE, gestureOf, headPose, statuePlace, statuePose } from "./statue.mjs";
import { HOOPS, drift, earth, helix, herself, hoopSpot, knight, orbits, shield, withHoops } from "./shapes.mjs";
import { createSpace, picture, pixels } from "./stars.mjs";
import { mood } from "./sky.mjs";
import { ago, countryAt, dayAt, happening, readCountries, spotOf, sunOver } from "./earth-now.mjs";
import { createVoice } from "./voice.mjs";

const $ = id => document.getElementById(id), root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 760px)");
const coarse = matchMedia("(pointer: coarse)").matches, small = coarse || Math.min(screen.width, screen.height) < 700;
const TINT = [.384, .898, 1], GATHER = 5.5;   // seconds for her stars to form her
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t);
const make = (tag, text = "", kind = "") => { const node = document.createElement(tag); if (text) node.textContent = text; if (kind) node.className = kind; return node; };

const LINES = {
  arrive: { id: "hello", words: "I am Athena. I live on your own device, and I answer to you. Scroll, and I will show you my world." },
  world: { id: "world", words: "This is Earth, as the sun is lighting it at this moment. Ask me what is going on in the world, and I will take you to each place." },
  planets: { id: "sky", words: "Here are the planets, where they really stand tonight." },
  chess: { id: "chess", words: "Shall we play? You have the white pieces. Take your time." },
  aegis: { id: "aegis", words: "Before I change anything that matters, I stop, and I ask you." },
  home: { id: "again", words: "Everything you have seen is made of the same stars. When you are ready, bring me home." },
};
const ORBS = [
  ["world", "World", "The whole planet, live. Ask what is going on and she flies to each place and tells you about it."],
  ["memory", "Memory", "She remembers what you ask her to, and finds it later even when you use other words."],
  ["photos", "Photos", "Show her a picture and ask about it. The photo never leaves your device."],
  ["read", "Documents", "Give her a PDF or a Word file and ask your question. She shows you the page she read."],
  ["pc", "Your PC", "She finds files, tidies folders and opens apps. She asks first, and a tidy can be undone."],
  ["jobs", "Long jobs", "Give her something to research. She works through it and tells you when the report is ready."],
  ["studio", "Studio", "She makes slides, documents and spreadsheets, and saves real PowerPoint, Word and Excel files."],
  ["voice", "Voice", "She speaks in her own voice, made on your device."],
  ["sky", "Night sky", "The stars over you tonight, with the Greek story behind each constellation."],
  ["molecules", "Molecules", "Hold caffeine, aspirin or DNA in 3D and see how it is built."],
  ["music", "Music", "Your songs, drawn in light across the whole screen."],
  ["graphs", "Graphs", "Type a formula and turn the shape around."],
  ["chess", "Chess", "A marble and obsidian board, and an opponent who talks about the game."],
  ["privacy", "Privacy", "See what she remembers and what went online, and switch the internet off."],
];

const scenes = [...document.querySelectorAll(".scene")].map(node => ({ node, id: node.dataset.scene, hold: node.querySelector(".hold"), stage: node.querySelector(".stage"), box: null }));
const at = id => scenes.findIndex(s => s.id === id);

// --- The page's ordinary parts, which work without any drawing ---------------
const caption = text => { $("caption").textContent = text; };
const voice = createVoice({ caption, changed(on) {
  $("voice").setAttribute("aria-pressed", String(on)); $("voice").querySelector("span").textContent = on ? "Voice on" : "Hear her";
  $("voice").setAttribute("aria-label", on ? "Turn her voice off" : "Hear her"); $("hear").textContent = on ? "Stop her voice" : "Hear her speak";
} });
const here = () => scenes[Math.round(where)]?.id;
for (const id of ["voice", "hear"]) $(id).addEventListener("click", () => void voice.toggle(LINES[here()] ?? LINES.arrive));

for (const [id, { url, size }] of Object.entries(JSON.parse($("release").textContent))) {
  if (!/^https:\/\//.test(url)) continue;
  const row = document.querySelector(`[data-package="${id}"]`), link = make("a", size ? `Download, ${size}` : "Download", "gold");
  link.href = url; link.setAttribute("aria-label", `Download ${row.querySelector("h3").textContent}`); row.querySelector(".soon").replaceWith(link);
}
for (const node of $("ask").querySelectorAll("button")) node.addEventListener("click", () => {
  $("ask-words").textContent = node.dataset.answer === "yes" ? "You allowed it once, so she would open Boiler letter.txt now. Next time she asks again." : "You said no, so nothing was opened.";
});
const rooms = $("room-list"), step = way => rooms.scrollBy({ left: way * (rooms.firstElementChild.offsetWidth + 22), behavior: still.matches ? "auto" : "smooth" });
$("rooms-back").addEventListener("click", () => step(-1)); $("rooms-next").addEventListener("click", () => step(1));
rooms.addEventListener("keydown", e => { const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (way) { e.preventDefault(); step(way); } });

// --- Constellation -----------------------------------------------------------
/** Which kind of world each orb is comes from the app; this is the light around it. */
const AIRS = { world: "#62e5ff", memory: "#f18fb7", photos: "#8ab6ff", read: "#62e5ff", pc: "#67e6ae", jobs: "#b398ff", studio: "#e9b36b", voice: "#62e5ff", sky: "#b398ff", molecules: "#67e6ae", music: "#e9b36b", graphs: "#8ab6ff", chess: "#f2f7ff", privacy: "#62e5ff" };
const worlds = createWorlds();
let orbTurn = 0;
const orbs = ORBS.map(([mark, name, words], i) => {
  const hoop = i < 6 ? 0 : i < 11 ? 1 : 2, first = [0, 6, 11][hoop], seats = [6, 5, 3][hoop];
  const node = make("button"), icon = make("img"); node.type = "button"; node.tabIndex = -1; node.setAttribute("aria-label", name); node.title = name; icon.src = `./assets/marks/${mark}.svg`; icon.alt = ""; node.append(icon, make("span", name));
  const ball = make("canvas"); ball.width = ball.height = 160; if (worlds) { node.prepend(ball); node.classList.add("world"); }
  const chip = make("button", name); chip.type = "button";
  const orb = { id: mark, ...worldOf("app", mark, mark), color: AIRS[mark], page: ball.getContext("2d"), name, words, hoop, phase: (i - first) / seats * Math.PI * 2 + hoop * .8, node, chip };
  for (const n of [node, chip]) n.addEventListener("click", () => chooseOrb(orb));
  $("orbs").append(node); $("orb-list").append(chip);
  return orb;
});
let picked = null;   // she lifts a hand to the orb you chose
function chooseOrb(orb) {
  const card = $("orb-card"); card.querySelector("h3").textContent = orb.name; card.querySelector("p").textContent = orb.words;
  for (const o of orbs) for (const n of [o.node, o.chip]) n.setAttribute("aria-pressed", String(o === orb));
  for (const o of orbs) o.lit = o === orb;
  picked = { orb, until: performance.now() + 3500 };
}
chooseOrb(orbs[0]);

// --- Earth -------------------------------------------------------------------
const globe = { lat: 18, lon: 0, toLat: null, toLon: null, spin: 0, held: false }, card = $("world-card");
let stops = [], stop = 0, countries = null, saved = null;
{ const sun = sunOver(new Date()); globe.lon = sun.lon + 38; }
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
  const date = new Date();
  made.querySelector("h3").textContent = body ? body.name : "The solar system"; made.querySelector("p").textContent = id ? sky.facts.tellOf(id, date) : sky.facts.overview(date).replace("Here is the solar system as it stands now. ", "");
  made.querySelector(".small").textContent = id ? `Picture: ${sky.facts.bodyById(id).map}` : "Choose a planet to fly to it.";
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

// --- Where the page is -------------------------------------------------------
let where = 0, width = 1, height = 1, globeSpot = { x: 0, y: 0, scale: 1 };
function measure() {
  width = innerWidth; height = innerHeight;
  for (const s of scenes) { const a = s.hold.getBoundingClientRect(), b = s.stage.getBoundingClientRect(); s.box = { x: b.left - a.left, y: b.top - a.top, width: b.width, height: b.height }; }
}
function locate() {
  let sum = 0;
  for (const s of scenes.slice(1)) sum += clamp((innerHeight - s.node.getBoundingClientRect().top) / (innerHeight * .95));
  where = sum;
}
addEventListener("scroll", locate, { passive: true });
new ResizeObserver(() => { measure(); locate(); }).observe(root); addEventListener("resize", () => { measure(); locate(); });

async function begin() {
  measure(); locate();
  const count = small ? 26000 : 60000, space = await createSpace($("space"), { count, detail: small ? .7 : 1, strands: small ? 1500 : 5200 });
  if (!space) { root.classList.add("flat"); return; }
  const her = herself(space.stars, STATUE), shapes = { drift: space.shape(drift(count)), her: space.shape(her) }, maps = {};
  let started = performance.now(), last = started, seconds = 0, formed = still.matches ? 1 : 0, quality = 1, slow = 0, quick = 0, wasHere = "", loud = 0, lastScroll = scrollY, rush = 0;
  const arms = [0, 0], face = headPose({}), glance = { x: 0, y: 0, until: 0 };   // where she looks: at your pointer for a while, else about
  const swing = { x: 0, y: 0, toX: 0, toY: 0 };
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { swing.toX = e.clientX / width * 2 - 1; swing.toY = e.clientY / height * 2 - 1; glance.x = e.clientX; glance.y = e.clientY; glance.until = performance.now() + 5000; } }, { passive: true });

  /** Where a scene's shape is right now. */
  function pose(index) {
    const { id, box } = scenes[index], x = box.x + box.width / 2, y = box.y + box.height / 2, least = Math.min(box.width, box.height), t = seconds;
    const hers = extra => {
      const zoom = extra.zoom ?? 1, place = statuePlace({ x: box.x, y: extra.top ?? 24, width: box.width, height: height - (extra.top ?? 24) - (extra.foot ?? 0), zoom });
      const p = statuePose({ seconds: t, turn: swing.x * .2, lift: swing.y * .05 });
      return { shape: extra.shape ?? shapes.her, her: true, x: place.middle.x, y: place.middle.y, scale: place.tall, turn: turned(p.yaw, p.pitch), yaw: p.yaw, bob: p.bob, fade: place.fade, hoops: extra.hoops ?? 0, size: Math.max(1.9, place.tall / 400) };
    };
    const thing = (shape, scale, yaw, pitch, extra) => ({ shape: shape ?? shapes.drift, x, y, scale: shape ? scale : Math.max(width, height) * .5, turn: turned(yaw, pitch), size: 2.3, ...extra });
    const phone = narrow.matches;
    switch (id) {
      case "arrive": return hers({ top: phone ? 62 : 62, foot: phone ? height - box.y - box.height - 40 : 0 });
      case "constellation": { const spot = hers({ shape: shapes.hoops, zoom: phone ? .92 : .82, top: phone ? 66 : 74, foot: phone ? height - box.y - box.height : 0 }); spot.hoops = Math.min(box.width * (phone ? .47 : .5), spot.scale * .42) / spot.scale; return spot; }
      case "world": return thing(shapes.earth, least * (phone ? .47 : .46), 0, 0, { turn: globeTurn(), solid: 1, deep: 0, size: 1.9 });
      case "planets": { const scale = Math.min(box.width * .52, box.height * .78) * sky.zoom, turn = turned(sky.yaw, sky.pitch); return thing(shapes.orbits, scale, 0, 0, { turn, focus: sky.focus, deep: .12 / Math.max(1, sky.zoom), size: 1.9 }); }
      case "chess": return thing(board ? null : shapes.knight, least * .82, .5 * Math.sin(t * .35) - .35, .06, {});
      case "rooms": { // lying on its side in the space above the pictures, turning about its length
        const long = phone ? width * .62 : Math.min(width * .3, height * .56), tip = phone ? .1 : .16, lie = [Math.sin(tip), -Math.cos(tip), 0, Math.cos(tip), Math.sin(tip), 0, 0, 0, 1];
        return { ...thing(shapes.helix, long, 0, 0, { size: 2.1 }), turn: join(lie, turned(t * .3, 0)), x: phone ? width * .5 : width * .72, y: phone ? 132 : height * .235 };
      }
      case "aegis": return thing(shapes.shield, least * .92, .32 * Math.sin(t * .4), .1, { size: 2.4 });
      default: return hers({ zoom: 1, top: phone ? 58 : 62, foot: phone ? height - box.y - box.height - 60 : 0 });
    }
  }
  const project = (spot, point) => {
    const v = times(spot.turn, spot.her ? point : point.map((n, k) => n - (spot.focus?.[k] ?? 0)));
    if (spot.her) v[1] += spot.bob;
    const near = EYE / (EYE - clamp(v[2] * (spot.deep ?? 1), -4, 1.4)); return { x: spot.x + v[0] * spot.scale * near, y: spot.y - v[1] * spot.scale * near, z: v[2], near };
  };
  const show = (node, on) => { const v = on ? "visible" : "hidden"; if (node.style.visibility !== v) node.style.visibility = v; };

  function draw(now) {
    const passed = Math.min(.1, (now - last) / 1000); last = now;
    const calm = still.matches, moved = calm ? 0 : passed; seconds += moved;
    if (formed < 1) formed = Math.min(1, formed + Math.min(.05, passed) / GATHER * (where > .05 ? 5 : 1));
    for (const k of ["x", "y"]) swing[k] = mix(swing[k], calm ? 0 : swing[`to${k.toUpperCase()}`], 1 - Math.exp(-passed * 3));
    const heard = voice.level(); space.hear(heard, passed); loud = mix(loud, heard, 1 - Math.exp(-passed * 12));

    let from = Math.min(scenes.length - 1, Math.floor(where + 1e-4)), t = clamp(where - from); const next = Math.min(scenes.length - 1, from + 1);
    if (calm) t = Math.round(t);
    const id = scenes[Math.round(where)].id;
    if (id !== wasHere) { wasHere = id; root.dataset.scene = id; voice.arrive(LINES[id]); }
    const show_ = i => i === from ? 1 - t : i === next ? t : 0;

    // Earth turns slowly by itself until it is asked for something.
    if (globe.toLon !== null) { const ease = calm ? 1 : 1 - Math.exp(-passed * 2.6), way = ((globe.toLon - globe.lon) % 360 + 540) % 360 - 180; globe.lon += way * ease; globe.lat += (globe.toLat - globe.lat) * ease; }
    else if (!globe.held) { globe.spin *= Math.exp(-passed * 2.4); globe.lon += globe.spin + moved * 1.6; }
    { const target = sky.bodies.find(b => b.id === sky.chosen), ease = calm ? 1 : 1 - Math.exp(-passed * 2.4); sky.zoom = Math.exp(mix(Math.log(sky.zoom), Math.log(sky.toZoom), ease)); sky.focus = sky.focus.map((n, k) => mix(n, target?.at[k] ?? 0, calm ? 1 : 1 - Math.exp(-passed * 4))); if (!target) sky.yaw += moved * .012; }

    const a = pose(from), b = next === from ? a : pose(next), sharpness = Math.min(small ? 1.75 : 1.6, Math.max(space.strong ? 1.5 : 1, devicePixelRatio || 1)) * quality;
    const pace = calm ? 0 : clamp((scrollY - lastScroll) / height / Math.max(.008, passed), -4, 4); lastScroll = scrollY; rush = mix(rush, pace, 1 - Math.exp(-passed * 7));
    const k = soft(t), focus = { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) };
    space.begin({ width, height, sharpness, seconds, rise: scrollY / height, speed: rush, center: focus, colors: mood(scenes[from].id, scenes[next].id, k), tint: TINT, sound: loud,
      galaxy: (a.her ? (next === from ? 1 : 1 - k) : 0) + (next !== from && b.her ? k : 0), reach: Math.max(Math.min(width * .5, height * .85), 330) });

    // Globes come first, so her stars shine over them.
    const iw = at("world"), ip = at("planets"), seeWorld = show_(iw), seeSky = show_(ip), world = seeWorld || seeSky ? pose(iw) : null;
    if (world) globeSpot = world;
    const lean = soft(clamp(seeSky));
    if (seeWorld > 0 || seeSky > 0) {
      const inSky = pose(ip), sun = sunOver(new Date()), turn = globeTurn();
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

    let mood_ = loud > .02 ? "speaking" : "standby", sign = 0;
    { // Her eyes arrive first, then her head.
      const seer = a.her ? a : b, hold = n => clamp(n, -1, 1), pointing = !calm && picked && now < picked.until && scenes[Math.round(where)].id === "constellation" && picked.orb.x !== undefined,
        toward = pointing ? { x: hold((picked.orb.x - seer.x) / (width * .2)), y: hold((seer.y - seer.scale * .39 - picked.orb.y) / (height * .6)) } : !calm && now < glance.until && seer.her ? { x: hold((glance.x - seer.x) / (width * .4)), y: hold((seer.y - seer.scale * .39 - glance.y) / (height * .6)) } : null;
      if (pointing) { mood_ = "tool"; sign = toward.x; }
      const aim = headPose({ seconds, toward }), share = 1 - Math.exp(-passed / .33), quick_ = 1 - Math.exp(-passed / .09);
      for (const way of ["yaw", "pitch", "roll"]) face[way] += (aim[way] - face[way]) * share;
      for (const axis of ["x", "y"]) face.gaze[axis] += (aim.gaze[axis] - face.gaze[axis]) * quick_;
      face.lids = calm ? 0 : aim.lids;
      const raised = gestureOf({ seconds, voice: loud, state: mood_, toward: sign }), slowly = 1 - Math.exp(-passed / .52);
      arms.forEach((n, i) => { arms[i] = n + (raised[i] - n) * slowly; });
    }
    // Her body, waking once her stars are in place.
    const hers = [a, b].map((s, i) => ({ s, much: s.her ? (a.her && b.her ? 1 : i ? t : 1 - t) : 0 })).sort((p, q) => q.much - p.much)[0];
    const stand = a.her && b.her && a !== b ? { ...a, x: mix(a.x, b.x, soft(t)), y: mix(a.y, b.y, soft(t)), scale: mix(a.scale, b.scale, soft(t)), fade: a.fade.map((n, i) => mix(n, b.fade[i], t)) } : hers.s;
    const wake = hers.much ? clamp((Math.min(formed, hers.much) - .5) / .5) : 0, energy = .06 + loud * .9;
    const heart = { x: stand.x, y: stand.y - stand.scale * (.5 - .385) }, fade = stand.her ? stand.fade : [1.2, 1.3];
    if (wake > 0) space.body({ middle: stand, tall: stand.scale, fade, turn: stand.turn, bob: stand.bob, wake, star: heart, energy, tint: TINT, seconds, face, arms, voice: loud });
    if (a.her && b.her) for (const s of [a, b]) Object.assign(s, { x: stand.x, y: stand.y, scale: stand.scale });
    const lit = formed < 1 ? { from: { ...pose(at("chess")), shape: shapes.drift, x: width / 2, y: height / 2, scale: Math.max(width, height) * .62, turn: turned(seconds * .06, .1), solid: 0, her: false }, to: t < .5 ? a : b, mixed: formed } : { from: a, to: b, mixed: a === b ? 0 : t };
    if (wake > 0) space.core({ x: heart.x, y: heart.y, size: stand.scale * .135 * soft(wake), seconds, energy: loud * .8, sound: loud, tint: TINT });
    space.dust({ ...lit, seconds, energy, tint: TINT, fade, share: quality < .6 ? .55 : 1, size: mix(lit.from.size ?? 2.2, lit.to.size ?? 2.2, lit.mixed), power: mix(1.5, 1.05, seeWorld), face, arms, wake });
    if (wake > 0) space.head({ middle: stand, tall: stand.scale, fade, turn: stand.turn, bob: stand.bob, yaw: stand.yaw ?? 0, wake, energy, tint: TINT, seconds, face, arms, voice: loud, state: mood_, tone: loud > .02 ? toneOf($("caption").textContent) : 0, slow: quality < .6 });

    if (quality > .55) space.finish(.9 + loud * .8);

    // Words and buttons that ride on the drawing.
    const ic = at("constellation"), seeOrbs = formed < 1 ? 0 : show_(ic); show($("orbs"), seeOrbs > .02);
    if (seeOrbs > .02) {
      orbTurn += moved * .06; const spot = from === ic ? a : b, open = soft(clamp(seeOrbs * 1.5 - .5));
      for (const orb of orbs) {
        const v = hoopSpot(HOOPS[orb.hoop], orb.phase + orbTurn * (1 + orb.hoop * .25)), p = project(spot, [v[0] * spot.hoops * open, .1 + v[1] * spot.hoops * open, v[2] * spot.hoops * open]), front = v[2] > 0;
        orb.node.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) scale(${(p.near ** 2.2 * .94).toFixed(3)})`; orb.node.style.opacity = (open * (front ? 1 : .55)).toFixed(2); orb.node.style.zIndex = front ? "2" : "-1"; orb.node.classList.toggle("near", front);
        orb.x = p.x; orb.y = p.y; orb.front = front;
      }
      if (worlds && !worlds.lost) {
        worlds.paint(orbs, { heart, seconds, slow: quality < .8 });
        orbs.forEach((orb, i) => { orb.page.clearRect(0, 0, 160, 160); worlds.lay(orb.page, i, 80, 80, 160 / SPREAD, 1); });
      }
    }
    for (const s of stops) { const v = project(world ?? globeSpot, spotOf(s.lat, s.lon)), on = seeWorld > .97 && v.z > .1; show(s.pin, on); if (on) s.pin.style.transform = `translate3d(${v.x.toFixed(1)}px,${v.y.toFixed(1)}px,0)`; }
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
    if (!space.lost) requestAnimationFrame(draw); else root.classList.add("flat");
  }
  requestAnimationFrame(now => { started = last = now; root.classList.add("alive"); draw(now); });

  // The other shapes, one at a time so the opening stays smooth.
  const pause = () => new Promise(done => setTimeout(done, 60)), size = small ? "-small" : "";
  shapes.hoops = space.shape(withHoops(her)); await pause();
  shapes.knight = space.shape(knight(count)); await pause();
  shapes.helix = space.shape(helix(count)); await pause();
  shapes.shield = space.shape(shield(count)); await pause();
  await Promise.allSettled([
    (async () => {
      const [day, night, land] = await Promise.all([picture(`./assets/earth/day${size}.webp`), picture(`./assets/earth/night${size}.webp`), picture("./assets/earth/land.webp")]);
      shapes.earth = space.shape(earth(count, pixels(land, 720, 360), pixels(night, 720, 360), 720, 360)); maps.day = space.texture(day, { repeat: true }); maps.night = space.texture(night, { repeat: true });
    })(),
    openSky(space).then(({ paths, belt }) => { shapes.orbits = space.shape(orbits(count, paths, belt)); }),
  ]).then(all => { for (const r of all) if (r.status === "rejected") console.warn("Part of the sky did not load:", r.reason); });
}
begin().catch(error => { console.warn("The drawing could not start:", error); root.classList.add("flat"); });
