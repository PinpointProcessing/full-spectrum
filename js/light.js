/* ---------- the lamps' light, baked (since v134, the AAA pass). Until now the street lamps lit everything through six pooled
   point lights that knew nothing of what stood in their way: a lamp lit the far side of a wall as brightly as the near one, its
   light thinned out so slowly that a whole map sat in one even glow, and the sky's light reached the foot of every wall and the
   bottom of every alley as if it stood in the open, so nothing had depth. Now, for each outdoor map, the GPU works out once, when
   the map's built, three things for every few units of ground (lgBake): how much of each lamp's light gets there (a march from the
   point toward the lamp's head through a picture of how tall everything stands, so walls and containers throw soft shadows), the
   way that light comes from, and how much of the sky the point sees (a search for the horizon all round it, so the foot of a wall,
   an inside corner and an alley between containers come out darker). Every lit material reads it (lgPatch, through post.js's
   ground, verge and wear, figure.js's people, terrain.js's undergrowth, creatures.js's chitin, and every other MeshStandardMaterial
   by default, lgHook) and lights itself from it: a shadowed wall's far side dark, the near side lit, a pool that's bright under its
   lamp and gone 10 m out. Lamps that flicker and fires stay real lights, from a pool of two (lgPoolN). A grid is kept per state
   (the power on, the power cut), baked when first wanted. A map without a grid (the lab, the tunnel, the loadout screen), or a
   device without WebGL2, is lit exactly as before (uLgK.x 0, and six pooled lamps). ---------- */
const LG={ok:null,on:true,pool:2,emax:8,step:2,pad:150,hres:2,
  k:{lamp:2.9,sky:.85,hemi:1,moon:1,hemiD:.62,moonD:1.08,warm:1.6,sig:.25,wlo:42,whi:58,pw:2.4,knee:3.2,sh:8,up:.3,off:3,bnc:.3,fil:.75,rise:30,wat:1,ek:4.2,ew:.14,emin:14},
  /* lamp: the baked lamps' strength; sky: how much a hidden sky darkens; hemi, moon: the night's two lights where there's a grid (a
     little less of each: the open ground between the pools at sRGB 40 to 55; the sky light's cut is made in the lit materials'
     shader, lgPatch, on what faces up, so the water keeps the night it had and a wall isn't cut twice; hemiD, moonD the same
     once the power's cut, when there are no pools to stand out and the moon is all there is: less sky and a little more moon (.62 and
     1.08: at 1 and 1 Depot 9 in the dark was one flat blue-grey, shadow and moonlit side within a fifth of each other; now what
     the moon reaches is silver and what it doesn't is a cool dark. More moon, 1.25, put the open ground over sRGB 70); ek, ew, emin: a battery light's strength
     and its pool's width, its range times ew and never under emin (4.2 and 18 units: strong and tight, red at its foot and gone
     in 3 m. At 1.5 and 39 it was a faint red wash over blue-grey concrete, which is pink fog); warm: a lamp's colour raised to this
     power (deeper, so a pool reads warm against the cool moonlit ground: the tables' colours are pale); sig, wlo, whi: a pool's
     width w, the lamp's range (L.d) times sig, kept between wlo and whi; pw: its shape, exp(-(d/w)^pw) on the ground's distance
     from the pole (over 2 a flatter top and a quicker edge than a bell: at 2.4 half the light at .86 w and a twenty-fifth at
     1.63 w, so 4 to 6 m and 8 to 11.5 m: a pool, not a spot and not a whole yard); knee: where the light of overlapping pools
     stops adding up (soft, in the bake); sh: the shoulder on what a surface gives back of the lamps' light (lgPatch: a pale pad or
     a painted hatch under a lamp took three times what the asphalt beside it did and burnt white; 0 for none); up: the lowest the
     light's way up from the ground is taken to be (a face turned to a lamp takes at most 1/up times what the ground under it
     does); off: how far a face looks out along its normal into the grid; bnc: how much of the light on the ground a wall or a man
     standing on it gets back (the ground's own paleness, a quarter); fil: the same for the night's own light, the sky's and the
     moon's on the open ground in front of a face (round 1's end: at bnc's .3 a block's side the moon doesn't reach came to two
     fifths of the same paint lying flat, sRGB, a container's side in an aisle to a tenth of its floor, and the walls had been
     painted near white to make up for it, so the moon's side of every building glowed at two to three times its floor. At .65
     the far side is three fifths of the flat and the moon's side four fifths, so a wall in about its floor's own value is
     neither black nor glowing, and the moon still gives everything a lit side and a shaded one); rise: how high up a wall the shade at its foot goes before
     the face sees the open sky; wat: the lamps' glint on water (post.js's waterMat). A lamp's own lgK trims its baked light alone */
  grids:{},cur:null,quad:null,mat:null,ht:null,ms:0,bakes:0};
