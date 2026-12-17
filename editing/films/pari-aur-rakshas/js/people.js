// The cast of "परी और राक्षस", drawn with the mid-century engine: geometric 1950s people, held bodies,
// only arms, hands, eyes and mouths animate. Units: feet at (0,0), hair top ≈ -570; 'q' faces +x (dir mirrors).
import { PAL, shape, ink, ellipse, spline, xform, move, rrect, rect, TAU, clamp, lerp, starPts, sparkle, reg, path, hash } from './engine/toon.js';
import { armJoints, drawHand } from './engine/chars.js';

export const C = {
  bg1: '#5E7391', bg1D: '#465872',            // street night (slate blue)
  hall: '#E07A5F', hallD: '#C25E45',           // party hall (coral)
  sky: '#2F6F73', skyD: '#1F4E52',            // balcony (deep teal)
  door: '#E3B04B', doorD: '#C08E2A',           // doorway (mustard)
  plum: '#5A3F5E', plumD: '#3F2B43',           // auto stand (plum night)
  shawl: '#8C4A7A', shawlD: '#6A3459',         // the travelling colour
  white: '#FBF6EA', paper: '#F4EAD5', ink: PAL.ink,
};
const CAST = {
  meera: { skin: '#E8B48C', skinD: '#D29872', hair: '#2E1C18', dress: '#FBF6EA', dressD: '#E2D8C4', trim: '#7F9CC0', shoe: '#7F9CC0', style: 'braid', wings: true },
  tanya: { skin: '#E0A47A', skinD: '#C98A62', hair: '#3A2621', dress: '#D9483A', dressD: '#B0352A', trim: '#E8B43A', shoe: PAL.ink, style: 'bob', ears: true },
  kabir: { skin: '#C68A62', skinD: '#AD7350', hair: '#1E1612', dress: '#34303C', dressD: '#24212A', trim: '#E8B43A', shoe: PAL.ink, style: 'short', horns: true, kurta: true },
};

function sleeve(ctx, J, seed, col, colD) {
  const P = spline([J.sh, [(J.sh[0] + J.el[0]) / 2, (J.sh[1] + J.el[1]) / 2], J.el, [(J.el[0] + J.ha[0]) / 2, (J.el[1] + J.ha[1]) / 2], J.ha], false, 6);
  ink(ctx, P, 26, { seed, taper: false, wob: 0.08 });
  const o = reg(seed, 1);
  ink(ctx, move(P, o[0] * 0.6, o[1] * 0.6), 17, { seed: seed + 1, taper: false, wob: 0.05, color: col });
  const a = J.a2, cx = J.ha[0] - Math.cos(a) * 8, cy = J.ha[1] - Math.sin(a) * 8;
  ink(ctx, [[cx + Math.cos(a + 1.57) * 12, cy + Math.sin(a + 1.57) * 12], [cx - Math.cos(a + 1.57) * 12, cy - Math.sin(a + 1.57) * 12]], 3, { seed: seed + 2, taper: false, color: colD });
}
function drawArm(ctx, P, K, which, seed) {
  const J = armJoints(P, which);
  sleeve(ctx, J, seed, K.dress, K.dressD);
  const hk = P[which === 'F' ? 'handF' : 'handB'] || 'open';
  drawHand(ctx, J.ha[0], J.ha[1], J.a2, hk, which === 'F' ? -1 : 1, 1, K.skin);
  const pr = P.prop && (P.prop.hand || 'F') === which ? P.prop : null;
  if (pr) drawProp(ctx, pr, J);
  return J;
}
function drawProp(ctx, pr, J) {
  const [hx, hy] = J.ha;
  if (pr.kind === 'glass') {                       // a glass of nimbu paani
    ctx.save(); ctx.translate(hx + 14, hy - 26);
    shape(ctx, [[-17, -34], [17, -34], [13, 30], [-13, 30]], { fill: '#F3E39A', line: 3, seed: 170, grain: 0.1 });
    shape(ctx, [[-17, -34], [17, -34], [16, -22], [-16, -22]], { fill: C.white, line: 0, seed: 171, grain: 0, alpha: 0.7 });
    shape(ctx, ellipse(8, -36, 8, 8, 12), { fill: '#A7AE5B', line: 2.4, seed: 172, grain: 0 });
    ctx.restore();
  }
}

