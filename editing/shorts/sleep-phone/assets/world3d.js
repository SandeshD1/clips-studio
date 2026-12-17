// "रात को देर तक फोन चलाने की खतरनाक आदत!": a soft-3D world in three.js, drawn from absolute time t alone.
// Rounded clay-like characters, soft light and shadows, haze, bloom; the character rig is shared with the Krishna, Shiva and Ganesha shorts (plus a monkey for Hanuman and an eagle for Garuda).
// window.TL (assets/timeline.js) holds the narration, shots and beats. createWorld(canvas, overlay) returns { render(t) }.
import * as THREE from './vendor/three.module.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { EffectComposer } from './vendor/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/postprocessing/OutputPass.js';

export function createWorld(canvas, overlay) {
  const W = 1080, H = 1920, TL = window.TL, B = TL.beats;
  const SHOT = {}; TL.shots.forEach(s => SHOT[s.id] = s);
  const LN = {}; TL.lines.forEach(l => LN[l.id] = l);
  // ───────── helpers
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
  const ss = u => { u = clamp(u); return u * u * (3 - 2 * u); }, eo = u => 1 - Math.pow(1 - clamp(u), 3);
  const win = (t, a, b) => ss((t - a) / Math.max(1e-6, b - a));
  const back = u => { u = clamp(u); const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
  const rng = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ───────── renderer, bloom, overlay
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, W / H, .05, 300);
  camera.setViewOffset(W, H, 0, 170, W, H);                               // faces sit higher, clear of the captions
  const composer = new EffectComposer(renderer); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .55, .7, .8); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const ox = overlay.getContext('2d');

  // ───────── materials and shapes
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, metalness: 0, ...o });
  const GOLD = mat(0xf2bd3c, { roughness: .32, metalness: .65, emissive: 0x3a2400, emissiveIntensity: .4 });
  const glowM = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
  const shadowy = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const rbox = (w, h, d, r, m) => shadowy(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)), m));
  const sph = (r, m, seg = 32) => shadowy(new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * .75)), m));
  const cap = (r, len, m) => shadowy(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 20), m));
  const cyl = (r1, r2, h, m, seg = 32, open = false) => shadowy(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg, 1, open), m));
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const grad = stops => canvasTex(4, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const GLOWT = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const sprite = (color, size, op = .85) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOWT, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.scale.set(size, size, 1); return s; };
  const SKY = {
    hall: grad([[0, '#3a1d10'], [1, '#7a3f1c']]), dawn: grad([[0, '#ffb98a'], [.5, '#ffd9a8'], [1, '#bfe3ff']]), dusk: grad([[0, '#1c2350'], [.6, '#5a4a8a'], [1, '#f09a6a']]),
    dream: grad([[0, '#ffe2b0'], [1, '#ffd0a0']]), sunset: grad([[0, '#3a1f5c'], [.45, '#d4507a'], [.75, '#ff9a4a'], [1, '#ffd27a']]), day: grad([[0, '#7cc4ff'], [1, '#e6f4ff']]),
  };

  // ───────── lights
  const hemi = new THREE.HemisphereLight(0xffe7c4, 0x5a3a2a, 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2b8, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0004;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: .5, far: 40 }); scene.add(sun, sun.target);
  const fill = new THREE.PointLight(0xffc27a, 0, 12, 1.5); scene.add(fill);
  const divine = new THREE.PointLight(0xffd27a, 0, 9, 1.4); scene.add(divine);

  // ───────── characters (soft clay: big head, glossy eyes, blush)
  const EYE = mat(0x1a1210, { roughness: .12, metalness: .1 }), WHITE = glowM(0xffffff), BROW = mat(0x221510, { roughness: .5 });
  const BLUSH = new THREE.MeshStandardMaterial({ color: 0xff7a8a, transparent: true, opacity: .45, roughness: .8 });
  function featherTex() { return canvasTex(128, 320, (g, w, h) => {
    g.translate(w / 2, h); g.strokeStyle = '#2e6b2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -h + 20); g.stroke();
    for (let y = 30; y < h - 30; y += 5) { const k = Math.sin((y / h) * Math.PI) * 50; g.strokeStyle = y < h * .55 ? '#4fae3c' : '#7ccf4a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -y); g.lineTo(-k, -y - 18); g.moveTo(0, -y); g.lineTo(k, -y - 18); g.stroke(); }
    const ey = -h * .72; [[46, 60, '#d9b23a'], [38, 50, '#3faa5a'], [28, 38, '#1f9db8'], [17, 24, '#1a3a8a'], [8, 11, '#0a1030']].forEach(([rx, ry, c]) => { g.fillStyle = c; g.beginPath(); g.ellipse(0, ey, rx, ry, 0, 0, 6.29); g.fill(); }); }); }
  const FEATHER = featherTex();
  const TIGER = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#e8902e'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1008'; const R = rng(5);
    for (let i = 0; i < 18; i++) { const x = i * 15 + R() * 6; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 10 + R() * 8, h * .5, x - 4, h); g.lineTo(x + 5, h); g.quadraticCurveTo(x + 16, h * .5, x + 7, 0); g.fill(); } });
  function makeChar(o) {
    const S = o.scale || 1, skin = mat(o.skin, { roughness: .55 }), cloth = mat(o.cloth, { roughness: .7 }), root = new THREE.Group(); scene.add(root);
    const thin = o.thin ? .82 : 1;
    const pelvis = new THREE.Group(); pelvis.position.y = .64; root.add(pelvis);
    const legs = [-1, 1].map(s => { const hip = new THREE.Group(); hip.position.set(s * .09, 0, 0); pelvis.add(hip);
      const th = cap(.065 * thin, .2, o.saree ? cloth : skin); th.position.y = -.15; hip.add(th);
      const knee = new THREE.Group(); knee.position.y = -.31; hip.add(knee); const sh = cap(.055 * thin, .2, skin); sh.position.y = -.15; knee.add(sh);
      const foot = rbox(.1, .07, .2, .035, skin); foot.position.set(0, -.31, .05); knee.add(foot);
      if (o.anklets) { const a = new THREE.Mesh(new THREE.TorusGeometry(.06, .012, 8, 20), GOLD); a.rotation.x = Math.PI / 2; a.position.y = -.27; knee.add(a); }
      return { hip, knee }; });
    // dhoti (or saree) as a soft flared skirt
    const skirtH = o.saree ? .62 : .4, skirt = cyl(.2 * thin, (o.saree ? .3 : .26) * thin, skirtH, cloth, 36, true); skirt.material = cloth.clone(); skirt.material.side = THREE.DoubleSide;
    skirt.position.y = .04 - skirtH / 2; pelvis.add(skirt);
    if (o.patch) { const p = rbox(.1, .1, .02, .02, mat(0xd9cfb8)); p.position.set(.12, -.2, .24); p.rotation.y = .4; pelvis.add(p); }
    const torso = new THREE.Group(); pelvis.add(torso);
    const body = cap(.16 * thin, .2, o.blouse ? cloth : skin); body.position.y = .22; torso.add(body);
    if (o.belt) { const b = new THREE.Mesh(new THREE.TorusGeometry(.17 * thin, .025, 10, 36), GOLD); b.rotation.x = Math.PI / 2; b.position.y = .04; torso.add(b); }
    if (o.garland) { for (let i = 0; i < 15; i++) { const a = -1.2 + i / 14 * 2.4, bead = sph(.022, mat([0xff6a3a, 0xfff2c0, 0xff3a6a][i % 3], { roughness: .4 }), 10);
      bead.position.set(Math.sin(a) * .15 * thin, .2 + Math.cos(a) * .17 - .17 + .2, .13 + Math.cos(a) * .03); torso.add(bead); } }
    if (o.shawl) { const sw = new THREE.Mesh(new THREE.TorusGeometry(.17 * thin, .04, 10, 36), mat(0xf6f1e4)); sw.rotation.set(Math.PI / 2, .7, 0); sw.position.y = .26; sw.castShadow = true; torso.add(sw); }
    if (o.pallu) { const pl = cap(.06, .42, cloth); pl.rotation.z = .75; pl.position.set(-.02, .25, .12); torso.add(pl); }
    const arms = [-1, 1].map(s => { const sh = new THREE.Group(); sh.position.set(s * .19 * thin, .33, 0); torso.add(sh);
      const up = cap(.045 * thin, .16, o.blouse ? cloth : skin); up.position.y = -.12; sh.add(up);
      const el = new THREE.Group(); el.position.y = -.25; sh.add(el); const fo = cap(.042 * thin, .14, skin); fo.position.y = -.1; el.add(fo);
      const hand = sph(.05, skin, 16); hand.position.y = -.22; el.add(hand);
      if (o.bangles) { const bg = new THREE.Mesh(new THREE.TorusGeometry(.05, .012, 8, 20), GOLD); bg.rotation.x = Math.PI / 2; bg.position.y = -.17; el.add(bg); }
      return { sh, el, hand }; });
    const neck = new THREE.Group(); neck.position.y = .38; torso.add(neck); const nk = cyl(.06, .07, .1, skin, 16); nk.position.y = .02; neck.add(nk);
    const head = new THREE.Group(); head.position.y = .07; neck.add(head);
    const skull = sph(.21, skin, 40); skull.position.y = .19; head.add(skull);
    const F = new THREE.Group(); F.position.y = .19; head.add(F);                    // face, centred on the skull
    const eyes = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .078, .01, .175); F.add(g); const e = sph(.042, EYE, 20); e.scale.set(.9, 1.15, .55); g.add(e);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), WHITE); hl.position.set(.014, .022, .022); g.add(hl); return g; });
    const brows = [-1, 1].map(s => { const b = cap(.011, .045, BROW); b.rotation.z = Math.PI / 2; b.position.set(s * .08, .085, .185); F.add(b); return b; });
    const cheeks = [-1, 1].map(s => { const c = new THREE.Mesh(new THREE.SphereGeometry(.04, 16, 12), BLUSH); c.scale.set(1, .55, .3); c.position.set(s * .125, -.05, .16); F.add(c); return c; });
    const nose = sph(.022, skin, 12); nose.position.set(0, -.015, .205); F.add(nose);
    const smile = new THREE.Mesh(new THREE.TorusGeometry(.045, .011, 8, 24, Math.PI), mat(0x5a1e1e)); smile.position.set(0, -.085, .19); F.add(smile);
    const mouthO = sph(.034, mat(0x5a1e1e), 16); mouthO.scale.set(1, .7, .35); mouthO.position.set(0, -.09, .19); F.add(mouthO);
    const tear = sph(.02, glowM(0x9fe0ff, { transparent: true, opacity: .9 }), 10); F.add(tear);
    if (o.tilak) { const tm = glowM(0xffe7a0); [-1, 1].forEach(s => { const c = cap(.007, .05, tm); c.position.set(s * .018, .12, .19); c.rotation.z = -s * .25; F.add(c); });
      const dot = sph(.012, glowM(0xff3a2a), 8); dot.position.set(0, .115, .195); F.add(dot); }
    if (o.bindi) { const d = sph(.014, glowM(0xe0202a), 8); d.position.set(0, .095, .2); F.add(d); }
    // hair and headwear
    const hairM = mat(0x1a1210, { roughness: .45 });
    if (o.hair !== 'bald') { const cap0 = new THREE.Mesh(new THREE.SphereGeometry(.218, 40, 20, 0, Math.PI * 2, 0, Math.PI * .5), hairM); cap0.position.y = .2; cap0.rotation.x = -.25; cap0.castShadow = true; head.add(cap0); }
    if (o.longHair) { const lh = cap(.12, .2, hairM); lh.position.set(0, .06, -.12); head.add(lh); }
    if (o.bun) { const bn = sph(.09, hairM, 20); bn.position.set(0, .2, -.2); head.add(bn); }
    if (o.tuft) { const tf = cap(.02, .07, hairM); tf.position.set(0, .4, -.08); tf.rotation.x = -.6; head.add(tf); }
    if (o.crown) { const cr = cyl(.15, .175, .15, GOLD, 32); cr.position.y = .4; head.add(cr);
      const top = sph(.05, GOLD, 16); top.position.y = .5; head.add(top);
      [[0, .4, .17, 0xd4204a], [.1, .4, .135, 0x2ab86a], [-.1, .4, .135, 0x2a7ad4]].forEach(([x, y, z, c]) => { const j = sph(.025, mat(c, { roughness: .15, emissive: c, emissiveIntensity: .35 }), 12); j.position.set(x, y, z); head.add(j); });
      const fe = new THREE.Mesh(new THREE.PlaneGeometry(.2, .5), new THREE.MeshStandardMaterial({ map: FEATHER, transparent: true, side: THREE.DoubleSide, roughness: .5, alphaTest: .05 }));
      fe.position.set(-.08, .62, -.05); fe.rotation.set(-.15, .3, .35); head.add(fe); }
    if (o.childBand) { const hb = new THREE.Mesh(new THREE.TorusGeometry(.2, .018, 8, 40), GOLD); hb.rotation.x = Math.PI / 2 - .25; hb.position.y = .27; head.add(hb);
      const fe = new THREE.Mesh(new THREE.PlaneGeometry(.14, .36), new THREE.MeshStandardMaterial({ map: FEATHER, transparent: true, side: THREE.DoubleSide, alphaTest: .05 })); fe.position.set(-.06, .46, -.1); fe.rotation.set(-.2, .3, .3); head.add(fe); }
    if (o.jata) { const bun = cap(.1, .2, hairM); bun.position.set(0, .52, -.04); head.add(bun); const top = sph(.085, hairM, 16); top.position.set(0, .7, -.05); head.add(top);
      [-1, 1].forEach(s2 => { const lk = cap(.035, .3, hairM); lk.position.set(s2 * .17, .02, -.12); lk.rotation.z = s2 * .15; head.add(lk); }); }
    if (o.moon) { const mn = new THREE.Mesh(new THREE.TorusGeometry(.075, .018, 8, 24, Math.PI * 1.15), glowM(0xf4f8ff)); mn.position.set(.12, .56, .02); mn.rotation.set(0, .3, -1.0); head.add(mn); }
    if (o.ash) { const am = glowM(0xf2f2f2); for (let i = 0; i < 3; i++) { const l = cap(.006, .12, am); l.rotation.z = Math.PI / 2; l.position.set(0, .08 + i * .022, .195 - i * .004); F.add(l); }
      const te = cap(.009, .022, glowM(0xff4a2a)); te.position.set(0, .135, .19); F.add(te); }
    if (o.snake) { const sk = new THREE.Mesh(new THREE.TorusGeometry(.11, .03, 10, 30), mat(0x3a8a5a, { roughness: .35 })); sk.rotation.x = Math.PI / 2; sk.position.y = .02; sk.castShadow = true; neck.add(sk);
      const sh2 = sph(.045, mat(0x3a8a5a, { roughness: .35 }), 14); sh2.scale.set(1, .7, 1.3); sh2.position.set(.08, .12, .1); neck.add(sh2);
      [-1, 1].forEach(s2 => { const e2 = sph(.009, glowM(0xffd23a), 6); e2.position.set(.08 + s2 * .02, .135, .15); neck.add(e2); }); }
    if (o.rudraksha) { for (let i = 0; i < 17; i++) { const a2 = -1.25 + i / 16 * 2.5, bd = sph(.02, mat(0x6a3a1e, { roughness: .55 }), 8); bd.position.set(Math.sin(a2) * .16 * thin, .23 + Math.cos(a2) * .17 - .17 + .2 - .04, .13 + Math.cos(a2) * .03); torso.add(bd); } }
    if (o.horns) { [-1, 1].forEach(s2 => { const hn = new THREE.Mesh(new THREE.ConeGeometry(.04, .16, 12), mat(0xf0e2c0, { roughness: .4 })); hn.position.set(s2 * .13, .4, 0); hn.rotation.z = -s2 * .45; hn.castShadow = true; head.add(hn); }); }
    if (o.smallCrown) { const cr2 = cyl(.12, .14, .1, GOLD, 24); cr2.position.y = .4; head.add(cr2); const tp2 = sph(.035, GOLD, 12); tp2.position.y = .47; head.add(tp2); }
    if (o.tigerTex) { skirt.material.map = TIGER; skirt.material.color.set(0xffffff); }

    // Ganesha: an elephant head with a curling trunk, flapping ears and two tusks (the right one breakable), a tall mukut,
    // four arms (the upper pair holding an axe and a lotus) and a round belly. Vyasa: a long white beard and white hair.
    let trunk = null, ears = null, tusks = null, arms2 = null;
    if (o.hairCol) hairM.color.set(o.hairCol);
    if (o.elephant) {
      nose.visible = false;
      const base = new THREE.Group(); base.position.set(0, -.035, .185); F.add(base); trunk = []; let par = base;
      for (let i = 0; i < 10; i++) { const r = .064 - i * .0039, g = new THREE.Group(); if (i) g.position.y = -.058; par.add(g);
        const sg = sph(r, skin, 18); sg.scale.set(1, 1.3, 1); sg.position.y = -.029; g.add(sg);
        if (i % 2 && i < 8) { const rg = new THREE.Mesh(new THREE.TorusGeometry(r * .98, .004, 6, 20), mat(0xd88a6a, { roughness: .7 })); rg.rotation.x = Math.PI / 2; rg.position.y = -.029; g.add(rg); }
        trunk.push(g); par = g; }
      const EARIN = mat(0xf0a0a0, { roughness: .7 });
      ears = [-1, 1].map(s2 => { const g = new THREE.Group(); g.position.set(s2 * .17, .0, -.04); F.add(g);
        const e = sph(.19, skin, 30); e.scale.set(1, 1.15, .16); e.position.set(s2 * .15, -.03, 0); g.add(e);
        const ei = sph(.15, EARIN, 26); ei.scale.set(1, 1.1, .1); ei.position.set(s2 * .155, -.035, .018); g.add(ei); return g; });
      const IVORY = mat(0xfff6e6, { roughness: .3 });
      const mkTusk = (len) => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(.024, len, 16), IVORY); c.position.y = len / 2; c.castShadow = true; g.add(c); return g; };
      tusks = { L: mkTusk(.15), R: mkTusk(.15), stump: new THREE.Group() };
      const stc = cyl(.024, .025, .045, IVORY, 16); stc.position.y = .022; tusks.stump.add(stc);
      [[tusks.L, 1], [tusks.R, -1], [tusks.stump, -1]].forEach(([g, s2]) => { g.position.set(s2 * .072, -.075, .165); g.rotation.set(2.25, 0, s2 * .35); F.add(g); });
      if (o.mukut) { const m1 = cyl(.14, .19, .16, GOLD, 32); m1.position.y = .4; head.add(m1); const m2 = cyl(.09, .14, .14, GOLD, 32); m2.position.y = .55; head.add(m2);
        const m3 = new THREE.Mesh(new THREE.ConeGeometry(.08, .18, 24), GOLD); m3.position.y = .71; head.add(m3); const m4 = sph(.035, GOLD, 12); m4.position.y = .82; head.add(m4);
        [[0, .42, .19, 0xd4204a, .035], [.11, .41, .155, 0x2ab86a, .022], [-.11, .41, .155, 0x2ab86a, .022], [0, .56, .135, 0x2a7ad4, .025]].forEach(([x, y, z, c, r]) => { const j = sph(r, mat(c, { roughness: .15, emissive: c, emissiveIntensity: .4 }), 12); j.position.set(x, y, z); head.add(j); });
        const band = new THREE.Mesh(new THREE.TorusGeometry(.19, .018, 8, 40), GOLD); band.rotation.x = Math.PI / 2; band.position.y = .33; head.add(band); }
      const tk = glowM(0xff3a2a); const tl = cap(.012, .05, tk); tl.position.set(0, .14, .2); F.add(tl);
      const tw = cap(.006, .07, glowM(0xfff0b0)); tw.rotation.z = Math.PI / 2; tw.position.set(0, .115, .205); F.add(tw);
    }
    if (o.belly) { const bl = sph(.19, skin, 32); bl.scale.set(1.05, .95, 1); bl.position.set(0, .13, .05); torso.add(bl);
      const nav = sph(.012, mat(0xb06a4a), 8); nav.position.set(0, .12, .238); torso.add(nav);
      const sash = new THREE.Mesh(new THREE.TorusGeometry(.2, .03, 10, 40), mat(0xd8341e, { roughness: .6 })); sash.rotation.set(Math.PI / 2 - .15, 0, 0); sash.position.y = .0; torso.add(sash); }
    if (o.sacredThread) { const th2 = new THREE.Mesh(new THREE.TorusGeometry(.22, .007, 6, 40), mat(0xfff0c0)); th2.rotation.set(0, Math.PI / 2, .75); th2.position.set(0, .2, .02); torso.add(th2); }
    if (o.fourArms) { arms2 = [-1, 1].map(s2 => { const sh = new THREE.Group(); sh.position.set(s2 * .17, .3, -.07); torso.add(sh);
        const up = cap(.04, .14, skin); up.position.y = -.1; sh.add(up); const el = new THREE.Group(); el.position.y = -.22; sh.add(el);
        const fo = cap(.038, .12, skin); fo.position.y = -.09; el.add(fo); const hand = sph(.045, skin, 16); hand.position.y = -.19; el.add(hand);
        const bg = new THREE.Mesh(new THREE.TorusGeometry(.045, .011, 8, 20), GOLD); bg.rotation.x = Math.PI / 2; bg.position.y = -.15; el.add(bg);
        if (s2 < 0) { const ax = new THREE.Group(); const hd = cyl(.012, .012, .34, mat(0x8a5a2a), 10); ax.add(hd); const bl2 = rbox(.11, .09, .015, .01, mat(0xdfe4ee, { roughness: .2, metalness: .8 })); bl2.position.set(.05, .14, 0); ax.add(bl2);
          ax.position.set(0, -.2, .02); ax.rotation.set(Math.PI / 2 - .4, 0, 0); hand.add(ax); }
        else { const lo = new THREE.Group(); for (let k = 0; k < 8; k++) { const p = sph(.04, mat(0xff8ab0, { roughness: .5 }), 12); p.scale.set(.45, 1, .3); const a = k / 8 * 6.283; p.position.set(Math.cos(a) * .035, .05, Math.sin(a) * .035); p.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); lo.add(p); }
          const ctr = sph(.022, mat(0xffd84a), 10); ctr.position.y = .05; lo.add(ctr); lo.position.set(0, -.02, .03); hand.add(lo); }
        return { sh, el, hand }; }); }
    if (o.mustache) { const MM = mat(o.mustache === true ? 0x1a1210 : o.mustache, { roughness: .5 }); [-1, 1].forEach(s2 => { const m = cap(.014, .06, MM); m.rotation.z = s2 * 1.25; m.position.set(s2 * .04, -.05, .2); F.add(m);
        const tip = cap(.01, .03, MM); tip.rotation.z = s2 * .3; tip.position.set(s2 * .08, -.035, .19); F.add(tip); }); }
    if (o.beard) { const BW = mat(o.beardCol || 0xf4f0ea, { roughness: .8 }); const bd = sph(.13, BW, 24); bd.scale.set(1, 1.5, .55); bd.position.set(0, -.2, .1); F.add(bd);
      const ms = cap(.018, .09, BW); ms.rotation.z = Math.PI / 2; ms.position.set(0, -.06, .2); F.add(ms); }
    // Narasimha: a lion's head — a double ring of mane, a pale muzzle, a dark nose, small fangs, round ears and a tall kirit crown
    if (o.lion) { nose.visible = false; cheeks.forEach(c => c.visible = false);
      const MANE = mat(o.maneCol || 0xc8641e, { roughness: .65 }), MANE2 = mat(0xe08a2a, { roughness: .6 });
      for (let ring = 0; ring < 2; ring++) { const n = ring ? 16 : 22, R = ring ? .29 : .245;
        for (let i = 0; i < n; i++) { const a = (i + ring * .5) / n * 6.283, m = sph(ring ? .095 : .08, ring ? MANE : MANE2, 14); m.scale.set(1, 1.6, .8);
          m.position.set(Math.cos(a) * R, Math.sin(a) * R * 1.05 - .03, -.05 - ring * .07); m.rotation.z = a - Math.PI / 2; F.add(m); } }
      const MZ = mat(0xf8e2b8, { roughness: .6 });
      [-1, 1].forEach(s2 => { const m = sph(.058, MZ, 16); m.scale.set(1, .8, .75); m.position.set(s2 * .042, -.07, .18); F.add(m);
        const er = sph(.055, skin, 14); er.scale.set(1, 1, .5); er.position.set(s2 * .16, .2, -.03); F.add(er);
        const ei = sph(.032, mat(0xb85a2a), 10); ei.scale.set(1, 1, .4); ei.position.set(s2 * .16, .2, -.008); F.add(ei);
        const fg = new THREE.Mesh(new THREE.ConeGeometry(.011, .04, 8), mat(0xffffff, { roughness: .2 })); fg.rotation.x = Math.PI; fg.position.set(s2 * .028, -.118, .218); F.add(fg); });
      const chin = sph(.04, MZ, 12); chin.position.set(0, -.125, .16); F.add(chin);
      const ln = sph(.032, mat(0x3a1a14, { roughness: .3 }), 12); ln.scale.set(1.35, .85, .8); ln.position.set(0, -.03, .232); F.add(ln);
      smile.position.set(0, -.11, .222); mouthO.position.set(0, -.12, .215);
      const k1 = cyl(.13, .17, .2, GOLD, 32); k1.position.y = .44; head.add(k1); const k2 = cyl(.07, .12, .16, GOLD, 32); k2.position.y = .61; head.add(k2);
      const k3 = new THREE.Mesh(new THREE.ConeGeometry(.06, .16, 24), GOLD); k3.position.y = .77; head.add(k3);
      [[0, .45, .17, 0xd4204a, .032], [.1, .44, .14, 0x2ab86a, .02], [-.1, .44, .14, 0x2ab86a, .02]].forEach(([x, y, z, c, r]) => { const j = sph(r, mat(c, { roughness: .15, emissive: c, emissiveIntensity: .45 }), 12); j.position.set(x, y, z); head.add(j); });
      const ar = new THREE.Mesh(new THREE.TorusGeometry(.2, .02, 8, 40), GOLD); ar.rotation.x = Math.PI / 2; ar.position.y = .35; head.add(ar);
      [-1, 1].forEach(s2 => { const ab = new THREE.Mesh(new THREE.TorusGeometry(.05, .014, 8, 20), GOLD); ab.rotation.x = Math.PI / 2; ab.position.y = -.08; arms[(s2 + 1) / 2].sh.add(ab); }); }
    // Hanuman: a monkey's face — a pale heart-shaped face patch and muzzle, nostrils, round ears, a tall mukut, a long curling tail
    let tail = null;
    if (o.monkey) { nose.visible = false; cheeks.forEach(c => c.position.z = .2);
      const FP = mat(o.faceCol || 0xf4c79a, { roughness: .6 });
      const patch = sph(.17, FP, 28); patch.scale.set(1.25, .78, .42); patch.position.set(0, .03, .115); F.add(patch);
      const mz = sph(.1, FP, 24); mz.scale.set(1.25, .8, .75); mz.position.set(0, -.085, .15); F.add(mz);
      [-1, 1].forEach(s2 => { const ns = sph(.009, mat(0x3a1a10), 8); ns.position.set(s2 * .02, -.045, .222); F.add(ns);
        const er = sph(.065, skin, 16); er.scale.set(.5, 1, 1); er.position.set(s2 * .215, .02, -.01); F.add(er);
        const ei = sph(.04, FP, 12); ei.scale.set(.4, 1, 1); ei.position.set(s2 * .225, .02, .0); F.add(ei); });
      smile.position.set(0, -.11, .218); mouthO.position.set(0, -.115, .215);
      const m1 = cyl(.14, .19, .17, GOLD, 32); m1.position.y = .4; head.add(m1); const m2 = cyl(.08, .13, .15, GOLD, 32); m2.position.y = .56; head.add(m2);
      const m3 = new THREE.Mesh(new THREE.ConeGeometry(.07, .16, 24), GOLD); m3.position.y = .71; head.add(m3); const m4 = sph(.03, GOLD, 12); m4.position.y = .8; head.add(m4);
      [[0, .42, .19, 0xd4204a, .034], [.11, .41, .15, 0x2ab86a, .02], [-.11, .41, .15, 0x2ab86a, .02]].forEach(([x, y, z, c, r]) => { const j = sph(r, mat(c, { roughness: .15, emissive: c, emissiveIntensity: .45 }), 12); j.position.set(x, y, z); head.add(j); });
      const band = new THREE.Mesh(new THREE.TorusGeometry(.19, .018, 8, 40), GOLD); band.rotation.x = Math.PI / 2; band.position.y = .33; head.add(band);
      const tk = cap(.012, .05, glowM(0xff3a2a)); tk.position.set(0, .135, .2); F.add(tk);
      tail = []; let par = new THREE.Group(); par.position.set(0, -.02, -.2); pelvis.add(par);
      for (let i = 0; i < 14; i++) { const g = new THREE.Group(); if (i) g.position.y = .07; par.add(g); const sg = sph(.032 - i * .0012, skin, 12); sg.scale.y = 1.6; sg.position.y = .035; g.add(sg); tail.push(g); par = g; }
      const tip = sph(.035, skin, 12); tip.position.y = .07; par.add(tip);
      [-1, 1].forEach(s2 => { const ab = new THREE.Mesh(new THREE.TorusGeometry(.052, .014, 8, 20), GOLD); ab.rotation.x = Math.PI / 2; ab.position.y = -.08; arms[(s2 + 1) / 2].sh.add(ab); }); }
    // modern dress: trousers and shoes instead of the dhoti, a doctor's long white coat, glasses, a stethoscope
    if (o.pants) { skirt.visible = false; const PM = mat(o.pants, { roughness: .75 }), SM = mat(o.shoes || 0x2a2a30, { roughness: .5 });
      legs.forEach(L => { L.hip.children[0].material = PM; L.knee.children[0].material = PM; L.knee.children[1].material = SM; });
      const seat = sph(.17 * thin, PM, 20); seat.scale.set(1.05, .55, .9); seat.position.y = -.02; pelvis.add(seat); }
    if (o.coat) { const CM = mat(0xfafafa, { roughness: .7, side: THREE.DoubleSide }); const ct = cyl(.18 * thin, .26 * thin, .62, CM, 32, true); ct.position.y = -.2; pelvis.add(ct);
      [-1, 1].forEach(s2 => { const lp2 = rbox(.07, .2, .02, .01, mat(0xeeeeee)); lp2.position.set(s2 * .06, .3, .155); lp2.rotation.z = s2 * .35; torso.add(lp2); });
      const st = new THREE.Mesh(new THREE.TorusGeometry(.12, .01, 8, 30, Math.PI * 1.3), mat(0x3a3a44, { roughness: .4 })); st.rotation.set(Math.PI / 2 - .3, 0, Math.PI * .85); st.position.set(0, .33, .06); torso.add(st);
      const tb = cyl(.008, .008, .2, mat(0x3a3a44), 6); tb.position.set(.05, .2, .16); torso.add(tb); const dk = cyl(.03, .03, .012, mat(0xc0c4cc, { metalness: .8, roughness: .2 }), 16); dk.rotation.x = Math.PI / 2; dk.position.set(.05, .09, .165); torso.add(dk); }
    if (o.glasses) { const GM = mat(0x2a1a14, { roughness: .3 }); [-1, 1].forEach(s2 => { const r = new THREE.Mesh(new THREE.TorusGeometry(.045, .007, 8, 24), GM); r.position.set(s2 * .078, .015, .2); F.add(r); });
      const br2 = cap(.005, .03, GM); br2.rotation.z = Math.PI / 2; br2.position.set(0, .025, .21); F.add(br2); }
    // Garuda: an eagle's face — a white feathered mask, a hooked golden beak, a red-gold crest, a crown, and two great wings that fold and flap
    let wings = null, muzzle = null;
    if (o.monkey) muzzle = F.children.find(m => m.geometry && m.geometry.parameters && m.geometry.parameters.radius === .1) || null;
    if (o.bird) { nose.visible = false; cheeks.forEach(c => c.position.z = .19);
      const WM = mat(0xfaf4e8, { roughness: .7 }), BK = mat(0xf2b81e, { roughness: .3, metalness: .2 });
      const mask = sph(.17, WM, 28); mask.scale.set(1.2, .8, .45); mask.position.set(0, .04, .11); F.add(mask);
      const b1 = new THREE.Mesh(new THREE.ConeGeometry(.055, .17, 20), BK); b1.rotation.x = Math.PI / 2 + .25; b1.position.set(0, -.05, .27); F.add(b1);
      const b2 = new THREE.Mesh(new THREE.ConeGeometry(.024, .07, 12), BK); b2.rotation.x = Math.PI - .3; b2.position.set(0, -.105, .345); F.add(b2);
      const bb = sph(.06, BK, 16); bb.scale.set(1, .8, .9); bb.position.set(0, -.04, .2); F.add(bb);
      smile.visible = false; smile.position.set(0, -.16, .2); mouthO.position.set(0, -.14, .24); mouthO.scale.set(.6, .4, .3);
      eyes.forEach(e => e.position.y = .03); brows.forEach(b => b.position.z = .2);
      const CR = [0xd8341e, 0xf28a1e, 0xf2c83a];
      for (let i = 0; i < 7; i++) { const a = -.9 + i * .3, f = new THREE.Mesh(new THREE.ConeGeometry(.035, .22, 10), mat(CR[i % 3], { roughness: .55 })); f.position.set(Math.sin(a) * .2, .2 + Math.cos(a) * .12, -.14); f.rotation.set(-.7, 0, -a * .9); head.add(f); }
      const cr = cyl(.13, .16, .13, GOLD, 28); cr.position.y = .4; head.add(cr); const ct = new THREE.Mesh(new THREE.ConeGeometry(.08, .16, 20), GOLD); ct.position.y = .54; head.add(ct);
      const jw = sph(.028, mat(0x2ab86a, { roughness: .15, emissive: 0x2ab86a, emissiveIntensity: .4 }), 12); jw.position.set(0, .41, .15); head.add(jw);
      const WC = [0xc8281e, 0xe85a1e, 0xf2a024, 0xf8d860, 0xfaf0d0];
      wings = [-1, 1].map(s2 => { const g = new THREE.Group(); g.position.set(s2 * .1, .32, -.13); torso.add(g);
        for (let i = 0; i < 6; i++) { const len = .5 - i * .05, f = sph(.07, mat(WC[Math.min(4, i)], { roughness: .6 }), 14); f.scale.set(len / .07 * .5, .9, .25);
          const a = .55 - i * .2; f.position.set(s2 * Math.cos(a) * len * .5, Math.sin(a) * len * .5 + .02, -i * .01); f.rotation.z = s2 * a; f.castShadow = true; g.add(f); }
        return g; }); }
    if (o.headScale) head.scale.setScalar(o.headScale);
    const throat = cyl(.068, .074, .07, skin.clone(), 20); throat.position.y = .02; neck.add(throat);
    root.scale.setScalar(S);
    // props: a flute or a bundle in the right hand
    const props = {};
    if (o.flute) { const fl = cyl(.018, .018, .5, mat(0xc58f4d, { roughness: .45 }), 12); fl.rotation.x = Math.PI / 2; [-.18, .17].forEach(z => { const bd = new THREE.Mesh(new THREE.TorusGeometry(.02, .006, 6, 14), GOLD); bd.position.z = z; fl.add(bd); }); props.flute = fl; scene.add(fl); }
    return { root, pelvis, torso, legs, arms, neck, head, eyes, brows, cheeks, smile, mouthO, tear, props, S, o, throat, skinCol: new THREE.Color(o.skin), trunk, ears, tusks, arms2, tail, wings, muzzle };
  }
  // a pose: { x, z, ry, hip (pelvis y offset), lean, nod, turn, tiltZ, aL:[fwd, side, elbow], aR, lL:[fwd, knee], lR, walk, face:{eyes, mouth, brows, blush, tear} }
  const BASE = { x: 0, z: 0, ry: 0, hip: 0, lean: 0, nod: 0, turn: 0, tiltZ: 0, aL: [.05, .12, .15], aR: [.05, .12, .15], lL: [0, 0], lR: [0, 0], walk: 0, wph: 0 };
  function pose(C, P, t) {
    P = { ...BASE, ...P }; const S = C.S;
    C.root.visible = P.show !== false; if (!C.root.visible) { if (C.props.flute) C.props.flute.visible = false; return; }
    C.root.position.set(P.x, P.y || 0, P.z); C.root.rotation.order = 'YXZ'; C.root.rotation.set(P.pitch || 0, P.ry, P.roll || 0);
    let lL = P.lL, lR = P.lR, aL = P.aL, aR = P.aR, bob = 0;
    if (P.walk) { const p = P.wph, s = Math.sin(p), c = Math.cos(p), k = P.walk;
      lL = [.45 * s * k, .55 * Math.max(0, -c) * k]; lR = [-.45 * s * k, .55 * Math.max(0, c) * k];
      if (!P.keepArms) { aL = [-.4 * s * k, .12, .3]; aR = [.4 * s * k, .12, .3]; } bob = Math.abs(c) * .025 * k; }
    C.pelvis.position.y = .64 + P.hip + bob; C.torso.rotation.set(P.lean, 0, 0);
    C.legs.forEach((L, i) => { const v = i ? lR : lL; L.hip.rotation.set(-v[0], 0, (v[2] || 0) * (i ? 1 : -1)); L.knee.rotation.set(v[1], 0, 0); });
    C.arms.forEach((A, i) => { const v = i ? aR : aL, s = i ? 1 : -1; A.sh.rotation.set(-v[0], 0, v[1] * s); A.el.rotation.set(-v[2], 0, 0); });
    C.neck.rotation.set(P.nod, P.turn, P.tiltZ);
    // face
    const F = { eyes: 'open', mouth: 'smile', brows: 'neutral', blush: .45, ...(P.face || {}) };
    const blink = F.eyes === 'open' && ((t * 10 + C.o.seed) % 41) < .9;
    C.eyes.forEach(e => { const sh = blink || F.eyes === 'closed' ? .12 : F.eyes === 'happy' ? .35 : F.eyes === 'down' ? .6 : F.eyes === 'wide' ? 1.25 : 1;
      e.scale.set(F.eyes === 'wide' ? 1.15 : 1, sh, 1); e.position.y = .01 + (F.eyes === 'down' ? -.012 : 0); e.children[1].visible = sh > .3; });
    const br = { neutral: [0, 0], sad: [.35, .012], up: [-.15, .02], joy: [-.1, .015], firm: [-.3, 0] }[F.brows] || [0, 0];
    C.brows.forEach((b, i) => { b.rotation.z = Math.PI / 2 + (i ? -1 : 1) * br[0]; b.position.y = .085 + br[1]; });
    C.cheeks.forEach(c => c.material.opacity = F.blush);
    const open = F.mouth === 'o' || F.mouth === 'joy' || F.mouth === 'awe';
    C.smile.visible = !open; C.mouthO.visible = open;
    C.smile.rotation.z = F.mouth === 'sad' ? 0 : Math.PI; C.smile.scale.set(F.mouth === 'grin' ? 1.35 : 1, F.mouth === 'flat' ? .25 : 1, 1);
    C.mouthO.scale.set(F.mouth === 'joy' ? 1.3 : 1, F.mouth === 'joy' ? .9 : F.mouth === 'awe' ? 1 : .7, .35);
    C.tear.visible = !!F.tear; if (F.tear) { const k = (t * .7) % 1; C.tear.position.set(-.09, -.01 - k * .1, .19); C.tear.scale.setScalar(1 - k * .4); }
    const th = P.throat || 0; C.throat.material.color.copy(C.skinCol).lerp(new THREE.Color(0x1d4fd8), th); C.throat.material.emissive.setHex(0x2a6aff); C.throat.material.emissiveIntensity = th * 1.4;
    // Ganesha's trunk curls (P.trunk) and sways, his ears flap, the right tusk is whole or broken, the upper arms hold their pose
    if (C.trunk) { const c = P.trunk ?? .3, sw = Math.sin(t * 1.6 + C.o.seed) * .05;
      C.trunk.forEach((g, i) => { const k = i / 9; g.rotation.x = i ? -(c + sw) * k * .55 : .12; g.rotation.z = i ? (P.trunkSide ?? .1) * k * .4 : 0; }); C.smile.visible = C.mouthO.visible = false; }
    if (C.ears) C.ears.forEach((g, i) => g.rotation.y = (i ? 1 : -1) * (.08 + (P.flap ?? .12) * Math.sin(t * 2.4 + C.o.seed)));
    if (C.tail) C.tail.forEach((g, i) => { g.rotation.x = i === 0 ? -1.9 : -.16 + .05 * Math.sin(t * 1.3 + i * .5); g.rotation.z = .06 * Math.sin(t * 1.1 + i * .4); });
    if (C.wings) { const op = P.wing ?? .25, fl = P.flapW ? Math.sin(t * P.flapW) * .55 : 0; C.wings.forEach((g, i) => { const sd = i ? 1 : -1; g.rotation.set(0, sd * lerp(1.25, .25, op), sd * (fl - .1)); g.scale.setScalar(lerp(.55, 1, op)); }); }
    if (C.muzzle) { const pf = P.puff || 0; C.muzzle.scale.set(1.25 + pf * .22, .8 + pf * .15, .75 + pf * .15); if (pf > .3) { C.smile.visible = true; C.mouthO.visible = false; C.smile.scale.set(.6, .25, 1); } }
    if (C.tusks) { C.tusks.R.visible = !P.broken; C.tusks.stump.visible = !!P.broken; }
    if (C.arms2) C.arms2.forEach((A, i) => { const v = (i ? P.aR2 : P.aL2) || [.35, .95, 1.5], s = i ? 1 : -1; A.sh.rotation.set(-v[0], 0, v[1] * s); A.el.rotation.set(-v[2], 0, 0); });
    // flute: held across the mouth when playing, otherwise tucked at the waist
    if (C.props.flute) { const fl = C.props.flute; fl.visible = true; C.root.updateMatrixWorld(true);
      if (P.flute === 'play') { const hp = C.head.localToWorld(V3(.22, .1, .14)); fl.position.copy(hp); fl.quaternion.copy(C.head.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 + .15, .12))); }
      else { const wp = C.pelvis.localToWorld(V3(.12, .06, .2)); fl.position.copy(wp); fl.quaternion.copy(C.pelvis.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.5, .6, 1.2))); } }
  }
  const handPos = (C, i) => { C.root.updateMatrixWorld(true); return C.arms[i].hand.getWorldPosition(V3(0, 0, 0)); };

  // ───────── the cast
  const RH = makeChar({ skin: 0xe0a882, cloth: 0x3a7ad8, blouse: true, pants: 0x5a6070, shoes: 0xf0f0f0, seed: 3, scale: .95 });          // Rahul
  const MA = makeChar({ skin: 0xd8a07a, cloth: 0x2a9a7a, saree: true, blouse: true, pallu: true, longHair: true, bun: true, bindi: true, bangles: true, seed: 11 });  // his mother
  const DR = makeChar({ skin: 0xc8946a, cloth: 0xfafafa, blouse: true, pants: 0x3a3a4a, coat: true, glasses: true, bun: true, seed: 21 });  // the doctor
  const CAST = [RH, MA, DR];
  // the phone: a dark slab whose screen scrolls through bright reels; it lights his face blue
  const REEL = canvasTex(128, 768, (g, w, h) => { const C = ['#ff5a7a', '#ffb03a', '#3ad0ff', '#8a5aff', '#3aff9a', '#ff7a3a']; for (let i = 0; i < 6; i++) { const y = i * h / 6;
      const gr = g.createLinearGradient(0, y, w, y + h / 6); gr.addColorStop(0, C[i]); gr.addColorStop(1, C[(i + 2) % 6]); g.fillStyle = gr; g.fillRect(0, y, w, h / 6);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(w * .5, y + h / 12, 18, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(14, y + h / 6 - 30, w - 50, 7); g.fillRect(14, y + h / 6 - 18, w - 80, 6);
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(w * .5 - 7, y + h / 12 - 9); g.lineTo(w * .5 + 9, y + h / 12); g.lineTo(w * .5 - 7, y + h / 12 + 9); g.fill(); } });
  REEL.wrapS = REEL.wrapT = THREE.RepeatWrapping; REEL.repeat.set(1, 1 / 6);
  const PHONE = new THREE.Group(); { const b = rbox(.075, .15, .012, .008, mat(0x18181e, { roughness: .3, metalness: .3 })); PHONE.add(b);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(.066, .138), new THREE.MeshBasicMaterial({ map: REEL, toneMapped: false })); sc.position.z = .007; PHONE.add(sc); PHONE.userData.screen = sc;
    const gl = sprite(0x7ab8ff, .13, .35); gl.position.z = .03; PHONE.add(gl); PHONE.userData.glow = gl; scene.add(PHONE); }
  const PLIGHT = new THREE.PointLight(0x8ac0ff, 0, 2.2, 1.6); scene.add(PLIGHT);
  const MILK = new THREE.Group(); { const gl = cyl(.035, .03, .1, mat(0xffffff, { roughness: .2, transparent: true, opacity: .9 }), 16); MILK.add(gl); } scene.add(MILK);
  // little sprites: question marks around a puzzled head, Zzz above a sleeper, a red alert ring
  const glyph = (ch, col) => canvasTex(128, 128, (g, w, h) => { g.font = 'bold 104px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = 'rgba(20,20,40,.85)'; g.strokeText(ch, w / 2, h / 2 + 6); g.fillStyle = col; g.fillText(ch, w / 2, h / 2 + 6); });
  const mkSprite = tex => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); scene.add(sp); return sp; };
  const QM = [0, 1, 2].map(() => mkSprite(glyph('?', '#ffd23a'))), ZZ = [0, 1, 2].map(() => mkSprite(glyph('Z', '#bfe0ff')));
  const NOTE = [0, 1, 2].map(() => mkSprite(glyph('!', '#ff5a5a')));

  // ───────── sets: Rahul's bedroom (bed, wall clock, window, desk, bedside alarm) and the doctor's clinic (desk, chairs, a chart screen)
  const sets = {};
  const add = (k, ...o) => { (sets[k] = sets[k] || new THREE.Group()).add(...o); if (!sets[k].parent) scene.add(sets[k]); };
  const NIGHTW = grad([[0, '#0a1030'], [1, '#2a3a6a']]), DAYW = grad([[0, '#7cc4ff'], [1, '#fff2d0']]);
  const WIN = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), new THREE.MeshBasicMaterial({ map: NIGHTW, toneMapped: false }));
  const MOON = sprite(0xeef4ff, .45, .9), SUNS = sprite(0xffe0a0, 1.1, 0);
  let CLOCK; const ALARM = new THREE.Group(); let LAMPL;
  { const wood = mat(0xb07a4a, { roughness: .6 }), wallM = mat(0xd8cbe8, { roughness: .85 }), wall2 = mat(0xc8bcd8, { roughness: .85 });
    const fl = rbox(8, .2, 8, .05, mat(0xa87850, { roughness: .55 })); fl.position.set(0, -.1, -1); add('room', fl);
    const rug = new THREE.Mesh(new THREE.CircleGeometry(.9, 40), mat(0x4a8ac8, { roughness: .9 })); rug.rotation.x = -Math.PI / 2; rug.position.set(.4, .005, -1.1); add('room', rug);
    const bw = rbox(8, 4, .2, .05, wallM); bw.position.set(0, 2, -3.1); const lw = rbox(.2, 4, 8, .05, wall2); lw.position.set(-2.7, 2, -1); add('room', bw, lw);
    WIN.position.set(1.2, 1.75, -2.99); const wf = rbox(1.12, 1.32, .05, .02, mat(0xf4f0ea)); wf.position.set(1.2, 1.75, -3.0); const wx = rbox(.04, 1.2, .03, .01, mat(0xf4f0ea)); wx.position.set(1.2, 1.75, -2.97);
    MOON.position.set(1.45, 2.05, -2.97); SUNS.position.set(1.0, 2.0, -2.97); add('room', wf, WIN, wx, MOON, SUNS);
    [-1, 1].forEach(s2 => { const c = rbox(.3, 1.5, .06, .03, mat(0x6a4aa8, { roughness: .9 })); c.position.set(1.2 + s2 * .68, 1.7, -2.95); add('room', c); });
    // bed with the headboard on the back wall
    const frame = rbox(1.3, .35, 2.1, .06, wood); frame.position.set(-.6, .18, -1.95); const mat0 = rbox(1.22, .18, 2.0, .08, mat(0xf4f4f8)); mat0.position.set(-.6, .44, -1.95);
    const hb = rbox(1.36, 1.0, .1, .05, wood); hb.position.set(-.6, .6, -3.0); const pil = rbox(.7, .14, .34, .07, mat(0xffffff, { roughness: .8 })); pil.position.set(-.6, .6, -2.72); pil.rotation.x = -.15;
    add('room', frame, mat0, hb, pil);
    // nightstand with the alarm clock
    const ns = rbox(.45, .5, .4, .04, wood); ns.position.set(.3, .25, -2.75); add('room', ns);
    { const bd = cyl(.08, .08, .05, mat(0xe8402a, { roughness: .35 }), 24); bd.rotation.x = Math.PI / 2; ALARM.add(bd); const fc = new THREE.Mesh(new THREE.CircleGeometry(.065, 24), mat(0xffffff)); fc.position.z = .026; ALARM.add(fc);
      [-1, 1].forEach(s2 => { const bl = sph(.03, GOLD, 10); bl.position.set(s2 * .055, .075, 0); ALARM.add(bl); const lg = cyl(.006, .006, .05, mat(0x333333), 6); lg.position.set(s2 * .05, -.085, 0); ALARM.add(lg); });
      ALARM.position.set(.25, .6, -2.7); ALARM.rotation.y = -.4; add('room', ALARM); }
    const lamp = new THREE.Group(); const lb = cyl(.05, .07, .04, mat(0x333333), 16); const ls = cyl(.012, .012, .25, mat(0x333333), 8); ls.position.y = .14; const sh = cyl(.06, .12, .13, mat(0xffe8b0, { emissive: 0xffc870, emissiveIntensity: .6 }), 20, true); sh.position.y = .3;
    lamp.add(lb, ls, sh); lamp.position.set(.42, .5, -2.82); add('room', lamp); LAMPL = new THREE.PointLight(0xffc070, 0, 4, 1.5); LAMPL.position.set(.42, .9, -2.7); add('room', LAMPL);
    // wall clock above the bed
    CLOCK = new THREE.Group(); { const rim = new THREE.Mesh(new THREE.TorusGeometry(.26, .025, 10, 40), mat(0x2a2a3a)); const fc = new THREE.Mesh(new THREE.CircleGeometry(.26, 40), mat(0xffffff, { roughness: .4 })); CLOCK.add(fc, rim);
      for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, tk = rbox(.016, k % 3 ? .03 : .05, .01, .004, mat(0x2a2a3a)); tk.position.set(Math.sin(a) * .21, Math.cos(a) * .21, .01); tk.rotation.z = -a; CLOCK.add(tk); }
      const H = new THREE.Group(), M = new THREE.Group(); const hh = rbox(.022, .13, .01, .006, mat(0x1a1a2a)); hh.position.y = .055; H.add(hh); const mh = rbox(.014, .19, .01, .005, mat(0x1a1a2a)); mh.position.y = .085; M.add(mh);
      H.position.z = .02; M.position.z = .028; CLOCK.add(H, M); const hub = sph(.016, mat(0xd8402a), 8); hub.position.z = .035; CLOCK.add(hub); CLOCK.userData = { H, M }; }
    CLOCK.position.set(-.6, 2.15, -2.98); add('room', CLOCK);
    // the desk (Rahul sits behind it, facing the room), a chair, books, a desk lamp
    const desk = rbox(1.1, .06, .55, .02, wood); desk.position.set(1.3, .72, -1.7); add('room', desk);
    for (const [x, z] of [[.8, -1.48], [1.8, -1.48], [.8, -1.92], [1.8, -1.92]]) { const lg = rbox(.05, .7, .05, .01, wood); lg.position.set(x, .35, z); add('room', lg); }
    const chair = rbox(.45, .06, .42, .03, mat(0x3a5a9a)); chair.position.set(1.3, .45, -2.3); const cb = rbox(.45, .5, .05, .03, mat(0x3a5a9a)); cb.position.set(1.3, .72, -2.52); add('room', chair, cb);
    [[0xd8402a, .8], [0x2a8ad8, 1.0], [0x3aaa5a, .9]].forEach(([c, w2], k) => { const bk = rbox(.3 * w2, .05, .22, .01, mat(c)); bk.position.set(1.72, .78 + k * .05, -1.75); bk.rotation.y = k * .15; add('room', bk); });
    const ob = rbox(.4, .02, .28, .01, mat(0xfdfbf4)); ob.position.set(1.25, .76, -1.62); const sp = rbox(.01, .025, .28, .005, mat(0xd8d0c0)); sp.position.set(1.25, .77, -1.62); add('room', ob, sp); }
  { const tile = mat(0xeef2f0, { roughness: .4 }), wallC = mat(0xcfe8e2, { roughness: .85 }), wood = mat(0x8a6a4a, { roughness: .55 });
    const fl = rbox(8, .2, 8, .05, tile); fl.position.set(0, -.1, -1); const bw = rbox(8, 4, .2, .05, wallC); bw.position.set(0, 2, -3.1); const lw = rbox(.2, 4, 8, .05, mat(0xbfdcd6)); lw.position.set(-2.7, 2, -1); add('clinic', fl, bw, lw);
    const desk = rbox(1.6, .07, .75, .03, wood); desk.position.set(.35, .74, -1.8); const front = rbox(1.6, .7, .05, .02, wood); front.position.set(.35, .37, -1.45); add('clinic', desk, front);
    const pc = rbox(.4, .28, .03, .02, mat(0x2a2a30)); pc.position.set(.85, .98, -2.0); pc.rotation.y = -.5; const pcs = rbox(.05, .14, .05, .01, mat(0x2a2a30)); pcs.position.set(.85, .82, -2.0); add('clinic', pc, pcs);
    const jar = cyl(.05, .05, .14, mat(0xe8f4ff, { roughness: .1, transparent: true, opacity: .7 }), 16); jar.position.set(-.2, .85, -1.75); add('clinic', jar);
    for (const x of [-.25, .55]) { const ch = rbox(.42, .06, .42, .03, mat(0x2a7a8a)); ch.position.set(x, .45, -.85); const cb = rbox(.42, .5, .05, .03, mat(0x2a7a8a)); cb.position.set(x, .72, -.63); add('clinic', ch, cb); }
    const dch = rbox(.45, .06, .45, .03, mat(0x2a2a30)); dch.position.set(.55, .45, -2.45); const dcb = rbox(.45, .6, .06, .03, mat(0x2a2a30)); dcb.position.set(.55, .8, -2.7); add('clinic', dch, dcb);
    const plant = new THREE.Group(); const pot = cyl(.15, .11, .3, mat(0xe8e0d0), 16); pot.position.y = .15; plant.add(pot); for (let k = 0; k < 6; k++) { const lf = sph(.14, mat(0x3a9a4a), 12); lf.scale.set(.5, 1.4, .5); const a = k / 6 * 6.283; lf.position.set(Math.cos(a) * .08, .5, Math.sin(a) * .08); lf.rotation.set(Math.sin(a) * .4, 0, -Math.cos(a) * .4); plant.add(lf); }
    plant.position.set(1.9, 0, -2.6); add('clinic', plant);
    const cab = rbox(.8, 1.6, .4, .04, mat(0xf4f4f4)); cab.position.set(2.1, .8, -2.85); add('clinic', cab);
    const cross = new THREE.Group(); [0, 1].forEach(k => { const b = rbox(k ? .08 : .26, k ? .26 : .08, .02, .01, glowM(0x2ab86a)); cross.add(b); }); cross.position.set(.35, 2.6, -2.98); add('clinic', cross); }
  // the doctor's chart screen: the body clock and the hours of sleep, redrawn as she explains
  const PC = document.createElement('canvas'); PC.width = 512; PC.height = 720; const pg = PC.getContext('2d'); const PTEX = new THREE.CanvasTexture(PC); PTEX.colorSpace = THREE.SRGBColorSpace;
  const PANEL = new THREE.Group(); { const fr = rbox(1.32, 1.82, .06, .03, mat(0x2a2a30)); const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.72), new THREE.MeshBasicMaterial({ map: PTEX, color: 0xcccccc, toneMapped: false })); sc.position.z = .035; PANEL.add(fr, sc);
    PANEL.position.set(-1.35, 1.85, -2.96); add('clinic', PANEL); }
  function drawPanel(kA, kB) {
    const g = pg, w = 512, h = 720; g.fillStyle = '#16233f'; g.fillRect(0, 0, w, h);
    // body clock: a dial from 9 pm to 9 am; the sleep arc starts at 10 pm and is pushed to 1 am by the phone
    const cx = w / 2, cy = 215, R = 150, ang = hr => -Math.PI / 2 + (hr % 12) / 12 * Math.PI * 2;
    g.lineWidth = 6; g.strokeStyle = '#cfe0ff'; g.beginPath(); g.arc(cx, cy, R, 0, 6.3); g.stroke();
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + Math.sin(a) * (R - 16), cy - Math.cos(a) * (R - 16)); g.lineTo(cx + Math.sin(a) * (R - 4), cy - Math.cos(a) * (R - 4)); g.stroke(); }
    const s0 = 22 + 3 * kA, s1 = 30;   // sleep from 10 pm (pushed to 1 am) to 6 am
    g.lineWidth = 26; g.lineCap = 'round'; g.strokeStyle = '#5ac878'; g.beginPath(); g.arc(cx, cy, R - 38, ang(22), ang(30)); g.stroke();
    if (kA > 0) { g.strokeStyle = '#ff5a5a'; g.beginPath(); g.arc(cx, cy, R - 38, ang(22), ang(s0)); g.stroke(); }
    g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(cx, cy, 34, 0, 6.3); g.fill(); g.fillStyle = '#16233f'; g.beginPath(); g.arc(cx + 14, cy - 10, 30, 0, 6.3); g.fill();      // the moon in the middle
    const px = cx + Math.cos(ang(s0)) * (R + 40), py = cy + Math.sin(ang(s0)) * (R + 40);                                                                                    // the phone that pushes bedtime later
    g.fillStyle = '#05070d'; g.beginPath(); g.roundRect(px - 18, py - 32, 36, 64, 7); g.fill(); g.fillStyle = '#5ab8ff'; g.fillRect(px - 13, py - 25, 26, 46);
    g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#eaf2ff'; g.fillText('10 PM', cx + Math.cos(ang(22)) * (R + 62), cy + Math.sin(ang(22)) * (R + 40) + 10); g.fillText('6 AM', cx + Math.cos(ang(30)) * (R + 56), cy + Math.sin(ang(30)) * (R + 30) + 12);
    // hours of sleep: what a teenager needs and what Rahul got
    const by = 660, bh = 250 * kB;
    g.fillStyle = '#5ac878'; g.fillRect(90, by - bh, 120, bh); g.fillStyle = '#ff6a5a'; g.fillRect(300, by - bh * .55, 120, bh * .55);
    g.fillStyle = '#eaf2ff'; g.fillRect(60, by, 392, 5); g.fillStyle = '#eaf2ff'; g.font = 'bold 34px sans-serif'; if (kB > .5) { g.fillText('8-10 h', 150, by - bh - 14); g.fillText('5 h', 360, by - bh * .55 - 14); }
    if (kB > .9) { g.lineWidth = 9; g.strokeStyle = '#2aa84a'; g.beginPath(); g.moveTo(125, by - 60); g.lineTo(145, by - 38); g.lineTo(180, by - 85); g.stroke(); g.strokeStyle = '#ffffff'; g.beginPath(); g.moveTo(340, by - 70); g.lineTo(380, by - 30); g.moveTo(380, by - 70); g.lineTo(340, by - 30); g.stroke(); }
    PTEX.needsUpdate = true; }
  const aura = sprite(0xffd890, 6, 0); scene.add(aura);
  const SPK = new THREE.Group(); scene.add(SPK); const sparks = [...Array(60)].map(() => { const s = sprite(0xffffff, .12, .9); SPK.add(s); return s; });
  function sparkles(t, cx, cy, cz, spread, k, color = 0xffe0a0) { SPK.visible = k > 0; if (!SPK.visible) return; const R = rng(9);
    sparks.forEach((s, i) => { const a = R() * 6.283, r = R() * spread, ph = (t * (.3 + R() * .4) + R()) % 1; s.position.set(cx + Math.cos(a) * r, cy + ph * spread * 1.2 - spread * .3, cz + Math.sin(a) * r * .6);
      s.material.color.setHex(i % 3 ? color : 0xffffff); s.material.opacity = k * Math.sin(ph * Math.PI) * .9; const sz = (.03 + R() * .07) * (1 + .3 * Math.sin(t * 9 + i)); s.scale.set(sz, sz, 1); }); }

  // ───────── cameras, lighting, helpers
  function cam(px, py, pz, tx, ty, tz, fov = 40) { camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); camera.fov = fov; camera.updateProjectionMatrix(); }
  function show(...names) { for (const k of ['room', 'clinic']) if (sets[k]) sets[k].visible = names.includes(k); }
  const SKY3 = { night: grad([[0, '#05060f'], [1, '#101830']]), day: grad([[0, '#bcd8f0'], [1, '#f4ead8']]) };
  function light(mode) {
    const M = { night: [0x6a80c8, .45, 0x5a6aa0, 0x0a0810, .42, SKY3.night, 0x05060f, .05], dim: [0xffc890, .8, 0x8a7aa8, 0x2a2018, .5, SKY3.night, 0x1a1420, .04],
      day: [0xfff0dc, 2.1, 0xf4f0ff, 0x6a5a4a, 1.05, SKY3.day, 0xe8e0d8, .015], morning: [0xffd8a0, 2.4, 0xfff0e0, 0x6a5040, 1.0, SKY3.day, 0xf0dcc0, .015],
      clinic: [0xffffff, 2.0, 0xf0fff8, 0x5a6a64, 1.15, SKY3.day, 0xe0f0ec, .012] }[mode];
    sun.color.set(M[0]); sun.intensity = M[1]; hemi.color.set(M[2]); hemi.groundColor.set(M[3]); hemi.intensity = M[4]; scene.background = M[5]; scene.fog = new THREE.FogExp2(M[6], M[7]);
    const n = mode === 'night' || mode === 'dim'; WIN.material.map = n ? NIGHTW : DAYW; MOON.material.opacity = n ? .9 : 0; SUNS.material.opacity = n ? 0 : .7;
  }
  const face = (fx, fz, tx, tz) => Math.atan2(tx - fx, tz - fz);
  const head = C => { C.root.updateMatrixWorld(true); return C.head.localToWorld(V3(0, .2, 0)); };
  const SIT = { hip: -.18, lL: [1.5, 1.5], lR: [1.5, 1.5] };
  const BEDSIT = { y: .36, hip: -.18, lL: [1.5, 0], lR: [1.5, 0], lean: -.15 };                 // sitting up in bed against the pillow, legs under the blanket
  const LIE = { x: -.6, y: .55, z: -1.15, ry: 0, pitch: -Math.PI / 2 + .04, aL: [.1, .1, .2], aR: [.1, .1, .2] };   // asleep on his back, head on the pillow
  const HOLD = { aR: [1.15, -.15, 1.55] };                                                          // phone held up in front of the face
  const BLANKET = new THREE.Mesh(new RoundedBoxGeometry(1.2, .12, 1.2, 3, .05), mat(0x3a6ac8, { roughness: .85 })); scene.add(BLANKET);
  function clock(h, m) { const { H, M } = CLOCK.userData; H.rotation.z = -((h % 12) + m / 60) / 12 * Math.PI * 2; M.rotation.z = -m / 60 * Math.PI * 2; }
  const hideAll = () => { CAST.forEach(C => pose(C, { show: false }, 0)); [PHONE, MILK, BLANKET, ...QM, ...ZZ, ...NOTE].forEach(o => o.visible = false); PLIGHT.intensity = 0; LAMPL.intensity = 0;
    aura.material.opacity = 0; sparkles(0, 0, 0, 0, 1, 0); divine.intensity = 0; fill.intensity = 0; ALARM.position.x = .25; ALARM.rotation.z = 0; };
  function phoneIn(C, t, on = 1, swipe = true) { const h = handPos(C, 1), hp = head(C); PHONE.visible = true; PHONE.position.copy(h).add(V3(0, .03, 0)); PHONE.lookAt(hp);
    REEL.offset.y = swipe ? (Math.floor(t / 1.4) + ss((t % 1.4) / .25)) / 6 : 0; PHONE.userData.glow.material.opacity = .18 * on; PHONE.userData.screen.visible = on > 0;
    PLIGHT.position.copy(h).lerp(hp, .45); PLIGHT.intensity = 1.8 * on; }
  function phoneAt(p, on = 0) { PHONE.visible = true; PHONE.position.copy(p); PHONE.rotation.set(-Math.PI / 2, 0, .3); PHONE.userData.glow.material.opacity = .3 * on; PHONE.userData.screen.visible = true; REEL.offset.y = 0; }
  function blanket(sleep) { BLANKET.visible = true; if (sleep) { BLANKET.scale.set(1, 1, 1.3); BLANKET.position.set(-.6, .6, -1.7); } else { BLANKET.scale.set(1, 1, .95); BLANKET.position.set(-.6, .62, -1.55); } }
  function bed(t, P = {}) { pose(RH, { x: -.6, z: -2.35, ry: 0, ...BEDSIT, ...P }, t); blanket(false); }
  function zzz(t, p) { ZZ.forEach((z, i) => { const ph = (t * .45 + i / 3) % 1; z.visible = true; z.position.set(p.x + .12 + ph * .25, p.y + .15 + ph * .45, p.z); z.scale.setScalar(.08 + ph * .1); z.material.opacity = Math.sin(ph * Math.PI); }); }
  function qmarks(t, p) { QM.forEach((q, i) => { const a = t * 1.4 + i * 2.09; q.visible = true; q.position.set(p.x + Math.cos(a) * .32, p.y + .22 + .05 * Math.sin(t * 3 + i), p.z + Math.sin(a) * .32); q.scale.setScalar(.14); q.material.opacity = 1; }); }

  // ───────── shots
  const SH = {}; TL.shots.forEach(s => SH[s.id] = s);
  const shots = {
    hook(t, u) { show('room'); light('night'); sun.position.set(3, 4, 2); clock(2, 4); bed(t, { ...HOLD, nod: .12, face: { eyes: 'down', mouth: 'flat', brows: 'sad', blush: 0 } }); phoneIn(RH, t);
      const hp = head(RH); cam(lerp(.45, .3, u), hp.y + .05, hp.z + lerp(1.75, 1.45, u), hp.x, hp.y - .2, hp.z, 42); },
    warn(t, u) { show('room'); light('night'); sun.position.set(3, 4, 2); clock(2, 10);
      const yw = win(t, B.alert + 1.6, B.alert + 2.2) * (1 - win(t, B.alert + 3.2, B.alert + 3.8));
      bed(t, { ...HOLD, nod: .15, face: { eyes: yw > .3 ? 'closed' : 'down', mouth: yw > .3 ? 'o' : 'flat', brows: 'sad', blush: 0 } }); phoneIn(RH, t);
      NOTE.forEach((n, i) => { const k = win(t, B.alert + i * .15, B.alert + .3 + i * .15) * (1 - win(t, B.alert + 2.6, B.alert + 3)); const hp = head(RH); n.visible = k > 0; n.position.set(hp.x - .3 + i * .3, hp.y + .35 + .05 * Math.sin(t * 8 + i), hp.z + .2); n.scale.setScalar(.16 * k); });
      cam(lerp(.1, .5, u), 1.45, lerp(.3, .9, u), -.45, 1.3, -2.5, 46); },
    five(t, u) { show('room'); light('dim'); sun.position.set(3, 4, 2); LAMPL.intensity = 2.5; clock(11, 0);
      const pick = win(t, SH.five.start + .6, SH.five.start + 1.5);
      bed(t, { aR: [lerp(.3, 1.15, pick), lerp(.4, -.15, pick), lerp(.4, 1.55, pick)], face: { eyes: 'happy', mouth: 'grin', brows: 'joy', blush: .4 } });
      if (pick > .5) phoneIn(RH, t, pick); else phoneAt(V3(.25, .55, -2.62), 0);
      cam(lerp(.9, .7, u), 1.4, lerp(.5, .3, u), -.45, 1.15, -2.4, 46); },
    hour(t, u) { show('room'); light('night'); sun.position.set(3, 4, 2); LAMPL.intensity = lerp(2.0, 0, u);
      const sp = clamp((t - B.spin0) / (B.spin1 - B.spin0)), mins = 5 + sp * 85; clock(11 + Math.floor(mins / 60), mins % 60);
      MOON.position.set(lerp(.85, 1.55, u), lerp(1.85, 2.15, u), -2.97);
      bed(t, { ...HOLD, nod: .1, face: { eyes: 'open', mouth: (t * 1.3 % 1) < .3 ? 'grin' : 'smile', brows: 'neutral', blush: .3 } }); phoneIn(RH, t);
      cam(-.15, 1.75, .6, -.5, 1.7, -2.6, 44); },
    reels(t, u) { show('room');
      if (t < B.alarm) { light('night'); sun.position.set(3, 4, 2); clock(1, 30); bed(t, { ...HOLD, nod: -.02, lean: -.2 + .05 * Math.sin(t * 9), face: { eyes: 'happy', mouth: 'joy', brows: 'joy', blush: .5 } }); phoneIn(RH, t);
        const hp = head(RH); cam(.6, hp.y + .05, hp.z + 1.5, hp.x, hp.y - .2, hp.z, 42); }
      else { light('morning'); sun.position.set(4, 5, 1); clock(7, 30); const sh = Math.sin(t * 40) * .12 * (1 - win(t, B.alarm + 2.2, B.alarm + 2.4));
        ALARM.rotation.z = sh; ALARM.position.x = .25 + sh * .05; const reach = win(t, B.alarm + 1.2, B.alarm + 2.2);
        pose(RH, { ...LIE, aR: [lerp(.1, 1.5, reach), lerp(.1, -.6, reach), .2], face: { eyes: 'closed', mouth: 'sad', brows: 'sad', blush: 0 } }, t); blanket(true); phoneAt(V3(-.25, .54, -2.4), 0);
        cam(.55, 1.35, -1.25, -.45, .65, -2.4, 46); } },
    tired(t, u) { show('room'); light('day'); sun.position.set(4, 5, 2); clock(4, 15);
      const nodK = (Math.sin(t * 1.6) * .5 + .5) ** 3;
      pose(RH, { ...SIT, x: 1.3, z: -2.3, ry: 0, aL: [1.2, -.2, 1.3], aR: [.9, -.2, 1.1], nod: .1 + .3 * nodK, face: { eyes: nodK > .5 ? 'closed' : 'down', mouth: t > SH.tired.start + 1.2 && t < SH.tired.start + 2.4 ? 'o' : 'flat', brows: 'sad', blush: 0 } }, t);
      const hp = head(RH); cam(lerp(.7, .9, u), hp.y + .05, lerp(-.3, -.6, u), hp.x, hp.y - .2, hp.z, 42); },
    study(t, u) { show('room'); light('day'); sun.position.set(4, 5, 2); clock(5, 0);
      const sn = t > B.snap;
      pose(RH, { ...SIT, x: 1.3, z: -2.3, ry: sn ? .7 : 0, aL: sn ? [1.6, .6, .3] : [1.3, -.2, 2.3], aR: sn ? [1.6, .6, .3] : [.9, -.2, 1.1], nod: sn ? -.05 : .2, face: { eyes: sn ? 'open' : 'down', mouth: sn ? 'o' : 'flat', brows: sn ? 'firm' : 'sad', blush: sn ? .7 : 0 } }, t);
      const mi = win(t, B.snap - 1.6, B.snap - .4); pose(MA, { x: lerp(3.2, 2.3, mi), z: -1.2, ry: face(2.3, -1.2, 1.3, -2.3), walk: mi > 0 && mi < 1 ? 1 : 0, wph: t * 8, keepArms: true, aR: [1.0, -.2, 1.2], aL: [.2, .2, .3],
        face: { eyes: sn ? 'wide' : 'open', mouth: sn ? 'o' : 'smile', brows: sn ? 'up' : 'neutral', blush: .3 } }, t);
      MILK.visible = true; MILK.position.copy(handPos(MA, 1)).add(V3(0, .06, 0));
      cam(lerp(-.2, 0, u), 1.55, lerp(1.0, .75, u), 1.6, 1.05, -2.0, 48); },
    confused(t, u) { show('room'); light('day'); sun.position.set(4, 5, 2); clock(5, 30);
      pose(RH, { x: .3, z: -1.2, ry: .2, aR: [2.3, -.3, 2.2], aL: [.2, .2, .3], tiltZ: .15 * Math.sin(t * 1.5), face: { eyes: 'open', mouth: 'o', brows: 'up', blush: .2 } }, t);
      const hp = head(RH); qmarks(t, hp); cam(lerp(.15, .3, u), hp.y - .1, hp.z + lerp(1.6, 1.25, u), hp.x, hp.y - .05, hp.z, 42); },
    doctor(t, u) { show('clinic'); light('clinic'); sun.position.set(3, 6, 4);
      pose(DR, { ...SIT, x: .55, z: -2.35, ry: 0, aL: [.9, -.1, 1.2], aR: [.9, -.1, 1.2], nod: .1 * Math.sin(t * 2.2), face: { eyes: 'open', mouth: (t * 4 % 1) < .4 && t < LN.n9.start + 5 ? 'o' : 'smile', brows: 'neutral', blush: .3 } }, t);
      pose(RH, { ...SIT, x: -.25, z: -.8, ry: Math.PI, aL: [.6, .2, .6], aR: [.6, .2, .6], face: { eyes: 'down', mouth: 'flat', brows: 'sad', blush: 0 } }, t);
      pose(MA, { ...SIT, x: .55, z: -.8, ry: Math.PI, aL: [.6, .2, .6], aR: [.6, .2, .6], face: { eyes: 'open', mouth: 'flat', brows: 'sad', blush: .2 } }, t);
      cam(lerp(-1.6, -1.4, u), 1.6, lerp(.4, .2, u), .25, 1.0, -1.7, 46); },
    science(t, u) { show('clinic'); light('clinic'); sun.position.set(3, 6, 4);
      drawPanel(win(t, SH.science.start + .8, B.bars - .6), win(t, B.bars, B.bars + 1.4));
      pose(DR, { x: -.4, z: -2.3, ry: -.5, aL: [1.7, .55, .2], aR: [.2, .2, .4], turn: -.4, face: { eyes: 'open', mouth: (t * 4 % 1) < .4 ? 'o' : 'smile', brows: 'neutral', blush: .3 } }, t);
      cam(lerp(-.75, -.9, u), 1.6, lerp(1.5, 1.2, u), -1.0, 1.5, -2.7, 46); },
    advice(t, u) { show('room'); sun.position.set(3, 4, 2);
      if (t < B.adv2) { light('dim'); LAMPL.intensity = 2.5; clock(10, 15); const put0 = win(t, B.adv1, B.adv1 + .9);
        pose(RH, { x: 1.3, z: -1.15, ry: Math.PI, aR: [lerp(.9, .5, put0), -.1, lerp(1.2, .4, put0)], aL: [.2, .2, .3], nod: .2, face: { eyes: 'open', mouth: 'smile', brows: 'neutral', blush: .3 } }, t);
        if (put0 < .7) phoneIn(RH, t, 1 - put0, false); else phoneAt(V3(1.0, .77, -1.55), 0);
        cam(.2, 1.5, .5, 1.2, 1.0, -1.6, 46); }
      else if (t < B.adv3) { light('dim'); LAMPL.intensity = lerp(2.5, .3, win(t, B.adv2 + 1.4, B.adv2 + 1.8)); clock(10, 30); phoneAt(V3(1.0, .77, -1.55), 0);
        bed(t, { aR: [lerp(.3, 1.2, win(t, B.adv2 + .8, B.adv2 + 1.4)), -.4, .3], turn: -.5, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .4 } });
        cam(.4, 2.0, .2, -.4, 1.9, -2.8, 46); }
      else { light('night'); clock(11, 0); phoneAt(V3(1.0, .77, -1.55), 0); pose(RH, { ...LIE, face: { eyes: 'closed', mouth: 'smile', brows: 'neutral', blush: .4 } }, t); blanket(true); zzz(t, head(RH)); hemi.intensity = .6; LAMPL.intensity = .5;
        cam(lerp(.9, .7, u), 1.5, -.9, -.5, .7, -2.2, 46); } },
    fresh(t, u) { show('room'); light('morning'); sun.position.set(4, 5, 1); clock(6, 30); phoneAt(V3(1.0, .77, -1.55), 0);
      const st = win(t, SH.fresh.start + .3, SH.fresh.start + 1.3);
      bed(t, { aL: [lerp(.3, 2.9, st), lerp(.3, .35, st), .2], aR: [lerp(.3, 2.9, st), lerp(.3, .35, st), .2], nod: -.1 * st, face: { eyes: st > .5 ? 'happy' : 'closed', mouth: st > .5 ? 'joy' : 'smile', brows: 'joy', blush: .5 } });
      sparkles(t, -.6, 1.6, -2.3, .8, .25, 0xfff0c0);
      cam(lerp(.7, .5, u), lerp(1.5, 1.7, u), lerp(.6, 1.0, u), -.3, lerp(1.25, 1.75, u), -2.3, 46); },
  };

  function render(t) {
    const sh = TL.shots.find(s => t >= s.start && t < s.end) || TL.shots[TL.shots.length - 1];
    hideAll(); divine.color.set(0xffd27a); fill.color.set(0xffc27a); aura.material.color.set(0xffd890); aura.scale.setScalar(6);
    shots[sh.id](t, clamp((t - sh.start) / (sh.end - sh.start)));
    composer.render();
    // overlay: a dip on every cut, a red pulse on the warning, a vignette
    ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, W, H);
    const cut = TL.shots.reduce((a, s) => s.start > 0 ? Math.max(a, 1 - Math.abs(t - s.start) / .22) : a, 0);
    if (cut > 0) { ox.fillStyle = `rgba(10,4,2,${cut * .85})`; ox.fillRect(0, 0, W, H); }
    if (t > B.alert && t < B.alert + 1.2) { ox.fillStyle = `rgba(255,40,40,${.22 * Math.abs(Math.sin((t - B.alert) * 8)) * (1 - (t - B.alert) / 1.2)})`; ox.fillRect(0, 0, W, H); }
    const vg = ox.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .45, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,2,0,.45)'); ox.fillStyle = vg; ox.fillRect(0, 0, W, H);
  }
  return { render };
}
