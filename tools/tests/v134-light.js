// v134, the AAA pass, the light (Bryan, after v133: "Make the current game look like a AAA game, or as best you could."): the
// street lamps' light baked once a map into a grid the GPU works out (light.js): soft shadows behind walls and containers, the sky
// each spot sees (wall bases, inside corners and alleys darker), the way the light comes from; fires and a flickering lamp stay
// real pooled lights; the night's two lights turned down around the pools; Hollis Station's power cut baked as its own state.
// node tools/tests/v134-light.js [port]
//  A  a grid on each outdoor map (the big map at boot, Kilo Relay, Hollis Station, Depot 9), baked, with a pool of two lights;
//     the big map's dark state (Depot 9's) made at boot too; the road east opening makes the grid again with its lamps in it
//  B  a lamp lights its pool: in the grid, its foot against open ground far from any lamp; the pool's shape (half its light
//     4 to 6 m from the pole, next to none by 12 m); and in the picture itself
//  C  a wall shadows its far side, and the foot of a wall sees less sky than open ground; in the picture (the second round: whole
//     wall faces had gone near black) a block's side isn't black against the ground, it's no darker high up than at its foot,
//     and its side turned to a lamp is lit by it
//  D  Hollis Station's power cut darkens its grid, the battery lights over the doors come on, the lamps stutter first and then
//     stay dark, and nothing is baked from the cut on (both states the stutter shows were made when the map was built); a
//     lightning flash comes through whole; Depot 9's power cut switches its grid too, with nothing baked as it starts
//  E  the grid follows the map in play (useMap); the lab and the loadout screen have none, so they read nothing from it
//  F  the lab drawn the same with the grid as without it (?lg=0, the page as it was): a map without a grid is unchanged
//  G  every MeshStandardMaterial in each scene reads the grid (the water too, for the lamps' glint), through cloneMat and the
//     see-through fade
//  H  no errors (every shader compiled)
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
  // the grid's light (linear, r+g+b) and the sky (0..1) at a spot, read back from the state in use
  window.__lg=(x,z)=>{const G=scene.userData.lg;lgUse(scene);const st=G.cache.get([...G.cache.keys()].find(k=>G.cache.get(k).E.texture===LG_U.uLgE.value));
    const i=Math.floor((x-G.gx0)/G.res),j=Math.floor((z-G.gz0)/G.res),px=new Uint8Array(4);renderer.readRenderTargetPixels(st.E,i,j,1,1,px);
    return{e:+((px[0]*px[0]+px[1]*px[1]+px[2]*px[2])/65025*LG.emax).toFixed(4),r:px[0],b:px[2],sky:+(px[3]/255).toFixed(3)};};
  // open ground far from every lamp that's on (and from anything standing)
  window.__far=()=>{const G=scene.userData.lg,on=G.lamps.filter(L=>!L.off);for(let k=0;k<4000;k++){const x=G.gx0+150+Math.random()*(G.gw-300),y=G.gz0+150+Math.random()*(G.gh-300);
    if(on.some(L=>hyp(L.x-x,L.y-y)<200)||objs.some(o=>rectDist(x,y,o)<40))continue;return{x,y};}return null;};
  // does a material read the grid: its hook run on the standard shader's text
  window.__reads=m=>{const s={uniforms:{},vertexShader:THREE.ShaderLib.physical.vertexShader,fragmentShader:THREE.ShaderLib.physical.fragmentShader};try{m.onBeforeCompile(s,renderer);}catch(e){return'throws';}return s.fragmentShader.includes('uLgK')&&!!s.uniforms.uLgE;};
  window.__audit=()=>{const o={std:0,reads:0,water:0,bad:[]};scene.traverse(q=>{for(const m of[].concat(q.material||[])){if(!m.isMeshStandardMaterial)continue;if(m.userData&&m.userData.water)o.water++;o.std++;if(__reads(m)===true)o.reads++;else if(o.bad.length<6)o.bad.push((q.name||q.type)+':'+(m.customProgramCacheKey?m.customProgramCacheKey().slice(0,20):'?'));}});return o;};
  // the picture: one frame at the phone's tier straight from the canvas, a spot's luma (sRGB 0..255) over a 5 px square
  window.__shot=async()=>{const t=50;render(1/30,t);ox.setTransform(1,0,0,1,0,0);ox.clearRect(0,0,9999,9999);const url=renderer.domElement.toDataURL();const im=new Image();await new Promise(r=>{im.onload=r;im.src=url;});
    const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const r=renderer.domElement.getBoundingClientRect(),k=im.width/r.width,v=new THREE.Vector3();
    return(x,y,h)=>{v.set(x,h||0,y).project(camera);const px=(v.x+1)/2*im.width,py=(1-v.y)/2*im.height,d=g.getImageData(Math.round(px)-2,Math.round(py)-2,5,5).data;let s=0;for(let i=0;i<d.length;i+=4)s+=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];return s/25;};};});
