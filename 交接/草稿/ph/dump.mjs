import {Vector3 as V3} from '/home/user/drive-safe/site/lib/three.module.js'; import fs from 'fs'; import { GLTFLoader } from '/home/user/drive-safe/site/lib/GLTFLoader.js'; import { MeshoptDecoder } from '/home/user/drive-safe/site/lib/meshopt_decoder.module.js';
globalThis.self=globalThis; globalThis.ProgressEvent??=class{};
await MeshoptDecoder.ready; const b=fs.readFileSync('/home/user/drive-safe/site/models/ph/ph.glb'); const L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const g=await L.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),''); g.scene.updateMatrixWorld(true);
const at=JSON.parse(fs.readFileSync('/home/user/drive-safe/site/img/ph/atlas.json')); const out={};
g.scene.traverse(m=>{ if(!m.isMesh) return; const n=m.name||m.parent.name; const G=m.geometry.toNonIndexed(),q=G.attributes.position,u=G.attributes.uv,v=new V3(),p={count:q.count,a:[]}; for(let i=0;i<q.count;i++){v.fromBufferAttribute(q,i).applyMatrix4(m.matrixWorld);p.a.push([v.x,v.y,v.z]);} p.getX=i=>p.a[i][0];p.getY=i=>p.a[i][1];p.getZ=i=>p.a[i][2]; let l=[]; for(let i=0;i<p.count;i+=3){ const P=[0,1,2].map(j=>[p.getX(i+j),p.getY(i+j),p.getZ(i+j)]),U=[0,1,2].map(j=>[u.getX(i+j),u.getY(i+j)]); l.push({P,U}); } out[n]=l; });
fs.writeFileSync(process.argv[2],JSON.stringify(out)); for(const n in out) console.log(n,out[n].length);
