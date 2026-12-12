// Full-size links remain usable with scripts disabled or without modal support.
(() => {
  const viewer = document.querySelector('#capture-viewer');
  if (!viewer?.showModal) return;

  const links = [...document.querySelectorAll('.capture-link')];
  const stage = viewer.querySelector('.viewer-stage');
  const title = viewer.querySelector('#capture-title');
  const zoom = viewer.querySelector('[data-action="zoom"]');
  const image = new Image();
  let index = 0;
  let opener;

  function setZoom(enlarged) {
    stage.classList.toggle('enlarged', enlarged);
    zoom.textContent = enlarged ? 'Fit image' : 'Zoom in';
    // Start at the centre of the desktop workspace on narrow screens.
    stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
    stage.scrollTop = 0;
  }

  function show(position) {
    index = (position + links.length) % links.length;
    const link = links[index];
    const original = link.querySelector('img');
    const name = link.querySelector('strong').textContent;
    title.textContent = (index + 1) + ' / ' + links.length + ' · ' + name;
    image.alt = original.alt;
    image.width = Number(original.getAttribute('width'));
    image.height = Number(original.getAttribute('height'));
    image.src = link.href;
    if (!image.isConnected) stage.append(image);
    setZoom(false);
  }

  links.forEach((link, position) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
      event.preventDefault();
      opener = link;
      viewer.showModal();
      show(position);
    });
  });
  viewer.querySelector('[data-action="close"]').onclick = () => viewer.close();
  viewer.querySelector('[data-action="previous"]').onclick = () => show(index - 1);
  viewer.querySelector('[data-action="next"]').onclick = () => show(index + 1);
  zoom.onclick = () => setZoom(!stage.classList.contains('enlarged'));
  viewer.addEventListener('keydown', event => {
    // Leave the arrows to native scrolling when zoomed in.
    if (stage.classList.contains('enlarged') || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(index + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  viewer.addEventListener('close', () => opener.focus({ preventScroll: true }));
})();
