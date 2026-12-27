from ed import W
w=W(); w.rep("if (a.kind === 'door') g.scale.x = sd;","if (a.kind === 'door' || g.userData.flip) g.scale.x = sd;"); w.save()
