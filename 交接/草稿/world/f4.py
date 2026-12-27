from ed import W
w=W()
w.rep("if (q.userData.text && !keep.has(q.material))","if (q.userData.text && q.isMesh && !keep.has(q.material))")
w.save()
