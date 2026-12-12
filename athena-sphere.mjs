// Athena's celestial instrument. All sizes are relative to the outer
// orbit. The same projection positions a shortcut orb or a DOM control.
const tau = Math.PI * 2;
const { sin, cos, sqrt, max, min, abs, PI } = Math;
export const CORE = .32;
export const HOOPS = [
  { radius:.4, bank:.35, tilt:.4, keys:22, speed:1 },
  { radius:.45, bank:-.35, tilt:.4, keys:26, speed:-1 },
];
export const ORBITS = [
  { radius:.70, tilt:.66, bank:-.10, speed:1 },
  { radius:.85, tilt:.76, bank:-.115, speed:.72 },
  { radius:1, tilt:.86, bank:-.13, speed:.55 },
];

export function orbitPoint(hoop, theta, bank = hoop.bank) {
  const u = hoop.radius * cos(theta), v = hoop.radius * hoop.tilt * sin(theta);
  return { x: u*cos(bank) - v*sin(bank), y: u*sin(bank) + v*cos(bank),
    z: hoop.radius * sqrt(1-hoop.tilt**2) * sin(theta) };
}

function stops(gradient, colors) {
  for (const [offset, color] of colors) gradient.addColorStop(offset, color);
  return gradient;
}
function disc(c, x, y, r, fill) {
  c.fillStyle = fill;
  c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
}
function light(c, x, y, r, rgb, power) {
  disc(c,x,y,r,stops(c.createRadialGradient(x,y,0,x,y,r),[
    [0,'rgba('+rgb+','+power+')'],[.35,'rgba('+rgb+','+power*.35+')'],[1,'rgba('+rgb+',0)']
  ]));
}
function random(seed) {
  return () => ((seed = Math.imul(1664525,seed)+1013904223 >>> 0) / 4294967296);
}
function glint(c,x,y,r,tint) {
  light(c,x,y,r*2,tint,.45);
  c.save(); c.translate(x,y);
  c.fillStyle = '#fffbee'; c.beginPath();
  c.moveTo(0,-r*1.4); c.quadraticCurveTo(.05*r,-.07*r,r,0);
  c.quadraticCurveTo(.05*r,.07*r,0,r*1.4);
  c.quadraticCurveTo(-.05*r,.07*r,-r,0);
  c.quadraticCurveTo(-.05*r,-.07*r,0,-r*1.4); c.fill(); c.restore();
}

// A seeded cloud texture wrapped around a sphere. Bake once on resize,
// never sample noise per pixel on the animation path.
function clouds(canvas) {
  const n = canvas.width, c = canvas.getContext('2d');
  const rng = random(7413);
  const grid = Float32Array.from({length:65536},rng);
  const lerp = (a,b,t) => a+(b-a)*t;
  const smooth = t => t*t*(3-2*t);
  function noise(x,y) {
    const a = Math.floor(x), b = Math.floor(y);
    const u = smooth(x-a), v = smooth(y-b);
    const i = ((b<<8)+a)&65535;
    return lerp(lerp(grid[i],grid[(i+1)&65535],u),
      lerp(grid[(i+256)&65535],grid[(i+257)&65535],u),v);
  }
  function mist(x,y) {
    let sum=0;
    for(let i=0,w=.53;i<5;i++,w*=.49) {
      sum += w * noise(x,y);
      const u=x*1.72+y*1.1;
      y = y*1.72-x*1.1; x=u;
    }
    return sum;
  }
  const pixels = c.createImageData(n,n), d=pixels.data;
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
    const x=(i+.5)*2/n-1, y=(j+.5)*2/n-1;
    const radius=x*x+y*y;
    if (radius>1) continue;
    const z=sqrt(1-radius), u=x/(z+.84), v=y/(z+.84);
    const bow=v+.08*sin(u*5)-.11*u;
    const vortex=mist(3*u+5,3*bow);
    const billow=mist(u*4+vortex*2.9,bow*6+vortex*3.5);
    const curl=mist(u*6-billow*1.7,bow*13+billow*3.5);
    const cloud=.53*billow+.34*curl+.13*vortex;
    const height=.41-bow*1.28+.94*(cloud-.5);
    const lum=min(1,max(0,height));
    const frost=smooth(min(1,max(0,(height-.43)*2.1)));
    const rim=(1-z)**3, lower=max(0,y);
    const flash=max(0,-x*.45-y*.71+z*.54)**12;
    const thread=max(0,1-abs(bow+.265-cloud*.47)*7);
    const edge=38*thread*curl+46*flash;
    const k=(j*n+i)*4;
    d[k]=3+29*lum+196*frost+edge+91*rim;
    d[k+1]=42+118*lum+85*frost+edge+132*rim+43*lower+22*curl;
    d[k+2]=157+92*lum+28*frost+edge+110*rim+60*cloud;
    d[k+3]=255;
  }
  c.putImageData(pixels,0,0);
  return canvas;
}