const again=async led=>{await ev(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l||{}));location.reload();},led);await page.waitForTimeout(1500);await stub();};
await stub();

/* ---------- A, at boot: the big map ---------- */
let r=await ev(()=>({ok:LG.ok,gl2:renderer.capabilities.isWebGL2,out:!!LG.grids.out&&scene.userData.lg===LG.grids.out,baked:LG.grids.out?LG.grids.out.cache.size:0,pool:lampPool.length,bakes:LG.bakes}));
ok(r.ok&&r.gl2&&r.out&&r.baked>=2&&r.pool===2,'at boot (WebGL2): the big map has its grid, both states baked (its lamps on, and Depot 9\'s power cut), and a pool of two lights for what isn\'t baked',r);
r=await ev(()=>{const G0=LG.grids.out,w0=G0.gw,n0=G0.lamps.length;openEast();const G1=LG.grids.out,E=EAST.lamps.filter(L=>!L.flick),L=E.find(l=>l.pole)||E[0];lgUse(scene);const foot=__lg(L.x,L.y+12).e;
  const a={w0,w1:G1.gw,n0,n1:G1.lamps.length,inGrid:E.every(l=>l.lgG&&G1.lamps.includes(l)),foot,same:scene.userData.lg===G1};
  closeEast();const G2=LG.grids.out;lgUse(scene);return Object.assign(a,{w2:G2.gw,n2:G2.lamps.length,out:EAST.lamps.every(l=>!l.lgG),states:G2.cache.size,open:(q=>__lg(q.x,q.y+12).e)(G2.lamps.find(l=>l.pole&&!l.flick&&!l.emerg))});});
// (w1 over w0: by 1050 while the big map was 1000 wide; since v140 it is 1550 wide itself and the dormant road east, x 1000 to 1800, lies over its east half: 250)
ok(r.w1>r.w0+200&&r.n1>r.n0&&r.inGrid&&r.foot>.3&&r.same,'A. the road east opening (dormant): the big map\'s grid is made again over the wider map, its lamps baked like the rest',r);
ok(r.w2===r.w0&&r.n2===r.n0&&r.out&&r.states>=2&&r.open>.3,'A. and closed again: the grid back to the old map, both states made again',{w2:r.w2,n2:r.n2,states:r.states});

