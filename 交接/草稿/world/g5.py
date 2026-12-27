from ed import W
w=W()
w.rep("smoothstep(cut + .0022, cut - .0022,","smoothstep(cut + .0045, cut - .002,")
w.rep("(mix(.035, 1., lit)","(mix(.055, 1., lit)")
w.rep("this.headG.rotation.copy(this.carG.rotation);","this.headG.rotation.set(pitch * 0.25, -yaw, roll * sd * 0.5, 'YXZ'); /* lamps level themselves: a hard stop must not black out the road ahead */")
w.save()
