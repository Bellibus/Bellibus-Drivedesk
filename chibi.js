// src/chibi.js
import * as THREE5 from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoundedBoxGeometry as RoundedBoxGeometry3 } from "three/addons/geometries/RoundedBoxGeometry.js";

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
  const S = 64, N = FURN, c = S / N, d = new Uint8Array(S * S * S * 2), P = new Float32Array(N * N * N * 4);
  let sd = 7;
  const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < P.length; i++) P[i] = r();
  for (let z = 0, o = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++, o += 2) {
    const X = x / c, Y = y / c, Z = z / c, ix = Math.floor(X - 0.5), iy = Math.floor(Y - 0.5), iz = Math.floor(Z - 0.5);
    let b = 9, g = 0;
    for (let k = 0; k < 8; k++) {
      const a = ix + (k & 1), e = iy + (k >> 1 & 1), f = iz + (k >> 2), q = ((f + N) % N * N * N + (e + N) % N * N + (a + N) % N) * 4, u = a + 0.15 + P[q] * 0.7 - X, v = e + 0.15 + P[q + 1] * 0.7 - Y, w = f + 0.15 + P[q + 2] * 0.7 - Z, l = u * u + v * v + w * w;
      if (l < b) {
        b = l;
        g = P[q + 3];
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
    for (let q = 1; q < N; q++) arr.copyWithin(q * n * s, 0, n * s);
    o.setAttribute(k, new THREE.BufferAttribute(arr, s));
  }
  const sh = new Float32Array(n * N), id = new Uint32Array(ix.length * N);
  for (let q = 0; q < N; q++) {
    sh.fill((q + 1) / N, q * n, (q + 1) * n);
    for (let i = 0; i < ix.length; i++) id[q * ix.length + i] = ix[i] + q * n;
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
      for (let q = 0; q < n; q++) {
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
  start(T) {
    this.T = T;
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

// src/cat.js
import * as THREE2 from "three";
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
    const L = (q, u, l) => {
      p[u] = -sin(q) * a;
      p[l] = max(0, cos(q)) * a * 1.25;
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
var FACES = { groom: "lick", sleep: "closed", loaf: "half", pet: "happy", belly: "happy", stretch: "yawn", bat: "big", pounce: "big", held: "big", yawn: "yawn", knead: "happy" };
var HOLD = { stretch: 2.6, belly: 5, pounce: 0.8, land: 0.36, groom: 5, bat: 3, yawn: 2.4, knead: 5, tilt: 2.5 };
var Cat = class {
  constructor(host) {
    this.h = host;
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
    this.root = new THREE2.Group();
    this.body = new THREE2.Group();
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
    this.cv.width = 720;
    this.cv.height = 432;
    this.g = this.cv.getContext("2d");
    this.g.scale(1.5, 1.5);
    this.tex = new THREE2.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE2.SRGBColorSpace;
    this.tex.flipY = false;
    this.tex.anisotropy = 4;
    const U = this.U = { uTime: { value: 0 }, uWind: { value: V3(0, 0, 0) }, uCut: { value: 1 }, uFur: { value: furTex() } };
    const skin = new THREE2.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 });
    skin.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aBake; varying vec4 vBake;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBake=aBake;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vBake;").replace("#include <color_fragment>", `#include <color_fragment>
diffuseColor.rgb*=mix(vec3(.74,.82,.97),vec3(1.),vBake.r); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.68),vBake.g);`);
    };
    const fur = this.fur = new THREE2.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, depthWrite: true });
    fur.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aBake; attribute float aSh; varying vec4 vBake; varying vec3 vR; varying float vS; uniform float uTime; uniform vec3 uWind;").replace("#include <begin_vertex>", `#include <begin_vertex>
        vBake=aBake; vR=position; vS=aSh; float cl=.80+.20*sin(position.x*61.+sin(position.y*47.))*sin(position.y*53.+position.z*39.); float ln=.062*aBake.b*cl;
        vec3 comb=vec3(sign(position.x)*.10,-.80,-.42)+uWind*2.+vec3(.05*sin(uTime*1.7+position.y*14.),0.,.03*sin(uTime*1.3+position.x*11.)); transformed+=normalize(normal)*ln*aSh+comb*ln*aSh*aSh*.85;`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        varying vec4 vBake; varying vec3 vR; varying float vS; uniform float uCut; uniform highp sampler3D uFur;`).replace("#include <color_fragment>", `#include <color_fragment>
        if(vS>uCut||vBake.b<.03) discard; ${FUR_FRAG(168)} al*=mix(1.,smoothstep(.0,.42,abs(dot(normalize(vNormal),normalize(vViewPosition)))+.42*(1.-vS)),.85); if(al<.20) discard; diffuseColor.a=al;
        diffuseColor.rgb*=mix(vec3(.76,.84,.98),vec3(1.05),smoothstep(-.15,.85,vS)*(.55+.45*vBake.r)+.10*rn);`).replace("#include <opaque_fragment>", `{ float f=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.); outgoingLight+=vec3(.80,.90,1.)*f*.22*vS; }
#include <opaque_fragment>`);
    };
    const pink = new THREE2.MeshPhysicalMaterial({ color: "#ff9fa8", roughness: 0.35, clearcoat: 0.5 }), face = new THREE2.MeshPhysicalMaterial({ map: this.tex, transparent: true, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15, polygonOffset: true, polygonOffsetFactor: -2 }), wh = new THREE2.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 });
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
      const q = m.face.geometry.attributes.position, uv = new Float32Array(q.count * 2);
      for (let i = 0; i < q.count; i++) {
        uv[i * 2] = (q.getX(i) + 0.15) / 0.3;
        uv[i * 2 + 1] = 1 - (q.getY(i) - 0.375) / 0.18;
      }
      m.face.geometry.setAttribute("uv", new THREE2.BufferAttribute(uv, 2));
      m.face.renderOrder = 3;
    }
    this.furs = [];
    for (const k of ["body", "head"]) {
      const f = new THREE2.SkinnedMesh(shellGeo(m[k].geometry, this.shells[k]), fur);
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
  drawFace(e, b) {
    const k = e + Math.round(b * 7) + "|" + Math.round(this.ls[0] * 8) + Math.round(this.ls[1] * 8);
    if (k === this.fk) return;
    this.fk = k;
    const g = this.g;
    g.clearRect(0, 0, 480, 288);
    g.lineCap = g.lineJoin = "round";
    const X = (x) => (x + 0.15) * 1600, Y = (y2) => (0.555 - y2) * 1600, shut = e === "closed" || e === "happy" || e === "yawn" || e === "lick", big = e === "big";
    for (const s of [-1, 1]) {
      const x = X(s * 0.072), y2 = Y(0.487);
      g.save();
      g.translate(x, y2);
      const q = g.createRadialGradient(s * 34, 62, 4, s * 34, 62, 46);
      q.addColorStop(0, "rgba(255,150,160,.42)");
      q.addColorStop(1, "rgba(255,150,160,0)");
      g.fillStyle = q;
      g.fillRect(-80, 0, 170, 120);
      const cl = e === "half" ? max(b, 0.42) : b;
      if (shut || cl > 0.85) {
        const P2 = shut ? max(0.25, 1 - b) : 1;
        g.strokeStyle = "#5b5566";
        g.lineWidth = 7.5;
        g.beginPath();
        if (e === "happy") {
          g.moveTo(-32, 12);
          g.quadraticCurveTo(0, 12 - 46 * P2, 32, 12);
        } else {
          g.moveTo(-32, 0);
          g.quadraticCurveTo(0, 30 * P2, 32, 0);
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
      const R = big ? 45 : 42;
      g.fillStyle = "#4b4658";
      g.beginPath();
      g.ellipse(0, 0, R + 4.5, R + 6, 0, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(s * 38, -26);
      g.quadraticCurveTo(s * 48, -29, s * 53, -36);
      g.quadraticCurveTo(s * 53, -20, s * 45, -8);
      g.fill();
      g.save();
      g.beginPath();
      g.ellipse(0, 1, R, R, 0, 0, 7);
      g.clip();
      let r = g.createLinearGradient(0, -R, 0, R);
      r.addColorStop(0, "#1767ad");
      r.addColorStop(0.5, "#46a9f5");
      r.addColorStop(1, "#a6f0ff");
      g.fillStyle = r;
      g.fillRect(-60, -60, 120, 120);
      const lx = this.ls[0] * 7, ly = this.ls[1] * 6;
      for (let i = 0; i < 34; i++) {
        const a = i / 34 * 2 * PI, q2 = i % 3 * 4;
        g.strokeStyle = i & 1 ? "rgba(230,252,255,.30)" : "rgba(8,60,130,.20)";
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(lx + cos(a) * 20, ly + sin(a) * 24);
        g.lineTo(cos(a) * (33 + q2), sin(a) * (33 + q2));
        g.stroke();
      }
      r = g.createRadialGradient(0, 0, R * 0.72, 0, 0, R);
      r.addColorStop(0, "rgba(12,58,120,0)");
      r.addColorStop(1, "rgba(12,58,120,.75)");
      g.fillStyle = r;
      g.fillRect(-60, -60, 120, 120);
      g.strokeStyle = "rgba(255,255,255,.45)";
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(0, 0, R * 0.78, PI * 0.25, PI * 0.6);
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
      const u = g.createLinearGradient(0, -R, 0, 4);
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
        const h = -R - 6 + cl * 88;
        g.fillStyle = "#eef2fb";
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
    const y = Y(0.433), P = max(0.15, 1 - b);
    g.fillStyle = "rgba(150,130,150,.55)";
    for (const s of [-1, 1]) for (const [a, c] of [[36, 6], [47, 13], [38, 19]]) {
      g.beginPath();
      g.arc(240 + s * a, y + c, 1.9, 0, 7);
      g.fill();
    }
    if (e === "yawn") {
      g.fillStyle = "#9c4456";
      g.beginPath();
      g.ellipse(240, y + 6 + 17 * P, 17, 19 * P, 0, 0, 7);
      g.fill();
      g.fillStyle = "#f58a9c";
      g.beginPath();
      g.ellipse(240, y + 8 + 27 * P, 11, 9 * P, 0, 0, 7);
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
    g.strokeStyle = "#8a5b66";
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
    this.state = n;
    this.st = 0;
    this.hold = HOLD[n] ?? rand(4, 8);
    this.bl.start({ land: 0.1, pounce: 0.14, held: 0.2, walk: 0.3, belly: 0.6, sleep: 0.8, loaf: 0.6 }[n] ?? 0.45);
    if (n !== "walk") this.target = null;
    this.z = 0.8;
  }
  walkTo(x, z, then, run = false) {
    this.enter("walk");
    this.target = { x, z };
    this.then = then;
    this.run = run;
  }
  free() {
    if (this.busy) {
      this.busy = null;
      this.then = null;
      if (this.state !== "held" && !this.falling) this.enter("sit");
      this.hold = rand(1, 3);
    }
  }
  spot() {
    const h = this.h;
    for (let i = 0; i < 12; i++) {
      const x = rand(h.bound[0] - 0.15, h.bound[1] + 0.15), z = rand(...h.zr) + 0.1;
      if (hypot(x - h.pos.x, z - h.pos.z) > 0.75) return [x, z];
    }
    return [h.pos.x > 0 ? h.bound[0] : h.bound[1], 0.4];
  }
  next() {
    if (this.then) {
      const f = this.then;
      this.then = null;
      return f();
    }
    if (this.busy) return this.busy.loop?.();
    if (!this.h.auto) {
      if (this.state !== "sleep" && this.state !== "loaf") this.enter("sit");
      return;
    }
    if (this.state === "sleep") return this.enter("stretch");
    const r = Math.random();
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
    this.h.emitAt(this.head(), "cat", 4);
    if (!this.busy && this.state !== "walk") this.enter(this.state === "sleep" ? "yawn" : pick(["belly", "pet", "knead", "tilt"]));
    this.h.onMeow?.();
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
      const dx = this.target.x - ps.x, dz = this.target.z - ps.z, d = hypot(dx, dz), v = (this.run ? 1.7 : 0.52) * ss(0, 0.3, this.st) * (0.35 + 0.65 * min(1, d / 0.25));
      this.tyaw = atan2(dx, dz);
      const k = max(0, cos(wrap(this.tyaw - this.yaw)));
      ps.x += dx / (d || 1) * v * dt * k;
      ps.z += dz / (d || 1) * v * dt * k;
      this.phase += v * dt * k * 2 * PI / (this.run ? 0.62 : 0.34);
      if (d < 0.035) {
        this.target = null;
        this.next();
      }
    } else {
      ps.y += (0 - ps.y) * min(1, dt * 16);
      if (this.st > this.hold) this.next();
    }
    if (!this.busy && !this.held && h.state !== "held") {
      const dx = ps.x - h.pos.x, dz = ps.z - h.pos.z, lie = h.state === "sleep", d = hypot(dx / (lie ? 2.1 : 1), dz), R = 0.62;
      if (d < R) {
        const a = (R - d) * min(1, dt * 5);
        ps.x += (dx / (d || 1) || 0.1) * a;
        ps.z += (dz / (d || 1) || 1) * a;
      }
    }
    ps.x = clamp(ps.x, h.bound[0] - 0.45, h.bound[1] + 0.45);
    ps.z = clamp(ps.z, h.zr[0] - 0.1, h.zr[1] + 0.4);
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
    const L = this.lookAt, tl = [0, 0];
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
      const w2 = this.mood || FACES[this.state] || (this.state === "sit" && this.st > 2 && sin(h.time * 0.5) > 0.55 ? "half" : "open"), T = this.ft ??= { e: w2, t: 1 };
      if (w2 !== T.e && T.t >= 1) {
        T.t = 0;
        T.s = false;
      }
      T.t = min(1, T.t + dt / 0.26);
      if (T.t > 0.4 && !T.s) {
        T.e = w2;
        T.s = true;
      }
      this.drawFace(T.e, max(this.blink, T.t < 0.4 ? T.t / 0.4 : 1 - ss(0.4, 1, T.t)));
    }
  }
  pose(dt) {
    const p = { ...REST };
    POSES[this.state](this.st, p, this);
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
      const T = this.U.uTime.value, f = (k) => {
        const q = (T * 0.37 + k) % 1;
        return q < 0.1 ? sin(q / 0.1 * PI * 3) * 0.22 : 0;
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
  lite() {
    this.U.uCut.value = 1;
    for (const f of this.furs) f.geometry.setDrawRange(0, f.geometry.userData.per * 6);
  }
};

// src/room.js
import * as THREE3 from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
var C = { floor: "#a9cdf5", white: "#fbfdff", cream: "#fff6e6", wood: "#f3e4cc", sky: "#7dbdfc", sky2: "#b9dcff", cyan: "#8df3ff", navy: "#33588a", leaf: "#8ccf9c", leaf2: "#b2e2b4", leaf3: "#68b58a", pink: "#ffc4d0", yel: "#ffe29a" };
var Kit = class {
  // รวมชิ้นที่ใช้วัสดุเดียวกันเป็นเมชเดียว วาดน้อยครั้ง
  constructor() {
    this.l = {};
  }
  add(k, g, c, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    g = g.index ? g.toNonIndexed() : g.clone();
    for (const a2 of Object.keys(g.attributes)) if (a2 !== "position" && a2 !== "normal") g.deleteAttribute(a2);
    g.applyMatrix4(new THREE3.Matrix4().compose(V3(...p), new THREE3.Quaternion().setFromEuler(new THREE3.Euler(...r)), typeof s === "number" ? V3(s, s, s) : V3(...s)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3), P = g.attributes.position, N = g.attributes.normal, q = new THREE3.Color(), f = typeof c === "function" ? c : null;
    if (!f) q.set(c);
    for (let i = 0; i < n; i++) {
      if (f) f(q, P.getX(i), P.getY(i), P.getZ(i), N.getY(i));
      q.toArray(a, i * 3);
    }
    g.setAttribute("color", new THREE3.BufferAttribute(a, 3));
    (this.l[k] ??= []).push(g);
    return this;
  }
  into(o, mats) {
    for (const k in this.l) {
      let g = mergeGeometries(this.l[k]);
      if (k === "fuzz") {
        g = mergeVertices(g, 1e-4);
        g.setAttribute("aBake", new THREE3.BufferAttribute(new Float32Array(g.attributes.position.count * 4).fill(1), 4));
        const f = new THREE3.Mesh(shellGeo(g, 6), mats.fur);
        f.receiveShadow = true;
        f.renderOrder = 1;
        o.add(f);
      }
      const m = new THREE3.Mesh(g, mats[k === "fuzz" ? "matte" : k]);
      m.castShadow = k !== "glow";
      m.receiveShadow = k !== "glow";
      o.add(m);
    }
    return o;
  }
};
var box = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, w * h * d < 2e-4 ? 1 : 4, min(r, w / 2.01, h / 2.01, d / 2.01));
var sph = (r, n = r < 0.07 ? 12 : 22) => new THREE3.SphereGeometry(r, n, n * 0.7 | 0);
var lathe = (p, n = 40) => new THREE3.LatheGeometry(new THREE3.SplineCurve(p.map((q) => new THREE3.Vector2(...q))).getPoints(28), n);
var cap = (r, l) => new THREE3.CapsuleGeometry(r, l, 6, 18);
var tube = (p, r, n = 40) => new THREE3.TubeGeometry(new THREE3.CatmullRomCurve3(p.map((q) => V3(...q))), n, r, r < 0.012 ? 6 : 12);
var tone = (a, b, y0, y1) => {
  const A = new THREE3.Color(a), B = new THREE3.Color(b);
  return (q, x, y) => q.copy(A).lerp(B, ss(y0, y1, y));
};
function leaf(L, W, bend2 = 0.5) {
  const n = 12, m = 6, g = new THREE3.BufferGeometry(), v = [], ix = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, y = L * (s - bend2 * bend2 * s ** 3 / 6), z = L * bend2 * s * s / 2, w = W * Math.pow(max(0, sin(PI * Math.pow(s, 0.82))), 0.58);
    for (let j = 0; j <= m; j++) {
      const u = j / m * 2 - 1, e = abs(u);
      v.push(u * w, y + e * e * W * 0.1, z - (1 - e * e) * W * 0.1 * sin(PI * s) + e * e * W * 0.16);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = i * (m + 1) + j;
    ix.push(a, a + 1, a + m + 2, a, a + m + 2, a + m + 1);
  }
  g.setAttribute("position", new THREE3.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
function star(R, d) {
  const s = new THREE3.Shape(), P = [];
  for (let i = 0; i < 10; i++) {
    const a = i * PI / 5, r = i % 2 ? R * 0.6 : R;
    P.push([sin(a) * r, cos(a) * r]);
  }
  for (let i = 0; i < 10; i++) {
    const a = P[i], b = P[(i + 1) % 10], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    i ? s.quadraticCurveTo(a[0], a[1], m[0], m[1]) : s.moveTo(m[0], m[1]);
  }
  s.quadraticCurveTo(P[0][0], P[0][1], (P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2);
  const g = new THREE3.ExtrudeGeometry(s, { depth: d * 0.1, bevelEnabled: true, bevelSize: d * 0.5, bevelThickness: d * 0.5, bevelSegments: 8, curveSegments: 10 });
  g.translate(0, 0, -d * 0.05);
  return g;
}
var Room = class {
  constructor(lights) {
    const g = this.g = new THREE3.Group(), std = (o) => new THREE3.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.85, sheen: 0.5, sheenRoughness: 0.6, sheenColor: "#ffffff", ...o });
    const M = this.M = { matte: std({}), gloss: std({ roughness: 0.5, clearcoat: 0.18, clearcoatRoughness: 0.5 }), leaf: std({ roughness: 0.7, side: 2 }), glow: new THREE3.MeshBasicMaterial({ vertexColors: true }), curtain: std({ side: 2, transparent: true, opacity: 0.8 }) };
    M.fur = new THREE3.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, depthWrite: true });
    M.fur.onBeforeCompile = (s) => {
      s.uniforms.uFur = { value: furTex() };
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aSh; varying float vS; varying vec3 vR;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvS=aSh; vR=position; float ln=.052*(.75+.25*sin(position.x*23.+sin(position.y*19.))*sin(position.z*27.+position.y*9.)); transformed+=normalize(normal)*ln*aSh+vec3(.10,-.45,.06)*ln*aSh*aSh;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vS; varying vec3 vR; uniform highp sampler3D uFur;").replace("#include <color_fragment>", `#include <color_fragment>
${FUR_FRAG(70)} if(al<.2) discard; diffuseColor.a=al; diffuseColor.rgb*=mix(vec3(.80,.88,.97),vec3(1.05),smoothstep(-.1,.85,vS)+.12*(rn-.5));`);
    };
    this.floor = new THREE3.Group();
    new Kit().add("matte", box(5, 0.3, 3.5, 0.14), C.floor, [0, -0.15, 0.1]).into(this.floor, M);
    g.add(this.floor);
    this.wall = new THREE3.Group();
    const zb = -1.6, wx = -0.4, ww = 1.36, sill = 1.02, spring = 1.72, R = ww / 2, zf = zb + 0.11;
    this.wallMain = new Kit().add("matte", new RoundedBoxGeometry(5, 3.6, 0.2, 8, 0.099).translate(0, 0, 0), tone("#eef7ff", "#8cc3fb", -1.7, 1.7), [0, 1.62, zb]).into(new THREE3.Group(), M);
    {
      const m = this.wallMain.children[0].geometry, P2 = m.attributes.position, A = new THREE3.Color("#f1f8ff"), B = new THREE3.Color("#8ec5fc"), q2 = new THREE3.Color(), c2 = m.attributes.color;
      for (let i = 0; i < P2.count; i++) {
        q2.copy(A).lerp(B, ss(0.2, 3.2, P2.getY(i))).toArray(c2.array, i * 3);
      }
    }
    this.wall.add(this.wallMain);
    const k = new Kit(), puff = (x, y, s, c2 = "#ffffff") => {
      for (const [a, b, r2] of [[-0.3, -0.02, 0.17], [-0.1, 0.07, 0.24], [0.15, 0.04, 0.21], [0.34, -0.04, 0.14], [0.02, -0.07, 0.22]]) k.add("matte", sph(r2 * s, 20), c2, [x + a * s, y + b * s, zf], [0, 0, 0], [1, 1, 0.34]);
    };
    puff(-1.78, 2.72, 0.85);
    puff(2.02, 2.86, 0.95);
    puff(0.72, 2.98, 0.62);
    for (let i = 0; i < 15; i++) {
      const x = -2.45 + i * 0.35, r2 = 0.24 + i * 7 % 5 * 0.035;
      k.add("matte", sph(r2, 20), tone("#ffffff", "#f3f9ff", 0, 0.5), [x, 0.02 + i % 2 * 0.06, zf + 0.02], [0, 0, 0], [1.15, 1, 0.42]);
    }
    const fr = 0.062;
    k.add("gloss", new THREE3.TorusGeometry(R + fr * 0.6, fr, 14, 48, PI), C.white, [wx, spring, zf]);
    for (const s of [-1, 1]) k.add("gloss", cap(fr, spring - sill), C.white, [wx + s * (R + fr * 0.6), (spring + sill) / 2, zf]);
    k.add("gloss", box(ww + 0.42, 0.12, 0.3, 0.058), C.white, [wx, sill - 0.07, zf + 0.09]);
    for (const s of [-1, 1]) {
      const cu = new THREE3.PlaneGeometry(0.4, 1.72, 60, 20), P2 = cu.attributes.position;
      for (let i = 0; i < P2.count; i++) {
        const x = P2.getX(i), y = P2.getY(i), pinch = 1 - 0.42 * Math.exp(-(((y + 0.22) / 0.3) ** 2));
        P2.setXYZ(i, (x - s * 0.16) * pinch + s * 0.16, y, sin(x * 44 + y * 0.8) * 0.034 * pinch + 0.02);
      }
      cu.computeVertexNormals();
      k.add("curtain", cu, "#ffffff", [wx + s * (R + 0.1), 1.72, zf + 0.1]);
      k.add("matte", sph(0.05), C.sky2, [wx + s * (R + 0.2), 1.5, zf + 0.16], [0, 0, 0], [1.5, 0.8, 0.9]);
    }
    k.add("gloss", tube([[wx - R - 0.36, 2.6, zf + 0.11], [wx + R + 0.36, 2.6, zf + 0.11]], 0.03), C.cream);
    for (const s of [-1, 1]) k.add("gloss", sph(0.062), C.cream, [wx + s * (R + 0.38), 2.6, zf + 0.11]);
    const sx = 1.42, sy = 2.02, sz = zf + 0.15;
    k.add("gloss", box(1.34, 0.095, 0.32, 0.046), C.wood, [sx, sy, sz]);
    let bx = sx - 0.6;
    for (const [t, h, c2] of [[0.085, 0.27, C.sky], [0.075, 0.23, C.white], [0.09, 0.29, "#a9c8f8"], [0.075, 0.24, C.pink], [0.08, 0.26, C.yel]]) {
      k.add("matte", box(t, h, 0.19, 0.026), c2, [bx + t / 2, sy + 0.048 + h / 2, sz]);
      bx += t + 6e-3;
    }
    k.add("matte", star(0.135, 0.11), "#9bcdfd", [sx + 0.06, sy + 0.2, sz + 0.02], [0, 0, 0.06]);
    k.add("gloss", lathe([[0, 0], [0.07, 0], [0.115, 0.05], [0.115, 0.12], [0.092, 0.15], [0.08, 0.13], [0, 0.12]]), C.white, [sx + 0.46, sy + 0.045, sz]);
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4, r2 = 0.02 + 0.05 * (i * 7 % 10 / 10);
      k.add("leaf", leaf(0.12, 0.048, 0.9), i % 3 ? C.leaf2 : C.leaf, [sx + 0.46 + sin(a) * r2, sy + 0.17, sz + cos(a) * r2], [0.5 + i % 4 * 0.28, a, 0, "YXZ"]);
    }
    for (const [dx, len, ph] of [[-0.07, 0.52, 0], [0.03, 0.74, 1.5], [0.1, 0.42, 3]]) {
      const pt = (q2) => [sx + 0.46 + dx * (1 + q2 * 0.8) + sin(q2 * 7 + ph) * 0.035, sy + 0.16 - q2 * q2 * len - q2 * 0.02, sz + 0.12 + 0.07 * sin(min(1, q2 * 3) * PI / 2)];
      k.add("leaf", tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(pt), 8e-3, 24), C.leaf3);
      for (let i = 1; i < 9; i++) k.add("leaf", leaf(0.098, 0.044, 0.5), i % 2 ? C.leaf2 : C.leaf, pt(i / 8), [2.2, (i % 2 ? 1 : -1) * 0.9 + ph * 0.1, 0, "YXZ"]);
    }
    {
      const e = new Kit();
      for (const s of [-1, 1]) {
        for (let i = 0; i < 14; i++) {
          const r2 = 0.24 + i * 7 % 5 * 0.035;
          e.add("matte", sph(r2, 16), tone("#ffffff", "#f3f9ff", 0, 0.5), [s * (2.72 + i * 0.35), 0.02 + i % 2 * 0.06, zf + 0.02], [0, 0, 0], [1.15, 1, 0.42]);
        }
        for (const [x, y, z] of [[3.35, 2.25, 0.8], [4.7, 2.72, 1], [6.2, 2.3, 0.85]]) for (const [a, b, r2] of [[-0.3, -0.02, 0.17], [-0.1, 0.07, 0.24], [0.15, 0.04, 0.21], [0.34, -0.04, 0.14], [0.02, -0.07, 0.22]]) e.add("matte", sph(r2 * z, 16), "#ffffff", [s * x + a * z, y + (s > 0 ? 0.12 : 0) + b * z, zf], [0, 0, 0], [1, 1, 0.34]);
      }
      this.side = e.into(new THREE3.Group(), M);
      this.side.visible = false;
      this.wall.add(this.side);
    }
    k.into(this.wall, M);
    const st = this.decal((g2) => {
      g2.strokeStyle = "#33588a";
      g2.lineWidth = 7;
      g2.lineCap = "round";
      for (const s of [-1, 1]) {
        g2.beginPath();
        g2.arc(64 + s * 24, 54, 9, 0.15 * PI, 0.85 * PI);
        g2.stroke();
        g2.fillStyle = "rgba(255,150,170,.6)";
        g2.beginPath();
        g2.ellipse(64 + s * 40, 72, 9, 6, 0, 0, 7);
        g2.fill();
      }
      g2.beginPath();
      g2.arc(64, 64, 9, 0.15 * PI, 0.85 * PI);
      g2.stroke();
    }, 0.17);
    st.position.set(sx + 0.06, sy + 0.19, sz + 0.083);
    this.wall.add(st);
    const glass = new THREE3.Shape();
    glass.moveTo(-R, sill - spring);
    glass.lineTo(-R, 0);
    glass.absarc(0, 0, R, PI, 0, true);
    glass.lineTo(R, sill - spring);
    const gg = new THREE3.ShapeGeometry(glass, 48), P = gg.attributes.position, uv = gg.attributes.uv, H = R + spring - sill;
    for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) + R) / ww, (P.getY(i) - (sill - spring)) / H);
    this.day = new THREE3.Mesh(gg, new THREE3.MeshBasicMaterial({ map: this.sky(false) }));
    this.nite = new THREE3.Mesh(gg, new THREE3.MeshBasicMaterial({ map: this.sky(true), transparent: true, opacity: 0 }));
    this.day.position.set(wx, spring, zf - 3e-3);
    this.nite.position.set(wx, spring, zf);
    this.wall.add(this.day, this.nite);
    g.add(this.wall);
    const r = new Kit();
    for (const [x, z, a, b] of [[0, 0.3, 1.02, 0.66], [-0.72, 0.34, 0.52, 0.44], [0.72, 0.3, 0.54, 0.46], [-0.36, 0.66, 0.5, 0.34], [0.38, 0.68, 0.52, 0.34], [-0.34, -0.06, 0.52, 0.34], [0.36, -0.08, 0.5, 0.34]]) r.add("fuzz", sph(1, 22), "#eaf1fb", [x, -5e-3, z], [0, 0, 0], [a, 0.04, b]);
    this.rug = r.into(new THREE3.Group(), M);
    this.rug.children.forEach((o) => o.castShadow = false);
    g.add(this.rug);
    const L = this.left = new THREE3.Group(), l = new Kit(), daisy = (K, x, y, z, s, ry = 0, rx = -0.3) => {
      const Q = new THREE3.Quaternion().setFromEuler(new THREE3.Euler(rx, ry, 0, "YXZ")), at = (a, b, c2) => {
        const v = V3(a, b, c2).multiplyScalar(s).applyQuaternion(Q);
        return [x + v.x, y + v.y, z + v.z];
      };
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * 2 * PI;
        K.add("matte", sph(0.036 * s, 10), "#ffffff", at(sin(a) * 0.05, cos(a) * 0.05, 0), [rx, ry, 0, "YXZ"], [1, 1, 0.55]);
      }
      K.add("matte", sph(0.03 * s, 16), "#ffd76b", at(0, 0, 0.016));
    };
    const bush = (K, x, z, s) => {
      for (const [a, b, c2, q2] of [[0, 0.16, 0, 0.24], [-0.22, 0.11, 0.03, 0.18], [0.22, 0.1, 0.02, 0.17], [0.06, 0.27, -0.05, 0.17], [-0.1, 0.09, 0.15, 0.15], [0.13, 0.08, 0.15, 0.14]]) K.add("fuzz", sph(q2 * s, 14), tone("#83c99a", "#c3ebbd", 0, 0.42 * s), [x + a * s, b * s, z + c2 * s]);
    };
    l.add("gloss", lathe([[0, 0], [0.16, 0], [0.26, 0.08], [0.3, 0.22], [0.27, 0.36], [0.235, 0.42], [0.205, 0.41], [0.2, 0.36], [0, 0.35]]), tone("#ffffff", "#cfe6ff", 0.3, 0), [0.34, 0, -0.92]);
    l.add("matte", sph(0.2), "#a98b78", [0.34, 0.33, -0.92], [0, 0, 0], [1, 0.25, 1]);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.399 + 0.4, h = 0.3 + i * 5 % 13 / 13 * 0.8, o = 0.11 + i * 3 % 5 * 0.04, tx = 0.34 + sin(a) * o, tz = -0.92 + cos(a) * o * 0.8;
      l.add("leaf", tube([[0.34 + sin(a) * 0.04, 0.34, -0.92 + cos(a) * 0.04], [0.34 + sin(a) * o * 0.45, 0.34 + h * 0.55, -0.92 + cos(a) * o * 0.4], [tx, 0.34 + h, tz]], 0.015, 20), C.leaf3);
      l.add("leaf", leaf(0.34 + i % 3 * 0.05, 0.15, 1), tone([C.leaf, C.leaf3, C.leaf][i % 3], [C.leaf2, C.leaf, "#cdeec4"][i % 3], 0.5, 1.7), [tx, 0.34 + h, tz], [0.72, a, 0, "YXZ"]);
    }
    bush(l, 0.86, -1.02, 0.95);
    bush(l, -0.22, -1.14, 0.85);
    daisy(l, 0.8, 0.3, -0.76, 1, 0.1);
    daisy(l, 1.02, 0.2, -0.8, 0.8, 0.3);
    daisy(l, 0.66, 0.16, -0.74, 0.75, -0.2);
    l.add("gloss", lathe([[0, 0], [0.15, 0], [0.18, 0.035], [0.15, 0.08], [0.075, 0.13], [0.052, 0.32], [0.05, 0.95], [0.062, 1.22], [0, 1.24]]), C.white, [-0.2, 0, -0.7]);
    for (const [a, b, rr] of [[0, 0, 0.1]]) for (let i = 0; i < 10; i++) {
      const t = i / 10 * 2 * PI;
      l.add("fuzz", sph(0.125, 12), "#ffffff", [0.12 + sin(t) * 0.3, 0.105, 0.62 + cos(t) * 0.25], [0, 0, 0], [1.15, 0.95, 1.05]);
    }
    l.add("matte", sph(0.29), "#cfe6ff", [0.12, 0.055, 0.62], [0, 0, 0], [1, 0.24, 0.85]);
    l.into(L, M);
    this.shade = new THREE3.MeshPhysicalMaterial({ color: "#fff3da", emissive: "#ffc877", emissiveIntensity: 0.25, roughness: 0.8, sheen: 0.5 });
    const sh = new THREE3.Mesh(lathe([[0, 0.02], [0.2, 0], [0.305, 0.015], [0.335, 0.07], [0.31, 0.18], [0.22, 0.29], [0.11, 0.345], [0, 0.36]]), this.shade);
    sh.position.set(-0.2, 1.16, -0.7);
    sh.castShadow = true;
    L.add(sh);
    this.lamp = lights[0];
    this.lampA = new THREE3.Object3D();
    this.lampA.position.set(-0.02, 1.12, -0.36);
    L.add(this.lampA);
    this.halo = this.glowSprite("#ffd99a", 1.7);
    this.halo.position.set(-0.2, 1.3, -0.6);
    L.add(this.halo);
    g.add(L);
    const D = this.desk = new THREE3.Group(), d = new Kit(), T = 0.86;
    d.add("gloss", box(0.68, 0.1, 1.16, 0.048), C.wood, [0.02, T - 0.025, 0]);
    for (const [x, z] of [[-0.22, -0.44], [0.26, -0.44], [-0.22, 0.44], [0.26, 0.44]]) d.add("gloss", cap(0.045, T - 0.16), C.white, [x, (T - 0.07) / 2, z]);
    d.add("gloss", box(0.11, 0.56, 0.88, 0.052), C.white, [0.19, T + 0.42, 0]);
    d.add("gloss", cap(0.042, 0.12), C.white, [0.22, T + 0.1, 0]);
    d.add("gloss", sph(0.15), C.white, [0.2, T + 0.025, 0], [0, 0, 0], [0.75, 0.18, 1.1]);
    d.add("gloss", box(0.18, 0.04, 0.46, 0.019), C.sky2, [-0.15, T + 0.044, 0]);
    for (let a = 0; a < 3; a++) for (let b = 0; b < 9; b++) d.add("gloss", box(0.038, 0.026, 0.038, 0.012), a === 2 && b === 0 ? C.pink : (a * 9 + b) % 7 === 3 ? C.yel : C.white, [-0.105 - a * 0.046, T + 0.07, -0.186 + b * 0.0465]);
    d.add("gloss", sph(0.044), C.white, [-0.15, T + 0.046, 0.34], [0, 0, 0], [1.3, 0.75, 0.95]);
    d.add("gloss", lathe([[0, 0], [0.04, 0], [0.056, 0.03], [0.056, 0.095], [0.046, 0.105], [0.042, 0.09], [0, 0.03]]), C.pink, [-0.06, T + 0.027, -0.4]);
    d.add("gloss", new THREE3.TorusGeometry(0.028, 0.012, 14, 28), C.pink, [-0.06, T + 0.08, -0.462], [0, PI / 2, 0]);
    d.add("gloss", lathe([[0, 0], [0.05, 0], [0.075, 0.04], [0.07, 0.085], [0.055, 0.085], [0, 0.075]]), C.white, [0.14, T + 0.027, -0.48]);
    d.add("fuzz", sph(0.062, 20), tone("#83c99a", "#c3ebbd", T + 0.08, T + 0.2), [0.14, T + 0.15, -0.48]);
    daisy(d, 0.1, T + 0.215, -0.445, 0.6, -0.6);
    d.add("gloss", box(0.42, 0.56, 0.28, 0.095), C.white, [0.07, 0.3, 0.34]);
    for (const y of [0.2, 0.41]) {
      d.add("matte", sph(0.085), "#d5e9ff", [-0.138, y, 0.34], [0, 0, 0], [0.16, 1, 1]);
      d.add("glow", new THREE3.TorusGeometry(0.066, 0.013, 14, 48), C.cyan, [-0.152, y, 0.34], [0, PI / 2, 0]);
    }
    this.stool = V3(-0.76, 0.47, 0);
    d.add("fuzz", sph(0.29, 24), "#d6eaff", [-0.76, 0.2, 0], [0, 0, 0], [1, 0.7, 1]);
    d.add("fuzz", sph(0.25, 20), "#e6f2ff", [-0.76, 0.33, 0], [0, 0, 0], [1, 0.52, 1]);
    d.into(D, M);
    this.cv = document.createElement("canvas");
    this.cv.width = 384;
    this.cv.height = 224;
    this.x = this.cv.getContext("2d");
    this.tx = new THREE3.CanvasTexture(this.cv);
    this.tx.colorSpace = THREE3.SRGBColorSpace;
    const sc = new THREE3.Mesh(new THREE3.PlaneGeometry(0.78, 0.46), new THREE3.MeshBasicMaterial({ map: this.tx, transparent: true }));
    sc.position.set(0.133, T + 0.42, 0);
    sc.rotation.y = -PI / 2;
    D.add(sc);
    this.sg = lights[1];
    this.sgA = new THREE3.Object3D();
    this.sgA.position.set(-0.12, T + 0.42, 0);
    D.add(this.sgA);
    D.rotation.y = 0.16;
    g.add(D);
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const q = c.getContext("2d"), im = q.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const u = x / 127 * 2 - 1, v = y / 127, i = (y * 128 + x) * 4;
      im.data[i] = 255;
      im.data[i + 1] = 250;
      im.data[i + 2] = 232;
      im.data[i + 3] = 255 * (1 - ss(0.35, 1, abs(u))) * ss(0, 0.22, v) * (1 - ss(0.35, 1, v)) * 0.62;
    }
    q.putImageData(im, 0, 0);
    const bt = new THREE3.CanvasTexture(c);
    this.beam = new THREE3.Mesh(new THREE3.PlaneGeometry(1.7, 2.3), new THREE3.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, blending: THREE3.AdditiveBlending, opacity: 0.5 }));
    this.beam.position.set(0.12, 1.02, -0.5);
    this.beam.rotation.set(-0.72, 0.1, 0.2);
    this.beam.renderOrder = 4;
    g.add(this.beam);
    const N = 26, pa = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) pa.set([i * 0.618 % 1 * 4.2 - 2.1, i * 0.377 % 1 * 2.4 + 0.2, i * 0.713 % 1 * 1.6 - 1], i * 3);
    this.p0 = pa.slice();
    this.dust = new THREE3.Points(new THREE3.BufferGeometry().setAttribute("position", new THREE3.BufferAttribute(pa, 3)), new THREE3.PointsMaterial({ map: this.dot(), size: 0.06, transparent: true, depthWrite: false, blending: THREE3.AdditiveBlending, color: "#fff8e4", opacity: 0.75 }));
    this.dust.frustumCulled = false;
    this.dust.renderOrder = 4;
    g.add(this.dust);
    const bm = new THREE3.MeshBasicMaterial({ map: this.dot("90,135,200", 0.42), transparent: true, depthWrite: false }), blob = (p, x, z, a, b) => {
      const m = new THREE3.Mesh(new THREE3.PlaneGeometry(a, b), bm);
      m.rotation.x = -PI / 2;
      m.position.set(x, 3e-3, z);
      p.add(m);
    };
    blob(L, 0.34, -0.92, 1, 0.9);
    blob(L, -0.2, -0.7, 0.65, 0.55);
    blob(L, 0.12, 0.62, 1.15, 1);
    blob(L, 0.86, -1, 1.1, 0.8);
    blob(D, 0.06, 0.34, 0.85, 0.65);
    blob(D, -0.76, 0, 0.85, 0.85);
    blob(D, 0.05, -0.1, 1.1, 1.5);
    this.screen(0, false);
    this.layout(2.45, false);
  }
  thin(k) {
    this.g.traverse((o) => {
      const p = o.geometry?.userData.per;
      if (p) o.geometry.setDrawRange(0, p * k);
    });
  }
  dot(rgb = "255,255,255", a = 1) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const q = c.getContext("2d"), r = q.createRadialGradient(32, 32, 1, 32, 32, 32);
    r.addColorStop(0, `rgba(${rgb},${a})`);
    r.addColorStop(0.4, `rgba(${rgb},${a * 0.42})`);
    r.addColorStop(1, `rgba(${rgb},0)`);
    q.fillStyle = r;
    q.fillRect(0, 0, 64, 64);
    return new THREE3.CanvasTexture(c);
  }
  glowSprite(c, s) {
    const m = new THREE3.Sprite(new THREE3.SpriteMaterial({ map: this.dot(), color: c, transparent: true, depthWrite: false, blending: THREE3.AdditiveBlending, opacity: 0 }));
    m.scale.setScalar(s);
    m.renderOrder = 4;
    return m;
  }
  decal(f, s) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    f(c.getContext("2d"));
    const t = new THREE3.CanvasTexture(c);
    t.colorSpace = THREE3.SRGBColorSpace;
    return new THREE3.Mesh(new THREE3.PlaneGeometry(s, s), new THREE3.MeshBasicMaterial({ map: t, transparent: true }));
  }
  sky(n) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 520;
    const g = c.getContext("2d"), q = g.createLinearGradient(0, 0, 0, 520);
    (n ? ["#1d3f7a", "#4677b8", "#a9c8ee"] : ["#7fc0ff", "#bfe1ff", "#f4faff"]).forEach((x, i) => q.addColorStop(i / 2, x));
    g.fillStyle = q;
    g.fillRect(0, 0, 512, 520);
    const puff = (x, y, s, a, col) => {
      for (const [i, j, r] of [[-52, 4, 30], [-20, -14, 42], [22, -8, 38], [56, 6, 26], [0, 12, 34]]) {
        const G2 = g.createRadialGradient(x + i * s, y + (j - 8) * s, r * s * 0.2, x + i * s, y + j * s, r * s);
        G2.addColorStop(0, `rgba(${col},${a})`);
        G2.addColorStop(0.72, `rgba(${col},${a * 0.92})`);
        G2.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = G2;
        g.beginPath();
        g.arc(x + i * s, y + j * s, r * s, 0, 7);
        g.fill();
      }
    };
    if (n) {
      g.fillStyle = "#fff";
      for (let i = 0; i < 44; i++) {
        g.globalAlpha = 0.35 + i % 5 * 0.13;
        g.beginPath();
        g.arc(abs(sin(i * 12.99) * 4375.5) % 512, abs(sin(i * 78.2) * 4375.5) % 330, 1.2 + i % 3 * 0.8, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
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
    const G = n ? [["120,165,190"], ["88,140,160"], ["66,118,140"]] : [["190,226,190"], ["152,208,164"], ["124,190,146"]];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
      const x = i * 66 + r % 2 * 30 - 10, y = 415 + r * 48 + i * 5 % 3 * 9, R = 56 - r * 3, q2 = g.createRadialGradient(x - 14, y - 22, 6, x, y, R);
      q2.addColorStop(0, `rgba(${n ? "165,205,215" : "218,242,206"},1)`);
      q2.addColorStop(0.85, `rgba(${G[r][0]},1)`);
      q2.addColorStop(1, `rgba(${G[r][0]},0)`);
      g.fillStyle = q2;
      g.beginPath();
      g.arc(x, y, R, 0, 7);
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
    const t = new THREE3.CanvasTexture(c);
    t.colorSpace = THREE3.SRGBColorSpace;
    return t;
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
    const q = g.createLinearGradient(0, 0, 0, 224);
    q.addColorStop(0, "#8fc9ff");
    q.addColorStop(1, "#eaf5ff");
    g.fillStyle = q;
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
  layout(half, wide, far = 0) {
    const wx = max(wide ? 1.7 : 1.3, far / 2.4);
    this.side.visible = far > 2.6;
    this.half = half;
    this.left.position.set(-(half - 0.62), 0, 0);
    this.desk.position.set(half - 0.54, 0, -0.52);
    this.floor.scale.set(wx, 1, wide ? 2.4 : 1);
    this.wallMain.scale.set(wx, wide ? 1.5 : 1, 1);
    const s = min(1, half / 2.2);
    this.rug.scale.setScalar(min(1, half / 1.9));
    this.wall.children.forEach((o) => {
      if (o !== this.wallMain && o !== this.wall.children.find((x) => x.geometry?.type === "")) {
        o.scale.x = wide ? s : 1;
      }
    });
    this.g.updateMatrixWorld(true);
  }
  seat() {
    return this.desk.localToWorld(this.stool.clone());
  }
  step(t, night, on, camZ) {
    this.lampA.getWorldPosition(this.lamp.position);
    this.sgA.getWorldPosition(this.sg.position);
    this.nite.material.opacity = night;
    this.shade.emissiveIntensity = lerp(0.18, 0.62, night);
    this.lamp.intensity = lerp(0.25, 1.5, night);
    this.halo.material.opacity = night * 0.3;
    this.beam.material.opacity = (1 - night) * (0.17 + 0.04 * sin(t * 0.6));
    this.sg.intensity = on ? 0.9 : 0.25;
    this.screen(t, on);
    this.wall.visible = camZ > -1.4;
    this.beam.visible = this.wall.visible && night < 0.97;
    const p = this.dust.geometry.attributes.position, o = this.p0;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, o[i * 3] + sin(t * 0.22 + i) * 0.22, o[i * 3 + 1] + sin(t * 0.31 + i * 1.7) * 0.16, o[i * 3 + 2] + cos(t * 0.19 + i) * 0.12);
    p.needsUpdate = true;
  }
};

// src/wear.js
import * as THREE4 from "three";
import { mergeGeometries as mergeGeometries2 } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry as RoundedBoxGeometry2 } from "three/addons/geometries/RoundedBoxGeometry.js";
var CATALOG = [
  { key: "top", name: "เสื้อ", color: "coat", items: [{ id: "hoodie", name: "ฮู้ดขนนุ่ม", hood: true }, { id: "sweater", name: "ไหมพรมลายเปีย" }, { id: "tee", name: "เสื้อยืด" }, { id: "raincoat", name: "เสื้อกันฝน", hood: true }] },
  { key: "bottom", name: "กางเกง", color: "pants", items: [{ id: "long", name: "ขายาว" }, { id: "shorts", name: "ขาสั้น" }, { id: "overalls", name: "เอี๊ยม" }] },
  { key: "shoes", name: "รองเท้า", color: "boots", items: [{ id: "boots", name: "บูต" }, { id: "sneakers", name: "ผ้าใบ" }] },
  { key: "hat", name: "หมวก", color: "hatColor", items: [{ id: "none", name: "ไม่ใส่" }, { id: "beanie", name: "ไหมพรมมีปอม" }, { id: "bucket", name: "บักเก็ต" }, { id: "cap", name: "แก๊ป" }, { id: "beret", name: "เบเรต์" }, { id: "straw", name: "หมวกสาน" }, { id: "santa", name: "ซานต้า" }, { id: "bunny", name: "หูกระต่าย" }, { id: "flower", name: "มงกุฎดอกไม้" }, { id: "crown", name: "มงกุฎ" }] },
  { key: "glasses", name: "แว่น", color: "glassColor", items: [{ id: "none", name: "ไม่ใส่" }, { id: "round", name: "กลม" }, { id: "square", name: "เหลี่ยม" }, { id: "sun", name: "กันแดด" }] },
  { key: "neck", name: "คอ", color: "neckColor", items: [{ id: "none", name: "ไม่ใส่" }, { id: "scarf", name: "ผ้าพันคอ" }, { id: "bow", name: "โบว์" }] },
  { key: "back", name: "หลัง", color: "backColor", items: [{ id: "none", name: "ไม่ใส่" }, { id: "backpack", name: "เป้" }, { id: "wings", name: "ปีกปุย" }] },
  { key: "pattern", name: "ลายเสื้อ", color: "patternColor", items: [{ id: "none", name: "ไม่มีลาย" }, { id: "stripe", name: "ริ้ว" }, { id: "dot", name: "จุด" }, { id: "check", name: "ตาราง" }, { id: "star", name: "ดาว" }, { id: "heart", name: "หัวใจ" }, { id: "cloud", name: "เมฆ" }] }
];
var COLORS = {
  coat: ["#f4f6fb", "#fdf1dc", "#8fd9d5", "#8fbdf0", "#ffc2d1", "#cdbbf5", "#ffe08a", "#a9d8a0", "#e8705f", "#3d4560"],
  pants: ["#58555c", "#2f3a55", "#c8b79c", "#e9ecf3", "#6e8fb8", "#7a5a4a", "#8fbdf0", "#ffc2d1"],
  boots: ["#f1f3f9", "#6fd0cb", "#ffd35c", "#ff9fae", "#8a6248", "#3a3f52", "#7fb0f0"],
  hair: ["#fbfcff", "#f6dfae", "#c98d5a", "#5b4438", "#34343f", "#f5b3c8", "#a9c6f5", "#bfe5cf"],
  eyes: ["#7a6a66", "#4a7fc0", "#3fa59a", "#8a62c4", "#b9762f", "#c0505e"],
  hatColor: ["#8fbdf0", "#ffffff", "#ffc2d1", "#ffe08a", "#e8544f", "#a9d8a0", "#cdbbf5", "#c9a27a", "#3d4560"],
  glassColor: ["#4a4650", "#c98d5a", "#8fbdf0", "#ff9fae", "#f4f6fb", "#e8b84a"],
  neckColor: ["#e8705f", "#8fbdf0", "#ffe08a", "#f4f6fb", "#a9d8a0", "#cdbbf5", "#3d4560"],
  backColor: ["#ffffff", "#ffe08a", "#8fbdf0", "#ffc2d1", "#a9d8a0", "#c98d5a", "#3d4560"],
  patternColor: ["#8fbdf0", "#ffffff", "#ff9fae", "#ffd35c", "#8fcf9c", "#b9a2f0", "#3d4560"]
};
var DEFAULT_OUTFIT = { top: "hoodie", bottom: "long", shoes: "boots", hat: "none", glasses: "none", neck: "none", back: "none", pattern: "none", accent: "#e8ebf3", hood: false, headphones: false, ...Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, v[0]])) };
var HOODED = new Set(CATALOG[0].items.filter((i) => i.hood).map((i) => i.id));
var tidy = (o) => {
  for (const s of CATALOG) if (!s.items.some((i) => i.id === o[s.key])) o[s.key] = DEFAULT_OUTFIT[s.key];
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
  const t = new THREE4.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE4.RepeatWrapping;
  t.anisotropy = 4;
  return PT[n] = t;
}
var sph2 = (r, n = 24) => new THREE4.SphereGeometry(r, n, n * 0.7 | 0);
var box2 = (w, h, d, r) => new RoundedBoxGeometry2(w, h, d, 4, min(r, w / 2.01, h / 2.01, d / 2.01));
var tor = (R, r, a = 14, b = 56) => new THREE4.TorusGeometry(R, r, a, b).rotateX(PI / 2);
var tube2 = (p, r, n = 40, m = 10, closed = false) => new THREE4.TubeGeometry(new THREE4.CatmullRomCurve3(p.map((q) => V3(...q)), closed), n, r, m, closed);
var lathe2 = (p, n = 72, k = 36) => new THREE4.LatheGeometry(new THREE4.SplineCurve(p.map((q) => new THREE4.Vector2(...q))).getPoints(k), n);
var bend = (g, f) => {
  const P = g.attributes.position, v = V3(0, 0, 0);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    f(v, i);
    P.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};
var put = (g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => g.applyMatrix4(new THREE4.Matrix4().compose(V3(...p), new THREE4.Quaternion().setFromEuler(new THREE4.Euler(...r)), V3(...s)));
var petal = (n, R, r, x) => {
  const o = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI;
    o.push(put(sph2(r, 10), [sin(a) * R, cos(a) * R, 0], [0, 0, 0], [1, 1, 0.55]));
  }
  return o.map((g) => put(g, ...x));
};
var Kit2 = class {
  constructor(M) {
    this.M = M;
    this.l = {};
  }
  add(k, ...g) {
    for (let q of g) {
      if (!q.index) {
        const c = q.attributes.position.count, ix = new Uint16Array(c);
        for (let i = 0; i < c; i++) ix[i] = i;
        q.setIndex(new THREE4.BufferAttribute(ix, 1));
      }
      for (const a of Object.keys(q.attributes)) if (a !== "position" && a !== "normal") q.deleteAttribute(a);
      (this.l[k] ??= []).push(q);
    }
    return this;
  }
  build() {
    const o = new THREE4.Group();
    for (const k in this.l) {
      const g = mergeGeometries2(this.l[k]), n = g.attributes.position.count;
      g.setAttribute("aBake", new THREE4.BufferAttribute(new Float32Array(n * 4).map((_, i) => i % 4 === 1 ? 0 : 1), 4));
      const m = new THREE4.Mesh(g, this.M[k]);
      m.castShadow = k !== "lens";
      m.receiveShadow = true;
      o.add(m);
      const fm = k === "fluff" ? this.M.furMain : k === "wfluff" ? this.M.furWhite : null;
      if (fm) {
        const f = new THREE4.Mesh(shellGeo(g, 5), fm);
        f.receiveShadow = true;
        f.renderOrder = 1;
        o.add(f);
      }
    }
    return o;
  }
};
var rib = (n, a) => (v) => {
  const t = Math.atan2(v.x, v.z), k = 1 + a * cos(t * n);
  v.x *= k;
  v.z *= k;
};
var pom = (k, w, p, r = 0.105) => k.add(w, put(bend(sph2(r, 22), (v) => v.multiplyScalar(1 + 0.03 * sin(v.x * 60) * cos(v.y * 55))), p));
var HATS = {
  beanie: { cover: 1, make(k) {
    k.add("main", bend(lathe2([[0.462, 0.02], [0.476, 0.1], [0.462, 0.2], [0.405, 0.305], [0.29, 0.385], [0.15, 0.42], [0, 0.428]], 200, 30), (v) => rib(44, 0.01 * ss(0.42, 0.25, v.y))(v)), bend(put(new THREE4.TorusGeometry(0.462, 0.062, 18, 200).rotateX(PI / 2), [0, 0.045, 0], [0, 0, 0], [1, 1.25, 1]), rib(44, 0.012)));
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
    const b = new THREE4.SphereGeometry(1, 48, 24);
    bend(b, (v) => {
      const z = v.z;
      v.y *= 0.017;
      v.x *= 0.375;
      v.z = 0.375 + (z > 0 ? z * 0.335 : z * 0.12);
      v.y += -0.62 * v.x * v.x - 0.13 * max(0, v.z - 0.36) + 0.028;
    });
    k.add("main", b);
    const h = new THREE4.Shape();
    h.moveTo(0, -0.058);
    h.bezierCurveTo(-0.1, 6e-3, -0.058, 0.074, 0, 0.028);
    h.bezierCurveTo(0.058, 0.074, 0.1, 6e-3, 0, -0.058);
    k.add("white", put(new THREE4.ExtrudeGeometry(h, { depth: 8e-3, bevelEnabled: true, bevelSize: 6e-3, bevelThickness: 6e-3, bevelSegments: 3 }), [0, 0.185, 0.443], [-0.36, 0, 0]));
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
      const q = clamp((v.y - 0.22) / 0.435, 0, 1);
      v.x += 0.3 * q * q;
      v.y -= 0.17 * q * q;
      v.z -= 0.03 * q;
    });
    k.add("fluff", g);
    k.add("wfluff", put(new THREE4.TorusGeometry(0.462, 0.066, 18, 72).rotateX(PI / 2), [0, 0.035, 0], [0, 0, 0], [1, 1.2, 1]));
    pom(k, "wfluff", [0.335, 0.49, -0.03], 0.1);
  } },
  bunny: { band: 1, make(k) {
    k.add("main", put(new THREE4.TorusGeometry(0.47, 0.02, 12, 60, PI), [0, -0.02, 0.02], [0, 0, 0], [1, 0.86, 1.6]));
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
    k.add("gold", bend(new THREE4.CylinderGeometry(0.215, 0.2, 0.17, 120, 14, true), (v) => {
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
  return new THREE4.TubeGeometry(new THREE4.CatmullRomCurve3(p.map((q) => V3(q[0], q[1], -0.35 * q[0] * q[0])), true), n, r, 10, true);
};
var arm = (k, x, y, w = "main") => {
  for (const s of [-1, 1]) k.add(w, tube2([[s * x, y, -0.04], [s * (x + 0.02), y + 4e-3, -0.085], [s * (x + 0.046), y, -0.17], [s * (x + 0.05), y - 0.01, -0.26]], 85e-4, 30, 8));
};
var GLASSES = {
  round: (k) => {
    for (const s of [-1, 1]) {
      k.add("main", rim((a) => [s * EX + sin(a) * 0.104, cos(a) * 0.104], 95e-4));
      k.add("glass", put(new THREE4.CircleGeometry(0.1, 40), [s * EX, 0, -6e-3], [0, s * 0.1, 0]));
    }
    k.add("main", tube2([[-0.038, 0.022, 0], [0, 0.036, 4e-3], [0.038, 0.022, 0]], 85e-4, 16, 8));
    arm(k, 0.24, 0.03);
  },
  square: (k) => {
    const q = (a, w, h) => {
      const c = cos(a), d = sin(a), e = 5, m = (abs(c) ** e + abs(d) ** e) ** (-1 / e);
      return [d * m * w, c * m * h];
    };
    for (const s of [-1, 1]) {
      k.add("main", rim((a) => {
        const [x, y] = q(a, 0.108, 0.086);
        return [s * EX + x, y];
      }, 0.0125));
      k.add("glass", put(box2(0.2, 0.158, 2e-3, 1e-3), [s * EX, 0, -6e-3], [0, s * 0.1, 0]));
    }
    k.add("main", tube2([[-0.032, 0.018, 0], [0, 0.026, 4e-3], [0.032, 0.018, 0]], 0.011, 16, 8));
    arm(k, 0.242, 0.04);
  },
  sun: (k) => {
    const f = (a, s) => {
      const x = sin(a), y = cos(a);
      return [s * EX + x * 0.112 * (1 + 0.06 * y) + s * 0.012 * max(0, y) * max(0, x * s), y * 0.088 + (y > 0 ? 0.016 * s * x : 0)];
    };
    for (const s of [-1, 1]) {
      k.add("main", rim((a) => f(a, s), 0.0135));
      const h = new THREE4.Shape(Array.from({ length: 48 }, (_, i) => new THREE4.Vector2(...f(i / 48 * 2 * PI, s))));
      k.add("lens", put(bend(new THREE4.ShapeGeometry(h), (v) => {
        v.z = -0.35 * v.x * v.x;
      })));
    }
    k.add("main", tube2([[-0.03, 0.04, 0], [0, 0.046, 4e-3], [0.03, 0.04, 0]], 0.012, 16, 8));
    arm(k, 0.25, 0.045);
  }
};
var NECK = {
  scarf: {
    make(k) {
      const tw = (v) => {
        const a = Math.atan2(v.x, v.z);
        v.y += 0.012 * sin(a * 2 + 0.6);
      };
      k.add("fluff", bend(put(new THREE4.TorusGeometry(1, 0.46, 22, 120).rotateX(PI / 2), [0, 0, 0], [0.06, 0, 0], [0.2, 0.185, 0.2]), (v) => {
        const a = Math.atan2(v.x, v.z), r = Math.hypot(v.x, v.z), b = Math.atan2(v.y, r - 0.2), q = 1 + 0.01 * cos(b * 11 + a * 4);
        v.x *= q;
        v.z *= q;
        tw(v);
      }), put(bend(sph2(1, 24), (v) => {
        v.multiplyScalar(1 + 0.02 * cos(v.x * 24));
      }), [0.07, -0.06, 0.225], [0, 0, 0.2], [0.066, 0.058, 0.05]));
    },
    tail(k) {
      for (const [x, L, r, z] of [[0.095, 0.25, 0.1, 0], [0.045, 0.19, -0.12, 0.016]]) {
        const g = bend(new RoundedBoxGeometry2(0.105, L, 0.036, 6, 0.017), (v) => {
          v.x += 0;
          v.z += 35e-4 * cos(v.x * 260);
        });
        k.add("fluff", put(g, [x + r * L / 2, -0.065 - L / 2, z], [0, 0, r]));
        for (let i = 0; i < 5; i++) k.add("main", put(new THREE4.CapsuleGeometry(75e-4, 0.03, 4, 8), [x + r * L * 1.03 + (i - 2) * 0.021, -0.075 - L - 0.012, z], [0, 0, r]));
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
var BACK = {
  backpack: {
    make(k) {
      k.add("main", put(box2(0.36, 0.36, 0.19, 0.085), [0, 0, -0.095]), put(box2(0.27, 0.16, 0.07, 0.035), [0, -0.08, -0.205]), put(box2(0.372, 0.17, 0.205, 0.075), [0, 0.105, -0.1]));
      for (const s of [-1, 1]) k.add("main", put(box2(0.05, 0.15, 0.12, 0.025), [s * 0.195, -0.085, -0.09]));
      k.add("white", put(box2(0.235, 0.012, 0.01, 5e-3), [0, 0.028, -0.207]), put(box2(0.21, 0.011, 0.01, 5e-3), [0, -0.022, -0.243]), ...petal(6, 0.03, 0.019, [[0.075, -0.095, -0.243], [0, PI, 0]]));
      k.add("gold", put(box2(0.036, 0.046, 0.022, 0.01), [0, 0.026, -0.212]), put(sph2(0.017, 12), [0.075, -0.095, -0.253]));
      k.add("main", put(new THREE4.TorusGeometry(0.042, 0.011, 10, 28, PI), [0, 0.185, -0.1]));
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
  const soft = (o = {}, q = {}) => patch2(new THREE4.MeshPhysicalMaterial({ roughness: 0.84, sheen: 0.35, sheenRoughness: 0.6, sheenColor: "#ffffff", side: THREE4.DoubleSide, shadowSide: THREE4.BackSide, ...o }), { cloth: 1, rim: 0.34, ...q }), hard = (c, r = 0.35, o = {}) => patch2(new THREE4.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.4, clearcoatRoughness: 0.3, ...o }), { rim: 0.22 });
  const set = (main, len) => {
    const M = { main, fluff: main, white: soft({ color: "#fbfcff" }), gold: hard("#ffd062", 0.3, { metalness: 0.15 }), leaf: hard("#8ccf9c", 0.7, { clearcoat: 0 }), pink: hard("#ffc2d1", 0.7, { clearcoat: 0 }), straw: soft({ color: "#f3dcab" }), glass: new THREE4.MeshPhysicalMaterial({ color: "#e8f4ff", transparent: true, opacity: 0.14, roughness: 0.08, depthWrite: false }), lens: new THREE4.MeshPhysicalMaterial({ color: "#2c3550", transparent: true, opacity: 0.82, roughness: 0.12, clearcoat: 1, side: THREE4.DoubleSide, shadowSide: THREE4.BackSide, forceSinglePass: true }) };
    M.wfluff = M.white;
    const fur = (m, len2 = 0.026) => {
      const f = patch2(new THREE4.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: true }), { fur: { len: len2, freq: 95, n: 5, useB: true }, rim: 0.3, soft: 0.14 });
      f.color = m.color;
      return f;
    };
    M.furMain = fur(M.main, len);
    M.furWhite = fur(M.white);
    return M;
  };
  return { hat: set(soft()), glasses: set(hard("#444", 0.3)), neck: set(soft(), 0.016), back: set(soft()) };
}

// src/chibi.js
var REST2 = {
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
  lsh: 0,
  rsh: 0
};
var RELAX = { lx: 0.388, ly: 0.548, lz: 0.055, lex: 0.9, ley: 0, lez: -0.6, rx_: 0.388, ry_: 0.548, rz_: 0.055, rex: 0.9, rey: 0, rez: -0.6 };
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
    const u = ss(0, 0.8, t) * (1 - ss(2.4, 3.1, t)), q = sin(t * 14) * 6e-3 * u;
    arms(p, lerp(0.335, 0.5, u) + q, lerp(0.705, 1.22, u), lerp(0.125, 0.1, u), 1, -0.6, -0.2);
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
    one(p, s, 0.5 + w * 0.035, 1.11 + abs(w) * 0.015, 0.21 + w * 0.02, [0.7, -0.3, -0.4]);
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
  wai: { eye: "calm", mouth: "smile", blush: 1.2 },
  peace: { eye: "wink", mouth: "tongue", browy: 8 },
  clap: { eye: "happy", mouth: "laugh", browy: 6 },
  spin: { eye: "happy", mouth: "grin" }
};
var BLEND = { sleep: 1.1, sit: 0.75, dangle: 0.6, game: 0.7, held: 0.24, land: 0.11, hop: 0.2, cheer: 0.3, walk: 0.42, clap: 0.35, spin: 0.3 };
var LOOP = { petcat: 9, playcat: 13, desk: 16, wave: 2.6, cheer: 2.55, dance: 7.2, think: 4.5, shy: 3.2, stretch: 3.2, hop: 0.8, land: 0.45, dizzy: 3, look: 4.6, tap: 3.5, wai: 2.7, peace: 3, clap: 2.8, spin: 1.7 };
var SITTING = /* @__PURE__ */ new Set(["sit", "game", "dangle", "sleep", "petcat", "playcat", "desk"]);
var HAIR_FRAG = `vec3 hc=vec3((vBake.b*4.-2.)*2.3,vBake.a*.62,vBake.g*7.); vec2 ft=texture(uFur,hc).rg; float rn=ft.g; float fpx=max(fwidth(hc.x),fwidth(hc.y))*8.; float len=.40+.60*rn; float rad=.74*(1.-vS/len*.72); float w=max(.06,fpx*.4); float al=smoothstep(rad+w,rad-w,ft.r)*smoothstep(len+.12,len-.12,vS); al=mix(al,(1.-vS)*.55,smoothstep(.8,2.2,fpx));`;
var HAIR_COL = `float hu=vBake.b*4.-2.; vec3 hq=vec3(hu*1.35,vBake.a*.30,vBake.g*7.); float hp=max(fwidth(hq.x),fwidth(hq.y))*8.; float hn=mix(textureGrad(uFur,hq,dFdx(hq),dFdy(hq)).g,.5,smoothstep(1.,3.,hp)); float hm=.5+.5*sin(hu*9.+vBake.g*40.);
  diffuseColor.rgb*=mix(vec3(.80,.85,.955),vec3(1.05,1.045,1.03),clamp(hn*.75+hm*.25,0.,1.)); diffuseColor.rgb*=mix(vec3(.93,.95,1.),vec3(1.03),smoothstep(.0,.85,vBake.a));`;
var HAIR_GLOW = `{ vec3 hv=normalize(vec3(-.16,.80,.60)); float hd=dot(normal,hv)+(hn-.5)*.13+(hm-.5)*.05; float ring=smoothstep(.80,.90,hd)*(1.-smoothstep(.945,1.0,hd)); outgoingLight+=mix(vec3(.62,.72,.95),vec3(1.),.45)*ring*(.10+.16*hn)*vBake.r; }`;
function patch(mat, o = {}) {
  mat.userData.u = Object.assign({
    uShade: { value: new THREE5.Color(o.shade ?? "#a3aed2") },
    uTint: { value: new THREE5.Color("#ff7a6e") },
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
    ...o.two ? { uTwo: { value: new THREE5.Color(o.two) } } : {},
    ...o.pat ? { uPat: { value: null }, uPatC: { value: new THREE5.Color() }, uPatK: { value: 0 }, uCut: { value: 0 }, uIn: { value: 0 } } : {},
    ...o.sway ? { uHat: o.hat ?? { value: new THREE5.Vector4(0, 1, 0, 0) } } : {},
    ...o.fur ? { uFur: { value: furTex() }, uLen: { value: o.fur.len } } : {},
    ...o.share || {}
  });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, mat.userData.u);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute vec4 aBake; varying vec4 vBake; varying vec3 vRest; uniform float uPop; uniform vec3 uPopC; uniform vec3 uSway; ${o.sway ? "uniform vec4 uHat;" : ""} ${o.br ? "uniform vec4 uBr;" : ""} ${o.pat ? "uniform float uIn;" : ""} ${o.fur ? "attribute float aSh; varying float vS; varying vec3 vR; uniform float uLen;" : ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>
      vBake=aBake; vRest=position; ${o.pat ? "if(aBake.g<.5) transformed-=normalize(normal)*uIn*smoothstep(1.02,.94,position.y);" : ""} ${o.fur ? `vS=aSh; vR=position; float ln=uLen*${o.fur.useB ? "aBake.b" : "(.55+.45*aBake.r)"}*(.82+.18*sin(position.x*37.+sin(position.y*31.))*sin(position.y*41.+position.z*29.)); transformed+=normalize(normal)*ln*aSh+vec3(0.,-.55,0.)*ln*aSh*aSh;` : ""} ${o.br ? "transformed+=normalize(normal)*uBr.w*exp(-pow((position.y-.80)/.17,2.)); if(aBake.g<.5){ float hm=smoothstep(.66,.40,position.y); transformed+=vec3(uBr.x,0.,uBr.z)*hm*(.8+.2*sin(position.x*19.+position.z*13.)); transformed.y+=uBr.y*hm*hm; }" : ""} transformed=mix(uPopC,transformed,uPop);
      ${o.sway ? "float sw=smoothstep(.30,.60,distance(position,vec3(0.,1.5,-.02)))*smoothstep(2.0,1.35,position.y); transformed+=uSway*sw*(.7+.3*sin(position.x*23.+position.z*17.)); if(uHat.w>0.){ float hk=smoothstep(-.16,-.05,uHat.x*position.y+uHat.y*position.z-uHat.z)*uHat.w; vec3 hc=vec3(0.,1.55,-.03), hd=transformed-hc; float hl=length(hd/vec3(.432,.40,.425)); transformed=mix(transformed,hc+hd/max(hl,1.),hk); }" : ""}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec4 vBake; varying vec3 vRest; uniform vec3 uShade; uniform vec3 uTint; uniform float uRim; uniform float uCloth; uniform float uStrand; uniform float uHood; uniform float uSoft; ${o.two ? "uniform vec3 uTwo;" : ""} ${o.pat ? "uniform sampler2D uPat; uniform vec3 uPatC; uniform float uPatK; uniform float uCut;" : ""} ${o.fur ? "varying float vS; varying vec3 vR;" : ""} ${o.fur || o.lock ? "uniform highp sampler3D uFur;" : ""}
      float weave(vec3 p){ vec3 q=p*430.; return sin(q.x+sin(q.y*.5)*1.5)*sin(q.y)*.5+sin(q.z)*sin(q.y+1.57)*.5; }`).replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      ${o.hood ? `if(uHood>.5){ vec3 e=(vRest-vec3(0.,1.50,-.045))/vec3(.415,.405,.395); float fc=.215-.10*smoothstep(1.55,1.95,vRest.y); if(vRest.z<fc-.015 && dot(e,e)>1.) discard; }` : ""}`).replace("#include <color_fragment>", `#include <color_fragment>
      ${o.fur ? `${o.fur.useB ? "if(vBake.b<.05) discard;" : ""} ${o.lock ? HAIR_FRAG : FUR_FRAG(o.fur.freq)} if(al<.2) discard; diffuseColor.a=al; diffuseColor.rgb*=mix(vec3(.80,.87,.98),vec3(1.04),smoothstep(-.1,.8,vS)+.12*(rn-.5));` : ""}
      ${o.pat ? `if(vBake.g<.5&&vRest.y<uCut) discard; if(uPatK>0.){ bool sl=vBake.g>.5; float cx=sl?sign(vRest.x)*.39:0.; vec2 pu=vec2(atan(vRest.x-cx,vRest.z-(sl?.012:0.))*(sl?.955:1.592),vRest.y*6.37+(sl?.18:0.)); float pl=log2(max(length(fwidth(vRest))*1630.,1.)); diffuseColor.rgb=mix(diffuseColor.rgb,uPatC*${o.fur ? "mix(vec3(.80,.87,.98),vec3(1.04),smoothstep(-.1,.8,vS))" : "vec3(1.)"},textureLod(uPat,pu,pl).r*uPatK); }` : ""}
      diffuseColor.rgb*=mix(uShade,vec3(1.),smoothstep(0.,1.,vBake.r)); ${o.lock ? HAIR_COL : ""} if(uStrand>0.){ float fb=fwidth(vBake.b); float ln=.5+.5*sin(vBake.b*44.); float l2=.5+.5*sin(vBake.b*97.+2.); diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.85,.95),(pow(ln,3.)*(1.-smoothstep(.012,.05,fb))*.48+l2*l2*(1.-smoothstep(.006,.022,fb))*.22)*uStrand); } ${o.two ? "diffuseColor.rgb=mix(diffuseColor.rgb,uTwo*mix(uShade,vec3(1.),smoothstep(0.,1.,vBake.r)),smoothstep(.35,.65,vBake.g));" : o.pat || o.lock ? "" : "diffuseColor.rgb=mix(diffuseColor.rgb,uTint*diffuseColor.rgb,vBake.g*.75);"}`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { float px=length(fwidth(vRest)); float k=uCloth*.55*smoothstep(.0055,.0014,px); if(k>0.){ float h=weave(vRest); vec3 vp=-vViewPosition; vec3 sx=dFdx(vp), sy=dFdy(vp); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2); normal=normalize(abs(dt)*normal-k*.00036*gr); } }`).replace("#include <opaque_fragment>", `${o.lock ? HAIR_GLOW : ""} { float f=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); outgoingLight+=diffuseColor.rgb*vec3(.86,.94,1.)*f*uRim*(.35+.65*vBake.r); float lu=dot(outgoingLight,vec3(.33)); float ba=max(dot(diffuseColor.rgb,vec3(.33)),.02); outgoingLight+=diffuseColor.rgb*vec3(.80,.90,1.)*uSoft*(1.-smoothstep(.25,1.,lu/ba)); }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => "b" + !!o.sway + !!o.hood + !!o.two + !!o.pat + !!o.br + !!o.lock + JSON.stringify(o.fur || 0);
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
    this.tex = new THREE5.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE5.SRGBColorSpace;
    this.tex.flipY = false;
    this.tex.anisotropy = 8;
    this.tex.generateMipmaps = true;
    this.tex.minFilter = THREE5.LinearMipmapLinearFilter;
    this.key = "";
    this.iris = "#7a6a66";
  }
  draw(s) {
    const key = [s.eye, s.mouth, s.blush.toFixed(1), Math.round(s.lx * 14), Math.round(s.ly * 14), Math.round(s.blink * 7), s.brow, s.browy, Math.round(s.pop * 6), Math.round(s.mpop * 6), this.iris, s.eye === "dizzy" ? Math.round(s.t * 12) : 0].join();
    if (key === this.key) return false;
    this.key = key;
    const g = this.g;
    g.clearRect(0, 0, FW, FH);
    for (const sd of [-1, 1]) {
      const x = fx(sd * 0.182), y = fy(1.243), r = g.createRadialGradient(x, y, 6, x, y, 235), a = 0.74 * s.blush;
      r.addColorStop(0, `rgba(255,122,124,${min(0.8, a)})`);
      r.addColorStop(0.42, `rgba(255,134,136,${min(0.62, a * 0.66)})`);
      r.addColorStop(1, "rgba(255,130,120,0)");
      g.save();
      g.translate(0, y * 0.26);
      g.scale(1, 0.74);
      g.fillStyle = r;
      g.fillRect(x - 240, y - 240, 480, 480);
      g.restore();
      g.strokeStyle = `rgba(235,82,78,${0.22 * s.blush})`;
      g.lineWidth = 5;
      g.lineCap = "round";
      for (let i = -1; i < 2; i++) {
        g.beginPath();
        g.moveTo(x + i * 30 + 9, y - 12);
        g.lineTo(x + i * 30 - 9, y + 14);
        g.stroke();
      }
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
    const W = 97, H = 92, dark = "#57484f", by = -124 - s.browy, tl = s.brow * 11 * sd;
    {
      const k = sd, a = by + tl * k * k;
      g.fillStyle = "rgba(98,86,92,.78)";
      g.beginPath();
      g.moveTo(-k * 37, by - tl * k * k * 0 - s.brow * 11 + 4);
      g.quadraticCurveTo(-k * 6, by - 13 - s.brow * 3, k * 40, by + s.brow * 9 + 1);
      g.quadraticCurveTo(-k * 4, by - 3 - s.brow * 3, -k * 36, by - s.brow * 11 + 10.5);
      g.quadraticCurveTo(-k * 41, by - s.brow * 11 + 8, -k * 37, by - s.brow * 11 + 4);
      g.fill();
    }
    const P = max(0.12, s.pop);
    const arc = (up, w2 = 78, h = 46, lw = 15) => {
      const k = up ? -1 : 1, y0 = up ? h * 0.45 : -h * 0.1, m = (up ? h * 1.95 : h * 1.55) * P;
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
      g.moveTo(sd * 52, -48 * P + 4);
      g.lineTo(-sd * 40, 4);
      g.lineTo(sd * 52, 46 * P + 4);
      g.stroke();
      g.restore();
      return;
    }
    if (e === "heart") {
      g.scale(0.4 + 0.85 * P, 0.4 + 0.85 * P);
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
    const top = lerp(-H * (big ? 1.05 : 0.92), H * 0.42, b);
    g.scale(wide, 1);
    g.save();
    g.beginPath();
    g.ellipse(0, 0, W, H * wide, 0, 0, 7);
    g.clip();
    g.beginPath();
    g.moveTo(-W - 20, H * 2);
    g.lineTo(-W - 20, top + (b > 0.02 ? 34 : 0));
    g.quadraticCurveTo(0, top - (b > 0.02 ? 34 : 60), W + 20, top + (b > 0.02 ? 34 : 0));
    g.lineTo(W + 20, H * 2);
    g.clip();
    const w = g.createLinearGradient(0, -H, 0, H);
    w.addColorStop(0, "#c9cee0");
    w.addColorStop(0.36, "#f1f4fb");
    w.addColorStop(1, "#ffffff");
    g.fillStyle = w;
    g.fillRect(-W, -H * 1.2, W * 2, H * 2.4);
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
      const ix = -sd * 6 + s.lx * 26, iy = 2 + s.ly * 22, R = e === "wide" ? 57 : big ? 77 : 74, c = this.irc ??= new THREE5.Color(), hex = (m, l) => "#" + c.set(this.iris).lerp(new THREE5.Color(l), m).getHexString();
      g.save();
      g.translate(ix, iy);
      g.scale(1, 1.07);
      g.beginPath();
      g.arc(0, 0, R, 0, 7);
      g.clip();
      let r = g.createLinearGradient(0, -R, 0, R);
      r.addColorStop(0, hex(0.7, "#241a24"));
      r.addColorStop(0.42, hex(0.2, "#2a1e26"));
      r.addColorStop(0.74, hex(0.22, "#fff1e6"));
      r.addColorStop(1, hex(0.55, "#fff4ea"));
      g.fillStyle = r;
      g.fillRect(-R, -R, R * 2, R * 2);
      for (let i = 0; i < 46; i++) {
        const a = i / 46 * 2 * PI + 0.05, q = 0.56 + i * 7 % 5 * 0.055, dn = sin(a) > 0;
        g.strokeStyle = i & 1 ? `rgba(255,248,240,${dn ? 0.2 : 0.09})` : "rgba(40,26,34,.13)";
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(cos(a) * R * 0.4, sin(a) * R * 0.4);
        g.lineTo(cos(a) * R * (q + 0.3), sin(a) * R * (q + 0.3));
        g.stroke();
      }
      r = g.createRadialGradient(0, R * 0.55, 2, 0, R * 0.55, R * 0.75);
      r.addColorStop(0, "rgba(255,240,228,.50)");
      r.addColorStop(1, "rgba(255,244,236,0)");
      g.fillStyle = r;
      g.fillRect(-R, -R, R * 2, R * 2);
      r = g.createRadialGradient(0, -3, R * 0.2, 0, -3, R * 0.5);
      r.addColorStop(0, hex(0.92, "#1a1118"));
      r.addColorStop(0.72, hex(0.86, "#1a1118"));
      r.addColorStop(1, "rgba(30,20,28,0)");
      g.fillStyle = r;
      g.fillRect(-R, -R, R * 2, R * 2);
      r = g.createRadialGradient(0, 0, R * 0.8, 0, 0, R);
      r.addColorStop(0, "rgba(48,34,42,0)");
      r.addColorStop(0.7, hex(0.62, "#2a1e26"));
      r.addColorStop(1, hex(0.72, "#2a1e26"));
      g.fillStyle = r;
      g.fillRect(-R, -R, R * 2, R * 2);
      g.strokeStyle = "rgba(255,255,255,.42)";
      g.lineWidth = 5;
      g.beginPath();
      g.arc(0, 0, R * 0.74, PI * 0.22, PI * 0.6);
      g.stroke();
      g.restore();
      const sh = g.createLinearGradient(0, top, 0, top + 66);
      sh.addColorStop(0, "rgba(58,44,60,.50)");
      sh.addColorStop(1, "rgba(58,44,60,0)");
      g.fillStyle = sh;
      g.fillRect(-W, top - 30, W * 2, 96);
      const star2 = (px, py, q) => {
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = i * PI / 4 - PI / 2, l = i & 1 ? q * 0.36 : q;
          g.lineTo(px + cos(a) * l, py + sin(a) * l);
        }
        g.closePath();
        g.fill();
      };
      g.fillStyle = "#fff";
      if (e === "star") {
        g.fillStyle = "#ffe27a";
        star2(ix, iy + 2, 44);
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
        star2(ix + 30, iy - 24, 17);
        star2(ix - 10, iy + 40, 11);
      }
      if (e === "teary") {
        g.fillStyle = "rgba(214,240,255,.88)";
        g.beginPath();
        g.moveTo(-W, H);
        g.lineTo(-W, H * 0.52);
        g.quadraticCurveTo(-W * 0.4, H * 0.38, 0, H * 0.56);
        g.quadraticCurveTo(W * 0.4, H * 0.38, W, H * 0.52);
        g.lineTo(W, H * 1.2);
        g.fill();
        g.fillStyle = "#fff";
        g.beginPath();
        g.ellipse(-30, H * 0.68, 9, 6, 0, 0, 7);
        g.ellipse(26, H * 0.74, 6, 4, 0, 0, 7);
        g.fill();
      }
      g.restore();
    }
    if (b < 0.02) {
      g.fillStyle = dark;
      g.beginPath();
      g.ellipse(0, 0, W + 6, H * wide + 10, 0, PI * 1.03, PI * 1.97);
      g.ellipse(-sd * 3, 9, W - 3, H * wide, 0, PI * 1.97, PI * 1.03, true);
      g.fill();
      lash(sd * 98, -16, sd * 17, -8, 11);
      lash(sd * 90, -38, sd * 13, -11, 8);
      g.strokeStyle = "rgba(150,104,104,.34)";
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(0, -2, W - 2, H * wide + 24, 0, PI * 1.2, PI * 1.8);
      g.stroke();
    } else {
      g.save();
      g.beginPath();
      g.rect(-W * 1.5, top - 80, W * 3, H * 2.6);
      g.clip();
      g.strokeStyle = dark;
      g.lineWidth = 14;
      const q = W * Math.sqrt(max(0.12, 1 - ((top + 20) / H) ** 2));
      g.beginPath();
      g.moveTo(-q, top + 26);
      g.quadraticCurveTo(0, top - 26, q, top + 26);
      g.stroke();
      g.restore();
      lash(sd * q, top + 24, sd * 18, 3, 9);
    }
    g.strokeStyle = "rgba(140,104,114,.30)";
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(0, 0, W + 1, H * wide + 1, 0, PI * 0.16, PI * 0.84);
    g.stroke();
    g.strokeStyle = "rgba(100,80,88,.45)";
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(0, 0, W + 1, H * wide + 1, 0, sd > 0 ? PI * 0.06 : PI * 0.72, sd > 0 ? PI * 0.28 : PI * 0.94);
    g.stroke();
    g.restore();
  }
  mouth(g, s) {
    g.save();
    g.translate(600, fy(1.226));
    const m = s.mpop;
    g.scale(1.55 * (0.72 + 0.28 * m), 1.55 * max(0.08, m));
    g.strokeStyle = "#8a4a4a";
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
        g.strokeStyle = "#8a4a4a";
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
var EMO = { wear: ["✨", "💫", "🤍"], head: ["🥰", "💖", "✨", "😚", "🫶"], face: ["😳", "💗", "😝", "🤭", "☺️"], belly: ["🤣", "😆", "💫", "🫧"], hand: ["🤝", "✌️", "👋", "🙌"], feet: ["👟", "💨", "🐾", "😗"], sleep: ["💢", "😪", "🥱"], game: ["🎮", "🔥", "👾", "⭐"], dance: ["🎵", "🎶", "💃", "✨"], held: ["😱", "🙀", "💦"], dizzy: ["😵‍💫", "💫", "⭐"], hi: ["👋", "💙", "✨"], cheer: ["🎉", "🎊", "⭐", "💙"], cat: ["🐾", "💗", "😻", "🐱", "✨"], desk: ["💻", "✨", "📁", "☕"], think: ["💡", "🤔", "❓"], wai: ["🙏", "🤍", "✨"], peace: ["✌️", "✨", "💙"], clap: ["👏", "✨"], spin: ["💫", "✨"] };
var MAKE = {
  hat(id, big, M) {
    const H = HATS[id], k = new Kit2(M.hat);
    H.make(k);
    const g = k.build(), q = new THREE5.Group();
    g.position.set(...H.at || [0, 0, 0]);
    g.rotation.set(...H.rot || [0, 0, 0]);
    q.add(g);
    q.position.set(0, 1.615 - 1.14, -0.025);
    q.rotation.x = -0.2;
    return q;
  },
  glasses(id, big, M) {
    const k = new Kit2(M.glasses);
    GLASSES[id](k);
    const g = k.build();
    g.position.set(0, 1.338 - 1.14, 0.356);
    return g;
  },
  neck(id, big, M, y0) {
    const g = new THREE5.Group(), k = new Kit2(M.neck);
    NECK[id].make(k);
    const a = k.build();
    g.add(a);
    if (id === "scarf") {
      a.position.set(0, (big ? 1.045 : 1.04) - y0, big ? 0.012 : 0);
      a.scale.set(big ? 1.42 : 1.04, big ? 1.35 : 0.95, big ? 1.42 : 1.04);
      const q = new Kit2(M.neck);
      NECK.scarf.tail(q);
      const b = q.build();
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
  back(id, big, M, y0) {
    const g = new THREE5.Group(), zb = big ? 0.285 : 0.225;
    if (id === "backpack") {
      const k = new Kit2(M.back);
      BACK.backpack.make(k);
      const a = k.build();
      a.position.set(0, 0.735 - y0, -zb);
      g.add(a);
      const q = new Kit2(M.back);
      BACK.backpack.strap(q, big ? 0.345 : 0.285, big ? 0.325 : 0.262, zb);
      const b = q.build();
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
var Chibi = class {
  constructor({ canvas = document.createElement("canvas"), layer = document.createElement("div"), onState } = {}) {
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent";
    layer.style.cssText = "position:absolute;inset:0;pointer-events:none;overflow:visible";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "ตัวละครจิบิ 3 มิติ แตะเพื่อเล่นด้วย");
    if (!document.getElementById("chibi-css")) {
      const s = document.createElement("style");
      s.id = "chibi-css";
      s.textContent = '.emo{position:absolute;line-height:1;will-change:transform,opacity;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;pointer-events:none}.emo.zz{font:800 1em/1 ui-rounded,"SF Pro Rounded",system-ui,sans-serif;color:#fff;text-shadow:0 2px 8px rgba(30,60,120,.45)}';
      document.head.append(s);
    }
    Object.assign(this, { canvas, layer, onState });
    this.listeners = [];
    const r = this.renderer = new THREE5.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    r.outputColorSpace = THREE5.SRGBColorSpace;
    r.toneMapping = THREE5.NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE5.PCFShadowMap;
    r.setClearColor(0, 0);
    r.debug.checkShaderErrors = false;
    this.scene = new THREE5.Scene();
    this.cam = new THREE5.PerspectiveCamera(24, 1, 0.5, 60);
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
    this.bl = new Blend(REST2);
    this.cur = { ...REST2 };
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
    this.uHat = { value: new THREE5.Vector4(0, 1, 0, 0) };
    this.dprCap = min(devicePixelRatio || 1, 2.5);
    this.dpr = this.dprCap;
    this.ft = [];
    this.fps = 0;
    this.root = new THREE5.Group();
    this.pivot = new THREE5.Group();
    this.root.add(this.pivot);
    this.scene.add(this.root);
    this.lights();
    this.input();
  }
  lights() {
    this.pl = [new THREE5.PointLight("#ffc98a", 0, 4.5, 1.4), new THREE5.PointLight("#a9e2ff", 0, 1.6, 1.5), this.glow = new THREE5.PointLight("#8fe9ff", 0, 1.1, 1.6)];
    this.scene.add(...this.pl);
    this.big = !matchMedia("(pointer:coarse)").matches;
    const env = new THREE5.Scene();
    env.background = new THREE5.Color("#dbe5f7");
    const card = (c2, i, x, y, z, w, h) => {
      const m = new THREE5.Mesh(new THREE5.PlaneGeometry(w, h), new THREE5.MeshBasicMaterial({ color: new THREE5.Color(c2).multiplyScalar(i), side: 2 }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    card("#ffffff", 3.1, 0, 9, 3, 12, 9);
    card("#fff3ea", 1.9, -8, 3, 6, 7, 8);
    card("#e6eefc", 2, 8, 2, -3, 6, 9);
    card("#eef2fc", 1.3, 0, -7, 2, 14, 12);
    card("#ffffff", 1.4, 5, 4, 8, 4, 5);
    const pm = new THREE5.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(env, 0.06).texture;
    this.scene.environmentIntensity = 0.52;
    pm.dispose();
    const k = this.key = new THREE5.DirectionalLight("#fff6ee", 1);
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
    const b = this.rim = new THREE5.DirectionalLight("#fff1dc", 1.5);
    b.position.set(2.6, 2.4, -3.4);
    this.scene.add(b, b.target);
    const f = this.fill = new THREE5.DirectionalLight("#ffffff", 0.32);
    f.position.set(0.5, 1.2, 5);
    this.scene.add(f, f.target);
    this.ground = new THREE5.Mesh(new THREE5.PlaneGeometry(9, 9), new THREE5.ShadowMaterial({ color: "#2b4a78", opacity: 0.15 }));
    this.ground.rotation.x = -PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d"), q = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    q.addColorStop(0, "rgba(32,54,96,.62)");
    q.addColorStop(0.45, "rgba(32,54,96,.26)");
    q.addColorStop(1, "rgba(32,54,96,0)");
    g.fillStyle = q;
    g.fillRect(0, 0, 128, 128);
    this.blob = new THREE5.Mesh(new THREE5.PlaneGeometry(1, 1), new THREE5.MeshBasicMaterial({ map: new THREE5.CanvasTexture(c), transparent: true, depthWrite: false }));
    this.blob.rotation.x = -PI / 2;
    this.blob.renderOrder = -1;
    this.scene.add(this.blob);
  }
  async load(buf, catBuf) {
    const L = new GLTFLoader();
    L.setMeshoptDecoder(MeshoptDecoder);
    const [gl, cg] = await Promise.all([L.parseAsync(buf, ""), catBuf ? L.parseAsync(catBuf, "") : null]);
    if (cg) {
      this.cat = new Cat(this);
      this.cat.build(cg);
      this.scene.add(this.cat.root);
      this.catBlob = this.blob.clone();
      this.catBlob.material = this.blob.material.clone();
      this.scene.add(this.catBlob);
    }
    this.pivot.add(gl.scene);
    this.m = {};
    this.b = {};
    this.uBr = { value: new THREE5.Vector4(0, 0, 0, 0) };
    const cloth = (o = {}) => patch(new THREE5.MeshPhysicalMaterial({ roughness: 0.86, sheen: 0.35, sheenRoughness: 0.6, sheenColor: "#ffffff" }), { cloth: 1, rim: 0.34, ...o });
    const mats = this.mat = {
      coat: cloth({ pat: 1, br: this.uBr }),
      hoodD: cloth({ pop: [0, 1.05, -0.1] }),
      hoodU: cloth({ pop: [0, 1.15, -0.1] }),
      pants: cloth({ rim: 0.22, shade: "#6a6a80", two: "#ffd98a" }),
      sneak: cloth({ two: "#fdfdff" }),
      string: cloth(),
      boots: patch(new THREE5.MeshPhysicalMaterial({ roughness: 0.52, clearcoat: 0.22, clearcoatRoughness: 0.45 }), { rim: 0.3 }),
      skin: patch(new THREE5.MeshPhysicalMaterial({ color: "#fff0e6", emissive: "#ff9d80", emissiveIntensity: 0.13, roughness: 0.58, sheen: 0.4, sheenRoughness: 0.5, sheenColor: "#ffc4b4" }), { shade: "#f2b3a4", rim: 0.26 }),
      limb: patch(new THREE5.MeshPhysicalMaterial({ color: "#ffe5d8", emissive: "#ff9d80", emissiveIntensity: 0.06, roughness: 0.6, sheen: 0.3, sheenRoughness: 0.5, sheenColor: "#ffc4b4" }), { shade: "#f2b3a4", rim: 0.2, soft: 0.06 }),
      hair: patch(new THREE5.MeshPhysicalMaterial({ emissive: "#aebbe0", emissiveIntensity: 0.09, roughness: 0.5, sheen: 0.5, sheenRoughness: 0.4, sheenColor: "#e8f0ff" }), { shade: "#bac5e4", rim: 0.36, lock: 1, sway: this.uSway, hood: this.uHood, hat: this.uHat }),
      ahoge: patch(new THREE5.MeshPhysicalMaterial({ emissive: "#aebbe0", emissiveIntensity: 0.09, roughness: 0.5 }), { rim: 0.36, shade: "#bac5e4", lock: 1 }),
      metal: patch(new THREE5.MeshStandardMaterial({ color: "#eef1f8", roughness: 0.32, metalness: 0.35 }), { rim: 0.1 }),
      face: patch(new THREE5.MeshPhysicalMaterial({ map: this.face.tex, transparent: true, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2 }), { shade: "#e9b3ac", rim: 0 })
    };
    for (const [k, o] of [["coat", { pat: 1, br: this.uBr }], ["hoodD", {}], ["hoodU", {}]]) {
      const q = patch(new THREE5.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.22, sheen: 0.35, sheenRoughness: 0.6, sheenColor: "#ffffff" }), { rim: 0.34, ...o });
      q.userData.u = { ...mats[k].userData.u, uCloth: { value: 0 } };
      q.color = mats[k].color;
      mats[k + "R"] = q;
    }
    const by = { coat: "coat", collar: "coat", sleeveL: "coat", sleeveR: "coat", hoodDown: "hoodD", hoodUp: "hoodU", skin: "skin", handL: "limb", handR: "limb", bootL: "boots", bootR: "boots", sweater: "coat", swSlvL: "coat", swSlvR: "coat", tee: "coat", teeSlvL: "coat", teeSlvR: "coat", armL: "limb", armR: "limb", legs: "limb", shorts: "pants", overall: "pants", sneakL: "sneak", sneakR: "sneak" };
    mats.skin.envMap = mats.face.envMap = this.scene.environment;
    mats.skin.envMapIntensity = 0.86;
    mats.face.envMapIntensity = 0.86;
    gl.scene.traverse((o) => {
      if (o.isBone) this.b[o.name] = o;
      if (o.isSkinnedMesh) {
        const n = o.material.name;
        o.material = mats[by[n] || n];
        const g = o.geometry;
        g.setAttribute("aBake", g.attributes.color);
        g.deleteAttribute("color");
        if (/^(sleeve|swSlv|teeSlv)/.test(n)) {
          const k = g.attributes.aBake;
          for (let i = 0; i < k.count; i++) k.setY(i, 1);
        }
        if (n === "face") {
          const q = g.attributes.position, uv = new Float32Array(q.count * 2);
          for (let i = 0; i < q.count; i++) {
            uv[i * 2] = (q.getX(i) + 0.3) / 0.6;
            uv[i * 2 + 1] = 1 - (q.getY(i) - 1.155) / 0.4;
          }
          g.setAttribute("uv", new THREE5.BufferAttribute(uv, 2));
        }
        o.castShadow = n !== "face" && n !== "metal" && n !== "string";
        o.receiveShadow = true;
        o.frustumCulled = false;
        this.m[n] = o;
      }
    });
    this.fuzz = [];
    const fur = (names, src, fu, o = {}) => {
      const m = patch(new THREE5.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: true }), { fur: fu, rim: 0.3, soft: 0.14, ...o, share: { uPop: src.userData.u.uPop, uPopC: src.userData.u.uPopC, uShade: src.userData.u.uShade, ...o.pat ? { uPat: src.userData.u.uPat, uPatC: src.userData.u.uPatC, uPatK: src.userData.u.uPatK, uCut: src.userData.u.uCut, uIn: src.userData.u.uIn } : {} } });
      m.color = src.color;
      for (const n of names) {
        const q = this.m[n], f = new THREE5.SkinnedMesh(shellGeo(q.geometry, fu.n, fu.useB), m);
        f.bind(q.skeleton, q.bindMatrix);
        f.position.copy(q.position);
        f.quaternion.copy(q.quaternion);
        f.scale.copy(q.scale);
        f.frustumCulled = false;
        f.receiveShadow = true;
        f.renderOrder = 1;
        q.parent.add(f);
        f.userData.n = n;
        this.fuzz.push([q, f]);
      }
    };
    const cf = { len: 0.026, freq: 138, n: this.big ? 7 : 6, useB: true };
    fur(["coat", "collar", "sleeveL", "sleeveR", "sweater", "swSlvL", "swSlvR"], this.mat.coat, cf, { pat: 1, br: this.uBr });
    fur(["hoodDown"], this.mat.hoodD, cf);
    fur(["hoodUp"], this.mat.hoodU, cf);
    fur(["hair"], this.mat.hair, { len: 0.01, freq: 140, n: this.big ? 5 : 4, useB: false }, { lock: 1, sway: this.uSway, hood: this.uHood, hat: this.uHat });
    fur(["ahoge"], this.mat.ahoge, { len: 0.01, freq: 125, n: 5, useB: false }, { lock: 1 });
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
    this.setOutfit(this.outfit);
    this.wear();
    this.pose(0);
    this.face.draw(this.faceState(0));
    this.ready = true;
    if (this.cat && !this.room3) {
      this.room3 = new Room(this.pl);
      this.scene.add(this.room3.g);
      this.room3.g.visible = false;
    }
    this.setDecor(this.decor);
    this.resize();
    await this.compile();
  }
  // ---------- เตรียมของล่วงหน้า ให้เปลี่ยนชุดหรือท่าได้โดยภาพไม่ค้าง ----------
  // 1) compile: ส่ง shader ทุกแบบไปคอมไพล์ขนานตอนโหลด  2) warmStep: หลังเริ่มเล่น ทยอยปั้นและวาดของที่ยังไม่เคยขึ้นจอ เฟรมละชิ้น
  async compile() {
    const m = this.m, sw = new THREE5.Group(), g = new THREE5.PlaneGeometry(0.1, 0.1), n = g.attributes.position.count;
    g.setAttribute("aBake", new THREE5.BufferAttribute(new Float32Array(n * 4).fill(1), 4));
    g.setAttribute("aSh", new THREE5.BufferAttribute(new Float32Array(n), 1));
    for (const M of Object.values(this.wearM)) for (const q of new Set(Object.values(M))) sw.add(new THREE5.Mesh(g, q));
    const go = async (o) => {
      let t;
      await Promise.race([this.renderer.compileAsync(o, this.cam, this.scene), new Promise((r) => t = setTimeout(r, 4e3))]);
      clearTimeout(t);
    };
    const all = [this.root, sw, this.ground, this.blob, this.wand, this.toyG, this.line];
    if (this.cat) all.push(this.cat.root, this.catBlob, this.room3.g);
    for (const o of all) await go(o);
    this.rain(true);
    await go(this.root);
    this.rain(this.outfit.top === "raincoat");
    for (const n2 of ["stripe", "dot", "check", "star", "heart", "cloud"]) this.renderer.initTexture(patternTex(n2));
    const jobs = this.jobs = [], one2 = (...o) => jobs.push(() => this.warmDraw(o));
    for (const k in m) one2(m[k]);
    for (const [, f] of this.fuzz) one2(f);
    one2(this.console);
    one2(this.pillow);
    one2(this.wand, this.toyG, this.line);
    one2(this.phones);
    jobs.push(() => {
      this.rain(true);
      this.warmDraw([m.coat, m.hoodDown, m.hoodUp]);
      this.rain(this.outfit.top === "raincoat");
    });
    for (const s of CATALOG) if (MAKE[s.key]) {
      for (const i of s.items) if (i.id !== "none") for (const big of s.key === "neck" || s.key === "back" ? [0, 1] : [0]) jobs.push(...this.build(s.key, i.id, big));
    }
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
    const key = `${k}:${id}${big}`, W = this.worn;
    return [
      () => {
        if (W[key]) return;
        const o = W[key] = MAKE[k](id, big, this.wearM, this.chestW.y);
        o.visible = false;
        o.traverse((q) => {
          q.frustumCulled = false;
        });
        this.b[k === "hat" || k === "glasses" ? "head" : "chest"].add(o);
        if (this.thinK) this.thinWear(this.thinK);
      },
      () => {
        const o = W[key];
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
    const f = this.jobs?.shift();
    if (f) f();
    if (this.jobs && !this.jobs.length) this.warmed = true;
  }
  warmDraw(L) {
    const r = this.renderer, was = [], lay = [];
    for (const o of L) {
      for (let q = o; q; q = q.parent) {
        was.push([q, q.visible]);
        q.visible = true;
      }
      o.traverse((q) => {
        if (q.isMesh || q.isLine || q.isSprite) {
          q.layers.enable(5);
          lay.push(q);
        }
      });
    }
    this.scene.traverse((q) => {
      if (q.isLight) q.layers.enable(5);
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
    for (const q of lay) q.layers.disable(5);
    for (const [q, v] of was.reverse()) q.visible = v;
  }
  rig() {
    const w = (n) => {
      const v = V3(0, 0, 0);
      for (let o = this.b[n]; o && o.isBone; o = o.parent) v.add(o.userData.r);
      return v;
    }, basis = (d, n) => {
      const x = d.clone().normalize(), z = n.clone().addScaledVector(x, -n.dot(x)).normalize();
      return new THREE5.Quaternion().setFromRotationMatrix(new THREE5.Matrix4().makeBasis(x, V3().crossVectors(z, x), z));
    };
    this.basis = basis;
    this.chestW = w("chest");
    this.arm = {};
    for (const k of ["L", "R"]) {
      const S = w("arm" + k), E = w("fore" + k), W = w("hand" + k), u = E.clone().sub(S), v = W.clone().sub(E), n = V3().crossVectors(u, v).normalize();
      this.arm[k] = { S, a: u.length(), b: v.length(), qu: basis(u, n).invert(), qv: basis(v, n).invert(), sg: k === "L" ? 1 : -1 };
    }
  }
  ik(k, x, y, z, ex, ey, ez, hx, hy, hz, sh) {
    const A = this.arm[k], s = A.sg, S = A.S, d = V3(x * s, y, z).sub(S), l = clamp(d.length(), 0.08, (A.a + A.b) * 0.995);
    d.normalize();
    const c = clamp((A.a * A.a + l * l - A.b * A.b) / (2 * A.a * l), -1, 1), q = V3(ex * s, ey, ez);
    q.addScaledVector(d, -q.dot(d)).normalize();
    const E = d.clone().multiplyScalar(c * A.a).addScaledVector(q, Math.sqrt(1 - c * c) * A.a), v = d.clone().multiplyScalar(l).sub(E), n = V3().crossVectors(E, v).normalize();
    const Q = this.basis(E, n).multiply(A.qu), R = this.basis(v, n).multiply(A.qv), b = this.b;
    b["arm" + k].quaternion.copy(Q);
    b["arm" + k].position.copy(b["arm" + k].userData.r);
    b["arm" + k].position.y += sh;
    b["fore" + k].quaternion.copy(Q.clone().invert().multiply(R));
    b["hand" + k].rotation.set(hx, hy * s, hz * s);
    const am = this.cur.aim;
    if (am > 0.01) {
      const T = this.basis(V3(0, 0.93, 0.36), V3(-s, 0, 0)).multiply(this.basis(V3(0, -1, 0), V3(-s, 0, 0)).invert());
      b["hand" + k].quaternion.slerp(R.clone().invert().multiply(T), am);
    }
  }
  // นิ้ว: op แบ, gr กำ, pt ชูสองนิ้ว (0-1) ผสมกันได้ ขยับเองเบาๆ
  fingers(k, op, gr, pt) {
    const b = this.b, g = k === "L" ? 1 : -1, t = this.time;
    for (let i = 0; i < 4; i++) {
      let a = lerp(0.36 + 0.07 * i, 0.05, op), q = SPLAY[i] * 0.9 * (1 - op);
      a = lerp(a, 1.42, gr);
      if (pt) {
        a = lerp(a, i < 2 ? 0.02 : 1.62, pt);
        q = lerp(q, [-0.1, 0.16, 0.05, 0.3][i], pt);
      }
      a += sin(t * (0.8 + i * 0.13) + i * 1.7 + g) * 0.035 * (1 - gr);
      b[`f${i}a${k}`].rotation.set(q, 0, -a * g);
      b[`f${i}b${k}`].rotation.z = -a * 1.12 * g;
    }
    const h = lerp(0.28, 0.02, op) + gr * 0.55 + pt * 0.75;
    b["f4a" + k].rotation.set(pt * 0.5 + gr * 0.2, -h * g, 0);
    b["f4b" + k].rotation.y = -h * 0.8 * g;
  }
  props() {
    const std = (c2, r = 0.35, o = {}) => new THREE5.MeshPhysicalMaterial({ color: c2, roughness: r, clearcoat: 0.5, clearcoatRoughness: 0.3, ...o }), add = (g2, m, p, x, y2, z, rx = 0) => {
      const o = new THREE5.Mesh(g2, m);
      o.position.set(x, y2, z);
      o.rotation.x = rx;
      o.castShadow = true;
      p.add(o);
      return o;
    };
    const c = this.console = new THREE5.Group(), body = std("#63dcdc", 0.35, { emissive: "#2aa6b4", emissiveIntensity: 0.25 }), dk = std("#2b3448", 0.2), y = std("#ffd35c"), pk = std("#ff8fa3");
    add(new RoundedBoxGeometry3(0.33, 0.17, 0.042, 5, 0.021), body, c, 0, 0, 0);
    add(new RoundedBoxGeometry3(0.18, 0.125, 8e-3, 3, 4e-3), dk, c, 0, 0, -0.021);
    const cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 88;
    this.scr = cv.getContext("2d");
    this.scrT = new THREE5.CanvasTexture(cv);
    this.scrT.colorSpace = THREE5.SRGBColorSpace;
    const sc = add(new THREE5.PlaneGeometry(0.16, 0.108), new THREE5.MeshBasicMaterial({ map: this.scrT }), c, 0, 0, -0.0255);
    sc.rotation.y = PI;
    sc.castShadow = false;
    const btn = new THREE5.CylinderGeometry(95e-4, 0.0105, 0.01, 20);
    [[-0.128, 0.022, y], [-0.128, -0.018, pk], [-0.108, 2e-3, dk], [-0.148, 2e-3, dk]].forEach(([a, b, m]) => add(btn, m, c, a, b, -0.024, PI / 2));
    add(new THREE5.CylinderGeometry(0.018, 0.02, 0.016, 24), dk, c, 0.128, 0.012, -0.026, PI / 2);
    const heart = new THREE5.Shape();
    heart.moveTo(0, -0.026);
    heart.bezierCurveTo(-0.05, 4e-3, -0.03, 0.036, 0, 0.014);
    heart.bezierCurveTo(0.03, 0.036, 0.05, 4e-3, 0, -0.026);
    add(new THREE5.ExtrudeGeometry(heart, { depth: 4e-3, bevelEnabled: true, bevelSize: 2e-3, bevelThickness: 2e-3, bevelSegments: 3 }), std("#ffffff", 0.3), c, 0, 0, 0.02);
    add(new THREE5.CapsuleGeometry(8e-3, 0.05, 6, 12), y, c, -0.11, 0.083, 0).rotation.z = PI / 2;
    add(new THREE5.CapsuleGeometry(8e-3, 0.05, 6, 12), y, c, 0.11, 0.083, 0).rotation.z = PI / 2;
    c.position.set(0, 0.775 - this.chestW.y, 0.395);
    c.rotation.x = 0.55;
    this.b.chest.add(c);
    c.visible = false;
    const g = new THREE5.SphereGeometry(1, 56, 40), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      let a = P.getX(i), b = P.getY(i), d = P.getZ(i);
      const f = 1 / Math.pow(abs(a) ** 3.2 + abs(d) ** 3.2 + 1e-9, 1 / 3.2) * hypot(a, d) || 0, e = max(abs(a), abs(d));
      a *= f;
      d *= f;
      P.setXYZ(i, a * 0.5, b * (0.135 * (1 - 0.55 * e ** 4)) - 0.035 * exp(-(a * a + d * d) * 5) * (b > 0 ? 1 : 0), d * 0.36);
    }
    g.computeVertexNormals();
    this.pillow = new THREE5.Mesh(g, new THREE5.MeshPhysicalMaterial({ color: "#8fd9dd", roughness: 0.85, sheen: 0.6, sheenColor: "#ffffff" }));
    this.pillow.castShadow = this.pillow.receiveShadow = true;
    this.pillow.position.set(-0.6, 0.075, 0.02);
    this.pillow.rotation.z = 0.03;
    this.pillow.visible = false;
    this.root.add(this.pillow);
    this.wand = new THREE5.Mesh(new THREE5.CylinderGeometry(7e-3, 0.012, 1, 12).translate(0, 0.5, 0).rotateX(PI / 2), std("#4caefe"));
    this.wand.castShadow = true;
    this.toyG = new THREE5.Group();
    add(new THREE5.SphereGeometry(0.032, 24, 18), std("#ffd35c"), this.toyG, 0, 0, 0);
    for (let i = 0; i < 5; i++) {
      const f = add(new THREE5.CapsuleGeometry(0.016, 0.11, 6, 12), std(["#ff8fa3", "#4caefe", "#02d9ea", "#ffffff", "#ff8fa3"][i], 0.7, { clearcoat: 0 }), this.toyG, sin(i * 1.26) * 0.034, -0.075, cos(i * 1.26) * 0.034);
      f.scale.z = 0.35;
      f.rotation.set(cos(i * 1.26) * -0.35, 0, sin(i * 1.26) * 0.35);
    }
    this.line = new THREE5.Line(new THREE5.BufferGeometry().setAttribute("position", new THREE5.BufferAttribute(new Float32Array(39), 3)), new THREE5.LineBasicMaterial({ color: "#0b2d52", transparent: true, opacity: 0.55 }));
    this.line.frustumCulled = false;
    this.scene.add(this.wand, this.toyG, this.line);
    const h = this.phones = new THREE5.Group(), hm = this.phoneMat = std("#5bbfd6", 0.4), soft = std("#f4f7ff", 0.8, { clearcoat: 0 });
    const band = add(new THREE5.TorusGeometry(0.5, 0.026, 14, 64, PI), hm, h, 0, 0, 0);
    band.scale.set(1, 1.02, 1.5);
    for (const s of [-1, 1]) {
      const q = new THREE5.Group();
      q.position.set(s * 0.475, -0.045, 0);
      q.rotation.z = -s * PI / 2;
      h.add(q);
      add(new THREE5.CylinderGeometry(0.098, 0.108, 0.05, 36), hm, q, 0, 0.03, 0);
      add(new THREE5.TorusGeometry(0.078, 0.034, 14, 36), soft, q, 0, -4e-3, 0, PI / 2);
      add(new THREE5.CylinderGeometry(0.055, 0.055, 8e-3, 32), soft, q, 0, 0.057, 0);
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
      this.room3 = new Room(this.pl);
      this.scene.add(this.room3.g);
    }
    if (this.room3) {
      this.room3.g.visible = !!d;
      if (this.thinK) this.room3.thin(this.thinK + 1);
    }
    this.showCat = !!(d && this.cat);
    if (this.cat) this.cat.root.visible = this.catBlob.visible = this.showCat;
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
  // ---------- ชุด ----------
  // คืน Promise ที่จบเมื่อชุดขึ้นจอแล้ว · เปลี่ยนแค่บางช่องก็ทำแค่ช่องนั้น
  setOutfit(o) {
    const was = this.outfit, f = this.outfit = tidy({ ...was, ...o }), ch = new Set(Object.keys(f).filter((k) => f[k] !== was[k])), any = (...k) => !this.dressed || k.some((x) => ch.has(x));
    if (!this.mat || this.dressed && !ch.size) return Promise.resolve();
    const m = this.mat, set = (k, c) => m[k].color.set(c);
    if (any("coat")) {
      for (const k of ["coat", "hoodD", "hoodU"]) set(k, f.coat);
      set("string", new THREE5.Color(f.coat).lerp(new THREE5.Color("#ffffff"), 0.55));
    }
    if (any("pants")) set("pants", f.pants);
    if (any("boots")) {
      set("boots", f.boots);
      set("sneak", f.boots);
    }
    if (any("hair")) {
      set("hair", f.hair);
      set("ahoge", f.hair);
    }
    if (any("accent2")) this.phoneMat.color.set(f.accent2 || "#5bbfd6");
    if (any("coat", "boots", "pants")) for (const k of ["coat", "hoodD", "hoodU", "boots", "sneak", "pants"]) {
      const c = m[k].color, l = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
      m[k].userData.u.uShade.value.set(k === "pants" ? "#8a8fae" : "#a3aed2").lerp(c.clone().lerp(new THREE5.Color("#5a5f92"), 0.45), ss(0.75, 0.25, l) * 0.5);
    }
    if (any("top", "bottom", "pattern", "patternColor")) {
      const u = m.coat.userData.u;
      u.uPatK.value = f.pattern === "none" ? 0 : 1;
      if (f.pattern !== "none") u.uPat.value = patternTex(f.pattern);
      else u.uPat.value ??= patternTex("dot");
      u.uPatC.value.set(f.patternColor);
      u.uCut.value = f.bottom === "overalls" && !HOODED.has(f.top) ? 0.565 : 0;
      u.uIn.value = u.uCut.value ? f.top === "sweater" ? 0.024 : 6e-3 : 0;
      this.rain(f.top === "raincoat");
    }
    const M = this.wearM;
    for (const [k, c] of [["hat", "hatColor"], ["neck", "neckColor"], ["back", "backColor"], ["glasses", "glassColor"]]) if (any(c)) {
      M[k].main.color.set(f[c]);
      M[k].furMain.color.set(f[c]);
    }
    this.face.iris = f.eyes;
    const piece = CATALOG.some((s) => ch.has(s.key));
    if (any("top", "hat", "glasses", "neck", "back")) this.dress();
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
    this.wear();
    return this.wants.size ? new Promise((r) => {
      const d = this.done;
      this.done = () => {
        this.done = () => {
        };
        d();
        r();
      };
    }) : Promise.resolve();
  }
  get hooded() {
    return this.outfit.hood && HOODED.has(this.outfit.top);
  }
  // สวมของ: ชิ้นที่ยังไม่พร้อมจะแทรกคิวเตรียมก่อน ระหว่างนั้นใส่ของเดิมไว้ ตัวละครขยับต่อได้
  dress() {
    const f = this.outfit, thick = HOODED.has(f.top) ? 1 : 0, W = this.worn, S = this.shown ??= {};
    this.wants.clear();
    for (const k of ["hat", "glasses", "neck", "back"]) {
      const id = f[k], big = k === "neck" || k === "back" ? thick : 0, key = id === "none" ? null : `${k}:${id}${big}`;
      if (key && !W[key]?.hot) {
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
        W[S[k]].visible = false;
        W[S[k]].scale.setScalar(1);
      }
      S[k] = key;
      this.pops = (this.pops || []).filter((p) => p.k !== k);
      if (key) {
        W[key].visible = true;
        if (this.ready && !this.sync) this.pops.push({ k, o: W[key], t: 0 });
      }
    }
    this.hatOn = S.hat && HATS[S.hat.slice(4, -1)].cover ? 1 : 0;
    this.wing = S.back ? W[S.back].wing : null;
    this.tail = S.neck ? W[S.neck].tail : null;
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
    for (const q in this.worn) this.worn[q].traverse((o) => {
      const p = o.geometry?.userData.per;
      if (p) o.geometry.setDrawRange(0, p * k);
    });
  }
  wear() {
    const s = this.sp, m = this.m, u = s.hood, f = this.outfit, big = HOODED.has(f.top), sn = f.shoes === "sneakers", vis = (on, ...n) => {
      for (const k of n) m[k].visible = on;
    };
    vis(big, "coat", "collar", "sleeveL", "sleeveR", "metal", "string");
    vis(f.top === "sweater", "sweater", "swSlvL", "swSlvR");
    vis(f.top === "tee", "tee", "teeSlvL", "teeSlvR", "armL", "armR");
    vis(f.bottom === "long", "pants");
    vis(f.bottom === "shorts", "shorts");
    vis(f.bottom === "overalls", "overall");
    vis(f.bottom === "shorts" || sn, "legs");
    vis(!sn, "bootL", "bootR");
    vis(sn, "sneakL", "sneakR");
    m.hoodUp.visible = u > 0.04;
    m.hoodDown.visible = big && u < 0.5;
    this.mat.hoodU.userData.u.uPop.value = clamp(u, 0.05, 1.12);
    this.mat.hoodD.userData.u.uPop.value = clamp(1 - u * 0.9, 0.55, 1);
    this.uHood.value = u > 0.55 ? 1 : 0;
    const hk = this.shown?.hat, hat = u < 0.5 && hk ? this.worn[hk] : null;
    if (hk) this.worn[hk].visible = !!hat;
    const c = hat && this.hatOn;
    m.ahoge.visible = u < 0.5 && !c && !(hat && hk === "hat:crown0");
    this.uHat.value.set(cos(0.2), sin(0.2), cos(0.2) * 1.625 - sin(0.2) * 0.025, c ? 1 : 0);
    this.syncFuzz();
    this.phones.visible = s.phones > 0.03;
    this.phones.scale.setScalar(max(0.01, s.phones) * (u > 0.5 ? 1.125 : c ? 1.1 : 1));
  }
  syncFuzz() {
    const wet = this.outfit.top === "raincoat";
    for (const [q, f] of this.fuzz) f.visible = q.visible && !(wet && /^(coat|collar|sleeve|hood)/.test(f.userData.n));
  }
  // ---------- พฤติกรรม ----------
  go(n, { keep = false } = {}) {
    if (["desk", "petcat", "playcat", "chase", "nap"].includes(n)) return this.play(n);
    this.endScene();
    if (!keep) this.queue = [];
    if (n === "sleep" && this.state !== "sleep" && !SITTING.has(this.state)) {
      this.queue.unshift("sleep");
      n = "sit";
    }
    this.enter(n);
  }
  enter(n) {
    if (!POSES2[n]) return;
    this.bl.start(BLEND[n] ?? 0.45);
    if (this.seat && n !== "desk") this.leaveSeat();
    this.prev = this.state;
    this.state = n;
    this.st = 0;
    this.win = false;
    this.hold = n === "idle" ? rand(2, 4.5) : n === "sit" && this.queue[0] === "sleep" ? 0.9 : n === "sleep" ? rand(24, 34) : LOOP[n] ?? rand(10, 17);
    if (n !== "walk") {
      this.target = null;
      this.tyaw = n === "desk" ? PI / 2 + 0.16 : 0;
    }
    this.emitT = n === "sleep" ? 1.3 : n === "game" ? 2.2 : 0.15;
    this.onState?.(n);
  }
  leaveSeat() {
    const p = this.pos;
    this.seat = false;
    this.arc = { t: 0, d: 0.5, x0: p.x, y0: p.y, z0: p.z, x1: clamp(p.x - 0.1, ...this.bound), y1: 0, z1: 0.25, h: 0.16 };
  }
  endScene() {
    const s = this.duo;
    this.duo = null;
    this.then = null;
    if (s) this.cat?.free();
  }
  play(n) {
    this.queue = [];
    this.endScene();
    const cat = this.cat, B = this.bound;
    if (n === "desk") {
      if (!this.room3 || !this.decor) return this.go("game");
      if (this.seat) return;
      const s2 = this.room3.seat();
      return this.walkTo(s2.x - 0.12, false, s2.z + 0.42, () => {
        this.arc = { t: 0, d: 0.55, x0: this.pos.x, y0: 0, z0: this.pos.z, x1: s2.x - 0.04, y1: s2.y - 0.055, z1: s2.z, h: 0.3 };
        this.enter("desk");
        this.seat = true;
      });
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
    const s = this.side = this.pos.x > 0.15 ? -1 : 1, off = n === "petcat" ? 0.57 : 1.02, x0 = clamp(this.pos.x, B[0] + (s < 0 ? off - 0.4 : 0), B[1] - (s > 0 ? off - 0.4 : 0));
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
          const loop = () => {
            cat.enter(++i % 3 ? "bat" : "pounce");
            if (cat.state === "bat") cat.hold = rand(1.4, 2.6);
          };
          cat.busy = { loop };
          loop();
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
    if (!this.auto) {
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
    if (this.decor && Math.random() < 0.34) return this.play(this.showCat ? pick(["desk", "petcat", "playcat", "playcat", "chase", "nap"]) : "desk");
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
      const a = rand(-1, 1), dx = a * p.s * 0.62, up = p.s * rand(0.35, 0.75), T = one2 ? "translate(-50%,-50%) " : "translate(-50%,-50%) ";
      const an = e.animate([{ transform: T + `translate(${dx * 0.25}px,${p.s * 0.1}px) scale(.2) rotate(${a * -20}deg)`, opacity: 0, easing: "cubic-bezier(.2,1.5,.4,1)" }, { transform: T + `translate(${dx * 0.8}px,${-up * 0.62}px) scale(1.12) rotate(${a * 14}deg)`, opacity: 1, offset: 0.3, easing: "cubic-bezier(.3,0,.6,1)" }, { transform: T + `translate(${dx}px,${-up * 0.85}px) scale(1) rotate(${a * 6}deg)`, opacity: 1, offset: 0.65 }, { transform: T + `translate(${dx * 1.1}px,${-up * 1.35}px) scale(.8) rotate(${a * -8}deg)`, opacity: 0 }], { duration: rand(1250, 1800), delay: i * 65, fill: "both" });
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
    const q = v.clone().project(this.cam);
    return { x: (q.x + 1) / 2 * this.W, y: (1 - q.y) / 2 * this.H };
  }
  headScreen() {
    const h = this.b.head.localToWorld(V3(0, 0.72, 0)), c = this.b.head.localToWorld(V3(0, 0.3, 0)), a = this.screen(c), u = this.screen(c.clone().add(V3(0, this.scale, 0))), t = this.screen(h);
    return { x: t.x, y: t.y, s: abs(a.y - u.y) };
  }
  // ---------- แตะ ลาก หมุน ----------
  hit(x, y) {
    const n = new THREE5.Vector2(x / this.W * 2 - 1, 1 - y / this.H * 2), r = new THREE5.Raycaster();
    r.setFromCamera(n, this.cam);
    const b = this.b, S = [["face", b.head, 0, 0.13, 0.2, 0.17], ["head", b.head, 0, 0.38, -0.04, 0.47], ["belly", b.chest, 0, 0.02, 0, 0.36], ["hand", b.foreL, 0, -0.08, 0, 0.15], ["hand", b.foreR, 0, -0.08, 0, 0.15], ["feet", b.shinL, 0, -0.12, 0.02, 0.17], ["feet", b.shinR, 0, -0.12, 0.02, 0.17]];
    if (this.showCat) {
      const c = this.cat;
      S.push(["cat", c.b.chead, 0, 0.06, 0.05, 0.24], ["cat", c.b.cbody, 0, 0, 0.06, 0.21], ["cat", c.b.crear, 0, 0, -0.05, 0.2]);
    }
    let best = null, bd = 1e9;
    const s = new THREE5.Sphere(), o = V3();
    for (const [k, bn, a, c, d, R] of S) {
      s.center.copy(bn.localToWorld(V3(a, c, d)));
      s.radius = R * this.scale;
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
    const r = new THREE5.Raycaster();
    r.setFromCamera(new THREE5.Vector2(x / this.W * 2 - 1, 1 - y / this.H * 2), this.cam);
    const n = V3(this.cam.position.x - ps.x, 0, this.cam.position.z - ps.z).normalize(), o = V3();
    r.ray.intersectPlane(new THREE5.Plane().setFromNormalAndCoplanarPoint(n, ps), o);
    return o;
  }
  input() {
    const c = this.canvas, P = /* @__PURE__ */ new Map(), on = (t, n, f, o) => {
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
      P.set(e.pointerId, [x, y]);
      if (P.size === 2) {
        const [a, b] = [...P.values()];
        pinch = hypot(a[0] - b[0], a[1] - b[1]);
        d = null;
        if (this.held) this.drop();
        return;
      }
      const h = this.hit(x, y);
      if (!h && this.fixed) return;
      d = { id: e.pointerId, h, x, y, x0: x, y0: y, t: performance.now(), mv: false, vx: 0 };
      c.setPointerCapture?.(e.pointerId);
    });
    on(c, "pointermove", (e) => {
      const [x, y] = at(e);
      if (e.pointerType === "mouse" && !d) {
        this.ptr = [x, y, this.time];
        c.style.cursor = this.ready && this.hit(x, y) ? "grab" : "";
      }
      if (P.has(e.pointerId)) P.set(e.pointerId, [x, y]);
      if (P.size === 2 && !this.fixed) {
        const [a, b] = [...P.values()], l = hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) this.zoom(pinch / l);
        pinch = l;
        return;
      }
      if (!d || d.id !== e.pointerId) return;
      if (!d.mv && hypot(x - d.x0, y - d.y0) > 7) {
        d.mv = true;
        if (d.h === "cat") {
          const k = this.cat, w = this.plane(d.x0, d.y0, k.pos);
          if (this.duo) {
            this.endScene();
            if (SITTING.has(this.state)) this.hold = this.st + 1;
          }
          k.busy = null;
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
        if (d.h === "cat") {
          if (this.cat.held) Object.assign(this.cat.held, { x, y });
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
      P.delete(e.pointerId);
      pinch = 0;
      if (!d || d.id !== e.pointerId) return;
      if (this.cat?.held) {
        this.cat.held = null;
        this.cat.falling = true;
        this.cat.vel.x *= 0.3;
      } else if (d.mv && this.held) this.drop();
      else if (d.mv) this.view.tyaw -= d.vx * 0.05;
      else if (e.type === "pointerup") {
        if (d.h === "cat") this.cat.react();
        else if (d.h) this.react(d.h);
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
    });
    on(c, "touchstart", (e) => {
      const [x, y] = at(e.touches[0]);
      if (this.ready && this.hit(x, y)) e.preventDefault();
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
    const p = { ...REST2 }, bare = !HOODED.has(this.outfit.top);
    if (bare) Object.assign(p, RELAX);
    POSES2[this.state](this.st, p, this);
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
    this.pillow.visible = c.pil > 0.02;
    this.pillow.scale.setScalar(max(0.01, ss(0, 0.7, c.pil)));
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
    const T = this.tr ??= { e: f.eye, m: f.mouth, te: 1, tm: 1 };
    if (f.eye !== T.e && T.te >= 1) {
      T.te = 0;
      T.sw = false;
    }
    if (f.mouth !== T.m && T.tm >= 1) {
      T.tm = 0;
      T.sm = false;
    }
    T.te = min(1, T.te + dt / 0.24);
    T.tm = min(1, T.tm + dt / 0.22);
    if (T.te > 0.38 && !T.sw) {
      T.e = f.eye;
      T.sw = true;
    }
    if (T.tm > 0.32 && !T.sm) {
      T.m = f.mouth;
      T.sm = true;
    }
    const pe = T.te < 0.38 ? 1 - T.te / 0.38 : ss(0.38, 1, T.te), back = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2, pm = T.tm < 0.32 ? 1 - T.tm / 0.32 : back((T.tm - 0.32) / 0.68);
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
    return { ...f, eye: T.e, mouth: T.m, lx: this.look[0], ly: this.look[1], blink: max(this.blink, 1 - pe), pop: pe, mpop: clamp(pm, 0, 1.2), t: this.state === "dizzy" ? this.st : 0 };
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
        if (d < 0.03) {
          this.target = null;
          this.next();
        }
      } else if (!this.seat) ps.y += (fl - ps.y) * min(1, dt * 18);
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
      const q = this.headScreen();
      lx = clamp((this.ptr[0] - q.x) / (this.W * 0.4), -1, 1);
      ly = clamp((this.ptr[1] - q.y - q.s * 0.4) / (this.H * 0.4), -1, 1);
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
        this.emitAt(this.cat.head(), "cat", 2);
        this.emitT = 1.6;
      } else if (this.state === "desk") {
        this.emit("desk", 1);
        this.emitT = 4;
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
    this.night = lerp(this.night || 0, max(this.dark, this.state === "sleep" ? 1 : 0), 1 - exp(-dt * 1.6));
    this.key.intensity = lerp(0.84, 0.5, this.night);
    this.scene.environmentIntensity = lerp(0.56, 0.4, this.night);
    this.key.color.set("#fff6ee").lerp(this.moon ??= new THREE5.Color("#b9ccff"), this.night);
    this.pose(dt);
    if (this.showCat) {
      const k = this.cat;
      k.lookAt = this.duo === "playcat" && this.state === "playcat" ? this.toyP : k.state === "sit" || k.state === "stand" ? this.headW ??= V3() : null;
      if (this.headW) this.b.head.getWorldPosition(this.headW);
      k.step(dt);
    }
    this.toy(dt);
    this.room3 && this.decor && this.room3.step(this.time, this.night, this.state === "desk", this.cam.position.z);
    this.face.draw(this.faceState(dt));
    this.wear();
    this.place(dt);
    if (this.console.visible) this.drawScreen();
  }
  toy(dt) {
    const w = this.cur.wand, T = this.wand;
    T.visible = this.toyG.visible = this.line.visible = w > 0.03 && this.showCat;
    if (!T.visible) {
      this.toyP = null;
      return;
    }
    const s = this.side, H = this.b["hand" + (s > 0 ? "L" : "R")].getWorldPosition(V3()), t = this.time, tip = H.clone().add(V3(s * 0.42, 0.4 + sin(t * 2.3) * 0.05, 0.16 + sin(t * 1.7) * 0.08).multiplyScalar(w));
    T.position.copy(H);
    T.lookAt(tip);
    T.scale.set(1, 1, H.distanceTo(tip));
    const P = this.toyP ??= tip.clone().add(V3(0, -0.4, 0)), v = this.toyV ??= V3(0, 0, 0);
    v.y -= 6 * dt;
    v.multiplyScalar(exp(-dt * 1.6));
    P.addScaledVector(v, dt);
    const d = P.clone().sub(tip), l = d.length(), R = 0.42;
    if (l > R) {
      d.multiplyScalar(R / l);
      const q2 = tip.clone().add(d);
      v.add(q2.clone().sub(P).multiplyScalar(min(1, dt * 8) / max(dt, 4e-3)));
      P.copy(q2);
    }
    v.clampLength(0, 4);
    P.y = max(P.y, 0.09);
    if (this.cat.state === "bat" && P.distanceTo(this.cat.head()) < 0.34 && Math.random() < dt * 5) v.add(V3(-s * -1, 1.3, rand(-0.6, 0.6)));
    this.toyG.position.copy(P);
    this.toyG.rotation.set(v.z * 0.4, t * 1.5, -v.x * 0.4);
    this.toyG.scale.setScalar(w);
    const q = this.line.geometry.attributes.position;
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      q.setXYZ(i, lerp(tip.x, P.x, u), lerp(tip.y, P.y, u) - sin(u * PI) * max(0, R - l) * 0.4, lerp(tip.z, P.z, u));
    }
    q.needsUpdate = true;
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
    const q = clamp(1 - up * 0.55, 0.15, 1) * s;
    this.blob.scale.set(lerp(1.15, 2.1, lay) * q, lerp(1, 1.05, lay) * q, 1);
    this.blob.material.opacity = clamp(1 - up * 0.7, 0.12, 1) * 0.85;
    if (this.showCat) {
      const k = this.cat, q2 = clamp(1 - k.pos.y * 0.8, 0.2, 1);
      this.catBlob.position.set(k.pos.x, 0.039, k.pos.z);
      this.catBlob.scale.set(0.72 * q2, 0.72 * q2, 1);
      this.catBlob.material.opacity = 0.7 * q2;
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
      v.x += (p.x * lerp(this.decor ? clamp(1.5 - this.cam.aspect, 0.25, 0.9) : 0.35, 1, this.state === "sleep" ? 1 : 0) - v.x) * (1 - exp(-dt * 2.2));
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
  }
  resume() {
    this.paused = false;
    this.last = 0;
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
    const T = Math.tan(this.cam.fov * PI / 360);
    let half, far = 0;
    if (this.room) {
      const vh = 2.08 / this.room.height, d = vh / 2 / T, y = (this.room.floor - 0.5) * vh;
      this.cam.position.set(0, y + (this.decor ? 0.1 : 0.05) * d, d);
      this.cam.lookAt(0, y, 0);
      half = vh * this.cam.aspect / 2;
      far = half * (1 + 1.75 / d) * 1.06;
    } else half = this.view.tdist * this.fit * T * this.cam.aspect;
    if (this.decor && this.room3) this.room3.layout(this.fixed ? clamp(half, 1.55, 2.45) : 2.45, this.fixed, far);
    const b = this.decor ? this.fixed ? clamp(half - 0.95, 0.35, 1.25) : 1.25 : clamp(half - 0.5, 0.12, 2.6);
    this.bound = [-b, b];
    if (!this.held) this.pos.x = clamp(this.pos.x, -b, b);
    this.cam.updateProjectionMatrix();
    if (this.ready && (this.sync || this.paused || !this.raf)) this.draw();
  }
  draw() {
    this.renderer.render(this.scene, this.cam);
  }
  start() {
    this.resize();
    this.place(1);
    this.scene.updateMatrixWorld(true);
    this.sync = false;
    this.last = 0;
    let n = 0;
    const loop = (t) => {
      this.raf = requestAnimationFrame(loop);
      if (document.hidden || this.paused) {
        this.last = 0;
        return;
      }
      if (!this.last) {
        this.last = t;
        return;
      }
      const raw = t - this.last;
      if (this.fps && raw < 1e3 / this.fps - 4) return;
      this.last = t;
      if (!this.canvas.isConnected) return;
      this.step(clamp(raw / 1e3, 1e-3, 0.05));
      if (!this.warmed && (++n % 2 || this.wants.size)) this.warmStep();
      this.draw();
      this.tune(raw);
    };
    this.raf = requestAnimationFrame(loop);
  }
  // วัดเฟรมจริง ถ้าเครื่องเริ่มไม่ไหวค่อยลดความละเอียด ให้ลื่นไว้ก่อน
  thin(k) {
    if (this.thinK && this.thinK <= k) return;
    this.thinK = k;
    for (const [, f] of this.fuzz) f.geometry.setDrawRange(0, f.geometry.userData.per * k);
    this.thinWear(k);
    this.room3?.thin(k + 1);
    if (k < 4) this.cat?.lite();
  }
  // ลดชั้นขนเมื่อจอเล็กหรือเครื่องช้า
  tune(ms) {
    if (ms > 250 || !this.warmed || this.fps) return;
    this.ft.push(ms);
    if (this.ft.length < 75) return;
    const a = this.ft.sort((x, y) => x - y), m = a[37];
    this.ft = [];
    this.rate = 1e3 / m;
    if (m > 19.5 && this.dpr > 0.9) {
      this.dpr = max(0.9, this.dpr - 0.25);
      this.slow = (this.slow || 0) + 1;
      this.resize();
    } else if (m > 19.5 && !this.lite) {
      this.lite = true;
      this.thin(3);
      if (this.big) {
        this.key.shadow.mapSize.set(1024, 1024);
        this.key.shadow.map?.dispose();
        this.key.shadow.map = null;
      }
    } else if (m < 13 && this.dpr < this.dprCap && !this.slow) {
      this.dpr = min(this.dprCap, this.dpr + 0.25);
      this.resize();
    }
  }
  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.listeners.forEach(([t, n, f]) => t.removeEventListener(n, f));
    this.renderer.dispose();
  }
};
export {
  CATALOG,
  COLORS,
  Chibi,
  DEFAULT_OUTFIT
};
