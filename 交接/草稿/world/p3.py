from ed import W
w=W()
w.rep("float e = max(directLight.color.r, .001); directLight.color *= mix(1., 1. / (1. + e / 1.7),","float e = directLight.color.r * dot(diffuseColor.rgb, vec3(.3, .6, .1)); directLight.color *= 1.12 * mix(1., 1. / (1. + e * .8),")
w.rep("* 150. / (d * d + 8.) * fade;","* 270. / (d * d + 14.) * fade;")
w.save()
