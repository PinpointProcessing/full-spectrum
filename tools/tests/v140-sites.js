// v140, the two optional targets on Depot 9's wider map (Bryan, after Version 177: "Is there a way we could add these objective as
// additional optional objective in the warehouse map and make the warehouse map bigger?"): the power station and the radio tower.
// node tools/tests/v140-sites.js [port] [only]      (only: sections to run, e.g. 1,4; all of them without it)
//  1  the wider map: 1550 wide, the east fence at its edge, both sewer pipes hide a man, the footbridge and the second pipe are
//     ways over the canal, every post of the three new groups is free and can be walked to, every patrol's route is walkable,
//     the ways into both sites (the gate, the cut and the back door; the gate and the gap) and the four rooms' doorways
//  2  the start: lit, their radios working, 38 men in eight groups, the panel and the tower's C4 spot there to use, the
//     searchlight on and moving; the objective list has the two optional lines
//  3  THE PANEL by a real order: 3 s and every lamp is out, their eyes reach .63 of what they did (an unaware man 27 m to 17 m,
//     an alerted man's reach 38 m to 24 m), torches on, the heavy gun's searchlight and the mast's off, the station's own men
//     alerted to the panel and nobody else, the chip says a repair team is on its way
//  4  the repair team: three men out of the depot after 25 s, seeing as badly as the rest, walking to the panel; 20 s of work
//     there and the lights are back: lamps on, eyes as they were, torches gone, the panel there to shut down again; the second
//     cut stays (no second team, and the men who mended it, calm at the panel again, don't mend it a second time)
//  5  the repair team killed on the way: the lights stay off; killed at work: no arc round the panel or countdown left behind
//  6  the tower by a real order: C4 at the mast's foot, the planter runs clear, 8 s, and it's down: the mast leaning, their
//     radios dead (commsDown), the searchlight off; a radio call then reaches the caller's own area only and brings nobody
//  7  the tower by blasts: one within 2.5 m, or two within 6 m (the banner says to hit it again after the first); with the
//     tower standing a radio call alerts everyone and brings reinforcements
//  8  the searchlight: a man standing in its path is found when the pool has been on him .9 s (the compound alerted to where
//     he is, his team caught, the ring at the top filling first); a man against the compound's wall is never lit; with the
//     power cut there is no searchlight
//  9  the line blown with the tower standing: their alarm, backup in a minute, eight men in through the east gate; with the
//     tower down: the alarm rings, no backup comes
// 10  checkpoints and saves: the station's men down is a checkpoint with its medic station and ammo drop; the compound's too;
//     a save keeps the power cut and the tower down, a Continue has the lamps out, their eyes short, the mast leaning and the
//     radios dead; a new game after it starts lit with the mast standing
//     ; a save from before v140, with nothing about the sites in it, continues lit with the radios on and both sites manned
// 11  the rooms: a BREACH marker at the control building, the generator hall and the relay hut while someone's inside
// 12  the radio check-in: with the tower standing a man killed quietly is missed and men go to look; with it down nobody does
const {chromium}=require('playwright');const path=require('path');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9740,ONLY=process.argv[3]?process.argv[3].split(','):null,ROOT=process.env.REPO||path.resolve(__dirname,'../..');
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
page.setDefaultTimeout(180000);
const fresh=async(ls,seed)=>{
  await ev(ls=>{for(const k of['warehouseYard.save.v3','warehouseYard.armory.v1','warehouseYard.loadout.v1','warehouseYard.classes.v1','warehouseYard.squad.v1','warehouseYard.ops.v1','warehouseYard.kept.v1'])localStorage.removeItem(k);
    for(const[k,v]of Object.entries(ls||{})){if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));}location.reload();},ls||{});
  await page.waitForTimeout(1500);
  await ev(s=>{window.requestAnimationFrame=()=>0;window.CALM=false;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(s);
    window.lenOf=p=>{let d=0;for(let i=1;i<p.length;i++)d+=hyp(p[i].x-p[i-1].x,p[i].y-p[i-1].y);return Math.round(d);};
    window.put=(list,x,y)=>list.forEach((p,i)=>{p.x=x+(i%2)*16;p.y=y+(i>>1)*16;p.path=[];});
    window.kill=f=>{for(const e of enemies)if(!e.dead&&f(e))silentKill(e,players[0]);for(const s of pendingSpawns.slice())if(f({grp:s.n,pending:true}))pendingSpawns.splice(pendingSpawns.indexOf(s),1);};
    window.noJeep=()=>{for(const e of enemies)if(e.veh){e.dead=true;e.hp=0;}};},seed||71);
};
// (CALM: nobody of theirs fires or throws while the test steps the game)
const step=(secs)=>ev(s=>{for(let i=0;i<Math.round(s*30);i++){if(window.CALM)for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}update(1/30);}hud();},secs);
const until=(cond,max)=>ev(([c,m])=>{const f=new Function('return ('+c+')');let n=0;while(!f()&&n<m*30){if(window.CALM)for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}update(1/30);n++;}hud();return{ok:!!f(),t:+(n/30).toFixed(1)};},[cond,max||30]);
const depot=async(seed,calm)=>{await fresh({},seed);await ev(c=>{window.CALM=c;},calm!==false);await ev(()=>startLevel3());await until('!landing',30);await step(.5);await ev(()=>{camPan=null;});};
const saved=()=>ev(()=>JSON.parse(localStorage.getItem('warehouseYard.save.v3')));
const S={};const sec=(id,name,fn)=>{S[id]={name,fn};};
let r;

