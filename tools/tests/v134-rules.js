// v134, the rules fixes after the gameplay audit (Operation Nightfall: Kilo Relay, Hollis Station, Depot 9, its lab and train).
// node tools/tests/v134-rules.js [port] [only]      (only: sections to run, e.g. 1,4,9; all of them without it)
//  1  a checkpoint saved after Depot 9's line is blown (or after the lab) keeps the line's (the lab's) checkpoint: an area
//     cleared later never hides it, and a Continue has the line wrecked (the lab's finds and the set charge kept)
//  2  losing inside the lab: after a Retry from the last save and after a new game THE LAB can be gone into again, and the
//     first time down after a new game is a first time
//  3  makeAssign round a point beside a chain-link fence (Kilo Relay's, Hollis Station's): nobody is given a spot across it that is
//     a long walk round; a spot across a run of sandbags (a vault) and a tap by the gate still work. (Written for a tap on v134;
//     since v135 a tap goes through combat.js's tapAssign, whose own same-side rules v135-place.js judges, and makeAssign places the
//     team going with a man on a job and a man's way back to the group: escort, retTick. This section calls makeAssign itself.)
//  4  DETONATE from the platform and TRAIN at once: the train waits until the line has gone up; the chain, their alarm, the
//     backup's minute and the line's checkpoint all happen, and then they board
//  5  gunners, posts, the tower's sniper and the gun jeep stand down after an alarm with nobody seen: unaware again, jumpy,
//     facing the way they were posted; the chip and the ring clear, the jeep drives on, the searchlight sweeps; a gunner who
//     still sees someone stays alerted; Hollis Station's gate gunner stands down too, but not after the power cut
//  6  after DETONATE: the garrison stays alerted while the alarm is going; their backup comes into the building and hunts
//     there, no two of them on one spot; down in the lab the backup's clock stops and its chip is hidden; with comms cut
//     Lockdown sends nobody, and once the alarm is back it does
//  7  DETONATE's "too close" warning counts every blast of the chain (the four stations and the two missile racks), not just
//     the two charges: a man beside a rack is named and nothing blows until the second tap; clear of all of it, no warning
//  8  a checkpoint keeps each man's kills, best streak, revives, grenades, captures and times downed and the mission's clock:
//     a Continue (or a Retry) has them as they stood at the save, the report pays for them, and a save without them reads as zero
//  9  the train's ending with one man left: with the intel he opens the cold car alone, the thing comes at him and he shoots it
//     himself (it threw: nobody was left to be its target); every ending with 1, 2, 3 and 4 men runs to the report
// 10  a fire order a hidden man could not carry out ("Too far. Move me closer.") is dropped: on his next plain move he does not
//     open fire by himself; a plain move while hidden is only a move, Clear calls off a line he was walking to; in a fight an
//     order on a man is still kept through a move, and a fire order he can carry out still fires
// 11  every silenced gun follows the silencer's rules: the M4 SD Mk II and the Shotgun SD have SILENT SHOT, fire and suppress
//     quietly while the silencer lasts, wear it (a burst 1, three suppressing shots 1) and are loud once it is gone; the Mk II's
//     lasts half as long again and its tile shows the wear; the Marksman is not silenced and sees as far as the sniper rifle
// 12  the lab's finds: a lab gun picked on the loadout screen is still picked after a reload (and his special item with it); a
//     second lab gun taken never costs a man his own M4 SD; the intel and the guns are banked when the squad comes up from the
//     lab (or wins), not when touched; the objective and the ending go by this run's intel, not the ledger's; coming up after
//     the blast is saved too
// 13  Depot 9's own blasts are the objective, not the squad's noise: the two charges and the chain add nothing to the base's
//     alert and give no team away, the chain's kills go to nobody (a charge's to the man who set it), and the quiet bonus and
//     the "In and out" line go by the alert as it stood when DETONATE was pressed (kept by the line's checkpoint)
// 14  the scout's sniper rifle, carried on into Hollis Station, is still carried when the mission is run again after a failed
//     attempt; started from the operations map's loadout screen it is the loadout's guns
// 15  Kilo Relay's radio tower comes down as the notes say: one blast within 2.5 m, or two anywhere within 6 m; after the first
//     of two the banner says to hit it again, and that is true
// 16  Depot 9's failure screen gives a tip for where the squad fell (the bridge, the containers, the gate line, the hall, the
//     platform, the lab), and the warehouse room's tip only at the warehouse
// 17  a hostile who gave up is nobody's kill: a blast that kills a surrendered man pays no kill and feeds no streak, and a man
//     already zip-tied is left alone by every blast (grenade, rocket, a drum going up), like the scientists; a fighting man
//     beside them is still a kill
// 18  classes after Operation Nightfall: the Headquarters is out of play, so the loadout screen is where a class is picked:
//     PROMOTE for anyone at level 3 once the Weapons Warehouse is done, the picker, one Captain, the class kept and its gear
//     handed out at Deploy; before that the row says when; the picker no longer says a class "adds" a gun everyone can take
// 19  the last man down inside a medic station's ring is not "Squad lost": the ring has him back up 3 s later, so the game waits
//     for that; all four down outside a ring is lost as before, and so is a last man who dies
const {chromium}=require('playwright');const path=require('path');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9700,ONLY=process.argv[3]?process.argv[3].split(','):null,ROOT=process.env.REPO||path.resolve(__dirname,'../..');
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
page.setDefaultTimeout(120000);
// a fresh page: the ledger and anything else in localStorage first (ls: {key:value|null}), the frame loop stopped, a seed
const fresh=async(ls,seed)=>{
  await ev(ls=>{for(const k of['warehouseYard.save.v3','warehouseYard.armory.v1','warehouseYard.loadout.v1','warehouseYard.classes.v1','warehouseYard.squad.v1','warehouseYard.ops.v1','warehouseYard.kept.v1'])localStorage.removeItem(k);
    for(const[k,v]of Object.entries(ls||{})){if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));}location.reload();},ls||{});
  await page.waitForTimeout(1500);
  await ev(s=>{window.requestAnimationFrame=()=>0;window.CALM=false;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(s);},seed||71);
};
// (CALM: nobody of theirs fires or throws while the test steps the game; a stun does nothing to a hostile but lay him down)
const step=(secs)=>ev(s=>{for(let i=0;i<Math.round(s*30);i++){if(window.CALM)for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}update(1/30);}hud();},secs);
const until=(cond,max)=>ev(([c,m])=>{const f=new Function('return ('+c+')');let n=0;while(!f()&&n<m*30){if(window.CALM)for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}update(1/30);n++;}hud();return{ok:!!f(),t:+(n/30).toFixed(1)};},[cond,max||30]);
const fadeWait=async()=>{await page.waitForTimeout(600);await ev(()=>{const el=$('#fade');el.classList.remove('on');el.hidden=true;fading=false;});};
const OPS=(o)=>({'warehouseYard.ops.v1':Object.assign({comms:true,power:true},o||{})});
const depot=async(o,seed,calm)=>{await fresh(OPS(o),seed);await ev(c=>{window.CALM=c;},calm!==false);await ev(()=>startLevel3());await until('!landing',30);await step(.5);};
const saved=()=>ev(()=>JSON.parse(localStorage.getItem('warehouseYard.save.v3')));
const charges=()=>ev(()=>{for(const s of DEP_C4){const a=ACTS.find(a=>a.depC4===s.k);c4Set(players[0],a.c4);}for(let k=0;k<5;k++)update(1/30);});
const S={};const sec=(id,name,fn)=>{S[id]={name,fn};};
let r;const CLS_KITS=3;

/* ---------- 1: the line's checkpoint is not hidden by an area's ---------- */
sec('1','an area cleared after the blast (or after the lab) keeps the later checkpoint',async()=>{
  await depot();
  await ev(()=>{players.forEach((p,i)=>{p.x=520+i*22;p.y=-500;p.path=[];});});await charges();
  await ev(()=>depDetonate());r=await until('dep.alarmT>0',10);let s=await saved();ok(r.ok&&s&&s.stage==='line','the blast, their alarm, the save is the line\'s',{r,stage:s&&s.stage});
  // the gate line's last men fall after the blast: its checkpoint comes, and the save is still the line's
  r=await ev(()=>{for(const e of groups[3]||[])if(!e.dead)silentKill(e,players[0]);for(const s of pendingSpawns.slice())if(s.n===3)pendingSpawns.splice(pendingSpawns.indexOf(s),1);lastNoiseT=simT-9;return{g3:(groups[3]||[]).filter(e=>!e.dead).length};});
  r=await until('finished[3]',20);s=await saved();
  ok(r.ok&&s.stage==='line'&&s.cleared.includes(3)&&s.dep.blown&&s.dep.set.length===2,'the gate line cleared after it: the save still the line\'s, with the area cleared',{r,stage:s.stage,cleared:s.cleared});
  await ev(()=>{players.forEach((p,i)=>{p.x=300+i*20;p.y=-300;});});
  r=await ev(()=>{const c=continueGame();return{c,blown:dep.blown,set:Object.keys(dep.set),alarm:dep.alarmT>=0,wrecked:objs.filter(o=>o.wrecked).length,fin:!!finished[3],btn:!$('#depDet').hidden,obj:$('#obj span').textContent,label:$('#continueBtn').textContent};});
  ok(r.c&&r.blown&&r.set.length===2&&r.alarm&&r.wrecked>0&&r.fin&&!r.btn&&/train/i.test(r.obj),'Continue: the line still blown, the alarm on, the train the objective',r);
  // the lab's checkpoint the same: up from the lab with the intel and one charge set, then an area cleared
  await depot({},73);
  await ev(()=>{for(const e of enemies)if(e.grp===4)silentKill(e,players[0]);const a=ACTS.find(a=>a.depC4==='motors');c4Set(players[0],a.c4);for(let k=0;k<5;k++)update(1/30);players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});});
  await ev(()=>gatherZone().find(g=>g.key==='lab').fn());await fadeWait();
  await ev(()=>{labIntel(players[0]);const z=zoneOf(IN.floors.LB,'exit');players.forEach((p,i)=>{p.x=(z.x0+z.x1)/2+(i-1.5)*14;p.y=(z.y0+z.y1)/2;p.path=[];});});
  await ev(()=>gatherZone().find(g=>g.key==='labout').fn());await fadeWait();await page.waitForTimeout(300);
  s=await saved();ok(s&&s.stage==='lab'&&s.dep.lab.intel,'up from the lab: its checkpoint',{stage:s&&s.stage});
  await ev(()=>{for(const e of groups[2]||[])if(!e.dead)silentKill(e,players[0]);for(const s of pendingSpawns.slice())if(s.n===2)pendingSpawns.splice(pendingSpawns.indexOf(s),1);lastNoiseT=simT-9;});
  r=await until('finished[2]',20);s=await saved();ok(r.ok&&s.stage==='lab'&&s.cleared.includes(2)&&s.dep.lab.intel&&s.dep.set.join()==='motors','the container yard cleared after it: the save still the lab\'s',{r,stage:s.stage,cleared:s.cleared,set:s.dep.set});
  r=await ev(()=>{const c=continueGame();return{c,intel:lab.intel,set:Object.keys(dep.set),c4:c4s.map(c=>c.site.id),fin:!!finished[2],acts:actsHere().filter(a=>a.depC4).map(a=>a.depC4)};});
  ok(r.c&&r.intel&&r.set.join()==='motors'&&r.c4.join()==='c4-motors'&&r.fin&&r.acts.join()==='warheads','Continue: the intel and the set charge kept',r);
});

