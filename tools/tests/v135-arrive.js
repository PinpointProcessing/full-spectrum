// v135, the men end up where the ghosts were (Bryan, playing Version 173: "I was trying to place my units along the box they were
// standing near and it keeps placing them at the box behind. ... If we can't make sure that works precisely the. The whole game
// will fail."). v135-place.js judges the ghosts the first tap shows; what Bryan sees is where the men stand once they've walked
// there. This follows them to the end.
//   node tools/tests/v135-arrive.js [port] [OUT]
//   PER=n   cases a category and squad size takes on each map (30; the container yard at Depot 9 twice that)
//   FIRE=n  cases under fire a map (60)       MAPS=l1,l2,l3       PAGES=phone
//  A  the quiet arrival: v135-place.js's cases (a side face, the ground beside it, a top, a corner, ground seen through a faded
//     thing, a blocked face, between two things, open ground, five to eight men, a carrier), tapped through tap() as a player does
//     it (one man goes at once; a group: the ghosts, then the same spot tapped again), some by a real finger on the canvas; the game
//     stepped until they have all stopped and 6 s more, their side noticing nothing and firing nothing: every man must end within
//     1.5 of his ghost, and nothing may set him off again once he's there (a run to cover, the shift to cover, the way back to the
//     group, a door, a vault)
//  B  under fire: the same cases with one of theirs at the threat the case names, alerted and firing (he can't be killed, our men
//     can't be hurt): who stays on his ghost and who runs from it, by the ghost's colour (green: in cover from him, red: not), and
//     where the ones who run end up. Measured, not failed: the run to cover is Bryan's (v108), what it does to a placement is his call
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const {LIB,boot,SIZE}=require('./v135-place.js');
const PORT=+process.argv[2]||9790,OUT=process.argv[3]||process.env.OUT,ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
const PER=+process.env.PER||30,FIRE=process.env.FIRE!=null?+process.env.FIRE:60,MAPS=(process.env.MAPS||'l1,l2,l3').split(','),PAGES=(process.env.PAGES||'phone').split(',');
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};

