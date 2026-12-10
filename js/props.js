"use strict";
/* The environment's props (since v129; Bryan, after v128: "What about walls, boxes, and other objects, even roads. I see some
   videos online of very clean and impressive looking games made with Claude. I'd like to see the same with our game").
   What made the old ones look rough: plain boxes with a noisy picture on them, colours given as light (so everything pale came
   out near white under a lamp), nothing shading where a thing meets the ground, a draw call a piece. Here every prop is built
   from bevelled blocks and cylinders with no pictures on them: its colours and its shading (darker toward the ground, a little
   lighter on top) are baked into the vertices, so a whole prop, or every small prop on a map, is one mesh a surface.
   propBatch(): the builder. box / cyl / geo add a piece (cls: 'm' matte, 's' steel, 'g' glassy, 'e' glowing; a colour as you'd
     name it, sRGB; o: {ry,rx,rz, b: bevel, k: brightness, ao: [y0,y1,depth] or false, top: the top faces' lift}); flush(parent)
     makes the meshes (one a surface) and returns them.
   The builders (scene.js's meshObjs calls them): propCrate, propPallet, propBarrel, propBarrier, propRack, propWall, propSill,
     propFence, propXfmr, propCtank, propDesk, propConsole, propLampPole, sandbagGeo/sandbagCol for the instanced bags.
   Low things (crates, pallets, drums, barriers) go into one batch for the whole map; anything tall enough to fade when one of
   ours is behind it (walls, shelving, transformers, tanks), or that can burn (an explosive drum), gets meshes of its own. */
const PROP_MAT={},PROP_AO=[0,6,.42];
function propMat(cls){
  if(PROP_MAT[cls])return PROP_MAT[cls];
  const m=PROP_MAT[cls]=cls==='e'?new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
    :new T.MeshStandardMaterial(Object.assign({vertexColors:true},cls==='s'?{roughness:.38,metalness:.5}:cls==='g'?{roughness:.22,metalness:.4}:cls==='c'?{roughness:.72,metalness:0}:{roughness:.9,metalness:.03}));
  // (since v134, the AAA pass: values and surfaces: one matte answer to the light for everything read as plastic. Painted steel
  //  is wet paint now, .38 (.5 before), so a lamp near it makes a highlight; 'c' is concrete, .72, a little smoother than the
  //  wood, canvas and burlap of 'm', .9: walls, sills and road barriers)
  if((cls==='m'||cls==='s'||cls==='c')&&typeof weather==='function')weather(m,cls==='s'?{dirt:.7}:null);   // (wear on every matte, concrete and steel prop: post.js, since v133)
  return m;
}
// a box with its twelve edges and eight corners cut off (flat faces: the cuts catch the light as a thin bright line, which is
// most of what makes a block read as a made thing): {p, n} about its middle, cached
const BEVEL_GEO=new Map();
function bevelBoxGeo(w,h,d,t){
  t=Math.min(t,w/2-.01,h/2-.01,d/2-.01);const key=w.toFixed(2)+'|'+h.toFixed(2)+'|'+d.toFixed(2)+'|'+t.toFixed(2);if(BEVEL_GEO.has(key))return BEVEL_GEO.get(key);
  const H=[w/2,h/2,d/2],P=[],N=[];
  const tri=(a,b,c,n)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    if((uy*vz-uz*vy)*n[0]+(uz*vx-ux*vz)*n[1]+(ux*vy-uy*vx)*n[2]<0){const q=b;b=c;c=q;}P.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);N.push(n[0],n[1],n[2],n[0],n[1],n[2],n[0],n[1],n[2]);};
  const quad=(a,b,c,e,n)=>{tri(a,b,c,n);tri(a,c,e,n);};
  for(let i=0;i<3;i++){const u=(i+1)%3,v=(i+2)%3;
    for(const s of[-1,1]){const n=[0,0,0];n[i]=s;const p=(su,sv)=>{const o=[0,0,0];o[i]=s*H[i];o[u]=su*(H[u]-t);o[v]=sv*(H[v]-t);return o;};quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),n);}   // the six faces
    if(t>0)for(const su of[-1,1])for(const sv of[-1,1]){const n=[0,0,0];n[u]=su*Math.SQRT1_2;n[v]=sv*Math.SQRT1_2;   // the edges that run along axis i
      const p=(si,onU)=>{const o=[0,0,0];o[i]=si*(H[i]-t);o[u]=su*(onU?H[u]:H[u]-t);o[v]=sv*(onU?H[v]-t:H[v]);return o;};quad(p(-1,true),p(1,true),p(1,false),p(-1,false),n);}}
  if(t>0)for(const sx of[-1,1])for(const sy of[-1,1])for(const sz of[-1,1]){const k=1/Math.sqrt(3);   // the corners
    tri([sx*H[0],sy*(H[1]-t),sz*(H[2]-t)],[sx*(H[0]-t),sy*H[1],sz*(H[2]-t)],[sx*(H[0]-t),sy*(H[1]-t),sz*H[2]],[sx*k,sy*k,sz*k]);}
  const g={p:new Float32Array(P),n:new Float32Array(N)};BEVEL_GEO.set(key,g);return g;
}
function propBatch(){
  const L={},m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),one=new T.Vector3(1,1,1),pv=new T.Vector3(),v=new T.Vector3(),n3=new T.Matrix3(),c=new T.Color();
  function push(cls,hex,P,N,x,y,z,o,bev){
    o=o||{};if(o.q)q.copy(o.q);else{e.set(o.rx||0,o.ry||0,o.rz||0);q.setFromEuler(e);}pv.set(x,y,z);m4.compose(pv,q,one);n3.setFromMatrix4(m4);
    const n=P.length/3,l=L[cls]||(L[cls]={p:[],n:[],c:[],count:0}),op=new Float32Array(n*3),on=new Float32Array(n*3),oc=new Float32Array(n*3);
    c.set(hex);if(!o.lin)c.convertSRGBToLinear();const k=o.k??1,ao=o.ao===false||cls==='e'?null:(o.ao||PROP_AO),top=o.top??1.08,r0=c.r*k,g0=c.g*k,b0=c.b*k,edge=bev&&cls!=='e'?(o.edge??(cls==='s'?1.18:1.32)):1;
    for(let i=0;i<n;i++){v.set(P[i*3],P[i*3+1],P[i*3+2]).applyMatrix4(m4);op[i*3]=v.x;op[i*3+1]=v.y;op[i*3+2]=v.z;const wy=v.y;
      v.set(N[i*3],N[i*3+1],N[i*3+2]).applyMatrix3(n3);on[i*3]=v.x;on[i*3+1]=v.y;on[i*3+2]=v.z;
      let s=1;if(ao){const t=clamp((wy-ao[0])/(ao[1]-ao[0]),0,1);s*=1-ao[2]*(1-t*t*(3-2*t));}   // darker toward the ground
      if(cls!=='e'){if(edge>1&&v.y>.3&&Math.max(Math.abs(v.x),v.y,Math.abs(v.z))<.95)s*=edge;   // (since v134: a bevel facing up is worn paler, the thin bright line that keeps a toned-down crate or barrier reading as a made thing)
        else if(v.y>.7)s*=top;else if(v.y<-.7)s*=.6;}                                           // tops catch the sky, undersides don't
      oc[i*3]=r0*s;oc[i*3+1]=g0*s;oc[i*3+2]=b0*s;}
    l.p.push(op);l.n.push(on);l.c.push(oc);l.count+=n;
  }
  const from=g=>{const ng=g.index?g.toNonIndexed():g,r={p:ng.attributes.position.array,n:ng.attributes.normal.array};if(ng!==g)g.dispose();return r;};
  const _a=new T.Vector3(),_b=new T.Vector3(),_up=new T.Vector3(0,1,0),_q=new T.Quaternion();
  return{
    box(cls,hex,w,h,d,x,y,z,o){const G=bevelBoxGeo(w,h,d,o&&o.b||0);push(cls,hex,G.p,G.n,x,y,z,o,!!(o&&o.b));},
    cyl(cls,hex,r0,r1,h,x,y,z,seg,o){const G=from(new T.CylinderGeometry(r0,r1,h,seg||12,1,!!(o&&o.open)));push(cls,hex,G.p,G.n,x,y,z,o);},
    geo(cls,hex,g,x,y,z,o){const G=from(g);push(cls,hex,G.p,G.n,x,y,z,o);g.dispose();},
    bar(cls,hex,a,b,t,o){_a.set(a[0],a[1],a[2]);_b.set(b[0],b[1],b[2]);const L=_a.distanceTo(_b);if(L<.01)return;_q.setFromUnitVectors(_up,_b.clone().sub(_a).normalize());   // a square bar from a to b ([x, y, z])
      const G=bevelBoxGeo(t,L,o&&o.w||t,0);push(cls,hex,G.p,G.n,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,Object.assign({},o,{q:_q}));},
    rod(cls,hex,a,b,r,seg,o){_a.set(a[0],a[1],a[2]);_b.set(b[0],b[1],b[2]);const L=_a.distanceTo(_b);if(L<.01)return;_q.setFromUnitVectors(_up,_b.clone().sub(_a).normalize());   // a round one
      const G=from(new T.CylinderGeometry(r,r,L,seg||6,1,true));push(cls,hex,G.p,G.n,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,Object.assign({},o,{q:_q}));},
    count(){let n=0;for(const k in L)n+=L[k].count;return n;},
    flush(parent,mats,origin){const out=[];   // (origin [x, y, z]: the meshes sit there with their shapes about it, so one can tilt or sink about its own foot)
      for(const cls in L){const l=L[cls],P=new Float32Array(l.count*3),N=new Float32Array(l.count*3),C=new Float32Array(l.count*3);let o=0;
        for(let i=0;i<l.p.length;i++){P.set(l.p[i],o);N.set(l.n[i],o);C.set(l.c[i],o);o+=l.p[i].length;}
        if(origin)for(let i=0;i<P.length;i+=3){P[i]-=origin[0];P[i+1]-=origin[1];P[i+2]-=origin[2];}
        const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.computeBoundingSphere();
        const m=new T.Mesh(g,mats&&mats[cls]||propMat(cls));m.castShadow=cls!=='e'&&cls!=='g';m.receiveShadow=cls!=='e';if(origin)m.position.set(origin[0],origin[1],origin[2]);(parent||scene).add(m);out.push(m);delete L[cls];}
      return out;}
  };
}
const propSeed=o=>(Math.round(o.x*7+o.y*13)%9973+9973)%9973+1;