const LG_DUMMY=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1,T.RGBAFormat);LG_DUMMY.needsUpdate=true;
const LG_U={uLgE:{value:LG_DUMMY},uLgD:{value:LG_DUMMY},uLgB:{value:new T.Vector4(0,0,1,1)},uLgK:{value:new T.Vector4(0,0,0,0)},uLgH:{value:new T.Vector4(1,0,30,0)},uLgG:{value:new T.Vector4()}};   // (shared by every material that reads the grid: lgUse points them at the map in play. uLgB the grid's corner and 1/size; uLgK: on, the light's scale, sky, off; uLgH: the sky light's share where there's a grid, the ground's light given back (bnc), rise, the shoulder; uLgG the night's light on open ground, the sky's and the moon's, for what a wall gets back of it, and in w the water's glint)
/* what a fragment shader needs to read the grid, for lgPatch and for any material with a shader of its own (lgShare: the water's
   glint; the wet ground's streaks to come): lgTap(xz) gives, at a spot in the world, the baked lamps' light as open ground there
   takes it (col: nothing off the grid or on a map without one), the way it comes from (dir, in the world, toward the lamps) and
   how much it comes one way (one: 0 between lamps that pull against each other, 1 from a single lamp), the sky seen from the
   ground there (sky) and the ground's height (gnd), and how far inside the grid the spot is (on). Names all start lg or Lg. */
const LG_GLSL=`uniform sampler2D uLgE,uLgD;uniform vec4 uLgB,uLgK,uLgH,uLgG;
struct LgTap{vec3 col;vec3 dir;float one;float sky;float gnd;float on;};
LgTap lgTap(vec2 lgXZ){LgTap lgR;vec2 lgQ=(lgXZ-uLgB.xy)*uLgB.zw;lgR.on=uLgK.x*smoothstep(0.,.04,min(min(lgQ.x,lgQ.y),min(1.-lgQ.x,1.-lgQ.y)));
  vec4 lgE=texture2D(uLgE,lgQ),lgD=texture2D(uLgD,lgQ);vec3 lgV=lgD.xyz*2.-1.;float lgVl=length(lgV);
  lgR.col=lgE.rgb*lgE.rgb*(uLgK.y*lgR.on);lgR.dir=lgVl>.01?lgV/lgVl:vec3(0.,1.,0.);lgR.one=min(lgVl,1.);lgR.sky=lgE.a;lgR.gnd=lgD.a*255.;return lgR;}
`;
const LG_SKIP=new Set(['fence','water','pit','fortwall','void','gate','rail','wtower','tower','relay','cliff','drop','door','pylon','bridge','jeep','armor','srail','bars']);   // (what doesn't stand in the light's way: see-through fences, water, open legs and lattices, and what moves)
function lgOk(){   // WebGL2 only (a phone on WebGL1 keeps the six pooled lamps); ?lg=0 in the address turns it off to compare
  if(LG.ok==null){let no=false;try{no=/[?&]lg=0\b/.test(location.search);}catch(e){}LG.ok=!no&&typeof renderer!=='undefined'&&!!renderer&&!!renderer.capabilities.isWebGL2;
    if(LG.ok)renderer.domElement.addEventListener('webglcontextrestored',lgRestored);}
  return LG.ok;
}
function lgPoolN(){return lgOk()?LG.pool:LAMP_POOL;}   // the pooled lamps a map with a grid needs: the fires and a flickering lamp or two
function lgKey(){return lgOk()?'|lg4':'';}   // what a material's program key gets when it reads the grid
function lgDark(G){return!!(G&&G.hemi&&G.hemi.userData.base===NIGHT.dark);}   // (the power's cut: Hollis Station's powerDown, Depot 9's depDark)
function lgHemiK(sc){const G=sc&&sc.userData.lg;return G&&LG.on&&lgOk()?(lgDark(G)?G.k.hemiD:G.k.hemi):1;}   // (the sky light's share in the lit materials where there's a grid: lgUse hands it to lgPatch, so a lightning flash isn't cut with it and the water keeps the night it had)

