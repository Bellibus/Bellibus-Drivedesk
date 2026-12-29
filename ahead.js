/* ahead.js — ทำให้ PDF ใหญ่เปิดไว  ตัวอ่าน PDF ขอข้อมูลทีละชิ้นต่อกันเป็นทอด ไฟล์สไลด์ 21 หน้าจึงรอกว่า 20 รอบก่อนเห็นหน้าแรก
   ไฟล์นี้อ่านสารบัญของ PDF เอง แล้วขอของที่หน้านั้นต้องใช้มาพร้อมกันก่อนที่ตัวอ่านจะถาม
   เป็นแค่การเดาล่วงหน้า: อ่านสารบัญไม่ออกก็หยุดเงียบๆ ตัวอ่านยังขอเองได้ครบเหมือนเดิม · ไม่มีคำสั่งแก้ Drive และไม่เก็บอะไรลงเครื่อง */
(function (root) {
const B = 65536, PIECE = 32, CAP = [14, 10, 2];   // ก้อนละ 64 KB · คำขอหนึ่งไม่เกิน 2 MB · ขอพร้อมกันได้เท่าไร ตามความด่วน: 0 = หน้าที่ดูอยู่  1 = สารบัญ  2 = เผื่อไว้
const txt = new TextDecoder('latin1'), str = u => txt.decode(u);

/* ---------- เนื้อไฟล์ที่โหลดมาแล้ว จำไว้ในหน่วยความจำ เปิดซ้ำไม่ต้องโหลดใหม่ ---------- */
function createShelf(max) {
  const all = new Map(); let bytes = 0;   // ลำดับใน Map = ใช้ล่าสุดอยู่ท้าย
  const drop = k => { const e = all.get(k); if (e) { bytes -= e.n; e.gone = true; all.delete(k); } };
  return {
    /** ของไฟล์นี้ (สร้างใหม่ถ้ายังไม่มี) */
    of(k) { let e = all.get(k); if (e) all.delete(k); else e = { n: 0, blocks: new Map(), whole: null }; all.set(k, e); return e; },
    /** จดว่าไฟล์นี้กินที่เพิ่ม แล้วทิ้งไฟล์ที่ไม่ได้เปิดนานสุด  ไฟล์ที่ใช้อยู่ไม่ถูกทิ้ง */
    grew(e, n) { if (e.gone) return; e.n += n; bytes += n; for (const [k, x] of all) { if (bytes <= max) break; if (x !== e) drop(k); } },
    drop, clear() { [...all.keys()].forEach(drop); }, get bytes() { return bytes; }, max
  };
}

/** อ่านไฟล์เป็นช่วง ช่วงเดียวกันขอครั้งเดียว   part(a, b) = โหลดไบต์ a ถึงก่อน b */
function createReader({ part, size, shelf, entry }) {
  const have = entry.blocks, fly = new Map(), wait = []; let on = 0, off = false;
  const last = Math.ceil(size / B), run = () => {
    while (!off && wait.length) { let k = 0; wait.forEach((j, i) => { if (j.low < wait[k].low) k = i; }); if (on >= CAP[wait[k].low]) return; go(wait.splice(k, 1)[0]); }
  };
  async function go(j) {
    on++; try { const a = j.a * B, b = Math.min(size, j.b * B), u = await part(a, b); if (u.length !== b - a) throw new Error('ได้เนื้อไฟล์มาไม่ครบ'); for (let i = j.a; i < j.b; i++) have.set(i, u.subarray(i * B - a, Math.min(u.length, (i + 1) * B - a))); shelf.grew(entry, u.length); j.ok(); }
    catch (e) { j.no(e); } finally { on--; for (let i = j.a; i < j.b; i++) fly.delete(i); run(); }
  }
  /** ให้ช่วงนี้มาอยู่ในเครื่อง  low = ความด่วน 0 ด่วนสุด 2 เผื่อไว้ */
  function need(a, b, low = 0) {
    const js = new Set(), to = Math.min(last, Math.ceil(b / B)); let j = null;
    for (let i = Math.floor(a / B); i < to; i++) {
      if (have.has(i)) { j = null; continue; }
      const f = fly.get(i); if (f) { f.low = Math.min(f.low, low); js.add(f); j = null; continue; }
      if (!j || j.b - j.a >= PIECE) { j = { a: i, b: i, low }; const x = j; j.p = new Promise((ok, no) => { x.ok = ok; x.no = no; }); j.p.catch(() => {}); wait.push(j); js.add(j); }
      j.b = i + 1; fly.set(i, j);
    }
    run(); return Promise.all([...js].map(x => x.p));
  }
  function cut(a, b) { const out = new Uint8Array(b - a); for (let i = Math.floor(a / B); i * B < b; i++) { const u = have.get(i), s = i * B, f = Math.max(a, s); out.set(u.subarray(f - s, Math.min(b, s + B) - s), f - a); } return out; }
  return {
    size, need, /** มีแล้วหรือกำลังมา */ due(a, b) { for (let i = Math.floor(a / B); i * B < Math.min(size, b); i++) if (!have.has(i) && !fly.has(i)) return false; return true; },
    async get(a, b, low) { b = Math.min(size, b); if (a >= b) return new Uint8Array(0); await need(a, b, low); return cut(a, b); },
    /** ทิ้งของล่วงหน้าที่ยังไม่ได้เริ่มโหลด (ผู้ใช้กระโดดไปหน้าอื่น) */
    calm() { for (let i = wait.length; i--;) if (wait[i].low > 1) { const j = wait.splice(i, 1)[0]; for (let k = j.a; k < j.b; k++) fly.delete(k); j.no(new Error('calm')); } },
    stop() { off = true; wait.splice(0).forEach(j => j.no(new Error('stop'))); }
  };
}

/* ---------- สารบัญของ PDF: ของชิ้นไหนอยู่ตรงไหน ---------- */
async function inflate(u) { const r = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(), out = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; out.push(value); if ((n += value.length) > 6e7) throw new Error('big'); } const o = new Uint8Array(n); n = 0; out.forEach(x => { o.set(x, n); n += x.length; }); return o; }
const int = (s, k) => { const m = new RegExp('/' + k + '\\s+(\\d+)(?!\\s+\\d+\\s+R)').exec(s); return m ? +m[1] : null; }, ref = (s, k) => { const m = new RegExp('/' + k + '\\s+(\\d+)\\s+\\d+\\s+R').exec(s); return m ? +m[1] : null; };
/** ส่วนหัวของชิ้น (ก่อนเนื้อ stream) */
const head = u => { const s = str(u.subarray(0, 32768)), i = s.search(/>>\s*stream\r?\n/); return i < 0 ? s : s.slice(0, i + 2); };
const body = u => { const s = str(u.subarray(0, 32768)), m = />>\s*stream\r?\n/.exec(s); if (!m) throw new Error('stream'); return u.subarray(m.index + m[0].length); };
async function unpack(u) {
  const h = head(u), n = int(h, 'Length'), raw = body(u); if (!/\/Filter\s*\[?\s*\/FlateDecode\s*\]?/.test(h) || n == null) throw new Error('filter');
  let d = await inflate(raw.subarray(0, n)); const p = int(h, 'Predictor') || 1; if (p < 2) return d; if (p < 10) throw new Error('predictor');
  const w = int(h, 'Columns') || 1, rows = Math.floor(d.length / (w + 1)), o = new Uint8Array(rows * w);
  for (let r = 0; r < rows; r++) { const f = d[r * (w + 1)]; for (let c = 0; c < w; c++) { const x = d[r * (w + 1) + 1 + c], L = c ? o[r * w + c - 1] : 0, U = r ? o[(r - 1) * w + c] : 0, C = c && r ? o[(r - 1) * w + c - 1] : 0; let q = 0; if (f === 1) q = L; else if (f === 2) q = U; else if (f === 3) q = (L + U) >> 1; else if (f === 4) { const e = L + U - C, a = Math.abs(e - L), b = Math.abs(e - U), g = Math.abs(e - C); q = a <= b && a <= g ? L : b <= g ? U : C; } o[r * w + c] = x + q; } }
  return o;
}

async function createMap(rd) {
  const at = new Map(), seen = new Set(), stops = [rd.size]; let top = null;   // at: เลขชิ้น -> ตำแหน่ง หรือ [กล่อง, ลำดับ]
  const put = (n, v) => { if (!at.has(n)) at.set(n, v); };
  async function section(pos) {
    if (pos == null || seen.has(pos) || seen.size > 40) return; seen.add(pos); stops.push(pos);
    let u = await rd.get(pos, pos + 4 * B), s = str(u); const m = /^\s*xref\s/.exec(s);
    if (m) {
      const whole = t => { const i = t.indexOf('trailer'); return i > 0 && t.indexOf('startxref', i) > 0; };
      for (let w = 16; !whole(s) && pos + w / 4 * B < rd.size && w <= 256; w *= 4) s = str(await rd.get(pos, pos + w * B));
      const cut = s.indexOf('trailer'), t = s.slice(cut, s.indexOf('startxref', cut)), re = /(\d+)\s+(\d+)(?:\s+([nf]))?/g; if (cut < 0) throw new Error('xref'); let n = 0, left = 0, x; const list = s.slice(m[0].length, cut);
      while ((x = re.exec(list))) { if (x[3]) { if (left-- > 0) { if (x[3] === 'n') put(n, +x[1]); else put(n, null); } n++; } else { n = +x[1]; left = +x[2]; } }
      top ||= t; await section(int(t, 'XRefStm')); await section(int(t, 'Prev')); return;
    }
    const h = head(u), len = int(h, 'Length'); if (!/\/Type\s*\/XRef/.test(h) || len == null) throw new Error('xref');
    if (h.length + len + 64 > u.length) u = await rd.get(pos, pos + h.length + len + 256);
    const d = await unpack(u), W = /\/W\s*\[\s*(\d+)\s+(\d+)\s+(\d+)/.exec(h).slice(1).map(Number), I = (/\/Index\s*\[([\d\s]+)\]/.exec(h) || [0, '0 ' + int(h, 'Size')])[1].trim().split(/\s+/).map(Number); let p = 0; const rn = w => { let v = 0; while (w--) v = v * 256 + d[p++]; return v; };
    for (let i = 0; i < I.length; i += 2) for (let k = 0; k < I[i + 1] && p < d.length; k++) { const ty = W[0] ? rn(W[0]) : 1, a = rn(W[1]), b = rn(W[2]); put(I[i] + k, ty === 1 ? a : ty === 2 ? [a, b] : null); }
    top ||= h; await section(int(h, 'Prev'));
  }
  const tail = str(await rd.get(Math.max(0, rd.size - 2048), rd.size)), sx = [...tail.matchAll(/startxref\s+(\d+)/g)].pop(); if (!sx) throw new Error('startxref');
  await section(+sx[1]); at.forEach(v => { if (typeof v === 'number') stops.push(v); }); stops.sort((a, b) => a - b);
  const end = a => { let l = 0, r = stops.length - 1; while (l < r) { const m = (l + r) >> 1; if (stops[m] > a) r = m; else l = m + 1; } return stops[l]; };

  const boxes = new Map(), box = (n, low) => { if (!boxes.has(n)) { const p = (async () => { const a = at.get(n); if (typeof a !== 'number') throw new Error('box'); const u = await rd.get(a, end(a), low), h = head(u), d = await unpack(u), first = int(h, 'First'), ns = str(d.subarray(0, first)).trim().split(/\s+/).map(Number); return ns.filter((_, i) => i % 2).map((o, i, t) => str(d.subarray(first + o, i + 1 < t.length ? first + t[i + 1] : d.length))); })(); p.catch(() => boxes.delete(n)); boxes.set(n, p); } return boxes.get(n); };
  const span = n => { const a = at.get(n); return typeof a === 'number' ? end(a) - a : 0; };
  /** ข้อความส่วนหัวของชิ้น และเนื้อทั้งชิ้นมาอยู่ในเครื่องแล้ว */
  async function read(n, low) { const a = at.get(n); if (a == null) return ''; if (typeof a !== 'number') return (await box(a[0], low))[a[1]] || ''; return head(await rd.get(a, end(a), low)); }
  const isPage = s => /\/Type\s*\/Pages?(?![A-Za-z])/.test(s), kids = s => { const m = /\/Kids\s*\[([^\]]*)\]/.exec(s); return m && [...m[1].matchAll(/(\d+)\s+\d+\s+R/g)].map(x => +x[1]); };
  const nodes = new Map(), node = (n, low) => { if (!nodes.has(n)) { const p = read(n, low); p.catch(() => nodes.delete(n)); nodes.set(n, p); } return nodes.get(n); };
  const pagesRef = (async () => { const c = await read(ref(top, 'Root')), p = ref(c, 'Pages'); if (p == null) throw new Error('pages'); return p; })(); pagesRef.catch(() => {});
  /** เลขชิ้นของหน้าที่ k (นับจาก 0) */
  async function page(k) {
    let n = await pagesRef;
    for (let deep = 0; deep < 40; deep++) {
      const s = await node(n), a = kids(s); if (!a) return k === 0 ? n : null;
      let hit = null; const flat = int(s, 'Count') === a.length;   // ทุกลูกเป็นหน้า กระโดดไปได้เลย
      if (flat && k < a.length) { hit = a[k]; k = 0; } else for (const x of a) { const c = kids(await node(x)) ? int(await node(x), 'Count') || 0 : 1; if (k < c) { hit = x; break; } k -= c; }
      if (hit == null) return null; n = hit;
    }
    return null;
  }
  /** ตัวอ่าน PDF ตรวจหน้าสุดท้ายก่อนเปิดเสมอ โดยไล่ถามทุกกิ่งทีละชิ้น ขอไว้ให้หมดก่อน */
  async function ends() { let n = await pagesRef; for (let deep = 0; deep < 40; deep++) { const a = kids(await node(n)); if (!a || !a.length) return; await Promise.all(a.map(x => node(x, 1))); n = a[a.length - 1]; } }
  const done = new Set();
  return {
    page, ends,
    /** โหลดทุกอย่างที่หน้านี้ใช้ พร้อมกันทีละชั้น  max = ไม่โหลดเกินกี่ไบต์ (บางไฟล์ทุกหน้าใช้รายการรูปร่วมกัน) */
    async load(k, { low, max = 40e6 } = {}) {
      const n = await page(k); if (n == null) return; const been = new Set([n]); let sum = 0;
      const walk = async (s, deep) => { if (deep > 7) return; const next = []; for (const m of s.replace(/\/(Parent|P|Dest|A|B|StructParent|Popup)\s+\d+\s+\d+\s+R/g, ' ').matchAll(/(\d+)\s+\d+\s+R/g)) { const x = +m[1]; if (been.has(x) || been.size > 600) continue; been.add(x); if (done.has(x)) continue; if ((sum += span(x)) > max) return; next.push(x); } await Promise.all(next.map(async x => { const t = await read(x, low); if (!isPage(t)) await walk(t, deep + 1); done.add(x); })); };
      await walk(await node(n), 0);
    }
  };
}
const X = { createShelf, createReader, createMap, B };
if (typeof module !== 'undefined') module.exports = X; else root.DeskAhead = X;
})(typeof window === 'undefined' ? globalThis : window);
