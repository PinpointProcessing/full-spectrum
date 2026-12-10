// The scenery from several sides on all three maps, at phone size (a look judged at one camera angle isn't judged):
//   node views.js ROOT OUT [PORT] [only,comma] [dpr]
// ROOT is a copy of the game (this one, or an older one to set beside it), OUT a folder for the pictures. only: names or their
// starts (l1, l2-cove, ...). PRE='js' is run in the page before each map's pictures (to switch something off, say), GFX= the
// picture tier (1), MAP=1 keeps only the map's part of the screen, SEEN=1 shows every hostile on the map (and their view cones).
const {chromium}=require('playwright');const fs=require('fs');
const {serve,open}=require(process.env.HARNESS||require('path').resolve(__dirname,'../tests/harness.js'));
const ROOT=process.argv[2],OUT=process.argv[3],PORT=+process.argv[4]||9771,ONLY=(process.argv[5]||'').split(',').filter(Boolean),DPR=+process.argv[6]||1;fs.mkdirSync(OUT,{recursive:true});
const SEEN=!!process.env.SEEN;
const want=n=>!ONLY.length||ONLY.some(o=>n.startsWith(o)||o.startsWith(n+'-'));
// [name, x, y, zoom, turn, tilt]; x and y in the map's own units, or 'mid' for the squad's middle
const VIEWS={
  l1:[['l1-beach','mid','mid',3.2,0,0],['l1-shed',470,690,3,-.5,.2],['l1-gate',330,600,3,.6,.25],['l1-yard',330,440,2.4,2.5,.3],['l1-compound',380,215,3,-.45,.2],['l1-wood',600,170,2.6,.9,.45],['l1-wide',360,520,1.25,0,0]],
  l2:[['l2-cove','mid','mid',2.6,0,0],['l2-camp',540,620,3,.5,.25],['l2-gate',560,420,2.6,-.5,.25],['l2-yard',520,250,2.6,2.6,.3],['l2-road',900,330,2.6,.9,.3],['l2-wide',500,400,1.2,0,0]],
  l3:[['l3-dock','mid','mid',2.6,0,0],['l3-warehouse',330,520,2.2,-.6,.3],['l3-canal',476,120,2.4,.35,.2],['l3-yard',300,-70,2.6,2.4,.3],['l3-road',430,-290,2.4,1.1,.4],['l3-hall',300,-560,2.4,-.4,.25],['l3-train',420,-720,2.4,.5,.3],['l3-wide',500,100,1.15,0,0]]};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const boot=async led=>{const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=${process.env.GFX||1}`,{w:390,h:760,dpr:DPR});
  if(led){await page.evaluate(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l));location.reload();},led);await page.waitForTimeout(1500);}
  await page.evaluate(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});return{page,errors,ev:(f,a)=>page.evaluate(f,a)};};
const snap=async(P,n)=>{await P.ev(()=>{for(const id of['tut','tutPin','banner','notice'])if($('#'+id))$('#'+id).hidden=true;updateCamera();const t=performance.now()/1000;render(1/30,t);drawOverlay(t);hud();});
  await P.page.waitForTimeout(500);await P.ev(()=>{const t=performance.now()/1000;render(1/30,t);drawOverlay(t);});await P.page.waitForTimeout(150);
  const clip=process.env.MAP?await P.ev(()=>{const q=(typeof cv!=='undefined'&&cv||document.querySelector('canvas')).getBoundingClientRect();return{x:q.left,y:q.top,width:q.width,height:q.height};}):undefined;
  await P.page.screenshot({path:`${OUT}/${n}.png`,clip});console.log('shot',n);};
const run=async(k,led,start,landed)=>{if(!want(k))return;const P=await boot(led);await P.ev(start);await P.page.waitForTimeout(300);await P.ev(landed);
  await P.ev(seen=>{if(typeof tutStop==='function')tutStop();if(typeof tut!=='undefined')tut.on=false;camPan=null;sel=[];cardGroup=[];if(seen)for(const e of enemies){e.seen=true;e.vis=true;}hud();},SEEN);
  if(process.env.PRE)await P.ev(s=>(0,eval)(s),process.env.PRE);
  for(const[n,x,y,z,yw,tl]of VIEWS[k]){if(!want(n))continue;await P.ev(([x,y,z,yw,tl])=>{const g=midOf(players);camT={x:x==='mid'?g.x:x,z:y==='mid'?g.y:y};zoom=z;yaw=yw;tilt=tl;clampCam();updateCamera();},[x,y,z,yw,tl]);await snap(P,n);}
  if(P.errors.length)console.log('errors '+k,P.errors.slice(0,6));await P.page.context().close();};
try{
await run('l1',null,()=>startLevel1(),()=>{let n=0;while((heli||players.some(p=>p.path.length))&&n<1200){update(1/30);n++;}});
await run('l2',{comms:true},()=>startLevel2(),()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);});
await run('l3',{comms:true,power:true},()=>startLevel3(),()=>{let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<90;i++)update(1/30);});
}finally{await b.close();srv.close();}
})();
