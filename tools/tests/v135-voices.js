// v135, the live missions' words-only and robotic lines voiced (tools/voices/gen_live.py, pack_live.py; Bryan, after v125: "remind me
// of the new recorded scripts", and after Version 173: "Let's use the rerecorded audio").
// node tools/tests/v135-voices.js [port]
//  the files: every clip inside the file it names, the old files untouched by the new lines (A1.mp3 ... as they were, the new lines in
//  A1-v135.mp3 ...), the pilot's file renamed; in the page: every new clip decodes and lasts about what the manifest says; the pilot's
//  three lines play over his radio; Kilo Relay's dying scout through the real talk panel, each line in his voice and the answer in the
//  voice of the man who went to him, his pauses kept; Depot 9's alarm over their loudspeakers; the train talk in every case (all up,
//  one down, the speaker himself down, one lost, two lost, the speaker lost, the intel, a lab gun, their backup fought), each line's
//  clip there for the man the code gives it to, played, its bubble lasting as long as the line; a man standing in for one who was
//  lost says that man's line in his own voice (with two or more lost, in words only); every line the talk and the endings can give
//  anyone with at most one man lost recorded for him; both endings at the cold car.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||path.resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const ROOT=process.env.REPO||path.resolve(__dirname,'../..');
const PORT=+process.argv[2]||9762;let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
// 1 the files, outside the page
const VD=path.join(ROOT,'sounds/voice'),man=JSON.parse(fs.readFileSync(path.join(VD,'manifest.json'),'utf8'));
{let bad=[],n=0,files=new Set();
 for(const[sp,S]of Object.entries(man.speakers))for(const[k,c]of Object.entries(S.clips)){const f=c[3]||S.file;files.add(f);n++;
   const sz=fs.existsSync(path.join(VD,f))?fs.statSync(path.join(VD,f)).size:-1;if(sz<0||c[0]<0||c[1]<200||c[0]+c[1]>sz)bad.push([sp,k,f,c,sz]);}
 ok(!bad.length,`every clip lies inside the file it names (${n} clips, ${files.size} files)`,bad.slice(0,5));
 const sq=['A1','A2','B1','B2'].map(sp=>{const S=man.speakers[sp],nw=Object.values(S.clips).filter(c=>c[3]),f=nw.length&&nw[0][3];
   const oldEnd=Math.max(...Object.values(S.clips).filter(c=>!c[3]).map(c=>c[0]+c[1]));return{sp,main:S.file,extra:f,n:nw.length,oldEnd,size:fs.statSync(path.join(VD,S.file)).size};});
 ok(sq.every(s=>s.main===s.sp+'.mp3'&&s.extra===s.sp+'-v135.mp3'&&s.n>=4&&s.oldEnd===s.size),'the squad\'s new lines sit in files of their own; the old files end where their old lines do',sq);
 const E=man.speakers.E1;ok(E.file==='E1.mp3'&&E.clips.dep_alarm_1&&E.clips.dep_alarm_1[3]==='E1-v135.mp3','the alarm is in E1-v135.mp3',E.clips.dep_alarm_1);
 ok(man.speakers.PL.file==='PL3.mp3'&&!fs.existsSync(path.join(VD,'PL2.mp3'))&&['heli_in_1','heli_out_1','heli_back_1'].every(k=>man.speakers.PL.clips[k]),'the pilot: PL3.mp3 with three lines, PL2.mp3 gone',Object.keys(man.speakers.PL.clips));
 ok(man.speakers.SC&&man.speakers.SC.file==='SC.mp3'&&['scout_1','scout_2','scout_2b','scout_3','scout_4'].every(k=>man.speakers.SC.clips[k]),'the scout: SC.mp3 with his five lines',man.speakers.SC&&Object.keys(man.speakers.SC.clips));}
