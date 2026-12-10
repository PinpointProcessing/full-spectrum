// What a frame costs on each map: draw calls, triangles, textures and how long the map took to build, with the squad just landed.
//   node perf.js ROOT [PORT]      GFX=0 (the scene with its shadow pass, a slow phone's tier), GFX=1 (a phone's: the mist and the
//   picture's passes too). Set an older copy beside this one to see what a change cost.
const {chromium}=require('playwright');
const {serve,open}=require(process.env.HARNESS||require('path').resolve(__dirname,'../tests/harness.js'));
const ROOT=process.argv[2],PORT=+process.argv[3]||9772,GFX=process.env.GFX||'0';
(async()=>{const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const boot=async led=>{const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=${GFX}`,{w:390,h:844,dpr:1});
  if(led){await page.evaluate(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l));location.reload();},led);await page.waitForTimeout(1500);}
  await page.evaluate(()=>{window.requestAnimationFrame=()=>0;});return{page,errors};};
const m=async(P,tag,ms)=>console.log(tag,JSON.stringify(Object.assign(await P.page.evaluate(()=>{zoom=2.2;clampCam();updateCamera();const I=renderer.info;I.autoReset=false;render(.016,1);I.reset();render(.016,2);
  const r={calls:I.render.calls,tris:I.render.triangles,geo:I.memory.geometries,tex:I.memory.textures,programs:I.programs.length};I.autoReset=true;return r;}),{buildMs:ms})),P.errors.slice(0,2).join(' | '));
let P=await boot();let t=await P.page.evaluate(()=>{const t0=performance.now();startLevel1();return Math.round(performance.now()-t0);});await P.page.waitForTimeout(400);
await P.page.evaluate(()=>{for(let i=0;i<16*30&&heli;i++)update(1/30);if(typeof tutStop==='function')tutStop();});await m(P,'L1',t);await P.page.context().close();
P=await boot({comms:true});t=await P.page.evaluate(()=>{const t0=performance.now();startLevel2();return Math.round(performance.now()-t0);});await P.page.waitForTimeout(400);
await P.page.evaluate(()=>{for(let i=0;i<10*30&&l2.land;i++)update(1/30);});await m(P,'L2',t);await P.page.context().close();
P=await boot({comms:true,power:true});t=await P.page.evaluate(()=>{const t0=performance.now();startLevel3();return Math.round(performance.now()-t0);});await P.page.waitForTimeout(400);
await P.page.evaluate(()=>{for(let i=0;i<12*30&&landing;i++)update(1/30);for(let i=0;i<60;i++)update(1/30);});await m(P,'L3',t);await P.page.context().close();
}finally{await b.close();srv.close();}})();
