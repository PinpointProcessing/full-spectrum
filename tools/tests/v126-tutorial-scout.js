// v126, the Tutorial's scout (Bryan, after v125: "Tutorial: the scout is alive, dying: his last words are to take out the radio
// tower and to be careful, 'there is a real evil out there'. His sniper rifle still to take.")
// Run from the repo root: node tools/tests/v126-tutorial-scout.js [port]
//  A  with the tutorial's tips, by real taps and clicks: the yard cleared (its guards killed by the test), the checkpoint tip, the
//     scout tip (he's alive, SCOUT · DYING), one man sent to him by a tap, his last words in the talk panel clicked through, he
//     dies, the man with him takes the rifle by himself (since v130: no tap, no rifle tip), the RPG tip, the radio tower brought
//     down by Hayes's RPG, the helicopter, Mission complete
//  B  tips off: one man moved up beside him (not a tap on him) starts the talk; Skip; he goes for the rifle by himself; sent
//     somewhere else first, the rifle waits for a tap as it used to, and a tap takes it; the hint line
//  C  before the yard's guards are down nothing happens beside him; the tower already down changes his line; Try again mid-talk
const {chromium}=require('playwright');const path=require('path');
const HARNESS=process.env.HARNESS||'/tmp/claude-0/-home-user-full-spectrum/06534f05-c23e-508f-8c0c-c1774a77e081/scratchpad/harness.js';
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9710,ROOT=process.env.REPO||path.resolve(__dirname,'../..');
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(77);});
const step=(secs)=>ev(s=>{for(let i=0;i<Math.round(s*30);i++)update(1/30);hud();},secs);
const until=(cond,max)=>ev(([c,m])=>{const f=new Function('return ('+c+')');let n=0;while(!f()&&n<m*30){update(1/30);n++;}hud();return{ok:f(),t:+(n/30).toFixed(1)};},[cond,max||30]);
// a real tap on a world point (the camera's own maths: toS, the overlay's place on the page)
const tapW=async(x,y)=>{const p=await ev(([x,y])=>{const[sx,sy]=toS(x,y);const r=ov.getBoundingClientRect();return[r.left+sx,r.top+sy];},[x,y]);await page.mouse.click(p[0],p[1]);await page.waitForTimeout(60);return p;};
const clickCard=async id=>{const h=await page.evaluateHandle(id=>cardOf(id),id);await h.asElement().click();await page.waitForTimeout(60);};
// the level's guards down (not what this test is about) and the squad at the yard's west side
const clearYard=()=>ev(()=>{for(const e of enemies)if(!e.dead)silentKill(e,players[0]);
  players.forEach((p,i)=>{const s=[[200,340],[226,344],[250,338],[214,366]][i];p.x=s[0];p.y=s[1];p.path=[];});
  camT={x:320,z:300};zoom=2.4;clampCam();updateCamera();});   // (the view over the yard and the hut, as the player would have it)

/* ---------- A: with the tips, by real input ---------- */
await ev(()=>startLevel1());await page.waitForTimeout(300);
let r=await until('!heli&&tut.on',40);ok(r.ok,'the helicopter in and the tutorial on',r);
r=await ev(()=>{const s=L1.scout;return{st:figState(s),dead:!!s.dead,downed:!!s.downed,crit:!!s.critical,w:s.weapon,acts:actsHere().filter(a=>a.id==='scout').map(a=>a.label),hint:(tut.i=TUT_STEPS.length,tut.campDone=true,l1Hint())};});
r.rifle=await ev(()=>!!(L1.rifle&&L1.rifle.parent));ok(r.st==='boat'&&!r.dead&&r.rifle&&!r.w,'the scout sits in the hut on a chair, alive, his rifle leaning by the door',r);
ok(!r.acts.length,'no ring on him while the yard\'s guards are up',r.acts);
await ev(()=>{for(const k of['seen','tkmove','tk','volmove','volley','yardmove','suppress','nade','contact','down'])tut.said.add(k);});
await clearYard();
r=await until('l1.yardClear&&tut.tip&&tut.tip.k==="cp"',10);ok(r.ok,'the yard clear: the checkpoint tip',r);
await page.click('#allBtn');await tapW(180,244);await tapW(180,244);await step(.1);   // (a group move: the ghosts, then the same spot again to go)
r=await ev(()=>({sel:sel.length,tip:tut.tip&&tut.tip.k,going:players.filter(p=>p.path.length).length}));
ok(r.sel===4&&r.tip!=='cp'&&r.going>=3,'ALL tapped into the medic ring by real taps: the checkpoint tip done',r);
r=await until('tut.tip&&tut.tip.k==="scout"',12);
const tipA=await ev(()=>({k:tut.tip&&tut.tip.k,text:$('#tut').textContent,shown:!$('#tut').hidden,mark:tut.tip&&tut.tip.mark&&tut.tip.mark.label,acts:actsHere().filter(a=>a.id==='scout').map(a=>a.label),words:!!l1.words,
  near:Math.min(...players.map(p=>hyp(p.x-L1.scout.x,p.y-L1.scout.y)))|0}));
