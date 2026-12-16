/* ops.js: Operation Nightfall's operations map (Bryan, after v125: "The player opens up to a map with three locations. Power Supply,
   Communications, and Weapons Warehouse. The player will have to select the first two. Before going to the Warehouse... Knocking out the
   power shuts everything down. Communications stops backup"; drafts docs/ops-map-draft-L.jpg, docs/rework-draft.md).
   The screen the game opens on and comes back to after each report: a night chart with three sites, the radio link and the power line from
   the first two into the depot, BACKUP and LIGHTS chips under it, a briefing from WARDEN and START. Comms first, then power, then the
   depot; a site done can be played again. The ledger (warehouseYard.ops.v1) is what the depot reads: ops.comms, ops.power; ops.wh once the
   tutorial is done (classes open, classes.js), ops.intel (the lab's drive taken) and ops.bitten (the man bitten on the train). */
/* Since v140 Operation Nightfall is one mission (Bryan, after Version 177: "I don't like the first two levels. Is there a way we could
   add these objective as additional optional objective in the warehouse map and make the warehouse map bigger?"): the start card's
   button goes to the loadout and Depot 9's landing (opsGo), the radio tower and the power station are optional targets on that map
   (sites.js), and Depot 9's report comes back to the start card. The operations map below is out of play with Kilo Relay and Hollis
   Station (only Hollis Station's report still opens it); the ledger stays: ops.wh opens the classes, ops.intel, ops.bitten. */
const OPS_KEY='warehouseYard.ops.v1';
const OPS0={comms:false,power:false,wh:false,intel:false,bitten:null};
let ops=(()=>{try{return Object.assign({},OPS0,JSON.parse(localStorage.getItem(OPS_KEY)||'{}'));}catch(e){return Object.assign({},OPS0);}})();
function opsSave(){try{localStorage.setItem(OPS_KEY,JSON.stringify(ops));}catch(e){}}
function opsDone(k){ops[k]=true;opsSave();}
function opsReset(){ops=Object.assign({},OPS0);opsSave();}
const OPS_SITES=[
  {k:'comms',name:'Communications',code:'Kilo Relay',x:.22,y:.8,icon:'tower',lines:['Kilo Relay, on the point','Cut it: no backup'],go:'START · COMMUNICATIONS'},
  {k:'power',name:'Power Supply',code:'Hollis Station',x:.74,y:.5,icon:'power',lines:['Hollis Station, the cove','Cut it: lights out'],go:'START · POWER SUPPLY'},
  {k:'wh',name:'Weapons Warehouse',code:'Depot 9',x:.42,y:.2,icon:'missile',lines:['Depot 9, up the canal','Blow the line, take the train'],go:'START · WEAPONS WAREHOUSE'}];
