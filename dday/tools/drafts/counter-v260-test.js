// Version 260, Bryan on the drafts: "the name above the gun at the bottom, so the troop can be used if the gun goes down. A broken gun should be
// done for - no repairing for now. Once destroyed the units card appears where it would have been placed", "his own gun. Guns should be assigned for
// Alpha", "Basically I want it so the field guns and the troops tools can be both used without making the hud look too confusing".
// Chapter 2: each gun one Alpha man's; Bravo on foot with its bar; an Alpha man off his gun has his name over its tile, a tap opens his card (his
// tools, 1st person, back on his gun); a destroyed gun stays destroyed and his card takes its place in the row; while Bravo is played a note
// beside ALPHA's tab. Real clicks and taps throughout, on a phone upright and on its side.
// node counter-v260-test.js [port] [OUTDIR for pictures]   (DDROOT, HARNESS as counter-v254-test.js)
const {chromium}=require('playwright');const {serve,open}=require(process.env.HARNESS||'/tmp/claude-0/-home-user-full-spectrum/06534f05-c23e-508f-8c0c-c1774a77e081/scratchpad/harness.js');const fs=require('fs');
const PORT=+process.argv[2]||9799,OUT=process.argv[3]||null;if(OUT)fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(process.env.DDROOT||'/home/user/full-spectrum/dday',PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'ok   ':'FAIL ')+m);};
const start=async(seed,w,h)=>{const {page,errors}=await open(b,`http://localhost:${PORT}/index.html?noseq&gfx=1`);await page.setViewportSize({width:w,height:h});const ev=(f,a)=>page.evaluate(f,a);
  await ev(seed=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(seed);localStorage.removeItem('warehouseYard.ddmeta.v1');window.TKERR=[];
    window.RUN=s=>{for(let i=0;i<Math.round(s*30);i++){try{update(1/30);if(dd.dc)dd.dc.strT=simT;}catch(e){TKERR.push('update: '+e.message+' @'+(e.stack||'').split('\n')[1]);}if(i%3==0){try{panTick(.1);ddFrame(.1,simT);}catch(e){TKERR.push('frame: '+e.message+' @'+(e.stack||'').split('\n')[1]);}}}};
    window.DRAW=()=>{try{updateCamera();if(dd.fp)fpCam(1/30);render(1/30,simT);drawOverlay(1/30,simT);hud();if(dd.fp)fpHud();}catch(e){TKERR.push('draw: '+e.message+' @'+(e.stack||'').split('\n')[1]);}};
    window.BAN=[];const bn=banner;window.banner=(t,ms)=>{BAN.push(String(t));return bn(t,ms);};
    window.OFF=k=>{const g=dd.dc.guns.find(q=>q.k===k),u=g.man;dcLeave(g);u.x=g.x+(g.x<700?40:-40);u.y=g.y+60;u.path=[];u.lastOrder=simT;u.backT=null;return u.id;};   // (one of Alpha off his gun, by hand)
  },seed);
  await page.click('#ddCtrBtn');await page.waitForTimeout(900);
  // the fight under way with nothing of theirs near (their men and tanks held back), ours unhurtable
  await ev(()=>{const d0=damage;window.damage=(t,d,s)=>t.side==='P'?undefined:d0(t,d,s);let i=0;while(dd.dc.ph!=='w1'&&i++<900)RUN(.1);
    for(const e of enemies){e.x=e.x<700?300:1000;e.y=-1100;e.path=[];e.stunT=1e9;e.cool=1e9;}for(const K of dd.tanks){K.hold=true;K.relT=null;}dd.dc.more=1;dd.dc.regenN=99;RUN(9);DRAW();});
  return{page,errors,ev};};
