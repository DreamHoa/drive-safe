// A plain wheel standing on the ground: middle at x, z; R its radius, w its width.
import * as THREE from '../../../lib/three.module.js';
import { M } from './materials.js';
import { mesh } from './shape.js';

export function wheel(g, x, z, R, w) { g.add(mesh(new THREE.TorusGeometry(R - w * 0.42, w * 0.5, 12, 30).rotateY(Math.PI / 2), M.tyre, x, R, z)); const h = mesh(new THREE.CylinderGeometry(R * 0.62, R * 0.62, w * 0.35, 24).rotateZ(Math.PI / 2), M.steel, x, R, z); g.add(h); }
