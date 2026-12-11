// v136, Bryan's two answers after Version 174 (asked after v135 made the finger say where the men go):
//  1. "When your men stand against a box and you tap that box right where one of them is, the tap selects that man instead of
//     moving the group. Should it move the group instead?" "yes let me do the group": with two or more selected, a tap on one
//     of them who stands against a thing moves the group against it, on his side of it, the row where he stands (input.js's
//     tapManAt, then combat.js's tapAssign); the second tap on him sends them. Standing in the open, the tap still picks just
//     him; a man who isn't selected, his team; with one selected, a tap on him the group on the cards again (v116, as before);
//     beside an explosive barrel, still just him (a tap on the barrel is an order to shoot it)
//  2. "a man you send to an exposed spot (red ghost) runs off to the nearest cover 1.5 s after your order. Keep that, make him
//     hold 6 s first, or never run on his own?" "hold for 3 seconds": shot at in the open, he holds the spot he was sent to
//     DASH.order (3) s once he's there, then runs for cover (combat.js's playerThink); a long walk doesn't use the 3 s up
//   node tools/tests/v136-tapman.js [port]
const {chromium}=require('playwright');const path=require('path');
const HARNESS=process.env.HARNESS||path.resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const {boot,SIZE}=require('./v135-place.js');
const PORT=+process.argv[2]||9800,ROOT=process.env.REPO||path.resolve(__dirname,'../..');
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};

