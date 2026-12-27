from ed import W
w=W()
w.rep("  ruralSigns(root) { const g = new THREE.Group()","  ruralSigns(root) { const t70 = T.limitSign(70), g = new THREE.Group()")
w.rep("map: T.limitSign(70), roughness: 0.5, emissiveMap: T.limitSign(70),","map: t70, roughness: 0.5, emissiveMap: t70,")
w.save()