/* ---------- Level 1 ---------- */
await ev(()=>startLevel1());await page.waitForTimeout(300);
await ev(()=>{let n=0;while((heli||players.some(p=>p.path.length))&&n<1200){update(1/30);n++;}if(typeof tutStop==='function')tutStop();tut.on=false;camPan=null;});
r=await ev(()=>({map:MAPID,grid:!!scene.userData.lg&&scene.userData.lg.id,pool:lampPool.length,res:scene.userData.lg&&scene.userData.lg.res,cur:(lgUse(scene),LG.cur&&LG.cur.id),k:LG_U.uLgK.value.x}));
ok(r.map==='l1'&&r.grid==='l1'&&r.pool===2&&r.cur==='l1'&&r.k===1,'Kilo Relay: its own grid in use, two pooled lights (the fire\'s)',r);
r=await ev(()=>{const G=scene.userData.lg,f=__far(),far=__lg(f.x,f.y),rows=G.lamps.filter(L=>!L.off&&!L.fire&&!L.flick).map(L=>{const a=__lg(L.x,L.y+12),q=__lg(L.x,L.y+60),z=__lg(L.x,L.y+130);return{x:L.x,y:L.y,foot:a.e,at6m:q.e,at13m:z.e,rb:+(a.r/Math.max(1,a.b)).toFixed(2)};});return{far:far.e,rows};});
ok(r.rows.length>=6&&r.rows.every(q=>q.foot>.3&&q.foot>q.at6m&&q.at6m>=q.at13m)&&r.far<.01,'B. every lamp lights its pool in the grid, fading with distance, and open ground far off gets none',{far:r.far,rows:r.rows.slice(0,4)});
ok(r.rows.every(q=>q.rb>1.4),'B. the pools are warm (red over blue in the grid)',r.rows.map(q=>q.rb));
// the pool's shape, on the two yard floods and the two gate lamps, along the ways out that nothing stands in: where the grid's light is half the foot's, and what's left 12 m out
r=await ev(()=>{const rows=[],clear=(L,ux,uy)=>{for(let t=6;t<=130;t+=4)if(objs.some(o=>!LG_SKIP.has(o.kind)&&objHeight(o)>0&&rectDist(L.x+ux*t,L.y+uy*t,o)<6))return false;return true;};
  for(const L of L1.lamps.filter(l=>l.pole&&l.h>=30)){const hs=[],fs=[];for(let a=0;a<8;a++){const ux=Math.cos(a*Math.PI/4),uy=Math.sin(a*Math.PI/4);if(!clear(L,ux,uy))continue;const e0=__lg(L.x+ux*10,L.y+uy*10).e;let half=null;
      for(let t=14;t<=130;t+=2)if(__lg(L.x+ux*t,L.y+uy*t).e<e0/2){half=t;break;}if(half){hs.push(half);fs.push(__lg(L.x+ux*120,L.y+uy*120).e/e0);}}
    hs.sort((a,b)=>a-b);fs.sort((a,b)=>a-b);if(hs.length)rows.push({x:L.x,y:L.y,ways:hs.length,half:hs[hs.length>>1],at12m:+fs[fs.length>>1].toFixed(3)});}return rows;});
ok(r.length>=3&&r.every(q=>q.half>=40&&q.half<=64&&q.at12m<.05),'B. a pool\'s shape: half its light 4 to 6 m from the pole, next to none left 12 m out (broad and flat, then back to the night)',r);
r=await ev(async()=>{const L=L1.lamps.find(l=>l.x===120&&l.y===432),g={x:95,y:662};for(const p of players){p.x=-400;p.y=-400;}camT={x:L.x,z:L.y+40};zoom=3;yaw=0;tilt=0;clampCam();updateCamera();POST.tier=1;postSize();
  const at=await __shot();const pool=Math.max(at(L.x+15,L.y),at(L.x-15,L.y),at(L.x,L.y+15));camT={x:g.x,z:g.y};clampCam();updateCamera();const at2=await __shot();return{pool:Math.round(pool),open:Math.round(at2(g.x,g.y))};});
ok(r.pool>2.2*r.open&&r.open>=30,'B. in the picture: the ground under a lamp is more than twice as bright as open grass far from any (and that grass isn\'t black)',r);   // (the grass by the shed, 23 m from the nearest lamp)

/* ---------- C ---------- */
// along rays out from each lamp: where one meets something standing that's tall enough to hide the ground just beyond it from the
// lamp's head, the ground just beyond it against the ground just before it
r=await ev(()=>{const G=scene.userData.lg,res=[],skip=new Set(LG_SKIP),inside=(x,y)=>objs.find(o=>!skip.has(o.kind)&&o.kind!=='window'&&!o.door&&objHeight(o)>0&&rectDist(x,y,o)<1);
  for(const L of G.lamps.filter(l=>!l.off&&!l.fire&&!l.flick))for(let a=0;a<72;a++){const ux=Math.cos(a*Math.PI/36),uy=Math.sin(a*Math.PI/36);let t0=0,o=null;
    for(let t=8;t<90;t+=1.5){const q=inside(L.x+ux*t,L.y+uy*t);if(q&&!o){o=q;t0=t;}else if(!q&&o){const t1=t,hgt=objHeight(o),dFar=t1+6;if(t0>12&&dFar<110&&!inside(L.x+ux*dFar,L.y+uy*dFar)&&!inside(L.x+ux*(t0-5),L.y+uy*(t0-5))&&L.h*(1-t1/dFar)<hgt*.8){
      const n=__lg(L.x+ux*(t0-5),L.y+uy*(t0-5)).e,f=__lg(L.x+ux*dFar,L.y+uy*dFar).e;if(n>.15)res.push({lamp:[L.x,L.y],o:o.kind,near:n,far:f});}break;}}}
  const open=__lg(__far().x,__far().y).sky;let base=null;for(const o of objs){if(o.kind!=='wall'||o.w<40)continue;const s=__lg(o.x+o.w/2,o.y+o.h+3).sky;if(base===null||s<base)base=s;}return{res,open,base};});
