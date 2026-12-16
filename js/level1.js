"use strict";
/* Level 1 (Bryan: "it's still really hard... this has to be a tutorial map/first level... save this map for level two and add
   an easier map"; the plan is docs/level1.md). A small night mission on its own map, swapped in the way the office building's
   inside is (interior.js): the big map (Level 2) waits in STASH.out, untouched.
   South to north, one lesson each:
   1 the beach: no enemies; the boot camp (tutorial steps, below)
   2 the shed: one guard with his back to the beach (a takedown)
   3 the gate: two guards looking away from each other (Alpha's silencers: both take one, then the other)
   4 the yard: four guards round a fire barrel and the sandbags, who fight once they find you (a forgiving firefight)
   5 the relay hut: a scout dying in it, his last words, and his sniper rifle, which the man with him takes; clearing the yard makes a
     checkpoint there (a medic station, an ammo drop)
   6 the radio relay, a mast beside the hut: a rocket or a grenade close to it brings it down. Mission complete, then Level 2.
   Its guards aim worse, go down faster and see less far (L1E), and have no radio, grenades, dogs or reinforcements. */
let LEVEL=3,L1=null;   // 1 the radio tower, 2 Lights Out (level2.js), 3 the data center
const L1B={x0:0,x1:720,y0:120,y1:900};   // the map (inside the shared frame; void all round it)
const L1E={aim:.15,dmgIn:1.6,eye:{r:210,cone:1}};   // its guards: on top of ENEMY_AIM; damage taken ×1.6 (about 60 HP); eyes 21 m, ±57°
const L1_START=[[170,818],[198,814],[180,840],[208,838]];   // A1, A2, B1, B2 on the beach
const L1_REST=[{k:'med',x:180,y:244},{k:'sup',x:590,y:236}];   // the checkpoint by the relay hut, once the yard is clear
const L1_SCOUT={x:392,y:212},L1_RIFLE={x:402,y:232};   // (since v126, Bryan: the scout "inside the building on a chair battered and bruised with blood on the ground... it can be leaning against the wall nearby the exit": his chair in the hut's east half, facing the door; his rifle against the south wall just east of the door)
const SCOUT_NEAR=45;   // one of ours this close to the dying scout, with a line to him, and he speaks (4.5 m)
const L1_DONE_KEY='warehouseYard.l1done';
const L1S=1.5;   // ground texture: px per unit
const L1_LAMPS=[
  {x:120,y:850,h:14,c:0xffc27a,i:1.4,d:150,pole:1},   // the beach, by the dinghy
  {x:538,y:632,h:20,c:0xffa860,i:2.2,d:200},          // a work lamp on the shed
  {x:284,y:596,h:30,c:0xffb878,i:2.4,d:240,pole:1},{x:376,y:596,h:30,c:0xffb878,i:2.4,d:240,pole:1},   // the gate (warm white since v134: they were a cold blue)
  {x:120,y:432,h:36,c:0xffa860,i:2.4,d:280,pole:1},{x:646,y:330,h:36,c:0xffa860,i:2.4,d:280,pole:1},   // the yard
  {x:360,y:254,h:20,c:0xffb878,i:2,d:180,lgK:.8},            // over the hut's door (lgK: its baked light a fifth less, light.js: low over the pale pad, its pool burnt white)
  {x:264,y:353,h:7,c:0xff8a3a,i:1.5,d:130,flick:1,fire:1},   // the fire in the barrel the yard's guards stand round (since v129: it was a barrel with no fire in it)
];
const l1={};   // the run: {yardClear,words,scoutDead,diedT,scoutUp,relayHP,relayDown,won,t0}
const l1Done=()=>{try{return localStorage.getItem(L1_DONE_KEY)==='1';}catch(e){return false;}};

