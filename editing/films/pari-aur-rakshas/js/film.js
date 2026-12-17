// "परी और राक्षस": five colour-plane rooms, held bodies, iris and colour-block transitions.
import { setClock, PAL, shape, ink, ellipse, spline, rect, rrect, TAU, clamp, lerp, seg, ss, eio, back, star, sparkle, rays, text, fit, measure, paperFinish, hash, kidney } from './engine/toon.js';
import { person, C } from './people.js';

const TL = window.TL, W = 1080, H = 1920, FLOOR = 1500;
export const DUR = TL.dur, EV = [];
const B = TL.beats, SH = Object.fromEntries(TL.shots.map(s => [s.id, s])), LN = Object.fromEntries(TL.lines.map(l => [l.id, l]));
const speaking = (who, t) => TL.lines.some(l => l.who === who && t >= l.t0 && t < l.t1 - 0.05);
const blinkAt = (t, k) => ((t + k * 1.37) % 3.3) < 0.12 ? 1 : 0;
const pop = (t, t0, d = 0.28) => back(seg(t, t0, t0 + d), 1.9);
const twos = t => Math.floor(t * 12) / 12;
function P(who, t, o) { return { talk: speaking(who, t), blink: blinkAt(t, who.length), ...o }; }
function cam(ctx, c) { ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.cx, -c.cy); }
const head = (x, s) => [x, FLOOR - 480 * s];          // a person's head centre in world space

