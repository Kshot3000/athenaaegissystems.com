/**
 * A real month for "Last 30 days": what the app found on 23 December 2026 for
 * "What are people saying about the James Webb telescope?". Each post is its
 * source, how many days ago it was, and the attention it got from 0 to 100
 * (-1 where the source counts none), in the app's order. The stories are told
 * in our own words.
 */
export const SOURCES = [["Google News", "#dce8f0"], ["Dailymotion", "#c5e86b"], ["Lemmy", "#7ff0b2"], ["GitHub", "#62e5ff"], ["Podcasts", "#ffb3c7"], ["Hacker News", "#ff9d5c"]];
export const POSTS = [[2,6,81],[2,5,36],[2,14,25],[5,12,27],[2,13,31],[0,11,-1],[0,12,-1],[0,14,-1],[1,2,33],[0,4,-1],[1,12,33],[1,6,19],[1,20,17],[1,14,26],[0,2,-1],[0,3,-1],[0,7,-1],[2,2,12],[0,2,-1],[0,14,-1],[2,2,8],[1,6,32],[1,22,35],[1,29,10],[1,7,33],[1,12,35],[1,15,25],[1,21,22],[1,26,21],[0,2,-1],[0,2,-1],[0,2,-1],[0,2,-1],[0,2,-1],[0,17,-1],[2,17,15],[4,6,-1],[0,5,-1],[0,5,-1],[0,5,-1],[0,5,-1],[1,8,29],[4,7,-1],[4,7,-1],[0,6,-1],[1,6,25],[1,8,20],[1,16,27],[4,11,-1],[1,3,16],[1,21,12],[1,8,22],[1,29,17],[2,19,15],[0,20,-1],[1,5,16],[1,9,21],[1,29,12],[0,13,-1],[0,13,-1],[0,14,-1],[0,14,-1],[0,15,-1],[1,17,23],[1,27,16],[1,18,22],[1,14,16],[1,10,10],[1,23,26],[1,12,10],[1,28,20],[1,21,25],[1,23,17],[0,21,-1],[2,18,18],[1,13,10],[1,6,-1],[1,16,-1],[3,8,-1],[0,26,-1],[1,23,20],[2,20,8],[2,20,8],[3,25,8],[2,25,8],[2,26,8],[2,26,8],[2,22,-1],[1,25,-1],[1,26,-1],[0,2,-1],[0,2,-1],[3,7,15],[0,14,-1],[0,14,-1],[0,15,-1],[0,26,-1]];
export const TODAY = Date.UTC(2026, 11, 23);
export const STORIES = [
  { post: 0, title: "A dying star sheds its layers", words: "The telescope caught the gas a star blew off as it died. Its nickname is the Exposed Cranium.", note: "Lemmy, 17 December. 222 points and 19 comments.", link: "https://lemmy.world/post/55832768" },
  { post: 3, title: "The first moons outside our solar system?", words: "Some headlines say the telescope found them. Others say only that it may have. She shows you both, each with its link.", note: "Hacker News, Lemmy and Google News, since 9 December. 6 posts.", link: "https://news.ycombinator.com/item?id=50858699" },
  { post: 29, title: "A cosmic pair of eyes", words: "The telescope’s photo of the month, carried by five local newsrooms on the same day.", note: "Google News, 21 December. 5 posts.", link: "https://news.google.com/rss/articles/CBMizgFBVV95cUxQWlF2cEVENkIxMkh4bkNhZnJUMlNFSVBrVlhYVHZ4R0RrR2x2ZmVVdE5UNnYzNTNxMmtnSGlsVk9zVGltWlNRUS1OUnpRWDl3aEIwWUdCLXVqYVduR192YjZ1RjkwREs1UHhaTWt5ZEJjSmU0SG83MlY2a1lqdHNBN1NoSVFrVUVMSXdJRmNlTzkxbWdQdzR2TDgyb0diWTM5NXQyblc0YzRmaGNfNjM2YVlyMHQxSUVUbF9rdmJBRUUycmdiSFBRLUdJQk4wZw?oc=5" },
  { post: 35, title: "The last hours of a star", words: "In the debris of an exploded star there are signs of a change that may have begun only hours before the blast.", note: "Google News and Lemmy, 6 December. 2 posts.", link: "https://feddit.online/c/rss_scitechdaily@feddit.online/p/2168310/james-webb-telescope-uncovers-a-stars-dramatic-transformation-just-before-it-exploded" },
  { post: 49, title: "A galaxy like a swarm of fireflies", words: "It is called Firefly Sparkle, and we see it as it was about 600 million years after the big bang.", note: "Dailymotion, 20 December. 5 views so far.", link: "https://www.dailymotion.com/video/xc70riu" },
];

