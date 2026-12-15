// "जब कृष्ण ने द्रौपदी की लाज बचाई": a soft-3D world in three.js, drawn from absolute time t alone.
// Rounded clay-like characters, soft light and shadows, haze, bloom; the character rig is shared with the Krishna, Shiva and Ganesha shorts.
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
  const KR = makeChar({ skin: 0x3f74d6, cloth: 0xf5b52e, crown: true, longHair: true, tilak: true, belt: true, garland: true, bangles: true, anklets: true, flute: true, seed: 3 });
  const DR = makeChar({ skin: 0xe0a882, cloth: 0xc81e3a, saree: true, blouse: true, pallu: true, longHair: true, bindi: true, bangles: true, anklets: true, smallCrown: true, seed: 11 });
  const DU = makeChar({ skin: 0xd09a70, cloth: 0x4a1a6a, smallCrown: true, belt: true, mustache: true, garland: true, shawl: true, seed: 21 });
  const DS = makeChar({ skin: 0xc48a60, cloth: 0x7a1a1a, belt: true, mustache: true, shawl: true, seed: 23, scale: 1.05 });
  const SK = makeChar({ skin: 0xc8a080, cloth: 0x2a5a3a, thin: true, beard: true, beardCol: 0x6a6a6a, hairCol: 0x5a5a5a, shawl: true, seed: 25 });
  const PAN = [[0xdcae86, 0xf2ead6, 1], [0xc89068, 0xf5c54e, 1.12], [0xd8a880, 0x7fb0e8, 1], [0xe0b48c, 0xe8d8b8, .95], [0xdcae86, 0xf2c8a0, .95]].map(([skin, cloth, sc], i) => makeChar({ skin, cloth, smallCrown: i === 0, belt: true, seed: 30 + i, scale: sc }));
  const YU = PAN[0];
  const BH = makeChar({ skin: 0xdcae86, cloth: 0xf4f4f4, beard: true, hairCol: 0xf0f0f0, bun: true, shawl: true, seed: 40 });
  const DO = makeChar({ skin: 0xc89068, cloth: 0xe87a2a, beard: true, beardCol: 0xc8c8c8, hairCol: 0x9a9a9a, bun: true, rudraksha: true, seed: 42 });
  const CAST = [KR, DR, DU, DS, SK, ...PAN, BH, DO];

  // ───────── the saree that never ends: a flowing ribbon, spirals of cloth, a growing pile
  const SCOL = ['#c81e3a', '#f2b72e', '#e0457a', '#ff8a2a', '#8a2ab8', '#2a9a6a'];
  const SAREE = canvasTex(64, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = SCOL[i % SCOL.length]; g.fillRect(0, i * 64, w, 64); g.fillStyle = '#f6d36a'; g.fillRect(0, i * 64, w, 5); g.fillRect(0, i * 64 + 59, w, 5);
      g.fillRect(0, i * 64, 5, 64); g.fillRect(w - 5, i * 64, 5, 64); for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(w / 2, i * 64 + 18 + k * 14, 3.5, 0, 6.3); g.fill(); } } });
  SAREE.wrapS = SAREE.wrapT = THREE.RepeatWrapping;
  function makeRibbon(n = 90, w = .22) { const g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * 6), uv = new Float32Array((n + 1) * 4), idx = [];
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: SAREE, side: THREE.DoubleSide, roughness: .55, emissive: 0xffffff, emissiveMap: SAREE, emissiveIntensity: 0 }));
    m.castShadow = true; m.frustumCulled = false; m.userData = { n, w }; scene.add(m); return m; }
  function setRibbon(m, path, len, flow, twist = 0) { const { n, w } = m.userData, P = m.geometry.attributes.position.array, U = m.geometry.attributes.uv.array;
    for (let i = 0; i <= n; i++) { const s = i / n, p = path(s), tg = path(Math.min(1, s + .01)).sub(path(Math.max(0, s - .01))).normalize();
      const side = new THREE.Vector3().crossVectors(tg, V3(0, 1, 0)); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
      const up = new THREE.Vector3().crossVectors(side, tg), a = twist * s + Math.sin(s * 9 + flow * 3) * .4, sd = side.multiplyScalar(Math.cos(a)).add(up.multiplyScalar(Math.sin(a)));
      P.set([p.x - sd.x * w / 2, p.y - sd.y * w / 2, p.z - sd.z * w / 2, p.x + sd.x * w / 2, p.y + sd.y * w / 2, p.z + sd.z * w / 2], i * 6); U.set([0, s * len + flow, 1, s * len + flow], i * 4); }
    m.geometry.attributes.position.needsUpdate = m.geometry.attributes.uv.needsUpdate = true; m.geometry.computeVertexNormals(); }
  const RIB = makeRibbon(120, .24), SPIR = [0, 1].map(() => makeRibbon(90, .15));
  const PILE = [...Array(40)].map((_, i) => { const m = sph(.2, mat(new THREE.Color(SCOL[i % SCOL.length]).getHex(), { roughness: .6 }), 16); m.scale.set(1.2, .28, .9); scene.add(m); return m; });
  const BEAM = new THREE.Mesh(new THREE.CylinderGeometry(.35, 1.1, 6, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  scene.add(BEAM);
  const SPOT = new THREE.SpotLight(0xfff0d8, 0, 14, .38, .6, 1.2); SPOT.castShadow = true; SPOT.shadow.mapSize.set(1024, 1024); scene.add(SPOT, SPOT.target);
  // the dice board
  const board = new THREE.Group(); { const b = rbox(1.0, .06, .6, .03, mat(0x6a3a1e, { roughness: .6 })); b.position.y = .03; board.add(b);
    const cloth = rbox(.9, .01, .5, .005, mat(0x1a4a2a)); cloth.position.y = .065; board.add(cloth);
    for (let i = 0; i < 4; i++) { const ln = rbox(.84, .004, .02, .002, GOLD); ln.position.set(0, .072, -.18 + i * .12); board.add(ln); } }
  scene.add(board);
  const DICE = [0, 1].map(() => { const d = rbox(.07, .07, .07, .015, mat(0xfff4e0, { roughness: .3 })); for (const [x, y, z] of [[0, .036, 0], [.036, 0, 0], [0, 0, .036]]) { const p = sph(.009, mat(0x1a1010), 8); p.position.set(x, y, z); d.add(p); } scene.add(d); return d; });
  const COINS = [...Array(14)].map(() => { const c = cyl(.04, .04, .012, GOLD, 16); scene.add(c); return c; });
  const STOOL = [0, 1].map(() => { const s = rbox(.6, .36, .5, .08, mat(0x6a2a3a, { roughness: .7 })); scene.add(s); return s; });

  // ───────── sets
  const sets = {};
  const add = (k, ...o) => { (sets[k] = sets[k] || new THREE.Group()).add(...o); if (!sets[k].parent) scene.add(sets[k]); };
  // the Hastinapur court (the Dwarka hall, re-dressed darker)
  { const marble = mat(0xe8d8c0, { roughness: .28 }), wallM = mat(0x8a5a6a, { roughness: .8 }), red = mat(0x8a1a2a, { roughness: .7 });
    const fl = rbox(14, .3, 20, .1, marble); fl.position.set(0, -.15, -2); add('hall', fl);
    const carpet = rbox(1.8, .03, 14, .02, red); carpet.position.set(0, .015, 0); const border = rbox(2.1, .02, 14, .02, GOLD); border.position.set(0, .006, 0); add('hall', carpet, border);
    const wall = rbox(14, 8, .4, .1, wallM); wall.position.set(0, 4, -7); add('hall', wall);
    for (const x of [-4.2, -2.8, 2.8, 4.2]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.6), new THREE.MeshBasicMaterial({ map: SKY.dusk, toneMapped: false })); win.position.set(x, 3.2, -6.78); const ar = new THREE.Mesh(new THREE.CircleGeometry(.5, 24, 0, Math.PI), win.material); ar.position.set(x, 4.5, -6.78);
      const fr = new THREE.Mesh(new THREE.TorusGeometry(.55, .06, 8, 24, Math.PI), GOLD); fr.position.set(x, 4.5, -6.75); add('hall', win, ar, fr); }
    for (const x of [-2.4, 2.4]) for (const z of [-5.5, -3, -.5]) { const col = cyl(.22, .24, 4.6, GOLD, 32); col.position.set(x, 2.3, z); const capt = rbox(.7, .2, .7, .08, GOLD); capt.position.set(x, 4.7, z); const base = rbox(.7, .2, .7, .08, GOLD); base.position.set(x, .1, z); add('hall', col, capt, base); }
    for (const z of [-5.5, -3, -.5]) { const arch = new THREE.Mesh(new THREE.TorusGeometry(2.4, .12, 12, 40, Math.PI), GOLD); arch.position.set(0, 4.8, z); add('hall', arch); }
    const th = new THREE.Group(); const base = rbox(1.5, .45, 1.1, .12, GOLD); base.position.y = .22; const seat = rbox(1.2, .14, .9, .07, red); seat.position.y = .5;
    const backR = rbox(1.3, 1.6, .2, .2, GOLD); backR.position.set(0, 1.25, -.45); const step = rbox(1.9, .14, .5, .06, GOLD); step.position.set(0, .07, .7); th.add(base, seat, backR, step); th.position.set(0, 0, -4.2); add('hall', th);
    for (const [x, z] of [[-1.3, -3.4], [1.3, -3.4], [-1.3, 1.6], [1.3, 1.6]]) { const st = cyl(.05, .09, 1.1, GOLD, 16); st.position.set(x, .55, z); const bowl = sph(.13, GOLD, 16); bowl.scale.y = .45; bowl.position.set(x, 1.12, z);
      const flame = sph(.045, glowM(0xffc04a), 12); flame.scale.y = 1.8; flame.position.set(x, 1.22, z); const fg = sprite(0xff8a30, .8, .8); fg.position.set(x, 1.24, z); add('hall', st, bowl, flame, fg); } }
  // heaven: a field of clouds at sunset, a great sun
  { const cm = mat(0xfff4f0, { roughness: .9 }); const R = rng(23);
    for (let i = 0; i < 70; i++) { const c = sph(.6 + R() * 1.1, cm, 20); c.scale.y = .45; c.position.set((R() - .5) * 18, -.35 + R() * .2, -R() * 16 + 3); add('heaven', c); }
    const sunM = sph(5, glowM(0xffd27a), 40); sunM.position.set(0, 3, -60); const sg = sprite(0xffb050, 50, .7); sg.position.copy(sunM.position); add('heaven', sunM, sg); }
  const aura = sprite(0xffd890, 6, 0); scene.add(aura);
  const SPK = new THREE.Group(); scene.add(SPK); const sparks = [...Array(60)].map(() => { const s = sprite(0xffffff, .12, .9); SPK.add(s); return s; });
  function sparkles(t, cx, cy, cz, spread, k, color = 0xffe0a0) { SPK.visible = k > 0; if (!SPK.visible) return; const R = rng(9);
    sparks.forEach((s, i) => { const a = R() * 6.283, r = R() * spread, ph = (t * (.3 + R() * .4) + R()) % 1; s.position.set(cx + Math.cos(a) * r, cy + ph * spread * 1.2 - spread * .3, cz + Math.sin(a) * r * .6);
      s.material.color.setHex(i % 3 ? color : 0xffffff); s.material.opacity = k * Math.sin(ph * Math.PI) * .9; const sz = (.05 + R() * .12) * (1 + .3 * Math.sin(t * 9 + i)); s.scale.set(sz, sz, 1); }); }
  const PET = [...Array(36)].map((_, i) => { const p = sph(.03, mat([0xff7aa0, 0xffb0c8, 0xffd060][i % 3], { roughness: .5 }), 8); p.scale.set(1, .3, .7); scene.add(p); return p; });
  function petals(t, k, cy = 3) { const R = rng(51); PET.forEach((p, i) => { p.visible = k > 0; if (!p.visible) return; const ph = (t * (.12 + R() * .1) + R()) % 1;
      p.position.set((R() - .5) * 4 + Math.sin(t + i) * .3, cy - ph * cy, (R() - .5) * 3 - .5); p.rotation.set(t * 2 + i, t + i, 0); }); }

  // ───────── cameras, lighting, helpers
  function cam(px, py, pz, tx, ty, tz, fov = 40) { camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); camera.fov = fov; camera.updateProjectionMatrix(); }
  function show(...names) { for (const k of ['hall', 'heaven']) if (sets[k]) sets[k].visible = names.includes(k); }
  const SKY3 = { court: grad([[0, '#1a0a14'], [1, '#4a1a24']]), divine: grad([[0, '#2a1240'], [.6, '#8a3a5a'], [1, '#ffb060']]), heaven: grad([[0, '#6a7ad8'], [.45, '#f0a0b0'], [.8, '#ffd090'], [1, '#fff0c8']]) };
  function light(mode) {
    const M = { court: [0xffc8a0, 1.2, 0xe0b0b8, 0x3a1a14, .85, SKY3.court, 0x2a0a10, .04], divine: [0xffe0b0, 1.1, 0xffd8a0, 0x4a2a2a, .7, SKY3.divine, 0x3a1a2a, .02],
      heaven: [0xffe0c0, 1.6, 0xfff0e0, 0xb08090, .85, SKY3.heaven, 0xf0c0c8, .008] }[mode];
    sun.color.set(M[0]); sun.intensity = M[1]; hemi.color.set(M[2]); hemi.groundColor.set(M[3]); hemi.intensity = M[4]; scene.background = M[5]; scene.fog = new THREE.FogExp2(M[6], M[7]);
  }
  const hideAll = () => { CAST.forEach(C => pose(C, { show: false }, 0)); [RIB, ...SPIR, BEAM, board, ...DICE, ...COINS, ...STOOL, ...PILE].forEach(o => o.visible = false); BEAM.material.opacity = 0;
    aura.material.opacity = 0; sparkles(0, 0, 0, 0, 1, 0); petals(0, 0); divine.intensity = 0; fill.intensity = 0; SPOT.intensity = 0; RIB.material.emissiveIntensity = 0; };
  const LOTUS = { hip: -.42, lL: [1.45, 2.45, .65], lR: [1.45, 2.45, .65] };
  const SIT = { hip: -.18, lL: [1.5, 1.5], lR: [1.5, 1.5] };
  const NAMASTE = { aL: [1.05, -.42, 1.85], aR: [1.05, -.42, 1.85] };
  const UPHANDS = { aL: [2.75, .3, .25], aR: [2.75, .3, .25] };
  const HIGHNAMASTE = { aL: [2.6, -.2, 1.0], aR: [2.6, -.2, 1.0] };
  const KNEEL = { hip: -.3, lL: [.05, 1.55], lR: [.05, 1.55] };
  // the court's seating: Duryodhana on the throne, the elders on the left, the Pandavas on the right
  function court(t, o = {}) {
    if (o.du !== false) pose(DU, { ...SIT, x: 0, z: -4.0, y: .5, ry: 0, aL: [.4, .3, .6], aR: [.4, .3, .6], face: { eyes: 'open', mouth: 'grin', brows: 'firm', blush: .2 }, ...(o.du || {}) }, t);
    STOOL.forEach((s, i) => { s.visible = true; s.position.set(-1.75, .18, [-2.4, -1.0][i]); });
    pose(BH, { ...SIT, x: -1.75, z: -2.4, y: .2, ry: Math.PI / 2 - .2, aL: [.5, .3, .9], aR: [.5, .3, .9], nod: .25, face: { eyes: 'down', mouth: 'sad', brows: 'sad', blush: .1 }, ...(o.bh || {}) }, t);
    pose(DO, { ...SIT, x: -1.75, z: -1.0, y: .2, ry: Math.PI / 2 - .1, aL: [.5, .3, .9], aR: [.5, .3, .9], nod: .25, face: { eyes: 'down', mouth: 'sad', brows: 'sad', blush: .1 }, ...(o.do || {}) }, t);
    PAN.forEach((C, i) => pose(C, { ...LOTUS, x: 1.6 + (i % 2) * .55, z: -2.6 + i * .55, ry: -Math.PI / 2 + .2, aL: [.6, .4, .9], aR: [.6, .4, .9], nod: .3, face: { eyes: 'down', mouth: 'sad', brows: 'sad', blush: .1 }, ...(o.pan || {}) }, t));
  }
  const waist = (C, x = .16) => { C.root.updateMatrixWorld(true); return C.pelvis.localToWorld(V3(x, .02, .12)); };
  const hands = C => handPos(C, 0).add(handPos(C, 1)).multiplyScalar(.5);

  // ───────── shots
  const SH = {}; TL.shots.forEach(s => SH[s.id] = s);
  const shots = {
    hook(t, u) { show('hall'); light('court'); sun.position.set(-3, 6, 4); court(t);
      pose(DR, { x: 0, z: .4, ry: 0, aL: [.9, -.3, 1.5], aR: [.9, -.3, 1.5], nod: .2, face: { eyes: 'down', mouth: 'sad', brows: 'sad', blush: .3, tear: true } }, t);
      SPOT.position.set(0, 5, 1.6); SPOT.target.position.set(0, .8, .4); SPOT.intensity = 40;
      cam(lerp(.6, .2, u), lerp(2.6, 1.7, eo(u)), lerp(5.4, 3.6, eo(u)), 0, lerp(1.0, 1.15, u), -.4, 46); },
    glow(t, u) { show('hall'); light('court'); sun.position.set(-3, 6, 4); court(t, { bh: { nod: .1, face: { eyes: 'wide', mouth: 'o', brows: 'up' } } });
      pose(DR, { x: 0, z: .4, ry: 0, aL: [.9, -.3, 1.5], aR: [.9, -.3, 1.5], nod: lerp(.2, -.2, u), face: { eyes: 'open', mouth: 'o', brows: 'up', blush: .4 } }, t);
      const k = win(t, SH.glow.start + .6, SH.glow.start + 2.6);
      pose(KR, { x: 0, z: -1.2, y: lerp(4, 2.3, eo(k)), ry: 0, aR: [1.7, .2, 1.6], aL: [.4, .3, .5], face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      KR.root.scale.setScalar(lerp(.3, 1, k));
      aura.position.set(0, 3.1, -1.4); aura.material.opacity = .8 * k; aura.scale.setScalar(5); divine.position.set(0, 3.4, 0); divine.intensity = 2.5 * k; aura.material.opacity = .5 * k;
      BEAM.visible = true; BEAM.position.set(0, 3, .2); BEAM.material.opacity = .05 * k; SPOT.position.set(0, 5, 1.6); SPOT.target.position.set(0, .8, .4); SPOT.intensity = 30;
      sparkles(t, 0, 2.6, -1.2, 1.6, k);
      cam(0, lerp(1.2, .9, u), lerp(4.6, 4.2, u), 0, 2.0, -.8, 48); },
    dice(t, u) { show('hall'); light('court'); sun.position.set(-3, 6, 4); fill.position.set(0, 1.6, -.4); fill.intensity = 4;
      board.visible = true; board.position.set(0, 0, -1.3);
      pose(SK, { ...LOTUS, x: -.62, z: -1.3, ry: Math.PI / 2, aR: [1.1, .1, .6 + .3 * Math.sin(t * 6)], aL: [.6, .4, .9], face: { eyes: 'happy', mouth: 'grin', brows: 'firm', blush: .2 } }, t);
      pose(YU, { ...LOTUS, x: .62, z: -1.3, ry: -Math.PI / 2, aL: [.7, .4, 1.0], aR: [.7, .4, 1.0], nod: .1, face: { eyes: 'wide', mouth: 'o', brows: 'up', blush: .2 } }, t);
      pose(DU, { x: -.9, z: -2.2, ry: .5, aL: [.3, .4, .9], aR: [.6, .2, 1.8], face: { eyes: 'happy', mouth: 'grin', brows: 'firm', blush: .2 } }, t);
      const r = clamp((t - (B.roll - .7)) / .7);
      DICE.forEach((d, i) => { d.visible = true; const x0 = -.25 + i * .08, x1 = -.05 + i * .14; d.position.set(lerp(x0, x1, r), .1 + Math.sin(r * Math.PI) * .25, -1.3 + (i - .5) * .1); d.rotation.set(r * 9 + i, r * 7, r * 5 + i * 2); });
      COINS.forEach((c, i) => { c.visible = true; c.position.set(.25 + (i % 4) * .05, .08 + Math.floor(i / 4) * .013, -1.42 + (i % 2) * .05); });
      cam(lerp(.25, -.05, u), lerp(1.75, 1.6, u), lerp(1.75, 1.45, u), 0, .55, -1.45, 46); },
    lose(t, u) { show('hall'); light('court'); sun.position.set(-3, 6, 4); fill.position.set(.8, 1.4, -.6); fill.intensity = 3;
      board.visible = true; board.position.set(0, 0, -1.3);
      pose(YU, { ...LOTUS, x: .62, z: -1.3, ry: -Math.PI / 2 + .4, aL: [.5, .3, .8], aR: [.5, .3, .8], nod: lerp(.1, .45, eo(u)), face: { eyes: 'down', mouth: 'sad', brows: 'sad', blush: .1, tear: true } }, t);
      PAN.slice(1).forEach((C, i) => pose(C, { ...LOTUS, x: 1.2 + i * .3, z: -2.0 - (i % 2) * .4, ry: -Math.PI / 2 + .6, aL: [.6, .4, .9], aR: [.6, .4, .9], nod: .35, face: { eyes: 'down', mouth: 'sad', brows: 'sad', blush: .1 } }, t));
      const k = eo(u); COINS.forEach((c, i) => { c.visible = true; c.position.set(lerp(.25, -.3, k) + (i % 4) * .05, .08 + Math.floor(i / 4) * .013, -1.42 + (i % 2) * .05); });
      DICE.forEach((d, i) => { d.visible = true; d.position.set(-.05 + i * .14, .1, -1.3 + (i - .5) * .1); d.rotation.set(9 + i, 7, 5 + i * 2); });
      cam(lerp(-.4, -.1, u), 1.15, lerp(.9, .6, u), .9, .8, -1.6, 42); },
    order(t, u) { show('hall'); light('court'); sun.position.set(-3, 6, 4); court(t, { du: { aR: [lerp(.4, 1.5, win(t, B.point - .3, B.point)), .1, .1], face: { eyes: 'open', mouth: 'grin', brows: 'firm', blush: .2 } } });
      const w = win(t, B.point + .2, SH.order.end); pose(DS, { x: lerp(-.9, -.3, w), z: lerp(-2.8, -.1, w), ry: lerp(1.0, .3, w), walk: w > 0 && w < 1 ? 1.2 : 0, wph: t * 10, face: { eyes: 'open', mouth: 'grin', brows: 'firm', blush: .2 } }, t);
      pose(DR, { x: 0, z: .6, ry: Math.PI - .3, aL: [.9, -.3, 1.5], aR: [.9, -.3, 1.5], face: { eyes: 'wide', mouth: 'o', brows: 'up', blush: .3 } }, t);
      cam(lerp(.6, .9, u), lerp(1.3, 1.5, u), lerp(1.6, 1.9, u), -.1, 1.1, -2.8, 42); },
    elders(t, u) { show('hall'); light('court'); sun.position.set(-3, 6, 4); court(t, { du: false });
      const ph = t > SH.elders.start + 3.4;
      pose(DR, { x: -.35, z: -.4, ry: -Math.PI / 2 + .3, ...NAMASTE, lean: .15, face: { eyes: 'open', mouth: 'sad', brows: 'sad', blush: .4, tear: true } }, t);
      pose(DS, { x: .6, z: .5, ry: -.8, face: { eyes: 'open', mouth: 'grin', brows: 'firm' } }, t);
      SPOT.position.set(-.3, 5, 1); SPOT.target.position.set(-.3, .8, -.4); SPOT.intensity = 25;
      if (!ph) cam(lerp(.5, .3, u), 1.35, 2.4, -.8, 1.0, -1.2, 44); else cam(-.45, 1.45, 1.0, -1.75, .9, -1.7, 46); },
    call(t, u) { show('hall'); light('court'); sun.position.set(-3, 6, 4); court(t, { du: false });
      const up = win(t, B.arms - .5, B.arms + .2), cry = win(t, B.cry, B.cry + .4);
      pose(DR, { x: 0, z: .4, ry: 0, aL: [lerp(.9, 2.75, up), lerp(-.3, .35, up), lerp(1.5, .25, up)], aR: [lerp(.9, 2.75, up), lerp(-.3, .35, up), lerp(1.5, .25, up)], nod: lerp(.1, -.35, up),
        face: { eyes: cry > .3 ? 'closed' : 'open', mouth: cry > .1 ? 'o' : 'sad', brows: 'sad', blush: .4, tear: true } }, t);
      SPOT.position.set(0, 5, 1.6); SPOT.target.position.set(0, .8, .4); SPOT.intensity = 25 + 10 * cry;
      BEAM.visible = true; BEAM.position.set(0, 3, .4); BEAM.material.opacity = .03 + .05 * cry; aura.position.set(0, 1.6, -.3); aura.material.opacity = .2 * cry; sparkles(t, 0, 2.2, .4, .8, cry * .8);
      cam(lerp(.15, 0, u), lerp(.95, .8, u), lerp(3.4, 2.8, eo(u)), 0, 1.35, .4, 44); },
    pull(t, u) { show('hall'); light('court'); sun.position.set(-3, 6, 4); court(t, { du: { face: { eyes: 'open', mouth: 'grin', brows: 'firm' } } });
      const tug = win(t, B.tug - .4, B.tug);
      pose(DR, { x: 0, z: .4, ry: 0, ...HIGHNAMASTE, nod: -.2, face: { eyes: 'closed', mouth: 'flat', brows: 'neutral', blush: .4 } }, t);
      pose(DS, { x: 1.0 + .15 * tug, z: .6, ry: -Math.PI / 2, lean: lerp(0, -.35, tug), aL: [1.35, .05, .2], aR: [1.35, -.05, .2], lL: [.4, .2], lR: [-.3, .1], face: { eyes: 'open', mouth: 'grin', brows: 'firm', blush: .2 } }, t);
      const a = waist(DR), b = hands(DS); RIB.visible = true;
      setRibbon(RIB, s => a.clone().lerp(b, s).add(V3(0, -Math.sin(s * Math.PI) * .12, 0)), 4, -tug * 1.5);
      SPOT.position.set(.6, 5, 1.8); SPOT.target.position.set(.6, .8, .4); SPOT.intensity = 22;
      cam(lerp(.65, .55, u), 1.3, lerp(4.3, 3.9, u), .55, 1.0, .4, 44); },
    miracle(t, u) { show('hall'); light('divine'); sun.position.set(-3, 6, 4); court(t, { du: { aL: [.9, .2, 1.6], aR: [.9, .2, 1.6], face: { eyes: 'wide', mouth: 'o', brows: 'up' } }, bh: { nod: -.1, face: { eyes: 'wide', mouth: 'awe', brows: 'up' } }, do: { nod: -.1, face: { eyes: 'wide', mouth: 'awe', brows: 'up' } } });
      const sp = t - SH.miracle.start, k = win(t, B.krishna, B.krishna + 1.2);
      pose(DR, { x: 0, z: .4, ry: sp * 2.4, ...HIGHNAMASTE, nod: -.2, face: { eyes: 'closed', mouth: 'smile', brows: 'neutral', blush: .4 } }, t);
      pose(DS, { x: 1.15, z: .6, ry: -Math.PI / 2, lean: -.35 + .1 * Math.sin(t * 8), aL: [1.35 + .25 * Math.sin(t * 8), .05, .2], aR: [1.35 + .25 * Math.sin(t * 8 + .5), -.05, .2], lL: [.4, .2], lR: [-.3, .1], face: { eyes: 'wide', mouth: 'o', brows: 'up', blush: .3 } }, t);
      const a = waist(DR), b = hands(DS); RIB.visible = true; RIB.material.emissiveIntensity = .08 * k;
      setRibbon(RIB, s => a.clone().lerp(b, s).add(V3(0, -Math.sin(s * Math.PI) * .1 + Math.sin(s * 12 - t * 10) * .03, 0)), 5, -sp * 3);
      SPIR.forEach((m, j) => { m.visible = true; m.material.emissiveIntensity = .06; setRibbon(m, s => { const ang = s * 7 + t * 3 + j * 3.14, r = .7 + s * .3; return V3(Math.cos(ang) * r, .3 + s * 2.4 + Math.sin(t * 2 + j) * .05, .4 + Math.sin(ang) * r); }, 6, -sp * 2 - j, 1.5); });
      const n = Math.floor(clamp(sp / 4) * 26); PILE.forEach((p, i) => { p.visible = i < n; p.position.set(1.5 + Math.sin(i * 2.3) * .3, .05 + Math.floor(i / 6) * .06, .9 + Math.cos(i * 1.7) * .25); p.rotation.y = i; });
      pose(KR, { x: 0, z: -1.6, y: 2.2, ry: 0, aR: [1.7, .2, 1.6], aL: [.4, .3, .5], show: t > B.krishna - .2, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } }, t); KR.root.scale.setScalar(lerp(.5, 1, back(k)));
      aura.position.set(0, 3.1, -1.9); aura.material.opacity = .45 * k; aura.scale.setScalar(4); divine.position.set(0, 2.6, 1.2); divine.intensity = 1.5 * k;
      BEAM.visible = true; BEAM.position.set(0, 3, .4); BEAM.material.opacity = .04; SPOT.position.set(0, 5, 1.8); SPOT.target.position.set(0, .8, .4); SPOT.intensity = 18; sparkles(t, 0, 1.6, .4, 1.4, .5);
      cam(lerp(-.1, .3, u), lerp(1.2, 1.3, u), lerp(4.6, 5.0, u), .5, 1.55, -.2, 50); },
    tired(t, u) { show('hall'); light('divine'); sun.position.set(-3, 6, 4); court(t, { du: { nod: .3, face: { eyes: 'down', mouth: 'sad', brows: 'sad' } }, bh: { nod: 0, face: { eyes: 'happy', mouth: 'smile', brows: 'joy' } }, do: { nod: 0, face: { eyes: 'happy', mouth: 'smile', brows: 'joy' } } });
      const f = win(t, B.fall - .4, B.fall + .4);
      pose(DR, { x: 0, z: .4, ry: lerp(.4, 0, eo(u)), ...HIGHNAMASTE, nod: -.15, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      pose(DS, f < .5 ? { x: 1.15, z: .6, ry: -Math.PI / 2, lean: -.3, aL: [1.2, .1, .3], aR: [1.2, -.1, .3], nod: .2, face: { eyes: 'down', mouth: 'o', brows: 'sad', tear: true } }
        : { ...LOTUS, x: 1.2, z: .75, y: .12, ry: -Math.PI / 2 - .3, lean: -.25, aL: [.2, .5, .3], aR: [.2, .5, .3], nod: .35, face: { eyes: 'closed', mouth: 'o', brows: 'sad', blush: .5, tear: true } }, t);
      PILE.forEach((p, i) => { p.visible = true; p.position.set(1.5 + Math.sin(i * 2.3) * .35, .05 + Math.floor(i / 6) * .065, .9 + Math.cos(i * 1.7) * .3); p.rotation.y = i; });
      const a = waist(DR), b = V3(1.1, .15, .75); RIB.visible = true; setRibbon(RIB, s => a.clone().lerp(b, s).add(V3(0, -Math.sin(s * Math.PI) * .2, 0)), 4, 0);
      aura.position.set(0, 1.2, -.2); aura.material.opacity = .25; aura.scale.setScalar(3); divine.position.set(0, 2.2, 1.4); divine.intensity = 1.2; sparkles(t, 0, 1.4, .4, .9, .4);
      cam(lerp(.7, .55, u), 1.3, lerp(4.0, 3.6, u), .55, .85, .5, 44); },
    lesson(t, u) { show('heaven'); light('heaven'); sun.position.set(2, 6, 6);
      pose(KR, { x: .35, z: 0, y: 0, ry: -.35, flute: 'play', aL: [1.45, -.5, 1.65], aR: [1.3, -.25, 1.75], turn: .15, face: { eyes: 'closed', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      pose(DR, { x: -.5, z: .1, ry: .6, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      aura.position.set(.35, 1.2, -.6); aura.material.opacity = .25; petals(t, 1); sparkles(t, 0, 1.4, -.4, 2, .4);
      cam(lerp(-.2, .1, u), lerp(1.2, 1.3, u), lerp(3.6, 3.0, u), 0, 1.0, 0, 42); },
    jai(t, u) { show('heaven'); light('heaven'); sun.position.set(2, 6, 6);
      const j = win(t, B.jai - .3, B.jai + .3);
      pose(KR, { x: 0, z: 0, ry: 0, flute: j > .5 ? undefined : 'play', aL: j > .5 ? [.4, .3, .5] : [1.45, -.5, 1.65], aR: j > .5 ? [1.7, .2, 1.6] : [1.3, -.25, 1.75], face: { eyes: j > .5 ? 'happy' : 'closed', mouth: 'smile', brows: 'joy', blush: .6 } }, t);
      aura.position.set(0, 1.25, -.7); aura.material.opacity = .2 + .15 * j; divine.position.set(0, 1.6, 1.2); divine.intensity = .6 * j; petals(t, 1, 2.6); sparkles(t, 0, 1.3, -.2, 1.2, .5 + .4 * j);
      cam(lerp(.25, 0, u), lerp(1.3, 1.25, u), lerp(3.4, 2.9, eo(u)), 0, 1.15, 0, 40); },
    end(t, u) { show('heaven'); light('heaven'); sun.position.set(2, 6, 6);
      pose(KR, { x: .35, z: 0, ry: -.35, flute: 'play', aL: [1.45, -.5, 1.65], aR: [1.3, -.25, 1.75], turn: .15, face: { eyes: 'closed', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      pose(DR, { x: -.5, z: .1, ry: .6, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      petals(t, 1); sparkles(t, 0, 2, -.4, 3, .5);
      cam(0, 2.0 + u * .2, 4.6 + u * .4, 0, 2.05 + u * .15, 0, 46); },
  };

  function render(t) {
    const sh = TL.shots.find(s => t >= s.start && t < s.end) || TL.shots[TL.shots.length - 1];
    hideAll(); divine.color.set(0xffd27a); aura.scale.setScalar(6); KR.root.scale.setScalar(1);
    shots[sh.id](t, clamp((t - sh.start) / (sh.end - sh.start)));
    composer.render();
    // overlay: a dip on every cut, a gold flash as Draupadi cries out and as Krishna appears, a vignette
    ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, W, H);
    const cut = TL.shots.reduce((a, s) => s.start > 0 ? Math.max(a, 1 - Math.abs(t - s.start) / .22) : a, 0);
    if (cut > 0) { ox.fillStyle = `rgba(10,4,6,${cut * .85})`; ox.fillRect(0, 0, W, H); }
    for (const [b, c, k] of [[B.cry, '255,230,170', .3], [B.krishna, '255,215,130', .4]]) if (t > b && t < b + .6) { ox.fillStyle = `rgba(${c},${k * (1 - (t - b) / .6)})`; ox.fillRect(0, 0, W, H); }
    const vg = ox.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .45, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,0,4,.45)'); ox.fillStyle = vg; ox.fillRect(0, 0, W, H);
  }
  return { render };
}