/* ---------- 2: the lab after a lost fight in it ---------- */
sec('2','lost in the lab: THE LAB opens again after a Retry and after a new game',async()=>{
  const down=async()=>{await ev(()=>{for(const e of enemies)if(e.grp===4)silentKill(e,players[0]);players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});});
    const g=await ev(()=>{const g=gatherZone().find(g=>g.key==='lab');const o={ready:g&&g.ready,why:g&&g.why};if(g)g.fn();return o;});await fadeWait();await page.waitForTimeout(500);return g;};
  await depot();
  await ev(()=>{saveGame('br');});   // (a save to retry from)
  let g=await down();r=await ev(()=>({map:MAPID,in:lab.in,vis:lab.visited}));ok(g.ready&&r.map==='in'&&r.in,'down in the lab',{g,r});
  r=await ev(()=>{for(const p of players)damage(p,999,null);for(let k=0;k<30;k++)update(1/30);return{down:players.every(p=>p.downed||p.dead),end:!!endAt};});ok(r.down&&r.end,'all four down in there: the fight is lost',r);
  await ev(()=>{finish();});r=await ev(()=>({state,retry:!$('#retryBtn').hidden}));ok(r.state==='end'&&r.retry,'Squad lost, Retry from last save offered',r);
  await page.click('#retryBtn');await page.waitForTimeout(300);r=await ev(()=>({map:MAPID,in:lab.in,state}));ok(r.map==='out'&&!r.in&&r.state==='play','Retry: back on the big map, not "in the lab"',r);
  g=await down();r=await ev(()=>({map:MAPID,in:lab.in}));ok(g.ready&&!g.why&&r.map==='in'&&r.in,'THE LAB takes them down again',{g,r});
  // a new game from inside
  await ev(()=>{for(const p of players)damage(p,999,null);for(let k=0;k<30;k++)update(1/30);finish();});
  await ev(()=>startLevel3());await until('!landing',30);await step(.3);
  r=await ev(()=>({map:MAPID,in:lab.in,vis:!!lab.visited}));ok(r.map==='out'&&!r.in&&!r.vis,'a new game: not in the lab, and never been',r);
  g=await down();r=await ev(()=>({map:MAPID,in:lab.in,ban:$('#banner').textContent}));ok(g.ready&&r.map==='in'&&/^The lab\./.test(r.ban),'down again, as a first time',{g,r});
});

/* ---------- 3: a group move beside a fence ---------- */
sec('3','makeAssign beside a fence (the team going with a man on a job, the way back to the group) keeps everyone on that side',async()=>{
  // taps every 3 m along each fence, 1.4 m off it, on both sides in turn; the four bunched 3 m further back on that side
  const sweep=()=>ev(()=>{const out={taps:0,across:0,eg:[],short:0};
    for(const f of objs.filter(o=>o.kind==='fence')){const vert=f.h>f.w,len=vert?f.h:f.w;
      for(const side of[-1,1])for(let a=15;a<len-10;a+=30){
        const tx=vert?(side<0?f.x-14:f.x+f.w+14):f.x+a,ty=vert?f.y+a:(side<0?f.y-14:f.y+f.h+14);
        if(!isFree(tx,ty,8))continue;const bx=vert?tx+side*30:tx,by=vert?ty:ty+side*30;const taken=[];let okp=true;
        for(const p of players){const s=openSpot(bx,by,taken);if(!s||segHitsRect(tx,ty,s.x,s.y,f,0)){okp=false;break;}taken.push(s);Object.assign(p,{x:s.x,y:s.y,path:[]});}
        if(!okp)continue;out.taps++;
        const res=makeAssign(players,tx,ty);if(res.length<players.length)out.short++;
        for(const r of res){if(!segHitsRect(tx,ty,r.x,r.y,f,0))continue;const path=findPath(tx,ty,r.x,r.y,FOOT),walk=path?pathTime(path,tx,ty):1e9,str=hyp(r.x-tx,r.y-ty);
          if(walk>str*2+30){out.across++;if(out.eg.length<3)out.eg.push({tap:[Math.round(tx),Math.round(ty)],to:[Math.round(r.x),Math.round(r.y)],who:r.u.id,str:Math.round(str),walk:Math.round(walk)});}}
      }}
    return out;});
  await fresh();await ev(()=>startLevel1(true));await step(.5);await ev(()=>{if(typeof tutStop==='function')tutStop();for(const e of enemies)e.seen=false;});
  r=await sweep();ok(r.taps>30&&r.across===0,'Kilo Relay: no spot across the fence from the tap',r);
  await fresh();await ev(()=>startLevel2(true));await step(.5);
  r=await sweep();ok(r.taps>100&&r.across===0,'Hollis Station: none there either',r);
  // what must still work: a spot across sandbags (a vault away), and a tap in the gate's gap with men on either side
  await fresh();await ev(()=>startLevel1(true));await step(.5);
  r=await ev(()=>{if(typeof tutStop==='function')tutStop();const sb=objs.filter(o=>o.kind==='sandbag');let n=0,over=0,none=0;
    for(const o of sb){const vert=o.h>o.w;for(const side of[-1,1]){const tx=vert?(side<0?o.x-12:o.x+o.w+12):o.x+o.w/2,ty=vert?o.y+o.h/2:(side<0?o.y-12:o.y+o.h+12);if(!isFree(tx,ty,8))continue;
      const taken=[];for(const p of players){const s=openSpot(vert?tx+side*24:tx,vert?ty:ty+side*24,taken)||{x:tx,y:ty};taken.push(s);Object.assign(p,{x:s.x,y:s.y,path:[]});}
      const res=makeAssign(players,tx,ty);n++;if(res.length<players.length)none++;if(res.some(q=>segHitsRect(tx,ty,q.x,q.y,o,0)))over++;}}
    const g=makeAssign(players,330,604);
    return{n,over,none,gate:g.length,gateY:g.map(q=>Math.round(q.y))};});
  ok(r.n>0&&r.none===0&&r.gate===4,'by sandbags and in the gate everyone still gets a spot',r);
  console.log('     (spots across a run of sandbags, of '+r.n+' taps: '+r.over+')');
});

/* ---------- 4: DETONATE, then TRAIN at once ---------- */
sec('4','the train waits for the line to go up',async()=>{
  await depot();
  await ev(()=>{const z=DEP_RIDE.zone;players.forEach((p,i)=>{p.x=z.x0+20+i*24;p.y=(z.y0+z.y1)/2;p.path=[];});});await charges();
  r=await ev(()=>{depDetonate();const G=depTrainGather(),o={blown:dep.blown,why:G&&G.why,ready:G&&G.ready};exitGo(G);depBoard();for(let k=0;k<3;k++)update(1/30);o.ride=!!dep.ride;o.chain=dep.chain&&dep.chain.length;return o;});
  ok(r.blown&&r.why&&/GOING UP/.test(r.why)&&!r.ride&&r.chain>0,'DETONATE then TRAIN: nobody boards while the line is going up',r);
  r=await until('dep.alarmT>=0',10);const s=await saved();
  const a=await ev(()=>({chain:dep.chain.length,backup:dep.backup&&Math.round(dep.backup.at-simT),comms:outage&&outage.comms,wrecked:objs.filter(o=>o.wrecked).length,why:depTrainGather().why,ready:depTrainGather().ready}));
  ok(r.ok&&r.t>=2&&a.chain===0&&a.backup>=59&&a.comms&&s&&s.stage==='line'&&!a.why&&a.ready,'then every blast of the chain, their alarm, the backup\'s minute, the checkpoint; the train open',{r,a,stage:s&&s.stage});
  r=await ev(()=>{exitGo(depTrainGather());for(let k=0;k<20;k++)update(1/30);return{ride:!!dep.ride};});ok(r.ride,'and now they board',r);
});

