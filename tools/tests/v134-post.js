// v134, the AAA pass (Bryan: "Make the current game look like a AAA game, or as best you could"): the picture's last pass and the
// overlay. node tools/tests/v134-post.js [port]
//  A  the final pass (sharpen, bloom, streaks, the grade) compiles and draws at tiers 1 and 2, with the passes it should have;
//     tier 0 still draws the scene straight to the screen, one render, at the exposure initGL set
//  B  the grade's preset follows the place and its state: Kilo Relay, Hollis Station and its power cut (the exposure dips and
//     comes back), Depot 9 lit and dark, its alarm's red push, the lab, the loadout screen
//  C  the guards' view cones: a faint fill, plain near the man, fading out toward his reach, a rim that carries how much he's
//     noticing; two calm cones that cross share one outline (no rim drawn through the other), a man noticing more keeps his whole edge
//  D  the names on the map: one pill per thing, Level 1's mast and its C4 spot one pill (since v139 the mast's name only, no line
//     under it, no health), each thing to use shows its short name (v139), no two pills over each other, no words over a man who gave up
//  E  no page or shader errors
const {chromium}=require('playwright');const path=require('path');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9764,ROOT=process.env.REPO||path.resolve(__dirname,'../..');
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
let errs=[];
try{
const boot=async led=>{const P=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1`,{w:390,h:760});
  if(led){await P.page.evaluate(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l));location.reload();},led);await P.page.waitForTimeout(1500);}
  const ev=(f,a)=>P.page.evaluate(f,a);
  await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);
    // one frame, with every render call counted (where each went: a render target or the screen)
    window.__passes=()=>{const R=renderer,r0=R.render,s0=R.setRenderTarget;let tgt=null;const out=[];R.setRenderTarget=function(t){tgt=t;return s0.apply(this,arguments);};
      R.render=function(sc){out.push(tgt===null?'screen':tgt===POST.rt?'rt':'off');return r0.apply(this,arguments);};
      try{updateCamera();render(1/30,performance.now()/1000);}finally{R.render=r0;R.setRenderTarget=s0;}return out;};
    // the overlay drawn once, every word written on it recorded (with where), and the pills' boxes
    window.__words=()=>{const W=[],f0=ox.fillText,s0=ox.strokeText;ox.fillText=function(t,x,y){W.push({t:String(t),x,y,f:this.fillStyle,font:this.font});return f0.apply(this,arguments);};
      ox.strokeText=function(t,x,y){W.push({t:String(t),x,y,stroke:1});return s0.apply(this,arguments);};
      try{drawOverlay(1/30,performance.now()/1000);}finally{ox.fillText=f0;ox.strokeText=s0;}return W;};
    window.__look=(x,y,z,yw,tl)=>{camT={x,z:y};zoom=z;yaw=yw||0;tilt=tl||0;camPan=null;clampCam();updateCamera();};
    window.__quiet=()=>{if(typeof tutStop==='function')tutStop();if(typeof tut!=='undefined')tut.on=false;camPan=null;sel=[];cardGroup=[];};});
  P.ev=ev;return P;};
const done=async P=>{errs=errs.concat(P.errors);await P.ctx.close();};
const landL1=()=>{startLevel1();let n=0;while((heli||players.some(p=>p.path.length))&&n<1200){update(1/30);n++;}__quiet();};

/* ---------- A, C, D on Kilo Relay ---------- */
let P=await boot(null);
await P.ev(landL1);
let r=await P.ev(()=>{const o={};for(const t of[1,2]){POST.tier=t;postSize();const p=__passes();o['t'+t]={n:p.length,rt:p.filter(x=>x==='rt').length,screen:p.filter(x=>x==='screen').length,last:p[p.length-1]};}
  const prog=m=>{const q=renderer.properties.get(m);return q&&(q.currentProgram||q.program);},pf=prog(POST.M.final),pb=prog(POST.M.sbright);o.compiled=!!(pf&&pb);
  o.diag=pf&&pf.diagnostics?pf.diagnostics.runnable:true;o.diagB=pb&&pb.diagnostics?pb.diagnostics.runnable:true;o.streakTex=POST.M.final.uniforms.tS.value===POST.s1.texture;o.s1=POST.s1&&POST.s1.width;o.w=POST.w;return o;});
ok(r.compiled&&r.diag!==false&&r.diagB!==false,'the final pass and the streaks\' bright pass compile',r);
ok(r.t1.n===9&&r.t1.rt===1&&r.t1.screen===1&&r.t1.last==='screen','tier 1: the scene into its picture, bloom (3), streaks (4), the final pass to the screen: 9 renders',r.t1);
ok(r.t2.n===12&&r.t2.rt===1&&r.t2.screen===1&&r.t2.last==='screen','tier 2: and the wider bloom (3 more): 12 renders',r.t2);
ok(r.streakTex&&r.s1===Math.floor(r.w/8),'the streaks are drawn at an eighth of the screen and reach the final pass',r);
r=await P.ev(()=>{POST.tier=0;postSize();renderer.toneMappingExposure=2;const p=__passes();const o={p,expo:renderer.toneMappingExposure,expo0:POST.expo0};POST.tier=1;postSize();return o;});
ok(r.p.length===1&&r.p[0]==='screen'&&r.expo===r.expo0&&r.expo0===1.2,'tier 0: one render, straight to the screen, at initGL\'s exposure (no grade)',r);

// B: Kilo Relay's preset
r=await P.ev(()=>{__passes();return{k:POST.g.k,expo:renderer.toneMappingExposure,lift:POST.g.lift.toArray(),want:GRADE.l1.lift,exp:GRADE.l1.exp};});
ok(r.k==='l1'&&Math.abs(r.expo-1.2*r.exp)<1e-6&&Math.abs(r.lift[0]-r.want[0])<1e-6,'Kilo Relay: its own preset, straight to it on arrival, the exposure as its preset says',r);

// C: a guard's cone, calm and then noticing
const cone=async aware=>P.ev(a=>{const e=L1.fence[0];e.seen=e.vis=true;e.aware=a;e.alerted=false;__look(e.x,e.y-40,3.4,0,0);render(1/30,performance.now()/1000);
  for(const u of units)if(u!==e&&u.side!=='P')u.vis=false;drawOverlay(1/30,performance.now()/1000);
  const pts=[toS(e.x,e.y)].concat(coneCut(e).map(p=>toS(p[0],p[1]))),D=dpr,img=ox.getImageData(0,0,ox.canvas.width,ox.canvas.height).data,W=ox.canvas.width;
  const px=(x,y)=>{const i=(Math.round(y*D)*W+Math.round(x*D))*4;return[img[i],img[i+1],img[i+2],img[i+3]];};
  // inside: along the line from him to the middle of the cone's far edge, from 30% to 85% of the way (clear of his own ring and pill)
  // (the rain is drawn on the same canvas: a streak or a splash under a sample read as a fill of .24 once; so the overlay is drawn again a moment on and each sample is the fainter of its two readings, the fill without the rain)
  const far=pts[Math.floor(pts.length/2)],ins=[];for(let t=.3;t<=.85;t+=.05)ins.push(px(pts[0][0]+(far[0]-pts[0][0])*t,pts[0][1]+(far[1]-pts[0][1])*t)[3]);
  {drawOverlay(.6,performance.now()/1000+.6);const img2=ox.getImageData(0,0,ox.canvas.width,ox.canvas.height).data;let k=0;for(let t=.3;t<=.85;t+=.05){const x=pts[0][0]+(far[0]-pts[0][0])*t,y=pts[0][1]+(far[1]-pts[0][1])*t;ins[k]=Math.min(ins[k],img2[(Math.round(y*D)*W+Math.round(x*D))*4+3]);k++;}}
  // the rim: the strongest pixel within a pixel of the middle of each straight side
  let rim=[0,0,0,0];for(const q of[pts[1],pts[pts.length-1]])for(let dx=-1.5;dx<=1.5;dx+=.5)for(let dy=-1.5;dy<=1.5;dy+=.5){const m=px((pts[0][0]+q[0])/2+dx,(pts[0][1]+q[1])/2+dy);if(m[3]>rim[3])rim=m;}
  return{n:pts.length,near:ins[0],farA:ins[ins.length-1],max:Math.max(...ins),rim};},aware);
const c0=await cone(0),c1=await cone(.8);
ok(c0.n>4&&c0.max<=Math.round(255*.165)&&c0.near>c0.farA,'a calm guard\'s cone: the fill at most .16 and fading out from him',c0);
ok(c0.near>=Math.round(255*.11),'and plain near him: at least .11 a third of the way out (the judge: at .075 falling to .012 it was invisible on a phone, and at .1 still hard to find)',c0);
ok(c1.max<=Math.round(255*.185),'a guard noticing something: the fill still light (no red flood)',c1);
ok(c0.rim[3]>=Math.round(255*.2)&&c1.rim[3]>c0.rim[3]&&c1.rim[1]<c0.rim[1]-25,'the rim is a clear line, stronger and redder (less green) as he notices',{calm:c0.rim,noticing:c1.rim});

// C: two guards side by side looking the same way, their cones crossing: the alpha along one's inner side, inside the other cone
// (where a rim drawn through would be) and before it (where his edge shows), the median over the points (rain off). Inside, only a
// fill shows (at most .16, about 41, or 45 for a man noticing), a rim drawn through adds at least 27 more
const cross=async(aA,aB)=>P.ev(([aA,aB])=>{rain=[];splash=[];const[A,B]=L1.yard;for(const u of units)if(u.side!=='P')u.vis=false;
  for(const[e,x,a]of[[A,280,aA],[B,360,aB]]){e.x=x;e.y=600;e.ang=-Math.PI/2;e.vis=e.seen=true;e.alerted=false;e.aware=a;e.path=[];e._cone=null;}
  __look(320,520,2.6,0,0);render(1/30,performance.now()/1000);for(const[e,a]of[[A,aA],[B,aB]])e.aware=a;drawOverlay(1/30,performance.now()/1000);
  const poly=e=>[toS(e.x,e.y)].concat(coneCut(e).map(p=>toS(p[0],p[1]))),pa=poly(A),pb=poly(B),D=dpr,img=ox.getImageData(0,0,ox.canvas.width,ox.canvas.height).data,W=ox.canvas.width;
  const inP=(q,x,y)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const[xi,yi]=q[i],[xj,yj]=q[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
  const dE=(q,x,y)=>{let m=1e9;for(let i=0,j=q.length-1;i<q.length;j=i++){const[ax,ay]=q[j],[bx,by]=q[i],vx=bx-ax,vy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy||1)));m=Math.min(m,Math.hypot(x-ax-vx*t,y-ay-vy*t));}return m;};
  const al=(x,y)=>{let m=0;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const i=(Math.round(y*D+dy)*W+Math.round(x*D+dx))*4;m=Math.max(m,img[i+3]);}return m;};
  const med=a=>{a=a.slice().sort((p,q)=>p-q);return a.length?a[a.length>>1]:-1;};
  // the side of one cone that runs into the other: A's east side (its apex to its last point), B's west side (to its first)
  const side=(q,end,other,oe)=>{const ins=[],out=[];for(let f=.12;f<=.95;f+=.02){const x=q[0][0]+(end[0]-q[0][0])*f,y=q[0][1]+(end[1]-q[0][1])*f;
    if(Math.hypot(x-q[0][0],y-q[0][1])<22||Math.hypot(x-oe[0][0],y-oe[0][1])<22||x<4||y<4||x>cw-4||y>ch-4)continue;
    if(inP(other,x,y)&&dE(other,x,y)>5)ins.push(al(x,y));else if(!inP(other,x,y)&&dE(other,x,y)>5)out.push(al(x,y));}return{ins:med(ins),out:med(out),n:[ins.length,out.length]};};
  return{a:side(pa,pa[pa.length-1],pb,pb),b:side(pb,pb[1],pa,pa)};},[aA,aB]);
let x0=await cross(0,0);
ok(x0.a.n[0]>=3&&x0.a.n[1]>=3&&x0.a.out>=50&&x0.a.ins<48&&x0.b.ins<48&&x0.a.ins<x0.a.out*.5,'two calm cones crossing: one outline round both, no rim drawn through the other cone',x0);
x0=await cross(.9,0);
ok(x0.a.ins>=50&&x0.b.ins<50&&x0.b.ins<x0.b.out*.5,'a guard noticing more keeps his whole edge over a calm one\'s cone; the calm one\'s edge stops at his',x0);

// D: the mast and its C4 spot, one pill
r=await P.ev(()=>{const R=L1.relay;__look(R.x+R.w/2,R.y+R.h+30,3.2,0,.15);sel=[];const W=__words(),a=ACTS.find(q=>q.id==='c4-relay');
  const head=W.filter(w=>/^RADIO TOWER/.test(w.t)),sub=W.filter(w=>w.t==='PLANT C4'),own=W.filter(w=>w.t===a.label);
  return{label:a.label,avail:a.avail(),head:head.map(w=>[w.t,Math.round(w.x),Math.round(w.y)]),sub:sub.map(w=>[w.t,Math.round(w.x),Math.round(w.y)]),own:own.length,stroked:head.filter(w=>w.stroke).length};});
ok(r.label==='TOWER · PLANT C4'&&r.avail,'the C4 spot\'s own words are as they were (a.label, what the tests and the tutorial read)',r);
ok(r.head.length===1&&r.head[0][0]==='RADIO TOWER'&&r.sub.length===0&&r.own===0&&r.stroked===0,'the mast and its C4 spot: one pill, RADIO TOWER alone (since v139: what to do there isn\'t written under it), not two labels',r);
r=await P.ev(()=>{l1.relayHP=63;const W=__words();l1.relayHP=100;return W.filter(w=>/RADIO TOWER/.test(w.t)).map(w=>w.t);});
ok(r.length===1&&r[0]==='RADIO TOWER','hurt, the mast\'s pill is its name alone (since v139: no health in words; the banner says hit it again)',r);
r=await P.ev(()=>{const a=ACTS.find(q=>q.id==='c4-relay'),o=a.c4;o.done=true;const W=__words();o.done=false;return{tw:W.filter(w=>/RADIO TOWER/.test(w.t)).map(w=>[w.t,!!w.stroke]),plant:W.filter(w=>/PLANT C4/.test(w.t)).length};});
ok(r.tw.length===1&&!r.tw[0][1]&&r.plant===0,'with no C4 spot there (a charge set), the mast\'s name alone, as a pill',r);
r=await P.ev(()=>{const R=L1.relay;__look(R.x+R.w/2,R.y+R.h+40,2.6,0,.1);drawOverlay(1/30,performance.now()/1000);const bad=[];
  for(let i=0;i<LBL.length;i++)for(let j=i+1;j<LBL.length;j++){const p=LBL[i],q=LBL[j];if(Math.abs(p.x-q.x)<(p.w+q.w)/2-1&&Math.abs(p.y-q.y)<(p.h+q.h)/2-1)bad.push([i,j]);}return{n:LBL.length,bad};});
ok(r.n>=1&&!r.bad.length,'the compound\'s pills don\'t sit on each other',r);
r=await P.ev(()=>{tut.on=true;tut.i=TUT_STEPS.length;tut.ack=false;l1.scoutUp=true;const t=TUT_TIPS.find(t=>t.k==='rpg');tutBegin(t);const W=__words();const bad=[];
  for(let i=0;i<LBL.length;i++)for(let j=i+1;j<LBL.length;j++){const p=LBL[i],q=LBL[j];if(Math.abs(p.x-q.x)<(p.w+q.w)/2-1&&Math.abs(p.y-q.y)<(p.h+q.h)/2-1)bad.push([i,j]);}
  const m=W.filter(w=>/HERE|TARGET/.test(w.t));__quiet();return{m:m.map(w=>[w.t,!!w.stroke]),n:LBL.length,bad};});
ok(r.m.length>=1&&r.m.every(w=>!w[1])&&!r.bad.length,'the tutorial\'s ring label (the RPG tip): a pill among the others, none over another',r);
r=await P.ev(()=>{const e=L1.yard[2];e.surr=true;e.vis=e.seen=true;__look(e.x,e.y,3,0,0);const W=__words().filter(w=>w.t==='SURRENDERED');e.surr=false;return W.map(w=>!!w.stroke);});
ok(r.length===0,'a man who gave up: no words over him (since v139 nothing is written over their men; he kneels with his hands up)',r);
await done(P);

/* ---------- B: Hollis Station and its power cut ---------- */
P=await boot({comms:true});
r=await P.ev(()=>{startLevel2();let n=0;while(l2.land&&n<900){update(1/30);n++;}__quiet();__passes();const o={k:POST.g.k,expo:renderer.toneMappingExposure};
  powerDown(players[0]);for(let i=0;i<10;i++)update(1/30);const t0=performance.now()/1000+1;postGrade(t0);o.k2=POST.g.k;postGrade(t0+.1);o.dip=renderer.toneMappingExposure;
  const tr=[];for(let t=.2;t<=7;t+=.1){postGrade(t0+t);tr.push(renderer.toneMappingExposure);}o.mid=tr[15];o.end=tr[tr.length-1];o.want=POST.expo0*GRADE.l2dark.exp;
  o.at26=tr[24];o.adapt=GRADE.l2dark.adapt;o.sat=POST.g.sat.value;o.wsat=GRADE.l2dark.sat;o.rise=tr.every((v,i)=>!i||v>=tr[i-1]-1e-9);__passes();o.k3=POST.g.k;return o;});
ok(r.k==='l2'&&Math.abs(r.expo-1.2)<1e-6,'Hollis Station: its own preset',r);
ok(r.k2==='l2dark'&&r.k3==='l2dark','the power cut: the dark preset, by the lamps going off',r);
ok(r.dip<r.want*.62&&r.mid>r.dip&&r.rise&&Math.abs(r.end-r.want)<.01,'the exposure dips when the lights go and comes back over a few seconds (the eyes adjusting)',r);
ok(Math.abs(r.sat-r.wsat)<.01,'the grade eases to the dark preset\'s numbers',r);
ok(r.adapt<=2.6&&Math.abs(r.at26-r.want)<.005,'here the eyes adjust within its preset\'s 2.4 s (the pan over to the boat starts 1.6 s after the cut)',r);
await done(P);

/* ---------- B: Depot 9, dark and lit, its alarm; the lab; the loadout screen ---------- */
P=await boot({comms:true,power:true});
r=await P.ev(()=>{startLevel3();let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<60;i++)update(1/30);__quiet();__passes();const k0=POST.g.k;
  siteRestore({cut:true,fixed:true});__passes();const o={k:POST.g.k,k0,map:MAPID};   // (since v140 it starts lit; the dark preset comes with the power station's panel, here as a Continue restores it)
  const t0=performance.now()/1000+1;dep.alarmT=simT;for(let t=0;t<=3;t+=.1)postGrade(t0+t);o.push=POST.g.push.toArray().map(v=>+v.toFixed(4));o.alarm=gradeAlarm();
  dep.alarmT=-99;for(let t=3.1;t<=8;t+=.1)postGrade(t0+t);o.after=POST.g.push.toArray().map(v=>+v.toFixed(4));
  players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});const g=gatherZone().find(z=>z.key==='lab');o.lab=!!g;if(g)g.fn();return o;});
ok(r.k0==='out'&&r.k==='outdark'&&r.map==='out','Depot 9 lit at the start: the lit preset; with its power cut: the dark preset',r);
ok(r.alarm&&r.push[0]>.015&&r.push[2]<0,'their alarm: a faint red push',r);
ok(Math.abs(r.after[0])<.002,'gone again once the alarm\'s over',r);
await P.page.waitForTimeout(1500);
r=await P.ev(()=>{__passes();const p=__passes(),F=POST.M.final.uniforms,o={k:POST.g.k,map:MAPID,n:p.length,streak:F.streak.value,hk:POST.g.hk.value};showEquip(null,'Test');o.state=state;__passes();o.k2=POST.g.k;o.keyEq=gradeKey();o.eqStreak=F.streak.value;o.want=GRADE_FX.streak*GRADE.equip.streak;o.full=GRADE_FX.streak;return o;});
ok(r.map==='in'&&r.k==='in','the lab: its own clean preset',r);
ok(r.streak===0&&r.n===5&&r.hk===0,'the lab: no streaks (its white benches streaked across the counters) and their four passes skipped: 5 renders at tier 1',r);
ok(r.state==='equip'&&r.keyEq==='equip','the loadout screen: its own',r);
ok(Math.abs(r.eqStreak-r.want)<.01&&r.eqStreak<r.full*.5,'the loadout screen: its streaks at a third (its sea\'s glints went to a blue haze)',r);
await done(P);
P=await boot({comms:true});
r=await P.ev(()=>{startLevel3();let n=0;while(landing&&n<900){update(1/30);n++;}__quiet();__passes();return{k:POST.g.k,dark:gradeDark()};});
ok(r.k==='out'&&!r.dark,'Depot 9 with its lamps on: the lit preset',r);
r=await P.ev(()=>{__look(330,-560,2.4,-.4,.25);sel=[players[0]];const W=__words(),acts=actsHere().filter(a=>{toSBack=false;const[x,y]=below(a.x,a.y+a.r,6);return!toSBack&&x>0&&y>0&&x<cw&&y<ch;});
  const want=a=>shortName(a.head?a.head():a.label);
  return{acts:acts.map(a=>a.label),drawn:acts.filter(a=>W.some(w=>w.t===want(a))).length,long:W.filter(w=>acts.some(a=>a.label===w.t&&w.t!==want(a))).length,stroked:W.filter(w=>w.stroke&&acts.some(a=>want(a)===w.t)).length};});
ok(r.acts.length>=1&&r.drawn===r.acts.length&&r.long===0&&r.stroked===0,'every thing to use in view shows its short name (since v139: PLANT C4, not PLANT C4 · MOTORS), on a pill',r);
await done(P);

/* ---------- E ---------- */
ok(!errs.length,'no page or shader errors',errs.slice(0,5));
}catch(e){console.log('FAIL threw',e&&e.stack||e);fails++;}
finally{await b.close();srv.close();}
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
})();
