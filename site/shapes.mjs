/**
 * The shapes her stars take on the way down the page. Each maker returns
 * { at, hue }: four numbers a star (place and brightness) and its colour.
 * Every shape has the same number of stars, so any one can become any other.
 */
import { HORSE, curve } from "./chess-pieces.mjs";

export const CYAN = [.384, .898, 1], GOLD = [.94, .76, .43], MARBLE = [.863, .91, .941];
/** The orbits around her: radius, roll. A star on one has brightness above 2. */
export const HOOPS = [[1, .2], [.8, -.32], [.62, .06]], HOOP_TILT = .3;
export function hoopSpot([radius, roll], phase) {
  const x = Math.cos(phase) * radius, z = Math.sin(phase) * radius;
  const y = -z * Math.sin(HOOP_TILT), near = z * Math.cos(HOOP_TILT);
  return [x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll), near];
}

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
/** Herself again, with some of her stars gone to the orbits. */
export function withHoops(her) {
  const at = her.at.slice(), hue = her.hue.slice(), next = chance(23);
  for (let i = 0; i < at.length / 4; i++) {
    if (next() > .16) continue;
    const pick = next(), hoop = HOOPS[pick < .42 ? 0 : pick < .75 ? 1 : 2], phase = next() * 6.2832, loose = next() ** 6 * .03;
    const [x, y, z] = hoopSpot(hoop, phase);
    at.set([x + (next() - .5) * loose, y + (next() - .5) * loose, z + (next() - .5) * loose, 2.25 + .5 * next()], i * 4);
    hue.set(next() > .3 ? GOLD : CYAN, i * 3);
  }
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

/** A chess knight, from the same outline as the piece on her board. */
export function knight(count) {
  const line = curve(HORSE, 6), inside = (x, y) => { let hit = false; for (let i = 0, j = line.length - 1; i < line.length; j = i++) { const [a, b] = line[i], [c, d] = line[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) hit = !hit; } return hit; };
  const rings = [[.35, .02], [.35, .07], [.3, .13], [.31, .17], [.27, .24]];
  return make(count, 53, next => {
    const pick = next(); let x, y, z, light = .3, color = CYAN;
    if (pick < .27) { const [r, h] = rings[Math.floor(next() * rings.length)], a = next() * 6.2832; x = Math.cos(a) * r; z = Math.sin(a) * r; y = h + (next() - .5) * .025; light = .4; color = next() > .35 ? GOLD : CYAN; }
    else if (pick < .62) { const k = next() * (line.length - 1), i = Math.floor(k), s = k - i; x = line[i][0] + (line[i + 1][0] - line[i][0]) * s; y = line[i][1] + (line[i + 1][1] - line[i][1]) * s; z = (next() - .5) * .22; light = .55; color = next() > .7 ? MARBLE : CYAN; }
    else { do { x = next() * .7 - .27; y = .2 + next(); } while (!inside(x, y)); z = (next() > .5 ? 1 : -1) * (.1 + .03 * next()) * (x > .2 ? .7 : 1); const eye = Math.hypot(x - .15, y - .875) < .035; light = eye ? 1.4 : .32; if (eye) color = GOLD; else if (x < -.04 && Math.sin((x + y) * 60) > .3) light = .6; }
    return [x * .85, (y - .6) * .85, z * .85, light, color];
  });
}

/** Two strands wound around each other, joined by their letters. */
export const helix = count => make(count, 61, next => {
  const y = next() * 1.7 - .85, turn = y * 7.4, side = next() > .5 ? 1 : -1, letters = next() < .42;
  if (letters) {
    const rung = Math.round(y * 17) / 17, a = rung * 7.4, s = next() * 2 - 1;
    return [Math.cos(a) * s * .23, rung + (next() - .5) * .008, Math.sin(a) * s * .23, .42, s > 0 ? GOLD : MARBLE];
  }
  const a = turn + (side > 0 ? 0 : Math.PI), fat = .018 * next();
  return [Math.cos(a) * .24 + (next() - .5) * fat, y, Math.sin(a) * .24 + (next() - .5) * fat, .5, CYAN];
});

/** Aegis: a round shield, bowed toward you, with the Spartan lambda. */
export const shield = count => make(count, 71, next => {
  const pick = next(); let x, y, light, color = GOLD;
  if (pick < .34) { const r = [.5, .485, .4, .39][Math.floor(next() * 4)] + (next() - .5) * .005, a = next() * 6.2832; x = Math.cos(a) * r; y = Math.sin(a) * r; light = .55; }
  else if (pick < .62) { const s = next(), leg = next() > .5 ? 1 : -1; x = leg * (.02 + .2 * s) + (next() - .5) * .062; y = .24 - .46 * s; light = .75; }
  else { const r = Math.sqrt(next()) * .48, a = next() * 6.2832; x = Math.cos(a) * r; y = Math.sin(a) * r; light = .26 + .3 * next(); color = next() > .4 ? CYAN : MARBLE; }
  return [x, y, .16 * (1 - (x * x + y * y) * 4) + (light > .7 ? .02 : 0), light, color];
});
