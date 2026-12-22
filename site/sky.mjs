/**
 * The space she stands in, and the glow of everything bright. The clouds are
 * worked out in a small picture and stretched, because they are soft anyway.
 * The glow is a real one: the finished frame, blurred at a quarter and at a
 * sixteenth of its size and added back.
 */
export const SCREEN_VERTEX = `#version 300 es
in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

export const CLOUDS = `#version 300 es
precision highp float;in vec2 uv;out vec4 paint;
uniform vec2 screen,center;uniform float time,rise,much,spread,reach,level;uniform vec3 tint;uniform vec3 cloud,edge,heart;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cloudy(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
void main(){
 vec2 p=(uv-.5)*screen/min(screen.x,screen.y),c=(center-.5)*screen/min(screen.x,screen.y);
 // The river of the galaxy lies across the view and passes slowly as you scroll.
 vec2 far=p+vec2(time*.004,-rise*.11);
 vec2 bend=vec2(cloudy(far*1.3+time*.012),cloudy(far*1.3+vec2(5.2,1.3)-time*.010));
 float soft=cloudy(far*1.7+bend*1.7),fine=cloudy(far*4.2+bend*2.6+9.);
 float across=dot(p-c*.75,normalize(vec2(.42,1.)))+(bend.x-.5)*.75;
 float river=exp(-across*across*4.2);
 float lanes=smoothstep(.34,.62,cloudy(far*2.6+bend*2.2+20.));
 float body=smoothstep(.32,.86,soft)*(.22+1.05*river);
 vec3 c3=mix(cloud,edge,.75*smoothstep(.38,.75,bend.y))*body*(.35+.6*fine);
 c3*=mix(1.,.28,lanes*river);
 c3+=edge*pow(max(0.,fine-.42),2.)*river*(1.-lanes)*2.0;
 // Her galaxy, wound like its stars, with dark lanes of dust, from the app's cosmos.mjs.
 if(spread>.01){
  vec2 flat_=(p-c)/reach;flat_.y/=TILT;float r=length(flat_),a=atan(flat_.y,flat_.x),turn=time*SPIN,wind=a-2.5*log(r+.12)-turn,arm=pow(.5+.5*cos(2.*wind),2.2);
  vec2 on=vec2(cos(a-turn),sin(a-turn))*r;float grain=cloudy(on*3.4+bend*.9),dust=smoothstep(.40,.72,cloudy(on*5.2+vec2(cos(wind),sin(wind))*.8+4.));
  float disc=exp(-r*1.5)*smoothstep(2.1,.9,r);vec3 gold=vec3(1.,.66,.30);
  vec3 light=mix(mix(vec3(.16,.62,.80),tint,.45),gold,exp(-r*2.6));
  c3*=1.-.35*spread;c3+=spread*(light*disc*(.12+3.7*arm*grain*grain)*(1.-.62*dust*smoothstep(.12,.5,r))+mix(gold,vec3(1.,.93,.8),.4)*exp(-r*7.5)*(.45+.3*level));
 }
 // Light behind whatever the scene shows.
 float d=length(p-c);
 c3+=heart*(exp(-d*d*2.6)*.20+exp(-d*1.5)*.10)*(.5+.9*soft);
 // Quieter where the words are.
 c3*=.34+.66*exp(-d*d*.55);
 // Kept as a square root, so the dark end stays smooth.
 paint=vec4(sqrt(1.-exp(-c3*much)),1.);
}`.replaceAll("TILT", ".2955").replaceAll("SPIN", ".035");
/** The galaxy's stars, wound in two great arms. */
export function gatherGalaxy(count) {
  let seed = 20261222; const next = () => (seed = seed * 48271 % 2147483647) / 2147483647, bell = () => (next() + next() + next() - 1.5) / 1.5;
  const at = new Float32Array(count * 3), gift = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const r = .05 + 1.95 * next() ** .8, turn = next() < .22 ? next() * 6.2832 : (next() < .5 ? 0 : Math.PI) + 2.5 * Math.log(r + .12) + bell() * (.62 - .12 * r);
    at.set([Math.cos(turn) * r, bell() * .05 * (1 + 1.4 * Math.exp(-r * 6)), Math.sin(turn) * r], i * 3); gift.set([.16 + .84 * next() ** 5, Math.exp(-r * 2.1) + .3 * next()], i * 2);
  }
  return { at, gift };
}
export const DISC_VERTEX = `#version 300 es
in vec3 at;in vec2 gift;uniform vec4 place;uniform vec3 tint;uniform float time,spread,level,ratio;out vec3 color;
void main(){
 float luck=fract(gift.x*91.7+gift.y*37.3),r=length(at.xz),angle=time*SPIN+(1.-spread)*(3.-r);vec3 p=at*mix(.6,1.,spread);
 p.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xz;
 float y=p.z*TILT+p.y*.954,z=-p.z*.954,grow=3.4/(3.4-z*.5);
 gl_Position=vec4(vec2(p.x,y)*grow*place.zw+place.xy,0.,1.);
 float twinkle=.72+.28*sin(time*(.6+2.2*luck)+luck*60.);
 color=mix(mix(vec3(.62,.86,1.),tint,.35),vec3(1.,.8,.5),smoothstep(.25,.9,gift.y))*(.14+gift.x)*twinkle*(1.+1.4*level)*spread;
 gl_PointSize=ratio*(1.3+2.1*gift.x*grow);
}`.replaceAll("TILT", ".2955").replaceAll("SPIN", ".035");
export const DISC = `#version 300 es
precision mediump float;in vec3 color;out vec4 paint;
void main(){float d=length(gl_PointCoord-.5)*2.;vec3 c=color*exp(-d*d*3.4)*smoothstep(1.,.6,d);paint=vec4(c,max(c.r,max(c.g,c.b))*.4);}`;
export const STRETCH = `#version 300 es
precision highp float;in vec2 uv;out vec4 paint;uniform sampler2D map;
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=texture(map,uv).rgb;paint=vec4(vec3(.010,.018,.036)+c*c*1.05+(grain(gl_FragCoord.xy)-.5)/170.,1.);}`;

export const BRIGHT = `#version 300 es
precision mediump float;in vec2 uv;out vec4 paint;uniform sampler2D map;uniform vec2 step1;uniform float floor1;
void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;c+=texture(map,uv+o*step1).rgb;}
 c*=.25;float l=max(c.r,max(c.g,c.b));paint=vec4(c*smoothstep(floor1,floor1+.45,l),1.);}`;
export const BLUR = `#version 300 es
precision mediump float;in vec2 uv;out vec4 paint;uniform sampler2D map;uniform vec2 step1;
void main(){vec3 c=texture(map,uv).rgb*.227;
 c+=(texture(map,uv+step1*1.385).rgb+texture(map,uv-step1*1.385).rgb)*.316;
 c+=(texture(map,uv+step1*3.231).rgb+texture(map,uv-step1*3.231).rgb)*.0703;paint=vec4(c,1.);}`;
export const GLOW = `#version 300 es
precision mediump float;in vec2 uv;out vec4 paint;uniform sampler2D near1,wide;uniform float much;
void main(){paint=vec4((texture(near1,uv).rgb*.20+texture(wide,uv).rgb*.34)*much,0.);}`;

/** The mood of each scene: its clouds, their edges, and the light behind. */
export const MOODS = {
  arrive: [[.16, .42, .78], [.30, .78, .95], [.16, .50, .80]],
  constellation: [[.24, .28, .74], [.36, .66, .95], [.28, .42, .82]],
  world: [[.10, .24, .56], [.22, .50, .82], [.08, .26, .56]],
  planets: [[.44, .24, .62], [.82, .50, .46], [.62, .38, .24]],
  chess: [[.14, .42, .52], [.46, .74, .78], [.12, .46, .54]],
  rooms: [[.28, .24, .68], [.34, .56, .92], [.18, .32, .66]],
  aegis: [[.56, .34, .20], [.88, .64, .34], [.58, .40, .20]],
  home: [[.18, .44, .80], [.78, .62, .42], [.26, .54, .78]],
};
export const mood = (a, b, t) => MOODS[a].map((part, i) => part.map((n, k) => n + (MOODS[b][i][k] - n) * t));