/* ---------- 5: posts stand down ---------- */
sec('5','gunners, posts, the sniper and the jeep stand down after a hunt',async()=>{
  await depot({},41,false);
  // everyone at his post, the squad parked at the dock and never seen
  const idle=(secs)=>ev(secs=>{const j=enemies.find(e=>e.veh);let moved=0;for(let i=0;i<30*secs;i++){for(const p of players)p.lastOrder=simT;const a=j&&{x:j.x,y:j.y};update(1/30);if(j)moved+=hyp(j.x-a.x,j.y-a.y);}hud();
    const al=enemies.filter(e=>!e.dead&&e.alerted),h=enemies.find(e=>e.heavy),t=enemies.find(e=>e.onTower);
    return{alerted:al.length,posts:al.filter(e=>e.post||e.gunner).map(e=>e.id),status:$('#status').textContent,ring:+detection().toFixed(2),jeep:Math.round(moved),contact,heavyAng:h&&+h.ang.toFixed(2),towerOff:t&&+Math.abs(t.ang-t.ang0).toFixed(2),jumpy:enemies.filter(e=>!e.dead&&(e.post||e.gunner)).every(e=>e.jumpy)};},secs);
  await idle(34);
  r=await ev(()=>{const P=enemies.filter(e=>!e.dead&&(e.post||e.gunner));const lk={x:480,y:180};for(const e of enemies)if(!e.dead)alertOne(e,lk,false);for(const e of enemies)if(e.radio)e.called=true;setStatus();hud();return{posts:P.map(e=>e.id),status:$('#status').textContent};});
  ok(r.posts.length>=5,'(Depot 9\'s posts: the bridge\'s gunners, the gate line\'s, the sniper, the jeep; all alerted with nobody seen)',r);
  const a=await idle(20);ok(a.posts.length===r.posts.length&&a.jeep<5,'20 s on they are still alerted, the jeep stopped',a);
  const c=await idle(45);ok(c.alerted===0&&c.posts.length===0&&!/hunt/i.test(c.status)&&c.ring<.6&&!c.contact,'65 s on every one of them has stood down: the chip and the ring clear',c);
  const d=await idle(20);ok(d.jeep>200&&d.towerOff<.01&&d.jumpy&&d.heavyAng!==c.heavyAng,'the jeep drives on, the sniper faces his post, the searchlight sweeps, all of them jumpy',d);
  // a gunner who can see one of ours does not stand down
  r=await ev(()=>{const g=enemies.find(e=>e.id==='E20'&&!e.dead);if(!g)return null;alertOne(g,{x:g.x,y:g.y+60},false);const p=players[0];let seen=0;
    for(let i=0;i<30*45;i++){Object.assign(p,{x:g.x,y:g.y+70,path:[],hp:100,downed:false,sup:0});p.lastOrder=simT;g.cool=9;g.hp=100;for(const e of enemies)if(e!==g&&!e.dead){e.cool=9;e.nade=0;}update(1/30);}
    return{alerted:g.alerted,saw:+(simT-g.sawT).toFixed(1)};});
  ok(r&&r.alerted&&r.saw<3,'a gunner with one of ours in front of him stays alerted',r);
  // (merge review, rules-17) suppressing fire and a blast set a man alerted before the alarm goes out, so his alertAt stayed as it was:
  // a post pinned by a man he can't see, or one who lived through a blast, stood down at the next tick. firedOnT (combat.js) keeps him
  r=await ev(()=>{const quiet=()=>{for(const e of enemies)if(!e.dead){Object.assign(e,{alerted:false,aware:0,hunt:null,lkp:null,susp:null,sup:0});e.firedOnT=-99;e.sawT=-99;e.alertAt=-99;}contact=false;clearTeams();};
    const posts=enemies.filter(e=>!e.dead&&(e.post||e.gunner)&&!e.veh&&!e.onTower),p=players[0],w0=p.weapon;p.weapon='hmg';
    let g=null,P=null;
    for(const c of posts){for(let k=0;k<32&&!P;k++)for(const rr of[395,402,410]){const x=c.x+Math.cos(k/32*Math.PI*2)*rr,y=c.y+Math.sin(k/32*Math.PI*2)*rr;if(!isFree(x,y,8))continue;p.x=x;p.y=y;if(fireLine(p,c)&&los(x,y,c.x,c.y)){P={x,y};break;}}if(P){g=c;break;}}
    if(!g){p.weapon=w0;return{none:true};}
    const hold=f=>{for(const q of players){q.lastOrder=simT;if(q!==p){q.x=60;q.y=860;q.path=[];}if(!f||q!==p)q.cool=9;}Object.assign(p,{x:P.x,y:P.y,path:[],hp:100,downed:false,sup:0});g.hp=1000;for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}};
    // pinned: 50 s of an M240's suppressing fire from beyond his sight
    quiet();const sup=[];let shots=0;
    let on=false;for(let i=0;i<30*50;i++){hold(true);if(!p.supT)p.supT={x:g.x,y:g.y};const c0=p.cool;update(1/30);if(p.cool>c0+.1)shots++;on=on||g.alerted;if(on&&i%15===14)sup.push(g.alerted?1:0);}
    p.supT=null;p.x=60;p.y=860;contact=false;clearTeams();const off=[];for(let i=0;i<30*45;i++){hold();p.x=60;p.y=860;update(1/30);if(i%15===14)off.push(g.alerted?1:0);}
    const o={id:g.id,d:Math.round(hyp(P.x-g.x,P.y-g.y)),shots,pinnedAll:sup.every(x=>x),pinnedOff:sup.filter(x=>!x).length,after30:off.slice(0,60).every(x=>x),offAt:off.indexOf(0)<0?null:off.indexOf(0)/2+.5};   // (offAt: when he stood down, from the last shot; anyone else's alarm can alert him again after that, as it should)
    // a blast: an unaware post who lives through a frag is alerted, and stays so
    quiet();p.x=60;p.y=860;let B=null;for(let k=0;k<16&&!B;k++){const x=g.x+Math.cos(k/16*Math.PI*2)*30,y=g.y+Math.sin(k/16*Math.PI*2)*30;if(isFree(x,y,4)&&los(x,y,g.x,g.y))B={x,y};}
    if(B){g.hp=1000;explode(B.x,B.y,p,true);const bl=[];for(let i=0;i<30*45;i++){hold();p.x=60;p.y=860;update(1/30);if(i%15===14)bl.push(g.alerted?1:0);}o.blast30=bl.slice(0,60).every(x=>x);o.blastOff=bl.indexOf(0)<0?null:bl.indexOf(0)/2+.5;}
    p.weapon=w0;return o;});
  ok(r&&!r.none&&r.shots>40&&r.pinnedAll,'a post pinned by an M240 he can\'t see stays alerted while the fire lasts (it stood down and came back twice a second)',r);
  ok(r&&r.after30&&r.offAt>=36&&r.offAt<=40,'... and LOST_T+HUNT_T after the last shot he stands down',r);
  ok(r&&r.blast30&&r.blastOff>=36&&r.blastOff<=40,'a post who lives through a blast stays alerted LOST_T+HUNT_T after it (he was calm again at the next tick), then stands down',r);
  // Hollis Station: its gate gunner stands down before the power cut, and holds on alert after it
  await fresh();await ev(()=>startLevel2(true));await step(.5);
  r=await ev(()=>{const g=L2.gate[0];alertOne(g,{x:g.x,y:g.y+40},false);for(let i=0;i<30*50;i++){for(const p of players)p.lastOrder=simT;update(1/30);}const o={before:g.alerted};
    powerDown(players[0]);for(let i=0;i<30*60;i++){for(const p of players)p.lastOrder=simT;update(1/30);}o.after=g.alerted;return o;});
  ok(r.before===false&&r.after===true,'Hollis Station\'s gate gunner: stood down before the power cut, on alert for good after it',r);
});

/* ---------- 6: the alarm, the backup, the lab's clock, Lockdown with comms cut ---------- */
sec('6','after DETONATE the garrison stays on alert and the backup hunts the building',async()=>{
  await depot({},41,true);
  // the squad at the dock, never seen (so nobody is shot and the backup is watched hunting, not fighting)
  const idle=(secs)=>ev(secs=>{for(let i=0;i<30*secs;i++){for(const p of players)p.lastOrder=simT;for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}update(1/30);}hud();},secs);
  await idle(32);await charges();
  r=await ev(()=>{depDetonate();depDetonate();return dep.blown;});await until('dep.alarmT>=0',10);
  const cnt=()=>ev(()=>({all:enemies.filter(e=>!e.dead&&!e.surr).length,alerted:enemies.filter(e=>!e.dead&&!e.surr&&e.alerted).length}));
  await idle(40);const a40=await cnt();
  r=await until('dep.backup.came',40);const a60=await cnt();
  ok(r.ok&&a40.all>=26&&a40.alerted===a40.all&&a60.alerted===a60.all,'40 s and 60 s after the alarm every one of the garrison is still alerted',{a40,a60});
  await idle(45);
  r=await ev(()=>{const B=enemies.filter(e=>/^B6/.test(e.id)&&!e.dead),hx=(DEP.x0+DEP.x1)/2,hy=-560;
    const stopped=B.filter(e=>!e.path.length);let same=0;for(let i=0;i<stopped.length;i++)for(let j=i+1;j<stopped.length;j++)if(hyp(stopped[i].x-stopped[j].x,stopped[i].y-stopped[j].y)<8)same++;
    return{n:B.length,minX:Math.round(Math.min(...B.map(e=>e.x))),inHall:B.filter(e=>inZone(e,{x0:DEP.x0-60,x1:DEP.x1+60,y0:DEP.y0-60,y1:DEP.y1+60})).length,alerted:B.filter(e=>e.alerted).length,same,at:B.map(e=>[Math.round(e.x),Math.round(e.y)])};});
  ok(r.n===8&&r.minX<600&&r.inHall>=5&&r.alerted===8,'45 s after it came their backup is in and round the building, hunting',r);
  await idle(60);
  r=await ev(()=>{const B=enemies.filter(e=>/^B6/.test(e.id)&&!e.dead),stopped=B.filter(e=>!e.path.length);let same=0;for(let i=0;i<stopped.length;i++)for(let j=i+1;j<stopped.length;j++)if(hyp(stopped[i].x-stopped[j].x,stopped[i].y-stopped[j].y)<8)same++;
    return{alerted:B.filter(e=>e.alerted).length,garrison:enemies.filter(e=>!e.dead&&!e.surr&&e.alerted).length,all:enemies.filter(e=>!e.dead&&!e.surr).length,same,moved:B.filter(e=>hyp(e.x-972,e.y+262)>150&&hyp(e.x-972,e.y+650)>150).length};});
  ok(r.alerted===8&&r.garrison===r.all&&r.same===0&&r.moved>=7,'105 s after it came they are still hunting, none left at the map\'s edge, no two on one spot',r);
  // the lab after the alarm: the clock stops while they are below
  await depot({},43,true);
  await ev(()=>{for(const e of enemies)if(e.grp===4)silentKill(e,players[0]);players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});});await charges();
  r=await ev(()=>{depDetonate();depDetonate();const g=gatherZone().find(g=>g.key==='lab');return{blown:dep.blown,why:g&&g.why};});ok(r.blown&&/GOING UP/.test(r.why||''),'(the lift waits too while the line is going up)',r);
  await until('dep.alarmT>=0',10);await step(3);
  const left0=await ev(()=>+(dep.backup.at-simT).toFixed(1));
  await ev(()=>{players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});gatherZone().find(g=>g.key==='lab').fn();});await fadeWait();
  r=await ev(()=>{for(let i=0;i<30*70;i++){for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}for(const p of players)p.lastOrder=simT;update(1/30);}hud();return{map:MAPID,chip:!$('#outChip').hidden,txt:$('#outChip').textContent};});
  ok(r.map==='in'&&!r.chip,'70 s down in the lab: no stale Backup chip',r);
  await ev(()=>{const z=zoneOf(IN.floors.LB,'exit');players.forEach((p,i)=>{p.x=(z.x0+z.x1)/2+(i-1.5)*14;p.y=(z.y0+z.y1)/2;p.path=[];p.hp=100;p.downed=false;});gatherZone().find(g=>g.key==='labout').fn();});await fadeWait();await page.waitForTimeout(300);
  r=await ev(()=>{for(let i=0;i<5;i++)update(1/30);hud();return{map:MAPID,left:+(dep.backup.at-simT).toFixed(1),came:dep.backup.came,chip:!$('#outChip').hidden,txt:$('#outChip').textContent};});
  ok(r.map==='out'&&!r.came&&Math.abs(r.left-left0)<1.5&&r.chip&&/Backup/.test(r.txt),'back up: the minute carries on from where it stood, the chip is back',{left0,r});
  // Lockdown with comms cut (since v140: the radio tower down, sites.js): nobody comes; with the tower standing, a hunter team does
  await depot({},45,true);
  r=await ev(()=>{twrDown(true);siteNight();const o={down:commsDown()};alertT=14;raiseAlert(1);o.stage=alertStage();o.reinf=!!reinf;o.ban=$('#banner').textContent;return o;});
  ok(r.down&&r.stage===3&&!r.reinf&&!/hunter team is coming/.test(r.ban),'comms cut, Lockdown: no hunter team',r);
  r=await ev(()=>{siteReset();siteNight();alertT=14;raiseAlert(1);return{down:commsDown(),reinf:!!reinf,ban:$('#banner').textContent};});
  ok(!r.down&&r.reinf,'the tower standing: Lockdown brings one',r);
});

