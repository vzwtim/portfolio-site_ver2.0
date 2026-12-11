"use client";

import { useEffect, useRef } from "react";
import styles from "./IngredientSculpture.module.css";
import { startIngredientFallback } from "./ingredientFallback";

const vertex = `attribute vec2 position; void main(){gl_Position=vec4(position,0.,1.);}`;
// Analytic food surfaces: carrot, shiitake, fried tofu, scallion and rice.
// A single full-screen triangle keeps this independent of a 3D runtime or asset download.
const fragment = `
precision highp float;
uniform vec2 resolution;
uniform vec2 pointer;
uniform float time;
uniform float scroll;
uniform float impulse;
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
float ellipsoid(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/max(k1,.0001);}
float roundBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float onion(vec3 p,float r){vec2 q=abs(vec2(length(p.xy)-r,p.z))-vec2(.085,.085);return length(max(q,0.))+min(max(q.x,q.y),0.)-.018;}
vec2 nearest(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 scene(vec3 p){
 float t=time*.23;
 p*=1.-impulse*.025;
 p.xy=rot(pointer.x*.20+scroll*.12)*p.xy;
 p.xz=rot(pointer.x*.25)*p.xz;p.yz=rot(pointer.y*.18)*p.yz;
 vec3 q=p-vec3(-2.55,.60+sin(t)*.12,.35);
 q.xy=rot(-.65+sin(t*.7)*.12)*q.xy;q.xz=rot(.38)*q.xz;q.yz=rot(.3)*q.yz;
 vec2 d=vec2(roundBox(q,vec3(.87,.115,.12),.048),1.);
 q=p-vec3(-.05,2.03+sin(t+1.)*.12,-.05);
 q.xy=rot(-.28+sin(t*.7)*.16)*q.xy;q.yz=rot(.6)*q.yz;
 float cap=max(ellipsoid(q,vec3(.87,.54,.65)),-q.y);
 d=nearest(d,vec2(cap,2.));
 d=nearest(d,vec2(ellipsoid(q-vec3(.02,-.28,0.),vec3(.155,.43,.15)),6.));
 q=p-vec3(.02,-2.02+sin(t+2.)*.10,.35);
 q.xy=rot(.35+sin(t*.6)*.10)*q.xy;q.yz=rot(.3)*q.yz;q.xz=rot(-.26)*q.xz;
 d=nearest(d,vec2(roundBox(q,vec3(.68,.35,.145),.09),3.));
 q=p-vec3(2.40,.85+sin(t+3.)*.13,.1);
 q.xy=rot(t*.12)*q.xy;q.yz=rot(.4)*q.yz;q.xz=rot(.58)*q.xz;
 d=nearest(d,vec2(onion(q,.48),4.));
 q=p-vec3(1.88,2.23+sin(t+1.4)*.09,-.3);
 q.yz=rot(-.45)*q.yz;q.xz=rot(.4)*q.xz;
 d=nearest(d,vec2(onion(q,.30),4.));
 q=p-vec3(-2.75,-1.68+sin(t+4.)*.10,.4);
 q.xy=rot(-.45+sin(t)*.12)*q.xy;q.xz=rot(.25)*q.xz;
 d=nearest(d,vec2(ellipsoid(q,vec3(.155,.415,.13)),5.));
 q=p-vec3(-2.25,-1.99+sin(t+4.)*.1,.3);q.xy=rot(.55)*q.xy;
 d=nearest(d,vec2(ellipsoid(q,vec3(.145,.38,.13)),5.));
 q=p-vec3(-3.08,-2.10+sin(t+4.)*.1,.3);q.xy=rot(.65)*q.xy;
 d=nearest(d,vec2(ellipsoid(q,vec3(.13,.35,.12)),5.));
 return d;
}
vec3 normal(vec3 p){vec2 e=vec2(.0015,0.);return normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,scene(p+e.yxy).x-scene(p-e.yxy).x,scene(p+e.yyx).x-scene(p-e.yyx).x));}
float shadow(vec3 p,vec3 l){float s=1.,h=.03;for(int i=0;i<14;i++){float d=scene(p+l*h).x;s=min(s,10.*d/h);h+=clamp(d,.025,.20);}return clamp(s,.4,1.);}
float noise(vec3 p){return fract(sin(dot(floor(p),vec3(127.1,311.7,74.7)))*43758.5453);}
vec3 pigment(float id,vec3 p,vec3 n){
 if(id<1.5){float ridge=sin(p.x*48.+p.y*60.)*.025;return vec3(.91,.37,.095)+ridge;}
 if(id<2.5){
  if(n.y<-.40){float gills=.055*sin(atan(p.z,p.x)*52.);return vec3(.77,.66,.46)+gills;}
  float fleck=noise(p*80.);return mix(vec3(.31,.17,.09),vec3(.53,.35,.19),fleck*.6);
 }
 if(id<3.5){float pores=smoothstep(.70,.96,noise(p*75.));return mix(vec3(.85,.63,.28),vec3(.60,.39,.13),pores*.45);}
 if(id<4.5){float cut=smoothstep(.25,.80,abs(n.z));float layer=.05*sin(length(p.xy)*110.);return mix(vec3(.18,.40,.12),vec3(.76,.84,.38),cut)+layer;}
 if(id<5.5)return vec3(.96,.92,.79);
 return vec3(.81,.73,.55);
}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*resolution)/resolution.y;float aspect=resolution.x/resolution.y;
 vec3 ro=vec3(uv*6.4,7.5),rd=vec3(0.,0.,-1.);vec3 bg=vec3(.944,.942,.912),col=bg;
 float travel=0.;vec2 hit=vec2(1.);
 for(int i=0;i<88;i++){hit=scene(ro+rd*travel);if(hit.x<.001||travel>12.)break;travel+=max(hit.x*.75,.0005);}
 if(hit.x<.002&&travel<12.){
  vec3 p=ro+rd*travel,n=normal(p),light=normalize(vec3(-.7,1.,2.));
  float diffuse=max(dot(n,light),0.),ao=clamp(scene(p+n*.12).x/.12,.65,1.);
  col=pigment(hit.y,p,n)*(.43+.57*diffuse)*ao*shadow(p+n*.01,light);
  float gloss=hit.y>4.5?.24:.11;
  col+=vec3(1.,.97,.84)*pow(max(dot(n,normalize(light-rd)),0.),34.)*gloss;
 }
 float quiet=exp(-pow((uv.x+aspect*.23)*2.2,2.)-pow((uv.y-.04)*2.5,2.));
 col=mix(col,bg,quiet*.60);
 float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
 col+=grain*.008;gl_FragColor=vec4(col,1.);
}
`;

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
    let rect = canvas.getBoundingClientRect();
    const resize = () => {
      rect = canvas.getBoundingClientRect();
      // Cap pixel count rather than inheriting high-DPI screen resolution.
      const scale = Math.min(1.1, Math.sqrt((rect.width<650?420000:1200000)/(rect.width*rect.height)));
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
    observer.observe(canvas);
    const sizing = new ResizeObserver(()=>{resize();start();});sizing.observe(canvas.parentElement ?? host);
    const onLoss = (e: Event) => { e.preventDefault();lost=true;cancelAnimationFrame(frame);delete canvas.dataset.ready;disposeFallback=fallback(); };
    resize();start();
    host.addEventListener("pointermove",move,{passive:true});host.addEventListener("pointerleave",leave);host.addEventListener("pointerdown",press,{passive:true});
    document.addEventListener("visibilitychange",start);reduced.addEventListener("change",start);canvas.addEventListener("webglcontextlost",onLoss);
    return()=>{disposeFallback?.();cancelAnimationFrame(frame);observer.disconnect();sizing.disconnect();host.removeEventListener("pointermove",move);host.removeEventListener("pointerleave",leave);host.removeEventListener("pointerdown",press);document.removeEventListener("visibilitychange",start);reduced.removeEventListener("change",start);canvas.removeEventListener("webglcontextlost",onLoss);gl.deleteBuffer(buffer);shaders.forEach(s=>gl.deleteShader(s));gl.deleteProgram(program);};
  }, []);
  return <div className={styles.scene} aria-hidden="true"><div className={styles.fallback}/><canvas ref={fallbackRef} className={styles.canvas}/><canvas ref={ref} className={styles.canvas}/><span className={styles.caption}>FIVE INGREDIENTS.<br/>ONE BOWL, MANY POSSIBILITIES.</span></div>;
}
