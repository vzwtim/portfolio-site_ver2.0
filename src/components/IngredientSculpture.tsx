"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Object3D, WebGLRenderer, Material, Texture } from "three";
import styles from "./IngredientSculpture.module.css";

const ingredients = [
  { model:"carrot", x:-2.7, y:.65, size:1.7, angle:.60, phase:0, speed:.84, spin:1 },
  { model:"shiitake", x:-.35, y:2.1, size:1.4, angle:.18, phase:1.1, speed:1.04, spin:-1 },
  { model:"bok-choy", x:2.45, y:1.9, size:1.7, angle:-.65, phase:2.4, speed:.92, spin:1 },
  { model:"napa-cabbage", x:.35, y:-1.95, size:1.6, angle:-.65, phase:3.5, speed:.76, spin:-1 },
  { model:"boiled-egg", x:-2.6, y:-1.85, size:1.1, angle:-.30, phase:4.5, speed:1.15, spin:1 },
  { model:"shiitake", x:2.65, y:-1.95, size:.8, angle:.35, phase:5.8, speed:1.2, spin:-1 },
  { model:"boiled-egg", x:-2.65, y:2.2, size:.65, angle:.45, phase:6.9, speed:.9, spin:-1 },
  { model:"carrot", x:2.8, y:-.25, size:1.0, angle:-.9, phase:8.2, speed:1.1, spin:1 },
];

// One continuous choreography for both the real meshes and their baked previews.
function ingredientPose(item: typeof ingredients[number], time:number, aspect:number, pointerX:number, pointerY:number) {
  const phase=time*.48*item.speed+item.phase;
  const spread=Math.min(1,Math.max(.45,aspect/1.05));
  return {
    x:(item.x+Math.sin(phase)*.48+Math.sin(phase*.57)*.18)*spread+pointerX*.22,
    y:item.y+Math.cos(phase*.83)*.32+Math.sin(phase*1.31)*.12-pointerY*.14,
    z:Math.sin(phase*.7)*.55,
    angle:item.angle+Math.sin(phase*.65)*.33+Math.sin(phase*.38)*.16,
    tilt:Math.sin(phase*.74)*.27,
    turn:time*.13*item.speed*item.spin,
  };
}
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
  const ref=useRef<HTMLDivElement>(null);
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const postersRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const root=ref.current,canvas=canvasRef.current,posters=postersRef.current;
    const host=root?.closest<HTMLElement>("[data-motion-section]");
    if(!root||!canvas||!posters||!host)return;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const abort=new AbortController();
    let disposed=false,visible=false,frame=0,last=0,elapsed=0,width=1,height=1;
    let native: { draw:(time:number,x:number,y:number)=>void;resize:()=>void;dispose:()=>void }|undefined;
    const pointer={x:0,y:0,tx:0,ty:0};
    const tiles=Array.from(posters.children) as HTMLElement[];
    const drawPosters=()=>{
      const unit=height/6.4;
      ingredients.forEach((item,index)=>{
        const tile=tiles[index],pose=ingredientPose(item,reduced.matches?0:elapsed,width/height,pointer.x,pointer.y);
        tile.style.width=`${item.size*unit*1.325}px`;
        tile.style.transform=`translate3d(${pose.x*unit}px,${-pose.y*unit}px,0) translate(-50%,-50%) rotate(${pose.angle}rad)`;
      });
    };
    const resize=()=>{const rect=root.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);drawPosters();native?.resize();};
    const draw=(now:number)=>{
      frame=0;if(disposed||!visible||document.hidden){last=0;return;}
      const dt=last?Math.min((now-last)/1000,.05):0;last=now;
      if(!reduced.matches)elapsed+=dt;
      const damping=1-Math.exp(-dt*6);
      pointer.x+=(pointer.tx-pointer.x)*damping;pointer.y+=(pointer.ty-pointer.y)*damping;
      drawPosters();
      native?.draw(elapsed,pointer.x,pointer.y);
      if(!reduced.matches)frame=requestAnimationFrame(draw);
    };
    const start=()=>{if(!frame&&!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(draw);};
    const pause=()=>{cancelAnimationFrame(frame);frame=0;last=0;};
    const move=(event:PointerEvent)=>{if(reduced.matches)return;const rect=host.getBoundingClientRect();pointer.tx=(event.clientX-rect.left)/rect.width*2-1;pointer.ty=(event.clientY-rect.top)/rect.height*2-1;};
    const leave=()=>{pointer.tx=0;pointer.ty=0;};
    const visibility=()=>{if(document.hidden)pause();else start();};
    const onMotion=()=>{leave();start();};
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)start();else pause();});observer.observe(root);
    const sizing=new ResizeObserver(resize);sizing.observe(root);
    host.addEventListener("pointermove",move,{passive:true});host.addEventListener("pointerleave",leave);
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
        const models=await Promise.all(uniqueModels.map(async name=>{
          const response=await fetch(`/models/ingredients/${name}.glb`,{signal:abort.signal});if(!response.ok)throw Error("Ingredient model unavailable");
          const model=await loader.parseAsync(await response.arrayBuffer(),"");
          return [name,model.scene] as const;
        }));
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
        const nativeDraw=(time:number,x:number,y:number)=>{
          groups.forEach((group,index)=>{const pose=ingredientPose(ingredients[index],time,width/height,x,y);group.position.set(pose.x,pose.y,pose.z);group.rotation.set(.28+pose.tilt+y*.16,-.46+pose.turn+x*.22,-pose.angle);});
          render.render(scene,camera);
        };
        nativeResize();await render.compileAsync(scene,camera);if(disposed){disposeModel(scene);environment?.dispose();render.dispose();return;}
        nativeDraw(elapsed,pointer.x,pointer.y);root.dataset.renderer="webgl";
        native={draw:nativeDraw,resize:nativeResize,dispose:()=>{disposeModel(scene);environment?.dispose();render.dispose();}};start();
      }catch(error){
        if(content)disposeModel(content);environment?.dispose();renderer?.dispose();
        if(!disposed){root.dataset.renderer="poster";if(!(error instanceof DOMException&&error.name==="AbortError"))console.warn("Ingredient models use their baked preview.");}
      }
    };
    const contextLost=(event:Event)=>{event.preventDefault();root.dataset.renderer="poster";native?.dispose();native=undefined;};
    canvas.addEventListener("webglcontextlost",contextLost);void initialize();
    return()=>{disposed=true;abort.abort();pause();observer.disconnect();sizing.disconnect();native?.dispose();host.removeEventListener("pointermove",move);host.removeEventListener("pointerleave",leave);document.removeEventListener("visibilitychange",visibility);reduced.removeEventListener("change",onMotion);canvas.removeEventListener("webglcontextlost",contextLost);};
  },[]);

  return <div ref={ref} className={styles.scene} aria-hidden="true">
    <div ref={postersRef} className={styles.posters}>{ingredients.map((item,index)=><div className={styles.ingredient} key={`${item.model}-${index}`}><Image src={`/models/ingredients/${item.model}.webp`} alt="" width={1536} height={1536} unoptimized loading="eager" /></div>)}</div>
    <canvas ref={canvasRef} className={styles.canvas}/>
    <div className={styles.readingSpace}/>
    <span className={styles.caption}>MANY INGREDIENTS.<br/>ONE BOWL, MANY POSSIBILITIES.</span>
  </div>;
}