/* ---------- the map ---------- */
function l1Objects(){
  const out=[],O1=(kind,x,y,w,h,extra)=>out.push(Object.assign({kind,x,y,w,h,full:FULL.has(kind)},extra||{}));
  O1('water',0,862,720,38);   // the river along the south edge; the squad lands on its north bank
  // the beach: a container and a few crates to take cover behind (the boot camp)
  O1('container',250,735,104,34,{col:'#4a5230',tag:'CMAU 2210'});
  O1('crate',118,742,26,22);O1('crate',422,768,26,22);O1('barrel',84,796,16,16,{col:'#3a5160'});O1('barrel',100,800,16,16,{col:'#6b3a28'});
  // the shed (a container) the first guard stands by, and cover on the way to it
  O1('container',520,640,34,104,{col:'#6a3324',tag:'MSKU 7731'});
  O1('crate',382,690,26,22);O1('pallet',296,700,30,20);
  // the compound's chain-link fence, the gate a gap in it (x 290-370); you can see and shoot through the fence, not walk through it
  O1('fence',0,600,290,8);O1('fence',370,600,350,8);
  // the yard: cover on the way in
  O1('crate',236,498,28,28);O1('crate',418,480,28,28);O1('barrel',326,520,16,16,{col:'#3a5160'});O1('barrel',344,524,16,16,{col:'#6b3a28'});
  O1('truck',560,440,46,90,{col:'#3a4433'});O1('sandbag',150,470,60,12);O1('sandbag',468,540,50,12);
  // the guards' sandbags at the north end, and the fire barrel two of them stand round
  O1('sandbag',178,388,56,12);O1('sandbag',298,372,56,12);O1('sandbag',440,380,56,12);O1('sandbag',572,398,56,12);
  O1('barrel',257,346,14,14,{col:'#4a3a2a',fire:true});
  // the low wall between the yard and the relay compound, a gap in the middle
  O1('wall',40,292,240,10,{clad:'yard'});O1('wall',360,292,320,10,{clad:'yard'});   // (clad: props.js's WALL_CLAD, since v134)
  // the relay hut (its door in the south wall) and the relay mast beside it
  for(const[x,y,w,h]of[[300,160,120,10],[300,170,10,70],[410,170,10,70],[300,240,40,10],[380,240,40,10]])O1('wall',x,y,w,h,{clad:'hut'});
  O1('rack',318,178,64,12);
  O1('relay',468,178,24,24);
  out.push(...voidRects([L1B]));
  return out;
}
function paintL1Ground(g){
  const w=L1B.x1-L1B.x0,h=L1B.y1-L1B.y0,r=rng(4242),X=L1B.x0,Y=L1B.y0;
  g.setTransform(L1S,0,0,L1S,-X*L1S,-Y*L1S);
  g.fillStyle='#2a3527';g.fillRect(X,Y,w,h);   // dark wet scrub and mud (a clear green since v133: post.js's surfaces read the paint's colour, and green is grass)
  for(let i=0;i<11000;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.026)':'rgba(0,0,0,.1)';g.fillRect(X+r()*w,Y+r()*h,r()*1.8+.4,r()*1.8+.4);}   // (a faint tooth; the speckle and the blots turned well down in v129)
  const blot=(x,y,rad,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,`rgba(0,0,0,${a})`);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,7);g.fill();};
  for(let i=0;i<46;i++)blot(X+r()*w,Y+r()*h,30+r()*90,.13);
  // the beach: sand darkening to the waterline, then the river (a glossy plane over it in the scene)
  {const gr=g.createLinearGradient(0,766,0,862);gr.addColorStop(0,'rgba(108,89,66,0)');gr.addColorStop(.3,'rgba(108,89,66,.7)');gr.addColorStop(1,'rgba(60,53,40,.95)');g.fillStyle=gr;g.fillRect(X,766,w,96+SHORE_W);}   // (since v134, the AAA pass: a darker, wetter sand, about sRGB 88 where it was 130: it glowed beside the scrub, three times as bright)
  for(let i=0;i<900;i++){g.fillStyle=`rgba(${104+r()*30|0},${92+r()*24|0},${70+r()*22|0},.12)`;g.fillRect(X+r()*w,780+r()*76,1.2,1.2);}
  shoreShift(g,'x',862,X,X+w,c=>{const gr=c.createLinearGradient(0,846,0,902);for(const[t,col]of[[0,'rgba(40,37,30,0)'],[.26,'rgba(40,37,30,.8)'],[.34,'rgba(30,30,27,1)'],[.7,'rgba(15,19,20,1)'],[1,'rgba(8,13,16,1)']])gr.addColorStop(t,col);c.fillStyle=gr;c.fillRect(X,846,w,56+SHORE_W);});   // (wet sand at the waterline, 862, and on under the shallows: since v132 the water thins to nothing at its edge and draws its own foam, post.js's waterMat; since v134's second round laid along the waterline's wander, shoreShift)
  // the yard: compacted gravel, a little lighter, with tyre tracks round the truck
  // (since v129 the yard is an asphalt apron with a kerb and paint on it, not a lighter patch of the same gravel: a lane from
  //  the gate to the wall's gap, bays where the truck stands, a hatched keep-clear box inside the gate: post.js's GM)
  // (since v134, the AAA pass: wet, and worn. PAVE (post.js) lays drier patches and damp ones, puddles along the kerbs and in
  //  the corners, strips laid again and tar in the cracks, and mud carried in from the scrub at its edges; the paint goes onto a
  //  layer of its own, M, and is chipped and broken before it's laid down. The asphalt a little lighter: wetGround darkens the wet)
  const avoid=l1Avoid(),M=PAVE.lay(g);
  GM.slab(g,null,14,302,692,296,{col:'#292e35',kerb:true});PAVE.pave(g,null,14,302,692,296,L1_PAVE[0](avoid));PAVE.mud(g,14,302,692,296,'tblr',4311);
  g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=4;
  for(const o of[-12,12]){g.beginPath();g.moveTo(583+o,596);g.bezierCurveTo(590+o,560,585+o,520,583+o,440);g.stroke();}
  GM.line(M,[[292,596],[292,306]],1.4,GM.white);GM.line(M,[[368,596],[368,306]],1.4,GM.white);GM.line(M,[[330,570],[330,316]],1.3,GM.yellow,[9,9]);
  GM.hatch(M,296,560,68,26,GM.yellow,9);GM.arrow(M,330,470,-Math.PI/2,26);
  GM.bays(M,516,426,3,46,112,'x',GM.white);GM.text(M,'P',539,444,13,GM.white);
  GM.bays(M,30,330,4,40,70,'y',GM.white);
  // the relay compound: a concrete pad, and the hut's floor
  GM.slab(g,null,40,130,650,162,{col:'#4a4f56',joint:40,kerb:true,seed:4312});PAVE.pave(g,null,40,130,650,162,L1_PAVE[1](avoid));PAVE.mud(g,40,130,650,162,'tlrb',4313);   // (and since v129 out to the landing pad north-east of the mast, where the helicopter comes back for them)
  g.fillStyle='#3a3f45';g.fillRect(310,170,100,70);
  GM.pad(M,LZ_HOVER.x,LZ_HOVER.y+4,31);GM.rect(M,446,160,60,56,GM.yellow,1.4);
  // worn tracks: up from the beach to the gate, through the yard to the hut
  GM.track(g,[[200,826],[300,720],[330,640],[330,606]],28,'#4b4d48');   // (compacted gravel, lighter than the scrub round it and soft at its edges; a dark band until v129)
  g.strokeStyle='rgba(0,0,0,.14)';g.lineWidth=18;g.lineCap='round';g.beginPath();g.moveTo(322,300);g.lineTo(360,256);g.stroke();
  // hazard stripes across the gate
  M.save();M.beginPath();M.rect(290,606,80,8);M.clip();M.fillStyle='rgba(228,182,40,.8)';for(let x=280;x<380;x+=10){M.beginPath();M.moveTo(x,614);M.lineTo(x+5,614);M.lineTo(x+14,606);M.lineTo(x+9,606);M.fill();}M.restore();
  PAVE.wear(g,M,4314);   // (the paint, chipped and broken, laid down)
  PAVE.field(g,X,600,X+w,770,4315,(x,y)=>(x>0&&x<720&&y>292&&y<610)||(y<300)||PAVE.hit(avoid,x,y,14));   // (the scrub between the yard and the beach: ruts, bare earth, gravel, a damp hollow every 15-25 m)
  groundDecals(g,902,X,Y,X+w,850);   // (wear: post.js)
  // (the puddles: on the paving since v134, PAVE's, along the kerbs and in the low corners; 24 scattered anywhere until then)
  l1Blood(g);   // (the scout's, in the hut: since v126)
}
// how rough each bit of Level 1's ground is: the same puddles as the colour picture (same seed and order), mirror-smooth
function l1Blood(g){   // a pool under the scout's chair, dark and wet, and drips toward the door where they dragged him in
  const r=rng(77),pool=(x,y,rad,a)=>{for(let k=0;k<5;k++){const ox=(r()-.5)*rad*.6,oy=(r()-.5)*rad*.6,rr=rad*(.5+r()*.5),gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,rr);gr.addColorStop(0,`rgba(72,6,6,${a})`);gr.addColorStop(.7,`rgba(52,4,4,${a*.8})`);gr.addColorStop(1,'rgba(40,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(x+ox,y+oy,rr,0,7);g.fill();}};
  pool(L1_SCOUT.x+2,L1_SCOUT.y,11,.85);pool(L1_SCOUT.x-8,L1_SCOUT.y+8,5,.6);
  for(let k=0;k<9;k++){const t=k/8,x=L1_SCOUT.x+(360-L1_SCOUT.x)*t+(r()-.5)*4,y=L1_SCOUT.y+(262-L1_SCOUT.y)*t+(r()-.5)*4;pool(x,y,1.6+r()*1.6,.7);}
}
function paintL1Rough(q){
  const w=L1B.x1-L1B.x0,h=L1B.y1-L1B.y0,X=L1B.x0,Y=L1B.y0;q.setTransform(1,0,0,1,-X,-Y);
  q.fillStyle='rgb(186,186,186)';q.fillRect(X,Y,w,h);
  q.fillStyle='rgb(232,232,232)';q.fillRect(X,780,w,82+SHORE_W);   // dry sand up the beach
  shoreShift(q,'x',862,X,X+w,c=>{const gr=c.createLinearGradient(0,846,0,864);gr.addColorStop(0,'rgba(104,104,104,0)');gr.addColorStop(1,'rgba(104,104,104,1)');c.fillStyle=gr;c.fillRect(X,846,w,56+SHORE_W);});   // (and wet, smoother, at the waterline: along its wander, as the colour's)
  const avoid=l1Avoid();PAVE.pave(null,q,14,302,692,296,L1_PAVE[0](avoid));PAVE.pave(null,q,40,130,650,162,L1_PAVE[1](avoid));   // the yard's asphalt and the concrete pad, wet, with their drier patches, damp spots and puddles (the same calls as paintL1Ground's: PAVE, post.js)
  q.fillStyle='rgb(150,150,150)';q.fillRect(310,170,100,70);   // (the hut's floor, under its roof)
}
// (since v134) PAVE's weather for the yard and the pad, the same for the colour and the roughness pictures; and what to keep
// the puddles out from under: what stands there, and the hut, which has a roof
const L1_PAVE=[a=>({seed:4301,asph:true,avoid:a,pud:.08}),a=>({seed:4302,avoid:a,pud:.07})];
function l1Avoid(){return(L1&&L1.objs||[]).filter(o=>o.kind!=='void').concat([{x:300,y:160,w:120,h:90}]);}
function disposeL1(){
  if(!L1||!L1.scene)return;
  L1.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const m of[].concat(o.material)){if(m.map&&m.map!==L1.tex)m.map.dispose();m.dispose();}}});
  if(L1.tex)L1.tex.dispose();if(L1.rtex)L1.rtex.dispose();L1=null;
}
function buildLevel1(){
  disposeL1();
  const objsL=l1Objects();
  L1={objs:objsL,lamps:L1_LAMPS.map(l=>Object.assign({},l)),hq:[],scene:null,lights:null,canvas:null,tex:null,relay:null,scout:null,fence:[],gate:[],yard:[]};
  const sc=new T.Scene();sc.background=new T.Color(FOG);sc.fog=new T.FogExp2(FOG,NIGHT.fogK);L1.scene=sc;
  const fc=document.createElement('canvas');fc.width=Math.round((L1B.x1-L1B.x0)*L1S);fc.height=Math.round((L1B.y1-L1B.y0)*L1S);
  paintL1Ground(fc.getContext('2d'));groundAO(fc.getContext('2d'),objsL,L1S);   // (soft contact shadows round everything: post.js, since v129)
  const tex=new T.CanvasTexture(fc);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;L1.canvas=fc;L1.tex=tex;
  const rc=document.createElement('canvas');rc.width=L1B.x1-L1B.x0;rc.height=L1B.y1-L1B.y0;paintL1Rough(rc.getContext('2d'));L1.rtex=new T.CanvasTexture(rc);
  const keep=scene;scene=sc;   // build into Level 1's scene (addMesh, meshObjs, makeDinghy and makeSoldier add to `scene`)
  try{
    const gw=L1B.x1-L1B.x0,gh=L1B.y1-L1B.y0;
    const ground=new T.Mesh(new T.PlaneGeometry(gw,gh),wetGround(new T.MeshStandardMaterial({map:tex,roughnessMap:L1.rtex,roughness:1,metalness:.14}),gw,gh,34,.12,{x:L1B.x0,z:L1B.y1}));
    ground.rotation.x=-Math.PI/2;ground.position.set((L1B.x0+L1B.x1)/2,0,(L1B.y0+L1B.y1)/2);ground.receiveShadow=true;sc.add(ground);
    // beyond the edges: dark ground west, north and east; the river runs on south
    const om=new T.MeshStandardMaterial({color:0x1c1f22,roughness:1}),E=2500;
    for(const[x0,z0,x1,z1]of[[-E,L1B.y0-E,L1B.x1+E,L1B.y0],[-E,L1B.y0,L1B.x0,862],[L1B.x1,L1B.y0,L1B.x1+E,862]]){const m=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),om);m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,-.3,(z0+z1)/2);sc.add(m);}
    const water=new T.Mesh(new T.PlaneGeometry(gw+2*E,E+SHORE_W),waterMat({land:[[-1e5,-1e5,1e5,862]]}));   // (the river against the beach: post.js; it reaches SHORE_W in over the beach, where its line wanders in)
    water.rotation.x=-Math.PI/2;water.position.set((L1B.x0+L1B.x1)/2,.15,862-SHORE_W+(E+SHORE_W)/2);water.receiveShadow=true;water.renderOrder=-1;sc.add(water);
    meshObjs(objsL.filter(o=>o.kind!=='void'&&o.kind!=='water'));
    if(typeof edgeWood==='function')edgeWood(sc,{x0:L1B.x0,y0:L1B.y0,x1:L1B.x1,y1:862},['n','w','e'],4101);   // (a pine wood beyond the fences: terrain.js)
    if(typeof scrubTufts==='function')scrubTufts(sc,fc,L1B,L1S,4111,objsL);   // (grass tufts and ferns wherever the ground's green: terrain.js, since v133)
    if(typeof mistField==='function')mistField(sc,L1B,L1.lamps,4121);   // (thin ground mist, lit by the lamps it lies under: post.js, since v133)
    const d=makeDinghy();if(d.parent)d.parent.remove(d);sc.add(d);d.position.set(138,.1,858);d.rotation.y=.4;d.rotation.z=.05;L1.boat=d;   // pulled up on the beach: the way out (l1Exfil)
    for(const L of L1.lamps){if(L.fire){propFlame(L,sc);continue;}const hd=new T.Mesh(new T.BoxGeometry(6,2,4),new T.MeshBasicMaterial({color:L.c,toneMapped:false}));hd.position.set(L.x,L.h+1.6,L.y);sc.add(hd);L.head=hd;lampGlow(L,sc);if(L.pole)propLampPole(L,sc);}
    // the scout, dying by the hut's door (a soldier's model, no torch; Bryan, after v125: "the scout is alive, dying: his last
    // words are to take out the radio tower and to be careful, 'there is a real evil out there'. His sniper rifle still to
    // take."): down, his breath laboured (critical, figure.js), until one of ours gets to him (scoutTalk)
    const s={side:'P',team:'B',id:'SC',name:'Scout',x:L1_SCOUT.x,y:L1_SCOUT.y,ang:2.35,path:[],chair:true,elev:2.6,hp:5,weapon:null};makeSoldier(s);   // (on a chair: figure.js's seated pose, u.chair)
    {const U=s.m.fig&&s.m.fig.mat&&s.m.fig.mat.userData.U;if(U)U.uSkin.value.lerp(new T.Color(0x6a2a24).convertSRGBToLinear(),.4);}   // battered: his skin bruised and bloodied
    {const wd=new T.MeshStandardMaterial({color:0x3a2c22,roughness:.85}),mt=new T.MeshStandardMaterial({color:0x2a2e32,roughness:.5,metalness:.6}),cx=L1_SCOUT.x+2,cz=L1_SCOUT.y-2;   // the chair he's tied to
     const ch=new T.Group();ch.position.set(cx,0,cz);ch.rotation.y=-2.35+Math.PI/2;sc.add(ch);
     const bx=(w,h,d,m,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=true;ch.add(b);return b;};
     bx(7,.8,7,wd,0,4.2,0);bx(7,7,.8,wd,0,8,-3.3);for(const[x,z]of[[-3,-3],[3,-3],[-3,3],[3,3]])bx(.7,4.2,.7,mt,x,2.1,z);
     for(const z of[-1.5,1.5])bx(7.4,.25,.25,new T.MeshStandardMaterial({color:0x8a7a5a,roughness:.9}),0,6+z,-2.9);}   // (rope round the back)
    {const rg=new T.Group(),mt=new T.MeshStandardMaterial({color:0x1d2023,roughness:.45,metalness:.6}),wd=new T.MeshStandardMaterial({color:0x4a3624,roughness:.8});   // his sniper rifle, leaning on the wall by the door
     const b=(w,h,d,m,y)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.y=y;q.castShadow=true;rg.add(q);};
     b(1,8,1.6,wd,4);b(.5,9,.5,mt,12.5);b(1.2,4,1.2,mt,9);const sc2=new T.Mesh(new T.CylinderGeometry(.6,.6,4,8),mt);sc2.position.set(0,10,1.2);rg.add(sc2);
     rg.position.set(L1_RIFLE.x,0,L1_RIFLE.y+5);rg.rotation.x=-.22;sc.add(rg);L1.rifle=rg;}
    for(const k of['spot','beam'])if(s.m[k]&&s.m[k].parent)s.m[k].parent.remove(s.m[k]);s.m.ring.visible=false;
    s.m.g.position.set(s.x,0,s.y);s.m.g.rotation.y=-s.ang;L1.scout=s;extraFigs.length=0;extraFigs.push(s);   // (figure.js animates him)
    // the lights: a dark night like Level 2's, the lamps sharing a pool of six, two for muzzle flashes, one for blasts
    const hemi1=new T.HemisphereLight(NIGHT.sky,NIGHT.gnd,NIGHT.hemi);hemi1.userData.base=NIGHT.hemi;sc.add(hemi1);
    const moon1=new T.DirectionalLight(NIGHT.moon,NIGHT.moonK);moon1.position.set(360+NIGHT.mx,NIGHT.my,500+NIGHT.mz);moon1.target.position.set(360,0,500);
    const phone=matchMedia('(pointer:coarse)').matches;moon1.castShadow=true;moon1.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);
    Object.assign(moon1.shadow.camera,{left:-620,right:620,top:620,bottom:-620,near:50,far:1900});moon1.shadow.bias=-0.0008;moon1.shadow.radius=NIGHT.soft;sc.add(moon1,moon1.target);
    const pool=[];for(let k=0;k<(typeof lgPoolN==='function'?lgPoolN():LAMP_POOL);k++){const p=new T.PointLight(0xffffff,0,100,1.4);sc.add(p);pool.push(p);}   // (two with the lamps baked, light.js: the fire's)
    const mz=[];for(let k=0;k<2;k++){const m=new T.PointLight(0xffcf8a,0,95,2);sc.add(m);mz.push(m);}
    const bl=new T.PointLight(0xffa050,0,280,1.6);sc.add(bl);
    L1.lights={hemi:hemi1,moon:moon1,lampPool:pool,muzzle:mz,boomL:bl};
    if(typeof lgGrid==='function'&&lgGrid(sc,'l1',L1B,objsL,L1.lamps,3,{moon:moon1,hemi:hemi1}))lgPrewarm(sc);   // (the lamps' light baked, with the walls' shadows and the sky each spot sees: light.js, since v134)
  }finally{scene=keep;}
  L1.relay=objsL.find(o=>o.kind==='relay');
}