const sh=r.res.filter(q=>q.far<.35*q.near);
ok(r.res.length>=4&&sh.length>=.7*r.res.length,'C. where something standing hides the ground beyond it from a lamp, that ground is in its shadow',{rays:r.res.length,shadowed:sh.length,eg:r.res.slice(0,3)});
ok(r.open>.95&&r.base!==null&&r.base<.7,'C. the foot of a wall sees less of the sky than open ground',{open:r.open,wallFoot:r.base});

// in the picture: two grey blocks 4.5 m tall and a plate of the same paint on the ground, one block far from every lamp, one 6 m
// south of a yard flood. Looked at from the south the far block shows its south side, which the moon (north-east) doesn't reach:
// until the second round such a face took its foot's shade over its whole height and went near black
r=await ev(async()=>{const mat=new THREE.MeshStandardMaterial({color:0x6a6a6a,roughness:.9}),mk=(x,z,w,h,d)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,h/2,z);scene.add(m);return m;};
  // the far block's spot: searched, not drawn by lot (Kilo Relay has only a few spots 20 m from all eight lamps inside the band the camera can frame, and sixty random tries missed them once the maps' builders took a different number of random draws): the one furthest from every lamp that's on
  let f=null,fd=200;{const G=scene.userData.lg,on=G.lamps.filter(L=>!L.off);for(let y=310;y<800;y+=10)for(let x=70;x<660;x+=10){if(objs.some(o=>rectDist(x,y,o)<40))continue;const d=Math.min(...on.map(L=>hyp(L.x-x,L.y-y)));if(d>=fd){fd=d;f={x,y};}}}if(!f)return{none:1};
  const L=L1.lamps.find(l=>l.x===120&&l.y===432),A=mk(f.x,f.y,24,45,24),P=mk(f.x,f.y+30,20,.6,20),B=mk(L.x,L.y+60,24,45,24),P2=mk(L.x+40,L.y+60,20,.6,20);
  camT={x:f.x,z:f.y+10};zoom=3;yaw=0;tilt=0;clampCam();updateCamera();let at=await __shot();const far={foot:at(f.x,f.y+12.2,4),mid:at(f.x,f.y+12.2,20),top:at(f.x,f.y+12.2,40),plate:at(f.x,f.y+30,.7)};
  mat.color.setHex(0x2e2e2e);yaw=Math.PI;camT={x:L.x,z:L.y+50};clampCam();updateCamera();at=await __shot();   // (a darker paint for these two: mid grey in the moon's light is high on the picture's tone curve, where twice the light is a few steps)
  const lit=at(L.x,L.y+60-12.2,22);camT={x:f.x,z:f.y-10};clampCam();updateCamera();at=await __shot();const unlit=at(f.x,f.y-12.2,22);
  for(const m of[A,P,B,P2]){scene.remove(m);m.geometry.dispose();}yaw=0;const rd=x=>Math.round(x*10)/10;return{at:[Math.round(f.x),Math.round(f.y)],foot:rd(far.foot),mid:rd(far.mid),top:rd(far.top),plate:rd(far.plate),lit:rd(lit),unlit:rd(unlit)};});
