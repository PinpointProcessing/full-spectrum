# A rigged humanoid (a Mixamo-style skeleton, T-pose) refitted to the game's own 21-bone skeleton (figure.js's FB), in its rest pose:
# arms straight down, the game's limb lengths and joint heights. Out: one JSON with the mesh in the game's frame (x forward, y up,
# z to his right, 10 cm a unit), a uv set, and up to four of the game's bones a vertex with their weights.
#   BL_IN=model.glb BL_OUT=body.json [BL_RATIO=.6] python bl_body.py        (python: one with bpy installed)
import bpy,os,json,math
import numpy as np
SRC=os.environ['BL_IN'];OUT=os.environ['BL_OUT'];RATIO=float(os.environ.get('BL_RATIO','1'));CURL=float(os.environ.get('BL_CURL','0'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE')
objs=[o for o in bpy.data.objects if o.type=='MESH' and o.parent==arm]   # (not the importer's own bone shape)
for o in bpy.data.objects:o.select_set(False)
for o in objs:o.select_set(True)
bpy.context.view_layer.objects.active=objs[0]
if len(objs)>1:bpy.ops.object.join()
ob=bpy.context.view_layer.objects.active
for m in list(ob.modifiers):ob.modifiers.remove(m)
if RATIO<1:
    m=ob.modifiers.new('dec','DECIMATE');m.ratio=RATIO;m.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier='dec')
me=ob.data;me.calc_loop_triangles()
W=np.array(ob.matrix_world);R3=W[:3,:3];Rn=R3/np.linalg.norm(R3[:,0])
co=np.array([v.co[:] for v in me.vertices])@R3.T+W[:3,3]          # world, metres: +Y forward, +Z up, -X his left
AW=np.array(arm.matrix_world)
PRE=next(b.name for b in arm.data.bones if b.name.endswith('Hips'))[:-4]   # 'mixamorig:'
J={b.name[len(PRE):]:(np.array(b.head_local[:])@AW[:3,:3].T+AW[:3,3]) for b in arm.data.bones}
PAR={b.name[len(PRE):]:(b.parent.name[len(PRE):] if b.parent else None) for b in arm.data.bones}
print('verts',len(co),'tris',len(me.loop_triangles),'height',co[:,2].max().round(3))

# ---- the game's rest joints (figure.js's FB_REST), as world metres here: X = z/10, Y = x/10, Z = y/10
G=lambda x,y,z:np.array([z/10,x/10,y/10])
T={'hips':G(0,9,0),'neck':G(0,15.3,0),'head':G(0,16.1,0)}
for s,S in((-1,'Left'),(1,'Right')):
    T[S+'Arm']=G(0,14.6,s*2.25);T[S+'ForeArm']=G(0,11.6,s*2.25);T[S+'Hand']=G(0,8.9,s*2.25)
    T[S+'UpLeg']=G(0,8.6,s*1.0);T[S+'Leg']=G(0,4.6,s*1.0);T[S+'Foot']=G(0,.8,s*1.0)
UP=np.array([0,0,1.]);FWD=np.array([0,1.,0])
def basis(a,ref):
    a=a/np.linalg.norm(a);r=ref-ref.dot(a)*a;r/=np.linalg.norm(r);return np.stack([a,r,np.cross(a,r)],1)   # columns
def limb(j,c,tj,tc,ref=FWD,g=1.0):
    """bone j (joint to child c in the bind pose) laid along the game's bone: p' = tj + E' S E^T (p - J[j])"""
    E=basis(J[c]-J[j],ref);E2=basis(tc-tj,ref);k=np.linalg.norm(tc-tj)/np.linalg.norm(J[c]-J[j])
    A=E2@np.diag([k,g,g])@E.T;return (A,tj-A@J[j])
XF={}   # per source bone: (A, b): p' = A p + b; or a function for the torso
# the torso: one stretch for hips, spine and shoulders, so the game's long torso is filled evenly; straightened over the hips
zH,zN,zU=J['Hips'][2],J['Neck'][2],J['LeftUpLeg'][2]
kT=(T['neck'][2]-T['hips'][2])/(zN-zH);kB=(T['hips'][2]-T['LeftUpLeg'][2])/(zH-zU)
gX=abs(T['LeftArm'][0])/abs(J['LeftArm'][0]);gY=1.0
def torso(p):
    z=p[:,2];up=z>=zH;f=np.clip((z-zH)/(zN-zH),0,1)
    yc=J['Hips'][1]+(J['Neck'][1]-J['Hips'][1])*f
    q=np.empty_like(p);q[:,0]=p[:,0]*gX;q[:,1]=(p[:,1]-yc)*gY
    q[:,2]=np.where(up,T['hips'][2]+(z-zH)*kT,T['hips'][2]+(z-zH)*kB)
    dyz=np.where(up&(z<zN),-(J['Neck'][1]-J['Hips'][1])/(zN-zH)*gY,0.)
    return q,np.where(up,kT,kB),dyz
for b in('Hips','Spine','Spine1','Spine2','LeftShoulder','RightShoulder'):XF[b]='torso'
XF['Neck']=limb('Neck','Head',T['neck'],T['head'])
A=np.eye(3);XF['Head']=(A,T['head']-A@J['Head'])
FOOT_Y=float(os.environ.get('BL_FOOT','.72'))
for S in('Left','Right'):
    XF[S+'Arm']=limb(S+'Arm',S+'ForeArm',T[S+'Arm'],T[S+'ForeArm'])
    XF[S+'ForeArm']=limb(S+'ForeArm',S+'Hand',T[S+'ForeArm'],T[S+'Hand'])
    hl=np.linalg.norm(J[S+'HandMiddle1']-J[S+'Hand'])
    XF[S+'Hand']=limb(S+'Hand',S+'HandMiddle1',T[S+'Hand'],T[S+'Hand']-UP*hl)
    XF[S+'UpLeg']=limb(S+'UpLeg',S+'Leg',T[S+'UpLeg'],T[S+'Leg'])
    XF[S+'Leg']=limb(S+'Leg',S+'Foot',T[S+'Leg'],T[S+'Foot'])
    A=np.diag([1,1,FOOT_Y]);XF[S+'Foot']=(A,T[S+'Foot']-A@J[S+'Foot'])
def xf_of(name):   # a bone with no fit of its own rides its nearest fitted ancestor (fingers the hand, toes the foot)
    n=name
    while n not in XF:n=PAR[n]
    return n
# ---- which of the game's bones a source bone's weight goes to
FBN=['root','hips','spine','chest','neck','head','clavL','armL','foreL','handL','clavR','armR','foreR','handR','thighL','shinL','footL','thighR','shinR','footR','gun']
BI={n:i for i,n in enumerate(FBN)}
MAP={'Hips':[('hips',1)],'Spine':[('spine',1)],'Spine1':[('spine',.5),('chest',.5)],'Spine2':[('chest',1)],'Neck':[('neck',1)],'Head':[('head',1)]}
for S,s in(('Left','L'),('Right','R')):
    MAP.update({S+'Shoulder':[('clav'+s,1)],S+'Arm':[('arm'+s,1)],S+'ForeArm':[('fore'+s,1)],S+'Hand':[('hand'+s,1)],S+'UpLeg':[('thigh'+s,1)],S+'Leg':[('shin'+s,1)],S+'Foot':[('foot'+s,1)]})
def map_of(name):
    n=name
    while n not in MAP:n=PAR[n]
    return MAP[n]
# the fingers curled to a loose fist (he holds a rifle: an open hand hung below its grip), in the bind pose: each finger joint
# turned about the forward axis, the turns adding up along the finger; the thumb a little, about the up axis
def rot_about(p,axis,ang):
    a=np.array(axis,float);a/=np.linalg.norm(a);c,s_=math.cos(ang),math.sin(ang);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]])
    R=np.eye(3)+s_*K+(1-c)*(K@K);M=np.eye(4);M[:3,:3]=R;M[:3,3]=p-R@p;return M