/* ---------- its guards ---------- */
function spawnL1(){
  const G=(id,x,y,ang,zone)=>hostile(id,x,y,{ang,zone,jumpy:false,l1:true,eye:L1E.eye,nade:0});
  const GZ={x0:250,x1:420,y0:520,y1:596},YZ={x0:60,x1:680,y0:310,y1:590};
  L1.fence=[G('L1',500,652,-Math.PI/2,{x0:440,x1:610,y0:612,y1:770})];   // by the shed, looking north: his back to the beach
  L1.gate=[G('L2',310,576,-2.25,GZ),G('L3',352,576,-.9,GZ)];             // either side of the gate, looking away from each other
  L1.yard=[G('L4',240,360,-.2,YZ),G('L5',288,360,Math.PI,YZ),G('L6',468,362,-Math.PI/2,YZ),G('L7',600,380,-2.3,YZ)];   // round the fire barrel and the sandbags
}

/* ---------- in and out ---------- */
function resetL1(){Object.assign(l1,{yardClear:false,words:null,scoutDead:false,diedT:-99,scoutUp:false,relayHP:100,relayDown:false,won:false,exfil:false,away:null,pick:null,t0:simT});leaveHeli();}
// Level 1 in play: the big map stashed, Level 1's built fresh (a clean ground, the relay standing, the scout dying)
function enterLevel1(){
  buildLevel1();
  stashOut(players);
  useMap({objs:L1.objs,hq:L1.hq,slow:[],lamps:L1.lamps,scene:L1.scene,lights:L1.lights});
  tankFires=[];rockets=[];charges=[];
  for(const p of players){moveMesh(p,L1.scene);Object.assign(p,{path:[],peek:null,tk:null,plant:null,supT:null,focus:null,elev:0,vaultK:0,crawl:false,lx:0,ly:0,inBoat:false,offMap:false});}
  players.forEach((p,i)=>{const s=L1_START[i]||L1_START[0];p.x=s[0];p.y=s[1];p.ang=-Math.PI/2;});
  units=[...players];MAPID='l1';LEVEL=1;
  spawnL1();enemies=units.filter(u=>u.side==='E');civs=[];
  resetL1();mission.t0=simT;contact=false;clearTeams();sel=[];cardGroup=[];
  VB={x0:L1B.x0,z0:L1B.y0,x1:L1B.x1,z1:L1B.y1};FIT.w=L1B.x1-L1B.x0+40;FIT.h=L1B.y1-L1B.y0+40;fitDist();
  zoom=2.4;yaw=0;tilt=0;camT={x:250,z:770};clampCam();updateCamera();
  l1Acts();updateObjUI();setStatus();buildCards();hud();
}
// back to the big map at once (a new game, Level 2 after this one, or Run it again)
function leaveLevel1Now(){
  if(MAPID!=='l1')return;const out=STASH.out;tut.on=false;if(l1.words){if(l1.words.u)l1.words.u.work=null;talkStop();l1.words=null;}extraFigs.length=0;leaveHeli();for(const p of players)p.inBoat=false;tut.tip=null;for(const el of document.querySelectorAll('.tutGlow'))el.classList.remove('tutGlow');   // (l1.words: the scout's last words cut short)
  for(const u of units)if(u.side!=='P'&&u.m&&u.m.g.parent)u.m.g.parent.remove(u.m.g);
  useMap(out);({tankFires,rockets,charges}=out.fx);MAPID='out';
  for(const p of players){p.offMap=false;moveMesh(p,out.scene);}
  units=[...out.units,...players.filter(p=>!out.units.includes(p))];enemies=units.filter(u=>u.side==='E');civs=[];
  VB={...out.vb};FIT.w=out.fit.w;FIT.h=out.fit.h;fitDist();tutShow();
}
function startLevel1(again){   // again: "Try Level 1 again" (straight onto the beach, no helicopter)
  reset();   // (Level 2's squad, outdoors; back from Level 1 first if need be)
  $('#intro').hidden=true;$('#end').hidden=true;$('#aar').hidden=true;
  enterLevel1();state='play';
  const go=()=>{tutStart(again);banner('Communications · Kilo Relay: knock out their radio tower up north.',3200);hud();};
  if(again)go();else startHeli(go);
  hud();
}
function startLevel3(){   // the data center (it was Level 2 until Bryan asked for an easier one before it: level2.js)
  LEVEL=3;clearSave();refreshSaveButtons();reset();if(typeof applyLoadout==='function')applyLoadout();darkFront(!DEPOT);startView();   // (dark until the outage's clock runs out: waves.js; Depot 9 since v140 starts lit, sites.js: the front's lamps were off for the landing and came on as the squad stepped ashore)   // (what was picked between missions: equip.js; its front dark once Level 2's power was cut)
  $('#intro').hidden=true;$('#end').hidden=true;$('#aar').hidden=true;
  state='play';startLanding();banner('Coming in to the dock…',2400);hud();
}

/* ---------- the start: a helicopter drops them on the beach (Bryan: "To start level 1, maybe a helicopter drops off the
   players, and a voice says, you're on your own now - good luck!") ----------
   It comes in low over the river from the south-east, hovers over the sand, the four jump out one after another and move
   up to their spots, and it climbs away to the south-west; the pilot on the radio as it comes in and as it goes. No orders
   until they're all down (heliBusy, input.js); the tutorial starts as it lifts away. */
const HELI={hover:{x:250,y:824,h:28},from:{x:600,y:1240,h:150},to:{x:-300,y:1200,h:190},T:{in:4.8,drop:5.3,gap:.42,out:7.6,gone:12}};
let heli=null;
function startHeli(onDone){
  const m=makeHeli();if(m.parent)m.parent.remove(m);L1.scene.add(m);
  heli={t:0,m,done:onDone,out:0,said:{}};
  for(const p of players){p.inHeli=true;p.x=HELI.hover.x;p.y=HELI.hover.y;p.path=[];}
  zoom=2.1;camT={x:240,z:790};clampCam();updateCamera();heliTick(0);
}
const heliBusy=()=>!!heli&&heli.out<players.length;   // (input.js: no orders until they're all on the ground)
/* How it flies (since v132; Bryan, after v131: "Helicopter looks choppy"). What was wrong: its nose went from 10 degrees up to
   level in one frame at the hover and from 7 down to level a moment before; the hover's sway began with a jolt; it swung its
   nose 84 degrees at a steady rate with a hard start and stop as it left; at the pick-up it turned 130 degrees in one frame and,
   once the level was won, stopped dead in the air with its rotor still (update stops at the end of a level). Now where it is
   comes from one smooth path a flight (heliDropAt; lzInAt and lzOutAt at the pick-up: in at speed, braking harder and then
   easing off with no jolt at either end; out the same the other way round, along a curve that starts the way its nose points),
   and how it sits in the air comes from how it's moving (heliPose): nose up as it brakes, down as it gathers speed, banked
   into its turn, its nose following the way it goes once it has some speed; all eased. heliEndFrame flies it on after a win. */
const heliEase=k=>k<=0?1.6*k:k>=1?1:1.6*k+.4*k*k*k-2.2*k*k*k*k+1.2*k*k*k*k*k;   // arriving, 0 to 1: in at speed, stopped at 1 (no acceleration at either end)
const heliGo=k=>1-heliEase(1-k);                                                 // leaving: from rest, gone at speed
const heliS=k=>{k=clamp(k,0,1);return k*k*(3-2*k);};
const angD=(a,b)=>{let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;else if(d<-Math.PI)d+=TAU;return d;};
function heliBez(A,B,C,D,e){   // a curve from A to D pulled toward B and C; past its end, straight on
  if(e>1)return{x:D.x+(D.x-C.x)*3*(e-1),y:D.y+(D.y-C.y)*3*(e-1)};
  const u=1-e,a=u*u*u,b=3*u*u*e,c=3*u*e*e,d=e*e*e;return{x:a*A.x+b*B.x+c*C.x+d*D.x,y:a*A.y+b*B.y+c*C.y+d*D.y};}
