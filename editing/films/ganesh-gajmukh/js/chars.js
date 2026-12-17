// Characters drawn as flat, value-planned reference shapes (then turned into knife strokes by paintRef).
// Every character is drawn in its own local units through Sub(R, x, y, s): local (0,0) lands at (x,y), scaled by s.
import { P, E, lin, rad } from './common.js';

export class Sub {
  constructor(R, x, y, s = 1, tag = '') { this.R = R; this.x = x; this.y = y; this.s = s; this.tag = tag; }
  _w(f) { const cs = [this.R.ctx, this.R.idc]; for (const c of cs) { c.save(); c.translate(this.x, this.y); c.scale(this.s, this.s); } const r = f(); for (const c of cs) c.restore(); return r; }
  _p(p = {}) { const q = { ...p }; if (q.maxR !== undefined) q.maxR *= this.s; if (q.group !== undefined) q.group = this.tag + q.group; if (q.dir && q.dir.radial) q.dir = { ...q.dir, radial: [this.x + q.dir.radial[0] * this.s, this.y + q.dir.radial[1] * this.s] }; return q; }
  fill(path, fill, props) { return this._w(() => this.R.fill(path, fill, this._p(props))); }
  line(path, style, w, props) { return this._w(() => this.R.line(path, style, w, this._p(props))); }
  tint(path, fill) { const c = this.R.ctx; c.save(); c.translate(this.x, this.y); c.scale(this.s, this.s); this.R.tint(path, fill); c.restore(); }
}
const arc = (x, y, r, a0, a1) => c => c.arc(x, y, r, a0, a1);
const curve = pts => c => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i += 3) c.bezierCurveTo(...pts[i], ...pts[i + 1], ...pts[i + 2]); };

// ---------------------------------------------------------------- palette
export const C = {
  gold: '#f2b84a', goldL: '#ffd878', goldD: '#b87818',
  skinB: '#eeaa44', skinBL: '#fbcc70', skinBD: '#b8701e',          // the boy: turmeric gold
  hair: '#2a1a14', hairL: '#4a3022',
  dhoti: '#b8262a', dhotiD: '#7a1418', sash: '#f0b42a',
  shiva: '#7b9cc4', shivaL: '#a8c4e0', shivaD: '#405a80', jata: '#3a2618', tiger: '#e08a2c',
  sari: '#c81e2e', sariD: '#7e0e1c', sariL: '#ea4a40', skinP: '#e2a074', skinPD: '#a86440',
  ivory: '#f4ead2',
};

