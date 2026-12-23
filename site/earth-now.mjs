/** Earth as it is now: where the sun stands, whose country a point is in, and what is happening. */
const RAD = Math.PI / 180;

/** The point on Earth with the sun straight overhead (good to a fraction of a degree). */
export function sunOver(date) {
  const days = date.getTime() / 86400000 - 10957.5, mean = (357.529 + .98560028 * days) * RAD;
  const along = (280.459 + .98564736 * days + 1.915 * Math.sin(mean) + .02 * Math.sin(2 * mean)) * RAD, tilt = 23.439 * RAD;
  const right = Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along)) / RAD, spin = 280.46062 + 360.98564737 * days;
  return { lat: Math.asin(Math.sin(tilt) * Math.sin(along)) / RAD, lon: ((right - spin) % 360 + 540) % 360 - 180 };
}
/** How far the Earth has turned under the stars, in radians: the right ascension that stands over Greenwich. */
export const starTime = date => (280.46062 + 360.98564737 * (date.getTime() / 86400000 - 10957.5)) % 360 * RAD;
/** A place on a globe of radius 1: x is 90 degrees east, y north, z the Greenwich meridian. */
export const spotOf = (lat, lon) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];

/** How high the sun stands at a place, and the time of day by the sun. */
export function dayAt(lat, lon, date) {
  const sun = sunOver(date), a = spotOf(lat, lon), b = spotOf(sun.lat, sun.lon), up = Math.asin(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / RAD;
  const hours = ((lon - sun.lon) / 15 + 36) % 24, whole = Math.floor(hours), minutes = Math.floor((hours - whole) * 60);
  return { light: up > 0 ? "daylight" : up > -12 ? "twilight" : "night", clock: `${whole % 12 || 12}:${String(minutes).padStart(2, "0")} ${whole < 12 ? "am" : "pm"}` };
}

/** Countries from the world-atlas file, as { name, rings }. */
export function readCountries(file) {
  const { scale: [sx, sy], translate: [tx, ty] } = file.transform;
  const arcs = file.arcs.map(arc => { let x = 0, y = 0; return arc.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
  const line = ring => ring.flatMap((index, i) => { const arc = index < 0 ? arcs[~index].slice().reverse() : arcs[index]; return i ? arc.slice(1) : arc; });
  return file.objects.countries.geometries.map(g => ({ name: g.properties.name, rings: (g.type === "Polygon" ? [g.arcs] : g.arcs).flatMap(p => p.map(line)) }));
}
export function countryAt(countries, lat, lon) {
  for (const { name, rings } of countries) {
    let hit = false;
    for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[i], [x2, y2] = ring[j];
      if (Math.abs(x1 - x2) < 180 && (y1 > lat) !== (y2 > lat) && lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1) hit = !hit;
    }
    if (hit) return name;
  }
  return null;
}

const QUAKES = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson";
const EVENTS = "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=14&category=severeStorms,volcanoes";
const read = async url => { const reply = await fetch(url, { signal: AbortSignal.timeout(9000), credentials: "omit", referrerPolicy: "no-referrer" }); if (!reply.ok) throw new Error(String(reply.status)); return reply.json(); };
const safeLink = url => /^https:\/\//.test(url ?? "") ? url : null;
const cap = text => text ? text[0].toUpperCase() + text.slice(1) : "";

/** Turn the two feeds into at most six stops, strongest earthquakes and newest events. */
export function stopsFrom(quakes, events) {
  const shakes = (quakes?.features ?? []).filter(f => Number.isFinite(f.properties?.mag) && f.geometry?.coordinates).sort((a, b) => b.properties.mag - a.properties.mag)
    .slice(0, 4).map(f => ({ lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], title: `Magnitude ${f.properties.mag.toFixed(1)} earthquake`, where: cap(String(f.properties.place ?? "")), when: f.properties.time, link: safeLink(f.properties.url), source: "USGS" }));
  const others = (events?.events ?? []).map(e => ({ e, g: e.geometry?.at(-1) })).filter(({ g }) => g?.type === "Point" && Number.isFinite(Date.parse(g.date))).sort((a, b) => Date.parse(b.g.date) - Date.parse(a.g.date))
    .slice(0, 6 - Math.min(4, shakes.length)).map(({ e, g }) => ({ lon: g.coordinates[0], lat: g.coordinates[1], title: String(e.title), where: e.categories?.[0]?.id === "volcanoes" ? "Volcano" : "Storm", when: Date.parse(g.date), link: safeLink(e.link), source: "NASA EONET" }));
  return [...shakes, ...others];
}
/** The live feeds, or the saved copy, which says when it was saved. */
export async function happening() {
  const [quakes, events] = await Promise.allSettled([read(QUAKES), read(EVENTS)]);
  const stops = stopsFrom(quakes.value, events.value);
  if (stops.length) return { stops, saved: null };
  const kept = await read("./assets/earth/saved-events.json");
  return { stops: stopsFrom(kept.quakes, kept.events), saved: new Date(kept.saved) };
}
export function ago(then, now = Date.now()) {
  const minutes = Math.max(1, Math.round((now - then) / 60000));
  if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours} ${hours === 1 ? "hour" : "hours"} ago` : `${Math.round(hours / 24)} days ago`;
}