/* the patch: o.sky how much a hidden sky darkens it (people less: they stand up in it), o.lamp how much lamp light it takes, o.fill a
   little light of its own where there's a grid (the people: the darker night between the pools). Locals all start lg (three's
   reflection code has #defines named v0, r1 and the like).
   The sky a face sees (lgA): the grid's is worked out at the ground (or a roof), where a wall's own body hides half the sky from its
   foot; a face that stands up only ever sees the half in front of it, so it takes twice the ground's (a straight wall in the open
   isn't shaded by itself; an inside corner or an alley between two stacks still is), and more of the open sky the higher up it is
   (rise: the shade is a band at its foot, not the whole face. Until the second round every wall face took its foot's shade over
   its whole height and went near black: Kilo Relay's hut at sRGB 10 against 24 before the grid). The sky light's cut (uLgH.x) is
   taken by what faces up, the open ground between the pools, and not by a wall or a man.
   The lamps' light (lgT.col, as the open ground takes it): a face takes the ground's share times how much more squarely it's turned
   to the light than the ground is (lgD: a wall or a man turned to a lamp 8 m off gets twice and more what the ground at his feet
   does, as from a real lamp, and the far side nothing), the way up taken as no lower than UP so no face takes more than 1/UP
   of it. A face that stands up also gets back some of what falls on the ground in front of it (lgF, bnc: a pool's warmth up a
   wall, and the moonlit ground's light onto the side of a wall or a man that the moon itself doesn't reach: uLgG, fil's share of it, less where
   that ground is shut in, lgOp, but never under a third of it: an aisle between two stacks is dim, not black). What comes off the surface from the lamps then goes over a shoulder (uLgH.w), so the pale things in a
   pool keep their colour. The glint off wet ground by the light's true way: RE_Direct with the colour taken out. */
