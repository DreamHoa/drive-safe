from ed import W,B
w=W(B+'wt/site/js/cabin.js')
w.rep("export function mergeG(list) { const P = [], N = [], U = [];","export function mergeG(list) { const P = [], N = [], U = [], C = [], paint = !!list[0]?.attributes.color; // colours are kept if the first piece has them, then all must\n ")
w.rep("U.push(g.attributes.uv.array); }","U.push(g.attributes.uv.array); if (paint) C.push(g.attributes.color.array); }")
w.rep("const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(cat(P), 3)); g.setAttribute('normal',","const g = new THREE.BufferGeometry(); if (paint) g.setAttribute('color', new THREE.BufferAttribute(cat(C), list[0].attributes.color.itemSize)); g.setAttribute('position', new THREE.BufferAttribute(cat(P), 3)); g.setAttribute('normal',")
w.save()
