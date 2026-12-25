// ปั้นดอกไม้ กระถาง กระดาษห่อ และแจกันของสวน (garden.js)  ใช้ทั้งตอนทำรูปใน flora/ และตอนวางช่อในห้อง 3D
// หน่วยเดียวกับห้องของจิบิ: ก้านดอกสูงราว 1 โคนอยู่ที่ 0  วัสดุยืมจากห้อง (matte gloss leaf) จึงได้แสงและผิวแบบเดียวกัน
// เพิ่มชนิดใหม่: เขียนฟังก์ชันใน HEAD แล้วเพิ่มข้อมูลใน KINDS ของ garden.js จากนั้นทำรูปใหม่
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { sin, cos, PI, max, abs } = Math, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), GOLD = 2.39996;

const mat4 = (p, r, s) => new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, 'YXZ')), typeof s === 'number' ? V(s, s, s) : V(...s));
/** รวมชิ้นที่ใช้วัสดุเดียวกันเป็นเมชเดียว  in(ตำแหน่ง, หมุน, ขนาด, fn) = ปั้นในพิกัดย่อย */
class Clay {
  constructor() { this.l = {}; this.m = new THREE.Matrix4(); }
  in(p, r, s, fn) { const was = this.m; this.m = was.clone().multiply(mat4(p, r, s)); fn(); this.m = was; }
  add(k, geo, c, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    const n = g.attributes.position.count, P = g.attributes.position, a = new Float32Array(n * 3), q = new THREE.Color(); if (typeof c !== 'function') q.set(c);
    for (let i = 0; i < n; i++) { if (typeof c === 'function') c(q, P.getX(i), P.getY(i), P.getZ(i)); q.toArray(a, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.m, mat4(p, r, s))); (this.l[k] ??= []).push(g);
  }
  into(o, M) { for (const k in this.l) { const m = new THREE.Mesh(mergeGeometries(this.l[k]), M[k]); m.castShadow = true; m.receiveShadow = k !== 'leaf'; o.add(m); } return o; }
}
const memo = {}, once = (k, f) => memo[k] ??= f();
const ball = (n = 14) => once('b' + n, () => new THREE.SphereGeometry(1, n, max(6, n * .7 | 0)));
const tube = (p, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => V(...q))), n, r, 9);
const lathe = (p, n = 48) => new THREE.LatheGeometry(new THREE.SplineCurve(p.map(q => new THREE.Vector2(...q))).getPoints(34), n);
const fade = (a, b, f) => { const A = new THREE.Color(a), B = new THREE.Color(b); return (q, x, y, z) => q.copy(A).lerp(B, Math.min(1, max(0, f(x, y, z)))); };
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
/** กลีบหรือใบที่โค้งได้ ยาวตาม +y กว้างตาม x งอเข้าหา +z   tip เล็ก = ปลายแหลม */
function blade(L, W, bend = .4, tip = .6, cup = .3) {
  const n = 12, m = 6, v = [], ix = [];
  for (let i = 0; i <= n; i++) { const s = i / n, a = bend * s, y = abs(bend) < .01 ? L * s : L * sin(a) / bend, z = abs(bend) < .01 ? 0 : L * (1 - cos(a)) / bend, w = W * Math.pow(max(0, sin(PI * Math.pow(s, .8))), tip); for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1; v.push(u * w, y, z + u * u * w * cup); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; ix.push(a, a + 1, a + m + 2, a, a + m + 2, a + m + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** กลีบอวบ: ทรงกลมแบน โคนอยู่ที่ 0 ชี้ +y */
const puff = (k, c, a, r0, L, W, T, lift = 0, c2 = mix(c, '#ffffff', .35)) => k.in([0, 0, 0], [0, 0, -a], 1, () => k.in([0, r0, 0], [lift, 0, 0], 1, () => k.add('matte', ball(14), fade(mix(c, '#b0566e', .10), c2, (x, y) => y * .5 + .5), [0, L, 0], [0, 0, 0], [W, L, T])));

const G1 = '#6fb98a', G2 = '#a8dba6', DEEP = '#57a37c';
/* หัวดอก: หันหน้าไป +z กลางดอกอยู่ที่ 0  ดอกที่ชูขึ้นใช้ up */
const HEAD = {
  daisy(k, c) { for (let i = 0; i < 13; i++) puff(k, c, i / 13 * TAU, .035, .062, .027, .013, .18); k.add('matte', ball(18), fade('#f5b73c', '#ffdf7a', (x, y) => y * .5 + .5), [0, 0, .018], [0, 0, 0], [.050, .050, .030]); },
  tulip(k, c) { const d = mix(c, '#a03a5a', .14), l = mix(c, '#fff6e8', .30); for (const [n, r, w, o] of [[3, .030, .064, 0], [3, .040, .070, PI / 3]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + o; k.add('matte', ball(18), fade(d, l, (x, y) => y * .55 + .45), [sin(a) * r, .035, cos(a) * r], [-.10, a, 0], [w, .125, .046]); } },
  poppy(k, c) { const d = mix(c, '#8a2f4a', .22); for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) k.in([0, 0, r * .012], [0, 0, i / 4 * TAU + r * PI / 4], 1, () => k.add('leaf', blade(.150 - r * .02, .092, .95, .42, .25), fade(d, mix(c, '#ffffff', .18), (x, y) => y * 9), [0, .006, 0], [.30, 0, 0])); k.add('matte', ball(14), '#5d5470', [0, 0, .030], [0, 0, 0], [.030, .030, .026]); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, q = i % 2 ? .050 : .042; k.add('matte', ball(8), '#ffe08a', [sin(a) * q, cos(a) * q, .042], [0, 0, 0], .0085); } },
  sunflower(k, c) { for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) k.in([0, 0, -r * .014], [0, 0, i / 16 * TAU + r * PI / 16], 1, () => k.add('leaf', blade(.115 + r * .014, .030, .35, .75, .5), fade(mix(c, '#d0672a', .30), mix(c, '#fff3b0', .25), (x, y) => y * 8 - .2), [0, .055, 0], [.10, 0, 0])); k.add('matte', ball(22), fade('#7a5138', '#a06f4a', (x, y, z) => z), [0, 0, .004], [0, 0, 0], [.082, .082, .036]); for (let i = 1; i < 46; i++) { const q = Math.sqrt(i / 46) * .070, a = i * GOLD; k.add('matte', ball(6), i % 3 ? '#8f6244' : '#c99461', [sin(a) * q, cos(a) * q, .004 + .036 * Math.sqrt(max(0, 1 - (q / .082) ** 2))], [0, 0, 0], .0075); } },
  lavender(k, c) { for (let r = 0; r < 8; r++) { const y = -.17 + r * .044, q = .034 * (1 - r * .085), n = r > 6 ? 3 : 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + r * .52; k.add('matte', ball(10), fade(mix(c, '#5b4a9a', .18), mix(c, '#ffffff', .32), (x, y) => y * .5 + .5), [sin(a) * q, y, cos(a) * q], [.5, a, 0], [.019, .027, .019]); } } k.add('matte', ball(10), mix(c, '#ffffff', .3), [0, .172, 0], [0, 0, 0], [.014, .022, .014]); },
  rose(k, c) { whorl(k, c, [[3, .012, .052, .05, .034], [4, .030, .058, .28, .046], [5, .050, .060, .62, .056], [6, .062, .058, 1.05, .060]]); },
  peony(k, c) { whorl(k, c, [[5, .030, .046, .10, .026], [7, .044, .054, .38, .032], [8, .056, .060, .70, .040], [9, .066, .064, 1.02, .048], [9, .070, .066, 1.35, .054]]); for (let i = 0; i < 12; i++) { const a = i * GOLD, q = .009 * Math.sqrt(i); k.add('matte', ball(8), '#ffe08a', [sin(a) * q, .070, cos(a) * q], [0, 0, 0], .0085); } },
  lily(k, c) { for (let i = 0; i < 6; i++) k.in([0, 0, i % 2 * .010], [0, 0, i / 6 * TAU], 1, () => { const w = i % 2 ? .048 : .040; k.add('leaf', blade(.185, w, -1.0, .62, .35), fade(mix(c, '#bfe08a', .35), mix(c, '#ffffff', .15), (x, y) => y * 14), [0, .004, 0], [.95, 0, 0]); for (let j = 0; j < 4; j++) k.add('matte', ball(6), mix(c, '#b8476a', .55), [(j % 2 - .5) * .020, .050 + j * .011, .066 + j * .006], [0, 0, 0], .0042); }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5, x = sin(a) * .040, y = cos(a) * .040; k.add('matte', tube([[0, 0, .01], [x * .5, y * .5, .07], [x, y, .115]], .0036, 8), '#d9efc0'); k.add('matte', ball(8), '#d9884a', [x, y, .117], [0, 0, a], [.012, .006, .006]); } },
  hydrangea(k, c) { for (let i = 0; i < 58; i++) { const y = 1 - 1.86 * (i + .5) / 58, q = Math.sqrt(1 - y * y), a = i * GOLD, n = V(sin(a) * q, y, cos(a) * q), R = .128, e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n), 'YXZ'), cc = mix(c, ['#ffffff', '#b9a4f2', '#ffd3e2'][i % 3], .10 + (i * 7 % 5) * .07); k.in([n.x * R, n.y * R * .92, n.z * R], [e.x, e.y, e.z + i], 1, () => { for (let j = 0; j < 4; j++) { const b = j * PI / 2; k.add('matte', ball(8), cc, [sin(b) * .019, cos(b) * .019, .004], [0, 0, 0], [.020, .020, .008]); } k.add('matte', ball(6), '#fff3c4', [0, 0, .011], [0, 0, 0], .0065); }); } k.add('matte', ball(16), mix(c, '#6f9ac8', .2), [0, 0, 0], [0, 0, 0], .115); },
  /* พันธุ์ที่แมวคาบมาให้ */
  paw(k, c) { for (let i = 0; i < 9; i++) puff(k, mix(c, '#ffffff', .55), i / 9 * TAU, .050, .054, .044, .020, .12); k.add('matte', ball(22), mix(c, '#ffffff', .72), [0, 0, .004], [0, 0, 0], [.100, .100, .030]); k.add('gloss', ball(18), c, [0, -.022, .032], [0, 0, 0], [.044, .034, .016]); for (const [x, y] of [[-.052, .018], [-.020, .046], [.020, .046], [.052, .018]]) k.add('gloss', ball(12), c, [x, y, .030], [0, 0, -x * 6], [.0155, .0195, .012]); },
  star(k, c) { const s = new THREE.Shape(), P = []; for (let i = 0; i < 10; i++) { const a = i * PI / 5, r = i % 2 ? .072 : .122; P.push([sin(a) * r, cos(a) * r]); } for (let i = 0; i < 10; i++) { const a = P[i], b = P[(i + 1) % 10], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; i ? s.quadraticCurveTo(...a, ...m) : s.moveTo(...m); } s.quadraticCurveTo(...P[0], (P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2); const g = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .024, bevelThickness: .026, bevelSegments: 6, curveSegments: 10 }); k.add('gloss', g, fade(c, mix(c, '#ffffff', .55), (x, y) => y * 4 + .4), [0, 0, -.01]); for (const x of [-.030, .030]) { k.add('matte', ball(10), '#4a4a66', [x, .006, .040], [0, 0, 0], [.0085, .011, .005]); k.add('matte', ball(10), '#ffb0c0', [x * 1.75, -.016, .038], [0, 0, 0], [.012, .008, .004]); } },
  cloud(k, c) { for (const [x, y, z, r] of [[0, .02, 0, .088], [-.085, -.012, 0, .062], [.085, -.012, 0, .064], [-.045, .058, -.01, .062], [.050, .055, -.01, .058], [0, -.030, .030, .060], [-.045, -.030, .030, .050], [.048, -.030, .028, .050]]) k.add('matte', ball(18), fade(c, mix(c, '#ffffff', .75), (x, y) => y * .6 + .5), [x, y, z], [0, 0, 0], r); for (let i = 0; i < 5; i++) { const a = (i - 2) * .55 + PI; k.add('leaf', blade(.085, .022, .5, .8), '#c9a27a', [sin(a) * .03, -.055, -.004], [0, 0, -a]); } }
};
/* กลีบซ้อนแบบกุหลาบ  วง = [จำนวนกลีบ, ห่างจากกลาง, สูง, แบะออก, กว้าง] จากในออกนอก */
function whorl(k, c, rings) {
  const d = mix(c, '#a03560', .20), l = mix(c, '#ffffff', .30); k.add('matte', ball(14), d, [0, .030, 0], [0, 0, 0], [.036, .046, .036]);
  rings.forEach(([n, q, h, lean, w], j) => { const u = j / (rings.length - 1); for (let i = 0; i < n; i++) k.in([0, 0, 0], [0, i / n * TAU + j * 1.1, 0], 1, () => k.in([0, .012 - u * .020, q], [lean, 0, 0], 1, () => k.add('matte', ball(16), fade(mix(d, c, .3 + u * .5), l, (x, y) => y * .7 + .2), [0, h * .72, 0], [-.22, 0, 0], [w, h, .013]))); });
}
/* ชูขึ้น = หัวดอกตั้งตามก้าน  ที่เหลือหันหาเรา   tilt = เงยขึ้นเล็กน้อย */
const POSE = { tulip: [.90, 0], lavender: [.94, 0], rose: [.94, .72], peony: [.93, .85], hydrangea: [.92, 0], cloud: [.94, 0] };
const LEAF = { tulip: [[.02, .52, .038, .34, .8], [.05, .42, .036, -.40, .8]], lavender: [[.10, .30, .012, .5, .9], [.16, .28, .012, -.5, .9], [.24, .24, .011, .4, .9], [.05, .30, .012, -.35, .9]], lily: [[.22, .22, .026, .9, .8], [.32, .21, .026, -.9, .8], [.46, .19, .024, .9, .8], [.58, .17, .022, -.9, .8]], sunflower: [[.34, .20, .070, 1.05, .6], [.50, .18, .062, -1.05, .6]], daisy: [[.18, .16, .024, .8, .7], [.30, .15, .022, -.8, .7]] };
/** หนึ่งก้าน  o: { bud } ยังตูม  { bare } ไม่มีใบ (ใช้ในช่อ) */
export function stem(k, id, c, o = {}) {
  const [y, tilt] = POSE[id] || [.93, null], th = id === 'sunflower' ? .017 : id === 'lavender' ? .008 : .0115, top = o.bud ? y * .86 : y;
  k.add('matte', tube([[0, 0, 0], [.012, top * .4, 0], [-.006, top * .8, 0], [0, top, 0]], th), fade(DEEP, G2, (x, q) => q));
  if (!o.bare) for (const [h, L, W, a, tip] of LEAF[id] || [[.28, .19, .050, .95, .6], [.46, .17, .044, -.95, .6]]) k.add('leaf', blade(L, W, .55, tip), fade(G1, G2, (x, q) => q / L), [.006, h * top, .006], [.35, a > 0 ? .35 : -.35, -a]);
  if (o.bud) {
    const b = id === 'lavender' || id === 'sunflower' ? 1.15 : 1; k.in([0, top + .035, 0], [0, 0, 0], b, () => { k.add('matte', ball(18), fade(mix(c, G2, .35), c, (x, q) => q * .8 + .3), [0, .020, 0], [0, 0, 0], [.044, .070, .044]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.add('leaf', blade(.080, .026, .75, .6), fade(G1, G2, (x, q) => q * 12), [sin(a) * .018, -.045, cos(a) * .018], [.55, a, 0]); } }); return;
  }
  const front = tilt === null; if (front) { k.add('matte', ball(14), G1, [0, top, -.012], [0, 0, 0], [.034, .034, .024]); if (id === 'lily') k.add('matte', tube([[0, top - .03, -.02], [0, top, .0], [0, top + .005, .02]], .020, 8), fade(G2, c, (x, q, z) => z * 20)); } else if (id !== 'lavender') k.add('matte', ball(14), G1, [0, top - (id === 'tulip' ? .055 : id === 'cloud' ? .05 : .075), 0], [0, 0, 0], [.034, .024, .034]);
  k.in([0, top + (id === 'tulip' ? .02 : 0), front ? .012 : 0], [front ? -.22 : tilt, 0, 0], id === 'hydrangea' ? 1.12 : 1.18, () => HEAD[id](k, c));
}
export const sprout = (k, big) => { if (!big) { k.add('matte', tube([[0, 0, 0], [.004, .10, 0], [0, .16, 0]], .010), G2); for (const s of [-1, 1]) k.add('leaf', blade(.10, .036, .7, .55), fade(G1, '#c4ebb8', (x, y) => y * 10), [0, .15, 0], [.25, 0, -s * 1.05]); return; } for (const [x, h, r] of [[0, .40, 0], [-.05, .28, .28], [.055, .30, -.26]]) k.in([x, 0, 0], [0, 0, r], 1, () => { k.add('matte', tube([[0, 0, 0], [.005, h * .5, 0], [0, h, 0]], .010), fade(DEEP, G2, (a, y) => y * 2)); for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; k.add('leaf', blade(.13, .036, .6, .6), fade(G1, '#b9e6b0', (a, y) => y * 8), [0, h * (.4 + i * .18), .004], [.3, 0, -s * (1.0 - i * .12)]); } k.add('leaf', blade(.10, .030, .5, .6), '#b9e6b0', [0, h - .01, 0], [.2, 0, 0]); }); };

