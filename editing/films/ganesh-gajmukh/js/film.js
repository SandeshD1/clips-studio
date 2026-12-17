// "भगवान गणेश का सिर हाथी का क्यों है?" — every shot is repainted from knife strokes each frame.
import { Impasto, Strokes, hex, KNIFE, BRUSH, DAB, LINE } from './engine/impasto.js';
import { clamp, lerp, ss, seg, eo, eio, hash } from './common.js';
import * as S from './sets.js';
import { BOY, SHIVA } from './chars.js';

const TL = window.TL, T = TL.T, L = TL.L, DUR = TL.DUR, NEVER = 1e6, W = 1080, H = 1920;
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const TR = (x, y) => [1, 0, 0, 1, x, y], SC = (s, sy = s) => [s, 0, 0, sy, 0, 0], RO = a => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0];
const about = (px, py, a) => mul(TR(px, py), mul(RO(a), TR(-px, -py)));
const key = (t, ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 0; i < ks.length - 1; i++) { const [t0, v0, e] = ks[i], [t1, v1] = ks[i + 1]; if (t < t1) { const k = (e || eio)((t - t0) / (t1 - t0)); return lerp(v0, v1, k); } } return ks[ks.length - 1][1]; };
// keep the camera inside the painted plate
const camIn = (x, y, zoom) => { const hw = W / 2 / zoom, hh = H / 2 / zoom; return { x: clamp(x, hw, W - hw), y: clamp(y, hh, H - hh), zoom }; };

let E, P = {}, dyn, sub;
export async function setup(canvas) {
  await document.fonts.load('110px Rozha', 'गणेश'); await document.fonts.load('800 50px Mukta', 'गणेश');
  E = new Impasto(canvas, { W, H, ss: 2 }); dyn = new Strokes(8192);
  const up = (b, w = W, h = H) => ({ b: E.batch(b.strokes.data()), tex: E.texture(b.ref.ctx.canvas), w, h, ox: b.ox || 0, oy: b.oy || 0, n: b.strokes.n });
  P.face = up(S.buildFace()); P.kai = up(S.buildKailash()); P.ch = up(S.buildChamber()); P.door = up(S.buildDoor());
  P.sface = up(S.buildShivaFace()); P.grief = up(S.buildGrief()); P.gaj = up(S.buildGaj());
  const boy = S.buildBoy();
  P.boyB = up(S.shift(boy.body, S.BR.ox, S.BR.oy), S.BR.w, S.BR.h); P.boyH = up(S.shift(boy.head, S.BR.ox, S.BR.oy), S.BR.w, S.BR.h);
  P.boyF = up(S.shift(S.buildBoyForm(), S.BR.ox, S.BR.oy), S.BR.w, S.BR.h);
  P.shiva = up(S.shift(S.buildShiva(true), S.SR.ox, S.SR.oy), S.SR.w, S.SR.h);
  P.title = up(S.buildTitle(), 1000, 360); P.endT = up(S.buildEndTitle(), 1000, 420);
  window.STROKES = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.n]));
  sub = document.createElement('div');
  sub.style.cssText = 'position:fixed;left:70px;right:70px;bottom:250px;text-align:center;font-family:Mukta,sans-serif;font-weight:800;font-size:50px;line-height:1.32;color:#fff8ea;text-shadow:0 3px 10px rgba(0,0,0,.85),0 0 3px rgba(0,0,0,.9);pointer-events:none';
  document.body.appendChild(sub);
  window.DUR = DUR;
  return frame;
}

function plate(pl, o) {
  const M = o.M || [1, 0, 0, 1, 0, 0];
  const inTrans = o.appear !== undefined && o.t < o.appear + (o.appDur ?? .5) + .6;
  const ua = o.appear === undefined ? 1 : seg(o.t, o.appear + (o.appDur ?? .5) * .5, o.appear + (o.appDur ?? .5) + .4);
  if (!o.noUnder && ua > 0) E.under(pl.tex, pl.w, pl.h, { ...o, M: mul(M, TR(-pl.ox, -pl.oy)), alpha: (o.alpha ?? 1) * ua });
  E.draw(pl.b, { ...o, M, appear: inTrans ? o.appear : -1e6, appDur: o.strokeDur ?? .14 });
}
const flush = o => { if (dyn.n) E.drawNow(dyn.data(), o); dyn.clear(); };