// ================================================================ the boy (human head)
// head centre at (0,0): face rx 92, ry 105
export function boyHead(S, o = {}) {
  const g = o.g ?? '';
  S.fill(E(0, -150, 44, 38), C.hair, { group: g + 'bun', maxR: 10, dir: 'edge' });                       // top-knot
  S.fill(P([[-40, -122], [40, -122], [36, -104], [-36, -104]]), lin(0, -122, 0, -104, [[0, C.goldL], [1, C.goldD]]), { group: g + 'band', maxR: 4, dir: 0 });
  S.fill(E(0, -22, 110, 104), lin(0, -126, 0, 80, [[0, C.hairL], [1, C.hair]]), { group: g + 'hair', maxR: 12, dir: 'edge' });
  S.fill(E(-98, 12, 19, 27), C.skinBD, { group: g + 'earL', maxR: 5 }); S.fill(E(98, 12, 19, 27), C.skinBD, { group: g + 'earR', maxR: 5 });
  S.fill(E(-100, 44, 8, 8), C.gold, { group: g + 'ringL', maxR: 3 }); S.fill(E(100, 44, 8, 8), C.gold, { group: g + 'ringR', maxR: 3 });
  S.fill(E(0, 14, 92, 104), rad(-34, -24, 10, 140, [[0, C.skinBL], [.55, C.skinB], [1, C.skinBD]]), { group: g + 'face', maxR: 9, dir: 'edge', detail: .8 });
  // curly fringe
  for (let i = 0; i < 9; i++) { const x = -80 + i * 20, y = -70 - Math.sin(i / 8 * Math.PI) * 18; S.fill(E(x, y, 15, 13), i % 2 ? C.hair : C.hairL, { group: g + 'fringe', maxR: 4 }); }
  S.tint(E(-52, 46, 26, 16), 'rgba(236,110,70,.35)'); S.tint(E(52, 46, 26, 16), 'rgba(236,110,70,.35)');
  S.line(curve([[-60, -28], [-50, -40], [-28, -40], [-16, -32]]), '#3a2012', 7, { group: g + 'brL', maxR: 2.5 });
  S.line(curve([[60, -28], [50, -40], [28, -40], [16, -32]]), '#3a2012', 7, { group: g + 'brR', maxR: 2.5 });
  for (const sx of [-1, 1]) {
    S.fill(E(sx * 36, -4, 21, 14), '#f6efe2', { group: g + 'eye' + sx, maxR: 3 });
    S.fill(E(sx * 34, -3, 11, 11), '#3a1e0c', { group: g + 'iris' + sx, maxR: 2.5 });
    S.fill(E(sx * 31, -7, 3.5, 3.5), '#ffffff', { group: g + 'hl' + sx, maxR: 1.5 });
    S.line(curve([[sx * 15, -8], [sx * 24, -20], [sx * 48, -20], [sx * 58, -6]]), '#2a1408', 4.5, { group: g + 'lid' + sx, maxR: 2 });
  }
  S.fill(P([[0, -60], [7, -46], [0, -30], [-7, -46]]), '#d8301e', { group: g + 'tilak', maxR: 2.5 });
  S.fill(E(0, 38, 13, 7), '#c07c26', { group: g + 'nose', maxR: 3 });
  S.line(curve([[-24, 64], [-10, 76], [10, 76], [24, 64]]), '#8a2e20', 6, { group: g + 'mouth', maxR: 2.5 });
  S.fill(E(0, 79, 10, 4), '#d86a48', { group: g + 'lip', maxR: 2 });
}
// body: feet at (0,0), height ~1000, neck pivot at (0,-745); head is drawn separately at (0,-850)
export const BOY = { neck: [0, -745], head: [0, -850] };
export function boyBody(S, o = {}) {
  const g = o.g ?? '';
  // staff (behind the hand)
  S.fill(P([[-158, -1020], [-142, -1020], [-140, 0], [-160, 0]]), lin(-160, 0, -140, 0, [[0, '#8a5a30'], [1, '#4a2c14']]), { group: g + 'staff', maxR: 5, dir: 90 });
  S.fill(E(-150, -1030, 16, 22), C.gold, { group: g + 'cap', maxR: 4 });
  // legs + feet
  S.fill(P([[-70, -200], [-30, -200], [-34, -30], [-66, -30]]), C.skinBD, { group: g + 'legL', maxR: 6, dir: 90 });
  S.fill(P([[30, -200], [70, -200], [66, -30], [34, -30]]), C.skinBD, { group: g + 'legR', maxR: 6, dir: 90 });
  S.fill(E(-58, -14, 40, 16), C.skinB, { group: g + 'footL', maxR: 5 }); S.fill(E(58, -14, 40, 16), C.skinB, { group: g + 'footR', maxR: 5 });
  S.fill(E(-50, -44, 18, 7), C.gold, { group: g + 'ankL', maxR: 3 }); S.fill(E(50, -44, 18, 7), C.gold, { group: g + 'ankR', maxR: 3 });
  // dhoti
  S.fill(c => { c.moveTo(-92, -500); c.lineTo(92, -500); c.bezierCurveTo(110, -380, 120, -260, 104, -170); c.lineTo(10, -190); c.lineTo(-10, -190); c.lineTo(-104, -170); c.bezierCurveTo(-120, -260, -110, -380, -92, -500); c.closePath(); },
    lin(-110, 0, 110, 0, [[0, '#d8443a'], [.45, C.dhoti], [1, C.dhotiD]]), { group: g + 'dhoti', maxR: 12, dir: 90 });
  S.fill(P([[-108, -200], [-6, -214], [-8, -186], [-106, -170]]), C.gold, { group: g + 'bord1', maxR: 4, dir: 0 });
  S.fill(P([[6, -214], [108, -200], [106, -170], [8, -186]]), C.goldD, { group: g + 'bord2', maxR: 4, dir: 0 });
  S.fill(P([[-14, -480], [14, -480], [20, -260], [-20, -260]]), '#e05048', { group: g + 'pleat', maxR: 5, dir: 90 });
  // torso
  S.fill(c => { c.moveTo(-112, -690); c.bezierCurveTo(-60, -720, 60, -720, 112, -690); c.bezierCurveTo(108, -600, 96, -540, 92, -490); c.lineTo(-92, -490); c.bezierCurveTo(-96, -540, -108, -600, -112, -690); c.closePath(); },
    lin(-112, 0, 112, 0, [[0, C.skinBL], [.5, C.skinB], [1, C.skinBD]]), { group: g + 'torso', maxR: 10, dir: 'edge' });
  S.fill(P([[-30, -760], [30, -760], [32, -690], [-32, -690]]), C.skinBD, { group: g + 'neck', maxR: 5, dir: 90 });
  S.fill(P([[-98, -500], [98, -500], [100, -470], [-100, -470]]), C.sash, { group: g + 'sash', maxR: 4, dir: 0 });
  S.fill(P([[20, -490], [48, -490], [60, -380], [34, -384]]), C.sash, { group: g + 'knot', maxR: 4, dir: 80 });
  S.line(c => { c.moveTo(-80, -688); c.lineTo(70, -500); }, '#fff4dc', 5, { group: g + 'thread', maxR: 2 });
  S.line(c => c.arc(0, -720, 62, .35, Math.PI - .35), C.gold, 9, { group: g + 'neckl', maxR: 3 });
  S.fill(E(0, -650, 13, 15), '#d82c26', { group: g + 'pend', maxR: 3 });
  // arms: left (viewer) grips the staff, right rests on the hip
  S.line(c => { c.moveTo(-104, -676); c.quadraticCurveTo(-150, -600, -148, -520); c.quadraticCurveTo(-150, -470, -150, -430); }, C.skinB, 46, { group: g + 'armL', maxR: 7 });
  S.line(c => { c.moveTo(104, -676); c.quadraticCurveTo(150, -600, 146, -540); c.quadraticCurveTo(130, -500, 96, -490); }, C.skinBD, 44, { group: g + 'armR', maxR: 7 });
  S.fill(E(-150, -428, 28, 30), C.skinBL, { group: g + 'fist', maxR: 5 });
  S.fill(P([[-150, -612], [-122, -626], [-118, -604], [-146, -592]]), C.gold, { group: g + 'bandL', maxR: 3 });
  S.fill(P([[122, -626], [150, -612], [146, -592], [118, -604]]), C.gold, { group: g + 'bandR', maxR: 3 });
}