// ---------------------------------------------------------------- grounds
function ground(ctx, col, colD, horizon = FLOOR) {
  ctx.fillStyle = col; ctx.fillRect(-1500, -1500, W + 3000, H + 3000);
  shape(ctx, rect(-1500, horizon, W + 3000, 1600), { fill: colD, line: 0, off: [0, 0], grain: 0.25 });
  for (let i = 0; i < 6; i++) ink(ctx, [[-200 + i * 260, horizon], [-60 + i * 260, horizon]], 4, { seed: 300 + i, taper: false, wob: 0.2 });
}
function street(ctx, t) {
  ground(ctx, C.bg1, C.bg1D);
  shape(ctx, ellipse(860, 360, 80, 80, 40), { fill: C.paper, line: 3.5, seed: 310, grain: 0.2 });
  shape(ctx, ellipse(890, 340, 70, 70, 40), { fill: C.bg1, line: 0, seed: 311, grain: 0, off: [0, 0] });
  for (let i = 0; i < 9; i++) sparkle(ctx, 80 + hash(i, 1) * 920, 140 + hash(i, 2) * 520, 10 + 6 * Math.sin(twos(t) * 2 + i), { fill: C.paper, alpha: 0.85 });
  [[60, 900, 260, 600], [300, 1040, 180, 460], [760, 980, 300, 520]].forEach(([x, y, w, h], i) => {
    shape(ctx, rect(x, y, w, h), { fill: '#4C5E7A', line: 0, seed: 320 + i, grain: 0.3, off: [0, 0] });
    for (let k = 0; k < 4; k++) shape(ctx, rect(x + 30 + (k % 2) * (w / 2 - 10), y + 50 + Math.floor(k / 2) * 120, 44, 60), { fill: k === (i + 1) % 4 ? '#E8C46A' : '#3E4E68', line: 2.5, seed: 330 + i * 4 + k, grain: 0.1 });
  });
  shape(ctx, rect(140, 700, 16, 800), { fill: PAL.ink, line: 0, seed: 340, off: [0, 0], grain: 0 });
  rays(ctx, 148, 700, 24, 210, 'rgba(243,211,127,0.18)', { rot: 0.1 });
  shape(ctx, [[110, 700], [186, 700], [168, 650], [128, 650]], { fill: '#E8B43A', line: 3, seed: 341, grain: 0.2 });
}
function hall(ctx, t) {
  ground(ctx, C.hall, C.hallD, 1460);
  for (let i = 0; i < 3; i++) { const x = 160 + i * 380, r = 0.4 * Math.sin(twos(t) * 0.8 + i); rays(ctx, x, 260, 26, 520, ['rgba(255,240,200,0.16)', 'rgba(232,180,58,0.2)', 'rgba(127,156,192,0.2)'][i], { rot: r }); star(ctx, x, 260, 46, { n: 12, inner: 0.5, fill: ['#FBF6EA', '#E8B43A', '#8ACFC6'][i], line: 3, rot: twos(t) * 0.6 }); }
  for (let i = 0; i < 40; i++) shape(ctx, ellipse(hash(i, 5) * W, 120 + hash(i, 6) * 900, 7, 7, 8), { fill: ['#FBF6EA', '#E8B43A', '#3FA7A0', '#6E4A6B'][i % 4], line: 0, seed: 400 + i, grain: 0 });
}
function crowd(ctx, t, y0 = 1300, k = 1) {      // the party as coloured bean silhouettes that bob on twos
  for (let i = 0; i < 11; i++) {
    const x = 40 + i * 100 + (i % 2) * 30, bob = Math.sin(twos(t) * 6 + i * 1.7) * 8, s = (0.75 + hash(i, 8) * 0.2) * k, y = y0 + (i % 2) * 40;
    const col = ['#B8452B', '#6E4A6B', '#257A74', '#C08A1E', '#5B789E'][i % 5];
    shape(ctx, spline([[x - 46 * s, y], [x - 40 * s, y - 220 * s + bob], [x + 40 * s, y - 220 * s + bob], [x + 46 * s, y]], true, 6), { fill: col, line: 0, seed: 450 + i, grain: 0.3 });
    shape(ctx, ellipse(x, y - 270 * s + bob, 40 * s, 46 * s, 20), { fill: col, line: 0, seed: 470 + i, grain: 0.3 });
  }
}
function balcony(ctx, t, rail = true) {
  ground(ctx, C.sky, C.skyD, 1500);
  for (let i = 0; i < 14; i++) sparkle(ctx, 40 + hash(i, 11) * 1000, 120 + hash(i, 12) * 560, 8 + 5 * Math.sin(twos(t) * 3 + i * 2), { fill: C.paper, alpha: 0.9 });
  shape(ctx, ellipse(200, 330, 60, 60, 36), { fill: C.paper, line: 3.5, seed: 500, grain: 0.2 });
  for (let i = 0; i < 12; i++) { const x = -40 + i * 100, h = 180 + hash(i, 13) * 360, y = 1180 - h;
    shape(ctx, rect(x, y, 92, h + 40), { fill: i % 2 ? '#24585C' : '#1C484C', line: 0, seed: 510 + i, grain: 0.25, off: [0, 0] });
    for (let k = 0; k < 6; k++) { const on = hash(i, k) > 0.45 + 0.25 * Math.sin(twos(t) * 0.7 + i + k); if (on) shape(ctx, rect(x + 14 + (k % 2) * 38, y + 26 + Math.floor(k / 2) * 52, 22, 28), { fill: k % 3 ? '#F3D37F' : '#F0917A', line: 0, seed: 530 + i * 6 + k, grain: 0 }); } }
  if (rail) { shape(ctx, rect(-200, 1150, W + 400, 26), { fill: '#8C6A4A', line: 3.5, seed: 590, grain: 0.3 });
    for (let i = 0; i < 16; i++) shape(ctx, rect(-30 + i * 80, 1176, 16, 324), { fill: '#7A5A3E', line: 2.6, seed: 600 + i, grain: 0.2 }); }
}
function doorway(ctx, t) {
  ground(ctx, C.door, C.doorD);
  shape(ctx, rect(330, 520, 420, 980), { fill: '#B8452B', line: 5, seed: 700, grain: 0.3 });
  shape(ctx, rect(370, 560, 340, 940), { fill: '#F3D37F', line: 3, seed: 701, grain: 0.2 });
  rays(ctx, 540, 900, 22, 600, 'rgba(255,248,220,0.25)', { rot: 0.2 });
  crowd(ctx, t, 1300, 0.55);
}
function autoStand(ctx, t, scroll = 0) {
  ground(ctx, C.plum, C.plumD);
  for (let i = 0; i < 12; i++) sparkle(ctx, 60 + hash(i, 21) * 960, 120 + hash(i, 22) * 500, 9 + 5 * Math.sin(twos(t) * 2 + i), { fill: C.paper, alpha: 0.8 });
  for (let i = -1; i < 4; i++) { const x = ((i * 520 - scroll) % 2080 + 2080) % 2080 - 300;
    shape(ctx, rect(x, 760, 14, 740), { fill: PAL.ink, line: 0, seed: 800 + i, off: [0, 0], grain: 0 });
    rays(ctx, x + 7, 760, 20, 240, 'rgba(243,211,127,0.16)');
    shape(ctx, ellipse(x + 7, 752, 30, 18, 16), { fill: '#E8B43A', line: 3, seed: 810 + i, grain: 0.1 }); }
}
// the auto-rickshaw: a mustard-and-olive three-wheeler, seen from the side, facing right
function auto(ctx, x, y, s = 1, t = 0, rider = null) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const shake = Math.sin(twos(t) * 40) * 2;
  ctx.translate(0, shake);
  shape(ctx, spline([[-250, -60], [-250, -330], [-170, -400], [150, -400], [210, -330], [240, -120], [250, -60]], true, 6), { fill: '#4F5A2E', line: 4.5, seed: 850, grain: 0.3 });
  shape(ctx, spline([[-240, -60], [-240, -230], [230, -230], [250, -60]], true, 4), { fill: '#E8B43A', line: 4, seed: 851, grain: 0.3, shade: [{ pts: [[-240, -110], [260, -110], [260, -60], [-240, -60]], color: '#C08A1E' }] });
  shape(ctx, spline([[-210, -230], [-210, -360], [-150, -370], [-40, -370], [-40, -230]], true, 4), { fill: C.plumD, line: 3, seed: 852, grain: 0.2 });
  if (rider) { ctx.save(); ctx.beginPath(); ctx.rect(-210, -372, 170, 142); ctx.clip(); rider(ctx); ctx.restore(); }
  shape(ctx, spline([[40, -230], [40, -360], [160, -360], [200, -300], [210, -230]], true, 4), { fill: '#BFD3DC', line: 3, seed: 853, grain: 0.15, alpha: 0.85 });
  [-160, 190].forEach((wx, i) => { shape(ctx, ellipse(wx, -50, 52, 52, 28), { fill: PAL.ink, line: 0, seed: 860 + i, grain: 0, off: [0, 0] }); shape(ctx, ellipse(wx, -50, 20, 20, 16), { fill: '#C9CFCB', line: 2, seed: 862 + i, grain: 0 }); });
  shape(ctx, ellipse(246, -170, 14, 14, 12), { fill: '#FBF6EA', line: 2.4, seed: 864, grain: 0 });
  ctx.restore();
}
function bubble(ctx, t, t0, x, y, r, draw) {
  const k = pop(t, t0, 0.32); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  shape(ctx, ellipse(0, 0, r, r * 0.9, 40), { fill: C.paper, line: 4, seed: 900 + t0 | 0, grain: 0.15, breaks: 0.15 });
  draw(ctx, r); ctx.restore();
}
const mountain = (ctx, r) => { shape(ctx, [[-r * 0.7, r * 0.4], [-r * 0.15, -r * 0.5], [r * 0.15, -r * 0.1], [r * 0.35, -r * 0.4], [r * 0.75, r * 0.4]], { fill: '#5B789E', line: 3.5, seed: 920, grain: 0.2 }); shape(ctx, [[-r * 0.3, -r * 0.27], [-r * 0.15, -r * 0.5], [0, -r * 0.27]], { fill: C.white, line: 0, seed: 921, grain: 0 }); };
const book = (ctx, r) => { shape(ctx, [[-r * 0.6, -r * 0.35], [0, -r * 0.25], [0, r * 0.45], [-r * 0.6, r * 0.35]], { fill: '#B8452B', line: 3.5, seed: 922, grain: 0.2 }); shape(ctx, [[r * 0.6, -r * 0.35], [0, -r * 0.25], [0, r * 0.45], [r * 0.6, r * 0.35]], { fill: '#D9483A', line: 3.5, seed: 923, grain: 0.2 }); };
const cup = (ctx, r) => { shape(ctx, [[-r * 0.4, -r * 0.2], [r * 0.4, -r * 0.2], [r * 0.3, r * 0.45], [-r * 0.3, r * 0.45]], { fill: '#E8B43A', line: 3.5, seed: 924, grain: 0.2 }); ink(ctx, ellipse(r * 0.48, r * 0.1, r * 0.14, r * 0.17, 16), 3.5, { closed: true, seed: 925 }); for (let i = 0; i < 4; i++) shape(ctx, ellipse(-r * 0.5 + i * r * 0.32, -r * 0.62 + (i % 2) * 10, 5, 8, 8), { fill: '#5B789E', line: 0, seed: 926 + i, grain: 0 }); for (let i = 0; i < 2; i++) ink(ctx, [[-r * 0.1 + i * r * 0.2, -r * 0.3], [r * 0.02 + i * r * 0.2, -r * 0.48]], 2.6, { seed: 930 + i }); };
const ganga = (ctx, r) => { mountain(ctx, r * 0.8); for (let i = 0; i < 3; i++) ink(ctx, spline([[-r * 0.7, r * (0.45 + i * 0.12)], [-r * 0.3, r * (0.38 + i * 0.12)], [r * 0.1, r * (0.47 + i * 0.12)], [r * 0.6, r * (0.4 + i * 0.12)]], false, 6), 5, { seed: 940 + i, color: '#3FA7A0', taper: false }); };

