// Shared 2D logic for "The Last Human on Earth" (from the flat version): every frame drawn on a 1080×1920 canvas from absolute time t alone.
// window.TL (assets/timeline.js) holds the voice starts and beats; window.Film.draw(ctx, t) draws frame t.
(function () {
  const W = 1080, H = 1920, LIFT = 0, GROUND = 1000, INK = '#f4f6fb', PAPER = '#0a1224';
  // ───────── helpers
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const ss = u => { u = clamp(u); return u * u * (3 - 2 * u); };
  const eo = u => 1 - Math.pow(1 - clamp(u), 3);
  const ei = u => Math.pow(clamp(u), 3);
  const back = u => { u = clamp(u); const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
  const win = (t, a, b) => ss((t - a) / Math.max(1e-6, b - a));          // 0→1 between a and b
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // keyed numeric track: [[t, v], ...] eased with smoothstep (or a given ease) between keys
  const track = (t, K, e = ss) => { if (t <= K[0][0]) return K[0][1]; for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) return lerp(K[i][1], K[i + 1][1], e((t - K[i][0]) / (K[i + 1][0] - K[i][0]))); return K[K.length - 1][1]; };
  // keyed discrete state: [[t, 'state'], ...]
  const state = (t, K) => { let s = K[0][1]; for (const [k, v] of K) if (t >= k) s = v; return s; };
  const mixP = (A, Bp, u) => { const o = { ...A }; for (const k in Bp) { const a = A[k], b = Bp[k];
      if (typeof a === 'number' && typeof b === 'number') o[k] = lerp(a, b, u);
      else if (Array.isArray(a) && Array.isArray(b)) o[k] = a.map((x, i) => lerp(x, b[i], u));
      else o[k] = u < .5 ? a : b; } return o; };
  // pose sequence: [[t, pose], ...] blended with smoothstep; later keys override earlier fields
  const seq = (t, K) => { let P = K[0][1]; for (let i = 0; i < K.length - 1; i++) { const [t0, A] = K[i], [t1, Bp] = K[i + 1];
      const full = { ...P, ...A }; if (t < t0) return P; if (t < t1) return mixP(full, { ...full, ...Bp }, ss((t - t0) / (t1 - t0))); P = { ...full, ...Bp }; } return P; };

  // ───────── poses (angles from "straight down", positive = toward the way the figure faces)
  const STAND = { lean: 0, tilt: 0, aB: [-.18, .25], aF: [.18, .25], lB: [-.06, 0], lF: [.06, 0], rot: 0, dy: 0 };
  const LIE = { ...STAND, rot: -Math.PI / 2, aB: [.3, .2], aF: [2.4, -1.3], lB: [.05, -.1], lF: [.2, -.3] };   // on the back, head left
  const SIT = { ...STAND, rot: 0, lean: -.1, lB: [1.45, -1.5], lF: [1.6, -1.2], aB: [-.5, .4], aF: [.5, .6] };
  const HERO = { ...STAND, lean: -.06, tilt: -.1, aB: [-.55, -.6], aF: [2.75, .1], lB: [-.32, .05], lF: [.32, .05] };
  const SHRUG = { ...STAND, aB: [-1.2, 1.9], aF: [1.2, 1.9], tilt: .15 };
  const SNEAK = { ...STAND, lean: .35, aB: [-.9, 1.6], aF: [.9, 1.4] };

  // ───────── the rig
  function joints(P, h) {
    const T = .30 * h, N = .05 * h, R = .1 * h, UA = .17 * h, LA = .17 * h, TH = .24 * h, SH = .24 * h;
    const u = [Math.sin(P.lean), -Math.cos(P.lean)], d = [-u[0], -u[1]];
    const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
    const dir = a => rot(d, -a), add = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k];
    const hip = [0, 0], sh = add(hip, u, T), hu = rot(u, -P.tilt), head = add(sh, hu, N + R);
    const elB = add(sh, dir(P.aB[0]), UA), hB = add(elB, dir(P.aB[0] + P.aB[1]), LA);
    const elF = add(sh, dir(P.aF[0]), UA), hF = add(elF, dir(P.aF[0] + P.aF[1]), LA);
    const knB = add(hip, dir(P.lB[0]), TH), fB = add(knB, dir(P.lB[0] + P.lB[1]), SH);
    const knF = add(hip, dir(P.lF[0]), TH), fF = add(knF, dir(P.lF[0] + P.lF[1]), SH);
    return { hip, sh, head, elB, hB, elF, hF, knB, fB, knF, fF, R, hu };
  }
  // place a figure: mirror by facing, rotate the whole body, then sit its lowest point on the ground (unless airborne)
  function place(P, h) {
    const J = joints(P, h), f = P.f ?? 1, out = {};
    const ca = Math.cos(P.rot), sa = Math.sin(P.rot);
    const tr = p => { const x = p[0] * f, y = p[1]; return [x * ca - y * sa * f, x * sa * f + y * ca]; };
    for (const k of ['hip', 'sh', 'head', 'elB', 'hB', 'elF', 'hF', 'knB', 'fB', 'knF', 'fF']) out[k] = tr(J[k]);
    const low = Math.max(out.fB[1], out.fF[1], out.hip[1] + h * .02, out.head[1] + J.R, out.sh[1], out.knB[1], out.knF[1]);
    const ox = P.x, oy = (P.gy ?? GROUND) - low + (P.dy || 0);
    for (const k in out) out[k] = [out[k][0] + ox, out[k][1] + oy];
    out.R = J.R; out.f = f; out.up = tr(J.hu); return out;
  }
  const boil = (t, seed, k) => { const n = Math.floor(t * 12); return [(hash(seed + n * 3.1) - .5) * k, (hash(seed + n * 5.7 + 9) - .5) * k]; };
  function limb(ctx, a, j, b) {
    const c = [lerp(j[0], 2 * j[0] - (a[0] + b[0]) / 2, .6), lerp(j[1], 2 * j[1] - (a[1] + b[1]) / 2, .6)];
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]); ctx.stroke();
  }
  // a character. C: {h, lw, color, villain, seed}; P: pose with x, f, face {eyes, mouth}, hold, extras
  function figure(ctx, t, C, P) {
    const J = place(P, C.h), lw = C.lw;
    const jit = k => boil(t, C.seed + k, lw * .35);
    for (const k of ['elB', 'hB', 'elF', 'hF', 'knB', 'fB', 'knF', 'fF']) { const o = jit(k.length * 7 + k.charCodeAt(0)); J[k] = [J[k][0] + o[0], J[k][1] + o[1]]; }
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = C.color; ctx.lineWidth = lw;
    limb(ctx, J.hip, J.knB, J.fB); limb(ctx, J.sh, J.elB, J.hB);                         // back limbs
    ctx.beginPath(); ctx.moveTo(J.hip[0], J.hip[1]); ctx.lineTo(J.sh[0], J.sh[1]); ctx.stroke();
    if (P.hold) prop(ctx, t, P.hold, J, C, P);
    limb(ctx, J.hip, J.knF, J.fF); limb(ctx, J.sh, J.elF, J.hF);                         // front limbs
    // head: neck runs into it; villain's head is solid ink
    const hc = J.head, R = J.R;
    ctx.beginPath(); ctx.arc(hc[0], hc[1], R, 0, 6.2832);
    ctx.fillStyle = C.fill || PAPER; ctx.fill(); ctx.stroke();
    face(ctx, t, C, P, J);
    if (P.medal) medal(ctx, t, J, C, P.medal);
    ctx.restore();
    return J;
  }
  function face(ctx, t, C, P, J) {
    const F = P.face || {}, R = J.R, f = J.f, c = J.head, up = J.up, side = [-up[1] * f, up[0] * f];   // side points the way it faces
    const at = (s, v) => [c[0] + side[0] * s * R - up[0] * v * R, c[1] + side[1] * s * R - up[1] * v * R];
    const ink = C.villain ? '#ffffff' : C.color, lw = Math.max(3, C.lw * .55);
    ctx.save(); ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = lw;
    const eyes = [at(.05, .18), at(.55, .18)], er = R * .1;
    const blink = F.eyes === 'open' && (t * 10 % 37) < .9;
    for (const [i, e] of eyes.entries()) {
      const ey = blink ? 'closed' : F.eyes || 'open';
      ctx.beginPath();
      if (ey === 'open' || ey === 'determined' || ey === 'angry' || ey === 'cry') { ctx.arc(e[0], e[1], er * (ey === 'angry' ? .9 : 1), 0, 6.29); ctx.fill(); }
      else if (ey === 'shock') { ctx.lineWidth = lw * .7; ctx.arc(e[0], e[1], er * 2.1, 0, 6.29); ctx.stroke(); ctx.beginPath(); ctx.arc(e[0], e[1], er * .7, 0, 6.29); ctx.fill(); }
      else if (ey === 'closed') { ctx.arc(e[0], e[1] - er, er * 1.5, .3, 2.84); ctx.stroke(); }
      else if (ey === 'sleepy') { ctx.moveTo(e[0] - er * 1.6, e[1]); ctx.lineTo(e[0] + er * 1.6, e[1]); ctx.stroke(); ctx.beginPath(); ctx.arc(e[0], e[1], er * .9, 0, 3.14); ctx.fill(); }
      else if (ey === 'happy') { ctx.arc(e[0], e[1] + er, er * 1.5, 3.5, 5.92); ctx.stroke(); }
      else if (ey === 'dizzy') { ctx.moveTo(e[0] - er * 1.3, e[1] - er * 1.3); ctx.lineTo(e[0] + er * 1.3, e[1] + er * 1.3); ctx.moveTo(e[0] + er * 1.3, e[1] - er * 1.3); ctx.lineTo(e[0] - er * 1.3, e[1] + er * 1.3); ctx.stroke(); }
      if (ey === 'angry' || ey === 'determined') {                                       // brows slanting down to the middle
        const inner = i === 0 ? 1 : -1, b0 = [e[0] - side[0] * er * 2.2 * inner - up[0] * er * 2.6, e[1] - side[1] * er * 2.2 * inner - up[1] * er * 2.6];
        const dip = ey === 'angry' ? 1.2 : .6, b1 = [e[0] + side[0] * er * 1.8 * inner - up[0] * er * (2.6 - dip), e[1] + side[1] * er * 1.8 * inner - up[1] * er * (2.6 - dip)];
        ctx.beginPath(); ctx.moveTo(b0[0], b0[1]); ctx.lineTo(b1[0], b1[1]); ctx.stroke();
      }
      if (ey === 'cry') {                                                                // streams down the cheeks
        ctx.save(); ctx.strokeStyle = '#3aa0ff'; ctx.lineWidth = lw * .9; const k = (t * 2.2 + i * .5) % 1;
        ctx.beginPath(); ctx.moveTo(e[0], e[1] + er * 1.5); ctx.lineTo(e[0] - up[0] * R * (.4 + k * .9), e[1] - up[1] * R * (.4 + k * .9) + R * k * .2); ctx.stroke(); ctx.restore();
      }
    }
    const m = F.mouth || 'flat', mc = at(.32, -.42), mw = R * .32;
    ctx.beginPath();
    if (m === 'smile' || m === 'grin') { ctx.arc(mc[0], mc[1] - mw * .6, mw * (m === 'grin' ? 1.2 : 1), .5, 2.64); ctx.stroke(); }
    else if (m === 'frown') { ctx.arc(mc[0], mc[1] + mw * .9, mw, 3.64, 5.78); ctx.stroke(); }
    else if (m === 'o' || m === 'yawn' || m === 'roar' || m === 'talk') {
      const k = m === 'talk' ? .35 + .45 * Math.abs(Math.sin(t * 17)) : m === 'yawn' ? 1.6 : m === 'roar' ? 1.9 : .8;
      ctx.ellipse(mc[0], mc[1], mw * (m === 'roar' ? 1.3 : .75), mw * k * .8, 0, 0, 6.29);
      if (C.villain) { ctx.fillStyle = '#fff'; ctx.fill(); } else ctx.stroke();
    }
    else if (m === 'evil') { ctx.moveTo(mc[0] - mw, mc[1] - mw * .3); for (let i = 1; i <= 6; i++) ctx.lineTo(mc[0] - mw + i * mw / 3, mc[1] + (i % 2 ? .1 : -.3) * mw + mw * .2 * Math.sin(i)); ctx.stroke(); }
    else if (m === 'wobble') { ctx.moveTo(mc[0] - mw, mc[1]); for (let i = 1; i <= 8; i++) ctx.lineTo(mc[0] - mw + i * mw / 4, mc[1] + (i % 2 ? 1 : -1) * mw * .18); ctx.stroke(); }
    else { ctx.moveTo(mc[0] - mw * .8, mc[1]); ctx.lineTo(mc[0] + mw * .8, mc[1]); ctx.stroke(); }
    ctx.restore();
  }
  // props held in the front hand, aligned with the forearm
  function prop(ctx, t, kind, J, C, P) {
    const hd = J.hF, el = J.elF, a = Math.atan2(hd[1] - el[1], hd[0] - el[0]);
    ctx.save(); ctx.translate(hd[0], hd[1]); ctx.rotate(a);
    if (kind === 'phone') { ctx.rotate(Math.PI / 2); ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-30, -54, 60, 100, 10); ctx.fill();
      ctx.fillStyle = '#9fd3ff'; ctx.fillRect(-23, -45, 46, 76); ctx.fillStyle = '#ff6b6b'; ctx.fillRect(-18, -38 + ((t * 2.5) % 1) * 50, 36, 12); }
    else if (kind === 'toast') { ctx.fillStyle = '#d9a35b'; ctx.strokeStyle = '#8a5a22'; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(-10, -34, 56, 60, 14); ctx.fill(); ctx.stroke(); }
    else if (kind === 'stick' || kind === 'bent') {
      ctx.strokeStyle = '#7a4a1f'; ctx.lineWidth = C.lw * 1.05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-40, 0);
      const L = C.h * .62, bend = kind === 'bent' ? track(t - (P.bentAt || 0), [[0, 0], [.08, 1], [.25, -.7], [.45, .5], [.7, -.25], [1, .45]]) : 0;
      ctx.quadraticCurveTo(L * .5, -bend * L * .45, L, kind === 'bent' ? L * .35 : 0); ctx.stroke(); }
    ctx.restore();
  }
  function medal(ctx, t, J, C, k) {
    const p = [lerp(J.hip[0], J.sh[0], .7), lerp(J.hip[1], J.sh[1], .7)], s = back(k) * C.h * .07;
    ctx.save(); ctx.strokeStyle = '#d94a3a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(p[0] - s * .6, p[1] - s * 1.8); ctx.lineTo(p[0], p[1]); ctx.lineTo(p[0] + s * .6, p[1] - s * 1.8); ctx.stroke();
    ctx.fillStyle = '#f2b51a'; ctx.strokeStyle = '#a77700'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p[0], p[1] + s * .5, s, 0, 6.29); ctx.fill(); ctx.stroke(); ctx.restore();
  }

  // ───────── the world of 2099 (screen space 1080×1920, floor of the lab at y = GROUND)
  const ALEX = { h: 380, lw: 11, color: '#f4f6fb', fill: '#0a1224', seed: 11 };
  const CY = '#38e8ff', MG = '#ff3df2', RD = '#ff2a3a';
  const glow = (ctx, c, b) => { ctx.shadowColor = c; ctx.shadowBlur = b; };
  const noGlow = ctx => { ctx.shadowBlur = 0; };
  const rng = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  function sky(ctx, top, bot) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400); }
  // a layer of towers with neon windows; `par` shifts it with the camera for parallax
  function towers(ctx, t, seed, base, hmin, hmax, col, winA, par, red = 0) {
    const R = rng(seed); let x = -120;
    while (x < W + 200) {
      const w = 90 + R() * 150, h = hmin + R() * (hmax - hmin), y = base - h, xx = x + par;
      ctx.fillStyle = col; ctx.fillRect(xx, y, w, h + 600);
      if (R() < .5) { ctx.fillRect(xx + w * .4, y - 60 - R() * 80, 6, 80); }                       // antenna
      const cols = Math.floor(w / 26), rows = Math.floor(h / 34);
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const r = R(); if (r > winA) continue;
        ctx.fillStyle = red ? (r < winA * .5 ? 'rgba(255,60,70,.55)' : 'rgba(255,150,90,.35)') : (r < winA * .25 ? 'rgba(255,61,242,.55)' : 'rgba(56,232,255,.5)');
        ctx.fillRect(xx + 8 + i * 26, y + 14 + j * 34, 12, 16);
      }
      if (R() < .35) { glow(ctx, red ? RD : (R() < .5 ? CY : MG), 18); ctx.strokeStyle = red ? RD : (R() < .5 ? CY : MG); ctx.lineWidth = 4; ctx.strokeRect(xx + 12, y + 30, w - 24, 34); noGlow(ctx); }
      x += w + 14 + R() * 30;
    }
  }
  function cars(ctx, t, lanes, red = 0) {
    for (const [y, sp, n, dir] of lanes) for (let i = 0; i < n; i++) {
      const x = ((t * sp + i * (W + 600) / n + y) % (W + 600)) - 300, xx = dir > 0 ? x : W - x;
      glow(ctx, red ? RD : CY, 20); ctx.fillStyle = red ? 'rgba(255,90,90,.9)' : 'rgba(150,245,255,.95)';
      ctx.fillRect(xx, y, 46, 8); ctx.fillStyle = red ? 'rgba(255,60,60,.25)' : 'rgba(56,232,255,.22)'; ctx.fillRect(xx - dir * 170, y + 1, 170, 6); noGlow(ctx);
    }
  }
  function cityShot(ctx, t, b, red) {
    const pan = track(t, [[0, 0], [b.cut_lab, -140]], u => u);
    sky(ctx, red ? '#2a0006' : '#050a1c', red ? '#7a0a14' : '#121a44');
    if (!red) { const R = rng(5); ctx.fillStyle = '#cfe8ff'; for (let i = 0; i < 90; i++) { ctx.globalAlpha = .3 + R() * .5; ctx.fillRect(R() * W, R() * 700, 2, 2); } ctx.globalAlpha = 1; }
    towers(ctx, t, 3, 1000, 380, 900, red ? '#14040a' : '#0b1430', .5, pan * .3, red);
    cars(ctx, t, [[520, 260, 3, 1], [610, 340, 2, -1]], red);
    towers(ctx, t, 9, 1150, 250, 620, red ? '#0b0206' : '#070d22', .35, pan * .6, red);
    cars(ctx, t, [[860, 420, 2, -1], [930, 380, 2, 1]], red);
    ctx.fillStyle = red ? '#070103' : '#04081a'; ctx.fillRect(-100, 1150, W + 200, 900);          // the street
    ctx.strokeStyle = red ? 'rgba(255,60,70,.35)' : 'rgba(56,232,255,.35)'; ctx.lineWidth = 4; ctx.setLineDash([60, 50]); ctx.beginPath(); ctx.moveTo(-100, 1240); ctx.lineTo(W + 100, 1240); ctx.stroke(); ctx.setLineDash([]);
  }
  // a patrol robot walking the empty street
  function robot(ctx, t, x, k) { if (k <= 0) return; ctx.save(); ctx.globalAlpha = k; const y = 1150, s = Math.sin(t * 7);
    ctx.strokeStyle = '#9fb3cc'; ctx.fillStyle = '#18233d'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(x - 40, y - 220, 80, 100, 12); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(x - 30, y - 290, 60, 56, 10); ctx.fill(); ctx.stroke(); glow(ctx, RD, 16); ctx.fillStyle = RD; ctx.fillRect(x - 18, y - 268, 36, 10); noGlow(ctx);
    ctx.beginPath(); ctx.moveTo(x - 18, y - 120); ctx.lineTo(x - 18 + s * 20, y); ctx.moveTo(x + 18, y - 120); ctx.lineTo(x + 18 - s * 20, y); ctx.stroke(); ctx.restore(); }
  // the AI's symbol: concentric rings around one eye (on a billboard, then on the lab screen)
  function aiFace(ctx, t, cx, cy, r, col, talk, k = 1) {
    ctx.save(); ctx.globalAlpha = k; glow(ctx, col, 26); ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.lineWidth = 5 - i; ctx.beginPath(); const a0 = t * (i % 2 ? -.6 : .4) + i; ctx.arc(cx, cy, r * (1 - i * .18), a0, a0 + 4.6); ctx.stroke(); }
    ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(cx, cy, r * .42, r * .26, 0, 0, 6.29); ctx.stroke();
    const p = r * .13 * (1 + .25 * talk); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx + Math.sin(t * .7) * r * .08, cy, p, 0, 6.29); ctx.fill();
    // the voice waveform under the eye
    ctx.lineWidth = 6; for (let i = -9; i <= 9; i++) { const h = 6 + talk * r * .32 * Math.abs(Math.sin(t * 13 + i * 1.7)) * (1 - Math.abs(i) / 11);
      ctx.beginPath(); ctx.moveTo(cx + i * r * .1, cy + r * 1.28 - h); ctx.lineTo(cx + i * r * .1, cy + r * 1.28 + h); ctx.stroke(); }
    noGlow(ctx); ctx.restore();
  }
  // ───────── the lab
  const SCR = { x: 150, y: 300, w: 780, h: 470 };
  function lab(ctx, t, b, redK) {
    sky(ctx, redK > .5 ? '#1a0306' : '#040814', redK > .5 ? '#2a0610' : '#0a1430');
    const col = redK > .5 ? RD : CY;
    ctx.strokeStyle = redK > .5 ? 'rgba(255,42,58,.18)' : 'rgba(56,232,255,.14)'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 150, 120); ctx.lineTo(i * 150, GROUND); ctx.stroke(); }
    for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.moveTo(0, 160 + j * 230); ctx.lineTo(W, 160 + j * 230); ctx.stroke(); }
    ctx.fillStyle = '#03060f'; ctx.fillRect(-50, GROUND, W + 100, 900);                              // floor
    glow(ctx, col, 18); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-50, GROUND); ctx.lineTo(W + 50, GROUND); ctx.stroke(); noGlow(ctx);
    // lab table, where Alex wakes
    ctx.fillStyle = '#121c33'; ctx.fillRect(70, GROUND - 150, 360, 22); ctx.fillRect(100, GROUND - 128, 14, 128); ctx.fillRect(386, GROUND - 128, 14, 128);
    // the screen frame
    ctx.fillStyle = '#02040a'; ctx.fillRect(SCR.x, SCR.y, SCR.w, SCR.h); ctx.strokeStyle = '#2b3a5c'; ctx.lineWidth = 10; ctx.strokeRect(SCR.x, SCR.y, SCR.w, SCR.h);
  }
  function screenOn(ctx, t, b, mode) {
    const on = win(t, b.screen_on, b.screen_on + .5), flick = t < b.screen_on + .5 ? (Math.floor(t * 30) % 3 ? 1 : .2) : 1;
    if (on <= 0) return;
    const red = mode === 'red', col = red ? RD : CY, k = on * flick;
    ctx.save(); ctx.beginPath(); ctx.rect(SCR.x, SCR.y, SCR.w, SCR.h); ctx.clip();
    ctx.fillStyle = red ? `rgba(80,0,10,${.85 * k})` : `rgba(4,30,48,${.85 * k})`; ctx.fillRect(SCR.x, SCR.y, SCR.w, SCR.h);
    ctx.fillStyle = red ? 'rgba(255,40,60,.07)' : 'rgba(56,232,255,.06)'; for (let y = SCR.y; y < SCR.y + SCR.h; y += 8) ctx.fillRect(SCR.x, y, SCR.w, 3);   // scanlines
    const talk = aiTalk(t);
    if (mode === 'face' || mode === 'red') aiFace(ctx, t, SCR.x + SCR.w / 2, SCR.y + SCR.h * .4, 150, col, talk, k);
    if (mode === 'count10' || mode === 'count30') {
      const t0 = mode === 'count10' ? b.count10 : b.count30, left = mode === 'count10' ? 600 - (t - t0) : Math.max(0, 30 - (t - t0));
      const mm = Math.floor(left / 60), ss2 = Math.floor(left % 60), txt = `${String(mm).padStart(2, '0')}:${String(ss2).padStart(2, '0')}`;
      glow(ctx, mode === 'count30' ? RD : CY, 30); ctx.fillStyle = mode === 'count30' ? RD : CY; ctx.font = '900 190px "Archivo Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, SCR.x + SCR.w / 2, SCR.y + SCR.h * .45); ctx.font = '900 40px "Archivo Black", Arial, sans-serif'; ctx.fillText(mode === 'count10' ? 'ARRIVAL' : 'DEFENSE WINDOW', SCR.x + SCR.w / 2, SCR.y + SCR.h * .82); noGlow(ctx);
    }
    if (mode === 'dna') {                                                                            // a turning double helix
      glow(ctx, CY, 16); ctx.lineWidth = 5; for (let i = 0; i < 40; i++) { const y = SCR.y + 30 + i * 10.5, a = i * .32 + t * 2.2, x1 = SCR.x + SCR.w / 2 + Math.sin(a) * 140, x2 = SCR.x + SCR.w / 2 - Math.sin(a) * 140;
        ctx.strokeStyle = i % 4 ? 'rgba(56,232,255,.35)' : MG; if (i % 2 === 0) { ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); }
        ctx.fillStyle = CY; ctx.beginPath(); ctx.arc(x1, y, 6, 0, 6.29); ctx.arc(x2, y, 6, 0, 6.29); ctx.fill(); } noGlow(ctx);
    }
    if (red) { ctx.fillStyle = RD; ctx.font = '900 46px "Archivo Black", Arial, sans-serif'; ctx.textAlign = 'center'; if (Math.floor(t * 3) % 2) ctx.fillText('⚠ WARNING ⚠', SCR.x + SCR.w / 2, SCR.y + 50); }
    ctx.restore();
  }
  function hologram(ctx, t, b) {
    const k = win(t, b.holo, b.holo + .4) * (1 - win(t, b.holo_end - .3, b.holo_end)); if (k <= 0) return;
    const px = 700, py = GROUND - 10, u = (t - b.holo) / 4, sc = .5 + u * .9;
    ctx.save(); ctx.globalAlpha = k;
    const g = ctx.createLinearGradient(0, py, 0, py - 560); g.addColorStop(0, 'rgba(56,232,255,.45)'); g.addColorStop(1, 'rgba(56,232,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(px - 50, py); ctx.lineTo(px - 300, py - 560); ctx.lineTo(px + 300, py - 560); ctx.lineTo(px + 50, py); ctx.fill();
    ctx.fillStyle = '#1a3550'; ctx.beginPath(); ctx.ellipse(px, py, 70, 16, 0, 0, 6.29); ctx.fill();
    ctx.translate(px, py - 360); ctx.scale(sc, sc); glow(ctx, CY, 18); ctx.strokeStyle = CY; ctx.lineWidth = 4 / sc;
    const wob = Math.sin(t * 9) * 3; ctx.translate(wob, 0);
    ctx.beginPath(); ctx.ellipse(0, 0, 220, 50, 0, 0, 6.29); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -30, 90, 55, 0, 3.14, 6.28); ctx.stroke();
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 50, -Math.sqrt(Math.max(0, 1 - (i * 50 / 220) ** 2)) * 50); ctx.lineTo(i * 50 * 1.1, 60); ctx.stroke(); }
    ctx.fillStyle = RD; for (let i = 0; i < 6; i++) { const a = t * 2 + i * 1.05; ctx.beginPath(); ctx.arc(Math.cos(a) * 200, Math.sin(a) * 40, 7, 0, 6.29); ctx.fill(); }
    noGlow(ctx); ctx.restore();
    ctx.save(); ctx.globalAlpha = k * .3; ctx.fillStyle = CY; for (let y = py - 560; y < py; y += 9) ctx.fillRect(px - 300, y + (t * 40 % 9), 600, 2); ctx.restore();
  }
  function ships(ctx, t, b) {                                                                        // giant ships over the red city
    const u = (t - b.redsky) / (b.redsky_end - b.redsky);
    for (const [x, y, s, d] of [[300, 260, 1.2, 0], [820, 140, .8, .3], [620, 470, 1.6, .1]]) {
      const yy = y + u * 90 * s - 260 * (1 - eo(clamp((u + d) * 3))), sx = 300 * s;
      ctx.save(); ctx.fillStyle = '#050003'; ctx.beginPath(); ctx.moveTo(x - sx, yy); ctx.lineTo(x - sx * .35, yy - 60 * s); ctx.lineTo(x + sx * .35, yy - 60 * s); ctx.lineTo(x + sx, yy); ctx.lineTo(x + sx * .45, yy + 50 * s); ctx.lineTo(x - sx * .45, yy + 50 * s); ctx.closePath(); ctx.fill();
      glow(ctx, RD, 24); ctx.fillStyle = RD; for (let i = -3; i <= 3; i++) { if ((Math.floor(t * 4) + i) % 3) { ctx.beginPath(); ctx.arc(x + i * sx * .22, yy + 30 * s, 8 * s, 0, 6.29); ctx.fill(); } }
      const g = ctx.createLinearGradient(0, yy + 50 * s, 0, yy + 700); g.addColorStop(0, 'rgba(255,40,60,.35)'); g.addColorStop(1, 'rgba(255,40,60,0)'); noGlow(ctx);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 60 * s, yy + 50 * s); ctx.lineTo(x - 200 * s, yy + 700); ctx.lineTo(x + 200 * s, yy + 700); ctx.lineTo(x + 60 * s, yy + 50 * s); ctx.fill(); ctx.restore();
    }
    if (Math.floor(t * 2.5) % 2) { ctx.fillStyle = 'rgba(255,20,40,.12)'; ctx.fillRect(0, 0, W, H); }   // alarm flashes
  }
  function core(ctx, t, b, k) {                                                                      // the energy core rising from the floor hatch
    const cx = 700, open = win(t, b.hatch, b.hatch + .9), rise = eo((t - b.hatch - .8) / 1.2), y = GROUND + 40 - rise * 300;
    ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(cx - 160 * open, GROUND - 4, 320 * open, 30);
    ctx.fillStyle = '#1b2742'; ctx.fillRect(cx - 160 - 160 * open, GROUND - 6, 160, 16); ctx.fillRect(cx + 160 * open, GROUND - 6, 160, 16);
    if (rise > 0) {
      ctx.beginPath(); ctx.rect(-50, -50, W + 100, GROUND); ctx.clip();
      ctx.fillStyle = '#16223c'; ctx.fillRect(cx - 55, y + 70, 110, 400);                             // pedestal
      const pulse = 1 + .08 * Math.sin(t * 6) + .5 * k, r = 70 * pulse, col = k > 0 ? '#bff8ff' : CY;
      const g = ctx.createRadialGradient(cx, y, 0, cx, y, r * 3.2); g.addColorStop(0, 'rgba(190,250,255,.95)'); g.addColorStop(.3, 'rgba(56,232,255,.55)'); g.addColorStop(1, 'rgba(56,232,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, y, r * 3.2, 0, 6.29); ctx.fill();
      glow(ctx, CY, 40); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, y, r, 0, 6.29); ctx.fill();
      ctx.strokeStyle = CY; ctx.lineWidth = 5; for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(cx, y); ctx.rotate(t * (1 + i * .6) + i); ctx.beginPath(); ctx.ellipse(0, 0, r * (1.7 + i * .3), r * .45, 0, 0, 6.29); ctx.stroke(); ctx.restore(); }
      noGlow(ctx);
    }
    ctx.restore(); return [cx, y];
  }
  function space(ctx, t, b) {
    sky(ctx, '#01020a', '#050a1e'); const R = rng(17); ctx.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { ctx.globalAlpha = .2 + R() * .8; ctx.fillRect(R() * W, R() * H, 2, 2); } ctx.globalAlpha = 1;
    const ex = 540, ey = 760, er = 260, u = (t - b.space) / (b.space_end - b.space);
    const g = ctx.createRadialGradient(ex - 80, ey - 90, 40, ex, ey, er); g.addColorStop(0, '#5fb0ff'); g.addColorStop(.7, '#1f5fb4'); g.addColorStop(1, '#0c2a5c');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 6.29); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, er, 0, 6.29); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.35)';                   // drifting cloud bands, no land drawn
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(ex - 300 + ((i * 140 + t * 25) % 600), ey - 200 + i * 75, 110, 16, -.2, 0, 6.29); ctx.fill(); } ctx.restore();
    const sr = er + 30 + 60 * eo((t - b.shield) / .8), sk = win(t, b.shield, b.shield + .3);                                     // the shield
    ctx.save(); ctx.globalAlpha = sk; glow(ctx, CY, 40); ctx.strokeStyle = CY; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(ex, ey, sr, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(56,232,255,.12)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(56,232,255,.35)';
    for (let a = 0; a < 6.28; a += .26) { ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * sr * .2, ey + Math.sin(a) * sr * .2); ctx.lineTo(ex + Math.cos(a) * sr, ey + Math.sin(a) * sr); ctx.stroke(); } noGlow(ctx); ctx.restore();
    // alien ships closing in, then bursting against the shield
    [[150, 330, 0], [930, 420, .25], [210, 1200, .5], [880, 1150, .15], [540, 300, .35]].forEach(([x, y, d], i) => {
      const tb = b.boom0 + d * 1.2, fly = clamp((t - b.space + 1) / 3), px = lerp(x + (x - ex) * .5, x, fly), py = lerp(y + (y - ey) * .5, y, fly);
      if (t < tb) { ctx.fillStyle = '#1a0408'; ctx.beginPath(); ctx.moveTo(px - 40, py); ctx.lineTo(px, py - 16); ctx.lineTo(px + 40, py); ctx.lineTo(px, py + 14); ctx.fill(); glow(ctx, RD, 14); ctx.fillStyle = RD; ctx.fillRect(px - 4, py - 3, 8, 6); noGlow(ctx); }
      else { const v = (t - tb) / .7; if (v < 1) { const r = 30 + 160 * eo(v); const gg = ctx.createRadialGradient(px, py, 0, px, py, r);
        gg.addColorStop(0, `rgba(255,255,220,${1 - v})`); gg.addColorStop(.4, `rgba(255,140,40,${.9 * (1 - v)})`); gg.addColorStop(1, 'rgba(255,40,40,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.29); ctx.fill(); } }
    });
  }
  function entityEye(ctx, t, b) {                                                                   // something vast, opening one eye in the dark
    const open = eo((t - b.eye) / 1.1) * (1 - win(t, b.eye_end - .5, b.eye_end)), cx = 540, cy = 760;
    if (open <= 0) return;
    ctx.save(); const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 520); g.addColorStop(0, `rgba(120,10,60,${.35 * open})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.beginPath(); ctx.moveTo(cx - 420, cy); ctx.quadraticCurveTo(cx, cy - 300 * open, cx + 420, cy); ctx.quadraticCurveTo(cx, cy + 300 * open, cx - 420, cy); ctx.clip();
    const ig = ctx.createRadialGradient(cx, cy, 10, cx, cy, 210); ig.addColorStop(0, '#ffb3d1'); ig.addColorStop(.35, '#c2185b'); ig.addColorStop(.8, '#3b0021'); ig.addColorStop(1, '#0a0006');
    ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(cx, cy, 210, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(cx, cy, 26 + 10 * Math.sin(t * 2), 170, 0, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  // glitch: shifted horizontal bands with colour fringes, deterministic from the frame
  function glitch(ctx, t, k) {
    if (k <= 0) return; const R = rng(Math.floor(t * 30) * 7 + 3); const cv = ctx.canvas;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 9 * k; i++) { const y = R() * H, h = 20 + R() * 120, dx = (R() - .5) * 160 * k; ctx.drawImage(cv, 0, y, W, h, dx, y, W, h);
      ctx.fillStyle = R() < .5 ? 'rgba(56,232,255,.18)' : 'rgba(255,61,242,.18)'; ctx.fillRect(0, y, W, h * .3); }
    ctx.restore();
  }
  // ───────── the cast in the lab
  // walking / running: legs and arms swing with phase; returns a pose patch
  const gait = (t, speed, amp = 1) => { const p = t * speed * 6.283, s = Math.sin(p), c = Math.cos(p);
    return { lB: [-.55 * s * amp, -.5 * Math.max(0, -c) * amp - .1], lF: [.55 * s * amp, -.5 * Math.max(0, c) * amp - .1], aB: [.5 * s * amp, .6], aF: [-.5 * s * amp, .6], dy: -Math.abs(Math.cos(p)) * 18 * amp }; };
  function alexAt(t, b) {
    const LIEP = { ...LIE, x: 250, gy: GROUND - 150, face: { eyes: 'closed', mouth: 'flat' } };
    let P = seq(t, [[b.wake, LIEP], [b.situp, { ...SIT, x: 250, gy: GROUND - 150, face: { eyes: 'sleepy', mouth: 'flat' } }],
      [b.standup, { ...STAND, x: 300, gy: GROUND, face: { eyes: 'open', mouth: 'flat' } }],
      [b.screen_on, { tilt: -.25, face: { eyes: 'shock', mouth: 'o' } }], [b.face_on + .8, { tilt: -.15, face: { eyes: 'open', mouth: 'flat' } }]]);
    if (t > b.situp && t < b.standup + .1) P.gy = lerp(GROUND - 150, GROUND, win(t, b.standup - .5, b.standup));
    if (t > b.jump - .1 && t < b.jump + .9) { const u = (t - b.jump + .1) / 1; P = { ...P, dy: -Math.sin(clamp(u) * Math.PI) * 150, aB: [-2.6, .3], aF: [2.6, .3], face: { eyes: 'shock', mouth: 'o' } }; }
    if (t > b.holo) P = { ...P, x: 300, f: 1, tilt: 0, face: { eyes: 'shock', mouth: 'flat' } };
    if (t > b.redsky_end) P = { ...P, face: { eyes: 'open', mouth: 'frown' } };
    if (t > b.hatch) P = { ...P, face: { eyes: 'shock', mouth: 'o' } };
    if (t > b.point - .3) P = mixP(P, { aF: [2.1, -2.2], aB: [-.6, .6], face: { eyes: 'shock', mouth: 'o' } }, win(t, b.point - .3, b.point));
    if (t > b.count30) P = { ...P, face: { eyes: 'determined', mouth: 'frown' } };
    if (t > b.run) { const u = win(t, b.run, b.touch - .2); P = { ...STAND, ...gait(t, 2.6, 1.1 * (1 - u * .9)), x: lerp(300, 560, u), f: 1, lean: .25, face: { eyes: 'determined', mouth: 'frown' } };
      if (t > b.touch - .2) P = { ...P, ...STAND, x: 560, lean: .15, aF: [1.75, -.1], aB: [-.4, .5], dy: 0, face: { eyes: 'determined', mouth: 'frown' } }; }
    if (t > b.cheer) P = seq(t, [[b.cheer, { ...STAND, x: 560, aB: [-2.7, .2], aF: [2.8, .2], dy: -60, face: { eyes: 'happy', mouth: 'grin' } }],
      [b.cheer + .6, { dy: 0 }], [b.red, { aB: [-.3, .4], aF: [.3, .4], face: { eyes: 'shock', mouth: 'o' } }], [b.red + 1.2, { tilt: -.2, face: { eyes: 'open', mouth: 'flat' } }]]);
    for (const id of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7']) if (isLine(t, id)) P.face = { ...P.face, mouth: 'talk' };
    return P;
  }
  let LINES = null;
  const isLine = (t, id) => { const l = LINES[id]; return l && t >= l.start && t < l.start + l.dur; };
  const aiTalk = t => { for (const l of window.TL.lines) if (l.who === 'ai' && t >= l.start && t < l.start + l.dur) return .5 + .5 * Math.abs(Math.sin(t * 9)); return 0; };

  function frame(ctx, t, b) {
    const sc = window.TL.scenes.find(s => t >= s.start && t < s.end) || window.TL.scenes[window.TL.scenes.length - 1];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // camera: one zoom per shot, centred on the subject
    let z = 1, cx = W / 2, cy = H / 2;
    const exterior = t < b.cut_lab || (t >= b.redsky && t < b.redsky_end) || (t >= b.space && t < b.space_end);
    if (t < b.cut_lab) { z = track(t, [[0, 1.0], [b.cut_lab, 1.12]]); cy = track(t, [[0, 900], [b.cut_lab, 1000]]); }
    else if (t >= b.redsky && t < b.redsky_end) { z = track(t, [[b.redsky, 1.0], [b.redsky_end, 1.08]]); }
    else if (t >= b.space && t < b.space_end) { z = track(t, [[b.space, 1.15], [b.space_end, .95]]); }
    else if (t < b.screen_on) { z = track(t, [[b.cut_lab, 1.5], [b.standup + .3, 1.15]]); cx = 330; cy = 860; }
    else if (t < b.holo) { z = track(t, [[b.screen_on, 1.0], [b.jump, 1.0], [b.jump + .1, 1.08], [b.holo, 1.05]]); cy = 860; }
    else if (t < b.hatch) { z = track(t, [[b.holo, 1.0], [LINES.i4.start, 1.0], [LINES.i4.start + LINES.i4.dur, 1.25]]); cx = lerp(540, 380, win(t, LINES.i4.start, LINES.i4.start + 2)); cy = lerp(860, 840, win(t, LINES.i4.start, LINES.i4.start + 2)); }
    else if (t < b.run) { z = track(t, [[b.hatch, 1.15], [b.core_up, 1.0], [b.count30, 1.0], [b.run, 1.1]]); cx = track(t, [[b.hatch, 640], [b.core_up, 560]]); cy = 860; }
    else if (t < b.black) { z = track(t, [[b.run, 1.1], [b.touch, 1.3], [b.space_end, 1.0], [b.red, 1.0], [b.red + .3, 1.12], [b.black, 1.3]]); cx = track(t, [[b.run, 560], [b.touch, 640], [b.space_end, 560], [b.red + .3, 540]]); cy = track(t, [[b.run, 860], [b.red + .3, 640]]); }
    if (!exterior && t < b.black) cy = Math.max(cy, GROUND - 90 / z);
    const shake = (t > b.surge && t < b.surge + .5 ? 22 * (1 - (t - b.surge) / .5) : 0) + (t > b.red && t < b.red + .4 ? 14 : 0) + (t > b.eye && t < b.eye + 1.4 ? 6 : 0);
    ctx.setTransform(z, 0, 0, z, W / 2 - cx * z + Math.sin(t * 91) * shake, H / 2 - cy * z + Math.cos(t * 77) * shake);
    if (t >= b.black) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); entityEye(ctx, t, b); }
    else if (t < b.cut_lab) {
      cityShot(ctx, t, b, false);
      robot(ctx, t, lerp(900, 640, win(t, b.robot, b.robot + 4)), win(t, b.robot, b.robot + .3));
      if (t > b.aieye) aiFace(ctx, t, 300, 520, 90, CY, 0, win(t, b.aieye, b.aieye + .4));
      if (t > b.empty) { ctx.strokeStyle = '#6d7fa3'; ctx.lineWidth = 6; ctx.strokeRect(150, 1090, 200, 18); ctx.beginPath(); ctx.moveTo(170, 1108); ctx.lineTo(170, 1150); ctx.moveTo(330, 1108); ctx.lineTo(330, 1150); ctx.stroke();
        ctx.fillStyle = '#9aa6bd'; ctx.beginPath(); ctx.ellipse(250, 1082, 40, 12, 0, 0, 6.29); ctx.fill(); ctx.fillRect(228, 1052, 44, 30); }                 // an empty bench, a left-behind hat
    } else if (t >= b.redsky && t < b.redsky_end) { cityShot(ctx, t, b, true); ships(ctx, t, b); }
    else if (t >= b.space && t < b.space_end) { space(ctx, t, b); }
    else {
      const redK = t > b.red ? 1 : 0;
      lab(ctx, t, b, redK);
      const mode = t > b.red ? 'red' : t > b.count30 && t < b.run + 1 ? 'count30' : t > b.dna && t < LINES.i5.start + LINES.i5.dur ? 'dna' : t > b.count10 && t < b.redsky ? 'count10' : 'face';
      screenOn(ctx, t, b, mode);
      hologram(ctx, t, b);
      let cp = null; if (t > b.hatch) cp = core(ctx, t, b, win(t, b.touch, b.touch + .3));
      figure(ctx, t, ALEX, alexAt(t, b));
      if (t > b.surge && t < b.surge + .5) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(200,250,255,${1 - (t - b.surge) / .5})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      if (redK) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(255,20,40,${.1 + .08 * Math.sin(t * 8)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      if (t < b.cut_lab + .6) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(0,0,0,${1 - win(t, b.cut_lab, b.cut_lab + .6)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    }
    // glitch cuts: into the lab, around both exterior shots, on the red alert, at the blackout
    const gk = [b.cut_lab, b.redsky, b.redsky_end, b.space, b.space_end, b.red, b.black].reduce((a, g) => a + (t > g - .18 && t < g + .25 ? 1 - Math.abs(t - g) / .25 : 0), 0);
    glitch(ctx, t, Math.min(1, gk));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  // shared with the soft-3D version (assets/world3d.js): pose logic and the 2D screen graphics
  window.Shared = { track, win, seq, mixP, place, joints, STAND, LIE, SIT, gait, alexAt, aiFace, screenOn, entityEye, ss, eo, ei, clamp, lerp, SCR, GROUND,
    init() { if (!LINES) { LINES = {}; for (const l of window.TL.lines) LINES[l.id] = l; } }, isLine: (t, id) => isLine(t, id), lines: () => LINES };
  window.Film = { W, H, draw(ctx, t) { if (!LINES) { LINES = {}; for (const l of window.TL.lines) LINES[l.id] = l; } frame(ctx, t, window.TL.beats); } };
})();
