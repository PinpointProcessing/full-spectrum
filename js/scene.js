"use strict";
/* 3D scene: renderer, camera, world meshes, lights, soldier models, per-frame render.
   Everything that needs THREE is created in initGL() so main.js can bail out cleanly without WebGL. */
const T=window.THREE;
// The night's look (since v127; Bryan, after v126: "improve the overall look to make it look like a decent Indy game"). It was a
// near-black night the lamps and torches carved (v64's feel plan): on a phone most of the screen was black and the level's shape
// didn't read. Now a moonlit night: a blue sky light strong enough to show the ground, walls and props, a cool moon that throws
// shadows, a blue haze for depth; the lamps' warm pools and the torches sit on top of it. `dark`: the sky light once the power's
// cut (Hollis Station after its panel, Depot 9 with the grid down): dimmer and colder, still readable.
const NIGHT={sky:0x93a0bd,gnd:0x222b3d,hemi:.56,dark:.4,moon:0xcdd6ea,moonK:.85,fog:0x0c1622,fogK:.00028,mx:400,my:600,mz:-280,soft:2.4};   // (mx..mz: where the moon stands from what it lights. Since v129 in the north-east: from the north-west its glint off every half-smooth surface came straight back at the camera, a pale sheen over the ground and every roof; soft: the blur on its shadows' edges. Since v132 the sky light and the moon are greyer, 0x7f9fe0 and 0xb4c8ff before: slate, not blue)
const FOG=NIGHT.fog;
let renderer,scene,camera,_v,_o,_d,gtex,rtex,SG;
function initGL(){
  if(!T)return false;
  // with WebGL2 the post-processing draws the scene with its own 4x anti-aliasing (post.js), so the page's canvas needn't pay for it too
  let gl2=false;try{const t=document.createElement('canvas').getContext('webgl2');gl2=!!t;if(t){const x=t.getExtension('WEBGL_lose_context');if(x)x.loseContext();}}catch(e){}
  try{renderer=new T.WebGLRenderer({canvas:cv,antialias:!gl2,powerPreference:'high-performance'});}
  catch(e){return false;}
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;   // plain PCF: soft shadows cost too much on a phone
  scene=new T.Scene();
  scene.background=new T.Color(FOG);scene.fog=new T.FogExp2(FOG,NIGHT.fogK);
  camera=new T.PerspectiveCamera(34,1,10,6000);
  _v=new T.Vector3();_o=new T.Vector3();_d=new T.Vector3();
  gtex=new T.CanvasTexture(gcan);rtex=new T.CanvasTexture(rcan);
  gtex.encoding=T.sRGBEncoding;
  SG={legs:new T.CylinderGeometry(2.5,2.3,6,8),body:new T.CylinderGeometry(3.3,2.9,8,8),head:new T.SphereGeometry(2.3,10,8),
    helm:new T.SphereGeometry(2.8,10,6,0,Math.PI*2,0,Math.PI/2),rifle:new T.BoxGeometry(11,1.3,1.4),pack:new T.BoxGeometry(3,5.5,5),
    band:new T.CylinderGeometry(3.45,3.45,1.8,8),ring:new T.RingGeometry(5.8,7.4,36)};
  {const L=120,g=new T.ConeGeometry(L*Math.tan(.3),L,18,1,true);g.rotateZ(Math.PI/2);g.translate(L/2,0,0);SG.beam=g;   // apex at the lens, opening along +x
   const c=document.createElement('canvas');c.width=4;c.height=128;const x=c.getContext('2d'),gr=x.createLinearGradient(0,0,0,128);
   gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.18,'rgba(255,255,255,.4)');gr.addColorStop(.6,'rgba(255,255,255,.08)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,4,128);
   SG.beamMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0xcfe0ff,transparent:true,opacity:.055,   /* (.13 until v131: beside the real bodies of v132 the four beams were white paper cones) */blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false});}
  return true;
}

/* camera: angled, like a tactics game; from the south when yaw is 0 (a two-finger twist turns it). zoom tilts it lower. */
// The camera distance is fitted to the yard's size (FIT); VB is where it may roam: the yard, then the whole map once the depot opens.
const FIT={w:YARD_W,h:H};let VB={x0:0,z0:0,x1:YARD_W,z1:H};   // VB z runs TOP..H once the whole map is open
let CANAL_PLANE=null;   // the canal's water (road.js clips it at the shore)
const ZP=4,CAM_OVER=220;let MAXZ=6,zoom=1,camT={x:FIT.w/2,z:FIT.h/2},dist0=1200,yaw=0,tilt=0;   // (MAXZ was 4 until v111: Bryan, "can we have the ability to zoom into the troops a little closer?")
const PITCH0=60*Math.PI/180,PITCH1=46*Math.PI/180,PITCH2=41*Math.PI/180,PITCH_MIN=14*Math.PI/180;   // tilt lowers the camera towards the horizon, down to PITCH_MIN
function basePitch(){const z=Math.min(zoom,ZP);return PITCH0+(PITCH1-PITCH0)*(z-1)/(ZP-1)+(zoom>ZP?(PITCH2-PITCH1)*(zoom-ZP)/(MAXZ-ZP):0);}   // (60° zoomed out to 46° at 4x as before, then on down to 41° at the closest)
let camShift=0,camShiftOn=false;   // the picture moved down by this much of the screen's height (road.js: the first walk across, since v115, so the horizon and some sky are in at the game's lowest angle)
function updateCamera(){
  if(typeof camvApply==='function'&&camvApply())return;   // (a close view, Squad or Low, js/camview.js; on Map, the default, it hands straight back)
  const dist=dist0/zoom,p=Math.max(PITCH_MIN,basePitch()-tilt);
  const hd=dist*Math.cos(p);
  const g0=groundH?groundH(camT.x,camT.z):0;   // (a hilly map: the view's centre sits on the ground there)
  camera.position.set(camT.x+Math.sin(yaw)*hd,g0+dist*Math.sin(p),camT.z+Math.cos(yaw)*hd);
  camera.lookAt(camT.x,g0,camT.z);camera.updateMatrixWorld();
  if(camShift>.001){camera.setViewOffset(cw,ch,0,-ch*camShift,cw,ch);camShiftOn=true;}else if(camShiftOn){camera.clearViewOffset();camShiftOn=false;}
}
// the zoom that frames a w by h piece of ground round the view's centre, for this screen's shape (the sequences' close shots:
// zoom is against the whole map fitted, so a phone's narrow view needs about twice the zoom a wide screen does for the same shot;
// Bryan, after v112: "The sequence makes the characters look really tiny and far away")
function frameZoom(w,h,tl=0){
  const vf=camera.fov*Math.PI/360,hf=Math.atan(Math.tan(vf)*camera.aspect),p=Math.max(PITCH_MIN,PITCH1-tl);
  return clamp(dist0/Math.max(w/2/Math.tan(hf),h/2*Math.sin(p)/Math.tan(vf)),1,MAXZ);
}
// a region of a map, for what's merged or instanced a region so that the camera and the shadow pass can skip the one out of
// their sight (meshObjs, since v140): west or east of x 1000, the big map's old edge. Two and no more: every region is a draw
// call a surface in each pass, and with six of them the warehouse's view cost 19 more calls to save 20k triangles
const mapReg=(x,z)=>x<1000?'w':'e';
function clampCam(){
  // Bryan: the view may go past the map's edge; the centre stays within CAM_OVER of the area that's open
  const over=MAPID==='in'?40:MAPID==='tun'?70:MAPID==='l4'?60:MAPID==='hq'&&HQ&&HQ.floors?80:CAM_OVER;   // inside, the view stays on the floor you're looking at
  camT.x=clamp(camT.x,VB.x0-over,VB.x1+over);camT.z=clamp(camT.z,VB.z0-over,VB.z1+over);
  const fb=$('#fitBtn');if(fb)fb.hidden=zoom<1.02&&Math.abs(yaw)<0.02&&tilt<0.02;
}
// world -> screen. A point behind the camera can't be drawn: it comes back far off screen and sets toSBack, so shapes that
// touch one (view cones, area outlines, fires) skip themselves instead of turning inside out across the whole screen
let toSBack=false;
// the ground's height where a map has hills (dday.js sets groundH; null everywhere else: flat). gndH(x,y) is 0 on a flat map
let groundH=null;const gndH=(x,y)=>groundH?groundH(x,y):0;
function toS(x,y,h=0){_v.set(x,groundH?h+groundH(x,y):h,y).project(camera);if(_v.z>1){toSBack=true;return[-1e4,-1e4];}return[(_v.x+1)/2*cw,(1-_v.y)/2*ch];}
function toW(sx,sy){
  _o.setFromMatrixPosition(camera.matrixWorld);
  _d.set(sx/cw*2-1,-(sy/ch)*2+1,0.5).unproject(camera).sub(_o).normalize();
  if(!groundH&&_d.y>-1e-4)return[camT.x,camT.z];
  let t=-_o.y/_d.y;
  if(groundH){   // (a hilly map: the first place the ray goes under the ground drawn there, dday.js. Walked along and then halved: a
    // low camera's ray skims the beach and meets a cliff behind it, and the quick way, jumping to each height's plane, flew off)
    const under=q=>_o.y+_d.y*q<=groundH(_o.x+_d.x*q,_o.z+_d.z*q);let a=0,b=-1;
    for(let q=6;q<5200;q+=q<900?6:18){if(under(q)){b=q;break;}a=q;}
    if(b<0)return[camT.x,camT.z];
    for(let k=0;k<9;k++){const m=(a+b)/2;if(under(m))b=m;else a=m;}t=b;
  }
  return[_o.x+_d.x*t,_o.z+_d.z*t];
}
// Where a tap points. On open ground that's just the ground point. If the tap lands on the side or top of a wall,
// container, crate or sandbag first, it's the spot just in front of that face (towards the camera), so tapping the
// side of the warehouse means "stand against this side" rather than the ground hidden behind it.
// the hill round the tunnel's mouth (road.js's two 'cliff' blocks either side of it) is drawn ground, terrain.js's hillH, not a 6 m
// box (since v116: as a box it caught taps meant for the road beside it, one beside the bus at the mouth going to its far side).
// A tap goes to the ground under the finger if a man can stand there, drawn over or not (the mouth, the road behind a slope: the
// move's marker is drawn on top, right under the finger); if that's inside the hill, to where the ray meets the hill's ground, then
// to the walkable spot nearest it
const isHillBox=o=>o.east&&o.kind==='cliff'&&o.x>=HILL_X-1;
const inHill=(x,y)=>objs.some(o=>isHillBox(o)&&x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h)||(x>=HILL_X&&x<=EXT.x1&&y>PORTAL.y0&&y<PORTAL.y1);   // (the blocks, and the tunnel past its mouth)
function hillTap(T){   // the ray (_o,_d) on the hill's ground before t=T: {t,o}, or null
  if(typeof hillH!=='function'||MAPID!=='out')return null;
  const B=objs.filter(isHillBox);if(!B.length)return null;
  const under=t=>{const x=_o.x+_d.x*t,z=_o.z+_d.z*t,y=_o.y+_d.y*t;let o=B.find(b=>x>=b.x&&x<=b.x+b.w&&z>=b.y&&z<=b.y+b.h);
    if(!o&&x>=HILL_X+10&&x<=EXT.x1&&z>PORTAL.y0&&z<PORTAL.y1){if(y<40)return null;o=B[0];}   // (over the tunnel: ground down to its roof, 40; under that the tunnel itself, so a tap into its mouth lands there)
    return o&&y<=hillH(x,z)?o:null;};
  T=Math.min(T,30000);let p=0;
  for(let t=6;p<T;t+=6){const tt=Math.min(t,T),o=under(tt);if(o){let a=p,b=tt;for(let i=0;i<12;i++){const m=(a+b)/2;if(under(m))b=m;else a=m;}return{t:b,o:under(b)||o};}p=tt;}
  return null;
}
function nearWalk(x,y,R=120){   // the nearest spot a man can stand on within R, or the point itself
  for(let r=0;r<=R;r+=8){const n=Math.max(1,Math.round(r*.8));for(let k=0;k<n;k++){const a=k/n*Math.PI*2,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(isFree(px,py,8))return{x:px,y:py};}}
  return{x,y};
}
// v135 (Bryan, playing Version 173: "I was trying to place my units along the box they were standing near and it keeps placing
// them at the box behind"): what you see is what you tap. A thing that has gone see-through because one of ours stands behind
// it (seeThrough, below) no longer catches the tap: the finger is on the ground seen through it, and the ghostly box used to
// send the men round to its camera side. The answer also says which face was hit (face: 'N','E','S','W' the way that side
// looks, 'T' its top; hx,hy the point on it) and, for a ground tap, the see-through thing whose footprint the point lies in
// (thru), so combat.js's tapAssign can put the men against the side the finger was on. x,y stay what they were: the spot
// 1.1 m out from a side face, or off a top towards the camera.
const tapThru=o=>(o.fadeA??1)<.6;
function tapTarget(sx,sy){
  _o.setFromMatrixPosition(camera.matrixWorld);
  _d.set(sx/cw*2-1,-(sy/ch)*2+1,0.5).unproject(camera).sub(_o).normalize();
  const org=[_o.x,_o.y,_o.z],dir=[_d.x,_d.y,_d.z];
  let bt=_d.y<-1e-4?-_o.y/_d.y:1e9,best=null;
  if(groundH&&bt<1e9){const[gx,gz]=toW(sx,sy);bt=hyp(gx-_o.x,gz-_o.z)/Math.max(1e-6,hyp(_d.x,_d.z));}   // (a hilly map: the ground under the finger)
  for(const o of objs){
    const h=o.kind==='tower'||isHillBox(o)||tapThru(o)?0:objHeight(o);if(!h)continue;   // the watchtower stands on open legs: taps go through to the road behind it; the hill: below; a see-through thing: above
    const g0=groundH?groundH(o.x+o.w/2,o.y+o.h/2):0,mn=[o.x,g0,o.y],mx=[o.x+o.w,g0+h,o.y+o.h];
    let t0=0,t1=bt,ax=-1,sg=0,miss=false;
    for(let k=0;k<3;k++){
      if(Math.abs(dir[k])<1e-9){if(org[k]<mn[k]||org[k]>mx[k]){miss=true;break;}continue;}
      let a=(mn[k]-org[k])/dir[k],b=(mx[k]-org[k])/dir[k],s=-1;   // s: which way the face the ray enters points
      if(a>b){const q=a;a=b;b=q;s=1;}
      if(a>t0){t0=a;ax=k;sg=s;}
      if(b<t1)t1=b;
      if(t0>t1){miss=true;break;}
    }
    if(!miss&&ax>=0&&t0<bt){bt=t0;best={o,ax,sg};}
  }
  if(!best){const[x,y]=toW(sx,sy);
    if(MAPID==='out'&&road&&road.open&&inHill(x,y)&&!isFree(x,y,8)){const G=hillTap(bt),s=G?nearWalk(_o.x+_d.x*G.t,_o.z+_d.z*G.t):nearWalk(x,y);return{x:s.x,y:s.y,obj:G?G.o:null};}   // (inside the hill: above)
    return{x,y,obj:null,thru:objs.find(o=>tapThru(o)&&x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h)||null};}
  const o=best.o,hx=_o.x+_d.x*bt,hz=_o.z+_d.z*bt;
  let nx=0,nz=0;
  if(best.ax===0)nx=best.sg;else if(best.ax===2)nz=best.sg;
  else{const cx=_o.x-hx,cz=_o.z-hz,l=hyp(cx,cz)||1;nx=cx/l;nz=cz/l;}   // top: step off towards the camera
  let x=hx,y=hz;for(let i=0;i<80&&rectDist(x,y,o)<11;i++){x+=nx;y+=nz;}
  return{x,y,obj:o,face:best.ax===1?'T':best.ax===0?(best.sg<0?'W':'E'):best.sg<0?'N':'S',hx,hy:hz};
}
// the moon's shadow box fitted to the ground in the picture (since v140; the big map's only). It was a square 62 m each way round
// the view's centre whatever the view: two thirds of a frame's draw calls were the shadow pass, most of them things nowhere near
// the picture (looking at the warehouse it drew the container yard's 64 meshes, and on the wider Depot 9 the power station's
// transformers 86 m off in a corner of the square). Now the box is the bounds, in the moon's own frame, of the ground the picture
// shows: rays through a few points of the screen to the ground, none taken further than SHB.max from the view's centre (the old
// reach: beyond it there were no shadows before either; a ray into the sky counts as that far along its heading), SHB.pad round
// them for tall things standing just outside. Whatever throws a shadow into the picture lies on a ray of moonlight into it, so it
// is in the same box. Each side moves out as soon as it's needed and back in only once it's SHB.slack too far out, in steps of
// SHB.q, so a pinch doesn't make the shadows crawl every frame; the blur keeps its width on the ground (its radius is in texels).
const SHB={max:620,pad:95,q:40,slack:70,box:null,sx:null,sy:null,sz:null,o:null,d:null};
function shadowBox(){
  if(!moon||!moon.castShadow||MAPID!=='out')return;
  if(!SHB.sx){SHB.sx=new T.Vector3();SHB.sy=new T.Vector3();SHB.sz=new T.Vector3();SHB.o=new T.Vector3();SHB.d=new T.Vector3();}
  const X=SHB.sx,Y=SHB.sy,Z=SHB.sz,O=SHB.o,D=SHB.d;
  Z.set(NIGHT.mx,NIGHT.my,NIGHT.mz).normalize();X.set(0,1,0).cross(Z).normalize();Y.copy(Z).cross(X);   // (the moon's frame as three's lookAt makes its shadow camera: z to the moon, x across, y up its picture)
  O.setFromMatrixPosition(camera.matrixWorld);
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){
    D.set(i/2-1,1-j,.5).unproject(camera).sub(O).normalize();
    let dx,dz;if(D.y>-1e-4){const h=Math.hypot(D.x,D.z)||1;dx=D.x/h*SHB.max;dz=D.z/h*SHB.max;}
    else{const t=-O.y/D.y;dx=O.x+D.x*t-camT.x;dz=O.z+D.z*t-camT.z;const d=Math.hypot(dx,dz);if(d>SHB.max){dx*=SHB.max/d;dz*=SHB.max/d;}}
    const lx=dx*X.x+dz*X.z,ly=dx*Y.x+dz*Y.z;if(lx<x0)x0=lx;if(lx>x1)x1=lx;if(ly<y0)y0=ly;if(ly>y1)y1=ly;}
  const want=[-(x0-SHB.pad),x1+SHB.pad,-(y0-SHB.pad),y1+SHB.pad],B=SHB.box||(SHB.box=[SHB.max,SHB.max,SHB.max,SHB.max]);let moved=!SHB.set;   // (how far out each side is wanted and is: left, right, bottom, top)
  for(let i=0;i<4;i++){const w=clamp(Math.ceil(want[i]/SHB.q)*SHB.q,SHB.q,SHB.max);if(w>B[i]||w<B[i]-SHB.slack){B[i]=w;moved=true;}}
  if(!moved)return;SHB.set=true;
  const c=moon.shadow.camera;c.left=-B[0];c.right=B[1];c.bottom=-B[2];c.top=B[3];c.updateProjectionMatrix();
  moon.shadow.radius=Math.min(6,NIGHT.soft*4*SHB.max/(B[0]+B[1]+B[2]+B[3]));
}
function fitDist(){
  const sz=zoom,sy=yaw,stl=tilt,st={x:camT.x,z:camT.z},sh=camShift;zoom=1;yaw=0;tilt=0;camT={x:FIT.w/2,z:FIT.h/2};camShift=0;   // (no shifted picture while the map is fitted: it fitted wrong)
  let lo=200,hi=9000;
  for(let i=0;i<30;i++){
    const mid=(lo+hi)/2;dist0=mid;updateCamera();let ok=true;
    for(const[x,z]of[[0,0],[FIT.w,0],[0,FIT.h],[FIT.w,FIT.h]]){_v.set(x,0,z).project(camera);if(Math.abs(_v.x)>.99||Math.abs(_v.y)>.99){ok=false;break;}}
    if(ok)hi=mid;else lo=mid;
  }
  dist0=hi;zoom=sz;yaw=sy;tilt=stl;camT=st;camShift=sh;clampCam();updateCamera();
}
// a ground point under the screen point that's near enough to the view to anchor a zoom on (null for sky / far horizon,
// where a tiny finger movement means a huge distance: that's what sent the camera flying off)
function nearGround(sx,sy){const[x,z]=toW(sx,sy);return hyp(x-camT.x,z-camT.z)<=FIT.h/zoom?[x,z]:null;}
function zoomAround(sx,sy,nz){
  const w=nearGround(sx,sy);zoom=clamp(nz,1,MAXZ);updateCamera();
  if(w){const a=nearGround(sx,sy);if(a){camT.x+=w[0]-a[0];camT.z+=w[1]-a[1];}}clampCam();updateCamera();
}
/* ---------- 3D scene ---------- */
function canvasTex(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;t.anisotropy=4;return t;
}
function texMat(tex,rx,ry,opts){const t=tex.clone();t.needsUpdate=true;t.repeat.set(rx,ry);return new T.MeshStandardMaterial(Object.assign({map:t},opts));}

