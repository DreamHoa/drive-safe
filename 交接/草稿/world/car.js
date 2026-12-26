  // ---- the car around the driver
  buildCar() {
    const c = (this.carG = new THREE.Group()); this.scene.add(c); this.hood = egoHood(0x20262b); this.hood.position.y = -0.085; c.add(this.hood);
    // Cabin materials write alpha 0, which tells the final image pass that no rain-covered glass lies in front of them.
    const inside = (m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = 0.;'); }; m.customProgramCacheKey = () => 'inside'; return m; };
    const nt = T.canvasTex(256, 256, (q) => { q.fillStyle = '#8080ff'; q.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { q.fillStyle = `rgba(${T.rr(90, 166)},${T.rr(90, 166)},255,.5)`; q.fillRect(T.rand() * 256, T.rand() * 256, 3, 3); } }, { srgb: false, repeat: true }), std = (o, k = 0.35) => inside(new THREE.MeshStandardMaterial({ normalMap: nt, normalScale: new THREE.Vector2(k, k), envMapIntensity: 0.6, side: THREE.DoubleSide, ...o }));
    const soft = std({ color: 0x1a1b1d, roughness: 0.88 }), cloth = std({ color: 0x26282b, roughness: 0.97 }, 0.9), liner = std({ color: 0x5c5a55, roughness: 0.95 }, 0.2), add = (geo, mat, x = 0, y = 0, z = 0) => { const o = part(geo, mat, x, y, z, false); c.add(o); return o; };
    // dashboard with the instrument hood in front of the driver, rolled over at the near edge and dropping to the floor
    const dash = sheet(36, 15, (i, j) => { const u = i * 2 - 1, x = u * 0.93, t = Math.min(1, j * 1.25), low = Math.max(0, j - 0.8) * 5, dome = 0.045 * Math.exp(-(((x + 0.36) / 0.21) ** 2)) * Math.min(1, Math.max(0, (t - 0.42) * 5)); return [x, 0.822 - 0.012 * u * u - 0.05 * t * t + dome * (1 - low) - 0.5 * low, -0.5 + 0.12 * u * u + t * 0.98 + Math.sin(Math.min(1, low * 4) * 1.57) * 0.03 - low * 0.1]; });
    // doors: window ledge, trim, armrest. The ledge is the line you look over at the lane next to you.
    const prof = [[0.03, -0.12], [0.012, -0.02], [0, 0], [-0.03, 0.008], [-0.07, 0.002], [-0.09, -0.025], [-0.1, -0.09], [-0.1, -0.2], [-0.125, -0.225], [-0.16, -0.23], [-0.165, -0.26], [-0.12, -0.29], [-0.11, -0.45], [-0.12, -0.7]], zs = [-0.12, 0.07, 0.4, 0.9, 1.28, 1.8, 2.25], wy = [0.86, 0.895, 0.92, 0.935, 0.942, 0.952, 0.965];
    const door = (s) => sheet(prof.length - 1, zs.length - 1, (i, j) => { const [dx, dy] = prof[Math.round(i * (prof.length - 1))], k = Math.round(j * (zs.length - 1)); return [s * (0.885 + dx), wy[k] + dy, zs[k]]; });
    const A = (s) => [V3(s * 0.935, 0.8, 0.01), V3(s * 0.68, 1.5, 0.66)], B = (s) => [V3(s * 0.86, 0.9, 1.3), V3(s * 0.695, 1.52, 1.3)], C = (s) => [V3(s * 0.85, 0.94, 2.25), V3(s * 0.66, 1.5, 1.95)];
    add(mergeG([dash, door(-1), door(1), sheet(2, 2, (i, j) => [i * 1.9 - 0.95, 0.34, 0.35 + j * 2]), ...[-1, 1].flatMap((s) => [bar(...B(s), 0.055, 0.1), bar(...C(s), 0.06, 0.2), rb(0.03, 0.1, 0.2, 0.012).translate(s * 0.9, 0.93, 0.16)])]), soft);
    this.posts = [-1, 1].map((s) => add(bar(...A(s), 0.04, 0.062), soft)); // front pillars, apart so a narrow screen can pull them in
    // roof lining and its edge above the side windows
    add(mergeG([sheet(8, 6, (i, j) => { const u = i * 2 - 1; return [u * 0.72, 1.525 - 0.02 * u ** 4 + 0.02 * (1 - u * u), 0.62 + j * 1.7]; }), bar(V3(-0.7, 1.51, 0.64), V3(0.7, 1.51, 0.64), 0.06, 0.09), ...[-1, 1].map((s) => bar(V3(s * 0.695, 1.5, 0.62), V3(s * 0.67, 1.5, 2.1), 0.05, 0.05))]), liner);
    // passenger seat, and the driver's own behind the shoulder
    const seat = (x) => [rb(0.5, 0.62, 0.13, 0.1).rotateX(-0.3).translate(x, 0.83, 1.33), rb(0.27, 0.17, 0.1, 0.05).rotateX(-0.2).translate(x, 1.2, 1.43), rb(0.5, 0.16, 0.52, 0.07).translate(x, 0.5, 0.98), new THREE.CylinderGeometry(0.007, 0.007, 0.16, 8).translate(x - 0.06, 1.1, 1.41), new THREE.CylinderGeometry(0.007, 0.007, 0.16, 8).translate(x + 0.06, 1.1, 1.41)]; add(mergeG([...seat(0.37), ...seat(-0.37), rb(0.2, 0.3, 0.9, 0.05).translate(0, 0.5, 0.9), rb(1.3, 0.55, 0.14, 0.1).rotateX(-0.35).translate(0, 0.82, 2.2)]), cloth);
    const chrome = inside(M.chrome.clone()), w = (this.wheel = new THREE.Group()), lea = std({ color: 0x141416, roughness: 0.62, side: THREE.FrontSide }, 0.25); w.add(part(new THREE.TorusGeometry(0.186, 0.0165, 16, 72), lea, 0, 0, 0, false)); w.add(part(rb(0.17, 0.12, 0.05, 0.04), lea, 0, -0.02, -0.02, false)); for (const s of [-1, 1]) w.add(part(rb(0.12, 0.035, 0.02, 0.012), chrome, s * 0.12, -0.005, -0.01, false)); const tilt = new THREE.Group(); tilt.position.set(-0.36, 0.815, 0.56); tilt.rotation.x = -0.42; tilt.add(w); c.add(tilt);
    this.buildMirrors(c, soft);
    this.body = build({ id: 0, kind: 'sedan', color: 0x20262b }); this.body.visible = false; this.scene.add(this.body); // the player's own car as the door mirrors see it
  }
  buildMirrors(c, soft) {
    // outline of the glass: a squarish oval, on the doors a little lower towards the car
    const outline = (w, h, n, slant) => { const l = []; for (let i = 0; i < 56; i++) { const a = (i / 56) * Math.PI * 2, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / n), y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / n); l.push(new THREE.Vector2(x * w / 2, y * (1 + slant * x) * h / 2)); } return new THREE.Shape(l); };
    const vs = 'uniform vec2 half_; varying vec2 p; void main(){ p=position.xy/half_; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fs = `varying vec2 p; uniform sampler2D map; uniform float sd,rain,inner; uniform vec3 cabin; uniform vec2 half_;
      float hh(vec2 q){ q=fract(q*vec2(123.34,345.45)); q+=dot(q,q+34.345); return fract(q.x*q.y); }
      void main(){ vec2 u=vec2(.5-.5*p.x*sd,.5+.5*p.y); // a mirror swaps left and right
        if(rain*(1.-inner)>.01){ vec2 g=p*half_*170.,c=floor(g); float h=hh(c); vec2 q=fract(g)-.5-(vec2(hh(c+7.),hh(c+13.))-.5)*.5; float r=.14+.22*h, d=length(q); if(h<.2*rain&&d<r) u+=q/r*vec2(-.05,.07); }
        vec3 col=texture2D(map,clamp(u,.002,.998)).rgb*vec3(.86,.885,.9);
        if(inner>.5){ // the rear window frames the view: pillars either side, headrests of the back seat along the bottom
          float y=p.y*.5+.5, d=max(abs(p.x)-mix(.97,.86,y),abs(p.y-.05)-.86); float x=abs(p.x)-.46; d=max(d,(.17-length(vec2(max(abs(x)-.05,0.),max(p.y+.86,0.)*.55)))*1.3); col=mix(col*.94,cabin,smoothstep(-.012,.03,d)); }
        vec2 e=abs(p); col*=1.-.35*smoothstep(.93,1.,max(e.x,e.y)); gl_FragColor=vec4(col,0.); }`;
    this.mir.forEach((m) => {
      const g = (m.g = new THREE.Group()), inn = m.side === 0, rim = inn ? 0.007 : 0.011, n = inn ? 9 : 5, k = inn ? 0 : m.side * 0.07, hull = (w, h, d, bv) => new THREE.ExtrudeGeometry(outline(w - 2 * bv, h - 2 * bv, n, k), { depth: d - 2 * bv, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 5, curveSegments: 4 }).translate(0, 0, -d + bv);
      m.mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { map: { value: m.rt.texture }, sd: { value: 1 }, rain: { value: 0 }, inner: { value: inn ? 1 : 0 }, cabin: { value: col(0) }, half_: { value: new THREE.Vector2(m.w / 2, m.h / 2) } } });
      m.glass = part(new THREE.ShapeGeometry(outline(m.w, m.h, n, k)), m.mat, 0, 0, 0.0015, false); g.add(m.glass, part(hull(m.w + rim * 2, m.h + rim * 2, inn ? 0.03 : 0.035, inn ? 0.006 : 0.004), soft, 0, 0, 0, false));
      if (inn) g.add(part(bar(V3(0, 0, -0.02), V3(0, 0.07, -0.1), 0.022, 0.022), soft, 0, 0, 0, false)); else { // painted shell and the foot that carries it
        const z = m.side < 0 ? 1 : 1.3; g.add(part(hull(m.w + rim * 2.6, m.h + rim * 2.6, 0.085 * z, 0.026), this.hood.material, 0, 0, -0.018, false)); g.add(part(bar(V3(-m.side * m.w * 0.3, -m.h * 0.3, -0.05), m.side < 0 ? V3(0.15, -0.1, -0.03) : V3(-0.13, -0.2, 0.02), 0.045, 0.03), soft, 0, 0, 0, false)); }
      g.rotation.order = 'YXZ'; const dx = EYE[0] - m.at[0], dz = EYE[2] - m.at[2]; g.rotation.set(inn ? 0.17 : -0.09, Math.atan2(dx, dz) / 2, 0); c.add(g); // half-way between the driver's eye and straight back
    });
  }
