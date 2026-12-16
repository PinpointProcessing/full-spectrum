// v140, Operation Nightfall as one mission (ops.js, depot.js, hud.js, progress.js). node tools/tests/v140-mission.js [port] [sections] [OUT]
//  1  the start card: one target and two optional ones, no Kilo Relay or Hollis Station button; Start by a real click: the loadout
//     (Operation Nightfall · Depot 9), Deploy by a real click, the landing; no tutorial bubble, nothing locked
//  2  ashore: the camera's tour in real time (the building, the radio tower, the power station, back to the squad), a card at each
//     stop; with the frame loop stopped it never leaves its first stop
//  3  a touch on the map during the tour: skipped, the view back on the squad, the card gone
//  4  the objective box: one line, a list of five with the two optional ones; the arrows at the screen's edge after a tap on it,
//     for the optional targets too, fewer as each is done, none once the line's blown
//  5  the alarm after the blast: the tower standing, backup in a minute; the tower down, no backup and the card says so
//  6  the ending: lit when they leave, dark where the train stops (every lamp off), the talk, the report naming the optional
//     targets, its button back to the start card, the button there reading Play it again, and Start again from there
//  7  the failure screen's tip by where the squad fell: the station, the compound
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9741,ONLY=process.argv[3]&&process.argv[3]!=='all'?process.argv[3].split(','):null,OUT=process.argv[4],ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:390,h:844});const ev=(f,a)=>page.evaluate(f,a);
const KEYS=['warehouseYard.save.v3','warehouseYard.armory.v1','warehouseYard.loadout.v1','warehouseYard.classes.v1','warehouseYard.squad.v1','warehouseYard.ops.v1','warehouseYard.kept.v1'];
// (loop: leave the frame loop running, for what has to be seen in real time)
const fresh=async(ls,seed,loop)=>{
  await ev(([K,ls])=>{for(const k of K)localStorage.removeItem(k);for(const[k,v]of Object.entries(ls||{}))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));location.reload();},[KEYS,ls||{}]);
  await page.waitForTimeout(1500);
  await ev(([s,loop])=>{if(!loop)window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(s);},[seed||73,!!loop]);
};
const calm=()=>{for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}};
const step=(secs)=>ev(s=>{for(let i=0;i<Math.round(s*30);i++){for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}update(1/30);}hud();},secs);
const until=(cond,max)=>ev(([c,m])=>{const f=new Function('return ('+c+')');let n=0;while(!f()&&n<m*30){for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}update(1/30);n++;}hud();return{ok:!!f(),t:+(n/30).toFixed(1)};},[cond,max||30]);
const shot=async n=>{if(!OUT)return;await ev(()=>{updateCamera();render(1/30,simT);drawOverlay(1/30,simT);hud();});await page.waitForTimeout(350);await ev(()=>{render(1/30,simT);drawOverlay(1/30,simT);});await page.screenshot({path:`${OUT}/${n}.png`});};
const S={};const sec=(id,name,fn)=>{S[id]={name,fn};};
let r;

