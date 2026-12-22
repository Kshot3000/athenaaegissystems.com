/**
 * Everything drawn behind the words, on one WebGL 2 canvas: a field of far
 * stars, the tens of thousands that become each shape, her body and core, and
 * the globes. Places and sizes are CSS pixels. This file knows nothing about
 * the page.
 */
import { HOOPS, HOOP_TILT } from "./shapes.mjs";
import { AIR, BODY, BODY_VERTEX, ECHO, HEAD, STATUE, createEcho, gatherStars, reliefMesh } from "./statue.mjs";
import { createHead, expressionOf } from "./athena-head.mjs";
import { CORE } from "./core.mjs";
import { BLUR, BRIGHT, CLOUDS, DISC, DISC_VERTEX, GLOW, SCREEN_VERTEX, STRETCH, gatherGalaxy } from "./sky.mjs";

const STAR_VERTEX = `#version 300 es
in vec4 here,there,luck;in vec3 hueHere,hueThere;
uniform mat3 turn[2];uniform vec4 place[2],kind[2];uniform vec3 focus[2],tint;uniform vec2 screen,fade;uniform sampler2D echo;
uniform float mixed,time,size,energy,power,crowned;
out vec3 color;${HEAD}
// place: centre x, y, scale, how much depth shows. kind: is it her, hoop size,
// radius of a solid globe, float.
// lock_ is her hair: how much of a star is in it, and which strand.
vec4 spot(vec4 home,int i,out float light,out vec3 lock_){
 vec3 at=home.xyz;light=home.w;lock_=vec3(0.,0.,1.);
 float phase=luck.x*6.2832;
 float twinkle=.62+.38*sin(time*(1.1+2.6*luck.z)+phase*3.);
 if(kind[i].x>.5){
  if(home.w>2.){
   // Streams of light: each star runs along its own orbit, in bright trains.
   float far=length(at),roll=far>.9?${HOOPS[0][1].toFixed(3)}:far>.71?${HOOPS[1][1].toFixed(3)}:${HOOPS[2][1].toFixed(3)};
   vec3 up=vec3(cos(${HOOP_TILT.toFixed(3)})*sin(roll),-cos(${HOOP_TILT.toFixed(3)})*cos(roll),-sin(${HOOP_TILT.toFixed(3)}));
   float a=-time*(.10+.05*luck.y),c=cos(a),s=sin(a);at=at*c+cross(up,at)*s+up*dot(up,at)*(1.-c);
   float train=fract(atan(at.z,at.x)/6.2832*2.-time*.07+far*3.);
   light=(home.w-2.)*step(.01,kind[i].y)*(.35+2.6*pow(train,5.));at=vec3(0.,.1,0.)+at*kind[i].y;
  }
  else{
   vec2 uv=vec2(at.x/${STATUE.aspect.toFixed(5)}+.5,.5-at.y);
   float reach=distance((uv-vec2(${STATUE.heart}))*vec2(${STATUE.aspect.toFixed(5)},1.),vec2(0.));
   float heard=texture(echo,vec2(reach/.72,.5)).r;
   vec3 away=normalize(vec3(at.xy*vec2(1.,.25),.12+at.z));
   at+=vec3(sin(time*.7+phase),cos(time*.6+phase*1.7),sin(time*.5+phase*2.3))*.0016;
   at+=away*heard*heard*(.010+.035*luck.y*luck.y);
   float loose=step(.86,luck.z)*smoothstep(.24,.5,uv.y),life=fract(luck.w+time*(.05+.05*luck.y)),bend=phase+time*.25+life*2.;
   at+=loose*life*vec3(sin(bend)*.16+away.x*.10,.20*life-.02,cos(bend)*.16);
   light*=mix(1.,sin(life*3.1416),loose)*(1.+1.1*energy+1.6*heard*heard)*(1.-smoothstep(fade.x-.05,fade.y+.03,uv.y));
   vec2 own=uv;float hair;
 float strand=floor(luck.z*64.);hair=step(fract(luck.y*31.7+luck.x*7.3),.20);float down=fract(luck.w+time*.018);
 float side=mod(strand,2.)*2.-1.,which=fract(strand*.618);
 // From the parting, over the waves at her temple, then loose past her shoulder.
 float over=smoothstep(0.,.34,down),fall=max(0.,down-.26)/.74;
 vec3 lock=vec3(.0033+side*(.008+(.038+.014*which)*sin(over*1.5708)),.5-.058-.012*which-(.050+.020*which)*over*over,mix(.062,.004-.04*which,over));
 lock.x+=side*(.042+.062*which)*pow(fall,.7)+sin(down*11.-time*(.8+.3*which)+strand*.35)*.012*sqrt(down)*(1.+.8*energy);
 lock.y-=(.12+.17*which)*fall-.010*sin(time*.4+strand)*fall;
 lock.z-=.05*fall;lock+=(vec3(luck.x,fract(luck.x*17.),fract(luck.x*41.))-.5)*vec3(.0024,.0024,.006);
 at=mix(headed(swayed(at,own),own),headed(lock,vec2(.505,mix(.09,.17,down))),hair);
   light=mix(light,home.w*(1.+1.1*energy)*smoothstep(0.,.05,down)*(1.-smoothstep(.5,1.,down))*1.15,hair);lock_=vec3(hair,which,mix(1.,.62,step(uv.y,.150)));
   light*=1.-crowned*max(hair,step(.35,skull(own)));   // her sculpted head has its own stars
  }
  at=turn[i]*at;at.y+=kind[i].w;
 }else{
  at=turn[i]*(at-focus[i]);
  if(at.z<0.&&length(at.xy)<kind[i].z)light=0.;
 }
 light*=twinkle;
 float near=${STATUE.eye.toFixed(2)}/(${STATUE.eye.toFixed(2)}-clamp(at.z*place[i].w,-4.,1.4));
 return vec4(place[i].x+at.x*place[i].z*near,place[i].y-at.y*place[i].z*near,kind[i].x>.5?-at.z*.5-.004:-.6,near);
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

// Far stars drawn out into lines while the page flies.
const DASH_VERTEX = `#version 300 es
in vec4 star;in float tail;uniform vec2 center;uniform float time,rise,speed;out vec3 color;
void main(){
 float deep=.25+.75*star.z;
 vec2 at=vec2(fract(star.x+time*.0012*deep),fract(star.y-rise*.16*deep))*2.-1.;
 vec2 way=(at-center)*.30*abs(speed)-vec2(0.,speed*.22);
 at+=way*deep*tail;gl_Position=vec4(at,0.,1.);
 color=mix(vec3(.45,.80,1.),vec3(1.,.84,.58),step(.82,fract(star.w*17.)))*(1.-tail)*min(1.,abs(speed)*1.6)*(.12+.55*star.z);
}`;
const DASH = `#version 300 es
precision mediump float;in vec3 color;out vec4 paint;void main(){paint=vec4(color,0.);}`;

const FAR_VERTEX = `#version 300 es
in vec4 star;uniform vec2 screen;uniform float time,rise,size;out vec3 color;
void main(){
 float deep=.25+.75*star.z;
 vec2 at=vec2(fract(star.x+time*.0012*deep),fract(star.y-rise*.16*deep));
 gl_Position=vec4(at*2.-1.,0.,1.);
 float big=pow(star.w,14.);
 gl_PointSize=size*(.9+2.6*big);
 color=mix(vec3(.55,.82,1.),vec3(1.,.86,.62),step(.82,fract(star.w*17.)))*(.16+.5*star.z*star.z+big)*(.75+.25*sin(time*(.6+star.z)+star.w*90.));
}`;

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
    vec3 lights=vec3(1.7,1.22,.66)*smoothstep(.10,.75,dark.r*1.15-dark.b*.35)*1.5;
    float sea=smoothstep(.02,.16,map.b-map.r);
    c=map*(.12+1.25*max(lit,0.))*up+lights*(1.-up)*1.6+map*vec3(.06,.10,.17)*(1.-up)*1.5;
    c+=vec3(1.,.85,.62)*sea*pow(max(dot(reflect(-sun,n),vec3(0.,0.,1.)),0.),60.)*.38;
    c+=vec3(1.,.42,.16)*exp(-pow((lit-.03)*13.,2.))*.05;
    float rim=pow(1.-z,2.6);c+=vec3(.25,.62,1.)*rim*(.14+.62*smoothstep(-.3,.6,lit));
   }else{c=map*(.05+1.15*max(lit,0.));c+=vec3(.4,.7,1.)*pow(1.-z,3.)*.10;}
   a=inside;c*=inside;
  }
  if(kind<.5){float d=max(0.,r-1.),side=smoothstep(-.7,.8,dot(normalize(vec3(q,.25)),sun));
   float glow=(exp(-d*24.)*.55+exp(-d*7.)*.10)*(.2+.9*side)*(1.-inside)*(1.-smoothstep(1.3,1.7,r));c+=vec3(.28,.66,1.)*glow;a=max(a,glow);}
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
const FLAT_VERTEX = `#version 300 es
in vec2 p;uniform vec2 screen;uniform vec3 place;out vec2 q;
void main(){q=p;vec2 at=place.xy+vec2(p.x,-p.y)*place.z;gl_Position=vec4(at.x/screen.x*2.-1.,1.-at.y/screen.y*2.,0.,1.);}`;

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
export async function createSpace(canvas, { count, detail = 1, strands = 5200 }) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const [painting, form, relief] = await Promise.all(["launch", "surface", "depth"].map(name => picture(`./assets/goddess/athena-${name}.webp`)));
  const body = build(gl, BODY_VERTEX, BODY), dust = build(gl, STAR_VERTEX, STAR), far = build(gl, FAR_VERTEX, STAR), dash = build(gl, DASH_VERTEX, DASH), disc = build(gl, DISC_VERTEX, DISC);
  const [clouds, stretch, bright, blur, glow, air] = [CLOUDS, STRETCH, BRIGHT, BLUR, GLOW, AIR].map(paint => build(gl, SCREEN_VERTEX, paint));
  const globe = build(gl, GLOBE_VERTEX, GLOBE), core = build(gl, FLAT_VERTEX, CORE.replace("precision highp float;\nvarying vec2 q;", "#version 300 es\nprecision highp float;in vec2 q;out vec4 paint;").replace("gl_FragColor", "paint"));

  const store = data => { const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return buffer; };
  const point = (kit, name, buffer, size) => { const slot = gl.getAttribLocation(kit.program, name); if (slot < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 0, 0); };
  const columns = Math.round(160 * detail), rows = Math.round(240 * detail);
  const mesh = reliefMesh(pixels(relief, columns, rows), pixels(painting, columns, rows), columns, rows);
  gl.bindVertexArray(body.shape); point(body, "spot", store(mesh.spots), 3);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.cells, gl.STATIC_DRAW);
  const square = store(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  for (const kit of [globe, core, clouds, stretch, bright, blur, glow, air]) { gl.bindVertexArray(kit.shape); point(kit, "p", square, 2); }
  const [w0, h0] = [512, 768], stars = gatherStars({ width: w0, height: h0, skin: pixels(painting, w0, h0), form: pixels(form, w0, h0), relief: pixels(relief, w0, h0) }, count);
  const luck = store(stars.luck), FAR = 1600, sky = new Float32Array(FAR * 4).map(() => Math.random());
  gl.bindVertexArray(far.shape); point(far, "star", store(sky), 4);
  const DISC_STARS = Math.round(count * .3), galaxy = gatherGalaxy(DISC_STARS);
  gl.bindVertexArray(disc.shape); point(disc, "at", store(galaxy.at), 3); point(disc, "gift", store(galaxy.gift), 2);
  const pairs = new Float32Array(FAR * 10);
  for (let i = 0; i < FAR * 2; i++) { pairs.set(sky.subarray((i >> 1) * 4, (i >> 1) * 4 + 4), i * 5); pairs[i * 5 + 4] = i & 1; }
  { gl.bindVertexArray(dash.shape); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pairs, gl.STATIC_DRAW);
    for (const [name, size, from] of [["star", 4, 0], ["tail", 1, 16]]) { const slot = gl.getAttribLocation(dash.program, name); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 20, from); } }

  // Small pictures the sky and the glow are worked out in.
  const layers = {};
  function layer(name, w, h) {
    const kept = layers[name]; w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (kept?.w === w && kept.h === h) return kept;
    if (kept) { gl.deleteTexture(kept.map); gl.deleteFramebuffer(kept.frame); }
    const map = gl.createTexture(), frame = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return layers[name] = { map, frame, w, h, fresh: true };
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
  const skin = texture(painting), surface = texture(form), sound = gl.createTexture(), echo = createEcho();
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, sound); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
  gl.useProgram(body.program); ["skin", "form", "echo"].forEach((name, unit) => gl.uniform1i(body.at(name), unit));
  gl.useProgram(dust.program); gl.uniform1i(dust.at("echo"), 2);
  gl.useProgram(globe.program); gl.uniform1i(globe.at("day"), 3); gl.uniform1i(globe.at("night"), 4);
  const named = gl.getExtension("WEBGL_debug_renderer_info"), card = named ? gl.getParameter(named.UNMASKED_RENDERER_WEBGL) : "";
  const strong = /nvidia|geforce|rtx|radeon rx|radeon pro|arc\(tm\)|apple m/i.test(card) && !/swiftshader|llvmpipe|software/i.test(card);
  // Her sculpted head comes when it has loaded. Until then, or without it, she keeps the painted one.
  let bust = null;
  void createHead(gl, build, { strands: strong ? 9000 : strands }).then(made => { bust = made; }, error => console.warn("Her sculpted head is not there:", error));
  /** How she holds herself, for every shader that draws a part of her. */
  function hold(kit, { face, arms }, seconds) {
    const free = bust ? 1 : .45;   // the painted head has no far side to show, so it turns less
    gl.uniform3f(kit.at("head"), face.yaw * free, face.pitch * free, face.roll); gl.uniform2f(kit.at("arms"), ...arms); gl.uniform1f(kit.at("flow"), seconds);
  }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let width = 1, height = 1, ratio = 1, lost = false, turnOf = 0;
  canvas.addEventListener("webglcontextlost", event => { event.preventDefault(); lost = true; });
  const bindMap = (unit, map) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, map); };

  return {
    get lost() { return lost; }, strong, stars, texture, hear: echo.hear,
    shape: ({ at, hue }) => ({ at: store(at), hue: store(hue) }),
    /** Start a frame: the far stars. `rise` is how far down the page we are, in screens. */
    begin({ width: w, height: h, sharpness, seconds, rise, speed = 0, center, colors, galaxy: spread = 0, reach = 1, sound: heard = 0, tint }) {
      width = w; height = h; ratio = sharpness;
      const x = Math.max(1, Math.round(w * ratio)), y = Math.max(1, Math.round(h * ratio));
      if (canvas.width !== x || canvas.height !== y) { canvas.width = x; canvas.height = y; }
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      const [at, up] = [center.x / w, 1 - center.y / h], heaven = layer("sky", w / 5, h / 5);
      if (heaven.fresh || turnOf++ % 2 === 0) pass(clouds, heaven, null, kit => {   // clouds drift slowly, so every other frame will do
        heaven.fresh = false; gl.uniform2f(kit.at("screen"), w, h); gl.uniform2f(kit.at("center"), at, up);
        gl.uniform1f(kit.at("time"), seconds); gl.uniform1f(kit.at("rise"), rise); gl.uniform1f(kit.at("much"), .92);
        gl.uniform1f(kit.at("spread"), spread); gl.uniform1f(kit.at("reach"), reach / Math.min(w, h)); gl.uniform1f(kit.at("level"), heard); gl.uniform3fv(kit.at("tint"), tint);
        ["cloud", "edge", "heart"].forEach((name, i) => gl.uniform3fv(kit.at(name), colors[i]));
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, x, y); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
      pass(stretch, null, heaven); gl.enable(gl.BLEND);
      if (Math.abs(speed) > .04) {
        gl.useProgram(dash.program); gl.bindVertexArray(dash.shape); gl.uniform2f(dash.at("center"), at * 2 - 1, up * 2 - 1);
        gl.uniform1f(dash.at("time"), seconds); gl.uniform1f(dash.at("rise"), rise); gl.uniform1f(dash.at("speed"), speed); gl.drawArrays(gl.LINES, 0, FAR * 2);
      }
      gl.useProgram(far.program); gl.bindVertexArray(far.shape);
      gl.uniform2f(far.at("screen"), w, h); gl.uniform1f(far.at("time"), seconds); gl.uniform1f(far.at("rise"), rise); gl.uniform1f(far.at("size"), 1.9 * ratio);
      gl.drawArrays(gl.POINTS, 0, FAR);
      if (spread > .01) { // the galaxy she is the heart of
        gl.useProgram(disc.program); gl.bindVertexArray(disc.shape); gl.uniform4f(disc.at("place"), at * 2 - 1, up * 2 - 1, reach * 2 / w, reach * 2 / h);
        gl.uniform3fv(disc.at("tint"), tint); for (const [name, value] of Object.entries({ time: seconds, spread, level: heard, ratio })) gl.uniform1f(disc.at(name), value);
        gl.drawArrays(gl.POINTS, 0, DISC_STARS);
      }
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
      pass(glow, null, null, kit => { bindMap(5, near.map); bindMap(7, wide.map); gl.uniform1i(kit.at("near1"), 5); gl.uniform1i(kit.at("wide"), 7); gl.uniform1f(kit.at("much"), much); });
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    },
    /** Her glass, marble and gold. `wake` spreads from her heart, 0 to 1. */
    body({ middle, tall, fade, turn, bob, wake, star, energy, tint, seconds, face, arms, voice }) {
      if (ratio >= .6) { // the light she is projected in
        gl.useProgram(air.program); gl.bindVertexArray(air.shape); gl.uniform4f(air.at("place"), middle.x / width * 2 - 1, 1 - middle.y / height * 2, tall / width * 2, tall / height * 2); gl.uniform3fv(air.at("tint"), tint);
        for (const [name, value] of Object.entries({ time: seconds, energy, fault: 0, wake: wake * wake, low: .5 - Math.min(1, (fade[0] + fade[1]) / 2) })) gl.uniform1f(air.at(name), value);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.useProgram(body.program); gl.bindVertexArray(body.shape); bindMap(0, skin); bindMap(1, surface); bindMap(2, sound);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, ECHO.slots, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, echo.levels);
      gl.uniformMatrix3fv(body.at("turn"), false, turn);
      gl.uniform4f(body.at("place"), middle.x / width * 2 - 1, 1 - middle.y / height * 2, tall / width * 2, tall / height * 2);
      gl.uniform3f(body.at("lens"), STATUE.eye, bob, 0); gl.uniform3fv(body.at("tint"), tint); gl.uniform2f(body.at("fade"), ...fade);
      gl.uniform3f(body.at("key"), -.42, .5, .757); gl.uniform3f(body.at("star"), (star.x - middle.x) / tall, (middle.y - star.y) / tall, .24);
      for (const [name, value] of Object.entries({ time: seconds, energy, swirl: 0, fault: 0, ward: 0, inward: 0, wake, glow: .85 + 2.2 * energy, voice, lids: face.lids, crowned: bust ? 1 : 0, lifted: Math.max(...arms) })) gl.uniform1f(body.at(name), value);
      hold(body, { face, arms }, seconds); gl.uniform2f(body.at("gaze"), face.gaze.x, face.gaze.y);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.drawElements(gl.TRIANGLES, mesh.cells.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST);
    },
    /** The stars, part of the way from one shape to another. */
    dust({ from, to, mixed, seconds, energy, tint, fade, share = 1, size, power = 1.5, face, arms, wake = 0 }) {
      gl.useProgram(dust.program); gl.bindVertexArray(dust.shape); bindMap(2, sound);
      point(dust, "here", from.shape.at, 4); point(dust, "hueHere", from.shape.hue, 3); point(dust, "there", to.shape.at, 4); point(dust, "hueThere", to.shape.hue, 3); point(dust, "luck", luck, 4);
      gl.uniformMatrix3fv(dust.at("turn[0]"), false, [...from.turn, ...to.turn]);
      gl.uniform4fv(dust.at("place[0]"), [from, to].flatMap(s => [s.x, s.y, s.scale, s.deep ?? 1]));
      gl.uniform4fv(dust.at("kind[0]"), [from, to].flatMap(s => [s.her ? 1 : 0, s.hoops ?? 0, s.solid ?? 0, s.bob ?? 0]));
      gl.uniform3fv(dust.at("focus[0]"), [from, to].flatMap(s => s.focus ?? [0, 0, 0]));
      hold(dust, { face, arms }, seconds); gl.uniform3fv(dust.at("tint"), tint); gl.uniform2f(dust.at("screen"), width, height); gl.uniform2f(dust.at("fade"), ...fade);
      for (const [name, value] of Object.entries({ mixed, time: seconds, size: size * ratio, energy, power, crowned: bust ? wake : 0 })) gl.uniform1f(dust.at(name), value);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, Math.round(count * share)); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    },
    /** Her sculpted face, her hair and her crown, over her stars. */
    head({ middle, tall, fade, turn, bob, yaw, wake, energy, tint, seconds, face, arms, voice, state, tone, slow }) {
      if (!bust || wake <= 0) return;
      bust.draw({ tell(kit, shape, numbers) {
        gl.useProgram(kit.program); gl.bindVertexArray(shape); gl.uniformMatrix3fv(kit.at("turn"), false, turn);
        gl.uniform4f(kit.at("place"), middle.x / width * 2 - 1, 1 - middle.y / height * 2, tall / width * 2, tall / height * 2);
        gl.uniform3f(kit.at("lens"), STATUE.eye, bob, 0); gl.uniform3fv(kit.at("tint"), tint); gl.uniform2f(kit.at("fade"), ...fade); hold(kit, { face, arms }, seconds);
        for (const [name, value] of Object.entries({ time: seconds, energy, swirl: 0, fault: 0, ...numbers })) gl.uniform1f(kit.at(name), value);
      }, key: [-.42, .5, .757], wake, form: .35 + .65 * wake, tall, ratio, yaw: face.yaw + yaw, slow,
      gaze: { x: face.gaze.x * 95, y: -face.gaze.y * 95 }, shape: expressionOf({ seconds, voice, state, tone, lids: face.lids }) });
      gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    },
    globe({ x, y, radius, kind, day, night, stance, sun, shown, seconds }) {
      if (radius < .4 || shown <= 0 || !day) return;
      gl.useProgram(globe.program); gl.bindVertexArray(globe.shape); bindMap(3, day); bindMap(4, night ?? day);
      gl.uniform2f(globe.at("screen"), width, height); gl.uniform4f(globe.at("place"), x, y, radius, [1.7, 1.02, 4, 2.4][kind]);
      gl.uniformMatrix3fv(globe.at("stance"), false, stance); gl.uniform3f(globe.at("sun"), ...sun);
      for (const [name, value] of Object.entries({ kind, shown, time: seconds, edge: Math.min(.4, 1.6 / (radius * ratio)) })) gl.uniform1f(globe.at(name), value);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    core({ x, y, size, seconds, energy, sound: heard, tint }) {
      gl.useProgram(core.program); gl.bindVertexArray(core.shape);
      gl.uniform2f(core.at("screen"), width, height); gl.uniform3f(core.at("place"), x, y, size); gl.uniform3fv(core.at("tint"), tint);
      for (const [name, value] of Object.entries({ time: seconds, energy, heat: seconds * .03, sound: heard, ward: 0, ripple: 1, swirl: 0, fault: 0 })) gl.uniform1f(core.at(name), value);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
