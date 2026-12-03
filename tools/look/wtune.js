// the water's glints, several settings side by side at a fixed time: node wtune.js ROOT OUT [PORT]   (settings: VARS='a,b,c,d;...')
const {chromium}=require('playwright');const fs=require('fs');
const {serve,open}=require(process.env.HARNESS||require('path').resolve(__dirname,'../tests/harness.js'));
const ROOT=process.argv[2],OUT=process.argv[3],PORT=+process.argv[4]||9770;fs.mkdirSync(OUT,{recursive:true});
const VARS=(process.env.VARS||'.16,700,1,1;.08,1100,.75,.3;.06,1600,.9,.2;.1,900,.6,.4').split(';').map(v=>v.split(',').map(Number));
const TS=(process.env.TS||'40').split(',').map(Number);
(async()=>{const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1`,{w:390,h:760,dpr:1});const ev=(f,a)=>page.evaluate(f,a);
await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);startLevel1(true);});await page.waitForTimeout(300);
await ev(()=>{for(let i=0;i<40;i++)update(1/30);if(typeof tutStop==='function')tutStop();tut.on=false;heli=null;for(const p of players)p.inHeli=false;sel=[];cardGroup=[];hud();for(const id of['tut','tutPin','banner','notice'])if($('#'+id))$('#'+id).hidden=true;
  window.__wu=[];scene.traverse(o=>{const m=o.material;if(m&&m.userData&&m.userData.water)__wu.push(m.userData.water);});});
const mid=await ev(()=>{const g=midOf(players);return[g.x,g.y];});
const cams={beach:[mid[0],mid[1],3.2,0,0],wide:[mid[0]+60,mid[1]+70,2.2,.5,.25],close:[mid[0],mid[1]+30,5,0,0]};
for(const [cn,c] of Object.entries(cams))for(let vi=0;vi<VARS.length;vi++)for(const t of TS){
  await ev(([c,v,t])=>{camT={x:c[0],z:c[1]};zoom=c[2];yaw=c[3];tilt=c[4];clampCam();updateCamera();for(const u of __wu)u.uGl.value.set(v[0],v[1],v[2],v[3]);render(1/30,t);drawOverlay(t);},[c,VARS[vi],t]);await page.waitForTimeout(350);
  await ev(t=>{render(1/30,t);drawOverlay(t);},t);await page.waitForTimeout(120);await page.screenshot({path:`${OUT}/${cn}-${vi}-${t}.png`,clip:{x:20,y:50,width:292,height:524}});}
console.log('done',Object.keys(cams).length*VARS.length*TS.length,errors.slice(0,3));
}finally{await b.close();srv.close();}})();
