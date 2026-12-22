// Athena's body, taken from the app (apps/athena-aegis/ui/statue.mjs in
// Kshot3000/Athena-Open-Source-, Apache-2.0) so the site shows the same Athena.
// The site draws her stars itself, in stars.mjs, because here they also become
// the other shapes. Keep the shader and gatherStars in step with the app.
export const STATUE = Object.freeze({
  aspect: 1024 / 1536,
  relief: .19,              // back to front, as a share of her height
  eye: 2.6,                 // viewer's distance, in her heights
  yaw: .3,                  // the relief holds up to about 17 degrees
  pitch: .14,
  heart: [.505, .27],       // where the light starts, on the painting
  crown: .004,              // the top of her crown, on the painting
  feet: .985,
});
export const ECHO = Object.freeze({ slots: 64, seconds: 1.6 });

// Turns freely near the middle and firms up toward the limit.
const ease = (value, reach) => reach * Math.tanh(value / reach);

/** How she stands at a moment: a slow float and turn, plus where the owner looks from. */
export function statuePose({ seconds = 0, turn = 0, lift = 0 }) {
  return {
    yaw: ease(.13 * Math.sin(seconds * .31) + turn, STATUE.yaw),
    pitch: ease(.02 * Math.sin(seconds * .23 + 1) + lift, STATUE.pitch),
    bob: .0075 * Math.sin(seconds * .8),
  };
}

/** The last moments of loudness, newest first, evenly spaced in time. */
export function createEcho() {
  const levels = new Uint8Array(ECHO.slots), step = ECHO.seconds / ECHO.slots;
  let owed = 0;
  return {
    levels,
    hear(level, elapsed) {
      const now = Math.round(255 * Math.max(0, Math.min(1, Number(level) || 0)));
      let moved = false;
      for (owed += Math.min(elapsed, ECHO.seconds); owed >= step; owed -= step) { levels.copyWithin(1, 0); moved = true; }
      levels[0] = moved ? now : Math.max(levels[0], now);
    },
  };
}

export const BODY_VERTEX = `#version 300 es
in vec3 spot;uniform mat3 turn;uniform vec4 place;uniform vec3 lens;
out vec2 uv;out vec3 at;
void main(){
 uv=spot.xy;
 at=turn*vec3((spot.x-.5)*${STATUE.aspect.toFixed(5)},.5-spot.y,(spot.z-.5)*${STATUE.relief});
 at.y+=lens.y;
 float near=lens.x/(lens.x-at.z);
 gl_Position=vec4(place.xy+at.xy*near*place.zw,-at.z*.5,1.);
}`;
export const BODY = `#version 300 es
precision highp float;
in vec2 uv;in vec3 at;out vec4 paint;
uniform sampler2D skin,form,echo;uniform mat3 turn;
uniform vec3 key,star,tint;uniform vec2 fade;
uniform float time,energy,swirl,fault,ward,inward,wake,glow,solid;
const vec3 GOLD=vec3(1.,.8,.46),MARBLE=vec3(.863,.91,.941);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
 vec4 art=texture(skin,uv);
 if(art.a<.02)discard;
 vec3 shape=texture(form,uv).rgb;
 vec3 n=vec3(shape.rg*2.-1.,0.);
 n.z=sqrt(max(.04,1.-dot(n,n)));
 n=normalize(turn*n);
 float metal=smoothstep(.10,.34,art.r-art.b);
 // The painting already holds soft light. Shade around it, never over it.
 vec3 color=art.rgb*(.26+.18*(n.y*.5+.5)+.70*max(dot(n,key),0.));
 vec3 half_=normalize(key+vec3(0.,0.,1.));
 float shine=pow(max(dot(n,half_),0.),mix(46.,18.,metal));
 color+=mix(MARBLE*.22,GOLD*.62,metal)*shine;
 // Lit from below by the star in front of her.
 vec3 toStar=star-at;float far=length(toStar);
 float lit=max(dot(n,toStar/far),0.)/(1.+far*far*34.);
 color+=(art.rgb*.8+.12)*mix(tint,MARBLE,.25)*lit*glow;
 float rim=pow(1.-n.z,2.4);
 color+=mix(tint,MARBLE,.3)*rim*(.16+.34*energy);
 // All of her is light: the painting only says how bright each part shines.
 float whole=solid,ink=dot(art.rgb,vec3(.3,.55,.15)),up=1.-smoothstep(.15,.27,uv.y);
 vec3 beam=mix(mix(tint*vec3(.42,.80,1.05),MARBLE,smoothstep(.45,1.,ink)),GOLD,metal*.8);
 float fold=length(shape.rg*2.-1.);
 vec3 light=beam*(pow(ink,1.35)*mix(1.25,1.3,up)+fold*fold*.42+pow(rim,1.2)*.7+shine*.35);
 light*=.90+.10*sin(uv.y*760.-time*2.2);
 light*=1.+.35*exp(-pow((fract(time*.11)*1.5-.25-uv.y)*26.,2.));
 color=mix(light,color,whole);
 // Light in the threads of the marble.
 float reach=distance((uv-vec2(${STATUE.heart}))*vec2(${STATUE.aspect.toFixed(5)},1.),vec2(0.));
 float rest=pow(.5+.5*cos(reach*21.-time*1.15),10.)*.34;
 float moment=reach/.72;
 float heard=texture(echo,vec2(mix(moment,1.-moment,inward),.5)).r;
 float climb=pow(fract(uv.y*1.7+time*.42+.06*sin(uv.x*19.)),7.)*swirl;
 float charge=.10+rest*(1.-.6*swirl)+energy*.26+heard*heard*mix(1.5,.7,metal)+climb*1.25+ward*(.25+.25*sin(time*2.2-reach*16.));
 color+=mix(mix(tint,MARBLE,.25),GOLD,metal*.85)*shape.b*charge*(1.-fault);
 color+=art.rgb*heard*heard*.2;
 color=mix(color,vec3(dot(color,vec3(.3,.55,.15)))*vec3(.62,.74,.84),fault*.8);
 // She wakes from the heart outward: the threads first, then the marble.
 float front=wake*1.25;
 float awake=smoothstep(reach-.02,reach+.30,front);
 float edge=smoothstep(.16,0.,abs(front-reach-.03))*step(wake,.999);
 color=color*awake+mix(tint,MARBLE,.4)*(shape.b*1.6+.10)*edge;
 float body=max(awake,edge*(.15+shape.b))*mix(.55+.3*up,1.,whole);
 // Below the star she dissolves into light.
 float grain=hash(floor(uv*vec2(1024.,1536.)));
 float gone=smoothstep(fade.x,fade.y,uv.y+(grain-.5)*.05);
 color+=tint*shape.b*gone*.5;
 float a=art.a*body*(1.-gone);
 paint=vec4(color*a,a);
}`;
/** The mesh: a grid pushed forward by her depth, without the empty cells. */
export function reliefMesh(depth, alpha, columns, rows) {
  const spots = new Float32Array(columns * rows * 3), cells = [];
  for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < columns; x++, i++)
    spots.set([x / (columns - 1), y / (rows - 1), depth[i * 4] / 255], i * 3);
  for (let y = 0; y < rows - 1; y++) for (let x = 0; x < columns - 1; x++) {
    const a = y * columns + x, corners = [a, a + 1, a + columns, a + columns + 1];
    // A neighbour's edge can cross into an empty cell, so look one step wider.
    const near = [a - 1, a + 2, a - columns, a + 2 * columns, ...corners];
    if (near.some(at => alpha[at * 4 + 3] > 0)) cells.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
  }
  return { spots, cells: new Uint16Array(cells) };
}