/* ---------- crates: a framed wooden crate with planked lid and braces, or (one in four) a moulded equipment case ---------- */
function propCrate(B,o,cx,cz){
  const w=o.w,d=o.h,H=o.w*o.h>=400?14:11,r=rng(propSeed(o)),tone=.9+r()*.2;
  if(propSeed(o)%4===0){   // an equipment case: olive, a lid seam, straps moulded round it, steel latches, a stencil plate
    const lo='#384230',hi='#414b37';
    B.box('m',lo,w-.6,H*.6,d-.6,cx,H*.3,cz,{b:.9,k:tone});B.box('s','#14171a',w-1.4,.7,d-1.4,cx,H*.6+.2,cz,{ao:false});
    B.box('m',hi,w-.3,H*.36,d-.3,cx,H*.6+.5+H*.18,cz,{b:1,k:tone,ao:false});
    for(const k of[-1,1])B.box('m','#333d2b',1.6,H+.5,d+.5,cx+k*w*.28,H/2+.05,cz,{b:.35,k:tone});
    for(const k of[-1,1])for(const s of[-1,1])B.box('s','#98a0a6',1.7,1.5,.5,cx+k*w*.28,H*.6+.2,cz+s*(d/2+.2),{ao:false});
    B.box('m','#c2a030',Math.min(7,w*.3),.14,2.4,cx,H+.52,cz+d*.18,{ao:false});
    return;
  }
  const body='#6b5a45',frame='#76634b',gap='#3a3026';   // (since v134, the AAA pass: weathered, rained-on boards, sRGB about 90 to 100 and a muted brown. #8a6437 and #a37a47 before: under the same light a crate came out four to six times its ground and glowed like a lamp)
  B.box('m',gap,w-1.6,H-1.2,d-1.6,cx,H/2-.2,cz,{k:tone});                                          // what shows between the boards
  const sn=Math.max(2,Math.round((H-2)/3.4)),sh=(H-2)/sn;                                          // side boards, a gap between each
  for(let k=0;k<sn;k++){const y=1+sh*(k+.5),kk=tone*(.9+r()*.2);B.box('m',body,w-1.1,sh-.35,d-1.1,cx,y,cz,{k:kk});}
  for(const sx of[-1,1])for(const sz of[-1,1])B.box('m',frame,2,H,2,cx+sx*(w/2-1),H/2,cz+sz*(d/2-1),{b:.3,k:tone});   // corner posts
  for(const y of[.95,H-.95])for(const s of[-1,1]){B.box('m',frame,w-4,1.9,.9,cx,y,cz+s*(d/2-.45),{k:tone});B.box('m',frame,.9,1.9,d-4,cx+s*(w/2-.45),y,cz,{k:tone});}   // rails top and bottom
  {const L=Math.hypot(w-4.6,H-4.2),a=Math.atan2(H-4.2,w-4.6);for(const s of[-1,1])B.box('m',frame,L,1.6,.6,cx,H/2,cz+s*(d/2-.3),{rz:s*a,k:tone*.96});   // a brace across each long side
   const L2=Math.hypot(d-4.6,H-4.2),a2=Math.atan2(H-4.2,d-4.6);for(const s of[-1,1])B.box('m',frame,.6,1.6,L2,cx+s*(w/2-.3),H/2,cz,{rx:s*a2,k:tone*.96});}
  const pn=Math.max(3,Math.round(d/5)),pw=(d-1.4)/pn;                                              // the lid's planks
  for(let k=0;k<pn;k++)B.box('m',body,w-1.3,.6,pw-.4,cx,H-.3,cz-(d-1.4)/2+pw*(k+.5),{k:tone*(.9+r()*.22),ao:false});
  for(const s of[-1,1])B.box('m',frame,2,.55,d-.8,cx+s*(w/2-2.6),H+.15,cz,{k:tone,ao:false,b:.15});   // two battens across them
}
/* ---------- a stack of pallets (half cover, 7 high): four of them, none quite square on the one below ---------- */
function propPallet(B,o,cx,cz){
  const w=o.w,d=o.h,r=rng(propSeed(o)+3),pine='#857559',n=4;   // (grey, wet pine since v134: #ad8c5b was as bright as the crates were)
  for(let k=0;k<n;k++){const y0=k*1.75,ry=(r()-.5)*.09,ox=(r()-.5)*1.1,oz=(r()-.5)*1.1,cs=Math.cos(ry),sn=Math.sin(ry),tone=.84+r()*.3,
      at=(lx,lz)=>[cx+ox+lx*cs+lz*sn,cz+oz-lx*sn+lz*cs];
    for(const lx of[-(w/2-1.3),0,w/2-1.3]){const[x,z]=at(lx,0);B.box('m',pine,1.9,1.05,d-.8,x,y0+.52,z,{ry,k:tone*.8});}
    const bn=Math.max(3,Math.round(d/4.6)),bw=(d-.8)/bn;
    for(let i=0;i<bn;i++){const[x,z]=at(0,-(d-.8)/2+bw*(i+.5));B.box('m',pine,w-.5,.6,bw-.9,x,y0+1.35,z,{ry,k:tone*(.9+r()*.2),ao:k?false:undefined});}
  }
}
/* ---------- a steel drum: two rolling hoops, rims, a sunk lid with its bungs; an explosive one open and sooted ---------- */
function propBarrel(B,o,cx,cz){
  const R=Math.min(o.w,o.h)/2,H=10,col=o.col||'#3a5160',seg=18;
  B.cyl('s',col,R-.4,R-.4,H-.3,cx,H/2,cz,seg);
  for(const y of[3.3,6.7])B.cyl('s',col,R-.05,R-.05,.75,cx,y,cz,seg,{k:1.22});
  B.cyl('s',col,R,R,.8,cx,H-.4,cz,seg,{k:1.25,ao:false});B.cyl('s',col,R,R,.7,cx,.35,cz,seg,{k:.85});
  if(o.explosive||o.fire){B.cyl('m','#070707',R-.8,R-.8,.3,cx,H-.9,cz,seg,{ao:false,top:1});return;}   // (a fire barrel: open, sooted inside)
  B.cyl('s',col,R-.8,R-.8,.3,cx,H-.75,cz,seg,{k:.7,ao:false});
  B.cyl('s','#aab1b6',1,1,.5,cx+R*.42,H-.45,cz-R*.2,8,{ao:false});B.cyl('s','#aab1b6',.55,.55,.4,cx-R*.4,H-.5,cz+R*.3,6,{ao:false});
}
/* ---------- a concrete road barrier (half cover, 8 high): the sloped profile, lifting slots, a striped cap ---------- */
function propBarrier(B,o,cx,cz,len,th,hz){
  const s=new T.Shape(),a=th/2;s.moveTo(-a,0);s.lineTo(a,0);s.lineTo(a,1.7);s.lineTo(a*.5,4.6);s.lineTo(a*.42,8);s.lineTo(-a*.42,8);s.lineTo(-a*.5,4.6);s.lineTo(-a,1.7);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:len,bevelEnabled:false,steps:1,curveSegments:1});g.translate(0,0,-len/2);
  B.geo('c','#5c6165',g,cx,0,cz,{ry:hz?Math.PI/2:0});   // (since v134 a weathered concrete grey, #7d8286 before; and concrete, not the crates' matte)
  // (the striped cap and the forklift's slots in the body's own class since v134's second round: as 'm' they were another mesh, a
  //  third of a unit proud of the body's top, and the picture's 16-bit depth (POST's target) can't tell that apart from a phone's
  //  distance, so the body, drawn after, won and the stripes went grey. In one mesh the parts pushed later win: the cap's after the body)
  const n=Math.max(2,Math.round(len/7)),sl=len/n;
  for(let k=0;k<n;k++){const t=-len/2+sl*(k+.5),col=k%2?'#17191b':'#d19c1d';hz?B.box('c',col,sl-.2,.3,a*.84+.25,cx+t,8.12,cz,{ao:false,top:1}):B.box('c',col,a*.84+.25,.3,sl-.2,cx,8.12,cz+t,{ao:false,top:1});}
  for(const t of[-len/4,len/4])hz?B.box('c','#1c1e20',3,1,th+.3,cx+t,.55,cz,{ao:false}):B.box('c','#1c1e20',th+.3,1,3,cx,.55,cz+t,{ao:false});   // the slots a forklift takes it by
}
/* ---------- warehouse shelving (full: it blocks sight): blue uprights, orange beams, wooden decks, loads on three levels ---------- */
const RACK_LOAD=['#9a784b','#86673d','#a5875a','#8f7043','#2f5c8a','#3f5f3c','#565c62','#8e938f','#8a2e24','#a5875a','#9a784b'];
function propRack(B,o,cx,cz,len,th,hz){
  const r=rng(propSeed(o)+7),H=20,up='#2a4d82',beam='#c5621c',deck='#57452f',
    P=(cls,col,a,y,c,w,h,d,opt)=>hz?B.box(cls,col,w,h,d,cx+a,y,cz+c,opt):B.box(cls,col,d,h,w,cx+c,y,cz+a,opt);
  const bays=Math.max(1,Math.round(len/27)),bl=len/bays;
  for(let k=0;k<=bays;k++)for(const s of[-1,1])P('s',up,-len/2+k*bl+(k===0?.6:k===bays?-.6:0),H/2,s*(th/2-.7),1.2,H,1.2);
  for(let k=0;k<=bays;k++){const a=-len/2+k*bl+(k===0?.6:k===bays?-.6:0);for(const y of[4,10.5,17])P('s',up,a,y,0,.6,.6,th-2,{ao:false});}   // the frames' cross ties
  for(const y of[1.1,7.4,13.7])for(const s of[-1,1])P('s',beam,0,y,s*(th/2-.7),len-1.2,1.3,.9,{ao:false});
  for(const y of[1.9,8.2,14.5])P('m',deck,0,y,0,len-1.6,.3,th-1.4,{ao:false});
  for(let k=0;k<bays;k++)for(const y0 of[2.05,8.35,14.65]){let a=-len/2+k*bl+1.5;const end=-len/2+(k+1)*bl-1.5,top=y0>14;
    while(a<end-2.5){const bw=Math.min(end-a,3.6+r()*6.5),bh=(top?2.4:2.8)+r()*(top?3.2:2.2),bd=(th-3.2)*(.72+r()*.28),col=RACK_LOAD[r()*RACK_LOAD.length|0];
      if(r()<.1){a+=bw+.5;continue;}
      P('m',col,a+bw/2,y0+bh/2,(r()-.5)*.8,bw-.5,bh,bd,{b:.3,ao:false,k:.82+r()*.3});
      if(r()<.3&&bh>3.2)P('m','#c9b88f',a+bw/2,y0+bh*.62,0,bw-.4,.5,bd+.1,{ao:false,k:.9});   // a band of tape round it
      a+=bw+.35;}}
}
/* ---------- a building's wall (24 high, cut level so you see in): cladding with ribs, a concrete footing, a coping ---------- */
// (since v134, the AAA pass: painted cladding as light as painted cladding is. A wall's face looks south at the camera and the
//  moon is in the north-east, so it has only half the sky's light while the floor in front has all of it, the moon's and the
//  sheen of the overcast as well: about a sixth of the floor's light. In the floor's own value, as #38414d was, and as #4d5560
//  (the first round) still nearly was, that's a black slab under a coping: sRGB 33 and 40 against a floor at 79 and 86 in
//  Depot 9's yard, where the critique asks for a face at least half its floor. Real profiled sheet is pale: grey, off-white,
//  a washed green or blue-grey, about sRGB 140 to 165 once it's weathered and wet, three times a wet concrete floor, and that's
//  what brings a face in the sky's light alone to about two thirds of its floor. The footing stays concrete and the coping the
//  dull grey it was: they face up, and anything paler there would be the brightest thing in the yard again.
//  A building has its own cladding, o.clad, given where a map lists its walls (WALL_CLAD); a wall with none has WALL_COL's.
//  Concrete's answer to the light ('c'), not the crates' matte.)
const WALL_COL={body:'#6b7074',rib:'#757a7e',foot:'#5a5f64',cap:'#5d6873'};
// (round 1's end: the cladding back down by a third. It had been painted near white (#a8b1a9 and the like) to bring a face the
//  moon doesn't reach up to half its floor, and so the faces the moon does reach stood at two to three times their floor, sRGB 150
//  to 166 on a floor at 50 to 65: every building glowed, Depot 9's worst. The far side's light is the lighting's to give, and now
//  it does (light.js's fil): a wall a little paler than its floor reads about as bright as it on the far side and half as bright
//  again on the moon's.)
const WALL_CLAD={   // (each building its own cladding, so they differ a little; Depot 9's two a touch the palest: that night is always played with the power cut, nothing on them but the sky and the moon)
  wh:{body:'#69726c',rib:'#737c76'},     // Depot 9's warehouse: sheet in a washed grey-green
  dep:{body:'#65707d',rib:'#6f7a87'},    // the weapons lab and production building: blue-grey
  yard:{body:'#5a5852',rib:'#64625c'},   // Kilo Relay's wall across the yard: rendered block, a warm grey
  hut:{body:'#666660',rib:'#70706a'},    // its relay hut: off-white gone grey
  hall:{body:'#5a6857',rib:'#647261'},   // Hollis Station's generator hall: green
  ctrl:{body:'#6b685e',rib:'#757268'}    // its control building: cream gone drab
};
function wallCol(o){const c=o&&WALL_CLAD[o.clad];return c?Object.assign({},WALL_COL,c):WALL_COL;}
// what runs down a wall from under its coping: rust from a fixing, dirt where the water comes off. A thin triangle a face, its
// point down (a run fades as it goes), in the wall's own mesh and pushed after its body, so it draws over it (a hair proud of the
// face: in one mesh the later piece wins where the picture's depth can't tell them apart). Kept clear of the ribs.
const WALL_RUN=['#6b4a36','#4a4640','#5e5347'];
function wallRuns(B,o,cx,cz,len,th,hz,C,y0,y1){
  if(len<26)return;const r=rng(propSeed(o)+97),n=Math.max(1,Math.round(len/24)),body=new T.Color(C.body),c=new T.Color();
  for(const side of[-1,1])for(let k=0;k<n;k++){if(r()<.35)continue;
    const w=1.3+r()*2.2,h=(y1-y0)*(.3+r()*.6),a=-len/2+(k+.3+r()*.4)*len/n,g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(new Float32Array([-w/2,0,0, w*(r()-.5)*.5,-h,0, w/2,0,0]),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array([0,0,1,0,0,1,0,0,1]),3));
    c.set(WALL_RUN[r()*WALL_RUN.length|0]).lerp(body,.35+r()*.3);const out=side*(th/2+.07);
    hz?B.geo('c','#'+c.getHexString(),g,cx+a,y1,cz+out,{ry:side>0?0:Math.PI,ao:false}):B.geo('c','#'+c.getHexString(),g,cx+out,y1,cz+a,{ry:side*Math.PI/2,ao:false});}
}
// (built in this way since v134: no piece inside another, and what stands further out pushed later. At a phone's tier the picture
//  has 16 bits of depth, about a quarter of a metre from the widest view, and where two faces are closer than that the one drawn
//  later wins. They're one mesh, drawn in the order pushed. The ribs and seams were boxes through the wall and the footing a box
//  under it, so their tops lay inside the cladding, a hand's width behind its face, and from a wide view came through it as
//  dark lines: nobody saw them on a near-black wall. Now the cladding stands on its footing, the ribs and seams are strips on
//  each face, and the order is footing, cladding, runs, seams, ribs, coping.)
function propWall(B,o,cx,cz,len,th,hz){
  const H=24,F=3.2,C=wallCol(o),P=(cls,col,a,y,c,w,h,d,opt)=>hz?B.box(cls,col,w,h,d,cx+a,y,cz+c,opt):B.box(cls,col,d,h,w,cx+c,y,cz+a,opt);
  P('c',C.foot,0,F/2,0,len+1.3,F,th+1.6,{b:.5});
  P('c',C.body,0,(F+H)/2,0,len,H-F,th,{ao:[0,10,.4],top:1});
  wallRuns(B,o,cx,cz,len,th,hz,C,F+.3,23.8);
  for(const s of[-1,1])for(const y of[8.6,16.2])P('c',C.rib,0,y,s*(th/2+.125),len,.5,.25,{ao:false,k:.92});   // two seams along each face
  if(len>=20){const n=Math.max(1,Math.round(len/24));   // ribs, proud of both faces (the end ones a rib's width in from the end)
    for(let k=0;k<=n;k++)for(const s of[-1,1])P('c',C.rib,clamp(-len/2+k*len/n,-len/2+1,len/2-1),(F+H-.8)/2,s*(th/2+.275),2,H-.8-F,.55,{ao:[0,10,.4],b:.2});}
  P('c',C.cap,0,H+.6,0,len+1.1,1.4,th+1.3,{b:.4,ao:false,edge:1.12});
}
// a window's wall: the wall below the sill and the lintel over the opening (the broken glass is scene.js's)
function propSill(B,o,cx,cz,len,th,hz){
  const F=3.2,C=wallCol(o),P=(cls,col,a,y,c,w,h,d,opt)=>hz?B.box(cls,col,w,h,d,cx+a,y,cz+c,opt):B.box(cls,col,d,h,w,cx+c,y,cz+a,opt);
  P('c',C.foot,0,F/2,0,len+.2,F,th+1.6,{b:.5});P('c',C.body,0,(F+9)/2,0,len,9-F,th,{ao:[0,10,.4],top:1});P('c',C.foot,0,9.3,0,len,.8,th+1.4,{b:.2,ao:false});
  P('c',C.body,0,21.4,0,len,5.2,th,{ao:false,top:1});P('c',C.cap,0,24.6,0,len+.2,1.4,th+1.3,{b:.4,ao:false,edge:1.12});
  for(const s of[-1,1])P('s','#23282d',s*(len/2-.5),14.25,0,1,9.1,th-1,{ao:false});                     // the frame's sides, from the sill to the lintel and no further
}
/* ---------- a chain-link fence's posts and rails (the mesh itself is scene.js's plane) ---------- */
function propFence(B,o,cx,cz,len,th,hz){
  const n=Math.max(1,Math.round(len/26)),post='#2b3035',rail='#6c757c';
  for(let k=0;k<=n;k++){const a=-len/2+k*len/n,x=hz?cx+a:cx,z=hz?cz:cz+a;B.cyl('s',post,.75,.85,20,x,10,z,6);B.cyl('s',post,1.1,1.1,.5,x,20.2,z,6,{ao:false});B.cyl('m','#4d5156',1.6,1.8,1,x,.5,z,6);}
  for(const y of[.9,18.6])hz?B.box('s',rail,len,.55,.55,cx,y,cz,{ao:false}):B.box('s',rail,.55,.55,len,cx,y,cz,{ao:false});
}
/* ---------- Level 2's transformer: a plinth, a ribbed tank with cooling fins, its conservator, three bushings ---------- */
function propXfmr(B,o,cx,cz){
  const hz=o.w>=o.h,L=hz?o.w:o.h,Wd=hz?o.h:o.w,tank='#77897d',fin='#67796d',
    P=(cls,col,a,y,c,w,h,d,opt)=>hz?B.box(cls,col,w,h,d,cx+a,y,cz+c,opt):B.box(cls,col,d,h,w,cx+c,y,cz+a,opt);
  P('m','#54585d',0,1,0,L,2,Wd,{b:.5});P('s',tank,0,9.6,0,L-7,15,Wd-9,{b:.9});
  for(let k=0;k<8;k++)for(const s of[-1,1])P('s',fin,-(L-12)/2+k*(L-12)/7,8.8,s*(Wd/2-2.7),1.1,12,3,{b:.2});
  P('s','#5f7064',0,17.5,0,L-9,1,Wd-10.5,{b:.3,ao:false});   // (round 1's end: the tank, its fins and its lid half as light again, the pale grey-green a transformer is painted: in the floods' own yard their sides stood at sRGB 22 to 50 on a pad at 70 to 190)
  {const g=new T.CylinderGeometry(2.3,2.3,L*.46,12);g.rotateZ(Math.PI/2);B.geo('s','#84968b',g,hz?cx:cx-Wd*.12,20.4,hz?cz-Wd*.12:cz,{ry:hz?0:Math.PI/2,ao:false});}   // the conservator along its top
  for(const k of[-1,0,1]){const a=k*L*.24,x=hz?cx+a:cx+Wd*.14,z=hz?cz+Wd*.14:cz+a;B.cyl('m','#8b6f52',.9,1.4,5.4,x,20.6,z,8,{ao:false});for(const y of[19.2,20.6,22])B.cyl('m','#9c7f60',1.7,1.7,.4,x,y,z,8,{ao:false});}
  for(const s of[-1,1]){P('m','#c9a227',s*((L-7)/2+.1),9.6,0,.2,4.6,6.4,{ao:false});P('m','#17191b',s*((L-7)/2+.16),9.6,0,.25,2.8,4.4,{ao:false});}   // a warning plate on each end
}
/* ---------- Level 2's cooling tank: a banded steel drum on a ring, a coned top with a vent, a ladder, a pipe ---------- */
function propCtank(B,o,cx,cz){
  const R=Math.min(o.w,o.h)/2,H=27,col='#77848a',dk='#293035';
  B.cyl('m','#54585d',R+2,R+2.4,1.4,cx,.7,cz,24);B.cyl('s',col,R,R,H,cx,H/2+1,cz,24,{ao:[0,12,.4]});
  for(const y of[8,15,22])B.cyl('s','#5c676c',R+.35,R+.35,1,cx,y,cz,24,{ao:false});
  B.cyl('s',col,R*.5,R+.2,3.2,cx,H+2.6,cz,24,{k:1.08,ao:false});B.cyl('s',dk,1.7,1.7,2.6,cx,H+5.2,cz,10,{ao:false});
  for(const s of[-1,1])B.box('s',dk,.5,H+1,.5,cx+R+.6,H/2+1,cz+s*1.9,{ao:false});for(let y=3;y<H;y+=3)B.box('s',dk,.4,.4,3.8,cx+R+.6,y,cz,{ao:false});
  {const g=new T.CylinderGeometry(1.5,1.5,R*1.5,8);g.rotateZ(Math.PI/2);B.geo('s',dk,g,cx-R*.9,6,cz+R*.3,{ao:false});}
}
function propDesk(B,o,cx,cz){
  B.box('m','#6b563d',o.w,1.1,o.h,cx,7.6,cz,{b:.3,ao:false});for(const sx of[-1,1])B.box('s','#2a2f34',1.2,7.2,o.h-1.5,cx+sx*(o.w/2-1.2),3.6,cz);
  B.box('s','#1c2024',9,5.6,.7,cx,11.6,cz-o.h*.15,{ao:false});B.box('e','#5fa8d0',8,4.6,.2,cx,11.6,cz-o.h*.15+.42,{ao:false});B.box('s','#1c2024',2,1,2,cx,8.6,cz-o.h*.15,{ao:false});
}
function propConsole(B,o,cx,cz){
  B.box('s','#454d54',o.w,9,o.h,cx,4.5,cz,{b:.6});B.box('s','#343b41',o.w,1.2,o.h+1.5,cx,9.6,cz+.7,{b:.3,ao:false});
  for(const k of[-1,0,1]){B.box('s','#1c2024',o.w/3-1.6,5.6,.8,cx+k*o.w/3,13.8,cz-o.h/2+1,{ao:false});B.box('e','#5fa8d0',o.w/3-2.6,4.4,.2,cx+k*o.w/3,13.8,cz-o.h/2+1.5,{ao:false});}
  for(let k=0;k<6;k++)B.box('e',k%3===0?'#d43c2a':k%3===1?'#35c07a':'#d9b23a',.9,.4,.9,cx-o.w/2+3+k*(o.w-6)/5,10.4,cz+1.6,{ao:false});
}
/* ---------- a lamp post: a base, a tapered pole, a bracket and a hood over the lit head (the head is the caller's) ---------- */
function propLampPole(L,sc){
  const B=propBatch(),c='#22272c';
  B.cyl('s',c,2,2.4,1.2,L.x,.6,L.y,10);B.cyl('s',c,.8,1.25,L.h+1.2,L.x,(L.h+1.2)/2+.6,L.y,8,{ao:[0,8,.3]});
  B.box('s',c,7.6,.8,5.4,L.x,L.h+3,L.y,{b:.3,ao:false});
  return B.flush(sc);
}
/* ---------- sandbags: one stuffed bag, drawn many times (scene.js's instanced mesh), each its own shade of burlap ---------- */
let SANDBAG_GEO=null;
function sandbagGeo(){
  if(SANDBAG_GEO)return SANDBAG_GEO;
  const g=new T.SphereGeometry(1,10,6),p=g.attributes.position,pw=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,pw(x,.5),pw(y,.72),pw(z,.58));}   // a pillow: squared off along its length and across it, rounded over the top
  g.computeVertexNormals();return SANDBAG_GEO=g;
}
function sandbagCol(c,r){const k=.84+r()*.3,w=r();return c.setRGB(.152*k+.016*w,.126*k+.01*w,.078*k);}   // burlap, as light: khaki to olive-brown (since v134 wet and a little greyer, sRGB about 95 to 115; .215, .165, .088 before, nearly as bright as the crates were)

