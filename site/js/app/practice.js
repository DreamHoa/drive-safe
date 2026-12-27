// One danger at a time, with what was practised on this computer.
import { EVENTS, ENVS } from '../drive/index.js';
import { show } from './panels.js';
import { store, $, game, opt } from './state.js';
import { homeOf, startTrip } from './trip.js';
import { road, lr, LANDS } from './words.js';

// ======== one danger at a time, with what was practised on this computer ========
export function practice(filter) {
  const log = store.practice || {}, all = EVENTS.filter(homeOf), some = (f) => all.filter(f).length; $('progress').textContent = `本机已练 ${some((s) => log[s.id])} / ${all.length} 种，上次发生碰撞的有 ${some((s) => log[s.id]?.missed)} 种。`;
  for (const b of $('filters').querySelectorAll('[data-filter]')) b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
  const fits = all.filter((s) => filter === 'all' || (filter === 'new' ? !log[s.id] : log[s.id]?.missed));
  $('l-body').innerHTML = Object.keys(ENVS).map((k) => { const l = fits.filter((s) => homeOf(s) === k); return l.length ? `<section><h3>${road(k)}</h3><div>${l.map((s) => { const h = log[s.id]; return `<button data-run="${s.id}"${h?.missed ? ' data-missed' : ''}>${lr(s.name)}<small>${h ? `避开 ${+h.safe}/${+h.attempts}` : '未练习'}</small></button>`; }).join('')}</div></section>` : ''; }).join('') || (filter === 'new' ? '所有情况都练过了。' : '目前没有需要重练的碰撞。');
}
export function list() { practice('all'); game.mode = 'list'; show('list'); }
export const begin = async (id) => { if (game.fetching) { game.mode = 'load'; $('l-msg').textContent = `正在下载${LANDS[opt.country]}的道路…`; show('load'); await game.fetching; } startTrip(id); };