sec('1','the start card, the loadout, the landing',async()=>{
  await fresh();
  r=await ev(()=>{const li=[...document.querySelectorAll('#intro .intro-ops li')];const vis=id=>{const e=$(id);return!!e&&!e.hidden&&e.offsetParent!==null;};
    return{intro:!$('#intro').hidden,state,rows:li.map(l=>l.className+': '+l.querySelector('b').textContent),btn:$('#opsBtn').textContent,l1:vis('#l1Btn'),l2:vis('#l2Btn'),cont:vis('#continueBtn'),
      wide:li.every(l=>l.scrollWidth<=l.clientWidth+1),txt:$('#intro .card').textContent};});
  ok(r.intro&&r.state==='intro'&&r.rows.length===3&&/^main: Depot 9/.test(r.rows[0])&&/^opt: Optional · radio tower/.test(r.rows[1])&&/^opt: Optional · power station/.test(r.rows[2]),'the card: Depot 9 and two optional targets',r.rows);
  ok(r.btn==='Start the mission'&&!r.l1&&!r.l2&&!r.cont&&r.wide,'one Start button; no Kilo Relay, Hollis Station or Continue',{btn:r.btn,l1:r.l1,l2:r.l2,cont:r.cont,wide:r.wide});
  ok(!/Communications\.|Power supply\.|three targets|teaches you the controls/.test(r.txt),'nothing left about three missions or a tutorial');
  await shot('1-card');
  await ev(()=>{const c=$('#intro .card');c.scrollTop=c.scrollHeight;});await page.click('#opsBtn');await page.waitForTimeout(400);
  r=await ev(()=>({state,eq:!$('#equip').hidden,next:$('#eqNext').textContent,intro:$('#intro').hidden,ops:!!$('#ops')&&!$('#ops').hidden,rows:document.querySelectorAll('#eqRows > *').length}));
  ok(r.state==='equip'&&r.eq&&r.intro&&!r.ops&&/Operation Nightfall · Depot 9/.test(r.next)&&r.rows>=4,'Start: the loadout, no operations map',r);
  await shot('1-loadout');
  await page.click('#eqGo');await page.waitForTimeout(500);
  r=await ev(()=>({state,LEVEL,MAPID,landing:!!landing,W,tut:typeof tut!=='undefined'&&tut.on,bubble:!$('#tut').hidden,n:players.length}));
  ok(r.state==='play'&&r.LEVEL===3&&r.MAPID==='out'&&r.landing&&r.W===1550&&!r.tut&&!r.bubble&&r.n===4,'Deploy: Depot 9\'s landing on the wide map, no tutorial',r);
  r=await until('!landing',30);const q=await ev(()=>({lit:lamps.filter(l=>!l.fire).every(l=>!l.off),comms:outage&&outage.comms,lights:outage&&outage.lights,allow:typeof tutAllows!=='function'||tutAllows('tab','A'),scout:typeof L1!=='undefined'&&L1&&!!L1.scout&&MAPID==='l1'}));
  ok(r.ok&&q.lit&&q.comms&&q.lights&&q.allow&&!q.scout,'ashore: lit, radios working, nothing held back, no scout',{...r,...q});
});

sec('2','the tour ashore',async()=>{
  await fresh();await ev(()=>startLevel3());r=await until('!landing',30);
  r=await ev(()=>({tour:!!dep.tour,i:dep.tour&&dep.tour.i,pan:camPan&&[Math.round(camPan.to.x),Math.round(camPan.to.z)],card:!$('#notice').hidden&&$('#notice b').textContent,back:dep.tour&&[Math.round(dep.tour.back.x),Math.round(dep.tour.back.z)],sq:[Math.round(players[0].x),Math.round(players[0].y)]}));
  ok(r.tour&&r.i===0&&r.pan&&r.pan[0]===390&&r.pan[1]===-560&&/Depot 9 · the production line/.test(r.card||''),'it starts at the building with its card',r);
  const back=r.back;
  // (the frame loop is stopped: nothing moves by itself)
  await page.waitForTimeout(1200);r=await ev(()=>({i:dep.tour&&dep.tour.i,t:dep.tour&&dep.tour.t}));ok(r.i===0&&r.t===0,'with the frame loop stopped it stays at its first stop',r);
  // (stepped by hand in real-time steps, as main.js's frame does: depTourTick then panTick)
  const run=(secs)=>ev(s=>{const n=Math.round(s*30);for(let i=0;i<n;i++){depTourTick(1/30);panTick(1/30);}return{i:dep.tour?dep.tour.i:null,t:dep.tour?+dep.tour.t.toFixed(2):null,cam:[Math.round(camT.x),Math.round(camT.z)],zoom:+zoom.toFixed(2),pan:!!camPan,card:!$('#notice').hidden&&$('#notice b').textContent,text:!$('#notice').hidden&&$('#notice span')&&$('#notice span').textContent};},secs);
  r=await run(2.9);ok(r.i===0&&r.cam[0]===390&&r.cam[1]===-560&&r.zoom===1.6,'2.9 s: on the building',r);await shot('2-depot');
  r=await run(1.8);ok(r.i===1&&Math.abs(r.cam[0]-1330)<3&&Math.abs(r.cam[1]+540)<3&&/Optional · the radio tower/.test(r.card||'')&&/backup/.test(r.text||''),'4.7 s: on the radio tower, its card',r);await shot('2-tower');
  r=await run(3.0);ok(r.i===2&&Math.abs(r.cam[0]-1285)<3&&Math.abs(r.cam[1]-590)<3&&/Optional · the power station/.test(r.card||'')&&/dark/.test(r.text||''),'7.7 s: on the power station, its card',r);await shot('2-station');
  r=await run(3.0);ok(r.i===null&&!r.pan&&Math.abs(r.cam[0]-back[0])<3&&Math.abs(r.cam[1]-back[1])<3,'10.7 s: back on the squad, the tour over',{...r,back});
  r=await ev(()=>({vis:players.every(p=>{const[sx,sy]=toS(p.x,p.y,4);return sx>0&&sy>0&&sx<cw&&sy<ch;})}));ok(r.vis,'all four on screen again',r);
});

