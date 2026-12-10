// Version 226: the Engineer repairs a knocked-out gun; the report goes straight to the next mission; nobody is left wounded. node v226.js [port]
// (Version 260: no repairs: a knocked-out gun stays out and its man's card takes its place in the row)
const {chromium}=require('playwright');const {serve,open}=require('./harness.js');const PORT=+process.argv[2]||9830;
(async()=>{const srv=await serve(process.env.DDROOT||'/home/user/full-spectrum/dday',PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const {page,errors}=await open(b,`http://localhost:${PORT}/index.html?noseq&gfx=0`);await page.setViewportSize({width:390,height:760});let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'ok   ':'FAIL ')+m);};const ev=(f,a)=>page.evaluate(f,a);
const act=async(sel,w)=>{const r=await ev(s=>{const e=document.querySelector(s);if(!e)return 'none';ddmClick({target:e,clientX:0,clientY:0});return 'ok';},sel);await page.waitForTimeout(w||1200);return r;};
// the report: nobody wounded, NEXT MISSION opens the briefing there, START goes into the counterattack
await page.click('#ddAfterBtn');await page.waitForFunction(()=>typeof ddm!=='undefined'&&ddm&&ddm.ph==='report',null,{timeout:60000});await page.waitForTimeout(1500);
await ev(()=>{ddm.stepT=2;ddm.swT=0;});await act('.ddm-vic');await act('[data-a=award]',2500);await act('.ddm-skip');
const r=await ev(()=>({hurt:ddmAll().filter(m=>m.hurt).length,rowsHurt:ddm.rows.filter(q=>q.hurt).length,base:!!document.querySelector('[data-a=base]'),go:!!document.querySelector('.ddm-fbot [data-a=go]'),steps:document.querySelector('.ddm-steps')?.textContent}));console.log(JSON.stringify(r));
ok(r.hurt===0&&r.rowsHurt===0,'nobody is wounded after the battle');ok(!r.base&&r.go&&!/BASE/.test(r.steps),'no base step: NEXT MISSION on the report');
await act('.ddm-fbot [data-a=go]');ok(await ev(()=>ddm.ph==='report'&&!!document.querySelector('.ddm-brief')),'the briefing opens on the report');await page.screenshot({path:'v225out/brief.png'});
await act('[data-a=gox]');ok(await ev(()=>!document.querySelector('.ddm-brief')),'NOT YET closes it');
await act('.ddm-fbot [data-a=go]');await ev(()=>{window.requestAnimationFrame=()=>0;});await act('[data-a=start]',2500);
ok(await ev(()=>dd&&dd.counter&&players.length===8),'START: the counterattack with all eight');
// Version 260 (Bryan: "A broken gun should be done for - no repairing for now. Once destroyed the units card appears where it would have been
// placed"): a gun knocked out stays out a minute later, nobody goes to repair it, its man's card is in its place in the row, a tap on it opens his card.
// (Versions 226 to 259: an Engineer went by himself and had it working at 60%, a tap sent one off his gun, DCA.fixN repairs each)
const step=n=>ev(n=>{for(let i=0;i<n&&!dd.won&&!dd.over;i++)update(1/30);},n);
await ev(()=>{for(const e of enemies){e.hold=1;e.x=700;e.y=-1500;e.path=[];e.stunT=1e9;}for(const K of dd.tanks)K.hold=true;window.damage0=damage;});
await step(400);
const g0=await ev(()=>{const C=dd.dc,g=C.guns.find(q=>q.k==='n2'),own=g.own;dcGunHit(g,9999);for(const u of players)if(u.downed){u.downed=false;u.critical=false;u.hp=60;}return{dead:g.dead,own,team:own&&own[0],ph:C.ph};});console.log(JSON.stringify(g0));ok(g0.dead&&g0.team==='A','the MG nest is knocked out (its man '+g0.own+')');
await step(60*30);
const S=await ev(()=>{const C=dd.dc,g=C.guns.find(q=>q.k==='n2'),E=players.filter(u=>u.ddRole==='demo');dcBar();
  return{dead:g.dead,fix:!!g.fix,eng:E.map(u=>u.dcGun?u.dcGun.k:'-').join(),card:!!document.querySelector(`#dcBar .dcb-t.man[data-u="${g.own}"]`),tile:!!document.querySelector('#dcBar [data-k="n2"]')};});console.log(JSON.stringify(S));
ok(S.dead&&!S.fix,'a minute on it is still knocked out and nobody has gone to repair it (Engineers on: '+S.eng+')');
ok(S.card&&!S.tile,'its man\'s card is in its place in the row');
const T=await ev(()=>{const g=dd.dc.guns.find(q=>q.k==='n2');dcTile('n2');return{card:dd.cardU&&dd.cardU.id,own:g.own,dead:g.dead,fix:!!g.fix};});console.log(JSON.stringify(T));ok(T.card===T.own&&T.dead&&!T.fix,'a tap on it opens his card; still no repair');
console.log('errors',errors.length,errors.slice(0,3));console.log('fails:',fails);await b.close();srv.close();process.exit(0);})();
