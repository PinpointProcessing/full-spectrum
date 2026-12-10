// Version 261, Bryan: "I want to be able to skip the text in the mid battle sequences". Chapter 2's opening: the talk at the fire can be skipped
// (a tap on the map or Space / Enter: the next line; SKIP TALK or Escape: the rest of it), never past its last line, so the three quiet seconds,
// INCOMING!!!!!, the shells, the run and the way out play as before. Real clicks, taps and keys, on a phone upright and on its side.
// node counter-skip-talk-test.js [port] [OUT]   (HARNESS, DDROOT as the other tests)
const {chromium}=require('playwright');const {serve,open}=require(process.env.HARNESS||'/tmp/claude-0/-home-user-full-spectrum/06534f05-c23e-508f-8c0c-c1774a77e081/scratchpad/harness.js');const fs=require('fs');
const PORT=+process.argv[2]||9891,OUT=process.argv[3]||null;if(OUT)fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(process.env.DDROOT||'/home/user/full-spectrum/dday',PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'ok   ':'FAIL ')+m);};
const start=async(w,h,seed)=>{const {page,errors}=await open(b,`http://localhost:${PORT}/index.html?gfx=1`);await page.setViewportSize({width:w,height:h});const ev=(f,a)=>page.evaluate(f,a);
  await ev(seed=>{localStorage.removeItem('warehouseYard.ddmeta.v1');Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(seed);window.requestAnimationFrame=()=>0;
    window.STEP=(s,dt)=>{dt=dt||1/30;for(let i=0;i<Math.round(s/dt);i++){if(!dd.seq)break;update(dt);ddCam(dt);panTick(dt);}};
    window.TO=t=>{let n=0;while(dd.seq&&dd.seq.t<t&&n++<4000){update(1/30);ddCam(1/30);panTick(1/30);}};
    window.LINE=()=>{const L=dd.seq&&dcSeqLine(dd.seq);return L?L.text:null;};
    window.AFTER=()=>{const T=DCS.T;TO(T.shell+.02);const turn=players.slice().sort((a,b)=>(a.seqTurn||99)-(b.seqTurn||99)).map(u=>u.id).join();let n=0;while(dd.seq&&dd.seq.ph!=='out'&&n++<900){update(1/30);ddCam(1/30);panTick(1/30);}
      const out=players.map(u=>Math.round(u.x)+','+Math.round(u.y)).join(' ');n=0;while(dd.seq&&n++<900){update(1/30);ddCam(1/30);panTick(1/30);}return{turn,out};};
    window.W1=()=>{const E=enemies.filter(e=>e.tag==='w1'&&alive(e));return{n:E.length,my:Math.round(E.reduce((a,e)=>a+e.y,0)/E.length),front:Math.round(Math.max(...E.map(e=>e.y)))};};},seed);
  await page.click('#ddCtrBtn');await page.waitForTimeout(900);await ev(()=>STEP(.1));return{page,errors,ev};};
