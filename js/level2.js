"use strict";
/* Level 2, "Lights Out" (Bryan: "Maybe level 2 can be level 3 and something a little easier for level 2"; the draft is
   docs/map-draft-G.png): a power station on the coast that runs the data center's floodlights. The squad comes in by dinghy
   to the cove in the south-west, past the fishermen's shacks (two men at a fire) and the road checkpoint (two more), into the
   fenced station: the main gate under a machine gun, or the hole in the fence on the west side behind the cooling tanks.
   Through the transformer yard (a patrol and two posts; the transformers block sight), the generator hall (one man), and the
   control building (two rooms, two men: a Breach), where the panel shuts the generators down. Every lamp goes out, the siren
   goes, and the guards who are left hunt the squad in the dark with torches, seeing less; get to the boat on the bay's shore
   in the east and away. Then the report, the sea and the loadout, and the data center (Level 3), whose floodlights and the
   heavy gun's searchlight are dark once this is done (darkFront).
   Its own small map, swapped in the way Level 1's is (MAPID 'l2', the big map waiting in STASH.out); the same squad with the
   loadout picked between missions. Its guards are between Level 1's and the data center's: aim 0.08 worse, ×1.25 damage
   taken, 25 m eyes; no radios, dogs or grenades. No saves: a failed run starts again from the cove. */
const L2B={x0:0,x1:1000,y0:-100,y1:900};
const L2E={aim:.08,dmgIn:1.25,eye:{r:250,cone:1.05},reach:300,dark:{r:150,cone:.85},darkReach:170,nightAim:.1};   // (reach: how far an alerted man sees all round and shoots, 30 m where elsewhere it's 38; dark: once the lights are out, torches only: an unaware man's eyes, his reach, and his aim worse still)
const L2_START=[[78,786],[108,782],[88,808],[118,806]];   // A1, A2, B1, B2 on the cove
const L2_BOAT={x0:836,x1:898,y0:690,y1:770};              // the boat out, on the bay's shore (south-east)
const L2_REST=[{k:'med',x:232,y:428},{k:'sup',x:452,y:424}];   // inside the gate, once the yard's quiet
const L2_DONE_KEY='warehouseYard.l2done';
const L2S=1.4;   // ground texture: px per unit
const L2_LAMPS=[
  {x:236,y:640,h:7,c:0xff8a3a,i:1.8,d:150,flick:1,fire:1},   // the fire at the shacks (it doesn't go out with the power)
  {x:690,y:420,h:24,c:0xffa860,i:2.2,d:220,pole:1},          // the road checkpoint, up by the east gate
  {x:290,y:500,h:30,c:0xffb878,i:2.6,d:260,pole:1},{x:380,y:500,h:30,c:0xffb878,i:2.6,d:260,pole:1},   // the main gate's floodlights (warm white since v134: they were a cold blue)
  {x:250,y:240,h:32,c:0xffb878,i:2.3,d:260,pole:1,lgK:.8},{x:520,y:320,h:32,c:0xffb878,i:2.3,d:260,pole:1,lgK:.8},   // the transformer yard (lgK: their baked light a fifth less, light.js: over the pale pad their pools were the hottest in the game)
  {x:170,y:184,h:20,c:0xffb878,i:1.8,d:170,lgK:.8},{x:440,y:176,h:20,c:0xffb878,i:1.8,d:170,lgK:.8},            // the hall's door, the control building's door (lgK: their baked light a fifth less, light.js, since v134: low over pale concrete, their pools burnt white)
  {x:880,y:700,h:16,c:0xffc27a,i:1.6,d:160,pole:1},          // the bay, by the boat
];
const l2={};   // the run: {land, yardClear, powerDown, exfil, away, won, t0}
let L2=null;

