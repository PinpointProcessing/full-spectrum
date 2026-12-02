// The realism proof: Kilo Relay's yard with free realistic (CC0, Poly Haven) models and textures dropped into our renderer, beside
// how it looks today. It changes nothing in the game: everything is swapped in the running page.  node real.js OUT [PORT] [W H DPR]
// (ONLY=fire,gate for some of the cameras; SKIP_BEFORE=1 for the after shots alone)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
// It needs, under SP (a scratch folder, not the repo): harness.js (the tests' harness), three128/ (npm pack three@0.128.0, for
// examples/js/loaders/GLTFLoader.js) and ph/ (fetch.py's downloads, then proc.sh's ph/glb).
const SP=process.env.SP||'/tmp/claude-0/-home-user-full-spectrum/06534f05-c23e-508f-8c0c-c1774a77e081/scratchpad';
const {serve,open}=require(process.env.HARNESS||SP+'/harness.js');
const OUT=process.argv[2],PORT=+process.argv[3]||9790,W=+process.argv[4]||1100,H=+process.argv[5]||680,DPR=+process.argv[6]||1.5;fs.mkdirSync(OUT,{recursive:true});
const PH=SP+'/ph',MIME={'.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png'};
const CAMS={fire:[262,372,5.2,.3,.22],yard:[340,440,2.5,0,0],verge:[150,235,3.4,.55,.3],gate:[372,610,3.4,-.35,.18]};

