f='site/js/ph.js'; s=open(f).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)>=1,(s.count(a),a[:90]); s=s.replace(a,b) if n==0 else s.replace(a,b,n)
# trees: wider, lower, less regular
rep("[5.3, 3.5, 3.6, 1.5]","[4.9, 4.1, 3.7, 1.3]"); rep("1 + 0.13 * Math.sin(3 * Math.atan2(d.z, d.x) + a0) + 0.1 * Math.sin(5.3 * d.y + a0 * 2 + 2 * Math.atan2(d.z, d.x))","1 + 0.13 * Math.sin(2 * Math.atan2(d.z, d.x) + a0) + 0.11 * Math.sin(5.3 * d.y + a0 * 2 + 3 * Math.atan2(d.z, d.x)) + 0.08 * Math.sin(7 * Math.atan2(d.z, d.x) + 4 * d.y)")
rep("rain ? 0.36 : 0.32, 0.25","rain ? 0.32 : 0.27, 0.2"); rep("0.17, 0.05, near ? 6 : 3","0.12, 0.04, near ? 6 : 3")
# cracks along the edges of irregular cells instead of closed rings
rep("float cr=abs(vn(rp*vec2(.55,.16)+3.)-.5); diffuseColor.rgb*=1.-.45*ln(cr,.006)*step(.6,vn(rp*.05+9.));","float cr=cells(rp*vec2(.46,.13)+.22*vn(rp*vec2(3.1,1.7))+.05*vn(rp*13.)); diffuseColor.rgb*=1.-.5*ln(cr*3.,.017)*smoothstep(.42,.5,vn(rp*vec2(.3,.09)+9.))*far;")
rep("(1.-.6*al*ln(cells(rp*vec2(4.6,3.4)+.35*vn(rp*5.)),.035))","(1.-.5*al*ln(cells(rp*vec2(7.6,6.2)+.5*vn(rp*6.)),.045))")
rep("con*=1.-.5*ln(abs(vn(rp*vec2(1.1,.5)+60.)-.5),.006);","con*=1.-.5*ln(cr*2.,.012)*step(.45,vn(rp*vec2(.4,.13)+61.));")
rep("float ck=abs(vn(rp*vec2(.9,.5)+id*7.)-.5), ck2=abs(vn(rp*vec2(3.1,2.6)+id*3.)-.5); float crk=ln(ck,.006)*step(.62,r2)*far; crk=max(crk,.7*ln(ck2,.02)*step(.86,r1)*far);","float ck=cells(rp*vec2(.34,.27)+id*3.7+.16*vn(rp*2.7)+.05*vn(rp*12.)); float crk=ln(ck*3.,.016)*step(.55,r2)*far; crk=max(crk,.7*ln(cells(rp*vec2(3.4,2.9)+.4*vn(rp*4.)),.03)*step(.9,r1)*far);")
# verge: earth runs raggedly into grass
rep("function macro(m, k, uWet, gray = 0, gain = 1) {","function macro(m, k, uWet, gray = 0, gain = 1, bare = 0) { // bare: [middle of the road, distance where grass begins]")
rep("diffuseColor.rgb*=mix(1.,.45+1.1*mq,${k.toFixed(2)})*mix(1.,.72,uWet);`","diffuseColor.rgb*=mix(1.,.45+1.1*mq,${k.toFixed(2)})*mix(1.,.72,uWet); ${bare ? `float bd=abs(rp.x-(${bare[0].toFixed(2)}))-${bare[1].toFixed(2)}, br=max(smoothstep(.35,-.35,bd+1.3*(vn(rp*vec2(1.1,.45)+5.)-.5)+.7*(vn(rp*3.7)-.5)), .75*smoothstep(.60,.74,vn(rp*vec2(.5,.33)+70.)+.12*(vn(rp*5.)-.5))*smoothstep(9.,3.,bd)); float lm=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.315,.262,.190)*(.55+2.2*lm+.35*vn(rp*vec2(.6,.2)+3.)),br);` : ''}`")
rep("'phmacro' + k + gray + gain","'phmacro' + k + gray + gain + bare")
rep("const G = (color, t, uv, b, q, gray, gain, o) => macro(w.surface({ color, ...o }, t, uv, b), q, w.fx.uWet, gray, gain);","const G = (color, t, uv, b, q, gray, gain, o, bare) => macro(w.surface({ color, ...o }, t, uv, b), q, w.fx.uWet, gray, gain, bare);")
rep("k.verge = G(0xa2b26c, 'grass', 1.5, 0.8, 0.8);","k.verge = G(0x93a35e, 'grass', 1.5, 0.8, 0.8); k.vergeR = G(0x93a35e, 'grass', 1.5, 0.8, 0.8, 0, 1, {}, [-1.75, 8.2]); k.tuft = w.m.tuft.clone(); k.tuft.onBeforeCompile = w.m.tuft.onBeforeCompile; k.tuft.color.set(0xb0b496); k.tuft.defines = { HIDE_FAR: '95.0' };")
rep("  t.mesh(merge([strip(4.7, 7.1, P, -0.03, 4), strip(-10.6, -8.2, P, -0.03, 4)]), k.earth);\n","")
rep("const xs = [6.6, 7.6, 8.7,","const xs = [6.45, 7.6, 8.7,"); rep("gy(x, z) - (d < 7 ? 0.03 : 0), z), n, x / 4","gy(x, z) - (d < 7 ? -0.04 : 0), z), n, x / 4"); rep("t.mesh(S.geo(), k.verge); }\n  // rice","t.mesh(S.geo(), k.vergeR); }\n  // rice")
rep("w.tufts(t.g, P, 2000,","t.tufts(2000,"); rep("[-13, -10.4, 0.3]]);","[-13, -10.4, 0.3]]);",1); rep("w.tufts(t.g, P, 2600,","t.tufts(2600,")
rep("  t.at = (X, Z,","  t.tufts = (n, l) => { const at = t.g.children.length; w.tufts(t.g, P, n, l); t.g.children[at].material = t.k.tuft; };\n  t.at = (X, Z,")
rep("rr(135, 215)), z = rr(-H, H), r = T.rand(); if (r < 0.5)","rr(135, 215)), z = rr(-H, H), r = T.rand(); if (r < 0.6)"); rep("for (let i = 0; i < 60; i++) { const x = X(i % 2","for (let i = 0; i < 84; i++) { const x = X(i % 2"); rep("for (let i = 0; i < 40; i++) t.grow('bush', X(","for (let i = 0; i < 90; i++) t.grow('bush', X(")
open(f,'w').write(s)
f='test/ph.html'; s=open(f).read(); rep("C = w.cam; w.sync","C = w.cam; w.render(); w.sync"); open(f,'w').write(s)
