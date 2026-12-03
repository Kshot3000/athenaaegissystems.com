(() => {
  const root = document.querySelector("#live-obelisk");
  if (!root) return;
  const field = root.querySelector("#live-field");
  const layer = root.querySelector(".live-orbs");
  const links = root.querySelector(".live-lines");
  const motionButton = root.querySelector("#live-motion");
  const filters = [...root.querySelectorAll("[data-filter]")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const items = [
    { id: "atlas", kind: "folder", name: "Atlas", summary: "An example folder holding the harbor notes.", at: 0.10 },
    { id: "tides", kind: "file", name: "tides.md", summary: "A fictional document with observations from the western harbor. In the app, admitted text can be opened or added to a local Qwen conversation.", at: 0.27, parent: "atlas" },
    { id: "runtime", kind: "system", name: "Qwen runtime", summary: "Displays the local model's readiness in the installed application.", at: 0.43 },
    { id: "sketches", kind: "folder", name: "Sketches", summary: "An example folder of study notes.", at: 0.60 },
    { id: "notes", kind: "file", name: "notes.md", summary: "A fictional file for organizing research and preparing a question.", at: 0.76, parent: "sketches" },
    { id: "readiness", kind: "system", name: "Readiness", summary: "Opens the installed application's local readiness checks.", at: 0.92 },
  ];
  const kinds = { file: ["▤", "#0f52ba"], folder: ["▱", "#eec96f"], system: ["◇", "#edeae0"] };
  const TAU = Math.PI * 2;
  let selected = null, filter = "all", paused = false, visible = true, angle = 0, raf = 0, last = null;
  const elements = new Map(), strands = new Map();
  function allowed(item) { return filter === "all" || filter === item.kind; }
  function select(item) {
    selected = item;
    root.querySelector("#live-kind").textContent = item ? item.kind.toUpperCase() : "WORKSPACE";
    root.querySelector("#live-inspector-title").textContent = item?.name || "Choose an orb";
    root.querySelector("#live-description").textContent = item?.summary || "Select a file, folder or system to inspect it. The field holds still while you read.";
    for (const [id, element] of elements) element.setAttribute("aria-pressed", String(id === item?.id));
    sync();
  }
  for (const item of items) {
    const [glyph, color] = kinds[item.kind];
    const button = document.createElement("button");
    button.type = "button"; button.className = "live-orb"; button.dataset.kind = item.kind;
    button.style.setProperty("--orb", color); button.setAttribute("aria-label", item.name + ", " + item.kind);
    button.setAttribute("aria-pressed", "false");
    const orb = document.createElement("span"); orb.className = "jewel"; orb.textContent = glyph; orb.setAttribute("aria-hidden", "true");
    const label = document.createElement("span"); label.className = "live-label"; label.textContent = item.name;
    button.append(orb,label); button.addEventListener("click", () => select(item));
    layer.append(button); elements.set(item.id, button);
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("stroke", color); line.setAttribute("stroke-width", "1.3"); line.setAttribute("opacity", ".53");
    links.append(line); strands.set(item.id, line);
  }
  function paint() {
    const width = field.clientWidth, height = field.clientHeight;
    if (!width || !height) return;
    const scale = Math.max(65, Math.min(width/2-65, height/2-65));
    const positions = new Map();
    for (const item of items) {
      const theta = angle + item.at * TAU;
      const radius = item.kind === "file" ? scale : scale * .82;
      const point = { x: width/2+Math.cos(theta)*radius, y: height*.44+Math.sin(theta)*radius*.68 };
      positions.set(item.id, point);
      const orb = elements.get(item.id);
      orb.style.transform = "translate3d(" + point.x + "px," + point.y + "px,0)"; orb.hidden = !allowed(item);
    }
    const center = { x: width/2, y: height*.44 };
    for (const item of items) {
      const strand = strands.get(item.id), point = positions.get(item.id);
      const parent = items.find(candidate => candidate.id === item.parent && allowed(candidate));
      const from = parent ? positions.get(parent.id) : center;
      strand.setAttribute("x1", from.x/width*1000); strand.setAttribute("y1", from.y/height*700);
      strand.setAttribute("x2", point.x/width*1000); strand.setAttribute("y2", point.y/height*700);
      strand.setAttribute("visibility", allowed(item) ? "visible" : "hidden");
      strand.setAttribute("opacity", selected ? (selected.id === item.id || selected.id === parent?.id ? "1" : ".21") : ".53");
    }
    root.querySelector(".live-band").style.transform = "rotate(" + angle + "rad)";
    field.querySelector(".orrery-engraving").style.transform = "rotate(" + angle + "rad)";
  }
  function tick(now) {
    raf = 0; if (last !== null) angle = (angle + Math.min(now-last,100)/240000*TAU)%TAU;
    last = now; paint(); sync(false);
  }
  function sync(render = true) {
    const live = visible && !document.hidden && document.hasFocus() && !reduced.matches && !paused && !selected && !field.matches(":focus-within");
    if (reduced.matches) angle = 0;
    if (render) paint();
    if (live && !raf) raf = requestAnimationFrame(tick);
    if (!live) { cancelAnimationFrame(raf); raf = 0; last = null; }
    motionButton.disabled = reduced.matches;
    motionButton.setAttribute("aria-pressed", String(paused || reduced.matches));
    const label = reduced.matches ? "Reduced motion" : paused ? "Resume rotation" : "Pause rotation";
    if (motionButton.textContent !== label) motionButton.textContent = label;
  }
  for (const button of filters) button.addEventListener("click", () => {
    filter = button.dataset.filter;
    for (const choice of filters) choice.setAttribute("aria-pressed", String(choice === button));
    if (selected && !allowed(selected)) select(null);
    sync();
  });
  motionButton.addEventListener("click", () => { paused = !paused; sync(); });
  root.querySelector("#live-reset").addEventListener("click", () => {
    angle = 0; filter = "all"; for (const choice of filters) choice.setAttribute("aria-pressed", String(choice.dataset.filter === "all"));
    select(null);
  });
  field.addEventListener("focusin", () => sync());
  field.addEventListener("focusout", () => queueMicrotask(() => sync()));
  reduced.addEventListener("change", () => sync());
  document.addEventListener("visibilitychange", () => sync());
  window.addEventListener("focus", () => sync());
  window.addEventListener("blur", () => sync());
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(field);
  new ResizeObserver(() => sync()).observe(field);
  sync();
})();
