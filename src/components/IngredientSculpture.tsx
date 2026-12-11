"use client";

import { useEffect, useRef } from "react";
import styles from "./IngredientSculpture.module.css";
import { startIngredientFallback } from "./ingredientFallback";

const vertex = `attribute vec2 position; void main(){gl_Position=vec4(position,0.,1.);}`;
// Five signed-distance sculptures: ceramic loops, folded pigment and a ridged seed.
// A single full-screen triangle keeps this independent of a 3D runtime or asset download.
const fragment = `
precision highp float;
uniform vec2 resolution;
uniform vec2 pointer;
uniform float time;
uniform float scroll;
uniform float impulse;
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
float torus(vec3 p,vec2 r){
 float a=atan(p.y,p.x);
 vec2 q=rot(a+time*.06)*vec2(length(p.xy)-r.x-.13*cos(a*3.+time*.12),p.z);
 vec2 radii=vec2(r.y,.065);
 float k0=length(q/radii),k1=length(q/(radii*radii));
 return k0*(k0-1.)/max(k1,.001);
}
vec2 nearest(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 scene(vec3 p){
  float t=time*.15;
  p.xy=rot(pointer.x*.26+scroll*.16)*p.xy;
  p.xz=rot(pointer.x*.32)*p.xz;
  p.yz=rot(pointer.y*.26)*p.yz;
  vec3 q=p-vec3(-1.85,.30+sin(t)*.12,-.30);
  q.yz=rot(.65+sin(t*.8)*.25)*q.yz;
  q.xz=rot(-.5+cos(t)*.20)*q.xz;
  float a=atan(q.y,q.x);q.z+=.15*sin(a*3.+t);
  vec2 d=vec2(torus(q,vec2(1.82,.155+impulse*.035)),1.);
  q=p-vec3(.10,1.85+sin(t+1.)*.12,-.60);
  q.xy=rot(-.5+t*.22)*q.xy;q.yz=rot(.9)*q.yz;
  a=atan(q.y,q.x);q.z+=.17*sin(a*2.-t);
  d=nearest(d,vec2(torus(q,vec2(1.12,.235)),2.));
  q=p-vec3(-.35,-1.85+sin(t+2.)*.13,.15);
  q.xy=rot(.6-t*.3)*q.xy;q.xz=rot(.8)*q.xz;
  a=atan(q.y,q.x);q.z+=.13*cos(a*3.+t);
  d=nearest(d,vec2(torus(q,vec2(1.2,.26)),3.));
  q=p-vec3(2.15,.20+sin(t+3.)*.15,-.35);
  q.xy=rot(.6+t*.23)*q.xy;q.yz=rot(-.9)*q.yz;
  d=nearest(d,vec2(torus(q,vec2(1.75,.12)),4.));
  q=p-vec3(-2.85,-1.7+cos(t)*.18,.8);
  q.xy=rot(-.65+t*.3)*q.xy;q.xz=rot(.45)*q.xz;
  float seed=length(q/vec3(.42,.72,.40))-1.;
  seed*=.40;seed+=.012*sin(atan(q.z,q.x)*22.);
  d=nearest(d,vec2(seed,5.));
  return d;
}
vec3 normal(vec3 p){vec2 e=vec2(.002,0.);return normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,scene(p+e.yxy).x-scene(p-e.yxy).x,scene(p+e.yyx).x-scene(p-e.yyx).x));}
float shadow(vec3 p,vec3 l){float s=1.,h=.04;for(int i=0;i<14;i++){float d=scene(p+l*h).x;s=min(s,9.*d/h);h+=clamp(d,.05,.25);}return clamp(s,.35,1.);}
vec3 pigment(float id){
 if(id<1.5)return vec3(.12,.46,.38);
 if(id<2.5)return vec3(.75,.32,.25);
 if(id<3.5)return vec3(.83,.68,.39);
 if(id<4.5)return vec3(.48,.63,.57);
 return vec3(.82,.77,.64);
}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*resolution)/resolution.y;
 float aspect=resolution.x/resolution.y;
 vec3 ro=vec3(uv*6.4,7.5),rd=vec3(0.,0.,-1.);
 vec3 bg=vec3(.944,.942,.912);
 vec3 col=bg;float travel=0.;vec2 hit=vec2(1.);
 for(int i=0;i<80;i++){hit=scene(ro+rd*travel);if(hit.x<.002||travel>12.)break;travel+=hit.x*.7;}
 if(hit.x<.004&&travel<12.){
   vec3 p=ro+rd*travel,n=normal(p),light=normalize(vec3(-.7,1.,2.));
   float diffuse=max(dot(n,light),0.);float ao=clamp(scene(p+n*.16).x/.16,.55,1.);
   vec3 base=pigment(hit.y);
   float texture=sin(p.x*160.)*sin(p.y*180.)*.012;
   col=(base+texture)*(.38+diffuse*.62)*ao*shadow(p+n*.015,light);
   float spec=pow(max(dot(n,normalize(light-rd)),0.),44.);
   float rim=pow(1.-max(n.z,0.),3.);
   col+=vec3(.91,.93,.83)*spec*.38+vec3(.10,.18,.15)*rim*.3;
   col=mix(col,bg,smoothstep(8.,12.,travel)*.25);
 }
 // Quiet centre for type; preserve saturated material around the perimeter.
 float quiet=exp(-pow((uv.x+aspect*.23)*2.1,2.)-pow((uv.y-.04)*2.3,2.));
 col=mix(col,bg,quiet*.84);
 float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
 col+=grain*.018;
 gl_FragColor=vec4(col,1.);
}`;

