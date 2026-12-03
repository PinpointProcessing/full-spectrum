// v133, the guns on the unit card as tiles (Bryan, on the drafts in docs/drafts/v131-card-drafts.jpg: "I like A: two tiles for the guns").
// node tools/tests/v133-card.js [port] [OUT]
//  A  one gun: one wide tile, lit, its name under its picture
//  B  two guns: two tiles, the one in his hands lit, the other dim with a swap mark; a real tap on the dim one swaps and nothing
//     else changes; a tap on the lit one picks him and swaps nothing
//  C  at a phone's width, four cards across, every gun's name fits its tile (the long ones by their short names), and with one
//     team's two cards up the names are the full ones
//  D  a worn silencer's colour on the gun in his hands and on the one on his back; BROKEN; a man with no gun
//  E  eight cards (two rows of small ones): tiles without names
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9762,OUT=process.argv[3],ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:390,h:760,dpr:2});const ev=(f,a)=>page.evaluate(f,a);
await ev(()=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true}));location.reload();});await page.waitForTimeout(1500);
await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(7);});
await ev(()=>startLevel2());await page.waitForTimeout(200);
await ev(()=>{let n=0;while(l2.land&&n<900){update(1/30);n++;}for(const p of players){p.weapon='m4s';p.weapon2=null;silFit(p);}select(players.filter(alive));hud();
  const g=midOf(players);camT={x:g.x,z:g.y-20};zoom=2.6;clampCam();updateCamera();render(1/30,1);drawOverlay(1);});
const shot=async n=>{if(!OUT)return;await ev(()=>{hud();render(1/30,1);drawOverlay(1);});await page.waitForTimeout(250);
  const r=await ev(()=>{const q=$('#cards').getBoundingClientRect();return{x:0,y:Math.max(0,q.top-40),width:innerWidth,height:q.height+48};});await page.screenshot({path:`${OUT}/${n}.png`,clip:r});};
// what a man's gun row shows
const row=id=>ev(id=>{const u=players.find(p=>p.id===id),g=u.card.gun;return{cls:g.className,w:u.weapon,w2:u.weapon2,tiles:[...g.querySelectorAll('.gt')].map(t=>{const b=t.querySelector('b'),q=t.getBoundingClientRect(),tip=t.querySelector('.sdtip');
  return{on:t.classList.contains('on'),off:t.classList.contains('off'),one:t.classList.contains('one'),txt:b?b.textContent.trim():'',swap:!!t.querySelector('u'),pic:!!t.querySelector('svg'),w:Math.round(q.width),h:Math.round(q.height),
    fits:!b||getComputedStyle(b).display==='none'||b.scrollWidth<=b.clientWidth+.5,shown:!!b&&getComputedStyle(b).display!=='none',tip:tip&&tip.dataset.s||null,lit:getComputedStyle(t).borderTopColor};})};},id);

/* ---------- A ---------- */
let r=await row('A1');
ok(/\btiles\b/.test(r.cls)&&r.tiles.length===1&&r.tiles[0].on&&r.tiles[0].one&&r.tiles[0].txt==='M4 SD'&&r.tiles[0].pic&&!r.tiles[0].swap&&r.tiles[0].fits,'one gun: one wide tile, lit, its picture over its name',r);
await shot('a-one-gun');

/* ---------- B ---------- */
await ev(()=>{const A2=players.find(p=>p.id==='A2'),B1=players.find(p=>p.id==='B1');A2.weapon='sniper';A2.weapon2='m4s';B1.weapon='hmg';B1.weapon2='m4s';hud();});
r=await row('A2');
ok(r.tiles.length===2&&r.tiles[0].on&&!r.tiles[0].swap&&r.tiles[0].txt==='Sniper'&&r.tiles[1].off&&r.tiles[1].swap&&r.tiles[1].txt==='M4 SD'&&r.tiles[0].lit!==r.tiles[1].lit,'two guns: two tiles, the one in his hands lit, the other dim with a swap mark',r);
await shot('b-two-guns');
const selBefore=await ev(()=>sel.map(u=>u.id).join());
await page.click('#cards .ucard:nth-child(2) .gt.off');
r=await row('A2');const selAfter=await ev(()=>sel.map(u=>u.id).join());
ok(r.w==='m4s'&&r.w2==='sniper'&&r.tiles[0].on&&r.tiles[0].txt==='M4 SD'&&r.tiles[1].off&&r.tiles[1].txt==='Sniper'&&selAfter===selBefore,'a tap on the dim tile swaps them, and the selection stays as it was',{w:r.w,w2:r.w2,tiles:r.tiles.map(t=>t.txt),sel:selAfter});
await page.click('#cards .ucard:nth-child(2) .gt.on');
r=await row('A2');const sel2=await ev(()=>sel.map(u=>u.id).join());
ok(r.w==='m4s'&&r.w2==='sniper'&&sel2==='A2','a tap on the lit tile swaps nothing: it picks him, like the rest of his card',{w:r.w,w2:r.w2,sel:sel2});
await page.click('#cards .ucard:nth-child(2) .gt.off');r=await row('A2');
ok(r.w==='sniper'&&r.w2==='m4s','and swaps back with another tap on the dim one',{w:r.w,w2:r.w2});
r=await ev(()=>{const A2=players.find(p=>p.id==='A2');A2.downed=true;const w=A2.weapon;A2.card.el.querySelector('.gt.off').click();const same=A2.weapon===w;A2.downed=false;hud();return same;});
ok(r,'a man who\'s down doesn\'t swap');