sec('1','the wider map',async()=>{
  await depot();
  r=await ev(()=>{
    const o={W,east:EAST_X,can:gcan.width,fence:objs.some(q=>q.kind==='fence'&&q.x===W-8),oldFence:objs.some(q=>q.kind==='fence'&&q.x===W_OLD-8&&q.h>100),bad:[]},A=players[0];
    o.hide=[!!hideAt(95,100),!!hideAt(1185,100),!!hideAt(1300,100)];
    for(const e of enemies){if(e.veh||e.grp<5)continue;if(!isFree(e.x,e.y)&&!e.gunner)o.bad.push('post '+e.id);if(!findPath(A.x,A.y,e.x,e.y,FOOT))o.bad.push('path '+e.id);
      for(const q of e.route||[])if(!isFree(q.x,q.y)||!findPath(e.x,e.y,q.x,q.y,FOOT))o.bad.push('route '+e.id);}
    const P={gateIn:[1085,545],cutIn:[1120,330],northAisle:[1300,365],eastStrip:[1395,470],backDoor:[1410,770],panel:[1340,698],ctrl:[1240,740],hall:[1445,480],footN:[1455,50],footS:[1455,150],pipeN:[1185,50],pipeS:[1185,150],
      egate:[1400,-275],compGate:[1325,-450],gapIn:[1175,-570],hut:[1245,-630],mast:[1400,-566],wall:[1135,-500],train:[680,-705]};
    for(const[k,[x,y]]of Object.entries(P))if(!isFree(x,y)||!findPath(A.x,A.y,x,y))o.bad.push(k);
    // over the canal by the footbridge and by the second pipe: straight across, not round by a bridge
    o.foot=lenOf([{x:1455,y:50},...findPath(1455,50,1455,150)]);o.pipe=lenOf([{x:1185,y:50},...findPath(1185,50,1185,150)]);
    // the fence keeps them out but for the gate and the cut: from just outside the west fence to just inside it is a walk round
    o.round=lenOf([{x:1050,y:400},...findPath(1050,400,1080,400)]);
    o.doors=OUT_ROOMS.map(q=>doorsOf(q).length);o.grp=[5,6,7].map(n=>enemies.filter(e=>e.grp===n).length);
    return o;});
  ok(r.W===1550&&r.east===1550&&r.can===2325&&r.fence&&!r.oldFence,'1550 wide, the east fence at its edge, none at the old one',{W:r.W,east:r.east,can:r.can});
  ok(r.hide[0]&&r.hide[1]&&!r.hide[2],'both sewer pipes hide a man, the open canal does not',r.hide);
  ok(!r.bad.length,'every new post free and reachable, every route walkable, every way in',r.bad);
  ok(r.foot<120&&r.pipe<120,'the footbridge and the second pipe are ways straight over the canal',{foot:r.foot,pipe:r.pipe});
  ok(r.round>150,'the station\'s fence is walked round, by the gate or the cut',r.round);
  ok(r.doors.join()==='2,2,1,1'&&r.grp.join()==='6,4,2','the rooms\' doorways; six men at the station, four at the tower, two at the east gate',{doors:r.doors,grp:r.grp});
});

