/** Smooth, cached food illustrations for devices where WebGL is unavailable. */
function foodTexture(kind: number) {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
  const ctx=canvas.getContext('2d')!;ctx.translate(512,512);ctx.scale(430,430);
  const gradient=(x:number,y:number,x2:number,y2:number,stops:[number,string][])=>{const g=ctx.createLinearGradient(x,y,x2,y2);stops.forEach(([p,c])=>g.addColorStop(p,c));return g;};
  const oval=(x:number,y:number,rx:number,ry:number)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);};
  const rounded=(x:number,y:number,w:number,h:number,r:number)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);};
  if(kind===0){
    ctx.fillStyle='#ac4310';rounded(-.94,-.10,1.88,.31,.09);ctx.fill();
    ctx.fillStyle=gradient(0,-.22,0,.16,[[0,'#f6a44d'],[.34,'#ee7c21'],[.75,'#d85c10'],[1,'#b8430a']]);
    rounded(-.96,-.20,1.90,.30,.07);ctx.fill();
    ctx.strokeStyle='rgba(255,207,135,.34)';ctx.lineWidth=.006;
    for(let i=0;i<22;i++){const x=-.86+i*.078;ctx.beginPath();ctx.moveTo(x,-.18);ctx.bezierCurveTo(x+.02,-.12,x-.015,.01,x+.01,.06);ctx.stroke();}
    ctx.strokeStyle='rgba(255,221,157,.7)';ctx.lineWidth=.013;ctx.beginPath();ctx.moveTo(-.84,-.17);ctx.lineTo(.82,-.17);ctx.stroke();
  }else if(kind===1){
    ctx.fillStyle=gradient(-.16,0,.17,0,[[0,'#958362'],[.38,'#e0cba4'],[.66,'#edddbb'],[1,'#b8a17b']]);rounded(-.14,-.03,.29,.80,.12);ctx.fill();
    ctx.strokeStyle='rgba(121,97,65,.22)';ctx.lineWidth=.007;
    for(let i=0;i<7;i++){const x=-.10+i*.032;ctx.beginPath();ctx.moveTo(x,.20);ctx.quadraticCurveTo(x-.02,.5,x,.70);ctx.stroke();}
    ctx.fillStyle=gradient(-.55,-.72,.52,.13,[[0,'#987145'],[.3,'#7b512c'],[.7,'#59371d'],[1,'#3b2415']]);
    ctx.beginPath();ctx.moveTo(-.91,.01);ctx.bezierCurveTo(-.93,-.80,.68,-.95,.91,.01);ctx.quadraticCurveTo(.0,.22,-.91,.01);ctx.fill();
    // Soft cap freckles follow the curved silhouette, rather than polygon faces.
    ctx.save();ctx.clip();
    for(let i=0;i<240;i++){const x=Math.sin(i*127.1)*.90,y=-Math.abs(Math.sin(i*311.7))*.76;ctx.fillStyle=i%3?'rgba(237,208,152,.09)':'rgba(42,26,12,.10)';oval(x,y,.009+(i%4)*.002,.006);ctx.fill();}ctx.restore();
    ctx.fillStyle=gradient(0,-.04,0,.20,[[0,'#b6a07b'],[.4,'#dfcda6'],[1,'#a78b62']]);oval(0,.045,.88,.155);ctx.fill();
    ctx.save();ctx.clip();ctx.strokeStyle='rgba(103,77,44,.32)';ctx.lineWidth=.008;
    for(let i=0;i<42;i++){const a=i/42*Math.PI*2;ctx.beginPath();ctx.moveTo(Math.cos(a)*.12,.05+Math.sin(a)*.015);ctx.quadraticCurveTo(Math.cos(a)*.5,.05+Math.sin(a)*.08,Math.cos(a)*.88,.045+Math.sin(a)*.155);ctx.stroke();}ctx.restore();
  }else if(kind===2){
    ctx.fillStyle='#aa721f';rounded(-.76,-.30,1.56,.84,.12);ctx.fill();
    ctx.fillStyle=gradient(-.7,-.43,.7,.46,[[0,'#f0cb7e'],[.38,'#dbad55'],[.8,'#c79135'],[1,'#ba7e27']]);rounded(-.80,-.44,1.56,.84,.12);ctx.fill();ctx.save();ctx.clip();
    for(let i=0;i<640;i++){const x=Math.sin(i*127.1)*.79,y=Math.cos(i*311.7)*.43,r=.003+(i%6)*.0015;ctx.fillStyle=i%3?'rgba(125,77,16,.15)':'rgba(255,235,184,.4)';oval(x,y,r,r*.65);ctx.fill();}ctx.restore();
    ctx.strokeStyle='rgba(255,225,164,.65)';ctx.lineWidth=.013;ctx.beginPath();ctx.moveTo(-.64,-.41);ctx.lineTo(.60,-.41);ctx.stroke();
  }else if(kind===3){
    ctx.fillStyle=gradient(-.52,-.4,.5,.5,[[0,'#537b22'],[.5,'#39721b'],[1,'#174b16']]);oval(0,.08,.57,.48);ctx.fill();
    ctx.fillStyle=gradient(-.5,-.4,.5,.4,[[0,'#e4e8a9'],[.4,'#c4d578'],[1,'#7ea33c']]);oval(0,-.035,.57,.43);ctx.fill();
    for(let i=0;i<4;i++){ctx.strokeStyle=i%2?'#71953b':'#e1e7a7';ctx.lineWidth=.013;oval(0,-.035,.53-i*.04,.39-i*.035);ctx.stroke();}
    ctx.globalCompositeOperation='destination-out';oval(0,-.035,.355,.255);ctx.fill();ctx.globalCompositeOperation='source-over';ctx.strokeStyle='#467425';ctx.lineWidth=.027;oval(0,-.035,.355,.255);ctx.stroke();
  }else{
    ctx.fillStyle=gradient(-.23,-.3,.22,.4,[[0,'#fffdf0'],[.35,'#f1ead6'],[.7,'#e2d8ba'],[1,'#bfb18f']]);
    ctx.beginPath();ctx.moveTo(-.03,-.64);ctx.bezierCurveTo(.30,-.65,.31,.52,.02,.65);ctx.bezierCurveTo(-.28,.73,-.32,-.53,-.03,-.64);ctx.fill();
    ctx.strokeStyle='rgba(169,151,110,.22)';ctx.lineWidth=.008;ctx.beginPath();ctx.moveTo(.025,-.44);ctx.bezierCurveTo(-.04,-.10,.08,.28,.005,.45);ctx.stroke();
  }
  return canvas;
}

