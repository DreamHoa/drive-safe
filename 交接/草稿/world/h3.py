from ed import W
w=W()
w.rep("normal=normalize(mix(normal, nonPerturbedNormal, clamp(gPud*1.1+uWet*.35,0.,.97)));","normal=normalize(mix(normal, nonPerturbedNormal, clamp(gPud*1.1+uWet*.35+smoothstep(6.,45.,length(vViewPosition))*.9,0.,.97)));")
w.save()
