# The squad's helicopter, built by this script in Blender: a twin-engine utility transport (four blades, a wheeled gear, sliding
# cabin doors open, a canted tail rotor, a stabilator). No downloaded model: the hull is lofted from cross-sections, the rest
# from simple solids; the shading in every crease (ambient occlusion) is baked into the vertex colours.
#   BL_OUT=heli.json [BL_PREVIEW=prefix] python bl_heli.py          (python: one with bpy installed)
# Here: metres, +Y the nose, +Z up, +X its right; the ground at Z 0 under its wheels.
# Out: parts {name, pivot, pos, nor, col, idx} in the game's model frame (x across with +x its left, y up, z along, nose +z; metres).
import bpy,bmesh,math,os,json
from mathutils import Vector,Matrix
OUT=os.environ.get('BL_OUT');PREVIEW=os.environ.get('BL_PREVIEW')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
# its colours (sRGB 0..1)
COL={'body':(.33,.36,.255),'dark':(.07,.072,.076),'glass':(.05,.07,.085),'cabin':(.2,.23,.2),'black':(.09,.092,.096),'tyre':(.07,.07,.074),'metal':(.3,.31,.32),'tip':(.68,.56,.15)}
MATS={}
def mat(name):
    if name not in MATS:
        m=bpy.data.materials.new(name);m.diffuse_color=(*COL[name],1);MATS[name]=m
    return MATS[name]
def obj_from_bm(bm,name,mats):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
    ob=bpy.data.objects.new(name,me);sc.collection.objects.link(ob)
    for m in mats:me.materials.append(mat(m))
    return ob
def ring_pt(s,a):
    """a point of a cross-section: s = dict(y, zb bottom, zt top, zw the height it's widest at, hw half-width, nt, nb roundness above and below, x0)"""
    ca,sa=math.cos(a),math.sin(a);n=s.get('nt',2.6) if sa>=0 else s.get('nb',3.2)
    x=s['hw']*(abs(ca)**(2/n))*(1 if ca>=0 else -1)
    z=s['zw']+(s['zt']-s['zw'])*(abs(sa)**(2/n)) if sa>=0 else s['zw']-(s['zw']-s['zb'])*(abs(sa)**(2/n))
    return Vector((s.get('x0',0)+x,s['y'],z))
def loft(bm,st,K=24,cap0=True,cap1=True,mi=0,pick=None):
    """rings of K points through the stations, joined; pick(i,k) gives a face's material (i: between stations i and i+1, k: between ring points k and k+1)"""
    rings=[[bm.verts.new(ring_pt(s,2*math.pi*k/K)) for k in range(K)] for s in st]
    for i in range(len(rings)-1):
        for k in range(K):
            m=pick(i,k) if pick else mi
            if m is None:continue
            f=bm.faces.new((rings[i][k],rings[i][(k+1)%K],rings[i+1][(k+1)%K],rings[i+1][k]));f.material_index=m;f.smooth=True
    for c,r in((cap0,rings[0]),(cap1,rings[-1])):
        if c:
            f=bm.faces.new(r);f.material_index=c if (isinstance(c,int) and not isinstance(c,bool)) else mi
    return rings
def box(bm,c,h,mi=0,rot=None,smooth=False):
    """a block: centre c, half sizes h, rot a Matrix"""
    vs=[]
    for dx in(-1,1):
        for dy in(-1,1):
            for dz in(-1,1):
                p=Vector((dx*h[0],dy*h[1],dz*h[2]))
                if rot is not None:p=rot@p
                vs.append(bm.verts.new(Vector(c)+p))
    for q in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)):
        f=bm.faces.new([vs[i] for i in q]);f.material_index=mi;f.smooth=smooth
    return vs
