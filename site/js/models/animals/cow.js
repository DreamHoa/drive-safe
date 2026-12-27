// A cow, brown or black and white.
import { beast } from './beast.js';

export default (a) => beast(a.id % 2 ? 'cow' : 'cow2', true);
