// v131, the camera goes with the men you send (input.js: followSnap, followAfter, followTick; Bryan, after v130: "Can the camera
// follow the group when it's moving? The player can cancel it by moving the camera on their own").
// node tools/tests/v131-follow.js [port] [OUT]
//  A  a team sent across Depot 9's yard by two real taps: the follow arms, the view goes with them and they stay on screen the
//     whole way; it ends once they've stopped
//  B  a drag of the map on the way takes the camera back: no more following, the view stays where the player put it
//  C  sent from a view somewhere else (the squad off screen): no follow
//  D  a short move in the middle of the screen moves nothing
//  E  one man sent by a single tap is followed too; the game's own camera move (camPan) ends it; Fit map ends it
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||'/tmp/claude-0/-home-user-full-spectrum/06534f05-c23e-508f-8c0c-c1774a77e081/scratchpad/harness.js';
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9751,OUT=process.argv[3],ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
await ev(()=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true,power:true}));location.reload();});await page.waitForTimeout(1500);
await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});
// (the frame loop is stopped: a step is the game's tick, the follow's tick and the camera, as a frame would do them)
const run=(secs,cond)=>ev(([s,c])=>{const f=c?new Function('return ('+c+')'):null;let n=0,seen=true,far=0;const c0={x:camT.x,z:camT.z};
  while(n<Math.round(s*30)&&!(f&&f())){update(1/30);followTick(1/30);updateCamera();n++;
    const m=players.filter(p=>p.team==='A'&&alive(p));if(m.length){const g=midOf(m);if(!inView(g))seen=false;far=Math.max(far,hyp(g.x-camT.x,g.y-camT.z));}}
  hud();return{t:+(n/30).toFixed(1),seen,far:Math.round(far),cam:[Math.round(camT.x),Math.round(camT.z)],moved:Math.round(hyp(camT.x-c0.x,camT.z-c0.z)),follow:camFollow?camFollow.men.map(p=>p.id):null};},[secs,cond||null]);
const tapW=async(x,y)=>{const p=await ev(([x,y])=>{updateCamera();const[sx,sy]=toS(x,y);const r=ov.getBoundingClientRect();return[r.left+sx,r.top+sy];},[x,y]);await page.mouse.click(p[0],p[1]);await page.waitForTimeout(60);return p;};
const shot=async n=>{if(!OUT)return;await ev(()=>{updateCamera();render();drawOverlay();hud();});await page.waitForTimeout(400);await ev(()=>{render();drawOverlay();});await page.screenshot({path:`${OUT}/${n}.png`});};
await ev(()=>startLevel3());await page.waitForTimeout(200);
let r=await ev(()=>{let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);camPan=null;const nt=$('#notice');if(nt)nt.hidden=true;hud();return{landing:!!landing,n};});
ok(!r.landing,'ashore in Depot 9',r);
// a free spot some way off, on a real path from where Alpha stands
const spot=(dist,dirs)=>ev(([dist,dirs])=>{const m=midOf(players.filter(p=>p.team==='A'&&alive(p)));for(const a of dirs)for(const k of[1,.9,.8,1.1]){const x=m.x+Math.cos(a)*dist*k,y=m.y+Math.sin(a)*dist*k;if(isFree(x,y,10)&&findPath(m.x,m.y,x,y))return{x,y,from:m};}return null;},[dist,dirs]);
const view=(x,y,z)=>ev(([x,y,z])=>{camT={x,z:y};zoom=z;yaw=0;tilt=0;clampCam();updateCamera();},[x,y,z]);
const selA=async()=>{await page.click('.tab[data-team="A"]');await page.waitForTimeout(60);const n=await ev(()=>sel.length);if(n!==2){await page.click('.tab[data-team="A"]');await page.waitForTimeout(60);}};

/* ---------- A ---------- */
let d=await spot(230,[0,-.3,.3,-.6,.6]);ok(!!d,'a place to send them, 23 m east',d);
await view(d.from.x,d.from.y,2.4);await selA();
await tapW(d.x,d.y);r=await ev(()=>({pv:!!preview,follow:!!camFollow}));ok(r.pv&&!r.follow,'the first tap shows where they will stand, no follow yet',r);
await tapW(d.x,d.y);r=await ev(()=>({sel:sel.map(u=>u.id),paths:players.filter(p=>p.team==='A').map(p=>p.path.length),follow:camFollow&&camFollow.men.map(p=>p.id)}));
ok(r.follow&&r.follow.join()==='A1,A2','the second tap sends them and the camera goes with both',r);
await shot('a0');
r=await run(4);ok(r.follow&&r.seen&&r.moved>40,'4 s on: still following, the view has moved with them, they never left the screen',r);await shot('a1');
r=await run(30,'!camFollow');const end=await ev(()=>{const g=midOf(players.filter(p=>p.team==='A'&&alive(p)));const[ax,az]=toW(0,ch/2),[bx,bz]=toW(cw,ch/2);return{still:players.filter(p=>p.team==='A').every(p=>!p.path.length),d:Math.round(hyp(g.x-camT.x,g.y-camT.z)),vw:Math.round(hyp(bx-ax,bz-az)),view:inView(g)};});
ok(!r.follow&&r.seen&&end.still&&end.view&&end.d<end.vw*.35,'they arrive on screen, near the middle of the view, and the follow ends',{r,end});await shot('a2');