const redraw=async(page,ev)=>{await ev(()=>{if(dd.seq)ddCam(.03);render(.03,simT);drawOverlay(.03,simT);hud();});await page.waitForTimeout(500);await ev(()=>{if(dd.seq)ddCam(.001);render(.001,simT);drawOverlay(.001,simT);});};
const box=(ev,q)=>ev(q=>{const n=document.querySelector(q);if(!n)return null;const r=n.getBoundingClientRect(),cs=getComputedStyle(n);return{x:Math.round(r.x),y:Math.round(r.y),r:Math.round(r.right),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height),vis:cs.display!=='none'&&cs.visibility!=='hidden'&&r.width>0};},q);
// --- a run left alone: where their first wave is at the handover, and who ducks first at the shout (for the skipped run below)
let REF;{const {page,errors,ev}=await start(390,760,261);
  REF=await ev(()=>{const T=DCS.T;TO(T.inc+.05);const duck=players.slice().sort((a,b)=>(a.seqDuck||99)-(b.seqDuck||99)).map(u=>u.id).join();const rest=AFTER();return{duck,...rest,w1:W1(),end:dd.seq?null:simT};});
  console.log('   left alone:',JSON.stringify(REF));await page.close();}
{const {page,errors,ev}=await start(390,760,261);
  // 1. the camp: SKIP TALK on screen, clear of Sound and Pause and of the top letterbox line the bubbles stay under
  const B=await box(ev,'#dcSkip'),P=await box(ev,'#pauseBtn'),S0=await ev(()=>({ph:dd.seq.ph,t:+dd.seq.t.toFixed(2),end:dcSeqChatEnd(),inc:DCS.T.inc,txt:(document.querySelector('#dcSkip')||{}).innerText,top:Math.round(ch*.11+8),busy:ddBusy()}));
  console.log('  ',JSON.stringify({B,P,S0}));
  ok(S0.ph==='camp'&&B&&B.vis&&B.x>=0&&B.r<=390&&B.y>=(P?P.b:0)&&/skip talk/i.test(S0.txt)&&/tap/i.test(S0.txt),`in the camp SKIP TALK shows (${B&&B.x},${B&&B.y} ${B&&B.w}x${B&&B.h}), under Pause, "${(S0.txt||'').replace(/\s+/g,' ')}"`);
  ok(B&&B.b<=S0.top+4,`it sits above where the bubbles start (its bottom ${B&&B.b}, the bubbles from ${S0.top})`);
  if(OUT){await redraw(page,ev);await page.screenshot({path:OUT+'/1-camp.png'});}
  // 2. a tap on the map: the next line at once, each in turn
  const L=await ev(()=>DCS.chat.filter(l=>l[0]!=='d'&&l[1]<DCS.T.inc).map(l=>[l[1],l[3].replace('{1}',players[1].name)]));
  const seen=[];for(let i=0;i<3;i++){await page.mouse.click(195,430);await ev(()=>STEP(.25));seen.push(await ev(()=>({t:+dd.seq.t.toFixed(2),line:LINE()})));}
  console.log('  ',JSON.stringify(seen));
  ok(seen.every((s,i)=>s.line===L[i][1]&&s.t>=L[i][0]&&s.t<L[i][0]+.6),`three taps on the map: the first three lines one after another, each at once (${seen.map(s=>s.t).join(', ')} s; they come at ${L.slice(0,3).map(l=>l[0]).join(', ')})`);
  ok(await ev(()=>sel.length===4&&sel.every(u=>u.team==='A')),'the taps picked nobody and moved nobody (Alpha still picked)');
  if(OUT){await redraw(page,ev);await page.screenshot({path:OUT+'/2-tapped.png'});}
  // 3. Space and Enter: the next line too
  await page.keyboard.press(' ');await ev(()=>STEP(.25));const K1=await ev(()=>({t:+dd.seq.t.toFixed(2),line:LINE(),paused}));
  await page.keyboard.press('Enter');await ev(()=>STEP(.25));const K2=await ev(()=>({t:+dd.seq.t.toFixed(2),line:LINE(),paused}));
  ok(K1.line===L[3][1]&&K2.line===L[4][1]&&!K1.paused&&!K2.paused,`Space and Enter: the fourth and fifth lines, nothing paused (${K1.t}, ${K2.t} s)`);
  // 4. paused: Space un-pauses as always and moves nothing on
  const PZ=await ev(()=>{paused=true;hud();return+dd.seq.t.toFixed(2);});await page.keyboard.press(' ');const PZ2=await ev(()=>({paused,t:+dd.seq.t.toFixed(2)}));
  ok(!PZ2.paused&&PZ2.t===PZ,`paused, Space un-pauses and the talk stays where it was (${PZ} s)`);
  // 5. SKIP TALK (a real click): to the end of the last line; then the three quiet seconds and INCOMING!!!!! as before
  await page.click('#dcSkip');const SK=await ev(()=>({t:+dd.seq.t.toFixed(2),skip:+(dd.seq.skip||0).toFixed(1)}));await ev(()=>STEP(.1));SK.line=await ev(()=>LINE());const B2=await box(ev,'#dcSkip');
  ok(SK.t===S0.end&&!SK.line&&!(B2&&B2.vis),`SKIP TALK: straight to the end of the last line (${SK.t} s, ${SK.skip} s skipped), no bubble, the button gone`);
  // the camera catches up over about a second instead of jumping
  const CM=await ev(()=>{let mx=0,p=camera.position.clone();for(let i=0;i<45;i++){update(1/30);ddCam(1/30);mx=Math.max(mx,camera.position.distanceTo(p));p=camera.position.clone();}return+mx.toFixed(2);});
  ok(CM<2,`the camera eases in after it: at most ${CM} a frame`);
  const Q=await ev(()=>{const T=DCS.T,lines=[];while(dd.seq&&dd.seq.t<T.inc-.05){update(1/30);ddCam(1/30);const l=LINE();if(l)lines.push(l);}const quiet=+dd.seq.t.toFixed(2);TO(T.inc+.4);return{quiet,lines:[...new Set(lines)],inc:LINE(),ph:dd.seq.ph};});
  ok(!Q.lines.length&&/INCOMING/.test(Q.inc||''),`then the quiet (no words to ${Q.quiet} s) and INCOMING!!!!! on time ("${Q.inc}")`);
  // 6. no skipping now: a tap, Space and Escape do nothing to the shell and the run
  const N0=await ev(()=>+dd.seq.t.toFixed(2));await page.mouse.click(195,430);await page.keyboard.press('Escape');const N1=await ev(()=>({t:+dd.seq.t.toFixed(2),can:dcSeqCanSkip()}));
  ok(N1.t===N0&&!N1.can,`after the talk a tap and Escape skip nothing (${N0} s)`);
  // 7. the same shells and run as when it's left alone: the same man ducks first; their first wave where it would be when the squad comes out
  const AF=await ev(()=>{const T=DCS.T;const duck=players.slice().sort((a,b)=>(a.seqDuck||99)-(b.seqDuck||99)).map(u=>u.id).join();const rest=AFTER();return{duck,...rest,w1:W1(),done:!dd.seq,ph:dd.dc.ph};});
  console.log('   skipped:',JSON.stringify(AF));
  ok(AF.done&&AF.ph==='w1',`the opening ends into wave 1 as before`);
  ok(AF.duck===REF.duck&&AF.turn===REF.turn&&AF.out===REF.out,`from the shout on it falls as when the talk is left alone: the same men duck and turn in the same order, each comes out of the door where he would (${AF.duck}; ${AF.turn})`);
  ok(AF.w1.n===REF.w1.n&&Math.abs(AF.w1.my-REF.w1.my)<100&&Math.abs(AF.w1.front-REF.w1.front)<100,`their first wave about where it would have been: ${AF.w1.n} men, middle ${AF.w1.my} against ${REF.w1.my}, the front ${AF.w1.front} against ${REF.w1.front}`);   // (a skip past their setting off, 1.2 s before the end of the talk, sets them off at the end of it instead: 5 to 8 m further back when the squad comes out)
  ok(errors.length===0,'no errors '+errors.slice(0,3));await page.close();}