/* ---------- 7: DETONATE's warning and the chain ---------- */
sec('7','DETONATE warns for anyone inside any blast of the chain',async()=>{
  await depot();await charges();
  r=await ev(()=>{const z=DEP_RIDE.zone;players.forEach((p,i)=>{p.x=z.x0+20+i*24;p.y=(z.y0+z.y1)/2;p.path=[];});const u=players[3];u.x=176;u.y=-510;u.hp=100;
    const d=Math.round(Math.min(...DEP_C4.map(s=>hyp(u.x-s.x,u.y-s.y))));depDetonate();return{d,blown:dep.blown,ban:$('#banner').textContent,name:u.name};});
  ok(r.d>80&&!r.blown&&/too close/.test(r.ban)&&r.ban.includes(r.name),'a man beside a missile rack, clear of both charges: named, and nothing blows on the first tap',r);
  if(r.blown){await until('dep.alarmT>=0',10);r=await ev(()=>({hp:Math.round(players[3].hp),down:!!players[3].downed}));ok(false,'(what the chain did to him with no warning)',r);}
  else{r=await ev(()=>{depDetonate();return{blown:dep.blown};});ok(r.blown,'the second tap blows it anyway',r);}
  await depot();await charges();
  r=await ev(()=>{const z=DEP_RIDE.zone;players.forEach((p,i)=>{p.x=z.x0+20+i*24;p.y=(z.y0+z.y1)/2;p.path=[];});depDetonate();return{blown:dep.blown};});
  ok(r.blown,'everyone clear of every blast: it blows on the first tap',r);
  r=await ev(()=>({n:typeof depBlasts==='function'?depBlasts().length:0}));ok(r.n===8,'the warning and the chain share one list of blasts (two charges, four stations, two racks)',r);
});

/* ---------- 8: the run's stats and clock through a Continue ---------- */
sec('8','a Continue keeps the kills, streaks and the clock',async()=>{
  await depot();
  r=await ev(()=>{const es=enemies.filter(e=>!e.dead&&!e.veh).slice(0,5),A=players[0],B=players[1];
    creditKill(A);creditKill(A);creditKill(A);creditKill(B);B.stats.revives=1;B.stats.items=2;players[2].stats.downs=1;players[3].stats.ties=1;
    for(let k=0;k<30*20;k++){for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}update(1/30);}
    saveGame('wh');const xp=u=>missionXP(u).reduce((n,p)=>n+p[0],0);
    return{clock:Math.round(simT-mission.t0),stats:players.map(p=>({k:p.stats.kills,b:p.stats.best,r:p.stats.revives,i:p.stats.items,d:p.stats.downs,t:p.stats.ties||0})),xp:players.map(xp)};});
  const s0=await saved();
  await ev(()=>{creditKill(players[0]);players[1].stats.kills+=7;for(let k=0;k<30*5;k++)update(1/30);});   // (after the save: none of this may come back)
  const a=await ev(()=>{continueGame();const xp=u=>missionXP(u).reduce((n,p)=>n+p[0],0);
    return{clock:Math.round(simT-mission.t0),stats:players.map(p=>({k:p.stats.kills,b:p.stats.best,r:p.stats.revives,i:p.stats.items,d:p.stats.downs,t:p.stats.ties||0})),xp:players.map(xp),streak:players[0].stats.streak};});
  ok(JSON.stringify(a.stats)===JSON.stringify(r.stats),'after a Continue each man has the stats he had at the checkpoint',{saved:r.stats,now:a.stats});
  ok(a.clock>=r.clock&&a.clock<=r.clock+2&&r.clock>=20,'the mission clock carries on from the checkpoint',{saved:r.clock,now:a.clock});
  ok(JSON.stringify(a.xp)===JSON.stringify(r.xp)&&a.xp[0]>60,'the report pays what was earned before it',{saved:r.xp,now:a.xp});
  ok(a.streak===0,'a streak does not run on across a Continue (its best is kept)',a.streak);
  await ev(s=>{for(const d of Object.values(s.squad))delete d.st;delete s.clock;localStorage.setItem('warehouseYard.save.v3',JSON.stringify(s));},s0);
  const o=await ev(()=>{const okc=continueGame();return{okc,clock:Math.round(simT-mission.t0),kills:players.map(p=>p.stats.kills),xp:players.map(u=>missionXP(u).reduce((n,p)=>n+p[0],0))};});
  ok(o.okc&&o.clock===0&&o.kills.every(k=>k===0),'a save from before this (no stats, no clock) still loads, at zero',o);
});

/* ---------- 9: the train's ending, however many are left ---------- */
sec('9','the train ending with one man left (and with 2, 3, 4)',async()=>{
  // one run of the ending: n of ours alive, the intel taken or not. Stepped inside one evaluate so a throw comes back as words
  const ending=async(intel,n)=>{
    await depot({intel});await charges();await ev(i=>{lab.intel=!!i;},intel);   // (the ending goes by this run's intel: section 12)
    await ev(n=>{players.forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];if(i>=n)Object.assign(p,{dead:true,hp:0,downed:false,gone:true});});depDetonate();},n);
    await until('dep.alarmT>=0',10);
    await ev(()=>{players.filter(p=>!p.dead).forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];});gatherZone().find(g=>g.key==='train').fn();});
    await until('dep.ride&&dep.ride.faded',20);await fadeWait();
    return ev(()=>{const o={err:null,shots:{},scream:0,zpath:null,said:[]};
      const b0=burst,s0=typeof sfxScream==='function'?sfxScream:null,d0=depSay;
      burst=function(u,t){if(t&&t.zombie)o.shots[u.id]=(o.shots[u.id]||0)+1;return b0.apply(this,arguments);};if(s0)sfxScream=function(who,vol){if(who&&who.zombie)o.cry=(o.cry||0)+1;else{o.scream++;o.at=!!who&&typeof who==='object'&&isFinite(who.x)&&isFinite(who.y)&&vol===undefined;}if(dep.ride&&dep.ride.z)o.zAtScream=dep.ride.z.path.length;return s0.apply(this,arguments);};   // (the scream as the door opens, by its place; the thing's own cry as it dies is a 35 % roll of combat.js's and isn't counted: with it a run could count two)
      depSay=function(u,t){o.said.push((u&&u.id)+': '+t);return d0.apply(this,arguments);};
      try{let k=0;while(state!=='end'&&k<30*160){update(1/30);k++;const R=dep.ride;if(R&&R.z&&o.zpath==null)o.zpath=R.z.path.length;}o.t=+(k/30).toFixed(1);}catch(e){o.err=String(e&&e.message||e);}
      burst=b0;if(s0)sfxScream=s0;depSay=d0;
      o.state=state;o.done=dep.done;o.z=!!(dep.ride&&dep.ride.z&&dep.ride.z.dead);o.bit=players.filter(p=>p.bitten).map(p=>p.id);o.alive=players.filter(p=>!p.dead).length;o.ops=JSON.parse(localStorage.getItem('warehouseYard.ops.v1'));return o;});
  };
  r=await ending(true,1);
  ok(!r.err&&r.state==='end'&&r.done&&r.z&&r.ops.wh,'the intel, one man left: the ending runs to Mission complete with nothing thrown',{err:r.err,state:r.state,t:r.t});
  ok(r.zpath>0&&r.scream===1&&r.at&&(r.shots.A1||0)>0,'the thing comes at him, screaming (one scream, at the door, at its own loudness), and he shoots it himself',{zpath:r.zpath,scream:r.scream,at:r.at,cry:r.cry||0,shots:r.shots});
  ok(!r.said.some(t=>/Bag the files|Look at its eyes/.test(t))&&r.said.some(t=>/Subject 11/.test(t)),'alone, he gives nobody orders: his own two lines over it',r.said.slice(-4));
  for(const n of[2,3,4]){r=await ending(true,n);
    ok(!r.err&&r.state==='end'&&r.done&&r.z&&!r.bit.length&&Object.keys(r.shots).some(id=>id!=='A2'),`the intel, ${n} left: opened with care, the others shoot it, nobody bitten`,{err:r.err,shots:r.shots,t:r.t});}
  r=await ending(false,1);
  ok(!r.err&&r.state==='end'&&r.done&&r.z&&r.bit.length===1&&r.ops.bitten,'no intel, one man left: it bites him, it dies, the report',{err:r.err,bit:r.bit,t:r.t});
  ok(!r.said.some(t=>/Let me see|What the hell was that/.test(t)),'and alone he does not answer himself',r.said.slice(-4));
  r=await ending(false,2);
  ok(!r.err&&r.state==='end'&&r.done&&r.z&&r.bit.length===1,'no intel, two left: one bitten, the other shoots it',{err:r.err,bit:r.bit,shots:r.shots});
});

