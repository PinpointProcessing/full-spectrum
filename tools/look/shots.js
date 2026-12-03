// pictures of the things Bryan named, at phone size: node shots.js ROOT OUT [PORT] [only,comma] [dpr]
const {chromium}=require('playwright');const fs=require('fs');
const {serve,open}=require(process.env.HARNESS||require('path').resolve(__dirname,'../tests/harness.js'));
const ROOT=process.argv[2],OUT=process.argv[3],PORT=+process.argv[4]||9770,ONLY=(process.argv[5]||'').split(',').filter(Boolean),DPR=+process.argv[6]||1;fs.mkdirSync(OUT,{recursive:true});
const want=n=>!ONLY.length||ONLY.some(o=>n.startsWith(o)||o.startsWith(n+"-"));
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const boot=async(w=390,h=760,led)=>{const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=${process.env.GFX||1}`,{w,h,dpr:DPR});
  if(led){await page.evaluate(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l));location.reload();},led);await page.waitForTimeout(1500);}
  await page.evaluate(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});return{page,errors,ev:(f,a)=>page.evaluate(f,a)};};
const snap=async(P,n,clean)=>{await P.ev(c=>{if(c){for(const id of['tut','tutPin','banner','notice'])if($('#'+id))$('#'+id).hidden=true;}updateCamera();const t=performance.now()/1000;render(1/30,t);drawOverlay(t);hud();},clean);
  await P.page.waitForTimeout(500);await P.ev(()=>{const t=performance.now()/1000;render(1/30,t);drawOverlay(t);});await P.page.waitForTimeout(150);await P.page.screenshot({path:`${OUT}/${n}.png`});console.log('shot',n);};
try{
if(want('l1')){const P=await boot();await P.ev(()=>startLevel1());await P.page.waitForTimeout(300);
  const step=async s=>P.ev(s=>{for(let i=0;i<Math.round(s*30);i++)update(1/30);},s);
  await step(3.5);if(want('l1-heli-in'))await snap(P,'l1-heli-in',1);
  await step(2.6);if(want('l1-heli-hover'))await snap(P,'l1-heli-hover',1);
  await step(1.6);if(want('l1-heli-out'))await snap(P,'l1-heli-out',1);
  await P.ev(()=>{let n=0;while((heli||players.some(p=>p.path.length))&&n<900){update(1/30);n++;}if(typeof tutStop==='function')tutStop();tut.on=false;sel=[];cardGroup=[];hud();});
  const look=async(x,y,z,yw=0,tl=0)=>P.ev(([x,y,z,yw,tl])=>{camT={x,z:y};zoom=z;yaw=yw;tilt=tl;clampCam();updateCamera();},[x,y,z,yw,tl]);
  const mid=await P.ev(()=>{const g=midOf(players);return[g.x,g.y];});
  if(want('l1-beach')){await look(mid[0],mid[1],3.2);await snap(P,'l1-beach',1);}
  if(want('l1-close')){await look(mid[0],mid[1],6);await snap(P,'l1-close',1);}
  if(want('l1-water')){await look(mid[0]+60,mid[1]+70,2.2,.5,.25);await snap(P,'l1-water',1);}
  if(want('l1-run')){await P.ev(()=>{const A=players.filter(p=>p.team==='A');for(const p of players){const q=findPath(p.x,p.y,p.x+150,p.y-40);if(q)p.path=q;p.gaitForce='run';}for(let i=0;i<24;i++)update(1/30);});const m2=await P.ev(()=>{const g=midOf(players);return[g.x,g.y];});await look(m2[0],m2[1],5);await snap(P,'l1-run',1);}
  if(want('l1-yard')){await P.ev(()=>{for(const p of players)p.path=[];});const e=await P.ev(()=>{const g=midOf(L1.yard.filter(alive));for(const u of L1.yard){u.seen=true;u.vis=true;}return[g.x,g.y];});await look(e[0],e[1]+20,4.2);await P.ev(()=>{for(let i=0;i<3;i++)update(1/30);for(const u of L1.yard){u.seen=true;u.vis=true;if(u.m)u.m.g.visible=true;}});await snap(P,'l1-yard',1);}
  if(P.errors.length)console.log('errors l1',P.errors.slice(0,6));await P.page.context().close();}
if(want('l2')){const P=await boot(390,760,{comms:true});await P.ev(()=>startLevel2());await P.page.waitForTimeout(300);
  await P.ev(()=>{for(let i=0;i<60;i++)update(1/30);});if(want('l2-in'))await snap(P,'l2-in',1);
  await P.ev(()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}for(let i=0;i<120;i++)update(1/30);sel=[];cardGroup=[];hud();});
  const m=await P.ev(()=>{const g=midOf(players);return[g.x,g.y];});await P.ev(([x,y])=>{camT={x:x-30,z:y+40};zoom=2.6;yaw=0;tilt=0;clampCam();updateCamera();},m);if(want('l2-cove'))await snap(P,'l2-cove',1);
  if(P.errors.length)console.log('errors l2',P.errors.slice(0,6));await P.page.context().close();}
if(want('l3')){const P=await boot(390,760,{comms:true,power:true});await P.ev(()=>startLevel3());await P.page.waitForTimeout(300);
  await P.ev(()=>{let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);camPan=null;sel=[];cardGroup=[];hud();});
  await P.ev(()=>{camT={x:476,z:120};zoom=2.4;yaw=.35;tilt=.2;clampCam();updateCamera();});if(want('l3-canal'))await snap(P,'l3-canal',1);
  const m=await P.ev(()=>{const g=midOf(players);return[g.x,g.y];});await P.ev(([x,y])=>{camT={x:x+10,z:y+30};zoom=2.6;yaw=0;tilt=0;clampCam();updateCamera();},m);if(want('l3-dock'))await snap(P,'l3-dock',1);
  if(P.errors.length)console.log('errors l3',P.errors.slice(0,6));await P.page.context().close();}
}finally{await b.close();srv.close();}
})();