/* ---------- the map ---------- */
function l2Objects(){
  const out=[],O2=(kind,x,y,w,h,extra)=>out.push(Object.assign({kind,x,y,w,h,full:FULL.has(kind)},extra||{}));
  O2('water',0,830,1000,70);O2('water',900,520,100,310);   // the sea along the south, the bay in the east
  // the fishermen's camp: two old containers for sheds, the fire barrel, crates; more cover on the way north
  O2('container',150,590,90,34,{col:'#6a3324',tag:'MSKU 1180'});O2('container',300,556,34,84,{col:'#4a5230',tag:'CMAU 0412'});
  O2('barrel',229,633,14,14,{col:'#4a3a2a',explosive:true,hp:20});   // (Bryan, after v124: shoot it and it goes up, taking the men round it, and the blast brings others to look: mission.js's tankExplode)
  O2('crate',252,700,26,22);O2('crate',96,700,24,20);O2('pallet',56,742,30,20);   // (v125 to v128 these three sat behind the comment above and were never built)
  O2('container',330,700,90,30,{col:'#2c4a63',tag:'OOLU 7713'});O2('sandbag',440,702,50,12);O2('crate',520,610,26,22);
  // the road checkpoint, up by the station's east gate
  O2('sandbag',660,402,12,32);O2('sandbag',672,402,40,12);O2('barrier',628,452,52,10);
  // the station's fence (see and shoot through it, not walk): the main gate (x 300-370) south, the hole (y 320-360) west,
  // the east gate (y 290-340) out to the road
  O2('fence',40,20,568,8);O2('fence',40,28,8,292);O2('fence',40,360,8,130);O2('fence',40,490,260,8);O2('fence',370,490,238,8);
  O2('fence',600,28,8,262);O2('fence',600,340,8,150);
  O2('sandbag',314,463,42,10);O2('sandbag',314,443,10,20);O2('sandbag',346,443,10,20);   // the gate's machine-gun nest
  O2('ctank',62,374,46,46);O2('ctank',128,404,46,46);   // the cooling tanks by the hole
  O2('container',92,294,34,96,{col:'#4f565b',tag:'TGHU 2201'});   // a store container just inside the hole: it screens the hole from the yard's patrol
  for(const y of[200,270,340])for(let k=0;k<5;k++)O2('xfmr',240+k*62,y,40,26);   // the transformer yard (full: they block sight)
  // the generator hall: its door south (x 150-190), two generators inside
  for(const[x,y,w,h]of[[80,60,170,8],[80,68,8,102],[242,68,8,102],[80,170,70,8],[190,170,60,8]])O2('wall',x,y,w,h,{clad:'hall'});   // (clad: props.js's WALL_CLAD, since v134)
  O2('rack',100,76,56,16,{gen:true});O2('rack',172,76,56,16,{gen:true});   // (gen: drawn as generators, props.js's propGenerator; they were shelving)
  // the control building: two rooms; the front door into the west one (x 420-460), the back door into the east one
  // (x 530-570) off the strip along the north fence, a doorway between them (y 94-134); the panel on the east room's north wall
  for(const[x,y,w,h]of[[400,64,130,8],[570,64,10,8],[400,72,8,92],[572,72,8,92],[400,156,20,8],[460,156,120,8],[486,72,8,22],[486,134,8,22]])O2('wall',x,y,w,h,{clad:'ctrl'});
  O2('desk',414,80,40,12);O2('console',497,76,30,12);   // (the console west of the back door: the doorway stays clear)
  out.push(...voidRects([L2B]));
  return out;
}
// the two rooms of the control building, for the Breach marker (orders.js)
const L2_ROOMS=[{x0:408,y0:72,x1:486,y1:156,name:'the control room'},{x0:494,y0:72,x1:572,y1:156,name:'the panel room'}];
const L2_ROAD=[[905,740],[800,720],[720,650],[668,560],[650,450],[642,340],[604,315]];   // the coast road: from the bay up to the east gate
function paintL2Ground(g){
  const w=L2B.x1-L2B.x0,h=L2B.y1-L2B.y0,r=rng(5151),X=L2B.x0,Y=L2B.y0;
  g.setTransform(L2S,0,0,L2S,-X*L2S,-Y*L2S);
  g.fillStyle='#2a3527';g.fillRect(X,Y,w,h);   // wet scrub and gravel (a clear green since v133, so post.js's surfaces lay grass on it)
  for(let i=0;i<14000;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.026)':'rgba(0,0,0,.1)';g.fillRect(X+r()*w,Y+r()*h,r()*1.8+.4,r()*1.8+.4);}   // (a faint tooth; turned well down in v129)
  const blot=(x,y,rad,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,`rgba(0,0,0,${a})`);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,7);g.fill();};
  for(let i=0;i<60;i++)blot(X+r()*w,Y+r()*h,30+r()*90,.13);
  // the shore: sand down to the sea, and along the bay
  {const gr=g.createLinearGradient(0,760,0,832);gr.addColorStop(0,'rgba(124,110,86,0)');gr.addColorStop(.35,'rgba(124,110,86,.5)');gr.addColorStop(1,'rgba(48,43,34,.95)');g.fillStyle=gr;g.fillRect(X,760,w,72+SHORE_W);}
  {const gr=g.createLinearGradient(850,0,902,0);gr.addColorStop(0,'rgba(124,110,86,0)');gr.addColorStop(1,'rgba(60,52,40,.9)');g.fillStyle=gr;g.fillRect(850,500,52+SHORE_W,332);}
  for(let i=0;i<1200;i++){g.fillStyle=`rgba(${104+r()*30|0},${92+r()*24|0},${70+r()*22|0},.12)`;g.fillRect(X+r()*w,772+r()*58,1.2,1.2);}   // (darker grains since v134: they lit the beach up)
  {const st=[[0,'rgba(34,32,27,0)'],[.26,'rgba(34,32,27,.85)'],[.34,'rgba(27,28,26,1)'],[.7,'rgba(14,18,20,1)'],[1,'rgba(8,13,16,1)']];   // (wet sand at the waterline and on under the shallows: the water draws its own edge and foam since v132, post.js's waterMat)
   shoreShift(g,'x',830,X,X+w,c=>{const gr=c.createLinearGradient(0,814,0,870);for(const[t,col]of st)gr.addColorStop(t,col);c.fillStyle=gr;c.fillRect(X,814,w,90);});   // (laid along the waterline's wander since v134's second round: shoreShift, post.js)
   shoreShift(g,'z',900,500,904,c=>{const gr=c.createLinearGradient(884,0,940,0);for(const[t,col]of st)gr.addColorStop(t,col);c.fillStyle=gr;c.beginPath();c.moveTo(884,500);c.lineTo(900,500);c.lineTo(900,520);c.lineTo(1000,520);c.lineTo(1000,904);c.lineTo(974,904);c.lineTo(884,814);c.closePath();c.fill();});}
  // the station: a concrete pad inside the fence, a lighter gravel yard round the transformers, the buildings' floors
  // (since v134, the AAA pass: wet, and worn: PAVE (post.js) lays drier and damp patches and puddles at the kerbs and in the
  //  corners, mud comes in from the scrub at the edges, and the paint goes onto a layer of its own, M, chipped and broken)
  const avoid=l2Avoid(),M=PAVE.lay(g);
  GM.slab(g,null,48,28,552,462,{col:'#454a53',joint:40,kerb:true,seed:5302});PAVE.pave(g,null,48,28,552,462,L2_PAVE(avoid));PAVE.mud(g,48,28,552,462,'tblr',5303);   // (since v129 through post.js's GM: slabs with joints and a kerb, the transformers' gravel bed kerbed and lined, a lane in from the gate, bays, a real road)
  g.fillStyle='#4b4f4c';g.fillRect(228,188,326,190);for(let i=0;i<2600;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.04)':'rgba(0,0,0,.12)';g.fillRect(228+r()*326,188+r()*190,1.2,1.2);}
  g.strokeStyle='#6a717a';g.lineWidth=2.4;g.strokeRect(229.2,189.2,323.6,187.6);GM.rect(M,233,193,316,180,GM.yellow,1.3);GM.text(M,'DANGER  HIGH VOLTAGE',391,383.5,6.5,GM.yellow);   // the bed's kerb, its yellow line, its warning
  g.fillStyle='#383d44';g.fillRect(88,68,154,102);g.fillRect(408,72,164,84);
  // the coast road: asphalt from the bay up to the east gate, edge lines and a broken centre line, a stop line at the checkpoint
  GM.road(g,null,L2_ROAD,34,{cap:'round',L:M});GM.line(M,[[634,470],[668,476]],2.4,GM.white);
  // worn tracks of compacted gravel: up from the cove past the shacks to the gate; to the hole in the fence
  GM.track(g,[[110,800],[200,700],[330,640],[335,520],[335,499]],24,'#474a45');GM.track(g,[[130,700],[60,560],[30,372]],18,'#454843');
  // the lane in from the main gate, the service road across the pad south of the transformers, bays by the tanks
  GM.line(M,[[302,490],[302,440]],1.4,GM.white);GM.line(M,[[368,490],[368,440]],1.4,GM.white);
  GM.line(M,[[66,412],[300,412]],1.3,GM.yellow,[9,9]);GM.line(M,[[370,412],[588,412]],1.3,GM.yellow,[9,9]);GM.arrow(M,335,420,-Math.PI/2,22);
  GM.bays(M,186,444,3,34,42,'x',GM.white);GM.hatch(M,54,300,26,76,GM.yellow,9);
  GM.line(M,[[150,178],[190,178]],2,GM.yellow);GM.line(M,[[420,164],[460,164]],2,GM.yellow);   // the doors' thresholds
  // hazard stripes across the main gate, a warning panel by the transformers
  M.save();M.beginPath();M.rect(300,492,70,6);M.clip();M.fillStyle='rgba(228,182,40,.8)';for(let x=290;x<380;x+=10){M.beginPath();M.moveTo(x,498);M.lineTo(x+5,498);M.lineTo(x+12,492);M.lineTo(x+7,492);M.fill();}M.restore();
  PAVE.wear(g,M,5304);   // (the paint, chipped and broken, laid down)
  // scorched ground round the fire
  blot(236,640,26,.5);
  PAVE.field(g,X,Y,X+w,800,5305,(x,y)=>(x>30&&x<620&&y<510)||y>752||(x>840&&y>480)||l2NearRoad(x,y,34)||PAVE.hit(avoid,x,y,16));   // (the scrub: ruts, bare earth, gravel, a damp hollow every 15-25 m, since v134)
  groundDecals(g,903,X,Y,X+w,Y+h-150);   // (wear: post.js)
  // (the puddles: on the paving since v134, PAVE's, along the kerbs and in the corners; 32 scattered anywhere until then)
}
// (since v134) PAVE's weather for the station's pad, the same for the colour and the roughness pictures, and what to keep the
// puddles out from under: what stands there, the transformers' gravel bed and the buildings' floors (under a roof)
const L2_PAVE=a=>({seed:5301,avoid:a,pud:.07});
function l2Avoid(){return(L2&&L2.objs||[]).filter(o=>o.kind!=='void').concat([{x:228,y:188,w:326,h:190},{x:88,y:68,w:154,h:102},{x:408,y:72,w:164,h:84}]);}
function l2NearRoad(x,y,m){for(let i=1;i<L2_ROAD.length;i++){const[a,b]=L2_ROAD[i-1],[c,d]=L2_ROAD[i],dx=c-a,dy=d-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1);if(Math.hypot(a+dx*t-x,b+dy*t-y)<m)return true;}return false;}
function paintL2Rough(q){   // how rough each bit is (the same puddles as the colour picture: same seed and order), mirror-smooth
  const w=L2B.x1-L2B.x0,h=L2B.y1-L2B.y0,X=L2B.x0,Y=L2B.y0;q.setTransform(1,0,0,1,-X,-Y);
  q.fillStyle='rgb(186,186,186)';q.fillRect(X,Y,w,h);q.fillStyle='rgb(232,232,232)';q.fillRect(X,772,w,58+SHORE_W);   /* (wet sand at the waterline, smoother, along its wander as the colour's) */
  shoreShift(q,'x',830,X,X+w,c=>{const gr=c.createLinearGradient(0,814,0,832);gr.addColorStop(0,'rgba(104,104,104,0)');gr.addColorStop(1,'rgba(104,104,104,1)');c.fillStyle=gr;c.fillRect(X,814,w,90);});
  shoreShift(q,'z',900,500,904,c=>{const gr=c.createLinearGradient(884,0,902,0);gr.addColorStop(0,'rgba(104,104,104,0)');gr.addColorStop(1,'rgba(104,104,104,1)');c.fillStyle=gr;c.fillRect(884,500,116+SHORE_W,330);});
  PAVE.pave(null,q,48,28,552,462,L2_PAVE(l2Avoid()));   // the station's pad, wet, with its drier patches, damp spots and puddles (the same call as paintL2Ground's: PAVE, post.js, since v134)
  q.fillStyle='rgb(186,186,186)';q.fillRect(228,188,326,190);q.fillStyle='rgb(150,150,150)';q.fillRect(88,68,154,102);q.fillRect(408,72,164,84);   // the transformers' gravel, the buildings' floors (under their roofs)
  q.save();q.globalCompositeOperation='darken';q.lineCap=q.lineJoin='round';q.strokeStyle=`rgb(${PAVE.Q.wet},${PAVE.Q.wet},${PAVE.Q.wet})`;q.lineWidth=34;q.beginPath();L2_ROAD.forEach((p,i)=>i?q.lineTo(p[0],p[1]):q.moveTo(p[0],p[1]));q.stroke();q.restore();   // the coast road's wet asphalt
}
function disposeL2(){
  if(!L2||!L2.scene)return;
  L2.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const m of[].concat(o.material)){if(m.map&&m.map!==L2.tex)m.map.dispose();m.dispose();}}});
  if(L2.tex)L2.tex.dispose();if(L2.rtex)L2.rtex.dispose();L2=null;
}
function buildLevel2(){
  disposeL2();
  const objsL=l2Objects();
  L2={objs:objsL,lamps:L2_LAMPS.map(l=>Object.assign({},l)),emerg:typeof LG_EMERG!=='undefined'?LG_EMERG.l2.map(l=>Object.assign({},l)):[],hq:[],scene:null,lights:null,canvas:null,tex:null,camp:[],chk:[],gate:[],yard:[],hall:[],ctrl:[]};
  const sc=new T.Scene();sc.background=new T.Color(FOG);sc.fog=new T.FogExp2(FOG,NIGHT.fogK);L2.scene=sc;
  const fc=document.createElement('canvas');fc.width=Math.round((L2B.x1-L2B.x0)*L2S);fc.height=Math.round((L2B.y1-L2B.y0)*L2S);
  paintL2Ground(fc.getContext('2d'));groundAO(fc.getContext('2d'),objsL,L2S);   // (soft contact shadows: post.js, since v129)
  const tex=new T.CanvasTexture(fc);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;L2.canvas=fc;L2.tex=tex;
  const rc=document.createElement('canvas');rc.width=L2B.x1-L2B.x0;rc.height=L2B.y1-L2B.y0;paintL2Rough(rc.getContext('2d'));L2.rtex=new T.CanvasTexture(rc);
  const keep=scene;scene=sc;   // build into Level 2's scene (addMesh, meshObjs, makeDinghy and makeSoldier add to `scene`)
  try{
    const gw=L2B.x1-L2B.x0,gh=L2B.y1-L2B.y0;
    const ground=new T.Mesh(new T.PlaneGeometry(gw,gh),wetGround(new T.MeshStandardMaterial({map:tex,roughnessMap:L2.rtex,roughness:1,metalness:.14}),gw,gh,34,.12,{x:L2B.x0,z:L2B.y1}));
    ground.rotation.x=-Math.PI/2;ground.position.set((L2B.x0+L2B.x1)/2,0,(L2B.y0+L2B.y1)/2);ground.receiveShadow=true;sc.add(ground);
    const om=typeof vergeMat==='function'?vergeMat():new T.MeshStandardMaterial({color:0x0e1812,roughness:1}),E=2500;   // the grass verge beyond the west and north edges (post.js's vergeMat since v133)
    if(typeof scrubTufts==='function')scrubTufts(sc,fc,L2B,L2S,4212,objsL);   // (grass tufts and ferns wherever the ground's green: terrain.js)
    if(typeof mistField==='function')mistField(sc,L2B,L2.lamps,4222);   // (thin ground mist: post.js)
    if(typeof edgeWood==='function'){edgeWood(sc,{x0:L2B.x0,y0:L2B.y0,x1:L2B.x1,y1:830},['n','w'],4202,{strips:false});edgeWood(sc,{x0:L2B.x0,y0:L2B.y0,x1:L2B.x1,y1:520},['e'],4203);}   // (and a pine wood on it: terrain.js)
    for(const[x0,z0,x1,z1]of[[-E,L2B.y0-E,L2B.x1+E,L2B.y0],[-E,L2B.y0,L2B.x0,830]]){const m=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),om);m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,-.3,(z0+z1)/2);sc.add(m);}
    const wm=waterMat({land:[[-1e5,-1e5,900,830],[900,-1e5,1e5,520]]});   // the sea: south, and the bay running off the east edge (the shore it lies against: post.js)
    const sea=new T.Mesh(new T.PlaneGeometry(gw+2*E,E+SHORE_W),wm);sea.rotation.x=-Math.PI/2;sea.position.set((L2B.x0+L2B.x1)/2,.15,830-SHORE_W+(E+SHORE_W)/2);sea.receiveShadow=true;sea.renderOrder=-1;sc.add(sea);
    const bay=new T.Mesh(new T.PlaneGeometry(E+SHORE_W,830-SHORE_W-500),wm);bay.rotation.x=-Math.PI/2;bay.position.set(900-SHORE_W+(E+SHORE_W)/2,.15,(500+830-SHORE_W)/2);bay.renderOrder=-1;sc.add(bay);   // (each reaches SHORE_W in over the land, where the waterline wanders in: post.js. The bay stops where the sea's starts, or the two drew over each other)
    const bayN=new T.Mesh(new T.PlaneGeometry(E,600),om);bayN.rotation.x=-Math.PI/2;bayN.position.set(1000+E/2,-.3,200);sc.add(bayN);
    meshObjs(objsL.filter(o=>o.kind!=='void'&&o.kind!=='water'));
    // a wooden pier out into the bay (to look at), and the boat out pulled up on the shore beside it
    const wood=new T.MeshStandardMaterial({color:0x5c4a38,roughness:.9});addMesh(new T.BoxGeometry(80,2,22),wood,940,2.2,714);
    for(let x=908;x<=978;x+=14)for(const z of[705,723])addMesh(new T.CylinderGeometry(1.1,1.1,7,6),wood,x,-1,z);
    const d=makeDinghy();if(d.parent)d.parent.remove(d);sc.add(d);d.position.set(912,.2,742);d.rotation.y=-Math.PI/2+.15;L2.boat=d;
    const ld=makeDinghy();if(ld.parent)ld.parent.remove(ld);sc.add(ld);ld.position.set(110,.2,1000);L2.landBoat=ld;   // the one they come in on
    for(const L of L2.lamps){
      if(L.fire){propFlame(L,sc);continue;}   // flames over the fire barrel (props.js; it was one orange cone 7 units west of the barrel)
      const hd=new T.Mesh(new T.BoxGeometry(6,2,4),new T.MeshBasicMaterial({color:L.c,toneMapped:false}));hd.position.set(L.x,L.h+1.6,L.y);sc.add(hd);L.head=hd;if(!L.fire)lampGlow(L,sc);
      if(L.pole)propLampPole(L,sc);
    }
    const hemi2=new T.HemisphereLight(NIGHT.sky,NIGHT.gnd,NIGHT.hemi);hemi2.userData.base=NIGHT.hemi;sc.add(hemi2);
    const moon2=new T.DirectionalLight(NIGHT.moon,NIGHT.moonK);moon2.position.set(500+NIGHT.mx,NIGHT.my,400+NIGHT.mz);moon2.target.position.set(500,0,400);
    const phone=matchMedia('(pointer:coarse)').matches;moon2.castShadow=true;moon2.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);
    Object.assign(moon2.shadow.camera,{left:-720,right:720,top:720,bottom:-720,near:50,far:2000});moon2.shadow.bias=-0.0008;moon2.shadow.radius=NIGHT.soft;sc.add(moon2,moon2.target);
    const pool=[];for(let k=0;k<(typeof lgPoolN==='function'?lgPoolN():LAMP_POOL);k++){const p=new T.PointLight(0xffffff,0,100,1.4);sc.add(p);pool.push(p);}   // (two with the lamps baked, light.js: the fire's)
    const mz=[];for(let k=0;k<2;k++){const m=new T.PointLight(0xffcf8a,0,95,2);sc.add(m);mz.push(m);}
    const bl=new T.PointLight(0xffa050,0,280,1.6);sc.add(bl);
    L2.lights={hemi:hemi2,moon:moon2,lampPool:pool,muzzle:mz,boomL:bl};
    if(typeof lgGrid==='function'){for(const L of L2.emerg)lgEmergHead(L,sc);if(typeof lgEmergGlow==='function')lgEmergGlow(L2.emerg,sc);   // (the lamps' light baked, light.js, since v134: both states made now, the power on and the power cut with the battery lights over the doors, so the cut doesn't wait on a bake; k: the sky light and the moon not turned down here as on the other maps, since half of most views here is the dark sea: the land's own pools and the shade at the walls' feet are the contrast)
      const G=lgGrid(sc,'l2',L2B,objsL,L2.lamps.concat(L2.emerg),3.5,{moon:moon2,hemi:hemi2,k:{hemi:1.1,moon:1.05}});if(G){lgPrep(G,L2.lamps.filter(L=>L.fire).concat(L2.emerg));lgPrewarm(sc);}}
  }finally{scene=keep;}
}

