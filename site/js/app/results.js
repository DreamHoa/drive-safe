// What is said after a danger, after a crash and at the end of a trip.
import { explain } from './explain/crash.js';
import { kept, spare } from './explain/limit.js';
import { since, changed, most } from './explain/trace.js';
import { show } from './panels.js';
import { keep } from './replay/film.js';
import { hush } from './speaker.js';
import { game, $, store, save, kmh, clamp } from './state.js';
import { tally, place } from './trip.js';
import { lr, limitIn } from './words.js';

// ======== panels ========
export function toast(r) { // shown while driving on, nothing stops
  if (r.id) { const h = ((store.practice ??= {})[r.id] ??= { attempts: 0, safe: 0 }); h.attempts++; h.missed = r.how === 'crash'; if (!h.missed) h.safe++; save(); }
  game.trip.done.push(r); place(); if (r.how === 'crash') return; keep(r); let a, b, bad = false;
  if (r.rear) { const l = since(game.S.t - 8), c = changed(), moved = c && game.lastEv && c.t > game.lastEv.onset; r.moved = !!moved; bad = most(l.filter((q) => game.lastEv && q.t >= game.lastEv.onset), (q) => q.p) > 0.45; a = bad ? '后面有快车时不要急刹' : moved ? '你让开了' : '稳住了'; b = r.minGap !== null && r.minGap < 60 ? `后车最近 ${r.minGap.toFixed(0)} 米` : ''; } else { a = r.early ? '你提前减速了' : r.react === null ? '没有操作' : `反应 ${r.react.toFixed(2)} 秒`; b = r.minGap !== null && r.minGap < 200 ? `最近 ${r.minGap.toFixed(1)} 米` : '避开了'; }
  $('t-n').textContent = lr(r.name); $('t-r').textContent = a; $('t-g').textContent = b; $('toast').dataset.bad = bad ? 1 : 0; $('toast').hidden = false; $('t-re').hidden = !kept.get(r)?.clip; game.toastT = 5;
}
export function crashed() {
  tally(); game.trip.crashes++; game.trip.clean = 0; const r = game.S.done.at(-1); if (game.trip.done.at(-1) !== r) game.trip.done.push(r); game.mode = 'debrief'; hush();
  const x = explain(r), react = r.id && !r.rear && !game.S.hit.rear && !game.S.hit.lane && !r.early && x.rows.length; r.title = x.title; r.mild = x.mild; keep(r); $('d-re-play').hidden = !kept.get(r)?.clip; $('retry').hidden = !(r.id && game.snap?.ev?.id === r.id && game.snap.ev.onset === game.lastEv?.onset); x.tip = lr(x.tip);
  $('debrief').dataset.state = x.mild ? 'warn' : 'bad'; $('debrief').dataset.plain = x.rows.length ? 0 : 1; $('d-h').textContent = x.title; $('d-sub').textContent = x.sub; $('d-name').textContent = lr(x.name); $('d-name').hidden = !x.name;
  $('d-re').hidden = !react; $('d-react').textContent = r.react !== null ? r.react.toFixed(2) : '没有操作'; $('d-unit').textContent = r.react !== null ? '秒反应' : '';
  $('d-list').innerHTML = x.rows.map(([t, a, b, c]) => `<li class="${c || ''}"><time>${t.toFixed(1)} 秒</time><b>${a}</b><span>${b.replace(/ km/g, '&nbsp;km')}</span></li>`).join(''); $('d-list').hidden = !x.rows.length;
  $('d-why').textContent = x.why.join(''); $('d-why').hidden = !x.why.length; $('d-tip').textContent = x.tip; show('debrief');
}
const median = (a) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const noticed = (r) => (r.react === null || r.react === undefined ? null : r.lift > 0.1 ? Math.min(r.lift, r.react) : r.react); // the first sign of having seen it: off the throttle, or else brake or wheel
export function finish() { // reaction times count dangers ahead only: with a fast car behind there is nothing to stamp on
  tally(); const ev = game.trip.done.filter((r) => r.id), med = median(ev.filter((r) => r.react !== null && !r.rear).map((r) => r.react)), safe = ev.filter((r) => r.how !== 'crash').length, old = (store.trips || []).at(-1); game.trip.prev = old;
  if (game.trip.dist > 300) { (store.trips ??= []).push({ t: Date.now(), km: game.trip.dist / 1000, med, crash: game.trip.crashes, safe, n: ev.length }); store.trips = store.trips.slice(-30); save(); }
  $('s-safe').textContent = `${safe}/${ev.length}`; $('s-crash').textContent = game.trip.crashes; $('s-top').textContent = (game.trip.best / 1000).toFixed(1); rows(); game.mode = 'summary'; show('summary');
}
export function rows() { // painted again as the latest braking points come in
  const ahead = game.trip.done.filter((r) => r.id && !r.rear), med = median(ahead.filter((r) => r.react !== null).map((r) => r.react)), saw = median(ahead.map(noticed).filter((t) => t !== null)), left = median(ahead.map(spare).filter((t) => t !== null)), n = (v) => (v === null ? '无' : v.toFixed(2)), prev = game.trip.prev;
  $('s-saw').textContent = n(saw); $('s-med').textContent = n(med); $('s-left').textContent = left === null ? '无' : left.toFixed(1); $('s-left').dataset.bad = left !== null && left < 0 ? 1 : 0;
  $('s-line').textContent = `一共开了 ${(game.trip.dist / 1000).toFixed(1)} 公里，平均 ${game.trip.time > 1 ? kmh(game.trip.dist / game.trip.time) : 0} km/h，最快 ${kmh(game.trip.top)} km/h。` + (med === null ? '这次还没有可以统计的反应时间。' : `按你的反应时间，时速 ${limitIn('hwy')} 公里时，车会先开出 ${((med * limitIn('hwy')) / 3.6).toFixed(0)} 米才开始减速。${prev?.med ? (Math.abs(prev.med - med) < 0.02 ? '和上次基本持平。' : `比上次${med < prev.med ? '快' : '慢'} ${Math.abs(prev.med - med).toFixed(2)} 秒。`) : ''}`);
  const x = (t) => (clamp(t, 0, 3) / 3) * 100, did = (r) => (!r.id ? '' : r.rear ? (r.how === 'crash' ? '' : r.moved ? '让开了' : '稳住了') : r.early ? '提前减速' : r.react === null ? '没有操作' : r.react.toFixed(2) + ' 秒');
  const room = (r) => { const k = kept.get(r), s = spare(r), g = r.how !== 'crash' && r.minGap !== null && r.minGap !== undefined && r.minGap < 100 ? `最近 ${r.minGap.toFixed(0)} 米` : ''; return s === null ? (k?.gen ? '正在计算' : g) : s < -0.04 ? `晚 ${(-s).toFixed(1)} 秒` : `早 ${s.toFixed(1)} 秒`; };
  const bar = (r) => { if (!r.id || r.rear) return ''; const l = kept.get(r)?.last, s = noticed(r); return (r.react !== null ? `<i style="width:${x(r.react)}%"></i>` : '') + (s !== null && s < r.react - 0.04 ? `<b style="left:${x(s)}%"></b>` : '') + (l !== undefined && l !== null && l < 2.95 ? `<u style="left:${x(l)}%"></u>` : ''); };
  $('s-key').hidden = !ahead.length; $('s-rows').innerHTML = game.trip.done.map((r, i) => { const own = r.title && r.title.startsWith('被') && !r.rear, name = r.id && !own ? lr(r.name) : r.title || r.name; return `<li class="${r.how === 'crash' ? 'bad' : 'good'}"><span class="n">${name}<small>${kmh(r.v0)} km/h</small></span><span class="t">${bar(r)}</span><b>${did(r)}<small>${room(r)}</small></b><em>${r.how === 'crash' ? '碰撞' : '避开'}</em>${kept.get(r)?.clip ? `<button data-play="${i}">回放</button>` : '<span></span>'}</li>`; }).join('');
}
