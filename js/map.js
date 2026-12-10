"use strict";
/* Map data and geometry queries (line of sight, cover, free space). One mission, five objectives, south to north
   (Bryan): 1 take the warehouse, 2 take the bridge over the canal, 3 take the container yard (a maze with a straight run under
   a heavy machine gun), 4 get the decryption
   key from inside the data center and lower the fortress drawbridge, 5 take the Headquarters (to come). */
const objs=[];
// FULL objects block sight, shots, throws and blasts. Chain-link fences and gates aren't in it (Bryan: you can see and throw
// through them); like everything else they still block movement.
const FULL=new Set(['machine','liftshaft','tcar','container','wall','truck','rack','booth','tower','tank','armor','office','garage','fortwall','gatehouse','gtower','bridge','pylon','dcblock',
  'owall','iwall','cabinet','pillar','liftwall','steeldoor','liftdoor','carddoor','void','xfmr','ctank','bus']);   // (the last two: Level 2's transformers and cooling tanks, level2.js)   // (the second line: the office building's inside, interior.js)
function O(kind,x,y,w,h,extra){objs.push(Object.assign({kind,x,y,w,h,full:FULL.has(kind)},extra||{}));}
const CK=[['#2e5759','TCNU'],['#6a3324','MSKU'],['#4a5230','CMAU'],['#5b2f2a','HLXU'],['#2c4a63','OOLU'],['#4f565b','TGHU'],['#7a5a22','CXDU'],['#3b3f6b','EGHU']];
const box=(x,y,w,h,k,stack=1)=>O('container',x,y,w,h,{col:CK[k%CK.length][0],tag:`${CK[k%CK.length][1]} ${(1000+k*397)%9000+1000}`,stack});
// perimeter fence (open at the dock in the south-west corner, where the water is; the fortress fills the north-east)
O('fence',175,H-8,W-175,8);O('fence',0,TOP,8,852-TOP);O('fence',W-8,TOP+200,8,-352-TOP-200);O('fence',W-8,-352,8,154,{eastGate:1});O('fence',W-8,-198,8,H+198);O('fence',0,TOP,460,8);
// the dock in the south-west corner, where the squad comes ashore by dinghy: water either side of a short wooden pier
O('water',0,852,120,48);O('water',142,852,33,48);
const DOCK={pier:{x:120,y:852,w:22,h:40},moor:{x:96,y:872},quay:852};

/* ---------- objective 1: the warehouse yard (south) ---------- */
// warehouse shell (x170-450, y260-560)
O('wall',170,260,115,10);O('wall',325,260,125,10);           // north, back door 285-325
O('wall',170,550,90,10);O('wall',360,550,90,10);             // south, roll door 260-360
O('wall',170,270,10,125);O('window',170,395,10,60);O('wall',170,455,10,95);   // west + window
O('wall',440,270,10,110);O('window',440,380,10,40);O('wall',440,420,10,30);O('wall',440,500,10,50); // east + window, door 450-500
for(const o of objs)if(o.kind==='wall'||o.kind==='window')o.clad='wh';   // (since v134: each building its own cladding, props.js's WALL_CLAD)
O('crate',258,470,30,14);O('crate',332,470,30,14);O('crate',210,505,24,14);O('crate',386,505,24,14);
O('crate',300,382,20,20);O('rack',205,300,80,14);O('rack',335,300,80,14);
O('container',40,700,104,34,{col:'#2e5759',tag:'TCNU 4410'});
O('container',184,742,34,104,{col:'#6a3324',tag:'MSKU 0927'});
O('sandbag',170,618,70,12);O('sandbag',170,630,12,30);O('sandbag',228,630,12,30);
O('sandbag',140,622,22,12);O('sandbag',250,622,22,12);
O('barrier',290,712,52,12);
O('truck',396,640,46,90,{col:'#3a4433'});
O('barrel',474,428,16,16,{col:'#3a5160'});O('barrel',474,446,16,16,{col:'#6b3a28'});
O('crate',508,520,28,28);
O('container',40,330,34,110,{col:'#4a5230',tag:'CMAU 7731'});
O('pallet',100,410,30,20);
O('barrel',110,520,16,16,{col:'#3a5160'});
O('container',520,240,34,110,{col:'#2c4a63',tag:'OOLU 5519'});
O('container',470,800,100,34,{col:'#4f565b',tag:'TGHU 3302'});
O('barrel',300,808,16,16,{col:'#6b3a28'});
// east of the yard: scattered containers on open ground
box(680,300,34,100,4,2);box(760,420,110,34,6);box(880,520,34,100,1);box(700,640,110,34,3,2);box(820,760,110,34,7);box(640,520,34,70,5);
O('barrel',900,330,16,16,{col:'#3a5160'});O('crate',760,560,26,26);

