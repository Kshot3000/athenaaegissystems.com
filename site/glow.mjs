/** The glow of everything bright: the finished frame, blurred at a quarter and
 *  at a sixteenth of its size and added back. */
export const SCREEN_VERTEX = `#version 300 es
in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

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