/* ground: painted once, decals painted in as the fight happens */
const gcan=document.createElement('canvas'),rcan=document.createElement('canvas'),acan=document.createElement('canvas'),GS=1.5;   // ground texture: 1.5 px per unit (the map is 1000 x 1660); acan: the ground's alpha (the moat is a hole)
function drawGround(){
  const MH=H-TOP;   // painted in world units: the canvas starts at y TOP
  gcan.width=Math.round(W*GS);gcan.height=Math.round(MH*GS);rcan.width=W;rcan.height=MH;
  const g=gcan.getContext('2d'),q=rcan.getContext('2d');g.setTransform(GS,0,0,GS,0,-TOP*GS);q.setTransform(1,0,0,1,0,-TOP);
  const r=rng(1337);
  g.fillStyle='#42474d';g.fillRect(0,TOP,W,MH);q.fillStyle='rgb(190,190,190)';q.fillRect(0,TOP,W,MH);   // (since v129 a cooler, calmer slab: the speckle, the patchwork and the blots turned well down; a little lighter since v134, as wetGround darkens the wet)
  for(let y=TOP;y<H;y+=75)for(let x=0;x<W;x+=75){g.fillStyle=(r()<.5?'rgba(255,255,255,':'rgba(0,0,0,')+(0.008+r()*0.028).toFixed(3)+')';g.fillRect(x,y,75,75);}
  // (since v134, the AAA pass: the slabs' joints broken in places and one slab in ten another tone, cracked or stained, PAVE.slabs;
  //  then the yard's weather, PAVE.pave: wet all over with drier patches and damp low spots, cracks, and puddles in the low
  //  spots (none under what stands there, none in the warehouse); mud in from the verge at the map's sides; and the paint
  //  onto a layer of its own, M, chipped and broken before it's laid down)
  const avoid=objs.filter(o=>o.kind!=='void').concat([{x:180,y:270,w:260,h:280}]),M=PAVE.lay(g);
  PAVE.slabs(g,0,TOP,W,MH,75,1402,{jc:'rgba(0,0,0,.4)'});
  PAVE.pave(g,q,0,TOP,W,MH,{seed:1401,pud:.05,max:420,kerb:'',corner:false,avoid});PAVE.mud(g,0,TOP,W,MH,'lr',1404);
  for(let i=0;i<15000;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.028)':'rgba(0,0,0,.09)';g.fillRect(r()*W,TOP+r()*MH,r()*1.6+.4,r()*1.6+.4);}
  for(let i=0;i<60;i++){const x=r()*W,y=TOP+r()*MH,rad=30+r()*90,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,i%3?'rgba(0,0,0,.13)':'rgba(190,205,225,.05)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,7);g.fill();}   // (big soft tone, not blots)
  groundDecals(g,901,0,TOP,W,H);   // (wear: post.js)
  for(let i=0;i<34;i++){r();r();r();r();r();}   // (34 puddles scattered anywhere until v134, PAVE's in their place: their random numbers still drawn, so what follows lies where it did)
  M.setLineDash([16,14]);M.strokeStyle='rgba(222,186,70,.55)';M.lineWidth=3;M.beginPath();M.moveTo(310,890);M.lineTo(310,585);M.stroke();M.setLineDash([]);
  g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=4;
  for(const o of [-9,9]){g.beginPath();g.moveTo(420+o,892);g.bezierCurveTo(424+o,820,420+o,760,419+o,732);g.stroke();}
  M.save();M.beginPath();M.rect(260,560,100,9);M.clip();M.fillStyle='rgba(228,182,40,.85)';
  for(let x=250;x<370;x+=10){M.beginPath();M.moveTo(x,569);M.lineTo(x+5,569);M.lineTo(x+14,560);M.lineTo(x+9,560);M.fill();}
  M.restore();
  g.fillStyle='#565b62';g.fillRect(180,270,260,280);q.fillStyle='rgb(168,168,168)';q.fillRect(180,270,260,280);
  g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=1;
  for(let x=180;x<=440;x+=26){g.beginPath();g.moveTo(x+.5,270);g.lineTo(x+.5,550);g.stroke();}
  for(let y=270;y<=550;y+=28){g.beginPath();g.moveTo(180,y+.5);g.lineTo(440,y+.5);g.stroke();}
  for(let i=0;i<8;i++){const x=190+r()*240,y=280+r()*260,rad=8+r()*18,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(0,0,0,.14)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,7);g.fill();}
  M.strokeStyle='rgba(225,185,60,.6)';M.lineWidth=2;M.strokeRect(194,284,232,252);
  // north of the warehouse: worn tracks from the bridge to the depot, the data center and the fortress
  // (since v129 the way over the main bridge is a road with its lines, from the yard up to the runway; the other three are worn
  //  lanes, soft at the edges: post.js's GM. They were all one dark polished band that shone like foil under a lamp.)
  GM.road(g,q,[[476,246],[476,138]],40,{L:M});GM.line(M,[[458,240],[494,240]],2.2,GM.white);
  GM.road(g,q,[[PATHS[0][0].x,66],[PATHS[0][1].x,PATHS[0][1].y],[PATHS[0][2].x,PATHS[0][2].y-2]],40,{L:M});
  for(const pa of PATHS.slice(1))GM.track(g,pa.map(p=>[p.x,p.y]),30,'#343a41');
  for(const o of objs)if(o.kind==='container')GM.rect(M,o.x-5,o.y-5,o.w+10,o.h+10,'rgba(214,170,42,.6)',1.2);   // every container stands in a painted bay
  GM.rect(M,386,630,66,110,GM.yellow,1.4);GM.hatch(M,386,742,66,14,GM.yellow,8);GM.text(M,'LOADING',419,622,7,GM.yellow);   // the truck's
  // the canal: dark water between concrete banks (a glossy plane over it, see buildWorld)
  for(const c of[g,q]){c.fillStyle=c===g?'#0b1216':'rgb(20,20,20)';c.fillRect(0,CANAL.y0,W,CANAL.y1-CANAL.y0);}
  g.fillStyle='#6d7278';g.fillRect(0,CANAL.y0-5,W,5);g.fillRect(0,CANAL.y1,W,5);M.fillStyle='rgba(228,182,40,.7)';M.fillRect(0,CANAL.y1+5,W,1.2);M.fillRect(0,CANAL.y0-6,W,1.2);
  PAVE.edge(g,q,[[0,CANAL.y0,W,CANAL.y0,-1],[0,CANAL.y1,W,CANAL.y1,1]]);   // (the banks wet and dark at the water, since v134)
  // the runway road in front of the data center (Bryan: "like a runway road, not small"): dark asphalt, smoother (wetter) than
  // the ground round it, white edge lines, a dashed centre line, threshold stripes at both ends, tyre marks. The container
  // yard's floor darker and oil-stained.
  {const R_=ROAD,rh=R_.y1-R_.y0,cy=(R_.y0+R_.y1)/2;
   for(const c of[g,q]){c.fillStyle=c===g?'#1f2227':'rgb(158,158,158)';c.fillRect(R_.x0,R_.y0,R_.x1-R_.x0,rh);}   // (darker and less polished since v129)
   PAVE.pave(g,q,R_.x0,R_.y0,R_.x1-R_.x0,rh,{seed:1403,asph:true,kerb:'tb',pud:.07,max:200,avoid});   // (since v134: wet, with its drier patches, strips laid again, tar in its cracks, puddles along its kerbs)
   g.fillStyle='#565c63';g.fillRect(R_.x0,R_.y0-3,R_.x1-R_.x0,3);g.fillRect(R_.x0,R_.y1,R_.x1-R_.x0,3);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(R_.x0,R_.y0,R_.x1-R_.x0,1);g.fillRect(R_.x0,R_.y1-1,R_.x1-R_.x0,1);   // a kerb either side
   for(let i=0;i<2600;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.022)':'rgba(0,0,0,.1)';g.fillRect(r()*W,R_.y0+r()*rh,r()*1.4+.3,r()*1.4+.3);}
   g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=3;for(const yy of[cy-30,cy-17,cy+17,cy+30]){g.beginPath();g.moveTo(0,yy);for(let x=0;x<=W;x+=50)g.lineTo(x,yy+Math.sin(x*.013+yy)*2);g.stroke();}
   M.fillStyle='rgba(214,220,226,.82)';M.fillRect(R_.x0,R_.y0+5,W,2);M.fillRect(R_.x0,R_.y1-7,W,2);
   for(let x=40;x<W-40;x+=40)M.fillRect(x,cy-1.2,22,2.4);
   for(const x0 of[10,W-36])for(let k=0;k<6;k++)M.fillRect(x0,R_.y0+14+k*18,26,9);}
  g.fillStyle='rgba(0,0,0,.14)';g.fillRect(CONT_ZONE.x0,CONT_ZONE.y0,(DEPOT?CONT_X.x1:CONT_ZONE.x1)-CONT_ZONE.x0,CONT_ZONE.y1-CONT_ZONE.y0);
  // the data center: tiled floor inside, a painted apron and hazard stripes in front of the doors
  if(!DEPOT){  g.fillStyle='#5e6266';g.fillRect(DC.x+10,DC.y+10,DC.w-20,DC.h-20);q.fillStyle='rgb(150,150,150)';q.fillRect(DC.x+10,DC.y+10,DC.w-20,DC.h-20);
  g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=1;for(let x=DC.x+10;x<DC.x+DC.w-10;x+=20){g.beginPath();g.moveTo(x+.5,DC.y+10);g.lineTo(x+.5,DC.y+DC.h-10);g.stroke();}
  for(let y=DC.y+10;y<DC.y+DC.h-10;y+=20){g.beginPath();g.moveTo(DC.x+10,y+.5);g.lineTo(DC.x+DC.w-10,y+.5);g.stroke();}
  g.fillStyle='#3a3d40';g.fillRect(170,-610,280,80);   // the server room's raised floor
  g.save();g.beginPath();g.rect(DC.x,DC.y+DC.h,DC.w,7);g.clip();g.fillStyle='rgba(228,182,40,.7)';for(let x=DC.x;x<DC.x+DC.w;x+=14){g.beginPath();g.moveTo(x,DC.y+DC.h+7);g.lineTo(x+7,DC.y+DC.h+7);g.lineTo(x+14,DC.y+DC.h);g.lineTo(x+7,DC.y+DC.h);g.fill();}g.restore();}
  // the dock: dark water (a lit plane over it, see buildWorld), a concrete quay edge and bollards
  for(const c of[g,q]){c.fillStyle=c===g?'#0b1216':'rgb(20,20,20)';c.fillRect(0,DOCK.quay,175,H-DOCK.quay);}
  g.fillStyle='#6d7278';g.fillRect(0,DOCK.quay-6,178,6);g.fillRect(175,DOCK.quay-6,4,H-DOCK.quay+6);
  M.fillStyle='rgba(228,182,40,.8)';M.fillRect(0,DOCK.quay-7,178,1.4);
  PAVE.edge(g,q,[[0,DOCK.quay,175,DOCK.quay,-1],[175,DOCK.quay,175,H,1]]);   // (the quay's edge wet and dark at the water, since v134: the critique's dock read as a hole cut in the ground)
  // the fortress approach: a concrete apron before the moat
  if(!DEPOT){  for(const c of[g,q]){c.fillStyle=c===g?'#57595a':'rgb(150,150,150)';c.beginPath();c.arc(FORT.cx,FORT.cy,FORT.r1+70,0,TAU);c.arc(FORT.cx,FORT.cy,FORT.r1,0,TAU,true);c.fill('evenodd');}
  // the fort's island: riveted steel deck plates
  g.save();g.beginPath();g.arc(FORT.cx,FORT.cy,FORT.r0,0,TAU);g.clip();g.fillStyle='#3b4044';g.fillRect(FORT.cx-FORT.r0,FORT.cy-FORT.r0,FORT.r0*2,FORT.r0*2);
  g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1;for(let k=-FORT.r0;k<FORT.r0;k+=24){g.beginPath();g.moveTo(FORT.cx+k,FORT.cy-FORT.r0);g.lineTo(FORT.cx+k,FORT.cy+FORT.r0);g.moveTo(FORT.cx-FORT.r0,FORT.cy+k);g.lineTo(FORT.cx+FORT.r0,FORT.cy+k);g.stroke();}g.restore();
  // the moat's edge: a concrete lip with a yellow-black warning band
  g.lineWidth=5;g.strokeStyle='#8a8b86';g.beginPath();g.arc(FORT.cx,FORT.cy,FORT.r1+2.5,0,TAU);g.stroke();
  g.lineWidth=2;g.setLineDash([8,8]);g.strokeStyle='rgba(228,182,40,.85)';g.beginPath();g.arc(FORT.cx,FORT.cy,FORT.r1+6,0,TAU);g.stroke();g.setLineDash([]);}
  if(typeof depotPaint==='function')depotPaint(g,q,M);   // (Depot 9's floors, the platform and the rails: depot.js)
  if(DEPOT&&typeof sitePaint==='function')sitePaint(g,q,M,avoid);   // (v140: the power station's pad and the tower's compound, the east gate: sites.js)
  PAVE.wear(g,M,1405);   // (the paint, chipped and broken, laid down: since v134)
  groundAO(g,objs,GS);   // (soft contact shadows round everything: post.js; a hard dark rectangle 3 units out until v129)
  // alpha: the moat is cut out of the ground so you look down into it
  acan.width=Math.round(W/2);acan.height=Math.round(MH/2);const a=acan.getContext('2d');a.setTransform(.5,0,0,.5,0,-TOP*.5);
  a.fillStyle='#fff';a.fillRect(0,TOP,W,MH);if(!DEPOT){a.fillStyle='#000';a.beginPath();a.arc(FORT.cx,FORT.cy,FORT.r1,0,TAU);a.arc(FORT.cx,FORT.cy,FORT.r0,0,TAU,true);a.fill('evenodd');}
  gtex.needsUpdate=true;rtex.needsUpdate=true;
}
function decalOn(g,d){
  if(d.k==='scorch'){const gr=g.createRadialGradient(d.x,d.y,0,d.x,d.y,26);gr.addColorStop(0,'rgba(0,0,0,.75)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(d.x,d.y,26,0,7);g.fill();}
  else{g.fillStyle='rgba(80,8,6,.7)';g.beginPath();g.ellipse(d.x+2,d.y+1,9+d.r*4,6+d.r*3,d.r*3,0,7);g.fill();}
}
function paintDecal(d){
  if(MAPID==='dd'&&typeof DD!=='undefined'&&DD&&DD.canvas){const g=DD.canvas.getContext('2d');g.setTransform(DDS,0,0,DDS,-DDB.x0*DDS,-DDB.y0*DDS);decalOn(g,d);DD.tex.needsUpdate=true;return;}   // D-Day's beach (dday.js)
  if(MAPID==='l1'&&L1){const g=L1.canvas.getContext('2d');g.setTransform(L1S,0,0,L1S,-L1B.x0*L1S,-L1B.y0*L1S);decalOn(g,d);L1.tex.needsUpdate=true;return;}   // Level 1's own ground (level1.js)
  if(MAPID==='tun'&&TUN&&TUN.tex){const g=TUN.tex.image.getContext('2d');g.setTransform(1.5,0,0,1.5,-TUNB.x0*1.5,-TUNB.y0*1.5);decalOn(g,d);TUN.tex.needsUpdate=true;return;}   // the tunnel's own (tunnel.js)
  if(MAPID==='hq'&&HQ&&HQ.tex){const g=HQ.tex.image.getContext('2d');g.setTransform(1.2,0,0,1.2,-HQB.x0*1.2,-HQB.y0*1.2);decalOn(g,d);HQ.tex.needsUpdate=true;return;}   // the Headquarters' own floor (fortress.js; they landed on the big map's ground before)
  if(MAPID==='l4'&&L4&&L4.texs){const f=l4FloorOf(d.x,d.y),i=L4_FLOOR_IDS.indexOf(f),t=f&&L4.texs[['SU','PL','ST'].indexOf(f)];if(t){const b=L4F[f],s=1.2,g=t.image.getContext('2d');g.setTransform(s,0,0,s,-b.x0*s,-b.y0*s);decalOn(g,d);t.needsUpdate=true;}return;}   // the hill's floors (level4.js)
  if(MAPID==='l2'&&L2){const g=L2.canvas.getContext('2d');g.setTransform(L2S,0,0,L2S,-L2B.x0*L2S,-L2B.y0*L2S);decalOn(g,d);L2.tex.needsUpdate=true;return;}   // Level 2's (level2.js)
  if(MAPID==='out'&&typeof EAST!=='undefined'&&EAST.tex&&EAST.grp.visible&&d.x>EXT.x0-30){const g=EAST.tex.image.getContext('2d');g.setTransform(1.5,0,0,1.5,-EXT.x0*1.5,-EXT.y0*1.5);decalOn(g,d);EAST.tex.needsUpdate=true;EAST.dirty=true;if(d.x>EXT.x0+30)return;}   // the road east's own ground (road.js; near its edge, on both)
  const inside=MAPID==='in'&&IN,s=inside?1:GS,g=(inside?IN.canvas:gcan).getContext('2d');g.setTransform(s,0,0,s,0,-TOP*s);   // inside, onto the building's own floor
  decalOn(g,d);
  if(inside){IN.tex.needsUpdate=true;IN.marked=true;}else gtex.needsUpdate=true;
}

const HGT={container:26,wall:24,crate:11,barrel:10,truck:22,pallet:7,barrier:8,rack:20};
// a checkpoint's station (Bryan: make them look like what they are): a field medic station (a stretcher, white crates with red
// crosses, a flag on a pole) or an ammo drop (olive ammo crates strapped on a pallet, a parachute heap, an orange strobe)
function stationMesh(z){   // (since v129 built from props.js's blocks, propStation: a stretcher on trestles, hard cases with red crosses, a pack, a drip stand, a sign; or strapped ammo crates on a pallet, cans, the chute in a heap)
  const g=new T.Group();g.position.set(z.x,0,z.y);propStation(g,z);
  if(z.k!=='med'){const strobe=new T.Mesh(new T.BoxGeometry(1.6,1.6,1.6),new T.MeshBasicMaterial({color:0xff9a3a,toneMapped:false}));strobe.position.set(6,20.6,4);g.add(strobe);g.userData.strobe=strobe;}
  return g;
}
// the pillbox: a slab, waist-high concrete walls, window glass above them in thin frames, a roof on corner posts, the back open,
// and the machine gun on a post in the front window (PBOX.mesh turns to follow whoever's on it: aimTurret in waves.js)
function buildPillbox(){
  const{x0,y0,x1,y1,gun}=PBOX,w=x1-x0,d=y1-y0,cx=(x0+x1)/2,cz=(y0+y1)/2;
  const frame=new T.MeshStandardMaterial({color:0x121416,roughness:.6,metalness:.5});
  const glass=new T.MeshStandardMaterial({color:0x4d6876,roughness:.15,metalness:.2,transparent:true,opacity:.26,depthWrite:false});
  const WALL=11,TOPH=24,B=propBatch(),CONC='#70757b',FR='#22272c';   // (since v129 in props.js's blocks: bevelled concrete shaded toward the ground; it was near white under its lamp)
  B.box('m','#5d6166',w+2,1,d+2,cx,.5,cz,{b:.3});
  const walls=[[w,4,cx,y1-2],[4,d-4,x0+2,y0+(d-4)/2],[4,d-4,x1-2,y0+(d-4)/2]];
  for(const[ww,dd,px,pz]of walls){
    B.box('m',CONC,ww,WALL,dd,px,WALL/2,pz,{b:.5,ao:[0,8,.4]});
    const g=new T.Mesh(new T.BoxGeometry(ww-1,TOPH-WALL,dd-1),glass);g.position.set(px,(WALL+TOPH)/2,pz);g.renderOrder=2;scene.add(g);
    B.box('s',FR,ww+.4,1,dd+.4,px,TOPH,pz,{ao:false});B.box('s',FR,ww+.4,1,dd+.4,px,WALL+.4,pz,{ao:false});
  }
  for(const[px,pz]of[[x0+2,y0+2],[x1-2,y0+2],[x0+2,y1-2],[x1-2,y1-2],[cx-9,y1-2],[cx+9,y1-2]])B.box('s',FR,2.2,TOPH,2.2,px,TOPH/2,pz,{b:.3});
  B.box('m','#565b61',w+6,2.4,d+6,cx,TOPH+1.6,cz,{b:.7,ao:false});B.box('m','#454a50',w+2,.5,d+2,cx,TOPH+3,cz,{ao:false});   // the roof: well above a man's head
  B.flush(scene);
  addMesh(new T.CylinderGeometry(.8,1.2,12,8),frame,gun.x,6,gun.y);   // the post
  const g=new T.Group(),dm=new T.MeshStandardMaterial({color:0x1b1e1b,roughness:.6,metalness:.5});
  const body=new T.Mesh(new T.BoxGeometry(9,3,3),dm);body.position.set(1.5,0,0);g.add(body);
  const barrel=new T.Mesh(new T.CylinderGeometry(.55,.55,15,8),dm);barrel.rotation.z=Math.PI/2;barrel.position.set(12,.4,0);g.add(barrel);
  const box=new T.Mesh(new T.BoxGeometry(3,3,3.4),new T.MeshStandardMaterial({color:0x3e4a2c,roughness:.8}));box.position.set(1,-.4,-3.2);g.add(box);
  const grip=new T.Mesh(new T.BoxGeometry(1.2,3,1.2),dm);grip.position.set(-3.5,-1.8,0);g.add(grip);
  for(const m of g.children){m.castShadow=true;}
  g.position.set(gun.x,12.6,gun.y);g.rotation.y=-gun.ang;scene.add(g);PBOX.mesh=g;
}
// our two pillboxes by the canal (OUR_BOXES in map.js): built like theirs, without a gun, the front wall to the north, open at
// the back; the roof fades while one of our men is inside so you can see him (like the sewer pipe)
let ourRoofs=[];
function buildOurBoxes(){
  const glass=new T.MeshStandardMaterial({color:0x4d6876,roughness:.15,metalness:.2,transparent:true,opacity:.26,depthWrite:false});
  ourRoofs=[];const CONC='#747a80',FR='#22272c';
  for(const b of OUR_BOXES){
    const{x0,y0,x1,y1}=b,w=x1-x0,d=y1-y0,cx=(x0+x1)/2,cz=(y0+y1)/2,WALL=11,TOPH=24,B=propBatch();
    B.box('m','#5d6166',w+2,1,d+2,cx,.5,cz,{b:.3});
    for(const[ww,dd,px,pz]of[[w,4,cx,y0+2],[4,d-4,x0+2,y0+4+(d-4)/2],[4,d-4,x1-2,y0+4+(d-4)/2]]){
      B.box('m',CONC,ww,WALL,dd,px,WALL/2,pz,{b:.5,ao:[0,8,.4]});
      const g=new T.Mesh(new T.BoxGeometry(ww-1,TOPH-WALL,dd-1),glass);g.position.set(px,(WALL+TOPH)/2,pz);g.renderOrder=2;scene.add(g);
      B.box('s',FR,ww+.4,1,dd+.4,px,TOPH,pz,{ao:false});B.box('s',FR,ww+.4,1,dd+.4,px,WALL+.4,pz,{ao:false});
    }
    for(const[px,pz]of[[x0+2,y0+2],[x1-2,y0+2],[x0+2,y1-2],[x1-2,y1-2],[cx-9,y0+2],[cx+9,y0+2]])B.box('s',FR,2.2,TOPH,2.2,px,TOPH/2,pz,{b:.3});
    B.flush(scene);
    const R=propBatch();R.box('m','#565b61',w+6,2.4,d+6,cx,TOPH+1.6,cz,{b:.7,ao:false});R.box('m','#454a50',w+2,.5,d+2,cx,TOPH+3,cz,{ao:false});   // its roof, a mesh of its own: it fades while one of ours is inside
    const rm=cloneMat(propMat('m'));rm.transparent=true;rm.opacity=1;const roof=R.flush(scene,{m:rm})[0];ourRoofs.push({roof,b});
  }
}
function addMesh(geo,mat,x,y,z,ry){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);if(ry)m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;scene.add(m);if(meshOwner)(meshOwner.meshes=meshOwner.meshes||[]).push(m);return m;}
// See-through cover (Bryan: "When my players are behind a wall or object, that object should turn translucent. I think Dark
// Descent did this"): a few times a second, anything tall standing between the camera and one of our men fades to
// see-through, and comes back once he's clear. Inside the office building the walls are cut low already.
let meshOwner=null;   // the map object meshObjs is building: addMesh files its meshes under it (o.meshes)
const SEE_H=15,SEE_SKIP=new Set(['gate','tower','wtower','pylon','bridge','gatehouse','gtower','fortwall','pit','relay','void','water','cliff']),fadeObjs=new Set();let seeT=0;
function segHitsBox(ax,ay,az,bx,by,bz,x0,y0,z0,x1,y1,z1){   // does the segment a-b pass through the box? (slabs)
  let t0=0,t1=1;const d=[bx-ax,by-ay,bz-az],o=[ax,ay,az],lo=[x0,y0,z0],hi=[x1,y1,z1];
  for(let k=0;k<3;k++){
    if(Math.abs(d[k])<1e-9){if(o[k]<lo[k]||o[k]>hi[k])return false;continue;}
    let ta=(lo[k]-o[k])/d[k],tb=(hi[k]-o[k])/d[k];if(ta>tb){const q=ta;ta=tb;tb=q;}
    t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1)return false;
  }
  return t1>0&&t0<.97;   // (not the bit right at his feet)
}
function seeThrough(rdt){
  seeT-=rdt;
  if(seeT<=0){
    seeT=.12;const c=camera.position,hit=new Set();
    if(MAPID!=='in')for(const p of(typeof camvOn==='function'&&camvOn()&&camvSee())||players){   // (from a close view only what hides the men picked and the ground the view is on, camview.js)
      if(p.dead||p.offMap||p.carriedBy)continue;const ty=(p.downed?3:p.crawl?2:11)+(p.elev||0);
      for(const o of objs){if(!o.meshes||SEE_SKIP.has(o.kind)||objHeight(o)<SEE_H)continue;if(segHitsBox(c.x,c.y,c.z,p.x,ty,p.y,o.x,0,o.y,o.x+o.w,objHeight(o),o.y+o.h))hit.add(o);}
    }
    for(const o of hit){if(!fadeObjs.has(o)){fadeObjs.add(o);for(const m of o.meshes)if(!m.userData.ownMat){m.material=Array.isArray(m.material)?m.material.map(x=>cloneMat(x)):cloneMat(m.material);m.userData.ownMat=true;}}o.fadeTo=.28;}   // (its own materials, so nothing else fades with it; the data center's block has one per face: a list. Its clone() used to throw, and the throw stopped the frame loop: Bryan's freeze at the watchtower, v108)
    for(const o of fadeObjs)if(!hit.has(o))o.fadeTo=1;
  }
  for(const o of fadeObjs){
    o.fadeA=(o.fadeA??1)+((o.fadeTo??1)-(o.fadeA??1))*Math.min(1,rdt*7);const done=o.fadeTo===1&&o.fadeA>.985;
    for(const m of o.meshes)for(const mt of Array.isArray(m.material)?m.material:[m.material]){mt.opacity=done?1:o.fadeA;mt.transparent=!done;mt.depthWrite=done||o.fadeA>.9;}
    if(done){o.fadeA=1;fadeObjs.delete(o);}
  }
}
const lamps=[   // (front: the data center's front, dark once Level 2's power is cut: darkFront in level2.js)
  {x:310,y:566,h:22,c:0xffa860,i:3.4,d:260,flick:1},
  {x:30,y:560,h:40,c:0xffa860,i:2.8,d:300,pole:1},
  {x:570,y:240,h:40,c:0xffb878,i:2.4,d:300,pole:1},   // the yard's north end, by the canal (the floodlights and the door lamps warmer since v134, the AAA pass: a cold blue or a pale white pool on cold moonlit ground read as nothing)
  {x:560,y:870,h:40,c:0xffa860,i:2.4,d:280,pole:1},
  {x:310,y:410,h:30,c:0xffb878,i:2.4,d:260,lgK:.8},   // (lgK: the door lamps' baked light a fifth less, light.js: low over pale concrete, their pools burnt white)
  {x:150,y:846,h:14,c:0xffc27a,i:1.6,d:150,pole:1},   // the dock, at the pier
  {x:525,y:56,h:30,c:0xffa860,i:2.6,d:280,pole:1},    // the bridge's north end
  {x:640,y:-190,h:40,c:0xffb878,i:2.2,d:280,pole:1},  // the container yard's east block
  {x:495,y:-338,h:30,c:0xffa860,i:2.4,d:240,pole:1,front:1},  // over the front's machine-gun nest
  {x:245,y:-424,h:24,c:0xffb878,i:2.6,d:260,front:1,lgK:.8},          // the data center's doors
  {x:916,y:-560,h:44,c:0xffb878,i:2.2,d:280,pole:1},   // the drawbridge
];
if(DEPOT)lamps.push(   // (v140) the east half: the power station's floodlights and door lamps, the east containers, the east gate, the tower's compound
  {x:1076,y:316,h:32,c:0xffb878,i:2.3,d:260,pole:1,lgK:.8},{x:1494,y:316,h:32,c:0xffb878,i:2.3,d:260,pole:1,lgK:.8},{x:1076,y:814,h:32,c:0xffb878,i:2.3,d:260,pole:1,lgK:.8},{x:1494,y:814,h:32,c:0xffb878,i:2.3,d:260,pole:1,lgK:.8},
  {x:1136,y:500,h:30,c:0xffb878,i:2.6,d:260,pole:1},{x:1280,y:616,h:30,c:0xffb878,i:2.4,d:260,pole:1,lgK:.8},{x:1460,y:538,h:20,c:0xffb878,i:1.8,d:170,lgK:.8},{x:1240,y:646,h:20,c:0xffb878,i:1.8,d:170,lgK:.8},
  {x:1265,y:-192,h:40,c:0xffb878,i:2.2,d:280,pole:1},{x:1000,y:160,h:40,c:0xffa860,i:2.4,d:280,pole:1},{x:1424,y:-196,h:30,c:0xffa860,i:2.4,d:240,pole:1},
  {x:1272,y:-410,h:30,c:0xffa860,i:2.4,d:240,pole:1},{x:1245,y:-600,h:20,c:0xffb878,i:1.8,d:170,lgK:.8},{x:1476,y:-462,h:36,c:0xffb878,i:2.2,d:260,pole:1},{x:830,y:-448,h:40,c:0xffb878,i:2.2,d:280,pole:1});
