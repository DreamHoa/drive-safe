// What the paint, the glass and the wet road reflect. The built road is photographed all round from car height at three
// places; between them the picture is moved along with the car, so houses and trees slide over the bodywork.
//   photograph   6 small pictures per place, once when a scene starts (one a frame while the light is changing)
//   blur         three.js turns each into a set for smooth to rough surfaces (PMREM)
//   slide()      every other frame: takes the two nearest places, shifts them as if they were printed on the house fronts
//                left and right (so near things pass quickly), and mixes them into the one texture all materials use
import * as THREE from '../../lib/three.module.js';

const PLACES = 3, STEP = 60, SIZE = 256, LEVELS = 6; // metres between places; levels: 256, 128 .. 8 pixels, smooth to rough
const cube = (n, o) => new THREE.WebGLCubeRenderTarget(n, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, minFilter: THREE.LinearMipmapLinearFilter, ...o });

export class Surround {
  constructor(r) {
    this.r = r; this.pm = new THREE.PMREMGenerator(r); this.raw = cube(256, { generateMipmaps: false, minFilter: THREE.LinearFilter, depthBuffer: true }); this.sets = Array.from({ length: PLACES }, () => ({ rt: null, s: 0 }));
    this.out = cube(SIZE, { generateMipmaps: false, depthBuffer: false }); this.out.texture.isPMREMTexture = true; for (let i = 0; i < LEVELS; i++) this.out.texture.mipmaps.push({ width: SIZE >> i, height: SIZE >> i });
    this.eye = new THREE.CubeCamera(0.3, 3000, this.raw); this.eye.coordinateSystem = r.coordinateSystem; this.eye.updateCoordinateSystem(); this.eye.layers.enable(2); // 2 = road surfaces
    this.small = new THREE.CubeCamera(1, 10, this.out);
    this.u = { a: { value: null }, b: { value: null }, f: { value: 0 }, za: { value: 0 }, zb: { value: 0 }, ha: { value: 0 }, hb: { value: 0 }, hall: { value: new THREE.Vector3(12, 30, 30) }, lod: { value: 0 } };
    this.box = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: this.u, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }',
      fragmentShader: `varying vec3 d; uniform samplerCube a,b; uniform float f,za,zb,ha,hb,lod; uniform vec3 hall;
      // hall: distance to the fronts on the right and on the left, and their height. Road and sky stay where they are.
      // The sky keeps its direction while the road turns (h: by how much it has turned since the photograph).
      vec3 seen(vec3 v,float dz,float h){ float t=(v.x>0.?hall.x:hall.y)/max(abs(v.x),.02), y=v.y*t; float w=smoothstep(-1.,.3,y)*(1.-smoothstep(hall.z*.8,hall.z*1.5,y)); float s=sin(h),c=cos(h); vec3 k=vec3(v.x*t,y,v.z*t+dz*w), o=vec3(c*k.x-s*k.z,k.y,s*k.x+c*k.z); return mix(k,o,smoothstep(hall.z*.8,hall.z*1.5,y)); }
      void main(){ vec3 v=normalize(d); gl_FragColor=vec4(mix(textureLod(a,seen(v,za,ha),lod).rgb,textureLod(b,seen(v,zb,hb),lod).rgb,f),1.); }` }));
    this.queue = []; this.turn = 0;
  }
  // start with a plain sky, so the first photographs are lit by something of the right colour
  fill(sky) { this.u.a.value = this.u.b.value = sky; this.u.f.value = this.u.za.value = this.u.zb.value = this.u.ha.value = this.u.hb.value = 0; this.write(sky.mipmaps.length); }
  write(levels) { const { out, small } = this; for (let i = 0; i < LEVELS; i++) { const n = SIZE >> i; this.u.lod.value = (i * (levels - 1)) / (LEVELS - 1); out.viewport.set(0, 0, n, n); small.activeMipmapLevel = i; small.update(this.r, this.box); } out.viewport.set(0, 0, SIZE, SIZE); }
  // one face at place k. `draw(cam, rt)` renders the scene without traffic and without the player's car.
  face(k, i, x, s, draw) {
    const { eye, raw, r } = this; if (i === 0) { this.sets[k].next = s; eye.position.set(x, 1.0, -s); eye.updateMatrixWorld(true); } r.setRenderTarget(raw, i); draw(eye.children[i], raw, i);
    if (i === 5) { const q = this.sets[k]; r.setRenderTarget(null); q.rt = this.pm.fromCubemap(raw.texture, q.rt); q.s = q.next; }
  }
  all(s, x, draw) { const n = Math.floor(s / STEP); for (let j = 0; j < PLACES; j++) for (let i = 0; i < 6; i++) this.face((((n + j) % PLACES) + PLACES) % PLACES, i, x, (n + j) * STEP, draw); this.queue.length = 0; }
  refresh(s, x, draw) { // while the light changes: the two places in use, one picture a frame
    if (!this.queue.length) { const n = Math.floor(s / STEP) + (this.turn++ % PLACES); for (let i = 0; i < 6; i++) this.queue.push([((n % PLACES) + PLACES) % PLACES, i, x, n * STEP]); } this.face(...this.queue.shift(), draw);
  }
  slide(s, hall, course) {
    const n = Math.floor(s / STEP), k = (i) => (((n + i) % PLACES) + PLACES) % PLACES, a = this.sets[k(0)], b = this.sets[k(1)]; if (!a.rt || !b.rt) return; const t = s / STEP - n, u = this.u;
    u.a.value = a.rt.texture; u.b.value = b.rt.texture; u.f.value = t * t * (3 - 2 * t); u.za.value = n * STEP - s; u.zb.value = (n + 1) * STEP - s; u.ha.value = course(s) - course(a.s); u.hb.value = course(s) - course(b.s); u.hall.value.set(...hall); this.write(a.rt.texture.mipmaps.length); // same picture reused every 180 m
  }
}