sec('3','a touch skips the tour',async()=>{
  await fresh();await ev(()=>startLevel3());await until('!landing',30);
  await ev(()=>{for(let i=0;i<Math.round(4.6*30);i++){depTourTick(1/30);panTick(1/30);}});
  r=await ev(()=>({i:dep.tour&&dep.tour.i,cam:[Math.round(camT.x),Math.round(camT.z)],back:[Math.round(dep.tour.back.x),Math.round(dep.tour.back.z)],bz:dep.tour.back.zoom}));
  ok(r.i===1&&r.cam[0]>1200,'4.6 s in, the view is over at the tower',r);const back=r.back,bz=r.bz;
  const box=await page.evaluate(()=>{const c=ov.getBoundingClientRect();return{x:c.left+c.width/2,y:c.top+c.height*.45};});
  await ev(()=>{select(players.filter(p=>p.team==='A'));window.__ta=0;const f=tapAssign;tapAssign=function(){window.__ta++;return f.apply(this,arguments);};});
  await page.mouse.move(box.x,box.y);await page.mouse.down();await page.waitForTimeout(60);
  r=await ev(()=>{depTourTick(1/30);panTick(1/30);return{tour:!!dep.tour,pan:!!camPan,cam:[Math.round(camT.x),Math.round(camT.z)],zoom,card:!$('#notice').hidden};});
  await page.mouse.up();await page.waitForTimeout(60);
  const t1=await ev(()=>({ta:window.__ta,pv:!!preview}));
  await page.mouse.down();await page.mouse.up();await page.waitForTimeout(60);const t2=await ev(()=>({ta:window.__ta,pv:!!preview}));
  ok(t1.ta===0&&!t1.pv&&t2.ta>=1&&t2.pv,'with men picked, the tap of the touch that ended it is no order; the next tap is',{t1,t2});
  ok(!r.tour&&!r.pan&&Math.abs(r.cam[0]-back[0])<3&&Math.abs(r.cam[1]-back[1])<3&&Math.abs(r.zoom-bz)<.01&&!r.card,'a touch: the tour over, the view back on the squad, the card gone',{...r,back});
  r=await ev(()=>{for(let i=0;i<Math.round(8*30);i++){depTourTick(1/30);panTick(1/30);}return{tour:!!dep.tour,cam:[Math.round(camT.x),Math.round(camT.z)],card:!$('#notice').hidden};});
  ok(!r.tour&&Math.abs(r.cam[0]-back[0])<40&&!r.card,'and it stays over: 8 s on, no more stops',r);
  // a new game in the middle of one starts it afresh
  await ev(()=>startLevel3());await until('!landing',30);await ev(()=>{for(let i=0;i<Math.round(4.6*30);i++){depTourTick(1/30);panTick(1/30);}});
  await ev(()=>startLevel3());r=await ev(()=>({tour:dep.tour}));ok(r.tour===null,'a new game drops a tour in progress',r);
  await until('!landing',30);r=await ev(()=>({i:dep.tour&&dep.tour.i,t:dep.tour&&dep.tour.t}));ok(r.i===0&&r.t===0,'and starts its own',r);
});

