// Why it happened, in plain words, and what happened when.
import { byId, ENVS, leader, laneOf } from '../../drive/index.js';
import { nextBend } from '../../sim/road.js';
import { film } from '../replay/film.js';
import { game, kmh, coarse } from '../state.js';
import { thing, limitIn, LOOKKEY, sideName } from '../words.js';
import { tooFast, about } from './bends.js';
import { limitNow } from './limit.js';
import { trace, changed, at, since, secs, most } from './trace.js';

// Why it happened, in plain words. Returns { title, sub, name, rows, why, tip, mild }; mild: nothing the player did wrong.
export function explain(r) {
  const h = game.S.hit, a = game.S.actors.find((q) => q.id === h.id), d = r.id ? byId[r.id] : null, E = d ? game.lastEv : null, mine = !!E && (E.haz.includes(h.id) || (h.kind === 'edge')), t0 = E ? E.onset : null, tt = E ? h.t - t0 : 0, n = trace.at(-1) ?? null;
  const what = h.kind === 'edge' ? ENVS[game.S.env].edge : thing(a ?? h.kind), car = what ?? '前车', other = what ?? '旁边的车', against = a && Math.cos(a.h) < -0.5 && !['parked', 'static', 'prop'].includes(a.role), limit = limitIn(game.S.env);
  const out = { title: '', sub: `当时车速 ${kmh(h.v)} km/h${h.kind === 'edge' ? '' : `，相对速度 ${kmh(h.speed)} km/h`}`, name: d ? d.name : '', rows: [], why: [], tip: '', mild: false, react: null }, say = (t) => out.why.push(t);
  if (d) out.rows = timeline(r, tt, mine && !E.rear && !h.rear);

  if (h.kind === 'edge') { // ---- barrier or kerb
    out.title = `撞上${what}`; const slid = most(since(h.t - 1.5), (q) => q.skid) > 0.3, B = tooFast();
    if (B) { out.title = `弯道冲出去，撞上${what}`; say(B); out.tip = '看到弯道先松油门，在直线上就把车刹慢，再打方向。弯里不要急刹，也不要猛打方向。'; if (d) { out.name = ''; out.rows = []; } return out; }
    say(d ? '躲避时方向打得太大，车冲出了车道。' : slid ? '方向打得太猛，轮胎打滑，车不听使唤了。' : '方向打多了，车一直往路边偏。'); if (d && slid) say('轮胎已经打滑。');
    out.tip = d ? '先直线刹车把速度降下来，再小幅打方向。速度越快，方向越要轻。' : '车速越高，方向越要轻：轻点一下就够，松手后车会自己回正。'; return out;
  }
  // The sim calls it 'rear' as soon as most of the other car is behind; squeezed in with no room at all, it was really the lane change.
  const c0 = changed(), cut = h.rear && c0 && h.t - c0.t < 4.5 && at(c0.t)?.back?.id === h.id ? at(c0.t).back : null, me0 = trace.findLast((q) => q.t < h.t - 0.2 && Math.abs(q.x - (n?.x ?? 0)) > 0.7), beside = n?.near.find((q) => q.id === h.id);
  const sweep = h.rear && !(E?.rear && mine) && !a?.lat && ((cut && cut.gap < 5 && cut.rel < 5) || (me0 && beside && h.t - me0.t < 2 && Math.abs(beside.dx) > 0.7 && Math.sign(beside.dx) === Math.sign(n.x - me0.x) && beside.u - n.v < 5));
  if (h.rear && !sweep && !(E?.rear && mine)) { // ---- run into from behind by an ordinary driver
    out.title = '被后车追尾'; const from = h.t - 3.5, hard = -Math.min(0, ...since(from).map((q) => q.a)), start = since(from).find((q) => q.a < -2.5), b = (start && at(start.t - 0.1)?.back) || since(from).find((q) => q.back?.id === h.id)?.back;
    const far = b && b.id === h.id ? `（刹车前只隔 ${b.gap.toFixed(0)} 米，${secs(b.head)}车程）` : '';
    if (cut && cut.gap < 25) { say(`你并到它前面时，它离你只有 ${Math.max(1, cut.gap).toFixed(0)} 米${cut.rel > 1.5 ? `，还比你快 ${kmh(cut.rel)} km/h` : ''}，来不及刹。`); out.tip = `变道前先看后视镜，再${LOOKKEY()}转头看一眼。后面的车正在变大，就等它过去再并。`; } else if (hard > 5.2) {
      say(`你刹得太急，后车跟得太近，来不及反应${far}。`); if (d) say('前面确实要刹，但越早松油门、越早轻刹，后车就越跟得上。');
      out.tip = '平时常看一眼后视镜。后面贴着车时，就离前车更远一些，这样有情况可以早刹、轻刹，不必一脚踩死。';
    } else if (h.v < 9 && !leader(game.S)) { say(`你的车速只有 ${kmh(h.v)} km/h，前面又没有车，后车没想到你会这么慢。`); out.tip = '前面没有危险，就不要在车道上停下或开得很慢。要减速时先看后视镜。'; } else if (hard > 2.5) { say(`你在减速，后车跟得太近，没有刹住${far}。主要是它的责任。`); out.mild = true; out.tip = '后面贴着车时，刹车再早一点、再轻一点，或者找机会让它先走。'; } else { say('你没有急刹，是后车自己没刹住，这次不怪你。'); out.mild = true; out.tip = '后视镜里有车一直贴着，就找机会变道让它先走。'; }
    return out;
  }
  if (h.rear && !sweep) { // ---- a fast one from behind: the danger itself
    out.title = d.id === 'rush' ? '被后方快车追尾' : `被${car === '前车' ? '后车' : car}追尾`; const seen = since(t0), braked = most(seen, (q) => q.p) > 0.3, late = tt - 2, c = changed(), moved = c && c.t > t0, room = seen.filter((q) => q.t < h.t - 1.6 && q.free.length), slowed = seen.length > 5 && seen[0].v - h.v > 4;
    if (moved && h.t - c.t < 2.5) say('你变道的时候，它也正往这边绕，两车撞到了一起。要让就早一点让，来不及了就保持直线。'); else if (braked || slowed) say('后面有快车冲上来时你减了速，它就更来不及了。');
    if (!moved && room.length > 5) { const x = room.at(-1).free, w = x.includes(1) ? 1 : -1; say(`从出现到撞上有 ${secs(tt)}，${sideName(w)}边车道空着，可以让开。`); } else if (!moved && !braked && !slowed) { say('当时两边都没有空位，这次不怪你。'); out.mild = true; }
    if (!seen.some((q) => q.look) && !moved) say('它一路都在后视镜里，灯越来越大。'); out.tip = d.tip; return out;
  }
  if (h.lane || sweep) { // ---- changing lane into somebody
    out.title = `变道撞上旁边的${what ?? '车'}`; const go = cut ? at(c0.t - 1) : trace.findLast((q) => q.t < h.t - 0.2 && Math.abs(q.x - (n?.x ?? 0)) > 0.9) ?? at(h.t - 1.5), w = Math.sign(cut ? c0.to - c0.from : beside?.dx ?? (a ? a.x - game.S.ego.x : game.S.ego.psi)) || 1, side = sideName(w), q = go?.near.find((k) => k.id === h.id), looked = trace.some((k) => k.look === w && k.t > (go?.t ?? h.t) - 3.5 && k.t <= h.t);
    if (q) say(q.ds > 1.5 ? `它就在你${side}边，稍微靠前。` : q.gap < 8 || q.ds > -9 ? `它在你${side}后方的盲区里，后视镜照不到，要转头才看得见。` : `它从${side}后方开上来，比你快 ${kmh(Math.max(0, q.u - go.v))} km/h，后视镜里看得到。`); say(looked ? `你转头看过${side}边，但它还没让开你就并了过去。` : `变道前你没有转头看${side}边。`);
    out.tip = `变道三步：先看后视镜，再${LOOKKEY()}转头看一眼旁边，确认没车，再轻轻打方向。`; if (d) { out.name = ''; out.rows = []; } return out;
  }
  out.title = against ? `和对向来的${what ?? '车'}相撞` : h.side ? `和${other}相撞` : h.kind === 'pothole' ? '轮胎撞进大坑' : `撞上${car}`; if (h.kind === 'pothole') out.sub = `当时车速 ${kmh(h.v)} km/h`;
  if (d && mine) { frontEvent(r, d, out, say, n); out.tip = d.tip; if (h.side && a?.lat) out.title = `和${other}相撞`; return out; }
  // ---- ordinary driving
  if (against) { const w = Math.sign(a.x - laneOf(game.S, 0)) || -1; const B = tooFast(); if (B) { say(`${B}你到了对向车道上。`); out.tip = '弯前先减速，过弯时靠自己车道的右侧开。'; return out; } say(`你开到了${sideName(w)}边的对向车道上。`); out.tip = '超车前要确认对向很远都没有车，没把握就跟在后面等。'; return out; }
  if (h.side) { say(`旁边的${what ?? '车'}靠了过来，你和它离得太近。`); out.mild = !n || Math.abs(n.x - n.lane) < 0.6; out.tip = '不要和旁边的车长时间并排走，要么超过去，要么退到它后面。'; return out; }
  if (h.kind === 'pothole') { say('坑很深，这个车速压上去会毁掉轮胎和悬挂。'); out.tip = '前车突然绕一下，或者路面颜色不一样，先减速，看清旁边没车再绕。'; return out; }
  const b = at(h.t - 4), f = b?.near.find((q) => q.id === h.id), hold = since(h.t - 6).find((q) => q.p > 0.05), c = changed(), gap = f ? f.gap : null;
  if (c && h.t - c.t < 3) say(`你刚变过来，离${car}已经太近。`); else if (f && gap / Math.max(b.v, 1) < 1.3) say(`撞上前 4 秒，你离${car}只有 ${Math.max(0, gap).toFixed(0)} 米，${secs(Math.max(0, gap) / Math.max(b.v, 1))}车程，它一减速就来不及了。`); else if (f && b.v - f.u > 4) say(`${car}比你慢 ${kmh(b.v - f.u)} km/h，你接近得太快。`); else say(`你离${car}越来越近，没有及时减速。`);
  say(!hold ? '一直没有刹车。' : h.t - hold.t < 2 ? `相撞前 ${secs(h.t - hold.t)}你才开始刹车。` : most(since(hold.t), (q) => q.p) < 0.8 ? '虽然早早踩了刹车，但一直踩得太轻。' : ''); out.tip = '和前车隔开 3 秒的车程，雨天再加长。看到前面的车变大，先松油门。'; return out;
}
function frontEvent(r, d, out, say, n) { // a danger ahead: was there a way out, and what was missing?
  const limit = limitIn(game.S.env), head = r.gap0 !== null ? r.gap0 / Math.max(r.v0, 1) : 9, m = out.rows.last, turnable = ['wrong_way', 'overtaker', 'truck_drift', 'cut_in', 'pothole_hwy', 'pothole_rural', 'curve_line', 'narrow', 'ramp_merge', 'closure', 'missed_exit', 'blowout'].includes(r.id), top = most(since(game.S.hit.t - 3), (q) => q.p);
  if (game.S.env === 'rural' && n && n.x < -1.3) say(`你越过了中线，开到了${sideName(-1)}边。`);
  if (r.early) say('危险出现前你已经在刹车，这点做得对。');
  if (m === undefined) { if (r.rear) { const l = since(game.lastEv.onset); say('它从后面上来，先在后视镜里出现。'); if (l.length && Math.abs(l.at(-1).x - l[0].x) > 0.6) say('它经过时，你往它那边偏了。'); } return; }
  const f0 = film.findLast((q) => q.t <= game.lastEv.onset + 0.05), B = f0 && nextBend(game.S.env, game.S.country, f0.ego.s), fit = B && B.to < (r.gap0 ?? 0) ? Math.sqrt(2.2 * B.r) * (game.S.mu < 0.7 ? 0.9 : 1) : 99; // a bend between the car and what lay in the way
  if (m === null) {
    if (r.v0 > fit * 1.12) say(`这里是弯道，适合 ${about(fit)} km/h 左右，看见它时你开着 ${kmh(r.v0)} km/h，马上踩死也停不住。`); else if (kmh(r.v0) > limit * 1.06) say(`当时车速 ${kmh(r.v0)} km/h，比限速快 ${kmh(r.v0) - limit} km/h。这个速度下，看见后马上踩死也停不住。`); else if (d.follow && head < 1.6) say(`当时离前车只有 ${secs(head)}车程，看见后马上踩死也来不及，只能靠平时留出车距。`); else if (turnable) say('只刹车不够，还要让开。'); else { say('看见后马上踩死也来不及，这次不怪你。能做的是看到苗头就先松油门。'); out.mild = true; } return;
  }
  if (r.brake === null && !r.early) say('一直没有刹车。'); else if (r.brake !== null && r.brake > m + 0.05) say(`刹车比最晚时机晚了 ${secs(r.brake - m)}。`); else if (top < 0.85) say(coarse ? '刹车不算晚，但踩得不够重。紧急时连点两下，或手指滑远一些。' : '刹车不算晚，但踩得不够重。紧急时按空格，或快速连按两下 ↓。'); else say('刹车不算晚，但中途松开过，或者方向帮了倒忙。');
}
function timeline(r, tt, front) { // what happened when, counted from the moment the danger could be seen
  const rows = [[0, '危险出现', [r.gap0 !== null ? `${r.rear ? '后方' : '前方'} ${Math.max(0, r.gap0).toFixed(0)} 米` : '', `你 ${kmh(r.v0)} km/h`, r.rear ? (r.rel0 > 1.5 ? `它快 ${kmh(r.rel0)} km/h` : '') : r.rel0 > r.v0 + 3 ? `迎面接近 ${kmh(r.rel0)} km/h` : r.rel0 > 1.5 && r.rel0 < r.v0 - 2 ? `你快 ${kmh(r.rel0)} km/h` : ''].filter(Boolean).join('，'), 'see']];
  if (r.lift > 0.05) rows.push([r.lift, '松开油门', '']); if (r.early) rows.push([0, '你已经在刹车', '']); else if (r.brake !== null) rows.push([r.brake, '踩下刹车', r.brakeM ? `又开出 ${r.brakeM.toFixed(0)} 米` : '']); if (r.steer !== null) rows.push([r.steer, '开始打方向', '']);
  let m; if (front && game.snap) { m = limitNow(r); if (m !== null && m <= tt) rows.push([m, '全力刹车的最晚时机', '再晚就停不住', 'last']); }
  rows.sort((a, b) => a[0] - b[0]); rows.push([tt, '相撞', `${kmh(game.S.hit.v)} km/h`, 'hit']); rows.last = m; return rows;
}