/* ---------- a bridge's guardrail (half cover): a W-beam and a lower rail on posts ---------- */
function propRail(B,o,cx,cz,len,th,hz){
  const st='#8a939a',P=(cls,col,a,y,c,w,h,d,opt)=>hz?B.box(cls,col,w,h,d,cx+a,y,cz+c,opt):B.box(cls,col,d,h,w,cx+c,y,cz+a,opt);
  P('s',st,0,6.1,0,len,2.6,.9,{b:.25,ao:false});P('s',st,0,6.1,.5,len,.9,.5,{ao:false,k:1.15});P('s',st,0,3.4,0,len,1,.7,{ao:false,k:.9});
  for(let t=3;t<len;t+=11)P('s','#2a3036',-len/2+t,3.7,-.2,1.5,7.4,1.5,{b:.2});
  for(const s of[-1,1])P('m','#c9a227',s*(len/2-1.2),6.1,.8,2.2,2.2,.2,{ao:false});   // a reflector at each end
}
/* ---------- Hollis Station's generators (full: they block sight): a skid, the engine, its alternator, a radiator, a stack ---------- */
function propGenerator(B,o,cx,cz,len,th,hz){
  const P=(cls,col,a,y,c,w,h,d,opt)=>hz?B.box(cls,col,w,h,d,cx+a,y,cz+c,opt):B.box(cls,col,d,h,w,cx+c,y,cz+a,opt),
    at=(a,c)=>hz?[cx+a,cz+c]:[cx+c,cz+a],ylw='#a8851f',eng='#2b3136',dk='#1b1f23';
  P('s',dk,0,1.2,0,len,2.4,th,{b:.4});P('s',ylw,-len*.06,4,0,len*.8,3.2,th-3,{b:.5});                   // the skid and its fuel tank
  P('s',eng,-len*.12,10.4,0,len*.42,9.6,th-5,{b:.8,ao:false});P('s','#3a4148',-len*.12,15.8,0,len*.36,1.4,th-8,{b:.3,ao:false});   // the engine block, its rocker cover
  for(let k=0;k<5;k++)P('s','#4a525a',-len*.3+k*len*.09,11,th/2-2.3,1.2,6.5,.5,{ao:false});                // ribs down its side
  {const[x,z]=at(len*.2,0),g=new T.CylinderGeometry(th*.3,th*.3,len*.22,14);g.rotateZ(Math.PI/2);B.geo('s',ylw,g,x,9.6,z,{ry:hz?0:Math.PI/2,ao:false});}   // the alternator
  P('s','#2f363c',len*.2,4.6,0,len*.2,2,th-6,{ao:false});
  P('s',ylw,-len/2+3.4,10,0,5,15,th-2,{b:.5});P('s','#101214',-len/2+.8,10.6,0,.5,11.5,th-5,{ao:false});   // the radiator and its grille
  for(let k=0;k<5;k++)P('s','#3d444b',-len/2+.6,6.2+k*2.2,0,.3,.5,th-5,{ao:false});
  {const[x,z]=at(-len*.02,-th*.18);B.cyl('s','#3a3f44',1.3,1.3,9,x,19.6,z,8,{ao:false});B.cyl('s','#22262a',1.8,1.8,.5,x,24.3,z,8,{ao:false});}   // the exhaust and its cap
  P('s','#3b4249',len/2-4.6,9.5,0,7,12,th-4,{b:.5});P('s',dk,len/2-.9,11.5,0,.4,6,th-7,{ao:false});      // the control cabinet
  for(let k=0;k<3;k++)P('e',k===0?'#3fd08a':k===1?'#e2b93a':'#5fa8d0',len/2-.68,13+((k%2)*-2.2),(k-1)*2.4,.2,1,1.2,{ao:false});
  P('m','#c9a227',len/2-.68,8.6,0,.2,1.6,5,{ao:false});
}
/* ---------- the watchtower: braced timber legs, a planked deck with rails, a roof on posts, a ladder, a searchlight ---------- */
function propTower(B,o,cx,cz,lx,lz,old){
  const wd='#4b3a29',wd2='#5a4732',H=40,R=8;
  for(const sx of[-1,1])for(const sz of[-1,1])B.bar('m',wd,[cx+sx*(R+1.2),0,cz+sz*(R+1.2)],[cx+sx*R,H,cz+sz*R],2,{ao:[0,8,.35]});       // four legs, splayed a little
  for(const y of[13,27])for(const s of[-1,1]){const k=R+1.2-(1.2*y/H);B.box('m',wd2,2*k+1.6,1.3,1.3,cx,y,cz+s*k,{ao:false});B.box('m',wd2,1.3,1.3,2*k+1.6,cx+s*k,y,cz,{ao:false});}   // ties
  for(const[y0,y1]of[[1,13],[13,27],[27,39]])for(const s of[-1,1]){const k0=R+1.2-(1.2*y0/H),k1=R+1.2-(1.2*y1/H);   // cross braces on all four sides
    B.bar('m',wd2,[cx-k0,y0,cz+s*k0],[cx+k1,y1,cz+s*k1],1);B.bar('m',wd2,[cx+k0,y0,cz+s*k0],[cx-k1,y1,cz+s*k1],1);
    B.bar('m',wd2,[cx+s*k0,y0,cz-k0],[cx+s*k1,y1,cz+k1],1);B.bar('m',wd2,[cx+s*k0,y0,cz+k0],[cx+s*k1,y1,cz-k1],1);}
  for(let k=0;k<6;k++)B.box('m',k%2?wd:wd2,26,1.4,4.2,cx,H+.1,cz-10.9+k*4.36,{ao:false,k:.92+((k*7)%5)*.04});                              // the deck's planks
  for(const sx of[-1,1])for(const sz of[-1,1]){B.box('m',wd,1.4,15,1.4,cx+sx*12,H+7.5,cz+sz*12,{ao:false});}                            // posts up to the roof
  for(const[w,d,ox,oz]of[[24,1,0,-12],[24,1,0,12],[1,24,-12,0],[1,24,12,0]]){B.box('m',wd2,w,1.1,d,cx+ox,H+5.6,cz+oz,{ao:false});B.box('m',wd2,w,.8,d,cx+ox,H+3,cz+oz,{ao:false});
    B.box('m','#3f4a36',w>d?w-1:.5,3.6,w>d?.5:d-1,cx+ox*1.02,H+2.4,cz+oz*1.02,{ao:false});}                                              // rails, and a canvas screen below them
  for(const s of[-1,1]){const g=new T.BoxGeometry(30,.9,16.6);B.geo('s','#2b3035',g,cx,H+17.4,cz+s*7.6,{rx:s*.33,ao:false});}             // a pitched tin roof
  B.box('s','#22262a',30.4,.8,1.2,cx,H+20.1,cz,{ao:false});
  {const x=cx+lx*13.4,z=cz+lz*13.4,along=lx?[0,2.2]:[2.2,0];for(const s of[-1,1])B.box('s','#2a3036',.7,H+5,.7,x+along[0]*s,(H+5)/2,z+along[1]*s);   // the ladder: two stiles, rungs
    for(let y=3;y<H+3;y+=3.4)B.box('s','#3a4148',lx?.5:4.4,.5,lx?4.4:.5,x,y,z,{ao:false});}
  const sx=old?-6:9,sz=old?11:-9;B.cyl('s','#1c2024',1.9,2.4,3.4,cx+sx,H+7.6,cz+sz,10,{ao:false});B.cyl('e','#fff1cf',1.5,1.5,.3,cx+sx,H+5.8,cz+sz,10,{ao:false});   // the searchlight
}
/* ---------- the razor wire along the runway: coils on stakes, one mesh (it was a draw call a coil) ---------- */
function propWire(B,d){
  const n=Math.round((d.x1-d.x0)/6);
  for(let k=0;k<n;k++){const g=new T.TorusGeometry(3.2,.22,4,10);B.geo('s','#8f989f',g,d.x0+k*6+3,3.4,d.y,{ry:Math.PI/2+.4,ao:false});}
  for(let x=d.x0;x<=d.x1;x+=30){B.box('s','#22272c',.9,7.4,.9,x,3.7,d.y);B.box('s','#22272c',3,.5,.5,x,7,d.y,{ao:false});}
}
function propFloodMast(B,d){
  B.cyl('m','#54585d',2.6,3,1.4,d.x,.7,d.y,10);B.cyl('s','#22272c',.9,1.5,44,d.x,22.7,d.y,8,{ao:[0,8,.3]});
  B.box('s','#22272c',13,1,1.2,d.x,44.2,d.y+.6,{ao:false});for(const o of[-4,0,4])B.box('s','#191c20',4.2,3.4,2,d.x+o,44,d.y+1.2,{rx:-.5,ao:false,b:.3});
  for(let y=6;y<40;y+=5)B.box('s','#3a4148',2.4,.4,.4,d.x,y,d.y+1.2,{ao:false});   // climbing rungs
}
/* ---------- a checkpoint's medic station and ammo drop (built about the origin, into the caller's group) ---------- */
function propStation(g,z){
  const B=propBatch(),white='#c5c9c5',red='#b3261e',steel='#7d858b',olive='#4b5637';
  if(z.k==='med'){
    B.box('m','#39422f',30,.3,22,0,.15,0,{ao:false});                                                   // a ground sheet
    B.box('m','#5d6a49',22,.7,7.6,-4,5.3,6,{b:.25,ao:false});for(const s of[-1,1])B.box('s',steel,26,.7,.7,-4,5.1,6+s*3.9,{ao:false});   // the stretcher on trestles
    for(const sx of[-1,1])for(const sz of[-1,1])B.bar('s',steel,[-4+sx*8.6,0,6+sz*4.4],[-4+sx*7.4,5,6+sz*3.2],.7);
    B.box('m','#8f9790',6,1.4,5,-11.5,6.3,6,{b:.5,ao:false});B.box('m','#525c66',12,.9,6.4,-1,6.1,6,{b:.3,ao:false});        // a pillow and a folded blanket
    for(const[x,y,zz,ry,w,h,d]of[[8,3.5,-4,0,9,7,7],[8.5,10,-4.5,.3,8,6,6],[-9,3,-6,-.2,10,6,7]]){B.box('m',white,w,h,d,x,y,zz,{ry,b:.5});   // hard cases, a red cross on each
      const c=Math.cos(ry),sn=Math.sin(ry),fx=x+sn*(d/2+.06),fz=zz+c*(d/2+.06);B.box('m',red,1.3,4,.12,fx,y,fz,{ry,ao:false});B.box('m',red,4,1.3,.12,fx,y,fz,{ry,ao:false});
      B.box('m',red,1.3,.12,4,x,y+h/2+.06,zz,{ry,ao:false});B.box('m',red,4,.12,1.3,x,y+h/2+.06,zz,{ry,ao:false});B.box('s','#2a3036',w+.2,.5,d+.2,x,y+h*.2,zz,{ry,ao:false});}
    B.box('m','#8c1f17',5,6.5,3.6,1,3.25,-9,{b:.8,ry:.4});B.box('m',white,2.6,2.6,.2,1.7,4,-7.3,{ry:.4,ao:false});            // a medic's pack
    B.cyl('s',steel,.35,.35,22,13,11,6,6);B.cyl('s',steel,2.4,2.6,.6,13,.3,6,8);B.box('s',steel,5,.4,.4,13,21.6,6,{ao:false});   // a drip stand
    B.box('g','#9fc4c9',1.8,3.4,.8,11,18.8,6,{ao:false});B.box('e','#52e08c',1.2,1.2,1.2,15,19.6,6,{ao:false});             // its bag, a green marker light
    B.box('m',white,9,7,.4,-17,15,-2,{ao:false});B.box('m',red,1.6,5,.5,-17,15,-2,{ao:false});B.box('m',red,5,1.6,.5,-17,15,-2,{ao:false});B.cyl('s',steel,.4,.4,19,-17,9.5,-2.4,6);   // a sign on a pole
  }else{
    for(const lz of[-6.4,0,6.4])B.box('m','#8f744b',22,1.1,1.9,0,.55,lz,{ao:false});for(let k=0;k<5;k++)B.box('m','#a98b5c',3.6,.6,16,-8.8+k*4.4,1.4,0,{ao:false,k:.9+(k%3)*.08});   // a pallet
    for(const[x,y,zz,ry]of[[-5,4.7,-3,0],[5.5,4.7,-3,0],[0,4.7,4,0],[-1,10.9,-.5,.15]]){B.box('m',olive,10,6,6,x,y,zz,{ry,b:.4,ao:false});B.box('s','#191c20',10.3,.5,6.3,x,y+1.2,zz,{ry,ao:false});
      B.box('m','#c2a030',3.4,1.2,.12,x+Math.sin(ry)*3.06-Math.cos(ry)*2,y-.6,zz+Math.cos(ry)*3.06+Math.sin(ry)*2,{ry,ao:false});
      for(const s of[-1,1])B.box('s','#8d959b',.9,1.3,.4,x+Math.sin(ry)*3.1+Math.cos(ry)*s*3,y+1.2,zz+Math.cos(ry)*3.1-Math.sin(ry)*s*3,{ry,ao:false});}
    for(const[x,zz,ry]of[[12.5,6,.5],[14,1.5,-.2],[-13,-6,.2]]){B.box('m','#3f4a30',3,3.4,6,x,1.7,zz,{ry,b:.3});B.box('s','#22262a',1.4,.5,3,x,3.6,zz,{ry,ao:false});}   // ammo cans beside it
    {const gm=new T.SphereGeometry(7,12,6,0,Math.PI*2,0,Math.PI/2);gm.scale(1.25,.34,.95);B.geo('m','#9c9886',gm,-15,0,7,{ao:[0,3,.3]});}   // the chute it came down on, in a heap
    for(let k=0;k<5;k++)B.bar('m','#77735f',[-15+Math.cos(k*1.3)*6,.9,7+Math.sin(k*1.3)*5],[-4,2.6,2],.18,{ao:false});
    B.cyl('s','#22262a',.4,.4,7,6,16.5,4,6,{ao:false});
  }
  return B.flush(g);
}
/* ---------- Kilo Relay's radio mast: a braced lattice on a plinth, a work platform, dishes and panels, its cabinet ---------- */
function propRelayMast(B,H1){   // about the mast's own foot (0,0,0): it buckles as one
  const st='#7b848b',st2='#626b72',half=y=>5.4-3.9*y/H1;
  for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])B.bar('s',st,[sx*half(0),0,sz*half(0)],[sx*half(H1),H1,sz*half(H1)],1.15,{ao:[0,10,.3]});   // four legs leaning in
  const N=9;for(let k=0;k<=N;k++){const y=k*H1/N,s=half(y);
    if(k){B.box('s',st2,s*2,.5,.5,0,y,s,{ao:false});B.box('s',st2,s*2,.5,.5,0,y,-s,{ao:false});B.box('s',st2,.5,.5,s*2,s,y,0,{ao:false});B.box('s',st2,.5,.5,s*2,-s,y,0,{ao:false});}
    if(k<N){const y1=(k+1)*H1/N,s1=half(y1),d=k%2?1:-1;   // one diagonal a face, zig-zagging up
      B.bar('s',st2,[-d*s,y,s],[d*s1,y1,s1],.42,{ao:false});B.bar('s',st2,[d*s,y,-s],[-d*s1,y1,-s1],.42,{ao:false});B.bar('s',st2,[s,y,d*s],[s1,y1,-d*s1],.42,{ao:false});B.bar('s',st2,[-s,y,-d*s],[-s1,y1,d*s1],.42,{ao:false});}}
  {const y=H1*.62,s=half(y)+2.6;B.box('s','#3a4148',s*2,.5,s*2,0,y,0,{ao:false});   // a work platform with a rail
   for(const[w,d,ox,oz]of[[s*2,.4,0,-s],[s*2,.4,0,s],[.4,s*2,-s,0],[.4,s*2,s,0]])B.box('s',st2,w,.4,d,ox,y+3.4,oz,{ao:false});
   for(const sx of[-1,1])for(const sz of[-1,1])B.box('s',st2,.4,3.4,.4,sx*s,y+1.7,sz*s,{ao:false});}
  for(const[a,y,r]of[[.5,H1*.72,3.6],[2.6,H1*.83,3],[4.4,H1*.66,2.6]]){const g=new T.CylinderGeometry(r,r*.35,1.5,16);g.rotateZ(-Math.PI/2);   // dishes, facing out
    const ox=Math.cos(a)*(half(y)+1.6),oz=Math.sin(a)*(half(y)+1.6);B.geo('m','#b9bfc2',g,ox,y,oz,{ry:-a,ao:false});B.bar('s',st2,[ox*.6,y,oz*.6],[ox,y,oz],.5,{ao:false});}
  for(const a of[1.6,3.7,5.5]){const y=H1*.93,ox=Math.cos(a)*2.6,oz=Math.sin(a)*2.6;B.box('m','#aeb4b7',1.1,8,.7,ox,y,oz,{ry:-a+Math.PI/2,ao:false,b:.2});}   // panel aerials near the top
  B.box('s',st,.45,13,.45,0,H1+6.5,0,{ao:false});B.box('s','#3a4148',2.4,.5,2.4,0,H1+.2,0,{ao:false});   // the whip
  for(let y=4;y<H1*.6;y+=3)B.box('s','#3a4148',2.4,.35,.35,0,y,half(y)+.3,{ao:false});                  // a ladder up one face
}
function propRelayBase(B,cx,cz){   // what stays standing: the plinth, the cabinet, the cable run
  B.box('m','#565b60',15,1.6,15,cx,.8,cz,{b:.5});for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])B.box('m','#4b5055',3.2,1.2,3.2,cx+sx*5.4,2.1,cz+sz*5.4,{b:.3,ao:false});
  const x=cx+15,z=cz+4;B.box('m','#565b60',11,1,9,x,.5,z,{b:.3});B.box('s','#3c4a3b',9,12,7,x,7,z,{b:.5});B.box('s','#2f3b2e',9.3,.6,7.3,x,13.2,z,{ao:false});
  B.box('s','#263025',.3,9.6,5.6,x-4.56,6.8,z,{ao:false});B.box('s','#263025',4.2,.25,.1,x,4,z+3.56,{ao:false});B.box('s','#263025',.2,10,.1,x,7,z+3.56,{ao:false});   // a vent, the doors' seams
  for(let k=0;k<4;k++)B.box('s','#263025',.2,.5,5,x-4.6,4+k*1.6,z,{ao:false});
  B.box('m','#3a4047',cx+7.6>x-4.5?1:x-4.5-(cx+7.6),.7,1.4,(cx+7.6+x-4.5)/2,.5,z-1,{ao:false});   // the cable tray across to the mast
}

