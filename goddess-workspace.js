// Homepage hero motion only. The scripted app prototype was removed
// 2026-12-11; the app preview page now shows real interface captures.
// No native, network-model, microphone, camera or file permissions.
(() => {
  const hero=document.querySelector('.gw-hero-art');
  if(!hero)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=false, heroVisible=false;
  function sync(){
    const focused=!document.hidden&&document.hasFocus();
    hero.dataset.motion=String(focused&&heroVisible&&!reduced.matches&&!paused?'running':'held');
  }
  window.addEventListener('focus',sync);window.addEventListener('blur',sync);
  document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
  new IntersectionObserver(([e])=>{heroVisible=e.isIntersecting;sync()}).observe(hero);
  const b=document.querySelector('#world-motion-toggle');
  if(b)b.addEventListener('click',()=>{paused=b.getAttribute('aria-pressed')==='true';sync()});
  sync();
})();
