// The options in the menu.
import { bar } from './panels.js';
import { lands, fetchLand } from './scene.js';
import { snd } from './speaker.js';
import { opt, store, save, game, $ } from './state.js';
import { startDemo } from './trip.js';
import { sides } from './words.js';

// ---- options panel
export function setOpt(k, v) { opt[k] = v; store.opt = opt; save(); if (k === 'sound') snd.set(v); if (k === 'mirror' && game.world) game.world.mirrorOn = v; if (k === 'lite' && game.world) setLite(); paintOpts(); }
export function setLite() { game.world.lite = opt.lite; game.world.quality = opt.lite ? 0.62 : 1; game.world.resize(innerWidth, innerHeight); }
export function paintOpts() { for (const b of document.querySelectorAll('[data-opt]')) b.setAttribute('aria-pressed', String(!!opt[b.dataset.opt])); for (const b of document.querySelectorAll('[data-set]')) { const [k, v] = b.dataset.set.split(':'); b.setAttribute('aria-pressed', String(opt[k] === v)); } $('o-side').hidden = !sides(); $('o-land').hidden = !lands(); }
export function goLand() { // chosen in the menu: fetch, then show it behind the menu; the last choice wins
  const c = opt.country, note = (t) => ($('o-load').textContent = t); note(''); if (c === 'cn' || c === game.land) { game.fetching = null; game.land = c; paintOpts(); if (game.demo) startDemo(); return Promise.resolve(); }
  note('正在下载…'); const p = (game.fetching = fetchLand(c, (k) => { if (game.fetching === p) { note(`正在下载 ${Math.round(k * 100)}%`); bar(k * 100); } }).then(() => { if (game.fetching !== p) { if (opt.country === 'cn') game.land = 'cn'; return; } note(''); game.fetching = null; paintOpts(); if (game.demo) startDemo(); }, (e) => { console.warn('country', e); if (game.fetching !== p) return; game.fetching = null; setOpt('country', game.land); note('下载失败，请检查网络后再试'); })); return p;
}