const errs=async(ev,errors,what)=>ok(errors.length===0&&(await ev(()=>TKERR.length))===0,what+': no errors '+errors.slice(0,2)+(await ev(()=>TKERR.slice(0,2))));
const redraw=async(page,ev)=>{await ev(()=>{RUN(.1);DRAW();});await page.waitForTimeout(350);await ev(()=>DRAW());};
const box=(ev,q)=>ev(q=>{const n=document.querySelector(q);if(!n)return null;const r=n.getBoundingClientRect(),cs=getComputedStyle(n);return{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),b:Math.round(r.bottom),vis:cs.display!=='none'&&cs.visibility!=='hidden'&&r.width>0&&r.height>0};},q);
const W0=390,H0=760,DCA_BACK=10;
{const {page,errors,ev}=await start(260,W0,H0);
  // 1. the guns are Alpha's, each man his own; Bravo on foot by the flag; the row of guns while Alpha is picked
  const A=await ev(()=>{const C=dd.dc;return{own:C.guns.map(g=>({k:g.k,own:g.own,role:(players.find(p=>p.id===g.own)||{}).ddRole,man:g.man&&g.man.id})),bravoOn:players.filter(p=>p.team==='B'&&p.dcGun).length,act:dd.active,
    bar:!document.querySelector('#dcBar').hidden,sq:getComputedStyle(document.querySelector('#sq')).display,chipA:!!document.querySelector('.tab[data-team="A"] .ddchip:not([hidden])'),bravoFlag:players.filter(p=>p.team==='B').map(p=>Math.round(hyp(p.x-DCA.flag.x,p.y-DCA.flag.y)/10))};});
  console.log('  ',JSON.stringify(A));
  const by=k=>A.own.find(q=>q.k===k)||{};
  ok(A.own.every(q=>/^A/.test(q.own||'')&&q.man===q.own)&&new Set(A.own.map(q=>q.own)).size===4,`each gun one Alpha man's and he's on it: ${A.own.map(q=>q.k+' '+q.own+' ('+q.role+')').join(', ')}`);
  ok(by('a1').role==='demo'&&by('h1').role==='gunner'&&/rifle|sharp/.test(by('n1').role),'by role: the Engineer the field gun, the Gunner the heavy MG, the Rifleman a nest');
  ok(A.bravoOn===0&&A.bravoFlag.every(d=>d<45),`Bravo on no gun, by the flag (${A.bravoFlag.join(', ')} m off it)`);
  ok(A.act==='A'&&A.bar&&A.sq==='none'&&!A.chipA,'Alpha picked: the row of guns, no squad bar, no FOLLOW / HOLD on Alpha\'s tab');
  // 2. one off his gun: his name over its tile; a tap: his card
  const u2=await ev(()=>OFF('h1'));await redraw(page,ev);
  const T=await box(ev,'#dcBar .dcb-off'),tt=await ev(()=>{const t=document.querySelector('#dcBar .dcb-off');return t&&t.textContent.replace(/\s+/g,' ');});   // (textContent: under 420 px wide the OFF HIS GUN line is left out, so two names side by side fit their tiles)
  const tile=await box(ev,'#dcBar [data-k="h1"]'),hd=await ev(()=>!!document.querySelector('#dcBar .dcb-hd'));
  ok(T&&T.vis&&/OFF HIS GUN/.test(tt)&&tile&&T.b>=tile.y-4&&T.b<=tile.y+12&&T.x>=0&&T.r<=W0,`${u2} off the heavy MG: "${tt}" over its tile (tab ${T&&T.x}..${T&&T.r}, bottom ${T&&T.b}; tile top ${tile&&tile.y})`);
  if(OUT)await page.screenshot({path:OUT+'/1-off.png'});
  await page.click('#dcBar .dcb-off');await redraw(page,ev);
  const K=await ev(()=>({card:dd.cardU&&dd.cardU.id,one:document.querySelector('#sq').classList.contains('one'),bar:!document.querySelector('#dcBar').hidden,panel:getComputedStyle(document.querySelector('.panel')).display,
    txt:document.querySelector('#sq').innerText.replace(/\s+/g,' '),tools:[...document.querySelectorAll('#sq .sq-tool')].map(q=>q.dataset.k).join(),sel:sel.map(u=>u.id).join(),
    has:DD_TOOLS.filter(T=>T.k!=='revive'&&DC_HAS(dd.cardU,T)).map(T=>T.k).join()}));
  console.log('  ',JSON.stringify(K));
  ok(K.card===u2&&K.one&&!K.bar&&K.panel==='none'&&K.sel===u2,'a tap on his name: his card, the row and the tabs out of the way, just him picked');
  ok(/HEAVY MG/i.test(K.txt)&&/EMPTY/i.test(K.txt)&&/BACK ON THE HEAVY MG/i.test(K.txt)&&/CLOSE/i.test(K.txt)&&K.tools===K.has+',fp',`it shows the gun and how far, his own tools and first person, BACK ON THE HEAVY MG and CLOSE (${K.tools})`);
  if(OUT)await page.screenshot({path:OUT+'/2-card.png'});
  const C1=await box(ev,'#sq'),X=await box(ev,'#sq .sq-x');ok(C1&&C1.vis&&C1.b<=H0+1&&C1.x<=0&&C1.r>=W0-1&&X&&X.r<=W0&&X.y>=C1.y,`the card is a sheet along the bottom (${C1&&C1.y}..${C1&&C1.b}), its × inside it`);
  // his grenade: in his hand, a tap on the map, he throws it; the card stays
  await page.click('#sq .sq-tool[data-k="nade"]');await ev(()=>RUN(.05));
  const G0=await ev(()=>({k:dd.toolK,u:dd.toolU&&dd.toolU.id,mode,n:dd.cardU.grenade}));
  const tap=await ev(()=>{const u=dd.cardU,r=ov.getBoundingClientRect();toSBack=false;const[ux,uy]=toS(u.x,u.y,0);const sx=clamp(ux+30,40,r.width-40),sy=clamp(uy-110,90,r.height*.6);return{x:r.left+sx,y:r.top+sy,back:toSBack};});   // (a spot on the screen a little up from him, above his card)
  if(!tap.back)await page.mouse.click(tap.x,tap.y);
  const G1=await ev(()=>{const u=dd.cardU,go=!!(u&&u.throwGo);for(let i=0;i<24&&u&&u.grenade>=1;i++)RUN(.5);DRAW();return{go,n:dd.cardU&&dd.cardU.grenade,card:dd.cardU&&dd.cardU.id};});   // (go: he walks up to throw it when the spot is past his reach)
  console.log('  ',JSON.stringify({G0,tap,G1}));
  ok(G0.k==='nade'&&G0.u===u2&&G0.mode==='grenade'&&G1.n===G0.n-1&&G1.card===u2,`his grenade from the card: in his hand (${G0.mode}), a tap on the map and he throws it (${G1.go?'walking up first, ':''}${G0.n} to ${G1.n}); the card stays`);
  // CLOSE: the row back, Alpha picked
  await redraw(page,ev);await page.click('#sq .sq-close');await redraw(page,ev);
  const CL=await ev(()=>({card:!!dd.cardU,bar:!document.querySelector('#dcBar').hidden,sel:sel.length,panel:getComputedStyle(document.querySelector('.panel')).display}));
  ok(!CL.card&&CL.bar&&CL.sel>=3&&CL.panel!=='none','CLOSE: the row of guns and the tabs back, Alpha picked');
  // BACK ON THE HEAVY MG
  await page.click('#dcBar .dcb-off');await redraw(page,ev);await page.click('#sq .sq-back');await redraw(page,ev);
  const BK=await ev(()=>{const g=dd.dc.guns.find(q=>q.k==='h1'),r={going:g.going&&g.going.id,card:!!dd.cardU};for(let i=0;i<20&&g.man===null;i++)RUN(1);return{...r,man:g.man&&g.man.id,t:+simT.toFixed(0)};});
  await redraw(page,ev);const tab2=await ev(()=>!!document.querySelector('#dcBar .dcb-off'));
  ok(BK.going===u2&&!BK.card&&BK.man===u2&&!tab2,`BACK ON THE HEAVY MG: he walks back and takes it, the card and his name gone (${JSON.stringify(BK)})`);
  // a tap on the tile of a gun whose man is off it sends him, not anyone of Bravo; Bravo can't be sent to a gun
  const u3=await ev(()=>OFF('n1'));const TL=await ev(()=>{const g=dd.dc.guns.find(q=>q.k==='n1');dcTile('n1');const B=players.find(p=>p.team==='B'&&alive(p));return{going:g.going&&g.going.id,bravo:dcMan(B,g),bg:B.dcGun&&B.dcGun.k};});
  ok(TL.going===u3&&TL.bravo===false&&!TL.bg,`a tap on the empty MG NEST 1's tile sends its own man (${TL.going}); a Bravo man can't be sent to a gun (${TL.bravo})`);
  // left alone off his gun, he goes back by himself (DCA.backT)
  const u4=await ev(()=>{const id=OFF('n2');RUN(.2);return id;});const AR=await ev(()=>{const g=dd.dc.guns.find(q=>q.k==='n2'),t0=simT;let went=null;for(let i=0;i<40&&!g.man;i++){RUN(.5);if(went==null&&g.going)went=+(simT-t0).toFixed(1);}return{went,man:g.man&&g.man.id,backT:DCA.backT};});
  ok(AR.went!=null&&AR.went>=AR.backT-1&&AR.went<=AR.backT+2&&AR.man===u4,`left alone off his gun, he goes back by himself ${AR.went} s on (DCA.backT ${AR.backT}) and takes it`);
  // sent on a long walk off his gun he isn't turned back half way: back DCA.backT after he gets there (the review: he was turned round 9 s into it)
  const WK=await ev(()=>{const id=OFF('h1'),u=players.find(p=>p.id===id),g=dd.dc.guns.find(q=>q.k==='h1');const p=findPath(u.x,u.y,u.x+(u.x<700?420:-420),u.y+330);const n0=p?p.length:0;u.path=p||[];u.lastOrder=simT;
    let mid=false,arr=null,went=null;const t0=simT;for(let i=0;i<160&&!g.man;i++){RUN(.25);if(g.going===u&&arr==null)mid=true;if(arr==null&&!u.path.length)arr=simT;if(went==null&&g.going===u&&arr!=null)went=+(simT-arr).toFixed(1);}
    return{len:n0,mid,walk:arr!=null?+(arr-t0).toFixed(1):null,went,man:g.man===u,gm:g.man&&g.man.id,go:g.going&&g.going.id,id:u.id,pl:u.path.length,dead:!!g.dead};});console.log('  ',JSON.stringify(WK));
  ok(WK.len&&!WK.mid&&WK.walk>9&&WK.went!=null&&WK.went>=DCA_BACK-1&&WK.went<=DCA_BACK+2&&WK.man,`sent on a ${WK.walk} s walk off the heavy MG, he isn't turned back on the way; ${WK.went} s after getting there he goes back to it`);
  // the action ring is put away in the guns view (it would order Alpha's gunners)
  const RG=await ev(()=>{const e=enemies.find(e=>alive(e));ddcR={kind:'enemy',e,t0:performance.now()};ddcRingFrame();return{gv:dcGunsView(),r:ddcR};});
  ok(RG.gv&&RG.r===null,`with the row of guns up an action ring is put away at once`);
  // 3. a gun destroyed: no repair, his card in its place; a tool on it: that tool in his hand
  const D=await ev(()=>{const g=dd.dc.guns.find(q=>q.k==='a1'),own=g.own;dcGunHit(g,99999);RUN(30);DRAW();const c=document.querySelector(`#dcBar .dcb-t.man[data-u="${own}"]`);
    return{own,dead:g.dead,fix:!!g.fix,card:!!c,tile:!!document.querySelector('#dcBar [data-k="a1"]'),txt:c&&c.innerText.replace(/\s+/g,' '),tools:c?[...c.querySelectorAll('[data-tool]')].map(t=>t.dataset.tool+':'+t.textContent).join():'',has:DD_TOOLS.filter(T=>T.k!=='revive'&&DC_HAS(players.find(p=>p.id===own),T)).map(T=>T.k).join(),
      next:dcRow().filter(g=>!g.dead&&g.man&&!g.man.npc).map(g=>g.k).join(),eng:players.filter(u=>u.ddRole==='demo').map(u=>u.id+':'+(u.dcGun?u.dcGun.k:'-')).join()};});
  console.log('  ',JSON.stringify(D));
  ok(D.dead&&!D.fix&&D.card&&!D.tile&&/FIELD GUN/.test(D.txt),`the field gun destroyed, 30 s on still destroyed, nobody repairing it (${D.eng}); ${D.own}'s card in its place: "${D.txt}"`);
  ok(D.tools.split(',').map(q=>q.split(':')[0]).join()===D.has&&!/a1/.test(D.next),`his own tools on it (${D.tools}); NEXT and PREV skip it (${D.next})`);
  await redraw(page,ev);if(OUT)await page.screenshot({path:OUT+'/3-destroyed.png'});
  const ts=await box(ev,'#dcBar .dcb-t.man [data-tool]');await page.mouse.click(ts.x+ts.w/2,ts.y+ts.h/2);await ev(()=>{RUN(.05);});
  const DT=await ev(()=>({card:dd.cardU&&dd.cardU.id,k:dd.toolK,u:dd.toolU&&dd.toolU.id,mode}));
  ok(DT.card===D.own&&DT.u===D.own&&DT.k===D.tools.split(':')[0]&&!!DT.mode,`a tap on a tool on his card in the row: his card, that tool in his hand (${JSON.stringify(DT)})`);
  await redraw(page,ev);if(OUT)await page.screenshot({path:OUT+'/4-tool.png'});
  await ev(()=>{ddToolEnd();dcCardShut();RUN(.1);DRAW();});
  // 4. Bravo: its bar and tools; the note beside ALPHA's tab; a tap near a gun is a move, not the gun
  await ev(()=>{const g=dd.dc.guns.find(q=>q.k==='n1');if(g.man)OFF('n1');else{const u=dcOwner(g);u.path=[];g.going=null;u.dcGun=null;u.x=g.x+40;u.y=g.y+60;u.lastOrder=simT;}});await redraw(page,ev);
  await page.click('.tab[data-team="B"]');await redraw(page,ev);
  const BV=await ev(()=>({act:dd.active,bar:!document.querySelector('#dcBar').hidden,sq:getComputedStyle(document.querySelector('#sq')).display,one:document.querySelector('#sq').classList.contains('one'),men:[...document.querySelectorAll('#sq .sq-man')].map(m=>m.dataset.id).join(),
    tools:[...document.querySelectorAll('#sq .sq-tool')].map(q=>q.dataset.k).join(),note:(document.querySelector('.tab[data-team="A"] .ddnote:not([hidden])')||{}).innerText,chipA:!!document.querySelector('.tab[data-team="A"] .ddchip:not([hidden])'),chipB:!!document.querySelector('.tab[data-team="B"] .ddchip:not([hidden])')}));
  console.log('  ',JSON.stringify(BV));
  ok(BV.act==='B'&&!BV.bar&&BV.sq==='flex'&&!BV.one&&BV.men==='B1,B2,B3,B4'&&/nade|rgl/.test(BV.tools)&&/fp/.test(BV.tools),`the BRAVO tab: Bravo's bar, its four and their tools (${BV.tools}), the row of guns out of the way`);
  ok(/OFF HIS GUN/.test(BV.note||'')&&!BV.chipA,`beside ALPHA's tab: "${(BV.note||'').replace(/\s+/g,' ')}", no FOLLOW / HOLD for Alpha`);
  const NB=await box(ev,'.tab[data-team="A"] .ddnote'),TA=await box(ev,'.tab[data-team="A"]');ok(NB&&TA&&NB.x>=TA.r&&NB.r<=W0,`the note beside the tab, on the screen (${NB&&NB.x}..${NB&&NB.r})`);
  if(OUT)await page.screenshot({path:OUT+'/5-bravo.png'});
  // a tap right by a gun: Bravo goes there, nobody gets behind the gun
  const GT=await ev(()=>{const g=dd.dc.guns.find(q=>q.k==='n2');toSBack=false;const[sx,sy]=toS(g.x+12,g.y+18,0);const r=ov.getBoundingClientRect();return{x:r.left+sx,y:r.top+sy,back:toSBack,on:sx>0&&sx<cw&&sy>0&&sy<ch};});
  let GR={skip:true};if(!GT.back&&GT.on){await page.mouse.click(GT.x,GT.y);await page.waitForTimeout(60);await page.mouse.click(GT.x,GT.y);await ev(()=>RUN(.3));GR=await ev(()=>({fp:!!dd.fp,act:dd.active,moving:players.filter(p=>p.team==='B'&&p.path.length).length,n2:dd.dc.guns.find(q=>q.k==='n2').man&&dd.dc.guns.find(q=>q.k==='n2').man.team}));}
  console.log('  ',JSON.stringify(GR));ok(GR.skip||!GR.fp&&GR.act==='B'&&GR.n2!=='B','with Bravo picked a tap by a gun doesn\'t put you behind it or a Bravo man on it'+(GR.skip?' (the gun was off the screen: not checked)':` (${GR.moving} of Bravo moving)`));
  await page.click('.tab[data-team="A"] .ddnote');await redraw(page,ev);
  const NC=await ev(()=>({card:dd.cardU&&dd.cardU.id,act:dd.active,one:document.querySelector('#sq').classList.contains('one')}));
  ok(NC.card&&NC.act==='A'&&NC.one,`a tap on the note: his card (${NC.card})`);
  await ev(()=>{dcCardShut();RUN(.1);DRAW();});
  // 5. Alpha's medic is on a gun: Bravo's medic sees to a man of Alpha's down
  const M=await ev(()=>{const a=players.find(p=>p.team==='A'&&p.ddRole!=='medic'&&alive(p)&&!(p.dcGun&&p.dcGun.man===p))||players.find(p=>p.team==='A'&&p.ddRole!=='medic'&&alive(p));if(a.dcGun){const g=a.dcGun;if(g.man===a)dcLeave(g);}
    a.x=DCA.flag.x+30;a.y=DCA.flag.y+10;a.path=[];a.downed=true;a.hp=0;a.bleed=30;const bm=players.find(p=>p.team==='B'&&p.ddRole==='medic'),am=players.find(p=>p.team==='A'&&p.ddRole==='medic');
    let t=0,saw=null;for(;t<40&&a.downed;t++){RUN(.5);if(!saw&&bm&&(bm.helpGo===a||bm.medGo&&bm.medGo.t===a))saw=t/2;}return{a:a.id,up:!a.downed,t:t/2,saw,bm:bm&&bm.id,am:am&&(am.dcGun?am.dcGun.k:'-')};});
  console.log('  ',JSON.stringify(M));ok(!M.bm||M.up&&M.saw!=null,`with Alpha's medic on the ${M.am}, Bravo's medic (${M.bm}) goes to ${M.a} down (${M.saw} s) and gets him up (${M.t} s)`);
  await errs(ev,errors,'upright');await page.close();}
