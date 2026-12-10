// v133, the scenery made real (Bryan, after v132: "It's the right direction, but I don't think we are there yet. Keep working
// and let's see."): scanned surfaces under the painted ground, a conifer wood and undergrowth, wear on everything built, mist.
// node tools/tests/v133-look.js [port]
//  A  the surfaces' pictures load and are packed; each map's ground is on the surface shader and its verge on the grass one;
//     what the painters paint still reads as what it is (scrub as grass, the yard as asphalt, the pad as concrete, the beach as
//     sand: the shader goes by the paint's colour, so a repaint can lose a surface without anyone noticing)
//  B  wear: the props' shared materials, the containers, walls and sandbags carry it; a plain clone() loses it and cloneMat
//     keeps it (the see-through fade and the blown drums clone); none inside a building
//  C  the wood: trees and undergrowth as instanced cards on every map, and no puddle painted on grass
//  D  the mist: one mesh a map, lit by the lamps it lies under, dark again when they go off, hidden at the lowest tier, its
//     clock moved by the frame
//  E  a real frame of each map compiles every shader (no errors) and stays inside that map's budget of draw calls and triangles
const {chromium}=require('playwright');const path=require('path');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9763,ROOT=process.env.REPO||path.resolve(__dirname,'../..');
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1`,{w:390,h:760});const ev=(f,a)=>page.evaluate(f,a);
const stub=()=>ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);
  // what the scene is made of: how many materials carry each shader patch, the instanced cards, the mist
  // (since v134 a material that reads the baked light, light.js, has '|lg4' on the end of its key on WebGL2: each of these must carry
  // exactly that, counted in lgMiss when one doesn't, and is filed under its own name without it)
  window.__look=()=>{const keys={},fol={meshes:0,cards:0},sfx=typeof lgKey==='function'?lgKey():'',ours=new Set(['wet2s6','verge3','wx2','fol1']);let lgMiss=0;
    scene.traverse(o=>{for(const m of[].concat(o.material||[])){let k=m.customProgramCacheKey&&m.customProgramCacheKey();if(!k)continue;if(sfx&&k.endsWith(sfx))k=k.slice(0,-sfx.length);else if(ours.has(k))lgMiss++;if(k.length<12){keys[k]=(keys[k]||0)+1;if(k==='fol1'&&o.isInstancedMesh){fol.meshes++;fol.cards+=o.count;}}}});
    const M=scene.userData.mist,G=M&&M.m.geometry.attributes.glow;let glow=0;if(G)for(let i=0;i<G.array.length;i++)glow=Math.max(glow,G.array[i]);
    return{keys,fol,sfx,lgMiss,mist:M?{cards:M.cards,order:M.m.renderOrder,lamps:M.list.length,glow:+glow.toFixed(3),seen:M.m.visible}:null};};
  // the surface the ground's shader will lay at a spot, by the same rule (post.js's wetGround), from the painted picture
  window.__surf=(cv,S,B,x,y)=>{const d=cv.getContext('2d').getImageData(Math.round((x-B.x0)*S)-3,Math.round((y-B.y0)*S)-3,6,6).data;let r=0,g=0,bl=0;for(let i=0;i<d.length;i+=4){r+=Math.pow(d[i]/255,2.2);g+=Math.pow(d[i+1]/255,2.2);bl+=Math.pow(d[i+2]/255,2.2);}r/=36;g/=36;bl/=36;
    const ss=(a,c,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(c-a)));return t*t*(3-2*t);},pl=r+g+bl+1e-5,sand=ss(.1,.2,(r-bl)/pl),veg=ss(.04,.085,(g-.5*(r+bl))/pl)*(1-sand),con=ss(.1,.17,pl)*(1-sand)*(1-veg),asp=Math.max(1-sand-veg-con,0);
    return[['grass',veg],['sand',sand],['concrete',con],['asphalt',asp]].sort((p,q)=>q[1]-p[1])[0][0];};
  // one whole frame at the phone's tier, counted
  window.__frame=()=>{POST.tier=1;postSize&&postSize();const I=renderer.info;I.autoReset=false;I.reset();updateCamera();render(1/30,50);const o={calls:I.render.calls,tris:I.render.triangles};I.autoReset=true;return o;};});
const again=async led=>{await ev(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l||{}));location.reload();},led);await page.waitForTimeout(1500);await stub();};
await stub();

/* ---------- A ---------- */
await page.waitForFunction(()=>typeof SURF!=='undefined'&&SURF.ready,null,{timeout:15000}).catch(()=>{});
let r=await ev(()=>({data:typeof SURF_DATA!=='undefined'&&Object.keys(SURF_DATA.tiles).sort().join(),size:SURF_DATA.size,ready:SURF.ready,A:SURF.A.image.width,V:SURF.V.image.width,
  mean:SURF_U.uSfVm.value.toArray().map(v=>+v.toFixed(3)),kb:Math.round(Object.values(SURF_DATA.tiles).reduce((a,t)=>a+t.length,0)/1024)}));
ok(r.data==='asphalt,concrete,grime,sand,streak,veg'&&r.ready&&r.A===r.size&&r.V===r.size&&r.mean.every(v=>v>.05&&v<.6)&&r.kb<520,'the six surface pictures are in the page, loaded and packed into the two textures the shaders read',r);
await ev(()=>startLevel1());await page.waitForTimeout(300);
await ev(()=>{let n=0;while((heli||players.some(p=>p.path.length))&&n<1200){update(1/30);n++;}if(typeof tutStop==='function')tutStop();tut.on=false;});
const L=[];r=await ev(()=>__look());L.push(r);
ok(r.keys.wet2s6===1&&r.keys.verge3>=1,'Level 1: its ground on the surface shader, the verge beyond it on the grass one',r.keys);
ok(r.sfx==='|lg4'&&r.lgMiss===0,'Level 1 (WebGL2): the ground, the verge, the wear and the wood all read the baked light (light.js, since v134)',{sfx:r.sfx,miss:r.lgMiss});
r=await ev(()=>({scrub:__surf(L1.canvas,L1S,L1B,90,700),yard:__surf(L1.canvas,L1S,L1B,150,470),pad:__surf(L1.canvas,L1S,L1B,560,270),beach:__surf(L1.canvas,L1S,L1B,400,812)}));
ok(r.scrub==='grass'&&r.yard==='asphalt'&&r.pad==='concrete'&&r.beach==='sand','Level 1\'s paint still reads as what it is: scrub as grass, the yard as asphalt, the pad as concrete, the beach as sand',r);

/* ---------- B ---------- */
r=await ev(()=>{const m=propMat('m'),s=propMat('s'),W='wx2'+(typeof lgKey==='function'?lgKey():''),key=x=>x.customProgramCacheKey().slice(0,12),c0=m.clone(),c1=cloneMat(m);   // (W: the wear's key, and since v134 the baked light's on the end of it)
  return{W,m:key(m),s:key(s),wx:!!m.userData.wx,plain:key(c0)===W,kept:key(c1)===W&&c1!==m&&!!c1.userData.wx,glassy:key(propMat('g'))===W};});
ok(r.m===r.W&&r.s===r.W&&r.W.startsWith('wx2')&&r.wx&&!r.plain&&r.kept&&!r.glassy,'the props\' matte and steel materials carry the wear; a plain clone() loses it and cloneMat keeps it',r);
ok(L[0].keys.wx2>=6,'Level 1: wear on what\'s built (props, walls, containers, sandbags)',L[0].keys.wx2);
r=await ev(()=>{const m=MAPID,o={};wearFrame();o.out=WX_U.uWxK.value.toArray();MAPID='in';wearFrame();o.inside=WX_U.uWxK.value.toArray();MAPID=m;wearFrame();o.back=WX_U.uWxK.value.x;return o;});
ok(r.out[0]>0&&r.out[1]>0&&r.inside.every(v=>v===0)&&r.back===r.out[0],'no wear inside a building (the lab is clean), and it\'s back outside',r);

/* ---------- C ---------- */
ok(L[0].fol.meshes>=4&&L[0].fol.cards>300,'Level 1: a wood of card trees and undergrowth (instanced: a few draw calls)',L[0].fol);
r=await ev(()=>{const on=col=>{const c=document.createElement('canvas');c.width=c.height=80;const g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,80,80);puddle(g,'col',40,40,20,12,.4);return[...g.getImageData(40,40,1,1).data].slice(0,3).join();};
  return{grass:on('#2a3527'),asphalt:on('#262b31')};});   // (a canvas each: the painter's picture is read once and kept while it runs)
ok(r.grass==='42,53,39'&&r.asphalt!=='38,43,49','a puddle is painted on asphalt and not on grass',r);

/* ---------- D ---------- */
const M0=L[0].mist;ok(M0&&M0.cards>=10&&M0.order===1&&M0.lamps>=6&&M0.glow>.02&&M0.seen,'Level 1: the mist is one mesh, drawn after the water and before the glows, lit by the lamps it lies under',M0);
r=await ev(()=>{const M=scene.userData.mist;for(const l of M.list)l.off=true;POST.tier=1;render(1/30,123.5);const dark=__look().mist.glow,t=MIST_U.uMT.value;for(const l of M.list)l.off=false;render(1/30,124.5);const lit=__look().mist.glow;
  POST.tier=0;render(1/30,125);const low=M.m.visible;POST.tier=1;render(1/30,126);return{dark,lit,clock:t,clock2:MIST_U.uMT.value,low,back:M.m.visible};});
ok(r.dark===0&&r.lit>.02&&r.clock===123.5&&r.clock2===126&&!r.low&&r.back,'the lamps off: the mist goes dark; on again: lit; its clock moves with the frame; not drawn at the lowest tier',r);

/* ---------- E ---------- */
const F=[];F.push(await ev(()=>{const g=midOf(players);camT={x:g.x,z:g.y-60};zoom=2.2;yaw=0;tilt=0;clampCam();return __frame();}));
await again({comms:true});await ev(()=>startLevel2());await page.waitForTimeout(300);await ev(()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}});
r=await ev(()=>__look());L.push(r);
ok(r.keys.wet2s6===1&&r.keys.verge3>=1&&r.keys.wx2>=6&&r.fol.cards>300&&r.mist&&r.mist.cards>=10&&r.mist.glow>.02,'Level 2: the surfaces, the verge, the wear, the wood and the mist',{keys:r.keys,fol:r.fol,mist:r.mist});
r=await ev(()=>({scrub:__surf(L2.canvas,L2S,L2B,120,560),pad:__surf(L2.canvas,L2S,L2B,420,180)}));ok(r.scrub==='grass'&&r.pad==='concrete','Level 2\'s paint: scrub as grass, the station\'s pad as concrete',r);
// (since v134 the lamps' light on the mist comes from the baked grid, light.js, and only the fire's from the mist's own corners: so
// the cut leaves the fire's glow as it was, and the grid the mist reads then holds no lamp of the station's, only the red battery
// lights over the doors)
r=await ev(()=>{const G=scene.userData.lg,on0=G?lgOn(G).length:0;powerDown(players[0]);POST.tier=1;render(1/30,130);const t0=performance.now();while(G&&G.flick&&performance.now()-t0<1500){}render(1/30,131);
  return{mist:__look().mist,grid:!!G,on0,on:G?lgOn(G).map(L=>L.emerg?'emerg':'lamp'):[]};});
ok(r.mist.glow>0&&r.mist.glow<=L[1].mist.glow&&(!r.grid||(r.on0>=8&&r.on.length>0&&r.on.every(k=>k==='emerg'))),'Level 2, the power cut: only the fire (and the battery lights over the doors) still lights the mist',{before:L[1].mist.glow,after:r.mist.glow,baked:r.on0,after_baked:r.on});
F.push(await ev(()=>{const g=midOf(players);camT={x:g.x+40,z:g.y-120};zoom=2.2;yaw=0;tilt=0;clampCam();return __frame();}));
await again({comms:true});await ev(()=>startLevel3());await page.waitForTimeout(300);await ev(()=>{let n=0;while(landing&&n<900){update(1/30);n++;}camPan=null;});
r=await ev(()=>__look());L.push(r);
ok(r.keys.wet2s6===1&&r.keys.verge3>=1&&r.keys.wx2>=10&&r.fol.cards>300&&r.mist&&r.mist.cards>=20&&r.mist.glow>.02,'Level 3 (their power on): the surfaces, the verge, the wear, the wood and the mist',{keys:r.keys,fol:r.fol,mist:r.mist});
F.push(await ev(()=>{camT={x:476,z:120};zoom=2.2;yaw=.35;tilt=.2;clampCam();return __frame();}));
const BUD=[[200,200000],[350,235000],[460,265000]];   // (draw calls and triangles a map, about a seventh over what v133 measured from these views: 169 and 168k, 303 and 200k, 402 and 228k with Depot 9's lamps on and the view tilted along the canal)
ok(F.every((f,i)=>f.calls>60&&f.calls<BUD[i][0]&&f.tris<BUD[i][1]),'a whole frame at a phone\'s tier stays inside each map\'s budget of draw calls and triangles',F);
ok(errors.length===0,'no errors (every shader compiled)',errors.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');
}finally{await b.close();srv.close();}
})();
