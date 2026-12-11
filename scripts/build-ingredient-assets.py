# Run: blender -b --python scripts/build-ingredient-assets.py -- --meat-kit /path/to/food-meat-kit.glb
# Download the CC0 source kit from https://3d.freegameui.net/en/models/food-meat-kit
from pathlib import Path
import argparse, sys
parser=argparse.ArgumentParser()
parser.add_argument('--meat-kit', required=True)
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
import bpy, math, random
from mathutils import Vector
BASE=str(Path(__file__).resolve().parents[1]/'public/models/ingredients')
def reset():bpy.ops.wm.read_factory_settings(use_empty=True)
def finish(name):
 for o in bpy.context.scene.objects:
  if o.type=='MESH':
   for p in o.data.polygons:p.use_smooth=True
 bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=bpy.context.selected_objects[0]
 bpy.ops.export_scene.gltf(filepath=f'{BASE}/{name}.glb',export_format='GLB',use_selection=True,export_apply=True)
def surface(name,base,roughness=.4):
 m=bpy.data.materials.new(name);m.diffuse_color=(*base,1);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*base,1);bs.inputs['Roughness'].default_value=roughness
 noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=35;noise.inputs['Detail'].default_value=3
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.15;bump.inputs['Distance'].default_value=.025;l.new(noise.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],bs.inputs['Normal'])
 return m
def mesh(name,vertices,faces,mat):
 d=bpy.data.meshes.new(name);d.from_pydata(vertices,[],faces);d.update();o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.data.materials.append(mat);return o
# Keep only the PBR pork belly piece from the CC0 meat kit.
reset();bpy.ops.import_scene.gltf(filepath=args.meat_kit)
for o in list(bpy.context.scene.objects):
 if o.type!='MESH' or o.name!='PB_Block':bpy.data.objects.remove(o,do_unlink=True)
for o in bpy.context.scene.objects:
 bevel=o.modifiers.new('Soft cut edges','BEVEL');bevel.width=.0015;bevel.segments=4
finish('pork')
# Wood ear: thin, thickened, irregular cupped lobes with curled, ruffled rims.
reset();brown=surface('Glossy wood ear skin',(.057,.020,.008),.29)
for lobe in range(3):
 vertices=[];faces=[];N=180;R=64;offset=lobe*2.1
 for j in range(R+1):
  u=j/R
  for i in range(N):
   a=2*math.pi*i/N;edge=1+.17*math.sin(3*a+offset)+.08*math.sin(7*a+offset)+.035*math.sin(17*a)
   r=.65*u*edge;fold=.18*math.sin(5*a+offset)*u**2+.08*math.sin(11*a-offset)*u**4
   x=r*math.cos(a);y=r*.68*math.sin(a);z=.25*u*u+fold+.12*math.sin(a)*u
   tilt=(lobe-1)*.4;vertices.append((x+(.22 if lobe==1 else -.15)*lobe,y*math.cos(tilt)-z*math.sin(tilt)+lobe*.06,y*math.sin(tilt)+z*math.cos(tilt)+lobe*.08))
 for j in range(R):
  for i in range(N):a=j*N+i;b=j*N+(i+1)%N;faces.append((a,b,b+N,a+N))
 o=mesh('Ruffled ear lobe',vertices,faces,brown);solid=o.modifiers.new('Soft gelatinous thickness','SOLIDIFY');solid.thickness=.025
finish('wood-ear')
# Cooked tailless prawn: one continuous curved mesh with rounded flesh and shallow segment grooves.
reset();pink=surface('Cooked prawn flesh',(.91,.49,.35),.37);ivory=surface('Prawn ivory stripes',(.99,.84,.70),.41)
verts=[];faces=[];N=320;R=96
for j in range(N+1):
 t=j/N;a=-.45*math.pi+t*1.48*math.pi;rad=.43+.025*math.sin(math.pi*t);center=Vector((rad*math.cos(a),rad*math.sin(a),.045*math.sin(t*math.pi)))
 taper=(.255*(1-t)**.45+.032)*min(1,(t/.08)**.4 if t else .01)*min(1,((1-t)/.07)**.4 if t<1 else .01)
 crease=1-.055*math.exp(-((math.sin(t*7*math.pi))/.12)**2)
 for i in range(R):
  v=i/R*2*math.pi;normal=Vector((math.cos(a),math.sin(a),0));p=center+normal*(taper*crease*math.cos(v))+Vector((0,0,taper*.84*math.sin(v)));verts.append(tuple(p))
for j in range(N):
 for i in range(R):k=j*R+i;l=j*R+(i+1)%R;faces.append((k,l,l+R,k+R))
faces.extend([tuple(range(R-1,-1,-1)),tuple(N*R+i for i in range(R))]);o=mesh('Continuous peeled prawn',verts,faces,pink);o.data.materials.append(ivory)
for index,p in enumerate(o.data.polygons):
 j=index//R;t=j/N
 if abs(math.sin(t*7*math.pi))<.12:p.material_index=1
finish('peeled-shrimp')
# Peeled bamboo: cream conical core, delicate growth rings, three asymmetrical overlapping sheaths.
reset();cream=surface('Bamboo flesh',(.91,.79,.52),.48);pale=surface('Tender outer skin',(.81,.68,.41),.46)
verts=[];faces=[];N=160;R=160
for j in range(R+1):
 t=j/R;z=-.85+1.9*t;radius=.57*(1-t)**.78+.006;ring=1+.009*math.sin(t*95)
 for i in range(N):
  a=i/N*2*math.pi;rr=radius*ring*(1+.012*math.cos(7*a+4*t));verts.append((rr*math.cos(a)+.08*t*t,rr*.82*math.sin(a),z+.006*math.sin(a*4)*(1-t)))
for j in range(R):
 for i in range(N):k=j*N+i;l=j*N+(i+1)%N;faces.append((k,l,l+N,k+N))
faces.extend([tuple(range(N-1,-1,-1)),tuple(R*N+i for i in range(N))]);mesh('Peeled bamboo core',verts,faces,cream)
for band in range(3):
 verts=[];faces=[];N=64;R=64;start=-.9+band*2.1
 for j in range(R+1):
  t=j/R;z=-.87+t*(1.1+band*.18);ratio=(z+.85)/1.9;r=.57*max(.001,1-ratio)**.78+.016
  for i in range(N+1):
   u=i/N;a=start+(u-.5)*2.7*(1-t)**.6;rr=r+.018*math.sin(math.pi*t);verts.append((rr*math.cos(a)+.08*ratio**2,rr*.82*math.sin(a),z))
 for j in range(R):
  for i in range(N):k=j*(N+1)+i;faces.append((k,k+1,k+N+2,k+N+1))
 o=mesh('Bamboo sheath',verts,faces,pale);solid=o.modifiers.new('Tender skin thickness','SOLIDIFY');solid.thickness=.008
finish('bamboo-shoot')
