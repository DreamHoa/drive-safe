// Keeps the place around the player: tiles, far hills, signs, detailed trees and whatever a place moves by itself.
import { placeSigns } from '../places/kit/bends.js';
import { growNear } from '../places/kit/plants.js';

export function moveScenery(view, S) {
  const s = S.ego.s, z = -s;
  const f = view.root.userData, first = Math.round(s / f.P); if (f.place) f.place(s); else f.tiles.forEach((t, i) => (t.position.z = -(first + i - f.back) * f.P)); if (f.hills) { f.hills.position.set(0, 0, z); f.hills.rotation.y = view.course; } for (const k of f.marks) k.g.position.z = -((Math.floor((s - k.off - 280) / k.every) + 1) * k.every + k.off); if (f.bends) placeSigns(view, f.bends, s); view.here = s; view.S = S; growNear(view, view.grove, f.P * (f.twin || 1), z); f.sync?.(view, S, z); // a sign moves on once it is 280 m behind, out of the mirrors
}