// ---------------------------------------------------------------- shots
const S1 = 1.45;
function shotDraw(ctx, sh, t) {
  const u = clamp((t - sh.t0) / (sh.t1 - sh.t0));
  ctx.save();
  let c = { cx: W / 2, cy: H / 2, z: 1 }, focus = [W / 2, H / 2];
  const id = sh.id;
  if (id === 'two' || id === 'wink') {
    const mX = 360, tX = 720;
    c = id === 'two' ? { cx: 540, cy: lerp(960, 990, ss(u)), z: lerp(1.0, 1.06, ss(u)) } : { cx: tX - 20, cy: head(tX, S1)[1] + 90, z: 1.75 };
    cam(ctx, c); street(ctx, t);
    const fix = speaking('meera', t) && t < LN.s1a.t1;
    person(ctx, 'meera', P('meera', t, { x: mX, y: FLOOR, s: S1, dir: 1, view: 'q', face: t < LN.s1b.t0 ? 'sad' : t < LN.s1c.t0 ? 'shy' : 'neutral', flap: fix ? 1 : 0.2,
      armB: fix ? { a1: -2.4 + 0.15 * Math.sin(twos(t) * 8), a2: -2.9 } : undefined, handB: fix ? 'grip' : 'open' }), t);
    const wk = t > B.wink && t < B.wink + 1.1;
    person(ctx, 'tanya', P('tanya', t, { x: tX, y: FLOOR, s: S1, dir: -1, view: 'q', face: wk ? 'wink' : 'happy', armF: t > LN.s1b.t0 && t < LN.s1b.t1 ? { a1: 0.2, a2: -0.4 } : undefined, handF: 'point' }), t);
    if (wk) { const k = pop(t, B.wink, 0.25); sparkle(ctx, tX - 100, head(tX, S1)[1] - 70, 34 * k, { fill: C.white, rot: twos(t) }); }
    focus = [tX, head(tX, S1)[1]];
  } else if (id === 'wide' || id === 'meet' || id === 'meera' || id === 'talk') {
    const mX = 330, kX = id === 'wide' ? 860 : lerp(1250, 720, eio(seg(t, SH.meet.t0, SH.meet.t0 + 1.3)));
    const s = id === 'wide' ? 1.0 : S1, wide = id === 'wide';
    if (wide) c = { cx: 540, cy: 960, z: lerp(1.0, 1.04, u) };
    else if (id === 'meera') c = { cx: mX + 40, cy: head(mX, S1)[1] + 120, z: 1.7 };
    else c = { cx: 540, cy: 990, z: id === 'talk' ? lerp(1.04, 1.1, u) : 1.04 };
    cam(ctx, c); hall(ctx, t); crowd(ctx, t, 1330, wide ? 0.9 : 1.1);
    const walk = !wide && t < SH.meet.t0 + 1.3;
    const smile = t > B.smile;
    const mx = wide ? 200 : mX;
    person(ctx, 'meera', P('meera', t, { x: mx, y: FLOOR, s, dir: 1, view: wide ? 'front' : 'q', face: wide ? (u > 0.55 ? 'shy' : 'sad') : smile ? 'happy' : t < LN.s2b.t0 ? 'wow' : 'neutral',
      look: wide && u < 0.55 ? [4, 0] : [0, 0], armF: { a1: 1.0, a2: -0.25 }, prop: { kind: 'glass' }, handF: 'grip' }), t);
    const gest = speaking('kabir', t) && (t > LN.s2i.t0 || (t > LN.s2c.t0 && t < LN.s2c.t1));
    person(ctx, 'kabir', P('kabir', t, { x: kX, y: FLOOR + (walk ? -Math.abs(Math.sin(twos(t) * 7)) * 14 : 0), s, dir: -1, view: 'q', face: wide ? (u > 0.35 ? 'happy' : 'neutral') : 'happy',
      armF: gest ? { a1: 0.1, a2: -0.5 + 0.1 * Math.sin(twos(t) * 5) } : undefined, handF: gest ? 'open' : 'open' }), t);
    focus = [mx, head(mx, s)[1]];
  } else if (['city', 'shiver', 'shawl', 'likes', 'kabir', 'boring', 'wrong'].includes(id)) {
    const mX = 360, kX = 720;
    if (id === 'city') {
      c = { cx: 540, cy: lerp(820, 960, eio(u)), z: 1.0 }; cam(ctx, c); balcony(ctx, t);
      person(ctx, 'meera', { x: 470, y: FLOOR, s: 0.9, view: 'back', dir: 1 }, t);
      person(ctx, 'kabir', { x: 620, y: FLOOR, s: 0.9, view: 'back', dir: 1 }, t);
    } else {
      const wrapped = t > B.wrap;
      if (id === 'shawl') c = { cx: 540, cy: 900, z: 1.3 };
      else if (id === 'likes') { const k = eio(seg(t, LN.s3d.t0 - 0.4, LN.s3d.t0 + 0.4)); c = { cx: lerp(540, 470, k), cy: lerp(990, 850, k), z: lerp(1.04, 1.25, k) }; }
      else if (id === 'kabir') c = { cx: kX - 30, cy: head(kX, S1)[1] + 110, z: 1.7 };
      else if (id === 'wrong') { const k = eio(seg(t, LN.s3g.t1 + 0.3, LN.s3g.t1 + 1.4)); c = { cx: lerp(kX - 30, 540, k), cy: lerp(head(kX, S1)[1] + 110, 990, k), z: lerp(1.7, 1.04, k) }; }
      else c = { cx: 540, cy: 990, z: 1.04 };
      cam(ctx, c); balcony(ctx, t);
      const shiv = !wrapped && (id === 'shiver' || id === 'shawl');
      const jit = shiv ? (Math.floor(t * 12) % 2 ? 2.5 : -2.5) : 0;
      const after = id === 'wrong' && t > LN.s3g.t1;
      person(ctx, 'meera', P('meera', t, { x: mX + jit, y: FLOOR, s: S1, dir: 1, view: 'q', shiver: shiv, shawl: wrapped, flap: 0.1,
        face: id === 'boring' ? 'sad' : after ? 'shy' : id === 'wrong' ? 'wow' : id === 'likes' && t > LN.s3d.t0 ? 'happy' : shiv ? 'sad' : 'neutral',
        armF: shiv ? { a1: 0.6, a2: -1.9 } : undefined, armB: shiv ? { a1: 0.9, a2: -1.6 } : undefined, handF: shiv ? 'grip' : 'open' }), t);
      const give = id === 'shawl' && !wrapped;
      person(ctx, 'kabir', P('kabir', t, { x: kX, y: FLOOR, s: S1, dir: -1, view: 'q', shawlOn: !(t > B.shawl), face: id === 'boring' ? 'neutral' : 'happy',
        armF: give ? { a1: lerp(1.2, 0.15, eio(seg(t, B.shawl - 0.4, B.shawl + 0.2))), a2: lerp(1.4, -0.2, eio(seg(t, B.shawl - 0.4, B.shawl + 0.2))) } : undefined, handF: give ? 'grip' : 'open' }), t);
      if (give && t > B.shawl - 0.4) {                           // the shawl in his hand, crossing the gap
        const k = eio(seg(t, B.shawl - 0.4, B.wrap)), x = lerp(kX - 140, mX + 60, k), y = FLOOR - 1.45 * 330;
        shape(ctx, spline([[x - 60, y - 30], [x + 60, y - 40], [x + 50, y + 90], [x - 50, y + 100]], true, 6), { fill: C.shawl, line: 3.6, seed: 960, grain: 0.3 });
      }
      if (id === 'likes') {
        const r = 105;
        bubble(ctx, t, B.b1, 560, 330, r, mountain);
        bubble(ctx, t, B.b2, 770, 330, r, book);
        bubble(ctx, t, B.b3, 580, 565, r, cup);
        if (t > B.b4) bubble(ctx, t, B.b4, 830, 545, r * 1.05, ganga);
        for (let i = 0; i < 3; i++) shape(ctx, ellipse(440 + i * 36, 760 - i * 50, 10 + i * 4, 10 + i * 4, 14), { fill: C.paper, line: 3, seed: 970 + i, grain: 0, alpha: seg(t, B.b1, B.b1 + 0.2) });
      }
      if (after) for (let i = 0; i < 5; i++) { const k = pop(t, LN.s3g.t1 + 0.6 + i * 0.12); star(ctx, 540 + (i - 2) * 90, 640 - (i % 2) * 60, 26 * k, { n: 4, inner: 0.25, fill: '#F3D37F', rot: twos(t) * 0.5 }); }
    }
    focus = [mX, head(mX, S1)[1]];
  } else if (id === 'rush') {
    c = { cx: 540, cy: 990, z: 1.04 }; cam(ctx, c); doorway(ctx, t);
    const run = eio(seg(t, SH.rush.t0 + 0.2, SH.rush.t0 + 1.0)), tX = lerp(-250, 190, run);
    person(ctx, 'meera', P('meera', t, { x: 520, y: FLOOR, s: S1, dir: -1, view: 'q', shawl: true, face: t > LN.s4c.t0 ? 'shy' : t > LN.s4b.t0 ? 'wow' : 'neutral', flap: 0.1 }), t);
    person(ctx, 'kabir', P('kabir', t, { x: 820, y: FLOOR, s: S1, dir: -1, view: 'q', shawlOn: false, face: 'happy' }), t);
    person(ctx, 'tanya', P('tanya', t, { x: tX, y: FLOOR - (run < 1 ? Math.abs(Math.sin(twos(t) * 9)) * 22 : 0), s: S1, dir: 1, view: 'q', face: t > LN.s4c.t0 ? 'wink' : 'wow',
      armF: run < 1 ? { a1: 0.4, a2: 0.1 } : t > LN.s4c.t0 ? { a1: -0.3, a2: -1.2 } : undefined, handF: 'point' }), t);
    focus = [520, head(520, S1)[1]];
  } else if (id === 'walk') {
    c = { cx: 540, cy: 990, z: 1.04 }; cam(ctx, c); autoStand(ctx, t, (t - SH.walk.t0) * 160);
    const b = i => -Math.abs(Math.sin(twos(t) * 6 + i)) * 12;
    person(ctx, 'kabir', P('kabir', t, { x: 360, y: FLOOR + b(0), s: S1, dir: 1, view: 'q', shawlOn: false, face: 'happy', look: [6, -2] }), t);
    person(ctx, 'meera', P('meera', t, { x: 690, y: FLOOR + b(1.4), s: S1, dir: -1, view: 'q', shawl: true, face: 'happy', flap: 0.3 }), t);
  } else if (id === 'stand' || id === 'leave' || id === 'end') {
    const go = id === 'stand' ? 0 : eio(seg(t, B.go, B.go + 3.2)) * 0.75 + seg(t, B.go, B.go + 3.2) * 0.25;
    c = { cx: 540, cy: 990, z: 1.04 }; cam(ctx, c); autoStand(ctx, t, 0);
    const ax = lerp(780, 1010, go), aS = 1.0;
    const inAuto = id !== 'stand';
    const riderLook = t > B.look;
    if (!inAuto) person(ctx, 'meera', P('meera', t, { x: 560, y: FLOOR, s: S1, dir: -1, view: 'q', shawl: true, face: t > LN.s5d.t1 ? 'wow' : t > LN.s5c.t0 ? 'neutral' : 'happy',
      armF: speaking('meera', t) && t > LN.s5c.t0 ? { a1: 0.5, a2: 0.2 } : undefined, handF: 'point' }), t);
    auto(ctx, ax, FLOOR + 10, aS, inAuto ? t : 0, inAuto ? cx2 => person(cx2, 'meera', { x: -120, y: 120, s: 0.85, dir: riderLook ? -1 : 1, view: 'q', shawl: true, face: riderLook ? 'wow' : 'shy', shadow: false }, t) : null);
    const wave = inAuto && t > B.go + 0.8;
    person(ctx, 'kabir', P('kabir', t, { x: 280, y: FLOOR, s: S1, dir: 1, view: 'q', shawlOn: false, face: 'happy', armF: wave ? { a1: -1.3 + 0.25 * Math.sin(twos(t) * 7), a2: -1.9 } : undefined, handF: 'open' }), t);
    focus = [ax - 120 * aS, FLOOR + 10 + (120 - 480 * 0.85) * aS];
    if (id === 'end') focus = focusEnd || focus;
  }
  ctx.restore();
  const s2 = [(focus[0] - c.cx) * c.z + W / 2, (focus[1] - c.cy) * c.z + H / 2];
  return { focus: s2 };
}
let focusEnd = null;

