// v126, out of Depot 9 by the train and the ending (depot.js). node tools/tests/v126-train.js [port] [OUT]
//  A  before the line's blown the TRAIN marker says BLOW THE LINE FIRST; after, everyone on the platform and GET ON: seated on
//     the flatcar, no orders, the train pulls out east, a fade, stopped in the dark with their men gone and the HUD hidden
//  B  with the intel: the talk names what was done (the files, the Marksman, nobody hit); three knocks; two take the door's
//     sides, one opens it from behind; the thing runs at the others and is shot down; they look it over; Mission complete;
//     the ledger has the depot done and nobody bitten; the report, then back to the start card (since v140: Operation Nightfall is the one mission)
//  C  without the intel: the talk says the lab's still down there; the knock; one of them opens it, it jumps him, the others
//     kill it; he lives, BITTEN on his card and on the ledger
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9722,OUT=process.argv[3],ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
const until=(cond,max)=>ev(([c,m])=>{const f=new Function('return ('+c+')');let n=0;while(!f()&&n<m*30){update(1/30);n++;}hud();return{ok:f(),t:+(n/30).toFixed(1)};},[cond,max||30]);
const step=(secs)=>ev(s=>{for(let i=0;i<Math.round(s*30);i++)update(1/30);hud();},secs);
const shot=async n=>{if(!OUT)return;await ev(()=>{updateCamera();render();drawOverlay();hud();});await page.waitForTimeout(300);await ev(()=>{render();drawOverlay();});await page.screenshot({path:`${OUT}/${n}.png`});};
const run=async(intel,tag)=>{   // (since v134 the ending goes by what this run took from the lab, lab.intel, not by the ledger's)
  await ev(i=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true,power:true,intel:i}));localStorage.setItem('warehouseYard.armory.v1','[]');location.reload();},intel);await page.waitForTimeout(1500);
  await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(61);});
  await ev(()=>startLevel3());await until('!landing',30);await step(.3);
  let r=await ev(()=>{for(const e of enemies)if(!e.dead)e.stunT=1e9;players.forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];});const g=gatherZone().find(g=>g.key==='train');return g&&{t:g.title,why:g.why};});
  ok(r&&r.t==='TRAIN'&&r.why==='BLOW THE LINE FIRST',`${tag}: the train waits for the line`,r);
  await ev(i=>{if(i){lab.guns.dmr=true;lab.intel=true;}for(const s of DEP_C4){const a=ACTS.find(a=>a.depC4===s.k);c4Set(players[0],a.c4);}for(let k=0;k<5;k++)update(1/30);depDetonate();for(let k=0;k<4*30;k++)update(1/30);},intel);
  r=await ev(()=>{players.forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];});return 0;});
  r=await ev(()=>({blown:dep.blown,alarm:dep.alarmT>0,why:(gatherZone().find(g=>g.key==='train')||{}).why,ready:(gatherZone().find(g=>g.key==='train')||{}).ready}));
  ok(r.blown&&r.alarm&&!r.why&&r.ready,`${tag}: the line blown, the alarm on, TRAIN ready`,r);
  await ev(()=>gatherZone().find(g=>g.key==='train').fn());await step(.5);
  r=await ev(()=>({seated:players.filter(p=>!p.dead).every(p=>p.inBoat&&p.elev>8),busy:endingBusy(),st:players.map(p=>figState(p))}));ok(r.seated&&r.busy,`${tag}: on the flatcar, seated, no orders`,r);
  await shot(`${tag}-board`);
  r=await until('dep.ride.faded',15);ok(r.ok,`${tag}: the train pulls out`,r);await page.waitForTimeout(600);
  await ev(()=>{const el=$('#fade');el.classList.remove('on');el.hidden=true;fading=false;});
  r=await ev(()=>({ph:dep.ride.ph,en:enemies.length,cine:document.body.classList.contains('depcine'),shift:Math.round(dep.ride.shift),panel:getComputedStyle(document.querySelector('.panel')).visibility}));
  ok(r.ph==='talk'&&r.en===0&&r.cine&&r.shift===260&&r.panel==='hidden',`${tag}: stopped in the dark, their men gone, the HUD hidden`,r);
  r=await ev(()=>dep.ride.lines.map(l=>l.who.id+': '+l.text));
  await step(4);await shot(`${tag}-talk`);
  return r;
};
/* ---------- B: with the intel ---------- */
let L=await run(true,'intel');
ok(L.some(t=>/their files/.test(t))&&L.some(t=>/Marksman/.test(t))&&L.some(t=>/Nobody hit/.test(t)),'the talk names the files, the Marksman, nobody hit',L);
let r=await until('dep.ride.ph==="end"',60);ok(r.ok,'the talk ends, three knocks',r);
r=await until('dep.ride.e.ph>=2',20);await shot('intel-door');
r=await ev(()=>{const R=dep.ride,d=R.door;return{op:R.opener.id,opx:Math.round(R.opener.x-d.x),sides:R.who.filter(p=>p!==R.opener).map(p=>Math.round(p.y)),z:!!R.z};});
ok(r.z&&r.opx>10,'the door opened from behind it; the thing comes out',r);
r=await until('dep.ride.z.dead',5);ok(r.ok,'it is shot down',r);
const hp=await ev(()=>players.map(p=>Math.round(p.hp)));
r=await until('state==="end"',40);r.lines=await ev(()=>dep.ride&&dep.ride.lines.map(l=>l.text));ok(r.ok,'they look it over, Mission complete',r);
r=await ev(()=>({ops:JSON.parse(localStorage.getItem('warehouseYard.ops.v1')),bit:players.filter(p=>p.bitten).length,cls:classesOpen()}));ok(r.ops.wh&&!r.ops.bitten&&!r.bit&&r.cls,'the depot done on the ledger, nobody bitten, classes open',r);
await page.waitForTimeout(2800);r=await ev(()=>({aar:!$('#aar').hidden,sum:$('#aarSum').textContent,btn:$('#aarBtn').textContent}));ok(r.aar&&/intel came home/.test(r.sum)&&/Back to the start/.test(r.btn),'the report',r);
await page.click('#aarBtn');r=await ev(()=>({state,intro:!$('#intro').hidden,btn:$('#opsBtn').textContent}));ok(r.state==='intro'&&r.intro&&/again/i.test(r.btn),'back to the start card, Play it again',r);
/* ---------- C: without ---------- */
L=await run(false,'nointel');
ok(L.some(t=>/still down there/.test(t)),'the talk says the lab\'s still down there',L);
r=await until('dep.ride.ph==="end"',60);ok(r.ok,'the knock',r);
r=await until('dep.ride.e.ph>=1',20);await step(.5);await shot('nointel-bite');
r=await until('dep.ride.e.ph>=2',10);r.v=await ev(()=>({id:dep.ride.victim.id,stun:figState(dep.ride.victim),hp:Math.round(dep.ride.victim.hp),z:dep.ride.z.dead}));
ok(r.ok&&r.v.z&&r.v.hp<100,'it jumps him, the others kill it',r);
r=await until('state==="end"',40);
r=await ev(()=>{const v=players.find(p=>p.bitten);updateCards();return{v:v&&v.id,alive:v&&!v.dead,ops:JSON.parse(localStorage.getItem('warehouseYard.ops.v1')),card:v&&v.card&&v.card.st.textContent};});
ok(r.v&&r.alive&&r.ops.bitten===r.v&&r.ops.wh,'he lives, bitten, on the ledger',r);
ok(/Bitten/.test(r.card||''),'BITTEN on his card',r.card);
ok(errors.length===0,'no page errors',errors.slice(0,4));
}catch(e){console.log('FAIL threw',e.stack);fails++;}
console.log(fails?`FAILED ${fails}`:'ALL OK');await b.close();srv.close();})();
