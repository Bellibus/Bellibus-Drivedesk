/* sort.js — เดาว่าของใหม่ชั้นบนสุดควรไปอยู่โฟลเดอร์ไหน จากกฎชื่อและจากของที่จัดไว้แล้ว ไฟล์นี้ไม่ย้ายอะไรเอง
   cfg.ask[id] = { to, cat, why, at, old, keep }  at = เวลาที่เริ่มเสนอ · old = ไม่จับเวลา (มีอยู่ก่อนฟังก์ชันนี้ หรือผู้ใช้ย้อนกลับ) · keep = ผู้ใช้ให้อยู่ที่เดิม
   ที่เสนอไว้แล้วไม่เปลี่ยนเอง สิ่งที่ย้ายเมื่อครบกำหนดจึงตรงกับที่เคยแสดง · หลักฐานไม่พอ = ไม่เดา รอผู้ใช้เลือก */
(function (root) {
const DAYS = 7, WEEK = DAYS * 864e5;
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

const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k), entry = (cfg, id) => has(cfg.ask, id) ? cfg.ask[id] : null;
/** ของชั้นบนสุดที่ผู้ใช้ยังไม่ได้จัด */
const loose = (n, cfg) => n.p === 0 && !n.arch && !n.lk && !has(cfg.main, n.id) && !has(cfg.fileCat, n.id) && !(entry(cfg, n.id) || {}).keep;
const canHold = n => !!n && n.t === 'folder' && !n.lk && !n.ia && !n.x && n.own === 'me';

/** DB จาก DeskStore.build · rules จาก DeskStore.view   คืน [{ id, to, cat, why }] ของที่มั่นใจ */
function plan(DB, cfg, rules) {
  const top = (DB.kids.get(0) || []).filter(n => !n.arch), todo = top.filter(n => loose(n, cfg)); if (!todo.length) return [];
  const known = new Set((cfg.cats || []).map(c => c.id).filter(c => c !== 'unsure' && c !== 'sys')), fresh = new Set(todo), stems = new Map(), votes = new Map(), sizes = new Map();
  const teach = (n, cat, pts) => { sizes.set(cat, (sizes.get(cat) || 0) + pts); words(n.n).forEach(w => { if (!votes.has(w)) votes.set(w, new Map()); const v = votes.get(w); v.set(cat, (v.get(cat) || 0) + pts); }); };
  (cfg.cats || []).forEach(c => { if (known.has(c.id)) words(c.n).forEach(w => { if (/^[a-z]+$/.test(w)) { if (!votes.has(w)) votes.set(w, new Map()); votes.get(w).set(c.id, NEED); } }); }); // ชื่อย่อในชื่อหมวด
  top.forEach(n => {
    if (fresh.has(n) && n.t !== 'folder') return;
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
  /* โฟลเดอร์ในหมวด: ให้คะแนนจากชื่อโฟลเดอร์และของที่อยู่ข้างในโดยตรง สูสีกันหลายที่ = โฟลเดอร์ที่ครอบทั้งหมด */
  const dirs = new Map(), inside = cat => { if (!dirs.has(cat)) { const a = [], st = top.filter(n => n.cat === cat && !fresh.has(n) && canHold(n)); while (st.length) { const f = st.pop(), v = new Map(), ks = (DB.kids.get(f.id) || []).filter(k => !k.arch), add = (n, p) => words(n).forEach(w => v.set(w, (v.get(w) || 0) + p)); add(f.n, HAND); ks.forEach(k => add(k.n, INSIDE)); a.push({ f, v }); st.push(...ks.filter(canHold)); } dirs.set(cat, a); } return dirs.get(cat); };
  const line = f => { const a = []; for (let x = f; x; x = DB.map.get(x.p)) a.unshift(x.id); return a; };
  function folder(name, cat) {
    const a = inside(cat), ws = [...words(name)], sc = a.map(({ f, v }) => ({ f, p: ws.reduce((t, w) => t + Math.min(v.get(w) || 0, NEED), 0) })), max = Math.max(0, ...sc.map(x => x.p));
    const near = max >= HAND ? sc.filter(x => x.p >= max * SURE).map(x => x.f) : a.filter(x => x.f.p === 0).map(x => x.f); if (!near.length) return null;
    const ls = near.map(line); let id = null; for (let i = 0; ls[0][i] && ls.every(l => l[i] === ls[0][i]); i++) id = ls[0][i]; return id;
  }
  return todo.flatMap(n => { if (n.own !== 'me' || n.t === 'folder' && DB.holds.has(n.id)) return []; const r = rules.find(r => r[0].test(n.n)), g = r ? { cat: r[2], why: r[1] } : learned(n.n); if (!g || !known.has(g.cat)) return [];
    const to = r && canHold(DB.map.get(r[3])) ? r[3] : folder(n.n, g.cat); return to && to !== n.id ? [{ id: n.id, to, ...g }] : []; });
}
/** สิ่งที่ต้องจดเพิ่มใน cfg.ask  รอบแรกสุดของที่มีอยู่แล้วทั้งหมดไม่จับเวลา */
function next(DB, cfg, rules, now) {
  const out = {}, first = !cfg.askOn, todo = (DB.kids.get(0) || []).filter(n => loose(n, cfg)).filter(n => { const e = entry(cfg, n.id); return !e || !canHold(DB.map.get(e.to)); }); if (!todo.length) return out;
  const sug = new Map(plan(DB, cfg, rules).map(x => [x.id, x]));
  todo.forEach(n => { const e = entry(cfg, n.id), s = sug.get(n.id), old = e ? e.old : first; if (e && !s && !e.to) return; out[n.id] = { ...(old ? { old: 1 } : {}), ...(s ? { to: s.to, cat: s.cat, why: s.why, at: now } : {}) }; });
  return out;
}
/** ไฟล์ที่ครบกำหนดย้ายเอง  โฟลเดอร์ไม่ย้ายเองเพราะพาของข้างในไปทั้งหมด */
const due = (DB, cfg, now) => cfg.autoMove === false ? [] : (DB.kids.get(0) || []).filter(n => { const e = entry(cfg, n.id); return e && !e.old && e.at && now - e.at >= WEEK && n.t !== 'folder' && n.own === 'me' && loose(n, cfg) && canHold(DB.map.get(e.to)); }).map(n => n.id);
const X = { plan, next, due, loose, entry, words, DAYS };
if (typeof module !== 'undefined') module.exports = X; else root.DeskSort = X;
})(typeof window === 'undefined' ? globalThis : window);
