// Reads one of the lists in site/models/, in the browser and in the tests.
import { data } from './assets.js';

export async function readTable(name) { const url = new URL('../../models/' + name, import.meta.url); return JSON.parse(url.protocol === 'file:' ? (await import('node:fs')).readFileSync(url, 'utf8') : await data(url.href, 'text')); }
