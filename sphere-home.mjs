import { orbControls } from './planet-controls.mjs?v=2';
let controls;
import { mountSphere } from './athena-sphere.mjs?v=3';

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
    'Athena as a floating blue sphere surrounded by gold Greek-key rings and six colored shortcut orbs in lanes of stardust');
  button.textContent = portrait ? 'Show orb' : 'Show portrait';
  controls.show(!portrait);
  renderer.sync();
}
if (renderer) {
  controls = orbControls(scene.parentElement, [
    ['Athena','./athena.html'], ['Aegis','./aegis.html'],
    ['App preview','./terminal-preview.html'], ['Editions','./editions.html'],
    ['Pricing','#pricing'], ['FAQ','#faq']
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