// ================================================================ Shiva
// face centre (0,0): rx 74, ry 92. jata above, crescent moon, tripundra, third eye
export function shivaHead(S, o = {}) {
  const g = o.g ?? '';
  S.fill(c => { c.moveTo(-70, -60); c.bezierCurveTo(-110, -150, -70, -250, 0, -262); c.bezierCurveTo(70, -250, 110, -150, 70, -60); c.closePath(); }, lin(0, -262, 0, -60, [[0, '#5a3a24'], [1, C.jata]]), { group: g + 'jata', maxR: 10, dir: 'edge' });
  for (let i = 0; i < 5; i++) S.line(c => { c.moveTo(-50 + i * 25, -90); c.quadraticCurveTo(-60 + i * 30, -170, -10 + i * 6, -240); }, '#6a4a30', 6, { group: g + 'jl' + i, maxR: 2.5 });
  S.fill(c => { c.arc(52, -170, 36, -1.9, 1.9); c.arc(70, -170, 30, 1.6, -1.6, true); c.closePath(); }, '#f6f2e2', { group: g + 'moon', maxR: 3 });
  // hair falling to the shoulders
  S.fill(c => { c.moveTo(-78, -40); c.bezierCurveTo(-120, 40, -130, 140, -110, 210); c.lineTo(-70, 190); c.bezierCurveTo(-84, 120, -80, 40, -60, -20); c.closePath(); }, C.jata, { group: g + 'lockL', maxR: 7, dir: 'edge' });
  S.fill(c => { c.moveTo(78, -40); c.bezierCurveTo(120, 40, 130, 140, 110, 210); c.lineTo(70, 190); c.bezierCurveTo(84, 120, 80, 40, 60, -20); c.closePath(); }, C.jata, { group: g + 'lockR', maxR: 7, dir: 'edge' });
  S.fill(E(0, 6, 74, 92), rad(-26, -20, 10, 120, [[0, C.shivaL], [.6, C.shiva], [1, C.shivaD]]), { group: g + 'face', maxR: 9, dir: 'edge', detail: .8 });
  S.fill(E(-76, 14, 14, 22), C.shivaD, { group: g + 'earL', maxR: 4 }); S.fill(E(76, 14, 14, 22), C.shivaD, { group: g + 'earR', maxR: 4 });
  S.fill(E(-78, 46, 10, 14), C.gold, { group: g + 'kL', maxR: 3 }); S.fill(E(78, 46, 10, 14), C.gold, { group: g + 'kR', maxR: 3 });
  for (let k = 0; k < 3; k++) S.fill(P([[-50, -60 + k * 11], [50, -60 + k * 11], [48, -55 + k * 11], [-48, -55 + k * 11]]), '#f4f0ea', { group: g + 'trip' + k, maxR: 2, dir: 0 });
  S.fill(E(0, -44, 5, 13), '#c82820', { group: g + 'eye3', maxR: 2 });
  // eyes: long, half-closed (the brows are procedural, so they can act)
  for (const sx of [-1, 1]) {
    S.fill(c => { c.moveTo(sx * 12, -6); c.quadraticCurveTo(sx * 34, -18, sx * 54, -6); c.quadraticCurveTo(sx * 34, 4, sx * 12, -6); c.closePath(); }, '#eef0f4', { group: g + 'eye' + sx, maxR: 2.5 });
    S.fill(E(sx * 32, -5, 7, 7), '#1a1a2a', { group: g + 'iris' + sx, maxR: 2 });
    S.line(c => { c.moveTo(sx * 10, -7); c.quadraticCurveTo(sx * 34, -20, sx * 58, -6); }, '#1c2438', 4, { group: g + 'lid' + sx, maxR: 2 });
  }
  S.fill(c => { c.moveTo(0, -4); c.lineTo(10, 34); c.lineTo(-10, 34); c.closePath(); }, C.shivaD, { group: g + 'nose', maxR: 3 });
  S.line(curve([[-20, 58], [-8, 62], [8, 62], [20, 58]]), '#2a2c48', 5, { group: g + 'mouth', maxR: 2 });
  S.fill(E(0, 66, 12, 4), '#5a5a80', { group: g + 'lip', maxR: 2 });
}
export const SHIVA = { head: [0, -985] };
// standing, feet at (0,0), ~1100 tall; trishul in his right hand (viewer left), left palm raised
export function shivaBody(S, o = {}) {
  const g = o.g ?? '';
  // trishul
  S.fill(P([[-226, -1380], [-214, -1380], [-212, 0], [-228, 0]]), lin(-228, 0, -212, 0, [[0, '#d8dce4'], [1, '#7a8090']]), { group: g + 'shaft', maxR: 4, dir: 90 });
  S.fill(c => { c.moveTo(-290, -1480); c.quadraticCurveTo(-292, -1390, -220, -1370); c.quadraticCurveTo(-148, -1390, -150, -1480); c.lineTo(-160, -1470); c.quadraticCurveTo(-164, -1404, -220, -1396); c.quadraticCurveTo(-276, -1404, -280, -1470); c.closePath(); }, '#e2e6ee', { group: g + 'tri', maxR: 4 });
  S.fill(P([[-220, -1530], [-208, -1440], [-220, -1380], [-232, -1440]]), '#eef0f6', { group: g + 'triC', maxR: 3 });
  S.fill(c => { c.moveTo(-246, -1330); c.lineTo(-194, -1330); c.lineTo(-206, -1300); c.lineTo(-194, -1270); c.lineTo(-246, -1270); c.lineTo(-234, -1300); c.closePath(); }, '#b82a24', { group: g + 'damaru', maxR: 4 });
  // legs
  S.fill(P([[-100, -380], [-30, -380], [-40, -40], [-92, -40]]), lin(-100, 0, -30, 0, [[0, C.shivaL], [1, C.shiva]]), { group: g + 'legL', maxR: 8, dir: 90 });
  S.fill(P([[30, -380], [100, -380], [92, -40], [40, -40]]), lin(30, 0, 100, 0, [[0, C.shiva], [1, C.shivaD]]), { group: g + 'legR', maxR: 8, dir: 90 });
  S.fill(E(-70, -18, 50, 20), C.shiva, { group: g + 'footL', maxR: 6 }); S.fill(E(70, -18, 50, 20), C.shivaD, { group: g + 'footR', maxR: 6 });
  // tiger skin
  S.fill(c => { c.moveTo(-132, -640); c.lineTo(132, -640); c.bezierCurveTo(150, -520, 160, -420, 140, -330); c.lineTo(20, -360); c.lineTo(-20, -330); c.lineTo(-140, -330); c.bezierCurveTo(-160, -420, -150, -520, -132, -640); c.closePath(); },
    lin(-150, 0, 150, 0, [[0, '#f0a040'], [.5, C.tiger], [1, '#a85818']]), { group: g + 'tiger', maxR: 12, dir: 90 });
  for (let i = 0; i < 7; i++) S.tint(P([[-130 + i * 40, -600 + (i % 2) * 60], [-112 + i * 40, -600 + (i % 2) * 60], [-122 + i * 40, -470 + (i % 2) * 60], [-136 + i * 40, -480 + (i % 2) * 60]]), 'rgba(30,16,10,.85)');
  S.fill(P([[-136, -650], [136, -650], [138, -624], [-138, -624]]), '#5a3418', { group: g + 'belt', maxR: 4, dir: 0 });
  // torso
  S.fill(c => { c.moveTo(-180, -880); c.bezierCurveTo(-90, -920, 90, -920, 180, -880); c.bezierCurveTo(176, -780, 150, -700, 134, -640); c.lineTo(-134, -640); c.bezierCurveTo(-150, -700, -176, -780, -180, -880); c.closePath(); },
    lin(-180, 0, 180, 0, [[0, C.shivaL], [.45, C.shiva], [1, C.shivaD]]), { group: g + 'torso', maxR: 12, dir: 'edge' });
  S.fill(P([[-36, -920], [36, -920], [40, -880], [-40, -880]]), C.shivaD, { group: g + 'neck', maxR: 5, dir: 90 });
  // snake around the neck + rudraksha
  S.line(c => { c.moveTo(-120, -880); c.bezierCurveTo(-60, -820, 60, -820, 120, -880); }, '#3c8a52', 18, { group: g + 'snake', maxR: 4 });
  S.fill(E(130, -888, 18, 13, -.4), '#4ea064', { group: g + 'snakeH', maxR: 3 });
  for (let i = 0; i < 13; i++) { const a = .5 + i / 12 * 2.14; S.fill(E(Math.cos(a) * 110, -880 + Math.sin(a) * 160, 8, 8), '#6a3018', { group: g + 'bead' + i, maxR: 2.5 }); }
  // arms: right (viewer left) down to the trishul, left (viewer right) raised with an open palm
  S.line(c => { c.moveTo(-160, -860); c.quadraticCurveTo(-230, -760, -222, -640); }, C.shivaL, 60, { group: g + 'armR', maxR: 8 });
  S.fill(E(-220, -630, 34, 38), C.shiva, { group: g + 'handR', maxR: 6 });
  S.line(c => { c.moveTo(160, -860); c.quadraticCurveTo(240, -780, 260, -700); c.quadraticCurveTo(280, -800, 280, -900); }, C.shivaD, 58, { group: g + 'armL', maxR: 8 });
  S.fill(c => { c.moveTo(250, -900); c.quadraticCurveTo(252, -990, 284, -1000); c.quadraticCurveTo(316, -990, 318, -900); c.quadraticCurveTo(310, -870, 284, -868); c.quadraticCurveTo(258, -870, 250, -900); c.closePath(); }, C.shiva, { group: g + 'palm', maxR: 5 });
  S.fill(P([[244, -760], [276, -774], [282, -752], [250, -740]]), '#6a3018', { group: g + 'bandL', maxR: 3 });
}