/* ---------- its guards ---------- */
function spawnL2(){
  const G=(id,x,y,ang,zone,o={})=>hostile(id,x,y,Object.assign({ang,zone,jumpy:false,aimPen:L2E.aim,dmgIn:L2E.dmgIn,eye:L2E.eye,reach:L2E.reach,nade:0},o));
  const CAMP={x0:140,x1:430,y0:560,y1:760},CHK={x0:620,x1:760,y0:370,y1:490},YARD={x0:220,x1:592,y0:176,y1:480},HALL={x0:88,x1:242,y0:92,y1:168},CW={x0:410,x1:484,y0:98,y1:154},CE={x0:496,x1:570,y0:98,y1:154};
  L2.camp=[G('S1',210,640,0,CAMP),G('S2',236,664,-Math.PI/2,CAMP)];                   // at the fire (one west of it facing east, one south of it facing north): the cove and the west edge behind them both
  L2.chk=[G('C1',678,394,2.5,CHK),G('C2',700,434,Math.PI/2,CHK)];                      // the road checkpoint by the east gate, looking south-west and down the road
  L2.gate=[G('M1',335,452,Math.PI/2,YARD,{name:'Gunner',gunner:true,post:true})];       // the machine gun on the main gate
  L2.yard=[G('Y1',230,318,0,YARD,{route:[{x:230,y:318},{x:562,y:318}],ri:0}),         // walking the yard's south aisle end to end
           G('Y2',470,384,Math.PI/2,YARD),G('Y3',332,172,Math.PI/2,YARD)];             // watching the gate from inside; the yard from the north
  L2.hall=[G('G1',170,112,Math.PI/2,HALL)];                                           // in the generator hall, facing its door
  L2.ctrl=[G('K1',440,114,Math.PI/2,CW),G('K2',540,126,0,CE)];                          // the control room (facing the front door); the panel room (his back to the doorway between them)
}
const l2All=()=>[...L2.camp,...L2.chk,...L2.gate,...L2.yard,...L2.hall,...L2.ctrl];

