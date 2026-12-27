/**
 * Everything made of stars, on one see-through WebGL 2 canvas over the night:
 * the tens of thousands that become each shape, her body, and the globes.
 * Places and sizes are CSS pixels. This file knows nothing about the page.
 */
import { expressionOf } from "./athena-head.mjs";
import { AIR, BODY, BODY_VERTEX, ECHO, HEAD, STATUE, createEcho, drawRelief, gatherStars, groundOf, reliefMesh } from "./statue.mjs";
import { BLUR, BRIGHT, GLOW, SCREEN_VERTEX } from "./glow.mjs";

const STAR_VERTEX = `#version 300 es
in vec4 here,there,luck;in vec3 hueHere,hueThere;
uniform mat3 turn[2];uniform vec4 place[2],kind[2];uniform vec3 focus[2],tint;uniform vec2 screen,fade,wall;uniform sampler2D echo;
uniform float mixed,time,size,energy,power,wake,kept;
out vec3 color;${HEAD}
// place: centre x, y, scale, how much depth shows. kind: is it her, how brightly
// it is shown, radius of a solid globe, float.
// lock_ is her hair: how much of a star is in it, and which strand, and then how large the star is.
vec4 spot(vec4 home,int i,out float light,out vec3 lock_){
 vec3 at=home.xyz;light=home.w;lock_=vec3(0.,0.,1.);
 float phase=luck.x*6.2832;
 float twinkle=.62+.38*sin(time*(1.1+2.6*luck.z)+phase*3.);
 if(kind[i].x>.5){
  {
   vec2 uv=vec2(at.x/${STATUE.aspect.toFixed(5)}+.5,.5-at.y);
   float reach=distance((uv-vec2(${STATUE.heart}))*vec2(${STATUE.aspect.toFixed(5)},1.),vec2(0.));
   float heard=texture(echo,vec2(reach/.72,.5)).r;
   vec3 away=normalize(vec3(at.xy*vec2(1.,.25),.12+at.z));
   at+=vec3(sin(time*.7+phase),cos(time*.6+phase*1.7),sin(time*.5+phase*2.3))*.0016;
   at+=away*heard*heard*(.010+.035*luck.y*luck.y);
   float loose=step(.94,luck.z)*smoothstep(.24,.5,uv.y),life=fract(luck.w+time*(.05+.05*luck.y)),bend=phase+time*.25+life*2.;
   at+=loose*life*vec3(sin(bend)*.16+away.x*.10,.20*life-.02,cos(bend)*.16);
   light*=mix(1.,sin(life*3.1416),loose)*(1.+1.1*energy+1.6*heard*heard)*(1.-smoothstep(fade.x-.05,fade.y-.01,uv.y));
   vec2 own=uv;float hair;
 float strand=floor(luck.z*64.);hair=step(fract(luck.y*31.7+luck.x*7.3),.09);float down=fract(luck.w+time*.018);
 float side=mod(strand,2.)*2.-1.,which=fract(strand*.618);
 // From the parting, over the waves at her temple, then loose past her shoulder.
 float over=smoothstep(0.,.34,down),fall=max(0.,down-.26)/.74;
 vec3 lock=vec3(.0033+side*(.008+(.038+.014*which)*sin(over*1.5708)),.5-.058-.012*which-(.050+.020*which)*over*over,mix(.062,.004-.04*which,over));
 lock.x+=side*(.042+.062*which)*pow(fall,.7)+sin(down*11.-time*(.8+.3*which)+strand*.35)*.012*sqrt(down)*(1.+.8*energy);
 lock.y-=(.12+.17*which)*fall-.010*sin(time*.4+strand)*fall;
 lock.z-=.05*fall;lock+=(vec3(luck.x,fract(luck.x*17.),fract(luck.x*41.))-.5)*vec3(.0024,.0024,.006);
 at=mix(headed(swayed(at,own),skull(own)*(1.-throat(own))),headed(lock,1.-smoothstep(.138,.182,mix(.09,.17,down))),hair);
   light=mix(light,home.w*(1.+1.1*energy)*smoothstep(.34,.60,down)*(1.-smoothstep(.62,1.,down))*.7,hair);
   // Her stars are few and fine, and one in twenty is a spark. A small Athena shows fewer still, so she never turns to snow.
   float spark=step(.955,fract(luck.x*7.13+luck.z*3.7)),grain=2.*pow(luck.y,9.);
   light*=mix(.62,2.1,spark*(.55+.45*twinkle))*step(float(gl_VertexID),kept);
   lock_=vec3(hair,which,mix(1.,.62,step(uv.y,.150))*(.62+.9*spark+grain)/(.72+grain));
   // Once she is awake, stars fill her hair and crown. Fewer lie over her features, so she reads clearly.
   float still=(1.-hair)*wake;
   light*=1.-.50*still*(1.-smoothstep(.7,1.35,length((uv-vec2(.503,.098))/.040)));
   light*=1.+.35*still*(1.-smoothstep(.135,.165,uv.y))*step(.43,uv.x);
  }
  at=turn[i]*at;at.y+=kind[i].w;
 }else{
  at=turn[i]*(at-focus[i]);
  if(at.z<0.&&length(at.xy)<kind[i].z)light=0.;
  if(kind[i].z>0.)light*=smoothstep(.04,.34,at.z);   // towards the edge of a globe its points crowd into a dotted line, so they fade there
  light*=1.-smoothstep(1.2,1.4,at.z*place[i].w);   // what you fly past is gone
 }
 light*=twinkle*kind[i].y;
 float near=${STATUE.eye.toFixed(2)}/(${STATUE.eye.toFixed(2)}-clamp(at.z*place[i].w,-4.,1.4));
 float x=place[i].x+at.x*place[i].z*near;light*=smoothstep(wall[i]-70.,wall[i]+40.,x);   // no star behind the words
 return vec4(x,place[i].y-at.y*place[i].z*near,kind[i].x>.5?-at.z*.5-.004:-.6,near);
}
void main(){
 float a,b;vec3 p,q;vec4 from=spot(here,0,a,p),to=spot(there,1,b,q);
 // They leave a few at a time and travel on a curve.
 float t=clamp((mixed*1.55-luck.x*.55),0.,1.);t=t*t*(3.-2.*t);
 float mid=sin(t*3.1416);
 vec4 at=mix(from,to,t);
 vec2 way=to.xy-from.xy;float reach=min(screen.x,screen.y);
 at.xy+=vec2(-way.y,way.x)*mid*(luck.y-.35)*.55+vec2(cos(luck.w*6.28+t*3.),sin(luck.w*6.28+t*3.))*mid*reach*(.05+.22*luck.z*luck.z);
 gl_Position=vec4(at.x/screen.x*2.-1.,1.-at.y/screen.y*2.,at.z,1.);
 vec3 old=mix(hueHere,mix(vec3(.30,.80,1.),vec3(1.,.83,.52),step(.82,p.y)),p.x),new_=mix(hueThere,mix(vec3(.30,.80,1.),vec3(1.,.83,.52),step(.82,q.y)),q.x);
 color=mix(mix(old,new_,t),tint,.22)*mix(a,b,t)*(1.+mid*1.3)*power;
 gl_PointSize=size*mix(p.z,q.z,t)*(.72+2.*pow(luck.y,9.)+.5*mid)*at.w;
}`;
const STAR = `#version 300 es
precision mediump float;in vec3 color;out vec4 paint;
void main(){float d=length(gl_PointCoord-.5)*2.;
 vec3 light=min(vec3(1.),color*max(0.,exp(-d*d*4.5)-.011));
 paint=vec4(light,max(light.r,max(light.g,light.b)));}`;

