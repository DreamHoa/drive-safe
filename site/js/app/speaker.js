// The one loudspeaker of the page.
import { Sound } from './sound.js';
import { game } from './state.js';
import { sd } from './words.js';

export const snd = new Sound();
export const hush = () => snd.update(game.S, { on: false, sd: sd() });