/**
 * Choose where her stars go: thick along the threads, folds and edges of the
 * painting, thin in between, with a faint back half so she has depth. Reads
 * three pictures of one size; the same pictures always give the same stars.
 */
export function gatherStars({ skin, form, relief, width, height }, count) {
  const home = new Float32Array(count * 4), hue = new Float32Array(count * 3), luck = new Float32Array(count * 4);
  let seed = 20261222;
  const next = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  for (let made = 0, tries = 0; made < count && tries < count * 60; tries++) {
    const u = next(), v = next(), i = (Math.floor(v * height) * width + Math.floor(u * width)) * 4;
    if (skin[i + 3] < 128) continue;
    const thread = form[i + 2] / 255, slope = Math.hypot(form[i] - 128, form[i + 1] - 128) / 128;
    const light = (skin[i] + skin[i + 1] + skin[i + 2]) / 765;
    // Her face holds many fine, quiet stars, so its features stay clear.
    const head = v < .155 && Math.hypot((u - .505) / .075, (v - .108) / .06) < 1 ? .7 : 1;
    if (next() > (.07 + .75 * thread + .30 * slope * slope + .12 * light) * head) continue;
    const back = next() < .16, depth = relief[i] / 255;
    home.set([u, v, back ? .5 - depth * .8 : depth + (next() - .4) * .05, (back ? .28 : .42 + .75 * thread) * (head < 1 ? .42 : 1)], made * 4);
    const top = Math.max(skin[i], skin[i + 1], skin[i + 2], 1);
    hue.set([skin[i] / top, skin[i + 1] / top, skin[i + 2] / top], made * 3);
    luck.set([next(), next(), next(), next()], made * 4);
    made++;
  }
  return { home, hue, luck };
}

/** Where she stands in a field: her height, centre, and where she dissolves. */
export function statuePlace({ x, y, width, height, zoom = 1 }) {
  // She fills the field, head and shoulders clear of the orbits. A narrow
  // field holds her by the width of her arms instead of its height.
  const tall = Math.min(height * 1.3, width * 2.05) * zoom;
  const top = y + height * .035 + Math.max(0, height * 1.3 * zoom - tall) * .12;
  const foot = (y + height - top) / tall + STATUE.crown;
  const fade = foot >= STATUE.feet + .1 ? [1.2, 1.3] : [foot - .24, foot - .02];
  return { tall, middle: { x: x + width / 2, y: top + tall * (.5 - STATUE.crown) }, top, fade };
}