// ================================================================ Parvati
// face centre (0,0): rx 66, ry 82. o.sad: grief; o.veil: pallu over the head; o.rev / o.revS mark sari strokes (the one colour)
export function parvatiHead(S, o = {}) {
  const g = o.g ?? '', sar = { rev: o.revS }, rest = { rev: o.rev };
  if (o.veil) S.fill(c => { c.moveTo(-120, 260); c.bezierCurveTo(-150, 40, -120, -140, 0, -150); c.bezierCurveTo(120, -140, 150, 40, 120, 260); c.closePath(); }, lin(-140, 0, 140, 0, [[0, C.sariL], [.5, C.sari], [1, C.sariD]]), { group: g + 'veil', maxR: 10, dir: 'edge', ...sar });
  S.fill(E(0, -28, 84, 82), C.hair, { group: g + 'hair', maxR: 10, dir: 'edge', ...rest });
  if (!o.veil) { S.fill(E(0, -110, 50, 36), C.hair, { group: g + 'bun', maxR: 8, ...rest }); for (let i = 0; i < 7; i++) S.fill(E(-42 + i * 14, -132 + Math.abs(i - 3) * 6, 7, 7), '#fbf6ea', { group: g + 'jas' + i, maxR: 2.5, ...rest }); }
  S.fill(E(0, 8, 66, 82), rad(-22, -16, 8, 110, [[0, '#f2be92'], [.6, C.skinP], [1, C.skinPD]]), { group: g + 'face', maxR: 8, dir: 'edge', detail: .8, ...rest });
  S.fill(c => { c.moveTo(-66, -10); c.quadraticCurveTo(-40, -70, 0, -74); c.quadraticCurveTo(40, -70, 66, -10); c.quadraticCurveTo(40, -48, 0, -50); c.quadraticCurveTo(-40, -48, -66, -10); c.closePath(); }, C.hair, { group: g + 'part', maxR: 5, ...rest });
  S.fill(P([[-2, -74], [2, -74], [2, -50], [-2, -50]]), '#d81c1c', { group: g + 'sindoor', maxR: 1.5, ...rest });
  S.fill(E(0, -30, 6, 6), '#c81420', { group: g + 'bindi', maxR: 2, ...rest });
  const sad = o.sad ? 1 : 0;
  for (const sx of [-1, 1]) {
    S.line(sad ? c => { c.moveTo(sx * 12, -24); c.quadraticCurveTo(sx * 30, -32, sx * 52, -16); } : c => { c.moveTo(sx * 12, -20); c.quadraticCurveTo(sx * 32, -32, sx * 54, -20); }, '#2a1410', 5, { group: g + 'brow' + sx, maxR: 2, ...rest });
    if (sad) { S.line(c => { c.moveTo(sx * 14, 2); c.quadraticCurveTo(sx * 32, 10, sx * 50, 2); }, '#2a1410', 5, { group: g + 'lid' + sx, maxR: 2, ...rest }); }
    else {
      S.fill(c => { c.moveTo(sx * 12, -2); c.quadraticCurveTo(sx * 32, -16, sx * 52, -2); c.quadraticCurveTo(sx * 32, 8, sx * 12, -2); c.closePath(); }, '#f6efe4', { group: g + 'eye' + sx, maxR: 2.5, ...rest });
      S.fill(E(sx * 30, -2, 6.5, 6.5), '#2a160c', { group: g + 'iris' + sx, maxR: 2, ...rest });
      S.line(c => { c.moveTo(sx * 10, -3); c.quadraticCurveTo(sx * 32, -18, sx * 56, -2); }, '#1a0c08', 4, { group: g + 'lidl' + sx, maxR: 2, ...rest });
    }
  }
  S.fill(c => { c.moveTo(0, 0); c.lineTo(8, 30); c.lineTo(-8, 30); c.closePath(); }, C.skinPD, { group: g + 'nose', maxR: 3, ...rest });
  S.fill(E(10, 30, 6, 6), C.gold, { group: g + 'nath', maxR: 2, ...rest });
  if (sad) S.line(curve([[-16, 58], [-6, 52], [6, 52], [16, 58]]), '#9a2a2a', 5, { group: g + 'mouth', maxR: 2, ...rest });
  else S.line(curve([[-16, 52], [-6, 60], [6, 60], [16, 52]]), '#a42a2a', 5, { group: g + 'mouth', maxR: 2, ...rest });
  S.fill(E(-66, 34, 8, 10), C.gold, { group: g + 'jhL', maxR: 2.5, ...rest }); S.fill(E(66, 34, 8, 10), C.gold, { group: g + 'jhR', maxR: 2.5, ...rest });
}
// seated, shaping the paste in a bowl on her lap; seat base at (0,0); head at (0,-760)
export function parvatiSeated(S, o = {}) {
  const g = o.g ?? '';
  S.fill(c => { c.moveTo(-230, 0); c.bezierCurveTo(-250, -150, -180, -280, -110, -330); c.lineTo(110, -330); c.bezierCurveTo(180, -280, 250, -150, 230, 0); c.closePath(); }, lin(-240, 0, 240, 0, [[0, C.sariL], [.5, C.sari], [1, C.sariD]]), { group: g + 'lap', maxR: 14, dir: 'edge' });
  S.fill(P([[-232, -24], [232, -24], [232, 0], [-232, 0]]), C.gold, { group: g + 'bord', maxR: 4, dir: 0 });
  S.fill(c => { c.moveTo(-120, -620); c.bezierCurveTo(-60, -660, 60, -660, 120, -620); c.lineTo(110, -330); c.lineTo(-110, -330); c.closePath(); }, lin(-120, 0, 120, 0, [[0, '#f2be92'], [1, C.skinPD]]), { group: g + 'torso', maxR: 10, dir: 'edge' });
  S.fill(c => { c.moveTo(-110, -640); c.lineTo(10, -640); c.lineTo(120, -330); c.lineTo(20, -330); c.closePath(); }, lin(-110, 0, 120, 0, [[0, C.sariL], [1, C.sariD]]), { group: g + 'pallu', maxR: 9, dir: 60 });
  S.line(c => { c.moveTo(-100, -640); c.lineTo(10, -330); }, C.gold, 10, { group: g + 'pb', maxR: 3 });
  S.fill(P([[-26, -700], [26, -700], [28, -640], [-28, -640]]), C.skinPD, { group: g + 'neck', maxR: 4, dir: 90 });
  S.line(c => c.arc(0, -660, 40, .4, Math.PI - .4), C.gold, 7, { group: g + 'neckl', maxR: 2.5 });
  // arms reaching to the bowl
  S.line(c => { c.moveTo(-116, -600); c.quadraticCurveTo(-170, -450, -60, -300); }, '#e8ac80', 40, { group: g + 'armL', maxR: 6 });
  S.line(c => { c.moveTo(116, -600); c.quadraticCurveTo(170, -450, 60, -300); }, C.skinPD, 40, { group: g + 'armR', maxR: 6 });
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) S.fill(E(sx * (100 - k * 8), -360 - k * 14, 18, 6, sx * .6), k === 1 ? '#d82c26' : C.gold, { group: g + 'bang' + sx + k, maxR: 2.5 });
  // brass bowl of turmeric paste
  S.fill(c => { c.moveTo(-110, -310); c.quadraticCurveTo(0, -200, 110, -310); c.closePath(); }, lin(0, -310, 0, -230, [[0, '#f0c050'], [1, '#9a6818']]), { group: g + 'bowl', maxR: 6 });
  S.fill(E(0, -310, 110, 18), '#f4b030', { group: g + 'paste', maxR: 5 });
  parvatiHead(new Sub(S.R, S.x, S.y + -760 * S.s, S.s, S.tag), o);
}

