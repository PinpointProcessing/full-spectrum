// the soldiers close up in the poses the game puts them in: node poses.js ROOT OUT.png [PORT]
// (figure.js eases a pose by the game's own clock, so every step of the game is followed by syncUnits: a pose only moves while it's drawn)
const {chromium}=require('playwright');
const {serve,open}=require(process.env.HARNESS||require('path').resolve(__dirname,'../tests/harness.js'));
const ROOT=process.argv[2],OUT=process.argv[3],PORT=+process.argv[4]||9775,Z=+process.env.Z||13;
(async()=>{const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=${process.env.GFX||2}`,{w:1500,h:820,dpr:1});const ev=(f,a)=>page.evaluate(f,a);
await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);startLevel1(true);});await page.waitForTimeout(300);
await ev(()=>{if(typeof tutStop==='function')tutStop();tut.on=false;heli=null;for(const p of players)p.inHeli=false;for(let i=0;i<10;i++)update(1/30);
  for(const e of enemies){e.dead=false;}
  const e=enemies.find(alive);if(e){e.seen=true;e.vis=true;e.stunT=0;window.__e=e;}
  window.__home=()=>{const P=players;P.forEach((p,i)=>{p.x=180+i*26;p.y=790;p.path=[];p.ang=-Math.PI/2+.5;p.gaitForce=null;p.crawl=false;p.dead=false;p.downed=false;p.hp=100;p.inBoat=false;p.carry=null;p.carriedBy=null;p.revive=0;p.bleed=0;});
    if(window.__e){const e=__e;e.x=180+4*26;e.y=790;e.ang=-Math.PI/2+.5;e.path=[];e.surr=false;e.dead=false;e.hp=100;}};
  window.__step=(n,f)=>{for(let i=0;i<n;i++){if(window.__e){__e.cool=9;__e.aware=0;__e.alerted=false;__e.seen=true;__e.vis=true;}if(f)f();update(1/30);syncUnits(simT);}};
  __home();sel=[];cardGroup=[];hud();});
const frame=async(n,setup,cam)=>{await ev(setup);await ev(([z,c])=>{camT={x:c?c[0]:240,z:c?c[1]:788};zoom=z;yaw=c&&c[2]||0;tilt=0;updateCamera();const t=performance.now()/1000;if(window.__e&&__e.m)__e.m.g.visible=true;render(1/30,t);drawOverlay(t);},[Z,cam]);await page.waitForTimeout(500);
  await ev(()=>{const t=performance.now()/1000;if(window.__e&&__e.m)__e.m.g.visible=true;render(1/30,t);drawOverlay(t);});await page.waitForTimeout(150);await page.screenshot({path:OUT.replace('.png',`-${n}.png`)});console.log('shot',n);};
await frame('stand',()=>{__home();__step(40);});
await frame('aim',()=>{__home();__step(30,()=>{for(const p of players)p.aimT=simT;});});
await frame('move',()=>{__home();const P=players;P[0].gaitForce='run';P[1].gaitForce='sneak';P[2].gaitForce='run';for(const p of P.slice(0,3)){const q=findPath(p.x,p.y,p.x+10,p.y-160);if(q)p.path=q;}__step(19);},[240,775]);
await frame('lie',()=>{__home();const P=players;P[1].downed=true;P[1].hp=0;P[2].dead=true;P[2].hp=0;P[3].inBoat=true;if(window.__e)__e.surr=true;__step(50,()=>{players[0].crawl=true;});});
await frame('act',()=>{__home();const P=players;if(window.__e){__e.dead=true;__e.hp=0;}P[0].carry=P[1];P[1].downed=true;P[1].hp=0;P[1].carriedBy=P[0];P[1].x=P[0].x;P[1].y=P[0].y;
  __step(50,()=>{players[2].throwT=simT-.3;players[3].aimT=simT;});});
await frame('back',()=>{__home();__step(40);},[240,788,Math.PI]);
if(errors.length)console.log('errors',errors.slice(0,6));
}finally{await b.close();srv.close();}})();
