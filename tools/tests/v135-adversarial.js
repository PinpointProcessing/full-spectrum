// v135, the placing against a finger that goes anywhere (Bryan, playing Version 173: "If we can't make sure that works precisely
// the. The whole game will fail."): real taps (the pointer down and up on the page) at random pixels, from random cameras (turned,
// zoomed, tilted toward the horizon, anywhere over the map), on all three maps, 1, 2 or 4 men picked, standing where they came
// ashore or somewhere near; each judged by v135-place.js's judge from its own ray (PL.cast: what the eye sees under the finger),
// and on top of that: every ghost on ground a man can stand on with a way to it, nobody the far side of a wall or fence from where
// the finger is, one man on open ground right on the finger, nothing shown when they could have gone. Seeded: the same run twice.
//   node tools/tests/v135-adversarial.js [port] [outdir]      N= taps a map and page (500), MAPS=, PAGES=, SEED=
//   CASES=file.json (since v140): the taps of an earlier run's bad.json or taps.json made again, each on its own map and page
//   (the camera, the pixel, the men and the threat as recorded; what's under the finger worked out afresh), on this tree or another
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const HARNESS=process.env.HARNESS||path.resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);const {boot,SIZE}=require('./v135-place.js');
const PORT=+process.argv[2]||9766,OUT=process.argv[3]||process.env.OUT,ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
const CASES=process.env.CASES?JSON.parse(fs.readFileSync(process.env.CASES,'utf8')):null;
const N=+process.env.N||500,MAPS=CASES?[...new Set(CASES.map(c=>c.map))]:(process.env.MAPS||'l1,l2,l3').split(','),PAGES=CASES?[...new Set(CASES.map(c=>c.page))]:(process.env.PAGES||'phone,wide').split(','),SEED=+process.env.SEED||1;
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
// in the page: a random case, the pixel, and what the eye sees there
function ADV(){
  PL.advMake=(i,seed,map,page,F)=>{PL.seed(seed+i*7919);const{rnd,pick,homeSq,mkThreat,TH,SKIP,alongOf,sideLen,reach}=PL;
    const n=F?F.n:pick([1,2,4]);let C=F?{x:F.cam[0],y:F.cam[1]}:null;for(let k=0;k<60&&!C;k++){const p={x:VB.x0+20+rnd()*(VB.x1-VB.x0-40),y:VB.z0+20+rnd()*(VB.z1-VB.z0-40)};if(isFree(p.x,p.y,8)&&findPath(PL.home[0][0],PL.home[0][1],p.x,p.y))C=p;}
    if(!C)return{why:'nocentre'};
    const sq=F?F.sq.map(q=>q.slice()):homeSq();
    if(!F&&rnd()<.6){   // the picked men somewhere near the view's middle, 1.2 m or more apart, with a way to it
      const pts=[];for(let k=0;k<200&&pts.length<n;k++){const a=rnd()*Math.PI*2,d=40+rnd()*200,p={x:C.x+Math.cos(a)*d,y:C.y+Math.sin(a)*d};if(isFree(p.x,p.y,8)&&pts.every(q=>hyp(q.x-p.x,q.y-p.y)>=14)&&findPath(p.x,p.y,C.x,C.y))pts.push(p);}
      if(pts.length===n)pts.forEach((p,k)=>{sq[k]=[+p.x.toFixed(1),+p.y.toFixed(1)];});}
    const c={map,page,cat:'adv',n,sq,th:F?F.th:mkThreat(pick(TH),C),cam:F?F.cam.slice():[+C.x.toFixed(1),+C.y.toFixed(1),+(1+rnd()*5).toFixed(2),+((rnd()*2-1)*Math.PI).toFixed(3),+(rnd()*.6).toFixed(3)]};
    PL.setup(c);PL.s0=sel.slice();PL.last=null;
    let sx=0,sy=0,el=null;const r=ov.getBoundingClientRect();
    if(F){sx=F.sx;sy=F.sy;el=document.elementFromPoint(r.left+sx,r.top+sy);}
    else for(let k=0;k<40;k++){sx=12+Math.round(rnd()*(cw-24));sy=12+Math.round(rnd()*(ch-24));el=document.elementFromPoint(r.left+sx,r.top+sy);if(el===ov)break;}
    if(el!==ov)return{why:'hud'};
    const k=PL.cast(sx,sy);if(!isFinite(k.x)||!isFinite(k.y))return{why:'sky'};c.sx=sx;c.sy=sy;c.man=PL.manAt(sx,sy);   // (v136: on one of the picked men: v135-place.js's PL.manAt)
    const T=k.o,ti=T?objs.indexOf(T):-1;let it=null,cat='ground';
    if(T){if(T.door||T.disk||SKIP.has(T.kind))return{why:'kind:'+T.kind};
      if(k.face!=='T'){const S=k.face,a=alongOf(T,S,k),P=PL.sidePt(T,S,a,11);if(!isFree(P.x,P.y,8)){it={k:'near',ti,x:+P.x.toFixed(3),y:+P.y.toFixed(3)};cat='blocked';}else{it={k:'side',ti,S:[S],a:+a.toFixed(3)};cat='face';}}
      else{const ts=PL.topSides(T,k);if(!ts.S.length)return{why:'notop'};it={k:'side',ti,S:ts.S,a:[+k.x.toFixed(3),+k.y.toFixed(3)]};cat='top';c.why=ts.why;}}
    else{const P={x:k.x,y:k.y};if(P.x<VB.x0||P.x>VB.x1||P.y<VB.z0||P.y>VB.z1)return{why:'offmap'};
      if(zoneAt(P.x,P.y))return{why:'ring'};if(objs.some(o=>o.kind==='water'&&inRect(P.x,P.y,o)))return{why:'water'};
      if(objs.some(o=>(o.kind==='void'||o.kind==='drop'||o.kind==='pit')&&inRect(P.x,P.y,o)))return{why:'void'};
      const F=k.through.find(o=>inRect(P.x,P.y,o));   // the ground seen through a thing gone see-through, inside its footprint: its nearest side
      if(F){const fi=objs.indexOf(F),ed={N:P.y-F.y,S:F.y+F.h-P.y,W:P.x-F.x,E:F.x+F.w-P.x},S=['N','E','S','W'].sort((p,q)=>ed[p]-ed[q])[0];it={k:'side',ti:fi,S:[S],a:+alongOf(F,S,P).toFixed(3)};cat='fade';}
      else if(n>1){let B=null,bd=16.01;for(const o of objs){if(o.door||!(objHeight(o)>0)||o.kind==='tower')continue;const d=rectDist(P.x,P.y,o);if(d<bd){bd=d;B=o;}}   // a group's tap on the ground beside a thing: against it
        if(B){if(SKIP.has(B.kind)||B.disk)return{why:'near:'+B.kind};const dx=Math.max(B.x-P.x,P.x-B.x-B.w),dy=Math.max(B.y-P.y,P.y-B.y-B.h),X=P.x<B.x+B.w/2?'W':'E',Y=P.y<B.y+B.h/2?'N':'S';
          const SS=(dx>0&&dy>0?[X,Y]:[dx>dy?X:Y]).filter(S=>reach(B,S,P));
          if(SS.length){it={k:'side',ti:objs.indexOf(B),S:SS,a:SS.length>1?[+P.x.toFixed(3),+P.y.toFixed(3)]:+alongOf(B,SS[0],P).toFixed(3)};cat=SS.length>1?'corner':'ground6';}}}
      if(!it)it={k:'ground',x:+P.x.toFixed(3),y:+P.y.toFixed(3)};}
    c.cat=cat;c.it=it;c.ti=ti;c.kind=T?T.kind:'ground';c.seen=k.through.length;PL.advC=c;
    return{x:r.left+sx,y:r.top+sy,c};};
  // could a row of n stand with its middle within 10 of P: across the line to the nearest threat, along it, or along the map's two
  // lines; 20, 16 or 12 apart (15 or more when one stands in front of another as they'll face); every place ground they can get to,
  // in sight of P and on its side of every wall, and not on a man who isn't picked
  PL.rowFits=(P,n)=>{let th=threats().filter(Boolean);if(!th.length)th=[{x:P.x,y:P.y-200}];let ne=th[0];for(const t of th)if(hyp(t.x-P.x,t.y-P.y)<hyp(ne.x-P.x,ne.y-P.y))ne=t;
    const dl=hyp(ne.x-P.x,ne.y-P.y)||1,fx=(ne.x-P.x)/dl,fy=(ne.y-P.y)/dl,oth=players.filter(u=>!u.dead&&!sel.includes(u));
    for(const[ux,uy]of[[-fy,fx],[fx,fy],[1,0],[0,1]]){const inl=Math.abs(ux*fx+uy*fy)>.71;for(const sp of[20,16,12]){if(inl&&sp<15)continue;
      for(let k=-10;k<=10;k+=1){let okr=true;for(let i=0;i<n&&okr;i++){const al=k+(i-(n-1)/2)*sp,p={x:P.x+ux*al,y:P.y+uy*al};okr=PL.canGo(p)&&los(P.x,P.y,p.x,p.y)&&!PL.wallX(P,p)&&oth.every(u=>hyp(u.x-p.x,u.y-p.y)>=10);}if(okr)return true;}}}
    return false;};
  // after the real tap: what came of it, judged
  PL.advJudge=()=>{const c=PL.advC,s0=PL.s0,as=PL.last||(preview&&preview.as)||null,picked=sel.length!==s0.length||sel.some((u,i)=>u!==s0[i]);
    const g=as?as.map(a=>[+a.x.toFixed(1),+a.y.toFixed(1),a.cov?1:0,a.cp?1:0,a.u.id]):null,rec=Object.assign({},c,{g,res:picked?'picked':PL.icpt?'icpt:'+PL.icpt:g&&g.length?'move':players.some(u=>u.focusTank)?'icpt:barrel':'none'});   // (icpt:barrel: a tap by Hollis Station's fire barrel is an order to shoot it, as PL.tap has it)
    if(picked)sel=s0;preview=null;for(const u of players){u.path=[];u.focusTank=null;u.focus=null;u.lastOrder=-99;}PL.icpt=null;PL.last=null;mode=null;
    if(c.man){rec.man=c.man.open?'open':'at';if(c.man.open){rec.v=rec.res==='picked'?'picked':'manopen';return rec;}if(rec.res!=='move'){rec.v=rec.res==='none'?'none!':rec.res==='picked'?'manpick':rec.res;return rec;}}   // (v136: standing in the open a tap on him picks him; against a thing it moves them, judged below at his side of it, where he stands)
    if(rec.res==='none'){   // nothing shown: only right where nobody can stand or get to (the ground tapped, or anywhere along the side it means)
      const I=c.it,live=I.k==='ground'?PL.canGo({x:I.x,y:I.y}):I.k==='near'?false:I.S.some(S=>PL.reach(objs[I.ti],S,Array.isArray(I.a)?{x:I.a[0],y:I.a[1]}:PL.sidePt(objs[I.ti],S,I.a,0)));rec.v=live?'none!':'none';return rec;}
    if(rec.res!=='move'){rec.v=rec.res;return rec;}
    const I=c.man&&c.man.ti!=null?{k:'side',ti:c.man.ti,S:c.man.S,a:c.man.a}:c.it,J=PL.judge;let j;
    // the ground tapped, or where nobody can stand or get to there, the smallest step off it they can (on its side of every wall)
    // (the step: s, the least distance to ground they can get to on its side of every wall, in half units; it may go any way, so of
    //  the places no further than s+1.5 from the finger the one nearest the men is the place they're judged from. The first version
    //  stepped the first way it found and flagged 18 one-man taps the game had stepped as short a way, another way)
    // (ground they can stand on there: in sight of the finger and on its side of every wall, and as the game keeps its distance from
    //  the men not picked, 10, or 15 straight in front of or behind one as they'll face. Without the sight rule the step went through
    //  a train car from the strip behind it; without the men, one man was 2.4 off a finger 8 from one of them)
    const oth=players.filter(u=>!u.dead&&!u.carriedBy&&!sel.includes(u)),th0=threats().filter(Boolean);let ne=th0[0]||{x:I.x,y:I.y-200};for(const t of th0)if(hyp(t.x-I.x,t.y-I.y)<hyp(ne.x-I.x,ne.y-I.y))ne=t;
    const clear=q=>oth.every(u=>{const d=hyp(u.x-q.x,u.y-q.y);if(d<10-.01)return false;if(d>=15-.01)return true;const fx=ne.x-q.x,fy=ne.y-q.y;return Math.abs((u.x-q.x)*fx+(u.y-q.y)*fy)<=.71*d*(hyp(fx,fy)||1);});
    const P0={x:I.x,y:I.y},mid={x:g.reduce((t,q)=>t+q[0],0)/g.length,y:g.reduce((t,q)=>t+q[1],0)/g.length},can=q=>PL.canGo(q)&&!PL.wallX(P0,q)&&los(P0.x,P0.y,q.x,q.y)&&clear(q);let P=P0,s=0,band=[P0];
    // (a degree apart all the way round: a finger 3 into the strip between a train car and the map's top edge has a wedge of about
    //  3.5 degrees past the car's end where a man can stand in its sight, and 64 ways round stepped over it to 'nothing within 10 m')
    if(I.k==='ground'&&!can(P0)){s=100;band=[];out:for(let r=.5;r<=100;r+=.5)for(let i=0;i<360;i++){const a=i/360*Math.PI*2,q={x:P0.x+Math.cos(a)*r,y:P0.y+Math.sin(a)*r};if(can(q)){s=r;break out;}}
      let bd=1e9;for(let r=s;r<=s+1.5;r+=.25)for(let i=0;i<360;i++){const a=i/360*Math.PI*2,q={x:P0.x+Math.cos(a)*r,y:P0.y+Math.sin(a)*r};if(can(q)){band.push(q);const d=hyp(q.x-mid.x,q.y-mid.y);if(d<bd){bd=d;P=q;}}}}
    rec.step=s;
    if(I.k==='side')j=J.side(objs[I.ti],I.S,I.a,g,c.n,c.cat==='ground6'||c.cat==='corner'||c.cat==='fade');else if(I.k==='near')j=J.near({x:I.x,y:I.y},objs[I.ti],g,c.n);else{j=J.ground(P,g,c.n);   // (off or away, but no row of them fits with its middle within 10 of the place: slid as far as it had to be, judged by whether it still reaches the finger)
      // (the place: any of the least steps off ground nobody can stand on, not only the one nearest them; from the one the game took, a
      //  row may need more slide than from another. Seed 2 had a finger 5 from the map's edge and 13 from a fence: no row fits within 10
      //  of the step straight back from the edge, the game's, and one does from a step 4 along, which was the one judged)
      const reachOK=Q=>{const ds=g.map(q=>hyp(q[0]-Q.x,q[1]-Q.y));return g.every(q=>los(Q.x,Q.y,q[0],q[1])&&!PL.wallX(Q,{x:q[0],y:q[1]}))&&Math.min(...ds)<=20&&Math.max(...ds)<=(c.n-1)*20+14;};
      if(j.v==='off'||j.v==='away'){const st=Math.max(1,Math.ceil(band.length/200));if(band.some((Q,i)=>i%st===0&&!PL.rowFits(Q,c.n)&&reachOK(Q)))j=Object.assign({},j,{v:'ok',slid:1});}}
    Object.assign(rec,j);const extra=[];
    if(g.some(q=>!isFree(q[0],q[1],8)))extra.push('unstandable');
    if(as.some(a=>!a.path&&!(hyp(a.u.x-a.x,a.u.y-a.y)<2)))extra.push('noway');
    // the finger's own place: the ground tapped, or 11 out from the side of it the most of them stand at
    let F=null;if(I.k==='ground')F=P;else if(I.k==='near')F={x:I.x,y:I.y};else{const T=objs[I.ti];let bs=null,bn=0;for(const S of I.S){const m=g.filter(q=>PL.inHalf(T,S,{x:q[0],y:q[1]})).length;if(m>bn){bn=m;bs=S;}}
      if(bs){const a=Array.isArray(I.a)?PL.alongOf(T,bs,{x:I.a[0],y:I.a[1]}):I.a;F=PL.sidePt(T,bs,Math.min(Math.max(a,0),PL.sideLen(T,bs)),11);}}
    if(F&&PL.canGo(F)&&g.some(q=>PL.wallX(F,{x:q[0],y:q[1]})))extra.push('acrosswall');
    if(I.k==='ground'&&c.n===1&&PL.canGo(F)&&hyp(g[0][0]-F.x,g[0][1]-F.y)>1.5)extra.push('notonfinger');   // (F: the finger's ground, or the place a least step off it nearest him)
    if(extra.length){rec.extra=extra;if(rec.v==='ok'||rec.v==='row2'||rec.v==='row3')rec.v=extra[0];}
    return rec;};
}
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const all=[],skips={},errs=[];const t0=Date.now();
try{
  for(const pg of PAGES){const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,SIZE[pg]);const ev=(f,a)=>page.evaluate(f,a);
    for(const lv of MAPS){const r=await boot(page,lv);if(r.busy){ok(false,'ashore in '+lv,r);continue;}await ev(ADV);
      // the real finger: the same handlers the page's own taps go through, with the frame loop stopped
      if(CASES){for(const F of CASES.filter(c=>c.map===lv&&c.page===pg)){const m=await ev(([lv,pg,F])=>PL.advMake(0,1,lv,pg,F),[lv,pg,F]);
          if(!m.x){console.log('not tapped ('+m.why+')',JSON.stringify([F.cam,F.sx,F.sy]));continue;}
          await page.mouse.move(m.x,m.y);await page.mouse.down();await page.mouse.up();const rec=await ev(()=>PL.advJudge());all.push(rec);
          console.log('again',lv,pg,'was',F.v,'now',rec.v,JSON.stringify({cat:rec.cat,kind:rec.kind,it:rec.it,g:rec.g,far:rec.far,cErr:rec.cErr,step:rec.step,extra:rec.extra}));}
        continue;}
      let made=0;for(let i=0;i<N*3&&made<N;i++){const m=await ev(([i,s,lv,pg])=>PL.advMake(i,s,lv,pg),[i,SEED*100003+(lv.charCodeAt(1)*31)+(pg==='wide'?17:0),lv,pg]);
        if(!m.x){skips[m.why]=(skips[m.why]||0)+1;continue;}
        await page.mouse.move(m.x,m.y);await page.mouse.down();await page.mouse.up();made++;
        let rec=await ev(()=>PL.advJudge());
        if(rec.res==='none'){   // (nothing at all: the same case once more. The finger's down and up are two messages to the page, and a page busy for 380 ms between them, which a frame drawn here takes, holds instead of tapping: input.js's hold timer starts the lasso. Seed 2 had one; again, the same tap moved them)
          const m2=await ev(([i,s,lv,pg])=>PL.advMake(i,s,lv,pg),[i,SEED*100003+(lv.charCodeAt(1)*31)+(pg==='wide'?17:0),lv,pg]);
          if(m2.x){await page.mouse.move(m2.x,m2.y);await page.mouse.down();await page.mouse.up();rec=Object.assign(await ev(()=>PL.advJudge()),{retried:1});}}
        all.push(rec);}
      console.log(lv,pg,'taps',made,'in',((Date.now()-t0)/1000).toFixed(0)+'s');}
    errs.push(...errors);await page.context().close();}
}finally{await b.close();srv.close();}
// the numbers
const cnt=(a,f)=>a.filter(f).length,BAD=['other','side','away','off','clash','none!','unstandable','noway','acrosswall','notonfinger','manpick','manopen'];
const by=(key)=>{const m=new Map();for(const r of all){const k=key(r);if(!m.has(k))m.set(k,[]);m.get(k).push(r);}return[...m].sort((x,y)=>String(x[0]).localeCompare(String(y[0])));};
const line=(k,a)=>'  '+String(k).padEnd(22)+String(a.length).padStart(6)+String(cnt(a,r=>r.res==='picked')).padStart(8)+String(cnt(a,r=>/^icpt/.test(r.res))).padStart(6)+String(cnt(a,r=>r.v==='none')).padStart(6)+String(cnt(a,r=>r.res==='move')).padStart(7)+' | '+BAD.map(v=>String(cnt(a,r=>r.v===v)).padStart(Math.max(4,v.length))).join(' ')+' |'+String(cnt(a,r=>r.v==='ok'||r.v==='row2'||r.v==='row3')).padStart(6);
const head='  '+'group'.padEnd(22)+'  taps  picked  icpt  none  moved | '+BAD.map(v=>v.padStart(Math.max(4,v.length))).join(' ')+' |    ok';
const T=[`V135 ADVERSARIAL: ${all.length} real taps at random pixels (${Math.round((Date.now()-t0)/1000)} s), seed ${SEED}`,'BY MAP AND PAGE',head,...by(r=>r.map+' '+r.page).map(([k,a])=>line(k,a)),'BY WHAT THE EYE SEES UNDER THE FINGER',head,...by(r=>r.cat).map(([k,a])=>line(k,a)),'BY SQUAD',head,...by(r=>'n='+r.n).map(([k,a])=>line(k,a)),
  'NOT TAPPED (the pixel was the HUD, the sky, off the map, water, a ring, a void, or a kind the judge leaves out): '+JSON.stringify(skips),
  'OPEN GROUND WHERE NO ROW FITS ON THE FINGER (a wall, a fence, the edge or a pocket in the way; judged by whether the row still reaches the finger): '+all.filter(r=>r.slid).length+' of '+all.filter(r=>r.res==='move'&&r.it&&r.it.k==='ground'&&r.n>1).length+' group taps on open ground; one man stepped off ground nobody can stand on: '+all.filter(r=>r.res==='move'&&r.n===1&&r.step>0).length,
  'TAPPED TWICE (the first came to nothing: read as a hold): '+all.filter(r=>r.retried).length+', of them still nothing: '+all.filter(r=>r.retried&&r.res==='none').length];
const txt=T.join('\n');console.log(txt);
const bad=all.filter(r=>BAD.includes(r.v));
if(OUT){fs.writeFileSync(path.join(OUT,'taps.json'),JSON.stringify(all));fs.writeFileSync(path.join(OUT,'bad.json'),JSON.stringify(bad));fs.writeFileSync(path.join(OUT,'table.txt'),txt+'\n');}
ok(CASES?all.length>0:all.length>=N*MAPS.length*PAGES.length*.9,'taps made: '+all.length);
for(const v of BAD)ok(cnt(all,r=>r.v===v)===0,'no tap gives '+v,{n:cnt(all,r=>r.v===v),first:bad.filter(r=>r.v===v).slice(0,3).map(r=>[r.map,r.page,r.cat,r.kind,r.ti,r.n,r.cam,r.sx,r.sy,r.g&&r.g.map(q=>[q[0],q[1]])])});
ok(errs.length===0,'no errors',errs.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');process.exit(fails?1:0);
})();
