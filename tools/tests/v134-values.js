// v134, the AAA pass (Bryan: "Make the current game look like a AAA game, or as best you could"): values and surfaces.
// node tools/tests/v134-values.js [port]
//  A  values: a wooden crate's sides are a muted brown about sRGB 85-110, the sandbags a tan about 95-115, the beach's sand no
//     more than about twice the scrub beside it (it glowed, three times as bright), the walls' cladding not near black
//  B  answers to the light: painted steel wet (roughness .3-.5), the containers' paint as wet as this night's moon allows (.5-.62:
//     smoother, their ribs caught it in white stripes), concrete .6-.8, wood and canvas .8 or more
//  C  the painters still paint what the shader reads as grass, asphalt, concrete and sand, all over each surface, not only at
//     one spot (the wet and dry patches, the strips and the stains must not turn a yard into another surface)
//  D  wet: puddles on the paving, five to fifteen in a hundred of it, smoother in the middle (as smooth as the moon allows: post.js's
//     PAVE.Q) and feathered at the edge, and none on grass; the ground darker where it's wet (wetGround) and the grain gone where
//     it's smooth; the paint on the lines chipped and broken, not solid
//  E  the water: foam only near the shore, nothing bright far out, no bright line at the waterline
//  G  what the judges' pictures failed on, in the picture as drawn (people and overlay off): an upright wall face at least half as
//     bright as the floor in front of it, not near black and not glowing, and brighter on the side a lamp is on; the scene's depth
//     24 bits deep and a road barrier's cap striped yellow and black from far and near (at 16 bits the stripes fought the cap
//     under them: two batch classes on one plane); the runway road's edge line worn and never cut
//  F  no errors
const {chromium}=require('playwright');const path=require('path');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9764,ROOT=process.env.REPO||path.resolve(__dirname,'../..');
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1`,{w:390,h:760});const ev=(f,a)=>page.evaluate(f,a);
const stub=()=>ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);
  const s2l=v=>Math.pow(v/255,2.2),l2s=v=>255*Math.pow(Math.max(0,v),1/2.2);
  // G's: everyone off the stage, the camera somewhere, and the picture as drawn sampled at a world point (sRGB, a 5x5 mean) or null off screen
  window.__off=()=>{for(const e of enemies){e.gone=true;if(e.m&&e.m.g)e.m.g.visible=false;if(e.cone)e.cone.visible=false;}for(const p of players){p.x=-900;p.y=-900;if(p.m&&p.m.g)p.m.g.visible=false;}sel=[];cardGroup=[];};
  window.__camAt=(x,z,zm,yw)=>{camPan=null;camT={x,z};zoom=zm;yaw=yw||0;tilt=0;clampCam();updateCamera();};
  window.__pix=async()=>{render(1/30,50);render(1/30,50);const im=new Image();await new Promise(q=>{im.onload=q;im.src=renderer.domElement.toDataURL();});const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const v=new THREE.Vector3();
    return(x,y,z)=>{v.set(x,y,z).project(camera);if(v.z>1||Math.abs(v.x)>.92||Math.abs(v.y)>.9)return null;const d=g.getImageData(Math.round((v.x+1)/2*im.width)-2,Math.round((1-v.y)/2*im.height)-2,5,5).data;let r=0,gg=0,bl=0;for(let i=0;i<d.length;i+=4){r+=d[i];gg+=d[i+1];bl+=d[i+2];}return[r/25,gg/25,bl/25];};};
  // a face of a wall or a container against the floor 2.5 m in front of it: s 1 its south face (seen from the south), -1 its north (from the north)
  window.__face=async(o,s)=>{const H=objHeight(o),x=o.x+o.w/2,fy=s>0?o.y+o.h:o.y;__camAt(x,fy+s*25,3,s>0?0:Math.PI);const at=await __pix(),f=at(x,H*.35,fy+s*.6),fl=at(x,0,fy+s*25);return f&&fl?{face:+__lum(...f).toFixed(1),floor:+__lum(...fl).toFixed(1),k:+(__lum(...f)/__lum(...fl)).toFixed(2)}:null;};
  window.__lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;   // (on sRGB values: a picture's brightness the way the critique measured it)
  // the surface the ground's shader lays for a painted colour (post.js's wetGround, the same rule)
  window.__cls=(r,g,bl)=>{r=s2l(r);g=s2l(g);bl=s2l(bl);const ss=(a,c,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(c-a)));return t*t*(3-2*t);},pl=r+g+bl+1e-5,sand=ss(.1,.2,(r-bl)/pl),veg=ss(.04,.085,(g-.5*(r+bl))/pl)*(1-sand),con=ss(.1,.17,pl)*(1-sand)*(1-veg),asp=Math.max(1-sand-veg-con,0);
    return[['grass',veg],['sand',sand],['concrete',con],['asphalt',asp]].sort((p,q)=>q[1]-p[1])[0][0];};
  // a colour picture's paint at a world spot, averaged over 6x6 pixels (sRGB)
  window.__at=(cv,S,x0,y0,x,y)=>{const d=cv.getContext('2d').getImageData(Math.round((x-x0)*S)-3,Math.round((y-y0)*S)-3,6,6).data;let r=0,g=0,bl=0;for(let i=0;i<d.length;i+=4){r+=s2l(d[i]);g+=s2l(d[i+1]);bl+=s2l(d[i+2]);}return[l2s(r/36),l2s(g/36),l2s(bl/36)];};
  // what share of a rectangle the shader reads as one surface: a grid of spots
  window.__share=(cv,S,x0,y0,R,want,step)=>{let n=0,k=0;for(let y=R[1]+6;y<R[1]+R[3]-6;y+=step||9)for(let x=R[0]+6;x<R[0]+R[2]-6;x+=step||9){n++;if(__cls(...__at(cv,S,x0,y0,x,y))===want)k++;}return+(k/n).toFixed(3);};
  // a roughness picture (1 px a unit): the share of a rectangle under water (a puddle's middle: within 4 of PAVE.Q.pud), the
  // smoothest pixel, and the biggest step from one pixel to the next where either is a puddle's very middle (a hard edge to it
  // shows as one; a tar crack running into the puddle's ramp is the crack's own edge, not the puddle's)
  window.__wet=(cv,x0,y0,R)=>{const d=cv.getContext('2d').getImageData(R[0]-x0,R[1]-y0,R[2],R[3]).data,lim=PAVE.Q.pud+4,mid=PAVE.Q.pud+1;let n=0,w=0,mn=255,step=0;
    for(let i=0;i<d.length;i+=4){n++;if(d[i+1]<lim)w++;mn=Math.min(mn,d[i+1]);const j=i+4;if(j<d.length&&((i/4+1)%R[2])&&(d[i+1]<=mid||d[j+1]<=mid))step=Math.max(step,Math.abs(d[i+1]-d[j+1]));}
    return{share:+(w/n).toFixed(3),min:mn,step};};});
const again=async led=>{await ev(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l||{}));location.reload();},led);await page.waitForTimeout(1500);await stub();};
await stub();
await page.waitForFunction(()=>typeof SURF!=='undefined'&&SURF.ready,null,{timeout:15000}).catch(()=>{});

/* ---------- A, B: the props' values and their answers to the light ---------- */
let r=await ev(()=>{
  const side=(m,want)=>{const P=m.geometry.attributes.position,N=m.geometry.attributes.normal,C=m.geometry.attributes.color;let s=[0,0,0],n=0;   // the sides, halfway up (no shade toward the ground), as sRGB
    for(let i=0;i<P.count;i++)if(Math.abs(N.getY(i))<.1&&P.getY(i)>5&&P.getY(i)<9&&(!want||want(i))){s[0]+=C.getX(i);s[1]+=C.getY(i);s[2]+=C.getZ(i);n++;}
    return s.map(v=>Math.round(255*Math.pow(v/n,1/2.2)));};
  let crate=null;for(let i=0;i<40&&!crate;i++){const o={x:100+i*3,y:200,w:20,h:20};if(propSeed(o)%4===0)continue;const B=propBatch();propCrate(B,o,0,0);const ms=B.flush(new T.Group());crate=side(ms.find(m=>m.material===propMat('m')));}
  const rr=rng(7),bags=[];for(let i=0;i<200;i++){const c=sandbagCol(new T.Color(),rr);bags.push(__lum(...[c.r,c.g,c.b].map(v=>255*Math.pow(v,1/2.2))));}
  const wall=new T.Color(WALL_COL.body);
  return{crate,crateL:+__lum(...crate).toFixed(1),sat:+((Math.max(...crate)-Math.min(...crate))/Math.max(...crate)).toFixed(2),bags:[+Math.min(...bags).toFixed(1),+(bags.reduce((a,v)=>a+v,0)/bags.length).toFixed(1),+Math.max(...bags).toFixed(1)],
    wall:+__lum(wall.r*255,wall.g*255,wall.b*255).toFixed(1),steel:propMat('s').roughness,conc:propMat('c').roughness,wood:propMat('m').roughness};});
ok(r.crateL>=85&&r.crateL<=110&&r.crate[0]>r.crate[2]&&r.sat<.42,'a wooden crate\'s sides: a muted brown about sRGB 85-110 (it was an orange about 130)',r);
ok(r.bags[1]>=95&&r.bags[1]<=115&&r.bags[0]>80&&r.bags[2]<125,'the sandbags: a tan about sRGB 95-115 (min, mean, max)',r.bags);
ok(r.wall>=70,'the walls\' cladding about sRGB 80, not near black (it was 62)',r.wall);
ok(r.steel>=.3&&r.steel<=.5&&r.conc>=.6&&r.conc<=.8&&r.wood>=.8,'painted steel wet (.3-.5), concrete .6-.8, wood and canvas .8 or more',{steel:r.steel,concrete:r.conc,wood:r.wood});

/* ---------- C, D: Level 1's paint and its wet ---------- */
await ev(()=>startLevel1());await page.waitForTimeout(300);
await ev(()=>{let n=0;while((heli||players.some(p=>p.path.length))&&n<1200){update(1/30);n++;}if(typeof tutStop==='function')tutStop();tut.on=false;});
r=await ev(()=>{const C=L1.canvas,S=L1S,X=L1B.x0,Y=L1B.y0,at=(x,y)=>__at(C,S,X,Y,x,y),beach=at(400,812),scrub=at(90,700);
  return{scrub:__cls(...scrub),beach:__cls(...beach),beachL:+__lum(...beach).toFixed(1),ratio:+(__lum(...beach)/__lum(...scrub)).toFixed(2),
    yard:__share(C,S,X,Y,[14,302,692,296],'asphalt'),pad:__share(C,S,X,Y,[40,130,650,162],'concrete'),grass:__share(C,S,X,Y,[0,620,720,140],'grass'),sand:__share(C,S,X,Y,[0,788,720,40],'sand'),
    wetY:__wet(L1.rtex.image,X,Y,[14,302,692,296]),wetP:__wet(L1.rtex.image,X,Y,[40,130,650,162]),wetS:__wet(L1.rtex.image,X,Y,[0,610,720,150])};});
ok(r.scrub==='grass'&&r.beach==='sand'&&r.beachL>=70&&r.beachL<=100&&r.ratio<=2,'Level 1: the beach is sand about sRGB 85, no more than twice the scrub\'s paint (it was 2.6 times)',r);
ok(r.yard>=.85&&r.pad>=.8&&r.grass>=.75&&r.sand>=.85,'Level 1: the yard reads as asphalt, the pad as concrete (v133: .84, its walls\' feet and the helipad\'s paint), the scrub as grass and the beach as sand all over (patches, strips, stains and mud included)',{yard:r.yard,pad:r.pad,grass:r.grass,sand:r.sand});
const pq=await ev(()=>PAVE.Q);
ok(r.wetY.share>=.02&&r.wetY.share<=.12&&r.wetP.share>=.02&&r.wetP.share<=.12&&r.wetY.min<=pq.pud&&r.wetY.step<=20&&r.wetP.step<=20&&pq.pud<pq.damp&&pq.damp<pq.wet&&pq.wet<pq.con&&pq.con<pq.dry,'Level 1: puddles on the paving (their middles, about a third of each, 2-12 in a hundred of it), the smoothest of it in the middle and feathered at the edge (a puddle, damp, wet, concrete, drier in that order)',{yard:r.wetY,pad:r.wetP,Q:pq});
ok(r.wetS.share===0,'Level 1: no puddle on the scrub',r.wetS);
// the line is two pixels wide on the canvas: each row's reading is the brighter of the two, so a chip on one side isn't a gap. Worn: under nine tenths of the line's own white. A gap: under half of it (the asphalt shows through)
r=await ev(()=>{const d=L1.canvas.getContext('2d').getImageData(Math.round((292-L1B.x0)*L1S),Math.round((320-L1B.y0)*L1S),2,Math.round(260*L1S)).data,L=[];for(let i=0;i<d.length;i+=8)L.push(Math.max(__lum(d[i],d[i+1],d[i+2]),__lum(d[i+4],d[i+5],d[i+6])));const mx=Math.max(...L);
  let run=0,gap=0;for(const v of L){if(v<mx*.5){run++;gap=Math.max(gap,run);}else run=0;}
  return{max:+mx.toFixed(0),worn:+(L.filter(v=>v<mx*.9).length/L.length).toFixed(3),gap,min:+Math.min(...L).toFixed(0)};});
ok(r.worn>=.06&&r.worn<=.5&&r.gap<=1&&r.max<200,'Level 1: the yard\'s white lane line worn along its length and never cut (the first round\'s chips broke it into dashes: the judge), and not full white',r);
// G, Level 1: the hut's south wall (the door lamp is on that side) and its north wall (nothing but the night)
r=await ev(async()=>{__off();const W=objs.filter(o=>o.kind==='wall'&&o.clad==='hut'),S=W.find(o=>o.y===240&&o.x===300),N=W.find(o=>o.y===160);return{south:await __face(S,1),north:await __face(N,-1)};});
ok(r.south&&r.north&&r.south.k>=.5&&r.north.k>=.5&&r.south.face>=40&&r.north.face>=30&&r.south.face<=190&&r.south.face>r.north.face*1.1,'Level 1: the hut\'s walls at least half their floor\'s brightness, not near black and not glowing, and the side the door lamp is on brighter than the side it isn\'t',r);
const wetSrc=await ev(()=>{const g=scene.children.find(o=>o.material&&o.material.roughnessMap===L1.rtex),sh={uniforms:{},vertexShader:'',fragmentShader:'#include <common>\n#include <map_fragment>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>'};g.material.onBeforeCompile(sh);const f=sh.fragmentShader;const m=/sfWet=\(1\.-smoothstep\(\.48,\.84,roughnessFactor\)\)/.test(f)&&f.match(/diffuseColor\.rgb\*=1\.-(\.\d+)\*sfWet/);return{ok:!!m&&/uSfK\.w\*smoothstep\(\.4,\.6,roughnessFactor\)/.test(f)&&f.indexOf('sfWet=(1.')<f.indexOf('roughnessFactor=clamp('),k:m?+m[1]:0};});
ok(wetSrc.ok&&wetSrc.k>=.3&&wetSrc.k<=.5,'the ground darker where it\'s wet: wetGround darkens the paint by how wet its roughness picture says it is, read before the grain\'s roughness goes on (a puddle\'s middle by 30 to 50 in a hundred; the first round read it after and darkened 11 to 19: wet read lighter than dry under a lamp), and the grain\'s roughness goes where it\'s smooth',wetSrc);

/* ---------- E: the water near Level 1's beach, from straight above ---------- */
r=await ev(()=>{const N=200,cam=new T.OrthographicCamera(-100,100,100,-100,1,2000);cam.position.set(360,400,912);cam.up.set(0,0,-1);cam.lookAt(360,0,912);cam.updateMatrixWorld();
  const rt=new T.WebGLRenderTarget(N,N);WATER_U.uT.value=37.3;renderer.setRenderTarget(rt);renderer.render(L1.scene,cam);const px=new Uint8Array(N*N*4);renderer.readRenderTargetPixels(rt,0,0,N,N,px);renderer.setRenderTarget(null);rt.dispose();
  // a row's world z: the picture's top row is z 812 and its bottom 1012 (read upside down: row 0 of the read is the bottom)
  const rows=[];for(let j=0;j<N;j++){const z=1012-(j+.5),Lr=[];for(let i=0;i<N;i++){const k=(j*N+i)*4;Lr.push(__lum(px[k],px[k+1],px[k+2]));}rows.push({z,max:Math.max(...Lr),mean:Lr.reduce((a,v)=>a+v,0)/N});}
  const band=rows.filter(q=>q.z>866&&q.z<882),far=rows.filter(q=>q.z>900),line=rows.filter(q=>q.z>=858&&q.z<=866),open=rows.filter(q=>q.z>940);
  const fmax=Math.max(...far.map(q=>q.max)),omean=open.reduce((a,q)=>a+q.mean,0)/open.length;
  return{bandMax:+Math.max(...band.map(q=>q.max)).toFixed(1),bandMean:+(band.reduce((a,q)=>a+q.mean,0)/band.length).toFixed(1),farMax:+fmax.toFixed(1),openMean:+omean.toFixed(1),lineMax:+Math.max(...line.map(q=>q.max)).toFixed(1)};});
ok(r.farMax<=Math.max(r.openMean*3,r.openMean+12),'the water: nothing bright far out, 3 m and more from the waterline (no white squiggles)',r);
ok(r.lineMax<=Math.max(r.bandMax,r.openMean+12)*1.05,'the water: no bright line traced along the waterline',r);

/* ---------- C, D: Level 2 ---------- */
await again({comms:true});await ev(()=>startLevel2());await page.waitForTimeout(300);await ev(()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}});
r=await ev(()=>{const C=L2.canvas,S=L2S,X=L2B.x0,Y=L2B.y0;return{pad:__share(C,S,X,Y,[260,400,280,80],'concrete'),grass:__share(C,S,X,Y,[40,560,120,180],'grass'),
  wet:__wet(L2.rtex.image,X,Y,[48,28,552,462]),scrub:__wet(L2.rtex.image,X,Y,[20,560,180,180])};});
ok(r.pad>=.85&&r.grass>=.75,'Level 2: the station\'s pad reads as concrete and the scrub as grass all over',r);
ok(r.wet.share>=.02&&r.wet.share<=.12&&r.wet.step<=20&&r.scrub.share===0,'Level 2: puddles on the station\'s pad, none on the scrub',r);

/* ---------- C, D: Level 3 ---------- */
await again({comms:true});await ev(()=>startLevel3());await page.waitForTimeout(300);await ev(()=>{let n=0;while(landing&&n<900){update(1/30);n++;}camPan=null;});
r=await ev(()=>{const share=+(__share(gcan,GS,0,TOP,[200,-200,500,240],'concrete',13)+__share(gcan,GS,0,TOP,[200,-200,500,240],'asphalt',13)).toFixed(3),road=__share(gcan,GS,0,TOP,[60,ROAD.y0,800,ROAD.y1-ROAD.y0],'asphalt',11);
  const cont=objs.filter(o=>o.kind==='container').flatMap(o=>o.meshes||[]),mats=new Set();for(const m of cont)m.traverse(x=>{if(x.material&&x.material.normalMap)mats.add(x.material);});const rs=[...mats].map(m=>m.roughness);
  return{share,road,yard:__wet(rcan,0,TOP,[200,-200,500,240]),roadW:__wet(rcan,0,TOP,[0,ROAD.y0,1000,ROAD.y1-ROAD.y0]),cont:{n:rs.length,min:Math.min(...rs),max:Math.max(...rs)}};});
ok(r.share>=.85&&r.road>=.8,'Level 3: the container yard reads as paving, concrete or asphalt (v133 .89, mostly asphalt), and the runway road as asphalt all over',r);
// (the step: 13 and 14 on v134's map; on the wider map of v140 the same painter's layout has a small pothole in the yard's box whose own
//  edge is 23. A puddle cut off by a road painted over it steps from its 126 to the road's 158 or more, 32 at the least: 28 tells them apart)
ok(r.yard.share>=.015&&r.yard.share<=.12&&r.roadW.share>=.02&&r.roadW.share<=.12&&r.yard.step<=28&&r.roadW.step<=28,'Level 3: puddles in the yard and along the road\'s kerbs, not cut off where a road is painted over them',{yard:r.yard,road:r.roadW});
ok(r.cont.n>=3&&r.cont.min>=.5&&r.cont.max<=.62,'Level 3: the containers\' paint wet, as far as the moon allows (.5-.62; .62 before)',r.cont);

/* ---------- G: Level 3 (their power on) ---------- */
r=await ev(async()=>{__off();const gl=renderer.getContext();let depth=0;if(POST.rt){renderer.setRenderTarget(POST.rt);depth=gl.getParameter(gl.DEPTH_BITS);renderer.setRenderTarget(null);}
  const o=objs.find(q=>q.kind==='barrier'),cx=o.x+o.w/2,cz=o.y+o.h/2,hz=o.w>=o.h,len=hz?o.w:o.h,bar={};
  for(const zm of[1,3.2]){__camAt(cx,cz,zm,0);const at=await __pix();let y=0,n=0,tr=0,was=null;for(let t=-len/2+.6;t<len/2-.6;t+=len/160){const v=at(hz?cx+t:cx,8.3,hz?cz:cz+t);if(!v)continue;n++;const yel=v[0]-v[2]>18;if(yel)y++;if(was!==null&&yel!==was)tr++;was=yel;}bar['z'+zm]={n,yellow:+(y/n).toFixed(2),turns:tr};}
  const F=[],free=(x,y)=>!objs.some(q=>q.kind!=='fence'&&q.kind!=='water'&&rectDist(x,y,q)<4)&&isFree(x,y);
  for(const q of objs){if(!['wall','container'].includes(q.kind)||q.w<36||objHeight(q)<14||!free(q.x+q.w/2,q.y+q.h+25))continue;if(F.length<8){const f=await __face(q,1);if(f)F.push(Object.assign({kind:q.kind,x:q.x,y:q.y},f));}}
  const ks=F.map(f=>f.k).sort((a,b)=>a-b);
  // the runway road's north edge line: the brightest row in the road's first 2 m, followed between the watchtower's sandbags (their shadow lies over it at x 83) and the bridge's road
  const g=gcan.getContext('2d'),col=g.getImageData(Math.round(200*GS),Math.round((ROAD.y0-TOP)*GS),1,Math.round(20*GS)).data;let row=0,best=0;for(let i=0;i<col.length;i+=4){const l=__lum(col[i],col[i+1],col[i+2]);if(l>best){best=l;row=i/4;}}
  const W=Math.round(230*GS),d=g.getImageData(Math.round(150*GS),Math.round((ROAD.y0-TOP)*GS)+row-1,W,3).data,L=[];for(let x=0;x<W;x++){let m=0;for(let k=0;k<3;k++){const i=(k*W+x)*4;m=Math.max(m,__lum(d[i],d[i+1],d[i+2]));}L.push(m);}
  const mx=Math.max(...L);let run=0,gap=0,gapAt=0;L.forEach((v,i)=>{if(v<mx*.5){run++;if(run>gap){gap=run;gapAt=Math.round(150+i/GS);}}else run=0;});
  return{tier:POST.tier,depth,bar,faces:F,med:ks[ks.length>>1],min:ks[0],line:{row:+(row/GS).toFixed(1),max:+mx.toFixed(0),worn:+(L.filter(v=>v<mx*.9).length/L.length).toFixed(3),gap,gapAt}};});
console.log('   G numbers',JSON.stringify(r));
ok(r.tier===1&&r.depth>=24,'the scene is drawn with 24 bits of depth at a phone\'s tier (16 let a barrier\'s stripes fight the cap under them)',{tier:r.tier,depth:r.depth});
ok(r.bar['z3.2'].yellow>=.5&&r.bar['z3.2'].yellow<=.85&&r.bar['z3.2'].turns>=4&&r.bar['z3.2'].turns<=16&&r.bar.z1.yellow>=.2&&r.bar.z1.turns>=2&&r.bar.z1.turns<=20,'Level 3: a road barrier\'s cap is striped, yellow and not, in a few clean runs close up and zoomed out (a depth fight with the cap under it shows as none, or as speckle: dozens of changes)',r.bar);
ok(r.faces.length>=5&&r.med>=.5&&r.min>=.3&&r.faces.every(f=>f.face>=22&&f.face<=190),'Level 3: walls\' and containers\' south faces about their floor\'s value (the middle one at least half of it, none under .3, none near black or glowing)',{n:r.faces.length,med:r.med,min:r.min});
ok(r.line.max>=90&&r.line.max<200&&r.line.worn<=.6&&r.line.gap<=3,'Level 3: the runway road\'s edge line never cut (no run of it under half its white: the brightest of its three rows, so a chip on one side isn\'t a gap) and not full white',r.line);

ok(errors.length===0,'no errors (every shader compiled)',errors.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');
}finally{await b.close();srv.close();}
})();