function heliPose(F,pos,t,dt,rest,calm){   // F: the flight ({m} and what it remembers), pos(t): where it is at a time, rest: the heading it holds when it's going nowhere, calm: on its wheels
  const d=.08,a=pos(t-d),b=pos(t),c=pos(t+d),vx=(c.x-a.x)/(2*d),vy=(c.y-a.y)/(2*d),ax=(c.x-2*b.x+a.x)/(d*d),ay=(c.y-2*b.y+a.y)/(d*d),sp=Math.hypot(vx,vy),w=heliS((sp-8)/70);
  const yawT=rest+(sp>1?angD(Math.atan2(vx,vy),rest)*w:0);
  if(F.yaw===undefined){F.yaw=yawT;F.pitch=0;F.roll=0;}
  F.yaw+=angD(yawT,F.yaw)*(1-Math.exp(-dt*5));
  const fx=Math.sin(F.yaw),fy=Math.cos(F.yaw),e2=1-Math.exp(-dt*3.5),sw=calm?0:1-w;   // (along its nose: fx, fy; to its left: fy, -fx)
  F.pitch+=(clamp((ax*fx+ay*fy)*.0034,-.26,.23)+.05*w-F.pitch)*e2;F.roll+=(clamp(-(ax*fy-ay*fx)*.004,-.4,.4)-F.roll)*e2;
  const m=F.m;m.position.set(b.x,b.h,b.y);m.rotation.set(0,0,0);m.rotateY(F.yaw);m.rotateX(F.pitch+Math.sin(t*.83)*.012*sw);m.rotateZ(F.roll+Math.sin(t*.61+1.3)*.016*sw);
  heliSpin(m,dt,t);return b;
}
const HELI_Y0=Math.atan2(HELI.hover.x-HELI.from.x,HELI.hover.y-HELI.from.y);   // the way it faces coming in, and over the beach
function heliDropAt(t){   // the drop-off: in to the hover, a gentle sway over the sand while they jump, then off round to the south-west
  const T=HELI.T,A=HELI.from,P=HELI.hover,Z=HELI.to;
  if(t<=T.in){const e=heliEase(t/T.in);return{x:A.x+(P.x-A.x)*e,y:A.y+(P.y-A.y)*e,h:A.h+(P.h-A.h)*e};}
  if(t<T.out){const k=heliS((t-T.in)/1.4)*heliS((T.out-t)/.9);return{x:P.x+Math.sin(t*.9)*1.6*k,y:P.y+Math.cos(t*.7)*1.3*k,h:P.h+Math.sin(t*1.3)*.9*k};}
  const k=(t-T.out)/(T.gone-T.out),e=heliGo(k),B={x:P.x+Math.sin(HELI_Y0)*70,y:P.y+Math.cos(HELI_Y0)*70},dx=Z.x-B.x,dy=Z.y-B.y,L=Math.hypot(dx,dy);   // (one turn: the curve's second handle on the line from its first to where it's going)
  const q=heliBez(P,B,{x:Z.x-dx/L*260,y:Z.y-dy/L*260},Z,e);
  return{x:q.x,y:q.y,h:P.h+(Z.h-P.h)*(.3*heliS(k*1.8)+.7*Math.max(0,e))};
}
function heliTick(dt){
  const H=heli;if(!H)return;H.t+=dt;const t=H.t,T=HELI.T,b=heliPose(H,heliDropAt,t,dt,HELI_Y0),x=b.x,y=b.y,yaw=H.yaw;
  H.pos={x,y,h:b.h};
  if(t>=T.drop){const n=Math.min(players.length,Math.floor((t-T.drop)/T.gap)+1);   // out of the doors one after another
    while(H.out<n){const i=H.out++,p=players[i];if(!p)break;const sd=i%2?1:-1,c=Math.cos(yaw),sn=Math.sin(yaw);
      p.inHeli=false;p.x=x+sd*12*c+(i<2?6:-6)*sn;p.y=y-sd*12*sn+(i<2?6:-6)*c;p.elev=b.h-8;p.ang=-Math.PI/2;   // (from the cabin's floor)
      const st=L1_START[i]||L1_START[0],path=findPath(p.x,p.y,st[0],st[1]);p.path=path||[];p.lastOrder=simT;}}
  if(t>.8&&!H.said.in&&(pilotSay('heli_in','Get ready.',t>2.4)))H.said.in=1;   // (a moment for his file to load: voice.js)   // (it was "Thirty seconds to the beach. Get ready." with the beach 4 s off, Bryan after v130: the clip cut down to its last two words, tools/voices/README.md)
  if(t>T.out+.3&&!H.said.out&&(pilotSay('heli_out','You’re on your own now. Good luck.',t>T.out+1.6)))H.said.out=1;
  if(t>=T.out+2.6&&H.done){const f=H.done;H.done=null;f();}   // (after the pilot's last word: the tutorial and the mission's line)
  if(t>=T.gone+2.5){heliGone(H.m);heli=null;}   // (well off the screen by then, a wide one too)
}
const PILOT_RADIO={lo:480,hi:2600,honkDb:7,drive:3.8,grit:.17,hiss:.04};   // (an aircraft's radio: a tighter band, driven harder, more hiss than the squad's handsets. Bryan, after v130, found him robotic; since v135 his voice is copied from a recorded reader's, refs/PL3.flac, so the radio is eased back a little)
function pilotSay(key,text,anyway){   // the pilot over the radio (his voice: sounds/voice/PL3.mp3 since v135); false while his file's still loading, unless anyway
  const d=typeof voiceClip==='function'?voiceClip('PL',key+'_1',{radio:true,fx:PILOT_RADIO}):0;
  if(!d&&!anyway&&sndOn&&typeof VSPR!=='undefined'&&VSPR&&VSPR.speakers.PL)return false;
  if(d&&typeof squelch==='function'){squelch(0);setTimeout(()=>squelch(0),(d+.1)*1000);}
  banner(`Pilot: \u201c${text}\u201d`,Math.max(2400,(d||1.8)*1000+700));return true;
}
function leaveHeli(){if(heli&&heli.m)heliGone(heli.m);heli=null;if(typeof l1!=='undefined'&&l1.pick&&l1.pick.m)heliGone(l1.pick.m);for(const p of players)p.inHeli=false;}   // (leaving Level 1, or starting it again)

/* ---------- the scout, the checkpoint, the relay ---------- */
function l1Acts(){
  for(let i=ACTS.length-1;i>=0;i--)if(ACTS[i].map==='l1')ACTS.splice(i,1);
  // (solo: one man goes even with the team selected, combat.js's escort: the hut is inside the radio tower's blast, and the
  //  tip that comes next is the rocket at the tower, with nothing else allowed meanwhile; the yard's clear by then anyway)
  // Two things to use: while he's dying, a tap sends a man to him (SCOUT · DYING, once the yard's guards are down); once he's
  // gone, his rifle (SNIPER RIFLE · TAKE IT), which the man who heard him out takes by himself (scoutRifleGo), so its ring is
  // only tapped if he was sent elsewhere first.
  ACTS.push({id:'scout',map:'l1',x:L1_SCOUT.x,y:L1_SCOUT.y,r:16,standY:16,solo:true,secs:.3,label:'SCOUT \u00b7 DYING',
    avail:()=>scoutDying()&&scoutCanTalk()&&!l1.words,act:u=>scoutTalk(u)});
  ACTS.push({id:'rifle',map:'l1',x:L1_RIFLE.x,y:L1_RIFLE.y,r:14,standY:-10,secs:1.5,solo:true,   // (standY: he takes it from inside the hut, not through the wall)
   label:'SNIPER RIFLE \u00b7 TAKE IT',
    avail:()=>!l1.scoutUp&&!l1.words,act:u=>scoutUp(u)});
  // C4 at the tower's foot (the rework: Kilo Relay teaches the charge the depot's production line needs; c4.js). Its blast
  // brings the tower down through l1Blast like a rocket's; the RPG and grenades still do it too.
  const R=L1.relay;if(R)c4Site({id:'c4-relay',map:'l1',x:R.x+R.w/2,y:R.y+R.h+10,r:16,label:'TOWER \u00b7 PLANT C4',head:l1RelayHead,headCol:'#ff8a6a',short:'PLANT C4',avail:()=>!l1.relayDown});   // (head, short: since v134 its pill and the tower's are one, RADIO TOWER over PLANT C4)
}
/* ---------- the scout's last words (Bryan, after v125: "Tutorial: the scout is alive, dying: his last words are to take out the
   radio tower and to be careful, 'there is a real evil out there'. His sniper rifle still to take.") ----------
   He lies by the hut's door, breathing hard. Once the yard's guards are down and nobody alerted is left, the first of ours to
   get to him (sent by a tap on him, or just coming within SCOUT_NEAR with a line to him) goes to his side and kneels, the camera
   closes in, and he speaks in story.js's talk panel (words only until they're voiced: tools/voices). Then he dies, the camera
   goes back, and the man who was with him takes his sniper rifle off the wall by himself (scoutRifleGo, then scoutUp). No orders
   while he speaks: the panel takes every tap on the map. */
