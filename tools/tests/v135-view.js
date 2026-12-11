// v135, the DRAFT camera views behind the VIEW button (js/camview.js; Bryan, after v133: "what about moving the camera angle from
// above the two man squad, or the team lead's shoulder. Make it feel more immersed", and with the drafts' sheets in hand: "I want
// to see the other angles when your ready"). Map (today's view, the default), Squad, Low, Shoulder.
// node tools/tests/v135-view.js [port] [OUT]      ONLY=A,B,... runs some of the parts
//  A  on Map the game is Version 173's: the page with camview.js left out and the page with it give the same camera matrices,
//     the same game after 20 s of play and the same frame (draw calls, triangles); with the hooks taken away in the page, the
//     same matrices; after a trip through the three views the map view's zoom, turn and tilt are back
//  B  the button: not on the title card, not during Kilo Relay's helicopter and boot camp (a view forced on there still draws
//     the map view, and the boot camp's first step is done by a real drag); there in play; a real click cycles Map, Squad, Low,
//     Shoulder, Map and the label says which, with the word draft; key V; a new game and a reload start on Map; the real frame
//     loop running in a view throws nothing
//  C  its box against every other control's, on a phone page and two wide ones: nobody selected, two cards, four cards,
//     DETONATE up, the tutorial's bubble up, a banner and a notice, the lab's floor chip; a thumb's size; its words inside it
//  D  each view on each of the three maps: a tap lands where the finger is at 5, 15 and 30 m (toW, tapTarget, and a real tap's
//     own point); a walk across the map with the camera never inside anything, under the ground or out past the map's edge, no
//     jump, the men on screen; whatever hides them from that camera fades; a frame's cost against Map on the same spot
//  E  it hands back to Map by itself and says so: the lab, Hollis Station's look at the boat, Depot 9's opening look (the pause
//     between its two pans too), a talk, the train's ending, a locked camera; and comes back after. Fit map goes back to Map.
//     One finger looks round, the map isn't dragged, and the look comes back; a pinch and the wheel change the distance within
//     limits; on Map the same pinch zooms the map as before
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||path.resolve(__dirname,'harness.js');const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9781,OUT=process.argv[3],ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
const ONLY=(process.env.ONLY||'').split(',').filter(Boolean),part=k=>!ONLY.length||ONLY.includes(k);
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
const VIEWS=['squad','mid','ots'],NAME={squad:'Squad',mid:'Low',ots:'Shoulder'};
const URL=`http://localhost:${PORT}/warehouse-yard.html?gfx=0`;
// in the page: the frame loop stopped, a step is what a frame does (main.js's order: the game, the follow, the view, a pan, the camera)
const HELP=()=>{
  window.__raf=window.__raf||window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;
  window.__err=[];if(typeof gameError==='function'){const ge=gameError;gameError=function(w,e){__err.push(String(w)+': '+String(e&&e.message||e));return ge.apply(this,arguments);};}
  window.__seed=()=>{Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);};
  window.__tick=dt=>{update(dt);syncUnits(simT);followTick(dt);if(typeof camvTick==='function')camvTick(dt);if(camPan)panTick(dt);updateCamera();};
  window.__step=(sec,dt=1/30)=>{for(let i=0;i<Math.round(sec/dt);i++)__tick(dt);};
  window.__P=id=>players.find(p=>p.id===id);
  window.__place=(id,x,y,ang)=>{const p=__P(id);Object.assign(p,{x,y,path:[],lx:0,ly:0,peek:null,supT:null,focus:null,target:null});if(ang!=null)p.ang=ang;return p;};
  window.__quiet=()=>{callouts=[];if(typeof tutStop==='function')tutStop();camPan=null;camFollow=null;camShowT=0;preview=null;mode=null;if(typeof CAMV!=='undefined')CAMV.seq=false;
    for(const id of['tut','tutPin','notice'])if($('#'+id))$('#'+id).hidden=true;$('#banner').classList.remove('show');};
  // the published updateCamera's own arithmetic: where the map view's camera stands for the game's numbers as they are
  window.__plain=()=>{const dist=dist0/zoom,p=Math.max(PITCH_MIN,basePitch()-tilt),hd=dist*Math.cos(p),g0=gndH(camT.x,camT.z);return[camT.x+Math.sin(yaw)*hd,g0+dist*Math.sin(p),camT.z+Math.cos(yaw)*hd];};
  window.__isPlain=()=>{updateCamera();const a=__plain(),c=camera.position,e=camera.projectionMatrix.elements;return Math.hypot(c.x-a[0],c.y-a[1],c.z-a[2])<1e-6&&Math.abs(e[5]-1/Math.tan(camera.fov*Math.PI/360))<1e-9&&Math.abs(e[9])<1e-9;};
  window.__mats=()=>{updateCamera();return[...camera.matrixWorld.elements,...camera.projectionMatrix.elements];};
  window.__view=v=>{if(typeof camvTick!=='function')return;camvTick(0);camvSet(null);if(v){camvSet(v);CAMV.h=null;camvTick(0);}updateCamera();};
  window.__btn=()=>{camvTick(0);const b=$('#viewBtn');return b?{hidden:b.hidden,name:b.querySelector('span').textContent,head:b.querySelector('small').textContent,why:b.querySelector('em').textContent,on:b.classList.contains('on'),mode:CAMV.mode,camOn:camvOn()}:null;};
  // every other control on show, and where the button's box meets one
  window.__box=()=>{const b=$('#viewBtn');if(!b||b.hidden)return null;const R=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom].map(v=>+v.toFixed(1));};
    const vis=e=>{if(e===b||e.contains(b)||b.contains(e)||e.closest('[hidden]'))return false;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0)return false;const r=e.getBoundingClientRect();return r.width>1&&r.height>1;};
    const list=[...document.querySelectorAll('#app button,#app [role=button],#cards .card,#obj,#tl .chip,#banner.show,#notice,#tut,#floors,#speed,#alert,#alertLvl,#hint,#talk')].filter(vis);
    const me=R(b),hit=[];let gap=1e9,near='';
    for(const e of list){const r=R(e),ix=Math.min(me[2],r[2])-Math.max(me[0],r[0]),iy=Math.min(me[3],r[3])-Math.max(me[1],r[1]);if(ix>.5&&iy>.5)hit.push({el:e.id||e.className,r});
      const g=Math.hypot(Math.max(0,-ix),Math.max(0,-iy));if(g<gap){gap=g;near=e.id||e.className;}}
    const st=$('#stage').getBoundingClientRect(),tw=[...b.children].map(c=>{const r=document.createRange();r.selectNodeContents(c);return+r.getBoundingClientRect().width.toFixed(1);});
    return{me,w:+(me[2]-me[0]).toFixed(1),h:+(me[3]-me[1]).toFixed(1),n:list.length,hit,gap:+gap.toFixed(1),near,inStage:me[0]>=st.left&&me[2]<=st.right+.5&&me[1]>=st.top&&me[3]<=st.bottom+.5,textW:tw,inner:b.clientWidth};};
  // ground ahead of the man the view is behind that a finger can reach: on the picture, under no other control, nothing between
  // the camera and it, no man or station on it; the first such point at each distance, straight ahead or a little to one side
  // how much ground straight ahead of him his own body covers on the screen (a tap there picks him, not the ground): from, to, in metres
  window.__behind=()=>{const lead=sel[0],h=lead.ang;let a=null,b2=null;for(let d=6;d<=200;d+=2){toSBack=false;const s=toS(lead.x+Math.cos(h)*d,lead.y+Math.sin(h)*d,0);if(!toSBack&&unitAtScreen(s[0],s[1])===lead){if(a==null)a=d;b2=d;}}return a==null?null:[a/10,b2/10];};
  window.__spots=dists=>{const c=camera.position,lead=sel[0],h=lead.ang,cards=parseFloat(stage.style.getPropertyValue('--cards-h'))||0,r=ov.getBoundingClientRect(),out=[];
    for(const d of dists){let got=null;
      for(const lat of[0,-12,12,-25,25,-40,40,-60,60,-85,85,-110,110]){const x=lead.x+Math.cos(h)*d-Math.sin(h)*lat,y=lead.y+Math.sin(h)*d+Math.cos(h)*lat;
        if(x<VB.x0+15||x>VB.x1-15||y<VB.z0+15||y>VB.z1-15||!isFree(x,y,16)||!findPath(lead.x,lead.y,x,y)||(typeof zoneAt==='function'&&zoneAt(x,y)))continue;
        toSBack=false;const s=toS(x,y,0);if(toSBack||!(s[0]>14&&s[0]<cw-14&&s[1]>76&&s[1]<ch-cards-70))continue;
        if(document.elementFromPoint(r.left+s[0],r.top+s[1])!==ov||unitAtScreen(s[0],s[1]))continue;   // (nor on a man's own body as the screen shows it: a tap there picks him)
        const g=gndH(x,y);if(objs.some(o=>{const hh=objHeight(o);return hh>0&&segHitsBox(c.x,c.y,c.z,x,g+.5,y,o.x-2,0,o.y-2,o.x+o.w+2,hh+2,o.y+o.h+2);}))continue;
        if(units.some(u=>!u.dead&&hyp(u.x-x,u.y-y)<28))continue;
        got={d,lat,x:+x.toFixed(2),y:+y.toFixed(2),s,px:r.left+s[0],py:r.top+s[1]};break;}
      out.push(got);}
    return out;};
};
const START={
  l1:{led:null,go:()=>{__seed();startLevel1(true);__quiet();for(let i=0;i<30;i++)update(1/30);__quiet();hud();return MAPID;},
      spots:[[330,770],[250,760],[380,640],[330,470]],
      route:[[330,650],[330,545],[250,470],[330,335],[350,262],[450,420],[600,560],[330,650]]},
  l2:{led:{comms:true},go:()=>{__seed();startLevel2();let n=0;while(l2.land&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);__quiet();hud();return MAPID;},
      spots:[[215,716],[360,545],[330,440],[470,560]],
      route:[[215,716],[280,660],[360,545],[335,420],[250,400],[450,380],[360,545],[240,690]]},
  l3:{led:{comms:true,power:true},go:()=>{__seed();startLevel3();let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);__quiet();hud();return MAPID;},
      spots:[[476,170],[485,-107],[300,-260],[200,-380]],from:[[462,190],[490,198]],
      route:[[476,150],[485,-20],[485,-107],[300,-107],[150,-107],[300,-107],[485,-107],[485,-260],[200,-420],[140,-455],[300,-560],[500,-600],[590,-455]]},
};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const allErrors=[];
// a page on a map, the frame loop stopped; bare: with js/camview.js left out of it
const pageOn=async(lv,o={})=>{const P=await open(b,URL,{w:o.w||390,h:o.h||844,wait:400});P.page.setDefaultTimeout(600000);
  if(o.bare)await P.page.route('**/js/camview.js',r=>r.fulfill({status:404,body:''}));
  await P.page.evaluate(l=>{if(l)localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l));else localStorage.removeItem('warehouseYard.ops.v1');location.reload();},START[lv].led);
  await P.page.waitForLoadState('load');await P.page.waitForTimeout(900);await P.page.evaluate(HELP);
  if(!o.title){P.map=await P.page.evaluate(START[lv].go);await P.page.waitForTimeout(150);await P.page.evaluate(()=>{__quiet();hud();});}
  P.ev=(f,a)=>P.page.evaluate(f,a);P.done=async tag=>{const ge=await P.ev(()=>__err);ok(!P.errors.length&&!ge.length,`no page errors (${tag})`,{page:P.errors.slice(0,4),game:ge.slice(0,4)});allErrors.push(...P.errors,...ge);await P.ctx.close();};
  return P;};
