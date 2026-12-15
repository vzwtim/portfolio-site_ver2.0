"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Object3D, WebGLRenderer, Material, Texture } from "three";
import styles from "./IngredientSculpture.module.css";
import { deferDecoration, useHomeIntroReady } from "@/lib/homeIntro";
import { resolveIngredientCollision, type CollisionShape } from "@/lib/ingredientCollision";

const ingredients = [
  { model:"carrot", x:-2.7, y:.65, size:1.7, angle:.60, phase:0 },
  { model:"shiitake", x:-.35, y:2.1, size:1.4, angle:.18, phase:1.1 },
  { model:"bok-choy", x:2.45, y:1.9, size:1.7, angle:-.65, phase:2.4 },
  { model:"napa-cabbage", x:.35, y:-1.95, size:1.6, angle:-.65, phase:3.5 },
  { model:"boiled-egg", x:-2.6, y:-1.85, size:1.1, angle:-.30, phase:4.5 },
  { model:"shiitake", x:2.65, y:-1.95, size:.8, angle:.35, phase:5.8 },
  { model:"bamboo-shoot", x:-2.65, y:2.2, size:1.05, angle:.45, phase:6.9 },
  { model:"peeled-shrimp", x:-1.25, y:-1.55, size:1.1, angle:-.9, phase:8.2 },
  { model:"pork", x:-3.15, y:-.6, size:1.15, angle:-.4, phase:9.2 },
  { model:"wood-ear", x:1.25, y:2.3, size:.95, angle:.2, phase:10.4 },
];
const physics:Record<string,{shape:CollisionShape;density:number;bounce:number;color:string}>={
  carrot:{shape:{radius:.17,halfLength:.29,axisAngle:Math.PI/2},density:1.1,bounce:.52,color:"234 151 70"},
  shiitake:{shape:{radius:.36,halfLength:0},density:.7,bounce:.46,color:"178 140 123"},
  "bok-choy":{shape:{radius:.27,halfLength:.16,axisAngle:Math.PI/2},density:.65,bounce:.38,color:"118 177 139"},
  "napa-cabbage":{shape:{radius:.21,halfLength:.24,axisAngle:Math.PI/2},density:.8,bounce:.35,color:"181 196 110"},
  "boiled-egg":{shape:{radius:.23,halfLength:.16},density:1.25,bounce:.55,color:"234 196 111"},
  "bamboo-shoot":{shape:{radius:.18,halfLength:.27,axisAngle:Math.PI/2},density:1.1,bounce:.5,color:"222 199 134"},
  "peeled-shrimp":{shape:{radius:.34,halfLength:0},density:.9,bounce:.4,color:"230 157 146"},
  pork:{shape:{radius:.2,halfLength:.23},density:1.3,bounce:.36,color:"202 148 148"},
  "wood-ear":{shape:{radius:.24,halfLength:.15},density:.55,bounce:.38,color:"155 141 166"},
};
type IngredientPose={x:number;y:number;z:number;angle:number;tilt:number;turn:number};
const uniqueModels = [...new Set(ingredients.map(item=>item.model))];

function disposeModel(model: Object3D) {
  const textures = new Set<Texture>();
  const materials = new Set<Material>();
  model.traverse(object=>{
    const mesh=object as import("three").Mesh;
    mesh.geometry?.dispose();
    const list=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    list.filter(Boolean).forEach(material=>materials.add(material));
  });
  materials.forEach(material=>{
    Object.values(material).forEach(value=>{ if(value?.isTexture)textures.add(value); });
    material.dispose();
  });
  textures.forEach(texture=>{ texture.dispose();const image=texture.image as ImageBitmap|undefined;image?.close?.(); });
}