// 6. on its side and from behind a gun: the name over a tile clear of the gun screen's buttons; the card fits
{const W=844,H=390;const {page,errors,ev}=await start(261,W,H);
  await ev(()=>OFF('n1'));await redraw(page,ev);
  const T=await box(ev,'#dcBar .dcb-off');ok(T&&T.vis&&T.x>=0&&T.r<=W&&T.y>=0,`on its side: his name over the tile, on the screen (${T&&T.x},${T&&T.y} ${T&&T.w}x${T&&T.h})`);
  await page.click('#dcBar .dcb-off');await redraw(page,ev);const C=await box(ev,'#sq'),bk=await box(ev,'#sq .sq-back'),cl=await box(ev,'#sq .sq-close');
  ok(C&&C.vis&&C.y>=0&&C.b<=H+1&&bk&&cl&&bk.b<=H&&cl.b<=H&&bk.r<=cl.x+1,`on its side his card fits (${C&&C.y}..${C&&C.b}), BACK and CLOSE side by side`);
  if(OUT)await page.screenshot({path:OUT+'/6-side-card.png'});
  await ev(()=>{dcCardShut();RUN(.1);DRAW();});
  // behind the heavy MG with n1's man off: PREV, NEXT, AIM and FIRE clear of his name
  await page.click('#dcBar [data-k="h1"]');await redraw(page,ev);await page.waitForTimeout(650);await ev(()=>{RUN(.1);DRAW();});
  const F=await ev(()=>{const hit=q=>{const n=document.querySelector(q);if(!n)return null;const r=n.getBoundingClientRect();return[[.5,.5],[.15,.9],[.85,.9]].every(([fx,fy])=>{const t=document.elementFromPoint(r.x+r.width*fx,r.y+r.height*fy);return !!t&&(t===n||n.contains(t));});};
    const t=document.querySelector('#dcBar .dcb-off'),tr=t&&t.getBoundingClientRect();return{fp:!!dd.fp,tab:!!t,aim:hit('#fp [data-a="aim"]'),fire:hit('#fp [data-a="fire"]'),prev:hit('#fp [data-a="gprev"]'),next:hit('#fp [data-a="gnext"]'),tabTop:tr&&Math.round(tr.top),fireB:Math.round(document.querySelector('#fp [data-a="fire"]').getBoundingClientRect().bottom)};});
  console.log('  ',JSON.stringify(F));ok(F.fp&&F.tab&&F.aim&&F.fire&&F.prev&&F.next&&F.fireB<=F.tabTop,`behind a gun: n1's man's name over its tile and PREV, NEXT, AIM and FIRE clear of it (FIRE down to ${F.fireB}, the name from ${F.tabTop})`);
  if(OUT)await page.screenshot({path:OUT+'/7-side-fp.png'});
  await errs(ev,errors,'on its side');await page.close();}
console.log(fails?'FAILED '+fails:'ALL OK');await b.close();srv.close();})();