/** How wide the column of light around her is, in her heights. */
const COLUMN = .8;

const GLOBE_VERTEX = `#version 300 es
in vec2 p;uniform vec2 screen;uniform vec4 place;out vec2 q;
void main(){q=p*place.w;vec2 at=place.xy+vec2(q.x,-q.y)*place.z;gl_Position=vec4(at.x/screen.x*2.-1.,1.-at.y/screen.y*2.,0.,1.);}`;
// kind 0 Earth, 1 a planet, 2 the Sun, 3 a planet with rings
const GLOBE = `#version 300 es
precision highp float;in vec2 q;out vec4 paint;
uniform sampler2D day,night;uniform mat3 stance;uniform vec3 sun;uniform float kind,shown,time,edge;
vec4 wrap(sampler2D map,vec3 b){
 float u=atan(b.x,b.z)/6.28318+.5,w=fract(u+.5)-.5,v=.5-asin(clamp(b.y,-1.,1.))/3.14159;
 float x=fwidth(u)<=fwidth(w)+1e-5?u:w;vec2 at=vec2(x,v);return textureGrad(map,vec2(u,v),dFdx(at),dFdy(at));}
void main(){
 float r=length(q);vec3 c=vec3(0.);float a=0.;
 float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(q,z);
 float inside=1.-smoothstep(1.-edge,1.,r);
 if(kind>1.5&&kind<2.5){
  if(r<1.){vec3 s=wrap(day,transpose(stance)*n).rgb;c=s*(.75+.55*z)*vec3(1.35,1.12,.85);c=mix(vec3(1.,.72,.35),c,smoothstep(0.,.5,z));a=inside;c*=inside;}
  float d=max(0.,r-1.),ray=.8+.2*sin(atan(q.y,q.x)*9.+time*.3)*sin(atan(q.y,q.x)*5.-time*.2);
  float glow=(exp(-d*5.)*.75+exp(-d*1.6)*.16*ray)*(1.-smoothstep(2.5,4.,r))*(1.-inside);
  c+=vec3(1.,.72,.38)*glow;a=max(a,glow);
 }else{
  if(r<1.){
   vec3 b=transpose(stance)*n;vec3 map=wrap(day,b).rgb;float lit=dot(n,sun);
   if(kind<.5){
    float up=smoothstep(-.12,.28,lit);vec3 dark=wrap(night,b).rgb;
    // The night side fades towards the edge, where it is seen through the most air. Ice and lights there used to stand as a dotted line, which the old glow hid.
    float deep=smoothstep(.02,.34,z);vec3 lights=vec3(1.7,1.22,.66)*smoothstep(.10,.75,dark.r*1.15-dark.b*.35)*1.5*deep;
    // The photographed oceans are nearly black. Here they are as blue as they look from orbit.
    float sea=(1.-smoothstep(.05,.13,map.g))*smoothstep(.0,.05,map.b-map.r);
    vec3 bright=pow(map,vec3(.82))*1.22+sea*vec3(.012,.085,.20);
    c=bright*(.12+1.25*max(lit,0.))*up+lights*(1.-up)*1.6+map*vec3(.06,.10,.17)*(1.-up)*1.5*deep;
    c+=vec3(1.,.85,.62)*sea*pow(max(dot(reflect(-sun,n),vec3(0.,0.,1.)),0.),60.)*.38;
    c+=vec3(1.,.42,.16)*exp(-(lit-.03)*(lit-.03)*169.)*.05;
    float rim=pow(1.-z,2.6);c+=vec3(.25,.62,1.)*rim*(.14+.62*smoothstep(-.3,.6,lit));
   }else{c=map*(.05+1.15*max(lit,0.));c+=vec3(.4,.7,1.)*pow(1.-z,3.)*.10;}
   a=inside;c*=inside;
  }
  // The air: a soft blue glow round the day side, pale at the ground and deeper blue further out, and none round the night side. As the app draws it.
  if(kind<.5){float d=max(0.,r-1.),side=smoothstep(-.22,.32,dot(q/max(r,.001),sun.xy));
   float glow=(.6*exp(-d/.016)+.4*exp(-d/.07))*side*(1.-inside)*(1.-smoothstep(1.3,1.7,r));c+=mix(vec3(.42,.72,1.),vec3(.10,.36,1.),smoothstep(0.,.035,d))*glow;a=max(a,glow);}
  if(kind>2.5){
   vec3 up=stance[1];float deep=-dot(q,up.xy)/(abs(up.z)<.02?.02:up.z);float far=length(vec3(q,deep));
   if(far>1.24&&far<2.27&&(r>=1.||deep>z)){
    vec4 ring=texture(night,vec2((far-1.24)/1.03,.5));float full=ring.a*smoothstep(1.24,1.27,far)*(1.-smoothstep(2.24,2.27,far));
    // The planet's shadow falls across them.
    vec3 at=vec3(q,deep);float along=dot(at,sun);float shade=along<0.&&length(at-sun*along)<1.?.12:1.;
    vec3 k=ring.rgb*1.05*shade;c=mix(c,k,full);a=max(a,full);
   }
  }
 }
 paint=vec4(c,clamp(a,0.,1.))*shown;
}`;
// The night sky behind a scene: the Milky Way as the Gaia spacecraft counted it, and every star the eye can see,
// each where it stands and in its own colour. place: where the scene's middle is, how far away the sky is drawn
// (in pixels, the focal length), and the star time, which turns the sky over the Earth.
const SKY_SEEN = `uniform vec4 box;uniform vec2 screen;
// Where the sky may show: inside the box, and gone before the words begin.
float seen(vec2 at){
 float l=box.x<8.?1.:smoothstep(box.x-30.,box.x+300.,at.x),b=box.w>screen.y-8.?1.:1.-smoothstep(box.w-110.,box.w+6.,at.y);
 return l*b;}`;
