// v135, Kilo Relay's tutorial with the placing as it is now (Bryan, playing Version 173: "Placing the troops, especially near the
// containers was not working correctly. If we can't make sure that works precisely the. The whole game will fail."). Every step
// of the boot camp and every tip that sends men to a ring, done the way a player does it, by real clicks and taps on the page,
// on a phone-sized page; the tutorial's lock (tutAllows) must hold none of them back, the ghosts must be where the step says
// and the men must end on them. The scout and the radio tower after them are v126-tutorial-scout.js's.
//   node tools/tests/v135-tutorial.js [port]
//  A  the boot camp: a drag of the map; ALPHA; the ring behind the container twice (green ghosts, against it, on its side);
//     Reyes's card; the ring by the crate once (he goes at once); BRAVO and the other half of the container twice; the notice
//  B  the tips that send men to a ring: Reyes alone to the ring behind the shed guard and the takedown; ALPHA to the ring by the
//     gate twice and the two silent shots; ALL to the ring by the sandbags twice, all four in cover; the yard's guards taken out by the test (the
//     fight's own tips, suppress, the grenade, contact, are not about placing); ALL into the checkpoint's medic ring twice
const {chromium}=require('playwright');const path=require('path');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9725,ROOT=process.env.REPO||path.resolve(__dirname,'../..'),SEED=+process.env.SEED||77;
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:390,h:844});const ev=(f,a)=>page.evaluate(f,a);
await ev(s=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(s);
  window.T5={held:0,log:[]};const g=window.tutNudge;window.tutNudge=function(){T5.held++;T5.log.push([tut.i,tut.tip&&tut.tip.k]);return g.apply(this,arguments);};   // (every input the lock holds back)
  {const c=window.commit;window.commit=function(as){T5.sent=as.map(a=>({id:a.u.id,x:a.x,y:a.y,cov:!!a.cov}));return c.apply(this,arguments);};}},SEED);
const step=secs=>ev(s=>{for(let i=0;i<Math.round(s*30);i++)update(1/30);hud();},secs);
const until=(cond,max)=>ev(([c,m])=>{const f=new Function('return ('+c+')');let n=0;while(!f()&&n<m*30){update(1/30);n++;}hud();return{ok:f(),t:+(n/30).toFixed(1)};},[cond,max||30]);
// the view over a point, as the player drags it there: the point above the middle (the bubble and the cards are low down), and
// the pixel a real tap has to go to for it, which has to be the map there (not the bubble, a card, a button)
const look=()=>0;
const pix=(x,y,h)=>ev(([x,y,h])=>{let last=null;for(const dz of[60,90,30,120,0,150]){camFollow=null;camT={x,z:y+dz};clampCam();updateCamera();
  const[sx,sy]=toS(x,y,h||0),r=ov.getBoundingClientRect(),e=document.elementFromPoint(r.left+sx,r.top+sy);last={x:r.left+sx,y:r.top+sy,sx:+sx.toFixed(0),sy:+sy.toFixed(0),on:e===ov,top:e&&(e.id||e.className||e.tagName)};if(last.on)return last;}return last;},[x,y,h]);
const click=async p=>{await page.mouse.click(p.x,p.y);await page.waitForTimeout(50);};
const ghosts=()=>ev(()=>preview&&preview.as?preview.as.map(a=>({id:a.u.id,x:+a.x.toFixed(1),y:+a.y.toFixed(1),cov:!!a.cov})):null);
const heldNow=()=>ev(()=>T5.held);
// the men sent, walked to the end: each on the place he was sent to
const walked=async(max)=>{const r=await until('players.filter(p=>alive(p)).every(p=>!p.path.length)',max||40);await step(.5);
  return ev(()=>({t:0,men:(T5.sent||[]).map(s=>{const u=players.find(p=>p.id===s.id);return{id:s.id,d:+hyp(u.x-s.x,u.y-s.y).toFixed(2),x:+u.x.toFixed(1),y:+u.y.toFixed(1)};})}));};
// which side of the nearest thing a place stands at (N, S, E, W) and how far off it is
const sideAt=(gs)=>ev(gs=>gs.map(g=>{let o=null,bd=1e9;for(const q of objs){if(!(objHeight(q)>0)||q.door)continue;const d=rectDist(g.x,g.y,q);if(d<bd){bd=d;o=q;}}
  const S=!o?'-':g.y<o.y?'N':g.y>o.y+o.h?'S':g.x<o.x?'W':'E';return{id:g.id,kind:o&&o.kind,ti:objs.indexOf(o),S,d:+bd.toFixed(1)};}),gs);

