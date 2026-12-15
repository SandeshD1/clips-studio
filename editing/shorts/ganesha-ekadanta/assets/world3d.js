// "Why Did Lord Ganesha Lose His Own Tusk?": a soft-3D world in three.js, drawn from absolute time t alone.
// Rounded clay-like characters, soft light and shadows, haze, bloom; the character rig is shared with the Krishna and Shiva shorts.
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
    if (o.beard) { const BW = mat(0xf4f0ea, { roughness: .8 }); const bd = sph(.13, BW, 24); bd.scale.set(1, 1.5, .55); bd.position.set(0, -.2, .1); F.add(bd);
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
  const GA = makeChar({ skin: 0xf4b48e, cloth: 0xf5b51c, elephant: true, mukut: true, belly: true, fourArms: true, sacredThread: true, bangles: true, anklets: true, hair: 'bald', headScale: 1.18, seed: 5, scale: 1.05 });
  const VY = makeChar({ skin: 0xc68a5e, cloth: 0xf2e6cc, saree: true, shawl: true, beard: true, hairCol: 0xeeeae4, bun: true, rudraksha: true, thin: true, seed: 9 });
  const CAST = [GA, VY];
  // Mooshak, the little mouse
  const MU = new THREE.Group(); scene.add(MU); { const fur = mat(0x9a8a90, { roughness: .6 }), pink = mat(0xf4a0b0);
    const b = sph(.11, fur, 24); b.scale.set(1, .85, 1.35); b.position.y = .1; MU.add(b); const h = sph(.075, fur, 20); h.position.set(0, .17, .14); MU.add(h);
    const sn = sph(.02, pink, 10); sn.position.set(0, .16, .215); MU.add(sn);
    [-1, 1].forEach(s => { const e = sph(.045, fur, 14); e.scale.set(1, 1, .3); e.position.set(s * .06, .25, .11); MU.add(e); const ei = sph(.032, pink, 12); ei.scale.set(1, 1, .2); ei.position.set(s * .06, .25, .118); MU.add(ei);
      const ey = sph(.013, EYE, 8); ey.position.set(s * .03, .19, .2); MU.add(ey); });
    const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, .08, -.13), V3(0, .05, -.28), V3(.08, .12, -.38), V3(.12, .2, -.36)]), 20, .01, 6), pink); MU.add(tail);
    MU.traverse(m => { if (m.isMesh) m.castShadow = true; }); }
  // ───────── props
  const LEAF = canvasTex(256, 48, (g, w, h) => { g.fillStyle = '#d9b46a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a3a1a'; g.lineWidth = 1.5;
    for (let r = 0; r < 3; r++) { g.beginPath(); for (let x = 14; x < w - 14; x += 3) g.lineTo(x, 12 + r * 12 + Math.sin(x * .9 + r) * 2.5); g.stroke(); }
    g.fillStyle = '#7a5a2a'; [40, w - 40].forEach(x => { g.beginPath(); g.arc(x, h / 2, 3, 0, 6.29); g.fill(); }); });
  const LEAFM = mat(0xffffff, { map: LEAF, roughness: .75 }), WOOD = mat(0x8a5a32, { roughness: .7 }), IVORY2 = mat(0xfff6e6, { roughness: .3 });
  const desk = new THREE.Group(); { const top = rbox(1.0, .07, .5, .03, WOOD); top.position.y = .36; desk.add(top);
    [[-.42, -.18], [.42, -.18], [-.42, .18], [.42, .18]].forEach(([x, z]) => { const l = rbox(.06, .34, .06, .02, WOOD); l.position.set(x, .17, z); desk.add(l); });
    for (let i = 0; i < 7; i++) { const lf = rbox(.5, .006, .07, .003, LEAFM); lf.position.set(.22, .4 + i * .008, -.05 + (i % 2) * .005); desk.add(lf); }
    const open = rbox(.52, .006, .08, .003, LEAFM); open.position.set(-.18, .4, .05); open.rotation.y = .15; desk.add(open); desk.userData.open = open; }
  scene.add(desk);
  // the peacock-feather quill (it snaps into two) and the broken tusk Ganesha writes with
  const quill = new THREE.Group(), qTop = new THREE.Group(), qNib = new THREE.Group(); quill.add(qTop, qNib); scene.add(quill);
  { const fe = new THREE.Mesh(new THREE.PlaneGeometry(.12, .3), new THREE.MeshStandardMaterial({ map: FEATHER, transparent: true, side: THREE.DoubleSide, roughness: .5, alphaTest: .05 })); fe.position.y = .2; qTop.add(fe);
    const s1 = cyl(.006, .006, .16, GOLD, 8); s1.position.y = .06; qTop.add(s1); const s2 = cyl(.006, .006, .07, GOLD, 8); s2.position.y = -.035; qNib.add(s2);
    const nib = new THREE.Mesh(new THREE.ConeGeometry(.008, .03, 8), GOLD); nib.rotation.x = Math.PI; nib.position.y = -.085; qNib.add(nib); }
  const tuskPiece = new THREE.Group(); { const c = new THREE.Mesh(new THREE.ConeGeometry(.03, .2, 16), IVORY2); c.castShadow = true; c.rotation.x = Math.PI; tuskPiece.add(c);
    const tip = sprite(0xffd27a, .12, 0); tip.position.y = -.1; tuskPiece.add(tip); tuskPiece.userData.tip = tip; } scene.add(tuskPiece);
  // the giant glowing book of the epic
  const book = new THREE.Group(); { const cov = mat(0xa8201e, { roughness: .5 }), pg = mat(0xfff2d0, { roughness: .8, emissive: 0xffd890, emissiveIntensity: .12 });
    [-1, 1].forEach(s => { const c = rbox(.9, .05, 1.2, .02, cov); c.position.set(s * .46, 0, 0); c.rotation.z = -s * .12; book.add(c); const p = rbox(.84, .08, 1.12, .02, pg); p.position.set(s * .44, .06, 0); p.rotation.z = -s * .12; book.add(p);
      const tr = rbox(.7, .02, .05, .01, GOLD); tr.position.set(s * .46, .03, .58); tr.rotation.z = -s * .12; book.add(tr); });
    book.userData.pages = [...Array(6)].map((_, i) => { const pp = new THREE.Mesh(new THREE.PlaneGeometry(.82, 1.1), new THREE.MeshStandardMaterial({ map: LEAF, color: 0xfff2d8, side: THREE.DoubleSide, roughness: .8, emissive: 0xffd890, emissiveIntensity: .08 }));
      pp.geometry.translate(.41, 0, 0); pp.rotation.x = -Math.PI / 2; const piv = new THREE.Group(); piv.position.y = .12; piv.add(pp); book.add(piv); return piv; }); }
  scene.add(book);
  // the tower of palm-leaf bundles, the flying leaves, the oil lamps
  const PILE = [...Array(46)].map((_, i) => { const b = new THREE.Group(); const lf = rbox(.55, .07, .1, .02, LEAFM); b.add(lf); const tie = new THREE.Mesh(new THREE.TorusGeometry(.055, .008, 6, 16), mat(0xb02a1e)); tie.rotation.y = Math.PI / 2; b.add(tie); scene.add(b); return b; });
  const FLY = [...Array(28)].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.28, .05), new THREE.MeshStandardMaterial({ map: LEAF, side: THREE.DoubleSide, roughness: .8 })); scene.add(m); return m; });
  const DIYA = [...Array(4)].map(() => { const g = new THREE.Group(); const bowl = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 8, 0, 6.283, Math.PI / 2, Math.PI / 2), mat(0xb8643a, { roughness: .7 })); bowl.position.y = .06; g.add(bowl);
    const fl = sprite(0xffb040, .16, .95); fl.position.y = .12; g.add(fl); const core = sph(.012, glowM(0xfff2b0), 8); core.scale.y = 2; core.position.y = .1; g.add(core); g.userData.fl = fl; scene.add(g); return g; });
  const LAMP = new THREE.PointLight(0xffa850, 0, 6, 1.6); scene.add(LAMP);
  const BURST = new THREE.PointLight(0xffe0a0, 0, 8, 1.4); scene.add(BURST);

  // ───────── sets
  const sets = {};
  const add = (k, ...o) => { (sets[k] = sets[k] || new THREE.Group()).add(...o); if (!sets[k].parent) scene.add(sets[k]); };
  const SKY2 = { divine: grad([[0, '#1a0a3a'], [.5, '#6a2a6a'], [1, '#f0a040']]), forest: grad([[0, '#7cbcf0'], [.7, '#d8ecf8'], [1, '#fff0d0']]),
    lamp: grad([[0, '#0c1236'], [.6, '#3a2a5a'], [1, '#c8603a']]), sunrise: grad([[0, '#4a6ab8'], [.5, '#ff9a7a'], [1, '#ffd8a0']]) };
  // the forest ashram: grass, a great banyan, trees, a hut, a river, hills; seats and mats
  { const grass = mat(0x7aa04a, { roughness: .9 }); const g = rbox(60, .4, 60, .2, grass); g.position.set(0, -.2, -8); add('ashram', g);
    const river = new THREE.Mesh(new THREE.PlaneGeometry(80, 3.5), mat(0x4a8ad8, { roughness: .2, metalness: .1 })); river.rotation.x = -Math.PI / 2; river.position.set(0, .01, -10); add('ashram', river);
    const bark = mat(0x6a4a2e, { roughness: .9 }), leafG = [mat(0x3e8a3a, { roughness: .8 }), mat(0x4e9a40, { roughness: .8 }), mat(0x5aa84a, { roughness: .8 })];
    const tree = (x, z, s) => { const tr = cyl(.14 * s, .2 * s, 1.6 * s, bark, 12); tr.position.set(x, .8 * s, z); add('ashram', tr); const R = rng(Math.round(x * 13 + z * 7 + 99));
      for (let i = 0; i < 4; i++) { const f = sph((.6 + R() * .3) * s, leafG[i % 3], 20); f.position.set(x + (R() - .5) * .8 * s, (1.7 + R() * .6) * s, z + (R() - .5) * .6 * s); add('ashram', f); } };
    [[-3.2, -3.5, 1.1], [3.4, -3.8, 1.2], [-5.5, -6, 1.4], [5.6, -6.5, 1.3], [-8, -9, 1.6], [8.5, -9.5, 1.5], [-2, -14, 1.6], [3, -15, 1.8]].forEach(a => tree(...a));
    // the banyan behind the seats
    const bt = cyl(.45, .65, 3.2, bark, 18); bt.position.set(0, 1.6, -3.4); add('ashram', bt);
    [[-1.4, 3.3, -3.4, 1.4], [1.4, 3.5, -3.2, 1.5], [0, 4.1, -3.6, 1.6], [-.6, 3.6, -2.6, 1.1], [.9, 3.2, -2.5, 1.0]].forEach(([x, y, z, r], i) => { const f = sph(r, leafG[i % 3], 24); f.position.set(x, y, z); add('ashram', f); });
    for (let i = 0; i < 6; i++) { const rt = cyl(.03, .03, 2.6, bark, 6); rt.position.set(-1.6 + i * .64, 1.5, -2.6 - (i % 2) * .5); add('ashram', rt); }
    const hut = rbox(1.6, 1.1, 1.3, .1, mat(0xc89a62, { roughness: .9 })); hut.position.set(-4.2, .55, -5); add('ashram', hut);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.35, .9, 4), mat(0xb8904a, { roughness: .95 })); roof.rotation.y = Math.PI / 4; roof.position.set(-4.2, 1.55, -5); roof.castShadow = true; add('ashram', roof);
    [[-14, -32, 9, 7], [0, -38, 12, 9], [15, -34, 10, 7]].forEach(([x, z, r, h]) => { const hl = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, 6.283, 0, Math.PI / 2), mat(0x6a9a7a, { roughness: .9 })); hl.scale.y = h / r; hl.position.set(x, 0, z); add('ashram', hl); });
    const cush = rbox(.75, .1, .6, .05, mat(0xc8282a, { roughness: .7 })); cush.position.set(.45, .05, -.6); add('ashram', cush);
    const deer = rbox(.8, .03, .6, .02, mat(0xc8a070, { roughness: .9 })); deer.position.set(-.82, .015, -.05); add('ashram', deer);
    for (const [x, z, s] of [[2.2, .4, .5], [-2.4, .8, .4], [1.6, -1.6, .35]]) { const rk = sph(s, mat(0x8a8a80, { roughness: .9 }), 16); rk.scale.y = .55; rk.position.set(x, s * .2, z); add('ashram', rk); } }
  // the cosmic lotus: a great pink lotus, a golden mandala ring, drifting light
  const lotus = new THREE.Group(); { const pet = [mat(0xff8ab0, { roughness: .45 }), mat(0xffb0c8, { roughness: .45 })];
    [[12, 1.0, .25, 0], [10, .75, .45, 1]].forEach(([n, r, tilt, l]) => { for (let k = 0; k < n; k++) { const p = sph(.32, pet[l], 20); p.scale.set(.55, .25, 1.2); const a = k / n * 6.283 + l * .3;
      p.position.set(Math.cos(a) * r, .12 + l * .1, Math.sin(a) * r); p.rotation.set(0, -a + Math.PI / 2, 0); p.rotateX(-tilt); lotus.add(p); } });
    const disc = cyl(.62, .66, .12, mat(0xffd24a, { roughness: .5 }), 32); disc.position.y = .2; lotus.add(disc); } add('cosmos', lotus);
  const ring = new THREE.Group(); { const gm = glowM(0xffc860); [1.45, 1.25].forEach(r => { const tr = new THREE.Mesh(new THREE.TorusGeometry(r, .022, 8, 90), gm); ring.add(tr); });
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, s = sprite(0xffd890, .22, .9); s.position.set(Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0); ring.add(s); }
    const halo = sprite(0xffb050, 4.2, .35); ring.add(halo); } add('cosmos', ring);
  { const fl = new THREE.Mesh(new THREE.CircleGeometry(30, 48), mat(0x2a1440, { roughness: .4, metalness: .2 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; add('cosmos', fl);
    const R = rng(17), pos = []; for (let i = 0; i < 700; i++) { const v = V3(R() - .5, R() * .7 + .05, -1).normalize().multiplyScalar(90); pos.push(v.x, v.y, v.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); add('cosmos', new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffe8c0, size: .35, transparent: true, toneMapped: false }))); }
  const aura = sprite(0xffc870, 6, 0); scene.add(aura);
  const SPK = new THREE.Group(); scene.add(SPK); const sparks = [...Array(60)].map(() => { const s = sprite(0xffffff, .12, .9); SPK.add(s); return s; });
  function sparkles(t, cx, cy, cz, spread, k, color = 0xffe0a0) { SPK.visible = k > 0; if (!SPK.visible) return; const R = rng(9);
    sparks.forEach((s, i) => { const a = R() * 6.283, r = R() * spread, ph = (t * (.3 + R() * .4) + R()) % 1; s.position.set(cx + Math.cos(a) * r, cy + ph * spread * 1.2 - spread * .3, cz + Math.sin(a) * r * .6);
      s.material.color.setHex(i % 3 ? color : 0xffffff); s.material.opacity = k * Math.sin(ph * Math.PI) * .9; const sz = (.05 + R() * .12) * (1 + .3 * Math.sin(t * 9 + i)); s.scale.set(sz, sz, 1); }); }

  // ───────── cameras, lighting, helpers
  function cam(px, py, pz, tx, ty, tz, fov = 40) { camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); camera.fov = fov; camera.updateProjectionMatrix(); }
  function show(...names) { for (const k of ['ashram', 'cosmos']) if (sets[k]) sets[k].visible = names.includes(k); }
  function light(mode) {
    const M = { divine: [0xffd8a8, 1.9, 0xffc890, 0x3a1a4a, .95, SKY2.divine, 0x3a1a4a, .02], forest: [0xfff0d0, 2.5, 0xe8f4ff, 0x5a6a3a, 1.05, SKY2.forest, 0xd8e8f0, .016],
      lamp: [0xffb878, .9, 0x8a7ac8, 0x3a2a2a, .7, SKY2.lamp, 0x2a1a3a, .03], sunrise: [0xffd2a0, 2.4, 0xffe0c8, 0x7a6a5a, 1.1, SKY2.sunrise, 0xffd0b0, .016] }[mode];
    sun.color.set(M[0]); sun.intensity = M[1]; hemi.color.set(M[2]); hemi.groundColor.set(M[3]); hemi.intensity = M[4]; scene.background = M[5]; scene.fog = new THREE.FogExp2(M[6], M[7]);
  }
  const hideAll = () => { CAST.forEach(C => pose(C, { show: false }, 0)); MU.visible = desk.visible = quill.visible = tuskPiece.visible = book.visible = false; aura.material.opacity = 0;
    PILE.forEach(b => b.visible = false); FLY.forEach(f => f.visible = false); DIYA.forEach(d => d.visible = false); LAMP.intensity = BURST.intensity = 0;
    sparkles(0, 0, 0, 0, 1, 0); divine.intensity = 0; fill.intensity = 0; qTop.position.set(0, 0, 0); qTop.rotation.set(0, 0, 0); qNib.position.set(0, 0, 0); qNib.rotation.set(0, 0, 0); };
  const LOTUS = { hip: -.42, lL: [1.45, 2.45, .65], lR: [1.45, 2.45, .65] };
  const MEDITATE = { ...LOTUS, aL: [.7, .55, .9], aR: [.7, .55, .9] };
  const NAMASTE = { aL: [1.05, -.42, 1.85], aR: [1.05, -.42, 1.85] };
  const KNEEL = { hip: -.3, lL: [.05, 1.55], lR: [.05, 1.55] };
  const G0 = { x: .45, z: -.6, y: .1, ry: -.32 }, V0 = { x: -.82, z: -.05, y: .03, ry: .95 };          // seats at the ashram
  const WRITE = (t, k = 1) => ({ aL: [.85 + .07 * Math.sin(t * 15) * k, .32 + .05 * Math.sin(t * 9) * k, .75], aR: [.45, .4, .8] });
  const deskAt = () => { desk.visible = true; desk.position.set(.38, 0, .02); desk.rotation.y = -.32; };
  function holdAt(obj, C, i, off = V3(0, -.02, .03), rot = [.5, 0, -.4]) { const p = handPos(C, i); obj.position.copy(p).add(off); obj.rotation.set(...rot); }
  function mouse(x, z, ry, t, hop = 0) { MU.visible = true; MU.position.set(x, Math.abs(Math.sin(t * 8)) * .04 * hop, z); MU.rotation.y = ry; }
  function diyas(t, on = 1) { [[-.1, .55], [.95, .5], [-1.6, .4], [1.4, -.9]].forEach(([x, z], i) => { const d = DIYA[i]; d.visible = on > 0; d.position.set(x, 0, z);
      d.userData.fl.scale.setScalar(.16 * (1 + .12 * Math.sin(t * 13 + i * 2))); }); LAMP.position.set(.2, .9, .6); LAMP.intensity = 2.4 * on * (1 + .06 * Math.sin(t * 11)); }
  function flyLeaves(t, t0, k, cx, cy, cz) { const R = rng(41); FLY.forEach((f, i) => { const st = t0 + R() * 3.5, ph = (t - st) / 1.6; const sp = R() * 6.283, h = 1 + R() * 1.2, d = .8 + R() * 1.6;
      if (ph < 0 || ph > 1 || k <= 0) { f.visible = false; return; } f.visible = true; f.position.set(cx + Math.cos(sp) * d * ph, cy + h * Math.sin(ph * Math.PI) * .8 + ph * .4, cz + Math.sin(sp) * d * ph * .6);
      f.rotation.set(t * (3 + R() * 4), t * (2 + R() * 3), t * (1 + R() * 2)); }); }
  const gaFace = (o = {}) => ({ eyes: 'open', brows: 'neutral', blush: .4, ...o });

  // ───────── shots
  const SH = {}; TL.shots.forEach(s => SH[s.id] = s);
  const shots = {
    hook(t, u) { show('cosmos'); light('divine'); sun.position.set(-3, 7, 6);
      ring.position.set(0, 1.55, -1.1); ring.rotation.z = t * .15; lotus.position.set(0, 0, 0); lotus.scale.setScalar(1);
      pose(GA, { ...LOTUS, x: 0, z: 0, y: .3, ry: 0, aL: [.55, .3, 1.35], aR: [.8, .3, 1.55], broken: true, trunk: .35, nod: .04, face: gaFace({ eyes: 'open', brows: 'firm' }) }, t);
      tuskPiece.visible = true; holdAt(tuskPiece, GA, 0, V3(0, .06, .02), [-.3, 0, .3]);
      mouse(.75, .55, -.5, t); aura.position.set(0, 1.5, -.8); aura.material.opacity = .45;
      const hl = win(t, B.tusk - .3, B.tusk + .3) * (1 - win(t, B.tusk + 1.4, B.tusk + 2)); GA.root.updateMatrixWorld(true); const sp = GA.tusks.stump.localToWorld(V3(0, .05, 0)); sparkles(t, sp.x - .04, sp.y - .02, sp.z + .04, .05, hl * .2, 0xfff0c0);
      cam(lerp(.15, .5, eo(u)), lerp(1.55, 1.3, eo(u)), lerp(2.6, 3.6, eo(u)), 0, lerp(1.55, 1.2, eo(u)), 0, lerp(38, 42, u)); },
    epic(t, u) { show('cosmos'); light('divine'); sun.position.set(-3, 7, 6); lotus.scale.setScalar(0.0001); ring.position.set(0, 1.6, -1.6); ring.rotation.z = t * .2;
      book.visible = true; book.position.set(0, 1.3 + .06 * Math.sin(t * 1.5), 0); book.rotation.set(.55, Math.sin(t * .4) * .2, 0); book.scale.setScalar(lerp(.6, 1.0, eo(u)));
      book.userData.pages.forEach((p, i) => { const ph = clamp(((t - SH.epic.start) * 1.4 - i * .5) % 3.0); p.rotation.z = ph * Math.PI; });
      divine.position.set(0, 2.4, 1.2); divine.intensity = 1.2; divine.color.set(0xffd890); aura.position.set(0, 1.3, -1.2); aura.material.opacity = .35; aura.scale.setScalar(4);
      sparkles(t, 0, 1.4, 0, 1.6, .5); flyLeaves(t, SH.epic.start, 1, 0, 1.3, 0);
      cam(Math.sin(u * .8 - .4) * 4.6, lerp(2.4, 2.9, u), Math.cos(u * .8 - .4) * 4.6, 0, 1.55, 0, 44); },
    vyasa(t, u) { show('ashram'); light('forest'); sun.position.set(-5, 8, 6);
      const op = win(t, LN.n3.start + 1.6, LN.n3.start + 2.2);
      pose(VY, { ...MEDITATE, ...V0, x: -.2, z: -.4, ry: .2, nod: lerp(.12, -.05, op), face: { eyes: op > .5 ? 'open' : 'closed', mouth: 'flat', brows: 'neutral', blush: .2 } }, t);
      for (let i = 0; i < 5; i++) { const b = PILE[i]; b.visible = true; b.position.set(.55 + (i % 2) * .05, .035 + i * .07, -.2); b.rotation.y = .3 + i * .2; }
      cam(lerp(.9, .45, u), lerp(1.2, 1.05, u), lerp(3.4, 2.4, eo(u)), -.15, .78, -.4, 40); },
    pile(t, u) { show('ashram'); light('forest'); sun.position.set(-5, 8, 6);
      const g = win(t, B.grow, SH.pile.end - .5), n = Math.floor(g * PILE.length);
      pose(VY, { ...LOTUS, ...V0, x: -.2, z: -.4, ry: .35, nod: lerp(0, -.45, g), aR: [2.3 + .1 * Math.sin(t * 5), .2, 2.2], aL: [.6, .4, .9], face: { eyes: 'wide', mouth: 'o', brows: 'up', blush: .3 } }, t);
      PILE.forEach((b, i) => { const tw = Math.floor(i / 23), j = i % 23; b.visible = i < n; const drop = i === n - 1 ? 1 - (g * PILE.length - n) : 0;
        b.position.set(.55 + tw * .62 + Math.sin(j * 1.3) * .04, .035 + j * .072 + drop * .4, -.25 - tw * .25); b.rotation.y = .3 + j * .45 + tw; });
      cam(lerp(1.6, 1.2, u), lerp(1.0, 1.9, eo(u)), lerp(3.6, 4.4, u), .35, lerp(.8, 1.3, eo(u)), -.3, 46); },
    arrive(t, u) { show('ashram'); light('forest'); sun.position.set(-5, 8, 6); const a = win(t, B.flash, B.flash + .5);
      pose(GA, { x: G0.x, z: G0.z, y: 0, ry: -.4, aL: [.5, .3, 1.0], aR: [1.0, .3, 1.5], aL2: [.3, 1.1, 1.6], aR2: [.3, 1.1, 1.6], trunk: .45, show: t > B.flash, face: gaFace({ eyes: 'happy', brows: 'joy' }) }, t);
      GA.root.scale.setScalar(1.05 * lerp(.4, 1, back(a)));
      pose(VY, { ...KNEEL, ...V0, ry: .9, ...NAMASTE, lean: .25, face: { eyes: 'wide', mouth: 'awe', brows: 'up', blush: .4 } }, t);
      mouse(.95, -.15, -.6, t, 1);
      BURST.position.set(G0.x, 1.2, G0.z + .6); BURST.intensity = 8 * win(t, B.flash, B.flash + .15) * (1 - win(t, B.flash + .2, B.flash + 1.2));
      aura.position.set(G0.x, 1.2, G0.z - .4); aura.material.opacity = .6 * a; sparkles(t, G0.x, 1.0, G0.z, .9, a);
      cam(lerp(-.2, -.05, u), 1.15, lerp(3.2, 2.9, u), .15, 1.0, -.4, 42); },
    cond1(t, u) { show('ashram'); light('forest'); sun.position.set(-5, 8, 6); deskAt();
      const f = win(t, B.finger1, B.finger1 + .4) * (1 - win(t, B.finger1 + 2.6, B.finger1 + 3)), rev = t > SH.cond1.start + 4.3;
      pose(GA, { ...LOTUS, ...G0, aR: [lerp(.7, 2.35, f), lerp(.3, .15, f), lerp(1.3, .5, f)], aL: [.7, .35, 1.3], trunk: .3, nod: -.04, turn: -.15,
        face: gaFace({ eyes: 'open', brows: f > .5 ? 'firm' : 'neutral' }) }, t);
      const nod = rev ? .12 * Math.max(0, Math.sin((t - SH.cond1.start - 5.2) * 5)) : 0;
      pose(VY, { ...LOTUS, ...V0, aL: [.6, .4, .9], aR: [.6, .4, .9], nod: .02 + nod, face: { eyes: 'open', mouth: rev ? 'smile' : 'flat', brows: rev ? 'neutral' : 'up', blush: .2 } }, t);
      mouse(1.05, -.05, -.9, t);
      if (!rev) cam(-2.0, 1.35, 2.3, .45, 1.0, -.6, 38); else cam(.9, 1.15, 1.6, -1.05, .82, -.2, 38); },
    cond2(t, u) { show('ashram'); light('forest'); sun.position.set(-5, 8, 6); deskAt();
      const f = win(t, B.finger2, B.finger2 + .4);
      pose(VY, { ...LOTUS, ...V0, aR: [lerp(.6, 2.3, f), lerp(.4, .1, f), lerp(.9, .5, f)], aL: [.6, .4, .9], tiltZ: .08 * f, face: { eyes: 'happy', mouth: 'grin', brows: 'joy', blush: .35 } }, t);
      pose(GA, { ...LOTUS, ...G0, aR: [.9, .3, 1.7], aL: [.7, .35, 1.3], trunk: .5, trunkSide: .5, tiltZ: -.1 * f, turn: -.25, face: gaFace({ eyes: f > .5 ? 'wide' : 'open', brows: 'up' }) }, t);
      mouse(1.05, -.05, -.9, t);
      cam(lerp(-.3, -.15, u), 1.55, lerp(5.0, 4.6, u), -.15, .8, -.3, 42); },
    writing(t, u) { show('ashram'); light('lamp'); sun.position.set(-4, 6, 5); deskAt(); diyas(t);
      pose(GA, { ...LOTUS, ...G0, ...WRITE(t), trunk: .25, nod: .18, turn: -.1, face: gaFace({ eyes: 'down', brows: 'firm' }) }, t);
      quill.visible = true; holdAt(quill, GA, 0);
      pose(VY, { ...LOTUS, ...V0, aR: [1.1 + .3 * Math.sin(t * 3), .5, 1.0 + .3 * Math.sin(t * 2.3)], aL: [.9 + .25 * Math.sin(t * 2.6 + 1), .4, 1.1], nod: .05 * Math.sin(t * 4), face: { eyes: 'closed', mouth: 'o', brows: 'neutral', blush: .2 } }, t);
      flyLeaves(t, SH.writing.start, 1, .45, .5, -.1); mouse(1.05, .1, -.9, t);
      cam(lerp(-.55, -.35, u), lerp(1.35, 1.25, u), lerp(2.3, 2.0, u), G0.x - .1, .8, G0.z, 42); },
    snap(t, u) { show('ashram'); light('lamp'); sun.position.set(-4, 6, 5); deskAt(); diyas(t);
      const k = t < B.snap ? 1 : 0, s = clamp((t - B.snap) / .9);
      pose(GA, { ...LOTUS, ...G0, ...WRITE(t, k), trunk: .25, nod: lerp(.18, 0, win(t, B.snap, B.snap + .3)), face: gaFace({ eyes: t > B.snap ? 'wide' : 'down', brows: t > B.snap ? 'up' : 'firm' }) }, t);
      quill.visible = true; holdAt(quill, GA, 0);
      if (t > B.snap) { qTop.position.set(-.25 * s, .25 * Math.sin(s * Math.PI) - .3 * s * s, .1 * s); qTop.rotation.set(s * 3, 0, s * 4); qNib.position.set(.18 * s, .12 * Math.sin(s * Math.PI) - .2 * s * s, .05 * s); qNib.rotation.set(-s * 5, 0, -s * 6); }
      BURST.position.copy(quill.position).add(V3(0, .1, .2)); BURST.intensity = 1.5 * (t > B.snap ? 1 - s : 0); sparkles(t, quill.position.x, quill.position.y, quill.position.z, .12, t > B.snap ? 1 - s : 0, 0xffffff);
      const hp = quill.position; cam(hp.x - .55, hp.y + .55, hp.z + lerp(1.75, 1.45, u), hp.x + .15, hp.y + .3, hp.z - .2, 40); },
    resolve(t, u) { show('ashram'); light('lamp'); sun.position.set(-4, 6, 5); deskAt(); diyas(t);
      pose(GA, { ...LOTUS, ...G0, aR: [.8, .3, 1.5], aL: [.9, .2, 1.4], trunk: .2, nod: -.06, turn: -.05, face: gaFace({ eyes: 'open', brows: 'firm', blush: .3 }) }, t);
      aura.position.set(G0.x, 1.3, G0.z - .5); aura.material.opacity = .25 + .35 * u; divine.position.set(G0.x, 1.6, G0.z + .7); divine.intensity = 2 * u;
      const h = GA.head.getWorldPosition(V3(0, 0, 0)); cam(h.x - .3, h.y + .3, h.z + lerp(2.6, 2.05, eo(u)), h.x, h.y + .1, h.z, 38); },
    tusk(t, u) { show('ashram'); light('lamp'); sun.position.set(-4, 6, 5); deskAt(); diyas(t);
      const up = win(t, SH.tusk.start + .3, B.break - .4), br = t > B.break, fly = win(t, B.break + .1, B.break + .9), dn = win(t, B.break + .9, B.write2), w = t > B.write2;
      const hold = [lerp(.6, 1.35, up), .35, lerp(.8, 1.05, up)], wr = WRITE(t, w ? 1 : 0).aL;
      pose(GA, { ...LOTUS, ...G0, aL: br ? [lerp(hold[0], wr[0], dn), lerp(hold[1], wr[1], dn), lerp(hold[2], wr[2], dn)] : hold, aR: [.45, .4, .8], broken: br, trunk: lerp(.25, .6, up) * (1 - dn) + .25 * dn,
        nod: w ? .16 : lerp(0, -.08, up), face: gaFace({ eyes: w ? 'down' : br && !dn ? 'wide' : 'open', brows: 'firm' }) }, t);
      if (br) { tuskPiece.visible = true; GA.root.updateMatrixWorld(true); const from = GA.tusks.R.localToWorld(V3(0, .1, 0)), hp = handPos(GA, 0).add(V3(0, .02, .03));
        tuskPiece.position.copy(from).lerp(hp, eo(fly)); tuskPiece.position.y += Math.sin(fly * Math.PI) * .12; tuskPiece.rotation.set(lerp(-2.3, w ? .5 : -.2, fly), fly * 6.283, lerp(.35, -.3, fly));
        tuskPiece.userData.tip.material.opacity = w ? .9 : .2 * Math.sin(fly * Math.PI); }
      const fl = win(t, B.break, B.break + .1) * (1 - win(t, B.break + .15, B.break + 1.2)); BURST.position.set(G0.x - .4, 1.2, G0.z + .9); BURST.intensity = 1.2 * fl;
      aura.position.set(G0.x, 1.3, G0.z - .5); aura.material.opacity = .3 + .2 * fl; sparkles(t, G0.x - .4, .95, G0.z + .35, .3, fl * .35 + (w ? .25 : 0));
      if (w) { flyLeaves(t, B.write2, 1, .45, .5, -.1); desk.userData.open.material.emissive.setHex(0xffc860); desk.userData.open.material.emissiveIntensity = .5; }
      cam(lerp(-.6, -.45, u), lerp(1.4, 1.3, u), lerp(2.5, 2.15, u), G0.x - .05, lerp(1.05, .85, dn), G0.z, 40); },
    ekadanta(t, u) { show('cosmos'); light('divine'); sun.position.set(-3, 7, 6); ring.position.set(0, 1.75, -1.1); ring.rotation.z = -t * .15; lotus.scale.setScalar(1); lotus.position.set(0, 0, 0);
      const r = win(t, SH.ekadanta.start + .2, B.name);
      pose(GA, { x: 0, z: 0, y: .28, ry: 0, aL: [lerp(.6, 2.75, r), lerp(.3, .25, r), lerp(1.2, .2, r)], aR: [.95, .3, 1.75], aL2: [.25, 1.15, 1.7], aR2: [.25, 1.15, 1.7], broken: true, trunk: .4, nod: -.03,
        face: gaFace({ eyes: 'happy', brows: 'joy', blush: .5 }) }, t);
      tuskPiece.visible = true; holdAt(tuskPiece, GA, 0, V3(0, .1, 0), [Math.PI, 0, 0]); tuskPiece.userData.tip.material.opacity = .9 * r;
      mouse(.6, .7, -.4, t); aura.position.set(0, 1.4, -.6); aura.material.opacity = .55 + .2 * r; divine.position.set(0, 2.2, .8); divine.intensity = 1.4 * r; sparkles(t, 0, 1.7, 0, 1.4, .8);
      cam(lerp(.6, -.2, u), lerp(.75, .95, u), lerp(4.0, 3.5, u), 0, 1.4, 0, 46); },
    dawn(t, u) { show('ashram'); light('sunrise'); sun.position.set(4, 6, 6); deskAt(); const pb = win(t, B.pullback, B.pullback + 3.2);
      pose(GA, { ...LOTUS, ...G0, aR: [.75, .35, 1.3], aL: [.75, .35, 1.3], broken: true, trunk: .35, face: gaFace({ eyes: 'happy', brows: 'joy', blush: .5 }) }, t);
      pose(VY, { ...LOTUS, ...V0, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .3 } }, t);
      tuskPiece.visible = true; holdAt(tuskPiece, GA, 0, V3(0, .02, .03), [.5, 0, -.4]);
      for (let i = 0; i < 12; i++) { const b = PILE[i]; b.visible = true; b.position.set(1.35 + (i % 2) * .05, .035 + i * .072, -.7); b.rotation.y = .3 + i * .3; }
      mouse(1.0, .25, -.6, t); aura.position.set(1.36, .9, -.75); aura.material.opacity = .35; sparkles(t, -.2, 1.3, -.4, 2.2, .45);
      cam(lerp(-.15, 0, pb), lerp(1.4, 2.4, eo(pb)), lerp(4.3, 6.0, eo(pb)), -.1, lerp(.8, 1.1, pb), -.3, lerp(42, 46, pb)); },
    end(t, u) { show('ashram'); light('sunrise'); sun.position.set(4, 6, 6); deskAt();
      pose(GA, { ...LOTUS, ...G0, aR: [.75, .35, 1.3], aL: [.75, .35, 1.3], broken: true, trunk: .35, face: gaFace({ eyes: 'happy', brows: 'joy' }) }, t);
      pose(VY, { ...LOTUS, ...V0, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile' } }, t);
      tuskPiece.visible = true; holdAt(tuskPiece, GA, 0, V3(0, .02, .03), [.5, 0, -.4]);
      for (let i = 0; i < 12; i++) { const b = PILE[i]; b.visible = true; b.position.set(1.35 + (i % 2) * .05, .035 + i * .072, -.7); b.rotation.y = .3 + i * .3; }
      mouse(1.0, .25, -.6, t); sparkles(t, -.2, 2.2, -1, 3, .5);
      cam(0, 2.4 + u * .3, 6.0 + u * .5, -.1, 1.1 + u * .3, -.3, 46); },
  };

  function render(t) {
    const sh = TL.shots.find(s => t >= s.start && t < s.end) || TL.shots[TL.shots.length - 1];
    hideAll(); divine.color.set(0xffd27a); aura.scale.setScalar(6); GA.root.scale.setScalar(1.05); desk.userData.open.material.emissiveIntensity = 0;
    shots[sh.id](t, clamp((t - sh.start) / (sh.end - sh.start)));
    composer.render();
    // overlay: a dip on every cut, a gold flash as Ganesha arrives and as the tusk breaks, a white flash as the quill snaps, a vignette
    ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, W, H);
    const cut = TL.shots.reduce((a, s) => s.start > 0 ? Math.max(a, 1 - Math.abs(t - s.start) / .22) : a, 0);
    if (cut > 0) { ox.fillStyle = `rgba(10,6,4,${cut * .85})`; ox.fillRect(0, 0, W, H); }
    for (const [b, c, k] of [[B.flash, '255,220,140', .55], [B.snap, '255,255,255', .4], [B.break, '255,210,120', .35]]) if (t > b && t < b + .6) { ox.fillStyle = `rgba(${c},${k * (1 - (t - b) / .6)})`; ox.fillRect(0, 0, W, H); }
    const vg = ox.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .45, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,4,0,.4)'); ox.fillStyle = vg; ox.fillRect(0, 0, W, H);
  }
  return { render };
}