def cyl(bm,p0,p1,r0,r1=None,K=12,mi=0,caps=True,smooth=True):
    """a round bar from p0 to p1"""
    r1=r0 if r1 is None else r1;p0=Vector(p0);p1=Vector(p1);ax=(p1-p0).normalized();u=ax.orthogonal().normalized();v=ax.cross(u)
    a=[bm.verts.new(p0+(u*math.cos(2*math.pi*k/K)+v*math.sin(2*math.pi*k/K))*r0) for k in range(K)]
    b=[bm.verts.new(p1+(u*math.cos(2*math.pi*k/K)+v*math.sin(2*math.pi*k/K))*r1) for k in range(K)]
    for k in range(K):
        f=bm.faces.new((a[k],a[(k+1)%K],b[(k+1)%K],b[k]));f.material_index=mi;f.smooth=smooth
    if caps:
        for r in(a,b):
            f=bm.faces.new(r);f.material_index=mi
def wheel(bm,c,r,w,mi_tyre,mi_hub,K=16):
    """a wheel on an axle along X: a tyre with rounded shoulders and a hub"""
    c=Vector(c);prof=[(-w/2,r*.62),(-w/2,r*.88),(-w*.3,r),(w*.3,r),(w/2,r*.88),(w/2,r*.62)]
    rings=[[bm.verts.new(c+Vector((px,pr*math.cos(2*math.pi*k/K),pr*math.sin(2*math.pi*k/K)))) for k in range(K)] for px,pr in prof]
    for i in range(len(rings)-1):
        for k in range(K):
            f=bm.faces.new((rings[i][k],rings[i][(k+1)%K],rings[i+1][(k+1)%K],rings[i+1][k]));f.material_index=mi_tyre;f.smooth=True
    for r_ in(rings[0],rings[-1]):
        f=bm.faces.new(r_);f.material_index=mi_hub

# ------------------------------------------------------------------ the hull
# stations nose to tail. The cabin's floor .55 off the ground, its roof at 2.02; the boom rises behind the cabin.
S=lambda y,zb,zt,zw,hw,nt=2.6,nb=3.4:dict(y=y,zb=zb,zt=zt,zw=zw,hw=hw,nt=nt,nb=nb)
HULL=[S(5.02,.98,1.16,1.07,.10,2,2),S(4.9,.84,1.28,1.06,.34,2.1,2.2),S(4.62,.66,1.42,1.04,.62,2.2,2.5),S(4.25,.54,1.52,1.0,.84,2.4,2.8),
      S(3.92,.47,1.8,.98,.97,2.8,3.1),S(3.6,.45,2.0,.98,1.03,3.4,3.3),S(3.05,.45,2.04,.98,1.05,4.2,3.5),S(2.35,.45,2.04,.98,1.06,5,3.6),
      S(2.12,.45,2.04,.98,1.06,5,3.6),S(1.2,.45,2.04,.98,1.06,5,3.6),S(.26,.45,2.04,.98,1.06,5,3.6),S(.04,.46,2.04,.98,1.06,5,3.6),
      S(-.6,.5,2.03,1.0,1.04,4,3.4),S(-1.3,.62,2.0,1.08,.95,2.7,3.0),S(-2.0,.82,1.95,1.2,.78,2.5,2.7),S(-2.7,1.02,1.9,1.34,.58,2.4,2.5),
      S(-3.4,1.14,1.86,1.44,.44,2.3,2.4),S(-4.4,1.2,1.82,1.48,.36,2.2,2.3),S(-5.4,1.26,1.79,1.5,.3,2.2,2.2),S(-6.3,1.3,1.76,1.52,.25,2.1,2.1),S(-6.95,1.34,1.74,1.53,.2,2,2)]
def densify(st,gap=.34):   # stations no further apart than gap, the new ones halfway between their neighbours' shapes
    out=[st[0]]
    for a,b in zip(st,st[1:]):
        n=max(1,math.ceil(abs(a['y']-b['y'])/gap-1e-6))
        for j in range(1,n+1):
            t=j/n;out.append({k:a[k]+(b[k]-a[k])*t for k in a})
    return out