CURLM={}
if CURL>0:
    for S,sg in(('Left',-1),('Right',1)):
        for f,angs in(('Index',(62,74,50)),('Middle',(66,78,52)),('Ring',(70,80,54)),('Pinky',(74,82,56))):
            M=np.eye(4)
            for k,a_ in enumerate(angs,1):
                n=f'{S}Hand{f}{k}'
                if n not in J:break
                M=M@rot_about(J[n],(0,1,0),sg*math.radians(a_)*CURL);CURLM[n]=M.copy()
        M=np.eye(4)
        for k,a_ in enumerate((22,26,20),1):
            n=f'{S}HandThumb{k}'
            if n not in J:break
            M=M@rot_about(J[n],(0,0,1),-sg*math.radians(a_)*CURL);CURLM[n]=M.copy()
gname=[g.name[len(PRE):] if g.name.startswith(PRE) else g.name for g in ob.vertex_groups]
nv=len(co);P2=np.zeros((nv,3));NA=np.zeros((nv,3,3));Wg=np.zeros((nv,len(FBN)))
tq,tk,tdyz=torso(co)
for vi,v in enumerate(me.vertices):
    tot=sum(g.weight for g in v.groups) or 1
    for g in v.groups:
        w=g.weight/tot
        if w<=0:continue
        src=gname[g.group];x=XF[xf_of(src)]
        if isinstance(x,str):
            P2[vi]+=w*tq[vi];NA[vi]+=w*np.linalg.inv(np.array([[gX,0,0],[0,gY,tdyz[vi]],[0,0,tk[vi]]])).T   # (the inverse transpose of its stretch, for the normal)
        else:
            C=CURLM.get(src)
            if C is None:P2[vi]+=w*(x[0]@co[vi]+x[1]);NA[vi]+=w*np.linalg.inv(x[0]).T
            else:P2[vi]+=w*(x[0]@(C[:3,:3]@co[vi]+C[:3,3])+x[1]);NA[vi]+=w*np.linalg.inv(x[0]@C[:3,:3]).T
        for (bn,f) in map_of(src):Wg[vi,BI[bn]]+=w*f
