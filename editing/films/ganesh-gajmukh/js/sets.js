// Painted plates: every set is a flat reference illustration -> paintRef() knife strokes.
import { Ref, paintRef } from './engine/plate.js';
import { P, E, RR, lin, rad, hash } from './common.js';
import { Sub, C, boyHead, boyBody, BOY, shivaHead, shivaBody, SHIVA, parvatiHead, parvatiSeated, gajHead, gajBody } from './chars.js';

export const W = 1080, H = 1920;
const full = (R, fill, props) => R.fill(P([[0, 0], [W, 0], [W, H], [0, H]]), fill, props);
const sweep = (x, y, lv) => (x / W + y / H) * .2 + lv * .025 + hash(x * .37 + y * .11) * .04;
const done = (R, o) => ({ strokes: paintRef(R, { app: sweep, ...o }), ref: R });
// move a character plate's strokes so local (0,0) = its feet
export function shift(built, ox, oy) { const a = built.strokes.a, n = built.strokes.n; for (let i = 0; i < n; i++) { a[i * 20] -= ox; a[i * 20 + 1] -= oy; } built.ox = ox; built.oy = oy; return built; }

// ---- 1 · the boy's face, close
export function buildFace() {
  const R = new Ref(W, H, .5);
  full(R, rad(540, 900, 40, 1100, [[0, '#7a4418'], [.45, '#4a2410'], [1, '#1c0c08']]), { dir: -20, fallback: -20, group: 'bg', maxR: 48, detail: 1.6 });
  const S = new Sub(R, 540, 1010, 3.5, 'b');
  boyBody(new Sub(R, 540, 1010 - BOY.head[1] * 3.5, 3.5, 'b'));
  boyHead(S);
  return done(R, { R: [26, 13, 6.5, 3.2, 1.8], T: 12, seed: 3 });
}

