// What the parts of the page share: the game as it stands (game), the options (opt), and what is kept on this computer (store).
export const game = {
  // ---- what is on screen
  world: null, // the picture (view/world.js)
  S: null, // the drive (drive/drive.js)
  mode: 'load', // 'load' 'menu' 'run' 'pause' 'debrief' 'retry-ready' 'replay' 'summary' 'list' 'credits'
  demo: true, // the drive behind the menu, nobody is steering
  land: 'cn', fetching: null, // the country on screen; a promise while another one is being fetched
  // ---- the trip
  trip: null, // { done, dist, time, top, crashes, used, clean, best }: everything since it began
  only: null, // the one danger that is being practised
  roadT: 1e9, lookT: 1e9, leaving: 0, nextRoad: 'hwy', nextLook: null, // seconds to the next change of road and of weather, and to what
  seenDone: 0, // how many of the drive's finished dangers have been told
  // ---- the last danger
  lastEv: null, snap: null, // the danger, and the drive at the moment it could first be seen
  rp: null, // the replay that is running
  // ---- clocks and texts, in seconds
  last: 0, time: 0, idle: 0, inp: { thr: 0, brk: 0, steer: 0 }, // stamp of the last picture, time of the page, pictures left out, what the driver does
  guide: [], hintT: 0, toastT: 0, hudT: 0, noteT: 0, filmT: 0, // hints still to come; how long each text stays; when the next note and film snapshot are due
};
const $ = (id) => document.getElementById(id), KEY = 'drive-safe-v3';
export const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode: kept for this visit only */ } };
export const pick = (a) => a[Math.floor(Math.random() * a.length)], kmh = (v) => Math.round(v * 3.6), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- options. Anything saved by an older version that no longer exists falls back to the default.
const CHOICES = { env: ['any', 'hwy', 'city', 'rural'], look: ['any', 'day', 'overcast', 'rain', 'dusk', 'night', 'fog'], level: ['max', 'hell'], side: ['R', 'L'], country: ['cn', 'ph'] };
export const opt = { env: 'any', look: 'any', level: 'max', side: 'R', country: 'cn', gap: true, mirror: true, sound: true, lite: false };
for (const k in opt) { const v = store.opt?.[k]; if (k in CHOICES ? CHOICES[k].includes(v) : typeof v === 'boolean') opt[k] = v; }
export const coarse = matchMedia('(pointer:coarse)').matches;
export { $ };
