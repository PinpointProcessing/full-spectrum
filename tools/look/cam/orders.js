// Orders given by real taps from each view: the two-tap group move (its ghosts photographed), the second tap on its marker, and a
// tap on a hostile (a silent volley while they're unaware, focus fire in a fight).
//   node orders.js ROOT OUT [PORT] [scenes,comma] [views,comma]
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.resolve(process.argv[2]),OUT=process.argv[3],PORT=+process.argv[4]||9865;
const ONLY=(process.argv[5]||'l1-gate,l1-fight').split(',').filter(Boolean),VIEWS=(process.argv[6]||'today,squad,mid,ots').split(',').filter(Boolean);
const {serve,open}=require(path.join(ROOT,'tools/tests/harness.js'));const {SCENES,PAGE_HELPERS}=require('./scenes.js');
fs.mkdirSync(OUT,{recursive:true});const res={};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
for(const name of ONLY){const S=SCENES[name];res[name]={};
 for(const v of VIEWS){
  const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1&cam=map`,{w:390,h:844,dpr:2});page.setDefaultTimeout(400000);
  if(S.led){await page.evaluate(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l));location.reload();},S.led);await page.waitForTimeout(1800);}
  await page.evaluate(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});
  await page.evaluate(PAGE_HELPERS);await page.evaluate(S.start);await page.waitForTimeout(300);await page.evaluate(S.landed);
  await page.evaluate(S.setup);await page.evaluate(()=>{hud();});await page.waitForTimeout(150);
  const draw=()=>page.evaluate(()=>{seeT=0;seeThrough(1);render(1/30,performance.now()/1000);hud();});
  // the view on, the men standing (a move under way would turn the view as the test goes)
  const r1=await page.evaluate(([v,today])=>{
    __quiet(1);
    camvSet(v==='today'?null:v);
    if(v==='today'){const g=midOf(sel);zoom=today[2];yaw=today[3];tilt=today[4];camT={x:(today[0]==='mid'?g.x:today[0])+(today[5]||0),z:(today[1]==='mid'?g.y:today[1])+(today[6]||0)};clampCam();}
    else{CAMV.h=null;camvTick(0);}
    for(const p of sel)p.path=[];   // (stood still after the view is set: it keeps the heading it had on the move)
    updateCamera();seeT=0;seeThrough(1);seeThrough(1);render(1/30,performance.now()/1000);hud();
    const out={};const A=sel.slice(),m=midOf(A),c=camera.position;
    const R=ov.getBoundingClientRect();const free=(sx,sy)=>{if(!(sx>=4&&sx<=cw-4&&sy>=4&&sy<=ch-4))return false;const el=document.elementFromPoint(R.left+sx,R.top+sy);return !!el&&(el===ov||el.tagName==='CANVAS'||el.id==='stage');};
    // a clear spot to send them: walkable, on screen, 7 to 14 m from them, nothing between it and the camera, not under one of ours or theirs
    let spot=null,bs=1e9;
    for(let x=m.x-160;x<=m.x+160;x+=10)for(let y=m.y-160;y<=m.y+160;y+=10){const d=hyp(x-m.x,y-m.y);if(d<70||d>140||!isFree(x,y,10))continue;const[sx,sy]=toS(x,y);if(!free(sx,sy))continue;
      if(unitAtScreen(sx,sy,false)||enemyAtScreen(sx,sy))continue;const t=tapTarget(sx,sy);if(t.obj||hyp(t.x-x,t.y-y)>2)continue;
      const sc=Math.abs(d-100)+Math.abs(sx-cw/2)*.2;if(sc<bs){bs=sc;spot={x,y,sx,sy};}}
    out.spot=spot;if(!spot)return out;
    fireOrderAt=0;preview=null;mode=null;tap(spot.sx,spot.sy);
    out.preview=preview?{err_m:+(hyp(preview.x-spot.x,preview.y-spot.y)/10).toFixed(2),ghosts:preview.as.map(a=>{const[gx,gy]=toS(a.x,a.y);return{id:a.u.id,from_tap_m:+(hyp(a.x-spot.x,a.y-spot.y)/10).toFixed(1),cov:!!a.cov,onScreen:free(gx,gy),scr:[Math.round(gx),Math.round(gy)]};})}:null;
    return out;},[v,S.today]);
  await draw();await page.waitForTimeout(400);await draw();await page.waitForTimeout(200);
  await page.screenshot({path:`${OUT}/${name}-ghost-${v}.png`});
  const r2=await page.evaluate(()=>{const out={};
    if(preview){const[px,py]=toS(preview.x,preview.y);fireOrderAt=0;tap(px,py);out.went=sel.filter(p=>p.path.length>0).length+'/'+sel.length;for(const p of sel)p.path=[];}
    // a tap on the nearest hostile in sight that's on the screen
    const R=ov.getBoundingClientRect();const free=(sx,sy)=>{if(!(sx>=4&&sx<=cw-4&&sy>=4&&sy<=ch-4))return false;const el=document.elementFromPoint(R.left+sx,R.top+sy);return !!el&&(el===ov||el.tagName==='CANVAS'||el.id==='stage');};
    const m=midOf(sel);const E=enemies.filter(e=>!e.dead&&e.vis).map(e=>{toSBack=false;const s=toS(e.x+(e.lx||0),e.y+(e.ly||0),8);return{e,s,ok:!toSBack&&free(s[0],s[1]),d:hyp(e.x-m.x,e.y-m.y)};}).sort((a,b)=>a.d-b.d);
    out.hostiles=E.map(q=>[q.e.id,Math.round(q.d/10)+'m',q.ok?'on screen':'off / under HUD']);
    const q=E.find(q=>q.ok);if(q){const was=contact;fireOrderAt=0;preview=null;tap(q.s[0],q.s[1]);
      out.fire={at:q.e.id,dist_m:Math.round(q.d/10),contactBefore:was,focus:sel.filter(u=>u.focus===q.e).length,silent:sel.filter(u=>u.silent&&u.silent.e===q.e).length,volley:typeof volleyPending==='function'&&volleyPending()?volley.targets.map(t=>t.id):null,moving:sel.filter(u=>u.path.length).length};}
    return out;});
  res[name][v]=Object.assign(r1,r2);console.log(name,v,JSON.stringify(res[name][v]));
  if(errors.length)console.log('errors',name,v,errors.slice(0,5));
  await page.context().close();
 }}
}finally{await b.close();srv.close();fs.writeFileSync(`${OUT}/orders.json`,JSON.stringify(res,null,1));}
})();