let hemi,muzzle=[],boomL,jeepLight=null,moon,dinghy,tunnelRoof=null,meshObjs=null,SKY=null;const tunnelRoofs=[];const BEYOND_E=[];const FLOOD_HEADS=[];   // (the floodlights' lamp material: darkFront)   // (meshObjs: set by buildWorld)
// Every light costs every pixel on screen (a phone feels it), so the street lamps share LAMP_POOL lights: each frame the lamps
// nearest the middle of the view get them, the one at the edge of the set fading so nothing pops (lampLights in render)
const LAMP_POOL=6,LAMP_K=1;let lampPool=[];   // (LAMP_K: a trim for the outdoor lamps. What burnt white under them until v129 was the things, whose colours were three times too light; with those put right the lamps keep their strength)   // (the interior has its own pool and lights: interior.js swaps these)
function buildWorld(){
  const corrTex=canvasTex(64,64,(g,w,h)=>{
    for(let x=0;x<w;x+=8){const gr=g.createLinearGradient(x,0,x+8,0);gr.addColorStop(0,'#8e8e8e');gr.addColorStop(.5,'#eeeeee');gr.addColorStop(1,'#8e8e8e');g.fillStyle=gr;g.fillRect(x,0,8,h);}
    {const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.8,'rgba(0,0,0,.08)');gr.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=gr;g.fillRect(0,0,w,h);}   // (since v129: no rust speckle, it read as noise; a little shade toward the ground instead)
  });
  // (since v134, the AAA pass: a container's own paint picture. Two ribs a tile and a tile every 6 units, a rib about 30 cm as on
  //  a real box (corrTex's eight a tile were under a pixel at a phone's zoom, so the bands never showed), the lower third a sixth
  //  darker with the dirt splashed up from the yard (a quarter in the first round: with the weather's own dirt on its lowest metre a box in a lamp's shadow went black at its foot); and the ribs again as slopes, contN, so a lamp beside one lights
  //  one face of each rib and leaves the other: light and dark bands that move with the light, not painted ones)
  const contTex=canvasTex(64,64,(g,w,h)=>{
    for(let x=0;x<w;x+=32){const gr=g.createLinearGradient(x,0,x+32,0);for(const[t,c]of[[0,'#a8a8a8'],[.18,'#c6c6c6'],[.32,'#d6d6d6'],[.5,'#cccccc'],[.68,'#b2b2b2'],[.84,'#a8a8a8'],[1,'#a8a8a8']])gr.addColorStop(t,c);g.fillStyle=gr;g.fillRect(x,0,32,h);}
    {const gr=g.createLinearGradient(0,0,0,h);for(const[t,a]of[[0,0],[.58,0],[.7,.1],[.86,.15],[1,.22]])gr.addColorStop(t,`rgba(28,22,15,${a})`);g.fillStyle=gr;g.fillRect(0,0,w,h);}
    const r=rng(633);for(let i=0;i<14;i++){const x=r()*w,y0=r()*h*.3,L=h*(.2+r()*.5);g.fillStyle=`rgba(0,0,0,${(.03+r()*.05).toFixed(3)})`;g.fillRect(x,y0,1+r()*2.5,L);}   // a few runs of grime
  });
  const contN=(()=>{const c=document.createElement('canvas');c.width=64;c.height=4;const g=c.getContext('2d'),im=g.createImageData(64,4);
    for(let x=0;x<64;x++){const p=(x%32)/32,dh=p<.16?1:p<.34?0:p<.5?-1:p<.66?0:p<.84?0:0,nx=-dh*.55,l=Math.hypot(nx,1);   // a trapezoid rib: up its west flank, along its top, down its east flank, the flat between
      for(let y=0;y<4;y++){const k=(y*64+x)*4;im.data[k]=(nx/l*.5+.5)*255;im.data[k+1]=128;im.data[k+2]=(1/l*.5+.5)*255;im.data[k+3]=255;}}
    g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;})();
  const woodTex=canvasTex(64,64,(g,w,h)=>{
    g.fillStyle='#c9a578';g.fillRect(0,0,w,h);const r=rng(9);
    for(let y=0;y<h;y+=16){g.fillStyle=`rgba(0,0,0,${.05+r()*.14})`;g.fillRect(0,y,w,16);g.fillStyle='rgba(40,25,10,.6)';g.fillRect(0,y,w,1.5);
      for(let i=0;i<5;i++){g.strokeStyle='rgba(90,60,30,.25)';g.beginPath();const yy=y+3+r()*10;g.moveTo(0,yy);g.lineTo(w,yy+r()*2-1);g.stroke();}}
  });
  const hazTex=canvasTex(64,16,(g,w,h)=>{g.fillStyle='#b9b9b2';g.fillRect(0,0,w,h);g.fillStyle='#d9772e';for(let x=-16;x<w+16;x+=16){g.beginPath();g.moveTo(x,h);g.lineTo(x+8,h);g.lineTo(x+16,0);g.lineTo(x+8,0);g.fill();}});
  const linkTex=canvasTex(32,32,(g,w,h)=>{g.strokeStyle='#c8cdd2';g.lineWidth=1.6;g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(w,0);g.lineTo(0,h);g.stroke();});
  drawGround();
  const atex=new T.CanvasTexture(acan);
  const ground=new T.Mesh(new T.PlaneGeometry(W,H-TOP),wetGround(new T.MeshStandardMaterial({map:gtex,roughnessMap:rtex,roughness:1,metalness:.18,alphaMap:atex,alphaTest:.5}),W,H-TOP,34,.12,{x:0,z:H}));
  ground.rotation.x=-Math.PI/2;ground.position.set(W/2,0,(H+TOP)/2);ground.receiveShadow=true;scene.add(ground);
  // the runway's edge lights: small glowing studs along both edges, amber at the ends (they bloom; no real lights)
  {const pts=[];for(let x=30;x<=W-30;x+=60)for(const y of[ROAD.y0+2,ROAD.y1-2])pts.push([x,y,x<60||x>W-60]);
   const geo=new T.BoxGeometry(2.4,1.4,2.4),mk=(col,list)=>{const m=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:col,toneMapped:false}),list.length),o=new T.Object3D();
     list.forEach(([x,y],i)=>{o.position.set(x,.8,y);o.updateMatrix();m.setMatrixAt(i,o.matrix);});scene.add(m);};
   mk(0xcfe2ff,pts.filter(p=>!p[2]));mk(0xffb347,pts.filter(p=>p[2]));}
  // the ground beyond the map: four strips round it (not one big plane under it, so the moat stays bottomless)
  if(typeof edgeWood==='function')edgeWood(scene,{x0:0,y0:TOP,x1:W,y1:H},['n','w','e'],4303,{strips:false,per:2300,lots:true,skip:(x,z)=>(z>-360&&z<-190)||(z>52&&z<152)||(DEPOT&&x>W&&z>-778&&z<-704)});   // (a pine wood beyond the fences, clear of the road's and the canal's ends: terrain.js)
  {const vm=()=>typeof vergeMat==='function'?vergeMat():new T.MeshStandardMaterial({color:0x0e1812,roughness:1}),om=vm(),E=2500;BEYOND_E.length=0;   // (the verge's grass: post.js's vergeMat, since v133)
   for(const[x0,z0,x1,z1]of[[-E,TOP-E,W,TOP],[W,TOP-E,W+E,TOP],[-E,H,W+E,H+E],[-E,TOP,0,H],[W,TOP,W+E,H]]){const cut=x0>=W||z1<=TOP,m=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),cut?vm():om);m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,-.3,(z0+z1)/2);scene.add(m);
     if(cut){m.userData.box=[x0,z0,x1,z1];BEYOND_E.push(m);}}
   if(DEPOT){const far=900,strip=(z0,z1,col,ro)=>{const m=new T.Mesh(new T.PlaneGeometry(far,z1-z0),new T.MeshStandardMaterial({color:col,roughness:ro}));m.rotation.x=-Math.PI/2;m.position.set(W+far/2,-.2,(z0+z1)/2);m.receiveShadow=true;scene.add(m);};   // (v140) the runway road out through the east gate and the rails' ballast, on past the map's edge into the wood
    strip(ROAD.y0,ROAD.y1,0x0b0c0e,.7);strip(-756,-722,0x0f0d0b,1);}}   // (the two east of the map and the one north of it: road.js cuts the lake and the sea out of them once the road east is open, beyondCut; they covered its water till v113, the north one since v115)
  // the sky (since v115): a dome round the camera, dark overhead with a little light low down, so the horizon shows at night where
  // the far water (road.js's, fading into that light) meets it; render keeps it on the camera and lights it with the lightning
  {const tex=canvasTex(8,1024,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);
     for(const[t,c]of[[0,'#070d16'],[.3,'#0a1420'],[.4,'#10202f'],[.45,'#1a2f42'],[.48,'#243c52'],[.497,'#2c475f'],[.5,'#304c66'],[.52,'#213547'],[.56,'#0f1c2a'],[1,'#0c1622']])g.addColorStop(t,c);x.fillStyle=g;x.fillRect(0,0,w,h);});
   tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;SKY=new T.Mesh(new T.SphereGeometry(5000,24,32),new T.MeshBasicMaterial({map:tex,side:T.BackSide,fog:false,depthWrite:false}));SKY.renderOrder=-10;SKY.frustumCulled=false;scene.add(SKY);}
  // the dock: glossy black water running off the map's south-west corner, a wooden pier with bollards, and the dinghy the squad lands in (landing in state.js)
  const water=new T.Mesh(new T.PlaneGeometry(420,330),waterMat({land:[[-1e5,-1e5,1e5,DOCK.quay],[175,-1e5,1e5,1e5]],lap:0,fade:5,foam:.3}));   // (against a quay wall: no beach, little foam)
  water.rotation.x=-Math.PI/2;water.position.set(175-210,.15,DOCK.quay+165);water.receiveShadow=true;water.renderOrder=-1;scene.add(water);
  {const pr=DOCK.pier,wm=texMat(woodTex,1,2,{color:0x4a3a28,roughness:.9});
   addMesh(new T.BoxGeometry(pr.w,1.2,pr.h+4),wm,pr.x+pr.w/2,.6,pr.y+pr.h/2-2);
   for(const sx of[pr.x+1.5,pr.x+pr.w-1.5])for(const sz of[pr.y+8,pr.y+pr.h-2])addMesh(new T.CylinderGeometry(1.4,1.4,6,8),wm,sx,-1.5,sz);
   for(const bx of[30,80,165])addMesh(new T.CylinderGeometry(1.6,2,3,10),new T.MeshStandardMaterial({color:0x2a2e33,roughness:.6,metalness:.5}),bx,1.5,DOCK.quay-3);}
  dinghy=makeDinghy();dinghy.position.set(DOCK.moor.x,.2,DOCK.moor.y);
  // the canal: glossy water, the main bridge (a concrete deck with railings), the sewer pipe in the west (a crawl-sized
  // concrete pipe with low headwalls; it fades while a soldier is inside, see render) and the broken rail bridge (two rails
  // on a twisted girder with gaps)
  {const cw2=CANAL.y1-CANAL.y0,wm=waterMat({land:[[-1e5,-1e5,1e5,CANAL.y0],[-1e5,CANAL.y1,1e5,1e5]],lap:0,fade:5,foam:.25});
   const cv=new T.Mesh(new T.PlaneGeometry(W+400,cw2),wm);cv.rotation.x=-Math.PI/2;cv.position.set(W/2,.15,(CANAL.y0+CANAL.y1)/2);cv.receiveShadow=true;cv.renderOrder=-1;scene.add(cv);CANAL_PLANE=cv;   // (it stops at the shore once the road east is open: road.js's canalEnd)
   const bw=MAINBR.x1-MAINBR.x0,conc=new T.MeshStandardMaterial({color:0x2c2f33,roughness:.9}),rail=new T.MeshStandardMaterial({color:0x121416,roughness:.6,metalness:.5});   // (colours are light here: these were 0x7d7f7a and came out white under the bridge's lamp)
   addMesh(new T.BoxGeometry(bw,2,cw2+14),conc,(MAINBR.x0+MAINBR.x1)/2,1,(CANAL.y0+CANAL.y1)/2);
   {const B=propBatch(),bx=(MAINBR.x0+MAINBR.x1)/2,z0=CANAL.y0-7,L=cw2+14;   // (since v129 the road's lines carry on over the deck: props.js)
    B.box('m','#191c20',40,.12,L,bx,2.06,z0+L/2,{ao:false,top:1});for(const s of[-1,1])B.box('m','#b9bfc6',1.2,.1,L,bx+s*17.6,2.14,z0+L/2,{ao:false,top:1});
    for(let z=z0+3;z<z0+L-8;z+=19)B.box('m','#c29a28',1.5,.1,10,bx,2.14,z+5,{ao:false,top:1});B.flush(scene);}
   addMesh(new T.BoxGeometry(bw+8,8,6),conc,(MAINBR.x0+MAINBR.x1)/2,-3,(CANAL.y0+CANAL.y1)/2);
   for(const TUNNEL of PIPES){const tw=TUNNEL.x1-TUNNEL.x0,tl=TUNNEL.y1-TUNNEL.y0,tx=(TUNNEL.x0+TUNNEL.x1)/2,tz=(TUNNEL.y0+TUNNEL.y1)/2,R=tw/2-.5,cy=R-3.5;   // a crawl-sized pipe, half sunk (one for each: the west's, and since v140 the east's)
    const tc=new T.MeshStandardMaterial({color:0x2a2d31,roughness:.95}),dark=new T.MeshBasicMaterial({color:0x050607});
    addMesh(new T.BoxGeometry(tw-3,.5,tl),new T.MeshStandardMaterial({color:0x26282a,roughness:.9}),tx,.3,tz);         // the wet floor inside
    const pipe=new T.Mesh(new T.CylinderGeometry(R,R,tl,20,1,true),new T.MeshStandardMaterial({color:0x282b2f,roughness:.95,side:T.DoubleSide,transparent:true,opacity:1}));
    pipe.rotation.x=Math.PI/2;pipe.position.set(tx,cy,tz);pipe.castShadow=pipe.receiveShadow=true;scene.add(pipe);if(!tunnelRoof)tunnelRoof=pipe;tunnelRoofs.push({m:pipe,x0:TUNNEL.x0,x1:TUNNEL.x1});
    for(let k=1;k<5;k++){const ring=new T.Mesh(new T.TorusGeometry(R+.4,.7,6,20),tc);ring.position.set(tx,cy,TUNNEL.y0+tl*k/5);scene.add(ring);}   // the joints between pipe sections
    for(const z of[TUNNEL.y0,TUNNEL.y1]){   // the mouths: a low concrete headwall round a dark opening
      const out=z===TUNNEL.y0?-1:1;
      addMesh(new T.BoxGeometry(tw+16,cy+R+3,3),tc,tx,(cy+R+3)/2,z+out*1.5);
      const m=new T.Mesh(new T.CircleGeometry(R-.6,20),dark);m.position.set(tx,cy,z+out*3.1);m.rotation.y=out<0?Math.PI:0;scene.add(m);
    }}
   const rw=RAILBR.x1-RAILBR.x0,steel=new T.MeshStandardMaterial({color:0x3d3a36,roughness:.7,metalness:.5});
   for(let k=0;k<6;k++){if(k===2)continue;const z=CANAL.y0-4+k*(cw2+8)/6;const m=addMesh(new T.BoxGeometry(rw,2,(cw2+8)/6-2),steel,(RAILBR.x0+RAILBR.x1)/2,1+(k===3?-1.2:0),z+(cw2+8)/12);m.rotation.z=k===3?.12:0;}
   for(const x of[RAILBR.x0+8,RAILBR.x1-8])addMesh(new T.BoxGeometry(1.4,1.4,cw2+8),rail,x,2.6,(CANAL.y0+CANAL.y1)/2);
   if(DEPOT){const B=propBatch(),bx=(PLANKBR.x0+PLANKBR.x1)/2,bw=PLANKBR.x1-PLANKBR.x0,z0=CANAL.y0-6,L=cw2+12;   // (v140) the footbridge by the power station: boards on two beams, trestles down into the water, no rails
    for(const sx of[-1,1])B.box('m','#3a2c1e',2.6,2.4,L,bx+sx*(bw/2-6),.3,z0+L/2,{ao:false});
    for(let z=z0+.4,i=0;z<z0+L-3;z+=3.5,i++)B.box('m',i%3?'#5a452e':'#48371f',bw-3+(i*7)%3,.7,3.1,bx+((i*5)%3-1)*.5,1.85,z+1.6,{ao:false,top:1,ry:((i*11)%5-2)*.006});
    for(const z of[z0+L*.3,z0+L*.7])for(const sx of[-1,1])B.box('m','#2e2318',2.2,8,2.2,bx+sx*(bw/2-6),-3,z,{ao:false});
    B.flush(scene);}}

  const wallMat=new T.MeshStandardMaterial({color:new T.Color(WALL_COL.cap).convertSRGBToLinear(),roughness:.74,metalness:.03});   // (the walls themselves are props.js's since v129; this is the roll door's housing, the coping's grey since v134: it faces up into the moon, and in the cladding's pale paint it was a white bar over the door)
  const concrete=new T.MeshStandardMaterial({color:0x2e3135,roughness:.75});
  const darkMetal=new T.MeshStandardMaterial({color:0x14171a,roughness:.42,metalness:.5});   // (since v134, the AAA pass: concrete .75 and wet painted steel .42, .95 and .6 before: one matte answer to the light for everything)
  for(const m of[wallMat,concrete,darkMetal])weather(m);   // (wear: post.js, since v133)
  // every map object by its kind, into the current scene (a function so Level 1's own map can use it: level1.js)
  meshObjs=list=>{
  // (LOW: every crate, pallet, drum and barrier in one mesh a surface, props.js, since v129; since v140 one such lot a region of the
  //  map, mapReg, and the sandbags an instanced mesh a region too, so the camera and the moon's shadow pass skip the regions they
  //  can't see: as one lot a map the wider Depot 9 drew its east half's props and bags from the dock, and its west half's from the station)
  const bagList=[],LOWS={};
  for(const o of list){
    meshOwner=o;o.meshes=null;   // (see-through cover: seeThrough)
    const cx=o.x+o.w/2,cz=o.y+o.h/2,hz=o.w>=o.h,len=hz?o.w:o.h,th=hz?o.h:o.w,ry=hz?0:Math.PI/2;
    const rk=mapReg(cx,cz),LOW=LOWS[rk]||(LOWS[rk]=propBatch());
    const own=(fn,mats)=>{const B=propBatch();fn(B);for(const m of B.flush(scene,mats))(o.meshes=o.meshes||[]).push(m);};   // a prop with meshes of its own (it fades, or burns)
    if(o.kind==='container'){
      // (its colour as paint, since v129: taken as light it came out pastel, and near white under a torch. Since v134 the paint
      //  a quarter greyer as well, sun and salt: royal blue, teal and green boxes read as toys)
      const paint=h=>{const c=new T.Color(h).convertSRGBToLinear(),l=c.r*.2126+c.g*.7152+c.b*.0722;return c.lerp(new T.Color(l,l,l),.28).multiplyScalar(3);},c0=paint(o.col),c1=paint(new T.Color(o.col).offsetHSL(.09,-.05,.06));
      const box=L=>{const g=new T.BoxGeometry(L,26,th),uv=g.attributes.uv;for(let i=8;i<12;i++)uv.setY(i,.88+uv.getY(i)*.1);return g;};   // (the roof takes the picture's top tenth: the dirt is the lower third of the sides', not half the roof's; a band, not one row, or the rib slopes' frame, worked out from how the picture runs across a face, has nothing to go on and the roof came out a noisy grid)
      const cm=c=>weather(texMat(contTex,len/6,1,{color:c,roughness:.58,metalness:.12,normalMap:contN,normalScale:new T.Vector2(.35,.35)}),{sat:1.6});   // (round 1's end: the paint a third lighter (3 from 2.3) and all but no metal in it (.12 from .3: paint over steel answers the light as paint, and the metal's share took a third of its colour away): a box's side the moon doesn't reach stood at sRGB 10 to 28 on a floor at 45 to 110, a black slab in every aisle. wet paint since v134, .62 before: a lamp beside it shows (smoother than .58, or its ribs steeper than .35, and they caught the moon in white stripes with the view turned toward it); rain streaks, grime on the roof, dirt at the foot, the paint faded: post.js's weather, since v133)
      addMesh(box(len),cm(c0),cx,13,cz,ry);
      if(o.stack>1)addMesh(box(len-2),cm(c1),cx,39,cz,ry);   // a second container stacked on top, a different colour
      // (since v127, the look pass: a container reads as one: corner posts and rails in a darker shade of its paint, two doors
      //  with lock rods at one end, a blank end panel at the other. Since v134 all of it one mesh in props.js's steel, its
      //  colours in the vertices (two meshes before, the frame's paint and the rods'), and rust where a box rusts first: the
      //  feet of its corner posts, the bottom rail, the doors' edges)
      {const B=propBatch(),rr=rng(propSeed(o)+41),rod=new T.Color(0x14171a),rust=new T.Color(.075,.034,.016),
         gray=(c,k)=>{const l=c.r*.2126+c.g*.7152+c.b*.0722;return c.clone().lerp(new T.Color(l,l,l),.2).multiplyScalar(k);};
       const along=(a,y,c,w,h,d,col,op)=>{op=Object.assign({lin:true},op);hz?B.box('s',col,w,h,d,cx+a,y,cz+c,op):B.box('s',col,d,h,w,cx+c,y,cz+a,op);};   // a box at `a` along its length, `c` across it
       for(let lv=0;lv<(o.stack||1);lv++){const y0=lv*26,L=len-(lv?2:0),fm=gray(lv?c1:c0,.5);
         for(const sa of[-1,1])for(const sc of[-1,1]){along(sa*(L/2-.6),y0+13,sc*(th/2-.6),1.8,26.4,1.8,fm,{b:.3});          // corner posts
           const rh=lv?1.5+rr()*3:2.5+rr()*5;along(sa*(L/2-.6),y0+rh/2,sc*(th/2-.6),1.95,rh,1.95,rust,{k:.8+rr()*.5});}       // rust up from each post's foot
         for(const sc of[-1,1]){along(0,y0+25.6,sc*(th/2-.5),L,1.2,1.6,fm);along(0,y0+.8,sc*(th/2-.5),L,1.6,1.6,fm);}   // top and bottom rails
         for(const sc of[-1,1])for(let k=0,n=1+(rr()*3|0);k<n;k++){const w=3+rr()*9;along((rr()-.5)*(L-w-4),y0+.8,sc*(th/2-.42),w,1.65,1.66,rust,{k:.7+rr()*.5});}   // rust along the bottom rail
         along(L/2+.3,y0+13,0,.8,24,th-3,fm);                                                                        // the doors' end: the two leaves
         for(const sc of[-1,1])along(L/2+.42,y0+12,sc*(th/2-2.1),.8,20+rr()*4,.9,rust,{k:.75+rr()*.4});along(L/2+.42,y0+1.6,0,.8,1.6,th-4,rust);   // rust along the doors' outer edges and their foot
         along(L/2+.75,y0+13,0,.5,24.4,.5,rod);for(const sc of[-1,1])for(const k of[.2,.36])along(L/2+.85,y0+13,sc*th*k,.45,22,.45,rod);   // their lock rods
         along(-L/2-.3,y0+13,0,.8,24,th-3,fm);}                                                                      // the blank end
       // (renderOrder 1, since v134: the frame is two or three tenths proud of its box, and at a phone's tier the picture's depth
       //  has 16 bits, which from a wide view can't tell them apart: whichever is drawn later wins. Drawn after its box, the frame)
       for(const m of B.flush(scene)){m.renderOrder=1;(o.meshes=o.meshes||[]).push(m);}}
    }else if(o.kind==='wall'){
      own(B=>propWall(B,o,cx,cz,len,th,hz));   // (since v129: cladding with ribs and seams, a footing and a coping, one mesh: props.js)
    }else if(o.kind==='window'){
      own(B=>propSill(B,o,cx,cz,len,th,hz));
      // the glass is broken out (they get shot and climbed through): a few jagged bits left in the frame
      const shardM=new T.MeshStandardMaterial({color:0x9fc4dd,transparent:true,opacity:.32,roughness:.1,metalness:.2,depthWrite:false,side:T.DoubleSide}),rnd=rng(o.x*7+o.y);
      for(let k=0;k<Math.round(len/7);k++){
        const along=-len/2+3+rnd()*(len-6),top=rnd()<.5,hh=2+rnd()*3.2,sh=new T.Mesh(new T.ConeGeometry(1.4+rnd()*1.4,hh,3),shardM);
        sh.scale.z=.18;sh.rotation.z=top?Math.PI:0;sh.position.set(hz?cx+along:cx,top?19-hh/2:9+hh/2,hz?cz:cz+along);sh.rotation.y=ry;scene.add(sh);
      }
    }else if(o.kind==='crate'){propCrate(LOW,o,cx,cz);
    }else if(o.kind==='pallet'){propPallet(LOW,o,cx,cz);
    }else if(o.kind==='barrel'){
      if(o.explosive)own(B=>propBarrel(B,o,cx,cz),{s:cloneMat(propMat('s')),m:cloneMat(propMat('m'))});   // (its own materials: it's blackened when it blows, mission.js's tankExplode)
      else propBarrel(LOW,o,cx,cz);
    }else if(o.kind==='barrier'){propBarrier(LOW,o,cx,cz,len,th,hz);
    }else if(o.kind==='rail'){propRail(LOW,o,cx,cz,len,th,hz);   // a guardrail: a W-beam on posts (half cover)
    }else if(o.kind==='rack'){
      own(B=>o.gen?propGenerator(B,o,cx,cz,len,th,hz):propRack(B,o,cx,cz,len,th,hz));   // (gen: Hollis Station's two generators, level2.js)
    }else if(o.kind==='truck'&&!o.van&&typeof modelPlace==='function'&&modelPlace('delivery',cx,0,cz,Math.PI,{s:[o.w/1.5,o.w/1.5*.8,o.h/3.25],tint:0x4b5236,tintK:.92,worn:true})){
      // (since v128: Kenney's box truck in this truck's paint, its nose to the north: models.js; what follows is the hand-built one, kept for when the model data isn't there)
    }else if(o.kind==='truck'&&!o.van){
      // (since v127: a cargo truck, not a box on wheels: a cab with a windscreen, side windows, a bumper and lamps, a canvas tilt
      //  on hoops over the bed, mudguards, six wheels with hubs; its nose to the north; merged, a mesh a material)
      const B=meshBatch(),paint=new T.MeshStandardMaterial({color:o.col,roughness:.7,metalness:.3}),cabM=new T.MeshStandardMaterial({color:new T.Color(o.col).multiplyScalar(1.2),roughness:.6,metalness:.3}),
        tilt=new T.MeshStandardMaterial({color:new T.Color(o.col).offsetHSL(.02,-.1,-.06),roughness:.95}),glass=new T.MeshStandardMaterial({color:0x0e1a24,roughness:.12,metalness:.7}),tyre=new T.MeshStandardMaterial({color:0x101113,roughness:.9}),
        hub=new T.MeshStandardMaterial({color:0x6c7278,roughness:.5,metalness:.6}),lampM=new T.MeshBasicMaterial({color:0xffe9b0,toneMapped:false}),redM=new T.MeshBasicMaterial({color:0x7a1510,toneMapped:false});
      const w=o.w,L=o.h,z0=o.y,cabL=24,bedL=L-cabL-2;
      B.box(darkMetal,w-10,3,L-4,cx,7,cz);                                              // the chassis
      B.box(cabM,w-4,13,cabL-2,cx,15,z0+cabL/2+1);B.box(cabM,w-6,3,cabL-8,cx,22.6,z0+cabL/2+3);   // the cab and its roof
      B.box(glass,w-8,6,.6,cx,18,z0+1.6);for(const s of[-1,1])B.box(glass,.6,5,9,cx+s*(w/2-1.8),18,z0+cabL/2);   // windscreen, side windows
      B.box(darkMetal,w-2,3,2.4,cx,8,z0+.6);for(const s of[-1,1]){B.box(lampM,4,2.4,.8,cx+s*(w/2-6),11.4,z0+.2);B.box(redM,3,2,.6,cx+s*(w/2-5),10,z0+L-.2);}   // bumper, headlamps, tail lamps
      B.box(paint,w,4,bedL,cx,10.5,z0+cabL+2+bedL/2);for(const s of[-1,1])B.box(paint,1.4,6,bedL,cx+s*(w/2-.7),15.5,z0+cabL+2+bedL/2);B.box(paint,w,6,1.4,cx,15.5,z0+L-.7);   // the bed and its boards
      B.box(tilt,w-1,12,bedL-2,cx,24,z0+cabL+2+bedL/2);B.box(tilt,w-9,3,bedL-2,cx,31,z0+cabL+2+bedL/2);for(let k=0;k<4;k++)B.box(darkMetal,w+.4,.8,.8,cx,30.2,z0+cabL+6+k*(bedL-8)/3);   // the canvas tilt on its hoops
      for(const z of[z0+12,z0+L-12,z0+L-24])for(const s of[-1,1]){const g=new T.CylinderGeometry(5.2,5.2,4.4,14);g.rotateZ(Math.PI/2);B.geo(tyre,g,cx+s*(w/2-1.4),5.2,z);const h=new T.CylinderGeometry(2.4,2.4,4.8,10);h.rotateZ(Math.PI/2);B.geo(hub,h,cx+s*(w/2-1.4),5.2,z);
        B.box(paint,5,1.2,13,cx+s*(w/2-2),11,z);}                                       // wheels, hubs, mudguards
      for(const m of B.flush(scene))(o.meshes=o.meshes||[]).push(m);
    }else if(o.kind==='truck'){
      const body=new T.MeshStandardMaterial({color:o.col,roughness:.7,metalness:.3});
      const cabM=new T.MeshStandardMaterial({color:new T.Color(o.col).multiplyScalar(1.25),roughness:.6,metalness:.3});
      addMesh(new T.BoxGeometry(o.w,20,o.h-26),body,cx,14,o.y+26+(o.h-26)/2);
      addMesh(new T.BoxGeometry(o.w-6,15,22),cabM,cx,11.5,o.y+12);
      const ws=new T.Mesh(new T.BoxGeometry(o.w-10,5,.6),new T.MeshStandardMaterial({color:0x101a22,roughness:.1,metalness:.6}));ws.position.set(cx,15,o.y+1);scene.add(ws);
      const wg=new T.CylinderGeometry(5,5,4,14),wm=new T.MeshStandardMaterial({color:0x111214,roughness:.9});
      for(const z of [o.y+12,o.y+o.h-12,o.y+o.h-24])for(const s of [-1,1]){const w=addMesh(wg,wm,cx+s*(o.w/2-1),5,z);w.rotation.z=Math.PI/2;}
    }else if(o.kind==='sandbag'){
      const n=Math.max(1,Math.round(len/11)),bl=len/n;
      for(let L=0;L<3;L++)for(let i=0;i<n;i++){
        const c=(i+.5)*bl+(L%2?bl*.25:0);if(c>len)continue;
        const lx=-len/2+c;
        bagList.push({x:cx+(hz?lx:0),z:cz+(hz?0:lx),y:1.7+L*3,hz,L:bl/2+.5,D:th/2-(L===2?.9:L===1?.3:0)});   // (a bag's half length along the row, its half depth; the rows narrow a little as they go up)
      }
    }else if(o.kind==='gate'){   // chain-link gate in a steel frame; the wave-two gun jeep knocks it flat (smashGate in hq.js)
      const gg=new T.Group();gg.position.set(cx,0,cz);scene.add(gg);o.mesh=gg;
      const gm=texMat(linkTex,len/6,3,{color:0xb2b8bc,transparent:true,alphaTest:.35,side:T.DoubleSide,roughness:.6,metalness:.6});
      const pl=new T.Mesh(new T.PlaneGeometry(len,17),gm);pl.position.y=9.5;pl.rotation.y=ry;gg.add(pl);
      const rail=new T.BoxGeometry(hz?len:1.2,1.2,hz?1.2:len),post=new T.BoxGeometry(1.2,18,1.2);
      for(const y of[1,17.5]){const m=new T.Mesh(rail,darkMetal);m.position.y=y;m.castShadow=true;gg.add(m);}
      for(const sd of[-1,1]){const m=new T.Mesh(post,darkMetal);m.position.set(hz?sd*len/2:0,9,hz?0:sd*len/2);m.castShadow=true;gg.add(m);}
    }else if(o.kind==='pbwall'){   // (the pillboxes are built in one go: buildPillbox, buildOurBoxes)
    }else if(o.kind==='booth'){   // guard tower: a raised concrete sentry hut with a lit window band
      const conc=new T.MeshStandardMaterial({color:0x7d7f7a,roughness:.95});
      addMesh(new T.BoxGeometry(o.w,12,o.h),conc,cx,6,cz);
      addMesh(new T.BoxGeometry(o.w-4,16,o.h-4),new T.MeshStandardMaterial({color:0x5c6157,roughness:.85}),cx,20,cz);
      const win=new T.Mesh(new T.BoxGeometry(o.w-3.4,4,o.h-3.4),o.dark?new T.MeshStandardMaterial({color:0x101417,roughness:.3,metalness:.4}):new T.MeshBasicMaterial({color:0xffcf8a,toneMapped:false}));win.position.set(cx,23,cz);scene.add(win);   // (dark: an empty one, the road east's)
      addMesh(new T.BoxGeometry(o.w+4,2,o.h+4),darkMetal,cx,29,cz);
    }else if(o.kind==='tower'||o.kind==='wtower'){   // watchtower: four legs, a railed platform, a pitched roof, a ladder and a searchlight down the road
      const wt=o.kind==='wtower',lx=wt?Math.sign(TOWER.ladder.x-TOWER.x):-1,lz=wt?Math.sign(TOWER.ladder.y-TOWER.y):0;   // (its ladder on the side TOWER says, map.js)
      own(B=>propTower(B,o,cx,cz,lx,lz,!wt));   // (since v129: braced legs, a planked deck with rails and a canvas screen, a pitched tin roof, a ladder with rungs, a searchlight: props.js)
      if(!wt){const sl=new T.SpotLight(0xfff1d6,2.4,420,.22,.5,1.1);sl.position.set(cx-6,46,cz+11);sl.target.position.set(CKPT.x,0,CKPT.y+330);scene.add(sl,sl.target);}
    }else if(o.kind==='tank'){   // fuel tank: white cylinder, domed top, a red band, a ladder and a pipe
      const r=o.w/2;
      o.meshes=[addMesh(new T.CylinderGeometry(r,r,30,28),new T.MeshStandardMaterial({color:o.col,roughness:.55,metalness:.35}),cx,15,cz)];   // blackened when it blows (depot.js)
      const top=addMesh(new T.SphereGeometry(r,28,8,0,Math.PI*2,0,Math.PI/2),new T.MeshStandardMaterial({color:o.col,roughness:.55,metalness:.35}),cx,30,cz);top.scale.y=.22;o.meshes.push(top);
      addMesh(new T.CylinderGeometry(r+.15,r+.15,3,28),new T.MeshStandardMaterial({color:0x9c2a1e,roughness:.6}),cx,22,cz);
      addMesh(new T.BoxGeometry(1,30,4),darkMetal,cx,15,cz+r+.6);
      addMesh(new T.BoxGeometry(14,2,2),darkMetal,cx-r-6,3,cz);
    }else if(o.kind==='office'){   // the office / data complex: a long block with a taller central tower, both running off the map's edge
      const winTex=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#474c50';g.fillRect(0,0,w,h);const r=rng(77);
        for(let y=0;y<4;y++)for(let x=0;x<8;x++){const lit=r()<.22;g.fillStyle=lit?(r()<.5?'#f2d9a0':'#b8d6ef'):'#141a1f';g.fillRect(x*16+3,y*16+4,10,8);g.fillStyle='rgba(255,255,255,.06)';g.fillRect(x*16+3,y*16+4,10,2);}
        g.fillStyle='rgba(0,0,0,.25)';for(let y=0;y<4;y++)g.fillRect(0,y*16+14,w,2);});
      const roof=new T.MeshStandardMaterial({color:0x2b2f33,roughness:.9}),side=(len,hgt)=>texMat(winTex,len/128,hgt/64,{roughness:.6,metalness:.25});
      addMesh(new T.BoxGeometry(o.w,90,o.h),[side(o.h,90),side(o.h,90),roof,roof,side(o.w,90),side(o.w,90)],cx,45,cz);
      const Tw=OFFICE.tower;addMesh(new T.BoxGeometry(Tw.w,170,Tw.h),[side(Tw.h,170),side(Tw.h,170),roof,roof,side(Tw.w,170),side(Tw.w,170)],Tw.x+Tw.w/2,85,Tw.y+Tw.h/2);
      const glassD=new T.MeshStandardMaterial({color:0x0c1418,roughness:.15,metalness:.6}),lampM=new T.MeshBasicMaterial({color:0xffe2b0,toneMapped:false}),front=o.y+o.h;
      const D=OFFICE.door;addMesh(new T.BoxGeometry(D.w,24,1.2),glassD,D.x+D.w/2,12,front+.6);                     // the glass atrium doors
      addMesh(new T.BoxGeometry(D.w+50,3,30),concrete,D.x+D.w/2,27,front+15);                                       // canopy on columns
      for(const sx of[-1,-.33,.33,1])addMesh(new T.BoxGeometry(3,26,3),concrete,D.x+D.w/2+sx*(D.w/2+20),13,front+28);
      for(const sx of[-1,1]){const l=new T.Mesh(new T.BoxGeometry(8,1,4),lampM);l.position.set(D.x+D.w/2+sx*28,25.4,front+16);scene.add(l);}
      for(const x of[o.x+40,o.x+o.w-140])addMesh(new T.BoxGeometry(50,26,1.2),texMat(hazTex,3,1,{color:0x9aa0a4,roughness:.6}),x,13,front+.6);   // loading doors
      for(const x of[o.x+170,o.x+470])addMesh(new T.BoxGeometry(14,18,1.2),darkMetal,x,9,front+.6);   // side entrances
      addMesh(new T.BoxGeometry(o.w-8,10,2),new T.MeshStandardMaterial({color:0x2f3438,roughness:.7}),cx,95,front-1);   // parapet
      for(const[x,z]of[[Tw.x+60,Tw.y+Tw.h-60],[Tw.x+Tw.w-60,Tw.y+Tw.h-50]]){const d=addMesh(new T.SphereGeometry(12,16,8,0,TAU,0,Math.PI/2.4),new T.MeshStandardMaterial({color:0xc9ccce,roughness:.5,side:T.DoubleSide}),x,176,z);d.rotation.x=-.9;}
      addMesh(new T.CylinderGeometry(1,1.6,60,6),darkMetal,Tw.x+Tw.w/2,200,Tw.y+Tw.h-40);const tip=new T.Mesh(new T.SphereGeometry(2,8,6),new T.MeshBasicMaterial({color:0xff3020,toneMapped:false}));tip.position.set(Tw.x+Tw.w/2,231,Tw.y+Tw.h-40);scene.add(tip);
      for(const[x,z]of[[o.x+60,front-50],[o.x+o.w-60,front-60],[o.x+o.w-120,front-130]])addMesh(new T.BoxGeometry(30,10,22),new T.MeshStandardMaterial({color:0x6c7277,roughness:.7,metalness:.4}),x,95,z);
    }else if(o.kind==='garage'){   // long garage with roll-up doors facing the road
      addMesh(new T.BoxGeometry(o.w,26,o.h),texMat(corrTex,o.w/7,1,{color:0x5d6468,roughness:.65,metalness:.35}),cx,13,cz);
      addMesh(new T.BoxGeometry(o.w+6,2,o.h+6),darkMetal,cx,27,cz);
      const shutter=canvasTex(32,32,(g,w,h)=>{g.fillStyle='#8c9296';g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.35)';for(let y=0;y<h;y+=4)g.fillRect(0,y,w,1.2);});
      for(let k=0;k<4;k++)addMesh(new T.BoxGeometry(34,19,1),texMat(shutter,1,4,{roughness:.6,metalness:.5}),o.x+22+k*42,9.5,o.y+o.h+.6);
    }else if(o.kind==='dcblock'){   // the data center from outside: a closed block with lit and dark windows, a flat roof and glass front doors (you go in there: interior.js)
      const winTex=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#3f4448';g.fillRect(0,0,w,h);const r=rng(41);
        for(let y=0;y<3;y++)for(let x=0;x<8;x++){const lit=r()<.25;g.fillStyle=lit?(r()<.5?'#e8d3a0':'#a9cbe6'):'#11171c';g.fillRect(x*16+3,y*20+6,10,10);g.fillStyle='rgba(255,255,255,.05)';g.fillRect(x*16+3,y*20+6,10,2);}
        g.fillStyle='rgba(0,0,0,.28)';for(let y=0;y<3;y++)g.fillRect(0,y*20+18,w,2);});
      const roof=new T.MeshStandardMaterial({color:0x24282b,roughness:.9}),side=len=>texMat(winTex,len/96,1,{roughness:.6,metalness:.25});
      addMesh(new T.BoxGeometry(o.w,60,o.h),[side(o.h),side(o.h),roof,roof,side(o.w),side(o.w)],cx,30,cz);
      addMesh(new T.BoxGeometry(o.w+4,3,o.h+4),new T.MeshStandardMaterial({color:0x1a1d1f,roughness:.8}),cx,61,cz);   // roof edge
      const front=o.y+o.h,dx=DC_DOOR.x+DC_DOOR.w/2;
      addMesh(new T.BoxGeometry(DC_DOOR.w,22,1.4),new T.MeshStandardMaterial({color:0x1d2a30,roughness:.1,metalness:.6,emissive:0x0b1a20}),dx,11,front+.7);   // the glass front doors
      addMesh(new T.BoxGeometry(DC_DOOR.w+30,2.5,22),concrete,dx,25,front+11);                                                   // canopy
      for(const sx of[-1,1])addMesh(new T.BoxGeometry(2.4,24,2.4),concrete,dx+sx*(DC_DOOR.w/2+12),12,front+20);
      const strip=new T.Mesh(new T.BoxGeometry(DC_DOOR.w-6,1,3),new T.MeshBasicMaterial({color:0xffe2b0,toneMapped:false}));strip.position.set(dx,23.6,front+6);scene.add(strip);
    }else if(o.kind==='car'&&typeof modelPlace==='function'&&modelPlace('sedan',cx,-1.1,cz,hz?Math.PI/2:0,{s:th/1.5*1.06,tint:0x2e221b,tintK:1,dark:.4,mat:{roughness:.95,metalness:.05},worn:true})){
      // (since v128: a burnt-out saloon, Kenney's model: its paint gone to rust and soot, down on its rims: models.js)
    }else if(o.kind==='car'){   // burnt-out car
      const burnt=new T.MeshStandardMaterial({color:0x1d1b19,roughness:.95,metalness:.2});
      addMesh(new T.BoxGeometry(o.w,7,o.h),burnt,cx,5,cz);addMesh(new T.BoxGeometry(o.w*.5,6,o.h-4),burnt,cx-2,11,cz);
      const wg=new T.CylinderGeometry(3.2,3.2,2.4,10);for(const sx of[-1,1])for(const sz of[-1,1])addMesh(wg,darkMetal,cx+sx*(o.w/2-7),2.6,cz+sz*(o.h/2)).rotation.x=Math.PI/2;
    }else if(o.kind==='gatehouse'){   // the fortress gatehouse: a massive block with a recessed gate and lit slits
      const steel=texMat(corrTex,o.w/9,2,{color:0x4e545a,roughness:.55,metalness:.55});
      addMesh(new T.BoxGeometry(o.w,110,o.h),steel,cx,55,cz);
      addMesh(new T.BoxGeometry(BRIDGE.w+4,64,3),new T.MeshStandardMaterial({color:0x16191b,roughness:.4,metalness:.7}),cx,32,o.y+o.h+1);   // the gate
      addMesh(new T.BoxGeometry(BRIDGE.w+16,8,8),darkMetal,cx,68,o.y+o.h+3);
      const slit=new T.MeshBasicMaterial({color:0xffc98a,toneMapped:false});for(let k=-2;k<=2;k++){const m=new T.Mesh(new T.BoxGeometry(6,2.4,.6),slit);m.position.set(cx+k*24,92,o.y+o.h+.4);scene.add(m);}
      for(let k=-3;k<=3;k++)addMesh(new T.BoxGeometry(14,10,o.h),steel,cx+k*23,115,cz);   // battlements
    }else if(o.kind==='gtower'){   // the great towers either side of the gate
      addMesh(new T.CylinderGeometry(o.w/2+6,o.w/2+9,130,24),texMat(corrTex,14,2,{color:0x4a5056,roughness:.55,metalness:.55}),cx,65,cz);
      addMesh(new T.CylinderGeometry(o.w/2+10,o.w/2+10,8,24),darkMetal,cx,134,cz);
      const band=new T.Mesh(new T.CylinderGeometry(o.w/2+6.4,o.w/2+6.4,2.4,24,1,true),new T.MeshBasicMaterial({color:0xffc98a,toneMapped:false,side:T.DoubleSide}));band.position.set(cx,112,cz);scene.add(band);
      {const from=new T.Vector3(cx,136,cz+o.h/2),to=new T.Vector3(850,0,-420),dir=to.clone().sub(from),L=dir.length(),R=L*.2;dir.normalize();   // searchlight beams onto the approach: a glowing cone and a pool of light, no real light (cheaper)
       const beamM=new T.MeshBasicMaterial({color:0xdfe9ff,transparent:true,opacity:.07,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
       const cg=new T.ConeGeometry(R,L,20,1,true);cg.translate(0,-L/2,0);const beam=new T.Mesh(cg,beamM);beam.position.copy(from);beam.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),dir);scene.add(beam);
       const pool=new T.Mesh(new T.CircleGeometry(R,24),new T.MeshBasicMaterial({color:0xdfe9ff,transparent:true,opacity:.1,blending:T.AdditiveBlending,depthWrite:false}));pool.rotation.x=-Math.PI/2;pool.position.set(to.x,.6,to.z);scene.add(pool);}
    }else if(o.kind==='bridge'){   // the drawbridge, raised: a steel deck standing up at the moat's edge, leaning back on its hinge
      const deck=canvasTex(64,128,(g,w,h)=>{g.fillStyle='#55595c';g.fillRect(0,0,w,h);g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=2;for(let y=0;y<h;y+=16){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
        g.fillStyle='rgba(222,186,70,.7)';for(let y=4;y<h;y+=24)g.fillRect(w/2-1.5,y,3,12);g.fillStyle='rgba(255,255,255,.05)';g.fillRect(0,0,6,h);g.fillRect(w-6,0,6,h);});
      const grp=new T.Group();grp.position.set(cx,0,o.y+o.h);grp.rotation.x=-.12;scene.add(grp);BRIDGE.grp=grp;   // lowered by setBridge (mission.js)
      const slab=new T.Mesh(new T.BoxGeometry(o.w,BRIDGE.len,4),[darkMetal,darkMetal,darkMetal,darkMetal,texMat(deck,1,1,{roughness:.7,metalness:.5}),darkMetal]);slab.position.set(0,BRIDGE.len/2,-2);slab.castShadow=true;grp.add(slab);
      for(const y of[12,34,56]){const gd=new T.Mesh(new T.BoxGeometry(o.w+2,3,3),darkMetal);gd.position.set(0,y,-5);grp.add(gd);}
    }else if(o.kind==='pylon'){   // lifting tower with a counterweight and a warning light; cables to the raised deck
      addMesh(new T.BoxGeometry(o.w,70,o.h),darkMetal,cx,35,cz);addMesh(new T.BoxGeometry(o.w+4,10,o.h+6),new T.MeshStandardMaterial({color:0x3d4246,roughness:.6,metalness:.5}),cx,52,cz);
      const wl=new T.Mesh(new T.SphereGeometry(1.4,8,6),new T.MeshBasicMaterial({color:0xffb030,toneMapped:false}));wl.position.set(cx,71.5,cz);scene.add(wl);
      const side=cx<BRIDGE.x+BRIDGE.w/2?-1:1,tx=BRIDGE.x+BRIDGE.w/2+side*(BRIDGE.w/2-3),ty=Math.cos(.12)*BRIDGE.len,tz=BRIDGE.y-Math.sin(.12)*BRIDGE.len-2;
      const dx=tx-cx,dy=ty-66,dz=tz-cz,len=Math.hypot(dx,dy,dz),cab=addMesh(new T.CylinderGeometry(.35,.35,len,5),darkMetal,(cx+tx)/2,(66+ty)/2,(cz+tz)/2);
      cab.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/len,dy/len,dz/len));
    }else if(o.kind==='panel'){   // the drawbridge control panel: a pedestal, a screen, a big red button (glows when pressed, power off)
      addMesh(new T.BoxGeometry(o.w,12,o.h),new T.MeshStandardMaterial({color:0x4a5155,roughness:.6,metalness:.5}),cx,6,cz);
      addMesh(new T.BoxGeometry(o.w-2,5,1),new T.MeshStandardMaterial({color:0x0b1216,roughness:.2,metalness:.4}),cx,10,cz+o.h/2+.3);
      const b=new T.Mesh(new T.CylinderGeometry(1.6,1.6,1.2,12),new T.MeshStandardMaterial({color:0x7a1510,emissive:0x000000,roughness:.4}));b.position.set(cx,12.6,cz);scene.add(b);PANEL.button=b;
    }else if(o.kind==='desk'){   // office desk with a monitor
      own(B=>propDesk(B,o,cx,cz));
    }else if(o.kind==='xfmr'){   // Level 2's transformer: a ribbed steel tank on a plinth, cooling fins down its long sides, three insulators on top
      own(B=>propXfmr(B,o,cx,cz));
    }else if(o.kind==='ctank'){   // Level 2's cooling tank: a pale steel drum, two bands, a pipe off its top
      own(B=>propCtank(B,o,cx,cz));
    }else if(o.kind==='console'){   // Level 2's generator panel: a steel desk of switches and dials, screens above, a big red lever
      own(B=>propConsole(B,o,cx,cz));
      const lv=new T.Mesh(new T.BoxGeometry(1,5,1),new T.MeshStandardMaterial({color:0x5a0f0a,roughness:.4}));lv.position.set(cx+o.w/2-4,12.5,cz+1);scene.add(lv);o.lever=lv;
    }else if(o.kind==='core'){   // the server core: a glowing cabinet bank, the sabotage target
      addMesh(new T.BoxGeometry(o.w,18,o.h),new T.MeshStandardMaterial({color:0x1d2328,roughness:.4,metalness:.6}),cx,9,cz);
      const glow=new T.Mesh(new T.BoxGeometry(o.w+.4,3,o.h+.4),new T.MeshStandardMaterial({color:0x0b2a36,emissive:0x0a5a7a,emissiveIntensity:1.4,roughness:.3}));glow.position.set(cx,14,cz);scene.add(glow);o.mesh=glow;
    }else if(o.kind==='relay'){   // Level 1's radio relay (level1.js): a lattice mast with dishes, a blinking red light on top, its equipment cabinet
      const grp=new T.Group();grp.position.set(cx,0,cz);scene.add(grp);o.mesh=grp;const H1=72;   // (the group buckles when it's brought down: level1.js's relayDown)
      {const B=propBatch();propRelayMast(B,H1);B.flush(grp);}{const B=propBatch();propRelayBase(B,cx,cz);B.flush(scene);}   // (since v129: a braced lattice, a work platform, dishes and panels, a plinth, its cabinet: props.js)
      const li=new T.Mesh(new T.SphereGeometry(1.3,10,8),new T.MeshBasicMaterial({color:0xff2a1a,toneMapped:false}));li.position.set(0,H1+1.4,0);grp.add(li);o.light=li;
      const led=new T.Mesh(new T.BoxGeometry(5,1,.3),new T.MeshBasicMaterial({color:0x37e08a,toneMapped:false}));led.position.set(cx+15,10.6,cz+7.7);scene.add(led);o.led=led;
    }else if(o.kind==='fence'){
      const fm=texMat(linkTex,len/6,3,{color:0x9aa2a8,transparent:true,alphaTest:.35,side:T.DoubleSide,roughness:.6,metalness:.6});
      const pl=new T.Mesh(new T.PlaneGeometry(len,18),fm);pl.position.set(cx,9,cz);pl.rotation.y=ry;scene.add(pl);o.fencePl=pl;   // (the east fence's piece across the road comes out when the road east opens: road.js)
      own(B=>propFence(B,o,cx,cz,len,th,hz));   // (posts with caps and feet, a top and a bottom rail: props.js)
    }else if(typeof depotMesh==='function')depotMesh(o,cx,cz,len,th,ry,hz);   // (Depot 9's kinds: depot.js)
  }
  meshOwner=null;
  for(const k in LOWS)LOWS[k].flush(scene);
  // sandbags as one instanced mesh (since v129 a stuffed bag's shape in burlap's colours, each a little askew: props.js; they
  // were pale flattened balls)
  if(!bagList.length)return;
  const bagMat=weather(new T.MeshStandardMaterial({color:0xffffff,roughness:.96}),{s:1/22,sat:.5});   // (burlap's weave and the damp in it: post.js's weather)
  const m4=new T.Matrix4(),q=new T.Quaternion(),e3=new T.Euler(),pv=new T.Vector3(),sv=new T.Vector3(),col=new T.Color(),br=rng(21),G0=sandbagGeo(),BY={};
  // (each bag's place and colour in the list's order, as before, so no bag changed; then into its region's mesh)
  bagList.forEach(b=>{pv.set(b.x+(br()-.5)*.7,b.y,b.z+(br()-.5)*.7);e3.set((br()-.5)*.08,(b.hz?0:Math.PI/2)+(br()-.5)*.2,(br()-.5)*.08);q.setFromEuler(e3);sv.set(b.L,1.75+br()*.25,b.D);m4.compose(pv,q,sv);
    const k=mapReg(b.x,b.z);(BY[k]=BY[k]||[]).push({m:m4.clone(),c:sandbagCol(col,br).clone(),b});});
  for(const k in BY){const L=BY[k],g=G0.clone(),bags=new T.InstancedMesh(g,bagMat,L.length);let cx=0,cy=0,cz=0,rr=0;
    L.forEach((e,i)=>{bags.setMatrixAt(i,e.m);bags.setColorAt(i,e.c);cx+=e.b.x;cy+=e.b.y;cz+=e.b.z;});cx/=L.length;cy/=L.length;cz/=L.length;
    for(const e of L)rr=Math.max(rr,Math.hypot(e.b.x-cx,e.b.y-cy,e.b.z-cz)+Math.max(e.b.L,e.b.D)*1.6+2);
    g.boundingSphere=new T.Sphere(new T.Vector3(cx,cy,cz),rr);bags.frustumCulled=true;   // (an InstancedMesh is never culled by itself: a sphere round this region's own bags)
    bags.castShadow=bags.receiveShadow=true;scene.add(bags);}
  };
  buildPillbox();buildOurBoxes();
  meshObjs(objs);
  // the fortress wall (a giant ring, mostly beyond the map) and the moat: walls dropping away into darkness (the ground has a hole cut for it)
  if(!DEPOT){const F=FORT,wallM=texMat(corrTex,F.r0*TAU/11,3,{color:0x51575d,roughness:.55,metalness:.55});
   addMesh(new T.CylinderGeometry(F.r0,F.r0,96,160,1,true),wallM,F.cx,48,F.cy);
   addMesh(new T.TorusGeometry(F.r0,3,6,160),darkMetal,F.cx,96,F.cy).rotation.x=Math.PI/2;
   for(let k=-6;k<=6;k++){if(Math.abs(k)<2)continue;const a=Math.PI/2+k*.075,x=F.cx+Math.cos(a)*(F.r0+4),z=F.cy+Math.sin(a)*(F.r0+4);   // buttresses along the visible stretch
     addMesh(new T.BoxGeometry(16,100,14),texMat(corrTex,2,2,{color:0x464c52,roughness:.6,metalness:.5}),x,50,z,-a+Math.PI/2);}
   const shade=(geo)=>{const p=geo.attributes.position,c=[];for(let i=0;i<p.count;i++){const t=Math.pow((p.getY(i)+300)/600,3);c.push(.42*t,.44*t,.46*t);}geo.setAttribute('color',new T.Float32BufferAttribute(c,3));return geo;};
   const pitM=o=>new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:o});
   const outerW=new T.Mesh(shade(new T.CylinderGeometry(F.r1,F.r1,600,180,16,true)),pitM(T.BackSide));outerW.position.set(F.cx,-300,F.cy);scene.add(outerW);
   const innerW=new T.Mesh(shade(new T.CylinderGeometry(F.r0,F.r0,600,180,16,true)),pitM(T.FrontSide));innerW.position.set(F.cx,-300,F.cy);scene.add(innerW);}
  // roll door housing over the south door, door frame posts
  addMesh(new T.BoxGeometry(100,5,6),wallMat,310,21.5,555);
  // decoration: the checkpoint's striped boom barrier across the road
  for(const d of decor){
    if(d.kind==='wire'){const B=propBatch();propWire(B,d);B.flush(scene);continue;}   // coiled razor wire on stakes, one mesh since v129 (a draw call a coil before: 57 of them)
    if(d.kind==='flood'){   // floodlight mast with a bank of lamps aimed at the approach (glow only, no extra light)
      {const B=propBatch();propFloodMast(B,d);B.flush(scene);}
      const lm=new T.MeshBasicMaterial({color:0xfff3d6,toneMapped:false});FLOOD_HEADS.push({material:lm});for(const o of[-4,0,4]){const m=new T.Mesh(new T.BoxGeometry(3.2,2.4,.3),lm);m.position.set(d.x+o,43.5,d.y+2.2);m.rotation.x=-.5;scene.add(m);}
      continue;}
    const ax=d.dir==='x';   // the arm runs along x (across a north-south road) or along y
    addMesh(new T.BoxGeometry(3,11,3),darkMetal,ax?d.x-2:d.x,5.5,ax?d.y:d.y-2);
    addMesh(new T.BoxGeometry(ax?5:4,4,ax?4:5),darkMetal,ax?d.x-5:d.x,9,ax?d.y:d.y-5);
    const pv=new T.Group();pv.position.set(d.x,9,d.y);scene.add(pv);d.arm=pv;   // the arm swings up on this pivot once the checkpoint is taken (depot.js)
    const arm=new T.Mesh(new T.BoxGeometry(ax?d.len:1.4,1.4,ax?1.4:d.len),texMat(hazTex,d.len/12,1,{color:0xffd0c8,roughness:.6}));arm.position.set(ax?d.len/2:0,0,ax?0:d.len/2);arm.castShadow=true;pv.add(arm);
  }

  // lights
  hemi=new T.HemisphereLight(NIGHT.sky,NIGHT.gnd,NIGHT.hemi);hemi.userData.base=NIGHT.hemi;scene.add(hemi);   // a moonlit night (NIGHT, above)
  moon=new T.DirectionalLight(NIGHT.moon,NIGHT.moonK);moon.position.set(FIT.w/2+NIGHT.mx,NIGHT.my,FIT.h/2+NIGHT.mz);moon.target.position.set(FIT.w/2,0,FIT.h/2);   // follows the camera (render)
  const phone=matchMedia('(pointer:coarse)').matches;moon.castShadow=true;moon.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);   // a smaller shadow map on phones
  Object.assign(moon.shadow.camera,{left:-620,right:620,top:620,bottom:-620,near:50,far:1900});moon.shadow.bias=-0.0008;moon.shadow.radius=NIGHT.soft;
  scene.add(moon,moon.target);
  for(const L of lamps){   // the lamp heads and poles; their light comes from the shared pool (lampLights)
    const hd=new T.Mesh(new T.BoxGeometry(6,2,4),new T.MeshBasicMaterial({color:L.c,toneMapped:false}));hd.position.set(L.x,L.h+1.6,L.y);scene.add(hd);L.head=hd;lampGlow(L,scene);
    if(L.pole)propLampPole(L,scene);   // (a base, a tapered pole, a hood over the head: props.js)
  }
  if(typeof mistField==='function')mistField(scene,{x0:0,y0:TOP,x1:W,y1:H},lamps,4313);   // (thin ground mist, lit by the lamps it lies under: post.js, since v133)
  const nPool=typeof lgPoolN==='function'?lgPoolN():LAMP_POOL;   // (two with the baked lamp light, light.js since v134: only the flickering lamp needs a real one)
  for(let k=0;k<nPool;k++){const p=new T.PointLight(0xffffff,0,100,1.4);scene.add(p);lampPool.push(p);}
  for(let k=0;k<2;k++){const m=new T.PointLight(0xffcf8a,0,95,2);scene.add(m);muzzle.push(m);}
  boomL=new T.PointLight(0xffa050,0,280,1.6);scene.add(boomL);
  if(typeof lgGrid==='function'){for(const L of LG_EMERG.out)lgEmergHead(L,scene);if(typeof lgEmergGlow==='function')lgEmergGlow(LG_EMERG.out,scene);   // the lamps' light baked, with the battery lights over the depot's and the warehouse's doors that come on when the power's cut (depDark)
    const G=lgGrid(scene,'out',{x0:0,y0:TOP,x1:W,y1:H},objs,lamps.concat(LG_EMERG.out),4,{moon,hemi});if(G){lgPrep(G,LG_EMERG.out);lgPrewarm(scene);}}   // (both states made now: Depot 9's power goes off when the squad shuts the station's panel down, sites.js's pwrCut through depot.js's depDark, and comes back if their repair team gets there; until v139 it was always played dark, and until the second round that state was baked as the mission started)
  // (no jeep headlights while the jeep is out: every light, even switched off, costs every pixel)
  if(DEPOT&&typeof siteBuild==='function')siteBuild();   // (v140: the power line's pylons, the mast's searchlight: sites.js)
}

