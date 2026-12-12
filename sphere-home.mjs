import { mountSphere } from './athena-sphere.mjs?v=1';

const scene = document.querySelector('.gw-hero-art');
const button = document.querySelector('#athena-view');
const portraitLabel = scene.getAttribute('aria-label');
const key = 'athena.site.portrait';
const renderer = mountSphere(scene.querySelector('.cosmos'), (w,h) => {
  if (scene.dataset.view !== 'universe') return null;
  return {
    x:w/2, y:h*.47, radius:Math.min(w*.43,h*.48),
    live:scene.dataset.motion === 'running' && !document.body.classList.contains('world-paused'),
  };
});

function selectView(portrait) {
  scene.dataset.view = portrait ? 'portrait' : 'universe';
  scene.setAttribute('aria-label', portrait ? portraitLabel :
    'Athena as a floating blue sphere surrounded by gold Greek-key rings and orbiting jewels');
  button.textContent = portrait ? 'Show orb' : 'Show portrait';
  renderer.sync();
}
if (renderer) {
  let portrait = false;
  try { portrait = localStorage.getItem(key) === 'true'; } catch { /* Optional preference. */ }
  selectView(portrait);
  button.hidden = false;
  button.addEventListener('click', () => {
    const next = scene.dataset.view !== 'portrait';
    selectView(next);
    try { localStorage.setItem(key, String(next)); } catch { /* Keep the session choice. */ }
  });
  const motion = new MutationObserver(renderer.sync);
  motion.observe(scene,{attributes:true, attributeFilter:['data-motion']});
  motion.observe(document.body,{attributes:true, attributeFilter:['class']});
}
