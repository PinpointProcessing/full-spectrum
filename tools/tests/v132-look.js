// v132, the realistic look's first three pieces (Bryan, after v131: "The players look worse now", "Helicopter looks choppy and
// really shitty", "Water looks bad").
// node tools/tests/v132-look.js [port] [OUT]
//  A  the people: the squad and the hostiles on the real body (one skinned, textured mesh a man), 1.15 of life size
//  B  the helicopter in: its own model, no light added to the scene; stepped at 60 a second nothing jumps (where it is, its
//     heading, its pitch and roll); then the four are on the beach and it's gone
//  C  the helicopter back: down onto its wheels at the landing zone, where it waits; everyone there: aboard, up, the mission's
//     won; after the win the frame's own hook flies it on and takes it away
//  D  the water: Level 1's river, Level 2's sea and bay, Level 3's canal and dock on the new material, drawn before the glows,
//     its clock moving with the frame
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9761,OUT=process.argv[3],ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});
const shot=async n=>{if(!OUT)return;await ev(()=>{updateCamera();render(1/30,performance.now()/1000);drawOverlay(performance.now()/1000);hud();});await page.waitForTimeout(400);await ev(()=>{render(1/30,performance.now()/1000);drawOverlay(performance.now()/1000);});await page.screenshot({path:`${OUT}/${n}.png`});};
// the helicopter's pose after every step of the game, 60 a second
const fly=(secs,which)=>ev(([secs,which])=>{const o=[];for(let i=0;i<Math.round(secs*60);i++){update(1/60);const H=which==='pick'?l1.pick:heli;if(!H||!H.m)break;const m=H.m;o.push([m.position.x,m.position.y,m.position.z,H.yaw,H.pitch,H.roll]);}return o;},[secs,which]);
const most=o=>{let move=0,yaw=0,pitch=0,roll=0;for(let i=1;i<o.length;i++){const d=k=>o[i][k]-o[i-1][k];move=Math.max(move,Math.hypot(d(0),d(1),d(2)));yaw=Math.max(yaw,Math.abs(d(3)));pitch=Math.max(pitch,Math.abs(d(4)));roll=Math.max(roll,Math.abs(d(5)));}
  const deg=v=>+(v*57.3).toFixed(2);return{steps:o.length,move:+move.toFixed(2),yaw:deg(yaw),pitch:deg(pitch),roll:deg(roll)};};

/* ---------- A, B ---------- */
await ev(()=>startLevel1());await page.waitForTimeout(300);
let r=await ev(()=>{let lights=0;scene.traverse(o=>{if(o.isLight)lights++;});const m=heli&&heli.m,ud=m&&m.userData;let hl=0;if(m)m.traverse(o=>{if(o.isLight)hl++;});
  window.__wash=ud&&ud.wash;
  return{model:typeof MODEL_DATA!=='undefined'&&!!MODEL_DATA.heli,parts:MODEL_DATA.heli&&MODEL_DATA.heli.parts.map(p=>p.n),disc:!!(ud&&ud.disc),tail:!!(ud&&ud.tail),wash:!!(ud&&ud.wash),lightsOnIt:hl,lights};});
ok(r.model&&r.parts.join()==='body,glass,hub,blades,tail'&&r.disc&&r.tail&&r.wash&&r.lightsOnIt===0,'the helicopter is its own model (body, glass, hub, blades, tail), with a rotor disc and its wash, and no light of its own',r);
let o=await fly(3.2);await shot('b-in');o=o.concat(await fly(3));await shot('b-hover');o=o.concat(await fly(9));r=most(o);
ok(r.steps>600&&r.move<8&&r.yaw<3&&r.pitch<1.2&&r.roll<1.2,'in, the drop and away: nothing jumps from one step to the next',r);
r=await ev(()=>{let n=0;while((heli||players.some(p=>p.path.length))&&n<1200){update(1/30);n++;}if(typeof tutStop==='function')tutStop();tut.on=false;
  return{heli:!!heli,beach:players.every(p=>!p.inHeli&&p.y>770&&p.y<850),n:players.length,washLeft:[].concat(window.__wash||[]).filter(w=>w&&w.parent).length};});
ok(!r.heli&&r.beach&&r.n===4&&r.washLeft===0,'then the four are on the beach and it\'s gone, its wash with it',r);
r=await ev(()=>{const sk=u=>{let s=null;u.m.g.traverse(o=>{if(o.isSkinnedMesh)s=o;});return s;},e=enemies.find(alive),a=sk(players[0]),c=sk(e);
  return{sq:figReal('sq'),en:figReal('en'),ours:{v:a.geometry.attributes.position.count,uv:!!a.geometry.attributes.uv},theirs:{v:c.geometry.attributes.position.count,uv:!!c.geometry.attributes.uv},
    scale:+players[0].m.pose.scale.x.toFixed(2),ink:typeof FIG_INK_ON!=='undefined'&&FIG_INK_ON};});
ok(r.sq&&r.en&&r.ours.v>4000&&r.ours.uv&&r.theirs.v>4000&&r.theirs.uv&&r.scale===1.15&&r.ink===false,'the squad and the hostiles are on the real body, 1.15 of life size, no ink line',r);
await ev(()=>{const g=midOf(players);camT={x:g.x,z:g.y};zoom=5;clampCam();updateCamera();});await shot('a-people');

