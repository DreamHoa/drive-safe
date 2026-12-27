from ed import W
w=W()
w.rep("this.setColorAt","this.setColorAt",0) if False else None
w.rep("im.setColorAt(i, this.tint(c, x, z)); }); im.frustumCulled = false; group.add(im);","im.setColorAt(i, this.tint(c, x, z)); }); im.frustumCulled = false; im.userData.far = 1; group.add(im);")
w.rep("this.calmDown(); this.fresh = true; this.look = look;","this.far = []; this.root.traverse((q) => q.userData.far && this.far.push(q)); this.calmDown(); this.fresh = true; this.look = look;")
w.rep("this.sun.intensity = p.sunI;","this.sun.intensity = p.sunI; { const low = p.sun.y < 0.25 && p.sunI > 1; for (const q of this.far || []) q.castShadow = low; } // an evening sun throws the shadows of distant trees across the road\n    ")
w.rep("this.sun.position.set(d.x * 120, d.y * 120, z - 32 + d.z * 120);","this.sun.position.set(d.x * 190, d.y * 190, z - 32 + d.z * 190);")
w.rep("sunC: 0xff9048, sunI: 2.9,","sunC: 0xffa05a, sunI: 2.7,")
w.save()