sec('2','the start: lit, radios on',async()=>{
  await depot();
  r=await ev(()=>({out:outage,dark:lamps.filter(L=>L.off&&!L.emerg).length,lamps:lamps.length,down:commsDown(),n:enemies.filter(e=>!e.veh).length,acts:ACTS.filter(a=>a.map==='out'&&a.avail()).map(a=>a.id),
    beam:SITE_M.beam&&SITE_M.beam.visible,pool:SITE_M.pool&&[Math.round(SITE_M.pool.position.x),Math.round(SITE_M.pool.position.z)],eye:Math.round(eyeOf(enemies.find(e=>e.id==='E62')).r),torch:enemies.filter(e=>e.torch).length}));
  ok(r.out&&r.out.comms&&r.out.lights&&!r.down&&r.dark===0,'lit and their radios working',{out:r.out,dark:r.dark,lamps:r.lamps});
  ok(r.n===37&&r.eye===270&&r.torch===0,'37 men and the jeep, eyes 27 m, no torches',{n:r.n,eye:r.eye,torch:r.torch});
  ok(r.acts.includes('pwrpanel')&&r.acts.includes('c4-tower'),'the panel and the tower\'s C4 spot are there to use',r.acts);
  const p0=r.pool;await step(2);r=await ev(()=>({beam:SITE_M.beam.visible,pool:[Math.round(SITE_M.pool.position.x),Math.round(SITE_M.pool.position.z)],li:[...$('#obj ol').children].map(l=>l.textContent)}));
  ok(r.beam&&(r.pool[0]!==p0[0]||r.pool[1]!==p0[1]),'the searchlight is on and moving',{p0,p1:r.pool});
  ok(r.li.length===5&&/power/i.test(r.li[2])&&/radio tower/i.test(r.li[3])&&/train/i.test(r.li[4]),'the objective list: the line, the intel, the power, the tower, the train',r.li);
});

sec('3','THE PANEL',async()=>{
  await depot();
  await ev(()=>{noJeep();kill(e=>e.id==='E64'||e.id==='E65');put([players[0]],1330,760);select([players[0]]);});
  r=await ev(()=>{const a=ACTS.find(a=>a.id==='pwrpanel');const sn=enemies.find(e=>e.onTower),hv=enemies.find(e=>e.heavy);window.E0={r:eyeOf(enemies.find(e=>e.id==='E22')).r,sn:eyeOf(sn).r,hv:hv&&hv.slight&&hv.slight.visible};orderUse(a);return{go:useGos.length,E0:window.E0};});
  ok(r.go===1,'a tap on the panel sends him to it',r);const E0=r.E0;
  r=await until('pwr.cut',12);
  const d=await ev(()=>{const e=enemies.find(e=>e.id==='E22'),sn=enemies.find(e=>e.onTower),hv=enemies.find(e=>e.heavy),st=enemies.filter(e=>e.grp===5&&!e.dead),oth=enemies.filter(e=>e.grp<5&&!e.dead&&!e.veh);
    return{t:pwr.cutT,lit:lamps.filter(L=>!L.off&&!L.emerg&&!L.fire).length,em:lamps.length,out:outage.lights,eye:+eyeOf(e).r.toFixed(1),cone:e.eye.cone,reach:Math.round(e.reach),sn:Math.round(eyeOf(sn).r),torch:enemies.filter(e=>!e.dead&&!e.veh&&e.torch).length,men:enemies.filter(e=>!e.dead&&!e.veh).length,
      hv:hv&&hv.slight&&hv.slight.visible,beam:SITE_M.beam.visible,st:st.map(e=>[e.id,e.alerted,e.lkp&&Math.round(e.lkp.x)]),oth:oth.filter(e=>e.alerted).length,chip:$('#outChip').hidden?'':$('#outChip').textContent,note:$('#notice').textContent,panel:ACTS.find(a=>a.id==='pwrpanel').avail(),hemi:hemi.userData.base};});
  ok(r.ok&&r.t>=3&&r.t<9,'3 s at the panel and the power is cut',r);
  ok(d.lit===0&&d.out===false,'every lamp out',{lit:d.lit,out:d.out});
  ok(Math.abs(d.eye-170.1)<.2&&d.cone<=.9&&d.reach===239,'an unaware man\'s eyes 27 m to 17 m in a narrower cone, his reach 38 m to 24 m',{eye:d.eye,cone:d.cone,reach:d.reach});
  ok(E0.r===270&&d.sn<E0.sn*.7&&d.torch===d.men,'the sniper sees less too; everyone carries a torch',{sn0:E0.sn,sn:d.sn,torch:d.torch,men:d.men});
  ok(E0.hv===true&&d.hv===false&&d.beam===false,'the heavy gun\'s searchlight and the mast\'s are off',{hv0:E0.hv,hv:d.hv,beam:d.beam});
  ok(d.st.length===4&&d.st.every(q=>q[1]&&q[2]===1340)&&d.oth===0,'the station\'s own men go to look at the panel; nobody else is alerted',{st:d.st,oth:d.oth});
  ok(/Repair team/.test(d.chip)&&/repair team/i.test(d.note)&&!d.panel,'the chip and the notice say a repair team is coming; the panel is done with',{chip:d.chip,note:d.note});
});

