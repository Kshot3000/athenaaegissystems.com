// The white paper: the contents show which part you are reading.
const links = new Map([...document.querySelectorAll(".rail nav a")].map(a => [a.hash.slice(1), a]));
const parts = [...document.querySelectorAll("article h2[id]")];

function mark() {
  document.documentElement.style.setProperty("--read", Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(4));
  let now = null;
  for (const part of parts) if (part.getBoundingClientRect().top < innerHeight * .35) now = part;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) now = parts.at(-1);
  for (const [id, link] of links) {
    if (id !== now?.id) link.removeAttribute("aria-current");
    else if (!link.hasAttribute("aria-current")) { link.setAttribute("aria-current", "true"); link.scrollIntoView({ block: "nearest" }); }
  }
}
addEventListener("scroll", mark, { passive: true });
addEventListener("resize", mark);
mark();

// On a phone the contents fold away once a part is chosen.
const fold = document.querySelector(".contents");
fold.addEventListener("click", event => { if (event.target.closest("a")) fold.open = false; });

// The moving figures. Each has its still underneath, for when they can't be drawn.
if (document.querySelector(".film")) import("./figures.mjs").then(({ mountFilms }) => mountFilms(document, { orb: "./assets/olympus/orb.webp", earth: "./assets/earth/", sky: "./assets/sky/" })).catch(error => console.warn("The figures could not start:", error));