/* ---------- 10: a fire order that could not be carried out ---------- */
sec('10','a refused fire order does not fire later by itself',async()=>{
  // the big map emptied, one of ours on the runway road, one guard of the test's own east of him with his back turned
  const yard=async()=>{await depot(null,41);
    return ev(()=>{pendingSpawns.length=0;for(const e of enemies)if(!e.dead)silentKill(e,players[1]);bodies.length=0;contact=false;clearTeams();
      const y=-275,okLine=(a,b)=>los(a,y,b,y)&&isFree(a,y)&&isFree(b,y);let x0=null;for(let x=120;x<300;x+=10)if(okLine(x,x+150)&&okLine(x,x+600)){x0=x;break;}window.__L={x:x0,y};
      window.__mk=(id,x,y,o)=>{const e=hostile(id,x,y,Object.assign({ang:0,zone:{x0:x-30,x1:x+30,y0:y-30,y1:y+30},nade:0,jumpy:false,grp:9},o||{}));enemies=units.filter(u=>u.side==='E');return e;};
      players.forEach((p,i)=>{if(i){p.x=__L.x-200;p.y=__L.y+40*i-60;p.path=[];p.focus=null;}});const u=players[0];u.x=__L.x;u.y=__L.y;u.path=[];u.ang=0;return __L;});};
  // the walk after the order: 31 m closer, 29 m from him (outside a silent shot's 20 m, inside the rifle's reach)
  const walk=()=>ev(()=>{const L=__L,u=players[0],e=enemies.find(e=>e.id==='X1');commit(makeAssign([u],L.x+310,L.y));const fm=u.focus===e;let shots=0,t=0,first=null;
    for(let i=0;i<30*25;i++){const c0=u.cool;e.cool=1e6;update(1/30);t+=1/30;if(u.cool>c0+.5){shots++;if(!first)first={t:+t.toFixed(1),d:Math.round(hyp(e.x-u.x,e.y-u.y))};}if(e.dead)break;}
    return{focusAfterMove:fm,shots,first,contact,alerted:e.alerted,hidden:!caught(u),d:Math.round(hyp(e.x-u.x,e.y-u.y))};});
  await yard();
  r=await ev(()=>{const L=__L,u=players[0],e=__mk('X1',L.x+600,L.y,{});e.cool=1e6;for(let i=0;i<20;i++)update(1/30);sel=[u];
    const o=orderFire([u],e);return{none:o.none.length,bub:(bubbles.find(q=>q.u===u)||{}).text||null,focus:u.focus===e,hidden:!caught(u)};});
  ok(r.none===1&&/Too far/.test(r.bub||'')&&r.hidden&&!r.focus,'hidden, 60 m off: "Too far. Move me closer." and the order is dropped, not kept',r);
  r=await walk();
  ok(!r.shots&&!r.contact&&!r.alerted&&r.hidden,'he walks closer and does not open fire by himself: still hidden, the guard unaware',r);
  // a hidden man on his way to a line ("Getting a line"), then a plain move: only a move
  await yard();
  r=await ev(()=>{const L=__L,u=players[0],e=__mk('X1',L.x+600,L.y,{});e.cool=1e6;for(let i=0;i<10;i++)update(1/30);sel=[u];
    u.focus=e;u.fireGo={e,t0:simT,tries:1,o:{x:u.x,y:u.y}};u.lastOrder=simT;   // (as orderFire leaves a man it sent for a line)
    commit(makeAssign([u],L.x+310,L.y));const f=u.focus===e,g=!!u.fireGo;let shots=0;for(let i=0;i<30*14;i++){const c0=u.cool;e.cool=1e6;update(1/30);if(u.cool>c0+.5)shots++;}
    return{focus:f,fireGo:g,shots,contact,alerted:e.alerted,d:Math.round(hyp(e.x-u.x,e.y-u.y))};});
  ok(!r.focus&&!r.fireGo&&!r.shots&&!r.contact,'hidden with a fire order not yet carried out, then a plain move: it is only a move',r);
  // Clear calls off the line he was walking to
  r=await ev(()=>{const L=__L,u=players[0],e=enemies.find(e=>e.id==='X1');u.x=L.x;u.y=L.y;u.path=[{x:L.x+200,y:L.y}];select([u]);u.focus=e;u.fireGo={e,t0:simT,tries:1,o:{x:u.x,y:u.y}};
    $('#clearBtn').click();return{sel:sel.length,focus:u.focus===e,fireGo:!!u.fireGo,path:u.path.length};});
  ok(!r.sel&&!r.focus&&!r.fireGo&&!r.path,'Clear calls it off: no order kept, and he stops walking for the line',r);
  // a fire order he CAN carry out while hidden still fires (the ambush)
  await yard();
  r=await ev(()=>{const L=__L,u=players[0],e=__mk('X1',L.x+150,L.y,{});for(let i=0;i<10;i++)update(1/30);sel=[u];u.weapon='rifle';
    const o=orderFire([u],e);let shots=0;for(let i=0;i<30*6;i++){const c0=u.cool;e.cool=1e6;update(1/30);if(u.cool>c0+.5)shots++;if(e.dead)break;}return{fire:o.fire.length,shots,dead:e.dead,hp:Math.round(e.hp)};});
  ok(r.fire===1&&r.shots>0,'a fire order he can carry out still fires at once',r);
  // in a fight the order is a preference and is kept through a move
  await yard();
  r=await ev(()=>{const L=__L,u=players[0],e=__mk('X1',L.x+600,L.y,{});e.cool=1e6;for(let i=0;i<10;i++)update(1/30);sel=[u];startContact('Contact.',false,[u]);
    const c=caught(u);orderFire([u],e);const f1=u.focus===e;commit(makeAssign([u],L.x+60,L.y));return{caught:c,kept:f1,afterMove:u.focus===e};});
  ok(r.caught&&r.kept&&r.afterMove,'caught (in a fight): the order on him is kept, through a move too',r);
  r=await ev(()=>{const u=players[0],e=enemies.find(e=>e.id==='X1');let n=0;while(contact&&n<30*20){e.cool=1e6;update(1/30);n++;}return{contact,t:+(n/30).toFixed(1),focus:u.focus===e,hidden:!caught(u)};});
  ok(!r.contact&&r.hidden&&!r.focus,'and once they have lost him it goes: hidden again, weapons tight',r);
});

