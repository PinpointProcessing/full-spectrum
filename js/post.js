"use strict";
/* Post-processing (the graphics pass; Bryan: "how close to Dark Descent graphics can you get us?"). The scene is drawn into an
   off-screen picture first; then bright things (lamps, the team strobes, torch beams, fires) bleed light into the dark around
   them (bloom), and the picture gets a colour grade (cold shadows, warm lights, a gentle S-curve), a vignette and a little film
   grain. three.js r128 has no post-processing built in, so this is a small pipeline of its own: the scene pass (with 4x
   anti-aliasing where WebGL2 has it), a bright pass and a blur at a quarter of the size (and an eighth for a wider glow), and
   one final pass to the screen. All of it works on the picture as shown (sRGB), which keeps 8-bit buffers free of banding.
   Quality tiers (POST.tier): 2 everything, 1 one bloom level (phones start here), 0 none (straight to the screen, as before).
   A phone that can't keep up steps down by itself (postWatch, from the frame loop); key G cycles the tiers on a keyboard. */
const POST={tier:2,ok:false,rt:null,b1:null,b2:null,c1:null,c2:null,s1:null,s2:null,scene:null,cam:null,quad:null,M:{},w:0,h:0,acc:0,n:0,t:0,slow:0,manual:false,expo0:1.2,g:null};
const POST_THR=.74;   // what blooms: the lamps' heads, strobes, screens, fire and flashes (.54 until v129: every lit patch of ground bloomed too, a milky haze over the picture)
/* The grade (since v134, the AAA pass: the critique's "flat, monochrome blue-grey" picture). The scene reaches the final pass
   already tone-mapped (r128 tone-maps into a render target too: ACES) and kept as it's shown (sRGB); until v134 the final pass put
   a second S-curve on top of ACES's, a double curve that crushed the mids into one grey band. Now it's lift, gamma and gain per
   channel (the darks a little deeper, the top a little more open, the middle where it was), a split by brightness (a cool push in
   the shadows, a warm one in the highlights: the lamps and the fire, not the moonlit sand), saturation with a little more for
   what's already coloured (vib: fire, hazard paint, the team colours; not the night's blue-grey), and the alarm's faint red push.
   One preset a place and state, a few named numbers each, eased from one to the next (postGrade); a place with no preset of its
   own (the dormant maps) takes `night`, a dark state with none its place's own. exp: the renderer's exposure against what initGL
   set (POST.expo0), the one number here that changes the scene itself; postGrade owns renderer.toneMappingExposure, so a change to
   the exposure goes here, not into scene.js. The numbers were fitted on v133's light with the frame's mean kept within ~2% (the
   lighting is being reworked beside this: retune with tools/look/views.js and the tone numbers, not by eye on one view). */
const GRADE={
  night:{lift:[-.015,-.015,-.015],gamma:[.925,.925,.925],gain:[1.1,1.1,1.1],hk:.3,sh:[-.004,0,.006],hi:[.03,.008,-.03],sat:1,vib:.45,exp:1},
  l1:{lift:[-.015,-.015,-.015],gamma:[.925,.925,.925],gain:[1.1,1.1,1.1],hk:.3,sh:[-.004,0,.006],hi:[.03,.008,-.03],sat:1,vib:.45,exp:1},   // Kilo Relay
  l2:{lift:[-.015,-.015,-.015],gamma:[.93,.93,.93],gain:[1.12,1.1,1.06],hk:.35,sh:[0,0,0],hi:[.03,.008,-.03],sat:1,vib:.5,exp:1},   // Hollis Station (its shadows blue enough already; the whites a touch warmer)
  l2dark:{lift:[-.015,-.015,-.015],gamma:[.954,.954,.954],gain:[1.03,1.05,1.09],hk:.2,sh:[-.01,0,.012],hi:[.008,.004,-.006],sat:.9,vib:.4,exp:.95,dip:.4,adapt:2.4},   // its power cut: colder, darker (exp: once the eyes have adjusted, 5% under), less colour; the eyes adjust quicker here (dip, adapt: the pan over to the boat starts 1.6 s after the cut)
  out:{lift:[-.015,-.015,-.015],gamma:[.91,.91,.91],gain:[1.1,1.1,1.1],hk:.2,sh:[-.002,0,.004],hi:[.03,.008,-.03],sat:.96,vib:.45,exp:1},   // the big map (Depot 9) with its lamps on
  outdark:{lift:[-.005,-.005,-.005],gamma:[.937,.937,.937],gain:[1.108,1.06,.981],hk:.3,sh:[-.002,0,.004],hi:[.03,.008,-.03],sat:.96,vib:.55,exp:1},   // Depot 9 with the power cut (the usual way in): warmer, its teal taken down (B-R .069 to about .035)
  in:{lift:[-.01,-.01,-.01],gamma:[1.02,1.02,1.02],gain:[1.07,1.04,1],hk:0,sh:[0,0,0],hi:[0,0,0],sat:1,vib:0,exp:1,vig:.3,streak:0},   // the lab: clean and neutral, its white walls white, no streaks (its white boxes and benches lit to white streaked across the counters)
  equip:{lift:[-.01,-.01,-.01],gamma:[1,1,1],gain:[1.06,1.06,1.06],hk:0,sh:[-.004,0,.006],hi:[.03,.008,-.03],sat:1,vib:.4,exp:1,streak:.35}};   // the loadout screen's sea (its glints streaked into a blue haze at full strength)