/* ---------- the page's side: ARR ---------- */
function ARR(){
  const A=window.ARR={};
  // their side quiet: nobody notices anything (no awareness filling, no dog's nose), nobody fires or throws
  const keep={sense:window.sense,senseCovert:window.senseCovert,dogTick:window.dogTick};
  A.hush=on=>{if(on){window.sense=()=>{};window.senseCovert=()=>{};window.dogTick=()=>{};}else Object.assign(window,keep);};
  {const g=window.commit;window.commit=function(as){A.com=as;return g.apply(this,arguments);};}   // (the move as it's given, whoever gives it)
  {const g=window.burst;window.burst=function(u){if(A.E&&u&&u.side!=='P'&&u!==A.E){A.held++;return;}return g.apply(this,arguments);};}   // (under fire: only the one at the threat shoots, so the ghost's colour, judged from him, is what's measured)
  {const g=window.callout;window.callout=function(u,t){if(A.on&&u&&u.side==='P')A.calls.push([u.id,String(t),+(simT-A.t0).toFixed(2)]);return g.apply(this,arguments);};}
  const ranNow=u=>!!(u.dash&&u.path.length&&u.path[u.path.length-1]===u.dash);   // (the run to cover: its spot is the end of his path; p.dash stays set after it, combat.js)
  const near=(x,y)=>{let b=null,bd=14.5;for(const o of objs){if(!(objHeight(o)>0)||o.kind==='tower')continue;const d=rectDist(x,y,o);if(d<bd){bd=d;b=o;}}return b;};
  // the two taps, as a player gives them: one man goes on the first; a group shows its ghosts, and the same spot again sends them.
  // ptr: the taps were (or will be) given by a real finger, so only the bookkeeping is done here
  A.order=(c,ptr,set)=>{if(!set)PL.setup(c);PL.live=true;A.com=null;A.pv=null;
    if(!ptr){tap(c.sx,c.sy);if(!A.com&&preview&&preview.as){A.pv=preview.as.map(a=>[a.u.id,a.x,a.y]);tap(c.sx,c.sy);}}
    return{com:!!A.com,pv:!!A.pv};};
  A.after1=()=>{if(!A.com&&preview&&preview.as)A.pv=preview.as.map(a=>[a.u.id,a.x,a.y]);return{com:!!A.com,pv:!!A.pv};};
  // after the move is given: the game stepped until they've all stopped and `settle` s more; what each man did on the way
  A.follow=(c,o)=>{PL.live=false;const as=A.com;if(!as)return{res:'nocommit',pv:!!preview};
    const map0=MAPID,t0=simT,dt=1/20,men=as.map(a=>a.u),gh=as.map(a=>({u:a.u,x:a.x,y:a.y,cov:!!a.cov,vault:a.path.some(q=>q.vault),end:a.path.length?a.path[a.path.length-1]:null}));
    A.on=true;A.t0=t0;A.calls=[];
    const st=new Map(men.map(u=>[u,{lo:u.lastOrder,orders:[],door:0,dash:0,ret:0,down:0,stopT:null,minD:1e9,atT:null,carried:!!u.carry}]));
    let stop=null,i=0;const maxT=o.maxT||150,settle=o.settle||6;
    while(simT-t0<maxT){
      if(o.quiet){for(const e of enemies){e.cool=Math.max(e.cool||0,9);e.nade=0;}}
      if(o.E){const E=o.E;E.hp=1e6;E.dead=false;E.downed=false;E.surr=false;for(const e of enemies)if(e!==E){e.cool=Math.max(e.cool||0,9);e.nade=0;e.alerted=false;e.aware=0;e.awareC=0;e.lkp=null;e.hunt=null;e.target=null;}for(const u of players)if(!u.dead){u.hp=100;}}   // (the rest of them stay out of it: unalerted, they're nobody's reason to move)
      for(const g of gh){const s=st.get(g.u);s.pk=g.u.peek?1:0;}   // (leaned out just before this step: a run's reason)
      update(dt);i++;
      if(MAPID!==map0||state!=='play')break;
      for(const g of gh){const u=g.u,s=st.get(u),d=hyp(u.x-g.x,u.y-g.y);s.minD=Math.min(s.minD,d);if(d<=1.5&&s.atT==null){s.atT=simT-t0;
          if(o.E){const E=o.E,L=fireLine(E,u);s.fe={los:los(E.x,E.y,u.x,u.y)?1:0,line:L?1:0,lean:L&&L.lean?1:0,covL:L?coverAt(u.x,u.y,L.fx,L.fy):-1,covE:coverAt(u.x,u.y,E.x,E.y),prot:protStats(u,[{x:E.x,y:E.y}],true).prot,dE:+hyp(E.x-u.x,E.y-u.y).toFixed(0)};}}
        if(u.lastOrder!==s.lo){const sh=ranNow(u)?enemies.filter(e=>!beaten(e)&&!e.mon&&e.target===u&&simT-(e.shotAtT??-99)<2).map(e=>{const L=fireLine(e,u);return[e===o.E?'E':e.gunner?'gun':e.veh?'veh':'e',L?1:0,L&&L.lean?1:0,L&&L.atPeek?1:0,L?shotCover(L):-1,s.pk];}):null;
          s.orders.push([+(simT-t0).toFixed(2),ranNow(u)?'dash':u.ret?'regroup':'order',+u.x.toFixed(1),+u.y.toFixed(1),sh]);s.lo=u.lastOrder;}
        if(ranNow(u))s.dash=1;if(u.ret&&u.ret.at)s.ret=1;if((u.doorT||0)>0)s.door=1;if(u.downed)s.down=1;}
      const moving=men.some(u=>u.path.length&&!u.downed);
      if(!moving){if(stop==null)stop=simT;if(simT-stop>=settle)break;}else stop=null;
    }
    A.on=false;
    const out=gh.map(g=>{const u=g.u,s=st.get(u),d=hyp(u.x-g.x,u.y-g.y),T=near(g.x,g.y),T2=near(u.x,u.y);
      const why=d<=1.5?'ok':s.down?'down':u.path.length?'stuck':s.dash?'dash':s.ret?'regroup':A.calls.some(q=>q[0]===u.id&&q[1]==='Move!')?'dodge':s.orders.length?'order':s.door?'door':g.vault?'vault':g.end&&hyp(g.end.x-g.x,g.end.y-g.y)>1.5?'pathend':'moved';
      return{id:u.id,gx:+g.x.toFixed(1),gy:+g.y.toFixed(1),x:+u.x.toFixed(1),y:+u.y.toFixed(1),d:+d.toFixed(2),why,cov:g.cov?1:0,minD:+s.minD.toFixed(1),atT:s.atT,
        orders:s.orders,door:s.door,vault:g.vault?1:0,carry:s.carried?1:0,thing:T?objs.indexOf(T):-1,thingNow:T2?objs.indexOf(T2):-1,fe:s.fe||null};});
    return{res:'move',t:+(simT-t0).toFixed(1),map:MAPID,map0,steps:i,men:out,calls:A.calls.slice(0,12),contact};};
  // five to eight men: the freed men joined for the case (as v135-place.js's PL.big has them), and gone again after it
  A.men=n=>{const k=Math.max(0,Math.min(4,n-players.filter(p=>!p.dead).length)),add=[];
    for(const[id,team]of[['A3','A'],['A4','A'],['B3','B'],['B4','B']].slice(0,k)){const u=mk('P',team,id,'Man '+id,PL.home[0][0],PL.home[0][1],0);Object.assign(u,{weapon:'m4s',joined:true,kitted:true,level:1});players.push(u);add.push(u);}
    return()=>{for(const u of add){const i=players.indexOf(u);if(i>=0)players.splice(i,1);const j=units.indexOf(u);if(j>=0)units.splice(j,1);}if(add.length)select(sel.filter(u=>!add.includes(u)));};};
  // A: a case, quiet
  A.quiet=(c,ptr)=>{const back=ptr?A.back:A.men(c.sq.length);A.back=null;A.hush(true);const o=ptr?null:A.order(c);const r=A.follow(c,{quiet:true});A.hush(false);if(back)back();r.two=o?o.pv:!!A.pv;return r;};
  // B: a case under fire: one of theirs where the case's threat is (on ground he can stand on, and in sight of where the finger
  // points if any such ground is near), alerted, firing at whoever he can see; the move given as in A
  A.fire=c=>{const back=A.men(c.sq.length);PL.setup(c);
    const E=enemies.find(e=>!e.dead&&!e.surr&&!e.dormant&&!e.mon&&!e.dog&&!e.gunner&&!e.post&&!e.veh&&e.weapon!==null&&e.side==='E');if(!E||!c.th)return{res:'noE'};
    const F=c.it&&c.it.k==='side'?PL.sidePt(objs[c.it.ti],c.it.S[0],Array.isArray(c.it.a)?(c.it.S[0]==='N'||c.it.S[0]==='S'?c.it.a[0]-objs[c.it.ti].x:c.it.a[1]-objs[c.it.ti].y):c.it.a,11):c.it&&c.it.x!=null?{x:c.it.x,y:c.it.y}:{x:c.sq[0][0],y:c.sq[0][1]};
    let spot=null;for(let r=0;r<=120&&!spot;r+=6){const k=Math.max(1,Math.round(r/5));for(let j=0;j<k;j++){const a=j/k*Math.PI*2,x=c.th[0]+Math.cos(a)*r,y=c.th[1]+Math.sin(a)*r;if(isFree(x,y,8)&&los(x,y,F.x,F.y)){spot={x,y};break;}}}
    if(!spot){back();return{res:'nospot'};}
    const KEEP=['x','y','path','route','hunt','zone','post','alerted','aware','awareC','cool','hp','sup','reach','lkp','target','ang','sawT','seen','vis','last','nade','shotAtT','look','bodyGo','flanking','home','exposeT','moveCool','covT','fell','surr','downed','dead','lean','peek'];
    const keepAll=enemies.map(e=>{const k={};for(const f of KEEP)k[f]=e[f];return[e,k];});   // (every one of them, as he was: a case leaves nobody hunting for the next)
    for(const e of enemies){e.seen=false;e.vis=false;e.last=null;e.alerted=false;}
    Object.assign(E,{x:spot.x,y:spot.y,path:[],route:null,hunt:null,zone:null,post:true,seen:true,last:{x:spot.x,y:spot.y},alerted:true,aware:1,cool:.5,hp:1e6,sup:0,reach:600});
    contact=false;clearTeams();
    A.hush(true);window.sense=keep.sense;   // (his own eyes on: an alerted man sees a caught team all round; nobody else notices anything)
    const o=A.order(c,false,true);
    for(const u of sel)startContact(null,false,u,true);E.lkp={x:sel[0].x,y:sel[0].y,t:simT};
    A.E=E;A.held=0;const r=A.follow(c,{E,settle:8,maxT:150});A.hush(false);A.E=null;r.held=A.held;
    for(const[e,k]of keepAll)Object.assign(e,k,{path:(k.path||[]).slice()});E.seen=false;E.vis=false;E.last=null;back();   // (back where they were, as they were)
    contact=false;clearTeams();r.two=o.pv;
    r.E=[+spot.x.toFixed(1),+spot.y.toFixed(1)];r.shots=0;return r;};
}

