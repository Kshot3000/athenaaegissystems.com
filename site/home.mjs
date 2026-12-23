/**
 * Her home screen, the way it is in the app: the orb in the middle and the
 * things she can do round it as stars. Where they stand is worked out by
 * `placeHome`, from the app (ui/olympus.mjs, Apache-2.0).
 */
import { GROUPS, STARS } from "./abilities.mjs";
import { createFirstLight } from "./first-light.mjs";

const SKY = [
  { big: [.72, .13], small: [[.22, .03], [.20, .25]] },
  { big: [.22, .48], small: [[.68, .37], [.64, .60]] },
  { big: [.70, .84], small: [[.20, .72], [.26, .96]] },
], FEW = [[.60, .10], [.25, .48], [.62, .86]];

export function placeHome({ width, height, below = 0, u = 16, phone = false }) {
  const free = height - below - u * 3, across = Math.max(u * 6, Math.min(free * (phone ? .86 : .74), width * (phone ? .74 : .40), u * 44));
  const x = width / 2, y = Math.max(u + across / 2, (height - across - below - u * 1.5) * .46 + across / 2);
  const zone = x - across / 2 - u * 1.2, top = u * 2.8, deep = height - top - u * 4.2;
  const put = ([right, down], left) => ({ x: left ? u * .4 + right * zone : width - u * .4 - right * zone, y: top + down * deep });
  const both = pick => [true, false].flatMap(left => pick.map(at => put(at, left)));
  if (phone || zone < u * 9 || deep < u * 18.5) return { x, y, across, ring: [], small: [] };
  const roomy = zone >= u * 14.5 && deep >= u * 27;
  return { x, y, across, ring: both(roomy ? SKY.map(({ big }) => big) : FEW), small: roomy ? both(SKY.flatMap(({ small }) => small)) : [] };
}

/** `open(group, ability)` is called when a star is pressed. */
export function createHome({ box, under, touch, open }) {
  const wires = document.createElementNS("http://www.w3.org/2000/svg", "svg"); wires.setAttribute("aria-hidden", "true"); box.prepend(wires);
  const star = (name, small, run) => {
    const node = document.createElement("button"), light = document.createElement("i"), label = document.createElement("span");
    node.type = "button"; node.className = small ? "star little" : "star"; label.textContent = name; node.append(light, label); node.addEventListener("click", run); box.append(node);
    return node;
  };
  const big = [], rays = [], little = [];
  const line = (kind, turn) => { const wire = document.createElementNS(wires.namespaceURI, "line"); wire.setAttribute("class", kind); wire.style.setProperty("--rank", turn); wires.append(wire); return wire; };
  GROUPS.forEach((group, from) => {
    const turn = from % 3, first = star(group.name, false, () => open(group.id));   // the upper two light up first
    first.style.setProperty("--rank", turn); big.push(first); rays.push(line("ray", turn));
    for (const id of STARS[group.id]) {
      const node = star(group.all.find(one => one.id === id).name, true, () => open(group.id, id)); node.style.setProperty("--rank", turn);
      little.push({ from, wire: line("wire", turn), node });
    }
  });
  const draw = (wire, a, way, start, end) => {
    for (const [name, value] of Object.entries({ x1: a.x + way[0] * start, y1: a.y + way[1] * start, x2: a.x + way[0] * end, y2: a.y + way[1] * end })) wire.setAttribute(name, value.toFixed(1));
    wire.style.setProperty("--long", `${Math.max(0, end - start).toFixed(1)}px`);
  };
  const put = (node, at) => { node.hidden = !at; if (at) { node.style.left = `${at.x}px`; node.style.top = `${at.y}px`; } };
  return {
    /** The first picture: the orb lights the stars, once. */
    dawn: createFirstLight(box),
    /** Runs when something changed size. Returns the orb's place inside the box. */
    arrange() {
      const u = parseFloat(getComputedStyle(box).fontSize), phone = innerWidth <= 760;
      const home = placeHome({ width: box.clientWidth, height: box.clientHeight, below: under.offsetHeight + u * 1.7, u, phone });
      touch.style.cssText = `left:${home.x}px;top:${home.y}px;width:${home.across}px;height:${home.across}px`;
      under.style.top = `${home.y + home.across / 2 + u * 1.7}px`;
      under.style.setProperty("--wide", home.small.length ? `${Math.max(u * 17, 2 * (home.x - home.ring[2].x - u * 4))}px` : "100%");
      big.forEach((node, i) => {
        const at = home.ring[i]; put(node, at); rays[i].style.display = at ? "" : "none"; if (!at) return;
        const far = Math.hypot(at.x - home.x, at.y - home.y); draw(rays[i], home, [(at.x - home.x) / far, (at.y - home.y) / far], home.across / 2 + u * 1.3, far - u * 3.1);
      });
      little.forEach(({ from, node, wire }, i) => {
        const at = home.small[i], a = home.ring[from]; put(node, at); wire.style.display = at ? "" : "none"; if (!at) return;
        // The line leaves room for each star's rays, and for the name under the upper one.
        const far = Math.hypot(at.x - a.x, at.y - a.y), away = [(at.x - a.x) / far, (at.y - a.y) / far], start = away[1] > .2 ? u * 4 : u * 2.6, end = far - (away[1] < -.2 ? u * 3.4 : u * 1.7);
        draw(wire, a, away, start, end);
      });
      return home;
    },
  };
}
