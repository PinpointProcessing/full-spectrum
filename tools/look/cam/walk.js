// The draft views walked through each map: does the camera ever stand inside something, how often does it slide round or pull in,
// how big is the biggest jump in one step, how fast does it turn, are both men in the picture.
//   node walk.js ROOT [PORT] [levels,comma] [views,comma]
const {chromium}=require('playwright');const path=require('path');
const ROOT=path.resolve(process.argv[2]),PORT=+process.argv[3]||9863;
const LV=(process.argv[4]||'l1,l2,l3').split(','),VIEWS=(process.argv[5]||'squad,mid,ots').split(',');
const {serve,open}=require(path.join(ROOT,'tools/tests/harness.js'));const {PAGE_HELPERS}=require('./scenes.js');
const LEVELS={
  l1:{led:null,start:()=>startLevel1(),landed:()=>{let n=0;while((heli||players.some(p=>p.path.length))&&n<1500){update(1/30);n++;}},
      route:[[330,650],[330,545],[250,470],[330,335],[350,262],[450,420],[600,560],[330,650]]},
  l2:{led:{comms:true},start:()=>startLevel2(),landed:()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);},
      route:[[215,716],[280,660],[360,545],[335,420],[250,400],[450,380],[360,545],[240,690]]},
  l3:{led:{comms:true,power:true},start:()=>startLevel3(),landed:()=>{let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);},
      from:[[462,190],[490,198]],
      route:[[476,150],[485,-20],[485,-107],[300,-107],[150,-107],[300,-107],[485,-107],[485,-260],[200,-420],[140,-455],[300,-560],[500,-600],[590,-455]]},
};
(async()=>{const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{for(const lv of LV){const L=LEVELS[lv];
  const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:390,h:844,dpr:1});page.setDefaultTimeout(900000);
  if(L.led){await page.evaluate(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l));location.reload();},L.led);await page.waitForTimeout(1800);}
  await page.evaluate(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});
  await page.evaluate(PAGE_HELPERS);await page.evaluate(L.start);await page.waitForTimeout(300);await page.evaluate(L.landed);
  await page.evaluate(()=>{__quiet();for(const e of enemies.slice())if(!e.dead)silentKill(e,players[0]);hud();});
  for(const v of VIEWS){
    const r=await page.evaluate(([v,route,from])=>{
      __quiet();const A=[__P('A1'),__P('A2')];
      if(!window.__home)window.__home=A.map(p=>[p.x,p.y]);const h=from||window.__home;A.forEach((p,i)=>__place(p.id,h[i][0],h[i][1],-Math.PI/2));
      select(A);CAMV.seq=false;camShowT=0;camvTick(0);camvSet(null);camvSet(v);CAMV.h=null;CAMV.lookY=0;CAMV.lookP=0;CAMV.stat={inside:0,pulled:0,slid:0};camvTick(0);updateCamera();
      const dt=1/60;let steps=0,armHalf=0,armIn=0,swing=0,ins=0,maxJ=0,maxJat=null,big=0,maxTurn=0,on=0,hid=0,minArm=1,stuck=0,maxPull=0;
      let pc=null,pm=null,pa=null,parm=1,off=0;const cards=parseFloat(getComputedStyle(stage).getPropertyValue('--cards-h'))||0;
      const tall=o=>{const hh=camvTall(o);return hh||0;};
      for(const[wx,wy]of route){
        const n=__go(['A1','A2'],wx,wy);if(!n){stuck++;continue;}
        let k=0;while(k<60*30){update(dt);syncUnits(simT);if(camPan){panTick(dt);}camvTick(dt);updateCamera();k++;
          if(!camvOn()||!CAMV.pos){off++;pc=null;if(!A.some(p=>p.path.length)&&k>30&&!camPan)break;continue;}steps++;
          const c=CAMV.pos,m=midOf(A),a=CAMV.a;
          if(objs.some(o=>{const hh=tall(o);return hh>c.y&&rectDist(c.x,c.z,o)<.01;}))ins++;
          if(pc){const j=Math.hypot((c.x-pc.x)-(m.x-pm.x),(c.z-pc.z)-(m.y-pm.y));if(j>maxJ){maxJ=j;maxJat=[Math.round(m.x),Math.round(m.y),+(parm-CAMV.arm).toFixed(2)];}if(j>3)big++;
            const t=Math.abs(Math.atan2(Math.sin(a-pa),Math.cos(a-pa)));if(t>maxTurn)maxTurn=t;if(parm-CAMV.arm>maxPull)maxPull=parm-CAMV.arm;}
          pc={x:c.x,z:c.z};pm={x:m.x,y:m.y};pa=a;parm=CAMV.arm;if(CAMV.arm<.5)armHalf++;if(CAMV.arm<.95)armIn++;if(Math.abs(CAMV.off)>.05)swing++;if(CAMV.arm<minArm)minArm=CAMV.arm;
          let all=true,h1=false;for(const p of A){const s=toS(p.x,p.y,12);if(!(s[0]>4&&s[0]<cw-4&&s[1]>50&&s[1]<ch-cards-4))all=false;
            if(objs.some(o=>{const hh=tall(o);return hh>=15&&segHitsBox(c.x,c.y,c.z,p.x,14,p.y,o.x,0,o.y,o.x+o.w,hh,o.y+o.h);}))h1=true;}
          if(all)on++;if(h1)hid++;
          if(!A.some(p=>p.path.length)&&k>30)break;}
        for(let i=0;i<40;i++){update(dt);syncUnits(simT);if(camPan)panTick(dt);camvTick(dt);updateCamera();}pc=null;   // (a breath at each stop: the view settles)
      }
      const P=CAMV_P[v];
      return{view:v,secs:+(steps*dt).toFixed(0),offSteps:off,inside:ins,slid:CAMV.stat.slid,pulled:CAMV.stat.pulled,statInside:CAMV.stat.inside,maxJump_m:+(maxJ/10).toFixed(2),maxJumpAt:maxJat,jumpsOver30cm:big,maxPull_m:+(maxPull*P.back/10).toFixed(2),
        maxTurn_degPerStep:+(maxTurn*180/Math.PI).toFixed(2),minArm:+minArm.toFixed(2),armIn:+(armIn/steps*100).toFixed(0)+'%',armUnderHalf:+(armHalf/steps*100).toFixed(0)+'%',offStraight:+(swing/steps*100).toFixed(0)+'%',bothOnScreen:+(on/steps*100).toFixed(0)+'%',aManBehindSomething:+(hid/steps*100).toFixed(0)+'%',stuck};
    },[v,L.route,L.from||null]);
    console.log(lv,JSON.stringify(r));
  }
  if(errors.length)console.log('errors',lv,errors.slice(0,5));
  await page.context().close();
}}finally{await b.close();srv.close();}})();