function drawCore(c, texture, t, size, state, energy) {
  c.save();
  c.scale(size,size);
  const alert=state==='blocked', hearing=state==='listening';
  const tint=alert?'255,115,58':hearing?'75,255,240':'33,163,255';
  light(c,0,0,1.61,tint,.73+energy*.24);
  light(c,0,0,1.18,'79,224,255',.83);
  c.beginPath(); c.arc(0,0,1,0,tau); c.clip();
  c.save(); c.rotate(.085*sin(t*.39));
  c.drawImage(texture,-1.007,-1.007,2.014,2.014); c.restore();
  // Layered translucent caustics. The opposing wave fronts move
  // independently so the horizon folds, instead of spinning like a logo.
  c.globalCompositeOperation='screen';
  for (let layer=0;layer<4;layer++) {
    const a=layer*1.88+t*(layer%2?.46:-.36);
    const level=layer*.078-.12+sin(a)*.091;
    const ink=stops(c.createLinearGradient(0,level-.26,0,level+.38),[
      [0,'#cbfcff04'],[.46,'#8fe8ff40'],[1,'#138fff00']
    ]);
    for(let band=0;band<8;band++) {
      c.beginPath();
      for(let i=0;i<=72;i++) {
        const x=i/36-1, edge=sqrt(max(0,1-x*x));
        const f=band/8;
        const y=(level + (.12+energy*.08)*sin(3.6*x+a+f*.72)
            + .05*cos(6.2*x-a*.7+f) + .017*sin(x*10+a*1.5)
            + .055*f)*edge-.14*x;
        if(!i)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.lineWidth=band===0?.009:.004;
      c.strokeStyle=band===0?'#c9fdff62':'#acfaff24'; c.stroke();
      if(!band) {
        c.lineTo(1,1);c.lineTo(-1,1);c.closePath();c.fillStyle=ink;c.fill();
      }
    }
  }
  light(c,-.29,-.42,.79,'255,255,255',.58);
  light(c,.28,.63,.55,'14,170,255',.74);
  const rng=random(812);
  for(let i=0;i<110;i++){
    const x=rng()*2-1,y=rng()*2-1;
    disc(c,x+.02*cos(t+i),y+.04*sin(.7*t+i),.002+rng()*.006,'#cafaff9a');
  }
  c.globalCompositeOperation='source-over';
  disc(c,0,0,1,stops(c.createRadialGradient(0,0,.67,0,0,1),[
    [0,'#004aca00'],[.66,'#003bb820'],[.91,'#77dfff44'],[1,'#dcffffd9']
  ]));
  c.beginPath();c.arc(0,0,.988,0,tau);
  c.strokeStyle=alert?'#ffb580':hearing?'#93ffef':'#e2ffff';c.lineWidth=.015;c.stroke();
  c.restore();
}

// Square spiral repeat in unwrapped band coordinates. Its two rails
// share exact angular seams at +/- pi. The normal tapers at the poles.
const meander=[[0,3],[7,3],[7,-1],[5,-1],[5,1],[2,1],[2,-3],[9,-3],[9,3],[10,3]];
function drawHalf(c, ring, front, bank, t) {
  c.save(); c.rotate(bank);
  const r=ring.radius, k=ring.tilt, width=.024;
  const shift=front?0:PI;
  const metal=stops(c.createLinearGradient(-r,0,r,0),[
    [0,'#a76b2c'],[.09,'#fff7c6'],[.18,'#df9c3b'],[.31,'#fff2b4'],
    [.47,'#db9336'],[.61,'#ffdf85'],[.73,'#fffcea'],[.84,'#cd842c'],[1,'#ffea97']
  ]);
  function line(angle,offset,start=false){
    const x=cos(angle),y=sin(angle);
    const normal=offset*width*(.48+.52*abs(y))/sqrt(k*k*x*x+y*y);
    const px=r*x+normal*k*x, py=r*k*y+normal*y;
    if(start)c.moveTo(px,py);else c.lineTo(px,py);
  }
  function rail(offset, color, weight) {
    c.beginPath();
    for(let n=0;n<=100;n++)line(shift+n*PI/100,offset,n===0);
    c.strokeStyle=color;c.lineWidth=weight;c.stroke();
  }
  if(!front)c.globalAlpha=.72;
  rail(0,'#030c1bab',.073);
  c.beginPath();
  for(let i=0;i<=100;i++)line(shift+i*PI/100,1,i===0);
  for(let i=100;i>=0;i--)line(shift+i*PI/100,-1);
  c.closePath();c.fillStyle=front?'#172542':'#0a1025';c.fill();
  rail(1.02,'#6e3b0d',.012);
  rail(1,metal,.008);rail(-1,metal,.008);
  rail(-.86,'#ffdb8777',.003);
  // Clip the first and last repeat at the shared depth seam.
  const step=tau/ring.keys, travel=keyPhase(t,ring.speed);
  c.beginPath();
  for(let j=-1;j<=ring.keys/2+1;j++) {
    let last=null;
    for (const [u,v] of meander) {
      const angle=step*(j+travel+u/10);
      if (last && angle>=0 && last.angle<=PI) {
        if(last.angle<0)line(shift,last.v/4.4,true);
        line(shift+min(PI,angle),v/4.4);
      } else if(angle>=0 && angle<=PI)line(shift+angle,v/4.4,true);
      last={ angle,v };
    }
  }
  c.lineJoin='miter';c.lineWidth=.008;c.strokeStyle=metal;c.stroke();
  rail(1.4,'#e6c88480',.0023);
  const phase=t*.79*ring.speed+ring.bank;
  if((sin(phase)>0)===front)glint(c,r*cos(phase),r*k*sin(phase),.034,'255,205,95');
  c.restore();
}
// The stellar clock is separate from the orbital clock. Sampling in
// seconds keeps the meander's speed independent of the display refresh.
export const KEY_RATE = .84;
export function keyPhase(seconds, direction) {
  return ((seconds * KEY_RATE * direction) % 1 + 1) % 1;
}

// Color is stable across the painter, the touch targets and the dock.
// Size only varies with depth. Nothing decorative becomes a shortcut.
const PHASES = [3.91, 1.86, -.27];
const COLORS = ['#b976ff','#ffad45','#28e5ff','#44f6ae','#ff71cb','#598cff'];
export function shortcutPositions(orbits, seconds) {
  return COLORS.map((color,id) => {
    const lane = id >> 1;
    const orbit = orbits[lane];
    const angle = PHASES[lane] + (id % 2)*PI + seconds*.137*orbit.speed;
    const p = orbitPoint(orbit, angle);
    return { ...p, id, color, lane, angle, r:.062*(1+.15*p.z) };
  });
}

// Both faces of both rings and the core use one sample of the pulse.
// Open the bands by changing the tilt more than the outer radius, so
// the shortcut lanes stay clear even on a wide, foreshortened stage.
export function pulsePose(seconds, energy=0) {
  const breath = .5 + .5*sin(seconds*1.65);
  const voice = Number.isFinite(energy) ? max(0,min(1,energy)) : 0;
  const pulse = .68*breath + (1-.68*breath)*voice;
  const rings = HOOPS.map((ring,i) => ({
    ...ring,
    radius:ring.radius*(.93+.054*pulse),
    tilt:.267+.133*pulse,
    bank:ring.bank+ring.speed*(pulse-.48)*.092+.038*sin(seconds*.37+i*2)
  }));
  return { rings, size:CORE*(.97+.096*pulse), pulse };
}

function drawShortcut(c, p, selected) {
  c.save();
  c.translate(p.x,p.y);c.scale(p.r,p.r);
  const color=p.color;
  const halo=selected?2.35:1.92;
  disc(c,0,0,halo,stops(c.createRadialGradient(0,0,.72,0,0,halo),[
    [0,color+'c9'],[.27,color+'50'],[.71,color+'10'],[1,color+'00']
  ]));
  // Polished glass with a soft luminous centre, a dark internal rim
  // and two reflected light sources. The small catch faces Athena.
  disc(c,0,0,1,stops(c.createRadialGradient(-.16,-.3,.04,0,0,1),[
    [0,'#f4ffff'],[.32,color],[.66,color],[.9,'#061335'],[1,color]
  ]));
  disc(c,0,0,.995,stops(c.createRadialGradient(.16,.65,.02,0,0,1),[
    [0,'#ffffffb0'],[.26,color+'c0'],[.83,color+'15'],[1,'#ffffff74']
  ]));
  c.beginPath();c.ellipse(-.26,-.53,.39,.17,-.43,0,tau);
  c.fillStyle='#ffffffbd';c.fill();
  disc(c,-.43,-.53,.093,'#fff');
  const a=Math.atan2(-p.y,-p.x);
  c.beginPath();c.arc(0,0,.95,a-.77,a+.77);
  c.lineWidth=.071;c.strokeStyle='#ffffffdf';c.stroke();
  if(selected) {
    c.lineWidth=.083;c.strokeStyle='#ffe09a';
    for(let i=0;i<4;i++) {
      c.beginPath();c.arc(0,0,1.42,i*PI/2-.47,i*PI/2+.47);c.stroke();
    }
  }
  c.restore();
}

// Bake two sheets of fine grains once, then shear them around the
// orbit at different speeds. Project through the same plane as the
// controls so the narrow streaks follow the tracks on any display.
function grains(makeCanvas, seed, spread) {
  const n=640, sheet=makeCanvas(n), c=sheet.getContext('2d');
  const rng=random(seed);
  c.translate(n/2,n/2);
  for(let i=0;i<2550;i++) {
    const a=tau*rng();
    const offset=(rng()+rng()+rng()-1.5)*spread;
    const r=280*(1+offset);
    const x=r*cos(a),y=r*sin(a);
    const intensity=.52+.25*sin(4*a+seed)+.18*cos(11*a-seed);
    const size=.44+1.3*rng()**4;
    c.globalAlpha=(.32+.65*rng())*intensity;
    c.fillStyle=i%5===0?'#ffdb90':i%3===0?'#82dfff':'#effaff';
    c.fillRect(x,y,size,size);
    // Small concentrations of reflective grains leave breaks in the haze.
    if (i%87===0) {
      c.fillStyle='#e4f7ff';
      c.globalAlpha=.74;
      c.fillRect(x-.5,y-.5,2,2);
      light(c,x+.5,y+.5,5,'148,218,255',.52);
    }
  }
  return sheet;
}

function dustLane(c, orbit, index, dust, seconds) {
  const r=orbit.radius;
  c.save();
  c.rotate(orbit.bank);c.scale(1,orbit.tilt);
  const tint=index===1?'#ffe4b0':'#89caff';
  disc(c,0,0,r*1.09,stops(c.createRadialGradient(0,0,r*.91,0,0,r*1.09),[
    [0,tint+'00'],[.4,tint+'09'],[.5,tint+'18'],[.59,tint+'0a'],[1,tint+'00']
  ]));
  for(const [layer,sheet] of dust.entries()){
    const half=r*sheet.width/560;
    c.save();
    c.rotate(index*2.43+seconds*orbit.speed*(layer===0?.101:.073));
    c.globalAlpha=layer===0?.92:.62;
    c.drawImage(sheet,-half,-half,2*half,2*half);
    c.restore();
  }
  c.restore();
}

function corona(c,t) {
  c.save();c.globalCompositeOperation='screen';
  light(c,0,0,.66,'0,101,255',.7);
  light(c,0,0,.41,'50,202,255',.84);
  for(let i=0;i<3;i++){
    const a=t*(.29+i*.07)+i*2.07;
    const x=CORE*cos(a),y=CORE*sin(a);
    light(c,x,y,.12,'74,200,255',.49);
  }
  const rnd=random(713);
  c.beginPath();
  for(let i=0;i<200;i++){
    const a=tau*rnd()+t*.025, reach=CORE+.007+rnd()**3*.08;
    c.moveTo(CORE*cos(a),CORE*sin(a));c.lineTo(reach*cos(a),reach*sin(a));
  }
  c.strokeStyle='#95efff39';c.lineWidth=.0017;c.stroke();
  c.restore();
}

function space(c) {
  const rng=random(811);
  c.save();
  c.rotate(-.59);c.globalCompositeOperation='screen';
  for(let i=0;i<135;i++){
    const x=rng()*3.6-1.8, y=(rng()+rng()-1)*.28+.13*sin(x*5);
    light(c,x,y,.05+rng()*.23, x<0?'28,90,210':'95,74,190',.035+rng()*.115);
  }
  for(let i=0;i<1800;i++){
    const x=rng()*3.5-1.75, y=(rng()+rng()-1)*.52+.13*sin(x*5);
    disc(c,x,y,.0006+rng()**4*.0028,i%5?'#c2d9ff78':'#ffe0aab5');
  }
  c.restore();
}

function orbitGuide(c, orbit, index, t) {
  c.save();c.rotate(orbit.bank);
  c.beginPath();c.ellipse(0,0,orbit.radius,orbit.radius*orbit.tilt,0,0,tau);
  c.lineWidth=.0024;c.strokeStyle=['#6db9e05f','#96d3fa6a','#bae0ff71'][index];c.stroke();
  c.restore();
  if(t===null)return;
  const angle=t*.137*orbit.speed+PHASES[index];
  for(let j=0;j<2;j++){
    const a=angle+j*PI;
    const p=orbitPoint(orbit,a), q=orbitPoint(orbit,a-.72);
    const trail=stops(c.createLinearGradient(q.x,q.y,p.x,p.y),
      [[0,'#abe3ff00'],[1,COLORS[index*2+j]+'db']]);
    c.save();c.rotate(orbit.bank);c.beginPath();
    c.ellipse(0,0,orbit.radius,orbit.radius*orbit.tilt,0,a-.72,a);
    c.lineWidth=.005;c.strokeStyle=trail;c.stroke();c.restore();
  }
}
function sky(c) {
  space(c);
  const rng=random(5987);
  light(c,0,0,1.25,'0,104,245',.36);
  for(let i=0;i<540;i++){
    const a=rng()*tau, r=.43+sqrt(rng())*.84;
    const x=r*cos(a), y=r*sin(a);
    if(i%39===0) glint(c,x,y,.009+rng()*.014,'156,229,255');
    else disc(c,x,y,.0009+rng()**3*.004,i%3?'#bbe9ff90':'#ffdfaeb5');
  }
}

// Static sky and cloud base are cached per surface. The map supplies
// its own interactive satellites and fixed planes.
export function spherePainter(canvas, makeCanvas) {
  const c=canvas.getContext('2d');
  if (!c) return null;
  let texture, stars, dust;
  return function paint({x,y,radius,t=0,state='idle',energy=0,map=false,rotate=true,orbits=ORBITS,active=-1,orbitTime=t,onPositions}) {
    const pixelRadius=radius;
    if(!texture) texture=clouds(makeCanvas(pixelRadius<200?192:316));
    if(!stars) {
      stars=makeCanvas(min(1400,max(400,Math.ceil(pixelRadius*2.5))));
      const s=stars.getContext('2d'), unit=stars.width/2.6;
      s.setTransform(unit,0,0,unit,stars.width*.5,stars.width*.5); sky(s);
    }
    c.clearRect(0,0,canvas.width,canvas.height);
    c.save();c.translate(x,y);c.scale(radius,radius);
    c.drawImage(stars,-1.3,-1.3,2.6,2.6);
    const clock=rotate?t:0;
    const {rings,size}=pulsePose(clock,energy);
    const time=rotate?orbitTime:0;
    const points=map?[]:shortcutPositions(orbits,time);
    const lift=map?0:.014*sin(clock*1.13);
    if (!dust) dust=[grains(makeCanvas,163,.023),grains(makeCanvas,459,.085)];
    orbits.forEach((orbit,i)=>{
      dustLane(c,orbit,i,dust,clock);
      orbitGuide(c,orbit,i,map?null:time);
    });
    c.save();c.translate(0,lift);
    c.save();c.scale(size/CORE,size/CORE);corona(c,clock);c.restore();
    rings.forEach(ring=>drawHalf(c,ring,false,ring.bank,clock));
    drawCore(c,texture,state==='thinking'?clock*1.5:clock,size,state,energy);
    rings.forEach(ring=>drawHalf(c,ring,true,ring.bank,clock));
    c.restore();
    for(const point of points)drawShortcut(c,point,active===point.id);
    onPositions?.(points);
    c.restore();
  };
}

// Public and native surfaces share only the painting and clock. State,
// controls and any interactive satellite positions belong to the host.
export function mountSphere(canvas, frameState) {
  const paint=spherePainter(canvas, size => {
    const layer=document.createElement('canvas');
    layer.width=layer.height=size;
    return layer;
  });
  if(!paint) return null;
  let raf=0, last=null, visible=false, elapsed=0, orbitTime=0, stopped=false;
  let width=0, height=0, dpr=1;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  function render(now, force=false) {
    raf=0;
    if(stopped || !visible || !width || !height || document.hidden) { last=null; return; }
    const frame=frameState(width,height);
    if(!frame) { last=null; return; }
    const moving=frame.live && !reduce.matches && document.hasFocus();
    if(moving) raf=requestAnimationFrame(render);
    if(!force && last!==null && now-last<32) return;
    if(moving && last!==null) {
      const delta=min(.08,max(0,(now-last)*.001));
      elapsed+=delta;
      if(!frame.holdOrbs) orbitTime+=delta;
    }
    last=moving?now:null;
    const level=Number.isFinite(frame.energy)?max(0,min(1,frame.energy)):0;
    paint({...frame,orbitTime:reduce.matches?0:orbitTime,energy:reduce.matches?0:level, t:reduce.matches?0:elapsed,
      x:frame.x*dpr,y:frame.y*dpr,radius:frame.radius*dpr});
  }
  function sync() {
    cancelAnimationFrame(raf);
    render(performance.now(),true);
  }
  const resize=new ResizeObserver(([entry])=>{
    width=entry.contentRect.width; height=entry.contentRect.height;
    if(width && height) {
      // Bound fill rate even on high-density phones and wide monitors.
      dpr=min(devicePixelRatio || 1,2,1100/max(width,height));
      canvas.width=max(1,Math.round(width*dpr));
      canvas.height=max(1,Math.round(height*dpr));
    }
    sync();
  });
  const visibility=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    sync();
  });
  resize.observe(canvas);visibility.observe(canvas);
  const events=[[window,'focus'],[window,'blur'],[document,'visibilitychange'],[reduce,'change']];
  events.forEach(([target,event])=>target.addEventListener(event,sync));
  return {sync, destroy(){
    stopped=true;cancelAnimationFrame(raf);resize.disconnect();visibility.disconnect();
    events.forEach(([target,event])=>target.removeEventListener(event,sync));
  }};
}
