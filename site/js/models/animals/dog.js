// A dog. In headlights its eyes shine back, far beyond where the dog itself can be made out.
import { sprite } from '../kit/materials.js';
import { beast } from './beast.js';

export default () => {
  const g = beast('dog', false), eyes = [-0.045, 0.045].map((x) => sprite(g, 0xffffff, x, 0.75, -0.55, 0.12));
  g.userData.lod = (far, shadow, m) => { for (const e of eyes) { e.scale.setScalar(0.1 + Math.max(0, m) * 0.0022); e.position.x = Math.sign(e.position.x) * (0.045 + Math.max(0, m) * 0.0004); } };
  g.userData.lights = (o) => { for (const e of eyes) { e.visible = o.night > 0 && o.front !== false; e.material.color.setRGB(0.9, 1.5, 0.75).multiplyScalar(1.5 * (o.night || 0) * (o.dim ?? 1)); } }; return g;
};
