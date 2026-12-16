"use strict";
/* The road east's land (Bryan, after v112: "The rocks look weird around the tunnel"; "The lighthouse should on a landmass, not a
   rocky land. (It will be a level later on)"). All of it is only drawn: the nav grid's 'cliff', 'void' and 'water' are road.js's
   as before.
   - The hill the tunnel goes into is ground now, not a pile of faceted rocks: a height field (hillMesh, hillH) from a rocky bank
     at the water's edge up over earth and grass, with pines on it (pineMesh). Over the tunnel's mouth the ground dips to a
     saddle just under the centipedes' path (HILL_SADDLE under road.js's CENTI_PATH, and above the tunnel's roof), and either side
     of the headwall it comes down as an embankment into the water. The ground plane is cut away under it (road.js's
     paintEastAlpha), all but the road into the mouth.
   - The rocks along the shores are natural stones now (stoneMesh: rounded, smooth, darker where they're wet, a little moss on
     top). road.js's rockMesh, faceted, is still the tunnel's broken concrete and Level 4's summit.
   - The lake opens out to the sea since v115 (Bryan, after v113: "the lighthouse should be fairly off in the distance, and on a
     large island. The water is mean to go on and on? Like an ocean's horizon"; on the drafts, docs/ocean-drafts.md: "Your sample
     in the notes is perfect", option A): north of the Headquarters the land ends in a coast that runs away west (SEA_W, a bank
     down to the water: shoreBanks), the hill's north end comes down into the water (SEA_E, seaFall in hillH), and the lighthouse
     stands on a large island far out (ISLE, isleMesh: a height field of low cliffs and hills with pines on it, the keeper's
     cottage with a window lit), its east end in the gap between the Headquarters and the hill with open sea to the right of it.
     The water itself, the haze it fades into and the sky are road.js's and scene.js's. A level later on (Bryan, after v112). */

// noise: a hash, value noise in 2D and 3D, a few octaves of it (0..1)
const thash=(i,j,k,s)=>{const h=Math.sin(i*127.1+j*311.7+k*74.7+s*19.19)*43758.5453;return h-Math.floor(h);};
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function vn2(x,y,s=0){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,fx=u*u*(3-2*u),fy=v*v*(3-2*v),a=thash(i,j,0,s),b=thash(i+1,j,0,s),c=thash(i,j+1,0,s),d=thash(i+1,j+1,0,s);return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;}
function vn3(x,y,z,s=0){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=x-i,v=y-j,w=z-k,fx=u*u*(3-2*u),fy=v*v*(3-2*v),fz=w*w*(3-2*w),L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(thash(i,j,k,s),thash(i+1,j,k,s),fx),L(thash(i,j+1,k,s),thash(i+1,j+1,k,s),fx),fy),L(L(thash(i,j,k+1,s),thash(i+1,j,k+1,s),fx),L(thash(i,j+1,k+1,s),thash(i+1,j+1,k+1,s),fx),fy),fz);
}
function fbm2(x,y,s=0){let v=0,a=.5,f=1;for(let o=0;o<4;o++){v+=a*vn2(x*f,y*f,s+o*17);f*=2.03;a*=.5;}return v/.9375;}

/* ---------- stones ---------- */
let STONE_GEO={};
function stoneGeo(det){   // a unit sphere with its corners shared, so the stones shade smooth
  if(STONE_GEO[det])return STONE_GEO[det];const p=new T.IcosahedronGeometry(1,det).attributes.position,key=new Map(),pos=[],idx=[];
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=Math.round(x*1e4)+','+Math.round(y*1e4)+','+Math.round(z*1e4);let j=key.get(k);if(j==null){j=pos.length/3;key.set(k,j);pos.push(x,y,z);}idx.push(j);}
  return STONE_GEO[det]={pos,idx};
}
// natural stones, all in one mesh: [x, z, sx, sy, sz, turn, seed, height of its middle] (road.js's rockMesh takes the same list)
function stoneMesh(list,det=2){
  const U=stoneGeo(det),P=[],C=[],I=[],v=new T.Vector3(),m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),up=new T.Vector3(0,1,0),c=new T.Color(),moss=new T.Color(.05,.065,.032);
  for(const[x,z,sx,sy,sz,ry,seed,y0]of list){
    const base=P.length/3,r=rng(seed),hue=.06+r()*.05,sat=.04+r()*.06,lit=.085+r()*.06,o=(seed%997)*.37;
    q.setFromAxisAngle(up,ry);s.set(sx,sy,sz);p.set(x,y0,z);m.compose(p,q,s);
    for(let i=0;i<U.pos.length;i+=3){
      const ux=U.pos[i],uy=U.pos[i+1],uz=U.pos[i+2],n=vn3(ux*1.6+o,uy*1.6,uz*1.6-o,7)*.62+vn3(ux*4.2-o,uy*4.2+o,uz*4.2,9)*.38,k=.62+.7*n;
      v.set(ux*k,uy*k*(uy<0?.45:.8),uz*k).applyMatrix4(m);P.push(v.x,v.y,v.z);
      c.setHSL(hue,sat,lit*(.5+.7*sstep(-.7,.7,uy))*(.85+.3*n));if(uy>.45)c.lerp(moss,.5*sstep(.45,.95,uy)*n);C.push(c.r,c.g,c.b);   // (darker low down where it's wet, a little moss on top)
    }
    for(const j of U.idx)I.push(base+j);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:.03}));mesh.castShadow=mesh.receiveShadow=true;return mesh;
}

