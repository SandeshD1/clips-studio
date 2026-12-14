// "The Last Human on Earth", soft-3D version: a three.js world drawn from absolute time t alone.
// Rounded clay-like forms, matte materials, soft shadows and haze, glowing neon accents.
// Story, beats and Alex's poses come from window.TL and window.Shared (assets/shared2d.js); the lab screen shows the
// flat version's screen graphics as a live texture. createWorld(canvas, overlay) returns { render(t) }.
import * as THREE from './vendor/three.module.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

export function createWorld(canvas, overlay) {
  const W = 1080, H = 1920, Sh = window.Shared, B = window.TL.beats;
  Sh.init();
  const L = Sh.lines(), { track, win, clamp, lerp, eo } = Sh;
  const K = 1.8 / 380;                                                     // 2D pixels → metres (Alex is 1.8 m)
  const X = x2 => (x2 - 430) * K, Y = y2 => (Sh.GROUND - y2) * K;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(38, W / H, .1, 400);
  const ox = overlay.getContext('2d');

  // ───────── helpers
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .62, metalness: 0, ...o });
  const glowMat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
  const rbox = (w, h, d, r, m) => { const g = new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)); const me = new THREE.Mesh(g, m); me.castShadow = me.receiveShadow = true; return me; };
  const sph = (r, m, seg = 32) => { const me = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * .75)), m); me.castShadow = me.receiveShadow = true; return me; };
  const rng = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  function gradTex(stops) { const c = document.createElement('canvas'); c.width = 4; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
    stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
  const GLOW = glowTex();
  const glow = (color, size, op = .8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.scale.set(size, size, 1); return s; };
  const SKY = { night: gradTex([[0, '#070c26'], [.55, '#1a2a6e'], [1, '#3a3f9a']]), red: gradTex([[0, '#2a0208'], [.6, '#8a0e1c'], [1, '#e2403a']]),
    lab: gradTex([[0, '#0a1030'], [1, '#1c2450']]), labRed: gradTex([[0, '#2a050c'], [1, '#4a0c18']]), space: gradTex([[0, '#01020a'], [1, '#0a1030']]) };

  // ───────── lights (soft: hemisphere fill + one shadowing key + coloured practicals)
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0x9ab8ff, 0x1a1030, 1.1); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xdfe8ff, 1.6); key.position.set(4, 9, 7); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -.0005;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: .5, far: 40 }); scene.add(key, key.target);
  const neonA = new THREE.PointLight(0x38e8ff, 6, 14, 1.6), neonB = new THREE.PointLight(0xff3df2, 3, 12, 1.6); scene.add(neonA, neonB);

  // ───────── Alex: soft clay stick figure (white body, dark face)
  const clay = mat(0xf2f4fb, { roughness: .5 }), dark = mat(0x161a2a, { roughness: .4 });
  const LIMB_R = .052;
  const alex = new THREE.Group(); scene.add(alex);
  const bones = ['hip-sh', 'sh-head', 'sh-elB', 'elB-hB', 'sh-elF', 'elF-hF', 'hip-knB', 'knB-fB', 'hip-knF', 'knF-fF'].map(n => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(LIMB_R, LIMB_R, 1, 20), clay); m.castShadow = true; alex.add(m); return [n, m]; });
  const joints = ['hip', 'sh', 'elB', 'hB', 'elF', 'hF', 'knB', 'fB', 'knF', 'fF'].map(n => { const m = sph(LIMB_R * (n[0] === 'h' && n.length === 2 ? 1.5 : 1.02), clay, 16); alex.add(m); return [n, m]; });
  const head = sph(.17, clay, 40); alex.add(head);
  const eyes = [0, 1].map(() => { const m = sph(.03, dark, 16); alex.add(m); return m; });
  const brows = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.012, .06, 4, 8), dark); m.rotation.z = Math.PI / 2; alex.add(m); return m; });
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(.04, .011, 10, 24, Math.PI), dark); alex.add(mouth);
  const mouthO = new THREE.Mesh(new THREE.TorusGeometry(.03, .011, 10, 24), dark); alex.add(mouthO);
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function poseAlex(t, P, z = 0) {
    const J = Sh.place(P, 380);                                            // 2D joints (pixels, y down, ground = P.gy)
    const p3 = k => new THREE.Vector3(X(J[k][0]), Y(J[k][1]), z);
    const pts = {}; for (const k of ['hip', 'sh', 'head', 'elB', 'hB', 'elF', 'hF', 'knB', 'fB', 'knF', 'fF']) pts[k] = p3(k);
    pts.hip.z += .0; pts.elB.z -= .06; pts.hB.z -= .06; pts.knB.z -= .06; pts.fB.z -= .06; pts.elF.z += .06; pts.hF.z += .06; pts.knF.z += .06; pts.fF.z += .06;
    for (const [n, m] of joints) m.position.copy(pts[n]);
    const headR = J.R * K, hc = pts.head;
    const neckTop = new THREE.Vector3().copy(hc).sub(new THREE.Vector3(J.up[0], -J.up[1], 0).normalize().multiplyScalar(headR * .8));
    for (const [n, m] of bones) {
      const [a, b] = n.split('-'); tmpA.copy(pts[a]); tmpB.copy(b === 'head' ? neckTop : pts[b]);
      const len = tmpA.distanceTo(tmpB); m.position.copy(tmpA).add(tmpB).multiplyScalar(.5); m.scale.set(1, Math.max(.001, len), 1);
      m.quaternion.setFromUnitVectors(UP, tmpB.clone().sub(tmpA).normalize());
    }
    head.position.copy(hc); head.scale.setScalar(headR / .17);
    // face on the camera side of the head, shifted toward where the body faces
    const up = new THREE.Vector3(J.up[0], -J.up[1], 0).normalize(), side = new THREE.Vector3(up.y * J.f, -up.x * J.f, 0), fwd = new THREE.Vector3(0, 0, 1);
    const onHead = (s, u, f) => new THREE.Vector3().copy(hc).addScaledVector(side, s * headR).addScaledVector(up, u * headR).addScaledVector(fwd, f * headR);
    const F = P.face || {}, e = F.eyes || 'open', mo = F.mouth || 'flat';
    const blink = e === 'open' && (t * 10 % 37) < .9, shut = blink || e === 'closed' || e === 'sleepy';
    eyes.forEach((m, i) => { m.position.copy(onHead(i ? .42 : .02, .18, .9)); const big = e === 'shock' ? 1.6 : 1;
      m.scale.set(big, shut ? .25 : (e === 'happy' ? .45 : big), .6); m.quaternion.setFromUnitVectors(UP, up); });
    brows.forEach((m, i) => { const show = e === 'determined' || e === 'angry'; m.visible = show; if (!show) return;
      m.position.copy(onHead(i ? .44 : .0, .48, .86)); m.rotation.set(0, 0, Math.atan2(up.y, up.x) - Math.PI / 2 + Math.PI / 2 + (i ? -.35 : .35) * J.f); });
    const talk = mo === 'talk' ? .5 + .6 * Math.abs(Math.sin(t * 17)) : 0;
    mouth.visible = ['smile', 'grin', 'frown', 'flat', 'wobble'].includes(mo); mouthO.visible = !mouth.visible;
    const mp = onHead(.24, -.38, .9); mouth.position.copy(mp); mouthO.position.copy(mp);
    const ang = Math.atan2(up.y, up.x) - Math.PI / 2;
    mouth.rotation.set(0, 0, ang + (mo === 'frown' ? 0 : Math.PI)); mouth.scale.set(mo === 'grin' ? 1.3 : 1, mo === 'flat' || mo === 'wobble' ? .25 : 1, 1);
    mouthO.rotation.set(0, 0, ang); mouthO.scale.set(mo === 'talk' ? 1.1 : .9, mo === 'talk' ? talk * 1.2 + .3 : mo === 'o' ? 1.2 : 1, 1);
    return pts;
  }

  // ───────── the city (rounded towers, glowing windows, haze)
  const city = new THREE.Group(); scene.add(city);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat(0x0d1330, { roughness: .7 })); street.rotation.x = -Math.PI / 2; street.receiveShadow = true; city.add(street);
  const laneMat = glowMat(0x38e8ff, { transparent: true, opacity: .55 });
  for (let i = -20; i < 20; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.2, .01, .08), laneMat); l.position.set(i * 2.2, .01, 2.2); city.add(l); }
  const towerMats = [0x1c2a66, 0x27347a, 0x302a74, 0x1a3a7a].map(c => mat(c, { roughness: .75 })), towerMatsRed = [0x3a0a14, 0x4a0e1a, 0x2a0610].map(c => mat(c, { roughness: .75 }));
  const towers = [], winGeo = new RoundedBoxGeometry(.32, .42, .06, 2, .05);
  const winCyan = glowMat(0x5ff0ff), winPink = glowMat(0xff5af2), winRed = glowMat(0xff3a3a), winOrange = glowMat(0xff9a5a);
  { const R = rng(7);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
      const w = 2.2 + R() * 2.4, h = 5 + R() * (row === 2 ? 26 : 16), d = 2.5 + R() * 2, x = -14 + i * 3.6 + (row % 2) * 1.6 + R(), z = -6 - row * 8 - R() * 2;
      const tw = rbox(w, h, d, .55, towerMats[(i + row) % 4]); tw.position.set(x, h / 2, z); city.add(tw);
      const wins = new THREE.InstancedMesh(winGeo, winCyan, 200), winsP = new THREE.InstancedMesh(winGeo, winPink, 80); let n = 0, np = 0; const m4 = new THREE.Matrix4();
      for (let yy = 1; yy < h - .6; yy += .8) for (let xx = -w / 2 + .45; xx < w / 2 - .3; xx += .55) { if (R() > .42) continue;
        m4.makeTranslation(x + xx, yy, z + d / 2 + .02); if (R() < .22 && np < 80) winsP.setMatrixAt(np++, m4); else if (n < 200) wins.setMatrixAt(n++, m4); }
      wins.count = n; winsP.count = np; city.add(wins, winsP); towers.push({ tw, wins, winsP, i, row });
      if (R() < .45) { const sign = rbox(w * .7, .35, .12, .12, R() < .5 ? winCyan : winPink); sign.position.set(x, h * .7, z + d / 2 + .1); sign.castShadow = false; city.add(sign); }
    }
  }
  const cars = [...Array(9)].map((_, i) => { const g = new THREE.Group(); const body = sph(.5, mat(i % 3 ? 0xdfe6ff : 0x8fa2d8, { roughness: .3 }), 24); body.scale.set(1.6, .45, .7); g.add(body);
    const tail = glowMat(i % 2 ? 0xff5af2 : 0x5ff0ff); const tl = sph(.12, tail, 12); tl.position.set(-.75, 0, 0); g.add(tl, glow(i % 2 ? 0xff5af2 : 0x5ff0ff, 2.2, .9));
    g.children[g.children.length - 1].position.set(-.8, 0, 0); city.add(g); return g; });
  const robot = new THREE.Group(); { const m = mat(0xb8c6e6, { roughness: .4 }), d2 = mat(0x2a3352);
    const body = rbox(.7, .9, .5, .2, m); body.position.y = 1.45; const hd = rbox(.55, .45, .45, .18, d2); hd.position.y = 2.2;
    const visor = rbox(.38, .1, .05, .04, glowMat(0xff3a4a)); visor.position.set(0, 2.22, .24); const vg = glow(0xff3a4a, 1, .8); vg.position.set(0, 2.22, .3);
    const legs = [-.2, .2].map(x => { const l = rbox(.18, .95, .2, .08, d2); l.position.set(x, .5, 0); return l; });
    robot.add(body, hd, visor, vg, ...legs); robot.userData.legs = legs; city.add(robot); }
  // the AI's eye on a billboard, and an empty bench with a left-behind hat
  const billC = document.createElement('canvas'); billC.width = 512; billC.height = 512; const billX = billC.getContext('2d'), billT = new THREE.CanvasTexture(billC); billT.colorSpace = THREE.SRGBColorSpace;
  const bill = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ map: billT, transparent: true, toneMapped: false })); bill.position.set(-5.5, 11, -5.2); city.add(bill);
  const bench = new THREE.Group(); { const m = mat(0x6d7fa3); const seat = rbox(2, .14, .6, .06, m); seat.position.y = .55; const back = rbox(2, .5, .1, .05, m); back.position.set(0, .9, -.27);
    const legs = [-.85, .85].map(x => { const l = rbox(.1, .55, .5, .04, m); l.position.set(x, .27, 0); return l; });
    const hat = new THREE.Group(); const brim = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .03, 28), mat(0x9aa6bd)); const crown = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, .2, 24), mat(0x9aa6bd));
    crown.position.y = .11; hat.add(brim, crown); hat.position.set(.3, .65, 0); hat.traverse(o => { o.castShadow = true; });
    bench.add(seat, back, ...legs, hat); bench.position.set(-1.4, 0, 1.2); city.add(bench); }
  // the invaders over the red city
  const bigShips = [[-4.5, 15, -3, 1.4, 0], [5, 19, -9, 1.2, .3], [1, 11.5, 0, 1.8, .1]].map(([x, y, z, s, d]) => {
    const g = new THREE.Group(); const hull = sph(3, mat(0x14060c, { roughness: .45 }), 40); hull.scale.set(1.9, .38, 1.9); const dome = sph(1.6, mat(0x2a0a14), 32); dome.position.y = .7; dome.scale.set(1, .6, 1);
    g.add(hull, dome); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, l = sph(.22, glowMat(0xff3a3a), 10); l.position.set(Math.cos(a) * 5.4, -.2, Math.sin(a) * 5.4); g.add(l); }
    const beam = new THREE.Mesh(new THREE.ConeGeometry(3.2, 16, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    beam.position.y = -8.4; g.add(beam); g.scale.setScalar(s * .55); g.userData = { x, y, z, s, d }; city.add(g); return g; });

  // ───────── the lab (soft panels, big screen, projector, hatch, core)
  const lab = new THREE.Group(); scene.add(lab);
  const floorM = mat(0x121a3a, { roughness: .5 }), wallM = mat(0x18214a, { roughness: .85 }), panelM = mat(0x1f2a5c, { roughness: .8 });
  const floor = rbox(30, .4, 34, .15, floorM); floor.position.set(0, -.2, 13.8); lab.add(floor);
  const wall = rbox(16, 9, .4, .15, wallM); wall.position.set(0, 4.3, -3.2); lab.add(wall);
  for (let i = -5; i <= 5; i++) for (let j = 0; j < 4; j++) { if (Math.abs(i) < 3 && j > 0 && j < 3) continue; const p = rbox(1.3, 1.9, .15, .2, panelM); p.position.set(i * 1.45, .95 + j * 2.05, -2.95); lab.add(p); }
  const stripM = glowMat(0x38e8ff); const strip = new THREE.Mesh(new THREE.BoxGeometry(16, .04, .04), stripM); strip.position.set(0, .02, -2.9); lab.add(strip);
  const table = new THREE.Group(); { const m = mat(0x2c3870, { roughness: .45 }); const top = rbox(1.9, .12, .9, .06, m); top.position.y = Y(Sh.GROUND - 150) - .06;
    table.add(top); for (const x of [-.8, .8]) { const l = rbox(.1, top.position.y, .1, .04, m); l.position.set(x, top.position.y / 2, 0); table.add(l); } table.position.set((X(70) + X(430)) / 2, 0, -1.6); lab.add(table); }
  const scrC = document.createElement('canvas'); scrC.width = Sh.SCR.w; scrC.height = Sh.SCR.h; const scrX = scrC.getContext('2d'), scrT = new THREE.CanvasTexture(scrC); scrT.colorSpace = THREE.SRGBColorSpace;
  const SW = 5.2, SH = SW * Sh.SCR.h / Sh.SCR.w;
  const frame = rbox(SW + .35, SH + .35, .3, .16, mat(0x2b3a6a, { roughness: .4 })); frame.position.set(.55, 3.7, -2.8); lab.add(frame);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: scrT, toneMapped: false })); screen.position.set(.55, 3.7, -2.63); lab.add(screen);
  const screenLight = new THREE.RectAreaLight ? new THREE.PointLight(0x38e8ff, 0, 9, 1.4) : null; screenLight.position.set(.55, 3.4, -1.6); lab.add(screenLight);
  // hologram projector and wireframe ship
  const proj = rbox(.9, .14, .9, .07, mat(0x2a3a66)); proj.position.set(X(700), .07, .2); lab.add(proj);
  const holoCone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  holoCone.rotation.x = Math.PI; holoCone.position.set(X(700), 1.6, .2); lab.add(holoCone);
  const holoShip = new THREE.Group(); { const wm = new THREE.MeshBasicMaterial({ color: 0x7ff6ff, wireframe: true, transparent: true, opacity: .8, toneMapped: false });
    const h = new THREE.Mesh(new THREE.SphereGeometry(.9, 24, 10), wm); h.scale.set(1.6, .3, 1.6); const d = new THREE.Mesh(new THREE.SphereGeometry(.45, 16, 8), wm); d.position.y = .2; d.scale.set(1, .6, 1); holoShip.add(h, d); }
  holoShip.position.set(X(700), 2.2, .2); lab.add(holoShip);
  // floor hatch and the energy core
  const hatchL = rbox(1.3, .12, 1.6, .05, mat(0x26335e)), hatchR = hatchL.clone(); lab.add(hatchL, hatchR);
  const pit = new THREE.Mesh(new THREE.BoxGeometry(2.6, .02, 1.6), new THREE.MeshBasicMaterial({ color: 0x000000 })); pit.position.set(X(700), .005, .9); lab.add(pit);
  const coreG = new THREE.Group(); lab.add(coreG);
  const ped = rbox(.7, 2.2, .7, .2, mat(0x2a3a66, { roughness: .4 })); ped.position.y = -1.1; coreG.add(ped);
  const orb = sph(.42, glowMat(0xbff8ff), 40); orb.castShadow = false; orb.position.y = .75; coreG.add(orb);
  const orbGlow = glow(0x38e8ff, 4.2, .9); orbGlow.position.y = .75; coreG.add(orbGlow);
  const rings = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(.75 + i * .14, .025, 12, 80), glowMat(0x38e8ff)); r.position.y = .75; coreG.add(r); return r; });
  const coreLight = new THREE.PointLight(0x38e8ff, 0, 10, 1.5); coreLight.position.y = .9; coreG.add(coreLight);

  // ───────── space: Earth, the shield, ships, bursts
  const space = new THREE.Group(); scene.add(space);
  { const R = rng(3), pos = []; for (let i = 0; i < 1600; i++) { const v = new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(120 + R() * 60); pos.push(v.x, v.y, v.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); space.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdde8ff, size: .6, sizeAttenuation: true, toneMapped: false }))); }
  const earthC = document.createElement('canvas'); earthC.width = 1024; earthC.height = 512; { const g = earthC.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#2f7fe0'); gr.addColorStop(.5, '#1f5fc4'); gr.addColorStop(1, '#2f7fe0'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512); const R = rng(11);
    g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 70; i++) { g.beginPath(); g.ellipse(R() * 1024, 40 + R() * 430, 40 + R() * 120, 6 + R() * 12, (R() - .5) * .3, 0, 6.29); g.fill(); } }
  const earthT = new THREE.CanvasTexture(earthC); earthT.colorSpace = THREE.SRGBColorSpace;
  const earth = sph(3, mat(0xffffff, { map: earthT, roughness: .7 }), 64); space.add(earth);
  const atmo = glow(0x6fb8ff, 9.5, .55); space.add(atmo);
  const shieldM = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { k: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.-abs(dot(vN,vV)),2.2); gl_FragColor = vec4(vec3(.22,.9,1.)*(.15+1.6*f), (.12+f)*k); }' });
  const shield = new THREE.Mesh(new THREE.SphereGeometry(3.6, 64, 48), shieldM); space.add(shield);
  const sShips = [[-6, 4, 2], [6.5, 2.5, -1], [-5, -5, 1], [5.5, -4.5, 2], [0, 6.5, -2]].map(([x, y, z], i) => {
    const g = new THREE.Group(); const hl = sph(.5, mat(0x1a0610), 20); hl.scale.set(1.6, .4, 1.6); const l = sph(.12, glowMat(0xff3a3a), 10); l.position.y = -.12; g.add(hl, l, glow(0xff3a3a, 1.4, .7));
    g.userData = { x, y, z, d: [0, .3, .6, .84, 1.08][i] }; const burst = sph(1, new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 24);
    burst.castShadow = false; g.userData.burst = burst; space.add(g, burst); return g; });

  // ───────── per-frame
  const aiTalk = t => { for (const l of window.TL.lines) if (l.who === 'ai' && t >= l.start && t < l.start + l.dur) return 1; return 0; };
  function drawScreen(t) {
    scrX.setTransform(1, 0, 0, 1, 0, 0); scrX.fillStyle = '#01030a'; scrX.fillRect(0, 0, scrC.width, scrC.height);
    scrX.translate(-Sh.SCR.x, -Sh.SCR.y);
    const mode = t > B.red ? 'red' : t > B.count30 && t < B.run + 1 ? 'count30' : t > B.dna && t < L.i5.start + L.i5.dur ? 'dna' : t > B.count10 && t < B.redsky ? 'count10' : 'face';
    Sh.screenOn(scrX, t, B, mode); scrX.setTransform(1, 0, 0, 1, 0, 0); scrT.needsUpdate = true;
    return mode;
  }
  function setCam(px, py, pz, tx, ty, tz, fov = 38) { camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); camera.fov = fov; camera.updateProjectionMatrix(); }
  const shake = t => (t > B.surge && t < B.surge + .5 ? .08 * (1 - (t - B.surge) / .5) : 0) + (t > B.red && t < B.red + .4 ? .05 : 0);

  function render(t) {
    const exterior = t < B.cut_lab ? 'city' : t >= B.redsky && t < B.redsky_end ? 'red' : t >= B.space && t < B.space_end ? 'space' : null;
    const black = t >= B.black;
    city.visible = exterior === 'city' || exterior === 'red'; lab.visible = !exterior && !black; space.visible = exterior === 'space'; alex.visible = !exterior && !black;
    const sk = shake(t), jx = Math.sin(t * 91) * sk, jy = Math.cos(t * 77) * sk;
    if (exterior === 'city' || exterior === 'red') {
      const red = exterior === 'red';
      scene.background = red ? SKY.red : SKY.night; scene.fog = new THREE.FogExp2(red ? 0x5a0a14 : 0x2a3478, red ? .028 : .022);
      hemi.color.set(red ? 0xff8a8a : 0x9ab8ff); hemi.intensity = red ? .8 : 1.0; key.intensity = red ? .7 : 1.2; key.color.set(red ? 0xff9a8a : 0xdfe8ff);
      neonA.color.set(red ? 0xff3a3a : 0x38e8ff); neonA.position.set(-3, 9, -2); neonA.intensity = 8; neonB.position.set(4, 8, -3); neonB.intensity = red ? 0 : 5;
      towers.forEach(T => { T.tw.material = red ? towerMatsRed[(T.i + T.row) % 3] : towerMats[(T.i + T.row) % 4]; T.wins.material = red ? winRed : winCyan; T.winsP.material = red ? winOrange : winPink; });
      cars.forEach((c, i) => { const lane = i % 3, sp = 7 + lane * 3, dir = i % 2 ? 1 : -1, span = 60; c.visible = !red || i < 4;
        const x = ((t * sp + i * 13.7) % span) - span / 2; c.position.set(dir * x, 6 + lane * 3.2 + Math.sin(t + i) * .2, -3 - lane * 5); c.rotation.y = dir > 0 ? 0 : Math.PI; });
      robot.visible = !red && t > B.robot; const rx = lerp(6, 2.5, win(t, B.robot, B.robot + 4)); robot.position.set(rx, 0, 1.6); robot.rotation.y = -Math.PI / 2;
      robot.userData.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 7 + i * Math.PI) * .35; });
      bill.visible = !red && t > B.aieye; if (bill.visible) { billX.clearRect(0, 0, 512, 512); billX.fillStyle = 'rgba(4,20,40,.85)'; billX.fillRect(16, 16, 480, 480);
        Sh.aiFace(billX, t, 256, 230, 160, '#38e8ff', 0, win(t, B.aieye, B.aieye + .4)); billT.needsUpdate = true; }
      bench.visible = !red && t > B.empty - .3;
      bigShips.forEach(s => { s.visible = red; if (!red) return; const u = (t - B.redsky) / (B.redsky_end - B.redsky), { x, y, z, d } = s.userData;
        s.position.set(x, y + 6 * (1 - eo(clamp((u + d) * 2.5))) - u * 1.5, z); s.rotation.y = t * .1; });
      if (!red) { const u = t / B.cut_lab; setCam(lerp(-1.5, 1, u) + jx, lerp(5.5, 3.6, u) + jy, lerp(26, 18, u), lerp(-.5, .8, u), lerp(7.5, 4.5, u), -8, 52); }
      else { const u = (t - B.redsky) / (B.redsky_end - B.redsky); setCam(jx, 2 + jy, 18 - u * 2, 0, 12 + u, -6, 56); }
    } else if (exterior === 'space') {
      scene.background = SKY.space; scene.fog = null; hemi.color.set(0x9ab8ff); hemi.intensity = .35; key.intensity = 2.2; key.position.set(-8, 6, 8); key.color.set(0xffffff); neonA.intensity = 0; neonB.intensity = 0;
      earth.rotation.y = t * .08; const sk2 = win(t, B.shield, B.shield + .3); shieldM.uniforms.k.value = sk2; shield.scale.setScalar(.92 + .12 * eo((t - B.shield) / .8));
      sShips.forEach(s => { const { x, y, z, d } = s.userData, tb = B.boom0 + d * 1.2, fly = clamp((t - B.space + 1) / 3); s.position.set(x * lerp(1.5, 1, fly), y * lerp(1.5, 1, fly), z); s.lookAt(0, 0, 0);
        s.visible = t < tb; const bu = s.userData.burst, v = (t - tb) / .7; bu.visible = t >= tb && v < 1; if (bu.visible) { bu.position.copy(s.position); bu.scale.setScalar(.3 + 2.2 * eo(v)); bu.material.opacity = 1 - v; } });
      const u = (t - B.space) / (B.space_end - B.space); setCam(jx, jy + .5, lerp(13, 17, u), 0, 0, 0, 50);
    } else if (!black) {
      // the lab: blue by default, red on the alert
      const red = t > B.red;
      scene.background = red ? SKY.labRed : SKY.lab; scene.fog = new THREE.FogExp2(red ? 0x2a0610 : 0x0e1640, .045);
      hemi.color.set(red ? 0xff7a7a : 0x8fb0ff); hemi.intensity = red ? .7 : .85; key.color.set(red ? 0xff8a8a : 0xdfe8ff); key.intensity = red ? .9 : 1.1; key.position.set(3, 8, 6);
      stripM.color.set(red ? 0xff2a3a : 0x38e8ff); neonA.color.set(red ? 0xff2a3a : 0x38e8ff); neonA.position.set(-4, 3, 1); neonA.intensity = red ? 7 + 3 * Math.sin(t * 8) : 4; neonB.intensity = 0;
      const mode = drawScreen(t), on = win(t, B.screen_on, B.screen_on + .5); screen.visible = t > B.screen_on;
      screenLight.color.set(mode === 'red' || mode === 'count30' ? 0xff2a3a : 0x38e8ff); screenLight.intensity = 5 * on;
      const hk = win(t, B.holo, B.holo + .4) * (1 - win(t, B.holo_end - .3, B.holo_end)); holoCone.visible = holoShip.visible = hk > 0;
      holoCone.material.opacity = .16 * hk; holoShip.scale.setScalar((.5 + (t - B.holo) / 4 * .9) * hk); holoShip.rotation.y = t * .8; holoShip.position.y = 2.2 + Math.sin(t * 2) * .05;
      // hatch slides open, the core rises
      const open = win(t, B.hatch, B.hatch + .9), cx = X(700);
      hatchL.position.set(cx - .65 - 1.3 * open, .06, .9); hatchR.position.set(cx + .65 + 1.3 * open, .06, .9); pit.visible = open > 0;
      const rise = eo((t - B.hatch - .8) / 1.2), touchK = win(t, B.touch, B.touch + .3); coreG.visible = rise > 0;
      coreG.position.set(cx, -1.9 + rise * 2.4, .9); const pulse = 1 + .08 * Math.sin(t * 6) + .45 * touchK;
      orb.scale.setScalar(pulse); orbGlow.scale.setScalar(4.2 * pulse); rings.forEach((r, i) => { r.rotation.set(t * (1 + i * .6) + i, t * (.7 + i * .3), i); });
      coreLight.intensity = rise * (6 + 10 * touchK);
      const AP = Sh.alexAt(t, B), zA = lerp(-1.6, 1.0, win(t, B.situp, B.standup + .6)); poseAlex(t, AP, zA);
      // camera per lab shot (mirrors the flat version's framing)
      // low, near-level camera: the floor under Alex sits just above the caption band, the screen fits above him
      const lcam = (cx, d, tx = cx) => setCam(cx + jx, .09 * d + jy, zA + d, tx, .045 * d, zA, 40);
      if (t < B.screen_on) { const u = win(t, B.cut_lab, B.standup + .4); setCam(lerp(-1.7, -.9, u) + jx, lerp(1.5, 1.2, u) + jy, lerp(1.6, 7.5, u) + zA, lerp(-1.0, -.5, u), lerp(1.0, .55, u), zA, 40); }
      else if (t < B.holo) lcam(.4, t > B.jump && t < B.jump + 1 ? 9.2 : 10);
      else if (t < B.hatch) { const u = win(t, L.i4.start, L.i4.start + 2); lcam(lerp(.5, -.3, u), lerp(10, 6.2, u)); }
      else if (t < B.run) { const u = win(t, B.hatch, B.core_up); lcam(lerp(1.4, .5, u), lerp(7, 10.5, u)); }
      else if (t < B.space) { const u = win(t, B.run, B.touch); lcam(lerp(.4, .9, u), lerp(10, 7.8, u)); }
      else { const u = win(t, B.red, B.red + .6); lcam(.4, lerp(10, 8.6, u)); }
    }
    if (!black) renderer.render(scene, camera);
    // ───────── overlay (2D): wake-up fade, surge flash, red pulse, blackout + the entity's eye, glitch cuts
    ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, W, H);
    if (black) { ox.fillStyle = '#000'; ox.fillRect(0, 0, W, H); Sh.entityEye(ox, t, B); }
    if (t > B.cut_lab && t < B.cut_lab + .6) { ox.fillStyle = `rgba(0,0,0,${1 - win(t, B.cut_lab, B.cut_lab + .6)})`; ox.fillRect(0, 0, W, H); }
    if (t > B.surge && t < B.surge + .5) { ox.fillStyle = `rgba(210,250,255,${1 - (t - B.surge) / .5})`; ox.fillRect(0, 0, W, H); }
    const gk = [B.cut_lab, B.redsky, B.redsky_end, B.space, B.space_end, B.red, B.black].reduce((a, g) => a + (t > g - .18 && t < g + .25 ? 1 - Math.abs(t - g) / .25 : 0), 0);
    if (gk > 0 && !black) { const R = rng(Math.floor(t * 30) * 7 + 3);
      for (let i = 0; i < 9 * Math.min(1, gk); i++) { const y = R() * H, h = 20 + R() * 120, dx = (R() - .5) * 160 * gk; ox.drawImage(canvas, 0, y, W, h, dx, y, W, h);
        ox.fillStyle = R() < .5 ? 'rgba(56,232,255,.18)' : 'rgba(255,61,242,.18)'; ox.fillRect(0, y, W, h * .3); } }
  }
  return { render };
}