(async()=>{const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
try{const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
await ev(()=>{localStorage.removeItem('warehouseYard.sound');});
await page.mouse.click(20,690);await page.waitForTimeout(300);   // (a gesture: the sound starts, audio.js's audioInit, and everyone's files are fetched)
let r=await ev(async()=>{if(typeof audioInit==='function'&&!AC)audioInit();for(let i=0;i<40&&!(VSPR&&AC);i++)await new Promise(r=>setTimeout(r,100));
  if(VSPR&&AC)preloadVoices();for(let i=0;i<60;i++){const need=['A1','A2','B1','B2','E1','PL','SC'].flatMap(sp=>{const S=VSPR.speakers[sp];return[S.file,...new Set(Object.values(S.clips).map(c=>c[3]).filter(Boolean))];});if(need.every(f=>vBytes[f]))break;await new Promise(r=>setTimeout(r,100));}
  return{ac:!!AC,vspr:!!VSPR,files:Object.keys(vBytes).sort(),snd:sndOn};});
ok(r.ac&&r.vspr&&['A1-v135.mp3','B2-v135.mp3','E1-v135.mp3','PL3.mp3','SC.mp3'].every(f=>r.files.includes(f)),'sound on and the new files fetched with the old ones',r);
// 2 every new clip decodes and is about as long as the manifest says
r=await ev(async()=>{const out=[];for(const[sp,S]of Object.entries(VSPR.speakers))for(const[k,c]of Object.entries(S.clips)){if(!(c[3]||sp==='PL'||sp==='SC'))continue;
  const m0=c[2],buf=await clipBuf(sp,k);out.push({sp,k,m0,secs:buf?+(buf.duration-(buf.lead||0)).toFixed(2):0});}return out;});
{const bad=r.filter(x=>!x.secs||x.secs<.3||x.secs>x.m0+.3);ok(r.length>=50&&!bad.length,`all ${r.length} new clips decode, none longer than listed`,bad.slice(0,6));
 const sc=r.filter(x=>x.sp==='SC');ok(sc.every(x=>x.secs>x.m0-.9),'the scout keeps his pauses (cut no shorter than 0.5 s)',sc);}
// 3 the pilot: all three lines over his radio
r=await ev(()=>['heli_in_1','heli_out_1','heli_back_1'].map(k=>+voiceClip('PL',k,{radio:true,fx:PILOT_RADIO}).toFixed(2)));
ok(r[0]>.4&&r[0]<1.6&&r[1]>1.2&&r[1]<3.5&&r[2]>1.6&&r[2]<4.5,'the pilot: "Get ready.", "You\'re on your own now...", "On my way..." all play',r);
// 4 Kilo Relay's scout, through the real talk panel
r=await ev(async()=>{startLevel1(true);for(let i=0;i<50&&!(L1&&L1.scout);i++)await new Promise(r=>setTimeout(r,100));if(typeof tutStop==='function')tutStop();
  const calls=[];const real=voiceClip;window.voiceClip=(sp,clip,o)=>{const d=real(sp,clip,o);calls.push({sp,clip,d:+d.toFixed(2),radio:!!(o&&o.radio)});return d;};
  try{const u=players.find(p=>p.id==='B1');l1.relayDown=false;const L=scoutLines(u);talkStart(L,()=>{});
    for(let i=0;i<12&&talk.on;i++){talk.typed=talk.full.length;talkNext();await new Promise(r=>setTimeout(r,30));}
    l1.relayDown=true;const L2=scoutLines(u);return{calls,keys:L.map(l=>l&&l.clip),after:L2[2].clip,on:talk.on};}finally{window.voiceClip=real;}});
ok(r.calls.length===5&&r.calls.every(c=>c.d>.5&&!c.radio)&&r.calls.filter(c=>c.sp==='SC').length===4&&r.calls[1].sp==='B1'&&r.calls[1].clip==='scout_easy_1','the scout\'s talk: his four lines in his voice, the answer in Hayes\'s, all out loud',r);
ok(r.after==='scout_2b'&&!r.on,'with the tower already down he says the other line',r.after);
// 5 Depot 9's alarm over their loudspeakers
r=await ev(async()=>{const calls=[];const real=voiceClip;window.voiceClip=(sp,clip,o)=>{const d=real(sp,clip,o);calls.push({sp,clip,d:+d.toFixed(2),radio:!!(o&&o.radio),pa:!!(o&&o.fx===DEP_PA)});return d;};
  const st=state;state='play';try{depAlarm(true);await new Promise(r=>setTimeout(r,1300));}finally{window.voiceClip=real;state=st;}
  return{calls,len:clipLen('E1','dep_alarm_1')};});
{const al=r.calls.filter(c=>c.sp==='E1');   // (the squad may call out as the alarm alerts everyone: not the loudspeaker's)
 ok(al.length===1&&al[0].clip==='dep_alarm_1'&&al[0].pa&&al[0].d>2,'the alarm: "All units, the production hall!" over their loudspeakers',r);}
// 6 the train talk, every case
r=await ev(()=>{const P=id=>players.find(p=>p.id===id),out=[],ids=['A1','A2','B1','B2'];
  const run=(name,set)=>{for(const p of players){p.dead=false;p.stats=p.stats||{};p.stats.downs=0;}lab.guns={};lab.docs={};ops.intel=false;lab.intel=false;dep.backup=null;alertMax=2;set();
    dep.ride={who:players.filter(p=>ids.includes(p.id))};const L=depLines(),rows=[];
    for(const l of L){const d=depSay(l.who,l.text,l.key),has=clipLen(l.who.id,l.key)>0;rows.push({id:l.who.id,key:l.key,has,d:+d.toFixed(2),dr:d,ms:dep.say.ms,text:l.text.slice(0,40)});}
    out.push({name,rows});};
  run('all up, quiet, no intel',()=>{alertMax=0;});
  run('one down',()=>{P('A2').stats.downs=1;});
  run('the speaker himself down',()=>{P('B2').stats.downs=1;});
  run('one lost',()=>{P('B1').dead=true;});
  run('two lost',()=>{P('A1').dead=true;P('B1').dead=true;});
  run('the speaker lost',()=>{P('B2').dead=true;});
  run('the intel, Brandt read, a gun, backup fought',()=>{ops.intel=true;lab.intel=true;lab.docs={brandt:1,lazarus:1};lab.guns={dmr:1};dep.backup={fought:true};});
  for(const p of players){p.dead=false;p.stats.downs=0;}dep.ride=null;dep.say=null;return out;});
{const short=[],unvoiced=[];
 for(const c of r)for(const x of c.rows){
   if(x.has&&!(x.d>.5))short.push([c.name,x]);if(x.has&&x.ms<x.dr*1000+500)short.push([c.name,'ms',x]);   // (the clip's own length, not the rounded one)
   if(!x.has)unvoiced.push([c.name,x.id,x.key,x.d]);}
 ok(!short.length,'every line he has plays, and its bubble lasts as long as it',short.slice(0,4));
 const one=unvoiced.filter(u=>u[0]!=='two lost');
 ok(!one.length,'with at most one man lost every line of the talk is voiced (all up, one down, himself down, one lost, the speaker lost, the intel, a gun)',one);
 const twoU=unvoiced.filter(u=>u[0]==='two lost');
 ok(twoU.every(u=>u[3]===0),'two lost: a line nobody recorded for the man standing in is said in words only, no sound',twoU);
 const sl=r.find(c=>c.name==='the speaker lost');const lostLine=sl.rows.find(x=>/We lost Okafor/.test(x.text));
 ok(lostLine&&lostLine.id==='B1'&&lostLine.has&&sl.rows.every(x=>x.has),'Okafor lost: Hayes says "We lost Okafor" in his voice, and Okafor\'s other lines too',sl.rows.map(x=>[x.id,x.key,x.has]));
 const me=r.find(c=>c.name==='the speaker himself down').rows.find(x=>/went down/.test(x.text));
 ok(me&&me.key==='dep_down_me_1'&&/^I went down/.test(me.text),'Okafor the only one down: "I went down back there", not his own name',me);
 const two=r.find(c=>c.name==='two lost').rows.find(x=>/We lost/.test(x.text));ok(two&&two.key==='dep_lost_A1B1_1'&&/Reyes and Hayes/.test(two.text),'two lost: "We lost Reyes and Hayes"',two);}
// 6b every line the talk or the endings can give anyone (who's lost, who went down, how loud, the intel, the journals, a gun, their
//    backup): with no one or one man lost each is recorded for the man it goes to (tools/voices/standins.js lists the same)
r=await ev(()=>{const ids=['A1','A2','B1','B2'],need={},sub=a=>a.reduce((s,x)=>s.concat(s.map(t=>[...t,x])),[[]]);
  const add=(n,who,key)=>{if(who&&key){const k=who.id+' '+key;if(!(k in need)||need[k].n>n)need[k]={n,id:who.id,key};}};
  for(const lost of sub(ids)){if(lost.length===4)continue;
    for(const down of sub(ids))for(const al of [0,2])for(const intel of [false,true])for(const docs of [[],['brandt'],['lazarus'],['brandt','lazarus']])
    for(const guns of [[],['m4mk2'],['sgsd'],['dmr']])for(const bk of [null,{fought:true},{fought:false}]){
      for(const p of players){p.dead=lost.includes(p.id);p.stats=p.stats||{};p.stats.downs=down.includes(p.id)?1:0;}
      alertMax=al;ops.intel=intel;lab.intel=intel;lab.docs=Object.fromEntries(docs.map(d=>[d,1]));lab.guns=Object.fromEntries(guns.map(g=>[g,1]));dep.backup=bk;
      dep.ride={who:players.filter(p=>ids.includes(p.id))};for(const l of depLines())add(lost.length,l.who,l.key);}
    const W=players.filter(p=>!lost.includes(p.id)&&ids.includes(p.id)),A1=W.find(p=>p.id==='A1')||W[0],op=W.find(p=>p.id==='A2')||W.find(p=>p!==A1)||A1,v=W.find(p=>p.id==='B1')||W.find(p=>p!==A1)||A1;
    add(lost.length,A1,'dep_cold_1');add(lost.length,op,'dep_three_1');for(const l of depExamine(W))add(lost.length,l.who,l.key);
    add(lost.length,v,'dep_stow_1');add(lost.length,v,'dep_off_1');for(const l of depBitten(W,v))add(lost.length,l.who,l.key);}
  for(const p of players){p.dead=false;p.stats.downs=0;}lab.guns={};lab.docs={};ops.intel=false;lab.intel=false;dep.backup=null;dep.ride=null;
  const all=Object.values(need),miss=all.filter(x=>x.n<=1&&!(clipLen(x.id,x.key)>0));
  return{all:all.length,upToOne:all.filter(x=>x.n<=1).length,miss,wordsOnly:all.filter(x=>x.n>1&&!(clipLen(x.id,x.key)>0)).length};});
ok(r.upToOne>=60&&!r.miss.length,`with no one or one man lost, every line the talk and the endings can give a man is in his voice (${r.upToOne} of ${r.all}; ${r.wordsOnly} more only with two or three lost, in words)`,r.miss.slice(0,8));
// 7 the endings at the cold car
r=await ev(()=>{const P=id=>players.find(p=>p.id===id),ex=depExamine(players),bt=depBitten(players,P('B1'));
  const fixed=[['A1','dep_cold_1'],['B1','dep_stow_1'],['A2','dep_three_1'],['B1','dep_off_1']];
  return{ex:ex.map(l=>[l.who.id,l.key,clipLen(l.who.id,l.key)]),bt:bt.map(l=>[l.who.id,l.key,clipLen(l.who.id,l.key)]),fixed:fixed.map(([id,k])=>[id,k,clipLen(id,k)])};});
ok([...r.ex,...r.bt,...r.fixed].every(x=>x[2]>.4),'both endings: every line voiced for the man who says it',r);
ok(errors.length===0,'no errors',errors.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');
}finally{await b.close();srv.close();}})();
