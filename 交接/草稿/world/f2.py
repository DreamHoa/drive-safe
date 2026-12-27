from ed import W
w=W()
w.rep("import { M, build, egoHood, loadModels, FILES, BASE, rb, mesh as part } from './models.js';","import * as CARS from './models.js';")
w.rep("import { Surround } from './reflect.js';","import { Surround } from './reflect.js';\nconst { M, build, egoHood, loadModels, FILES, BASE, rb, mesh: part } = CARS;")
w.rep("  // side: 'R' or 'L', which side of the road people drive on. The simulation always thinks in right-hand traffic.\n",
"""  // Another country's roads: a module of its own (ph.js) with its own pictures, fetched when first asked for. progress(0..1).
  // Call and await this before setScene(…, country); it returns at once when everything is there already.
  loadCountry(c, progress = () => {}) {
    if (!ABROAD[c]) { progress(1); return Promise.resolve(); } const o = (this.abroad[c] ??= {}); o.tell = progress;
    return (o.ready ??= (async () => { let n = 0; o.mod = await ABROAD[c](); await o.mod.load(() => o.tell(Math.min(1, ++n / o.mod.FILES))); o.ok = true; o.tell(1); })().catch((e) => { delete o.ready; throw e; }));
  }
  // Only the roads of one country are kept: the others give their memory back.
  setCountry(c) {
    if (c === this.country) return; this.around.queue.length = 0; const mine = this.country;
    for (const k in this.envs) { const g = this.envs[k], keep = new Set([...Object.values(this.m), ...this.fac, ...this.shop, this.hillM]); this.scene.remove(g); g.traverse((q) => { q.geometry?.dispose(); if (q.isInstancedMesh) q.dispose(); if (q.userData.text && !keep.has(q.material)) { q.material.map?.dispose(); q.material.dispose(); } }); delete this.envs[k]; for (const t in this.trees) { this.trees[t].cross.dispose(); delete this.trees[t].lists[k]; } }
    for (const [, g] of this.models) this.scene.remove(g); this.models.clear(); if (mine === 'cn') for (const k in this.tx) this.tx[k].dispose(); // pictures go back to the graphics card by themselves when needed again
    const old = this.abroad[mine]; if (old?.ok) { old.mod.free(this); delete this.abroad[mine]; } this.root = null; this.country = c; this.mod = this.abroad[c]?.mod; CARS.setPlates?.(c);
  }
  look1(look) { return params({ ...LOOK[look], ...this.mod?.LOOK?.[look] }); } // a country may bring its own sky and light
  // side: 'R' or 'L', which side of the road people drive on. The simulation always thinks in right-hand traffic.
""")
w.rep("setScene(env, look, side = 'R') {\n    if (this.root) this.root.visible = false; this.env = env; if (!this.envs[env]) { this.envs[env] = this.buildEnv(env); this.scene.add(this.envs[env]); } this.root = this.envs[env]; this.root.visible = true; this.grove = env;",
"""setScene(env, look, side = 'R', country = 'cn') {
    if (ABROAD[country] && !this.abroad[country]?.ok) { console.warn(country + ' is not loaded: await loadCountry() first'); country = 'cn'; }
    this.setCountry(country); const key = (this.grove = country === 'cn' ? env : env + '@' + country); if (this.root) this.root.visible = false; this.env = env; if (!this.envs[key]) { const g = (this.envs[key] = this.mod ? this.mod.build(env, this) : this.buildEnv(env)); if (this.mod) g.userData.twin ??= 2; this.scene.add(g); } this.root = this.envs[key]; this.root.visible = true;""")
w.rep("this.P = params(LOOK[look]); this.from","this.P = this.look1(look); this.from")
w.rep("this.from = params(LOOK[this.look]);","this.from = this.look1(this.look);")
w.rep("this.to = params(LOOK[look]);","this.to = this.look1(look);")
w.rep("if (this.envMaps[look]) return this.envMaps[look]; const p = params(LOOK[look]),","const key = this.country + look; if (this.envMaps[key]) return this.envMaps[key]; const p = this.look1(look),")
w.rep("this.envMaps[look] = this.around","this.envMaps[key] = this.around")
w.rep("return this.envMaps[look];\n","return this.envMaps[key];\n")
w.rep("this.models = new Map(); this.envs = {};","this.country = 'cn'; this.abroad = {}; this.models = new Map(); this.envs = {};")
w.rep("export class World {","const ABROAD = { ph: () => import('./ph.js') }; // countries beside China\n\nexport class World {")
w.rep("if (!i) { this.growNear(this.grove, f.P * (f.twin || 1), z);","if (!i) { this.growNear(this.grove, f.P * (f.twin || 1), z); f.sync?.(this, this.S, z);")
w.rep("this.growNear(this.grove, f.P * (f.twin || 1), -this.here); this.lightAt(-this.here);","this.growNear(this.grove, f.P * (f.twin || 1), -this.here); f.sync?.(this, this.S, -this.here); this.lightAt(-this.here);")
w.rep("f.tiles.forEach((t, i) => (t.position.z = -(first + i - f.back) * f.P));","if (f.place) f.place(e.s); else f.tiles.forEach((t, i) => (t.position.z = -(first + i - f.back) * f.P));")
w.rep("this.here = e.s; this.growNear(this.grove, f.P * (f.twin || 1), z);","this.here = e.s; this.S = S; this.growNear(this.grove, f.P * (f.twin || 1), z); f.sync?.(this, S, z);")
w.rep("    const eye = kind === 0, shot = kind === 3;","    u.draw?.(this, cam, kind); const eye = kind === 0, shot = kind === 3;")
w.rep("this.root.userData.hall || [12, 20, 20]","this.root.userData.hall || { hwy: [14, 30, 8], rural: [9, 13, 8], city: [8.5, 18.4, 11] }[this.env]")
w.save()
