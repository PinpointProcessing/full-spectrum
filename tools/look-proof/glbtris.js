// triangle counts of GLB files: node glbtris.js DIR
const fs=require('fs'),path=require('path');const dir=process.argv[2];let tot=0;
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.glb')).sort()){
  const b=fs.readFileSync(path.join(dir,f));const jl=b.readUInt32LE(12);const g=JSON.parse(b.slice(20,20+jl).toString('utf8'));
  let tri=0,prim=0;for(const m of g.meshes||[])for(const p of m.primitives){prim++;tri+=((p.indices!=null?g.accessors[p.indices].count:g.accessors[p.attributes.POSITION].count)/3)|0;}
  const mats=(g.materials||[]).map(m=>(m.alphaMode||'OPAQUE')[0]).join('');
  console.log(f.padEnd(30),String(tri).padStart(8),'tris',String(prim).padStart(3),'prims',String((g.nodes||[]).length).padStart(3),'nodes',(b.length/1e6).toFixed(2)+' MB',mats,(g.images||[]).map(i=>i.mimeType.split('/')[1]).join(','));tot+=b.length;}
console.log('total',(tot/1e6).toFixed(1),'MB');