// ---- runs in the page ----
async function realise(){
  const T=THREE,U=10,loader=new T.GLTFLoader(),tl=new T.TextureLoader(),env=typeof nightEnv==='function'?nightEnv():null,R=rng(77);
  const SETS=new Set(['rock_moss_set_01','grass_medium_01','grass_medium_02','grass_bermuda_01','fern_02','shrub_02','shrub_03','weed_plant_02','nettle_plant']);
  const fix=(m,leafy)=>{if(m.map){m.map.encoding=T.sRGBEncoding;m.map.anisotropy=4;}
    if(leafy||m.transparent||m.alphaTest>0){m.transparent=false;m.alphaTest=.4;m.depthWrite=true;m.side=T.DoubleSide;}
    if(env){m.envMap=env;m.envMapIntensity=.5;}m.needsUpdate=true;return m;};
  const norm=parts=>{const b=new T.Box3();for(const p of parts){p.geo.computeBoundingBox();b.union(p.geo.boundingBox);}const c=b.getCenter(new T.Vector3());
    for(const p of parts)p.geo.translate(-c.x,-b.min.y,-c.z);const s=b.getSize(new T.Vector3());return{parts,size:[s.x,s.y,s.z]};};
  const load=name=>new Promise((res,rej)=>loader.load('/__ph/glb/'+name+'.glb',g=>{g.scene.updateMatrixWorld(true);const parts=[];const leafy=/grass|fern|shrub|weed|nettle|tree/.test(name);
    g.scene.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry.clone();geo.applyMatrix4(o.matrixWorld);geo.scale(U,U,U);parts.push({geo,mat:fix(o.material,leafy&&!/trunk|bark|^island_tree_02$/.test(o.material.name))});});
    res(SETS.has(name)?parts.map(p=>norm([p])):[norm(parts)]);},undefined,e=>rej(new Error(name+': '+(e&&(e.message||e.type)||e)))));
  const NAMES=['Barrel_01','Barrel_02','barrel_03','barrel_stove','wooden_crate_01','wooden_crate_02','old_military_crate','wooden_military_crate','concrete_road_barrier','old_tyre','metal_jerrycan','propane_tank','street_lamp_01','utility_box_01','portable_generator',
    'island_tree_02','shrub_02','shrub_03','shrub_04','fern_02','weed_plant_02','nettle_plant','grass_medium_01','grass_medium_02','rock_moss_set_01','tree_stump_01'];
  const A={};for(const n of NAMES)A[n]=await load(n);
  const tex=(p,srgb,rep)=>new Promise(res=>tl.load('/__ph/t/'+p,t=>{t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=8;if(rep)t.repeat.set(rep[0],rep[1]);res(t);}));
  const info={sizes:Object.fromEntries(Object.entries(A).map(([k,v])=>[k,v.map(m=>m.size.map(x=>+x.toFixed(1)))])),placed:{}};

  // ---- instances, gathered per model part and drawn as one instanced mesh each ----
  const grp=new T.Group();grp.name='real';scene.add(grp);const bins=new Map();
  const add=(model,t)=>{for(const p of model.parts){let b=bins.get(p);if(!b)bins.set(p,b=[]);b.push(t);}};
  const count=(k,n=1)=>{info.placed[k]=(info.placed[k]||0)+n;};

  // ---- what's ours to hide: the low batch (crates, drums, the pallet, lamp posts) and the block pines ----
  const owned=new Set();for(const o of objs){for(const m of o.meshes||[])owned.add(m);if(o.mesh)owned.add(o.mesh);}
  const pm=['m','s','g','e'].map(c=>propMat(c));let hid=0;
  for(const m of scene.children)if(m.isMesh&&!m.isInstancedMesh&&!owned.has(m)&&pm.includes(m.material)&&m.geometry.attributes.color){m.visible=false;hid++;}
  const strips=[];scene.traverse(o=>{if(o.isInstancedMesh&&o.parent&&o.parent!==scene&&o.parent.isGroup&&o.parent!==grp)o.visible=false;
    if(o.isMesh&&!o.isInstancedMesh&&o.parent&&o.parent.isGroup&&o.parent!==scene&&o.material&&o.material.color&&o.material.color.getHex()===0x0e1812)strips.push(o);});
  info.hid=hid;info.strips=strips.length;
  // (the pallet's ours, rebuilt: there's no free scanned one)
  {const B=propBatch();for(const o of objs)if(o.kind==='pallet')propPallet(B,o,o.x+o.w/2,o.y+o.h/2);B.flush(scene);}

  // ---- crates: a neat stack of real crates at one scale filling each crate's footprint and height ----
  const CR=['wooden_military_crate','old_military_crate','wooden_crate_01','wooden_crate_02'];let ci=0;
  for(const o of objs){if(o.kind!=='crate')continue;const fw=o.w,fd=o.h,Hh=objHeight(o),cx=o.x+o.w/2,cz=o.y+o.h/2;let best=null;
    for(const name of[CR[ci%CR.length],CR[(ci+1)%CR.length]]){const M=A[name][0],[sx,sy,sz]=M.size;
      for(const yaw of[0,1])for(let nx=1;nx<=3;nx++)for(let nz=1;nz<=3;nz++)for(let ny=1;ny<=3;ny++){const ax=yaw?sz:sx,az=yaw?sx:sz,u=(fw/(nx*ax)+fd/(nz*az)+Hh/(ny*sy))/3;
        const err=Math.abs(nx*ax*u-fw)/fw+Math.abs(nz*az*u-fd)/fd+Math.abs(ny*sy*u-Hh)/Hh+(u<1.15?(1.15-u)*2:u>2.1?(u-2.1)*2:0)+nx*ny*nz*.03;
        if(!best||err<best.err)best={err,name,yaw,nx,ny,nz,u,ax,az,sy};}}
    const b=best,M=A[b.name][0];ci++;
    for(let iy=0;iy<b.ny;iy++)for(let ix=0;ix<b.nx;ix++)for(let iz=0;iz<b.nz;iz++){if(iy===b.ny-1&&b.ny>1&&b.nx*b.nz>1&&R()<.3)continue;   // (a gap on top now and then)
      add(M,{x:cx+(ix-(b.nx-1)/2)*b.ax*b.u+(R()-.5)*.5,y:iy*b.sy*b.u,z:cz+(iz-(b.nz-1)/2)*b.az*b.u+(R()-.5)*.5,ry:(b.yaw?Math.PI/2:0)+(R()-.5)*.07+(R()<.5?Math.PI:0),s:b.u*.985});count('crate');}
    if(R()<.7){const j=A.metal_jerrycan[0];add(j,{x:cx+fw/2+2.5,z:cz+(R()-.5)*fd*.6,ry:R()*6.3,s:1.25});count('jerrycan');}}
  // ---- drums: three real ones to a footprint; the fire barrel a drum stove ----
  const DR=['Barrel_01','Barrel_02','barrel_03'];
  for(const o of objs){if(o.kind!=='barrel')continue;const cx=o.x+o.w/2,cz=o.y+o.h/2,r=Math.min(o.w,o.h)/2;
    if(o.fire){const M=A.barrel_stove[0],s=1.45;add(M,{x:cx,z:cz,ry:R()*6.3,s});count('stove');info.stoveH=M.size[1]*s;continue;}
    const a0=R()*6.3,s=1.22;for(let k=0;k<3;k++){const M=A[DR[(k+((cx*7)|0))%3]][0],a=a0+k*2.094;add(M,{x:cx+Math.cos(a)*r*.52,z:cz+Math.sin(a)*r*.52,ry:R()*6.3,s:s*(.97+R()*.06)});count('drum');}
    if(R()<.6){const t=A.old_tyre[0];add(t,{x:cx+Math.cos(a0+1)*r*1.5,z:cz+Math.sin(a0+1)*r*1.5,y:.2,rx:Math.PI/2,ry:R()*6.3,s:1.2});count('tyre');}}
  // ---- lamp posts ----
  for(const L of lamps){if(L.fire||!L.h||L.h<30)continue;const M=A.street_lamp_01[0],s=(L.h+6)/M.size[1];add(M,{x:L.x,z:L.y,ry:(((L.x*3+L.y)|0)%4)*Math.PI/2,s});count('lamp');}
  // ---- a little yard dressing by walls: a utility box, a generator, a propane tank ----
  {const walls=objs.filter(o=>o.kind==='wall'&&o.w>40).slice(0,3);const D=[A.utility_box_01[0],A.portable_generator[0],A.propane_tank[0]];
    walls.forEach((w,i)=>{const M=D[i%3],s=i%3===2?1.5:1.6;const x=w.x+w.w*(.25+.4*R()),z=w.y+w.h+M.size[2]*s/2+1.2;if(isFree(x,z,3)||true){add(M,{x,z,ry:Math.PI,s});count('dressing');}});}

  // ---- the verge beyond the fences: trees, shrubs, ferns, weeds, grass, stones ----
  const B0={x0:L1B.x0,y0:L1B.y0,x1:L1B.x1,y1:862};
  const band=(d0,d1)=>{const side=R();let x,z;const d=d0+R()*(d1-d0);
    if(side<.46){x=B0.x0-120+R()*(B0.x1-B0.x0+240);z=B0.y0-d;}else if(side<.73){x=B0.x0-d;z=B0.y0-60+R()*(B0.y1-B0.y0+40);}else{x=B0.x1+d;z=B0.y0-60+R()*(B0.y1-B0.y0+40);}return[x,z];};
  const tree=A.island_tree_02[0];for(let k=0;k<16;k++){const[x,z]=band(34,250);add(tree,{x,z,ry:R()*6.3,s:2.3+R()*1.5,cast:1});count('tree');}
  const shr=[...A.shrub_02,...A.shrub_04,...A.shrub_03];for(let k=0;k<64;k++){const[x,z]=band(6,170);const M=shr[(R()*shr.length)|0],want=14+R()*14;add(M,{x,z,ry:R()*6.3,s:want/Math.max(M.size[0],M.size[1],M.size[2])});count('shrub');}
  const low=[...A.fern_02,...A.weed_plant_02,...A.nettle_plant];for(let k=0;k<110;k++){const[x,z]=band(2,120);const M=low[(R()*low.length)|0],want=6+R()*7;add(M,{x,z,ry:R()*6.3,s:want/Math.max(M.size[0],M.size[1],M.size[2])});count('fern');}
  const gr=[...A.grass_medium_01,...A.grass_medium_02];
  for(let k=0;k<2600&&(info.placed.grass||0)<760;k++){const[x,z]=band(0,78);if(vn2(x/46,z/46,5)<.47)continue;const M=gr[(R()*gr.length)|0],want=8+R()*8;add(M,{x,z,ry:R()*6.3,s:want/Math.max(M.size[1],.6)});count('grass');}
  // (weeds and grass along the foot of every fence inside, where nobody walks)
  for(const o of objs){if(o.kind!=='fence')continue;const len=Math.max(o.w,o.h),hz=o.w>=o.h;for(let k=0;k<len/7;k++){const t=R(),off=(R()<.5?-1:1)*(1.5+R()*3);
    const x=hz?o.x+t*o.w:o.x+o.w/2+off,z=hz?o.y+o.h/2+off:o.y+t*o.h;const M=(R()<.75?gr:low)[(R()*(R()<.75?gr.length:low.length))|0];if(!M)continue;add(M,{x,z,ry:R()*6.3,s:(4+R()*4)/Math.max(M.size[1],.5)});count('fenceweed');}}
  const rocks=A.rock_moss_set_01;for(let k=0;k<14;k++){const[x,z]=band(8,200);const M=rocks[(R()*rocks.length)|0];add(M,{x,z,ry:R()*6.3,s:.55+R()*.8,cast:1});count('rock');}
  for(let k=0;k<4;k++){const[x,z]=band(20,160);add(A.tree_stump_01[0],{x,z,ry:R()*6.3,s:1.1});count('stump');}

  // ---- draw them ----
  const M4=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),S=new T.Vector3();let tris=0,meshes=0;
  for(const[p,list]of bins){const im=new T.InstancedMesh(p.geo,p.mat,list.length);
    list.forEach((t,i)=>{E.set(t.rx||0,t.ry||0,t.rz||0,'YXZ');Q.setFromEuler(E);P.set(t.x,t.y||0,t.z);S.setScalar(t.s);M4.compose(P,Q,S);im.setMatrixAt(i,M4);});
    im.castShadow=p.mat.alphaTest>0?false:true;im.receiveShadow=true;im.frustumCulled=false;grp.add(im);meshes++;tris+=(p.geo.index?p.geo.index.count:p.geo.attributes.position.count)/3*list.length;}
  // (leaves throw shadows too: their own depth material with the cut-out)
  grp.traverse(o=>{if(o.isInstancedMesh&&o.material.alphaTest>0&&/tree|shrub/.test(o.material.name||'')){o.castShadow=true;o.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:o.material.map,alphaTest:.4});}});
  info.meshes=meshes;info.tris=Math.round(tris);

  // ---- the ground: real asphalt under our painted markings; a forest floor beyond the fences ----
  const gm=scene.children.find(m=>m.isMesh&&m.material&&m.material.map&&m.material.map.isCanvasTexture&&renderer.properties.get(m.material).uniforms&&renderer.properties.get(m.material).uniforms.uDetRep);
  if(gm){const old=renderer.properties.get(gm.material).uniforms.uDetRep.value,w=old.x*34,h=old.y*34,tile=42;
    const[da,dn,dr]=await Promise.all([tex('asphalt_02/diff.jpg',false),tex('asphalt_02/nor.jpg',false),tex('asphalt_02/rough.jpg',false)]);
    // the detail albedo's mean, so the painted colours keep their brightness
    const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.drawImage(da.image,0,0,32,32);const px=g.getImageData(0,0,32,32).data;let mean=0;for(let i=0;i<px.length;i+=4)mean+=Math.pow((px[i]+px[i+1]+px[i+2])/765,2.2);mean/=px.length/4;
    const Uu={uDetN:{value:dn},uDetA:{value:da},uDetR:{value:dr},uDetRep:{value:new T.Vector2(w/tile,h/tile)},uDetK:{value:1.15},uDetM:{value:1/mean}};
    const m2=gm.material.clone();m2.onBeforeCompile=s=>{Object.assign(s.uniforms,Uu);
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uDetN,uDetA,uDetR;uniform vec2 uDetRep;uniform float uDetK,uDetM;')
        .replace('#include <map_fragment>','#include <map_fragment>\n  {vec3 da=pow(texture2D(uDetA,vUv*uDetRep).rgb,vec3(2.2))*uDetM;vec3 db=pow(texture2D(uDetA,vUv*uDetRep*.23+.37).rgb,vec3(2.2))*uDetM;diffuseColor.rgb*=mix(vec3(1.),da,.7)*mix(vec3(1.),db,.45)*.86;}')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n  roughnessFactor=clamp(roughnessFactor*(.3+.72*texture2D(uDetR,vUv*uDetRep).g),.05,1.);')
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n  {vec3 dn=texture2D(uDetN,vUv*uDetRep).xyz*2.-1.;dn.xy*=uDetK;vec3 Tt=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),Bt=normalize((viewMatrix*vec4(0.,0.,-1.,0.)).xyz);normal=normalize(Tt*dn.x+Bt*dn.y+normal*dn.z);}');};
    m2.customProgramCacheKey=()=>'real1';gm.material=m2;info.ground=[Math.round(w),Math.round(h)];}
  if(strips.length){const[fa,fn,fr]=await Promise.all([tex('forrest_ground_01/diff.jpg',true),tex('forrest_ground_01/nor.jpg',false),tex('forrest_ground_01/rough.jpg',false)]);
    for(const s of strips){const p=s.geometry.parameters,rep=[p.width/38,p.height/38];const mk=t=>{const c=t.clone();c.needsUpdate=true;c.repeat.set(rep[0],rep[1]);return c;};
      s.material=new T.MeshStandardMaterial({map:mk(fa),normalMap:mk(fn),roughnessMap:mk(fr),roughness:1,color:0x4d524b});s.receiveShadow=true;}}

  {const tri=await tex('concrete_wall_008/diff.jpg',false);const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.drawImage(tri.image,0,0,32,32);const px=g.getImageData(0,0,32,32).data;let mean=0;for(let i=0;i<px.length;i+=4)mean+=Math.pow((px[i]+px[i+1]+px[i+2])/765,2.2);mean/=px.length/4;
    const TU={uTriA:{value:tri},uTriS:{value:1/36},uTriM:{value:1/mean}},mm=propMat('m');
    mm.onBeforeCompile=s=>{Object.assign(s.uniforms,TU);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWPos;varying vec3 vWNrm;').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n  vWNrm=mat3(modelMatrix)*objectNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\n  vWPos=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWPos;varying vec3 vWNrm;uniform sampler2D uTriA;uniform float uTriS,uTriM;')
        .replace('#include <color_fragment>','#include <color_fragment>\n  {vec3 bw=pow(abs(normalize(vWNrm)),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 d=texture2D(uTriA,vWPos.zy*uTriS).rgb*bw.x+texture2D(uTriA,vWPos.xz*uTriS).rgb*bw.y+texture2D(uTriA,vWPos.xy*uTriS).rgb*bw.z;d=pow(d,vec3(2.2))*uTriM;diffuseColor.rgb*=mix(vec3(1.),d,.8);}');};
    mm.customProgramCacheKey=()=>'tri1';mm.needsUpdate=true;}
  // ---- mist: soft cards lying low over the ground, and a thicker haze ----
  {const N=128,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),id=g.createImageData(N,N);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=(x-N/2)/(N/2),dy=(y-N/2)/(N/2),r=Math.sqrt(dx*dx+dy*dy),n=.55+.45*Math.sin(x*.19+Math.sin(y*.11)*2.1)*Math.cos(y*.17+Math.cos(x*.09)*1.7),a=Math.max(0,1-r)**1.7*n;const i=(y*N+x)*4;id.data[i]=id.data[i+1]=id.data[i+2]=255;id.data[i+3]=Math.max(0,Math.min(255,a*255));}
    g.putImageData(id,0,0);const ft=new T.CanvasTexture(c);const fmat=new T.MeshBasicMaterial({map:ft,color:new T.Color(0x93a9c4).multiplyScalar(.2),transparent:true,opacity:.55,depthWrite:false,fog:false,blending:T.AdditiveBlending});
    const fg=new T.Group();fg.name='mist';for(let k=0;k<46;k++){const x=B0.x0-200+R()*(B0.x1-B0.x0+400),z=B0.y0-240+R()*(B0.y1-B0.y0+300),s=150+R()*230;const m=new T.Mesh(new T.PlaneGeometry(s,s*(.5+R()*.5)),fmat);m.rotation.x=-Math.PI/2;m.rotation.z=R()*6.3;m.position.set(x,5+R()*20,z);m.renderOrder=2;fg.add(m);}
    scene.add(fg);if(scene.fog&&scene.fog.density)scene.fog.density*=1.45;}
  // ---- the fire: lift the flames onto the stove, and smoke above it ----
  for(const L of lamps)if(L.flame&&info.stoveH){L.flame.position.y=info.stoveH-.5;L.flame.scale.multiplyScalar(.82);
    const st=fxTex?fxTex('smoke'):null;if(st)for(let k=0;k<7;k++){const sp=new T.Sprite(new T.SpriteMaterial({map:st,color:0x6a625c,transparent:true,opacity:.26-k*.028,depthWrite:false,fog:true}));const s=9+k*5;sp.scale.set(s,s,1);sp.position.set(L.x+k*1.6+(R()-.5)*3,info.stoveH+9+k*8.5,L.y-k*1.1);scene.add(sp);}}
  return info;
}

