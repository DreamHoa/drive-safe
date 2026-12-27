// Loading model files from site/models/. glb('things/ball') -> { scene, animations }
import { GLTFLoader } from '../../../lib/GLTFLoader.js';
import { MeshoptDecoder } from '../../../lib/meshopt_decoder.module.js';
import { asset } from '../../core/assets.js';

export const BASE = new URL('../../../', import.meta.url).href;
export const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export const glb = (n) => asset(BASE + `models/${n}.glb`, (u) => loader.loadAsync(u));
let open = 0, real; // three.js reads the pictures inside a file as blob: addresses, which the published page may not fetch; without createImageBitmap they go through <img>
export async function plainPictures(work) { if (!open++) { real = self.createImageBitmap; try { self.createImageBitmap = undefined; } catch { /* read-only here */ } } try { return await work(); } finally { if (!--open) try { self.createImageBitmap = real; } catch { /* same */ } } }
