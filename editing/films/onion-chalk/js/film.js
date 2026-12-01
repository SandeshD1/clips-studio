// "Why Onions Make You Cry": the whole film as data. Every stroke with its time, the one wipe, the sliding panel,
// the camera, the texts for readcheck and the sound events.
// Units: world = the board's slate (x 0…6400, y 0…1700). Front-panel strokes are stored in panel-local units
// (layer 'FL') and move with slideX(t); back-board strokes are in world units (layer 'BK').
// Layout: the front panel's left half holds the question and the myth; the panel slides right and the back board
// carries the mechanism left to right (cell → mix → gas → eye); the fix is written on the panel's right half,
// which now sits on the right of the wall, so the last wide shot shows the whole lesson.
import { clamp, lerp, eio } from '/core/lib.js';
import { Stroke, catmull, zigzag } from './chalk.js';
import { writeLatin, latinWidth } from './hand.js';
import { PW } from './stage.js';

// voice-over (vo/, Kokoro af_heart): lengths from vo/dur.json; the picture is timed to the voice
export const VO = { n1: 2.208, n2: 2.641, n3: 1.448, n4: 3.862, n5: 2.043, n6: 3.728, n7: 3.455, n8: 2.942 };
// subtitles: the line as said, split at a comma or full stop when long
export const SUB = {
  n1: ['Why does cutting an onion make you cry?'],
  n2: ['Most people say the juice splashes into your eyes.'],
  n3: ['It doesn’t. It’s a gas.'],
  n4: ['Each onion cell keeps sulfur compounds', 'and an enzyme apart.'],
  n5: ['Your knife breaks the wall, and they mix.'],
  n6: ['A second enzyme turns the sulfur', 'into a gas that drifts upward.'],
  n7: ['It reaches the nerves in your eyes,', 'and they wash it out with tears.'],
  n8: ['So chill the onion first,', 'and use a sharp knife.'],
};
export const needOf = txt => Math.max(1.5, txt.replace(/\s/g, '').length / 15 + 1.5);

