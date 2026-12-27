// Rice.
import { Strips, V } from '../kit.js';
import { LEFT } from './parts.js';

export function rice() { const L = new Strips(LEFT); for (let i = 0; i < 3; i++) { const y = i * 1.05 + 0.3, c = Math.cos(y), s = Math.sin(y), id = [[-0.5, 0, 0.545, 0.408], [0.5, 0, 0.965, 0.408], [0.5, 1, 0.965, 0.628], [-0.5, 1, 0.545, 0.628]].map(([a, b, u, v]) => L.vert(V(c * a * 1.3, b * 0.75, s * a * 1.3), V(0, 1, 0), u, v)); L.quad(...id); } return L.geo(); }
