// The scenes the camera drafts are judged on. Each: led (the operations ledger), start (in the page), setup (in the page, after
// the squad is ashore: place the men, give the orders, run the game to the moment), today ([x,y,zoom,yaw,tilt]: the game's own
// camera as a player would have it there), team (whose view).
// Everything in `setup` runs inside the page with the frame loop stopped; helpers there: __step(sec), __place(id,x,y,ang), __go(ids,x,y)
const PAGE_HELPERS=()=>{
  window.__step=(sec,dt=1/30)=>{for(let i=0;i<Math.round(sec/dt);i++){update(dt);syncUnits(simT);}};
  window.__P=id=>players.find(p=>p.id===id);
  window.__place=(id,x,y,ang)=>{const p=__P(id);Object.assign(p,{x,y,path:[],lx:0,ly:0,peek:null,supT:null,focus:null});if(ang!=null)p.ang=ang;return p;};
  window.__go=(ids,x,y)=>{const m=ids.map(__P);select(m);const as=makeAssign(m,x,y);if(as.length)commit(as);return as.length;};
  window.__quiet=keep=>{if(!keep)callouts=[];if(typeof tutStop==='function')tutStop();if(typeof tut!=='undefined')tut.on=false;camPan=null;camFollow=null;for(const id of['tut','tutPin','notice'])if($('#'+id))$('#'+id).hidden=true;const b=$('#banner');if(b)b.classList.remove('show');const bt=$('#bigText');if(bt)bt.textContent='';};
  window.__hp=()=>{for(const p of players){p.hp=100;p.downed=false;p.dead=false;p.sup=Math.min(p.sup,.3);}};
};
const SCENES={
  // (1) Kilo Relay: Alpha coming up from the beach to the lit gate, the two gate guards ahead
  'l1-gate':{title:'Kilo Relay: up to the lit gate',led:null,start:()=>startLevel1(),
    landed:()=>{let n=0;while((heli||players.some(p=>p.path.length))&&n<1500){update(1/30);n++;}},
    setup:()=>{__quiet();for(const e of L1.fence)silentKill(e,players[0]);   // (the shed's guard already dealt with)
      __place('A1',392,716,-2.2);__place('A2',414,726,-2.2);__place('B1',300,768,-Math.PI/2);__place('B2',322,776,-Math.PI/2);
      __go(['A1','A2'],338,654);__step(.9);__quiet();},
    today:['mid','mid',3,0,0,0,-60],team:'A'},
  // (2) Kilo Relay's yard in a firefight
  'l1-fight':{title:'Kilo Relay: the fight in the yard',led:null,start:()=>startLevel1(),
    landed:()=>{let n=0;while((heli||players.some(p=>p.path.length))&&n<1500){update(1/30);n++;}},
    setup:()=>{__quiet();for(const e of[...L1.fence,...L1.gate])silentKill(e,players[0]);
      __place('A1',166,490,-1.2);__place('A2',196,490,-1.2);__place('B1',426,516,-1.9);__place('B2',452,556,-1.9);
      select([__P('A1'),__P('A2')]);
      for(const e of L1.yard)alertOne(e,{x:180,y:490},false);startContact(null,false,{x:180,y:490});
      // run the fight until a frame with tracers and a flash in it, a few seconds in
      let n=0,ok=false;while(n<900){update(1/60);syncUnits(simT);__hp();for(const e of L1.yard){e.hp=Math.max(e.hp,60);e.dead=false;}n++;
        if(n>150&&tracers.length>=2&&flashes.length>=1&&flashes.some(f=>f.t>.03&&f.t<.055)){ok=true;break;}}   // (a flash half gone: at its peak the muzzle light, tuned for the high camera, burns the shooter pale from close up)
      __quiet(1);return{n,ok,tr:tracers.length,fl:flashes.length};},
    today:[250,440,3,0,0],team:'A'},
  // (3a) Hollis Station from the cove, looking up at the lit station
  'l2-cove':{title:'Hollis Station: from the cove, lights on',led:{comms:true},start:()=>startLevel2(),
    landed:()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);},
    setup:()=>{__quiet();const a=Math.atan2(452-760,335-150);__place('A1',150,760,a);__place('A2',172,772,a);__place('B1',96,790,a);__place('B2',120,800,a);
      __go(['A1','A2'],215,716);__step(.8);__quiet();},
    today:['mid','mid',2.4,0,0,40,-120],team:'A'},
  // (3b) Hollis Station after the power cut: torches in the dark
  'l2-dark':{title:'Hollis Station: power cut, torches',led:{comms:true},start:()=>startLevel2(),
    landed:()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);},
    setup:()=>{__quiet();for(const e of[...L2.camp,...L2.gate])silentKill(e,players[0]);
      const a=Math.atan2(388-440,250-398);__place('A1',398,440,a);__place('A2',420,456,a);__place('B1',470,470,a);__place('B2',492,480,a);
      select([__P('A1'),__P('A2')]);powerDown(__P('A1'));
      // their men come hunting through the yard with torches: three of them 19 to 24 m ahead, a second on
      const put=(id,x,y)=>{const e=enemies.find(e=>e.id===id);Object.assign(e,{x,y,path:[],route:null});e.ang=Math.atan2(440-y,398-x);alertOne(e,{x:330,y:430},false);return e;};
      const E=[put('Y1',214,402),put('Y2',250,318),put('Y3',196,350)];
      __step(1.2);__hp();for(const e of E){e.vis=true;e.seen=true;}__quiet();
      return{lit:lamps.filter(L=>!L.off).length,torch:enemies.filter(e=>e.torch&&!e.dead).length,E:E.map(e=>[e.id,Math.round(e.x),Math.round(e.y),+e.ang.toFixed(2),e.path.length]),contact};},
    today:[300,360,2.8,0,0],team:'A',keepVis:1},
  // (3c) Hollis Station's yard in a firefight, the lights on (v135's sheet: each view standing and in a fight)
  'l2-fight':{title:'Hollis Station: the fight in the yard',led:{comms:true},start:()=>startLevel2(),
    landed:()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);},
    setup:()=>{__quiet();for(const e of[...L2.camp,...L2.gate])silentKill(e,players[0]);
      const a=Math.atan2(388-440,250-398);__place('A1',398,440,a);__place('A2',420,456,a);__place('B1',470,470,a);__place('B2',492,480,a);
      select([__P('A1'),__P('A2')]);
      const put=(id,x,y)=>{const e=enemies.find(e=>e.id===id);Object.assign(e,{x,y,path:[],route:null});e.ang=Math.atan2(440-y,398-x);alertOne(e,{x:398,y:440},false);return e;};
      const E=[put('Y1',214,402),put('Y2',250,318),put('Y3',196,350)];startContact(null,false,{x:398,y:440});
      let n=0,ok=false;while(n<900){update(1/60);syncUnits(simT);__hp();for(const e of E){e.hp=Math.max(e.hp,60);e.dead=false;}n++;
        if(n>150&&tracers.length>=2&&flashes.length>=1&&flashes.some(f=>f.t>.03&&f.t<.055)){ok=true;break;}}
      for(const e of E){e.vis=true;e.seen=true;}__quiet(1);return{n,ok,tr:tracers.length,fl:flashes.length};},
    today:[300,380,2.8,0,0],team:'A',keepVis:1},
  // (4a) Depot 9: on the main bridge looking north at the defences (the grid down: their men on torches)
  'l3-bridge':{title:'Depot 9: on the bridge, the defences ahead',led:{comms:true,power:true},start:()=>startLevel3(),
    landed:()=>{let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);},
    setup:()=>{__quiet();for(const e of enemies)if(e.grp===0)silentKill(e,players[0]);
      __place('A1',462,150,-Math.PI/2);__place('A2',490,158,-Math.PI/2);__place('B1',394,190,-Math.PI/2);__place('B2',558,190,-Math.PI/2);
      select([__P('A1'),__P('A2')]);__step(.3);
      for(const e of enemies)if(e.grp===1&&!e.dead){e.seen=true;e.vis=true;}__quiet();
      return{br:enemies.filter(e=>e.grp===1&&!e.dead).map(e=>[e.id,Math.round(e.x),Math.round(e.y),e.vis])};},
    today:[476,70,2.6,0,0],team:'A',keepVis:1},
  // (4c) Depot 9: the fight at the bridge (v135's sheet)
  'l3-fight':{title:'Depot 9: the fight at the bridge',led:{comms:true,power:true},start:()=>startLevel3(),
    landed:()=>{let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);},
    setup:()=>{__quiet();for(const e of enemies)if(e.grp===0)silentKill(e,players[0]);
      __place('A1',462,150,-Math.PI/2);__place('A2',490,158,-Math.PI/2);__place('B1',394,190,-Math.PI/2);__place('B2',558,190,-Math.PI/2);
      select([__P('A1'),__P('A2')]);const E=enemies.filter(e=>e.grp===1&&!e.dead);
      for(const e of E)alertOne(e,{x:476,y:150},false);startContact(null,false,{x:476,y:150});
      let n=0,ok=false;while(n<900){update(1/60);syncUnits(simT);__hp();for(const e of E){e.hp=Math.max(e.hp,60);e.dead=false;}n++;
        if(n>150&&tracers.length>=2&&flashes.length>=1&&flashes.some(f=>f.t>.03&&f.t<.055)){ok=true;break;}}
      for(const e of E){e.vis=true;e.seen=true;}__quiet(1);return{n,ok,tr:tracers.length,fl:flashes.length,A:[__P('A1'),__P('A2')].map(p=>[Math.round(p.x),Math.round(p.y)])};},
    today:[476,70,2.6,0,0],team:'A',keepVis:1},
  // (4b) Depot 9: inside the production hall, by the line
  'l3-hall':{title:'Depot 9: the production hall',led:{comms:true,power:true},start:()=>startLevel3(),
    landed:()=>{let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);},
    setup:()=>{__quiet();for(const e of enemies)if(e.grp!==4)silentKill(e,players[0]);
      const a=Math.atan2(-590-(-520),220-330);__place('A1',330,-520,a);__place('A2',352,-506,a);__place('B1',470,-512,Math.PI);__place('B2',492,-500,Math.PI);
      select([__P('A1'),__P('A2')]);__step(.4);__quiet();
      return{hall:enemies.filter(e=>e.grp===4&&!e.dead).map(e=>[e.id,Math.round(e.x),Math.round(e.y),e.vis])};},
    today:[300,-560,2.8,0,0],team:'A'},
  // (5) the lab: white rooms, cut-away walls
  'lab':{title:'The lab under Depot 9',led:{comms:true,power:true},start:()=>startLevel3(),
    landed:()=>{let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<30;i++)update(1/30);},
    setup:async()=>{__quiet();for(const e of enemies)if(e.grp===4)silentKill(e,players[0]);players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});
      gatherZone().find(g=>g.key==='lab').fn();await new Promise(r=>setTimeout(r,900));{const el=$('#fade');el.classList.remove('on');el.hidden=true;fading=false;}
      __quiet();__place('A1',318,336,0);__place('A2',344,322,0);__place('B1',250,326,0);__place('B2',228,336,0);
      // the hall pair coming along the main hall, 15 m on
      const put=(id,x,y)=>{const e=enemies.find(e=>e.id===id);Object.assign(e,{x,y,path:[],route:null,ang:Math.PI});return e;};const E=[put('I3',478,324),put('I4',500,338)];
      select([__P('A1'),__P('A2')]);__step(.3);__hp();for(const e of E){e.vis=true;e.seen=true;}__quiet();
      return{map:MAPID,floor:curFloor,contact,en:enemies.filter(e=>!e.dead).map(e=>[e.id,Math.round(e.x),Math.round(e.y)])};},
    today:[400,400,3,0,0],team:'A',keepVis:1},
  // (extra) looking south, the side of each map the high camera never shows
  'x-l1-south':{title:'Kilo Relay: heading back south to the beach',led:null,start:()=>startLevel1(),
    landed:()=>{let n=0;while((heli||players.some(p=>p.path.length))&&n<1500){update(1/30);n++;}},
    setup:()=>{__quiet();for(const e of enemies.slice())if(!e.dead)silentKill(e,players[0]);
      __place('A1',336,600,Math.PI/2);__place('A2',360,590,Math.PI/2);__place('B1',300,520,Math.PI/2);__place('B2',322,510,Math.PI/2);
      __go(['A1','A2'],345,720);__step(.9);__quiet();},
    today:['mid','mid',3,0,0,0,60],team:'A'},
  'x-l2-south':{title:'Hollis Station: heading back to the cove',led:{comms:true},start:()=>startLevel2(),
    landed:()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);},
    setup:()=>{__quiet();for(const e of enemies.slice())if(!e.dead)silentKill(e,players[0]);
      __place('A1',470,560,Math.PI/2);__place('A2',494,550,Math.PI/2);__place('B1',420,500,Math.PI/2);__place('B2',442,490,Math.PI/2);
      __go(['A1','A2'],480,700);__step(.9);__quiet();},
    today:['mid','mid',2.6,0,0,0,60],team:'A'},
};
module.exports={SCENES,PAGE_HELPERS};
