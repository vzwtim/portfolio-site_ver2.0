/** Screen-plane capsule contacts, shared by the mesh and baked-image renderers. */
export type CollisionBody = {
  x:number; y:number; vx:number; vy:number; angle:number; omega:number;
  inverseMass:number; inverseInertia:number;
};
export type CollisionShape = { radius:number; halfLength:number; axisAngle?:number };
export type IngredientImpact = { x:number; y:number; speed:number; impulse:number };
type Point={x:number;y:number};
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const dot=(a:Point,b:Point)=>a.x*b.x+a.y*b.y;
const cross=(a:Point,b:Point)=>a.x*b.y-a.y*b.x;
const subtract=(a:Point,b:Point)=>({x:a.x-b.x,y:a.y-b.y});
function ends(body:CollisionBody,shape:CollisionShape):[Point,Point] {
  const angle=body.angle+(shape.axisAngle??0),x=Math.cos(angle)*shape.halfLength,y=Math.sin(angle)*shape.halfLength;
  return [{x:body.x-x,y:body.y-y},{x:body.x+x,y:body.y+y}];
}
function closest(a:Point,b:Point,c:Point,d:Point):[Point,Point] {
  const ab=subtract(b,a),cd=subtract(d,c),ac=subtract(a,c);
  const aa=dot(ab,ab),ee=dot(cd,cd),ff=dot(cd,ac);
  let s=0,t=0;
  if(aa<1e-10&&ee<1e-10)return [a,c];
  if(aa<1e-10)t=clamp(ff/ee,0,1);
  else {
    const cc=dot(ab,ac);
    if(ee<1e-10)s=clamp(-cc/aa,0,1);
    else {
      const bb=dot(ab,cd),denom=aa*ee-bb*bb;
      s=denom>1e-10?clamp((bb*ff-cc*ee)/denom,0,1):0;
      t=(bb*s+ff)/ee;
      if(t<0){t=0;s=clamp(-cc/aa,0,1);}
      else if(t>1){t=1;s=clamp((bb-cc)/aa,0,1);}
    }
  }
  return [{x:a.x+ab.x*s,y:a.y+ab.y*s},{x:c.x+cd.x*t,y:c.y+cd.y*t}];
}

/** Mutates bodies; returns an impact only when their contact points approach. */
export function resolveIngredientCollision(
  a:CollisionBody,b:CollisionBody,shapeA:CollisionShape,shapeB:CollisionShape,restitution=.5,
):IngredientImpact|undefined {
  const [a0,a1]=ends(a,shapeA),[b0,b1]=ends(b,shapeB);
  const [pa,pb]=closest(a0,a1,b0,b1),delta=subtract(pb,pa);
  const distance=Math.hypot(delta.x,delta.y),radius=shapeA.radius+shapeB.radius;
  const inverseMass=a.inverseMass+b.inverseMass;
  if(distance>=radius||inverseMass===0)return;
  let nx=delta.x,ny=delta.y;
  if(distance<1e-8){nx=b.x-a.x;ny=b.y-a.y;if(Math.hypot(nx,ny)<1e-8){nx=1;ny=0;}}
  const length=Math.hypot(nx,ny);nx/=length;ny/=length;
  const normal={x:nx,y:ny};
  const contact={x:(pa.x+nx*shapeA.radius+pb.x-nx*shapeB.radius)/2,y:(pa.y+ny*shapeA.radius+pb.y-ny*shapeB.radius)/2};
  const ra=subtract(contact,a),rb=subtract(contact,b);
  const relative={x:b.vx-b.omega*rb.y-a.vx+a.omega*ra.y,y:b.vy+b.omega*rb.x-a.vy-a.omega*ra.x};
  const normalSpeed=dot(relative,normal);
  // A small, mass-weighted correction prevents persistent intersections.
  const correction=Math.min(.15,Math.max(radius-distance-.002,0)*.65)/inverseMass;
  a.x-=nx*correction*a.inverseMass;a.y-=ny*correction*a.inverseMass;
  b.x+=nx*correction*b.inverseMass;b.y+=ny*correction*b.inverseMass;
  if(normalSpeed>=-.005)return;
  const armA=cross(ra,normal),armB=cross(rb,normal);
  const denominator=inverseMass+armA*armA*a.inverseInertia+armB*armB*b.inverseInertia;
  const impulse=-(1+clamp(restitution,0,1))*normalSpeed/denominator;
  const apply=(direction:Point,amount:number)=>{
    a.vx-=direction.x*amount*a.inverseMass;a.vy-=direction.y*amount*a.inverseMass;
    b.vx+=direction.x*amount*b.inverseMass;b.vy+=direction.y*amount*b.inverseMass;
    a.omega-=cross(ra,direction)*amount*a.inverseInertia;b.omega+=cross(rb,direction)*amount*b.inverseInertia;
  };
  apply(normal,impulse);
  const after={x:b.vx-b.omega*rb.y-a.vx+a.omega*ra.y,y:b.vy+b.omega*rb.x-a.vy-a.omega*ra.x};
  const afterNormal=dot(after,normal);
  const tangent={x:after.x-afterNormal*nx,y:after.y-afterNormal*ny},tLength=Math.hypot(tangent.x,tangent.y);
  if(tLength>1e-7){
    tangent.x/=tLength;tangent.y/=tLength;
    const ta=cross(ra,tangent),tb=cross(rb,tangent);
    const friction=clamp(-dot(after,tangent)/(inverseMass+ta*ta*a.inverseInertia+tb*tb*b.inverseInertia),-.12*impulse,.12*impulse);
    apply(tangent,friction);
  }
  return {...contact,speed:-normalSpeed,impulse};
}