/* ---------- the lab under Depot 9 (interior.js builds it; one batch for the whole floor): clean panelled walls with a blue
   band and a pale coping, and its furniture: lockers, benches with glassware, server and canister racks, desks, a workbench ---------- */
const LAB_COL={wall:'#aeb6bd',outer:'#7b848c',skirt:'#5f6870',band:'#2f6f9f',cap:'#d9dfe4',steel:'#59636d',dark:'#20262c',top:'#2a3138',white:'#c3cad0'};
function propLabObj(B,o,cx,cz,hgt,cold){
  const C=LAB_COL,hz=o.w>=o.h,len=hz?o.w:o.h,th=hz?o.h:o.w,r=rng(propSeed(o)+11),
    P=(cls,col,a,y,c,w,h,d,opt)=>hz?B.box(cls,col,w,h,d,cx+a,y,cz+c,opt):B.box(cls,col,d,h,w,cx+c,y,cz+a,opt);
  const k=o.kind;
  if(k==='owall'||k==='iwall'||k==='pillar'||k==='liftwall'){
    const body=k==='owall'?C.outer:k==='liftwall'?C.steel:C.wall;
    P('m',body,0,hgt/2,0,len,hgt,th,{ao:[0,6,.3],top:1});P('m',C.skirt,0,1,0,len+.3,2,th+.5,{ao:false});
    if(k!=='liftwall')P('m',C.band,0,hgt*.62,0,len+.1,1.1,th+.35,{ao:false});
    P('m',k==='liftwall'?'#7c868e':C.cap,0,hgt+.5,0,len+.4,1,th+.6,{ao:false,b:.25});
    return true;
  }
  if(k==='cabinet'){   // lockers: a row of doors with vents and handles (or a single steel cabinet)
    P('s',C.steel,0,hgt/2,0,len,hgt,th,{b:.3,ao:[0,6,.3]});P('s','#465059',0,hgt+.3,0,len+.4,.6,th+.4,{ao:false});
    const n=Math.max(1,Math.round(len/9.5)),w=len/n;
    for(let i=0;i<n;i++){const a=-len/2+w*(i+.5);for(const s of[-1,1]){P('s','#3a434c',a-w/2+.15,hgt/2,s*(th/2+.02),.3,hgt-1.4,.1,{ao:false});for(let v=0;v<3;v++)P('s','#3a434c',a,hgt-2.6-v*.9,s*(th/2+.03),w*.5,.3,.1,{ao:false});P('s','#aab2b8',a+w*.3,hgt*.5,s*(th/2+.12),.5,1.6,.25,{ao:false});}}
    return true;
  }
  if(k==='counter'){   // a desk-height counter: pale front, a dark top, screens and a keyboard on it
    P('m',C.white,0,(hgt-1)/2,0,len-1,hgt-1,th-1,{b:.3,ao:[0,6,.3]});P('s',C.top,0,hgt-.4,0,len+.6,.9,th+1.6,{b:.25,ao:false});
    for(const a of[-len*.22,len*.18]){P('s',C.dark,a,hgt+3.4,-th*.2,9,5.4,.7,{ao:false,b:.15});P('e','#4fb6dc',a,hgt+3.4,-th*.2+.42,8,4.5,.15,{ao:false});P('s',C.dark,a,hgt+.6,-th*.2,2,1.2,1.6,{ao:false});P('s','#3a434c',a,hgt+.2,th*.2,6,.3,2.2,{ao:false});}
    return true;
  }
  if(k==='lab'){   // a bench: white carcass, a dark top, glassware that glows, a centrifuge, a laptop
    P('m',C.white,0,(hgt-1)/2,0,len,hgt-1,th,{b:.3,ao:[0,6,.3]});P('s',C.top,0,hgt-.4,0,len+.8,.9,th+.8,{b:.25,ao:false});
    for(let i=0;i<Math.round(len/14);i++)P('s','#7c868e',-len/2+7+i*14,hgt*.45,th/2+.05,5,.4,.1,{ao:false});
    for(let i=0;i<5;i++){const a=-len*.42+i*len*.085+(r()-.5)*2,c=(r()-.5)*th*.4,h=2.4+r()*2.6,col=['#63e3a0','#59c8ee','#e6d34a','#63e3a0','#c58cf0'][i%5],x=hz?cx+a:cx+c,z=hz?cz+c:cz+a;
      B.cyl('e',col,.9,1.1,h*.7,x,hgt+h*.35,z,8,{ao:false,k:.8});B.cyl('g','#b7c9d0',.5,.9,h*.3,x,hgt+h*.85,z,8,{ao:false});B.cyl('s','#2a3138',.55,.55,.3,x,hgt+h+.1,z,8,{ao:false});}   // flasks: what's in them glows, a glass neck, a stopper
    P('s','#d0d5d8',len*.12,hgt+2.4,0,6.5,4.8,6.5,{b:.8,ao:false});P('s',C.dark,len*.12,hgt+5,0,4.6,.5,4.6,{ao:false});          // a centrifuge
    P('s',C.dark,len*.34,hgt+.3,th*.1,7,.4,4.8,{ao:false});P('s',C.dark,len*.34,hgt+2.6,-th*.2,7,4.4,.4,{rx:hz?-.2:0,ao:false});P('e','#bfe2f2',len*.34,hgt+2.6,-th*.2+.3,6.2,3.6,.1,{rx:hz?-.2:0,ao:false});   // a laptop, open
    return true;
  }
  if(k==='rack'){
    if(cold){   // cold storage: open steel shelving of canisters, a lit green band on each
      for(const a of[-len/2+.8,0,len/2-.8])for(const s of[-1,1])P('s','#8a939a',a,hgt/2,s*(th/2-.7),1.1,hgt,1.1);
      for(const y of[1.2,7.4,13.6]){P('s','#6c757c',0,y,0,len,.6,th,{ao:false});
        for(let a=-len/2+4;a<len/2-2;a+=5.2){if(r()<.12)continue;const x=hz?cx+a:cx,z=hz?cz:cz+a;B.cyl('s','#93a4a9',1.9,1.9,4.6,x,y+2.7,z,10,{ao:false});B.cyl('e','#58e09a',1.95,1.95,.7,x,y+3.4,z,10,{ao:false,open:true});B.cyl('s','#3a434c',1,1,.7,x,y+5.3,z,8,{ao:false});}}
      P('s','#6c757c',0,hgt-.3,0,len,.6,th,{ao:false});return true;
    }
    // the archive: server cabinets, a column of lights and vents down each door
    P('s','#22282e',0,hgt/2,0,len,hgt,th,{b:.4,ao:[0,6,.3]});P('s','#30373e',0,hgt+.3,0,len+.3,.6,th+.3,{ao:false});
    const n=Math.max(1,Math.round(len/14)),w=len/n;
    for(let i=0;i<n;i++){const a=-len/2+w*(i+.5);for(const s of[-1,1]){P('s','#12161a',a,hgt/2,s*(th/2+.02),w-1.2,hgt-2.4,.1,{ao:false});
      for(let v=0;v<6;v++){P('s','#30373e',a-.8,3+v*2.6,s*(th/2+.06),w-4.6,.35,.1,{ao:false});if(r()<.75)P('e',r()<.75?'#49d58c':'#e2b93a',a+w/2-2,3+v*2.6,s*(th/2+.1),.7,.5,.1,{ao:false});}}}
    return true;
  }
  if(k==='terminal'){   // the archive's terminal: a console desk, one big screen, a tower of drives
    P('s','#3a434c',0,(hgt-1)/2,0,len,hgt-1,th,{b:.4,ao:[0,6,.3]});P('s',C.top,0,hgt-.4,0,len+.6,.9,th+1,{b:.25,ao:false});
    P('s',C.dark,-len*.12,hgt+5,-th*.25,len*.5,8.4,.8,{ao:false,b:.2});P('e','#5cc6ea',-len*.12,hgt+5,-th*.25+.46,len*.5-1.4,7,.15,{ao:false});P('s',C.dark,-len*.12,hgt+.5,-th*.25,3,1.2,2,{ao:false});
    P('s','#3a434c',-len*.12,hgt+.25,th*.18,10,.4,3,{ao:false});P('s','#22282e',len*.34,hgt+3.4,0,6,6.8,th-4,{b:.3,ao:false});for(let v=0;v<3;v++)P('e','#49d58c',len*.34,hgt+1.6+v*1.8,th/2-1.94,3.6,.4,.1,{ao:false});
    return true;
  }
  if(k==='desk'){   // a wooden desk: a monitor, papers, a lamp, the chair pushed back
    P('m','#6a543a',0,hgt-.5,0,len,1,th,{b:.3,ao:false});for(const s of[-1,1])P('m','#59462f',s*(len/2-3),(hgt-1)/2,0,5.4,hgt-1,th-1.4,{b:.2});
    P('s',C.dark,-len*.15,hgt+3.6,-th*.22,10,6,.7,{ao:false,b:.15});P('e','#4fb6dc',-len*.15,hgt+3.6,-th*.22+.42,9,5,.15,{ao:false});P('s',C.dark,-len*.15,hgt+.5,-th*.22,2.2,1,1.8,{ao:false});
    for(let i=0;i<3;i++)P('m','#c9c6b8',len*.18+(r()-.5)*6,hgt+.08+i*.06,(r()-.5)*th*.4,5,.08,6.6,{ry:(r()-.5)*.8,ao:false});
    P('s','#2a3138',len*.38,hgt+.4,-th*.3,2.6,.8,2.6,{ao:false});P('s','#2a3138',len*.38,hgt+3,-th*.3,.5,4.6,.5,{ao:false});P('e','#ffd9a0',len*.34,hgt+5.2,-th*.24,3.4,.8,2.2,{ao:false});   // the lamp, lit
    {const a=(r()-.5)*len*.3,c=th/2+7,x=hz?cx+a:cx+c,z=hz?cz+c:cz+a;B.box('m','#1c2126',6,1.2,6,x,5.2,z,{b:.4,ao:false});B.box('m','#1c2126',6,7,1.2,x,8.6,z+(hz?2.6:0),{b:.3,ao:false});B.cyl('s','#3a434c',.6,.6,4.6,x,2.4,z,6);B.cyl('s','#3a434c',3,3,.5,x,.3,z,8);}
    return true;
  }
  if(k==='table'){   // the armory's workbench: a steel top, cases, rifles laid out, a vise
    P('s','#48525c',0,hgt-.5,0,len,1,th,{b:.25,ao:false});for(const a of[-len/2+2,len/2-2])for(const s of[-1,1])P('s','#2a3138',a,(hgt-1)/2,s*(th/2-1.4),1.4,hgt-1,1.4);P('s','#2a3138',0,2.4,0,len-4,.6,th-3,{ao:false});
    P('m','#3c4732',-len*.3,hgt+1.7,0,13,3.4,th-4,{b:.5,ao:false});P('s','#98a0a6',-len*.3,hgt+1.7,th/2-1.9,1.6,1.2,.3,{ao:false});
    for(let i=0;i<3;i++){const a=len*(-.02+i*.14);P('s','#16191c',a,hgt+.5,0,1.5,1,th-3,{ao:false});P('m','#6a543a',a,hgt+.5,th*.26,1.7,1.2,3.4,{ao:false});}
    P('s','#59636d',len*.42,hgt+1.6,th*.1,3.4,3.2,5,{b:.3,ao:false});
    return true;
  }
  if(k==='bars'){const n=Math.max(2,Math.round(len/4));for(let i=0;i<=n;i++){const a=-len/2+len*i/n;B.cyl('s','#59636d',.5,.5,hgt,hz?cx+a:cx,hgt/2,hz?cz:cz+a,6);}P('s','#3a434c',0,hgt,0,len+1,1,1.2,{ao:false});P('s','#3a434c',0,.4,0,len+1,.8,1.2,{ao:false});return true;}
  return false;
}

