/**
 * The shapes her stars take on the way down the page. Each maker returns
 * { at, hue }: four numbers a star (place and brightness) and its colour.
 * Every shape has the same number of stars, so any one can become any other.
 */
import { HORSE, curve } from "./chess-pieces.mjs";
import { FOUND, LOUD, PLACES, POSTS, SOURCES, laneOf, orbSize, ringOf } from "./month.mjs";

export const CYAN = [.384, .898, 1], GOLD = [.94, .76, .43], MARBLE = [.863, .91, .941];
function chance(seed) { let n = seed; return () => (n = n * 48271 % 2147483647) / 2147483647; }
function make(count, seed, each) {
  const at = new Float32Array(count * 4), hue = new Float32Array(count * 3), next = chance(seed);
  for (let i = 0; i < count; i++) {
    const [x, y, z, light, color] = each(next, i);
    at.set([x, y, z, light], i * 4); hue.set(color, i * 3);
  }
  return { at, hue };
}
const around = next => { const y = next() * 2 - 1, a = next() * 6.2832, r = Math.sqrt(1 - y * y); return [r * Math.cos(a), y, r * Math.sin(a)]; };

/** Gold and white sparkle that has drifted out of the orb, thinner the further it is. */
export const halo = count => make(count, 17, next => {
  const [x, y, z] = around(next), far = 1.04 + 1.1 * next() ** 3.2, tint = next();
  return [x * far, y * far, z * far * .5, (.10 + .5 * next() ** 5) * (2.2 - far), tint > .42 ? GOLD : tint > .2 ? CYAN : MARBLE];
});

/** Loose in space, before they are anything. */
export const drift = count => make(count, 11, next => {
  const [x, y, z] = around(next), far = .25 + .95 * next() ** .6, tint = next();
  return [x * far * 1.5, y * far, z * far, .26 + .6 * next() ** 3, tint > .8 ? GOLD : tint > .4 ? CYAN : MARBLE];
});

/** Her own stars, as { at, hue } with places in her space. */
export function herself({ home, hue }, { aspect, relief }) {
  const at = new Float32Array(home.length);
  for (let i = 0; i < home.length; i += 4) at.set([(home[i] - .5) * aspect, .5 - home[i + 1], (home[i + 2] - .5) * relief, home[i + 3]], i);
  return { at, hue };
}
/** Earth: stars on the land, golden and thicker where cities shine at night. */
export function earth(count, land, night, width, height) {
  return make(count, 31, next => {
    for (let tries = 0; ; tries++) {
      const [x, y, z] = around(next), u = Math.atan2(x, z) / 6.2832 + .5, v = .5 - Math.asin(y) / Math.PI;
      const i = (Math.min(height - 1, Math.floor(v * height)) * width + Math.min(width - 1, Math.floor(u * width))) * 4;
      const city = Math.max(0, night[i] - 34) / 160;
      if (tries < 40 && (land[i] > 110 || next() > .3 + city * 3)) continue;
      const up = 1.002 + .01 * next() ** 4;
      return [x * up, y * up, z * up, .16 + Math.min(.6, city) * .9, city > .12 ? GOLD : CYAN];
    }
  });
}

/** The planets' real paths; `paths` are lists of points, the widest near 1. */
export const orbits = (count, paths, belt) => make(count, 41, next => {
  const pick = next();
  if (pick < .13) { // the asteroid belt
    const a = next() * 6.2832, r = belt[0] + (belt[1] - belt[0]) * (next() + next()) / 2;
    return [Math.cos(a) * r, (next() - .5) * .02, Math.sin(a) * r, .1 + .25 * next(), GOLD];
  }
  if (pick < .33) { const [x, y, z] = around(next), far = 1.05 + next() * .7; return [x * far, y * far * .5, z * far, .06 + .22 * next() ** 3, MARBLE]; }
  const path = paths[Math.min(paths.length - 1, Math.floor(paths.length * next() ** .62))], k = next() * path.length, i = Math.floor(k), a = path[i], b = path[(i + 1) % path.length], s = k - i, off = (next() - .5) * .004;
  return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s + off, a[2] + (b[2] - a[2]) * s, .12 + .18 * next(), next() > .8 ? GOLD : CYAN];
});

/** How brightly a surface facing this way is lit: one light, and a bright rim. */
const litBy = (x, y, z) => { const l = Math.hypot(x, y, z) || 1, key = Math.max(0, (-.52 * x + .62 * y + .59 * z) / l), rim = (1 - Math.abs(z) / l) ** 2.4; return .12 + .72 * key ** 1.5 + .8 * rim; };

