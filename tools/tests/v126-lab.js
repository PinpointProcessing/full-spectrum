// v126, the lab under Depot 9 (lab.js through interior.js). node tools/tests/v126-lab.js [port] [OUT]
//  A  the big map: THE LAB at the lift in the stores; everyone in its area and down they go (MAPID 'in', the floor 'LB'): bright
//     white light, six of theirs (five with shotguns, a hall pair walking), the intel, three journals, three guns; every room reachable
//  B  a shotgun hurts close up; the intel taken (the objective crossed off); a journal read in the talk panel; the
//     Marksman taken: his own gun on his back, its rarity colour on his card. Since v134 the ledger and the armory are
//     written when the squad comes up (C), not when a thing is touched: tools/tests/v134-rules.js, section 12
//  C  THE STORES at the lab's lift: back up by the lift on the big map, the hint and the objective; the loadout screen offers the
//     Marksman in its colour
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9720,OUT=process.argv[3],ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
await ev(()=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true,power:true}));localStorage.removeItem('warehouseYard.armory.v1');location.reload();});await page.waitForTimeout(1500);
await ev(()=>{window.requestAnimationFrame=w=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(53);});
const step=(secs)=>ev(s=>{for(let i=0;i<Math.round(s*30);i++)update(1/30);hud();},secs);
const until=(cond,max)=>ev(([c,m])=>{const f=new Function('return ('+c+')');let n=0;while(!f()&&n<m*30){update(1/30);n++;}hud();return{ok:f(),t:+(n/30).toFixed(1)};},[cond,max||30]);
const shot=async(n,cam)=>{if(!OUT)return;await ev(c=>{if(c){camT={x:c[0],z:c[1]};zoom=c[2];clampCam();}updateCamera();render();drawOverlay();hud();},cam||null);await page.waitForTimeout(400);await ev(()=>{render();drawOverlay();});await page.screenshot({path:`${OUT}/${n}.png`});};
const fadeWait=async()=>{await page.waitForTimeout(500);await ev(()=>{const el=$('#fade');el.classList.remove('on');el.hidden=true;fading=false;});};

/* ---------- A ---------- */
await ev(()=>startLevel3());await until('!landing',30);await step(.5);
let r=await ev(()=>{for(const e of enemies)if(e.grp===4)silentKill(e,players[0]);players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});return gatherZone().filter(g=>g.key==='lab').map(g=>({t:g.title,ready:g.ready}));});
ok(r.length===1&&r[0].t==='THE LAB'&&r[0].ready,'THE LAB at the lift, everyone in its area',r);
await shot('lab-lift',[650,-590,3]);
await ev(()=>gatherZone().find(g=>g.key==='lab').fn());await fadeWait();
r=await ev(()=>({map:MAPID,floor:curFloor,lamps:lamps.length,hemi:IN.lights.hemi.intensity,en:enemies.length,sg:enemies.filter(e=>e.weapon==='shotgun').length,walk:enemies.filter(e=>e.route).length,
  acts:actsHere().map(a=>a.id),up:players.filter(p=>!p.offMap&&p.y>180&&p.y<300).length}));
ok(r.map==='in'&&r.floor==='LB'&&r.up===4,'down in the lab, all four in the lift room',r);
ok(r.lamps>=14&&r.hemi>.35,'bright: lamps in every room and hall, a strong ambient',{l:r.lamps,h:r.hemi});   // (.62 until v129, when the lab's light came down to .42 with greyer tiles: it was a blank white screen)
ok(r.en===6&&r.sg===5&&r.walk===2,'six of theirs: five shotguns, a hall pair walking',r);
ok(['intel','doc-brandt','doc-chamber','doc-lazarus','gun-m4mk2','gun-sgsd','gun-dmr'].every(k=>r.acts.includes(k)),'the intel, three journals, three guns',r.acts);
r=await ev(()=>{const p=players[0],out={};for(const a of actsHere()){const pa=findPath(p.x,p.y,a.x,a.y+(a.standY||0));out[a.id]=!!pa;}return out;});
ok(Object.values(r).every(Boolean),'every one of them reachable from the lift',r);
await shot('lab-overview',[500,360,1.6]);
await shot('lab-archive',[760,220,3.4]);

