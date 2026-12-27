from ed import W
w=W()
w.rep("""
      #ifdef LEAF
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(.85, .8, .6) * uStreet.x * .16; lamp.color *= vec3(.62, .74, .9); // what street and house fronts throw back lights the whole crown
      #endif
""","""
      #ifdef LEAF
        lamp.color *= vec3(.62, .74, .9);
      #endif
""")
w.rep("""
  #ifdef STANDARD
  if (uStreet.x > 0.) {""","""
  #ifdef STANDARD
  #ifdef LEAF
    reflectedLight.directDiffuse += diffuseColor.rgb * vec3(.85, .8, .6) * uStreet.w; // what street and house fronts throw back lights the whole crown
  #endif
  if (uStreet.x > 0.) {""")
w.rep("STREET.x = own ? glow : 0;","STREET.x = own ? glow : 0; STREET.w = this.env === 'city' ? glow * .2 : 0;")
w.save()