// ---- 2 · Kailash at night, Shiva in meditation on the peak
export const KAI = { peak: [540, 1010] };
export function buildKailash() {
  const R = new Ref(W, H, .45);
  full(R, lin(0, 0, 0, H, [[0, '#0c1230'], [.45, '#22305e'], [.75, '#4a5a8a'], [1, '#2a3660']]), { dir: 0, fallback: 0, group: 'sky', maxR: 50, detail: 1.8 });
  R.fill(c => { c.arc(780, 330, 120, 0, 7); }, rad(760, 310, 10, 130, [[0, '#fffbe8'], [1, '#e8e2c4']]), { group: 'moon', maxR: 12 });
  R.fill(c => c.arc(830, 300, 112, 0, 7), '#141c42', { group: 'sky', maxR: 12 });     // crescent: the sky bites the disc
  // far ranges
  R.fill(P([[0, 1320], [140, 1180], [300, 1260], [420, 1150], [560, 1240], [700, 1120], [860, 1220], [1080, 1100], [1080, 1920], [0, 1920]]), lin(0, 1100, 0, 1500, [[0, '#6a7aa8'], [1, '#2a3460']]), { dir: -15, group: 'far', maxR: 30 });
  // Kailash: the snow pyramid
  R.fill(P([[90, 1500], [540, 760], [990, 1500]]), lin(300, 0, 800, 0, [[0, '#f2f4fc'], [.5, '#c4cce4'], [1, '#6a76a4']]), { dir: { radial: [540, 760], off: 0 }, group: 'peak', maxR: 30 });
  R.fill(P([[540, 760], [620, 1000], [560, 1180], [640, 1500], [990, 1500]]), 'rgba(70,84,130,1)', { dir: { radial: [540, 760], off: 0 }, group: 'peakS', maxR: 26 });
  for (let k = 0; k < 6; k++) R.line(c => { c.moveTo(540 - k * 40, 820 + k * 90); c.lineTo(470 - k * 70, 1000 + k * 100); }, '#8e9aca', 10, { group: 'rid' + k, maxR: 5 });
  // foreground ridge + mist
  R.fill(P([[0, 1500], [300, 1440], [600, 1520], [1080, 1450], [1080, 1920], [0, 1920]]), lin(0, 1440, 0, 1920, [[0, '#3a4676'], [1, '#121838']]), { dir: 8, group: 'fg', maxR: 40 });
  R.fill(P([[0, 1380], [1080, 1340], [1080, 1420], [0, 1470]]), 'rgba(190,200,235,1)', { dir: 2, group: 'mist', maxR: 18, alpha: .55 });
  // Shiva in meditation on a ledge (small silhouette in cool blue, moonlit edge)
  const x = 540, y = 1010;
  R.fill(P([[x - 190, y + 20], [x + 190, y + 20], [x + 150, y + 60], [x - 150, y + 60]]), '#4a5684', { group: 'ledge', maxR: 8 });
  R.fill(c => { c.moveTo(x - 120, y + 20); c.bezierCurveTo(x - 130, y - 40, x - 70, y - 70, x, y - 70); c.bezierCurveTo(x + 70, y - 70, x + 130, y - 40, x + 120, y + 20); c.closePath(); }, '#2a3a66', { group: 'yogi', maxR: 7 });
  R.fill(c => { c.moveTo(x - 62, y - 50); c.bezierCurveTo(x - 66, y - 140, x - 40, y - 170, x, y - 172); c.bezierCurveTo(x + 40, y - 170, x + 66, y - 140, x + 62, y - 50); c.closePath(); }, '#33467a', { group: 'yogi', maxR: 7 });
  R.fill(E(x, y - 205, 30, 36), '#3e5288', { group: 'yogi', maxR: 6 });
  R.fill(E(x, y - 258, 24, 30), '#1e2440', { group: 'yogiJ', maxR: 5 });
  R.fill(c => { c.arc(x + 20, y - 262, 12, -1.9, 1.9); c.arc(x + 27, y - 262, 10, 1.6, -1.6, true); c.closePath(); }, '#f6f2e2', { group: 'ymoon', maxR: 2 });
  R.fill(P([[x + 170, y - 300], [x + 176, y - 300], [x + 178, y + 20], [x + 168, y + 20]]), '#aab4d0', { group: 'ytri', maxR: 3, dir: 90 });
  R.fill(c => { c.moveTo(x + 150, y - 340); c.quadraticCurveTo(x + 150, y - 296, x + 173, y - 290); c.quadraticCurveTo(x + 196, y - 296, x + 196, y - 340); c.lineTo(x + 190, y - 336); c.quadraticCurveTo(x + 188, y - 304, x + 173, y - 302); c.quadraticCurveTo(x + 158, y - 304, x + 156, y - 336); c.closePath(); }, '#c4cce4', { group: 'ytri2', maxR: 2 });
  return done(R, { R: [26, 13, 6.5, 3, 1.8], T: 13, seed: 5 });
}

// ---- 3 · Parvati's chamber: lamp, window light, the bowl of paste
export const CH = { boy: [760, 1610], boyS: .62, pv: [330, 1500], pvS: .8, lamp: [120, 1180] };
export function buildChamber() {
  const R = new Ref(W, H, .5);
  full(R, lin(0, 0, W, 0, [[0, '#6a2a18'], [.5, '#a2502a'], [1, '#5a2214']]), { dir: 90, fallback: 90, group: 'wall', maxR: 46, detail: 1.6 });
  // arched window, evening gold
  R.fill(c => { c.moveTo(620, 1000); c.lineTo(620, 520); c.arc(800, 520, 180, Math.PI, 0); c.lineTo(980, 1000); c.closePath(); }, lin(0, 340, 0, 1000, [[0, '#ffe7a8'], [.6, '#f5b860'], [1, '#d07a38']]), { group: 'win', maxR: 30, dir: 0 });
  R.fill(P([[612, 1000], [988, 1000], [1000, 1040], [600, 1040]]), '#4a1c10', { group: 'sill', maxR: 8, dir: 0 });
  R.fill(P([[796, 340], [804, 340], [804, 1000], [796, 1000]]), '#5a2416', { group: 'mull', maxR: 4 });
  // bath curtain at the right edge
  R.fill(P([[960, 0], [1080, 0], [1080, 1640], [940, 1640]]), lin(940, 0, 1080, 0, [[0, '#f6e8cc'], [1, '#b8a07c']]), { dir: 90, group: 'curt', maxR: 18 });
  // floor
  R.fill(P([[0, 1520], [W, 1520], [W, H], [0, H]]), lin(0, 1520, 0, H, [[0, '#8a4a2a'], [1, '#3a1a10']]), { dir: 0, group: 'floor', maxR: 40 });
  // window light on the floor
  R.fill(P([[560, 1600], [900, 1600], [1010, 1920], [500, 1920]]), 'rgba(250,190,110,1)', { dir: 0, group: 'pool', maxR: 26, alpha: .6 });
  // brass lamp on a stand (flame is procedural)
  const [lx, ly] = CH.lamp;
  R.fill(P([[lx - 8, ly], [lx + 8, ly], [lx + 12, 1560], [lx - 12, 1560]]), lin(lx - 12, 0, lx + 12, 0, [[0, '#f0c050'], [1, '#8a5a10']]), { group: 'lstand', maxR: 4, dir: 90 });
  R.fill(E(lx, 1560, 60, 14), '#8a5a10', { group: 'lbase', maxR: 5 });
  R.fill(c => { c.moveTo(lx - 50, ly); c.quadraticCurveTo(lx, ly + 40, lx + 50, ly); c.closePath(); }, '#e8b040', { group: 'ldish', maxR: 4 });
  // Parvati, seated, shaping the paste
  parvatiSeated(new Sub(R, CH.pv[0], CH.pv[1], CH.pvS, 'pv'));
  return done(R, { R: [24, 12, 6, 3, 1.7], T: 12, seed: 7 });
}

