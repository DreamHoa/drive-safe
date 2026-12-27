// the real download code of the whole game (China and the Philippines) against a server that breaks off the first request for EVERY file
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {register} from 'node:module';
const root='/home/claude/drive-safe/site',FAIL=+process.argv[2],asked=new Map();
const server=http.createServer((q,r)=>{const p=decodeURIComponent(q.url.split('?')[0]);const n=(asked.get(p)||0)+1;asked.set(p,n);if(n<=FAIL)return q.socket.destroy();fs.readFile(root+p,(e,d)=>{if(e){r.writeHead(404);r.end()}else r.end(d)})});await new Promise(r=>server.listen(0,r));const at='http://127.0.0.1:'+server.address().port+'/';
globalThis.self=globalThis;globalThis.ProgressEvent??=class extends Event{constructor(t,o){super(t);Object.assign(this,o)}};
class Img extends EventTarget{width=8;height=8;naturalWidth=8;naturalHeight=8;set src(u){this._s=u;(async()=>{try{if(!u.startsWith('blob:')&&!u.startsWith('data:')){const r=await fetch(u);if(!r.ok)throw 0;await r.arrayBuffer()}this.dispatchEvent(new Event('load'))}catch{this.dispatchEvent(new Event('error'))}})()}get src(){return this._s}}
const ctx=new Proxy({},{get:(t,k)=>k==='getImageData'||k==='createImageData'?(a,b,c,d)=>({data:new Uint8ClampedArray((c||a)*(d||b)*4),width:c||a,height:d||b}):k in t?t[k]:()=>({addColorStop(){},width:10}),set:(t,k,v)=>(t[k]=v,true)});
globalThis.document={createElementNS:(_,n)=>n==='img'?new Img:{getContext:()=>ctx,width:8,height:8,style:{}},createElement:()=>({getContext:()=>ctx,width:8,height:8,style:{},toDataURL:()=>''})};
// BASE comes from import.meta.url (file:), so send file: addresses to the server instead
const F=globalThis.fetch,to=u=>{u=typeof u==='string'?u:u.url??String(u);return u.startsWith('file:')?at+decodeURIComponent(u.slice(('file://'+root+'/').length)):u};globalThis.fetch=(u,o)=>F(to(u),o);const R=globalThis.Request;globalThis.Request=class extends R{constructor(u,o){super(to(u),o)}};
const {World}=await import(root+'/js/world.js');const w=Object.create(World.prototype);
for(const k of ['buildSky','buildLights','buildMaterials','buildRain','buildPost'])w[k]=()=>{};w.buildCar=()=>{w.carG={traverse(){}}};let trees=0;w.treeKind=(l,bin,a,b)=>{if(!l||!(bin instanceof ArrayBuffer)||bin.byteLength<1000||!a||!b)throw Error('tree');trees++;return{}};
let last=0,t0=Date.now();const say=e=>`${e.message} file=${e.file}`;
try{await w.load(k=>last=k);console.log('China: loaded, progress',last.toFixed(2),'trees',trees,'textures',Object.keys(w.tx).length)}catch(e){console.log('China failed:',say(e))}
const {CAR}=await import(root+'/js/models.js');console.log('cars',Object.keys(CAR).length);
try{const ph=await import(root+'/js/ph.js');let n=0;await ph.load(()=>n++);console.log('Philippines: loaded, ticks',n,'of',ph.FILES,'jeepney',!!CAR.jeepney)}catch(e){console.log('Philippines failed:',say(e))}
console.log('files',asked.size,'requests',[...asked.values()].reduce((a,b)=>a+b,0),((Date.now()-t0)/1000).toFixed(1)+' s');process.exit(0)
