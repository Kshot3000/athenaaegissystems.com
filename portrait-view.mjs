import { expressionTrack, faceShader, pointerAim } from "./portrait-detail.mjs?v=1";

// This is a local animation of the public portrait. The only input
// is a pointer moving over the artwork. No camera or audio access.
const vertex = `attribute vec2 corner;
varying vec2 uv;
void main(){
  gl_Position=vec4(corner,0.,1.);
  uv=.5+vec2(.5,-.5)*corner;
}`;
const fragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D tex;
uniform float seconds,closure,roll,swivel;
varying vec2 uv;
${faceShader}
void main(){
 float breath=.5-.5*cos(seconds*1.13+.19*sin(seconds*.87));
 vec2 p=portraitPose(uv,breath,roll,swivel,seconds);
 p.y+=.0028*breath*oval(p-vec2(.5,.283),vec2(.25,.108));
 float silk=smoothstep(.36,.82,p.y)*(1.-smoothstep(.86,.98,p.y));
 p.x+=.004*silk*sin(22.*p.y-seconds*1.41+6.*p.x);
 vec4 ink=texture2D(tex,followEyes(p));
 ink.rgb=finishFace(ink.rgb,p,closure,seconds);
 float glow=smoothstep(.19,.3,p.y)*max(0.,ink.b-ink.r);
 ink.rgb+=vec3(.09,.18,.22)*glow*pow(.5+.5*sin(seconds*1.63+p.y*17.-p.x*3.),5.);
 gl_FragColor=vec4(ink.rgb*ink.a,ink.a);
}`;

function portraitProgram(gl) {
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      gl.deleteProgram(program);
      return null;
    }
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const corner=gl.getAttribLocation(program,"corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const names=["seconds","closure","roll","swivel","gaze","pitch","turn","lift","nod","owlLid"];
  const uniforms=names.map(key=>gl.getUniformLocation(program,key));
  return pose=>{
    names.forEach((name,i)=>gl.uniform1f(uniforms[i],pose[name]));
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  };
}

export function mountPortrait(scene) {
  const image=scene.querySelector(".gw-launch-figure");
  const canvas=document.createElement("canvas");
  canvas.className="portrait-live";
  canvas.setAttribute("aria-hidden","true");
  const motion=expressionTrack();
  const pointer=pointerAim(scene);
  let gl,paint,unavailable=false,frame=0,last=null,seconds=0,blinkAt=4.7,beat=0,owl=0;
  function prepare() {
    gl=canvas.getContext("webgl",{alpha:true,antialias:false,premultipliedAlpha:true});
    if(!gl || !(paint=portraitProgram(gl))) return false;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    if(gl.getError()!==gl.NO_ERROR) return false;
    image.after(canvas);
    return true;
  }
  function live() {
    return !unavailable && scene.dataset.view==="portrait" && scene.dataset.motion==="running" &&
      !document.hidden && !document.body.classList.contains("world-paused");
  }
  function draw(now) {
    frame=0;
    if(!live()) return sync();
    frame=requestAnimationFrame(draw);
    if(last!==null && now-last<32) return;
    const dt=last===null?0:Math.min(64,now-last);
    last=now;
    seconds+=dt/1000;
    if(seconds>blinkAt+.18) blinkAt+=[6.2,4.65,7.1,5.45][beat++%4];
    const age=(seconds-blinkAt)/.18;
    const blink=Math.max(0,Math.min(age/.38,(1-age)/.53,1));
    const {x,y}=pointer.at;
    const face=motion.sample(seconds,dt,"idle",x,y);
    owl+=((x || .53*Math.sin(seconds*.93)) - owl)*(1-Math.exp(-dt/240));
    const scale=Math.min(1.6,devicePixelRatio||1,1100/Math.max(scene.clientWidth,scene.clientHeight,1));
    const w=Math.round(scene.clientWidth*scale),h=Math.round(scene.clientHeight*scale);
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    const close=scene.dataset.frame==="close";
    const fh=close?Math.round(image.offsetHeight*scale):Math.round(Math.min(image.offsetHeight,image.offsetWidth*1.5)*scale);
    const fw=Math.round(fh/1.5);
    const top=Math.round((image.offsetTop+(close?0:(image.offsetHeight-fh/scale)/2))*scale);
    gl.viewport(Math.round((w-fw)/2),h-fh-top,fw,fh);
    gl.clear(gl.COLOR_BUFFER_BIT);
    paint({...face,seconds,closure:blink*blink*(3-2*blink),
      roll:.016*Math.sin(seconds*.75)+.022*face.turn,swivel:.125*owl});
    if(!scene.hasAttribute("data-animated")) scene.setAttribute("data-animated","");
  }
  function sync() {
    if(!live() || !image.complete || !image.naturalWidth) {
      cancelAnimationFrame(frame);
      frame=0;last=null;motion.reset();pointer.reset();
      scene.removeAttribute("data-animated");
      return;
    }
    if(!paint) {
      try { unavailable=!prepare(); } catch { unavailable=true; }
      if(unavailable) return;
    }
    if(!frame) frame=requestAnimationFrame(draw);
  }
  canvas.addEventListener("webglcontextlost",()=>{unavailable=true;sync();});
  image.addEventListener("load",sync,{once:true});
  new MutationObserver(sync).observe(scene,{attributes:true,attributeFilter:["data-view","data-motion"]});
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:["class"]});
  document.addEventListener("visibilitychange",sync);
  sync();
}