const scoutDying=()=>!!L1&&!!L1.scout&&!L1.scout.dead;
const scoutCanTalk=()=>!!L1&&L1.yard.every(beaten)&&!enemies.some(e=>e.alerted&&!beaten(e));   // (nobody left to hurt them while he talks)
function scoutFinder(){   // one of ours up and close enough to him, with a line to him: the nearest
  const s=L1.scout;let best=null,bd=SCOUT_NEAR;
  for(const p of players){if(!alive(p)||p.carry||p.inBoat||p.inHeli||p.offMap)continue;const d=hyp(p.x-s.x,p.y-s.y);if(d<bd&&los(p.x,p.y,s.x,s.y,true)){bd=d;best=p;}}
  return best;
}
function scoutLines(u){
  const S=L1.scout;
  return[
    {who:S,text:'You came\u2026 Too late for me, I think.',clip:'scout_1'},   // (voiced since v135: tools/voices/gen_live.py; his voice SC, a recorded reader's, refs/SC.flac)
    {who:u,to:S,text:'Easy. Stay with me. We\u2019ll get you out of here.',clip:'scout_easy_1'},
    l1.relayDown?{who:S,text:'The tower\u2026 you got it. Good.',clip:'scout_2b'}:{who:S,text:'No. Listen. The radio tower, by the hut. Take it out. Everything they\u2019ve got goes through it.',clip:'scout_2'},
    {who:S,text:'Grab my rifle. It\u2019s by the door. You\u2019ll need it.',clip:'scout_3'},
    {who:S,text:'And be careful\u2026 There is a real evil out there.',clip:'scout_4'},
  ];
}
function scoutTalk(u){
  const s=L1.scout;if(!scoutDying()||l1.words||talkActive())return;
  l1.words={u,cam:{x:camT.x,z:camT.z,zoom}};
  if(u){   // he goes to the scout's side and kneels there (and stays: no going back to the others mid-word, combat.js's ret)
    const sp=openSpot(s.x+12,s.y+14,players.filter(p=>p!==u&&!p.dead).map(destOf))||{x:s.x+12,y:s.y+14};
    u.path=hyp(u.x-sp.x,u.y-sp.y)>8?findPath(u.x,u.y,sp.x,sp.y)||[]:[];u.lastOrder=simT;u.ret=null;u.work='kneel';u.focus=null;u.supT=null;
    useGos=useGos.filter(g=>g.u!==u);
  }
  camPan={from:{x:camT.x,z:camT.z,zoom},to:{x:s.x,z:s.y+24,zoom:frameZoom(150,110)},t:0,dur:1.2};   // (close on them: the panel covers the bottom of the map)
  talkStart(scoutLines(u),scoutDies);
}
function scoutDies(){   // (the talk's end, or its Skip)
  const W=l1.words,s=L1&&L1.scout;l1.words=null;if(!s||s.dead)return;
  s.dead=true;s.downed=false;s.critical=false;s.hp=0;l1.scoutDead=true;l1.diedT=simT;
  const u=W&&W.u;if(u){u.work=null;if(alive(u))callouts.push({x:u.x,y:u.y,t:0,dur:2.6,text:'He\u2019s gone.',col:'#dfe6ea',small:true});}
  if(W&&MAPID==='l1'&&state==='play')camPan={from:{x:camT.x,z:camT.z,zoom},to:W.cam,t:0,dur:1.2};   // (back to the view before)
  const took=!!u&&MAPID==='l1'&&state==='play'&&scoutRifleGo(u);
  banner(took?`The scout is gone. ${u.name} takes his sniper rifle.`:'The scout is gone. His sniper rifle leans by the door: select a soldier and tap it to take it.',3400);hud();
}
// The man who heard him out takes the rifle by himself (Bryan, after v129: "Can the sniper be automatically picked up by the unit
// talking to the dying scout?"): he gets up off his knee, steps to it and takes it off the wall, with no tap. It's the rifle's own
// job (interior.js's useGos: the ring fills on him, scoutUp at its end), so another order to him on the way calls it off, and
// then the rifle is there to tap as before (the hint line and the tutorial's rifle tip say so). He stays where he took it.
const rifleTaker=()=>{const g=useGos.find(g=>g.a.id==='rifle'&&g.a.map==='l1');return g?g.u:null;};
function scoutRifleGo(u){
  const a=ACTS.find(a=>a.id==='rifle'&&a.map==='l1');if(!a||l1.scoutUp||!alive(u)||u.carry||u.inBoat||u.inHeli||useFor(a))return false;
  const sx=a.x+(a.standX||0),sy=a.y+(a.standY??14),sp=openSpot(sx,sy,players.filter(p=>p!==u&&!p.dead).map(destOf))||{x:sx,y:sy};
  const p=hyp(u.x-sp.x,u.y-sp.y)>4?findPath(u.x,u.y,sp.x,sp.y):[];
  if(!p&&hyp(u.x-a.x,u.y-a.y)>a.r+18)return false;   // (no way to it from where he is: it waits for a tap)
  u.path=p||[];u.lastOrder=simT;u.ret=null;u.focus=null;u.supT=null;useGos=useGos.filter(g=>g.u!==u);zipGos=zipGos.filter(z=>z.u!==u);useGos.push({u,a,prog:0});
  return true;
}
function scoutUp(u){   // (the name kept: l1.scoutUp is "his rifle's been taken")
  l1.scoutUp=true;const s=L1.scout;
  if(L1&&L1.rifle&&L1.rifle.parent)L1.rifle.parent.remove(L1.rifle);   // (off the wall)
  if(u){if(u.weapon!=='sniper'){u.weapon2=u.weapon||'rifle';u.weapon='sniper';if(u.m)figRefresh(u);}callout(u,'Sniper rifle',C.good);buildCards();}   // (his own gun on his back: the card's SWAP tag, as with the tower's)
  banner(`${u?u.name+' has':'You have'} the scout's sniper rifle. Now the radio tower: C4 at its foot, or Hayes's RPG.`,3200);hud();
}
function l1Blast(x,y,by){   // (from tankBlast: every grenade and rocket)
  if(MAPID!=='l1'||!L1||!L1.relay||l1.relayDown)return;
  const d=rectDist(x,y,L1.relay);if(d>60)return;
  l1.relayHP-=d<25?100:50;L1.relay.hitT=simT;   // (within 2.5 m one does it, anywhere else within 6 m two, as the banner says: until v134 it fell off with distance, so at 4 m it took five and at 5.5 m a dozen, with four frags in the squad and "Hit it again" on screen)
  if(l1.relayHP<=0)relayDown();else banner('The tower\'s damaged. Hit it again.',2000);
}
function relayDown(){
  l1.relayDown=true;const R=L1.relay,cx=R.x+R.w/2,cy=R.y+R.h/2;
  if(R.mesh){R.mesh.rotation.z=.6;R.mesh.rotation.x=.15;R.mesh.position.y=-3;}   // it buckles and leans over
  if(R.light)R.light.visible=false;
  for(let k=0;k<6;k++)sparks.push({x:cx+(Math.random()-.5)*20,y:cy+(Math.random()-.5)*20,t:-k*.06});
  booms.push({x:cx,y:cy,t:0});shake(.9);if(typeof sfxSparks==='function')sfxSparks(cx,cy);
  banner('Radio tower down. They\'re deaf and blind.',2600);
  setTimeout(()=>l1Exfil(),2200);
}
/* ---------- the way out (Bryan: "after blowing the radio tower, you hop on a dinghy, which brings you to where level 2 is
   now"): back to the boat on the beach; once everyone who's alive is in its ring (a man who's down carried in), they push
   off, the boat heads out over the river, and the mission's complete. ---------- */
const L1_BOAT={x0:110,x1:240,y0:804,y1:858};
// (since v126, Bryan: "the first level should have an easier way to exit near the communication tower": no walk back to the beach.
//  With the tower down the helicopter that dropped them comes back to a landing zone beside it, L1_LZ, north-east of the mast (it lands there on its wheels and waits, since v132: it hovered);
//  it's a way through like the boat was (interior.js's boatExit): a tap sends everyone, and once all who are alive are in it
//  (anyone down carried in) they climb aboard, it lifts away north, and the mission's complete. The boat stays on the beach.)
const L1_LZ={x0:520,x1:690,y0:132,y1:212},LZ_HOVER={x:605,y:168,h:26};
function l1Exfil(){
  if(l1.exfil||l1.won||state!=='play'||MAPID!=='l1')return;l1.exfil=true;updateObjUI();
  const r=players.find(p=>p.id==='A1'&&alive(p)&&!p.joined)||players.find(alive);
  if(r)callouts.push({x:r.x,y:r.y,t:0,dur:3,text:'Tower\u2019s down. Get to the LZ, the bird\u2019s coming.',col:'#dfe6ea',small:true});
  pilotSay('heli_back','On my way. Landing zone east of the tower.',true);   // (he's there in 6 s: no "Thirty seconds")
  const m=makeHeli();if(m.parent)m.parent.remove(m);L1.scene.add(m);l1.pick={t:0,m,ph:'in'};
  hud();
}
const boatNeed=()=>players.filter(p=>!p.dead);
const boatIn=p=>p.x>=L1_LZ.x0&&p.x<=L1_LZ.x1&&p.y>=L1_LZ.y0&&p.y<=L1_LZ.y1;
const LZ_A={x:380,y:600,h:130},LZ_Y0=Math.atan2(LZ_HOVER.x-LZ_A.x,LZ_HOVER.y-LZ_A.y),LZ_GROUND=13.7,LZ_T=7.8;   // where it comes from, the way it faces, its height on its wheels, and how long until it's down (since v132 in from the south-west over the yard, its tail over the pad: from the north-east it came down through the wood's treetops and sat with its tail in them)
function lzInAt(t){const H=LZ_HOVER,A=LZ_A,e=heliEase(t/6);return{x:A.x+(H.x-A.x)*e,y:A.y+(H.y-A.y)*e,h:A.h+(H.h-A.h)*e+(LZ_GROUND-H.h)*heliS((t-6)/1.8)};}   // in over 6 s to a low hover, then down onto its wheels
function lzOutAt(t){   // up off its wheels, then away the way it's facing, north over the wood and climbing
  const H=LZ_HOVER,e=heliGo(t/5),Z={x:H.x+220,y:H.y-620},B={x:H.x+Math.sin(LZ_Y0)*110,y:H.y+Math.cos(LZ_Y0)*110},dx=Z.x-B.x,dy=Z.y-B.y,L=Math.hypot(dx,dy),q=heliBez(H,B,{x:Z.x-dx/L*240,y:Z.y-dy/L*240},Z,e);
  return{x:q.x,y:q.y,h:LZ_GROUND+14*heliS(t/1.3)+170*Math.max(0,e)};}
const lzSitAt=()=>({x:LZ_HOVER.x,y:LZ_HOVER.y,h:LZ_GROUND});
function exfilTick(dt){
  if(!l1.exfil||l1.won)return;const P=l1.pick;if(!P)return;P.t+=dt;const H=LZ_HOVER;
  if(P.ph==='in'){P.pos=heliPose(P,lzInAt,P.t,dt,LZ_Y0);if(P.t>=LZ_T){P.ph='wait';P.t=0;}}
  else if(P.ph==='wait'){heliPose(P,lzSitAt,P.t,dt,LZ_Y0,true);
    const need=boatNeed();
    if(need.length&&need.every(boatIn)&&need.every(p=>!p.downed||p.carriedBy||boatIn(p))){   // all at the LZ: aboard
      P.ph='board';P.t=0;tutStop();sel=[];cardGroup=[];preview=null;mode=null;l1.away=0;
      for(const p of need){if(p.carry){const c=p.carry;c.carriedBy=null;p.carry=null;}Object.assign(p,{path:[],supT:null,focus:null,silent:null});}
      bigText('Everyone aboard','clear');hud();}}
  else if(P.ph==='board'){heliPose(P,lzSitAt,P.t,dt,LZ_Y0,true);
    const need=boatNeed(),n=Math.min(need.length,Math.floor(P.t/.35)+1);need.slice(0,n).forEach(p=>{p.inHeli=true;p.x=H.x;p.y=H.y;});
    if(P.t>need.length*.35+.6){P.ph='out';P.t=0;}}
  else if(P.ph==='out'){P.pos=heliPose(P,lzOutAt,P.t,dt,LZ_Y0);for(const p of boatNeed()){p.x=H.x;p.y=H.y;}
    if(P.t>=1.6&&!l1.won)l1Win();}
}
function heliEndFrame(dt){   // (main.js's frame, once the level's won: update has stopped, and the helicopter flies on out of sight behind the report)
  if(MAPID!=='l1'||!L1||typeof l1==='undefined')return;const P=l1.pick;
  if(P&&P.ph==='out'&&P.m){P.t+=dt;P.pos=heliPose(P,lzOutAt,P.t,dt,LZ_Y0);if(P.t>9){heliGone(P.m);P.m=null;}}
}
function l1Win(){
  if(l1.won||state!=='play'||MAPID!=='l1')return;l1.won=true;tutStop();
  try{localStorage.setItem(L1_DONE_KEY,'1');}catch(e){}
  if(typeof opsDone==='function')opsDone('comms');   // (Communications down: ops.js)
  state='end';setStatus();bigText('Mission complete!','complete');setTimeout(showAAR,2600);
}
function l1Threat(){   // before anyone's seen: where previews judge cover from
  if(!L1.fence.every(beaten))return{x:500,y:652};if(!L1.gate.every(beaten))return{x:331,y:576};if(!L1.yard.every(beaten))return{x:380,y:365};return{x:480,y:190};
}

/* ---------- every tick (from update) ---------- */
function l1Tick(dt){
  if(MAPID!=='l1'||!L1)return;
  stationTick(dt);useTick(dt);tutTickL1(dt);heliTick(dt);exfilTick(dt);   // the medic station and ammo drop; the scout (interior.js's things to use); the tutorial; the helicopter in, the boat out
  if(scoutDying()&&!l1.words&&state==='play'&&scoutCanTalk()&&!talkActive()){   // one of ours gets to the dying scout: his last words (not over a tip that's asking for something else)
    const L=tutLock();if(!L||L.k==='scout'){const u=scoutFinder();if(u)scoutTalk(u);}}
  if(L1.relay&&L1.relay.light)L1.relay.light.visible=!l1.relayDown&&Math.sin(simT*4)>0;   // the mast's warning light blinks
  if(!l1.yardClear&&L1.yard.every(beaten)&&simT-lastNoiseT>2){   // the yard clear: a checkpoint by the relay hut
    l1.yardClear=true;addZones(L1_REST);bigText('Checkpoint','clear');
    banner('Yard clear. A medic station and an ammo drop are by the hut.',3200);chatSecured();updateObjUI();
  }
}
function l1Hint(){
  if(tutStep())return '';   // (the boot camp's box says it)
  if(l1.relayDown)return l1.exfil?'To the helicopter at the landing zone east of the tower: tap its arrows and everyone goes. Carry anyone who\'s down.':'Radio tower down.';
  if(!L1.yard.every(beaten))return L1.fence.every(beaten)?(L1.gate.every(beaten)?'Clear the yard: get into cover first, then fire. The ambush gives you an edge.':'Two guards at the gate: Alpha\'s silencers can drop them together. Select Alpha and tap each one.'):'One guard by the shed has his back to you: select one soldier and tap him to take him down.';
  if(!l1.scoutUp){if(l1.words)return '';const tk=rifleTaker();return scoutDying()?'The scout is in the hut by the tower, tied to a chair, still alive. Select a soldier and tap him, or go in to him.':tk?`The scout\'s gone. ${tk.name} is taking his sniper rifle.`:'The scout\'s gone. His sniper rifle leans by the hut\'s door: select a soldier and tap it to take it.';}
  return 'Bring down the radio tower east of the hut: select a soldier and tap PLANT C4 at its foot, then keep clear. Or Hayes\'s RPG, or a grenade close to it.';
}