const SKY_VERTEX = `#version 300 es
in vec2 p;uniform vec2 screen;out vec2 at;
void main(){at=vec2(p.x*.5+.5,.5-p.y*.5)*screen;gl_Position=vec4(p,0.,1.);}`;
const SKY = `#version 300 es
precision highp float;in vec2 at;out vec4 paint;
uniform sampler2D band;uniform mat3 stance;uniform vec4 place;uniform float shown,strength,veil;${SKY_SEEN}
void main(){
 vec3 b=transpose(stance)*normalize(vec3(at.x-place.x,place.y-at.y,-place.z));
 float u=(atan(b.x,b.z)+place.w)/6.2831853,w=fract(u+.5)-.5,v=.5-asin(clamp(b.y,-1.,1.))/3.1415927;
 vec2 q=vec2(fwidth(u)<=fwidth(w)+1e-5?u:w,v);
 vec3 c=pow(textureGrad(band,vec2(u,v),dFdx(q),dFdy(q)).rgb,vec3(2.2));
 // Faint where the stars are few, and the bright heart rounds off instead of burning out.
 c*=(.05+1.15*dot(c,vec3(.3333)))*strength;c=pow(1.-exp(-c*1.15),vec3(.4545));
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
 float m=seen(at)*shown;paint=vec4(max(c,0.)*m,veil*m);}`;
