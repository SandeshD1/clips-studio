// "हनुमान जी ने अपना सीना क्यों चीर दिया?": a soft-3D world in three.js, drawn from absolute time t alone.
// Rounded clay-like characters, soft light and shadows, haze, bloom; the character rig is shared with the Krishna, Shiva and Ganesha shorts (plus a lion head for Narasimha).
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
    if (o.headScale) head.scale.setScalar(o.headScale);
    const throat = cyl(.068, .074, .07, skin.clone(), 20); throat.position.y = .02; neck.add(throat);
    root.scale.setScalar(S);
    // props: a flute or a bundle in the right hand
    const props = {};
    if (o.flute) { const fl = cyl(.018, .018, .5, mat(0xc58f4d, { roughness: .45 }), 12); fl.rotation.x = Math.PI / 2; [-.18, .17].forEach(z => { const bd = new THREE.Mesh(new THREE.TorusGeometry(.02, .006, 6, 14), GOLD); bd.position.z = z; fl.add(bd); }); props.flute = fl; scene.add(fl); }
    return { root, pelvis, torso, legs, arms, neck, head, eyes, brows, cheeks, smile, mouthO, tear, props, S, o, throat, skinCol: new THREE.Color(o.skin), trunk, ears, tusks, arms2, tail };
  }
  // a pose: { x, z, ry, hip (pelvis y offset), lean, nod, turn, tiltZ, aL:[fwd, side, elbow], aR, lL:[fwd, knee], lR, walk, face:{eyes, mouth, brows, blush, tear} }
  const BASE = { x: 0, z: 0, ry: 0, hip: 0, lean: 0, nod: 0, turn: 0, tiltZ: 0, aL: [.05, .12, .15], aR: [.05, .12, .15], lL: [0, 0], lR: [0, 0], walk: 0, wph: 0 };
  function pose(C, P, t) {
    P = { ...BASE, ...P }; const S = C.S;
    C.root.visible = P.show !== false; if (!C.root.visible) { if (C.props.flute) C.props.flute.visible = false; return; }
    C.root.position.set(P.x, P.y || 0, P.z); C.root.rotation.y = P.ry;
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
    if (C.tusks) { C.tusks.R.visible = !P.broken; C.tusks.stump.visible = !!P.broken; }
    if (C.arms2) C.arms2.forEach((A, i) => { const v = (i ? P.aR2 : P.aL2) || [.35, .95, 1.5], s = i ? 1 : -1; A.sh.rotation.set(-v[0], 0, v[1] * s); A.el.rotation.set(-v[2], 0, 0); });
    // flute: held across the mouth when playing, otherwise tucked at the waist
    if (C.props.flute) { const fl = C.props.flute; fl.visible = true; C.root.updateMatrixWorld(true);
      if (P.flute === 'play') { const hp = C.head.localToWorld(V3(.22, .1, .14)); fl.position.copy(hp); fl.quaternion.copy(C.head.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 + .15, .12))); }
      else { const wp = C.pelvis.localToWorld(V3(.12, .06, .2)); fl.position.copy(wp); fl.quaternion.copy(C.pelvis.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.5, .6, 1.2))); } }
  }
  const handPos = (C, i) => { C.root.updateMatrixWorld(true); return C.arms[i].hand.getWorldPosition(V3(0, 0, 0)); };

  // ───────── the cast
  const HN = makeChar({ skin: 0xd8642a, cloth: 0xc81e1a, monkey: true, hair: 'bald', belt: true, garland: true, bangles: true, anklets: true, sacredThread: true, seed: 5, scale: 1.15 });
  const RM = makeChar({ skin: 0x3f86c8, cloth: 0xf5b52e, smallCrown: true, longHair: true, tilak: true, belt: true, garland: true, bangles: true, anklets: true, seed: 3 });
  const ST = makeChar({ skin: 0xf0c098, cloth: 0xd81e5a, saree: true, blouse: true, pallu: true, longHair: true, bindi: true, bangles: true, anklets: true, smallCrown: true, seed: 11 });
  const LK = makeChar({ skin: 0xe8b48a, cloth: 0xe8d8b0, smallCrown: true, belt: true, tilak: true, seed: 12 });
  const CT = [{ skin: 0xdcae86, cloth: 0xf4f4f4, beard: true, hairCol: 0xf0f0f0, bun: true, shawl: true }, { skin: 0xc89068, cloth: 0x7a2a5a, mustache: true, shawl: true },
    { skin: 0xd8a070, cloth: 0x2a5a7a, mustache: true, belt: true }, { skin: 0xc08a60, cloth: 0x8a5a1a, beard: true, beardCol: 0x3a2a1a, shawl: true }].map((o, i) => makeChar({ ...o, seed: 20 + i }));
  // the Ram and Sita who live in his heart: tiny, glowing, parented to his chest
  const RMm = makeChar({ skin: 0x3f86c8, cloth: 0xf5b52e, smallCrown: true, longHair: true, tilak: true, belt: true, garland: true, seed: 31, scale: .13 });
  const STm = makeChar({ skin: 0xf0c098, cloth: 0xd81e5a, saree: true, blouse: true, pallu: true, longHair: true, bindi: true, smallCrown: true, seed: 32, scale: .13 });
  HN.torso.add(RMm.root, STm.root);
  const CAST = [HN, RM, ST, LK, ...CT, RMm, STm];
  // the heart window: a gold-rimmed heart of warm light on his chest
  const heartShape = (sz) => { const h = new THREE.Shape(); h.moveTo(0, -sz); h.bezierCurveTo(-sz * .15, -sz * .7, -sz * 1.1, -sz * .2, -sz * .95, sz * .35);
    h.bezierCurveTo(-sz * .85, sz * .85, -sz * .25, sz * .95, 0, sz * .5); h.bezierCurveTo(sz * .25, sz * .95, sz * .85, sz * .85, sz * .95, sz * .35);
    h.bezierCurveTo(sz * 1.1, -sz * .2, sz * .15, -sz * .7, 0, -sz); return h; };
  const HEARTT = canvasTex(256, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, h * .55, 0, w / 2, h * .55, w * .6); r.addColorStop(0, '#ffe9a8'); r.addColorStop(.5, '#f0a040'); r.addColorStop(1, '#a8461a'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const heart = new THREE.Group(); heart.position.set(0, .25, .158); HN.torso.add(heart);
  { const gIn = new THREE.ShapeGeometry(heartShape(.13), 24); gIn.computeBoundingBox(); const bb = gIn.boundingBox, uv = gIn.attributes.uv, P = gIn.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (P.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (P.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
    const inner = new THREE.Mesh(gIn, new THREE.MeshBasicMaterial({ map: HEARTT, toneMapped: false })); inner.position.z = .004; heart.add(inner);
    const rim = new THREE.Mesh(new THREE.ShapeGeometry(heartShape(.15), 24), GOLD); heart.add(rim);
    const halo = sprite(0xffc860, .9, .7); halo.position.z = .05; heart.add(halo); heart.userData.halo = halo; }
  const heartPulse = sprite(0xffb040, .5, 0); scene.add(heartPulse);
  // the gift: a necklace of pearls; a pearl in his fingers, its halves, shells on the floor
  const PEARL = mat(0xfff8f0, { roughness: .12, metalness: .1, emissive: 0x6a5a50, emissiveIntensity: .25 });
  const neck = new THREE.Group(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, p = sph(.022, PEARL, 12); p.position.set(Math.cos(a) * .15, Math.sin(a) * .19, 0); neck.add(p); }
  { const pend = sph(.035, mat(0xd4204a, { roughness: .15, emissive: 0xd4204a, emissiveIntensity: .4 }), 12); pend.position.set(0, -.22, 0); neck.add(pend); } scene.add(neck);
  const pearl = sph(.03, PEARL, 16); scene.add(pearl);
  const halves = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.SphereGeometry(.03, 16, 12, 0, Math.PI), PEARL); m.castShadow = true; scene.add(m); return m; });
  const SHELLS = [...Array(10)].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 8, 0, Math.PI), PEARL); scene.add(m); return m; });
  const GADA = new THREE.Group(); { const h = cyl(.025, .025, .7, GOLD, 12); h.position.y = -.2; GADA.add(h); const hd = sph(.16, GOLD, 28); hd.scale.y = 1.15; hd.position.y = -.62; GADA.add(hd);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(.165, .02, 8, 30), mat(0xd4204a, { roughness: .3 })); rg.rotation.x = Math.PI / 2; rg.position.y = -.62; GADA.add(rg); const tp = sph(.04, GOLD, 12); tp.position.y = -.82; GADA.add(tp); }
  HN.arms[0].hand.add(GADA);
  const BEAM = new THREE.Mesh(new THREE.CylinderGeometry(.3, 1.2, 6, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  scene.add(BEAM);

  // ───────── sets: the Ayodhya court — marble, a red carpet, gold columns and arches, a wide throne for Ram and Sita, diyas
  const sets = {};
  const add = (k, ...o) => { (sets[k] = sets[k] || new THREE.Group()).add(...o); if (!sets[k].parent) scene.add(sets[k]); };
  const DIYA = [];
  { const marble = mat(0xf2e8d8, { roughness: .25 }), wallM = mat(0xc89a7a, { roughness: .8 }), red = mat(0xa81a2a, { roughness: .7 });
    const fl = rbox(14, .3, 20, .1, marble); fl.position.set(0, -.15, -2); add('hall', fl);
    const carpet = rbox(1.8, .03, 14, .02, red); carpet.position.set(0, .015, 0); const border = rbox(2.1, .02, 14, .02, GOLD); border.position.set(0, .006, 0); add('hall', carpet, border);
    const wall = rbox(14, 8, .4, .1, wallM); wall.position.set(0, 4, -7); add('hall', wall);
    for (const x of [-4.2, -2.8, 2.8, 4.2]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.6), new THREE.MeshBasicMaterial({ map: SKY.dawn, toneMapped: false })); w.position.set(x, 3.2, -6.78);
      const ar = new THREE.Mesh(new THREE.CircleGeometry(.5, 24, 0, Math.PI), w.material); ar.position.set(x, 4.5, -6.78); const fr = new THREE.Mesh(new THREE.TorusGeometry(.55, .06, 8, 24, Math.PI), GOLD); fr.position.set(x, 4.5, -6.75); add('hall', w, ar, fr); }
    for (const x of [-2.5, 2.5]) for (const z of [-5.5, -3, -.5]) { const col = cyl(.22, .24, 4.6, GOLD, 32); col.position.set(x, 2.3, z); const c1 = rbox(.7, .2, .7, .08, GOLD); c1.position.set(x, 4.7, z); const c2 = rbox(.7, .2, .7, .08, GOLD); c2.position.set(x, .1, z); add('hall', col, c1, c2); }
    for (const z of [-5.5, -3, -.5]) { const arch = new THREE.Mesh(new THREE.TorusGeometry(2.5, .12, 12, 40, Math.PI), GOLD); arch.position.set(0, 4.8, z); add('hall', arch); }
    const th = new THREE.Group(); const base = rbox(2.3, .45, 1.1, .12, GOLD); base.position.y = .22; const seat = rbox(2.0, .14, .9, .07, red); seat.position.y = .5;
    const back = rbox(2.2, 1.7, .2, .2, GOLD); back.position.set(0, 1.3, -.45); const sunD = new THREE.Mesh(new THREE.CircleGeometry(.45, 40), glowM(0xffd27a)); sunD.position.set(0, 1.75, -.34);
    const step = rbox(2.6, .14, .5, .06, GOLD); step.position.set(0, .07, .7); th.add(base, seat, back, sunD, step); th.position.set(0, 0, -4.2); add('hall', th);
    const um = new THREE.Mesh(new THREE.SphereGeometry(1.3, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2.4), mat(0xffffff, { roughness: .6, side: THREE.DoubleSide })); um.position.set(0, 2.5, -4.2); um.scale.y = .5; add('hall', um);
    for (const [x, z] of [[-1.4, -3.4], [1.4, -3.4], [-1.4, .9], [1.4, .9]]) { const st = cyl(.05, .09, 1.1, GOLD, 16); st.position.set(x, .55, z); const bowl = sph(.13, GOLD, 16); bowl.scale.y = .45; bowl.position.set(x, 1.12, z);
      const flame = sph(.045, glowM(0xffc04a), 12); flame.scale.y = 1.8; flame.position.set(x, 1.22, z); const fg = sprite(0xff8a30, .8, .8); fg.position.set(x, 1.24, z); add('hall', st, bowl, flame, fg); DIYA.push([flame, fg]); } }
  const aura = sprite(0xffd890, 6, 0); scene.add(aura);
  const SPK = new THREE.Group(); scene.add(SPK); const sparks = [...Array(60)].map(() => { const s = sprite(0xffffff, .12, .9); SPK.add(s); return s; });
  function sparkles(t, cx, cy, cz, spread, k, color = 0xffe0a0) { SPK.visible = k > 0; if (!SPK.visible) return; const R = rng(9);
    sparks.forEach((s, i) => { const a = R() * 6.283, r = R() * spread, ph = (t * (.3 + R() * .4) + R()) % 1; s.position.set(cx + Math.cos(a) * r, cy + ph * spread * 1.2 - spread * .3, cz + Math.sin(a) * r * .6);
      s.material.color.setHex(i % 3 ? color : 0xffffff); s.material.opacity = k * Math.sin(ph * Math.PI) * .9; const sz = (.03 + R() * .07) * (1 + .3 * Math.sin(t * 9 + i)); s.scale.set(sz, sz, 1); }); }
  const PET = [...Array(40)].map((_, i) => { const p = sph(.03, mat([0xff7aa0, 0xffb0c8, 0xffd060, 0xff8a30][i % 4], { roughness: .5 }), 8); p.scale.set(1, .3, .7); scene.add(p); return p; });
  function petals(t, k, cx = 0, cz = -1.5, cy = 3) { const R = rng(51); PET.forEach((p, i) => { p.visible = k > 0; if (!p.visible) return; const ph = (t * (.12 + R() * .1) + R()) % 1;
      p.position.set(cx + (R() - .5) * 4 + Math.sin(t + i) * .3, cy - ph * cy, cz + (R() - .5) * 3); p.rotation.set(t * 2 + i, t + i, 0); }); }

  // ───────── cameras, lighting, helpers
  function cam(px, py, pz, tx, ty, tz, fov = 40) { camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); camera.fov = fov; camera.updateProjectionMatrix(); }
  function show(...names) { for (const k of ['hall']) if (sets[k]) sets[k].visible = names.includes(k); }
  const SKY3 = { dark: grad([[0, '#05030a'], [1, '#1a0a06']]), hall: grad([[0, '#3a1d10'], [1, '#7a3f1c']]), divine: grad([[0, '#3a1a10'], [.6, '#a85a2a'], [1, '#ffc070']]) };
  function light(mode) {
    const M = { dark: [0xffb070, .5, 0x6a4a3a, 0x100806, .25, SKY3.dark, 0x05030a, .08], hall: [0xffe2b8, 2.0, 0xffe7c4, 0x6a3a2a, 1.0, SKY3.hall, 0x7a4a2a, .025],
      divine: [0xffe0b0, 1.6, 0xffe8c8, 0x6a3a2a, .8, SKY3.divine, 0x8a5a2a, .02] }[mode];
    sun.color.set(M[0]); sun.intensity = M[1]; hemi.color.set(M[2]); hemi.groundColor.set(M[3]); hemi.intensity = M[4]; scene.background = M[5]; scene.fog = new THREE.FogExp2(M[6], M[7]);
  }
  const face = (fx, fz, tx, tz) => Math.atan2(tx - fx, tz - fz);
  const head = C => { C.root.updateMatrixWorld(true); return C.head.localToWorld(V3(0, .2, 0)); };
  const chest = C => { C.root.updateMatrixWorld(true); return C.torso.localToWorld(V3(0, .25, .17)); };
  const SIT = { hip: -.18, lL: [1.5, 1.5], lR: [1.5, 1.5] };
  const NAMASTE = { aL: [1.05, -.42, 1.85], aR: [1.05, -.42, 1.85] };
  const KNEEL = { hip: -.3, lL: [.05, 1.55], lR: [.05, 1.55] };
  const HNp = { x: 0, z: -1.6 };
  const hideAll = () => { CAST.forEach(C => pose(C, { show: false }, 0)); [neck, pearl, ...halves, ...SHELLS].forEach(o => o.visible = false); GADA.visible = false; heart.visible = false; heart.scale.setScalar(.01);
    heartPulse.material.opacity = 0; BEAM.material.opacity = 0; aura.material.opacity = 0; sparkles(0, 0, 0, 0, 1, 0); petals(0, 0); divine.intensity = 0; fill.intensity = 0; };
  const diyas = t => DIYA.forEach(([f, g], i) => { const k = 1 + .12 * Math.sin(t * 11 + i * 2); f.scale.set(k, 1.8 * k, k); g.scale.setScalar(.8 * k); });
  function throne(t, o = {}) {
    pose(RM, { ...SIT, x: -.42, z: -4.05, y: .5, ry: 0, aL: [.5, .3, .9], aR: [.5, .3, .9], face: { eyes: 'open', mouth: 'smile', brows: 'joy', blush: .4 }, ...(o.rm || {}) }, t);
    pose(ST, { ...SIT, x: .42, z: -4.05, y: .5, ry: 0, aL: [.5, .3, .9], aR: [.5, .3, .9], face: { eyes: 'open', mouth: 'smile', brows: 'joy', blush: .5 }, ...(o.st || {}) }, t);
    pose(LK, { x: 1.55, z: -3.8, ry: -.4, aL: [.1, .15, .3], aR: [.1, .15, .3], face: { eyes: 'open', mouth: 'smile', brows: 'neutral', blush: .3 }, ...(o.lk || {}) }, t); }
  const CTp = [[-1.75, -2.6], [-1.75, -1.4], [1.75, -2.6], [1.75, -1.4]];
  function court(t, o = {}) { CT.forEach((C, i) => { const [x, z] = CTp[i]; pose(C, { x, z, ry: face(x, z, HNp.x, HNp.z), aL: [.1, .15, .3], aR: [.1, .15, .3], face: { eyes: 'open', mouth: 'smile', brows: 'neutral', blush: .3 }, ...(o.all || {}), ...((o[i]) || {}) }, t); }); }
  // hand-to-mouth bite: 0 = holding low, 1 = at the mouth
  const bitePose = k => [lerp(.55, 1.5, k), lerp(.2, -.28, k), lerp(1.0, 2.35, k)];
  function hanumanHeart(t, open, glow = 1) { heart.visible = open > .01; heart.scale.setScalar(Math.max(.01, open)); heart.userData.halo.material.opacity = .3 * glow * open;
    const m = open > .6; pose(RMm, { x: -.045, y: .12, z: .17, ry: 0, show: m, ...NAMASTE, aL: [.6, .3, 1.2], aR: [1.4, .3, 1.4], face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
    pose(STm, { x: .045, y: .12, z: .17, ry: 0, show: m, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
    const sc = clamp((open - .6) / .4); RMm.root.scale.setScalar(RMm.S * Math.max(.01, sc)); STm.root.scale.setScalar(STm.S * Math.max(.01, sc)); }

  // ───────── shots
  const SH = {}; TL.shots.forEach(s => SH[s.id] = s);
  const shots = {
    hook(t, u) { show('hall'); light('dark'); sun.position.set(-3, 4, 3);
      const ey = win(t, B.eyes - .3, B.eyes + .3);
      pose(HN, { ...HNp, ry: 0, aL: [.3, .2, .4], aR: [.3, .2, .4], nod: lerp(.15, -.05, ey), face: { eyes: ey > .5 ? 'open' : 'closed', mouth: 'flat', brows: 'firm', blush: 0 } }, t);
      const c = chest(HN), pulse = .5 + .5 * Math.sin(t * 5.5); heartPulse.position.copy(c).add(V3(0, 0, .05)); heartPulse.material.opacity = (.25 + .35 * pulse) * (.4 + .6 * u); heartPulse.scale.setScalar(.35 + .15 * pulse);
      fill.position.set(1.4, 2.2, HNp.z + .5); fill.color.set(0xffb060); fill.intensity = 3.5; divine.position.set(-1.2, 2.0, HNp.z - .8); divine.color.set(0xff9a40); divine.intensity = 4;
      const hp = head(HN); cam(lerp(.1, 0, u), hp.y - .2, lerp(HNp.z + 2.9, HNp.z + 2.1, eo(u)), 0, hp.y - .3, HNp.z, 40); },
    why(t, u) { show('hall'); light('dark'); sun.position.set(-3, 4, 3); GADA.visible = true;
      pose(HN, { ...HNp, ry: lerp(-.3, .2, u), aL: [.55, .35, 1.75], aR: [.95, -.35, 1.85], face: { eyes: 'open', mouth: 'smile', brows: 'neutral', blush: .2 } }, t);
      const c = chest(HN), pulse = .5 + .5 * Math.sin(t * 5.5); heartPulse.position.copy(c).add(V3(0, 0, .06)); heartPulse.material.opacity = .35 + .4 * pulse; heartPulse.scale.setScalar(.45 + .2 * pulse);
      fill.position.set(1.2, 2.4, HNp.z + 1.2); fill.color.set(0xffb060); fill.intensity = 3; divine.position.set(-1.2, 2.2, HNp.z - .8); divine.color.set(0xff9a40); divine.intensity = 5;
      cam(lerp(-.9, .9, u), lerp(1.1, 1.3, u), HNp.z + 2.9, 0, 1.25, HNp.z, 44); },
    gift(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t); throne(t, { st: { aR: [lerp(.5, 1.3, win(t, B.give - 1.6, B.give - .8)), .1, .3] } }); court(t);
      const kx = 0, kz = -2.85, g = win(t, B.give - .6, B.give + .5);
      pose(HN, { ...KNEEL, x: kx, z: kz, ry: Math.PI, ...(g < .5 ? NAMASTE : { aL: [1.3, -.1, .7], aR: [1.3, -.1, .7] }), face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .4 } }, t);
      neck.visible = t > B.give - 1.6; { const a = handPos(ST, 1), b = handPos(HN, 0).add(handPos(HN, 1)).multiplyScalar(.5);
        neck.position.copy(a.clone().lerp(b, g)).add(V3(0, -.12 + Math.sin(g * Math.PI) * .25, 0)); neck.rotation.set(0, 0, 0); }
      sparkles(t, neck.position.x, neck.position.y, neck.position.z, .3, g > 0 && g < 1 ? .4 : .1);
      cam(lerp(1.9, 1.6, u), lerp(1.5, 1.4, u), lerp(-1.6, -1.9, u), 0, 1.0, -3.6, 46); },
    break(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t);
      const cr = [B.crack1, B.crack2, B.crack3], ci = cr.findIndex(c => t < c + .55), c0 = cr[Math.max(0, ci < 0 ? 2 : ci)];
      const k = ci < 0 ? 0 : win(t, c0 - .5, c0 - .1) * (1 - win(t, c0 + .15, c0 + .5)), looked = ci < 0 || t > c0;
      pose(HN, { ...KNEEL, ...HNp, ry: 0, aL: [.75, .15, 1.6], aR: bitePose(k), nod: lerp(.12, .05, k), face: { eyes: t > c0 && t < c0 + .5 ? 'wide' : 'open', mouth: k > .7 ? 'o' : (looked && t > c0 + .3 ? 'flat' : 'smile'), brows: looked && t > c0 ? 'sad' : 'neutral', blush: .3 } }, t);
      neck.visible = true; { const a = handPos(HN, 0); neck.position.copy(a).add(V3(0, -.15, .05)); neck.rotation.set(-.2, 0, 0); neck.scale.setScalar(.9); }
      const hp = handPos(HN, 1); pearl.visible = ci >= 0 && t < c0; pearl.position.copy(hp).add(V3(0, .04, .04));
      halves.forEach((h, i) => { const dt = t - c0; h.visible = ci >= 0 && dt > 0 && dt < 1.2; const s2 = i ? 1 : -1; h.position.copy(hp).add(V3(s2 * (.03 + dt * .25), .05 + dt * .4 - 2.5 * dt * dt, .06 + dt * .2)); h.rotation.set(dt * 4, s2 * (Math.PI / 2 + dt * 3), 0); });
      const n = cr.filter(c => t > c + 1.0).length * 2; SHELLS.forEach((s, i) => { s.visible = i < n; s.position.set(HNp.x + (i % 2 ? .2 : -.2) + i * .02, .015, HNp.z + .45 + (i >> 1) * .07); s.rotation.set(Math.PI / 2, 0, i); });
      sparkles(t, hp.x, hp.y + .05, hp.z + .05, .15, ci >= 0 && t > c0 && t < c0 + .6 ? 1 : 0, 0xffffff);
      const h0 = head(HN); cam(lerp(.45, .3, u), h0.y - .3, lerp(HNp.z + 2.4, HNp.z + 2.1, u), 0, h0.y - .45, HNp.z, 42); },
    shock(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t); throne(t, { rm: { face: { eyes: 'open', mouth: 'smile', brows: 'neutral' } }, st: { face: { eyes: 'wide', mouth: 'o', brows: 'up' } }, lk: { face: { eyes: 'wide', mouth: 'o', brows: 'up' } } });
      court(t, { all: { lean: .15, aL: [.9, .2, 1.6], aR: [.5, .3, .8], face: { eyes: 'wide', mouth: 'o', brows: 'up', blush: .3 } } });
      pose(HN, { ...KNEEL, ...HNp, ry: 0, aL: [.75, .15, 1.6], aR: bitePose(.3), face: { eyes: 'down', mouth: 'flat', brows: 'neutral' } }, t);
      neck.visible = true; { const a = handPos(HN, 0); neck.position.copy(a).add(V3(0, -.15, .05)); }
      SHELLS.forEach((s, i) => { s.visible = i < 6; s.position.set(HNp.x + (i % 2 ? .2 : -.2) + i * .02, .015, HNp.z + .45 + (i >> 1) * .07); s.rotation.set(Math.PI / 2, 0, i); });
      cam(lerp(0, .2, u), lerp(2.1, 2.0, u), lerp(1.9, 1.6, u), 0, .9, -2.2, 50); },
    ask(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t); throne(t); court(t, { 0: { aR: [1.2, .4, .5], aL: [.3, .2, .3], face: { eyes: 'open', mouth: t < LN.n6.start + 2.5 ? 'o' : 'flat', brows: 'up', blush: .3 } } });
      pose(HN, { ...KNEEL, ...HNp, ry: lerp(0, -.7, win(t, SH.ask.start + .5, SH.ask.start + 1.4)), aL: [.75, .15, 1.6], aR: [.5, .2, 1.0], face: { eyes: 'open', mouth: 'smile', brows: 'neutral', blush: .3 } }, t);
      neck.visible = true; { const a = handPos(HN, 0); neck.position.copy(a).add(V3(0, -.15, .05)); }
      cam(lerp(.9, .7, u), 1.35, lerp(.6, .4, u), -1.0, 1.05, -2.2, 46); },
    answer(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t); court(t);
      const n8 = t > LN.n8.start;
      pose(HN, { ...KNEEL, ...HNp, ry: -.35, aL: [.75, .15, 1.6], aR: n8 ? [1.0, -.45, 1.9] : [.6, .2, 1.1], nod: n8 ? -.08 : 0, face: { eyes: n8 ? 'happy' : 'open', mouth: n8 ? 'smile' : 'o', brows: 'joy', blush: .4 } }, t);
      neck.visible = true; { const a = handPos(HN, 0); neck.position.copy(a).add(V3(0, -.15, .05)); }
      const c = chest(HN); heartPulse.position.copy(c).add(V3(0, 0, .06)); heartPulse.material.opacity = n8 ? .35 + .15 * Math.sin(t * 5) : 0; heartPulse.scale.setScalar(.35);
      const hp = head(HN); fill.position.set(hp.x - .6, hp.y + .4, hp.z + 1.2); fill.color.set(0xffd8a0); fill.intensity = 2;
      cam(lerp(-.7, -.8, u), hp.y - .2, lerp(HNp.z + 2.3, HNp.z + 2.0, u), hp.x, hp.y - .38, hp.z, 40); },
    doubt(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t);
      court(t, { 2: { aL: [1.1, .3, .4], ry: face(1.75, -2.6, HNp.x, HNp.z) + .3, face: { eyes: 'open', mouth: 'flat', brows: 'firm', blush: 0 } }, 3: { ry: -2.2, nod: .1, face: { eyes: 'open', mouth: 'grin', brows: 'firm', blush: 0 } } });
      pose(HN, { ...KNEEL, ...HNp, ry: .5, aL: [.75, .15, 1.6], aR: [.5, .2, 1.0], face: { eyes: 'open', mouth: 'flat', brows: 'sad', blush: .2 } }, t);
      cam(lerp(2.9, 2.7, u), 1.7, lerp(.3, .1, u), .4, 1.05, -2.0, 46); },
    open(t, u) { show('hall'); light(t > B.open ? 'divine' : 'hall'); sun.position.set(-2, 6, 5); diyas(t); throne(t, { rm: { face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } } }); court(t, t > B.reveal ? { all: { face: { eyes: 'wide', mouth: 'awe', brows: 'up', blush: .4 } } } : {});
      const up = win(t, SH.open.start + .2, SH.open.start + 1.2), o = win(t, B.open - .3, B.open + .9);
      pose(HN, { ...(up < .5 ? KNEEL : {}), ...HNp, ry: 0, aL: [lerp(.7, 1.25, up), lerp(-.3, .55, o) , lerp(2.2, 1.2, o)], aR: [lerp(.7, 1.25, up), lerp(-.3, .55, o), lerp(2.2, 1.2, o)],
        nod: lerp(0, -.12, o), face: { eyes: o > .3 ? 'closed' : 'open', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      hanumanHeart(t, eo(clamp((t - B.open) / 1.6)), 1);
      const c = chest(HN); BEAM.position.set(c.x, c.y + 2.6, c.z - .3); BEAM.material.opacity = .035 * o;
      aura.position.set(c.x, c.y + .2, c.z - .6); aura.material.opacity = .12 * o; aura.scale.setScalar(2.4); divine.position.set(c.x, c.y + .2, c.z + 1.2); divine.intensity = 1.5 * o;
      sparkles(t, c.x, c.y, c.z + .1, .6, o * .35);
      cam(0, lerp(1.25, 1.35, u), lerp(HNp.z + 3.2, HNp.z + 1.6, eo(u)), 0, lerp(1.15, 1.25, u), HNp.z, 44); },
    reveal(t, u) { show('hall'); light('divine'); sun.position.set(-2, 6, 5); diyas(t);
      pose(HN, { ...HNp, ry: 0, aL: [1.25, .55, 1.2], aR: [1.25, .55, 1.2], nod: -.12, face: { eyes: 'closed', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      hanumanHeart(t, 1, 1); const c = chest(HN); aura.position.set(c.x, c.y + .1, c.z - .5); aura.material.opacity = .15; aura.scale.setScalar(2.2); sparkles(t, c.x, c.y, c.z + .1, .5, .4);
      divine.position.set(c.x, c.y + .3, c.z + 1.0); divine.intensity = .8;
      cam(0, c.y + .02, lerp(c.z + 1.0, c.z + .75, u), 0, c.y - .01, c.z, 40); },
    weep(t, u) { show('hall'); light('divine'); sun.position.set(-2, 6, 5); diyas(t);
      const r = win(t, SH.weep.start + .4, SH.weep.end);
      throne(t, { rm: { ...(r > .4 ? { hip: 0, lL: [0, 0], lR: [0, 0] } : SIT), y: r > .4 ? 0 : .5, z: r > .4 ? -3.4 : -4.05, aL: [.9, .5, .6], aR: [.9, .5, .6], face: { eyes: 'happy', mouth: 'smile', brows: 'sad', blush: .6, tear: true } },
        st: { ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'sad', blush: .6, tear: true } } });
      court(t, { all: { ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'sad', blush: .5, tear: true } } });
      pose(HN, { ...HNp, ry: Math.PI, aL: [1.25, .55, 1.2], aR: [1.25, .55, 1.2], face: { eyes: 'closed', mouth: 'smile', brows: 'joy', blush: .5 } }, t); hanumanHeart(t, 1, .7);
      petals(t, 1, 0, -3.2); cam(lerp(-1.7, -1.5, u), 1.6, lerp(-1.1, -1.3, u), -.2, 1.1, -3.8, 50); },
    bless(t, u) { show('hall'); light('divine'); sun.position.set(-2, 6, 5); diyas(t);
      pose(HN, { ...KNEEL, ...HNp, ry: Math.PI - .2, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .6 } }, t);
      pose(RM, { x: -.1, z: HNp.z - .78, ry: .15, aL: [2.05, .05, .05], aR: [.3, .3, .5], nod: .2, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      pose(ST, { x: .55, z: HNp.z - .85, ry: -.35, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .6 } }, t);
      const hp = head(HN); aura.position.set(hp.x, hp.y + .2, hp.z - .3); aura.material.opacity = .14; aura.scale.setScalar(2.5); petals(t, .6, 0, HNp.z); sparkles(t, hp.x, hp.y + .3, hp.z, .7, .3);
      divine.position.set(0, 2.3, HNp.z + 1); divine.intensity = .6;
      cam(lerp(-2.8, -2.55, u), 1.45, lerp(HNp.z - .15, HNp.z - .3, u), .1, 1.15, HNp.z - .4, 44); },
    love(t, u) { show('hall'); light('divine'); sun.position.set(-2, 6, 5); diyas(t);
      pose(HN, { ...HNp, ry: 0, aL: [1.0, -.45, 1.9], aR: [.25, .3, .35], nod: -.1, face: { eyes: 'closed', mouth: 'smile', brows: 'joy', blush: .6 } }, t);
      hanumanHeart(t, .85, 1); const c = chest(HN); aura.position.set(c.x, c.y + .3, c.z - .7); aura.material.opacity = .15; aura.scale.setScalar(3); petals(t, .6, 0, HNp.z - .9, 3.2); sparkles(t, c.x, c.y + .3, c.z, 1.0, .3);
      divine.position.set(c.x, c.y + .4, c.z + 1.4); divine.intensity = .5;
      cam(lerp(.2, 0, u), lerp(1.45, 1.5, u), lerp(HNp.z + 2.9, HNp.z + 2.4, eo(u)), 0, 1.4, HNp.z, 42); },
    end(t, u) { show('hall'); light('divine'); sun.position.set(-2, 6, 5); diyas(t); throne(t, { rm: { face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } } }); court(t, { all: NAMASTE });
      pose(HN, { ...KNEEL, x: 0, z: -2.7, ry: Math.PI, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      petals(t, 1, 0, -2.5); sparkles(t, 0, 2.2, -3.5, 2.5, .4);
      cam(0, 2.5 + u * .2, 1.6 + u * .4, 0, 2.6 + u * .1, -4.0, 50); },
  };

  function render(t) {
    const sh = TL.shots.find(s => t >= s.start && t < s.end) || TL.shots[TL.shots.length - 1];
    hideAll(); divine.color.set(0xffd27a); fill.color.set(0xffc27a); aura.material.color.set(0xffd890); aura.scale.setScalar(6); neck.scale.setScalar(1);
    shots[sh.id](t, clamp((t - sh.start) / (sh.end - sh.start)));
    composer.render();
    // overlay: a dip on every cut, a golden flash as the heart opens, a vignette
    ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, W, H);
    const cut = TL.shots.reduce((a, s) => s.start > 0 ? Math.max(a, 1 - Math.abs(t - s.start) / .22) : a, 0);
    if (cut > 0) { ox.fillStyle = `rgba(10,4,2,${cut * .85})`; ox.fillRect(0, 0, W, H); }
    if (t > B.open && t < B.open + .9) { ox.fillStyle = `rgba(255,225,160,${.55 * (1 - (t - B.open) / .9)})`; ox.fillRect(0, 0, W, H); }
    const vg = ox.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .45, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,2,0,.45)'); ox.fillStyle = vg; ox.fillRect(0, 0, W, H);
  }
  return { render };
}
