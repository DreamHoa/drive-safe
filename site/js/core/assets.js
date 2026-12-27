// Fetching the game's own files. A download that breaks off is tried twice more before the game gives up on it,
// so one lost picture out of a hundred does not stop everything. An error that remains carries the file's name (.file).
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function asset(url, load) { // load(url) returns a promise: a three.js loader's loadAsync, or data() below
  for (let n = 1; ; n++) {
    try { return await load(url); } catch (e) {
      const status = e?.status ?? e?.response?.status; // three's FileLoader keeps the response; pictures only tell that something went wrong
      if (n < 3 && status !== 404) { await wait(n * 500); continue; }
      throw Object.assign(new Error(e?.message || 'download failed', { cause: e }), { file: url.split('/').slice(-2).join('/') });
    }
  }
}
export const data = (url, as = 'json') => asset(url, async (u) => { const r = await fetch(u); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status }); return r[as](); });