const SKY_STAR_VERTEX = `#version 300 es
in vec4 star;in vec3 hue;uniform mat3 stance;uniform vec4 place;uniform float shown,ratio;out vec3 color;${SKY_SEEN}
void main(){
 float c=cos(place.w),s=sin(place.w);vec3 d=stance*vec3(star.x*c-star.z*s,star.y,star.z*c+star.x*s);
 vec2 at=place.xy+place.z*vec2(d.x,-d.y)/max(-d.z,.05);
 // The eye squeezes brightness: five magnitudes are a hundred times the light and look like ten.
 float peak=min(2.5,1.9*pow(star.w,.58));
 color=hue*pow(1.-exp(-1.6*peak),.4545)*seen(at)*shown*step(d.z,-.12);
 gl_Position=vec4(at.x/screen.x*2.-1.,1.-at.y/screen.y*2.,0.,1.);
 gl_PointSize=(3.6+3.4*sqrt(min(2.,star.w)))*max(1.,ratio);}`;
/** A star's colour from its B-V index: blue-white at -0.3, white near 0.3, orange at 1.5. Kept gentle, as the eye sees it. */
function starColour(index) {
  const bv = Math.max(-.4, Math.min(2, index)), t = 46 * (1 / (.92 * bv + 1.7) + 1 / (.92 * bv + .62));
  const rgb = [t <= 66 ? 255 : 329.7 * Math.max(t - 60, 1) ** -.1332, t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * Math.max(t - 60, 1) ** -.0755, t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(Math.max(t - 10, 1)) - 305].map(n => Math.max(0, Math.min(255, n)));
  const most = Math.max(...rgb); return rgb.map(n => .45 + .55 * n / most);
}
// A month as a tunnel of light: a ring a day, a stream of light along each source's side, and a glass orb for
// every post. They are placed exactly as the stars of that shape are.
const TUBE_HEAD = `uniform mat3 turn;uniform vec4 place;uniform vec3 focus;uniform vec2 screen;uniform float wall,shown;
// Where a point of the month is on the page (x, y), how near it is (z), and how large things are there (w).
vec4 lies(vec3 p){vec3 at=turn*(p-focus);float near=${STATUE.eye.toFixed(2)}/(${STATUE.eye.toFixed(2)}-clamp(at.z*place.w,-4.,1.4));
 return vec4(place.x+at.x*place.z*near,place.y-at.y*place.z*near,at.z*place.w,near);}
// Nothing shines behind the words, and what you fly past is gone.
float kept(vec4 at){return smoothstep(wall-70.,wall+40.,at.x)*(1.-smoothstep(1.2,1.4,at.z))*shown;}
vec4 onPage(vec2 at){return vec4(at.x/screen.x*2.-1.,1.-at.y/screen.y*2.,0.,1.);}`;
// A ring is a hair wide at any distance: it is widened on the page, not in the month.
const RING_VERTEX = `#version 300 es
in vec2 bend;in vec4 ring,hue;uniform float ratio;out vec3 color;out vec2 edge;${TUBE_HEAD}
void main(){
 float a=bend.x;vec4 here=lies(vec3(cos(a)*ring.y,sin(a)*ring.y,ring.x)),next=lies(vec3(cos(a+.03)*ring.y,sin(a+.03)*ring.y,ring.x));
 vec2 along=next.xy-here.xy;along/=max(length(along),1e-4);float half_=ring.z+.75/ratio;
 gl_Position=onPage(here.xy+vec2(-along.y,along.x)*bend.y*half_);
 color=hue.rgb*hue.a*kept(here)*mix(.5,1.,smoothstep(.55,1.25,here.w));edge=vec2(bend.y,1.)*half_*ratio;}`;
const RING = `#version 300 es
precision mediump float;in vec3 color;in vec2 edge;out vec4 paint;
void main(){paint=vec4(color*clamp(edge.y-abs(edge.x),0.,1.),0.);}`;
const STREAM_VERTEX = `#version 300 es
in vec3 at;in vec2 flank;in vec3 tint;out vec3 color,lane;${TUBE_HEAD}
void main(){vec4 here=lies(at);gl_Position=onPage(here.xy);color=tint*kept(here);lane=vec3(flank,at.z);}`;
const STREAM = `#version 300 es
precision mediump float;in vec3 color,lane;out vec4 paint;uniform float time;
void main(){float across=1.-abs(lane.x),body=across*across,core=body*body,flow=.5+.5*sin(lane.z*18.-time*1.5);
 paint=vec4(color*(.03*body+lane.y*(.16*body+.62*core)*(.7+.3*flow)),0.);}`;
// look: its colour, and whether it is the chosen one. more: how much of it is kept, the width of its edge, its own beat.
const ORB_VERTEX = `#version 300 es
in vec2 p;in vec4 orb,look;uniform float ratio;out vec2 q;out vec4 tone;out vec3 more;${TUBE_HEAD}
void main(){vec4 here=lies(orb.xyz);float r=orb.w*place.z*here.w;q=p*2.6;
 gl_Position=onPage(here.xy+vec2(q.x,-q.y)*r);tone=look;more=vec3(kept(here),1.5/max(1.5,r*ratio),fract(orb.x*7.31+orb.y*3.17));}`;