// what's the same everywhere: bal (the shadows' push fades out by this brightness), hiFrom (the highlights' starts here), knee (where the
// top opens, hk in a preset: from knee[0], fully by knee[1]; the contrast comes from the top, not from crushing the shadows), warmK (how
// much less vibrance an orange or red surface gets: crates and pallets popped orange and came close to the amber labels; bright fire and
// lamps keep theirs), black/blackK (the blacks lifted a little, toward blue-green: c*blackK+black, as v133 had it; less lift and the
// sea and the wide views went to black), sharp (the sharpen's weight on brightness: .125 is AMD's CAS at its lowest, .2 at its highest,
// 0 off), streak (how strong the streaks are, 0 off, times a preset's streak:
// the scene reaches here tone-mapped, so a lamp's head is barely brighter than white paint and its streak, spread out to either side,
// is faint; what streaks plainly is what's brightest, a searchlight, the floodlights, muzzle flashes and blasts), streakThr (how bright a
// point has to be to streak: .86 of white, after a 2x2 average), streakLen (the second of the streak's two blurs, in eighth-size texels:
// its length), streakMax (the most a streak adds: a searchlight straight on was a white bar), vig, grain (dither: keeps the darks from banding), alarm (the red push, at most;
// it breathes, alarmPulse of it), ease
// (seconds to settle on a new preset), dip/adapt (the power cut: the exposure drops by dip and comes back over adapt seconds; a preset's own
// dip and adapt win), flare (the lights coming back on: over-bright by this, settling in 1.5 s)
const GRADE_FX={bal:.25,hiFrom:.45,knee:[.25,.85],warmK:.6,black:[.006,.011,.016],blackK:.975,sharp:.14,streak:8,streakThr:.86,streakLen:3,streakMax:.18,vig:.42,grain:.03,alarm:[.05,-.012,-.02],alarmPulse:.3,ease:1.2,dip:.45,adapt:4,flare:.25};
const POST_VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function postInit(){
  try{
    POST.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);POST.scene=new T.Scene();
    POST.quad=new T.Mesh(new T.PlaneGeometry(2,2));POST.quad.frustumCulled=false;POST.scene.add(POST.quad);
    const mk=(fs,u)=>new T.ShaderMaterial({uniforms:u,vertexShader:POST_VS,fragmentShader:fs,depthTest:false,depthWrite:false});
    // the bright pass: a 4x4 average (four bilinear taps) of what's brighter than the threshold, with a soft knee
    POST.M.bright=mk(`uniform sampler2D tSrc;uniform vec2 px;uniform float thr;varying vec2 vUv;
      vec3 s(vec2 o){return texture2D(tSrc,vUv+o*px).rgb;}
      void main(){vec3 c=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.25;
        float l=max(c.r,max(c.g,c.b)),k=clamp((l-thr)/(1.-thr),0.,1.);gl_FragColor=vec4(c*k*k,1.);}`,
      {tSrc:{value:null},px:{value:new T.Vector2()},thr:{value:.74}});
    // (since v134) the streaks' bright pass: stricter, on brightness not the strongest channel (so the cyan and amber rings under
    // the men and the team strobes don't streak), and each of the four taps cut on its own before they're averaged (a lamp's head
    // a few pixels across still counts; averaged first, it was lost in the dark round it)
    POST.M.sbright=mk(`uniform sampler2D tSrc;uniform vec2 px;uniform float thr;varying vec2 vUv;
      vec3 s(vec2 o){vec3 c=texture2D(tSrc,vUv+o*px).rgb;float k=clamp((dot(c,vec3(.2126,.7152,.0722))-thr)/(1.-thr),0.,1.);return c*k*k;}
      void main(){gl_FragColor=vec4((s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.25,1.);}`,
      {tSrc:{value:null},px:{value:new T.Vector2()},thr:{value:.86}});
    // a 9-tap Gaussian in five bilinear taps, one direction at a time (the streaks: horizontal only, at growing steps)
    POST.M.blur=mk(`uniform sampler2D tSrc;uniform vec2 dir;varying vec2 vUv;
      void main(){vec3 c=texture2D(tSrc,vUv).rgb*.2270;
        c+=(texture2D(tSrc,vUv+dir*1.3846).rgb+texture2D(tSrc,vUv-dir*1.3846).rgb)*.3162;
        c+=(texture2D(tSrc,vUv+dir*3.2308).rgb+texture2D(tSrc,vUv-dir*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,
      {tSrc:{value:null},dir:{value:new T.Vector2()}});
    POST.M.down=mk(`uniform sampler2D tSrc;uniform vec2 px;varying vec2 vUv;
      void main(){gl_FragColor=vec4((texture2D(tSrc,vUv-px).rgb+texture2D(tSrc,vUv+px).rgb+texture2D(tSrc,vUv+vec2(px.x,-px.y)).rgb+texture2D(tSrc,vUv+vec2(-px.x,px.y)).rgb)*.25,1.);}`,
      {tSrc:{value:null},px:{value:new T.Vector2()}});
    // the final pass (since v134): the sharpen, the bloom and the streaks added, the grade (GRADE above), the vignette and the grain
    const G=POST.g={lift:new T.Vector3(),gamma:new T.Vector3(1,1,1),gain:new T.Vector3(1,1,1),sh:new T.Vector3(),hi:new T.Vector3(),push:new T.Vector3(),
      sat:{value:1},vib:{value:0},vig:{value:GRADE_FX.vig},hk:{value:0},str:1,exp:1,al:0,k:null,map:null,st:null,dark:false,t:null,dipT:-1e9,dipK:0};
    POST.M.final=mk(`uniform sampler2D tScene,tB1,tB2,tS;uniform float bloom1,bloom2,streak,streakMax,sharp,time,grain,vig,sat,vib,bal,hiFrom,uHk,warmK,blackK;
      uniform vec3 uLift,uGamma,uGain,uSh,uHi,uPush,uBlack;uniform vec2 knee,res;varying vec2 vUv;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float Y(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
      void main(){
        vec3 c=texture2D(tScene,vUv).rgb;
        if(sharp>0.){   // a contrast-adaptive sharpen on brightness only (AMD's CAS, its five-tap form): less where the contrast is already
          vec2 p=1./res;float l=Y(c),n=Y(texture2D(tScene,vUv+vec2(0.,p.y)).rgb),s=Y(texture2D(tScene,vUv-vec2(0.,p.y)).rgb),   // high, held
            e=Y(texture2D(tScene,vUv+vec2(p.x,0.)).rgb),w=Y(texture2D(tScene,vUv-vec2(p.x,0.)).rgb);   // inside its neighbours (no halos),
          float mn=min(l,min(min(n,s),min(e,w))),mx=max(l,max(max(n,s),max(e,w)));   // and before the bloom (which isn't sharpened)
          float k=-sqrt(clamp(min(mn,1.-mx)/max(mx,1e-4),0.,1.))*sharp;
          c+=clamp((l+(n+s+e+w)*k)/(1.+4.*k),mn,mx)-l;}
        c+=texture2D(tB1,vUv).rgb*bloom1;   // the bloom; its wider level and the streaks only where they're on (a branch on a uniform:
        if(bloom2>0.)c+=texture2D(tB2,vUv).rgb*bloom2;   // the same way for every pixel, so a phone at tier 1 or in the lab reads
        if(streak>0.)c+=min(texture2D(tS,vUv).rgb*streak,vec3(streakMax))*vec3(.75,.86,1.);   // neither picture; the streaks a little cool, like a lens's)
        c=pow(max(uGain*(c+uLift*(1.-c)),0.),1./uGamma);                                 // lift, gamma, gain
        c*=1.+uHk*smoothstep(knee.x,knee.y,Y(c));                                        // the top opened: lit ground, lamps and fire, not the shadows
        float l=Y(c);c+=uSh*(1.-smoothstep(0.,bal,l))+uHi*smoothstep(hiFrom,1.,l)+uPush*(1.-l);   // cool shadows, warm highlights, the alarm
        l=Y(c);float hiC=max(c.r,max(c.g,c.b)),ch=hiC-min(c.r,min(c.g,c.b)),ich=1./max(ch,1e-4);
        float warm=clamp((c.r-c.b)*ich,0.,1.)*clamp((c.r-c.g)*2.*ich,0.,1.)*(1.-smoothstep(.45,.7,l));   // an orange or red surface, not a light
        c=clamp(mix(vec3(l),c,sat+vib*smoothstep(.05,.22,ch)*(1.-warmK*warm)),0.,1.);   // colour, more where there's colour already
        c=c*blackK+uBlack;                                                               // the blacks lifted a little, toward blue-green
        vec2 q=vUv-.5;c*=1.-vig*dot(q,q)*1.6;                                            // vignette
        c+=(h(floor(vUv*res)+fract(time*7.31)*vec2(91.7,47.3))-.5)*grain;              // film grain (and dither)
        gl_FragColor=vec4(c,1.);}`,
      {tScene:{value:null},tB1:{value:null},tB2:{value:null},tS:{value:null},bloom1:{value:1.0},bloom2:{value:.65},streak:{value:0},streakMax:{value:GRADE_FX.streakMax},sharp:{value:GRADE_FX.sharp},time:{value:0},grain:{value:GRADE_FX.grain},
       vig:G.vig,sat:G.sat,vib:G.vib,uHk:G.hk,bal:{value:GRADE_FX.bal},hiFrom:{value:GRADE_FX.hiFrom},knee:{value:new T.Vector2(GRADE_FX.knee[0],GRADE_FX.knee[1])},warmK:{value:GRADE_FX.warmK},blackK:{value:GRADE_FX.blackK},uBlack:{value:new T.Vector3().fromArray(GRADE_FX.black)},uLift:{value:G.lift},uGamma:{value:G.gamma},uGain:{value:G.gain},uSh:{value:G.sh},uHi:{value:G.hi},uPush:{value:G.push},res:{value:new T.Vector2()}});
    POST.ok=true;
  }catch(e){POST.ok=false;}
  if(typeof renderer!=='undefined'&&renderer)POST.expo0=renderer.toneMappingExposure;   // (1.2, scene.js's initGL: the grade's exposure is against it)
  POST.tier=matchMedia('(pointer:coarse)').matches?1:2;
  try{const q=new URLSearchParams(location.search).get('gfx');if(q!=null&&/^[012]$/.test(q)){POST.tier=+q;POST.manual=true;}}catch(e){}
}
// the off-screen pictures, at the drawing buffer's size (from resize)
function postSize(){
  if(!POST.ok)return;const v=renderer.getDrawingBufferSize(new T.Vector2()),w=Math.max(1,v.x|0),h=Math.max(1,v.y|0);
  if(w===POST.w&&h===POST.h&&POST.rt)return;POST.w=w;POST.h=h;
  for(const k of['rt','b1','b2','c1','c2','s1','s2'])if(POST[k]){POST[k].dispose();POST[k]=null;}
  const lin={minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,stencilBuffer:false};
  // (round 1's end: the scene's picture asks for a stencil as well, which it never uses: three gives a target with depth alone 16 bits
  //  of it, and one with a stencil 24. At 16 the picture couldn't tell two faces a quarter of a metre apart from the widest view, so
  //  wherever a prop's parts sat in different meshes (props.js's classes: a road barrier's striped cap over its concrete body) the
  //  one drawn later won and the stripes went grey at a phone's tier and above, and not at tier 0, which draws to the screen's own
  //  24 bits. At 24 it's a millimetre. Twice the depth's memory, a third more for the whole multisampled target; not measured on a phone.)
  const dep={depthBuffer:true,stencilBuffer:true};
  POST.rt=renderer.capabilities.isWebGL2?new T.WebGLMultisampleRenderTarget(w,h,Object.assign({},lin,dep)):new T.WebGLRenderTarget(w,h,Object.assign({},lin,dep));
  POST.rt.texture.encoding=T.sRGBEncoding;   // (the scene writes what the screen would show)
  const q=d=>new T.WebGLRenderTarget(Math.max(1,(w/d)|0),Math.max(1,(h/d)|0),Object.assign({depthBuffer:false},lin));
  POST.b1=q(4);POST.b2=q(4);POST.c1=q(8);POST.c2=q(8);POST.s1=q(8);POST.s2=q(8);   // (s1, s2 since v134: the streaks)
}
/* which preset: the place (MAPID), dark when most of its lamps are off (Level 2's panel, Depot 9's power cut: by the lamps, not the
   light rig, so the lighting can change under it), the loadout screen its own */
function gradeDark(){let n=0,off=0;for(const L of(typeof lamps!=='undefined'?lamps:[])){if(L.fire||(L.floor&&L.floor!==curFloor))continue;n++;if(L.off)off++;}return n>0&&off>=n*.8;}
function gradeKey(){if(typeof state!=='undefined'&&state==='equip')return'equip';const k=GRADE[MAPID]&&MAPID!=='equip'?MAPID:'night';return gradeDark()&&GRADE[k+'dark']?k+'dark':k;}
// their alarm: a radio call going out or men on their way (hunt.js's threatOn), Depot 9's alarm back until its backup's in
function gradeAlarm(){return(typeof threatOn==='function'&&threatOn())||(typeof dep!=='undefined'&&typeof depOn==='function'&&depOn()&&dep.alarmT>=0&&simT-dep.alarmT<(typeof DEP_T!=='undefined'?DEP_T.backup:60));}
// the grade this frame: eased toward the preset (straight to it on another map or screen), the alarm's push, and the exposure, which dips
// when the power's cut and comes back over GRADE_FX.adapt s (the eyes adjusting; a uniform in r128, nothing recompiles)
function postGrade(now){
  const G=POST.g;if(!G)return;const fx=GRADE_FX,k=gradeKey(),P=GRADE[k],dt=G.t==null?0:clamp(now-G.t,0,.5);G.t=now;
  const st=typeof state!=='undefined'?state:'',dark=/dark$/.test(k),snap=G.k==null||G.map!==MAPID||G.st!==st;
  if(snap)G.dipT=-1e9;else if(dark!==G.dark){G.dipT=now;G.dipK=dark?-(P.dip??fx.dip):fx.flare;G.dipA=P.adapt??fx.adapt;G.exp=P.exp;}   // (the power off, or back on: the dip or flare carries the change of exposure, so it eases one way)
  G.k=k;G.dark=dark;G.map=MAPID;G.st=st;
  const a=snap?1:1-Math.exp(-dt/fx.ease),v3=(v,p)=>v.set(v.x+(p[0]-v.x)*a,v.y+(p[1]-v.y)*a,v.z+(p[2]-v.z)*a);
  v3(G.lift,P.lift);v3(G.gamma,P.gamma);v3(G.gain,P.gain);v3(G.sh,P.sh);v3(G.hi,P.hi);
  G.sat.value+=(P.sat-G.sat.value)*a;G.vib.value+=(P.vib-G.vib.value)*a;G.hk.value+=((P.hk??0)-G.hk.value)*a;G.str+=((P.streak??1)-G.str)*a;G.vig.value+=((P.vig??fx.vig)-G.vig.value)*a;G.exp+=(P.exp-G.exp)*a;
  G.al+=((gradeAlarm()?1:0)-G.al)*(snap?1:1-Math.exp(-dt/.8));const pk=G.al*(1-fx.alarmPulse*(.5-.5*Math.sin(now*2.6)));/* (it breathes: a cue, not a tint) */G.push.set(fx.alarm[0]*pk,fx.alarm[1]*pk,fx.alarm[2]*pk);
  const t=now-G.dipT,T1=G.dipK<0?G.dipA||fx.adapt:1.5,x=clamp(t/T1,0,1),e=t<0?0:1-x*x*(3-2*x);   // (eased back, a smoothstep)
  renderer.toneMappingExposure=POST.expo0*G.exp*(1+G.dipK*e);
}
function postRender(sc,cam,now){
  if(typeof lgUse==='function')lgUse(sc);   // (the lamps' baked light for this scene, or none: light.js, since v134)
  if(!POST.ok||POST.tier===0||!POST.rt){if(POST.g){renderer.toneMappingExposure=POST.expo0;POST.g.k=null;}renderer.setRenderTarget(null);renderer.render(sc,cam);return;}   // (tier 0 as before: straight to the screen, no grade; back at 1 or 2 the grade starts afresh)
  if(!(now>=0))now=performance.now()/1000;postGrade(now);
  const M=POST.M,Q=POST.quad,pass=(mat,dst)=>{Q.material=mat;renderer.setRenderTarget(dst);renderer.render(POST.scene,POST.cam);};
  renderer.setRenderTarget(POST.rt);renderer.render(sc,cam);
  M.bright.uniforms.thr.value=POST_THR;
  M.bright.uniforms.tSrc.value=POST.rt.texture;M.bright.uniforms.px.value.set(1/POST.w,1/POST.h);pass(M.bright,POST.b1);
  const B=M.blur.uniforms,bw=POST.b1.width,bh=POST.b1.height;
  B.tSrc.value=POST.b1.texture;B.dir.value.set(1/bw,0);pass(M.blur,POST.b2);
  B.tSrc.value=POST.b2.texture;B.dir.value.set(0,1/bh);pass(M.blur,POST.b1);
  const wide=POST.tier>=2,D=M.down.uniforms;
  if(wide){
    D.tSrc.value=POST.b1.texture;D.px.value.set(.5/bw,.5/bh);pass(M.down,POST.c1);
    const cw2=POST.c1.width,ch2=POST.c1.height;
    B.tSrc.value=POST.c1.texture;B.dir.value.set(1/cw2,0);pass(M.blur,POST.c2);
    B.tSrc.value=POST.c2.texture;B.dir.value.set(0,1/ch2);pass(M.blur,POST.c1);
  }
  // the streaks (since v134; tiers 1 and 2): the stricter bright pass into b2 (free once the bloom's blurred), down to an eighth, then
  // two horizontal blurs (steps of 1, then GRADE_FX.streakLen texels): a soft line either side of what's brightest
  const F=M.final.uniforms,fx=GRADE_FX;
  const sk=fx.streak*(POST.g?POST.g.str:1);
  if(sk>.01){
    const S=M.sbright.uniforms;S.tSrc.value=POST.rt.texture;S.px.value.set(1/POST.w,1/POST.h);S.thr.value=fx.streakThr;pass(M.sbright,POST.b2);
    D.tSrc.value=POST.b2.texture;D.px.value.set(.5/bw,.5/bh);pass(M.down,POST.s1);
    const sw=POST.s1.width;
    B.tSrc.value=POST.s1.texture;B.dir.value.set(1/sw,0);pass(M.blur,POST.s2);
    B.tSrc.value=POST.s2.texture;B.dir.value.set(fx.streakLen/sw,0);pass(M.blur,POST.s1);
    F.tS.value=POST.s1.texture;F.streak.value=sk;F.streakMax.value=fx.streakMax;
  }else{F.tS.value=POST.b1.texture;F.streak.value=0;}
  F.tScene.value=POST.rt.texture;F.tB1.value=POST.b1.texture;F.tB2.value=wide?POST.c1.texture:POST.b1.texture;F.bloom1.value=1;F.bloom2.value=wide?.65:0;
  F.sharp.value=fx.sharp;F.grain.value=fx.grain;F.bal.value=fx.bal;F.hiFrom.value=fx.hiFrom;F.knee.value.set(fx.knee[0],fx.knee[1]);F.warmK.value=fx.warmK;F.blackK.value=fx.blackK;F.uBlack.value.fromArray(fx.black);   // (night since v132: colour turned down, the ground came out blue and purple; since v134 GRADE: the D-Day branch that was here is gone with D-Day, its own folder now)
  F.time.value=reduced?0:performance.now()/1000;F.res.value.set(POST.w,POST.h);
  pass(M.final,null);
}
// a phone that can't keep up: two slow spells of 2 s in a row (under ~26 fps) and it steps down a tier; tier 0 draws at 1x too
function postWatch(raw){
  if(POST.manual||POST.tier===0||raw>.2||state!=='play'||paused)return;
  POST.acc+=raw;POST.n++;POST.t+=raw;if(POST.t<2)return;
  const avg=POST.acc/POST.n;POST.acc=POST.n=POST.t=0;
  if(simT<6)return;   // (shaders compiling, sounds decoding: the first seconds are always rough)
  if(avg>.038){if(++POST.slow>=2){POST.slow=0;postTier(POST.tier-1);}}else POST.slow=0;   // (.038: under ~26 fps; a phone held to 30 fps keeps its effects)
}
function postTier(t){POST.tier=clamp(t,0,2);if(POST.tier===0)resize();}

/* ---------- wet ground: a fine tiled bumpiness (a normal map made here) so lamps and torches glint off the wet surface ---------- */
let DETAIL_N=null;
function detailNormalTex(){
  if(DETAIL_N)return DETAIL_N;
  const N=256,h=new Float32Array(N*N),r=rng(91);
  const oct=(cells,amp)=>{const g=new Float32Array(cells*cells);for(let i=0;i<g.length;i++)g[i]=r();const v=(i,j)=>g[(((j%cells)+cells)%cells)*cells+(((i%cells)+cells)%cells)];
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const fx=x/N*cells,fy=y/N*cells,x0=Math.floor(fx),y0=Math.floor(fy),tx=fx-x0,ty=fy-y0,sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty);
      h[y*N+x]+=amp*((v(x0,y0)*(1-sx)+v(x0+1,y0)*sx)*(1-sy)+(v(x0,y0+1)*(1-sx)+v(x0+1,y0+1)*sx)*sy);}};
  oct(8,1);oct(32,.5);oct(128,.12);   // (the finest octave .4 until v129: it sparkled)
  const c=document.createElement('canvas');c.width=c.height=N;const g2=c.getContext('2d'),img=g2.createImageData(N,N),H=(i,j)=>h[((j+N)%N)*N+((i+N)%N)];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=(H(x+1,y)-H(x-1,y))*3,dy=(H(x,y+1)-H(x,y-1))*3,l=Math.hypot(dx,dy,1),k=(y*N+x)*4;
    img.data[k]=(-dx/l*.5+.5)*255;img.data[k+1]=(-dy/l*.5+.5)*255;img.data[k+2]=(1/l*.5+.5)*255;img.data[k+3]=255;}
  g2.putImageData(img,0,0);
  DETAIL_N=new T.CanvasTexture(c);DETAIL_N.wrapS=DETAIL_N.wrapT=T.RepeatWrapping;DETAIL_N.anisotropy=4;
  return DETAIL_N;
}
// a puddle on a ground picture (Bryan: the puddles were "grey circles"): a ragged outline (an ellipse and two smaller lobes,
// the edge wobbling; the same shape every time for the same spot, so the colour and roughness pictures match) and a damp,
// darker ring round it. kind 'col' paints the colour picture, 'rough' the roughness picture (the puddle mirror-smooth).
// is the ground painted green at a spot? Asked for every puddle, so the picture is read once, small (a read of a big canvas
// for each puddle is slow on a phone), and kept while the painter that asked is still running.
let PUD=null;
function puddleGreen(c,x,y){
  if(!c.getTransform)return false;
  if(!PUD||PUD.cv!==c.canvas){const cv=c.canvas,k=Math.min(1,160/Math.max(cv.width,cv.height)),w=Math.max(1,Math.round(cv.width*k)),h=Math.max(1,Math.round(cv.height*k)),t=document.createElement('canvas');t.width=w;t.height=h;
    const g=t.getContext('2d');g.drawImage(cv,0,0,w,h);PUD={cv,w,h,k,d:g.getImageData(0,0,w,h).data};Promise.resolve().then(()=>{PUD=null;});}
  const m=c.getTransform(),px=clamp(Math.floor((m.a*x+m.c*y+m.e)*PUD.k),0,PUD.w-1),py=clamp(Math.floor((m.b*x+m.d*y+m.f)*PUD.k),0,PUD.h-1),i=(py*PUD.w+px)*4,d=PUD.d;
  return d[i+1]>d[i]&&d[i+1]>(d[i]+d[i+2])*.56;
}
function puddle(c,kind,x,y,rx,ry,a){
  const h=k=>{const v=Math.sin(x*12.9898+y*78.233+k*37.719)*43758.5453;return v-Math.floor(v);};
  const path=sc=>{c.beginPath();for(let lobe=0;lobe<3;lobe++){const ox=lobe?(h(lobe)-.5)*rx*1.1:0,oy=lobe?(h(lobe+3)-.5)*ry*.9:0,s=(lobe?.42+h(lobe+6)*.3:1)*sc,p1=h(9+lobe)*6.3,p2=h(12+lobe)*6.3;
    for(let i=0;i<=30;i++){const t=i/30*Math.PI*2,w=1+.16*Math.sin(3*t+p1)+.09*Math.sin(5*t+p2)+.05*Math.sin(9*t+p1*2);const px=ox+Math.cos(t)*rx*s*w,py=oy+Math.sin(t)*ry*s*w;i?c.lineTo(px,py):c.moveTo(px,py);}c.closePath();}};
  if(kind==='col'&&puddleGreen(c,x,y))return;   // (none on grass, since v133: there the ground's own picture is laid by the paint's colour, the surfaces below, and a darker patch of it read as a stain, not as water)
  c.save();c.translate(x,y);c.rotate(a);
  // (since v129, the environment pass: a wet patch, darker and a little smoother toward its middle, feathered both ways. The
  //  pale sheen of v127 with its hard ring read as ice under a lamp, and a true mirror with any edge at all drew a white line
  //  round itself under the low moon.)
  if(kind==='col'){for(const[sc,al]of[[1.3,.07],[1.14,.09],[1,.12],[.86,.13],[.7,.1]]){c.fillStyle=`rgba(4,8,13,${al})`;path(sc);c.fill();}}
  else for(const[sc,v]of[[1.3,178],[1.14,164],[1,150],[.86,138],[.7,128]]){c.fillStyle=`rgb(${v},${v},${v})`;path(sc);c.fill();}   // (a gentle slope into the wet: any hard step in smoothness caught the low moon as a white outline round the puddle)
  c.restore();
}
// wear on a painted ground (since v127, the look pass: the ground was one flat grey): cracks, patched squares, oil stains, tyre
// marks and the odd drain cover, scattered over a rectangle from a seed of its own (the painters' own random numbers, which
// the colour and roughness pictures share, are left alone). Subtle: it's read as texture, not as things.
function groundDecals(g,seed,x0,y0,x1,y1){
  // (since v129 far fewer and fainter: no patched squares, a few hairline cracks, soft oil stains, tyre marks, drain covers.
  //  The v127 set, laid over the speckle, was most of what made the ground look busy.)
  const r=rng(seed),w=x1-x0,h=y1-y0,A=w*h,R=(a,b)=>a+r()*(b-a);
  g.save();g.beginPath();g.rect(x0,y0,w,h);g.clip();
  g.lineCap='round';g.lineJoin='round';
  for(let i=0;i<A/26000;i++){let x=R(x0,x1),y=R(y0,y1),a=R(0,6.28);g.beginPath();g.moveTo(x,y);const n=3+(r()*5|0);
    for(let k=0;k<n;k++){a+=R(-.7,.7);const d=R(5,14);x+=Math.cos(a)*d;y+=Math.sin(a)*d;g.lineTo(x,y);if(r()<.2){g.moveTo(x,y);const b=a+R(.6,1.3)*(r()<.5?-1:1),e=R(3,8);g.lineTo(x+Math.cos(b)*e,y+Math.sin(b)*e);g.moveTo(x,y);}}
    g.strokeStyle=`rgba(0,0,0,${R(.14,.24).toFixed(3)})`;g.lineWidth=R(.4,.7);g.stroke();}                                   // hairline cracks
  for(let i=0;i<A/60000;i++){const x=R(x0,x1),y=R(y0,y1),rad=R(4,11);g.save();g.translate(x,y);g.rotate(R(0,3.14));g.scale(1,R(.5,.9));
    const gr=g.createRadialGradient(0,0,0,0,0,rad);gr.addColorStop(0,`rgba(6,6,6,${R(.18,.3).toFixed(3)})`);gr.addColorStop(.6,'rgba(8,8,8,.1)');gr.addColorStop(1,'rgba(8,8,8,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,rad,0,7);g.fill();g.restore();}   // oil stains
  for(let i=0;i<A/120000;i++){const x=R(x0,x1),y=R(y0,y1),a=R(0,6.28),len=R(40,110),bend=R(-.012,.012);g.strokeStyle=`rgba(0,0,0,${R(.07,.13).toFixed(3)})`;g.lineWidth=2.2;
    for(const o of[-7,7]){g.beginPath();for(let t=0;t<=len;t+=6){const aa=a+bend*t,px=x+Math.cos(a+bend*t/2)*t-Math.sin(aa)*o,py=y+Math.sin(a+bend*t/2)*t+Math.cos(aa)*o;t?g.lineTo(px,py):g.moveTo(px,py);}g.stroke();}}   // tyre marks
  for(let i=0;i<A/160000;i++){const x=R(x0+10,x1-10),y=R(y0+10,y1-10);g.fillStyle='rgba(10,12,14,.75)';g.fillRect(x-4,y-4,8,8);g.strokeStyle='rgba(150,158,166,.22)';g.lineWidth=.7;g.strokeRect(x-4,y-4,8,8);
    g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=.6;for(const k of[-2,0,2]){g.beginPath();g.moveTo(x-3,y+k);g.lineTo(x+3,y+k);g.stroke();}}   // drain covers
  g.restore();
}
// Soft contact shadows baked into a ground picture (since v129): a dark halo round every object's footprint, tight and dark
// right at its foot and wide and faint beyond, so things sit on the ground instead of floating over it (the moon's own shadows
// only fall one way). g's transform maps world units; S is its px per unit (a canvas shadow's blur is in px, whatever the
// transform). Taller things shade further. Before v129 the big map had a hard-edged dark rectangle 3 units out instead.
const GAO_SKIP=new Set(['fence','water','pit','fortwall','void','gate','rail','window','wtower','tower','relay','cliff','drop','door']);
function groundAO(g,list,S){
  g.save();g.shadowOffsetX=0;g.shadowOffsetY=0;
  for(const[k,a]of[[.38,.5],[1.25,.34]])for(const o of list){
    if(GAO_SKIP.has(o.kind)||o.noAO||o.door)continue;const hgt=typeof objHeight==='function'?objHeight(o):12;if(!(hgt>0))continue;
    const R=clamp(hgt*.5,3.5,13)*k;g.shadowColor=`rgba(0,0,0,${a})`;g.shadowBlur=R*S*2;g.fillStyle=`rgba(0,0,0,${a*.9})`;
    if(o.kind==='barrel'||o.kind==='ctank'||o.kind==='tank'||o.kind==='gtower'){g.beginPath();g.arc(o.x+o.w/2,o.y+o.h/2,Math.min(o.w,o.h)/2-.5,0,7);g.fill();}
    else g.fillRect(o.x+.6,o.y+.6,o.w-1.2,o.h-1.2);
  }
  g.restore();
}
// Painted ground, the designed kind (since v129): surfaces with an edge and a purpose instead of one grey sheet. Each takes a
// colour picture's context g (its transform maps world units) and, where given, the roughness picture's q.
const GM={
  yellow:'rgba(214,170,42,.82)',white:'rgba(214,220,226,.8)',   // (since v134 most of the maps' paint goes through PAVE.lay and PAVE.wear: chipped, broken and laid at about seven tenths)
  // a paved surface: its colour, a kerb line round it, joints every `joint` units (a dark line with a faint lit edge)
  slab(g,q,x,y,w,h,o){o=o||{};g.fillStyle=o.col||'#454a51';g.fillRect(x,y,w,h);if(q){const v=o.rough??168;q.fillStyle=`rgb(${v},${v},${v})`;q.fillRect(x,y,w,h);}
    if(o.joint&&o.seed)PAVE.slabs(g,x,y,w,h,o.joint,o.seed,o);   // (since v134: one slab in ten another tone, cracked or stained, its joints broken in places)
    else if(o.joint){for(const[col,off]of[['rgba(0,0,0,.3)',.5],['rgba(255,255,255,.04)',1.4]]){g.strokeStyle=col;g.lineWidth=.9;g.beginPath();
      for(let X=x+o.joint;X<x+w-1;X+=o.joint){g.moveTo(X+off,y);g.lineTo(X+off,y+h);}for(let Y=y+o.joint;Y<y+h-1;Y+=o.joint){g.moveTo(x,Y+off);g.lineTo(x+w,Y+off);}g.stroke();}}
    if(o.kerb){g.strokeStyle=o.kerb===true?'#69707a':o.kerb;g.lineWidth=2.2;g.strokeRect(x+1.1,y+1.1,w-2.2,h-2.2);g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=.8;g.strokeRect(x+2.6,y+2.6,w-5.2,h-5.2);}},
  line(g,pts,w,col,dash){g.save();g.strokeStyle=col||GM.white;g.lineWidth=w||1.6;g.lineCap='butt';g.lineJoin='round';if(dash)g.setLineDash(dash);g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.restore();},
  rect(g,x,y,w,h,col,lw){g.strokeStyle=col||GM.yellow;g.lineWidth=lw||1.6;g.strokeRect(x,y,w,h);},
  // hazard hatching inside a rectangle
  hatch(g,x,y,w,h,col,step){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.strokeStyle=col||GM.yellow;g.lineWidth=(step||9)*.36;g.beginPath();for(let k=-h;k<w+h;k+=step||9){g.moveTo(x+k,y+h);g.lineTo(x+k+h,y);}g.stroke();g.restore();g.strokeStyle=col||GM.yellow;g.lineWidth=1.4;g.strokeRect(x,y,w,h);},
  // parking bays: n of them side by side along x (dir 'x') or y, each bw wide and len deep, open on one side
  bays(g,x,y,n,bw,len,dir,col){g.strokeStyle=col||GM.white;g.lineWidth=1.5;g.beginPath();
    for(let k=0;k<=n;k++){if(dir==='y'){g.moveTo(x,y+k*bw);g.lineTo(x+len,y+k*bw);}else{g.moveTo(x+k*bw,y);g.lineTo(x+k*bw,y+len);}}
    if(dir==='y'){g.moveTo(x+len,y);g.lineTo(x+len,y+n*bw);}else{g.moveTo(x,y);g.lineTo(x+n*bw,y);}g.stroke();},
  arrow(g,x,y,ang,L,col){g.save();g.translate(x,y);g.rotate(ang);g.fillStyle=col||GM.white;g.beginPath();g.moveTo(-L/2,-1.6);g.lineTo(L*.1,-1.6);g.lineTo(L*.1,-5);g.lineTo(L/2,0);g.lineTo(L*.1,5);g.lineTo(L*.1,1.6);g.lineTo(-L/2,1.6);g.closePath();g.fill();g.restore();},
  // a helipad: a ring, an H, and its square
  pad(g,x,y,r){g.fillStyle='rgba(20,24,28,.55)';g.beginPath();g.arc(x,y,r+7,0,7);g.fill();g.strokeStyle=GM.yellow;g.lineWidth=2.6;g.beginPath();g.arc(x,y,r,0,7);g.stroke();
    g.strokeStyle='rgba(214,220,226,.5)';g.lineWidth=1;g.beginPath();g.arc(x,y,r+5,0,7);g.stroke();
    g.fillStyle=GM.white;const a=r*.36,b=r*.5,t=r*.15;g.fillRect(x-a-t/2,y-b,t,b*2);g.fillRect(x+a-t/2,y-b,t,b*2);g.fillRect(x-a,y-t/2,a*2,t);},
  text(g,txt,x,y,size,col,ang){g.save();g.translate(x,y);if(ang)g.rotate(ang);g.fillStyle=col||GM.white;g.font=`bold ${size}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,0,0);g.restore();},
  // a track of compacted gravel through rough ground: soft at its edges, two faint ruts
  track(g,pts,w,col){g.save();g.lineCap='round';g.lineJoin='round';for(const[k,a]of[[1.5,.22],[1.18,.4],[.9,.6]]){g.globalAlpha=a;g.strokeStyle=col||'#4a4c48';g.lineWidth=w*k;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();}
    g.globalAlpha=1;g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=2.2;for(const o of[-w*.24,w*.24]){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0]+o,p[1]):g.moveTo(p[0]+o,p[1]));g.stroke();}g.restore();},
  // a road: asphalt with a kerb line either side, white edge lines and a dashed centre line
  road(g,q,pts,w,o){o=o||{};const path=c=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));};g.save();g.lineCap=o.cap||'butt';g.lineJoin='round';
    g.strokeStyle='#5d646c';g.lineWidth=w+4;path(g);g.stroke();g.strokeStyle=o.col||'#1d2025';g.lineWidth=w;path(g);g.stroke();g.restore();
    if(q){const v=o.q??PAVE.Q.wet+4;q.save();q.globalCompositeOperation='darken';q.lineCap=o.cap||'butt';q.lineJoin='round';q.strokeStyle=`rgb(${v},${v},${v})`;q.lineWidth=w;path(q);q.stroke();q.restore();}   // (wet asphalt since v134, .56, it was .63; and no rougher than what's under it, so the puddles PAVE has laid there stay, not cut off along the road's edge)
    const M=o.L||g;M.save();M.lineCap=o.cap||'butt';M.lineJoin='round';M.strokeStyle=GM.white;M.lineWidth=1.2;M.setLineDash([]);   // (the lines into a layer of their own when given one, o.L: PAVE.wear chips them)
    for(const s of[-1,1]){M.beginPath();pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,ox=-dy/L*s*(w/2-2.4),oy=dx/L*s*(w/2-2.4);i?M.lineTo(p[0]+ox,p[1]+oy):M.moveTo(p[0]+ox,p[1]+oy);});M.stroke();}
    M.strokeStyle=o.mid||GM.yellow;M.lineWidth=1.5;M.setLineDash([10,9]);path(M);M.stroke();M.restore();}
};
// (since v134, the AAA pass: the weather on paving and the wear that shows from a phone's distance, the critique's gaps 2 and 7.
//  A rainy night's yard isn't one damp grey: it's wet, with drier patches where it drains and is driven over, damp low spots,
//  puddles along the kerbs, in the low corners and in potholes, cracks run full of tar, strips laid again, slabs stained or
//  cracked, mud carried onto it at its edges, its lines worn and chipped; and open ground has ruts, bare earth and gravel in it.
//  wetGround darkens the paint where the roughness picture says wet (a third, at a puddle's middle), so how wet a place is lives
//  in the roughness picture alone. Each takes the colour picture g and the roughness picture q, either of which may be null
//  (Levels 1 and 2 paint the two apart: the same call with the same seed paints the same patches into each), and draws on
//  random numbers of its own: the painters' own, which their two pictures share, are left as they were.)
const PAVE={
  Q:{wet:164,con:174,dry:212,damp:150,pud:126,tar:136},   // roughness, 0-255: wet asphalt .64, wet concrete .68, a drier patch .83, a damp one .59, a puddle's middle .49, tar .53. Not as smooth as wet ground really is (.2-.35, a puddle .05). Under this night's moon anything smoother than about .45 came back as one glittering white sheet with the view turned toward it (north-east, the way v129 moved the moon away from), a mirror-smooth puddle reflected only the dark night sky, a black hole in a white ring, and one at .36 a white patch that read as ice. And at .55 to .61 (v134's first round) every lamp and the overcast in the ground's nightEnv spread a pale haze over the wet: Depot 9's yard came out lighter, not darker, and the two guards at Kilo Relay's gate lost a third of their contrast against it. So the wet is told mostly by the paint, which wetGround darkens by this picture (sfWet), and by these steps in it; smoother wants the moon's own glint and the sky's sheen kept off the ground, as the water does, and the lamps' streaks drawn as streaks (a later round: they can take sfWet).
  // a soft patch, an ellipse fading to nothing at its edge: c the colour 'r,g,b' at strength a, q the roughness at strength qa;
  // flat: how far out it stays full before it fades (a gentle ramp: any hard step in smoothness drew a white line under the moon)
  soft(g,q,x,y,rx,ry,ang,o){
    for(const[c,v,a]of[[g,o.c,o.a],[q,o.q==null?null:o.q+','+o.q+','+o.q,o.qa??1]]){if(!c||v==null||!(a>0))continue;
      c.save();c.translate(x,y);c.rotate(ang||0);c.scale(1,ry/rx);const gr=c.createRadialGradient(0,0,0,0,0,rx);
      gr.addColorStop(0,`rgba(${v},${a})`);if(o.flat)gr.addColorStop(o.flat,`rgba(${v},${a})`);gr.addColorStop(1,`rgba(${v},0)`);c.fillStyle=gr;c.beginPath();c.arc(0,0,rx,0,7);c.fill();c.restore();}},
  // a puddle: three lobes, smoothest in the middle and a ramp out to the wet round it, never under 40 cm across (a narrower
  // one had its ramp inside a pixel); six random numbers
  pud(g,q,x,y,rx,ry,ang,r){const cs=Math.cos(ang),sn=Math.sin(ang),L=[[0,0,1],[(r()-.5)*rx*1.1,(r()-.5)*ry*.8,.45+r()*.3],[(r()-.5)*rx*1.1,(r()-.5)*ry*.8,.4+r()*.3]];
    for(const[ox,oy,s]of L)PAVE.soft(g,q,x+ox*cs-oy*sn,y+ox*sn+oy*cs,Math.max(4,rx*s),Math.max(4,ry*s),ang,{c:'4,7,10',a:.16,q:PAVE.Q.pud,flat:.5});},
  hit(list,x,y,m){if(list)for(const o of list)if(x>o.x-m&&x<o.x+o.w+m&&y>o.y-m&&y<o.y+o.h+m)return true;return false;},
  // a paved rectangle's weather. o: seed; q its wet roughness; asph: asphalt (strips laid again, tar in its cracks), else
  // concrete; pud the share of it under water (.08); lite the colour its patches lighten toward; avoid: objects to keep the
  // puddles out from under; kerb: the sides a puddle may lie along ('tblr'; '' none), corner false: none in its corners, max: how many tries (80)
  pave(g,q,x,y,w,h,o){
    const r=rng(o.seed),A=w*h,R=(a,b)=>a+r()*(b-a),lite=o.lite||'150,148,142',base=o.q??(o.asph?PAVE.Q.wet:PAVE.Q.con);
    if(q){q.fillStyle=`rgb(${base},${base},${base})`;q.fillRect(x,y,w,h);}
    for(const c of[g,q])if(c){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();}
    for(let i=0,n=Math.ceil(A/9000);i<n;i++){const L=r()<.5;PAVE.soft(g,null,R(x,x+w),R(y,y+h),R(20,100),R(14,60),R(0,3.14),{c:L?lite:'0,0,0',a:L?R(.05,.09):o.asph?R(.08,.14):R(.04,.08)});}   // tone over 2-10 m, lighter and darker: three tones of the one paint in a view (the darker ones fainter since v134's second round, on concrete by half: with wet darkening the paint as well they read as the shadows of things that weren't there)
    if(o.asph)for(let i=0,n=Math.ceil(A/60000);i<n;i++){const vert=r()<.5,L0=R(60,220),W0=R(18,46),px=R(x,x+w),py=R(y,y+h),fresh=r()<.6,pw=vert?W0:L0,ph=vert?L0:W0;   // strips and squares laid again: a newer, darker, smoother black or an old pale one, each with its seam
      if(g){g.fillStyle=fresh?'rgba(0,0,0,.2)':`rgba(${lite},.07)`;g.fillRect(px-pw/2,py-ph/2,pw,ph);g.strokeStyle='rgba(0,0,0,.32)';g.lineWidth=.8;g.strokeRect(px-pw/2,py-ph/2,pw,ph);}
      if(q){const v=fresh?base-18:base+10;q.fillStyle=`rgb(${v},${v},${v})`;q.fillRect(px-pw/2,py-ph/2,pw,ph);}}
    for(let i=0,n=Math.ceil(A/12000);i<n;i++){const dry=r()<.55;PAVE.soft(g,q,R(x,x+w),R(y,y+h),R(25,90),R(18,60),R(0,3.14),dry?{c:lite,a:.05,q:PAVE.Q.dry,qa:R(.6,.9),flat:.25}:{c:'0,0,0',a:.02,q:PAVE.Q.damp,qa:R(.6,.85),flat:.25});}   // drier where it drains and is driven over, damp in the low spots (their darkness from the roughness picture, through wetGround, more than from the paint)
    for(let i=0,n=Math.ceil(A/(o.asph?20000:45000));i<n;i++){let cx=R(x,x+w),cy=R(y,y+h),a=R(0,6.28);const pts=[[cx,cy]],k=3+(r()*6|0),lw=o.asph?R(.9,1.8):R(.5,.9);   // cracks: full of tar on asphalt (dark, and smoother), plain on concrete
      for(let j=0;j<k;j++){a+=R(-.8,.8);const d=R(6,18);cx+=Math.cos(a)*d;cy+=Math.sin(a)*d;pts.push([cx,cy]);}
      for(const[c,col,wd]of[[g,o.asph?'rgba(5,6,8,.55)':'rgba(0,0,0,.34)',lw],[q,o.asph?`rgb(${PAVE.Q.tar},${PAVE.Q.tar},${PAVE.Q.tar})`:null,lw+.8]]){if(!c||!col)continue;c.save();c.lineCap=c.lineJoin='round';c.strokeStyle=col;c.lineWidth=wd;c.beginPath();pts.forEach((p,j)=>j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();c.restore();}}
    const want=A*(o.pud??.08),sides=o.kerb??'tblr';let got=0;   // puddles: along the kerbs, in the corners, in potholes and low spots, until about o.pud of it is under water
    for(let i=0;i<(o.max||80)&&got<want;i++){const kind=r(),s=sides[r()*sides.length|0],t=r(),rx=R(14,44),ry=R(7,15),j=R(-.25,.25),u1=r(),u2=r();let px,py,ang;
      if(kind<.5&&s){const inset=ry*.75+3;ang=(s==='l'||s==='r'?Math.PI/2:0)+j*.3;if(s==='t'||s==='b'){px=x+rx+t*Math.max(1,w-2*rx);py=s==='t'?y+inset:y+h-inset;}else{px=s==='l'?x+inset:x+w-inset;py=y+rx+t*Math.max(1,h-2*rx);}}
      else if(kind<.7&&o.corner!==false){px=u1<.5?x+rx*.6+4:x+w-rx*.6-4;py=u2<.5?y+ry*.9+4:y+h-ry*.9-4;ang=j;}
      else{px=x+20+t*Math.max(1,w-40);py=y+20+u1*Math.max(1,h-40);ang=u2*3.14;}
      const small=kind>=.7,sx=small?rx*.5:rx,sy=small?ry*.7:ry;
      if(PAVE.hit(o.avoid,px,py,4)){for(let k=0;k<6;k++)r();continue;}   // (as many random numbers as a puddle takes: the colour and the roughness pictures stay in step)
      if(small&&o.asph&&g){g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(px,py,sx*1.15,sy*1.2,ang,0,7);g.fill();}   // a pothole's broken edge
      PAVE.pud(g,q,px,py,sx,sy,ang,r);got+=Math.PI*sx*sy*.6;}
    for(const c of[g,q])if(c)c.restore();
  },
  // a slab floor's joints and wear, in place of GM.slab's plain grid: one slab in eight to twelve another tone, cracked or
  // stained, and the joints broken or gone in places (colour only)
  slabs(g,x,y,w,h,j,seed,o){const r=rng(seed),R=(a,b)=>a+r()*(b-a),segs=[[],[]];o=o||{};
    for(let Y=y;Y<y+h-1;Y+=j)for(let X=x;X<x+w-1;X+=j){const k=r(),sw=Math.min(j,x+w-X),sh=Math.min(j,y+h-Y);
      if(k<.04){g.fillStyle=`rgba(0,0,0,${R(.13,.22).toFixed(3)})`;g.fillRect(X,Y,sw,sh);}   // darker: newer, or damp right through
      else if(k<.065){g.fillStyle=`rgba(${o.lite||'160,158,150'},${R(.06,.1).toFixed(3)})`;g.fillRect(X,Y,sw,sh);}   // paler
      else if(k<.09){const a0=[X+R(0,sw),Y],a1=[X+R(.3,.7)*sw,Y+R(.3,.7)*sh],a2=[X+sw,Y+R(0,sh)];g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=R(.7,1.1);g.beginPath();g.moveTo(...a0);g.lineTo(...a1);g.lineTo(...a2);g.stroke();}   // cracked across
      else if(k<.105)PAVE.soft(g,null,X+R(.3,.7)*sw,Y+R(.3,.7)*sh,R(.2,.4)*sw,R(.15,.3)*sh,R(0,3),{c:r()<.5?'40,26,14':'6,6,6',a:R(.2,.32)});   // a rust or oil stain
      for(const[on,len,ax]of[[X>x,sh,1],[Y>y,sw,0]]){if(!on)continue;const b=r();if(b<.07)continue;const part=b<.13?R(.3,.7):1,s0=b<.13&&r()<.5?1-part:0;
        segs[b<.3?1:0].push(ax?[X,Y+len*s0,X,Y+len*(s0+part)]:[X+len*s0,Y,X+len*(s0+part),Y]);}}
    for(const[col,off]of[[o.jc||'rgba(0,0,0,.3)',.5],['rgba(255,255,255,.04)',1.4]])for(let s=0;s<2;s++){g.strokeStyle=col;g.globalAlpha=s?.5:1;g.lineWidth=.9;g.beginPath();
      for(const[a,b,c,d]of segs[s]){const v=a===c;g.moveTo(a+(v?off:0),b+(v?0:off));g.lineTo(c+(v?off:0),d+(v?0:off));}g.stroke();}
    g.globalAlpha=1;},
  // mud carried onto paving from the dirt beside it, 0.5 to 2 m in, along the sides of a rectangle that meet dirt (colour only)
  mud(g,x,y,w,h,sides,seed){if(!g)return;const r=rng(seed),R=(a,b)=>a+r()*(b-a);
    for(const s of sides){const hor=s==='t'||s==='b',len=hor?w:h;for(let d=0;d<len;d+=R(4,10)){if(r()<.35)continue;const into=Math.pow(r(),1.6)*16,rad=R(3,11)*(1-into/24);
      const px=hor?x+d:(s==='l'?x+into:x+w-into),py=hor?(s==='t'?y+into:y+h-into):y+d;PAVE.soft(g,null,px,py,rad*R(1,2.2),rad,hor?0:Math.PI/2,{c:'54,45,33',a:R(.2,.45),flat:.2});}}},
  // open ground broken up every 15 to 25 m: a pair of ruts, bare earth, a damper hollow, a scatter of gravel or a drier patch
  // of grass, one to each cell of a 20 m grid, none where skip(x,y) says it's paved or built on (colour only)
  field(g,x0,y0,x1,y1,seed,skip){if(!g)return;const r=rng(seed),C=200,R=(a,b)=>a+r()*(b-a);
    for(let Y=y0;Y<y1;Y+=C)for(let X=x0;X<x1;X+=C){const x=X+R(25,C-25),y=Y+R(25,C-25),k=r()*5|0,a=R(0,6.28),s=R(.7,1.3);if(skip&&skip(x,y))continue;
      if(k===0){const L0=R(50,110)*s,bend=R(-.01,.01);g.save();g.strokeStyle='rgba(48,41,30,.5)';g.lineWidth=3.4;g.lineCap='round';
        for(const off of[-7,7]){g.beginPath();for(let t=0;t<=L0;t+=6){const aa=a+bend*t,px=x+Math.cos(a+bend*t/2)*(t-L0/2)-Math.sin(aa)*off,py=y+Math.sin(a+bend*t/2)*(t-L0/2)+Math.cos(aa)*off;t?g.lineTo(px,py):g.moveTo(px,py);}g.stroke();}g.restore();}   // ruts
      else if(k===1){PAVE.soft(g,null,x,y,R(18,40)*s,R(12,26)*s,a,{c:'64,52,36',a:.6,flat:.35});PAVE.soft(g,null,x+R(-14,14),y+R(-10,10),R(10,22)*s,R(8,16)*s,a+1,{c:'64,52,36',a:.5,flat:.3});}   // bare earth
      else if(k===2)PAVE.soft(g,null,x,y,R(30,60)*s,R(20,40)*s,a,{c:'0,0,0',a:.22,flat:.3});   // a damper hollow
      else if(k===3){for(let i=0;i<60;i++){const d=Math.sqrt(r())*30*s,b=R(0,6.28),z=R(1,2.4);g.fillStyle=`rgba(${110+r()*30|0},${108+r()*26|0},${100+r()*20|0},.4)`;g.fillRect(x+Math.cos(b)*d,y+Math.sin(b)*d,z,z*R(.6,1));}}   // gravel
      else PAVE.soft(g,null,x,y,R(30,60)*s,R(20,40)*s,a,{c:'92,98,58',a:.22,flat:.3});}},   // a drier patch of grass
  // a quay's or a bank's wet edge: half a metre darker and smoother where the water laps at it. Each [x0,y0,x1,y1,s] a straight
  // edge along x or y, s the side the land is on (+1 or -1, across it)
  edge(g,q,list){for(const[x0,y0,x1,y1,s]of list){const hor=y0===y1,d=4.5;for(const[c,col,a]of[[g,'6,10,13',.62],[q,`${PAVE.Q.pud},${PAVE.Q.pud},${PAVE.Q.pud}`,1]]){if(!c)continue;
    const gr=hor?c.createLinearGradient(0,y0,0,y0+s*d):c.createLinearGradient(x0,0,x0+s*d,0);gr.addColorStop(0,`rgba(${col},${a})`);gr.addColorStop(1,`rgba(${col},0)`);c.fillStyle=gr;
    if(hor)c.fillRect(Math.min(x0,x1),s>0?y0:y0-d,Math.abs(x1-x0),d);else c.fillRect(s>0?x0:x0-d,Math.min(y0,y1),d,Math.abs(y1-y0));}}},
  // painted lines worn: draw them into PAVE.lay(g) (a layer the size of g's picture, with its transform), then PAVE.wear(g,L,seed)
  // wears them and lays them down at about seven tenths (with GM's own .8). Worn, never broken (since v134's second round): small
  // chips that take part of the paint, none more than a pixel and a half across or more than half of it, and soft worn patches a
  // little bigger that thin it; so a line two pixels wide is mottled along its length but never cut. The first round's chips took
  // all the paint over 3 to 8 pixels, and from a phone's distance a solid edge line read as a dashed one and dashes went missing.
  lay(g){const c=PAVE.L||(PAVE.L=document.createElement('canvas')),cv=g.canvas;c.width=cv.width;c.height=cv.height;const L=c.getContext('2d');L.setTransform(g.getTransform());return L;},
  chips(n,seed,soft){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),r=rng(seed);
    if(soft)for(let i=0;i<n*n/700;i++){const px=r()*n,py=r()*n,rad=3+r()*6,gr=x.createRadialGradient(px,py,0,px,py,rad),a=(.22+r()*.22).toFixed(2);gr.addColorStop(0,`rgba(0,0,0,${a})`);gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(px-rad,py-rad,rad*2,rad*2);}
    else for(let i=0;i<n*n/45;i++){x.fillStyle=`rgba(0,0,0,${(.2+r()*.32).toFixed(2)})`;const z=.6+r()*.9;x.fillRect(r()*n,r()*n,z*(.6+r()*.8),z*(.6+r()*.8));}return c;},
  wear(g,L,seed){const cv=L.canvas;L.save();L.setTransform(1,0,0,1,0,0);L.globalCompositeOperation='destination-out';
    for(const[n,soft]of[[128,0],[97,1]]){L.fillStyle=L.createPattern(PAVE.chips(n,seed+n,soft),'repeat');L.fillRect(0,0,cv.width,cv.height);}
    L.restore();g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=.86;g.drawImage(cv,0,0);g.restore();cv.width=cv.height=1;}
};
// the water of every map. Since v132 (Bryan, after v131: "Water looks bad"; it was one flat blue sheet of noise with a ruled
// edge): night water. Nearly black, with the sky and the lamps in it (nightEnv); three layers of wavelets drifting across
// each other, laid out in the world's own units; glints where a wavelet tips the bright part of the overcast toward the eye;
// raindrops' rings; and a shore: the water thins to nothing at the waterline so the sand shows through the shallows, the
// waterline creeps in and out, foam lies along it and thin lines of it come in.
//   waterMat({land:[[x0,z0,x1,z1],..], lap, fade, foam})   land: up to three rectangles of ground the water lies against
//   (map units), lap: how far the waterline moves, fade: how wide the shallows are, foam: how much of it (a quay: little)
//   wander: how far in and out its line wanders along a beach (SHORE_W, 1.6 m; 0 with lap 0, a quay's); the mesh wants to reach that
//   far in over the land
// uGl (in the material's userData.water) is the glints: how steep the long swell is, how tight a glint, how bright, and how
// much of it is left on the glassy patches between the gusts (steep, loose and everywhere, it came out as white floes). The
// glints are the game's own: a light that keeps ahead of the camera, so there's some life in the water whichever way it's
// turned, and only on the wavelets' crests; the moon's and the lamps' real shine on it is turned down to a trace.
// render moves WATER_U.uT; the mesh wants renderOrder -1 (it's see-through at its edge, and must be drawn before the glows).
const WATER_U={uT:{value:0},uRain:{value:1}};
let WATER_N=null;
function waterNormalTex(){   // the wavelets' slopes (red, green) and height (blue): 22 sine waves a tile, whole cycles so it tiles, most running one way like wind-blown water, crests sharpened
  if(WATER_N)return WATER_N;
  const N=128,r=rng(9127),W=[];
  while(W.length<22){const f=2+Math.floor(r()*r()*19),a=(r()-.5)*2.4+(W.length%4?0:1.5),kx=Math.round(Math.cos(a)*f),ky=Math.round(Math.sin(a)*f);if(kx||ky)W.push([kx,ky,r()*6.2832,1/Math.pow(Math.hypot(kx,ky),1.15)]);}
  const h=new Float32Array(N*N),TAU=6.2832/N;let lo=1e9,hi=-1e9;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){let s=0;for(const[kx,ky,p,am]of W){const v=.5+.5*Math.sin(TAU*(kx*i+ky*j)+p);s+=am*(v*Math.sqrt(v)*2-1);}h[j*N+i]=s;if(s<lo)lo=s;if(s>hi)hi=s;}
  const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),at=(a,b)=>h[((b+N)%N)*N+(a+N)%N];
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const dx=(at(i+1,j)-at(i-1,j))*1.9,dy=(at(i,j+1)-at(i,j-1))*1.9,k=(j*N+i)*4;
    im.data[k]=clamp(.5-dx*.5,0,1)*255;im.data[k+1]=clamp(.5-dy*.5,0,1)*255;im.data[k+2]=(h[j*N+i]-lo)/(hi-lo)*255;im.data[k+3]=255;}
  x.putImageData(im,0,0);WATER_N=new T.CanvasTexture(c);WATER_N.wrapS=WATER_N.wrapT=T.RepeatWrapping;return WATER_N;
}
// where a beach's waterline lies (since v134's second round: it ran ruler-straight along the land's edge, the critique's gap): a
// slow wander in and out by the world's own position, -1 to 1: three waves about 46 m, 23 m and 10 m long, each running its own way (a shore along x and one along z both wander). The water's shader has the same
// sum (SHORE_GLSL), so a level's painter can lay its wet sand along the same line (shoreShift), and the water a level lays against
// a beach reaches SHORE_W in over the land for it (a quay's doesn't wander: waterMat's wander 0)
const SHORE_W=16,SHORE_GLSL='float shoreWob(vec2 p){return .45*sin(p.x*.0117+p.y*.0071+2.9)+.35*sin(p.x*.0166-p.y*.022+1.)+.2*sin(-p.x*.0291+p.y*.0547+.7);}';
function shoreWob(x,z){return .45*Math.sin(x*.0117+z*.0071+2.9)+.35*Math.sin(x*.0166-z*.022+1)+.2*Math.sin(-x*.0291+z*.0547+.7);}
// paint along a shore moved in and out with it: draw(c) paints as for a straight shore, and it's laid down again a strip at a time
// (a unit wide), each moved across the shore by SHORE_W times shoreWob there. along 'x': the shore runs along x at z (it moves in
// z), 'z': along z at x. x0..x1 the stretch along it
function shoreShift(c,along,at,x0,x1,draw){if(!c)return;
  for(let t=x0;t<x1;t+=1){const d=SHORE_W*(along==='x'?shoreWob(t+.5,at):shoreWob(at,t+.5));c.save();c.beginPath();if(along==='x'){c.rect(t,-1e5,1.04,2e5);c.clip();c.translate(0,d);}else{c.rect(-1e5,t,2e5,1.04);c.clip();c.translate(d,0);}draw(c);c.restore();}}
