// The camera drafts' pictures: every scene from today's camera (Map) and from each draft view, at phone size with the HUD on.
//   node shots.js ROOT OUT [PORT] [scenes,comma] [views,comma] [dpr]
// views: today, squad, mid, ots. P='{"squad":{"pitch":20}}' overrides a view's numbers; PRE='js' runs in the page before the
// pictures of a scene (after its setup); TAG= a suffix on the file names; W= and H= another page size.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.resolve(process.argv[2]),OUT=process.argv[3],PORT=+process.argv[4]||9861;
const ONLY=(process.argv[5]||'').split(',').filter(Boolean),VIEWS=(process.argv[6]||'today,squad,mid,ots').split(',').filter(Boolean),DPR=+process.argv[7]||2;
const {serve,open}=require(path.join(ROOT,'tools/tests/harness.js'));const {SCENES,PAGE_HELPERS}=require('./scenes.js');
fs.mkdirSync(OUT,{recursive:true});const TAG=process.env.TAG||'';
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
for(const[name,S]of Object.entries(SCENES)){if(ONLY.length&&!ONLY.some(o=>name.startsWith(o)))continue;
  const t0=Date.now();
  const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=${process.env.GFX||1}`,{w:+process.env.W||390,h:+process.env.H||844,dpr:DPR});
  page.setDefaultTimeout(240000);
  if(S.led){await page.evaluate(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l));location.reload();},S.led);await page.waitForTimeout(1800);}
  await page.evaluate(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});
  await page.evaluate(PAGE_HELPERS);
  await page.evaluate(S.start);await page.waitForTimeout(300);await page.evaluate(S.landed);
  const info=await page.evaluate(S.setup);if(info)console.log(name,'setup',JSON.stringify(info));
  if(process.env.P)await page.evaluate(o=>{for(const k in o)Object.assign(CAMV_P[k],o[k]);},JSON.parse(process.env.P));
  if(process.env.PRE)await page.evaluate(s=>(0,eval)(s),process.env.PRE);
  await page.evaluate(()=>{hud();});await page.waitForTimeout(150);   // (the cards' height known before the first view is framed)
  for(const v of VIEWS){
    const r=await page.evaluate(([v,today,keep])=>{
      const vis=keep?enemies.filter(e=>e.vis):null;
      camPan=null;CAMV.seq=false;camShowT=0;   // (Depot 9's opening look at the building pans back on a real-time timer; with the frame loop stopped it would never end)
      camvTick(0);camvSet(null);camvSet(v==='today'?null:v);CAMV.h=null;
      if(v==='today'){const g=midOf(players.filter(p=>sel.includes(p)));zoom=today[2];yaw=today[3];tilt=today[4];camT={x:(today[0]==='mid'?g.x:today[0])+(today[5]||0),z:(today[1]==='mid'?g.y:today[1])+(today[6]||0)};clampCam();}
      else{CAMV.h=null;camvTick(0);}
      updateCamera();seeT=0;seeThrough(1);seeThrough(1);
      const t=performance.now()/1000;render(1/30,t);hud();camvTick(0);if(vis)for(const e of vis)e.vis=true;
      const c=camera.position;return{pos:[c.x,c.y,c.z].map(Math.round),on:camvOn(),why:CAMV.mode?camvWhy():null,btn:CAMV.btn?CAMV.btn.textContent:null,stat:CAMV.stat,off:+CAMV.off.toFixed(2),arm:+CAMV.arm.toFixed(2)};},[v,S.today,S.keepVis||0]);
    await page.waitForTimeout(500);
    await page.evaluate(()=>{if(camPan){camPan=null;CAMV.seq=false;if(camvOn()){CAMV.h=null;camvTick(0);}updateCamera();}seeT=0;seeThrough(1);const t=performance.now()/1000;render(1/30,t);});await page.waitForTimeout(250);
    await page.screenshot({path:`${OUT}/${name}-${v}${TAG}.png`});console.log('shot',name,v,JSON.stringify(r));
  }
  if(errors.length)console.log('errors',name,errors.slice(0,5));
  await page.context().close();console.log(name,'done in',Math.round((Date.now()-t0)/1000),'s');
}
}finally{await b.close();srv.close();}
})();