const ORB = `#version 300 es
precision highp float;in vec2 q;in vec4 tone;in vec3 more;out vec4 paint;uniform float time;
void main(){
 float r=length(q),chosen=tone.a;vec3 tint=tone.rgb;
 // A soft light around it.
 vec3 c=tint*exp(-max(0.,r-1.)*3.)*(.24+.4*chosen)*(1.-smoothstep(1.9,2.6,r));float a=0.;
 if(r<1.){
  vec3 n=vec3(q,sqrt(1.-r*r)),back=reflect(vec3(0.,0.,-1.),n);float rim=pow(1.-n.z,2.2),core=pow(n.z,2.6);
  float day=.55+.45*dot(n,normalize(vec3(-.35,.75,.55))),beat=.94+.06*sin(time*1.3+more.z*6.28),lit=mix(1.,1.7,chosen);
  vec3 g=tint*(.16+.6*core*day+1.5*rim)*beat*lit+mix(tint,vec3(1.),.7)*pow(core,5.)*(.6+.4*chosen);
  g+=vec3(1.)*(pow(max(dot(back,normalize(vec3(-.4,.8,.5))),0.),48.)*.9+pow(max(dot(back,normalize(vec3(.5,-.6,.4))),0.),14.)*.12);
  // Glass: clear in the middle, bright at the edge. The chosen one is full of light.
  float glass=mix(.38+.22*core+.3*chosen,1.,rim),inside=1.-smoothstep(1.-more.y,1.,r);
  c=mix(c,min(g,vec3(1.))*glass,inside);a=glass*inside;
 }
 paint=vec4(c,a)*more.x;}`;
function build(gl, vertex, fragment) {
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program) || gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)).join() || "shader");
  const slots = new Map();
  return { program, shape: gl.createVertexArray(), at(name) { if (!slots.has(name)) slots.set(name, gl.getUniformLocation(program, name)); return slots.get(name); } };
}

/** Read a picture. It is fetched, so its pixels may be used wherever the page is shown. */
export async function picture(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`${url}: ${reply.status}`);
  return createImageBitmap(await reply.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
}
export function pixels(image, width, height) {
  const page = document.createElement("canvas");
  page.width = width; page.height = height;
  const pen = page.getContext("2d", { willReadFrequently: true });
  pen.drawImage(image, 0, 0, width, height);
  return pen.getImageData(0, 0, width, height).data;
}

