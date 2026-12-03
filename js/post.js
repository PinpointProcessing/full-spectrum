"use strict";
/* Post-processing (the graphics pass; Bryan: "how close to Dark Descent graphics can you get us?"). The scene is drawn into an
   off-screen picture first; then bright things (lamps, the team strobes, torch beams, fires) bleed light into the dark around
   them (bloom), and the picture gets a colour grade (cold shadows, warm lights, a gentle S-curve), a vignette and a little film
   grain. three.js r128 has no post-processing built in, so this is a small pipeline of its own: the scene pass (with 4x
   anti-aliasing where WebGL2 has it), a bright pass and a blur at a quarter of the size (and an eighth for a wider glow), and
   one final pass to the screen. All of it works on the picture as shown (sRGB), which keeps 8-bit buffers free of banding.
   Quality tiers (POST.tier): 2 everything, 1 one bloom level (phones start here), 0 none (straight to the screen, as before).
   A phone that can't keep up steps down by itself (postWatch, from the frame loop); key G cycles the tiers on a keyboard. */
const POST={tier:2,ok:false,rt:null,b1:null,b2:null,c1:null,c2:null,scene:null,cam:null,quad:null,M:{},w:0,h:0,acc:0,n:0,t:0,slow:0,manual:false};
const POST_THR=.74;   // what blooms: the lamps' heads, strobes, screens, fire and flashes (.54 until v129: every lit patch of ground bloomed too, a milky haze over the picture)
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
    // a 9-tap Gaussian in five bilinear taps, one direction at a time
    POST.M.blur=mk(`uniform sampler2D tSrc;uniform vec2 dir;varying vec2 vUv;
      void main(){vec3 c=texture2D(tSrc,vUv).rgb*.2270;
        c+=(texture2D(tSrc,vUv+dir*1.3846).rgb+texture2D(tSrc,vUv-dir*1.3846).rgb)*.3162;
        c+=(texture2D(tSrc,vUv+dir*3.2308).rgb+texture2D(tSrc,vUv-dir*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,
      {tSrc:{value:null},dir:{value:new T.Vector2()}});
    POST.M.down=mk(`uniform sampler2D tSrc;uniform vec2 px;varying vec2 vUv;
      void main(){gl_FragColor=vec4((texture2D(tSrc,vUv-px).rgb+texture2D(tSrc,vUv+px).rgb+texture2D(tSrc,vUv+vec2(px.x,-px.y)).rgb+texture2D(tSrc,vUv+vec2(-px.x,px.y)).rgb)*.25,1.);}`,
      {tSrc:{value:null},px:{value:new T.Vector2()}});
    POST.M.final=mk(`uniform sampler2D tScene,tB1,tB2;uniform float bloom1,bloom2,time,grain,vig,sat,cold;uniform vec2 res;varying vec2 vUv;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        vec3 c=texture2D(tScene,vUv).rgb+texture2D(tB1,vUv).rgb*bloom1+texture2D(tB2,vUv).rgb*bloom2;
        float l=dot(c,vec3(.299,.587,.114));
        c=mix(c,c*vec3(.88,1.0,1.08)+vec3(0.,.006,.012),(1.-smoothstep(0.,.42,l))*cold);   // cold shadows
        c=mix(c,c*vec3(1.08,1.0,.88),smoothstep(.3,1.,l)*.65)*1.05;                     // warm lights, a little brighter overall
        c=clamp(mix(vec3(l),c,sat),0.,1.);c=mix(c,c*c*(3.-2.*c),.3);                   // a touch more colour and contrast
        c=c*.975+vec3(.006,.011,.016);                                                  // blacks lifted a little, toward blue-green
        vec2 q=vUv-.5;c*=1.-vig*dot(q,q)*1.6;                                            // vignette
        c+=(h(floor(vUv*res)+fract(time*7.31)*vec2(91.7,47.3))-.5)*grain;              // film grain
        gl_FragColor=vec4(c,1.);}`,
      {tScene:{value:null},tB1:{value:null},tB2:{value:null},bloom1:{value:1.0},bloom2:{value:.65},time:{value:0},grain:{value:.03},vig:{value:.42},sat:{value:1.08},cold:{value:.55},res:{value:new T.Vector2()}});
    POST.ok=true;
  }catch(e){POST.ok=false;}
  POST.tier=matchMedia('(pointer:coarse)').matches?1:2;
  try{const q=new URLSearchParams(location.search).get('gfx');if(q!=null&&/^[012]$/.test(q)){POST.tier=+q;POST.manual=true;}}catch(e){}
}
// the off-screen pictures, at the drawing buffer's size (from resize)
function postSize(){
  if(!POST.ok)return;const v=renderer.getDrawingBufferSize(new T.Vector2()),w=Math.max(1,v.x|0),h=Math.max(1,v.y|0);
  if(w===POST.w&&h===POST.h&&POST.rt)return;POST.w=w;POST.h=h;
  for(const k of['rt','b1','b2','c1','c2'])if(POST[k]){POST[k].dispose();POST[k]=null;}
  const lin={minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,stencilBuffer:false};
  POST.rt=renderer.capabilities.isWebGL2?new T.WebGLMultisampleRenderTarget(w,h,Object.assign({depthBuffer:true},lin)):new T.WebGLRenderTarget(w,h,Object.assign({depthBuffer:true},lin));
  POST.rt.texture.encoding=T.sRGBEncoding;   // (the scene writes what the screen would show)
  const q=d=>new T.WebGLRenderTarget(Math.max(1,(w/d)|0),Math.max(1,(h/d)|0),Object.assign({depthBuffer:false},lin));
  POST.b1=q(4);POST.b2=q(4);POST.c1=q(8);POST.c2=q(8);
}
function postRender(sc,cam){
  if(!POST.ok||POST.tier===0||!POST.rt){renderer.setRenderTarget(null);renderer.render(sc,cam);return;}
  const M=POST.M,Q=POST.quad,pass=(mat,dst)=>{Q.material=mat;renderer.setRenderTarget(dst);renderer.render(POST.scene,POST.cam);};
  renderer.setRenderTarget(POST.rt);renderer.render(sc,cam);
  M.bright.uniforms.thr.value=MAPID==='dd'?.86:POST_THR;
  M.bright.uniforms.tSrc.value=POST.rt.texture;M.bright.uniforms.px.value.set(1/POST.w,1/POST.h);pass(M.bright,POST.b1);
  const B=M.blur.uniforms,bw=POST.b1.width,bh=POST.b1.height;
  B.tSrc.value=POST.b1.texture;B.dir.value.set(1/bw,0);pass(M.blur,POST.b2);
  B.tSrc.value=POST.b2.texture;B.dir.value.set(0,1/bh);pass(M.blur,POST.b1);
  const wide=POST.tier>=2;
  if(wide){
    M.down.uniforms.tSrc.value=POST.b1.texture;M.down.uniforms.px.value.set(.5/bw,.5/bh);pass(M.down,POST.c1);
    const cw2=POST.c1.width,ch2=POST.c1.height;
    B.tSrc.value=POST.c1.texture;B.dir.value.set(1/cw2,0);pass(M.blur,POST.c2);
    B.tSrc.value=POST.c2.texture;B.dir.value.set(0,1/ch2);pass(M.blur,POST.c1);
  }
  const F=M.final.uniforms;F.tScene.value=POST.rt.texture;F.tB1.value=POST.b1.texture;F.tB2.value=wide?POST.c1.texture:POST.b1.texture;F.bloom2.value=wide?.65:0;
  {const day=MAPID==='dd';F.sat.value=day?1.2:.9;F.cold.value=day?.12:.4;F.vig.value=day?0:.42;F.grain.value=day?.012:.03;F.bloom1.value=day?.35:1;M.bright.uniforms.thr.value=day?.86:POST_THR;}   // (D-Day: daylight. The night since v132: colour turned down, .9 from 1.16, and less blue pushed into the shadows, .4 from .55: Bryan wants "a realistic military look", and the ground came out blue and purple)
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
function puddle(c,kind,x,y,rx,ry,a){
  const h=k=>{const v=Math.sin(x*12.9898+y*78.233+k*37.719)*43758.5453;return v-Math.floor(v);};
  const path=sc=>{c.beginPath();for(let lobe=0;lobe<3;lobe++){const ox=lobe?(h(lobe)-.5)*rx*1.1:0,oy=lobe?(h(lobe+3)-.5)*ry*.9:0,s=(lobe?.42+h(lobe+6)*.3:1)*sc,p1=h(9+lobe)*6.3,p2=h(12+lobe)*6.3;
    for(let i=0;i<=30;i++){const t=i/30*Math.PI*2,w=1+.16*Math.sin(3*t+p1)+.09*Math.sin(5*t+p2)+.05*Math.sin(9*t+p1*2);const px=ox+Math.cos(t)*rx*s*w,py=oy+Math.sin(t)*ry*s*w;i?c.lineTo(px,py):c.moveTo(px,py);}c.closePath();}};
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
  yellow:'rgba(214,170,42,.82)',white:'rgba(214,220,226,.8)',
  // a paved surface: its colour, a kerb line round it, joints every `joint` units (a dark line with a faint lit edge)
  slab(g,q,x,y,w,h,o){o=o||{};g.fillStyle=o.col||'#454a51';g.fillRect(x,y,w,h);if(q){const v=o.rough??168;q.fillStyle=`rgb(${v},${v},${v})`;q.fillRect(x,y,w,h);}
    if(o.joint){for(const[col,off]of[['rgba(0,0,0,.3)',.5],['rgba(255,255,255,.04)',1.4]]){g.strokeStyle=col;g.lineWidth=.9;g.beginPath();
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
  road(g,q,pts,w,o){o=o||{};const path=()=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));};g.save();g.lineCap=o.cap||'butt';g.lineJoin='round';
    g.strokeStyle='#5d646c';g.lineWidth=w+4;path();g.stroke();g.strokeStyle=o.col||'#1d2025';g.lineWidth=w;path();g.stroke();
    if(q){q.save();q.lineCap=o.cap||'butt';q.lineJoin='round';q.strokeStyle='rgb(160,160,160)';q.lineWidth=w;q.beginPath();pts.forEach((p,i)=>i?q.lineTo(p[0],p[1]):q.moveTo(p[0],p[1]));q.stroke();q.restore();}
    g.strokeStyle=GM.white;g.lineWidth=1.2;g.setLineDash([]);
    for(const s of[-1,1]){g.beginPath();pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,ox=-dy/L*s*(w/2-2.4),oy=dx/L*s*(w/2-2.4);i?g.lineTo(p[0]+ox,p[1]+oy):g.moveTo(p[0]+ox,p[1]+oy);});g.stroke();}
    g.strokeStyle=o.mid||GM.yellow;g.lineWidth=1.5;g.setLineDash([10,9]);path();g.stroke();g.restore();}
};
// the water of every map. Since v132 (Bryan, after v131: "Water looks bad"; it was one flat blue sheet of noise with a ruled
// edge): night water. Nearly black, with the sky and the lamps in it (nightEnv); three layers of wavelets drifting across
// each other, laid out in the world's own units; glints where a wavelet tips the bright part of the overcast toward the eye;
// raindrops' rings; and a shore: the water thins to nothing at the waterline so the sand shows through the shallows, the
// waterline creeps in and out, foam lies along it and thin lines of it come in.
//   waterMat({land:[[x0,z0,x1,z1],..], lap, fade, foam})   land: up to three rectangles of ground the water lies against
//   (map units), lap: how far the waterline moves, fade: how wide the shallows are, foam: how much of it (a quay: little)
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
function waterMat(o={}){
  const m=new T.MeshStandardMaterial({color:new T.Color(.0035,.0058,.0085),roughness:.16,metalness:0,transparent:true});   // (a material's colour is taken as light: even 0x02060b came out a strong blue under the night's sky light. This is black, and the sky in it is what you see)
  const env=nightEnv();if(env){m.envMap=env;m.envMapIntensity=.5;}
  const far=[9e6,9e6,9e6,9e6],land=(o.land||[]).concat([far,far,far]).slice(0,3).map(q=>new T.Vector4(q[0],q[1],q[2],q[3]));
  const U={uT:WATER_U.uT,uRain:WATER_U.uRain,uRip:{value:waterNormalTex()},uLand:{value:land},uShore:{value:new T.Vector3(o.lap??2.2,o.fade??24,o.foam??1)},uShal:{value:o.shallow?new T.Color(o.shallow):new T.Color(.022,.034,.034)},uGl:{value:new T.Vector4(.06,1600,1.3,.4)}};
  m.userData.water=U;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\n  vWp=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uT,uRain;uniform sampler2D uRip;uniform vec4 uLand[3],uGl;uniform vec3 uShore,uShal;varying vec2 vWp;
float wHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 wRing(vec2 p,float cell,float sp){   // a raindrop's ring in each square of a grid, a new place each time: xy the slope it adds, z how strong
  vec2 g=floor(p/cell);float h=wHash(g),tt=uT*sp*(.7+.6*h)+h*7.,n=floor(tt),ph=tt-n;
  vec2 c=(g+.2+.6*vec2(wHash(g+n*1.31),wHash(g.yx+n*2.17+5.)))*cell,dv=p-c;float d=length(dv),e=(d-ph*cell*.42-.3)/.7,k=exp(-e*e)*(1.-ph)*(1.-ph);
  return vec3(dv/max(d,.01)*e*k,k);}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  float wSpark=0.;
  {float sd=1e5;for(int i=0;i<3;i++){vec4 L=uLand[i];sd=min(sd,length(max(vec2(0.),max(L.xy-vWp,vWp-L.zw))));}
   vec4 w0=texture2D(uRip,vWp/310.+vec2(uT*.0026,uT*.0011)),w1=texture2D(uRip,vec2(vWp.x*.936-vWp.y*.352,vWp.x*.352+vWp.y*.936)/118.+vec2(-uT*.006,uT*.0045)),w2=texture2D(uRip,vec2(vWp.x*.6+vWp.y*.8,vWp.y*.6-vWp.x*.8)/47.+vec2(uT*.011,-uT*.008));   // (each layer turned its own way: laid square to each other, the finest one's repeat showed as a weave over open water)
   float dd=sd-uShore.x*(.5+.5*sin(uT*.5+w0.z*9.+vWp.x*.013+vWp.y*.017)),deep=smoothstep(0.,uShore.y,dd);   // (dd: how far out from the waterline, which creeps in and out)
   float gust=smoothstep(.34,.7,texture2D(uRip,vWp/760.+vec2(uT*.0012,-uT*.0007)).z);   // (ruffled here, glassy there: the wind comes over it in patches)
   vec2 sl=(w0.xy-.5)*uGl.x+((w1.xy-.5)*.17+(w2.xy-.5)*.1)*mix(.12,1.,gust);
   vec3 rr=wRing(vWp,10.,1.5)+wRing(vWp+vec2(8.3,5.1),15.,1.15);sl+=rr.xy*uRain*.13;
   sl*=mix(.4,1.,deep);
   vec3 nW=normalize(vec3(-sl.x,1.,-sl.y));normal=normalize((viewMatrix*vec4(nW,0.)).xyz);
   float brk=smoothstep(.3,.62,w2.z*.55+w1.z*.45),foam=(1.-smoothstep(.1,2.1,dd))*smoothstep(-.3,.15,dd)*mix(.3,1.,brk);   // (the foam along the waterline, broken up)
   for(int i=0;i<2;i++){float ph=fract(uT*.085+float(i)*.5+w0.z*.7),dl=(1.-ph)*uShore.y*1.25,e=(dd-dl)/1.1;foam+=exp(-e*e)*smoothstep(0.,.3,ph)*(1.-smoothstep(.82,1.,ph))*brk*.6*step(0.,dd);}   // (and two thin lines of it coming in)
   foam=clamp(foam*uShore.z,0.,1.);
   diffuseColor.rgb=mix(mix(uShal,diffuseColor.rgb,deep),vec3(.5,.56,.6),foam);
   diffuseColor.a=max(smoothstep(-.4,.4,dd)*mix(.3,1.,smoothstep(0.,uShore.y*.8,dd)),foam*.85);
   roughnessFactor=mix(roughnessFactor,.95,foam);
   vec3 wp=vec3(vWp.x,0.,vWp.y),Vw=normalize(cameraPosition-wp);vec2 fw=normalize(vWp-cameraPosition.xz);
   float dR=max(dot(reflect(-Vw,nW),normalize(vec3(fw.x*.64,.77,fw.y*.64))),0.),cr=smoothstep(.56,.8,w2.z)*smoothstep(.3,.62,w1.z);   // (cr: only the wavelets' crests glint. Every part of the water that faced the light glinting, a camera tilted down to that angle saw one burnt-out white sheet)
   wSpark=(pow(dR,uGl.y)*cr*uGl.z*mix(uGl.w,1.,gust)+pow(dR,48.)*.02)*(1.-foam)*deep+rr.z*uRain*.03;}`)
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n  reflectedLight.directSpecular*=.07;reflectedLight.indirectSpecular+=vec3(.3,.36,.46)*wSpark;');};   // (the moon's and the lamps' own shine turned well down: on water this smooth, a camera turned toward the moon saw one burnt-out white sheet across the bay)
  m.customProgramCacheKey=()=>'water132j';return m;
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
// a ground plane's material (laid flat: its u along +x, v along -z): tiles of `tile` units, bumps of strength k (none on
// standing water: a puddle is a flat mirror; its bumps made it glitter)
function wetGround(mat,w,h,tile=34,k=.12){   // (k .6 until v127, .34 until v129: the bumps read as crumpled foil wherever a lamp caught them; now a faint ripple)
  const U={uDetN:{value:detailNormalTex()},uDetRep:{value:new T.Vector2(w/tile,h/tile)},uDetK:{value:k}};
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uDetN;uniform vec2 uDetRep;uniform float uDetK;')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n  {vec3 dn=texture2D(uDetN,vUv*uDetRep).xyz*2.-1.;dn.xy*=uDetK*smoothstep(.08,.36,roughnessFactor);vec3 Tt=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),Bt=normalize((viewMatrix*vec4(0.,0.,-1.,0.)).xyz);normal=normalize(Tt*dn.x+Bt*dn.y+normal*dn.z);}');};
  const env=nightEnv();if(env){mat.envMap=env;mat.envMapIntensity=.75;}
  mat.customProgramCacheKey=()=>'wet2';mat.needsUpdate=true;return mat;
}

/* ---------- 3D effects that glow: muzzle flashes at the real muzzle, fireballs and smoke from blasts ----------
   (They used to be drawn flat on the overlay, which the bloom can't reach.) A small pool of sprites per scene. */
const FXT={};
function fxTex(kind){
  if(FXT[kind])return FXT[kind];
  const N=128,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),m=N/2;
  if(kind==='flare'){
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