/* ---------- the run ---------- */
module.exports={ARR};   // (v135-taps.js follows its men with it)
if(require.main===module)(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const errs=[],A=[],B=[],t0=Date.now();
for(const pg of PAGES){
  const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,SIZE[pg]);const ev=(f,a)=>page.evaluate(f,a);
  for(const lv of MAPS){
    const r=await boot(page,lv);if(r.busy){ok(false,'ashore in '+lv,r);continue;}
    await ev(ARR);
    // the cases: v135-place.js's, every thing of the map tried; a sample of each category and squad size (the container yard at
    // Depot 9 twice over)
    const things=await ev(()=>PL.things());const yard=await ev(()=>PL.things().filter(i=>{const o=objs[i];return MAPID==='out'&&o.kind==='container'&&o.y>-200&&o.y<70;}));
    let all=[];
    for(const ti of things){const q=await ev(([ti,lv,pg])=>PL.thing(ti,1,lv,pg),[ti,lv,pg]);all.push(...q.out.filter(Boolean));}
    all.push(...await ev(([lv,pg])=>PL.aisles(1,lv,pg),[lv,pg]));
    all.push(...await ev(([lv,pg])=>PL.big(1,lv,pg),[lv,pg]));
    all.push(...await ev(([lv,pg])=>PL.open(60,lv,pg),[lv,pg]));
    all=all.filter(c=>c.res==='move');
    const pick=[],seen=new Map(),rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(7+lv.length);
    for(const c of all.map(c=>[rnd(),c]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])){const yd=yard.includes(c.ti),k=c.cat+'|'+(c.n>4?'5+':c.n)+'|'+(yd?'yard':''),n=seen.get(k)||0;if(n>=PER)continue;seen.set(k,n+1);pick.push(Object.assign(c,{yard:yd?1:0}));}
    console.log(`# ${pg} ${lv}: ${all.length} cases that move, ${pick.length} followed (${yard.length} containers in the yard)`);
    // A
    let k=0;
    for(let i=0;i<pick.length;i+=12){const cs=pick.slice(i,i+12),q=await ev(cs=>cs.map(c=>ARR.quiet(c)),cs);
      q.forEach((x,j)=>A.push(Object.assign({map:lv,page:pg,cat:cs[j].cat,n:cs[j].n,ti:cs[j].ti,kind:cs[j].kind,yard:cs[j].yard,c:cs[j]},x)));k+=cs.length;}
    // A by a real finger: the first tap, and for a group the same pixel again
    for(const c of pick.filter((c,i)=>i%Math.max(1,Math.floor(pick.length/8))===2).slice(0,8)){
      const at=await ev(c=>{ARR.back=ARR.men(c.sq.length);ARR.hush(true);ARR.order(c,true);const q=ov.getBoundingClientRect(),x=q.left+c.sx,y=q.top+c.sy,e=document.elementFromPoint(x,y);return{x,y,on:e===ov};},c);if(!at.on){await ev(()=>{ARR.hush(false);PL.live=false;if(ARR.back)ARR.back();ARR.back=null;});continue;}
      await page.mouse.click(at.x,at.y);await page.waitForTimeout(60);let s=await ev(()=>ARR.after1());
      if(!s.com&&s.pv){await page.mouse.click(at.x,at.y);await page.waitForTimeout(60);}
      const x=await ev(c=>ARR.quiet(c,true),c);A.push(Object.assign({map:lv,page:pg,cat:c.cat,n:c.n,ti:c.ti,kind:c.kind,yard:c.yard,c,finger:1},x));}
    // B
    const fc=pick.filter(c=>c.th&&c.it&&(c.it.k==='side'||c.it.k==='ground')).filter((c,i)=>i%Math.max(1,Math.floor(pick.length/FIRE))===0).slice(0,FIRE);
    for(let i=0;i<fc.length;i+=6){const cs=fc.slice(i,i+6),q=await ev(cs=>cs.map(c=>ARR.fire(c)),cs);q.forEach((x,j)=>B.push(Object.assign({map:lv,page:pg,cat:cs[j].cat,n:cs[j].n,ti:cs[j].ti,kind:cs[j].kind,yard:cs[j].yard,c:cs[j]},x)));}
    console.log(`#   followed ${k} quiet and ${fc.length} under fire, ${((Date.now()-t0)/1000).toFixed(0)} s`);
  }
  errs.push(...errors);await page.context().close();
}
/* ---------- what was measured ---------- */
const men=A.filter(r=>r.res==='move').flatMap(r=>r.men.map(m=>Object.assign({cat:r.cat,n:r.n,map:r.map,yard:r.yard,finger:r.finger},m)));
const L=[];const row=(k,a)=>{const c=w=>a.filter(m=>m.why===w).length,ds=a.map(m=>m.d).sort((x,y)=>x-y);return '  '+String(k).padEnd(22)+String(a.length).padStart(6)+String(c('ok')).padStart(6)+String(a.length-c('ok')).padStart(7)+'  '+['dash','dodge','order','regroup','door','vault','pathend','stuck','down','moved'].map(w=>c(w)?w+' '+c(w):'').filter(Boolean).join(', ').padEnd(30)+(ds.length?ds[Math.floor(ds.length*.5)].toFixed(2).padStart(7)+ds[Math.min(ds.length-1,Math.floor(ds.length*.99))].toFixed(2).padStart(7)+ds[ds.length-1].toFixed(2).padStart(7):'');};
const tab=(title,key,list)=>{const g=new Map();for(const m of list){const k=key(m);if(!g.has(k))g.set(k,[]);g.get(k).push(m);}L.push(title,'  '+'group'.padEnd(22)+'   men    ok  off>1.5  why                              d p50    p99    max');for(const[k,a]of[...g].sort((x,y)=>String(x[0]).localeCompare(String(y[0]))))L.push(row(k,a));};
tab('A. THE QUIET ARRIVAL: EACH MAN\'S LAST SPOT AGAINST HIS GHOST, BY CATEGORY',m=>m.cat,men);
tab('A. BY MAP AND SQUAD SIZE',m=>m.map+' n='+(m.n>4?'5-8':m.n),men);
tab('A. DEPOT 9\'S CONTAINER YARD',m=>m.yard?'yard '+m.cat:null,men.filter(m=>m.yard));
const cases=A.filter(r=>r.res==='move'),nc=A.filter(r=>r.res!=='move');
L.push(`A. ${A.length} cases followed (${A.filter(r=>r.finger).length} by a real finger); ${nc.length} where the taps gave no move (${JSON.stringify(nc.slice(0,4).map(r=>[r.map,r.cat,r.res]))}); a group's second tap on the same spot sent them in ${cases.filter(r=>r.n>1&&r.two).length} of ${cases.filter(r=>r.n>1).length}; walking time p50 ${(()=>{const t=cases.map(r=>r.t).sort((a,b)=>a-b);return t.length?t[Math.floor(t.length/2)]:0;})()} s; a map change or the game ending on the way ${cases.filter(r=>r.map!==r.map0).length}`);
// B
const fm=B.filter(r=>r.res==='move').flatMap(r=>r.men.map(m=>Object.assign({cat:r.cat,n:r.n,map:r.map,yard:r.yard,ti:r.ti},m)));
const ranTo=m=>m.why==='ok'?'stayed':m.thingNow<0?'ran to open ground':m.thingNow===m.thing?'ran along the same thing':'ran to another thing';
L.push('B. UNDER FIRE (one of theirs at the threat, alerted and firing): '+B.length+' cases, '+B.filter(r=>r.res!=='move').length+' not run ('+JSON.stringify([...new Set(B.filter(r=>r.res!=='move').map(r=>r.res))])+')');
for(const cv of[1,0]){const a=fm.filter(m=>m.cov===cv),c=f=>a.filter(f).length;
  L.push(`  ghost ${cv?'GREEN (in cover from him)':'RED (not in cover from him)'}: ${a.length} men; reached the ghost ${c(m=>m.atT!=null)}; still on it at the end ${c(m=>m.why==='ok')}; ran (the run to cover) ${c(m=>m.why==='dash'||m.orders.some(o=>o[1]==='dash'))}; shifted (the shift to cover) ${c(m=>m.why==='order')}; got out of a grenade's way ${c(m=>m.why==='dodge')}; `+
    ['ran along the same thing','ran to another thing','ran to open ground'].map(w=>w+' '+c(m=>ranTo(m)===w)).join(', ')+'; their distance p50 '+(()=>{const d=a.filter(m=>m.why!=='ok').map(m=>m.d).sort((x,y)=>x-y);return d.length?d[Math.floor(d.length/2)].toFixed(1)+' max '+d[d.length-1].toFixed(1):'-';})());}
