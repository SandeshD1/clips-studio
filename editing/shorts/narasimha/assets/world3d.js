// "जब खंभे से प्रकट हुए भगवान विष्णु" (Narasimha): a soft-3D world in three.js, drawn from absolute time t alone.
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
    if (o.headScale) head.scale.setScalar(o.headScale);
    const throat = cyl(.068, .074, .07, skin.clone(), 20); throat.position.y = .02; neck.add(throat);
    root.scale.setScalar(S);
    // props: a flute or a bundle in the right hand
    const props = {};
    if (o.flute) { const fl = cyl(.018, .018, .5, mat(0xc58f4d, { roughness: .45 }), 12); fl.rotation.x = Math.PI / 2; [-.18, .17].forEach(z => { const bd = new THREE.Mesh(new THREE.TorusGeometry(.02, .006, 6, 14), GOLD); bd.position.z = z; fl.add(bd); }); props.flute = fl; scene.add(fl); }
    return { root, pelvis, torso, legs, arms, neck, head, eyes, brows, cheeks, smile, mouthO, tear, props, S, o, throat, skinCol: new THREE.Color(o.skin), trunk, ears, tusks, arms2 };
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
    if (C.tusks) { C.tusks.R.visible = !P.broken; C.tusks.stump.visible = !!P.broken; }
    if (C.arms2) C.arms2.forEach((A, i) => { const v = (i ? P.aR2 : P.aL2) || [.35, .95, 1.5], s = i ? 1 : -1; A.sh.rotation.set(-v[0], 0, v[1] * s); A.el.rotation.set(-v[2], 0, 0); });
    // flute: held across the mouth when playing, otherwise tucked at the waist
    if (C.props.flute) { const fl = C.props.flute; fl.visible = true; C.root.updateMatrixWorld(true);
      if (P.flute === 'play') { const hp = C.head.localToWorld(V3(.22, .1, .14)); fl.position.copy(hp); fl.quaternion.copy(C.head.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 + .15, .12))); }
      else { const wp = C.pelvis.localToWorld(V3(.12, .06, .2)); fl.position.copy(wp); fl.quaternion.copy(C.pelvis.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.5, .6, 1.2))); } }
  }
  const handPos = (C, i) => { C.root.updateMatrixWorld(true); return C.arms[i].hand.getWorldPosition(V3(0, 0, 0)); };

  // ───────── the cast
  const NR = makeChar({ skin: 0xe8a33a, cloth: 0xffd23a, lion: true, hair: 'bald', belt: true, garland: true, bangles: true, anklets: true, sacredThread: true, seed: 5, scale: 1.35, headScale: 1.12 });
  const HK = makeChar({ skin: 0x9a5a48, cloth: 0x3a1050, mustache: true, belt: true, garland: true, bangles: true, shawl: true, seed: 7, scale: 1.2 });
  const PR = makeChar({ skin: 0xeab48a, cloth: 0xffc23a, tilak: true, tuft: true, sacredThread: true, bangles: true, seed: 9, scale: .72, headScale: 1.18 });
  const CT = [[0xc89068, 0x6a2a3a], [0xb88058, 0x3a2a5a], [0xd8a070, 0x5a3a1a], [0xc08a60, 0x2a4a3a]].map(([skin, cloth], i) => makeChar({ skin, cloth, mustache: i % 2 === 0, belt: true, seed: 13 + i }));
  const CAST = [NR, HK, PR, ...CT];
  // Hiranyakashipu's crown (worn, or fallen and rolling) and his mace
  const HCROWN = () => { const g = new THREE.Group(); const c = cyl(.15, .19, .17, GOLD, 28); g.add(c);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, sp = new THREE.Mesh(new THREE.ConeGeometry(.03, .12, 8), GOLD); sp.position.set(Math.cos(a) * .16, .13, Math.sin(a) * .16); g.add(sp); }
    const j = sph(.03, mat(0x8a1aff, { emissive: 0x8a1aff, emissiveIntensity: .6 }), 10); j.position.set(0, .01, .18); g.add(j); return g; };
  const crownOn = HCROWN(); crownOn.position.y = .42; HK.head.add(crownOn);
  const crownOff = HCROWN(); crownOff.scale.setScalar(1.2 * 1.0); scene.add(crownOff);
  const MACE = new THREE.Group(); { const h = cyl(.022, .022, .5, mat(0x5a3a1e), 10); h.position.y = -.2; MACE.add(h);
    const hd = sph(.11, GOLD, 24); hd.position.y = -.48; MACE.add(hd);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, sp = new THREE.Mesh(new THREE.ConeGeometry(.02, .07, 8), GOLD); sp.position.set(Math.cos(a) * .11, -.48 + (i % 2 ? .04 : -.04), Math.sin(a) * .11); sp.lookAt(V3(Math.cos(a), -.48, Math.sin(a)).multiplyScalar(5)); sp.rotateX(Math.PI / 2); MACE.add(sp); } }
  HK.arms[1].hand.add(MACE);
  // Vishnu's chakra: a spinning golden ring of light
  const CHAKRA = new THREE.Group(); { const r = new THREE.Mesh(new THREE.TorusGeometry(.16, .022, 10, 48), glowM(0xffd060)); CHAKRA.add(r);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, sp = new THREE.Mesh(new THREE.ConeGeometry(.025, .07, 8), glowM(0xffe8a0)); sp.position.set(Math.cos(a) * .19, Math.sin(a) * .19, 0); sp.rotation.z = a - Math.PI / 2; CHAKRA.add(sp); }
    for (let i = 0; i < 6; i++) { const sp = cyl(.007, .007, .3, glowM(0xffe8a0), 6); sp.rotation.z = i / 6 * Math.PI; CHAKRA.add(sp); }
    const hub = sph(.035, glowM(0xffffff), 12); CHAKRA.add(hub); const cg = sprite(0xffc050, 1.0, .8); CHAKRA.add(cg); }
  scene.add(CHAKRA);

  // ───────── the pillar: stone with gold bands; it cracks with light, then splits in two
  const STONE = mat(0x8a7a8a, { roughness: .75 }), PH = 3.2, PX = .75, PZ = -1.5;
  const pillar = new THREE.Group(); pillar.position.set(PX, 0, PZ); scene.add(pillar);
  const halves = [0, 1].map(i => { const g = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(.28, .3, PH, 32, 1, false, i * Math.PI, Math.PI), STONE); sh.position.y = PH / 2; sh.castShadow = sh.receiveShadow = true; g.add(sh);
    for (const y of [.35, 1.2, 2.2, 2.95]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.31, .31, .08, 32, 1, false, i * Math.PI, Math.PI), GOLD); b.position.y = y; g.add(b); }
    pillar.add(g); return g; });
  const pbase = rbox(.8, .25, .8, .06, STONE); pbase.position.y = .12; pillar.add(pbase);
  const pcap = rbox(.8, .22, .8, .06, STONE); pcap.position.y = PH + .05; const capG = new THREE.Group(); capG.add(pcap); pillar.add(capG);
  const CRACKM = glowM(0xffd27a, { transparent: true, opacity: 0 });
  const cracks = new THREE.Group(); { const R = rng(17); let y = .4, x = 0;
    for (let i = 0; i < 14; i++) { const ny = y + .17 + R() * .1, nx = (R() - .5) * .16, seg = cyl(.012, .012, Math.hypot(nx - x, ny - y), CRACKM, 6);
      seg.position.set((x + nx) / 2, (y + ny) / 2, .295); seg.rotation.z = Math.atan2(-(nx - x), ny - y); cracks.add(seg); x = nx; y = ny; } }
  pillar.add(cracks);
  const pglow = sprite(0xffc860, 2.5, 0); pglow.position.set(PX, 1.8, PZ + .4); scene.add(pglow);
  const EYEG = [-1, 1].map(s => { const e = sph(.03, glowM(0xffb020), 10); e.scale.set(1.6, .6, .5); e.position.set(PX + s * .07, 2.05, PZ + .3); scene.add(e); const g2 = sprite(0xff9a20, .35, 0); g2.position.copy(e.position); scene.add(g2); return [e, g2]; });
  const DEBRIS = [...Array(26)].map((_, i) => { const d = rbox(.08 + (i % 3) * .04, .06 + (i % 4) * .03, .08, .02, STONE); scene.add(d); return d; });

  // ───────── sets
  const sets = {};
  const add = (k, ...o) => { (sets[k] = sets[k] || new THREE.Group()).add(...o); if (!sets[k].parent) scene.add(sets[k]); };
  const TORCH = [];
  // the asura king's palace: dark stone, purple walls, gold columns, a high throne, torches
  { const fl = rbox(14, .3, 20, .1, mat(0x3a2e3e, { roughness: .35 })); fl.position.set(0, -.15, -2); add('palace', fl);
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 8; j++) { const tl = rbox(.96, .01, .96, .005, mat((i + j) % 2 ? 0x46364c : 0x2e2434, { roughness: .3 })); tl.position.set(i, .005, -6.5 + j); add('palace', tl); }
    const carpet = rbox(1.6, .03, 12, .02, mat(0x5a0a1a, { roughness: .7 })); carpet.position.set(-.7, .02, -1); const bd = rbox(1.85, .02, 12, .02, GOLD); bd.position.set(-.7, .01, -1); add('palace', carpet, bd);
    const wall = rbox(14, 8, .4, .1, mat(0x3a1a3a, { roughness: .8 })); wall.position.set(0, 4, -7); add('palace', wall);
    for (const x of [-4.2, -2.8, 2.8, 4.2]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.9, 2.4), new THREE.MeshBasicMaterial({ map: SKY.dusk, toneMapped: false })); w.position.set(x, 3.4, -6.78); add('palace', w); }
    for (const x of [-2.6, 2.6]) for (const z of [-5.5, -3.2, -.9]) { const col = cyl(.24, .27, 4.8, mat(0x4a3a4e, { roughness: .6 }), 24); col.position.set(x, 2.4, z);
      const b1 = cyl(.29, .29, .1, GOLD, 24); b1.position.set(x, 3.9, z); const b2 = cyl(.29, .29, .1, GOLD, 24); b2.position.set(x, .5, z); add('palace', col, b1, b2);
      const tb = cyl(.05, .07, .3, GOLD, 12); tb.position.set(x + (x < 0 ? .32 : -.32), 2.1, z); const fl2 = sph(.07, glowM(0xffa030), 10); fl2.scale.y = 1.8; fl2.position.set(tb.position.x, 2.35, z);
      const fg = sprite(0xff7a20, 1.0, .8); fg.position.copy(fl2.position); add('palace', tb, fl2, fg); TORCH.push([fl2, fg]); }
    const th = new THREE.Group(); const base = rbox(1.7, .5, 1.2, .1, GOLD); base.position.y = .25; const seat = rbox(1.3, .14, .95, .07, mat(0x5a0a1a)); seat.position.y = .55;
    const back = rbox(1.5, 2.1, .22, .2, GOLD); back.position.set(0, 1.5, -.5); const disc = new THREE.Mesh(new THREE.TorusGeometry(.5, .06, 10, 40), mat(0x8a1aff, { emissive: 0x5a0aaa, emissiveIntensity: .6 })); disc.position.set(0, 2.1, -.37);
    const step = rbox(2.0, .16, .6, .06, GOLD); step.position.set(0, .08, .8); th.add(base, seat, back, disc, step); th.position.set(-.7, 0, -4.4); add('palace', th); }
  // heaven: clouds at sunset, a great sun
  { const cm = mat(0xfff4f0, { roughness: .9 }); const R = rng(23);
    for (let i = 0; i < 70; i++) { const c = sph(.6 + R() * 1.1, cm, 20); c.scale.y = .45; c.position.set((R() - .5) * 18, -.35 + R() * .2, -R() * 16 + 3); add('heaven', c); }
    const sunM = sph(5, glowM(0xffd27a), 40); sunM.position.set(0, 3, -60); const sg = sprite(0xffb050, 50, .7); sg.position.copy(sunM.position); add('heaven', sunM, sg); }
  const aura = sprite(0xffd890, 6, 0); scene.add(aura);
  const aura2 = sprite(0xfff0d0, 3, 0); scene.add(aura2);
  const SPK = new THREE.Group(); scene.add(SPK); const sparks = [...Array(60)].map(() => { const s = sprite(0xffffff, .12, .9); SPK.add(s); return s; });
  function sparkles(t, cx, cy, cz, spread, k, color = 0xffe0a0) { SPK.visible = k > 0; if (!SPK.visible) return; const R = rng(9);
    sparks.forEach((s, i) => { const a = R() * 6.283, r = R() * spread, ph = (t * (.3 + R() * .4) + R()) % 1; s.position.set(cx + Math.cos(a) * r, cy + ph * spread * 1.2 - spread * .3, cz + Math.sin(a) * r * .6);
      s.material.color.setHex(i % 3 ? color : 0xffffff); s.material.opacity = k * Math.sin(ph * Math.PI) * .9; const sz = (.05 + R() * .12) * (1 + .3 * Math.sin(t * 9 + i)); s.scale.set(sz, sz, 1); }); }
  const PET = [...Array(36)].map((_, i) => { const p = sph(.03, mat([0xff7aa0, 0xffb0c8, 0xffd060][i % 3], { roughness: .5 }), 8); p.scale.set(1, .3, .7); scene.add(p); return p; });
  function petals(t, k, cy = 3) { const R = rng(51); PET.forEach((p, i) => { p.visible = k > 0; if (!p.visible) return; const ph = (t * (.12 + R() * .1) + R()) % 1;
      p.position.set((R() - .5) * 4 + Math.sin(t + i) * .3, cy - ph * cy, (R() - .5) * 3 - .5); p.rotation.set(t * 2 + i, t + i, 0); }); }

  // ───────── cameras, lighting, helpers
  let shake = 0;
  function cam(px, py, pz, tx, ty, tz, fov = 40) { const sx = shake * Math.sin(T * 63), sy = shake * Math.cos(T * 71);
    camera.position.set(px + sx, py + sy, pz); camera.lookAt(tx + sx, ty + sy, tz); camera.fov = fov; camera.updateProjectionMatrix(); }
  let T = 0;
  function show(...names) { for (const k of ['palace', 'heaven']) if (sets[k]) sets[k].visible = names.includes(k); if (!names.includes('palace')) { pillar.visible = false; pglow.visible = false; } else pglow.visible = true; }
  const SKY3 = { asura: grad([[0, '#0e0614'], [1, '#2a0a2a']]), divine: grad([[0, '#2a1240'], [.6, '#8a3a2a'], [1, '#ffb060']]), heaven: grad([[0, '#6a7ad8'], [.45, '#f0a0b0'], [.8, '#ffd090'], [1, '#fff0c8']]) };
  function light(mode) {
    const M = { asura: [0xffa070, 1.0, 0xb090d0, 0x2a1020, .8, SKY3.asura, 0x14081a, .04], divine: [0xffe0b0, 1.3, 0xffe0c0, 0x4a2a2a, .9, SKY3.divine, 0x3a1a1a, .025],
      heaven: [0xffe0c0, 1.6, 0xfff0e0, 0xb08090, .85, SKY3.heaven, 0xf0c0c8, .008] }[mode];
    sun.color.set(M[0]); sun.intensity = M[1]; hemi.color.set(M[2]); hemi.groundColor.set(M[3]); hemi.intensity = M[4]; scene.background = M[5]; scene.fog = new THREE.FogExp2(M[6], M[7]);
  }
  const face = (fx, fz, tx, tz) => Math.atan2(tx - fx, tz - fz);
  const LOTUS = { hip: -.42, lL: [1.45, 2.45, .65], lR: [1.45, 2.45, .65] };
  const SIT = { hip: -.18, lL: [1.5, 1.5], lR: [1.5, 1.5] };
  const NAMASTE = { aL: [1.05, -.42, 1.85], aR: [1.05, -.42, 1.85] };
  const KNEEL = { hip: -.3, lL: [.05, 1.55], lR: [.05, 1.55] };
  const ROAR = { aL: [1.6, .9, .9], aR: [1.6, .9, .9], face: { eyes: 'wide', mouth: 'joy', brows: 'firm', blush: 0 } };
  const hideAll = () => { CAST.forEach(C => { pose(C, { show: false }, 0); C.root.scale.setScalar(C.S); }); [...DEBRIS, crownOff, CHAKRA].forEach(o => o.visible = false);
    MACE.visible = true; crownOn.visible = true; pillar.visible = true; halves.forEach((h, i) => { h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); }); capG.position.set(0, 0, 0); capG.rotation.set(0, 0, 0);
    CRACKM.opacity = 0; pglow.material.opacity = 0; EYEG.forEach(([e, g]) => { e.visible = false; g.material.opacity = 0; });
    aura.material.opacity = 0; aura2.material.opacity = 0; sparkles(0, 0, 0, 0, 1, 0); petals(0, 0); divine.intensity = 0; fill.intensity = 0; shake = 0;
    HK.skinCol.setHex(0x9a5a48); };
  const torches = t => TORCH.forEach(([f, g], i) => { const k = 1 + .15 * Math.sin(t * 13 + i * 2) + .1 * Math.sin(t * 7.3 + i); f.scale.set(k, 1.8 * k, k); g.scale.setScalar(1.0 * k); });
  function court(t, bow = 0) { CT.forEach((C, i) => { const x = i < 2 ? -2.0 : .9 + (i - 2) * .1, z = -2.6 + (i % 2) * 1.1 - (i < 2 ? 0 : .2);
      const xx = i < 2 ? -1.9 : 1.35; pose(C, { ...(bow > .3 ? KNEEL : {}), x: xx, z: -2.8 + (i % 2) * 1.0, ry: face(xx, -2.8 + (i % 2), -.7, -4.4), lean: .5 * bow, nod: .5 * bow,
        aL: bow > .3 ? [1.0, -.3, 1.6] : [.1, .15, .2], aR: bow > .3 ? [1.0, -.3, 1.6] : [.1, .15, .2], face: { eyes: bow > .3 ? 'down' : 'open', mouth: 'flat', brows: 'sad', blush: .1 } }, t); }); }
  const head = C => { C.root.updateMatrixWorld(true); return C.head.localToWorld(V3(0, .2, 0)); };

  // ───────── shots
  const SH = {}; TL.shots.forEach(s => SH[s.id] = s);
  const PRp = { x: -.25, z: -.5 };
  const shots = {
    hook(t, u) { show('palace'); light('asura'); sun.position.set(-3, 6, 4); torches(t);
      pose(PR, { ...PRp, ry: face(PRp.x, PRp.z, PX, PZ), ...NAMASTE, face: { eyes: 'closed', mouth: 'smile', brows: 'neutral', blush: .4 } }, t);
      CRACKM.opacity = .35 + .25 * Math.sin(t * 3); pglow.material.opacity = .25 + .1 * Math.sin(t * 3); fill.position.set(PX, 1.6, PZ + .8); fill.color.set(0xffc060); fill.intensity = 2;
      cam(lerp(-1.2, -.6, u), lerp(1.3, 1.6, u), lerp(3.6, 2.4, eo(u)), lerp(.2, PX - .1, u), lerp(1.3, 1.6, u), PZ, 46); },
    tease(t, u) { show('palace'); light('asura'); sun.position.set(-3, 6, 4); torches(t); sun.intensity = .5; hemi.intensity = .4;
      const k = win(t, B.eyes - .2, B.eyes + .5); CRACKM.opacity = .45 + .3 * k; pglow.material.opacity = .08 + .1 * k;
      EYEG.forEach(([e, g]) => { e.visible = true; e.scale.set(1.6, .6 * k + .01, .5); g.material.opacity = .9 * k; });
      fill.position.set(PX + .6, 2.4, PZ + 1.4); fill.color.set(0xffa030); fill.intensity = .8 + 1.2 * k;
      cam(PX - .25, 1.75, lerp(PZ + 3.0, PZ + 2.2, eo(u)), PX, 1.85, PZ, 42); },
    king(t, u) { show('palace'); light('asura'); sun.position.set(-3, 6, 4); torches(t); court(t, 0);
      pose(HK, { ...SIT, x: -.7, z: -4.25, y: .55, ry: 0, aL: [.4, .35, .6], aR: [.7, .25, 1.4], nod: -.1, face: { eyes: 'happy', mouth: 'joy', brows: 'firm', blush: .1 } }, t);
      fill.position.set(-.7, 2.0, -3.2); fill.color.set(0xff9a50); fill.intensity = 4;
      cam(lerp(-.4, -.6, u), lerp(.7, .9, u), lerp(-1.4, -2.0, eo(u)), -.7, 1.7, -4.3, 44); },
    decree(t, u) { show('palace'); light('asura'); sun.position.set(-3, 6, 4); torches(t); const bw = win(t, B.bow - .3, B.bow + .5); court(t, bw);
      pose(HK, { x: -.7, z: -3.65, y: .16, ry: 0, aR: [2.8, .35, .2], aL: [.3, .6, .9], face: { eyes: 'open', mouth: 'o', brows: 'firm', blush: .1 } }, t);
      fill.position.set(-.7, 2.4, -2.8); fill.color.set(0xff9a50); fill.intensity = 4;
      cam(lerp(.9, .6, u), lerp(1.7, 1.9, u), lerp(.6, .9, u), -.6, 1.1, -3.4, 48); },
    prahlad(t, u) { show('palace'); light('asura'); sun.position.set(-3, 6, 4); torches(t);
      pose(PR, { ...LOTUS, ...PRp, ry: .3, ...NAMASTE, face: { eyes: 'closed', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      const hp = head(PR); aura.position.set(hp.x, hp.y - .05, hp.z - .3); aura.material.opacity = .3; aura.scale.setScalar(1.8); aura.material.color.set(0x9ad0ff);
      CHAKRA.visible = true; CHAKRA.position.set(hp.x, hp.y + .42, hp.z - .25); CHAKRA.rotation.set(0, 0, -t * 2); CHAKRA.scale.setScalar(.55);
      divine.position.set(hp.x, hp.y + .6, hp.z + .6); divine.color.set(0xa8d8ff); divine.intensity = 2; sparkles(t, hp.x, hp.y + .3, hp.z, .5, .3, 0xa8d8ff);
      cam(lerp(-.05, -.15, u), lerp(.85, .8, u), lerp(1.9, 1.5, eo(u)), PRp.x, .75, PRp.z, 44); },
    ask(t, u) { show('palace'); light('asura'); sun.position.set(-3, 6, 4); torches(t);
      const w = win(t, SH.ask.start, SH.ask.start + 2.4), hx = lerp(-1.6, -.95, w), hz = lerp(-2.6, -.75, w), pt = win(t, B.point - .3, B.point + .1);
      pose(HK, { x: hx, z: hz, ry: pt > 0 ? lerp(face(hx, hz, PRp.x, PRp.z), face(hx, hz, PX, PZ) - .5, pt) : face(hx, hz, PRp.x, PRp.z), walk: w > 0 && w < 1 ? 1.1 : 0, wph: t * 9,
        aL: pt > 0 ? [lerp(.2, 1.55, pt), lerp(.15, .15, pt), .1] : [.3, .3, .6], aR: [.5, .2, 1.0], keepArms: pt > 0, face: { eyes: 'open', mouth: t > LN.n7.start ? 'o' : 'flat', brows: 'firm', blush: .1 } }, t);
      pose(PR, { ...PRp, ry: face(PRp.x, PRp.z, hx, hz), ...NAMASTE, face: { eyes: 'open', mouth: 'smile', brows: 'neutral', blush: .4 } }, t);
      CRACKM.opacity = .2; pglow.material.opacity = .1; { const hh = head(HK); fill.position.set(hh.x + .7, hh.y + .3, hh.z + 1.0); fill.color.set(0xffb070); fill.intensity = 3.5; }
      cam(lerp(.7, .6, u), 1.8, lerp(1.7, 1.5, u), -.95, 1.3, -.8, 50); },
    answer(t, u) { show('palace'); light('asura'); sun.position.set(-3, 6, 4); torches(t);
      pose(PR, { ...PRp, ry: face(PRp.x, PRp.z, -.95, -.75) + .9, ...NAMASTE, face: { eyes: t > LN.n9.start ? 'happy' : 'open', mouth: t > LN.n9.start ? 'joy' : 'smile', brows: 'joy', blush: .55 } }, t);
      pose(HK, { x: -.95, z: -.75, ry: face(-.95, -.75, PRp.x, PRp.z), aL: [.3, .3, .6], aR: [.5, .2, 1.0], face: { eyes: 'open', mouth: 'flat', brows: 'firm' } }, t);
      CRACKM.opacity = .3 + .2 * u; pglow.material.opacity = .2 + .15 * u; const hp = head(PR); fill.position.set(hp.x + .4, hp.y + .3, hp.z + .8); fill.color.set(0xffd8a0); fill.intensity = 2.5;
      cam(lerp(-1.75, -1.6, u), 1.05, lerp(.45, .35, u), PRp.x, .8, PRp.z, 42); },
    strike(t, u) { show('palace'); light('asura'); sun.position.set(-3, 6, 4); torches(t);
      const hx = .05, hz = -.95, up = win(t, SH.strike.start + .3, B.strike - .25), hit2 = win(t, B.strike - .25, B.strike);
      pose(HK, { x: hx, z: hz, ry: face(hx, hz, PX, PZ), lean: lerp(-.15, .3, hit2), aR: [lerp(lerp(.5, 3.0, up), 1.2, hit2), .15, lerp(1.0, .2, up)], aL: [.4, .5, .9], face: { eyes: 'open', mouth: 'o', brows: 'firm' } }, t);
      pose(PR, { x: -.55, z: -.35, ry: face(-.55, -.35, PX, PZ), ...NAMASTE, face: { eyes: 'closed', mouth: 'smile', brows: 'neutral', blush: .4 } }, t);
      const k = t > B.strike ? 1 : 0; CRACKM.opacity = .3 + .7 * k; pglow.material.opacity = .2 + .5 * k; shake = k * .05 * Math.max(0, 1 - (t - B.strike) / .6);
      fill.position.set(PX - .3, 1.4, PZ + .8); fill.color.set(0xffc060); fill.intensity = 1.5 + 5 * k;
      cam(lerp(-1.2, -1.0, u), 1.3, lerp(1.2, 1.0, u), (hx + PX) / 2, 1.3, (hz + PZ) / 2, 46); },
    emerge(t, u) { show('palace'); light('divine'); sun.position.set(-3, 6, 4); torches(t);
      const b = clamp((t - B.burst) / .9), g = eo(b);
      halves.forEach((h, i) => { const s2 = i ? 1 : -1; h.position.set(Math.cos(i * Math.PI + Math.PI / 2) * g * .9, 0, Math.sin(i * Math.PI + Math.PI / 2) * g * .3); h.rotation.z = -s2 * g * .5; });
      halves[0].position.x = -g * .9; halves[1].position.x = g * .9; capG.position.y = g * 1.2; capG.rotation.x = g * .6;
      DEBRIS.forEach((d, i) => { d.visible = b > 0; const R = rng(i + 3), a = R() * 6.283, v = 1 + R() * 2.2, tt = Math.max(0, t - B.burst);
        d.position.set(PX + Math.cos(a) * v * tt * .9, Math.max(.05, .5 + R() * 2.6 + (2 * R()) * tt - 4.9 * tt * tt), PZ + Math.sin(a) * v * tt * .6 + .2); d.rotation.set(tt * 6 * R(), tt * 5, tt * 4 * R()); });
      const rise = eo(clamp((t - B.burst) / 1.0));
      pose(NR, { x: PX, z: PZ + .1, y: lerp(.9, 0, rise), ry: face(PX, PZ, -.4, .8), ...ROAR,
        face: { eyes: 'wide', mouth: t > B.burst + .2 && t < B.burst + 3.4 ? 'joy' : 'smile', brows: 'firm', blush: 0 } }, t);
      NR.root.scale.setScalar(NR.S * lerp(.15, 1, back(clamp((t - B.burst) / .8))));
      if (t < B.burst) NR.root.visible = false;
      aura.position.set(PX, 2.2, PZ - .3); aura.material.color.set(0xffc860); aura.material.opacity = .7 * clamp((t - B.burst) / .3) * (1 - .4 * u); aura.scale.setScalar(6);
      divine.position.set(PX - .6, 2.4, PZ + 2); divine.color.set(0xffd27a); divine.intensity = 6 * clamp((t - B.burst) / .4);
      sparkles(t, PX, 1.8, PZ, 1.6, .7); shake = .06 * Math.max(0, 1 - (t - B.burst) / 1.4) * (t > B.burst ? 1 : 0);
      cam(lerp(-.9, -.7, u), lerp(.45, .55, u), lerp(1.9, 1.5, eo(u)), PX - .05, 1.85, PZ, 50); },
    protect(t, u) { show('palace'); light('divine'); sun.position.set(-3, 6, 4); torches(t); pillar.visible = false;
      const nx = -.15, nz = -.85, hx = -1.35, hz = -.35, f = win(t, B.fall - .2, B.fall + .3), gone = clamp((t - B.fall - .6) / 1.4);
      pose(NR, { x: nx, z: nz, ry: face(nx, nz, hx, hz), aL: [1.3, .5, .5], aR: [.9, -.1, .6], lean: .1, face: { eyes: 'open', mouth: u < .35 ? 'joy' : 'flat', brows: 'firm', blush: 0 } }, t);
      pose(PR, { x: .55, z: -1.1, ry: face(.55, -1.1, nx, nz), ...NAMASTE, face: { eyes: 'open', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      MACE.visible = f < .5; crownOn.visible = f < .5;
      pose(HK, { ...(f > .5 ? KNEEL : {}), x: hx, z: hz, ry: face(hx, hz, nx, nz), lean: lerp(-.25, .35, f), aL: [1.4, .4, .9], aR: [1.4, .4, .9], nod: .2 * f, show: gone < 1,
        face: { eyes: 'wide', mouth: 'o', brows: 'sad', blush: .2, tear: f > .5 } }, t);
      HK.root.scale.setScalar(HK.S * (1 - gone)); HK.root.position.y += gone * .3;
      crownOff.visible = f > .4; { const cf = clamp((t - B.fall) / .8); crownOff.position.set(hx + .35 * cf + .05, lerp(1.9, .15, eo(cf)) - Math.sin(cf * Math.PI) * -.2, hz + .3 * cf); crownOff.rotation.set(cf * 2.2, cf * 3, cf * 1.4); }
      aura2.position.set(hx, .9, hz + .1); aura2.material.opacity = .9 * Math.sin(Math.min(1, gone * 1.2) * Math.PI); aura2.scale.setScalar(2.4);
      sparkles(t, hx, .9, hz, .8, gone > 0 && gone < 1 ? .9 : .25);
      const hp = head(NR); aura.position.set(hp.x, hp.y, hp.z - .4); aura.material.color.set(0xffc860); aura.material.opacity = .4; aura.scale.setScalar(3.5);
      divine.position.set(nx - .4, 2.4, nz + 2); divine.color.set(0xffd27a); divine.intensity = 2.5;
      cam(lerp(-.6, -.75, u), 1.4, lerp(3.5, 3.2, u), -.75, 1.15, -.6, 54); },
    lesson(t, u) { show('heaven'); light('heaven'); sun.position.set(2, 6, 6);
      pose(NR, { x: .3, z: -.1, ry: -.4, aL: [1.0, -.25, .55], aR: [.3, .3, .6], nod: .15, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .3 } }, t);
      pose(PR, { x: -.25, z: .2, ry: .55, ...NAMASTE, nod: -.1, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .55 } }, t);
      const hp = head(NR); aura.position.set(hp.x, hp.y, hp.z - .5); aura.material.color.set(0xffe0a0); aura.material.opacity = .3; aura.scale.setScalar(3.5); petals(t, 1); sparkles(t, 0, 1.4, -.4, 2, .4);
      cam(lerp(-.1, .1, u), lerp(1.3, 1.4, u), lerp(4.1, 3.5, u), .05, 1.25, 0, 44); },
    jai(t, u) { show('heaven'); light('heaven'); sun.position.set(2, 6, 6);
      const j = win(t, B.jai - .4, B.jai + .2);
      pose(NR, { x: 0, z: 0, ry: 0, aL: [lerp(.4, 1.25, j), .25, lerp(.5, 1.6, j)], aR: [lerp(.4, 2.2, j), .55, lerp(.5, .9, j)], face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .3 } }, t);
      CHAKRA.visible = j > 0; { const hp = handPos(NR, 1); CHAKRA.position.set(hp.x - .05, hp.y + .3, hp.z + .05); CHAKRA.rotation.set(0, 0, -t * 4); CHAKRA.scale.setScalar(.95 * j); }
      const hp = head(NR); aura.position.set(hp.x, hp.y - .1, hp.z - .6); aura.material.color.set(0xffe0a0); aura.material.opacity = .25 + .2 * j; aura.scale.setScalar(4);
      divine.position.set(0, 2.2, 1.6); divine.color.set(0xffd27a); divine.intensity = .8 * j; petals(t, 1, 3.2); sparkles(t, 0, 2.0, -.2, 1.4, .4 + .4 * j);
      cam(lerp(.35, .15, u), lerp(1.8, 1.85, u), lerp(4.4, 3.9, eo(u)), .15, 1.85, 0, 44); },
    end(t, u) { show('heaven'); light('heaven'); sun.position.set(2, 6, 6);
      pose(NR, { x: .35, z: -.1, ry: -.35, aL: [1.25, .25, 1.6], aR: [.3, .3, .6], face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .3 } }, t);
      pose(PR, { x: -.35, z: .2, ry: .5, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .55 } }, t);
      petals(t, 1); sparkles(t, 0, 2, -.4, 3, .5);
      cam(0, 2.6 + u * .2, 5.0 + u * .4, 0, 2.75 + u * .15, 0, 46); },
  };

  function render(t) {
    T = t; const sh = TL.shots.find(s => t >= s.start && t < s.end) || TL.shots[TL.shots.length - 1];
    hideAll(); divine.color.set(0xffd27a); fill.color.set(0xffc27a); aura.material.color.set(0xffd890); aura.scale.setScalar(6);
    shots[sh.id](t, clamp((t - sh.start) / (sh.end - sh.start)));
    composer.render();
    // overlay: a dip on every cut, a white flash as the pillar bursts, a gold flash on the strike, a vignette
    ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, W, H);
    const cut = TL.shots.reduce((a, s) => s.start > 0 && s.id !== 'emerge' ? Math.max(a, 1 - Math.abs(t - s.start) / .22) : a, 0);
    if (cut > 0) { ox.fillStyle = `rgba(8,2,10,${cut * .85})`; ox.fillRect(0, 0, W, H); }
    for (const [b, c, k, d] of [[B.strike, '255,220,150', .35, .4], [B.burst, '255,250,235', 1.0, 1.1]]) if (t > b && t < b + d) { ox.fillStyle = `rgba(${c},${k * (1 - (t - b) / d)})`; ox.fillRect(0, 0, W, H); }
    const vg = ox.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .45, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,0,10,.5)'); ox.fillStyle = vg; ox.fillRect(0, 0, W, H);
  }
  return { render };
}