/** A chess knight, from the same outline as the piece on her board, rounded and lit. */
export function knight(count) {
  const line = curve(HORSE, 6), foot = [[.39, 0], [.39, .05], [.34, .075], [.36, .1], [.36, .125], [.29, .15], [.26, .2]];
  /** Is it inside, how far from the edge, and which way the edge lies. */
  function edge(x, y) {
    let hit = false, best = 9, dx = 0, dy = 0;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [a, b] = line[i], [c, d] = line[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) hit = !hit;
      const [u, v] = [c - a, d - b], k = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))), [p, q] = [a + u * k - x, b + v * k - y], far = p * p + q * q;
      if (far < best) { best = far; dx = p; dy = q; }
    }
    return [hit, Math.sqrt(best), dx, dy];
  }
  return make(count, 53, next => {
    const pick = next(); let x, y, z, light, color = CYAN;
    if (pick < .24) {
      const i = Math.floor(next() * (foot.length - 1)), s = next(), [r0, y0] = foot[i], [r1, y1] = foot[i + 1], r = r0 + (r1 - r0) * s, a = next() * 6.2832 * (next() < .75 ? .5 : 1);
      x = Math.cos(a) * r; z = Math.sin(a) * r; y = y0 + (y1 - y0) * s;
      const out = y1 - y0, up = r0 - r1; light = litBy(Math.cos(a) * out, up, Math.sin(a) * out); color = i % 2 ? CYAN : GOLD;
    } else {
      let hit, far, dx, dy; do { x = next() * .7 - .27; y = .2 + next(); [hit, far, dx, dy] = edge(x, y); } while (!hit);
      const muzzle = clamp((x - .12) / .26), top = clamp((y - .92) / .2), low = clamp((.5 - y) / .3), k = 1 - Math.min(1, far / .105), front = next() < .82 ? 1 : -1;
      z = front * (.03 + .13 * Math.sqrt(1 - k * k)) * (1 - muzzle * .42) * (1 - top * .45) * (1 + low * .35);
      light = litBy(dx / (far || 1) * k, dy / (far || 1) * k, front * Math.sqrt(1 - k * k) + .02) * (front > 0 ? 1 : .35);
      // The mane falls in locks along the back of the neck.
      if (dx < 0 && far < .12 && y > .32) { const lock = Math.sin(y * 48 + far * 70 + Math.sin(y * 21) * 1.4); light *= .6 + .8 * Math.max(0, lock); if (lock > .55 && next() < .6) color = GOLD; }
      const eye = Math.hypot(x - .15, (y - .875) * 1.25); if (eye < .03) { light = 1.3; color = GOLD; } else if (eye < .05) light *= .25;
      if (Math.hypot(x - .345, y - .7) < .016) light *= .2;
    }
    return [x * .85, (y - .6) * .85, z * .85, light, color];
  });
}
const clamp = v => Math.max(0, Math.min(1, v));

/** Aegis: a round shield, bowed toward you, built of cells of light, with the Spartan lambda. */
export const shield = count => make(count, 71, next => {
  const pick = next(), bow = (x, y) => .24 * Math.sqrt(Math.max(0, 1 - (x * x + y * y) * 3.3)); let x, y, z, light, color = GOLD;
  if (pick < .22) { // a rounded rim
    const a = next() * 6.2832, b = next() * 6.2832, r = .472 + Math.cos(b) * .026; x = Math.cos(a) * r; y = Math.sin(a) * r; z = bow(x, y) + Math.sin(b) * .026;
    light = litBy(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)) * (Math.sin(b) > -.2 ? 1.1 : .3);
  } else if (pick < .27) { const a = next() * 6.2832, r = .405 + (next() - .5) * .006; x = Math.cos(a) * r; y = Math.sin(a) * r; z = bow(x, y) + .004; light = .7; }
  else if (pick < .55) { // the lambda, raised, bright along its edges
    const s = next(), leg = next() > .5 ? 1 : -1, off = next() < .42 ? Math.sign(next() - .5) * (1 - .12 * next()) : next() * 2 - 1;
    x = leg * Math.max(0, .004 + .215 * s + off * .036); y = .25 - .48 * s; z = bow(x, y) + .035; light = Math.abs(off) > .87 ? 1.1 : .42 + .3 * (1 - s); if (Math.abs(off) <= .87 && next() > .75) color = MARBLE;
  } else { // six-sided cells
    for (let tries = 0; ; tries++) {
      const r = Math.sqrt(next()) * .445, a = next() * 6.2832; x = Math.cos(a) * r; y = Math.sin(a) * r;
      const u = x / .052, v = y / .052, h = 1.7320508, wrap = (n, m) => n - m * Math.round(n / m), one = [wrap(u, 1), wrap(v, h)], two = [wrap(u - .5, 1), wrap(v - h / 2, h)];
      const [p, q] = Math.hypot(...one) < Math.hypot(...two) ? one : two, side = .5 - Math.max(Math.abs(p), Math.abs(p) * .5 + Math.abs(q) * .8660254);
      if (side > .07 && next() > .16 && tries < 30) continue;
      z = bow(x, y); light = (side > .07 ? .2 : .42) * (.45 + 1.5 * litBy(x * 2.2, y * 2.2, .9)); color = next() > .12 ? CYAN : MARBLE; break;
    }
  }
  return [x, y, z - .12, light, color];
});

