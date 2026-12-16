// v131, the sound waking up again (audio.js: audioWake, audioAsleep, audioRebuild; Bryan, after v130: "There is no sound on the last
// level". It played in a desktop browser, so the phone had put the sound to sleep: an iPhone's 'interrupted' state was never woken).
// node tools/tests/v131-sound.js [port]
//  from the start card through the loadout screen into Depot 9 (since v140: no operations map) with the real frame loop and real taps, then: a suspended context woken by
//  a tap; one that reads 'interrupted' woken by a tap; woken on coming back on screen; one whose resume never takes replaced by a new
//  one on a later tap, the rain, the ambience and the samples with it, shots playing; one whose clock has stopped replaced; the sound
//  button turned on while it's stuck building a new one; the pilot's first line, cut down to "Get ready."
const {chromium}=require('playwright');const path=require('path');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9753;let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{const srv=await serve(process.env.REPO||path.resolve(__dirname,'../..'),PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
await ev(()=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true,power:true}));localStorage.removeItem('warehouseYard.sound');location.reload();});await page.waitForTimeout(1500);
await ev(()=>{const c=$('#intro .card');c.scrollTop=c.scrollHeight;});await page.click('#opsBtn');await page.waitForTimeout(1500);await page.click('#eqGo');await page.waitForTimeout(2500);
const st=()=>ev(()=>({ac:AC&&AC.state,id:(window.__ids=window.__ids||new WeakMap(),window.__ids.has(AC)||window.__ids.set(AC,(window.__n=(window.__n||0)+1)),window.__ids.get(AC)),t:AC&&+AC.currentTime.toFixed(2),rain:rainG.length,amb:!!amb,loops:Object.keys(loops).length,samples:Object.keys(samples).filter(k=>samples[k]&&samples[k].length).length,tries:sndWake.tries,sndOn}));
const tap=async()=>{await page.mouse.click(450,560);await page.waitForTimeout(250);};   // (open ground on the map: a tap with nobody selected does nothing)
let r=await st();ok(r.ac==='running'&&r.id===1&&r.rain===2&&r.amb&&r.samples>40,'the sound is running in Depot 9',r);
// 1 a plain suspend: one tap brings it back
await ev(()=>AC.suspend());await page.waitForTimeout(300);r=await st();ok(r.ac==='suspended','suspended',r.ac);
await tap();r=await st();ok(r.ac==='running'&&r.id===1,'a tap wakes a suspended context',r);
// 2 an iPhone's interruption: the state reads "interrupted" (it was never woken before)
await ev(async()=>{await AC.suspend();const real=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'state').get;Object.defineProperty(AC,'state',{configurable:true,get(){const s=real.call(this);return s==='suspended'?'interrupted':s;}});});
await page.waitForTimeout(200);r=await st();ok(r.ac==='interrupted','it reads interrupted',r.ac);
await tap();r=await st();ok(r.ac==='running'&&r.id===1,'a tap wakes an interrupted context',r);
// 3 coming back on screen wakes it without a tap
await ev(()=>AC.suspend());await page.waitForTimeout(200);await ev(()=>document.dispatchEvent(new Event('visibilitychange')));await page.waitForTimeout(300);r=await st();ok(r.ac==='running'&&r.id===1,'back on screen: woken without a tap',r);
// 4 a context that never comes back: the second tap, later, builds a new one
await ev(async()=>{await AC.suspend();AC.resume=()=>new Promise(()=>{});});await page.waitForTimeout(200);
await tap();r=await st();ok(r.ac!=='running'&&r.id===1,'its resume never takes',r);
await page.waitForTimeout(1700);await tap();r=await st();ok(r.ac==='running'&&r.id===2&&r.rain===2&&r.amb&&r.samples>40,'a later tap builds a new context, the rain and the samples with it',r);
await page.waitForTimeout(1500);r=await ev(()=>{const v0=voices;sfxShot(players[0],false);sfxBoom(players[0].x,players[0].y,1);return{v0,v1:voices,loops:Object.keys(loops)};});ok(r.v1>r.v0,'shots play on the new one',r);
// 5 the clock stopped though it says it runs
await page.waitForTimeout(5200);   // (past the 5 s between rebuilds)
await ev(()=>{const t0=AC.currentTime;Object.defineProperty(AC,'currentTime',{configurable:true,get(){return t0;}});});
await page.waitForTimeout(3600);await tap();r=await st();ok(r.id===3&&r.ac==='running','a stopped clock: a new context on the next tap',r);
// 6 the button: off, then on while it's stuck
await page.waitForTimeout(5200);await page.click('#sndBtn');await page.waitForTimeout(200);r=await st();ok(!r.sndOn&&r.id===3,'muted with the button',r);
await ev(async()=>{await AC.suspend();AC.resume=()=>new Promise(()=>{});});await page.click('#sndBtn');await page.waitForTimeout(400);r=await st();ok(r.sndOn&&r.id===4&&r.ac==='running','turned on while stuck: a new context',r);
r=await ev(()=>({g:sndMaster.gain.value,cls:$('#sndBtn').className}));ok(r.g>.5&&!/off/.test(r.cls),'and it is audible',r);
// 7 the pilot's first line: "Get ready." (it said thirty seconds with the beach four seconds off)
r=await ev(async()=>{const S=VSPR&&VSPR.speakers.PL;if(!S)return null;spriteBuf('PL');await new Promise(r=>setTimeout(r,600));const d=voiceClip('PL','heli_in_1',{radio:true,fx:PILOT_RADIO});const b=await clipBuf('PL','heli_in_1');return{file:S.file,clip:S.clips.heli_in_1,d:+d.toFixed(2),secs:b&&+b.duration.toFixed(2)};});
ok(r&&r.file==='PL3.mp3'&&r.d>.4&&r.d<1.6&&r.secs>.4&&r.secs<1.7,'the pilot\'s first line is the short one and it plays',r);   // (PL3.mp3 since v135: his voice made again from a recorded reader's, tools/voices/gen_live.py)
ok(errors.length===0,'no errors',errors.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');
}finally{await b.close();srv.close();}})();
