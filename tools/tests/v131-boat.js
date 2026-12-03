// v131, Hollis Station's way out made plain (level2.js's l2ShowBoat; Bryan, after v130: "The exit boat on the second level was
// confusing, a new player wouldn't know what to do").
// node tools/tests/v131-boat.js [port] [OUT]
//  A  the power cut: 1.6 s on the way out opens, the view goes over to the boat (the marker on screen, BOAT · TAP TO BOARD), a card
//     says what to do, the game runs slow meanwhile; then the view comes back to the squad and the game's at full speed again;
//     the arrow at the screen's edge is the way out's, bright
//  B  a touch on the map while the view is at the boat keeps it there; a tap on BOAT sends everyone
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||'/tmp/claude-0/-home-user-full-spectrum/06534f05-c23e-508f-8c0c-c1774a77e081/scratchpad/harness.js';
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9752,OUT=process.argv[3],ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
const boot=async()=>{await ev(()=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true}));location.reload();});await page.waitForTimeout(1500);
  await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});
  await ev(()=>startLevel2());await page.waitForTimeout(200);
  return ev(()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}for(const e of enemies){e.dead=true;e.hp=0;}   // (nobody left to fight: this is about the way out)
    const sp=[[470,130],[486,130],[502,130],[518,130]];players.forEach((p,i)=>{p.x=sp[i][0];p.y=sp[i][1];p.path=[];});camT={x:490,z:130};zoom=2.4;clampCam();updateCamera();hud();return{land:!!l2.land,map:MAPID,n:players.length};});};
// a frame's worth of the game, by hand: the game's tick at its own speed, the camera's move
const run=(secs)=>ev(s=>{const n=Math.round(s*30);for(let i=0;i<n;i++){const k=timeScale();if(k>0)update(k/30);panTick(1/30);followTick(1/30);}updateCamera();hud();return{cam:[Math.round(camT.x),Math.round(camT.z)],pan:!!camPan,slow:timeScale()};},secs);
const shot=async n=>{if(!OUT)return;await ev(()=>{updateCamera();render(1/30,performance.now()/1000);drawOverlay(performance.now()/1000);hud();});await page.waitForTimeout(400);await ev(()=>{render(1/30,performance.now()/1000);drawOverlay(performance.now()/1000);});await page.screenshot({path:`${OUT}/${n}.png`});};

/* ---------- A ---------- */
let r=await boot();ok(!r.land&&r.map==='l2','in Hollis Station, by the panel',r);
const cam0=await ev(()=>[Math.round(camT.x),Math.round(camT.z)]);
r=await ev(()=>{powerDown(players[0]);const t=objTarget();return{down:l2.powerDown,ex:!!l2.exfil,tgt:t&&t.n,hot:t&&t.hot};});ok(r.down&&!r.ex&&r.tgt==='BOAT'&&r.hot,'the power cut: the arrow is the boat\'s, bright',r);
r=await ev(()=>{let n=0;while(!l2.exfil&&n<120){update(1/30);n++;}return{ex:!!l2.exfil,t:+(n/30).toFixed(1),pan:!!camPan,slow:timeScale(),card:!$('#notice').hidden&&$('#notice').textContent,ban:$('#banner').textContent};});
ok(r.ex&&r.pan&&r.slow===.25&&/Get to the boat/.test(r.card)&&/Tap BOAT/.test(r.card),'1.6 s on: the way out opens, the view sets off, the game slows, the card says what to do',r);
r=await run(1.5);const at=await ev(()=>{const G=gatherZone().find(g=>g.key==='boat'),P=G&&G.at;drawOverlay(performance.now()/1000);const h=G&&EXIT_HIT.get('boat');return{title:G&&G.title,tap:G&&G.tap,seen:P&&inView({x:P.x,y:P.y}),hit:h&&[Math.round(h.x0),Math.round(h.y0),Math.round(h.x1-h.x0)]};});
ok(!r.pan&&at.seen&&at.title==='BOAT'&&at.tap==='TAP TO BOARD'&&at.hit&&at.hit[2]>120,'the view is at the boat, its marker on screen: BOAT · TAP TO BOARD',{r,at});await shot('a-boat');
{const since=await ev(()=>performance.now()-(camShowT-4700));await page.waitForTimeout(Math.max(0,3700-since));}   // (the hold is real time: 3.5 s from the moment it set off)
r=await ev(()=>({pan:!!camPan,slow:timeScale()}));ok(r.pan&&r.slow===.25,'3.5 s on it starts back, still slow',r);
r=await run(1.3);ok(!r.pan&&Math.abs(r.cam[0]-cam0[0])<3&&Math.abs(r.cam[1]-cam0[1])<3,'back over the squad',{r,cam0});
{const since=await ev(()=>performance.now()-(camShowT-4700));await page.waitForTimeout(Math.max(0,4800-since));}r=await ev(()=>timeScale());ok(r===1,'and the game runs at full speed again',r);await shot('a-back');
r=await ev(()=>l2Hint());ok(/Tap BOAT there and everyone goes/.test(r),'the hint line says the same',r);

/* ---------- B ---------- */
r=await boot();await ev(()=>{powerDown(players[0]);let n=0;while(!l2.exfil&&n<120){update(1/30);n++;}});await run(1.5);
await page.mouse.move(200,420);await page.mouse.down();await page.waitForTimeout(40);await page.mouse.up();await page.waitForTimeout(60);   // (a touch on open water: nothing selected, nothing ordered)
const cam1=await ev(()=>[Math.round(camT.x),Math.round(camT.z)]);
await page.waitForTimeout(3700);r=await ev(()=>({pan:!!camPan,slow:timeScale(),cam:[Math.round(camT.x),Math.round(camT.z)]}));
ok(!r.pan&&r.slow===1&&r.cam[0]===cam1[0]&&r.cam[1]===cam1[1],'a touch while it shows the boat: the view stays there, the game back at full speed',{r,cam1});
const hit=await ev(()=>{drawOverlay(performance.now()/1000);const h=EXIT_HIT.get('boat'),q=ov.getBoundingClientRect();return h&&[q.left+(h.x0+h.x1)/2,q.top+(h.y0+h.y1)/2];});
await page.mouse.click(hit[0],hit[1]);await page.waitForTimeout(80);
r=await ev(()=>({paths:players.map(p=>p.path.length),ends:players.map(p=>{const e=p.path[p.path.length-1];return e?l2BoatIn(e):false;}),follow:!!camFollow}));
ok(r.paths.every(n=>n>0)&&r.ends.every(Boolean)&&!r.follow,'a tap on BOAT: all four set off for it (they\'re off screen: the view stays on the boat)',r);
r=await ev(()=>{let n=0;while(!l2.won&&n<30*90){update(1/30);n++;}return{won:!!l2.won,t:+(n/30).toFixed(1)};});ok(r.won,'they board and push off: the mission is done',r);
ok(errors.length===0,'no errors',errors.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');
}finally{await b.close();srv.close();}
})();
