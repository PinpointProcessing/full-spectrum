// v139, the text off the screen (Bryan, after Version 177: "there is too much text everywhere on the screen", then: "I think all
// text can go above enemy units. Maybe a life bar once they are hit or being engaged with. That's all that's needed"). Depot 9,
// a phone page, the frame loop stopped; every word the overlay draws is caught at the canvas (fillText).
// node tools/tests/v139-text.js [port] [OUT]
//  - over enemies: no word in any state (unaware with one man picked: was TAKEDOWN or SILENT SHOT; two picked: the volley; in a
//    fight: the hit chance; pinned; the radio man calling; one who gave up; unseen: the ? and HOSTILE; hunting: SEARCHING)
//  - an enemy's life bar: none unhurt and left alone; there once he's hurt, once one of ours has him as his target, for ENGAGED_T
//    s after he was shot at; not after that
//  - no callouts (an order's word, the talk, a hostile's shout); a man's speech bubble when he can't do an order still drawn
//  - things to use and the ways through: the short name only (PLANT C4, TRAIN; no " · ")
//  - the hint line hidden; the objective box one line, its heading hidden, a tap opens the list
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||path.resolve(__dirname,'harness.js');const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9793,OUT=process.argv[3],ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
const URL=`http://localhost:${PORT}/warehouse-yard.html?gfx=0`;
const HELP=()=>{
  window.__raf=window.__raf||window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;
  window.__seed=()=>{Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);};
  window.__P=id=>players.find(p=>p.id===id);
  window.__place=(u,x,y)=>{Object.assign(u,{x,y,path:[],lx:0,ly:0,peek:null,focus:null,target:null});return u;};
  window.__quiet=()=>{callouts=[];bubbles=[];camPan=null;if(typeof dep!=='undefined'&&dep)dep.tour=null;camFollow=null;camShowT=0;preview=null;mode=null;CAMV.seq=false;
    for(const id of['tut','tutPin','notice'])if($('#'+id))$('#'+id).hidden=true;$('#banner').classList.remove('show');
    for(const e of enemies){e.cool=99;e.nade=0;}};
  // one overlay frame, every word and every bar it drew
  window.__draw=()=>{const words=[],bars=[];const ft=ox.fillText,bb=window.bar;
    ox.fillText=function(t,x,y){words.push({t:String(t),x:Math.round(x),y:Math.round(y)});return ft.apply(this,arguments);};
    window.bar=function(x,y,w,f,c){bars.push({x:Math.round(x),y:Math.round(y)});return bb.apply(this,arguments);};
    try{updateCamera();drawOverlay(1/30,performance.now()/1000);}finally{ox.fillText=ft;window.bar=bb;}return{words,bars};};
  // words and bars near a man on the screen (above him: his head to 60 px over it, 70 px either side)
  window.__near=(u,d)=>{const[hx,hy]=toS(u.x,u.y,24),[fx,fy]=toS(u.x,u.y,0);const inBox=q=>q.x>hx-70&&q.x<hx+70&&q.y>hy-60&&q.y<fy+40;return{words:d.words.filter(inBox).map(q=>q.t),bars:d.bars.filter(q=>q.x>hx-30&&q.x<hx+12&&q.y>hy-30&&q.y<hy+10).length};};
};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const P=await open(b,URL,{w:390,h:844,wait:400});const page=P.page;page.setDefaultTimeout(600000);
await page.evaluate(()=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true,power:true}));location.reload();});
await page.waitForLoadState('load');await page.waitForTimeout(900);await page.evaluate(HELP);
const ev=(f,a)=>page.evaluate(f,a);
try{
  // a hostile 9 m north of Reyes with his back to him, the camera on them
  let r=await ev(()=>{__seed();startLevel3();let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);__quiet();
    const A=players.filter(p=>p.team==='A'),R=A[0];__place(R,300,500);__place(A[1],285,505);
    const e=enemies.find(q=>!q.dead&&!q.veh&&!q.mon&&!q.onTower);__place(e,300,410);Object.assign(e,{ang:-Math.PI/2,alerted:false,aware:0,vis:true,seen:true,hp:100,firedOnT:null,sup:0,surr:false,radio:true,call:null});
    window.__e=e;select([R]);camT={x:300,z:470};zoom=3;yaw=0;tilt=0;clampCam();updateCamera();hud();
    const d=__draw(),near=__near(e,d);return{near,canTk:canTakedown(R,e),canSil:canSilent(R,e)};});
  ok(r.canTk||r.canSil,'set up: Reyes picked, a hostile ahead with his back to him (a takedown or a silent shot was on him)',r);
  ok(!r.near.words.length,'no word over him (it was TAKEDOWN / SILENT SHOT)',r.near);
  ok(r.near.bars===0,'no life bar: unhurt and nobody on him',r.near);
  r=await ev(()=>{const e=__e;select(players.filter(p=>p.team==='A'));const d=__draw();return __near(e,d);});
  ok(!r.words.length,'Alpha picked: no word over him (it was the volley\'s SILENT SHOT and READY)',r);
  // a fight: alerted, pinned, calling it in
  r=await ev(()=>{const e=__e;Object.assign(e,{alerted:true,aware:1,sup:.9,call:{t:2}});contact=true;const d=__draw();return __near(e,d);});
  ok(!r.words.length,'in a fight, pinned, calling it in: no word (the hit chance, PINNED, CALLING IT IN gone)',r);
  // the life bar: hurt; one of ours on him; shot at, then 6 s later
  r=await ev(()=>{const e=__e;e.sup=0;e.call=null;const out={};e.hp=60;out.hurt=__near(e,__draw()).bars;e.hp=100;
    const R=players[0];R.target=e;out.target=__near(e,__draw()).bars;R.target=null;R.focus=null;
    e.firedOnT=simT;out.shot=__near(e,__draw()).bars;simT+=ENGAGED_T+1;out.later=__near(e,__draw()).bars;out.words=__near(e,__draw()).words;return out;});
  ok(r.hurt===1&&r.target===1&&r.shot===1&&r.later===0,'his life bar: there hurt, with one of ours on him, just after he was shot at; gone again after',r);
  // gave up; unseen; their hunt
  r=await ev(()=>{const e=__e;e.surr=true;const a=__near(e,__draw()).words;e.surr=false;
    e.vis=false;e.seen=true;e.last={x:e.x,y:e.y};const bq=__near(e,__draw()).words;e.vis=true;
    Object.assign(e,{alerted:true,hunt:true,lkp:{x:310,y:470}});const d=__draw();const c=d.words.filter(q=>/SEARCHING|HOSTILE|SNIPER NEST|STUNNED|TIED|SURRENDERED|ZIP/.test(q.t)).map(q=>q.t);e.hunt=false;
    return{gaveUp:a,unseen:bq,c};});
  ok(!r.gaveUp.length&&!r.unseen.length&&!r.c.length,'one who gave up, one unseen, their search: no words (SURRENDERED, ?, HOSTILE, SEARCHING gone)',r);
  // callouts and bubbles
  r=await ev(()=>{__quiet();const R=players[0];callout(R,'Moving to cover');callout(__e,'Over there!');callouts.push({x:R.x,y:R.y,t:0,dur:3,text:'Stay sharp.',col:'#dfe6ea',small:true});
    const d=__draw(),w=d.words.map(q=>q.t);bubble(R,"I'm pinned! I can't do that!");const d2=__draw();return{w:w.filter(t=>/Moving|Over there|Stay sharp/.test(t)),bub:d2.words.some(q=>/pinned/i.test(q.t))};});
  ok(!r.w.length,'no callouts: an order\'s word, a hostile\'s shout, the talk',r);
  ok(r.bub,'a man\'s speech bubble when he can\'t do an order: still drawn',r);
  // things to use and the ways through: the short name only
  r=await ev(()=>{__quiet();const out=[];
    for(const a of actsHere()){if(a.floor&&a.floor!==curFloor)continue;camT={x:a.x,z:a.y+60};zoom=3;clampCam();const d=__draw();const L=String(a.head?a.head():a.label);out.push({long:L,drawn:d.words.map(q=>q.t).filter(t=>t&&L.startsWith(t.split(' · ')[0])).slice(0,2)});}
    let tr=null;const g=(typeof gatherZone==='function'?gatherZone():[]).find(G=>/TRAIN/.test(G.title||''));
    if(g){camT={x:g.at.x,z:g.at.y+40};zoom=3;clampCam();const d=__draw();tr=d.words.map(q=>q.t).filter(t=>/TRAIN|BLOW/.test(t));}
    return{acts:out,train:tr};});
  const longs=r.acts.filter(a=>a.drawn.some(t=>t.includes(' · ')));
  ok(r.acts.length>0&&!longs.length,'things to use: the short name only, nothing after " · "',r.acts.slice(0,6));
  ok(r.train&&r.train.length&&r.train.every(t=>t==='TRAIN'),'the train\'s marker: TRAIN (it was TRAIN · BLOW THE LINE FIRST)',r.train);
  // the hint line and the objective box
  r=await ev(()=>{__quiet();hud();const h=$('#hint'),o=$('#obj'),cs=getComputedStyle(h),ob=o.getBoundingClientRect(),hb=getComputedStyle(o.querySelector('b')).display,span=o.querySelector('span').textContent;
    return{hint:cs.display,objH:Math.round(ob.height),head:hb,span};});
  ok(r.hint==='none','the hint line hidden',r);
  ok(r.head==='none'&&r.objH<30&&/Plant C4 \(0\/2\)/.test(r.span),'the objective box: one line, the objective itself, no heading',r);
  await page.click('#obj');
  r=await ev(()=>{const o=$('#obj');return{open:o.classList.contains('open'),head:getComputedStyle(o.querySelector('b')).display,items:o.querySelectorAll('li').length,h:Math.round(o.getBoundingClientRect().height)};});
  ok(r.open&&r.head!=='none'&&r.items>=3&&r.h>40,'a tap on it opens the list under its heading',r);
  if(OUT){await page.click('#obj');await ev(()=>{__quiet();const e=__e;Object.assign(e,{alerted:true,hp:55,vis:true});const R=players[0];R.target=e;camT={x:300,z:470};zoom=3;clampCam();updateCamera();seeT=0;seeThrough(1);render(1/30,performance.now()/1000);drawOverlay(1/30,performance.now()/1000);hud();});
    await page.waitForTimeout(400);await ev(()=>{render(1/30,performance.now()/1000);drawOverlay(1/30,performance.now()/1000);});await page.waitForTimeout(200);await page.screenshot({path:`${OUT}/text.png`});}
  ok(!P.errors.length,'no page errors',P.errors.slice(0,4));
}catch(e){console.log('FAIL threw',e&&e.stack||e);fails++;}
await b.close();srv.close();console.log(fails?`${fails} FAILED`:'ALL OK');process.exit(fails?1:0);
})();