function waterMat(o={}){
  const m=new T.MeshStandardMaterial({color:new T.Color(.0035,.0058,.0085),roughness:.16,metalness:0,transparent:true});   // (a material's colour is taken as light: even 0x02060b came out a strong blue under the night's sky light. This is black, and the sky in it is what you see)
  const env=nightEnv();if(env){m.envMap=env;m.envMapIntensity=.5;}
  const far=[9e6,9e6,9e6,9e6],land=(o.land||[]).concat([far,far,far]).slice(0,3).map(q=>new T.Vector4(q[0],q[1],q[2],q[3]));
  const U={uT:WATER_U.uT,uRain:WATER_U.uRain,uRip:{value:waterNormalTex()},uLand:{value:land},uShore:{value:new T.Vector3(o.lap??2.2,o.fade??24,o.foam??1)},uShal:{value:o.shallow?new T.Color(o.shallow):new T.Color(.022,.034,.034)},uWand:{value:o.wander??(o.lap===0?0:SHORE_W)},uGl:{value:new T.Vector4(.06,1600,.5,.22)}};
  m.userData.water=U;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);const lg=typeof lgShare==='function'&&lgShare(s);   // (the light grid's uniforms and lgTap, light.js: the baked lamps' glint, below)
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\n  vWp=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uT,uRain,uWand;uniform sampler2D uRip;uniform vec4 uLand[3],uGl;uniform vec3 uShore,uShal;varying vec2 vWp;
${SHORE_GLSL}
float wHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 wRing(vec2 p,float cell,float sp){   // a raindrop's ring in each square of a grid, a new place each time: xy the slope it adds, z how strong
  vec2 g=floor(p/cell);float h=wHash(g),tt=uT*sp*(.7+.6*h)+h*7.,n=floor(tt),ph=tt-n;
  vec2 c=(g+.2+.6*vec2(wHash(g+n*1.31),wHash(g.yx+n*2.17+5.)))*cell,dv=p-c;float d=length(dv),e=(d-ph*cell*.42-.3)/.7,k=exp(-e*e)*(1.-ph)*(1.-ph);
  return vec3(dv/max(d,.01)*e*k,k);}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  float wSpark=0.;
  {float sd=1e5;for(int i=0;i<3;i++){vec4 L=uLand[i];vec2 q=max(L.xy-vWp,vWp-L.zw);sd=min(sd,length(max(q,vec2(0.)))+min(max(q.x,q.y),0.));}   // (signed since v134's second round: under 0 on the land, where a wandering waterline can come in over it)
   vec4 w0=texture2D(uRip,vWp/310.+vec2(uT*.0026,uT*.0011)),w1=texture2D(uRip,vec2(vWp.x*.936-vWp.y*.352,vWp.x*.352+vWp.y*.936)/118.+vec2(-uT*.006,uT*.0045)),w2=texture2D(uRip,vec2(vWp.x*.6+vWp.y*.8,vWp.y*.6-vWp.x*.8)/47.+vec2(uT*.011,-uT*.008));   // (each layer turned its own way: laid square to each other, the finest one's repeat showed as a weave over open water)
   float dd=sd-uWand*shoreWob(vWp)-uShore.x*(.5+.5*sin(uT*.5+w0.z*9.+vWp.x*.013+vWp.y*.017)),deep=smoothstep(0.,uShore.y,dd),F=uShore.y;   // (dd: how far out from the waterline, which wanders in and out along the shore, shoreWob, and creeps in and out with the clock)
   float gust=smoothstep(.34,.7,texture2D(uRip,vWp/760.+vec2(uT*.0012,-uT*.0007)).z);   // (ruffled here, glassy there: the wind comes over it in patches)
   vec2 sl=(w0.xy-.5)*uGl.x+((w1.xy-.5)*.17+(w2.xy-.5)*.1)*mix(.12,1.,gust);
   vec3 rr=wRing(vWp,10.,1.5)+wRing(vWp+vec2(8.3,5.1),15.,1.15);sl+=rr.xy*uRain*.13;
   sl*=mix(.4,1.,deep);
   vec3 nW=normalize(vec3(-sl.x,1.,-sl.y));normal=normalize((viewMatrix*vec4(nW,0.)).xyz);
   float brk=smoothstep(.3,.62,w2.z*.55+w1.z*.45),band=smoothstep(-.2,F*.17,dd)*(1.-smoothstep(F*.42,F*.83,dd));   // (since v134, the AAA pass: foam only in a band out from the waterline, soft at both edges, in patches: half a metre to two off a beach, and as wide as the shallows are, so a canal's or a quay's few centimetres, not the canal's whole width. Until v134 a thin bright line traced the waterline itself, the critique's 1-px line)
   vec2 f1=vec2(vWp.x*.809-vWp.y*.588,vWp.x*.588+vWp.y*.809)/19.3+vec2(uT*.006,-uT*.004),f2=vec2(vWp.x*.276+vWp.y*.961,vWp.y*.276-vWp.x*.961)/7.7+vec2(-uT*.009,uT*.005);
   float fp=texture2D(uRip,f1).z*.5+texture2D(uRip,f2).z*.3+w2.z*.2,clu=smoothstep(.3,.7,texture2D(uRip,vWp/131.+vec2(.31,.77)+vec2(uT*.0015,0.)).z),   // (two reads of the one picture, each turned its own way and at scales that don't divide, and a slow mask that gathers it into clumps with gaps between: the first round's one read at 23 m laid a regular row of dots along the shore)
     foam=band*smoothstep(.5,.74,fp)*mix(.5,1.,brk)*mix(.3,1.,clu);
   for(int i=0;i<2;i++){float ph=fract(uT*.085+float(i)*.5+w0.z*.7),dl=(1.-ph)*F*.67,e=(dd-dl)/(F*.09);foam+=exp(-e*e)*smoothstep(0.,.3,ph)*(1.-smoothstep(.82,1.,ph))*brk*.3*band*smoothstep(.45,.75,fp)*clu;}   // (a wash coming in, inside the band and broken)
   foam=clamp(foam*uShore.z,0.,.85);
   diffuseColor.rgb=mix(mix(uShal,diffuseColor.rgb,deep),vec3(.24,.27,.29),foam);   // (a dim grey-white: vec3(.5,.56,.6) shone like paint under the moon)
   diffuseColor.a=max(smoothstep(-.6,7.,dd+(w2.z-.5)*5.)*mix(.3,1.,smoothstep(0.,uShore.y*.8,dd)),foam*.85);   // (since v134: the water comes in over most of a metre, not 8 cm, and along a ragged line: that step from the sand drew a hard, ruled line along the shore)
   roughnessFactor=mix(roughnessFactor,.95,foam);
   vec3 wp=vec3(vWp.x,0.,vWp.y),Vw=normalize(cameraPosition-wp);vec2 fw=normalize(vWp-cameraPosition.xz);
   float dR=max(dot(reflect(-Vw,nW),normalize(vec3(fw.x*.64,.77,fw.y*.64))),0.),cr=smoothstep(.56,.8,w2.z)*smoothstep(.3,.62,w1.z);   // (cr: only the wavelets' crests glint. Every part of the water that faced the light glinting, a camera tilted down to that angle saw one burnt-out white sheet)
   wSpark=(pow(dR,uGl.y)*cr*uGl.z*mix(uGl.w,1.,gust)+pow(dR,48.)*.02)*(1.-foam)*deep+rr.z*uRain*.03;}`)
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n  reflectedLight.directSpecular*=.07;reflectedLight.indirectSpecular+=vec3(.3,.36,.46)*wSpark;'+(lg?`
  if(uLgK.x>0.){LgTap lgT=lgTap(vWp);IncidentLight lgI;lgI.color=lgT.col*lgT.one;lgI.direction=normalize((viewMatrix*vec4(lgT.dir,0.)).xyz);lgI.visible=true;   // (since v134's second round: the lamps are baked, not lights, and the water had lost their shine. A soft warm glint where a lamp's pool reaches the water, from the grid's light and the way it comes, broken up by the wavelets; wider than the water's own gloss would give, or from the game's high camera it would be a pin at the foot of the pole. uLgG.w, LG.k.wat, its strength)
   reflectedLight.directSpecular+=lgI.color*(saturate(dot(geometry.normal,lgI.direction))*PI*uLgG.w)*BRDF_Specular_GGX(lgI,geometry.viewDir,geometry.normal,vec3(.04),max(material.specularRoughness,.42));}`:''));};   // (the moon's and the lamps' own shine turned well down: on water this smooth, a camera turned toward the moon saw one burnt-out white sheet across the bay)
  m.customProgramCacheKey=()=>'water134w'+(typeof lgKey==='function'?lgKey():'');return m;
}
// the night the wet ground reflects: dark all round, a few dim lamp glows and a cold patch of sky (puddles show them as
// glints; there was nothing to reflect, so they looked flat). The lights sit inside a dark dome: an empty background in a
// scene made into a reflection map came out white here.
let NIGHT_ENV;
function nightEnv(){
  if(NIGHT_ENV!==undefined)return NIGHT_ENV;NIGHT_ENV=null;
  try{const sc=new T.Scene(),add=(c,k,x,y,z,r)=>{const m=new T.Mesh(new T.SphereGeometry(r,12,8),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k)}));m.position.set(x,y,z);sc.add(m);};
    sc.add(new T.Mesh(new T.SphereGeometry(90,32,16),new T.MeshBasicMaterial({color:0x1c2c44,side:T.BackSide})));
    add(0x5a7eb0,1,0,60,-20,62);   // the moonlit overcast (since v127: puddles show the sky, not a black hole)
    for(const[c,k,x,y,z,r]of[[0xffb060,2.4,-42,34,-48,4],[0xffc27a,2,52,30,24,3.5],[0xffa850,1.8,14,46,58,3.5],[0xff9a40,1.6,-58,24,30,3],[0xd8e6ff,1.5,-18,62,-20,5]])add(c,k,x,y,z,r);
    const pm=new T.PMREMGenerator(renderer);NIGHT_ENV=pm.fromScene(sc,.035).texture;pm.dispose();}catch(e){NIGHT_ENV=null;}
  return NIGHT_ENV;
}
/* ---------- the surfaces' grain (since v133; Bryan, after v132: "It's the right direction, but I don't think we are there yet"):
   the ground was flat painted colour. Small tiling pictures cut from scanned asphalt, concrete, sand and grass (js/surf-data.js,
   Poly Haven's, CC0) are laid over it in the ground's shader: which one goes where is read off the painted colour itself (warm:
   sand; green: grass; grey: asphalt where it's dark, concrete where it's light), so every painter, marking and stain stays as
   it is and nothing has to say what it's made of. Each is read twice, close and wide, so it doesn't repeat. Asphalt, concrete
   and sand are grey tiles that lighten and darken the paint; grass takes its colours from its tile and its brightness from
   the paint. The same value is the surface's height: its slope tips the normal (wet grit catching a lamp) and its hollows are
   a little smoother. SURF.A: asphalt, concrete, sand, and the props' grime (red, green, blue, alpha); SURF.V: the grass's
   colours, and in alpha the streaks that run down walls and containers (props.js). SURF_U tunes it: uSfK = how strong
   the close grain is, how tall its bumps, how strong the wide one, how much the hollows shine. ---------- */
const SURF={A:null,V:null,ready:false,tile:64,grass:.079},SURF_U={uSfK:{value:new T.Vector4(.9,.5,.6,.5)},uSfVm:{value:new T.Vector3(.2,.2,.1)},uSfC:{value:.5}};   // (uSfC, since v134, the AAA pass: how much darker concrete is drawn than it's painted, a half. The shader tells concrete from asphalt by how light the paint is, so the paint can't go darker; unlit concrete came out three times asphalt's light, a pale sheet from edge to edge of Depot 9, and a lamp's pool on it had nowhere to go but white. Now about twice asphalt, as wet concrete is. Road paint on it half as much)
function surfTex(){
  if(SURF.A)return SURF;
  const mk=(r,g,b,a)=>{const t=new T.DataTexture(new Uint8Array([r,g,b,a,r,g,b,a,r,g,b,a,r,g,b,a]),2,2,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;};
  SURF.A=mk(128,128,128,128);SURF.V=mk(96,104,72,128);   // (mid grey until the tiles are in: the paint as it was)
  if(typeof SURF_DATA==='undefined')return SURF;
  const N=SURF_DATA.size,got={},load=k=>got[k]||(got[k]=new Promise(res=>{const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.drawImage(im,0,0,N,N);res(g.getImageData(0,0,N,N).data);}catch(e){res(null);}};im.onerror=()=>res(null);im.src=SURF_DATA.tiles[k];}));
  const pack=(t,chan)=>Promise.all(chan.map(c=>load(c[0]))).then(px=>{if(px.some(p=>!p))return false;const d=new Uint8Array(N*N*4);for(let c=0;c<4;c++){const p=px[c],o=chan[c][1];for(let i=0,n=N*N;i<n;i++)d[i*4+c]=p[i*4+o];}t.image={data:d,width:N,height:N};t.needsUpdate=true;return true;});
  const vm=SURF_DATA.info.veg&&SURF_DATA.info.veg.mean;if(vm&&vm.length===3)SURF_U.uSfVm.value.set(vm[0],vm[1],vm[2]);
  Promise.all([pack(SURF.A,[['asphalt',0],['concrete',0],['sand',0],['grime',0]]),pack(SURF.V,[['veg',0],['veg',1],['veg',2],['streak',0]])]).then(r=>{SURF.ready=r.every(Boolean);});
  return SURF;
}
// a ground plane's material (laid flat: its u along +x, v along -z): tiles of `tile` units, bumps of strength k (none on
// standing water: a puddle is a flat mirror; its bumps made it glitter). surf: the scanned surfaces over it (above), for the
// maps under the open sky.
// (grass, the same on a map's own ground and on the verge beyond it, so the two meet without a line: the leaf litter's picture at
//  two sizes, and across it, by a third, far bigger read of the grime, patches gone dry and yellow and patches worn to bare wet
//  earth, or a wide stretch of it was one even green. su: the world's units in tiles, vm: the picture's mean, sg: the sand's
//  grain there for the bare earth, gh: the height for the bumps. It comes back with its three colours adding up to about one.)
const SF_GRASS=`vec3 sfGrass(vec2 su,float vm,float sg,out float gh){vec3 gT=texture2D(uSfV,su*.83).rgb,gA=pow(gT,vec3(2.2)),gB=pow(texture2D(uSfV,su*.19+vec2(.21,.63)).rgb,vec3(2.2));gh=dot(gT,vec3(.333));
  float gp=texture2D(uSfA,su*.047+vec2(.13,.71)).a,bare=smoothstep(.57,.72,gp),dry=smoothstep(.47,.33,gp);
  vec3 G=gA*(.5+.5*(gB.r+gB.g+gB.b)/vm)/vm*mix(vec3(1.),vec3(1.3,1.16,.74),dry*.45);
  return mix(G,dot(G,vec3(.333))*vec3(1.2,.97,.74)*(.5+sg),bare*.8)*1.2;}`;   // (a fifth lighter than the paint it stands in for: grass is rough and takes none of the sky's light the way the wet ground did, so it came out darker than the grey it replaced and a green crate on it was hard to find)
function wetGround(mat,w,h,tile=34,k=.12,surf){   // (k .6 until v127, .34 until v129: the bumps read as crumpled foil wherever a lamp caught them; now a faint ripple)
  const U={uDetN:{value:detailNormalTex()},uDetRep:{value:new T.Vector2(w/tile,h/tile)},uDetK:{value:k}};
  if(surf){const S=surfTex();Object.assign(U,{uSfA:{value:S.A},uSfV:{value:S.V},uSfRep:{value:new T.Vector2(w/SURF.tile,-h/SURF.tile)},uSfOff:{value:new T.Vector2((surf.x||0)/SURF.tile,(surf.z||0)/SURF.tile)}},SURF_U);mat.extensions={derivatives:true};}   // (surf {x,z}: where the plane's corner u 0, v 0 lies in the world, so the tiles are laid by the world's own units and run on into the verge's, vergeMat)
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uDetN;uniform vec2 uDetRep;uniform float uDetK;')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n  {vec3 dn=texture2D(uDetN,vUv*uDetRep).xyz*2.-1.;dn.xy*=uDetK*smoothstep(.08,.36,roughnessFactor);vec3 Tt=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),Bt=normalize((viewMatrix*vec4(0.,0.,-1.,0.)).xyz);normal=normalize(Tt*dn.x+Bt*dn.y+normal*dn.z);}');
    if(surf)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uSfA,uSfV;uniform vec2 uSfRep,uSfOff;uniform vec4 uSfK;uniform vec3 uSfVm;uniform float uSfC;float sfH=.5,sfVeg=0.,sfSand=0.,sfWet=0.,sfMk=0.;\n'+SF_GRASS)
      .replace('#include <map_fragment>',`#include <map_fragment>
  {vec3 pc=diffuseColor.rgb;float pl=pc.r+pc.g+pc.b+1e-5,vm=uSfVm.r+uSfVm.g+uSfVm.b;
   sfSand=smoothstep(.1,.2,(pc.r-pc.b)/pl);sfMk=smoothstep(.12,.3,max(pc.r,max(pc.g,pc.b)));sfVeg=smoothstep(.04,.085,(pc.g-.5*(pc.r+pc.b))/pl)*(1.-sfSand);
   float con=smoothstep(.1,.17,pl)*(1.-sfSand)*(1.-sfVeg),asp=max(1.-sfSand-sfVeg-con,0.);
   vec2 su=vUv*uSfRep+uSfOff;vec4 wt=vec4(asp,con,sfSand,0.);
   vec4 sA=texture2D(uSfA,su);float dn=dot(sA,wt)+.5*sfVeg,df=dot(texture2D(uSfA,su*.271+vec2(.37,.11)),wt)+.5*sfVeg,gh;vec3 gC=sfGrass(su,vm,sA.b,gh);
   diffuseColor.rgb*=(1.+((dn-.5)*uSfK.x+(df-.5)*uSfK.z)*2.)*(1.-uSfC*con*(1.-.5*sfMk));
   diffuseColor.rgb=mix(diffuseColor.rgb,gC*pl,sfVeg);
   sfH=mix(dn,gh,sfVeg);}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n  sfWet=(1.-smoothstep(.48,.84,roughnessFactor))*(1.-max(sfVeg,sfSand))*(1.-.7*sfMk);\n  roughnessFactor=clamp(mix(roughnessFactor*(1.+(sfH-.5)*uSfK.w*smoothstep(.4,.6,roughnessFactor)),.96,max(sfVeg*.85,sfSand*.45)),.04,1.);\n  diffuseColor.rgb*=1.-.42*sfWet;')   // (since v134: wet is darker. sfWet, how wet the roughness picture says a place is (PAVE.Q), before the grain's roughness goes on it: a puddle's middle 1, wet asphalt .57, wet concrete .41, a drier patch none, and grass and sand none, and road paint a third as much (sfMk: the paint's brightest channel, white and yellow lines; it takes the wet less, and the guards at Kilo Relay's gate stand on a hatched box, dark against it); the paint goes darker by .42 of it, a puddle's middle 41 %, wet asphalt 24 %, wet concrete 17 %. The first round took it from the roughness after the grain and the grass's and sand's own, and darkened 11 to 19 %: under a lamp the wet read lighter than dry, not darker. Water fills the grain, so the grain's roughness goes where it's smooth, or a puddle glittered. sfWet is a global in the shader, so what comes after can use it)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {float sh=sfH*uSfK.y;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),cA=cross(sy,normal),cB=cross(normal,sx);float det=dot(sx,cA);
   normal=normalize(abs(det)*normal-sign(det)*(dFdx(sh)*cA+dFdy(sh)*cB));}`);
    if(typeof lgPatch==='function')lgPatch(s);};   // (no v1, r1 and the like for names in here: three's reflection code has them as #defines. lgPatch: the lamps' baked light, light.js, since v134)
  const env=nightEnv();if(env){mat.envMap=env;mat.envMapIntensity=.75;}
  mat.customProgramCacheKey=()=>(surf?'wet2s6':'wet2')+(typeof lgKey==='function'?lgKey():'');mat.needsUpdate=true;return mat;
}

// the ground beyond a map's edge (terrain.js's edgeWood, and the strips round Levels 2 and 3): the grass tile by the world's own
// units, in step with the map's ground, so no line shows where the one stops and the other starts. k: how bright against a
// map's own scrub (the wood's floor is darker). A new material each time (road.js clones some to cut them), sharing the tiles.
function vergeMat(k=1){
  const S=surfTex(),m=new T.MeshStandardMaterial({color:0xffffff,roughness:.96,metalness:.14}),env=nightEnv(),U={uSfA:{value:S.A},uSfV:{value:S.V},uSfVm:SURF_U.uSfVm,uVgK:{value:k*SURF.grass},uVgT:{value:1/SURF.tile}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vGw;').replace('#include <begin_vertex>','#include <begin_vertex>\n  vGw=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vGw;uniform sampler2D uSfA,uSfV;uniform vec3 uSfVm;uniform float uVgK,uVgT;\n'+SF_GRASS)
      .replace('#include <map_fragment>','{vec2 su=vGw*uVgT;float gh;diffuseColor.rgb=sfGrass(su,uSfVm.r+uSfVm.g+uSfVm.b,texture2D(uSfA,su).b,gh)*uVgK;}');
    if(typeof lgPatch==='function')lgPatch(s);};
  if(env){m.envMap=env;m.envMapIntensity=.75;}   // (the sky's light in it as in the map's own wet ground, or the two differ along the fence)
  m.customProgramCacheKey=()=>'verge3'+(typeof lgKey==='function'?lgKey():'');return m;
}

/* ---------- weathering (since v133): everything built was one clean colour a face. weather(mat) lays wear on a material by
   where a point is in the world, so nothing needs laying out: streaks that run down whatever stands upright (the streak tile,
   SURF.V's alpha, read on the two upright planes), grime on what faces up (SURF.A's alpha), dirt thrown up from the ground on
   the first half metre, the paint a little duller, tops a little wetter, and the wear's slope tipping the normal a touch.
   WX_K (in WX_U.uWxK): how strong the grime, the streaks, the ground's dirt, and how much colour goes; wearFrame turns it all
   off inside a building. o: {s: tiles a unit, dirt, sat} scale them for one material. A clone() loses it (three copies no shader hook): cloneMat puts it back. ---------- */
const WX_K=[.6,.55,.34,.22],WX_U={uWxK:{value:new T.Vector4(...WX_K)}};
function wearFrame(){const k=MAPID==='in'?0:1,v=WX_U.uWxK.value;if(v.x!==WX_K[0]*k)v.set(WX_K[0]*k,WX_K[1]*k,WX_K[2]*k,WX_K[3]*k);}   // (from render: none inside a building. The lab is clean and white, and rain streaks down its walls and grime on its benches made it a cellar)
function weather(mat,o){
  o=o||{};const S=surfTex(),U={uSfA:{value:S.A},uSfV:{value:S.V},uWxK:WX_U.uWxK,uWxS:{value:new T.Vector3(o.s||1/46,o.dirt??1,o.sat??1)}};
  mat.userData.wx={s:o.s,dirt:o.dirt,sat:o.sat};mat.extensions={derivatives:true};
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWxP,vWxN;')
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n#ifdef USE_INSTANCING\n  vWxN=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;\n#else\n  vWxN=mat3(modelMatrix)*objectNormal;\n#endif')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n  vWxP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\n  vWxP=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWxP,vWxN;uniform sampler2D uSfA,uSfV;uniform vec4 uWxK;uniform vec3 uWxS;float wxD=.5,wxUp=0.;\n#define wxOn min(1.,(uWxK.x+uWxK.y)*2.)')
      .replace('#include <color_fragment>',`#include <color_fragment>
  {vec3 wn=normalize(vWxN),an=abs(wn);wxUp=smoothstep(.55,.9,wn.y);float sx=an.x/(an.x+an.z+1e-4);
   float st=mix(texture2D(uSfV,vec2(vWxP.x,-vWxP.y)*uWxS.x).a,texture2D(uSfV,vec2(vWxP.z,-vWxP.y)*uWxS.x).a,sx),gr=texture2D(uSfA,vWxP.xz*uWxS.x*1.3).a;
   wxD=mix(st,gr,wxUp);vec3 wc=diffuseColor.rgb;float wl=dot(wc,vec3(.3,.5,.2));
   wc=mix(wc,vec3(wl),uWxK.w*uWxS.z)*(1.+(wxD-.5)*2.*mix(uWxK.y,uWxK.x,wxUp));
   diffuseColor.rgb=mix(wc,vec3(.034,.029,.023)*(.5+wl*5.),smoothstep(7.,0.,vWxP.y)*(1.-wxUp)*uWxK.z*uWxS.y*(.5+st));}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n  roughnessFactor=clamp(roughnessFactor*(1.+(wxD-.5)*.6*wxOn)-wxUp*.1*wxOn,.05,1.);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {float sh=wxD*.3*wxOn;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),cA=cross(sy,normal),cB=cross(normal,sx);float det=dot(sx,cA);
   normal=normalize(abs(det)*normal-sign(det)*(dFdx(sh)*cA+dFdy(sh)*cB));}`);
    if(typeof lgPatch==='function')lgPatch(s);};
  mat.customProgramCacheKey=()=>'wx2'+(typeof lgKey==='function'?lgKey():'');mat.needsUpdate=true;return mat;
}
function cloneMat(m){const c=m.clone();if(c.userData&&c.userData.wx)weather(c,c.userData.wx);return c;}

/* ---------- ground mist (since v133): thin fog lying low over a map, in patches that drift with the wind, a little brighter
   and warmer where a lamp stands in it. mistField(sc,b,list,seed,o) lays soft flat cards a few units up over the bounds b and
   a margin beyond (one mesh, one draw call): what's taller than the mist stands out of it, what's on the ground is veiled a
   little. A card's own edge never shows (it fades to nothing toward it), the patches come from a tiling cloud picture read by
   where a point is in the world and moved by the clock (MIST_U.uMT, from render through mistFrame), and each corner of a card
   carries the lamps' light there (mistLight; worked out again when a lamp goes off or comes on, the power cut). It fades out
   close to the camera so a close look at the squad stays clear, and it isn't drawn at the lowest picture tier (a slow phone).
   MIST: k how thick at most, tile how far a cloud picture reaches, near where it starts and is whole (view depth), col its
   own colour in the moonlight, glow how much of a lamp's light it takes. ---------- */
const MIST={tex:null,k:.42,tile:520,near:[80,240],col:[.032,.044,.066],glow:.085,per:44000},MIST_U={uMT:{value:0},uMK:{value:new T.Vector4(MIST.k,1/MIST.tile,MIST.near[0],MIST.near[1])},uMC:{value:new T.Vector3(...MIST.col)}};
function mistTex(){   // a cloud picture that tiles: four layers of soft noise, each on a grid that wraps
  if(MIST.tex)return MIST.tex;
  const N=128,d=new Uint8Array(N*N*4),r=rng(911),oct=[[4,.5],[8,.27],[16,.15],[32,.08]],lat=oct.map(([n])=>{const a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=r();return a;}),sm=t=>t*t*(3-2*t);
  const val=(k,x,y)=>{const n=oct[k][0],a=lat[k],fx=x*n/N,fy=y*n/N,xa=Math.floor(fx)%n,ya=Math.floor(fy)%n,xb=(xa+1)%n,yb=(ya+1)%n,u=sm(fx-Math.floor(fx)),v=sm(fy-Math.floor(fy));
    return(a[ya*n+xa]*(1-u)+a[ya*n+xb]*u)*(1-v)+(a[yb*n+xa]*(1-u)+a[yb*n+xb]*u)*v;};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0;for(let k=0;k<oct.length;k++)s+=val(k,x,y)*oct[k][1];const i=(y*N+x)*4;d[i]=d[i+1]=d[i+2]=Math.round(clamp(s,0,1)*255);d[i+3]=255;}
  const t=new T.DataTexture(d,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return MIST.tex=t;
}
function mistMat(){
  const m=new T.MeshBasicMaterial({map:mistTex(),transparent:true,depthWrite:false,fog:true,side:T.DoubleSide});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,MIST_U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 glow;varying vec3 vMg,vMw;varying float vMd;')
      .replace('#include <project_vertex>','#include <project_vertex>\n  vMg=glow;vMw=(modelMatrix*vec4(transformed,1.)).xyz;vMd=-mvPosition.z;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMg,vMw;varying float vMd;uniform float uMT;uniform vec4 uMK;uniform vec3 uMC;')
      .replace('#include <map_fragment>',`{vec2 mq=vMw.xz*uMK.y;float na=texture2D(map,mq+uMT*vec2(.011,.004)).r,nb=texture2D(map,mq*2.1-uMT*vec2(.006,.013)).r;
   float den=smoothstep(.38,.72,na*.75+nb*.25),mr=length(vUv-.5)*2.;
   diffuseColor.a*=uMK.x*den*smoothstep(1.,.3,mr)*smoothstep(uMK.z,uMK.w,vMd);diffuseColor.rgb=uMC+vMg;}`);
    if(typeof lgOk==='function'&&lgOk()){Object.assign(s.uniforms,LG_U);   // (since v134: the baked lamps' light in it, read from the map's grid by where it lies, light.js; mistLight now only does the lamps that aren't baked)
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uLgE;uniform vec4 uLgB,uLgK;')
        .replace('#include <alphatest_fragment>',`if(uLgK.x>0.){vec3 lgE=texture2D(uLgE,(vMw.xz-uLgB.xy)*uLgB.zw).rgb;diffuseColor.rgb+=lgE*lgE*uLgK.y*${MIST.glow.toFixed(3)};}\n#include <alphatest_fragment>`);}};
  m.customProgramCacheKey=()=>'mist1'+(typeof lgKey==='function'?lgKey():'');return m;
}
function mistLight(M){   // the lamps' light on the mist, corner by corner; a lamp that's off gives none
  const g=M.m.geometry,P=g.attributes.position,G=g.attributes.glow,c=new T.Color(),on=M.list.filter(L=>!L.off&&!(L.lgG&&!L.flick&&!L.fire)).map(L=>{c.setHex(L.c);const k=L.i*MIST.glow;return{x:L.x,z:L.y,d:L.d*1.1,r:c.r*k,g:c.g*k,b:c.b*k};});
  for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i);let r=0,gg=0,b=0;for(const L of on){const dd=hyp(x-L.x,z-L.z);if(dd<L.d){const f=(1-dd/L.d)**2;r+=L.r*f;gg+=L.g*f;b+=L.b*f;}}G.setXYZ(i,r,gg,b);}
  G.needsUpdate=true;M.key=M.list.reduce((a,L,i)=>a+(L.off?i+1:0),0);
}
function mistField(sc,b,list,seed,o={}){
  const R=rng(seed),pad=o.pad??170,X0=b.x0-pad,X1=b.x1+pad,Z0=b.y0-pad,Z1=b.y1+pad,n=Math.round((X1-X0)*(Z1-Z0)/(o.per||MIST.per)),S=5,P=[],U=[],I=[];
  for(let k=0;k<n;k++){const cx=X0+R()*(X1-X0),cz=Z0+R()*(Z1-Z0),w=180+R()*200,h=w*(.55+R()*.4),a=R()*6.283,y=3+R()*R()*15,ca=Math.cos(a),sa=Math.sin(a),tx=(R()-.5)*.05,tz=(R()-.5)*.05,v0=P.length/3;
    for(let j=0;j<=S;j++)for(let i=0;i<=S;i++){const lx=(i/S-.5)*w,lz=(j/S-.5)*h;P.push(cx+lx*ca-lz*sa,y+lx*tx+lz*tz,cz+lx*sa+lz*ca);U.push(i/S,j/S);}
    for(let j=0;j<S;j++)for(let i=0;i<S;i++){const p=v0+j*(S+1)+i,q=p+S+1;I.push(p,q,p+1,p+1,q,q+1);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('glow',new T.Float32BufferAttribute(new Float32Array(P.length),3));g.setIndex(I);
  const m=new T.Mesh(g,mistMat());m.renderOrder=1;m.frustumCulled=false;m.name='mist';sc.add(m);const M=sc.userData.mist={m,list:list||[],key:-1,cards:n};mistLight(M);return M;   // (renderOrder 1: after the water, before the glows)
}
function mistFrame(now){   // from render: the clock, the tier, and the lamps' light again if one of them changed
  if(!reduced&&now>0)MIST_U.uMT.value=now;const M=scene&&scene.userData.mist;if(!M)return;
  M.m.visible=typeof POST==='undefined'||POST.tier>0;if(M.m.visible&&M.list.reduce((a,L,i)=>a+(L.off?i+1:0),0)!==M.key)mistLight(M);
}

/* ---------- 3D effects that glow: muzzle flashes at the real muzzle, fireballs and smoke from blasts ----------
   (They used to be drawn flat on the overlay, which the bloom can't reach.) A small pool of sprites per scene. */
const FXT={};
function fxTex(kind){
  if(FXT[kind])return FXT[kind];
  const N=128,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),m=N/2;
  if(kind==='dot'){const gr=g.createRadialGradient(m,m,0,m,m,m);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.18,'rgba(255,255,255,.75)');gr.addColorStop(.45,'rgba(255,255,255,.16)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,N,N);   // (a soft round glow, white: light.js's battery lights colour it, since v134)
  }else if(kind==='flare'){
    let gr=g.createRadialGradient(m,m,0,m,m,m*.55);gr.addColorStop(0,'rgba(255,255,240,1)');gr.addColorStop(.25,'rgba(255,214,140,.85)');gr.addColorStop(1,'rgba(255,140,40,0)');g.fillStyle=gr;g.fillRect(0,0,N,N);
    g.globalCompositeOperation='lighter';
    for(let i=0;i<6;i++){const a=i*Math.PI/3+(i%2?.18:0),L=i%2?m*.55:m*.95;g.save();g.translate(m,m);g.rotate(a);gr=g.createLinearGradient(0,0,L,0);gr.addColorStop(0,'rgba(255,240,200,.95)');gr.addColorStop(1,'rgba(255,170,60,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,-3);g.lineTo(L,0);g.lineTo(0,3);g.fill();g.restore();}
  }else if(kind==='fire'){
    const r=rng(7);for(let i=0;i<14;i++){const x=m+(r()-.5)*m*.7,y=m+(r()-.5)*m*.7,rad=m*(.25+r()*.35),gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(255,240,190,.9)');gr.addColorStop(.4,'rgba(255,150,50,.6)');gr.addColorStop(1,'rgba(160,40,10,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,7);g.fill();}
  }else{   // smoke
    const r=rng(11);for(let i=0;i<18;i++){const x=m+(r()-.5)*m*.8,y=m+(r()-.5)*m*.8,rad=m*(.25+r()*.3),gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(60,62,64,.5)');gr.addColorStop(1,'rgba(60,62,64,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,7);g.fill();}
  }
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return FXT[kind]=t;
}
const MUZ={m4:5.45,m4s:6.9,hmg:7.0,sniper:6.8,ak:5.25,none:5};
const _fxv=new T.Vector3();
function fxPool(){
  if(scene.userData.fx)return scene.userData.fx;
  const mk=(kind,n,add)=>[...Array(n)].map(()=>{const s=new T.Sprite(new T.SpriteMaterial({map:fxTex(kind),transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,toneMapped:!add,fog:true}));s.visible=false;s.renderOrder=add?3:2;scene.add(s);return s;});
  return scene.userData.fx={flare:mk('flare',10,true),fire:mk('fire',6,true),smoke:mk('smoke',36,false),puffs:[],seen:new WeakSet()};
}
function muzzleAt(u,out){   // where his barrel ends, in the world
  const F=u&&u.m&&u.m.fig;
  if(F&&!u.gunner){const b=F.bones[20];b.updateWorldMatrix(true,false);return b.localToWorld(out.set((MUZ[F.key.split('|')[1]]||5.4)*GUN_S,.05*GUN_S,0));}
  if(u&&u.m&&u.m.g&&u.gunner){u.m.g.updateWorldMatrix(true,false);return u.m.g.localToWorld(out.set(16,9.5,0));}
  return null;
}
function fxFrame(){
  const P=fxPool();
  // muzzle flashes
  let i=0;
  for(const f of flashes){if(i>=P.flare.length)break;if(f.t>.07)continue;const s=P.flare[i++],k=1-f.t/.07;
    const at=f.u&&muzzleAt(f.u,_fxv);if(at)s.position.copy(at);else s.position.set(f.x,12+gndH(f.x,f.y),f.y);
    if(!f.rot){f.rot=Math.random()*6.28;f.sz=5+Math.random()*2.5;}s.material.rotation=f.rot;s.scale.setScalar(f.sz*(.7+k*.5));s.material.opacity=k;s.visible=true;}
  for(;i<P.flare.length;i++)P.flare[i].visible=false;
  // blasts: a fireball while it burns, then smoke that rises and spreads
  i=0;
  for(const b of booms){if(b.t<0)continue;if(!P.seen.has(b)){P.seen.add(b);for(let k=0;k<6;k++)P.puffs.push({x:b.x+(Math.random()-.5)*24,y:b.y+(Math.random()-.5)*24,h:6+Math.random()*8,t0:simT,life:2.6+Math.random()*1.6,sz:(18+Math.random()*16)*(b.size||1),rot:Math.random()*6.28});}
    if(i>=P.fire.length||b.t>.6)continue;const s=P.fire[i++],k=b.t/.6;s.position.set(b.x,10+k*14+gndH(b.x,b.y),b.y);s.scale.setScalar((22+k*40)*(b.size||1));s.material.opacity=Math.min(1,(1-k)*1.6);s.material.rotation=b.x;s.visible=true;}
  for(;i<P.fire.length;i++)P.fire[i].visible=false;
  P.puffs=P.puffs.filter(p=>simT-p.t0<p.life);
  i=0;for(const p of P.puffs){if(i>=P.smoke.length)break;const s=P.smoke[i++],k=(simT-p.t0)/p.life;s.position.set(p.x,p.h+k*26+gndH(p.x,p.y),p.y);s.scale.setScalar(p.sz*(.6+k*1.3));s.material.opacity=.75*(1-k)*Math.min(1,k*6);s.material.rotation=p.rot+k*.6;s.visible=true;}
  for(;i<P.smoke.length;i++)P.smoke[i].visible=false;
}
