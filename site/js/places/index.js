// The countries whose roads can be drawn. HOME is there from the start, the others are fetched when they are first asked for.
// A new country: a folder here with an index.js like cn/index.js or ph/index.js, its line below, its numbers in sim/countries/.
//
// What a country hands over:
//   build(env, view)    env 'hwy' | 'city' | 'rural' -> THREE.Group, laid out along a straight road: metres, forward is -z
//                       (z = -s), right +x, 0 = middle of the default lane. The bends are made by the graphics card.
//                       group.userData: P length of a tile, N how many, back how many stay behind the car, tiles, hall [wall right,
//                       wall left, height] for reflections, marks [{ g, every, off }] things at fixed places, bends (kit/bends.js),
//                       hills, text (writing, turned back with left-hand traffic), shops, twin (tiles before the view repeats),
//                       and if needed place(s), sync(view, S, z) every frame, draw(view, cam, kind) before every picture
//   LOOK                light of its own: replaces single values of view/looks.js
//   STREET_LAMPS        true: the shaders light its streets (every 30 m on both kerbs); false: it draws pools of light itself
//   only for those fetched later:
//   load(tick), FILES   fetches everything; how often tick is called            free(view)   gives everything back
//   ONE_SIDE            'R' or 'L' if its roads are made for one side only
// Of `view` a place may use: m (materials, kit/materials.js), fac, shop, tx (pictures), fx, trees, ground, P (light now), root,
// scene, country, env. All else belongs to view/.
import * as cn from './cn/index.js';

export const HOME = cn, HOME_NAME = 'cn';
export const ABROAD = { ph: () => import('./ph/index.js') };