sec('4','the repair team mends it',async()=>{
  await depot();
  await ev(()=>{noJeep();kill(e=>e.grp===5);pwrCut(null);});
  r=await until('pwr.team',40);
  let d=await ev(()=>({t:+(simT-pwr.cutT).toFixed(1),n:(pwr.team||[]).length,ids:(pwr.team||[]).map(e=>e.id),at:(pwr.team||[]).map(e=>[Math.round(e.x),Math.round(e.y)]),eye:(pwr.team||[]).map(e=>+eyeOf(e).r.toFixed(0)),want:Math.round(300*EYE_K*SITE.dark.k*(alertStage()>=1?1.15:1)),al:(pwr.team||[]).filter(e=>e.alerted).length}));
  ok(r.ok&&Math.abs(d.t-25)<1&&d.n===3&&d.at.every(q=>q[0]>720&&q[0]<770)&&d.al===0,'25 s after the cut three men leave the depot\'s east door, not alerted',d);
  ok(d.eye.every(v=>v===d.want),'they see as badly as the rest',{eye:d.eye,want:d.want});
  r=await until('pwr.team&&pwr.team.every(e=>e.path.length)',6);ok(r.ok,'all three are walking',r);
  r=await until('pwr.fixT>0',240);d=await ev(()=>({t:+(simT-pwr.cutT).toFixed(0),near:pwr.team.map(e=>Math.round(hyp(e.x-PSTN.panel.x,e.y-PSTN.panel.y-14))),chip:$('#outChip').textContent}));
  ok(r.ok&&d.near.some(v=>v<34)&&/Lights back/.test(d.chip),'they get to the panel and start on it; the chip counts down',{r,d});
  r=await until('!pwr.cut',30);
  d=await ev(()=>({fix:r=>0,lit:lamps.filter(L=>!L.off&&!L.emerg).length,dark:lamps.filter(L=>L.off&&!L.emerg).length,out:outage.lights,eye:Math.round(eyeOf(enemies.find(e=>e.id==='E22')).r),want:Math.round(300*EYE_K*(alertStage()>=1?1.15:1)),reach:enemies.find(e=>e.id==='E22').reach,torch:enemies.filter(e=>e.torch).length,
    panel:ACTS.find(a=>a.id==='pwrpanel').avail(),note:$('#notice').textContent,done:pwr.teamDone,em:lamps.filter(L=>L.emerg&&!L.off).length}));
  ok(r.ok&&r.t>=19&&r.t<=22,'20 s of work and the lights are back',r);
  ok(d.dark===0&&d.out===true&&d.eye===d.want&&d.reach===undefined&&d.torch===0,'lamps on, eyes as they were, the torches gone',d);
  ok(d.panel&&/back on/i.test(d.note),'the panel can be shut down again, and the notice says so',{panel:d.panel,note:d.note});
  await ev(()=>pwrCut(null));await step(60);
  d=await ev(()=>({cut:pwr.cut,team:(pwr.team||[]).filter(e=>!e.dead).length,all:enemies.filter(e=>/^F/.test(e.id)).length,chip:$('#outChip').hidden,fix:pwr.fixT}));
  ok(d.cut&&d.all===3&&d.fix===0&&d.chip,'the second cut stays: no second team, nobody mends it',d);
  // the men who mended it are back at the panel, calm again (a hunt that ended there): the job isn't theirs any more
  await ev(()=>{const P=PSTN.panel;for(const[i,e]of pwr.team.entries()){e.x=P.x+(i-1)*14;e.y=P.y+16+(i%2)*12;e.path=[];e.sup=0;giveUp(e);}});await step(30);
  d=await ev(()=>({cut:pwr.cut,fix:pwr.fixT,near:pwr.team.map(e=>Math.round(hyp(e.x-PSTN.panel.x,e.y-PSTN.panel.y-14))),calm:pwr.team.filter(e=>!e.dead&&!e.alerted&&!e.path.length).length}));
  ok(d.near.some(v=>v<34)&&d.calm>0&&d.cut&&d.fix===0,'nor do the men who mended it, standing calm at the panel again for 30 s',d);
});

