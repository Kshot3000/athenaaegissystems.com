/** Real pictures of the app beside a scene: small ones to press, and one large at a time. */
const SHOTS = {
  world: [
    ["god-globe", "What’s going on in the world?", "The whole Earth as it is now, before the real night sky. Each label is a real report with its source and its age."],
    ["god-quake", "Any earthquakes near Tokyo this week?", "She flies there, counts them and marks the strongest. The list comes from the US Geological Survey."],
    ["god-iss", "Follow the space station", "You ride behind it round the Earth. Its place is worked out from its orbit."],
    ["god-night", "Night vision", "One press changes how the Earth looks. It is only a look and measures nothing."],
  ],
  month: [
    ["pulse", "What are people saying about the James Webb telescope?", "94 public posts from the last 30 days, sorted into 52 stories. The whole month lies among the stars as a tunnel of light, and the gold ring is today."],
    ["month-story", "Step inside a story", "Press a story and you fly into the tunnel to it. Every post about it stands beside it with its source, its date and its link."],
    ["month-tour", "Talk me through it", "She flies you to the strongest stories and tells you each one."],
  ],
  universe: [
    ["milky-way", "Show me the Milky Way", "Our galaxy from outside, with the Sun marked. Nobody has seen it from there, so it is drawn from what has been measured: its size, its bar and its arms."],
    ["solar", "Take me to a black hole", "The one at the heart of the Milky Way, 26,700 light years from home. It is drawn from the way gravity bends light around it."],
    ["orion-nebula", "Fly to the Orion Nebula", "A cloud where new stars are born. It is drawn, not a photo, but it stands in its real place, at its real size and distance."],
    ["andromeda", "Fly to Andromeda", "The nearest large galaxy. The light you would see tonight left it 2.5 million years ago."],
  ],
};

export function createShots() {
  const dialog = document.getElementById("shot"), image = dialog.querySelector("img"), [title, words] = [dialog.querySelector("strong"), dialog.querySelector("p:not(.said)")];
  let list = [], now = 0;
  function show(index) {
    now = (index + list.length) % list.length; const [file, said, told] = list[now];
    image.src = `./assets/app/${file}.webp`; image.alt = `${said} In the app.`; title.textContent = `“${said}”`; words.textContent = told;
    new Image().src = `./assets/app/${list[(now + 1) % list.length][0]}.webp`;
  }
  for (const box of document.querySelectorAll("[data-shots]")) {
    const mine = SHOTS[box.dataset.shots];
    box.append(...mine.map(([file, said], i) => {
      const button = document.createElement("button"), small = document.createElement("img"), name = document.createElement("span");
      button.type = "button"; small.src = `./assets/app/small/${file}.webp`; small.width = 320; small.height = 230; small.alt = ""; small.loading = "lazy"; name.textContent = said;
      button.append(small, name); button.addEventListener("click", () => { list = mine; show(i); dialog.showModal(); }); return button;
    }));
  }
  for (const b of dialog.querySelectorAll("[data-step]")) b.addEventListener("click", () => show(now + Number(b.dataset.step)));
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("keydown", e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); show(now + by); } });
}