// ---------------------------------------------------------------- procedural paint
function flame(x, y, s, t, seed) {
  const f = 1 + Math.sin(t * 13 + seed) * .12 + Math.sin(t * 7.3 + seed * 2) * .08, sw = Math.sin(t * 5 + seed) * .08;
  dyn.push({ x, y: y - 30 * s * f, ang: -Math.PI / 2 + sw, len: 70 * s * f, wid: 30 * s, c: hex('#ff9a2a'), c2: hex('#ffe070'), type: KNIFE, taper: .9, seed, hgt: 1.2, alpha: .95 });
  dyn.push({ x, y: y - 22 * s * f, ang: -Math.PI / 2 + sw, len: 36 * s * f, wid: 14 * s, c: hex('#fff6c8'), type: DAB, seed: seed + 1, hgt: 1.4 });
}
function burst(x, y, r, col, a, seed = 1, n = 28, spin = 0) { if (a <= 0) return; for (let k = 0; k < n; k++) { const th = k / n * 6.283 + spin + hash(seed + k) * .2, l = r * (.55 + hash(k * 3 + seed) * .6); dyn.push({ x: x + Math.cos(th) * (l * .5 + r * .12), y: y + Math.sin(th) * (l * .5 + r * .12), ang: th, len: l, wid: r * .07 * (1 + hash(k)), c: hex(col), c2: hex('#ffffff'), type: KNIFE, taper: .9, seed: seed + k, alpha: a * (.5 + hash(k * 7) * .5), hgt: .5 }); } }
function glow(x, y, r, col, a, seed = 1) { for (let k = 0; k < 6; k++) dyn.push({ x: x + (hash(seed + k) - .5) * r * .3, y: y + (hash(seed + k * 3) - .5) * r * .3, ang: k, len: r * (1.4 - k * .15), wid: r * (1.3 - k * .15), c: hex(col), type: DAB, seed: seed + k, alpha: a * (.3 + k * .1), hgt: .1 }); }
function dust(t, n, box, col, seed, a = .7) {
  for (let i = 0; i < n; i++) {
    const ph = (t * (.05 + hash(i + seed) * .06) + hash(i * 3.1 + seed)) % 1;
    const x = box[0] + hash(i * 7.7 + seed) * (box[2] - box[0]) + Math.sin(t * .7 + i) * 20, y = box[3] - ph * (box[3] - box[1]);
    dyn.push({ x, y, ang: 0, len: 7 + hash(i) * 7, wid: 6 + hash(i) * 6, c: hex(col), type: DAB, seed: i + seed, alpha: a * Math.sin(ph * Math.PI), hgt: .8 });
  }
}
function petals(t, t0, n, seed) {
  for (let i = 0; i < n; i++) {
    const st = t0 + hash(i * 2.3 + seed) * 6, a = t - st; if (a < 0) continue;
    const y = -40 + ((a * (120 + hash(i) * 80)) % 2000), x = hash(i * 5.1 + seed) * W + Math.sin(a * 1.6 + i) * 50;
    dyn.push({ x, y, ang: a * 2 + i, len: 22, wid: 15, c: hex(['#f08a1a', '#f8c024', '#e8384a', '#ffb02a'][i % 4]), c2: hex('#ffe080'), type: DAB, seed: i + seed, hgt: 1, alpha: .95 });
  }
}
function boy(t, o, x, y, s, { rot = 0, dip = 0, breathe = 1 } = {}) {
  const b = 1 + Math.sin(t * 2.2) * .006 * breathe;
  const M = mul(TR(x, y + dip), SC(s, s * b));
  plate(P.boyB, { ...o, M });
  plate(P.boyH, { ...o, M: mul(M, about(BOY.neck[0], BOY.neck[1], rot)) });
}
// Shiva's brows + third eye on the close-up plate: anger 0..1
function shivaBrows(anger, sad = 0) {
  const [hx, hy] = S.SF.head, s = S.SF.s;
  for (const sx of [-1, 1]) {
    const ox = sx * 66, oy = -26 - sad * 6, ix = sx * 12, iy = -30 + anger * 22 - sad * 10;
    const x0 = hx + ox * s, y0 = hy + oy * s, x1 = hx + ix * s, y1 = hy + iy * s;
    dyn.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, ang: Math.atan2(y1 - y0, x1 - x0), len: Math.hypot(x1 - x0, y1 - y0), wid: 9 * s, c: hex('#1a1a2c'), c2: hex('#34344c'), type: KNIFE, seed: 40 + sx, hgt: 1.2, taper: .5 });
  }
}
function thirdEye(a, col = '#ff5a2a') { const [hx, hy] = S.SF.head, s = S.SF.s; if (a <= 0) return; burst(hx, hy - 44 * s, 190 * a, col, a * .8, 7, 20); dyn.push({ x: hx, y: hy - 44 * s, ang: Math.PI / 2, len: 16 * s * (.6 + a * .5), wid: 5 * s * a, c: hex('#fff0c0'), type: DAB, seed: 3, hgt: 1.5 }); }