/* กระถาง ปากอยู่ที่ y = .40 */
const POTS = { clay: ['#e9a585', '#f6c9ae', '#dd9373'], sky: ['#8fc4fb', '#cfe6ff', '#ffffff'], pink: ['#ffb3c4', '#ffdbe3', '#ffffff'], mint: ['#8fd9c0', '#cff1e4', '#ffffff'], cat: ['#fdeedd', '#fffaf2', '#ffb3c4'], night: ['#8f86d8', '#c5bdf5', '#ffe29a'] };
export function pot(k, id) {
  const [a, b, c] = POTS[id]; k.add('gloss', lathe([[0, 0], [.13, 0], [.165, .02], [.205, .16], [.232, .30], [.226, .325], [0, .325]]), fade(a, b, (x, y) => y * 3)); k.add('gloss', lathe([[.20, .300], [.252, .305], [.266, .335], [.262, .380], [.240, .400], [.205, .392], [0, .37]]), id === 'clay' || id === 'cat' || id === 'night' ? fade(a, b, (x, y) => (y - .3) * 9) : c);
  const on = (ang, y, r = .012) => { const q = .160 + y * .245; return [sin(ang) * (q + r), y, cos(ang) * (q + r)]; };
  if (id === 'cat') { for (const s of [-1, 1]) { k.add('gloss', new THREE.ConeGeometry(.055, .10, 20), a, [s * .165, .425, .09], [0, 0, -s * .30], [1, 1, .55]); k.add('matte', new THREE.ConeGeometry(.030, .06, 16), c, [s * .163, .418, .118], [0, 0, -s * .30], [1, 1, .4]); k.add('matte', ball(10), '#4a4a66', on(s * .34, .185, .006), [0, s * .34, 0], [.013, .017, .008]); k.add('matte', ball(10), c, on(s * .56, .145, .004), [0, s * .56, 0], [.022, .013, .006]); for (const d of [-.02, .012]) k.add('matte', tube([on(s * .72, .165 + d, .008), on(s * .98, .172 + d * 1.6, .012)], .0032, 4), '#c9bfb4'); } k.add('matte', ball(10), '#ff9fb0', on(0, .160, .010), [0, 0, 0], [.012, .008, .008]); }
  else if (id === 'night') for (let i = 0; i < 11; i++) { const g = i * .24 - 1.2, y = .05 + (i * .618 % 1) * .22; k.add('matte', ball(8), i % 3 ? '#fff6d8' : c, on(g, y, .002), [0, g, 0], i % 3 ? .008 : .015); }
  else if (id === 'sky') for (const [g, y, s] of [[-.45, .13, 1], [.55, .20, .8]]) for (const [dx, dy, r] of [[-.12, 0, .024], [0, .012, .032], [.13, 0, .025]]) k.add('matte', ball(12), '#ffffff', on(g + dx * s, y + dy, -.004), [0, g, 0], [r * s, r * s, .012]);
  else if (id === 'pink') { const g = new THREE.Shape(); g.moveTo(0, -.045); g.bezierCurveTo(-.085, .005, -.050, .062, 0, .024); g.bezierCurveTo(.050, .062, .085, .005, 0, -.045); k.add('gloss', new THREE.ExtrudeGeometry(g, { depth: .004, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 4, curveSegments: 14 }), '#ffffff', on(0, .165, -.004), [.24, 0, 0]); }
  else if (id === 'mint') for (let i = -3; i < 4; i++) k.add('matte', ball(10), '#ffffff', on(i * .33, .16, -.001), [0, i * .33, 0], [.017, .017, .007]);
}

