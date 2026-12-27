import { setCountry } from './site/js/sim/index.js'; import { sight } from './site/js/sim/road.js';
for (const c of ['cn','ph']) { setCountry(c); for (const x of [30,20,15,10]) { const l=[]; for (const D of [15,20,30,40,60]) l.push(D+':'+(sight({env:'city',country:c,ego:{s:240*8-D,x:0}},240*8+2.4,x)?'见':'挡')); console.log(c,'横路上 x',x,l.join(' ')); } }