// ---- the boy as two moving plates (body, head)
export const BR = { w: 520, h: 1200, ox: 260, oy: 1120 };
export function buildBoy() {
  const mk = f => { const R = new Ref(BR.w, BR.h, .75); f(R); return done(R, { R: [14, 7, 3.5, 1.8, 1.1], T: 11, seed: 11 }); };
  return {
    body: mk(R => boyBody(new Sub(R, BR.ox, BR.oy, 1))),
    head: mk(R => boyHead(new Sub(R, BR.ox + BOY.head[0], BR.oy + BOY.head[1], 1))),
  };
}
// the boy formed from paste: one plate (body + head) whose strokes are laid from the feet up
export function buildBoyForm() {
  const R = new Ref(BR.w, BR.h, .75);
  boyBody(new Sub(R, BR.ox, BR.oy, 1)); boyHead(new Sub(R, BR.ox + BOY.head[0], BR.oy + BOY.head[1], 1));
  return done(R, { R: [14, 7, 3.5, 1.8, 1.1], T: 11, seed: 12, app: (x, y, lv) => (1 - y / BR.h) * 1.3 + lv * .12 + hash(x * .1 + y) * .15 });
}

// ---- Shiva standing (one plate)
export const SR = { w: 700, h: 1720, ox: 330, oy: 1650 };
export function buildShiva(app) {
  const R = new Ref(SR.w, SR.h, .6);
  shivaBody(new Sub(R, SR.ox, SR.oy, 1));
  shivaHead(new Sub(R, SR.ox + SHIVA.head[0], SR.oy + SHIVA.head[1], 1));
  return done(R, { R: [18, 9, 4.5, 2.2, 1.3], T: 11, seed: 13, app: app ? (x, y, lv) => x / SR.w * .9 + (1 - y / SR.h) * .2 + lv * .1 : null });
}