/* ---------- pines, and what grows under them ----------
   Since v133 (Bryan, after v132: "It's the right direction, but I don't think we are there yet"; the trees were two cones on a
   stub): a pine is a trunk and six whorls of drooping boughs, each bough a flat card with a picture of one on it (foliageTex,
   drawn here: a dark ragged mass, needles over it, paler at the tips), about 64 triangles a tree, three shapes of tree, each
   one instanced mesh; a soft dark patch lies under every tree (they cast no real shadow: too many). Grass tufts and low ferns
   are cards too (tuftMesh). */
let FOLIAGE=null;
function foliageTex(){
  if(FOLIAGE)return FOLIAGE;
  const S=128,c=document.createElement('canvas');c.width=c.height=S*2;const g=c.getContext('2d'),r=rng(733);g.lineCap='round';
  const ln=(x1,y1,x2,y2,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();};
  const GR=['#34452c','#3e5233','#48603a','#536c41','#607a48','#6f8a52'];   // (needles, dark to pale)
  // a bough from above: its stem up the middle of the cell, side twigs swept forward, shorter toward the tip
  const bough=(x0,y0,full)=>{const cx=x0+S/2,base=y0+S*.95,tip=y0+S*.07,L=base-tip,tw=[];
    for(let i=0;i<12;i++){const t=.06+i/12*.9,y=base-L*t,len=S*.4*Math.pow(Math.sin(Math.PI*(.12+t*.8)),.7)*(1-t*.3)*(.78+r()*.4)*full;
      for(const sg of[-1,1]){const a=-Math.PI/2+sg*(.95-t*.35)*(.85+r()*.3);tw.push([cx,y,cx+Math.cos(a)*len,y+Math.sin(a)*len,t]);}}
    tw.push([cx,base,cx,tip,0]);
    for(const[x1,y1,x2,y2,t]of tw)ln(x1,y1,x2,y2,S*(.1-.045*t),'#222e1d');                                   // the mass
    for(const[x1,y1,x2,y2,t]of tw){const d=Math.hypot(x2-x1,y2-y1),a=Math.atan2(y2-y1,x2-x1),n=Math.max(3,d/2.2|0);
      for(let k=0;k<n;k++){const f=(k+r())/n,px=x1+(x2-x1)*f,py=y1+(y2-y1)*f,tone=Math.min(5,(f*3+t*2.2+r()*1.6)|0);
        for(const sg of[-1,1]){const b=a+sg*(.55+r()*.5),l=S*(.035+r()*.03);ln(px,py,px+Math.cos(b)*l,py+Math.sin(b)*l,1.5,GR[tone]);}}}   // the needles
  };
  bough(0,0,1);bough(S,0,.82);
  // a tuft of grass: blades fanning from the foot of the cell, some bent, a few dry
  {const cx=S/2,base=S*2-S*.04;for(let i=0;i<34;i++){const a=-Math.PI/2+(r()-.5)*1.5,l=S*(.34+r()*.56),bend=(r()-.5)*.5,x1=cx+(r()-.5)*S*.18,col=r()<.16?'#8a8455':r()<.3?'#6f8a52':GR[1+(r()*4|0)];
     g.strokeStyle=col;g.lineWidth=1.6+r()*1.6;g.beginPath();g.moveTo(x1,base);g.quadraticCurveTo(x1+Math.cos(a)*l*.5,base+Math.sin(a)*l*.5,x1+Math.cos(a+bend)*l,base+Math.sin(a+bend)*l);g.stroke();}}
  // a fern, or a low bush: fronds arching out of one spot, each with leaflets
  {const cx=S+S/2,base=S*2-S*.06;for(let i=0;i<9;i++){const a=-Math.PI/2+(i/8-.5)*2.5+(r()-.5)*.2,l=S*(.5+r()*.38),ex=cx+Math.cos(a)*l,ey=base+Math.sin(a)*l*.86;
     ln(cx,base,ex,ey,2.4,'#2a3823');const n=12;for(let k=2;k<n;k++){const f=k/n,px=cx+(ex-cx)*f,py=base+(ey-base)*f,ll=S*.13*Math.sin(Math.PI*f)*(.7+r()*.5);
       for(const sg of[-1,1]){const b=a+sg*1.15;ln(px,py,px+Math.cos(b)*ll,py+Math.sin(b)*ll,2.6,GR[1+((f*3+r()*2)|0)]);}}}}
  FOLIAGE=new T.CanvasTexture(c);FOLIAGE.encoding=T.sRGBEncoding;FOLIAGE.anisotropy=4;return FOLIAGE;
}
let FOL_MAT=null;
function foliageMat(){
  if(FOL_MAT)return FOL_MAT;
  const m=FOL_MAT=new T.MeshStandardMaterial({map:foliageTex(),alphaTest:.42,vertexColors:true,side:T.DoubleSide,roughness:.93,metalness:0});
  // (a card seen from behind keeps the normal it was given: three turns it round, and half of every upright tuft came out black)
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n  normal=normal*(float(gl_FrontFacing)*2.-1.);\n#endif');if(typeof lgPatch==='function')lgPatch(s,{sky:.8});};   // (lgPatch: the lamps' baked light, light.js, since v134)
  m.customProgramCacheKey=()=>'fol1'+(typeof lgKey==='function'?lgKey():'');return m;
}
// one pine, a unit tall: whorls of boughs round the trunk's line, longest low down, drooping; a little cross of them for its top
const PINE_G={};
function pineGeo(v){
  if(PINE_G[v])return PINE_G[v];
  const r=rng(9100+v*37),P=[],N=[],C=[],U=[],I=[],K=6;
  const quad=(p,n,c0,c1,u0)=>{const k=P.length/3;p.forEach((q,i)=>{P.push(q[0],q[1],q[2]);N.push(n[0],n[1],n[2]);const c=i<2?c0:c1;C.push(c,c,c);U.push(u0+(i===1||i===2?.5:0),i<2?.5:1);});I.push(k,k+1,k+2,k,k+2,k+3);};
  for(let k=0;k<K;k++){const t=.17+k/(K-1)*.7,R=(.31*Math.pow(1-t,.8)+.04)*(.9+r()*.2),nb=k<2?6:k<4?5:4,droop=R*(.55-.3*t),a0=r()*6.283,tone=.58+.5*t;
    for(let b=0;b<nb;b++){const a=a0+b/nb*6.283+(r()-.5)*.55,len=R*(.8+r()*.4),ca=Math.cos(a),sa=Math.sin(a),wd=len*.44*(.85+r()*.3),y=t+(r()-.5)*.035,roll=(r()-.5)*.6*wd;
      const ix=-ca*len*.1,iz=-sa*len*.1,ox=ca*len,oz=sa*len,px=-sa*wd,pz=ca*wd;
      quad([[ix-px,y+roll,iz-pz],[ix+px,y-roll,iz+pz],[ox+px,y-roll-droop,oz+pz],[ox-px,y+roll-droop,oz-pz]],[ca*.45,.86,sa*.45],tone*.5,tone,r()<.5?0:.5);}}
  for(const a of[r()*3,r()*3+1.57]){const ca=Math.cos(a)*.085,sa=Math.sin(a)*.085;quad([[-ca,.8,-sa],[ca,.8,sa],[ca,1.03,sa],[-ca,1.03,-sa]],[sa*4,.7,-ca*4],.7,1.12,0);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);
  return PINE_G[v]=g;
}
let BLOB_T=null;
function blobTex(){if(BLOB_T)return BLOB_T;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(0,0,0,.95)');gr.addColorStop(.55,'rgba(0,0,0,.6)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return BLOB_T=new T.CanvasTexture(c);}
// [x, y, height, ground height, seed]: the trees, three shapes of them, their trunks, and the dark under each
// (since v140, where asked (lots: the big map's wood, edgeWood's o.lots), in lots about 56 m across, PINE_CHUNK, each mesh with a
//  sphere round its own trees: three never culls an InstancedMesh by itself, so as one lot the whole wood was drawn every frame
//  wherever the camera looked, 43k triangles on the wider Depot 9. Not on the small maps: all of their wood is in most views, and
//  in lots it was 25 more draw calls on Kilo Relay)
const PINE_CHUNK=560;
function pineMesh(list,lots){
  if(lots&&list.length>40){const by={};for(const t of list){const k=Math.floor(t[0]/PINE_CHUNK)+'|'+Math.floor(t[1]/PINE_CHUNK);(by[k]=by[k]||[]).push(t);}
    const ks=Object.keys(by);if(ks.length>1){const all=[];for(const k of ks)for(const m of pineMesh(by[k]))all.push(m);return all;}}
  const n=list.length,out=[],tr=new T.CylinderGeometry(.02,.14,1,5);tr.translate(0,.5,0);
  const Tr=new T.InstancedMesh(tr,new T.MeshStandardMaterial({color:0x2a2018,roughness:.96}),n),bl=new T.PlaneGeometry(2,2);bl.rotateX(-Math.PI/2);
  const Bl=new T.InstancedMesh(bl,new T.MeshBasicMaterial({map:blobTex(),color:0x000000,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),n);
  const m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),up=new T.Vector3(0,1,0),ax=new T.Vector3(1,0,0),q2=new T.Quaternion(),c=new T.Color(),V=3,by=[[],[],[]];
  list.forEach((t,i)=>by[t[4]%V].push(i));
  const F=by.map((ids,v)=>ids.length?new T.InstancedMesh(pineGeo(v),foliageMat(),ids.length):null);
  by.forEach((ids,v)=>ids.forEach((i,k)=>{const[x,y,h0,g,seed]=list[i],r=rng(seed),h=h0*1.15,w=h*(.7+r()*.24);q.setFromAxisAngle(up,r()*6.283).multiply(q2.setFromAxisAngle(ax,(r()-.5)*.09));
    s.set(w,h,w);p.set(x,g-.5,y);m.compose(p,q,s);F[v].setMatrixAt(k,m);const d=.62+r()*.3;c.setRGB(d*(.9+r()*.16),d*(.98+r()*.1),d*(.82+r()*.14));F[v].setColorAt(k,c);
    s.set(h*.16,h*.92,h*.16);m.compose(p,q,s);Tr.setMatrixAt(i,m);
    q2.identity();s.set(w*.42,1,w*.42);p.set(x+w*.05,g+.02,y+w*.03);m.compose(p,q2,s);Bl.setMatrixAt(i,m);}));
  for(const M of F)if(M){M.castShadow=false;M.receiveShadow=true;M.instanceMatrix.needsUpdate=true;if(M.instanceColor)M.instanceColor.needsUpdate=true;out.push(M);}
  Tr.receiveShadow=true;Tr.instanceMatrix.needsUpdate=true;Bl.instanceMatrix.needsUpdate=true;Bl.renderOrder=-2;out.push(Tr,Bl);
  {let cx=0,cy=0,cz=0,rr=0;for(const t of list){cx+=t[0];cy+=t[3]+t[2]*.6;cz+=t[1];}cx/=n;cy/=n;cz/=n;for(const t of list)rr=Math.max(rr,Math.hypot(t[0]-cx,t[3]-cy,t[1]-cz)+t[2]*1.5);
   for(const M of out){M.geometry=M.geometry.clone();M.geometry.boundingSphere=new T.Sphere(new T.Vector3(cx,cy,cz),rr);M.frustumCulled=true;}}
  return out;
}
// grass tufts and ferns: [x, z, size, kind (0 a tuft, 1 a fern), seed], upright cards crossed, each kind one instanced mesh
const TUFT_G={};
function tuftGeo(kind){
  if(TUFT_G[kind])return TUFT_G[kind];
  const P=[],N=[],C=[],U=[],I=[],u0=kind?.5:0,nq=kind?3:2;
  for(let j=0;j<nq;j++){const a=j/nq*Math.PI+.3,ca=Math.cos(a),sa=Math.sin(a),lean=kind?.55:.12,k=P.length/3;
    // (a fern's cards lean outward, both ways from the middle; a tuft's stand nearly straight)
    for(const[e,y,v]of[[-1,0,0],[1,0,0],[1,1,.5],[-1,1,.5]]){const off=y*lean*(j%2?1:-1);P.push(ca*e*.5-sa*off,y,sa*e*.5+ca*off);N.push(-sa*.3*(j%2?1:-1),.95,ca*.3*(j%2?1:-1));const c=y?1:.55;C.push(c,c,c);U.push(u0+(e>0?.5:0),v);}
    I.push(k,k+1,k+2,k,k+2,k+3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);
  return TUFT_G[kind]=g;
}
function tuftMesh(list){
  const out=[],m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),up=new T.Vector3(0,1,0),c=new T.Color();
  for(const kind of[0,1]){const L=list.filter(t=>t[3]===kind);if(!L.length)continue;const M=new T.InstancedMesh(tuftGeo(kind),foliageMat(),L.length);
    L.forEach(([x,z,sz,k,seed],i)=>{const r=rng(seed);q.setFromAxisAngle(up,r()*6.283);s.set(sz*(kind?1.5:1.1),sz*(kind?.62:1),sz*(kind?1.5:1.1));p.set(x,-.15,z);m.compose(p,q,s);M.setMatrixAt(i,m);
      const d=.6+r()*.34;c.setRGB(d*(.92+r()*.2),d,d*(.78+r()*.16));M.setColorAt(i,c);});
    M.castShadow=false;M.receiveShadow=true;M.instanceMatrix.needsUpdate=true;if(M.instanceColor)M.instanceColor.needsUpdate=true;out.push(M);}
  return out;
}
// tufts and ferns on a map's own ground, wherever its paint is green (post.js's surfaces lay grass there) and nothing stands:
// can the ground's canvas, b its bounds, S its pixels a unit; per: the ground a tuft has to itself, in square units
function scrubTufts(sc,can,b,S,seed,list,per=420){
  let small,px;try{const k=.25;small=document.createElement('canvas');small.width=Math.max(1,can.width*k|0);small.height=Math.max(1,can.height*k|0);const g=small.getContext('2d');g.drawImage(can,0,0,small.width,small.height);px=g.getImageData(0,0,small.width,small.height).data;}catch(e){return null;}
  const r=rng(seed),W=b.x1-b.x0,Hh=b.y1-b.y0,n=Math.round(W*Hh/per),out=[],lin=v=>Math.pow(v/255,2.2);
  const green=(x,z)=>{const i=(Math.min(small.height-1,Math.max(0,(z-b.y0)/Hh*small.height|0))*small.width+Math.min(small.width-1,Math.max(0,(x-b.x0)/W*small.width|0)))*4,R=lin(px[i]),G=lin(px[i+1]),B=lin(px[i+2]),pl=R+G+B+1e-5;
    return(G-.5*(R+B))/pl>.07&&(R-B)/pl<.1;};
  for(let k=0;k<n;k++){const x=b.x0+r()*W,z=b.y0+r()*Hh;if(!green(x,z)||!green(x+5,z)||!green(x-5,z)||!green(x,z+5)||!green(x,z-5))continue;
    if(list.some(o=>x>o.x-3&&x<o.x+o.w+3&&z>o.y-3&&z<o.y+o.h+3))continue;
    if(vn2(x/70,z/70,seed%11)<.3)continue;                                                       // (in patches, bare ground between)
    const fern=r()<.12;out.push([x,z,fern?6+r()*4:3+r()*3.5,fern?1:0,(r()*1e5)|0]);}
  const grp=new T.Group();for(const m of tuftMesh(out))grp.add(m);sc.add(grp);grp.userData.n=out.length;return grp;
}