/* ---------- B ---------- */
r=await ev(()=>{const e=enemies.find(e=>e.weapon==='shotgun'&&/security/.test(e.note||''));const p=players.find(q=>q.id==='B1');p.x=e.x;p.y=e.y+60;p.path=[];const hp0=p.hp;alertOne(e,{x:p.x,y:p.y},false);startContact(null,false,{x:p.x,y:p.y});
  for(let i=0;i<120;i++)update(1/30);return{hp0,hp:Math.round(p.hp),d:Math.round(hyp(p.x-e.x,p.y-e.y))};});
ok(r.hp<r.hp0,'a shotgun close up hurts',r);
await ev(()=>{for(const e of enemies)if(!e.dead)silentKill(e,players[0]);for(const p of players){p.hp=100;p.downed=false;p.sup=0;}contact=false;clearTeams();});
r=await ev(()=>{const a=ACTS.find(a=>a.id==='intel');const u=players[0];u.x=a.x;u.y=a.y+20;u.path=[];sel=[u];orderUse(a);for(let i=0;i<8*30&&!lab.intel;i++)update(1/30);hud();
  return{intel:lab.intel,stored:!!JSON.parse(localStorage.getItem('warehouseYard.ops.v1')).intel,obj:$('#obj').innerHTML};});
ok(r.intel&&!r.stored&&/class="done[^"]*">Optional/.test(r.obj),'the intel taken: crossed off (on the ledger once they are back up)',{i:r.intel,s:r.stored});
r=await ev(()=>{const a=ACTS.find(a=>a.id==='doc-lazarus');const u=players[1];u.x=a.x;u.y=a.y-16;u.path=[];sel=[u];orderUse(a);for(let i=0;i<3*30&&!talk.on;i++)update(1/30);return{talk:talk.on,lines:talk.q.map(l=>l.text)};});
ok(r.talk&&r.lines.some(t=>/BAY C/.test(t))&&r.lines.some(t=>/do NOT open/i.test(t)),'a journal read in the talk panel',r.lines);
await shot('lab-journal',[655,560,3]);
await ev(()=>talkEnd());
r=await ev(()=>{const a=ACTS.find(a=>a.id==='gun-dmr');const u=players[2];u.x=a.x;u.y=a.y-16;u.path=[];sel=[u];orderUse(a);for(let i=0;i<4*30&&u.weapon!=='dmr';i++)update(1/30);hud();buildCards();
  updateCards();const c=u.card&&u.card.gun.querySelector('b');return{w:u.weapon,w2:u.weapon2,arm:labArmory(),col:c&&c.style.color,txt:c&&c.textContent,fig:u.m&&u.m.fig&&u.m.fig.key};});
ok(r.w==='dmr'&&r.w2&&!r.arm.includes('dmr')&&/245|f5b82e/i.test(r.col||''),'the Marksman taken: his gun on his back, gold on his card (in the armory once they are back up)',r);

/* ---------- C ---------- */
r=await ev(()=>{players.forEach((p,i)=>{p.x=130+i*30;p.y=230;p.path=[];});const g=gatherZone().find(g=>g.key==='labout');return g&&{t:g.title,ready:g.ready};});
ok(r&&r.t==='THE STORES'&&r.ready,'THE STORES at the lab\'s lift, everyone in',r);
await ev(()=>gatherZone().find(g=>g.key==='labout').fn());await fadeWait();
r=await ev(()=>({map:MAPID,at:players.map(p=>inZone(p,LAB_LIFT)),hint:objHint(),obj:$('#obj').textContent}));
ok(r.map==='out'&&r.at.every(Boolean),'back up in the stores, by the lift',r.at);
{const k=await ev(()=>({stored:!!JSON.parse(localStorage.getItem('warehouseYard.ops.v1')).intel,arm:labArmory()}));ok(k.stored&&k.arm.includes('dmr'),'up with it: the intel on the ledger, the Marksman in the armory',k);}
ok(/Optional/.test(r.obj),'the objective box still there',r.obj);
r=await ev(()=>{showEquip(()=>{},'test');return[...document.querySelectorAll('#equip button[data-v="dmr"]')].map(b=>b.getAttribute('style'));});
ok(r.length>=1&&/f5b82e/i.test(r[0]),'the loadout screen offers the Marksman in gold',r);
ok(errors.length===0,'no page errors',errors.slice(0,4));
}catch(e){console.log('FAIL threw',e.stack);fails++;}
console.log(fails?`FAILED ${fails}`:'ALL OK');await b.close();srv.close();})();