/* ---------- the canal and its crossings ---------- */
// three ways over: the main bridge (defended, objective 2), a sewer pipe in the west to crawl through (Bryan: small, you
// crawl; close enough to the bridge to make you nervous but out of its guards' sight: the west rifleman's view cone ends
// just short of its south mouth; nobody sees or shoots into or out of it) and a broken rail bridge (slow, exposed) in the
// east. CULVERT is the pipe's floor (16 wide: one nav cell's worth), TUNNEL the pipe from mouth to mouth.
const CANAL={y0:70,y1:134},MAINBR={x0:440,x1:512},CULVERT={x0:87,x1:103},RAILBR={x0:850,x1:890};
const TUNNEL={x0:CULVERT.x0,x1:CULVERT.x1,y0:CANAL.y0-6,y1:CANAL.y1+6};
O('water',0,CANAL.y0,CULVERT.x0,64);O('water',CULVERT.x1,CANAL.y0,MAINBR.x0-CULVERT.x1,64);O('water',MAINBR.x1,CANAL.y0,RAILBR.x0-MAINBR.x1,64);O('water',RAILBR.x1,CANAL.y0,W-RAILBR.x1,64);
const SLOW=[{x:TUNNEL.x0,y:TUNNEL.y0,w:TUNNEL.x1-TUNNEL.x0,h:TUNNEL.y1-TUNNEL.y0,k:1,hide:true,crawl:true},{x:RAILBR.x0,y:CANAL.y0-4,w:40,h:72,k:.5}];   // speed factor; in the pipe you crawl (CRAWL_SPEED) and can't be seen
function slowAt(x,y){return SLOW.find(z=>x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h);}
function hideAt(x,y){const z=slowAt(x,y);return z&&z.hide?z:null;}   // inside the sewer pipe

/* ---------- objective 2: the bridge's north end ---------- */
// (Bryan: moved back north, away from the warehouse, so its guards don't engage you the moment you've taken it)
O('rail',MAINBR.x0,CANAL.y0,4,CANAL.y1-CANAL.y0);O('rail',MAINBR.x1-4,CANAL.y0,4,CANAL.y1-CANAL.y0);   // the bridge's guardrails (Bryan: cover while crossing)
// the pillbox (Bryan's redesign): concrete to the waist, windows above, open at the back, a machine gun on a post mount in the
// front window (a gunner on it; once he's down a soldier can walk in and take it over). Its walls are half cover and don't block
// sight (the windows). PBOX.gun: where the gun stands, which way it faces, how far either side it swings (rad)
const PBOX={x0:538,y0:-8,x1:578,y1:34,gun:{x:558,y:25,ang:Math.PI/2,arc:1.15}};
O('pbwall',PBOX.x0,PBOX.y1-4,PBOX.x1-PBOX.x0,4);O('pbwall',PBOX.x0,PBOX.y0,4,PBOX.y1-PBOX.y0-4);O('pbwall',PBOX.x1-4,PBOX.y0,4,PBOX.y1-PBOX.y0-4);
// our side of the canal (Bryan: not enough cover near the canal; "add some pill boxes on our side, but not too much"): two small
// pillboxes either side of the bridge's south end, built like theirs but without a gun and open at the back (south). Their walls
// are heavy cover and don't block sight (the windows), so the squad can fight the bridge from them; the front walls face the MG
// nest, the pillbox's gun and the tower
const OUR_BOXES=[{x0:372,y0:168,x1:416,y1:204},{x0:536,y0:168,x1:580,y1:204}];
for(const b of OUR_BOXES){O('pbwall',b.x0,b.y0,b.x1-b.x0,4,{cover:2});O('pbwall',b.x0,b.y0+4,4,b.y1-b.y0-4,{cover:2});O('pbwall',b.x1-4,b.y0+4,4,b.y1-b.y0-4,{cover:2});}
// MG nest covering the bridge, set back from its end so you can walk round it on either side (Bryan), or hop the bags
O('sandbag',456,34,40,10);O('sandbag',456,12,10,22);O('sandbag',486,12,10,22);
O('sandbag',388,28,44,10);O('sandbag',596,30,44,10);O('barrier',360,-10,52,12);O('crate',620,0,26,22);   // (the two sandbag lines far enough back from the canal for a man to crouch behind them coming off the bridge: Bryan couldn't)
const BR_ZONE={x0:330,x1:660,y0:-40,y1:62};

