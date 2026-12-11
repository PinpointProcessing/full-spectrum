// every (speaker, clip) Depot 9's train talk and the endings at the cold car can ask for, from the game's own code (depot.js's
// depLines, depExamine, depBitten and depEnding's choice of who leads, opens and is bitten), over who's lost, who went down, how loud
// it got, the intel, the journals, a lab gun and their backup; which of them have no recording, by how many men are lost when they're
// first needed. gen_live.py's STAND records the ones with one man lost; with two or three lost a stand-in says his in words only.
//   NODE_PATH=$(npm root -g) node tools/voices/standins.js [port] [out.json]
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const ROOT=process.env.REPO||path.resolve(__dirname,'../..'),PORT=+process.argv[2]||9911,OUT=process.argv[3];
const {serve,open}=require(path.join(ROOT,'tools/tests/harness.js'));
const man=JSON.parse(fs.readFileSync(path.join(ROOT,'sounds/voice/manifest.json'),'utf8'));
(async()=>{const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});
const r=await page.evaluate(()=>{const ids=['A1','A2','B1','B2'],need={},sub=a=>a.reduce((s,x)=>s.concat(s.map(t=>[...t,x])),[[]]);
  const add=(n,who,key,text)=>{if(!who||!key)return;const k=who.id+' '+key;if(!(k in need)||need[k].n>n)need[k]={n,sp:who.id,key,text};};
  for(const lost of sub(ids)){if(lost.length===4)continue;const alive=ids.filter(i=>!lost.includes(i));
    for(const down of sub(ids))for(const al of [0,2])for(const intel of [false,true])for(const docs of [[],['brandt'],['lazarus'],['brandt','lazarus']])
    for(const guns of [[],['m4mk2'],['sgsd'],['dmr']])for(const bk of [null,{fought:true},{fought:false}]){
      for(const p of players){p.dead=lost.includes(p.id);p.stats=p.stats||{};p.stats.downs=down.includes(p.id)?1:0;}
      alertMax=al;ops.intel=intel;lab.docs=Object.fromEntries(docs.map(d=>[d,1]));lab.guns=Object.fromEntries(guns.map(g=>[g,1]));dep.backup=bk;
      dep.ride={who:players.filter(p=>ids.includes(p.id))};for(const l of depLines())add(lost.length,l.who,l.key,l.text);}
    const W=players.filter(p=>alive.includes(p.id)),A1=W.find(p=>p.id==='A1')||W[0],op=W.find(p=>p.id==='A2')||W.find(p=>p!==A1)||A1,v=W.find(p=>p.id==='B1')||W.find(p=>p!==A1)||A1;
    add(lost.length,A1,'dep_cold_1');add(lost.length,op,'dep_three_1');for(const l of depExamine(W))add(lost.length,l.who,l.key,l.text);
    add(lost.length,v,'dep_stow_1');add(lost.length,v,'dep_off_1');for(const l of depBitten(W,v))add(lost.length,l.who,l.key,l.text);}
  for(const p of players){p.dead=false;p.stats.downs=0;}dep.ride=null;return Object.values(need);});
const has=(sp,k)=>!!(man.speakers[sp]&&man.speakers[sp].clips[k]);const miss=r.filter(x=>!has(x.sp,x.key)),by={};
for(const x of miss)(by[x.n]=by[x.n]||[]).push(x);
console.log('pairs the code can ask for:',r.length,' recorded:',r.length-miss.length,' missing:',miss.length);
for(const n of Object.keys(by).sort()){console.log(` first needed with ${n} lost: ${by[n].length}`);if(+n<=1)for(const x of by[n])console.log('   ',x.sp,x.key);}
if(OUT)fs.writeFileSync(OUT,JSON.stringify(miss));if(errors.length)console.log('page errors',errors.slice(0,3));
}finally{await b.close();srv.close();}})();