/* soldiers: built and animated in figure.js (Bryan's stylized squad) */
function makeSoldier(u){return makeFigure(u);}
// the reinforcement gun jeep: open tub, hood, wheels, roll bar, and a pintle machine gun on a turret ring at the back.
// Front is +z (it drives south). The turret group turns to follow the gunner's aim.
function makeJeep(){
  const g=new T.Group(),body=new T.MeshStandardMaterial({color:0x4b513b,roughness:.75,metalness:.3}),dark=new T.MeshStandardMaterial({color:0x1b1e1b,roughness:.7,metalness:.45});
  const part=(geo,mat,x,y,z,par=g)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;par.add(m);return m;};
  part(new T.BoxGeometry(22,6,44),body,0,7,0);
  part(new T.BoxGeometry(21,3,13),body,0,11.2,15.5);
  part(new T.BoxGeometry(20,6,.8),dark,0,13.5,8.6);
  part(new T.BoxGeometry(22,1.2,3),dark,0,8,22.3);
  const wg=new T.CylinderGeometry(5,5,4,14),wm=new T.MeshStandardMaterial({color:0x111214,roughness:.9});
  for(const z of[-14,14])for(const s of[-1,1])part(wg,wm,s*11.5,5,z).rotation.z=Math.PI/2;
  for(const s of[-1,1])part(new T.BoxGeometry(1,9,1),dark,s*10,14.5,-2);
  part(new T.BoxGeometry(21,1,1),dark,0,19,-2);
  const tur=new T.Group();tur.position.set(0,13,-8);g.add(tur);
  part(new T.TorusGeometry(5,.6,6,18),dark,0,0,0,tur).rotation.x=Math.PI/2;
  part(new T.CylinderGeometry(.7,.7,4,6),dark,0,2,0,tur);
  part(new T.BoxGeometry(16,1.5,1.5),dark,7,4.5,0,tur);
  part(new T.BoxGeometry(4,2.4,2.2),dark,1,4.5,0,tur);
  part(new T.BoxGeometry(1,5,8),body,4,5,0,tur);
  const lamp=new T.MeshBasicMaterial({color:0xfff1d6,toneMapped:false});
  for(const s of[-1,1])part(new T.BoxGeometry(3,2,.6),lamp,s*7,9.5,22.2);
  scene.add(g);return{g,tur};
}
// the enemy tank: hull, tracks with road wheels, a turret with a long gun (m.tur, turned to aim) and a pintle machine gun
// on top for its exposed gunner (m.mg). Front is +z, like the jeep.
function makeTank(){
  const g=new T.Group(),hull=new T.MeshStandardMaterial({color:0x3d4332,roughness:.8,metalness:.35}),dark=new T.MeshStandardMaterial({color:0x17191a,roughness:.75,metalness:.4});
  const part=(geo,mat,x,y,z,par=g)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;par.add(m);return m;};
  for(const s of[-1,1]){part(new T.BoxGeometry(7,8,54),dark,s*12,4.5,0);for(let k=-2;k<=2;k++)part(new T.CylinderGeometry(3.2,3.2,7.4,12),dark,s*12,3.4,k*10).rotation.z=Math.PI/2;}
  part(new T.BoxGeometry(18,7,50),hull,0,9,0);
  const glacis=part(new T.BoxGeometry(18,2,10),hull,0,11.2,22);glacis.rotation.x=-.35;
  const tur=new T.Group();tur.position.set(0,12.5,-3);g.add(tur);
  part(new T.BoxGeometry(17,6,20),hull,0,3,0,tur);
  part(new T.CylinderGeometry(1.3,1.6,30,10),dark,0,3.4,24,tur).rotation.x=Math.PI/2;
  part(new T.CylinderGeometry(2,2,4,10),dark,0,3.4,10.5,tur).rotation.x=Math.PI/2;
  const mg=new T.Group();mg.position.set(-4,6,-3);tur.add(mg);
  part(new T.CylinderGeometry(.6,.6,3,6),dark,0,1.5,0,mg);part(new T.BoxGeometry(1.2,1.2,9),dark,0,3,3,mg);
  scene.add(g);return{g,tur,mg};
}
// the squad's inflatable boat: two grey tubes meeting at a raised bow, a wooden floor, an outboard motor. Bow is -z (north).
// Level 1's helicopter. Since v132 (Bryan, after v131: "Helicopter looks choppy and really shitty") a model of our own: a
// twin-engine utility transport built by a script in Blender (tools/models/heli: the hull lofted from cross-sections, the
// shading in its creases baked into its vertex colours; js/heli-data.js, read through models.js), in dark olive, its cabin
// doors slid back, on wheels. Its origin as the old one's: the middle of the cabin doors, 13.4 above the ground under its wheels;
// nose to +z, +x its left. At speed the blades are a blur: a faint disc with four smears and a dull yellow ring where the tips
// run (the solid blades at 4 turns a second jumped 26 degrees a frame); the tail rotor the same. Blacked out but for its
// position lights (red left, green right, white tail), two red beacons and a dim green cabin. No lamp of its own: a light
// added to a scene makes every material compile again, a hitch as it came and as it went. Under it, while it's low, its
// downwash on the ground (two rings of spray torn outward: heliSpin puts them into the scene it's flying in).
// level1.js flies it (heliPose) and turns its rotors (heliSpin); heliGone takes it away. makeHeliBlocks is the old one, the
// fallback when the model's data isn't there.
let HELI_ART=null;
function heliArt(){
  if(HELI_ART)return HELI_ART;
  const N=256,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
  const mk=f=>{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N),m=N/2;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i-m+.5)/m,y=(j-m+.5)/m,o=f(Math.hypot(x,y),Math.atan2(y,x)),k=(j*N+i)*4;im.data[k]=o[0];im.data[k+1]=o[1];im.data[k+2]=o[2];im.data[k+3]=o[3]*255;}
    g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;};
  const disc=mk((r,a)=>{if(r>=1||r<.06)return[0,0,0,0];const veil=ss(.06,.2,r)*(1-ss(.94,1,r))*(.05+.17*Math.pow(Math.abs(Math.cos(a*2)),12)),tip=Math.exp(-Math.pow((r-.968)/.012,2))*.3,s=veil+tip||1;
    return[(120*veil+205*tip)/s,(128*veil+172*tip)/s,(136*veil+78*tip)/s,Math.min(1,veil+tip)];});
  const r=rng(77),ph=[r()*TAU,r()*TAU,r()*TAU,r()*TAU];
  const wash=mk((q,a)=>{if(q>=1)return[0,0,0,0];const ring=ss(.2,.55,q)*(1-ss(.62,1,q)),n=.5+.2*Math.sin(a*7+ph[0]+q*5)+.16*Math.sin(a*13+ph[1]-q*9)+.12*Math.sin(a*29+ph[2]+q*14)+.08*Math.sin(a*47+ph[3]);return[196,206,212,ring*clamp(n,0,1)*.42];});
  const env=nightEnv(),lite={},basic=o=>new T.MeshBasicMaterial(o);
  return HELI_ART={
    body:new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.1,envMap:env,envMapIntensity:.3}),
    glass:new T.MeshStandardMaterial({color:0x28323c,roughness:.08,metalness:1,envMap:env,envMapIntensity:1.2}),
    disc:basic({map:disc,transparent:true,depthWrite:false,side:T.DoubleSide}),
    wash:[0,1].map(()=>basic({map:wash,transparent:true,depthWrite:false,opacity:0})),
    cabin:basic({color:0x2c8a5c,transparent:true,opacity:.13,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),
    lite:c=>lite[c]||(lite[c]=basic({color:c,toneMapped:false}))};
}
function makeHeli(){
  const P=typeof modelParts==='function'&&modelParts('heli');if(!P)return makeHeliBlocks();
  const A=heliArt(),D=MODEL_DATA.heli,S=10,OY=-13.4,OZ=-11.9,g=new T.Group(),by=n=>P.find(p=>p.n===n);
  const at=(o,v)=>{o.position.set(v[0]*S,v[1]*S+OY,v[2]*S+OZ);return o;};
  const put=(n,mat,par)=>{const p=by(n),m=new T.Mesh(p.g,mat);m.scale.setScalar(S);if(par)par.add(m);else g.add(at(m,p.p));m.castShadow=true;return m;};
  put('body',A.body);put('glass',A.glass);
  const rotor=at(new T.Group(),D.hub);g.add(rotor);
  const hub=put('hub',A.body,rotor),blades=put('blades',A.body,rotor);blades.visible=false;
  const disc=new T.Mesh(new T.CircleGeometry(D.R*S,48),A.disc);disc.rotation.x=-Math.PI/2;disc.position.y=1.4;disc.renderOrder=4;rotor.add(disc);
  const tail=put('tail',A.body),ca=D.cant*Math.PI/180,tax=new T.Vector3(-Math.cos(ca),-Math.sin(ca),0);   // (its axle: out to its right and a little up, as it's canted)
  const tdisc=new T.Mesh(new T.CircleGeometry(15,24),A.disc);tdisc.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),tax);at(tdisc,D.tr).position.addScaledVector(tax,1.3);tdisc.renderOrder=4;g.add(tdisc);
  const L=(c,x,y,z,r=.85)=>{const m=at(new T.Mesh(new T.SphereGeometry(r,8,6),A.lite(c)),[x,y,z]);g.add(m);return m;};
  L(0xff2a1a,1.1,1.72,2.3);L(0x2aff6a,-1.1,1.72,2.3);L(0xe8eeff,0,1.6,-7.0,.6);
  const beacon=L(0xff3020,0,3.5,-7.72,1),strobe=L(0xff3020,0,.4,.5,1);
  const cab=at(new T.Mesh(new T.BoxGeometry(19.5,12,17.5),A.cabin),[0,1.28,1.19]);g.add(cab);
  const wash=A.wash.map(m=>{const w=new T.Mesh(new T.PlaneGeometry(230,230),m);w.rotation.x=-Math.PI/2;w.renderOrder=1;w.visible=false;return w;});
  scene.add(g);g.userData={hub,blades,disc,tail,tdisc,tax,beacon,strobe,wash};return g;
}
function heliSpin(m,dt,t){   // its rotors, its lights and its downwash, every tick it's flying
  const ud=m.userData;
  if(!ud.hub){ud.rotor.rotation.y+=dt*15;ud.tr.rotation.x+=dt*42;ud.strobe.visible=Math.sin(t*9)>.85;ud.beacon.visible=Math.sin(t*5)>.2;return;}   // (the old model)
  ud.hub.rotation.y+=dt*27;ud.disc.rotation.z-=dt*2.3;ud.tail.rotateOnAxis(ud.tax,dt*80);ud.tdisc.rotateZ(dt*3.1);
  ud.beacon.visible=(t*1.3)%1<.13;ud.strobe.visible=(t*1.3+.5)%1<.13;
  const sc=m.parent,k=clamp(1-(m.position.y-22)/75,0,1);   // (the wash: strongest when it's low)
  ud.wash.forEach((w,i)=>{if(w.parent!==sc){if(w.parent)w.parent.remove(w);if(sc)sc.add(w);}
    const p=(t*(i?.41:.55)+i*.5)%1;w.visible=k>.02;w.position.set(m.position.x,.5+i*.06,m.position.z);w.rotation.z+=dt*(i?-.9:1.3);w.scale.setScalar(.72+.5*p);w.material.opacity=k*(1-p)*Math.min(1,p*5);});
}
function heliGone(m){if(!m)return;for(const w of m.userData.wash||[])if(w.parent)w.parent.remove(w);if(m.parent)m.parent.remove(m);}
// The old one (until v131), kept as the fallback: a utility helicopter in olive drab, nose to +z: the cabin with its doors open, the
// cockpit glass, the tail boom, fin and tail rotor, skids, a two-blade main rotor with a faint blur disc, and its lights
// (red and green on the sides, a white strobe on the tail, a red beacon on top). Rotors and lights are animated by level1.js.
function makeHeliBlocks(){
  const g=new T.Group(),body=new T.MeshStandardMaterial({color:0x3b4132,roughness:.68,metalness:.25}),dark=new T.MeshStandardMaterial({color:0x14171a,roughness:.6,metalness:.4}),
    glass=new T.MeshStandardMaterial({color:0x16242e,roughness:.12,metalness:.7}),inside=new T.MeshStandardMaterial({color:0x0b0d0f,roughness:.9});
  const part=(geo,mat,x,y,z,par=g)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;par.add(m);return m;};
  // (since v128, "The vehicles too": a rounded fuselage in place of the box, a belly, sliding doors' rails, a rounded engine cowl
  //  with an exhaust, a tapered boom with a stabiliser's end plates, four blades on a hub, skids with upturned toes)
  const fus=part(new T.SphereGeometry(1,20,14),body,0,.5,3);fus.scale.set(10.2,8.6,23);              // the cabin
  part(new T.BoxGeometry(15,3,30),body,0,-6.6,2);                                 // its flat belly
  for(const sx of[-1,1]){part(new T.BoxGeometry(.5,8.6,15),inside,sx*9.75,-.2,3);part(new T.BoxGeometry(.7,.7,19),dark,sx*9.9,4.6,3);}   // its doors, open: dark inside, a rail over each
  const nose=part(new T.SphereGeometry(10,16,12),body,0,-.8,20);nose.scale.set(.93,.74,1.1);
  const cg=part(new T.SphereGeometry(9.6,16,12,0,TAU,0,Math.PI*.56),glass,0,1,21.5);cg.scale.set(.97,.8,1.12);cg.rotation.x=-.42;   // the cockpit glass
  const cowl=part(new T.CylinderGeometry(5.2,6.4,24,14),body,0,9.2,-3);cowl.rotation.x=Math.PI/2;cowl.scale.set(1.25,1,.8);   // the engine cowl on the roof
  const ex=part(new T.CylinderGeometry(1.5,1.5,6,8),dark,3.4,10,-17);ex.rotation.x=Math.PI/2-.3;
  const boom=part(new T.CylinderGeometry(2.2,4.2,62,10),body,0,3.5,-48);boom.rotation.x=Math.PI/2;
  part(new T.BoxGeometry(1.4,15,9),body,0,10,-77).rotation.x=-.25;               // the fin
  part(new T.BoxGeometry(18,1,5),body,0,4,-64);for(const sx of[-1,1])part(new T.BoxGeometry(.8,6,5.4),body,sx*9,4,-64);   // the tail plane and its end plates
  const tr=new T.Group();tr.position.set(1.4,12,-79);g.add(tr);for(let k=0;k<2;k++){const b=part(new T.BoxGeometry(.3,13,1.6),dark,0,0,0,tr);b.rotation.x=k*Math.PI/2;}
  for(const sx of[-1,1]){part(new T.CylinderGeometry(.9,.9,50,8),dark,sx*11,-12.5,1).rotation.x=Math.PI/2;   // the skids, their upturned toes and their struts
    part(new T.CylinderGeometry(.9,.9,7,8),dark,sx*11,-10.8,28.4).rotation.x=Math.PI/2-.55;
    for(const z of[-10,14])part(new T.BoxGeometry(1.2,6.4,1.4),dark,sx*9.6,-9.4,z).rotation.z=sx*.35;}
  part(new T.CylinderGeometry(1.3,1.6,6,8),dark,0,14,0);                          // the mast
  const rotor=new T.Group();rotor.position.set(0,17.5,0);g.add(rotor);
  for(let k=0;k<2;k++){const b=part(new T.BoxGeometry(148,.5,4.6),dark,0,0,0,rotor);b.rotation.y=k*Math.PI/2;}part(new T.CylinderGeometry(3,3,1.6,12),dark,0,0,0,rotor);   // four blades and their hub
  const disc=new T.Mesh(new T.CircleGeometry(74,40),new T.MeshBasicMaterial({color:0x8a949c,transparent:true,opacity:.07,depthWrite:false,side:T.DoubleSide}));disc.rotation.x=-Math.PI/2;disc.position.y=17.4;g.add(disc);
  const L=(c,x,y,z,r=.9)=>{const m=new T.Mesh(new T.SphereGeometry(r,8,6),new T.MeshBasicMaterial({color:c,toneMapped:false}));m.position.set(x,y,z);g.add(m);return m;};
  L(0xff2a1a,-9.8,2,8);L(0x2aff6a,9.8,2,8);const strobe=L(0xffffff,0,17,-80,1.1),beacon=L(0xff3020,0,12.6,-8,1.1);
  scene.add(g);g.userData={rotor,tr,strobe,beacon,disc};return g;   // (its landing light went in v132: a light added to a scene makes every material compile again)
}
function makeDinghy(){
  // (since v128, "The vehicles too": a rigid inflatable big enough for the four: one collar round a pointed bow, a rubbing strake,
  //  a deck with slats, a transom and an outboard with its tiller, a fuel can, a bow line. Its origin and seats as before.)
  const g=new T.Group(),S=(c,r,m)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m||0}),tube=S(0x1b2024,.6,.05),strake=S(0x3d4347,.7),dark=S(0x0c0e10,.5,.5),deck=S(0x23282c,.9),slat=S(0x4a3c2c,.9);
  const part=(geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m;};
  const P=[[-7.9,3,19],[-8.2,3,6],[-7.6,3.2,-7],[-4.6,3.7,-15.4],[0,4.1,-18.6],[4.6,3.7,-15.4],[7.6,3.2,-7],[8.2,3,6],[7.9,3,19]].map(p=>new T.Vector3(p[0],p[1],p[2]));
  const cv=new T.CatmullRomCurve3(P,false,'catmullrom',.4),col=part(new T.TubeGeometry(cv,44,3,10,false),tube,0,0,0);
  const st=part(col.geometry,strake,0,2.25,0);st.scale.set(1.035,.26,1.02);                    // the rubbing strake round its widest
  for(const s of[-1,1]){const cap=part(new T.SphereGeometry(3,10,8),tube,s*7.9,3,19);cap.scale.set(1,1,1.5);}   // the collar's two tails
  const sh=new T.Shape();cv.getPoints(30).forEach((p,k)=>k?sh.lineTo(p.x,p.z):sh.moveTo(p.x,p.z));sh.closePath();
  const fl=part(new T.ShapeGeometry(sh),deck,0,1.1,0);fl.rotation.x=Math.PI/2;fl.material.side=T.DoubleSide;
  for(let z=-9;z<=15;z+=4)part(new T.BoxGeometry(10.4,.3,2.6),slat,0,1.3,z);                    // the deck's slats
  part(new T.BoxGeometry(11,6,1.3),strake,0,3.6,18.2);                                         // the transom
  const cowl=part(new T.SphereGeometry(2.4,10,8),dark,0,8.6,20.6);cowl.scale.set(.9,1.05,1.3);  // the outboard: its cowl, leg, a pale band, the tiller
  part(new T.BoxGeometry(1.4,8.4,2),dark,0,3.4,20.6);part(new T.BoxGeometry(2.3,.7,3.3),strake,0,7.2,20.6);
  const til=part(new T.CylinderGeometry(.35,.35,6,6),dark,-1.2,7.9,16.6);til.rotation.x=Math.PI/2;til.rotation.z=.18;
  part(new T.BoxGeometry(3,3.6,4.2),S(0x5a1a12,.7),-3.4,3.1,14.6);                              // a fuel can
  const ring=part(new T.TorusGeometry(1.1,.25,6,10),dark,0,5.4,-20.9);ring.rotation.x=.5;       // the bow line's ring
  scene.add(g);return g;
}
function syncUnits(t){
  if(typeof figInkFrame==='function')figInkFrame();
  for(const u of units){
    const m=u.m;if(!m)continue;
    const pk=peekOf(u);u.lx+=((pk?pk.x-u.x:0)-u.lx)*.25;u.ly+=((pk?pk.y-u.y:0)-u.ly)*.25;  // step out to the lean spot and back
    m.g.position.set(u.x+u.lx,(u.elev||0)+stairElev(u.x,u.y)+(groundH&&!u.afloat?groundH(u.x+u.lx,u.y+u.ly):0),u.y+u.ly);m.g.rotation.y=-u.ang;   // (on the office stairs: up or down with the steps, interior.js)
    m.g.visible=!u.gone&&!u.inHeli&&!u.away&&!offFloor(u)&&((u.side==='P'&&u.seat!=='driver')||u.vis||(u.dead&&u.seen)||(!!u.gunner&&u.side==='P')||(u.side==='C'&&!!(u.detained||u.crew)));   // (a detained scientist is always with the squad: office.js; the Headquarters' crew are ours: base.js)   // our jeep gunner is always in plain view (an enemy machine gunner only once seen); riders sit visible, the driver is hidden
    if(u.mon){monPose(u,t);continue;}   // (monsters.js)
    if(u.dog){dogPose(u,t);continue;}   // (hunt.js)
    if(u.veh){truckPose(u);continue;}   // the gun truck (mission.js)
    const lying=u.downed||u.dead||simT<(u.stunT||0),cr=!lying&&u.crawl;
    if(m.fig){if(u.carriedBy)figCarried(u,m);figRefresh(u);figAnimate(u,m);}
    m.ring.visible=!u.dead&&!u.carriedBy;m.ring.material.opacity=u.downed?.35:m.person&&u.side!=='P'?.45:.85;
    if(m.spot)m.spot.intensity=lying||cr?0:MAPID==='tun'||l4In()?4.4:MAPID==='in'?(DEPOT?.4:2.6):1.05;   // no torch while lying or crawling (brighter in the pitch-black tunnel: tunnel.js; dim in the lab's own white light. Outdoors 1.05 since v129: v127 meant to turn it down from 2.6 and only changed the value it's made with, which this line overwrote every frame, so four torches on one wall still burnt it white)
    if(m.beam)m.beam.visible=!(lying||cr)&&!(MAPID==='in'&&DEPOT);   // (no beam to see in the lab's white light: four of them drawn over a pale floor were one white blob)
  }
  for(const s of extraFigs)if(s.m&&s.m.g.parent){s.m.g.position.set(s.x,s.elev||0,s.y);s.m.g.rotation.y=-s.ang;figAnimate(s,s.m);}   // (Level 1's wounded scout)
}
// a lamp's light in the wet air (since v127, the look pass): a soft cone from its head down to a pool on the ground, drawn
// additively so it glows through the bloom; hidden while the lamp's off (lampLights). One shared gradient, a material a colour.
let LAMP_GLOW_TEX=null;const LAMP_GLOW_MAT=new Map();
function lampGlow(L,sc){
  if(!LAMP_GLOW_TEX){const c=document.createElement('canvas');c.width=4;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,128);
    g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.25,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,4,128);LAMP_GLOW_TEX=new T.CanvasTexture(c);}
  if(!LAMP_GLOW_MAT.has(L.c))LAMP_GLOW_MAT.set(L.c,new T.MeshBasicMaterial({map:LAMP_GLOW_TEX,color:L.c,transparent:true,opacity:.09,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false,fog:false}));
  const h=L.h+1,m=new T.Mesh(new T.ConeGeometry(h*.85,h,20,1,true),LAMP_GLOW_MAT.get(L.c));m.position.set(L.x,h/2,L.y);m.renderOrder=2;(sc||scene).add(m);L.glow=m;
}
function lampLights(now){   // hand the pooled lights to the lamps nearest the view's centre
  for(const L of lamps){if(L.glow)L.glow.visible=(!L.off||L.lgBlink)&&!L.fire;if(L.flame&&!reduced){const t=now||0;L.flame.scale.set(1+Math.sin(t*9+L.x)*.1,1+Math.sin(t*13.3)*.2+Math.sin(t*5.1)*.09,1+Math.cos(t*7.7)*.1);L.flame.rotation.y=t*1.3;}}   // (a fire's flames flicker: props.js's propFlame)
  const lg=scene&&scene.userData.lg&&typeof LG!=='undefined'&&LG.on,n=lampPool.length;   // (a map with its lamps baked, light.js: the pool is only for the lamps that aren't, the fires and a flickering one, and any lamp put on the map after its grid was made: L.lgG marks the baked ones)
  const by=lamps.filter(L=>(!L.floor||L.floor===curFloor)&&!(lg&&L.lgG&&!L.flick&&!L.fire)).map(L=>({L,d:hyp(L.x-camT.x,L.y-camT.z)})).sort((a,b)=>a.d-b.d),edge=by[n]?by[n].d:1e9;
  lampPool.forEach((p,k)=>{const q=by[k];if(!q){p.intensity=0;return;}const L=q.L;let i=L.off?0:L.i*clamp((edge-q.d)/80,0,1);   /* (off: Level 2's lamps once the power's cut, the data center's front after it) */
    if(L.flick&&!reduced){const f=Math.sin(now*13.1)+Math.sin(now*7.3);if(f>1.85)i*=.3;}
    p.color.setHex(L.c);p.intensity=i*(MAPID==='out'||MAPID==='l1'||MAPID==='l2'?LAMP_K:1);p.distance=L.d;p.position.set(L.x,L.h,L.y);});
}
let shakeK=0;
function shake(k){if(!reduced)shakeK=Math.min(1.2,Math.max(shakeK,k*(timeScale()<1?.4:1)));}   // blasts and machine guns nearby (muted in slow-mo)
const MUZZLE_NEAR=.3;   // (v135: in the draft views a man's own muzzle light, 1.3 m up a metre from his chest, burnt him white this close)
function render(rdt,now){
  updateCamera();syncUnits(now);if(typeof crPoolsFrame==='function')crPoolsFrame();seeThrough(rdt);   // (monsters out of sight: their slots hidden, creatures.js)
  if(shakeK>.002){const a=shakeK*4;camera.position.x+=(Math.random()-.5)*a;camera.position.y+=(Math.random()-.5)*a*.6;camera.position.z+=(Math.random()-.5)*a;camera.updateMatrixWorld();shakeK=Math.max(0,shakeK-rdt*3);}
  if(typeof camvFrame==='function')camvFrame();   // (a close view's sky and team rings, camview.js)
  if(SKY&&SKY.parent===scene){SKY.position.copy(camera.position);SKY.material.color.setScalar(1+storm*2.2);}   // (the sky round the camera, the horizon at eye level; brighter in a flash)
  for(const R of tunnelRoofs){const m=R.m.material,inside=players.some(p=>alive(p)&&p.x>=R.x0&&p.x<=R.x1&&hideAt(p.x,p.y));m.opacity+=((inside?.22:1)-m.opacity)*Math.min(1,rdt*8);m.depthWrite=m.opacity>.95;}   // see your men in a sewer pipe (each pipe by itself since v140)
  for(const{roof,b}of ourRoofs){const m=roof.material,inside=players.some(p=>alive(p)&&p.x>b.x0&&p.x<b.x1&&p.y>b.y0&&p.y<b.y1);m.opacity+=((inside?.15:1)-m.opacity)*Math.min(1,rdt*8);m.depthWrite=m.opacity>.95;}   // see your men in our pillboxes
  if(dinghy){dinghy.rotation.z=reduced?0:Math.sin(now*1.7)*.035;dinghy.rotation.x=reduced?0:Math.sin(now*1.1)*.02;}   // bobbing on the water
  if(moon){moon.position.set(camT.x+NIGHT.mx,NIGHT.my,camT.z+NIGHT.mz);moon.target.position.set(camT.x,0,camT.z);shadowBox();}   // the shadow box follows the view: the map is bigger than one shadow map (no moon indoors); its size by what's in the picture, since v140
  lampLights(now);if(!reduced&&now>0)WATER_U.uT.value=now;if(typeof mistFrame==='function'){mistFrame(now);wearFrame();}   // (the water's ripple drifts: post.js)
  hemi.intensity=(hemi.userData.base??.24)+storm*1.6+(MAPID==='in'?Math.max(0,2.2-zoom)*.16:MAPID==='tun'?Math.max(0,2.2-zoom)*.05:l4In()?Math.max(0,2.2-zoom)*(curFloor==='PL'?.1:.07):0);   // inside: more ambient light zoomed out, where the pooled lamps can't reach every room (the tunnel only a little: pitch black, road.js)
  const fl=flashes.slice(-2);
  for(let k=0;k<2;k++){const m=muzzle[k],f=fl[k];if(f){m.position.set(f.x,13+gndH(f.x,f.y),f.y);m.intensity=(MAPID==='in'||MAPID==='tun'?6:4.5)*(1-f.t/.07)*(typeof camvOn==='function'&&camvOn()?MUZZLE_NEAR:1);}else m.intensity=0;}   // muzzle flashes light the scene up (most of all indoors)
  const b=booms[booms.length-1];if(b){boomL.position.set(b.x,18+gndH(b.x,b.y),b.y);boomL.intensity=7*(1-b.t/.6);}else boomL.intensity=0;
  if(MAPID==='dd'&&typeof ddFrame==='function')ddFrame(rdt,now);   // (D-Day: its sea, sky, boats, gibs and the day going by, dday.js)
  fxFrame();postRender(scene,camera);   // (post.js: bloom, the grade, vignette, grain; or straight to the screen)
  drawOverlay(rdt,now);
}
