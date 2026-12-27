// Parts that two- and three-wheelers share: wheels, helmets, legs on the pedals.
import * as THREE from '../../../lib/three.module.js';
import { M, keep, std } from '../kit/materials.js';
import { mesh, V3 } from '../kit/shape.js';
import * as T from '../kit/tex.js';

export function wheel(g, x, z, R, w) { g.add(mesh(new THREE.TorusGeometry(R - w * 0.42, w * 0.5, 12, 30).rotateY(Math.PI / 2), M.tyre, x, R, z)); const h = mesh(new THREE.CylinderGeometry(R * 0.62, R * 0.62, w * 0.35, 24).rotateZ(Math.PI / 2), M.steel, x, R, z); g.add(h); }

// ---- two-wheelers -------------------------------------------------------
const spokes = () => keep('spk', () => std({ map: T.canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = '#c9ced2'; g.lineWidth = 1.6; for (let i = 0; i < 36; i++) { const q = (i / 36) * 6.283; g.beginPath(); g.moveTo(128 + Math.cos(q + 0.5) * 9, 128 + Math.sin(q + 0.5) * 9); g.lineTo(128 + Math.cos(q) * 122, 128 + Math.sin(q) * 122); g.stroke(); } g.fillStyle = '#8b9094'; g.beginPath(); g.arc(128, 128, 11, 0, 7); g.fill(); }), transparent: true, side: THREE.DoubleSide, roughness: 0.35, metalness: 0.6, depthWrite: false }));
export function thinWheel(g, z, R, w) { const h = new THREE.Group(); h.position.set(0, R, z); h.add(mesh(new THREE.TorusGeometry(R - w / 2, w / 2, 8, 34).rotateY(Math.PI / 2), M.tyre), mesh(new THREE.TorusGeometry(R - w * 1.15, w * 0.28, 6, 34).rotateY(Math.PI / 2), M.chrome, 0, 0, 0, false), mesh(new THREE.CircleGeometry(R - w, 30).rotateY(Math.PI / 2), spokes(), 0, 0, 0, false)); g.add(h); return h; }
export const aim = (o, f) => { o.material.defines = { FACING: f }; return o; };
const SHIRT = [0x2f5d8c, 0x9b2f2a, 0x3c6b4a, 0xb98a2a, 0x5a5d63];
// A helmet that sits where this rider's head really is.
export function helmet(g, r, mat, visor) { g.updateMatrixWorld(true); let h = null; r.traverse((o) => { if (!h && /_Head$/.test(o.name)) h = o; }); const p = h ? h.getWorldPosition(V3()) : V3(0, 1.5, 0.1), m = mesh(new THREE.SphereGeometry(0.152, 26, 18), mat, p.x, p.y + 0.085, p.z - 0.012); m.scale.set(0.93, 1, 1.12); g.add(m); const v = mesh(new THREE.SphereGeometry(0.155, 22, 10, Math.PI * 1.17, Math.PI * 0.66, 1.15, 0.72), visor, p.x, p.y + 0.085, p.z - 0.016, false); v.scale.copy(m.scale); g.add(v); }
// Seated people keep one posture; for a cyclist the thighs and shins follow the pedals a little.
export function legs(r) { const B = {}; r.traverse((o) => { for (const n of ['L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf']) if (o.name.endsWith(n)) B[n] = [o, o.quaternion.clone()]; }); if (!B.L_Thigh || !B.L_Calf) return; const q = new THREE.Quaternion(), ax = V3(0, 0, 1), turn = (n, a) => B[n][0].quaternion.copy(B[n][1]).multiply(q.setFromAxisAngle(ax, a)); r.userData.pedal = (t) => { for (const [n, p] of [['L', 0], ['R', Math.PI]]) { const k = Math.sin(t + p); turn(n + '_Thigh', -0.42 + 0.3 * k); turn(n + '_Calf', 0.62 + 0.42 * Math.cos(t + p + 0.4)); } }; r.userData.pedal(0); }