// ---------------------------------------------------------------- titles and captions
const NAME = { meera: ['मीरा', '#7F9CC0'], tanya: ['तान्या', '#D9483A'], kabir: ['कबीर', C.shawl] };
function title(ctx, t) {
  const a = 1 - seg(t, B.title - 0.4, B.title); if (a <= 0) return;
  const k = pop(t, 0.15, 0.35);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, 330); ctx.scale(k, k);
  star(ctx, 0, 0, 300, { n: 16, inner: 0.72, fill: '#E8B43A', line: 4, rot: t * 0.15, alpha: 0.95 });
  text(ctx, 'परी और राक्षस', 0, 30, { font: '112px Rozha', fill: PAL.ink, plate: C.white, off: [5, 5], align: 'center', maxW: 560 });
  text(ctx, 'एक छोटी प्रेम कहानी', 0, 110, { font: '800 40px Mukta', fill: PAL.ink, align: 'center' });
  ctx.restore();
}
function caption(ctx, t) {
  const L = TL.lines.find(l => t >= l.t0 - 0.05 && t < l.t1 + 0.35); if (!L) return;
  const a = Math.min(ss(seg(t, L.t0 - 0.05, L.t0 + 0.12)), 1 - ss(seg(t, L.t1 + 0.2, L.t1 + 0.35)));
  const f = fit(ctx, L.text, '800 {px}px Mukta', 46, 860, 2, 36);
  const lh = f.px * 1.32, w = Math.max(...f.lines.map(l => measure(ctx, l, f.font))) + 110, h = lh * f.lines.length + 64, x = W / 2 - w / 2, y = 1780 - h;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 10);
  shape(ctx, rrect(x, y, w, h, 16), { fill: C.paper, line: 3.2, seed: 990, grain: 0.15, breaks: 0.08, off: [5, 5] });
  const [nm, col] = NAME[L.who];
  shape(ctx, rrect(x + 24, y - 26, measure(ctx, nm, '800 30px Mukta') + 44, 48, 12), { fill: col, line: 3, seed: 991, grain: 0.1 });
  text(ctx, nm, x + 46, y + 10, { font: '800 30px Mukta', fill: C.white });
  f.lines.forEach((l, i) => text(ctx, l, W / 2, y + 40 + lh * (i + 0.72), { font: f.font, fill: PAL.ink, align: 'center' }));
  ctx.restore();
}
function endCard(ctx, t, s) {
  const k = eio(seg(t, s.t0, s.t0 + 1.0));
  const f = focusEnd || [W / 2, H / 2];
  if (k < 1) {
    shotDraw(ctx, SH.leave, Math.min(t, SH.leave.t1 - 0.01));
    const r = lerp(1600, 60, k);
    ctx.save(); ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.rect(-10, -10, W + 20, H + 20); ctx.arc(f[0], f[1], r, 0, TAU, true); ctx.fill(); ctx.restore();
    ink(ctx, ellipse(f[0], f[1], r, r, 90), 6, { closed: true, color: C.paper, seed: 995 });
    return;
  }
  ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, W, H);
  const R = 360 * back(seg(t, s.t0 + 1.1, s.t0 + 1.7), 1.4); if (R <= 1) return;
  shape(ctx, ellipse(W / 2, 860, R, R, 90), { fill: C.shawl, line: 0, grain: 0.2, off: [0, 0] });
  const ka = seg(t, s.t0 + 1.5, s.t0 + 2.0);
  ctx.save(); ctx.globalAlpha = ka;
  text(ctx, '— समाप्त —', W / 2, 880, { font: '96px Rozha', fill: C.paper, plate: '#E8B43A', off: [5, 4], align: 'center' });
  for (let i = 0; i < 6; i++) sparkle(ctx, W / 2 + Math.cos(i) * 300, 860 + Math.sin(i * 1.3) * 300, 18, { fill: '#F3D37F' });
  ctx.restore();
}

