from ed import W
w=W()
w.rep(""".replace(/fogColor\\s*,\\s*fogFactor/, 'fogTint, fogFactor').replace('#ifdef USE_FOG', `#ifdef USE_FOG""",""".replace('#ifdef USE_FOG', `#ifdef USE_FOG""")
w.rep("""0.), 9.);
  #endif`);""","""0.), 9.);
  #endif
  #define fogColor fogTint`);""")
w.save()