ok(r.ok&&/still alive/.test(tipA.text)&&tipA.shown&&tipA.mark==='TAP HIM','the scout tip: he\'s still alive, tap him',tipA);
ok(tipA.acts.includes('SCOUT · DYING')&&!tipA.words,'his ring reads SCOUT · DYING; nobody near him yet, no words',tipA);
// the lock: a tap on open ground is held back
let before=await ev(()=>players.map(p=>p.path.length));
await tapW(560,250);
r=await ev(()=>({paths:players.map(p=>p.path.length),nudge:tut.nudgeT>0,tip:tut.tip&&tut.tip.k}));
ok(r.tip==='scout'&&r.nudge&&!r.paths.some((n,i)=>n&&!before[i]),'the tip holds back a tap on open ground ("Do this first")',r);
// one man: Kowalski's card, then a tap on the scout
const L1S0=await ev(()=>({...L1_SCOUT})),L1R0=await ev(()=>({...L1_RIFLE}));
await clickCard('A2');
r=await ev(()=>sel.map(u=>u.id));ok(r.length===1&&r[0]==='A2','Kowalski\'s card picks him alone',r);
await tapW(L1S0.x,L1S0.y);
r=await ev(()=>({go:useGos.map(g=>g.u.id+':'+g.a.id),tip:tut.tip&&tut.tip.k,label:actsHere().filter(a=>a.id==='scout').map(a=>a.label)}));
ok(r.go.includes('A2:scout'),'a tap on the scout sends Kowalski to him',r);
r=await until('!!l1.words',25);
const W=await ev(()=>({u:l1.words&&l1.words.u.id,talk:talk.on,shown:!$('#talk').hidden,name:$('#talk .tk-name').textContent,q:talk.q.map(l=>(l.who.id)+': '+l.text),
  tip:tut.tip&&tut.tip.k,bubble:!$('#tut').hidden,pan:camPan&&camPan.to,d:hyp(players[1].x-L1.scout.x,players[1].y-L1.scout.y)|0}));
