// Page contract: window.READY, window.render(t), window.DUR, window.EV, window.TEXTS
import { textures } from './engine/toon.js';
const Q = new URLSearchParams(location.search);
const cv = document.getElementById('c'), g = cv.getContext('2d');
await Promise.all(['800 60px Mukta', '80px Rozha'].map(f => document.fonts.load(f, 'परी और राक्षस')));
textures();
const film = await import('./film.js');
window.DUR = film.DUR; window.EV = film.EV; window.TEXTS = film.texts;
window.render = t => { g.setTransform(1, 0, 0, 1, 0, 0); film.renderFilm(g, t, Q); };
window.READY = true;
