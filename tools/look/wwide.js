// open water at a wide screen's size and a phone's, Levels 1 and 2: node wwide.js ROOT OUT [PORT]
const {chromium}=require('playwright');const fs=require('fs');
const {serve,open}=require(process.env.HARNESS||require('path').resolve(__dirname,'../tests/harness.js'));
const ROOT=process.argv[2],OUT=process.argv[3],PORT=+process.argv[4]||9770;fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [tag,w,h] of [['wide',900,700],['phone',390,760]]){
 const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1`,{w,h,dpr:1});const ev=(f,a)=>page.evaluate(f,a);
 await ev(()=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true}));location.reload();});await page.waitForTimeout(1500);
 await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);startLevel2();});await page.waitForTimeout(300);
 await ev(()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}for(let i=0;i<60;i++)update(1/30);sel=[];cardGroup=[];hud();for(const id of['tut','tutPin','banner','notice'])if($('#'+id))$('#'+id).hidden=true;});
 const snap=async(n,c)=>{await ev(c=>{camT={x:c[0],z:c[1]};zoom=c[2];yaw=c[3]||0;tilt=c[4]||0;clampCam();updateCamera();render(1/30,40);drawOverlay(40);},c);await page.waitForTimeout(400);await ev(()=>{render(1/30,40);drawOverlay(40);});await page.waitForTimeout(120);await page.screenshot({path:`${OUT}/${tag}-${n}.png`});};
 const g=await ev(()=>{const g=midOf(players);return[g.x,g.y];});
 await snap('cove',[g[0]-30,g[1]+40,2.6]);await snap('bay',[880,700,2.2,-.6,.2]);await snap('far',[g[0],g[1]+60,1.4]);
 if(errors.length)console.log('errors',errors.slice(0,4));await page.context().close();}
console.log('done');
}finally{await b.close();srv.close();}})();