// --- Escape from the start: past the whole talk; their column, still on the road, put where it would be
{const {page,errors,ev}=await start(390,760,262);
  const G0=await ev(()=>{const l=DCS.chat[0];dd.seq.t=l[1]-.03;return{t:+dd.seq.t.toFixed(2),want:l[3]};});await page.mouse.click(195,430);const G1=await ev(()=>({t:+dd.seq.t.toFixed(2),line:LINE()}));
  ok(G1.line===G0.want,`a tap just before a line starts (${G0.t} s, no bubble yet): that line (${G1.t} s), not the one after`);
  const E0=await ev(()=>({t:+dd.seq.t.toFixed(2),w1:W1()}));await page.keyboard.press('Escape');const E1=await ev(()=>({t:+dd.seq.t.toFixed(2),end:dcSeqChatEnd()}));
  ok(E1.t===E1.end,`Escape at ${E0.t} s: to ${E1.t} s, the end of the talk`);
  const E2=await ev(()=>{STEP(.1);return W1();});
  ok(E2.my>E0.w1.my+100,`their column, still marching at the skip (middle ${E0.w1.my}), is at the trees when the wave sets off (middle ${E2.my})`);
  ok(errors.length===0,'no errors '+errors.slice(0,3));await page.close();}
// --- a phone on its side: SKIP TALK fits, a real click on it works
{const {page,errors,ev}=await start(844,390,263);
  const B=await box(ev,'#dcSkip'),top=await ev(()=>Math.round(ch*.11+8));if(OUT){await redraw(page,ev);await page.screenshot({path:OUT+'/3-side.png'});}
  ok(B&&B.vis&&B.r<=844&&B.y>=0,`on its side SKIP TALK on the screen (${B&&B.x},${B&&B.y} ${B&&B.w}x${B&&B.h}; the bubbles from ${top})`);
  // every line's bubble (worked out as dcSeqDraw places it) clear of the button
  const BB=await ev(()=>{const out=[];const pb=document.querySelector('#dcSkip').getBoundingClientRect(),cv=document.querySelector('#ov').getBoundingClientRect();
    for(const l of DCS.chat.filter(l=>l[0]!=='d'&&l[1]<DCS.T.inc)){TO((l[1]+l[2])/2);ddCam(1/30);const Ln=dcSeqLine(dd.seq);if(!Ln)continue;toSBack=false;const[sx,sy]=toS(Ln.u.x,Ln.u.y,26);
      ox.save();ox.font='600 14px system-ui,-apple-system,sans-serif';const words=Ln.text.split(' ');let ln='',n=0,wmax=0;const maxW=Math.min(cw-36,238);for(const wd of words){const t2=ln?ln+' '+wd:wd;if(ln&&ox.measureText(t2).width>maxW){wmax=Math.max(wmax,ox.measureText(ln).width);n++;ln=wd;}else ln=t2;}wmax=Math.max(wmax,ox.measureText(ln).width);n++;ox.restore();
      const w=wmax+20,h=n*18+12,side=Ln.who===1?.3:Ln.who===0?.7:.5,x=clamp(sx-w*side,6,cw-w-6),y=Math.max(ch*.11+8,sy-h-12),X=x+cv.left,Y=y+cv.top;
      out.push({t:l[1],x:Math.round(X),y:Math.round(Y),r:Math.round(X+w),b:Math.round(Y+h),hit:X<pb.right&&X+w>pb.left&&Y<pb.bottom&&Y+h>pb.top});}return out;});
  console.log('   bubbles on its side:',JSON.stringify(BB));
  ok(BB.length>=6&&BB.every(q=>!q.hit),`on its side no bubble under SKIP TALK (${BB.length} lines)`);
  if(OUT){await redraw(page,ev);await page.screenshot({path:OUT+'/4-side-last.png'});}
  await page.click('#dcSkip');const T=await ev(()=>({t:+dd.seq.t.toFixed(2),end:dcSeqChatEnd()}));ok(T.t===T.end,`a click on it skips the rest of the talk (${T.t} s)`);
  ok(errors.length===0,'no errors '+errors.slice(0,3));await page.close();}