/* ---------- in and out ---------- */
function resetL2(){Object.assign(l2,{land:null,yardClear:false,powerDown:false,exfil:false,away:null,won:false,t0:simT});}
function enterLevel2(){
  buildLevel2();
  stashOut(players);
  useMap({objs:L2.objs,hq:L2.hq,slow:[],lamps:L2.lamps,scene:L2.scene,lights:L2.lights});
  tankFires=[];rockets=[];charges=[];
  for(const p of players){moveMesh(p,L2.scene);Object.assign(p,{path:[],peek:null,tk:null,plant:null,supT:null,focus:null,elev:0,vaultK:0,crawl:false,lx:0,ly:0,inBoat:false,offMap:false});}
  players.forEach((p,i)=>{const s=L2_START[i]||L2_START[0];p.x=s[0];p.y=s[1];p.ang=-Math.PI/2;});
  units=[...players];MAPID='l2';LEVEL=2;
  spawnL2();enemies=units.filter(u=>u.side==='E');civs=[];
  resetL2();mission.t0=simT;contact=false;clearTeams();sel=[];cardGroup=[];
  VB={x0:L2B.x0,z0:L2B.y0,x1:L2B.x1,z1:L2B.y1};FIT.w=L2B.x1-L2B.x0+40;FIT.h=L2B.y1-L2B.y0+40;fitDist();
  zoom=2.2;yaw=0;tilt=0;camT={x:200,z:740};clampCam();updateCamera();
  l2Acts();updateObjUI();setStatus();buildCards();hud();
}
function leaveLevel2Now(){   // back to the big map at once (a new game, Level 3 after this one, Run it again)
  if(MAPID!=='l2')return;const out=STASH.out;for(const p of players){p.inBoat=false;}
  for(const u of units)if(u.side!=='P'&&u.m&&u.m.g.parent)u.m.g.parent.remove(u.m.g);
  useMap(out);({tankFires,rockets,charges}=out.fx);MAPID='out';
  for(const p of players){p.offMap=false;moveMesh(p,out.scene);}
  units=[...out.units,...players.filter(p=>!out.units.includes(p))];enemies=units.filter(u=>u.side==='E');civs=[];
  VB={...out.vb};FIT.w=out.fit.w;FIT.h=out.fit.h;fitDist();
}
let l2Kept=null;   // the guns each man brought on from Kilo Relay, for this run of Hollis Station and its retries
function startLevel2(again,carry){   // from the between-missions screen (or "Try Level 2 again": straight onto the cove, no boat in)
  // carry: straight on from Kilo Relay's report (Bryan, after v126: "For the second mission, it should have everyone with the same
  // weapons. The unit who picked up the sniper now has both. The player moves right into the second mission"): each man keeps the
  // guns he ended Kilo Relay with (the scout's rifle and his own on his back); the rest as a new mission (health, kit, a new silencer)
  // (since v134 what they carried in is remembered for "Run it again": a failed attempt started the next one with the loadout's
  // guns, and the scout's rifle was gone for the mission. Started from the loadout screen, nothing is carried)
  if(carry)l2Kept=Object.fromEntries(players.filter(p=>!p.dead).map(p=>[p.id,{w:p.weapon,w2:p.weapon2}]));else if(!again)l2Kept=null;
  const kept=l2Kept;
  reset();if(typeof applyLoadout==='function')applyLoadout();
  if(kept)for(const p of players){const k=kept[p.id];if(!k||!k.w)continue;p.weapon=k.w;p.weapon2=k.w2||null;silFit(p);if(p.m&&typeof figRefresh==='function')figRefresh(p);}
  if(kept)buildCards();
  $('#intro').hidden=true;$('#end').hidden=true;$('#aar').hidden=true;
  enterLevel2();state='play';
  if(again)banner('Power Supply · Hollis Station: shut the station down, then out by the boat in the east.',3200);
  else{l2.land={t:0};l2LandPose();banner('Coming in to the cove…',2400);}
  hud();
}
// the dinghy comes in to the cove with them sitting in it (like the data center's landing), then they hop out to their spots
const L2_LAND_T=4.2;
function l2LandPose(){
  const k=Math.min(1,l2.land.t/L2_LAND_T),e=1-Math.pow(1-k,3),bx=110,by=846+150*(1-e),B=L2.landBoat;
  if(B){B.position.set(bx,.2,by);B.rotation.set(0,0,Math.sin(simT*1.7)*.035);}
  players.forEach((p,i)=>{const s=LAND_SEATS[i%4];p.x=bx+s[0];p.y=by+s[1];p.elev=1.2;p.path=[];p.inBoat=true;p.ang=-Math.PI/2;});
  return k>=1;
}
function l2LandTick(dt){
  const L=l2.land;if(!L)return;L.t+=dt;
  if(!l2LandPose())return;
  l2.land=null;
  players.forEach((p,i)=>{p.inBoat=false;p.elev=0;const st=L2_START[i]||L2_START[0],q={x:p.x,y:820},path=findPath(q.x,q.y,st[0],st[1]);p.path=[q,...(path||[{x:st[0],y:st[1]}])];p.lastOrder=simT;});
  banner('Power Supply · Hollis Station: shut the station down. Then out by the boat in the east.',3400);hud();
}

