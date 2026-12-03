// the helicopter's flight, step by step: is anything sudden? and pictures.   node helichk.js ROOT OUT [PORT] [dpr]
const {chromium}=require('playwright');const fs=require('fs');
const {serve,open}=require(process.env.HARNESS||require('path').resolve(__dirname,'../tests/harness.js'));
const ROOT=process.argv[2],OUT=process.argv[3],PORT=+process.argv[4]||9775,DPR=+process.argv[5]||2;fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1`,{w:390,h:760,dpr:DPR});const ev=(f,a)=>page.evaluate(f,a);
 await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});
 await ev(()=>startLevel1());await page.waitForTimeout(300);
 const snap=async n=>{await ev(()=>{for(const id of['tut','tutPin','banner','notice'])if($('#'+id))$('#'+id).hidden=true;updateCamera();const t=performance.now()/1000;render(1/30,t);drawOverlay(t);hud();});await page.waitForTimeout(500);await ev(()=>{const t=performance.now()/1000;render(1/30,t);drawOverlay(t);});await page.waitForTimeout(150);await page.screenshot({path:`${OUT}/${n}.png`});};
 // step the drop-off at 60 a second, noting the pose
 const run=(secs,want)=>ev(([secs,want])=>{const o=[];const n=Math.round(secs*60);for(let i=0;i<n;i++){update(1/60);const H=want==='pick'?l1.pick:heli;if(!H||!H.m)break;const m=H.m;o.push([+m.position.x.toFixed(2),+m.position.y.toFixed(2),+m.position.z.toFixed(2),+H.yaw.toFixed(4),+H.pitch.toFixed(4),+H.roll.toFixed(4)]);}return o;},[secs,want]);
 const stats=(o,label)=>{let mp=0,my=0,mpi=0,mr=0,ma=0;for(let i=2;i<o.length;i++){const d=k=>o[i][k]-o[i-1][k],dd=k=>o[i][k]-2*o[i-1][k]+o[i-2][k];mp=Math.max(mp,Math.hypot(d(0),d(1),d(2)));ma=Math.max(ma,Math.hypot(dd(0),dd(1),dd(2)));my=Math.max(my,Math.abs(d(3)));mpi=Math.max(mpi,Math.abs(d(4)));mr=Math.max(mr,Math.abs(d(5)));}
   const P=o.map(a=>a[4]),R=o.map(a=>a[5]);console.log(label.padEnd(10),'steps',o.length,'| most in one step: move',mp.toFixed(2),'change of speed',ma.toFixed(3),'yaw',(my*57.3).toFixed(2)+'°','pitch',(mpi*57.3).toFixed(2)+'°','roll',(mr*57.3).toFixed(2)+'°','| pitch',(Math.min(...P)*57.3).toFixed(1)+'..'+(Math.max(...P)*57.3).toFixed(1)+'°','roll',(Math.min(...R)*57.3).toFixed(1)+'..'+(Math.max(...R)*57.3).toFixed(1)+'°');};
 let o=await run(2.6);await snap('in');let all=o;o=await run(2.4);all=all.concat(o);await snap('flare');o=await run(1.4);all=all.concat(o);await snap('hover');
 o=await run(2.2);all=all.concat(o);await snap('off');o=await run(1.4);all=all.concat(o);await snap('away');o=await run(6);all=all.concat(o);stats(all,'drop-off');
 console.log('gone',await ev(()=>({heli:!!heli,players:players.map(p=>[Math.round(p.x),Math.round(p.y),p.inHeli?1:0])})));
 // the pick-up
 await ev(()=>{if(typeof tutStop==='function')tutStop();tut.on=false;for(const e of enemies){e.dead=true;e.hp=0;}l1.relayDown=true;l1Exfil();camT={x:560,z:250};zoom=2.3;clampCam();updateCamera();});
 o=await run(4.2,'pick');all=o;await snap('lz-in');o=await run(3.9,'pick');all=all.concat(o);await snap('lz-down');
 await ev(()=>{players.forEach((p,i)=>{p.x=585+i*12;p.y=176;p.path=[];});});o=await run(2.6,'pick');all=all.concat(o);
 console.log('phase',await ev(()=>l1.pick&&l1.pick.ph));o=await run(1.5,'pick');all=all.concat(o);await snap('lz-off');stats(all,'pick-up');
 console.log('won',await ev(()=>({won:l1.won,state,ph:l1.pick&&l1.pick.ph,t:l1.pick&&+l1.pick.t.toFixed(2)})));
 // after the win: the frame's own hook flies it on
 const o2=await ev(()=>{const o=[];for(let i=0;i<240;i++){heliEndFrame(1/60);const P=l1.pick;if(!P||!P.m)break;o.push([+P.m.position.x.toFixed(2),+P.m.position.y.toFixed(2),+P.m.position.z.toFixed(2),+P.yaw.toFixed(4),+P.pitch.toFixed(4),+P.roll.toFixed(4)]);}return o;});stats(all.slice(-3).concat(o2),'after win');await snap('lz-gone');
 if(errors.length)console.log('errors',errors.slice(0,6));else console.log('no page errors');
}finally{await b.close();srv.close();}})();