/* ---------- A: the boot camp ---------- */
await ev(()=>startLevel1());await page.waitForTimeout(300);
let r=await until('!heli&&tut.on',60);ok(r.ok,'the helicopter in, the boot camp on',r);
r=await ev(()=>({i:tut.i,text:$('#tut').textContent.slice(0,60),shown:!$('#tut').hidden}));ok(r.i===0&&r.shown,'step 1, look around',r);
// 1: a drag of the map with one finger
{const bb=await page.locator('#ov').boundingBox();await page.mouse.move(bb.x+200,bb.y+300);await page.mouse.down();for(let i=1;i<=10;i++){await page.mouse.move(bb.x+200-i*9,bb.y+300+i*14);await page.waitForTimeout(16);}await page.mouse.up();await page.waitForTimeout(60);}
await step(.2);r=await ev(()=>({i:tut.i,held:T5.held}));ok(r.i===1&&r.held===0,'a drag of the map: step 2',r);
// 2: ALPHA
await page.click('.tab[data-team="A"]');await step(.2);r=await ev(()=>({i:tut.i,sel:sel.map(u=>u.id),held:T5.held}));ok(r.i===2&&r.sel.join()==='A1,A2'&&r.held===0,'ALPHA: step 3',r);
// 3: the ring behind the container, twice
const C3={x:334,y:781};await look(C3.x,C3.y-60);let p=await pix(C3.x,C3.y);ok(p.on,'the ring behind the container is on the map on screen',p);
await click(p);let g1=await ghosts();await click(p);await step(.1);
let s3=await ev(()=>({sent:T5.sent,held:T5.held,i:tut.i}));let at=await sideAt(g1||[]);
ok(g1&&g1.length===2&&g1.every(g=>g.cov),'the first tap shows two green ghosts (in cover)',{g1,at});
ok(at.length===2&&at.every(q=>q.kind==='container'&&q.S==='S'&&q.d<=14.5),'... against the container, on its side the ring is on (south: the ring is behind it, the guards north)',at);
ok(s3.sent&&s3.sent.length===2&&JSON.stringify(s3.sent.map(q=>[q.id,+q.x.toFixed(1),+q.y.toFixed(1)]))===JSON.stringify(g1.map(q=>[q.id,q.x,q.y]))&&s3.held===0,'the same spot again sends them, to the ghosts it showed; nothing held back',s3);
let w=await walked();ok(w.men.every(m=>m.d<=1.5),'Alpha walked there: each on his ghost',w.men);
r=await until('tut.i===3',5);ok(r.ok,'step 4 (Alpha by the ring, l1NearSpot)',r);
// 4: Reyes's card
await page.locator('.ucard').filter({hasText:'Reyes'}).first().click().catch(async()=>{const h=await page.evaluateHandle(()=>cardOf('A1'));await h.asElement().click();});await page.waitForTimeout(60);await step(.2);
r=await ev(()=>({i:tut.i,sel:sel.map(u=>u.id),held:T5.held}));ok(r.i===4&&r.sel.join()==='A1'&&r.held===0,'Reyes\'s card: step 5',r);
// 5: the ring by the crate, once: one man goes at once
const RS=await ev(()=>({...ROUTE_SPOT}));await look(RS.x,RS.y-60);p=await pix(RS.x,RS.y);ok(p.on,'the ring by the crate is on the map on screen',p);
await ev(()=>{T5.sent=null;});await click(p);await step(.1);
let s5=await ev(()=>({sent:T5.sent,held:T5.held,i:tut.i}));const RS5=s5.sent&&s5.sent[0];
ok(s5.sent&&s5.sent.length===1&&s5.held===0&&s5.i===5,'one tap sends Reyes; step 6',s5);
ok(RS5&&Math.hypot(RS5.x-RS.x,RS5.y-RS.y)<=RS.r,'... to the ring tapped (within its '+RS.r+')',RS5&&{d:+Math.hypot(RS5.x-RS.x,RS5.y-RS.y).toFixed(1)});
// 6: BRAVO, then the other half of the container, twice
await page.click('.tab[data-team="B"]');await step(.2);const MK=await ev(()=>tut.mk&&{...tut.mk});r=await ev(()=>({sel:sel.map(u=>u.id),held:T5.held}));
ok(r.sel.join()==='B1,B2'&&r.held===0&&MK,'BRAVO; the ring on the half of the container Alpha isn\'t in',{r,MK});
await look(MK.x,MK.y-60);p=await pix(MK.x,MK.y);ok(p.on,'the ring is on the map on screen',p);
await ev(()=>{T5.sent=null;});await click(p);g1=await ghosts();await click(p);await step(.1);
let s6=await ev(()=>({sent:T5.sent,held:T5.held}));at=await sideAt(g1||[]);
ok(g1&&g1.length===2&&g1.every(g=>g.cov)&&at.every(q=>q.kind==='container'&&q.S==='S'&&q.d<=14.5),'two green ghosts against the container\'s south side',{g1,at});
ok(s6.sent&&s6.sent.length===2&&s6.held===0,'the same spot again sends them; nothing held back',s6);
ok(g1&&g1.every(g=>Math.hypot(g.x-MK.x,g.y-MK.y)<50),'... by the ring (within 50: the step\'s own rule)',g1&&g1.map(g=>+Math.hypot(g.x-MK.x,g.y-MK.y).toFixed(1)));
w=await walked();ok(w.men.every(m=>m.d<=1.5),'Bravo walked there: each on his ghost',w.men);
r=await until('tut.i===6',5);ok(r.ok,'step 7, stay hidden',r);
// 7: the notice: a tap on the bubble carries on
await page.click('#tut');await step(.2);r=await ev(()=>({i:tut.i,camp:tut.campDone,held:T5.held}));ok(r.i===7&&r.camp&&r.held===0,'the notice tapped: the boot camp done',r);