/* ---------- 11: the silencer's rules for every silenced gun ---------- */
sec('11','the lab\'s silenced guns follow the silencer\'s rules; suppressing wears a silencer',async()=>{
  // the big map emptied; on the runway road a shooter, a target 15 m east of him with his back turned, and a bystander 30 m west
  // of the shooter, his back turned too: in sight, so he hears loud fire (35 m) and not quiet fire (9 m)
  const yard=async()=>{await depot(null,43);
    return ev(()=>{pendingSpawns.length=0;for(const e of enemies)if(!e.dead)silentKill(e,players[1]);bodies.length=0;contact=false;clearTeams();
      const y=-275,okLine=(a,b)=>los(a,y,b,y)&&isFree(a,y)&&isFree(b,y);let x0=null;for(let x=120;x<300;x+=10)if(okLine(x,x+150)&&okLine(x,x+600)){x0=x;break;}window.__L={x:x0,y};
      window.__mk=(id,x,y,o)=>{const e=hostile(id,x,y,Object.assign({ang:0,zone:{x0:x-30,x1:x+30,y0:y-30,y1:y+30},nade:0,jumpy:false,grp:9},o||{}));enemies=units.filter(u=>u.side==='E');return e;};
      return __L;});};
  // one gun, one way of firing ('burst' or 'sup'), for secs: was the bystander alerted, how much the silencer wore
  const fire=(gun,how,secs,sil)=>ev(([gun,how,secs,sil])=>{const L=__L,u=players[0];for(const e of enemies)if(!e.dead){e.dead=true;e.gone=true;}enemies=enemies.filter(e=>!e.dead);units=units.filter(q=>q.side!=='E'||!q.dead);
    contact=false;clearTeams();u.x=L.x+300;u.y=L.y;u.path=[];u.ang=0;u.weapon=gun;u.weapon2=null;u.focus=null;u.supT=null;u.cool=0;u.sup=0;if(typeof silFit==='function')silFit(u);
    if(sil!=null){if(typeof silPut==='function')silPut(u,gun,sil);else u.sil=sil;}
    const T=__mk('T1',L.x+450,L.y,{}),B=__mk('B1',L.x,L.y,{ang:Math.PI});T.hp=1e5;T.cool=1e6;B.cool=1e6;for(let i=0;i<6;i++)update(1/30);
    const o={gun,how,sd:typeof silenced==='function'&&silenced(u),can:canSilent(u,T),max:typeof silMax==='function'?silMax(u,gun):null,dB:Math.round(hyp(B.x-u.x,B.y-u.y)),dBT:Math.round(hyp(B.x-T.x,B.y-T.y))};
    const left=()=>typeof silLeft==='function'?silLeft(u,gun):u.sil;const s0=left();let shots=0,bAt=null;
    if(how==='sup')u.supT={x:T.x,y:T.y};else u.focus=T;
    for(let i=0;i<30*secs;i++){const c0=u.cool;T.cool=1e6;B.cool=1e6;T.hp=1e5;update(1/30);if(u.cool>c0+.15)shots++;if(B.alerted&&bAt==null)bAt=+(i/30).toFixed(1);}
    o.shots=shots;o.wear=+(s0-left()).toFixed(2);o.bAt=bAt;return o;},[gun,how,secs,sil]);
  await yard();
  const R={};for(const g of['m4s','m4mk2','sgsd']){R[g]={b:await fire(g,'burst',8),s:await fire(g,'sup',8)};}
  for(const g of['m4s','m4mk2','sgsd']){const b=R[g].b,sp=R[g].s;
    ok(b.sd&&b.can,`${g}: silenced, and SILENT SHOT on an unaware man in reach`,{sd:b.sd,can:b.can});
    ok(b.shots>0&&b.bAt==null&&Math.abs(b.wear-b.shots)<.01,`${g}: bursts are quiet and each wears the silencer by one`,{shots:b.shots,wear:b.wear,bystander:b.bAt});
    ok(sp.shots>5&&sp.bAt==null&&Math.abs(sp.wear-sp.shots/3)<.05,`${g}: hold-to-suppress is quiet and three shots wear it by one`,{shots:sp.shots,wear:sp.wear,bystander:sp.bAt});}
  ok(R.m4mk2.b.max===Math.round(R.m4s.b.max*1.5),'the Mk II\'s silencer lasts half as long again as the M4 SD\'s',{m4s:R.m4s.b.max,mk2:R.m4mk2.b.max});
  r=await fire('m4mk2','burst',6,0);const r2=await fire('m4mk2','sup',4,0);
  ok(!r.sd&&!r.can&&r.bAt!=null&&r2.bAt!=null,'its silencer gone, the Mk II is loud: no SILENT SHOT, bursts and suppressing heard',{burst:r.bAt,sup:r2.bAt});
  r=await fire('rifle','sup',4);ok(!r.sd&&r.bAt!=null&&r.wear===0,'(a plain M4 suppressing is heard, as before)',{b:r.bAt});
  // the tile on his card: the Mk II's suppressor shows its wear, as the M4 SD's does
  r=await ev(()=>{const u=players[0];u.weapon='m4mk2';u.weapon2='m4s';silFit(u);silPut(u,'m4mk2',silMax(u,'m4mk2')*.2);select([u]);buildCards();hud();const t=[...u.card.gun.querySelectorAll('.gt')];
    const o={tips:t.map(x=>(x.querySelector('.sdtip')||{dataset:{}}).dataset.s||null),title:t[0].title};silPut(u,'m4mk2',0);hud();const t2=[...u.card.gun.querySelectorAll('.gt')];o.broken=/BROKEN/.test(t2[0].textContent);o.other=/BROKEN/.test(t2[1].textContent);return o;});
  ok(r.tips[0]==='r'&&r.tips[1]==='g'&&r.broken&&!r.other,'on his card the Mk II\'s tile shows its own wear (red, then BROKEN) beside a fresh M4 SD\'s',r);
  // the Marksman: not silenced, and it sees as the sniper rifle does
  r=await ev(()=>{const L=__L,u=players[0];for(const e of enemies)if(!e.dead){e.dead=true;e.gone=true;}enemies=enemies.filter(e=>!e.dead);u.x=L.x;u.y=L.y;u.ang=0;u.path=[];select([]);
    const far=__mk('F1',L.x+600,L.y,{});const o={};for(const g of['sniper','dmr','m4s']){u.weapon=g;o[g]={see:canSee(u,far),sd:silenced(u)};}return o;});
  ok(r.sniper.see&&r.dmr.see&&!r.m4s.see&&!r.dmr.sd,'the Marksman is not silenced and sees a man 60 m ahead, as the sniper rifle does',r);
  // wear is kept by a checkpoint for the gun in his hands and the one on his back
  r=await ev(()=>{const u=players[0];u.weapon='m4mk2';u.weapon2='m4s';silFit(u);silPut(u,'m4mk2',22);silPut(u,'m4s',7);saveGame('wh');silPut(u,'m4mk2',1);silPut(u,'m4s',1);continueGame();const v=players[0];return{w:v.weapon,w2:v.weapon2,mk2:silLeft(v,'m4mk2'),m4s:silLeft(v,'m4s')};});
  ok(r.w==='m4mk2'&&r.mk2===22&&r.m4s===7,'a checkpoint keeps the wear of both guns he carries',r);
});

/* ---------- 12: the lab's finds ---------- */
sec('12','lab guns in the loadout, a second lab gun, and when the finds are banked',async()=>{
  const ledger=()=>ev(()=>({intel:!!(JSON.parse(localStorage.getItem('warehouseYard.ops.v1'))||{}).intel,arm:JSON.parse(localStorage.getItem('warehouseYard.armory.v1')||'[]')}));
  const down=async()=>{await ev(()=>{for(const e of enemies)if(e.grp===4)silentKill(e,players[0]);players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});gatherZone().find(g=>g.key==='lab').fn();});await fadeWait();await page.waitForTimeout(500);
    await ev(()=>{for(const e of enemies)if(!e.dead)silentKill(e,players[0]);contact=false;clearTeams();});};
  const use=(id,who)=>ev(([id,who])=>{const a=ACTS.find(a=>a.id===id),u=players[who];u.x=a.x;u.y=a.y+(id==='intel'?20:-16);u.path=[];sel=[u];orderUse(a);for(let i=0;i<8*30&&a.avail();i++)update(1/30);hud();return{w:u.weapon,w2:u.weapon2};},[id,who]);
  const up=async()=>{await ev(()=>{players.forEach((p,i)=>{p.x=130+i*30;p.y=230;p.path=[];});gatherZone().find(g=>g.key==='labout').fn();});await fadeWait();};
  // the loadout after a reload
  await fresh({'warehouseYard.ops.v1':{comms:true,power:true},'warehouseYard.armory.v1':['m4mk2'],
    'warehouseYard.loadout.v1':{A1:{weapon:'m4mk2',spec:'medkit'},A2:{weapon:'nonsense',spec:'rpg'},B1:{weapon:'hmg',spec:'smoke'},B2:{weapon:'dmr',spec:'medkit'}}});
  r=await ev(()=>({A1:loadout.A1,A2:loadout.A2,B1:loadout.B1,B2:loadout.B2}));
  ok(r.A1.weapon==='m4mk2'&&r.A1.spec==='medkit'&&r.B1.weapon==='hmg','a lab gun from the armory picked for a man is still his after a reload, his special item too',r);
  ok(r.A2.weapon==='m4s'&&r.A2.spec==='rpg'&&r.B2.weapon==='m4s'&&r.B2.spec==='medkit','a gun that is not there (unknown, or not in the armory) goes back to his default; his special item is kept',r);
  // down in the lab: two guns for one man, the intel
  await depot();await down();
  let a=await use('gun-m4mk2',1),b2=await use('gun-sgsd',1);
  ok(a.w==='m4mk2'&&a.w2==='m4s'&&[b2.w,b2.w2].includes('m4s')&&b2.w==='sgsd','a second lab gun taken: he has it, and still his own M4 SD',{first:a,second:b2});
  await use('intel',0);
  r=await ledger();const o=await ev(()=>({intel:lab.intel,obj:/class="done[^"]*">Optional/.test($('#obj').innerHTML)}));
  ok(o.intel&&o.obj&&!r.intel&&!r.arm.length,'the intel and the guns touched: crossed off, not yet on the ledger or in the armory',{o,r});
  await ev(()=>location.reload());await page.waitForTimeout(1500);r=await ledger();
  ok(!r.intel&&!r.arm.length,'the page left before coming up: nothing was kept',r);
  // up from the lab: banked, and saved
  await depot();await down();await use('gun-m4mk2',1);await use('gun-sgsd',2);await use('intel',0);await up();
  r=await ledger();const s=await saved();
  ok(r.intel&&r.arm.includes('m4mk2')&&r.arm.includes('sgsd')&&s&&s.stage==='lab'&&s.dep.lab.intel&&s.dep.lab.guns.length===2,'up from the lab: the intel on the ledger, the guns in the armory, the checkpoint has them',{r,stage:s&&s.stage});
  // after the blast, coming up is saved too (the line's checkpoint, with the finds)
  await depot();await charges();await ev(()=>{players.forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];});depDetonate();});await until('dep.alarmT>=0',10);
  await down();await use('gun-dmr',3);await up();const s2=await saved();
  ok(s2&&s2.stage==='line'&&s2.dep.blown&&s2.dep.lab.guns.includes('dmr'),'up from the lab after the blast: saved as the line\'s checkpoint, with what was found',{stage:s2&&s2.stage,guns:s2&&s2.dep.lab.guns});
  // a run that never goes below, with the intel on the ledger from before: no intel this time
  await depot({intel:true});await charges();
  r=await ev(()=>({obj:/class="done[^"]*">Optional/.test($('#obj').innerHTML)}));ok(!r.obj,'a new run with the intel on the ledger from an earlier one: the objective is not crossed off',r);
  await ev(()=>{players.forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];});depDetonate();});await until('dep.alarmT>=0',10);
  await ev(()=>{players.forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];});gatherZone().find(g=>g.key==='train').fn();});await until('dep.ride&&dep.ride.faded',20);await fadeWait();
  r=await ev(()=>({lines:dep.ride.lines.map(l=>l.text)}));
  ok(r.lines.some(t=>/still down there/.test(t))&&!r.lines.some(t=>/their files/.test(t)),'and the talk on the train says the lab is still down there',r.lines.slice(0,5));
  r=await ev(()=>{let k=0;while(dep.ride&&dep.ride.ph!=='end'&&k<30*90){update(1/30);k++;}return{intel:dep.ride&&dep.ride.intel,victim:!!(dep.ride&&dep.ride.victim)};});
  ok(r.intel===false&&r.victim,'the cold car is opened carelessly: this run never took the files',r);
});

