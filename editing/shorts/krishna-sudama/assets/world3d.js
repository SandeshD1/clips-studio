// "Lord Krishna's One Promise": a soft-3D world in three.js, drawn from absolute time t alone.
// Rounded clay-like characters with glossy eyes and blush, warm soft light and shadows, haze, bloom on gold and lamps.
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
    root.scale.setScalar(S);
    // props: a flute or a bundle in the right hand
    const props = {};
    if (o.flute) { const fl = cyl(.018, .018, .5, mat(0xc58f4d, { roughness: .45 }), 12); fl.rotation.x = Math.PI / 2; [-.18, .17].forEach(z => { const bd = new THREE.Mesh(new THREE.TorusGeometry(.02, .006, 6, 14), GOLD); bd.position.z = z; fl.add(bd); }); props.flute = fl; scene.add(fl); }
    return { root, pelvis, torso, legs, arms, neck, head, eyes, brows, cheeks, smile, mouthO, tear, props, S, o };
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
    C.legs.forEach((L, i) => { const v = i ? lR : lL; L.hip.rotation.set(-v[0], 0, 0); L.knee.rotation.set(v[1], 0, 0); });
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
    // flute: held across the mouth when playing, otherwise tucked at the waist
    if (C.props.flute) { const fl = C.props.flute; fl.visible = true; C.root.updateMatrixWorld(true);
      if (P.flute === 'play') { const hp = C.head.localToWorld(V3(.22, .1, .14)); fl.position.copy(hp); fl.quaternion.copy(C.head.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 + .15, .12))); }
      else { const wp = C.pelvis.localToWorld(V3(.12, .06, .2)); fl.position.copy(wp); fl.quaternion.copy(C.pelvis.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.5, .6, 1.2))); } }
  }
  const handPos = (C, i) => { C.root.updateMatrixWorld(true); return C.arms[i].hand.getWorldPosition(V3(0, 0, 0)); };

  const KR = makeChar({ skin: 0x3f74d6, cloth: 0xf5b52e, crown: true, longHair: true, tilak: true, belt: true, garland: true, bangles: true, anklets: true, flute: true, seed: 3 });
  const SU = makeChar({ skin: 0xc68a5c, cloth: 0xf4efe2, thin: true, hair: 'bald', tuft: true, tilak: true, shawl: true, patch: true, seed: 7 });
  const WI = makeChar({ skin: 0xc68a5c, cloth: 0xc2364a, saree: true, blouse: true, pallu: true, bun: true, bindi: true, bangles: true, seed: 11 });
  const KK = makeChar({ skin: 0x4a80e0, cloth: 0xf5b52e, childBand: true, tilak: true, belt: true, scale: .62, seed: 5 });     // young Krishna
  const SK = makeChar({ skin: 0xc68a5c, cloth: 0xf4efe2, hair: 'bald', tuft: true, tilak: true, scale: .62, seed: 9 });        // young Sudama
  const CAST = [KR, SU, WI, KK, SK];
  // the bundle of poha (tied cloth), opened when Krishna eats
  const bundle = new THREE.Group(); { const cl = sph(.09, mat(0xe8dcc2, { roughness: .85 }), 20); cl.scale.set(1, .8, 1); const knot = sph(.035, mat(0xd8c8a8), 12); knot.position.y = .08; bundle.add(cl, knot); scene.add(bundle); }
  const opened = new THREE.Group(); { const cloth = cyl(.16, .2, .04, mat(0xc9b48e, { roughness: .9 }), 24); opened.add(cloth); const R = rng(4);
    for (let i = 0; i < 40; i++) { const f = rbox(.025, .006, .018, .003, mat(0xfff6e0)); f.position.set((R() - .5) * .22, .03 + R() * .02, (R() - .5) * .22); f.rotation.y = R() * 3; opened.add(f); } scene.add(opened); }

  // ───────── sets
  const sets = {};
  const add = (k, ...o) => { (sets[k] = sets[k] || new THREE.Group()).add(...o); if (!sets[k].parent) scene.add(sets[k]); };
  // Dwarka palace hall
  { const marble = mat(0xf4ead6, { roughness: .28 }), wallM = mat(0xf0cf98, { roughness: .8 }), red = mat(0xb3203a, { roughness: .7 });
    const fl = rbox(14, .3, 20, .1, marble); fl.position.set(0, -.15, -2); add('hall', fl);
    const carpet = rbox(1.8, .03, 14, .02, red); carpet.position.set(0, .015, 0); const border = rbox(2.1, .02, 14, .02, GOLD); border.position.set(0, .006, 0); add('hall', carpet, border);
    const wall = rbox(14, 8, .4, .1, wallM); wall.position.set(0, 4, -7); add('hall', wall);
    for (const x of [-4.2, -2.8, 2.8, 4.2]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.6), new THREE.MeshBasicMaterial({ map: SKY.dawn, toneMapped: false })); win.position.set(x, 3.2, -6.78); const ar = new THREE.Mesh(new THREE.CircleGeometry(.5, 24, 0, Math.PI), win.material); ar.position.set(x, 4.5, -6.78);
      const fr = new THREE.Mesh(new THREE.TorusGeometry(.55, .06, 8, 24, Math.PI), GOLD); fr.position.set(x, 4.5, -6.75); add('hall', win, ar, fr);
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 9), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      ray.position.set(x * .7, 2.4, -3.5); ray.rotation.set(-.9, 0, x > 0 ? -.25 : .25); add('hall', ray); }
    for (const x of [-2.4, 2.4]) for (const z of [-5.5, -3, -.5]) { const col = cyl(.22, .24, 4.6, GOLD, 32); col.position.set(x, 2.3, z); const capt = rbox(.7, .2, .7, .08, GOLD); capt.position.set(x, 4.7, z); const base = rbox(.7, .2, .7, .08, GOLD); base.position.set(x, .1, z); add('hall', col, capt, base); }
    for (const z of [-5.5, -3, -.5]) { const arch = new THREE.Mesh(new THREE.TorusGeometry(2.4, .12, 12, 40, Math.PI), GOLD); arch.position.set(0, 4.8, z); add('hall', arch); }
    // the throne
    const th = new THREE.Group(); const base = rbox(1.5, .45, 1.1, .12, GOLD); base.position.y = .22; const seat = rbox(1.2, .14, .9, .07, red); seat.position.y = .5;
    const backR = rbox(1.3, 1.6, .2, .2, GOLD); backR.position.set(0, 1.25, -.45); const sunDisc = new THREE.Mesh(new THREE.TorusGeometry(.32, .05, 12, 40), glowM(0xffd36a)); sunDisc.position.set(0, 1.55, -.33);
    const step = rbox(1.9, .14, .5, .06, GOLD); step.position.set(0, .07, .7); th.add(base, seat, backR, sunDisc, step); th.position.set(0, 0, -4); add('hall', th); sets.throne = th;
    // diyas (oil lamps) on stands, flames glowing
    for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.4], [1.5, 1.4]]) { const st = cyl(.05, .09, 1.1, GOLD, 16); st.position.set(x, .55, z); const bowl = sph(.13, GOLD, 16); bowl.scale.y = .45; bowl.position.set(x, 1.12, z);
      const flame = sph(.045, glowM(0xffc04a), 12); flame.scale.y = 1.8; flame.position.set(x, 1.22, z); const fg = sprite(0xffa040, .9, .9); fg.position.set(x, 1.24, z); add('hall', st, bowl, flame, fg); }
    const bowlW = new THREE.Group(); const gb = cyl(.28, .2, .14, GOLD, 32); const water = cyl(.25, .25, .01, glowM(0x9fe0ff, { transparent: true, opacity: .8 }), 32); water.position.y = .06; bowlW.add(gb, water); sets.washBowl = bowlW; add('hall', bowlW); }
  // palace exterior (gate, steps, domes, the sea)
  { const sand = mat(0xf1dcb6, { roughness: .75 }), cream = mat(0xfaf0dc, { roughness: .7 });
    const ground = rbox(40, .3, 40, .1, sand); ground.position.set(0, -.15, -6); add('gate', ground);
    for (let i = 0; i < 6; i++) { const st = rbox(5 - i * .2, .2, .7, .06, cream); st.position.set(0, .1 + i * .2, -2 - i * .55); add('gate', st); }
    const terrace = rbox(9, 1.2, 4, .1, cream); terrace.position.set(0, .6, -7); add('gate', terrace);
    for (const x of [-3.2, 3.2]) { const tw = cyl(.9, 1, 4.5, cream, 32); tw.position.set(x, 3.4, -7); const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), GOLD); dome.position.set(x, 5.65, -7); dome.castShadow = true;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(.12, .7, 12), GOLD); sp.position.set(x, 6.95, -7); const flag = new THREE.Mesh(new THREE.PlaneGeometry(.5, .3), mat(0xff8a2a, { side: THREE.DoubleSide })); flag.position.set(x + .25, 7.2, -7); add('gate', tw, dome, sp, flag); sets['flag' + x] = flag; }
    const gate = new THREE.Mesh(new THREE.TorusGeometry(1.8, .3, 16, 48, Math.PI), GOLD); gate.position.set(0, 3.2, -6.5); const big = new THREE.Mesh(new THREE.SphereGeometry(2.2, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), GOLD); big.position.set(0, 4.6, -9);
    add('gate', gate, big); const sea = new THREE.Mesh(new THREE.PlaneGeometry(200, 60), mat(0x3a8ad8, { roughness: .2, metalness: .1 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -.05, -40); add('gate', sea); }
  // the village: the hut, a pot, a tree, and (for the miracle) a little golden palace in its place
  { const earth = mat(0x8a7a4a, { roughness: .95 }), mud = mat(0xc99a62, { roughness: .9 }), straw = mat(0xb98a3e, { roughness: .95 });
    const ground = rbox(60, .3, 60, .1, earth); ground.position.set(0, -.15, -10); add('village', ground);
    const hut = new THREE.Group(); const wall = cyl(1.25, 1.3, 1.5, mud, 32); wall.position.y = .75; const door = rbox(.6, 1, .1, .1, mat(0x3a2414)); door.position.set(0, .5, 1.27);
    hut.add(wall, door); for (let i = 0; i < 3; i++) { const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75 - i * .45, .55, 32), straw); roof.position.y = 1.7 + i * .38; roof.castShadow = true; hut.add(roof); }
    const pot = sph(.22, mat(0xa0522d, { roughness: .7 }), 20); pot.scale.y = .85; pot.position.set(1.3, .2, 1.1); hut.add(pot); hut.position.set(-.6, 0, -2.2); add('village', hut); sets.hut = hut;
    const mini = new THREE.Group(); const body = rbox(2.8, 1.8, 2.2, .2, mat(0xfaf0dc)); body.position.y = .9; const dome = new THREE.Mesh(new THREE.SphereGeometry(.85, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), GOLD); dome.position.y = 1.8;
    const d2 = dome.clone(); d2.scale.setScalar(.45); d2.position.set(-1.1, 1.8, .6); const d3 = d2.clone(); d3.position.x = 1.1; const md = rbox(.7, 1.1, .1, .3, GOLD); md.position.set(0, .55, 1.12);
    mini.add(body, dome, d2, d3, md); mini.position.copy(hut.position); add('village', mini); sets.mini = mini;
    for (const [x, z, s] of [[3.2, -4, 1.2], [-3.8, -5, 1], [4.6, -9, 1.4]]) { const tr = new THREE.Group(); const tk = cyl(.12, .18, 1.4 * s, mat(0x6a4a2a), 12); tk.position.y = .7 * s;
      tr.add(tk); [[0, 1.8, 0, .8], [.4, 1.5, .2, .55], [-.4, 1.55, -.1, .6]].forEach(([a, b, c, r]) => { const l = sph(r * s, mat(0x4f8a3a, { roughness: .8 }), 20); l.position.set(a * s, b * s, c * s); tr.add(l); }); tr.position.set(x, 0, z); add('village', tr); }
    const path = rbox(1.4, .02, 40, .01, mat(0xb8a070, { roughness: .95 })); path.position.set(1.8, .01, -12); add('village', path);
    const farPal = new THREE.Group(); [[0, 2.2, 1.5], [-1.6, 1.4, .9], [1.6, 1.4, .9]].forEach(([x, h, r]) => { const b = cyl(r * .55, r * .6, h, mat(0xfaf0dc), 20); b.position.set(x, h / 2, 0); const d = new THREE.Mesh(new THREE.SphereGeometry(r * .6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), GOLD); d.position.set(x, h, 0); farPal.add(b, d); });
    const fglow = sprite(0xffd27a, 9, .55); fglow.position.y = 2; farPal.add(fglow); farPal.position.set(6, 0, -34); farPal.scale.setScalar(2.2); add('village', farPal); sets.farPal = farPal; }
  // the ashram tree of their childhood
  { const grass = rbox(40, .3, 40, .1, mat(0x8ab84a, { roughness: .9 })); grass.position.set(0, -.15, -6); add('ashram', grass);
    const tr = new THREE.Group(); const tk = cyl(.35, .5, 2.6, mat(0x7a5634), 16); tk.position.y = 1.3; tr.add(tk);
    [[0, 3.2, 0, 1.6], [1.2, 2.8, .3, 1.1], [-1.2, 2.9, -.2, 1.2], [.3, 3.6, -.8, 1.1]].forEach(([a, b, c, r]) => { const l = sph(r, mat(0x5aa04a, { roughness: .8 }), 24); l.position.set(a, b, c); tr.add(l); }); tr.position.set(-1.2, 0, -2.2); add('ashram', tr);
    const stone = rbox(1.6, .32, .6, .14, mat(0xb8aa94)); stone.position.set(0, .16, -.6); add('ashram', stone); }
  // the sunset terrace
  { const stone = mat(0xf2e0c4, { roughness: .6 }); const fl = rbox(12, .3, 8, .1, stone); fl.position.set(0, -.15, -1); add('terrace', fl);
    const rail = rbox(8, .12, .3, .05, stone); rail.position.set(0, .82, -3.2); add('terrace', rail); for (let i = -12; i <= 12; i++) { const b = cyl(.06, .08, .76, stone, 12); b.position.set(i * .32, .38, -3.2); add('terrace', b); }
    const ledge = rbox(3, .5, .7, .12, stone); ledge.position.set(0, .25, -1.6); add('terrace', ledge);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(300, 120), mat(0x6a4a8a, { roughness: .15, metalness: .2 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -4, -60); add('terrace', sea);
    const sunM = sph(6, glowM(0xffd27a), 40); sunM.position.set(0, 4, -110); const sg = sprite(0xffb050, 60, .7); sg.position.copy(sunM.position); add('terrace', sunM, sg); sets.sun = sunM; }
  // floating golden sparkles and petals (deterministic)
  const SPK = new THREE.Group(); scene.add(SPK); const sparks = [...Array(60)].map((_, i) => { const s = sprite(i % 4 ? 0xffd27a : 0xffffff, .12, .9); SPK.add(s); return s; });
  const petals = [...Array(26)].map((_, i) => { const p = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 6), mat(i % 3 ? 0xff8aa8 : 0xffb04a, { roughness: .6 })); p.scale.set(1, .3, .7); scene.add(p); return p; });
  function sparkles(t, cx, cy, cz, spread, k, rise = .4) { SPK.visible = k > 0; if (!SPK.visible) return; const R = rng(9);
    sparks.forEach((s, i) => { const a = R() * 6.283, r = R() * spread, ph = (t * (.3 + R() * .4) + R()) % 1; s.position.set(cx + Math.cos(a) * r, cy + ph * spread * rise * 3 - spread * .3, cz + Math.sin(a) * r * .6);
      s.material.opacity = k * Math.sin(ph * Math.PI) * .9; const sz = (.06 + R() * .12) * (1 + .3 * Math.sin(t * 9 + i)); s.scale.set(sz, sz, 1); }); }
  function petalFall(t, k, cx = 0, cz = -1, w = 5, top = 5) { const R = rng(21);
    petals.forEach((p, i) => { p.visible = k > 0; if (!k) return; const x0 = cx + (R() - .5) * w, z0 = cz + (R() - .5) * 3, sp = .5 + R() * .5, ph = (t * sp * .25 + R()) % 1;
      p.position.set(x0 + Math.sin(t * 1.3 + i) * .3, top - ph * (top + .2), z0); p.rotation.set(t * 2 + i, t * 1.5, i); }); }

  // ───────── cameras
  function cam(px, py, pz, tx, ty, tz, fov = 40) { camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); camera.fov = fov; camera.updateProjectionMatrix(); }
  function show(...names) { for (const k of ['hall', 'gate', 'village', 'ashram', 'terrace']) if (sets[k]) sets[k].visible = names.includes(k); }
  function light(mode) {
    const M = { hall: [0xffe2b8, 2.0, 0xffe7c4, 0x6a3a2a, 1.0, SKY.hall, 0x7a4a2a, .03], gate: [0xfff0d8, 2.6, 0xcfe8ff, 0xc8a070, 1.2, SKY.day, 0xd8ecff, .012],
      dusk: [0xffb88a, 1.4, 0x9aa8ff, 0x5a4030, .9, SKY.dusk, 0x5a5a8a, .03], dawn: [0xffd2a0, 2.2, 0xffe2c0, 0x8a6a40, 1.15, SKY.dawn, 0xffd8b0, .018],
      dream: [0xffe0b0, 2.0, 0xfff0d0, 0xa08050, 1.3, SKY.dream, 0xffe6c0, .045], sunset: [0xffa060, 2.0, 0xffb0c8, 0x6a3a5a, 1.0, SKY.sunset, 0xd88a8a, .012] }[mode];
    sun.color.set(M[0]); sun.intensity = M[1]; hemi.color.set(M[2]); hemi.groundColor.set(M[3]); hemi.intensity = M[4]; scene.background = M[5]; scene.fog = new THREE.FogExp2(M[6], M[7]);
  }
  const hideAll = () => { CAST.forEach(C => pose(C, { show: false }, 0)); bundle.visible = opened.visible = false; sets.washBowl.visible = false; petalFall(0, 0); sparkles(0, 0, 0, 0, 1, 0); divine.intensity = 0; fill.intensity = 0; };
  const NAMASTE = { aL: [1.05, -.42, 1.85], aR: [1.05, -.42, 1.85] };
  const SIT = { hip: -.12, lL: [1.5, 1.45], lR: [1.5, 1.45] };
  const KNEEL = { hip: -.3, lL: [.05, 1.55], lR: [.05, 1.55] };

  // ───────── shots
  const shots = {
    hook(t, u) { show('hall'); light('hall'); sun.position.set(3, 9, 4); fill.position.set(0, 2.2, -2.5); fill.intensity = 4;
      const bow = win(t, B.bow, B.bow + 1.6);
      pose(SU, { ...SIT, x: 0, z: -3.7, y: .45, ry: 0, aL: [.5, .1, .6], aR: [.5, .1, .6], nod: .15, face: { eyes: 'wide', mouth: 'awe', brows: 'up', blush: .6 } }, t);
      pose(KR, { ...KNEEL, x: 0, z: -2.5, ry: Math.PI, lean: lerp(.1, .75, bow), nod: lerp(0, .3, bow), ...NAMASTE, face: { eyes: bow > .5 ? 'closed' : 'open', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      petalFall(t, 1, 0, -3, 4, 5); sparkles(t, 0, 1.2, -3, 1.4, .8);
      cam(lerp(3.6, 2.3, eo(u)), lerp(2.8, 1.5, eo(u)), lerp(.4, -1.5, eo(u)), 0, lerp(1.2, 1.0, u), -3.1, lerp(46, 40, u)); },
    child(t, u) { show('ashram'); light('dream'); sun.position.set(-4, 8, 5);
      const laugh = Math.abs(Math.sin(t * 6)) * .03;
      pose(KK, { ...SIT, x: -.32, z: -.6, y: .32 * .62 + laugh, ry: .4, tiltZ: Math.sin(t * 3) * .08, aL: [.4, .2, .8], aR: [1.2, .3, .5], face: { eyes: 'happy', mouth: 'joy', brows: 'joy', blush: .7 } }, t);
      pose(SK, { ...SIT, x: .32, z: -.6, y: .32 * .62 + laugh * .8, ry: -.4, tiltZ: -Math.sin(t * 3 + 1) * .08, aL: [1.2, .3, .5], aR: [.4, .2, .8], face: { eyes: 'happy', mouth: 'joy', brows: 'joy', blush: .7 } }, t);
      petalFall(t, 1, 0, -1, 4, 4); sparkles(t, 0, 1, -1, 2, .5);
      cam(lerp(-1.6, -.6, u), 1.0, lerp(2.6, 2.2, u), 0, .55, -.6, 36); },
    king(t, u) { show('hall'); light('hall'); sun.position.set(-3, 9, 4); fill.position.set(0, 2, -2.6); fill.intensity = 5;
      pose(KR, { ...SIT, x: 0, z: -3.7, y: .45, ry: 0, aL: [.7, .1, .8], aR: [.9, .15, 1.3], nod: -.05, face: { eyes: 'open', mouth: 'smile', brows: 'neutral', blush: .4 } }, t);
      sparkles(t, 0, 1.6, -3.7, 1.3, .6);
      cam(lerp(0, .3, u), lerp(.5, .8, u), lerp(1.6, .2, eo(u)), 0, 1.5, -3.8, 42); },
    pauper(t, u) { show('village'); light('dusk'); sun.position.set(-6, 5, 3); fill.position.set(1.2, 1.6, 1.6); fill.intensity = 3; sets.hut.visible = true; sets.hut.scale.setScalar(1); sets.mini.visible = false;
      pose(SU, { ...SIT, x: .3, z: -.5, y: 0, hip: -.42, lL: [1.4, 2.2], lR: [1.3, 2.3], ry: .2, lean: .3, nod: .35, aL: [.9, .1, 1.2], aR: [.9, .1, 1.2], face: { eyes: 'down', mouth: 'sad', brows: 'sad', blush: .2 } }, t);
      cam(lerp(2.6, 2.0, u), 1.1, lerp(3.4, 2.6, u), .1, .7, -.8, 40); },
    wife(t, u) { show('village'); light('dusk'); sun.position.set(-6, 5, 3); fill.position.set(-.4, 1.8, 1.8); fill.intensity = 3; sets.hut.visible = true; sets.mini.visible = false;
      const pt = win(t, B.point, B.point + .5);
      pose(SU, { ...SIT, x: .3, z: -.5, y: 0, hip: -.42, lL: [1.4, 2.2], lR: [1.3, 2.3], ry: lerp(.2, -.6, pt), lean: .2, nod: lerp(.3, -.15, pt), aL: [.9, .1, 1.2], aR: [.9, .1, 1.2], face: { eyes: pt > .5 ? 'wide' : 'down', mouth: pt > .5 ? 'o' : 'sad', brows: pt > .5 ? 'up' : 'sad' } }, t);
      pose(WI, { x: -.5, z: -.2, ry: lerp(.9, .3, pt), aR: [lerp(.2, 1.6, pt), lerp(.1, .5, pt), .1], aL: [.6, .1, 1.6], nod: -.05, face: { eyes: 'open', mouth: 'smile', brows: 'up', blush: .5 } }, t);
      cam(lerp(-1.2, -1.8, u), 1.3, lerp(3.4, 3.0, u), lerp(.2, 2.2, pt), lerp(.8, 1.4, pt), lerp(-.6, -8, pt), 40); },
    journey(t, u) { show('village'); light('dawn'); sun.position.set(6, 6, -10); sets.hut.visible = false; sets.mini.visible = false;
      const z = lerp(4, -2, u), close = win(t, B.bundle, B.bundle + .4) * (1 - win(t, B.bundle + 2.4, B.bundle + 2.8));
      pose(SU, { x: 1.8, z, ry: Math.PI, walk: .8, wph: t * 7, keepArms: true, aL: [.75, -.2, 1.5], aR: [.75, -.2, 1.5], nod: .1, face: { eyes: 'open', mouth: 'flat', brows: 'sad', blush: .4 } }, t);
      bundle.visible = true; const hp = handPos(SU, 1), hp2 = handPos(SU, 0); bundle.position.copy(hp).add(hp2).multiplyScalar(.5).add(V3(0, .02, -.04));
      sets.farPal.scale.setScalar(lerp(2.2, 2.8, u));
      if (close > 0) cam(lerp(2.8, 2.2, close), lerp(1.5, 1.2, close), z - lerp(3.4, 1.75, close), lerp(1.2, 1.8, close), lerp(1.4, 1.1, close), z, 40);
      else cam(2.8, 1.5, z - 3.4, 1.2, 1.4, z + 6, 44); },
    meet(t, u) { show('gate'); light('gate'); sun.position.set(5, 10, 6);
      const run = win(t, B.run0, B.run1), hug = win(t, B.hug - .1, B.hug + .3);
      const kz = lerp(-5, -.9, run), ky = lerp(1.2, 0, run);
      pose(SU, { x: 0, z: 0, ry: Math.PI, aL: [lerp(.7, 1.2, hug), lerp(-.2, .2, hug), lerp(1.5, .9, hug)], aR: [lerp(.7, 1.2, hug), lerp(-.2, .2, hug), lerp(1.5, .9, hug)], face: { eyes: hug > .5 ? 'closed' : 'wide', mouth: hug > .5 ? 'smile' : 'o', brows: 'up', blush: .7, tear: hug > .5 } }, t);
      const running = run > 0 && run < 1;
      pose(KR, { x: 0, z: kz, y: ky, ry: 0, walk: running ? 1.3 : 0, wph: t * 11, lean: running ? .2 : 0, aL: hug > 0 ? [1.25, .25, .9] : t < B.see ? [.1, .1, .2] : [1.6, .5, .2], aR: hug > 0 ? [1.25, .25, .9] : t < B.see ? [.1, .1, .2] : [1.6, .5, .2],
        face: { eyes: hug > .5 ? 'closed' : t > B.see ? 'wide' : 'open', mouth: t > B.see ? 'joy' : 'smile', brows: 'joy', blush: .6 } }, t);
      if (hug > 0) { sparkles(t, 0, 1.2, -.5, 1.2, hug); divine.position.set(0, 1.4, -.3); divine.intensity = 2.5 * hug; petalFall(t, hug, 0, -.5, 3, 4); }
      bundle.visible = true; bundle.position.copy(handPos(SU, 1)).add(V3(0, 0, -.06));
      const w = hug; cam(lerp(.75, 2.6, w), lerp(1.75, 1.55, w), lerp(2.7, .9, w), lerp(-.1, 0, w), lerp(1.3, 1.2, w), lerp(-3, -.5, w), 42); },
    feet(t, u) { show('hall'); light('hall'); sun.position.set(3, 9, 4); fill.position.set(0, 1.6, -2.4); fill.intensity = 5;
      pose(SU, { ...SIT, x: 0, z: -3.7, y: .45, ry: 0, aL: [.4, .1, .5], aR: [.9, .1, 1.9], nod: .35, face: { eyes: 'down', mouth: 'flat', brows: 'sad', blush: .8, tear: true } }, t);
      const sc = Math.sin(t * 4) * .12;
      pose(KR, { ...KNEEL, x: 0, z: -2.55, ry: Math.PI, lean: .8, nod: .35, aL: [1.1 + sc, .15, .3], aR: [1.1 - sc, .15, .3], face: { eyes: 'down', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      sets.washBowl.visible = true; sets.washBowl.position.set(0, .07, -2.95);
      sparkles(t, 0, .4, -3, .5, .45, .6); divine.position.set(0, 1.2, -3); divine.intensity = 1.2; fill.intensity = 2.5;
      cam(lerp(3.2, 2.9, u), lerp(1.45, 1.3, u), lerp(-2.0, -2.2, u), 0, .85, -3.15, 40); },
    poha(t, u) { show('hall'); light('hall'); sun.position.set(3, 9, 4); fill.position.set(0, 1.6, -2.4); fill.intensity = 4;
      const e = win(t, B.eat, B.eat + .5) * (1 - win(t, B.eat + 1.2, B.eat + 1.6));
      pose(SU, { ...SIT, x: -.5, z: -3.6, y: .45, ry: .5, aL: [.5, .1, .6], aR: [.5, .1, .6], face: { eyes: 'wide', mouth: 'o', brows: 'up', blush: .7 } }, t);
      pose(KR, { ...SIT, x: .55, z: -3.6, y: .45, ry: -.5, aL: [.95, .1, 1.2], aR: [lerp(.9, 1.5, e), .05, lerp(1.1, 2.35, e)], nod: lerp(0, -.1, e), face: { eyes: e > .3 ? 'happy' : 'open', mouth: e > .3 ? 'joy' : 'grin', brows: 'joy', blush: .7 } }, t);
      opened.visible = true; opened.position.copy(handPos(KR, 0)).add(V3(-.05, -.03, .06)); fill.intensity = 2;
      sparkles(t, .55, 1.4, -3.5, .6, .5);
      cam(lerp(0, .25, u), 1.65, lerp(.1, -.3, u), 0, 1.4, -3.6, 42); },
    shy(t, u) { show('hall'); light('hall'); sun.position.set(3, 9, 4); fill.position.set(0, 1.6, -2.4); fill.intensity = 4;
      const fid = Math.sin(t * 5) * .15;
      pose(SU, { ...SIT, x: -.5, z: -3.6, y: .45, ry: .3, nod: .45, aL: [.9, -.35, 1.4 + fid], aR: [.9, -.35, 1.4 - fid], face: { eyes: 'down', mouth: 'flat', brows: 'sad', blush: 1 } }, t);
      pose(KR, { ...SIT, x: .55, z: -3.6, y: .45, ry: -.6, nod: -.05, tiltZ: .12, aL: [.6, .1, .7], aR: [.6, .1, .7], face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .5 } }, t);
      cam(lerp(-.6, -.4, u), 1.75, lerp(-.5, -.8, u), -.15, 1.5, -3.6, 40); },
    home(t, u) { show('village'); light(t > B.miracle ? 'dawn' : 'dusk'); sun.position.set(-6, 6, 3);
      const m = win(t, B.miracle, B.miracle + 1.2), walk = 1 - win(t, B.arrive - .4, B.arrive);
      sets.hut.visible = m < .55; sets.hut.scale.setScalar(Math.max(.001, 1 - m * 1.8)); sets.mini.visible = m > .45; sets.mini.scale.setScalar(back(clamp((m - .45) / .55)));
      pose(SU, { x: lerp(1.8, 1.4, win(t, SHOT.home.start, B.arrive)), z: lerp(5.5, 1.6, win(t, SHOT.home.start, B.arrive)), ry: Math.PI + .3, walk: .8 * walk, wph: t * 7,
        ...(m > .2 ? { aL: [1.6, .5, .3], aR: [1.6, .5, .3] } : {}), face: { eyes: m > .2 ? 'wide' : 'open', mouth: m > .2 ? 'joy' : 'flat', brows: 'up', blush: .6, tear: m > .7 } }, t);
      pose(WI, { show: m > .8, x: -.6, z: -.8, ry: .2, aR: [2.6, .3, .2], aL: [.5, .1, 1.5], face: { eyes: 'happy', mouth: 'joy', brows: 'joy', blush: .7 } }, t);
      if (m > 0) { sparkles(t, -.6, 1.2, -2.2, 2.2 * m, Math.min(1, m * 2)); divine.position.set(-.6, 2, -1.2); divine.intensity = 10 * Math.sin(m * Math.PI) + 3 * m; }
      cam(lerp(3.4, 3.0, u), lerp(1.5, 2.2, m), lerp(6.5, 5.4, u), lerp(1.2, -.4, win(t, B.arrive - 1, B.miracle)), lerp(1.2, 1.5, m), lerp(1.2, -2.2, win(t, B.arrive - 1, B.miracle)), 44); },
    sunset(t, u) { show('terrace'); light('sunset'); sun.position.set(0, 5, -12);
      const pb = win(t, B.pullback, B.pullback + 3);
      pose(KR, { ...SIT, x: -.42, z: -1.6, y: .5, ry: Math.PI + .25, aL: [1.3, .55, 1.75], aR: [1.25, .05, 1.85], nod: .05, turn: -.35, flute: 'play', face: { eyes: 'closed', mouth: 'flat', brows: 'joy', blush: .5 } }, t);
      pose(SU, { ...SIT, x: .42, z: -1.6, y: .5, ry: Math.PI - .2, aL: [.6, .1, .7], aR: [.6, .1, .7], tiltZ: -.12, face: { eyes: 'happy', mouth: 'smile', brows: 'joy', blush: .6 } }, t);
      sparkles(t, 0, 1.2, -2, 3, .6); sets.sun.position.y = lerp(4.5, 2.5, u);
      fill.position.set(.4, 1.6, -3.0); fill.intensity = t < B.pullback ? 3 : 0;
      if (t < B.pullback) cam(lerp(.9, .6, u), 1.55, lerp(-4.6, -4.3, u), 0, 1.3, -1.6, 40); else cam(0, lerp(2.2, 2.8, pb), lerp(3.6, 5.2, pb), 0, 1.6, -6, lerp(42, 46, pb)); },
    end(t, u) { show('terrace'); light('sunset'); sun.position.set(0, 5, -12); sets.sun.position.y = 2.3;
      pose(KR, { ...SIT, x: -.42, z: -1.6, y: .5, ry: Math.PI + .25, aL: [1.3, .55, 1.75], aR: [1.25, .05, 1.85], turn: -.35, flute: 'play', face: { eyes: 'closed', mouth: 'flat' } }, t);
      pose(SU, { ...SIT, x: .42, z: -1.6, y: .5, ry: Math.PI - .2, tiltZ: -.12, face: { eyes: 'happy', mouth: 'smile' } }, t);
      sparkles(t, 0, 2.2, -3, 4, .7); cam(0, 2.6 + u * .4, 4.8 + u * .8, 0, 1.6 + u * .6, -6, 46); },
  };

  function render(t) {
    const sh = TL.shots.find(s => t >= s.start && t < s.end) || TL.shots[TL.shots.length - 1];
    hideAll(); shots[sh.id](t, clamp((t - sh.start) / (sh.end - sh.start)));
    composer.render();
    // overlay: a soft warm dip on every cut, a golden flash on the hug and the miracle, a light vignette
    ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, W, H);
    const cut = [...TL.shots.map(s => s.start), B.pullback].reduce((a, c) => c > 0 ? Math.max(a, 1 - Math.abs(t - c) / .22) : a, 0);
    if (cut > 0) { ox.fillStyle = `rgba(255,236,205,${cut * .85})`; ox.fillRect(0, 0, W, H); }
    for (const [b, k] of [[B.hug, .3], [B.miracle, .6]]) if (t > b && t < b + .6) { ox.fillStyle = `rgba(255,226,150,${k * (1 - (t - b) / .6)})`; ox.fillRect(0, 0, W, H); }
    const vg = ox.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .45, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,8,0,.35)'); ox.fillStyle = vg; ox.fillRect(0, 0, W, H);
  }
  return { render };
}
