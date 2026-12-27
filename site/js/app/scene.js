// Which roads are on screen. The files of another country are fetched the first time somebody chooses it.
import { game } from './state.js';

export const lands = () => typeof game.world?.loadCountry === 'function';
export const scene = (env, look, side = game.S.side, c = game.land) => (lands() ? game.world.setScene(env, look, side, c) : game.world.setScene(env, look, side));
export async function fetchLand(c, tell) { await game.world.loadCountry(c, tell); game.land = c; } // world keeps one country at a time, so this may have to load again
