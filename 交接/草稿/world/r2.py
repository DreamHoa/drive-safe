from ed import W
w=W()
w.rep("reflectedLight.directDiffuse += diffuseColor.rgb * lamp.color * .1; // light that has come through the leaves","reflectedLight.directDiffuse += diffuseColor.rgb * vec3(.85, .8, .6) * uStreet.x * .16; lamp.color *= vec3(.62, .74, .9); // what street and house fronts throw back lights the whole crown")
w.rep("directLight.color *= 1.9; // a crown","directLight.color *= vec3(1.9, 2.1, 1.7); // a crown")
w.save()