HULL=densify(HULL)
K=32;ANG=lambda k:360*k/K     # ring point k at this angle: 0 its right side, 90 the top
def hull_pick(i,k):
    a=ANG(k+.5);y0,y1=HULL[i]['y'],HULL[i+1]['y'];ym=(y0+y1)/2
    up=a if a<=90 else 180-a if a<=180 else None     # degrees above the waist, None below it
    if 3.6<ym<4.25 and up is not None and up>24:return 1                  # the windscreen
    if 2.35<ym<3.6 and up is not None and 10<up<50:return 1                # the cockpit doors' windows
    if 3.85<ym<4.62 and a>180 and 28<min(a-180,360-a)<62:return 1          # the chin windows, low on the nose
    if .26<ym<2.12 and (up is not None and up<60 or up is None and min(a-180,360-a)<24):return None   # the cabin doors' openings, both sides
    return 0
bm=bmesh.new()
hr=loft(bm,HULL,K,cap0=True,cap1=True,pick=hull_pick)
# inside the open cabin: a floor, a ceiling, a bulkhead at each end (the hull's own section there, filled)
for c,h in(((0,1.19,.6),(1.0,.94,.03)),((0,1.19,1.95),(.8,.94,.03))):box(bm,c,h,mi=3)
for i,s_ in enumerate(HULL):
    if abs(s_['y']-2.12)<1e-6 or abs(s_['y']-.26)<1e-6:
        f=bm.faces.new([bm.verts.new(v.co+Vector((0,-.02 if s_['y']>1 else .02,0))) for v in hr[i]]);f.material_index=3
for y in(.55,1.75):   # two rows of seats across it
    box(bm,(0,y,.86),(.86,.12,.22),mi=4);box(bm,(0,y+(.1 if y<1 else -.1),1.25),(.86,.035,.28),mi=4)
# the cabin doors slid back along the hull, a window in each
for sx in(-1,1):
    box(bm,(sx*1.105,-.72,1.3),(.025,.9,.62),mi=0);box(bm,(sx*1.135,-.72,1.5),(.012,.42,.26),mi=1)
    box(bm,(sx*1.07,1.19,2.0),(.03,1.0,.03),mi=5)                           # the door's top rail
    box(bm,(sx*1.085,3.3,1.0),(.01,.42,.02),mi=5)                            # a step under the cockpit door
# the engines: a nacelle each side of the rotor's pylon, an intake at the front, an exhaust turned outward at the back
NAC=lambda y,zb,zt,hw:dict(y=y,zb=zb,zt=zt,zw=(zb+zt)/2,hw=hw,nt=3,nb=3)
for sx in(-1,1):
    st=[dict(NAC(1.55,2.08,2.5,.2),x0=sx*.62),dict(NAC(1.35,1.98,2.64,.33),x0=sx*.62),dict(NAC(.6,1.95,2.7,.38),x0=sx*.63),dict(NAC(-.6,1.95,2.68,.38),x0=sx*.64),dict(NAC(-1.25,1.98,2.56,.3),x0=sx*.66),dict(NAC(-1.6,2.04,2.46,.2),x0=sx*.68)]
    loft(bm,st,16,cap0=2,cap1=2)
    cyl(bm,(sx*.68,-1.5,2.27),(sx*.98,-1.95,2.3),.17,.15,K=12,mi=2)          # the exhaust
    box(bm,(sx*.62,1.52,2.3),(.14,.05,.15),mi=2)                             # the intake's mouth
# the rotor's pylon between them, and the gearbox fairing running back to the boom
PY=lambda y,zt,hw:dict(y=y,zb=1.95,zt=zt,zw=2.1,hw=hw,nt=2.4,nb=4)
loft(bm,[PY(2.0,2.12,.2),PY(1.6,2.5,.3),PY(1.0,2.86,.34),PY(.3,2.95,.36),PY(-.4,2.86,.34),PY(-1.4,2.5,.3),PY(-2.4,2.1,.22),PY(-3.0,1.98,.12)],14,cap0=True,cap1=True)
cyl(bm,(0,.45,2.9),(0,.45,3.2),.14,.12,K=12,mi=5)                            # the mast
# the tail: a fin swept up and back, the stabilator across the boom's end, a tail wheel
FIN=lambda y,z,ch,th:(y,z,ch,th)
fin=[(-6.55,1.5,1.25,.2),(-6.95,2.1,1.05,.17),(-7.35,2.75,.9,.14),(-7.7,3.38,.72,.1)]     # (leading edge y, height, chord, thickness)
rings=[]
for y,z,ch,th in fin:
    pts=[(0,0),(.22,.5),(.6,.42),(1,.08),(1,-.08),(.6,-.42),(.22,-.5)]         # an aerofoil-ish section: (along the chord, across)
    rings.append([bm.verts.new((px*th,y-pc*ch,z)) for pc,px in pts])