sec('5','the repair team killed',async()=>{
  await depot();
  await ev(()=>{noJeep();kill(e=>e.grp===5);pwrCut(null);});
  await until('pwr.team',40);await step(3);
  await ev(()=>{for(const e of pwr.team)silentKill(e,players[0]);});await step(1);
  r=await ev(()=>({team:pwr.team,done:pwr.teamDone,cut:pwr.cut,ban:$('#banner').textContent}));
  ok(r.team===null&&r.done&&r.cut&&/lights stay off/i.test(r.ban),'the team down: the lights stay off, and the banner says so',r);
  await step(60);r=await ev(()=>({cut:pwr.cut,dark:lamps.filter(L=>L.off&&!L.emerg).length,f:enemies.filter(e=>/^F/.test(e.id)&&!e.dead).length}));
  ok(r.cut&&r.dark>20&&r.f===0,'a minute on: still dark, nobody else sent',r);
  // killed while they work on it: the arc round the panel goes with them (the station's dead taken away first: a man who
  // finds one of them goes to look and raises the alarm before he gets to the panel)
  await depot();
  await ev(()=>{noJeep();kill(e=>e.grp===5);pwrCut(null);});
  await until('pwr.team',40);await ev(()=>{bodies.length=0;const P=PSTN.panel;for(const[i,e]of pwr.team.entries()){e.x=P.x+(i-1)*14;e.y=P.y+16+(i%2)*12;e.path=[];}});
  r=await until('pwr.fixT>2',12);const f0=await ev(()=>pwr.fixT);
  await ev(()=>{for(const e of pwr.team)silentKill(e,players[0]);});await step(1);
  const f1=await ev(()=>({fix:pwr.fixT,team:pwr.team,cut:pwr.cut,chip:$('#outChip').hidden?'':$('#outChip').textContent}));
  ok(r.ok&&f0>2&&f1.fix===0&&f1.team===null&&f1.cut&&!/Lights back/.test(f1.chip),'killed at the panel with the work begun: no arc and no countdown left behind',{f0,f1});
});

