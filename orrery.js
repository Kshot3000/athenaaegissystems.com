(() => {
  const hero = document.querySelector(".orrery-hero");
  if (!hero) return;
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true;
  const update = () => hero.classList.toggle("orrery-running",
    visible && !document.hidden && document.hasFocus() && !preference.matches &&
    !document.documentElement.classList.contains("world-paused") &&
    !document.body.classList.contains("world-paused"));
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(hero);
  }
  window.addEventListener("focus", update);
  window.addEventListener("blur", update);
  document.addEventListener("visibilitychange", update);
  preference.addEventListener("change", update);
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  update();
})();