/* กระดาษห่อ: แผ่นหลังสูง แผ่นหน้าต่ำ ผูกโบว์ที่ y = .30 */
const cone = (y0, y1, r0, r1, a0, a1, wav, rise, lit) => { const n = 60, m = 14, v = [], ix = []; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const s = i / m, u = j / n, a = a0 + (a1 - a0) * u, e = sin(u * PI), y = y0 + (y1 - y0) * s * (1 - rise + rise * Math.pow(e, .8)), r = (r0 + (r1 - r0) * s) * (1 + s * s * wav * cos(a * 9)); v.push(sin(a) * r, y, cos(a) * r); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; ix.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); if (lit) { const N = g.attributes.normal; for (let i = 0; i < N.count; i++) { const n = V(N.getX(i), N.getY(i) + 1.15, N.getZ(i)).normalize(); N.setXYZ(i, n.x, n.y, n.z); } } return g; }; // lit = แสงตกจากบน กระดาษด้านนอกจะได้ไม่หม่น
const WRAPS = { cream: ['#fff3dc', '#f3b7a4'], pink: ['#ffd0db', '#f27d9b'], sky: ['#cfe5ff', '#5b9bf5'], kraft: ['#dcb88f', '#fff6ea'], lav: ['#ddd3fb', '#8f7de0'] };
export function wrap(k, id, front) {
  const [c, rb] = WRAPS[id], sh = mix(c, '#7a6a90', .13);
  if (!front) return k.add('leaf', cone(.27, .86, .055, .40, PI - 1.75, PI + 1.75, .035, .28), fade(sh, mix(c, '#ffffff', .35), (x, y) => (y - .3) * 2));
  k.add('leaf', cone(.27, .66, .060, .35, -1.62, .50, .03, .40, 1), fade(sh, c, (x, y) => (y - .28) * 3)); k.add('leaf', cone(.27, .64, .064, .345, -.35, 1.66, .03, .40, 1), fade(sh, mix(c, '#ffffff', .4), (x, y) => (y - .28) * 3)); k.add('leaf', cone(.30, .04, .058, .150, -1.7, 1.7, .05, .1), fade(sh, c, (x, y) => (.3 - y) * 4));
  k.add('gloss', new THREE.TorusGeometry(.062, .016, 10, 30), rb, [0, .285, 0], [PI / 2, 0, 0]); for (const s of [-1, 1]) { k.add('gloss', ball(18), fade(mix(rb, '#7a2f50', .15), mix(rb, '#ffffff', .25), (x, y) => y * .5 + .5), [s * .072, .298, .080], [0, s * -.2, s * .30], [.064, .036, .022]); k.add('gloss', blade(.17, .020, .3, .25), rb, [s * .012, .280, .085], [0, 0, PI - s * .38]); } k.add('gloss', ball(14), rb, [0, .288, .090], [0, 0, 0], [.024, .022, .018]);
}
/** ตำแหน่งดอกในช่อ i จาก n: [เอียงซ้ายขวา, ยาว, หน้าหลัง]  หน้าจอกับห้อง 3D ใช้ตัวเดียวกัน (garden.js มีสำเนาเป็น fan) */
export const fan = (i, n) => { const back = Math.ceil(n * .5), b = i < back, m = b ? back : n - back, j = b ? i : i - back, u = m > 1 ? j / (m - 1) * 2 - 1 : 0; return [u * (b ? .50 : .34) * Math.min(1, .45 + n * .08), b ? 1 - abs(u) * .06 : .84 - abs(u) * .04, b ? -1 : 1]; };
/** แจกันกับช่อดอกไม้ สำหรับวางในห้อง   list = [[ชนิด, สี]] */
export function vase(list, M) {
  const k = new Clay(); k.add('gloss', lathe([[0, 0], [.09, 0], [.125, .03], [.140, .12], [.110, .22], [.070, .29], [.088, .335], [.078, .335], [.06, .30], [0, .28]]), fade('#a9d2fb', '#f4f9ff', (x, y) => y * 3.2));
  list.forEach(([id, c], i) => { const [a, l, z] = fan(i, list.length); k.in([0, .10, 0], [z * .16, 0, -a * .85], l * .74, () => stem(k, id, c, { bare: i % 2 })); }); return k.into(new THREE.Group(), M);
}
export { Clay, HEAD, POTS, WRAPS };