sec('4','the objective box and the arrows',async()=>{
  await fresh();await ev(()=>startLevel3());await until('!landing',30);await ev(()=>{dep.tour=null;camPan=null;$('#notice').hidden=true;updateObjUI();hud();});
  r=await ev(()=>({b:$('#obj b').textContent,now:$('#obj span').textContent,list:[...document.querySelectorAll('#obj ol li')].map(l=>l.textContent),open:$('#obj').classList.contains('open')}));
  ok(/Objective 1\/2/.test(r.b)&&/Plant C4 \(0\/2\)/.test(r.now)&&r.list.length===5&&r.list.some(t=>/power/i.test(t))&&r.list.some(t=>/radio tower/i.test(t))&&!r.open,'one line, and a list of five with the two optional targets',r);
  // (the arrows: counted by the pills they draw; the frame loop is stopped, so the overlay is drawn by hand)
  await ev(()=>{window.__pills=[];const p0=pillAt;window.__p0=p0;pillAt=function(t){window.__pills.push(String(t));return p0.apply(this,arguments);};
    window.__draw=()=>{window.__pills=[];updateCamera();drawOverlay(1/30,simT);return window.__pills.filter(t=>/ m$/.test(t));};});
  r=await ev(()=>__draw());ok(r.length===0,'no names at the screen\'s edge before a tap',r);
  await page.click('#obj');r=await ev(()=>({open:$('#obj').classList.contains('open'),pills:__draw(),tg:siteTargets().map(t=>t.n)}));
  ok(r.open&&r.pills.length===3&&r.pills.some(t=>/^MOTORS/.test(t))&&r.pills.some(t=>/^RADIO TOWER/.test(t))&&r.pills.some(t=>/^POWER/.test(t)),'a tap on the box: the list, and three arrows with names and distances',r);
  await shot('4-arrows');
  r=await ev(()=>{pwrCut(players[0]);objPingT=performance.now();return{pills:__draw(),tg:siteTargets().map(t=>t.n)};});ok(r.tg.length===1&&r.tg[0]==='RADIO TOWER'&&!r.pills.some(t=>/^POWER/.test(t)),'the power cut: its arrow gone',r);
  r=await ev(()=>{twrDown();objPingT=performance.now();return{pills:__draw(),tg:siteTargets().length,list:[...document.querySelectorAll('#obj ol li')].map(l=>(l.classList.contains('done')?'[x] ':'[ ] ')+l.textContent)};});
  ok(r.tg===0&&r.pills.length===1&&r.list.filter(t=>/^\[x\]/.test(t)).length===2,'the tower down: one arrow left, both optional lines struck',r);
  r=await ev(()=>{objPingT=-1e9;return __draw();});ok(r.length===0,'5 s after the tap they fade (none without it)',r);
  await ev(()=>{pillAt=window.__p0;});
});

sec('5','the alarm after the blast',async()=>{
  const blow=async(down)=>{
    await fresh();await ev(()=>startLevel3());await until('!landing',30);
    await ev(d=>{dep.tour=null;camPan=null;for(const e of enemies)if(!e.dead)e.stunT=1e9;if(d)twrDown(true);players.forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];});
      for(const s of DEP_C4){const a=ACTS.find(a=>a.depC4===s.k);c4Set(players[0],a.c4);}for(let k=0;k<5;k++)update(1/30);depDetonate();for(let k=0;k<4*30;k++)update(1/30);hud();},down);
    return ev(()=>({alarm:dep.alarmT>0,backup:dep.backup&&{left:Math.round(dep.backup.at-simT)},comms:outage.comms,title:$('#notice b')&&$('#notice b').textContent,text:$('#notice span')&&$('#notice span').textContent,chip:$('#outChip').hidden?null:$('#outChip').textContent,hint:depHint(),why:(gatherZone().find(g=>g.key==='train')||{}).why||null}));
  };
  r=await blow(false);ok(r.alarm&&r.backup&&r.backup.left>50&&r.backup.left<=60&&r.comms&&r.title==='Their alarm is ringing'&&/Backup is on its way\."$/.test(r.text)&&/^Backup · 0:5/.test(r.chip||'')&&/a minute out/.test(r.hint)&&!r.why,'the tower standing: backup in a minute, the chip counting, the train open',r);
  r=await blow(true);ok(r.alarm&&!r.backup&&!r.comms&&r.title==='Their alarm is ringing'&&/It isn't: the tower is down/.test(r.text)&&!/^Backup/.test(r.chip||'')&&/nobody outside hears it/.test(r.hint)&&!r.why,'the tower down: no backup, the card and the hint say so, the train open',r);
  r=await ev(()=>{for(let k=0;k<70*30;k++){for(const e of enemies)if(!e.dead)e.stunT=1e9;update(1/30);}return{n:enemies.filter(e=>/^B6/.test(e.id)).length,reinf:!!reinf};});ok(r.n===0&&!r.reinf,'70 s on: nobody came',r);
});