/* ---------- the panel: lights out ---------- */
function l2Acts(){
  for(let i=ACTS.length-1;i>=0;i--)if(ACTS[i].map==='l2')ACTS.splice(i,1);
  ACTS.push({id:'genpanel',map:'l2',x:512,y:96,r:14,standY:14,secs:3,label:'SHUT DOWN',head:()=>'PANEL',headCol:'#ffcf4a',avail:()=>!l2.powerDown,act:u=>powerDown(u)});   // (head: since v134 PANEL and SHUT DOWN are one pill, interior.js's drawActs)
}
function powerDown(u){
  if(l2.powerDown)return;l2.powerDown=true;l2.darkT=simT;
  for(const L of L2.lamps){if(L.fire)continue;L.off=true;if(L.head)L.head.material.color.setHex(0x1c1f22);}
  if(typeof lgEmerg==='function'){lgEmerg(L2.emerg,true);lgFlickOut(L2.scene,L2.lamps.filter(L=>!L.fire));}   // (since v134: the battery lights over the doors come on, and the lamps stutter before they die: light.js)
  if(L2.lights&&L2.lights.hemi){L2.lights.hemi.userData.base=NIGHT.dark;}
  shake(.4);if(typeof sfxSiren==='function')sfxSiren();
  callout(u,'Power’s out',C.good);bigText('Lights out','inbound');
  // the guards who are left: torches on, seeing less and shooting worse in the dark; the station's own hunt round the control
  // building, the camp and the checkpoint hold where they are, on alert
  const lk={x:490,y:114},inside=e=>e.x>48&&e.x<600&&e.y>28&&e.y<490;
  for(const e of enemies){if(beaten(e))continue;e.eye=L2E.dark;e.reach=L2E.darkReach;e.aimPen=(e.aimPen||0)+L2E.nightAim;torchOn(e);
    if(inside(e)){if(typeof alertOne==='function')alertOne(e,lk,false);}else{e.alerted=true;e.jumpy=true;e.aware=1;}}
  updateObjUI();hud();
}
function torchOn(e){   // a hostile's torch in the dark: the squad's beam on his chest (looks only: no light, cheap)
  const ch=e.m&&e.m.fig&&e.m.fig.bones[BI.chest];if(!ch||e.torch)return;
  const b=new T.Mesh(SG.beam,SG.beamMat);b.position.set(2.0,1.2,1.0);b.rotation.z=-.24;b.renderOrder=2;ch.add(b);e.torch=b;
}