sec('6','the tower by C4',async()=>{
  await depot();
  await ev(()=>{noJeep();kill(e=>e.grp===6);put([players[0],players[1]],1380,-540);select([players[0]]);});
  r=await ev(()=>{orderUse(ACTS.find(a=>a.id==='c4-tower'));return{go:useGos.length};});ok(r.go===1,'a tap on the mast\'s ring sends him to plant',r);
  r=await until('c4s.length>0',12);ok(r.ok,'the charge is set',r);
  await step(1);r=await ev(()=>({run:players[0].path.length>0||hyp(players[0].x-1400,players[0].y+566)>30,fuse:c4s[0]&&+(c4s[0].at-simT).toFixed(1)}));ok(r.run&&r.fuse>5&&r.fuse<8,'he runs clear; the fuse is burning',r);
  r=await until('twr.down',12);
  const d=await ev(()=>{const o=SITE_M.mast;return{hp:players.map(p=>Math.round(p.hp)),lean:+o.mesh.rotation.z.toFixed(2),light:o.light.visible,comms:outage.comms,down:commsDown(),beam:SITE_M.beam.visible,act:ACTS.find(a=>a.id==='c4-tower').avail(),note:$('#notice').textContent,li:[...$('#obj ol').children].map(l=>l.className)[3]};});
  ok(r.ok&&d.lean===.6&&!d.light&&d.comms===false&&d.down&&!d.beam&&!d.act,'the mast is down: leaning, its light out, their radios dead, no searchlight',{r,d});
  ok(d.hp.every(h=>h===100)&&/Radio tower down/.test(d.note)&&/done/.test(d.li),'nobody of ours hurt; the notice; the list strikes it through',{hp:d.hp,note:d.note,li:d.li});
  // a radio call now: the caller's own area only, nobody comes
  await step(45);   // (the blast's own alarm over: whoever it woke has stood down or gone to look)
  await ev(()=>{window.WAS=new Set(enemies.filter(e=>e.alerted).map(e=>e.id));const e=enemies.find(e=>e.id==='E64');alertOne(e,{x:e.x,y:e.y},false);});
  r=await until('enemies.find(e=>e.id==="E64").called',10);
  const c=await ev(()=>({st:enemies.filter(e=>e.grp===5&&!e.dead&&e.alerted).length,stN:enemies.filter(e=>e.grp===5&&!e.dead).length,oth:enemies.filter(e=>e.grp!==5&&!e.dead&&!e.veh&&e.alerted&&!WAS.has(e.id)).map(e=>e.id),reinf:!!reinf,ban:$('#banner').textContent}));
  ok(r.ok&&c.st===c.stN&&c.oth.length===0&&!c.reinf&&/tower's down/.test(c.ban),'a radio call from the station reaches the station only and brings nobody',c);
});

sec('7','the tower by blasts; a call with it standing',async()=>{
  await depot();
  await ev(()=>{noJeep();});
  r=await ev(()=>{explode(1400,-590+12+40,null,true);const a={hp:twr.hp,down:twr.down,ban:$('#banner').textContent};explode(1400+12+45,-590,null,true);return{a,b:{hp:twr.hp,down:twr.down}};});
  ok(r.a.hp===50&&!r.a.down&&/Hit it again/.test(r.a.ban)&&r.b.down,'a blast 4 m off: damaged, "Hit it again"; a second one brings it down',r);
  await depot();await ev(()=>{noJeep();});
  r=await ev(()=>{explode(1400,-590+12+70,null,true);const far=twr.hp;explode(1400+12+15,-590,null,true);return{far,down:twr.down};});
  ok(r.far===100&&r.down,'a blast 7 m off does nothing; one within 2.5 m brings it down',r);
  // the tower standing: a call alerts everyone and brings reinforcements
  await depot();await ev(()=>{noJeep();const e=enemies.find(e=>e.id==='E64');alertOne(e,{x:e.x,y:e.y},false);});
  r=await until('enemies.find(e=>e.id==="E64").called',10);
  const c=await ev(()=>({all:enemies.filter(e=>!e.dead&&!e.veh&&!e.alerted).length,reinf:reinf&&reinf.obj,ban:$('#banner').textContent}));
  ok(r.ok&&c.all===0&&c.reinf===5&&/Reinforcements/.test(c.ban),'with the tower standing a call alerts everyone and brings reinforcements to the station',c);
});

sec('8','the searchlight',async()=>{
  await depot();
  await ev(()=>{noJeep();put([players[0]],1092,-560);put([players[1]],1135,-500);select([players[0]]);});
  let ring=0;for(let i=0;i<260&&!(await ev(()=>!!twr.hold));i++){await step(.12);ring=Math.max(ring,await ev(()=>siteAware()));}   // (a whole sweep there and back is 23 s)
  r=await ev(()=>({hold:!!twr.hold,who:twr.hold&&twr.hold.u.id,contact,seenA:!!teamSeen.A,g6:enemies.filter(e=>e.grp===6&&!e.dead).map(e=>[e.alerted,e.lkp&&Math.round(e.lkp.x)]),oth:enemies.filter(e=>e.grp!==6&&!e.dead&&e.alerted).length,ban:$('#banner').textContent,lit1:twr.lit.A2||0}));
  ok(r.hold&&r.who==='A1'&&r.contact&&r.seenA,'a man standing in its path is found: his team caught',r);
  ok(ring>.2&&ring<1,'the ring at the top was filling first',ring);
  ok(r.g6.every(q=>q[0]&&Math.abs(q[1]-1092)<8)&&r.oth===0&&/searchlight/i.test(r.ban),'the compound is alerted to where he is, nobody else; the banner says what found him',{g6:r.g6,oth:r.oth,ban:r.ban});
  // against the wall: never lit, over two whole sweeps
  await depot();await ev(()=>{noJeep();put([players[1]],1135,-500);});
  let mx=0;for(let i=0;i<50;i++){await step(1);mx=Math.max(mx,await ev(()=>twr.lit.A2||0));}
  r=await ev(()=>({hold:!!twr.hold,contact,al:enemies.filter(e=>e.grp===6&&e.alerted).length}));
  ok(!r.hold&&!r.contact&&mx===0&&r.al===0,'a man against the compound\'s wall is never in its pool',{r,mx});
  await ev(()=>{kill(e=>e.grp===5);pwrCut(null);put([players[0]],1092,-560);});await step(30);
  r=await ev(()=>({beam:SITE_M.beam.visible,pool:SITE_M.pool.visible,hold:!!twr.hold,contact}));
  ok(!r.beam&&!r.pool&&!r.hold&&!r.contact,'the power cut: no searchlight, a man in its path isn\'t found',r);
});

sec('9','the line blown: backup by the east gate, or none',async()=>{
  const charges=()=>ev(()=>{for(const s of DEP_C4){const a=ACTS.find(a=>a.depC4===s.k);c4Set(players[0],a.c4);}for(let k=0;k<5;k++)update(1/30);});
  await depot();await ev(()=>{noJeep();put(players,560,-500);});await charges();
  await ev(()=>depDetonate());r=await until('dep.alarmT>0',10);
  let d=await ev(()=>({backup:dep.backup&&Math.round(dep.backup.at-simT),comms:outage.comms,note:$('#notice').textContent}));
  ok(r.ok&&d.backup>=59&&d.comms&&/Backup is on its way/.test(d.note),'the tower standing: their alarm, backup in a minute',d);
  r=await until('dep.backup&&dep.backup.came',70);d=await ev(()=>({n:enemies.filter(e=>/^B6/.test(e.id)).length,x:enemies.filter(e=>/^B6/.test(e.id)).map(e=>Math.round(e.x)),hunt:enemies.filter(e=>/^B6/.test(e.id)&&e.alerted).length}));
  ok(r.ok&&d.n===8&&d.x.every(x=>x>1450)&&d.hunt===8,'eight men in through the east gate, hunting',d);
  await step(25);d=await ev(()=>({west:enemies.filter(e=>/^B6/.test(e.id)&&!e.dead&&e.x<1250).length}));ok(d.west>=6,'25 s on they are well on their way to the hall',d);
  await depot();await ev(()=>{noJeep();put(players,560,-500);twrDown();});await charges();
  await ev(()=>depDetonate());r=await until('dep.alarmT>0',10);await page.waitForTimeout(2900);
  d=await ev(()=>({backup:dep.backup,comms:outage.comms,note:$('#notice').textContent,ban:$('#banner').textContent,al:enemies.filter(e=>!e.dead&&!e.veh&&!e.alerted).length,chip:$('#outChip').hidden}));
  ok(r.ok&&d.backup===null&&d.comms===false&&/It isn't: the tower is down/.test(d.note)&&/No backup/.test(d.ban)&&d.chip,'the tower down: the alarm rings, the card says no backup is coming, none does',d);
  ok(d.al===0,'everyone still on the map is alerted to the hall all the same',d.al);
  await step(70);d=await ev(()=>({b:enemies.filter(e=>/^B6/.test(e.id)).length}));ok(d.b===0,'70 s on: nobody came',d);
});

sec('10','checkpoints and saves',async()=>{
  await depot();
  await ev(()=>{noJeep();put(players,1250,600);kill(e=>e.grp===5);lastNoiseT=simT-9;});
  r=await until('finished[5]',20);let s=await saved();
  let d=await ev(()=>({zones:hq&&HQ_ZONES?HQ_ZONES.filter(z=>z.x>1100&&z.y>500).map(z=>z.k):null,chip:$('#savedChip').textContent}));
  ok(r.ok&&s&&s.stage==='ps'&&s.cleared.includes(5)&&d.zones&&d.zones.length===2&&/Power station/.test(d.chip),'the station\'s men down: a checkpoint, its medic station and ammo drop, the save',{r,stage:s&&s.stage,cleared:s&&s.cleared,d});
  await ev(()=>{pwrCut(null);twrDown();put(players,1320,-480);kill(e=>e.grp===6);lastNoiseT=simT-9;});
  r=await until('finished[6]',20);s=await saved();
  ok(r.ok&&s.stage==='rt'&&s.cleared.includes(6)&&s.dep&&s.dep.site&&s.dep.site.cut&&s.dep.site.down,'the compound\'s men down: a checkpoint; the save keeps the power cut and the tower down',{r,stage:s.stage,cleared:s.cleared,site:s.dep&&s.dep.site});
  r=await ev(()=>{const c=continueGame();for(let i=0;i<45;i++)update(1/30);const o=SITE_M.mast,e=enemies.find(e=>e.id==='E22');
    return{c,cut:pwr.cut,down:twr.down,lean:+o.mesh.rotation.z.toFixed(2),comms:outage.comms,lights:outage.lights,dark:lamps.filter(L=>L.off&&!L.emerg).length,eye:e&&Math.round(eyeOf(e).r),torch:!!(e&&e.torch),fin:[!!finished[5],!!finished[6]],
      g5:enemies.filter(e=>e.grp===5&&!e.dead).length,g6:enemies.filter(e=>e.grp===6&&!e.dead).length,at:[Math.round(players[0].x),Math.round(players[0].y)],zones:HQ_ZONES.length,panel:ACTS.find(a=>a.id==='pwrpanel').avail(),c4:ACTS.find(a=>a.id==='c4-tower').avail(),beam:SITE_M.beam.visible};});
  ok(r.c&&r.cut&&r.down&&r.lean===.6&&r.comms===false&&r.lights===false&&r.dark>20&&r.eye===170&&r.torch,'Continue: the lamps out, their eyes short, the mast leaning, the radios dead',r);
  ok(r.fin[0]&&r.fin[1]&&r.g5===0&&r.g6===0&&r.zones===4&&!r.panel&&!r.c4&&!r.beam&&r.at[0]>1200&&r.at[1]<-400,'both sites still cleared, their stations back, nothing left to use there, the squad at the compound',r);
  r=await ev(()=>{startLevel3();let n=0;while(landing&&n++<2000)update(1/30);for(let i=0;i<20;i++)update(1/30);const o=SITE_M.mast;
    return{cut:pwr.cut,down:twr.down,lean:o.mesh.rotation.z,light:true,comms:outage.comms,lights:outage.lights,dark:lamps.filter(L=>L.off&&!L.emerg).length,g5:enemies.filter(e=>e.grp===5&&!e.dead).length,g6:enemies.filter(e=>e.grp===6&&!e.dead).length,eye:Math.round(eyeOf(enemies.find(e=>e.id==='E22')).r)};});
  ok(!r.cut&&!r.down&&r.lean===0&&r.comms&&r.lights&&r.dark===0&&r.g5===6&&r.g6===4&&r.eye===270,'a new game after it: lit, the mast standing, both sites manned',r);
  // a save from before v140: nothing about the two sites in it, areas 5 and 6 unknown to it, and the ledger it went by saying both were done
  r=await ev(s=>{const o=JSON.parse(JSON.stringify(s));o.stage='br';o.cleared=[0,1];delete o.dep.site;localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true,power:true}));localStorage.setItem('warehouseYard.save.v3',JSON.stringify(o));
    const c=continueGame();for(let i=0;i<45;i++)update(1/30);
    return{c,cut:pwr.cut,down:twr.down,cd:commsDown(),comms:outage.comms,lights:outage.lights,dark:lamps.filter(L=>L.off&&!L.emerg).length,g5:enemies.filter(e=>e.grp===5&&!e.dead).length,g6:enemies.filter(e=>e.grp===6&&!e.dead).length,fin:[!!finished[0],!!finished[1],!!finished[5],!!finished[6]],at:[Math.round(players[0].x),Math.round(players[0].y)]};},s);
  ok(r.c&&!r.cut&&!r.down&&!r.cd&&r.comms&&r.lights&&r.dark===0&&r.g5===6&&r.g6===4&&r.fin.join()==='true,true,false,false','a save from before v140 (no sites in it, the old ledger saying both were done): Continue is lit, the radios on, both sites manned, its own checkpoints kept',r);
});

