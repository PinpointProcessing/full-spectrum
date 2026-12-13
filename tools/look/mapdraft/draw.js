// Draft N: Depot 9 made bigger, the radio tower and the power station as optional objectives. node draw.js depot.json OUT.jpg
// The west 100 m is the game's own map as it builds it (dump.js); the east strip is the draft.
const {chromium}=require('playwright');const fs=require('fs');
const D=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),OUT=process.argv[3];
// ---------- the east strip, x 1000 to 1550 (world units: 10 cm) ----------
const X1=1550;
const N={O:[],E:[],L:[],labels:[],routes:[]};
const o=(k,x,y,w,h,extra)=>N.O.push({k,x,y,w,h,...extra});
// the canal and the road go on east; the rail spur too
o('water',1000,70,170,64);o('water',1196,70,244,64);o('water',1470,70,80,64);   // the canal, a pipe to crawl through at x 1180 (as the west's), a plank bridge at 1440
o('pipe',1170,62,26,80);o('bridge',1440,60,30,84);
// the perimeter fence on round the new ground, the road out through the east gate
o('fence',1000,892,550,8);o('fence',1542,-760,8,420);o('fence',1542,-210,8,1110);
// the runway road on east, the east gate and its checkpoint (where their backup comes in)
N.road={x0:1000,x1:X1,y0:-340,y1:-210};
o('booth',1470,-206,40,30);o('barrier',1440,-300,8,70,{arm:true});o('sandbag',1478,-372,52,12);
// the container yard on east, between the road and the canal: cover for the quiet way north
for(const[x,y,w,h]of[[1030,-150,130,34],[1210,-150,110,34],[1370,-150,130,34],[1060,-60,110,34],[1250,-60,130,34],[1430,-60,90,34],[1030,20,90,34],[1180,20,120,34],[1350,20,140,34]])o('container',x,y,w,h);
o('crate',1170,-100,16,16);o('crate',1330,-100,16,16);o('barrel',1400,-20,10,10);
// ---------- A: the power station (south-east), from Hollis Station ----------
const PS={x0:1060,x1:1510,y0:300,y1:830};
N.ps=PS;
// its fence (chain-link: see and shoot through, not walk), the main gate west under a machine gun, a cut in the fence north
const F=(x,y,w,h)=>o('fence',x,y,w,h);
F(PS.x0,PS.y0,40,8);F(PS.x0+70,PS.y0,PS.x1-PS.x0-70,8);   // north side: the cut at x 1100-1130
F(PS.x0,PS.y1-8,PS.x1-PS.x0,8);F(PS.x1-8,PS.y0,8,PS.y1-PS.y0);
F(PS.x0,PS.y0,8,215);F(PS.x0,575,8,PS.y1-575);   // west side: the main gate at y 515-575
o('sandbag',1080,490,12,30);o('sandbag',1080,580,12,30);o('sandbag',1092,520,30,12);   // the gate's machine-gun nest
// the transformer yard: three rows of four, full cover that blocks sight
for(let r=0;r<3;r++)for(let c=0;c<4;c++)o('xfmr',1150+c*62,370+r*62,42,34);
// the generator hall (north-east) and the control building (south), two rooms, the panel in the back one
const B=(x0,y0,x1,y1,doors)=>{const t=10;o('wall',x0,y0,x1-x0,t);o('wall',x0,y1-t,x1-x0,t);o('wall',x0,y0,t,y1-y0);o('wall',x1-t,y0,t,y1-y0);N.labels.push(...doors);};
o('wall',1400,370,100,10);o('wall',1400,520,100,10);o('wall',1490,370,10,160);o('wall',1400,370,10,55);o('wall',1400,470,10,60);   // hall: its door west
o('machine',1425,395,55,40);o('machine',1425,460,55,40);
o('wall',1170,650,220,10);o('wall',1170,810,220,10);o('wall',1170,650,10,170);o('wall',1380,650,10,170);   // control building
o('wall',1290,650,10,55);o('wall',1290,745,10,75);   // the wall between its rooms, a doorway in it
N.gap=[{x:1220,y:650,w:40,h:10}];   // its front door, north (drawn as a gap)
o('console',1330,770,40,22);   // THE PANEL
o('ctank',1440,620,46,46);o('ctank',1440,690,46,46);o('ctank',1440,760,46,46);
o('crate',1120,690,18,18);o('crate',1140,710,18,18);o('pallet',1110,760,30,22);
// the power line north to the depot (pylons; drawn only)
N.pylons=[[1300,300],[1300,170],[1120,-20],[1110,-196],[1090,-400],[880,-540],[740,-600]];
N.L.push([1070,310],[1500,310],[1070,820],[1500,820],[1225,640]);   // floodlights (dark once the power's off)
// its men: six
const G=(id,x,y,ang,extra)=>N.E.push({id,x,y,ang,...extra});
G('M1',1098,540,Math.PI,{gun:true,note:'MG on the gate'});
G('Y1',1160,480,0,{route:[[1150,480],[1392,480]]});
G('Y2',1120,600,Math.PI);
G('Y3',1385,450,Math.PI);
G('K1',1230,700,-Math.PI/2);
G('K2',1330,735,0);
// ---------- B: the radio tower (north-east), from Kilo Relay ----------
const RT={x0:1150,x1:1510,y0:-700,y1:-420};N.rt=RT;
o('cwall',RT.x0,RT.y0,RT.x1-RT.x0,10);o('cwall',RT.x0,RT.y0,10,RT.y1-RT.y0);o('cwall',RT.x1-10,RT.y0,10,RT.y1-RT.y0);
o('cwall',RT.x0,RT.y1-10,140,10);o('cwall',RT.x0+210,RT.y1-10,RT.x1-RT.x0-210,10);   // a low compound wall, its gate south on the road
N.mast={x:1400,y:-590};o('mastfoot',1384,-606,32,32);
o('sandbag',1350,-640,12,40);o('sandbag',1440,-560,40,12);
o('hut',1190,-680,90,70);   // the relay hut: the radio
o('crate',1300,-500,18,18);o('crate',1318,-500,18,18);o('generator',1460,-680,34,26);
N.L.push([1400,-600]);   // the searchlight on the mast
G('T1',1325,-440,Math.PI/2,{note:'gate'});
G('T2',1360,-520,0,{route:[[1320,-520],[1470,-520],[1470,-650],[1320,-650]]});
G('T3',1290,-620,0);
G('T4',1235,-645,Math.PI/2,{radio:true,note:'radio'});
G('C1',1460,-250,Math.PI),G('C2',1460,-300,Math.PI);   // the east gate's checkpoint
N.searchlight={x:1400,y:-590,a0:Math.PI*.4,a1:Math.PI*.78,r:270};
// the train's way out east, along the spur past the tower
N.rail={y:-735,x0:420,x1:X1};

