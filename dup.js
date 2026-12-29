/* dup.js — ไฟล์นี้มีใน Drive ของเราแล้วหรือยัง ใช้ก่อนอัปโหลด (app.js) และก่อนโหลดจากลิงก์ (grab.js) แค่เตือน ไม่ข้ามหรือลบอะไรให้เอง
   same = เนื้อหาตรงกันทุกไบต์ (md5 ที่ Drive คำนวณไว้) · like = ชื่อและขนาดตรงกัน แต่ไม่ได้เทียบเนื้อหา · name = ชื่อเดียวกัน แต่เนื้อหาไม่ตรงหรือเทียบไม่ได้ */
(function (root) {
const G = 'application/vnd.google-apps.', BIG = 300e6, key = s => String(s || '').normalize('NFC').trim().toLowerCase();

/* ---------- md5 ทีละก้อน เบราว์เซอร์ไม่มีให้ ใช้เทียบไฟล์เท่านั้น ไม่ใช่เรื่องความปลอดภัย ---------- */
const R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21], K = Int32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) | 0);
function md5() {
  const s = Int32Array.of(0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476), w = new Int32Array(16), tail = new Uint8Array(64); let n = 0, held = 0;
  function block(b, o) {
    for (let i = 0; i < 16; i++, o += 4) w[i] = b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24; let A = s[0], B = s[1], C = s[2], D = s[3];
    for (let i = 0; i < 64; i++) { const q = i >> 4; let f, g; if (q === 0) { f = B & C | ~B & D; g = i; } else if (q === 1) { f = D & B | ~D & C; g = 5 * i + 1 & 15; } else if (q === 2) { f = B ^ C ^ D; g = 3 * i + 5 & 15; } else { f = C ^ (B | ~D); g = 7 * i & 15; }
      const x = A + f + K[i] + w[g] | 0, r = R[q * 4 + (i & 3)]; A = D; D = C; C = B; B = B + (x << r | x >>> 32 - r) | 0; }
    s[0] += A; s[1] += B; s[2] += C; s[3] += D;
  }
  return {
    add(b) { n += b.length; let i = 0; if (held) { const k = Math.min(64 - held, b.length); tail.set(b.subarray(0, k), held); held += k; i = k; if (held < 64) return; block(tail, 0); held = 0; } for (; i + 64 <= b.length; i += 64) block(b, i); tail.set(b.subarray(i)); held = b.length - i; },
    hex() { const len = n, p = new Uint8Array((held < 56 ? 56 : 120) - held + 8); p[0] = 128; const v = new DataView(p.buffer); v.setUint32(p.length - 8, len * 8 >>> 0, true); v.setUint32(p.length - 4, Math.floor(len / 2 ** 29), true); this.add(p); return [...new Uint8Array(s.buffer)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  };
}
async function sum(file, alive = () => true) { const h = md5(), r = file.stream().getReader(); for (;;) { const { done, value } = await r.read(); if (done) return h.hex(); if (!alive()) { r.cancel(); return ''; } h.add(value); } }

/** raw = รายการไฟล์ทั้ง Drive ที่จำไว้  นับเฉพาะไฟล์ที่ผู้ใช้เป็นเจ้าของ ของที่คนอื่นแชร์มายังไม่ใช่ของเรา   hide(f) = ไฟล์ของตัวแอปเอง */
function shelf(raw, hide = () => false) {
  const sums = new Map(), sizes = new Set(), names = new Map();
  raw.forEach(f => { if (f.trashed || f.ownedByMe !== true || f.mimeType === G + 'folder' || f.mimeType === G + 'shortcut' || hide(f)) return; if (f.md5Checksum) { if (!sums.has(f.md5Checksum)) sums.set(f.md5Checksum, f); sizes.add(+f.size); } const k = key(f.name); names.has(k) ? names.get(k).push(f) : names.set(k, [f]); });
  const mate = (name, size, md5) => { const a = names.get(key(name)); if (!a) return null; const f = !md5 && size != null && a.find(x => +x.size === size); return f ? { k: 'like', f } : { k: 'name', f: a[0] }; };
  return {
    /** ไฟล์ใน Drive ของคนอื่น  คืน { k, f: ไฟล์ของเราที่ตรงกัน } หรือ null */
    drive(x) { const me = raw.get(x.id); if (me && me.ownedByMe === true && !me.trashed) return { k: 'same', f: me }; const s = x.md5Checksum && sums.get(x.md5Checksum); return s ? { k: 'same', f: s } : mate(x.name, x.mimeType && x.mimeType.startsWith(G) ? null : +x.size, x.md5Checksum); },
    /** ไฟล์ในเครื่อง  อ่านเนื้อไฟล์เฉพาะเมื่อมีไฟล์ขนาดเท่ากันใน Drive จึงไม่ช้ากับไฟล์ใหม่ส่วนใหญ่ */
    async local(file, name = file.name, alive) { if (!sizes.has(file.size) || !file.size) return mate(name, file.size, 'x'); if (file.size > BIG) return mate(name, file.size); const m = await sum(file, alive), s = sums.get(m); return s ? { k: 'same', f: s } : mate(name, file.size, m); }
  };
}
/** ตัดไฟล์ที่ซ้ำออกจากชุดที่จะส่ง โฟลเดอร์ที่ไม่เหลือไฟล์ก็ไม่ต้องสร้าง แต่โฟลเดอร์ที่ว่างมาตั้งแต่ต้นยังอยู่ */
function without(tree, drop) {
  const files = tree.files.filter(x => !drop.has(x)), has = (a, d) => a.some(x => x.dir === d || x.dir.startsWith(d + '/')); return { ...tree, files, dirs: tree.dirs.filter(d => has(files, d) || !has(tree.files, d)) };
}
const X = { md5, sum, shelf, without };
if (typeof module !== 'undefined') module.exports = X; else root.DeskDup = X;
})(typeof window === 'undefined' ? globalThis : window);