const POST = {
  face: { expo: 1.04, sat: 1.06, vig: .38, contrast: 1.04, lightCol: [1, .93, .8] },
  night: { expo: .98, sat: .95, vig: .42, contrast: 1.05, lightCol: [.82, .88, 1] },
  warm: { expo: 1.03, sat: 1.05, vig: .3, contrast: 1.03, lightCol: [1, .92, .78] },
  dusk: { expo: 1.02, sat: 1.02, vig: .3, contrast: 1.04, lightCol: [1, .9, .8] },
  storm: { expo: 1.0, sat: 1.04, vig: .45, contrast: 1.08, lightCol: [1, .8, .7] },
  grey: { expo: .9, sat: .85, vig: .45, contrast: 1.06, lift: [.02, .02, .03], spec: .22 },
  gold: { expo: 1.05, sat: 1.08, vig: .3, contrast: 1.03, lightCol: [1, .9, .72] },
};

// ================================================================ SHOTS
function shotFace(t, tr) {
  const z = lerp(1.0, 1.1, ss(t / T.cutKailash)), cam = camIn(540, lerp(960, 900, ss(t / T.cutKailash)), z);
  plate(P.face, { t, cam, grey: 0, ...tr, ...(t < .8 ? { appear: 0, appDur: .45, strokeDur: .2 } : {}) });
  dust(t, 40, [0, 400, W, 1900], '#ffd070', 1, .6); flush({ t, cam, grey: 0 });
  if (t > T.title) plate(P.title, { t, cam: { x: W / 2, y: H / 2, zoom: 1 }, M: TR(40, 110), grey: 0, appear: T.title, appDur: 1.3, strokeDur: .18, noUnder: true });
}
function shotKailash(t, tr) {
  const k = seg(t, T.cutKailash, T.cutChamber), cam = camIn(540, lerp(700, 1000, eio(k)), 1.14);
  plate(P.kai, { t, cam, grey: 0, ...tr });
  for (let i = 0; i < 46; i++) { const a = .5 + .5 * Math.sin(t * (2 + hash(i) * 3) + i * 4); dyn.push({ x: hash(i * 3.3) * W, y: hash(i * 7.1) * 900, ang: 0, len: 6 + a * 6, wid: 6 + a * 6, c: hex('#fff8e0'), type: DAB, seed: i, alpha: .4 + a * .6, hgt: .5 }); }
  flush({ t, cam, grey: 0 });
}
function shotChamber(t, tr) {
  const k = seg(t, T.cutChamber, T.cutDoor), cam = camIn(lerp(520, 640, eio(k)), lerp(1080, 1240, eio(k)), lerp(1.0, 1.28, eio(k)));
  const o = { t, cam, grey: 0 };
  plate(P.ch, { ...o, ...tr });
  flame(S.CH.lamp[0], S.CH.lamp[1] - 4, 1, t, 1); flush(o);
  // the paste rises from the bowl as gold and gathers where the boy will stand
  const [bx, by] = S.CH.boy, bowl = [S.CH.pv[0], S.CH.pv[1] - 310 * S.CH.pvS];
  for (let i = 0; i < 60; i++) {
    const st = T.form - .9 + hash(i * 1.7) * 1.6, a = (t - st) / 1.1; if (a < 0 || a > 1) continue;
    const u = eio(a), tx = bx + (hash(i * 4.1) - .5) * 160, ty = by - 60 - hash(i * 2.9) * 560;
    const x = lerp(bowl[0], tx, u), y = lerp(bowl[1], ty, u) - Math.sin(u * Math.PI) * 220;
    dyn.push({ x, y, ang: u * 3 + i, len: 18, wid: 14, c: hex(i % 3 ? '#ffc23a' : '#ffe28a'), type: DAB, seed: i, alpha: Math.sin(a * Math.PI), hgt: 1 });
  }
  flush(o);
  // the boy is laid in from the feet up
  if (t > T.form) {
    const M = mul(TR(bx, by), SC(S.CH.boyS));
    E.under(P.boyF.tex, P.boyF.w, P.boyF.h, { ...o, M: mul(M, TR(-P.boyF.ox, -P.boyF.oy)), alpha: seg(t, T.form + 1.2, T.form + 1.9) });
    E.draw(P.boyF.b, { ...o, M, appear: T.form, appDur: .3 });
  }
  // prana: a breath of gold light
  if (t > T.prana - .2) { const a = Math.exp(-Math.max(0, t - T.prana) * 1.4) * seg(t, T.prana - .2, T.prana + .1); burst(bx, by - 330, 420, '#ffd878', a * .85, 11, 30, t * .3); for (let i = 0; i < 24; i++) { const r = (t - T.prana) * (300 + hash(i) * 300), th = hash(i * 3.7) * 6.28; dyn.push({ x: bx + Math.cos(th) * r, y: by - 430 + Math.sin(th) * r * 1.3, ang: th, len: 20, wid: 10, c: hex('#fff2b0'), type: KNIFE, seed: i, alpha: a, hgt: 1 }); } flush(o); }
}
function shotDoor(t, tr) {
  const k = seg(t, T.cutDoor, T.cutArrive), cam = camIn(lerp(560, 640, eio(k)), lerp(1080, 1180, eio(k)), lerp(1.06, 1.22, eio(k)));
  const o = { t, cam, grey: 0 };
  plate(P.door, { ...o, ...tr });
  for (const x of S.DIYA_DOOR) flame(x, 1748, .8, t, x);
  flush(o);
  boy(t, o, S.DOOR.boy[0], S.DOOR.boy[1], S.DOOR.boyS, { rot: Math.sin(t * 1.1) * .02 });
}
function shotArrive(t, tr) {
  const k = seg(t, T.cutArrive, T.cutTwo), cam = camIn(540, 1000, lerp(1.0, 1.06, eio(k)));
  const o = { t, cam, grey: 0 };
  plate(P.door, { ...o, ...tr });
  for (const x of S.DIYA_DOOR) flame(x, 1748, .8, t, x);
  flush(o);
  // Shiva painted in by the knife, a cold wind of sparks ahead of him
  if (t > T.shivaIn - .5) {
    for (let i = 0; i < 50; i++) { const a = (t - T.shivaIn + .5 - hash(i) * .8) / 1.4; if (a < 0 || a > 1) continue; dyn.push({ x: -50 + a * 900 + hash(i * 3) * 120, y: 700 + hash(i * 5.3) * 1050 + Math.sin(a * 6 + i) * 40, ang: .1, len: 40, wid: 6, c: hex(i % 2 ? '#c8dcff' : '#ffffff'), type: KNIFE, seed: i, alpha: Math.sin(a * Math.PI) * .9, hgt: .6 }); }
    flush(o);
  }
  if (t > T.shivaIn) {
    const M = mul(TR(S.DOOR.shiva[0], S.DOOR.shiva[1]), SC(S.DOOR.shivaS));
    E.under(P.shiva.tex, P.shiva.w, P.shiva.h, { ...o, M: mul(M, TR(-P.shiva.ox, -P.shiva.oy)), alpha: seg(t, T.shivaIn + .8, T.shivaIn + 1.6) });
    E.draw(P.shiva.b, { ...o, M, appear: T.shivaIn, appDur: .22 });
  }
  // the boy turns his head to him
  boy(t, o, S.DOOR.boy[0], S.DOOR.boy[1], S.DOOR.boyS, { rot: -.08 * ss(seg(t, T.shivaIn + .8, T.shivaIn + 1.4)) });
}
function shotTwo(t, tr) {
  const k = seg(t, T.cutTwo, T.cutAnger), cam = camIn(lerp(520, 560, k), 1180, lerp(1.32, 1.42, eio(k)));
  const o = { t, cam, grey: 0 };
  plate(P.door, { ...o, ...tr });
  for (const x of S.DIYA_DOOR) flame(x, 1748, .8, t, x);
  flush(o);
  const sb = 1 + Math.sin(t * 1.6) * .004;
  plate(P.shiva, { ...o, M: mul(TR(S.DOOR.shiva[0], S.DOOR.shiva[1]), SC(S.DOOR.shivaS, S.DOOR.shivaS * sb)) });
  const sh = seg(t, T.shake, T.shake + 1.0), rot = -.06 + Math.sin(sh * Math.PI * 3) * .13 * Math.sin(sh * Math.PI);
  const plant = T.shake + 1.15, dip = t > plant - .15 ? 10 * Math.exp(-Math.max(0, t - plant) * 6) * ss(seg(t, plant - .15, plant)) : 0;
  boy(t, o, S.DOOR.boy[0], S.DOOR.boy[1], S.DOOR.boyS, { rot, dip });
  if (t > plant && t < plant + .7) { const a = (t - plant) / .7, sx = S.DOOR.boy[0] - 150 * S.DOOR.boyS, sy = S.DOOR.boy[1]; for (let i = 0; i < 14; i++) { const th = Math.PI * (1.05 + .9 * hash(i)), v = 160 + hash(i * 3) * 200; dyn.push({ x: sx + Math.cos(th) * v * a, y: sy + Math.sin(th) * v * a * .4, ang: th, len: 16, wid: 12, c: hex('#d8b890'), type: DAB, seed: i, alpha: 1 - a, hgt: .6 }); } flush(o); }
}
function shotAnger(t, tr) {
  const k = seg(t, T.cutAnger, T.flash), shake = t > T.flash - .5 ? (hash(Math.floor(t * 24)) - .5) * 14 * seg(t, T.flash - .5, T.flash) : 0;
  const cam = camIn(540 + shake, lerp(960, 900, eio(k)) + shake * .5, lerp(1.0, 1.2, eio(k)));
  const o = { t, cam, grey: 0 };
  plate(P.sface, { ...o, ...tr });
  const anger = ss(seg(t, T.cutAnger + .6, T.flash - 1.0));
  shivaBrows(anger); thirdEye(ss(seg(t, T.flash - 1.6, T.flash)) * 1.2);
  // a glint runs up the trishul
  const g = seg(t, T.flash - .9, T.flash - .2); if (g > 0 && g < 1) dyn.push({ x: lerp(880, 1000, g), y: lerp(1900, 300, g), ang: -1.49, len: 120, wid: 14, c: hex('#ffffff'), type: KNIFE, seed: 5, alpha: Math.sin(g * Math.PI), hgt: 1.4 });
  flush(o);
}
function shotFallen(t, tr) {
  const k = seg(t, T.cutFallen, T.cutGrief), cam = camIn(lerp(620, 600, k), 1200, lerp(1.3, 1.38, k));
  const o = { t, cam, grey: 1, reveal: NEVER };
  plate(P.door, { ...o, ...tr });
  // the staff lies on the step; a few marigolds knocked loose
  dyn.push({ x: 640, y: 1734, ang: -.04, len: 560, wid: 13, c: hex('#6a4020'), c2: hex('#8a5a30'), type: KNIFE, seed: 1, hgt: 1.1 });
  dyn.push({ x: 912, y: 1724, ang: 0, len: 22, wid: 26, c: hex('#f2b84a'), type: DAB, seed: 2, hgt: 1.2 });
  for (let i = 0; i < 9; i++) dyn.push({ x: 470 + hash(i * 3) * 380, y: 1750 + hash(i * 5) * 40, ang: i, len: 16, wid: 14, c: hex(i % 2 ? '#f08a1a' : '#f8c024'), type: DAB, seed: 10 + i, hgt: 1 });
  dust(t, 22, [300, 1300, 950, 1760], '#d0d0d8', 5, .4);
  flush(o);
}
function shotGrief(t, tr) {
  const k = seg(t, T.cutGrief, T.cutResolve), cam = camIn(540, lerp(1000, 940, eio(k)), lerp(1.04, 1.16, eio(k)));
  const o = { t, cam, grey: 1, reveal: 0, revDur: 0 };
  E.under(P.grief.tex, W, H, { t, cam, grey: 1, reveal: NEVER, alpha: 1 });
  E.draw(P.grief.b, { ...o, appear: tr.appear ?? -1e6, appDur: .14 });
  // a tear
  const tt = (t - T.cutGrief - 1.2) % 3.2; if (tt > 0) { const x = 540 - 30 * 4.2, y = 860 + 8 * 4.2 + ss(tt / 2.4) * 200; dyn.push({ x: x - 6, y, ang: Math.PI / 2, len: 26, wid: 18, c: [.92, .94, .98], type: DAB, seed: 4, alpha: .9 * (1 - seg(tt, 2.4, 3.0)), hgt: 1.6 }); flush({ t, cam, grey: 1, reveal: NEVER }); }
}
function shotResolve(t, tr) {
  const k = seg(t, T.cutResolve, T.cutGaj), cam = camIn(540, lerp(980, 920, eio(k)), lerp(1.05, 1.18, eio(k)));
  const o = { t, cam, grey: 1, reveal: NEVER };
  plate(P.sface, { ...o, ...tr });
  shivaBrows(0, .6 * (1 - ss(seg(t, L.n10.t + 1.2, L.n10.t + 2.2))));
  flush(o);
  thirdEye(ss(seg(t, L.n10.t + 1.6, L.n10.t + 2.6)) * .8, '#ffd060'); flush({ t, cam, grey: 0 });
}
const gajCam = t => {
  const z = key(t, [[T.cutGaj, 1.75], [T.colour + .4, 1.6], [T.cutEnd - .6, 1.0]]);
  return camIn(540, key(t, [[T.cutGaj, 690], [T.colour + .4, 700], [T.cutEnd - .6, 960]]), z);
};
function shotGaj(t, tr) {
  const cam = gajCam(t), [hx, hy] = S.GJ.head;
  const o = { t, cam, grey: 1, reveal: T.colour, revDur: .25 };
  E.under(P.gaj.tex, W, H, { t, cam, grey: 1, reveal: T.colour, revC: [hx, hy, 1300], alpha: tr.appear !== undefined ? seg(t, tr.appear + .3, tr.appear + .9) : 1 });
  E.draw(P.gaj.b, { ...o, appear: tr.appear ?? -1e6, appDur: .14 });
  // a shaft of light from above gathers on his head before the colour
  const beam = seg(t, T.cutGaj, T.colour) * (1 - seg(t, T.colour + .3, T.colour + 1.6));
  if (beam > 0) { for (let i = 0; i < 10; i++) dyn.push({ x: hx + (i - 4.5) * 26 + Math.sin(t * 2 + i) * 6, y: hy - 520, ang: Math.PI / 2 + (i - 4.5) * .03, len: 900, wid: 40 + hash(i) * 30, c: hex('#fff6d8'), type: BRUSH, seed: i, alpha: beam * .22, hgt: .1 }); flush({ t, cam, grey: 0 }); }
  if (t > T.colour - .1 && t < T.colour + 1.4) { const a = seg(t, T.colour - .1, T.colour + .1) * (1 - seg(t, T.colour + .2, T.colour + .9)); burst(hx, hy, 540, '#fff0b0', a * .6, 21, 34, t * .2); flush({ t, cam, grey: 0 }); }
  if (t > T.colour) { for (const [x, y] of S.DIYA_GAJ) flame(x, y - 4, 1, t, x); flush({ t, cam, grey: 0 }); }
  if (t > T.petals) { petals(t, T.petals, 40, 3); flush({ t, cam: { x: W / 2, y: H / 2, zoom: 1 }, grey: 0 }); }
}
function shotEnd(t, tr) {
  const cam = { x: W / 2, y: H / 2, zoom: 1 }, [hx, hy] = S.GJ.head;
  E.under(P.gaj.tex, W, H, { t, cam, grey: 0 });
  E.draw(P.gaj.b, { t, cam, grey: 0 });
  for (const [x, y] of S.DIYA_GAJ) flame(x, y - 4, 1, t, x);
  flush({ t, cam, grey: 0 });
  petals(t, T.petals, 40, 3); flush({ t, cam, grey: 0 });
  // a dark knife band, then the words
  const b = seg(t, T.cutEnd + .05, T.cutEnd + .5);
  for (let i = 0; i < 9; i++) { const u = clamp(b * 1.4 - i / 12); if (u <= 0) continue; dyn.push({ x: 540, y: 1380 + i * 56, ang: (hash(i) - .5) * .04, len: 1080 * u + 60, wid: 74, c: hex('#2a0e08'), c2: hex('#3e160c'), type: KNIFE, seed: 60 + i, alpha: .92, hgt: .7 }); }
  flush({ t, cam, grey: 0, run: .2 });
  plate(P.endT, { t, cam, M: TR(40, 1360), grey: 0, appear: T.cutEnd + .3, appDur: 1.0, strokeDur: .18, noUnder: true });
}

