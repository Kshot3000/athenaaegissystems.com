// The living core in front of her, from the app (ui/olympus-sky.mjs, Apache-2.0).
export const CORE = `precision highp float;
varying vec2 q;uniform float time,energy,heat,sound,ward,ripple,swirl,fault;uniform vec3 tint;
float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+7.1;a*=.5;}return v;}
// Distance to the nearest edge of a honeycomb cell, for the ward.
float comb(vec2 p){vec2 s=vec2(1.,1.732);vec2 a=mod(p,s)-s*.5,b=mod(p-s*.5,s)-s*.5;
 vec2 g=abs(dot(a,a)<dot(b,b)?a:b);return .5-max(g.x,dot(g,s*.5));}
// A comet running round the core at one radius.
float comet(float d,float turn,float at,float speed){
 return exp(-pow((d-at)*80.,2.))*pow(fract(turn-time*speed),5.);}
void main(){
 float r=length(q),R=.40+.035*energy;vec3 marble=vec3(.863,.91,.941),c=vec3(0.);float a=0.;
 if(r<R){
  float z=sqrt(R*R-r*r)/R;vec3 n=vec3(q/R,z);
  float t=time*.35;mat2 m=mat2(cos(t),-sin(t),sin(t),cos(t));vec3 s=n;s.xz=m*s.xz;
  float w=fbm(s*2.2+vec3(0.,time*.10,0.));
  float veins=pow(1.-abs(2.*fbm(s*3.1+w*1.9+heat)-1.),7.);
  float deep=fbm(s*1.4-vec3(time*.07));
  float rim=pow(1.-z,2.6);
  c=tint*(.06+.30*deep*deep)+mix(tint,marble,.45)*veins*(.75+1.1*energy)*(1.-.75*fault);
  float crack=pow(1.-abs(2.*noise(n*3.4+vec3(4.,1.,2.))-1.),22.);
  c=mix(c,c*.55,fault)+marble*crack*fault*.8;
  c+=marble*pow(max(0.,1.-r/(R*.8)),2.2)*(.8+.9*energy);
  c+=mix(tint,marble,.35)*rim*1.25;
  c+=marble*pow(max(0.,dot(n,normalize(vec3(-.45,.6,.66)))),42.)*.7;
  a=clamp(.9+rim,0.,1.)*smoothstep(R,R-.012,r);c*=smoothstep(R,R-.012,r);
 }
 float d=max(0.,r-R),angle=atan(q.y,q.x);
 float wisps=fbm(vec3(cos(angle)*2.2,sin(angle)*2.2,r*3.4-time*.28));
 float corona=exp(-d*(9.-3.*energy))*(.30+.95*wisps*wisps*(1.+energy));
 float edge=smoothstep(1.,.62,r)*step(R-.012,r);
 c+=mix(tint,marble,exp(-d*26.)*.6)*corona*edge;
 float streak=exp(-abs(q.y)*(90.-40.*energy))*exp(-abs(q.x)*2.6)*smoothstep(1.,.5,abs(q.x));
 c+=mix(tint,marble,.5)*streak*(.28+.5*energy);
 float turn=angle/6.2832+.5;
 c+=mix(tint,marble,.35)*swirl*(comet(d,turn,.085,.42)+.7*comet(d,turn+.5,.085,.42)+.6*comet(d,1.-turn,.15,.27));
 // Ripples need a live sound: silence draws none.
 float wave=pow(.5+.5*sin(d*44.-sign(ripple)*time*8.),6.)*exp(-d*4.5)*smoothstep(.95,.6,r)*step(R,r);
 c+=mix(tint,marble,.3)*wave*abs(ripple)*sound*1.3;
 float dome=r/.68;
 if(ward>.001&&dome<1.06){
  float bulge=1./sqrt(max(.12,1.-min(dome,.99)*min(dome,.99)*.8));
  float lines=smoothstep(.07,.0,comb(q*bulge*7.));
  float sweep=.35+.65*pow(.5+.5*sin(q.y*5.+q.x*2.-time*1.6),4.);
  float shell=exp(-pow((dome-1.)*26.,2.));
  c+=tint*ward*step(dome,1.)*(lines*sweep*(.12+.75*dome*dome)+.10*dome*dome);
  c+=mix(tint,marble,.4)*ward*shell*(.9+.6*energy);
 }
 a=max(a,clamp(max(c.r,max(c.g,c.b)),0.,1.));
 gl_FragColor=vec4(c,a);}`;