/* ---------- the way out ---------- */
// Shown once, the moment it opens (Bryan, after v130: "The exit boat on the second level was confusing, a new player wouldn't know
// what to do"; until then a banner for 3.6 s said "south-east" and a faint arrow sat at the screen's edge): the view goes over to the
// boat, holds there and comes back, the game at quarter speed meanwhile (state.js's camShowT), a card says what to do, and the
// marker itself reads BOAT · TAP TO BOARD (interior.js's boatExit). A touch on the map while it's over there keeps it there
// (input.js's camCutT): the marker's on screen to be tapped. The arrow at the screen's edge stays bright with its name and distance
// for the way out (mission.js's objTarget, hot).
function l2ShowBoat(){
  if(state!=='play'||MAPID!=='l2')return;
  const t0=performance.now(),back={x:camT.x,z:camT.z,zoom},to={x:(L2_BOAT.x0+L2_BOAT.x1)/2-30,z:(L2_BOAT.y0+L2_BOAT.y1)/2-10,zoom:clamp(zoom,1.8,2.6)};
  camFollow=null;camPan={from:{...back},to,t:0,dur:1.3};camShowT=t0+4700;
  if(typeof notice==='function')notice('Get to the boat','South-east, on the bay. Tap BOAT there and everyone goes. Carry anyone who’s down.',7500);
  setTimeout(()=>{if(state!=='play'||MAPID!=='l2'||camCutT>t0){camShowT=0;return;}camPan={from:{x:camT.x,z:camT.z,zoom},to:back,t:0,dur:1.1};},3500);
}
const l2BoatNeed=()=>players.filter(p=>!p.dead);
const l2BoatIn=p=>p.x>=L2_BOAT.x0&&p.x<=L2_BOAT.x1&&p.y>=L2_BOAT.y0&&p.y<=L2_BOAT.y1;
function l2ExfilTick(dt){
  if(!l2.exfil||l2.won)return;
  if(l2.away!=null){   // pushing off: east out of the bay with them in it
    l2.away+=dt;const B=L2.boat,k=Math.min(1,l2.away/3.2),e=k*k,bx=912+e*200,by=742+e*40;
    if(B){B.position.set(bx,.2,by);B.rotation.set(0,-Math.PI/2,Math.sin(simT*1.7)*.035);}
    l2BoatNeed().forEach((p,i)=>{const s=LAND_SEATS[i%4];p.x=bx-s[1];p.y=by+s[0];p.path=[];p.ang=0;});
    if(l2.away>=1.4&&!l2.won)l2Win();return;
  }
  const need=l2BoatNeed();if(!need.length)return;
  if(need.every(l2BoatIn)){   // all aboard (a man who's down carried in): push off
    l2.away=0;sel=[];cardGroup=[];preview=null;mode=null;
    for(const p of need){if(p.carry){const c=p.carry;c.carriedBy=null;p.carry=null;}Object.assign(p,{inBoat:true,path:[],supT:null,focus:null,silent:null,elev:1.2});}
    bigText('Pushing off','clear');hud();
  }
}
function l2Win(){
  if(l2.won||state!=='play'||MAPID!=='l2')return;l2.won=true;
  try{localStorage.setItem(L2_DONE_KEY,'1');}catch(e){}
  if(typeof opsDone==='function')opsDone('power');   // (the power down: ops.js)
  state='end';setStatus();bigText('Mission complete!','complete');setTimeout(showAAR,2600);
}
const l2Done=()=>{try{return localStorage.getItem(L2_DONE_KEY)==='1';}catch(e){return false;}};
function l2Threat(){   // before anyone's seen: where previews judge cover from
  if(!L2.camp.every(beaten))return{x:232,y:640};if(!L2.gate.every(beaten))return{x:335,y:452};if(!L2.ctrl.every(beaten))return{x:490,y:114};return{x:400,y:300};
}