/* ---------- C ---------- */
await ev(()=>{select(players.filter(alive));hud();});
r=await ev(()=>{const ids=Object.keys(WEAPON),A2=players.find(p=>p.id==='A2'),bad=[],seen=[];
  for(const a of ids)for(const c of ids){if(a===c)continue;A2.weapon=a;A2.weapon2=c;A2.sil=40;hud();for(const t of A2.card.gun.querySelectorAll('.gt')){const b=t.querySelector('b');if(b.scrollWidth>b.clientWidth+.5)bad.push([a,c,b.textContent,b.scrollWidth,b.clientWidth]);}
    if(c===ids[0])seen.push(A2.card.gun.querySelector('.gt.on b').textContent);}
  for(const a of ids){A2.weapon=a;A2.weapon2=null;hud();const b=A2.card.gun.querySelector('.gt b');if(b.scrollWidth>b.clientWidth+.5)bad.push([a,null,b.textContent,b.scrollWidth,b.clientWidth]);}
  const q=A2.card.el.getBoundingClientRect();return{guns:ids.length,bad,seen,card:[Math.round(q.width),Math.round(q.height)]};});
const realFont=await ev(()=>[...document.fonts].some(f=>/Chakra/.test(f.family)&&f.status==='loaded'));   // (the harness hands the HUD's font over; without it the system's is wider and SHOTGUN is a few pixels over)
ok(r.guns>=8&&(realFont?r.bad.length===0:r.bad.every(q=>q[3]-q[4]<=4)),'four cards across a phone: every gun\'s name fits its tile, alone or beside any other'+(realFont?'':' (the system\'s font: within 4 px)'),r);
await ev(()=>{const A2=players.find(p=>p.id==='A2');A2.weapon='dmr';A2.weapon2='m4mk2';hud();});await shot('c-long-names-4');
r=await row('A2');ok(r.tiles[0].txt==='DMR'&&r.tiles[1].txt==='M4 Mk II','the long names go by their short ones there',r.tiles.map(t=>t.txt));
await ev(()=>{select(players.filter(p=>p.team==='A'));hud();});r=await row('A2');
ok(r.tiles[0].txt==='Marksman'&&r.tiles[1].txt==='M4 SD Mk II'&&r.tiles.every(t=>t.fits),'one team\'s two cards: the full names, and they fit',r.tiles.map(t=>[t.txt,t.w]));
await shot('c-long-names-2');

/* ---------- D ---------- */
await ev(()=>{select(players.filter(alive));const A1=players.find(p=>p.id==='A1'),A2=players.find(p=>p.id==='A2'),B1=players.find(p=>p.id==='B1'),B2=players.find(p=>p.id==='B2');
  A1.weapon='m4s';A1.weapon2=null;A1.sil=14;A2.weapon='sniper';A2.weapon2='m4s';A2.sil=6;B1.weapon='m4s';B1.weapon2='hmg';B1.sil=0;B2.weapon=null;B2.weapon2=null;hud();});
const d=[await row('A1'),await row('A2'),await row('B1'),await row('B2')];
ok(d[0].tiles[0].tip==='y'&&d[1].tiles[1].tip==='r'&&d[1].tiles[0].tip===null,'a worn silencer shows its colour on the gun in his hands (yellow) and on the one on his back (red)',d.slice(0,2).map(x=>x.tiles.map(t=>t.tip)));
ok(/BROKEN/.test(d[2].tiles[0].txt)&&d[2].tiles[0].tip===null&&d[2].tiles[0].fits,'a broken one: a plain M4 that says BROKEN',d[2].tiles.map(t=>t.txt));
ok(d[3].tiles.length===1&&d[3].tiles[0].txt==='Unarmed'&&!d[3].tiles[0].pic,'a man with no gun: Unarmed',d[3].tiles);
await shot('d-wear-broken-unarmed');
await ev(()=>{const B1=players.find(p=>p.id==='B1');B1.weapon2=null;hud();});r=await row('B1');ok(/^M4\s+BROKEN$/.test(r.tiles[0].txt)&&r.tiles[0].fits,'alone on its tile it reads M4 BROKEN',r.tiles[0].txt);

/* ---------- E ---------- */
r=await ev(()=>{const B2=players.find(p=>p.id==='B2');B2.weapon='m4s';silFit(B2);const A2=players.find(p=>p.id==='A2');
  const more=[['A3','A'],['A4','A'],['B3','B'],['B4','B']].map(([id,team],i)=>{const u=mk('P',team,id,'Man '+id,A2.x+20+i*12,A2.y+10,0);Object.assign(u,{weapon:i===1?'hmg':'m4s',weapon2:i===1?'m4s':null,joined:true,kitted:true,grenade:1,spec:'smoke',specN:2,level:1});return u;});
  players.push(...more);buildCards();select(players.filter(alive));hud();
  const box=$('#cards'),A4=players.find(p=>p.id==='A4');return{compact:box.classList.contains('compact'),n:[...box.children].filter(e=>!e.hidden).length,
    names:[...A4.card.gun.querySelectorAll('.gt b')].map(b=>getComputedStyle(b).display),tiles:A4.card.gun.querySelectorAll('.gt').length,h:Math.round(A4.card.gun.getBoundingClientRect().height),boxH:Math.round(box.getBoundingClientRect().height)};});
ok(r.compact&&r.n===8&&r.tiles===2&&r.names.every(n=>n==='none')&&r.h<=16,'eight cards: small tiles, no names, both guns still there',r);
await shot('e-eight');
ok(errors.length===0,'no errors',errors.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');
}finally{await b.close();srv.close();}
})();