function lgShare(s){   // the grid's uniforms and lgTap() for a fragment shader; false where there's no grid to read (a device without WebGL2, ?lg=0)
  if(!lgOk())return false;Object.assign(s.uniforms,LG_U);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+LG_GLSL);return true;
}
function lgPatch(s,o){
  if(!lgShare(s))return s;o=o||{};
  const f=x=>(+x).toFixed(3),SKY=f(o.sky??1),LAMP=f(o.lamp??1),FILL=f(o.fill??0),UP=f(LG.k.up);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLgW;')
    .replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\n  vLgW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\n  vLgW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLgW;')
    .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
  if(uLgK.x>0.){vec3 lgN=inverseTransformDirection(geometry.normal,viewMatrix);LgTap lgT=lgTap(vLgW.xz+lgN.xz*uLgK.w);
   float lgUpN=clamp(lgN.y,0.,1.),lgOp=min(1.,lgT.sky*2.);
   float lgA=mix(mix(lgOp,1.,smoothstep(2.,uLgH.z,vLgW.y-lgT.gnd)),lgT.sky,lgUpN);
   float lgS=mix(1.,lgA,lgT.on*uLgK.z*${SKY}),lgF=(.5-.5*lgN.y)*uLgH.y*lgT.on;
#ifdef RE_IndirectDiffuse
   irradiance*=lgS*mix(1.,uLgH.x,lgT.on*lgUpN);iblIrradiance*=lgS;
#endif
#ifdef RE_IndirectSpecular
   radiance*=mix(1.,lgS,.7);
#endif
   vec3 lgC=lgT.col*${LAMP};
   float lgD=lgT.one*max(dot(lgN,lgT.dir),0.)/max(lgT.dir.y,${UP})+(1.-lgT.one)*(.5+.5*lgN.y);
   vec3 lgO=lgC*(lgD+lgF)*material.diffuseColor;lgO/=1.+dot(lgO,vec3(.3,.59,.11))*uLgH.w;
   reflectedLight.directDiffuse+=lgO+(uLgG.rgb*((.5-.5*lgN.y)*lgT.on*(.35+.65*lgOp))+${FILL}*lgT.on)*material.diffuseColor;
   IncidentLight lgI;lgI.color=lgC*lgT.one;lgI.direction=normalize((viewMatrix*vec4(lgT.dir,0.)).xyz);lgI.visible=true;
   PhysicalMaterial lgM=material;lgM.diffuseColor=vec3(0.);RE_Direct(lgI,geometry,lgM,reflectedLight);}`);
  return s;
}
function lgHook(s){lgPatch(s);}   // every MeshStandardMaterial without a hook of its own (the vehicles, the helicopter, odd props)
if(T.MeshStandardMaterial)T.MeshStandardMaterial.prototype.onBeforeCompile=lgHook;   // (Material's own customProgramCacheKey is this hook's text: one program key for all of them)

/* ---------- the bake ---------- */
function lgHgt(o){if(o.door||LG_SKIP.has(o.kind))return 0;if(o.kind==='window')return 12;const h=typeof objHeight==='function'?objHeight(o):0;return h>0?Math.min(250,h):0;}   // (a window: its sill and the wall below it; the light goes through the opening)
function lgRaster(objsL,G){   // how tall everything stands, every LG.hres units: the cells a thing covers, and no more (until the second round the cells a step either way were taken too, so a march couldn't slip through a thin wall: a ray from a spot just in front of a wall, running along it toward a lamp, then met the wall it ran beside and the whole face went dark. The march steps by LG.step now, as fine as the cells, and nothing that stops light here is thinner than 10 units)
  const r=LG.hres,w=Math.ceil(G.gw/r),h=Math.ceil(G.gh/r),A=new Uint8Array(w*h);
  for(const o of objsL){const hg=lgHgt(o);if(!hg)continue;const round=o.kind==='barrel'||o.kind==='ctank'||o.kind==='tank'||o.kind==='gtower',cx=o.x+o.w/2,cz=o.y+o.h/2,rr=Math.min(o.w,o.h)/2+r*.5;
    const i0=Math.max(0,Math.floor((o.x-G.gx0)/r)),i1=Math.min(w-1,Math.ceil((o.x+o.w-G.gx0)/r)-1),j0=Math.max(0,Math.floor((o.y-G.gz0)/r)),j1=Math.min(h-1,Math.ceil((o.y+o.h-G.gz0)/r)-1);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(round&&hyp(G.gx0+(i+.5)*r-cx,G.gz0+(j+.5)*r-cz)>rr)continue;const k=j*w+i;if(A[k]<hg)A[k]=hg;}}
  const d=new Uint8Array(w*h*4);
  for(let k=0;k<w*h;k++){d[k*4]=A[k];d[k*4+3]=255;}
  const t=new T.DataTexture(d,w,h,T.RGBAFormat);t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;
  return{t,A,w,h};
}
function lgHeadAt(G,L){   // a lamp hung on a wall sits inside it in the raster: the march toward it would end in the wall, so move its head out to the nearest open spot
  const R=G.ht,r=LG.hres,at=(x,z)=>{const i=Math.floor((x-G.gx0)/r),j=Math.floor((z-G.gz0)/r);return i<0||j<0||i>=R.w||j>=R.h?0:R.A[j*R.w+i];};
  if(at(L.x,L.y)<L.h-3)return{x:L.x,z:L.y};
  for(let d=r;d<=14;d+=r)for(let a=0;a<16;a++){const x=L.x+Math.cos(a*Math.PI/8)*d,z=L.y+Math.sin(a*Math.PI/8)*d;if(at(x,z)<L.h-3)return{x,z};}
  return{x:L.x,z:L.y};
}
const LG_N=32,LG_V=new T.Vector3();
function lgMat(){
  if(LG.mat)return LG.mat;
  const V=[],C=[];for(let i=0;i<LG_N;i++){V.push(new T.Vector4());C.push(new T.Vector4());}
  LG.mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
    uniforms:{uH:{value:null},uHB:{value:new T.Vector4()},uGB:{value:new T.Vector4()},uLp:{value:V},uLc:{value:C},uN:{value:0},uMode:{value:0},uStep:{value:LG.step},uEmax:{value:LG.emax},uPw:{value:2},uKn:{value:9}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`#define LGN ${LG_N}
uniform sampler2D uH;uniform vec4 uHB,uGB;uniform vec4 uLp[LGN],uLc[LGN];uniform int uN;uniform float uMode,uStep,uEmax,uPw,uKn;varying vec2 vUv;
float hAt(vec2 p){return texture2D(uH,(p-uHB.xy)*uHB.zw).r*255.;}
void main(){
  vec2 p=uGB.xy+vUv*uGB.zw;float h0=hAt(p);vec3 P=vec3(p.x,max(1.5,h0+1.),p.y),E=vec3(0.),D=vec3(0.);float Wt=0.;
  for(int i=0;i<LGN;i++){if(i>=uN)break;vec4 L=uLp[i];vec3 v=L.xyz-P;float dh=length(v.xz);if(dh>L.w*2.3)continue;
    float dl=max(length(v),.5),att=exp(-pow(dh/L.w,uPw)),vis=1.;vec3 dr=v/dl;
    for(int k=1;k<128;k++){float t=float(k)*uStep;if(t>dl-6.)break;vec3 q=P+dr*t;vis=min(vis,clamp((q.y-hAt(q.xz))/(1.5+uLc[i].w*t/dl)+.5,0.,1.));if(vis<.004)break;}
    vec3 c=uLc[i].rgb*att*vis;E+=c;float w=dot(c,vec3(.3,.59,.11));D+=dr*w;Wt+=w;}
  if(uMode<.5){float sky=0.;
    for(int a=0;a<8;a++){float an=float(a)*.785398+.3927,mt=0.;vec2 dd=vec2(cos(an),sin(an));
      for(int k=0;k<12;k++){float t=2.5*pow(float(k+1),1.45);mt=max(mt,(hAt(p+dd*t)-P.y+.5)/t);}
      sky+=1./(1.+mt*mt);}
    float lu=dot(E,vec3(.3,.59,.11));E/=sqrt(1.+lu*lu/(uKn*uKn));
    gl_FragColor=vec4(sqrt(clamp(E/uEmax,0.,1.)),sky*.125);}
  else{float hg=min(h0,min(min(hAt(p+vec2(2.,0.)),hAt(p-vec2(2.,0.))),min(hAt(p+vec2(0.,2.)),hAt(p-vec2(0.,2.)))));
    gl_FragColor=vec4(Wt>1e-5?D/Wt*.5+.5:vec3(.5),hg/255.);}
}`});
  const sc=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2),LG.mat);q.frustumCulled=false;sc.add(q);LG.quad={sc,cam:new T.OrthographicCamera(-1,1,1,-1,0,1)};
  return LG.mat;
}
function lgOn(G){   // the lamps baked now: not off, not flickering, not a fire (those stay pooled lights), on the grid; the emergency lights once they're on, and not while the mains come back for a moment in the power cut's stutter (so every state it shows is one made ahead: lgFlickTick)
  const back=!!(G.flick&&G.flick.lit);
  return G.lamps.filter(L=>(!L.off||L.lgBlink)&&!L.flick&&!L.fire&&!(back&&L.emerg)&&L.x>G.gx0&&L.x<G.gx0+G.gw&&L.y>G.gz0&&L.y<G.gz0+G.gh);
}
function lgBake(G,on){   // two passes into two small pictures: the light and the sky, then the way the light comes from and the height of the ground there (the lowest close by: where a wall stands, the ground at its foot)
  const t0=performance.now(),M=lgMat(),U=M.uniforms,c=new T.Color(),n=Math.min(on.length,LG_N),W=Math.ceil(G.gw/G.res),H=Math.ceil(G.gh/G.res);
  U.uH.value=G.ht.t;U.uHB.value.set(G.gx0,G.gz0,1/(G.ht.w*LG.hres),1/(G.ht.h*LG.hres));U.uGB.value.set(G.gx0,G.gz0,W*G.res,H*G.res);U.uN.value=n;U.uPw.value=G.k.pw;U.uKn.value=G.k.knee;
  for(let i=0;i<n;i++){const L=on[i],p=L.lgP||(L.lgP=lgHeadAt(G,L)),k=L.i*(L.emerg?G.k.ek:G.k.lamp)*(L.lgK??1);c.setHex(L.c);c.r**=G.k.warm;c.g**=G.k.warm;c.b**=G.k.warm;
    U.uLp.value[i].set(p.x,L.h,p.z,L.emerg?Math.max(G.k.emin,L.d*G.k.ew):clamp(L.d*G.k.sig,G.k.wlo,G.k.whi));U.uLc.value[i].set(c.r*k,c.g*k,c.b*k,L.emerg?4:9);}
  const o={minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,depthBuffer:false,stencilBuffer:false,generateMipmaps:false},E=new T.WebGLRenderTarget(W,H,o),D=new T.WebGLRenderTarget(W,H,o);
  const keep=renderer.getRenderTarget(),ac=renderer.autoClear;renderer.autoClear=false;
  try{U.uMode.value=0;renderer.setRenderTarget(E);renderer.render(LG.quad.sc,LG.quad.cam);U.uMode.value=1;renderer.setRenderTarget(D);renderer.render(LG.quad.sc,LG.quad.cam);}
  finally{renderer.setRenderTarget(keep);renderer.autoClear=ac;}
  LG.ms+=performance.now()-t0;LG.bakes++;return{E,D,W,H};
}
function lgFree(G){for(const st of G.cache.values()){st.E.dispose();st.D.dispose();}G.cache.clear();}
/* a map's grid: sc its scene, id 'out' (the big map), 'l1', 'l2'; b its bounds; objsL what stands on it; lamps its lamps (the
   emergency lights with them, emerg:1, baked only while they're on); res units a texel; o.moon and o.hemi its two lights, o.k its
   own numbers in place of LG.k's (Hollis Station: half of it is sea, so the land between its pools is kept a little lighter) */
function lgGrid(sc,id,b,objsL,list,res,o){
  if(!lgOk()||!sc)return null;o=o||{};const old=LG.grids[id];if(old){lgFree(old);if(old.ht)old.ht.t.dispose();if(old.sc&&old.sc.userData.lg===old)delete old.sc.userData.lg;}
  const G={id,sc,res,lamps:list.slice(),cache:new Map(),moon:o.moon||null,moonK:o.moon?o.moon.intensity:0,hemi:o.hemi||null,gx0:b.x0-LG.pad,gz0:b.y0-LG.pad,gw:b.x1-b.x0+2*LG.pad,gh:b.y1-b.y0+2*LG.pad,flick:null,own:o.k||null,k:Object.assign({},LG.k,o.k)};   // (o.k: a map's own numbers over LG.k's)
  G.ht=lgRaster(objsL,G);sc.userData.lg=G;LG.grids[id]=G;
  for(const L of G.lamps)L.lgG=true;if(sc.userData.mist&&typeof mistLight==='function')mistLight(sc.userData.mist);   // (the mist takes the baked lamps' light from the grid now: post.js)
  return G;
}
/* the map grew, or lamps joined it or left it, after its grid was made (the road east opens: road.js): the grid made again over the
   new bounds with what stands there now and the lamps there are now, its lights and its own numbers kept. Until the second round a
   lamp that joined later was never baked and fell to the two pooled lights. The states are baked when next wanted (lgPrep for one
   that mustn't wait). */
function lgRegrid(sc,b,objsL,list){
  const old=sc&&sc.userData.lg;if(!old||!lgOk())return null;
  if(old.moon)old.moon.intensity=old.moonK;for(const L of old.lamps)if(!list.includes(L)){delete L.lgG;delete L.lgP;}
  const G=lgGrid(sc,old.id,b,objsL,list,old.res,{moon:old.moon,hemi:old.hemi,k:old.own});if(G)for(const L of G.lamps)delete L.lgP;   // (a head's way out of a wall, lgHeadAt, goes by the raster: found again)
  return G;
}
function lgState(G,on){const key=on.map(L=>G.lamps.indexOf(L)).join(',');let st=G.cache.get(key);
  if(!st){if(G.cache.size>=4){const k0=G.cache.keys().next().value,s0=G.cache.get(k0);s0.E.dispose();s0.D.dispose();G.cache.delete(k0);}st=lgBake(G,on);G.cache.set(key,st);}
  return st;}
function lgPrep(G,set){   // bake a state ahead (set: the lamps that are on in it), under the load fade, not on the frame it's first wanted
  if(!G)return;const keep=G.lamps.map(L=>[L.off,L.lgBlink]);G.lamps.forEach(L=>{L.off=!set.includes(L);L.lgBlink=false;});try{lgState(G,lgOn(G));}finally{G.lamps.forEach((L,i)=>{L.off=keep[i][0];L.lgBlink=keep[i][1];});}
}
function lgUse(sc){   // from postRender, every frame: point the shared uniforms at this scene's grid, the state its lamps are in now
  const G=sc&&sc.userData.lg,K=LG_U.uLgK.value;
  if(!G||!LG.on||!lgOk()){if(K.x!==0)K.x=0;if(G&&G.moon)G.moon.intensity=G.moonK;LG.cur=null;return;}
  if(G.flick)lgFlickTick(G);
  const st=lgState(G,lgOn(G));
  LG_U.uLgE.value=st.E.texture;LG_U.uLgD.value=st.D.texture;LG_U.uLgB.value.set(G.gx0,G.gz0,1/(st.W*G.res),1/(st.H*G.res));K.set(1,LG.emax,G.k.sky,G.k.off);
  const dk=lgDark(G),hb=G.hemi?G.hemi.userData.base??G.hemi.intensity:0,hi=G.hemi?G.hemi.intensity:0,hk=dk?G.k.hemiD:G.k.hemi;
  LG_U.uLgH.value.set(hi>1e-4?(hb*hk+Math.max(0,hi-hb))/hi:hk,G.k.bnc,G.k.rise,G.k.sh);   // (the sky light's share: of its base only, so a lightning flash, scene.js's render, comes through whole)
  const sh=LG_U.uLgH.value.x*hi,sc0=G.hemi?G.hemi.color:null,GV=LG_U.uLgG.value;GV.set(sc0?sc0.r*sh:0,sc0?sc0.g*sh:0,sc0?sc0.b*sh:0,G.k.wat);   // (what open ground takes from the night, for what a wall gets back of it: the sky's light on it, and the moon's)
  if(G.moon){const m=G.moon;m.intensity=G.moonK*(dk?G.k.moonD:G.k.moon);const dy=Math.max(0,LG_V.copy(m.position).sub(m.target.position).normalize().y)*m.intensity;GV.x+=m.color.r*dy;GV.y+=m.color.g*dy;GV.z+=m.color.b*dy;}
  GV.x*=G.k.fil;GV.y*=G.k.fil;GV.z*=G.k.fil;   // (how much of it a face gets back: fil)
  LG.cur=G;
  if(G.warm&&typeof camera!=='undefined'&&camera){G.warm=false;   // (lgPrewarm's compile, on the first lgUse after the map's built: useMap's as the level starts, behind its load fade, with the squad and their torches in the scene; into the target the scene is drawn into, post.js's, so the programs are the ones it uses)
    const keep=renderer.getRenderTarget(),rt=typeof POST!=='undefined'&&POST.ok&&POST.tier>0&&POST.rt?POST.rt:null;try{renderer.setRenderTarget(rt);renderer.compile(sc,camera);}catch(e){}finally{renderer.setRenderTarget(keep);}}
}
/* every program the map will need, compiled as the level starts (the first lgUse after this: useMap's, behind the load fade) and not
   when a material first comes into view (a hitch each time, panning round a new map). It costs the start what it saves the first
   frames: Kilo Relay's start about 0.3 s longer in the headless software renderer, its first frame 1.5 s shorter (not measured on a
   phone). renderer.compile
   makes a program for everything in the scene, hidden things too, so a few are made that a short game never draws. Not when the
   map's built: the squad and their four torches aren't in its scene yet, a program's made for the lights there are, and one made
   for no torches is made again when they're in (it doubled the programs). The grid's baked now. */
function lgPrewarm(sc){
  if(!lgOk()||!sc||!sc.userData.lg)return;try{lgUse(sc);}catch(e){}sc.userData.lg.warm=true;
}
/* the power cut: the lamps don't just go out, they stutter (real time, so it's the same in slow motion): the lit state and the dark
   one take turns for a moment, the heads and their glow with them, then dark (the emergency lights on). */
const LG_FLICK=[.07,.15,.26,.33,.5,.58,.74];   // (times after the cut at which the lamps change: off, on, off, on, off, on, off for good)
function lgFlickOut(sc,gone){const G=sc&&sc.userData.lg;if(!G||reduced)return;G.flick={t0:performance.now()/1000,gone:gone.slice()};lgFlickTick(G);}
function lgFlickTick(G){   // (while the mains are back for a moment the battery lights let go, and come on again as they drop: so the lit moments are the state with the power on and the dark ones the power cut's, both made when the map was built, and the cut never waits on a bake)
  const F=G.flick,t=performance.now()/1000-F.t0;let k=0;while(k<LG_FLICK.length&&t>=LG_FLICK[k])k++;const lit=k%2===1&&k<LG_FLICK.length;F.lit=lit;
  for(const L of F.gone){L.lgBlink=lit;if(L.head)L.head.material.color.setHex(lit?L.c:0x1c1f22);}
  for(const L of G.lamps)if(L.emerg&&!L.off&&L.head){L.head.material.color.setHex(lit?0x2a1210:L.c);if(L.glow)L.glow.visible=!lit;}
  if(k>=LG_FLICK.length){for(const L of F.gone)L.lgBlink=false;G.flick=null;}
}
/* the emergency lights: small red lamps on battery over the doors, dark until the power goes (lgEmerg turns them on or off; their
   heads are built with the map's lamps) */
const LG_EMERG={
  out:[[140,-466,13],[595,-466,16],[730,-560,13],[625,-692,13],[670,-616,14],[455,-578,14],[310,540,16],[305,272,16],[430,475,14],   // Depot 9's man door, bay door, east door, platform door, the lift, the partition's gap; the warehouse's roll door, back door and east door, inside
    [1240,646,14],[1340,700,14],[1460,538,14],[1245,-600,13],[1486,-200,12]],   // (v140, the east half: the control building's front door and its panel room, the generator hall's door, the relay hut's door, the east gate's sentry box)
  l2:[[170,182,14],[440,172,14],[530,76,16],[165,84,16]]};   // Hollis Station: the hall's door, the control building's door, the panel room, the hall inside
for(const k in LG_EMERG)LG_EMERG[k]=LG_EMERG[k].map(([x,y,h])=>({x,y,h,c:0xff3a2a,i:1.4,d:130,emerg:1,off:true}));
function lgEmerg(list,on){for(const L of list)if(L.emerg){L.off=!on;if(L.head)L.head.material.color.setHex(on?L.c:0x2a1210);if(L.glow)L.glow.visible=!!on;}}
function lgEmergGlow(list,sc){   // (a small red glow on every battery light's head, one draw call a map: the head alone is a 30 cm box, red's a fifth of white's brightness and never reached the bloom, so the lights were pools with nothing burning over them)
  const E=list.filter(L=>L.emerg);if(!E.length||typeof fxTex!=='function')return null;const g=new T.BufferGeometry(),P=new Float32Array(E.length*3);E.forEach((L,i)=>{P[i*3]=L.x;P[i*3+1]=L.h+1;P[i*3+2]=L.y;});g.setAttribute('position',new T.BufferAttribute(P,3));
  const m=new T.Points(g,new T.PointsMaterial({map:fxTex('dot'),color:0xff3a22,size:42,sizeAttenuation:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:true}));m.frustumCulled=false;m.renderOrder=3;m.visible=E.some(L=>!L.off);sc.add(m);for(const L of E)L.glow=m;return m;}
function lgEmergHead(L,sc){const hd=new T.Mesh(new T.BoxGeometry(3,1.4,2),new T.MeshBasicMaterial({color:L.off?0x2a1210:L.c,toneMapped:false}));hd.position.set(L.x,L.h+1,L.y);sc.add(hd);L.head=hd;return hd;}
function lgRestored(){for(const G of Object.values(LG.grids)){for(const st of G.cache.values()){try{st.E.dispose();st.D.dispose();}catch(e){}}G.cache.clear();G.ht.t.needsUpdate=true;}}   // (a lost GL context comes back empty: bake again on the next frame)