/** A month as a tunnel: a ring for every day, gold for today, and a little cloud of light for every post. */
const hueOf = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const pickOf = weights => { const all = weights.reduce((a, b) => a + b), ends = []; let sum = 0; for (const w of weights) ends.push(sum += w / all); return n => Math.max(0, ends.findIndex(end => n <= end)); };
/** The stars of a month: a shimmer on its rings and along its streams, the light inside every orb, and dust around it. */
export function month(count) {
  const ring = pickOf(FOUND.map((n, age) => age ? (age % 7 ? .55 + .07 * n : 1.7) : 3.6)), post = pickOf(POSTS.map(([, , heat]) => .7 + Math.max(16, heat) / 70));
  const lane = pickOf(LOUD.flat().map(loud => .03 + loud)), hues = SOURCES.map(([, hex]) => hueOf(hex));
  return make(count, 83, next => {
    const pick = next();
    if (pick < .14) {
      const age = ring(next()), { z, r } = ringOf(age), a = next() * 6.2832, wide = r * (1 + (next() + next() - 1) * (age ? .002 : .005));
      return [Math.cos(a) * wide, Math.sin(a) * wide, z + (next() - .5) * .008, age ? age % 7 ? .08 + .14 * next() : .2 + .28 * next() : .4 + .6 * next(), age ? CYAN : GOLD];
    }
    if (pick < .36) {   // more of them where a source was loud
      const i = lane(next()), from = Math.floor(i / 30), age = Math.max(0, Math.min(29, i % 30 + next() - .5)), a = laneOf(from) + (next() + next() - 1) * .19;
      return [Math.cos(a) * .995, Math.sin(a) * .995, ringOf(age).z, .08 + .5 * LOUD[from][i % 30] * next() ** 2, hues[from]];
    }
    if (pick < .44) {   // a few sparks in the glass of each orb
      const i = post(next()), [x, y, z] = PLACES[i], [from, , heat] = POSTS[i], [a, b, c] = around(next), far = orbSize(heat) * .8 * next() ** .7;
      return [x + a * far, y + b * far, z + c * far, .16 + .5 * next() ** 3, hues[from]];
    }
    if (pick < .62) {   // dust in the tunnel
      const age = next() * 29, a = next() * 6.2832, far = .12 + .8 * Math.sqrt(next());
      return [Math.cos(a) * far, Math.sin(a) * far, ringOf(age).z, .04 + .16 * next() ** 3, CYAN];
    }
    const age = next() * 37 - 4, { z, r } = ringOf(age), a = next() * 6.2832, far = r * (1.06 + next() ** 1.6 * 2.1);
    return [Math.cos(a) * far, Math.sin(a) * far, z, .05 + .24 * next() ** 3, next() > .7 ? GOLD : MARBLE];
  });
}
/** The same month for drawing: its rings, the streams of light along each source's side, and an orb for every post. */
export function tube() {
  const most = Math.max(1, ...FOUND), rings = [];
  for (let age = 0; age < 30; age++) {   // a hair wide, brighter each week and the more that day brought, gold for today
    const share = FOUND[age] / most, { z, r } = ringOf(age);
    rings.push(z, r, age ? age % 7 ? .5 : .75 : 1.5, 0, ...(age ? CYAN : GOLD), age ? (age % 7 ? .13 : .3) + .55 * share : 1.5 + .5 * share);
  }
  rings.push(ringOf(0).z, 1.035, .55, 0, ...GOLD, .45);   // a second, wider ring around today's
  const STEPS = 4, along = 29 * STEPS + 1, HALF = .21, ease = t => t * t * (3 - 2 * t), at = [], flank = [], tint = [], cells = [];
  SOURCES.forEach(([, hex], from) => {
    for (let step = 0; step < along; step++) {
      const day = Math.floor(step / STEPS), row = LOUD[from], loud = row[day] + ((row[day + 1] ?? row[day]) - row[day]) * ease(step / STEPS - day), base = (from * along + step) * 2;
      for (const side of [-1, 1]) { const a = laneOf(from) + side * HALF; at.push(Math.cos(a), Math.sin(a), ringOf(step / STEPS).z); flank.push(side, loud); tint.push(...hueOf(hex)); }
      if (step) cells.push(base - 2, base - 1, base, base - 1, base + 1, base);
    }
  });
  const orbs = POSTS.flatMap(([from, , heat], i) => [...PLACES[i], orbSize(heat), ...hueOf(SOURCES[from][1]), 0]);
  return { rings: new Float32Array(rings), streams: { at: new Float32Array(at), flank: new Float32Array(flank), tint: new Float32Array(tint), cells: new Uint16Array(cells) }, orbs: new Float32Array(orbs) };
}
