/**
 * Where the Sun and the Moon stand over the visitor's time zone, for the sky
 * over Olympus. The app's own sums (ui/sky-math.mjs, SKY-1, Apache-2.0), cut
 * down to these two bodies. All of it is worked out in the browser.
 */
import * as A from "../vendor/sky/astronomy.min.js";
import { ZONES, ZONE_ALIASES } from "../vendor/sky/zones.mjs";

const RAD = Math.PI / 180, BODIES = ["Moon", "Sun"];

/** The city a device's time zone is named after. It can be far from the
 *  visitor, so it is marked as a guess. */
export function placeFromZone(zone) {
  const known = ZONES[zone] ? zone : ZONE_ALIASES[zone] ?? "Europe/Athens";
  return { name: known.split("/").at(-1).replaceAll("_", " "), lat: ZONES[known][0], lon: ZONES[known][1], zone: known, guess: true };
}

const direction = (alt, az) => [Math.cos(alt * RAD) * Math.sin(az * RAD), Math.sin(alt * RAD), -Math.cos(alt * RAD) * Math.cos(az * RAD)];
const observerAt = place => new A.Observer(place.lat, place.lon, 0);
function bodyAt(name, date, observer) {
  const at = A.Equator(A.Body[name], date, observer, true, true), hor = A.Horizon(date, observer, at.ra, at.dec, "normal");
  return { alt: hor.altitude, az: hor.azimuth, au: at.dist };
}
export const sunAltitude = (date, place) => bodyAt("Sun", date, observerAt(place)).alt;

/** One place and one moment. */
export function skyAt(date, place) {
  const observer = observerAt(place), { rot } = A.Rotation_EQJ_HOR(A.MakeTime(date), observer);
  // astronomy-engine's horizon frame is north, west, up; ours is east, up, south.
  const turn = [-rot[0][1], -rot[1][1], -rot[2][1], rot[0][2], rot[1][2], rot[2][2], -rot[0][0], -rot[1][0], -rot[2][0]];
  const bodies = {};
  for (const name of BODIES) { const at = bodyAt(name, date, observer); bodies[name] = { name, ...at, dir: direction(at.alt, at.az), lit: A.Illumination(A.Body[name], date).phase_fraction }; }
  return { date, place, turn, bodies, sunAlt: bodies.Sun.alt, moonPhase: A.MoonPhase(date) };
}

const unit = v => { const size = Math.hypot(...v); return v.map(n => n / size); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], xyz = v => [v.x, v.y, v.z];

/** Which way the Moon's north pole and its longitude 0 point, and where its
 *  light comes from. All directions are the scene's. */
export function closeUp(sky, name) {
  const { date, turn } = sky, body = A.Body[name];
  const scene = v => [0, 3, 6].map(row => turn[row] * v[0] + turn[row + 1] * v[1] + turn[row + 2] * v[2]);
  const at = xyz(A.GeoVector(body, date, true)), far = Math.hypot(...at);
  const then = new Date(date.getTime() - far * 499004.784), axis = A.RotationAxis(body, then), pole = xyz(axis.north);
  const node = unit([-pole[1], pole[0], 0]), ahead = cross(pole, node), spin = axis.spin * RAD;
  const prime = node.map((n, i) => n * Math.cos(spin) + ahead[i] * Math.sin(spin));
  const sun = xyz(A.GeoVector(A.Body.Sun, date, true));
  return { name, dir: sky.bodies[name].dir, pole: scene(pole), prime: scene(prime), east: scene(cross(pole, prime)), sun: scene(unit(sun.map((n, i) => n - at[i]))) };
}

export function phaseName(degrees) {
  const names = ["new Moon", "waxing crescent", "first quarter", "waxing gibbous", "full Moon", "waning gibbous", "last quarter", "waning crescent"];
  // The four named instants get a day each side; the rest is between them.
  const near = [0, 90, 180, 270, 360].findIndex(at => Math.abs(degrees - at) < 7);
  return near >= 0 ? names[(near % 4) * 2] : names[Math.floor(degrees / 90) * 2 + 1];
}
