// Page: every frame is Canvas 2D (wall, slates, chalk, wet band, wipe, light), then a WebGL2 post pass
// (camera motion blur, vignette, grade). window.render(t) depends on t only.
import { clamp, lerp, ss, eio } from '/core/lib.js';
import { bake, drawStroke, n1, rng } from './chalk.js';
import { installDeposit, grainTile } from './r2d.js';
import { Post } from './post.js';
import { loadSvgFont } from './hand.js';
import { bakeWall, bakeSlate, WALL, PW, BH } from './stage.js';
import { drawFront } from './props.js';

const Q = new URLSearchParams(location.search), W = innerWidth, H = innerHeight;
const cv = document.getElementById('c');
cv.width = W; cv.height = H;
await loadSvgFont('fonts/' + (Q.get('font') || 'EMSDelight') + '.svg');
await loadSvgFont('fonts/EMSCasualHand.svg', 'child');
installDeposit();

if (Q.has('lab')) { await import('./lab.js').then(m => m.run(cv, W, H, Q)); }
else {
  const { build } = await import('./film.js');
  const F = build(W, H);
  for (const s of F.S) bake(s, s.o.R || 2);
  window.DUR = F.DUR; window.EV = F.EV;

  // ───────── static pictures
  const WALLI = bakeWall();
  const BACK = bakeSlate(PW + 140, BH, 61), FR = bakeSlate(PW, BH, 71, true), FL = bakeSlate(PW, BH, 81, true);
  const TILE = grainTile();

  const post = new Post(cv, W, H);
  const main = new OffscreenCanvas(W, H), mx = main.getContext('2d');
  const la = new OffscreenCanvas(W, H), lx = la.getContext('2d');
  const PAT = mx.createPattern(TILE, 'repeat');
  const KS = W / 1920;                                    // camera scales are given for a 1920-wide frame
  const view = c0 => { const c = { ...c0, s: c0.s * KS }; return { ...c, m: [c.s, 0, 0, c.s, W / 2 - c.cx * c.s, H / 2 - c.cy * c.s], toScreen: (x, y) => [W / 2 + (x - c.cx) * c.s, H / 2 + (y - c.cy) * c.s], W, H }; };

  function drawWipeHaze(ctx, t, ox) {
    const w = F.wipe; if (t <= w.t0) return null;
    const P = w.path, n = Math.max(2, Math.round(P.length * clamp((t - w.t0) / (w.t1 - w.t0))));
    const p = new Path2D(); P.slice(0, n).forEach(([x, y], i) => i ? p.lineTo(x + ox, y) : p.moveTo(x + ox, y));
    return p;
  }

  function frame(t) {
    const c = F.camAt(t), v = view(c), ox = F.slideX(t);
    mx.setTransform(1, 0, 0, 1, 0, 0); mx.globalCompositeOperation = 'source-over'; mx.globalAlpha = 1; mx.filter = 'none';
    mx.fillStyle = '#000'; mx.fillRect(0, 0, W, H);
    mx.setTransform(...v.m); mx.imageSmoothingQuality = 'high';
    mx.drawImage(WALLI.cv, WALL[0], WALL[1], WALL[2], WALL[3]);
    // back board and its chalk (only ever seen once the panel has moved)
    if (ox > 1) {
      mx.drawImage(BACK.cv, -BACK.m, 0, BACK.cv.width, BH);
      for (const s of F.S) if (s.layer === 'BK' && t > s.t0) drawStroke(mx, s, t);
    }
    // FR (static), then FL on its offset with a soft occlusion shadow on what is behind its left edge
    mx.drawImage(FR.cv, PW - FR.m, 0, FR.cv.width, BH);
    for (const s of F.S) if (s.layer === 'FR' && t > s.t0) drawStroke(mx, s, t);           // the clean panel behind (end card)
    if (ox > 1) { const g = mx.createLinearGradient(ox - 60, 0, ox, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); mx.fillStyle = g; mx.fillRect(ox - 60, 0, 60, BH); }
    mx.drawImage(FL.cv, ox - FL.m, 0, FL.cv.width, BH);
    // front-panel chalk: kept strokes straight onto the frame; wiped ones on their own layer
    const focus = 0;
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, W, H); lx.filter = 'none'; lx.globalCompositeOperation = 'source-over';
    lx.setTransform(v.m[0], 0, 0, v.m[3], v.m[4] + ox * v.s, v.m[5]);
    const hp = drawWipeHaze(mx, t, 0);
    for (const s of F.S) if (s.layer === 'FL' && s.phase === 'pre' && (!hp || s.wiped) && t > s.t0) drawStroke(lx, s, t);
    if (hp) {
      const ww = F.wipe.w;
      lx.globalCompositeOperation = 'destination-out'; lx.filter = `blur(${Math.max(1, 16 * v.s)}px)`; lx.lineCap = 'round'; lx.lineJoin = 'round'; lx.lineWidth = ww; lx.strokeStyle = '#000';
      lx.stroke(hp); lx.globalCompositeOperation = 'source-over'; lx.filter = 'none';
      for (const s of F.S) if (s.layer === 'FL' && s.phase === 'pre' && !s.wiped && t > s.t0) drawStroke(lx, s, t);   // the eraser went round what it kept
    }
    mx.setTransform(1, 0, 0, 1, 0, 0); if (focus > .2) mx.filter = `blur(${focus * KS}px)`; mx.drawImage(la, 0, 0); mx.filter = 'none';
    if (hp) {
      mx.save(); mx.setTransform(v.m[0], 0, 0, v.m[3], v.m[4] + ox * v.s, v.m[5]); mx.filter = `blur(${Math.max(1, 12 * v.s)}px)`;
      mx.strokeStyle = 'rgba(160,176,168,.024)'; mx.lineCap = 'round'; mx.lineJoin = 'round'; mx.lineWidth = F.wipe.w * .9; mx.stroke(hp); mx.restore();
    }
    mx.setTransform(v.m[0], 0, 0, v.m[3], v.m[4] + ox * v.s, v.m[5]);
    for (const s of F.S) if (s.layer === 'FL' && s.phase === 'post' && t > s.t0) drawStroke(mx, s, t);
    mx.setTransform(...v.m);
    // slate micro grain where it can be seen
    if (v.s / KS > .6) {
      mx.save(); mx.beginPath(); mx.rect(0, 0, 6400, BH); mx.clip();
      PAT.setTransform(new DOMMatrix([.25, 0, 0, .25, 0, 0])); mx.globalCompositeOperation = 'soft-light'; mx.globalAlpha = Math.min(.2, (v.s / KS - .6) * .3);
      mx.fillStyle = PAT; mx.fillRect(0, 0, 6400, BH); mx.restore();
    }
    // morning light from the windows on the left: a soft falloff and a slanted patch low on the left
    mx.save(); mx.setTransform(...v.m);
    const lg = mx.createLinearGradient(-1500, 0, 7900, 0); lg.addColorStop(0, 'rgb(255,250,240)'); lg.addColorStop(.45, 'rgb(236,236,232)'); lg.addColorStop(1, 'rgb(196,198,200)');
    mx.globalCompositeOperation = 'multiply'; mx.fillStyle = lg; mx.fillRect(-1500, -1500, 9400, 4900);
    mx.globalCompositeOperation = 'screen'; mx.filter = `blur(${Math.max(3, 40 * v.s)}px)`;
    const pane = (x, y, w, h, a) => { mx.fillStyle = `rgba(255,212,150,${a})`; mx.beginPath(); mx.moveTo(x, y); mx.lineTo(x + w, y + w * .28); mx.lineTo(x + w, y + w * .28 + h); mx.lineTo(x, y + h); mx.closePath(); mx.fill(); };
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) pane(-260 + i * 400, 1060 + j * 330 + i * 400 * .28, 360, 300, .07 - i * .018);
    mx.restore();
    // the chalk's front: a few bright grains where the writing is now
    for (const s of F.S) {
      if (t <= s.t0 || t >= s.t1) continue;
      const f = s.prog(t); const p = s.at(f * s.len), o = s.layer === 'FL' ? ox : 0;
      drawFront(mx, t, v, p[0] + o, p[1], s.color, Math.min(s.w, 9), .5);
    }
    return c;
  }

  // ───────── subtitles: the voice line in English, on a soft dark plate above the bottom safe area
  await document.fonts.load('40px SubKai');
  const sc = document.getElementById('s'); sc.width = W; sc.height = H; const sx = sc.getContext('2d');
  const SZ = { en: Math.round(40 * KS), enY: H - Math.round(70 * KS) };
  const subAt = t => F.SUBS.find(q => t >= q.t0 && t < q.t1);
  const NOSUBS = Q.has('nosubs');                          // ?nosubs: picture only (poster)
  function subtitle(t) {
    sx.clearRect(0, 0, W, H); if (NOSUBS) return;
    const q = subAt(t); if (!q) return;
    const a = Math.min(1, (t - q.t0) / .12, (q.t1 - t) / .12);
    sx.font = `${SZ.en}px SubKai`; const we = sx.measureText(q.en).width;
    const w = we + 56 * KS, x0 = (W - w) / 2, y0 = SZ.enY - SZ.en - 14 * KS, y1 = SZ.enY + 18 * KS;
    sx.globalAlpha = a * .62; sx.fillStyle = '#0a0f0c'; sx.beginPath(); sx.roundRect(x0, y0, w, y1 - y0, 10 * KS); sx.fill();
    sx.globalAlpha = a; sx.textAlign = 'center'; sx.textBaseline = 'alphabetic';
    sx.fillStyle = '#f3efe4'; sx.fillText(q.en, W / 2, SZ.enY);
    sx.globalAlpha = 1;
  }
  const shotOf = t => F.camAt(t).shot;
  window.render = t => {
    const c = frame(t);
    const tp = t - .5 / 30, pc = shotOf(tp) === c.shot ? F.camAt(tp) : c, k = pc.s / c.s;
    const bl = [k, 0, 0, 0, k, 0, W / 2 - k * W / 2 + pc.s * KS * (c.cx - pc.cx), H / 2 - k * H / 2 + pc.s * KS * (c.cy - pc.cy), 1];
    post.draw(main, bl, t, .3);
    subtitle(t);
  };
  window.TEXTS = t => {
    const c = F.camAt(t), v = view(c), ox = F.slideX(t), out = [];
    for (const q of F.TX) {
      if (t < q.t0 || t >= q.t1) continue;
      const o = q.layer === 'FL' ? ox : 0, [a, b] = v.toScreen(q.box[0] + o, q.box[1]), [d, e] = v.toScreen(q.box[2] + o, q.box[3]);
      out.push({ id: q.id, text: q.text, x0: a, y0: b, x1: d, y1: e });
    }
    return out;                                               // subtitles follow the voice; not part of the reading-time check
  };
  window.F = F; if (Q.has('dbg')) for (const [k, v] of Object.entries(F.T)) console.warn('T', k, JSON.stringify(v, (a, b) => typeof b === 'number' ? +b.toFixed(2) : b));
  window.render(+(Q.get('t') || 0));
}
window.READY = true;