/* ---------- the page's side: TM ---------- */
function TM(){
  const W=window.TM={};PL.live=true;   // (v135-place.js's LIB catches the orders a tap gives, so its cases change nothing: here they go through)
  const SID={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]};
  // a thing of this kind with room for n men in a row against side S, 11 out (12 apart, about its middle), and nothing else
  // within reach of them, so it's the one thing they stand against
  W.thing=(kinds,S,n,not)=>{for(const o of objs){if(!kinds.includes(o.kind)||!tapThing(o)||o.explosive||o===not)continue;const L=tapLen(o,S);if(L<12*n+4)continue;
      const a0=L/2-(n-1)*6,pts=[];for(let i=0;i<n;i++)pts.push(tapPt(o,S,a0+i*12,11));
      if(pts.every(p=>isFree(p.x,p.y,8)&&!objs.some(q=>q!==o&&tapThing(q)&&rectDist(p.x,p.y,q)<=22)))return{o,ti:objs.indexOf(o),pts:pts.map(p=>[p.x,p.y])};}
    return null;};
  // open ground: n spots 12 apart in a row, nothing a man could stand against within 30 of any
  W.open=(n,from)=>{for(let r=0;r<600;r+=20)for(let k=0;k<24;k++){const a=k/24*Math.PI*2,x=from[0]+Math.cos(a)*r,y=from[1]+Math.sin(a)*r,pts=[];for(let i=0;i<n;i++)pts.push({x:x+i*12,y});
      if(pts.every(p=>isFree(p.x,p.y,8)&&p.x>VB.x0+40&&p.x<VB.x1-40&&p.y>VB.z0+40&&p.y<VB.z1-40&&!objs.some(q=>tapThing(q)&&rectDist(p.x,p.y,q)<=30)))return pts.map(p=>[p.x,p.y]);}
    return null;};
  const put=(u,x,y)=>Object.assign(u,{x,y,path:[],lx:0,ly:0,lastOrder:-99,spotT:undefined,spotGo:null,dash:null,focus:null,focusTank:null,supT:null,downed:false,critical:false,carry:null,carriedBy:null,sup:0,exposeT:0,peek:null});
  // the men where the case puts them (the first ones listed), who's selected and on the cards, the camera over them
  W.setup=(at,selIds,cardIds,cam)=>{const P=players.filter(p=>!p.dead);P.forEach((u,i)=>put(u,PL.home[i][0],PL.home[i][1]));
    for(const[id,x,y]of at)put(players.find(p=>p.id===id),x,y);
    select(selIds.map(id=>players.find(p=>p.id===id)));cardGroup=cardIds.map(id=>players.find(p=>p.id===id));
    for(const e of enemies){e.seen=false;e.vis=false;e.last=null;}
    camT={x:cam[0],z:cam[1]};zoom=cam[2];yaw=cam[3];tilt=0;updateCamera();
    seeT=0;seeThrough(.13);for(const o of[...fadeObjs])o.fadeA=o.fadeTo??1;seeThrough(1e-4);   // (the fade as it has settled)
    preview=null;mode=null;fireOrderAt=-1e9;if(typeof tutStop==='function')tutStop();};
  // a man's body on the screen: feet, chest, head
  W.px=(id,h)=>{const u=players.find(p=>p.id===id);toSBack=false;const s=toS(u.x,u.y,h);return toSBack?null:[+s[0].toFixed(1),+s[1].toFixed(1)];};
  // a tap as the player gives it; what it did
  W.tap=(sx,sy)=>{const s0=sel.map(u=>u.id),under=unitAtScreen(sx,sy,false);tap(sx,sy);
    return{under:under&&under.id,s0,sel:sel.map(u=>u.id),pv:!!preview,g:preview&&preview.as?preview.as.map(a=>[+a.x.toFixed(1),+a.y.toFixed(1),a.u.id]):null,
      sent:players.filter(u=>u.path.length).map(u=>u.id),tank:players.some(u=>u.focusTank)};};
  // where ghosts stand against thing ti: the side each is on (within 14.5 of it), or '-'; how far along the side from x (gap
  // from the row's nearest end to it: 0 when x is within the row)
  W.sideOf=(ti,g)=>{const o=objs[ti];return g.map(q=>{if(rectDist(q[0],q[1],o)>14.5)return'-';return['N','E','S','W'].find(S=>S==='N'?q[1]<=o.y:S==='S'?q[1]>=o.y+o.h:S==='W'?q[0]<=o.x:q[0]>=o.x+o.w)||'?';});};
  W.gapAlong=(ti,S,g,x,y)=>{const o=objs[ti],al=p=>S==='N'||S==='S'?p[0]-o.x:p[1]-o.y,as=g.map(al),a=al([x,y]);return Math.max(0,Math.min(...as)-a,a-Math.max(...as));};
  // the hold: one man sent (as one man's tap sends him) to D, an alerted hostile at E firing at him (nobody can be hurt,
  // nobody else of theirs in it; he counts as firing at him all the time, E.shotAtT, so when he runs is the rule's doing and not
  // the time to the next burst); when he got there and when he ran
  W.hold=(D,E0,start,maxT)=>{const u=players.find(p=>p.id==='A1');players.filter(p=>!p.dead).forEach((p,i)=>put(p,PL.home[i][0],PL.home[i][1]));put(u,start[0],start[1]);
    const E=enemies.find(e=>!e.dead&&!e.surr&&!e.dormant&&!e.mon&&!e.dog&&!e.gunner&&!e.veh&&e.side==='E');
    for(const e of enemies){e.seen=false;e.vis=false;e.last=null;e.alerted=false;e.aware=0;e.awareC=0;e.lkp=null;e.hunt=null;e.target=null;}
    Object.assign(E,{x:E0[0],y:E0[1],path:[],route:null,hunt:null,zone:null,post:true,seen:true,last:{x:E0[0],y:E0[1]},alerted:true,aware:1,cool:.5,hp:1e6,sup:0,reach:600,nade:0,dead:false,downed:false});
    select([u]);contact=false;clearTeams();startContact(null,false,u,true);E.lkp={x:u.x,y:u.y,t:simT};
    const as=tapAssign([u],{x:D[0],y:D[1],obj:null});if(!as.length)return{res:'noassign'};const cov=!!as[0].cov,G=[as[0].x,as[0].y];commit(as);
    const t0=simT;let arr=null,ran=null,shotAt=0,lo=u.lastOrder;
    while(simT-t0<maxT){for(const e of enemies)if(e!==E){e.cool=Math.max(e.cool||0,9);e.nade=0;e.alerted=false;e.aware=0;}E.hp=1e6;E.nade=0;u.hp=100;u.downed=false;
      if(simT-(E.shotAtT??-99)<1e-6&&E.target===u)shotAt++;E.target=u;E.shotAtT=simT;update(1/30);
      if(arr==null&&!u.path.length&&hyp(u.x-G[0],u.y-G[1])<1.5)arr=simT-t0;
      if(ran==null&&u.lastOrder!==lo){ran=simT-t0;break;}}
    return{res:'ok',cov,ghost:G.map(v=>+v.toFixed(1)),arr:arr==null?null:+arr.toFixed(2),ran:ran==null?null:+ran.toFixed(2),dash:!!u.dash,shotAt,spotT:u.spotT!=null?+(u.spotT-t0).toFixed(2):null,
      walk:+hyp(start[0]-D[0],start[1]-D[1]).toFixed(0),dE:+hyp(E0[0]-D[0],E0[1]-D[1]).toFixed(0)};};
}