// --- a retry starts in the fight: no opening, no button
{const {page,errors,ev}=await start(390,760,264);
  const R=await ev(()=>{startCounter(true);update(1/30);return{seq:!!dd.seq,btn:(()=>{const b=document.querySelector('#dcSkip');return!!b&&getComputedStyle(b).display!=='none';})()};});
  ok(!R.seq&&!R.btn,`a retry: straight into the fight, no SKIP TALK`);await page.close();}
// --- Chapter 3's briefing: its buttons say what they skip, and Skip talk covers none of the words
for(const[w,h]of[[390,760],[360,740],[844,390]]){const {page,errors}=await open(b,`http://localhost:${PORT}/index.html?gfx=1`);await page.setViewportSize({width:w,height:h});const ev=(f,a)=>page.evaluate(f,a);
  await ev(()=>{localStorage.removeItem('warehouseYard.ddmeta.v1');Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(265);window.requestAnimationFrame=()=>0;});
  await page.click('#ddVilBtn');await page.waitForTimeout(400);
  const V=[];for(let i=0;i<8;i++){const r=await ev(i=>{let n=0;while(!talk.on&&n++<200){update(1/30);ddCam(1/30);}if(!talk.on)return null;if(talk.i!==i)return null;talk.typed=talk.full.length;$('#talk .tk-text').textContent=talk.full;
      const sk=document.querySelector('#talk .tk-skip').getBoundingClientRect(),rg=document.createRange();rg.selectNodeContents(document.querySelector('#talk .tk-text'));
      const hit=[...rg.getClientRects()].some(q=>q.left<sk.right&&q.right>sk.left&&q.top<sk.bottom&&q.bottom>sk.top);return{hit,skip:document.querySelector('#talk .tk-skip').innerText,top:document.querySelector('#vgSkip').innerText,sk:[Math.round(sk.width),Math.round(sk.height)]};},i);
    if(!r)break;V.push(r);await ev(()=>talkNext());}
  console.log('  ',w+'x'+h,JSON.stringify(V[0]),V.map(v=>v.hit?1:0).join(''));
  ok(V.length===8&&V.every(v=>!v.hit)&&/skip talk/i.test(V[0].skip)&&/battle/i.test(V[0].top)&&V[0].sk[1]>=34,`Chapter 3 at ${w}x${h}: "${V[0]&&V[0].skip}" (${V[0]&&V[0].sk.join('x')}) over none of the 8 lines' words, "${V[0]&&V[0].top}" at the top`);
  ok(errors.length===0,'no errors '+errors.slice(0,3));await page.close();}
console.log(fails?`FAILED ${fails}`:'ALL OK');await b.close();srv.close();})();