export default function IngredientSculpture() {
  const ref = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.closest<HTMLElement>("[data-motion-section]");
    if (!canvas || !host) return;
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
    const fallback = () => fallbackRef.current ? startIngredientFallback(fallbackRef.current, host) : undefined;
    if (!gl) { canvas.dataset.renderer="unavailable"; return fallback(); }
    const shaders: WebGLShader[] = [];
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { canvas.dataset.renderer="shader-error"; console.warn("Ingredient shader:", gl.getShaderInfoLog(shader)); return null; }
      return shader;
    };
    const vs = compile(gl.VERTEX_SHADER, vertex), fs = compile(gl.FRAGMENT_SHADER, fragment);
    const program = gl.createProgram();
    if (!vs || !fs || !program) { shaders.forEach(s => gl.deleteShader(s)); if (program) gl.deleteProgram(program); return fallback(); }
    gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { shaders.forEach(s => gl.deleteShader(s)); gl.deleteProgram(program); return fallback(); }
    gl.useProgram(program);
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uniforms = Object.fromEntries(["resolution","pointer","time","scroll","impulse"].map(key=>[key,gl.getUniformLocation(program,key)]));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, visible = true, lost = false, last = 0, elapsed = 0, pulse = 0, targetPulse = 0;
    let disposeFallback: (() => void) | undefined;
    const target = { x:0, y:0 }, current = { x:0, y:0 };
    let rect = host.getBoundingClientRect();
    const resize = () => {
      rect = host.getBoundingClientRect();
      // Cap pixel count rather than inheriting high-DPI screen resolution.
      const scale = Math.min(1.1, Math.sqrt((rect.width<650?280000:700000)/(rect.width*rect.height)));
      canvas.width = Math.max(1,Math.round(rect.width*scale)); canvas.height = Math.max(1,Math.round(rect.height*scale));
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform2f(uniforms.resolution,canvas.width,canvas.height);
    };
    const draw = (now: number) => {
      frame = 0;
      if (lost || !visible || document.hidden) { last = 0; return; }
      const dt = last ? Math.min((now-last)/1000,.05) : 0;
      if (last && now-last<32 && !reduced.matches) { frame=requestAnimationFrame(draw); return; }
      last=now; if(!reduced.matches)elapsed+=dt;
      current.x+=(target.x-current.x)*.07; current.y+=(target.y-current.y)*.07;
      pulse+=(targetPulse-pulse)*.08;targetPulse*=.94;
      gl.uniform1f(uniforms.time,elapsed);gl.uniform2f(uniforms.pointer,current.x,current.y);
      gl.uniform1f(uniforms.scroll,Math.max(0,-host.getBoundingClientRect().top/rect.height));
      gl.uniform1f(uniforms.impulse,pulse);gl.drawArrays(gl.TRIANGLES,0,3);
      canvas.dataset.ready="true";
      if(!reduced.matches)frame=requestAnimationFrame(draw);
    };
    const start = () => { if(!frame&&!lost&&visible&&!document.hidden)frame=requestAnimationFrame(draw); };
    const move = (e: PointerEvent) => { if(reduced.matches)return;const r=host.getBoundingClientRect();target.x=(e.clientX-r.left)/r.width*2-1;target.y=1-(e.clientY-r.top)/r.height*2; };
    const leave = () => { target.x=0;target.y=0; };
    const press = () => { if(!reduced.matches)targetPulse=1; };
    const observer = new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)start();else{cancelAnimationFrame(frame);frame=0;last=0;}},{threshold:0});
    observer.observe(host);
    const sizing = new ResizeObserver(()=>{resize();start();});sizing.observe(host);
    const onLoss = (e: Event) => { e.preventDefault();lost=true;cancelAnimationFrame(frame);delete canvas.dataset.ready;disposeFallback=fallback(); };
    resize();start();
    host.addEventListener("pointermove",move,{passive:true});host.addEventListener("pointerleave",leave);host.addEventListener("pointerdown",press,{passive:true});
    document.addEventListener("visibilitychange",start);reduced.addEventListener("change",start);canvas.addEventListener("webglcontextlost",onLoss);
    return()=>{disposeFallback?.();cancelAnimationFrame(frame);observer.disconnect();sizing.disconnect();host.removeEventListener("pointermove",move);host.removeEventListener("pointerleave",leave);host.removeEventListener("pointerdown",press);document.removeEventListener("visibilitychange",start);reduced.removeEventListener("change",start);canvas.removeEventListener("webglcontextlost",onLoss);gl.deleteBuffer(buffer);shaders.forEach(s=>gl.deleteShader(s));gl.deleteProgram(program);};
  }, []);
  return <div className={styles.scene} aria-hidden="true"><div className={styles.fallback}><i/><i/><i/></div><canvas ref={fallbackRef} className={styles.canvas}/><canvas ref={ref} className={styles.canvas}/><span className={styles.caption}>FIVE INGREDIENTS.<br/>ALWAYS IN THE MAKING.</span></div>;
}