/* ---------- drawn on the overlay ---------- */
function drawL1(now){
  if(MAPID!=='l1'||!L1||!L1.relay)return;
  const st=tutStep(),tip=!st&&tut.on&&tut.tip&&!tut.ack&&!tut.loose?tut.tip:null,src=st||tip;
  const m0=src&&(st&&st.pick?tut.mk:typeof src.mark==='function'?src.mark():src.mark);
  if(src&&src.guide){   // a dotted line from the soldier to where his route should go (Bryan: boot camp 5/7)
    const u=players.find(p=>p.id===src.guide.id),g=src.guide;
    if(u&&alive(u)){toSBack=false;const a=toS(u.x,u.y,1),b=toS(g.x,g.y,1);if(!toSBack){ox.setLineDash([3,7]);ox.lineDashOffset=-now*14;ox.strokeStyle='rgba(77,243,255,.85)';ox.lineWidth=2.6;ox.lineCap='round';ox.beginPath();ox.moveTo(...a);ox.lineTo(...b);ox.stroke();ox.setLineDash([]);ox.lineCap='butt';}}
  }
  if(m0){const p=(Math.sin(now*4)+1)/2,col=m0.col||'#4df3ff';toSBack=false;gPath(m0.x,m0.y,m0.r+p*4);if(!toSBack){ox.strokeStyle=col;ox.lineWidth=2.6;ox.setLineDash([6,5]);ox.lineDashOffset=-now*12;ox.stroke();ox.setLineDash([]);const[lx,ly]=below(m0.x,m0.y+m0.r,6);pillAt(m0.label||'HERE',lx,ly,col);}}   // the spot to tap (pillAt since v134: drawn before the things to use, so their pills keep off it)
  // (the way out, the boat on the beach, is a marker with the other ways through since v116: interior.js's boatExit and drawGather)
  const R=L1.relay,cx=R.x+R.w/2,cy=R.y+R.h/2;
  if(l1.scoutUp&&!l1.relayDown&&!(tip&&tip.k==='rpg')){const p=(Math.sin(now*3)+1)/2;toSBack=false;gPath(cx,cy,30+p*3);if(!toSBack){ox.strokeStyle='rgba(255,138,106,.85)';ox.lineWidth=2.4;ox.setLineDash([7,5]);ox.lineDashOffset=-now*10;ox.stroke();ox.setLineDash([]);}}   // the ring under the tower: what to aim at (Bryan)
  if(!l1.relayDown&&!actsHere().some(a=>a.id==='c4-relay')){toSBack=false;const[lx,ly]=below(cx,cy+R.h/2,10);if(!toSBack)labelAt(l1RelayHead(),lx,ly,'#ff8a6a');}   // (Bryan: "it should say Radio Tower - RPG". Since v134 it's the first line of the C4 spot's pill while that's there, drawActs: one pill for the one mast)
}
function l1RelayHead(){return l1.relayHP<100?`RADIO TOWER · C4 OR RPG · ${Math.max(0,Math.round(l1.relayHP))}%`:'RADIO TOWER · C4 OR RPG';}

/* ---------- the tutorial (docs/tutorial.md): the boot camp on the beach, then tips the first time things come up ----------
   A step ends when the player does the thing; what to touch pulses (a tab, a card, a button, a ring on the ground). Tips wait
   until the boot camp is over and show once each. "Skip tutorial" / "Turn off tips" turn both off.
   The lock (Bryan: "it should also not allow any other actions to happen unless you do the tip"): while a step or a tip is up,
   only what it asks for goes through (tutAllows, called from input.js, hud.js and cards.js), plus what it takes to get there
   (picking soldiers, for most tips). The camera, Pause, Fit map and sound always work; anything else gives the bubble a shake.
   A tip that only tells you something ends with a tap on it ("Tap to continue"); one that asks for something ends when it's
   done, and time runs at quarter speed meanwhile (tutSlow, in state.js's timeScale). If the moment it's about passes (the guard
   turns round, the fight's over) the tip goes; if its action is tried and can't be done from there (no way behind him, no safe
   throw: the game says why), the lock lifts so the player can sort it out. */