// ================================================================ Gajmukh (the elephant-faced lord)
// head centre (0,0) = forehead between the eyes. skin: the same turmeric gold as the boy
export function gajHead(S, o = {}) {
  const g = o.g ?? '';
  // ears
  for (const sx of [-1, 1]) {
    S.fill(c => { c.moveTo(sx * 70, -80); c.bezierCurveTo(sx * 200, -140, sx * 300, -60, sx * 280, 60); c.bezierCurveTo(sx * 270, 170, sx * 180, 210, sx * 90, 140); c.closePath(); }, lin(sx * 70, 0, sx * 290, 0, [[0, '#d88a5a'], [1, sx < 0 ? '#f0a888' : '#b86a48']]), { group: g + 'ear' + sx, maxR: 12, dir: 'edge' });
    S.line(c => { c.moveTo(sx * 84, -86); c.bezierCurveTo(sx * 206, -146, sx * 306, -62, sx * 286, 62); c.bezierCurveTo(sx * 274, 178, sx * 182, 218, sx * 92, 148); }, C.gold, 12, { group: g + 'erim' + sx, maxR: 3 });
    for (let k = 0; k < 6; k++) { const a = -1.1 + k * .45; S.fill(E(sx * (190 + Math.cos(a) * 70), 40 + Math.sin(a) * 90, 8, 8), '#c8282a', { group: g + 'egem' + sx + k, maxR: 2.5 }); }
    S.tint(E(sx * 170, 50, 60, 80), 'rgba(170,70,60,.35)');
  }
  // crown
  S.fill(c => { c.moveTo(-96, -80); c.bezierCurveTo(-100, -180, -60, -300, -18, -370); c.lineTo(18, -370); c.bezierCurveTo(60, -300, 100, -180, 96, -80); c.closePath(); }, lin(-100, 0, 100, 0, [[0, C.goldL], [.5, C.gold], [1, C.goldD]]), { group: g + 'crown', maxR: 9, dir: 90 });
  for (let k = 0; k < 4; k++) S.fill(P([[-92 + k * 12, -110 - k * 60], [92 - k * 12, -110 - k * 60], [88 - k * 13, -96 - k * 60], [-88 + k * 13, -96 - k * 60]]), C.goldD, { group: g + 'cb' + k, maxR: 3, dir: 0 });
  for (const [x, y, r] of [[0, -150, 18], [-46, -130, 10], [46, -130, 10], [0, -250, 13], [0, -330, 9]]) S.fill(E(x, y, r, r * 1.15), '#d8202c', { group: g + 'gem' + x + y, maxR: 3 });
  S.fill(E(0, -392, 22, 30), C.goldL, { group: g + 'fin', maxR: 4 });
  // head + cheeks
  S.fill(E(0, -10, 112, 112), rad(-36, -40, 10, 150, [[0, '#ffd486'], [.55, C.skinB], [1, C.skinBD]]), { group: g + 'head', maxR: 10, dir: 'edge', detail: .8 });
  S.fill(P([[-104, -86], [104, -86], [100, -62], [-100, -62]]), lin(0, -86, 0, -62, [[0, C.goldL], [1, C.goldD]]), { group: g + 'cband', maxR: 3, dir: 0 });
  S.fill(c => { c.moveTo(-26, -54); c.quadraticCurveTo(0, 10, 26, -54); c.lineTo(16, -54); c.quadraticCurveTo(0, -14, -16, -54); c.closePath(); }, '#d8301e', { group: g + 'tilak', maxR: 2.5 });
  S.fill(E(0, -40, 6, 8), '#f8e070', { group: g + 'tdot', maxR: 2 });
  // tusks (one whole, one broken)
  S.fill(c => { c.moveTo(-52, 92); c.quadraticCurveTo(-70, 160, -118, 196); c.quadraticCurveTo(-80, 150, -32, 104); c.closePath(); }, lin(-120, 0, -30, 0, [[0, '#fffaf0'], [1, '#d8c8a8']]), { group: g + 'tuskL', maxR: 4 });
  S.fill(P([[34, 100], [54, 92], [64, 122], [46, 126]]), '#efe2c4', { group: g + 'tuskR', maxR: 3 });
  // trunk: down from between the eyes, curling to his left (viewer right)
  S.fill(c => { c.moveTo(-44, 10); c.bezierCurveTo(-52, 120, -40, 220, 0, 290); c.bezierCurveTo(30, 340, 90, 350, 110, 310); c.bezierCurveTo(120, 286, 104, 266, 86, 276); c.bezierCurveTo(70, 290, 56, 296, 40, 270); c.bezierCurveTo(20, 230, 30, 130, 44, 10); c.closePath(); },
    lin(-50, 0, 60, 0, [[0, '#ffcf7c'], [.5, C.skinB], [1, C.skinBD]]), { group: g + 'trunk', maxR: 8, dir: 'edge' });
  for (let k = 0; k < 7; k++) { const y = 90 + k * 26; S.tint(c => { c.moveTo(-40, y); c.quadraticCurveTo(0, y + 10, 40, y); c.lineTo(40, y + 4); c.quadraticCurveTo(0, y + 14, -40, y + 4); c.closePath(); }, 'rgba(150,80,20,.35)'); }
  // eyes + brows
  for (const sx of [-1, 1]) {
    S.fill(c => { c.moveTo(sx * 40, 0); c.quadraticCurveTo(sx * 62, -16, sx * 84, 0); c.quadraticCurveTo(sx * 62, 12, sx * 40, 0); c.closePath(); }, '#fbf4e8', { group: g + 'eye' + sx, maxR: 2.5 });
    S.fill(E(sx * 60, 0, 8, 8), '#2a1608', { group: g + 'iris' + sx, maxR: 2 });
    S.fill(E(sx * 57, -3, 2.5, 2.5), '#fff', { group: g + 'hl' + sx, maxR: 1.2 });
    S.line(c => { c.moveTo(sx * 38, -2); c.quadraticCurveTo(sx * 62, -20, sx * 88, -2); }, '#3a1a08', 4.5, { group: g + 'lid' + sx, maxR: 2 });
    S.line(c => { c.moveTo(sx * 36, -30); c.quadraticCurveTo(sx * 62, -44, sx * 92, -28); }, '#4a2410', 6, { group: g + 'brow' + sx, maxR: 2 });
  }
  S.fill(c => { c.moveTo(-46, 118); c.quadraticCurveTo(-30, 140, -14, 122); c.closePath(); }, '#c04a3a', { group: g + 'mouth', maxR: 2.5 });
}
// seated body below the head; head centre at (0,0); belly ~ (0,330)
export function gajBody(S, o = {}) {
  const g = o.g ?? '';
  // lotus seat
  for (let k = 0; k < 9; k++) { const x = -330 + k * 82, h = 120 - Math.abs(k - 4) * 12; S.fill(c => { c.moveTo(x - 50, 720); c.quadraticCurveTo(x - 46, 720 - h, x, 720 - h - 40); c.quadraticCurveTo(x + 46, 720 - h, x + 50, 720); c.closePath(); }, lin(0, 560, 0, 720, [[0, '#fbc0c8'], [1, '#d0607a']]), { group: g + 'lot' + k, maxR: 8, dir: 90 }); }
  S.fill(P([[-380, 700], [380, 700], [360, 760], [-360, 760]]), lin(0, 700, 0, 760, [[0, '#4a9a6a'], [1, '#1e5a3a']]), { group: g + 'lotB', maxR: 8, dir: 0 });
  // crossed legs in yellow dhoti
  S.fill(c => { c.moveTo(-300, 640); c.bezierCurveTo(-320, 540, -200, 480, 0, 490); c.bezierCurveTo(200, 480, 320, 540, 300, 640); c.bezierCurveTo(150, 680, -150, 680, -300, 640); c.closePath(); }, lin(-300, 0, 300, 0, [[0, '#d83a3a'], [.5, '#a81c28'], [1, '#6a0c18']]), { group: g + 'legs', maxR: 12, dir: 'edge' });
  S.fill(E(-120, 640, 60, 26, -.2), C.skinB, { group: g + 'footL', maxR: 5 }); S.fill(E(140, 600, 56, 24, .3), C.skinBD, { group: g + 'footR', maxR: 5 });
  S.fill(P([[-300, 626], [300, 626], [296, 648], [-296, 648]]), C.gold, { group: g + 'dbord', maxR: 4, dir: 0 });
  // torso + belly
  S.fill(c => { c.moveTo(-200, 170); c.bezierCurveTo(-120, 130, 120, 130, 200, 170); c.bezierCurveTo(230, 300, 260, 420, 220, 500); c.bezierCurveTo(120, 560, -120, 560, -220, 500); c.bezierCurveTo(-260, 420, -230, 300, -200, 170); c.closePath(); },
    rad(-60, 300, 20, 300, [[0, '#f6c070'], [.6, '#e09a3c'], [1, '#a8661a']]), { group: g + 'torso', maxR: 12, dir: 'edge' });
  S.fill(E(0, 380, 150, 130), rad(-40, 340, 10, 170, [[0, '#ffdc96'], [.7, C.skinB], [1, '#c8822a']]), { group: g + 'belly', maxR: 10, dir: 'edge' });
  S.fill(E(4, 400, 9, 9), C.skinBD, { group: g + 'navel', maxR: 2 });
  S.line(c => { c.moveTo(-160, 300); c.quadraticCurveTo(0, 520, 160, 300); }, '#3c8a52', 16, { group: g + 'snake', maxR: 4 });
  S.fill(c => { c.moveTo(-215, 175); c.bezierCurveTo(-150, 140, -110, 150, -90, 170); c.bezierCurveTo(-140, 260, -200, 330, -236, 420); c.bezierCurveTo(-250, 330, -240, 240, -215, 175); c.closePath(); }, lin(-240, 0, -90, 0, [[0, '#c81e2e'], [1, '#8a1020']]), { group: g + 'shawlL', maxR: 7, dir: 'edge' });
  S.fill(c => { c.moveTo(215, 175); c.bezierCurveTo(150, 140, 110, 150, 90, 170); c.bezierCurveTo(140, 260, 200, 330, 236, 420); c.bezierCurveTo(250, 330, 240, 240, 215, 175); c.closePath(); }, lin(90, 0, 240, 0, [[0, '#c81e2e'], [1, '#6a0c18']]), { group: g + 'shawlR', maxR: 7, dir: 'edge' });
  S.line(c => c.arc(0, 150, 130, .5, Math.PI - .5), C.gold, 14, { group: g + 'neckl', maxR: 3 });
  S.line(c => c.arc(0, 160, 160, .6, Math.PI - .6), '#f2f2e0', 8, { group: g + 'pearl', maxR: 2.5 });
  S.fill(E(0, 285, 18, 22), '#d8202c', { group: g + 'pend', maxR: 3 });
  // right hand (viewer left): raised in blessing; left (viewer right): bowl of modaks on the knee
  S.line(c => { c.moveTo(-200, 200); c.quadraticCurveTo(-300, 300, -300, 380); c.quadraticCurveTo(-310, 280, -310, 180); }, C.skinB, 64, { group: g + 'armR', maxR: 8 });
  S.fill(c => { c.moveTo(-350, 190); c.quadraticCurveTo(-354, 80, -310, 70); c.quadraticCurveTo(-266, 80, -268, 190); c.quadraticCurveTo(-290, 220, -310, 220); c.quadraticCurveTo(-336, 220, -350, 190); c.closePath(); }, '#ffd078', { group: g + 'palm', maxR: 6 });
  S.fill(E(-310, 150, 12, 12), '#d8301e', { group: g + 'pmark', maxR: 2.5 });
  S.line(c => { c.moveTo(200, 200); c.quadraticCurveTo(300, 320, 260, 480); }, C.skinBD, 64, { group: g + 'armL', maxR: 8 });
  S.fill(c => { c.moveTo(180, 470); c.quadraticCurveTo(260, 580, 340, 470); c.closePath(); }, lin(0, 470, 0, 560, [[0, '#f2c860'], [1, '#9a6818']]), { group: g + 'bowl', maxR: 6 });
  for (const [x, y] of [[220, 452], [260, 440], [300, 452], [240, 420], [280, 418], [260, 396]]) S.fill(c => { c.moveTo(x - 18, y + 14); c.quadraticCurveTo(x, y - 34, x + 18, y + 14); c.closePath(); }, '#fff2d8', { group: g + 'mod' + x + y, maxR: 3 });
  for (const sx of [-1, 1]) S.fill(P([[sx * 250, 240], [sx * 290, 224], [sx * 298, 250], [sx * 258, 266]]), C.gold, { group: g + 'band' + sx, maxR: 3 });
}
