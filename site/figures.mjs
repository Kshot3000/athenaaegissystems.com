// The animated figures of Athena's white paper. No dependencies.
//
//   <figure class="film" data-film="memory"><figcaption>…</figcaption></figure>
//   mountFilms(document, { orb: "./assets/olympus/orb.webp", earth: "./assets/earth/" });
//
// It adds .film-stage (with the canvas) and .film-bar (the round .film-play
// button and any .film-choice buttons) before the caption and hides the still
// <img> the figure came with. Where a canvas can't be made, the still stays.
// The page gives all of them their look.
//
// Every figure is a function of time alone, so the same code draws the live
// figure, its still picture and its video. A wide page gets 1200 x 750, a phone
// 720 x 900 with its own layout. Apache-2.0.

const INK = "#eaf4ff", INK2 = "#c3d6ec", INK3 = "#9db4d0", GOLD = "#f1cc74", LIGHT = "#8fe0ff", BLUE = "#5aa8ff";
const TAU = Math.PI * 2;
const SANS = '"DM Sans", system-ui, sans-serif', SERIF = "Cinzel, Georgia, serif";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const part = (t, a, b) => clamp((t - a) / (b - a));
const soft = k => k * k * (3 - 2 * k);
const glide = k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
const settle = k => 1 - (1 - k) ** 3;
/** 1 between a and b, fading at both ends. */
const during = (t, a, b, fade = .45) => soft(part(t, a, a + fade)) * (1 - soft(part(t, b - fade, b)));
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };

// ---------------------------------------------------------------- drawing