/* ---------- the coasts (since v115) ---------- */
const SEA_W=[[1300,-1720],[1250,-1660],[1180,-1590],[1060,-1545],[900,-1520],[720,-1530],[540,-1565],[340,-1600],[60,-1640],[-300,-1700],[-800,-1760],[-1500,-1800],[-2600,-1830]];   // north of the Headquarters' fortress, from the lake's head (road.js's LAKE_W ends there) away west: the land south of it
const SEA_E=[[1640,-1700],[1662,-1790],[1700,-1880],[1780,-1950],[1900,-2000],[2080,-2030],[2330,-2000],[2600,-2060],[2950,-2130],[3300,-2090],[3700,-2150]];   // where the hill comes down to the sea, west to east (the summit, Level 4's, is well south of it)
function seaCoastY(x){const P=SEA_E;if(x<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(x<=P[i][0]){const a=P[i-1],b=P[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);}return P[P.length-1][1];}
function seaFall(x,y,h){const yc=seaCoastY(x);if(y>yc+230)return h;const f=WATER_Y-26;return f+(h-f)*sstep(yc-30,yc+230,y);}   // (the ground falling away under the water past the coast)
const HILL_GROUND={x1:2700,y0:-2428};   // the hill's ground out to the coast and on east (since v115; it stopped at x 2200 and y -1900)

/* ---------- the hill ---------- */
const HILL_SADDLE=[[10,49],[30,50],[50,53],[88,62],[140,74],[200,86]];   // the ground over the tunnel's mouth: (depth into the hill from its face, height); under CENTI_PATH, over the tunnel's roof (40)
function saddleH(d){const S=HILL_SADDLE;if(d<=S[0][0])return S[0][1];for(let i=1;i<S.length;i++)if(d<=S[i][0]){const a=S[i-1],b=S[i];return a[1]+(b[1]-a[1])*(d-a[0])/(b[0]-a[0]);}return S[S.length-1][1];}
const HILL_MID=()=>(PORTAL.y0+PORTAL.y1)/2;
function hillH(x,y){
  const dy=Math.abs(y-HILL_MID()),d=x-HILL_X+(vn2(y/38,3.1,5)-.5)*12;   // (d: how far into the hill; a ragged shore)
  const foot=WATER_Y-8,bank=foot+(16-foot)*sstep(-14,24,d),rise=d<24?bank:16+200*(1-Math.exp(-(d-24)/260));
  const n=(fbm2(x/110,y/110,1)-.5)*2,amp=3+20*sstep(20,220,d),swell=30*Math.sin(y/240+1.3)*sstep(90,320,d),top=330*Math.exp(-((x-2060)**2+(y+1460)**2)/135200),h0=rise+n*amp+swell+top;   // (top: the summit, Level 4's, where the zip line comes from: level4.js's l4Cable)
  const w=sstep(152,98,dy)*(d<10?1:sstep(250,180,d));if(w<=0)return seaFall(x,y,h0);   // the saddle over the mouth and the embankments beside the headwall
  const hp=d>=10?saddleH(d):foot+(saddleH(10)-foot)*sstep(-42,10,d);
  return seaFall(x,y,h0+(hp-h0)*w);
}
const HILL_HOLE=(x,y)=>x-HILL_X<10&&Math.abs(y-HILL_MID())<99;   // (in front of the headwall: the road, the bridge's end, the water beside it)
function hillMesh(grp){
  const xs=[],ys=[],X0=HILL_X-60,X1=HILL_GROUND.x1,Y0=HILL_GROUND.y0,Y1=1250;
  for(let x=X0;x<=X1;x+=x<2190?12:24)xs.push(x);for(let y=Y0;y<=Y1;y+=y<-1910?24:12)ys.push(y);   // (12 apart where it's seen close, as before, 24 out east and north to the coast: one grid, so no seam; a finer separate patch by the mouth once showed one)
  const nx=xs.length,ny=ys.length,P=new Float32Array(nx*ny*3),UV=new Float32Array(nx*ny*2),I=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=xs[i],y=ys[j];P[k*3]=x;P[k*3+1]=hillH(x,y);P[k*3+2]=y;UV[k*2]=(x-X0)/(X1-X0);UV[k*2+1]=(y-Y0)/(Y1-Y0);}
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){if(HILL_HOLE((xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2))continue;const a=j*nx+i,b=a+1,c=a+nx,d=c+1;I.push(a,c,b,b,c,d);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(UV,2));g.setIndex(I);g.computeVertexNormals();
  const N=g.attributes.normal,C=new Float32Array(nx*ny*3),col=new T.Color(),grass=new T.Color(.064,.084,.042),earth=new T.Color(.105,.084,.06),rock=new T.Color(.16,.153,.142),wet=new T.Color(.05,.05,.047),Lx=-.39,Ly=.8,Lz=-.52;   // (L: toward the moon, scene.js's: its light baked in a little so the slopes read at night)
  for(let k=0;k<nx*ny;k++){const x=P[k*3],h=P[k*3+1],y=P[k*3+2],slope=1-N.getY(k),n=vn2(x/9,y/9,4)*.6+vn2(x/31,y/31,6)*.4;
    col.copy(earth).lerp(grass,sstep(.24,.1,slope)*sstep(WATER_Y+6,WATER_Y+20,h)*(.6+.5*n)).lerp(rock,sstep(.2,.46,slope)*(.7+.4*n));
    if(h<WATER_Y+5)col.lerp(wet,sstep(WATER_Y+5,WATER_Y-2,h));col.multiplyScalar((.8+.4*n)*(.42+.8*Math.max(0,N.getX(k)*Lx+N.getY(k)*Ly+N.getZ(k)*Lz)));C[k*3]=col.r;C[k*3+1]=col.g;C[k*3+2]=col.b;}
  g.setAttribute('color',new T.BufferAttribute(C,3));
  const grain=canvasTex(128,128,(x,w,h)=>{const q=rng(77);x.fillStyle='#d8d8d8';x.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const v=150+q()*105|0;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(q()*w,q()*h,1+q()*2,1+q()*1.4);}});   // (fine grain over the colours: grass and grit up close)
  grain.repeat.set((X1-X0)/36,(Y1-Y0)/36);
  const mat=wetGround(new T.MeshStandardMaterial({map:grain,vertexColors:true,roughness:.93,metalness:.04}),X1-X0,Y1-Y0,30,.5),mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;grp.add(mesh);
  // pines on it, back from the water and off the saddle where the things come over
  const r=rng(2468),T2=[];
  for(let k=0;k<900&&T2.length<190;k++){const x=HILL_X+50+r()*520,y=-1800+r()*2950,d=x-HILL_X;if(Math.abs(y-HILL_MID())<92&&d<230)continue;if(vn2(x/140,y/140,8)<.42)continue;   // (in clumps)
    const h=hillH(x,y),e=8;if(Math.abs(hillH(x+e,y)-h)>e*.9||Math.abs(hillH(x,y+e)-h)>e*.9)continue;T2.push([x,y,20+r()*18,h,(r()*1e5)|0]);}
  {const r2=rng(8642);for(let k=0;k<2400&&T2.length<340;k++){const x=HILL_X+50+r2()*960,y=-2300+r2()*3450;if(x<HILL_X+570&&y>-1800)continue;if(vn2(x/140,y/140,8)<.42)continue;   // (and out east and north to the coast since v115)
    const h=hillH(x,y),e=8;if(h<WATER_Y+14)continue;if(Math.abs(hillH(x+e,y)-h)>e*.9||Math.abs(hillH(x,y+e)-h)>e*.9)continue;T2.push([x,y,20+r2()*18,h,(r2()*1e5)|0]);}}
  for(const m of pineMesh(T2))grp.add(m);
  // stones half sunk in it along the shore and here and there up the slope
  const S=[],sd=()=>(r()*1e5)|0;
  for(let y=-1760;y<1150;y+=40+r()*50){if(Math.abs(y-HILL_MID())<160)continue;const x=HILL_X-2+r()*14,s=3+r()*6;S.push([x,y,s*1.4,s*.7,s,r()*6,sd(),hillH(x,y)]);}
  for(let k=0;k<70;k++){const x=HILL_X+40+r()*400,y=-1700+r()*2800;if(Math.abs(y-HILL_MID())<100&&x-HILL_X<220)continue;const s=4+r()*10;S.push([x,y,s*1.2,s*.7,s,r()*6,sd(),hillH(x,y)-s*.2]);}
  for(let k=0,n=0;k<600&&n<18;k++){const x=HILL_X+24+r()*360,y=-1700+r()*2800;if(Math.abs(y-HILL_MID())<110&&x-HILL_X<230)continue;const h=hillH(x,y),e=10,sl=Math.hypot(hillH(x+e,y)-h,hillH(x,y+e)-h)/e;if(sl<.55)continue;const s=10+r()*12;S.push([x,y,s*1.3,s*.7,s,r()*6,sd(),h-s*.38]);n++;}   // (bigger outcrops where it's steep, sunk well in: since v114, from the low camera on the walk across, standing proud they looked like grey saucers stuck on the slope)
  for(const[x,y,s]of[[HILL_X+20,PORTAL.wall.y0-14,9],[HILL_X+14,PORTAL.wall.y1+14,8],[HILL_X+40,PORTAL.wall.y0-30,7],[HILL_X+36,PORTAL.wall.y1+28,7]])S.push([x,y,s*1.3,s*.8,s,r()*6,sd(),hillH(x,y)+2]);   // (where the embankments meet the headwall)
  grp.add(stoneMesh(S,1));
}

