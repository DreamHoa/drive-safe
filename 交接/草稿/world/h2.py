from ed import W
w=W()
w.rep("new THREE.MeshStandardMaterial({ map: T.limitSign(70), roughness: 0.5 })","new THREE.MeshStandardMaterial({ map: T.limitSign(70), roughness: 0.5, emissiveMap: T.limitSign(70), emissive: 0xffffff, emissiveIntensity: 0.05 })")
w.rep("    m.lamp.emissiveIntensity = p.night * 9 +","    for (const q of this.root?.userData.text ?? []) if (q.material?.emissiveMap && q.material.emissiveMap === q.material.map) q.material.emissiveIntensity = 0.05 + p.night * 0.3; // signs throw the headlamps back\n    m.lamp.emissiveIntensity = p.night * 9 +")
w.save()