/* ---------- D (Level 1's river) ---------- */
const waters=()=>ev(()=>{const w=[];scene.traverse(o=>{const U=o.material&&o.material.userData&&o.material.userData.water;if(U)w.push({order:o.renderOrder,land:U.uLand.value.filter(v=>v.x<1e6||v.z<1e6).length,glint:U.uGl.value.toArray(),clock:U.uT===WATER_U.uT});});
  const t0=WATER_U.uT.value;render(1/30,123.5);const t1=WATER_U.uT.value;render(1/30,124.5);return{w,moves:WATER_U.uT.value!==t1||t1!==t0};});
r=await waters();ok(r.w.length===1&&r.w[0].order===-1&&r.w[0].land===1&&r.w[0].clock&&r.moves,'Level 1: the river on the new water, against one shore, drawn first, its clock moving',r);

/* ---------- C ---------- */
r=await ev(()=>{for(const e of enemies){e.dead=true;e.hp=0;}l1.relayDown=true;l1Exfil();const P=l1.pick;return{pick:!!(P&&P.m),ph:P&&P.ph};});ok(r.pick&&r.ph==='in','the tower down: the helicopter is on its way back',r);
o=await fly(8.4,'pick');   // (level1.js's LZ_T: 7.8 s until it's down)
r=await ev(()=>{const P=l1.pick,m=P.m;return{ph:P.ph,at:[Math.round(m.position.x),+m.position.y.toFixed(1),Math.round(m.position.z)],lz:[LZ_HOVER.x,LZ_GROUND,LZ_HOVER.y],level:[+(P.pitch*57.3).toFixed(1),+(P.roll*57.3).toFixed(1)]};});
ok(r.ph==='wait'&&Math.abs(r.at[0]-r.lz[0])<2&&Math.abs(r.at[1]-r.lz[1])<.4&&Math.abs(r.at[2]-r.lz[2])<2&&Math.abs(r.level[0])<3&&Math.abs(r.level[1])<3,'it comes down onto its wheels at the landing zone, level, and waits',r);
const m1=most(o);ok(m1.move<8&&m1.yaw<3&&m1.pitch<1.2&&m1.roll<1.2,'the way in and the landing: nothing jumps',m1);await ev(()=>{camT={x:590,z:230};zoom=3;clampCam();updateCamera();});await shot('c-landed');
r=await ev(()=>{const G=gatherZone().find(g=>g.key==='boat');const s=slotsIn(L1_LZ,4);players.forEach((p,i)=>{p.x=s[i].x;p.y=s[i].y;p.path=[];});
  // how far each stands from the fuselage's middle line (it's 1.1 m wide a side)
  const fx=Math.sin(LZ_Y0),fy=Math.cos(LZ_Y0);return{title:G&&G.title,off:players.map(p=>+Math.abs((p.x-LZ_HOVER.x)*fy-(p.y-LZ_HOVER.y)*fx).toFixed(0))};});
ok(r.title==='HELICOPTER'&&r.off.every(d=>d>=16),'its marker reads HELICOPTER, and the spots they\'re sent to are beside it, not in it',r);
o=await fly(3.2,'pick');r=await ev(()=>({ph:l1.pick.ph,in:players.map(p=>!!p.inHeli)}));ok(r.ph==='out'&&r.in.every(Boolean),'all four there: they climb aboard and it lifts',r);
o=o.concat(await fly(2,'pick'));r=await ev(()=>({won:!!l1.won,state,up:+l1.pick.m.position.y.toFixed(1)}));ok(r.won&&r.state==='end'&&r.up>20,'1.6 s up: the mission is won',r);
const m2=most(o);ok(m2.move<8&&m2.yaw<3&&m2.pitch<1.2&&m2.roll<1.2,'boarding and the lift-off: nothing jumps',m2);
r=await ev(()=>{const y0=l1.pick.m.position.y,z0=l1.pick.m.position.z;for(let i=0;i<120;i++)heliEndFrame(1/60);const P=l1.pick,y1=P.m&&P.m.position.y,z1=P.m&&P.m.position.z;for(let i=0;i<600;i++)heliEndFrame(1/60);
  return{climbed:+(y1-y0).toFixed(0),north:+(z0-z1).toFixed(0),gone:!l1.pick.m};});
ok(r.climbed>20&&r.north>60&&r.gone,'after the win (the game\'s clock stopped) it still flies on north and climbing, and is taken away',r);

/* ---------- D (Levels 2 and 3) ---------- */
const again=async led=>{await ev(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l));location.reload();},led);await page.waitForTimeout(1500);
  await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});};
await again({comms:true});await ev(()=>startLevel2());await page.waitForTimeout(300);
r=await waters();ok(r.w.length===2&&r.w.every(w=>w.order===-1&&w.clock)&&r.w.every(w=>w.land===2),'Level 2: the sea and the bay on the new water, each against both shores',r);
await ev(()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}const g=midOf(players);camT={x:g.x-30,z:g.y+40};zoom=2.6;clampCam();updateCamera();});await shot('d-cove');
await again({comms:true,power:true});await ev(()=>startLevel3());await page.waitForTimeout(300);
r=await waters();ok(r.w.length===2&&r.w.every(w=>w.order===-1&&w.clock&&w.land===2),'Level 3: the canal and the dock on the new water, each against its two banks',r);
ok(errors.length===0,'no errors',errors.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');
}finally{await b.close();srv.close();}
})();