const cardOf=id=>{const p=players.find(u=>u.id===id);return p?[...document.querySelectorAll('#cards .ucard')].find(el=>{const n=el.querySelector('.uc-name');return n&&n.textContent===p.name;})||null:null;};
const cardUp=c=>!!c&&!c.hidden&&!$('#cards').hidden;
const ROUTE_SPOT={x:414,y:796,r:22},TK_SPOT={x:494,y:726,r:24},VOL_SPOT={x:332,y:650,r:26},YARD_SPOT={x:493,y:558,r:24};   // where the steps send the squad (v135: the yard's ring behind the east sandbags: by the barrels, with the men put where the finger is, all four stood in the open on the guards' side)
const l1NearSpot=(team,x,y,r)=>players.filter(p=>p.team===team&&alive(p)).every(p=>hyp(p.x-x,p.y-y)<r&&!p.path.length);
// what a tap at screen point (sx,sy) lands on, in tap()'s order: one of ours, else a hostile, else the ground (the world point
// and the spot tapTarget picks for a tap on a container's side)
function tutHit(sx,sy){
  const[wx,wy]=toW(sx,sy),[bx,by]=toS(wx,wy),u=unitAtScreen(sx,sy,false),m=u&&typeof tapManAt==='function'?tapManAt(u,sx,sy):null,t=m||tapTarget(sx,sy);   // (since v136 a tap on one of a selected group who stands against a thing is a move there, input.js's tapManAt: the place it means, not the man)
  return{u:m?null:u,e:u?null:enemyAtScreen(sx,sy),x:wx,y:wy,tx:t.x,ty:t.y,inMap:hyp(bx-sx,by-sy)<4&&wx>=VB.x0&&wy>=VB.z0&&wx<=VB.x1&&wy<=VB.z1};
}
const tutNear=(h,x,y,r)=>!h.u&&!h.e&&(hyp(h.x-x,h.y-y)<r||hyp(h.tx-x,h.ty-y)<r);   // the ground near (x,y)
const ourMan=(h,t)=>!!h.u&&!h.u.downed&&(!t||h.u.team===t);
// changing who's selected: the tabs, a card, holding a soldier, the lasso, Clear, a tap on one of ours who's up
const tutPick=(k,x)=>k==='tab'||k==='card'||k==='hold'||k==='lasso'||(k==='btn'&&x==='clear')||(k==='tap'&&ourMan(x));
const fromUs=a=>a.some(n=>n.by&&n.by.side==='P'&&!n.smoke);   // a frag or a rocket of ours in the air
const blastLeft=()=>players.some(p=>alive(p)&&!p.downed&&((p.spec==='rpg'&&p.specN>0)||p.grenade>0));
// a step or tip: text; glow() what to touch; need(kind,x) what goes through while it's up (kind: 'tap' with x what it lands on,
// 'hold'/'card' with x the soldier, 'gear' with x {u,id,item}, 'tab' with x 'A'/'B'/'all', 'btn' with x its name,
// 'lasso'); done() when it's been done; ack: a notice, ended by a tap on it; still() whether the moment's still there;
// act(kind,x) the input that should do it (if it doesn't, the lock lifts); modes an aiming mode it keeps
const TUT_STEPS=[
  {text:'<b>Look around.</b> Drag the map with one finger. Pinch to zoom in and out.',cam:true,done:()=>hyp(camT.x-tut.cam0.x,camT.z-tut.cam0.z)>50||Math.abs(zoom-tut.cam0.zoom)>.25},
  {text:'<b>Pick a team.</b> Tap <b>ALPHA</b> at the bottom to select Reyes and Kowalski.',glow:()=>$('.tab[data-team="A"]'),
   need:(k,x)=>(k==='tab'&&x==='A')||(k==='tap'&&ourMan(x,'A')),done:()=>sel.length===2&&sel.every(u=>u.team==='A')},
  {text:'<b>Move into cover.</b> Tap the cyan ring behind the container. Green ghosts are in cover, red are exposed. Tap the same spot again to go.',mark:{x:334,y:781,r:24},
   need:(k,x)=>(k==='tab'&&x==='A')||(k==='tap'&&((ourMan(x,'A')&&!sel.includes(x.u))||tutNear(x,334,781,70))),done:()=>l1NearSpot('A',334,781,50)},   // (a tap on one of a selected pair would split them)
  {text:'<b>One man.</b> Tap Reyes\'s card to give orders to him alone. Tap it again for the whole team.',glow:()=>cardOf('A1'),
   need:(k,x)=>((k==='card'||k==='hold')&&x.id==='A1')||(k==='tap'&&!!x.u&&x.u.id==='A1'),done:()=>sel.length===1&&sel[0].id==='A1'},
  {text:'<b>Send him.</b> With one man selected, a single tap sends him: tap the ring by the crate.',guide:{id:'A1',...ROUTE_SPOT},mark:{...ROUTE_SPOT,label:'REYES HERE'},   // (it was drawing a route, Bryan's dotted line to the box right of the container; he took drawing out after v90)
   need:(k,x)=>((k==='card'||k==='hold'||k==='draw')&&x.id==='A1')||(k==='tap'&&!!x.u&&x.u.id==='A1')||(k==='tap'&&onlyReyes()&&tutNear(x,ROUTE_SPOT.x,ROUTE_SPOT.y,60))||(k==='drawEnd'&&hyp(x.x-ROUTE_SPOT.x,x.y-ROUTE_SPOT.y)<60),   // (or hold him and draw his route there: input.js)
   done:()=>{const r=reyes();return!!r&&headedTo([r],ROUTE_SPOT,48);}},
  {text:'<b>Bring Bravo up.</b> Tap <b>BRAVO</b>, then the ring by the container, twice. <b>ALL</b> selects everyone.',glow:()=>$('.tab[data-team="B"]'),
   pick:()=>{const far=c=>Math.min(...players.filter(p=>p.team==='A'&&alive(p)).map(p=>hyp(p.x-c.x,p.y-c.y)));return[{x:266,y:781,r:24},{x:334,y:781,r:24}].sort((a,b)=>far(b)-far(a))[0];},   // the half of the container Alpha isn't in (a tap on one of Alpha would pick him instead)
   need:(k,x)=>(k==='tab'&&(x==='B'||x==='all'))||(k==='tap'&&((ourMan(x,'B')&&!sel.includes(x.u))||tutNear(x,tut.mk.x,tut.mk.y,70))),done:()=>l1NearSpot('B',tut.mk.x,tut.mk.y,50)},
  {text:'<b>Stay hidden.</b> Near guards your men sneak by themselves. The ring at the top fills as a guard notices you; red wedges show where they look.',glow:()=>$('#alert'),timed:8,ack:true},
];
// After the boot camp (Bryan, playtesting): the takedown, then the double silent shot at the gate, then into the yard to
// suppress and throw a grenade, each led step by step (a ring where to go, then what to tap); the rest come up as they happen
const shedG=()=>L1.fence[0],reyes=()=>players.find(p=>p.id==='A1');
const quiet=()=>!contact&&!enemies.some(e=>e.alerted&&!beaten(e));
const onlyReyes=()=>sel.length===1&&sel[0].id==='A1';
const alphaSel=()=>{const a=players.filter(p=>p.team==='A'&&alive(p));return a.length>0&&sel.length===a.length&&a.every(u=>sel.includes(u));};
const allSel=()=>{const a=players.filter(alive);return sel.length===a.length&&a.every(u=>sel.includes(u));};
const atSpot=(list,s,r)=>list.length>0&&list.every(p=>!p.path.length&&hyp(p.x-s.x,p.y-s.y)<r);
// sent there (or there already): a move step is done once it's ordered, so the game isn't held in slow motion while they walk
const headedTo=(list,s,r)=>list.length>0&&list.every(p=>{const e=p.path.length?p.path[p.path.length-1]:p;return hyp(e.x-s.x,e.y-s.y)<r;});
const ringOn=(e,label,col)=>e&&{x:e.x,y:e.y,r:15,label,col};
const nadeTarget=()=>{let best=null,bd=1e9;for(const e of enemies){if(beaten(e)||!e.vis)continue;for(const p of players)if(alive(p)&&p.grenade>0){const d=hyp(p.x-e.x,p.y-e.y);if(d<170&&d<bd){bd=d;best=e;}}}return best;};
const TUT_TIPS=[
  {k:'seen',ack:true,when:()=>enemies.some(e=>e.vis&&!e.dead&&!e.alerted),text:'<b>A guard.</b> His red wedge is where he\'s looking. Stay out of it and he won\'t see you.'},
  // the takedown: Reyes alone to the ring behind the shed guard, then tap the guard
  {k:'tkmove',when:()=>{const g=shedG(),r=reyes();return!!g&&!beaten(g)&&!g.alerted&&quiet()&&!!r&&alive(r)&&!r.tk&&!canTakedown(r,g)&&!atSpot([r],TK_SPOT,45);},
   still:()=>{const g=shedG(),r=reyes();return!!g&&!beaten(g)&&!g.alerted&&quiet()&&!!r&&alive(r);},
   mark:{...TK_SPOT,label:'REYES HERE'},glow:()=>onlyReyes()?null:cardUp(cardOf('A1'))?cardOf('A1'):$('.tab[data-team="A"]'),
   need:(k,x)=>((k==='card'||k==='hold'||k==='draw')&&x.id==='A1')||(k==='tab'&&x==='A')||(k==='tap'&&!!x.u&&x.u.id==='A1')||(k==='tap'&&onlyReyes()&&tutNear(x,TK_SPOT.x,TK_SPOT.y,60))||(k==='drawEnd'&&hyp(x.x-TK_SPOT.x,x.y-TK_SPOT.y)<60),
   done:()=>{const r=reyes();return!!r&&(!!r.tk||headedTo([r],TK_SPOT,45)||(onlyReyes()&&canTakedown(r,shedG())));},
   text:'<b>Takedown.</b> Tap Reyes\'s card to take him alone, then the ring behind the guard by the shed. Stay out of his red wedge.'},
  {k:'tk',gap:.4,when:()=>sel.length===1&&enemies.some(e=>canTakedown(sel[0],e)),still:()=>sel.length===1&&enemies.some(e=>canTakedown(sel[0],e)),
   mark:()=>ringOn(enemies.find(e=>canTakedown(sel[0],e)),'TAP HIM'),
   need:(k,x)=>k==='tap'&&!!x.e&&sel.length===1&&canTakedown(sel[0],x.e),act:k=>k==='tap',done:()=>players.some(p=>p.tk),
   text:'<b>Takedown.</b> His back is to your man: tap the guard and he sneaks up and takes him out without a sound.'},
  // the double silent shot: Alpha to the ring by the gate, then tap one guard, then the other
  {k:'volmove',when:()=>L1.fence.every(beaten)&&L1.gate.every(e=>!beaten(e)&&!e.alerted)&&quiet()&&volleyCrew(players.filter(p=>p.team==='A')).length>1&&!l1NearSpot('A',VOL_SPOT.x,VOL_SPOT.y,60),
   still:()=>L1.gate.some(e=>!beaten(e)&&!e.alerted)&&quiet(),
   mark:{...VOL_SPOT,label:'ALPHA HERE'},glow:()=>alphaSel()?null:$('.tab[data-team="A"]'),
   need:(k,x)=>(k==='tab'&&x==='A')||(k==='tap'&&ourMan(x,'A')&&!sel.includes(x.u))||(k==='tap'&&alphaSel()&&tutNear(x,VOL_SPOT.x,VOL_SPOT.y,60))||(k==='btn'&&x==='clear'),
   done:()=>headedTo(players.filter(p=>p.team==='A'&&alive(p)),VOL_SPOT,60),
   text:'<b>Silent shots.</b> Both of Alpha\'s rifles are silenced. Tap <b>ALPHA</b>, then the ring by the gate, twice.'},
  {k:'volley',gap:.4,when:()=>L1.fence.every(beaten)&&sel.filter(alive).length>=2&&L1.gate.some(e=>!beaten(e)&&!e.alerted&&canVolley(sel,e)),
   still:()=>L1.gate.some(e=>!beaten(e)&&!e.alerted&&canQuiet(sel,e))||players.some(p=>p.silent),   // (the second guard: one silent shooter in reach is enough)
   mark:()=>ringOn(L1.gate.find(e=>!beaten(e)&&canQuiet(sel,e)&&!players.some(p=>p.silent&&p.silent.e===e)),'TAP'),
   need:(k,x)=>k==='tap'&&!!x.e&&canQuiet(sel,x.e),act:k=>k==='tap',progress:()=>!!volley||players.some(p=>p.silent)||L1.gate.some(beaten),done:()=>L1.gate.every(beaten),
   text:'<b>Silent shots.</b> Tap one guard, then the other: Reyes and Kowalski take one each, on the same count.'},
  // the yard: everyone into cover behind the sandbags, then suppress and a grenade
  {k:'yardmove',when:()=>L1.gate.every(beaten)&&L1.yard.some(e=>!beaten(e))&&quiet()&&!atSpot(players.filter(alive),YARD_SPOT,75),
   still:()=>L1.yard.some(e=>!beaten(e))&&quiet(),
   mark:{...YARD_SPOT,label:'EVERYONE HERE'},glow:()=>allSel()?null:$('#allBtn'),
   need:(k,x)=>(k==='tab'&&x==='all')||(k==='tap'&&allSel()&&tutNear(x,YARD_SPOT.x,YARD_SPOT.y,70))||(k==='btn'&&x==='clear'),
   done:()=>headedTo(players.filter(alive),YARD_SPOT,75),
   text:'<b>Into the yard.</b> Four guards ahead. Tap <b>ALL</b>, then the ring by the sandbags, twice. Quietly.'},
  {k:'suppress',gap:.4,when:()=>(tut.said.has('yardmove')&&atSpot(players.filter(alive),YARD_SPOT,80)&&L1.yard.some(e=>!beaten(e)&&e.vis))||(contact&&enemies.some(e=>e.vis&&!beaten(e))),
   still:()=>enemies.some(e=>e.seen&&!beaten(e)),
   mark:()=>{let best=null,bd=1e9;for(const e of enemies){if(beaten(e)||!e.vis)continue;const d=Math.min(...players.filter(alive).map(p=>hyp(p.x-e.x,p.y-e.y)));if(d<bd){bd=d;best=e;}}return ringOn(best,'HOLD','#ffcf4a');},
   need:(k,x)=>tutPick(k,x)||k==='suppress',done:()=>players.some(p=>alive(p)&&p.supT),
   text:'<b>Suppress.</b> Hold your finger on a guard until the ring fills: your men pin him down. Pinned men barely shoot back.'},
  {k:'nade',when:()=>contact&&!!nadeTarget(),still:()=>contact&&enemies.some(e=>!beaten(e)&&e.seen)&&players.some(p=>alive(p)&&p.grenade>0),modes:['grenade'],
   mark:()=>mode==='grenade'?ringOn(nadeTarget(),'THROW HERE','#ffcf4a'):null,
   glow:()=>{if(mode==='grenade')return null;const p=sel.find(u=>alive(u)&&u.grenade>0),c=p&&cardOf(p.id);return cardUp(c)?c.querySelector('.uc-nade'):sel.some(alive)?null:$('#allBtn');},
   need:(k,x)=>tutPick(k,x)||(k==='gear'&&x.item==='nade')||(k==='tap'&&mode==='grenade'),act:(k,x)=>k==='tap'&&mode==='grenade'&&(!!x.e||x.inMap),
   done:()=>players.some(p=>p.throwGo&&p.throwGo.kind==='nade')||fromUs(nades),
   text:'<b>Grenade.</b> Tap the grenade on a soldier\'s card (it glows), then tap the guards behind the sandbags.'},
  {k:'contact',when:()=>contact&&enemies.some(e=>e.vis&&!beaten(e)),still:()=>contact&&enemies.some(e=>e.vis&&!beaten(e)),
   need:(k,x)=>tutPick(k,x)||(k==='tap'&&!!x.e),act:(k,x)=>k==='tap'&&!!x.e&&sel.some(alive),done:()=>players.some(p=>alive(p)&&(p.focus||p.silent))||volleyPending(),
   text:'<b>You\'ve been seen.</b> Your men fire on their own now. Tap an enemy to focus fire: the % is the chance to hit. Cover cuts theirs.'},
  {k:'down',when:()=>players.some(p=>p.downed&&!p.dead)&&players.some(p=>alive(p)&&!p.downed),still:()=>players.some(p=>p.downed&&!p.dead)&&players.some(p=>alive(p)&&!p.downed),modes:['medkit'],
   need:(k,x)=>tutPick(k,x)||(k==='tap'&&(mode==='medkit'||(!!x.u&&x.u.downed)))||(k==='gear'&&x.item==='spec'&&x.u.spec==='medkit'),
   act:(k,x)=>k==='tap'&&!!x.u&&x.u.downed&&(mode==='medkit'||sel.some(u=>u!==x.u&&alive(u)&&!u.downed&&!u.carry)),
   done:()=>{const d=players.filter(p=>p.downed&&!p.dead);return!d.length||players.some(p=>(p.medGo&&!p.medGo.heal)||p.carryGo||p.carry)||d.some(q=>q.revive>0||players.some(h=>h!==q&&alive(h)&&!h.downed&&h.path.length&&hyp(h.path[h.path.length-1].x-q.x,h.path[h.path.length-1].y-q.y)<30));},
   text:'<b>Man down.</b> Select another soldier and tap him to revive him. You have 60 seconds.'},
  {k:'cp',when:()=>l1.yardClear,need:(k,x)=>tutPick(k,x)||(k==='tap'&&!x.u&&!x.e&&!!(zoneAt(x.tx,x.ty)||zoneAt(x.x,x.y))),
   done:()=>players.some(p=>alive(p)&&!p.downed&&(zoneAt(p.x,p.y)||(p.path.length&&zoneAt(p.path[p.path.length-1].x,p.path[p.path.length-1].y)))),
   text:'<b>Checkpoint.</b> Stand in the green ring to heal, the orange ring to refill grenades and gear. Select your men and tap inside one.'},
  // the scout: alive, just, by the hut (a man sent to him, or one who walks up, hears his last words); then his rifle
  {k:'scout',when:()=>l1.yardClear&&scoutDying()&&!l1.words&&scoutCanTalk()&&tut.said.has('cp')&&simT-tut.tipAt>6,still:()=>scoutDying()&&!l1.words&&players.some(p=>alive(p)&&!p.downed),
   mark:{x:L1_SCOUT.x,y:L1_SCOUT.y,r:18,label:'TAP HIM'},
   need:(k,x)=>tutPick(k,x)||(k==='tap'&&!x.u&&(a=>!!a&&a.id==='scout')(actAt(x.x,x.y))),act:(k,x)=>k==='tap'&&!x.u&&sel.some(alive),done:()=>!!l1.words||!scoutDying()||useGos.some(g=>g.a.id==='scout'),
   text:'<b>The scout.</b> He\'s still alive, barely. Select a soldier and tap him to go to him.'},
  {k:'rifle',when:()=>l1.scoutDead&&!l1.scoutUp&&!talkActive()&&simT-l1.diedT>1.2&&!rifleTaker(),still:()=>!l1.scoutUp&&players.some(p=>alive(p)&&!p.downed),   // (only if the man who heard him out didn't take it by himself: scoutRifleGo)
   mark:{x:L1_RIFLE.x,y:L1_RIFLE.y,r:16,label:'TAKE HIS RIFLE'},
   need:(k,x)=>tutPick(k,x)||(k==='tap'&&!x.u&&(a=>!!a&&a.id==='rifle')(actAt(x.x,x.y))),act:(k,x)=>k==='tap'&&!x.u&&sel.some(alive),done:()=>l1.scoutUp||useGos.some(g=>g.a.id==='rifle'),
   text:'<b>His rifle.</b> His sniper rifle leans against the wall by the door. Select a soldier and tap it to take it (swap back on the soldier\'s card).'},
  // the radio tower (Bryan: say "Radio Tower - RPG", light the RPG up in the team's colour, a ring under the tower)
  {k:'rpg',when:()=>l1.scoutUp&&!l1.relayDown&&blastLeft(),still:()=>!l1.relayDown&&blastLeft(),modes:['rpg','grenade'],
   mark:()=>{const R=L1.relay;return{x:R.x+R.w/2,y:R.y+R.h/2,r:30,label:mode==='rpg'||mode==='grenade'?'TAP HERE':'TARGET',col:'#ff8a6a'};},
   glow:()=>{if(mode==='rpg'||mode==='grenade')return null;const c=cardOf('B1'),b=cardUp(c)&&c.querySelector('.uc-spec');return b&&!b.disabled?b:(c&&!c.hidden?null:$('.tab[data-team="B"]'));},
   need:(k,x)=>tutPick(k,x)||(k==='gear'&&(x.item==='nade'||(x.item==='spec'&&x.u.spec==='rpg')))||(k==='tap'&&(mode==='rpg'||mode==='grenade'))||(k==='tap'&&!x.u&&!mode&&(a=>!!a&&a.id==='c4-relay')(actAt(x.x,x.y))),
   act:(k,x)=>k==='tap'&&((mode==='rpg'||mode==='grenade')&&(!!x.e||x.inMap)||!mode&&sel.some(alive)),
   done:()=>l1.relayDown||players.some(p=>p.rpgAim||(p.throwGo&&p.throwGo.kind!=='smoke'))||fromUs(rockets)||fromUs(nades)||c4s.length>0||useGos.some(g=>g.a.id==='c4-relay'),
   text:'<b>The radio tower.</b> Select a soldier and tap <b>PLANT C4</b> at the tower\'s foot: he sets it and runs clear. (Or Hayes\'s <b>RPG</b> from his card.)'},
];
const tut={on:false,i:0,t0:0,said:new Set(),cam0:{x:0,z:0,zoom:1},tip:null,tipAt:-99,tipEnd:-99,ack:false,loose:false,off:0,nudgeT:-1e9,mk:null,campDone:false,skipped:false,hid:false};
const L1_BEACH={x0:60,x1:440,y0:700,y1:860};   // the boot camp's ground: anyone beyond it, a guard down or alerted, and it's over
// again: "Try Level 1 again" after a failed run: no second boot camp if the first was done or skipped, no tips at all if skipped
function tutStart(again){
  if(!again){tut.campDone=false;tut.skipped=false;}
  const keep=again&&(tut.campDone||tut.skipped);
  Object.assign(tut,{on:!(again&&tut.skipped),i:keep?TUT_STEPS.length:0,t0:simT,said:keep?tut.said:new Set(),cam0:{x:camT.x,z:camT.z,zoom},tip:null,tipAt:-99,tipEnd:-99,ack:false,loose:false,off:0,mk:null,hid:false});
  tutShow();
}
function tutStop(){tut.on=false;tut.tip=null;tut.ack=false;tut.loose=false;tut.i=TUT_STEPS.length;tutShow();}
function tutStep(){return tut.on&&tut.i<TUT_STEPS.length?TUT_STEPS[tut.i]:null;}
function tutNext(){tut.i++;tut.t0=simT;tut.tipEnd=simT;tut.hid=false;const n=tutStep();if(n&&n.pick)tut.mk=n.pick();if(!n)tut.campDone=true;tutShow();}   // the boot camp's next step
// a tip comes up: a notice if it only tells you something, or if what it asks for is already being done; an aiming mode it
// doesn't use is dropped, so the tap it asks for does what it says
function tutBegin(t){
  tut.said.add(t.k);tut.tip=t;tut.tipAt=simT;tut.ack=!!t.ack||!!(t.done&&t.done());tut.loose=false;tut.off=0;tut.hid=false;
  if(!tut.ack&&mode&&!(t.modes||[]).includes(mode))mode=null;
  tutShow();hud();
}
function tutEnd(){tut.tip=null;tut.tipEnd=simT;tut.ack=false;tut.loose=false;tutShow();}
// what's holding everything else back: the boot camp's step or the tip (none once a tip's action was tried and couldn't be done)
function tutLock(){
  if(MAPID!=='l1'||state!=='play'||!tut.on)return null;
  return tutStep()||(tut.tip&&!tut.loose?tut.tip:null);
}
// does this input go through? (kind and x as for need above; a tap passes its screen point). If not, the bubble shakes.
function tutAllows(kind,a,b){
  const L=tutLock();if(!L)return true;
  const x=kind==='tap'?tutHit(a,b):a,need=L===tut.tip&&tut.ack?null:L.need;
  if(need&&need(kind,x)){
    if(L.act&&L.act(kind,x))queueMicrotask(()=>{if(tut.tip===L&&!L.done()&&!(L.progress&&L.progress())){tut.loose=true;tutShow();}});   // it didn't take (the game says why): the lock lifts
    return true;
  }
  tutNudge();
  return false;
}
function tutNudge(){   // the bubble comes back if hidden, shakes, and says "Do this first" for a moment
  const box=$('#tut');if(!box)return;
  tut.hid=false;tut.nudgeT=performance.now();tutShow();
  box.classList.remove('nudge');void box.offsetWidth;box.classList.add('nudge');
  clearTimeout(tut.nudgeTimer);tut.nudgeTimer=setTimeout(()=>{tut.nudgeT=-1e9;box.classList.remove('nudge');tutShow();},2200);
  try{navigator.vibrate&&navigator.vibrate(20);}catch(_){}
}
function tutSlow(){return MAPID==='l1'&&state==='play'&&tut.on&&!!tut.tip&&!tut.loose&&!tutStep();}   // quarter speed while a tip waits (state.js)
// the bubble (Bryan: "a small bubble and when clicked it clears. Because currently, I click it and it moves my troops"): the
// boot camp's step or a tip, low on the left, out of the way. A tap on a notice carries on; on anything else it hides it (the
// tap stops there), and a small "?" in its place brings it back. A new step or tip shows by itself, and so does a blocked input.
function tutShow(){
  const box=$('#tut'),pin=$('#tutPin');if(!box)return;
  const s=MAPID==='l1'&&state==='play'?tutStep():null,tip=MAPID==='l1'&&state==='play'&&tut.on&&!s?tut.tip:null,has=!!(s||tip);
  const note=s?!!s.ack:tut.ack,nudged=tut.nudgeT>0&&!(tip&&tut.loose);
  if(has)box.innerHTML=`<small>${s?`Tutorial ${tut.i+1}/${TUT_STEPS.length}`:'Tip'}</small>${(s||tip).text}<span class="tfoot"><span${nudged?' class="now"':''}>${note?'Tap to continue':nudged?'Do this first':'Tap to hide'}</span><button type="button" class="tskip">${s?'Skip tutorial':'Turn off tips'}</button></span>`;
  box.hidden=!has||tut.hid;if(pin)pin.hidden=!has||!tut.hid;
}
function tutTap(){   // a tap on the bubble (hud.js)
  const s=tutStep();
  if(s?s.ack:tut.tip&&tut.ack){if(s)tutNext();else tutEnd();return;}
  tut.hid=true;tutShow();
}
function placeBanner(){const b=$('#banner');if(b)b.style.top='';}   // (the banner keeps its place at the top: the bubble is low on the left now)
function tutTickL1(dt){
  if(MAPID!=='l1'||!tut.on||state!=='play')return;
  // what to touch pulses (cards are rebuilt as the selection changes, so it's looked up every tick)
  const s=tutStep(),want=s&&s.glow?s.glow():tut.tip&&tut.tip.glow?tut.tip.glow():null;
  for(const el of document.querySelectorAll('.tutGlow'))if(el!==want)el.classList.remove('tutGlow');
  if(want&&!want.classList.contains('tutGlow'))want.classList.add('tutGlow');
  if(s&&(contact||enemies.some(e=>e.dead||e.alerted)||players.some(p=>alive(p)&&!(p.x>L1_BEACH.x0&&p.x<L1_BEACH.x1&&p.y>L1_BEACH.y0&&p.y<L1_BEACH.y1)))){   // gone on ahead: the rest of the boot camp is dropped, the tips take over
    tut.i=TUT_STEPS.length;tut.campDone=true;tut.tipEnd=simT-2;tutShow();return;}
  if(s){if(s.timed?simT-tut.t0>=s.timed:s.done&&s.done())tutNext();return;}
  const t=tut.tip;
  if(t){   // one at a time: a notice waits for its tap; anything else until it's done, or the moment's gone
    if(tut.ack)return;
    if(t.done()){tutEnd();return;}
    if(t.still&&!t.still()){if((tut.off+=dt)>.6)tutEnd();}else tut.off=0;
    return;
  }
  if(talkActive())return;   // (none over the scout's last words)
  for(const t of TUT_TIPS)if(!tut.said.has(t.k)&&simT-tut.tipEnd>=(t.gap??2.5)&&t.when()){tutBegin(t);break;}   // (a breather between them; a step's second half comes straight after its first)
}