/* ---------- the shores' banks ---------- */
// a bank along a line, the land on its left: a profile of [how far onto the land, height] laid along it, rough along its length,
// rock where it's steep and grass on top (the lake's west shore between the moat and the water, the far shores)
function bankMesh(grp,line,prof,seed,step=10){
  const pts=[];for(let k=0;k<line.length-1;k++){const a=line[k],b=line[k+1],L=hyp(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/step));for(let i=0;i<n;i++)pts.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);}pts.push(line[line.length-1]);
  const P=[],I=[],m=prof.length,amp=prof.map(([o,h])=>h>WATER_Y?Math.min(9,Math.max(2,(h-WATER_Y)*.25)):1);
  pts.forEach((p,k)=>{const q=pts[Math.min(pts.length-1,k+1)],o=pts[Math.max(0,k-1)],dx=q[0]-o[0],dy=q[1]-o[1],l=hyp(dx,dy)||1,lx=dy/l,ly=-dx/l;   // (left of the line: the land)
    prof.forEach(([off,h],j)=>{const n=fbm2(p[0]/60+j*.31,p[1]/60,seed),w=(vn2(k*.37,j*.9,seed+2)-.5)*6;P.push(p[0]+lx*(off+w),h+(n-.5)*2*amp[j],p[1]+ly*(off+w));});});
  for(let k=0;k<pts.length-1;k++)for(let j=0;j<m-1;j++){const a=k*m+j,b=a+1,c=a+m,d=c+1;I.push(a,b,c,b,d,c);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  const N=g.attributes.normal,C=[],col=new T.Color(),grass=new T.Color(.064,.084,.042),earth=new T.Color(.105,.084,.06),rock=new T.Color(.15,.144,.134),wet=new T.Color(.05,.05,.047);
  for(let k=0;k<P.length/3;k++){const x=P[k*3],h=P[k*3+1],y=P[k*3+2],ny=Math.abs(N.getY(k)),slope=1-ny,n=vn2(x/9,y/9,4)*.6+vn2(x/31,y/31,6)*.4;
    col.copy(earth).lerp(grass,sstep(.26,.1,slope)*sstep(WATER_Y+6,WATER_Y+18,h)).lerp(rock,sstep(.2,.45,slope)*(.7+.4*n));if(h<WATER_Y+4)col.lerp(wet,sstep(WATER_Y+4,WATER_Y-2,h));
    col.multiplyScalar((.8+.4*n)*(.5+.7*Math.max(0,Math.abs(N.getX(k))*.3+ny*.8)));C.push(col.r,col.g,col.b);}
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:.03,side:T.DoubleSide}));mesh.castShadow=mesh.receiveShadow=true;grp.add(mesh);
  return pts;
}
function shoreBanks(grp){
  const r=rng(1357),S=[],sd=()=>(r()*1e5)|0;
  // the lake's west shore, from the gate's corner round the moat to the far north: low, grass on top, rock at the water
  const west=bankMesh(grp,[[ABUT.x1,ABUT.y0],...LAKE_W,...SEA_W.slice(1)],[[-18,WATER_Y-8],[-5,WATER_Y+.5],[3,6],[12,11],[30,9],[52,4],[70,0]],21);   // (on round the coast north of the fortress since v115)
  west.forEach((p,k)=>{if(k%2||r()<.3)return;const s=4+r()*7;S.push([p[0]-4-r()*6,p[1]+(r()-.5)*6,s*1.3,s*.7,s,r()*6,sd(),WATER_Y+s*.3]);});   // stones at its water's edge
  // the far shore south across the bay's foot, behind the dockyard (the one north across the lake's head went with v115: the sea)
  bankMesh(grp,[[1664,900],[1000,900]],[[-20,WATER_Y-8],[-6,WATER_Y+1],[8,10],[40,26],[100,36]],25,20);
  grp.add(stoneMesh(S,1));
}