(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
  const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1`,SIZE.phone);
  const ev=(f,a)=>page.evaluate(f,a);
  let r=await boot(page,'l1');ok(r.map==='l1'&&!r.busy,'Kilo Relay, ashore',r);
  await ev(TM);
  r=await ev(()=>({fn:typeof tapManAt,order:DASH.order}));ok(r.fn==='function'&&r.order===3,'tapManAt is there; DASH.order is 3 s',r);

  // 1A: Alpha against a container's camera side (south, the camera from the south); a tap on Reyes' body, feet, chest and head
  const K=await ev(()=>TM.thing(['container'],'S',2));ok(!!K,'a container with room for two against its south side',K&&{ti:K.ti});
  if(K){
    const cam=[(K.pts[0][0]+K.pts[1][0])/2,K.pts[0][1]-10,2.6,0];
    const res=[];
    for(const h of[3,9,15]){await ev(([K,cam])=>TM.setup([['A1',...K.pts[0]],['A2',...K.pts[1]]],['A1','A2'],['A1','A2'],cam),[K,cam]);
      const p=await ev(h=>TM.px('A1',h),h);const t=await ev(p=>TM.tap(p[0],p[1]),p);
      t.side=t.g?await ev(([ti,g])=>TM.sideOf(ti,g),[K.ti,t.g]):null;t.gap=t.g?await ev(([ti,g,x,y])=>TM.gapAlong(ti,'S',g,x,y),[K.ti,t.g,...K.pts[0]]):null;t.h=h;res.push(t);}
    ok(res.every(t=>t.under==='A1'),'the finger is on Reyes (feet, chest, head)',res.map(t=>t.under));
    ok(res.every(t=>t.pv&&t.sel.join()==='A1,A2'&&t.g&&t.g.length===2),'each tap shows the group\'s ghosts, nobody picked out',res.map(t=>({pv:t.pv,sel:t.sel})));
    ok(res.every(t=>t.side&&t.side.every(s=>s==='S')),'both ghosts against the container\'s south side, where they stand',res.map(t=>t.side));
    ok(res.every(t=>t.gap!=null&&t.gap<=2),'the row where Reyes stands along it',res.map(t=>t.gap));
    ok(res.every(t=>JSON.stringify(t.g)===JSON.stringify(res[0].g)),'the same ghosts wherever on his body the finger is',res.map(t=>t.g));
    // the second tap on him sends them, and they walk onto the ghosts
    await ev(([K,cam])=>TM.setup([['A1',...K.pts[0]],['A2',...K.pts[1]]],['A1','A2'],['A1','A2'],cam),[K,cam]);
    const p=await ev(()=>TM.px('A1',9));const t1=await ev(p=>TM.tap(p[0],p[1]),p);const t2=await ev(p=>TM.tap(p[0],p[1]),p);
    const w=await ev(g=>{for(let i=0;i<300&&players.some(u=>u.path.length);i++)update(1/30);return players.filter(u=>u.id==='A1'||u.id==='A2').map(u=>{const q=g.find(q=>q[2]===u.id);return+hyp(u.x-q[0],u.y-q[1]).toFixed(2);});},t1.g);
    ok(t1.pv&&!t2.pv&&t2.sel.join()==='A1,A2',"the second tap on him sends them",{t1:t1.pv,t2:t2.pv,sel:t2.sel});
    ok(w.every(d=>d<=1.5),'each walks onto his ghost',w);
    // the tutorial's reading of a tap (level1.js's tutHit): the place, not the man
    await ev(([K,cam])=>TM.setup([['A1',...K.pts[0]],['A2',...K.pts[1]]],['A1','A2'],['A1','A2'],cam),[K,cam]);
    r=await ev(p=>{const h=tutHit(p[0],p[1]),m=tapManAt(unitAtScreen(p[0],p[1],false),p[0],p[1]);return{u:h.u&&h.u.id,tx:+h.tx.toFixed(1),ty:+h.ty.toFixed(1),mx:m&&+m.x.toFixed(1),my:m&&+m.y.toFixed(1)};},p);
    ok(r.u==null&&r.tx===r.mx&&r.ty===r.my,"the tutorial reads the tap as the place it moves them to",r);
    // one man selected (his card), standing there: a tap on him is the group on the cards again, as before
    await ev(([K,cam])=>TM.setup([['A1',...K.pts[0]],['A2',...K.pts[1]]],['A1'],['A1','A2'],cam),[K,cam]);
    r=await ev(p=>TM.tap(p[0],p[1]),p);ok(r.sel.join()==='A1,A2'&&!r.pv,'one man selected: a tap on him is the two on the cards again',r);
    // Bravo standing there and Alpha selected: a tap on Hayes is Bravo, as before
    await ev(([K,cam])=>TM.setup([['B1',...K.pts[0]],['B2',...K.pts[1]]],['A1','A2'],['A1','A2'],cam),[K,cam]);
    const pb=await ev(()=>TM.px('B1',9));r=await ev(p=>TM.tap(p[0],p[1]),pb);ok(r.under==='B1'&&r.sel.join()==='B1,B2'&&!r.pv,'a man who isn\'t selected: a tap on him is his team',r);
  }
  // 1A': the far side of a container, the container between the camera and them (gone see-through): a tap on Reyes through it
  const KN=await ev(()=>TM.thing(['container'],'N',2));ok(!!KN,'a container with room for two against its north side',KN&&{ti:KN.ti});
  if(KN){await ev(([KN,cam])=>{TM.setup([['A1',...KN.pts[0]],['A2',...KN.pts[1]]],['A1','A2'],['A1','A2'],cam);objs[KN.ti].fadeA=.28;},[KN,[(KN.pts[0][0]+KN.pts[1][0])/2,KN.pts[0][1]+30,2.6,0]]);   // (see-through, as seeThrough leaves a thing that hides one of ours)
    const pn=await ev(()=>TM.px('A1',9));r=await ev(p=>TM.tap(p[0],p[1]),pn);r.fade=await ev(ti=>+(objs[ti].fadeA??1).toFixed(2),KN.ti);r.side=r.g&&await ev(([ti,g])=>TM.sideOf(ti,g),[KN.ti,r.g]);
    ok(r.under==='A1'&&r.fade<.6&&r.pv&&r.side&&r.side.every(s=>s==='N'),'behind it from the camera (see-through): a tap on Reyes puts them against its far side, where they stand',r);}
  // 1B: low cover: sandbags, the men behind them on the camera's side, the finger's ray past Reyes' head going over them
  const SB=await ev(()=>{for(const S of['S','N']){const k=TM.thing(['sandbag'],S,2);if(k)return Object.assign(k,{S});}return null;});ok(!!SB,'sandbags with room for two against a side',SB&&{ti:SB.ti,S:SB.S});
  if(SB){const S=SB.S;
    const res=[];for(const[yw,h]of[[0,15],[0,9],[3.14,15],[3.14,9],[.6,12],[-.6,12]]){
      await ev(([SB,yw])=>TM.setup([['A1',...SB.pts[0]],['A2',...SB.pts[1]]],['A1','A2'],['A1','A2'],[(SB.pts[0][0]+SB.pts[1][0])/2,(SB.pts[0][1]+SB.pts[1][1])/2,2.6,yw]),[SB,yw]);
      const p=await ev(h=>TM.px('A1',h),h);if(!p)continue;const t=await ev(p=>TM.tap(p[0],p[1]),p);t.side=t.g?await ev(([ti,g])=>TM.sideOf(ti,g),[SB.ti,t.g]):null;
      t.cast=await ev(p=>{const k=tapTarget(p[0],p[1]);return{obj:k.obj?objs.indexOf(k.obj):-1,face:k.face||null};},p);t.yw=yw;t.h=h;res.push(t);}
    const on=res.filter(t=>t.under==='A1');
    ok(on.length>=4,'the finger on Reyes from four or more of six cameras',res.map(t=>[t.yw,t.h,t.under]));
    ok(on.every(t=>t.pv&&t.side&&t.side.every(s=>s===S)),'every such tap: the two against the bags on their own side ('+S+'), whatever the ray past him meets',on.map(t=>({yw:t.yw,h:t.h,cast:t.cast,side:t.side})));
  }
  // 1C: in the open: a tap on Reyes still picks just him
  const OP=await ev(()=>TM.open(2,PL.home[0]));ok(!!OP,'open ground for two');
  if(OP){await ev(([OP])=>TM.setup([['A1',...OP[0]],['A2',...OP[1]]],['A1','A2'],['A1','A2'],[OP[0][0]+6,OP[0][1]-10,2.6,0]),[OP]);
    const p=await ev(()=>TM.px('A1',9));r=await ev(p=>TM.tap(p[0],p[1]),p);ok(r.under==='A1'&&r.sel.join()==='A1'&&!r.pv,'in the open a tap on Reyes picks just him (v116)',r);
    r=await ev(p=>TM.tap(p[0],p[1]),p);ok(r.sel.join()==='A1,A2','and again: both, as before',r);}

  // 2: the hold. Open ground 18-25 m from one of theirs; Reyes sent there from close by and from 30 m off
  const H=await ev(()=>{
    for(let r=0;r<700;r+=25)for(let k=0;k<16;k++){const a=k/16*Math.PI*2,D={x:PL.home[0][0]+Math.cos(a)*r,y:PL.home[0][1]+Math.sin(a)*r};
      if(!isFree(D.x,D.y,8)||objs.some(q=>tapThing(q)&&rectDist(D.x,D.y,q)<=40))continue;
      for(let j=0;j<12;j++){const b=j/12*Math.PI*2,E={x:D.x+Math.cos(b)*220,y:D.y+Math.sin(b)*220};if(!isFree(E.x,E.y,8)||!los(E.x,E.y,D.x,D.y)||coverAt(D.x,D.y,E.x,E.y)!==0)continue;
        const near={x:D.x-Math.cos(b)*60,y:D.y-Math.sin(b)*60},far={x:D.x-Math.cos(b+Math.PI/2)*300,y:D.y-Math.sin(b+Math.PI/2)*300};
        if(!isFree(near.x,near.y,8)||!isFree(far.x,far.y,8)||!findPath(near.x,near.y,D.x,D.y)||!findPath(far.x,far.y,D.x,D.y))continue;
        return{D:[D.x,D.y],E:[E.x,E.y],near:[near.x,near.y],far:[far.x,far.y]};}}
    return null;});
  ok(!!H,'open ground 22 m from a spot one of theirs can stand on, with a short and a long way to it',H);
  if(H){const s=await ev(H=>TM.hold(H.D,H.E,H.near,12),H);
    ok(s.res==='ok'&&!s.cov,'a short move to a red ghost, shot at while he holds it',s);
    ok(s.arr!=null&&s.ran!=null&&s.ran-s.arr>=3-1e-6&&s.ran-s.arr<=3.5&&s.dash,'he holds it 3 s once he\'s there, then runs for cover',{arr:s.arr,ran:s.ran,held:s.ran!=null&&s.arr!=null?+(s.ran-s.arr).toFixed(2):null});
    const l=await ev(H=>TM.hold(H.D,H.E,H.far,20),H);
    ok(l.res==='ok'&&l.arr!=null&&l.arr>3,'a long move: he walks more than 3 s to it',{arr:l.arr,walk:l.walk});
    ok(l.ran!=null&&l.ran-l.arr>=3-1e-6&&l.ran-l.arr<=3.5,'and still holds it 3 s once he\'s there (from the order he\'d have run the moment he got there)',{arr:l.arr,ran:l.ran,held:l.ran!=null?+(l.ran-l.arr).toFixed(2):null});}

  // 1D: Hollis Station's fire barrel goes up like a fuel tank: two of ours beside it, a tap on one still picks him, nobody fires on it
  r=await boot(page,'l2');ok(r.map==='l2','Hollis Station',r);await ev(TM);
  const XB=await ev(()=>{const o=objs.find(q=>q.explosive);if(!o)return null;for(const S of['S','N','E','W']){const a=tapLen(o,S)/2,p=tapPt(o,S,a,9),q=tapPt(o,S,a,21);if(isFree(p.x,p.y,8)&&isFree(q.x,q.y,8))return{ti:objs.indexOf(o),S,pts:[[p.x,p.y],[q.x,q.y]]};}return null;});
  ok(!!XB,'the fire barrel, with room beside it',XB);
  if(XB){await ev(XB=>{for(const e of enemies){e.cool=99;e.nade=0;}TM.setup([['A1',...XB.pts[0]],['A2',...XB.pts[1]]],['A1','A2'],['A1','A2'],[XB.pts[0][0],XB.pts[0][1]+10,2.6,0]);},XB);
    const p=await ev(()=>TM.px('A1',9));r=await ev(p=>TM.tap(p[0],p[1]),p);ok(r.under==='A1'&&r.sel.join()==='A1'&&!r.tank&&!r.pv,'beside the fire barrel a tap on Reyes picks just him: no order to shoot it, no move',r);}

  ok(errors.length===0,'no page errors',errors.slice(0,5));
}finally{await b.close();srv.close();}
console.log(fails?fails+' FAILED':'ALL OK');process.exitCode=fails?1:0;
})();