/* ---------- north of the bridge (Bryan's rework, a first mission: the old maze was "way too big, difficult, and close to
   the data warehouse") ----------
   - the watchtower on the canal's edge east of the bridge: a sniper up top covering the bridge. His rifle stays up there when
     he's dropped; a soldier can climb up, take it and use it from the platform (mission.js)
   - the container maze, small, down the west side: dark aisles for sneaking from the sewer pipe up to the data center
   - the road across the middle, where a gun truck drives (mission.js), and the killing field: open ground in front of the
     data center, raked by its guns, a patrol marching across it
   - a few containers scattered down the east side, the flank from the rail bridge */
// the watchtower: its middle, its platform's height, the foot of its ladder. Bryan, after v100: "Move the sniper to the left side of the
// bridge, but sneaking through the pipes can avoid the tower's sights. The sniper should be able to be reached so fighting across the
// road is doable", then the far left corner of the containers, then across the road against the data center (v102), then (after v102,
// an arrow drawn on a screenshot whose camera was turned, the road running up the screen: "No I want the watchtower to look like this,
// looking north"): at the road's far west end by the data center's south-west corner, looking along the building's front to its doors
// and up the road (up his screen); then (after v103): "Yes the location is good but can you just it out and put it on the sidewalk
// adjacent to the road?": out from the wall onto the sidewalk at the road's edge. Its ladder's on its west side, behind him
const TOWER={x:50,y:-353,elev:40,ladder:{x:28,y:-353}};
O('wtower',TOWER.x-12,TOWER.y-12,24,24);
// cover by the tower (Bryan, after v108: "Could we also add some cover near the sniper tower?"): sandbags piled against its legs
// on the ladder's side, either side of the ladder, and along its north side (the men by the ladder covered from the front, the
// men north of it from the road), and an L east of it: a wall from the road's edge to 3 m short of the building (the way
// along the front goes through that gap, or over the bags) and a run along the road's edge back to the tower's corner, a pocket
// between them covered from the front and from the road. The way in to the ladder from the yard's west strip stays open, and
// sandbags don't block sight: the sniper's cone and the guards' views are as they were. (A man counts as in cover only within
// 1.5 m of it, combat.js's coverAt, so the bags sit close to where men stand: a spot 11 out from each face, pathfinding.js)
{const tx=TOWER.x-12,ty=TOWER.y-12;
O('sandbag',tx,ty-8,6,16);O('sandbag',tx,ty+16,6,16);O('sandbag',tx,ty,24,6);   // round its legs: the ladder's side (the ladder clear between them), the north side
O('sandbag',tx+46,ty-35,8,68);O('sandbag',tx+24,ty+25,22,8);}   // the L: its east wall, its run along the road's edge
// the container yard along the canal (Bryan's draft F: "Make the containers horizontal and run along the canal... The whole
// point of the containers is for stealth"): three rows on the north bank, long sides east-west, most double-stacked (nobody
// sees over), with gaps to slip through and no long sight lines; the bridge's road runs north through the middle. From the
// sewer pipe's north mouth (between the first row's west containers) you weave north to the road. Lightly guarded.
// Bryan, playtesting: the rows stop 4.5 m short of the map's edges (a strip you can walk and hide in at each end), no slot
// that looks like a gap but isn't (the first row's two west-middle containers meet), and the first aisle is open at its
// east end by the bridge, a way to flank it (the tower's sniper faces the bridge's south approach, so he can't look down it)
for(const[y,row]of[[26,[[45,40,1],[140,122,2],[262,56,1],[760,80,1],[900,50,2]]],
                   [-84,[[45,85,2],[160,120,2],[310,100,1],[560,110,2],[700,120,2],[850,100,1]]],
                   [-164,[[45,115,2],[190,100,1],[320,90,2],[560,90,1],[680,130,2],[840,110,2]]]])
  row.forEach(([x,w,st],i)=>box(x,y,w,34,(x+i*3)>>4,st));