/* ---------- the lighthouse's island, far out in the sea ---------- */
// its east end, the lighthouse on it (road.js's LIGHTHOUSE, 55 in from the shore), about 330 m north of the bridge in the gap
// between the Headquarters and the hill; the rest of it runs away west behind the Headquarters (the drafts' option A: about 200 m
// of it shows). h: the ground at the lighthouse
const ISLE={x:405,y:-3740,rx:1000,ry:250,hills:230,seed:71,get h(){return isleH(LIGHTHOUSE.x,LIGHTHOUSE.y);}};
function isleShore(a){const c=ISLE;return 1+.2*(vn2(Math.cos(a)*1.8+11,Math.sin(a)*1.8+11,c.seed)-.5)*2+.07*Math.sin(3*a+.7)+.04*Math.sin(7*a+2);}   // (how far out the shore is that way, against the ellipse)
function isleH(x,y){const c=ISLE,dx=(x-c.x)/c.rx,dy=(y-c.y)/c.ry,e=Math.hypot(dx,dy)/isleShore(Math.atan2(dy,dx)),d=e<1e-3?2000:Math.min(2000,Math.hypot(x-c.x,y-c.y)*(1/e-1));   // (d: how far in from the shore along the line to its middle)
  return WATER_Y-24+54*sstep(-8,14,d)+c.hills*sstep(16,c.ry*1.1,d)*(.35+.8*fbm2(x/340+c.seed,y/340,c.seed))+(fbm2(x/50,y/50,c.seed+5)-.5)*8*sstep(0,60,d);}   // (a low cliff at the water, 3 m, the bottom shelving away under it; hills over it)
