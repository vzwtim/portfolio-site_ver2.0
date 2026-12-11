import {resolveIngredientCollision, type CollisionBody} from '../ingredientCollision';
const circle={radius:.5,halfLength:0};
const body=(values:Partial<CollisionBody>={}):CollisionBody=>({x:0,y:0,vx:0,vy:0,angle:0,omega:0,inverseMass:1,inverseInertia:8,...values});
const energy=(b:CollisionBody)=>(b.vx*b.vx+b.vy*b.vy)/b.inverseMass/2+b.omega*b.omega/b.inverseInertia/2;

test('a thrown ingredient transfers momentum without creating kinetic energy',()=>{
 const a=body({x:-.45,vx:4}),b=body({x:.45}),before=energy(a)+energy(b);
 const impact=resolveIngredientCollision(a,b,circle,circle,.5);
 expect(impact?.speed).toBeCloseTo(4);expect(a.vx+b.vx).toBeCloseTo(4);
 expect(b.vx).toBeGreaterThan(a.vx);expect(energy(a)+energy(b)).toBeLessThanOrEqual(before);
});
test('different masses preserve total linear momentum',()=>{
 const a=body({x:-.45,vx:3,inverseMass:.5}),b=body({x:.45,vx:-1});
 resolveIngredientCollision(a,b,circle,circle,.55);
 expect(a.vx*2+b.vx).toBeCloseTo(5);expect(b.vx).toBeGreaterThan(0);
});
test('an off-center capsule impact produces rotation',()=>{
 const a=body({x:-.6,y:.4,vx:3}),b=body({x:.1});
 expect(resolveIngredientCollision(a,b,{radius:.2,halfLength:.5},{radius:.4,halfLength:0})).toBeDefined();
 expect(Math.abs(a.omega)).toBeGreaterThan(.1);expect(b.vx).toBeGreaterThan(0);
});
test('an elongated ingredient is hit at its end, not just its center',()=>{
 const a=body({x:0,vx:2}),b=body({x:1.1});
 expect(resolveIngredientCollision(a,b,{radius:.2,halfLength:.8},{radius:.25,halfLength:0})).toBeDefined();
});
test('separating contacts do not bounce a second time or emit impacts',()=>{
 const a=body({x:-.45,vx:-2}),b=body({x:.45,vx:2});
 expect(resolveIngredientCollision(a,b,circle,circle)).toBeUndefined();
 expect(a.vx).toBe(-2);expect(b.vx).toBe(2);
});
test('a held ingredient pushes the other without moving itself',()=>{
 const a=body({x:-.45,vx:4,inverseMass:0,inverseInertia:0}),b=body({x:.45});
 resolveIngredientCollision(a,b,circle,circle);
 expect(a.x).toBe(-.45);expect(a.vx).toBe(4);expect(b.vx).toBeGreaterThan(0);
});
test('coincident and parallel capsules remain finite',()=>{
 const a=body({vx:2}),b=body();
 resolveIngredientCollision(a,b,{radius:.3,halfLength:.6},{radius:.3,halfLength:.6});
 [...Object.values(a),...Object.values(b)].forEach(value=>expect(Number.isFinite(value)).toBe(true));
});
test('120 Hz substeps catch a fast throw between display frames',()=>{
 const a=body({x:-1.2,vx:18}),b=body({x:0});let hits=0;
 for(let step=0;step<8;step++){a.x+=a.vx/120;b.x+=b.vx/120;if(resolveIngredientCollision(a,b,{radius:.2,halfLength:0},{radius:.2,halfLength:0}))hits++;}
 expect(hits).toBeGreaterThan(0);expect(b.vx).toBeGreaterThan(0);
});
test('off-center elastic contact plus friction does not create energy',()=>{
 const a=body({x:-.6,y:.4,vx:3,vy:-1,omega:.8}),b=body({x:.1,vy:1,omega:-.2,inverseMass:.7,inverseInertia:5});
 const before=energy(a)+energy(b);
 const impact=resolveIngredientCollision(a,b,{radius:.2,halfLength:.5},{radius:.4,halfLength:0},1);
 expect(impact).toBeDefined();expect(energy(a)+energy(b)).toBeLessThanOrEqual(before+1e-8);
});
test('stationary overlap emits no impact or artificial velocity',()=>{
 const a=body({x:-.4}),b=body({x:.4});
 expect(resolveIngredientCollision(a,b,circle,circle)).toBeUndefined();
 expect(a.vx).toBe(0);expect(b.vx).toBe(0);expect(a.omega).toBe(0);expect(b.omega).toBe(0);
});