for i in range(len(rings)-1):
    n=len(rings[i])
    for k in range(n):
        f=bm.faces.new((rings[i][k],rings[i][(k+1)%n],rings[i+1][(k+1)%n],rings[i+1][k]));f.smooth=True
bm.faces.new(rings[-1]);bm.faces.new(rings[0])
box(bm,(0,-6.75,1.56),(1.95,.42,.035),mi=0)                                   # the stabilator
cyl(bm,(0,-4.3,1.2),(0,-4.55,.3),.045,K=8,mi=5);wheel(bm,(0,-4.58,.2),.2,.13,6,5,K=12)   # the tail wheel on its leg
# the main gear: a wheel each side on a leg out from the hull under the cockpit door, a strut up to the hull
for sx in(-1,1):
    wheel(bm,(sx*1.36,2.62,.33),.33,.2,6,5)
    cyl(bm,(sx*.98,2.62,.62),(sx*1.25,2.62,.34),.07,K=8,mi=5);cyl(bm,(sx*1.24,2.62,.36),(sx*1.06,2.3,1.22),.05,K=8,mi=5);cyl(bm,(sx*1.0,1.9,.55),(sx*1.24,2.6,.36),.045,K=8,mi=5)
# small things that sell it: pitot tubes on the nose, an antenna and a beacon mount on the boom, a hoist over the right door, cable cutters
for sx in(-1,1):cyl(bm,(sx*.3,4.55,1.5),(sx*.3,4.95,1.52),.02,K=6,mi=5)
box(bm,(0,-2.9,1.99),(.012,.3,.14),mi=5);box(bm,(0,-4.9,1.86),(.012,.2,.1),mi=5);box(bm,(0,3.5,2.14),(.012,.16,.1),mi=5)
cyl(bm,(1.1,2.0,2.1),(1.32,1.75,2.12),.06,K=8,mi=5)
for (y0,z0),(y1,z1) in(((4.25,1.53),(3.92,1.81)),((3.92,1.81),(3.6,2.01))):
    cyl(bm,(0,y0,z0+.012),(0,y1,z1+.012),.028,K=6,mi=0)
for sx in(-1,1):cyl(bm,(sx*.95,3.6,1.62),(sx*.62,3.6,1.98),.026,K=6,mi=0)
body=obj_from_bm(bm,'body',['body','glass','black','cabin','dark','metal','tyre'])

# ------------------------------------------------------------------ the main rotor: its hub and four blades (about the mast's top)
HUB=Vector((0,.45,3.2));R=7.2
bm=bmesh.new();bh=bmesh.new()
cyl(bh,(0,0,-.06),(0,0,.14),.3,.24,K=12,mi=0);cyl(bh,(0,0,.14),(0,0,.3),.12,.1,K=10,mi=0)
for q in range(4):
    rot=Matrix.Rotation(math.radians(90*q+20),4,'Z');cone=math.radians(2.5)
    def P(r,c,t):   # r along the blade, c along its chord (+ forward, the leading edge), t up
        return rot@Vector((r*math.cos(cone),c,r*math.sin(cone)+t))
    cyl(bh,rot@Vector((.2,0,.04)),rot@Vector((.95,0,.07)),.07,.06,K=8,mi=0)     # the blade's root fitting (with the hub: the game blurs the blades themselves into a disc)
    st=[(.9,.2,0),(1.2,.25,0),(6.55,.25,0),(6.9,.23,-.1),(7.2,.14,-.3)]         # (radius, half-chord, sweep back): the tip swept
    rr=[]
    for r,hc,sw in st:
        sec=[(hc,0),(hc*.5,.022),(-hc*.4,.02),(-hc,0),(-hc*.4,-.012),(hc*.5,-.016)]
        rr.append([bm.verts.new(P(r,c+sw,t)) for c,t in sec])
    for i in range(len(rr)-1):
        n=len(rr[i])
        for k in range(n):
            f=bm.faces.new((rr[i][k],rr[i][(k+1)%n],rr[i+1][(k+1)%n],rr[i+1][k]));f.material_index=1 if i>=2 else 0;f.smooth=True
    bm.faces.new(rr[0]);bm.faces.new(rr[-1])