function isleMesh(grp){
  const c=ISLE,X0=c.x-c.rx*1.32,X1=c.x+c.rx*1.32,Y0=c.y-c.ry*1.32,Y1=c.y+c.ry*1.32,st=20,xs=[],ys=[];
  for(let x=X0;x<=X1;x+=st)xs.push(x);for(let y=Y0;y<=Y1;y+=st)ys.push(y);
  const nx=xs.length,ny=ys.length,P=new Float32Array(nx*ny*3),I=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i;P[k*3]=xs[i];P[k*3+1]=isleH(xs[i],ys[j]);P[k*3+2]=ys[j];}
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,q=a+nx,d=q+1;if(Math.max(P[a*3+1],P[b*3+1],P[q*3+1],P[d*3+1])<WATER_Y-10)continue;I.push(a,q,b,b,q,d);}   // (nothing far under the water)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  const N=g.attributes.normal,C=new Float32Array(nx*ny*3),col=new T.Color(),grass=new T.Color(.064,.084,.042),earth=new T.Color(.105,.084,.06),rock=new T.Color(.16,.153,.142),wet=new T.Color(.05,.05,.047),Lx=-.39,Ly=.8,Lz=-.52;   // (hillMesh's colours, the moon's light baked in a little)
  for(let k=0;k<nx*ny;k++){const x=P[k*3],h=P[k*3+1],y=P[k*3+2],slope=1-N.getY(k),q=vn2(x/9,y/9,4)*.6+vn2(x/31,y/31,6)*.4;
    col.copy(earth).lerp(grass,sstep(.24,.1,slope)*sstep(WATER_Y+6,WATER_Y+20,h)*(.6+.5*q)).lerp(rock,sstep(.2,.46,slope)*(.7+.4*q));
    if(h<WATER_Y+5)col.lerp(wet,sstep(WATER_Y+5,WATER_Y-2,h));col.multiplyScalar((.8+.4*q)*(.42+.8*Math.max(0,N.getX(k)*Lx+N.getY(k)*Ly+N.getZ(k)*Lz)));C[k*3]=col.r;C[k*3+1]=col.g;C[k*3+2]=col.b;}
  g.setAttribute('color',new T.BufferAttribute(C,3));
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:.02}));mesh.receiveShadow=true;grp.add(mesh);
  // pines in clumps over it: a ragged treeline against the sky
  const r=rng(c.seed*7),T2=[];
  for(let k=0;k<5000&&T2.length<320;k++){const x=X0+r()*(X1-X0),y=Y0+r()*(Y1-Y0),h=isleH(x,y);if(h<WATER_Y+40)continue;if(vn2(x/180,y/180,c.seed+9)<.38)continue;if(Math.hypot(x-LIGHTHOUSE.x,y-LIGHTHOUSE.y)<90)continue;T2.push([x,y,34+r()*30,h,(r()*1e5)|0]);}
  for(const m of pineMesh(T2)){m.castShadow=false;grp.add(m);}   // (too far out for the moon's shadows)
  // the keeper's cottage by the lighthouse, a window lit (seen from the bridge as a speck of warm light)
  const L=LIGHTHOUSE,cx=L.x-70,cz=L.y-20,ch=isleH(cx,cz),wall=new T.MeshStandardMaterial({color:0xaaa497,roughness:.86}),roof=new T.MeshStandardMaterial({color:0x2c3135,roughness:.68,metalness:.1});
  const hs=new T.Mesh(new T.BoxGeometry(52,22,32),wall);hs.position.set(cx,ch+11,cz);grp.add(hs);
  const rf=new T.Mesh(new T.ConeGeometry(34,16,4),roof);rf.rotation.y=Math.PI/4;rf.scale.set(1,1,.66);rf.position.set(cx,ch+30,cz);grp.add(rf);
  for(const dx of[-12,10]){const w=new T.Mesh(new T.PlaneGeometry(7,6),new T.MeshBasicMaterial({color:dx<0?0xffc878:0x4a3a22,toneMapped:false,fog:false}));w.position.set(cx+dx,ch+12,cz+16.2);grp.add(w);}
}