(async()=>{const srv=await serve(process.env.REPO||path.resolve(__dirname,'../..'),PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1`,{w:W,h:H,dpr:DPR});
  await page.route('**/__ph/**',r=>{const p=path.join(PH,decodeURIComponent(new URL(r.request().url()).pathname.replace(/^\/__ph\//,'')));
    fs.existsSync(p)?r.fulfill({path:p,contentType:MIME[path.extname(p)]||'application/octet-stream'}):r.fulfill({status:404,body:'no'});});
  await page.addScriptTag({path:SP+'/three128/package/examples/js/loaders/GLTFLoader.js'});
  await page.evaluate(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(11);});
  await page.evaluate(()=>startLevel1());await page.waitForTimeout(400);
  await page.evaluate(()=>{for(let i=0;i<16*30&&heli;i++)update(1/30);tutStop();tut.on=false;
    for(const e of [...L1.fence,...L1.gate])silentKill(e,players[0]);players.forEach((p,i)=>{const s=[[236,516],[262,520],[418,500],[468,556]][i];p.x=s[0];p.y=s[1];p.path=[];});sel=[];cardGroup=[];buildCards();
    document.body.classList.add('depcine');$('#notice').hidden=true;$('#banner').classList.remove('show');const bt=$('#bigText');if(bt)bt.className='';});
  const shot=async(name,cam)=>{await page.evaluate(c=>{camT={x:c[0],z:c[1]};zoom=c[2];yaw=c[3]||0;tilt=c[4]||0;clampCam();const f=document.querySelector('#fade');if(f){f.classList.remove('on');f.hidden=true;}
      for(const e of enemies)e.cool=9;callouts=[];let t=performance.now()/1000;for(let k=0;k<6;k++){update(1/30);t+=1/30;}callouts=[];updateCamera();render(1/30,t);drawOverlay(1/30,t);},cam);
    await page.waitForTimeout(700);await page.evaluate(()=>{callouts=[];render(1/30,performance.now()/1000);drawOverlay(1/30,performance.now()/1000);});await page.locator('#stage, #gl, canvas').first().screenshot({path:`${OUT}/${name}.png`}).catch(async()=>{await page.screenshot({path:`${OUT}/${name}.png`});});console.log('shot',name);};
  const cost=()=>page.evaluate(()=>{renderer.info.autoReset=false;renderer.info.reset();render(1/30,performance.now()/1000);const r={calls:renderer.info.render.calls,tris:renderer.info.render.triangles,geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures};renderer.info.autoReset=true;return r;});
  const only=(process.env.ONLY||'').split(',').filter(Boolean),cams=Object.entries(CAMS).filter(([k])=>!only.length||only.includes(k));
  if(!process.env.SKIP_BEFORE)for(const[k,c]of cams)await shot('before-'+k,c);
  console.log('cost before',JSON.stringify(await cost()));
  const info=await page.evaluate(`(${realise.toString()})()`).catch(e=>({ERR:String(e&&e.stack||e)}));console.log(JSON.stringify(info).slice(0,2600));
  await page.waitForTimeout(1500);
  for(const[k,c]of cams)await shot('after-'+k,c);
  console.log('cost after',JSON.stringify(await cost()));console.log('errors',errors.slice(0,5));
}catch(e){console.log('ERR',e.stack);}
await b.close();srv.close();})();