O('barrel',236,-40,14,14,{col:'#4a5a3a'});O('pallet',700,-30,26,18);O('crate',880,-120,22,18);   // odds and ends in the aisles
const CONT_W={x0:12,x1:420,y0:-178,y1:62},CONT_E={x0:550,x1:988,y0:-178,y1:62},CONT_ZONE={x0:12,x1:988,y0:-178,y1:62};   // (its men keep to their half until they hunt)
const MAZE_ZONE=CONT_ZONE;   // (older name, still used by saves' area list)
// between the containers and the road: a little cover for the last dash
O('barrier',140,-196,52,12);O('crate',600,-196,26,22);O('car',735,-204,40,22);
// the runway road (Bryan: "a large road before the data center, like a runway road, not small"): 13 m wide, right across the
// map. The gun jeep drives it end to end and back, all the time (GJEEP in mission.js). Painted on the ground (scene.js).
const ROAD={x0:0,x1:W,y0:-340,y1:-210};

/* ---------- objective 4: the data center (north-west): its front yard is taken, then the squad goes in ---------- */
// (Bryan) a closed office building: you take the yard in front like the other locations, then the whole squad goes in
// through the front doors to a separate map with three floors (interior.js; design in docs/office-building.md). The old
// open-roofed rooms and server core are gone: the decryption key from inside now opens the drawbridge.
const DC={x:30,y:-620,w:430,h:190},DC_DOOR={x:220,w:50};
if(!DEPOT)O('dcblock',DC.x,DC.y,DC.w,DC.h);   // (the rework: the data center's block is gone, the depot's building is below)
const DC_ENTER={x0:DC_DOOR.x-15,x1:DC_DOOR.x+DC_DOOR.w+15,y0:DC.y+DC.h,y1:DC.y+DC.h+40};   // gather the squad here to go in
// in front (Bryan: "heavily armed along the front with an open killing field in front of them"): a sandbag line with two
// machine-gun nests (the west one the heavy gun with its searchlight), riflemen behind, floodlights, razor wire out front.
// The strip between the building and the line, west of the doors, is out of the nests' sight: the maze's way in.
const DC_NESTS=[{x:410,y:-386},{x:526,y:-386}];   // (draft F: east of the doors, so the far west end of the road is the quiet crossing)
for(const n of DC_NESTS){O('sandbag',n.x-20,n.y+12,40,10);O('sandbag',n.x-20,n.y-10,10,22);O('sandbag',n.x+10,n.y-10,10,22);}
O('sandbag',430,-372,76,8);O('sandbag',546,-372,40,8);O('sandbag',586,-372,90,8);
const DC_OUT={x0:350,x1:710,y0:-432,y1:-360};