sec('6','the ending and the report',async()=>{
  await fresh();await ev(()=>startLevel3());await until('!landing',30);
  await ev(()=>{dep.tour=null;camPan=null;for(const e of enemies)if(!e.dead)e.stunT=1e9;twrDown(true);players.forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];});
    for(const s of DEP_C4){const a=ACTS.find(a=>a.depC4===s.k);c4Set(players[0],a.c4);}for(let k=0;k<5;k++)update(1/30);depDetonate();for(let k=0;k<4*30;k++)update(1/30);players.forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];});});
  r=await ev(()=>({lit:lamps.filter(l=>!l.fire).every(l=>!l.off),beam:!!(SITE_M.beam&&SITE_M.beam.visible),ready:(gatherZone().find(g=>g.key==='train')||{}).ready}));ok(r.lit&&r.ready,'leaving a lit base (the power never cut)',r);
  await ev(()=>gatherZone().find(g=>g.key==='train').fn());await step(.5);
  r=await until('dep.ride.faded',15);ok(r.ok,'the train pulls out',r);await page.waitForTimeout(700);
  await ev(()=>{const el=$('#fade');el.classList.remove('on');el.hidden=true;fading=false;});
  r=await ev(()=>({ph:dep.ride.ph,shift:Math.round(dep.ride.shift),dark:lamps.filter(l=>!l.fire).every(l=>l.off),en:enemies.length,cine:document.body.classList.contains('depcine'),beam:!!(SITE_M.beam&&SITE_M.beam.visible),pool:!!(SITE_M.pool&&SITE_M.pool.visible),
    cam:[Math.round(camT.x),Math.round(camT.z)],arrows:siteTargets().length}));
  ok(r.ph==='talk'&&r.shift===260&&r.dark&&r.en===0&&r.cine&&!r.beam&&!r.pool&&r.arrows===0,'stopped: every lamp off, no searchlight, their men gone, the HUD hidden',r);
  await step(3);await shot('6-talk');
  r=await until('dep.ride.ph==="end"',70);ok(r.ok,'the talk, the knocks',r);await step(2.5);await shot('6-door');
  r=await until('state==="end"',60);ok(r.ok,'Mission complete',r);
  await page.waitForTimeout(2900);
  r=await ev(()=>({aar:!$('#aar').hidden,sum:$('#aarSum').textContent,btn:$('#aarBtn').textContent,wh:ops.wh}));
  ok(r.aar&&/^Operation Nightfall · Depot 9: the production line is destroyed/.test(r.sum)&&/Optional targets: the radio tower is down; the power stayed on\./.test(r.sum)&&r.btn==='Back to the start'&&r.wh,'the report names the optional targets; its button goes back to the start',r);
  await shot('6-report');
  await ev(()=>{const c=$('#aar .card')||$('#aar');c.scrollTop=c.scrollHeight;});await page.click('#aarBtn');await page.waitForTimeout(200);
  r=await ev(()=>({state,intro:!$('#intro').hidden,aar:$('#aar').hidden,ops:!!$('#ops')&&!$('#ops').hidden,btn:$('#opsBtn').textContent,cont:!$('#continueBtn').hidden,cls:classesOpen()}));
  ok(r.state==='intro'&&r.intro&&r.aar&&!r.ops&&r.btn==='Play it again'&&!r.cont&&r.cls,'back on the start card: Play it again, nothing to continue, classes open',r);
  await ev(()=>{const c=$('#intro .card');c.scrollTop=c.scrollHeight;});await page.click('#opsBtn');await page.waitForTimeout(300);await page.click('#eqGo');await page.waitForTimeout(400);
  r=await ev(()=>({state,landing:!!landing,mast:SITE_M.mast&&SITE_M.mast.mesh&&+SITE_M.mast.mesh.rotation.z.toFixed(2),down:twr.down,cut:pwr.cut,blown:dep.blown,lit:lamps.filter(l=>!l.fire).every(l=>!l.off),train:objs.filter(o=>o.kind==='tcar').every(o=>!(o.depShift)),en:enemies.length}));
  ok(r.state==='play'&&r.landing&&r.mast===0&&!r.down&&!r.cut&&!r.blown&&r.lit&&r.train,'played again: the mast standing, the lights on, the line whole, the train back',r);
});

sec('7','the failure tips east of the old edge',async()=>{
  await fresh();await ev(()=>startLevel3());await until('!landing',30);
  r=await ev(()=>{const at=(x,y)=>{players.forEach((p,i)=>{p.x=x+i*10;p.y=y;});return depFailTip();};
    return{st:at(1250,600),tw:at(1300,-520),gate:at(1440,-270),cont:at(1200,-60),old:at(300,-100),wh:at(300,600)};});
  ok(/power station is optional/.test(r.st)&&/radio tower is optional/.test(r.tw)&&r.gate===''&&r.cont===''&&/containers are for hiding/.test(r.old)&&r.wh===null,'the station, the compound, nothing for the east gate and containers, the old ones as before',r);
});

for(const[id,s]of Object.entries(S)){if(ONLY&&!ONLY.includes(id))continue;console.log(`\n== ${id}  ${s.name}`);const f0=fails;try{await s.fn();}catch(e){ok(false,'section threw: '+e.message.split('\n')[0]);}if(errors.length){ok(false,'page errors',errors.slice(0,4));errors.length=0;}}
console.log(fails?`\n${fails} FAILED`:'\nALL OK');
}finally{await b.close();srv.close();}
process.exit(fails?1:0);
})();