/* ---------- flames over a fire barrel: three cones one inside the other, the hottest innermost; scene.js's lampLights makes
   them flicker (they were one orange cone beside the barrel) ---------- */
function propFlame(L,sc,y0){
  // (colours as you'd name them, turned into light: three cones adding up to yellow at the heart and red-orange at the edge; as plain
  // hex and seen from both sides they added up to a white cone)
  const g=new T.Group(),mk=(r,h,col,op,y)=>{const m=new T.Mesh(new T.ConeGeometry(r,h,9,1,true),new T.MeshBasicMaterial({color:new T.Color(col).convertSRGBToLinear(),transparent:true,opacity:op,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending}));m.position.y=y;m.renderOrder=3;g.add(m);return m;};
  mk(3.7,8.5,0xff5a19,.42,4.2);mk(2.6,6.4,0xff8c2a,.5,3.3);mk(1.5,4.2,0xffc85a,.6,2.4);
  const em=new T.Mesh(new T.CylinderGeometry(5.2,5.2,.3,14),new T.MeshBasicMaterial({color:new T.Color(0xff7a2a).convertSRGBToLinear(),toneMapped:false}));em.position.y=-.4;g.add(em);   // the embers in its mouth
  g.position.set(L.x,y0??9.9,L.y);(sc||scene).add(g);L.flame=g;return g;
}