ok(r.ok&&W.u==='A2'&&W.talk&&W.shown&&/Scout/.test(W.name),'Kowalski gets to him: the talk panel opens with the scout speaking',W);
ok(W.q.length===5&&W.q[1].startsWith('A2:')&&/radio tower/i.test(W.q[2])&&/Grab my rifle/.test(W.q[3])&&/There is a real evil out there\.$/.test(W.q[4]),'his last words: the radio tower, his rifle, and "There is a real evil out there."',W.q);
ok(W.pan&&Math.abs(W.pan.x-L1S0.x)<1&&Math.abs(W.pan.z-(L1S0.y+24))<1,'the camera closes in on him',W.pan);
r=await until('!players[1].path.length',10);
r=await ev(()=>({st:figState(players[1]),d:hyp(players[1].x-L1.scout.x,players[1].y-L1.scout.y)|0,tip:tut.tip&&tut.tip.k,scout:figState(L1.scout),hint:l1Hint()}));
ok(r.st==='kneelwork'&&r.d<26,'Kowalski kneels at his side',r);
await step(6);
r=await ev(()=>({tip:tut.tip&&tut.tip.k,talk:talk.on,scout:figState(L1.scout),hint:l1Hint(),slow:tutSlow()}));
ok(!r.tip&&r.talk&&r.scout==='boat'&&r.hint===''&&!r.slow,'six seconds on: no tip over his words, no hint, full speed, he\'s still with them',r);
// a picture of it (for the eye: not checked)
await ev(()=>{camPan=null;camT={x:360,z:286};zoom=frameZoom(150,110);clampCam();updateCamera();render(.03,simT);drawOverlay(.03,simT);hud();});await page.waitForTimeout(400);await ev(()=>{render(.03,simT);drawOverlay(.03,simT);});
if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'scout-talk.png')});
// click through: each click shows the rest of the line, the next goes on (a tap anywhere on the map goes to the panel, not an order)
const seen=[];before=await ev(()=>players.map(p=>p.path.length));
for(let k=0;k<20;k++){
  const s=await ev(()=>talk.on?{n:$('#talk .tk-name').textContent,t:talk.full}:null);if(!s)break;
  if(!seen.length||seen[seen.length-1].t!==s.t)seen.push(s);
  if(k%2)await tapW(300,320);else await page.click('#talk .tk-box');await page.waitForTimeout(80);
}
r=await ev(()=>players.map(p=>useOf(p)?0:p.path.length));   // (not Kowalski's own walk to the rifle, which starts as the talk ends)
ok(seen.length===5&&seen.every((s,i)=>(i===1?/A2/:/Scout/).test(s.n)),'five lines clicked through, his and Kowalski\'s, in order',seen);
ok(!r.some((n,i)=>n&&!before[i]),'taps on the map while he talks gave nobody an order',r);
const D=await ev(()=>({talk:talk.on,shown:!$('#talk').hidden,dead:!!L1.scout.dead,st:figState(L1.scout),gone:l1.scoutDead,banner:$('#banner').textContent,
  said:callouts.some(c=>/He’s gone/.test(c.text)),work:players[1].work,go:useGos.map(g=>g.u.id+':'+g.a.id),hint:l1Hint(),pan:camPan&&camPan.to,w:!!(L1.rifle&&L1.rifle.parent),up:l1.scoutUp}));
ok(!D.talk&&!D.shown&&D.dead&&D.st==='boat'&&D.gone,'the talk over, the scout dies in his chair',D);
ok(/The scout is gone\. Kowalski takes his sniper rifle\./.test(D.banner)&&D.said&&!D.work,'"The scout is gone. Kowalski takes his sniper rifle." and his "He\'s gone.", up off his knee',D);
ok(D.go.includes('A2:rifle')&&D.w&&!D.up&&/Kowalski is taking his sniper rifle/.test(D.hint),'Kowalski goes for the rifle by himself, nobody tapped it; the hint says so',D);
ok(D.pan&&Math.abs(D.pan.x-360)>1,'the camera goes back to where it was',D.pan);
// (since v130, Bryan: "Can the sniper be automatically picked up by the unit talking to the dying scout?") no tap, no rifle tip
r=await ev(()=>{let n=0;const tips=[];while(!l1.scoutUp&&n<300){update(1/30);n++;if(tut.tip&&!tips.includes(tut.tip.k))tips.push(tut.tip.k);}hud();
  return{up:l1.scoutUp,t:+(n/30).toFixed(1),tips,k2:players[1].weapon,k2b:players[1].weapon2,sw:L1.scout.weapon,wall:!!(L1.rifle&&L1.rifle.parent),banner:$('#banner').textContent,
    d:hyp(players[1].x-L1_RIFLE.x,players[1].y-L1_RIFLE.y)|0,go:useGos.length,sel:sel.map(u=>u.id)};});