/* ---------- B ---------- */
d=await spot(230,[Math.PI,Math.PI-.3,Math.PI+.3,Math.PI-.6,Math.PI+.6]);ok(!!d,'a place to send them back to',d&&[Math.round(d.x),Math.round(d.y)]);
await view(d.from.x,d.from.y,2.4);await selA();await tapW(d.x,d.y);await tapW(d.x,d.y);r=await run(1);ok(r.follow&&r.follow.length===2,'sent again: following',r);
const c0=await ev(()=>[camT.x,camT.z]);
await page.mouse.move(450,300);await page.mouse.down();for(let i=1;i<=6;i++){await page.mouse.move(450+i*14,300+i*4);await page.waitForTimeout(20);}await page.mouse.up();await page.waitForTimeout(60);
r=await ev(c0=>({follow:!!camFollow,moved:Math.round(hyp(camT.x-c0[0],camT.z-c0[1])),sel:sel.length}),c0);ok(!r.follow&&r.moved>8,'a drag of the map takes the camera back',r);
await ev(()=>{inertia.vx=inertia.vy=0;});const c1=await ev(()=>[camT.x,camT.z]);r=await run(3);
ok(!r.follow&&r.moved===0,'and it stays where the player left it while they run on',r);
await run(30,'players.filter(p=>p.team==="A").every(p=>!p.path.length)');

/* ---------- C ---------- */
r=await ev(()=>{const g=midOf(players.filter(p=>p.team==='A'&&alive(p)));camT={x:g.x+420,z:g.y-520};zoom=3;clampCam();updateCamera();let s=null;for(const[ox,oy]of[[0,0],[30,0],[0,30],[-30,0],[0,-30],[40,40],[-40,-40]]){const x=camT.x+ox,y=camT.z+oy;if(isFree(x,y,10)&&findPath(g.x,g.y,x,y)){s={x,y};break;}}return{seen:inView(g),s};});
ok(!r.seen&&r.s,'the view somewhere else, the squad off screen',r);
await selA();await tapW(r.s.x,r.s.y);await tapW(r.s.x,r.s.y);r=await ev(()=>({paths:players.filter(p=>p.team==='A').map(p=>p.path.length),follow:!!camFollow}));
ok(r.paths.every(n=>n>0)&&!r.follow,'sent from there: they go, the view stays',r);
r=await run(2);ok(r.moved===0,'nothing moves the view',r);
await ev(()=>{for(const p of players)p.path=[];});

/* ---------- D ---------- */
r=await ev(()=>{const m=players.filter(p=>p.team==='A'&&alive(p)),g=midOf(m);camT={x:g.x,z:g.y};zoom=2.4;clampCam();updateCamera();let s=null;for(let a=0;a<6.3&&!s;a+=.5){const x=g.x+Math.cos(a)*45,y=g.y+Math.sin(a)*45;if(isFree(x,y,10)&&findPath(g.x,g.y,x,y))s={x,y};}return s;});
ok(!!r,'a spot 4.5 m off',r);await selA();await tapW(r.x,r.y);await tapW(r.x,r.y);
r=await run(6);ok(r.moved===0&&r.seen,'a short move in the middle of the screen: the view stays put',r);

/* ---------- E ---------- */
await ev(()=>{for(const p of players)p.path=[];});
d=await spot(230,[0,-.3,.3,-.6,.6,Math.PI,Math.PI-.3,Math.PI+.3]);await view(d.from.x,d.from.y,2.4);
await selA();const h=await page.evaluateHandle(()=>cardOf('A1'));await h.asElement().click();await page.waitForTimeout(60);
r=await ev(()=>sel.map(u=>u.id));ok(r.join()==='A1','Reyes alone, from his card',r);
await tapW(d.x,d.y);r=await ev(()=>({follow:camFollow&&camFollow.men.map(p=>p.id),path:players[0].path.length}));
if(!r.follow){await tapW(d.x,d.y);r=await ev(()=>({follow:camFollow&&camFollow.men.map(p=>p.id),path:players[0].path.length}));}   // (within 6 s of a fire order one man needs two taps too)
ok(r.follow&&r.follow.join()==='A1','one man sent: followed',r);
r=await run(2);ok(r.follow&&r.moved>10,'the view goes with him',r);
await ev(()=>{camPan={from:{x:camT.x,z:camT.z,zoom},to:{x:camT.x+50,z:camT.z,zoom},t:0,dur:1};});r=await run(.2);ok(!r.follow,"the game's own camera move ends it",r);
await ev(()=>{camPan=null;for(const p of players)p.path=[];});
d=await spot(230,[0,-.3,.3,-.6,.6,Math.PI,Math.PI-.3,Math.PI+.3]);await view(d.from.x,d.from.y,2.4);await selA();await tapW(d.x,d.y);await tapW(d.x,d.y);
r=await ev(()=>!!camFollow);ok(r,'following again');await ev(()=>{$('#fitBtn').hidden=false;});await page.click('#fitBtn');await page.waitForTimeout(60);
r=await ev(()=>({follow:!!camFollow,zoom}));ok(!r.follow&&r.zoom===1,'Fit map ends it',r);
ok(errors.length===0,'no errors',errors.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');
}finally{await b.close();srv.close();}
})();
