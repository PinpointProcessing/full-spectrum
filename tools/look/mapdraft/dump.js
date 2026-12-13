// dump Depot 9's map as the game builds it: node dump.js PORT ROOT OUT.json
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const {serve,open}=require(path.resolve(process.argv[3],'tools/tests/harness.js'));
(async()=>{const PORT=+process.argv[2],ROOT=process.argv[3],OUT=process.argv[4];
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const P=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:390,h:844,wait:400});const page=P.page;page.setDefaultTimeout(600000);
await page.evaluate(()=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true,power:true}));location.reload();});
await page.waitForLoadState('load');await page.waitForTimeout(900);
const d=await page.evaluate(()=>{window.requestAnimationFrame=()=>0;startLevel3();let n=0;while(landing&&n<900){update(1/30);n++;}for(let i=0;i<300;i++)update(1/30);
  const O=objs.filter(o=>o.w!=null).map(o=>({k:o.kind,x:o.x,y:o.y,w:o.w,h:o.h,ht:typeof objHeight==='function'?objHeight(o):0,door:!!o.door,cdoor:!!o.cdoor,explosive:!!o.explosive}));
  const E=enemies.filter(e=>!e.dead).map(e=>({id:e.id,x:e.x,y:e.y,ang:e.ang,route:e.route||null,name:e.name||'',veh:!!e.veh,onTower:!!e.onTower,gun:!!(e.onGun||e.heavy||e.mg),radio:!!e.radio,grp:e.grp}));
  const pend=(typeof pendingSpawns!=='undefined'?pendingSpawns:[]).map(s=>({x:s[0]??s.x,y:s[1]??s.y}));
  const L=(typeof lamps!=='undefined'?lamps:[]).map(l=>({x:l.x,y:l.y,off:!!l.off}));
  const S=players.map(p=>({id:p.id,x:p.x,y:p.y}));
  const g=(typeof gatherZone==='function'?gatherZone():[]).map(G=>({t:G.title,x:G.at&&G.at.x,y:G.at&&G.at.y}));
  return{O,E,pend,L,S,g,W,H,TOP,DEP,DEP_ZONE,CANAL:typeof CANAL!=='undefined'?CANAL:null,ROAD:typeof ROAD!=='undefined'?ROAD:null,MAINBR:typeof MAINBR!=='undefined'?MAINBR:null,RAILBR:typeof RAILBR!=='undefined'?RAILBR:null,TOWER:typeof TOWER!=='undefined'?{x:TOWER.x,y:TOWER.y}:null,C4:DEP_C4,acts:ACTS.filter(a=>!a.map||a.map==='out').map(a=>({id:a.id,x:a.x,y:a.y,l:String(a.label||'')}))};});
fs.writeFileSync(OUT,JSON.stringify(d));console.log('objs',d.O.length,'enemies',d.E.length,'lamps',d.L.length,'kinds',[...new Set(d.O.map(o=>o.k))].join(','));
await b.close();srv.close();})();
