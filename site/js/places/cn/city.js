// A street in a Chinese town. One tile of 240 m with a junction in its middle, repeated; see hwy.js.
import { blocks } from './parts/blocks.js';
import { kerbs } from './parts/kerbs.js';
import { signals } from './parts/signals.js';
import { skyline } from './parts/skyline.js';
import { streetLamps } from './parts/street-lamps.js';
import { street } from './parts/street-lines.js';
import { streetTrees } from './parts/street-trees.js';

export const city = {
  P: 240, N: 6, back: 2, hall: [11.5, 21.4, 34],
  tile(view, tile, P) {
    street(view, tile, P); kerbs(view, tile, P); blocks(view, tile, P); streetTrees(view, tile, P); streetLamps(view, tile); signals(view, tile);
  },
  far(view, root) { skyline(view, root); },
  marks: [],
};
