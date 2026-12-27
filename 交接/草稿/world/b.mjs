import * as R from '/home/user/drive-safe/site/js/sim/road.js';
for(const [e,c] of [['hwy','cn'],['city','cn'],['rural','cn'],['rural','ph']]){console.log(e,c);console.log(R.bends(e,c).map(b=>`${b.s|0}-${b.end|0} r${b.r|0} t${b.turn|0}`).join(' | '))}
