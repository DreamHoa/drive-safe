// Trees and bushes: which there are is written in models/trees.json, each with its files in models/trees/<name>/.
//   loadTrees(view, tick)   fetches them and fills view.trees: name -> { cross, im: two crossed pictures of the tree for far off;
//                           inst: the full model close by; cap: how many of those at most; lists: where they stand }
// Where trees grow is up to the places: places/kit/plants.js.
import { data } from '../../core/assets.js';
import { readTable } from '../../core/table.js';
import { BASE, picture } from '../kit/files.js';
import { growTree } from './grow.js';

const TREES = (await readTable('trees.json')).kinds, NAMES = Object.keys(TREES);
export const FILES = NAMES.length * 3; // how often tick is called
export function loadTrees(view, tick) {
  view.trees = {}; const told = (q) => (tick(), q);
  return NAMES.map(async (k) => { const at = `models/trees/${k}/`, [bin, bark, leaf] = await Promise.all([data(BASE + at + 'mesh.bin', 'arrayBuffer').then(told), picture(at + 'bark').then(told), picture(at + 'leaf', { repeat: false, aniso: 4 }).then(told)]); view.trees[k] = growTree(view, TREES[k], bin, bark, leaf); });
}
