/* C4 at set places (the rework, docs/rework-draft.md: Kilo Relay's radio tower first, to teach it; the depot's production
   line next). A place is a thing to use (interior.js's ACTS), PLANT C4: one man walks up and sets it (C4.plant s), then he
   runs clear by himself and it goes off C4.fuse s later, or, for a remote charge (`remote`), when c4Detonate is called.
   The blast is combat.js's explode, bigger than a grenade's (C4.R, C4.D), so whatever a grenade or rocket does to a
   place (level1.js's l1Blast through tankBlast) a charge does too; `o.blast(c)` runs after it for anything more.
   c4Site(o): o = {id, map, x, y, r, standY, label, avail(), blast(c), remote, done, own}. ---------- */
const C4={plant:3,fuse:8,away:110,R:70,D:130};
let c4s=[];
function c4Site(o){
  ACTS.push({id:o.id,map:o.map,x:o.x,y:o.y,r:o.r||18,standY:o.standY||0,solo:true,secs:C4.plant,col:'#ff7a5a',c4:o,head:o.head,headCol:o.headCol,short:o.short,   // (head, short: one pill for two names, interior.js's drawActs)
    get label(){return o.label||'PLANT C4';},
    avail:()=>!o.done&&!c4s.some(c=>c.site===o)&&(!o.avail||o.avail()),
    act:u=>c4Set(u,o)});
}
function c4Set(u,o){
  const c={site:o,x:o.x,y:o.y,at:o.remote?Infinity:simT+C4.fuse,by:u};c4s.push(c);
  if(u.stats)u.stats.items++;
  if(o.remote){callout(u,'Charge set',C.warn);return c;}
  callout(u,'Charge set! Get clear!',C.warn);
  // he runs clear, and so does anyone else of ours standing inside its blast who isn't on something of his own
  c.ran=[];const taken=[];
  for(const v of players){
    if(!alive(v)||v.downed||v.carried||(v!==u&&(hyp(v.x-o.x,v.y-o.y)>C4.R+15||v.carry||v.path.length)))continue;
    const p=c4Clear(v,o,taken);if(p){v.path=p;v.lastOrder=simT;v.gaitForce='run';c.ran.push(v);if(v!==u)callout(v,'Moving clear',C.warn);}
  }
  banner(`C4 set. ${C4.fuse} seconds. Get clear of it.`,2400);
  return c;
}
function c4Clear(v,o,taken){   // the nearest cover point outside the blast (out of its sight if there's one), not one a mate is going to
  let best=null,bs=-1e9;
  for(const p of coverPts){const d=hyp(p.x-o.x,p.y-o.y);if(d<C4.away||d>C4.away+120||taken.some(t=>hyp(t.x-p.x,t.y-p.y)<12))continue;const s=(los(o.x,o.y,p.x,p.y)?0:2)-hyp(p.x-v.x,p.y-v.y)/80;if(s>bs){bs=s;best=p;}}
  if(!best)return null;taken.push(best);return findPath(v.x,v.y,best.x,best.y);
}
function c4Detonate(filter){   // remote charges: all of them, or those whose site passes `filter`
  for(const c of c4s)if(c.at===Infinity&&(!filter||filter(c.site)))c.at=simT;
}
function c4Tick(){
  for(let i=c4s.length-1;i>=0;i--){
    const c=c4s[i];if(simT<c.at)continue;c4s.splice(i,1);
    if(c.site.map!==MAPID)continue;
    c.site.done=true;explode(c.x,c.y,c.by,false,C4.R,C4.D,!!c.site.own);   // (own: the mission's own charge, depot.js)
    for(let k=0;k<3;k++)booms.push({x:c.x+(Math.random()-.5)*24,y:c.y+(Math.random()-.5)*24,t:-k*.08,size:1.25});
    for(const v of c.ran||[])if(v.gaitForce==='run')v.gaitForce=null;
    if(c.site.blast)c.site.blast(c);
  }
}
function c4Draw(now){   // the charge's light and its count, and its blast's reach while it counts
  const pulse=(Math.sin(now*9)+1)/2;
  for(const c of c4s){
    if(c.site.map!==MAPID)continue;const[sx,sy]=toS(c.x,c.y,4);if(toSBack)continue;
    ox.fillStyle=pulse>.5?'#ff3b2a':'#7a1510';ox.beginPath();ox.arc(sx,sy,4,0,TAU);ox.fill();
    pillAt(c.at===Infinity?'C4 · ARMED':`C4 · ${Math.max(0,c.at-simT).toFixed(1)}`,sx,sy-12,'#ff6a50');
    if(c.at!==Infinity){gPath(c.x,c.y,C4.R);ox.strokeStyle='rgba(255,70,50,.4)';ox.setLineDash([4,6]);ox.lineWidth=1.3;ox.stroke();ox.setLineDash([]);}
  }
}
function c4Reset(){c4s=[];}