rotor=obj_from_bm(bm,'rotor',['black','tip','metal']);rotor.location=HUB
hub=obj_from_bm(bh,'hub',['black','tip','metal']);hub.location=HUB

# ------------------------------------------------------------------ the tail rotor: on the fin's right side, canted
TR=Vector((.2,-7.5,3.02));cant=Matrix.Rotation(math.radians(-20),4,'Y')
bm=bmesh.new()
cyl(bm,(-.02,0,0),(.12,0,0),.1,.08,K=10,mi=0)
for q in range(4):
    rot=Matrix.Rotation(math.radians(90*q+30),4,'X')
    vs=[]
    for r,hc in((.14,.08),(.3,.13),(1.42,.13),(1.5,.08)):
        vs.append([bm.verts.new(rot@Vector((x,c,r))) for c,x in((hc,.1),(0,.112),(-hc,.1),(0,.09))])
    for i in range(len(vs)-1):
        for k in range(4):
            f=bm.faces.new((vs[i][k],vs[i][(k+1)%4],vs[i+1][(k+1)%4],vs[i+1][k]));f.material_index=0;f.smooth=True
    bm.faces.new(vs[0]);bm.faces.new(vs[-1])
tail=obj_from_bm(bm,'tail',['black','tip'])
tail.matrix_world=Matrix.Translation(TR)@cant

bpy.context.view_layer.update()
for ob in(body,rotor,hub,tail):
    try:
        bpy.context.view_layer.objects.active=ob
        for o in sc.objects:o.select_set(o is ob)
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    except Exception as e:print('smooth by angle:',e)

# ------------------------------------------------------------------ shading baked into the corners' colours (ambient occlusion)
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=int(os.environ.get('BL_AO','96'))
try:sc.cycles.use_denoising=False
except Exception:pass
w=bpy.data.worlds.new('w');sc.world=w
try:w.light_settings.distance=2.2
except Exception as e:print('ao distance',e)
gp=bmesh.new();box(gp,(0,-1,-.02),(14,14,.02));ground=obj_from_bm(gp,'ground',['dark'])
def bake_ao(ob,hide=()):
    me=ob.data
    if 'ao' not in me.color_attributes:me.color_attributes.new('ao','FLOAT_COLOR','CORNER')
    me.color_attributes.active_color=me.color_attributes['ao']
    try:me.color_attributes.render_color_index=me.color_attributes.find('ao')
    except Exception:pass
    for o in sc.objects:o.select_set(o is ob);o.hide_render=o in hide
    bpy.context.view_layer.objects.active=ob
    sc.render.bake.target='VERTEX_COLORS'
    bpy.ops.object.bake(type='AO')
    for o in sc.objects:o.hide_render=False
bake_ao(body,hide=(rotor,tail));bake_ao(rotor,hide=(body,tail,ground));bake_ao(hub,hide=(tail,ground,rotor));bake_ao(tail,hide=(rotor,ground))
# a corner buried inside another part (the hull under a nacelle, under a slid-back door) bakes pitch black and drags a dark
# triangle out across the faces round it: give those a middling value, so what shows is a soft shadow where the parts meet
for ob in(body,rotor,hub,tail):
    for d in ob.data.color_attributes['ao'].data:
        if d.color[0]<.05:d.color=(.5,.5,.5,1)


