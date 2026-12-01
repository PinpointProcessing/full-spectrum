// The operations map (ops.js): the intro's Operation Nightfall, comms first, the report back to the map, power next, the depot locked until both.
// node tools/tests/ops-test.js [port] [OUT]
const {chromium}=require('playwright');const {serve,open}=require(process.env.HARNESS||'/tmp/claude-0/-home-user-full-spectrum/06534f05-c23e-508f-8c0c-c1774a77e081/scratchpad/harness.js');const fs=require('fs');
const PORT=+process.argv[2]||9702,OUT=process.argv[3];if(OUT)fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(process.env.ROOT||'/home/user/full-spectrum',PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'ok   ':'FAIL ')+m);};
for(const[w,h]of[[390,760],[1280,720]]){const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`);await page.setViewportSize({width:w,height:h});const ev=(f,a)=>page.evaluate(f,a);
  await ev(()=>{localStorage.setItem('warehouseYard.ops.v1','{}');location.reload();});await page.waitForTimeout(1200);
  await ev(()=>{window.requestAnimationFrame=()=>0;});
  const vis=await ev(()=>[...document.querySelectorAll('#intro button')].filter(b=>b.offsetParent).map(b=>b.textContent));
  ok(vis[0]==='Start the mission'&&!vis.some(t=>/Level 3|Level 4|HQ/.test(t)),`${w}x${h}: the intro card's buttons: ${vis.join(' | ')}`);
  await page.click('#opsBtn');await page.waitForTimeout(300);
  const A=await ev(()=>({st:state,go:document.querySelector('#ops .go').textContent,pins:document.querySelectorAll('#ops .ops-pin').length,lock:opsState('wh')}));
  ok(A.st==='ops'&&/COMMUNICATIONS/.test(A.go)&&A.pins===3&&A.lock==='locked',`the map: ${A.go}, three pins, the depot ${A.lock}`);
  if(OUT)await page.screenshot({path:`${OUT}/ops-${w}-1.png`});
  const pins=await page.$$('#ops .ops-pin');await pins[2].click();const B=await ev(()=>({sel:opsSel,ban:document.querySelector('#banner').textContent}));
  ok(B.sel==='comms'&&/first/i.test(B.ban),`a tap on the depot: still Communications ("${B.ban}")`);
  await page.click('#ops .go');await page.waitForTimeout(600);
  const C=await ev(()=>({lvl:LEVEL,map:MAPID,st:state,hid:document.querySelector('#ops').hidden}));
  ok(C.lvl===1&&C.map==='l1'&&C.hid,`START: Level 1 (${C.map})`);
  await ev(()=>{if(typeof tutStop==='function')tutStop();heli=null;for(const p of players)p.inHeli=false;const a=players.find(p=>p.id==='A2');a.weapon2=a.weapon;a.weapon='sniper';l1Win();});await page.waitForTimeout(300);await ev(()=>{showAAR();});await page.waitForTimeout(300);
  const btn=await ev(()=>$('#aarBtn').textContent);ok(/Hollis/.test(btn),`Kilo Relay's report button: ${btn}`);
  await page.click('#aarBtn');await page.waitForTimeout(300);
  const C2=await ev(()=>({st:state,lvl:LEVEL,map:MAPID,w:players.map(p=>p.id+':'+p.weapon+'/'+(p.weapon2||''))}));
  ok(C2.st==='play'&&C2.lvl===2&&C2.map==='l2'&&C2.w.includes('A2:sniper/m4s')&&C2.w.filter(x=>/:m4s\/$/.test(x)).length===3,'straight on into Hollis Station, Kowalski with the sniper rifle and his M4 SD, the rest as they were',C2.w);
  await ev(()=>showOps());
  const D=await ev(()=>({st:state,comms:ops.comms,go:document.querySelector('#ops .go').textContent,pw:opsState('power'),wh:opsState('wh')}));
  ok(D.st==='ops'&&D.comms&&/POWER/.test(D.go)&&D.pw==='next'&&D.wh==='locked',`the map then: comms down, ${D.go}`);
  if(OUT)await page.screenshot({path:`${OUT}/ops-${w}-2.png`});
  await page.click('#ops .go');await page.waitForTimeout(500);const E=await ev(()=>({st:state,next:document.querySelector('#eqNext').textContent}));
  ok(E.st==='equip'&&/Power/.test(E.next),`START: the loadout for ${E.next}`);
  await ev(()=>{opsDone('power');showOps();});const F=await ev(()=>({wh:opsState('wh'),go:document.querySelector('#ops .go').textContent,cls:classesOpen()}));
  ok(F.wh==='next'&&/WAREHOUSE/.test(F.go)&&!F.cls,`with power down the depot opens (${F.go}); classes still shut`);
  if(OUT)await page.screenshot({path:`${OUT}/ops-${w}-3.png`});
  await ev(()=>opsDone('wh'));ok(await ev(()=>classesOpen()),'the tutorial done: classes open');
  ok(errors.length===0,'no errors '+errors.slice(0,3));await page.close();}
console.log(fails?`FAILED ${fails}`:'ALL OK');await b.close();srv.close();})();