const shot=async(P,n)=>{if(!OUT)return;await P.ev(()=>{updateCamera();seeT=0;seeThrough(1);render(1/30,performance.now()/1000);drawOverlay(performance.now());hud();});await P.page.waitForTimeout(400);await P.ev(()=>{render(1/30,performance.now()/1000);});await P.page.waitForTimeout(200);await P.page.screenshot({path:`${OUT}/${n}.png`});};
try{

/* ---------- A: on Map the game is Version 173's ---------- */
if(part('A')){
  // the same 20 s of play, in a page without the module and in a page with it: two real taps send Alpha up the beach (the follow
  // arms), then every man's place, every guard's awareness, the camera's numbers and its matrices at twelve states, and a frame
  const play=()=>{__seed();startLevel1(true);__quiet();
    const A=players.filter(p=>p.team==='A');select(A);camT={x:330,z:720};zoom=2.2;yaw=0;tilt=0;clampCam();updateCamera();
    const[sx,sy]=toS(330,560);tap(sx,sy);const fs=followSnap();tap(sx,sy);followAfter(fs);const armed=!!camFollow;   // (as input.js's pointerup does round a tap)
    for(let i=0;i<600;i++){update(1/30);syncUnits(simT);followTick(1/30);if(typeof camvTick==='function')camvTick(1/30);if(camPan)panTick(1/30);updateCamera();}
    const f=v=>+v.toFixed(4),sig=[simT,camT.x,camT.z,zoom,yaw,tilt,...players.flatMap(p=>[p.x,p.y,p.hp,p.ang]),...enemies.flatMap(e=>[e.x,e.y,e.hp,e.aware||0])].map(f).join();
    const mats=[];for(const[x,z,zm,yw,tl]of[[330,720,1,0,0],[330,720,2.2,0,0],[200,500,3.4137,.6,.1],[500,300,4.9731,-1.2,.3],[360,400,5.8913,3,0],[100,800,6,1.57,.5],[640,200,1.5,-2.4,.2],[360,510,2.8,0,1e-9],[360,510,4,.01,0],[10,130,2,2,.05],[700,880,5,-.5,.4],[330,650,3,0,0]]){
      camT={x,z};zoom=zm;yaw=yw;tilt=tl;clampCam();updateCamera();mats.push([...camera.matrixWorld.elements,...camera.projectionMatrix.elements].join());}
    const I=renderer.info;I.autoReset=false;render(1/30,5);I.reset();render(1/30,5.03);const fr={calls:I.render.calls,tris:I.render.triangles};I.autoReset=true;
    return{armed,sig,mats,fr,fov:camera.fov,near:camera.near,has:typeof camvApply==='function',sky:scene.children.filter(c=>c.geometry&&c.geometry.type==='SphereGeometry'&&c.geometry.parameters.radius>=4000).length};};
  const P0=await pageOn('l1',{bare:1,title:1});const r0=await P0.ev(play);await P0.done('A, the page without camview.js');
  const P1=await pageOn('l1',{title:1});const r1=await P1.ev(play);
  ok(!r0.has&&r1.has&&r0.armed&&r1.armed,'one page has no camview.js at all and plays; the other has it; the follow armed in both',{bare:r0.has,full:r1.has,armed:[r0.armed,r1.armed]});
  ok(r0.sig===r1.sig,'20 s of Kilo Relay with the follow on: every man, every guard and the camera end the same with the module as without',{len:r0.sig.length,first:r0.sig.slice(0,60)});
  ok(r0.mats.length===12&&r0.mats.every((m,i)=>m===r1.mats[i]),'the camera matrices at twelve states (the views\' own zoom marks among them) are the same, number for number',{same:r0.mats.filter((m,i)=>m===r1.mats[i]).length});
  ok(r0.fr.calls===r1.fr.calls&&r0.fr.tris===r1.fr.tris&&r0.sky===r1.sky,'a frame on Map costs the same and no sky was added',{bare:r0.fr,full:r1.fr,sky:[r0.sky,r1.sky]});
  // in the page: the hooks taken away and put back
  let r=await P1.ev(()=>{const S=[[330,720,1,0,0],[200,500,2.5,.6,.1],[500,300,4,-1.2,.3],[360,400,6,3,0],[360,510,3.4137,0,1e-9]],get=()=>S.map(([x,z,zm,yw,tl])=>{camT={x,z};zoom=zm;yaw=yw;tilt=tl;clampCam();return __mats().join();});
    const a=get(),keep=[camvApply,camvTick,camvFrame];camvApply=camvTick=camvFrame=undefined;const b2=get();[camvApply,camvTick,camvFrame]=keep;const c=get();
    return{ab:a.every((m,i)=>m===b2[i]),ac:a.every((m,i)=>m===c[i]),plain:__isPlain()};});
  ok(r.ab&&r.ac&&r.plain,'with the hooks taken out of the running page and put back: the same matrices, and they are the published arithmetic\'s',r);
  // a trip through the views and back
  r=await P1.ev(()=>{__quiet();select(players.filter(p=>p.team==='A'));camT={x:300,z:700};zoom=2.3;yaw=.4;tilt=.15;clampCam();updateCamera();const f0=camera.fov,n0=camera.near,pm=camera.projectionMatrix.elements.join();
    const seen=[];for(const v of['squad','mid','ots']){camvTick(0);camvSet(v);__step(.5);seen.push({v,on:camvOn(),plain:__isPlain(),fov:camera.fov,zoom});}
    camvSet(null);updateCamera();const m=midOf(sel);
    return{seen,zoom,yaw,tilt,fov:camera.fov===f0,near:camera.near===n0,pm:camera.projectionMatrix.elements.join()===pm,plain:__isPlain(),over:+hyp(camT.x-m.x,camT.z-m.y).toFixed(1)};});
  ok(r.seen.every(s=>s.on&&!s.plain)&&r.zoom===2.3&&r.yaw===.4&&r.tilt===.15&&r.fov&&r.near&&r.pm&&r.plain&&r.over<30,'through Squad, Low and Shoulder and back to Map: the map view\'s zoom, turn, tilt and lens are as they were, its centre over the men',r);
  ok(r.seen.every(s=>s.fov===r.seen[0].fov),'camera.fov stays the game\'s own while a view is on (frameZoom reads it for the sequences\' shots)',r.seen.map(s=>s.fov));
  await P1.done('A');
}

/* ---------- B: the button ---------- */
if(part('B')){
  const P=await pageOn('l1',{title:1});const{page,ev}=P;
  let r=await ev(()=>({b:__btn(),state}));ok(r.b&&r.b.hidden&&r.state==='intro','on the title card the button is made and not shown',r);
  // Kilo Relay from its real start: the helicopter, then the boot camp
  r=await ev(()=>{__seed();startLevel1();const a=__btn();let n=0;while(heliBusy()&&n<900){__tick(1/30);n++;}const b2=__btn();while(!tutStep()&&n<1500){__tick(1/30);n++;}return{heli:a,down:b2,boot:__btn(),step:tut.i,n,busy:heliBusy()};});
  ok(r.heli.hidden&&r.down.hidden&&r.boot.hidden&&r.step===0,'not shown while the helicopter comes in, while they wait for the pilot\'s last word, or in the boot camp',r);
  await page.keyboard.press('v');r=await ev(()=>__btn());ok(r.mode===null,'key V does nothing while the button is away',r);
  r=await ev(()=>{camvSet('squad');const o={on:camvOn(),why:camvWhy(),plain:__isPlain(),cam0:{...tut.cam0},camT:{...camT}};return o;});
  ok(!r.on&&r.plain&&/tutorial/i.test(r.why),'a view forced on in the boot camp still draws the map view',r);
  {const bb=await page.locator('#ov').boundingBox();await page.mouse.move(bb.x+150,bb.y+320);await page.mouse.down();for(let i=1;i<=8;i++){await page.mouse.move(bb.x+150+i*14,bb.y+320+i*6);await page.waitForTimeout(16);}await page.mouse.up();}
  r=await ev(()=>{const moved=hyp(camT.x-tut.cam0.x,camT.z-tut.cam0.z);__step(.4);return{moved:+moved.toFixed(1),step:tut.i,on:camvOn(),look:CAMV.lookY};});
  ok(r.moved>50&&r.step>=1&&r.look===0,'and the boot camp\'s first step (drag the map) is done by a real drag with that view forced: the map moved, the step went on',r);
  r=await ev(()=>{camvSet(null);tutStop();__step(.2);return __btn();});ok(!r.hidden&&r.name==='Map'&&/draft/i.test(r.head)&&!r.on,'the boot camp over: the button is there, reads Map and says draft',r);
  // real clicks
  await ev(()=>{select(players.filter(p=>p.team==='A'));hud();camT={x:330,z:760};zoom=2.4;yaw=0;tilt=0;clampCam();updateCamera();});
  const seq=[];for(let i=0;i<4;i++){await page.click('#viewBtn');seq.push(await ev(()=>Object.assign(__btn(),{plain:__isPlain(),zoom:+zoom.toFixed(4)})));if(i<3)await shot(P,'b-'+seq[i].mode);}
  ok(seq.map(s=>s.name).join()==='Squad,Low,Shoulder,Map'&&seq.slice(0,3).every(s=>s.on&&s.camOn&&!s.plain&&/draft/i.test(s.head))&&seq[3].plain&&!seq[3].on&&seq[3].zoom===2.4,'four real clicks: Squad, Low, Shoulder, and Map again at the zoom it had',seq.map(s=>[s.name,s.on,s.plain,s.zoom]));
  await page.keyboard.press('v');r=await ev(()=>__btn());const v1=r.name;await page.keyboard.press('V');r=await ev(()=>__btn());ok(v1==='Squad'&&r.name==='Low','key V cycles too',[v1,r.name]);
  r=await ev(()=>{const a=$('#viewBtn').getAttribute('aria-label');return{a,ban:$('#banner').textContent};});ok(/draft/i.test(r.a)&&/Low/.test(r.a)&&/Low/.test(r.ban),'its spoken label and the banner name the view',r);
  // the real frame loop for a while in a view: nothing thrown, nothing caught by the frame's guard
  r=await ev(async()=>{window.requestAnimationFrame=__raf;let n=0;const t0=performance.now();
    await new Promise(res=>{const f=t=>{n++;if(performance.now()-t0>2500&&n>=3)return res();__raf(f);};__raf(f);__raf(frame);});
    window.requestAnimationFrame=()=>0;return{frames:n,err:__err.slice(0,3),on:camvOn(),sky:!!(CAMV.sky&&CAMV.sky.visible&&CAMV.sky.parent===scene)};});
  ok(r.frames>=3&&!r.err.length&&r.on&&r.sky,'the real frame loop in the Low view: frames drawn, nothing thrown or caught, the night sky round the camera on Kilo Relay',r);
  await ev(()=>{window.requestAnimationFrame=()=>0;});await page.waitForTimeout(300);
  r=await ev(()=>{const m0=CAMV.mode;__seed();startLevel1(true);__quiet();__step(.2);camvFrame();return{was:m0,b:__btn(),plain:__isPlain(),sky:!!(CAMV.sky&&CAMV.sky.visible)};});
  ok(r.was==='mid'&&r.b.mode===null&&r.b.name==='Map'&&r.plain&&!r.sky,'a new game starts on Map (and the draft sky is gone with the view)',r);
  await ev(()=>{camvSet('ots');});r=await ev(()=>Object.keys(localStorage).filter(k=>/cam|view/i.test(k)));ok(!r.length,'the view is kept nowhere',r);
  await page.reload();await page.waitForLoadState('load');await page.waitForTimeout(700);await ev(HELP);
  r=await ev(()=>{__seed();startLevel1(true);__quiet();__step(.2);return{b:__btn(),plain:__isPlain()};});ok(r.b.mode===null&&r.b.name==='Map'&&r.plain,'a reload starts on Map',r);
  await P.done('B');
}

/* ---------- C: the button's box against every other control's ---------- */
if(part('C')){
  for(const[w,h]of[[390,844],[1280,720],[900,700]]){
    const P=await pageOn('l3',{w,h});const{page,ev}=P,T=`${w}x${h}`;const res=[];
    const at=async(tag,f)=>{if(f)await ev(f);await ev(()=>{camvTick(0);});await page.waitForTimeout(280);const r=await ev(()=>__box());if(r)r.det=await ev(()=>!$('#depDet').hidden);res.push([tag,r]);return r;};   // (the button's lift over DETONATE is eased: .15 s)
    let r=await at('nobody selected',()=>{select([]);cardGroup=[];hud();});
    ok(r&&r.w>=44&&r.h>=44&&r.inStage,`${T}: a thumb's size (44 px or more each way) and inside the map's frame`,r&&{w:r.w,h:r.h,me:r.me});
    await at('Alpha selected',()=>{select(players.filter(p=>p.team==='A'));hud();});
    await at('all four selected',()=>{select(players.slice());hud();});
    r=await at('DETONATE up',()=>{$('#depDet').hidden=false;});const det1=r&&r.det;
    r=await at('DETONATE up, nobody selected',()=>{select([]);cardGroup=[];hud();$('#depDet').hidden=false;});ok(det1&&r&&r.det,`${T}: (DETONATE was up for both of its states)`,[det1,r&&r.det]);
    await at('a banner, a notice and the objectives open',()=>{$('#depDet').hidden=true;select(players.filter(p=>p.team==='A'));hud();banner('Depot 9: blow the production line, then get out by the train.',9000);notice('Depot 9 · the production line','Blow it up with C4. Optional: the intel in the lab below it. Out by the train.',9000);$('#obj').click();});
    await at('the tutorial\'s bubble and its pin',()=>{const t=$('#tut');t.hidden=false;t.innerHTML='<b>Suppress.</b> Hold a finger on a guard: everyone selected pins him down while the others move. <u>Turn off tips</u>';$('#tutPin').hidden=false;});
    await at('paused and slow-mo',()=>{$('#tut').hidden=true;$('#tutPin').hidden=true;$('#speed').hidden=false;$('#alert').hidden=false;$('#alertLvl').hidden=false;});
    for(const v of VIEWS)await at(`in the ${NAME[v]} view`,v==='squad'?()=>{$('#speed').hidden=true;__quiet();select(players.filter(p=>p.team==='A'));hud();__view('squad');}:v==='mid'?()=>{__view('mid');}:()=>{__view('ots');});
    await at('a view waiting (its reason on the third line)',()=>{CAMV.seq=true;CAMV.seqT=performance.now();CAMV.seqFrom={x:-9999,z:-9999};CAMV.seqTo={x:0,z:0};camvTick(0);});
    await ev(()=>{CAMV.seq=false;camvTick(0);});
    // down in the lab: the floor chip
    await ev(async()=>{__quiet();for(const e of enemies)if(e.grp===4)silentKill(e,players[0]);players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});gatherZone().find(g=>g.key==='lab').fn();await new Promise(r=>setTimeout(r,900));{const el=$('#fade');el.classList.remove('on');el.hidden=true;fading=false;}__quiet();hud();});
    r=await at('in the lab, a view chosen',()=>{select(players.filter(p=>p.team==='A'));hud();});
    ok(r&&await ev(()=>MAPID==='in'&&!$('#floors').hidden),`${T}: (in the lab the floor chip is up)`,await ev(()=>({map:MAPID,floors:!$('#floors').hidden})));
    const bad=res.filter(([,r])=>!r||r.hit.length),small=res.filter(([,r])=>r&&r.textW.some(x=>x>r.inner-2));
    ok(res.length===13&&!bad.length,`${T}: the button meets no other control in any of ${res.length} states (${Math.max(...res.map(([,r])=>r?r.n:0))} controls checked at most)`,bad.length?bad.map(([t,r])=>[t,r&&r.hit]):{closest:res.map(([t,r])=>`${t}: ${r.gap} px to ${r.near}`)});
    ok(!small.length,`${T}: its words fit inside it in every state`,small.length?small.map(([t,r])=>[t,r.textW,r.inner]):{widest:Math.max(...res.flatMap(([,r])=>r.textW)),inner:res[0][1].inner});
    if(OUT){await ev(()=>{render(1/30,5);drawOverlay(performance.now());});await page.waitForTimeout(300);await page.screenshot({path:`${OUT}/c-${T}-lab.png`});}
    await P.done('C '+T);
  }
}