ok(!r.none&&r.mid>=.5*r.plate&&r.mid>=40,'C. in the picture: a block\'s side that the moon doesn\'t reach isn\'t black against the same paint lying on the ground (at least half of it, sRGB)',r);
ok(!r.none&&r.top>=r.foot-4&&r.mid>=r.foot-4,'C. and it is no darker high up than at its foot (the shade there is a band at the foot, not the whole face)',{foot:r.foot,mid:r.mid,top:r.top});   // (within 4 steps of 255 since v140, it was 1: the three readings are a step or two apart and move by as much from run to run with the fire's flicker, foot/mid/top 191.1/190.6/190.8 on v139 and 191.6/191.4/191.5, 191.5/190.7/190.5, 192.1/191.6/190.5 on three runs of v140, the last of them failing at 1. The face this guards against went near black over its whole height)
ok(!r.none&&r.lit>1.4*r.unlit,'C. a block\'s side turned to a lamp 6 m off is lit by it (against the same side of a block far from any lamp)',{lit:r.lit,unlit:r.unlit});   // (1.4 since v140. The picture's own ratio is 1.50: 209/138.6 on v139, 209.1/138.5 and 208.3/139.3 on two runs of v140, the grain and the rain moving each reading by a step or so, and at 1.5 the last of those failed)

/* ---------- G, Level 1 ---------- */
r=await ev(()=>__audit());ok(r.std>20&&r.reads===r.std&&r.water>=1,'G. Kilo Relay: every MeshStandardMaterial reads the grid, the water too (the lamps\' glint on it)',r);
r=await ev(()=>{const m=propMat('m'),plain=new THREE.MeshStandardMaterial(),c0=m.clone(),c1=cloneMat(m),k=x=>x.customProgramCacheKey().slice(0,12);
  return{prop:__reads(m),plain:__reads(plain),plainClone:__reads(plain.clone()),propClone:__reads(c0),cloneMat:__reads(c1)&&!!c1.userData.wx,keys:[k(m),k(c1)],sfx:lgKey()};});
ok(r.prop===true&&r.plain===true&&r.plainClone===true&&r.propClone===true&&r.cloneMat===true&&r.keys[0]==='wx2'+r.sfx&&r.keys[1]==='wx2'+r.sfx,'G. a prop\'s worn material, a plain one, their clones and cloneMat all read the grid; the wear\'s key carries it',r);

/* ---------- Level 2 ---------- */
await again({comms:true});await ev(()=>startLevel2());await page.waitForTimeout(300);await ev(()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}});
r=await ev(()=>({map:MAPID,grid:scene.userData.lg&&scene.userData.lg.id,pool:lampPool.length,states:scene.userData.lg.cache.size,cur:(lgUse(scene),LG.cur.id)}));
ok(r.map==='l2'&&r.grid==='l2'&&r.pool===2&&r.cur==='l2'&&r.states>=2,'Hollis Station: its grid in use, both states (the power on, and cut) baked when it was built',r);
r=await ev(()=>__audit());ok(r.std>20&&r.reads===r.std&&r.water>=1,'G. Hollis Station: every MeshStandardMaterial reads the grid, the water too',r);
r=await ev(()=>{const G=scene.userData.lg,h=G.hemi,b=h.userData.base,i0=h.intensity;h.intensity=b+1.6;lgUse(scene);const got=LG_U.uLgH.value.x*h.intensity;h.intensity=i0;lgUse(scene);return{base:b,k:G.k.hemi,got:+got.toFixed(4),want:+(b*G.k.hemi+1.6).toFixed(4),sh:LG_U.uLgH.value.w};});
ok(Math.abs(r.got-r.want)<.002&&r.k!==1,'D. a lightning flash comes through whole: the map\'s share is taken of the sky light\'s base only',r);
ok(r.sh>0,'the shoulder on what a pale surface gives back of the lamps\' light is on',r.sh);
r=await ev(async()=>{const G=scene.userData.lg,sum=()=>{let s=0;for(let y=120;y<=600;y+=40)for(let x=120;x<=760;x+=40)s+=__lg(x,y).e;return s;},door=()=>__lg(440,186),before=sum(),d0=door();
  lgUse(scene);const litTex=LG_U.uLgE.value,bakes0=LG.bakes;let litSame=0,litOther=0;
  powerDown(players[0]);const t0=performance.now();const seen=new Set();while(performance.now()-t0<1300){lgUse(scene);const on=L2.lamps.filter(L=>L.lgBlink).length>0;seen.add(on?'on':'off');if(on){if(LG_U.uLgE.value===litTex)litSame++;else litOther++;}await new Promise(r=>setTimeout(r,25));}
  lgUse(scene);const after=sum(),d1=door();return{before:+before.toFixed(2),after:+after.toFixed(2),flick:[...seen],left:!!G.flick,door0:d0,door1:d1,emerg:L2.emerg.every(L=>!L.off),hemiK:lgHemiK(scene),hemiD:G.k.hemiD,bakes0,bakes1:LG.bakes,litSame,litOther,states:G.cache.size};});
