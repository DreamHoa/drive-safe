// Which panel is on screen, the black curtain between two roads, short hints.
import { $, game } from './state.js';

const PANELS = ['load', 'retry-ready', 'replay', 'menu', 'list', 'debrief', 'summary', 'pause', 'credits'];
export let shownAt = 0;
export function show(p) { for (const q of PANELS) $(q).hidden = q !== p; document.body.dataset.mode = p || 'run'; shownAt = performance.now(); if (p) for (const el of [$(p), ...$(p).querySelectorAll('.scroll')]) el.scrollTop = 0; }
export function hint(t, s) { $('hint').textContent = t; game.hintT = s; }
export function fade(v, fast) { $('black').style.transition = fast ? 'opacity .08s' : 'opacity .5s'; $('black').style.opacity = v; }
export const bar = (p) => ($('l-bar').style.width = p + '%');
