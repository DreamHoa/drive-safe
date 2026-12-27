// Someone on foot. a.dark: dressed in black, hard to see at night. a.vest: wears a reflective vest.
import { person } from './body.js';
import { vest } from './vest.js';

export default (a) => (a.vest ? vest(person({ who: ['m1', 'm4'][a.id % 2] })) : person({ dark: a.dark }));
