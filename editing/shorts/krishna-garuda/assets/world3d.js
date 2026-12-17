// "जब कृष्ण ने एक साथ तोड़ा तीन लोगों का घमंड!": a soft-3D world in three.js, drawn from absolute time t alone.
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
  const KR = makeChar({ skin: 0x3f74d6, cloth: 0xf5b52e, crown: true, longHair: true, tilak: true, belt: true, garland: true, bangles: true, anklets: true, flute: true, seed: 3 });
  const RM = makeChar({ skin: 0x3f86c8, cloth: 0xf5b52e, smallCrown: true, longHair: true, tilak: true, belt: true, garland: true, bangles: true, anklets: true, seed: 4 });
  const SB = makeChar({ skin: 0xf0c098, cloth: 0x9a2a9a, saree: true, blouse: true, pallu: true, longHair: true, bindi: true, bangles: true, anklets: true, smallCrown: true, seed: 11 });
  const GR = makeChar({ skin: 0xe8a83a, cloth: 0xc81e1a, bird: true, hair: 'bald', belt: true, garland: true, bangles: true, anklets: true, seed: 7, scale: 1.1 });
  const HN = makeChar({ skin: 0xd8642a, cloth: 0xc81e1a, monkey: true, hair: 'bald', belt: true, garland: true, bangles: true, anklets: true, sacredThread: true, seed: 5, scale: 1.15 });
  const CAST = [KR, RM, SB, GR, HN];
  // Sudarshan chakra: a spinning golden wheel of light with twelve blades
  function makeChakra() { const C = new THREE.Group(); const r = new THREE.Mesh(new THREE.TorusGeometry(.16, .022, 10, 48), glowM(0xffd060)); C.add(r);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, sp = new THREE.Mesh(new THREE.ConeGeometry(.025, .07, 8), glowM(0xffe8a0)); sp.position.set(Math.cos(a) * .19, Math.sin(a) * .19, 0); sp.rotation.z = a - Math.PI / 2; C.add(sp); }
    for (let i = 0; i < 6; i++) { const sp = cyl(.007, .007, .3, glowM(0xffe8a0), 6); sp.rotation.z = i / 6 * Math.PI; C.add(sp); }
    const hub = sph(.035, glowM(0xffffff), 12); C.add(hub); const cg = sprite(0xffc050, 1.0, .7); C.add(cg); C.userData.glow = cg; scene.add(C); return C; }
  const CK = makeChakra();
  const GADA = new THREE.Group(); { const h = cyl(.025, .025, .7, GOLD, 12); h.position.y = -.2; GADA.add(h); const hd = sph(.16, GOLD, 28); hd.scale.y = 1.15; hd.position.y = -.62; GADA.add(hd);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(.165, .02, 8, 30), mat(0xd4204a, { roughness: .3 })); rg.rotation.x = Math.PI / 2; rg.position.y = -.62; GADA.add(rg); const tp = sph(.04, GOLD, 12); tp.position.y = -.82; GADA.add(tp); }
  HN.arms[0].hand.add(GADA);
  const BOW = new THREE.Group(); { const arc = new THREE.Mesh(new THREE.TorusGeometry(.42, .018, 8, 40, Math.PI * .85), mat(0x8a4a1e, { roughness: .4 })); arc.rotation.z = Math.PI / 2 - Math.PI * .425; BOW.add(arc);
    const str = cyl(.003, .003, .8, mat(0xfff4d0), 4); str.position.x = .1; BOW.add(str); [1, -1].forEach(s2 => { const tp = sph(.025, GOLD, 8); tp.position.set(.1, s2 * .4, 0); BOW.add(tp); }); BOW.position.set(0, -.05, .02); BOW.rotation.set(0, Math.PI / 2, 0); }
  RM.arms[0].hand.add(BOW);
  const MIRROR = new THREE.Group(); { const rg = new THREE.Mesh(new THREE.TorusGeometry(.075, .014, 8, 30), GOLD); const gl = new THREE.Mesh(new THREE.CircleGeometry(.072, 30), new THREE.MeshStandardMaterial({ color: 0xe8f0ff, metalness: 1, roughness: .05, envMapIntensity: 1 }));
    const gl2 = new THREE.Mesh(new THREE.CircleGeometry(.07, 30), glowM(0xdfeaff)); gl2.position.z = .002; gl2.material.transparent = true; gl2.material.opacity = .55;
    const hd = cyl(.012, .012, .12, GOLD, 8); hd.position.y = -.13; MIRROR.add(rg, gl, gl2, hd); MIRROR.position.set(0, .14, .02); }
  SB.arms[1].hand.add(MIRROR);
  const BEAM = new THREE.Mesh(new THREE.CylinderGeometry(.3, 1.0, 6, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  scene.add(BEAM);
  const DUST = [...Array(16)].map(() => { const d = sph(.09, mat(0xe8dcc8, { roughness: .9, transparent: true, opacity: .7 }), 10); scene.add(d); return d; });
  function dust(t, t0, x, z, k = 1) { const dt = t - t0; DUST.forEach((d, i) => { d.visible = dt > 0 && dt < 1.1; if (!d.visible) return; const a = i / 16 * 6.283; d.position.set(x + Math.cos(a) * dt * 1.2 * k, .08 + dt * .25, z + Math.sin(a) * dt * .9 * k); d.scale.setScalar((.3 + dt * .7) * k); d.material.opacity = .6 * (1 - dt / 1.1); }); }

  // ───────── sets: Dwarka palace (marble, gold columns, sea windows, an entrance arch), the open sky over the sea, Hanuman's mountain
  const sets = {};
  const add = (k, ...o) => { (sets[k] = sets[k] || new THREE.Group()).add(...o); if (!sets[k].parent) scene.add(sets[k]); };
  const DIYA = [];
  const SEA = grad([[0, '#bfe6ff'], [.5, '#7cc4e8'], [1, '#2a7ab0']]);
  { const marble = mat(0xf4eee6, { roughness: .25 }), wallM = mat(0xb8c8dc, { roughness: .8 }), red = mat(0x2a4a9a, { roughness: .7 });
    const fl = rbox(14, .3, 20, .1, marble); fl.position.set(0, -.15, -2); add('hall', fl);
    const carpet = rbox(1.8, .03, 14, .02, red); carpet.position.set(0, .015, 0); const border = rbox(2.1, .02, 14, .02, GOLD); border.position.set(0, .006, 0); add('hall', carpet, border);
    const wall = rbox(14, 8, .4, .1, wallM); wall.position.set(0, 4, -7); add('hall', wall);
    for (const x of [-4.2, -2.8, 2.8, 4.2]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.6), new THREE.MeshBasicMaterial({ map: SEA, toneMapped: false })); w.position.set(x, 3.2, -6.78);
      const ar = new THREE.Mesh(new THREE.CircleGeometry(.5, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, toneMapped: false })); ar.position.set(x, 4.5, -6.78); const fr = new THREE.Mesh(new THREE.TorusGeometry(.55, .06, 8, 24, Math.PI), GOLD); fr.position.set(x, 4.5, -6.75); add('hall', w, ar, fr); }
    for (const x of [-2.5, 2.5]) for (const z of [-5.5, -3, -.5, 2.0]) { const col = cyl(.22, .24, 4.6, GOLD, 32); col.position.set(x, 2.3, z); const c1 = rbox(.7, .2, .7, .08, GOLD); c1.position.set(x, 4.7, z); const c2 = rbox(.7, .2, .7, .08, GOLD); c2.position.set(x, .1, z); add('hall', col, c1, c2); }
    for (const z of [-5.5, -3, -.5, 2.0]) { const arch = new THREE.Mesh(new THREE.TorusGeometry(2.5, .12, 12, 40, Math.PI), GOLD); arch.position.set(0, 4.8, z); add('hall', arch); }
    const gate = new THREE.Mesh(new THREE.TorusGeometry(1.6, .16, 12, 40, Math.PI), GOLD); gate.position.set(0, 3.0, 4.2); add('hall', gate);
    for (const x of [-1.6, 1.6]) { const gp = cyl(.2, .24, 3.0, GOLD, 24); gp.position.set(x, 1.5, 4.2); add('hall', gp); }
    const th = new THREE.Group(); const base = rbox(2.3, .45, 1.1, .12, GOLD); base.position.y = .22; const seat = rbox(2.0, .14, .9, .07, mat(0xa81a2a, { roughness: .7 }));  seat.position.y = .5;
    const back = rbox(2.2, 1.7, .2, .2, GOLD); back.position.set(0, 1.3, -.45); const sunD = new THREE.Mesh(new THREE.CircleGeometry(.45, 40), glowM(0xffd27a)); sunD.position.set(0, 1.75, -.34);
    const step = rbox(2.6, .14, .5, .06, GOLD); step.position.set(0, .07, .7); th.add(base, seat, back, sunD, step); th.position.set(0, 0, -4.2); add('hall', th);
    const um = new THREE.Mesh(new THREE.SphereGeometry(1.3, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2.4), mat(0xffffff, { roughness: .6, side: THREE.DoubleSide })); um.position.set(0, 2.5, -4.2); um.scale.y = .5; add('hall', um);
    for (const [x, z] of [[-1.4, -3.4], [1.4, -3.4], [-1.4, .9], [1.4, .9]]) { const st = cyl(.05, .09, 1.1, GOLD, 16); st.position.set(x, .55, z); const bowl = sph(.13, GOLD, 16); bowl.scale.y = .45; bowl.position.set(x, 1.12, z);
      const flame = sph(.045, glowM(0xffc04a), 12); flame.scale.y = 1.8; flame.position.set(x, 1.22, z); const fg = sprite(0xff8a30, .8, .8); fg.position.set(x, 1.24, z); add('hall', st, bowl, flame, fg); DIYA.push([flame, fg]); } }
  // the sky: clouds that rush past, the sea far below, streaks of speed
  const CLOUDS = [], STREAK = [];
  { const seaP = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat(0x2a7ab8, { roughness: .3, metalness: .2 })); seaP.rotation.x = -Math.PI / 2; seaP.position.y = -8; add('sky', seaP);
    const CM = mat(0xffffff, { roughness: .9 }); const R = rng(77);
    for (let i = 0; i < 18; i++) { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const c = sph(.5 + R() * .5, CM, 16); c.position.set(k * .6 - .9, R() * .3, R() * .4); g.add(c); } g.userData = { x0: R() * 40 - 20, y: R() * 6 - 3.5, z: -3 - R() * 12, sp: .6 + R() * .6 }; g.scale.setScalar(.7 + R()); add('sky', g); CLOUDS.push(g); }
    const SM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, toneMapped: false });
    for (let i = 0; i < 26; i++) { const st = cyl(.008, .008, 1.6, SM, 4); st.rotation.z = Math.PI / 2; st.userData = { x0: R() * 12, y: R() * 3 - .5, z: R() * 2 - 1.5 }; add('sky', st); STREAK.push(st); } }
  // Hanuman's mountain: grass, a banyan tree with a flat rock beneath it, hills, rocks
  { const grass = mat(0x6aa84a, { roughness: .9 }), rock = mat(0x9a8a78, { roughness: .8 }), bark = mat(0x6a4426, { roughness: .8 }), leaf = mat(0x3a8a3a, { roughness: .8 }), leaf2 = mat(0x4fa046, { roughness: .8 });
    const gr = rbox(30, .3, 30, .1, grass); gr.position.set(0, -.15, -4); add('forest', gr);
    const tr = cyl(.22, .32, 2.6, bark, 16); tr.position.set(-1.1, 1.3, -2.6); add('forest', tr);
    [[-1.1, 2.9, -2.6, 1.2, leaf], [-.2, 2.6, -2.4, .9, leaf2], [-2.0, 2.5, -2.8, .9, leaf2], [-1.2, 3.6, -2.9, .9, leaf]].forEach(([x, y, z, r, m]) => { const c = sph(r, m, 20); c.position.set(x, y, z); add('forest', c); });
    const seat = rbox(1.1, .4, .8, .15, rock); seat.position.set(0, .2, -2.0); add('forest', seat);
    for (const [x, z, r, m] of [[-6, -14, 5, mat(0x7ab05a)], [4, -16, 6, mat(0x6aa04e)], [11, -12, 4, mat(0x82b860)], [-12, -10, 4, mat(0x72aa56)]]) { const h = sph(r, m, 24); h.scale.y = .55; h.position.set(x, 0, z); add('forest', h); }
    for (const [x, z, r] of [[1.6, -1.2, .25], [2.0, -2.6, .35], [-2.4, -1.0, .2], [1.2, .4, .15]]) { const rk = sph(r, rock, 10); rk.scale.y = .6; rk.position.set(x, r * .3, z); add('forest', rk); } }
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
  function show(...names) { for (const k of ['hall', 'sky', 'forest']) if (sets[k]) sets[k].visible = names.includes(k); }
  const SKY3 = { dark: grad([[0, '#05040e'], [1, '#141030']]), hall: grad([[0, '#2a3a5a'], [1, '#8aa8c8']]), divine: grad([[0, '#3a2a40'], [.6, '#a87a6a'], [1, '#ffd090']]),
    day: grad([[0, '#3a8ae0'], [.6, '#8cc8ff'], [1, '#e6f4ff']]), sunset: grad([[0, '#3a3a7a'], [.45, '#e87a5a'], [.8, '#ffb070'], [1, '#ffe0a0']]) };
  function light(mode) {
    const M = { dark: [0xa0b0ff, .5, 0x4a4a7a, 0x08060e, .3, SKY3.dark, 0x05040e, .07], hall: [0xffeed8, 2.0, 0xeef2ff, 0x5a4a3a, 1.0, SKY3.hall, 0x8a9ab8, .022],
      divine: [0xffe0b0, 1.6, 0xffe8c8, 0x6a3a2a, .8, SKY3.divine, 0x8a6a5a, .02], day: [0xfff4e0, 2.2, 0xdff0ff, 0x4a7aa0, 1.1, SKY3.day, 0xbfe0ff, .012],
      sunset: [0xffc890, 2.0, 0xffe0c0, 0x4a5a3a, .95, SKY3.sunset, 0xe8a880, .02] }[mode];
    sun.color.set(M[0]); sun.intensity = M[1]; hemi.color.set(M[2]); hemi.groundColor.set(M[3]); hemi.intensity = M[4]; scene.background = M[5]; scene.fog = new THREE.FogExp2(M[6], M[7]);
  }
  const face = (fx, fz, tx, tz) => Math.atan2(tx - fx, tz - fz);
  const head = C => { C.root.updateMatrixWorld(true); return C.head.localToWorld(V3(0, .2, 0)); };
  const mouthPos = C => { C.root.updateMatrixWorld(true); return C.head.localToWorld(V3(0, .1, .3)); };
  const chest = C => { C.root.updateMatrixWorld(true); return C.torso.localToWorld(V3(0, .25, .17)); };
  const SIT = { hip: -.18, lL: [1.5, 1.5], lR: [1.5, 1.5] };
  const NAMASTE = { aL: [1.05, -.42, 1.85], aR: [1.05, -.42, 1.85] };
  const KNEEL = { hip: -.3, lL: [.05, 1.55], lR: [.05, 1.55] };
  const PROUD = { nod: -.14, face: { eyes: 'happy', mouth: 'grin', brows: 'firm', blush: .3 } };
  const BLESS = { aR: [1.5, .1, .5] };
  const UPF = [2.7, .2, .3];                       // right arm raised, finger up (the chakra spins above it)
  const hideAll = () => { CAST.forEach(C => pose(C, { show: false }, 0)); CK.visible = false; GADA.visible = false; BOW.visible = false; MIRROR.visible = false; DUST.forEach(d => d.visible = false);
    BEAM.material.opacity = 0; aura.material.opacity = 0; sparkles(0, 0, 0, 0, 1, 0); petals(0, 0); divine.intensity = 0; fill.intensity = 0; };
  const diyas = t => DIYA.forEach(([f, g], i) => { const k = 1 + .12 * Math.sin(t * 11 + i * 2); f.scale.set(k, 1.8 * k, k); g.scale.setScalar(.8 * k); });
  function chakra(t, pos, sc = 1, glow = 1) { CK.visible = true; CK.position.copy(pos); CK.scale.setScalar(sc); CK.rotation.set(0, 0, -t * 9); CK.userData.glow.material.opacity = .7 * glow; }
  const onFinger = C => handPos(C, 1).add(V3(0, .17 * C.S, 0));
  function sky(t, speed = 1) { CLOUDS.forEach(c => { const d = c.userData, x = ((d.x0 - t * 9 * speed * d.sp) % 40 + 40) % 40 - 20; c.position.set(x, d.y, d.z); });
    STREAK.forEach(st => { const d = st.userData, x = ((d.x0 - t * 22 * speed) % 12 + 12) % 12 - 6; st.position.set(x, 2 + d.y, d.z); }); }
  function throne(t, o = {}) {   // Krishna (or Ram) and Satyabhama on the Dwarka throne
    const k = o.ram ? RM : KR; pose(k, { ...SIT, x: -.42, z: -4.05, y: .5, ry: 0, aL: [.5, .3, .9], aR: [.5, .3, .9], face: { eyes: 'open', mouth: 'smile', brows: 'joy', blush: .4 }, ...(o.kr || {}) }, t);
    pose(SB, { ...SIT, x: .42, z: -4.05, y: .5, ry: 0, aL: [.5, .3, .9], aR: [.5, .3, .9], face: { eyes: 'open', mouth: 'smile', brows: 'joy', blush: .5 }, ...(o.sb || {}) }, t); }

  // ───────── shots
  const SH = {}; TL.shots.forEach(s => SH[s.id] = s);
  const shots = {
    hook(t, u) { show('hall'); light('dark'); sun.position.set(-3, 4, 3); diyas(t);
      pose(KR, { x: 0, z: -1.6, ry: 0, aR: UPF, aL: [.3, .2, .4], nod: .05, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .2 }, flute: 'waist' }, t);
      chakra(t, onFinger(KR), lerp(.4, 1, win(t, B.spin - .4, B.spin + .4)), .7);
      fill.position.set(.3, 1.9, -.6); fill.color.set(0xffd8b0); fill.intensity = 3.5; divine.position.copy(CK.position).add(V3(0, 0, .5)); divine.color.set(0xffd060); divine.intensity = 1.6;
      const hp = head(KR); cam(lerp(.35, .2, u), hp.y - .1, lerp(.75, .45, u), .15, hp.y - .05, -1.6, 40); },
    trio(t, u) { show('hall'); light('dark'); sun.position.set(-3, 4, 3); diyas(t);
      const g1 = win(t, B.g1 - .3, B.g1 + .3), g2 = win(t, B.g2 - .3, B.g2 + .3), g3 = win(t, B.g3 - .3, B.g3 + .3);
      pose(KR, { x: 0, z: -2.7, ry: 0, aL: [.3, .2, .4], aR: [.3, .2, .4], face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .2 } }, t);
      pose(GR, { x: -.8, z: -1.9, ry: .35, wing: lerp(.2, 1, g1), aL: [.3, .6, .4], aR: [.3, .6, .4], ...PROUD }, t);
      pose(SB, { x: .8, z: -1.9, ry: -.35, aR: [1.2, .15, 1.8], aL: [.3, .3, .6], ...PROUD }, t); MIRROR.visible = true;
      chakra(t, V3(0, 2.45, -2.2), lerp(.01, 1.3, eo(g2)), .7 * g2);
      fill.color.set(0xffd8a0); fill.position.set(0, 2.6, .2); fill.intensity = lerp(1, 3.5, g3); divine.position.set(0, 1.9, -1.2); divine.intensity = 3 * g2;
      sun.intensity = .6 + 1.0 * g1; hemi.intensity = .45 + .45 * g3;
      cam(lerp(-.3, .3, u), lerp(1.55, 1.65, u), lerp(1.3, 1.8, u), 0, 1.4, -2.2, 50); },
    garuda(t, u) { show('sky'); light('day'); sun.position.set(-4, 8, 6); sky(t, 1.4);
      pose(GR, { x: 0, y: 1.6, z: 0, ry: .75, pitch: 1.05, wing: 1, flapW: 15, aL: [-.5, .25, .1], aR: [-.5, .25, .1], lL: [-.2, .1], lR: [-.2, .1], ...PROUD, nod: -.75 }, t);
      fill.position.set(1.5, 3, 2); fill.color.set(0xfff0d0); fill.intensity = 2;
      const gc = chest(GR); cam(gc.x + lerp(1.0, 1.5, u), gc.y + .5, gc.z + 3.0, gc.x + .2, gc.y + .1, gc.z, 48); },
    satya(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t);
      pose(SB, { x: 0, z: -1.6, ry: .25, aR: [1.35, .1, 1.95], aL: [.4, .5, 1.2], turn: .25, tiltZ: .1 * Math.sin(t * 2), face: { eyes: 'happy', mouth: 'grin', brows: 'joy', blush: .6 } }, t); MIRROR.visible = true;
      const m = MIRROR.getWorldPosition(V3(0, 0, 0)); sparkles(t, m.x, m.y, m.z, .3, .35, 0xffe8f8);
      fill.position.set(.8, 2.2, -.4); fill.color.set(0xffd0e0); fill.intensity = 2;
      const hp = head(SB); cam(lerp(.9, .7, u), hp.y - .25, lerp(.55, .3, u), .05, hp.y - .38, -1.6, 42); },
    chakra(t, u) { show('hall'); light('dark'); sun.position.set(-3, 4, 3); diyas(t);
      const p = V3(0, lerp(1.4, 1.8, u), -2.0); chakra(t, p, lerp(2.2, 3.2, eo(u)), .75);
      sparkles(t, p.x, p.y, p.z + .2, 1.1, .5, 0xffd060); divine.position.copy(p).add(V3(0, 0, 1)); divine.color.set(0xffc040); divine.intensity = 3;
      cam(lerp(-.5, .4, u), .8, lerp(1.4, 1.0, u), 0, 1.6, -2.0, 46); },
    plan(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t);
      throne(t, { kr: { aR: [1.4, -.25, 2.3], aL: [.5, .3, .9], nod: .05, turn: .15, face: { eyes: 'happy', mouth: 'grin', brows: 'joy', blush: .3 } }, sb: { aR: [1.35, .1, 1.95], turn: .3, face: { eyes: 'happy', mouth: 'grin', brows: 'joy', blush: .6 } } }); MIRROR.visible = true;
      fill.position.set(-.4, 2.4, -2.6); fill.color.set(0xffe0b0); fill.intensity = 1.5;
      const hp = head(KR); cam(lerp(-.05, -.25, u), hp.y - .2, lerp(-1.6, -1.9, u), hp.x + .2, hp.y - .38, hp.z, 42); },
    order(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t);
      const sp = t > LN.n8.start; throne(t, { kr: sp ? { aR: [1.35, .2, .2], face: { eyes: 'open', mouth: (t * 7 % 1) < .5 ? 'o' : 'smile', brows: 'joy', blush: .3 } } : { face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .3 } } });
      pose(GR, { ...(sp ? KNEEL : {}), x: -.2, z: -2.3, ry: Math.PI - .15, wing: .3, ...NAMASTE, nod: sp ? .15 : -.12, face: { eyes: 'open', mouth: 'smile', brows: 'neutral', blush: .3 } }, t);
      if (!sp) cam(lerp(1.9, 1.7, u), 1.7, lerp(-.2, -.4, u), -.25, 1.0, -3.3, 48);
      else { const hp = head(KR); cam(.55, hp.y - .05, -2.6, hp.x, hp.y - .2, hp.z, 42); } },
    fly(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t);
      const dt = Math.max(0, t - B.takeoff); pose(GR, { x: 0, z: -1.2, y: dt * dt * 1.6, ry: 0, wing: 1, flapW: 18, pitch: Math.min(.4, dt * .6), aL: [.3, 1.2, .2], aR: [.3, 1.2, .2], ...PROUD }, t);
      dust(t, B.takeoff, 0, -1.2, 1.2);
      const gc = chest(GR); cam(0, 1.1 + gc.y * .45, 2.4, 0, gc.y + .1, -1.2, 50); },
    refuse(t, u) { show('forest'); light('sunset'); sun.position.set(4, 5, 3);
      const sh = win(t, B.shake - .2, B.shake) * (1 - win(t, B.shake + 1.2, B.shake + 1.5));
      pose(HN, { ...SIT, x: 0, z: -2.0, y: .4, ry: 0, ...NAMASTE, turn: .3 * Math.sin((t - B.shake) * 12) * sh, face: { eyes: t < B.shake - .4 ? 'closed' : 'happy', mouth: 'smile', brows: 'joy', blush: .4 } }, t);
      pose(GR, { x: 1.1, z: -1.1, ry: face(1.1, -1.1, 0, -2.0), wing: lerp(1, .2, win(t, SH.refuse.start, SH.refuse.start + .8)), aL: [.9, .3, .3], aR: [.2, .2, .3], face: { eyes: 'open', mouth: t > B.shake + .4 ? 'o' : 'smile', brows: t > B.shake + .4 ? 'up' : 'neutral', blush: .3 } }, t);
      const hp = head(HN); fill.position.set(hp.x + .5, hp.y + .5, hp.z + 1.5); fill.color.set(0xffd0a0); fill.intensity = 1.5;
      cam(lerp(-1.6, -1.4, u), 1.6, lerp(1.2, .9, u), .55, 1.1, -1.6, 50); },
    rama(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t);
      const m = t > B.morph; pose(m ? RM : KR, { x: 0, z: -2.4, ry: 0, aL: m ? [.6, .2, .6] : [.3, .2, .4], aR: m ? [.5, .3, .9] : [.3, .2, .4], face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .4 } }, t); BOW.visible = m;
      pose(SB, { x: 1.2, z: -2.0, ry: -.7, aL: [.3, .3, .6], aR: [.9, .3, 1.6], face: { eyes: m ? 'wide' : 'open', mouth: m ? 'o' : 'smile', brows: 'up', blush: .4 } }, t);
      const g = win(t, B.morph - .8, B.morph) * (1 - win(t, B.morph + .2, B.morph + 1.4)), c = chest(m ? RM : KR);
      aura.position.copy(c); aura.material.opacity = .1 * g * (1 - m); aura.scale.setScalar(1.6); 
      sparkles(t, c.x, c.y, c.z + .1, .8, .5 * g + .15 * m); divine.position.set(c.x, c.y + .4, c.z + 1.2); divine.intensity = 1.2 * g + .3 * m;
      cam(lerp(.3, .1, u), 1.4, lerp(.6, .2, u), .25, 1.15, -2.3, 44); },
    arrive(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t);
      const d = clamp((B.land - t) / .9), z = lerp(-.4, 3.2, d); pose(HN, { x: 0, z, y: d * d * 3.2, ry: Math.PI, ...(t < B.land + .35 ? KNEEL : {}), aR: [.3, .2, .3], aL: [.7, .2, .5], ...(t > B.land + .6 ? NAMASTE : {}), face: { eyes: 'happy', mouth: 'joy', brows: 'joy', blush: .5 } }, t); GADA.visible = t < B.land + .6;
      dust(t, B.land, 0, -.4, 1.2);
      cam(lerp(.6, .4, u), 1.4, lerp(-3.2, -3.0, u), 0, 1.3, .4, 50); },
    stop(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t);
      pose(HN, { x: 0, z: -.4, ry: Math.PI, ...NAMASTE, turn: -.6, face: { eyes: 'open', mouth: 'smile', brows: 'up', blush: .4 } }, t);
      const k = eo(u * 1.2), p = V3(lerp(-3.5, -.85, k), lerp(2.2, 1.65, k), -.4 + Math.sin(u * 6) * .1); chakra(t, p, 1.4, .7);
      sparkles(t, p.x, p.y, p.z, .3, .4, 0xffd060); divine.position.copy(p).add(V3(0, 0, .6)); divine.intensity = 1.5;
      cam(lerp(.1, -.1, u), 1.5, lerp(-3.4, -3.2, u), -.35, 1.4, -.4, 50); },
    mouth(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t);
      const g = t > B.gulp, grab = win(t, SH.mouth.start + .2, SH.mouth.start + .8), toM = win(t, B.gulp - .6, B.gulp);
      pose(HN, { x: 0, z: -.4, ry: Math.PI, aR: [lerp(.8, 1.4, grab) + .5 * toM, lerp(-.3, -.2, grab), lerp(.6, 2.2, toM)], aL: [.3, .2, .3], turn: lerp(-.5, 0, grab), puff: g ? 1 : 0,
        face: { eyes: g ? 'happy' : 'open', mouth: g ? 'flat' : (toM > .5 ? 'o' : 'smile'), brows: 'joy', blush: .55 } }, t);
      if (!g) chakra(t, handPos(HN, 1).add(V3(0, .05, -.06)), lerp(1.4, .5, toM), 1);
      else { const mp = mouthPos(HN); aura.position.copy(mp); aura.material.opacity = .25 + .1 * Math.sin(t * 12); aura.scale.setScalar(.7); aura.material.color.set(0xffc040); }
      const hp = head(HN); cam(lerp(.35, .25, u), hp.y - .05, lerp(-2.7, -2.45, u), hp.x, hp.y - .25, hp.z, 42); },
    humble(t, u) { show('hall'); light('hall'); sun.position.set(-2, 6, 5); diyas(t);
      throne(t, { ram: true, sb: { aL: [.3, .3, .6], aR: [.3, .3, .6], nod: .3, face: { eyes: 'down', mouth: 'sad', brows: 'sad', blush: .7 } } }); BOW.visible = true;
      pose(HN, { ...KNEEL, x: 0, z: -2.4, ry: Math.PI, ...NAMASTE, puff: 1, face: { eyes: 'happy', mouth: 'flat', brows: 'joy', blush: .5 } }, t);
      const gi = win(t, B.garudaIn - .3, B.garudaIn + 1.2); pose(GR, { x: lerp(2.6, 1.5, gi), z: -2.9, y: (1 - gi) * 1.2, ry: -.9, wing: lerp(1, .15, gi), flapW: gi < 1 ? 10 : 0, nod: .35, aL: [.1, .3, .3], aR: [.1, .3, .3], face: { eyes: 'down', mouth: 'o', brows: 'sad', blush: .2 } }, t);
      cam(lerp(1.7, 1.5, u), 1.55, lerp(-1.1, -1.3, u), -.2, 1.0, -3.6, 48); },
    lesson(t, u) { show('hall'); light('divine'); sun.position.set(-2, 6, 5); diyas(t);
      const back = t > B.back, rel = win(t, B.release, B.release + 1.4);
      pose(back ? KR : RM, { x: 0, z: -3.0, ry: 0, aR: rel > .9 ? UPF : [.5, .3, .9], aL: [.3, .2, .4], face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .4 } }, t); BOW.visible = !back;
      pose(HN, { ...KNEEL, x: .8, z: -1.95, ry: Math.PI + .35, ...NAMASTE, puff: t < B.release ? 1 : 0, face: { eyes: 'happy', mouth: t < B.release ? 'flat' : 'smile', brows: 'joy', blush: .5 } }, t);
      pose(GR, { ...KNEEL, x: -.9, z: -2.1, ry: Math.PI - .45, ...NAMASTE, wing: .2, nod: .2, face: { eyes: 'closed', mouth: 'smile', brows: 'neutral', blush: .3 } }, t);
      pose(SB, { ...KNEEL, x: 1.65, z: -2.5, ry: Math.PI + .7, ...NAMASTE, nod: .2, face: { eyes: 'closed', mouth: 'smile', brows: 'neutral', blush: .5 } }, t);
      if (t > B.release) { const a = mouthPos(HN), b = onFinger(back ? KR : RM); const p = a.clone().lerp(b, eo(rel)).add(V3(0, Math.sin(rel * Math.PI) * .5, 0)); chakra(t, p, lerp(.5, 1, rel), 1); }
      const g = win(t, B.back - .5, B.back) * (1 - win(t, B.back + .2, B.back + 1.2)), c = chest(back ? KR : RM); aura.position.copy(c); aura.material.opacity = .18 * g + .04; aura.scale.setScalar(2.0);
      sparkles(t, c.x, c.y, c.z + .1, 1.2, .3 + .6 * g); divine.position.set(c.x, c.y + .4, c.z + 1.4); divine.intensity = .8 + 2 * g; petals(t, .5, 0, -2.4);
      cam(lerp(-.25, .05, u), 2.1, lerp(1.7, 1.4, u), .3, 1.0, -2.6, 50); },
    wisdom(t, u) { show('hall'); light('divine'); sun.position.set(-2, 6, 5); diyas(t);
      pose(KR, { x: 0, z: -3.0, ry: 0, ...BLESS, aL: [.3, .2, .4], face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .4 } }, t);
      const c = chest(KR); aura.position.set(c.x, c.y + .3, c.z - .6); aura.material.opacity = .15; aura.scale.setScalar(3); sparkles(t, c.x, c.y + .3, c.z, 1, .3); petals(t, .6, 0, -3.6);
      divine.position.set(c.x, c.y + .5, c.z + 1.3); divine.intensity = .8;
      const hp = head(KR); cam(lerp(.2, 0, u), hp.y - .2, lerp(-.5, -.85, u), 0, hp.y - .35, -3.0, 42); },
    end(t, u) { show('hall'); light('divine'); sun.position.set(-2, 6, 5); diyas(t);
      pose(KR, { x: -.45, z: -2.8, ry: .25, ...BLESS, aL: [.3, .2, .4], face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .4 }, flute: 'waist' }, t);
      pose(HN, { x: .5, z: -2.6, ry: -.35, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } }, t); GADA.visible = false;
      chakra(t, V3(-.45, 2.55, -2.9), .9, .6); petals(t, 1, 0, -2.5); sparkles(t, 0, 2.2, -3.2, 2.2, .3);
      cam(0, lerp(2.0, 2.1, u), lerp(1.2, 1.5, u), 0, 1.75, -2.8, 50); },
  };

  function render(t) {
    const sh = TL.shots.find(s => t >= s.start && t < s.end) || TL.shots[TL.shots.length - 1];
    hideAll(); divine.color.set(0xffd27a); fill.color.set(0xffc27a); aura.material.color.set(0xffd890); aura.scale.setScalar(6);
    shots[sh.id](t, clamp((t - sh.start) / (sh.end - sh.start)));
    composer.render();
    // overlay: a dip on every cut, a golden flash at each transformation, a vignette
    ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, W, H);
    const cut = TL.shots.reduce((a, s) => s.start > 0 ? Math.max(a, 1 - Math.abs(t - s.start) / .22) : a, 0);
    if (cut > 0) { ox.fillStyle = `rgba(10,4,2,${cut * .85})`; ox.fillRect(0, 0, W, H); }
    for (const f of [B.morph, B.back, B.g2]) if (t > f && t < f + .8) { ox.fillStyle = `rgba(255,232,180,${.5 * (1 - (t - f) / .8)})`; ox.fillRect(0, 0, W, H); }
    const vg = ox.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .45, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,2,0,.45)'); ox.fillStyle = vg; ox.fillRect(0, 0, W, H);
  }
  return { render };
}
