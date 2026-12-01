// v126, C4 at Kilo Relay's radio tower (c4.js; the rework, docs/rework-draft.md: the depot's production line needs it, so the
// first mission teaches it). Run from the repo root: node tools/tests/v126-c4.js [port]
//  A  tips off: TOWER · PLANT C4 at its foot; Reyes picked from his card and the place tapped: he walks up, sets it (3 s),
//     runs clear on his own; it counts down and goes off; the tower down, Reyes unhurt, the boat next
//  B  with the tips: the tower's tip lets the C4 through (a tap on it isn't held back), and the tip's done once it's set
//  C  the RPG still brings it down; nothing to plant once it's down; a Try again starts with no charge
const {chromium}=require('playwright');const path=require('path');
const HARNESS=process.env.HARNESS||'/tmp/claude-0/-home-user-full-spectrum/06534f05-c23e-508f-8c0c-c1774a77e081/scratchpad/harness.js';
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9712,ROOT=process.env.REPO||path.resolve(__dirname,'../..');
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(31);});
const step=(secs)=>ev(s=>{for(let i=0;i<Math.round(s*30);i++)update(1/30);hud();},secs);
const until=(cond,max)=>ev(([c,m])=>{const f=new Function('return ('+c+')');let n=0;while(!f()&&n<m*30){update(1/30);n++;}hud();return{ok:f(),t:+(n/30).toFixed(1)};},[cond,max||30]);
const tapW=async(x,y)=>{const p=await ev(([x,y])=>{const[sx,sy]=toS(x,y);const r=ov.getBoundingClientRect();return[r.left+sx,r.top+sy];},[x,y]);await page.mouse.click(p[0],p[1]);await page.waitForTimeout(60);return p;};
const clickCard=async id=>{await page.click(`.tab[data-team="${id[0]}"]`);await page.waitForTimeout(60);const h=await page.evaluateHandle(id=>cardOf(id),id);await h.asElement().click();await page.waitForTimeout(60);};
const setup=async(tips)=>{await ev(()=>startLevel1());await page.waitForTimeout(300);await until('!heli',40);
  await ev(t=>{if(!t){tutStop();tut.on=false;}for(const e of enemies)if(!e.dead)silentKill(e,players[0]);
    const R=L1.relay;players.forEach((p,i)=>{p.x=R.x-60+i*14;p.y=R.y+R.h+70;p.path=[];});
    camT={x:R.x,z:R.y+40};zoom=2.6;clampCam();updateCamera();},tips);await step(.2);};

/* ---------- A ---------- */
await setup(false);
let r=await ev(()=>{const a=ACTS.find(a=>a.id==='c4-relay');return a&&{label:a.label,avail:a.avail(),x:a.x,y:a.y,free:isFree(a.x,a.y)};});
ok(r&&r.avail&&/PLANT C4/.test(r.label),'the tower has TOWER · PLANT C4 at its foot',r);
await clickCard('A1');await tapW(r.x,r.y);
r=await ev(()=>({go:useGos.map(g=>g.u.id+':'+g.a.id),sel:sel.map(u=>u.id)}));ok(r.go.includes('A1:c4-relay'),'Reyes picked from his card, the place tapped: he goes to set it',r);
r=await until('c4s.length>0',15);ok(r.ok,'he sets it',r);
r=await ev(()=>{const u=players[0],c=c4s[0];return{left:+(c.at-simT).toFixed(1),run:u.gaitForce,path:u.path.length,label:actsHere().filter(a=>a.id==='c4-relay'&&a.avail()).length};});
ok(r.left>7&&r.run==='run'&&r.path>0&&r.label===0,'it counts down from 8, he runs clear by himself, nothing more to plant',r);
r=await ev(()=>{const R=L1.relay;const hp=players.map(p=>p.hp);for(let i=0;i<9*30&&!l1.relayDown;i++)update(1/30);hud();return{down:l1.relayDown,hp0:hp,hp:players.map(p=>p.hp),d:Math.round(hyp(players[0].x-(R.x+R.w/2),players[0].y-(R.y+R.h)))};});
ok(r.down,'it goes off: the radio tower is down',r);
ok(r.hp.every((h,i)=>h===r.hp0[i])&&r.d>=70,'Reyes and the others standing by clear of it and unhurt',r);
await page.waitForTimeout(2600);r=await until('l1.exfil',5);ok(r.ok,'back to the boat',r);

/* ---------- B ---------- */
await setup(true);
await ev(()=>{tut.i=TUT_STEPS.length;tut.campDone=true;for(const k of['seen','tkmove','tk','volmove','volley','yardmove','suppress','nade','contact','down','cp','scout','rifle'])tut.said.add(k);l1.scoutUp=true;l1.scoutDead=true;});
r=await until('tut.tip&&tut.tip.k==="rpg"',12);ok(r.ok,'the tower tip comes up',r);
r=await ev(()=>document.querySelector('#tut').textContent);ok(/PLANT C4/.test(r),'its words say plant C4 (or the RPG)',r);
const a=await ev(()=>{const a=ACTS.find(a=>a.id==='c4-relay');return{x:a.x,y:a.y};});
await clickCard('B2');await tapW(a.x,a.y);
r=await ev(()=>({go:useGos.map(g=>g.u.id+':'+g.a.id),nudge:document.querySelector('#tut').classList.contains('nudge')}));ok(r.go.includes('B2:c4-relay'),'a tap on the C4 goes through the tip\'s lock',r);
r=await until('c4s.length>0',15);await step(1);r=await ev(()=>({set:c4s.length,tip:tut.tip&&tut.tip.k}));ok(r.set===1&&r.tip!=='rpg','set: the tip done',r);
r=await until('l1.relayDown',10);ok(r.ok,'down',r);

/* ---------- C ---------- */
await setup(false);
await clickCard('B1');await ev(()=>{const u=players.find(p=>p.id==='B1');u.x=L1.relay.x-140;u.y=L1.relay.y+L1.relay.h+40;});
r=await ev(()=>{const u=players.find(p=>p.id==='B1');return u.spec;});ok(r==='rpg','Hayes has the RPG',r);
await (await page.evaluateHandle(()=>cardOf('B1').querySelector('.uc-spec'))).asElement().click();await page.waitForTimeout(60);
await tapW(await ev(()=>L1.relay.x+L1.relay.w/2),await ev(()=>L1.relay.y+L1.relay.h/2));
r=await until('l1.relayDown',12);ok(r.ok,'the RPG still brings it down',r);
r=await ev(()=>({avail:ACTS.find(a=>a.id==='c4-relay').avail(),c4:c4s.length}));ok(!r.avail&&!r.c4,'nothing to plant once it\'s down',r);
await setup(false);await clickCard('A2');await tapW(await ev(()=>ACTS.find(a=>a.id==='c4-relay').x),await ev(()=>ACTS.find(a=>a.id==='c4-relay').y));await until('c4s.length>0',15);
await ev(()=>{startLevel1(true);});await page.waitForTimeout(300);
r=await ev(()=>({c4:c4s.length,avail:ACTS.find(a=>a.id==='c4-relay').avail(),down:l1.relayDown}));ok(!r.c4&&r.avail&&!r.down,'Try again: no charge left over, the tower up, C4 to plant',r);
ok(errors.length===0,'no page errors',errors.slice(0,4));
}catch(e){console.log('FAIL threw',e.stack);fails++;}
console.log(fails?`FAILED ${fails}`:'ALL OK');await b.close();srv.close();})();