// ---- 4 · the doorway Parvati told him to guard
export const DOOR = { boy: [700, 1700], boyS: .6, shiva: [300, 1760], shivaS: .82 };
export function buildDoor() {
  const R = new Ref(W, H, .5);
  // dusk sky with Kailash beyond the wall
  R.fill(P([[0, 0], [W, 0], [W, 700], [0, 700]]), lin(0, 0, 0, 700, [[0, '#2a3a6e'], [1, '#c88a6a']]), { dir: 0, group: 'sky', maxR: 44 });
  R.fill(P([[0, 700], [260, 420], [420, 560], [640, 300], [900, 560], [1080, 440], [1080, 700]]), lin(0, 300, 0, 700, [[0, '#f4f0f4'], [1, '#9a9ab8']]), { dir: { radial: [640, 300], off: 0 }, group: 'mtn', maxR: 30 });
  // palace wall, ochre stone
  R.fill(P([[0, 620], [W, 620], [W, 1760], [0, 1760]]), lin(0, 0, W, 0, [[0, '#d8a868'], [.5, '#c08a50'], [1, '#7a5230']]), { dir: 90, fallback: 90, group: 'wall', maxR: 44, detail: 1.5 });
  for (let k = 0; k < 6; k++) R.fill(P([[0, 700 + k * 180], [W, 700 + k * 180], [W, 706 + k * 180], [0, 706 + k * 180]]), 'rgba(110,70,40,1)', { group: 'joint' + k, maxR: 5, dir: 0 });
  // cornice
  R.fill(P([[0, 600], [W, 600], [W, 660], [0, 660]]), lin(0, 600, 0, 660, [[0, '#f2d0a0'], [1, '#8a5a34']]), { group: 'corn', maxR: 10, dir: 0 });
  // arched doorway with the curtain
  R.fill(c => { c.moveTo(250, 1700); c.lineTo(250, 930); c.arc(540, 930, 290, Math.PI, 0); c.lineTo(830, 1700); c.closePath(); }, lin(250, 0, 830, 0, [[0, '#f0d2a0'], [1, '#9a6a3a']]), { group: 'frame', maxR: 16 });
  R.fill(c => { c.moveTo(290, 1700); c.lineTo(290, 940); c.arc(540, 940, 250, Math.PI, 0); c.lineTo(790, 1700); c.closePath(); }, lin(290, 0, 790, 0, [[0, '#2e6a7a'], [.5, '#1e4a5e'], [1, '#10283a']]), { dir: 90, group: 'curtain', maxR: 22 });
  for (let k = 0; k < 6; k++) R.fill(P([[330 + k * 80, 760], [346 + k * 80, 760], [350 + k * 80, 1700], [334 + k * 80, 1700]]), 'rgba(12,30,44,1)', { group: 'fold' + k, maxR: 5, dir: 90 });
  R.fill(P([[290, 1630], [790, 1630], [790, 1700], [290, 1700]]), C.gold, { group: 'cbord', maxR: 6, dir: 0 });
  R.fill(c => { c.arc(540, 940, 250, Math.PI, 0); c.arc(540, 940, 222, 0, Math.PI, true); c.closePath(); }, C.gold, { group: 'carch', maxR: 5 });
  // marigold torans
  for (let k = 0; k < 11; k++) { const a = Math.PI + k / 10 * Math.PI; R.fill(E(540 + Math.cos(a) * 300, 930 + Math.sin(a) * 300, 18, 18), k % 2 ? '#f08a1a' : '#f8c024', { group: 'mg' + k, maxR: 4 }); }
  // pillars
  for (const x of [120, 960]) {
    R.fill(P([[x - 60, 680], [x + 60, 680], [x + 60, 1760], [x - 60, 1760]]), lin(x - 60, 0, x + 60, 0, [[0, '#f6dcae'], [1, '#9a6c40']]), { dir: 90, group: 'pil' + x, maxR: 14 });
    R.fill(P([[x - 80, 660], [x + 80, 660], [x + 70, 720], [x - 70, 720]]), '#e8c08a', { group: 'cap' + x, maxR: 6 });
  }
  // steps + ground
  R.fill(P([[0, 1760], [W, 1760], [W, H], [0, H]]), lin(0, 1760, 0, H, [[0, '#8a6a52'], [1, '#3a2a22']]), { dir: 0, group: 'ground', maxR: 30 });
  R.fill(P([[220, 1700], [860, 1700], [900, 1760], [180, 1760]]), lin(0, 1700, 0, 1760, [[0, '#f0d6a8'], [1, '#a07a52']]), { dir: 0, group: 'step', maxR: 10 });
  // diyas on the steps (flames procedural)
  for (const x of DIYA_DOOR) R.fill(c => { c.moveTo(x - 26, 1752); c.quadraticCurveTo(x, 1782, x + 26, 1752); c.closePath(); }, '#c86a2a', { group: 'diya' + x, maxR: 4 });
  return done(R, { R: [24, 12, 6, 3, 1.7], T: 12, seed: 9 });
}
export const DIYA_DOOR = [200, 880];