/** How deep in the month a day lies. Every ring is as wide as the next, so from outside the month is a tube of light. */
export const ringOf = age => ({ z: 1.1 - age * .17, r: 1 });
/** The middle of the month, which the whole of it turns about when it is seen from outside. */
export const MIDDLE = [0, 0, ringOf(14.5).z];
/** Every source has its own side of the tunnel: where the middle of that side is, as an angle. */
export const laneOf = from => Math.PI / 2 - (from + .5) * Math.PI / 3;
let seed = 31; const roll = () => (seed = seed * 48271 % 2147483647) / 2147483647;
/** Where each post hangs. */
export const PLACES = POSTS.map(([from, age]) => {
  const { z, r } = ringOf(age), turn = Math.PI / 2 - (from + .12 + .76 * roll()) * Math.PI / 3, far = r * (.5 + .42 * roll());
  return [far * Math.cos(turn), far * Math.sin(turn), z + (roll() - .5) * .07];
});
/** How large a post's orb is: the attention its source counted, or a small one where it counts none. */
export const orbSize = heat => .04 + .095 * (Math.max(18, heat) / 100) ** 1.4;
/** How many posts each day brought, today first. */
export const FOUND = Array.from({ length: 30 }, (_, age) => POSTS.filter(post => post[1] === age).length);
/** How loud each source was on each day, as a share of the loudest day of any of them: one row a source, today first. */
export const LOUD = (() => {
  const rows = SOURCES.map((_, from) => Array.from({ length: 30 }, (_, age) => POSTS.filter(post => post[0] === from && post[1] === age).length)), most = Math.max(1, ...rows.flat());
  return rows.map(row => row.map(count => Math.sqrt(count / most)));
})();
export const dayName = (age, month = "long") => new Date(TODAY - age * 86400000).toLocaleDateString("en-GB", { day: "numeric", month, timeZone: "UTC" });

/**
 * Names in rows above and below the tunnel, the strongest first, none over another. A name stands over its orb, or
 * as near beside it as there is room, in the row nearest the tunnel that has room. `wanted` are { id, x, up, wide,
 * high }; `above` and `below` are where the first row of each side begins. As in the app.
 */
export function seatNames(wanted, { left, right, top, bottom, above, below, pitch = 54, gap = 10, tiers = 2, reach = 240 }) {
  const taken = { up: Array.from({ length: tiers }, () => []), down: Array.from({ length: tiers }, () => []) }, seats = new Map();
  for (const name of wanted) {
    const low = left + name.wide / 2, high = right - name.wide / 2, half = name.wide / 2 + gap;
    if (high < low) continue;
    const want = Math.min(high, Math.max(low, name.x));
    let best = null;
    for (let tier = 0; tier < tiers; tier++) {
      const y = name.up ? above - tier * pitch - name.high : below + tier * pitch;
      if (y < top || y + name.high > bottom) break;
      const row = taken[name.up ? "up" : "down"][tier], free = x => x >= low && x <= high && !row.some(([a, b]) => x - half < b && a < x + half);
      const x = [want, ...row.flatMap(([a, b]) => [a - half, b + half])].filter(free).sort((p, q) => Math.abs(p - want) - Math.abs(q - want))[0];
      if (x === undefined || Math.abs(x - want) > reach) continue;
      const cost = Math.abs(x - want) + tier * 70;
      if (!best || cost < best.cost) best = { tier, x, y, cost };
    }
    if (!best) continue;
    taken[name.up ? "up" : "down"][best.tier].push([best.x - name.wide / 2, best.x + name.wide / 2]);
    seats.set(name.id, { x: best.x, y: best.y, up: name.up });
  }
  return seats;
}