/** Resolves to null when the browser has no WebGL 2. */
export async function createSpace(canvas, { count, detail = 1 }) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const [painting, form, relief, fine] = await Promise.all(["launch", "surface", "relief", "face"].map(name => picture(`./assets/goddess/athena-${name}.webp`)));
  const body = build(gl, BODY_VERTEX, BODY), dust = build(gl, STAR_VERTEX, STAR);
  const [bright, blur, glow, air] = [BRIGHT, BLUR, GLOW, AIR].map(paint => build(gl, SCREEN_VERTEX, paint));
  const globe = build(gl, GLOBE_VERTEX, GLOBE), sky = build(gl, SKY_VERTEX, SKY), skyStar = build(gl, SKY_STAR_VERTEX, STAR);
  const ring = build(gl, RING_VERTEX, RING), stream = build(gl, STREAM_VERTEX, STREAM), orb = build(gl, ORB_VERTEX, ORB);

  const store = data => { const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return buffer; };
  const point = (kit, name, buffer, size) => { const slot = gl.getAttribLocation(kit.program, name); if (slot < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 0, 0); };
  const columns = Math.round(160 * detail), rows = Math.round(240 * detail);
  const mesh = reliefMesh(pixels(relief, columns, rows), pixels(painting, columns, rows), columns, rows);
  gl.bindVertexArray(body.shape); point(body, "spot", store(mesh.spots), 3);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.cells, gl.STATIC_DRAW);
  const square = store(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  for (const kit of [globe, bright, blur, glow, air, sky, orb]) { gl.bindVertexArray(kit.shape); point(kit, "p", square, 2); }
  /** A number for each ring or orb, not for each corner of it. `from` and `step` are counted in numbers. */
  const each = (kit, name, buffer, size, step, from) => { const slot = gl.getAttribLocation(kit.program, name); if (slot < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, size, gl.FLOAT, false, step * 4, from * 4); gl.vertexAttribDivisor(slot, 1); };
  const tube = { rings: 0, cells: 0, orbs: null, list: null, order: [], sorted: gl.createBuffer() }, AROUND = 144;
  { const bend = new Float32Array((AROUND + 1) * 4); for (let i = 0; i <= AROUND; i++) bend.set([i / AROUND * 6.2831853, -1, i / AROUND * 6.2831853, 1], i * 4); gl.bindVertexArray(ring.shape); point(ring, "bend", store(bend), 2); }
  const [w0, h0] = [512, 768], stars = gatherStars({ width: w0, height: h0, skin: pixels(painting, w0, h0), form: pixels(form, w0, h0), relief: pixels(relief, w0, h0) }, count);
  const luck = store(stars.luck);
  // Small pictures the glow is worked out in.
  const layers = {};
  function layer(name, w, h) {
    const kept = layers[name]; w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (kept?.w === w && kept.h === h) return kept;
    if (kept) { gl.deleteTexture(kept.map); gl.deleteFramebuffer(kept.frame); }
    const map = gl.createTexture(), frame = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return layers[name] = { map, frame, w, h };
  }
  /** Fill a layer, or the page when there is none, from another. */
  function pass(kit, into, from, set = () => {}) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, into?.frame ?? null); gl.viewport(0, 0, into?.w ?? canvas.width, into?.h ?? canvas.height);
    gl.useProgram(kit.program); gl.bindVertexArray(kit.shape);
    if (from) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, from.map); gl.uniform1i(kit.at("map"), 5); }
    set(kit); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  function texture(image, { repeat = false } = {}) {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  }
  const skin = texture(painting), surface = texture(form), finer = texture(fine), sound = gl.createTexture(), echo = createEcho();
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, sound); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
  gl.useProgram(body.program); ["skin", "form", "echo"].forEach((name, unit) => gl.uniform1i(body.at(name), unit)); gl.uniform1i(body.at("fine"), 8);
  gl.useProgram(dust.program); gl.uniform1i(dust.at("echo"), 2);
  gl.useProgram(globe.program); gl.uniform1i(globe.at("day"), 3); gl.uniform1i(globe.at("night"), 4);
  gl.useProgram(sky.program); gl.uniform1i(sky.at("band"), 9);
  const heavens = { band: null, stars: 0 };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let width = 1, height = 1, ratio = 1, lost = false;
  canvas.addEventListener("webglcontextlost", event => { event.preventDefault(); lost = true; });
  const bindMap = (unit, map) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, map); };

  /** How she holds herself, for every shader that draws a part of her. */
  function hold(kit, { face, arms }, seconds) {
    const free = .45;   // the painted head has no far side to show, so it turns less
    gl.uniform3f(kit.at("head"), face.yaw * free, face.pitch * free, face.roll); gl.uniform2f(kit.at("arms"), ...arms); gl.uniform1f(kit.at("flow"), seconds);
  }

  return {
    get lost() { return lost; }, stars, texture, hear: echo.hear,
    shape: ({ at, hue }) => ({ at: store(at), hue: store(hue) }),
    /** Start a frame on an empty page. */
    begin({ width: w, height: h, sharpness }) {
      width = w; height = h; ratio = sharpness;
      const x = Math.max(1, Math.round(w * ratio)), y = Math.max(1, Math.round(h * ratio));
      if (canvas.width !== x || canvas.height !== y) { canvas.width = x; canvas.height = y; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, x, y); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
    },
    /** Everything bright glows. */
    finish(much) {
      const [x, y] = [canvas.width, canvas.height], whole = layer("whole", x, y);
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, whole.map); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, x, y);
      gl.disable(gl.BLEND);
      const soften = (name, from, share, first) => {
        const one = layer(name, x * share, y * share), two = layer(`${name}-2`, x * share, y * share);
        pass(bright, one, from, kit => { gl.uniform2f(kit.at("step1"), .5 / one.w, .5 / one.h); gl.uniform1f(kit.at("floor1"), first ? .42 : -.45); });
        pass(blur, two, one, kit => gl.uniform2f(kit.at("step1"), 1 / one.w, 0)); pass(blur, one, two, kit => gl.uniform2f(kit.at("step1"), 0, 1 / one.h));
        pass(blur, two, one, kit => gl.uniform2f(kit.at("step1"), 2 / one.w, 0)); pass(blur, one, two, kit => gl.uniform2f(kit.at("step1"), 0, 2 / one.h));
        return one;
      };
      const near = soften("near", whole, .25, true), wide = soften("wide", near, 1 / 16, false);
      // Screened on, so light never burns her face out.
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ONE, gl.ONE);
      pass(glow, null, null, kit => { bindMap(5, near.map); bindMap(6, wide.map); gl.uniform1i(kit.at("near1"), 5); gl.uniform1i(kit.at("wide"), 6); gl.uniform1f(kit.at("much"), much); });
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    },
    /** Her glass, marble and gold. `wake` spreads from her heart, 0 to 1. `dusk` is how dark the night is made right behind her,
     *  `zoom` whether she is seen close up (1), with the gold ring behind her crown, `speech` how her lips move (advanceSpeech)
     *  and `column` how wide her light may be, in her own heights, where words stand beside her. */
    body({ middle, tall, fade, turn, bob, wake, star, energy, tint, seconds, face, arms, voice, speech, zoom = 0, column = COLUMN, dusk = .74 }) {
      { // The light she is projected in, with the plate under her. It is drawn in a column around her as wide as the app
        // gives her, because its dark veil and its light end at the sides of that column. Slow machines get it too: without the plate she would end in nothing.
        const room = tall * column;
        gl.viewport(Math.round((middle.x - room / 2) * ratio), 0, Math.round(room * ratio), canvas.height);
        gl.useProgram(air.program); gl.bindVertexArray(air.shape); gl.uniform4f(air.at("place"), 0, 1 - middle.y / height * 2, tall / room * 2, tall / height * 2); gl.uniform3fv(air.at("tint"), tint);
        for (const [name, value] of Object.entries({ time: seconds, energy, fault: 0, wake: wake * wake, low: .5 - Math.min(1, groundOf(fade)), reach: Math.min(.318, column * .44), swirl: 0, inward: 0, ward: 0, voice, closeup: zoom, dusk })) gl.uniform1f(air.at(name), value);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.viewport(0, 0, canvas.width, canvas.height);
      }
      gl.useProgram(body.program); gl.bindVertexArray(body.shape); bindMap(0, skin); bindMap(1, surface); bindMap(8, finer); bindMap(2, sound);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, ECHO.slots, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, echo.levels);
      gl.uniformMatrix3fv(body.at("turn"), false, turn);
      gl.uniform4f(body.at("place"), middle.x / width * 2 - 1, 1 - middle.y / height * 2, tall / width * 2, tall / height * 2);
      gl.uniform3f(body.at("lens"), STATUE.eye, bob, 0); gl.uniform3fv(body.at("tint"), tint); gl.uniform2f(body.at("fade"), ...fade);
      gl.uniform3f(body.at("key"), -.24, .40, .885); gl.uniform3f(body.at("star"), (star.x - middle.x) / tall, (middle.y - star.y) / tall, .24);
      for (const [name, value] of Object.entries({ time: seconds, energy, swirl: 0, fault: 0, ward: 0, inward: 0, dots: ratio, wake, glow: .85 + 2.2 * energy, voice: Math.min(1, voice), lids: face.lids, lifted: Math.max(...arms) })) gl.uniform1f(body.at(name), value);
      const mood = expressionOf({ seconds, voice: speech?.voice ?? 0, bright: speech?.bright, state: speech?.voice ? "speaking" : "standby", lids: face.lids });
      gl.uniform4f(body.at("mood"), mood.smile, mood.lift, mood.frown, mood.care); gl.uniform3f(body.at("speech"), mood.open, mood.wide, mood.round);
      hold(body, { face, arms }, seconds); gl.uniform2f(body.at("gaze"), face.gaze.x, face.gaze.y);
      drawRelief(gl, mesh); gl.disable(gl.DEPTH_TEST);
    },
    /** The stars, part of the way from one shape to another. `tall` is her height where one of the shapes is her; close up fewer of them lie over her. */
    dust({ from, to, mixed, seconds, energy, tint, fade, share = 1, size, power = 1.5, face, arms, wake = 0, zoom = 0, tall = 1000 }) {
      gl.useProgram(dust.program); gl.bindVertexArray(dust.shape); bindMap(2, sound);
      point(dust, "here", from.shape.at, 4); point(dust, "hueHere", from.shape.hue, 3); point(dust, "there", to.shape.at, 4); point(dust, "hueThere", to.shape.hue, 3); point(dust, "luck", luck, 4);
      gl.uniformMatrix3fv(dust.at("turn[0]"), false, [...from.turn, ...to.turn]);
      gl.uniform4fv(dust.at("place[0]"), [from, to].flatMap(s => [s.x, s.y, s.scale, s.deep ?? 1]));
      gl.uniform4fv(dust.at("kind[0]"), [from, to].flatMap(s => [s.her ? 1 : 0, s.shown ?? 1, s.solid ?? 0, s.bob ?? 0]));
      gl.uniform3fv(dust.at("focus[0]"), [from, to].flatMap(s => s.focus ?? [0, 0, 0]));
      hold(dust, { face, arms }, seconds); gl.uniform3fv(dust.at("tint"), tint); gl.uniform2f(dust.at("screen"), width, height); gl.uniform2f(dust.at("fade"), ...fade); gl.uniform2f(dust.at("wall"), from.wall ?? -1e5, to.wall ?? -1e5);
      for (const [name, value] of Object.entries({ mixed, time: seconds, size: size * ratio, energy, power: power - .5 * zoom, wake, kept: count * Math.max(.16, Math.min(1, (tall * ratio / 1000) ** 1.4) * (.55 - .19 * zoom)) })) gl.uniform1f(dust.at(name), value);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, Math.round(count * share)); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    },
    /**
     * The month it can draw. `rings` holds eight numbers a ring: how deep it lies, its radius, half its width in
     * pixels, a spare, its colour and its strength. `streams` are bands of light: places, then for each how far
     * across the band it is (-1 to 1) and how loud, colours, and the corners of their triangles. `orbs` holds eight
     * numbers a post: its place, its radius, its colour and a spare.
     */
    tube({ rings, streams, orbs }) {
      gl.bindVertexArray(ring.shape); const rows = store(rings); each(ring, "ring", rows, 4, 8, 0); each(ring, "hue", rows, 4, 8, 4); tube.rings = rings.length / 8;
      gl.bindVertexArray(stream.shape); point(stream, "at", store(streams.at), 3); point(stream, "flank", store(streams.flank), 2); point(stream, "tint", store(streams.tint), 3);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, streams.cells, gl.STATIC_DRAW); tube.cells = streams.cells.length;
      tube.orbs = orbs; tube.list = new Float32Array(orbs.length); tube.order = Array.from({ length: orbs.length / 8 }, (_, i) => i);
      gl.bindVertexArray(orb.shape); gl.bindBuffer(gl.ARRAY_BUFFER, tube.sorted); gl.bufferData(gl.ARRAY_BUFFER, tube.list, gl.DYNAMIC_DRAW); each(orb, "orb", tube.sorted, 4, 8, 0); each(orb, "look", tube.sorted, 4, 8, 4);
      gl.bindVertexArray(null);
    },
    /** The month where `spot` has its stars. `chosen` is the post that is full of light, or -1. `wide` makes the rings wider. */
    month({ spot, seconds, shown, chosen = -1 }) {
      if (!tube.orbs || shown <= 0) return;
      for (const kit of [ring, stream, orb]) {
        gl.useProgram(kit.program); gl.uniformMatrix3fv(kit.at("turn"), false, spot.turn); gl.uniform4f(kit.at("place"), spot.x, spot.y, spot.scale, spot.deep ?? 1); gl.uniform3fv(kit.at("focus"), spot.focus ?? [0, 0, 0]);
        gl.uniform2f(kit.at("screen"), width, height); gl.uniform1f(kit.at("wall"), spot.wall ?? -1e5); gl.uniform1f(kit.at("shown"), shown); gl.uniform1f(kit.at("time"), seconds); gl.uniform1f(kit.at("ratio"), ratio);
      }
      gl.useProgram(stream.program); gl.bindVertexArray(stream.shape); gl.drawElements(gl.TRIANGLES, tube.cells, gl.UNSIGNED_SHORT, 0);
      gl.useProgram(ring.program); gl.bindVertexArray(ring.shape); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (AROUND + 1) * 2, tube.rings);
      // The far orbs first, so the near ones are glass in front of them.
      const { orbs, list, order } = tube, t = spot.turn, depth = i => t[2] * orbs[i * 8] + t[5] * orbs[i * 8 + 1] + t[8] * orbs[i * 8 + 2];
      order.sort((a, b) => depth(a) - depth(b));
      order.forEach((i, k) => { list.set(orbs.subarray(i * 8, i * 8 + 7), k * 8); list[k * 8 + 7] = i === chosen ? 1 : 0; });
      gl.useProgram(orb.program); gl.bindVertexArray(orb.shape); gl.bindBuffer(gl.ARRAY_BUFFER, tube.sorted); gl.bufferSubData(gl.ARRAY_BUFFER, 0, list);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, order.length); gl.bindVertexArray(null);
    },
    /**
     * The sky it can draw. `list` is assets/sky/stars.bin: for each star its right ascension less 180, declination,
     * magnitude and colour index, each times 100, as 16-bit numbers. `band` is the picture of the Milky Way.
     */
    heavens(list, band) {
      const rows = new DataView(list), count = Math.floor(rows.byteLength / 8), star = new Float32Array(count * 4), hue = new Float32Array(count * 3), rad = Math.PI / 180;
      for (let i = 0; i < count; i++) {
        const [ra, dec, mag, bv] = [0, 2, 4, 6].map(k => rows.getInt16(i * 8 + k, true) / 100), a = (ra + 180) * rad, d = dec * rad;
        star.set([Math.cos(d) * Math.sin(a), Math.sin(d), Math.cos(d) * Math.cos(a), 10 ** (-.4 * mag)], i * 4); hue.set(starColour(bv), i * 3);
      }
      gl.bindVertexArray(skyStar.shape); point(skyStar, "star", store(star), 4); point(skyStar, "hue", store(hue), 3);
      heavens.band = texture(band, { repeat: true }); heavens.stars = count;
    },
    /** The sky behind a scene. `far` is how far away it is drawn, in pixels; `hour` the star time; `box` where it may show (left, top, right, bottom). */
    sky({ x, y, far, stance, hour = 0, box, shown, strength = .44, veil = .8, stars = 1 }) {
      if (!heavens.band || shown <= 0) return;
      for (const kit of [sky, skyStar]) {
        gl.useProgram(kit.program); gl.bindVertexArray(kit.shape); gl.uniform2f(kit.at("screen"), width, height); gl.uniform4f(kit.at("box"), ...box);
        gl.uniformMatrix3fv(kit.at("stance"), false, stance); gl.uniform4f(kit.at("place"), x, y, far, hour);
        if (kit === sky) { bindMap(9, heavens.band); for (const [name, value] of Object.entries({ shown, strength, veil })) gl.uniform1f(kit.at(name), value); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        else if (stars > 0) { gl.uniform1f(kit.at("shown"), shown * stars); gl.uniform1f(kit.at("ratio"), ratio); gl.drawArrays(gl.POINTS, 0, heavens.stars); }
      }
    },
    globe({ x, y, radius, kind, day, night, stance, sun, shown, seconds }) {
      if (radius < .4 || shown <= 0 || !day) return;
      gl.useProgram(globe.program); gl.bindVertexArray(globe.shape); bindMap(3, day); bindMap(4, night ?? day);
      gl.uniform2f(globe.at("screen"), width, height); gl.uniform4f(globe.at("place"), x, y, radius, [1.7, 1.02, 4, 2.4][kind]);
      gl.uniformMatrix3fv(globe.at("stance"), false, stance); gl.uniform3f(globe.at("sun"), ...sun);
      for (const [name, value] of Object.entries({ kind, shown, time: seconds, edge: Math.min(.4, 1.6 / (radius * ratio)) })) gl.uniform1f(globe.at(name), value);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
