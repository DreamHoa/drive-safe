p='site/js/models.js'; s=open(p).read()
a=s.index("  u.lights = (o) => {\n"); b=s.index("    const sp = o.wet && o.v > 9",a)
s=s[:a]+"""  // o: night, wet, blink, time, brake, ind, hazard, v; flash: high beam blinking at the player; front, back: which end the
  // player can see (left out: both); drl: daytime running lamps; dim: how much of a lamp gets through the fog
  u.lights = (o) => {
    if (!u.aim) { u.aim = 1; for (const s of HS) s.material.defines = { FACING: '-1.0' }; for (const s of TS) s.material.defines = { FACING: '1.0' }; } // sprite shader in world.js
    const on = o.night || 0, dim = o.dim ?? 1, front = o.front !== false, back = o.back !== false, fl = !!o.flash && (o.time * 3) % 1 < 0.55; if (tail) tail.material = M.tail[o.brake ? 2 : on ? 1 : 0]; if (head) head.material = M.head[on || fl ? 1 : 0];
    for (const s of TS) { s.visible = back && (!!o.brake || on > 0); s.scale.setScalar((big ? 1.1 : 1) * (o.brake ? 0.9 + on * 1.1 : 0.7)); s.material.opacity = (o.brake ? 0.45 + on * 0.5 : 0.5 * on) * dim; }
    for (const s of HS) { s.visible = front && (on > 0 || fl || !!o.drl); s.scale.setScalar(fl ? 2.6 + on * 2.2 : on > 0 ? 1.1 + on * 1.1 : 0.55); s.material.opacity = (fl ? 1 : on > 0 ? 0.4 + 0.6 * on : 0.6) * dim; const k = fl ? 5 + on * 5 : 1 + on * 2.2; s.material.color.setRGB(k, k * (fl ? 0.95 : 0.86), k * (fl ? 0.86 : 0.7)); }
    const nose = front && !back; [-1, 1].forEach((s, i) => { const v = !!((o.hazard || o.ind * s > 0) && o.blink); IS[i].visible = v; IL[i].visible = v; if (v) for (const q of [IS[i], IL[i]]) q.position.set(s * ((nose ? h : t)[0] + 0.11), (nose ? h : t)[1], nose ? Math.min(h[2], -m.l / 2 + 0.25) - 0.1 : q === IL[i] ? t[2] + 0.02 : Math.max(t[2] + 0.12, tz - 0.2)); // indicators move to the end in view });
"""+s[b:]
open(p,'w').write(s)