export default function IngredientSculpture() {
  const introReady=useHomeIntroReady();
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>{if(introReady)return deferDecoration(()=>setEnabled(true));},[introReady]);
  const ref=useRef<HTMLDivElement>(null);
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const postersRef=useRef<HTMLDivElement>(null);
  const inkRef=useRef<HTMLDivElement>(null);
  const pigmentRef=useRef<HTMLCanvasElement>(null);
  const impactsRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!enabled)return;
    const root=ref.current,canvas=canvasRef.current,posters=postersRef.current,ink=inkRef.current,impacts=impactsRef.current,pigment=pigmentRef.current;
    const host=root?.closest<HTMLElement>("[data-motion-section]");
    if(!root||!canvas||!posters||!host||!ink||!impacts||!pigment)return;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const abort=new AbortController();
    let disposed=false,visible=false,frame=0,last=0,elapsed=0,width=1,height=1;
    let native: { draw:()=>void;resize:()=>void;dispose:()=>void }|undefined;
    const tiles=Array.from(posters.children) as HTMLElement[];
    const bodies=ingredients.map(()=>({x:0,y:0,vx:0,vy:0,angle:0,omega:0,hover:0,tiltX:0,tiltY:0,touched:-100,energizedUntil:0}));
    let hovered=-1;
    let drag: {index:number;id:number;offsetX:number;offsetY:number;lastX:number;lastY:number;lastAt:number;vx:number;vy:number}|undefined;
    let poses:IngredientPose[]=[];
    const originalCursor=host.style.cursor;
    const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
    const anchor=(index:number)=>{
      const item=ingredients[index],aspect=width/height,spread=Math.min(1,Math.max(.4,aspect/1.05));
      const limit=Math.max(.1,3.2*aspect-item.size*.28);
      return {x:clamp(item.x*spread,-limit,limit),y:item.y};
    };
    const worldPoint=(event:PointerEvent)=>{const rect=root.getBoundingClientRect(),unit=height/6.4;return {x:(event.clientX-rect.left-width/2)/unit,y:-(event.clientY-rect.top-height/2)/unit};};
    const blocked=(event:PointerEvent)=>event.target instanceof Element&&Boolean(event.target.closest("a,button,input,textarea,select,figure"));
    const hit=(point:{x:number;y:number})=>{
      let closest=-1,distance=1;
      poses.forEach((pose,index)=>{const d=Math.hypot(point.x-pose.x,point.y-pose.y)/(ingredients[index].size*.48);if(d<distance){distance=d;closest=index;}});
      return closest;
    };
    // Finished washes are flattened into one fixed-size canvas, never erased.
    const pigmentContext=pigment.getContext("2d");
    const liveBlooms=new Map<HTMLElement,()=>void>();
    const resizePigment=()=>{
      const ratio=Math.min(1.5,1400/Math.max(width,height));
      const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
      if(pigment.width===w&&pigment.height===h)return;
      const previous=document.createElement("canvas");previous.width=pigment.width;previous.height=pigment.height;
      previous.getContext("2d")?.drawImage(pigment,0,0);
      pigment.width=w;pigment.height=h;
      pigmentContext?.drawImage(previous,0,0,w,h);
    };
    const finishBloom=(element:HTMLElement)=>{
      const deposit=liveBlooms.get(element);if(!deposit)return;
      // If Canvas 2D is unavailable, keep the completed CSS wash visible.
      if(!pigmentContext){element.style.willChange="auto";return;}
      deposit();liveBlooms.delete(element);element.remove();
    };
    const contactCooldown=new Map<string,number>();
    let lastBloom=-1000,impactCount=0;
    const emitImpact=(x:number,y:number,speed:number,i:number,j:number,now:number)=>{
      const key=`${i}-${j}`;
      if(speed<.75||now-lastBloom<90||now-(contactCooldown.get(key)??-1000)<500)return;
      contactCooldown.set(key,now);lastBloom=now;impactCount++;root.dataset.impacts=String(impactCount);
      const strength=clamp((speed-.5)/7,.12,1),unit=height/6.4;
      const left=width/2+x*unit,top=height/2-y*unit;
      const decorate=(element:HTMLElement)=>{
        element.style.left=`${left}px`;element.style.top=`${top}px`;
        element.style.setProperty("--ink-a",physics[ingredients[i].model].color);
        element.style.setProperty("--ink-b",physics[ingredients[j].model].color);
      };
      const bloom=document.createElement("div");bloom.className=styles.inkBloom;decorate(bloom);
      const diameter=Math.min(1440,Math.max(340,Math.max(width,height)*(.4+strength*.85)));
      bloom.style.width=`${diameter}px`;bloom.style.height=`${diameter*.88}px`;
      bloom.style.setProperty("--ink-opacity",String(.55+strength*.32));
      bloom.style.setProperty("--ink-rotation",`${impactCount*137.5%360}deg`);
      const u=left/width,v=top/height,size=diameter/Math.max(width,height),rotation=(impactCount*137.5%360)*Math.PI/180;
      const opacity=(.55+strength*.32)*.72;
      liveBlooms.set(bloom,()=>{
        const ctx=pigmentContext;if(!ctx)return;
        const w=size*Math.max(width,height),h=w*.88;
        ctx.save();ctx.setTransform(pigment.width/width,0,0,pigment.height/height,0,0);
        ctx.translate(u*width,v*height);ctx.rotate(rotation);ctx.scale(1.35,1.35);ctx.globalAlpha=opacity;
        const wash=(x:number,y:number,color:string,center:number,edge:number)=>{
          ctx.save();ctx.translate(x*w,y*h);ctx.scale(w*.80,h*.80);
          const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
          gradient.addColorStop(0,`rgb(${color} / ${center})`);gradient.addColorStop(.36,`rgb(${color} / ${edge})`);gradient.addColorStop(.75,`rgb(${color} / 0)`);
          ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore();
        };
        wash(-.16,-.07,physics[ingredients[i].model].color,.48,.25);
        wash(.17,.04,physics[ingredients[j].model].color,.43,.22);
        wash(-.04,.18,physics[ingredients[i].model].color,.20,.08);
        ctx.restore();
      });
      bloom.addEventListener("animationend",event=>{if(event.target===bloom)finishBloom(bloom);});
      ink.append(bloom);
      if(pigmentContext)while(liveBlooms.size>6){const oldest=liveBlooms.keys().next().value;if(oldest)finishBloom(oldest);else break;}
      if(reduced.matches)return;
      const burst=document.createElement("div");burst.className=styles.impactBurst;decorate(burst);
      const ring=document.createElement("i");burst.append(ring);
      for(let k=0;k<6;k++){
        const drop=document.createElement("span"),angle=k*Math.PI/3+impactCount*.4,distance=14+strength*42;
        drop.style.setProperty("--drop-x",`${Math.cos(angle)*distance}px`);
        drop.style.setProperty("--drop-y",`${Math.sin(angle)*distance}px`);
        drop.style.setProperty("--drop-size",`${3+strength*4+(k%2)*2}px`);burst.append(drop);
      }
      burst.addEventListener("animationend",event=>{if(event.target===burst)burst.remove();});
      impacts.append(burst);while(impacts.children.length>8)impacts.firstElementChild?.remove();
    };
    const solveContacts=(now:number)=>{
      const simulated=bodies.map((body,index)=>{
        const item=ingredients[index],base=anchor(index),material=physics[item.model],shape=material.shape;
        const mass=item.size*item.size*material.density,held=drag?.index===index;
        const inertia=mass*item.size*item.size*(shape.radius*shape.radius*.5+shape.halfLength*shape.halfLength/3);
        return {x:base.x+body.x,y:base.y+body.y,vx:held?drag!.vx:body.vx,vy:held?drag!.vy:body.vy,angle:-item.angle-body.angle,omega:-body.omega,inverseMass:held?0:1/mass,inverseInertia:held?0:1/inertia};
      });
      for(let i=0;i<simulated.length;i++)for(let j=i+1;j<simulated.length;j++){
        const a=simulated[i],b=simulated[j],held=drag?.index===i||drag?.index===j;
        if(!held&&Math.hypot(a.vx,a.vy)+Math.hypot(b.vx,b.vy)<.1)continue;
        const ai=ingredients[i],bi=ingredients[j],am=physics[ai.model],bm=physics[bi.model];
        const shapeA={...am.shape,radius:am.shape.radius*ai.size,halfLength:am.shape.halfLength*ai.size};
        const shapeB={...bm.shape,radius:bm.shape.radius*bi.size,halfLength:bm.shape.halfLength*bi.size};
        const impact=resolveIngredientCollision(a,b,shapeA,shapeB,Math.min(am.bounce,bm.bounce));
        if(!impact)continue;
        bodies[i].touched=now;bodies[j].touched=now;
        if(held||bodies[i].energizedUntil>now||bodies[j].energizedUntil>now){
          if(impact.speed>.3){bodies[i].energizedUntil=now+1800;bodies[j].energizedUntil=now+1800;}
          emitImpact(impact.x,impact.y,impact.speed,i,j,now);
        }
      }
      simulated.forEach((state,index)=>{
        if(drag?.index===index)return;
        const body=bodies[index],base=anchor(index);
        body.x=state.x-base.x;body.y=state.y-base.y;body.vx=state.vx;body.vy=state.vy;body.omega=clamp(-state.omega,-3.5,3.5);
      });
    };
    const updatePoses=()=>{
      poses=ingredients.map((item,index)=>{
        const body=bodies[index],base=anchor(index),phase=elapsed*.18+item.phase;
        const quiet=reduced.matches?0:1;
        return {x:base.x+body.x+Math.sin(phase)*.022*quiet,y:base.y+body.y+Math.cos(phase*.8)*.018*quiet,z:Math.sin(item.phase)*.12,angle:item.angle+body.angle+Math.sin(phase*.7)*.012*quiet,tilt:body.tiltY,turn:body.tiltX};
      });
    };
    const paint=()=>{
      const unit=height/6.4;
      poses.forEach((pose,index)=>{
        const tile=tiles[index];tile.style.width=`${ingredients[index].size*unit*1.325}px`;
        tile.style.transform=`translate3d(${pose.x*unit}px,${-pose.y*unit}px,0) translate(-50%,-50%) rotate(${pose.angle}rad)`;
        tile.style.cursor=drag?.index===index?"grabbing":"grab";
      });
      native?.draw();
    };
    const resize=()=>{const rect=root.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);resizePigment();updatePoses();native?.resize();paint();};
    const integrate=(dt:number,now:number)=>{
      bodies.forEach((body,index)=>{
        body.hover+=((hovered===index?1:0)-body.hover)*(1-Math.exp(-dt*9));
        body.tiltX+=(body.hover*.16-body.tiltX)*(1-Math.exp(-dt*8));
        body.tiltY+=(body.hover*.10-body.tiltY)*(1-Math.exp(-dt*8));
        if(drag?.index===index)return;
        const restoring=now-body.touched>2400?.32:0;
        body.vx-=body.x*restoring*dt;body.vy-=body.y*restoring*dt;
        body.vx*=Math.exp(-dt*1.45);body.vy*=Math.exp(-dt*1.45);body.omega*=Math.exp(-dt*2.2);
        body.x+=body.vx*dt;body.y+=body.vy*dt;body.angle+=body.omega*dt;
        if(restoring)body.angle*=Math.exp(-dt*.25);
        const base=anchor(index),radius=ingredients[index].size*.3;
        const xLimit=Math.max(.1,3.2*width/height-radius),yLimit=3.2-radius;
        const x=base.x+body.x,y=base.y+body.y;
        if(x < -xLimit || x > xLimit){body.x=clamp(x,-xLimit,xLimit)-base.x;body.vx*=-.5;body.omega*=.75;}
        if(y < -yLimit || y > yLimit){body.y=clamp(y,-yLimit,yLimit)-base.y;body.vy*=-.5;body.omega*=.75;}
      });
    };
    const draw=(now:number)=>{
      frame=0;if(disposed||!visible||document.hidden){last=0;return;}
      const dt=last?Math.min((now-last)/1000,.04):0;last=now;
      if(!reduced.matches)elapsed+=dt;
      // Substeps prevent fast throws from passing through a thin ingredient.
      const steps=Math.max(1,Math.ceil(dt*120));
      for(let step=0;step<steps;step++){integrate(dt/steps,now);solveContacts(now);}
      updatePoses();paint();
      const active=drag||liveBlooms.size>0||bodies.some(body=>Math.abs(body.vx)+Math.abs(body.vy)+body.hover>.005);
      if(!reduced.matches||active)frame=requestAnimationFrame(draw);
    };
    const start=()=>{if(!frame&&!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(draw);};
    const pause=()=>{cancelAnimationFrame(frame);frame=0;last=0;};
    const move=(event:PointerEvent)=>{
      const point=worldPoint(event),now=performance.now();
      if(drag&&drag.id===event.pointerId){
        const body=bodies[drag.index],base=anchor(drag.index),dt=Math.max(.008,(now-drag.lastAt)/1000);
        const vx=clamp((point.x-drag.lastX)/dt,-18,18),vy=clamp((point.y-drag.lastY)/dt,-18,18);
        drag.vx=drag.vx*.25+vx*.75;drag.vy=drag.vy*.25+vy*.75;
        body.x=point.x-drag.offsetX-base.x;body.y=point.y-drag.offsetY-base.y;body.touched=now;
        drag.lastX=point.x;drag.lastY=point.y;drag.lastAt=now;updatePoses();paint();event.preventDefault();start();return;
      }
      const next=blocked(event)?-1:hit(point);
      if(next!==hovered){
        if(next>=0&&!reduced.matches){const body=bodies[next],pose=poses[next],dx=pose.x-point.x,dy=pose.y-point.y,d=Math.max(.1,Math.hypot(dx,dy));body.vx+=dx/d*.18;body.vy+=dy/d*.18;body.touched=now;}
        hovered=next;host.style.cursor=next>=0?"grab":originalCursor;start();
      }
    };
    const down=(event:PointerEvent)=>{
      if(drag||event.button!==0||blocked(event))return;
      const point=worldPoint(event),index=hit(point);if(index<0)return;
      const pose=poses[index],body=bodies[index];body.vx=0;body.vy=0;body.omega=0;body.touched=performance.now();
      drag={index,id:event.pointerId,offsetX:point.x-pose.x,offsetY:point.y-pose.y,lastX:point.x,lastY:point.y,lastAt:performance.now(),vx:0,vy:0};
      host.setPointerCapture(event.pointerId);root.dataset.dragging="true";host.style.cursor="grabbing";event.preventDefault();start();
    };
    const release=(event:PointerEvent)=>{
      if(!drag||event.pointerId!==drag.id)return;
      const body=bodies[drag.index],fresh=performance.now()-drag.lastAt<110;
      body.vx=event.type==="pointerup"&&fresh?drag.vx:0;body.vy=event.type==="pointerup"&&fresh?drag.vy:0;
      body.omega=clamp(-body.vx*.10+body.vy*.07,-1.4,1.4);body.touched=performance.now();
      if(Math.hypot(body.vx,body.vy)>.6)body.energizedUntil=performance.now()+3000;
      if(host.hasPointerCapture(drag.id))host.releasePointerCapture(drag.id);
      drag=undefined;delete root.dataset.dragging;host.style.cursor=hovered>=0?"grab":originalCursor;start();
    };
    const leave=()=>{if(!drag){hovered=-1;host.style.cursor=originalCursor;}};
    const visibility=()=>{root.dataset.paused=String(document.hidden||!visible);if(document.hidden){pause();if(drag){bodies[drag.index].vx=0;bodies[drag.index].vy=0;drag=undefined;delete root.dataset.dragging;}hovered=-1;host.style.cursor=originalCursor;}else start();};
    const onMotion=()=>{leave();start();};
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;root.dataset.paused=String(!visible||document.hidden);if(visible)start();else pause();});observer.observe(root);
    const sizing=new ResizeObserver(resize);sizing.observe(root);
    host.addEventListener("pointermove",move);host.addEventListener("pointerleave",leave);
    host.addEventListener("pointerdown",down,{capture:true});host.addEventListener("pointerup",release);host.addEventListener("pointercancel",release);host.addEventListener("lostpointercapture",release);
    document.addEventListener("visibilitychange",visibility);reduced.addEventListener("change",onMotion);
    resize();

    // These are the same imported GLBs as the baked posters, not substitute primitives.
    const initialize=async()=>{
      if(reduced.matches)return;
      const context=canvas.getContext("webgl2",{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:"low-power"});
      if(!context){root.dataset.renderer="poster";return;}
      let renderer:WebGLRenderer|undefined;
      let content:Object3D|undefined;
      let environment:Texture|undefined;
      try{
        const [THREE,{GLTFLoader},{RoomEnvironment}]=await Promise.all([import("three"),import("three/addons/loaders/GLTFLoader.js"),import("three/addons/environments/RoomEnvironment.js")]);
        if(disposed)return;
        renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true,premultipliedAlpha:true});
        renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
        renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
        const scene=new THREE.Scene();content=scene;
        const camera=new THREE.OrthographicCamera(-4,4,3.2,-3.2,.1,30);camera.position.set(0,0,8);
        const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
        environment=pmrem.fromScene(room,.04).texture;scene.environment=environment;room.dispose();pmrem.dispose();
        scene.add(new THREE.HemisphereLight(0xfff7e5,0x798075,2.0));
        const key=new THREE.DirectionalLight(0xfff2dc,3.2);key.position.set(-3,4,5);scene.add(key);
        const fill=new THREE.DirectionalLight(0xe9f1ff,1.2);fill.position.set(4,1,3);scene.add(fill);
        const loader=new GLTFLoader();
        const buffers=await Promise.all(uniqueModels.map(async name=>{
          const response=await fetch(`/models/ingredients/${name}.glb`,{signal:abort.signal});if(!response.ok)throw Error("Ingredient model unavailable");
          return {name,data:await response.arrayBuffer()};
        }));
        const models:Array<readonly [string,Object3D]>=[];
        try {
          for(const {name,data} of buffers){
            // Decode one model at a time, yielding between models for page input/paint.
            await new Promise<void>(resolve=>{
              const cancel=deferDecoration(()=>{abort.signal.removeEventListener("abort",stop);resolve();});
              const stop=()=>{cancel();resolve();};
              if(abort.signal.aborted)stop();else abort.signal.addEventListener("abort",stop,{once:true});
            });
            if(disposed||abort.signal.aborted)throw new DOMException("Aborted","AbortError");
            const model=await loader.parseAsync(data,"");models.push([name,model.scene]);
          }
        } catch(error){models.forEach(([,model])=>disposeModel(model));throw error;}
        if(disposed){models.forEach(([,model])=>disposeModel(model));renderer.dispose();environment.dispose();return;}
        const templates=new Map(models),groups:import("three").Group[]=[];
        ingredients.forEach(item=>{
          const model=templates.get(item.model)!.clone(true);model.updateMatrixWorld(true);
          const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
          model.position.sub(center);
          model.traverse(object=>{
            if(!(object instanceof THREE.Mesh))return;
            if(!object.geometry.attributes.normal)object.geometry.computeVertexNormals();
            const materials=Array.isArray(object.material)?object.material:[object.material];
            materials.forEach(material=>{
              if(material instanceof THREE.MeshStandardMaterial){material.flatShading=false;material.roughness=Math.max(.4,material.roughness);}
              Object.values(material).forEach(value=>{if(value instanceof THREE.Texture){value.anisotropy=Math.min(8,renderer!.capabilities.getMaxAnisotropy());value.minFilter=THREE.LinearMipmapLinearFilter;value.magFilter=THREE.LinearFilter;value.generateMipmaps=true;value.needsUpdate=true;}});
            });
          });
          const group=new THREE.Group();group.scale.setScalar(item.size/Math.max(size.x,size.y,size.z));group.add(model);scene.add(group);groups.push(group);
        });
        const render=renderer;
        const nativeResize=()=>{
          // Stable supersampling plus MSAA; no frame-to-frame resolution changes.
          const ratio=Math.min(2,Math.max(1.75,devicePixelRatio),Math.sqrt(4000000/(width*height)));
          render.setPixelRatio(ratio);render.setSize(width,height,false);
          const aspect=width/height;camera.left=-3.2*aspect;camera.right=3.2*aspect;camera.updateProjectionMatrix();
        };
        const nativeDraw=()=>{
          groups.forEach((group,index)=>{const pose=poses[index];group.position.set(pose.x,pose.y,pose.z);group.rotation.set(.28+pose.tilt,-.46+pose.turn,-pose.angle);});
          render.render(scene,camera);
        };
        nativeResize();await render.compileAsync(scene,camera);if(disposed){disposeModel(scene);environment?.dispose();render.dispose();return;}
        nativeDraw();root.dataset.renderer="webgl";
        native={draw:nativeDraw,resize:nativeResize,dispose:()=>{disposeModel(scene);environment?.dispose();render.dispose();}};start();
      }catch(error){
        if(content)disposeModel(content);environment?.dispose();renderer?.dispose();
        if(!disposed){root.dataset.renderer="poster";if(!(error instanceof DOMException&&error.name==="AbortError"))console.warn("Ingredient models use their baked preview.");}
      }
    };
    const contextLost=(event:Event)=>{event.preventDefault();root.dataset.renderer="poster";native?.dispose();native=undefined;};
    canvas.addEventListener("webglcontextlost",contextLost);void initialize();
    return()=>{disposed=true;abort.abort();pause();liveBlooms.clear();impacts.replaceChildren();observer.disconnect();sizing.disconnect();native?.dispose();host.removeEventListener("pointermove",move);host.removeEventListener("pointerleave",leave);host.removeEventListener("pointerdown",down,true);host.removeEventListener("pointerup",release);host.removeEventListener("pointercancel",release);host.removeEventListener("lostpointercapture",release);host.style.cursor=originalCursor;document.removeEventListener("visibilitychange",visibility);reduced.removeEventListener("change",onMotion);canvas.removeEventListener("webglcontextlost",contextLost);};
  },[enabled]);

  return <div ref={ref} className={styles.scene} aria-hidden="true">
    <div ref={inkRef} className={styles.inkLayer}><canvas ref={pigmentRef} className={styles.pigment}/></div>
    <div ref={postersRef} className={styles.posters}>{enabled&&ingredients.map((item,index)=><div className={styles.ingredient} data-ingredient={item.model} key={`${item.model}-${index}`}><Image src={`/models/ingredients/${item.model}.webp`} alt="" width={1536} height={1536} unoptimized loading="eager" /></div>)}</div>
    <canvas ref={canvasRef} className={styles.canvas}/>
    <div ref={impactsRef} className={styles.impactLayer}/>
    <div className={styles.readingSpace}/>
    <span className={styles.caption}>MANY INGREDIENTS.<br/>ONE BOWL, MANY POSSIBILITIES.</span>
  </div>;
}
