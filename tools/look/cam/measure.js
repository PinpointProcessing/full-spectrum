// The camera drafts' numbers: per scene and view the frame's cost, the camera's place, what ground can be tapped and how exactly.
//   node measure.js ROOT OUT.json [PORT] [scenes,comma] [views,comma]
// Per view: draw calls and triangles of one whole frame (renderer.info, autoReset off, tier 1); where the camera is from the men;
// where the horizon sits; ground spots 5, 15 and 30 m ahead and 5 m to each side: on screen? under the HUD? where does a tap on that
// screen point land (tapTarget) and how far off; how much ground one finger (44 px) covers there; how much of the walkable ground
// ahead can't be tapped (off screen, under the HUD, or hidden behind something); how big each hostile in sight is and whether a tap
// on him finds him.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.resolve(process.argv[2]),OUT=process.argv[3],PORT=+process.argv[4]||9864;
const ONLY=(process.argv[5]||'').split(',').filter(Boolean),VIEWS=(process.argv[6]||'squad,mid,ots,today').split(',').filter(Boolean);
const {serve,open}=require(path.join(ROOT,'tools/tests/harness.js'));const {SCENES,PAGE_HELPERS}=require('./scenes.js');
const res={};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
for(const[name,S]of Object.entries(SCENES)){if(ONLY.length&&!ONLY.some(o=>name.startsWith(o)))continue;
  const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1`,{w:+process.env.W||390,h:+process.env.H||844,dpr:1});page.setDefaultTimeout(400000);
  if(S.led){await page.evaluate(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l));location.reload();},S.led);await page.waitForTimeout(1800);}
  await page.evaluate(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});
  await page.evaluate(PAGE_HELPERS);await page.evaluate(S.start);await page.waitForTimeout(300);await page.evaluate(S.landed);
  await page.evaluate(S.setup);await page.evaluate(()=>{hud();});await page.waitForTimeout(150);
  res[name]={};
  for(const v of VIEWS){
    const r=await page.evaluate(([v,today,keep])=>{
      const vis=keep?enemies.filter(e=>e.vis):null;__quiet(1);CAMV.seq=false;camShowT=0;
      camvTick(0);camvSet(null);camvSet(v==='today'?null:v);
      if(v==='today'){const g=midOf(players.filter(p=>sel.includes(p)));zoom=today[2];yaw=today[3];tilt=today[4];camT={x:(today[0]==='mid'?g.x:today[0])+(today[5]||0),z:(today[1]==='mid'?g.y:today[1])+(today[6]||0)};clampCam();}
      else{CAMV.h=null;camvTick(0);}
      updateCamera();seeT=0;seeThrough(1);seeThrough(1);
      const I=renderer.info;I.autoReset=false;render(1/30,performance.now()/1000);I.reset();render(1/30,performance.now()/1000+.03);
      const out={calls:I.render.calls,tris:I.render.triangles};I.autoReset=true;hud();if(vis)for(const e of vis)e.vis=true;
      // the camera from the men
      const A=sel.filter(alive),m=midOf(A),c=camera.position,d=new THREE.Vector3();camera.getWorldDirection(d);
      if(v!=='today')window.__head=CAMV.a;const a=window.__head!=null?window.__head:A[0].ang,fx=Math.cos(a),fy=Math.sin(a),rx=-fy,ry=fx;
      const vf=2*Math.atan(1/camera.projectionMatrix.elements[5]),asp=cw/ch;   // (the lens as drawn: camera.fov stays the game's own in a draft view)
      Object.assign(out,{height_m:+(c.y/10).toFixed(1),back_m:+(hyp(c.x-m.x,c.z-m.y)/10).toFixed(1),pitch_deg:+(Math.asin(-d.y)*180/Math.PI).toFixed(1),fovV:+(vf*180/Math.PI).toFixed(0),fovH:+(2*Math.atan(Math.tan(vf/2)*asp)*180/Math.PI).toFixed(0),far:camera.far,
        fog:scene.fog?{k:scene.fog.density,half_m:+(Math.sqrt(Math.LN2)/scene.fog.density/10).toFixed(0),tenth_m:+(Math.sqrt(-Math.log(.9))/scene.fog.density/10).toFixed(0)}:null});
      const R=ov.getBoundingClientRect(),cards=parseFloat(getComputedStyle(stage).getPropertyValue('--cards-h'))||0;out.stage=[cw,ch,Math.round(cards)];
      const free=(sx,sy)=>{if(!(sx>=0&&sx<=cw&&sy>=0&&sy<=ch))return'off';const el=document.elementFromPoint(R.left+sx,R.top+sy);return el&&(el===ov||el.tagName==='CANVAS'||el.id==='stage')?'ok':'hud:'+(el?(el.id||el.className||el.tagName):'?');};
      // the horizon: where a level ray along the view sits on the screen (null: above the picture)
      {const f=new THREE.Vector3(d.x,0,d.z).normalize().multiplyScalar(camera.far*.6).add(c).project(camera);const y=(1-f.y)/2*ch;out.horizonY=f.z<1&&y>0?Math.round(y):null;out.skyShare=out.horizonY!=null?+(out.horizonY/(ch-cards)).toFixed(2):0;}
      // the men on the screen
      out.men=A.map(p=>{const f=toS(p.x,p.y,0),h=toS(p.x,p.y,18);return{id:p.id,at:[Math.round(f[0]),Math.round(f[1])],px:Math.round(hyp(f[0]-h[0],f[1]-h[1])),free:free(f[0],(f[1]+h[1])/2)};});
      // ground spots ahead and to the sides
      out.spots=[];
      for(const[dd,ss]of[[5,0],[15,0],[30,0],[15,-5],[15,5],[30,-10],[30,10],[5,-5],[5,5]]){
        const x=m.x+fx*dd*10+rx*ss*10,y=m.y+fy*dd*10+ry*ss*10;toSBack=false;const[sx,sy]=toS(x,y),back=toSBack,fr=back?'behind':free(sx,sy);
        const o={ahead:dd,side:ss,scr:back?null:[Math.round(sx),Math.round(sy)],free:fr,walk:isFree(x,y,8)};
        if(!back&&fr!=='off'){const t=tapTarget(sx,sy);o.err_m=+(hyp(t.x-x,t.y-y)/10).toFixed(2);o.hit=t.obj?t.obj.kind:null;
          const w=(ax,ay,bx,by)=>{const p=toW(ax,ay),q=toW(bx,by);const dy1=by<=out.horizonY||ay<=out.horizonY;return dy1&&out.horizonY!=null?null:+(hyp(p[0]-q[0],p[1]-q[1])/10).toFixed(2);};
          o.finger_w_m=w(sx-22,sy,sx+22,sy);o.finger_d_m=w(sx,sy-22,sx,sy+22);o.px10up_m=w(sx,sy,sx,sy-10);}
        out.spots.push(o);}
      // the walkable ground ahead (2 to 30 m on, 12 m either side): how much of it can be tapped
      {let n=0,off=0,hud_=0,hid=0,ok=0;const tall=o=>{const h=objHeight(o);return h>=4&&o.kind!=='fence'&&o.kind!=='gate'?h:0;};
        for(let dd=2;dd<=30;dd+=2)for(let ss=-12;ss<=12;ss+=2){const x=m.x+fx*dd*10+rx*ss*10,y=m.y+fy*dd*10+ry*ss*10;if(!isFree(x,y,8))continue;n++;
          toSBack=false;const[sx,sy]=toS(x,y);const fr=toSBack?'off':free(sx,sy);if(fr==='off'){off++;continue;}if(fr!=='ok'){hud_++;continue;}
          if(objs.some(o=>{const h=tall(o);return h&&segHitsBox(c.x,c.y,c.z,x,.5,y,o.x,0,o.y,o.x+o.w,h,o.y+o.h);})){hid++;continue;}ok++;}
        out.ground={points:n,tappable:n?Math.round(ok/n*100):null,offScreen:n?Math.round(off/n*100):null,underHud:n?Math.round(hud_/n*100):null,hidden:n?Math.round(hid/n*100):null};}
      // hostiles in sight
      out.hostiles=enemies.filter(e=>!e.dead&&e.vis).map(e=>{toSBack=false;const f=toS(e.x,e.y,0),h=toS(e.x,e.y,18),ch_=toS(e.x+(e.lx||0),e.y+(e.ly||0),8),back=toSBack;
        return{id:e.id,dist_m:+(hyp(e.x-m.x,e.y-m.y)/10).toFixed(0),px:back?null:Math.round(hyp(f[0]-h[0],f[1]-h[1])),free:back?'behind':free(ch_[0],ch_[1]),pick:back?null:enemyAtScreen(ch_[0],ch_[1])===e};}).sort((p,q)=>p.dist_m-q.dist_m).slice(0,6);
      {const near=enemies.filter(e=>!e.dead&&hyp(e.x-m.x,e.y-m.y)<450);let on=0;for(const e of near){toSBack=false;const q=toS(e.x,e.y,10);if(!toSBack&&free(q[0],q[1])==='ok')on++;}out.fight={near:near.length,onScreen:on};
       const P=players.filter(p=>!p.dead);let pon=0;for(const p of P){toSBack=false;const q=toS(p.x,p.y,10);if(!toSBack&&free(q[0],q[1])==='ok')pon++;}out.ours={all:P.length,onScreen:pon};}
      return out;},[v,S.today,S.keepVis||0]);
    res[name][v]=r;
    console.log(name,v,JSON.stringify({calls:r.calls,tris:r.tris,h:r.height_m,back:r.back_m,pitch:r.pitch_deg,fov:[r.fovV,r.fovH],horizonY:r.horizonY,ground:r.ground,fight:r.fight,ours:r.ours,men:r.men.map(m=>m.px+'px '+m.free)}));
  }
  if(errors.length)console.log('errors',name,errors.slice(0,5));
  await page.context().close();
}
}finally{await b.close();srv.close();fs.writeFileSync(OUT,JSON.stringify(res,null,1));}
})();
