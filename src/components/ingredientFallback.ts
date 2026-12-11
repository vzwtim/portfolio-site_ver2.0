type V = [number, number, number];
type Face = { vertices: V[]; normal: V; colour: V; group: number };
const pigments: V[] = [[36,119,98],[185,80,61],[205,167,94],[119,158,141],[207,193,162]];
const centres: V[] = [[-1.85,.3,-.3],[.1,1.85,-.6],[-.35,-1.85,.15],[2.15,.2,-.35],[-2.85,-1.7,.8]];
const rotate = ([x,y,z]: V, ax:number, ay:number, az:number): V => {
 const cy=Math.cos(ax),sy=Math.sin(ax), cx=Math.cos(ay),sx=Math.sin(ay), cz=Math.cos(az),sz=Math.sin(az);
 const yy=y*cy-z*sy,zz=y*sy+z*cy,xx=x*cx+zz*sx,z2=-x*sx+zz*cx;
 return [xx*cz-yy*sz,xx*sz+yy*cz,z2];
};
/** Software projection for devices without WebGL: the same five materials, never a blank hero. */
export function startIngredientFallback(canvas: HTMLCanvasElement, host: HTMLElement) {
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return()=>{};
 const faces:Face[]=[];
 const compact=host.getBoundingClientRect().width<650;
 for(let g=0;g<5;g++){
  const segments=compact?56:96,tubes=compact?10:16,r=[1.82,1.12,1.2,1.75,.45][g],tube=[.155,.235,.26,.12,.1][g];
  const point=(u:number,v:number):V=>{
   if(g===4)return [Math.cos(u)*Math.sin(v)*.42,Math.cos(v)*.72,Math.sin(u)*Math.sin(v)*.4];
   const c=tube*Math.cos(v),s=.065*Math.sin(v),twist=u;
   const radial=c*Math.cos(twist)-s*Math.sin(twist),depth=c*Math.sin(twist)+s*Math.cos(twist);
   const radius=r+.13*Math.cos(u*3);
   return [(radius+radial)*Math.cos(u),(radius+radial)*Math.sin(u),depth+.13*Math.sin(u*(g===1?2:3))];
  };
  for(let i=0;i<segments;i++)for(let j=0;j<tubes;j++){
   const u=i/segments*Math.PI*2,v=j/tubes*Math.PI*(g===4?1:2),du=Math.PI*2/segments,dv=Math.PI*(g===4?1:2)/tubes;
   const vertices=[point(u,v),point(u+du,v),point(u+du,v+dv),point(u,v+dv)];
   const um=u+du/2,vm=v+dv/2;
   const a=vertices[1].map((n,k)=>n-vertices[0][k]),b=vertices[3].map((n,k)=>n-vertices[0][k]);
   const cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
   const length=Math.hypot(...cross)||1;
   const normal:V=g===4?[Math.cos(um)*Math.sin(vm),Math.cos(vm),Math.sin(um)*Math.sin(vm)]:cross.map(n=>n/length) as V;
   faces.push({vertices,normal,colour:pigments[g],group:g});
  }
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0,last=0,time=0,visible=true,width=0,height=0,scale=1,pulse=0;
 const pointer={x:0,y:0,tx:0,ty:0};
 const resize=()=>{const r=host.getBoundingClientRect();width=r.width;height=r.height;scale=Math.min(1,Math.sqrt(650000/(width*height)));canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));};
 const draw=(now:number)=>{
  frame=0;if(!visible||document.hidden){last=0;return;}
  if(last&&now-last<(compact?80:50)&&!reduced.matches){frame=requestAnimationFrame(draw);return;}
  const dt=last?Math.min((now-last)/1000,.06):0;last=now;if(!reduced.matches)time+=dt;
  pointer.x+=(pointer.tx-pointer.x)*.09;pointer.y+=(pointer.ty-pointer.y)*.09;pulse*=.92;
  const w=canvas.width,h=canvas.height,unit=h/6.4,t=time*.15;
  ctx.fillStyle='#f1f0e9';ctx.fillRect(0,0,w,h);
  const tilt=host.getBoundingClientRect().top/height*.12;
  const transforms=centres.map((c,g)=>({c:[c[0],c[1]+Math.sin(t+g)*.12,c[2]] as V,ax:[.65,.9,.0,-.9,.0][g]+Math.sin(t*.8)*.18,ay:[-.5,0,.8,0,.45][g]+pointer.x*.32,az:[0,-.5,.6,.6,-.65][g]+t*[.08,.22,-.3,.23,.3][g]+tilt}));
  const bases=transforms.map(tr=>[[1,0,0],[0,1,0],[0,0,1]].map(axis=>rotate(axis as V,tr.ax+pointer.y*.26,tr.ay,tr.az)));
  const apply=(p:V,b:V[]):V=>[p[0]*b[0][0]+p[1]*b[1][0]+p[2]*b[2][0],p[0]*b[0][1]+p[1]*b[1][1]+p[2]*b[2][1],p[0]*b[0][2]+p[1]*b[1][2]+p[2]*b[2][2]];
  const projected=[];
  for(const face of faces){const transform=transforms[face.group],basis=bases[face.group];
   const n=apply(face.normal,basis);
   if(n[2]<-.12)continue;
   const vertices=face.vertices.map(p=>{const q=apply(p,basis);return [q[0]+transform.c[0]+n[0]*pulse*.18,q[1]+transform.c[1],q[2]+transform.c[2]] as V;});
   const diffuse=Math.max(0,(-n[0]*.5+n[1]*.8+n[2]*1.4)/1.69);
   const spec=Math.pow(Math.max(0,(-n[0]*.25+n[1]*.4+n[2]*1.8)/1.86),34)*65;
   const light=.48+diffuse*.52;
   projected.push({vertices,z:vertices.reduce((s,p)=>s+p[2],0)/4,colour:`rgb(${face.colour.map(c=>Math.min(255,Math.round(c*light+spec))).join(',')})`});
  }
  projected.sort((a,b)=>a.z-b.z);
  for(const face of projected){ctx.beginPath();face.vertices.forEach((p,i)=>{const x=w/2+p[0]*unit,y=h/2-p[1]*unit;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.closePath();ctx.fillStyle=face.colour;ctx.strokeStyle=face.colour;ctx.lineWidth=.65;ctx.fill();ctx.stroke();}
  const quiet=ctx.createRadialGradient(w*.27,h*.49,0,w*.27,h*.49,w*.38);quiet.addColorStop(0,'rgba(241,240,233,.91)');quiet.addColorStop(.55,'rgba(241,240,233,.65)');quiet.addColorStop(1,'rgba(241,240,233,0)');ctx.fillStyle=quiet;ctx.fillRect(0,0,w,h);
  canvas.dataset.ready='true';canvas.dataset.renderer='software';
  if(!reduced.matches)frame=requestAnimationFrame(draw);
 };
 const start=()=>{if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw);};
 const move=(e:PointerEvent)=>{if(reduced.matches)return;const r=host.getBoundingClientRect();pointer.tx=(e.clientX-r.left)/r.width*2-1;pointer.ty=1-(e.clientY-r.top)/r.height*2;};
 const leave=()=>{pointer.tx=0;pointer.ty=0;};const press=()=>{if(!reduced.matches)pulse=1;};
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)start();else{cancelAnimationFrame(frame);frame=0;last=0;}});observer.observe(host);
 const sizing=new ResizeObserver(()=>{resize();start();});sizing.observe(host);
 host.addEventListener('pointermove',move,{passive:true});host.addEventListener('pointerleave',leave);host.addEventListener('pointerdown',press,{passive:true});document.addEventListener('visibilitychange',start);reduced.addEventListener('change',start);
 resize();start();return()=>{cancelAnimationFrame(frame);observer.disconnect();sizing.disconnect();host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);host.removeEventListener('pointerdown',press);document.removeEventListener('visibilitychange',start);reduced.removeEventListener('change',start);};
}