/* ---------- D: each view on each map ---------- */
const cost={},hides={},bodies={};
for(const lv of['l1','l2','l3']){if(!part('D')&&!part('D'+lv))continue;
  const P=await pageOn(lv);const{page,ev}=P,L=START[lv];
  await ev(()=>{__quiet();for(const e of enemies.slice())if(!e.dead)silentKill(e,players[0]);bodies.length=0;pickups.length=0;hud();window.__home=players.map(p=>[p.id,p.x,p.y]);
    window.__rec=[];const ta=tapAssign;tapAssign=function(l,tg){__rec.push([tg.x,tg.y]);return ta.apply(this,arguments);};});   // (the point a real tap hands on, whatever becomes of it after: since v135 input.js's tap hands it to combat.js's tapAssign, not makeAssign, which a tap no longer calls)
  for(const v of VIEWS){const T=`${lv} ${NAME[v]}`;
    /* taps */
    let best=null;
    for(const[x0,y0]of L.spots){for(let k=0;k<8&&!(best&&best.n===3);k++){const a=-Math.PI/2+k*Math.PI/4;
      const sp=await ev(([v,x0,y0,a])=>{__quiet();for(const[id,x,y]of __home)__place(id,x,y);const p=__place('A1',x0,y0,a);__place('A2',x0-Math.sin(a)*22-Math.cos(a)*10,y0+Math.cos(a)*22-Math.sin(a)*10,a);
        select([p]);hud();__view(v);hud();camvTick(0);updateCamera();return{on:camvOn(),sp:__spots([50,150,300]),body:__behind()};},[v,x0,y0,a]);
      const n=sp.on?sp.sp.filter(Boolean).length:0;if(!best||n>best.n)best={n,x0,y0,a,sp:sp.sp,body:sp.body};}
      if(best&&best.n===3)break;}
    const errs=[];
    for(const s of best.sp){if(!s)continue;
      // set the scene again exactly, then: toW, tapTarget, and a real tap
      const e=await ev(([v,x0,y0,a,s])=>{__quiet();const p=__place('A1',x0,y0,a);__place('A2',x0-Math.sin(a)*22-Math.cos(a)*10,y0+Math.cos(a)*22-Math.sin(a)*10,a);select([p]);hud();__view(v);hud();camvTick(0);updateCamera();
        const sc=toS(s.x,s.y,0),w=toW(sc[0],sc[1]),t=tapTarget(sc[0],sc[1]);__rec.length=0;fireOrderAt=-1e9;
        return{w:+hyp(w[0]-s.x,w[1]-s.y).toFixed(3),t:+hyp(t.x-s.x,t.y-s.y).toFixed(3),obj:!!t.obj,scr:+hyp(sc[0]-s.s[0],sc[1]-s.s[1]).toFixed(2)};},[v,best.x0,best.y0,best.a,s]);
      await page.mouse.click(s.px,s.py);await page.waitForTimeout(40);
      const c=await ev(s=>{const r=__rec[0],p=__P('A1'),end=p.path.length?p.path[p.path.length-1]:null;return{n:__rec.length,tap:r?+hyp(r[0]-s.x,r[1]-s.y).toFixed(3):null,goes:end?+hyp(end.x-s.x,end.y-s.y).toFixed(1):null};},s);
      errs.push({d:s.d/10,lat:s.lat,toW:e.w,tapTarget:e.t,onObj:e.obj,realTap:c.tap,sent:c.n,endsFromIt:c.goes});}
    ok(best.n===3,`${T}: ground a finger can reach at 5, 15 and 30 m ahead of him`,{from:[best.x0,best.y0],heading:+best.a.toFixed(2),found:best.sp.map(s=>s&&[s.d/10,s.lat]),hisOwnBodyCoversStraightAhead_m:best.body});
    bodies[T]=best.body;
    ok(errs.length>0&&errs.every(e=>e.toW<1&&e.tapTarget<3&&e.sent===1&&e.realTap!=null&&e.realTap<3),`${T}: a tap lands where the finger is (toW within 0.1 m, tapTarget and a real tap's own point within 0.3 m), at each distance`,errs);
    /* the walk */
    const r=await ev(([v,route,from])=>{
      __quiet();for(const[id,x,y]of __home)__place(id,x,y);const A=[__P('A1'),__P('A2')];if(from)A.forEach((p,i)=>__place(p.id,from[i][0],from[i][1],-Math.PI/2));
      select(A);hud();__view(v);CAMV.stat={inside:0,pulled:0,slid:0};
      const dt=1/60,B=camvEdge(),cards=parseFloat(stage.style.getPropertyValue('--cards-h'))||0;
      let steps=0,ins=0,low=0,out=0,maxJ=0,big=0,on=0,leadOn=0,hid=0,faded=0,off=0,stuck=0,minY=1e9,still=0,stillOn=0;let pc=null,pm=null;
      const tall=o=>camvTall(o)||0,scr=p=>{toSBack=false;const s=toS(p.x,p.y,12);return!toSBack&&s[0]>4&&s[0]<cw-4&&s[1]>50&&s[1]<ch-cards-4;};
      const check=moving=>{
        if(!camvOn()||!CAMV.pos){off++;pc=null;return;}steps++;
        const c=camera.position,m=midOf(A);if(Math.hypot(c.x-CAMV.pos.x,c.y-CAMV.pos.y,c.z-CAMV.pos.z)>1e-6)off++;
        if(objs.some(o=>{const hh=tall(o);return hh>c.y&&rectDist(c.x,c.z,o)<.01;}))ins++;
        if(c.y<gndH(c.x,c.z)+8)low++;minY=Math.min(minY,c.y-gndH(c.x,c.z));
        if(c.x<B.x0-.01||c.x>B.x1+.01||c.z<B.y0-.01||c.z>B.y1+.01)out++;
        if(pc){const j=Math.hypot((c.x-pc.x)-(m.x-pm.x),(c.z-pc.z)-(m.y-pm.y));if(j>maxJ)maxJ=j;if(j>10)big++;}pc={x:c.x,z:c.z};pm={x:m.x,y:m.y};
        const a=A.every(scr),l=scr(CAMV.lead||A[0]);if(a)on++;if(l)leadOn++;if(!moving){still++;if(v==='ots'?l:a)stillOn++;}
        // what stands between this camera and the men it's behind: seeThrough must have it fading
        const men=camvMen(),blk=new Set();for(const p of men){const ty=11+(p.elev||0);for(const o of objs){if(!o.meshes||SEE_SKIP.has(o.kind)||objHeight(o)<SEE_H)continue;if(segHitsBox(c.x,c.y,c.z,p.x,ty,p.y,o.x,0,o.y,o.x+o.w,objHeight(o),o.y+o.h))blk.add(o);}}
        if(blk.size){hid++;seeT=0;seeThrough(.2);seeThrough(.2);if([...blk].every(o=>o.fadeTo===.28&&o.fadeA<.8&&o.meshes.every(mm=>(Array.isArray(mm.material)?mm.material:[mm.material]).every(mt=>mt.transparent&&mt.opacity<.8))))faded++;}
      };
      for(const[wx,wy]of route){
        select(A);const as=makeAssign(A,wx,wy);if(!as.length){stuck++;continue;}commit(as);
        let k=0;while(k<60*30){__tick(dt);k++;check(true);if(!A.some(p=>p.path.length)&&k>30)break;}
        for(let i=0;i<40;i++){__tick(dt);check(i>30?false:true);}pc=null;   // (a breath at each stop: the view settles, and that's where a player gives the next order)
      }
      return{secs:Math.round(steps*dt),inside:ins,statInside:CAMV.stat.inside,underGround:low,lowest_m:+(minY/10).toFixed(2),pastEdge:out,notTheViewsCamera:off,maxJump_m:+(maxJ/10).toFixed(2),jumpsOver1m:big,
        slid:CAMV.stat.slid,pulledIn:CAMV.stat.pulled,bothOnScreen:Math.round(on/steps*100),leadOnScreen:Math.round(leadOn/steps*100),standingOnScreen:Math.round(stillOn/Math.max(1,still)*100),hiddenSteps:hid,fadedThen:faded,stuck};
    },[v,L.route,L.from||null]);
    ok(r.secs>20&&!r.stuck&&r.inside===0&&r.statInside===0&&r.underGround===0&&r.pastEdge===0&&r.notTheViewsCamera===0,`${T}: ${r.secs} s walked across the map, the camera never inside anything, never under 0.8 m, never past the map's edge`,r);
    ok(r.jumpsOver1m===0,`${T}: no jump of the camera over 1 m in a step (the biggest ${r.maxJump_m} m)`,{max:r.maxJump_m});
    ok(v==='ots'?r.leadOnScreen>=90&&r.standingOnScreen>=90:r.bothOnScreen>=70&&r.standingOnScreen>=85,`${T}: the men on screen (${v==='ots'?'the lead':'both'}: ${v==='ots'?r.leadOnScreen:r.bothOnScreen} % of the walk, ${r.standingOnScreen} % of the time they stand)`,{both:r.bothOnScreen,lead:r.leadOnScreen,standing:r.standingOnScreen});
    // and staged: the men put close against each tall thing in turn, facing away from it, until the view's camera has one between
    // itself and them (from low down it mostly swings clear, so this takes some looking); then seeThrough has to have it fading
    const h=await ev(v=>{let tried=0,got=null;const A=[__P('A1'),__P('A2')];
      for(const o of objs){if(got)break;if(!o.meshes||SEE_SKIP.has(o.kind)||objHeight(o)<SEE_H||o.w<20&&o.h<20)continue;
        for(const[nx,ny]of[[0,1],[0,-1],[1,0],[-1,0]]){const cx=o.x+o.w/2+nx*(o.w/2+12),cy=o.y+o.h/2+ny*(o.h/2+12),a=Math.atan2(ny,nx),x2=cx-ny*20,y2=cy+nx*20;
          if(!isFree(cx,cy,8)||!isFree(x2,y2,8)||cx<VB.x0+20||cx>VB.x1-20||cy<VB.z0+20||cy>VB.z1-20)continue;tried++;
          __quiet();__place('A1',cx,cy,a);__place('A2',x2,y2,a);select(A);__view(v);for(let i=0;i<20;i++){camvTick(1/30);}updateCamera();
          if(!camvOn())continue;const c=camera.position,blk=new Set();
          for(const p of camvMen()){for(const q of objs){if(!q.meshes||SEE_SKIP.has(q.kind)||objHeight(q)<SEE_H)continue;if(segHitsBox(c.x,c.y,c.z,p.x,11+(p.elev||0),p.y,q.x,0,q.y,q.x+q.w,objHeight(q),q.y+q.h))blk.add(q);}}
          if(!blk.size)continue;
          seeT=0;seeThrough(.2);seeThrough(.2);seeThrough(.2);
          got={kind:[...blk].map(q=>q.kind+' '+objHeight(q)),cam:[c.x,c.y,c.z].map(Math.round),men:[Math.round(cx),Math.round(cy)],faded:[...blk].every(q=>q.fadeTo===.28&&q.fadeA<.8&&q.meshes.every(mm=>(Array.isArray(mm.material)?mm.material:[mm.material]).every(mt=>mt.transparent&&mt.opacity<.8))),
            inside:objs.some(q=>{const hh=camvTall(q)||0;return hh>c.y&&rectDist(c.x,c.z,q)<.01;})};break;}}
      // let it clear again before the next part
      __quiet();for(const[id,x,y]of __home)__place(id,x,y);select(A);__view(v);for(let i=0;i<12;i++){seeT=0;seeThrough(.2);}
      return{tried,got,left:fadeObjs.size};},v);
    ok(r.fadedThen===r.hiddenSteps&&(!h.got||(h.got.faded&&!h.got.inside)),`${T}: whatever stands between that camera and the men fades (on the walk ${r.hiddenSteps} steps with something in the way; staged: ${h.got?h.got.kind.join(', ')+' faded':'in '+h.tried+' places against tall things the camera always swung clear'})`,{walk:[r.hiddenSteps,r.fadedThen],staged:h});
    hides[`${lv} ${v}`]=h.got?1:0;
  }
  // a frame's cost, the same spot from Map and from each view
  const c=await ev(([sp])=>{__quiet();for(const[id,x,y]of __home)__place(id,x,y);const p=__place('A1',sp[0],sp[1],-Math.PI/2);__place('A2',sp[0]+22,sp[1]+10,-Math.PI/2);select([p,__P('A2')]);hud();
    const I=renderer.info,o={};for(const v of[null,'squad','mid','ots']){__view(v);if(!v){camT={x:sp[0],z:sp[1]-40};zoom=2.6;yaw=0;tilt=0;clampCam();updateCamera();}
      I.autoReset=false;render(1/30,5);I.reset();render(1/30,5.03);o[v||'map']={calls:I.render.calls,tris:I.render.triangles};I.autoReset=true;}
    __view(null);return o;},[L.spots[0]]);
  cost[lv]=c;
  ok(VIEWS.every(v=>c[v].calls>0&&c[v].tris<c.map.tris*1.6&&c[v].calls<c.map.calls*1.6),`${lv}: a frame in each view against Map on the same spot (draw calls / triangles, this page's tier 0)`,c);
  if(OUT)for(const v of VIEWS){await ev(v=>{__view(v);},v);await shot(P,`d-${lv}-${v}`);}
  await P.done('D '+lv);
}