/* ---------- objective 5 (to come): the fortress gate behind its moat (north-east) ---------- */
const FORT={cx:850,cy:-1000,r0:380,r1:440},BRIDGE={x:815,y:FORT.cy+FORT.r1,w:70,len:74},PANEL={x:930,y:-548};
if(!DEPOT){
O('pit',FORT.cx-FORT.r1,FORT.cy-FORT.r1,FORT.r1*2,FORT.r1*2,{disk:{cx:FORT.cx,cy:FORT.cy,r:FORT.r1}});
O('fortwall',FORT.cx-FORT.r0,FORT.cy-FORT.r0,FORT.r0*2,FORT.r0*2,{disk:{cx:FORT.cx,cy:FORT.cy,r:FORT.r0}});
O('gatehouse',780,-656,140,46);O('gtower',742,-650,34,34);O('gtower',924,-650,34,34);
O('bridge',BRIDGE.x,BRIDGE.y-8,BRIDGE.w,8);O('pylon',BRIDGE.x-14,BRIDGE.y-11,10,10);O('pylon',BRIDGE.x+BRIDGE.w+4,BRIDGE.y-11,10,10);
O('panel',PANEL.x-6,PANEL.y-4,12,8);
}

/* ---------- Depot 9 (the rework, docs/rework-draft.md, Bryan's round 2: "let's just make it one building. A weapons lab and
   production area"): where the data center and the fortress were, the WEAPONS LAB & PRODUCTION building, walls cut away like
   the warehouse's (no roof): the production floor west of a partition (the line: CASING, MOTORS, GUIDANCE, WARHEADS, its
   conveyor, finished missiles on racks), the stores and loading bay east of it with the lift down to the lab (interior, to
   come). Doors: a man door and the bay door in the south wall, one in the east wall, one in the north wall onto the platform.
   North of it the rail spur and the missile train (the way out). What happens here: depot.js. ---------- */
const DEP={x0:60,x1:720,y0:-680,y1:-470,mid:440,line:-612};
const DEP_ZONE={x0:70,x1:710,y0:-670,y1:-480};
if(DEPOT){
  O('wall',60,-680,540,10);O('wall',650,-680,70,10);                                     // north, the platform door 600-650
  O('wall',60,-480,60,10);O('wall',160,-480,400,10);O('wall',630,-480,90,10);            // south, the man door 120-160, the bay door 560-630
  O('wall',60,-670,10,190);                                                              // west
  O('wall',710,-670,10,90);O('wall',710,-540,10,60);                                     // east, its door -580 to -540
  O('wall',440,-670,10,70);O('wall',440,-555,10,75);                                     // the partition, its gap -600 to -555
  for(const o of objs)if(o.kind==='wall'&&!o.clad&&o.y<=-470&&o.y>=-680&&o.x>=60&&o.x<=720)o.clad='dep';
  for(const[i,n]of['casing','motors','guidance','warheads'].entries())O('machine',95+i*82,-652,52,36,{name:n});   // the line's stations
  O('conveyor',88,-612,342,10);                                                          // the belt in front of them (half cover)
  O('mrack',110,-532,120,14);O('mrack',270,-532,120,14);                                 // finished missiles on their cradles
  O('crate',470,-660,30,24);O('crate',540,-646,36,26);O('crate',470,-520,26,22);O('crate',600,-524,30,26);O('pallet',520,-560,26,18);
  O('liftshaft',640,-670,60,48);                                                         // the lift down to the lab
  // the train on the spur, east to west: the loco, two flatcars of tarped missiles, the refrigerated car, the guard van
  for(const[car,x,w]of[['loco',850,100],['flat',738,104],['flat',626,104],['reefer',514,104],['van',420,86]])O('tcar',x,-748,w,26,{car});
}
// decoration that doesn't block anything
const decor=[{kind:'wire',x0:360,x1:700,y:-348},{kind:'flood',x:370,y:-436},{kind:'flood',x:610,y:-436}];
// paths drawn on the ground (from the bridge north to the depot, the data center and the fortress)
const PATHS=[[{x:476,y:60},{x:476,y:-30},{x:485,y:-205}],[{x:870,y:60},{x:880,y:-40},{x:870,y:-205}],[{x:860,y:-345},{x:850,y:-500}],[{x:95,y:40},{x:100,y:-20}]];   // worn tracks: the road across the middle (the gun truck's), off the bridge, up the east side

