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
  return PROP_MAT[cls]=cls==='e'?new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
    :new T.MeshStandardMaterial(Object.assign({vertexColors:true},cls==='s'?{roughness:.5,metalness:.5}:cls==='g'?{roughness:.22,metalness:.4}:{roughness:.88,metalness:.03}));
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
  function push(cls,hex,P,N,x,y,z,o){
    o=o||{};e.set(o.rx||0,o.ry||0,o.rz||0);q.setFromEuler(e);pv.set(x,y,z);m4.compose(pv,q,one);n3.setFromMatrix4(m4);
    const n=P.length/3,l=L[cls]||(L[cls]={p:[],n:[],c:[],count:0}),op=new Float32Array(n*3),on=new Float32Array(n*3),oc=new Float32Array(n*3);
    c.set(hex);if(!o.lin)c.convertSRGBToLinear();const k=o.k??1,ao=o.ao===false||cls==='e'?null:(o.ao||PROP_AO),top=o.top??1.08,r0=c.r*k,g0=c.g*k,b0=c.b*k;
    for(let i=0;i<n;i++){v.set(P[i*3],P[i*3+1],P[i*3+2]).applyMatrix4(m4);op[i*3]=v.x;op[i*3+1]=v.y;op[i*3+2]=v.z;const wy=v.y;
      v.set(N[i*3],N[i*3+1],N[i*3+2]).applyMatrix3(n3);on[i*3]=v.x;on[i*3+1]=v.y;on[i*3+2]=v.z;
      let s=1;if(ao){const t=clamp((wy-ao[0])/(ao[1]-ao[0]),0,1);s*=1-ao[2]*(1-t*t*(3-2*t));}   // darker toward the ground
      if(cls!=='e'){if(v.y>.7)s*=top;else if(v.y<-.7)s*=.6;}                                     // tops catch the sky, undersides don't
      oc[i*3]=r0*s;oc[i*3+1]=g0*s;oc[i*3+2]=b0*s;}
    l.p.push(op);l.n.push(on);l.c.push(oc);l.count+=n;
  }
  const from=g=>{const ng=g.index?g.toNonIndexed():g,r={p:ng.attributes.position.array,n:ng.attributes.normal.array};if(ng!==g)g.dispose();return r;};
  return{
    box(cls,hex,w,h,d,x,y,z,o){const G=bevelBoxGeo(w,h,d,o&&o.b||0);push(cls,hex,G.p,G.n,x,y,z,o);},
    cyl(cls,hex,r0,r1,h,x,y,z,seg,o){const G=from(new T.CylinderGeometry(r0,r1,h,seg||12,1,!!(o&&o.open)));push(cls,hex,G.p,G.n,x,y,z,o);},
    geo(cls,hex,g,x,y,z,o){const G=from(g);push(cls,hex,G.p,G.n,x,y,z,o);g.dispose();},
    count(){let n=0;for(const k in L)n+=L[k].count;return n;},
    flush(parent,mats){const out=[];
      for(const cls in L){const l=L[cls],P=new Float32Array(l.count*3),N=new Float32Array(l.count*3),C=new Float32Array(l.count*3);let o=0;
        for(let i=0;i<l.p.length;i++){P.set(l.p[i],o);N.set(l.n[i],o);C.set(l.c[i],o);o+=l.p[i].length;}
        const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.computeBoundingSphere();
        const m=new T.Mesh(g,mats&&mats[cls]||propMat(cls));m.castShadow=cls!=='e'&&cls!=='g';m.receiveShadow=cls!=='e';(parent||scene).add(m);out.push(m);delete L[cls];}
      return out;}
  };
}
const propSeed=o=>(Math.round(o.x*7+o.y*13)%9973+9973)%9973+1;