ok(r.bakes1===r.bakes0&&r.litOther===0&&r.litSame>=1,'D. nothing is baked from the cut on: the stutter\'s lit moments are the state with the power on, its dark ones the power cut\'s, both made when the map was built',{bakes0:r.bakes0,bakes1:r.bakes1,litSame:r.litSame,litOther:r.litOther,states:r.states});
ok(r.after<.25*r.before,'D. the power cut darkens Hollis Station\'s grid (all but the fire)',r);
ok(r.flick.includes('on')&&r.flick.includes('off')&&!r.left,'D. the lamps stutter on and off before they die, then stay dark',r.flick);
ok(r.emerg&&r.door1.r>r.door0.r*0.5&&r.door1.r>2*r.door1.b&&r.door1.e>.05,'D. the battery lights over the doors come on, red',{door0:r.door0,door1:r.door1});
ok(r.hemiK===r.hemiD,'D. once the power\'s cut the sky light is the dark night\'s own (no pools to stand out)',r.hemiK);

/* ---------- E: the lab and the loadout screen; F ---------- */
await again({comms:true,power:true});const bk0=await ev(()=>LG.bakes);await ev(()=>startLevel3());await page.waitForTimeout(300);await ev(()=>{let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<60;i++)update(1/30);camPan=null;});
// (since v140 Depot 9 starts lit whatever the ledger says, and the dark state is the power station's panel: sites.js. Here the cut as a Continue restores it)
r=await ev(()=>({dark0:(lgUse(scene),lgDark(scene.userData.lg)),lit:lamps.filter(L=>!L.off&&!L.fire&&!L.emerg).length,bakes:LG.bakes}));ok(!r.dark0&&r.lit>3&&r.bakes===bk0,'Depot 9 starts lit (since v140), nothing baked as it starts',r);
await ev(()=>{siteRestore({cut:true,fixed:true});});
r=await ev(()=>({map:MAPID,grid:scene.userData.lg&&scene.userData.lg.id,cur:(lgUse(scene),LG.cur&&LG.cur.id),dark:lgDark(scene.userData.lg),emerg:LG_EMERG.out.every(L=>!L.off),key:[...scene.userData.lg.cache.keys()].pop(),bakes:LG.bakes,door:__lg(140,-466+14)}));
ok(r.map==='out'&&r.grid==='out'&&r.cur==='out'&&r.dark&&r.emerg,'Depot 9 with its power cut (the station\'s panel): the big map\'s grid in its dark state, the battery lights on',r);
ok(r.bakes===bk0&&r.door.e>.05&&r.door.r>2*r.door.b,'D. Depot 9\'s dark state was made at boot: nothing baked as the mission starts or as the power is cut, a red pool at its man door',{bakesAtBoot:bk0,bakes:r.bakes,door:r.door});
r=await ev(()=>__audit());ok(r.std>30&&r.reads===r.std,'G. Depot 9: every MeshStandardMaterial reads the grid',r);
r=await ev(()=>{const o=objs.find(o=>o.kind==='container'&&o.meshes&&o.meshes.length&&objHeight(o)>=SEE_H&&(o.stack||1)>1&&o.y>-200),p=players[0];p.x=o.x+o.w/2;p.y=o.y-4;p.path=[];camT={x:p.x,z:p.y};zoom=2;yaw=0;tilt=0;clampCam();
  for(let i=0;i<12;i++)render(1/30,i);let n=0,bad=0,lit=0;for(const m of o.meshes)for(const q of[].concat(m.material||[]))if(q.transparent&&q.opacity<.99&&q.isMeshStandardMaterial){n++;if(__reads(q)!==true)bad++;}return{o:o.tag||o.kind,faded:n,bad};});
