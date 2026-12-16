// v139, the close views moved like the map's camera (js/camview.js; Bryan, after trying v135's drafts: "I like low and team view,
// but ... moving the camera feels weird", and to the fix put to him: "yes do that"). Depot 9, a phone page, the frame loop stopped.
// node tools/tests/v139-view.js [port] [OUT]
//  - VIEW cycles Map, Squad, Low, Map (a real click), Shoulder gone; the label says View, not draft
//  - from Map a view starts over the men picked, the camera behind and above them the map view's way, the men low in the picture
//  - it never turns by itself: the men walking a corner, a fight on; the view's way and the camera's are as they were
//  - an order sent with real taps: the view goes along with the men (the follow), still facing the same way
//  - one finger dragged slides it, and it stays where it was left (no swing back, no turning); two fingers twisted turn it and
//    it stays turned; spread they bring it nearer; dragged up together they tilt it
//  - men picked off the picture (a tab, a card): it goes over them; a man picked who's on it: it stays
//  - at the map's edge the camera comes in, never out in the woods
//  - back to Map: the map view's zoom and tilt as they were, the ground and the way it faces where the view left them
//  - the real frame loop in each view: nothing thrown
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||path.resolve(__dirname,'harness.js');const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9791,OUT=process.argv[3],ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
const URL=`http://localhost:${PORT}/warehouse-yard.html?gfx=0`;
const HELP=()=>{
  window.__raf=window.__raf||window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;
  window.__err=[];if(typeof gameError==='function'){const ge=gameError;gameError=function(w,e){__err.push(String(w)+': '+String(e&&e.message||e));return ge.apply(this,arguments);};}
  window.__seed=()=>{Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);};
  window.__tick=dt=>{update(dt);syncUnits(simT);followTick(dt);camvTick(dt);if(camPan)panTick(dt);
    if(!ptr&&!pinch&&(Math.abs(inertia.vx)+Math.abs(inertia.vy))>3){camT.x+=inertia.vx*dt;camT.z+=inertia.vy*dt;clampCam();const k=Math.exp(-dt*5);inertia.vx*=k;inertia.vy*=k;}
    updateCamera();};
  window.__step=(sec,dt=1/30)=>{for(let i=0;i<Math.round(sec/dt);i++)__tick(dt);};
  window.__P=id=>players.find(p=>p.id===id);
  window.__place=(id,x,y)=>{const p=__P(id);Object.assign(p,{x,y,path:[],lx:0,ly:0,peek:null,supT:null,focus:null,target:null});return p;};
  window.__quiet=()=>{callouts=[];camPan=null;if(typeof dep!=='undefined'&&dep)dep.tour=null;camFollow=null;camShowT=0;preview=null;mode=null;CAMV.seq=false;
    for(const id of['tut','tutPin','notice'])if($('#'+id))$('#'+id).hidden=true;$('#banner').classList.remove('show');
    for(const e of enemies){e.cool=99;e.nade=0;}};
  window.__dir=()=>{const v=new THREE.Vector3();camera.getWorldDirection(v);return Math.atan2(v.x,v.z);};   // the camera's way across the ground
  window.__on=p=>{toSBack=false;const s=toS(p.x,p.y,8);return!toSBack&&s[0]>=0&&s[0]<=cw&&s[1]>=0&&s[1]<=ch?s:null;};
  window.__ptr=(type,id,x,y,prim)=>{const r=ov.getBoundingClientRect();ov.dispatchEvent(new PointerEvent(type,{pointerId:id,clientX:r.left+x,clientY:r.top+y,isPrimary:!!prim,bubbles:true,pointerType:'touch',button:0,buttons:type==='pointerup'?0:1}));};
};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const P=await open(b,URL,{w:390,h:844,wait:400});const page=P.page;page.setDefaultTimeout(600000);
await page.evaluate(()=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true,power:true}));location.reload();});
await page.waitForLoadState('load');await page.waitForTimeout(900);await page.evaluate(HELP);
const ev=(f,a)=>page.evaluate(f,a);
const shot=async n=>{if(!OUT)return;await ev(()=>{updateCamera();seeT=0;seeThrough(1);render(1/30,performance.now()/1000);drawOverlay(1/30,performance.now()/1000);hud();});await page.waitForTimeout(400);await ev(()=>render(1/30,performance.now()/1000));await page.waitForTimeout(200);await page.screenshot({path:`${OUT}/${n}.png`});};
try{
  let r=await ev(()=>{__seed();startLevel3();let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);__quiet();
    const A=players.filter(p=>p.team==='A');select(A);camT={x:300,z:500};zoom=2.2;yaw=0;tilt=0;clampCam();updateCamera();camvTick(0);hud();
    return{map:MAPID,btn:!$('#viewBtn').hidden,order:CAMV_ORDER.map(String),A:A.map(p=>[p.x|0,p.y|0])};});
  ok(r.map==='out'&&r.btn,'Depot 9, the VIEW button on show',r);
  ok(r.order.join()==='null,squad,mid','the views: Map, Squad, Low (no Shoulder)',r.order);
  // a real click round the cycle
  const names=[];for(let i=0;i<3;i++){await page.click('#viewBtn');names.push(await ev(()=>{camvTick(0);updateCamera();camvTick(0);return $('#viewBtn span').textContent+'|'+$('#viewBtn small').textContent;}));}
  ok(names.join()==='Squad|View,Low|View,Map|View','a real click cycles Squad, Low, Map, and says View',names);

  // from Map: over the men picked, the map view's way, the men low in the picture
  r=await ev(()=>{__quiet();camT={x:300,z:500};yaw=.4;zoom=2.2;tilt=.1;updateCamera();camvSet('squad');camvTick(0);updateCamera();camvTick(0);updateCamera();
    const A=players.filter(p=>p.team==='A'),m=midOf(A),s=A.map(__on);
    return{t:[camT.x,camT.z],m:[m.x,m.y],yaw,dir:__dir(),on:s.every(Boolean),low:s.every(q=>q&&q[1]>ch*.5),ys:s.map(q=>q&&q[1]|0),z:zoom,why:camvWhy()};});
  ok(Math.hypot(r.t[0]-r.m[0],r.t[1]-r.m[1])<2,'Squad starts over the men picked',r);
  ok(Math.abs(Math.atan2(Math.sin(r.dir-(r.yaw+Math.PI)),Math.cos(r.dir-(r.yaw+Math.PI))))<.01,'facing the map view\'s way (its yaw kept)',{dir:r.dir,yaw:r.yaw});
  ok(r.on&&r.low,'both men in the picture, in its lower half',r.ys);
  await shot('squad');

  // never turns by itself: a corner walked, a fight on
  r=await ev(()=>{const y0=yaw,d0=__dir();const A=players.filter(p=>p.team==='A');
    for(const p of A)p.path=[{x:p.x,y:p.y-90},{x:p.x+120,y:p.y-90}];__step(4);
    const y1=yaw,d1=__dir();startContact('test',false,A);const e=enemies.find(q=>!q.dead);if(e){e.vis=true;e.alerted=true;}__step(2);
    return{y0,y1,y2:yaw,d0,d1,d2:__dir()};});
  ok(r.y0===r.y1&&r.y1===r.y2&&Math.abs(r.d0-r.d1)<1e-9&&Math.abs(r.d1-r.d2)<1e-9,'it never turns by itself (a corner walked, a fight on)',r);

  // an order sent with real taps: the view goes along with them, facing the same way
  r=await ev(()=>{__quiet();contact=false;clearTeams();
    const A=players.filter(p=>p.team==='A');for(const p of A){p.path=[];}const m=midOf(A);camT={x:m.x,z:m.y};yaw=0;updateCamera();
    const goal={x:m.x+10,y:m.y-160},s=toS(goal.x,goal.y);for(const id of[41,42]){__ptr('pointerdown',id,s[0],s[1],true);__ptr('pointerup',id,s[0],s[1],true);}
    const armed=!!camFollow,t0=[camT.x,camT.z],y0=yaw;__step(5);
    const m2=midOf(A);return{armed,t0,t1:[camT.x,camT.z],m2:[m2.x,m2.y],moved:A.every(p=>hyp(p.x-m.x,p.y-m.y)>60),y0,y1:yaw,on:A.every(__on)};});
  ok(r.armed&&r.moved,'two real taps send Alpha and the follow is armed',r);
  ok(Math.hypot(r.t1[0]-r.t0[0],r.t1[1]-r.t0[1])>80&&r.on&&r.y0===r.y1,'the view went along with them, still facing the same way, both still in the picture',r);

  // one finger dragged: slides it, and it stays where it was left
  r=await ev(async()=>{__quiet();__step(1);const w=ms=>new Promise(res=>setTimeout(res,ms));
    const t0=[camT.x,camT.z],y0=yaw,g0=toW(195,330);__ptr('pointerdown',1,195,330,true);for(let k=1;k<=8;k++){__ptr('pointermove',1,195+k*12,330+k*10,true);}
    const t1=[camT.x,camT.z],g1=toS(g0[0],g0[1]);await w(200);__ptr('pointerup',1,291,410,true);__step(.6);const t2=[camT.x,camT.z];__step(3);
    return{t0,t1,t2,t3:[camT.x,camT.z],y0,y3:yaw,follow:!!camFollow,under:[g1[0]|0,g1[1]|0]};});
  ok(Math.hypot(r.t1[0]-r.t0[0],r.t1[1]-r.t0[1])>10&&Math.hypot(r.under[0]-279,r.under[1]-400)<8,'a one-finger drag slides the view: the ground under the finger goes with it (from where the drag starts, 12 px on)',r);
  ok(Math.hypot(r.t3[0]-r.t2[0],r.t3[1]-r.t2[1])<1&&r.y0===r.y3&&!r.follow,'and it stays where it was left: no swing back, no turn',r);

  // two fingers: a twist turns it and it stays turned; spread they bring it nearer; up together they tilt it
  r=await ev(()=>{const cx=195,cy=420,R=70,y0=yaw,t0=[camT.x,camT.z];
    const two=(a,rr)=>[[cx-Math.cos(a)*rr,cy-Math.sin(a)*rr],[cx+Math.cos(a)*rr,cy+Math.sin(a)*rr]];
    let q=two(0,R);__ptr('pointerdown',11,q[0][0],q[0][1],true);__ptr('pointerdown',12,q[1][0],q[1][1],false);
    for(let k=1;k<=12;k++){q=two(k*.06,R);__ptr('pointermove',11,q[0][0],q[0][1],true);__ptr('pointermove',12,q[1][0],q[1][1],false);}
    __ptr('pointerup',11,q[0][0],q[0][1],true);__ptr('pointerup',12,q[1][0],q[1][1],false);
    const y1=yaw,d1=CAMV.dist;__step(3);const y2=yaw;
    q=two(0,R);__ptr('pointerdown',21,q[0][0],q[0][1],true);__ptr('pointerdown',22,q[1][0],q[1][1],false);
    for(let k=1;k<=10;k++){q=two(0,R*(1+k*.05));__ptr('pointermove',21,q[0][0],q[0][1],true);__ptr('pointermove',22,q[1][0],q[1][1],false);}
    __ptr('pointerup',21,q[0][0],q[0][1],true);__ptr('pointerup',22,q[1][0],q[1][1],false);const d2=CAMV.dist;
    const tp0=CAMV.tp;q=two(0,R);__ptr('pointerdown',31,q[0][0],q[0][1],true);__ptr('pointerdown',32,q[1][0],q[1][1],false);
    for(let k=1;k<=10;k++){__ptr('pointermove',31,q[0][0],q[0][1]-k*6,true);__ptr('pointermove',32,q[1][0],q[1][1]-k*6,false);}
    __ptr('pointerup',31,q[0][0],q[0][1]-60,true);__ptr('pointerup',32,q[1][0],q[1][1]-60,false);
    return{y0,y1,y2,d1,d2,tp0,tp1:CAMV.tp,t0,t1:[camT.x,camT.z]};});
  ok(Math.abs(Math.atan2(Math.sin(r.y1-r.y0),Math.cos(r.y1-r.y0)))>.3&&r.y1===r.y2,'a twist turns it, and it stays turned',r);
  ok(Math.abs(r.d1-1)<.05&&r.d2<.75,'a spread brings it nearer (a twist alone keeps the distance)',{d1:r.d1,d2:r.d2});
  ok(r.tp1<r.tp0-.1,'two fingers pushed up tilt it to look further out',{tp0:r.tp0,tp1:r.tp1});
  ok(Math.hypot(r.t1[0]-r.t0[0],r.t1[1]-r.t0[1])<1,'and none of the two-finger moves slid it',r);

  // men picked off the picture: it goes over them; a man on it: it stays
  r=await ev(()=>{__quiet();CAMV.dist=1;CAMV.tp=0;yaw=0;const A=players.filter(p=>p.team==='A'),B=players.filter(p=>p.team==='B');
    __place('B1',300,-120);__place('B2',320,-110);const m=midOf(A);camT={x:m.x,z:m.y};updateCamera();camvTick(0);
    const bOff=(!__on(B[0])&&!__on(B[1]))||hyp(midOf(B).x-camT.x,midOf(B).y-camT.z)>CAMV_NEAR;select(B);camvTick(0);updateCamera();const mb=midOf(B),t1=[camT.x,camT.z];
    select([B[0]]);camvTick(0);updateCamera();const t2=[camT.x,camT.z];
    return{bOff,t1,mb:[mb.x,mb.y],t2};});
  ok(r.bOff&&Math.hypot(r.t1[0]-r.mb[0],r.t1[1]-r.mb[1])<2,'Bravo picked, far up the map: the view goes over them',r);
  ok(Math.hypot(r.t2[0]-r.t1[0],r.t2[1]-r.t1[1])<1,'one of them picked on the picture: it stays',r);

  // the map's edge: the camera comes in, never out in the woods
  r=await ev(()=>{camT={x:8,z:-200};yaw=-Math.PI/2;clampCam();updateCamera();const c=camera.position;return{cx:c.x,lim:VB.x0-CAMV_EDGE.w,t:[camT.x,camT.z]};});
  ok(r.cx>=r.lim-1e-6,'looking east from the west edge: the camera stays within the edge',r);

  // Low, a shot, then back to Map: the map view's zoom and tilt as they were
  r=await ev(()=>{select(players.filter(p=>p.team==='A'));const A=players.filter(p=>p.team==='A'),m=midOf(A);camT={x:m.x,z:m.y};yaw=0;updateCamera();
    camvSet('mid');camvTick(0);updateCamera();camvTick(0);updateCamera();const low={name:CAMV_P[CAMV.mode].name,on:A.every(__on)};return low;});
  ok(r.name==='Low'&&r.on,'Low: the men in the picture',r);
  await shot('low');
  r=await ev(()=>{const t=[camT.x,camT.z],y=yaw;camvSet(null);camvTick(0);updateCamera();return{zoom,tilt,t,t1:[camT.x,camT.z],y,y1:yaw,mode:CAMV.mode};});
  ok(r.mode===null&&Math.abs(r.zoom-2.2)<1e-9&&Math.abs(r.tilt-.1)<1e-9,'back to Map: its zoom and tilt as they were',r);
  ok(Math.hypot(r.t1[0]-r.t[0],r.t1[1]-r.t[1])<1&&r.y===r.y1,'the ground and the way it faces where the view left them',r);

  // the real frame loop in each view: nothing thrown
  for(const v of['squad','mid']){
    await ev(v=>{__quiet();camvSet(v);window.requestAnimationFrame=window.__raf;requestAnimationFrame(t=>frame(t));},v);
    await page.waitForTimeout(2500);
    await ev(()=>{window.requestAnimationFrame=()=>0;});await page.waitForTimeout(100);
  }
  const ge=await ev(()=>__err.slice(0,4));ok(!P.errors.length&&!ge.length,'no page errors, the real frame loop run in both views',{page:P.errors.slice(0,4),game:ge});
}catch(e){console.log('FAIL threw',e&&e.stack||e);fails++;}
await b.close();srv.close();console.log(fails?`${fails} FAILED`:'ALL OK');process.exit(fails?1:0);
})();