// wings: two pale teardrops with polka dots behind the shoulders (flap = small rotation)
function wings(ctx, P, t) {
  const fl = Math.sin(t * 9) * 0.06 * (P.flap ?? 0);
  const front = P.view === 'front';
  const W = (sx, rot, seed) => {
    const pts = xform(spline([[0, 0], [60, -90], [150, -150], [190, -90], [140, -10], [60, 30]], true, 8), sx * 10, -360, rot, sx === 1 ? 1 : -1, 1);
    const pp = sx === 1 ? pts : pts.map(([x, y]) => [x, y]);
    shape(ctx, pp, { fill: '#C9D8EA', line: 3.4, seed, grain: 0.15, breaks: 0.25, alpha: 0.95 });
    for (let i = 0; i < 4; i++) { const q = xform([[70 + i * 24, -60 - (i % 2) * 40]], sx * 10, -360, rot, sx === 1 ? 1 : -1, 1)[0]; sparkle(ctx, q[0], q[1], 9, { fill: C.white }); }
  };
  if (front) { W(1, -0.25 + fl, 140); W(-1, 0.25 - fl, 141); }
  else { W(-1, 0.35 - fl, 140); W(-1, 0.05 + fl, 141); }
}

export function person(ctx, who, P, t = 0) {
  const K = CAST[who], view = P.view || 'q', front = view === 'front';
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale((P.s ?? 1) * (P.dir ?? 1), P.s ?? 1);
  if (P.shadow !== false) { ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(6, 2, 90, 11, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  if (K.wings) wings(ctx, P, t);
  if (K.kurta && P.shawlOn !== false) {          // the shawl's back drape hangs behind
    shape(ctx, spline([[-40, -392], [30, -396], [44, -230], [-50, -222]], true, 5), { fill: C.shawlD, line: 3.4, seed: 150, grain: 0.3, breaks: 0.2 });
  }
  if (view !== 'back') drawArm(ctx, P, K, 'B', 70);
  // legs + shoes
  const legTop = K.kurta ? -200 : -170;
  const legs = front ? [[-30, -8], [8, 30]] : [[-26, 2], [8, 36]];
  legs.forEach(([a, b], i) => {
    const pts = [[a, legTop], [b, legTop], [b - 4, -26], [a + 4, -26]];
    shape(ctx, pts, { fill: K.kurta ? '#4A4452' : K.skin, line: 3.6, seed: 42 + i, grain: 0.25, breaks: 0.15 });
    const fx = (a + b) / 2, sh = front ? ellipse(fx, -9, 18, 9, 16) : spline([[fx - 16, -14], [fx + 6, -17], [fx + 28, -8], [fx + 24, 0], [fx - 16, 0]], true, 4);
    shape(ctx, sh, { fill: K.shoe, line: 2.6, seed: 46 + i, grain: 0 });
  });
  // body: bodice + flared skirt, or a long kurta
  if (K.kurta) {
    const kur = spline([[-54, -384], [-42, -400], [42, -400], [54, -384], [52, -300], [62, -196], [-60, -196], [-52, -300]], true, 6);
    shape(ctx, kur, { fill: K.dress, line: 4.2, seed: 50, grain: 0.35, breaks: 0.2, shade: front ? null : [{ pts: [[24, -400], [80, -400], [80, -190], [30, -190]], color: K.dressD, alpha: 0.7 }] });
    ink(ctx, [[0, -398], [0, -330]], 2.6, { seed: 55, color: K.trim, taper: false });
    for (let i = 0; i < 3; i++) shape(ctx, ellipse(6, -386 + i * 20, 3.5, 3.5, 8), { fill: K.trim, line: 0, grain: 0, off: [0, 0] });
  } else {
    const skirt = spline([[-44, -300], [44, -300], [92, -168], [-92, -168]], true, 4);
    shape(ctx, skirt, { fill: K.dress, line: 4, seed: 51, grain: 0.3, breaks: 0.18, shade: front ? null : [{ pts: [[30, -310], [110, -310], [110, -160], [50, -160]], color: K.dressD, alpha: 0.7 }] });
    const bod = spline([[-46, -384], [-36, -402], [36, -402], [46, -384], [42, -300], [-42, -300]], true, 6);
    shape(ctx, bod, { fill: K.dress, line: 4, seed: 50, grain: 0.3, breaks: 0.2 });
    shape(ctx, rrect(-44, -312, 88, 16, 6), { fill: K.trim, line: 2.8, seed: 52, grain: 0.2, breaks: 0.3 });
    if (who === 'meera') for (let i = 0; i < 5; i++) sparkle(ctx, -60 + i * 30, -210 + (i % 2) * 22, 7, { fill: '#B5C8DE' });
  }
  // neck
  shape(ctx, rect(-12, -424, 24, 30), { fill: K.skin, line: 0, seed: 53, grain: 0 });
  // the shawl: on Kabir across one shoulder; on Meera (after the hand-over) round both shoulders
  if ((K.kurta && P.shawlOn !== false) || P.shawl) {
    const band = spline(P.shawl ? [[-58, -380], [-20, -404], [20, -404], [58, -380], [50, -340], [0, -356], [-50, -340]] : [[-50, -396], [-10, -404], [56, -300], [40, -270], [-36, -380]], true, 6);
    shape(ctx, band, { fill: C.shawl, line: 3.6, seed: 154, grain: 0.35, breaks: 0.2 });
    if (P.shawl) shape(ctx, spline([[24, -350], [56, -360], [62, -250], [36, -244]], true, 5), { fill: C.shawl, line: 3.2, seed: 155, grain: 0.35, breaks: 0.2 });
    ink(ctx, P.shawl ? [[-40, -366], [40, -366]] : [[-20, -390], [44, -296]], 2, { seed: 156, color: C.shawlD, taper: false });
  }
  head(ctx, K, P, view, t);
  if (view === 'back') drawArm(ctx, P, K, 'B', 70);
  drawArm(ctx, P, K, 'F', 60);
  ctx.restore();
}

// ---------------------------------------------------------------- heads
function head(ctx, K, P, view, t) {
  const face = P.face || 'neutral', blink = P.blink ?? 0, look = P.look || [0, 0];
  const talking = P.talk && hash(Math.floor(t * 9), 3) > 0.35;
  const front = view === 'front';
  // back hair (braid / bob mass) first
  if (K.style === 'braid') {
    const bx = front ? 52 : -46, by0 = -470;
    for (let i = 0; i < 6; i++) shape(ctx, ellipse(bx + (front ? 4 : -6) * i, by0 + i * 34, 17 - i, 20, 14), { fill: K.hair, line: 2.6, seed: 120 + i, grain: 0.2, breaks: 0.3 });
    shape(ctx, ellipse(bx + (front ? 24 : -36), by0 + 6 * 34 - 6, 9, 9, 10), { fill: K.trim, line: 2, seed: 127, grain: 0 });
  }
  if (K.style === 'bob' && front) shape(ctx, spline([[-64, -524], [0, -566], [64, -524], [70, -454], [92, -432], [70, -426], [0, -440], [-70, -426], [-92, -432], [-70, -454]], true, 6), { fill: K.hair, line: 0, seed: 60, grain: 0.3 });
  if (K.style === 'bob' && !front) shape(ctx, spline([[-8, -566], [-54, -546], [-74, -500], [-72, -452], [-90, -432], [-74, -424], [-50, -440], [-36, -490], [-8, -514], [28, -516], [54, -512], [60, -530], [34, -560]], true, 6), { fill: K.hair, line: 0, seed: 65, grain: 0.3 });
  if (K.ears) [-1, 1].forEach((s, i) => { const x = front ? s * 40 : -14 + s * 34; shape(ctx, [[x - 22, -540], [x + 4, -604], [x + 24, -536]], { fill: PAL.ink, line: 0, seed: 160 + i, grain: 0.1 }); shape(ctx, [[x - 10, -544], [x + 4, -584], [x + 14, -542]], { fill: '#F0B4A8', line: 0, seed: 162 + i, grain: 0 }); });
  if (K.horns) [-1, 1].forEach((s, i) => { const x = front ? s * 34 : -4 + s * 30; shape(ctx, [[x - 13, -538], [x - 6 + s * 4, -566], [x + s * 10, -592], [x + 4 + s * 8, -560], [x + 13, -538]], { fill: K.trim, line: 3, seed: 164 + i, grain: 0.15, breaks: 0 }); });
  let E, M, Ck;
  if (front) {
    shape(ctx, ellipse(0, -478, 54, 64, 36), { fill: K.skin, line: 4, seed: 61, grain: 0.15, breaks: 0.25 });
    if (K.style === 'bob') shape(ctx, spline([[-58, -500], [-44, -548], [16, -560], [60, -508], [30, -518], [-6, -510], [-32, -518]], true, 6), { fill: K.hair, line: 0, seed: 62, grain: 0.3 });
    if (K.style === 'braid') shape(ctx, spline([[-60, -490], [-50, -540], [0, -556], [50, -540], [60, -490], [40, -512], [6, -526], [-10, -506], [-36, -518]], true, 6), { fill: K.hair, line: 0, seed: 62, grain: 0.3 });
    if (K.style === 'short') shape(ctx, spline([[-56, -496], [-50, -540], [0, -558], [50, -540], [56, -496], [36, -522], [0, -528], [-36, -522]], true, 6), { fill: K.hair, line: 0, seed: 62, grain: 0.3 });
    E = [[-21, -484], [21, -484]]; M = [0, -436]; Ck = [[-34, -458], [34, -458]];
    ink(ctx, spline([[2, -482], [-7, -458], [5, -455]], false, 4), 3.4, { seed: 64 });
  } else {
    const chain = [[52, -488], [50, -512], [34, -538], [-6, -552], [-44, -536], [-60, -496], [-56, -454], [-38, -424], [-8, -410], [22, -412], [38, -424], [44, -442], [52, -458]];
    shape(ctx, [...spline(chain, false, 6), [70, -468]], { fill: K.skin, line: 4, seed: 66, grain: 0.15, breaks: 0.12 });
    const cap = K.style === 'short' ? [[-58, -486], [-50, -530], [-6, -560], [40, -548], [56, -516], [30, -524], [0, -520], [-30, -506]]
      : K.style === 'braid' ? [[-62, -470], [-52, -530], [-6, -562], [44, -550], [58, -520], [34, -522], [2, -514], [-28, -496], [-40, -470]]
      : [[-44, -522], [-12, -562], [40, -552], [58, -522], [40, -514], [8, -512], [-20, -506]];
    shape(ctx, spline(cap, true, 6), { fill: K.hair, line: 0, seed: 68, grain: 0.3 });
    E = [[6, -490], [38, -493]]; M = [28, -432]; Ck = [[-14, -458]];
  }
  E.forEach(([x, y], i) => eye(ctx, x + look[0], y + look[1], face, blink, i, !front && i === 1 ? 0.78 : 1));
  mouth(ctx, M[0], M[1], talking ? 'talk' : face);
  Ck.forEach(([x, y], i) => shape(ctx, ellipse(x, y, 11, 7.5, 14), { fill: '#E89A88', line: 0, grain: 0, seed: 101 + i, alpha: face === 'shy' || face === 'happy' ? 1 : 0.7 }));
  if (P.shiver) for (let i = 0; i < 3; i++) ink(ctx, [[M[0] - 10 + i * 8, M[1] + 2], [M[0] - 6 + i * 8, M[1] + 8]], 2, { seed: 190 + i });
}
function eye(ctx, x, y, face, blink, i, sx = 1) {
  if (face === 'happy' || blink > 0.5 || (face === 'wink' && i === 0) || face === 'shy') {
    const up = face === 'happy' || face === 'wink';
    ink(ctx, up ? [[x - 8 * sx, y + 3], [x, y - 5], [x + 8 * sx, y + 3]] : face === 'shy' ? [[x - 8 * sx, y - 1], [x, y + 4], [x + 8 * sx, y - 1]] : [[x - 8 * sx, y], [x + 8 * sx, y]], 4, { seed: 80 + i, taper: false });
  } else {
    const r = face === 'wow' ? 8.5 : 6.8;
    shape(ctx, ellipse(x, y, r * 0.8 * sx, r * 1.3, 14), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] });
    shape(ctx, ellipse(x + 1.5, y - 3.5, 2.2, 2.6, 8), { fill: PAL.white, line: 0, grain: 0, off: [0, 0] });
  }
  const sad = face === 'sad';
  const by = face === 'wow' ? y - 25 : y - 19, tilt = sad ? (i ? 4 : -4) : 0;
  ink(ctx, [[x - 9 * sx, by - tilt], [x + 9 * sx, by + tilt - 2]], 3.4, { seed: 90 + i, taper: true });
}
function mouth(ctx, x, y, face) {
  const red = '#B8452B';
  if (face === 'happy' || face === 'wink') shape(ctx, spline([[x - 16, y - 6], [x + 12, y - 8], [x + 4, y + 11], [x - 10, y + 9]], true, 6), { fill: red, line: 3.2, seed: 95, grain: 0, breaks: 0 });
  else if (face === 'wow') shape(ctx, ellipse(x - 2, y + 2, 7, 10, 16), { fill: red, line: 3.2, seed: 96, grain: 0, breaks: 0 });
  else if (face === 'talk') shape(ctx, ellipse(x - 2, y + 1, 9, 6.5, 16), { fill: red, line: 3, seed: 97, grain: 0, breaks: 0 });
  else if (face === 'sad') ink(ctx, spline([[x - 11, y + 4], [x - 1, y - 2], [x + 9, y + 4]], false, 5), 3.4, { seed: 98 });
  else ink(ctx, spline([[x - 12, y - 2], [x - 1, y + 4], [x + 9, y - 3]], false, 5), 3.4, { seed: 100 });
}
