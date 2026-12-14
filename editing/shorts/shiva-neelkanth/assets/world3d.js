// "Why Did Lord Shiva Drink Poison?": a soft-3D world in three.js, drawn from absolute time t alone.
// Rounded clay-like characters, soft light and shadows, haze, bloom; the character rig is shared with the Krishna short.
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
    const throat = cyl(.068, .074, .07, skin.clone(), 20); throat.position.y = .02; neck.add(throat);
    root.scale.setScalar(S);
    // props: a flute or a bundle in the right hand
    const props = {};
    if (o.flute) { const fl = cyl(.018, .018, .5, mat(0xc58f4d, { roughness: .45 }), 12); fl.rotation.x = Math.PI / 2; [-.18, .17].forEach(z => { const bd = new THREE.Mesh(new THREE.TorusGeometry(.02, .006, 6, 14), GOLD); bd.position.z = z; fl.add(bd); }); props.flute = fl; scene.add(fl); }
    return { root, pelvis, torso, legs, arms, neck, head, eyes, brows, cheeks, smile, mouthO, tear, props, S, o, throat, skinCol: new THREE.Color(o.skin) };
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
    // flute: held across the mouth when playing, otherwise tucked at the waist
    if (C.props.flute) { const fl = C.props.flute; fl.visible = true; C.root.updateMatrixWorld(true);
      if (P.flute === 'play') { const hp = C.head.localToWorld(V3(.22, .1, .14)); fl.position.copy(hp); fl.quaternion.copy(C.head.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 + .15, .12))); }
      else { const wp = C.pelvis.localToWorld(V3(.12, .06, .2)); fl.position.copy(wp); fl.quaternion.copy(C.pelvis.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.5, .6, 1.2))); } }
  }
  const handPos = (C, i) => { C.root.updateMatrixWorld(true); return C.arms[i].hand.getWorldPosition(V3(0, 0, 0)); };

  // ───────── the cast
  const SV = makeChar({ skin: 0x8fb4e8, cloth: 0xffffff, tigerTex: true, jata: true, longHair: true, moon: true, ash: true, snake: true, rudraksha: true, bangles: true, seed: 3 });
  const PA = makeChar({ skin: 0xe6b48a, cloth: 0xc81e3a, saree: true, blouse: true, pallu: true, bun: true, bindi: true, bangles: true, anklets: true, smallCrown: true, seed: 11 });
  const DEVA = [0xf0c8a0, 0xe8bc90, 0xf4d0aa].map((skin, i) => makeChar({ skin, cloth: [0xf5b52e, 0xffffff, 0x7fc6ff][i], smallCrown: true, belt: true, garland: i === 0, seed: 20 + i, scale: .92 }));
  const ASURA = [0x9a3a5a, 0x6a3a8a, 0x8a2a3a].map((skin, i) => makeChar({ skin, cloth: [0x2a2a3a, 0x5a1a1a, 0x1a3a2a][i], horns: true, belt: true, seed: 30 + i, scale: .95 }));
  const CAST = [SV, PA, ...DEVA, ...ASURA];
  // the trident with its damru, the poison orb Shiva gathers
  const trishul = new THREE.Group(); { const pole = cyl(.025, .025, 2.3, mat(0x8a8a9a, { roughness: .3, metalness: .6 }), 12); pole.position.y = 1.15; trishul.add(pole);
    const steel = mat(0xd8dce8, { roughness: .2, metalness: .8 }); const cross = rbox(.42, .04, .04, .015, steel); cross.position.y = 2.3; trishul.add(cross);
    [-.19, 0, .19].forEach(x => { const p = new THREE.Mesh(new THREE.ConeGeometry(.035, x ? .3 : .38, 12), steel); p.position.set(x, x ? 2.46 : 2.5, 0); trishul.add(p); });
    const dm = new THREE.Group(); const c1 = new THREE.Mesh(new THREE.CylinderGeometry(.09, .02, .11, 16), mat(0xb06a2a)); c1.position.y = .055; const c2 = c1.clone(); c2.rotation.x = Math.PI; c2.position.y = -.055; dm.add(c1, c2); dm.rotation.z = .5; dm.position.set(.07, 1.95, .03); trishul.add(dm);
    scene.add(trishul); }
  const POISON = mat(0x1c3a14, { roughness: .3, emissive: 0x3aff3a, emissiveIntensity: .45 });
  const orb = sph(.12, POISON, 24); scene.add(orb); const orbGlow = sprite(0x5aff5a, 1.0, .8); scene.add(orbGlow);
  const POISON_LIGHT = new THREE.PointLight(0x4aff4a, 0, 14, 1.4); scene.add(POISON_LIGHT);

  // ───────── sets
  const sets = {};
  const add = (k, ...o) => { (sets[k] = sets[k] || new THREE.Group()).add(...o); if (!sets[k].parent) scene.add(sets[k]); };
  const SKY2 = { cosmos: grad([[0, '#0a0828'], [.5, '#2a1a5a'], [1, '#5a3a8a']]), toxic: grad([[0, '#050a06'], [.5, '#14301a'], [1, '#3a6a2a']]),
    night: grad([[0, '#060c24'], [.6, '#18285a'], [1, '#3a4a8a']]), sunrise: grad([[0, '#3a5aa8'], [.5, '#ff9a7a'], [1, '#ffd8a0']]) };
  // the cosmic ocean: animated waves, Mount Mandara as the churning rod, Kurma's shell below, Vasuki as the rope
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(70, 70, 70, 70), mat(0x1a4a9a, { roughness: .25, metalness: .15 })); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; add('ocean', sea);
  const seaPos = sea.geometry.attributes.position, seaBase = seaPos.array.slice();
  const mandara = new THREE.Group(); { const m = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6.5, 40, 6), mat(0x6a5a4a, { roughness: .85, flatShading: true })); m.position.y = 2.9; m.castShadow = true; mandara.add(m);
    const cap0 = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.2, 24), mat(0xf4f6ff, { roughness: .6 })); cap0.position.y = 5.65; mandara.add(cap0); } add('ocean', mandara);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(2.6, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x4a7a3a, { roughness: .6 })); shell.scale.y = .45; shell.position.y = -.4; add('ocean', shell);
  const VAS = mat(0x2f9a6a, { roughness: .35 });
  { const helix = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 6, y = .9 + i / 60 * 3.2, r = 1.55 - i / 60 * .75 + .12; helix.push(V3(Math.cos(a) * r, y, Math.sin(a) * r)); }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 240, .14, 12), VAS); coil.castShadow = true; mandara.add(coil); }
  const ropeL = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-1.5, 1.2, .4), V3(-3, .9, 1.4), V3(-4.6, 1.0, 2.4)]), 60, .13, 10), VAS); ropeL.castShadow = true; add('ocean', ropeL);
  const ropeR = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(1.5, 1.2, .4), V3(3, .9, 1.4), V3(4.6, 1.0, 2.4)]), 60, .13, 10), VAS); ropeR.castShadow = true; add('ocean', ropeR);
  const vHead = new THREE.Group(); { const hd = sph(.32, VAS, 24); hd.scale.set(1.1, .8, 1.5); const hood = sph(.45, VAS, 24); hood.scale.set(1.3, 1.1, .3); hood.position.set(0, .25, -.15); vHead.add(hood, hd);
    [-1, 1].forEach(s => { const e = sph(.05, glowM(0xffd23a), 10); e.position.set(s * .14, .12, .38); vHead.add(e); }); vHead.position.set(-5.0, 1.2, 2.5); vHead.rotation.y = 1.2; add('ocean', vHead); }
  for (const x of [-4.9, 4.9]) { const rk = rbox(3.4, 1, 2.6, .4, mat(0x5a4a5a, { roughness: .9 })); rk.position.set(x, .3, 3.4); add('ocean', rk); }
  // the poison: a swelling, boiling green cloud with smoke and lightning
  const cloud = new THREE.Group(); add('ocean', cloud); const blobs = [...Array(14)].map((_, i) => { const b = sph(1, POISON, 24); cloud.add(b); return b; });
  const smoke = [...Array(18)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOWT, color: 0x0a1a08, transparent: true, opacity: .7, depthWrite: false })); cloud.add(s); return s; });
  const bolts = [...Array(4)].map(() => { const b = new THREE.Mesh(new THREE.BoxGeometry(.06, 6, .06), glowM(0xc8ffb0)); cloud.add(b); return b; });
  // Kailash: snowy peaks, a rock seat with the tiger skin, the stars
  { const snow = mat(0xf2f6ff, { roughness: .7 }); const ground = rbox(40, .4, 40, .2, snow); ground.position.set(0, -.2, -6); add('kailash', ground);
    [[-9, -30, 9, 16], [8, -34, 10, 19], [0, -46, 13, 26], [-20, -40, 9, 14], [20, -38, 8, 13]].forEach(([x, z, r, h]) => { const pk = new THREE.Mesh(new THREE.ConeGeometry(r, h, 32, 4), mat(0xe6eeff, { roughness: .8 })); pk.position.set(x, h / 2 - .2, z); add('kailash', pk); });
    const seat = rbox(1.6, .5, 1.1, .25, mat(0x7a7a8a, { roughness: .9 })); seat.position.set(0, .25, -1); add('kailash', seat);
    const skin = rbox(1.5, .05, 1.0, .03, mat(0xffffff, { map: TIGER, roughness: .8 })); skin.position.set(0, .52, -1); add('kailash', skin);
    const R = rng(13), pos = []; for (let i = 0; i < 900; i++) { const v = V3(R() - .5, R() * .6 + .15, -1).normalize().multiplyScalar(140); pos.push(v.x, v.y, v.z - 20); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .5, transparent: true, toneMapped: false })); add('kailash', stars); sets.stars = stars; }
  const aura = sprite(0x7ab8ff, 6, 0); scene.add(aura);
  const SPK = new THREE.Group(); scene.add(SPK); const sparks = [...Array(60)].map((_, i) => { const s = sprite(0xffffff, .12, .9); SPK.add(s); return s; });
  function sparkles(t, cx, cy, cz, spread, k, color = 0xbfe0ff) { SPK.visible = k > 0; if (!SPK.visible) return; const R = rng(9);
    sparks.forEach((s, i) => { const a = R() * 6.283, r = R() * spread, ph = (t * (.3 + R() * .4) + R()) % 1; s.position.set(cx + Math.cos(a) * r, cy + ph * spread * 1.2 - spread * .3, cz + Math.sin(a) * r * .6);
      s.material.color.setHex(i % 3 ? color : 0xffffff); s.material.opacity = k * Math.sin(ph * Math.PI) * .9; const sz = (.05 + R() * .12) * (1 + .3 * Math.sin(t * 9 + i)); s.scale.set(sz, sz, 1); }); }

  // ───────── cameras, lighting, helpers
  function cam(px, py, pz, tx, ty, tz, fov = 40) { camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); camera.fov = fov; camera.updateProjectionMatrix(); }
  function show(...names) { for (const k of ['ocean', 'kailash']) if (sets[k]) sets[k].visible = names.includes(k); [mandara, shell, ropeL, ropeR, vHead].forEach(o => o.visible = true); }
  function light(mode) {
    const M = { cosmos: [0xd8c8ff, 1.6, 0x9a8aff, 0x1a2a5a, .9, SKY2.cosmos, 0x2a2a6a, .02], toxic: [0x9aff9a, .9, 0x4a8a4a, 0x0a1a0a, .6, SKY2.toxic, 0x10301a, .035],
      night: [0xbcd0ff, 1.5, 0x8aa8ff, 0x2a3060, .9, SKY2.night, 0x1a2a5a, .018], sunrise: [0xffd2a0, 2.4, 0xffe0c8, 0x8a7a9a, 1.15, SKY2.sunrise, 0xffd0b0, .014] }[mode];
    sun.color.set(M[0]); sun.intensity = M[1]; hemi.color.set(M[2]); hemi.groundColor.set(M[3]); hemi.intensity = M[4]; scene.background = M[5]; scene.fog = new THREE.FogExp2(M[6], M[7]);
  }
  const hideAll = () => { CAST.forEach(C => pose(C, { show: false }, 0)); trishul.visible = orb.visible = orbGlow.visible = false; cloud.visible = false; aura.material.opacity = 0;
    sparkles(0, 0, 0, 0, 1, 0); divine.intensity = 0; fill.intensity = 0; POISON_LIGHT.intensity = 0; };
  const LOTUS = { hip: -.42, lL: [1.45, 2.45, .65], lR: [1.45, 2.45, .65] };
  const MEDITATE = { ...LOTUS, aL: [.7, .55, .9], aR: [.7, .55, .9] };
  const NAMASTE = { aL: [1.05, -.42, 1.85], aR: [1.05, -.42, 1.85] };
  const KNEEL = { hip: -.3, lL: [.05, 1.55], lR: [.05, 1.55] };
  function waves(t, amp, green) { for (let i = 0; i < seaPos.count; i++) { const x = seaBase[i * 3], y = seaBase[i * 3 + 1]; const d = Math.hypot(x, y);
      seaPos.array[i * 3 + 2] = amp * (Math.sin(x * .55 + t * 1.6) * .35 + Math.sin(y * .7 - t * 1.3) * .3 + Math.sin(d * 1.2 - t * 3.2) * .45 * Math.exp(-d * .08)); }
    seaPos.needsUpdate = true; sea.geometry.computeVertexNormals(); sea.material.color.setHex(green ? 0x1a5a2a : 0x1a4a9a); }
  // the churning: teams lean back in turn, the mountain turns
  function churn(t, k = 1, recoil = 0) {
    const ph = Math.sin(t * 2.2) * k; mandara.rotation.y = ph * .9;
    DEVA.forEach((C, i) => pose(C, { x: 3.9 + i * .65, z: 2.5 + i * .2, ry: -Math.PI / 2 - .2, lean: lerp(-.35 - ph * .25, -.6, recoil), aL: [lerp(1.3, 2.6, recoil), .1, lerp(.5, .2, recoil)], aR: [lerp(1.4, 2.6, recoil), .1, lerp(.4, .2, recoil)], lL: [-.3 - ph * .2, .2], lR: [.35, .1],
      face: { eyes: recoil > .3 ? 'wide' : 'firm' === 'x' ? 'open' : 'open', mouth: recoil > .3 ? 'o' : 'flat', brows: recoil > .3 ? 'up' : 'firm', blush: .3 }, y: .8 }, t));
    ASURA.forEach((C, i) => pose(C, { x: -3.9 - i * .65, z: 2.5 + i * .2, ry: Math.PI / 2 + .2, lean: lerp(-.35 + ph * .25, -.6, recoil), aL: [lerp(1.3, 2.6, recoil), .1, lerp(.5, .2, recoil)], aR: [lerp(1.4, 2.6, recoil), .1, lerp(.4, .2, recoil)], lL: [-.3 + ph * .2, .2], lR: [.35, .1],
      face: { eyes: recoil > .3 ? 'wide' : 'open', mouth: recoil > .3 ? 'o' : 'grin', brows: recoil > .3 ? 'up' : 'firm', blush: .2 }, y: .8 }, t));
  }
  function poisonCloud(t, grow, x = 0, z = -.5) { cloud.visible = grow > 0; if (!cloud.visible) return; const R = rng(31);
    blobs.forEach((b, i) => { const a = R() * 6.283, r = R() * 1.6 * grow, h = R() * 5 * grow, s = (.6 + R() * 1.1) * (.3 + grow * .9);
      b.position.set(x + Math.cos(a) * r + Math.sin(t * 1.3 + i) * .15, h + Math.sin(t * 2 + i) * .2, z + Math.sin(a) * r); b.scale.setScalar(s * (1 + .08 * Math.sin(t * 4 + i))); });
    smoke.forEach((s, i) => { const a = R() * 6.283, ph = (t * .2 + R()) % 1; s.position.set(x + Math.cos(a) * 2.5 * grow, ph * 7 * grow, z + Math.sin(a) * 2 * grow); const sz = (2 + R() * 3) * grow; s.scale.set(sz, sz, 1); s.material.opacity = .6 * Math.sin(ph * Math.PI); });
    bolts.forEach((b, i) => { const on = Math.floor(t * 7 + i * 3) % 5 === 0; b.visible = on && grow > .4; b.position.set(x + (R() - .5) * 4, 4 * grow, z + (R() - .5) * 2); b.rotation.z = (R() - .5) * .8; });
    POISON_LIGHT.position.set(x, 2.5 * grow, z + 1); POISON_LIGHT.intensity = 12 * grow; }

  // ───────── shots
  const SH = {};
  TL.shots.forEach(s => SH[s.id] = s);
  const shots = {
    hook(t, u) { show('kailash'); light('night'); sun.position.set(-4, 8, 5); sets.stars.visible = true;
      pose(SV, { x: 0, z: -.4, ry: 0, aL: [.95, -.3, .95], aR: [.95, -.3, .95], nod: -.05, throat: .35 + .25 * Math.sin(t * 3), face: { eyes: 'open', mouth: 'flat', brows: 'firm', blush: .3 } }, t);
      trishul.visible = true; trishul.position.set(.75, 0, -.7); trishul.rotation.set(0, 0, -.05);
      orb.visible = orbGlow.visible = true; const hc = handPos(SV, 0).add(handPos(SV, 1)).multiplyScalar(.5).add(V3(0, .1, .05)); orb.position.copy(hc); orb.scale.setScalar(.8 + .05 * Math.sin(t * 6)); orbGlow.position.copy(hc); orbGlow.scale.setScalar(.75 + .1 * Math.sin(t * 5));
      POISON_LIGHT.position.copy(hc).add(V3(0, -.1, .5)); POISON_LIGHT.intensity = .5; aura.position.set(0, 1.3, -.9); aura.material.opacity = .35;
      cam(lerp(.9, .3, eo(u)), lerp(.95, 1.3, eo(u)), lerp(3.8, 2.6, eo(u)), 0, lerp(1.3, 1.35, u), -.4, lerp(42, 38, u)); },
    ocean(t, u) { show('ocean'); light('cosmos'); sun.position.set(-6, 10, 8); waves(t, .35, false); churn(t);
      const a = lerp(-.25, .2, u); cam(Math.sin(a) * 22, lerp(9, 6.5, u), Math.cos(a) * 22, 0, 2.2, 1, 48); },
    poison(t, u) { show('ocean'); light(t > B.erupt ? 'toxic' : 'cosmos'); sun.position.set(-6, 10, 8); const g = eo((t - B.erupt) / 2.2);
      waves(t, lerp(.35, .7, clamp(g)), g > .5); churn(t, 1 - clamp(g), win(t, B.erupt, B.erupt + .5)); poisonCloud(t, clamp(g), 0, -.8);
      const sh = t > B.erupt && t < B.erupt + .6 ? .12 * (1 - (t - B.erupt) / .6) : 0;
      cam(lerp(2, 0, u) + Math.sin(t * 90) * sh, lerp(5, 6, u), lerp(20, 22, u), 0, lerp(2.4, 3.4, g), 1, 50); },
    danger(t, u) { show('ocean'); light('toxic'); sun.position.set(-6, 10, 8); waves(t, .8, true); churn(t, 0, 1); poisonCloud(t, 1 + u * .5, 0, -.8);
      cam(lerp(-9, -6, u), lerp(10, 8, u), lerp(20, 18, u), 0, 3.2, 0, 52); },
    fear(t, u) { show('ocean'); [mandara, shell, ropeL, ropeR, vHead].forEach(o => o.visible = false); light('toxic'); sun.position.set(6, 8, 8); waves(t, .8, true); poisonCloud(t, 1.4, 0, -9);
      DEVA.forEach((C, i) => pose(C, { x: -.7 + i * .7, z: 0, y: .3, ry: Math.PI - .2 + i * .2, lean: -.2, aL: [2.3, .5, 1.2 + .1 * Math.sin(t * 20 + i)], aR: [2.3, .5, 1.2 + .1 * Math.sin(t * 19 + i)], nod: -.1,
        face: { eyes: 'wide', mouth: 'o', brows: 'up', blush: .2 } }, t));
      const R = rng(4); DEVA.forEach((C, i) => C.root.position.x += Math.sin(t * 40 + i) * .01);
      cam(lerp(.4, .1, u), 1.6, lerp(-3.6, -3.0, u), 0, 1.45, 0, 42); },
    plea(t, u) { show('kailash'); light('night'); sun.position.set(-4, 8, 5); sets.stars.visible = true;
      const open = win(t, B.open, B.open + .5);
      pose(SV, { ...MEDITATE, x: 0, z: -1, y: .5, ry: 0, nod: lerp(.08, -.02, open), face: { eyes: open > .5 ? 'open' : 'closed', mouth: 'flat', brows: 'neutral', blush: .25 } }, t);
      trishul.visible = true; trishul.position.set(1.1, 0, -1.3);
      const run = win(t, SH.plea.start, B.kneel);
      DEVA.forEach((C, i) => { const x = -1 + i * 1, z = lerp(4.5, 1.5, run) + (i % 2) * .2; pose(C, run < 1 ? { x, z, ry: Math.PI, walk: 1.1, wph: t * 10 + i, lean: .15, face: { eyes: 'wide', mouth: 'o', brows: 'up' } }
        : { ...KNEEL, x, z, ry: Math.PI, lean: .45, ...NAMASTE, face: { eyes: 'down', mouth: 'sad', brows: 'sad', blush: .3 } }, t); });
      aura.position.set(0, 1.3, -1.4); aura.material.opacity = .25 + .3 * open;
      cam(lerp(-2.4, -1.8, u), lerp(3.0, 2.7, u), lerp(7.2, 6.4, u), 0, .9, -.6, 42); },
    drink(t, u) { show('kailash'); light('night'); sun.position.set(-4, 8, 5); sets.stars.visible = true;
      const gat = win(t, B.gather, B.gather + 1), sip = win(t, B.sip, B.sip + .8);
      pose(SV, { x: 0, z: -.6, ry: 0, aL: [lerp(.95, 1.75, sip), -.3, lerp(.95, 1.95, sip)], aR: [lerp(.95, 1.75, sip), -.3, lerp(.95, 1.95, sip)], nod: lerp(0, -.35, sip), throat: sip * .3,
        face: { eyes: sip > .3 ? 'closed' : 'open', mouth: sip > .3 ? 'o' : 'flat', brows: 'firm', blush: .2 } }, t);
      trishul.visible = true; trishul.position.set(1.1, 0, -.9);
      orb.visible = orbGlow.visible = sip < .95; const hc = handPos(SV, 0).add(handPos(SV, 1)).multiplyScalar(.5).add(V3(0, .12, .06));
      orb.position.copy(hc); orb.scale.setScalar(lerp(.2, 1.0, gat) * (1 - sip * .9) * (1 + .06 * Math.sin(t * 6))); orbGlow.position.copy(hc); orbGlow.scale.setScalar(lerp(.3, 1.0, gat) * (1 - sip * .8));
      POISON_LIGHT.position.copy(hc).add(V3(0, -.1, .6)); POISON_LIGHT.intensity = .6 * gat * (1 - sip * .7);
      sparkles(t, 0, 2.4, -.6, 1.4 * (1 - gat), (1 - sip) * .9, 0x7aff6a);                   // the poison streaming in from the sky
      cam(lerp(.6, .25, u), lerp(1.4, 1.45, u), lerp(3.0, 2.5, u), 0, 1.35, -.6, 40); },
    parvati(t, u) { show('kailash'); light('night'); sun.position.set(-4, 8, 5); sets.stars.visible = true;
      const h = win(t, B.hold - .6, B.hold);
      pose(SV, { x: 0, z: -.6, ry: -.25, aL: [.3, .15, .4], aR: [.3, .15, .4], nod: .05, throat: .3 + .15 * Math.sin(t * 5), face: { eyes: 'closed', mouth: 'flat', brows: 'firm', blush: .2 } }, t);
      pose(PA, { x: lerp(-1.6, -.55, h), z: lerp(.2, -.3, h), ry: lerp(.6, 1.15, h), walk: h < 1 ? 1 : 0, wph: t * 9, keepArms: true, aR: [lerp(.2, 1.6, h), lerp(.1, -.2, h), lerp(.2, .5, h)], aL: [lerp(.2, 1.2, h), .2, lerp(.2, 1.2, h)],
        face: { eyes: 'wide', mouth: h > .8 ? 'flat' : 'o', brows: 'up', blush: .5 } }, t);
      trishul.visible = true; trishul.position.set(1.1, 0, -.9); POISON_LIGHT.position.set(0, 1.5, .3); POISON_LIGHT.intensity = .35;
      cam(lerp(-.4, -.2, u), 1.45, lerp(2.8, 2.3, u), -.25, 1.35, -.5, 40); },
    blue(t, u) { show('kailash'); light('night'); sun.position.set(-4, 8, 5); sets.stars.visible = true;
      const k = win(t, B.turn - .6, B.turn + .4);
      pose(SV, { x: 0, z: -.6, ry: -.1, aL: [.3, .15, .4], aR: [.3, .15, .4], nod: -.12, throat: lerp(.4, 1, k), face: { eyes: k > .5 ? 'open' : 'closed', mouth: 'smile', brows: 'neutral', blush: .3 } }, t);
      pose(PA, { x: -.55, z: -.3, ry: 1.15, aR: [1.6, -.2, .5], aL: [1.2, .2, 1.2], face: { eyes: k > .5 ? 'happy' : 'wide', mouth: 'smile', brows: 'up', blush: .6 } }, t);
      divine.position.set(0, 1.45, .3); divine.intensity = 4 * k; divine.color.set(0x5a9aff); sparkles(t, 0, 1.2, -.7, .7, k * .45, 0x8ac0ff);
      cam(.15, 1.32, lerp(2.1, 1.8, u), 0, 1.2, -.6, 38); },
    neelkanth(t, u) { show('kailash'); light('night'); sun.position.set(-4, 8, 5); sets.stars.visible = true;
      pose(SV, { x: 0, z: -.6, ry: 0, aL: [.25, .25, .5], aR: [1.0, .2, 1.4], throat: 1, face: { eyes: 'open', mouth: 'smile', brows: 'neutral', blush: .3 } }, t);
      pose(PA, { x: -.7, z: -.4, ry: .5, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .6 } }, t);
      DEVA.forEach((C, i) => pose(C, { ...KNEEL, x: [-1.9, 1.9, 2.8][i], z: 1.6 + (i === 2 ? .6 : 0), ry: Math.PI, lean: .7, ...NAMASTE, face: { eyes: 'closed', mouth: 'smile', brows: 'joy' } }, t));
      trishul.visible = true; trishul.position.set(.9, 0, -.9);
      aura.position.set(0, 1.3, -1); aura.material.opacity = .6 + .1 * Math.sin(t * 2); aura.scale.setScalar(6 + u * 2); divine.position.set(0, 1.45, .4); divine.intensity = 4; divine.color.set(0x5a9aff);
      sparkles(t, 0, 1.6, -.6, 2.4, .8, 0x9ac8ff);
      cam(lerp(0, .5, u), lerp(1.0, 1.6, eo(u)), lerp(5.6, 6.6, u), 0, 1.3, -.6, 42); },
    dawn(t, u) { show('kailash'); light('sunrise'); sun.position.set(6, 5, -10); sets.stars.visible = false;
      const pb = win(t, B.pullback, B.pullback + 3);
      pose(SV, { ...MEDITATE, x: .35, z: -1, y: .5, ry: 0, throat: 1, face: { eyes: 'closed', mouth: 'smile', brows: 'neutral', blush: .3 } }, t);
      pose(PA, { ...LOTUS, x: -.4, z: -1, y: .5, ry: .1, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .6 } }, t);
      trishul.visible = true; trishul.position.set(1.3, 0, -1.4); aura.position.set(.35, 1.3, -1.5); aura.material.opacity = .25;
      sparkles(t, 0, 1.6, -1, 3, .5, 0xffe0b0);
      cam(lerp(.4, 0, pb), lerp(1.3, 3.0, eo(pb)), lerp(2.7, 7.5, eo(pb)), 0, lerp(1.0, 1.6, pb), -1.4, lerp(40, 48, pb)); },
    end(t, u) { show('kailash'); light('sunrise'); sun.position.set(6, 5, -10); sets.stars.visible = false;
      pose(SV, { ...MEDITATE, x: .35, z: -1, y: .5, ry: 0, throat: 1, face: { eyes: 'closed', mouth: 'smile' } }, t);
      pose(PA, { ...LOTUS, x: -.4, z: -1, y: .5, ry: .1, ...NAMASTE, face: { eyes: 'happy', mouth: 'smile' } }, t);
      trishul.visible = true; trishul.position.set(1.3, 0, -1.4); sparkles(t, 0, 2.5, -2, 4, .6, 0xffe0b0);
      cam(0, 3.0 + u * .3, 7.5 + u * .6, 0, 1.6 + u * .5, -1.4, 48); },
  };

  function render(t) {
    const sh = TL.shots.find(s => t >= s.start && t < s.end) || TL.shots[TL.shots.length - 1];
    hideAll(); divine.color.set(0xffd27a); aura.scale.setScalar(6); shots[sh.id](t, clamp((t - sh.start) / (sh.end - sh.start)));
    composer.render();
    // overlay: a dip on every cut, a green flash as the poison erupts, a blue flash as the throat turns, a vignette
    ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, W, H);
    const cut = TL.shots.reduce((a, s) => s.start > 0 ? Math.max(a, 1 - Math.abs(t - s.start) / .22) : a, 0);
    if (cut > 0) { ox.fillStyle = `rgba(4,6,16,${cut * .85})`; ox.fillRect(0, 0, W, H); }
    for (const [b, c, k] of [[B.erupt, '120,255,90', .5], [B.turn, '120,170,255', .45]]) if (t > b && t < b + .6) { ox.fillStyle = `rgba(${c},${k * (1 - (t - b) / .6)})`; ox.fillRect(0, 0, W, H); }
    const vg = ox.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .45, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,10,.4)'); ox.fillStyle = vg; ox.fillRect(0, 0, W, H);
  }
  return { render };
}