/* ---------- crates: a framed wooden crate with planked lid and braces, or (one in four) a moulded equipment case ---------- */
function propCrate(B,o,cx,cz){
  const w=o.w,d=o.h,H=o.w*o.h>=400?14:11,r=rng(propSeed(o)),tone=.9+r()*.2;
  if(propSeed(o)%4===0){   // an equipment case: olive, a lid seam, straps moulded round it, steel latches, a stencil plate
    const lo='#3c4732',hi='#465239';
    B.box('m',lo,w-.6,H*.6,d-.6,cx,H*.3,cz,{b:.9,k:tone});B.box('s','#14171a',w-1.4,.7,d-1.4,cx,H*.6+.2,cz,{ao:false});
    B.box('m',hi,w-.3,H*.36,d-.3,cx,H*.6+.5+H*.18,cz,{b:1,k:tone,ao:false});
    for(const k of[-1,1])B.box('m','#333d2b',1.6,H+.5,d+.5,cx+k*w*.28,H/2+.05,cz,{b:.35,k:tone});
    for(const k of[-1,1])for(const s of[-1,1])B.box('s','#98a0a6',1.7,1.5,.5,cx+k*w*.28,H*.6+.2,cz+s*(d/2+.2),{ao:false});
    B.box('m','#c2a030',Math.min(7,w*.3),.14,2.4,cx,H+.52,cz+d*.18,{ao:false});
    return;
  }
  const body='#8a6437',frame='#a37a47',gap='#4d3820';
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
  const w=o.w,d=o.h,r=rng(propSeed(o)+3),pine='#ad8c5b',n=4;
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
  if(o.explosive){B.cyl('m','#070707',R-.8,R-.8,.3,cx,H-.9,cz,seg,{ao:false,top:1});return;}
  B.cyl('s',col,R-.8,R-.8,.3,cx,H-.75,cz,seg,{k:.7,ao:false});
  B.cyl('s','#aab1b6',1,1,.5,cx+R*.42,H-.45,cz-R*.2,8,{ao:false});B.cyl('s','#aab1b6',.55,.55,.4,cx-R*.4,H-.5,cz+R*.3,6,{ao:false});
}
/* ---------- a concrete road barrier (half cover, 8 high): the sloped profile, lifting slots, a striped cap ---------- */
function propBarrier(B,o,cx,cz,len,th,hz){
  const s=new T.Shape(),a=th/2;s.moveTo(-a,0);s.lineTo(a,0);s.lineTo(a,1.7);s.lineTo(a*.5,4.6);s.lineTo(a*.42,8);s.lineTo(-a*.42,8);s.lineTo(-a*.5,4.6);s.lineTo(-a,1.7);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:len,bevelEnabled:false,steps:1,curveSegments:1});g.translate(0,0,-len/2);
  B.geo('m','#7d8286',g,cx,0,cz,{ry:hz?Math.PI/2:0});
  const n=Math.max(2,Math.round(len/7)),sl=len/n;
  for(let k=0;k<n;k++){const t=-len/2+sl*(k+.5),col=k%2?'#17191b':'#d19c1d';hz?B.box('m',col,sl-.2,.3,a*.84+.25,cx+t,8.12,cz,{ao:false,top:1}):B.box('m',col,a*.84+.25,.3,sl-.2,cx,8.12,cz+t,{ao:false,top:1});}
  for(const t of[-len/4,len/4])hz?B.box('m','#1c1e20',3,1,th+.3,cx+t,.55,cz,{ao:false}):B.box('m','#1c1e20',th+.3,1,3,cx,.55,cz+t,{ao:false});   // the slots a forklift takes it by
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
const WALL_COL={body:'#38414d',rib:'#424c59',foot:'#54585d',cap:'#66727f'};
function propWall(B,o,cx,cz,len,th,hz){
  const H=24,C=WALL_COL,P=(cls,col,a,y,c,w,h,d,opt)=>hz?B.box(cls,col,w,h,d,cx+a,y,cz+c,opt):B.box(cls,col,d,h,w,cx+c,y,cz+a,opt);
  P('m',C.body,0,H/2,0,len,H,th,{ao:[0,10,.4],top:1});
  if(len>=20){const n=Math.max(1,Math.round(len/24));for(let k=0;k<=n;k++)P('m',C.rib,-len/2+k*len/n,H/2-.4,0,2,H-.8,th+1.1,{ao:[0,10,.4],b:.25});}   // ribs, proud of both faces
  for(const y of[8.6,16.2])P('m',C.rib,0,y,0,len,.5,th+.5,{ao:false,k:.92});                          // two seams along it
  P('m',C.foot,0,1.6,0,len+1.3,3.2,th+1.6,{b:.5});P('m',C.cap,0,H+.6,0,len+1.1,1.4,th+1.3,{b:.4,ao:false});
}
// a window's wall: the wall below the sill and the lintel over the opening (the broken glass is scene.js's)
function propSill(B,o,cx,cz,len,th,hz){
  const C=WALL_COL,P=(cls,col,a,y,c,w,h,d,opt)=>hz?B.box(cls,col,w,h,d,cx+a,y,cz+c,opt):B.box(cls,col,d,h,w,cx+c,y,cz+a,opt);
  P('m',C.body,0,4.5,0,len,9,th,{ao:[0,10,.4],top:1});P('m',C.foot,0,1.6,0,len+.2,3.2,th+1.6,{b:.5});P('m',C.foot,0,9.3,0,len,.8,th+1.4,{b:.2,ao:false});
  P('m',C.body,0,21.4,0,len,5.2,th,{ao:false,top:1});P('m',C.cap,0,24.6,0,len+.2,1.4,th+1.3,{b:.4,ao:false});
  for(const s of[-1,1])P('s','#23282d',s*(len/2-.5),14.4,0,1,10,th-1,{ao:false});                       // the frame's sides
}
/* ---------- a chain-link fence's posts and rails (the mesh itself is scene.js's plane) ---------- */
function propFence(B,o,cx,cz,len,th,hz){
  const n=Math.max(1,Math.round(len/26)),post='#2b3035',rail='#6c757c';
  for(let k=0;k<=n;k++){const a=-len/2+k*len/n,x=hz?cx+a:cx,z=hz?cz:cz+a;B.cyl('s',post,.75,.85,20,x,10,z,6);B.cyl('s',post,1.1,1.1,.5,x,20.2,z,6,{ao:false});B.cyl('m','#4d5156',1.6,1.8,1,x,.5,z,6);}
  for(const y of[.9,18.6])hz?B.box('s',rail,len,.55,.55,cx,y,cz,{ao:false}):B.box('s',rail,.55,.55,len,cx,y,cz,{ao:false});
}
/* ---------- Level 2's transformer: a plinth, a ribbed tank with cooling fins, its conservator, three bushings ---------- */
function propXfmr(B,o,cx,cz){
  const hz=o.w>=o.h,L=hz?o.w:o.h,Wd=hz?o.h:o.w,tank='#55655b',fin='#4a594f',
    P=(cls,col,a,y,c,w,h,d,opt)=>hz?B.box(cls,col,w,h,d,cx+a,y,cz+c,opt):B.box(cls,col,d,h,w,cx+c,y,cz+a,opt);
  P('m','#54585d',0,1,0,L,2,Wd,{b:.5});P('s',tank,0,9.6,0,L-7,15,Wd-9,{b:.9});
  for(let k=0;k<8;k++)for(const s of[-1,1])P('s',fin,-(L-12)/2+k*(L-12)/7,8.8,s*(Wd/2-2.7),1.1,12,3,{b:.2});
  P('s','#465349',0,17.5,0,L-9,1,Wd-10.5,{b:.3,ao:false});
  {const g=new T.CylinderGeometry(2.3,2.3,L*.46,12);g.rotateZ(Math.PI/2);B.geo('s','#62756a',g,hz?cx:cx-Wd*.12,20.4,hz?cz-Wd*.12:cz,{ry:hz?0:Math.PI/2,ao:false});}   // the conservator along its top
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
function sandbagCol(c,r){const k=.82+r()*.34,w=r();return c.setRGB(.215*k+.02*w,.165*k+.012*w,.088*k);}   // burlap, as light: khaki to olive-brown
