import sys
def patch(p, rs):
    t=open(p).read()
    for a,b in rs:
        assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
    open(p,'w').write(t)
patch('site/js/traffic.js',[
("a.u > 3 && !a.wob &&","a.u > 3 && !a.wob && !a.off &&"),
("|| (me && me.blind === b.id)) continue;","|| (me && me.blind !== undefined && (me.blind === b.id || me.blind === b.pal))) continue;"),
])
patch('site/js/sim.js',[
("import { EVENTS, byId, cancel } from './events.js';","import { EVENTS, byId, cancel } from './events.js';\nimport { always } from './events-more.js';"),
("  if (!S.hit) director(S, dt);\n","  if (!S.hit) { director(S, dt); stage(S, dt); } if (!S.hit) always(S, dt);\n"),
("""function director(S, dt) {
""","""const pool = (S) => EVENTS.filter((d) => d.env.includes(S.env) && (!d.looks || d.looks.includes(S.look)) && (!S.only || d.id === S.only));
const seenBy = (S) => (d) => (S.used[d.id] || 0) + (S.tries[d.id] || 0) * 0.4;
// Between dangers the traffic quietly moves towards the scenes that have come up least: a lorry turns up
// further on, a car merges in front. All of it is ordinary driving and none of it is a danger by itself.
function stage(S, dt) {
  S.stT = (S.stT || 0) + dt; if (S.stT < 0.4 || S.ev || S.next > S.t + 30) return; S.stT = 0; const n = seenBy(S);
  const L = pool(S).filter((d) => d.stage).sort((a, b) => n(a) - n(b)); for (const d of L.slice(0, 2)) if (n(d) <= n(L[0]) + 1) d.stage(S);
}
function director(S, dt) {
"""),
("""  const pool = EVENTS.filter((d) => d.env.includes(S.env) && (!d.looks || d.looks.includes(S.look)) && (!S.only || d.id === S.only)); if (!pool.length) return;
""","""  const all = pool(S); if (!all.length) return;
"""),
("seen = (d) => (S.used[d.id] || 0) + (S.tries[d.id] || 0) * 0.4, f = leader(S), open = !f || f.gap > 90, least = Math.min(...pool.map(seen))","seen = seenBy(S), f = leader(S), open = !f || f.gap > 90, least = Math.min(...all.map(seen))"),
("const list = pool.filter(","const list = all.filter("),
("a.release = S.t + 1.5; else","a.release = S.t + 0.8; else"),
("a.leave ??= S.t + 9;","a.leave ??= S.t + 7;"),
])
