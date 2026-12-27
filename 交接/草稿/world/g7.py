from ed import W
w=W()
w.rep("s.intensity = p.night * 1.05 +","s.intensity = p.night * 1.6 +")
w.rep("night: { zen: 0x05070d, hor: 0x141a26,","night: { zen: 0x070a12, hor: 0x1b2331,")
w.rep("sunC: 0x8fa6cc, sunI: 0.2, amb: 0.7,","sunC: 0x8fa6cc, sunI: 0.07, amb: 0.9,")
w.save()
