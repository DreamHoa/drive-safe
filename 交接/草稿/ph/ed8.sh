cd /home/user/drive-safe; P=/tmp/claude-0/s/030704002320/scratchpad/ph; cat > $P/ed8.py <<'E'
f='/home/user/drive-safe/site/js/ph.js'; s=open(f).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
rep("...(org ? { org: 2 } : {}) }, out","...(org ? { org: 2 } : {}), ...(list.some((g) => g.attributes.pin) ? { pin: 3 } : {}) }, out")
rep("if (a) f.set(a.array, o); else f.fill(1, o,","if (a) f.set(a.array, o); else if (k !== 'pin') f.fill(1, o,")
rep("function trim(g, x)","// On a bend the ground is bent point by point; what carries a pin (x, z, half its length along the road) turns as one stiff piece.\nfunction pin(g, x, z, r) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = x; a[i * 3 + 1] = z; a[i * 3 + 2] = r; } g.setAttribute('pin', new THREE.BufferAttribute(a, 3)); return g; }\nconst SOFT = /^(wall|wallp|bamboo|barrier|block|iron|guard|foot|gantry)$/, LONG = /^[cr]\\d/; // follow the bend; as long as a house front\nfunction half(n, ry, s = 1) { if (!LONG.test(n)) return 0.3; const G = GEO[n]; if (!G.boundingBox) G.computeBoundingBox(); const b = G.boundingBox; return (Math.abs(Math.sin(ry)) * (b.max.x - b.min.x) + Math.abs(Math.cos(ry)) * (b.max.z - b.min.z)) * 0.5 * s; }\nfunction trim(g, x)")
rep("g.setAttribute('color', new THREE.BufferAttribute(a, 3)); bag.push(g); } }","g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!SOFT.test(n)) pin(g, q[0], q[2], half(n, q[3], q[4])); bag.push(g); } }")
rep("g.setAttribute('org', new THREE.BufferAttribute(q, 2)); green","g.setAttribute('org', new THREE.BufferAttribute(q, 2)); pin(g, x, z, 0.5); green")
rep(".rotateY(ry).translate(x, y, z); L.push(b); }",".rotateY(ry).translate(x, y, z); L.push(pin(b, ...(this.pinAt || [x, z, 0.2]))); }")
rep("L.push(g.scale(wd, h, 1).rotateY(ry).translate(x, y, z)); return this;","L.push(pin(g.scale(wd, h, 1).rotateY(ry).translate(x, y, z), ...(this.pinAt || [x, z, 0.2]))); return this;")
rep("if (o.signs === false) return t;\n","if (o.signs === false) return t; t.pinAt = [x, z, half(n, ry, o.s)]; // its signs turn with it\n")
rep("(wd / asp) * 1.12), { t: 0.05 }); } } return t;","(wd / asp) * 1.12), { t: 0.05 }); } } t.pinAt = null; return t;")
rep("k.hill = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false });","k.hill = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }); k.hill.defines = { NOBEND: '' };")
rep("t.inst = [new THREE.InstancedMesh(t.near, k.leaf, t.cap)];","t.inst = [new THREE.InstancedMesh(t.near, k.leaf, t.cap)]; t.pin = new THREE.InstancedBufferAttribute(new Float32Array(t.cap * 3), 3); t.near.setAttribute('pin', t.pin);")
rep("o.position.set(x, y, zz); o.rotation.set(0, ry, 0);","t.pin.setXYZ(i, x, zz, 0.5); o.position.set(x, y, zz); o.rotation.set(0, ry, 0);")
rep("for (const q of t.inst) { q.count = i;","t.pin.needsUpdate = true; for (const q of t.inst) { q.count = i;")
open(f,'w').write(s)
E
cp site/js/ph.js $P/pre8.js; python3 $P/ed8.py && node --check --input-type=module < site/js/ph.js; 