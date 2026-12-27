import fs from 'node:fs';import {boot,els} from './dom.mjs';const d=await boot('/home/claude/drive-safe/site/js/game.js');globalThis.window=globalThis;
const src=fs.readFileSync('/home/claude/drive-safe/test/play.cjs','utf8');const m=src.match(/const HELP = `([\s\S]*?)`;/)[1].replaceAll("import('./js/","import('/home/claude/drive-safe/site/js/");
await (0,eval)(m.replace(/^\(async/,'(async'));d.setOpt('level','max');
const said=()=>['d-h','d-sub','d-name','d-why','d-tip'].map(i=>els[i].textContent).join(' | ')+' | list '+(els['d-list'].innerHTML.match(/<b>.*?<\/span>/g)||[]).map(x=>x.replace(/<[^>]*>/g,' ')).join('/');
const end=()=>{if(d.S.hit&&d.mode==='run')d.crashed()};
if(!d.trip)d.startTrip();
for(const n of Object.keys(stage)){stage[n]();end();console.log(n,d.S.hit?'':'NO CRASH',said())}
const late=(S,t)=>({thr:t<.8?.6:0,brk:t>1.9?.6:0,analog:true});
for(const [id,act,o] of [['lead_brake',(S,t)=>({thr:t<.6?.5:0,brk:t>1.6?.7:0,analog:true}),{head:1.1}],['runner',late,{v:33,kind:'person'}],['debris',()=>({thr:.4,analog:true}),{v:32,kind:'tyre'}],['bend_stop',late,{v:19}],['bend_walk',late,{v:19}],['pothole_hwy',()=>({thr:.2,analog:true}),{v:30,kind:'pothole'}]]){if(id==='runner')d.setOpt('env','hwy');if(id==='bend_stop')d.setOpt('env','rural');const k=danger(id,act,o);end();console.log(id,'try',k,said(),'play button hidden:',els['d-re-play'].hidden)}
