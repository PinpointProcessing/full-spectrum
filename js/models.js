/* Vehicle models from data (since v128; Bryan, after the look pass: "The vehicles too"). The models are Kenney's (Car Kit, Train
   Kit: www.kenney.nl, Creative Commons Zero), converted offline into js/models-data.js (tools/models/convert.py): no loader and no
   textures at run time, so they work from file:// and cost one material. In a model's own metres x is across, y up, z along, its
   nose to +z.
   modelParts(name): its parts as geometries about their pivots, cached: [{n, p:[pivot], g}] (null if the data isn't there: every
   caller keeps its own hand-built vehicle as the fallback).
   modelGeo(name,o): the same with the paint changed, cached per look: o.tint a colour the painted parts are pulled towards (o.tintK
   0..1; glass, tyres and greys are left alone: only vertices with some colour in them), o.dark a multiplier (a wreck).
   modelPlace(name,x,y,z,yaw,o): its meshes put into `scene` at a spot (a mesh a part, filed under meshOwner like addMesh's), o.s
   units per metre: a number, or [across, up, along] to stretch a wagon to its footprint; parts o.keep(name) picks (wheels,
   bogies) keep the first scale so they stay round. Returns the meshes.
   modelGroup(name,o): the same as one Group about the origin (the gallery, the gun jeep builds its own from modelGeo). */
const MODEL_GEO=new Map(),MODEL_LOOK=new Map(),MODEL_MAT=new Map();
function modelParts(name){
  if(MODEL_GEO.has(name))return MODEL_GEO.get(name);
  const M=typeof MODEL_DATA!=='undefined'&&MODEL_DATA[name];if(!M){MODEL_GEO.set(name,null);return null;}
  const bin=atob(M.d),buf=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);
  const dv=new DataView(buf.buffer),out=[];let o=0;
  for(const P of M.parts){
    const pos=new Float32Array(P.v*3),nor=new Float32Array(P.v*3),col=new Float32Array(P.v*3),k=M.m/32767;
    for(let i=0;i<P.v*3;i++)pos[i]=dv.getInt16(o+i*2,true)*k-P.p[i%3];o+=P.v*6;
    for(let i=0;i<P.v*3;i++)nor[i]=dv.getInt8(o+i)/127;o+=P.v*3;
    for(let i=0;i<P.v*3;i++){const c=buf[o+i]/255;col[i]=c<.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);}o+=P.v*3;   // (the palette is sRGB; a material's colour is light)
    if(o%2)o++;
    const idx=new Uint16Array(P.i);for(let i=0;i<P.i;i++)idx[i]=dv.getUint16(o+i*2,true);o+=P.i*2;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(new T.BufferAttribute(idx,1));
    out.push({n:P.n,p:P.p,g});
  }
  MODEL_GEO.set(name,out);return out;
}
function modelGeo(name,o={}){
  const parts=modelParts(name);if(!parts)return null;if(o.tint==null&&(o.dark??1)===1)return parts;
  const key=name+'|'+o.tint+'|'+(o.tintK??.8)+'|'+(o.dark??1);if(MODEL_LOOK.has(key))return MODEL_LOOK.get(key);
  const tint=o.tint!=null?new T.Color(o.tint):null,tk=o.tintK??.8,dark=o.dark??1,c=new T.Color(),c0=new T.Color(),hsl={},th={};if(tint)tint.getHSL(th);
  const out=parts.map(P=>{const g=P.g.clone(),a=g.attributes.color;
    for(let i=0;i<a.count;i++){c.setRGB(a.getX(i),a.getY(i),a.getZ(i));
      if(tint){c.convertLinearToSRGB();c.getHSL(hsl);     // the paint is judged and mixed as the colours you'd name (sRGB), then back to light
        if(hsl.s>.2&&hsl.l>.3){c0.copy(c);c.setHSL(th.h,th.s,clamp(th.l*clamp(hsl.l/.5,.75,1.3),0,1));if(tk<1)c.lerp(c0,1-tk);}   // repaint what's painted: the tint, lighter and darker as the paint was
        c.convertSRGBToLinear();}
      a.setXYZ(i,c.r*dark,c.g*dark,c.b*dark);}
    return{n:P.n,p:P.p,g};});
  MODEL_LOOK.set(key,out);return out;
}
// (worn: post.js's wear on it, since v133: rain streaks, grime on its roof, dirt up its sides. It's laid by where a point is in
//  the world, so only for a vehicle that stands still: on one that drives, the streaks would stay behind as it moved.)
function modelMat(o={},worn){const key=JSON.stringify(o)+(worn?'|w':'');if(!MODEL_MAT.has(key)){const m=new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.5,metalness:.2,side:T.DoubleSide},o));MODEL_MAT.set(key,worn&&typeof weather==='function'?weather(m,{sat:1.5}):m);}return MODEL_MAT.get(key);}   // (wet paint since v134, the AAA pass: .5 and a little metal, .74 and .1 before, so a lamp beside the truck or the train shows on it; the burnt-out car keeps its own, matte soot)
function modelPlace(name,x,y,z,yaw,o={}){
  const parts=modelGeo(name,o);if(!parts)return null;
  const S=Array.isArray(o.s)?o.s:[o.s||10,o.s||10,o.s||10],cs=Math.cos(yaw),sn=Math.sin(yaw),out=[],mat=o.material||modelMat(o.mat,o.worn);
  for(const P of parts){
    const keep=o.keep&&o.keep(P.n),m=new T.Mesh(P.g,mat);m.castShadow=true;m.receiveShadow=true;
    m.scale.set(S[0],keep?S[0]:S[1],keep?S[0]:S[2]);m.rotation.y=yaw;
    const lx=P.p[0]*S[0],ly=P.p[1]*(keep?S[0]:S[1]),lz=P.p[2]*S[2];
    m.position.set(x+lx*cs+lz*sn,y+ly,z-lx*sn+lz*cs);m.userData.part=P.n;
    (o.parent||scene).add(m);if(meshOwner&&!o.parent)(meshOwner.meshes=meshOwner.meshes||[]).push(m);out.push(m);
  }
  return out;
}
function modelGroup(name,o={}){const g=new T.Group();if(!modelPlace(name,0,0,0,0,Object.assign({},o,{parent:g})))return null;return g;}