function rectDist(x,y,o){if(o.disk)return Math.max(0,Math.hypot(x-o.disk.cx,y-o.disk.cy)-o.disk.r);const dx=Math.max(o.x-x,0,x-(o.x+o.w)),dy=Math.max(o.y-y,0,y-(o.y+o.h));return Math.hypot(dx,dy);}
function segHitsRect(x1,y1,x2,y2,o,pad){
  if(o.disk){const d=o.disk,dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy||1,t=clamp(((d.cx-x1)*dx+(d.cy-y1)*dy)/l2,0,1);return Math.hypot(x1+dx*t-d.cx,y1+dy*t-d.cy)<=d.r+pad;}   // the round pit
  const rx=o.x-pad,ry=o.y-pad,rw=o.w+2*pad,rh=o.h+2*pad;
  let t0=0,t1=1;const dx=x2-x1,dy=y2-y1;
  const p=[-dx,dx,-dy,dy],q=[x1-rx,rx+rw-x1,y1-ry,ry+rh-y1];
  for(let i=0;i<4;i++){
    if(p[i]===0){if(q[i]<0)return false;}
    else{const t=q[i]/p[i];if(p[i]<0){if(t>t1)return false;if(t>t0)t0=t;}else{if(t<t0)return false;if(t<t1)t1=t;}}
  }
  return true;
}
// a soldier inside a structure (a sentry in the guard tower, the watchtower lookout) sees out of it, and can be seen
function inRect(x,y,o){return x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h;}
function los(ax,ay,bx,by,noSmoke){if(MAPID==='dd'&&typeof ddSightOK==='function'&&!ddSightOK(ax,ay,bx,by))return false;for(const o of objs){if(o.full&&segHitsRect(ax,ay,bx,by,o,0)&&!inRect(ax,ay,o)&&!inRect(bx,by,o))return false;}return noSmoke||!smokes.length||!smokeBlocks(ax,ay,bx,by);}   // (noSmoke: a throw or a rocket, which smoke doesn't stop)
// smoke grenades (Bryan, in place of C4 for this level): a cloud that blocks sight both ways, not movement. It grows to
// SMOKE.r over SMOKE.grow s, blocks from SMOKE.from s until SMOKE.fade s before it's gone, then thins out
const SMOKE={r:60,grow:1.6,from:.4,life:14,fade:2,range:260};   // (range: how far it's thrown, 26 m)
let smokes=[];   // {x,y,t0}
function smokeR(c){return SMOKE.r*Math.min(1,(simT-c.t0)/SMOKE.grow);}
function segPtDist(ax,ay,bx,by,px,py){const dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy,t=L?clamp(((px-ax)*dx+(py-ay)*dy)/L,0,1):0;return hyp(ax+dx*t-px,ay+dy*t-py);}
function smokeBlocks(ax,ay,bx,by){
  for(const c of smokes){
    const age=simT-c.t0;if(age<SMOKE.from||age>SMOKE.life-SMOKE.fade)continue;
    const r=smokeR(c)*.85;if(segPtDist(ax,ay,bx,by,c.x,c.y)>r)continue;
    if(hyp(ax-c.x,ay-c.y)<r&&hyp(bx-c.x,by-c.y)<r&&hyp(bx-ax,by-ay)<25)continue;   // point-blank, both inside the same cloud
    return true;
  }
  return false;
}
// 0 = open, 1 = half cover, 2 = heavy cover, for a target at (tx,ty) shot from (sx,sy)
function coverAt(tx,ty,sx,sy){
  let best=0;
  for(const o of objs){
    if(o.kind==='drop'||o.kind==='fence'||o.kind==='water'||o.kind==='pit'||o.kind==='bars'||o.kind==='void'||o.kind==='wtower'||o.kind==='srail'||o.door&&o.open)continue;   // (an open door isn't cover)   // cell bars, the void between floors and the watchtower's legs are never cover
    if(rectDist(tx,ty,o)>15)continue;
    if(rectDist(sx,sy,o)<15)continue;
    if(segHitsRect(sx,sy,tx,ty,o,3)){const v=o.cover||(o.full?2:1);if(v>best)best=v;}   // o.cover overrides (the open watchtower platform is half cover)
  }
  return best;
}
function isFree(x,y,pad=7.5){if(x<10||y<TOP+10||x>EAST_X-10||y>H-10)return false;for(const o of objs)if(!o.door&&rectDist(x,y,o)<(o.kind==='jeep'&&pad<10?Math.min(pad,4):pad))return false;return true;}   // a parked jeep doesn't seal a gap: you can squeeze past it
// How tall each kind of object stands in the 3D view, for working out what a tap actually landed on. Fences are see-through.
function objHeight(o){
  if(o.door)return o.open?0:10.5;   // a door (interior.js): as tall as the cut-away walls while it's shut; open, nothing
  if(o.kind==='crate')return o.w*o.h>=400?14:11;
  if(o.kind==='container')return 26*(o.stack||1);
  return{barricade:11,fwall:22,wall:24,window:24,truck:24,rack:20,barrel:10,pallet:7,barrier:8,sandbag:9,jeep:12,gate:18,booth:34,tower:46,tank:32,armor:20,office:90,garage:26,bridge:74,pylon:80,panel:12,gatehouse:110,gtower:130,car:12,core:18,desk:9,dcblock:60,rail:7,pbwall:11,wtower:50,relay:72,
    owall:14,iwall:12,cabinet:14,pillar:14,liftwall:14,steeldoor:14,liftdoor:14,carddoor:14,xfmr:20,ctank:30,console:12,counter:10,copier:9,sofa:6,planter:8,terminal:9,lab:9,bars:14,cliff:60,rock:8,twall:18,fan:18,rubble:22,parapet:9,bunk:16,locker:18,table:8,acunit:10,vent:7,plinth:4,bench:5,bus:26,machine:30,conveyor:9,mrack:12,liftshaft:40,tcar:30}[o.kind]||0;   // inside walls are drawn cut away at waist height
}
// Leaning round a corner: when a full object close by blocks the line to (tx,ty), step 8 or 14 sideways past its edge.
const PEEK_REACH=[8,14],PEEK_NEAR=22;
function leanPts(x,y,tx,ty){
  let hug=false;
  for(const o of objs)if(o.full&&rectDist(x,y,o)<=PEEK_NEAR&&segHitsRect(x,y,tx,ty,o,0)){hug=true;break;}
  if(!hug)return[];
  const d=hyp(tx-x,ty-y)||1,px=(y-ty)/d,py=(tx-x)/d,out=[];
  for(const r of PEEK_REACH)for(const s of[1,-1]){
    const lx=x+px*r*s,ly=y+py*r*s;
    if(lx<10||ly<TOP+10||lx>EAST_X-10||ly>H-10)continue;
    if(objs.some(o=>rectDist(lx,ly,o)<3))continue;
    if(los(x,y,lx,ly))out.push({x:lx,y:ly});
  }
  return out;
}
// where someone standing at (x,y) can see (tx,ty) from: right there, or leaning out. null if nowhere.
function sightFrom(x,y,tx,ty,noSmoke){
  if(los(x,y,tx,ty,noSmoke))return{x,y};
  for(const p of leanPts(x,y,tx,ty))if(los(p.x,p.y,tx,ty,noSmoke))return p;
  return null;
}
