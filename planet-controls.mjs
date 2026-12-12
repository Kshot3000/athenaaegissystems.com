// The painter reports unit coordinates. Keep hit areas in CSS pixels
// so display scale, canvas resolution and the orbit clock cannot drift.
export function orbControls(host, destinations, redraw) {
  const group = document.createElement('div');
  group.className = 'solar-nav';
  group.setAttribute('role','group');
  group.setAttribute('aria-label','Orb shortcuts');
  const dock = document.createElement('div');
  dock.className = 'solar-dock';
  function button(parent, label, text, run) {
    const el = document.createElement('button');
    el.type = 'button';
    if (label) el.setAttribute('aria-label',label);
    el.textContent = text;
    el.addEventListener('click',run);
    parent.append(el);
    return el;
  }
  let selected = -1, focused = false;
  const centres = destinations.map(() => ({x:0,y:0}));
  function pick(event, index) {
    // Two 44px targets may overlap on a small screen. Prefer the
    // closest visible orb for pointers, the focused one for keys.
    if (event?.detail > 0) {
      const rect = group.getBoundingClientRect();
      const x = event.clientX - rect.left, y = event.clientY - rect.top;
      const distance = p => (p.x-x)**2 + (p.y-y)**2;
      centres.forEach((p,i) => {
        if (distance(p) < distance(centres[index])) index = i;
      });
    }
    select(index);
    action.focus({preventScroll:true});
  }
  const targets = destinations.map(([name],i) => {
    const el = button(group,'Select '+name,'',event => pick(event,i));
    el.className = 'solar-target';
    el.title = name;
    el.setAttribute('aria-pressed','false');
    return el;
  });
  group.append(dock);
  button(dock,'Previous shortcut','‹',() => move(-1));
  const action = button(dock,null,'Shortcuts',() => {
    if (selected < 0) return select(0);
    const [, open] = destinations[selected];
    if (typeof open === 'function') {
      if (open() === false) action.textContent = 'Busy · retry';
    } else location.assign(open);
  });
  action.className = 'solar-open';
  action.setAttribute('aria-live','polite');
  button(dock,'Next shortcut','›',() => move(1));
  const clear = button(dock,'Clear selection','×',reset);
  clear.hidden = true;
  host.append(group);

  function select(i) {
    selected = i;
    targets.forEach((el,id) => el.setAttribute('aria-pressed',String(id === i)));
    action.textContent = i < 0 ? 'Shortcuts' : destinations[i][0]+' ↗';
    action.setAttribute('data-selected',String(i >= 0));
    action.style.setProperty("--shortcut-tint", i < 0 ? "transparent" : centres[i].color);
    clear.hidden = i < 0;
    redraw();
  }
  function move(step) {
    const n = destinations.length;
    select(((selected < 0 && step < 0 ? 0 : selected) + n + step) % n);
  }
  function reset() {
    select(-1);
    action.focus({preventScroll:true});
  }
  group.addEventListener('keydown',e => {
    if (e.key === 'Escape') reset();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      move(e.key === 'ArrowRight' ? 1 : -1);
      action.focus({preventScroll:true});
    } else return;
    e.preventDefault();
  });
  group.addEventListener('focusin',e => { focused = targets.includes(e.target); });
  group.addEventListener('focusout',() => { focused = false; });
  return {
    show(visible) {
      group.hidden = !visible;
      if (!visible) select(-1);
    },
    frame(x,y,radius) {
      return { active:selected, holdOrbs:selected >= 0 || focused,
        onPositions(points) {
          for (const p of points) {
            const centre = centres[p.id];
            if (centre.color !== p.color) {
              centre.color = p.color;
              if (selected === p.id) action.style.setProperty("--shortcut-tint",p.color);
            }
            const left = x+p.x*radius, top = y+p.y*radius;
            if (centre.x === left && centre.y === top) continue;
            centre.x = left;
            centre.y = top;
            targets[p.id].style.transform = 'translate3d('+(left-22)+'px,'+(top-22)+'px,0)';
          }
        }
      };
    }
  };
}