// ---------- the page ----------
const html=`<!doctype html><meta charset=utf-8><style>body{margin:0;background:#0b0e12;font-family:Inter,system-ui,sans-serif}canvas{display:block}</style><canvas id=c></canvas>
<script>
const D=${JSON.stringify(D)},N=${JSON.stringify(N)},X1=${X1};
const S=.9,PAD=46,TOPPX=150,W=Math.round(X1*S+PAD*2),MAPH=Math.round((D.H-D.TOP)*S),HH=TOPPX+MAPH+560;
const c=document.getElementById('c');c.width=W*2;c.height=HH*2;c.style.width=W+'px';c.style.height=HH+'px';const g=c.getContext('2d');g.scale(2,2);
const X=x=>PAD+x*S,Y=y=>TOPPX+(y-D.TOP)*S;
const R=(x,y,w,h)=>[X(x),Y(y),w*S,h*S];
g.fillStyle='#0b0e12';g.fillRect(0,0,W,HH);
// title
g.fillStyle='#e8edf2';g.font='800 30px Inter,system-ui';g.fillText('Draft N · Depot 9, bigger: the radio tower and the power station',PAD,52);
g.fillStyle='#9aa6b2';g.font='500 16px Inter,system-ui';g.fillText('Night · one mission · the main job and the train as now · two optional targets east, any order or none · no tutorial, no scout',PAD,82);
g.fillText('West of the dotted line: the map as the game builds it today. East of it: new (about 55 m more, 155 m across in all).',PAD,106);
// ground
g.fillStyle='#1c2126';g.fillRect(X(0),Y(D.TOP),X1*S,MAPH);
g.fillStyle='#202830';g.fillRect(X(1000),Y(D.TOP),(X1-1000)*S,MAPH);
// the old east edge
g.strokeStyle='rgba(160,175,190,.45)';g.setLineDash([3,6]);g.lineWidth=1.4;g.beginPath();g.moveTo(X(1000),Y(D.TOP));g.lineTo(X(1000),Y(D.H));g.stroke();g.setLineDash([]);
// roads
const road=(r,dash)=>{g.fillStyle='#14181c';g.fillRect(...R(r.x0,r.y0,r.x1-r.x0,r.y1-r.y0));g.strokeStyle='#cfd6dd';g.lineWidth=1.2;g.beginPath();g.moveTo(X(r.x0),Y(r.y0));g.lineTo(X(r.x1),Y(r.y0));g.moveTo(X(r.x0),Y(r.y1));g.lineTo(X(r.x1),Y(r.y1));g.stroke();
  g.setLineDash([14,12]);g.beginPath();g.moveTo(X(r.x0),Y((r.y0+r.y1)/2));g.lineTo(X(r.x1),Y((r.y0+r.y1)/2));g.stroke();g.setLineDash([]);};
road(D.ROAD);road(N.road);
// the rail spur
g.strokeStyle='#6d6455';g.lineWidth=3;g.beginPath();g.moveTo(X(N.rail.x0),Y(N.rail.y-6));g.lineTo(X(N.rail.x1),Y(N.rail.y-6));g.moveTo(X(N.rail.x0),Y(N.rail.y+6));g.lineTo(X(N.rail.x1),Y(N.rail.y+6));g.stroke();
// the production building and the areas
const zone=(x0,y0,x1,y1,col,fill)=>{g.fillStyle=fill;g.fillRect(...R(x0,y0,x1-x0,y1-y0));g.strokeStyle=col;g.lineWidth=1.6;g.strokeRect(...R(x0,y0,x1-x0,y1-y0));};
zone(D.DEP.x0,D.DEP.y0,D.DEP.x1,D.DEP.y1,'#8b99a8','rgba(70,84,98,.35)');
zone(N.ps.x0,N.ps.y0,N.ps.x1,N.ps.y1,'rgba(90,220,255,.0)','rgba(50,120,150,.10)');
zone(N.rt.x0,N.rt.y0,N.rt.x1,N.rt.y1,'rgba(255,170,60,0)','rgba(160,110,40,.10)');
// the searchlight's sweep
{const s=N.searchlight;g.fillStyle='rgba(255,236,170,.06)';g.beginPath();g.moveTo(X(s.x),Y(s.y));g.arc(X(s.x),Y(s.y),s.r*S,s.a0,s.a1);g.closePath();g.fill();}
// objects
const COL={container:['#3d4a57','#66788a'],wall:['#8a9096','#b5bcc2'],pbwall:['#8a9096','#b5bcc2'],cwall:['#9a9488','#c8c0b2'],sandbag:['#8a7650','#b39c6c'],crate:['#6e5034','#9a7350'],pallet:['#6e5034','#9a7350'],barrel:['#5c4130','#8a6448'],
  rack:['#4d5864','#7d8a96'],mrack:['#4d5864','#7d8a96'],machine:['#56606a','#8b96a1'],conveyor:['#3c444c','#6c7781'],liftshaft:['#5d5d5d','#9a9a9a'],water:['#13304a','#1f4a6e'],rail:['#888','#aaa'],window:['#4f7c99','#86b6d6'],
  fence:['#666e76','#8c959e'],truck:['#5e6040','#878a5c'],car:['#4c4c4c','#777'],wtower:['#7a6a4c','#a8936a'],tcar:['#3a2c20','#e08a3a'],barrier:['#8f969c','#c5ccd2'],xfmr:['#4b5560','#9fb7c9'],console:['#2f6d7d','#6fe4ff'],
  ctank:['#59636c','#97a3ad'],bridge:['#6e5034','#b08a5c'],booth:['#56606a','#9aa4ae'],hut:['#5a5145','#a3937c'],mastfoot:['#7a3a30','#ff8a5a'],generator:['#4f5a3f','#8fa070'],pipe:['#2b3a46','#6f8796']};
const draw=(L)=>{for(const q of L){const cc=COL[q.k]||['#555','#888'];
  if(q.k==='ctank'){g.fillStyle=cc[0];g.beginPath();g.arc(X(q.x+q.w/2),Y(q.y+q.h/2),q.w*S/2,0,7);g.fill();g.strokeStyle=cc[1];g.stroke();continue;}
  g.fillStyle=cc[0];g.fillRect(...R(q.x,q.y,q.w,q.h));g.strokeStyle=cc[1];g.lineWidth=q.k==='fence'?1:1.2;g.strokeRect(...R(q.x,q.y,q.w,q.h));}};
draw(D.O.filter(o=>!(o.k==='fence'&&o.x>=990)));draw(N.O);
for(const q of N.gap){g.fillStyle='#202830';g.fillRect(...R(q.x,q.y,q.w,q.h));}
// pylons and the power line
g.strokeStyle='rgba(120,200,255,.35)';g.lineWidth=1;g.setLineDash([2,5]);g.beginPath();N.pylons.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.stroke();g.setLineDash([]);
for(const p of N.pylons){g.fillStyle='#9fb7c9';g.beginPath();g.moveTo(X(p[0]),Y(p[1])-6);g.lineTo(X(p[0])+5,Y(p[1])+5);g.lineTo(X(p[0])-5,Y(p[1])+5);g.closePath();g.fill();}
// the mast
{const m=N.mast;g.strokeStyle='#ff8a5a';g.lineWidth=2;g.beginPath();for(let k=0;k<3;k++){const a=k*2.09-1.57;g.moveTo(X(m.x),Y(m.y));g.lineTo(X(m.x)+Math.cos(a)*26,Y(m.y)+Math.sin(a)*26);}g.stroke();g.fillStyle='#ff5a3a';g.beginPath();g.arc(X(m.x),Y(m.y),4,0,7);g.fill();}
// lamps: the game's (all dark in today's Depot 9) and the new ones
for(const l of D.L.concat(N.L.map(p=>({x:p[0],y:p[1]})))){const x=l.x,y=l.y;if(y<D.TOP||y>D.H)continue;g.fillStyle='rgba(255,214,130,.16)';g.beginPath();g.arc(X(x),Y(y),26,0,7);g.fill();g.fillStyle='#ffd27a';g.beginPath();g.arc(X(x),Y(y),2.6,0,7);g.fill();}
// guards: the game's and the new ones
const guard=(e,isNew)=>{const x=X(e.x),y=Y(e.y);
  if(e.route){g.strokeStyle='rgba(255,90,72,.65)';g.setLineDash([5,4]);g.lineWidth=1.3;g.beginPath();e.route.forEach((p,i)=>{const px=X(p.x??p[0]),py=Y(p.y??p[1]);i?g.lineTo(px,py):g.moveTo(px,py);});if(isNew&&e.route.length>2)g.closePath();g.stroke();g.setLineDash([]);}
  if(e.ang!=null&&!e.veh){g.fillStyle='rgba(255,150,96,.16)';g.beginPath();g.moveTo(x,y);g.arc(x,y,40,e.ang-.75,e.ang+.75);g.closePath();g.fill();}
  g.fillStyle=e.veh?'#ff9a4a':'#ff5a48';g.beginPath();g.arc(x,y,e.veh?6:4.6,0,7);g.fill();g.strokeStyle='#2a0d0a';g.lineWidth=1;g.stroke();
  if(e.gun){g.strokeStyle='#ffcf4a';g.lineWidth=1.4;g.beginPath();g.arc(x,y,8,0,7);g.stroke();}};
for(const e of D.E)guard(e,false);for(const e of N.E)guard(e,true);
// the squad ashore
for(const p of D.S){g.fillStyle='#ffffff';g.beginPath();g.arc(X(p.x),Y(p.y),4,0,7);g.fill();}
// labels
const lab=(t,x,y,col,size=12,w=700,bg=true)=>{g.font=w+' '+size+'px Inter,system-ui';const tw=g.measureText(t).width;if(bg){g.fillStyle='rgba(8,11,14,.78)';g.fillRect(X(x)-4,Y(y)-size,tw+8,size+6);}g.fillStyle=col;g.fillText(t,X(x),Y(y));return tw;};
const badge=(n,x,y,col)=>{g.fillStyle=col;g.beginPath();g.arc(X(x),Y(y),11,0,7);g.fill();g.fillStyle='#0b0e12';g.font='800 13px Inter,system-ui';const tw=g.measureText(n).width;g.fillText(n,X(x)-tw/2,Y(y)+4.5);};
lab('WEAPONS LAB & PRODUCTION',D.DEP.x0+12,D.DEP.y0+28,'#dfe6ee',13);
lab('WAREHOUSE',215,300,'#dfe6ee',12);lab('CANAL',12,100,'#8fb6d6',11,600);lab('RUNWAY ROAD',150,-292,'#cfd6dd',11,600);lab('DOCK · THE LANDING',8,840,'#8fb6d6',11,600);
lab('CONTAINER YARD',300,-185,'#b9c3cc',11,600);lab('TRAIN · THE WAY OUT EAST',540,-755,'#ffb878',11,700);
lab('POWER STATION',1160,N.ps.y0-14,'#8fe8ff',14,800);lab('main gate · MG',1010,500,'#ffb3a8',11,600);lab('cut in the fence',1072,330,'#c8f2ff',11,600);
lab('transformer yard',1150,362,'#b9c3cc',11,600);lab('generator hall',1405,362,'#b9c3cc',11,600);lab('control building',1185,642,'#b9c3cc',11,600);lab('THE PANEL',1300,800,'#6fe4ff',11,800);
lab('RADIO TOWER',N.rt.x0+10,N.rt.y0-14,'#ffb878',14,800);lab('relay hut · radio',1180,-690,'#b9c3cc',11,600);lab('mast · searchlight',1410,-620,'#ffcf9a',11,600);lab('gate',1310,-398,'#b9c3cc',11,600);
lab('EAST GATE · checkpoint',1330,-192,'#ffb3a8',11,600);lab('pipe (crawl)',1110,160,'#c8f2ff',11,600);lab('plank bridge',1420,165,'#c8f2ff',11,600);lab('power line',1128,-60,'#8fc8e8',10,600,false);
badge('1',D.C4[0].x,D.C4[0].y-30,'#ffcf4a');badge('1',D.C4[1].x,D.C4[1].y-30,'#ffcf4a');lab('C4 · MOTORS',D.C4[0].x-40,D.C4[0].y-46,'#ffcf4a',11,800);lab('C4 · WARHEADS',D.C4[1].x-40,D.C4[1].y-46,'#ffcf4a',11,800);
badge('2',650,-640,'#ffcf4a');lab('THE LAB (optional)',590,-660,'#ffcf4a',11,800);
badge('3',700,-712,'#7dff9a');
badge('A',1350,700,'#5fe0ff');badge('B',N.mast.x-30,N.mast.y+30,'#ffa45a');
// routes: quiet (the west, as today) and the power-first way (east)
const route=(pts,col,dash)=>{g.strokeStyle=col;g.lineWidth=2.4;g.setLineDash(dash);g.beginPath();pts.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.stroke();g.setLineDash([]);};
route([[100,760],[90,600],[95,300],[95,140],[95,60],[150,-60],[160,-200],[60,-330],[60,-470]],'rgba(90,180,255,.9)',[8,6]);
route([[120,780],[400,800],[700,700],[960,560],[1060,545]],'rgba(95,224,255,.85)',[3,5]);
route([[1115,300],[1183,140],[1183,40],[1250,-110],[1300,-300],[1310,-430]],'rgba(255,164,90,.85)',[3,5]);
// the fights that come to you: the repair team after the power's cut, the backup after the line blows (none with the tower down)
const arrow=(pts,col)=>{route(pts,col,[2,4]);const a=pts[pts.length-2],b=pts[pts.length-1],an=Math.atan2(Y(b[1])-Y(a[1]),X(b[0])-X(a[0]));g.fillStyle=col;g.beginPath();g.moveTo(X(b[0]),Y(b[1]));g.lineTo(X(b[0])-11*Math.cos(an-.45),Y(b[1])-11*Math.sin(an-.45));g.lineTo(X(b[0])-11*Math.cos(an+.45),Y(b[1])-11*Math.sin(an+.45));g.closePath();g.fill();};
arrow([[700,-470],[700,-300],[930,-180],[960,250],[1040,520]],'rgba(255,122,106,.9)');lab('repair team (after A)',880,-120,'#ff9a8c',11,700);
arrow([[1550,-262],[1200,-262],[800,-262],[740,-420]],'rgba(255,122,106,.9)');lab('their backup (none after B)',1180,-238,'#ff9a8c',11,700);
// scale and north
g.strokeStyle='#cfd6dd';g.lineWidth=2;g.beginPath();g.moveTo(X(X1-160),Y(D.H-30));g.lineTo(X(X1-60),Y(D.H-30));g.stroke();lab('10 m',X1-130,D.H-38,'#cfd6dd',11,600,false);lab('N ↑',X1-200,D.H-24,'#cfd6dd',12,800,false);
// ---------- the legend and the notes ----------
let y=TOPPX+MAPH+40;const L=(t,x,yy,col='#d7dee5',size=15,w=500)=>{g.fillStyle=col;g.font=w+' '+size+'px Inter,system-ui';g.fillText(t,x,yy);};
const key=[['#ff5a48','guard (cone: the way he faces; dashed: his walk)'],['#ffcf4a','1 · the main job (C4 on the line), 2 · the lab, 3 · the train'],['#5fe0ff','A · optional: shut the power down'],['#ffa45a','B · optional: blow the radio tower'],['#ffffff','the squad, just ashore'],['#ff7a6a','their men who come later: the repair team, the backup'],['#ffd27a','lamp: lit until the power is shut down'],['#9fb7c9','pylon: the power line to the depot'],['rgba(90,180,255,.9)','the quiet way in (as today); dotted: the way east to A and B']];
key.forEach(([col,t],i)=>{const x=PAD+(i%2)*(W/2-PAD),yy=y+Math.floor(i/2)*26;g.fillStyle=col;g.beginPath();g.arc(x+7,yy-5,6,0,7);g.fill();L(t,x+22,yy);});
y+=Math.ceil(key.length/2)*26+14;
const notes=[
 ['A · The power station (south-east).','Six men inside a chain-link fence: a machine gun on the main gate, a walker in the transformer yard, two in the control','building. In by the gate (loud) or the cut in the north fence (quiet). THE PANEL (3 s): every lamp on the map goes out,','the searchlight on the mast too; their men go on torches and see shorter. They send three men from the depot to fix it.'],
 ['B · The radio tower (north-east).','Four men in a walled compound, the radio in the hut, a searchlight on the mast. C4 at its foot, remote: blow it when','you choose. Down: their radio calls bring nobody, and when the line blows no backup comes. The blast is loud.'],
 ['The order is yours.','Power first: the depot is dark when you go in. The tower down before the line blows: no backup. Neither: a lit','depot, radio calls that bring more men, and their backup in through the east gate while you run for the train.'],
 ['Splinter Cell, more gun fights.','The dark is the way in, and their torches give them away. Each new place is a real fight if you go in loud.'],
 ['Not in it any more.','Kilo Relay and Hollis Station as their own missions, the tutorial, the dying scout. Their code stays, unused.']];
for(const n of notes){L(n[0],PAD,y,'#ffffff',16,800);y+=24;for(const t of n.slice(1)){L(t,PAD,y,'#c3ccd5',15,500);y+=21;}y+=10;}
<\/script>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1500,height:900},deviceScaleFactor:1});
await p.setContent(html);await p.waitForTimeout(300);const s=await p.evaluate(()=>({w:document.getElementById('c').offsetWidth,h:document.getElementById('c').offsetHeight}));
await p.setViewportSize({width:s.w,height:s.h});await p.screenshot({path:OUT,type:'jpeg',quality:88,fullPage:true});await b.close();console.log('ok',s);})();