# ---- one output vertex a (vertex, uv, normal) it's used with
uvl=me.uv_layers.active.data
try:cn=np.array([c.vector[:] for c in me.corner_normals])
except Exception:cn=np.array([l.normal[:] for l in me.loops])
cn=cn@Rn.T
key={};pos=[];nor=[];uv=[];src_i=[];idx=[]
for t in me.loop_triangles:
    for li in t.loops:
        vi=me.loops[li].vertex_index;u=uvl[li].uv;n=NA[vi]@cn[li];n/=np.linalg.norm(n) or 1
        k=(vi,round(u[0],5),round(u[1],5),round(float(n[0]),2),round(float(n[1]),2),round(float(n[2]),2))
        i=key.get(k)
        if i is None:
            i=key[k]=len(pos);pos.append(P2[vi]);nor.append(n);uv.append((u[0],1-u[1]));src_i.append(vi)
        idx.append(i)
pos=np.array(pos);nor=np.array(nor);uv=np.array(uv);src_i=np.array(src_i)
# to the game's frame: x = Y*10, y = Z*10, z = X*10
pos=pos[:,[1,2,0]]*10;nor=nor[:,[1,2,0]]
wg=Wg[src_i];top=np.argsort(-wg,1)[:,:4];tw=np.take_along_axis(wg,top,1);tw/=tw.sum(1,keepdims=True)
q=np.round(tw*255).astype(int);q[:,0]+=255-q.sum(1)
print('out verts',len(pos),'tris',len(idx)//3,'bounds',pos.min(0).round(2),pos.max(0).round(2))
print('sole',pos[:,1].min().round(3),'uv',uv.min(0).round(3),uv.max(0).round(3))
json.dump({'pos':pos.round(4).tolist(),'nor':nor.round(3).tolist(),'uv':uv.round(5).tolist(),'si':top.tolist(),'sw':q.tolist(),'idx':idx,
  'joints':{k:(v[[1,2,0]]*10).round(3).tolist() for k,v in T.items()}},open(OUT,'w'))