# ------------------------------------------------------------------ out: parts in the game's frame, colours with the shading in them
def lin2srgb(c):return 12.92*c if c<.0031308 else 1.055*c**(1/2.4)-.055
def export(ob,name,pick=None,pivot=None,aok=.8):
    me=ob.data;me.calc_loop_triangles();W=ob.matrix_world;N3=W.to_3x3().inverted().transposed()
    ao=me.color_attributes['ao'].data
    try:cn=[c.vector for c in me.corner_normals]
    except Exception:cn=[l.normal for l in me.loops]
    key={};pos=[];nor=[];col=[];idx=[]
    piv=Vector(pivot) if pivot is not None else Vector((0,0,0))
    for t in me.loop_triangles:
        mname=me.materials[t.material_index].name
        if pick and not pick(mname):continue
        for li in t.loops:
            v=W@me.vertices[me.loops[li].vertex_index].co;n=(N3@cn[li]).normalized();a=ao[li].color[0]
            a=1-aok+aok*min(1,a*1.25);base=COL[mname];c=tuple(round(max(0,min(1,base[k]*a)),3) for k in range(3))
            p=(round(-v.x,4),round(v.z,4),round(v.y,4));q=(round(-n.x,3),round(n.z,3),round(n.y,3))
            k=(p,q,c);i=key.get(k)
            if i is None:i=key[k]=len(pos);pos.append(p);nor.append(q);col.append(c)
            idx.append(i)
    # (x -> -x together with the swap of y and z is a turn, not a mirror: the triangles keep their winding)
    return dict(name=name,pivot=[round(-piv.x,4),round(piv.z,4),round(piv.y,4)],pos=pos,nor=nor,col=col,idx=idx)
parts=[export(body,'body',lambda m:m!='glass'),export(body,'glass',lambda m:m=='glass'),export(hub,'hub',pivot=HUB),export(rotor,'blades',pivot=HUB),export(tail,'tail',pivot=TR)]
for p in parts:print(p['name'],len(pos:=p['pos']),'verts',len(p['idx'])//3,'tris','pivot',p['pivot'])
if OUT:json.dump(dict(parts=parts,hub=[round(-HUB.x,4),round(HUB.z,4),round(HUB.y,4)],R=R,tr=[round(-TR.x,4),round(TR.z,4),round(TR.y,4)],cant=-20),open(OUT,'w'))

# ------------------------------------------------------------------ a look at it
if PREVIEW:
    ground.hide_render=True
    try:rotor.visible_shadow=False   # (its blades' shadows across the hull read as dark patches in a still)
    except Exception as e:print(e)
    for ob in(body,rotor,hub,tail):
        for m in ob.data.materials:
            m.use_nodes=True;nt=m.node_tree;b=nt.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*[c**2.2 for c in COL[m.name]],1)
            b.inputs['Roughness'].default_value=.15 if m.name=='glass' else .7
            at=nt.nodes.new('ShaderNodeVertexColor');at.layer_name='ao';mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=float(os.environ.get('BL_AOK','.85'))
            mx.inputs[6].default_value=b.inputs['Base Color'].default_value;nt.links.new(at.outputs['Color'],mx.inputs[7]);nt.links.new(mx.outputs[2],b.inputs['Base Color'])
    gm=bmesh.new();box(gm,(0,-1,-.02),(40,40,.02));g2=obj_from_bm(gm,'g2',['metal'])
    w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.56,.66,1);w.node_tree.nodes['Background'].inputs[1].default_value=.9
    sun=bpy.data.lights.new('sun','SUN');sun.energy=3.2;so=bpy.data.objects.new('sun',sun);sc.collection.objects.link(so);so.rotation_euler=(math.radians(48),0,math.radians(35))
    cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.lens=70;cam.clip_end=400
    sc.cycles.samples=32;sc.render.resolution_x=900;sc.render.resolution_y=640
    ctr=Vector((0,-1.2,1.6))
    for i,(az,el,d) in enumerate([(35,38,26),(205,30,26),(90,8,26),(0,62,28),(20,18,13)]):
        a=math.radians(az);e=math.radians(el)
        c2=ctr+(Vector((0,2.2,0)) if i==4 else Vector((0,0,0)))
        co.location=c2+Vector((math.sin(a)*math.cos(e)*d,math.cos(a)*math.cos(e)*d,math.sin(e)*d))
        co.rotation_euler=(c2-co.location).to_track_quat('-Z','Y').to_euler()
        sc.render.filepath=f'{PREVIEW}_{i}.png';bpy.ops.render.render(write_still=True)