const txt=L.join('\n');console.log(txt);
if(OUT){fs.writeFileSync(path.join(OUT,'arrive.json'),JSON.stringify({A,B}));fs.writeFileSync(path.join(OUT,'arrive.txt'),txt+'\n');}
const bad=men.filter(m=>m.why!=='ok');
ok(cases.length>=100*MAPS.length*PAGES.length,'cases followed to the end: '+cases.length+' ('+men.length+' men)');
ok(nc.length===0,'every case that moved when judged moved when given for real',nc.slice(0,4).map(r=>[r.map,r.cat,r.res,r.c.sx,r.c.sy]));
ok(cases.filter(r=>r.n>1).every(r=>r.two),'a group: the first tap shows the ghosts, the same spot tapped again sends them',cases.filter(r=>r.n>1&&!r.two).length);
ok(bad.length===0,'with nobody shooting, every man ends within 1.5 of his ghost',{n:bad.length,first:bad.slice(0,6).map(m=>[m.map,m.cat,m.n,m.id,m.why,m.d,[m.gx,m.gy],[m.x,m.y],m.orders])});
ok(men.every(m=>!m.orders.length),'and once given, nothing sets a man off somewhere else on the way or after (no run or shift to cover, no regrouping)',men.filter(m=>m.orders.length).slice(0,4).map(m=>[m.map,m.cat,m.id,m.orders]));
ok(A.filter(r=>r.finger).length>=4*MAPS.length*PAGES.length/3&&A.filter(r=>r.finger).every(r=>r.res==='move'),'a real finger on the canvas gives the same',A.filter(r=>r.finger).map(r=>r.res));
ok(cases.every(r=>r.map===r.map0),'no case walked them off the map',cases.filter(r=>r.map!==r.map0).map(r=>[r.map0,r.map,r.cat]));
ok(B.filter(r=>r.res==='move').length>=FIRE*MAPS.length*PAGES.length/3||FIRE===0,'under fire measured: '+B.filter(r=>r.res==='move').length+' cases');
ok(errs.length===0,'no errors',errs.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');process.exitCode=fails?1:0;   // (a failure fails the run, as the other tests' exit does)
}finally{await b.close();srv.close();}
})();