sec('11','the rooms',async()=>{
  await depot();
  const at=async(x,y)=>{await ev(([x,y])=>{noJeep();put([players[0],players[1]],x,y);select([players[0],players[1]]);breachT=-1;},[x,y]);return ev(()=>{const b=breachSpot();return b&&{room:b.room.name,door:[Math.round(b.door.x),Math.round(b.door.y)]};});};
  r=await at(1240,610);ok(r&&r.room==='the control room'&&r.door[1]===655,'outside the control building\'s front door: BREACH there',r);
  r=await at(1420,770);ok(r&&r.room==='the panel room'&&r.door[0]===1385,'outside its back door: BREACH into the panel room',r);
  r=await at(1460,570);ok(r&&r.room==='the generator hall','outside the generator hall: BREACH',r);
  r=await at(1245,-570);ok(r&&r.room==='the relay hut','outside the relay hut: BREACH',r);
  await ev(()=>kill(e=>e.id==='E73'));r=await at(1245,-570);ok(!r,'the hut empty: no marker',r);
});

sec('12','the radio check-in needs the tower',async()=>{
  // (layers.js's checkInTick: a man killed with nobody knowing is missed at the next check-in and the two nearest go to look)
  const one=async(down)=>{
    await depot();
    return ev(d=>{noJeep();if(d)twrDown(true);const v=enemies.find(e=>e.grp===2&&!e.dead&&!e.radio)||enemies.find(e=>e.grp===2&&!e.dead);
      for(const e of enemies)if(!e.dead)e.called=true;
      silentKill(v,players[0]);const b=bodies.find(b=>b.id===v.id);for(let i=0;i<30;i++)update(1/30);
      $('#banner').textContent='';checkT=.05;for(let i=0;i<30;i++)update(1/30);
      return{v:v.id,body:!!b,found:b&&!!b.found,checked:!!v.checked,go:enemies.filter(e=>!e.dead&&e.bodyGo).map(e=>e.id),ban:$('#banner').textContent,alert:typeof alertStage==='function'?alertStage():null};},down);
  };
  r=await one(false);ok(r.body&&r.checked&&r.go.length>=1&&/radio check-in: no answer/.test(r.ban),'the tower standing: he is missed, men go to look',r);
  r=await one(true);ok(r.body&&!r.checked&&!r.go.length&&!/check-in/.test(r.ban),'the tower down: no check-in, nobody goes',r);
});

for(const[id,s]of Object.entries(S)){if(ONLY&&!ONLY.includes(id))continue;console.log(`--- ${id}: ${s.name}`);try{await s.fn();}catch(e){fails++;console.log('FAIL section '+id+' threw: '+(e&&e.message||e).toString().slice(0,400));}}
ok(!errors.length,'no page errors',errors.slice(0,4));
}finally{await b.close();srv.close();}
console.log(fails?`FAILED: ${fails}`:'ALL OK');process.exit(fails?1:0);
})();