// ---- 7 · Shiva's face, close (anger -> resolve: brows procedural)
export const SF = { head: [540, 900], s: 3.4 };
export function buildShivaFace() {
  const R = new Ref(W, H, .5);
  full(R, rad(540, 760, 60, 1200, [[0, '#3a3a66'], [.5, '#1c1c3c'], [1, '#08081a']]), { dir: -30, fallback: -30, group: 'bg', maxR: 48, detail: 1.6 });
  // the trishul, raised behind him
  R.fill(P([[870, 1920], [890, 1920], [1010, 300], [994, 300]]), lin(0, 300, 0, 1920, [[0, '#e4e8f2'], [1, '#5a6070']]), { group: 'tshaft', maxR: 6, dir: 'edge' });
  R.fill(c => { c.moveTo(900, 120); c.quadraticCurveTo(880, 280, 1000, 300); c.quadraticCurveTo(1110, 300, 1100, 140); c.lineTo(1080, 150); c.quadraticCurveTo(1080, 266, 1000, 272); c.quadraticCurveTo(916, 266, 920, 130); c.closePath(); }, '#e8ecf4', { group: 'thead', maxR: 6 });
  R.fill(P([[1010, 20], [1028, 180], [1004, 290], [986, 180]]), '#f4f6fa', { group: 'tc', maxR: 5 });
  const s = SF.s;
  shivaBody(new Sub(R, SF.head[0], SF.head[1] - SHIVA.head[1] * s, s, 'f'));
  shivaHead(new Sub(R, SF.head[0], SF.head[1], s, 'f'));
  return done(R, { R: [26, 13, 6.5, 3.2, 1.8], T: 12, seed: 15 });
}

// ---- 8 · Parvati in grief: the world grey, her sari the only colour
export function buildGrief() {
  const R = new Ref(W, H, .5), NV = 1e5, CO = -1e5;
  full(R, rad(540, 800, 60, 1200, [[0, '#6a3a2a'], [.6, '#3a1c14'], [1, '#140806']]), { dir: 70, fallback: 70, group: 'bg', maxR: 48, detail: 1.6, rev: NV });
  const x = 540, y = 860, s = 4.2;
  // shoulders + sari
  R.fill(c => { c.moveTo(80, 1920); c.bezierCurveTo(100, 1560, 300, 1400, 540, 1390); c.bezierCurveTo(780, 1400, 980, 1560, 1000, 1920); c.closePath(); }, lin(80, 0, 1000, 0, [[0, '#f2be92'], [1, C.skinPD]]), { group: 'sh', maxR: 16, dir: 'edge', rev: NV });
  R.fill(c => { c.moveTo(60, 1920); c.bezierCurveTo(90, 1500, 260, 1300, 330, 1200); c.lineTo(760, 1920); c.closePath(); }, lin(60, 0, 760, 0, [[0, C.sariL], [.5, C.sari], [1, C.sariD]]), { group: 'sari', maxR: 16, dir: 60, rev: CO });
  R.line(c => { c.moveTo(330, 1210); c.lineTo(740, 1920); }, C.gold, 34, { group: 'sb', maxR: 6, rev: CO });
  parvatiHead(new Sub(R, x, y, s, 'g'), { veil: 1, sad: 1, rev: NV, revS: CO });
  return done(R, { R: [26, 13, 6.5, 3.2, 1.8], T: 12, seed: 17 });
}