ok(r.up&&r.t<6&&r.k2==='sniper'&&r.k2b&&!r.sw&&!r.wall&&!r.go&&/Kowalski has the scout's sniper rifle/.test(r.banner),'a moment later he has it, his own on his back, the wall bare, with no tap',r);
ok(!r.tips.includes('rifle'),'no rifle tip came up meanwhile',r.tips);
// on to the tower and the boat (the level still winnable)
r=await until('tut.tip&&tut.tip.k==="rpg"',6);ok(r.ok,'the RPG tip',r);
await page.click('.tab[data-team="B"]');
const spec=await page.evaluateHandle(()=>cardOf('B1').querySelector('.uc-spec'));await spec.asElement().click();await page.waitForTimeout(60);
r=await ev(()=>mode);ok(r==='rpg','Hayes\'s RPG readied from his card',r);
await tapW(480,190);
r=await until('l1.relayDown',40);ok(r.ok,'the radio tower down',r);
await page.waitForTimeout(2600);   // (l1Exfil on a real-time timeout)
r=await ev(()=>({ex:l1.exfil,pick:!!l1.pick,g:gatherZone().filter(g=>g.key==='boat').map(g=>g.title)}));ok(r.ex&&r.pick&&r.g[0]==='HELICOPTER','the helicopter comes to the landing zone by the tower',r);
await ev(()=>{camT={x:600,z:200};clampCam();updateCamera();});
await page.click('#allBtn').catch(()=>{});
await tapW(560,200);
r=await until('l1.won',60);ok(r.ok,'everyone to the landing zone and aboard: Mission complete',r);
ok(!errors.length,'no page errors (A)',errors.slice(0,3));
await page.close();

/* ---------- B and C: tips off ---------- */
const P2=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1`,{w:390,h:760});const p2=P2.page,ev2=(f,a)=>p2.evaluate(f,a);
await ev2(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(91);startLevel1(true);tutStop();});
// C: before the yard's guards are down, nothing beside him
r=await ev2(()=>{const a=players[0];a.x=346;a.y=284;a.path=[];for(const e of enemies){e.eye={r:1,cone:.1};}for(let i=0;i<45;i++)update(1/30);
  return{words:!!l1.words,talk:talk.on,acts:actsHere().filter(x=>x.id==='scout').map(x=>x.label),can:scoutCanTalk(),alerted:enemies.some(e=>e.alerted)};});
ok(!r.words&&!r.talk&&!r.acts.length&&!r.can,'beside him with the yard\'s guards up: no words, no ring',r);
// the tower already down: his line says so
r=await ev2(()=>{l1.relayDown=true;const L=scoutLines(players[0]).map(l=>l.text);l1.relayDown=false;return L;});
ok(/you got it/.test(r[2])&&/real evil/.test(r[4]),'with the tower already down he says so',r);
// B: the guards down; a man walked up beside him (a move, not a tap on him) starts it
await ev2(()=>{for(const e of enemies)if(!e.dead)silentKill(e,players[0]);players.forEach((p,i)=>{const s=[[200,340],[226,344],[250,338],[214,366]][i];p.x=s[0];p.y=s[1];p.path=[];});for(let i=0;i<90;i++)update(1/30);hud();});
const tap2=async(x,y)=>{const p=await ev2(([x,y])=>{camT={x:370,z:240};zoom=3;clampCam();updateCamera();const[sx,sy]=toS(x,y);const r=ov.getBoundingClientRect();return[r.left+sx,r.top+sy];},[x,y]);await p2.mouse.click(p[0],p[1]);await p2.waitForTimeout(60);};
await p2.click('.tab[data-team="B"]');const c2=await p2.evaluateHandle(()=>cardOf('B2'));await c2.asElement().click();await p2.waitForTimeout(60);
r=await ev2(()=>({sel:sel.map(u=>u.id),words:!!l1.words,hint:l1Hint()}));
ok(r.sel.join()==='B2'&&!r.words&&/still alive/.test(r.hint),'tips off: Okafor alone; the hint says the scout\'s still alive',r);
await tap2(352,215);
r=await ev2(()=>({go:players[3].path.length>0,use:useGos.length}));ok(r.go&&!r.use,'a tap beside him (not on him) moves Okafor there',r);
r=await ev2(()=>{let n=0;while(!l1.words&&n<600){update(1/30);n++;}hud();return{words:!!l1.words,u:l1.words&&l1.words.u.id,t:n/30,d:hyp(players[3].x-L1.scout.x,players[3].y-L1.scout.y)|0,talk:talk.on};});
ok(r.words&&r.u==='B2'&&r.talk&&r.d<=45,'walking up to him starts his last words, with Okafor',r);
await p2.click('#talk .tk-skip');await p2.waitForTimeout(60);
r=await ev2(()=>({talk:talk.on,dead:!!L1.scout.dead,go:useGos.map(g=>g.u.id+':'+g.a.id),hint:l1Hint(),work:players[3].work,banner:$('#banner').textContent}));
ok(!r.talk&&r.dead&&r.go.includes('B2:rifle')&&/Okafor is taking his sniper rifle/.test(r.hint)&&/Okafor takes his sniper rifle/.test(r.banner)&&!r.work,'Skip: he dies, and Okafor goes for the rifle by himself',r);
// sent somewhere else before he has it (Okafor picked again, the talk cleared the selection, and a real tap on open ground): the
// rifle waits for a tap
await p2.click('.tab[data-team="B"]');{const c=await p2.evaluateHandle(()=>cardOf('B2'));await c.asElement().click();await p2.waitForTimeout(60);}
const away=await ev2(()=>{for(let y=330;y<=380;y+=10)for(let x=280;x<=340;x+=10)if(isFree(x,y,12)&&!players.some(p=>hyp(p.x-x,p.y-y)<30)&&!actAt(x,y)&&!zoneAt(x,y))return[x,y];return null;});
const tapC=async(x,y)=>{const p=await ev2(([x,y])=>{camPan=null;camT={x,z:y};zoom=3;clampCam();updateCamera();const[sx,sy]=toS(x,y);const r=ov.getBoundingClientRect();return[r.left+sx,r.top+sy];},[x,y]);await p2.mouse.click(p[0],p[1]);await p2.waitForTimeout(60);};
await tapC(away[0],away[1]);
r=await ev2(()=>{for(let i=0;i<20;i++)update(1/30);hud();const e=players[3].path[players[3].path.length-1];
  return{go:useGos.map(g=>g.u.id+':'+g.a.id),up:l1.scoutUp,acts:actsHere().filter(a=>a.id==='rifle').map(a=>a.label),hint:l1Hint(),to:e?[e.x|0,e.y|0]:null,w:!!(L1.rifle&&L1.rifle.parent),gun:players[3].weapon};});
ok(!r.go.length&&!r.up&&r.to&&r.w&&r.gun!=='sniper'&&r.acts.includes('SNIPER RIFLE · TAKE IT')&&/tap it to take it/.test(r.hint),'another order on the way calls it off: the rifle still leans there, to be tapped',{away,...r});
await tapC(402,232);   // (L1_RIFLE)
r=await ev2(()=>{const go=useGos.map(g=>g.u.id+':'+g.a.id);let n=0;while(!l1.scoutUp&&n<600){update(1/30);n++;}hud();return{go,up:l1.scoutUp,t:+(n/30).toFixed(1),gun:players[3].weapon,gun2:players[3].weapon2,w:!!(L1.rifle&&L1.rifle.parent)};});
ok(r.go.includes('B2:rifle')&&r.up&&r.gun==='sniper'&&r.gun2&&!r.w,'a tap on the rifle and Okafor takes it after all',r);
// Try again in the middle of his words: all put back
await ev2(()=>{startLevel1(true);tutStop();for(const e of enemies)if(!e.dead)silentKill(e,players[0]);const a=players[0];a.x=360;a.y=214;a.path=[];for(let i=0;i<10;i++)update(1/30);});
r=await ev2(()=>({words:!!l1.words,talk:talk.on}));ok(r.words&&r.talk,'a man beside him once the guards are down: the words start',r);
r=await ev2(()=>{const u=l1.words.u;startLevel1(true);return{talk:talk.on,shown:!$('#talk').hidden,words:!!l1.words,scout:figState(L1.scout),acts:actsHere().length};});
ok(!r.talk&&!r.shown&&!r.words&&r.scout==='boat','Try again mid-talk: the panel gone, the scout dying again',r);
ok(!P2.errors.length,'no page errors (B, C)',P2.errors.slice(0,3));
}catch(e){console.log('FAIL exception',e&&e.stack||e);fails++;}
await b.close();srv.close();
console.log(fails?`FAILED ${fails}`:'ALL OK');process.exit(fails?1:0);
})();