const sprites = new Map();
function glowSprite(color) {
  if (!sprites.has(color)) {
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 128;
    const c = canvas.getContext("2d"), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff"); g.addColorStop(.07, "#fff"); g.addColorStop(.16, rgba(color, .75)); g.addColorStop(.4, rgba(color, .18)); g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g; c.fillRect(0, 0, 128, 128); sprites.set(color, canvas);
  }
  return sprites.get(color);
}
function glow(c, x, y, r, color, a = 1) {
  if (a <= .003) return;
  c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha *= clamp(a); c.drawImage(glowSprite(color), x - r, y - r, 2 * r, 2 * r); c.restore();
}
/** Her stars: a bright point with four thin rays, as on her home screen. */
function star(c, x, y, r, color, a = 1) {
  if (a <= .003) return;
  glow(c, x, y, r * 1.5, color, a);
  c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha *= clamp(a); c.translate(x, y);
  for (const turn of [0, Math.PI / 2]) {
    c.rotate(turn); const long = r * (turn ? 2.2 : 1.9), g = c.createLinearGradient(-long, 0, long, 0);
    g.addColorStop(0, rgba(color, 0)); g.addColorStop(.5, "#fff"); g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, long, Math.max(.7, r * .045), 0, 0, TAU); c.fill();
  }
  c.restore();
}
function round(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function panel(c, x, y, w, h, { r = 18, fill = "rgba(13,28,56,.88)", line = "rgba(156,200,255,.28)", width = 1.5, a = 1, shine = 0 } = {}) {
  if (a <= .003) return;
  c.save(); c.globalAlpha *= a;
  if (shine > 0) { c.shadowColor = rgba(GOLD, .55 * shine); c.shadowBlur = 34 * shine; }
  round(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); c.shadowBlur = 0; c.lineWidth = width; c.strokeStyle = line; c.stroke(); c.restore();
}
function write(c, words, x, y, { size = 24, weight = 400, color = INK, align = "left", font = SANS, a = 1, width = 0, lead = 1.32, space = 0 } = {}) {
  if (a <= .003) return 0;
  c.save(); c.globalAlpha *= clamp(a); c.font = `${weight} ${size}px ${font}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = "alphabetic";
  if ("letterSpacing" in c) c.letterSpacing = `${space}px`;
  const lines = width ? even(c, words, width) : [words];
  lines.forEach((line, i) => c.fillText(line, x, y + i * size * lead)); c.restore();
  return lines.length * size * lead;
}
function wrap(c, words, width) {
  const lines = []; let line = "";
  for (const word of String(words).split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
  }
  return [...lines, line];
}
/** Lines of even length, so no word is left alone at the end. */
function even(c, words, width) {
  const count = wrap(c, words, width).length; let low = width / 2, high = width;
  while (count > 1 && high - low > 4) { const middle = (low + high) / 2; if (wrap(c, words, middle).length > count) low = middle; else high = middle; }
  return wrap(c, words, high);
}
function measure(c, words, size, weight = 400, font = SANS) { c.save(); c.font = `${weight} ${size}px ${font}`; const w = c.measureText(words).width; c.restore(); return w; }
function line(c, points, { color = LIGHT, width = 1.5, a = 1, dash = null, shift = 0 } = {}) {
  if (a <= .003) return;
  c.save(); c.globalAlpha *= clamp(a); c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.lineJoin = "round"; if (dash) { c.setLineDash(dash); c.lineDashOffset = shift; }
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore();
}
const bend = (a, b, m) => k => { const q = 1 - k; return [q * q * a[0] + 2 * q * k * m[0] + k * k * b[0], q * q * a[1] + 2 * q * k * m[1] + k * k * b[1]]; };
const straight = (a, b) => k => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
function route(c, path, options = {}) { line(c, Array.from({ length: 41 }, (_, i) => path(i / 40)), options); }
/** A spark with a tail, k from 0 to 1 along a path. */
function comet(c, path, k, { color = GOLD, r = 26, a = 1, tail = .16 } = {}) {
  if (k <= 0 || k >= 1) return;
  const fade = clamp(k * 9) * clamp((1 - k) * 9) * a;
  for (let i = 14; i >= 0; i--) { const at = k - tail * i / 14; if (at > 0) { const [x, y] = path(at); glow(c, x, y, r * (1 - i / 19), color, fade * (1 - i / 15) ** 2 * (i ? .55 : 1)); } }
}
function chip(c, words, x, y, { size = 24, a = 1, color = INK, line: edge = "rgba(156,200,255,.45)", fill = "rgba(16,36,74,.95)", scale = 1 } = {}) {
  if (a <= .003) return;
  const w = measure(c, words, size, 500) + size * 1.7, h = size * 2.05;
  c.save(); c.translate(x, y); c.scale(scale, scale); panel(c, -w / 2, -h / 2, w, h, { r: h / 2, fill, line: edge, a });
  write(c, words, 0, size * .35, { size, weight: 500, align: "center", color, a }); c.restore();
}
/** Her orb. The picture is the app's own; `power` makes it breathe brighter. */
function orb(c, art, x, y, r, t, power = 0, a = 1) {
  if (a <= .003) return;
  const beat = 1 + .012 * Math.sin(t * 1.5) + .03 * power;
  c.save(); c.globalAlpha *= a;
  glow(c, x, y, r * (2.3 + .5 * power), "#2f86ff", .5 + .3 * power);
  if (power > 0) glow(c, x, y, r * 2, GOLD, .3 * power);
  c.translate(x, y); c.scale(beat, beat); c.rotate(.09 * Math.sin(t * .4));
  if (art) { const d = 2 * r * 1.613; c.drawImage(art, -d / 2, -d / 2, d, d); }
  else { const g = c.createRadialGradient(-r * .3, -r * .3, r * .1, 0, 0, r); g.addColorStop(0, "#f6dc9c"); g.addColorStop(.5, "#1c56b8"); g.addColorStop(1, "#0a1d45"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
  c.beginPath(); c.arc(0, 0, r * .93, 0, TAU); c.clip();
  const roll = dice(11);
  for (let i = 0; i < 34; i++) {
    const at = roll() * TAU + t * (.12 + .25 * roll()), far = r * .85 * Math.sqrt(roll()), twinkle = .5 + .5 * Math.sin(t * (1 + 2 * roll()) + i * 2.1);
    glow(c, far * Math.cos(at), far * Math.sin(at) * .8, r * .1, GOLD, twinkle * (.35 + .5 * power));
  }
  c.restore();
}
function cursor(c, x, y, press, a) {
  if (a <= .003) return;
  if (press > 0 && press < 1) { c.save(); c.globalAlpha *= a * (1 - press); c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 10 + 46 * press, 0, TAU); c.stroke(); c.restore(); }
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(1.35, 1.35); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 21); c.lineTo(5.2, 16.4); c.lineTo(8.8, 24.4); c.lineTo(12.3, 22.8); c.lineTo(8.8, 15); c.lineTo(15.6, 14.6); c.closePath();
  c.fillStyle = "#fff"; c.strokeStyle = "#071022"; c.lineWidth = 1.6; c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 8; c.fill(); c.stroke(); c.restore();
}

// ---------------------------------------------------------------- the night

const skies = new Map();
function sky(c, W, H, t) {
  const key = `${W}x${H}`;
  if (!skies.has(key)) {
    const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; const s = canvas.getContext("2d");
    const g = s.createRadialGradient(W * .5, H * .42, 0, W * .5, H * .42, Math.max(W, H) * .72);
    g.addColorStop(0, "#0d2654"); g.addColorStop(.5, "#081733"); g.addColorStop(1, "#050b18"); s.fillStyle = g; s.fillRect(0, 0, W, H);
    const roll = dice(W + H);
    for (let i = 0; i < 240; i++) { s.fillStyle = rgba(roll() < .16 ? GOLD : "#bcdcff", .1 + .34 * roll()); s.beginPath(); s.arc(roll() * W, roll() * H, .5 + roll() * .9, 0, TAU); s.fill(); }
    skies.set(key, canvas);
  }
  c.drawImage(skies.get(key), 0, 0, W, H);
  const roll = dice(77);
  for (let i = 0; i < 26; i++) { const x = roll() * W, y = roll() * H, r = 5 + roll() * 9, pace = .6 + roll() * 1.2, at = roll() * TAU; glow(c, x, y, r, roll() < .25 ? GOLD : LIGHT, .28 + .28 * Math.sin(t * pace + at)); }
}

// ---------------------------------------------------------------- 1. words

function house(c, x, y, w, h, { color = LIGHT, a = 1, shine = 0 }) {
  c.save(); c.globalAlpha *= a; c.lineJoin = "round"; c.beginPath(); c.moveTo(x - w * .06, y + h * .36); c.lineTo(x + w / 2, y); c.lineTo(x + w * 1.06, y + h * .36); c.moveTo(x, y + h * .32); c.lineTo(x, y + h); c.lineTo(x + w, y + h); c.lineTo(x + w, y + h * .32);
  c.strokeStyle = color; c.lineWidth = 3; c.shadowColor = color; c.shadowBlur = 12 + 26 * shine; c.stroke(); c.stroke();
  c.beginPath(); c.moveTo(x, y + h * .32); c.lineTo(x + w / 2, y); c.lineTo(x + w, y + h * .32); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); c.shadowBlur = 0; c.fillStyle = rgba(color, .05 + .07 * shine); c.fill(); c.restore();
}
function person(c, x, y, s, { color = INK, a = 1 } = {}) {
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s); c.fillStyle = color; c.shadowColor = color; c.shadowBlur = 10; c.beginPath(); c.arc(0, -15, 9, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-17, 18); c.bezierCurveTo(-17, -5, 17, -5, 17, 18); c.closePath(); c.fill(); c.restore();
}
function servers(c, x, y, t, busy, a) {
  for (let i = 0; i < 3; i++) {
    const w = 62, h = 150, left = x + (i - 1) * 76 - w / 2, y0 = y - h / 2 + Math.abs(i - 1) * 12;
    panel(c, left, y0, w, h, { r: 9, fill: "rgba(28,36,58,.96)", line: "rgba(176,190,214,.5)", a });
    for (let row = 0; row < 6; row++) {
      line(c, [[left + 11, y0 + 20 + row * 22], [left + 36, y0 + 20 + row * 22]], { color: "#7d8ca8", width: 3, a: a * .8 });
      const on = .25 + .75 * Math.max(0, Math.sin(t * (3 + i + row * .7) + row * 2 + i)); glow(c, left + 49, y0 + 20 + row * 22, 8, "#ff9d6b", a * (busy ? on : on * .35));
    }
  }
}
function words(g) {
  const { c, t, tall, W, H, art } = g, ask = "“Why can’t I sleep?”";
  const box = tall ? [[0, 0, 720, 446], [0, 454, 720, 446]] : [[0, 0, 596, 750], [604, 0, 596, 750]];
  line(c, tall ? [[60, 450], [660, 450]] : [[600, 90], [600, 660]], { color: "#9cc8ff", a: .22 });
  { // someone else's computer
    const [x, y, w, h] = box[0], mid = x + w / 2, home = tall ? [130, 282] : [160, 530], far = tall ? [560, 186] : [430, 270];
    write(c, "A cloud assistant", mid, y + (tall ? 52 : 84), { size: tall ? 32 : 33, font: SERIF, weight: 500, align: "center", color: INK });
    house(c, home[0] - 72, home[1] - 82, 144, 142, { color: "#a9bbd6" }); person(c, home[0], home[1] + 26, 1.35);
    servers(c, far[0], far[1], t, t > 4 && t < 7.2, 1);
    write(c, "Someone else’s servers", far[0], far[1] + (tall ? 116 : -98), { size: 23, color: INK2, align: "center" });
    const out = bend([home[0] + 60, home[1] - 50], [far[0] - 100, far[1] + 24], tall ? [310, 60] : [190, 230]), back = bend([far[0] - (tall ? 60 : 0), far[1] + (tall ? 128 : 140)], [home[0] + 82, home[1] + 20], tall ? [370, 370] : [430, 560]);
    route(c, out, { color: "#ffb48a", a: .35, dash: [3, 11], shift: -t * 16 }); route(c, back, { color: "#a9bbd6", a: .3, dash: [3, 11], shift: -t * 16 });
    const k = glide(part(t, 1.3, 4.3)), [px, py] = out(k); comet(c, out, k, { color: "#ff9d6b", r: 34 });
    chip(c, ask, px + (tall ? 30 : 24) * (1 - k), py - 14, { size: 25, a: during(t, .4, 4.9), line: "rgba(255,180,138,.8)", scale: mix(1, .9, k) });
    glow(c, far[0], far[1], 170, "#ff9d6b", .5 * during(t, 4.1, 7));
    comet(c, back, glide(part(t, 6.6, 9)), { color: "#c9d6ea", r: 28 });
    write(c, "Your words travel, and you trust their promises.", mid, y + h - (tall ? 24 : 72), { size: tall ? 25 : 24, align: "center", color: "#ffc7a8", width: w - 70, a: soft(part(t, 3.2, 4.2)) });
  }
  { // her own
    const [x, y, w, h] = box[1], mid = x + w / 2, wide = tall ? 400 : 420, high = tall ? 262 : 430, left = mid - wide / 2, y0 = y + (tall ? 72 : 130), floor = y0 + high;
    write(c, "Athena", mid, y + (tall ? 52 : 84), { size: tall ? 32 : 33, font: SERIF, weight: 500, align: "center", color: GOLD });
    const think = during(t, 2.6, 5.2, .6); house(c, left, y0, wide, high, { color: LIGHT, shine: .35 + .65 * think });
    const man = [left + 84, floor - 44], mind = [left + wide - (tall ? 122 : 134), floor - (tall ? 100 : 172)], r = tall ? 62 : 90;
    person(c, man[0], man[1], 1.5); orb(c, art, mind[0], mind[1], r, t, think);
    const out = bend([man[0] + 14, man[1] - 60], [mind[0] - r * .6, mind[1] - r * .3], [man[0] + 80, mind[1] - (tall ? 40 : 90)]), back = bend([mind[0] - r * .8, mind[1] + r * .7], [man[0] + 40, man[1] + 4], [mind[0] - 90, man[1] + 26]);
    const k = glide(part(t, 1.3, 2.9)), [px, py] = out(k); comet(c, out, k, { r: 34 });
    chip(c, ask, mix(mid - (tall ? 40 : 30), px, k), mix(y0 + high * (tall ? .4 : .33), py, k), { size: 25, a: during(t, .4, 2.75, .35), line: "rgba(241,204,116,.8)", scale: mix(1, .72, k) });
    comet(c, back, glide(part(t, 4.6, 6)), { color: LIGHT, r: 30 }); glow(c, man[0], man[1] - 6, 70, LIGHT, .6 * during(t, 5.8, 8.6, .8));
    write(c, "The thinking happens on your own computer.", mid, y + h - (tall ? 24 : 72), { size: tall ? 25 : 24, align: "center", color: "#f6dc9c", width: w - 70, a: soft(part(t, 3.2, 4.2)) });
  }
}

// ---------------------------------------------------------------- 2. question

const STEPS = [
  ["You ask", "“What is the rent in my lease?”"],
  ["Aegis checks", "No known trick in the words, and no password."],
  ["Her mind proposes", "The model asks for one tool: read lease.pdf."],
  ["Rules decide", "You shared this folder, so plain code allows it."],
  ["The file is read", "Its text comes back as information, never as orders."],
  ["She answers", "“1,450 dollars a month. I read it in lease.pdf.”"],
];
const STEP = 2.7;
function question(g) {
  const { c, t, tall, W, art } = g, cx = W / 2, cy = tall ? 366 : 306, rx = tall ? 236 : 390, ry = tall ? 254 : 218;
  const at = i => { const turn = -Math.PI / 2 + (i + (tall ? 0 : .5) - (tall ? 0 : 1)) * TAU / 6; return [cx + rx * Math.cos(turn), cy + ry * Math.sin(turn)]; };
  const now = Math.min(5, Math.floor(t / STEP)), into = t - now * STEP;
  c.save(); c.strokeStyle = "rgba(143,224,255,.2)"; c.lineWidth = 1.5; c.setLineDash([2, 10]); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.stroke(); c.restore();
  const turnOf = i => -Math.PI / 2 + (i - (tall ? 0 : .5)) * TAU / 6, ring = k => { const turn = turnOf(k); return [cx + rx * Math.cos(turn), cy + ry * Math.sin(turn)]; };
  const mind = now === 2 ? during(into, 0, STEP, .6) : now === 5 ? during(into, 0, STEP, .6) * .8 : .1;
  orb(c, art, cx, cy, tall ? 104 : 116, t, mind);
  for (let i = 0; i < 6; i++) {
    const [x, y] = at(i), lit = i === now ? soft(part(into, 0, .5)) : i < now ? .42 : 0, gold = i === now;
    star(c, x, y, 22 + 16 * lit, gold ? GOLD : LIGHT, .5 + .5 * lit);
    if (i === now) line(c, [[mix(x, cx, .2), mix(y, cy, .2)], [mix(x, cx, .55), mix(y, cy, .55)]], { color: GOLD, width: 2, a: .6 * during(into, .3, STEP) });
    const label = STEPS[i][0], size = 26;
    const top = y < cy - ry * .6;
    let lx = x; const ly = top ? y - 58 : y + (tall && i === 3 ? 84 : 78), align = "center";
    if (tall && !top && i !== 3) lx = clamp(x, 122, W - 122);
    write(c, label, lx, ly, { size, weight: i === now ? 600 : 400, align, color: i === now ? "#ffe3a0" : i < now ? INK : INK3 });
  }
  if (now < 5) { const k = glide(part(into, STEP - .85, STEP)); comet(c, u => ring(now + u), k, { r: 40 }); }
  const y0 = tall ? 742 : 612, w = tall ? 640 : 860, h = tall ? 124 : 96, a = during(into, .1, now === 5 ? 9 : STEP, .35);
  panel(c, cx - w / 2, y0, w, h, { r: 26, line: "rgba(241,204,116,.45)", fill: "rgba(10,23,48,.92)" });
  c.save(); c.font = `500 28px ${SANS}`; const lines = even(c, STEPS[now][1], w - 70).length; c.restore();
  write(c, STEPS[now][1], cx, y0 + h / 2 + 10 - (lines - 1) * 19, { size: 28, weight: 500, align: "center", width: w - 70, a });
}

// ---------------------------------------------------------------- 3. memory
// Real numbers: how alike each of 60 invented notes is to three questions, in
// percent, from all-MiniLM-L6-v2, the model Athena uses. The notes are in
// apps/athena-aegis/eval/memory-meaning.json of Athena-Open-Source-.

const ASKS = [
  { ask: "When is my sister’s trip?", best: 0, note: "My sister Maya flies to Lisbon on the 14th of March.", like: [59,4,3,-2,8,37,14,17,15,17,11,2,12,9,14,12,3,6,18,17,22,-9,19,12,15,19,0,26,18,12,19,-7,8,27,12,-1,16,5,27,21,4,1,8,7,28,1,16,11,13,30,15,5,28,10,2,15,1,28,21,1] },
  { ask: "Why do I keep getting headaches?", best: 23, note: "I get migraines when I skip lunch.", like: [-2,14,-4,-3,16,-1,7,11,-4,-7,0,17,2,-3,23,18,2,5,-3,-4,5,9,7,53,-2,6,7,-6,-8,18,4,3,4,13,3,19,8,5,-5,4,6,6,11,6,1,9,10,9,33,-3,6,16,2,5,5,16,7,-1,-3,10] },
  { ask: "Where did we go after the wedding?", best: 44, note: "Our honeymoon was in Kyoto.", like: [20,-6,22,1,1,41,1,0,5,16,16,6,2,30,-1,3,11,7,18,4,16,4,14,-1,3,3,3,3,27,4,23,5,22,5,12,-3,18,10,3,4,-4,10,9,8,55,7,12,17,5,15,3,0,7,19,3,4,-4,14,30,-3] },
];
const ASK = 5.4;
const spots = (() => { const roll = dice(5); return Array.from({ length: 60 }, (_, i) => ({ turn: i * 2.39996 + roll() * .5, late: roll() * .5, size: .75 + roll() * .5 })); })();
function memory(g) {
  const { c, t, tall, W, art } = g, cx = tall ? 360 : 806, cy = tall ? 322 : 375, R = tall ? 290 : 332, n = Math.min(2, Math.floor(t / ASK)), into = t - n * ASK, now = ASKS[n], before = ASKS[(n + 2) % 3];
  const far = like => R * (.2 + .8 * clamp((60 - like) / 70, 0, 1.03));
  for (const k of [.4, .7, 1]) { c.save(); c.strokeStyle = "rgba(143,200,255,.15)"; c.lineWidth = 1.3; c.beginPath(); c.arc(cx, cy, R * k, 0, TAU); c.stroke(); c.restore(); }
  const wave = part(into, .5, 2.1); if (wave > 0 && wave < 1) { c.save(); c.globalAlpha *= (1 - wave) * .7; c.strokeStyle = GOLD; c.lineWidth = 2.5; c.beginPath(); c.arc(cx, cy, 26 + (R - 20) * settle(wave), 0, TAU); c.stroke(); c.restore(); }
  const found = soft(part(into, 2.5, 3.2)) * (1 - soft(part(into, ASK - .5, ASK)));
  const placed = spots.map((spot, i) => {
    const k = glide(part(into, .7 + spot.late, 2.1 + spot.late)), r = mix(far(before.like[i]), far(now.like[i]), k), turn = spot.turn + .02 * t + .04 * Math.sin(t * .5 + i);
    return [cx + r * Math.cos(turn), cy + r * Math.sin(turn), mix(before.like[i], now.like[i], k)];
  });
  placed.forEach(([x, y, like], i) => { if (i !== now.best) glow(c, x, y, (11 + 21 * clamp(like / 40)) * spots[i].size, like > 26 ? "#bfe6ff" : BLUE, .45 + .5 * clamp(like / 40)); });
  const [bx, by] = placed[now.best];
  line(c, [[cx, cy], [bx, by]], { color: GOLD, width: 2.5, a: found });
  star(c, bx, by, 15 + 13 * found, found > .02 ? GOLD : LIGHT, .8 + .2 * found);
  orb(c, art, cx, cy, tall ? 25 : 28, t, during(into, .3, 1.6));
  const out = Math.atan2(by - cy, bx - cx); write(c, (now.like[now.best] / 100).toFixed(2), bx + 52 * Math.cos(out), by + 52 * Math.sin(out) + 8, { size: 26, weight: 600, align: "center", color: "#ffe3a0", a: found });
  const x0 = tall ? 40 : 60, w = tall ? 640 : 350, a = during(into, .1, ASK, .4);
  if (tall) {
    write(c, now.ask, 360, 676, { size: 33, font: SERIF, weight: 500, align: "center", width: w, a });
    panel(c, x0, 730, w, 122, { r: 24, line: "rgba(241,204,116,.6)", a: found, shine: .5 * found }); write(c, now.note, 360, now.note.length > 40 ? 782 : 802, { size: 27, weight: 500, align: "center", width: w - 60, a: found });
  } else {
    write(c, "You ask", x0, 196, { size: 23, color: INK3, a }); write(c, now.ask, x0, 242, { size: 35, font: SERIF, weight: 500, width: w, lead: 1.25, a });
    write(c, "The closest note", x0, 422, { size: 23, color: INK3, a: found }); panel(c, x0, 444, w, 134, { r: 22, line: "rgba(241,204,116,.6)", a: found, shine: .5 * found });
    c.save(); c.font = `500 25px ${SANS}`; const count = even(c, now.note, w - 48).length; c.restore();
    write(c, now.note, x0 + 24, 520 - (count - 1) * 16.5, { size: 25, weight: 500, width: w - 48, a: found });
  }
}

// ---------------------------------------------------------------- 4. yes

const PAPERS = [["IMG_2041.jpg", 0], ["lease.pdf", 1], ["IMG_2042.jpg", 0], ["taxes.xlsx", 1], ["notes.txt", 1]];
function paper(c, name, kind, x, y, s, a = 1) {
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(-27, -36); c.lineTo(11, -36); c.lineTo(27, -20); c.lineTo(27, 36); c.lineTo(-27, 36); c.closePath(); c.fillStyle = kind ? "#17386f" : "#2a2f66"; c.strokeStyle = kind ? LIGHT : "#c9b6ff"; c.lineWidth = 2.2; c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 14; c.fill(); c.shadowBlur = 0; c.stroke();
  if (kind) for (let i = 0; i < 3; i++) line(c, [[-14, -8 + i * 13], [i === 2 ? 4 : 14, -8 + i * 13]], { color: LIGHT, width: 2.6, a: .8 });
  else { c.fillStyle = "#c9b6ff"; c.beginPath(); c.moveTo(-17, 22); c.lineTo(-5, 3); c.lineTo(3, 13); c.lineTo(9, 5); c.lineTo(18, 22); c.closePath(); c.fill(); c.beginPath(); c.arc(-8, -12, 4.5, 0, TAU); c.fill(); }
  c.restore();
}
function folder(c, name, x, y, w, open, a = 1) {
  const h = w * .68; c.save(); c.globalAlpha *= a; c.translate(x - w / 2, y - h / 2); c.lineJoin = "round"; c.beginPath(); c.moveTo(0, h * .92); c.lineTo(0, h * .08); c.quadraticCurveTo(0, 0, h * .08, 0); c.lineTo(w * .36, 0); c.lineTo(w * .46, h * .16); c.lineTo(w * .94, h * .16); c.quadraticCurveTo(w, h * .16, w, h * .25); c.lineTo(w, h * .92); c.quadraticCurveTo(w, h, w * .94, h); c.lineTo(w * .06, h); c.quadraticCurveTo(0, h, 0, h * .92); c.closePath();
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#2a3c66"); g.addColorStop(1, "#142546"); c.fillStyle = g; c.strokeStyle = GOLD; c.lineWidth = 2.4; c.shadowColor = rgba(GOLD, .8); c.shadowBlur = 4 + 26 * open; c.fill(); c.shadowBlur = 0; c.stroke(); c.restore();
  write(c, name, x, y + h / 2 + 34, { size: 24, weight: 500, align: "center", color: INK2, a });
}
function yes(g) {
  const { c, t, tall, W } = g;
  const pane = tall ? [30, 30, 660, 400] : [44, 72, 560, 606], card = tall ? [30, 470, 660, 392] : [660, 150, 492, 436];
  panel(c, ...pane, { r: 28, fill: "rgba(8,20,43,.72)" }); write(c, "Downloads", pane[0] + 30, pane[1] + 48, { size: 27, font: SERIF, weight: 500, color: INK2 });
  const go = i => glide(part(t, 4.3 + i * .22, 5.6 + i * .22)) * (1 - glide(part(t, 9.1 + i * .16, 10.3 + i * .16)));
  const homes = tall ? [[108, 156], [230, 172], [352, 154], [474, 174], [596, 156]] : [[126, 200], [244, 246], [366, 190], [492, 238], [190, 372]];
  const boxes = tall ? [[225, 318, 122], [495, 318, 122]] : [[196, 548, 150], [452, 548, 150]];
  const near = part(t, 1, 2) * .6 + .1; boxes.forEach(([x, y, w], k) => folder(c, k ? "Documents" : "Pictures", x, y, w, Math.max(...PAPERS.map(([, kind], i) => kind === k ? Math.sin(Math.PI * go(i)) : 0)), clamp(near + .3 + go(0))));
  const said = [0, 0];
  PAPERS.forEach(([name, kind], i) => {
    const k = go(i), [bx, by] = boxes[kind], nth = said[kind]++, end = [bx + (nth - (kind ? 1 : .5)) * 34, by + 8], path = bend(homes[i], end, [(homes[i][0] + end[0]) / 2 + (kind ? 40 : -40), Math.min(homes[i][1], end[1]) - 60]);
    const [x, y] = path(k), bob = (1 - k) * 4 * Math.sin(t * 1.3 + i * 1.7); if (k > .01 && k < .99) glow(c, x, y, 90, GOLD, .35);
    paper(c, name, kind, x, y + bob, mix(1, .46, k)); write(c, name, homes[i][0], homes[i][1] + 66, { size: 21, align: "center", color: INK3, a: 1 - part(k, 0, .25) });
  });
  const [x, y, w, h] = card, pad = 34, one = during(t, .9, 6.9), done = during(t, 7, 10.9), two = during(t, 11.1, 14), kept = during(t, 14.1, 17.2);
  const press1 = t - 3.7, press2 = t - 8.6, press3 = t - 13.3;
  const buttonY = y + h - 92, bw = (w - 2 * pad - 18) / 2;
  const button = (label, bx, wide, gold, a, hit) => { panel(c, bx, buttonY, wide, 62, { r: 31, fill: gold ? GOLD : "rgba(18,40,80,.95)", line: gold ? GOLD : "rgba(156,200,255,.5)", a, shine: gold ? clamp(hit * 1.4) : 0 }); write(c, label, bx + wide / 2, buttonY + 40, { size: 25, weight: 600, align: "center", color: gold ? "#1b1403" : INK, a }); };
  const question = a => {
    panel(c, x, y, w, h, { r: 28, line: "rgba(241,204,116,.65)", a, shine: .45 * a }); write(c, "Tidy 5 files in Downloads?", x + pad, y + 64, { size: 30, weight: 600, a });
    [["2 pictures", "into Pictures"], ["3 documents", "into Documents"]].forEach(([what, where], i) => { const row = y + 128 + i * 48; glow(c, x + pad + 9, row - 8, 15, i ? LIGHT : "#c9b6ff", a); write(c, what, x + pad + 32, row, { size: 26, a }); write(c, where, x + w - pad, row, { size: 26, color: INK2, align: "right", a }); });
    write(c, "Nothing is deleted or replaced.", x + pad, y + 236, { size: 23, color: INK3, a });
  };
  const flash = p => p > 0 && p < .5 ? 1 - p * 2 : 0;
  if (one > .003) { question(one); button("Allow once", x + pad, bw, true, one, flash(press1)); button("Don’t allow", x + pad + bw + 18, bw, false, one, 0); }
  if (done > .003) { panel(c, x, y, w, h, { r: 28, a: done }); const back = part(t, 10.2, 10.6); write(c, back > .5 ? "Everything is back." : "Done. 5 files moved.", x + pad, y + 64, { size: 30, weight: 600, a: done }); write(c, "The way back was written down before the first file moved.", x + pad, y + 122, { size: 25, color: INK2, width: w - 2 * pad, a: done }); button("Undo", x + pad, w - 2 * pad, false, done * (1 - .5 * back), flash(press2)); }
  if (two > .003) { question(two); button("Allow once", x + pad, bw, true, two, 0); button("Don’t allow", x + pad + bw + 18, bw, false, two, flash(press3)); }
  if (kept > .003) { panel(c, x, y, w, 204, { r: 28, a: kept }); write(c, "Nothing was moved.", x + pad, y + 64, { size: 30, weight: 600, a: kept }); write(c, "A no is a no. She does not try another way.", x + pad, y + 122, { size: 25, color: INK2, width: w - 2 * pad, a: kept }); }
  const aim = (from, to, p, a) => { const k = settle(part(p, -1.1, -.1)); cursor(c, mix(from[0], to[0], k), mix(from[1], to[1], k), part(p, 0, .6), a); }, rest = [x + w - 40, y + h + (tall ? 10 : 60)];
  aim(rest, [x + pad + bw * .6, buttonY + 34], press1, during(t, 2.4, 5)); aim(rest, [x + w * .56, buttonY + 34], press2, during(t, 7.4, 9.8)); aim(rest, [x + pad + bw * 1.62, buttonY + 34], press3, during(t, 12, 14.4));
}

// ---------------------------------------------------------------- 5. door

const CALLS = [[.9, "Weather", "09:41", "api.open-meteo.com"], [2.7, "News", "09:42", "news.google.com"], [4.5, "Web search", "09:44", "html.duckduckgo.com"], [8.7, "Weather", "", ""], [10.2, "News", "", ""]];
function door(g) {
  const { c, t, tall, W, art } = g, shut = glide(part(t, 7.3, 8.1));
  const device = tall ? [34, 250, 652, 616] : [44, 60, 800, 630], gate = tall ? [360, 250] : [844, 236], mind = tall ? [360, 452] : [212, 236], out = tall ? [360, 70] : [1064, 236];
  panel(c, ...device, { r: 34, fill: "rgba(9,22,47,.78)", line: "rgba(143,224,255,.55)", width: 2.5 });
  write(c, "Your computer", device[0] + 30, device[1] + (tall ? 50 : 52), { size: 26, font: SERIF, weight: 500, color: INK2 });
  const path = straight(mind, out), stop = tall ? (mind[1] - gate[1]) / (mind[1] - out[1]) : (gate[0] - mind[0]) / (out[0] - mind[0]);
  route(c, path, { color: LIGHT, a: .22, dash: [2, 12], shift: -t * 18 });
  // outside: a small Earth of light
  const [ex, ey] = out, er = tall ? 54 : 74; glow(c, ex, ey, er * 2.4, "#3a8dff", .5); c.save(); c.strokeStyle = "rgba(143,224,255,.65)"; c.lineWidth = 1.8; c.beginPath(); c.arc(ex, ey, er, 0, TAU); c.stroke(); c.strokeStyle = "rgba(143,224,255,.32)";
  for (let i = 0; i < 4; i++) { const k = Math.cos(t * .35 + i * Math.PI / 4); c.beginPath(); c.ellipse(ex, ey, Math.abs(k) * er, er, 0, 0, TAU); c.stroke(); } for (const v of [-.5, 0, .5]) { c.beginPath(); c.ellipse(ex, ey + v * er, er * Math.sqrt(1 - v * v), er * .12, 0, 0, TAU); c.stroke(); } c.restore();
  write(c, "The internet", tall ? ex + 84 : ex, tall ? ey + 8 : ey + er + 42, { size: 24, align: tall ? "left" : "center", color: INK2 });
  // the gate
  const half = 58, [gx, gy] = gate, across = tall ? [1, 0] : [0, 1];
  c.save(); c.globalCompositeOperation = "source-over"; line(c, [[gx - across[0] * half, gy - across[1] * half], [gx + across[0] * half, gy + across[1] * half]], { color: "#0a1730", width: 7 });
  const passing = Math.max(0, ...CALLS.slice(0, 3).map(([a]) => during(t, a + .75, a + 1.5, .3)));
  for (const side of [-1, 1]) { const x = gx + across[0] * half * side, y = gy + across[1] * half * side; star(c, x, y, 20 + 8 * passing, shut > .5 ? GOLD : LIGHT, .95); line(c, [[x, y], [mix(x, gx, shut), mix(y, gy, shut)]], { color: GOLD, width: 6, a: shut }); }
  glow(c, gx, gy, 80, shut > .5 ? GOLD : LIGHT, .25 + .55 * passing + .3 * shut); c.restore();
  orb(c, art, mind[0], mind[1], tall ? 72 : 86, t, .2 + .4 * Math.max(...CALLS.map(([a]) => during(t, a - .3, a + .6, .3))));
  CALLS.forEach(([a, name], i) => {
    const free = i < 3, k = glide(part(t, a, a + (free ? 1.9 : 1.1))) * (free ? 1 : stop * .93), [x, y] = path(k), gone = free ? 1 : 1 - soft(part(t, a + 1.1, a + 1.6));
    comet(c, path, k, { r: 40, color: free ? GOLD : "#ffb08a", a: gone, tail: .13 });
    if (!free) glow(c, ...path(stop * .94), 110 * part(t, a + 1, a + 1.7), "#ff9d6b", during(t, a + 1, a + 1.8, .35));
    const start = Math.max(k, tall ? .3 : .2); chip(c, name, tall ? x + 118 : path(start)[0], tall ? path(start)[1] : y - 54, { size: 22, a: during(t, a + .1, a + (free ? (tall ? 1.4 : 1.8) : 1.6), .25), line: free ? "rgba(241,204,116,.7)" : "rgba(255,176,138,.8)" });
  });
  // the list
  const [lx, ly, lw, lh] = tall ? [64, 566, 592, 206] : [330, 402, 484, 252]; panel(c, lx, ly, lw, lh, { r: 22, fill: "rgba(14,31,62,.96)" }); write(c, "What went online", lx + 26, ly + 42, { size: 25, weight: 600 });
  CALLS.slice(0, 3).forEach(([a, , clock, address], i) => { const k = soft(part(t, a + .8, a + 1.3)), y = ly + (tall ? 88 : 98) + i * (tall ? 42 : 52); glow(c, lx + 34, y - 8, 14, GOLD, k); write(c, clock, lx + 54, y, { size: 24, color: INK3, a: k }); write(c, address, lx + 132, y, { size: 24, a: k }); });
  // the switch
  const [sx, sy] = tall ? [92, 806] : [84, 560]; panel(c, sx, sy, 84, 46, { r: 23, fill: shut > .5 ? GOLD : "rgba(38,62,104,.95)", line: shut > .5 ? GOLD : "rgba(156,200,255,.5)", shine: shut }); c.save(); c.fillStyle = shut > .5 ? "#1b1403" : INK; c.beginPath(); c.arc(sx + 23 + 38 * shut, sy + 23, 16, 0, TAU); c.fill(); c.restore();
  if (tall) write(c, "Stay offline", sx + 104, sy + 32, { size: 26, weight: 600, color: shut > .5 ? "#ffe3a0" : INK }); else write(c, "Stay offline", sx, sy - 22, { size: 26, weight: 600, color: shut > .5 ? "#ffe3a0" : INK });
  const say = shut > .5 ? "Refused at the door" : "Written down, then sent", sa = shut > .5 ? soft(part(t, 9.4, 9.9)) : during(t, 1.6, 7.3);
  const tone = { size: 25, weight: 500, color: shut > .5 ? "#ffe3a0" : LIGHT, a: sa };
  if (tall) write(c, say, 470, 446, { ...tone, width: 190 }); else write(c, say, gx - 40, 350, { ...tone, align: "right" });
  const press = t - 7.2; if (press > -1.2) { const k = settle(part(press, -1.1, -.1)), to = [sx + 50, sy + 28]; cursor(c, mix(to[0] + 170, to[0], k), mix(to[1] + (tall ? 40 : 110), to[1], k), part(press, 0, .6), during(t, 6, 8.6)); }
}

// ---------------------------------------------------------------- 6. team

const HELPERS = [["Clio", "How loud are they?", LIGHT], ["Urania", "How much air do they move?", "#c9b6ff"], ["Thalia", "What do they cost to run?", "#9af0d0"]];
function page(c, x, y, s, color, a) { c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); c.scale(s, s); round(c, -15, -20, 30, 40, 4); c.fillStyle = "#12305f"; c.strokeStyle = color; c.lineWidth = 2; c.fill(); c.stroke(); for (let i = 0; i < 3; i++) line(c, [[-8, -9 + i * 9], [i === 2 ? 2 : 8, -9 + i * 9]], { color, width: 2 }); c.restore(); }
function team(g) {
  const { c, t, tall, W, art } = g;
  const rows = tall ? [[96, 128], [96, 262], [96, 396]] : [[104, 150], [104, 352], [104, 554]], mind = tall ? [130, 634] : [630, 296], judge = tall ? [130, 800] : [630, 548], sheet = tall ? [262, 484, 424, 396] : [776, 62, 380, 626];
  const writes = [4.4, 6.5, 8.6], hold = 1.9;
  HELPERS.forEach(([name, ask, color], i) => {
    const [x, y] = rows[i], busy = during(t, writes[i] - .2, writes[i] + hold), reading = during(t, .6, writes[i]);
    star(c, x, y, 24 + 10 * busy, color, .7 + .3 * Math.max(busy, reading)); write(c, name, x + 58, y - 8, { size: 29, font: SERIF, weight: 500, color: busy > .4 ? "#fff" : INK }); write(c, ask, x + 58, y + 28, { size: 23, color: INK3 });
    for (let n = 0; n < 4; n++) {
      const start = .7 + n * .75 + i * .28, k = settle(part(t, start, start + 1)), to = [x + 74 + n * 46, y + (tall ? 0 : 82)], from = tall ? [760, y - 60 + n * 30] : [430 + n * 30, -40 + i * 330];
      if (tall) { const end = [508 + n * 48, y + 2]; page(c, mix(from[0], end[0], k), mix(from[1], end[1], k), 1, color, part(t, start, start + .3)); }
      else page(c, mix(from[0], to[0], k), mix(from[1], to[1], k), 1, color, part(t, start, start + .3));
    }
    const path = tall ? bend([x, y + 40], [mind[0], mind[1] - 60], [34, (y + mind[1]) / 2]) : bend([x + 270, y + 20], [mind[0] - 70, mind[1]], [500, y]);
    route(c, path, { color, a: .16 + .5 * busy, dash: [2, 11], shift: -t * 30 }); for (let n = 0; n < 3; n++) comet(c, path, glide(part(t, writes[i] + n * .4, writes[i] + 1 + n * .4)), { color, r: 26 });
  });
  const thinking = Math.max(...writes.map(a => during(t, a + .3, a + hold))), checking = during(t, 11, 15.2);
  orb(c, art, mind[0], mind[1], tall ? 56 : 66, t, Math.max(thinking, .15)); write(c, "One mind, in turn", mind[0], mind[1] + (tall ? 92 : 112), { size: 22, align: "center", color: INK2 });
  star(c, judge[0], judge[1], 24 + 12 * checking, GOLD, .45 + .55 * checking); write(c, "Themis checks", judge[0], judge[1] + 68, { size: 23, weight: checking > .4 ? 600 : 400, align: "center", color: checking > .4 ? "#ffe3a0" : INK3 });
  const [x, y, w, h] = sheet; panel(c, x, y, w, h, { r: 20, fill: "rgba(232,241,252,.96)", line: "#fff", shine: .7 * soft(part(t, 15.2, 16)) }); write(c, "Quiet fans", x + 28, y + 46, { size: tall ? 28 : 30, font: SERIF, weight: 600, color: "#0d1c38" });
  const high = (h - 74) / 3; HELPERS.forEach(([, , color], i) => {
    const y0 = y + 74 + i * high, rows = tall ? 3 : 5, gap = tall ? 21 : 26, first = tall ? 44 : 46, tone = ["#2b7fc4", "#7a5fd0", "#1f9a72"][i]; write(c, HELPERS[i][1], x + 28, y0 + 22, { size: tall ? 20 : 21, weight: 600, color: tone, a: .3 * soft(part(t, .3, .9)) + .7 * soft(part(t, writes[i] + .1, writes[i] + .5)) });
    for (let n = 0; n < rows; n++) {
      const start = writes[i] + .6 + n * (tall ? .4 : .25), full = (w - 90) * [1, .92, .97, .88, .6][n], row = y0 + first + n * gap;
      line(c, [[x + 30, row], [x + 30 + full, row]], { color: "#cbd8ea", width: 7, a: .6 * soft(part(t, .3, .9)) });
      const again = i === 1 && n === 1, wrong = again ? during(t, 12, 13.9, .3) : 0, fixed = again ? part(t, 13.5, 14.2) : 0;
      const k = again && t > 13.4 ? soft(fixed) : soft(part(t, start, start + .45)); if (k <= 0) continue;
      line(c, [[x + 30, row], [x + 30 + full * k, row]], { color: wrong > .4 && t < 13.4 ? "#e0723a" : "#8ea3c2", width: 7 });
      write(c, `[${i * 2 + n / 2 % 2 + 1}]`, x + w - 28, row + 6, { size: 17, weight: 600, align: "right", color: tone, a: n % 2 === 0 ? soft(part(t, 14.4 + i * .2, 14.9 + i * .2)) : 0 });
    }
  });
  if (t > 11.1 && t < 12.6) { const k = part(t, 11.1, 12.5), scan = y + 74 + (h - 90) * k; c.save(); const gg = c.createLinearGradient(0, scan - 46, 0, scan); gg.addColorStop(0, rgba("#e3a82e", 0)); gg.addColorStop(1, rgba("#e3a82e", .5)); c.fillStyle = gg; c.fillRect(x + 2, scan - 46, w - 4, 46); c.restore(); line(c, [[judge[0] + 24, judge[1]], [x, scan]], { color: GOLD, width: 2, a: .7 }); }
  const bad = [x + 10, y + 74 + high + (tall ? 65 : 72)], back = bend(bad, tall ? [rows[1][0] + 20, rows[1][1] + 30] : [rows[1][0] + 290, rows[1][1] + 30], tall ? [250, 420] : [560, 470]); comet(c, back, glide(part(t, 12.5, 13.2)), { color: "#ff9d6b", r: 32 }); comet(c, k => back(1 - k), glide(part(t, 13.2, 13.8)), { color: "#c9b6ff", r: 32 });
  const say = [[.6, 4.3, "Three helpers read side by side"], [4.4, 10.7, "They write in turn, with one mind"], [11, 14.2, "One sentence has no support, so it goes back"], [14.4, 17.6, "Finished, with its sources"]];
  if (tall) say.forEach(([a, b, s]) => write(c, s, 360, 54, { size: 25, weight: 500, align: "center", color: "#f6dc9c", a: during(t, a, b) })); else say.forEach(([a, b, s]) => write(c, s, 60, 58, { size: 25, weight: 500, color: "#f6dc9c", a: during(t, a, b) }));
}

// ---------------------------------------------------------------- 7. proof

const TRIALS = [
  { name: "Change 1", from: [9, 5], to: [12, 8], good: true, say: "Both scores rose. The change stays." },
  { name: "Change 2", from: [9, 5], to: [11, 3], good: false, say: "Better in practice, worse where it counts. It is undone." },
];
const TRIAL = 7;
function proof(g) {
  const { c, t, tall, W } = g, n = Math.min(1, Math.floor(t / TRIAL)), into = t - n * TRIAL, trial = TRIALS[n], a = during(into, 0, TRIAL, .5);
  const bars = tall ? [[70, 330, 580], [70, 500, 580]] : [[380, 200, 700], [380, 362, 700]], begin = tall ? [360, 104] : [160, 252];
  const rise = glide(part(into, 2, 3.4)), undo = trial.good ? 0 : glide(part(into, 4.9, 5.9));
  star(c, begin[0], begin[1], 34 + 6 * Math.sin(t * 2), GOLD, a); write(c, trial.name, begin[0], begin[1] + 90, { size: 30, font: SERIF, weight: 500, align: "center", a });
  bars.forEach(([x, y, w], i) => {
    const top = i ? 8 : 12, value = mix(mix(trial.from[i], trial.to[i], rise), trial.from[i], undo), fell = trial.to[i] < trial.from[i] && rise > .3 && undo < .6, color = fell ? "#ff9d6b" : i ? GOLD : LIGHT;
    const path = tall ? straight([begin[0], begin[1] + 140], [x + w / 2, y - 20]) : bend([begin[0] + 50, begin[1]], [x - 16, y + 22], [270, y + 22]); route(c, path, { color: GOLD, a: .2 * a, dash: [2, 11], shift: -t * 20 }); comet(c, path, glide(part(into, .9, 2)), { r: 32 });
    write(c, i ? "Questions held back" : "Practice questions", x, y - 22, { size: 26, weight: 500, color: INK2, a });
    panel(c, x, y, w, 46, { r: 23, fill: "rgba(24,44,84,.9)", a });
    const cell = (w - 12) / top; for (let k = 0; k < top; k++) { const on = clamp(value - k); if (on <= .02) continue; c.save(); c.globalAlpha *= a * on; round(c, x + 8 + k * cell, y + 8, cell - 6, 30, 12); c.fillStyle = color; c.shadowColor = color; c.shadowBlur = 14; c.fill(); c.restore(); }
    line(c, [[x + 6 + trial.from[i] * cell, y - 8], [x + 6 + trial.from[i] * cell, y + 54]], { color: "#fff", width: 2.5, a: .75 * a, dash: [5, 6] });
    write(c, `${Math.round(value)} of ${top}`, x + w, y - 22, { size: 28, weight: 600, align: "right", color: fell ? "#ffb08a" : INK, a });
  });
  const show = soft(part(into, 3.7, 4.3)) * a, y = tall ? 660 : 506, w = tall ? 640 : 700, x = tall ? 40 : 380;
  panel(c, x, y, w, tall ? 170 : 108, { r: 26, line: trial.good ? GOLD : "rgba(255,157,107,.8)", a: show, shine: trial.good ? show : 0 });
  write(c, trial.good ? "Kept" : "Undone", x + 34, y + (tall ? 56 : 64), { size: 33, font: SERIF, weight: 600, color: trial.good ? GOLD : "#ffb08a", a: show });
  if (tall) write(c, trial.say, x + 34, y + 100, { size: 26, color: INK, width: w - 68, a: show }); else write(c, trial.say, x + 210, y + (trial.good ? 62 : 48), { size: 25, width: w - 240, a: show });
  if (n === 1) write(c, "An example", tall ? 360 : 160, begin[1] + 126, { size: 23, align: "center", color: INK3, a });
  else write(c, "A real cycle", tall ? 360 : 160, begin[1] + 126, { size: 23, align: "center", color: INK3, a });
}

// ---------------------------------------------------------------- 8. world
// A real moment: 23 December 2026, 03:37 UTC. The marks are the 96 earthquakes
// of magnitude 4.5 and up in the week before (USGS): longitude, latitude,
// magnitude. Weather is from the airports' own reports (NOAA). Ground by day
// and night: NASA Blue Marble and Black Marble. Clouds: NOAA, 22 December.

const QUAKES = [[149,-7,4.5],[165,56,4.5],[-74,-39,4.5],[94,32,4.5],[142,39,4.5],[148,-7,4.5],[-67,-23,4.5],[48,32,4.5],[166,-12,4.5],[-179,-29,4.5],[71,36,4.5],[152,-6,4.5],[-92,14,4.5],[-93,14,4.5],[122,0,4.5],[-67,-24,4.5],[89,27,4.5],[-68,-23,4.5],[127,-6,4.5],[140,28,4.5],[39,38,4.5],[155,-8,4.5],[68,-1,4.6],[130,-5,4.6],[113,-9,4.6],[141,36,4.6],[57,28,4.6],[130,-5,4.6],[27,36,4.6],[96,17,4.6],[105,-7,4.6],[-180,-24,4.6],[164,60,4.6],[150,-6,4.6],[-79,4,4.7],[-173,-19,4.7],[146,-5,4.7],[-16,-44,4.7],[59,-31,4.7],[168,-18,4.7],[155,49,4.7],[-178,-16,4.7],[-4,37,4.8],[-92,0,4.8],[-77,20,4.8],[177,-21,4.8],[161,-10,4.8],[-26,-59,4.8],[120,-8,4.8],[-161,54,4.8],[155,48,4.8],[-74,-39,4.9],[160,52,4.9],[34,-11,4.9],[-175,-18,4.9],[126,1,4.9],[-100,-36,4.9],[-87,12,4.9],[58,-31,4.9],[-178,-18,4.9],[69,35,4.9],[148,-3,4.9],[166,-12,4.9],[164,59,4.9],[164,60,4.9],[127,9,4.9],[104,-6,5],[-66,-28,5],[-26,1,5],[-93,15,5],[26,-53,5],[154,48,5],[-30,40,5],[141,29,5.1],[-67,-23,5.1],[120,-8,5.1],[-172,-17,5.2],[-173,-18,5.2],[164,59,5.2],[164,59,5.2],[-101,-36,5.2],[44,39,5.3],[-92,14,5.3],[-18,65,5.4],[-28,46,5.4],[-94,15,5.4],[-175,52,5.5],[-92,14,5.5],[-27,1,5.5],[146,17,5.6],[130,-5,5.7],[178,52,5.7],[-23,-61,5.8],[44,39,5.8],[121,-9,5.9],[148,44,7.1]];
const SUN = [125.6, -23.4];

const GLOBE = `#version 300 es
precision highp float; uniform sampler2D day, night, sky; uniform vec2 size, middle, look, sun; uniform float radius, seer, time; out vec4 paint;
const float PI = 3.14159265;
vec4 at(sampler2D map, vec2 uv, vec2 dx, vec2 dy) { return textureGrad(map, uv, dx, dy); }
void main() {
  vec2 p = (gl_FragCoord.xy - middle) / radius; float r = length(p);
  float cosy = cos(look.y), siny = sin(look.y);
  vec3 s = vec3(cos(sun.y) * sin(sun.x - look.x), sin(sun.y) * cosy - cos(sun.y) * siny * cos(sun.x - look.x), sin(sun.y) * siny + cos(sun.y) * cosy * cos(sun.x - look.x));
  vec2 q = r > .9995 ? p / r * .9995 : p; vec3 n = vec3(q, sqrt(max(0., 1. - dot(q, q))));
  float lat = asin(clamp(n.y * cosy + n.z * siny, -1., 1.)), lon = look.x + atan(n.x, n.z * cosy - n.y * siny);
  vec2 uv = vec2(lon / (2. * PI) + .5, .5 - lat / PI), dx = dFdx(uv), dy = dFdy(uv); dx.x = fract(dx.x + .5) - .5; dy.x = fract(dy.x + .5) - .5;
  vec3 ground = at(day, uv, dx, dy).rgb, lights = at(night, uv, dx, dy).rgb; vec2 air = at(sky, uv, dx, dy).rg;
  float up = dot(n, s), lit = smoothstep(-.12, .2, up), cloud = smoothstep(.12, .8, air.r);
  vec3 sunny = pow(ground, vec3(.88)) * (.42 + 1.2 * max(up, 0.)); sunny += vec3(1., .92, .78) * pow(max(dot(reflect(-s, n), vec3(0., 0., 1.)), 0.), 26.) * .4 * air.g * (1. - cloud);
  sunny = mix(sunny, vec3(.96, .98, 1.) * (.34 + .8 * max(up, 0.)), cloud * .9);
  float town = smoothstep(.03, .26, lights.r - .6 * lights.b); vec3 dark = lights * 1.25 + vec3(1., .76, .42) * town * 1.7; dark = mix(dark, vec3(.03, .06, .12), cloud * .65);
  vec3 c = mix(dark, sunny, lit); float rim = pow(1. - n.z, 2.6); c += mix(vec3(.05, .12, .3), vec3(.3, .62, 1.), smoothstep(-.3, .5, up)) * rim * .95;
  float inside = 1. - smoothstep(1. - 1.5 / radius, 1., r), halo = exp(-(max(r, 1.) - 1.) * 18.) * (.2 + .46 * smoothstep(-.6, .6, dot(normalize(vec3(p, .02)), s)));
  vec4 full = vec4(c * inside + vec3(.3, .62, 1.) * halo * (1. - inside), max(inside, halo * (1. - inside)));
  float wipe = smoothstep(-.04, .04, seer * 3.2 - 1.6 - p.x);
  float g = pow(clamp(dot(c, vec3(.35, .5, .15)) * 1.5 + town * (1. - lit) * .5, 0., 1.), .72), grain = fract(sin(dot(floor(gl_FragCoord.xy / 2.) + floor(time * 14.), vec2(12.9898, 78.233))) * 43758.5453);
  vec3 seen = vec3(.1, 1., .34) * (g * .95 + .05) * (.86 + .14 * sin(gl_FragCoord.y * 1.6)) + vec3(.02, .16, .06) * (grain - .35); seen += vec3(.35, 1., .5) * exp(-abs(seer * 3.2 - 1.6 - p.x) * 26.) * step(.001, seer) * step(seer, .999);
  paint = mix(full, vec4(seen * inside + vec3(.1, .9, .3) * halo * .55 * (1. - inside), max(inside, halo * (1. - inside) * .55)), wipe * step(.0001, seer));
}`;
let globe = null;
/** The Earth as a canvas, or null where WebGL 2 or the pictures are missing. */
function earthPicture(maps, side, place) {
  if (!maps || globe === false) return null;
  if (!globe || globe.maps !== maps || globe.gl.isContextLost()) {
    const canvas = globe?.canvas && !globe.gl.isContextLost() ? globe.canvas : document.createElement("canvas"), gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { globe = false; return null; }
    const make = (kind, code) => { const part = gl.createShader(kind); gl.shaderSource(part, code); gl.compileShader(part); return part; }, program = gl.createProgram();
    gl.attachShader(program, make(gl.VERTEX_SHADER, "#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }")); gl.attachShader(program, make(gl.FRAGMENT_SHADER, GLOBE)); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { globe = false; return null; }
    gl.useProgram(program); gl.bindVertexArray(gl.createVertexArray());
    ["day", "night", "sky"].forEach((name, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, maps[name]); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.uniform1i(gl.getUniformLocation(program, name), i);
    });
    globe = { maps, canvas, gl, at: name => gl.getUniformLocation(program, name) };
  }
  const { canvas, gl, at } = globe, rad = Math.PI / 180, [w, h] = side; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h); gl.uniform2f(at("size"), w, h); gl.uniform2f(at("middle"), place.x, h - place.y); gl.uniform1f(at("radius"), place.r); gl.uniform2f(at("look"), place.lon * rad, place.lat * rad); gl.uniform2f(at("sun"), SUN[0] * rad, SUN[1] * rad); gl.uniform1f(at("seer"), place.seer); gl.uniform1f(at("time"), place.t);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); return canvas;
}
const SIGHTS = [
  [.7, 2.5, -73.8, 40.6, "New York, 5 °C", "Airport report, NOAA", 1],
  [2.6, 4.2, -157.9, 21.3, "Honolulu, 26 °C", "Airport report, NOAA", 1],
  [4.3, 6.6, 147.6, 44, "Magnitude 7.1", "East of Hokkaido, USGS", -1],
];
function world(g) {
  const { c, t, tall, W, H, maps, rough } = g, fly = glide(part(t, 7, 8.8)) * (1 - glide(part(t, 12.6, 14.4))), seer = part(t, 11.9, 12.9);
  const lon0 = mix(-62, -212, soft(part(t, -.6, 6.8))), rest = [mix(lon0, -220.3, soft(part(t, 6.4, 8.4))), mix(24, 35.7, soft(part(t, 6.4, 8.4)))];
  const lon = rest[0] - 34 * soft(part(t, 12.4, 18.6)), lat = mix(rest[1], 20, soft(part(t, 12.4, 17)));
  const small = tall ? [360, 352, 296] : [600, 375, 318], big = tall ? [360, 352, 700] : [800, 375, 800], [x, y, R] = small.map((v, i) => mix(v, big[i], fly));
  const scale = c.getTransform().a * rough, picture = earthPicture(maps, [Math.round(W * scale), Math.round((tall ? 700 : H) * scale)], { x: x * scale, y: y * scale, r: R * scale, lon, lat, seer, t });
  c.save(); if (tall) { c.beginPath(); c.rect(0, 0, W, 700); c.clip(); }
  if (picture) c.drawImage(picture, 0, 0, W, tall ? 700 : H); else { const f = c.createRadialGradient(x - R * .3, y - R * .3, 0, x, y, R); f.addColorStop(0, "#3f8fe0"); f.addColorStop(1, "#071a3c"); c.fillStyle = f; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); }
  const rad = Math.PI / 180, spot = (a, b) => { const d = (a - lon) * rad, u = b * rad, v = lat * rad; return [x + R * Math.cos(u) * Math.sin(d), y - R * (Math.cos(v) * Math.sin(u) - Math.sin(v) * Math.cos(u) * Math.cos(d)), Math.sin(v) * Math.sin(u) + Math.cos(v) * Math.cos(u) * Math.cos(d)]; };
  QUAKES.forEach(([a, b, mag], i) => { const [px, py, near] = spot(a, b); if (near < .04) return; const size = (9 + 15 * (mag - 4.5) / 1.6) * (1 + .5 * fly); glow(c, px, py, size * (1 + .16 * Math.sin(t * 2.4 + i)), mag >= 5.5 ? "#ff9348" : GOLD, .95 * clamp(near * 5)); });
  c.restore();
  if (tall) { const f = c.createLinearGradient(0, 600, 0, 720); f.addColorStop(0, "rgba(6,14,32,0)"); f.addColorStop(1, "rgba(6,14,32,.96)"); c.fillStyle = f; c.fillRect(0, 600, W, 300); }
  for (const [from, to, a, b, head, under, side] of SIGHTS) {
    const show = during(t, from, to, .35); if (show <= 0) continue; const [px, py, near] = spot(a, b), k = show * clamp(near * 6);
    const post = tall ? [360, 726] : [side > 0 ? 946 : 254, clamp(py - 20, 150, 600)], align = tall ? "center" : side > 0 ? "left" : "right";
    line(c, [[px, py], tall ? [360, 706] : [post[0] - side * 14, post[1] - 8]], { color: "#cfe8ff", width: 1.6, a: .8 * k }); star(c, px, py, 17, LIGHT, k);
    write(c, head, post[0], tall ? 760 : post[1], { size: 29, weight: 600, align, a: show }); write(c, under, post[0], (tall ? 760 : post[1]) + 36, { size: 22, align, color: INK2, a: show });
  }
  const card = during(t, 8.5, 12.1, .5), [tx, ty] = spot(139.7, 35.7);
  if (card > 0) {
    star(c, tx, ty, 26, "#ffffff", card); const box = tall ? [40, 596, 640, 270] : [56, 206, 440, 296], [bx, by, bw] = box; panel(c, ...box, { r: 26, a: card, fill: "rgba(10,23,48,.94)", line: "rgba(156,200,255,.45)" });
    write(c, "Tokyo", bx + 30, by + 58, { size: 36, font: SERIF, weight: 500, a: card }); write(c, "Japan, 12:37 there", bx + bw - 30, by + 54, { size: 23, align: "right", color: INK2, a: card });
    const rows = [["9 °C, a few clouds, light wind", "Airport report from 12:00, NOAA"], ["Magnitude 4.6, two days ago", "15 km south of Oarai, USGS"]];
    rows.forEach(([what, where], i) => { const row = by + (tall ? 118 : 128) + i * (tall ? 80 : 92), k = card * soft(part(t, 8.9 + i * .35, 9.4 + i * .35)); glow(c, bx + 40, row - 8, 18, [LIGHT, GOLD][i], k); write(c, what, bx + 62, row, { size: tall ? 27 : 25, weight: 500, a: k }); write(c, where, bx + 62, row + 32, { size: 22, color: INK3, a: k }); });
  }
  const night = during(t, 12.6, 18.4, .5); write(c, "Night vision", tall ? 360 : 60, tall ? 760 : 120, { size: 32, font: SERIF, weight: 500, align: tall ? "center" : "left", color: "#8dffb0", a: night }); write(c, "A way of looking. It measures nothing.", tall ? 360 : 60, tall ? 800 : 160, { size: 23, align: tall ? "center" : "left", color: "#bfeccb", width: tall ? 600 : 250, a: night });
  if (!tall) write(c, "23 December 2026, 03:37 UTC", 1140, 706, { size: 20, align: "right", color: INK3 });
}

// ---------------------------------------------------------------- 9. month
// Real results for "James Webb telescope" on 23 December 2026, asked and ranked
// the way the app does it: 142 public posts, each as source, days ago and the
// attention it got from 0 to 100 (-1 where the source counts none).

const POSTS = [[5,12,27],[2,14,25],[0,14,-1],[2,13,31],[0,11,-1],[0,14,-1],[2,6,81],[2,5,36],[1,2,33],[0,4,-1],[1,12,33],[1,3,18],[1,20,17],[1,14,26],[0,2,-1],[0,2,-1],[0,2,-1],[0,2,-1],[0,2,-1],[0,2,-1],[0,2,-1],[0,2,-1],[0,3,-1],[2,14,53],[2,14,28],[2,14,24],[0,7,-1],[2,2,12],[0,2,-1],[2,12,25],[0,13,-1],[0,12,-1],[0,13,-1],[0,13,-1],[0,13,-1],[0,14,-1],[0,14,-1],[0,14,-1],[2,2,8],[1,6,32],[1,22,35],[1,29,10],[1,7,33],[1,2,26],[1,12,35],[1,15,25],[1,21,29],[1,8,10],[0,3,-1],[4,6,-1],[0,5,-1],[0,5,-1],[0,5,-1],[0,5,-1],[1,8,29],[0,6,-1],[1,6,25],[1,8,20],[1,16,27],[2,13,33],[4,11,-1],[2,17,15],[3,7,-1],[1,3,16],[1,21,22],[1,26,21],[1,21,12],[1,13,10],[1,8,22],[1,29,17],[2,19,15],[0,20,-1],[0,26,-1],[1,5,16],[1,9,21],[1,29,12],[0,12,-1],[0,14,-1],[0,14,-1],[0,15,-1],[4,18,-1],[1,17,23],[1,27,16],[1,18,22],[1,14,16],[1,10,10],[1,23,26],[1,12,10],[1,28,20],[1,21,25],[1,24,26],[1,29,22],[2,18,18],[1,13,12],[1,19,18],[1,27,26],[1,14,12],[2,26,8],[1,6,-1],[1,16,-1],[3,8,-1],[1,22,21],[1,23,20],[3,10,-1],[3,13,-1],[3,21,-1],[3,14,-1],[3,14,-1],[2,20,8],[2,20,8],[3,25,8],[2,25,8],[2,26,8],[2,22,-1],[2,29,8],[1,25,-1],[1,26,-1],[3,27,-1],[0,1,-1],[0,1,-1],[3,28,-1],[0,2,-1],[0,2,-1],[0,2,-1],[0,2,-1],[0,2,-1],[0,5,-1],[0,5,-1],[0,5,-1],[0,6,-1],[4,9,-1],[0,10,-1],[0,10,-1],[0,10,-1],[3,7,15],[0,13,-1],[0,14,-1],[0,15,-1],[0,15,-1],[0,26,-1],[1,8,-1],[2,28,12]];
const PLACES = [["Google News", "#dce8f0"], ["Dailymotion", "#c5e86b"], ["Lemmy", "#7ff0b2"], ["GitHub", "#62e5ff"], ["Podcasts", "#ffb3c7"], ["Hacker News", "#ff9d5c"]];
const STOPS = [
  [5.2, 2, 0, "A cosmic pair of eyes", "The telescope’s photo of the month", "Google News, 21 December"],
  [8.6, 6, 2, "A dying star sheds its layers", "222 points and 19 comments", "Lemmy, 17 December"],
  [12, 12, 5, "Moons of another solar system?", "Some headlines say found, others say maybe", "Hacker News, Lemmy, Google News"],
];
const HOLD = 3.4, DEEP = 150;
const posts = (() => { const roll = dice(31); return POSTS.map(([from, age, heat]) => { const turn = -Math.PI / 2 + (from + .12 + .76 * roll()) * TAU / 6, far = 250 + 210 * roll(); return { from, age, heat, x: far * Math.cos(turn), y: far * Math.sin(turn) * .82, z: age * DEEP + (roll() - .5) * 60 }; }); })();
const perDay = Array.from({ length: 30 }, (_, age) => POSTS.filter(post => post[1] === age).length);
const heroes = STOPS.map(([, age, from]) => posts.filter(post => post.age === age && post.from === from).sort((a, b) => b.heat - a.heat)[0]);
const dayName = age => { const d = new Date(Date.UTC(2026, 11, 23 - age)); return `${d.getUTCDate()} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][d.getUTCMonth()]}`; };
function month(g) {
  const { c, t, tall, W, H } = g, far = tall ? -985 : -940, eye = { x: 26 * Math.sin(t * .5), y: 18 * Math.cos(t * .4), z: far + 40 * Math.sin(t * .3) };
  STOPS.forEach(([from], i) => { const k = glide(part(t, from - 1.1, from + .5)), hero = heroes[i]; eye.x = mix(eye.x, hero.x * .84, k); eye.y = mix(eye.y, hero.y * .84, k); eye.z = mix(eye.z, hero.z - 380, k); });
  const home = glide(part(t, STOPS[2][0] + HOLD - .6, STOPS[2][0] + HOLD + 1)); eye.x *= 1 - home; eye.y *= 1 - home; eye.z = mix(eye.z, far, home);
  const mx = tall ? 360 : 700, my = tall ? 296 : 300, lens = tall ? 620 : 700, see = (x, y, z) => { const d = z - eye.z; return d < 40 ? null : [mx + (x - eye.x) * lens / d, my + (y - eye.y) * lens / d, lens / d, d]; };
  const now = STOPS.findIndex(([from]) => t >= from - .5 && t < from + HOLD - .7), today = now >= 0 ? STOPS[now][1] : -1;
  for (let age = 29; age >= 0; age--) {
    const mid = see(0, 0, age * DEEP); if (!mid) continue; const [x, y, s, d] = mid, week = age % 7 === 0, clear = clamp((d - 60) / 300) * clamp(1.25 - d / 5600), gold = age === 0 || age === today;
    c.save(); c.globalAlpha *= clear * (gold ? .95 : week ? .5 : .1 + .025 * Math.min(10, perDay[age])); c.strokeStyle = gold ? GOLD : LIGHT; c.lineWidth = gold ? 2.6 : week ? 1.7 : 1.1; c.beginPath(); c.ellipse(x, y, 520 * s, 430 * s, 0, 0, TAU); c.stroke(); c.restore();
    if ((week || age === today) && s > .2 && s < 1.1) write(c, age ? dayName(age) : "Today", x, y + 430 * s + 26 * Math.min(1, s * 1.5) + 4, { size: Math.max(20, Math.min(26, 40 * s)), align: "center", color: gold ? "#ffe3a0" : INK2, a: clear * clamp((s - .2) * 9) });
  }
  [...posts].sort((a, b) => b.z - a.z).forEach(post => {
    const at = see(post.x, post.y, post.z); if (!at) return; const [x, y, s, d] = at, hero = now >= 0 && heroes[now] === post, born = soft(part(t, .3 + post.age * .055, .9 + post.age * .055)); const size = (30 + .75 * Math.max(16, post.heat)) * s * 1.35, a = born * clamp((d - 60) / 460) * clamp(1.3 - d / 5200) * (hero ? 1 : now >= 0 ? .6 : .9) * (hero || post.from ? 1 : .72);
    if (hero) star(c, x, y, clamp(size * .8, 28, 52), PLACES[post.from][1], a); else glow(c, x, y, Math.min(76, Math.max(5, size)), PLACES[post.from][1], a);
  });
  if (!tall) { const f = c.createLinearGradient(0, 0, 400, 0); f.addColorStop(0, "rgba(6,14,32,.94)"); f.addColorStop(.68, "rgba(6,14,32,.86)"); f.addColorStop(1, "rgba(6,14,32,0)"); c.fillStyle = f; c.fillRect(0, 0, 400, H); }
  else { const f = c.createLinearGradient(0, 590, 0, 680); f.addColorStop(0, "rgba(6,14,32,0)"); f.addColorStop(1, "rgba(6,14,32,.94)"); c.fillStyle = f; c.fillRect(0, 590, W, H); }
  // how much was found on each day
  const left = tall ? 40 : 330, wide = tall ? 640 : 420, base = tall ? 868 : 712, each = wide / 30; perDay.forEach((n, age) => { const h = 6 + n * (tall ? 2.6 : 2.1), x = left + (29 - age) * each; round(c, x, base - h, each - 5, h, 3); c.fillStyle = age === today ? GOLD : rgba(LIGHT, .42); c.fill(); });
  const start = during(t, .4, 4.5, .5) + during(t, 16.4, 18.4, .5);
  if (tall) { write(c, "James Webb telescope", 360, 672, { size: 34, font: SERIF, weight: 500, align: "center", a: start }); write(c, "142 public posts in 30 days", 360, 716, { size: 26, align: "center", color: INK2, a: start }); write(c, "Each star is one post. The gold ring is today.", 360, 758, { size: 23, align: "center", color: INK3, a: start }); }
  else { write(c, "James Webb telescope", 50, 84, { size: 34, font: SERIF, weight: 500, a: 1 }); write(c, "142 public posts in 30 days", 50, 122, { size: 24, color: INK2 }); PLACES.forEach(([name, color], i) => { const y = 196 + i * 42; glow(c, 62, y - 8, 17, color, 1); write(c, name, 86, y, { size: 23, color: INK2 }); write(c, String(POSTS.filter(post => post[0] === i).length), 270, y, { size: 23, weight: 600, align: "right" }); }); write(c, "Each star is one post. The gold ring is today.", 50, 486, { size: 23, color: INK3, width: 240 }); }
  STOPS.forEach(([from, , , head, detail, where]) => {
    const a = during(t, from, from + HOLD - .5, .4); if (a <= 0) return; const [x, y, w, h] = tall ? [40, 622, 640, 172] : [772, 430, 396, 226]; panel(c, x, y, w, h, { r: 24, a, fill: "rgba(10,23,48,.94)", line: "rgba(241,204,116,.6)" });
    const tallHead = write(c, head, x + 28, y + 52, { size: tall ? 29 : 28, weight: 600, width: w - 56, a, lead: 1.2 }); write(c, detail, x + 28, y + 56 + tallHead, { size: 23, color: INK2, width: w - 56, a, lead: 1.25 }); write(c, where, x + 28, y + h - 24, { size: tall ? 21 : 20, color: GOLD, a });
  });
}

// ---------------------------------------------------------------- the list

/** seconds: one loop. still: the moment for a still picture. go: buttons that jump to a scene. */
export const FILMS = Object.freeze({
  words: { draw: words, seconds: 10.5, still: 2.35 },
  question: { draw: question, seconds: STEP * 6 + .8, still: STEP * 3 + 1.2 },
  memory: { draw: memory, seconds: ASK * 3, still: 3.9, go: [["Sister’s trip", 0], ["Headaches", ASK], ["After the wedding", ASK * 2]] },
  yes: { draw: yes, seconds: 17.4, still: 3.55, go: [["Allow", 3.3], ["Undo", 8.2], ["Don’t allow", 12.9]] },
  door: { draw: door, seconds: 13, still: 6, go: [["Online", 0], ["Stay offline", 6.9]] },
  team: { draw: team, seconds: 18, still: 12.3 },
  world: { draw: world, seconds: 19, still: 5.4, earth: true, go: [["Turn the Earth", 0], ["Fly to Tokyo", 6.9], ["Night vision", 11.8]] },
  month: { draw: month, seconds: 18.4, still: 9.9, go: [["Whole month", 0], ["Talk me through it", 4.2]] },
  proof: { draw: proof, seconds: TRIAL * 2, still: 4.6, go: [["A change that helps", 0], ["One that only looks good", TRIAL]] },
});
export const SHAPES = Object.freeze({ wide: [1200, 750], tall: [720, 900] });

/** Draws one moment of a film on a 2D context that is `width` pixels wide. */
export function drawFilm(context, name, seconds, { tall = false, width = context.canvas.width, art = null, maps = null, rough = 1 } = {}) {
  const film = FILMS[name], [W, H] = SHAPES[tall ? "tall" : "wide"], t = ((seconds % film.seconds) + film.seconds) % film.seconds;
  context.save(); context.setTransform(width / W, 0, 0, width / W, 0, 0); context.clearRect(0, 0, W, H); sky(context, W, H, seconds);
  context.globalAlpha = soft(part(t, 0, .5)) * (1 - soft(part(t, film.seconds - .5, film.seconds)));
  film.draw({ c: context, t, tall, W, H, art, maps, rough }); context.restore();
}

const PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 5.5h3.6v13H7zM13.4 5.5H17v13h-3.6z" fill="currentColor"/></svg>';

/** Turns every figure[data-film] under `root` into a live figure. */
export async function mountFilms(root = document, { orb: address = "", earth = "" } = {}) {
  const figures = [...root.querySelectorAll("[data-film]")].filter(node => FILMS[node.dataset.film]); if (!figures.length) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const picture = src => new Promise(done => { const image = new Image(); image.onload = () => done(image); image.onerror = () => done(null); image.src = src; });
  const art = address ? await picture(address) : null; let maps = null, asked = false;
  /** The Earth's pictures are large, so they come when their figure is near. */
  const loadEarth = async tall => { if (asked || !earth) return; asked = true; const small = tall ? "-small" : "", [day, night, sky] = await Promise.all([picture(`${earth}day${small}.webp`), picture(`${earth}night${small}.webp`), picture(`${earth}sky-small.webp`)]); if (day && night && sky) maps = { day, night, sky }; };
  await Promise.all([`500 24px ${SANS}`, `600 24px ${SANS}`, `400 24px ${SANS}`, `500 30px ${SERIF}`, `600 30px ${SERIF}`].map(font => document.fonts.load(font).catch(() => null)));
  for (const figure of figures) {
    const name = figure.dataset.film, film = FILMS[name], stage = document.createElement("div"), canvas = document.createElement("canvas"), play = document.createElement("button"), bar = document.createElement("div");
    const context = canvas.getContext?.("2d"), poster = figure.querySelector("img"); if (!context || !context.roundRect || (film.earth && !(earth && document.createElement("canvas").getContext("webgl2")))) continue;
    stage.className = "film-stage"; bar.className = "film-bar"; canvas.style.cssText = "display:block;width:100%"; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", poster?.alt || figure.querySelector("figcaption")?.textContent || name);
    play.type = "button"; play.className = "film-play"; stage.append(canvas); bar.append(play); if (poster) { poster.hidden = true; poster.style.display = "none"; } figure.prepend(stage, bar);
    let at = film.still, running = !still.matches, seen = false, last = 0, frame = 0, tall = false, rough = 1, slow = 0;
    const paint = () => drawFilm(context, name, at, { tall, art, maps, rough });
    const size = () => { const wide = stage.clientWidth; if (!wide) return; tall = wide < 560; const [W, H] = SHAPES[tall ? "tall" : "wide"], sharp = Math.min(2, devicePixelRatio || 1); canvas.style.aspectRatio = `${W} / ${H}`; canvas.width = Math.round(wide * sharp); canvas.height = Math.round(wide * sharp * H / W); paint(); };
    const step = now => { frame = 0; if (!running || !seen) { last = 0; return; } if (last) { at += Math.min(.1, (now - last) / 1000); slow = film.earth && maps && now - last > 50 ? slow + 1 : 0; if (slow > 8 && rough > .3) { rough *= .6; slow = 0; } } last = now; paint(); frame = requestAnimationFrame(step); };
    const start = () => { if (!frame && running && seen) frame = requestAnimationFrame(step); };
    const show = () => { play.innerHTML = running ? PAUSE : PLAY; play.setAttribute("aria-label", running ? "Pause the animation" : "Play the animation"); };
    play.addEventListener("click", () => { running = !running; show(); start(); });
    for (const [label, moment] of film.go || []) { const button = document.createElement("button"); button.type = "button"; button.className = "film-choice"; button.textContent = label; button.addEventListener("click", () => { at = moment + (moment ? 0 : .5); running = true; show(); start(); }); bar.append(button); }
    if (film.earth) { const near = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { near.disconnect(); loadEarth(tall).then(paint); } }, { rootMargin: "900px" }); near.observe(stage); }
    let first = true;
    new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen && first && running) { first = false; at = 0; } start(); }, { threshold: .25 }).observe(stage);
    new ResizeObserver(size).observe(stage); still.addEventListener("change", () => { running = !still.matches; if (!running) { at = film.still; paint(); } show(); start(); }); show(); size();
  }
}