function opsState(k){
  if(k==='comms')return ops.comms?'done':'next';
  if(k==='power')return ops.power?'done':ops.comms?'next':'locked';
  return ops.wh?'done':ops.comms&&ops.power?'next':'locked';
}
const OPS_STATUS={comms:{next:'START HERE'},power:{next:'NEXT',locked:'AFTER COMMS'},wh:{next:'READY',locked:'COMMS AND POWER FIRST'}};
function opsBrief(){
  if(!ops.comms)return['Three targets on this coast. One job: that depot never ships another missile.','The relay on the point is their voice. Cut it and nobody calls for help.'];
  if(!ops.power)return["Good work. Depot 9 can't call anyone now.",'The power station runs everything. Cut it and they fight blind.'];
  if(!ops.wh)return["They're blind and they're alone, but they know something's coming. Every man's on alert.",'The production line comes first. The lab below is yours to take if you want it. Then the train out.'];
  return['Depot 9 is gone. Whatever was in that last car came with you.','Every site can be played again, and classes are open on the loadout screen.'];
}
function opsGo(){showEquip(startLevel3,'Operation Nightfall · Depot 9');}   // (the start card's button, since v140)
function opsBtnText(){const b=$('#opsBtn');if(b)b.textContent=ops.wh?'Play it again':'Start the mission';}
function opsHome(){   // back to the start card (from Depot 9's report)
  state='intro';paused=false;sel=[];cardGroup=[];preview=null;mode=null;for(const id of['aar','end','equip'])$('#'+id).hidden=true;document.body.classList.remove('equipping');
  $('#intro').hidden=false;opsBtnText();if(typeof refreshSaveButtons==='function')refreshSaveButtons();if(typeof hud==='function')hud();
}
let opsSel=null;
function opsNext(){return OPS_SITES.find(s=>opsState(s.k)==='next')||OPS_SITES[2];}
function showOps(){
  state='ops';paused=false;sel=[];cardGroup=[];preview=null;mode=null;
  for(const id of['intro','aar','end','equip'])$('#'+id).hidden=true;document.body.classList.remove('equipping');
  let el=$('#ops');
  if(!el){el=document.createElement('div');el.id='ops';el.innerHTML='<canvas></canvas><div class="ops-head"><small>OPERATION NIGHTFALL</small><b></b><span></span></div><div class="ops-pins"></div><div class="ops-panel"><b>WARDEN · MAJOR CALDER (RADIO)</b><div class="ops-brief"></div><button class="go" type="button"></button><button class="ops-back" type="button">Back</button></div>';
    document.body.appendChild(el);
    el.querySelector('.go').addEventListener('click',()=>opsStart(opsSel));
    el.querySelector('.ops-back').addEventListener('click',()=>{el.hidden=true;state='intro';$('#intro').hidden=false;});
    addEventListener('resize',()=>{if(!el.hidden)opsDraw();});}
  opsSel=opsNext().k;el.hidden=false;opsDraw();
}
function opsStart(k){
  if(opsState(k)==='locked')return;
  $('#ops').hidden=true;
  if(k==='comms')startLevel1();
  else if(k==='power')showEquip(startLevel2,'Next: Power Supply · Hollis Station');
  else showEquip(startLevel3,'Next: Weapons Warehouse · Depot 9');
}
function opsDraw(){
  const el=$('#ops'),cv=el.querySelector('canvas'),W=el.clientWidth,H=el.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
  cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  const head=86,panel=Math.min(270,H*.34),top=head,ch=H-head-panel,wide=W>760;
  const MW=wide?W*.6:W,MH=wide?H-head:ch,MX=0,MY=top;el.classList.toggle('wide',wide);
  // the sea and the land, drawn as a night chart
  g.fillStyle='#09121a';g.fillRect(0,0,W,H);g.strokeStyle='#10202b';g.lineWidth=1;
  for(let x=0;x<W;x+=26){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();}for(let y=0;y<H;y+=26){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
  const P=(s)=>[MX+s.x*MW,MY+s.y*MH];
  g.beginPath();for(let i=0;i<=60;i++){const a=i/60*Math.PI*2,r=1+.13*Math.sin(3*a+1)+.07*Math.sin(7*a)+.04*Math.sin(13*a+2),x=MX+MW*.5+Math.cos(a)*MW*.47*r,y=MY+MH*.44+Math.sin(a)*MH*.42*r;i?g.lineTo(x,y):g.moveTo(x,y);}
  g.closePath();g.fillStyle='#1f261f';g.fill();g.strokeStyle='rgba(90,150,170,.55)';g.lineWidth=2;g.stroke();
  const R=rng(7);g.save();g.clip();for(let i=0;i<500;i++){const x=MX+R()*MW,y=MY+R()*MH,r=2+R()*8;g.fillStyle=['#253022','#1b231b','#2a3326'][i%3];g.beginPath();g.arc(x,y,r,0,7);g.fill();}
  g.strokeStyle='#363b33';g.lineWidth=1.5;for(let k=0;k<10;k++){let x=MX+R()*MW,y=MY+R()*MH,a=R()*7;g.beginPath();g.moveTo(x,y);for(let j=0;j<6;j++){a+=R()-.5;x+=Math.cos(a)*34;y+=Math.sin(a)*34;g.lineTo(x,y);}g.stroke();}g.restore();
  // the links into the depot: the radio arc and the power line, cut once their site is down
  const [dx,dy]=P(OPS_SITES[2]);
  [[0,'radio'],[1,'power']].forEach(([i,kind])=>{const s=OPS_SITES[i],[ax,ay]=P(s),cut=ops[s.k],mx=(ax+dx)/2+(kind==='radio'?-40:40),my=(ay+dy)/2-20;
    g.save();g.lineWidth=kind==='radio'?2:3;g.strokeStyle=cut?'rgba(90,96,104,.8)':kind==='radio'?'rgba(90,220,255,.9)':'rgba(255,214,90,.9)';if(kind==='radio')g.setLineDash([7,7]);
    g.beginPath();g.moveTo(ax+(mx-ax)*.15,ay+(my-ay)*.15);g.quadraticCurveTo(mx,my,dx+(mx-dx)*.15,dy+(my-dy)*.15);g.stroke();g.restore();
    if(cut){g.font='600 11px system-ui,sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#0a0d11';g.strokeText(kind==='radio'?'LINK CUT':'GRID DOWN',mx*.6+(ax+dx)*.2,my*.6+(ay+dy)*.2);g.fillStyle='#ff6e64';g.fillText(kind==='radio'?'LINK CUT':'GRID DOWN',mx*.6+(ax+dx)*.2,my*.6+(ay+dy)*.2);}});
  // the chips under the depot
  g.font='700 10.5px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';let cx=dx-74;
  for(const[t,off]of[[ops.comms?'BACKUP OFF':'BACKUP ON',ops.comms],[ops.power?'LIGHTS OFF':'LIGHTS ON',ops.power]]){const w=g.measureText(t).width+16,c=off?'#6edc8c':'#ff6e64';
    g.fillStyle='rgba(10,13,17,.9)';g.strokeStyle=c;g.lineWidth=1.5;g.beginPath();g.roundRect?g.roundRect(cx,dy+42,w,20,10):g.rect(cx,dy+42,w,20);g.fill();g.stroke();g.fillStyle=c;g.fillText(t,cx+w/2,dy+52);cx+=w+8;}
  // the pins
  const pins=el.querySelector('.ops-pins');pins.innerHTML='';
  OPS_SITES.forEach((s,i)=>{const[x,y]=P(s),st=opsState(s.k),c=st==='done'?'#6edc8c':st==='next'?'#ffc440':'#828892';
    if(s.k===opsSel){g.strokeStyle='rgba(255,196,64,.35)';g.lineWidth=2;g.beginPath();g.arc(x,y,40,0,7);g.stroke();}
    g.fillStyle='rgba(10,13,17,.9)';g.strokeStyle=c;g.lineWidth=3;g.beginPath();g.arc(x,y,30,0,7);g.fill();g.stroke();
    g.fillStyle=st==='locked'?'#6e727a':c;g.strokeStyle=g.fillStyle;opsIcon(g,s.icon,x,y);
    if(st==='done'){g.strokeStyle='#e63c32';g.lineWidth=4;g.beginPath();g.moveTo(x-18,y-18);g.lineTo(x+18,y+18);g.moveTo(x-18,y+18);g.lineTo(x+18,y-18);g.stroke();}
    g.fillStyle=c;g.beginPath();g.arc(x-30,y-30,10,0,7);g.fill();g.fillStyle='#111';g.font='800 12px system-ui,sans-serif';g.fillText(String(i+1),x-30,y-29);
    const left=x>MX+MW*.55,lx=left?x-42:x+42;g.textAlign=left?'right':'left';
    g.fillStyle='#eef0f2';g.font='800 13px system-ui,sans-serif';g.fillText(s.name.toUpperCase(),lx,y-20);
    g.fillStyle=c;g.font='700 11px system-ui,sans-serif';g.fillText(st==='done'?'DOWN':OPS_STATUS[s.k][st],lx,y-4);
    g.fillStyle='#b0b6c0';g.font='500 11px system-ui,sans-serif';s.lines.forEach((l,j)=>g.fillText(l,lx,y+12+j*14));g.textAlign='center';
    const b=document.createElement('button');b.type='button';b.className='ops-pin';b.style.left=(x-36)+'px';b.style.top=(y-36)+'px';b.setAttribute('aria-label',s.name+' · '+(st==='done'?'down':OPS_STATUS[s.k][st]));
    b.addEventListener('click',()=>{if(st==='locked'){banner(s.name+': '+OPS_STATUS[s.k].locked.toLowerCase()+'.',1600);return;}opsSel=s.k;opsDraw();});pins.appendChild(b);});
  const hd=el.querySelector('.ops-head');hd.querySelector('b').textContent=!ops.comms?'23:40 · Shut it down':!ops.power?'01:05 · Kilo is down':!ops.wh?'02:30 · Lights out':'04:10 · Depot 9 is gone';
  hd.querySelector('span').textContent=!ops.comms?'Three targets on this coast. Comms first, then power.':!ops.power?'Their radio is dead. Next: the power.':!ops.wh?'No backup, no lights. Go in.':'Operation Nightfall is done.';
  el.querySelector('.ops-brief').innerHTML=opsBrief().map(t=>`<p>${t}</p>`).join('');
  const s=OPS_SITES.find(q=>q.k===opsSel);el.querySelector('.go').textContent=(opsState(s.k)==='done'?'PLAY AGAIN · ':'START · ')+s.name.toUpperCase();
}
function opsIcon(g,k,x,y){
  g.lineWidth=2;
  if(k==='tower'){g.beginPath();g.moveTo(x,y-18);g.lineTo(x-8,y+10);g.moveTo(x,y-18);g.lineTo(x+8,y+10);g.moveTo(x-4,y-4);g.lineTo(x+4,y-4);g.moveTo(x-6,y+3);g.lineTo(x+6,y+3);g.stroke();
    g.beginPath();g.arc(x,y-18,7,3.5,5.9);g.stroke();}
  else if(k==='power'){g.beginPath();g.moveTo(x+2,y-17);g.lineTo(x-8,y+2);g.lineTo(x-1,y+2);g.lineTo(x-4,y+16);g.lineTo(x+8,y-3);g.lineTo(x+1,y-3);g.closePath();g.fill();}
  else{g.beginPath();g.moveTo(x,y-19);g.lineTo(x+4,y-10);g.lineTo(x+4,y+8);g.lineTo(x+9,y+15);g.lineTo(x-9,y+15);g.lineTo(x-4,y+8);g.lineTo(x-4,y-10);g.closePath();g.fill();}
}
