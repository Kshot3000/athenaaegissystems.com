import { orbControls } from './planet-controls.mjs?v=3';
let controls;
import { mountSphere } from './athena-sphere.mjs?v=5';

const scene = document.querySelector('.gw-hero-art');
const button = document.querySelector('#athena-view');
const portraitLabel = scene.getAttribute('aria-label');
const key = 'athena.site.portrait';
const renderer = mountSphere(scene.querySelector('.cosmos'), (w,h) => {
  if (scene.dataset.view !== 'universe') return null;
  const x=w/2, y=h*.46, radius=Math.min(w*.42,h*.445);
  return {
    x,y,radius, ...controls.frame(x,y,radius),
    live:scene.dataset.motion === 'running' && !document.body.classList.contains('world-paused'),
  };
});

function selectView(portrait) {
  scene.dataset.view = portrait ? 'portrait' : 'universe';
  scene.setAttribute('aria-label', portrait ? portraitLabel :
    'Athena as a floating blue sphere surrounded by gold Greek-key rings and six colored glass shortcut orbs in lanes of stardust');
  button.textContent = portrait ? 'Show orb' : 'Show portrait';
  controls.show(!portrait);
  renderer.sync();
}
if (renderer) {
  controls = orbControls(scene.parentElement, [
    ['Athena','./athena.html',
      'm12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z'],
    ['Aegis','./aegis.html',
      'M12 2 3.8 5v6Q4 18 12 22q8-4 8.2-11V5zM8 12l3 3 5-6'],
    ['App preview','./terminal-preview.html',
      'M3 4h18v13H3zM12 17v3m-4 0h8M10 8l4 2.5-4 2.5z'],
    ['Editions','./editions.html',
      'm12 2 9 5-9 5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5'],
    ['Pricing','#pricing',
      'M3 3h9l10 10-9 9L3 12zM9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z'],
    ['FAQ','#faq',
      'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 3q-1 0-1 2m0 3v.1']
  ], renderer.sync);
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
