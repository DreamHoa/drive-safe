const R='/home/user/drive-safe/site/js/'; const M=await import(R+'drive/index.js'),T=await import(R+'sim/index.js'); const res={};
for(const ds of [-5,-4.2,-3.5]){ for(let q=0;q<400;q++){ const S=M.createDrive({env:'hwy',look:'day',level:'max',seed:q*7919+3,used:{},side:'R',country:'cn'});S.actors=[];S.frozen=1;S.next=1e9;S.ego.v=28;S.set=28;
 T.add(S,{kind:'sedan',x:-3.75,lane:-3.75,s:S.ego.s+ds,u:28,v0:28,T:1.2,role:'traffic',think:1e9,script:1,force:0});
 const go=(n,i)=>{for(let k=0;k<n*60&&S.state!=='done';k++)M.step(S,{thr:0,brk:0,steer:0,...i},1/60)}; go(1,{});go(9,{steer:-.5,analog:true}); const k=ds+' '+(S.hit?S.hit.kind+(S.hit.side?' side':'')+(S.hit.rear?' rear':''):'none'); res[k]??=[0,[]]; res[k][0]++; if(res[k][1].length<3) res[k][1].push([Math.round(S.ego.s),T.curve?.('hwy','cn',S.ego.s)]);}}
console.log(res);