/* ---------- E: handing back to Map, the fingers ---------- */
if(part('E')){
  /* Hollis Station: the look at the boat; Fit map; a talk, the train's ending; the drag, the pinch, the wheel */
  {const P=await pageOn('l2');const{page,ev}=P;
  await ev(()=>{for(const e of enemies.slice())if(!e.dead)silentKill(e,players[0]);bodies.length=0;__quiet();__place('A1',360,545,-Math.PI/2);__place('A2',384,556,-Math.PI/2);select([__P('A1'),__P('A2')]);hud();camT={x:360,z:520};zoom=2.1;yaw=0;tilt=0;clampCam();updateCamera();__view('mid');});
  let r=await ev(()=>({b:__btn(),plain:__isPlain(),sky:(camvFrame(),!!(CAMV.sky&&CAMV.sky.visible&&CAMV.sky.parent===scene&&CAMV.sky.material===SKY.material&&CAMV.sky.geometry===SKY.geometry)),fog:!!scene.fog}));
  ok(r.b.camOn&&!r.plain&&r.sky&&r.fog,'Hollis Station in the Low view: on, and the sky round the camera is the big map\'s own dome (its geometry and its picture, nothing new), the haze the map\'s own fog',r);
  r=await ev(()=>{__view(null);camvFrame();const off=!(CAMV.sky&&CAMV.sky.visible);__view('mid');return off;});ok(r,'and on Map that sky isn\'t drawn',r);
  // the game shows the boat: over, a hold, back
  await ev(()=>{l2ShowBoat();});const log=[];const t0=Date.now();
  while(Date.now()-t0<6500){log.push(await ev(()=>{for(let i=0;i<3;i++){__tick(1/30);}const b2=__btn();return{on:camvOn(),pan:!!camPan,seq:CAMV.seq,show:performance.now()<camShowT,plain:__isPlain(),why:b2.why,name:b2.name};}));await page.waitForTimeout(85);if(log.length>8&&log[log.length-1].on)break;}
  const firstOn=log.findIndex(l=>l.on),during=firstOn<0?log:log.slice(0,firstOn);
  ok(during.length>10&&during.every(l=>!l.on&&l.plain&&l.name==='Map'&&/moment/i.test(l.why))&&during.some(l=>l.pan)&&during.some(l=>!l.pan&&l.seq),'the look at the boat: the map view the whole way (the pan over, the hold with no pan on, the pan back), the button reading Map and "Low: back in a moment"',{steps:during.length,secs:+((Date.now()-t0)/1000).toFixed(1),hold:during.filter(l=>!l.pan&&l.seq).length});
  ok(firstOn>0,'and the Low view comes back by itself once the camera is back with the squad',{at:firstOn,of:log.length,last:log[log.length-1]});
  r=await ev(()=>{camvSet(null);updateCamera();return{zoom,yaw,tilt,plain:__isPlain()};});ok(r.zoom===2.1&&r.yaw===0&&r.tilt===0&&r.plain,'back on Map after it: the zoom, turn and tilt the map view had before the view',r);
  // a talk, the train's ending, a locked camera, the loadout and report screens
  r=await ev(()=>{__view('squad');const o={};const chk=()=>{camvTick(0);return{on:camvOn(),plain:__isPlain(),shown:!$('#viewBtn').hidden};};
    talkStart([{who:__P('A1'),text:'Hold here.'}],()=>{});o.talk=chk();talkStop();o.after=(camvTick(0),updateCamera(),{on:camvOn(),plain:__isPlain()});
    document.body.classList.add('depcine');o.cine=chk();document.body.classList.remove('depcine');
    const r0=road;road={intro:{ph:'east'}};o.lock=chk();o.lockWhy=camvWhy();road=r0;
    const st=state;for(const s of['equip','ops','end','intro']){state=s;o[s]=chk();}state=st;camvTick(0);updateCamera();o.back={on:camvOn(),plain:__isPlain()};return o;});
  ok(!r.talk.on&&r.talk.plain&&!r.talk.shown&&r.after.on&&!r.cine.on&&r.cine.plain&&!r.cine.shown&&!r.lock.on&&r.lock.plain&&r.lock.shown&&['equip','ops','end','intro'].every(s=>!r[s].on&&r[s].plain&&!r[s].shown)&&r.back.on&&!r.back.plain,
    'a talk, the train\'s ending, a locked camera, the loadout, the operations map, the report and the title: the map view each time (the button away on all but the lock), and the view back after',r);
  // one finger looks round; the map isn't dragged; it comes back
  await ev(()=>{__quiet();select([__P('A1'),__P('A2')]);hud();__view('squad');hud();});const bb=await page.locator('#ov').boundingBox();
  const c0=await ev(()=>({a:CAMV.a,x:camera.position.x,z:camera.position.z,men:midOf(sel)}));
  await page.mouse.move(bb.x+120,bb.y+260);await page.mouse.down();for(let i=1;i<=10;i++){await page.mouse.move(bb.x+120+i*12,bb.y+260+i*2);await page.waitForTimeout(16);}
  r=await ev(()=>{camvTick(1/30);updateCamera();const m=midOf(camvMen());return{look:+CAMV.lookY.toFixed(3),lookP:+CAMV.lookP.toFixed(3),a:CAMV.a,kind:ptr&&ptr.kind,dist:+hyp(camera.position.x-m.x,camera.position.z-m.y).toFixed(1),back:CAMV_P.squad.back*CAMV.arm,on:camvOn()};});
  ok(r.kind==='pan'&&Math.abs(r.look)>.5&&r.on&&Math.abs(r.dist-r.back)<12,'one finger dragged across the picture looks round the men (the camera swings round them at its own distance, the map is not dragged)',r);
  r=await ev(()=>{for(let i=0;i<60;i++){camvTick(1/30);}return+CAMV.lookY.toFixed(3);});ok(Math.abs(r)>.5,'it holds while the finger is down',r);
  await page.mouse.up();await page.waitForTimeout(60);
  r=await ev(()=>{for(let i=0;i<45;i++)camvTick(1/30);return{look:+CAMV.lookY.toFixed(3),moved:players.filter(p=>p.path.length).length,pv:!!preview};});ok(Math.abs(r.look)>.5&&!r.moved,'and for a moment after it lifts (nobody was sent anywhere by the drag)',r);
  await page.waitForTimeout(2600);r=await ev(()=>{for(let i=0;i<90;i++)camvTick(1/30);updateCamera();return{look:+CAMV.lookY.toFixed(4),lookP:+CAMV.lookP.toFixed(4)};});
  ok(Math.abs(r.look)<.02&&Math.abs(r.lookP)<.02,'2.5 s after the finger lifts the view is back behind the men',r);
  // looked round, then sent: back behind them as they go
  r=await ev(()=>{camvLook(200,0);CAMV.lookT=performance.now();const l0=CAMV.lookY;const A=sel.slice(),as=makeAssign(A,360,440);commit(as);__step(1.2);return{l0:+l0.toFixed(2),l1:+CAMV.lookY.toFixed(3)};});
  ok(Math.abs(r.l0)>1&&Math.abs(r.l1)<.3,'looked round and then sent: the view comes back behind them as they set off',r);
  // the wheel and the pinch: nearer and further, within limits; the game's zoom untouched
  const dist=()=>ev(()=>{camvTick(0);updateCamera();const m=midOf(camvMen());return{d:+Math.hypot(camera.position.x-m.x,camera.position.z-m.y).toFixed(1),h:+camera.position.y.toFixed(1),k:+CAMV.dist.toFixed(3),zoom};});
  await ev(()=>{__quiet();__place('A1',360,545,-Math.PI/2);__place('A2',384,556,-Math.PI/2);select([__P('A1'),__P('A2')]);__view('squad');});
  const d0=await dist();await page.mouse.move(bb.x+170,bb.y+300);for(let i=0;i<12;i++){await page.mouse.wheel(0,-240);await page.waitForTimeout(10);}const d1=await dist();
  for(let i=0;i<30;i++){await page.mouse.wheel(0,240);await page.waitForTimeout(10);}const d2=await dist();
  ok(d1.k===.65&&d2.k===1.7&&d1.d<d0.d*.75&&d2.d>d0.d*1.4&&d1.zoom===d0.zoom&&d2.zoom===d0.zoom&&d1.h>14,'the wheel brings the view nearer and takes it further, stopping at 0.65 and 1.7 of its distance; the game\'s own zoom is not touched',{d0,d1,d2});
  // two fingers (real pointer events of the touch kind on the map)
  const pinch=async(from,to)=>ev(([from,to])=>{const r=ov.getBoundingClientRect(),cx=r.left+170,cy=r.top+300,pe=(t,id,x,y,pr)=>ov.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,pointerType:'touch',isPrimary:pr,bubbles:true,cancelable:true}));
    pe('pointerdown',11,cx-from/2,cy,true);pe('pointerdown',12,cx+from/2,cy,false);
    for(let i=1;i<=8;i++){const d=from+(to-from)*i/8;pe('pointermove',11,cx-d/2,cy,true);pe('pointermove',12,cx+d/2,cy,false);}
    pe('pointerup',11,cx-to/2,cy,true);pe('pointerup',12,cx+to/2,cy,false);return{pinch:!!pinch,touches:touches.size};},[from,to]);
  await ev(()=>{CAMV.dist=1;});const p0=await dist();await pinch(160,200);const p1=await dist();await pinch(200,160);const p1b=await dist();await pinch(120,360);const p2=await dist();await pinch(240,40);const p3=await dist();
  ok(Math.abs(p1.k-.8)<.01&&p1.d<p0.d&&Math.abs(p1b.k-1)<.01&&p2.k===.65&&p3.k===1.7&&p1.zoom===p0.zoom&&p3.zoom===p0.zoom,'a pinch does the same with two fingers (spread by a quarter: a fifth nearer; back: as it was; then to each limit), the game\'s zoom untouched',{p0,p1,p1b,p2,p3});
  r=await ev(()=>{__view(null);camT={x:360,z:520};zoom=2;yaw=0;tilt=0;clampCam();updateCamera();return zoom;});await pinch(120,240);const z1=await ev(()=>zoom);
  ok(r===2&&z1>3.2,'on Map the same pinch zooms the map as it always did',{before:r,after:+z1.toFixed(2)});
  // Q and E look round in a view; Fit map goes back to Map
  await ev(()=>{__view('squad');});await page.keyboard.press('e');r=await ev(()=>{camvTick(0);updateCamera();return{look:+CAMV.lookY.toFixed(3),on:camvOn(),plain:__isPlain()};});
  ok(Math.abs(Math.abs(r.look)-Math.PI/12)<.01&&r.on&&!r.plain,'key E turns the view 15 degrees (a look round), the view stays on',r);
  r=await ev(()=>({fit:!$('#fitBtn').hidden}));ok(r.fit,'Fit map is on show while a view is on',r);
  await page.click('#fitBtn');r=await ev(()=>({b:__btn(),zoom,yaw,tilt,mid:[+(camT.x-(VB.x0+VB.x1)/2).toFixed(1),+(camT.z-(VB.z0+VB.z1)/2).toFixed(1)],plain:__isPlain()}));
  ok(r.b.mode===null&&r.b.name==='Map'&&r.zoom===1&&r.yaw===0&&r.tilt===0&&r.mid[0]===0&&r.mid[1]===0&&r.plain,'a real click on Fit map: back to Map with the whole map in view',r);
  // the other team picked: a cut to them, not a flight; nobody selected: it stays with the last team
  r=await ev(()=>{__quiet();__place('A1',360,545,-Math.PI/2);__place('A2',384,556,-Math.PI/2);__place('B1',215,716,0);__place('B2',238,728,0);select([__P('A1'),__P('A2')]);__view('mid');__step(.3);
    const a=midOf(sel),ca={x:camera.position.x,z:camera.position.z};select([__P('B1'),__P('B2')]);__tick(1/60);const b2=midOf(sel),cb={x:camera.position.x,z:camera.position.z};
    const o={toA:+hyp(ca.x-a.x,ca.z-a.y).toFixed(0),toB:+hyp(cb.x-b2.x,cb.z-b2.y).toFixed(0),team:CAMV.team};select([]);cardGroup=[];__step(.3);o.none={on:camvOn(),team:CAMV.team,toB:+hyp(camera.position.x-b2.x,camera.position.z-b2.y).toFixed(0)};return o;});
  ok(r.toA<90&&r.toB<90&&r.team==='B'&&r.none.on&&r.none.team==='B'&&r.none.toB<90,'Bravo picked: the view is behind Bravo on the next frame; with nobody selected it stays behind the team it was last behind',r);
  // a pair that comes apart (one of them runs for cover): the view backs off to keep both in the picture; too far apart for
  // that it stays with the lead; together again it comes back in. Squad and Low (Shoulder is the lead's own view)
  r=await ev(()=>{__quiet();const o={};let spot=null;
    for(let y=VB.z1-120;y>VB.z0+120&&!spot;y-=20)for(let x=VB.x0+320;x<VB.x1-320;x+=20)if(isFree(x,y)&&isFree(x+250,y)&&objs.every(q=>rectDist(x+60,y,q)>150)){spot={x,y};break;}
    if(!spot)return{spot};o.spot=spot;
    const seen=p=>{const q=toS(p.x,p.y,10);return q[0]>4&&q[0]<cw-4&&q[1]>4&&q[1]<ch-2*CAMV.shift-4;},cam=()=>[camera.position.x,camera.position.y,camera.position.z];
    for(const v of['squad','mid']){const A1=__place('A1',spot.x,spot.y,-Math.PI/2),A2=__place('A2',spot.x+20,spot.y,-Math.PI/2);__place('B1',spot.x-300,spot.y+40,0);__place('B2',spot.x-300,spot.y+60,0);
      select([A1,A2]);__view(v);let jump=0,c0=null;const run=sec=>{for(let i=0;i<sec*30;i++){A1.path=[];A2.path=[];A1.ang=A2.ang=-Math.PI/2;__tick(1/30);const c=cam();if(c0)jump=Math.max(jump,hyp(c[0]-c0[0],hyp(c[1]-c0[1],c[2]-c0[2])));c0=c;}};
      const snap=()=>({wide:+CAMV.wide.toFixed(2),kept:CAMV.holdN,a1:seen(A1),a2:seen(A2),back:+hyp(camera.position.x-CAMV.ax,camera.position.z-CAMV.ay).toFixed(0),toA1:+hyp(CAMV.ax-A1.x,CAMV.ay-A1.y).toFixed(0),on:camvOn()});
      const e={};run(1);e.together=snap();A2.x=spot.x+70;run(3);e.apart7=snap();A2.x=spot.x+250;run(4);e.apart25=snap();A2.x=spot.x+20;run(6);e.again=snap();e.jump=+jump.toFixed(1);o[v]=e;}
    return o;});
  ok(r.spot&&['squad','mid'].every(v=>{const e=r[v];return e.together.wide===1&&e.together.kept===2&&e.together.a1&&e.together.a2&&e.apart7.wide>1.15&&e.apart7.kept===2&&e.apart7.a1&&e.apart7.a2&&e.apart7.back>e.together.back+10
      &&e.apart25.kept===1&&e.apart25.a1&&e.apart25.toA1<12&&e.again.kept===2&&e.again.wide<1.06&&e.again.a1&&e.again.a2&&e.jump<25;}),
    'a pair that comes apart: 7 m sideways and the view has backed off with both in the picture; 25 m and it stays with the lead; together again it comes back in; no jump on the way',r);
  await P.done('E, Hollis Station');}
  /* Depot 9: the opening look at the building with a view already chosen; the lab and back up */
  {const P=await pageOn('l3',{title:1});const{page,ev}=P;
  let r=await ev(()=>{__seed();startLevel3();camvTick(0);camvSet('squad');const a={on:camvOn(),plain:__isPlain(),why:camvWhy()};let n=0;while(landing&&n<900){__tick(1/30);n++;}return{landing:a,ashore:!landing,pan:!!camPan,on:camvOn(),n};});
  ok(!r.landing.on&&r.landing.plain&&r.ashore&&r.pan&&!r.on,'Depot 9 with the Squad view chosen in the dinghy: the map view all the way in, and the game\'s look at the building starts',r);
  const log=[],t0=Date.now();
  while(Date.now()-t0<9000){log.push(await ev(()=>{for(let i=0;i<3;i++)__tick(1/30);return{on:camvOn(),pan:!!camPan,seq:CAMV.seq,plain:__isPlain(),y:+camT.z.toFixed(0)};}));await page.waitForTimeout(85);if(log.length>8&&log[log.length-1].on)break;}
  const firstOn=log.findIndex(l=>l.on),during=firstOn<0?log:log.slice(0,firstOn);
  ok(during.length>10&&during.every(l=>!l.on&&l.plain)&&during.some(l=>!l.pan&&l.seq)&&firstOn>0,'its opening look: the map view through the pan up, the pause on the building with no pan on, and the pan back; then the Squad view by itself',{steps:during.length,hold:during.filter(l=>!l.pan&&l.seq).length,secs:+((Date.now()-t0)/1000).toFixed(1),firstOn});
  // down to the lab
  r=await ev(async()=>{__quiet();for(const e of enemies)if(e.grp===4)silentKill(e,players[0]);players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});select(players.filter(p=>p.team==='A'));__view('ots');const up={on:camvOn(),plain:__isPlain()};
    gatherZone().find(g=>g.key==='lab').fn();await new Promise(r2=>setTimeout(r2,900));{const el=$('#fade');el.classList.remove('on');el.hidden=true;fading=false;}__quiet();select(players.filter(p=>p.team==='A'));hud();__step(.3);
    const b2=__btn();return{up,map:MAPID,on:camvOn(),plain:__isPlain(),btn:b2,fit:[zoom,yaw,tilt]};});
  ok(r.up.on&&r.map==='in'&&!r.on&&r.plain&&r.btn.name==='Map'&&/lab/i.test(r.btn.why)&&!r.btn.hidden,'down in the lab with the Shoulder view chosen: the map view, and the button reads Map and "Shoulder: not in the lab"',r);
  if(OUT)await shot(P,'e-lab');
  r=await ev(async()=>{players.forEach(p=>{p.path=[];});const z=gatherZone().find(g=>g.key==='stores'||g.key==='up'||/STORES/i.test(g.title||''));if(!z)return{no:gatherZone().map(g=>g.key)};const c=z.z||z;players.forEach((p,i)=>{p.x=(c.x0+c.x1)/2+(i-1.5)*8;p.y=(c.y0+c.y1)/2;});
    if(z.fn)z.fn();else labExit();await new Promise(r2=>setTimeout(r2,900));{const el=$('#fade');el.classList.remove('on');el.hidden=true;fading=false;}__quiet();select(players.filter(p=>p.team==='A'));hud();__step(.3);return{map:MAPID,on:camvOn(),plain:__isPlain(),btn:__btn()};});
  ok(r.map==='out'&&r.on&&!r.plain&&r.btn.name==='Shoulder','back up in the stores: the Shoulder view again by itself',r);
  await P.done('E, Depot 9');}
}
if(Object.keys(hides).length)ok(Object.values(hides).some(Boolean),'the fade was seen at work from a draft view at least once',hides);
if(Object.keys(bodies).length)console.log('BEHIND HIS OWN BODY (ground straight ahead a tap can\'t reach, metres from him): '+Object.entries(bodies).map(([k,v])=>`${k} ${v?v.join('-'):'none'}`).join(' | '));
if(Object.keys(cost).length)console.log('COST (tier 0, draw calls / triangles): '+Object.entries(cost).map(([lv,c])=>`${lv} `+['map','squad','mid','ots'].map(v=>`${v} ${c[v].calls}/${Math.round(c[v].tris/1000)}k`).join(', ')).join(' | '));
}catch(e){console.log('ERR '+(e&&e.stack||e));fails++;}
finally{await b.close();srv.close();}
console.log(fails?`${fails} FAILED`:'ALL PASSED');process.exit(fails?1:0);
})();
