from ed import W
w=W()
w.rep("const bendX = (camZ, z)","""// Dipped headlights. A SpotLight stands for both lamps, with the beam of a real car instead of a cone: a sharp cut-off one
// per cent below the lamp, rising towards the kerb (decay carries the side, +1 = kerb on the right), the road evenly lit up to 25 m and
// fading until 60 m, 80 m along the kerb. What faces the lamps is lit far more than the road, as in life, but the eye
// adapts and a screen cannot, so close upright surfaces get less than the true amount.
THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replace(/void getSpotLightInfo\\([\\s\\S]*?\\n\\t\\}\\n#endif/, `void getSpotLightInfo( const in SpotLight s, const in vec3 p, out IncidentLight light ) {
    vec3 ray = p - s.position, fw = -s.direction, rt = normalize(cross(fw, viewMatrix[1].xyz)), up = cross(rt, fw); float d = length(ray), f = dot(ray, fw), x = dot(ray, rt) * s.decay, g = 1. / max(f, .1);
    light.direction = -ray / d; light.color = vec3(0.); light.visible = f > 1. && d < s.distance; if (!light.visible) return;
    float cut = -.0092 + clamp(x * g * .27, 0., .028), lit = smoothstep(cut + .0022, cut - .0022, dot(ray, up) * g), wide = x / (5.2 + .15 * f);
    light.color = s.color * (mix(.035, 1., lit) * exp(-pow(d / 50., 1.5) - wide * wide) * smoothstep(1.5, 6.5, f) * d / .65);
  }
#endif`);
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', `getSpotLightInfo( spotLight, geometryPosition, directLight );
    { float d = length(geometryPosition - spotLight.position); directLight.color *= mix(1., min(1., (1.9 + .075 * d) * .65 / d), smoothstep(.1, .45, dot(geometryNormal, directLight.direction))); }`);
const bendX = (camZ, z)""")
s=w.s; a=s.index("    this.heads = [-0.62"); b=s.index("this.headG = new THREE.Group()",a)
w.s=s[:a]+"    { const s = new THREE.SpotLight(0xfff1de, 0, 170, 1.2, 0, 1); s.position.set(0, 0.65, -2.2); s.target.position.set(0, 0.65, -30); this.heads = [s]; }\n    "+s[b:]
w.rep("this.cabin.U.sd.value = sd;","this.cabin.U.sd.value = this.heads[0].decay = sd;")
w.rep("s.intensity = p.night * 78 + Math.max(0, p.lamps - p.night) * 14;","s.intensity = p.night * 1.05 + Math.max(0, p.lamps - p.night) * 0.2;")
w.rep("u.lod(dz > 46 || dz < -40, dz > -16 && dz < 55)","u.lod(dz > 46 || dz < -40, dz > -16 && dz < 55, dz)")
w.rep("o.g.userData.lod(o.z > 80 || o.z < -10, false)","o.g.userData.lod(o.z > 80 || o.z < -10, false, o.z)")
w.save()