// ---- 9/10 · Gajmukh enthroned: temple, halo, lotus, lamps. Colour re-laid outward from his head.
export const GJ = { head: [540, 760], s: 1.2 };
export const DIYA_GAJ = [[110, 1800], [300, 1850], [780, 1850], [970, 1800]];
export function buildGaj() {
  const R = new Ref(W, H, .55);
  const [hx, hy] = GJ.head;
  full(R, rad(hx, hy, 80, 1400, [[0, '#a8542a'], [.5, '#6a2414'], [1, '#2a0c08']]), { dir: { radial: [hx, hy], off: 90 }, group: 'bg', maxR: 46, detail: 1.6 });
  // temple arch + pillars
  R.fill(c => { c.moveTo(40, 1920); c.lineTo(40, 620); c.arc(540, 620, 500, Math.PI, 0); c.lineTo(1040, 1920); c.lineTo(980, 1920); c.lineTo(980, 620); c.arc(540, 620, 440, 0, Math.PI, true); c.lineTo(100, 1920); c.closePath(); }, lin(0, 0, W, 0, [[0, '#f0c27a'], [.5, '#d89a4a'], [1, '#8a5424']]), { group: 'arch', maxR: 14 });
  for (let k = 0; k < 15; k++) { const a = Math.PI + (k + .5) / 15 * Math.PI; R.fill(E(540 + Math.cos(a) * 470, 620 + Math.sin(a) * 470, 14, 14), k % 2 ? '#f08a1a' : '#f8c024', { group: 'am' + k, maxR: 4 }); }
  // halo + rays
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; R.fill(P([[hx + Math.cos(a - .05) * 300, hy + Math.sin(a - .05) * 300], [hx + Math.cos(a) * 430, hy + Math.sin(a) * 430], [hx + Math.cos(a + .05) * 300, hy + Math.sin(a + .05) * 300]]), '#ffcc50', { group: 'ray' + k, maxR: 8, dir: 'edge' }); }
  R.fill(E(hx, hy - 30, 330, 330), rad(hx, hy - 30, 60, 330, [[0, '#f8a050'], [.6, '#d8582a'], [1, '#9a2a14']]), { group: 'halo', maxR: 24, dir: { radial: [hx, hy - 30], off: 90 } });
  R.line(c => c.arc(hx, hy - 30, 322, 0, 7), '#c8781c', 14, { group: 'hrim', maxR: 4 });
  // floor
  R.fill(P([[100, 1640], [980, 1640], [1080, 1920], [0, 1920]]), lin(0, 1640, 0, 1920, [[0, '#7a3a1c'], [1, '#2a120a']]), { dir: 0, group: 'floor', maxR: 30 });
  for (const [x, y] of DIYA_GAJ) R.fill(c => { c.moveTo(x - 30, y); c.quadraticCurveTo(x, y + 34, x + 30, y); c.closePath(); }, '#c86a2a', { group: 'd' + x, maxR: 4 });
  const S = new Sub(R, hx, hy, GJ.s, 'G');
  gajBody(S); gajHead(S);
  const st = paintRef(R, { app: sweep, R: [24, 12, 6, 3, 1.6], T: 11, seed: 19, rev: (x, y) => Math.hypot(x - hx, (y - hy) * .8) / 1300 });
  return { strokes: st, ref: R };
}

// ---- type, laid in with the knife
export function buildTitle() {
  const R = new Ref(1000, 360, 1);
  R.text('गणेश जी का सिर', 500, 150, '110px Rozha', lin(0, 40, 0, 160, [[0, '#fff2d0'], [1, '#f4c470']]), { dir: 'edge', fallback: 10, maxR: 5, group: 't1' });
  R.text('हाथी का कैसे हुआ?', 500, 300, '110px Rozha', lin(0, 190, 0, 310, [[0, '#ffd890'], [1, '#e89a3a']]), { dir: 'edge', fallback: 10, maxR: 5, group: 't2' });
  return done(R, { R: [6, 3, 1.6], T: 10, seed: 21, app: (x, y) => x / 1000 * .8 + (y > 180 ? .5 : 0) });
}
export function buildEndTitle() {
  const R = new Ref(1000, 420, 1);
  R.text('गणपति बप्पा', 500, 170, '132px Rozha', lin(0, 40, 0, 180, [[0, '#fff6d8'], [1, '#ffc850']]), { dir: 'edge', fallback: 10, maxR: 5, group: 't1' });
  R.text('मोरया!', 500, 350, '150px Rozha', lin(0, 220, 0, 360, [[0, '#ffe080'], [1, '#f08a20']]), { dir: 'edge', fallback: 10, maxR: 5, group: 't2' });
  return done(R, { R: [6, 3, 1.6], T: 10, seed: 23, app: (x, y) => x / 1000 * .6 + (y > 200 ? .45 : 0) });
}
