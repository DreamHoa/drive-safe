// pace the road itself allows someone who wants v km/h: harmonic mean of min(v, easySpeed) over the whole road
const {setCountry,easySpeed,WRAP,ENVS}=await import('/home/claude/drive-safe/site/js/traffic.js');
for(const [country,l] of [['cn',{hwy:116,city:54,rural:68}],['ph',{hwy:95,city:45,rural:58}]]){setCountry(country);for(const env in l){const S={env,country,mu:.95};let t=0,min=99;for(let s=0;s<WRAP;s+=5){const v=Math.min(l[env]/3.6,easySpeed(S,s));t+=5/v;min=Math.min(min,v)}console.log(country,env,'wants',l[env],'road allows',(WRAP/t*3.6).toFixed(1),'slowest',(min*3.6).toFixed(0));}}