/* ---------- B: the tips that send men to a ring ---------- */
// a notice that comes up on the way (a guard seen) is tapped through, as a player does
const notice=async()=>{const n=await ev(()=>tut.tip&&tut.ack?tut.tip.k:null);if(n){await page.click('#tut');await step(.1);}return n;};
const tipUp=async(k,max)=>{for(let i=0;i<(max||20)*2;i++){const t=await ev(()=>tut.tip&&tut.tip.k);if(t===k)return true;if(t&&await notice())continue;await step(.5);}return false;};
// the takedown: Reyes alone (his card), the ring behind the shed guard, then the guard
ok(await tipUp('tkmove',30),'the takedown tip: Reyes to the ring behind the guard by the shed');
if(!(await ev(()=>sel.length===1&&sel[0].id==='A1'))){if(!(await ev(()=>cardUp(cardOf('A1'))))){await page.click('.tab[data-team="A"]');await step(.1);}   // (Bravo's cards are up: ALPHA, then his card, as the tip's glow says)
  const h=await page.evaluateHandle(()=>cardOf('A1'));await h.asElement().click();await page.waitForTimeout(60);await step(.1);}
r=await ev(()=>({sel:sel.map(u=>u.id),held:T5.held}));ok(r.sel.join()==='A1'&&r.held===0,'Reyes alone, by the ALPHA tab and his card; nothing held back',r);
const TK=await ev(()=>({...TK_SPOT}));await look(TK.x,TK.y-40);p=await pix(TK.x,TK.y);ok(p.on,'the ring is on the map on screen',p);
await ev(()=>{T5.sent=null;});await click(p);await step(.1);
let sTK=await ev(()=>({sent:T5.sent,held:T5.held,tip:tut.tip&&tut.tip.k}));
ok(sTK.sent&&sTK.sent.length===1&&sTK.held===0&&Math.hypot(sTK.sent[0].x-TK.x,sTK.sent[0].y-TK.y)<=TK.r,'one tap: Reyes goes to the ring tapped; nothing held back',sTK);
w=await walked();ok(w.men.every(m=>m.d<=1.5),'he ends on it',w.men);
ok(await tipUp('tk',10),'the next tip: tap the guard');
{const e=await ev(()=>{const e=enemies.find(q=>canTakedown(sel[0],q));return e&&{x:e.x+e.lx,y:e.y+e.ly,h:8+(e.elev||0)};});await look(e.x,e.y-30);p=await pix(e.x,e.y,e.h);await click(p);}
await step(.1);r=await ev(()=>({tk:players.some(q=>q.tk),held:T5.held}));ok(r.tk&&r.held===0,'the guard tapped: the takedown under way',r);
r=await until('L1.fence.every(beaten)',20);ok(r.ok,'the shed guard down',r);
// the gate: ALPHA, the ring by the gate twice, then one guard and the other
ok(await tipUp('volmove',30),'the silent shots tip: ALPHA to the ring by the gate');
await page.click('.tab[data-team="A"]');await step(.1);
const VS=await ev(()=>({...VOL_SPOT}));await look(VS.x,VS.y-40);p=await pix(VS.x,VS.y);ok(p.on,'the ring is on the map on screen',p);
await ev(()=>{T5.sent=null;});await click(p);g1=await ghosts();await click(p);await step(.1);
let sV=await ev(()=>({sent:T5.sent,held:T5.held}));at=await sideAt(g1||[]);
ok(g1&&g1.length===2&&sV.sent&&sV.sent.length===2&&sV.held===0,'two ghosts, then the same spot sends them; nothing held back',{g1,at,sV});
ok(g1&&g1.every(g=>Math.hypot(g.x-VS.x,g.y-VS.y)<60),'... by the ring (the tip\'s own 60)',g1&&g1.map(g=>+Math.hypot(g.x-VS.x,g.y-VS.y).toFixed(1)));
w=await walked();ok(w.men.every(m=>m.d<=1.5),'Alpha ends on the ghosts',w.men);
ok(await tipUp('volley',10),'the next tip: tap one guard, then the other');
for(let k=0;k<2;k++){const e=await ev(()=>{const e=L1.gate.find(q=>!beaten(q)&&canQuiet(sel,q)&&!players.some(p=>p.silent&&p.silent.e===q));return e&&{x:e.x+e.lx,y:e.y+e.ly,h:8+(e.elev||0)};});if(!e)break;await look(e.x,e.y-30);p=await pix(e.x,e.y,e.h);await click(p);await step(.15);}
r=await until('L1.gate.every(beaten)',20);let rv=await ev(()=>({held:T5.held,alerted:enemies.filter(e=>e.alerted&&!beaten(e)).length,contact}));ok(r.ok&&rv.held===0,'both gate guards down, nothing held back',Object.assign(r,rv));
// the yard: ALL, the ring by the sandbags twice
ok(await tipUp('yardmove',30),'the yard tip: ALL to the ring by the sandbags');
await page.click('#allBtn');await step(.1);
const YS=await ev(()=>({...YARD_SPOT}));await look(YS.x,YS.y-40);p=await pix(YS.x,YS.y);ok(p.on,'the ring is on the map on screen',p);
await ev(()=>{T5.sent=null;});await click(p);g1=await ghosts();await click(p);await step(.1);
let sY=await ev(()=>({sent:T5.sent,held:T5.held}));at=await sideAt(g1||[]);
ok(g1&&g1.length===4&&sY.sent&&sY.sent.length===4&&sY.held===0,'four ghosts, then the same spot sends them; nothing held back',{g1,at,sY});
ok(g1&&g1.every(g=>Math.hypot(g.x-YS.x,g.y-YS.y)<75),'... by the ring (the tip\'s own 75)',g1&&g1.map(g=>+Math.hypot(g.x-YS.x,g.y-YS.y).toFixed(1)));
ok(g1&&g1.every(g=>g.cov),'... all four in cover behind the sandbags (green ghosts)',g1);
// (the fight's own tips are not about placing: said already, and the yard's guards taken out by the test once the men are there)
await ev(()=>{for(const k of['suppress','nade','contact','down'])tut.said.add(k);});
w=await walked();ok(w.men.every(m=>m.d<=1.5),'everyone ends on his ghost',w.men);
await ev(()=>{for(const e of enemies)if(!e.dead&&!beaten(e))silentKill(e,players[0]);});
// the checkpoint: ALL, a tap inside the medic ring twice
r=await until('l1.yardClear&&tut.tip&&tut.tip.k==="cp"',20);ok(r.ok,'the yard clear: the checkpoint tip',r);
const Z=await ev(()=>HQ_ZONES.filter(z=>z.k==='med').map(z=>({x:z.x,y:z.y,r:z.r}))[0]);ok(!!Z,'the medic ring is down',Z);
if(!(await ev(()=>sel.length===players.filter(alive).length)))await page.click('#allBtn');await step(.1);   // (ALL again while all are picked would put them down)
await look(Z.x,Z.y-40);p=await pix(Z.x+Z.r*.3,Z.y+Z.r*.3);ok(p.on,'the ring is on the map on screen',p);
await ev(()=>{T5.sent=null;});await click(p);g1=await ghosts();const d1=await ev(([sx,sy])=>{const w=toW(sx,sy);return{pv:preview&&{x:+preview.x.toFixed(1),y:+preview.y.toFixed(1),n:preview.as&&preview.as.length},sel:sel.map(u=>u.id),mode,w:w&&w.map(v=>+v.toFixed(1)),zone:!!(w&&zoneAt(w[0],w[1])),sent:!!T5.sent};},[p.sx,p.sy]);
if(!(await ev(()=>!!T5.sent)))await click(p);await step(.1);
let sC=await ev(()=>({sent:T5.sent,held:T5.held,tip:tut.tip&&tut.tip.k,pv:!!preview}));sC.first=d1;sC.g1=g1;
ok(sC.sent&&sC.sent.length===4&&sC.held===0&&sC.sent.every(q=>Math.hypot(q.x-Z.x,q.y-Z.y)<=Z.r),'everyone sent into the ring, round the station; nothing held back',sC);
w=await walked();ok(w.men.every(m=>m.d<=1.5),'everyone ends on his place in it',w.men);
r=await ev(()=>({said:[...tut.said],tip:tut.tip&&tut.tip.k,held:T5.held,log:T5.log}));
ok(['tkmove','tk','volmove','volley','yardmove','cp'].every(k=>r.said.includes(k))&&r.tip!=='cp'&&r.held===0,'every ring tip came up and was done; the lock held nothing back all the way',r);
ok(errors.length===0,'no errors',errors.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');process.exitCode=fails?1:0;   // (a failure fails the run, as the other tests' exit does)
}finally{await b.close();srv.close();}
})();
