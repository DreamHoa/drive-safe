// Loading models and pictures from site/models/. glb('things/ball') -> { scene, animations }
import * as THREE from '../../../lib/three.module.js';
import { GLTFLoader } from '../../../lib/GLTFLoader.js';
import { MeshoptDecoder } from '../../../lib/meshopt_decoder.module.js';
import { asset } from '../../core/assets.js';

export const BASE = new URL('../../../', import.meta.url).href;
export const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export const glb = (n) => asset(BASE + `models/${n}.glb`, (u) => loader.loadAsync(u));
let open = 0, real; // three.js reads the pictures inside a file as blob: addresses, which the published page may not fetch; without createImageBitmap they go through <img>
export async function plainPictures(work) { if (!open++) { real = self.createImageBitmap; try { self.createImageBitmap = undefined; } catch { /* read-only here */ } } try { return await work(); } finally { if (!--open) try { self.createImageBitmap = real; } catch { /* same */ } } }
const TL = new THREE.TextureLoader(); // picture('img/asphalt') -> texture; srgb: false for anything that is not a colour, aniso: how sharp it stays at a flat angle
export async function picture(f, o = {}) { const t = await asset(BASE + f + '.webp', (u) => TL.loadAsync(u)); if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace; if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.aniso ?? 16; return t; }
