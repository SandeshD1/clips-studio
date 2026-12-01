// "Aalsi Stickman Bana Hero": every frame drawn on a 1080×1920 canvas from absolute time t (seconds) alone.
// window.TL (assets/timeline.js) holds the voice starts and action beats; window.Film.draw(ctx, t) draws frame t.
// Rig: a pose is joint angles (radians) + position; limbs are smooth curves through their joints; faces are keyed states.
(function () {
  const W = 1080, H = 1920, LIFT = 250, GROUND = 1150, INK = '#141414', PAPER = '#fbfaf6';
  const B = () => window.TL.beats;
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
    ctx.fillStyle = C.villain ? C.color : PAPER; ctx.fill(); ctx.stroke();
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

  // ───────── effects
  const ALEX = { h: 380, lw: 12, color: INK, seed: 11 };
  const LITTLE = { h: 215, lw: 9, color: INK, seed: 23 };
  const VILLAIN = { h: 640, lw: 20, color: '#0b0b0b', villain: true, seed: 37 };
  function zzz(ctx, t, x, y, k = 1) {
    ctx.save(); ctx.fillStyle = INK; ctx.font = '900 52px "Archivo Black", Arial, sans-serif';
    for (let i = 0; i < 3; i++) { const u = (t * .55 + i / 3) % 1; ctx.globalAlpha = k * Math.sin(u * Math.PI);
      ctx.font = `900 ${30 + u * 40}px "Archivo Black", Arial, sans-serif`; ctx.fillText('Z', x + u * 90 + Math.sin(u * 6 + i) * 12, y - u * 170); }
    ctx.restore();
  }
  function star(ctx, x, y, r, n = 5, fill = '#ffd23f', stroke = INK, rot = 0) {
    ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n - Math.PI / 2, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = stroke; ctx.stroke();
  }
  function burst(ctx, t, x, y, t0, size = 1) {
    const u = (t - t0) / .45; if (u < 0 || u > 1) return;
    ctx.save(); ctx.globalAlpha = 1 - ei(u); const r = (60 + 140 * eo(u)) * size;
    ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, rr = i % 2 ? r * .5 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = INK; ctx.font = `900 ${Math.round(70 * size)}px "Archivo Black", Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(size > 1.1 ? 'POW!' : 'BONK!', x, y); ctx.restore();
  }
  function sweat(ctx, t, x, y, t0, t1) { if (t < t0 || t > t1) return; const u = ((t - t0) * 1.4) % 1;
    ctx.save(); ctx.fillStyle = '#3aa0ff'; ctx.globalAlpha = 1 - u * .6; const yy = y + u * 40; ctx.beginPath(); ctx.moveTo(x, yy - 26); ctx.quadraticCurveTo(x + 16, yy, x, yy + 10); ctx.quadraticCurveTo(x - 16, yy, x, yy - 26); ctx.fill(); ctx.restore(); }
  function speedLines(ctx, t, cx, cy, k, seed = 3) { if (k <= 0) return;
    ctx.save(); ctx.strokeStyle = INK; ctx.lineCap = 'round'; const n = Math.floor(t * 12);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + hash(i + n) * .2, r0 = 420 + hash(i * 3 + n) * 160, r1 = r0 + 140 + hash(i * 7 + n) * 260;
      ctx.globalAlpha = k * .55; ctx.lineWidth = 4 + hash(i + seed) * 8; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke(); }
    ctx.restore(); }
  function bubble(ctx, t, x, y, k) { if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = clamp(k); ctx.translate(x, y); ctx.scale(back(k), back(k)); ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; ctx.arc(Math.cos(a) * 150, Math.sin(a) * 85, 55, a - 1.2, a + 1.2); } ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const [dx, dy, r] of [[-140, 120, 22], [-180, 170, 13]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, 6.29); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = INK; ctx.font = '900 64px "Archivo Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('KAAM', 30, -8);
    ctx.lineWidth = 6; ctx.strokeRect(-150, -40, 56, 40); ctx.beginPath(); ctx.moveTo(-160, 4); ctx.lineTo(-84, 4); ctx.stroke();     // a tiny laptop
    ctx.restore(); }
  function banana(ctx, x, y, a = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#ffd84a'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(s * 40, -22, s * 70, 4); ctx.quadraticCurveTo(s * 38, -4, 0, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(0, 0, 18, 12, 0, 0, 6.29); ctx.fill(); ctx.stroke(); ctx.restore(); }
  function clock(ctx, x, y, hour, min, pop) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1 + pop * .25, 1 + pop * .25); ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 90, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; ctx.beginPath(); ctx.moveTo(Math.sin(a) * 72, -Math.cos(a) * 72); ctx.lineTo(Math.sin(a) * 82, -Math.cos(a) * 82); ctx.stroke(); }
    const ha = (hour % 12 + min / 60) / 12 * 6.283, ma = min / 60 * 6.283; ctx.lineCap = 'round';
    ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(ha) * 44, -Math.cos(ha) * 44); ctx.stroke();
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(ma) * 66, -Math.cos(ma) * 66); ctx.stroke();
    ctx.fillStyle = '#d94a3a'; ctx.font = '900 40px "Archivo Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`${hour}:00`, 0, 140); ctx.restore();
  }
  function room(ctx, rug = true) {
    ctx.fillStyle = PAPER; ctx.fillRect(-2000, -2000, 6000, 6000);
    ctx.strokeStyle = '#cfcac0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-2000, GROUND + 4); ctx.lineTo(4000, GROUND + 4); ctx.stroke();
    if (rug) { ctx.fillStyle = '#efe7da'; ctx.beginPath(); ctx.ellipse(470, GROUND + 26, 300, 34, 0, 0, 6.29); ctx.fill(); }
  }
  // walking / running: legs and arms swing with phase; returns a pose patch
  const gait = (t, speed, amp = 1) => { const p = t * speed * 6.283, s = Math.sin(p), c = Math.cos(p);
    return { lB: [-.55 * s * amp, -.5 * Math.max(0, -c) * amp - .1], lF: [.55 * s * amp, -.5 * Math.max(0, c) * amp - .1], aB: [.5 * s * amp, .6], aF: [-.5 * s * amp, .6], dy: -Math.abs(Math.cos(p)) * 18 * amp }; };

  // ───────── camera
  let CAM = { cx: 540, cy: 900, z: 1, shake: 0 };
  function camera(ctx, t, c) {
    const sh = c.shake ? [Math.sin(t * 91) * c.shake, Math.cos(t * 77) * c.shake] : [0, 0];
    ctx.setTransform(c.z, 0, 0, c.z, W / 2 - c.cx * c.z + sh[0], H / 2 - c.cy * c.z + sh[1] - LIFT);
  }
  const shakeAt = (t, hits, amt = 18, d = .35) => hits.reduce((a, h) => a + (t >= h && t < h + d ? amt * (1 - (t - h) / d) : 0), 0);

  // ───────── scenes
  function s1(ctx, t, b) {
    const c = { cx: track(t, [[0, 470], [2.6, 520]]), cy: track(t, [[0, 1020], [2.6, 880]]), z: track(t, [[0, 1.75], [2.6, 1.0], [b.roll0, 1.0], [b.roll1, 1.05]]) };
    camera(ctx, t, c); room(ctx);
    const hour = t < b.clock11 - .3 ? 10 : 11, pop = Math.max(win(t, b.clock10, b.clock10 + .15) - win(t, b.clock10 + .15, b.clock10 + .5), win(t, b.clock11, b.clock11 + .15) - win(t, b.clock11 + .15, b.clock11 + .5));
    if (t > b.clock10 - .2) clock(ctx, 800, 470, hour, t < b.clock11 - .3 ? 0 : Math.round(track(t, [[b.clock11 - .3, 0], [b.clock11, 0]])), pop);
    // Alex: scrolls, yawns and stretches, eats toast, imagines work, flops; reaches for the phone with a foot; rolls to it
    const roll = win(t, b.roll0, b.roll1);
    let P = seq(t, [[0, { ...LIE, x: 470, face: { eyes: 'open', mouth: 'flat' }, hold: 'phone' }],
      [b.wake, { aF: [2.4, -1.3] }], [b.wake + .4, { aB: [2.9, .1], aF: [3.0, .0], face: { eyes: 'closed', mouth: 'yawn' }, hold: null }],
      [b.wake + 1.5, { aB: [.3, .2], aF: [2.2, -1.4], face: { eyes: 'sleepy', mouth: 'flat' } }],
      [b.toast, { hold: 'toast', aF: [2.6, -1.7], face: { eyes: 'happy', mouth: 'talk' } }],
      [b.work - .2, { hold: null, aF: [2.2, -1.2], face: { eyes: 'open', mouth: 'flat' } }],
      [b.work + .3, { face: { eyes: 'shock', mouth: 'o' } }],
      [b.flop, { aB: [1.6, .1], aF: [1.5, .1], lB: [.4, -.1], lF: [.5, -.1], face: { eyes: 'dizzy', mouth: 'wobble' } }],
      [b.remote0, { face: { eyes: 'open', mouth: 'flat' } }],
      [b.remote0 + .6, { lF: [.22, .05], lB: [.1, -.2], aB: [.9, .2], face: { eyes: 'determined', mouth: 'flat' } }],
      [b.remote1 - .5, { lF: [.3, .1], aB: [1.0, .3] }],
      [b.remote1, { lF: [.05, -.1], aB: [.3, .2], face: { eyes: 'sleepy', mouth: 'frown' } }],
      [b.roll0 - 1.4, { face: { eyes: 'happy', mouth: 'grin' } }],
      [b.roll1, { aF: [2.4, -1.3], hold: 'phone', face: { eyes: 'happy', mouth: 'smile' } }]]);
    if (t > b.remote0 && t < b.roll0) P = { ...P, x: 470 + 40 * (win(t, b.remote0 + .4, b.remote0 + 1) - win(t, b.remote1 - .2, b.remote1 + .3)) };
    if (t >= b.roll0 && t < b.roll1) P = { ...P, rot: -Math.PI / 2 + roll * Math.PI * 4, x: lerp(470, 680, roll), aB: [.4, .3], aF: [.4, .3], lB: [.1, 0], lF: [.1, 0], hold: null };
    if (t >= b.roll1) P = { ...P, x: 680 };
    if (t > b.n1start && t < b.n1start + 3.6 || isLine(t, 'a1')) P.face = { ...P.face, mouth: 'talk' };
    const J = figure(ctx, t, ALEX, P);
    // the phone that slips away on the flop, waiting on the floor until he rolls to it
    if (t >= b.flop + .3 && t < b.roll1) { const u = eo((t - b.flop - .3) / .5), x = lerp(J.hF[0] + 40, 790, u);
      ctx.save(); ctx.translate(x, GROUND - 10); ctx.rotate(u * 1.4); ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-50, -30, 100, 60, 10); ctx.fill(); ctx.fillStyle = '#9fd3ff'; ctx.fillRect(-41, -22, 82, 44); ctx.restore(); }
    bubble(ctx, t, 640, 520, win(t, b.work, b.work + .3) * (1 - win(t, b.flop, b.flop + .3)));
    sweat(ctx, t, J.head[0] + 70, J.head[1] - 40, b.flop, b.remote0 + .5);
    sweat(ctx, t, J.head[0] + 60, J.head[1] - 40, b.remote0 + 1.2, b.remote1 + .4);
  }
  function s2(ctx, t, b) {
    const zout = win(t, b.villain_in, b.villain_in + 1.4);
    const c = { cx: lerp(track(t, [[b.nap, 690], [b.little_in, 720]]), 720, zout), cy: lerp(980, 860, zout), z: lerp(track(t, [[b.nap, 1.05], [b.little_in, 1.25]]), .78, zout), shake: shakeAt(t, b.steps, 14) };
    camera(ctx, t, c); room(ctx);
    const wake = win(t, b.wakeup, b.wakeup + .6);
    let A = mixP({ ...LIE, x: 720, hold: 'phone', aF: [1.7, -.6], face: { eyes: 'closed', mouth: 'o' } }, { ...SIT, x: 690, face: { eyes: 'sleepy', mouth: 'frown' }, hold: null }, wake);
    A.face = wake > .5 ? { eyes: 'sleepy', mouth: 'frown' } : { eyes: 'closed', mouth: 'o' };
    if (t > b.steps[0] && t < b.wakeup) A.dy = -Math.max(0, ...b.steps.map(s => t > s && t < s + .25 ? (1 - (t - s) / .25) * 22 : 0));   // bounced by the stomps
    if (isLine(t, 'a2')) A = { ...A, face: { eyes: 'sleepy', mouth: 'talk' }, aF: [1.8 + Math.sin(t * 6) * .3, -.4] };
    const JA = figure(ctx, t, ALEX, A);
    if (t < b.wakeup) zzz(ctx, t, JA.head[0] + 20, JA.head[1] - 40, 1 - wake);
    // the little one runs in panicking, laps once around Alex, then hides behind him
    const lx = track(t, [[b.little_in, 1250], [b.little_in + 1.0, 980], [b.little_in + 1.8, 560], [b.hide, 470]]);
    const runningL = t < b.hide + .3, fL = t < b.little_in + 1.9 ? -1 : (t < b.hide ? -1 : 1);
    let L = { ...STAND, x: lx, f: fL, ...(runningL ? gait(t, 3.2, 1.2) : {}), lean: runningL ? .3 : 0,
      aB: runningL ? [-2.6 + Math.sin(t * 20) * .5, .3] : [-.4, 1.2], aF: runningL ? [2.6 + Math.cos(t * 19) * .5, .3] : [.6, 1.4],
      face: { eyes: t < b.hide ? 'shock' : 'cry', mouth: isLine(t, 'l1') ? 'talk' : 'o' } };
    if (!runningL) L = { ...L, ...mixP(STAND, { lB: [.9, -1.6], lF: [1.2, -1.8], lean: .25 }, 1), dy: Math.sin(t * 40) * 3, x: lx, f: 1 };
    if (t > b.little_in) figure(ctx, t, LITTLE, L);
    // the villain stomps in from the right
    const vx = track(t, [[b.villain_in, 1500], [b.steps[5] + .2, 940]], u => u);
    const stomping = t > b.villain_in && t < b.steps[5] + .3, ph = stomping ? (t - b.villain_in) / .6 : 0;
    const V = { ...STAND, x: vx, f: -1, lean: .12, ...(stomping ? gait(ph / 6, 6.283 / 6.283, .7) : {}),
      aB: [-.5, -1.2], aF: [.5, -1.4], face: { eyes: 'angry', mouth: 'evil' } };
    if (t > b.villain_in) figure(ctx, t, VILLAIN, V);
  }
  function s3(ctx, t, b) {
    // Alex sneaks away, looks back, sees the little one crying, makes up his mind; jumps up with a stick; the villain looms
    const ax = track(t, [[b.tiptoe0, 690], [b.lookback, 330]]);
    const onCry = win(t, b.crying, b.crying + .4) * (1 - win(t, b.resolve, b.resolve + .4));
    const loom = win(t, b.villain_loom, b.villain_loom + .5) * (1 - win(t, b.a4start - .1, b.a4start + .3));
    let c = { cx: lerp(ax + 60, 820, onCry), cy: lerp(900, 980, onCry), z: lerp(1.05, 1.5, onCry) };
    if (t > b.transform0) c = { cx: track(t, [[b.transform0, 420], [b.transform1, 560]]), cy: 860, z: track(t, [[b.transform0, 1.15], [b.transform1, .92]]) };
    if (loom > 0) c = { cx: lerp(c.cx, 900, loom), cy: lerp(c.cy, 560, loom), z: lerp(c.z, 1.25, loom) };
    c.shake = shakeAt(t, [b.transform1], 22);
    camera(ctx, t, c); room(ctx, false);
    speedLines(ctx, t, 330, 900, win(t, b.transform0, b.transform0 + .2) * (1 - win(t, b.transform1 + .3, b.transform1 + .8)));
    // the stick waiting on the floor
    if (t < b.transform0 + .8) { ctx.save(); ctx.strokeStyle = '#7a4a1f'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(150, GROUND - 6); ctx.lineTo(380, GROUND - 14); ctx.stroke(); ctx.restore(); }
    const sneaking = t < b.lookback;
    let A = sneaking ? { ...SNEAK, x: ax, f: -1, ...(t > b.tiptoe0 ? gait(t, 1.2, .9) : {}), aB: [-.9, 1.6], aF: [.9, 1.4], face: { eyes: 'open', mouth: 'flat' } }
                     : { ...STAND, x: 330, f: -1, tilt: -.3, face: { eyes: 'open', mouth: 'flat' } };
    if (t > b.lookback) A = { ...A, f: 1, tilt: .2 };
    if (t > b.resolve) A = { ...A, f: 1, tilt: 0, face: { eyes: 'determined', mouth: 'frown' }, lean: -.05 };
    if (t > b.transform0) {
      const j = (t - b.transform0) / (b.transform1 - b.transform0);
      A = seq(t, [[b.transform0, { ...STAND, x: 330, f: 1, lB: [.6, -1.2], lF: [.8, -1.4], face: { eyes: 'determined', mouth: 'frown' } }],
        [b.transform0 + .35, { dy: -0, lB: [.8, -1.6], lF: [1.0, -1.7], aB: [-.6, .4], aF: [.8, 1.4] }],
        [b.transform0 + .8, { dy: -260, lB: [-.2, -.6], lF: [.4, -.9], aF: [2.0, -.5], hold: 'stick' }],
        [b.transform1, { ...HERO, x: 330, dy: 0, hold: 'stick', face: { eyes: 'determined', mouth: 'grin' } }]]);
      A.x = 330 + j * 0;
      if (t < b.transform0 + .8) A.hold = t > b.transform0 + .55 ? 'stick' : null;
    }
    if (isLine(t, 'a3')) A = { ...A, face: { eyes: 'determined', mouth: 'talk' } };
    if (t > b.a4start) A = seq(t, [[b.a4start, { ...HERO, x: 330, hold: 'stick', face: { eyes: 'open', mouth: 'grin' } }], [b.shrug, { ...SHRUG, x: 330, hold: 'stick', face: { eyes: 'open', mouth: 'wobble' } }]]);
    if (isLine(t, 'a4')) A.face = { ...A.face, mouth: t < b.shrug ? 'talk' : 'wobble' };
    const JA = figure(ctx, t, ALEX, A);
    sweat(ctx, t, JA.head[0] - 70, JA.head[1] - 50, b.shrug, b.a4start + 2.4);
    // the little one, crying by the villain's feet
    figure(ctx, t, LITTLE, { ...STAND, x: 760, f: -1, lB: [.9, -1.6], lF: [1.2, -1.8], lean: .25, aB: [2.4, -2.4], aF: [2.6, -2.6], tilt: .2, dy: Math.sin(t * 30) * 2, face: { eyes: 'cry', mouth: 'wobble' } });
    // the villain: lurks, then leans in to sneer
    const V = mixP({ ...STAND, x: 960, f: -1, lean: .08, aB: [-.5, -1.2], aF: [.5, -1.4], face: { eyes: 'angry', mouth: 'evil' } },
      { lean: .45, tilt: -.25, aF: [1.2, .8] }, win(t, b.villain_loom, b.villain_loom + .5) * (1 - win(t, b.a4start + .2, b.a4start + .7)));
    if (isLine(t, 'v1')) V.face = { eyes: 'angry', mouth: 'roar' };
    figure(ctx, t, VILLAIN, V);
  }
  function s4(ctx, t, b) {
    const flying = win(t, b.fly0, b.fly1);
    const c = { cx: track(t, [[b.roar, 620], [b.windup, 600], [b.kick, 520], [b.land, 470]]), cy: track(t, [[b.kick, 880], [b.land, 900]]), z: track(t, [[b.roar, 1.0], [b.windup, 1.0], [b.kick, 1.12], [b.land, 1.0]]), shake: shakeAt(t, [b.roar, b.kick, b.land], 24, .45) };
    camera(ctx, t, c); room(ctx, false);
    if (t < b.slip + .1) banana(ctx, 300, GROUND - 6, -.2);
    else { const u = win(t, b.slip, b.slip + .7); banana(ctx, lerp(300, 120, u), GROUND - 6 - Math.sin(u * Math.PI) * 300, -.2 + u * 9); }
    // Alex: yawns under punch 1, ducks punch 2, bonks (the stick bends), backs onto the banana, slips, kicks, lands, dazed
    let A = seq(t, [[b.roar - .2, { ...HERO, x: 470, hold: 'stick', face: { eyes: 'shock', mouth: 'o' } }],
      [b.duck1, { ...STAND, x: 470, lean: -.7, tilt: -.4, aB: [-2.8, 0], aF: [2.9, 0], lF: [.5, -.6], hold: null, face: { eyes: 'closed', mouth: 'yawn' } }],
      [b.duck1 + .7, { ...STAND, x: 470, hold: 'stick', face: { eyes: 'open', mouth: 'flat' } }],
      [b.duck2, { ...STAND, x: 470, lean: 1.0, lB: [.9, -1.6], lF: [1.1, -1.8], aF: [1.6, .6], hold: null, face: { eyes: 'shock', mouth: 'o' } }],
      [b.duck2 + .6, { ...STAND, x: 470, hold: 'stick', face: { eyes: 'determined', mouth: 'grin' } }],
      [b.bonk - .25, { aF: [3.0, .4], lean: -.2 }],
      [b.bonk, { aF: [1.6, -.2], lean: .25, hold: 'bent', bentAt: b.bonk, face: { eyes: 'happy', mouth: 'grin' } }],
      [b.bonk + .8, { face: { eyes: 'open', mouth: 'wobble' } }],
      [b.backstep, { x: 340, lean: -.2, aF: [1.2, .5], face: { eyes: 'shock', mouth: 'o' } }],
      [b.slip, { x: 320 }]]);
    if (t > b.slip) {                                                                 // slip: feet fly up, the front foot meets the chin
      const u = win(t, b.slip, b.slip + .25);
      A = { ...A, hold: null, x: lerp(320, 360, u), rot: lerp(0, -1.9, u), lF: [lerp(.06, 2.4, u), 0], lB: [lerp(-.06, 1.2, u), -.4], aB: [-2.6, .4], aF: [2.2, .4], dy: -Math.sin(u * Math.PI) * 120, face: { eyes: 'shock', mouth: 'o' } };
      if (t > b.land) { const k = win(t, b.land, b.land + .2); A = { ...A, rot: -Math.PI / 2, lF: [lerp(2.4, .3, k), -.2], lB: [.2, -.1], dy: 0, aB: [.5, .3], aF: [.7, .3], face: { eyes: 'dizzy', mouth: 'wobble' } }; }
      if (t > b.thumbs - .4) A = mixP(A, { ...SIT, x: 380, f: 1, aF: [2.2, -2.0], face: { eyes: 'happy', mouth: 'grin' } }, win(t, b.thumbs - .4, b.thumbs));
    }
    if (isLine(t, 'a5')) A.face = { ...A.face, mouth: 'talk' };
    const JA = figure(ctx, t, ALEX, A);
    if (t > b.land && t < b.thumbs) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.09; star(ctx, JA.head[0] + Math.cos(a) * 70, JA.head[1] - 50 + Math.sin(a) * 18, 18, 5, '#ffd23f', INK, t * 3); }
    if (t > b.thumbs) { star(ctx, JA.hF[0], JA.hF[1] - 30, 22, 5, '#ffd23f', INK, 0); }
    // the villain: roars, punches twice, takes the bonk, lunges for the big one, gets kicked into the sky
    let V = seq(t, [[b.roar - .3, { ...STAND, x: 820, f: -1, lean: .08, aB: [-.5, -1.2], aF: [.5, -1.4], face: { eyes: 'angry', mouth: 'evil' } }],
      [b.roar, { aB: [-2.6, .3], aF: [2.7, .3], lean: -.1, face: { eyes: 'angry', mouth: 'roar' } }],
      [b.punch1 - .35, { aF: [-.6, 1.6], lean: -.1 }], [b.punch1, { aF: [1.75, 0], lean: .35, x: 760, face: { eyes: 'angry', mouth: 'roar' } }],
      [b.punch1 + .5, { aF: [.5, -1.4], lean: .08, x: 780 }],
      [b.punch2 - .35, { aB: [-.6, 1.6] }], [b.punch2, { aB: [1.6, 0], aF: [-.4, .8], lean: .4, x: 740 }],
      [b.punch2 + .5, { aB: [-.5, -1.2], aF: [.5, -1.4], lean: .08, x: 760, face: { eyes: 'angry', mouth: 'evil' } }],
      [b.bonk + .1, { tilt: .25, face: { eyes: 'sleepy', mouth: 'flat' } }], [b.bonk + 1.0, { tilt: 0, face: { eyes: 'angry', mouth: 'evil' } }],
      [b.windup, { aF: [-1.2, 1.4], lean: -.15, face: { eyes: 'angry', mouth: 'roar' } }],
      [b.kick - .05, { aF: [1.4, 0], lean: 1.05, tilt: -.4, x: 600 }]]);
    if (t > b.kick) { const u = win(t, b.fly0, b.fly1);
      V = { ...V, x: lerp(600, 1700, u), dy: -eo(u) * 1500, rot: u * 9, face: { eyes: 'dizzy', mouth: 'o' } }; }
    if (isLine(t, 'v2')) V.face = { eyes: 'dizzy', mouth: 'talk' };
    let JV = null; if (t < b.fly1) { ctx.save(); const s = t > b.kick ? lerp(1, .25, win(t, b.fly0, b.fly1)) : 1; ctx.translate(V.x, GROUND); ctx.scale(s, s); ctx.translate(-V.x, -GROUND); JV = figure(ctx, t, VILLAIN, V); ctx.restore(); }
    burst(ctx, t, 700, 520, b.bonk, .8);
    burst(ctx, t, 560, 720, b.kick, 1.3);
    if (t > b.twinkle - .05 && t < b.twinkle + .7) { const u = (t - b.twinkle) / .7; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - u * u; star(ctx, 860, 380, 46 * back(Math.min(1, u * 3)), 4, '#ffffff', INK, u * 2); ctx.restore(); }
  }
  function s5(ctx, t, b) {
    const c = { cx: track(t, [[b.hug, 520], [b.home0, 520], [b.asleep, 500]]), cy: track(t, [[b.hug, 860], [b.asleep, 900]]), z: track(t, [[b.hug, 1.15], [b.home0, 1.1], [b.asleep + 1, .95]]) };
    camera(ctx, t, c); room(ctx);
    const homing = win(t, b.home0, b.liedown);
    let A = seq(t, [[b.hug - .2, { ...STAND, x: 560, f: -1, aB: [-.6, .8], aF: [1.4, .6], face: { eyes: 'open', mouth: 'smile' } }],
      [b.yawn, { aB: [-2.9, .2], aF: [2.9, .2], lean: -.15, face: { eyes: 'closed', mouth: 'yawn' } }],
      [b.yawn + 1.2, { ...STAND, x: 560, f: -1, face: { eyes: 'sleepy', mouth: 'smile' } }]]);
    if (t > b.home0) A = { ...A, ...gait(t, .9, .6), x: lerp(560, 470, homing), f: -1, lean: .15, face: { eyes: 'sleepy', mouth: 'flat' } };
    if (t > b.liedown) A = mixP({ ...STAND, x: 470, f: 1 }, { ...LIE, x: 470, face: { eyes: 'closed', mouth: 'o' } }, win(t, b.liedown, b.liedown + .4));
    if (t > b.liedown + .4) A.face = { eyes: 'closed', mouth: 'o' };
    if (isLine(t, 'a6')) A.face = { ...A.face, mouth: t > b.yawn && t < b.yawn + 1 ? 'yawn' : 'talk' };
    A.medal = win(t, b.medal, b.medal + .4);
    const JA = figure(ctx, t, ALEX, A);
    if (t > b.asleep) zzz(ctx, t, JA.head[0] + 20, JA.head[1] - 40);
    // the little one: runs in, hugs, then stands guard proudly with a little salute
    const hugging = t < b.home0;
    const lx = track(t, [[b.hug - .4, 900], [b.hug, 650], [b.home0, 650], [b.liedown + .6, 720]]);
    let L = { ...STAND, x: lx, f: -1, aB: [-1.4, .9], aF: [1.3, .9], dy: hugging ? -Math.abs(Math.sin(t * 7)) * 30 : 0, face: { eyes: 'happy', mouth: isLine(t, 'l2') ? 'talk' : 'grin' } };
    if (!hugging) L = { ...L, f: -1, aF: [2.6, -2.3], aB: [-.2, .2], face: { eyes: 'happy', mouth: 'smile' } };
    figure(ctx, t, LITTLE, L);
    if (hugging && t > b.hug) for (let i = 0; i < 3; i++) { const u = ((t - b.hug) * .8 + i / 3) % 1; ctx.save(); ctx.globalAlpha = Math.sin(u * Math.PI); heart(ctx, 600 + Math.sin(u * 5 + i) * 60, 760 - u * 220, 26 + i * 6); ctx.restore(); }
    if (t > b.medal && t < b.medal + .8) { const u = (t - b.medal) / .8; ctx.save(); ctx.globalAlpha = 1 - u; star(ctx, JA.sh[0] + 60, JA.sh[1] - 20, 30 * back(Math.min(1, u * 3)), 4, '#fff7c2', '#a77700'); ctx.restore(); }
  }
  function heart(ctx, x, y, s) { ctx.fillStyle = '#e8414c'; ctx.beginPath(); ctx.moveTo(x, y + s * .9); ctx.bezierCurveTo(x - s * 1.6, y - s * .2, x - s * .6, y - s * 1.4, x, y - s * .4); ctx.bezierCurveTo(x + s * .6, y - s * 1.4, x + s * 1.6, y - s * .2, x, y + s * .9); ctx.fill(); }
  function outro(ctx, t, b) {
    camera(ctx, t, { cx: 540, cy: 960 - 250, z: 1 }); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#cfcac0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 1204); ctx.lineTo(W, 1204); ctx.stroke();
    const J = figure(ctx, t, { ...ALEX, h: 230, lw: 8 }, { ...LIE, x: 520, gy: 1200, face: { eyes: 'closed', mouth: 'o' }, medal: 1 });
    zzz(ctx, t, J.head[0] + 10, J.head[1] - 30, .8);
  }

  // which line is being spoken at t (for talking mouths)
  let LINES = null;
  const isLine = (t, id) => { const l = LINES[id]; return l && t >= l.start && t < l.start + l.dur; };
  window.Film = {
    W, H,
    draw(ctx, t) {
      if (!LINES) { LINES = {}; for (const l of window.TL.lines) LINES[l.id] = l; }
      const b = { ...B(), n1start: LINES.n1.start, a4start: LINES.a4.start, medal: LINES.n5.start + 3.9 };
      const sc = window.TL.scenes.find(s => t >= s.start && t < s.end) || window.TL.scenes[window.TL.scenes.length - 1];
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
      ({ s1, s2, s3, s4, s5, outro })[sc.id](ctx, t, b);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
})();
