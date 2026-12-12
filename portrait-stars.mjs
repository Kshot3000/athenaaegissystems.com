// The glow can breathe, but each name and hit target stays fixed.
// Use ordinary links for destinations and buttons for in-app actions.
const tints = ["#ce91ff", "#ffba57", "#56ecff", "#60ffc5", "#ff8ac9", "#88abff"];

export function prefersPortrait(key) {
  try { return localStorage.getItem(key) !== "false"; }
  catch { return true; }
}

export function portraitStars(host, destinations, shortNames = {}) {
  const stars = document.createElement("div");
  stars.className = "portrait-stars";
  stars.hidden = true;
  stars.setAttribute("role","group");
  stars.setAttribute("aria-label","Star shortcuts");
  const message = document.createElement("span");
  message.className = "star-status";
  message.setAttribute("role","status");
  destinations.forEach(([name,open],i) => {
    const link = typeof open === "string";
    const target = document.createElement(link ? "a" : "button");
    target.className = "star-shortcut";
    target.style.setProperty("--tint",tints[i]);
    target.style.setProperty("--phase",(-1.73*i)+"s");
    target.title = name;
    if (link) target.href = open;
    else {
      target.type = "button";
      target.addEventListener("click",() => {
        message.textContent = "";
        if (open() === false) message.textContent = name+" is busy. Try again.";
      });
      target.addEventListener("blur",() => { message.textContent = ""; });
    }
    const light = document.createElement("span");
    light.className = "star-light";
    light.setAttribute("aria-hidden","true");
    const caption = document.createElement("span");
    caption.className = "star-name";
    caption.textContent = shortNames[name] ?? name;
    if (caption.textContent !== name) target.setAttribute("aria-label",name);
    target.append(light,caption);
    stars.append(target);
  });
  stars.append(message);
  host.append(stars);
  return stars;
}