/* ---------- the edge of a map (since v127, the look pass): beyond its fence a dark grass verge and a pine wood with a few stones,
   so a level sits somewhere and doesn't end at a line. Drawn only: nobody walks there. b: the map's bounds {x0,y0,x1,y1};
   sides: which of 'n','w','e','s' get the wood (not the side the camera looks from by default, the south: trees there would
   stand between the camera and the squad); strips: lay the verge's ground too (the big map has its own, scene.js);
   ends: where a side stops short (a shore), {w:[y0,y1], e:[y0,y1], n:[x0,x1]}. ---------- */
function edgeWood(sc,b,sides,seed,o={}){
  const D=o.depth||330,r=rng(seed),P=[],S=[],G=[],grp=new T.Group(),gm=typeof vergeMat==='function'?vergeMat():new T.MeshStandardMaterial({color:0x0e1812,roughness:1});   // (the verge: grass by the world's own units, in step with the map's ground: post.js)
  const rect=(x0,z0,x1,z1,back)=>{   // back(x,z): how far beyond the map's edge a point is
    if(o.strips!==false){const m=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),gm);m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,-.28,(z0+z1)/2);m.receiveShadow=true;grp.add(m);}
    {const nt=Math.round((x1-x0)*(z1-z0)/380);for(let k=0;k<nt;k++){const x=x0+r()*(x1-x0),z=z0+r()*(z1-z0),d=back(x,z);if(d<3||d>170||r()<d/190||(o.skip&&o.skip(x,z)))continue;   // (undergrowth, thick at the fence and thinning into the wood)
      if(vn2(x/60,z/60,seed%7)<.28)continue;const fern=r()<.22;G.push([x,z,fern?8+r()*7:4.5+r()*5,fern?1:0,(r()*1e5)|0]);}}
    const n=Math.round((x1-x0)*(z1-z0)/(o.per||2000));
    for(let k=0;k<n;k++){const x=x0+r()*(x1-x0),z=z0+r()*(z1-z0),d=back(x,z);if(d<(o.clear||22)||(o.skip&&o.skip(x,z)))continue;
      if(vn2(x/120,z/120,seed%13)<.34&&d>60)continue;                                           // in clumps, with glades
      if(r()<.06)S.push([x,z,5+r()*8,3+r()*4,5+r()*8,r()*6,(r()*1e5)|0,-1]);
      else P.push([x,z,(38+r()*46)*Math.min(1,.55+d/140),0,(r()*1e5)|0]);}};                    // (shorter at the wood's edge)
  const E=D,w0=o.ends&&o.ends.w||[b.y0,b.y1],e0=o.ends&&o.ends.e||[b.y0,b.y1],n0=o.ends&&o.ends.n||[b.x0-E,b.x1+E];
  if(sides.includes('n'))rect(n0[0],b.y0-E,n0[1],b.y0,(x,z)=>b.y0-z);
  if(sides.includes('w'))rect(b.x0-E,w0[0],b.x0,w0[1],(x,z)=>b.x0-x);
  if(sides.includes('e'))rect(b.x1,e0[0],b.x1+E,e0[1],(x,z)=>x-b.x1);
  if(sides.includes('s'))rect(b.x0-E,b.y1,b.x1+E,b.y1+E,(x,z)=>z-b.y1);
  if(P.length)for(const m of pineMesh(P,o.lots)){m.castShadow=false;grp.add(m);}
  if(G.length)for(const m of tuftMesh(G))grp.add(m);
  if(S.length&&typeof stoneMesh==='function'){const m=stoneMesh(S,1);if(m)grp.add(m);}
  sc.add(grp);return grp;
}