/* ---------- every tick (from update) ---------- */
function l2Tick(dt){
  if(MAPID!=='l2'||!L2)return;
  l2LandTick(dt);stationTick(dt);useTick(dt);patrolTick();l2ExfilTick(dt);
  if(l2.powerDown&&!l2.exfil&&simT-l2.darkT>1.6){l2.exfil=true;banner('Every light’s gone. They’re hunting you in the dark.',3000);l2ShowBoat();updateObjUI();hud();}   // (game time: a pause holds it)
  if(!l2.yardClear&&[...L2.gate,...L2.yard].every(beaten)&&simT-lastNoiseT>3){   // the yard quiet: a checkpoint inside the gate
    l2.yardClear=true;addZones(L2_REST);bigText('Checkpoint','clear');banner('Yard clear. A medic station and an ammo drop are inside the gate.',3200);chatSecured();updateObjUI();
  }
}
function l2Hint(){
  if(l2.land)return '';
  if(l2.exfil)return 'Lights out: get to the boat on the bay’s shore, south-east (the green arrow at the screen’s edge points at it). Tap BOAT there and everyone goes. Out by the main gate and across the open ground; the checkpoint holds the road by the east gate. Carry anyone who’s down.';
  if(l2.powerDown)return 'The power’s out.';
  const inside=players.some(p=>alive(p)&&p.x>48&&p.x<600&&p.y>28&&p.y<490);
  if(!inside)return 'The power station is north. Two men at the fire by the shacks, two at the road checkpoint by its east gate. In by the main gate (a machine gun covers it) or the hole in the fence on the west side.';
  if(!L2.ctrl.every(beaten))return 'The control building is north-east (two rooms, two men): Breach it, then shut the power down at the panel.';
  return 'Shut the power down: select a soldier and tap SHUT DOWN at the panel in the control building.';
}

/* ---------- drawn on the overlay ---------- */
function drawL2(now){
  if(MAPID!=='l2'||!L2)return;
  // (the way out, the boat on the bay's shore, is a marker with the other ways through since v116: interior.js's boatExit and drawGather)
  if(!l2.powerDown&&!actsHere().some(a=>a.id==='genpanel')){toSBack=false;const[lx,ly]=below(512,76,8);if(!toSBack)pillAt('PANEL',lx,ly-30,'#ffcf4a');}
}
// the data center (Level 3) once the power's been cut: its front's floodlights, lamps and the heavy gun's searchlight dark
function darkFront(on){
  HEAVY.dark=!!on;
  for(const L of lamps)if(L.front){L.off=!!on;if(L.head)L.head.material.color.setHex(on?0x1c1f22:L.c);}
  if(typeof FLOOD_HEADS!=='undefined')for(const m of FLOOD_HEADS)m.material.color.setHex(on?0x1c1f22:0xfff3d6);
  for(const u of enemies)if(u.heavy&&u.slight)u.slight.visible=!on&&!u.dead;
}