ok(r.faded>=1&&r.bad===0,'G. what fades in front of a man (a container between him and the camera) still reads the grid',r);
r=await ev(async()=>{players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});gatherZone().find(g=>g.key==='lab').fn();await new Promise(r=>setTimeout(r,900));const f=document.querySelector('#fade');f.classList.remove('on');f.hidden=true;fading=false;
  render(1/30,1);return{map:MAPID,grid:!!scene.userData.lg,k:LG_U.uLgK.value.x,pool:lampPool.length};});
ok(r.map==='in'&&!r.grid&&r.k===0&&r.pool===6,'E. the lab: no grid, nothing read from one, its six pooled lamps as before',r);
const labPix=async()=>ev(async()=>{POST.tier=0;players.forEach((p,i)=>{p.x=470+i*22;p.y=330;p.path=[];});camT={x:520,z:300};zoom=2.6;yaw=0;tilt=0;clampCam();updateCamera();for(let i=0;i<3;i++)render(1/30,7);
  const url=renderer.domElement.toDataURL();const im=new Image();await new Promise(r=>{im.onload=r;im.src=url;});const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);return Array.from(g.getImageData(0,0,c.width,c.height).data.filter((v,i)=>i%16===0));});
const P1=await labPix();
r=await ev(()=>{showEquip(()=>{},'Next');for(let k=0;k<3;k++)equipFrame(.05,performance.now()/1000);return{k:LG_U.uLgK.value.x};});ok(r.k===0,'E. the loadout screen: no grid read',r);

/* ---------- F: the same lab with the page as it was (?lg=0) ---------- */
{const p2=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1&lg=0`,{w:390,h:760});const e2=(f,a)=>p2.page.evaluate(f,a);
 await e2(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l));location.reload();},{comms:true,power:true});await p2.page.waitForTimeout(1500);
 await e2(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});
 await e2(()=>startLevel3());await p2.page.waitForTimeout(300);await e2(()=>{let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<60;i++)update(1/30);camPan=null;});
 const q=await e2(()=>({ok:LG.ok,pool:lampPool.length,grid:!!scene.userData.lg}));ok(q.ok===false&&q.pool===6&&!q.grid,'?lg=0: no grid anywhere, six pooled lamps (the page as it was, and a device without WebGL2)',q);
 await e2(async()=>{players.forEach((p,i)=>{p.x=262+i*26;p.y=262;p.path=[];});for(let i=0;i<40;i++){update(1/30);render(1/30,i);}players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});gatherZone().find(g=>g.key==='lab').fn();await new Promise(r=>setTimeout(r,900));const f=document.querySelector('#fade');f.classList.remove('on');f.hidden=true;fading=false;});
 const P2=await p2.page.evaluate(async()=>{POST.tier=0;players.forEach((p,i)=>{p.x=470+i*22;p.y=330;p.path=[];});camT={x:520,z:300};zoom=2.6;yaw=0;tilt=0;clampCam();updateCamera();for(let i=0;i<3;i++)render(1/30,7);
  const url=renderer.domElement.toDataURL();const im=new Image();await new Promise(r=>{im.onload=r;im.src=url;});const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);return Array.from(g.getImageData(0,0,c.width,c.height).data.filter((v,i)=>i%16===0));});
 let n=0,big=0,mx=0;for(let i=0;i<Math.min(P1.length,P2.length);i++){const d=Math.abs(P1[i]-P2[i]);if(d>0)n++;if(d>6)big++;mx=Math.max(mx,d);}
 ok(P1.length===P2.length&&big<P1.length*.002,'F. the lab is drawn the same with the grid as without it (a map without a grid is unchanged)',{px:P1.length,differ:n,over6:big,max:mx});
 ok(p2.errors.length===0,'?lg=0: no errors',p2.errors.slice(0,3));await p2.ctx.close();}

ok(errors.length===0,'H. no errors (every shader compiled)',errors.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');
}finally{await b.close();srv.close();}
})();
