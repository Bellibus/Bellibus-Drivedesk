// src/chibi.js
import * as THREE14 from "three";

// src/life.js
import * as THREE5 from "three";

// src/kit.js
import * as THREE from "three";
var { sin, cos, PI, abs, min, max, exp, hypot, atan2 } = Math;
var clamp = (x, a, b) => min(b, max(a, x));
var lerp = (a, b, t) => a + (b - a) * t;
var ss = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
var rand = (a, b) => a + Math.random() * (b - a);
var pick = (a) => a[Math.random() * a.length | 0];
var V3 = (x, y, z) => new THREE.Vector3(x, y, z);
var wrap = (a) => {
  while (a > PI) a -= 2 * PI;
  while (a < -PI) a += 2 * PI;
  return a;
};
var FT;
var FURN = 8;
function furTex() {
  if (FT) return FT;
  const S = 64, N = FURN, c = S / N, d = new Uint8Array(S * S * S * 2), P3 = new Float32Array(N * N * N * 4);
  let sd = 7;
  const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < P3.length; i++) P3[i] = r();
  for (let z = 0, o = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++, o += 2) {
    const X = x / c, Y = y / c, Z = z / c, ix = Math.floor(X - 0.5), iy = Math.floor(Y - 0.5), iz = Math.floor(Z - 0.5);
    let b = 9, g = 0;
    for (let k = 0; k < 8; k++) {
      const a = ix + (k & 1), e = iy + (k >> 1 & 1), f = iz + (k >> 2), q2 = ((f + N) % N * N * N + (e + N) % N * N + (a + N) % N) * 4, u = a + 0.15 + P3[q2] * 0.7 - X, v = e + 0.15 + P3[q2 + 1] * 0.7 - Y, w = f + 0.15 + P3[q2 + 2] * 0.7 - Z, l = u * u + v * v + w * w;
      if (l < b) {
        b = l;
        g = P3[q2 + 3];
      }
    }
    d[o] = min(255, Math.sqrt(b) * 255);
    d[o + 1] = g * 255;
  }
  FT = new THREE.Data3DTexture(d, S, S, S);
  FT.format = THREE.RGFormat;
  FT.type = THREE.UnsignedByteType;
  FT.wrapS = FT.wrapT = FT.wrapR = THREE.RepeatWrapping;
  FT.magFilter = THREE.LinearFilter;
  FT.minFilter = THREE.LinearMipmapLinearFilter;
  FT.generateMipmaps = true;
  FT.unpackAlignment = 1;
  FT.needsUpdate = true;
  return FT;
}
var FUR_FRAG = (f) => `vec2 ft=texture(uFur,vR*${(f / FURN).toFixed(3)}).rg; float rn=ft.g; float len=.42+.58*rn; float rad=.70*(1.-vS/len*.80); float fpx=length(fwidth(vR))*${f.toFixed(1)}; float w=max(.05,fpx*.35); float al=smoothstep(rad+w,rad-w,ft.r)*smoothstep(len+.10,len-.10,vS); al=mix(al,(1.-vS)*.62,smoothstep(.7,1.9,fpx));`;
function shellGeo(g, N, useB = true) {
  const at = g.attributes, n = at.position.count, bk = at.aBake, ix = [];
  for (let i = 0; i < g.index.count; i += 3) {
    const a = g.index.getX(i), b = g.index.getX(i + 1), c = g.index.getX(i + 2);
    if (!useB || max(bk.getZ(a), bk.getZ(b), bk.getZ(c)) > 0.04) ix.push(a, b, c);
  }
  const o = new THREE.BufferGeometry();
  for (const k of ["position", "normal", "aBake", "color", "skinIndex", "skinWeight"]) {
    if (!at[k]) continue;
    const s = at[k].itemSize, arr = k === "skinIndex" ? new Uint8Array(n * N * s) : new Float32Array(n * N * s);
    const A = at[k], plain = !A.isInterleavedBufferAttribute && !A.normalized && A.array.length === n * s;
    if (plain) arr.set(A.array);
    else for (let i = 0, o2 = 0; i < n; i++) for (let j = 0; j < s; j++) arr[o2++] = A.getComponent(i, j);
    for (let q2 = 1; q2 < N; q2++) arr.copyWithin(q2 * n * s, 0, n * s);
    o.setAttribute(k, new THREE.BufferAttribute(arr, s));
  }
  const sh = new Float32Array(n * N), id = new Uint32Array(ix.length * N);
  for (let q2 = 0; q2 < N; q2++) {
    sh.fill((q2 + 1) / N, q2 * n, (q2 + 1) * n);
    for (let i = 0; i < ix.length; i++) id[q2 * ix.length + i] = ix[i] + q2 * n;
  }
  o.setAttribute("aSh", new THREE.BufferAttribute(sh, 1));
  o.setIndex(new THREE.BufferAttribute(id, 1));
  o.userData.per = ix.length;
  return o;
}
var Follow = class {
  constructor(k) {
    this.k = k;
    this.x = {};
    this.v = {};
  }
  apply(c, dt) {
    const n = dt > 0.017 ? 2 : 1, h = dt / n;
    for (const i in c) {
      const k = this.k[i];
      if (!k || this.x[i] === void 0) {
        this.x[i] = c[i];
        this.v[i] = 0;
        continue;
      }
      const d = 2 * Math.sqrt(k) * 0.62;
      for (let q2 = 0; q2 < n; q2++) {
        this.v[i] += (k * (c[i] - this.x[i]) - d * this.v[i]) * h;
        this.x[i] += this.v[i] * h;
      }
    }
    return this.x;
  }
  snap() {
    this.x = {};
  }
};
var Blend = class {
  constructor(rest) {
    this.k = Object.keys(rest);
    this.cur = { ...rest };
    this.vel = {};
    this.off = {};
    this.ov = {};
    for (const k of this.k) this.vel[k] = this.off[k] = this.ov[k] = 0;
    this.t = 1;
    this.T = 1;
    this.fresh = false;
  }
  start(T3) {
    this.T = T3;
    this.t = 0;
    this.fresh = true;
  }
  apply(p, dt) {
    const c = this.cur;
    if (this.fresh) {
      this.fresh = false;
      for (const k of this.k) {
        this.off[k] = c[k] - p[k];
        this.ov[k] = clamp(this.vel[k], -6, 6) * this.T;
      }
    }
    this.t = min(1, this.t + dt / this.T);
    const u = this.t, a = 1 - u, h0 = (1 + 2 * u) * a * a, h1 = u * a * a;
    for (const k of this.k) {
      const n = p[k] + (u < 1 ? this.off[k] * h0 + this.ov[k] * h1 : 0);
      if (dt > 0) this.vel[k] = lerp(this.vel[k], (n - c[k]) / dt, 0.5);
      c[k] = n;
    }
    return c;
  }
};

// src/shapes.js
import * as THREE2 from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
var C = { floor: "#a9cdf5", white: "#fbfdff", cream: "#fff6e6", wood: "#f3e4cc", oak: "#d9b48a", walnut: "#a97c5c", sky: "#7dbdfc", sky2: "#b9dcff", cyan: "#8df3ff", navy: "#33588a", leaf: "#8ccf9c", leaf2: "#b2e2b4", leaf3: "#68b58a", pink: "#ffc4d0", yel: "#ffe29a", lav: "#cfc3f7", mint: "#bfead9", red: "#ee8b80", dark: "#3f4766", soil: "#a98b78" };
var Kit = class {
  // รวมชิ้นที่ใช้วัสดุเดียวกันเป็นเมชเดียว วาดน้อยครั้ง
  constructor() {
    this.l = {};
  }
  add(k, g, c, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    const fz = k.startsWith("fuzz");
    if (fz && g.index) g = g.clone();
    else g = g.index ? g.toNonIndexed() : g.clone();
    if (fz && !g.index) {
      const c2 = g.attributes.position.count, ix = new Uint32Array(c2);
      for (let i = 0; i < c2; i++) ix[i] = i;
      g.setIndex(new THREE2.BufferAttribute(ix, 1));
    }
    for (const a2 of Object.keys(g.attributes)) if (a2 !== "position" && a2 !== "normal") g.deleteAttribute(a2);
    g.applyMatrix4(new THREE2.Matrix4().compose(V3(...p), new THREE2.Quaternion().setFromEuler(new THREE2.Euler(...r)), typeof s === "number" ? V3(s, s, s) : V3(...s)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3), P3 = g.attributes.position, N = g.attributes.normal, q2 = new THREE2.Color(), f = typeof c === "function" ? c : null;
    if (!f) q2.set(c);
    for (let i = 0; i < n; i++) {
      if (f) f(q2, P3.getX(i), P3.getY(i), P3.getZ(i), N.getY(i));
      q2.toArray(a, i * 3);
    }
    g.setAttribute("color", new THREE2.BufferAttribute(a, 3));
    (this.l[k] ??= []).push(g);
    return this;
  }
  // ชั้นที่ลงท้าย A ใช้วัสดุสีที่เลือกได้ของช่องนั้น (A.matte, A.fur)
  into(o, mats, A) {
    for (const f of this.steps(o, mats, A)) f();
    return o;
  }
  steps(o, mats, A) {
    return Object.keys(this.l).map((k) => () => {
      const own = k.endsWith("A"), t = own ? k.slice(0, -1) : k, S = own ? A : mats;
      let g = mergeGeometries(this.l[k]);
      if (t === "fuzz") {
        g.setAttribute("aBake", new THREE2.BufferAttribute(new Float32Array(g.attributes.position.count * 4).fill(1), 4));
        const f = new THREE2.Mesh(shellGeo(g, 6), S.fur);
        f.receiveShadow = true;
        f.renderOrder = 1;
        o.add(f);
      }
      const m = new THREE2.Mesh(g, S[t === "fuzz" ? "matte" : t]);
      m.castShadow = m.receiveShadow = t !== "glow";
      o.add(m);
    });
  }
};
var memo = {};
var mm = (k, f) => memo[k] ??= f();
var box = (w, h, d, r = 0.04) => mm(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, min(w, h, d) < 0.03 || w * h * d < 2e-4 ? 1 : max(w, h, d) < 0.7 ? 2 : 3, min(r, w / 2.01, h / 2.01, d / 2.01)));
var sph = (r, n = r < 0.07 ? 12 : 22) => mm(`s${r},${n}`, () => new THREE2.SphereGeometry(r, n, n * 0.7 | 0));
var cap = (r, l) => mm(`c${r},${l}`, () => new THREE2.CapsuleGeometry(r, l, r < 0.03 ? 3 : 5, r < 0.03 ? 10 : 16));
var lathe = (p, n = 40) => new THREE2.LatheGeometry(new THREE2.SplineCurve(p.map((q2) => new THREE2.Vector2(...q2))).getPoints(28), n);
var tube = (p, r, n = 40) => new THREE2.TubeGeometry(new THREE2.CatmullRomCurve3(p.map((q2) => V3(...q2))), n, r, r < 0.012 ? 6 : 12);
var tone = (a, b, y0, y1) => {
  const A = new THREE2.Color(a), B = new THREE2.Color(b);
  return (q2, x, y) => q2.copy(A).lerp(B, ss(y0, y1, y));
};
function leaf(L, W2, bend2 = 0.5) {
  const n = 12, m = 6, g = new THREE2.BufferGeometry(), v = [], ix = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, y = L * (s - bend2 * bend2 * s ** 3 / 6), z = L * bend2 * s * s / 2, w = W2 * Math.pow(max(0, sin(PI * Math.pow(s, 0.82))), 0.58);
    for (let j = 0; j <= m; j++) {
      const u = j / m * 2 - 1, e = abs(u);
      v.push(u * w, y + e * e * W2 * 0.1, z - (1 - e * e) * W2 * 0.1 * sin(PI * s) + e * e * W2 * 0.16);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = i * (m + 1) + j;
    ix.push(a, a + 1, a + m + 2, a, a + m + 2, a + m + 1);
  }
  g.setAttribute("position", new THREE2.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
function star(R3, d, q2 = 0.6) {
  const s = new THREE2.Shape(), P3 = [];
  for (let i = 0; i < 10; i++) {
    const a = i * PI / 5, r = i % 2 ? R3 * q2 : R3;
    P3.push([sin(a) * r, cos(a) * r]);
  }
  for (let i = 0; i < 10; i++) {
    const a = P3[i], b = P3[(i + 1) % 10], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    i ? s.quadraticCurveTo(a[0], a[1], m[0], m[1]) : s.moveTo(m[0], m[1]);
  }
  s.quadraticCurveTo(P3[0][0], P3[0][1], (P3[0][0] + P3[1][0]) / 2, (P3[0][1] + P3[1][1]) / 2);
  const g = new THREE2.ExtrudeGeometry(s, { depth: d * 0.1, bevelEnabled: true, bevelSize: d * 0.5, bevelThickness: d * 0.5, bevelSegments: R3 < 0.06 ? 2 : 6, curveSegments: R3 < 0.06 ? 4 : 10 });
  g.translate(0, 0, -d * 0.05);
  return g;
}

// src/items.js
import * as THREE4 from "three";

// src/season.js
import * as THREE3 from "three";
var SEASONS = [{ id: "auto", name: "ตามวันที่" }, { id: "none", name: "ไม่วาง" }, { id: "xmas", name: "คริสต์มาส" }, { id: "newyear", name: "ปีใหม่" }, { id: "valentine", name: "วาเลนไทน์" }, { id: "songkran", name: "สงกรานต์" }, { id: "loy", name: "ลอยกระทง" }, { id: "halloween", name: "ฮาโลวีน" }];
function seasonOf(d = /* @__PURE__ */ new Date()) {
  const m = d.getMonth() + 1, a = d.getDate(), k = m * 100 + a;
  if (k >= 1201 && k <= 1226) return "xmas";
  if (k >= 1227 || k <= 107) return "newyear";
  if (k >= 207 && k <= 215) return "valentine";
  if (k >= 408 && k <= 417) return "songkran";
  if (k >= 1024 && k <= 1031) return "halloween";
  if (m === 11) {
    const S = 29.530588853, D = 864e5, f0 = Date.UTC(2e3, 0, 21, 4, 40), s = Date.UTC(d.getFullYear(), 10, 1) - 7 * 36e5, f = f0 + Math.ceil((s - f0) / D / S) * S * D, q2 = new Date(f + 7 * 36e5).getUTCDate();
    if (a >= q2 - 5 && a <= q2 + 1) return "loy";
  }
  return "none";
}
var heart = (s) => {
  const h = new THREE3.Shape();
  h.moveTo(0, -0.9 * s);
  h.bezierCurveTo(-1.75 * s, 0.1 * s, -1 * s, 1.25 * s, 0, 0.48 * s);
  h.bezierCurveTo(1 * s, 1.25 * s, 1.75 * s, 0.1 * s, 0, -0.9 * s);
  return h;
};
var puffy = (s, d) => new THREE3.ExtrudeGeometry(heart(s), { depth: d * 0.1, bevelEnabled: true, bevelSize: d * 0.55, bevelThickness: d * 0.5, bevelSegments: s < 0.06 ? 3 : 7, curveSegments: s < 0.06 ? 8 : 16 }).translate(0, 0, -d * 0.05);
var gift = (k, x, z, w, h, d, c, r, ry = 0) => {
  k.add("gloss", box(w, h, d, 0.02), c, [x, h / 2, z], [0, ry, 0]);
  k.add("gloss", box(w * 0.16, h + 8e-3, d + 8e-3, 6e-3), r, [x, h / 2, z], [0, ry, 0]);
  k.add("gloss", box(w + 8e-3, h + 8e-3, d * 0.16, 6e-3), r, [x, h / 2, z], [0, ry, 0]);
  for (const s of [-1, 1]) k.add("gloss", new THREE3.TorusGeometry(0.034, 0.012, 8, 18), r, [x + s * 0.032 * cos(ry), h + 0.026, z - s * 0.032 * sin(ry)], [0, ry, s * 0.5], [1.2, 0.8, 1]);
};
var balloon = (k, x, y, z, c, s = 1, g) => {
  k.add("gloss", g || sph(0.155, 24), tone(c, "#ffffff", y - 0.1, y + 0.55), [x, y, z], [0, 0, x * -0.4], g ? s : [s, s * 1.15, s]);
  k.add("gloss", sph(0.018, 8), c, [x, y - 0.18 * s, z]);
  k.add("gloss", tube([[x, y - 0.19 * s, z], [x * 0.55, y * 0.5, z * 0.6], [0, 0.15, 0]], 35e-4, 14), "#ffffff");
};
var flower = (k, x, y, z, s, c, m = "#ffd76b", lay = "matte") => {
  for (let i = 0; i < 6; i++) {
    const a = i * PI / 3;
    k.add(lay, sph(0.03 * s, 10), c, [x + cos(a) * 0.036 * s, y, z + sin(a) * 0.036 * s], [0, 0, 0], [1, 0.55, 1]);
  }
  k.add("matte", sph(0.02 * s, 10), m, [x, y + 0.01 * s, z]);
};
var lotus = (k, x, y, z, s, a, b) => {
  for (let r = 0; r < 3; r++) for (let i = 0; i < 8 - r; i++) {
    const t = i / (8 - r) * 2 * PI + r * 0.4, e = 0.95 - r * 0.32;
    k.add("leaf", leaf(0.15 * s, 0.042 * s, 0.5), tone(a, b, y, y + 0.13 * s), [x + sin(t) * 0.035 * s, y, z + cos(t) * 0.035 * s], [e, t, 0, "YXZ"]);
  }
  k.add("matte", sph(0.024 * s, 10), "#ffd76b", [x, y + 0.03 * s, z]);
};
var SEASON_ITEMS = {
  xmas: (k, h) => {
    k.add("gloss", lathe([[0, 0], [0.11, 0], [0.14, 0.03], [0.155, 0.15], [0.14, 0.17], [0, 0.16]]), tone("#ee8b80", "#ffc0b6", 0, 0.2));
    k.add("gloss", cap(0.04, 0.16), C.oak, [0, 0.22, 0]);
    const T3 = [[0.24, 0.36, 0.36], [0.46, 0.3, 0.34], [0.67, 0.225, 0.32], [0.86, 0.145, 0.28]];
    for (const [y, r, H3] of T3) k.add("fuzz", lathe([[0, y], [r * 0.72, y + 0.01], [r, y + 0.045], [r * 0.93, y + 0.1], [r * 0.52, y + H3 * 0.55], [r * 0.16, y + H3], [0, y + H3 + 0.02]], 24), tone("#6fbf92", "#bfeac4", y - 0.05, y + H3 * 1.1));
    k.add("glow", star(0.095, 0.06), "#ffe08a", [0, 1.215, 0]);
    const O = ["#ff9fb0", "#ffe08a", "#8fcaff", "#ffffff", "#cfc3f7"];
    let n = 0;
    for (const [y, r] of T3) {
      const m = Math.round(r * 24);
      for (let i = 0; i < m; i++, n++) {
        const a = i / m * 2 * PI + y * 7, q2 = r * 1.06;
        if (i % 2) h.bulb([sin(a) * q2, y + 0.055, cos(a) * q2], n);
        else k.add("gloss", sph(0.036, 14), O[n % 5], [sin(a) * q2, y + 0.03, cos(a) * q2]);
      }
    }
    gift(k, -0.27, 0.2, 0.18, 0.15, 0.18, "#8fc8ff", "#ffffff", 0.3);
    gift(k, 0.25, 0.25, 0.15, 0.2, 0.15, "#ffb7c5", "#fff3c9", -0.3);
    gift(k, 0.02, 0.34, 0.2, 0.1, 0.14, "#fff3d6", "#ee8b80", 0.1);
    return { fp: [0.72, 0.66], top: 1.3 };
  },
  newyear: (k, h) => {
    [[-0.2, 0.86, 0.02, "#7dbdfc", 1.05], [0.19, 0.92, -0.03, "#ffd35c", 1], [0, 1.13, -0.02, "#ffffff", 1.08], [-0.12, 0.66, 0.13, "#ffb3c6", 0.85], [0.17, 0.64, 0.12, "#cfc3f7", 0.85]].forEach(([x, y, z, c, s]) => balloon(k, x, y, z, c, s));
    k.add("gloss", star(0.15, 0.09), "#ffe08a", [0, 0.9, 0.16]);
    gift(k, 0, 0, 0.24, 0.18, 0.24, "#8fc8ff", "#ffe08a", 0.35);
    k.add("gloss", new THREE3.ConeGeometry(0.085, 0.2, 28), tone("#ff9fb4", "#fff0c4", 0.02, 0.2), [-0.27, 0.1, 0.16]);
    k.add("fuzz", sph(0.032, 12), "#ffffff", [-0.27, 0.215, 0.16]);
    for (let i = 0; i < 16; i++) k.add("matte", box(0.03, 4e-3, 0.018, 2e-3), ["#7dbdfc", "#ffd35c", "#ff9fb4", "#bfead9"][i % 4], [cos(i * 2.4) * (0.2 + i * 0.012), 6e-3, sin(i * 2.4) * (0.17 + i * 0.01) + 0.05], [0, i, 0]);
    return { fp: [0.62, 0.56], top: 1.3 };
  },
  valentine: (k) => {
    [[-0.17, 0.84, 0.02, "#ff9fb4", 1], [0.18, 0.92, 0, "#ffffff", 0.92], [0, 1.1, -0.04, "#ff7f98", 1.12]].forEach(([x, y, z, c, s]) => balloon(k, x, y, z, c, s, puffy(0.115, 0.12)));
    k.add("gloss", lathe([[0, 0], [0.13, 0], [0.155, 0.03], [0.175, 0.17], [0.165, 0.19], [0.15, 0.18], [0, 0.15]]), tone("#ffd9e1", "#ffffff", 0, 0.2));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = i ? 0.055 + i * 9e-3 : 0, x = cos(a) * r, z = sin(a) * r, y = 0.27 - r * 0.5;
      k.add("matte", sph(0.05, 14), i % 3 === 1 ? "#ffc9d6" : i % 3 ? "#ff8fa6" : "#ee6f83", [x, y, z], [0, 0, 0], [1, 0.9, 1]);
      k.add("matte", new THREE3.TorusGeometry(0.022, 0.01, 8, 18), "#ffdfe6", [x, y + 0.04, z], [PI / 2, 0, 0]);
      k.add("leaf", leaf(0.09, 0.03, 0.5), C.leaf, [x, y - 0.05, z], [1.2, a, 0, "YXZ"]);
    }
    k.add("gloss", puffy(0.045, 0.04), "#ff8fa6", [0, 0.1, 0.172]);
    return { fp: [0.52, 0.48], top: 1.25 };
  },
  songkran: (k, h) => {
    for (const [x, z] of [[-0.16, -0.12], [0.16, -0.12], [-0.16, 0.12], [0.16, 0.12]]) k.add("gloss", cap(0.022, 0.22), "#c99a70", [x, 0.13, z]);
    k.add("gloss", box(0.46, 0.045, 0.36, 0.02), "#dcb68c", [0, 0.26, 0]);
    k.add("gloss", lathe([[0, 0.28], [0.09, 0.28], [0.1, 0.3], [0.17, 0.36], [0.195, 0.45], [0.185, 0.465], [0.165, 0.45], [0.14, 0.38], [0, 0.36]], 44), tone("#f4d58a", "#fff2c4", 0.28, 0.47), [-0.02, 0, 0]);
    k.add("gloss", new THREE3.CircleGeometry(0.16, 36), "#a9e2ff", [-0.02, 0.435, 0], [-PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) flower(k, -0.02 + cos(i * 2.4) * (0.03 + i * 0.017), 0.44, sin(i * 2.4) * (0.03 + i * 0.017), 0.62, ["#ffffff", "#ffc9d6", "#ffe29a"][i % 3]);
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * 2 * PI;
      k.add("matte", sph(0.02, 10), i % 5 ? "#ffffff" : "#ffb3c6", [-0.02 + cos(a) * 0.2, 0.46 + sin(a * 2) * 8e-3, sin(a) * 0.2]);
    }
    const X = 0.3, Z = 0.2;
    k.add("gloss", box(0.3, 0.1, 0.09, 0.035), "#7dd3c8", [X, 0.1, Z], [0, 0.5, 0]);
    k.add("gloss", cap(0.055, 0.11), "#ff9fb4", [X - 0.02, 0.185, Z + 0.01], [0, 0.5, PI / 2]);
    k.add("gloss", box(0.055, 0.13, 0.06, 0.02), "#ffd35c", [X + 0.07, 0.06, Z - 0.04], [0, 0.5, 0.2]);
    k.add("gloss", cap(0.018, 0.05), "#ffd35c", [X - 0.165, 0.115, Z + 0.09], [0, 0.5, PI / 2]);
    return { fp: [0.66, 0.56], top: 0.5 };
  },
  loy: (k) => {
    k.add("gloss", lathe([[0, 0], [0.26, 0], [0.285, 0.03], [0.285, 0.09], [0.26, 0.11], [0, 0.11]], 48), tone("#9ed3a6", "#dff3d3", 0, 0.12));
    for (let r = 0; r < 2; r++) for (let i = 0; i < 18; i++) {
      const a = (i + r * 0.5) / 18 * 2 * PI;
      k.add("leaf", leaf(0.17 - r * 0.03, 0.046, 0.35), tone(r ? "#8ccf9c" : "#5fb07f", r ? "#d6f1cf" : "#a5dbaa", 0.06, 0.24), [sin(a) * (0.265 - r * 0.055), 0.065 + r * 0.02, cos(a) * (0.265 - r * 0.055)], [0.62 - r * 0.3, a, 0, "YXZ"]);
    }
    lotus(k, 0, 0.12, 0, 1.25, "#ff9fbe", "#ffe3ec");
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 2 * PI;
      flower(k, sin(a) * 0.165, 0.125, cos(a) * 0.165, 0.8, i % 3 ? "#ffe08a" : "#ffffff", i % 3 ? "#f2a65e" : "#ffd76b");
    }
    for (const [x, z, q2] of [[-0.075, 0.06, 0.16], [0.085, 0.05, 0.13]]) {
      k.add("gloss", cap(0.014, q2), "#fff6e0", [x, 0.13 + q2 / 2, z]);
      k.add("glow", sph(0.018, 10), "#ffcf6b", [x, 0.165 + q2, z], [0, 0, 0], [0.8, 1.7, 0.8]);
    }
    for (const s of [-1, 0, 1]) {
      k.add("gloss", cap(45e-4, 0.24), "#c98f7a", [s * 0.02, 0.26, -0.08], [-0.1, 0, s * -0.08]);
      k.add("glow", sph(7e-3, 6), "#ff9a6b", [s * 0.032, 0.385, -0.092]);
    }
    return { fp: [0.62, 0.6], top: 0.4 };
  },
  halloween: (k, h) => {
    const P3 = (x, z, s, c = "#ffb067") => {
      for (let i = 0; i < 8; i++) {
        const a = i * PI / 4;
        k.add("gloss", sph(0.115 * s, 16), tone(c, "#ffd49b", 0, 0.3 * s), [x + sin(a) * 0.085 * s, 0.125 * s, z + cos(a) * 0.085 * s], [0, 0, 0], [1, 1.02, 1]);
      }
      k.add("gloss", tube([[x, 0.22 * s, z], [x + 0.01, 0.29 * s, z], [x + 0.045 * s, 0.32 * s, z]], 0.017 * s, 10), C.leaf3);
      k.add("leaf", leaf(0.09 * s, 0.035 * s, 0.6), C.leaf, [x, 0.235 * s, z], [1.3, 0.9, 0, "YXZ"]);
      h.face([x, 0.125 * s, z + 0.203 * s], 0.2 * s, "cat");
    };
    P3(-0.13, 0.05, 1.25);
    P3(0.21, 0.16, 0.85, "#ffc98a");
    k.add("matte", lathe([[0, 0.02], [0.1, 0.02], [0.135, 0.06], [0.125, 0.22], [0.1, 0.34], [0.05, 0.4], [0, 0.415]], 36), tone("#e9ecfb", "#ffffff", 0, 0.3), [0.12, 0.16, -0.13]);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 2 * PI;
      k.add("matte", sph(0.04, 10), "#e9ecfb", [0.12 + sin(a) * 0.1, 0.185, -0.13 + cos(a) * 0.1]);
    }
    h.face([0.12, 0.41, 3e-3], 0.17);
    return { fp: [0.66, 0.58], top: 0.6 };
  }
};
var string = (k, n, amp, waves, y0, f, col = "#ffffff", r = 6e-3) => {
  const y = (u) => y0 - amp * abs(sin(u * PI * waves)) ** 0.85, X = (u) => lerp(-2.5, 2.5, u), p = [];
  for (let i = 0; i <= 40; i++) p.push([X(i / 40), y(i / 40), 0]);
  if (r) k.add("gloss", tube(p, r, 72), col);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    f(X(u), y(u), i);
  }
};
var bat = () => {
  const s = new THREE3.Shape();
  s.moveTo(0, 0.02);
  s.quadraticCurveTo(0.05, 0.07, 0.13, 0.055);
  s.quadraticCurveTo(0.1, 0.02, 0.095, -0.03);
  s.quadraticCurveTo(0.07, -0.01, 0.045, -0.035);
  s.quadraticCurveTo(0.02, -0.015, 0, -0.05);
  s.quadraticCurveTo(-0.02, -0.015, -0.045, -0.035);
  s.quadraticCurveTo(-0.07, -0.01, -0.095, -0.03);
  s.quadraticCurveTo(-0.1, 0.02, -0.13, 0.055);
  s.quadraticCurveTo(-0.05, 0.07, 0, 0.02);
  return new THREE3.ExtrudeGeometry(s, { depth: 8e-3, bevelEnabled: true, bevelSize: 8e-3, bevelThickness: 6e-3, bevelSegments: 2, curveSegments: 6 });
};
var W = { box: [5, 0.3], mid: 1 };
var SEASON_WALL = {
  xmas: (k, h) => {
    string(k, 54, 0.2, 3, 0.86, (x, y, i) => {
      k.add("leaf", leaf(0.13, 0.034, 0.5), i % 2 ? "#6fbf92" : "#9ad8ab", [x, y, 0.01], [0.5, i * 1.9, 0.9 * (i % 2 ? 1 : -1), "ZYX"]);
      if (i % 3 === 0) h.bulb([x, y - 0.045, 0.04], i / 3);
      if (i % 9 === 4) k.add("gloss", sph(0.036, 14), ["#ee8b80", "#ffe08a"][(i / 9 | 0) % 2], [x, y - 0.07, 0.03]);
    }, "#6fbf92", 0.022);
    return W;
  },
  newyear: (k) => {
    const s1 = star(0.058, 0.035), s2 = star(0.088, 0.035);
    string(k, 21, 0.22, 2, 0.88, (x, y, i) => k.add("gloss", i % 3 ? s1 : s2, ["#ffe08a", "#ffffff", "#8fc8ff", "#ffb7c5"][i % 4], [x, y - 0.07, 0.01], [0, 0, i * 0.7]));
    return W;
  },
  valentine: (k) => {
    const p1 = puffy(0.04, 0.035), p2 = puffy(0.059, 0.035);
    string(k, 22, 0.22, 2, 0.88, (x, y, i) => k.add("gloss", i % 3 ? p1 : p2, ["#ff8fa6", "#ffffff", "#ffc9d6"][i % 3], [x, y - 0.07, 0.01], [0, 0, (i % 2 - 0.5) * 0.3]));
    return W;
  },
  songkran: (k) => {
    string(k, 64, 0.22, 3, 0.88, (x, y, i) => k.add("matte", sph(0.028, 10), i % 8 === 0 ? "#ffb3c6" : i % 8 === 4 ? "#ffd35c" : "#ffffff", [x, y, 0]), "#ffffff", 0);
    for (let i = 0; i < 4; i++) {
      const x = -2.5 + i * 5 / 3;
      for (let j = 0; j < 5; j++) k.add("matte", sph(0.03 - j * 2e-3, 10), j === 4 ? "#ff9fb4" : "#ffffff", [min(2.45, max(-2.45, x)), 0.84 - j * 0.052, 0.02]);
    }
    return W;
  },
  loy: (k, h) => {
    string(k, 9, 0.16, 2, 0.92, (x, y, i) => {
      const c = ["#ffd9a0", "#ffc9d6", "#fff0c4"][i % 3];
      k.add("gloss", cap(3e-3, 0.06), "#ffffff", [x, y - 0.04, 0]);
      k.add("glow", lathe([[0, -0.13], [0.045, -0.13], [0.08, -0.06], [0.075, 0.02], [0.04, 0.055], [0, 0.055]], 20), c, [x, y - 0.12, 0.06]);
      k.add("gloss", new THREE3.TorusGeometry(0.046, 7e-3, 6, 20), C.oak, [x, y - 0.25, 0.06], [PI / 2, 0, 0]);
      k.add("matte", cap(6e-3, 0.05), "#ff9f8f", [x, y - 0.3, 0.06]);
    });
    return W;
  },
  halloween: (k) => {
    const b = bat();
    string(k, 15, 0.2, 2, 0.88, (x, y, i) => i % 2 ? k.add("matte", b, "#8a80b8", [x, y - 0.06, 0.01], [0, 0, (i % 4 - 2) * 0.1], 1.05) : k.add("gloss", sph(0.055, 14), "#ffb067", [x, y - 0.07, 0.02], [0, 0, 0], [1.1, 0.95, 1]), "#cfc3f7");
    return W;
  }
};
var CAT_HAT = {
  xmas: (k) => {
    k.add("gloss", lathe([[0, 0.15], [0.022, 0.14], [0.055, 0.07], [0.075, 0.01], [0, 0]], 28), tone("#e8655f", "#ff9a90", 0, 0.15), [0, 0, 0], [0, 0, -0.22]);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 2 * PI;
      k.add("matte", sph(0.021, 10), "#ffffff", [sin(a) * 0.07, 8e-3, cos(a) * 0.07]);
    }
    k.add("matte", sph(0.026, 12), "#ffffff", [0.036, 0.152, 0]);
  },
  newyear: (k) => {
    k.add("gloss", new THREE3.ConeGeometry(0.062, 0.15, 28), tone("#7dbdfc", "#fff0c4", 0, 0.15), [0, 0.075, 0]);
    for (let i = 0; i < 8; i++) k.add("matte", sph(0.01, 8), i % 2 ? "#ffd35c" : "#ff9fb4", [sin(i * 2.4) * (0.052 - i * 5e-3), 0.025 + i * 0.013, cos(i * 2.4) * (0.052 - i * 5e-3)]);
    k.add("matte", sph(0.022, 12), "#ffd35c", [0, 0.155, 0]);
  },
  valentine: (k) => {
    for (const s of [-1, 1]) k.add("gloss", puffy(0.034, 0.025), "#ff8fa6", [s * 0.035, 0.055, 0.02], [0, 0, -s * 0.35]);
    k.add("gloss", tube([[-0.1, -0.02, 0], [0, 0.03, 0.01], [0.1, -0.02, 0]], 7e-3, 16), "#ffffff");
  },
  songkran: (k) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 8 - 0.5) * 2.4;
      flower(k, sin(a) * 0.105, 0.015 + cos(a) * 0.012, cos(a) * 0.03 + 0.02, 0.75, ["#ffffff", "#ffc9d6", "#ffe29a"][i % 3]);
    }
  },
  loy: (k) => lotus(k, 0.03, 0, 0.02, 0.75, "#ff9fbe", "#ffe3ec"),
  halloween: (k) => {
    k.add("matte", lathe([[0, 0.012], [0.115, 6e-3], [0.12, 0], [0, -4e-3]], 32), "#8a80b8");
    k.add("matte", lathe([[0, 0.17], [0.014, 0.16], [0.045, 0.07], [0.066, 0.01], [0, 0]], 28), tone("#8a80b8", "#b3a9dc", 0, 0.17), [0, 0, 0], [0, 0, -0.12]);
    k.add("gloss", new THREE3.TorusGeometry(0.06, 9e-3, 8, 24), "#ffb067", [0, 0.022, 0], [PI / 2, 0, 0]);
  }
};

// src/items.js
var none = { id: "none", name: "ไม่วาง" };
var ROOM_CATALOG = [
  { key: "wall", name: "ผนัง", color: "wallColor", items: [{ id: "sky", name: "ท้องฟ้า" }, { id: "stripe", name: "ริ้ว" }, { id: "dot", name: "จุด" }, { id: "star", name: "ดาว" }, { id: "flower", name: "ดอกไม้" }, { id: "cloud", name: "เมฆ" }, { id: "check", name: "ตาราง" }] },
  { key: "trim", name: "ขอบผนัง", items: [{ id: "cloud", name: "เมฆกับพุ่มไม้" }, { id: "panel", name: "แผงไม้ขาว" }, { id: "fence", name: "รั้วสวน" }, none] },
  { key: "floor", name: "พื้น", color: "floorColor", items: [{ id: "soft", name: "เรียบนุ่ม" }, { id: "wood", name: "ไม้" }, { id: "tile", name: "กระเบื้อง" }, { id: "herring", name: "ไม้ก้างปลา" }, { id: "grass", name: "สนามหญ้า" }] },
  { key: "view", name: "วิว", items: [{ id: "garden", name: "สวน" }, { id: "sea", name: "ทะเล" }, { id: "mountain", name: "ภูเขา" }, { id: "city", name: "เมือง" }, { id: "space", name: "อวกาศ" }] },
  { key: "curtain", name: "ม่าน", color: "curtainColor", items: [{ id: "sheer", name: "ม่านโปร่ง" }, none] },
  { key: "bed", name: "เตียง", color: "bedColor", items: [none, { id: "cloud", name: "เตียงเมฆ" }, { id: "wood", name: "เตียงไม้" }, { id: "house", name: "เตียงบ้าน" }] },
  { key: "desk", name: "โต๊ะ", items: [{ id: "soft", name: "โต๊ะคอมขาว" }, { id: "wood", name: "โต๊ะไม้" }, { id: "gamer", name: "โต๊ะเกมเมอร์" }] },
  { key: "chair", name: "เก้าอี้", color: "chairColor", items: [{ id: "puff", name: "พัฟขนฟู" }, { id: "mushroom", name: "เห็ด" }, { id: "stool", name: "สตูลไม้" }] },
  { key: "plant", name: "ต้นไม้", items: [{ id: "leafy", name: "ใบใหญ่" }, { id: "cactus", name: "กระบองเพชร" }, { id: "ball", name: "ต้นไม้กลม" }, { id: "sun", name: "ทานตะวัน" }, { id: "sakura", name: "ซากุระ" }, none] },
  { key: "lamp", name: "โคมไฟ", items: [{ id: "mushroom", name: "เห็ด" }, { id: "moon", name: "พระจันทร์" }, { id: "cloud", name: "ก้อนเมฆ" }, { id: "lantern", name: "โคมกระดาษ" }] },
  { key: "rug", name: "พรม", color: "rugColor", items: [{ id: "cloud", name: "เมฆ" }, { id: "round", name: "กลม" }, { id: "paw", name: "อุ้งเท้า" }, { id: "heart", name: "หัวใจ" }, { id: "star", name: "ดาว" }, none] },
  { key: "shelf", name: "ชั้นวาง", items: [{ id: "books", name: "หนังสือกับดาว" }, { id: "plants", name: "ต้นไม้เล็ก" }, { id: "cubes", name: "ชั้นช่อง" }, none] },
  { key: "deco", name: "ของติดผนัง", items: [none, { id: "clock", name: "นาฬิกา" }, { id: "frames", name: "กรอบรูป" }, { id: "lights", name: "ไฟดวงเล็ก" }, { id: "flags", name: "ธงราว" }] },
  { key: "side", name: "โต๊ะข้าง", items: [{ id: "tea", name: "มุมชงเครื่องดื่ม" }, { id: "radio", name: "วิทยุกับหนังสือ" }, none] },
  { key: "hobby", name: "มุมงานอดิเรก", items: [{ id: "guitar", name: "กีตาร์" }, { id: "easel", name: "ขาตั้งวาดรูป" }, none] },
  { key: "pet", name: "มุมแมว", color: "petColor", items: [{ id: "cushion", name: "เบาะเมฆ" }, { id: "tower", name: "คอนโดแมว" }, { id: "box", name: "กล่องกระดาษ" }, none] },
  { key: "dog", name: "มุมหมา", color: "dogColor", items: [none, { id: "house", name: "บ้านหมา" }, { id: "bed", name: "เบาะนอน" }, { id: "basket", name: "ตะกร้าของเล่น" }] },
  { key: "bird", name: "มุมนก", color: "birdColor", items: [none, { id: "stand", name: "เสานก" }, { id: "tree", name: "ต้นไม้นก" }, { id: "cage", name: "กรงเปิดประตู" }, { id: "swing", name: "ชิงช้านก" }] },
  { key: "season", name: "เทศกาล", items: SEASONS }
];
var ROOM_COLORS = {
  wallColor: ["#8cc3fb", "#ffc9d6", "#c9e8c4", "#ffe0a8", "#d3c6f8", "#f3ddc6", "#b7e4e0", "#dfe5ee", "#51679a"],
  floorColor: ["#a9cdf5", "#ecd3b0", "#c99c74", "#f3f5fa", "#f7c9d2", "#bfe0b4", "#cfc6ee", "#7d6a62"],
  curtainColor: ["#ffffff", "#ffd9e1", "#d6e9ff", "#fff0c9", "#dbf0d6", "#e2daf9"],
  bedColor: ["#b9dcff", "#ffc9d6", "#cfeacb", "#ffe6ad", "#d8ccfa", "#fbfdff", "#ee9c8f"],
  chairColor: ["#d6eaff", "#ffd3dc", "#d5efd0", "#ffecc0", "#e0d7fb", "#fbfdff", "#ee9c8f"],
  rugColor: ["#eaf1fb", "#ffdbe2", "#d3e9ff", "#ffefc6", "#d8f0d3", "#e4dcfb", "#f0c2a8"],
  petColor: ["#ffffff", "#ffdbe2", "#cfe6ff", "#ffefc6", "#d8f0d3", "#e4dcfb"],
  dogColor: ["#f0a08e", "#8dbcf0", "#a9d8a4", "#ffd488", "#c3b2ee", "#ffffff"],
  birdColor: ["#ffffff", "#ffd488", "#a9d8a4", "#8dbcf0", "#f7b6c2", "#c3b2ee"]
};
var GIFTS = [{ id: "bear", name: "หมีเท็ดดี้" }, { id: "hourglass", name: "นาฬิกาทราย" }, { id: "fishbowl", name: "โหลปลาทอง" }, { id: "gramophone", name: "แผ่นเสียง" }, { id: "starlamp", name: "โคมดาว" }, { id: "trophy", name: "ถ้วยรางวัล" }];
var DEFAULT_ROOM = { ...Object.fromEntries(ROOM_CATALOG.map((s) => [s.key, s.items[0].id])), ...Object.fromEntries(Object.entries(ROOM_COLORS).map(([k, v]) => [k, v[0]])), gifts: [], pos: {} };
var tidyRoom = (o) => {
  for (const s of ROOM_CATALOG) if (!s.items.some((i) => i.id === o[s.key])) o[s.key] = DEFAULT_ROOM[s.key];
  o.gifts = (o.gifts || []).filter((i) => GIFTS.some((q2) => q2.id === i));
  const p = {};
  for (const k in o.pos || {}) if (Array.isArray(o.pos[k]) && o.pos[k].length === 2 && o.pos[k].every(isFinite)) p[k] = [...o.pos[k]];
  o.pos = p;
  return o;
};
var SPOT = { "news:parcel": [0.52, 0.62], "news:bag": [-0.52, 0.62], season: [0.8, 0.58], seasonwall: [0, 2.02], lamp: [-1, -0.72], plant: [-0.72, -0.98], bed: [-0.36, -0.98], desk: [0.94, -0.52], rug: [0, 0.3], pet: [-0.92, 0.56], dog: [0.92, 0.56], bird: [0.4, -0.8], side: [0.27, -1.16], hobby: [0.56, -1.22], shelf: [0.68, 2.02], deco: [-0.955, 2.02], "gift:bear": [-0.62, -0.3], "gift:hourglass": [0.62, 0.55], "gift:fishbowl": [-1, 0.05], "gift:gramophone": [0.98, 0.6], "gift:starlamp": [-0.46, -1.25], "gift:trophy": [0.7, 0.2] };
var ONWALL = /* @__PURE__ */ new Set(["shelf", "deco", "seasonwall"]);
var petals = (k, at, n, R3, r, c, m = "matte", sc = [1, 1, 0.55], rot) => {
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI;
    k.add(m, sph(r, 10), c, at(sin(a) * R3, cos(a) * R3, 0), rot, sc);
  }
};
var daisy = (K, x, y, z, s, ry = 0, rx = -0.3, c = "#ffffff", mid = "#ffd76b") => {
  const Q = new THREE4.Quaternion().setFromEuler(new THREE4.Euler(rx, ry, 0, "YXZ")), at = (a, b, d) => {
    const v = V3(a, b, d).multiplyScalar(s).applyQuaternion(Q);
    return [x + v.x, y + v.y, z + v.z];
  };
  petals(K, at, 7, 0.05, 0.036 * s, c, "matte", [1, 1, 0.55], [rx, ry, 0, "YXZ"]);
  K.add("matte", sph(0.03 * s, 16), mid, at(0, 0, 0.016));
};
var bush = (K, x, z, s, a = "#83c99a", b = "#c3ebbd") => {
  for (const [p, q2, r, w] of [[0, 0.16, 0, 0.24], [-0.22, 0.11, 0.03, 0.18], [0.22, 0.1, 0.02, 0.17], [0.06, 0.27, -0.05, 0.17], [-0.1, 0.09, 0.15, 0.15], [0.13, 0.08, 0.15, 0.14]]) K.add("fuzz", sph(w * s, 14), tone(a, b, 0, 0.42 * s), [x + p * s, q2 * s, z + r * s]);
};
var pot = (k, c1 = "#ffffff", c2 = "#cfe6ff", s = 1) => {
  k.add("gloss", lathe([[0, 0], [0.16, 0], [0.26, 0.08], [0.3, 0.22], [0.27, 0.36], [0.235, 0.42], [0.205, 0.41], [0.2, 0.36], [0, 0.35]].map((q2) => [q2[0] * s, q2[1] * s])), tone(c1, c2, 0.3 * s, 0));
  k.add("matte", sph(0.2 * s), C.soil, [0, 0.33 * s, 0], [0, 0, 0], [1, 0.25, 1]);
};
var base = (k, h = 1.2, c = C.white, c2 = c) => k.add("gloss", lathe([[0, 0], [0.15, 0], [0.18, 0.035], [0.15, 0.08], [0.075, 0.13], [0.052, 0.32], [0.05, h * 0.77], [0.062, h - 0.02], [0, h]]), tone(c, c2, 0.2, h));
var mug = (k, x, y, z, c, r = 1, ry = 0) => {
  k.add("gloss", lathe([[0, 0], [0.04, 0], [0.056, 0.03], [0.056, 0.095], [0.046, 0.105], [0.042, 0.09], [0, 0.03]].map((q2) => [q2[0] * r, q2[1] * r]), 28), c, [x, y, z]);
  k.add("gloss", new THREE4.TorusGeometry(0.028 * r, 0.012 * r, 12, 24), c, [x + sin(ry) * 0.062 * r, y + 0.053 * r, z + cos(ry) * 0.062 * r], [0, ry + PI / 2, 0]);
};
var books = (k, x, y, z, L, d = 0.19) => {
  let bx = x;
  for (const [t, h, c, r = 0] of L) {
    k.add("matte", box(t, h, d, 0.02), c, [bx + t / 2 + r * h * 0.5, y + h / 2, z], [0, 0, -r]);
    k.add("gloss", box(t * 0.6, 0.014, d + 4e-3, 3e-3), "#ffffff", [bx + t / 2 + r * h * 0.68, y + h * 0.72, z], [0, 0, -r]);
    bx += t + 6e-3 + abs(r) * h;
  }
};
var legs = (k, w, d, h, r, c, y0 = 0) => {
  for (const [x, z] of [[-w, -d], [w, -d], [-w, d], [w, d]]) k.add("gloss", cap(r, h - r * 2), c, [x, y0 + h / 2, z]);
};
var parcels = (k, n) => {
  for (const [w, h, d, x, y, z, r, c, t] of [[0.44, 0.3, 0.36, 0, 0, 0, 0.14, "#e6bb8c", "#ffa9bb"], [0.32, 0.24, 0.28, 0.02, 0.3, -0.01, -0.24, "#f0cc9f", "#94c6ff"], [0.25, 0.2, 0.23, 0.37, 0, 0.08, -0.34, "#dcae7c", "#ffe08a"]].slice(0, n)) {
    const at = (a, b, e) => [x + a * cos(r) + e * sin(r), y + b, z - a * sin(r) + e * cos(r)], R3 = [0, r, 0];
    k.add("matte", box(w, h, d, 0.028), c, at(0, h / 2, 0), R3);
    k.add("gloss", box(w * 0.19, h + 0.01, d + 0.01, 0.012), t, at(-w * 0.04, h / 2, 0), R3);
    k.add("gloss", box(w * 0.27, h * 0.32, 8e-3, 3e-3), "#ffffff", at(w * 0.28, h * 0.4, d / 2 + 3e-3), R3);
    k.add("gloss", box(w * 0.17, h * 0.05, 0.01, 3e-3), "#9db4d0", at(w * 0.28, h * 0.42, d / 2 + 4e-3), R3);
  }
  return { fp: n > 2 ? [0.86, 0.42] : [0.46, 0.42], top: n > 1 ? 0.54 : 0.3 };
};
var heartS = (s = 1) => {
  const h = new THREE4.Shape();
  h.moveTo(0, -0.9 * s);
  h.bezierCurveTo(-1.75 * s, 0.1 * s, -1 * s, 1.25 * s, 0, 0.48 * s);
  h.bezierCurveTo(1 * s, 1.25 * s, 1.75 * s, 0.1 * s, 0, -0.9 * s);
  return h;
};
var slab = (shape, h, b) => new THREE4.ExtrudeGeometry(shape, { depth: h * 0.2, bevelEnabled: true, bevelSize: b, bevelThickness: h * 0.4, bevelSegments: 5, curveSegments: 26 }).rotateX(-PI / 2);
var T = 0.86;
var desk = (P3) => (k, h) => {
  k.add("gloss", box(0.68, 0.1, 1.16, 0.048), P3.top, [0.02, T - 0.025, 0]);
  if (P3.frame) {
    for (const z of [-0.44, 0.44]) {
      for (const s of [-1, 1]) k.add("gloss", cap(0.036, T - 0.14), P3.leg, [0.02 + s * 0.24, (T - 0.07) / 2, z], [0, 0, s * 0.1]);
      k.add("gloss", cap(0.026, 0.3), P3.leg, [0.02, 0.26, z], [0, 0, PI / 2]);
    }
  } else legs(k, 0.24, 0.44, T - 0.07, 0.045, P3.leg);
  k.add("gloss", box(0.11, 0.56, 0.88, 0.052), P3.pc, [0.19, T + 0.42, 0]);
  k.add("gloss", cap(0.042, 0.12), P3.pc, [0.22, T + 0.1, 0]);
  k.add("gloss", sph(0.15), P3.pc, [0.2, T + 0.025, 0], [0, 0, 0], [0.75, 0.18, 1.1]);
  k.add("gloss", box(0.18, 0.04, 0.46, 0.019), P3.kb, [-0.15, T + 0.044, 0]);
  for (let a = 0; a < 3; a++) for (let b = 0; b < 9; b++) k.add("gloss", box(0.038, 0.026, 0.038, 0.012), a === 2 && b === 0 ? P3.k1 : (a * 9 + b) % 7 === 3 ? P3.k2 : P3.key, [-0.105 - a * 0.046, T + 0.07, -0.186 + b * 0.0465]);
  k.add("gloss", sph(0.044), P3.key, [-0.15, T + 0.046, 0.34], [0, 0, 0], [1.3, 0.75, 0.95]);
  mug(k, -0.06, T + 0.027, -0.4, P3.k1, 1, PI);
  if (P3.id !== "gamer") {
    k.add("gloss", lathe([[0, 0], [0.05, 0], [0.075, 0.04], [0.07, 0.085], [0.055, 0.085], [0, 0.075]]), C.white, [0.14, T + 0.027, -0.48]);
    k.add("fuzz", sph(0.062, 20), tone("#83c99a", "#c3ebbd", T + 0.08, T + 0.2), [0.14, T + 0.15, -0.48]);
    daisy(k, 0.1, T + 0.215, -0.445, 0.6, -0.6);
  } else {
    for (const s of [-1, 1]) {
      k.add("gloss", box(0.1, 0.24, 0.12, 0.03), P3.pc, [0.16, T + 0.145, s * 0.53]);
      for (const [y, r] of [[0.1, 0.034], [0.19, 0.02]]) k.add("matte", sph(r), "#565f86", [0.11, T + y, s * 0.53], [0, 0, 0], [0.3, 1, 1]);
    }
    k.add("glow", box(0.012, 0.016, 1.06, 6e-3), "#ff9ad5", [-0.325, T - 0.07, 0]);
    k.add("glow", box(0.012, 0.016, 0.8, 6e-3), C.cyan, [0.128, T + 0.155, 0]);
    k.add("gloss", box(0.36, 0.012, 0.86, 5e-3), "#4b5478", [-0.1, T + 0.03, 0.06]);
  }
  k.add("gloss", box(0.42, 0.56, 0.28, 0.095), P3.pc, [0.07, 0.3, 0.34]);
  for (const y of [0.2, 0.41]) {
    k.add("matte", sph(0.085), P3.id === "gamer" ? "#2c3352" : "#d5e9ff", [-0.138, y, 0.34], [0, 0, 0], [0.16, 1, 1]);
    k.add("glow", new THREE4.TorusGeometry(0.066, 0.013, 12, 40), P3.id === "gamer" && y > 0.3 ? "#ff9ad5" : C.cyan, [-0.152, y, 0.34], [0, PI / 2, 0]);
  }
  return { fp: [0.8, 1.22], screen: [0.133, T + 0.42, 0] };
};
var bedding = (k, L, W2, y, h) => {
  h.cover(L, W2, y);
  k.add("matte", box(L, 0.2, W2, 0.09), "#fdfeff", [0, y, 0]);
  k.add("fuzzA", box(L * 0.64, 0.17, W2 + 0.07, 0.082), "#ffffff", [L * 0.17, y + 0.075, 0]);
  k.add("matte", box(0.17, 0.185, W2 + 0.075, 0.085), "#ffffff", [-L * 0.155, y + 0.082, 0]);
  k.add("matte", sph(1, 26), "#ffffff", [-L / 2 + 0.27, y + 0.15, 0], [0, 0, 0.16], [0.21, 0.085, W2 * 0.4]);
  k.add("matteA", sph(1, 22), "#ffffff", [-L / 2 + 0.15, y + 0.27, -W2 * 0.16], [0, 0.2, -0.9], [0.06, 0.15, 0.17]);
  for (let i = 0; i < 9; i++) {
    const a = [[0.02, 0.2], [0.3, -0.12], [0.52, 0.22], [0.12, -0.26], [0.42, 0.05], [0.64, -0.24], [0.26, 0.28], [0.66, 0.1], [-0.02, -0.04]][i];
    k.add("matte", star(0.04, 0.02), "#ffffff", [a[0] * L * 0.62 + 0.02, y + 0.195, a[1] * W2 * 1.2], [-PI / 2, 0, i]);
  }
};
var bear = (k, x, y, z, s, c = "#e2bd94", c2 = "#fbe9d2") => {
  const a = (g, col, p, r = [0, 0, 0], q2 = [1, 1, 1], m = "fuzz") => k.add(m, g, col, [x + p[0] * s, y + p[1] * s, z + p[2] * s], r, q2);
  a(sph(0.17 * s, 18), c, [0, 0.16, 0], [0, 0, 0], [1, 0.98, 0.88]);
  a(sph(0.165 * s, 18), c, [0, 0.42, 0.01], [0, 0, 0], [1.08, 0.95, 0.95]);
  for (const e of [-1, 1]) {
    a(sph(0.058 * s, 12), c, [e * 0.125, 0.555, 0]);
    a(sph(0.032 * s, 10), c2, [e * 0.125, 0.556, 0.045], [0, 0, 0], [1, 1, 0.6], "matte");
    a(sph(0.07 * s, 12), c, [e * 0.155, 0.235, 0.06], [0, 0, e * 0.7], [0.85, 1.35, 0.85]);
    a(sph(0.078 * s, 12), c, [e * 0.115, 0.06, 0.13], [0, 0, 0], [1, 0.95, 1.35]);
    a(sph(0.045 * s, 12), c2, [e * 0.115, 0.06, 0.255], [0, 0, 0], [1, 1, 0.4], "matte");
    a(sph(0.017 * s, 10), "#4a3b3a", [e * 0.062, 0.445, 0.16], [0, 0, 0], [1, 1.1, 0.6], "gloss");
    a(sph(0.03 * s, 10), "#ffb3b0", [e * 0.108, 0.392, 0.14], [0, 0, 0], [1, 0.65, 0.4], "matte");
  }
  a(sph(0.066 * s, 14), c2, [0, 0.385, 0.145], [0, 0, 0], [1.1, 0.82, 0.7], "matte");
  a(sph(0.021 * s, 10), "#6b4a42", [0, 0.41, 0.198], [0, 0, 0], [1.2, 0.8, 0.7], "gloss");
  a(sph(0.028 * s, 12), C.red, [0, 0.292, 0.155], [0, 0, 0], [0.8, 0.8, 0.8], "matte");
  for (const e of [-1, 1]) a(sph(0.05 * s, 12), C.red, [e * 0.058, 0.292, 0.148], [0, 0, e * 0.25], [1.1, 0.72, 0.45], "matte");
};
var ITEMS = {
  plant: {
    leafy: (k) => {
      pot(k);
      for (let i = 0; i < 13; i++) {
        const a = i * 2.399 + 0.4, h = 0.3 + i * 5 % 13 / 13 * 0.8, o = 0.11 + i * 3 % 5 * 0.04, tx = sin(a) * o, tz = cos(a) * o * 0.8;
        k.add("leaf", tube([[sin(a) * 0.04, 0.34, cos(a) * 0.04], [sin(a) * o * 0.45, 0.34 + h * 0.55, cos(a) * o * 0.4], [tx, 0.34 + h, tz]], 0.015, 20), C.leaf3);
        k.add("leaf", leaf(0.34 + i % 3 * 0.05, 0.15, 1), tone([C.leaf, C.leaf3, C.leaf][i % 3], [C.leaf2, C.leaf, "#cdeec4"][i % 3], 0.5, 1.7), [tx, 0.34 + h, tz], [0.72, a, 0, "YXZ"]);
      }
      return { fp: [0.6, 0.56], top: 1.1 };
    },
    cactus: (k) => {
      pot(k, "#fff3ea", "#ffcdbb");
      const rib2 = (r, h, n = 9) => {
        const g = cap(r, h).clone(), P3 = g.attributes.position;
        for (let i = 0; i < P3.count; i++) {
          const a = Math.atan2(P3.getX(i), P3.getZ(i)), q2 = 1 + 0.06 * cos(a * n);
          P3.setX(i, P3.getX(i) * q2);
          P3.setZ(i, P3.getZ(i) * q2);
        }
        g.computeVertexNormals();
        return g;
      };
      const c = tone("#6fb98c", "#a8dcab", 0.4, 1.4);
      k.add("matte", rib2(0.17, 0.62, 10), c, [0, 0.78, 0]);
      for (const [s, y, h] of [[1, 0.8, 0.24], [-1, 0.68, 0.16]]) {
        k.add("matte", tube([[s * 0.12, y - 0.02, 0], [s * 0.26, y, 0], [s * 0.3, y + 0.1, 0]], 0.078, 16), c);
        k.add("matte", rib2(0.082, h, 8), c, [s * 0.3, y + 0.12 + h / 2, 0]);
      }
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4, y = 0.5 + i % 11 * 0.068;
        k.add("matte", sph(9e-3, 6), "#ffffff", [sin(a) * 0.176, y, cos(a) * 0.176]);
      }
      daisy(k, 0.02, 1.285, 0.06, 1.05, 0, -0.9, "#ffb3c6");
      daisy(k, 0.3, 1.12, 0.05, 0.7, 0.2, -0.9, "#ffb3c6");
      return { fp: [0.72, 0.5], top: 1.3 };
    },
    ball: (k) => {
      pot(k, "#ffffff", "#e7dcf9");
      k.add("gloss", cap(0.034, 0.95), C.oak, [0, 0.8, 0]);
      for (const [y, r] of [[0.72, 0.25], [1.14, 0.2], [1.46, 0.13]]) k.add("fuzz", sph(r, 22), tone("#7cc592", "#c6edbf", y - r, y + r), [0, y, 0]);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, [y, r] = [[0.72, 0.25], [1.14, 0.2], [1.46, 0.13]][i % 3];
        k.add("matte", sph(0.022, 8), i % 2 ? "#ffffff" : C.pink, [sin(a) * r * 1.02, y + (i % 4 - 1.5) * r * 0.34, cos(a) * r * 1.02]);
      }
      return { fp: [0.58, 0.54], top: 1.4 };
    },
    sun: (k) => {
      pot(k, "#fffaf0", "#ffe2a6");
      for (const [x, z, h, s, r] of [[0, 0.02, 1.02, 1, 0], [-0.17, -0.02, 0.74, 0.8, 0.35], [0.18, 0.03, 0.66, 0.74, -0.35]]) {
        k.add("leaf", tube([[x * 0.3, 0.34, z], [x * 0.7, 0.34 + h * 0.5, z], [x, 0.34 + h, z]], 0.017, 18), C.leaf3);
        for (const e of [-1, 1]) k.add("leaf", leaf(0.2, 0.085, 0.8), tone(C.leaf3, C.leaf2, 0.5, 1.1), [x * 0.6, 0.42 + h * 0.36 + e * 0.05, z], [1, e * 1.3, 0, "YXZ"]);
        const y = 0.36 + h, Q = new THREE4.Quaternion().setFromEuler(new THREE4.Euler(-0.12, r * -0.7, 0, "YXZ"));
        for (let j = 0; j < 2; j++) for (let i = 0; i < 13; i++) {
          const a = (i + j * 0.5) / 13 * 2 * PI, v2 = V3(sin(a) * 0.128 * s, cos(a) * 0.128 * s, 0.02 - j * 0.014).applyQuaternion(Q);
          k.add("matte", sph(1, 10), j ? "#ffc94d" : "#ffdc74", [x + v2.x, y + v2.y, z + v2.z], [-0.12, r * -0.7, -a, "YXZ"], [0.027 * s, 0.064 * s, 0.014]);
        }
        const v = V3(0, 0, 0.022).applyQuaternion(Q);
        k.add("fuzz", sph(0.088 * s, 16), "#a8774f", [x + v.x, y + v.y, z + v.z], [-0.12, r * -0.7, 0, "YXZ"], [1, 1, 0.36]);
      }
      return { fp: [0.62, 0.54], top: 1.3 };
    },
    sakura: (k) => {
      k.add("gloss", box(0.62, 0.2, 0.44, 0.08), "#8fb6dc", [0, 0.13, 0]);
      k.add("fuzz", sph(1, 18), "#a5d8a0", [0, 0.22, 0], [0, 0, 0], [0.27, 0.045, 0.18]);
      k.add("matte", tube([[-0.04, 0.2, 0], [0.05, 0.42, 0.02], [-0.06, 0.66, 0], [0.07, 0.92, -0.01], [0.02, 1.14, 0]], 0.052, 30), "#a88069");
      k.add("matte", tube([[0.02, 0.55, 0], [0.18, 0.7, 0.03], [0.3, 0.78, 0.02]], 0.028, 16), "#a88069");
      k.add("matte", tube([[-0.02, 0.74, 0], [-0.18, 0.88, 0.02], [-0.27, 0.96, 0]], 0.026, 16), "#a88069");
      for (const [x, y, z, r] of [[0, 1.24, 0, 0.25], [-0.22, 1.1, 0.04, 0.19], [0.22, 1.12, 0.02, 0.2], [0.33, 0.86, 0.03, 0.16], [-0.31, 1, -0.02, 0.14], [0.05, 1.42, -0.02, 0.17]]) k.add("fuzz", sph(r, 16), tone("#ffb0c8", "#ffe3ec", y - r, y + r * 0.8), [x, y, z]);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        daisy(k, sin(a) * 0.3, 1.12 + cos(i * 1.7) * 0.17, 0.19 + cos(a) * 0.03, 0.45, sin(a) * 0.5, -0.1, "#ffffff", "#ff9ab8");
      }
      for (let i = 0; i < 7; i++) k.add("matte", sph(0.017, 8), "#ffc6d6", [sin(i * 2.4) * 0.33, 0.012, cos(i * 2.4) * 0.27], [0, 0, 0], [1, 0.3, 1]);
      return { fp: [0.7, 0.5], top: 1.2 };
    }
  },
  lamp: {
    mushroom: (k, h) => {
      base(k, 1.24);
      h.shade(lathe([[0, 0.02], [0.2, 0], [0.305, 0.015], [0.335, 0.07], [0.31, 0.18], [0.22, 0.29], [0.11, 0.345], [0, 0.36]]), [0, 1.16, 0]);
      return { fp: [0.4, 0.4], light: [0.18, 1.12, 0.34], halo: [0, 1.3, 0.1] };
    },
    moon: (k, h) => {
      base(k, 0.3, C.cream, C.yel);
      k.add("gloss", tube([[0, 0.26, 0], [-0.05, 0.6, 0], [-0.02, 0.95, 0], [0.1, 1.28, 0], [0.3, 1.46, 0], [0.42, 1.42, 0]], 0.026, 40), C.cream);
      const q2 = new THREE4.Shape();
      q2.absarc(0, 0, 0.235, 0.95, 2 * PI - 0.95, false);
      q2.absarc(0.115, 0, 0.195, 2 * PI - 1.35, 1.35, true);
      const g = new THREE4.ExtrudeGeometry(q2, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.045, bevelSegments: 6, curveSegments: 30 }).translate(0, 0, -0.025);
      g.rotateZ(0.35);
      h.shade(g, [0.42, 1.12, 0]);
      k.add("gloss", cap(6e-3, 0.06), C.cream, [0.42, 1.385, 0]);
      for (const [x, y, s] of [[0.56, 1.22, 0.042], [0.6, 1.02, 0.03]]) h.shade(star(s, 0.03), [x, y, 0.02]);
      return { fp: [0.46, 0.4], light: [0.42, 1.08, 0.34], halo: [0.42, 1.14, 0.1] };
    },
    cloud: (k, h) => {
      base(k, 1.18, C.white, C.sky2);
      for (const [x, y, z, r] of [[0, 1.34, 0, 0.19], [-0.2, 1.27, 0.02, 0.14], [0.2, 1.28, 0.02, 0.15], [0.08, 1.45, -0.01, 0.13], [-0.1, 1.43, 0.02, 0.12], [0.31, 1.22, 0, 0.09], [-0.31, 1.22, 0, 0.085]]) h.shade(sph(r, 20), [x, y, z]);
      for (const [x, l] of [[-0.14, 0.16], [0.02, 0.24], [0.17, 0.13]]) {
        k.add("gloss", cap(4e-3, l), C.cream, [x, 1.17 - l / 2, 0.06]);
        h.shade(star(0.036, 0.03), [x, 1.14 - l, 0.06]);
      }
      return { fp: [0.4, 0.4], light: [0.18, 1.16, 0.36], halo: [0, 1.36, 0.12] };
    },
    lantern: (k, h) => {
      for (const y of [0.05, 1.12]) k.add("gloss", box(0.38, 0.05, 0.38, 0.02), C.oak, [0, y, 0]);
      for (const [x, z] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) k.add("gloss", cap(0.016, 1.04), C.oak, [x, 0.58, z]);
      for (const y of [0.4, 0.76]) for (const [w, d, x, z] of [[0.34, 0.014, 0, 0.165], [0.34, 0.014, 0, -0.165], [0.014, 0.34, 0.165, 0], [0.014, 0.34, -0.165, 0]]) k.add("gloss", box(w, 0.014, d, 5e-3), C.oak, [x, y, z]);
      h.shade(box(0.29, 1, 0.29, 0.05), [0, 0.58, 0]);
      return { fp: [0.42, 0.42], light: [0.2, 0.75, 0.36], halo: [0, 0.7, 0.18] };
    }
  },
  desk: {
    soft: desk({ id: "soft", top: C.wood, leg: C.white, pc: C.white, kb: C.sky2, key: C.white, k1: C.pink, k2: C.yel }),
    wood: desk({ id: "wood", top: "#dcb68c", leg: "#c99a70", frame: 1, pc: "#fff8ee", kb: "#f0dcc0", key: "#fffaf2", k1: C.red, k2: "#a9cfa0" }),
    gamer: desk({ id: "gamer", top: "#4a5275", leg: "#39405e", frame: 1, pc: "#414a6e", kb: "#333a57", key: "#6d78a8", k1: "#ff9ad5", k2: C.cyan })
  },
  chair: {
    // นั่งที่ y = .47
    puff: (k) => {
      k.add("fuzzA", sph(0.29, 24), "#eef5ff", [0, 0.2, 0], [0, 0, 0], [1, 0.7, 1]);
      k.add("fuzzA", sph(0.25, 20), "#ffffff", [0, 0.33, 0], [0, 0, 0], [1, 0.52, 1]);
      return { fp: [0.5, 0.5] };
    },
    mushroom: (k) => {
      k.add("matte", lathe([[0, 0], [0.13, 0], [0.17, 0.04], [0.13, 0.12], [0.105, 0.24], [0.12, 0.32], [0, 0.33]]), C.cream);
      k.add("matteA", lathe([[0, 0.27], [0.2, 0.265], [0.285, 0.29], [0.29, 0.34], [0.24, 0.43], [0.12, 0.475], [0, 0.48]]), "#ffffff");
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = 0.1 + i % 4 * 0.045;
        k.add("matte", sph(1, 12), "#ffffff", [sin(a) * r, 0.478 - r * r * 1.45, cos(a) * r], [cos(a) * r * 2.5, 0, -sin(a) * r * 2.5], [0.03, 0.01, 0.03]);
      }
      return { fp: [0.5, 0.5] };
    },
    stool: (k) => {
      for (let i = 0; i < 4; i++) {
        const a = PI / 4 + i * PI / 2;
        k.add("gloss", cap(0.026, 0.36), "#c99a70", [sin(a) * 0.16, 0.2, cos(a) * 0.16], [cos(a) * -0.16, 0, sin(a) * 0.16]);
      }
      k.add("gloss", new THREE4.TorusGeometry(0.165, 0.015, 10, 36), "#c99a70", [0, 0.15, 0], [PI / 2, 0, 0]);
      k.add("gloss", lathe([[0, 0.37], [0.2, 0.37], [0.23, 0.39], [0.23, 0.415], [0.2, 0.43], [0, 0.43]]), "#dcb68c");
      k.add("fuzzA", sph(1, 20), "#ffffff", [0, 0.43, 0], [0, 0, 0], [0.2, 0.045, 0.2]);
      return { fp: [0.46, 0.46] };
    }
  },
  rug: {
    cloud: (k) => {
      for (const [x, z, a, b] of [[0, 0, 1.02, 0.66], [-0.72, 0.04, 0.52, 0.44], [0.72, 0, 0.54, 0.46], [-0.36, 0.36, 0.5, 0.34], [0.38, 0.38, 0.52, 0.34], [-0.34, -0.36, 0.52, 0.34], [0.36, -0.38, 0.5, 0.34]]) k.add("fuzzA", sph(1, 22), "#ffffff", [x, -5e-3, z], [0, 0, 0], [a, 0.04, b]);
      return {};
    },
    round: (k) => {
      k.add("fuzzA", lathe([[0, -0.01], [0.98, -0.01], [1.02, 0.012], [0.98, 0.03], [0.5, 0.034], [0, 0.036]], 64), (q2, x, y, z) => {
        const r = Math.hypot(x, z);
        q2.set(r > 0.84 ? "#ffffff" : r > 0.66 ? "#d9e4f4" : r > 0.3 ? "#ffffff" : "#d9e4f4");
      }, [0, 0, 0], [0, 0, 0], [1.1, 1, 0.78]);
      return {};
    },
    paw: (k) => {
      const w = "#ffffff", p = "#ffc9d4";
      k.add("fuzzA", sph(1, 30), w, [0, -8e-3, 0.06], [0, 0, 0], [1.1, 0.04, 0.74]);
      k.add("fuzz", sph(1, 22), p, [0, 6e-3, 0.26], [0, 0, 0], [0.44, 0.042, 0.3]);
      for (const [x, z, r] of [[-0.56, -0.04, -0.5], [-0.21, -0.28, -0.16], [0.21, -0.28, 0.16], [0.56, -0.04, 0.5]]) k.add("fuzz", sph(1, 18), p, [x, 6e-3, z], [0, -r, 0], [0.145, 0.042, 0.19]);
      return {};
    },
    heart: (k) => {
      k.add("fuzzA", slab(heartS(0.8), 0.05, 0.07), "#ffffff", [0, 0, 0.02], [0, 0, 0], [1.05, 1, 0.82]);
      return {};
    },
    star: (k) => {
      const g = star(1.12, 0.1, 0.44).rotateX(-PI / 2);
      k.add("fuzzA", g, "#ffffff", [0, -0.012, 0.05], [0, 0, 0], [1.1, 0.52, 0.88]);
      return {};
    }
  },
  bed: {
    cloud: (k, h) => {
      const L = 1.9, W2 = 0.92;
      k.add("gloss", box(L + 0.1, 0.2, W2 + 0.08, 0.09), C.white, [0, 0.2, 0]);
      legs(k, L / 2 - 0.06, W2 / 2 - 0.06, 0.16, 0.05, C.wood);
      bedding(k, L, W2, 0.36, h);
      for (const [z, y, r] of [[-0.32, 0.62, 0.22], [0, 0.74, 0.27], [0.32, 0.6, 0.21], [-0.16, 0.5, 0.24], [0.17, 0.5, 0.24]]) k.add("matte", sph(r, 22), tone("#ffffff", "#eef6ff", 1, 0.4), [-L / 2 - 0.02, y, z], [0, 0, 0], [0.36, 1, 1]);
      for (const [z, y, r] of [[-0.3, 0.32, 0.15], [0, 0.36, 0.18], [0.3, 0.32, 0.15]]) k.add("matte", sph(r, 18), "#ffffff", [L / 2 + 0.04, y, z], [0, 0, 0], [0.38, 1, 1]);
      return { fp: [2.05, 1], top: 0.46, lie: 1 };
    },
    wood: (k, h) => {
      const L = 1.9, W2 = 0.92, a = "#dcb68c", b = "#c99a70";
      k.add("gloss", box(L + 0.08, 0.15, W2 + 0.06, 0.05), a, [0, 0.23, 0]);
      for (const [x, h2] of [[-L / 2 - 0.01, 0.82], [L / 2 + 0.01, 0.48]]) {
        for (const s of [-1, 1]) {
          k.add("gloss", cap(0.045, h2 - 0.09), b, [x, h2 / 2, s * (W2 / 2)]);
          k.add("gloss", sph(0.056), a, [x, h2, s * (W2 / 2)]);
        }
        k.add("gloss", box(0.055, 0.11, W2, 0.025), a, [x, h2 - 0.1, 0]);
        for (let i = 0; i < 5; i++) k.add("gloss", cap(0.018, h2 - 0.44), b, [x, 0.22 + (h2 - 0.34) / 2, (i - 2) * 0.16]);
      }
      bedding(k, L, W2, 0.36, h);
      return { fp: [2.05, 1], top: 0.46, lie: 1 };
    },
    house: (k, h) => {
      const L = 1.9, W2 = 0.92, a = C.white;
      k.add("gloss", box(L + 0.08, 0.16, W2 + 0.06, 0.06), a, [0, 0.23, 0]);
      bedding(k, L, W2, 0.36, h);
      const H3 = 1.42, P3 = 1.92;
      for (const x of [-L / 2, L / 2]) {
        for (const s of [-1, 1]) {
          k.add("gloss", cap(0.034, H3 - 0.07), a, [x, H3 / 2, s * W2 / 2]);
          const l = Math.hypot(W2 / 2, P3 - H3);
          k.add("gloss", cap(0.034, l), a, [x, (H3 + P3) / 2, s * W2 / 4], [s * -Math.atan2(W2 / 2, P3 - H3), 0, 0]);
        }
      }
      for (const [y, z] of [[P3, 0], [H3, -W2 / 2], [H3, W2 / 2]]) k.add("gloss", cap(0.03, L), a, [0, y, z], [0, 0, PI / 2]);
      for (let i = 0; i < 13; i++) {
        const u = i / 12, y = P3 - 0.07 - 0.1 * abs(sin(u * PI * 3));
        k.add("glow", sph(0.022, 10), i % 2 ? "#ffe9ae" : "#ffd2dd", [lerp(-L / 2, L / 2, u), y, 0.02]);
      }
      return { fp: [2.05, 1], top: 0.46, lie: 1 };
    }
  },
  shelf: {
    books: (k, h) => {
      k.add("gloss", box(1.34, 0.095, 0.32, 0.046), C.wood);
      books(k, -0.6, 0.048, 0, [[0.085, 0.27, C.sky], [0.075, 0.23, C.white], [0.09, 0.29, "#a9c8f8"], [0.075, 0.24, C.pink], [0.08, 0.26, C.yel]]);
      k.add("matte", star(0.135, 0.11), "#9bcdfd", [0.06, 0.2, 0.02], [0, 0, 0.06]);
      h.face([0.06, 0.19, 0.083], 0.17);
      trail(k, 0.46, 0.045, 0);
      return { box: [1.34, 0.62] };
    },
    plants: (k) => {
      k.add("gloss", box(1.34, 0.08, 0.32, 0.038), "#dcb68c");
      for (const s of [-1, 1]) k.add("gloss", tube([[s * 0.5, -0.04, 0.12], [s * 0.5, -0.16, 0.02], [s * 0.5, -0.2, -0.13]], 0.016, 14), "#c99a70");
      trail(k, 0.5, 0.04, 0);
      const p = (x, c, r = 1) => k.add("gloss", lathe([[0, 0], [0.06, 0], [0.085, 0.05], [0.08, 0.11], [0.066, 0.115], [0, 0.1]].map((q2) => [q2[0] * r, q2[1] * r])), c, [x, 0.038, 0]);
      p(-0.5, C.pink);
      k.add("matte", sph(0.075, 16), tone("#6fb98c", "#a8dcab", 0.1, 0.3), [-0.5, 0.2, 0], [0, 0, 0], [1, 1.15, 1]);
      daisy(k, -0.5, 0.285, 0.02, 0.5, 0, -0.9, "#ffb3c6");
      p(-0.22, C.white, 1.05);
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4, r = 0.012 + i * 45e-4;
        k.add("leaf", leaf(0.115, 0.036, 0.5), tone("#7fc79b", "#cfeec9", 0.15, 0.3), [-0.22 + sin(a) * r, 0.145, cos(a) * r], [0.18 + i * 0.07, a, 0, "YXZ"]);
      }
      p(0.1, C.yel, 0.95);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        k.add("leaf", tube([[0.1, 0.13, 0], [0.1 + sin(a) * 0.05, 0.22, cos(a) * 0.05], [0.1 + sin(a) * 0.1, 0.27 + i % 3 * 0.03, cos(a) * 0.1]], 6e-3, 10), C.leaf3);
        k.add("leaf", sph(0.028, 10), i % 2 ? C.leaf2 : C.leaf, [0.1 + sin(a) * 0.1, 0.285 + i % 3 * 0.03, cos(a) * 0.1], [0, 0, 0], [1, 0.5, 1]);
      }
      return { box: [1.34, 0.62] };
    },
    cubes: (k, h) => {
      const w = "#fbfdff";
      for (const y of [-0.36, 0, 0.36]) k.add("gloss", box(1.3, 0.055, 0.3, 0.024), w, [0, y, 0]);
      for (const x of [-0.62, -0.02, 0.62]) k.add("gloss", box(0.055, 0.77, 0.3, 0.024), w, [x, 0, 0]);
      k.add("matte", box(1.26, 0.72, 0.02, 8e-3), "#e6f1ff", [0, 0, -0.14]);
      books(k, -0.56, -0.33, 0, [[0.07, 0.25, C.lav], [0.08, 0.22, C.white], [0.07, 0.26, C.sky], [0.07, 0.23, C.pink, 0.12]]);
      books(k, 0.3, 0.028, 0, [[0.07, 0.24, C.mint], [0.07, 0.26, C.yel], [0.08, 0.22, C.sky2]]);
      bear(k, -0.32, 0.03, 0.02, 0.46);
      k.add("matte", star(0.1, 0.08), C.yel, [0.3, -0.21, 0.02], [0, 0, -0.1]);
      mug(k, 0.14, 0.028, 0.03, C.pink, 1.2, 1);
      trail(k, 0.42, 0.39, 0);
      return { box: [1.34, 1] };
    }
  },
  deco: {
    clock: (k, h) => {
      k.add("gloss", new THREE4.TorusGeometry(0.25, 0.04, 14, 56), C.white);
      k.add("matte", new THREE4.CircleGeometry(0.245, 48), "#fdfeff", [0, 0, 4e-3]);
      for (let i = 0; i < 12; i++) k.add("matte", sph(i % 3 ? 0.01 : 0.017, 8), i % 3 ? "#a9c8f8" : "#7dbdfc", [sin(i * PI / 6) * 0.195, cos(i * PI / 6) * 0.195, 0.012], [0, 0, 0], [1, 1, 0.4]);
      for (const s of [-1, 1]) {
        const g = new THREE4.ConeGeometry(0.085, 0.15, 24, 1);
        k.add("gloss", g, C.white, [s * 0.165, 0.265, -0.01], [0, 0, -s * 0.55], [1, 1, 0.5]);
      }
      h.hand("hour", 0.115, 0.018, "#33588a", 0.024);
      h.hand("min", 0.175, 0.012, "#5b8fd0", 0.03);
      k.add("gloss", sph(0.02), C.pink, [0, 0, 0.036]);
      return { box: [0.6, 0.66] };
    },
    frames: (k, h) => {
      const F3 = (x, y, w, hh, c, pic) => {
        k.add("gloss", box(w + 0.07, hh + 0.07, 0.035, 0.016), c, [x, y, 0]);
        h.pic([x, y, 0.0195], w, hh, pic);
      };
      F3(-0.16, 0.12, 0.27, 0.34, C.wood, "cat");
      F3(0.17, 0.22, 0.22, 0.22, C.white, "cloud");
      F3(0.18, -0.12, 0.25, 0.25, C.pink, "us");
      F3(-0.14, -0.25, 0.23, 0.18, C.white, "heart");
      return { box: [0.72, 0.8] };
    },
    lights: (k, h) => {
      const p = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        p.push([lerp(-2.6, 2.6, u), 0.82 - 0.2 * abs(sin(u * PI * 4)) ** 0.8, 0]);
      }
      k.add("gloss", tube(p, 6e-3, 120), "#ffffff");
      for (let i = 0; i < 26; i++) {
        const u = (i + 0.5) / 26;
        h.bulb([lerp(-2.6, 2.6, u), 0.82 - 0.2 * abs(sin(u * PI * 4)) ** 0.8 - 0.045, 0.01], i);
      }
      return { box: [5, 0.3], mid: 1 };
    },
    flags: (k) => {
      const p = [];
      const y = (u) => 0.86 - 0.26 * abs(sin(u * PI * 2)) ** 0.85;
      for (let i = 0; i <= 24; i++) p.push([lerp(-2.4, 2.4, i / 24), y(i / 24), 0]);
      k.add("gloss", tube(p, 7e-3, 100), "#ffffff");
      for (let i = 0; i < 18; i++) {
        const u = (i + 0.5) / 18, s = new THREE4.Shape();
        s.moveTo(-0.095, 0);
        s.lineTo(0.095, 0);
        s.quadraticCurveTo(0.06, -0.1, 0, -0.19);
        s.quadraticCurveTo(-0.06, -0.1, -0.095, 0);
        k.add("leaf", new THREE4.ExtrudeGeometry(s, { depth: 6e-3, bevelEnabled: true, bevelSize: 6e-3, bevelThickness: 4e-3, bevelSegments: 2 }), [C.sky2, "#ffffff", C.pink, C.yel, C.mint, C.lav][i % 6], [lerp(-2.4, 2.4, u), y(u) - 4e-3, 4e-3], [0, 0, -cos(u * PI * 4) * 0.18 * Math.sign(cos(u * PI * 2) || 1)]);
      }
      return { box: [5, 0.3], mid: 1 };
    }
  },
  side: {
    tea: (k) => {
      const y = 0.6;
      k.add("gloss", lathe([[0, y - 0.06], [0.24, y - 0.06], [0.285, y - 0.035], [0.285, y - 0.01], [0.25, y], [0, y]], 56), C.wood);
      for (let i = 0; i < 3; i++) {
        const a = i * 2 * PI / 3 + 0.5;
        k.add("gloss", cap(0.024, y - 0.12), C.white, [sin(a) * 0.15, y / 2 - 0.02, cos(a) * 0.15], [cos(a) * -0.13, 0, sin(a) * 0.13]);
      }
      k.add("gloss", lathe([[0, 0], [0.1, 0], [0.128, 0.05], [0.12, 0.12], [0.075, 0.175], [0.05, 0.185], [0, 0.188]]), tone("#8fc4fa", "#c4e1ff", y, y + 0.19), [-0.08, y, -0.04]);
      k.add("gloss", sph(0.021), C.yel, [-0.08, y + 0.203, -0.04]);
      k.add("gloss", tube([[-0.17, y + 0.06, 0.02], [-0.235, y + 0.09, 0.05], [-0.26, y + 0.15, 0.06]], 0.017, 16), "#a9d3fd");
      k.add("gloss", tube([[-0.02, y + 0.15, -0.07], [0.06, y + 0.17, -0.1], [0.075, y + 0.09, -0.105], [0.035, y + 0.04, -0.08]], 0.013, 20), C.yel);
      mug(k, 0.13, y, 0.07, C.pink, 1, 1.2);
      k.add("gloss", lathe([[0, 0], [0.085, 4e-3], [0.1, 0.016], [0.09, 0.018], [0, 0.012]]), "#ffffff", [-0.02, y, 0.17]);
      for (const [x, z, r] of [[-0.045, 0.165, 0.3], [0, 0.185, 1.4]]) {
        k.add("matte", sph(1, 14), "#e8b679", [x, y + 0.026, z], [0, r, 0], [0.034, 0.014, 0.034]);
        for (let i = 0; i < 4; i++) k.add("matte", sph(55e-4, 6), "#8a5c42", [x + sin(i * 1.7 + r) * 0.018, y + 0.04, z + cos(i * 1.7 + r) * 0.018]);
      }
      return { fp: [0.54, 0.54], top: y };
    },
    radio: (k) => {
      const y = 0.5;
      k.add("gloss", box(0.56, 0.06, 0.42, 0.028), "#dcb68c", [0, y - 0.03, 0]);
      legs(k, 0.22, 0.15, y - 0.05, 0.024, "#c99a70");
      k.add("gloss", box(0.4, 0.035, 0.3, 0.015), "#dcb68c", [0, 0.18, 0]);
      k.add("gloss", box(0.34, 0.22, 0.15, 0.055), "#ffcf9f", [-0.06, y + 0.11, -0.03]);
      k.add("matte", sph(0.066), "#fff3e2", [-0.14, y + 0.11, 0.043], [0, 0, 0], [1, 1, 0.16]);
      for (let i = 0; i < 9; i++) k.add("matte", sph(7e-3, 6), "#c89a72", [-0.14 + (i % 3 - 1) * 0.026, y + 0.11 + ((i / 3 | 0) - 1) * 0.026, 0.054]);
      k.add("glow", box(0.1, 0.05, 6e-3, 2e-3), "#fff0bd", [0.02, y + 0.145, 0.046]);
      for (const s of [0, 1]) k.add("gloss", sph(0.016), C.red, [-5e-3 + s * 0.05, y + 0.075, 0.048]);
      k.add("gloss", tube([[-0.17, y + 0.22, -0.05], [-0.06, y + 0.3, -0.05], [0.05, y + 0.22, -0.05]], 0.01, 18), C.red);
      k.add("gloss", cap(4e-3, 0.22), "#e9eef7", [0.09, y + 0.31, -0.07], [0, 0, -0.4]);
      for (const [i, w, c] of [[0, 0.24, C.sky], [1, 0.21, C.pink], [2, 0.22, C.mint]]) k.add("matte", box(w, 0.045, 0.18, 0.016), c, [0, 0.22 + i * 0.047, 0], [0, i * 0.25 - 0.2, 0]);
      mug(k, 0.2, y, 0.06, C.white, 0.95, 1.2);
      return { fp: [0.58, 0.46], top: y };
    }
  },
  hobby: {
    guitar: (k, h) => {
      for (const s of [-1, 1]) {
        k.add("gloss", tube([[s * 0.15, 0.015, 0.15], [s * 0.1, 0.16, 0.06], [0, 0.4, -0.1]], 0.014, 18), C.white);
        k.add("gloss", sph(0.022), C.white, [s * 0.15, 0.02, 0.15]);
      }
      k.add("gloss", tube([[0, 0.4, -0.1], [0, 0.02, -0.2]], 0.014, 8), C.white);
      h.sub("guitar", guitarBody, [0, 0.135, 0.03], [-0.19, 0, 0]);
      return { fp: [0.46, 0.42], top: 0.1 };
    },
    easel: (k, h) => {
      const w = "#dcb68c";
      for (const s of [-1, 1]) k.add("gloss", tube([[s * 0.27, 0.02, 0.14], [s * 0.06, 1.32, -0.06]], 0.02, 8), w);
      k.add("gloss", tube([[0, 0.02, -0.26], [0, 1.26, -0.08]], 0.018, 8), w);
      k.add("gloss", box(0.62, 0.045, 0.08, 0.018), w, [0, 0.5, 0.09]);
      k.add("gloss", cap(0.014, 0.3), w, [0, 1, 0.01], [0, 0, PI / 2]);
      k.add("matte", box(0.56, 0.6, 0.035, 0.01), "#ffffff", [0, 0.83, 0.055], [-0.155, 0, 0]);
      h.pic([0, 0.832, 0.0745], 0.52, 0.56, "paint", -0.155);
      for (let i = 0; i < 4; i++) k.add("gloss", lathe([[0, 0], [0.026, 0], [0.026, 0.035], [0.018, 0.04], [0, 0.036]], 16), [C.sky, C.pink, C.yel, C.leaf][i], [-0.2 + i * 0.062, 0.522, 0.1]);
      k.add("gloss", cap(6e-3, 0.16), "#c99a70", [0.2, 0.6, 0.115], [0, 0, -0.3]);
      k.add("matte", sph(0.012), C.sky, [0.225, 0.685, 0.115], [0, 0, -0.3], [1, 1.8, 1]);
      return { fp: [0.62, 0.46], top: 0.5 };
    }
  },
  season: SEASON_ITEMS,
  seasonwall: SEASON_WALL,
  pet: {
    // บน = จุดที่แมวขึ้นไปนั่งได้ [x, y, z]
    cushion: (k) => {
      for (let i = 0; i < 10; i++) {
        const t = i / 10 * 2 * PI;
        k.add("fuzzA", sph(0.125, 12), "#ffffff", [sin(t) * 0.3, 0.105, cos(t) * 0.25], [0, 0, 0], [1.15, 0.95, 1.05]);
      }
      k.add("matte", sph(0.29), "#cfe6ff", [0, 0.055, 0], [0, 0, 0], [1, 0.24, 0.85]);
      return { cat: [0, 0.1, 0], bedcat: 1 };
    },
    tower: (k) => {
      const p = "#f0dcc0", r = "#d9b993";
      k.add("fuzzA", lathe([[0, 0], [0.36, 0], [0.4, 0.03], [0.38, 0.07], [0, 0.08]], 48), "#ffffff");
      const post = (x, z, y0, y1) => {
        const n = Math.round((y1 - y0) / 0.034);
        for (let i = 0; i < n; i++) k.add("matte", new THREE4.TorusGeometry(0.052, 0.02, 8, 22), i % 2 ? r : p, [x, y0 + (i + 0.5) * (y1 - y0) / n, z], [PI / 2, 0, 0]);
      };
      post(-0.16, -0.1, 0.07, 0.55);
      post(0.18, -0.08, 0.07, 0.98);
      k.add("fuzzA", lathe([[0, 0.54], [0.26, 0.54], [0.3, 0.57], [0.29, 0.61], [0, 0.62]], 48), "#ffffff", [-0.14, 0, 0.02]);
      k.add("fuzzA", lathe([[0, 0.96], [0.18, 0.96], [0.27, 1], [0.29, 1.08], [0.26, 1.1], [0.22, 1.05], [0, 1.03]], 48), "#ffffff", [0.16, 0, 0]);
      k.add("gloss", cap(4e-3, 0.2), "#ffffff", [-0.32, 0.44, 0.12]);
      k.add("fuzz", sph(0.048, 12), C.pink, [-0.32, 0.32, 0.12]);
      return { fp: [0.8, 0.66], cat: [0.16, 1.04, 0], mid: [-0.14, 0.61, 0.02], top: 1.1 };
    },
    box: (k, h) => {
      const c = "#dfb98d", d = "#cba275", w = 0.62, D = 0.46, H3 = 0.32, t = 0.022;
      k.add("matte", box(w, t, D, 8e-3), d, [0, 0.012, 0]);
      for (const s of [-1, 1]) {
        k.add("matte", box(w, H3, t, 8e-3), c, [0, H3 / 2, s * D / 2]);
        k.add("matte", box(t, H3, D, 8e-3), c, [s * w / 2, H3 / 2, 0]);
        k.add("matte", box(w, 0.17, t * 0.8, 7e-3), "#ecca9f", [0, H3 + 0.04, s * (D / 2 + 0.07)], [s * 1.05, 0, 0]);
        k.add("matte", box(0.15, t * 0.8, D * 0.96, 7e-3), "#ecca9f", [s * (w / 2 + 0.062), H3 + 0.042, 0], [0, 0, s * 0.55]);
      }
      k.add("fuzzA", sph(1, 18), "#ffffff", [0, 0.06, 0], [0, 0, 0], [0.27, 0.05, 0.19]);
      h.face([0, 0.16, D / 2 + 0.013], 0.22, "cat");
      return { fp: [0.7, 0.56], cat: [0, 0.1, 0], bedcat: 1 };
    }
  },
  dog: {
    // cat = จุดที่หมาขึ้นไปนอน · toys = ไม่มีที่นอน แตะแล้วเล่นบอล
    house: (k) => {
      const w = 0.98, D = 0.82, H3 = 0.7, c = "#fff3dc", t = 0.05, z = D / 2 - t / 2;
      k.add("matte", box(w, 0.05, D, 0.02), "#dcb68c", [0, 0.025, 0]);
      k.add("matte", box(w, H3, t, 0.02), c, [0, H3 / 2 + 0.02, -z]);
      for (const s of [-1, 1]) k.add("matte", box(t, H3, D, 0.02), c, [s * (w / 2 - t / 2), H3 / 2 + 0.02, 0]);
      const f = new THREE4.Shape(), r = 0.33, h = 0.38, a = w / 2 - 5e-3;
      f.moveTo(-a, 0);
      f.lineTo(-r, 0);
      f.lineTo(-r, h);
      f.absarc(0, h, r, PI, 0, true);
      f.lineTo(r, 0);
      f.lineTo(a, 0);
      f.lineTo(a, H3);
      f.lineTo(0, H3 + 0.34);
      f.lineTo(-a, H3);
      f.closePath();
      const g = new THREE4.ExtrudeGeometry(f, { depth: t, bevelEnabled: true, bevelSize: 8e-3, bevelThickness: 8e-3, bevelSegments: 2, curveSegments: 20 });
      k.add("matte", g, c, [0, 0.03, z - t / 2]);
      k.add("gloss", new THREE4.TorusGeometry(r + 0.012, 0.024, 10, 32, PI), "#ffffff", [0, h + 0.03, D / 2 + 5e-3]);
      for (const s of [-1, 1]) k.add("gloss", cap(0.024, h - 0.02), "#ffffff", [s * (r + 0.012), h / 2 + 0.03, D / 2 + 5e-3]);
      const L = Math.hypot(w / 2 + 0.1, 0.4), an = Math.atan2(0.4, w / 2 + 0.1);
      for (const s of [-1, 1]) {
        k.add("matteA", box(L, 0.06, D + 0.16, 0.028), "#ffffff", [s * (w / 2 + 0.1) / 2, H3 + 0.22, 0.01], [0, 0, -s * an]);
      }
      k.add("gloss", cap(0.04, D + 0.1), "#ffffff", [0, H3 + 0.425, 0.01], [PI / 2, 0, 0]);
      k.add("fuzzA", sph(1, 18), "#ffffff", [0, 0.06, 0], [0, 0, 0], [0.4, 0.05, 0.34]);
      k.add("gloss", cap(0.018, 0.09), "#ffffff", [0, H3 + 0.2, D / 2 + 0.03], [0, 0, PI / 2]);
      for (const s of [-1, 1]) for (const q2 of [-1, 1]) k.add("gloss", sph(0.026, 12), "#ffffff", [s * 0.058, H3 + 0.2 + q2 * 0.019, D / 2 + 0.03]);
      return { fp: [1.02, 0.86], cat: [0, 0.07, 0.26], low: 1, top: 1.1 };
    },
    bed: (k, h) => {
      for (let i = 0; i < 14; i++) {
        const t = (i + 0.5) / 14 * 2 * PI;
        if (abs(t - PI * 2) < 0.3 || t < 0.3) continue;
        k.add("fuzzA", sph(0.135, 12), "#ffffff", [sin(t) * 0.4, 0.12, cos(t) * 0.31], [0, 0, 0], [1.1, 1.05, 1.05]);
      }
      k.add("matte", sph(0.4), "#fff6e6", [0, 0.055, 0], [0, 0, 0], [1, 0.2, 0.78]);
      for (const [x, z, r] of [[0, 0.04, 0.06], [-0.075, -0.045, 0.028], [-0.028, -0.08, 0.03], [0.028, -0.08, 0.03], [0.075, -0.045, 0.028]]) k.add("matte", sph(r, 14), "#f3cdb8", [x, 0.128, z], [0, 0, 0], [1, 0.25, 0.9]);
      return { cat: [0, 0.1, 0], bedcat: 1 };
    },
    basket: (k) => {
      const w = "#e2bd8d", d = "#cda06c";
      for (let i = 0; i < 7; i++) k.add("matte", new THREE4.TorusGeometry(0.2 + i * 8e-3, 0.023, 8, 36), i % 2 ? w : d, [0, 0.03 + i * 0.036, 0], [PI / 2, 0, 0]);
      k.add("matte", new THREE4.CylinderGeometry(0.21, 0.19, 0.03, 28), d, [0, 0.02, 0]);
      k.add("fuzzA", new THREE4.TorusGeometry(0.25, 0.03, 10, 36), "#ffffff", [0, 0.275, 0], [PI / 2, 0, 0]);
      k.add("matte", sph(0.22, 18), "#fff6e6", [0, 0.2, 0], [0, 0, 0], [1, 0.3, 1]);
      k.add("gloss", sph(0.085, 24), "#ff8f7d", [-0.09, 0.3, 0.06]);
      k.add("matte", new THREE4.TorusGeometry(0.084, 0.01, 8, 32), "#ffffff", [-0.09, 0.3, 0.06], [0.4, 0.6, 0]);
      k.add("gloss", sph(0.062, 20), "#ffd76b", [0.11, 0.28, 0.09]);
      const B = (x, y, z, r) => {
        k.add("gloss", cap(0.024, 0.15), "#fff6e6", [x, y, z], [0, 0, r]);
        for (const s of [-1, 1]) for (const q2 of [-1, 1]) k.add("gloss", sph(0.032, 12), "#fff6e6", [x - sin(r) * s * 0.09 + cos(r) * q2 * 0.024, y + cos(r) * s * 0.09 + sin(r) * q2 * 0.024, z]);
      };
      B(0.06, 0.36, -0.06, -0.5);
      k.add("matte", new THREE4.TorusGeometry(0.062, 0.024, 10, 28), "#8dbcf0", [-0.08, 0.33, -0.09], [0.3, 0.3, 0]);
      return { fp: [0.54, 0.54], toys: 1, top: 0.4 };
    }
  },
  bird: {
    // spots = จุดเกาะ [x, y, z] · via = จุดที่ต้องบินผ่านก่อนเข้า (ประตูกรง) · swing = คานแกว่งได้
    stand: (k) => {
      k.add("matteA", lathe([[0, 0], [0.22, 0], [0.25, 0.025], [0.22, 0.06], [0.07, 0.085], [0, 0.09]], 40), "#ffffff");
      k.add("gloss", cap(0.026, 0.86), "#dcb68c", [0, 0.5, 0]);
      k.add("gloss", cap(0.026, 0.52), "#c99a70", [0, 0.95, 0], [0, 0, PI / 2]);
      for (const s of [-1, 1]) {
        k.add("matteA", sph(0.04, 16), "#ffffff", [s * 0.29, 0.95, 0]);
        k.add("gloss", lathe([[0, 0], [0.055, 0], [0.07, 0.055], [0.06, 0.058], [0.05, 0.015], [0, 0.012]], 28), "#ffffff", [s * 0.2, 0.955, 0.085]);
        for (let i = 0; i < 9; i++) k.add("matte", sph(0.012, 8), s > 0 ? ["#ffd76b", "#e0b070", "#fff3d0"][i % 3] : "#bfe2ff", [s * 0.2 + cos(i * 2.4) * 0.034, 0.985, 0.085 + sin(i * 2.4) * 0.034]);
      }
      k.add("gloss", cap(4e-3, 0.15), "#ffffff", [0.1, 0.86, 0]);
      ["#ff9fb4", "#ffd76b", "#8dbcf0"].forEach((c, i) => k.add("gloss", sph(0.022, 14), c, [0.1, 0.83 - i * 0.042, 0]));
      return { fp: [0.5, 0.46], cat: [0, 0.972, 0], spots: [[-0.09, 0.972, 0], [0.09, 0.972, 0]], top: 1 };
    },
    tree: (k) => {
      const w = "#b98a62", d = "#a87b55", lf = tone("#83c99a", "#c3ebbd", 0.5, 1.5);
      k.add("matteA", lathe([[0, 0], [0.17, 0], [0.24, 0.1], [0.25, 0.2], [0.215, 0.21], [0.2, 0.17], [0, 0.17]], 44), "#ffffff");
      k.add("matte", sph(0.2), C.soil, [0, 0.175, 0], [0, 0, 0], [1, 0.22, 1]);
      k.add("matte", tube([[0, 0.14, 0], [0.035, 0.45, 0.01], [-0.02, 0.8, -0.01], [0.02, 1.16, -0.03]], 0.036, 28), w);
      k.add("matte", tube([[0.02, 0.5, 0], [-0.1, 0.63, 0.03], [-0.24, 0.665, 0.05], [-0.38, 0.675, 0.05]], 0.025, 24), d);
      k.add("matte", tube([[-0.01, 0.78, 0], [0.1, 0.9, 0.02], [0.24, 0.935, 0.04], [0.37, 0.945, 0.04]], 0.025, 24), d);
      for (const [x, y, z, r] of [[-0.4, 0.72, 0.02, 0.085], [0.4, 0.99, 0.01, 0.085], [0.02, 1.26, -0.04, 0.16], [-0.12, 1.17, -0.05, 0.11], [0.15, 1.19, -0.06, 0.115], [0.03, 1.17, 0.07, 0.09]]) k.add("fuzz", sph(r, 14), lf, [x, y, z]);
      for (const [x, y, z, c] of [[-0.02, 1.3, 0.1, "#ffb3c1"], [0.14, 1.22, 0.05, "#ffd76b"], [-0.14, 1.2, 0.05, "#ffb3c1"], [0.41, 1.02, 0.08, "#ffd76b"]]) k.add("gloss", sph(0.022, 12), c, [x, y, z]);
      k.add("gloss", cap(4e-3, 0.16), "#ffffff", [0.12, 0.82, 0.03]);
      k.add("matteA", new THREE4.TorusGeometry(0.05, 0.012, 10, 26), "#ffffff", [0.12, 0.69, 0.03]);
      return { fp: [0.56, 0.46], cat: [0.25, 0.962, 0.042], spots: [[-0.25, 0.692, 0.05], [0.25, 0.962, 0.042]], top: 1.4 };
    },
    /* กรงกับชิงช้าแขวนจากเพดาน ไม่กินพื้น จึงไม่ชนมุมของตัวอื่นและไม่บังเตียง · air = ไม่มีพื้นที่บนพื้น · spot = จุดแขวนเริ่มต้น */
    cage: (k, h) => {
      const R3 = 0.3, Y = 1.14, y0 = Y + 0.05, y1 = Y + 0.62, t = 75e-4, B = 0.26;
      k.add("gloss", lathe([[0, Y - 0.045], [0.05, Y - 0.04], [0.12, Y], [R3 + 0.04, Y + 0.015], [R3 + 0.045, y0 + 0.02], [R3 + 0.01, y0 + 0.03], [0, y0 + 0.01]], 48), "#ffffff");
      k.add("gloss", sph(0.03, 14), "#ffd488", [0, Y - 0.06, 0]);
      k.add("matteA", new THREE4.CylinderGeometry(R3 - 0.01, R3 - 0.01, 0.02, 40), "#ffffff", [0, y0 + 0.022, 0]);
      const N = 18;
      for (let i = 0; i < N; i++) {
        const a = (i + 0.5) / N * 2 * PI, x = sin(a), z = cos(a), door = z > 0.6;
        if (!door) k.add("gloss", cap(t, y1 - y0 - 0.02), "#ffffff", [x * R3, (y0 + y1) / 2, z * R3]);
        k.add("gloss", tube([0, 0.25, 0.5, 0.75, 1].map((u) => [x * R3 * cos(u * 1.5), y1 + sin(u * 1.5) * B, z * R3 * cos(u * 1.5)]), t, 12), "#ffffff");
      }
      for (const [y, r] of [[y1, R3], [y0 + 0.05, R3]]) k.add("gloss", new THREE4.TorusGeometry(r, 0.013, 10, 56), "#ffffff", [0, y, 0], [PI / 2, 0, 0]);
      k.add("gloss", new THREE4.TorusGeometry(0.045, 0.01, 10, 28), "#ffd488", [0, y1 + B + 0.045, 0]);
      k.add("matteA", sph(0.03, 14), "#ffffff", [0, y1 + B + 2e-3, 0]);
      k.add("gloss", cap(0.018, R3 * 2 - 0.06), "#dcb68c", [0, y0 + 0.15, -0.02], [0, 0, PI / 2]);
      k.add("gloss", lathe([[0, 0], [0.045, 0], [0.058, 0.045], [0.048, 0.048], [0, 0.012]], 24), "#ffd488", [0.17, y0 + 0.035, 0.12]);
      h.cord([[0, y1 + B + 0.09]]);
      const c = [0, y0 + 0.166, -0.02];
      return { fp: [0.7, 0.66], air: 1, spot: [0.03, -0.92], cat: c, spots: [c], via: [0, c[1] + 0.06, 0.78], top: y1 + B };
    },
    swing: (k, h) => {
      const T3 = 2.06, L = 0.8;
      k.add("gloss", cap(0.024, 0.56), "#dcb68c", [0, T3, 0], [0, 0, PI / 2]);
      for (const s of [-1, 1]) k.add("fuzz", sph(0.075, 14), tone("#83c99a", "#c3ebbd", T3 - 0.1, T3 + 0.1), [s * 0.2, T3 + 0.01, 0], [0, 0, 0], [1.5, 0.8, 0.9]);
      k.add("gloss", sph(0.03, 14), "#ffb3c1", [-0.12, T3 + 0.02, 0.06]);
      k.add("gloss", sph(0.026, 14), "#ffd76b", [0.15, T3 + 0.04, 0.06]);
      h.cord([[-0.24, T3], [0.24, T3]]);
      h.swing([0, T3, 0], (q2) => {
        for (const s of [-1, 1]) q2.add("gloss", cap(6e-3, L), "#ffffff", [s * 0.17, -L / 2, 0]);
        q2.add("gloss", cap(0.022, 0.42), "#c99a70", [0, -L, 0], [0, 0, PI / 2]);
        for (const s of [-1, 1]) q2.add("gloss", sph(0.032, 14), s > 0 ? "#ff9fb4" : "#8dbcf0", [s * 0.21, -L, 0]);
      });
      const c = [0, T3 - L + 0.02, 0];
      return { fp: [0.66, 0.4], air: 1, spot: [0.03, -0.85], cat: c, spots: [c], swing: L, top: T3 };
    }
  },
  // ของที่บอกสภาพไฟล์ (setNews) ไม่อยู่ในแค็ตตาล็อก ผู้ใช้เลือกหรือลากไม่ได้ · box ใน shapes.js ด้านแรกคือกว้าง
  news: {
    parcel1: (k) => parcels(k, 1),
    parcel2: (k) => parcels(k, 2),
    parcel3: (k) => parcels(k, 3),
    bag: (k, h) => {
      const g = lathe([[0, 0], [0.17, 5e-3], [0.255, 0.07], [0.27, 0.17], [0.22, 0.29], [0.13, 0.38], [0.075, 0.425], [0.1, 0.48], [0.15, 0.55], [0.135, 0.55], [0.06, 0.44]], 56), P3 = g.attributes.position;
      for (let i = 0; i < P3.count; i++) {
        const x = P3.getX(i), y = P3.getY(i), z = P3.getZ(i), a = Math.atan2(z, x), s = 1 + 0.05 * sin(a * 7 + y * 8) * Math.min(1, y * 6) + 0.02 * sin(a * 12);
        P3.setX(i, x * s);
        P3.setZ(i, z * s);
      }
      g.computeVertexNormals();
      k.add("leaf", g, tone("#7f9a94", "#a9c0b8", 0.05, 0.5));
      k.add("gloss", new THREE4.TorusGeometry(0.08, 0.02, 10, 26), C.yel, [0, 0.425, 0], [PI / 2, 0, 0]);
      h.fume([-0.17, 0, 0.17], 0.66);
      return { fp: [0.5, 0.48], top: 0.56 };
    }
  },
  gift: {
    bear: (k) => {
      bear(k, 0, 0, 0, 1);
      return { fp: [0.42, 0.42] };
    },
    hourglass: (k, h) => {
      k.add("gloss", lathe([[0, 0], [0.2, 0], [0.22, 0.04], [0.18, 0.09], [0.16, 0.34], [0.19, 0.38], [0, 0.39]], 40), C.white);
      const y = 0.39;
      for (const q2 of [y + 0.02, y + 0.46]) k.add("gloss", lathe([[0, -0.02], [0.12, -0.02], [0.135, 0], [0.12, 0.02], [0, 0.02]], 36), "#dcb68c", [0, q2, 0]);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.5;
        k.add("gloss", cap(0.011, 0.4), "#c99a70", [sin(a) * 0.108, y + 0.24, cos(a) * 0.108]);
      }
      h.glass(lathe([[0, 0.03], [0.075, 0.035], [0.088, 0.09], [0.062, 0.17], [0.012, 0.24], [0.062, 0.31], [0.088, 0.39], [0.075, 0.445], [0, 0.45]], 32), [0, y, 0]);
      h.anim("sand", y);
      return { fp: [0.42, 0.42], top: 0.9 };
    },
    fishbowl: (k, h) => {
      k.add("gloss", lathe([[0, 0], [0.2, 0], [0.23, 0.04], [0.17, 0.1], [0.14, 0.4], [0.2, 0.46], [0, 0.47]], 40), "#cfe6ff");
      const y = 0.47;
      for (let i = 0; i < 16; i++) k.add("gloss", sph(0.022, 8), [C.white, C.sky2, C.pink][i % 3], [sin(i * 2.4) * 0.024 * Math.sqrt(i) * 1.3, y + 0.04, cos(i * 2.4) * 0.024 * Math.sqrt(i) * 1.3], [0, 0, 0], [1, 0.7, 1]);
      for (let i = 0; i < 4; i++) k.add("leaf", leaf(0.17, 0.024, 0.7), C.leaf, [-0.07 + i * 0.012, y + 0.05, -0.05], [0.1, i * 1.7, 0, "YXZ"]);
      h.glass(lathe([[0, 0], [0.11, 4e-3], [0.19, 0.08], [0.205, 0.17], [0.165, 0.27], [0.125, 0.3], [0.135, 0.315]], 44), [0, y, 0]);
      h.anim("fish", y);
      return { fp: [0.46, 0.46], top: 0.9 };
    },
    gramophone: (k, h) => {
      const y = 0.48;
      k.add("gloss", box(0.5, 0.07, 0.46, 0.03), "#dcb68c", [0, y - 0.035, 0]);
      legs(k, 0.19, 0.17, y - 0.06, 0.026, "#c99a70");
      k.add("gloss", box(0.38, 0.15, 0.36, 0.045), "#c98f63", [0, y + 0.075, 0]);
      k.add("gloss", box(0.41, 0.03, 0.39, 0.014), "#e0b07a", [0, y + 0.015, 0]);
      k.add("gloss", tube([[-0.12, y + 0.14, -0.13], [-0.13, y + 0.3, -0.17], [-0.1, y + 0.42, -0.1]], 0.018, 20), C.yel);
      const g = lathe([[0.02, 0], [0.035, 0.08], [0.075, 0.17], [0.15, 0.25], [0.235, 0.29], [0.225, 0.285], [0.14, 0.235], [0.066, 0.16], [0.026, 0.08]], 48);
      k.add("leaf", g, tone("#ffd98a", "#ffb7c5", y + 0.4, y + 0.66), [-0.11, y + 0.4, -0.12], [0.85, 0.35, 0, "YXZ"]);
      h.anim("disc", y + 0.158);
      k.add("gloss", tube([[0.15, y + 0.17, -0.12], [0.13, y + 0.2, -0.02], [0.05, y + 0.185, 0.04]], 8e-3, 14), C.white);
      return { fp: [0.52, 0.48], top: 1 };
    },
    starlamp: (k, h) => {
      k.add("gloss", lathe([[0, 0], [0.13, 0], [0.15, 0.03], [0.05, 0.07], [0.02, 0.14], [0, 0.15]], 36), C.white);
      k.add("gloss", cap(0.014, 0.34), C.white, [0, 0.28, 0]);
      h.shade(star(0.25, 0.16), [0, 0.66, 0], [0, 0, 0.1]);
      h.face([0, 0.65, 0.088], 0.24);
      return { fp: [0.4, 0.34], halo: [0, 0.66, 0.12] };
    },
    trophy: (k, h) => {
      k.add("gloss", lathe([[0, 0], [0.19, 0], [0.21, 0.04], [0.17, 0.09], [0.155, 0.34], [0.185, 0.38], [0, 0.39]], 40), "#dfeaff");
      const y = 0.39, c = "#ffd062";
      k.add("gloss", box(0.2, 0.07, 0.2, 0.02), "#8a6a5a", [0, y + 0.035, 0]);
      k.add("gloss", lathe([[0, 0.07], [0.065, 0.07], [0.07, 0.09], [0.022, 0.12], [0.018, 0.17], [0.06, 0.2], [0.118, 0.28], [0.135, 0.4], [0.125, 0.405], [0.105, 0.29], [0, 0.23]], 44), c, [0, y, 0]);
      for (const s of [-1, 1]) k.add("gloss", tube([[s * 0.12, y + 0.37, 0], [s * 0.2, y + 0.36, 0], [s * 0.19, y + 0.26, 0], [s * 0.09, y + 0.24, 0]], 0.013, 22), c);
      k.add("matte", star(0.05, 0.03), "#fff3c4", [0, y + 0.32, 0.118], [-0.18, 0, 0]);
      return { fp: [0.42, 0.42], top: 0.8 };
    }
  }
};
function trail(k, X, Y, Z) {
  k.add("gloss", lathe([[0, 0], [0.07, 0], [0.115, 0.05], [0.115, 0.12], [0.092, 0.15], [0.08, 0.13], [0, 0.12]]), C.white, [X, Y, Z]);
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4, r = 0.02 + 0.05 * (i * 7 % 10 / 10);
    k.add("leaf", leaf(0.12, 0.048, 0.9), i % 3 ? C.leaf2 : C.leaf, [X + sin(a) * r, Y + 0.125, Z + cos(a) * r], [0.5 + i % 4 * 0.28, a, 0, "YXZ"]);
  }
  for (const [dx, len, ph] of [[-0.07, 0.52, 0], [0.03, 0.74, 1.5], [0.1, 0.42, 3]]) {
    const pt = (q2) => [X + dx * (1 + q2 * 0.8) + sin(q2 * 7 + ph) * 0.035, Y + 0.115 - q2 * q2 * len - q2 * 0.02, Z + 0.12 + 0.07 * sin(min(1, q2 * 3) * PI / 2)];
    k.add("leaf", tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(pt), 8e-3, 24), C.leaf3);
    for (let i = 1; i < 9; i++) k.add("leaf", leaf(0.098, 0.044, 0.5), i % 2 ? C.leaf2 : C.leaf, pt(i / 8), [2.2, (i % 2 ? 1 : -1) * 0.9 + ph * 0.1, 0, "YXZ"]);
  }
}
function guitarBody(k) {
  const s = new THREE4.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.25, 0, 0.235, 0.235, 0.125, 0.275);
  s.bezierCurveTo(0.1, 0.3, 0.165, 0.36, 0.15, 0.42);
  s.bezierCurveTo(0.13, 0.5, 0.05, 0.485, 0, 0.485);
  s.bezierCurveTo(-0.05, 0.485, -0.13, 0.5, -0.15, 0.42);
  s.bezierCurveTo(-0.165, 0.36, -0.1, 0.3, -0.125, 0.275);
  s.bezierCurveTo(-0.235, 0.235, -0.25, 0, 0, 0);
  const e = (d, b) => new THREE4.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 20 });
  k.add("gloss", e(0.06, 0.016).translate(0, 0, -0.03), "#c98f58");
  k.add("gloss", e(4e-3, 4e-3).translate(0, 0, 0.046), "#f0c690");
  k.add("matte", new THREE4.CircleGeometry(0.05, 32), "#5a4038", [0, 0.315, 0.0555]);
  k.add("gloss", new THREE4.TorusGeometry(0.054, 7e-3, 8, 36), C.white, [0, 0.315, 0.055]);
  k.add("gloss", box(0.12, 0.02, 0.016, 6e-3), "#8a6248", [0, 0.135, 0.06]);
  k.add("gloss", box(0.052, 0.5, 0.028, 0.01), "#8a6248", [0, 0.7, 0.044]);
  for (let i = 0; i < 8; i++) k.add("gloss", box(0.05, 5e-3, 4e-3, 1e-3), "#f4e4cc", [0, 0.52 + i * 0.052, 0.059]);
  k.add("gloss", box(0.08, 0.13, 0.026, 0.012), "#c98f58", [0, 1.01, 0.036], [-0.1, 0, 0]);
  for (const q2 of [-1, 1]) for (let i = 0; i < 3; i++) k.add("gloss", sph(0.011, 8), C.white, [q2 * 0.05, 0.97 + i * 0.038, 0.036]);
  for (let i = 0; i < 4; i++) k.add("gloss", new THREE4.CylinderGeometry(13e-4, 13e-4, 0.83, 4), "#ffffff", [(i - 1.5) * 0.011, 0.55, 0.066]);
}

// src/life.js
var LIFE = ["water", "tea", "read", "guitar", "paint", "feed"];
var LIFE_NAMES = { water: "รดน้ำต้นไม้", tea: "จิบชา", read: "อ่านหนังสือ", guitar: "เล่นกีตาร์", paint: "วาดรูป", feed: "ให้ขนมแมว" };
var soft = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, "rgba(255,255,255,.9)");
  r.addColorStop(0.5, "rgba(255,255,255,.35)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE5.CanvasTexture(c);
};
var Life = class {
  constructor(h) {
    this.h = h;
    const M = h.room3.M, y0 = h.chestW.y, grp = (f) => {
      const k = new Kit(), g = new THREE5.Group();
      f(k, g);
      k.into(g, M);
      return g;
    };
    const inHand = (f) => {
      const g = grp(f), o = new THREE5.Group();
      o.add(g);
      o.position.y = -y0;
      o.visible = false;
      o.g = g;
      h.b.chest.add(o);
      return o;
    };
    this.can = inHand((k) => {
      k.add("gloss", lathe([[0, 0], [0.1, 0], [0.118, 0.02], [0.108, 0.15], [0.098, 0.165], [0.088, 0.155], [0, 0.12]]), tone("#7dbdfc", "#c3e2ff", 0, 0.17), [0.02, -0.17, 0]);
      k.add("gloss", new THREE5.TorusGeometry(0.11, 8e-3, 8, 32), "#ffffff", [0.02, -0.13, 0], [PI / 2, 0, 0]);
      k.add("gloss", tube([[0.11, -0.13, 0], [0.2, -0.1, 0], [0.27, 0.02, 0]], 0.017, 16), "#9acbfc");
      k.add("gloss", lathe([[0, 0], [0.02, 0], [0.046, 0.035], [0.044, 0.046], [0, 0.052]], 24), "#ffffff", [0.265, 0.01, 0], [0, 0, -0.55]);
      k.add("gloss", tube([[0.06, 0, 0], [0.02, 0.055, 0], [-0.07, 0.045, 0], [-0.125, -0.02, 0], [-0.085, -0.12, 0]], 0.013, 24), C.yel);
      k.add("matte", sph(0.018, 10), "#ffffff", [0.02, -0.09, 0.108], [0, 0, 0], [1, 1, 0.4]);
    });
    this.mug = inHand((k) => {
      k.add("gloss", lathe([[0, 0], [0.05, 0], [0.072, 0.035], [0.074, 0.115], [0.066, 0.125], [0.058, 0.115], [0.056, 0.1], [0, 0.1]], 36), tone("#ffc4d0", "#ffe3e9", 0, 0.12), [0, -0.06, 0]);
      k.add("matte", new THREE5.CircleGeometry(0.056, 28), "#b9794f", [0, 0.044, 0], [-PI / 2, 0, 0]);
      k.add("gloss", new THREE5.TorusGeometry(0.036, 0.011, 10, 24), "#ffc4d0", [0.09, 0, 0]);
      k.add("gloss", sph(0.014, 10), "#ffffff", [-0.01, 0, 0.072], [0, 0, 0], [1, 1, 0.3]);
      k.add("gloss", sph(0.014, 10), "#ffffff", [0.01, 0, 0.072], [0, 0, 0], [1, 1, 0.3]);
      k.add("gloss", sph(0.013, 10), "#ffffff", [0, -0.012, 0.072], [0, 0, 0], [1.1, 1, 0.3]);
    });
    this.book = inHand((k, g) => {
      const W2 = 0.2, H3 = 0.27;
      for (const s of [-1, 1]) {
        k.add("gloss", box(W2, H3, 0.014, 6e-3), "#6fb4f7", [s * W2 * 0.48, 0, 0.012], [0, s * 0.26, 0]);
        k.add("matte", box(W2 * 0.92, H3 * 0.93, 0.02, 8e-3), "#fffaf0", [s * W2 * 0.46, 0, -6e-3], [0, s * 0.26, 0]);
        for (let i = 0; i < 6; i++) k.add("matte", box(W2 * (i % 3 === 2 ? 0.4 : 0.62), 7e-3, 2e-3, 1e-3), "#c9cfe0", [s * W2 * 0.47, 0.085 - i * 0.032, -0.0185], [0, s * 0.26, 0]);
      }
      k.add("gloss", cap(0.012, H3 - 0.024), "#4e97e0", [0, 0, 0.02]);
      k.add("gloss", sph(0.03, 14), "#ffe29a", [0.098, 0.02, 0.046], [0, 0.26, 0], [1, 1, 0.22]);
      k.add("matte", box(0.016, 0.1, 4e-3, 1e-3), "#ff9fb0", [0.02, -0.17, 0], [0, 0, 0.06]);
    });
    this.page = new THREE5.Group();
    {
      const k = new Kit();
      k.add("matte", box(0.18, 0.245, 3e-3, 1e-3), "#fffdf6", [0.092, 0, 0]);
      k.into(this.page, M);
      this.page.position.z = -0.02;
      this.book.g.add(this.page);
    }
    this.gtr = inHand(guitarBody);
    this.brush = inHand((k) => {
      k.add("gloss", cap(9e-3, 0.2), "#d9a878", [0, 0.02, 0]);
      k.add("gloss", cap(0.012, 0.03), "#dfe6f2", [0, 0.135, 0]);
      k.add("matte", sph(0.017, 12), "#ff8fa3", [0, 0.172, 0], [0, 0, 0], [1, 1.7, 1]);
    });
    this.pal = inHand((k) => {
      k.add("gloss", lathe([[0, 0], [0.125, 0], [0.135, 8e-3], [0.125, 0.016], [0, 0.016]], 40), "#f0d3a8", [0, 0, 0], [0, 0, 0], [1.15, 1, 0.9]);
      [C.sky, C.pink, C.yel, C.leaf, C.lav].forEach((c, i) => k.add("gloss", sph(0.024, 12), c, [cos(i * 0.95 - 0.3) * 0.085, 0.018, sin(i * 0.95 - 0.3) * 0.068], [0, 0, 0], [1, 0.45, 1]));
    });
    this.held = { can: this.can, mug: this.mug, book: this.book, gtr: this.gtr, brush: this.brush, pal: this.pal };
    const dg = new THREE5.SphereGeometry(0.013, 10, 8), n = dg.attributes.position.count;
    dg.setAttribute("color", new THREE5.BufferAttribute(new Float32Array(n * 3).fill(1).map((_, i) => [0.55, 0.82, 1][i % 3]), 3));
    this.drops = Array.from({ length: h.big ? 16 : 11 }, () => {
      const m = new THREE5.Mesh(dg, M.gloss);
      m.visible = false;
      m.v = V3();
      m.t = 9;
      h.scene.add(m);
      return m;
    });
    const sm = new THREE5.SpriteMaterial({ map: soft(), transparent: true, depthWrite: false, opacity: 0.5 });
    this.steam = [0, 1, 2].map((i) => {
      const s = new THREE5.Sprite(sm);
      s.visible = false;
      h.scene.add(s);
      return s;
    });
    this.yarn = grp((k) => {
      k.add("gloss", sph(0.105, 24), "#ff9fb4");
      for (let i = 0; i < 9; i++) k.add("matte", new THREE5.TorusGeometry(0.1045, 65e-4, 6, 36), i % 2 ? "#ffc3d0" : "#f98ba4", [0, 0, 0], [i * 0.9, i * 1.7, i * 0.5]);
    });
    this.fly = new THREE5.Group();
    this.wings = [-1, 1].map((s) => {
      const w = grp((k) => {
        k.add("leaf", sph(1, 14), tone("#7cc3ff", "#d9efff", -0.04, 0.05), [s * 0.046, 0.02, 0], [0, 0, s * -0.4], [0.048, 0.04, 4e-3]);
        k.add("leaf", sph(1, 12), "#ffd0e0", [s * 0.034, -0.03, 0], [0, 0, s * 0.5], [0.032, 0.028, 4e-3]);
      });
      this.fly.add(w);
      return w;
    });
    {
      const k = new Kit();
      k.add("gloss", cap(8e-3, 0.055), "#4a5578");
      k.into(this.fly, M);
    }
    this.bowl = grp((k) => {
      k.add("gloss", lathe([[0, 0], [0.13, 0], [0.145, 0.02], [0.125, 0.075], [0.108, 0.08], [0.1, 0.06], [0, 0.05]]), tone("#7dbdfc", "#cbe6ff", 0, 0.08));
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4, r = Math.sqrt(i / 16) * 0.082;
        k.add("matte", sph(0.016, 8), i % 3 ? "#d99b62" : "#ff9f8f", [cos(a) * r, 0.066 + i % 2 * 8e-3, sin(a) * r]);
      }
    });
    this.ball = grp((k) => {
      k.add("gloss", sph(0.082, 28), "#ff8f7d");
      k.add("matte", new THREE5.TorusGeometry(0.0815, 0.01, 8, 40), "#ffffff");
      k.add("matte", new THREE5.TorusGeometry(0.0815, 0.01, 8, 40), "#ffe29a", [0, 0, 0], [PI / 2, 0, 0]);
    });
    this.ball.vel = V3();
    this.ball.r = 0.082;
    this.bone = grp((k) => {
      k.add("gloss", cap(0.026, 0.13), "#fff6e6", [0, 0, 0], [0, 0, PI / 2]);
      for (const s of [-1, 1]) for (const q2 of [-1, 1]) k.add("gloss", sph(0.036, 16), "#fff6e6", [s * 0.085, q2 * 0.026, 0]);
    });
    this.floorToys = { yarn: this.yarn, fly: this.fly, bowl: this.bowl, ball: this.ball, bone: this.bone };
    for (const k in this.floorToys) {
      const o = this.floorToys[k];
      o.visible = false;
      o.on = 0;
      o.s = 0;
      h.scene.add(o);
    }
    this.yv = this.yarn.vel = V3();
    this.yarn.r = 0.105;
    this.dt = 0;
  }
  all() {
    return [...Object.values(this.held), this.drops[0], this.steam[0], this.yarn, this.fly, this.bowl, this.ball, this.bone];
  }
  // ---------- ท่าถือของ (เขียนลง p ทุกเฟรม ขนาดของ = p.can, p.mug ฯลฯ 0-1) ----------
  step(dt) {
    const h = this.h, c = h.cur, t = h.time, st = h.st, s = h.side || 1;
    for (const k in this.held) {
      const o = this.held[k], v = clamp(c[k] || 0, 0, 1);
      o.visible = v > 0.03;
      if (o.visible) o.scale.setScalar(max(0.01, ss(0, 0.8, v)));
    }
    const put2 = (o, x, y, z, rx = 0, ry = 0, rz = 0, sc = 1) => {
      o.g.position.set(x, y, z);
      o.g.rotation.set(rx, ry, rz);
      o.g.scale.setScalar(sc);
    }, y0 = h.chestW.y;
    for (const k in this.held) {
      const o = this.held[k];
      if (o.visible) {
        const q2 = o.scale.x;
        o.position.y = -y0 * q2 + (1 - q2) * 0;
      }
    }
    if (this.can.visible) {
      const L = s > 0, x = L ? c.lx : -c.rx_, y = L ? c.ly : c.ry_, z = L ? c.lz : c.rz_, tip = this.tip = (this.tip || 0) + ((h.state === "water" && st > 0.9 && st < 6.4 ? 0.62 + sin(t * 2.1) * 0.08 : 0) - (this.tip || 0)) * min(1, dt * 5);
      put2(this.can, x + s * 0.02, y - 0.035, z + 0.055, 0, L ? -0.35 : PI + 0.35, -tip);
      if (tip > 0.42) this.pour(dt);
    }
    if (this.mug.visible) {
      const up = c.sip || 0;
      put2(this.mug, 0, c.ly + 0.02, c.lz + 0.07, -up * 0.75, 0.3, 0);
    }
    if (this.book.visible) {
      put2(this.book, 0, c.ly + 0.045, c.lz + 0.055, 0.42, 0, 0);
      const u = st % 4.6, f = h.state === "read" ? ss(3.7, 4.45, u) : 0;
      this.page.visible = f > 0.01 && f < 0.99;
      this.page.rotation.y = 0.26 - f * (PI + 0.52) + PI * 0;
      this.page.rotation.y = lerp(-0.26, -PI + 0.26, 1 - f) * -1;
    }
    if (this.gtr.visible) put2(this.gtr, -0.285, 0.565, 0.44, -0.06, 0.02, -1.16, 0.86);
    if (this.brush.visible) {
      const L = s > 0;
      put2(this.brush, L ? c.lx + 0.015 : -c.rx_ - 0.015, (L ? c.ly : c.ry_) + 0.03, (L ? c.lz : c.rz_) + 0.05, 0.75, 0, -s * 0.35);
      put2(this.pal, L ? -c.rx_ - 0.03 : c.lx + 0.03, (L ? c.ry_ : c.ly) + 0.055, (L ? c.rz_ : c.lz) + 0.075, 0.35, 0, 0);
    }
    for (const d of this.drops) if (d.visible) {
      d.t += dt;
      d.v.y -= 5.5 * dt;
      d.position.addScaledVector(d.v, dt);
      d.scale.set(1, 1.35, 1);
      if (d.position.y < (d.end ?? 0.3) || d.t > 1.2) d.visible = false;
    }
    const hot = this.mug.visible && c.mug > 0.8;
    for (let i = 0; i < 3; i++) {
      const q2 = this.steam[i];
      q2.visible = hot;
      if (!hot) continue;
      const u = (t * 0.42 + i / 3) % 1;
      this.mug.g.getWorldPosition(q2.position);
      q2.position.x += sin(t * 1.6 + i * 2.1) * 0.025 * (1 + u);
      q2.position.y += 0.07 + u * 0.26;
      q2.scale.setScalar((0.05 + u * 0.11) * sin(u * PI));
    }
    for (const k in this.floorToys) {
      const o = this.floorToys[k], a = o.on ? 1 : 0;
      o.v = (o.v || 0) + ((a - o.s) * 210 - (o.v || 0) * 17) * min(dt, 0.02);
      o.s = clamp(o.s + o.v * min(dt, 0.02), 0, 1.3);
      o.visible = o.s > 0.02 && h.showCat;
      o.scale.setScalar(max(0.01, o.s));
    }
    if (this.yarn.visible) this.roll(this.yarn, dt);
    if (this.ball.visible) {
      const b = this.ball;
      if (b.by) {
        b.by.mouthAt(this.ax);
        b.position.lerp(this.ax, 1 - exp(-dt * 40));
        b.vel.set(0, 0, 0);
      } else if (!b.hand) this.roll(b, dt);
    }
    if (this.fly.visible) {
      const p = this.fly.position, g = this.fg ??= V3(), k = h.pets.cat ?? h.cat, a = this.flyT = (this.flyT || 0) + dt;
      if (this.land) g.copy(k.head()).add(this.ax.set(0, 0.06, 0.02));
      else g.set(k.pos.x + sin(a * 0.9) * 0.55 + sin(a * 2.3) * 0.12, 0.66 + sin(a * 2.7) * 0.15 + sin(a * 5.1) * 0.04, k.pos.z + 0.28 + cos(a * 0.7) * 0.22);
      const x = p.x;
      p.lerp(g, 1 - exp(-dt * (this.land ? 5 : 2.6)));
      this.fly.rotation.set(-0.5, clamp((p.x - x) / max(dt, 4e-3) * 0.9, -1.1, 1.1), sin(a * 3) * 0.12);
      const f = this.land && p.distanceTo(g) < 0.05 ? 0.5 + 0.5 * sin(a * 2.2) : abs(sin(a * 17));
      this.wings.forEach((w, i) => {
        w.rotation.y = (i ? -1 : 1) * f * 1.25;
      });
    }
  }
  q = new THREE5.Quaternion();
  ax = V3();
  pour(dt) {
    if ((this.pt = (this.pt || 0) - dt) > 0) return;
    this.pt = 0.055;
    const d = this.drops.find((q2) => !q2.visible);
    if (!d) return;
    this.can.g.localToWorld(d.position.set(0.3 + rand(-0.015, 0.015), 0.045, rand(-0.03, 0.03)));
    this.can.g.localToWorld(this.ax.set(1.1, 0.28, 0)).sub(this.can.g.localToWorld(d.v.set(0, 0, 0)));
    d.v.copy(this.ax).normalize().multiplyScalar(rand(0.55, 0.8));
    d.end = this.potY ?? 0.35;
    d.t = 0;
    d.visible = true;
  }
  // ลูกบอลอยู่ได้สามที่: กลิ้งบนพื้น (by = null) ในปากหมา หรือในมือจิบิ
  drop(p, up = 0.4) {
    const b = this.ball;
    if (b.by !== p) return;
    b.by = null;
    b.vel.set(sin(p.yaw) * rand(0.25, 0.5), up, cos(p.yaw) * rand(0.25, 0.5));
  }
  toy(k, on, who = "cat") {
    const o = this.floorToys[k];
    if (o) {
      o.on = on;
      if (on) o.who = who;
    }
    if (k === "ball" && !on) this.ball.by = null;
    if (k === "fly" && on) {
      this.land = false;
      this.fly.position.copy((this.h.pets.cat ?? this.h.cat).pos).add(this.ax.set(-1.1, 1.3, -0.2));
    }
  }
  clearToys(who) {
    for (const k in this.floorToys) {
      const o = this.floorToys[k];
      if (!who || (o.who ?? "cat") === who) this.toy(k, 0);
    }
  }
  roll(o, dt) {
    const h = this.h, r = o.r, p = o.position, v = o.vel, x = p.x, z = p.z;
    p.addScaledVector(v, dt);
    p.y = max(r, p.y);
    v.y -= 9 * dt;
    if (p.y <= r + 1e-3) v.y = abs(v.y) > 0.5 ? abs(v.y) * 0.45 : 0;
    v.x *= exp(-dt * 1.1);
    v.z *= exp(-dt * 1.1);
    const X = p.x, Z = p.z;
    h.room3.push(p, r + 0.015);
    const w = h.room3.half - 0.2;
    p.x = clamp(p.x, -w, w);
    p.z = clamp(p.z, h.zr[0] - 0.3, h.zr[1] + 0.5);
    if (abs(p.x - X) > 1e-4) v.x *= -0.6;
    if (abs(p.z - Z) > 1e-4) v.z *= -0.6;
    const dx = p.x - x, dz = p.z - z, l = hypot(dx, dz);
    if (l > 1e-5) o.quaternion.premultiply(this.q.setFromAxisAngle(this.ax.set(dz / l, 0, -dx / l), l / r));
  }
};

// src/sky.js
import * as THREE6 from "three";
var WEATHERS = [{ id: "clear", name: "แดดใส" }, { id: "cloud", name: "เมฆครึ้ม" }, { id: "rain", name: "ฝน" }, { id: "snow", name: "หิมะ" }, { id: "auto", name: "สลับเอง" }];
var TIMES = [{ id: "morning", name: "เช้า", hour: 6.5 }, { id: "day", name: "กลางวัน", hour: 12 }, { id: "evening", name: "เย็น", hour: 17.9 }, { id: "night", name: "กลางคืน", hour: 21 }, { id: "now", name: "ตามเวลาจริง", hour: "now" }];
var cv = (w, h, f) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  f(c.getContext("2d"));
  const t = new THREE6.CanvasTexture(c);
  t.colorSpace = THREE6.SRGBColorSpace;
  return t;
};
var R = (i) => abs(sin(i * 91.7 + 1.3) * 43758.5) % 1;
var grad = (L) => cv(8, 256, (g) => {
  const q2 = g.createLinearGradient(0, 0, 0, 256);
  L.forEach(([a, c]) => q2.addColorStop(a, c));
  g.fillStyle = q2;
  g.fillRect(0, 0, 8, 256);
});
var wrapT = (t) => {
  t.wrapS = t.wrapT = THREE6.RepeatWrapping;
  return t;
};
var tileDraw = (n, S, f) => (g) => {
  for (let i = 0; i < n; i++) {
    const x = R(i) * S, y = R(i + 50) * S;
    for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) {
      g.save();
      g.translate(x + a, y + b);
      f(g, i);
      g.restore();
    }
  }
};
var MAPS = {
  rain: () => wrapT(cv(256, 256, tileDraw(26, 256, (g, i) => {
    const l = 26 + R(i + 9) * 34, q2 = g.createLinearGradient(0, 0, -l * 0.12, l);
    q2.addColorStop(0, "rgba(255,255,255,0)");
    q2.addColorStop(1, `rgba(255,255,255,${0.45 + R(i + 3) * 0.4})`);
    g.strokeStyle = q2;
    g.lineWidth = 1.6 + R(i + 5) * 1.2;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(-l * 0.12, l);
    g.stroke();
  }))),
  drops: () => wrapT(cv(256, 256, tileDraw(34, 256, (g, i) => {
    const r = 2.2 + R(i + 7) ** 2 * 6;
    const q2 = g.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
    q2.addColorStop(0, "rgba(255,255,255,.95)");
    q2.addColorStop(0.6, "rgba(225,240,255,.40)");
    q2.addColorStop(1, "rgba(120,160,210,.45)");
    g.fillStyle = q2;
    g.beginPath();
    g.ellipse(0, 0, r * 0.85, r, 0, 0, 7);
    g.fill();
  }))),
  snowA: () => wrapT(cv(256, 256, tileDraw(17, 256, (g, i) => {
    const r = 5 + R(i + 7) * 6, q2 = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
    q2.addColorStop(0, "rgba(255,255,255,1)");
    q2.addColorStop(0.6, "rgba(255,255,255,.85)");
    q2.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = q2;
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fill();
  }))),
  snowB: () => wrapT(cv(256, 256, tileDraw(34, 256, (g, i) => {
    g.fillStyle = `rgba(255,255,255,${0.5 + R(i) * 0.4})`;
    g.beginPath();
    g.arc(0, 0, 2 + R(i + 4) * 2.4, 0, 7);
    g.fill();
  }))),
  lantern: () => wrapT(cv(256, 256, tileDraw(5, 256, (g, i) => {
    const s = 0.7 + R(i + 2) * 0.7;
    g.scale(s, s);
    const q2 = g.createRadialGradient(0, 0, 4, 0, 0, 44);
    q2.addColorStop(0, "rgba(255,205,110,.42)");
    q2.addColorStop(1, "rgba(255,190,90,0)");
    g.fillStyle = q2;
    g.fillRect(-44, -44, 88, 88);
    const p = g.createLinearGradient(0, -20, 0, 18);
    p.addColorStop(0, "#ffb45e");
    p.addColorStop(1, "#fff0b8");
    g.fillStyle = p;
    g.beginPath();
    g.moveTo(-9, 18);
    g.bezierCurveTo(-18, 0, -17, -21, 0, -21);
    g.bezierCurveTo(17, -21, 18, 0, 9, 18);
    g.closePath();
    g.fill();
  }))),
  fire: () => cv(256, 256, (g) => {
    const H3 = ["#ffe08a", "#ff9fb8", "#9fdcff", "#ffffff"];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 18; i++) {
      const a = i / 18 * 2 * PI + r * 0.17, d = 34 + r * 28;
      g.strokeStyle = H3[(r + i) % 4];
      g.globalAlpha = 0.55 + r * 0.14;
      g.lineWidth = 5 - r * 0.5;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(128 + cos(a) * (d - 13), 128 + sin(a) * (d - 13));
      g.lineTo(128 + cos(a) * d, 128 + sin(a) * d);
      g.stroke();
    }
    g.globalAlpha = 1;
    const q2 = g.createRadialGradient(128, 128, 2, 128, 128, 40);
    q2.addColorStop(0, "rgba(255,250,220,.95)");
    q2.addColorStop(1, "rgba(255,240,190,0)");
    g.fillStyle = q2;
    g.fillRect(80, 80, 96, 96);
  })
};
var FX = { rain: ["rain", "drops"], snow: ["snowA", "snowB"], loy: ["lantern", "lantern"], newyear: ["fire", "fire"] };
var Sky = class {
  constructor(h) {
    const r = this.r = h.room3, W2 = r.win;
    this.h = h;
    this.hour = null;
    this.weather = "clear";
    this.v = { night: 0, warm: 0, grey: 0, snow: 0, fx: 0 };
    this.T = {};
    this.fxk = null;
    this.auto = "clear";
    this.at = 0;
    const lay = (map, o) => {
      const m = new THREE6.Mesh(r.glassG, new THREE6.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false }));
      m.position.copy(r.nite.position);
      m.position.z += 12e-4 * o;
      m.renderOrder = -9 + o;
      m.visible = false;
      W2.add(m);
      return m;
    };
    r.nite.renderOrder = -9;
    r.nite.material.depthWrite = false;
    this.dusk = lay(grad([[0, "rgba(120,120,205,.70)"], [0.35, "rgba(255,150,150,.88)"], [0.62, "rgba(255,186,120,.88)"], [0.8, "rgba(255,214,150,.50)"], [1, "rgba(255,190,140,.30)"]]), 1);
    this.grey = lay(grad([[0, "rgba(126,148,184,.92)"], [0.55, "rgba(164,184,212,.80)"], [0.85, "rgba(170,190,215,.42)"], [1, "rgba(150,172,200,.34)"]]), 2);
    this.fx = [3, 4].map((o) => lay(this.map(o === 3 ? "rain" : "drops"), o));
    this.bursts = [0, 1].map((i) => ({ t: i * -0.9, x: 0.5, y: 0.7, w: 0.6 }));
    this.pile = r.sillSnow();
    W2.add(this.pile);
  }
  map(k) {
    return this.T[k] ??= MAPS[k]();
  }
  textures() {
    return Object.keys(MAPS).map((k) => () => this.map(k)).concat(this.dusk.material.map, this.grey.material.map);
  }
  // เวลาเป็นชั่วโมง 0-24 · 'now' = เวลาเครื่อง · null = ใช้ c.dark อย่างเดียว
  hourNow() {
    if (this.hour === "now") {
      const d = /* @__PURE__ */ new Date();
      return d.getHours() + d.getMinutes() / 60;
    }
    return typeof this.hour === "number" ? this.hour : null;
  }
  weatherNow() {
    return this.weather === "auto" ? this.auto : this.weather;
  }
  step(dt, sleep) {
    const h = this.h, v = this.v, H3 = this.hourNow(), w = this.weatherNow(), sp = this.r.cfg.view === "space", to = (k, x, s = 1.2) => {
      v[k] += (x - v[k]) * (1 - exp(-dt * s));
      if (abs(v[k] - x) < 2e-3) v[k] = x;
    };
    if (this.weather === "auto" && (this.at -= dt) < 0) {
      this.at = rand(150, 320);
      const m = (/* @__PURE__ */ new Date()).getMonth(), q2 = Math.random();
      this.auto = q2 < 0.5 ? "clear" : q2 < 0.68 ? "cloud" : m === 11 || m < 2 ? q2 < 0.9 ? "snow" : "rain" : "rain";
    }
    this.nightT = H3 === null ? 0 : 1 - ss(5.2, 6.6, H3) * (1 - ss(17.7, 19.1, H3));
    to("warm", H3 === null || sp ? 0 : max(0.72 * max(0, 1 - ((H3 - 6.5) / 1.5) ** 2), max(0, 1 - ((H3 - 17.9) / 1.4) ** 2)) * (w === "clear" ? 1 : 0.35));
    to("grey", sp ? 0 : { cloud: 0.62, rain: 0.85, snow: 0.6 }[w] || 0);
    to("snow", w === "snow" && !sp ? 1 : 0, w === "snow" ? 0.16 : 0.3);
    const n = h.night || 0, wet = !sp && (w === "rain" || w === "snow"), sid = this.r.seasonId(), want = wet ? w : n > 0.55 && FX[sid] ? sid : null;
    if (this.fxk !== want) {
      to("fx", 0, 5);
      if (v.fx < 0.02) {
        this.fxk = want;
        if (want) FX[want].forEach((k, i) => {
          const m = this.fx[i].material;
          m.map = k === "fire" && i ? this.T.fire2 ??= this.map("fire").clone() : k === "lantern" && i ? this.T.lantern2 ??= this.map("lantern").clone() : this.map(k);
        });
      }
    } else to("fx", want ? 1 : 0, 2);
    const set = (m, o) => {
      m.material.opacity = o;
      m.visible = o > 4e-3;
    };
    set(this.dusk, v.warm * (1 - n * 0.8));
    set(this.grey, v.grey * (1 - n * 0.45));
    this.grey.material.color.setScalar(lerp(1, 0.55, n));
    this.pile.visible = v.snow > 0.03;
    this.pile.scale.y = max(0.01, v.snow);
    const [a, b] = this.fx, t = h.time, mv = (m, rx, ry, ox, oy) => {
      const q2 = m.material.map;
      q2.repeat.set(rx, ry);
      q2.offset.set(ox, oy);
    };
    if (this.fxk === "rain") {
      mv(a, 1.5, 1.3, t * 0.1 % 1, t * 1.9 % 1);
      mv(b, 1.6, 1.6, 0, t * 0.018 % 1);
      set(a, v.fx);
      set(b, v.fx * 0.9);
    } else if (this.fxk === "snow") {
      mv(a, 1.25, 1.25, sin(t * 0.5) * 0.05 + t * 0.012 % 1, t * 0.15 % 1);
      mv(b, 1.7, 1.7, sin(t * 0.37 + 1) * 0.04, t * 0.09 % 1);
      set(a, v.fx);
      set(b, v.fx * 0.9);
    } else if (this.fxk === "loy") {
      mv(a, 0.95, 0.95, sin(t * 0.2) * 0.03, -t * 0.022 % 1);
      mv(b, 1.7, 1.7, 0.4 + sin(t * 0.16) * 0.03, -t * 0.013 % 1);
      set(a, v.fx * 0.95);
      set(b, v.fx * 0.6);
    } else if (this.fxk === "newyear") this.bursts.forEach((q2, i) => {
      q2.t += dt / 1.7;
      if (q2.t > 1.15) {
        q2.t = rand(-0.5, 0);
        q2.x = rand(0.2, 0.8);
        q2.y = rand(0.5, 0.85);
        q2.w = rand(0.45, 0.8);
      }
      const u = clamp(q2.t, 0, 1), s = max(0.03, q2.w * (1 - (1 - u) ** 3));
      mv(this.fx[i], 1 / s, 1 / s, 0.5 - q2.x / s, 0.5 - (q2.y - u * u * 0.06) / s);
      set(this.fx[i], v.fx * (q2.t < 0 ? 0 : 1 - ss(0.45, 1, u)));
    });
    else {
      set(a, 0);
      set(b, 0);
    }
  }
  // แสงในห้อง เรียกหลังตั้งแสงกลางวันกลางคืนแล้ว
  light(key, scene) {
    const v = this.v, d = 1 - (this.h.night || 0);
    key.color.lerp(this.cw ??= new THREE6.Color("#ffb27a"), v.warm * 0.95 * d);
    key.intensity *= (1 - v.grey * 0.2 * d) * (1 + v.warm * 0.25 * d);
    scene.environmentIntensity *= 1 - v.warm * 0.22 * d - v.grey * 0.08 * d;
    key.color.lerp(this.cg ??= new THREE6.Color("#dfe9fb"), v.grey * 0.6 * d);
  }
};

// src/chibi.js
import { GLTFLoader as GLTFLoader2 } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder as MeshoptDecoder2 } from "three/addons/libs/meshopt_decoder.module.js";
import { RoundedBoxGeometry as RoundedBoxGeometry4 } from "three/addons/geometries/RoundedBoxGeometry.js";

// src/cat.js
import * as THREE7 from "three";
var REST = { px: 0, by: 0, bp: 0, br: 0, bz: 0, bw: 0, cp: 0, rp: 0, hx: 0, hy: 0, hr: 0, ear: 0, flu: 0, fll: 0, fru: 0, frl: 0, rlu: 0, rll: 0, rru: 0, rrl: 0, tx: 0, ty: 0, tc: 0 };
var POSES = {
  stand(t, p) {
    p.by = sin(t * 2) * 3e-3;
    p.hr = sin(t * 0.8) * 0.06;
    p.tx = sin(t * 1.3) * 0.1;
    p.ty = sin(t * 1.1) * 0.22;
  },
  walk(t, p, c) {
    const f = c.phase, a = c.run ? 0.72 : 0.42;
    const L = (q2, u, l) => {
      p[u] = -sin(q2) * a;
      p[l] = max(0, cos(q2)) * a * 1.25;
    };
    L(f, "flu", "fll");
    L(f + PI * 0.93, "fru", "frl");
    L(f + PI, "rlu", "rll");
    L(f + PI * 1.93, "rru", "rrl");
    p.by = abs(sin(f)) * (c.run ? 0.035 : 0.01) - 8e-3;
    p.bp = c.run ? sin(f * 2) * 0.08 : 0;
    p.bz = sin(f) * 0.035;
    p.br = sin(f) * 0.05;
    p.hx = 0.04 + sin(f * 2) * 0.035;
    p.tx = c.run ? -0.35 : 0.05;
    p.ty = sin(f * 0.5) * 0.25;
  },
  sit(t, p) {
    const b = sin(t * 1.9);
    Object.assign(p, { bp: -0.5, by: -0.085 + b * 2e-3, flu: 0.5, fru: 0.5, rlu: -0.8, rll: 1.3, rru: -0.8, rrl: 1.3, hx: 0.44 + b * 0.01, hr: sin(t * 0.7) * 0.07, tx: -0.75, ty: 0.35 + sin(t * 1.4) * 0.22, tc: 0.35 });
  },
  groom(t, p) {
    POSES.sit(t, p);
    const l = sin(t * 7);
    p.fru = -1.15 + l * 0.12;
    p.frl = -0.9;
    p.hx = 0.82 + l * 0.1;
    p.hr = -0.22;
    p.hy = -0.25;
  },
  bat(t, p) {
    POSES.sit(t, p);
    const a = max(0, sin(t * 6.5)), b = max(0, sin(t * 6.5 + PI));
    p.bp = -0.72;
    p.by = -0.055;
    p.flu = 0.6 - a * 2.1;
    p.fll = -a * 0.5;
    p.fru = 0.6 - b * 2.1;
    p.frl = -b * 0.5;
    p.hx = 0.34;
    p.ty = sin(t * 5) * 0.4;
  },
  pounce(t, p) {
    const u = t / 0.72, air = u > 0.3 && u < 0.95 ? sin((u - 0.3) / 0.65 * PI) : 0;
    if (u < 0.3) {
      p.by = -0.055 * ss(0, 0.2, u);
      p.bp = 0.18;
      p.bw = sin(t * 30) * 0.1;
      p.flu = p.fru = -0.5;
      p.rlu = p.rru = -0.4;
      p.rll = p.rrl = 0.7;
    } else {
      p.by = air * 0.34;
      p.bp = lerp(-0.55, 0.35, ss(0.3, 0.95, u));
      p.flu = p.fru = -1.2 * air;
      p.rlu = p.rru = 0.8 * air;
      p.tx = -0.4;
    }
  },
  loaf(t, p) {
    const b = sin(t * 1.4);
    Object.assign(p, { by: -0.118 + b * 3e-3, flu: -1.25, fll: 0.55, fru: -1.25, frl: 0.55, rlu: -1.15, rll: 1.15, rru: -1.15, rrl: 1.15, hx: 0.1 + b * 0.01, tx: -0.95, ty: 0.75, tc: 0.55, hr: sin(t * 0.6) * 0.04 });
  },
  sleep(t, p) {
    POSES.loaf(t, p);
    const b = sin(t * 1.2);
    p.hx = 0.5;
    p.cp = 0.1;
    p.by = -0.125 + b * 4e-3;
    p.hr = 0.22;
    p.ear = b > 0.96 ? 0.2 : 0;
  },
  stretch(t, p) {
    const u = ss(0, 0.7, t) * (1 - ss(1.9, 2.5, t));
    p.bp = 0.36 * u;
    p.by = -0.035 * u;
    p.flu = p.fru = -1.15 * u;
    p.rlu = p.rru = -0.34 * u;
    p.hx = -0.45 * u;
    p.tx = 0.35 * u;
  },
  belly(t, p) {
    const s = sin(t * 5);
    Object.assign(p, { br: 2.55 + sin(t * 1.7) * 0.28, by: -0.115, flu: -0.5 + s * 0.35, fll: 0.9, fru: -0.5 - s * 0.35, frl: 0.9, rlu: 0.4 - s * 0.25, rll: 0.5, rru: 0.4 + s * 0.25, rrl: 0.5, hr: 0.25 + sin(t * 1.7) * 0.15, hx: -0.1, tx: -0.3, ty: sin(t * 3) * 0.4 });
  },
  pet(t, p) {
    POSES.sit(t, p);
    const s = sin(t * 3);
    p.hx = 0.3 + s * 0.05;
    p.hr = s * 0.13;
    p.ear = 0.22;
    p.br = s * 0.03;
  },
  knead(t, p) {
    POSES.sit(t, p);
    const a = max(0, sin(t * 4.2)), b = max(0, -sin(t * 4.2));
    p.bp = -0.3;
    p.by = -0.075;
    p.flu = 0.1 - a * 0.55;
    p.fll = a * 0.35;
    p.fru = 0.1 - b * 0.55;
    p.frl = b * 0.35;
    p.br = sin(t * 4.2) * 0.035;
    p.hx = 0.34;
    p.hr = sin(t * 2.1) * 0.07;
    p.ear = 0.12;
  },
  yawn(t, p) {
    POSES.sit(t, p);
    const u = ss(0.1, 0.8, t) * (1 - ss(1.7, 2.3, t));
    p.hx = 0.44 - u * 0.55;
    p.ear = u * 0.35;
    p.cp = -u * 0.08;
  },
  tilt(t, p) {
    POSES.sit(t, p);
    const u = ss(0, 0.35, t) * (1 - ss(1.9, 2.4, t));
    p.hr = u * 0.42;
    p.hx = 0.36;
    p.ear = -0.05 * u;
  },
  groove(t, p) {
    POSES.sit(t, p);
    const b = t * 2.2;
    p.hr = sin(b) * 0.2;
    p.bz = sin(b) * 0.05;
    p.hx = 0.38 + abs(sin(b)) * 0.06;
    p.ty = sin(b) * 0.7;
    p.ear = 0.08;
  },
  eat(t, p) {
    const n = abs(sin(t * 6.5));
    Object.assign(p, { bp: 0.2, by: -0.03, flu: -0.42, fll: 0.28, fru: -0.42, frl: 0.28, rlu: -0.12, rru: -0.12, hx: 0.62 + n * 0.1, tx: 0.18, ty: sin(t * 2.1) * 0.45, ear: 0.06 });
  },
  swat(t, p) {
    POSES.sit(t, p);
    const a = max(0, sin(t * 5.2)), b = max(0, sin(t * 5.2 + PI));
    p.bp = -0.82;
    p.by = -0.045;
    p.flu = 0.55 - a * 2.6;
    p.fll = -a * 0.4;
    p.fru = 0.55 - b * 2.6;
    p.frl = -b * 0.4;
    p.hx = 0.12;
    p.ty = sin(t * 4) * 0.5;
  },
  land(t, p) {
    const u = min(1, t / 0.35);
    p.by = -0.08 * sin(u * PI);
    p.fll = p.frl = p.rll = p.rrl = 0.5 * sin(u * PI);
    p.flu = p.fru = p.rlu = p.rru = -0.3 * sin(u * PI);
  },
  held(t, p) {
    const s = sin(t * 5);
    Object.assign(p, { bp: -1.15, by: 0.1, flu: 0.55 + s * 0.12, fru: 0.55 - s * 0.12, rlu: 0.75 + s * 0.15, rru: 0.75 - s * 0.15, hx: 0.95, tx: 0.3, ty: s * 0.25 });
  }
};
var FACES = { groom: "lick", sleep: "closed", loaf: "half", pet: "happy", belly: "happy", stretch: "yawn", bat: "big", pounce: "big", held: "big", yawn: "yawn", knead: "happy", groove: "happy", eat: "lick", swat: "big" };
var HOLD = { stretch: 2.6, belly: 5, pounce: 0.8, land: 0.36, groom: 5, bat: 3, yawn: 2.4, knead: 5, tilt: 2.5, groove: 6, eat: 6, swat: 2.6 };
var BLUE = ["#1767ad", "#46a9f5", "#a6f0ff"];
var GOLD = ["#4a3208", "#c98f1e", "#ffe07a"];
var near = (x, y, z, L) => L.reduce((m, [a, b, c, r]) => max(m, ss(r, r * 0.72, hypot(x - a, y - b, z - c) + sin(x * 60 + y * 40) * 6e-3)), 0);
var pale = (x, y, z) => {
  const X = abs(x);
  return max(ss(0.075, 0.045, hypot(X, (y - 0.425) * 1.3)) * ss(0.3, 0.34, z), ss(0.09, 0.14, z) * ss(0.44, 0.38, y) * ss(0.35, 0.28, z), ss(0.1, 0.06, y), ss(0.19, 0.15, y) * ss(0.11, 0.07, X));
};
var CATS = [
  { id: "white", name: "เปอร์เซียขาว", coat: ["#ffffff", "#ffffff", "#ffffff"], iris: BLUE },
  { id: "orange", name: "ส้ม", coat: ["#f2ab66", "#fff3e4", "#d9803f"], iris: GOLD, at: (x, y, z, head) => {
    const w = pale(x, y, z);
    if (w > 0.4) return 0.5 + w * 0.5;
    const u = head ? max(ss(0.45, 0.8, cos(x * 105)) * ss(0.535, 0.56, y) * ss(0.65, 0.6, y), ss(0.5, 0.85, sin(y * 105)) * ss(0.115, 0.14, abs(x)) * ss(0.55, 0.52, y)) : ss(0.35, 0.75, sin((z < -0.33 ? y * 55 : z * 62) + abs(x) * 9)) * ss(0.2, 0.27, y);
    return 0.5 - u * 0.5 + w * 0.5;
  } },
  { id: "calico", name: "สามสี", coat: ["#f0a35c", "#ffffff", "#3f3a44"], iris: GOLD, at: (x, y, z, head) => {
    const o = near(x, y, z, head ? [[0.125, 0.585, 0.2, 0.105]] : [[0.12, 0.36, -0.06, 0.115], [-0.05, 0.4, -0.2, 0.09], [0, 0.56, -0.47, 0.11]]), k = near(x, y, z, head ? [[-0.125, 0.59, 0.19, 0.105]] : [[-0.12, 0.34, -0.12, 0.11], [0.08, 0.33, -0.27, 0.1], [0, 0.76, -0.44, 0.13]]);
    return clamp(1 - o * 0.5 - k, 0, 1);
  } },
  { id: "siamese", name: "วิเชียรมาศ", coat: ["#f3e4cf", "#fbf3e6", "#5d4840"], iris: BLUE, at: (x, y, z, head) => 0.5 - 0.5 * clamp(head ? max(ss(0.125, 0.06, hypot(x, (y - 0.45) * 1.05)) * ss(0.27, 0.33, z), ss(0.585, 0.62, y)) : max(ss(0.135, 0.07, y), ss(-0.3, -0.36, z) * ss(0.26, 0.34, y)), 0, 1) },
  { id: "black", name: "ดำ", coat: ["#45424e", "#5a5664", "#34313c"], iris: GOLD },
  { id: "grey", name: "เทา", coat: ["#98a1b3", "#b9c0ce", "#7c8598"], iris: GOLD }
];
var Cat = class {
  /* แต่งขน ตา และขนาดตามสายพันธุ์ · at = ลายที่คิดจากตำแหน่ง (แมว) หมามีลายฝังมากับโมเดล */
  dress(d) {
    const U = this.U;
    this.breed = d.id;
    U.uBase.value.set(d.coat[0]);
    U.uLite.value.set(d.coat[1]);
    U.uDeep.value.set(d.coat[2]);
    this.iris = d.iris;
    this.lid = d.id === "white" ? "#eef2fb" : d.coat[0];
    this.scale = d.scale ?? 1.14;
    if (this.kind === "cat") this.mark(d.at ?? (() => 0.5));
    this.fk = null;
    this.drawFace("open", 0);
  }
  mark(f) {
    for (const [i, k] of ["body", "head"].entries()) {
      const g = this.m[k].geometry, P3 = g.attributes.position, A = g.attributes.aBake, S = this.furs[i].geometry.attributes.aBake, n = P3.count;
      for (let v = 0; v < n; v++) {
        const a = f(P3.getX(v), P3.getY(v), P3.getZ(v), k === "head");
        A.setW(v, a);
        for (let q2 = v; q2 < S.count; q2 += n) S.setW(q2, a);
      }
      (A.data ?? A).needsUpdate = true;
      S.needsUpdate = true;
    }
  }
  constructor(host, kind = "cat") {
    this.h = host;
    this.kind = kind;
    this.slot = "pet";
    this.P = POSES;
    this.F = FACES;
    this.H = HOLD;
    this.pos = V3(-1, 0, 0.35);
    this.vel = V3(0, 0, 0);
    this.yaw = 0.5;
    this.tyaw = 0.5;
    this.phase = 0;
    this.state = "sit";
    this.st = 0;
    this.hold = 3;
    this.bl = new Blend(REST);
    this.fo = new Follow({ by: 420, bp: 230, br: 230, bz: 260, hx: 120, hy: 120, hr: 90, ear: 160, flu: 420, fll: 420, fru: 420, frl: 420, rlu: 420, rll: 420, rru: 420, rrl: 420, tx: 45, ty: 40, tc: 40, cp: 170 });
    this.scale = 1.14;
    this.blink = 0;
    this.nb = 2;
    this.mood = null;
    this.root = new THREE7.Group();
    this.body = new THREE7.Group();
    this.root.add(this.body);
    this.ls = [0, 0];
    this.lv = [0, 0];
    this.shells = host.big ? { body: 10, head: 14 } : { body: 9, head: 11 };
  }
  build(gl) {
    this.b = {};
    const m = {};
    gl.scene.traverse((o) => {
      if (o.isBone) {
        this.b[o.name] = o;
        o.userData.r = o.position.clone();
      }
      if (o.isSkinnedMesh) m[o.material.name] = o;
    });
    this.body.add(gl.scene);
    this.cv = document.createElement("canvas");
    this.canvas(480, 288);
    this.tex = new THREE7.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE7.SRGBColorSpace;
    this.tex.flipY = false;
    this.tex.anisotropy = 4;
    const U = this.U = { uTime: { value: 0 }, uWind: { value: V3(0, 0, 0) }, uCut: { value: 1 }, uFur: { value: furTex() }, uBase: { value: new THREE7.Color("#ffffff") }, uLite: { value: new THREE7.Color("#ffffff") }, uDeep: { value: new THREE7.Color("#ffffff") } };
    const skin = new THREE7.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 });
    skin.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aBake; varying vec4 vBake;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBake=aBake;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vBake;\nuniform vec3 uBase,uLite,uDeep; vec3 coat(float a){ return mix(mix(uDeep,uBase,smoothstep(.0,.5,a)),uLite,smoothstep(.5,1.,a)); }").replace("#include <color_fragment>", `#include <color_fragment>
diffuseColor.rgb*=coat(vBake.a)*mix(vec3(.74,.82,.97),vec3(1.),vBake.r); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.68),vBake.g);`);
    };
    const fur = this.fur = new THREE7.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, depthWrite: true });
    fur.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aBake; attribute float aSh; varying vec4 vBake; varying vec3 vR; varying float vS; uniform float uTime; uniform vec3 uWind;").replace("#include <begin_vertex>", `#include <begin_vertex>
        vBake=aBake; vR=position; vS=aSh; float cl=.80+.20*sin(position.x*61.+sin(position.y*47.))*sin(position.y*53.+position.z*39.); float ln=.062*aBake.b*cl;
        vec3 comb=vec3(sign(position.x)*.10,-.80,-.42)+uWind*2.+vec3(.05*sin(uTime*1.7+position.y*14.),0.,.03*sin(uTime*1.3+position.x*11.)); transformed+=normalize(normal)*ln*aSh+comb*ln*aSh*aSh*.85;`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        varying vec4 vBake; varying vec3 vR; varying float vS; uniform float uCut; uniform highp sampler3D uFur;
        uniform vec3 uBase,uLite,uDeep; vec3 coat(float a){ return mix(mix(uDeep,uBase,smoothstep(.0,.5,a)),uLite,smoothstep(.5,1.,a)); }`).replace("#include <color_fragment>", `#include <color_fragment>
        if(vS>uCut||vBake.b<.03) discard; ${FUR_FRAG(168)} al*=mix(1.,smoothstep(.0,.42,abs(dot(normalize(vNormal),normalize(vViewPosition)))+.42*(1.-vS)),.85); if(al<.20) discard; diffuseColor.a=al;
        diffuseColor.rgb*=coat(vBake.a)*mix(vec3(.76,.84,.98),vec3(1.05),smoothstep(-.15,.85,vS)*(.55+.45*vBake.r)+.10*rn);`).replace("#include <opaque_fragment>", `{ float f=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.); outgoingLight+=vec3(.80,.90,1.)*f*.22*vS; }
#include <opaque_fragment>`);
    };
    const pink = new THREE7.MeshPhysicalMaterial({ color: "#ff9fa8", roughness: 0.35, clearcoat: 0.5 }), face = new THREE7.MeshPhysicalMaterial({ map: this.tex, transparent: true, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15, polygonOffset: true, polygonOffsetFactor: -2 }), wh = new THREE7.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 });
    for (const k in m) {
      const o = m[k], g = o.geometry;
      g.setAttribute("aBake", g.attributes.color);
      g.deleteAttribute("color");
      o.frustumCulled = false;
      o.receiveShadow = k !== "whisker";
      o.castShadow = k === "body" || k === "head";
      o.material = { body: skin, head: skin, nose: pink, face, whisker: wh }[k];
    }
    {
      const q2 = m.face.geometry.attributes.position, uv = new Float32Array(q2.count * 2);
      const y0 = 0.375 + this.b.chead.getWorldPosition(V3()).y - 0.42;
      for (let i = 0; i < q2.count; i++) {
        uv[i * 2] = (q2.getX(i) + 0.15) / 0.3;
        uv[i * 2 + 1] = 1 - (q2.getY(i) - y0) / 0.18;
      }
      m.face.geometry.setAttribute("uv", new THREE7.BufferAttribute(uv, 2));
      m.face.renderOrder = 3;
    }
    this.furs = [];
    for (const k of ["body", "head"]) {
      const f = new THREE7.SkinnedMesh(shellGeo(m[k].geometry, this.shells[k]), fur);
      f.bind(m[k].skeleton, m[k].bindMatrix);
      f.position.copy(m[k].position);
      f.quaternion.copy(m[k].quaternion);
      f.scale.copy(m[k].scale);
      f.frustumCulled = false;
      f.receiveShadow = true;
      f.renderOrder = 1;
      m[k].parent.add(f);
      this.furs.push(f);
    }
    this.m = m;
    this.drawFace("open", 0);
    this.pose(0);
  }
  /* หน้าวาดบนผืนผ้าใบแล้วส่งขึ้นการ์ดจอ · มือถือใช้ผืนเล็กลง เพราะตัวเล็กบนจอและการส่งภาพหนักกว่าคอมมาก */
  canvas(w, h) {
    const k = this.h.big ? 1.5 : 1;
    this.cv.width = w * k;
    this.cv.height = h * k;
    this.g = this.cv.getContext("2d");
    this.g.scale(k, k);
  }
  /* ต้องวาดหน้าใหม่ไหม · มือถือ: เฟรมละไม่เกินหนึ่งตัว และถ้าขยับแค่ลูกตาไม่เกิน 6 ครั้งต่อวินาที */
  redraw(k) {
    if (k === this.fk) return false;
    const h = this.h, t = h.time, e = k.split("|")[0];
    if (!h.big && !h.sync && this.fk && t > this.fat) {
      if (h.faceAt === t || e === this.fe && t - this.fat < 0.16) return false;
    }
    this.fk = k;
    this.fe = e;
    this.fat = h.faceAt = t;
    return true;
  }
  drawFace(e, b) {
    const k = e + Math.round(b * 7) + "|" + Math.round(this.ls[0] * 8) + Math.round(this.ls[1] * 8);
    if (!this.redraw(k)) return;
    const g = this.g;
    g.clearRect(0, 0, 480, 288);
    g.lineCap = g.lineJoin = "round";
    const X = (x) => (x + 0.15) * 1600, Y = (y2) => (0.555 - y2) * 1600, shut = e === "closed" || e === "happy" || e === "yawn" || e === "lick", big = e === "big";
    for (const s of [-1, 1]) {
      const x = X(s * 0.072), y2 = Y(0.487);
      g.save();
      g.translate(x, y2);
      const q2 = g.createRadialGradient(s * 34, 62, 4, s * 34, 62, 46);
      q2.addColorStop(0, "rgba(255,150,160,.42)");
      q2.addColorStop(1, "rgba(255,150,160,0)");
      g.fillStyle = q2;
      g.fillRect(-80, 0, 170, 120);
      const cl = e === "half" ? max(b, 0.42) : b;
      if (shut || cl > 0.85) {
        const P4 = shut ? max(0.25, 1 - b) : 1;
        g.strokeStyle = "#5b5566";
        g.lineWidth = 7.5;
        g.beginPath();
        if (e === "happy") {
          g.moveTo(-32, 12);
          g.quadraticCurveTo(0, 12 - 46 * P4, 32, 12);
        } else {
          g.moveTo(-32, 0);
          g.quadraticCurveTo(0, 30 * P4, 32, 0);
        }
        g.stroke();
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(s * 32, e === "happy" ? 12 : 0);
        g.lineTo(s * 41, e === "happy" ? 11 : -3);
        g.stroke();
        g.restore();
        continue;
      }
      const R3 = big ? 45 : 42;
      g.fillStyle = "#4b4658";
      g.beginPath();
      g.ellipse(0, 0, R3 + 4.5, R3 + 6, 0, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(s * 38, -26);
      g.quadraticCurveTo(s * 48, -29, s * 53, -36);
      g.quadraticCurveTo(s * 53, -20, s * 45, -8);
      g.fill();
      g.save();
      g.beginPath();
      g.ellipse(0, 1, R3, R3, 0, 0, 7);
      g.clip();
      let r = g.createLinearGradient(0, -R3, 0, R3);
      const I = this.iris ?? BLUE, brown = I !== BLUE;
      r.addColorStop(0, I[0]);
      r.addColorStop(0.5, I[1]);
      r.addColorStop(1, I[2]);
      g.fillStyle = r;
      g.fillRect(-60, -60, 120, 120);
      const lx = this.ls[0] * 7, ly = this.ls[1] * 6;
      for (let i = 0; i < 34; i++) {
        const a = i / 34 * 2 * PI, q3 = i % 3 * 4;
        g.strokeStyle = i & 1 ? "rgba(230,252,255,.30)" : brown ? "rgba(50,20,8,.20)" : "rgba(8,60,130,.20)";
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(lx + cos(a) * 20, ly + sin(a) * 24);
        g.lineTo(cos(a) * (33 + q3), sin(a) * (33 + q3));
        g.stroke();
      }
      r = g.createRadialGradient(0, 0, R3 * 0.72, 0, 0, R3);
      r.addColorStop(0, brown ? "rgba(40,18,8,0)" : "rgba(12,58,120,0)");
      r.addColorStop(1, brown ? "rgba(40,18,8,.75)" : "rgba(12,58,120,.75)");
      g.fillStyle = r;
      g.fillRect(-60, -60, 120, 120);
      g.strokeStyle = "rgba(255,255,255,.45)";
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(0, 0, R3 * 0.78, PI * 0.25, PI * 0.6);
      g.stroke();
      const pw = big ? 29 : 18, ph = big ? 32 : 27;
      r = g.createRadialGradient(lx, ly, 4, lx, ly, ph);
      r.addColorStop(0, "#0a1020");
      r.addColorStop(0.85, "#10182c");
      r.addColorStop(1, "rgba(16,24,44,.75)");
      g.fillStyle = r;
      g.beginPath();
      g.ellipse(lx, ly, pw, ph, 0, 0, 7);
      g.fill();
      const u = g.createLinearGradient(0, -R3, 0, 4);
      u.addColorStop(0, "rgba(10,20,50,.55)");
      u.addColorStop(1, "rgba(10,20,50,0)");
      g.fillStyle = u;
      g.fillRect(-60, -60, 120, 66);
      g.fillStyle = "#fff";
      g.beginPath();
      g.ellipse(-14 + lx * 0.5, -16 + ly * 0.5, 11, 13, -0.3, 0, 7);
      g.fill();
      g.globalAlpha = 0.85;
      g.beginPath();
      g.ellipse(16 + lx * 0.5, 16, 6, 6.5, 0, 0, 7);
      g.fill();
      g.globalAlpha = 0.6;
      g.beginPath();
      g.arc(-22, 8, 3, 0, 7);
      g.fill();
      g.globalAlpha = 1;
      if (cl > 0.05) {
        const h = -R3 - 6 + cl * 88;
        g.fillStyle = this.lid ?? "#eef2fb";
        g.beginPath();
        g.moveTo(-60, -60);
        g.lineTo(60, -60);
        g.lineTo(60, h + 8);
        g.quadraticCurveTo(0, h - 8, -60, h + 8);
        g.fill();
        g.strokeStyle = "#4b4658";
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(-60, h + 8);
        g.quadraticCurveTo(0, h - 8, 60, h + 8);
        g.stroke();
      }
      g.restore();
      g.restore();
    }
    const y = Y(0.433), P3 = max(0.15, 1 - b);
    g.fillStyle = "rgba(150,130,150,.55)";
    if (this.kind !== "dog") for (const s of [-1, 1]) for (const [a, c] of [[36, 6], [47, 13], [38, 19]]) {
      g.beginPath();
      g.arc(240 + s * a, y + c, 1.9, 0, 7);
      g.fill();
    }
    if (e === "yawn") {
      g.fillStyle = "#9c4456";
      g.beginPath();
      g.ellipse(240, y + 6 + 17 * P3, 17, 19 * P3, 0, 0, 7);
      g.fill();
      g.fillStyle = "#f58a9c";
      g.beginPath();
      g.ellipse(240, y + 8 + 27 * P3, 11, 9 * P3, 0, 0, 7);
      g.fill();
      g.fillStyle = "#fff";
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(240 + s * 13, y + 9);
        g.lineTo(240 + s * 10, y + 18);
        g.lineTo(240 + s * 7, y + 8);
        g.fill();
      }
    }
    if (e === "pant") {
      g.fillStyle = "#8f3d50";
      g.beginPath();
      g.moveTo(217, y + 11);
      g.quadraticCurveTo(240, y + 15, 263, y + 11);
      g.quadraticCurveTo(259, y + 36, 240, y + 37);
      g.quadraticCurveTo(221, y + 36, 217, y + 11);
      g.fill();
      g.fillStyle = "#f58a9c";
      g.beginPath();
      g.moveTo(228, y + 23);
      g.bezierCurveTo(227, y + 55, 253, y + 55, 252, y + 23);
      g.quadraticCurveTo(240, y + 18, 228, y + 23);
      g.fill();
      g.strokeStyle = "rgba(180,70,95,.5)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(240, y + 25);
      g.lineTo(240, y + 40);
      g.stroke();
    }
    if (e === "lick" || e === "happy" || big) {
      const l = e === "lick" ? 15 : 8;
      g.fillStyle = "#ee8094";
      g.beginPath();
      g.moveTo(232, y + 11);
      g.bezierCurveTo(231, y + 13 + l * 1.5, 249, y + 13 + l * 1.5, 248, y + 11);
      g.fill();
      g.strokeStyle = "rgba(180,70,95,.5)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(240, y + 12);
      g.lineTo(240, y + 10 + l * 0.8);
      g.stroke();
    }
    g.strokeStyle = this.kind === "dog" ? "#4a3038" : "#8a5b66";
    g.lineWidth = 4.8;
    g.beginPath();
    g.moveTo(240, y - 6);
    g.lineTo(240, y + 6);
    g.moveTo(211, y + 8);
    g.quadraticCurveTo(225, y + 24, 240, y + 6);
    g.quadraticCurveTo(255, y + 24, 269, y + 8);
    g.stroke();
    this.tex.needsUpdate = true;
  }
  enter(n) {
    if (n === "held") this.up = this.arc = null;
    this.state = n;
    this.st = 0;
    this.hold = this.H[n] ?? rand(4, 8);
    this.bl.start({ land: 0.1, pounce: 0.14, held: 0.2, walk: 0.3, belly: 0.6, sleep: 0.8, loaf: 0.6 }[n] ?? 0.45);
    if (n !== "walk") this.target = null;
    this.z = 0.8;
  }
  // ขึ้นไปนอนบนเบาะ กล่อง หรือคอนโดแมว
  unperch() {
    if (this.up || this.arc) {
      this.up = null;
      this.arc = null;
      if (!this.held) {
        this.falling = true;
        this.vel.set(0, 0, 0);
      }
    }
  }
  jump(x, y, z, then) {
    const p = this.pos;
    this.enter("pounce");
    this.hold = 9;
    this.arc = { t: 0, x0: p.x, y0: p.y, z0: p.z, x, y, z, then };
    this.tyaw = atan2(x - p.x, z - p.z + 1e-3);
  }
  perch() {
    const r = this.h.room3, u = r?.on[this.slot]?.userData;
    if (!u?.cat) return this.enter("groom");
    const s = r.spotOf(this.slot), d = u.fp ? u.fp[1] / 2 + 0.22 : 0.34, at = (q2) => [s.x + q2[0], q2[1], s.z + q2[2]], end = () => {
      this.up = this.slot;
      this.enter(pick(u.low ? ["loaf", "sleep"] : ["loaf", "sleep", "sit", "groom"]));
      this.hold = rand(10, 18);
      this.tyaw = rand(-0.4, 0.4);
    };
    const fz = min(1.05, s.z + d), go = () => this.walkTo(s.x + (u.mid ? -0.1 : 0), fz, () => u.mid ? this.jump(...at(u.mid), () => this.jump(...at(u.cat), end)) : u.low ? (this.enter("stand"), this.tyaw = 0, this.hold = 0.55, this.then = () => {
      this.jump(...at(u.cat), end);
      this.tyaw = 0;
    }) : this.jump(...at(u.cat), end));
    const sx = this.pos.x > s.x ? 1 : -1, w = (u.fp?.[0] ?? 0) / 2;
    if (u.fp && !this.up && this.pos.z < fz - 0.1 && abs(this.pos.x - s.x) > w) this.walkTo(s.x + sx * (w + 0.28), fz, go);
    else go();
  }
  // อ้อมมุมไปด้านหน้าก่อน
  // ชามขนม: วิ่งไปกิน แล้วเลียปากพอใจ
  eat(q2, show) {
    show?.();
    const L = this.h.life;
    L.bowl.position.set(q2.x, 0, q2.z);
    const s = this.h.side;
    this.walkTo(q2.x + s * 0.43, q2.z - 0.02, () => {
      this.enter("eat");
      this.tyaw = atan2(-s, 0.1);
      this.then = () => {
        L.toy("bowl", 0);
        this.busy = null;
        this.h.emitAt(this.head(), this.kind, 3);
        this.enter("groom");
      };
    }, true);
  }
  // ไหมพรม: วิ่งตามแล้วตะปบให้กลิ้งต่อ
  playYarn() {
    const L = this.h.life, h = this.h, [x, z] = this.spot();
    L.clearToys("cat");
    L.yarn.position.set(x, 0.5, z);
    L.yv.set(0, 0, 0);
    L.toy("yarn", 1);
    let n = 0;
    const y = L.yarn.position, end = () => {
      this.busy = null;
      this.enter("belly");
      L.toy("yarn", 0);
    };
    const chase = () => {
      if (this.busy?.k !== "yarn") return;
      if (++n > 5) return end();
      const a = atan2(y.x - this.pos.x, y.z - this.pos.z);
      this.walkTo(y.x - sin(a) * 0.34, y.z - cos(a) * 0.34, () => {
        if (this.busy?.k !== "yarn") return;
        const b = atan2(y.x - this.pos.x, y.z - this.pos.z), d = hypot(y.x - this.pos.x, y.z - this.pos.z);
        this.enter(n % 2 ? "bat" : "pounce");
        this.tyaw = b;
        this.hold = n % 2 ? 0.95 : 0.72;
        if (d < 0.75) L.yv.set(sin(b) * rand(0.9, 1.5), 0.9, cos(b) * rand(0.5, 1));
      }, true);
    };
    this.busy = { k: "yarn", loop: chase };
    chase();
  }
  // ผีเสื้อ: นั่งมอง ตะปบ แล้วผีเสื้อมาเกาะหัว
  playFly() {
    const L = this.h.life;
    let n = 0;
    L.clearToys("cat");
    L.toy("fly", 1);
    const loop2 = () => {
      if (this.busy?.k !== "fly") return;
      if (++n > 5) {
        this.busy = null;
        L.toy("fly", 0);
        return this.enter("tilt");
      }
      if (n === 4) {
        L.land = true;
        this.enter("sit");
        this.hold = 4.5;
        return;
      }
      this.enter(n % 2 ? "swat" : "sit");
      this.hold = n % 2 ? 2.6 : 1.8;
      this.tyaw = clamp(atan2(L.fly.position.x - this.pos.x, L.fly.position.z - this.pos.z), -0.9, 0.9);
    };
    this.busy = { k: "fly", loop: loop2 };
    loop2();
  }
  walkTo(x, z, then, run = false) {
    this.enter("walk");
    this.stall = 0;
    this.near = 9;
    if (this.up) {
      const s = this.h.room3.spotOf(this.slot);
      this.up = null;
      const go = [x, z, then, run];
      return this.jump(s.x + 0.1, 0, min(1.1, s.z + 0.62), () => this.walkTo(...go));
    }
    this.then = then;
    this.run = run;
    this.path = [];
    const h = this.h, w = h.room3 && max(h.bound[1] + 0.45, h.room3.half - 0.25), o = w && h.decor ? h.room3.route(this.pos, x, z, 0.175, [-w, w], [h.zr[0] - 0.3, h.zr[1] + 0.55]) : { path: [[x, z]] };
    if (o.jump) return this.jump(o.jump[0], 0, o.jump[1], () => this.walkTo(x, z, then, run));
    this.path = o.path;
    this.leg();
  }
  leg() {
    const q2 = this.path.shift();
    this.target = { x: q2[0], z: q2[1] };
    this.stall = 0;
    this.near = 9;
  }
  free() {
    this.h.life?.clearToys(this.kind);
    this.arc = null;
    if (this.busy) {
      this.busy = null;
      this.then = null;
      if (this.state !== "held" && !this.falling) this.enter("sit");
      this.hold = rand(1, 3);
    }
  }
  /* ที่ว่างในห้อง: ชอบอยู่แถวมุมของตัวเอง ห่างจิบิและสัตว์ตัวอื่น ไม่ยืนบังหน้าจิบิที่หลับอยู่ */
  spot() {
    const h = this.h, r = h.room3, o = r?.on[this.slot] ? r.spotOf(this.slot).x : null, near2 = (x, z) => hypot(x - h.pos.x, z - h.pos.z) <= 0.75 || this.veil(x) || h.petAll().some((p) => p !== this && !p.up && hypot(x - (p.target?.x ?? p.arc?.x ?? p.pos.x), z - (p.target?.z ?? p.arc?.z ?? p.pos.z)) < 0.7);
    for (let i = 0; i < 24; i++) {
      const a = h.bound[0] - 0.15, b = h.bound[1] + 0.15, x = o !== null && i < 12 && Math.random() < 0.6 ? clamp(o + rand(-0.9, 0.9), a, b) : rand(a, b), z = rand(...h.zr) + 0.1;
      if (!near2(x, z) && (!r || r.free(x, z, 0.2))) return [x, z];
    }
    return [h.pos.x > 0 ? h.bound[0] : h.bound[1], 0.4];
  }
  /* จุด x นี้บังหน้าจิบิที่นอนบนเตียงไหม */
  veil(x) {
    const h = this.h;
    if (h.seat !== "bed" || h.state !== "sleep" || !h.room3?.on.bed) return false;
    const b = h.room3.spotOf("bed").x;
    return x > b - 1.15 && x < b + 0.15;
  }
  next() {
    if (this.then) {
      const f = this.then;
      this.then = null;
      return f();
    }
    if (this.busy) return this.busy.loop?.();
    if (this.h.auto && !this.up && this.h.life && this.state !== "walk" && this.state !== "sleep" && Math.random() < 0.14) return Math.random() < 0.5 ? this.playYarn() : this.playFly();
    if (!this.h.auto) {
      if (this.state !== "sleep" && this.state !== "loaf") this.enter("sit");
      return;
    }
    if (this.state === "sleep") return this.enter("stretch");
    const r = Math.random();
    if (!this.up && this.state !== "walk" && Math.random() < 0.16) return this.perch();
    if (this.state !== "walk" && r < 0.55) {
      const [x, z] = this.spot();
      this.walkTo(x, z, null, Math.random() < 0.2);
    } else this.enter(r < 0.62 ? "groom" : r < 0.72 ? "loaf" : r < 0.8 ? "sleep" : r < 0.87 ? "stretch" : r < 0.92 ? "belly" : pick(["knead", "yawn", "tilt", "sit"]));
    this.tyaw = this.state === "walk" ? this.tyaw : rand(-0.7, 0.7);
    if (this.state === "sleep") this.hold = rand(12, 20);
  }
  react() {
    this.mood = "happy";
    this.mt = 1.6;
    this.h.emitAt(this.head(), this.kind, 4);
    if (!this.busy && this.state !== "walk") this.enter(this.state === "sleep" ? "yawn" : pick(["belly", "pet", "knead", "tilt"]));
    this.h.onMeow?.();
  }
  /* ลูกกลมที่นิ้วแตะโดน [กระดูก, x, y, z, รัศมี] · สัตว์ที่โครงกระดูกไม่เหมือนแมวต้องมีของตัวเอง */
  touch() {
    const q2 = this.scale / 1.14, b = this.b;
    return [[b.chead, 0, 0.06, 0.05, 0.24 * q2], [b.cbody, 0, 0, 0.06, 0.21 * q2], [b.crear, 0, 0, -0.05, 0.2 * q2]];
  }
  head() {
    return this.b.chead.localToWorld(V3(0, 0.24, 0.05));
  }
  step(dt) {
    const h = this.h, ps = this.pos;
    this.st += dt;
    const x0 = ps.x, y0 = ps.y, z0 = ps.z;
    if (this.held) {
      const g = h.plane(this.held.x, this.held.y, ps), k = 170, d = 23;
      this.vel.x += ((g.x - this.held.ox - ps.x) * k - this.vel.x * d) * dt;
      this.vel.y += ((max(0, g.y - this.held.oy + 0.1) - ps.y) * k - this.vel.y * d) * dt;
      ps.x += this.vel.x * dt;
      ps.y += this.vel.y * dt;
    } else if (this.arc) {
      const a = this.arc;
      a.t = min(1, a.t + dt / (a.T ?? 0.62));
      const w0 = a.T ? 0.1 : 0.18, u = ss(0, 1, clamp((a.t - w0) / (1 - w0), 0, 1));
      ps.set(lerp(a.x0, a.x, u), lerp(a.y0, a.y, u) + sin(u * PI) * (a.h ?? 0.16 + max(0, a.y - a.y0) * 0.25), lerp(a.z0, a.z, u) + sin(u * PI) * (a.b ?? 0));
      if (a.t >= 1) {
        this.arc = null;
        a.then?.();
      }
    } else if (this.falling) {
      this.vel.y -= 14 * dt;
      ps.y += this.vel.y * dt;
      ps.x = clamp(ps.x + this.vel.x * dt, h.bound[0] - 0.3, h.bound[1] + 0.3);
      if (ps.y <= 0) {
        ps.y = 0;
        this.falling = false;
        this.vel.set(0, 0, 0);
        this.enter("land");
      }
    } else if (this.state === "walk" && this.target) {
      const dx = this.target.x - ps.x, dz = this.target.z - ps.z, d = hypot(dx, dz), v = (this.run ? 1.7 : 0.52) * ss(0, 0.3, this.st) * (this.path.length ? 1 : 0.35 + 0.65 * min(1, d / 0.25));
      this.tyaw = atan2(dx, dz);
      const k = max(0, cos(wrap(this.tyaw - this.yaw)));
      ps.x += dx / (d || 1) * v * dt * k;
      ps.z += dz / (d || 1) * v * dt * k;
      this.phase += v * dt * k * 2 * PI / (this.run ? 0.62 : 0.34);
      if (d < this.near - 0.01) {
        this.near = d;
        this.stall = 0;
      } else this.stall += dt;
      if (d < (this.path.length ? 0.09 : 0.035) || this.stall > 1) {
        if (this.path.length) this.leg();
        else {
          this.target = null;
          this.next();
        }
      }
    } else {
      if (!this.up) ps.y += (0 - ps.y) * min(1, dt * 16);
      if (this.st > this.hold) this.next();
    }
    const loose = !this.held && !this.up && !this.arc && !this.falling;
    if (loose && h.room3) h.room3.push(ps, 0.17);
    if (loose && !this.busy && h.state !== "held") {
      const dx = ps.x - h.pos.x, dz = ps.z - h.pos.z, lie = h.state === "sleep", d = hypot(dx / (lie ? 2.1 : 1), dz), R3 = 0.62;
      if (d < R3) {
        const a = (R3 - d) * min(1, dt * 5);
        ps.x += (dx / (d || 1) || 0.1) * a;
        ps.z += (dz / (d || 1) || 1) * a;
      }
    }
    if (!this.up && !this.arc) {
      const w2 = h.room3 ? max(h.bound[1] + 0.45, h.room3.half - 0.25) : 9;
      ps.x = clamp(ps.x, -w2, w2);
      ps.z = clamp(ps.z, h.zr[0] - 0.5, h.zr[1] + 0.6);
    }
    this.yaw += wrap(this.tyaw - this.yaw) * (1 - exp(-dt * (this.run ? 11 : 6.5)));
    this.nb -= dt;
    if (this.nb < 0) {
      this.bt = 0;
      this.nb = rand(2.5, 6);
    }
    if (this.bt !== void 0) {
      this.bt += dt;
      this.blink = this.bt < 0.08 ? this.bt / 0.08 : max(0, 1 - (this.bt - 0.12) / 0.12);
      if (this.bt > 0.25) {
        this.bt = void 0;
        this.blink = 0;
      }
    }
    if (this.mood && (this.mt -= dt) < 0) this.mood = null;
    const L = this.busy?.k === "yarn" ? h.life.yarn.position : /^(ball|fetch)$/.test(this.busy?.k) && h.life.ball.visible && !this.mouth ? h.life.ball.position : this.busy?.k === "fly" && !h.life.land ? h.life.fly.position : this.lookAt, tl = [0, 0];
    if (L && this.state !== "sleep") {
      const a = wrap(atan2(L.x - ps.x, L.z - ps.z) - this.yaw);
      tl[0] = clamp(a, -1, 1);
      tl[1] = clamp((0.6 - L.y) * 1.4, -1, 1);
    }
    for (let i = 0; i < 2; i++) this.ls[i] += (tl[i] - this.ls[i]) * min(1, dt * 9);
    this.U.uTime.value = h.time;
    const w = this.U.uWind.value;
    w.x += (clamp(-(ps.x - x0) / dt * 0.12 * cos(this.yaw), -0.3, 0.3) - w.x) * min(1, dt * 7);
    w.y += (clamp(-(ps.y - y0) / dt * 0.15, -0.4, 0.5) - w.y) * min(1, dt * 7);
    w.z += (clamp(-hypot(ps.x - x0, ps.z - z0) / dt * 0.14, -0.35, 0) - w.z) * min(1, dt * 7);
    if (this.state === "sleep" && (this.z -= dt) < 0) {
      h.zzz(this.head(), 0.55);
      this.z = 2.1;
    }
    this.pose(dt);
    {
      const w2 = this.mood || this.F[this.state] || (this.state === "sit" && this.st > 2 && sin(h.time * 0.5) > 0.55 ? "half" : "open"), T3 = this.ft ??= { e: w2, t: 1 };
      if (w2 !== T3.e && T3.t >= 1) {
        T3.t = 0;
        T3.s = false;
      }
      T3.t = min(1, T3.t + dt / 0.26);
      if (T3.t > 0.4 && !T3.s) {
        T3.e = w2;
        T3.s = true;
      }
      this.drawFace(T3.e, max(this.blink, T3.t < 0.4 ? T3.t / 0.4 : 1 - ss(0.4, 1, T3.t)));
    }
  }
  pose(dt) {
    const p = { ...REST };
    this.P[this.state](this.st, p, this);
    const c = this.fo.apply(this.bl.apply(p, dt), dt), b = this.b;
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    this.root.scale.setScalar(this.scale);
    const lx = this.ls[0], ly = this.ls[1];
    b.cbody.position.copy(b.cbody.userData.r);
    b.cbody.position.y += c.by;
    b.cbody.rotation.set(c.bp, c.bw, c.br);
    b.crear.rotation.set(c.rp, 0, c.bz);
    b.cchest.rotation.set(c.cp, 0, -c.bz);
    b.chead.rotation.set(c.hx + ly * 0.3, c.hy + lx * 0.65, c.hr, "YXZ");
    {
      const T3 = this.U.uTime.value, f = (k) => {
        const q2 = (T3 * 0.37 + k) % 1;
        return q2 < 0.1 ? sin(q2 / 0.1 * PI * 3) * 0.22 : 0;
      };
      b.cearL.rotation.set(f(0.1) * 0.5, 0, -c.ear - f(0.1));
      b.cearR.rotation.set(f(0.63) * 0.5, 0, c.ear + f(0.63));
    }
    b.cflL.rotation.x = c.flu;
    b.cfsL.rotation.x = c.fll;
    b.cflR.rotation.x = c.fru;
    b.cfsR.rotation.x = c.frl;
    b.crlL.rotation.x = c.rlu;
    b.crsL.rotation.x = c.rll;
    b.crlR.rotation.x = c.rru;
    b.crsR.rotation.x = c.rrl;
    const t = this.st;
    b.ct1.rotation.set(c.tx, 0, c.ty * 0.5);
    for (let i = 2; i < 5; i++) b["ct" + i].rotation.set(c.tc * -0.35 + c.tx * 0.12, 0, c.ty * 0.55 + sin(this.U.uTime.value * 1.6 - i * 0.8) * 0.07);
  }
  /* อยู่กันหลายตัว: วาดขนชั้นเว้นชั้น (เก็บชั้นนอกสุดไว้ ขนจึงยาวเท่าเดิม) ภาระรวมไม่บวกตรงๆ · n = จำนวนชั้นที่เหลือ 0 = ครบ */
  sparse(n) {
    const on = n > 0;
    for (const [i, f] of this.furs.entries()) {
      const g = f.geometry, u = g.userData;
      u.all ??= g.index;
      if (on && u.n !== n) {
        u.n = n;
        const P3 = u.per, N = u.all.count / P3, K = min(N, n + i), a = new Uint32Array(P3 * K);
        for (let k = 0; k < K; k++) {
          const q2 = Math.round((k + 1) * N / K) - 1;
          a.set(u.all.array.subarray(q2 * P3, (q2 + 1) * P3), k * P3);
        }
        u.few = new THREE7.BufferAttribute(a, 1);
      }
      const x = on ? u.few : u.all;
      if (g.index !== x) g.setIndex(x);
    }
  }
  lite() {
    this.U.uCut.value = 1;
    for (const f of this.furs) f.geometry.setDrawRange(0, f.geometry.userData.per * 6);
  }
};

// src/pets.js
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

// src/dog.js
var BROWN = ["#2a1410", "#7a4526", "#d08a4c"];
var DOGS = [
  { id: "shiba", name: "ชิบะ", scale: 1.2, coat: ["#e39a55", "#fff6e8", "#b9713a"], iris: BROWN },
  { id: "corgi", name: "คอร์กี้", scale: 1.18, coat: ["#e8a25c", "#ffffff", "#c07a3e"], iris: BROWN },
  { id: "golden", name: "โกลเดน", scale: 1.42, coat: ["#f2bd74", "#fff0d6", "#c98540"], iris: BROWN },
  { id: "pom", name: "ปอม", scale: 1.02, coat: ["#f3b273", "#fff1dc", "#d98f4e"], iris: BROWN },
  { id: "poodle", name: "พุดเดิ้ล", scale: 1.14, coat: ["#d9a47a", "#ecc7a2", "#a8734e"], iris: BROWN },
  { id: "husky", name: "ฮัสกี้", scale: 1.42, coat: ["#a9b2c2", "#ffffff", "#5d6779"], iris: BLUE },
  { id: "beagle", name: "บีเกิล", scale: 1.22, coat: ["#cf8f55", "#ffffff", "#4a3c3a"], iris: BROWN },
  { id: "thai", name: "ไทยหลังอาน", scale: 1.34, coat: ["#cc9160", "#f0d3b0", "#54403a"], iris: ["#33220f", "#9a6a2c", "#e6b765"] }
];
var wag = (p, t, a = 0.45, v = 9) => {
  const s = sin(t * v);
  p.ty = s * a;
  p.br += s * a * 0.06;
  p.bz += s * a * 0.05;
};
var sit = (t, p) => {
  POSES.sit(t, p);
  p.tx = -0.45;
  p.tc = 0.1;
  p.hx = 0.4;
};
var P = {
  ...POSES,
  stand(t, p) {
    POSES.stand(t, p);
    wag(p, t, 0.4);
  },
  walk(t, p, c) {
    POSES.walk(t, p, c);
    p.hx = c.run ? -0.05 : 0.02 + sin(c.phase * 2) * 0.03;
    p.tx = c.run ? 0.05 : 0.12;
    p.ear = abs(sin(c.phase)) * (c.run ? 0.3 : 0.12);
    wag(p, t, c.run ? 0.3 : 0.42, 10);
    if (c.mouth) p.hx -= 0.12;
  },
  sit(t, p) {
    sit(t, p);
    wag(p, t, 0.42 * ss(-0.3, 0.5, sin(t * 0.7)), 9);
    p.hr = sin(t * 0.7) * 0.09;
  },
  pant(t, p) {
    sit(t, p);
    wag(p, t, 0.5, 10);
    const b = sin(t * 11);
    p.hx = 0.34 + b * 0.012;
    p.by += b * 25e-4;
    p.cp = b * 0.012;
  },
  bow(t, p) {
    const u = ss(0, 0.3, t) * (1 - ss(2, 2.4, t));
    p.bp = 0.4 * u;
    p.by = -0.045 * u + abs(sin(t * 6)) * 0.018 * u;
    p.flu = p.fru = -1.2 * u;
    p.rlu = p.rru = -0.36 * u;
    p.hx = -0.5 * u;
    p.tx = 0.25 * u;
    wag(p, t, 0.6 * u, 14);
  },
  paw(t, p) {
    sit(t, p);
    const u = ss(0.1, 0.45, t);
    p.fru = lerp(0.5, -1.35 + sin(t * 5) * 0.16, u);
    p.frl = -0.35 * u;
    p.hr = 0.16 * u;
    p.br = -0.05 * u;
    wag(p, t, 0.4, 9);
  },
  shake(t, p) {
    const e = ss(0, 0.15, t) * (1 - ss(1.1, 1.5, t));
    p.br = sin(t * 36) * 0.24 * e;
    p.hr = sin(t * 36 + 0.9) * 0.34 * e;
    p.ear = abs(sin(t * 36)) * 0.55 * e;
    p.ty = sin(t * 36 - 0.9) * 0.7 * e;
    p.by = -0.012 * e;
    p.flu = p.rru = 0.08 * e;
    p.fru = p.rlu = -0.08 * e;
  },
  scratch(t, p) {
    sit(t, p);
    const s = sin(t * 24);
    p.rlu = -1.75 + s * 0.2;
    p.rll = 1.75 - s * 0.15;
    p.hr = -0.34 + s * 0.02;
    p.hy = 0.25;
    p.br = 0.16;
    p.ear = 0.1 + s * 0.04;
  },
  bark(t, p) {
    POSES.stand(t, p);
    const b = max(0, sin(t * 9)) ** 3;
    p.bp = -0.06 * b;
    p.by = 0.01 * b;
    p.hx = -0.08 - 0.24 * b;
    p.cp = -0.08 * b;
    p.flu = p.fru = -0.1 * b;
    p.ear = b * 0.25;
    wag(p, t, 0.5, 11);
  },
  chew(t, p) {
    POSES.loaf(t, p);
    const n = abs(sin(t * 7));
    p.fll = p.frl = 0.1;
    p.hx = 0.52 + n * 0.07;
    p.hr = sin(t * 2.6) * 0.16;
    p.tx = -0.55;
    p.tc = 0.1;
    wag(p, t, 0.35, 7);
  },
  loaf(t, p) {
    POSES.loaf(t, p);
    p.tx = -0.55;
    p.tc = 0.1;
    p.fll = p.frl = 0.15;
    p.ty = sin(t * 1.6) * 0.25;
  },
  sleep(t, p) {
    POSES.sleep(t, p);
    p.tx = -0.6;
    p.tc = 0.1;
    p.ty = 0.3;
    const k = sin(t * 0.45);
    if (k > 0.9) {
      p.fll += sin(t * 22) * 0.1;
      p.rll += sin(t * 20) * 0.08;
      p.ear = 0.12;
    }
  },
  // ฝันว่าวิ่ง ขากระตุก
  sniff(t, p) {
    POSES.stand(t, p);
    p.hx = 0.78 + sin(t * 13) * 0.035;
    p.hy = sin(t * 1.4) * 0.35;
    p.bp = 0.1;
    p.by = -0.012;
    p.tx = 0.15;
    wag(p, t, 0.25, 6);
  },
  dig(t, p) {
    const s = sin(t * 17);
    p.bp = 0.24;
    p.by = -0.022;
    p.flu = -0.55 + s * 0.55;
    p.fll = 0.25 - s * 0.2;
    p.fru = -0.55 - s * 0.55;
    p.frl = 0.25 + s * 0.2;
    p.hx = 0.35;
    p.rlu = p.rru = -0.2;
    p.tx = 0.3;
    wag(p, t, 0.6, 13);
  },
  tail(t, p, c) {
    POSES.walk(t, p, { phase: t * 13, run: false });
    p.hy = 0.75;
    p.hx = 0.15;
    p.bz = 0.12;
    p.ty = 0.9;
    p.tx = -0.1;
  },
  pet(t, p) {
    sit(t, p);
    const s = sin(t * 3);
    p.hx = 0.24 + s * 0.05;
    p.hr = s * 0.15;
    p.ear = 0.22;
    wag(p, t, 0.6, 13);
  },
  groove(t, p) {
    sit(t, p);
    const b = t * 2.2;
    p.hr = sin(b) * 0.22;
    p.hx = 0.3 + abs(sin(b)) * 0.06;
    wag(p, t, 0.55, 4.4);
  },
  eat(t, p) {
    POSES.eat(t, p);
    wag(p, t, 0.5, 10);
  }
};
var F = { ...FACES, stand: "open", pant: "pant", bow: "pant", paw: "pant", bark: "pant", pet: "pant", belly: "pant", groove: "happy", chew: "happy", scratch: "closed", shake: "closed", dig: "big", tail: "big", loaf: "open", sit: "open" };
var H = { ...HOLD, bow: 2.4, paw: 4, shake: 1.55, scratch: 2.4, bark: 1.8, chew: 9, sniff: 4, dig: 3, tail: 2.6, pant: 5 };
var FUR = { thai: 3, beagle: 4, poodle: 4, corgi: 5, shiba: 5 };
var Dog = class extends Cat {
  constructor(host, id) {
    super(host, "dog");
    const n = FUR[id] ?? 6;
    this.shells = { body: n, head: n + 1 };
    this.slot = "dog";
    this.P = P;
    this.F = F;
    this.H = H;
    this.pos.set(0.95, 0, 0.45);
    this.yaw = this.tyaw = -0.4;
  }
  step(dt) {
    if (this.state === "tail") this.tyaw += dt * 5.4;
    this.mouth = this.h.life?.ball.by === this;
    super.step(dt);
  }
  mouthAt(v) {
    return this.b.chead.localToWorld(v.set(0, 5e-3, this.nose ?? 0.27));
  }
  lite() {
    for (const f of this.furs) f.geometry.setDrawRange(0, f.geometry.userData.per * 5);
  }
  build(gl) {
    super.build(gl);
    const q2 = this.m.nose.geometry;
    q2.computeBoundingBox();
    this.nose = q2.boundingBox.max.z - 0.175;
    this.m.nose.material.color.set("#38303a");
    this.m.nose.material.roughness = 0.28;
  }
  react() {
    this.mood = "pant";
    this.mt = 1.8;
    this.h.emitAt(this.head(), "dog", 4);
    if (!this.busy && this.state !== "walk") {
      this.unperch();
      this.enter(this.state === "sleep" ? "stretch" : pick(["belly", "pet", "paw", "bow", "bark"]));
      if (!"belly".includes(this.state)) this.tyaw = rand(-0.3, 0.3);
    }
    this.h.onMeow?.("dog");
  }
  // ลูกบอล: วิ่งไปคาบ เอามาวาง แล้วย่อตัวชวนเล่น
  grab(then) {
    const L = this.h.life, b = L.ball.position, on = () => this.busy && !this.held;
    let n = 0;
    const go = () => {
      if (!on()) return;
      const a = atan2(b.x - this.pos.x, b.z - this.pos.z), r = this.nose * this.scale + 0.02;
      this.walkTo(b.x - sin(a) * r, b.z - cos(a) * r, () => {
        if (!on()) return;
        if (hypot(b.x - this.pos.x, b.z - this.pos.z) > r + 0.22 && ++n < 7) return go();
        L.ball.by = this;
        then();
      }, true);
    };
    go();
  }
  playBall() {
    const L = this.h.life, [x, z] = this.spot();
    let n = 0;
    L.clearToys("dog");
    L.ball.position.set(x, 0.6, z);
    L.ball.vel.set(rand(-0.6, 0.6), 0, rand(-0.3, 0.3));
    L.toy("ball", 1, "dog");
    const end = () => {
      this.busy = null;
      this.enter("pant");
      L.toy("ball", 0);
    }, loop2 = () => {
      if (this.busy?.k !== "ball") return;
      if (++n > 3) return end();
      this.grab(() => {
        const [a, c] = this.spot();
        this.walkTo(a, c, () => {
          L.drop(this, rand(0.7, 1.3));
          this.enter("bow");
          this.hold = 1.5;
        });
      });
    };
    this.busy = { k: "ball", loop: loop2 };
    loop2();
  }
  chewBone() {
    const L = this.h.life;
    L.clearToys("dog");
    const [x, z] = this.spot();
    this.busy = { k: "bone", loop: () => {
      if (this.state === "chew") {
        this.busy = null;
        L.toy("bone", 0);
        this.enter("groom");
      }
    } };
    this.walkTo(x, z, () => {
      this.tyaw = pick([-0.5, 0.5]);
      this.enter("chew");
      const a = this.tyaw, r = this.nose * this.scale * 0.92;
      L.bone.position.set(this.pos.x + sin(a) * r, 0.05, this.pos.z + cos(a) * r);
      L.bone.rotation.y = a;
      L.toy("bone", 1, "dog");
    });
  }
  // ไปทักเพื่อนร่วมบ้าน
  greet(k) {
    const s = this.pos.x > k.pos.x ? 1 : -1;
    this.busy = { k: "greet", loop: () => {
      this.busy = null;
      this.enter(pick(["bow", "pant"]));
    } };
    k.hold = max(k.hold, k.st + 5);
    this.walkTo(k.pos.x + s * 0.62, k.pos.z + 0.06, () => {
      this.enter("sniff");
      this.hold = 1.8;
      this.tyaw = -s * 1.5;
      if (!k.busy && !k.up && k.state !== "sleep" && k.state !== "walk") {
        k.enter(pick(["tilt", "sit", "swat"]));
        k.tyaw = s * 1.2;
      }
    });
  }
  next() {
    if (this.then) {
      const f = this.then;
      this.then = null;
      return f();
    }
    if (this.busy) return this.busy.loop?.();
    const h = this.h, r = Math.random();
    if (!h.auto) {
      if (this.state !== "sleep" && this.state !== "loaf") this.enter("sit");
      return;
    }
    if (this.state === "sleep") return this.enter(pick(["stretch", "shake"]));
    const free = !this.up && this.state !== "walk" && this.state !== "sleep";
    if (free && h.life) {
      if (r < 0.1) return this.playBall();
      if (r < 0.17) return this.chewBone();
      const k = h.pets.cat;
      if (r < 0.24 && k && !k.busy && !k.up && !k.held) return this.greet(k);
      if (r < 0.38 && h.room3?.on.dog?.userData.cat) return this.perch();
    }
    const q2 = Math.random();
    if (this.state !== "walk" && q2 < 0.5) {
      const [x, z] = this.spot();
      this.walkTo(x, z, null, Math.random() < 0.25);
      return;
    }
    this.enter(pick(["sit", "sit", "pant", "pant", "loaf", "sniff", "scratch", "shake", "bow", "belly", "tilt", "stretch", "tail", "bark", "dig", "yawn", "sleep"]));
    if (this.state !== "tail") this.tyaw = rand(-0.7, 0.7);
    if (this.state === "sleep") this.hold = rand(12, 20);
  }
  pose(dt) {
    super.pose(dt);
    if (this.up && this.h.room3?.on.dog?.userData.low) {
      this.b.ct1.rotation.x -= 0.5;
    }
  }
  // อยู่ในบ้าน หางไม่ทะลุหลังคา
  perch() {
    const u = this.h.room3?.on.dog?.userData;
    if (u?.toys) return this.playBall();
    super.perch();
  }
};
P.groom = (t, p) => {
  P.loaf(t, p);
  p.hx = 0.2 + abs(sin(t * 5)) * 0.05;
};
F.groom = "lick";
H.groom = 2.4;

// src/bird.js
import * as THREE8 from "three";
var HEAD_Y = 0.74;
var DARK = ["#1c1420", "#4a3440", "#7d5a55"];
var BIRDS = [
  { id: "budgie", lid: "#f6e682", name: "หงส์หยก", scale: 1, iris: DARK, ring: "#ffffff", eye: 38 },
  { id: "cockatiel", lid: "#f7e28c", name: "ค็อกคาเทล", scale: 1.12, iris: ["#2a1410", "#6e4030", "#a06a50"], ring: "#fff7d6", eye: 40 },
  { id: "lovebird", lid: "#f59a7c", name: "เลิฟเบิร์ด", scale: 0.98, iris: ["#2a1410", "#5b372c", "#8d5a45"], ring: "#ffffff", eye: 40, rw: 8 },
  { id: "sun", lid: "#f78f3e", name: "ซันคอนัวร์", scale: 1.14, iris: ["#2a1410", "#6e4030", "#a06a50"], ring: "#ffffff", eye: 40, rw: 9 },
  { id: "cockatoo", lid: "#f3f1f0", name: "กระตั้ว", scale: 1.38, iris: DARK, ring: "#e3e6f2", eye: 40, rw: 6 },
  { id: "macaw", lid: "#f3e2dc", name: "มาคอว์", scale: 1.46, iris: ["#4a3208", "#e0b44a", "#fff0a8"], ring: "#f3e2dc", eye: 36, rw: 5 }
];
var REST2 = { by: 0, bp: 0, br: 0, bw: 0, hx: 0, hy: 0, hr: 0, jaw: 0, cr: 0, tx: 0, ty: 0, op: 0, fl: 0, ft: 0, fz: 0, fp: 0, lu: 0, ru: 0, w: 0, px: 0 };
var env = (t, a, b, c) => ss(0, a, t) * (1 - ss(b, c, t));
var P2 = {
  sit(t, p) {
    p.by = sin(t * 2.2) * 15e-4;
    const k = sin(t * 0.9), q2 = sin(t * 0.37);
    p.hr = ss(0.55, 0.75, q2) * 0.3 - ss(0.55, 0.75, -q2) * 0.3;
    p.hy = ss(0.4, 0.55, k) * 0.35 - ss(0.4, 0.55, -k) * 0.35;
    p.tx = sin(t * 1.1) * 0.04;
  },
  // หันหัวเป็นจังหวะแบบนก
  stand(t, p) {
    P2.sit(t, p);
  },
  walk(t, p, c) {
    const f = c.phase * 1.6, h = abs(sin(f));
    p.by = h * 0.04;
    p.bp = 0.1;
    p.lu = -h * 0.55;
    p.ru = -h * 0.55;
    p.hx = 0.06 - cos(f * 2) * 0.1;
    p.tx = 0.1 + h * 0.12;
  },
  // กระโดดสองขา
  fly(t, p, c) {
    const s = sin(t * 19), g = c.glide ?? 0;
    p.op = 1;
    p.fl = lerp(s * 0.8 + 0.1, 0.16, g);
    p.ft = lerp(-cos(t * 19) * 0.55, -0.1, g);
    p.by = -s * 0.014 * (1 - g);
    p.bp = 0.62;
    p.hx = -0.52;
    p.tx = 0.12;
    p.lu = p.ru = 1.1;
  },
  hover(t, p) {
    P2.fly(t, p, {});
    p.bp = 0.15;
    p.hx = -0.1;
    p.fp = 0.55;
    p.lu = p.ru = 0.35;
  },
  flap(t, p) {
    const u = env(t, 0.15, 1.5, 1.8), s = sin(t * 15);
    p.op = u > 0.3 ? 1 : 0;
    p.fl = 0.35 + s * 0.55;
    p.ft = -cos(t * 15) * 0.4;
    p.fp = 0.8;
    p.by = 0.012 * u + abs(s) * 8e-3 * u;
    p.bp = -0.08 * u;
    p.cr = u;
    p.jaw = 0.4 * u;
  },
  open(t, p) {
    p.op = 1;
    p.fl = 0.3 + sin(t * 3) * 0.05;
    p.ft = 0.18;
    p.fp = 1.15;
    p.bp = -0.1;
    p.cr = 0.6;
    p.jaw = 0.5;
  },
  stretch(t, p) {
    const u = env(t, 0.5, 1.6, 2.1);
    p.op = u > 0.25 ? 1 : 0;
    p.fl = 0.75 * u;
    p.ft = 0.25 * u;
    p.fp = 0.5 * u;
    p.bp = 0.3 * u;
    p.hx = -0.25 * u;
    p.by = 8e-3 * u;
    p.tx = 0.2 * u;
  },
  sing(t, p) {
    const s = sin(t * 9), k = ss(-0.2, 0.3, sin(t * 1.7));
    p.bp = -0.1;
    p.hx = -0.22 - abs(s) * 0.08 * k;
    p.jaw = k * (0.35 + abs(s) * 0.65);
    p.hr = sin(t * 2.3) * 0.16;
    p.by = abs(sin(t * 4.5)) * 8e-3;
    p.cr = 0.5 + k * 0.5;
    p.w = 0.1 * k;
    p.tx = s * 0.05 * k;
  },
  dance(t, p) {
    const f = t * 5.2;
    p.by = abs(sin(f)) * 0.026 - 6e-3;
    p.hx = 0.1 + sin(f * 2) * 0.22;
    p.br = sin(f) * 0.2;
    p.hr = -sin(f) * 0.24;
    p.cr = 1;
    p.w = 0.14 + abs(sin(f)) * 0.16;
    p.lu = max(0, sin(f)) * -0.5;
    p.ru = max(0, -sin(f)) * -0.5;
    p.ty = sin(f) * 0.25;
  },
  preen(t, p) {
    const s = floor2(t) ? 1 : -1, n = sin(t * 13);
    p.hy = s * 1.25;
    p.hx = 0.55 + n * 0.07;
    p.hr = s * 0.2;
    p.br = -s * 0.1;
    p.w = 0.16;
    p.by = 4e-3;
    p.jaw = abs(n) * 0.2;
  },
  scratch(t, p) {
    const n = sin(t * 26);
    p.lu = -1.7 + n * 0.25;
    p.hr = -0.55 + n * 0.04;
    p.hx = 0.35;
    p.br = 0.14;
  },
  eat(t, p) {
    const n = ss(0.1, 0.6, abs(sin(t * 5)));
    p.bp = 0.55 + n * 0.3;
    p.hx = 0.3 + n * 0.15;
    p.by = -0.01;
    p.tx = 0.3;
    p.jaw = (1 - n) * 0.5;
    p.lu = p.ru = 0;
  },
  look(t, p) {
    const u = env(t, 0.2, 1.9, 2.3);
    p.hr = 0.62 * u;
    p.hx = 0.05;
    p.cr = u;
    p.by = 4e-3 * u;
  },
  pet(t, p) {
    const n = sin(t * 3);
    p.hx = 0.42 + n * 0.05;
    p.hr = 0.28 + n * 0.1;
    p.w = 0.1;
    p.by = -0.01;
    p.cr = 1;
  },
  sleep(t, p) {
    const b = sin(t * 1.3);
    p.hy = 0.62;
    p.hx = 0.5;
    p.hr = 0.12;
    p.by = -0.024 + b * 3e-3;
    p.w = 0.07 + b * 0.01;
    p.lu = -0.25;
    p.bp = -0.05;
  },
  loaf(t, p) {
    const b = sin(t * 1.5);
    p.by = -0.026 + b * 2e-3;
    p.hx = 0.1;
    p.w = 0.06;
    p.hr = sin(t * 0.6) * 0.1;
  },
  bat(t, p) {
    P2.hover(t, p);
    p.jaw = max(0, sin(t * 7));
    p.by += 0.07 + sin(t * 3.1) * 0.03;
  },
  pounce(t, p) {
    P2.fly(t, p, {});
    p.by += sin(min(1, t / 0.8) * PI) * 0.16;
  },
  held(t, p) {
    p.op = 1;
    p.fl = 0.25 + sin(t * 16) * 0.6;
    p.ft = -cos(t * 16) * 0.4;
    p.fp = 0.6;
    p.lu = p.ru = 0.5;
    p.jaw = 0.5;
    p.cr = 1;
  },
  land(t, p) {
    const u = min(1, t / 0.3);
    p.by = -0.026 * sin(u * PI);
    p.hx = 0.2 * sin(u * PI);
    p.w = 0.2 * (1 - u);
  }
};
var floor2 = (t) => Math.floor(t / 2.4) % 2 === 0;
Object.assign(P2, { groom: P2.preen, groove: P2.dance, belly: P2.flap, knead: P2.dance, tilt: P2.look, yawn: P2.stretch, swat: P2.flap, pant: P2.sing, paw: P2.flap, bow: P2.dance });
var F2 = { sleep: "closed", open: "happy", pet: "happy", dance: "happy", groove: "happy", sing: "happy", pant: "happy", preen: "half", groom: "half", scratch: "closed", stretch: "closed", yawn: "closed", loaf: "half", look: "big", tilt: "big", held: "big", bat: "big", pounce: "big", flap: "happy", belly: "happy" };
var H2 = { stretch: 2.2, yawn: 2.2, flap: 1.9, belly: 1.9, swat: 1.9, land: 0.32, look: 2.4, tilt: 2.4, preen: 4.8, groom: 4.8, scratch: 1.7, sing: 5, dance: 5, groove: 6, eat: 6, bat: 3, pounce: 0.8 };
var Bird = class extends Cat {
  constructor(host, id) {
    super(host, "bird");
    this.slot = "bird";
    this.shells = {};
    this.P = P2;
    this.F = F2;
    this.H = H2;
    this.bl = new Blend(REST2);
    this.fo = new Follow({ by: 420, bp: 200, br: 200, bw: 200, hx: 260, hy: 260, hr: 200, jaw: 500, cr: 120, tx: 90, ty: 90, op: 900, fl: 1600, ft: 900, fz: 300, fp: 300, lu: 300, ru: 300, w: 200, px: 200 });
    this.pos.set(-0.5, 0, 0.7);
  }
  build(gl) {
    const m = {}, b = this.b = {};
    gl.scene.traverse((o) => {
      if (o.isBone) {
        b[o.name] = o;
        o.userData.r = o.position.clone();
      }
      if (o.isSkinnedMesh) m[o.material.name] = o;
    });
    this.body.add(gl.scene);
    b.chead = b.bhead;
    this.cv = document.createElement("canvas");
    this.canvas(460, 300);
    this.tex = new THREE8.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE8.SRGBColorSpace;
    this.tex.flipY = false;
    this.tex.anisotropy = 4;
    this.U = { uTime: { value: 0 }, uWind: { value: V3(0, 0, 0) } };
    this.furs = [];
    const mat = (r) => {
      const q3 = new THREE8.MeshStandardMaterial({ color: "#ffffff", roughness: r });
      q3.onBeforeCompile = PLUME;
      return q3;
    }, face = new THREE8.MeshPhysicalMaterial({ map: this.tex, transparent: true, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const k in m) {
      const o = m[k], g = o.geometry;
      g.setAttribute("aBake", g.attributes.color);
      g.deleteAttribute("color");
      o.frustumCulled = false;
      o.receiveShadow = true;
      o.castShadow = k === "skin";
      o.material = k === "skin" ? mat(0.86) : k === "horn" ? mat(0.34) : face;
    }
    const q2 = m.face.geometry.attributes.position, uv = new Float32Array(q2.count * 2);
    for (let i = 0; i < q2.count; i++) {
      uv[i * 2] = q2.getX(i) / 1.13 / 0.23 + 0.5;
      uv[i * 2 + 1] = 1 - ((q2.getY(i) - 0.33) / 1.13 + 0.062) / 0.15;
    }
    m.face.geometry.setAttribute("uv", new THREE8.BufferAttribute(uv, 2));
    m.face.renderOrder = 3;
    this.m = m;
    this.drawFace("open", 0);
    this.pose(0);
  }
  dress(d) {
    this.breed = d.id;
    this.scale = d.scale;
    this.iris = d.iris;
    this.ring = d.ring;
    this.lid = d.lid;
    this.er = d.eye;
    this.rw = d.rw ?? 4;
    this.fk = null;
    this.drawFace("open", 0);
  }
  sparse() {
  }
  lite() {
  }
  mark() {
  }
  drawFace(e, b) {
    const k = e + Math.round(b * 7) + "|" + Math.round(this.ls[0] * 8) + Math.round(this.ls[1] * 8);
    if (!this.redraw(k)) return;
    const g = this.g, R3 = (this.er ?? 34) * (e === "big" ? 1.08 : 1), I = this.iris ?? DARK;
    g.clearRect(0, 0, 460, 300);
    g.lineCap = g.lineJoin = "round";
    for (const s of [-1, 1]) {
      g.save();
      g.translate(230 + s * 134, 134);
      let q2 = g.createRadialGradient(s * 2, 58, 3, s * 2, 58, 34);
      q2.addColorStop(0, "rgba(255,140,150,.40)");
      q2.addColorStop(1, "rgba(255,140,150,0)");
      g.fillStyle = q2;
      g.fillRect(-60, 10, 120, 100);
      const cl = e === "half" ? max(b, 0.42) : b;
      if (e === "closed" || e === "happy" || cl > 0.85) {
        g.strokeStyle = "#453d4a";
        g.lineWidth = 7;
        g.beginPath();
        if (e === "happy") {
          g.moveTo(-26, 9);
          g.quadraticCurveTo(0, -30, 26, 9);
        } else {
          g.moveTo(-26, 0);
          g.quadraticCurveTo(0, 24, 26, 0);
        }
        g.stroke();
        g.restore();
        continue;
      }
      g.fillStyle = this.ring ?? "#fff";
      g.beginPath();
      g.arc(0, 0, R3 + this.rw, 0, 7);
      g.fill();
      g.fillStyle = "#2b2430";
      g.beginPath();
      g.arc(0, 0, R3, 0, 7);
      g.fill();
      g.save();
      g.beginPath();
      g.arc(0, 0, R3 - 2, 0, 7);
      g.clip();
      q2 = g.createLinearGradient(0, -R3, 0, R3);
      q2.addColorStop(0, I[0]);
      q2.addColorStop(0.55, I[1]);
      q2.addColorStop(1, I[2]);
      g.fillStyle = q2;
      g.fillRect(-60, -60, 120, 120);
      const lx = this.ls[0] * 5, ly = this.ls[1] * 4, r = R3 * (e === "big" ? 0.74 : 0.62);
      q2 = g.createRadialGradient(lx, ly, r * 0.5, lx, ly, r);
      q2.addColorStop(0, "#0d0a14");
      q2.addColorStop(0.85, "#15101c");
      q2.addColorStop(1, "rgba(21,16,28,0)");
      g.fillStyle = q2;
      g.beginPath();
      g.arc(lx, ly, r, 0, 7);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.ellipse(-10 + lx * 0.5, -12 + ly * 0.5, 9.5, 11, -0.3, 0, 7);
      g.fill();
      g.globalAlpha = 0.85;
      g.beginPath();
      g.arc(12 + lx * 0.5, 12, 4.8, 0, 7);
      g.fill();
      g.globalAlpha = 1;
      if (cl > 0.05) {
        g.fillStyle = this.lid ?? "#fff";
        g.fillRect(-60, -60, 120, 60 - R3 + cl * R3 * 2);
        g.strokeStyle = "#453d4a";
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(-50, -R3 + cl * R3 * 2);
        g.lineTo(50, -R3 + cl * R3 * 2);
        g.stroke();
      }
      g.restore();
      g.restore();
    }
    this.tex.needsUpdate = true;
  }
  touch() {
    const b = this.b, k = this.scale;
    return [[b.bhead, 0, 0.1, 0.02, 0.15 * k], [b.bbody, 0, 0.04, 0, 0.15 * k]];
  }
  head() {
    return this.b.bhead.localToWorld(V3(0, 0.22, 0.03));
  }
  mouthAt(v) {
    return this.b.bhead.localToWorld(v.set(0, 0.03, 0.17));
  }
  enter(n) {
    super.enter(n);
    if (n === "fly") this.bl.start(0.12);
  }
  // ---------- บิน ----------
  /* บินโค้งไปจุดหมาย · ผ่านตัวจิบิ = โค้งออกมาด้านหน้า */
  jump(x, y, z, then) {
    const p = this.pos, h = this.h.pos, d = hypot(x - p.x, y - p.y, z - p.z), dx = x - p.x, dz = z - p.z, k = clamp(((h.x - p.x) * dx + (h.z - p.z) * dz) / (dx * dx + dz * dz + 1e-3), 0, 1), near2 = hypot(p.x + dx * k - h.x, p.z + dz * k - h.z);
    this.enter("fly");
    this.hold = 99;
    this.up = null;
    this.arc = { t: 0, x0: p.x, y0: p.y, z0: p.z, x, y, z, then, T: 0.55 + d * 0.5, h: 0.16 + d * 0.16, b: near2 < 0.5 ? 0.55 : 0 };
    if (hypot(dx, dz) > 0.08) this.tyaw = atan2(dx, dz);
  }
  walkTo(x, z, then, run = false) {
    const d = hypot(x - this.pos.x, z - this.pos.z), r = this.h.room3;
    if (!this.up && !run && d < 0.55 && (!r || !this.h.decor || r.clear(this.pos.x, this.pos.z, x, z, 0.14))) return super.walkTo(x, z, then, false);
    this.then = null;
    this.jump(x, 0, z, () => {
      this.enter("land");
      this.then = then ?? null;
    });
  }
  unperch() {
    if (this.up || this.arc) {
      this.up = null;
      this.arc = null;
      if (!this.held) {
        const [x, z] = this.spot();
        this.jump(x, 0, z, () => this.enter("land"));
      }
    }
  }
  free() {
    const a = this.arc, was = this.busy;
    this.h.life?.clearToys(this.kind);
    this.busy = null;
    this.then = null;
    if (a) a.then = () => {
      if (a.y < 0.05) this.enter("land");
      else a.up?.();
    };
    else if (was && this.state !== "held" && !this.falling) {
      this.enter("sit");
      this.hold = rand(1, 3);
    }
  }
  /* ที่นั่งบนหัว: จิบิ หรือสัตว์ตัวอื่น (this.mount) */
  headAt(v) {
    const m = this.mount;
    return m ? m.b.chead.localToWorld(v.set(0, 0.185, 0.02)) : this.h.b.head.localToWorld(v.set(0, HEAD_Y, 0.02));
  }
  busyHead() {
    const m = this.mount;
    return m ? m.held || m.falling || m.arc || this.h.pets[m.kind] !== m || /^(belly|shake|pounce|bat)$/.test(m.state) : /^(sleep|held|dizzy|hop|spin|cheer)$/.test(this.h.state);
  }
  ride(who = null, then) {
    this.mount = who;
    if (!this.h.decor || this.busyHead()) return this.enter("flap");
    const v = this.headAt(this.hv ??= V3()), up = () => {
      if (this.busyHead()) return this.leave();
      this.up = "head";
      this.stay = rand(9, 16);
      this.enter("land");
      this.then = then ?? (() => this.enter(pick(["sing", "dance", "look"])));
    };
    this.jump(v.x, v.y, v.z, up);
    Object.assign(this.arc, { up, ride: true, b: 0 });
  }
  leave() {
    const [x, z] = this.spot();
    this.up = null;
    this.jump(x, 0, z, () => this.enter("land"));
  }
  perch() {
    const r = this.h.room3, u = r?.on.bird?.userData;
    if (!u?.cat) return this.enter("preen");
    if (this.up === "bird") return this.enter(pick(["sing", "dance"]));
    const s = r.spotOf("bird"), c = pick(u.spots), up = () => {
      this.up = "bird";
      this.at = c;
      if (u.sw) u.push = 0.3;
      this.enter("land");
      this.tyaw = rand(-0.3, 0.3);
      this.then = () => this.enter(pick(["sing", "preen", "sit", "sleep", "dance"]));
    }, go = () => {
      this.jump(s.x + c[0], c[1], s.z + c[2], up);
      this.arc.up = up;
      this.arc.b = 0;
    };
    if (u.via) {
      this.jump(s.x + u.via[0], u.via[1], s.z + u.via[2], () => {
        go();
        this.arc.h = 0.02;
      });
      this.arc.up = go;
    } else go();
  }
  eat(q2, show) {
    show?.();
    const L = this.h.life;
    L.bowl.position.set(q2.x, 0, q2.z);
    const s = this.h.side, r = 0.13 + 0.17 * this.scale;
    this.walkTo(q2.x + s * r, q2.z, () => {
      this.enter("eat");
      this.tyaw = atan2(-s, 0.1);
      this.then = () => {
        L.toy("bowl", 0);
        this.busy = null;
        this.h.emitAt(this.head(), "bird", 3);
        this.enter("sing");
      };
    }, true);
  }
  chirp() {
    this.busy = null;
    this.enter("sing");
  }
  step(dt) {
    const a = this.arc, h = this.h, v = this.hv ??= V3();
    this.glide = a && a.T > 1 ? clamp((a.t - 0.35) * 4, 0, 1) * clamp((0.78 - a.t) * 6, 0, 1) : 0;
    if (a?.ride && a.t < 0.97) {
      this.headAt(v);
      a.x = v.x;
      a.y = v.y;
      a.z = v.z;
    }
    if (this.up === "head") {
      this.pos.copy(this.headAt(v));
      this.tyaw = this.mount ? this.mount.yaw : h.yaw;
      if (this.busyHead() || (this.stay -= dt) < 0) this.leave();
    } else if (this.up === "bird") {
      const u = h.room3.on.bird?.userData;
      if (u?.sw) {
        const s = h.room3.spotOf("bird"), q2 = u.sw.rotation.x;
        this.pos.set(s.x, u.sw.position.y - cos(q2) * u.swing + 0.022, s.z - sin(q2) * u.swing);
        if (this.state === "dance" || u.push < 0.08) u.push = min(0.34, u.push + dt * 0.2);
      }
    }
    if (this.falling) {
      if (this.state !== "fly") this.enter("fly");
      this.vel.y = max(this.vel.y, -0.75);
    }
    super.step(dt);
    if (this.state === "sing" && (this.note = (this.note ?? 0.3) - dt) < 0) {
      this.note = 0.8;
      h.emitAt(this.head(), "dance", 1);
    }
  }
  next() {
    if (this.then) {
      const f = this.then;
      this.then = null;
      return f();
    }
    if (this.busy) return this.busy.loop?.();
    if (!this.h.auto) return this.state === "sit" ? (this.hold = 9, this.st = 0) : this.enter("sit");
    const r = Math.random();
    if (this.up) {
      if (r < 0.22 && this.up !== "head") {
        const [x, z] = this.spot();
        return this.walkTo(x, z);
      }
      this.enter(pick(["sing", "preen", "sit", "look", "dance", "scratch", ...this.up === "head" ? [] : ["sleep"]]));
      if (this.state === "sleep") this.hold = rand(12, 20);
      return;
    }
    if (this.state === "sleep") return this.enter("stretch");
    if (this.state !== "walk" && this.state !== "land") {
      if (r < 0.16) {
        const L = Object.values(this.h.pets).filter((k) => k !== this && /^(sit|loaf|sleep|stand|groom|chew|pant)$/.test(k.state) && !k.up);
        return this.ride(L.length && Math.random() < 0.5 ? pick(L) : null);
      }
      if (r < 0.4) return this.perch();
      if (r < 0.7) {
        const [x, z] = this.spot();
        return this.walkTo(x, z);
      }
      if (r < 0.8) {
        const q2 = this.pos, x = clamp(q2.x + rand(-0.35, 0.35), -1.2, 1.2), z = clamp(q2.z + rand(-0.2, 0.2), 0.1, 0.9);
        return this.walkTo(x, z);
      }
    }
    this.enter(pick(["sit", "sing", "preen", "look", "flap", "scratch", "dance", "stretch", "loaf"]));
    this.tyaw = rand(-0.7, 0.7);
  }
  react() {
    this.mood = "happy";
    this.mt = 1.6;
    this.h.emitAt(this.head(), "bird", 4);
    if (!this.busy && this.state !== "walk" && !this.arc) this.enter(this.state === "sleep" ? "stretch" : pick(["flap", "sing", "dance", "look"]));
    this.h.onMeow?.("bird");
  }
  pose(dt) {
    const p = { ...REST2 };
    (this.P[this.state] ?? P2.sit)(this.st, p, this);
    const c = this.fo.apply(this.bl.apply(p, dt), dt), b = this.b, lx = this.ls[0], ly = this.ls[1];
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    this.root.scale.setScalar(this.scale);
    b.bbody.position.copy(b.bbody.userData.r);
    b.bbody.position.y += c.by;
    b.bbody.rotation.set(c.bp, c.bw, c.br);
    b.bhead.rotation.set(c.hx + ly * 0.3, c.hy + lx * 0.8, c.hr, "YXZ");
    b.bjaw.rotation.x = c.jaw * 0.6;
    b.bcr.rotation.x = -0.45 + c.cr * 0.6;
    b.bt1.rotation.set(c.tx, c.ty * 0.6, 0);
    b.bt2.rotation.set(c.tx * 0.5, c.ty * 0.5, 0);
    const on = c.op > 0.5, a = on ? 1 : 1e-3, f = on ? 1e-3 : 1;
    for (const [k, s] of [["L", 1], ["R", -1]]) {
      b["bf" + k].scale.setScalar(f);
      b["bf" + k].rotation.set(0, s * c.w * 0.2, s * c.w);
      b["bw" + k].scale.setScalar(a * (on ? lerp(0.7, 1, min(1, c.op)) : 1));
      b["bw" + k].rotation.set(c.fp, s * c.fz, s * c.fl);
      b["bh" + k].rotation.set(0, s * c.fz * 0.8, s * c.ft);
    }
    b.blL.rotation.x = c.lu;
    b.blR.rotation.x = c.ru;
  }
};
var PLUME = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aBake; varying vec4 vBake;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBake=aBake;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vBake;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=pow(vBake.gba,vec3(2.2))*mix(vec3(.62,.68,.86),vec3(1.),vBake.r);").replace("#include <opaque_fragment>", "{ float f=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.5); outgoingLight+=(diffuseColor.rgb*.5+vec3(.40,.45,.50))*f*.38*roughness; }\n#include <opaque_fragment>");
};

// src/pets.js
var PET_V = 1;
var PETS = [{ key: "cat", name: "แมว", items: CATS }, { key: "dog", name: "หมา", items: DOGS }, { key: "bird", name: "นก", items: BIRDS }];
var DEFAULT_PETS = { cat: "white", dog: "none", bird: "none" };
var MADE = { dog: Dog, bird: Bird };
var tidyPets = (o) => Object.fromEntries(PETS.map((p) => [p.key, o?.[p.key] === "none" || p.items.some((i) => i.id === o?.[p.key]) ? o[p.key] : DEFAULT_PETS[p.key]]));
var petKit = {
  petAll() {
    return Object.values(this.pets);
  },
  petShow() {
    const on = !!this.decor;
    const n = this.petAll().length, few = this.big ? 0 : n > 2 ? 3 : n > 1 ? 4 : 0;
    this.petBox.cat?.sparse(few || (n > 1 ? 5 : 0));
    this.petBox.dog?.sparse(few);
    for (const k in this.petBox) for (const m of Object.values(this.petBox[k].m)) if (m.castShadow || m.userData.cast) {
      m.userData.cast = true;
      m.castShadow = this.big || n < 2;
    }
    {
      this.dprMax ??= this.dprCap;
      const c = few ? Math.min(this.dprMax, 2) : this.dprMax;
      if (c !== this.dprCap) {
        this.dprCap = this.dpr = c;
        this.tn = null;
        this.resize();
      }
    }
    for (const k in this.petBox) {
      const p = this.petBox[k], v = on && this.pets[k] === p;
      p.root.visible = p.blob.visible = v;
    }
  },
  petAdd(k, p) {
    p.blob = this.blob.clone();
    p.blob.material = this.blob.material.clone();
    this.scene.add(p.root, p.blob);
    this.petBox[k] = p;
  },
  petDrop(k) {
    const p = this.petBox[k];
    if (!p) return;
    p.root.removeFromParent();
    p.blob.removeFromParent();
    p.blob.material.dispose();
    p.tex.dispose();
    p.root.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        o.material.dispose();
        o.skeleton?.dispose();
      }
    });
    delete this.petBox[k];
  },
  /* เปลี่ยนสัตว์เลี้ยง · คืน Promise ที่จบเมื่อขึ้นจอแล้ว · โหลดไม่ได้ = อยู่แบบเดิม สั่งใหม่ได้ · สั่งซ้อนกันใช้คำสั่งล่าสุด */
  setPets(o) {
    this.wake?.();
    const c = this.petCfg = tidyPets({ ...this.petCfg, ...o });
    if (!this.ready) return Promise.resolve();
    return this.petP = (this.petP ?? Promise.resolve()).catch(() => {
    }).then(async () => {
      if (c !== this.petCfg) return;
      this.petWait = true;
      try {
        await this.petPut(c);
      } finally {
        this.petWait = false;
      }
    });
  },
  async petPut(c) {
    const out = (k) => {
      const p = this.pets[k];
      if (!p) return;
      if (this.duo && this.cat === p) this.endScene();
      p.free();
      p.held = null;
      delete this.pets[k];
    };
    {
      const p = this.petBox.cat;
      if (p) {
        if (c.cat === "none") out("cat");
        else {
          if (p.breed !== c.cat) {
            p.dress(CATS.find((i) => i.id === c.cat));
            if (this.pets.cat) this.petPuff(p);
          }
          if (!this.pets.cat) {
            this.pets.cat = p;
            p.enter("sit");
            this.petPuff(p);
          }
        }
      }
    }
    for (const k in MADE) if (c[k] === "none") {
      out(k);
      this.petDrop(k);
    } else if (this.pets[k]?.breed !== c[k]) {
      let g;
      try {
        const r = await fetch(`${this.petUrl ?? "pets/"}${k}-${c[k]}.glb?v=${PET_V}`).catch(() => ({}));
        if (!r.ok) throw new Error("โหลดสัตว์เลี้ยงไม่ได้ เช็คอินเทอร์เน็ตแล้วลองอีกครั้ง");
        const L = new GLTFLoader();
        L.setMeshoptDecoder(MeshoptDecoder);
        g = await L.parseAsync(await r.arrayBuffer(), "");
      } catch (e) {
        this.petShow();
        this.catHat();
        if (c === this.petCfg) this.petCfg = { ...c, [k]: this.pets[k]?.breed ?? "none" };
        throw e;
      }
      if (c !== this.petCfg) return;
      const old = this.pets[k], p = new MADE[k](this, c[k]);
      p.build(g);
      if (this.thinK && this.thinK < 4) p.lite();
      p.dress(PETS.find((i) => i.key === k).items.find((i) => i.id === c[k]));
      if (old) {
        p.pos.copy(old.pos);
        p.pos.y = 0;
        p.yaw = p.tyaw = old.yaw;
      }
      out(k);
      this.petDrop(k);
      this.petAdd(k, p);
      p.root.visible = p.blob.visible = false;
      if (!this.sync) {
        await Promise.race([this.renderer.compileAsync(p.root, this.cam, this.scene), new Promise((r) => setTimeout(r, 3e3))]);
        if (c !== this.petCfg) {
          this.petDrop(k);
          return;
        }
      }
      if (!this.sync) await new Promise((ok) => {
        (this.jobs ??= []).unshift(() => this.warmDraw([p.root, p.blob]), ok);
        this.warmed = false;
        this.wake?.();
      });
      this.pets[k] = p;
      this.petSpot(p);
      p.enter("sit");
      this.petPuff(p);
    }
    this.petShow();
    this.catHat();
    this.wake?.();
  },
  /* ตัวใหม่ลงที่ว่างใกล้จุดเดิม ไม่ไปโผล่หลังของในซอก */
  petSpot(p) {
    const r = this.room3;
    if (!r) return;
    const w = Math.max(this.bound[1] + 0.35, r.half - 0.35), q2 = r.nook(p.pos.x, p.pos.z, 0.2, [-w, w], [0, this.zr[1] + 0.4]);
    if (!q2) return;
    const o = r.route({ x: this.pos.x + (q2.x > this.pos.x ? 0.4 : -0.4), z: 0.55 }, q2.x, q2.z, 0.175, [-w, w], [this.zr[0] - 0.3, this.zr[1] + 0.55]), e = o.jump ?? [q2.x, q2.z];
    p.pos.x = e[0];
    p.pos.z = e[1];
  },
  petPuff(p) {
    if (this.decor && !this.sync) {
      p.root.position.copy(p.pos);
      p.root.updateMatrixWorld(true);
      this.emitAt(p.head(), "wear", 4);
    }
  },
  petStep(dt, look) {
    const L = this.petAll();
    for (const p of L) {
      p.lookAt = look(p);
      p.step(dt);
      if (this.auto && !p.up && !p.arc && !p.held && !p.falling && !p.busy && !p.then && p.state !== "walk" && p.veil(p.pos.x)) {
        if ((p.vt = (p.vt || 0) + dt) > 1.5) {
          p.vt = 0;
          p.walkTo(...p.spot());
        }
      } else p.vt = 0;
    }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j];
      if ([a, b].some((p) => p.up || p.arc || p.held || p.falling)) continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = hypot(dx, dz), R3 = 0.46;
      if (d >= R3) continue;
      const k = (R3 - d) * Math.min(1, dt * 4), w = !a.busy === !b.busy ? 0.5 : a.busy ? 0 : 1, x = d > 0.01 ? dx / d : 1, z = d > 0.01 ? dz / d : 0;
      a.pos.x -= x * k * w;
      a.pos.z -= z * k * w;
      b.pos.x += x * k * (1 - w);
      b.pos.z += z * k * (1 - w);
    }
  }
};

// src/room.js
import * as THREE10 from "three";
import { RoundedBoxGeometry as RoundedBoxGeometry2 } from "three/addons/geometries/RoundedBoxGeometry.js";

// src/views.js
import * as THREE9 from "three";
var canvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
};
var tex = (c) => {
  const t = new THREE9.CanvasTexture(c);
  t.colorSpace = THREE9.SRGBColorSpace;
  return t;
};
var R2 = (i) => abs(sin(i * 127.1 + 3.7) * 43758.5) % 1;
var puffs = (g) => (x, y, s, a, col) => {
  for (const [i, j, r] of [[-52, 4, 30], [-20, -14, 42], [22, -8, 38], [56, 6, 26], [0, 12, 34]]) {
    const G = g.createRadialGradient(x + i * s, y + (j - 8) * s, r * s * 0.2, x + i * s, y + j * s, r * s);
    G.addColorStop(0, `rgba(${col},${a})`);
    G.addColorStop(0.72, `rgba(${col},${a * 0.92})`);
    G.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = G;
    g.beginPath();
    g.arc(x + i * s, y + j * s, r * s, 0, 7);
    g.fill();
  }
};
var FORE = {
  garden(g, n) {
    const G = n ? [["120,165,190"], ["88,140,160"], ["66,118,140"]] : [["190,226,190"], ["152,208,164"], ["124,190,146"]];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
      const x = i * 66 + r % 2 * 30 - 10, y = 415 + r * 48 + i * 5 % 3 * 9, R3 = 56 - r * 3, q2 = g.createRadialGradient(x - 14, y - 22, 6, x, y, R3);
      q2.addColorStop(0, `rgba(${n ? "165,205,215" : "218,242,206"},1)`);
      q2.addColorStop(0.85, `rgba(${G[r][0]},1)`);
      q2.addColorStop(1, `rgba(${G[r][0]},0)`);
      g.fillStyle = q2;
      g.beginPath();
      g.arc(x, y, R3, 0, 7);
      g.fill();
    }
    for (const [x, y, s] of [[70, 440, 1.1], [190, 470, 0.9], [330, 445, 1.15], [440, 480, 0.95], [262, 500, 0.8]]) {
      g.fillStyle = n ? "#d6e4fa" : "#fff";
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * 6.283;
        g.beginPath();
        g.arc(x + cos(a) * 11 * s, y + sin(a) * 11 * s, 8 * s, 0, 7);
        g.fill();
      }
      g.fillStyle = "#ffd76b";
      g.beginPath();
      g.arc(x, y, 7 * s, 0, 7);
      g.fill();
    }
  },
  sea(g, n) {
    const q2 = g.createLinearGradient(0, 330, 0, 520);
    (n ? ["#2d5a96", "#3f79b4", "#6ba4cf"] : ["#58b4ea", "#7fd3ee", "#c3f1ee"]).forEach((x, i) => q2.addColorStop(i / 2, x));
    g.fillStyle = q2;
    g.fillRect(0, 330, 512, 190);
    g.fillStyle = n ? "rgba(255,244,205,.30)" : "rgba(255,255,255,.55)";
    for (let i = 0; i < 26; i++) {
      const y = 338 + i * 4.2, w = (6 + i * 2.2) * (0.5 + R2(i));
      g.beginPath();
      g.ellipse(370 + (R2(i + 40) - 0.5) * (30 + i * 5), y, w, 1.5 + i * 0.05, 0, 0, 7);
      g.fill();
    }
    g.lineCap = "round";
    for (let r = 0; r < 4; r++) {
      g.strokeStyle = `rgba(255,255,255,${n ? 0.22 : 0.55})`;
      g.lineWidth = 3 + r;
      g.beginPath();
      for (let x = -10; x <= 520; x += 8) g.lineTo(x, 362 + r * 27 + sin(x * 0.035 + r * 1.9) * (3 + r));
      g.stroke();
    }
    g.save();
    g.translate(150, 352);
    g.fillStyle = n ? "#c4d4ee" : "#fff";
    g.beginPath();
    g.moveTo(4, -76);
    g.quadraticCurveTo(48, -40, 44, -8);
    g.lineTo(4, -8);
    g.fill();
    g.fillStyle = n ? "#d49bb0" : "#ffb7c5";
    g.beginPath();
    g.moveTo(-4, -64);
    g.quadraticCurveTo(-34, -34, -32, -8);
    g.lineTo(-4, -8);
    g.fill();
    g.fillStyle = n ? "#9b7a68" : "#d9a878";
    g.beginPath();
    g.moveTo(-46, -3);
    g.lineTo(56, -3);
    g.quadraticCurveTo(44, 22, 24, 22);
    g.lineTo(-24, 22);
    g.quadraticCurveTo(-42, 18, -46, -3);
    g.fill();
    g.restore();
    const s = g.createLinearGradient(0, 462, 0, 520);
    s.addColorStop(0, n ? "#a9a5b8" : "#fff0d0");
    s.addColorStop(1, n ? "#8b88a3" : "#f7dcae");
    g.fillStyle = s;
    g.beginPath();
    g.moveTo(0, 520);
    for (let x = 0; x <= 512; x += 8) g.lineTo(x, 474 + sin(x * 0.018 + 1) * 11);
    g.lineTo(512, 520);
    g.fill();
    g.fillStyle = n ? "#d9b3c4" : "#ffb0bf";
    for (const [x, y, r] of [[96, 498, 13], [420, 500, 11]]) {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = i * PI / 5, d = i & 1 ? r * 0.5 : r;
        g.lineTo(x + sin(a) * d, y - cos(a) * d * 0.8);
      }
      g.closePath();
      g.lineJoin = "round";
      g.lineWidth = 4;
      g.strokeStyle = g.fillStyle;
      g.stroke();
      g.fill();
    }
  },
  mountain(g, n) {
    const m = (x, y, w, h, a, b, snow) => {
      const q3 = g.createLinearGradient(0, y - h, 0, y);
      q3.addColorStop(0, a);
      q3.addColorStop(1, b);
      g.fillStyle = q3;
      g.beginPath();
      g.moveTo(x - w, y);
      g.bezierCurveTo(x - w * 0.45, y - h * 0.35, x - w * 0.25, y - h, x, y - h);
      g.bezierCurveTo(x + w * 0.25, y - h, x + w * 0.45, y - h * 0.35, x + w, y);
      g.fill();
      if (snow) {
        g.save();
        g.clip();
        g.fillStyle = n ? "#dce7fb" : "#fff";
        g.beginPath();
        g.moveTo(x - w, y - h * 1.1);
        g.lineTo(x + w, y - h * 1.1);
        g.lineTo(x + w * 0.34, y - h * 0.6);
        for (let i = 0; i <= 8; i++) g.quadraticCurveTo(x + w * (0.32 - i * 0.08), y - h * (0.44 + 0.1 * R2(i)), x + w * (0.28 - i * 0.08), y - h * 0.62);
        g.lineTo(x - w, y - h);
        g.fill();
        g.restore();
      }
    };
    m(90, 440, 190, 150, ...n ? ["#5d7fb2", "#86a6cf"] : ["#a9c9f0", "#d3e6fa"]);
    m(440, 440, 200, 130, ...n ? ["#587aad", "#86a6cf"] : ["#a1c4ee", "#d3e6fa"]);
    m(262, 446, 260, 235, ...n ? ["#3f5f98", "#7596c6"] : ["#7fa9e2", "#bcd7f6"], 1);
    const q2 = g.createLinearGradient(0, 436, 0, 520);
    q2.addColorStop(0, n ? "#6f9acb" : "#d8efff");
    q2.addColorStop(1, n ? "#3f6ba6" : "#9ed3f6");
    g.fillStyle = q2;
    g.fillRect(0, 436, 512, 84);
    for (let i = 0; i < 20; i++) {
      const x = i * 28 - 6 + R2(i) * 10, h = 34 + R2(i + 9) * 30, y = 452;
      g.fillStyle = n ? ["#2f5a72", "#38697e"][i % 2] : ["#74b591", "#8cc9a0"][i % 2];
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(x, y - h + k * h * 0.24);
        g.quadraticCurveTo(x + 6 + k * 4, y - h * 0.55 + k * h * 0.24, x + 11 + k * 3, y - h * 0.46 + k * h * 0.24);
        g.lineTo(x - 11 - k * 3, y - h * 0.46 + k * h * 0.24);
        g.quadraticCurveTo(x - 6 - k * 4, y - h * 0.55 + k * h * 0.24, x, y - h + k * h * 0.24);
        g.fill();
      }
    }
    g.fillStyle = "rgba(255,255,255,.35)";
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.ellipse(R2(i + 60) * 512, 468 + i * 5, 22 + R2(i) * 24, 1.6, 0, 0, 7);
      g.fill();
    }
  },
  city(g, n) {
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
      const w = 46 + R2(i + r * 20) * 26, h = (230 - r * 58) * (0.55 + 0.5 * R2(i * 3 + r * 7 + 1)), x = i * 62 - 20 + r * 19, y = 520 - h;
      g.fillStyle = (n ? [["#4a6ca3", "#53759f"], ["#3c5a8f", "#46649a"], ["#2f4a7c", "#385587"]] : [["#c9dcf6", "#d8d3f4"], ["#b4d0f3", "#ffd3dc"], ["#a3d3cf", "#ffe3ae"]])[r][i % 2];
      g.beginPath();
      g.roundRect(x, y, w, h + 30, [14, 14, 0, 0]);
      g.fill();
      if (i % 3 === 0) {
        g.beginPath();
        g.arc(x + w / 2, y + 3, w * 0.32, PI, 0);
        g.fill();
      }
      for (let a = 0; a < 3; a++) for (let b = 0; b < h / 26 - 1; b++) {
        const on = R2(a * 5 + b * 11 + i * 17 + r * 31) > (n ? 0.42 : 0.25);
        g.fillStyle = n ? on ? "#ffe7a3" : "rgba(20,40,84,.35)" : on ? "rgba(255,255,255,.82)" : "rgba(255,255,255,.35)";
        g.beginPath();
        g.roundRect(x + 8 + a * (w - 16) / 3, y + 14 + b * 26, (w - 16) / 3 - 5, 13, 3.5);
        g.fill();
      }
    }
  },
  space(g) {
    const pl = (x, y, r, a, b, ring) => {
      const q3 = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
      q3.addColorStop(0, a);
      q3.addColorStop(1, b);
      if (ring) {
        g.save();
        g.translate(x, y);
        g.rotate(-0.35);
        g.strokeStyle = "rgba(255,226,176,.85)";
        g.lineWidth = r * 0.16;
        g.beginPath();
        g.ellipse(0, 0, r * 1.75, r * 0.46, 0, PI, 2 * PI);
        g.stroke();
        g.restore();
      }
      g.fillStyle = q3;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      if (ring) {
        g.save();
        g.translate(x, y);
        g.rotate(-0.35);
        g.strokeStyle = "rgba(255,236,200,.95)";
        g.lineWidth = r * 0.16;
        g.beginPath();
        g.ellipse(0, 0, r * 1.75, r * 0.46, 0, 0, PI);
        g.stroke();
        g.restore();
      }
    };
    pl(150, 190, 66, "#ffe3ee", "#f094bd", 1);
    pl(400, 330, 34, "#d9fff4", "#62c9bd");
    pl(330, 90, 17, "#fff6d8", "#f5bd62");
    const q2 = g.createRadialGradient(256, 800, 260, 256, 800, 400);
    q2.addColorStop(0, "#a9d8ff");
    q2.addColorStop(0.86, "#6fa9ef");
    q2.addColorStop(1, "rgba(111,169,239,0)");
    g.fillStyle = q2;
    g.fillRect(0, 380, 512, 140);
    g.fillStyle = "rgba(255,255,255,.6)";
    for (const [x, y, w] of [[150, 470, 50], [250, 452, 34], [350, 480, 60], [230, 500, 40]]) {
      g.beginPath();
      g.ellipse(x, y, w, 8, 0, 0, 7);
      g.fill();
    }
    g.save();
    g.translate(262, 262);
    g.rotate(0.5);
    g.fillStyle = "#fff";
    g.beginPath();
    g.moveTo(0, -44);
    g.bezierCurveTo(24, -22, 20, 16, 13, 28);
    g.lineTo(-13, 28);
    g.bezierCurveTo(-20, 16, -24, -22, 0, -44);
    g.fill();
    g.fillStyle = "#ff9fae";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 14, 6);
      g.quadraticCurveTo(s * 32, 20, s * 27, 38);
      g.lineTo(s * 12, 26);
      g.fill();
    }
    g.fillStyle = "#7dbdfc";
    g.beginPath();
    g.arc(0, -9, 8, 0, 7);
    g.fill();
    g.fillStyle = "#ffd35c";
    g.beginPath();
    g.moveTo(-8, 30);
    g.quadraticCurveTo(0, 62, 8, 30);
    g.fill();
    g.restore();
  }
};
function viewTex(id, n) {
  const [c, g] = canvas(512, 520), sp = id === "space", q2 = g.createLinearGradient(0, 0, 0, 520);
  (sp ? ["#1b1f4f", "#3b3a86", "#7a6cc0"] : n ? ["#1d3f7a", "#4677b8", "#a9c8ee"] : ["#7fc0ff", "#bfe1ff", "#f4faff"]).forEach((x, i) => q2.addColorStop(i / 2, x));
  g.fillStyle = q2;
  g.fillRect(0, 0, 512, 520);
  const puff = puffs(g);
  if (n || sp) {
    g.fillStyle = "#fff";
    for (let i = 0; i < (sp ? 90 : 44); i++) {
      g.globalAlpha = 0.35 + i % 5 * 0.13;
      g.beginPath();
      g.arc(abs(sin(i * 12.99) * 4375.5) % 512, abs(sin(i * 78.2) * 4375.5) % (sp ? 480 : 330), 1.2 + i % 3 * 0.8, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  if (!sp) {
    if (n) {
      const m = g.createRadialGradient(350, 130, 20, 350, 130, 110);
      m.addColorStop(0, "rgba(255,244,205,.7)");
      m.addColorStop(1, "rgba(255,244,205,0)");
      g.fillStyle = m;
      g.fillRect(200, 0, 312, 300);
      g.fillStyle = "#fff6da";
      g.beginPath();
      g.arc(350, 130, 40, 0, 7);
      g.fill();
      puff(150, 260, 1.1, 0.35, "215,230,255");
    } else {
      const m = g.createRadialGradient(380, 90, 10, 380, 90, 210);
      m.addColorStop(0, "rgba(255,252,232,.95)");
      m.addColorStop(1, "rgba(255,252,232,0)");
      g.fillStyle = m;
      g.fillRect(0, 0, 512, 400);
      puff(140, 190, 1.35, 0.96, "255,255,255");
      puff(390, 270, 1.6, 0.94, "255,255,255");
      puff(230, 310, 1, 0.8, "255,255,255");
    }
  }
  (FORE[id] || FORE.garden)(g, n);
  return tex(c);
}
function wallTex(id) {
  const S = 512, [c, g] = canvas(S, S);
  g.fillStyle = "#fff";
  g.fillRect(0, 0, S, S);
  const d = "#e3ebf8", two2 = (f) => {
    for (const [x, y] of [[128, 128], [384, 384]]) {
      g.save();
      g.translate(x, y);
      f();
      g.restore();
    }
  };
  g.fillStyle = d;
  if (id === "stripe") for (let i = 0; i < 4; i++) {
    g.fillRect(i * 128, 0, 62, S);
    g.fillRect(i * 128 + 74, 0, 5, S);
  }
  if (id === "dot") for (const [x, y] of [[64, 64], [192, 192], [320, 64], [448, 192], [64, 320], [192, 448], [320, 320], [448, 448]]) {
    g.beginPath();
    g.arc(x, y, 21, 0, 7);
    g.fill();
  }
  if (id === "star") {
    const st = (x, y, r, a) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const b = i * PI / 5, q2 = i & 1 ? r * 0.55 : r;
        g.lineTo(sin(b) * q2, -cos(b) * q2);
      }
      g.closePath();
      g.lineJoin = "round";
      g.lineWidth = r * 0.3;
      g.strokeStyle = d;
      g.stroke();
      g.fill();
      g.restore();
    };
    st(128, 128, 44, 0.15);
    st(384, 384, 44, -0.2);
    st(384, 120, 20, 0.3);
    st(120, 390, 20, 0);
    for (const [x, y] of [[256, 40], [40, 256], [256, 256], [470, 250], [250, 470]]) {
      g.beginPath();
      g.arc(x, y, 8, 0, 7);
      g.fill();
    }
  }
  if (id === "flower") two2(() => {
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3;
      g.beginPath();
      g.arc(cos(a) * 32, sin(a) * 32, 22, 0, 7);
      g.fill();
    }
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(0, 0, 15, 0, 7);
    g.fill();
    g.fillStyle = d;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(s * 118, s * 60, 26, 11, s * 0.7, 0, 7);
      g.fill();
    }
  });
  if (id === "cloud") two2(() => {
    for (const [x, y, r] of [[-44, 12, 25], [-14, -8, 34], [26, 0, 28], [54, 15, 20], [5, 18, 27]]) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
  });
  if (id === "check") {
    g.globalAlpha = 0.7;
    for (let i = 0; i < 4; i++) {
      g.fillRect(i * 128, 0, 64, S);
      g.fillRect(0, i * 128, S, 64);
    }
  }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE9.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function floorTex(id) {
  const S = 512, [c, g] = canvas(S, S);
  g.fillStyle = "#fff";
  g.fillRect(0, 0, S, S);
  const line = "rgba(70,72,110,.16)", plank = (x, y, w, h, k, v) => {
    const a = 236 + R2(k) * 19 | 0;
    g.fillStyle = `rgb(${a},${a - 3},${a - 7})`;
    g.beginPath();
    g.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 6);
    g.fill();
    g.strokeStyle = "rgba(120,96,80,.075)";
    g.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      const q2 = 0.2 + i * 0.28 + R2(k + i) * 0.1;
      if (v) {
        g.moveTo(x + w * q2, y + 8);
        g.quadraticCurveTo(x + w * (q2 + 0.06), y + h / 2, x + w * q2, y + h - 8);
      } else {
        g.moveTo(x + 8, y + h * q2);
        g.quadraticCurveTo(x + w / 2, y + h * (q2 + 0.08), x + w - 8, y + h * q2);
      }
      g.stroke();
    }
  };
  if (id === "wood") {
    g.fillStyle = "#c9bfb8";
    g.fillRect(0, 0, S, S);
    for (let r = 0; r < 4; r++) for (let i = -1; i < 2; i++) plank(i * 342 + r * 171 % 342 * (r % 2 ? 1 : 0.5), r * 128, 342, 128, r * 9 + (i + 3) % 3 * 0 + r);
  }
  if (id === "herring") {
    g.fillStyle = "#c9bfb8";
    g.fillRect(0, 0, S, S);
    const w = 64, l = 256;
    for (let a = -4; a < 10; a++) for (let b = -3; b < 5; b++) {
      const x = a * w + b * l, y = a * w - b * 0;
      plank(x, y - b * l, l, w, (a & 7) * 3 + 1);
      plank(x + l, y - b * l - l + w, w, l, (a & 7) * 5 + 2, 1);
    }
  }
  if (id === "tile") {
    g.fillStyle = "rgba(120,140,190,.17)";
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2) g.fillRect(a * 128, b * 128, 128, 128);
    g.strokeStyle = "rgba(255,255,255,.95)";
    g.lineWidth = 6;
    for (let i = 0; i <= 4; i++) {
      g.beginPath();
      g.moveTo(i * 128, 0);
      g.lineTo(i * 128, S);
      g.moveTo(0, i * 128);
      g.lineTo(S, i * 128);
      g.stroke();
    }
  }
  if (id === "grass") {
    for (let i = 0; i < 1500; i++) {
      const x = R2(i) * S, y = R2(i + 7e3) * S, h = 10 + R2(i + 300) * 13;
      g.strokeStyle = i % 3 ? "rgba(60,120,80,.17)" : "rgba(255,255,255,.7)";
      g.lineWidth = 3.4;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 2, y - h * 0.6, x + (R2(i + 5) - 0.5) * 14, y - h);
      g.stroke();
    }
  }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE9.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function picTex(kind) {
  const [c, g] = canvas(192, 192), bg = (a, b) => {
    const q2 = g.createLinearGradient(0, 0, 0, 192);
    q2.addColorStop(0, a);
    q2.addColorStop(1, b);
    g.fillStyle = q2;
    g.fillRect(0, 0, 192, 192);
  }, dot = (x, y, r, f, ry = r) => {
    g.fillStyle = f;
    g.beginPath();
    g.ellipse(x, y, r, ry, 0, 0, 7);
    g.fill();
  }, smile = (x, y, s, col = "#5b5566") => {
    g.strokeStyle = col;
    g.lineWidth = 4 * s;
    g.lineCap = "round";
    for (const e of [-1, 1]) {
      g.beginPath();
      g.arc(x + e * 17 * s, y, 7 * s, 1.1 * PI, 1.9 * PI);
      g.stroke();
      dot(x + e * 27 * s, y + 13 * s, 7 * s, "rgba(255,140,150,.6)", 4.5 * s);
    }
    g.beginPath();
    g.arc(x, y + 9 * s, 5 * s, 0.1 * PI, 0.9 * PI);
    g.stroke();
  };
  const cat = (x, y, s) => {
    g.fillStyle = "#fff";
    for (const e of [-1, 1]) {
      g.beginPath();
      g.moveTo(x + e * 46 * s, y - 8 * s);
      g.lineTo(x + e * 42 * s, y - 58 * s);
      g.lineTo(x + e * 8 * s, y - 36 * s);
      g.fill();
    }
    dot(x, y, 52 * s, "#fff", 43 * s);
    smile(x, y, s * 1.1);
  };
  if (kind === "cat") {
    bg("#bfe0ff", "#e9f5ff");
    cat(96, 116, 1.15);
  }
  if (kind === "us") {
    bg("#ffe3ea", "#fff6f0");
    dot(70, 98, 36, "#fff3ea");
    g.fillStyle = "#e8eefb";
    g.beginPath();
    g.arc(70, 88, 42, PI * 0.95, PI * 2.05);
    g.quadraticCurveTo(88, 74, 78, 92);
    g.quadraticCurveTo(66, 74, 54, 92);
    g.quadraticCurveTo(44, 78, 30, 96);
    g.fill();
    smile(70, 106, 0.75);
    dot(70, 176, 46, "#f1f5fd", 44);
    cat(136, 134, 0.62);
  }
  if (kind === "cloud") {
    bg("#8cc6ff", "#dff0ff");
    puffs(g)(96, 112, 1.1, 1, "255,255,255");
    smile(96, 108, 0.9, "#33588a");
  }
  if (kind === "heart") {
    bg("#fff7df", "#fffdf6");
    g.fillStyle = "#ff9fae";
    g.beginPath();
    g.moveTo(96, 150);
    g.bezierCurveTo(10, 90, 44, 34, 96, 74);
    g.bezierCurveTo(148, 34, 182, 90, 96, 150);
    g.fill();
  }
  if (kind === "paint") {
    bg("#cfe9ff", "#fdfdff");
    dot(150, 40, 20, "#ffe08a");
    for (let i = 0; i < 6; i++) dot(i * 40, 172, 38, ["#b5dfb0", "#9ed3a2"][i % 2], 40);
    cat(88, 124, 0.8);
    for (const [x, y] of [[30, 150], [150, 146], [172, 166]]) {
      for (let i = 0; i < 6; i++) dot(x + cos(i * 1.05) * 8, y + sin(i * 1.05) * 8, 5.5, "#fff");
      dot(x, y, 5, "#ffd76b");
    }
  }
  return tex(c);
}

// src/room.js
var ZB = -1.6;
var WX = -0.4;
var WW = 1.36;
var SILL = 1.02;
var SPRING = 1.72;
var WR = WW / 2;
var ZF = ZB + 0.11;
var FURN2 = ["bed", "desk", "plant", "lamp", "rug", "shelf", "deco", "side", "hobby", "pet", "dog", "bird", "season", "seasonwall"];
var ZOO = /* @__PURE__ */ new Set(["pet", "dog", "bird"]);
var ORDER = ["side", "hobby", "lamp", "plant", "pet", "dog", "bird", "season"];
var ROAM = /^(side|hobby|lamp|plant|pet|dog|bird|season|gift:.*|news:.*)$/;
var rank = (k) => {
  const i = ORDER.indexOf(k);
  return i < 0 ? 9 : i;
};
var COLORED = { rug: "rugColor", bed: "bedColor", chair: "chairColor", pet: "petColor", dog: "dogColor", bird: "birdColor" };
var Room = class {
  constructor(lights, cfg = {}) {
    const g = this.g = new THREE10.Group(), std = (o) => new THREE10.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.85, sheen: 0.5, sheenRoughness: 0.6, sheenColor: "#ffffff", ...o }), two2 = { side: 2, shadowSide: THREE10.BackSide };
    const M = this.M = { matte: std({}), gloss: std({ roughness: 0.5, clearcoat: 0.18, clearcoatRoughness: 0.5 }), leaf: std({ roughness: 0.7, ...two2 }), glow: new THREE10.MeshBasicMaterial({ vertexColors: true }), curtain: std({ ...two2, transparent: true, opacity: 0.8, forceSinglePass: true }) };
    const fur = () => {
      const m = new THREE10.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, depthWrite: true });
      m.onBeforeCompile = FUR2;
      return m;
    };
    M.fur = fur();
    this.A = {};
    for (const k in COLORED) {
      const a = this.A[k] = { matte: std({}), fur: fur() };
      a.fur.color = a.matte.color;
    }
    this.shade = new THREE10.MeshPhysicalMaterial({ color: "#fff3da", emissive: "#ffc877", emissiveIntensity: 0.25, roughness: 0.8, sheen: 0.5 });
    this.glassM = new THREE10.MeshPhysicalMaterial({ color: "#e6f4ff", transparent: true, opacity: 0.26, roughness: 0.06, clearcoat: 1, depthWrite: false });
    this.bulbM = ["#ffe6a0", "#ffc9d6", "#bfe4ff"].map((c2) => new THREE10.MeshBasicMaterial({ color: c2 }));
    this.wallM = std({ map: new THREE10.Texture() });
    this.floorM = std({ map: new THREE10.Texture() });
    this.T = {};
    this.floor = new THREE10.Mesh(this.mapBox(5, 0.3, 3.5, 0.14, 4, [0, -0.15, 0.1], "xz"), this.floorM);
    this.floor.receiveShadow = true;
    g.add(this.floor);
    this.wall = new THREE10.Group();
    this.wallMain = new THREE10.Mesh(this.mapBox(5, 3.6, 0.2, 0.099, 8, [0, 1.62, ZB], "xy"), this.wallM);
    this.wallMain.receiveShadow = true;
    this.wall.add(this.wallMain);
    g.add(this.wall);
    {
      const k = new Kit(), fr = 0.062;
      k.add("gloss", new THREE10.TorusGeometry(WR + fr * 0.6, fr, 14, 48, PI), C.white, [WX, SPRING, ZF]);
      for (const s of [-1, 1]) k.add("gloss", cap(fr, SPRING - SILL), C.white, [WX + s * (WR + fr * 0.6), (SPRING + SILL) / 2, ZF]);
      k.add("gloss", box(WW + 0.42, 0.12, 0.3, 0.058), C.white, [WX, SILL - 0.07, ZF + 0.09]);
      this.win = k.into(new THREE10.Group(), M);
      const u = new Kit();
      for (const s of [-1, 1]) {
        const cu = new THREE10.PlaneGeometry(0.4, 1.72, 60, 20), P4 = cu.attributes.position;
        for (let i = 0; i < P4.count; i++) {
          const x = P4.getX(i), y = P4.getY(i), pinch = 1 - 0.42 * Math.exp(-(((y + 0.22) / 0.3) ** 2));
          P4.setXYZ(i, (x - s * 0.16) * pinch + s * 0.16, y, sin(x * 44 + y * 0.8) * 0.034 * pinch + 0.02);
        }
        cu.computeVertexNormals();
        u.add("curtain", cu, "#ffffff", [WX + s * (WR + 0.1), 1.72, ZF + 0.1]);
        u.add("matte", sph(0.05), C.sky2, [WX + s * (WR + 0.2), 1.5, ZF + 0.16], [0, 0, 0], [1.5, 0.8, 0.9]);
      }
      u.add("gloss", tube([[WX - WR - 0.36, 2.6, ZF + 0.11], [WX + WR + 0.36, 2.6, ZF + 0.11]], 0.03), C.cream);
      for (const s of [-1, 1]) u.add("gloss", sph(0.062), C.cream, [WX + s * (WR + 0.38), 2.6, ZF + 0.11]);
      this.curt = u.into(new THREE10.Group(), M);
      const glass = new THREE10.Shape();
      glass.moveTo(-WR, SILL - SPRING);
      glass.lineTo(-WR, 0);
      glass.absarc(0, 0, WR, PI, 0, true);
      glass.lineTo(WR, SILL - SPRING);
      const gg = new THREE10.ShapeGeometry(glass, 48), P3 = gg.attributes.position, uv = gg.attributes.uv, H3 = WR + SPRING - SILL;
      for (let i = 0; i < P3.count; i++) uv.setXY(i, (P3.getX(i) + WR) / WW, (P3.getY(i) - (SILL - SPRING)) / H3);
      this.glassG = gg;
      this.day = new THREE10.Mesh(gg, new THREE10.MeshBasicMaterial({ map: new THREE10.Texture() }));
      this.nite = new THREE10.Mesh(gg, new THREE10.MeshBasicMaterial({ map: new THREE10.Texture(), transparent: true, opacity: 0 }));
      this.day.position.set(WX, SPRING, ZF - 3e-3);
      this.nite.position.set(WX, SPRING, ZF);
      this.win.add(this.day, this.nite);
      this.win.add(this.curt);
      this.wall.add(this.win);
    }
    this.trims = {};
    this.bushes = [[-0.22, -1.14, 0.85], [0.86, -1.02, 0.95]].map(([x, z, s], i) => {
      const k = new Kit();
      bush(k, 0, 0, s);
      if (i) {
        daisy(k, -0.06, 0.3, 0.26, 1, 0.1);
        daisy(k, 0.16, 0.2, 0.22, 0.8, 0.3);
        daisy(k, -0.2, 0.16, 0.28, 0.75, -0.2);
      }
      const o = k.into(new THREE10.Group(), M);
      o.userData = { dx: x, z, r: 0.34 * s };
      g.add(o);
      this.blob(o, 0, 0, 1, 0.75);
      return o;
    });
    this.lamp = lights[0];
    this.sg = lights[1];
    this.lampA = new THREE10.Object3D();
    this.sgA = new THREE10.Object3D();
    this.halo = this.glowSprite("#ffd99a", 1.7);
    this.halo2 = this.glowSprite("#ffe6a8", 1.1);
    this.cv = document.createElement("canvas");
    this.cv.width = 384;
    this.cv.height = 224;
    this.x = this.cv.getContext("2d");
    this.tx = new THREE10.CanvasTexture(this.cv);
    this.tx.colorSpace = THREE10.SRGBColorSpace;
    this.scr = new THREE10.Mesh(new THREE10.PlaneGeometry(0.78, 0.46), new THREE10.MeshBasicMaterial({ map: this.tx, transparent: true }));
    this.scr.rotation.y = -PI / 2;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const q2 = c.getContext("2d"), im = q2.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const u = x / 127 * 2 - 1, v = y / 127, i = (y * 128 + x) * 4;
      im.data[i] = 255;
      im.data[i + 1] = 250;
      im.data[i + 2] = 232;
      im.data[i + 3] = 255 * (1 - ss(0.35, 1, abs(u))) * ss(0, 0.22, v) * (1 - ss(0.35, 1, v)) * 0.62;
    }
    q2.putImageData(im, 0, 0);
    const bt = new THREE10.CanvasTexture(c);
    this.beam = new THREE10.Mesh(new THREE10.PlaneGeometry(1.7, 2.3), new THREE10.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, blending: THREE10.AdditiveBlending, opacity: 0.5 }));
    this.beam.position.set(0.12, 1.02, -0.5);
    this.beam.rotation.set(-0.72, 0.1, 0.2);
    this.beam.renderOrder = 4;
    g.add(this.beam);
    const N = 26, pa = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) pa.set([i * 0.618 % 1 * 4.2 - 2.1, i * 0.377 % 1 * 2.4 + 0.2, i * 0.713 % 1 * 1.6 - 1], i * 3);
    this.p0 = pa.slice();
    this.dust = new THREE10.Points(new THREE10.BufferGeometry().setAttribute("position", new THREE10.BufferAttribute(pa, 3)), new THREE10.PointsMaterial({ map: this.dot(), size: 0.06, transparent: true, depthWrite: false, blending: THREE10.AdditiveBlending, color: "#fff8e4", opacity: 0.75 }));
    this.dust.frustumCulled = false;
    this.dust.renderOrder = 4;
    g.add(this.dust);
    {
      const [cc, r] = [document.createElement("canvas"), 128];
      cc.width = cc.height = r;
      const h = cc.getContext("2d");
      h.fillStyle = "rgba(255,255,255,.28)";
      h.strokeStyle = "#fff";
      h.lineWidth = 7;
      h.beginPath();
      h.roundRect(8, 8, 112, 112, 34);
      h.fill();
      h.setLineDash([17, 11]);
      h.stroke();
      this.ring = new THREE10.Mesh(new THREE10.PlaneGeometry(1, 1), new THREE10.MeshBasicMaterial({ map: new THREE10.CanvasTexture(cc), transparent: true, depthWrite: false, opacity: 0 }));
      this.ring.renderOrder = 3;
      g.add(this.ring);
    }
    this.cache = {};
    this.on = {};
    this.pops = [];
    this.half = 2.45;
    this.wide = false;
    this.cfg = {};
    this.anims = [];
    this.set(cfg, true);
    this.screen(0, false);
    this.layout(2.45, false);
  }
  mapBox(w, h, d, r, n, p, ax) {
    const q2 = new RoundedBoxGeometry2(w, h, d, n, r).translate(...p), P3 = q2.attributes.position, uv = q2.attributes.uv, c = new Float32Array(P3.count * 3).fill(1);
    for (let i = 0; i < P3.count; i++) uv.setXY(i, P3.getX(i), ax === "xz" ? -P3.getZ(i) : P3.getY(i));
    q2.setAttribute("color", new THREE10.BufferAttribute(c, 3));
    return q2;
  }
  blob(p, x, z, a, b) {
    this.bm ??= new THREE10.MeshBasicMaterial({ map: this.dot("90,135,200", 0.42), transparent: true, depthWrite: false });
    const m = new THREE10.Mesh(this.bg ??= new THREE10.PlaneGeometry(1, 1).rotateX(-PI / 2), this.bm);
    m.scale.set(a, 1, b);
    m.position.set(x, 3e-3, z);
    m.userData.blob = 1;
    p.add(m);
  }
  thin(k) {
    this.thinK = k;
    this.g.traverse((o) => {
      const p = o.geometry?.userData.per;
      if (p) o.geometry.setDrawRange(0, p * k);
    });
  }
  dot(rgb = "255,255,255", a = 1) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const q2 = c.getContext("2d"), r = q2.createRadialGradient(32, 32, 1, 32, 32, 32);
    r.addColorStop(0, `rgba(${rgb},${a})`);
    r.addColorStop(0.4, `rgba(${rgb},${a * 0.42})`);
    r.addColorStop(1, `rgba(${rgb},0)`);
    q2.fillStyle = r;
    q2.fillRect(0, 0, 64, 64);
    return new THREE10.CanvasTexture(c);
  }
  glowSprite(c, s) {
    const m = new THREE10.Sprite(new THREE10.SpriteMaterial({ map: this.dot(), color: c, transparent: true, depthWrite: false, blending: THREE10.AdditiveBlending, opacity: 0 }));
    m.scale.setScalar(s);
    m.renderOrder = 4;
    return m;
  }
  decal(kind) {
    return this.T["d:" + kind] ??= (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d");
      g.strokeStyle = kind === "cat" ? "#8a6248" : "#33588a";
      g.lineWidth = 7;
      g.lineCap = "round";
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(64 + s * 24, 54, 9, 0.15 * PI, 0.85 * PI);
        g.stroke();
        g.fillStyle = "rgba(255,150,170,.6)";
        g.beginPath();
        g.ellipse(64 + s * 40, 72, 9, 6, 0, 0, 7);
        g.fill();
      }
      g.beginPath();
      if (kind === "cat") {
        g.moveTo(50, 66);
        g.quadraticCurveTo(57, 77, 64, 66);
        g.quadraticCurveTo(71, 77, 78, 66);
      } else g.arc(64, 64, 9, 0.15 * PI, 0.85 * PI);
      g.stroke();
      const t = new THREE10.CanvasTexture(c);
      t.colorSpace = THREE10.SRGBColorSpace;
      return new THREE10.MeshBasicMaterial({ map: t, transparent: true });
    })();
  }
  // ---------- ปั้นชิ้นของ (เก็บไว้ใช้ซ้ำ) ----------
  // สองจังหวะ: draft ปั้นชิ้นส่วน แล้ว make รวมเมช จึงแบ่งงานลงคนละเฟรมได้
  draft(slot, id) {
    const key = slot + ":" + id, dr = this.dr ??= {};
    if (this.cache[key] || dr[key]) return dr[key];
    const o = new THREE10.Group(), k = new Kit(), M = this.M, mesh = (g, m, p = [0, 0, 0], r = [0, 0, 0], sh = true) => {
      const q2 = new THREE10.Mesh(g, m);
      q2.position.set(...p);
      q2.rotation.set(...r);
      q2.castShadow = q2.receiveShadow = sh;
      o.add(q2);
      return q2;
    }, U = o.userData;
    U.anim = [];
    U.hands = {};
    const h = {
      shade: (g, p, r) => {
        mesh(g, this.shade, p, r);
      },
      glass: (g, p) => {
        mesh(g, this.glassM, p, [0, 0, 0], false).renderOrder = 3;
      },
      face: (p, s, kind = "smile") => {
        mesh(this.pg ??= new THREE10.PlaneGeometry(1, 1), this.decal(kind), p, [0, 0, 0], false).scale.set(s, s, 1);
      },
      pic: (p, w, hh, kind, rx = 0) => {
        const m = this.T["p:" + kind] ??= new THREE10.MeshBasicMaterial({ map: picTex(kind), color: "#f4f6fb" });
        mesh(this.pg ??= new THREE10.PlaneGeometry(1, 1), m, p, [rx, 0, 0], false).scale.set(w, hh, 1);
      },
      bulb: (p, i) => {
        mesh(this.bgm ??= new THREE10.SphereGeometry(0.03, 12, 9), this.bulbM[i % 3], p, [0, 0, 0], false);
      },
      cover: (L, W2, y) => {
        const q2 = new THREE10.Group(), kk = new Kit(), g = sph(1, 30).clone(), P3 = g.attributes.position;
        for (let i = 0; i < P3.count; i++) {
          const x = P3.getX(i), v = P3.getY(i), z = P3.getZ(i);
          P3.setXYZ(i, x * 0.6, max(-0.02, v) * (0.34 + 0.05 * sin(x * 5) + 0.02 * cos(z * 9)), z * W2 * 0.54);
        }
        g.computeVertexNormals();
        kk.add("fuzzA", g, "#ffffff");
        kk.into(q2, M, this.A[slot]);
        q2.position.set(0.4, y + 0.1, 0);
        q2.visible = false;
        o.add(q2);
        U.cover = q2;
      },
      fume: (X, y) => {
        const q2 = new THREE10.Group(), m = this.fumeM ??= new THREE10.MeshBasicMaterial({ color: "#93bd4a", transparent: true, opacity: 0.85, depthWrite: false });
        q2.position.y = y;
        X.forEach((x, i) => {
          const l = new THREE10.Mesh(tube([0, 1, 2, 3, 4].map((j) => [(j % 2 ? 0.032 : -0.032) * (i % 2 ? -1 : 1), j * 0.075, 0]), 0.017, 24), m);
          l.position.x = x;
          l.position.y = i % 2 ? 0.07 : 0;
          q2.add(l);
        });
        o.add(q2);
        U.fume = q2;
        U.anim.push("fume");
      },
      hand: (n, l, w, c, z) => {
        const q2 = new THREE10.Group(), kk = new Kit();
        kk.add("gloss", box(w, l, 0.01, 4e-3), c, [0, l / 2 - 0.02, 0]);
        kk.into(q2, M);
        q2.position.z = z;
        o.add(q2);
        U.hands[n] = q2;
        U.anim.push("clock");
      },
      cord: (L) => {
        const q2 = new THREE10.Group(), kk = new Kit();
        for (const [x, y] of L) kk.add("gloss", cap(7e-3, 4.2 - y), "#ffffff", [x, (y + 4.2) / 2, 0]);
        kk.into(q2, M);
        o.add(q2);
        U.cord = q2;
      },
      swing: (p, f) => {
        const q2 = new THREE10.Group(), kk = new Kit();
        f(kk);
        kk.into(q2, M);
        q2.position.set(...p);
        o.add(q2);
        U.sw = q2;
        U.push = 0;
        U.anim.push("swing");
      },
      anim: (n, y) => {
        U.anim.push(n);
        U.ay = y;
        const q2 = new THREE10.Group(), kk = new Kit();
        if (n === "fish") {
          kk.add("gloss", sph(1, 16), "#ff9f6b", [0, 0, 0], [0, 0, 0], [0.022, 0.024, 0.04]);
          kk.add("gloss", sph(1, 10), "#ffc59b", [0, 2e-3, -0.05], [0, 0, 0], [6e-3, 0.024, 0.018]);
          for (const s of [-1, 1]) kk.add("gloss", sph(55e-4, 8), "#33303c", [s * 0.017, 6e-3, 0.024]);
        }
        if (n === "disc") {
          kk.add("gloss", new THREE10.CylinderGeometry(0.155, 0.155, 0.01, 48), "#454a63");
          kk.add("gloss", new THREE10.CylinderGeometry(0.052, 0.052, 0.012, 32), C.pink);
          kk.add("matte", sph(0.01, 8), "#ffffff", [0.035, 6e-3, 0]);
          q2.position.y = y;
        }
        if (n === "sand") {
          kk.add("matte", new THREE10.ConeGeometry(0.075, 0.1, 28).translate(0, 0.05, 0), "#ffd58a");
          q2.position.y = y + 0.035;
        }
        kk.into(q2, M);
        o.add(q2);
        U[n] = q2;
      },
      sub: (n, f, p, r) => {
        const q2 = new THREE10.Group(), kk = new Kit();
        f(kk);
        kk.into(q2, M);
        q2.position.set(...p);
        q2.rotation.set(...r);
        o.add(q2);
        U.sub = q2;
        this[n] = q2;
        q2.userData.home = { o, p: q2.position.clone(), r: q2.quaternion.clone() };
      }
    };
    Object.assign(U, ITEMS[slot][id](k, h) || {});
    return dr[key] = [o, k.steps(o, M, this.A[slot])];
  }
  make(slot, id) {
    const key = slot + ":" + id;
    if (this.cache[key]) return this.cache[key];
    const [o, k] = this.draft(slot, id), U = o.userData, M = this.M;
    delete this.dr[key];
    for (const f of k) f();
    if (U.fp && !U.air) this.blob(o, 0, 0, U.fp[0] * 1.55, U.fp[1] * 1.6);
    U.key = key;
    U.slot = slot;
    if (this.thinK) o.traverse((q2) => {
      const p = q2.geometry?.userData.per;
      if (p) q2.geometry.setDrawRange(0, p * this.thinK);
    });
    if (slot === "rug") o.traverse((q2) => {
      q2.castShadow = false;
    });
    o.updateMatrixWorld(true);
    const b = U.bb = new THREE10.Box3(), t = new THREE10.Box3();
    o.traverse((q2) => {
      if (q2.isMesh && !q2.userData.blob && !q2.geometry.userData.per && q2.parent !== U.cord) {
        q2.geometry.computeBoundingBox();
        b.union(t.copy(q2.geometry.boundingBox).applyMatrix4(q2.matrixWorld));
      }
    });
    return this.cache[key] = o;
  }
  trim(id, part) {
    if (this.trims[id]) return this.trims[id];
    if (this.tdr?.id === id) {
      const q2 = this.tdr;
      while (this.trimStep()) ;
      this.tdr = null;
      const o2 = q2.o;
      return this.trims[id] = o2;
    }
    const o = new THREE10.Group(), k = new Kit(), M = this.M, st = [];
    if (id === "cloud") {
      const puff = (K, x, y, s, sx = 1) => {
        for (const [a, b, r] of [[-0.3, -0.02, 0.17], [-0.1, 0.07, 0.24], [0.15, 0.04, 0.21], [0.34, -0.04, 0.14], [0.02, -0.07, 0.22]]) K.add("matte", sph(r * s, 18), "#ffffff", [x + a * s, y + b * s, ZF], [0, 0, 0], [1, 1, 0.34]);
      };
      puff(k, -1.78, 2.72, 0.85);
      puff(k, 2.02, 2.86, 0.95);
      puff(k, 0.72, 2.98, 0.62);
      for (let i = 0; i < 15; i++) {
        const x = -2.45 + i * 0.35, r = 0.24 + i * 7 % 5 * 0.035;
        k.add("matte", sph(r, 20), tone("#ffffff", "#f3f9ff", 0, 0.5), [x, 0.02 + i % 2 * 0.06, ZF + 0.02], [0, 0, 0], [1.15, 1, 0.42]);
      }
      const e = new Kit();
      for (const s of [-1, 1]) {
        for (let i = 0; i < 14; i++) {
          const r = 0.24 + i * 7 % 5 * 0.035;
          e.add("matte", sph(r, 16), tone("#ffffff", "#f3f9ff", 0, 0.5), [s * (2.72 + i * 0.35), 0.02 + i % 2 * 0.06, ZF + 0.02], [0, 0, 0], [1.15, 1, 0.42]);
        }
        for (const [x, y, z] of [[3.35, 2.25, 0.8], [4.7, 2.72, 1], [6.2, 2.3, 0.85]]) puff(e, s * x, y + (s > 0 ? 0.12 : 0), z);
      }
      o.userData.side = e.into(new THREE10.Group(), M);
      o.add(o.userData.side);
    }
    if (id === "panel") {
      k.add("gloss", box(15, 0.74, 0.06, 0.02), "#fbfdff", [0, 0.37, ZF]);
      k.add("gloss", box(15, 0.055, 0.12, 0.025), "#ffffff", [0, 0.76, ZF + 0.02]);
      k.add("gloss", box(15, 0.11, 0.1, 0.03), "#ffffff", [0, 0.055, ZF + 0.02]);
      for (let i = -14; i <= 14; i++) k.add("matte", new RoundedBoxGeometry2(0.4, 0.46, 0.04, 2, 0.018), "#eef4fd", [i * 0.5, 0.42, ZF + 0.025]);
    }
    if (id === "fence") {
      for (const y of [0.2, 0.46]) k.add("gloss", box(15, 0.055, 0.035, 0.015), "#ffffff", [0, y, ZF + 0.04]);
      for (let a = -34; a <= 34; a += 14) st.push(() => {
        for (let i = a; i < min(a + 14, 35); i++) {
          k.add("gloss", box(0.115, 0.6, 0.035, 0.015), "#ffffff", [i * 0.2, 0.3, ZF + 0.07]);
          k.add("gloss", sph(0.0575, 12), "#ffffff", [i * 0.2, 0.6, ZF + 0.07], [0, 0, 0], [1, 1, 0.3]);
        }
      });
      for (let a = -7; a <= 7; a += 5) st.push(() => {
        for (let i = a; i < min(a + 5, 8); i++) {
          const x = i * 0.98 + 0.1, m = 0.56 + (i & 1) * 0.08;
          for (const [p, q2, r, w] of [[0, 0.16, 0, 0.24], [-0.22, 0.11, 0.03, 0.18], [0.22, 0.1, 0.02, 0.17], [0.06, 0.27, -0.05, 0.17]]) k.add("fuzz", sph(w * m, 10), tone("#83c99a", "#c3ebbd", 0, 0.42 * m), [x + p * m, q2 * m, ZF + 0.1 + r * m]);
          daisy(k, x + 0.05, 0.2, ZF + 0.27, 0.62, 0.1);
        }
      });
    }
    this.tdr = { id, o, k, st };
    if (part) return;
    while (this.trimStep()) ;
    this.tdr = null;
    return this.trims[id] = o;
  }
  trimStep() {
    const q2 = this.tdr;
    if (!q2) return false;
    if (!q2.st.length && q2.k) {
      q2.st = q2.k.steps(q2.o, this.M);
      q2.k = null;
    }
    const f = q2.st.shift();
    f?.();
    return !!f;
  }
  idOf(k, f = this.cfg) {
    if (k !== "season" && k !== "seasonwall") return f[k];
    return f.season === "auto" ? this.today ??= seasonOf() : f.season || "none";
  }
  seasonId() {
    return this.idOf("season");
  }
  catHat(who = "cat") {
    const id = this.seasonId();
    if (!CAT_HAT[id]) return null;
    return (this.hats ??= {})[who + id] ??= (() => {
      const k = new Kit();
      CAT_HAT[id](k);
      return k.into(new THREE10.Group(), this.M);
    })();
  }
  sillSnow() {
    const k = new Kit();
    for (let i = 0; i < 15; i++) {
      const u = (i + 0.5) / 15, r = 0.055 + 0.035 * abs(sin(i * 2.3));
      k.add("matte", sph(r, 14), tone("#e6effc", "#ffffff", -0.02, 0.05), [(u - 0.5) * (WW - 0.1), 0, 0], [0, 0, 0], [1.25, 0.95, 0.32]);
    }
    const g = k.into(new THREE10.Group(), this.M);
    g.position.set(WX, SILL + 5e-3, ZF + 0.012);
    return g;
  }
  mats() {
    return [...Object.values(this.M), ...Object.values(this.A).flatMap((a) => [a.matte, a.fur]), this.shade, this.glassM, ...this.bulbM, this.wallM, this.floorM, this.decal("smile"), this.ring.material, this.halo.material].filter((m) => !m.isSpriteMaterial);
  }
  missing(f) {
    const o = [];
    for (const k of [...FURN2, "chair"]) {
      const id = this.idOf(k, f);
      if (id !== "none" && !this.cache[k + ":" + id]) o.push({ pre: () => this.draft(k, id), step: () => this.dr[k + ":" + id]?.[1].shift()?.(), make: () => this.make(k, id) });
    }
    for (const i of f.gifts) if (!this.cache["gift:" + i]) o.push({ pre: () => this.draft("gift", i), step: () => this.dr["gift:" + i]?.[1].shift()?.(), make: () => this.make("gift", i) });
    if (f.trim !== "none" && !this.trims[f.trim]) o.push({ pre: () => this.trim(f.trim, true), n: 12, step: () => this.trimStep(), make: () => this.trim(f.trim) });
    for (const [p, k, F3] of [["w", "wall", wallTex], ["f", "floor", floorTex], ["v", "view", (i) => viewTex(i, false)], ["n", "view", (i) => viewTex(i, true)]]) if (!this.T[p + f[k]]) o.push({ tex: () => this.tex(p, f[k], () => F3(f[k])) });
    return o;
  }
  tex(kind, id, f) {
    return this.T[kind + id] ??= f();
  }
  // ---------- ตั้งค่าห้อง · คืนรายชื่อช่องที่เปลี่ยน ----------
  set(o, first = false) {
    const was = this.cfg, f = this.cfg = tidyRoom({ ...DEFAULT_ROOM, ...was, ...o }), ch = first ? Object.keys(f) : Object.keys(f).filter((k) => typeof f[k] === "object" ? JSON.stringify(f[k]) !== JSON.stringify(was[k]) : f[k] !== was[k]), any = (...k) => k.some((x) => ch.includes(x));
    if (!ch.length) return ch;
    this.ver = (this.ver || 0) + 1;
    if (any("wall")) this.wallM.map = this.tex("w", f.wall, () => wallTex(f.wall));
    if (any("floor")) this.floorM.map = this.tex("f", f.floor, () => floorTex(f.floor));
    if (any("floor", "floorColor")) this.floorM.color.set(f.floorColor);
    if (any("curtain")) this.curt.visible = f.curtain !== "none";
    if (any("curtainColor")) this.M.curtain.color.set(f.curtainColor);
    if (any("wallColor")) {
      const P3 = this.wallMain.geometry.attributes, B = new THREE10.Color(f.wallColor), A = new THREE10.Color(f.wallColor).lerp(new THREE10.Color("#ffffff"), 0.86), q2 = new THREE10.Color();
      for (let i = 0; i < P3.position.count; i++) q2.copy(A).lerp(B, ss(0.2, 3.2, P3.position.getY(i))).toArray(P3.color.array, i * 3);
      P3.color.needsUpdate = true;
    }
    if (any("view")) {
      this.day.material.map = this.tex("v", f.view, () => viewTex(f.view, false));
      this.nite.material.map = this.tex("n", f.view, () => viewTex(f.view, true));
    }
    for (const k in COLORED) if (any(COLORED[k])) this.A[k].matte.color.set(f[COLORED[k]]);
    if (any("trim")) {
      for (const k in this.trims) this.wall.remove(this.trims[k]);
      if (f.trim !== "none") this.wall.add(this.trim(f.trim));
    }
    const want = {};
    for (const k of FURN2) {
      const id = this.idOf(k, f);
      if (id !== "none") want[k] = [k, id];
    }
    for (const i of f.gifts) want["gift:" + i] = ["gift", i];
    Object.assign(want, this.newsWant());
    const fresh = [];
    for (const k in this.on) if (!want[k] || this.on[k].userData.key !== want[k].join(":")) {
      this.g.remove(this.on[k]);
      this.wall.remove(this.on[k]);
      delete this.on[k];
    }
    for (const k in want) if (!this.on[k]) {
      const q2 = this.on[k] = this.make(...want[k]);
      (ONWALL.has(k) ? this.wall : this.g).add(q2);
      q2.scale.setScalar(1);
      if (!first) fresh.push(k);
    }
    const d = this.on.desk;
    if (any("desk", "chair")) {
      if (this.chair) this.chair.parent?.remove(this.chair);
      this.chair = this.make("chair", f.chair);
      this.chair.position.set(-0.76, 0, 0);
      d.add(this.chair);
      this.scr.position.set(...d.userData.screen);
      this.sgA.position.set(-0.12, 1.28, 0);
      d.add(this.scr, this.sgA);
      if (!first && any("chair") && !any("desk")) this.pops.push({ o: this.chair, t: 0 });
    }
    if (any("lamp")) {
      const l = this.on.lamp, u = l.userData;
      this.lampA.position.set(...u.light);
      this.halo.position.set(...u.halo);
      l.add(this.lampA, this.halo);
    }
    if (this.on["gift:starlamp"]) {
      const l = this.on["gift:starlamp"];
      this.halo2.position.set(...l.userData.halo);
      l.add(this.halo2);
    }
    for (const k of fresh) {
      this.pops.push({ o: this.on[k], t: 0 });
    }
    this.layout(this.half, this.wide, this.far);
    this.fresh = fresh;
    return ch;
  }
  /* ของที่บอกสภาพไฟล์ { parcel: 0-3, bag: 0|1 } ไม่อยู่ใน cfg จึงไม่ถูกบันทึกไปกับห้อง · hush = กำลังจัดห้อง ซ่อนไว้ก่อนไม่ให้ขวาง */
  newsWant(n = this.news) {
    const w = {};
    if (n && !this.hush) {
      if (n.parcel > 0) w["news:parcel"] = ["news", "parcel" + min(["pet", "dog", "season"].every((k) => this.idOf(k) !== "none") ? 2 : 3, n.parcel)];
      if (n.bag) w["news:bag"] = ["news", "bag"];
    }
    return w;
  }
  setNews(n = this.news) {
    this.news = n;
    const want = this.newsWant(), fresh = [];
    let ch = false;
    for (const k in this.on) if (k.startsWith("news:") && this.on[k].userData.key !== want[k]?.join(":")) {
      this.g.remove(this.on[k]);
      delete this.on[k];
      ch = true;
    }
    for (const k in want) if (!this.on[k]) {
      const q2 = this.on[k] = this.make(...want[k]);
      this.g.add(q2);
      q2.scale.setScalar(1);
      this.pops.push({ o: q2, t: 0 });
      fresh.push(k);
      ch = true;
    }
    if (ch) this.layout(this.half, this.wide, this.far);
    return fresh;
  }
  // ---------- ตำแหน่ง ----------
  fpOf(k) {
    const u = this.on[k]?.userData;
    return u?.fp || (k === "rug" ? [2, 1.3] : k === "pet" || k === "dog" ? [0.7, 0.6] : [0.4, 0.4]);
  }
  lim(k) {
    const [w, d] = this.fpOf(k);
    return ONWALL.has(k) ? { x: max(0.05, this.half - (this.on[k]?.userData.box?.[0] ?? 1) / 2), y0: 1.05, y1: 2.6 } : { x: max(0.05, this.half - w / 2 - 0.02), z0: -1.42 + d / 2, z1: 0.95 - d / 2 };
  }
  at(k) {
    const p = this.cfg.pos[k] || this.auto?.[k] || this.on[k]?.userData.spot || (k === "bed" && this.half < 2.3 ? [-0.39, -0.98] : SPOT[k]);
    const L = this.lim(k), x = clamp(p[0] * (this.half - 0.42), -L.x, L.x);
    return ONWALL.has(k) ? [x, clamp(p[1], L.y0, L.y1)] : [x, clamp(p[1], L.z0, L.z1)];
  }
  dir(x) {
    return x < -0.05 ? -1 : 1;
  }
  // โต๊ะอยู่ฝั่งซ้าย = หันกลับด้าน
  rects(k, p) {
    if (k === "rug" || ONWALL.has(k) || this.on[k]?.userData.air || (k === "pet" || k === "dog") && !this.on[k]?.userData.fp) return [];
    const [x, z] = p || this.at(k), [w, d] = this.fpOf(k), r = [[x - w / 2, x + w / 2, z - d / 2, z + d / 2]];
    if (k === "desk") {
      const s = this.stoolAt(x, z);
      r.push([s.x - 0.25, s.x + 0.25, s.z - 0.25, s.z + 0.25]);
    }
    return r;
  }
  stoolAt(x, z) {
    const s = this.dir(x), a = s > 0 ? 0.16 : PI - 0.16;
    return V3(x - 0.76 * cos(a), 0, z + 0.76 * sin(a));
  }
  clash(k, p, skip) {
    let a = 0;
    const R3 = this.rects(k, p);
    for (const q2 in this.on) if (q2 !== k && !skip?.has(q2)) for (const b of this.rects(q2)) for (const r of R3) a += max(0, min(r[1], b[1]) - max(r[0], b[0])) * max(0, min(r[3], b[3]) - max(r[2], b[2]));
    return a;
  }
  /* ความไม่น่าวางของจุดหนึ่ง: ทับของอื่น · กลางห้องที่จิบิเดิน · มุมสัตว์เบียดกัน · ของสูงบังหมอนบนเตียง */
  fuss(k, p, skip) {
    const u = this.on[k].userData, [w] = this.fpOf(k), top = u.top ?? u.bb?.max.y ?? 0.4, bed = this.on.bed;
    let c = this.clash(k, p, skip) * 30 + (k.startsWith("news:") ? max(0, 0.62 - abs(p[0])) * 4 + max(0, 0.35 - p[1]) * 1.5 + [...ZOO].reduce((a, q2) => a + (this.on[q2] && !this.on[q2].userData.air ? max(0, 0.72 - Math.hypot(p[0] - this.at(q2)[0], p[1] - this.at(q2)[1])) * 5 : 0), 0) : abs(p[0]) < 0.9 && p[1] > -0.55 ? top > 0.9 ? 2 : 0.9 : 0);
    if (ZOO.has(k)) {
      for (const q2 of ZOO) if (q2 !== k && this.on[q2] && !this.on[q2].userData.air && !skip?.has(q2)) {
        const o = this.at(q2);
        c += max(0, 1.25 - Math.hypot(p[0] - o[0], (p[1] - o[1]) * 0.8)) * 3 + (o[0] * p[0] > 0 && abs(o[0] - p[0]) < 0.8 ? 0.6 : 0);
      }
    }
    if (bed && k !== "bed" && top > 0.5) {
      const [x, z] = this.at("bed");
      if (p[1] > z) c += max(0, min(p[0] + w / 2, x + 0.1) - max(p[0] - w / 2, x - 1)) * 8 * min(1, top);
    }
    return c;
  }
  settle(k, skip) {
    if (this.auto) delete this.auto[k];
    if (ONWALL.has(k) || k === "rug" || this.on[k].userData.air) return;
    const L = this.lim(k), s = this.at(k);
    let best = s, bc = this.fuss(k, s, skip);
    if (bc > 0.1) for (let i = 0; i <= 24; i++) for (let j = 0; j <= 14; j++) {
      const p = [lerp(-L.x, L.x, i / 24), lerp(L.z0, L.z1, j / 14)], c = this.fuss(k, p, skip) + abs(p[0] - s[0]) * 0.5 + abs(p[1] - s[1]) * 0.8;
      if (c < bc) {
        bc = c;
        best = p;
      }
    }
    (this.auto ??= {})[k] = [best[0] / (this.half - 0.42), best[1]];
  }
  /* เตียงกับโต๊ะเป็นหลัก ชิ้นอื่นหาที่ลงรอบๆ ใหม่ทุกครั้งที่ของหรือความกว้างจอเปลี่ยน · ชิ้นที่ผู้ใช้ลากวางเองไม่ถูกย้าย */
  tidy() {
    const id = [this.half.toFixed(2), ...Object.keys(this.on).map((k) => this.on[k].userData.key), JSON.stringify(this.cfg.pos)].join();
    if (id === this.tid) return;
    this.tid = id;
    const L = Object.keys(this.on).filter((k) => ROAM.test(k) && !this.cfg.pos[k]).sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1)), skip = new Set(L);
    for (const k of L) {
      skip.delete(k);
      this.settle(k, skip);
    }
    for (const k of L) if (this.clash(k, this.at(k)) > 0.015) this.settle(k);
  }
  // รอบสองขยับชิ้นที่ยังเบียดเมื่อรู้ที่ของทุกชิ้นแล้ว
  /* ของบนพื้นเยอะ = ห้องบนจอแคบกว้างขึ้นเล็กน้อย ให้แต่ละมุมมีที่ของตัวเอง */
  get roomy() {
    let n = this.on.bed ? 1 : 0;
    for (const k of ZOO) if (this.on[k] && !this.on[k].userData.air) n++;
    return 1 + min(0.24, n * 0.06);
  }
  layout(half, wide, far = 0) {
    this.half = half;
    this.wide = wide;
    this.far = far;
    if (!this.drag) this.tidy();
    const wx = max(wide ? 1.7 : 1.3, far / 2.4), s = wide ? min(1, half / 2.2) : 1;
    this.floor.scale.set(wx, 1, wide ? 2.4 : 1);
    this.wallMain.scale.set(wx, wide ? 1.5 : 1, 1);
    for (const [m, a, b] of [[this.floorM, wx, wide ? 2.4 : 1], [this.wallM, wx, wide ? 1.5 : 1]]) for (const id in this.T) if (this.T[id].isTexture && (m === this.floorM ? id[0] === "f" : id[0] === "w")) this.T[id].repeat.set(a, b);
    this.win.scale.x = s;
    for (const k in this.trims) {
      const t = this.trims[k];
      if (k === "cloud") {
        t.scale.x = s;
        t.userData.side.visible = far > 2.6;
      }
    }
    this.put(true);
  }
  put(now) {
    for (const k in this.on) {
      const o = this.on[k], p = this.at(k), u = o.userData, w = ONWALL.has(k);
      u.to = w ? u.mid ? [0, 2.02, ZF + (k === "seasonwall" ? 0.07 : 0.03)] : [p[0], p[1], ZF + (k === "shelf" ? 0.15 : 0.02)] : [p[0], 0, p[1]];
      u.ry = k === "desk" ? this.dir(p[0]) > 0 ? 0.16 : PI - 0.16 : 0;
      if (k === "rug") o.scale.setScalar(min(1, this.half / 1.9));
      if (now && k !== this.drag?.k) {
        o.position.set(...u.to);
        o.rotation.y = u.ry;
      }
    }
    this.R = Object.keys(this.on).flatMap((k) => this.rects(k).map((r) => [...r, k]));
    for (const b of this.bushes) {
      const x = -(this.half - 0.62) + b.userData.dx, r = b.userData.r;
      b.position.set(x, 0, b.userData.z);
      b.visible = this.cfg.trim === "cloud" && !this.R.some((q2) => q2[4] !== "plant" && x + r > q2[0] && x - r < q2[1] && b.userData.z + r * 0.6 > q2[2] && b.userData.z - r * 0.8 < q2[3]);
    }
    this.g.updateMatrixWorld(true);
  }
  seat() {
    const p = this.at("desk"), s = this.stoolAt(...p);
    s.y = 0.47;
    return s;
  }
  get deskDir() {
    return this.dir(this.at("desk")[0]);
  }
  lend(on) {
    const g = this.on.hobby?.userData.sub;
    if (g) g.visible = !on;
  }
  // กีตาร์อยู่ในมือ ขาตั้งว่าง
  spotOf(k) {
    const p = this.at(k);
    return { x: p[0], z: p[1], u: this.on[k].userData };
  }
  // ดันออกจากของที่ขวาง (ตัวละครกับแมวเรียกทุกเฟรมที่เดิน) r = รัศมีตัว
  push(p, r, skip) {
    let hit = false;
    for (const [a, b, c, d, k] of this.R) {
      if (k === skip) continue;
      const x = clamp(p.x, a, b), z = clamp(p.z, c, d), dx = p.x - x, dz = p.z - z, l = Math.hypot(dx, dz);
      if (l >= r) continue;
      hit = true;
      if (l > 1e-4) {
        p.x += dx / l * (r - l);
        p.z += dz / l * (r - l);
      } else {
        const m = [[p.x - a, -1, 0], [b - p.x, 1, 0], [d - p.z, 0, 1]].sort((u, v) => u[0] - v[0])[0];
        p.x += m[1] * (m[0] + r);
        p.z += m[2] * (m[0] + r);
      }
    }
    return hit;
  }
  free(x, z, r) {
    return !this.R.some(([a, b, c, d]) => Math.hypot(x - clamp(x, a, b), z - clamp(z, c, d)) < r);
  }
  nook(x, z, r, bx, bz) {
    let best = null, bd = 1e9;
    for (let i = 0; i <= 24; i++) for (let j = 0; j <= 12; j++) {
      const X = lerp(bx[0], bx[1], i / 24), Z = lerp(bz[0], bz[1], j / 12), d = Math.hypot(X - x, Z - z);
      if (d < bd && this.free(X, Z, r)) {
        bd = d;
        best = { x: X, z: Z };
      }
    }
    return best;
  }
  /* ทางเดินอ้อมของ: ทางตรงโล่ง = ไปตรงๆ · ไม่โล่ง = ค้นบนตารางหยาบแล้วดึงให้ตรง · ติดอยู่ในซอก = jump บอกจุดที่ต้องกระโดดออกไปก่อน */
  clear(x0, z0, x1, z1, r) {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.05);
    for (let i = 0; i <= n; i++) if (!this.free(lerp(x0, x1, i / n), lerp(z0, z1, i / n), r)) return false;
    return true;
  }
  route(p, x, z, r, bx, bz) {
    if (this.clear(p.x, p.z, x, z, r)) return { path: [[x, z]] };
    const S = 0.11, W2 = Math.max(2, Math.ceil((bx[1] - bx[0]) / S)), H3 = Math.max(2, Math.ceil((bz[1] - bz[0]) / S)), X = (i2) => lerp(bx[0], bx[1], i2 / W2), Z = (j) => lerp(bz[0], bz[1], j / H3), id = (i2, j) => j * (W2 + 1) + i2, N = (W2 + 1) * (H3 + 1), ok = new Uint8Array(N), from = new Int32Array(N).fill(-1);
    for (let j = 0; j <= H3; j++) for (let i2 = 0; i2 <= W2; i2++) ok[id(i2, j)] = this.free(X(i2), Z(j), r) ? 1 : 0;
    const near2 = (a, b, f) => {
      let q2 = -1, d = 1e9;
      for (let j = 0; j <= H3; j++) for (let i2 = 0; i2 <= W2; i2++) {
        const k2 = id(i2, j), e = Math.hypot(X(i2) - a, Z(j) - b);
        if (e < d && f(k2)) {
          d = e;
          q2 = k2;
        }
      }
      return q2;
    }, at = (k2) => [X(k2 % (W2 + 1)), Z(k2 / (W2 + 1) | 0)];
    const goal = near2(x, z, (k2) => ok[k2]);
    if (goal < 0) return { path: [[x, z]] };
    const end = this.free(x, z, r) ? [x, z] : at(goal), Q = [goal];
    from[goal] = goal;
    for (let h = 0; h < Q.length; h++) {
      const k2 = Q[h], i2 = k2 % (W2 + 1), j = k2 / (W2 + 1) | 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const u = i2 + a, v = j + b, q2 = id(u, v);
        if (u >= 0 && u <= W2 && v >= 0 && v <= H3 && ok[q2] && from[q2] < 0) {
          from[q2] = k2;
          Q.push(q2);
        }
      }
    }
    let k = near2(p.x, p.z, (q2) => from[q2] >= 0);
    const s = at(k), out = Math.hypot(s[0] - p.x, s[1] - p.z) > 0.2, C2 = [s];
    while (k !== goal) {
      k = from[k];
      C2.push(at(k));
    }
    C2.push(end);
    const path = [];
    let c = s, i = 0;
    while (i < C2.length - 1) {
      let j = C2.length - 1;
      while (j > i + 1 && !this.clear(c[0], c[1], C2[j][0], C2[j][1], r - 0.02)) j--;
      path.push(c = C2[j]);
      i = j;
    }
    return { path, jump: out ? s : null };
  }
  // ---------- โหมดจัดห้อง ----------
  /* แตะโดนชิ้นไหน: คัดด้วยกล่องก่อน แล้วยิงกับผิวจริง ของที่โผล่พ้นข้างหลังใบไม้หรือซี่กรงจึงยังจับได้ · ไม่โดนผิวใครเลย = เอากล่องที่ใกล้สุด */
  pick(ray) {
    const inv = new THREE10.Matrix4(), r = new THREE10.Ray(), v = V3(0, 0, 0), L = [];
    for (const k in this.on) {
      const o = this.on[k];
      if (o.userData.mid || ONWALL.has(k) && !this.wall.visible) continue;
      r.copy(ray).applyMatrix4(inv.copy(o.matrixWorld).invert());
      if (r.intersectBox(o.userData.bb, v)) L.push([v.applyMatrix4(o.matrixWorld).distanceTo(ray.origin) + (k === "rug" ? 50 : 0), k]);
    }
    if (L.length < 2) return L[0]?.[1] ?? null;
    const c = this.rc ??= new THREE10.Raycaster();
    c.layers.enableAll();
    c.ray.copy(ray);
    let best = null, bd = 1e9;
    for (const [, k] of L) if (k !== "rug") this.on[k].traverseVisible((o) => {
      if (!o.isMesh || o.userData.blob || o.geometry.userData.per) return;
      const q2 = c.intersectObject(o, false)[0];
      if (q2 && q2.distance < bd) {
        bd = q2.distance;
        best = k;
      }
    });
    return best ?? L.sort((a, b) => a[0] - b[0])[0][1];
  }
  grab(k, ray) {
    const w = ONWALL.has(k), q2 = this.hitPlane(ray, w);
    if (!q2) return;
    const p = this.at(k);
    this.drag = { k, w, ox: q2.x - p[0], oz: (w ? q2.y : q2.z) - p[1], p, ok: true, old: this.cfg.pos[k], t: 0 };
  }
  hitPlane(ray, w) {
    return ray.intersectPlane(w ? new THREE10.Plane(V3(0, 0, 1), -(ZF + 0.1)) : new THREE10.Plane(V3(0, 1, 0), 0), V3(0, 0, 0));
  }
  move(ray) {
    const d = this.drag, q2 = d && this.hitPlane(ray, d.w);
    if (!q2) return;
    const L = this.lim(d.k), x = clamp(q2.x - d.ox, -L.x, L.x), y = d.w ? clamp(q2.y - d.oz, L.y0, L.y1) : clamp(q2.z - d.oz, L.z0, L.z1);
    d.p = [x, y];
    d.ok = d.w || this.clash(d.k, d.p) < 0.012;
    this.cfg.pos[d.k] = [x / (this.half - 0.42), y];
    if (d.ok) d.good = [...this.cfg.pos[d.k]];
    this.put(false);
  }
  drop() {
    const d = this.drag;
    if (!d) return null;
    this.drag = null;
    const p = this.cfg.pos;
    if (!d.ok) {
      if (d.good || d.old) p[d.k] = d.good || d.old;
      else delete p[d.k];
    } else if (!p[d.k] && d.old) p[d.k] = d.old;
    if (p[d.k]) p[d.k] = p[d.k].map((v) => +v.toFixed(3));
    this.put(false);
    this.pops.push({ o: this.on[d.k], t: 0.35, k: d.k });
    return d.k;
  }
  // ---------- ทุกเฟรม ----------
  move1(dt, t) {
    const D = this.drag, a = 1 - Math.exp(-dt * 16);
    for (const k in this.on) {
      const o = this.on[k], u = o.userData, h = D && D.k === k;
      if (!u.to) continue;
      o.position.x += (u.to[0] - o.position.x) * a;
      o.position.y += (u.to[1] + (h && !D.w ? 0.1 : 0) - o.position.y) * a;
      o.position.z += (u.to[2] + (h && D.w ? 0.1 : 0) - o.position.z) * a;
      let r = u.ry - o.rotation.y;
      while (r > PI) r -= 2 * PI;
      while (r < -PI) r += 2 * PI;
      o.rotation.y += r * a;
      o.rotation.z += ((h ? clamp((u.to[0] - o.position.x) * -0.5, -0.12, 0.12) : 0) - o.rotation.z) * a;
    }
    const R3 = this.ring, m = R3.material;
    if (D) {
      const [w, d] = this.on[D.k].userData.box || this.fpOf(D.k), o = this.on[D.k];
      if (D.w) {
        R3.rotation.set(0, 0, 0);
        R3.position.set(o.position.x, o.position.y, ZF + 0.02);
      } else {
        R3.rotation.set(-PI / 2, 0, 0);
        R3.position.set(o.position.x, 0.012, o.position.z);
      }
      R3.scale.set(w * 1.25, d * 1.25, 1);
      m.color.set(D.ok ? "#4c9dff" : "#ff7d86");
    }
    m.opacity += ((D ? 0.9 : 0) - m.opacity) * a;
    R3.visible = m.opacity > 0.02;
    if (this.pops.length) {
      for (const p of this.pops) {
        p.t = min(1, p.t + dt / 0.5);
        const v = p.t - 1, s = 1 + 2.4 * v ** 3 + 1.4 * v * v, b = p.o === this.on.rug ? min(1, this.half / 1.9) : 1;
        p.o.scale.set(b * max(0.02, 2 - s > 1.2 ? s : 2 - s), b * max(0.02, s), b * max(0.02, 2 - s > 1.2 ? s : 2 - s));
      }
      this.pops = this.pops.filter((p) => {
        if (p.t >= 1) p.o.scale.setScalar(p.o === this.on.rug ? min(1, this.half / 1.9) : 1);
        return p.t < 1;
      });
    }
    for (const k in this.on) for (const n of this.on[k].userData.anim) {
      const o = this.on[k], u = o.userData;
      if (n === "fume") u.fume.children.forEach((l, i) => {
        const q2 = (t * 0.42 + i * 0.37) % 1;
        l.position.y = (i % 2 ? 0.05 : 0) + q2 * 0.13;
        l.rotation.z = sin(t * 1.8 + i * 2) * 0.14;
        l.scale.set(1, 0.35 + 0.75 * sin(q2 * PI), 1);
      });
      if (n === "clock") {
        const d = this.now ?? (this.now = /* @__PURE__ */ new Date()), mi = d.getMinutes(), hr = d.getHours() % 12 + mi / 60;
        u.hands.hour.rotation.z = -hr * PI / 6;
        u.hands.min.rotation.z = -mi * PI / 30;
      }
      if (n === "fish") {
        const q2 = t * 0.7;
        u.fish.position.set(sin(q2) * 0.095, u.ay + 0.15 + sin(t * 1.3) * 0.035, cos(q2) * 0.075);
        u.fish.rotation.set(0, q2 + PI / 2, sin(t * 7) * 0.06);
      }
      if (n === "swing") {
        u.push *= Math.exp(-dt * 0.28);
        u.sw.rotation.x = sin(t * 3.1) * u.push;
      }
      if (n === "disc") u.disc.rotation.y = -t * 2.2;
      if (n === "sand") {
        const q2 = t * 0.02 % 1;
        u.sand.scale.set(1, 0.25 + q2 * 0.75, 1);
      }
    }
    {
      const q2 = this.on.bed?.userData.cover;
      if (q2) {
        const c = this.cov = lerp(this.cov || 0, this.inBed ? 1 : 0, 1 - Math.exp(-dt * 4));
        q2.visible = c > 0.03;
        q2.scale.set(0.75 + 0.25 * c, max(0.02, c * (1 + sin(t * 1.25) * 0.03)), 0.85 + 0.15 * c);
      }
    }
    if ((this.ct = (this.ct || 0) + dt) > 20) {
      this.ct = 0;
      this.now = /* @__PURE__ */ new Date();
    }
  }
  screen(t, on) {
    const k = on ? Math.floor(t * 8) : -1;
    if (k === this.sk) return;
    this.sk = k;
    const g = this.x;
    g.clearRect(0, 0, 384, 224);
    g.save();
    g.beginPath();
    g.roundRect(4, 4, 376, 216, 34);
    g.clip();
    const q2 = g.createLinearGradient(0, 0, 0, 224);
    q2.addColorStop(0, "#8fc9ff");
    q2.addColorStop(1, "#eaf5ff");
    g.fillStyle = q2;
    g.fillRect(0, 0, 384, 224);
    if (!on) {
      g.strokeStyle = "#33588a";
      g.lineWidth = 9;
      g.lineCap = "round";
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(192 + s * 44, 98, 17, 0.12 * PI, 0.88 * PI);
        g.stroke();
        g.fillStyle = "rgba(255,150,170,.55)";
        g.beginPath();
        g.ellipse(192 + s * 80, 128, 18, 11, 0, 0, 7);
        g.fill();
      }
      g.beginPath();
      g.arc(192, 118, 15, 0.12 * PI, 0.88 * PI);
      g.stroke();
    } else {
      g.fillStyle = "rgba(255,255,255,.92)";
      g.beginPath();
      g.roundRect(20, 20, 344, 184, 26);
      g.fill();
      const n = k % 40;
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i <= n / 5 ? ["#8fc9ff", "#ffc4d0", "#ffe29a"][i % 3] : "#e3effc";
        g.beginPath();
        g.roundRect(42 + i % 3 * 102, 38 + (i / 3 | 0) * 66, 90, 54, 16);
        g.fill();
      }
      g.fillStyle = "#5b9bff";
      g.beginPath();
      g.roundRect(42, 176, 30 + n * 6, 14, 7);
      g.fill();
    }
    g.restore();
    this.tx.needsUpdate = true;
  }
  step(t, night, on, camZ, dt = 0) {
    this.move1(dt, t);
    this.lampA.getWorldPosition(this.lamp.position);
    this.sgA.getWorldPosition(this.sg.position);
    this.nite.material.opacity = night;
    this.shade.emissiveIntensity = lerp(0.18, 0.62, night);
    this.lamp.intensity = lerp(0.25, 1.5, night);
    this.halo.material.opacity = night * 0.3;
    this.halo2.material.opacity = night * 0.34 + 0.05;
    this.beam.material.opacity = (1 - night) * (0.17 + 0.04 * sin(t * 0.6)) * (this.sun ?? 1);
    this.sg.intensity = on ? 0.9 : 0.25;
    this.screen(t, on);
    this.wall.visible = camZ > -1.4;
    this.beam.visible = this.wall.visible && night < 0.97;
    this.bulbM.forEach((m, i) => {
      m.color.set(["#ffe6a0", "#ffc9d6", "#bfe4ff"][i]).multiplyScalar(lerp(0.92, 1.12, night) * (0.86 + 0.14 * sin(t * 1.7 + i * 2.1)));
    });
    const p = this.dust.geometry.attributes.position, o = this.p0;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, o[i * 3] + sin(t * 0.22 + i) * 0.22, o[i * 3 + 1] + sin(t * 0.31 + i * 1.7) * 0.16, o[i * 3 + 2] + cos(t * 0.19 + i) * 0.12);
    p.needsUpdate = true;
  }
};
function FUR2(s) {
  s.uniforms.uFur = { value: furTex() };
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aSh; varying float vS; varying vec3 vR;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvS=aSh; vR=position; float ln=.052*(.75+.25*sin(position.x*23.+sin(position.y*19.))*sin(position.z*27.+position.y*9.)); transformed+=normalize(normal)*ln*aSh+vec3(.10,-.45,.06)*ln*aSh*aSh;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vS; varying vec3 vR; uniform highp sampler3D uFur;").replace("#include <color_fragment>", `#include <color_fragment>
${FUR_FRAG(80)} if(al<.2) discard; diffuseColor.a=al; diffuseColor.rgb*=mix(vec3(.80,.88,.97),vec3(1.05),smoothstep(-.1,.85,vS)+.12*(rn-.5));`);
}

// src/layer.js
import * as THREE11 from "three";
var q = (v, k = 100) => Math.round((v || 0) * k);
var RoomLayer = class {
  constructor(h) {
    this.h = h;
    this.key = "";
    this.n = 0;
    const t = this.rt = new THREE11.WebGLRenderTarget(4, 4, { samples: 4, depthTexture: new THREE11.DepthTexture(4, 4) });
    t.texture.minFilter = t.texture.magFilter = THREE11.NearestFilter;
    t.texture.generateMipmaps = false;
    t.texture.colorSpace = THREE11.SRGBColorSpace;
    t.texture.internalFormat = "RGBA8";
    t.isXRRenderTarget = true;
    this.quad = new THREE11.Mesh(new THREE11.PlaneGeometry(2, 2), new THREE11.RawShaderMaterial({ glslVersion: THREE11.GLSL3, uniforms: { c: { value: t.texture }, d: { value: t.depthTexture } }, depthFunc: THREE11.AlwaysDepth, blending: THREE11.NoBlending, vertexShader: "in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: "precision highp float; uniform highp sampler2D c,d; out vec4 o; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); o=texelFetch(c,p,0); gl_FragDepth=texelFetch(d,p,0).r; }" }));
    this.quad.frustumCulled = false;
    this.quad.renderOrder = -1e4;
    this.quad.layers.set(2);
    h.scene.add(this.quad);
    h.canvas.addEventListener("webglcontextrestored", () => {
      this.key = "";
    });
  }
  sig() {
    const h = this.h, r = h.room3, v = h.sky?.v || {}, c = h.cam, a = [r.ver, r.g.children.length, h.canvas.width, h.canvas.height, q(h.night, h.big ? 200 : 32), q(v.warm), q(v.grey), q(v.snow), q(r.sun ?? 1), h.state === "desk", q(r.half, 1e3), q(r.far), r.thinK, r.now?.getMinutes(), r.ring.visible ? q(r.ring.material.opacity) + r.ring.material.color.getHex() : 0];
    for (const m of [c.matrixWorld.elements, c.projectionMatrix.elements]) for (const x of m) a.push(q(x, 5e3));
    const put2 = (o) => a.push(q(o.position.x, 1e3), q(o.position.y, 1e3), q(o.position.z, 1e3), q(o.rotation.y, 1e3), q(o.rotation.z, 1e3), q(o.scale.x, 1e3), q(o.scale.y, 1e3));
    for (const k in r.on) {
      a.push(k);
      put2(r.on[k]);
      if (r.on[k].userData.sub) a.push(r.on[k].userData.sub.visible);
    }
    if (r.chair) put2(r.chair);
    if (r.ring.visible) put2(r.ring);
    return a.join();
  }
  tag() {
    const h = this.h, r = h.room3, live = /* @__PURE__ */ new Set([r.dust, r.beam, r.scr, ...h.sky?.fx || []]);
    for (const k in r.on) {
      const u = r.on[k].userData;
      for (const n of ["fish", "disc", "sand", "cover", "sw", "fume"]) if (u[n]?.isObject3D) live.add(u[n]);
    }
    const go = (o, l) => {
      if (live.has(o) || r.bulbM.includes(o.material)) l = 0;
      o.layers.set(l);
      for (const c of o.children) go(c, l);
    };
    go(r.g, 1);
    h.scene.traverse((o) => {
      if (o.isLight) {
        o.layers.enable(1);
      }
    });
  }
  draw() {
    const h = this.h, R3 = h.renderer, c = h.cam, L = c.layers, G = h.ground;
    c.updateMatrixWorld();
    const k = this.sig(), fx2 = h.glow.intensity;
    if (k !== this.key) {
      this.key = k;
      this.n++;
      const W2 = h.canvas.width, H3 = h.canvas.height;
      if (this.rt.width !== W2 || this.rt.height !== H3) this.rt.setSize(W2, H3);
      this.tag();
      L.set(1);
      R3.shadowMap.needsUpdate = true;
      h.glow.intensity = 0;
      R3.setRenderTarget(this.rt);
      R3.render(h.scene, c);
      R3.setRenderTarget(null);
      h.glow.intensity = fx2;
    }
    if (h.big || (this.sh = !this.sh) || k !== this.k0) R3.shadowMap.needsUpdate = true;
    this.k0 = k;
    L.set(0);
    L.enable(2);
    const y = G.position.y, o = G.material.opacity;
    G.visible = true;
    G.position.y = 0.048;
    G.material.opacity = 0.15;
    R3.render(h.scene, c);
    G.visible = false;
    G.position.y = y;
    G.material.opacity = o;
    L.set(0);
    L.enable(1);
  }
};

// src/scenes.js
import * as THREE12 from "three";
var T2 = PI * 2;
var INK = ["#7dbdfc", "#ffb3c4", "#f7cf6b", "#8ccf9c", "#b9a8f0"];
var bell = (a, b, c, d, u) => ss(a, b, u) * (1 - ss(c, d, u));
var arm = (p, k, x, y, z, e = [1, -0.3, -0.3]) => k === "l" ? Object.assign(p, { lx: x, ly: y, lz: z, lex: e[0], ley: e[1], lez: e[2] }) : Object.assign(p, { rx_: x, ry_: y, rz_: z, rex: e[0], rey: e[1], rez: e[2] });
var SCENES = {
  dig: {
    ms: 1800,
    cam: [0.05, 1.68, 6.5, 0.02, 0.97, 0.1],
    yaw: 0,
    box: [0, 0.66],
    pose(u, p) {
      const a = u * T2 * 2, s = sin(a), d = abs(sin(a));
      p.hy = -0.1 + d * 0.012;
      p.lkn = p.rkn = 0.85;
      p.lgx = p.rgx = -0.55;
      p.lft = p.rft = -0.12;
      p.lgz = p.rgz = 0.07;
      p.hx = 0.1;
      p.cx = 0.4 + d * 0.05;
      p.cy = s * 0.17;
      p.cr = -s * 0.06;
      p.hr = s * 0.05;
      p.nx = 0.2 + sin(a * 2) * 0.045;
      p.ny = -s * 0.16;
      p.nr = s * 0.09;
      p.sq = -d * 0.015;
      arm(p, "l", 0.2 + 0.1 * max(0, s), 0.6 + 0.2 * max(0, s), 0.43);
      arm(p, "r", 0.2 + 0.1 * max(0, -s), 0.6 + 0.2 * max(0, -s), 0.43);
      p.lgrip = 0.3 + 0.4 * max(0, s);
      p.rgrip = 0.3 + 0.4 * max(0, -s);
    },
    face: (u) => ({ mouth: u > 0.5 && u < 0.8 ? "o" : "tongue", eye: "open", look: [sin(u * T2) * 0.3, 0.9], brow: 0.5, browy: 6 }),
    move(u, S) {
      S.show(S.box, 0, 0, 0.66);
      S.sheets.forEach((o, i) => {
        if (i > 7) {
          const q2 = [[-0.86, 0.55, 0.5], [0.84, 0.72, -0.7], [-0.6, 1.16, 1.9], [0.52, 1.2, 0.3]][i - 8];
          if (q2) S.show(o, q2[0], 0.012 + (i - 8) * 3e-3, q2[1], -PI / 2, 0, q2[2]);
          return;
        }
        const v = (u + i / 8) % 1, sd = i % 2 ? 1 : -1, vx = sd * (0.34 + i * 0.37 % 1 * 0.62), h = 1.1 + i * 0.61 % 1 * 0.62, y = 0.34 + h * 4 * v * (1 - v) * (1 - 0.1 * v) - 0.33 * v * v, k = ss(0, 0.1, v) * (1 - ss(0.9, 1, v));
        if (k < 0.02) return;
        S.show(o, vx * v * 1.05 + sd * 0.08, max(0.03, y), 0.62 + v * (i % 3 - 0.6) * 0.34, -0.5 + v * T2 * (i % 3 ? 1 : -1), sd * v * 2.4, sd * (0.3 + v * 3.2), k);
      });
    }
  },
  toss: {
    ms: 1900,
    cam: [0.16, 1.46, 6.9, 0.16, 1.1, 0],
    yaw: 0.52,
    at: [-0.42, 0],
    pose(u, p) {
      const w = bell(0.08, 0.3, 0.36, 0.46, u), f = bell(0.36, 0.47, 0.6, 0.82, u), g = bell(0, 0.1, 0.2, 0.32, u);
      p.cy = w * 0.42 - f * 0.34;
      p.cx = -w * 0.1 + f * 0.2 + g * 0.04;
      p.hr = w * 0.05 - f * 0.05;
      p.nx = -w * 0.05 + f * 0.04;
      p.ny = -w * 0.3 + f * 0.22;
      p.nr = -w * 0.05 + f * 0.07;
      p.sq = -w * 0.035 + f * 0.03;
      p.hy = -w * 0.03;
      p.rgx = -w * 0.1;
      p.rkn = w * 0.2;
      p.lgx = -f * 0.06;
      p.lgz = p.rgz = 0.06;
      const x = lerp(lerp(0.3, 0.5, w), 0.17, f), y = lerp(lerp(0.76, 1.17, w), 0.98, f), z = lerp(lerp(0.33, -0.02, w), 0.5, f);
      arm(p, "r", x, y, z, [1, -0.5 - w * 0.3, -0.3]);
      p.rgrip = 0.9 * (1 - ss(0.42, 0.47, u)) + 0.9 * ss(0.9, 1, u);
      p.ropen = f;
      arm(p, "l", lerp(0.37, 0.47, w + f * 0.5), lerp(0.6, 0.82, w), lerp(0.14, 0.22, w), [1, -0.2, -0.5]);
      const j = bell(0.7, 0.78, 0.82, 0.93, u);
      p.py = j * 0.07;
      p.lkn = j * 0.3;
      p.rkn = max(p.rkn, j * 0.3);
    },
    face: (u) => u > 0.64 && u < 0.97 ? { eye: "happy", mouth: "laugh", browy: 8, blush: 1.4 } : { eye: "open", mouth: u > 0.3 ? "o" : "cat", brow: -0.5, look: [0.4, 0.1] },
    move(u, S) {
      const hit = u > 0.7 ? sin((u - 0.7) / 0.3 * PI * 3) * (1 - (u - 0.7) / 0.3) : 0;
      S.show(S.bin, 0.84, 0, 0.22, 0, 0, hit * 0.07);
      S.bin.scale.set(1 + hit * 0.045, 1 - hit * 0.06, 1 + hit * 0.045);
      const b = S.ball;
      if (u < 0.44 || u > 0.93) {
        const h = S.hand("R");
        S.show(b, h.x, h.y, h.z, 0.5, 0.4, 0.2, u > 0.93 ? ss(0.93, 1, u) : 1);
      } else if (u < 0.71) {
        const v = (u - 0.44) / 0.27, h = S.rel;
        S.show(b, lerp(h.x, 0.84, v), lerp(h.y, 0.52, v) + 4 * 0.52 * v * (1 - v), lerp(h.z, 0.22, v), v * 7, v * 5, 1);
      }
      [[-0.8, 0.52, 0.4], [0.38, 0.8, -0.6]].forEach((q2, i) => S.show(S.sheets[i], q2[0], 0.012 + i * 4e-3, q2[1], -PI / 2, 0, q2[2]));
    }
  },
  stow: {
    ms: 2100,
    cam: [0.05, 1.74, 6.9, 0.02, 1.04, 0.1],
    yaw: 0,
    box: [0, 0.68],
    pose(u, p) {
      const d = bell(0.3, 0.52, 0.6, 0.8, u), t = bell(0.72, 0.78, 0.9, 0.98, u), k = abs(sin((u - 0.74) / 0.22 * PI * 2)) * t;
      p.cx = d * 0.38 + t * 0.12;
      p.hy = -d * 0.09;
      p.lkn = p.rkn = d * 0.72;
      p.lgx = p.rgx = -d * 0.46;
      p.lft = p.rft = -d * 0.1;
      p.nx = 0.06 + d * 0.14 - t * 0.05;
      p.nr = sin(u * T2) * 0.05;
      p.cr = -sin(u * T2) * 0.03;
      p.sq = -d * 0.02 + t * 0.012;
      p.lgz = p.rgz = 0.05;
      const x = lerp(0.17, 0.3, t), y = lerp(lerp(0.86, 0.62, d), 0.72 - k * 0.1, t), z = lerp(lerp(0.4, 0.46, d), 0.4, t);
      arm(p, "l", x, y, z, [1, -0.6, -0.1]);
      arm(p, "r", x, y, z, [1, -0.6, -0.1]);
      p.lgrip = p.rgrip = 0.4 * (1 - t);
      p.lopen = p.ropen = t;
    },
    face: (u) => u > 0.66 && u < 0.98 ? { eye: "happy", mouth: "smile", blush: 1.4, browy: 6 } : { eye: "open", mouth: "smile", look: [0, u > 0.25 ? 0.8 : 0.4] },
    move(u, S) {
      S.show(S.box, 0, 0, 0.68);
      const k = u < 0.12 ? ss(0, 0.12, u) : 1, L = S.hand("L"), R3 = S.hand("R"), x = (L.x + R3.x) / 2, y = (L.y + R3.y) / 2, z = (L.z + R3.z) / 2 + 0.05, d = ss(0.55, 0.66, u);
      if (u < 0.68) S.show(S.file, x, lerp(y + 0.06, 0.24, d), lerp(z, 0.68, d), -0.25 * (1 - d), 0, 0, k);
    }
  }
};
var Stage = class {
  constructor(h) {
    this.h = h;
    const M = h.room3.M, g = this.g = new THREE12.Group(), mk = (f) => {
      const k = new Kit(), o = new THREE12.Group();
      f(k);
      k.into(o, M);
      g.add(o);
      return o;
    }, BR = tone("#d3a06d", "#e9c297", 0, 0.46), W2 = 1.02, D = 0.6, H3 = 0.42;
    this.box = mk((k) => {
      k.add("matte", box(W2, 0.03, D, 0.012), "#b98a5c", [0, 0.02, 0]);
      for (const s of [-1, 1]) {
        k.add("matte", box(W2, H3, 0.03, 0.012), BR, [0, H3 / 2, s * D / 2]);
        k.add("matte", box(0.03, H3, D, 0.012), BR, [s * W2 / 2, H3 / 2, 0]);
        k.add("matte", box(0.21, 0.022, D * 0.95, 0.01), "#efcfa6", [s * (W2 / 2 + 0.085), H3 - 0.055, 0], [0, 0, -s * 0.62]);
      }
      k.add("matte", box(W2 * 0.95, 0.022, 0.19, 0.01), "#efcfa6", [0, H3 - 0.055, D / 2 + 0.075], [0.72, 0, 0]);
      k.add("matte", box(0.1, 0.2, 6e-3, 2e-3), "#f7e3bd", [0, 0.1, D / 2 + 0.017]);
      for (const s of [-1, 1]) k.add("matte", new THREE12.SphereGeometry(0.034, 14, 10), "#ff9fb0", [s * 0.022 + 0.32, 0.19, D / 2 + 0.012], [0, 0, 0], [1, 1, 0.3]);
      k.add("matte", new THREE12.ConeGeometry(0.05, 0.062, 16), "#ff9fb0", [0.32, 0.15, D / 2 + 0.012], [PI, 0, 0], [1, 1, 0.3]);
      for (let i = 0; i < 7; i++) k.add("matte", box(W2 * 0.8, 0.3, 0.012, 4e-3), i % 2 ? "#fffdf6" : "#eef3fc", [(i % 3 - 1) * 0.04, 0.2 + i % 3 * 0.035, -D * 0.36 + i * D * 0.115], [(i % 2 - 0.5) * 0.18, 0, (i % 3 - 1) * 0.07]);
    });
    this.bin = mk((k) => {
      k.add("gloss", lathe([[0, 0.01], [0.2, 0.01], [0.225, 0.03], [0.285, 0.5], [0.3, 0.515], [0.29, 0.53], [0.268, 0.515], [0.21, 0.06], [0, 0.05]], 48), tone("#7dbdfc", "#b9dcff", 0, 0.5));
      k.add("gloss", new THREE12.TorusGeometry(0.288, 0.022, 12, 48), "#ffffff", [0, 0.515, 0], [PI / 2, 0, 0]);
      for (const s of [-1, 1]) k.add("matte", new THREE12.SphereGeometry(0.018, 12, 10), "#33588a", [s * 0.066, 0.3, 0.252], [0, 0, 0], [1, 1.25, 0.5]);
      k.add("matte", new THREE12.TorusGeometry(0.03, 8e-3, 8, 16, PI), "#33588a", [0, 0.272, 0.256], [0, 0, PI]);
      for (const s of [-1, 1]) k.add("matte", new THREE12.SphereGeometry(0.024, 12, 10), "#ffb3c4", [s * 0.115, 0.262, 0.232], [0, s * 0.4, 0], [1, 0.6, 0.3]);
    });
    this.ball = mk((k) => {
      const b = new THREE12.IcosahedronGeometry(0.105, 2), q2 = b.attributes.position, v = V3();
      for (let i = 0; i < q2.count; i++) {
        v.fromBufferAttribute(q2, i);
        const n = 1 + 0.13 * sin(v.x * 61 + v.y * 23) * cos(v.z * 53 - v.y * 37);
        q2.setXYZ(i, v.x * n, v.y * n, v.z * n);
      }
      b.computeVertexNormals();
      k.add("matte", b, "#fffdf8");
    });
    this.sheets = Array.from({ length: 12 }, (_, i) => mk((k) => {
      const c = INK[i % 5];
      k.add("matte", box(0.27, 0.35, 0.01, 4e-3), i % 4 === 3 ? "#fff3cf" : "#ffffff");
      for (const s of [-1, 1]) {
        k.add("matte", box(0.1, 0.028, 3e-3, 1e-3), c, [-0.055, 0.115, s * 6e-3]);
        for (let j = 0; j < 3; j++) k.add("matte", box(j === 2 ? 0.11 : 0.19, 0.014, 3e-3, 1e-3), "#c3cde2", [j === 2 ? -0.04 : 0, 0.05 - j * 0.052, s * 6e-3]);
      }
    }));
    this.file = mk((k) => {
      k.add("gloss", box(0.36, 0.29, 0.035, 0.014), "#8cc6fb");
      k.add("gloss", box(0.14, 0.06, 0.033, 0.014), "#8cc6fb", [-0.095, 0.155, 0]);
      k.add("matte", box(0.31, 0.27, 0.014, 4e-3), "#ffffff", [0, 0.03, -0.01]);
      k.add("gloss", box(0.36, 0.245, 0.016, 8e-3), "#b9dcff", [0, -0.02, 0.022]);
    });
    h.scene.add(g);
    this.cam = new THREE12.PerspectiveCamera(24, 1, 0.5, 60);
  }
  hide() {
    for (const o of this.g.children) o.visible = false;
  }
  show(o, x, y, z, a = 0, b = 0, c = 0, s = 1) {
    o.visible = true;
    o.position.set(x, y, z);
    o.rotation.set(a, b, c);
    o.scale.setScalar(s);
  }
  hand(k) {
    const b = this.h.b["hand" + k];
    b.updateWorldMatrix(true, false);
    return b.localToWorld(V3(0, -0.07, 0.02));
  }
};
function shoot(h, name, u, ctx, x, y, px, phones = !!h.outfit.headphones) {
  const F3 = SCENES[name], R3 = h.renderer, cv2 = h.canvas, S = h.stage3 ??= new Stage(h), S0 = min(cv2.width, cv2.height, px), pr = R3.getPixelRatio();
  const keep = { state: h.state, st: h.st, bl: h.bl, fo: h.fo, sp: h.sp, seat: h.seat, pops: h.pops, wig: h.wig, pat: h.pat, yaw: h.yaw, tyaw: h.tyaw, cur: h.cur, tune1: h.tune1, held: h.held, falling: h.falling, tail: h.tail }, was = [], hide = (o) => {
    was.push([o, o.visible]);
    o.visible = false;
  };
  const lit = [...h.pl, h.key, h.rim, h.fill].map((l) => [l, l.intensity]), kc = h.key.color.clone(), env2 = h.scene.environmentIntensity, gp = h.ground.position.clone(), go = h.ground.material.opacity, gs = h.ground.scale.clone(), rp = h.root.position.clone(), ry = h.root.rotation.y, rs = h.root.scale.x, sw = h.sp.sway.clone(), kp = h.key.position.clone(), kt = h.key.target.position.clone();
  try {
    const at = F3.at || [0, 0], thru = { apply: (p) => p };
    Object.assign(h, { st: u, bl: thru, fo: thru, pops: [], seat: false, wig: 0, pat: 0, tune1: null, held: null, falling: false, tail: null, state: "film" });
    h.sp = { ...keep.sp, ax: 0, az: 0, sx: -0.03, sz: 0, swing: 0, sq: 0, lhx: 0, lhy: 0, hood: h.hooded ? 1 : 0, phones: phones ? 1 : 0 };
    h.sp.sway.set(0, 0, 0);
    h.filming = F3;
    for (const o of h.scene.children) if (!o.isLight && o !== h.root && o !== h.ground && o !== S.g && !lit.some((l) => l[0].target === o)) hide(o);
    for (const o of Object.values(h.life.held)) hide(o);
    S.g.visible = true;
    S.hide();
    h.ground.visible = true;
    h.root.position.set(at[0], 0, at[1]);
    h.root.rotation.y = F3.yaw;
    h.root.scale.setScalar(1);
    h.wear();
    h.pose(0);
    h.console.visible = h.pillow.visible = false;
    h.root.updateMatrixWorld(true);
    if (F3.at) {
      if (!S.rel) {
        const p = u;
        h.st = 0.44;
        h.pose(0);
        h.root.updateMatrixWorld(true);
        S.rel = S.hand("R");
        h.st = p;
        h.pose(0);
        h.root.updateMatrixWorld(true);
      }
    }
    F3.move(u, S);
    h.face.draw({ eye: "open", mouth: "smile", blush: 1, brow: 0, browy: 0, blink: 0, pop: 1, mpop: 1, t: 0, ...((f) => ({ ...f, lx: f.look?.[0] || 0, ly: f.look?.[1] || 0 }))(F3.face(u)) });
    for (const l of h.pl) l.intensity = 0;
    h.key.intensity = 0.84;
    h.key.color.set("#fff6ee");
    h.scene.environmentIntensity = 0.56;
    h.ground.position.set(0, 0, 0);
    h.ground.scale.setScalar(1);
    h.ground.material.opacity = 0.15;
    h.key.target.position.set(0, 0.95, 0);
    h.key.position.set(-1.7, 5.15, 3.6);
    const c = S.cam, q2 = F3.cam;
    c.position.set(q2[0], q2[1], q2[2]);
    c.lookAt(q2[3], q2[4], q2[5]);
    c.layers.set(0);
    c.layers.enable(1);
    R3.setRenderTarget(null);
    R3.setViewport(0, 0, S0 / pr, S0 / pr);
    R3.setScissor(0, 0, S0 / pr, S0 / pr);
    R3.setScissorTest(true);
    R3.render(h.scene, c);
    ctx.drawImage(cv2, 0, cv2.height - S0, S0, S0, x, y, px, px);
  } finally {
    R3.setScissorTest(false);
    R3.setViewport(0, 0, cv2.width / pr, cv2.height / pr);
    h.filming = null;
    S.g.visible = false;
    for (const [o, v] of was.reverse()) o.visible = v;
    for (const [l, i] of lit) l.intensity = i;
    h.key.color.copy(kc);
    h.scene.environmentIntensity = env2;
    h.ground.position.copy(gp);
    h.ground.scale.copy(gs);
    h.ground.material.opacity = go;
    h.key.position.copy(kp);
    h.key.target.position.copy(kt);
    Object.assign(h, keep);
    h.sp.sway.copy(sw);
    h.root.position.copy(rp);
    h.root.rotation.y = ry;
    h.root.scale.setScalar(rs);
    h.wear();
    h.pose(0);
    h.scene.updateMatrixWorld(true);
    if (h.fs) h.face.draw(h.fs);
    h.draw();
  }
}

// src/wear.js
import * as THREE13 from "three";
import { mergeGeometries as mergeGeometries2 } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry as RoundedBoxGeometry3 } from "three/addons/geometries/RoundedBoxGeometry.js";
var CATALOG = [
  { key: "top", name: "เสื้อ", color: "coat", items: [{ id: "hoodie", name: "ฮู้ดขนนุ่ม", hood: true }, { id: "sweater", name: "ไหมพรมลายเปีย" }, { id: "tee", name: "เสื้อยืด" }, { id: "raincoat", name: "เสื้อกันฝน", hood: true }, { id: "suit", name: "สูทผูกไท" }, { id: "cardigan", name: "คาร์ดิแกน" }, { id: "varsity", name: "แจ็กเก็ตวาร์ซิตี้" }, { id: "shirt", name: "เชิ้ตโอเวอร์ไซซ์" }, { id: "trench", name: "โค้ตยาว" }, { id: "hanbok", name: "เสื้อฮันบก" }, { id: "blouse", name: "เบลาส์คอโบว์" }, { id: "offknit", name: "ไหมพรมเปิดไหล่" }, { id: "cami", name: "สายเดี่ยว" }, { id: "tweed", name: "แจ็กเก็ตทวีด" }, { id: "sundress", name: "เดรสสายเดี่ยว", full: true }, { id: "doll", name: "เดรสแขนตุ๊กตา", full: true }, { id: "shirtdress", name: "เดรสเชิ้ต", full: true }, { id: "gown", name: "ราตรีฟูฟ่อง", full: true }] },
  { key: "bottom", name: "ท่อนล่าง", color: "pants", items: [{ id: "long", name: "ขายาว" }, { id: "shorts", name: "ขาสั้น" }, { id: "overalls", name: "เอี๊ยม" }, { id: "slacks", name: "สแล็ค" }, { id: "wide", name: "ขากว้าง" }, { id: "pleated", name: "กระโปรงพลีต" }, { id: "chima", name: "กระโปรงฮันบก" }, { id: "aline", name: "กระโปรงทรงเอ" }, { id: "flare", name: "กระโปรงยาวบาน" }, { id: "tier", name: "กระโปรงระบาย" }] },
  { key: "shoes", name: "รองเท้า", color: "boots", items: [{ id: "boots", name: "บูต" }, { id: "sneakers", name: "ผ้าใบ" }, { id: "slides", name: "แตะสวม" }, { id: "flipflops", name: "แตะหูคีบ" }, { id: "slippers", name: "สลิปเปอร์กระต่าย" }, { id: "loafers", name: "โลฟเฟอร์" }, { id: "hightops", name: "ผ้าใบหุ้มข้อ" }, { id: "mary", name: "แมรี่เจน" }, { id: "ballet", name: "บัลเลต์ผูกโบว์" }, { id: "heels", name: "ส้นเตี้ย" }, { id: "platform", name: "รัดส้นพื้นหนา" }, { id: "longboots", name: "บูตยาว" }] },
  { key: "sock", name: "ถุงเท้า", color: "sockColor", items: [{ id: "none", name: "ไม่ใส่" }, { id: "tights", name: "ถุงน่อง" }, { id: "knee", name: "ถุงเท้ายาว" }, { id: "lace", name: "ถุงเท้าลูกไม้" }] },
  { key: "hat", name: "หมวก", color: "hatColor", items: [{ id: "none", name: "ไม่ใส่" }, { id: "beanie", name: "ไหมพรมมีปอม" }, { id: "bucket", name: "บักเก็ต" }, { id: "cap", name: "แก๊ป" }, { id: "beret", name: "เบเรต์" }, { id: "straw", name: "หมวกสาน" }, { id: "santa", name: "ซานต้า" }, { id: "bunny", name: "หูกระต่าย" }, { id: "flower", name: "มงกุฎดอกไม้" }, { id: "crown", name: "มงกุฎ" }] },
  { key: "acc", name: "ผมและหู", color: "accColor", items: [{ id: "none", name: "ไม่ใส่" }, { id: "ribbon", name: "ที่คาดผมโบว์" }, { id: "clip", name: "กิ๊บติดผม" }, { id: "pearl", name: "ต่างหูมุก" }, { id: "star", name: "ต่างหูดาว" }] },
  { key: "glasses", name: "แว่น", color: "glassColor", items: [{ id: "none", name: "ไม่ใส่" }, { id: "round", name: "กลม" }, { id: "square", name: "เหลี่ยม" }, { id: "sun", name: "กันแดด" }] },
  { key: "neck", name: "คอ", color: "neckColor", items: [{ id: "none", name: "ไม่ใส่" }, { id: "scarf", name: "ผ้าพันคอ" }, { id: "bow", name: "โบว์" }, { id: "pearls", name: "สร้อยมุก" }, { id: "choker", name: "โชกเกอร์" }] },
  { key: "bag", name: "กระเป๋า", color: "bagColor", items: [{ id: "none", name: "ไม่ถือ" }, { id: "cross", name: "สะพายข้าง" }, { id: "hand", name: "กระเป๋าถือ" }, { id: "tote", name: "โท้ต" }, { id: "clutch", name: "คลัตช์หัวใจ" }] },
  { key: "back", name: "หลัง", color: "backColor", items: [{ id: "none", name: "ไม่ใส่" }, { id: "backpack", name: "เป้" }, { id: "wings", name: "ปีกปุย" }] },
  { key: "pattern", name: "ลายเสื้อ", color: "patternColor", items: [{ id: "none", name: "ไม่มีลาย" }, { id: "stripe", name: "ริ้ว" }, { id: "dot", name: "จุด" }, { id: "check", name: "ตาราง" }, { id: "star", name: "ดาว" }, { id: "heart", name: "หัวใจ" }, { id: "cloud", name: "เมฆ" }, { id: "floral", name: "ดอกไม้เล็ก" }] }
];
var COLORS = {
  coat: ["#f4f6fb", "#fdf1dc", "#8fd9d5", "#8fbdf0", "#ffc2d1", "#cdbbf5", "#ffe08a", "#a9d8a0", "#e8705f", "#3d4560", "#2b2d36", "#8b909e", "#c9a27a", "#7a3f4a"],
  pants: ["#58555c", "#2f3a55", "#c8b79c", "#e9ecf3", "#6e8fb8", "#7a5a4a", "#8fbdf0", "#ffc2d1", "#2b2d36", "#d9607a", "#8b909e"],
  boots: ["#f1f3f9", "#6fd0cb", "#ffd35c", "#ff9fae", "#8a6248", "#3a3f52", "#7fb0f0", "#24252c", "#ffc2d1"],
  hair: ["#fbfcff", "#f6dfae", "#c98d5a", "#5b4438", "#34343f", "#f5b3c8", "#a9c6f5", "#bfe5cf", "#c9583f", "#8f7fc9", "#8b909e"],
  eyes: ["#7a6a66", "#4b3a36", "#4a7fc0", "#3fa59a", "#5f9a55", "#8a62c4", "#b9762f", "#c0505e"],
  skin: ["#fff0e6", "#ffe3cf", "#f7d0b2", "#e8b48e", "#cf946c", "#a96f4c", "#7f4f37", "#5a3728"],
  hatColor: ["#8fbdf0", "#ffffff", "#ffc2d1", "#ffe08a", "#e8544f", "#a9d8a0", "#cdbbf5", "#c9a27a", "#3d4560"],
  glassColor: ["#4a4650", "#c98d5a", "#8fbdf0", "#ff9fae", "#f4f6fb", "#e8b84a"],
  neckColor: ["#e8705f", "#8fbdf0", "#ffe08a", "#f4f6fb", "#a9d8a0", "#cdbbf5", "#3d4560"],
  backColor: ["#ffffff", "#ffe08a", "#8fbdf0", "#ffc2d1", "#a9d8a0", "#c98d5a", "#3d4560"],
  patternColor: ["#8fbdf0", "#ffffff", "#ff9fae", "#ffd35c", "#8fcf9c", "#b9a2f0", "#3d4560"],
  sockColor: ["#ffffff", "#34343f", "#ffc2d1", "#8b909e", "#c9a27a", "#3d4560", "#7a3f4a"],
  bagColor: ["#c98d5a", "#2b2d36", "#ffc2d1", "#f4f6fb", "#8fbdf0", "#ffe08a", "#a9d8a0", "#e8544f"],
  accColor: ["#ff9fae", "#ffffff", "#8fbdf0", "#ffe08a", "#cdbbf5", "#e8544f", "#2b2d36"]
};
var HAIRS = [{ id: "soft", name: "สั้นฟู", ahoge: 1 }, { id: "twoblock", name: "ทูบล็อก" }, { id: "comma", name: "คอมม่า" }, { id: "mash", name: "มัชรูม" }, { id: "crop", name: "ซอยสั้น" }, { id: "slick", name: "เสยเปิดหน้า" }, { id: "part", name: "แสกกลาง" }, { id: "wolf", name: "วูล์ฟคัท", ahoge: 1 }, { id: "curly", name: "หยิกฟู" }, { id: "bob", name: "บ๊อบ" }, { id: "long", name: "ยาวตรง" }, { id: "wave", name: "ยาวลอน" }, { id: "pony", name: "หางม้า" }, { id: "buns", name: "ดังโงะคู่" }, { id: "twin", name: "แกละ" }];
var DEFAULT_OUTFIT = { style: "soft", top: "hoodie", bottom: "long", shoes: "boots", hat: "none", glasses: "none", neck: "none", back: "none", bag: "none", sock: "none", acc: "none", pattern: "none", accent: "#e8ebf3", lash: true, cheeks: true, hood: false, headphones: false, ...Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, v[0]])) };
var TRAITS = ["skin", "eyes", "style", "hair", "lash", "cheeks"];
var HOODED = new Set(CATALOG[0].items.filter((i) => i.hood).map((i) => i.id));
var two = (...a) => a.flatMap((k) => [k + "L", k + "R"]);
var TOPS = {
  hoodie: { coat: ["coat", "collar", ...two("sleeve"), "metal", "string"], thick: 1, hood: 1, out: 0.395 },
  raincoat: { coat: ["coat", "collar", ...two("sleeve"), "metal", "string"], thick: 1, hood: 1, out: 0.395 },
  sweater: { coat: ["sweater", ...two("swSlv")], tuck: 0.024 },
  tee: { coat: ["tee", ...two("teeSlv")], skin: two("arm"), tuck: 6e-3 },
  shirt: { coat: ["shirt", ...two("shSlv")], tuck: 0.016 },
  suit: { coat: ["blazer", ...two("jkSlv")], inner: ["shirt"], trim: ["tie"], thick: 1, out: 0.395 },
  cardigan: { coat: ["cardi", ...two("swSlv")], inner: ["tee"], thick: 1, out: 0.425 },
  varsity: { coat: ["varsity"], inner: two("jkSlv"), trim: ["vaRib"], thick: 1, out: 0.415 },
  trench: { coat: ["trench", ...two("jkSlv")], inner: ["shirt"], thick: 1, out: 0.255 },
  hanbok: { coat: ["jeogori", ...two("jeoSlv")], inner: ["dong"], trim: ["goreum"], under: "tee", tuck: 0 },
  // รุ่น 11 · full = ชุดกระโปรงคลุมท่อนล่าง · bust = เห็นผิวช่วงไหล่ · tc = สีขอบ (deep = เข้มกว่าสีชุด) · wide = กางแขนออกให้พ้นกระโปรง
  blouse: { coat: ["blouse", ...two("blSlv")], trim: ["blBow"], tuck: 0.012 },
  offknit: { coat: ["offknit", ...two("offSlv")], skin: ["bust", ...two("arm")], bust: 1, tuck: 0.024 },
  cami: { coat: ["cami"], skin: ["bust", ...two("arm")], bust: 1, tuck: 8e-3 },
  tweed: { coat: ["tweed", ...two("jkSlv")], inner: ["tee"], trim: ["twTrim"], tc: "edge", thick: 1, out: 0.47 },
  sundress: { coat: ["sun"], trim: ["sash"], skin: ["bust", ...two("arm")], bust: 1, tc: "deep", full: 1, wide: 0.035 },
  doll: { coat: ["doll", ...two("puffSlv")], inner: ["dollCol"], trim: ["dollSash"], skin: two("arm"), tc: "deep", full: 1, wide: 0.035 },
  shirtdress: { coat: ["shirtd", ...two("shSlv")], trim: ["belt"], tc: "#8a6248", full: 1 },
  gown: { coat: ["gown"], skin: ["bust", ...two("arm")], bust: 1, full: 1, wide: 0.1 }
};
var BOTTOMS = { long: ["pants"], shorts: ["shorts"], overalls: ["overall"], slacks: ["slacks"], wide: ["wide"], pleated: ["pleat"], chima: ["chima"], aline: ["aline"], flare: ["flare"], tier: ["tier"] };
var SKIRTS = /* @__PURE__ */ new Set(["pleated", "chima", "aline", "flare", "tier"]);
var LEGGY = /* @__PURE__ */ new Set(["shorts", ...SKIRTS]);
var WIDE = { flare: 0.03, tier: 0.03, chima: 0.03 };
var SHOES = { boots: two("boot"), sneakers: two("sneak"), slides: two("slide", "foot"), flipflops: two("flip", "foot"), slippers: two("slip", "foot"), loafers: two("loafer"), hightops: two("high"), mary: two("mary", "mfoot"), ballet: two("ballet", "mfoot"), heels: two("heel", "hfoot"), platform: two("platform", "foot"), longboots: two("lboot") };
var LIFT = { heels: 0.045, platform: 0.04 };
var SOCKS = { knee: two("ksock"), lace: two("lsock") };
function partsOf(f) {
  const T3 = TOPS[f.top], long = !T3.full && (f.bottom === "slacks" || f.bottom === "wide"), on = /* @__PURE__ */ new Set([...T3.coat, ...T3.inner || [], ...T3.trim || [], ...T3.skin || [], ...T3.full ? [] : BOTTOMS[f.bottom], ...SHOES[f.shoes], ...SOCKS[f.sock] || []]);
  if (T3.full || LEGGY.has(f.bottom) || f.shoes !== "boots" && !long) on.add("legs");
  if (T3.under) on.add(T3.under);
  return on;
}
var SETS = [
  { id: "suit", name: "สูทเข้ม", outfit: { top: "suit", coat: "#2b2d36", bottom: "slacks", pants: "#2b2d36", shoes: "loafers", boots: "#24252c" } },
  { id: "school", name: "นักเรียนเกาหลี", outfit: { top: "suit", coat: "#2f3a55", bottom: "pleated", pants: "#8b909e", shoes: "loafers", boots: "#24252c" } },
  { id: "hanbok", name: "ฮันบก", outfit: { top: "hanbok", coat: "#fdf1dc", bottom: "chima", pants: "#d9607a", shoes: "flipflops", boots: "#ffc2d1", hat: "flower", hatColor: "#ffc2d1" } },
  { id: "cafe", name: "คาเฟ่โซล", outfit: { top: "cardigan", coat: "#8fbdf0", bottom: "wide", pants: "#e9ecf3", shoes: "hightops", boots: "#3a3f52", hat: "beret", hatColor: "#c9a27a" } },
  { id: "varsity", name: "วาร์ซิตี้", outfit: { top: "varsity", coat: "#2f5a4a", bottom: "wide", pants: "#58555c", shoes: "sneakers", boots: "#f1f3f9", hat: "cap", hatColor: "#3d4560" } },
  { id: "winter", name: "โค้ตหน้าหนาว", outfit: { top: "trench", coat: "#c9a27a", bottom: "slacks", pants: "#58555c", shoes: "loafers", boots: "#8a6248", neck: "scarf", neckColor: "#f4f6fb" } },
  { id: "home", name: "อยู่บ้าน", outfit: { top: "shirt", coat: "#cdbbf5", pattern: "stripe", patternColor: "#ffffff", bottom: "shorts", pants: "#e9ecf3", shoes: "slippers", boots: "#ffc2d1" } },
  { id: "beach", name: "ไปทะเล", outfit: { top: "tee", coat: "#8fd9d5", pattern: "cloud", patternColor: "#ffffff", bottom: "shorts", pants: "#c8b79c", shoes: "flipflops", boots: "#ffd35c", hat: "straw", hatColor: "#e8705f", glasses: "sun" } },
  { id: "date", name: "ไปเดต", outfit: { top: "sundress", coat: "#ffc2d1", pattern: "floral", patternColor: "#ffffff", shoes: "ballet", boots: "#ff9fae", acc: "ribbon", accColor: "#ff9fae", neck: "pearls", neckColor: "#f4f6fb", bag: "hand", bagColor: "#f4f6fb" } },
  { id: "brunch", name: "ไปคาเฟ่", outfit: { top: "offknit", coat: "#fdf1dc", bottom: "aline", pants: "#c98d5a", shoes: "longboots", boots: "#8a6248", hat: "beret", hatColor: "#c9a27a", acc: "pearl", bag: "cross", bagColor: "#c98d5a" } },
  { id: "work", name: "ไปทำงาน", outfit: { top: "blouse", coat: "#f4f6fb", bottom: "slacks", pants: "#3d4560", shoes: "heels", boots: "#24252c", bag: "tote", bagColor: "#c98d5a", acc: "pearl" } },
  { id: "party", name: "งานเลี้ยง", outfit: { top: "gown", coat: "#8fbdf0", shoes: "heels", boots: "#f1f3f9", neck: "pearls", neckColor: "#f4f6fb", acc: "star", accColor: "#ffe08a", bag: "clutch", bagColor: "#f4f6fb" } },
  { id: "picnic", name: "ปิกนิก", outfit: { top: "doll", coat: "#ffe08a", pattern: "check", patternColor: "#ffffff", shoes: "mary", boots: "#8a6248", sock: "lace", hat: "straw", hatColor: "#e8705f", bag: "tote", bagColor: "#f4f6fb" } },
  { id: "tweed", name: "ทวีดคุณหนู", outfit: { top: "tweed", coat: "#ffc2d1", bottom: "aline", pants: "#ffc2d1", shoes: "mary", boots: "#24252c", sock: "tights", sockColor: "#ffffff", acc: "ribbon", accColor: "#2b2d36", bag: "cross", bagColor: "#2b2d36" } },
  { id: "street", name: "เที่ยวเมือง", outfit: { top: "cami", coat: "#2b2d36", bottom: "tier", pants: "#cdbbf5", shoes: "platform", boots: "#2b2d36", neck: "choker", neckColor: "#3d4560", acc: "star", accColor: "#ffffff", bag: "cross", bagColor: "#f4f6fb" } },
  { id: "stroll", name: "เดินเล่นยามเย็น", outfit: { top: "shirtdress", coat: "#8fbdf0", pattern: "stripe", patternColor: "#ffffff", shoes: "loafers", boots: "#8a6248", sock: "knee", sockColor: "#ffffff", acc: "clip", accColor: "#ffe08a", bag: "tote", bagColor: "#c98d5a" } }
];
var tidy = (o) => {
  for (const s of CATALOG) if (!s.items.some((i) => i.id === o[s.key])) o[s.key] = DEFAULT_OUTFIT[s.key];
  if (!HAIRS.some((h) => h.id === o.style)) o.style = "soft";
  return o;
};
var PT = {};
function patternTex(n) {
  if (PT[n]) return PT[n];
  const S = 256, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, S, S);
  g.fillStyle = "#fff";
  const at = (f, r) => {
    for (const [x, y] of [[64, 64], [192, 192]]) {
      g.save();
      g.translate(x, y);
      g.scale(r, r);
      g.beginPath();
      f();
      g.fill();
      g.restore();
    }
  };
  if (n === "stripe") g.fillRect(0, 64, S, 104);
  if (n === "check") {
    g.globalAlpha = 0.5;
    g.fillRect(0, 0, 128, S);
    g.fillRect(0, 0, S, 128);
    g.globalAlpha = 1;
  }
  if (n === "dot") at(() => g.arc(0, 0, 1, 0, 7), 36);
  if (n === "star") at(() => {
    for (let i = 0; i < 10; i++) {
      const a = i * PI / 5, r = i % 2 ? 0.52 : 1;
      g.lineTo(sin(a) * r, -cos(a) * r);
    }
    g.closePath();
    g.lineJoin = "round";
    g.lineWidth = 0.3;
    g.strokeStyle = "#fff";
    g.stroke();
  }, 46);
  if (n === "heart") at(() => {
    g.moveTo(0, 1);
    g.bezierCurveTo(-1.7, -0.1, -1, -1.25, 0, -0.45);
    g.bezierCurveTo(1, -1.25, 1.7, -0.1, 0, 1);
  }, 44);
  if (n === "cloud") at(() => {
    for (const [x, y, r] of [[-0.75, 0.22, 0.42], [-0.2, -0.12, 0.58], [0.45, 0, 0.46], [0.9, 0.28, 0.34], [0.1, 0.3, 0.4]]) {
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, 7);
    }
  }, 48);
  if (n === "floral") for (const [x, y, r, a] of [[48, 40, 25, 0], [176, 24, 17, 0.5], [112, 112, 17, 0.3], [212, 108, 25, 0.9], [36, 172, 17, 0.2], [150, 196, 25, 0.6], [232, 208, 13, 0.1], [86, 226, 11, 0.4]]) {
    for (let i = 0; i < 5; i++) {
      const q2 = a + i * 2 * PI / 5;
      g.beginPath();
      g.arc(x + sin(q2) * r * 0.62, y + cos(q2) * r * 0.62, r * 0.46, 0, 7);
      g.fill();
    }
    g.fillStyle = "#000";
    g.beginPath();
    g.arc(x, y, r * 0.24, 0, 7);
    g.fill();
    g.fillStyle = "#fff";
  }
  const t = new THREE13.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE13.RepeatWrapping;
  t.anisotropy = 4;
  return PT[n] = t;
}
var sph2 = (r, n = 24) => new THREE13.SphereGeometry(r, n, n * 0.7 | 0);
var box2 = (w, h, d, r) => new RoundedBoxGeometry3(w, h, d, 4, min(r, w / 2.01, h / 2.01, d / 2.01));
var tor = (R3, r, a = 14, b = 56) => new THREE13.TorusGeometry(R3, r, a, b).rotateX(PI / 2);
var tube2 = (p, r, n = 40, m = 10, closed = false) => new THREE13.TubeGeometry(new THREE13.CatmullRomCurve3(p.map((q2) => V3(...q2)), closed), n, r, m, closed);
var lathe2 = (p, n = 72, k = 36) => new THREE13.LatheGeometry(new THREE13.SplineCurve(p.map((q2) => new THREE13.Vector2(...q2))).getPoints(k), n);
var bend = (g, f) => {
  const P3 = g.attributes.position, v = V3(0, 0, 0);
  for (let i = 0; i < P3.count; i++) {
    v.fromBufferAttribute(P3, i);
    f(v, i);
    P3.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};
var put = (g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => g.applyMatrix4(new THREE13.Matrix4().compose(V3(...p), new THREE13.Quaternion().setFromEuler(new THREE13.Euler(...r)), V3(...s)));
var petal = (n, R3, r, x) => {
  const o = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI;
    o.push(put(sph2(r, 10), [sin(a) * R3, cos(a) * R3, 0], [0, 0, 0], [1, 1, 0.55]));
  }
  return o.map((g) => put(g, ...x));
};
var Kit2 = class {
  constructor(M) {
    this.M = M;
    this.l = {};
  }
  add(k, ...g) {
    for (let q2 of g) {
      if (!q2.index) {
        const c = q2.attributes.position.count, ix = new Uint16Array(c);
        for (let i = 0; i < c; i++) ix[i] = i;
        q2.setIndex(new THREE13.BufferAttribute(ix, 1));
      }
      for (const a of Object.keys(q2.attributes)) if (a !== "position" && a !== "normal") q2.deleteAttribute(a);
      (this.l[k] ??= []).push(q2);
    }
    return this;
  }
  build() {
    const o = new THREE13.Group();
    for (const k in this.l) {
      const g = mergeGeometries2(this.l[k]), n = g.attributes.position.count;
      g.setAttribute("aBake", new THREE13.BufferAttribute(new Float32Array(n * 4).map((_, i) => i % 4 === 1 ? 0 : 1), 4));
      const m = new THREE13.Mesh(g, this.M[k]);
      m.castShadow = k !== "lens";
      m.receiveShadow = true;
      o.add(m);
      const fm = k === "fluff" ? this.M.furMain : k === "wfluff" ? this.M.furWhite : null;
      if (fm) {
        const f = new THREE13.Mesh(shellGeo(g, 5), fm);
        f.receiveShadow = true;
        f.renderOrder = 1;
        o.add(f);
      }
    }
    return o;
  }
};
function heart2(r, d) {
  const h = new THREE13.Shape();
  h.moveTo(0, -r);
  h.bezierCurveTo(-r * 1.72, r * 0.1, -r, r * 1.27, 0, r * 0.48);
  h.bezierCurveTo(r, r * 1.27, r * 1.72, r * 0.1, 0, -r);
  const b = min(d, r * 0.3);
  return new THREE13.ExtrudeGeometry(h, { depth: d * 0.6, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 16 });
}
function star2(r, d) {
  const h = new THREE13.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * PI / 5, q2 = i % 2 ? r * 0.52 : r;
    h[i ? "lineTo" : "moveTo"](sin(a) * q2, cos(a) * q2);
  }
  h.closePath();
  return new THREE13.ExtrudeGeometry(h, { depth: d * 0.5, bevelEnabled: true, bevelSize: r * 0.16, bevelThickness: d * 0.6, bevelSegments: 4 }).translate(0, 0, -d * 0.25);
}
var rib = (n, a) => (v) => {
  const t = Math.atan2(v.x, v.z), k = 1 + a * cos(t * n);
  v.x *= k;
  v.z *= k;
};
var pom = (k, w, p, r = 0.105) => k.add(w, put(bend(sph2(r, 22), (v) => v.multiplyScalar(1 + 0.03 * sin(v.x * 60) * cos(v.y * 55))), p));
var HATS = {
  beanie: { cover: 1, make(k) {
    k.add("main", bend(lathe2([[0.462, 0.02], [0.476, 0.1], [0.462, 0.2], [0.405, 0.305], [0.29, 0.385], [0.15, 0.42], [0, 0.428]], 200, 30), (v) => rib(44, 0.01 * ss(0.42, 0.25, v.y))(v)), bend(put(new THREE13.TorusGeometry(0.462, 0.062, 18, 200).rotateX(PI / 2), [0, 0.045, 0], [0, 0, 0], [1, 1.25, 1]), rib(44, 0.012)));
    pom(k, "wfluff", [0, 0.485, 0]);
  } },
  bucket: { cover: 1, make(k) {
    k.add("main", lathe2([[0.468, 0], [0.462, 0.1], [0.448, 0.22], [0.425, 0.318], [0.385, 0.352], [0.2, 0.366], [0, 0.368]], 96), lathe2([[0.466, 0.03], [0.52, -0.015], [0.585, -0.085], [0.606, -0.112], [0.6, -0.124], [0.575, -0.108], [0.51, -0.04], [0.462, 0]].reverse(), 96));
    for (const y of [0.03, 0.046]) k.add("main", put(tor(0.468, 5e-3, 6, 96), [0, y, 0]));
    for (const [r, y] of [[0.535, -0.028], [0.562, -0.057], [0.587, -0.086]]) k.add("main", put(tor(r, 45e-4, 6, 96), [0, y, 0]));
    k.add("main", put(tor(0.408, 9e-3, 8, 96), [0, 0.34, 0]));
    const s = petal(5, 0.03, 0.02, [[0.245, 0.15, 0.388], [0, 0.56, 0]]);
    k.add("white", ...s);
    k.add("gold", put(sph2(0.016, 12), [0.251, 0.15, 0.398]));
  } },
  cap: { cover: 1, make(k) {
    k.add("main", lathe2([[0.47, 0], [0.472, 0.08], [0.452, 0.2], [0.385, 0.312], [0.25, 0.385], [0.11, 0.412], [0, 0.415]], 96), put(sph2(0.03, 16), [0, 0.415, 0], [0, 0, 0], [1, 0.55, 1]));
    for (let i = 0; i < 3; i++) {
      const p = [];
      for (let j = 0; j <= 16; j++) {
        const a = j / 16 * PI;
        p.push([cos(a) * 0.47, 0.415 * sin(a) ** 0.92 + 3e-3, 0]);
      }
      k.add("main", put(tube2(p, 55e-4, 48, 6), [0, 0, 0], [0, i * PI / 3 + PI / 6, 0]));
    }
    const b = new THREE13.SphereGeometry(1, 48, 24);
    bend(b, (v) => {
      const z = v.z;
      v.y *= 0.017;
      v.x *= 0.375;
      v.z = 0.375 + (z > 0 ? z * 0.335 : z * 0.12);
      v.y += -0.62 * v.x * v.x - 0.13 * max(0, v.z - 0.36) + 0.028;
    });
    k.add("main", b);
    const h = new THREE13.Shape();
    h.moveTo(0, -0.058);
    h.bezierCurveTo(-0.1, 6e-3, -0.058, 0.074, 0, 0.028);
    h.bezierCurveTo(0.058, 0.074, 0.1, 6e-3, 0, -0.058);
    k.add("white", put(new THREE13.ExtrudeGeometry(h, { depth: 8e-3, bevelEnabled: true, bevelSize: 6e-3, bevelThickness: 6e-3, bevelSegments: 3 }), [0, 0.185, 0.443], [-0.36, 0, 0]));
  } },
  beret: { cover: 1, at: [0.05, 0.015, -0.02], rot: [-0.02, 0, -0.13], make(k) {
    k.add("fluff", bend(lathe2([[0.45, -5e-3], [0.48, 0.035], [0.56, 0.1], [0.575, 0.175], [0.5, 0.255], [0.3, 0.305], [0.12, 0.316], [0, 0.318]], 80), (v) => {
      v.y += 0.012 * sin(Math.atan2(v.x, v.z) * 3 + 1) * ss(0.3, 0.55, Math.hypot(v.x, v.z));
    }));
    k.add("main", put(tor(0.456, 0.026, 12, 80), [0, 8e-3, 0]), tube2([[0, 0.31, 0], [4e-3, 0.345, 0], [0.018, 0.378, 4e-3]], 0.015, 12, 10), put(sph2(0.016, 10), [0.018, 0.378, 4e-3]));
  } },
  straw: { cover: 1, make(k) {
    const w = (v) => {
      const r = Math.hypot(v.x, v.z), s = 35e-4 * sin((r - v.y) * 230);
      v.y += s * (r > 0.47 ? 1 : 0);
      if (r <= 0.47) {
        v.x *= 1 + s * 1.8;
        v.z *= 1 + s * 1.8;
      }
    };
    k.add("straw", bend(lathe2([[0.468, 0], [0.466, 0.12], [0.452, 0.235], [0.405, 0.315], [0.25, 0.345], [0, 0.35]], 96, 70), w), bend(lathe2([[0.462, -0.012], [0.6, -0.022], [0.735, -0.012], [0.752, 4e-3], [0.735, 0.014], [0.6, 8e-3], [0.466, 0.018]], 96, 80), w));
    k.add("main", lathe2([[0.474, 0.012], [0.484, 0.03], [0.482, 0.095], [0.47, 0.108]], 96, 12));
    const L = (s) => put(sph2(1, 16), [0.49, 0.06, s * 0.055], [s * 0.35, 0, 0], [0.022, 0.042, 0.062]);
    k.add("main", L(1), L(-1), put(sph2(0.024, 12), [0.5, 0.06, 0]));
  } },
  santa: { cover: 1, make(k) {
    const g = lathe2([[0.462, 0], [0.455, 0.1], [0.41, 0.22], [0.33, 0.34], [0.25, 0.45], [0.175, 0.54], [0.1, 0.62], [0, 0.655]], 72, 44);
    bend(g, (v) => {
      const q2 = clamp((v.y - 0.22) / 0.435, 0, 1);
      v.x += 0.3 * q2 * q2;
      v.y -= 0.17 * q2 * q2;
      v.z -= 0.03 * q2;
    });
    k.add("fluff", g);
    k.add("wfluff", put(new THREE13.TorusGeometry(0.462, 0.066, 18, 72).rotateX(PI / 2), [0, 0.035, 0], [0, 0, 0], [1, 1.2, 1]));
    pom(k, "wfluff", [0.335, 0.49, -0.03], 0.1);
  } },
  bunny: { band: 1, make(k) {
    k.add("main", put(new THREE13.TorusGeometry(0.47, 0.02, 12, 60, PI), [0, -0.02, 0.02], [0, 0, 0], [1, 0.86, 1.6]));
    for (const s of [-1, 1]) {
      const e = (w, h, d) => bend(sph2(1, 26), (v) => {
        const y = v.y;
        v.x *= w * (1 - 0.22 * y);
        v.y = y * h + h * 0.92;
        v.z *= d;
        v.x += s * (0.035 + 0.1 * (v.y / (2 * h)) ** 2 * 0.9);
        v.z += -0.05 * (v.y / h) ** 2;
      });
      k.add("fluff", put(e(0.098, 0.245, 0.045), [s * 0.135, 0.335, 0.02], [0, 0, -s * 0.1]));
      k.add("pink", put(e(0.054, 0.195, 0.02), [s * 0.135, 0.365, 0.058], [0, 0, -s * 0.1]));
    }
  } },
  flower: { band: 1, make(k) {
    const p = [];
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * 2 * PI;
      p.push([sin(a) * 0.468, 0.055 + 0.012 * sin(i * 2.4), cos(a) * 0.468]);
    }
    k.add("leaf", tube2(p, 0.015, 90, 8, true));
    for (let i = 0; i < 17; i++) {
      const a = i / 17 * 2 * PI + 0.1, big = i % 2 === 0, r = big ? 1.35 : 0.95, x = [[sin(a) * 0.492, 0.058 + 0.012 * sin(i * 2.1), cos(a) * 0.492], [-0.3, a, 0, "YXZ"]];
      k.add(i % 4 === 0 ? "main" : big ? "white" : "pink", ...petal(big ? 7 : 5, 0.036 * r, 0.022 * r, x));
      k.add("gold", put(sph2(0.019 * r, 12), [sin(a) * 0.5, 0.062 + 0.012 * sin(i * 2.1), cos(a) * 0.5]));
      for (const s of [-1, 1]) k.add("leaf", put(sph2(1, 10), [sin(a + s * 0.1) * 0.478, 0.055 + s * 0.042, cos(a + s * 0.1) * 0.478], [0, a, s * 0.8, "YXZ"], [0.02, 0.04, 8e-3]));
    }
  } },
  crown: { band: 1, at: [0.1, 0.305, 0.02], rot: [0.02, 0, -0.2], make(k) {
    const n = 6;
    k.add("gold", bend(new THREE13.CylinderGeometry(0.215, 0.2, 0.17, 120, 14, true), (v) => {
      const a = Math.atan2(v.x, v.z), t = (v.y + 0.085) / 0.17, h = 0.35 + 0.65 * (0.5 + 0.5 * cos(a * n)) ** 1.3;
      v.y = t * 0.2 * h;
    }), put(tor(0.201, 0.018, 12, 72), [0, 4e-3, 0]));
    k.l.gold[0].computeVertexNormals();
    for (let i = 0; i < n; i++) {
      const a = i / n * 2 * PI;
      k.add("gold", put(sph2(0.023, 14), [sin(a) * 0.216, 0.208, cos(a) * 0.216]));
      k.add(i % 2 ? "white" : "main", put(sph2(0.024, 14), [sin(a) * 0.212, 0.062, cos(a) * 0.212], [0, a, 0], [1, 1.25, 0.6]));
    }
  } }
};
var EX = 0.138;
var rim = (f, r, n = 64) => {
  const p = [];
  for (let i = 0; i < n; i++) p.push(f(i / n * 2 * PI));
  return new THREE13.TubeGeometry(new THREE13.CatmullRomCurve3(p.map((q2) => V3(q2[0], q2[1], -0.35 * q2[0] * q2[0])), true), n, r, 10, true);
};
var arm2 = (k, x, y, w = "main") => {
  for (const s of [-1, 1]) k.add(w, tube2([[s * x, y, -0.04], [s * (x + 0.02), y + 4e-3, -0.085], [s * (x + 0.046), y, -0.17], [s * (x + 0.05), y - 0.01, -0.26]], 85e-4, 30, 8));
};
var GLASSES = {
  round: (k) => {
    for (const s of [-1, 1]) {
      k.add("main", rim((a) => [s * EX + sin(a) * 0.104, cos(a) * 0.104], 95e-4));
      k.add("glass", put(new THREE13.CircleGeometry(0.1, 40), [s * EX, 0, -6e-3], [0, s * 0.1, 0]));
    }
    k.add("main", tube2([[-0.038, 0.022, 0], [0, 0.036, 4e-3], [0.038, 0.022, 0]], 85e-4, 16, 8));
    arm2(k, 0.24, 0.03);
  },
  square: (k) => {
    const q2 = (a, w, h) => {
      const c = cos(a), d = sin(a), e = 5, m = (abs(c) ** e + abs(d) ** e) ** (-1 / e);
      return [d * m * w, c * m * h];
    };
    for (const s of [-1, 1]) {
      k.add("main", rim((a) => {
        const [x, y] = q2(a, 0.108, 0.086);
        return [s * EX + x, y];
      }, 0.0125));
      k.add("glass", put(box2(0.2, 0.158, 2e-3, 1e-3), [s * EX, 0, -6e-3], [0, s * 0.1, 0]));
    }
    k.add("main", tube2([[-0.032, 0.018, 0], [0, 0.026, 4e-3], [0.032, 0.018, 0]], 0.011, 16, 8));
    arm2(k, 0.242, 0.04);
  },
  sun: (k) => {
    const f = (a, s) => {
      const x = sin(a), y = cos(a);
      return [s * EX + x * 0.112 * (1 + 0.06 * y) + s * 0.012 * max(0, y) * max(0, x * s), y * 0.088 + (y > 0 ? 0.016 * s * x : 0)];
    };
    for (const s of [-1, 1]) {
      k.add("main", rim((a) => f(a, s), 0.0135));
      const h = new THREE13.Shape(Array.from({ length: 48 }, (_, i) => new THREE13.Vector2(...f(i / 48 * 2 * PI, s))));
      k.add("lens", put(bend(new THREE13.ShapeGeometry(h), (v) => {
        v.z = -0.35 * v.x * v.x;
      })));
    }
    k.add("main", tube2([[-0.03, 0.04, 0], [0, 0.046, 4e-3], [0.03, 0.04, 0]], 0.012, 16, 8));
    arm2(k, 0.25, 0.045);
  }
};
var NECK = {
  scarf: {
    make(k) {
      const tw = (v) => {
        const a = Math.atan2(v.x, v.z);
        v.y += 0.012 * sin(a * 2 + 0.6);
      };
      k.add("fluff", bend(put(new THREE13.TorusGeometry(1, 0.46, 22, 120).rotateX(PI / 2), [0, 0, 0], [0.06, 0, 0], [0.2, 0.185, 0.2]), (v) => {
        const a = Math.atan2(v.x, v.z), r = Math.hypot(v.x, v.z), b = Math.atan2(v.y, r - 0.2), q2 = 1 + 0.01 * cos(b * 11 + a * 4);
        v.x *= q2;
        v.z *= q2;
        tw(v);
      }), put(bend(sph2(1, 24), (v) => {
        v.multiplyScalar(1 + 0.02 * cos(v.x * 24));
      }), [0.07, -0.06, 0.225], [0, 0, 0.2], [0.066, 0.058, 0.05]));
    },
    tail(k) {
      for (const [x, L, r, z] of [[0.095, 0.25, 0.1, 0], [0.045, 0.19, -0.12, 0.016]]) {
        const g = bend(new RoundedBoxGeometry3(0.105, L, 0.036, 6, 0.017), (v) => {
          v.x += 0;
          v.z += 35e-4 * cos(v.x * 260);
        });
        k.add("fluff", put(g, [x + r * L / 2, -0.065 - L / 2, z], [0, 0, r]));
        for (let i = 0; i < 5; i++) k.add("main", put(new THREE13.CapsuleGeometry(75e-4, 0.03, 4, 8), [x + r * L * 1.03 + (i - 2) * 0.021, -0.075 - L - 0.012, z], [0, 0, r]));
      }
    }
  },
  bow: { make(k) {
    const h = (s) => bend(sph2(1, 26), (v) => {
      const t = (v.x * s + 1) / 2, w = 0.3 + 0.7 * t;
      v.y *= 0.066 * w * (1 + 0.1 * cos(v.y * 6));
      v.z *= 0.04 * w;
      v.x = s * (t * 0.118);
    });
    k.add("main", h(1), h(-1), put(sph2(1, 18), [0, 0, 0.01], [0, 0, 0], [0.027, 0.032, 0.028]));
    for (const s of [-1, 1]) k.add("main", put(bend(box2(0.05, 0.115, 0.012, 5e-3), (v) => {
      v.x *= 1 - 0.35 * (v.y / 0.1);
    }), [s * 0.04, -0.072, -4e-3], [0.05, 0, s * 0.42]));
  } }
};
var loop = ([w, f, b, yf, yb], n = 64) => Array.from({ length: n }, (_, i) => {
  const a = i / n * 2 * PI, c = cos(a);
  return [sin(a) * w, lerp(yb, yf, 0.5 + 0.5 * c), c * (c > 0 ? f : b)];
});
Object.assign(NECK, {
  pearls: { make(k, fit) {
    const e = [[0.212, 0.212, 0.192, 0.95, 1.05], [0.3, 0.35, 0.25, 0.945, 1.06], [0.182, 0.176, 0.16, 0.962, 1.045]][fit], b = [0.0175, 0.022, 0.0165][fit], n = Math.round(PI * (e[0] + (e[1] + e[2]) / 2) / (b * 1.85));
    k.add("main", ...loop(e, n).map((p, i) => put(sph2(i === 0 ? b * 1.4 : b, 10), p)));
  } },
  choker: { make(k, fit) {
    const e = [[0.182, 0.18, 0.178, 1.04, 1.07], [0.372, 0.35, 0.34, 1.05, 1.085], [0.134, 0.122, 0.146, 1.046, 1.07]][fit], p = loop(e);
    k.add("main", put(bend(new THREE13.CylinderGeometry(1, 1, 0.032, 72, 1, true), (v) => {
      const c = v.z;
      v.x *= e[0];
      v.y += lerp(e[4], e[3], 0.5 + 0.5 * c);
      v.z = c * (c > 0 ? e[1] : e[2]);
    })));
    for (const d of [-0.016, 0.016]) k.add("main", tube2(p.map((q2) => [q2[0], q2[1] + d, q2[2]]), 45e-4, 72, 6, true));
    const f = p[0];
    k.add("gold", put(heart2(0.03, 0.01), [0, f[1] - 0.042, f[2] + 0.012], [-0.25, 0, 0]));
  } }
});
var BAGS = {
  cross: {
    worn: 1,
    make(k) {
      k.add("main", put(box2(0.215, 0.165, 0.075, 0.034), [0, -0.075, 0]), put(box2(0.222, 0.105, 0.085, 0.036), [0, -0.04, 2e-3]));
      k.add("gold", put(box2(0.034, 0.04, 0.016, 7e-3), [0, -0.09, 0.046]), ...[-1, 1].map((s) => put(new THREE13.TorusGeometry(0.013, 4e-3, 8, 18), [s * 0.1, 0.012, 0])));
      k.add("white", put(box2(0.196, 6e-3, 6e-3, 3e-3), [0, -0.088, 0.0435]));
    },
    strap(k, x, z, s) {
      const P3 = [[0.115, 0.515, z[1]], [0.06, 0.64, z[0]], [-0.02, 0.78, z[0] * 1], [-0.1, 0.92, z[0] * 0.8], [-0.155, 1.005, z[0] * 0.32], [-0.15, 1.01, -z[2] * 0.35], [-0.1, 0.92, -z[2] * 0.86], [0, 0.77, -z[2]], [0.12, 0.64, -z[2] * 0.92], [x * 0.94, 0.54, -z[2] * 0.35], [x * 1.02, 0.505, z[1] * 0.35], [0.268, 0.505, z[1] * 0.86]];
      k.add("main", tube2(P3, 0.0115, 110, 8));
    }
  },
  hand: { make(k) {
    k.add("main", bend(put(box2(0.235, 0.165, 0.105, 0.04), [0, -0.18, 0]), (v) => {
      v.x *= 1 - 0.9 * (v.y + 0.18);
    }), put(box2(0.205, 0.08, 0.112, 0.03), [0, -0.13, 0]));
    k.add("gold", put(box2(0.04, 0.03, 0.014, 6e-3), [0, -0.172, 0.058]), ...[-1, 1].map((s) => put(sph2(0.012, 10), [s * 0.062, -0.098, 0])));
    k.add("main", tube2([[-0.062, -0.1, 0], [-0.058, -0.045, 0], [-0.03, -8e-3, 0], [0, 2e-3, 0], [0.03, -8e-3, 0], [0.058, -0.045, 0], [0.062, -0.1, 0]], 0.0115, 40, 10));
    k.add("white", put(box2(0.2, 6e-3, 6e-3, 3e-3), [0, -0.232, 0.054]));
  } },
  tote: { make(k) {
    k.add("main", bend(put(box2(0.285, 0.245, 0.095, 0.022), [0, -0.255, 0]), (v) => {
      const t = (v.y + 0.255) / 0.12;
      v.x *= 1 + 0.06 * t;
      v.z *= 1 - 0.28 * t;
    }), ...[-1, 1].map((s) => tube2([[-0.072, -0.15, s * 0.034], [-0.066, -0.06, s * 0.024], [-0.03, -6e-3, s * 0.01], [0, 3e-3, s * 6e-3], [0.03, -6e-3, s * 0.01], [0.066, -0.06, s * 0.024], [0.072, -0.15, s * 0.034]], 85e-4, 40, 8)));
    k.add("white", put(heart2(0.052, 8e-3), [0, -0.255, 0.046]));
    k.add("gold", ...[-1, 1].flatMap((s) => [-1, 1].map((q2) => put(sph2(95e-4, 8), [s * 0.072, -0.16, q2 * 0.04]))));
  } },
  clutch: { make(k) {
    k.add("main", put(heart2(0.125, 0.055), [0, -0.185, -0.012]));
    const n = 11;
    k.add("gold", ...Array.from({ length: n }, (_, i) => {
      const a = i / (n - 1) * PI;
      return put(new THREE13.TorusGeometry(0.0125, 4e-3, 6, 14), [-cos(a) * 0.062, -0.105 + sin(a) * 0.105, 0], [0, i % 2 ? PI / 2 : 0.3, -a + PI / 2]);
    }), put(sph2(0.015, 12), [0, -0.105, 0.022]));
  } }
};
var ACC = {
  ribbon: { band: 1, make(k) {
    k.add("main", put(new THREE13.TorusGeometry(0.472, 0.017, 12, 72, PI), [0, -0.055, 0], [-0.03, 0, 0], [1.058, 0.915, 1.7]));
    const B = (w, h, t) => [-1, 1].map((s) => bend(sph2(1, 24), (v) => {
      const u = (v.x * s + 1) / 2, q2 = 0.26 + 0.74 * u ** 0.8;
      v.y *= h * q2 * (1 + 0.06 * cos(v.y * 7));
      v.z *= t * q2;
      v.x = s * u * w;
    }));
    k.add("main", ...B(0.175, 0.108, 0.05).map((g) => put(g, [0.215, 0.36, 0.045], [-0.18, 0.1, -0.42])), put(sph2(1, 16), [0.215, 0.36, 0.06], [0, 0, -0.42], [0.034, 0.04, 0.036]));
  } },
  clip: { band: 1, make(k) {
    k.add("main", put(bend(box2(0.115, 0.026, 0.012, 6e-3), (v) => {
      v.z -= 1.2 * v.x * v.x;
    }), [0.352, -0.055, 0.345], [-0.1, 0.8, 0.5, "YXZ"]), put(bend(box2(0.095, 0.022, 0.012, 6e-3), (v) => {
      v.z -= 1.2 * v.x * v.x;
    }), [0.372, -0.108, 0.335], [-0.05, 0.84, 0.38, "YXZ"]));
    k.add("gold", put(star2(0.04, 0.012), [0.296, 0.01, 0.392], [-0.2, 0.62, 0.2, "YXZ"]));
  } },
  pearl: { make(k) {
    for (const s of [-1, 1]) k.add("white", put(sph2(0.03, 16), [s * 0.374, -0.462, 0.012])), k.add("gold", put(sph2(0.013, 10), [s * 0.374, -0.424, 0.012]));
  } },
  star: { make(k) {
    for (const s of [-1, 1]) k.add("main", put(star2(0.048, 0.013), [s * 0.382, -0.505, 0.012], [0, s * 0.35, 0])), k.add("gold", put(sph2(0.012, 10), [s * 0.376, -0.424, 0.012]), put(new THREE13.CapsuleGeometry(35e-4, 0.04, 4, 6), [s * 0.379, -0.445, 0.012]));
  } }
};
var BACK = {
  backpack: {
    make(k) {
      k.add("main", put(box2(0.36, 0.36, 0.19, 0.085), [0, 0, -0.095]), put(box2(0.27, 0.16, 0.07, 0.035), [0, -0.08, -0.205]), put(box2(0.372, 0.17, 0.205, 0.075), [0, 0.105, -0.1]));
      for (const s of [-1, 1]) k.add("main", put(box2(0.05, 0.15, 0.12, 0.025), [s * 0.195, -0.085, -0.09]));
      k.add("white", put(box2(0.235, 0.012, 0.01, 5e-3), [0, 0.028, -0.207]), put(box2(0.21, 0.011, 0.01, 5e-3), [0, -0.022, -0.243]), ...petal(6, 0.03, 0.019, [[0.075, -0.095, -0.243], [0, PI, 0]]));
      k.add("gold", put(box2(0.036, 0.046, 0.022, 0.01), [0, 0.026, -0.212]), put(sph2(0.017, 12), [0.075, -0.095, -0.253]));
      k.add("main", put(new THREE13.TorusGeometry(0.042, 0.011, 10, 28, PI), [0, 0.185, -0.1]));
    },
    strap(k, w, zf, zb) {
      for (const s of [-1, 1]) k.add("main", bend(tube2([[s * 0.13, 0.9 + 0.02, -zb], [s * 0.15, 1.005, -zb * 0.45], [s * 0.165, 1.012, zf * 0.3], [s * 0.172, 0.935, zf * 0.83], [s * 0.185, 0.84, zf * 0.98], [s * 0.225, 0.72, zf * 0.86], [s * (w + 8e-3), 0.62, zf * 0.3], [s * (w - 0.035), 0.58, -zb * 0.55]], 0.017, 60, 10), () => {
      }));
    }
  },
  wings: { side: 1, make(k, s) {
    for (const [x, y, r, a, b, c] of [[0.13, 0.03, 0.25, 0.16, 0.115, 0.07], [0.31, 0.125, 0.45, 0.2, 0.115, 0.066], [0.5, 0.235, 0.66, 0.17, 0.1, 0.056], [0.35, -0.03, 0.12, 0.18, 0.098, 0.058], [0.24, -0.15, -0.22, 0.15, 0.085, 0.052], [0.52, 0.09, 0.34, 0.15, 0.085, 0.05]]) k.add("fluff", put(sph2(1, 20), [s * x, y, -0.01 * x], [0, 0, s * r], [a, b, c]));
  } }
};
function wearMats(patch2, share) {
  const soft2 = (o = {}, q2 = {}) => patch2(new THREE13.MeshPhysicalMaterial({ roughness: 0.84, sheen: 0.35, sheenRoughness: 0.6, sheenColor: "#ffffff", side: THREE13.DoubleSide, shadowSide: THREE13.BackSide, ...o }), { cloth: 1, rim: 0.34, ...q2 }), hard = (c, r = 0.35, o = {}) => patch2(new THREE13.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.4, clearcoatRoughness: 0.3, ...o }), { rim: 0.22 });
  const set = (main, len) => {
    const M = { main, fluff: main, white: soft2({ color: "#fbfcff" }), gold: hard("#ffd062", 0.3, { metalness: 0.15 }), leaf: hard("#8ccf9c", 0.7, { clearcoat: 0 }), pink: hard("#ffc2d1", 0.7, { clearcoat: 0 }), straw: soft2({ color: "#f3dcab" }), glass: new THREE13.MeshPhysicalMaterial({ color: "#e8f4ff", transparent: true, opacity: 0.14, roughness: 0.08, depthWrite: false }), lens: new THREE13.MeshPhysicalMaterial({ color: "#2c3550", transparent: true, opacity: 0.82, roughness: 0.12, clearcoat: 1, side: THREE13.DoubleSide, shadowSide: THREE13.BackSide, forceSinglePass: true }) };
    M.wfluff = M.white;
    const fur = (m, len2 = 0.026) => {
      const f = patch2(new THREE13.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: true }), { fur: { len: len2, freq: 95, n: 5, useB: true }, rim: 0.3, soft: 0.14 });
      f.color = m.color;
      return f;
    };
    M.furMain = fur(M.main, len);
    M.furWhite = fur(M.white);
    return M;
  };
  return { hat: set(soft2()), glasses: set(hard("#444", 0.3)), neck: set(soft2(), 0.016), back: set(soft2()), bag: set(hard("#c98d5a", 0.5, { clearcoat: 0.25 })), acc: set(soft2()) };
}

// src/chibi.js
var REST3 = {
  px: 0,
  py: 0,
  rx: 0,
  rz: 0,
  tw: 0,
  sq: 0,
  hy: 0,
  hx: 0,
  hr: 0,
  cx: 0,
  cy: 0,
  cr: 0,
  nx: 0,
  ny: 0,
  nr: 0,
  lx: 0.232,
  ly: 0.7,
  lz: 0.15,
  lex: 1,
  ley: -0.1,
  lez: -0.25,
  lhx: 0,
  lhy: 0,
  lhz: 0,
  rx_: 0.232,
  ry_: 0.7,
  rz_: 0.15,
  rex: 1,
  rey: -0.1,
  rez: -0.25,
  rhx: 0,
  rhy: 0,
  rhz: 0,
  lgx: 0,
  lgz: 0.02,
  lkn: 0,
  lft: 0,
  rgx: 0,
  rgz: 0.02,
  rkn: 0,
  rft: 0,
  lopen: 0,
  ropen: 0,
  lgrip: 0,
  rgrip: 0,
  lpt: 0,
  rpt: 0,
  aim: 0,
  con: 0,
  pil: 0,
  wand: 0,
  can: 0,
  mug: 0,
  sip: 0,
  book: 0,
  gtr: 0,
  brush: 0,
  pal: 0,
  lsh: 0,
  rsh: 0
};
var RELAX = { lx: 0.37, ly: 0.514, lz: 0.045, lex: 0.9, ley: 0, lez: -0.6, rx_: 0.37, ry_: 0.514, rz_: 0.045, rex: 0.9, rey: 0, rez: -0.6 };
var arms = (o, x, y, z, ex = 1, ey = -0.1, ez = -0.25) => Object.assign(o, { lx: x, ly: y, lz: z, lex: ex, ley: ey, lez: ez, rx_: x, ry_: y, rz_: z, rex: ex, rey: ey, rez: ez });
var SPLAY = [0.41, 0.13, -0.08, -0.39];
var FACE = { eye: "open", mouth: "line", blush: 1, look: null, brow: 0, browy: 0 };
var POSES2 = {
  // ยืนล้วงกระเป๋า ตามรูปต้นแบบ
  idle(t, p) {
    const b = sin(t * 1.55);
    p.sq = b * 0.013;
    p.cx = b * 0.014;
    p.nx = -b * 0.018;
    p.nr = sin(t * 0.75) * 0.045;
    p.hr = sin(t * 0.62) * 0.024;
    p.cr = -p.hr;
    p.lsh = p.rsh = b * 6e-3;
  },
  look(t, p) {
    POSES2.idle(t, p);
    p.ny = sin(t * 1.35) * 0.5;
    p.cy = sin(t * 1.35 - 0.3) * 0.12;
    p.nx = -0.05 + sin(t * 2.7) * 0.05;
  },
  tap(t, p) {
    POSES2.idle(t, p);
    p.rft = -max(0, sin(t * 9)) * 0.32;
    p.hr = 0.035;
    p.cr = -0.05;
    p.nr = 0.08 + sin(t * 4.5) * 0.03;
    p.nx = sin(t * 9) * 0.025;
  },
  walk(t, p, c) {
    const f = c.phase, s = sin(f), k = cos(f), A = 0.52;
    p.lgx = -s * A;
    p.rgx = s * A;
    p.lkn = max(0, k) * 0.75;
    p.rkn = max(0, -k) * 0.75;
    p.lft = -s * 0.18 - max(0, k) * 0.2;
    p.rft = s * 0.18 - max(0, -k) * 0.2;
    p.hy = -abs(s) * 0.034 + 6e-3;
    p.sq = -cos(f * 2) * 0.016;
    p.hr = k * 0.065;
    p.cr = -k * 0.1;
    p.cy = s * 0.16;
    p.ny = -s * 0.1;
    p.nr = k * 0.06;
    p.cx = 0.05;
    p.nx = -0.03 + sin(f * 2) * 0.02;
    if (!c.stroll || !HOODED.has(c.outfit.top)) {
      p.lx = 0.415;
      p.ly = 0.585 + abs(s) * 0.02;
      p.lz = 0.05 - s * 0.15;
      p.rx_ = 0.415;
      p.ry_ = 0.585 + abs(s) * 0.02;
      p.rz_ = 0.05 + s * 0.15;
      p.lez = p.rez = -0.7;
      p.lhx = -0.1;
      p.rhx = -0.1;
    }
  },
  wave(t, p) {
    POSES2.idle(t, p);
    const w = sin(t * 9.5);
    Object.assign(p, { rx_: 0.545 + w * 0.055, ry_: 1.17 - abs(w) * 0.012, rz_: 0.15, rex: 1, rey: -0.9, rez: -0.1, rhz: w * 0.28, rhy: -1.5, ropen: 1 });
    p.nr = -0.1 + w * 0.02;
    p.cr = 0.05;
    p.hr = -0.03;
    p.sq = abs(w) * 8e-3;
  },
  cheer(t, p) {
    const u = t * 1.55 % 1, a = ss(0.12, 0.28, u), air = u > 0.2 && u < 0.8 ? sin((u - 0.2) / 0.6 * PI) : 0;
    p.py = air * 0.34;
    p.sq = u < 0.2 ? -0.1 * sin(u / 0.2 * PI) : u > 0.8 ? -0.09 * sin((u - 0.8) / 0.2 * PI) : 0.03 * air;
    arms(p, 0.5 + air * 0.02, 1 + 0.2 * a * (1 - ss(0.8, 1, u)), 0.12, 1, -0.8, -0.1);
    p.lopen = p.ropen = 1;
    p.lhy = p.rhy = -1.5;
    p.lgz = p.rgz = 0.05 + air * 0.16;
    p.lkn = p.rkn = air * 0.5;
    p.lgx = p.rgx = -air * 0.22;
    p.nx = -0.12 * air;
  },
  dance(t, p) {
    const b = t * 5.2, s = sin(b), d = abs(cos(b)), m = Math.floor(t * 5.2 / (4 * PI)) % 2;
    p.hy = -0.03 * d;
    p.hr = s * 0.13;
    p.cr = -s * 0.17;
    p.nr = s * 0.15;
    p.cy = s * 0.22;
    p.sq = -0.018 * d;
    p.px = s * 0.04;
    p.lgz = 0.1 + max(0, -s) * 0.05;
    p.rgz = 0.1 + max(0, s) * 0.05;
    p.lkn = max(0, s) * 0.55;
    p.lgx = -max(0, s) * 0.3;
    p.rkn = max(0, -s) * 0.55;
    p.rgx = -max(0, -s) * 0.3;
    if (m) {
      p.lx = 0.46;
      p.ly = 0.86 + s * 0.25;
      p.lz = 0.2;
      p.rx_ = 0.46;
      p.ry_ = 0.86 - s * 0.25;
      p.rz_ = 0.2;
      p.ley = p.rey = -0.8;
    } else {
      p.lx = 0.3;
      p.ly = 0.84 + cos(b * 2) * 0.05;
      p.lz = 0.33 + sin(b * 2) * 0.04;
      p.rx_ = 0.3;
      p.ry_ = 0.84 - cos(b * 2) * 0.05;
      p.rz_ = 0.33 - sin(b * 2) * 0.04;
      p.ley = p.rey = -0.6;
    }
  },
  think(t, p) {
    POSES2.idle(t, p);
    Object.assign(p, { rx_: 0.15, ry_: 0.985, rz_: 0.375, rex: 0.9, rey: -0.8, rez: 0.1, rhx: -0.5, rhz: -0.3 });
    p.lx = 0.1;
    p.ly = 0.8;
    p.lz = 0.33;
    p.ley = -0.5;
    p.nr = 0.15 + sin(t * 1.1) * 0.03;
    p.nx = -0.05;
    p.ny = -0.12;
    p.cr = -0.03;
  },
  shy(t, p) {
    POSES2.idle(t, p);
    const w = sin(t * 3.2);
    arms(p, 0.235, 1.075, 0.345, 1, -0.75, 0);
    p.lhx = p.rhx = -1;
    p.lopen = p.ropen = 1;
    p.cy = w * 0.13;
    p.hr = w * 0.04;
    p.nr = w * 0.07;
    p.nx = 0.1;
    p.lgz = p.rgz = -0.05;
    p.lft = p.rft = 0;
  },
  stretch(t, p) {
    const u = ss(0, 0.8, t) * (1 - ss(2.4, 3.1, t)), q2 = sin(t * 14) * 6e-3 * u;
    arms(p, lerp(0.335, 0.5, u) + q2, lerp(0.705, 1.22, u), lerp(0.125, 0.1, u), 1, -0.6, -0.2);
    p.sq = 0.035 * u;
    p.nx = -0.2 * u;
    p.cx = -0.1 * u;
    p.lopen = p.ropen = u > 0.4 ? 1 : 0;
    p.lhy = p.rhy = -1.2 * u;
  },
  sit(t, p) {
    const b = sin(t * 1.8);
    p.hy = -0.335;
    p.lgx = p.rgx = -1.47;
    p.lgz = p.rgz = 0.17;
    p.lkn = p.rkn = 0.1;
    p.lft = sin(t * 2.4) * 0.16;
    p.rft = sin(t * 2.4 + 1.2) * 0.16;
    p.sq = b * 6e-3;
    p.cx = 0.02 + b * 0.01;
    p.nr = sin(t * 0.8) * 0.05;
    arms(p, 0.43, 0.6, 0.13, 1, 0.1, -0.5);
    p.lhx = p.rhx = 0.5;
  },
  game(t, p, c) {
    POSES2.sit(t, p);
    const j = sin(t * 17) * 6e-3, k = sin(t * 13 + 1) * 6e-3, l = sin(t * 1.7) * 0.06;
    arms(p, 0.185, 0.755, 0.335, 1, -0.45, 0);
    p.ly += j;
    p.ry_ += k;
    p.lhx = p.rhx = -0.9;
    p.lhz = -0.5;
    p.rhz = -0.5;
    p.con = 1;
    p.lgrip = p.rgrip = 0.45;
    p.nx = 0.2 + sin(t * 2.3) * 0.02;
    p.ny = l * 0.5;
    p.nr = l;
    p.cr = -l * 0.8;
    p.cx = 0.05;
    if (c.win) {
      const h = abs(sin(t * 9));
      p.hy += h * 0.06;
      p.nx = -0.05;
      p.ly += h * 0.05;
      p.ry_ += h * 0.05;
    }
  },
  dangle(t, p) {
    POSES2.sit(t, p);
    const s = sin(t * 2.6);
    p.hy = -0.335;
    p.lgx = p.rgx = -1.3;
    p.lkn = 1.15 + s * 0.3;
    p.rkn = 1.15 - s * 0.3;
  },
  sleep(t, p) {
    const b = sin(t * 1.25);
    p.rz = PI / 2 - 0.17;
    p.px = 0.92;
    p.py = 0.255;
    p.tw = -0.1;
    p.sq = b * 0.012;
    p.nr = -0.1;
    p.nx = 0.14 + b * 0.02;
    p.cx = 0.1 + b * 0.015;
    p.lgx = -0.75;
    p.lkn = 0.95;
    p.rgx = -0.45;
    p.rkn = 0.7;
    p.lgz = -0.03;
    p.rgz = 0.04;
    p.pil = 1;
    Object.assign(p, { lx: 0.1, ly: 0.9, lz: 0.37, lex: 0.8, ley: -0.6, lez: 0.3, rx_: 0.13, ry_: 0.93, rz_: 0.36, rex: 0.7, rey: -0.7, rez: 0.3, lhx: -0.9, rhx: -0.9, lsh: b * 0.01 });
  },
  held(t, p, c) {
    const w = sin(t * 7), v = c.flail;
    arms(p, 0.5, 0.8, 0.06, 1, 0.2, -0.1);
    p.ly += w * 0.07 * v;
    p.ry_ -= w * 0.07 * v;
    p.lgx = -0.15 + sin(t * 9) * 0.35 * v;
    p.rgx = -0.15 - sin(t * 9) * 0.35 * v;
    p.lkn = p.rkn = 0.35;
    p.lft = p.rft = 0.4;
    p.lopen = p.ropen = 1;
    p.nx = -0.12;
    p.sq = 0.02;
  },
  dizzy(t, p) {
    const a = t * 4.2;
    p.nr = sin(a) * 0.16;
    p.nx = cos(a) * 0.12;
    p.cr = sin(a - 0.5) * 0.08;
    p.cx = cos(a - 0.5) * 0.06;
    p.hr = sin(a - 1) * 0.05;
    arms(p, 0.46, 0.66, 0.1, 1, -0.2, -0.3);
    p.lgz = p.rgz = 0.1;
  },
  land(t, p) {
    const u = min(1, t / 0.42);
    p.sq = -0.17 * sin(u * PI) * (1 - u * 0.4);
    p.lkn = p.rkn = 0.5 * sin(u * PI);
    p.lgx = p.rgx = -0.35 * sin(u * PI);
    arms(p, 0.47, 0.7 + 0.1 * sin(u * PI), 0.05);
  },
  hop(t, p) {
    const u = t / 0.75, air = u > 0.2 && u < 0.85 ? sin((u - 0.2) / 0.65 * PI) : 0;
    p.py = air * 0.26;
    p.sq = u < 0.2 ? -0.08 * sin(u / 0.2 * PI) : u > 0.85 && u < 1.05 ? -0.08 * sin((u - 0.85) / 0.2 * PI) : 0;
    p.lkn = p.rkn = air * 0.5;
    p.lgx = p.rgx = -air * 0.2;
  }
};
var one = (p, s, x, y, z, e = [1, -0.4, 0]) => s > 0 ? Object.assign(p, { lx: x, ly: y, lz: z, lex: e[0], ley: e[1], lez: e[2] }) : Object.assign(p, { rx_: x, ry_: y, rz_: z, rex: e[0], rey: e[1], rez: e[2] });
Object.assign(POSES2, {
  wai(t, p) {
    POSES2.idle(t, p);
    const u = ss(0.25, 0.8, t) * (1 - ss(1.7, 2.3, t));
    arms(p, 0.034, 0.9 + u * 0.04, 0.41, 1, -0.75, 0.1);
    p.lopen = p.ropen = 1;
    p.aim = 1;
    p.cx = u * 0.24;
    p.nx = u * 0.3;
    p.hx = u * 0.06;
  },
  peace(t, p) {
    POSES2.idle(t, p);
    const w = sin(t * 5) * 0.02;
    Object.assign(p, { rx_: 0.4, ry_: 1.16 + w, rz_: 0.27, rex: 1, rey: -0.9, rez: -0.1, rhy: -1.45, rhz: 0.1 + w * 3, rpt: 1 });
    p.nr = -0.13;
    p.hr = -0.05;
    p.cr = 0.04;
    p.px = 0.01;
    p.rkn = 0.22;
    p.rgx = -0.12;
    p.nx = -0.03;
  },
  clap(t, p) {
    POSES2.idle(t, p);
    const w = 0.5 + 0.5 * sin(t * 15);
    arms(p, 0.046 + w * 0.085, 0.87, 0.41, 1, -0.6, 0);
    p.lopen = p.ropen = 1;
    p.aim = 1;
    p.sq = (1 - w) * -8e-3;
    p.nx = -0.03 + w * 0.03;
    p.nr = sin(t * 3) * 0.07;
    p.hy = -abs(sin(t * 7.5)) * 0.012;
  },
  spin(t, p, c) {
    const u = clamp((t - 0.18) / 1, 0, 1), a = u * u * (3 - 2 * u);
    c.tyaw = a * 2 * PI;
    c.yaw = wrap(c.yaw) + wrap(c.tyaw - c.yaw) * 0.35;
    const f = sin(u * PI);
    arms(p, 0.47 + f * 0.05, 0.74 + f * 0.16, 0.05, 1, -0.4, -0.3);
    p.lopen = p.ropen = 1;
    p.sq = t < 0.18 ? -0.06 * sin(t / 0.18 * PI) : f * 0.03;
    p.py = f * 0.05;
    p.lkn = f * 0.7;
    p.lgx = -f * 0.1;
    p.nr = -f * 0.06;
  },
  // เล่นกับแมว: c.side = แมวอยู่ฝั่งไหน
  petcat(t, p, c) {
    POSES2.sit(t, p);
    const s = c.side, w = sin(t * 3);
    const lo = c.cat?.kind === "bird" ? 0.74 - 0.47 * c.cat.scale : 0;
    one(p, s, 0.5 - lo * 0.2 + w * 0.035, 1.11 - lo + abs(w) * 0.015, 0.21 + w * 0.02, [0.7, -0.3, -0.4]);
    p.cy = s * 0.16;
    p.cr = -s * 0.05;
    p.ny = s * 0.42;
    p.nx = 0.1;
    p.nr = -s * 0.06;
    p[s > 0 ? "lhx" : "rhx"] = -0.35;
  },
  playcat(t, p, c) {
    POSES2.sit(t, p);
    const s = c.side, w = sin(t * 2.3);
    one(p, s, 0.47, 1.03 + w * 0.06, 0.27 + w * 0.05, [0.9, -0.7, -0.1]);
    p.cy = s * 0.14;
    p.ny = s * 0.4 + w * 0.05;
    p.nx = 0.06;
    p.cr = s * w * 0.03;
    p.wand = 1;
    p[s > 0 ? "lgrip" : "rgrip"] = 1;
  },
  // ใช้ของในห้อง (ของในมืออยู่ใน life.js)
  water(t, p, c) {
    POSES2.idle(t, p);
    const s = c.side, w = sin(t * 2.1) * 0.012, u = ss(0.4, 1.1, t) * (1 - ss(6.4, 7.1, t));
    one(p, s, 0.4 + u * 0.04, 0.8 + u * 0.13 + w, 0.27, [0.8, -0.6, -0.2]);
    p.can = 1 - ss(7.4, 7.9, t);
    p[s > 0 ? "lgrip" : "rgrip"] = 0.9;
    p.cr = -s * u * 0.07;
    p.hr = s * u * 0.03;
    p.ny = s * u * 0.22;
    p.nx = u * 0.13;
    p.nr = -s * u * 0.06;
  },
  tea(t, p) {
    POSES2.idle(t, p);
    const q2 = t % 5.2, u = ss(1.5, 2.3, q2) * (1 - ss(3.7, 4.4, q2));
    arms(p, 0.098, lerp(0.8, 1.045, u), lerp(0.35, 0.455, u), 1, -0.7, -0.1);
    p.lgrip = p.rgrip = 0.35;
    p.lhx = p.rhx = -0.5;
    p.mug = 1;
    p.sip = u;
    p.nx = lerp(0.06, -0.04 - ss(2.3, 2.9, q2) * 0.1, u);
    p.cx = -0.03 * u;
    p.nr = (1 - u) * sin(t * 1.1) * 0.07;
    p.hr = sin(t * 1.1) * 0.03;
  },
  read(t, p) {
    POSES2.sit(t, p);
    const u = t % 4.6, f = ss(3.4, 3.8, u) * (1 - ss(4.2, 4.6, u));
    arms(p, 0.185, 0.715, 0.36, 1, -0.6, -0.1);
    p.lhx = p.rhx = -0.7;
    p.lgrip = p.rgrip = 0.35;
    p.rx_ -= f * 0.1;
    p.ry_ += f * 0.03;
    p.rz_ -= f * 0.03;
    p.book = 1;
    p.nx = 0.2 + sin(t * 0.9) * 0.015;
    p.ny = sin(t * 1.37) * 0.08;
    p.cx = 0.05;
  },
  guitar(t, p) {
    POSES2.sit(t, p);
    const b = t * 4.4, w = sin(b), n = Math.floor(t / 1.43) % 4;
    Object.assign(p, { lx: 0.335 - [0, 0.04, 0.018, 0.055][n], ly: 0.8 - [0, 0.012, 5e-3, 0.017][n], lz: 0.4, lex: 1, ley: -0.8, lez: 0.1, lhx: -0.4, lgrip: 0.55 + (n & 1) * 0.15, rx_: 0.1, ry_: 0.69 + w * 0.04, rz_: 0.5, rex: 1, rey: 0.1, rez: -0.2, rhx: -0.2 + w * 0.15, rgrip: 0.4 });
    p.gtr = 1;
    p.cr = sin(b / 4) * 0.05;
    p.nr = sin(b / 4 - 0.4) * 0.12;
    p.nx = 0.06 + abs(sin(b / 2)) * 0.045;
    p.ny = 0.18;
    p.lft = max(0, sin(b / 2)) * -0.25;
    p.sq = abs(sin(b / 2)) * 0.012;
  },
  paint(t, p, c) {
    POSES2.idle(t, p);
    const s = c.side, d = ss(3.4, 3.8, t % 5) * (1 - ss(4.5, 4.9, t % 5)), x = sin(t * 3.3) * 0.05, y = sin(t * 2.1) * 0.055;
    one(p, s, lerp(0.36 + x, 0.16, d), lerp(0.98 + y, 0.82, d), lerp(0.3, 0.36, d), [1, -0.6, -0.1]);
    one(p, -s, 0.22, 0.74, 0.33, [1, -0.4, -0.2]);
    p[s > 0 ? "lgrip" : "rgrip"] = 0.85;
    p[s > 0 ? "rhx" : "lhx"] = -0.6;
    p.brush = p.pal = 1;
    p.ny = s * (0.18 - d * 0.22);
    p.nx = -0.03 + d * 0.22;
    p.nr = sin(t * 0.9) * 0.09;
    p.cr = -s * 0.04;
  },
  // ขว้างลูกบอล: เงื้อไปหลัง แล้วเหวี่ยงไปหน้า (ปล่อยที่ .62 วินาที)
  throw(t, p, c) {
    const s = c.side, a = ss(0, 0.42, t), b = ss(0.48, 0.68, t), o = ss(1, 1.4, t);
    POSES2.idle(t, p);
    one(p, s, lerp(lerp(0.37, 0.5, a), 0.36, b), lerp(lerp(lerp(0.52, 1.16, a), 0.98, b), 0.56, o), lerp(lerp(lerp(0.05, -0.16, a), 0.46, b), 0.1, o), [0.9, -0.5, -0.3]);
    p[s > 0 ? "lgrip" : "rgrip"] = 1 - b;
    p[s > 0 ? "lopen" : "ropen"] = b * (1 - o);
    p.cy = s * (0.3 * a - 0.55 * b * (1 - o));
    p.cx = -0.06 * a + 0.16 * b * (1 - o);
    p.ny = -p.cy * 0.5;
    p.sq = -0.02 * a + 0.02 * b;
  },
  feed(t, p, c) {
    const u = ss(0.1, 0.5, t) * (1 - ss(1.1, 1.6, t)), s = c.side;
    POSES2.idle(t, p);
    p.hy = -0.1 * u;
    p.lkn = p.rkn = 0.95 * u;
    p.lgx = p.rgx = -0.62 * u;
    p.cx = 0.42 * u;
    one(p, s, 0.34, lerp(0.7, 0.52, u), lerp(0.15, 0.46, u), [1, -0.3, -0.2]);
    p.ny = s * 0.3;
    p.nx = 0.1 * u;
  },
  desk(t, p) {
    POSES2.dangle(t, p);
    const a = sin(t * 13), b = sin(t * 11 + 1);
    arms(p, 0.15, 0.79, 0.36, 1, -0.4, -0.1);
    p.ly += max(0, a) * 0.016;
    p.ry_ += max(0, b) * 0.016;
    p.lhx = p.rhx = -0.25;
    p.nx = 0.02 + sin(t * 0.9) * 0.03;
    p.ny = sin(t * 0.7) * 0.09;
    p.cx = 0.04;
  }
});
var FACES2 = {
  idle: { mouth: "smile" },
  look: { mouth: "o", brow: 0.3, browy: 6 },
  tap: { mouth: "kiss" },
  walk: { mouth: "smile" },
  wave: { mouth: "laugh", eye: "happy", browy: 8 },
  cheer: { eye: "happy", mouth: "laugh", browy: 10 },
  dance: { mouth: "grin", browy: 5 },
  think: { mouth: "side", look: [0.35, -0.45], brow: 0.8, browy: 4 },
  shy: { eye: "shy", mouth: "wave", blush: 1.7, brow: 1.2, browy: 5, look: [0.5, 0.5] },
  stretch: { eye: "closed", mouth: "yawn", browy: 8 },
  sit: { mouth: "smile", eye: "calm" },
  dangle: { mouth: "smile" },
  game: { mouth: "cat", look: [0, 0.5], brow: -0.8, browy: -5 },
  sleep: { eye: "closed", mouth: "sleep" },
  held: { eye: "teary", mouth: "wobble", brow: 1.1, browy: 8 },
  petcat: { eye: "happy", mouth: "smile", blush: 1.3 },
  playcat: { mouth: "grin", eye: "sparkle" },
  desk: { mouth: "cat", look: [0, 0.1] },
  dizzy: { eye: "dizzy", mouth: "wobble", brow: 0.8 },
  land: { eye: "squeeze", mouth: "line" },
  hop: { eye: "happy", mouth: "open" },
  water: { mouth: "smile", eye: "open", blush: 1.2 },
  tea: { eye: "happy", mouth: "smile", blush: 1.3 },
  read: { mouth: "smile", look: [0, 0.75] },
  guitar: { eye: "calm", mouth: "smile", blush: 1.2 },
  paint: { eye: "sparkle", mouth: "tongue" },
  feed: { eye: "happy", mouth: "smile" },
  wai: { eye: "calm", mouth: "smile", blush: 1.2 },
  peace: { eye: "wink", mouth: "tongue", browy: 8 },
  clap: { eye: "happy", mouth: "laugh", browy: 6 },
  spin: { eye: "happy", mouth: "grin" }
};
POSES2.film = (t, p, c) => c.filming.pose(t, p);
var BLEND = { sleep: 1.1, sit: 0.75, dangle: 0.6, game: 0.7, held: 0.24, land: 0.11, hop: 0.2, cheer: 0.3, walk: 0.42, clap: 0.35, spin: 0.3 };
var LOOP = { petcat: 9, playcat: 13, desk: 16, wave: 2.6, cheer: 2.55, dance: 7.2, think: 4.5, shy: 3.2, stretch: 3.2, hop: 0.8, land: 0.45, dizzy: 3, look: 4.6, tap: 3.5, wai: 2.7, peace: 3, clap: 2.8, spin: 1.7, water: 8, tea: 15.6, read: 23, guitar: 20, paint: 15, feed: 1.9, throw: 1.7 };
var SITTING = /* @__PURE__ */ new Set(["sit", "game", "dangle", "sleep", "petcat", "playcat", "desk", "read", "guitar"]);
var HAIR_FRAG = `vec3 hc=vec3((vBake.b*4.-2.)*2.3,vBake.a*.62,vBake.g*7.); vec2 ft=texture(uFur,hc).rg; float rn=ft.g; float fpx=max(fwidth(hc.x),fwidth(hc.y))*8.; float len=.40+.60*rn; float rad=.74*(1.-vS/len*.72); float w=max(.06,fpx*.4); float al=smoothstep(rad+w,rad-w,ft.r)*smoothstep(len+.12,len-.12,vS); al=mix(al,(1.-vS)*.55,smoothstep(.8,2.2,fpx));`;
var HAIR_COL = `float hu=vBake.b*4.-2.; vec3 hq=vec3(hu*1.35,vBake.a*.30,vBake.g*7.); float hp=max(fwidth(hq.x),fwidth(hq.y))*8.; float hn=mix(textureGrad(uFur,hq,dFdx(hq),dFdy(hq)).g,.5,smoothstep(1.,3.,hp)); float hm=.5+.5*sin(hu*9.+vBake.g*40.);
  diffuseColor.rgb*=mix(vec3(.945,.955,.985),vec3(1.012,1.01,1.008),clamp(hn*.75+hm*.25,0.,1.)); diffuseColor.rgb*=mix(vec3(.93,.95,1.),vec3(1.03),smoothstep(.0,.85,vBake.a));`;
var HAIR_GLOW = `{ vec3 hv=normalize(vec3(-.16,.80,.60)); float hd=dot(normal,hv)+(hn-.5)*.03; float ring=smoothstep(.80,.90,hd)*(1.-smoothstep(.945,1.0,hd)); outgoingLight+=mix(vec3(.62,.72,.95),vec3(1.),.45)*ring*.07*vBake.r; }`;
function patch(mat, o = {}) {
  mat.userData.u = Object.assign({
    uShade: { value: new THREE14.Color(o.shade ?? "#a3aed2") },
    uTint: { value: new THREE14.Color("#ff7a6e") },
    uRim: { value: o.rim ?? 0.3 },
    uCloth: { value: o.cloth ?? 0 },
    uStrand: { value: o.strand ?? 0 },
    uPop: { value: 1 },
    uPopC: { value: V3(...o.pop ?? [0, 0, 0]) },
    uSway: o.sway ?? { value: V3(0, 0, 0) },
    ...o.br ? { uBr: o.br } : {},
    ...o.lock ? { uFur: { value: furTex() } } : {},
    uHood: o.hood ?? { value: 0 },
    uSoft: { value: o.soft ?? 0.13 },
    ...o.two ? { uTwo: { value: new THREE14.Color(o.two) } } : {},
    ...o.long ? { uSit: { value: 0 } } : {},
    ...o.skirt || o.under ? { uTuck: { value: 9 } } : {},
    ...o.pat ? { uPat: { value: null }, uPatC: { value: new THREE14.Color() }, uPatK: { value: 0 }, uCut: { value: 0 }, uIn: { value: 0 } } : {},
    ...o.sway ? { uHat: o.hat ?? { value: new THREE14.Vector4(0, 1, 0, 0) } } : {},
    ...o.fur ? { uFur: { value: furTex() }, uLen: { value: o.fur.len } } : {},
    ...o.share || {}
  });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, mat.userData.u);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute vec4 aBake; varying vec4 vBake; varying vec3 vRest; uniform float uPop; uniform vec3 uPopC; uniform vec3 uSway; ${o.sway ? "uniform vec4 uHat; uniform float uHood;" : ""} ${o.br ? "uniform vec4 uBr;" : ""} ${o.skirt || o.under ? "uniform float uTuck;" : ""} ${o.long ? "uniform float uSit;" : ""} ${o.pat ? "uniform float uIn;" : ""} ${o.fur ? "attribute float aSh; varying float vS; varying vec3 vR; uniform float uLen;" : ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>
      vBake=aBake; vRest=position; ${o.under ? "if(aBake.g<.5){ transformed.xz*=mix(.86,1.,smoothstep(.58,.92,position.y)); transformed.y=max(transformed.y,uTuck); }" : ""} ${o.skirt ? "transformed.xz*=mix(1.,.66,smoothstep(uTuck-.035,uTuck+.05,position.y));" : ""} ${o.long ? "if(uSit>0.&&aBake.g<.5){ float q=uSit*smoothstep(.50,.28,position.y); transformed.z*=mix(1.,.42,q*smoothstep(-.02,.10,position.z)); transformed.x*=mix(1.,.80,q); }" : ""} ${o.pat ? "if(aBake.g<.5) transformed-=normalize(normal)*uIn*smoothstep(1.02,.94,position.y);" : ""} ${o.fur ? `vS=aSh; vR=position; float ln=uLen*${o.fur.useB ? "aBake.b" : "(.55+.45*aBake.r)"}*(.82+.18*sin(position.x*37.+sin(position.y*31.))*sin(position.y*41.+position.z*29.)); transformed+=normalize(normal)*ln*aSh+vec3(0.,-.55,0.)*ln*aSh*aSh;` : ""} ${o.br ? "transformed+=normalize(normal)*uBr.w*exp(-pow((position.y-.80)/.17,2.)); if(aBake.g<.5){ float hm=smoothstep(.66,.40,position.y); transformed+=vec3(uBr.x,0.,uBr.z)*hm*(.8+.2*sin(position.x*19.+position.z*13.)); transformed.y+=uBr.y*hm*hm; }" : ""} transformed=mix(uPopC,transformed,uPop);
      ${o.sway ? "float sw=smoothstep(.30,.60,distance(position,vec3(0.,1.5,-.02)))*smoothstep(2.0,1.35,position.y); transformed+=uSway*sw*(.7+.3*sin(position.x*23.+position.z*17.)); if(uHat.w>0.){ float hk=smoothstep(-.16,-.05,uHat.x*position.y+uHat.y*position.z-uHat.z)*uHat.w; vec3 hc=vec3(0.,1.55,-.03), hd=transformed-hc; float hl=length(hd/vec3(.432,.40,.425)); transformed=mix(transformed,hc+hd/max(hl,1.),hk); } if(uHood>1.5){ vec3 oc=vec3(0.,1.50,-.045), od=transformed-oc; transformed=oc+od/max(length(od/vec3(.445,.435,.425)),1.); }" : ""}`);
    if (o.long) s.vertexShader = s.vertexShader.replace("#include <skinning_vertex>", `#include <skinning_vertex>
      if(uSit>0.&&aBake.g<.5){ float q=uSit*smoothstep(.50,.36,position.y)*smoothstep(-.08,.08,position.z); transformed.y+=q*.17*(.47-position.y); }   // ผ้าด้านหน้าพาดบนตัก ขาไม่ทะลุ
      if(uSit>0.){ float a=atan(position.x,position.z), fl=.012+.010*(.5+.5*sin(a*16.)), dn=max(fl-transformed.y,0.)*uSit; transformed.y+=dn; vec2 r=vec2(transformed.x,transformed.z+.02); transformed.xz+=r/max(length(r),.05)*min(dn,.16)*.55; }`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec4 vBake; varying vec3 vRest; uniform vec3 uShade; uniform vec3 uTint; uniform float uRim; uniform float uCloth; uniform float uStrand; uniform float uHood; uniform float uSoft; ${o.two ? "uniform vec3 uTwo;" : ""} ${o.pat ? "uniform sampler2D uPat; uniform vec3 uPatC; uniform float uPatK; uniform float uCut;" : ""} ${o.fur ? "varying float vS; varying vec3 vR;" : ""} ${o.fur || o.lock ? "uniform highp sampler3D uFur;" : ""}
      float weave(vec3 p){ vec3 q=p*430.; return sin(q.x+sin(q.y*.5)*1.5)*sin(q.y)*.5+sin(q.z)*sin(q.y+1.57)*.5; }`).replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      ${o.hood ? `if(uHood>.5){ vec3 e=(vRest-vec3(0.,1.50,-.045))/vec3(.415,.405,.395); float fc=.215-.10*smoothstep(1.55,1.95,vRest.y); if(vRest.z<fc-.015 && dot(e,e)>1.) discard; if(uHood>1.5 && vRest.y<1.17) discard; }` : ""}`).replace("#include <color_fragment>", `#include <color_fragment>
      ${o.fur ? `${o.fur.useB ? "if(vBake.b<.05) discard;" : ""} ${o.lock ? HAIR_FRAG : FUR_FRAG(o.fur.freq)} if(al<.2) discard; diffuseColor.a=al; diffuseColor.rgb*=mix(vec3(.80,.87,.98),vec3(1.04),smoothstep(-.1,.8,vS)+.12*(rn-.5));` : ""}
      ${o.pat ? `if(vBake.g<.5&&vRest.y<uCut) discard; if(uPatK>0.){ bool sl=vBake.g>.5; float cx=sl?sign(vRest.x)*.39:0.; vec2 pu=vec2(atan(vRest.x-cx,vRest.z-(sl?.012:0.))*(sl?.955:1.592),vRest.y*6.37+(sl?.18:0.)); float pl=log2(max(length(fwidth(vRest))*1630.,1.)); diffuseColor.rgb=mix(diffuseColor.rgb,uPatC*${o.fur ? "mix(vec3(.80,.87,.98),vec3(1.04),smoothstep(-.1,.8,vS))" : "vec3(1.)"},textureLod(uPat,pu,pl).r*uPatK); }` : ""}
      diffuseColor.rgb*=mix(uShade,vec3(1.),smoothstep(0.,1.,vBake.r)); ${o.lock ? HAIR_COL : ""} if(uStrand>0.){ float fb=fwidth(vBake.b); float ln=.5+.5*sin(vBake.b*44.); float l2=.5+.5*sin(vBake.b*97.+2.); diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.85,.95),(pow(ln,3.)*(1.-smoothstep(.012,.05,fb))*.48+l2*l2*(1.-smoothstep(.006,.022,fb))*.22)*uStrand); } ${o.two ? "diffuseColor.rgb=mix(diffuseColor.rgb,uTwo*mix(uShade,vec3(1.),smoothstep(0.,1.,vBake.r)),smoothstep(.35,.65,vBake.g));" : o.pat || o.lock || o.under ? "" : "diffuseColor.rgb=mix(diffuseColor.rgb,uTint*diffuseColor.rgb,vBake.g*.75);"}`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { float px=length(fwidth(vRest)); float k=uCloth*.55*smoothstep(.0055,.0014,px); if(k>0.){ float h=weave(vRest); vec3 vp=-vViewPosition; vec3 sx=dFdx(vp), sy=dFdy(vp); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2); normal=normalize(abs(dt)*normal-k*.00036*gr); } }`).replace("#include <opaque_fragment>", `${o.lock ? HAIR_GLOW : ""} { float f=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); outgoingLight+=diffuseColor.rgb*vec3(.86,.94,1.)*f*uRim*(.35+.65*vBake.r); float lu=dot(outgoingLight,vec3(.33)); float ba=max(dot(diffuseColor.rgb,vec3(.33)),.02); outgoingLight+=diffuseColor.rgb*vec3(.80,.90,1.)*uSoft*(1.-smoothstep(.25,1.,lu/ba)); float mx=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)); if(mx>.80) outgoingLight*=(.80+.21*(1.-exp(-(mx-.80)/.24)))/mx; }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => "b" + !!o.sway + !!o.hood + !!o.two + !!o.skirt + !!o.long + !!o.under + !!o.pat + !!o.br + !!o.lock + JSON.stringify(o.fur || 0);
  return mat;
}
var FW = 1200;
var FH = 800;
var fx = (x) => (x + 0.3) * 2e3;
var fy = (y) => (1.555 - y) * 2e3;
var Face = class {
  constructor() {
    this.cv = document.createElement("canvas");
    this.cv.width = FW * 0.75;
    this.cv.height = FH * 0.75;
    this.g = this.cv.getContext("2d");
    this.g.scale(0.75, 0.75);
    this.tex = new THREE14.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE14.SRGBColorSpace;
    this.tex.flipY = false;
    this.tex.anisotropy = 8;
    this.tex.generateMipmaps = true;
    this.tex.minFilter = THREE14.LinearMipmapLinearFilter;
    this.key = "";
    this.iris = "#7a6a66";
    this.lash = this.cheeks = true;
    this.ink = "#57484f";
    this.lip = "#8a4a4a";
  }
  draw(s) {
    const key = [s.eye, s.mouth, s.blush.toFixed(1), Math.round(s.lx * 14), Math.round(s.ly * 14), Math.round(s.blink * 7), s.brow, s.browy, Math.round(s.pop * 6), Math.round(s.mpop * 6), this.iris, this.lash, this.cheeks, this.ink, s.eye === "dizzy" ? Math.round(s.t * 12) : 0].join();
    if (key === this.key) return false;
    this.key = key;
    const g = this.g;
    g.clearRect(0, 0, FW, FH);
    for (const sd of this.cheeks ? [-1, 1] : []) {
      const x = fx(sd * 0.182), y = fy(1.243), r = g.createRadialGradient(x, y, 6, x, y, 235), a = 0.46 * s.blush;
      r.addColorStop(0, `rgba(255,122,124,${min(0.8, a)})`);
      r.addColorStop(0.42, `rgba(255,134,136,${min(0.62, a * 0.66)})`);
      r.addColorStop(1, "rgba(255,130,120,0)");
      g.save();
      g.translate(0, y * 0.26);
      g.scale(1, 0.74);
      g.fillStyle = r;
      g.fillRect(x - 240, y - 240, 480, 480);
      g.restore();
    }
    {
      const n = g.createRadialGradient(600, fy(1.262), 2, 600, fy(1.262), 34);
      n.addColorStop(0, "rgba(248,128,112,.30)");
      n.addColorStop(1, "rgba(248,128,112,0)");
      g.fillStyle = n;
      g.fillRect(560, fy(1.3), 80, 80);
    }
    for (const sd of [-1, 1]) this.eye(g, fx(sd * 0.138), fy(1.342), sd, s);
    this.mouth(g, s);
    this.tex.needsUpdate = true;
    return true;
  }
  eye(g, x, y, sd, s) {
    g.save();
    g.translate(x, y);
    g.scale(1.68, 1.68);
    g.lineCap = g.lineJoin = "round";
    const W2 = 97, H3 = 92, dark = this.ink, by = -124 - s.browy, tl = s.brow * 11 * sd;
    {
      const k = sd, a = by + tl * k * k;
      g.fillStyle = "rgba(98,80,84,.92)";
      g.beginPath();
      g.moveTo(-k * 37, by - tl * k * k * 0 - s.brow * 11 + 4);
      g.quadraticCurveTo(-k * 6, by - 13 - s.brow * 3, k * 40, by + s.brow * 9 + 1);
      g.quadraticCurveTo(-k * 4, by - 3 - s.brow * 3, -k * 36, by - s.brow * 11 + 10.5);
      g.quadraticCurveTo(-k * 41, by - s.brow * 11 + 8, -k * 37, by - s.brow * 11 + 4);
      g.fill();
    }
    const P3 = max(0.12, s.pop);
    const arc = (up, w2 = 78, h = 46, lw = 15) => {
      const k = up ? -1 : 1, y0 = up ? h * 0.45 : -h * 0.1, m = (up ? h * 1.95 : h * 1.55) * P3;
      g.fillStyle = dark;
      g.beginPath();
      g.moveTo(-w2 - 3, y0);
      g.quadraticCurveTo(0, y0 + k * (m + lw * 0.95), w2 + 3, y0);
      g.quadraticCurveTo(w2 + 4, y0 - k * 5, w2 - 3, y0 - k * 5);
      g.quadraticCurveTo(0, y0 + k * (m - lw * 1.05), -w2 + 3, y0 - k * 5);
      g.quadraticCurveTo(-w2 - 4, y0 - k * 5, -w2 - 3, y0);
      g.fill();
    };
    const lash = (px, py, dx, dy, w2 = 7) => {
      if (!this.lash) return;
      const l = hypot(dx, dy), nx = -dy / l * w2 / 2, ny = dx / l * w2 / 2;
      g.fillStyle = dark;
      g.beginPath();
      g.moveTo(px + nx, py + ny);
      g.quadraticCurveTo(px + dx * 0.6 + nx * 0.8, py + dy * 0.5 + ny * 0.8, px + dx, py + dy);
      g.quadraticCurveTo(px + dx * 0.5 - nx, py + dy * 0.4 - ny, px - nx, py - ny);
      g.fill();
    };
    let e = s.eye;
    if (e === "wink") e = sd > 0 ? "open" : "happy";
    if (e === "happy") {
      arc(true);
      lash(sd * 74, 16, sd * 17, 3);
      g.restore();
      return;
    }
    if (e === "calm") {
      g.translate(0, 8);
      arc(false, 62, 34, 13);
      lash(sd * 56, 4, sd * 15, 8);
      g.restore();
      return;
    }
    if (e === "closed") {
      g.translate(0, 22);
      arc(false);
      lash(sd * 52, 16, sd * 13, 16);
      lash(sd * 70, 3, sd * 17, 10);
      g.restore();
      return;
    }
    if (e === "squeeze") {
      g.strokeStyle = dark;
      g.lineWidth = 15;
      g.beginPath();
      g.moveTo(sd * 52, -48 * P3 + 4);
      g.lineTo(-sd * 40, 4);
      g.lineTo(sd * 52, 46 * P3 + 4);
      g.stroke();
      g.restore();
      return;
    }
    if (e === "heart") {
      g.scale(0.4 + 0.85 * P3, 0.4 + 0.85 * P3);
      const k = g.createLinearGradient(0, -60, 0, 60);
      k.addColorStop(0, "#ff7f9f");
      k.addColorStop(1, "#f2466f");
      g.fillStyle = k;
      g.beginPath();
      g.moveTo(0, 56);
      g.bezierCurveTo(-92, -4, -62, -66, -26, -58);
      g.bezierCurveTo(-10, -55, -2, -42, 0, -32);
      g.bezierCurveTo(2, -42, 10, -55, 26, -58);
      g.bezierCurveTo(62, -66, 92, -4, 0, 56);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.85)";
      g.beginPath();
      g.ellipse(-28, -32, 13, 9, -0.6, 0, 7);
      g.fill();
      g.restore();
      return;
    }
    const big = e === "wide" || e === "sparkle" || e === "star" || e === "teary", wide = big ? 1.05 : 1, b = clamp(max(s.blink, e === "shy" ? 0.16 : 0, e === "sleepy" ? 0.55 : 0), 0, 1);
    if (b > 0.93) {
      g.translate(0, 26);
      arc(false, 80, 30, 14);
      g.restore();
      return;
    }
    const top = lerp(-H3 * (big ? 1.05 : 0.92), H3 * 0.42, b);
    g.scale(wide, 1);
    g.save();
    g.beginPath();
    g.ellipse(0, 0, W2, H3 * wide, 0, 0, 7);
    g.clip();
    g.beginPath();
    g.moveTo(-W2 - 20, H3 * 2);
    g.lineTo(-W2 - 20, top + (b > 0.02 ? 34 : 0));
    g.quadraticCurveTo(0, top - (b > 0.02 ? 34 : 60), W2 + 20, top + (b > 0.02 ? 34 : 0));
    g.lineTo(W2 + 20, H3 * 2);
    g.clip();
    const w = g.createLinearGradient(0, -H3, 0, H3);
    w.addColorStop(0, "#c9cee0");
    w.addColorStop(0.36, "#f1f4fb");
    w.addColorStop(1, "#ffffff");
    g.fillStyle = w;
    g.fillRect(-W2, -H3 * 1.2, W2 * 2, H3 * 2.4);
    if (e === "dizzy") {
      g.strokeStyle = dark;
      g.lineWidth = 9;
      g.beginPath();
      for (let i = 0; i < 60; i++) {
        const a = i * 0.28 + s.t * 7 * sd, r = 4 + i * 1.05;
        g.lineTo(cos(a) * r, sin(a) * r);
      }
      g.stroke();
      g.restore();
    } else {
      const ix = -sd * 6 + s.lx * 26, iy = 2 + s.ly * 22, R3 = e === "wide" ? 57 : big ? 77 : 74, c = this.irc ??= new THREE14.Color(), hex = (m, l) => "#" + c.set(this.iris).lerp(new THREE14.Color(l), m).getHexString();
      g.save();
      g.translate(ix, iy);
      g.scale(1, 1.07);
      g.beginPath();
      g.arc(0, 0, R3, 0, 7);
      g.clip();
      let r = g.createLinearGradient(0, -R3, 0, R3);
      r.addColorStop(0, hex(0.7, "#241a24"));
      r.addColorStop(0.42, hex(0.2, "#2a1e26"));
      r.addColorStop(0.74, hex(0.22, "#fff1e6"));
      r.addColorStop(1, hex(0.55, "#fff4ea"));
      g.fillStyle = r;
      g.fillRect(-R3, -R3, R3 * 2, R3 * 2);
      for (let i = 0; i < 46; i++) {
        const a = i / 46 * 2 * PI + 0.05, q2 = 0.56 + i * 7 % 5 * 0.055, dn = sin(a) > 0;
        g.strokeStyle = i & 1 ? `rgba(255,248,240,${dn ? 0.2 : 0.09})` : "rgba(40,26,34,.13)";
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(cos(a) * R3 * 0.4, sin(a) * R3 * 0.4);
        g.lineTo(cos(a) * R3 * (q2 + 0.3), sin(a) * R3 * (q2 + 0.3));
        g.stroke();
      }
      r = g.createRadialGradient(0, R3 * 0.55, 2, 0, R3 * 0.55, R3 * 0.75);
      r.addColorStop(0, "rgba(255,240,228,.50)");
      r.addColorStop(1, "rgba(255,244,236,0)");
      g.fillStyle = r;
      g.fillRect(-R3, -R3, R3 * 2, R3 * 2);
      r = g.createRadialGradient(0, -3, R3 * 0.2, 0, -3, R3 * 0.5);
      r.addColorStop(0, hex(0.92, "#1a1118"));
      r.addColorStop(0.72, hex(0.86, "#1a1118"));
      r.addColorStop(1, "rgba(30,20,28,0)");
      g.fillStyle = r;
      g.fillRect(-R3, -R3, R3 * 2, R3 * 2);
      r = g.createRadialGradient(0, 0, R3 * 0.8, 0, 0, R3);
      r.addColorStop(0, "rgba(48,34,42,0)");
      r.addColorStop(0.7, hex(0.62, "#2a1e26"));
      r.addColorStop(1, hex(0.72, "#2a1e26"));
      g.fillStyle = r;
      g.fillRect(-R3, -R3, R3 * 2, R3 * 2);
      g.strokeStyle = "rgba(255,255,255,.42)";
      g.lineWidth = 5;
      g.beginPath();
      g.arc(0, 0, R3 * 0.74, PI * 0.22, PI * 0.6);
      g.stroke();
      g.restore();
      const sh = g.createLinearGradient(0, top, 0, top + 66);
      sh.addColorStop(0, "rgba(58,44,60,.50)");
      sh.addColorStop(1, "rgba(58,44,60,0)");
      g.fillStyle = sh;
      g.fillRect(-W2, top - 30, W2 * 2, 96);
      const star3 = (px, py, q2) => {
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = i * PI / 4 - PI / 2, l = i & 1 ? q2 * 0.36 : q2;
          g.lineTo(px + cos(a) * l, py + sin(a) * l);
        }
        g.closePath();
        g.fill();
      };
      g.fillStyle = "#fff";
      if (e === "star") {
        g.fillStyle = "#ffe27a";
        star3(ix, iy + 2, 44);
        g.fillStyle = "#fff";
      }
      g.beginPath();
      g.ellipse(ix - 27, iy - 30, big ? 21 : 18, big ? 24 : 21, -0.35, 0, 7);
      g.fill();
      g.globalAlpha = 0.88;
      g.beginPath();
      g.ellipse(ix + 27, iy + 27, 10, 11, 0, 0, 7);
      g.fill();
      g.globalAlpha = 0.6;
      g.beginPath();
      g.arc(ix - 40, iy + 8, 5, 0, 7);
      g.fill();
      g.globalAlpha = 1;
      if (e === "sparkle") {
        star3(ix + 30, iy - 24, 17);
        star3(ix - 10, iy + 40, 11);
      }
      if (e === "teary") {
        g.fillStyle = "rgba(214,240,255,.88)";
        g.beginPath();
        g.moveTo(-W2, H3);
        g.lineTo(-W2, H3 * 0.52);
        g.quadraticCurveTo(-W2 * 0.4, H3 * 0.38, 0, H3 * 0.56);
        g.quadraticCurveTo(W2 * 0.4, H3 * 0.38, W2, H3 * 0.52);
        g.lineTo(W2, H3 * 1.2);
        g.fill();
        g.fillStyle = "#fff";
        g.beginPath();
        g.ellipse(-30, H3 * 0.68, 9, 6, 0, 0, 7);
        g.ellipse(26, H3 * 0.74, 6, 4, 0, 0, 7);
        g.fill();
      }
      g.restore();
    }
    if (b < 0.02) {
      g.fillStyle = dark;
      g.beginPath();
      g.ellipse(0, 0, W2 + 6, H3 * wide + 10, 0, PI * 1.03, PI * 1.97);
      g.ellipse(-sd * 3, 9, W2 - 3, H3 * wide, 0, PI * 1.97, PI * 1.03, true);
      g.fill();
      lash(sd * 98, -16, sd * 17, -8, 11);
      lash(sd * 90, -38, sd * 13, -11, 8);
      g.strokeStyle = "rgba(150,104,104,.34)";
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(0, -2, W2 - 2, H3 * wide + 24, 0, PI * 1.2, PI * 1.8);
      g.stroke();
    } else {
      g.save();
      g.beginPath();
      g.rect(-W2 * 1.5, top - 80, W2 * 3, H3 * 2.6);
      g.clip();
      g.strokeStyle = dark;
      g.lineWidth = 14;
      const q2 = W2 * Math.sqrt(max(0.12, 1 - ((top + 20) / H3) ** 2));
      g.beginPath();
      g.moveTo(-q2, top + 26);
      g.quadraticCurveTo(0, top - 26, q2, top + 26);
      g.stroke();
      g.restore();
      lash(sd * q2, top + 24, sd * 18, 3, 9);
    }
    g.strokeStyle = "rgba(140,104,114,.30)";
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(0, 0, W2 + 1, H3 * wide + 1, 0, PI * 0.16, PI * 0.84);
    g.stroke();
    g.strokeStyle = "rgba(100,80,88,.45)";
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(0, 0, W2 + 1, H3 * wide + 1, 0, sd > 0 ? PI * 0.06 : PI * 0.72, sd > 0 ? PI * 0.28 : PI * 0.94);
    g.stroke();
    g.restore();
  }
  mouth(g, s) {
    g.save();
    g.translate(600, fy(1.226));
    const m = s.mpop;
    g.scale(1.55 * (0.72 + 0.28 * m), 1.55 * max(0.08, m));
    g.strokeStyle = this.lip;
    g.lineWidth = 7;
    g.lineCap = g.lineJoin = "round";
    const L = (...p) => {
      g.beginPath();
      g.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]);
      g.stroke();
    };
    const hole = (w, h, y = 0, teeth) => {
      const k = g.createLinearGradient(0, y, 0, y + h);
      k.addColorStop(0, "#742a35");
      k.addColorStop(1, "#a2434c");
      g.fillStyle = k;
      g.beginPath();
      g.moveTo(-w, y);
      g.quadraticCurveTo(0, y - h * 0.18, w, y);
      g.bezierCurveTo(w, y + h * 1.25, -w, y + h * 1.25, -w, y);
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = "#f58a8c";
      g.beginPath();
      g.ellipse(0, y + h * 0.98, w * 0.72, h * 0.42, 0, 0, 7);
      g.fill();
      g.fillStyle = "rgba(255,200,200,.55)";
      g.beginPath();
      g.ellipse(-w * 0.15, y + h * 0.72, w * 0.26, h * 0.09, 0, 0, 7);
      g.fill();
      if (teeth) {
        g.fillStyle = "#fffdfb";
        g.beginPath();
        g.moveTo(-w, y - h * 0.2);
        g.lineTo(w, y - h * 0.2);
        g.lineTo(w * 0.92, y + h * 0.13);
        g.quadraticCurveTo(0, y + h * 0.26, -w * 0.92, y + h * 0.13);
        g.fill();
      }
      g.restore();
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-w - 2, y - 2);
      g.quadraticCurveTo(0, y - h * 0.18, w + 2, y - 2);
      g.stroke();
    };
    const dark = (x, y, a, b) => {
      g.fillStyle = "#8d3b43";
      g.beginPath();
      g.ellipse(x, y, a, b, 0, 0, 7);
      g.fill();
    };
    switch (s.mouth) {
      case "line":
        L(-12, 2, 0, 5, 12, 2);
        break;
      case "smile":
        L(-22, -3, 0, 17, 22, -3);
        break;
      case "open":
        g.translate(0, -12);
        hole(31, 34);
        break;
      case "laugh":
        g.translate(0, -16);
        hole(39, 43, 0, 1);
        break;
      case "grin":
        g.translate(0, -8);
        hole(34, 24, 0, 1);
        break;
      case "tongue":
        g.fillStyle = "#f58a8c";
        g.beginPath();
        g.moveTo(-3, 5);
        g.bezierCurveTo(-3, 28, 21, 26, 18, 2);
        g.fill();
        g.strokeStyle = "rgba(190,80,90,.6)";
        g.lineWidth = 3;
        L(8, 8, 8, 12, 8, 16);
        g.strokeStyle = this.lip;
        g.lineWidth = 7;
        L(-25, -4, 0, 17, 25, -5);
        break;
      case "yawn":
        g.translate(0, -16);
        dark(0, 12, 21, 27);
        g.fillStyle = "#f58a8c";
        g.beginPath();
        g.ellipse(0, 27, 13, 9, 0, 0, 7);
        g.fill();
        break;
      case "o":
        dark(0, 1, 9, 11);
        break;
      case "side":
        L(-6, 5, 8, -3, 20, 1);
        break;
      case "smirk":
        L(-16, 3, 6, 11, 22, -7);
        break;
      case "kiss":
        L(-4, -9, 13, -7, 3, 0, 14, 7, -4, 9);
        break;
      case "wave":
        L(-24, 2, -16, -9, -8, 2, 0, 12, 8, 2, 16, -9, 24, 2);
        break;
      case "wobble":
        L(-26, 5, -19, -11, -12, 1, -6, 11, 0, 0, 6, -11, 12, 1, 19, 11, 26, -3);
        break;
      case "cat":
        L(-20, -3, -10, 13, 0, -1, 10, 13, 20, -3);
        break;
      case "sleep":
        dark(3, 2, 8, 6);
        break;
      case "pout":
        L(-17, 7, 0, -10, 17, 7);
        break;
      case "puff":
        L(-9, 4, 0, -5, 9, 4);
        g.strokeStyle = "rgba(226,110,104,.5)";
        g.lineWidth = 5;
        for (const k of [-1, 1]) L(k * 62, -26, k * 112, 4, k * 64, 32);
        break;
    }
    g.restore();
  }
};
var EMO = { wear: ["✨", "💫", "🤍"], head: ["🥰", "💖", "✨", "😚", "🫶"], face: ["😳", "💗", "😝", "🤭", "☺️"], belly: ["🤣", "😆", "💫", "🫧"], hand: ["🤝", "✌️", "👋", "🙌"], feet: ["👟", "💨", "🐾", "😗"], sleep: ["💢", "😪", "🥱"], game: ["🎮", "🔥", "👾", "⭐"], dance: ["🎵", "🎶", "💃", "✨"], held: ["😱", "🙀", "💦"], dizzy: ["😵‍💫", "💫", "⭐"], hi: ["👋", "💙", "✨"], cheer: ["🎉", "🎊", "⭐", "💙"], cat: ["🐾", "💗", "😻", "🐱", "✨"], dog: ["🐾", "💗", "🐶", "🦴", "✨"], bird: ["🎵", "💛", "🪶", "🐤", "✨"], throw: ["🎾", "✨"], feeddog: ["🦴", "🐶"], desk: ["💻", "✨", "📁", "☕"], think: ["💡", "🤔", "❓"], wai: ["🙏", "🤍", "✨"], peace: ["✌️", "✨", "💙"], clap: ["👏", "✨"], spin: ["💫", "✨"], water: ["💧", "🌱", "🌿", "✨"], tea: ["🍵", "🍪", "🤍"], read: ["📖", "💭", "✨"], guitar: ["🎵", "🎶", "🎸", "💙"], paint: ["🎨", "✨", "💗"], feed: ["🐟", "😺"], rain: ["☔", "🌧️", "💧"], snow: ["❄️", "⛄", "🤍"] };
var MAKE = {
  hat(id, big, M) {
    const H3 = HATS[id], k = new Kit2(M.hat);
    H3.make(k);
    const g = k.build(), q2 = new THREE14.Group();
    g.position.set(...H3.at || [0, 0, 0]);
    g.rotation.set(...H3.rot || [0, 0, 0]);
    q2.add(g);
    q2.position.set(0, 1.615 - 1.14, -0.025);
    q2.rotation.x = -0.2;
    return q2;
  },
  glasses(id, big, M) {
    const k = new Kit2(M.glasses);
    GLASSES[id](k);
    const g = k.build();
    g.position.set(0, 1.338 - 1.14, 0.356);
    return g;
  },
  neck(id, big, M, y0) {
    const g = new THREE14.Group(), k = new Kit2(M.neck);
    NECK[id].make(k, big);
    const a = k.build();
    g.add(a);
    if (id === "pearls" || id === "choker") {
      a.position.y = -y0;
      return g;
    }
    if (id === "scarf") {
      a.position.set(0, (big ? 1.045 : 1.04) - y0, big ? 0.012 : 0);
      a.scale.set(big ? 1.42 : 1.04, big ? 1.35 : 0.95, big ? 1.42 : 1.04);
      const q2 = new Kit2(M.neck);
      NECK.scarf.tail(q2);
      const b = q2.build();
      b.position.set(0, (big ? 1 : 1.01) - y0, big ? 0.385 : 0.245);
      b.rotation.x = big ? 0.06 : -0.1;
      if (big) b.scale.setScalar(1.15);
      g.add(b);
      g.tail = b;
    } else {
      a.position.set(0, (big ? 1.075 : 1.005) - y0, big ? 0.372 : 0.205);
      a.rotation.x = big ? 0 : -0.35;
      if (big) a.scale.setScalar(1.15);
    }
    return g;
  },
  acc(id, big, M) {
    const k = new Kit2(M.acc);
    ACC[id].make(k);
    const g = k.build();
    g.position.set(0, 1.615 - 1.14, -0.025);
    return g;
  },
  bag(id, big, M, y0) {
    const B = BAGS[id], g = new THREE14.Group(), k = new Kit2(M.bag);
    B.make(k);
    const a = g.bag = k.build();
    g.add(a);
    if (B.worn) {
      const [x, z] = [[0.275, [0.245, 0.262, 0.235]], [0.345, [0.335, 0.35, 0.3]], [0.33, [0.245, 0.345, 0.24]]][big], q2 = new Kit2(M.bag);
      B.strap(q2, x, z);
      const b = q2.build();
      b.position.y = -y0;
      g.add(b);
      a.home = V3(0.192, 0.5 - y0, z[1] + 0.04);
      a.sit = V3(x + 0.05, 0.52 - y0, 0.03);
      a.position.copy(a.home);
    }
    return g;
  },
  back(id, big, M, y0) {
    const g = new THREE14.Group(), zb = big ? 0.285 : 0.225;
    if (id === "backpack") {
      const k = new Kit2(M.back);
      BACK.backpack.make(k);
      const a = k.build();
      a.position.set(0, 0.735 - y0, -zb);
      g.add(a);
      const q2 = new Kit2(M.back);
      BACK.backpack.strap(q2, big ? 0.345 : 0.285, big ? 0.325 : 0.262, zb);
      const b = q2.build();
      b.position.y = -y0;
      g.add(b);
    } else {
      g.wing = [-1, 1].map((s) => {
        const k = new Kit2(M.back);
        BACK.wings.make(k, s);
        const a = k.build();
        a.position.set(s * 0.06, 0.8 - y0, -zb - 0.02);
        g.add(a);
        a.userData.s = s;
        return a;
      });
    }
    return g;
  }
};
var WEAR_V = 1;
var PAIR = /^(sleeve|hand|arm|[hm]?foot|boot|(sw|tee|sh|jk|jeo|bl|off|puff)Slv|sneak|slide|flip|slip|loafer|high|mary|ballet|heel|platform|lboot|[kl]sock)[LR]$/;
var FUZZ = { coat: "coat", collar: "coat", sleeve: "coat", sweater: "coat", swSlv: "coat", cardi: "coat", offknit: "coat", offSlv: "coat", slip: "sneak", hoodDown: "hoodD", hoodUp: "hoodU", hair: "hair", ahoge: "ahoge" };
var HANDY = /* @__PURE__ */ new Set(["idle", "look", "tap", "walk", "wave", "peace", "spin", "hop", "land", "dizzy", "held", "stretch"]);
var HAIR_V = 2;
var Chibi = class {
  constructor({ canvas: canvas2 = document.createElement("canvas"), layer = document.createElement("div"), onState } = {}) {
    this.pets = {};
    this.petBox = {};
    this.petCfg = { ...DEFAULT_PETS };
    canvas2.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent";
    layer.style.cssText = "position:absolute;inset:0;pointer-events:none;overflow:visible";
    canvas2.setAttribute("role", "img");
    canvas2.setAttribute("aria-label", "ตัวละครจิบิ 3 มิติ แตะเพื่อเล่นด้วย");
    if (!document.getElementById("chibi-css")) {
      const s = document.createElement("style");
      s.id = "chibi-css";
      s.textContent = '.emo{position:absolute;line-height:1;will-change:transform,opacity;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;pointer-events:none}.emo.zz{font:800 1em/1 ui-rounded,"SF Pro Rounded",system-ui,sans-serif;color:#fff;text-shadow:0 2px 8px rgba(30,60,120,.45)}';
      document.head.append(s);
    }
    Object.assign(this, { canvas: canvas2, layer, onState });
    this.listeners = [];
    const r = this.renderer = new THREE14.WebGLRenderer({ canvas: canvas2, antialias: true, alpha: true, powerPreference: "high-performance" });
    r.outputColorSpace = THREE14.SRGBColorSpace;
    r.toneMapping = THREE14.NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE14.PCFShadowMap;
    r.setClearColor(0, 0);
    r.debug.checkShaderErrors = false;
    this.scene = new THREE14.Scene();
    this.cam = new THREE14.PerspectiveCamera(24, 1, 0.5, 60);
    this.view = { yaw: 0, pitch: 0.07, dist: 6.9, tyaw: 0, tpitch: 0.07, tdist: 6.9, y: 1.1, ty: 1.1, x: 0 };
    this.pos = V3(0, 0, 0);
    this.vel = V3(0, 0, 0);
    this.yaw = 0;
    this.tyaw = 0;
    this.phase = 0;
    this.floor = () => 0;
    this.scale = 1;
    this.bound = [-1.6, 1.6];
    this.auto = true;
    this.stroll = false;
    this.state = "idle";
    this.st = 0;
    this.bl = new Blend(REST3);
    this.cur = { ...REST3 };
    {
      const K = { sq: 300, hy: 520, hr: 260, hx: 260, tw: 200, cx: 170, cy: 150, cr: 170, nx: 95, ny: 90, nr: 75, lsh: 170, rsh: 170 };
      for (const k of ["lx", "ly", "lz", "rx_", "ry_", "rz_"]) K[k] = 190;
      for (const k of ["lex", "ley", "lez", "rex", "rey", "rez", "lhx", "lhy", "lhz", "rhx", "rhy", "rhz"]) K[k] = 130;
      for (const k of ["lgx", "lgz", "lkn", "lft", "rgx", "rgz", "rkn", "rft"]) K[k] = 480;
      for (const k of ["lopen", "ropen", "lgrip", "rgrip", "lpt", "rpt", "aim"]) K[k] = 210;
      this.fo = new Follow(K);
    }
    this.zr = [0, 0];
    this.dark = 0;
    this.side = 1;
    this.queue = [];
    this.mood = null;
    this.look = [0, 0];
    this.lookT = [0, 0];
    this.blink = 0;
    this.nextBlink = 2;
    this.hold = 3;
    this.sp = { ax: 0, az: 0, avx: 0, avz: 0, sx: 0, sz: 0, svx: 0, svz: 0, sway: V3(0, 0, 0), swv: V3(0, 0, 0), hem: V3(0, 0, 0), hemv: V3(0, 0, 0), swing: 0, swingv: 0, sq: 0, sqv: 0, hood: 0, hoodv: 0, con: 0, pil: 0, phones: 0, lhx: 0, lhy: 0, lhp: null };
    this.face = new Face();
    this.clicks = [];
    this.outfit = { ...DEFAULT_OUTFIT };
    this.time = 0;
    this.flail = 1;
    this.win = false;
    this.uSway = { value: this.sp.sway };
    this.uHood = { value: 0 };
    this.uHat = { value: new THREE14.Vector4(0, 1, 0, 0) };
    this.dprCap = min(devicePixelRatio || 1, 2.5);
    this.dpr = this.dprCap;
    this.ft = [];
    this.fps = 0;
    this.hot = this.seen = -1e9;
    this.root = new THREE14.Group();
    this.pivot = new THREE14.Group();
    this.root.add(this.pivot);
    this.scene.add(this.root);
    this.lights();
    this.input();
  }
  lights() {
    this.pl = [new THREE14.PointLight("#ffc98a", 0, 4.5, 1.4), new THREE14.PointLight("#a9e2ff", 0, 1.6, 1.5), this.glow = new THREE14.PointLight("#8fe9ff", 0, 1.1, 1.6)];
    this.scene.add(...this.pl);
    this.big = !matchMedia("(pointer:coarse)").matches;
    const env2 = new THREE14.Scene();
    env2.background = new THREE14.Color("#dbe5f7");
    const card = (c2, i, x, y, z, w, h) => {
      const m = new THREE14.Mesh(new THREE14.PlaneGeometry(w, h), new THREE14.MeshBasicMaterial({ color: new THREE14.Color(c2).multiplyScalar(i), side: 2 }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      env2.add(m);
    };
    card("#ffffff", 3.1, 0, 9, 3, 12, 9);
    card("#fff3ea", 1.9, -8, 3, 6, 7, 8);
    card("#e6eefc", 2, 8, 2, -3, 6, 9);
    card("#eef2fc", 1.3, 0, -7, 2, 14, 12);
    card("#ffffff", 1.4, 5, 4, 8, 4, 5);
    const pm = new THREE14.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(env2, 0.06).texture;
    this.scene.environmentIntensity = 0.52;
    pm.dispose();
    const k = this.key = new THREE14.DirectionalLight("#fff6ee", 1);
    k.position.set(-1.7, 4.2, 3.6);
    k.castShadow = true;
    {
      const s = this.big ? 2048 : 1024;
      k.shadow.mapSize.set(s, s);
    }
    k.shadow.radius = this.big ? 9 : 5;
    k.shadow.intensity = 0.55;
    k.shadow.bias = -6e-4;
    k.shadow.normalBias = 0.022;
    Object.assign(k.shadow.camera, { left: -1.5, right: 1.5, top: 1.6, bottom: -1.5, near: 0.5, far: 11 });
    this.scene.add(k, k.target);
    const b = this.rim = new THREE14.DirectionalLight("#fff1dc", 1.5);
    b.position.set(2.6, 2.4, -3.4);
    this.scene.add(b, b.target);
    const f = this.fill = new THREE14.DirectionalLight("#ffffff", 0.32);
    f.position.set(0.5, 1.2, 5);
    this.scene.add(f, f.target);
    this.ground = new THREE14.Mesh(new THREE14.PlaneGeometry(9, 9), new THREE14.ShadowMaterial({ color: "#2b4a78", opacity: 0.15 }));
    this.ground.rotation.x = -PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d"), q2 = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    q2.addColorStop(0, "rgba(32,54,96,.62)");
    q2.addColorStop(0.45, "rgba(32,54,96,.26)");
    q2.addColorStop(1, "rgba(32,54,96,0)");
    g.fillStyle = q2;
    g.fillRect(0, 0, 128, 128);
    this.blob = new THREE14.Mesh(new THREE14.PlaneGeometry(1, 1), new THREE14.MeshBasicMaterial({ map: new THREE14.CanvasTexture(c), transparent: true, depthWrite: false }));
    this.blob.rotation.x = -PI / 2;
    this.blob.renderOrder = -1;
    this.scene.add(this.blob);
  }
  async load(buf, catBuf) {
    const L = new GLTFLoader2();
    L.setMeshoptDecoder(MeshoptDecoder2);
    const [gl, cg] = await Promise.all([L.parseAsync(buf, ""), catBuf ? L.parseAsync(catBuf, "") : null]);
    if (cg) {
      const k = new Cat(this);
      k.build(cg);
      this.petAdd("cat", k);
      k.dress(CATS[0]);
      if (this.petCfg.cat !== "none") this.pets.cat = k;
    }
    this.pivot.add(gl.scene);
    this.m = {};
    this.b = {};
    this.uBr = { value: new THREE14.Vector4(0, 0, 0, 0) };
    const cloth = (o = {}) => patch(new THREE14.MeshPhysicalMaterial({ roughness: 0.86, sheen: 0.35, sheenRoughness: 0.6, sheenColor: "#ffffff" }), { cloth: 1, rim: 0.34, ...o });
    const mats = this.mat = {
      coat: cloth({ pat: 1, br: this.uBr, long: 1 }),
      hoodD: cloth({ pop: [0, 1.05, -0.1] }),
      hoodU: cloth({ pop: [0, 1.15, -0.1] }),
      pants: cloth({ rim: 0.22, shade: "#6a6a80", two: "#ffd98a", skirt: 1, long: 1 }),
      sneak: cloth({ two: "#fdfdff" }),
      inner: cloth({ under: 1 }),
      trim: cloth(),
      string: cloth(),
      boots: patch(new THREE14.MeshPhysicalMaterial({ roughness: 0.52, clearcoat: 0.22, clearcoatRoughness: 0.45 }), { rim: 0.3 }),
      skin: patch(new THREE14.MeshPhysicalMaterial({ color: "#fff0e6", emissive: "#ff9d80", emissiveIntensity: 0.13, roughness: 0.58, sheen: 0.4, sheenRoughness: 0.5, sheenColor: "#ffc4b4" }), { shade: "#f2b3a4", rim: 0.26 }),
      limb: patch(new THREE14.MeshPhysicalMaterial({ color: "#ffe5d8", emissive: "#ff9d80", emissiveIntensity: 0.06, roughness: 0.6, sheen: 0.3, sheenRoughness: 0.5, sheenColor: "#ffc4b4" }), { shade: "#f2b3a4", rim: 0.2, soft: 0.06 }),
      hair: patch(new THREE14.MeshPhysicalMaterial({ emissive: "#aebbe0", emissiveIntensity: 0.08, roughness: 0.5, sheen: 0.36, sheenRoughness: 0.4, sheenColor: "#e8f0ff" }), { shade: "#bac5e4", rim: 0.36, lock: 1, sway: this.uSway, hood: this.uHood, hat: this.uHat }),
      ahoge: patch(new THREE14.MeshPhysicalMaterial({ emissive: "#aebbe0", emissiveIntensity: 0.08, roughness: 0.5 }), { rim: 0.36, shade: "#bac5e4", lock: 1 }),
      metal: patch(new THREE14.MeshStandardMaterial({ color: "#eef1f8", roughness: 0.32, metalness: 0.35 }), { rim: 0.1 }),
      face: patch(new THREE14.MeshPhysicalMaterial({ map: this.face.tex, transparent: true, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2 }), { shade: "#e9b3ac", rim: 0 })
    };
    for (const [k, o] of [["coat", { pat: 1, br: this.uBr, long: 1 }], ["hoodD", {}], ["hoodU", {}]]) {
      const q2 = patch(new THREE14.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.22, sheen: 0.35, sheenRoughness: 0.6, sheenColor: "#ffffff" }), { rim: 0.34, ...o });
      q2.userData.u = { ...mats[k].userData.u, uCloth: { value: 0 } };
      q2.color = mats[k].color;
      mats[k + "R"] = q2;
    }
    mats.sock = cloth();
    const by = this.by = { coat: "coat", collar: "coat", sleeveL: "coat", sleeveR: "coat", hoodDown: "hoodD", hoodUp: "hoodU", handL: "limb", handR: "limb", bootL: "boots", bootR: "boots", tee: "coat", legs: "limb", bust: "skin" };
    for (const T3 of Object.values(TOPS)) for (const k of ["trim", "inner", "coat"]) for (const n of T3[k] || []) by[n] ??= k;
    for (const n of Object.values(BOTTOMS).flat()) by[n] = "pants";
    for (const n of Object.values(SHOES).flat()) by[n] ??= /foot/.test(n) ? "limb" : /^(mary|heel|lboot)/.test(n) ? "boots" : "sneak";
    for (const k of ["L", "R"]) {
      by["arm" + k] = "limb";
      by["ksock" + k] = by["lsock" + k] = "sock";
    }
    mats.skin.envMap = mats.face.envMap = this.scene.environment;
    mats.skin.envMapIntensity = 0.86;
    mats.face.envMapIntensity = 0.86;
    this.fuzz = [];
    const fur = (k, src, fu, o = {}) => {
      const m = patch(new THREE14.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: true }), { fur: fu, rim: 0.3, soft: 0.14, ...o, share: { uPop: src.userData.u.uPop, uPopC: src.userData.u.uPopC, uShade: src.userData.u.uShade, ...o.pat ? { uPat: src.userData.u.uPat, uPatC: src.userData.u.uPatC, uPatK: src.userData.u.uPatK, uCut: src.userData.u.uCut, uIn: src.userData.u.uIn } : {} } });
      m.color = src.color;
      this.furM[k] = [m, fu];
    };
    this.furM = {};
    const cf = { len: 0.026, freq: 138, n: this.big ? 7 : 6, useB: true };
    fur("coat", mats.coat, cf, { pat: 1, br: this.uBr });
    fur("sneak", mats.sneak, cf);
    fur("hoodD", mats.hoodD, cf);
    fur("hoodU", mats.hoodU, cf);
    fur("hair", mats.hair, { len: 0.01, freq: 140, n: this.big ? 5 : 4, useB: false }, { lock: 1, sway: this.uSway, hood: this.uHood, hat: this.uHat });
    fur("ahoge", mats.ahoge, { len: 0.01, freq: 125, n: 5, useB: false }, { lock: 1 });
    const L0 = [];
    gl.scene.traverse((o) => {
      if (o.isBone) this.b[o.name] = o;
      if (o.isSkinnedMesh) L0.push(o);
    });
    this.skel = L0[0].skeleton;
    this.body = L0[0].parent;
    this.parts = {};
    for (const o of L0) {
      this.own(o.material.name, o.geometry);
      o.removeFromParent();
    }
    this.m.face.renderOrder = 2;
    for (const k in this.b) this.b[k].userData.r = this.b[k].position.clone();
    this.rig();
    this.props();
    this.wearM = wearMats(patch);
    this.worn = {};
    this.wants = /* @__PURE__ */ new Set();
    this.done = () => {
    };
    this.sync = true;
    this.dressed = false;
    this.hairs = { soft: Promise.resolve(this.hairOn = { id: "soft", geo: this.m.hair.geometry, fur: this.fuzz.find((f) => f[0] === this.m.hair)[1].geometry }) };
    await this.hairLoad(this.outfit.style).then((h) => this.hairSet(h), (e) => console.warn("โหลดทรงผมไม่ได้", e));
    await this.partsLoad(this.outfit).catch((e) => {
      console.warn(e);
      for (const k of ["top", "bottom", "shoes", "sock"]) this.outfit[k] = DEFAULT_OUTFIT[k];
    });
    this.setOutfit(this.outfit);
    this.wear();
    this.pose(0);
    this.rest = [...Object.values(this.b), this.pivot].map((o) => [o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
    this.face.draw(this.faceState(0));
    this.ready = true;
    if (!this.room3) {
      this.room3 = new Room(this.pl, this.roomCfg);
      this.scene.add(this.room3.g);
      this.room3.g.visible = false;
    }
    this.life = new Life(this);
    this.sky = new Sky(this);
    this.setSky(this.skyCfg || {});
    this.catHat();
    this.setDecor(this.decor);
    this.resize();
    if (!this.big) this.thin(3);
    await this.compile();
    if (this.petBox.cat) this.setPets({}).catch((e) => console.warn(e));
  }
  // ลงทะเบียนชิ้นส่วนหนึ่งชิ้นกับโครงกระดูกหลัก · ชิ้นข้างซ้ายสร้างข้างขวาให้ด้วย · คืนเมชที่เพิ่ม
  own(n, g) {
    const out = [], put2 = (n2, g2) => {
      const o = new THREE14.SkinnedMesh(g2, this.mat[this.by[n2] || n2]);
      o.name = "m_" + n2;
      o.bind(this.skel, new THREE14.Matrix4());
      o.castShadow = n2 !== "face" && n2 !== "metal" && n2 !== "string";
      o.receiveShadow = true;
      o.frustumCulled = false;
      o.visible = !this.ready;
      this.body.add(o);
      this.m[n2] = o;
      out.push(o);
      const F3 = this.furM[FUZZ[n2.replace(/[LR]$/, "")]];
      if (F3) {
        const f = new THREE14.SkinnedMesh(shellGeo(g2, F3[1].n, F3[1].useB), F3[0]);
        f.bind(this.skel, o.bindMatrix);
        f.frustumCulled = false;
        f.receiveShadow = true;
        f.renderOrder = 1;
        f.visible = false;
        f.userData.n = n2;
        if (this.thinK) f.geometry.setDrawRange(0, f.geometry.userData.per * this.thinK);
        this.body.add(f);
        this.fuzz.push([o, f]);
        out.push(f);
      }
    };
    g.setAttribute("aBake", g.attributes.color);
    g.deleteAttribute("color");
    if (/Slv|^sleeve/.test(n)) {
      const k = g.attributes.aBake;
      for (let i = 0; i < k.count; i++) k.setY(i, 1);
    }
    if (n === "face") {
      const q2 = g.attributes.position, uv = new Float32Array(q2.count * 2);
      for (let i = 0; i < q2.count; i++) {
        uv[i * 2] = (q2.getX(i) + 0.3) / 0.6;
        uv[i * 2 + 1] = 1 - (q2.getY(i) - 1.155) / 0.4;
      }
      g.setAttribute("uv", new THREE14.BufferAttribute(uv, 2));
    }
    put2(n, g);
    if (PAIR.test(n)) put2(n.slice(0, -1) + "R", this.flip(g));
    return out;
  }
  flip(g) {
    const o = new THREE14.BufferGeometry(), A = g.attributes, B = this.skel.bones, sw = B.map((b) => {
      const n = b.name.replace(/[LR]$/, (q2) => q2 === "L" ? "R" : "L"), i = B.findIndex((q2) => q2.name === n);
      return /^(head|chest)$/.test(b.name) || i < 0 ? B.indexOf(b) : i;
    });
    for (const k of ["position", "normal", "aBake", "skinIndex", "skinWeight"]) {
      const a = A[k], s = a.itemSize, v = k === "skinIndex" ? new Uint8Array(a.count * s) : new Float32Array(a.count * s);
      for (let i = 0, j = 0; i < a.count; i++) for (let c = 0; c < s; c++) {
        const x = a.getComponent(i, c);
        v[j++] = k === "skinIndex" ? sw[x] : c === 0 && (k === "position" || k === "normal") ? -x : x;
      }
      o.setAttribute(k, new THREE14.BufferAttribute(v, s));
    }
    const ix = g.index.array.slice();
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i];
      ix[i] = ix[i + 1];
      ix[i + 1] = t;
    }
    o.setIndex(new THREE14.BufferAttribute(ix, 1));
    return o;
  }
  // โหลดชิ้นที่ชุด f ต้องใช้และยังไม่มี · โหลดไม่ได้ = ลองใหม่ได้รอบหน้า
  partsLoad(f) {
    return Promise.all([...partsOf(f)].filter((n) => !this.m[n]).map((n) => this.partLoad(n.replace(/R$/, (q2) => PAIR.test(n) ? "L" : q2))));
  }
  partLoad(n) {
    return this.parts[n] ??= (async () => {
      const r = await fetch(`${this.wearUrl ?? "wear/"}${n}.glb?v=${WEAR_V}`).catch(() => ({}));
      if (!r.ok) throw new Error("โหลดเสื้อผ้าไม่ได้ เช็คอินเทอร์เน็ตแล้วลองอีกครั้ง");
      const L = new GLTFLoader2();
      L.setMeshoptDecoder(MeshoptDecoder2);
      const gl = await L.parseAsync(await r.arrayBuffer(), "");
      let q2;
      gl.scene.traverse((o) => {
        if (o.isSkinnedMesh) q2 = o;
      });
      const J = q2.skeleton.bones.map((b) => this.skel.bones.findIndex((c) => c.name === b.name));
      if (J.some((v, i) => v !== i)) {
        const a = q2.geometry.attributes.skinIndex;
        for (let i = 0; i < a.count; i++) for (let c = 0; c < 4; c++) a.setComponent(i, c, J[a.getComponent(i, c)]);
      }
      const M = this.own(n, q2.geometry);
      this.wake?.();
      if (this.ready && !this.sync) await new Promise((ok) => {
        (this.jobs ??= []).unshift(...M.map((o) => () => this.warmDraw([o])), ok);
        this.warmed = false;
      });
    })().catch((e) => {
      delete this.parts[n];
      throw e;
    });
  }
  // ---------- เตรียมของล่วงหน้า ให้เปลี่ยนชุดหรือท่าได้โดยภาพไม่ค้าง ----------
  // 1) compile: ส่ง shader ทุกแบบไปคอมไพล์ขนานตอนโหลด  2) warmStep: หลังเริ่มเล่น ทยอยปั้นและวาดของที่ยังไม่เคยขึ้นจอ เฟรมละชิ้น
  async compile() {
    const m = this.m, sw = new THREE14.Group(), g = new THREE14.PlaneGeometry(0.1, 0.1), n = g.attributes.position.count;
    g.setAttribute("aBake", new THREE14.BufferAttribute(new Float32Array(n * 4).fill(1), 4));
    g.setAttribute("aSh", new THREE14.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute("color", new THREE14.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    if (this.room3) for (const q2 of this.room3.mats()) sw.add(new THREE14.Mesh(g, q2));
    for (const M of Object.values(this.wearM)) for (const q2 of new Set(Object.values(M))) sw.add(new THREE14.Mesh(g, q2));
    {
      const q2 = this.m.ahoge.geometry, sh = this.fuzz.find((f) => f[0] === this.m.ahoge)[1].geometry;
      for (const [m2, G] of [...["sneak", "inner", "trim", "sock", "limb", "pants", "boots"].map((k) => [this.mat[k], q2]), [this.furM.sneak[0], sh]]) {
        const o = new THREE14.SkinnedMesh(G, m2);
        o.bind(this.skel, new THREE14.Matrix4());
        o.receiveShadow = true;
        sw.add(o);
      }
    }
    const go = async (o) => {
      let t;
      await Promise.race([this.renderer.compileAsync(o, this.cam, this.scene), new Promise((r) => t = setTimeout(r, 4e3))]);
      clearTimeout(t);
    };
    const all = [this.root, sw, this.ground, this.blob, this.wand, this.toyG, this.line, ...this.life.all()];
    const k0 = this.petBox.cat;
    if (k0) all.push(k0.root, k0.blob, this.room3.g);
    for (const o of all) await go(o);
    this.rain(true);
    await go(this.root);
    this.rain(this.outfit.top === "raincoat");
    for (const n2 of CATALOG.find((s) => s.key === "pattern").items.map((i) => i.id).slice(1)) this.renderer.initTexture(patternTex(n2));
    const jobs = this.jobs = [], one2 = (...o) => jobs.push(() => this.warmDraw(o));
    for (const k in m) one2(m[k]);
    for (const [, f] of this.fuzz) one2(f);
    one2(this.console);
    one2(this.pillow);
    one2(this.wand, this.toyG, this.line);
    one2(this.phones);
    for (const o of this.life.all()) one2(o);
    if (k0) {
      one2(this.sky.dusk, this.sky.grey, this.sky.pile, ...this.sky.fx);
      if (k0.hat) one2(k0.hat);
      for (const f of this.sky.textures()) jobs.push(() => this.renderer.initTexture(typeof f === "function" ? f() : f));
    }
    jobs.push(() => {
      this.rain(true);
      this.warmDraw([m.coat, m.hoodDown, m.hoodUp]);
      this.rain(this.outfit.top === "raincoat");
    });
  }
  rain(on) {
    const m = this.m, a = this.mat;
    if (this.wet === on) return;
    this.wet = on;
    for (const k of ["coat", "collar", "sleeveL", "sleeveR"]) m[k].material = on ? a.coatR : a.coat;
    m.hoodDown.material = on ? a.hoodDR : a.hoodD;
    m.hoodUp.material = on ? a.hoodUR : a.hoodU;
  }
  build(k, id, big) {
    const key = `${k}:${id}${big}`, W2 = this.worn;
    return [
      () => {
        if (W2[key]) return;
        const o = W2[key] = MAKE[k](id, big, this.wearM, this.chestW.y);
        o.visible = false;
        o.traverse((q2) => {
          q2.frustumCulled = false;
        });
        (k === "bag" && !BAGS[id].worn ? this.pivot : this.b[/^(hat|glasses|acc)$/.test(k) ? "head" : "chest"]).add(o);
        if (this.thinK) this.thinWear(this.thinK);
      },
      () => {
        const o = W2[key];
        if (!o.hot) {
          if (!this.sync) this.warmDraw([o]);
          o.hot = true;
        }
        if (this.wants.delete(key)) {
          this.dress();
          this.wear();
          if (!this.wants.size) this.done();
        }
      }
    ];
  }
  warmStep() {
    const J = this.jobs, t = performance.now();
    let f;
    while (f = J?.shift()) {
      f();
      if (!f.lite || !J[0]?.lite || performance.now() - t > 4) break;
    }
    if (this.jobs && !this.jobs.length) this.warmed = true;
  }
  warmDraw(L) {
    const r = this.renderer, was = [], lay = [];
    for (const o of L) {
      for (let q2 = o; q2; q2 = q2.parent) {
        was.push([q2, q2.visible]);
        q2.visible = true;
      }
      o.traverse((q2) => {
        if (q2.isMesh || q2.isLine || q2.isSprite) {
          q2.layers.enable(5);
          lay.push(q2);
        }
      });
    }
    this.scene.traverse((q2) => {
      if (q2.isLight) q2.layers.enable(5);
    });
    this.cam.layers.set(5);
    const a = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    r.setScissorTest(true);
    r.setScissor(0, 0, 1, 1);
    r.render(this.scene, this.cam);
    r.setScissorTest(false);
    r.shadowMap.autoUpdate = a;
    this.cam.layers.set(0);
    this.cam.layers.enable(1);
    for (const q2 of lay) q2.layers.disable(5);
    for (const [q2, v] of was.reverse()) q2.visible = v;
  }
  rig() {
    const w = (n) => {
      const v = V3(0, 0, 0);
      for (let o = this.b[n]; o && o.isBone; o = o.parent) v.add(o.userData.r);
      return v;
    }, basis = (d, n) => {
      const x = d.clone().normalize(), z = n.clone().addScaledVector(x, -n.dot(x)).normalize();
      return new THREE14.Quaternion().setFromRotationMatrix(new THREE14.Matrix4().makeBasis(x, V3().crossVectors(z, x), z));
    };
    this.basis = basis;
    this.chestW = w("chest");
    this.arm = {};
    for (const k of ["L", "R"]) {
      const S = w("arm" + k), E = w("fore" + k), W2 = w("hand" + k), u = E.clone().sub(S), v = W2.clone().sub(E), n = V3().crossVectors(u, v).normalize();
      this.arm[k] = { S, a: u.length(), b: v.length(), qu: basis(u, n).invert(), qv: basis(v, n).invert(), sg: k === "L" ? 1 : -1 };
    }
  }
  ik(k, x, y, z, ex, ey, ez, hx, hy, hz, sh) {
    const A = this.arm[k], s = A.sg, S = A.S, d = V3(x * s, y, z).sub(S), l = clamp(d.length(), 0.08, (A.a + A.b) * 0.995);
    d.normalize();
    const c = clamp((A.a * A.a + l * l - A.b * A.b) / (2 * A.a * l), -1, 1), q2 = V3(ex * s, ey, ez);
    q2.addScaledVector(d, -q2.dot(d)).normalize();
    const E = d.clone().multiplyScalar(c * A.a).addScaledVector(q2, Math.sqrt(1 - c * c) * A.a), v = d.clone().multiplyScalar(l).sub(E), n = V3().crossVectors(E, v).normalize();
    const Q = this.basis(E, n).multiply(A.qu), R3 = this.basis(v, n).multiply(A.qv), b = this.b;
    b["arm" + k].quaternion.copy(Q);
    b["arm" + k].position.copy(b["arm" + k].userData.r);
    b["arm" + k].position.y += sh;
    b["fore" + k].quaternion.copy(Q.clone().invert().multiply(R3));
    b["hand" + k].rotation.set(hx, hy * s, hz * s);
    const am = this.cur.aim;
    if (am > 0.01) {
      const T3 = this.basis(V3(0, 0.93, 0.36), V3(-s, 0, 0)).multiply(this.basis(V3(0, -1, 0), V3(-s, 0, 0)).invert());
      b["hand" + k].quaternion.slerp(R3.clone().invert().multiply(T3), am);
    }
  }
  // นิ้ว: op แบ, gr กำ, pt ชูสองนิ้ว (0-1) ผสมกันได้ ขยับเองเบาๆ
  fingers(k, op, gr, pt) {
    const b = this.b, g = k === "L" ? 1 : -1, t = this.time;
    for (let i = 0; i < 4; i++) {
      let a = lerp(0.36 + 0.07 * i, 0.05, op), q2 = SPLAY[i] * 0.9 * (1 - op);
      a = lerp(a, 1.42, gr);
      if (pt) {
        a = lerp(a, i < 2 ? 0.02 : 1.62, pt);
        q2 = lerp(q2, [-0.1, 0.16, 0.05, 0.3][i], pt);
      }
      a += sin(t * (0.8 + i * 0.13) + i * 1.7 + g) * 0.035 * (1 - gr);
      b[`f${i}a${k}`].rotation.set(q2, 0, -a * g);
      b[`f${i}b${k}`].rotation.z = -a * 1.12 * g;
    }
    const h = lerp(0.28, 0.02, op) + gr * 0.55 + pt * 0.75;
    b["f4a" + k].rotation.set(pt * 0.5 + gr * 0.2, -h * g, 0);
    b["f4b" + k].rotation.y = -h * 0.8 * g;
  }
  props() {
    const std = (c2, r = 0.35, o = {}) => new THREE14.MeshPhysicalMaterial({ color: c2, roughness: r, clearcoat: 0.5, clearcoatRoughness: 0.3, ...o }), add = (g2, m, p, x, y2, z, rx = 0) => {
      const o = new THREE14.Mesh(g2, m);
      o.position.set(x, y2, z);
      o.rotation.x = rx;
      o.castShadow = true;
      p.add(o);
      return o;
    };
    const c = this.console = new THREE14.Group(), body = std("#63dcdc", 0.35, { emissive: "#2aa6b4", emissiveIntensity: 0.25 }), dk = std("#2b3448", 0.2), y = std("#ffd35c"), pk = std("#ff8fa3");
    add(new RoundedBoxGeometry4(0.33, 0.17, 0.042, 5, 0.021), body, c, 0, 0, 0);
    add(new RoundedBoxGeometry4(0.18, 0.125, 8e-3, 3, 4e-3), dk, c, 0, 0, -0.021);
    const cv2 = document.createElement("canvas");
    cv2.width = 128;
    cv2.height = 88;
    this.scr = cv2.getContext("2d");
    this.scrT = new THREE14.CanvasTexture(cv2);
    this.scrT.colorSpace = THREE14.SRGBColorSpace;
    const sc = add(new THREE14.PlaneGeometry(0.16, 0.108), new THREE14.MeshBasicMaterial({ map: this.scrT }), c, 0, 0, -0.0255);
    sc.rotation.y = PI;
    sc.castShadow = false;
    const btn = new THREE14.CylinderGeometry(95e-4, 0.0105, 0.01, 20);
    [[-0.128, 0.022, y], [-0.128, -0.018, pk], [-0.108, 2e-3, dk], [-0.148, 2e-3, dk]].forEach(([a, b, m]) => add(btn, m, c, a, b, -0.024, PI / 2));
    add(new THREE14.CylinderGeometry(0.018, 0.02, 0.016, 24), dk, c, 0.128, 0.012, -0.026, PI / 2);
    const heart3 = new THREE14.Shape();
    heart3.moveTo(0, -0.026);
    heart3.bezierCurveTo(-0.05, 4e-3, -0.03, 0.036, 0, 0.014);
    heart3.bezierCurveTo(0.03, 0.036, 0.05, 4e-3, 0, -0.026);
    add(new THREE14.ExtrudeGeometry(heart3, { depth: 4e-3, bevelEnabled: true, bevelSize: 2e-3, bevelThickness: 2e-3, bevelSegments: 3 }), std("#ffffff", 0.3), c, 0, 0, 0.02);
    add(new THREE14.CapsuleGeometry(8e-3, 0.05, 6, 12), y, c, -0.11, 0.083, 0).rotation.z = PI / 2;
    add(new THREE14.CapsuleGeometry(8e-3, 0.05, 6, 12), y, c, 0.11, 0.083, 0).rotation.z = PI / 2;
    c.position.set(0, 0.775 - this.chestW.y, 0.395);
    c.rotation.x = 0.55;
    this.b.chest.add(c);
    c.visible = false;
    const g = new THREE14.SphereGeometry(1, 56, 40), P3 = g.attributes.position;
    for (let i = 0; i < P3.count; i++) {
      let a = P3.getX(i), b = P3.getY(i), d = P3.getZ(i);
      const f = 1 / Math.pow(abs(a) ** 3.2 + abs(d) ** 3.2 + 1e-9, 1 / 3.2) * hypot(a, d) || 0, e = max(abs(a), abs(d));
      a *= f;
      d *= f;
      P3.setXYZ(i, a * 0.5, b * (0.135 * (1 - 0.55 * e ** 4)) - 0.035 * exp(-(a * a + d * d) * 5) * (b > 0 ? 1 : 0), d * 0.36);
    }
    g.computeVertexNormals();
    this.pillow = new THREE14.Mesh(g, new THREE14.MeshPhysicalMaterial({ color: "#8fd9dd", roughness: 0.85, sheen: 0.6, sheenColor: "#ffffff" }));
    this.pillow.castShadow = this.pillow.receiveShadow = true;
    this.pillow.position.set(-0.6, 0.075, 0.02);
    this.pillow.rotation.z = 0.03;
    this.pillow.visible = false;
    this.root.add(this.pillow);
    this.wand = new THREE14.Mesh(new THREE14.CylinderGeometry(7e-3, 0.012, 1, 12).translate(0, 0.5, 0).rotateX(PI / 2), std("#4caefe"));
    this.wand.castShadow = true;
    this.toyG = new THREE14.Group();
    add(new THREE14.SphereGeometry(0.032, 24, 18), std("#ffd35c"), this.toyG, 0, 0, 0);
    for (let i = 0; i < 5; i++) {
      const f = add(new THREE14.CapsuleGeometry(0.016, 0.11, 6, 12), std(["#ff8fa3", "#4caefe", "#02d9ea", "#ffffff", "#ff8fa3"][i], 0.7, { clearcoat: 0 }), this.toyG, sin(i * 1.26) * 0.034, -0.075, cos(i * 1.26) * 0.034);
      f.scale.z = 0.35;
      f.rotation.set(cos(i * 1.26) * -0.35, 0, sin(i * 1.26) * 0.35);
    }
    this.line = new THREE14.Line(new THREE14.BufferGeometry().setAttribute("position", new THREE14.BufferAttribute(new Float32Array(39), 3)), new THREE14.LineBasicMaterial({ color: "#0b2d52", transparent: true, opacity: 0.55 }));
    this.line.frustumCulled = false;
    this.scene.add(this.wand, this.toyG, this.line);
    const h = this.phones = new THREE14.Group(), hm = this.phoneMat = std("#5bbfd6", 0.4), soft2 = std("#f4f7ff", 0.8, { clearcoat: 0 });
    const band = add(new THREE14.TorusGeometry(0.5, 0.026, 14, 64, PI), hm, h, 0, 0, 0);
    band.scale.set(1, 1.02, 1.5);
    for (const s of [-1, 1]) {
      const q2 = new THREE14.Group();
      q2.position.set(s * 0.475, -0.045, 0);
      q2.rotation.z = -s * PI / 2;
      h.add(q2);
      add(new THREE14.CylinderGeometry(0.098, 0.108, 0.05, 36), hm, q2, 0, 0.03, 0);
      add(new THREE14.TorusGeometry(0.078, 0.034, 14, 36), soft2, q2, 0, -4e-3, 0, PI / 2);
      add(new THREE14.CylinderGeometry(0.055, 0.055, 8e-3, 32), soft2, q2, 0, 0.057, 0);
    }
    h.position.set(0, 1.45 - 1.14, -0.03);
    h.visible = false;
    this.b.head.add(h);
  }
  // เฟอร์นิเจอร์กับแมว เปิดปิดได้ทุกครั้งที่ mount
  setDecor(d) {
    this.decor = !!d;
    if (!this.ready) return;
    if (d && !this.room3) {
      this.room3 = new Room(this.pl, this.roomCfg);
      this.scene.add(this.room3.g);
      if (this.newsCfg) this.room3.setNews(this.newsCfg);
    }
    if (!d) this.arr = false;
    if (this.room3) {
      this.room3.g.visible = !!d;
      if (this.thinK) this.room3.thin(this.thinK + 1);
    }
    this.petShow();
    if (!d) {
      this.endScene();
      if (this.seat) this.leaveSeat();
      this.pos.z = 0;
      this.arc = null;
      if (this.state === "petcat" || this.state === "playcat" || this.state === "desk") this.enter("idle");
    }
    this.zr = d ? [-0.25, 0.55] : [0, 0];
    this.ground.visible = !d;
    if (!d) this.pl[0].intensity = this.pl[1].intensity = 0;
    this.key.shadow.camera.userData.s = 0;
    if (d) {
      this.view.tpitch = this.view.pitch = 0.15;
      this.view.tdist = this.view.dist = 8.6;
      this.view.ty = this.view.y = 1.22;
    }
  }
  // ---------- ห้อง ----------
  // setRoom({ wall:'star', plant:'cactus', pos:{plant:[x,z]}, gifts:['bear'] }) เปลี่ยนเฉพาะช่องที่ส่งมา · คืน Promise จบเมื่อของขึ้นจอ · ค่าปัจจุบันอยู่ที่ c.roomSet (เก็บเป็น JSON ได้)
  get roomSet() {
    return this.room3 ? this.room3.cfg : tidyRoom({ ...DEFAULT_ROOM, ...this.roomCfg });
  }
  setRoom(o) {
    this.wake();
    const r = this.room3;
    if (!r) {
      this.roomCfg = { ...this.roomCfg, ...o };
      return Promise.resolve();
    }
    const f = tidyRoom({ ...r.cfg, ...o }), done = () => {
      const w = r.roomy, ch = r.set(o);
      if (r.roomy !== w) this.resize();
      this.catHat();
      if (this.seat && ch.some((k) => k === this.seat || k === "pos" || k === "chair")) this.go("hop");
      if (this.ready && this.decor && !this.sync) for (const k of r.fresh || []) {
        const w2 = V3(0, 0.7, 0);
        r.on[k].getWorldPosition(w2);
        w2.y += r.on[k].userData.fp ? 0.7 : 0.1;
        this.emitAt(w2, "wear", 3);
      }
      r.fresh = [];
      for (const p of this.petAll()) p.unperch();
    };
    if (this.sync || !this.ready) {
      done();
      return Promise.resolve();
    }
    const J = r.missing(f).map((q2) => q2.tex ? () => this.renderer.initTexture(q2.tex()) : [...[q2.pre, ...Array(q2.n || 6).fill(q2.step), q2.make].map((f2) => Object.assign(() => {
      f2();
    }, { lite: 1 })), () => {
      const m = q2.make();
      r.g.add(m);
      m.updateMatrixWorld(true);
      this.warmDraw([m]);
      r.g.remove(m);
    }]).flat();
    this.roomBusy = (this.roomBusy || 0) + 1;
    return new Promise((ok) => {
      (this.jobs ??= []).unshift(...J, () => {
        this.roomBusy--;
        done();
        ok();
      });
      this.warmed = false;
    });
  }
  // ของที่บอกสภาพไฟล์: setNews({ parcel: 0-3, bag: 0|1 }) แตะแล้วเรียก onNews('parcel'|'bag') · สร้างทีละส่วนระหว่างเฟรม ไม่สะดุด
  setNews(n) {
    this.newsCfg = n = { parcel: clamp(n.parcel | 0, 0, 3), bag: n.bag ? 1 : 0 };
    const r = this.room3;
    if (!r) return Promise.resolve();
    if (r.news && r.news.parcel === n.parcel && r.news.bag === n.bag) return Promise.resolve();
    this.wake();
    const done = () => {
      if (this.newsCfg !== n) return;
      for (const k of r.setNews(n)) if (this.ready && this.decor && !this.sync) this.emitAt(r.on[k].localToWorld(V3(0, 0.5, 0)), "wear", 3);
    };
    if (this.sync || !this.ready) {
      done();
      return Promise.resolve();
    }
    const J = Object.values(r.newsWant(n)).filter((w) => !r.cache[w.join(":")]).flatMap((w) => [Object.assign(() => {
      r.draft(...w);
    }, { lite: 1 }), () => {
      const m = r.make(...w);
      if (m.parent) return;
      r.g.add(m);
      m.updateMatrixWorld(true);
      this.warmDraw([m]);
      r.g.remove(m);
    }]);
    return new Promise((ok) => {
      (this.jobs ??= []).unshift(...J, () => {
        done();
        ok();
      });
      this.warmed = false;
    });
  }
  // ยืนคุยอยู่กับที่จนกว่าจะเรียก hushTalk() · pose = ท่าตอนเริ่มพูด
  talk(pose = "wave") {
    this.queue = [];
    this.after = null;
    this.go(pose);
    this.talking = true;
  }
  hushTalk() {
    this.talking = false;
    if (this.state === "idle") this.hold = min(this.hold, this.st + 1);
  }
  // เวลาและอากาศ: hour 0-24, 'now' หรือ null (ใช้ dark อย่างเดียว) · weather clear cloud rain snow auto
  setSky(o) {
    const s = this.sky;
    if (!s) {
      this.skyCfg = { ...this.skyCfg, ...o };
      return;
    }
    if ("hour" in o && (o.hour === null || o.hour === "now" || isFinite(o.hour))) s.hour = o.hour;
    const w = s.weatherNow();
    if (WEATHERS.some((q2) => q2.id === o.weather)) {
      s.weather = o.weather;
      s.at = 0;
    }
    const n = s.weatherNow();
    if (this.decor && this.canvas.isConnected && n !== w && (n === "rain" || n === "snow")) {
      this.emit(n, 4);
      this.setMood({ eye: "sparkle", mouth: "o", browy: 8 }, 1.6);
    }
  }
  get skySet() {
    return { hour: this.sky?.hour ?? this.skyCfg?.hour ?? null, weather: this.sky?.weather ?? this.skyCfg?.weather ?? "clear" };
  }
  catHat() {
    if (!this.room3) return;
    for (const k in this.petBox) {
      const p = this.petBox[k], g = this.room3.catHat(k);
      if (p.hat === g) continue;
      if (p.hat?.parent === p.b.chead) p.b.chead.remove(p.hat);
      p.hat = g;
      if (g) {
        if (k === "bird") {
          g.position.set(0, 0.176, 0.02);
          g.rotation.x = 0;
          g.scale.setScalar(0.8);
        } else {
          g.position.set(0, 0.196, 0.035);
          g.rotation.x = 0.06;
          g.scale.setScalar(1.25);
        }
        p.b.chead.add(g);
      }
    }
  }
  /* ตัวที่กำลังเล่นด้วย: pal = ชนิดที่เลือกไว้ ไม่มีก็ใช้ตัวที่มี */
  get cat() {
    return this.pets[this.pal] ?? this.pets.cat ?? this.pets.dog ?? this.pets.bird ?? null;
  }
  get showCat() {
    return !!(this.decor && this.cat);
  }
  // โหมดจัดห้อง: แตะเพื่อเลือก (onPick(ช่อง)) ลากเพื่อย้าย ปล่อยแล้ว onArrange(roomSet) เอาไปบันทึก
  arrange(on) {
    this.arr = !!on && this.decor;
    if (this.room3 && !!this.room3.hush !== !!this.arr) {
      this.room3.hush = !!this.arr;
      this.room3.setNews();
    }
    if (!on) this.room3?.drop();
    this.canvas.style.touchAction = this.arr ? "none" : this.fixed ? "pan-y" : "none";
  }
  ray(x, y) {
    const r = new THREE14.Raycaster();
    r.setFromCamera(new THREE14.Vector2(x / this.W * 2 - 1, 1 - y / this.H * 2), this.cam);
    return r.ray;
  }
  // ---------- ชุด ----------
  // คืน Promise ที่จบเมื่อชุดขึ้นจอแล้ว · เปลี่ยนแค่บางช่องก็ทำแค่ช่องนั้น
  // ชิ้นที่ยังไม่เคยโหลดจะใส่ชุดเดิมไว้ก่อนจนไฟล์มาครบ · สั่งซ้อนกันใช้คำสั่งล่าสุด
  setOutfit(o) {
    this.wake();
    const f = tidy({ ...this.want || this.outfit, ...o });
    if (!this.mat || !this.wearM) {
      this.outfit = f;
      return Promise.resolve();
    }
    this.want = null;
    if (![...partsOf(f)].some((n) => !this.m[n])) return this.putOn(f);
    this.want = f;
    return this.wantP = this.partsLoad(f).then(() => {
      if (this.want === f) {
        this.want = null;
        return this.putOn(f);
      }
      return this.want ? this.wantP : void 0;
    }, (e) => {
      if (this.want !== f) return this.want ? this.wantP : void 0;
      this.want = null;
      throw e;
    });
  }
  get fitted() {
    return !this.want && !this.wants?.size && this.hairOn?.id === this.outfit.style;
  }
  // ชุดบนตัวตรงกับที่สั่งแล้ว
  putOn(f) {
    const was = this.outfit;
    this.outfit = f;
    const ch = new Set(Object.keys(f).filter((k) => f[k] !== was[k])), any = (...k) => !this.dressed || k.some((x) => ch.has(x));
    if (this.dressed && !ch.size) return Promise.resolve();
    const m = this.mat, set = (k, c) => m[k].color.set(c);
    if (any("coat")) {
      for (const k of ["coat", "hoodD", "hoodU"]) set(k, f.coat);
      set("string", new THREE14.Color(f.coat).lerp(new THREE14.Color("#ffffff"), 0.55));
    }
    if (any("pants")) set("pants", f.pants);
    if (any("boots")) {
      set("boots", f.boots);
      set("sneak", f.boots);
    }
    if (any("top", "coat", "pants")) {
      const c = m.coat.color, lt = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b > 0.38;
      set("inner", "#fbfaf7");
      const tc = TOPS[f.top].tc;
      set("trim", tc === "deep" ? c.clone().lerp(new THREE14.Color(lt ? "#c2456a" : "#ffffff"), lt ? 0.42 : 0.55) : tc === "edge" ? lt ? "#3a3f52" : "#f6f1e4" : tc ? tc : f.top === "hanbok" ? f.pants : f.top === "varsity" ? lt ? "#3d4a6e" : "#f6f1e4" : lt ? "#3d4a6e" : "#b04a5a");
    }
    if (any("hair")) {
      set("hair", f.hair);
      set("ahoge", f.hair);
    }
    if (any("sockColor")) set("sock", f.sockColor);
    if (any("accent2")) this.phoneMat.color.set(f.accent2 || "#5bbfd6");
    if (any("coat", "boots", "pants", "top")) for (const k of ["coat", "hoodD", "hoodU", "boots", "sneak", "pants", "inner", "trim"]) {
      const c = m[k].color, l = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
      m[k].userData.u.uShade.value.set(k === "pants" ? "#8a8fae" : "#a3aed2").lerp(c.clone().lerp(new THREE14.Color("#5a5f92"), 0.45), ss(0.75, 0.25, l) * 0.5);
    }
    if (any("top", "bottom", "pattern", "patternColor")) {
      const u = m.coat.userData.u;
      u.uPatK.value = f.pattern === "none" ? 0 : 1;
      if (f.pattern !== "none") u.uPat.value = patternTex(f.pattern);
      else u.uPat.value ??= patternTex("dot");
      u.uPatC.value.set(f.patternColor);
      const T3 = TOPS[f.top], sk = !T3.full && (SKIRTS.has(f.bottom) || f.bottom === "overalls" && T3.thick && !T3.hood);
      u.uCut.value = !T3.tuck ? 0 : f.bottom === "overalls" ? 0.565 : SKIRTS.has(f.bottom) && f.bottom !== "chima" ? 0.59 : 0;
      u.uIn.value = u.uCut.value ? T3.tuck : 0;
      const tk = sk && !u.uCut.value && f.top !== "hanbok";
      m.pants.userData.u.uTuck.value = tk ? T3.out ?? 0.425 : 9;
      m.inner.userData.u.uTuck.value = T3.thick ? 0.56 : 0;
      this.tk = tk;
      this.rain(f.top === "raincoat");
    }
    const M = this.wearM;
    for (const [k, c] of [["hat", "hatColor"], ["neck", "neckColor"], ["back", "backColor"], ["glasses", "glassColor"], ["bag", "bagColor"], ["acc", "accColor"]]) if (any(c)) {
      M[k].main.color.set(f[c]);
      M[k].furMain.color.set(f[c]);
    }
    if (any("skin")) this.tone(f.skin);
    this.face.iris = f.eyes;
    this.face.lash = f.lash !== false;
    this.face.cheeks = f.cheeks !== false;
    const piece = CATALOG.some((s) => ch.has(s.key));
    if (any("top", "bottom", "hat", "glasses", "neck", "back", "bag", "acc")) this.dress();
    const first = !this.dressed;
    this.dressed = true;
    if (!this.ready) return Promise.resolve();
    if (ch.has("hood")) {
      this.sp.sqv += 1.1;
      this.setMood({ eye: "squeeze" }, 0.35);
    } else if (piece && !first) {
      this.sp.sqv -= 1.7;
      if (this.state !== "sleep") this.setMood({ eye: "happy", mouth: "smile", blush: 1.3 }, 1);
      this.emit("wear", 3);
    } else if (!(ch.size === 1 && ch.has("headphones"))) this.sp.sqv += 0.5;
    const hair = this.outfit.style === this.hairOn.id ? null : this.hairLoad(this.outfit.style).then((h) => {
      if (this.outfit.style === h.id) this.hairSet(h);
    }, (e) => {
      this.outfit.style = this.hairOn.id;
      throw e;
    });
    this.wear();
    const wait = this.wants.size ? new Promise((r) => {
      const d = this.done;
      this.done = () => {
        this.done = () => {
        };
        d();
        r();
      };
    }) : Promise.resolve();
    return hair ? Promise.all([hair, wait]) : wait;
  }
  // ทรงผม: สลับแค่รูปทรงบนเมชเดิม วัสดุ shader หมวก และฮู้ดจึงใช้ของเดิมทั้งหมด · โหลดไม่ได้ = ลองใหม่ได้รอบหน้า
  hairLoad(id) {
    return this.hairs[id] ??= (async () => {
      const r = await fetch(`${this.hairUrl ?? "hair/"}${id}.glb?v=${HAIR_V}`);
      if (!r.ok) throw new Error("โหลดทรงผมไม่ได้ ลองอีกครั้ง");
      const L = new GLTFLoader2();
      L.setMeshoptDecoder(MeshoptDecoder2);
      const gl = await L.parseAsync(await r.arrayBuffer(), "");
      let geo;
      gl.scene.traverse((o) => {
        if (o.isMesh) geo = o.geometry;
      });
      const n = geo.attributes.position.count, B = this.m.hair.skeleton.bones, head = B.indexOf(this.b.head), chest = B.indexOf(this.b.chest), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        const c = 0.6 * ss(1.16, 0.92, geo.attributes.position.getY(i));
        si[i * 4] = head;
        si[i * 4 + 1] = chest;
        sw[i * 4] = 1 - c;
        sw[i * 4 + 1] = c;
      }
      geo.setAttribute("aBake", geo.attributes.color);
      geo.deleteAttribute("color");
      geo.setAttribute("skinIndex", new THREE14.BufferAttribute(si, 4));
      geo.setAttribute("skinWeight", new THREE14.BufferAttribute(sw, 4));
      return { id, geo, fur: shellGeo(geo, this.big ? 5 : 4, false) };
    })().catch((e) => {
      delete this.hairs[id];
      throw e;
    });
  }
  /* ที่คาดผมกับกิ๊บแนบผิวผมของทรงที่ใส่อยู่: วัดรัศมีผมรอบแนวคาดทีละมุม แล้วเลื่อนชิ้นเข้าออกตามนั้น */
  hugHair(id, g) {
    if (g.userData.hair === this.hairOn.id) return;
    g.userData.hair = this.hairOn.id;
    const N = 36, H3 = this.hairOn.geo.attributes.position, ring = id === "ribbon", R3 = new Array(N + 1).fill(0), P3 = g.position;
    for (let i = 0; i < H3.count; i++) {
      const x = H3.getX(i), y = H3.getY(i) - 1.14 - P3.y, z = H3.getZ(i) - P3.z;
      if (ring) {
        if (abs(z) > 0.05 || y < -0.09) continue;
        const j = Math.round(clamp(Math.atan2(y, x) / PI, 0, 1) * N), r = Math.hypot(x, y);
        if (r < (y > 0.25 ? 0.46 : 0.62) && r > R3[j]) R3[j] = r;
      } else if (x > 0.1 && abs(y + 0.06) < 0.07 && abs(x - z) < 0.1) R3[0] = max(R3[0], Math.hypot(x, z));
    }
    if (!ring) R3.fill(R3[0]);
    const near2 = (i) => {
      for (let k = 0; k <= N; k++) if (R3[i - k] || R3[i + k]) return R3[i - k] || R3[i + k];
      return 0.46;
    }, S = R3.map((_, i) => {
      let a = 0, w = 0;
      for (let k = -4; k <= 4; k++) if (i + k >= 0 && i + k <= N) a += near2(i + k) * (5 - abs(k)), w += 5 - abs(k);
      return a / w;
    });
    const B = R3.map((_, i) => {
      const q2 = i / N * PI, c = cos(q2) / 0.4994, d = sin(q2) / 0.4319, e = 0.055 / 0.4319, A = c * c + d * d, h = d * e;
      return (-h + Math.sqrt(h * h + A * (1 - e * e))) / A;
    });
    const push = (a) => {
      const u = clamp(a / PI, 0, 1) * N, i = min(N - 1, u | 0), t = u - i, D = (k) => clamp(S[k] + 4e-3 - B[k], -0.13, 0.05);
      return D(i) * (1 - t) + D(i + 1) * t;
    }, dc = clamp(S[0] - 0.492, -0.13, 0.05) * 0.7071;
    g.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position, b = o.userData.p0 ??= p.array.slice();
      for (let i = 0; i < p.count; i++) {
        let x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2];
        if (ring) {
          const a = Math.atan2(y, x) < -PI / 2 ? PI : Math.atan2(y, x), d = push(a);
          x += cos(a) * d;
          y += sin(a) * d;
        } else {
          x += dc;
          z += dc;
        }
        p.setXYZ(i, x, y, z);
      }
      p.needsUpdate = true;
    });
  }
  hairSet(h) {
    const m = this.m.hair, f = this.fuzz.find((q2) => q2[0] === m)[1];
    this.hairOn = h;
    m.geometry = h.geo;
    f.geometry = h.fur;
    if (this.thinK) h.fur.setDrawRange(0, h.fur.userData.per * this.thinK);
    if (this.ready) {
      this.wear();
      this.sp.sqv -= 1.7;
      this.setMood({ eye: "happy", mouth: "smile", blush: 1.3 }, 1);
      this.emit("wear", 3);
    }
  }
  // สีผิว: คูณทุกสีของผิวด้วยอัตราส่วนเดียวกัน โทนเข้มลดเงาสีส้มลงไม่ให้สีจัด · ผิวเข้มใช้เส้นตาและปากเข้มขึ้นให้ยังอ่านสีหน้าออก
  tone(c) {
    const C2 = (x) => new THREE14.Color(x), to = C2(c), k = C2(DEFAULT_OUTFIT.skin), lum = 0.3 * to.r + 0.59 * to.g + 0.11 * to.b, d = ss(0.55, 0.1, lum), w = ss(0.86, 0.4, lum), by = (x) => {
      const q2 = C2(x);
      return q2.setRGB(q2.r * to.r / k.r, q2.g * to.g / k.g, q2.b * to.b / k.b);
    };
    for (const [n, base2] of [["skin", "#fff0e6"], ["limb", "#ffe5d8"]]) {
      const m = this.mat[n];
      m.color.copy(by(base2));
      m.emissive.copy(by("#ff9d80")).multiplyScalar(1 - 0.7 * w);
      m.sheenColor.copy(by("#ffc4b4"));
      m.userData.u.uShade.value.copy(by("#f2b3a4")).lerp(to.clone().multiplyScalar(0.62), 0.75 * w);
    }
    this.face.ink = "#" + C2("#57484f").lerp(C2("#1d1315"), d).getHexString();
    this.face.lip = "#" + C2("#8a4a4a").lerp(C2("#3a1517"), d).getHexString();
  }
  // รูปหน้าตรงพื้นใส คืน canvas ขนาด px · ไม่กวนท่าและห้องที่เล่นอยู่ และใช้ shader ชุดเดิม
  portrait(px = 256) {
    if (!this.ready || !this.rest) return null;
    const r = this.renderer, S = this.scene, was = [], keep = (o, ...k) => {
      for (const n of k) was.push([o, n, o[n]]);
    }, show = (o, v) => {
      keep(o, "visible");
      o.visible = v;
    };
    const b = this.b, P3 = this.pivot, tr = [...Object.values(b), P3].map((o) => [o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]), yaw = this.root.rotation.y;
    for (const o of S.children) if (!o.isLight && o !== this.root && !o.isDirectionalLight && o.visible) show(o, false);
    for (const o of this.root.children) if (o !== P3 && o.visible) show(o, false);
    show(this.phones, !!this.outfit.headphones);
    show(this.console, false);
    for (const [o, p, q2, s] of this.rest) {
      o.position.copy(p);
      o.quaternion.copy(q2);
      o.scale.copy(s);
    }
    this.root.rotation.y = 0;
    const L = [[this.key, 0.84], [this.rim, 1.5], [this.fill, 0.32], ...this.pl.map((l) => [l, 0])];
    for (const [l, v] of L) {
      keep(l, "intensity");
      l.intensity = v;
    }
    keep(S, "environmentIntensity");
    S.environmentIntensity = 0.56;
    const kc = this.key.color.clone();
    this.key.color.set("#fff6ee");
    this.face.draw({ ...FACE, eye: "open", mouth: "smile", lx: 0, ly: 0, blink: 0, pop: 1, mpop: 1, t: 0 });
    S.updateMatrixWorld(true);
    const t = new THREE14.WebGLRenderTarget(px, px, { samples: 4 });
    t.texture.colorSpace = THREE14.SRGBColorSpace;
    t.texture.internalFormat = "RGBA8";
    t.isXRRenderTarget = true;
    const cam = new THREE14.PerspectiveCamera(20, 1, 0.5, 60), h = b.head.getWorldPosition(V3()), y = h.y + 0.3 * this.scale, d = 4.05 * this.scale;
    cam.position.set(h.x, y - 0.02 * d, h.z + d);
    cam.lookAt(h.x, y, h.z);
    cam.layers.enable(1);
    const c = document.createElement("canvas");
    c.width = c.height = px;
    const a = new Uint8Array(px * px * 4);
    try {
      r.setRenderTarget(t);
      r.clear();
      r.render(S, cam);
      r.readRenderTargetPixels(t, 0, 0, px, px, a);
    } finally {
      r.setRenderTarget(null);
      t.dispose();
      for (const [o, n, v] of was.reverse()) o[n] = v;
      for (const [o, p, q2, s] of tr) {
        o.position.copy(p);
        o.quaternion.copy(q2);
        o.scale.copy(s);
      }
      this.root.rotation.y = yaw;
      this.key.color.copy(kc);
      S.updateMatrixWorld(true);
    }
    const g = c.getContext("2d"), I = g.createImageData(px, px);
    for (let i = 0; i < px; i++) for (let j = 0; j < px; j++) {
      const s = ((px - 1 - i) * px + j) * 4, o = (i * px + j) * 4, A = a[s + 3];
      for (let n = 0; n < 3; n++) I.data[o + n] = A ? min(255, a[s + n] * 255 / A) : 0;
      I.data[o + 3] = A;
    }
    g.putImageData(I, 0, 0);
    return c;
  }
  get hooded() {
    return this.outfit.hood && HOODED.has(this.outfit.top);
  }
  // สวมของ: ชิ้นที่ยังไม่พร้อมจะแทรกคิวเตรียมก่อน ระหว่างนั้นใส่ของเดิมไว้ ตัวละครขยับต่อได้
  dress() {
    const f = this.outfit, T3 = TOPS[f.top], thick = T3.thick ? 1 : 0, W2 = this.worn, S = this.shown ??= {};
    this.wants.clear();
    for (const k of ["hat", "acc", "glasses", "neck", "back", "bag"]) {
      const id = f[k], big = k === "back" ? thick : k === "neck" ? /^(pearls|choker)$/.test(id) ? T3.hood ? 1 : T3.bust ? 2 : 0 : thick : k === "bag" && BAGS[id]?.worn ? thick || (T3.full || SKIRTS.has(f.bottom) ? 2 : 0) : 0, key = id === "none" ? null : `${k}:${id}${big}`;
      if (key && !W2[key]?.hot) {
        const J = this.build(k, id, big);
        if (this.sync) for (const j of J) j();
        else {
          this.wants.add(key);
          (this.jobs ??= []).unshift(...J);
          this.warmed = false;
          continue;
        }
      }
      if ((S[k] ?? null) === key) continue;
      if (S[k]) {
        W2[S[k]].visible = false;
        W2[S[k]].scale.setScalar(1);
      }
      S[k] = key;
      this.pops = (this.pops || []).filter((p) => p.k !== k);
      if (key) {
        W2[key].visible = true;
        if (this.ready && !this.sync) this.pops.push({ k, o: W2[key], t: 0 });
      }
    }
    this.hatOn = S.hat && HATS[S.hat.slice(4, -1)].cover ? 1 : 0;
    this.wing = S.back ? W2[S.back].wing : null;
    this.tail = S.neck ? W2[S.neck].tail : null;
    {
      const b = S.bag && BAGS[S.bag.slice(4, -1)];
      this.handbag = b && !b.worn ? W2[S.bag] : null;
      this.crossbag = b?.worn ? W2[S.bag].bag : null;
    }
    if (!this.wants.size) this.done();
  }
  popStep(dt) {
    for (const p of this.pops) {
      p.t = min(1, p.t + dt / 0.42);
      const u = p.t - 1;
      p.o.scale.setScalar(max(0.01, 1 + 2.6 * u * u * u + 1.6 * u * u));
    }
    this.pops = this.pops.filter((p) => p.t < 1);
  }
  thinWear(k) {
    for (const q2 in this.worn) this.worn[q2].traverse((o) => {
      const p = o.geometry?.userData.per;
      if (p) o.geometry.setDrawRange(0, p * k);
    });
  }
  wear() {
    const s = this.sp, m = this.m, u = s.hood, f = this.outfit, big = HOODED.has(f.top), T3 = TOPS[f.top], on = partsOf(f), base2 = this.base ??= /* @__PURE__ */ new Set(["skin", "face", "hair", "ahoge", "handL", "handR", "hoodUp", "hoodDown"]);
    for (const n in m) if (!base2.has(n)) m[n].visible = on.has(n);
    const A = this.mat;
    for (const n of ["shirt", "tee", "jkSlvL", "jkSlvR"]) if (m[n]) m[n].material = T3.coat.includes(n) ? A.coat : A.inner;
    for (const n of ["legs", "footL", "footR", "mfootL", "mfootR", "hfootL", "hfootR"]) if (m[n]) m[n].material = f.sock === "tights" || n !== "legs" && f.sock !== "none" ? A.sock : A.limb;
    m.hoodUp.visible = u > 0.04;
    m.hoodDown.visible = big && u < 0.5;
    this.mat.hoodU.userData.u.uPop.value = clamp(u, 0.05, 1.12);
    this.mat.hoodD.userData.u.uPop.value = clamp(1 - u * 0.9, 0.55, 1);
    this.uHood.value = u > 0.55 ? this.hairOn.id === "soft" ? 1 : 2 : 0;
    const hk = this.shown?.hat, hat = u < 0.5 && hk ? this.worn[hk] : null;
    if (hk) this.worn[hk].visible = !!hat;
    {
      const a = this.shown?.acc, ai = a?.slice(4, -1);
      if (a && ACC[ai].band) this.hugHair(ai, this.worn[a]);
      if (a) this.worn[a].visible = !(ACC[a.slice(4, -1)].band && (u >= 0.5 || hat && (this.hatOn || a === "acc:ribbon0")));
    }
    const c = hat && this.hatOn;
    m.ahoge.visible = !!HAIRS.find((q2) => q2.id === this.hairOn.id).ahoge && u < 0.5 && !c && !(hat && hk === "hat:crown0");
    this.uHat.value.set(cos(0.2), sin(0.2), cos(0.2) * 1.625 - sin(0.2) * 0.025, c ? 1 : 0);
    this.syncFuzz();
    this.phones.visible = s.phones > 0.03;
    this.phones.scale.setScalar(max(0.01, s.phones) * (u > 0.5 ? 1.125 : c ? 1.1 : 1));
  }
  syncFuzz() {
    const wet = this.outfit.top === "raincoat";
    for (const [q2, f] of this.fuzz) f.visible = q2.visible && !/^(hair|ahoge)$/.test(f.userData.n) && !(wet && /^(coat|collar|sleeve|hood)/.test(f.userData.n));
  }
  // ---------- พฤติกรรม ----------
  go(n, { keep = false } = {}) {
    this.wake();
    const [a, who] = n.split(":");
    if (["desk", "petcat", "playcat", "chase", "nap", "yarn", "fly", "fetch", "ball", "bone", "chirp", "ride", ...LIFE].includes(a)) return this.play(a, who);
    this.endScene();
    if (!keep) this.queue = [];
    if (n === "sleep" && this.decor && this.room3?.on.bed && !this.seat && this.state !== "sleep") return this.toBed();
    if (n === "sleep" && this.state !== "sleep" && !SITTING.has(this.state)) {
      this.queue.unshift("sleep");
      n = "sit";
    }
    this.enter(n);
  }
  enter(n) {
    if (!POSES2[n]) return;
    this.bl.start(BLEND[n] ?? 0.45);
    if (this.seat && n !== (this.seat === "bed" ? "sleep" : "desk")) this.leaveSeat();
    this.prev = this.state;
    this.state = n;
    this.st = 0;
    this.win = false;
    this.hold = n === "idle" ? rand(2, 4.5) : n === "sit" && this.queue[0] === "sleep" ? 0.9 : n === "sleep" ? rand(24, 34) : LOOP[n] ?? rand(10, 17);
    if (n !== "walk") {
      this.target = null;
      this.tyaw = n === "desk" ? this.room3.deskDir * (PI / 2 + 0.16) : 0;
    }
    this.emitT = n === "sleep" ? 1.3 : n === "game" ? 2.2 : 0.15;
    this.onState?.(n);
  }
  leaveSeat() {
    const p = this.pos, bed = this.seat === "bed" ? this.room3.on.bed && this.room3.spotOf("bed") : null;
    this.seat = false;
    this.arc = { t: 0, d: 0.5, x0: p.x, y0: p.y, z0: p.z, x1: clamp(p.x - 0.1, ...this.bound), y1: 0, z1: bed ? min(0.75, bed.z + 0.85) : 0.25, h: 0.16 };
  }
  hopTo(x, y, z, h, seat, state) {
    const p = this.pos;
    this.arc = { t: 0, d: 0.55, x0: p.x, y0: p.y, z0: p.z, x1: x, y1: y, z1: z, h };
    this.enter(state);
    this.seat = seat;
  }
  toBed() {
    const b = this.room3.spotOf("bed");
    this.walkTo(clamp(b.x + 0.1, ...this.bound), false, min(0.72, b.z + 0.86), () => this.hopTo(b.x + 0.1, b.u.top, b.z + 0.02, 0.34, "bed", "sleep"));
  }
  endScene() {
    const s = this.duo;
    this.duo = null;
    this.then = null;
    if (s) this.cat?.free();
    if (s === "guitar") this.room3?.lend(false);
  }
  // ใช้ของในห้อง: เดินไปที่ของก่อน ถ้าห้องไม่มีของชิ้นนั้นก็หยิบมาใช้ตรงที่ยืน
  use(n) {
    const r = this.room3, B = this.bound, at = (k) => this.decor && r?.on[k] ? r.spotOf(k) : null, big = this.decor ? this.cat : null;
    this.duo = n;
    const stand = (s, dx, dz, then) => {
      const k = s.x > 0 ? -1 : 1;
      this.side = -k;
      let q2 = { x: s.x + k * dx, z: s.z + dz };
      if (!r.free(q2.x, q2.z, 0.24)) q2 = r.nook(q2.x, q2.z, 0.25, [-r.half + 0.4, r.half - 0.4], [this.zr[0] - 0.45, this.zr[1]]) || q2;
      this.walkTo(q2.x, false, q2.z, () => {
        if (this.duo !== n) return;
        const a = atan2(s.x - this.pos.x, s.z - this.pos.z);
        this.side = a < 0 ? -1 : 1;
        this.enter(n);
        this.tyaw = this.side * (n === "paint" ? 0.95 : 0.62);
        then?.();
      });
    };
    if (n === "water") {
      const s = at("plant");
      if (!s) {
        this.side = 1;
        return this.enter(n);
      }
      this.life.potY = 0.36;
      return stand(s, 0.66, 0.4);
    }
    if (n === "paint") {
      const s = r?.cfg.hobby === "easel" && at("hobby");
      if (!s) {
        this.side = 1;
        return this.enter(n);
      }
      return stand(s, 0.56, 0.42);
    }
    if (n === "tea") {
      const s = r?.cfg.side === "tea" && at("side");
      if (!s) return this.enter(n);
      return stand(s, 0.1, 0.62, () => {
        this.tyaw = rand(-0.25, 0.25);
      });
    }
    if (n === "feed") {
      const k = this.cat;
      if (!this.showCat) {
        this.duo = null;
        return this.enter("wave");
      }
      this.side = this.pos.x > 0 ? -1 : 1;
      this.enter(n);
      this.tyaw = this.side * 0.35;
      const q2 = r.nook(this.pos.x + this.side * 0.52, this.pos.z + 0.3, 0.16, [B[0] - 0.3, B[1] + 0.3], [this.zr[0], this.zr[1] + 0.35]) || { x: 0, z: 0.7 };
      this.duo = null;
      k.free();
      k.busy = { loop: () => {
      } };
      k.eat(q2, () => this.life.toy("bowl", 1, k.kind));
      return;
    }
    const x = clamp(this.pos.x, max(B[0], -0.35), min(B[1], 0.35)), go = () => {
      if (this.duo !== n) return;
      if (n === "guitar") r?.lend(true);
      this.enter(n);
      this.tyaw = n === "guitar" ? -0.12 : rand(-0.2, 0.2);
      if (big && this.showCat && !big.held && !big.falling) {
        const s = this.pos.x > 0.1 ? -1 : 1;
        big.free();
        big.busy = { loop: () => {
          if (big.state !== "loaf") big.enter(n === "guitar" ? "groove" : "loaf");
          else big.hold = 9;
        } };
        big.walkTo(clamp(this.pos.x + s * 0.72, B[0] - 0.4, B[1] + 0.4), min(0.85, this.pos.z + 0.22), () => {
          big.enter(n === "guitar" ? "groove" : "loaf");
          big.hold = 99;
          big.tyaw = -s * 0.5;
        });
      }
    };
    const g = n === "guitar" && r?.cfg.hobby === "guitar" && at("hobby");
    if (g) return this.walkTo(g.x - 0.1 * Math.sign(g.x || 1), false, min(this.zr[1], g.z + 0.62), () => {
      if (this.duo !== n) return;
      r.lend(true);
      this.enter("hop");
      this.after = () => this.walkTo(x, false, 0.2, go, 0.8);
    });
    if (abs(x - this.pos.x) > 0.1 || this.pos.z < 0) this.walkTo(x, true, 0.2, go);
    else go();
  }
  // แตะของในห้องเพื่อใช้ · คืน true ถ้าของชิ้นนั้นทำอะไรได้
  useItem(k) {
    const r = this.room3, o = r?.on[k];
    if (!o) return false;
    if (k.startsWith("news:")) {
      r.pops.push({ o, t: 0.42, k });
      navigator.vibrate?.(8);
      this.onNews?.(k.slice(5));
      return true;
    }
    const id = r.cfg[k], f = { plant: "water", side: id === "tea" ? "tea" : "dance", shelf: "read", hobby: id === "easel" ? "paint" : "guitar", desk: "desk", bed: "sleep", rug: "sit", "gift:gramophone": "dance", "gift:trophy": "cheer" }[k];
    if (k !== "rug") r.pops.push({ o, t: 0.42, k });
    navigator.vibrate?.(8);
    if (k === "lamp" && this.sky.nightT > 0.5) {
      this.sky.hour = null;
      this.dark = 1;
    }
    if (k === "lamp") {
      this.dark = this.dark > 0.5 ? 0 : 1;
      this.onDark?.(this.dark);
      return true;
    }
    if (k === "pet" || k === "dog" || k === "bird") {
      const p = this.pets[k === "pet" ? "cat" : k];
      if (p && !p.held) {
        this.endScene();
        p.free();
        p.perch();
        return true;
      }
    }
    if (f) {
      if (this.state !== f || !this.duo) this.go(f);
    } else {
      const w = V3(0, 0.5, 0);
      o.localToWorld(w);
      this.emitAt(w, "wear", 3);
    }
    return true;
  }
  /* ขว้างบอลให้หมาไปคาบกลับมา สามรอบ */
  fetch() {
    const d = this.pets.dog;
    if (!this.decor || !d) return this.go("wave");
    const B = this.bound, L = this.life, b = L.ball;
    this.duo = "fetch";
    let n = 0;
    d.free();
    d.falling = d.held = null;
    const on = () => this.duo === "fetch" && !d.held, near2 = (s) => [this.pos.x + s * 0.62, this.pos.z + 0.3];
    d.busy = { k: "fetch", loop: () => d.enter("sit") };
    const round = () => {
      if (!on()) return;
      const s = this.side = s0;
      this.enter("throw");
      this.hold = 60;
      this.tyaw = s * 0.55;
      d.enter("bow");
      d.hold = 1.2;
      d.tyaw = -s * 0.7;
      b.by = null;
      b.hand = true;
      b.vel.set(0, 0, 0);
      L.toy("ball", 1, "dog");
      this.toss = () => {
        b.hand = false;
        let x, z;
        for (let i = 0; i < 16; i++) {
          x = clamp(this.pos.x + s * rand(1.1, 2.1) * (i > 8 ? -1 : 1), -this.room3.half + 0.3, this.room3.half - 0.3);
          z = rand(0.2, 0.85);
          if (this.room3.free(x, z, 0.24) && abs(x - this.pos.x) > 0.7) break;
        }
        const T3 = 0.62;
        b.vel.set((x - b.position.x) / T3, (b.position.y * -1 + 4.5 * T3 * T3) / T3, (z - b.position.z) / T3);
        d.busy = { k: "fetch", loop: () => d.enter("sit") };
        d.grab(() => {
          if (!on()) return;
          const [a, c] = near2(s);
          d.walkTo(a, c, () => {
            L.drop(d, 0.3);
            d.enter("pant");
            d.tyaw = -s * 0.6;
            d.hold = 1.6;
            if (!on()) return;
            d.then = () => {
              if (!on()) return;
              if (++n < 3) round();
              else {
                this.endScene();
                this.pal = "dog";
                this.play("petcat");
              }
              d.enter("sit");
            };
            this.enter("clap");
            this.tyaw = s * 0.4;
            this.hold = 60;
          }, true);
        });
      };
    };
    const px = clamp(this.pos.x, B[0], B[1]) * 0.7, sx = px > 0 ? -1 : 1, [x0, s0] = [px, 0, B[0], B[1]].flatMap((x) => [[x, sx], [x, -sx]]).find(([x, s]) => this.room3.free(x + s * 0.62, 0.45, 0.19)) ?? [px, sx], start = () => {
      if (!on()) return;
      this.enter("idle");
      this.hold = 60;
      const k = this.pets.cat;
      if (k && !k.up && !k.held && k.state !== "sleep") {
        k.free();
        k.walkTo(this.pos.x - s0 * 0.85, 0.5, () => {
          k.enter("sit");
          k.hold = 20;
          k.tyaw = s0 * 0.7;
        });
      }
      d.walkTo(...near2(s0), round, true);
    };
    this.walkTo(x0, false, 0.15, start);
  }
  play(n, who) {
    this.wake();
    this.queue = [];
    this.endScene();
    who = { fetch: "dog", bone: "dog", ball: "dog", yarn: "cat", fly: "cat", chirp: "bird", ride: "bird" }[n] ?? who;
    if (who) this.pal = who;
    if (n === "fetch") return this.fetch();
    const cat = this.cat, B = this.bound;
    if (n === "desk") {
      if (!this.room3 || !this.decor) return this.go("game");
      if (this.seat) return;
      const s2 = this.room3.seat(), k = this.room3.deskDir;
      return this.walkTo(s2.x - 0.12 * k, false, min(0.75, s2.z + 0.5), () => this.hopTo(s2.x - 0.04 * k, s2.y - 0.055, s2.z, 0.3, "desk", "desk"));
    }
    if (LIFE.includes(n)) return this.use(n);
    if (/^(yarn|fly|ball|bone)$/.test(n)) {
      if (this.showCat && cat.kind === who && !cat.held) {
        cat.free();
        ({ yarn: () => cat.playYarn(), fly: () => cat.playFly(), ball: () => cat.playBall(), bone: () => cat.chewBone() })[n]();
      }
      return this.go("sit");
    }
    if (n === "chirp" || n === "ride") {
      if (!this.showCat || cat.kind !== "bird" || cat.held) return this.go("dance");
      cat.free();
      if (n === "chirp") {
        cat.chirp();
        return this.go("dance");
      }
      if (SITTING.has(this.state)) this.go("idle");
      else {
        this.enter("idle");
        this.hold = 6;
      }
      return cat.ride();
    }
    if (!this.showCat) return this.go(n === "nap" ? "sleep" : n === "chase" ? "dance" : "sit");
    cat.free();
    cat.falling = cat.held = null;
    if (n === "nap") {
      this.go("sleep");
      this.duo = n;
      cat.busy = { loop: () => cat.enter("sleep") };
      cat.walkTo(clamp(this.pos.x + 0.3, B[0] - 0.2, B[1] + 0.4), 0.78, () => {
        cat.enter("sleep");
        cat.tyaw = -0.35;
        cat.hold = 99;
      });
      return;
    }
    if (n === "chase") {
      this.duo = n;
      let k = 0;
      const run = () => {
        if (this.duo !== n) return;
        if (++k > 5) {
          this.endScene();
          this.enter("cheer");
          cat.enter("belly");
          return;
        }
        const x = k % 2 ? B[1] : B[0], z = rand(...this.zr);
        cat.busy = { loop: () => {
        } };
        cat.walkTo(x + 0.3 * Math.sign(x), z + 0.15, () => {
          cat.enter("sit");
          cat.tyaw = atan2(this.pos.x - cat.pos.x, 1);
        }, true);
        this.walkTo(x * 0.72, false, z, run, 1.75);
      };
      if (SITTING.has(this.state)) {
        this.enter("hop");
        this.after = run;
      } else run();
      return;
    }
    const s = this.side = this.pos.x > 0.15 ? -1 : 1, off = n === "petcat" ? cat.kind === "bird" ? 0.5 : 0.57 : 1.02, x0 = clamp(this.pos.x, B[0] + (s < 0 ? off - 0.4 : 0), B[1] - (s > 0 ? off - 0.4 : 0));
    this.duo = n;
    cat.busy = { loop: () => cat.enter("sit") };
    const meet = () => {
      if (this.duo !== n) return;
      this.enter("sit");
      this.hold = 99;
      cat.walkTo(this.pos.x + s * off, this.pos.z + (n === "petcat" ? 0.24 : 0.34), () => {
        if (this.duo !== n) return;
        this.enter(n);
        if (n === "petcat") {
          cat.enter("pet");
          cat.tyaw = -s * 0.35;
          cat.hold = 99;
        } else {
          cat.tyaw = -s * 1.15;
          let i = 0;
          const loop2 = () => {
            cat.enter(++i % 3 ? "bat" : "pounce");
            if (cat.state === "bat") cat.hold = rand(1.4, 2.6);
          };
          cat.busy = { loop: loop2 };
          loop2();
        }
      }, hypot(cat.pos.x - this.pos.x, cat.pos.z) > 1.3);
    };
    if (abs(x0 - this.pos.x) > 0.08) this.walkTo(x0, true, 0.05, meet);
    else meet();
  }
  walkTo(x, stroll = Math.random() < 0.5, z = rand(...this.zr), then = null, speed = 0) {
    this.stroll = stroll;
    const go = () => {
      this.enter("walk");
      this.speed = speed;
      this.then = then;
      this.stall = 0;
      this.near = 9;
      if (!then && this.decor && this.room3) for (let i = 0; i < 14 && !this.room3.free(x, z, 0.3); i++) {
        x = rand(...this.bound);
        z = rand(...this.zr);
      }
      this.target = { x: clamp(x, ...then ? [-9, 9] : this.bound), z };
    };
    if (SITTING.has(this.state)) {
      this.enter("hop");
      this.after = go;
    } else go();
  }
  next() {
    if (this.state === "walk" && this.then) {
      const f = this.then;
      this.then = null;
      return f();
    }
    if (this.duo && this.state !== "walk" && !this.after && !this.queue.length && this.duo !== "chase") this.endScene();
    if (this.after) {
      const f = this.after;
      this.after = null;
      return f();
    }
    if (this.queue.length) return this.enter(this.queue.shift());
    if (!this.auto || this.talking) {
      if (SITTING.has(this.state)) this.hold = 1e9;
      else this.enter("idle");
      return;
    }
    if (this.state === "sleep") {
      this.queue = ["stretch"];
      return this.enter("hop");
    }
    if (SITTING.has(this.state) && this.state !== "dangle") return this.enter("hop");
    if (this.state !== "idle" && this.state !== "walk") return this.enter("idle");
    if (this.decor && Math.random() < 0.34) return this.play(pick(["desk", "read", "guitar", ...this.room3.on.plant ? ["water"] : [], ...this.room3.cfg.side === "tea" ? ["tea"] : [], ...this.room3.cfg.hobby === "easel" ? ["paint", "paint"] : ["guitar"], ...this.showCat ? ["petcat", "playcat", "playcat", "chase", "nap", "feed"] : [], ...this.pets.dog ? ["fetch", "fetch"] : [], ...this.pets.bird ? ["chirp", "ride"] : []]), pick(Object.keys(this.pets)));
    const r = Math.random();
    if (r < 0.46) this.walkTo(rand(...this.bound));
    else if (r < 0.56) this.enter("look");
    else if (r < 0.63) this.enter("tap");
    else if (r < 0.7) this.enter("think");
    else if (r < 0.76) this.enter("stretch");
    else if (r < 0.8) this.enter(pick(["spin", "peace", "clap"]));
    else if (r < 0.86) this.enter("dance");
    else if (r < 0.94) this.enter("game");
    else this.go("sleep");
  }
  setMood(f, d) {
    this.mood = f;
    this.moodT = d;
  }
  react(part) {
    const t = this.time;
    this.clicks = this.clicks.filter((c) => t - c < 2.2);
    this.clicks.push(t);
    this.sp.sqv -= 1.5;
    navigator.vibrate?.(8);
    if (this.clicks.length >= 7 && !SITTING.has(this.state)) {
      this.clicks = [];
      this.emit("dizzy", 5);
      return this.go("dizzy");
    }
    if (this.state === "sleep") {
      this.wakes = (this.wakes || 0) + 1;
      this.emit("sleep", 2);
      if (this.wakes > 2) {
        this.wakes = 0;
        this.queue = ["stretch"];
        this.enter("hop");
      } else this.setMood({ eye: "sleepy", mouth: "pout" }, 1.3);
      return;
    }
    if (this.state === "desk") {
      this.emit("desk", 4);
      return this.setMood({ eye: "happy", mouth: "open" }, 1.2);
    }
    if (this.state === "game") {
      this.win = true;
      setTimeout(() => this.win = false, 900);
      this.emit("game", 4);
      return this.setMood({ eye: "star", mouth: "laugh", browy: 8 }, 1.3);
    }
    this.emit(part, part === "head" ? 5 : 3);
    if (part === "head") {
      this.pat = 1;
      this.setMood({ eye: Math.random() < 0.35 ? "heart" : "happy", mouth: "smile", blush: 1.7 }, 1.8);
      if (Math.random() < 0.3 && !SITTING.has(this.state)) this.go("shy");
    } else if (part === "face") this.setMood({ eye: "squeeze", mouth: "puff", blush: 1.9 }, 1.2);
    else if (part === "belly") {
      this.wig = 1;
      this.setMood({ eye: "happy", mouth: "laugh", blush: 1.3, browy: 6 }, 1.4);
    } else if (!SITTING.has(this.state)) this.go(part === "hand" ? pick(["wave", "peace", "clap", "wai"]) : pick(["hop", "spin"]));
    else this.setMood({ eye: "happy", mouth: "open" }, 1.2);
  }
  // อิโมจิเป็น DOM ขยับด้วย transform อย่างเดียว ให้เบราว์เซอร์ทำบน GPU
  emit(kind, n = 3, one2) {
    this.emitPt(this.headScreen(), kind, n, one2);
  }
  emitAt(w, kind, n) {
    const a = this.screen(w), b = this.screen(w.clone().add(V3(0, 1, 0)));
    this.emitPt({ x: a.x, y: a.y, s: abs(a.y - b.y) * 0.8 }, kind, n);
  }
  emitPt(p, kind, n, one2) {
    if (!this.layer || !this.canvas.isConnected) return;
    for (let i = 0; i < n; i++) {
      const e = document.createElement("span");
      e.className = "emo";
      e.textContent = one2 || pick(EMO[kind] || EMO.head);
      const z = clamp(p.s * 0.19, 17, 46) * rand(0.8, 1.2);
      e.style.cssText = `left:${p.x}px;top:${p.y}px;font-size:${z}px`;
      this.layer.append(e);
      const a = rand(-1, 1), dx = a * p.s * 0.62, up = p.s * rand(0.35, 0.75), T3 = one2 ? "translate(-50%,-50%) " : "translate(-50%,-50%) ";
      const an = e.animate([{ transform: T3 + `translate(${dx * 0.25}px,${p.s * 0.1}px) scale(.2) rotate(${a * -20}deg)`, opacity: 0, easing: "cubic-bezier(.2,1.5,.4,1)" }, { transform: T3 + `translate(${dx * 0.8}px,${-up * 0.62}px) scale(1.12) rotate(${a * 14}deg)`, opacity: 1, offset: 0.3, easing: "cubic-bezier(.3,0,.6,1)" }, { transform: T3 + `translate(${dx}px,${-up * 0.85}px) scale(1) rotate(${a * 6}deg)`, opacity: 1, offset: 0.65 }, { transform: T3 + `translate(${dx * 1.1}px,${-up * 1.35}px) scale(.8) rotate(${a * -8}deg)`, opacity: 0 }], { duration: rand(1250, 1800), delay: i * 65, fill: "both" });
      an.onfinish = () => e.remove();
      setTimeout(() => e.remove(), 3200);
    }
  }
  zzz(w, k = 1) {
    if (!this.canvas.isConnected) return;
    let p = this.headScreen();
    if (w) {
      const a = this.screen(w);
      p = { x: a.x, y: a.y, s: p.s * k };
    }
    const e = document.createElement("span");
    e.className = "emo zz";
    e.textContent = "z";
    e.style.cssText = `left:${p.x}px;top:${p.y - p.s * 0.25}px;font-size:${clamp(p.s * 0.2, 14, 44)}px`;
    this.layer?.append(e);
    e.animate([{ transform: "translate(0,0) scale(.3)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: `translate(${p.s * 0.18}px,${-p.s * 0.3}px) scale(.8) rotate(12deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${p.s * 0.1}px,${-p.s * 0.62}px) scale(1.25) rotate(-8deg)`, opacity: 0 }], { duration: 2800, easing: "ease-out", fill: "both" }).onfinish = () => e.remove();
    setTimeout(() => e.remove(), 3600);
  }
  screen(v) {
    const q2 = v.clone().project(this.cam);
    return { x: (q2.x + 1) / 2 * this.W, y: (1 - q2.y) / 2 * this.H };
  }
  headScreen() {
    const h = this.b.head.localToWorld(V3(0, 0.72, 0)), c = this.b.head.localToWorld(V3(0, 0.3, 0)), a = this.screen(c), u = this.screen(c.clone().add(V3(0, this.scale, 0))), t = this.screen(h);
    return { x: t.x, y: t.y, s: abs(a.y - u.y) };
  }
  // ---------- แตะ ลาก หมุน ----------
  hit(x, y) {
    const n = new THREE14.Vector2(x / this.W * 2 - 1, 1 - y / this.H * 2), r = new THREE14.Raycaster();
    r.setFromCamera(n, this.cam);
    const b = this.b, S = [["face", b.head, 0, 0.13, 0.2, 0.17], ["head", b.head, 0, 0.38, -0.04, 0.47], ["belly", b.chest, 0, 0.02, 0, 0.36], ["hand", b.foreL, 0, -0.08, 0, 0.15], ["hand", b.foreR, 0, -0.08, 0, 0.15], ["feet", b.shinL, 0, -0.12, 0.02, 0.17], ["feet", b.shinR, 0, -0.12, 0.02, 0.17]];
    if (this.showCat) for (const c of this.petAll()) for (const q2 of c.touch()) S.push([c.kind, ...q2]);
    let best = null, bd = 1e9;
    const s = new THREE14.Sphere(), o = V3();
    for (const [k, bn, a, c, d, R3] of S) {
      s.center.copy(bn.localToWorld(V3(a, c, d)));
      s.radius = R3 * this.scale;
      if (r.ray.intersectSphere(s, o)) {
        const l = o.distanceTo(r.ray.origin);
        if (l < bd) {
          bd = l;
          best = k;
        }
      }
    }
    return best;
  }
  plane(x, y, ps = this.pos) {
    const r = new THREE14.Raycaster();
    r.setFromCamera(new THREE14.Vector2(x / this.W * 2 - 1, 1 - y / this.H * 2), this.cam);
    const n = V3(this.cam.position.x - ps.x, 0, this.cam.position.z - ps.z).normalize(), o = V3();
    r.ray.intersectPlane(new THREE14.Plane().setFromNormalAndCoplanarPoint(n, ps), o);
    return o;
  }
  input() {
    const c = this.canvas, P3 = /* @__PURE__ */ new Map(), on = (t, n, f, o) => {
      t.addEventListener(n, f, o);
      this.listeners.push([t, n, f]);
    };
    let d = null, pinch = 0;
    const at = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    on(c, "pointerdown", (e) => {
      if (!this.ready) return;
      const [x, y] = at(e);
      P3.set(e.pointerId, [x, y]);
      if (P3.size === 2) {
        const [a, b] = [...P3.values()];
        pinch = hypot(a[0] - b[0], a[1] - b[1]);
        d = null;
        if (this.held) this.drop();
        return;
      }
      if (this.arr) {
        const k = this.room3.pick(this.ray(x, y));
        this.onPick?.(k);
        if (k) {
          this.room3.grab(k, this.ray(x, y));
          this.arrId = e.pointerId;
          navigator.vibrate?.(8);
          c.setPointerCapture?.(e.pointerId);
          return;
        }
      }
      const h = this.arr ? null : this.hit(x, y);
      const it = !h && !this.arr && this.decor ? this.room3.pick(this.ray(x, y)) : null;
      if (!h && this.fixed) {
        this.tapAt = it ? { it, x, y, t: performance.now(), id: e.pointerId } : null;
        return;
      }
      d = { it, id: e.pointerId, h, x, y, x0: x, y0: y, t: performance.now(), mv: false, vx: 0 };
      c.setPointerCapture?.(e.pointerId);
    });
    on(c, "pointermove", (e) => {
      const [x, y] = at(e);
      if (this.arr && this.arrId === e.pointerId) return this.room3.move(this.ray(x, y));
      if (e.pointerType === "mouse" && !d) {
        this.ptr = [x, y, this.time];
        c.style.cursor = this.ready && this.hit(x, y) ? "grab" : "";
      }
      if (P3.has(e.pointerId)) P3.set(e.pointerId, [x, y]);
      if (P3.size === 2 && !this.fixed) {
        const [a, b] = [...P3.values()], l = hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) this.zoom(pinch / l);
        pinch = l;
        return;
      }
      if (!d || d.id !== e.pointerId) return;
      if (!d.mv && hypot(x - d.x0, y - d.y0) > 7) {
        d.mv = true;
        if (this.pets[d.h]) {
          const k = this.pets[d.h], w = this.plane(d.x0, d.y0, k.pos);
          if (this.duo) {
            this.endScene();
            if (SITTING.has(this.state)) this.hold = this.st + 1;
          }
          k.free();
          k.then = null;
          k.enter("held");
          k.hold = 1e9;
          k.vel.set(0, 0, 0);
          k.held = { x, y, ox: w.x - k.pos.x, oy: w.y - k.pos.y };
        } else if (d.h) {
          const w = this.plane(d.x0, d.y0);
          this.seat = false;
          this.arc = null;
          this.held = { x, y, ox: w.x - this.pos.x, oy: w.y - this.pos.y };
          this.after = null;
          this.go("held");
          this.emit("held", 2);
          c.style.cursor = "grabbing";
        }
      }
      if (d.mv) {
        if (this.pets[d.h]) {
          if (this.pets[d.h].held) Object.assign(this.pets[d.h].held, { x, y });
        } else if (d.h) {
          if (this.held) Object.assign(this.held, { x, y });
        } else {
          this.view.tyaw -= (x - d.x) * 85e-4;
          this.view.tpitch = clamp(this.view.tpitch + (y - d.y) * 5e-3, this.decor ? 0.03 : -0.12, 0.75);
          d.vx = x - d.x;
        }
      }
      d.x = x;
      d.y = y;
    });
    const up = (e) => {
      P3.delete(e.pointerId);
      pinch = 0;
      if (this.arrId === e.pointerId) {
        this.arrId = null;
        const k = this.room3.drop();
        if (k) {
          if (this.seat === k) this.go("hop");
          for (const p of this.petAll()) p.unperch();
          this.onArrange?.(this.roomSet, k);
        }
        return;
      }
      {
        const q2 = this.tapAt;
        if (q2?.id === e.pointerId) {
          this.tapAt = null;
          const [x, y] = at(e);
          if (e.type === "pointerup" && hypot(x - q2.x, y - q2.y) < 10 && performance.now() - q2.t < 500) this.useItem(q2.it);
        }
      }
      if (!d || d.id !== e.pointerId) return;
      const hp = this.petAll().find((p) => p.held);
      if (hp) {
        hp.held = null;
        hp.falling = true;
        hp.vel.x *= 0.3;
      } else if (d.mv && this.held) this.drop();
      else if (d.mv) this.view.tyaw -= d.vx * 0.05;
      else if (e.type === "pointerup") {
        if (this.pets[d.h]) this.pets[d.h].react();
        else if (d.h) this.react(d.h);
        else if (d.it && !d.mv) this.useItem(d.it);
        else this.onFloor?.(this.plane(d.x, d.y), d.x, d.y);
      }
      d = null;
      c.style.cursor = "";
    };
    on(c, "pointerup", up);
    on(c, "pointercancel", up);
    on(c, "wheel", (e) => {
      if (this.fixed) return;
      e.preventDefault();
      this.zoom(exp(e.deltaY * 11e-4));
    }, { passive: false });
    on(document, "visibilitychange", () => {
      this.last = 0;
      this.wake();
    });
    on(c, "touchstart", (e) => {
      const [x, y] = at(e.touches[0]);
      if (this.ready && (this.arr || this.hit(x, y))) e.preventDefault();
    }, { passive: false });
  }
  zoom(k) {
    this.view.tdist = clamp(this.view.tdist * k, 2.8, 14);
  }
  drop() {
    this.held = null;
    this.falling = true;
    this.vel.y = min(this.vel.y, 1.5);
    this.vel.x = clamp(this.vel.x * 0.35, -2.4, 2.4);
  }
  // ---------- ทุกเฟรม ----------
  pose(dt) {
    const p = { ...REST3 }, bare = !HOODED.has(this.outfit.top);
    if (bare) Object.assign(p, RELAX);
    POSES2[this.state](this.st, p, this);
    this.carry(p, dt);
    if (this.tune1) Object.assign(p, this.tune1);
    const c = this.cur = this.fo.apply(this.bl.apply(p, dt), dt), s = this.sp, b = this.b;
    const wig = this.wig ? sin(this.time * 26) * this.wig : 0, pat = this.pat ? this.pat * (0.1 + sin(this.time * 16) * 0.035) : 0;
    if (this.wig) this.wig = max(0, this.wig - dt * 1.4);
    if (this.pat) this.pat = max(0, this.pat - dt * 1.2);
    const sq = clamp(c.sq + s.sq, -0.3, 0.22);
    this.pivot.position.set(c.px, c.py, 0);
    this.pivot.rotation.set(c.rx, 0, c.rz + s.swing);
    this.pivot.scale.set(1 - sq * 0.55, 1 + sq, 1 - sq * 0.55);
    if (this.held || this.falling) {
      const h = 1.55;
      this.pivot.position.x += sin(s.swing) * h;
      this.pivot.position.y += h - cos(s.swing) * h;
    }
    b.hips.position.copy(b.hips.userData.r);
    b.hips.position.y += c.hy;
    b.hips.rotation.set(c.hx, c.tw, c.hr + wig * 0.05);
    b.chest.rotation.set(c.cx, c.cy + wig * 0.05, c.cr - wig * 0.06);
    b.head.rotation.set(c.nx + s.lhy * 0.28 + pat, c.ny + s.lhx * 0.42, c.nr + wig * 0.04, "YXZ");
    b.legL.rotation.set(c.lgx, 0, c.lgz);
    b.legR.rotation.set(c.rgx, 0, -c.rgz);
    b.shinL.rotation.x = c.lkn;
    b.shinR.rotation.x = c.rkn;
    b.footL.rotation.set(c.lft, 0, -c.lgz);
    b.footR.rotation.set(c.rft, 0, c.rgz);
    this.ik("L", c.lx, c.ly, c.lz, c.lex, c.ley, c.lez, c.lhx, c.lhy, c.lhz, c.lsh);
    this.ik("R", c.rx_, c.ry_, c.rz_, c.rex, c.rey, c.rez, c.rhx, c.rhy, c.rhz, c.rsh);
    {
      const f = this.outfit, T3 = TOPS[f.top], q2 = ss(0.55, 1.15, -(c.lgx + c.rgx) / 2), sk = !T3.full && SKIRTS.has(f.bottom), u = this.mat, long = T3.full || f.top === "trench";
      u.pants.userData.u.uSit.value = sk ? q2 : 0;
      u.coat.userData.u.uSit.value = long ? q2 : 0;
      if (!T3.full) for (const n of BOTTOMS[f.bottom]) this.m[n].castShadow = !(this.tk || sk && q2 > 0.3);
      if (long) this.m[T3.coat[0]].castShadow = q2 < 0.3;
      this.pivot.position.y += (LIFT[f.shoes] || 0) * (1 - q2);
      if (this.crossbag) this.crossbag.position.lerpVectors(this.crossbag.home, this.crossbag.sit, q2);
      this.carried();
    }
    const m = this.m;
    this.fingers("L", c.lopen, c.lgrip, c.lpt);
    this.fingers("R", c.ropen, c.rgrip, c.rpt);
    if (this.pops?.length) this.popStep(dt);
    if (this.wing) for (const w of this.wing) w.rotation.y = -w.userData.s * (0.3 + 0.16 * sin(this.time * 3.1) + clamp(abs(this.vel.y) * 0.2, 0, 0.4) * sin(this.time * 18));
    if (this.tail) this.tail.rotation.z = s.sz * 0.5;
    b.ahoge.rotation.set(s.ax, 0, s.az);
    b.stringL.rotation.set(min(0.05, s.sx), 0, s.sz);
    b.stringR.rotation.set(min(0.05, s.sx), 0, s.sz);
    this.console.visible = c.con > 0.02;
    this.console.scale.setScalar(max(0.01, ss(0.1, 1, c.con)));
    this.glow.intensity = c.con * 0.1;
    if (c.con > 0.02) this.console.localToWorld(this.glow.position.set(0, 0.06, -0.02));
    this.pillow.visible = c.pil > 0.02 && this.seat !== "bed";
    this.pillow.scale.setScalar(max(0.01, ss(0, 0.7, c.pil)));
  }
  // ถือกระเป๋ามือซ้าย: ท่าที่มือว่างเท่านั้น ท่าอื่นกระเป๋าหดหาย · กระโปรงบานกางแขนออกเล็กน้อย
  carry(p, dt) {
    const f = this.outfit, T3 = TOPS[f.top], w = T3.full ? T3.wide || 0 : WIDE[f.bottom] || 0, on = this.handbag && HANDY.has(this.state) && this.state !== "stretch";
    this.bagT = clamp((this.bagT ?? 0) + (on ? dt : -dt) / 0.22, 0, 1);
    if (this.sync) this.bagT = on ? 1 : 0;
    if (on && p.ly > 0.6 && p.lx < 0.3) Object.assign(p, { lx: RELAX.lx, ly: RELAX.ly, lz: RELAX.lz, lex: RELAX.lex, ley: RELAX.ley, lez: RELAX.lez });
    if (on) {
      p.lgrip = 0.85;
      p.lx += 0.035;
      p.ly += 0.03;
    }
    if (w && !SITTING.has(this.state)) {
      if (p.ly < 0.66 && p.lx > 0.33) {
        p.lx += w;
        p.ly += w * 0.6;
      }
      if (p.ry_ < 0.66 && p.rx_ > 0.33) {
        p.rx_ += w;
        p.ry_ += w * 0.6;
      }
    }
  }
  carried() {
    const g = this.handbag;
    if (!g) return;
    g.visible = this.bagT > 0.01;
    if (!g.visible) return;
    this.pivot.updateWorldMatrix(true, true);
    const v = this.pivot.worldToLocal(this.b.handL.localToWorld(V3(0.012, -0.088, 0.03)));
    g.position.copy(v);
    g.rotation.set(this.sp.sx * 0.5, 0.38, this.sp.sz * 0.6 - this.pivot.rotation.z);
    g.bag.scale.setScalar(max(0.01, ss(0, 1, this.bagT)));
  }
  // สีหน้าเปลี่ยนผ่านการกะพริบ ปากยืดหด ไม่สลับภาพทันที · ตากวาดมองเองเป็นจังหวะ
  faceState(dt) {
    if (this.mood && (this.moodT -= dt) <= 0) this.mood = null;
    const f = { ...FACE, ...FACES2[this.state], ...this.mood || {} }, free = !this.mood && (this.state === "idle" || this.state === "sit" || this.state === "dangle");
    if (free && (this.miT = (this.miT ?? 3) - dt) < 0) {
      this.mi = this.mi ? null : pick([{ eye: "calm" }, { eye: "calm", mouth: "cat" }, { mouth: "smirk", brow: 0.5 }, { mouth: "o", browy: 8 }, { eye: "happy", mouth: "grin" }, { mouth: "kiss" }]);
      this.miT = this.mi ? rand(1.6, 3) : rand(3, 7);
    }
    if (free && this.mi) Object.assign(f, this.mi);
    if (this.state === "wave" && this.st % 1.3 > 0.85) f.eye = "open";
    const T3 = this.tr ??= { e: f.eye, m: f.mouth, te: 1, tm: 1 };
    if (f.eye !== T3.e && T3.te >= 1) {
      T3.te = 0;
      T3.sw = false;
    }
    if (f.mouth !== T3.m && T3.tm >= 1) {
      T3.tm = 0;
      T3.sm = false;
    }
    T3.te = min(1, T3.te + dt / 0.24);
    T3.tm = min(1, T3.tm + dt / 0.22);
    if (T3.te > 0.38 && !T3.sw) {
      T3.e = f.eye;
      T3.sw = true;
    }
    if (T3.tm > 0.32 && !T3.sm) {
      T3.m = f.mouth;
      T3.sm = true;
    }
    const pe = T3.te < 0.38 ? 1 - T3.te / 0.38 : ss(0.38, 1, T3.te), back = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2, pm = T3.tm < 0.32 ? 1 - T3.tm / 0.32 : back((T3.tm - 0.32) / 0.68);
    this.nextBlink -= dt;
    if (this.nextBlink < 0) {
      this.blinkT = 0;
      this.nextBlink = Math.random() < 0.18 ? 0.28 : rand(2, 5.2);
    }
    if (this.blinkT !== void 0) {
      this.blinkT += dt;
      this.blink = this.blinkT < 0.07 ? this.blinkT / 0.07 : max(0, 1 - (this.blinkT - 0.1) / 0.1);
      if (this.blinkT > 0.22) {
        this.blinkT = void 0;
        this.blink = 0;
      }
    }
    if ((this.sacT = (this.sacT ?? 1) - dt) < 0) {
      this.sac = Math.random() < 0.45 ? [0, 0] : [rand(-0.45, 0.45), rand(-0.22, 0.22)];
      this.sacT = rand(0.9, 3.2);
    }
    const L = f.look || (this.lookT[0] || this.lookT[1] ? this.lookT : this.auto && this.sac || this.lookT);
    this.look[0] += (L[0] - this.look[0]) * min(1, dt * 18);
    this.look[1] += (L[1] - this.look[1]) * min(1, dt * 18);
    return { ...f, eye: T3.e, mouth: T3.m, lx: this.look[0], ly: this.look[1], blink: max(this.blink, 1 - pe), pop: pe, mpop: clamp(pm, 0, 1.2), t: this.state === "dizzy" ? this.st : 0 };
  }
  step(dt) {
    this.time += dt;
    this.st += dt;
    const s = this.sp, ps = this.pos, v = this.vel, x0 = ps.x, y0 = ps.y, sc = this.scale;
    const fl = this.floor(ps.x);
    if (this.held) {
      const g = this.plane(this.held.x, this.held.y);
      const tx = g.x - this.held.ox, ty = max(fl, g.y - this.held.oy + 0.12 * sc), k = 190, d = 24;
      v.x += ((tx - ps.x) * k - v.x * d) * dt;
      v.y += ((ty - ps.y) * k - v.y * d) * dt;
      ps.x += v.x * dt;
      ps.y += v.y * dt;
      if (!this.fixed) ps.z += (g.z - ps.z) * min(1, dt * 14);
      this.flail = clamp(0.35 + hypot(v.x, v.y) * 0.35 / sc, 0.35, 1.3);
    } else if (this.falling) {
      v.y -= 15 * sc * dt;
      ps.y += v.y * dt;
      ps.x = clamp(ps.x + v.x * dt, ...this.bound);
      if (v.y < 0 && ps.y <= this.floor(ps.x)) {
        ps.y = this.floor(ps.x);
        const f = -v.y / sc;
        v.set(0, 0, 0);
        this.falling = false;
        ps.z = clamp(ps.z, ...this.zr);
        s.sqv -= clamp(f * 0.55, 0.4, 3.2);
        if (f > 5.6) {
          this.enter("dizzy");
          this.emit("dizzy", 4);
        } else {
          this.queue = [];
          this.enter("land");
        }
      }
    } else {
      if (this.arc) {
        const a = this.arc;
        a.t += dt / a.d;
        const u = min(1, a.t);
        ps.set(lerp(a.x0, a.x1, u), lerp(a.y0, a.y1, u) + sin(u * PI) * a.h, lerp(a.z0, a.z1, u));
        if (u >= 1) {
          this.arc = null;
          s.sqv -= 1.3;
        }
      } else if (this.state === "walk" && this.target) {
        const dx = this.target.x - ps.x, dz = this.target.z - ps.z, d = hypot(dx, dz), sp = this.speed || (this.stroll ? 0.62 : 0.92), a = min(1, d / 0.25), v2 = sp * (0.35 + 0.65 * a) * ss(0, 0.3, this.st), y = atan2(dx, dz);
        this.tyaw = this.decor ? y : clamp(y, -1.15, 1.15);
        const k = max(0, cos(wrap(this.tyaw - this.yaw)));
        ps.x += dx / (d || 1) * v2 * dt * k;
        ps.z += dz / (d || 1) * v2 * dt * k;
        this.phase += v2 * k * dt * 2 * PI / 0.78;
        if (d < this.near - 0.01) {
          this.near = d;
          this.stall = 0;
        } else this.stall += dt;
        if (d < 0.03 || this.stall > 1.1) {
          this.target = null;
          this.next();
        }
      } else if (!this.seat) ps.y += (fl - ps.y) * min(1, dt * 18);
      if (this.decor && this.room3 && !this.arc && !this.seat) {
        this.room3.push(ps, 0.24);
        this.jam = this.room3.free(ps.x, ps.z, 0.12) ? 0 : (this.jam || 0) + dt;
        if (this.jam > 0.3) {
          this.jam = 0;
          const q2 = this.room3.nook(ps.x, ps.z, 0.25, this.bound, this.zr) || this.room3.nook(ps.x, ps.z, 0.14, this.bound, this.zr);
          if (q2) this.hopTo(q2.x, 0, q2.z, 0.26, false, "hop");
        }
      }
      if (this.auto && this.hold > 1e8) this.hold = this.st + rand(2, 5);
      if (this.st > this.hold && this.state !== "walk") this.next();
    }
    this.yaw += wrap((this.held ? clamp(-v.x * 0.12, -0.5, 0.5) : this.tyaw) - this.yaw) * (1 - exp(-dt * 9));
    const vx = (ps.x - x0) / dt / sc, vy = (ps.y - y0) / dt / sc, hp = this.b.head.localToWorld(V3(0, 0.8, 0)), hv = s.lhp ? hp.clone().sub(s.lhp).divideScalar(dt * sc) : V3(0, 0, 0);
    s.lhp = hp;
    hv.clampLength(0, 5);
    hv.applyAxisAngle(V3(0, 1, 0), -this.yaw);
    const n = 2, h = dt / n;
    for (let i = 0; i < n; i++) {
      s.avx += (-150 * (s.ax + hv.z * 0.16) - 7 * s.avx) * h;
      s.ax += s.avx * h;
      s.avz += (-150 * (s.az - hv.x * 0.16 - sin(this.time * 1.3) * 0.03) - 7 * s.avz) * h;
      s.az += s.avz * h;
      s.svx += (-90 * (s.sx + abs(hv.z) * 0.1 + 0.03) - 6 * s.svx) * h;
      s.sx += s.svx * h;
      s.svz += (-90 * (s.sz + hv.x * 0.12) - 6 * s.svz) * h;
      s.sz += s.svz * h;
      const tx = -hv.x * 0.035, ty = -hv.y * 0.03, tz = -hv.z * 0.035;
      s.swv.x += ((tx - s.sway.x) * 120 - s.swv.x * 9) * h;
      s.swv.y += ((ty - s.sway.y) * 120 - s.swv.y * 9) * h;
      s.swv.z += ((tz - s.sway.z) * 120 - s.swv.z * 9) * h;
      s.sway.addScaledVector(s.swv, h);
      s.hemv.x += ((-hv.x * 0.03 - s.hem.x) * 85 - s.hemv.x * 6.5) * h;
      s.hemv.y += ((-hv.y * 0.035 - s.hem.y) * 95 - s.hemv.y * 7) * h;
      s.hemv.z += ((-hv.z * 0.03 - s.hem.z) * 85 - s.hemv.z * 6.5) * h;
      s.hem.addScaledVector(s.hemv, h);
      s.swingv += ((this.held ? clamp(-vx * 0.16, -0.9, 0.9) : 0) - s.swing) * 70 * h - s.swingv * 6 * h;
      s.swing += s.swingv * h;
      s.sqv += (-230 * s.sq - 15 * s.sqv) * h;
      s.sq += s.sqv * h;
      s.hoodv += (((this.hooded ? 1 : 0) - s.hood) * 210 - s.hoodv * 19) * h;
      s.hood += s.hoodv * h;
    }
    s.phones += ((this.outfit.headphones ? 1 : 0) - s.phones) * min(1, dt * 11);
    s.ax = clamp(s.ax, -0.8, 0.8);
    s.az = clamp(s.az, -0.8, 0.8);
    s.sx = clamp(s.sx, -0.7, 0.1);
    s.sz = clamp(s.sz, -0.5, 0.5);
    s.sway.clampLength(0, 0.07);
    s.hem.clampLength(0, 0.05);
    this.uBr.value.set(s.hem.x, clamp(s.hem.y, -0.02, 0.035), s.hem.z, (0.5 + 0.5 * sin(this.time * (this.state === "sleep" ? 1.25 : 1.75))) * (this.state === "sleep" ? 0.013 : 8e-3));
    let lx = 0, ly = 0;
    if (this.ptr && this.time - this.ptr[2] < 3.5 && this.state !== "sleep") {
      const q2 = this.headScreen();
      lx = clamp((this.ptr[0] - q2.x) / (this.W * 0.4), -1, 1);
      ly = clamp((this.ptr[1] - q2.y - q2.s * 0.4) / (this.H * 0.4), -1, 1);
      const f = cos(this.yaw - this.view.yaw);
      if (f < 0.2) lx = ly = 0;
    }
    this.lookT[0] = lx;
    this.lookT[1] = ly;
    s.lhx += (lx - s.lhx) * min(1, dt * 6);
    s.lhy += (ly - s.lhy) * min(1, dt * 6);
    this.emitT -= dt;
    if (this.emitT < 0) {
      if (this.state === "sleep") {
        this.zzz();
        this.emitT = 1.5;
      } else if (this.state === "dance") {
        this.emit("dance", 1);
        this.emitT = 0.75;
      } else if (this.state === "game") {
        if (Math.random() < 0.4) {
          this.win = true;
          setTimeout(() => this.win = false, 800);
          this.setMood({ eye: "star", mouth: "laugh", browy: 8 }, 1);
          this.emit("game", 2);
        }
        this.emitT = rand(2.5, 5);
      } else if (this.state === "petcat") {
        this.emitAt(this.cat.head(), this.cat.kind, 2);
        this.emitT = 1.6;
      } else if (this.state === "desk") {
        this.emit("desk", 1);
        this.emitT = 4;
      } else if (LIFE.includes(this.state)) {
        if (this.state === "water" && this.room3?.on.plant && this.decor) {
          const w = this.room3.on.plant.getWorldPosition(V3());
          w.y += 0.8;
          if (this.st > 1.5) {
            this.emitAt(w, "water", 2);
            this.room3.pops.push({ o: this.room3.on.plant, t: 0.5, k: "plant" });
          }
        } else this.emit(this.state, 1);
        this.emitT = { guitar: 1.1, water: 1.7, read: 4.5 }[this.state] ?? 2.8;
      } else if (this.state === "wave") {
        this.emit("hi", 2);
        this.emitT = 9;
      } else if (this.state === "cheer") {
        this.emit("cheer", 4);
        this.emitT = 0.8;
      } else if (this.state === "think") {
        this.emit("think", 1);
        this.emitT = 2.2;
      } else if (this.state === "dizzy") {
        this.emit("dizzy", 1);
        this.emitT = 0.7;
      } else if (EMO[this.state] && LOOP[this.state] < 4) {
        this.emit(this.state, 2);
        this.emitT = 1.4;
      } else if (this.state === "shy") {
        this.emit("face", 1);
        this.emitT = 1;
      } else this.emitT = 9;
    }
    this.night = lerp(this.night || 0, max(this.dark, this.state === "sleep" ? 1 : 0, this.decor && this.sky?.nightT || 0), 1 - exp(-dt * 1.6));
    this.key.intensity = lerp(0.84, 0.5, this.night);
    this.scene.environmentIntensity = lerp(0.56, 0.4, this.night);
    this.key.color.set("#fff6ee").lerp(this.moon ??= new THREE14.Color("#b9ccff"), this.night);
    if (this.decor && this.sky) {
      this.sky.step(dt);
      this.sky.light(this.key, this.scene);
      this.room3.sun = clamp(1 - this.sky.v.grey * 1.15, 0, 1);
    }
    this.pose(dt);
    if (this.showCat) {
      if (this.headW) this.b.head.getWorldPosition(this.headW);
      this.petStep(dt, (k) => k === this.cat && this.duo === "playcat" && this.state === "playcat" ? this.toyP : /^(sit|stand|pant|paw|bow)$/.test(k.state) ? this.headW ??= V3() : null);
    }
    if (this.state === "throw") {
      const b = this.life.ball, h2 = this.b["hand" + (this.side > 0 ? "L" : "R")];
      if (b.hand) {
        h2.localToWorld(b.position.set(0, -0.07, 0.03));
        if (this.st > 0.58) {
          this.toss?.();
          this.toss = null;
        }
      }
    } else if (this.life?.ball.hand) {
      this.life.ball.hand = false;
      this.life.toy("ball", 0);
    }
    this.toy(dt);
    this.life?.step(dt);
    if (this.room3) this.room3.inBed = this.seat === "bed" && this.state === "sleep" && !this.arc;
    this.room3 && this.decor && this.room3.step(this.time, this.night, this.state === "desk", this.cam.position.z, dt);
    this.face.draw(this.fs = this.faceState(dt));
    this.wear();
    this.place(dt);
    if (this.console.visible) this.drawScreen();
  }
  toy(dt) {
    const w = this.cur.wand, T3 = this.wand;
    T3.visible = this.toyG.visible = this.line.visible = w > 0.03 && this.showCat;
    if (!T3.visible) {
      this.toyP = null;
      return;
    }
    const s = this.side, H3 = this.b["hand" + (s > 0 ? "L" : "R")].getWorldPosition(V3()), t = this.time, tip = H3.clone().add(V3(s * 0.42, 0.4 + sin(t * 2.3) * 0.05, 0.16 + sin(t * 1.7) * 0.08).multiplyScalar(w));
    T3.position.copy(H3);
    T3.lookAt(tip);
    T3.scale.set(1, 1, H3.distanceTo(tip));
    const P3 = this.toyP ??= tip.clone().add(V3(0, -0.4, 0)), v = this.toyV ??= V3(0, 0, 0);
    v.y -= 6 * dt;
    v.multiplyScalar(exp(-dt * 1.6));
    P3.addScaledVector(v, dt);
    const d = P3.clone().sub(tip), l = d.length(), R3 = 0.42;
    if (l > R3) {
      d.multiplyScalar(R3 / l);
      const q3 = tip.clone().add(d);
      v.add(q3.clone().sub(P3).multiplyScalar(min(1, dt * 8) / max(dt, 4e-3)));
      P3.copy(q3);
    }
    v.clampLength(0, 4);
    P3.y = max(P3.y, 0.09);
    if (this.cat.state === "bat" && P3.distanceTo(this.cat.head()) < 0.34 && Math.random() < dt * 5) v.add(V3(-s * -1, 1.3, rand(-0.6, 0.6)));
    this.toyG.position.copy(P3);
    this.toyG.rotation.set(v.z * 0.4, t * 1.5, -v.x * 0.4);
    this.toyG.scale.setScalar(w);
    const q2 = this.line.geometry.attributes.position;
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      q2.setXYZ(i, lerp(tip.x, P3.x, u), lerp(tip.y, P3.y, u) - sin(u * PI) * max(0, R3 - l) * 0.4, lerp(tip.z, P3.z, u));
    }
    q2.needsUpdate = true;
  }
  drawScreen() {
    const k = Math.floor(this.time * 10);
    if (k === this.sk) return;
    this.sk = k;
    const g = this.scr;
    g.fillStyle = "#17324f";
    g.fillRect(0, 0, 128, 88);
    g.fillStyle = "#58d5d0";
    for (let i = 0; i < 6; i++) g.fillRect((i * 26 - k * 5 % 26 + 128) % 154 - 20, 70 - i * 37 % 3 * 9, 18, 6);
    g.fillStyle = "#ffd35c";
    g.fillRect(30, 50 - abs(sin(this.time * 5)) * 26, 12, 12);
    this.scrT.needsUpdate = true;
  }
  place(dt) {
    const s = this.scale, p = this.pos, v = this.view;
    this.root.position.copy(p);
    this.root.rotation.y = this.yaw;
    this.root.scale.setScalar(s);
    const fl = this.seat || this.arc ? 0 : this.floor(p.x), up = (p.y - fl) / s + this.cur.py * (this.state === "sleep" ? 0 : 1), lay = this.cur.pil;
    this.ground.position.set(p.x, fl, 0);
    this.ground.scale.setScalar(s);
    this.blob.position.set(p.x, fl + (this.decor ? 0.038 : 2e-3) * s, p.z + 0.02 * s);
    const q2 = clamp(1 - up * 0.55, 0.15, 1) * s;
    this.blob.scale.set(lerp(1.15, 2.1, lay) * q2, lerp(1, 1.05, lay) * q2, 1);
    this.blob.material.opacity = clamp(1 - up * 0.7, 0.12, 1) * 0.85;
    if (this.showCat) for (const k of this.petAll()) {
      const q3 = clamp(1 - k.pos.y * 0.8, 0.2, 1), z = 0.72 * q3 * k.scale / 1.14;
      k.blob.position.set(k.pos.x, 0.039, k.pos.z);
      k.blob.scale.set(z, z, 1);
      k.blob.material.opacity = 0.7 * q3;
    }
    const wide = this.decor ? 1.9 : 1;
    if (this.decor) this.key.target.position.set(0, 0.95, 0);
    else this.key.target.position.set(p.x, p.y + 0.95 * s, p.z);
    this.key.position.copy(this.key.target.position).add(V3(-1.7, 4.2, 3.6).multiplyScalar(s));
    const c = this.key.shadow.camera;
    if (c.userData.s !== s * wide) {
      c.userData.s = s * wide;
      Object.assign(c, { left: -1.5 * wide, right: 1.5 * wide, top: 1.6 * min(wide, 1.45), bottom: -1.5 * min(wide, 1.45), near: 0.5, far: 11 });
      c.updateProjectionMatrix();
    }
    this.rim.target.position.copy(this.key.target.position);
    this.rim.position.copy(this.rim.target.position).add(V3(2.6, 2.4, -3.4));
    if (!this.fixed) {
      const k = 1 - exp(-dt * 11);
      v.yaw += (v.tyaw - v.yaw) * k;
      v.pitch += (v.tpitch - v.pitch) * k;
      v.dist += (v.tdist - v.dist) * k;
      v.y += (v.ty - v.y) * k;
      v.x += (p.x * lerp(this.decor ? clamp(1.5 - this.cam.aspect, 0.25, 0.9) : 0.35, 1, this.state === "sleep" ? this.seat === "bed" ? 0.45 : 1 : 0) - v.x) * (1 - exp(-dt * 2.2));
      const d = v.dist * this.fit * (1 + 0.13 * (this.decor ? 0 : this.night || 0));
      this.cam.position.set(v.x + sin(v.yaw) * cos(v.pitch) * d, v.y + sin(v.pitch) * d, cos(v.yaw) * cos(v.pitch) * d);
      this.cam.lookAt(v.x, v.y, 0);
    }
  }
  // ย้ายผืนวาดเดิมไปไว้ในกล่องไหนก็ได้ เรียกซ้ำได้หลังหน้าจอถูกวาดใหม่ (ไม่ต้องโหลดโมเดลใหม่)
  // room: {floor: ตำแหน่งพื้นเป็นสัดส่วนจากบน, height: ความสูงตัวเป็นสัดส่วนของกล่อง} = โหมดห้องเล็ก กล้องตรึง ; ไม่ใส่ = หมุน/ซูมได้
  mount(el, { room = null, decor = false } = {}) {
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    if (this.canvas.parentElement !== el) el.append(this.canvas, this.layer);
    this.room = room;
    this.fixed = !!room;
    if (this.decor !== !!decor || !this.ready) this.setDecor(decor);
    this.canvas.style.touchAction = room ? "pan-y" : "none";
    this.ro?.disconnect();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(el);
    this.resize();
    this.last = 0;
    return this;
  }
  pause() {
    this.paused = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  resume() {
    this.paused = false;
    this.last = 0;
    this.wake();
  }
  // ---------- วาดเท่าที่จำเป็น ----------
  // เล่นด้วยอยู่ หรือมีใครเดินหรือบินอยู่ (มือถือ) 60 · อยู่เฉยๆ 30 · ไม่แตะแอปเกินนาที 20 · หลับ 15 · ผู้ใช้ไปทำงานในหน้าต่างอื่น = จัดท่าให้เรียบร้อยแล้วหยุดสนิท กลับมาหรือชี้เมาส์ผ่านจึงขยับต่อ
  pace(t) {
    const zoo = this.decor ? this.petAll() : [], go = zoo.some((p2) => p2.arc || p2.falling || p2.state === "walk"), lively = go || zoo.some((p2) => !/^(sleep|loaf|sit)$/.test(p2.state)), roam = this.arc || this.state === "walk" || go;
    const p = t - this.hot < 3e3 || !this.big && !this.slow && roam || this.held || this.falling || this.petAll().some((p2) => p2.held) || this.arr || this.pops?.length ? 60 : this.state === "sleep" && !lively ? 15 : t - this.seen > 6e4 ? 20 : 30;
    return this.fps ? min(this.fps, p) : p;
  }
  // หน้าต่างอื่นอยู่หน้า (เฉพาะคอม) · t - seen เผื่อชี้เมาส์ผ่านโดยไม่ได้คลิก
  away(t) {
    return this.big && !document.hasFocus() && t - this.seen > 3e3;
  }
  // หยุดตรงจังหวะที่ดูเป็นธรรมชาติ ไม่ค้างกลางก้าวหรือกลางกะพริบตา รอไม่เกิน 5 วินาที
  /* go = กำลังเดินไปทำอะไรสักอย่าง เช่นไปนั่งโต๊ะตอนเริ่มโฟกัส ปล่อยให้ถึงก่อน ไม่อย่างนั้นค้างกลางก้าว */
  settled(t) {
    this.awayAt ||= t;
    const w = t - this.awayAt;
    const go = w < 12e3 && (this.arc || this.state === "walk" && this.then);
    if (w > 4e3 && this.state === "walk" && !go) {
      this.target = null;
      this.enter("idle");
    }
    return w > 5e3 && !go || !(this.held || this.falling || this.arc || this.state === "walk" || this.blink > 0.05 || this.pops?.length || this.wants.size || this.want || this.roomBusy || this.petWait || this.petAll().some((p) => p.busy || p.state === "walk"));
  }
  wake() {
    if (this.on && !this.raf && !this.paused) {
      this.last = 0;
      this.raf = requestAnimationFrame(this.loop);
    }
  }
  resize() {
    const el = this.canvas.parentElement;
    if (!el || !el.clientWidth || !el.clientHeight) return;
    this.W = el.clientWidth;
    this.H = el.clientHeight;
    if (this.ready && this.H <= 260) this.thin(3);
    {
      const k = [this.W, this.H, this.dpr].join();
      if (k !== this.szk) {
        this.szk = k;
        this.renderer.setPixelRatio(this.dpr);
        this.renderer.setSize(this.W, this.H, false);
      }
    }
    this.cam.aspect = this.W / this.H;
    this.fit = max(1, 0.72 / this.cam.aspect);
    const T3 = Math.tan(this.cam.fov * PI / 360);
    let half, far = 0;
    if (this.room) {
      const vh = 2.08 / this.room.height * (this.decor && this.room3 && this.W < 520 ? this.room3.roomy : 1), d = vh / 2 / T3, y = (this.room.floor - 0.5) * vh;
      this.cam.position.set(0, y + (this.decor ? 0.1 : 0.05) * d, d);
      this.cam.lookAt(0, y, 0);
      half = vh * this.cam.aspect / 2;
      far = half * (1 + 1.75 / d) * 1.06;
    } else half = this.view.tdist * this.fit * T3 * this.cam.aspect;
    if (this.decor && this.room3) this.room3.layout(this.fixed ? clamp(half, 1.55, 2.45) : 2.45, this.fixed, far);
    const b = this.decor ? this.fixed ? clamp(half - 0.95, 0.35, 1.25) : 1.25 : clamp(half - 0.5, 0.12, 2.6);
    this.bound = [-b, b];
    if (!this.held) this.pos.x = clamp(this.pos.x, -b, b);
    this.cam.updateProjectionMatrix();
    if (this.ready && (this.sync || this.paused || !this.raf)) this.draw();
  }
  draw() {
    const S = this.renderer.shadowMap;
    S.autoUpdate = !(this.decor && this.ready && this.room3 && this.flat !== false);
    if (this.decor && this.ready && this.room3 && this.flat !== false) (this.layer3 ??= new RoomLayer(this)).draw();
    else {
      this.cam.layers.set(0);
      this.cam.layers.enable(1);
      this.renderer.render(this.scene, this.cam);
    }
  }
  start() {
    this.resize();
    this.place(1);
    this.scene.updateMatrixWorld(true);
    this.sync = false;
    this.last = 0;
    let n = 0;
    this.loop = (t) => {
      this.raf = 0;
      if (this.paused) return;
      if (this.away(t)) {
        if (this.settled(t)) {
          this.awayAt = 0;
          return;
        }
      } else this.awayAt = 0;
      this.raf = requestAnimationFrame(this.loop);
      if (document.hidden) {
        this.last = 0;
        return;
      }
      if (!this.last) {
        this.last = t;
        return;
      }
      const raw = t - this.last, fps = this.pace(t);
      if (raw < 1e3 / fps - 4) return;
      this.last = t;
      if (!this.canvas.isConnected) return;
      const dt = clamp(raw / 1e3, 1e-3, 0.1), k = Math.ceil(dt / 0.034);
      for (let i = 0; i < k; i++) this.step(dt / k);
      if (!this.warmed && (++n % 2 || this.wants.size || this.roomBusy)) this.warmStep();
      this.draw();
      this.tune(raw, fps);
    };
    if (!this.on) {
      this.on = true;
      const on = (t, n2, f) => {
        t.addEventListener(n2, f, { capture: true, passive: true });
        this.listeners.push([t, n2, f, true]);
      }, now = () => performance.now(), hot = () => {
        this.hot = this.seen = now();
        this.wake();
      };
      for (const e of ["pointerdown", "keydown", "focus"]) on(window, e, hot);
      for (const e of ["pointermove", "wheel"]) on(window, e, (e2) => {
        this.seen = now();
        if (e2.target === this.canvas && e2.type === "pointermove") this.hot = this.seen;
        this.wake();
      });
    }
    this.hot = this.seen = performance.now();
    this.wake();
  }
  // วัดเฟรมจริง ถ้าเครื่องเริ่มไม่ไหวค่อยลดความละเอียด ให้ลื่นไว้ก่อน
  thin(k) {
    if (this.thinK && this.thinK <= k) return;
    this.thinK = k;
    for (const [, f] of this.fuzz) f.geometry.setDrawRange(0, f.geometry.userData.per * k);
    this.thinWear(k);
    this.room3?.thin(k + 1);
    if (k < 4) for (const p of Object.values(this.petBox)) p.lite();
  }
  // ลดชั้นขนเมื่อจอเล็กหรือเครื่องช้า
  // ช้าจริง = ลดขนก่อน แล้วค่อยลดความคมทีละขั้น ไม่ต่ำกว่า 1.75 · ลดแล้วไม่เร็วขึ้น (เช่นโหมดประหยัดพลังงานจำกัด 30 ภาพ) = คืนความคม · ลื่นต่อเนื่องแล้วค่อยๆ คืนให้
  // เทียบกับจังหวะที่ตั้งใจวาด (fps) วาดช้าลงเพราะตั้งใจไม่นับว่าเครื่องช้า
  tune(ms, fps = 60) {
    if (!this.big && this.warmed && fps === 60 && ms < 1e3) {
      this.rm = lerp(this.rm ?? 17, ms, 0.06);
      if (this.rm > 26) this.slow = true;
    }
    if (ms > 250 || !this.warmed || this.fps) return;
    if (fps !== this.tuned) {
      this.tuned = fps;
      this.ft = [];
      if (this.tn) this.tn.was = 0;
    }
    ms *= fps / 60;
    this.ft.push(ms);
    if (this.ft.length < 75) return;
    const a = this.ft.sort((x, y) => x - y), m = a[37], T3 = this.tn ??= { ok: 0, wait: 12, hold: 0, was: 0 };
    this.ft = [];
    this.rate = fps * 1e3 / 60 / m;
    const low = min(1.75, this.dprCap), to = (d) => {
      this.dpr = d;
      this.resize();
      this.draw();
    };
    if (T3.was) {
      const w = T3.was;
      T3.was = 0;
      if (m > w * 0.9) {
        to(T3.from);
        T3.hold = 48;
        return;
      }
    }
    if (T3.hold > 0) {
      T3.hold--;
      return;
    }
    if (m > 20.5) {
      T3.ok = 0;
      if (!this.lite) {
        this.lite = true;
        this.thin(3);
        if (this.big) {
          this.key.shadow.mapSize.set(1024, 1024);
          this.key.shadow.map?.dispose();
          this.key.shadow.map = null;
        }
      } else if (this.dpr > low) {
        T3.was = m;
        T3.from = this.dpr;
        T3.wait = min(96, T3.wait * 2);
        to(max(low, this.dpr - 0.25));
      }
    } else if (this.dpr < this.dprCap && ++T3.ok >= T3.wait) {
      T3.ok = 0;
      to(min(this.dprCap, this.dpr + 0.25));
    }
  }
  shoot(...a) {
    shoot(this, ...a);
  }
  // ถ่ายฉากตอนรอเป็นแผ่นภาพ: ทีละเฟรมในจังหวะว่าง · go() คืน false = หยุดพักไว้ก่อน 'stop' = เลิก
  async film(name, { px = 288, n = 24, cols = 6, gap = 60, phones, go = () => true } = {}) {
    const cv2 = document.createElement("canvas");
    cv2.width = px * cols;
    cv2.height = px * Math.ceil(n / cols);
    const g = cv2.getContext("2d"), rest = (ms) => new Promise((r) => setTimeout(r, ms));
    g.imageSmoothingQuality = "high";
    for (let i = 0; i < n; ) {
      const a = go();
      if (a === "stop") return null;
      if (!a || !this.ready || this.arr || this.wants.size || this.roomBusy || this.pops?.length || min(this.canvas.width, this.canvas.height) < 200) {
        await rest(400);
        continue;
      }
      shoot(this, name, i / n, g, i % cols * px, Math.floor(i / cols) * px, px, phones);
      i++;
      await rest(gap);
    }
    return cv2;
  }
  dispose() {
    this.on = false;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.listeners.forEach(([t, n, f, o]) => t.removeEventListener(n, f, o));
    this.renderer.dispose();
  }
};
Object.defineProperties(Chibi.prototype, Object.getOwnPropertyDescriptors(petKit));
export {
  CATALOG,
  COLORS,
  Cat,
  Chibi,
  DEFAULT_OUTFIT,
  DEFAULT_PETS,
  DEFAULT_ROOM,
  GIFTS,
  HAIRS,
  LIFE,
  LIFE_NAMES,
  PETS,
  ROOM_CATALOG,
  ROOM_COLORS,
  Room,
  SCENES,
  SEASONS,
  SETS,
  THREE14 as THREE,
  TIMES,
  TRAITS,
  WEATHERS,
  floorTex,
  partsOf,
  seasonOf,
  tidy,
  tidyPets,
  viewTex,
  wallTex
};
