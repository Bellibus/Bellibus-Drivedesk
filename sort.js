/* sort.js — จัดหมวดของใหม่ชั้นบนสุดให้เอง จากกฎชื่อและจากของที่ผู้ใช้เคยจัด ไม่แตะไฟล์ใน Drive
   ผลอยู่ใน cfg.auto[id] = [หมวด, เหตุผล] หรือ '' = ผู้ใช้ไม่เอา ห้ามจัดซ้ำ · ที่ผู้ใช้เลือกเองอยู่ใน cfg.fileCat และชนะเสมอ
   หลักฐานไม่พอ = ไม่เดา ปล่อยไว้ที่ “รอจัด” หรือ “ยังไม่แน่ใจ” */
(function (root) {
const HAND = 2, INSIDE = 1, NEED = 4, SURE = .8, SMOOTH = 30; // คะแนนต่อตัวอย่าง · คะแนนขั้นต่ำ · สัดส่วนที่ต้องชี้หมวดเดียวกัน · กันหมวดเล็กหรือใหญ่ได้เปรียบ
const COMMON = new Set('the and for with from copy new final draft untitled download img image photo screenshot scan file document doc docs pdf docx xlsx pptx jpg jpeg png ver version line สำเนา สำเนาของ เอกสาร ไฟล์ โฟลเดอร์ รูปภาพ ภาพ ใหม่ ล่าสุด แก้ไข ฉบับ ไม่มี ชื่อ ไม่มีชื่อ สเปรดชีต สำหรับ และ หรือ ของ การ ความ ที่ ใน เป็น จาก แบบ ครั้ง วันที่ เดือน'.split(' '));
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
const base = n => String(n || '').normalize('NFC').toLowerCase().replace(/\.[a-z][a-z0-9]{0,4}$/, '');
/** คำที่ใช้เทียบ: ไม่เอาตัวเลข คำสั้น และคำกว้างๆ */
const memo = new Map(); // ตัดคำไทยช้า จำผลไว้ใช้รอบถัดไป
function words(name) {
  if (memo.has(name)) return memo.get(name); if (memo.size > 50000) memo.clear();
  const out = new Set(); memo.set(name, out);
  (base(name).replace(/[_\d]+/g, ' ').match(/[\p{L}\p{M}]+/gu) || []).forEach(w => {
    const parts = seg && /[\u0e00-\u0e7f]/.test(w) ? [...seg.segment(w)].map(s => s.segment) : [w];
    parts.forEach(p => { if (p.length > 2 && !COMMON.has(p)) out.add(p); }); });
  return out;
}
/** ชื่อที่ตัดเลขและคำว่าสำเนาออก  สั้นเกินไปหรือมีแต่คำกว้างๆ = ไม่ใช้เทียบ */
const stem = n => words(n).size ? base(n).replace(/สำเนาของ|copy of/g, '').replace(/[^\p{L}\p{M}]+/gu, ' ').trim() : '';

/** DB จาก DeskStore.build · rules จาก DeskStore.view   คืน [{ id, cat, why }] ของที่มั่นใจ */
function plan(DB, cfg, rules) {
  if (cfg.autoSort === false) return [];
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k), top = (DB.kids.get(0) || []).filter(n => !n.arch);
  const todo = top.filter(n => !n.lk && !has(cfg.main, n.id) && !has(cfg.fileCat, n.id) && !has(cfg.auto, n.id)); if (!todo.length) return [];
  const known = new Set((cfg.cats || []).map(c => c.id).filter(c => c !== 'unsure' && c !== 'sys')), fresh = new Set(todo), stems = new Map(), votes = new Map(), sizes = new Map();
  const teach = (n, cat, pts) => { sizes.set(cat, (sizes.get(cat) || 0) + pts); words(n.n).forEach(w => { if (!votes.has(w)) votes.set(w, new Map()); const v = votes.get(w); v.set(cat, (v.get(cat) || 0) + pts); }); };
  (cfg.cats || []).forEach(c => { if (known.has(c.id)) words(c.n).forEach(w => { if (/^[a-z]+$/.test(w)) { if (!votes.has(w)) votes.set(w, new Map()); votes.get(w).set(c.id, NEED); } }); }); // ชื่อย่อในชื่อหมวด
  top.forEach(n => {
    if (n.auto != null || fresh.has(n) && n.t !== 'folder') return; // ที่แอปจัดเองไม่ใช่ตัวอย่าง ไม่อย่างนั้นจะเชื่อตัวเอง
    const cat = known.has(n.cat) ? n.cat : '?'; // '?' = พื้นหลัง ช่วยบอกว่าคำไหนเจอทั่วไป
    if (!fresh.has(n)) { teach(n, cat, HAND); const s = stem(n.n); if (s && cat !== '?') stems.set(s, stems.has(s) && stems.get(s).cat !== cat ? { cat: null } : { cat, n: n.n }); }
    const st = [n.id]; while (st.length) (DB.kids.get(st.pop()) || []).forEach(k => { if (k.arch) return; teach(k, cat, INSIDE); if (k.t === 'folder') st.push(k.id); });
  });
  const rate = (v, c) => (v.get(c) || 0) / ((sizes.get(c) || 0) + SMOOTH);
  function learned(name) {
    const s = stems.get(stem(name)); if (s && s.cat) return { cat: s.cat, why: `ชื่อเหมือน “${s.n}” ที่คุณจัดไว้` };
    const score = new Map(); let all = 0;
    words(name).forEach(w => { const v = votes.get(w); if (!v) return; const sum = [...v.keys()].reduce((a, c) => a + rate(v, c), 0);
      v.forEach((pts, c) => { const share = rate(v, c) / sum, p = Math.min(pts, NEED) * share; all += p; const x = score.get(c) || { p: 0, w: [] }; x.p += p; if (share >= SURE) x.w.push(w); score.set(c, x); }); });
    const best = [...score].sort((a, b) => b[1].p - a[1].p)[0];
    if (!best || best[0] === '?' || best[1].p < NEED * SURE || best[1].p / all < SURE || !best[1].w.length) return null;
    return { cat: best[0], why: `มีคำว่า “${best[1].w.slice(0, 2).join('” “')}” เข้ากับหมวดนี้` };
  }
  return todo.flatMap(n => { const r = rules.find(r => r[0].test(n.n)), g = r ? { cat: r[2], why: r[1] } : learned(n.n); return g && known.has(g.cat) ? [{ id: n.id, ...g }] : []; });
}
const X = { plan, words };
if (typeof module !== 'undefined') module.exports = X; else root.DeskSort = X;
})(typeof window === 'undefined' ? globalThis : window);