export function startIngredientFallback(canvas: HTMLCanvasElement, host: HTMLElement) {
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return()=>{};
 const textures=[0,1,2,3,4].map(foodTexture);
 const items=[
  {kind:0,x:-2.55,y:.60,angle:.65,size:1.08,phase:0},
  {kind:1,x:-.05,y:2.03,angle:.28,size:1.10,phase:1},
  {kind:2,x:.02,y:-2.02,angle:-.35,size:1.0,phase:2},
  {kind:3,x:2.4,y:.85,angle:-.3,size:1.,phase:3},
  {kind:3,x:1.88,y:2.23,angle:.25,size:.65,phase:1.4},
  {kind:4,x:-2.75,y:-1.68,angle:-.45,size:.65,phase:4},
  {kind:4,x:-2.25,y:-1.99,angle:.55,size:.60,phase:4},
  {kind:4,x:-3.08,y:-2.10,angle:.65,size:.55,phase:4},
 ];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0,last=0,time=0,visible=true,width=0,height=0,pulse=0;
 const pointer={x:0,y:0,tx:0,ty:0};
 const resize=()=>{const r=canvas.getBoundingClientRect();width=r.width;height=r.height;const scale=Math.min(1.5,Math.sqrt(1600000/(width*height)));canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));};
 const draw=(now:number)=>{
  frame=0;if(!visible||document.hidden){last=0;return;}
  if(last&&now-last<32&&!reduced.matches){frame=requestAnimationFrame(draw);return;}
  const dt=last?Math.min((now-last)/1000,.06):0;last=now;if(!reduced.matches)time+=dt;
  pointer.x+=(pointer.tx-pointer.x)*.08;pointer.y+=(pointer.ty-pointer.y)*.08;pulse*=.92;
  const w=canvas.width,h=canvas.height,unit=h/6.4,t=time*.23;
  ctx.fillStyle='#f1f0e9';ctx.fillRect(0,0,w,h);
  const scroll=host.getBoundingClientRect().top/height*.08;
  for(const item of items){
   const y=item.y+Math.sin(t+item.phase)*.10;
   ctx.save();ctx.translate(w/2+item.x*unit+pointer.x*unit*.16,h/2-y*unit+pointer.y*unit*.1);
   ctx.rotate(item.angle+Math.sin(t*.7+item.phase)*.12+pointer.x*.12+scroll);
   const size=item.size*unit*2.38*(1+pulse*.025);
   ctx.scale(1,Math.cos(pointer.y*.15+Math.sin(t*.5+item.phase)*.12));
   ctx.drawImage(textures[item.kind],-size/2,-size/2,size,size);ctx.restore();
  }
  const quiet=ctx.createRadialGradient(w*.27,h*.49,0,w*.27,h*.49,w*.38);quiet.addColorStop(0,'rgba(241,240,233,.86)');quiet.addColorStop(.55,'rgba(241,240,233,.55)');quiet.addColorStop(1,'rgba(241,240,233,0)');ctx.fillStyle=quiet;ctx.fillRect(0,0,w,h);
  canvas.dataset.ready='true';canvas.dataset.renderer='software';
  if(!reduced.matches)frame=requestAnimationFrame(draw);
 };
 const start=()=>{if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw);};
 const move=(e:PointerEvent)=>{if(reduced.matches)return;const r=host.getBoundingClientRect();pointer.tx=(e.clientX-r.left)/r.width*2-1;pointer.ty=1-(e.clientY-r.top)/r.height*2;};
 const leave=()=>{pointer.tx=0;pointer.ty=0;};const press=()=>{if(!reduced.matches)pulse=1;};
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)start();else{cancelAnimationFrame(frame);frame=0;last=0;}});observer.observe(canvas);
 const sizing=new ResizeObserver(()=>{resize();start();});sizing.observe(canvas.parentElement ?? host);
 host.addEventListener('pointermove',move,{passive:true});host.addEventListener('pointerleave',leave);host.addEventListener('pointerdown',press,{passive:true});document.addEventListener('visibilitychange',start);reduced.addEventListener('change',start);
 resize();start();return()=>{cancelAnimationFrame(frame);observer.disconnect();sizing.disconnect();host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);host.removeEventListener('pointerdown',press);document.removeEventListener('visibilitychange',start);reduced.removeEventListener('change',start);textures.forEach(texture=>{texture.width=1;texture.height=1;});};
}
