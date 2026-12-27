// The photographs that roads, ground and house fronts are made of (site/img/). name_n: the relief of name, or for fronts the lit windows.
import { picture } from '../../models/kit/files.js';

const NAMES = ['asphalt', 'asphalt_n', 'grass', 'grass_n', 'dirt', 'dirt_n', 'pave', 'pave_n', 'concrete', 'concrete_n', 'f_tower', 'f_tower_n', 'f_brick', 'f_brick_n', 'f_old', 'f_old_n', 'f_office', 'f_office_n', 'shop', 'shop_n'];
export const FILES = NAMES.length; // how often tick is called
export const loadPictures = (tx, tick) => NAMES.map(async (f) => { tx[f] = await picture('img/' + f, { srgb: !/^(asphalt|grass|dirt|pave|concrete)_n$/.test(f) }); tick(); });