/* ---------- 13: the line's own blasts and the base's alert ---------- */
sec('13','a quiet run of Depot 9 is scored as one',async()=>{
  const xpq=()=>ev(()=>players.map(u=>(missionXP(u).find(p=>p[1]==='quiet')||[0])[0]));
  // the garrison alive, the squad where it came ashore, Kowalski's charges on the line, two of theirs by the blasts
  await depot();
  r=await ev(()=>{const mk=(id,x,y)=>{const e=hostile(id,x,y,{ang:0,zone:{x0:x-20,x1:x+20,y0:y-20,y1:y+20},nade:0,jumpy:false,grp:4});e.hp=10;return e;};
    mk('XR',176,-512);mk('XC',226,-578);enemies=units.filter(u=>u.side==='E');
    for(const s of DEP_C4){const a=ACTS.find(a=>a.depC4===s.k);c4Set(players[1],a.c4);}for(let k=0;k<5;k++)update(1/30);
    const o={far:Math.round(Math.min(...players.map(p=>hyp(p.x-300,p.y+590)))),a0:alertT,m0:alertMax,k0:players.map(p=>p.stats.kills)};depDetonate();
    let n=0;while(dep.alarmT<0&&n<30*10){for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}if(dep.chain&&!dep.chain.length&&o.a1==null){o.a1=alertT;o.contact1=contact;o.caught1=players.some(p=>caught(p));}update(1/30);n++;}
    if(o.a1==null){o.a1=alertT;o.contact1=contact;o.caught1=players.some(p=>caught(p));}
    o.dead=['XR','XC'].map(id=>!!enemies.find(e=>e.id===id).dead);o.k1=players.map(p=>p.stats.kills);o.a2=alertT;o.m2=alertMax;o.contact2=contact;o.caught2=players.some(p=>caught(p));
    o.alerted=enemies.filter(e=>!e.dead&&!e.veh).every(e=>e.alerted);o.at=typeof depAlertMax==='function'?depAlertMax():null;return o;});
  ok(r.far>800&&r.a0===0&&r.a1===0,'the two charges and the six blasts of the chain add nothing to the base\'s alert',{before:r.a0,afterChain:r.a1,squadFrom:r.far});
  ok(r.a2===5&&r.m2===1,'their alarm coming back still puts the base on Alert I (it was Alert II from the blasts alone)',{t:r.a2,max:r.m2});
  ok(!r.contact1&&!r.caught1&&!r.contact2&&!r.caught2&&r.alerted,'with the squad 80 m off nobody is given away: everyone is alerted to the hall, no team is caught',{c1:r.contact1,c2:r.contact2,alerted:r.alerted});
  ok(r.dead[0]&&r.dead[1]&&r.k1[0]===r.k0[0]&&r.k1[1]===r.k0[1]+1,'a man killed by the chain is nobody\'s kill (not Reyes\'s at the dock); one killed by a charge is its planter\'s',{dead:r.dead,before:r.k0,after:r.k1});
  r=await xpq();const s0=await saved();
  ok(r.every(x=>x===40)&&s0&&s0.stage==='line'&&s0.dep.alert0===0,'the quiet bonus is paid in full: the alert as it stood at DETONATE, kept by the checkpoint',{xp:r,alert0:s0&&s0.dep.alert0});
  r=await ev(()=>{continueGame();return{at:depAlertMax(),xp:players.map(u=>(missionXP(u).find(p=>p[1]==='quiet')||[0])[0])};});
  ok(r.at===0&&r.xp.every(x=>x===40),'and after a Continue from the line\'s checkpoint too',r);
  await ev(()=>{window.CALM=true;players.forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];});gatherZone().find(g=>g.key==='train').fn();});await until('dep.ride&&dep.ride.faded',20);await fadeWait();
  r=await ev(()=>dep.ride.lines.map(l=>l.text));ok(r.some(t=>/^In and out/.test(t)),'on the train: "In and out. They didn\'t know we were there until it went up."',r.slice(0,3));
  // a loud approach is still scored loud
  await depot();await charges();
  r=await ev(()=>{raiseAlert(10,'radio',false);const m=alertMax;players.forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];});depDetonate();return{m,at:depAlertMax(),xp:players.map(u=>(missionXP(u).find(p=>p[1]==='quiet')||[0])[0])};});
  ok(r.m===2&&r.at===2&&r.xp.every(x=>x===0),'a run that had the base at Alert II before the blast gets no quiet bonus',r);
});

/* ---------- 14: the scout's rifle after a failed Hollis Station ---------- */
sec('14','Run it again at Hollis Station keeps the guns carried in from Kilo Relay',async()=>{
  await fresh(OPS());
  r=await ev(()=>{reset();LEVEL=1;const u=players[1];u.weapon='sniper';u.weapon2='m4s';$('#aarBtn').click();   // (Kilo Relay's report: straight on, hud.js)
    const v=players[1];return{map:MAPID,level:LEVEL,w:v.weapon,w2:v.weapon2,others:players.filter(p=>p!==v).map(p=>p.weapon+'/'+(p.weapon2||''))};});
  ok(r.map==='l2'&&r.w==='sniper'&&r.w2==='m4s','straight on from Kilo Relay: Kowalski has the scout\'s rifle and his M4 SD on his back',r);
  r=await ev(()=>{for(const p of players)damage(p,999,null);for(let k=0;k<40;k++)update(1/30);finish();const end=state;$('#againBtn').click();
    const v=players[1];return{end,map:MAPID,state,w:v.weapon,w2:v.weapon2,hp:v.hp,sil:silLeft(v,'m4s')};});
  ok(r.end==='end'&&r.map==='l2'&&r.state==='play'&&r.w==='sniper'&&r.w2==='m4s'&&r.hp===100,'the attempt lost, Run it again: he still has both',r);
  r=await ev(()=>{for(const p of players)damage(p,999,null);for(let k=0;k<40;k++)update(1/30);finish();$('#againBtn').click();const v=players[1];return{w:v.weapon,w2:v.weapon2};});
  ok(r.w==='sniper'&&r.w2==='m4s','and after a second lost attempt',r);
  r=await ev(()=>{startLevel2();const v=players[1];return{w:v.weapon,w2:v.weapon2,pick:loadout.A2.weapon};});
  ok(r.w===r.pick&&!r.w2,'started from the loadout screen: the loadout\'s gun, nothing carried over',r);
  r=await ev(()=>{startLevel2(true);const v=players[1];return{w:v.weapon,w2:v.weapon2};});ok(r.w!=='sniper'&&!r.w2,'and a retry of that run does not bring the rifle back',r);
});

/* ---------- 15: Kilo Relay's tower ---------- */
sec('15','the radio tower: one blast close, two within 6 m',async()=>{
  const l1=async()=>{await fresh(OPS({comms:false,power:false}));await ev(()=>{startLevel1();});await page.waitForTimeout(300);
    await ev(()=>{if(typeof tutStop==='function')tutStop();let n=0;while(typeof heliBusy==='function'&&heliBusy()&&n<30*40){update(1/30);n++;}if(typeof tutStop==='function')tutStop();for(const e of enemies)if(!e.dead){e.dead=true;e.gone=true;}});};
  await l1();
  // one blast at each distance from the mast's foot: what is left of it (100 to start)
  r=await ev(()=>{const R=L1.relay,cy=R.y+R.h/2,o={};for(const d of[26,35,45,58]){l1.relayHP=100;l1Blast(R.x-d,cy,players[0]);o[d]=Math.round(l1.relayHP);}
    l1.relayHP=100;l1Blast(R.x-64,cy,players[0]);o[64]=Math.round(l1.relayHP);l1.relayHP=100;return{o,down:l1.relayDown};});
  ok([26,35,45,58].every(d=>r.o[d]<=50)&&r.o[64]===100&&!r.down,'a blast between 2.5 and 6 m takes half of it, wherever in that band; beyond 6 m nothing',r.o);
  r=await ev(()=>{const R=L1.relay,cy=R.y+R.h/2;l1.relayHP=100;l1Blast(R.x-55,cy,players[0]);const ban=$('#banner').textContent,d1=l1.relayDown;l1Blast(R.x-40,cy,players[0]);return{ban,d1,down:l1.relayDown};});
  ok(!r.d1&&/again/i.test(r.ban)&&r.down,'two blasts 5.5 m and 4 m off: "Hit it again" after the first, down after the second',r);
  await l1();
  r=await ev(()=>{const R=L1.relay,cy=R.y+R.h/2;l1Blast(R.x-20,cy,players[0]);return{down:l1.relayDown};});
  ok(r.down,'one blast 2 m off brings it down',r);
});

/* ---------- 16: the failure screen's tip ---------- */
sec('16','Depot 9: the failure screen fits where the squad fell',async()=>{
  const lost=(x,y,blown)=>ev(([x,y,blown])=>{state='play';endAt=0;$('#end').hidden=true;if(blown){dep.blown=true;dep.alarmT=simT;}else{dep.blown=false;dep.alarmT=-99;}
    players.forEach((p,i)=>{Object.assign(p,{dead:false,downed:false,hp:100,x:x+i*14,y,path:[]});});for(const p of players)damage(p,999,null);finish();return{state,title:$('#endTitle').textContent,text:$('#endText').textContent};},[x,y,!!blown]);
  await depot();
  const W=/west window or the east door/;
  r=await lost(280,400);ok(r.state==='end'&&W.test(r.text),'at the warehouse: the room\'s tip, as before',r.text);
  r=await lost(450,160);ok(/sewer pipe/.test(r.text)&&!W.test(r.text),'short of the bridge: the sewer pipe is the quiet way over',r.text);
  r=await lost(150,-100);ok(/containers/i.test(r.text)&&!W.test(r.text),'in the container yard: keep to the gaps, mind the patrol and the jeep',r.text);
  r=await lost(400,-400);ok(/tower/.test(r.text)&&!W.test(r.text),'at the gate line: the sniper\'s tower first',r.text);
  r=await lost(280,-560);ok(/charges/.test(r.text)&&/DETONATE/.test(r.text)&&!W.test(r.text),'in the hall before the blast: set both, get clear, DETONATE',r.text);
  r=await lost(280,-560,true);ok(/backup/.test(r.text)&&/train/.test(r.text)&&!W.test(r.text),'in the hall after the blast: don\'t hold it, go for the train',r.text);
  r=await lost(640,-702,true);ok(/TRAIN/.test(r.text)&&!W.test(r.text),'on the platform: tap TRAIN, carry the wounded',r.text);
  ok(/held out for \d+:\d\d\./.test(r.text)&&r.title==='Squad lost','(still "Squad lost", and how long they held out)',r.title);
  await depot();await ev(()=>{for(const e of enemies)if(e.grp===4)silentKill(e,players[0]);players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});gatherZone().find(g=>g.key==='lab').fn();});await fadeWait();await page.waitForTimeout(500);
  r=await ev(()=>{for(const p of players)damage(p,999,null);finish();return{map:MAPID,text:$('#endText').textContent};});
  ok(r.map==='in'&&/shotgun/i.test(r.text)&&/BREACH/.test(r.text)&&!W.test(r.text),'down in the lab: shotguns in the halls, breach',r.text);
});