// [start, fn, paint-over duration (0 = hard cut), look]
const EDIT = [
  [0, shotFace, 0, 'face'], [T.cutKailash, shotKailash, .55, 'night'], [T.cutChamber, shotChamber, .55, 'warm'], [T.cutDoor, shotDoor, .5, 'dusk'],
  [T.cutArrive, shotArrive, 0, 'dusk'], [T.cutTwo, shotTwo, 0, 'dusk'], [T.cutAnger, shotAnger, .4, 'storm'], [T.cutFallen, shotFallen, 0, 'grey'],
  [T.cutGrief, shotGrief, .5, 'grey'], [T.cutResolve, shotResolve, .5, 'grey'], [T.cutGaj, shotGaj, .5, 'gold'], [T.cutEnd, shotEnd, 0, 'gold'],
];
function frame(t) {
  let i = 0; while (i < EDIT.length - 1 && t >= EDIT[i + 1][0]) i++;
  E.begin([.1, .06, .04]);
  const [t0, fn, d, look] = EDIT[i];
  const post = { ...POST[look] };
  if (d > 0 && t < t0 + d + .4 && i > 0) { EDIT[i - 1][1](t, {}); fn(t, { appear: t0, appDur: d }); }
  else fn(t, {});
  // the flash: anger turns to white light
  if (t > T.flash - .25 && t < T.cutFallen + .5) { const a = t < T.flash ? seg(t, T.flash - .25, T.flash) : 1 - seg(t, T.cutFallen, T.cutFallen + .5); post.expo = lerp(post.expo, 4.5, a); post.lift = [a * .8, a * .78, a * .7]; }
  // raking light as the colour returns, then it settles
  if (fn === shotGaj && t > T.colour - .2) { const k = ss(seg(t, T.colour, T.colour + 2.6)); post.light = [lerp(-.95, -.55, k), lerp(-.2, -.6, k), lerp(.2, .7, k)]; post.norm = lerp(7.5, 3.4, k); post.expo = lerp(1.18, 1.05, k); post.spec = .3; }
  if (fn === shotGaj && t < T.colour) post.sat = .85;
  // the light goes out
  if (t > T.out) post.expo *= 1 - .9 * ss(seg(t, T.out, DUR));
  E.finish(post);
  // subtitles (the last line is painted, not captioned)
  let s = '';
  for (const [id, l] of Object.entries(L)) if (id !== 'n14' && t >= l.t - .1 && t < l.t + l.d + .3) s = l.text;
  if (new URLSearchParams(location.search).get('nosubs')) s = '';
  if (sub.textContent !== s) sub.textContent = s;
}