// ---------------------------------------------------------------- renderer + scene transitions
const SCENE_IN = { hall: 'iris', balcony: 'wipeX', door: 'wipeY', auto: 'iris' };
export function renderFilm(ctx, t, Q) {
  setClock(t);
  const i = TL.shots.findIndex(s => t >= s.t0 && t < s.t1), idx = i < 0 ? TL.shots.length - 1 : i, s = TL.shots[idx], pv = TL.shots[idx - 1];
  ctx.save();
  if (s.id === 'end') { focusEnd = shotDraw(ctx, SH.leave, B.iris - 0.01).focus; ctx.setTransform(1, 0, 0, 1, 0, 0); endCard(ctx, t, s); }
  else {
    const kind = pv && pv.scene !== s.scene ? SCENE_IN[s.scene] : null, d = 0.5;
    if (kind && t < s.t0 + d) {
      const k = eio(seg(t, s.t0, s.t0 + d));
      const f = shotDraw(ctx, pv, pv.t1 - 0.01).focus;
      ctx.save(); ctx.beginPath();
      if (kind === 'iris') { const r = lerp(60, 1300, k * k); ctx.arc(f[0], f[1], r, 0, TAU); ctx.clip(); shotDraw(ctx, s, t); ctx.restore(); ink(ctx, ellipse(f[0], f[1], lerp(60, 1300, k * k), lerp(60, 1300, k * k), 90), 7, { closed: true, seed: 961 }); }
      else if (kind === 'wipeX') { ctx.rect(W * (1 - k), 0, W, H); ctx.clip(); shotDraw(ctx, s, t); ctx.restore(); ink(ctx, [[W * (1 - k), -10], [W * (1 - k), H + 10]], 6, { seed: 962 }); }
      else { ctx.rect(0, H * (1 - k), W, H); ctx.clip(); shotDraw(ctx, s, t); ctx.restore(); ink(ctx, [[-10, H * (1 - k)], [W + 10, H * (1 - k)]], 6, { seed: 963 }); }
    } else shotDraw(ctx, s, t);
  }
  ctx.restore();
  paperFinish(ctx, W, H, 1);
  title(ctx, t);
  if (!(Q && Q.has('nosubs'))) caption(ctx, t);
}
export const texts = t => { const L = TL.lines.find(l => t >= l.t0 && t < l.t1 + 0.35); return L ? [{ id: L.id, text: L.text, x0: 110, y0: 1600, x1: 970, y1: 1780 }] : []; };
