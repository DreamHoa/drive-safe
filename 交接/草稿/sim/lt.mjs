// left turn: how each arming ends, and the turner's path
const [,,dir,A,B,country='cn',only='left_turn',env='city']=process.argv;const {drive}=await import(dir+'/test/driver.mjs');
const o={};let seen3=0;for(let i=+A;i<=+B;i++){let E0=null,path=[],on=0;drive({env,country,only,look:'day',seed:i*53+1,speed:country==='ph'?33:50,head:2,r:1.2,looks:true,wander:6,time:55,each:(S)=>{const E=S.ev;if(E&&E!==E0){E0=E;E0.arm=S.t;}
 if(E&&E.onset===S.t){on++;}
 if(!E&&E0&&!E0.end){E0.end=1;const k=E0.onset===null?(E0.fake?'fake':'cancel after '+Math.round((S.t-E0.arm)/3)*3):'live';o[k]=(o[k]||0)+1;}
 if(E&&E.onset!==null&&i==+A){const c=S.actors.find(a=>a.id===E.a);const t=S.t-E.onset;if(c&&Math.round(t*60)%18==0)path.push(t.toFixed(1)+':'+c.x.toFixed(1)+'/'+c.u.toFixed(1)+'/'+(S.ego.s+8+2.4-c.s).toFixed(0));}
 }});if(on)seen3++;if(path.length)console.log(path.join(' '));}
console.log('seen in',seen3,'of',B-A+1,JSON.stringify(o));