export function build(W = 1920, H = 1080) {
  const S = [], TX = [], EV = [], SUBS = [], T = {};
  const add = (arr, layer, phase = 'pre') => { arr.forEach(s => { s.layer = layer; s.phase = phase; S.push(s); }); return arr; };
  const text = (id, txt, layer, strokes, t1 = 1e9, pad = 8) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const s of strokes) for (const [x, y] of s.pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    TX.push({ id, text: txt, layer, box: [x0 - pad, y0 - pad, x1 + pad, y1 + pad], t0: strokes[0].t0, t1 });
  };
  // one drawn line (not lettering): centre line pts, chalk options o, start time, duration
  const line = (pts, o, t0, dur) => { const s = new Stroke(o.smooth ? catmull(pts, 10) : pts, { kind: 'write', w: 8, color: 'white', taper: .2, taperLen: .2, land: .6, skip: .14, endSpecks: true, specks: .6, ...o }); s.t0 = t0; s.t1 = t0 + dur; return s; };
  const head = (tip, from, t0, L = 46, o = {}) => { const a = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
    return line([[tip[0] + Math.cos(a + 2.6) * L, tip[1] + Math.sin(a + 2.6) * L], tip, [tip[0] + Math.cos(a - 2.6) * L, tip[1] + Math.sin(a - 2.6) * L]], { taper: .1, ...o }, t0, .14); };
  const latin = (txt, x, by, cap, t, o = {}) => writeLatin(txt, x, by, cap, t, { lspeed: 120, ...o });
  // a voice line and its subtitle cues (timed by each part's share of the letters); returns the earliest start of the next line
  const vo = (id, t) => {
    EV.push({ t, type: 'vo', id });
    const parts = SUB[id], end = t + VO[id], w = parts.map(p => p.length), W0 = w.reduce((a, b) => a + b, 0);
    let acc = 0;
    parts.forEach((p, k) => {
      const a = k ? t + VO[id] * acc / W0 : t - .08; acc += w[k];
      const b = k === parts.length - 1 ? Math.max(end + .3, a + 1.8) : t + VO[id] * acc / W0;
      SUBS.push({ id: id + (parts.length > 1 ? '-' + (k + 1) : ''), t0: a, t1: b, en: p });
      EV.push({ t: +a.toFixed(3), type: 'sub', t1: +b.toFixed(3), en: p });
    });
    T[id] = end; return end + .35;
  };

  // ───────── S1 · the question, an onion drawn beside it (front panel, left half)
  let next = vo('n1', .35);
  const q1 = add(latin('Why do onions', 170, 440, 104, .12, { seed: 4 }), 'FL');
  const q2 = add(latin('make you cry?', 170, 620, 104, q1.end + .06, { seed: 5 }), 'FL');
  text('q1', 'Why do onions', 'FL', q1); text('q2', 'make you cry?', 'FL', q2);
  let t = q2.end + .05;
  const OX = 1480, OS = .68, oy = y => 870 + (y - 480) * OS, ox = d => OX + d * OS, P = a => a.map(([x, y]) => [ox(x - OX), oy(y)]);
  const ON = [
    line(P([[OX, 300], [OX - 80, 360], [OX - 160, 470], [OX - 155, 580], [OX - 80, 650], [OX, 672]]), { w: 9, smooth: true }, t, .32),
    line(P([[OX, 300], [OX + 80, 360], [OX + 160, 470], [OX + 155, 580], [OX + 80, 650], [OX, 672]]), { w: 9, smooth: true }, t + .34, .32),
    line(P([[OX, 322], [OX - 45, 420], [OX - 62, 540], [OX, 660]]), { w: 6, smooth: true }, t + .7, .22),
    line(P([[OX, 322], [OX + 45, 420], [OX + 62, 540], [OX, 660]]), { w: 6, smooth: true }, t + .94, .22),
    line(P([[OX, 300], [OX - 6, 250], [OX + 16, 196]]), { w: 8, smooth: true }, t + 1.18, .16),
    line(P([[OX - 20, 672], [OX - 36, 708]]), { w: 6 }, t + 1.36, .06), line(P([[OX, 674], [OX, 714]]), { w: 6 }, t + 1.44, .06), line(P([[OX + 20, 672], [OX + 36, 708]]), { w: 6 }, t + 1.52, .06),
  ];
  add(ON, 'FL');

  // ───────── S2 · the myth, in another hand; one wipe; the truth in the same place
  next = vo('n2', next);
  const myth = add(latin('the juice?', 260, 990, 120, T.n2 - VO.n2 + .8, { hand: 'child', seed: 7, lspeed: 90 }), 'FL');
  T.n3s = next; next = vo('n3', Math.max(next, myth.end + .25));
  T.wipe0 = Math.max(myth.end + needOf('the juice?') + .05, T.n3s + .55); T.wipe1 = T.wipe0 + .7;
  EV.push({ t: T.wipe0, type: 'wipe', d: .7 });
  const wipe = { t0: T.wipe0, t1: T.wipe1, w: 380, path: catmull([[150, 915], [520, 935], [860, 925], [1150, 910]], 12) };
  myth.forEach(s => s.wiped = true);
  text('myth', 'the juice?', 'FL', myth, T.wipe0 + .2);
  t = T.wipe1 + .08;
  const g1 = add(latin("it's a", 260, 1010, 100, t, { seed: 31 }), 'FL', 'post');
  const g2 = add(latin('GAS', g1.x + 36, 1030, 150, g1.end + .04, { seed: 32, lspeed: 70, lw: .08 }), 'FL', 'post');
  text('gas-title', "it's a GAS", 'FL', [...g1, ...g2]);
  EV.push({ t: g2.end, type: 'tap', big: 1 });
  T.verdict = Math.max(g2.end + needOf("it's a GAS") + .1, T.n3 + 1.4);           // the held beat on the answer

  // ───────── S3 · the panel slides away: the back board, a cell with two stores
  T.slide0 = T.verdict; T.slide1 = T.slide0 + .9;
  EV.push({ t: T.slide0, type: 'slide', d: .9 });
  next = vo('n4', Math.max(next, T.slide0 + .45));
  const n4 = T.n4 - VO.n4;
  t = n4 + .15;
  const BX0 = 200, BX1 = 1300, BY0 = 470, BY1 = 1150, WX = 750;
  const box = [
    line([[BX0 + 40, BY0], [BX1 - 40, BY0 - 6]], { w: 9 }, t, .3), line([[BX1 - 40, BY0 - 6], [BX1, BY0 + 40], [BX1 + 4, BY1 - 40]], { w: 9, smooth: true }, t + .3, .26),
    line([[BX1 + 4, BY1 - 40], [BX1 - 40, BY1], [BX0 + 40, BY1 + 4]], { w: 9, smooth: true }, t + .56, .3), line([[BX0 + 40, BY1 + 4], [BX0, BY1 - 40], [BX0 - 2, BY0 + 40], [BX0 + 40, BY0]], { w: 9, smooth: true }, t + .86, .3),
  ];
  const wall = line([[WX, BY0 + 10], [WX + 4, BY1 - 8]], { w: 10 }, t + 1.2, .25);
  add([...box, wall], 'BK');
  const sBig = add(latin('S', 370, 900, 260, n4 + 1.55, { seed: 41, color: 'orange', lspeed: 60, lw: .085 }), 'BK');
  const sLab = add(latin('sulfur', 330, 1060, 64, sBig.end + .05, { seed: 42 }), 'BK');
  const enz = add(latin('enzyme', 790, 690, 76, n4 + 2.7, { seed: 43 }), 'BK');
  text('s-big', 'S', 'BK', sBig); text('s-lab', 'sulfur', 'BK', sLab); text('enz', 'enzyme', 'BK', enz);

  // ───────── S4 · the knife crosses the wall; the two meet
  next = vo('n5', next);
  const n5 = T.n5 - VO.n5;
  const knife = line([[600, 330], [690, 640], [780, 930], [880, 1290]], { w: 11, smooth: true, taper: .05 }, n5 + .3, .2);
  knife.ease = u => u;
  add([knife], 'BK'); EV.push({ t: n5 + .3, type: 'knife', d: .2 });
  const crack = [line([[WX - 30, 720], [WX + 4, 745], [WX - 18, 772], [WX + 22, 800]], { w: 7 }, n5 + .58, .14),
                 line([[WX + 30, 860], [WX - 6, 884], [WX + 16, 910]], { w: 7 }, n5 + .74, .12)];
  add(crack, 'BK');
  const m1 = line([[480, 760], [600, 690], [720, 690]], { w: 8, smooth: true, color: 'orange' }, n5 + 1.45, .26);
  const m2 = line([[1000, 920], [900, 990], [790, 980]], { w: 8, smooth: true }, n5 + 1.55, .26);
  add([m1, head(m1.end, m1.at(m1.len - 30), m1.t1, 40, { color: 'orange' }), m2, head(m2.end, m2.at(m2.len - 30), m2.t1, 40)], 'BK');
  EV.push({ t: n5 + 1.45, type: 'mix' });

  // ───────── S5 · a second enzyme: the sulfur becomes a gas that rises (the S keeps its orange)
  next = vo('n6', next);
  const n6 = T.n6 - VO.n6;
  const ar = line([[1370, 810], [1500, 806], [1620, 800]], { w: 9, smooth: true }, n6 + .2, .22);
  add([ar, head(ar.end, ar.at(ar.len - 30), ar.t1, 44)], 'BK');
  const e2 = add(latin('enzyme 2', 1340, 740, 50, n6 + .35, { seed: 51 }), 'BK');
  const sG = add(latin('S', 1725, 1050, 130, n6 + 1.25, { seed: 52, color: 'orange', lspeed: 70, lw: .085 }), 'BK');
  const waves = [0, 1, 2].map(i => {
    const x0 = 1760 + i * 70, P = []; for (let k = 0; k <= 12; k++) { const y = 900 - k * 45; P.push([x0 + Math.sin(k * 1.1 + i) * 26 + k * 6, y]); }
    const s = line(P, { w: 7, smooth: true, taper: .5, taperLen: .4 }, n6 + 1.7 + i * .16, .5); s.ease = u => u; return s;
  });
  add(waves, 'BK'); EV.push({ t: n6 + 1.7, type: 'gas', d: .8 });
  const gasL = add(latin('gas', 2090, 640, 96, n6 + 2.4, { seed: 53 }), 'BK');
  let f1 = add(latin('syn-propanethial-', 1560, 1160, 48, gasL.end + .05, { seed: 54, lspeed: 200 }), 'BK');
  const fS = add(latin('S', f1.x, 1160, 48, f1.end, { seed: 55, color: 'orange', lspeed: 200 }), 'BK');
  const f2 = add(latin('-oxide', fS.x, 1160, 48, fS.end, { seed: 56, lspeed: 200 }), 'BK');
  text('e2', 'enzyme 2', 'BK', e2); text('gas', 'gas', 'BK', gasL); text('formula', 'syn-propanethial-S-oxide', 'BK', [...f1, ...fS, ...f2]);
  T.formula = f2.end;

  // ───────── S6 · the gas reaches an eye; the nerves fire; tears
  next = vo('n7', next);
  const n7 = T.n7 - VO.n7;
  const EX = 2800, EY = 760;
  const drift = line([[2150, 470], [2350, 430], [2520, 560], [2600, 690]], { w: 6, smooth: true, taper: .5 }, n7 + .1, .4);
  drift.ease = u => u;
  const eye = [
    line([[EX - 230, EY], [EX - 110, EY - 120], [EX + 110, EY - 120], [EX + 230, EY]], { w: 9, smooth: true }, n7 + .45, .3),
    line([[EX - 230, EY], [EX - 110, EY + 105], [EX + 110, EY + 105], [EX + 230, EY]], { w: 9, smooth: true }, n7 + .77, .3),
    line([...Array(25)].map((_, i) => [EX + Math.cos(i / 24 * 6.4 - 1.6) * 78, EY + Math.sin(i / 24 * 6.4 - 1.6) * 78]), { w: 8, smooth: true }, n7 + 1.08, .28),
    line([...Array(17)].map((_, i) => [EX + Math.cos(i * 1.3) * (26 - i * 1.4), EY + Math.sin(i * 1.3) * (26 - i * 1.4)]), { w: 9, smooth: true, taper: .3 }, n7 + 1.38, .16),
  ];
  add([drift, ...eye], 'BK');
  const nz = zigzag(EX - 300, EY - 250, EX - 150, EY - 150, 22, 40, { w: 8, color: 'white', kind: 'write', taper: .2 });
  nz.t0 = n7 + 1.3; nz.t1 = nz.t0 + .22;
  const nz2 = zigzag(EX + 300, EY - 250, EX + 150, EY - 150, 22, 40, { w: 8, color: 'white', kind: 'write', taper: .2 });
  nz2.t0 = n7 + 1.5; nz2.t1 = nz2.t0 + .22;
  add([nz, nz2], 'BK'); EV.push({ t: n7 + 1.3, type: 'zap' });
  const nerv = add(latin('nerves', EX - 160, EY - 300, 64, n7 + 1.55, { seed: 61 }), 'BK');
  const drops = [-120, 0, 120].map((dx, i) => line([[EX + dx, EY + 150], [EX + dx - 18, EY + 196], [EX + dx, EY + 222], [EX + dx + 18, EY + 196], [EX + dx, EY + 150]], { w: 7, smooth: true }, n7 + 2.55 + i * .14, .2));
  add(drops, 'BK'); drops.forEach(d => EV.push({ t: d.t1, type: 'drop' }));
  const tears = add(latin('tears', EX - 95, EY + 320, 72, n7 + 2.95, { seed: 62 }), 'BK');
  text('nerves', 'nerves', 'BK', nerv); text('tears', 'tears', 'BK', tears);
  T.eyeEnd = tears.end;

  // ───────── S7 · the verdict beat, then the fix on the panel's right half; pull back to the whole wall
  T.fix = Math.max(T.n7 + 1.2, T.eyeEnd + needOf('tears') - .3);                 // a held, quiet beat before the fix
  next = vo('n8', T.fix + .25);
  const n8 = T.n8 - VO.n8;
  const c1 = add(latin('Chill it first', 1820, 640, 150, n8 + .35, { seed: 71, lspeed: 140 }), 'FL', 'post');
  const ul = line([[1830, 705], [2500, 700], [2860, 694]], { w: 9, smooth: true }, c1.end + .05, .3);
  add([ul], 'FL', 'post');
  const c2 = add(latin('+ a sharp knife', 1860, 880, 110, Math.max(n8 + 1.6, ul.t1 + .05), { seed: 72, lspeed: 140 }), 'FL', 'post');
  const SX = 3070, SY = 400, flake = [0, 1, 2].map(i => { const a = i * Math.PI / 3 + .2;
    return line([[SX - Math.cos(a) * 75, SY - Math.sin(a) * 75], [SX + Math.cos(a) * 75, SY + Math.sin(a) * 75]], { w: 8 }, c1.end + .45 + i * .1, .09); });
  add(flake, 'FL', 'post');
  text('fix1', 'Chill it first', 'FL', c1); text('fix2', '+ a sharp knife', 'FL', c2);
  T.wide0 = Math.max(c2.end + needOf('+ a sharp knife') - .6, T.n8 + .5); T.wide1 = T.wide0 + 1.6;
  EV.push({ t: T.wide1 - .2, type: 'bell' });
  T.DUR = +(T.wide1 + 2.6).toFixed(2);
  T.back0 = 1e9;

  // ───────── the sliding panel (away once, never back)
  const slideX = tt => PW * eio(clamp((tt - T.slide0) / (T.slide1 - T.slide0)));

  // ───────── camera: keys [t, cx, cy, s] in world units, eased between keys; each shot holds its own keys
  const shots = [
    { t0: 0, keys: [[0, 760, 700, 1.1], [T.n2 - 1, 800, 740, 1.0], [T.slide0, 800, 750, 1.0]] },                       // question → myth → truth, same frame
    { t0: T.slide0, keys: [[T.slide0, 800, 750, 1.0], [T.slide1, 800, 750, 1.0], [T.slide1 + .7, 760, 810, 1.12], [T.n6 - VO.n6 + .05, 760, 810, 1.12]] },  // locked while the panel slides, then in to the cell
    { t0: T.n6 - VO.n6 + .05, keys: [[T.n6 - VO.n6 + .05, 760, 810, 1.12], [T.n6 - VO.n6 + 1.1, 1500, 800, 1.0], [T.n7 - VO.n7, 1500, 800, 1.0], [T.n7 - VO.n7 + .9, 2250, 790, .88], [T.fix, 2250, 790, .88]] },  // pan along the chain
    { t0: T.fix, keys: [[T.fix, 5800, 740, .95], [T.wide0, 5800, 740, .95], [T.wide1, 3200, 860, .284], [T.DUR, 3200, 862, .283]] },  // the fix, then the whole wall
  ];
  const camAt = tt => {
    let i = 0; while (i + 1 < shots.length && tt >= shots[i + 1].t0) i++;
    const K = shots[i].keys;
    let k = 0; while (k + 1 < K.length - 1 && tt > K[k + 1][0]) k++;
    const a = K[k], b = K[Math.min(K.length - 1, k + 1)], u = b[0] > a[0] ? eio(clamp((tt - a[0]) / (b[0] - a[0]))) : 1;
    return { cx: lerp(a[1], b[1], u), cy: lerp(a[2], b[2], u), s: lerp(a[3], b[3], u), shot: i };
  };
  // chalk events for the sound: every stroke, with its length, colour and where it sits across the frame
  for (const st of S) {
    if (st.t1 <= 0 || st.t0 >= T.DUR) continue;
    const c = camAt((st.t0 + st.t1) / 2), p = st.at(st.len / 2), x = p[0] + (st.layer === 'FL' ? slideX(st.t0) : 0);
    const sx = (x - c.cx) * c.s / W * 2;
    if (Math.abs(sx) > 1.3) continue;
    EV.push({ t: +st.t0.toFixed(3), type: 'chalk', d: +(st.t1 - st.t0).toFixed(3), len: Math.round(st.len * c.s), color: st.color, pan: +clamp(sx * .6, -.7, .7).toFixed(2), big: st.w > 12 ? 1 : 0 });
  }
  EV.sort((a, b) => a.t - b.t);
  return { S, TX, EV, SUBS, T, wipe, slideX, camAt, shots, DUR: T.DUR };
}
