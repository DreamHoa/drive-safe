from ed import W
w=W()
w.rep("w=.9+v*.27,","w=.75+v*.2,")
w.rep("float k=smoothstep(0.,2.5,v)*exp(-v/7.)","float k=smoothstep(.2,7.,v)*exp(-v/6.)")
w.save()