/* ---------- 17: prisoners and blasts ---------- */
sec('17','a blast gives no kill for a man who gave up, and leaves a tied man alone',async()=>{
  await depot();
  r=await ev(()=>{const u=players[0],L={x:300,y:-275};   // (the runway road: open ground)
    const mk=(id,x,y,o)=>{const e=hostile(id,x,y,Object.assign({ang:0,zone:{x0:x-20,x1:x+20,y0:y-20,y1:y+20},nade:0,jumpy:false,grp:9},o||{}));e.hp=30;return e;};
    players.forEach((p,i)=>{p.x=L.x-260-i*16;p.y=L.y;p.path=[];});
    const a=mk('S1',L.x,L.y),b=mk('S2',L.x+200,L.y),c=mk('S3',L.x+400,L.y),d=mk('S4',L.x+600,L.y);enemies=units.filter(q=>q.side==='E');
    Object.assign(a,{surr:true,alerted:false});Object.assign(b,{surr:true,tied:true,alerted:false});Object.assign(d,{surr:true,tied:true,alerted:false});
    const k0=u.stats.kills,b0=u.stats.best;const out={};
    explode(a.x+6,a.y,u,true);out.surr={dead:a.dead,kills:u.stats.kills-k0};
    explode(b.x+6,b.y,u,true);out.tied={dead:b.dead,hp:b.hp,kills:u.stats.kills-k0};
    rpgBlast(d.x+6,d.y,u);out.rpg={dead:d.dead,hp:d.hp,kills:u.stats.kills-k0};
    out.best=u.stats.best-b0;const k1=u.stats.kills;
    explode(c.x+6,c.y,u,true);out.fight={dead:c.dead,kills:u.stats.kills-k1};
    out.theirs=(()=>{const e=mk('S5',L.x+200,L.y+60);enemies=units.filter(q=>q.side==='E');Object.assign(e,{surr:true,tied:true,alerted:false});explode(e.x+5,e.y,c,true);return{dead:e.dead,hp:e.hp};})();
    return out;});
  ok(r.surr.dead&&r.surr.kills===0,'a surrendered man killed by our grenade: dead, and nobody\'s kill',r.surr);
  ok(!r.tied.dead&&r.tied.hp===30&&r.tied.kills===0,'a zip-tied man: the grenade leaves him alone',r.tied);
  ok(!r.rpg.dead&&r.rpg.hp===30&&r.rpg.kills===0,'a zip-tied man: a rocket leaves him alone too',r.rpg);
  ok(r.best===0,'no streak out of prisoners',r.best);
  ok(r.fight.dead&&r.fight.kills===1,'a man still fighting: a kill as before',r.fight);
  ok(!r.theirs.dead&&r.theirs.hp===30,'their own grenade leaves a tied man alone as well',r.theirs);
});

/* ---------- 18: classes on the loadout screen ---------- */
sec('18','a class can be picked on the loadout screen once Operation Nightfall is done',async()=>{
  const XP={A1:400,A2:400,B1:40,B2:400};
  const rows=()=>ev(()=>({open:classesOpen(),lv:players.map(p=>p.level),btn:[...document.querySelectorAll('#equip .eq-promote')].map(b=>b.closest('.eq-row').dataset.id),
    lock:Object.fromEntries([...document.querySelectorAll('#equip .eq-lock')].map(e=>[e.closest('.eq-row').dataset.id,e.textContent])),who:Object.fromEntries([...document.querySelectorAll('#equip .eq-row')].map(e=>[e.dataset.id,e.querySelector('.eq-who b').textContent]))}));
  await fresh({'warehouseYard.ops.v1':{comms:true,power:true},'warehouseYard.squad.v1':XP});
  await ev(()=>{reset();showEquip(startLevel3,'Next: Weapons Warehouse · Depot 9');});r=await rows();
  ok(!r.open&&!r.btn.length&&Object.values(r.lock).length===4&&Object.values(r.lock).every(t=>/after Depot 9/i.test(t)&&!/HQ/.test(t)),'before the Weapons Warehouse: no PROMOTE, each row says when',r);
  await fresh({'warehouseYard.ops.v1':{comms:true,power:true,wh:true},'warehouseYard.squad.v1':XP});
  await ev(()=>{reset();showEquip(startLevel2,'Next: Power Supply · Hollis Station');});r=await rows();
  ok(r.open&&r.btn.join()==='A1,A2,B2'&&/class at Lv 3/i.test(r.lock.B1||'')&&!Object.values(r.lock).some(t=>/HQ/.test(t)),'after it: PROMOTE for the three at level 3, the fourth told the level',r);
  await page.click('#equip .eq-row[data-id="A2"] .eq-promote');
  r=await ev(()=>{const b=$('#clsPick');return{up:!!b&&!b.hidden&&b.parentElement.id,cards:b?b.querySelectorAll('.cls-card').length:0,adds:b?[...b.querySelectorAll('.cls-card small')].map(e=>e.textContent):[]};});
  ok(r.up==='equip'&&r.cards===8,'a tap on it: the class picker, eight classes',r);
  ok(!r.adds.some(t=>/shotgun|sniper/i.test(t))&&r.adds.some(t=>/build kit/i.test(t)),'it doesn\'t promise a gun everyone can already take; the Defender\'s build kit it does',r.adds);
  await page.click('#clsPick .cls-card[data-k="medic"]');r=await rows();
  const k=await ev(()=>({cls:classes.A2,ls:JSON.parse(localStorage.getItem('warehouseYard.classes.v1')||'{}'),pick:$('#clsPick').hidden}));
  ok(k.cls==='medic'&&k.ls.A2==='medic'&&k.pick&&/MEDIC/.test(r.who.A2)&&r.btn.join()==='A1,B2','Medic picked: kept, his row says so, his PROMOTE gone',{k,who:r.who,btn:r.btn});
  await page.click('#equip .eq-row[data-id="A1"] .eq-promote');await page.click('#clsPick .cls-card[data-k="captain"]');
  await page.click('#equip .eq-row[data-id="B2"] .eq-promote');
  r=await ev(()=>({a1:classes.A1,capOff:$('#clsPick .cls-card[data-k="captain"]').disabled}));ok(r.a1==='captain'&&r.capOff,'one Captain: taken, and greyed out for the next man',r);
  await page.click('#clsPick .cls-x');
  await ev(()=>{loadout.A2.spec='medkit';refreshEquipUI();deployFromEquip();});await until('!landing',30);
  r=await ev(()=>{const p=players.find(q=>q.id==='A2');return{lvl:LEVEL,map:MAPID,cls:classOf(p),spec:p.spec,n:p.specN,card:p.card&&p.card.el?p.card.el.textContent.slice(0,40):null};});
  ok(r.lvl===2&&r.cls==='medic'&&r.spec==='medkit'&&r.n===CLS_KITS,'Deploy: at Hollis Station he is a Medic, his kit has a Medic\'s three uses',r);
  r=await ev(()=>({b:typeof classBadge==='function'?classBadge({id:'B1',side:'P'}):null}));ok(r.b&&/loadout/i.test(r.b)&&!/HQ/.test(r.b),'the report\'s level-up badge points at the loadout screen',r);
});

/* ---------- 19: the last man down in a medic ring ---------- */
sec('19','the last man down inside a medic ring: the game waits for the ring to get him up',async()=>{
  await depot();
  r=await ev(()=>{addZones(REST_ZONES.wh);const z=HQ_ZONES.find(z=>z.k==='med');for(const e of enemies){e.x=900;e.y=-700;e.path=[];}
    players.forEach((p,i)=>{p.path=[];if(i){p.x=150+i*30;p.y=760;}else{p.x=z.x+8;p.y=z.y;}});
    for(const p of players.slice(1))damage(p,999,null);damage(players[0],999,null);update(1/30);
    const o={in:!!zoneAt(players[0].x,players[0].y),down:players.every(p=>p.downed),endAt:!!endAt,box:+players[0].boxRev.toFixed(2)};
    let n=0;while(players[0].downed&&n<200){update(1/30);n++;}o.up={t:+(n/30).toFixed(1),alive:alive(players[0]),hp:Math.round(players[0].hp),endAt:!!endAt,state};return o;});
  ok(r.in&&r.down&&!r.endAt,'all four down, the last of them lying in the ring: not lost yet',r);
  ok(r.up.alive&&r.up.t<=3.2&&!r.up.endAt&&r.up.state==='play','3 s later he is back up and the mission goes on',r.up);
  r=await ev(()=>{players[0].x=150;players[0].y=700;damage(players[0],999,null);update(1/30);return{box:players[0].boxRev,endAt:!!endAt};});
  ok(r.endAt,'down again outside any ring with the others still down: lost, as before',r);
});

/* ---------- run ---------- */
for(const[id,s]of Object.entries(S)){if(ONLY&&!ONLY.includes(id))continue;console.log(`--- ${id}: ${s.name}`);try{await s.fn();}catch(e){console.log('ERR in '+id,e.stack);fails++;}}
ok(!errors.length,'no page errors',errors.slice(0,3));
}catch(e){console.log('ERR',e.stack);fails++;}
await b.close();srv.close();console.log(fails?`${fails} FAILED`:'ALL OK');process.exit(fails?1:0);
})();
