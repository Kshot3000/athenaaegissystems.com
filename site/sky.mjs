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
uniform vec2 screen,center;uniform float time,rise,much;uniform vec3 cloud,edge,heart;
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
 // Light behind whatever the scene shows.
 float d=length(p-c);
 c3+=heart*(exp(-d*d*2.6)*.20+exp(-d*1.5)*.10)*(.5+.9*soft);
 // Quieter where the words are.
 c3*=.34+.66*exp(-d*d*.55);
 // Kept as a square root, so the dark end stays smooth.
 paint=vec4(sqrt(1.-exp(-c3*much)),1.);
}`;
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
