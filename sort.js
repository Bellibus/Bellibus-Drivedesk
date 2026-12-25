/* sort.js — เดาว่าของใหม่ชั้นบนสุดควรไปอยู่โฟลเดอร์ไหน จากกฎชื่อและจากของที่จัดไว้แล้ว ไฟล์นี้ไม่ย้ายอะไรเอง
   cfg.ask[id] = { to, cat, why, at, old, keep }  at = เวลาที่เริ่มเสนอ · old = ไม่จับเวลา (มีอยู่ก่อนฟังก์ชันนี้ หรือผู้ใช้ย้อนกลับ) · keep = ผู้ใช้ให้อยู่ที่เดิม · weak = เดาจากหลักฐานอ่อน แสดงให้เลือกแต่ไม่ย้ายเอง
   cfg.askV = รุ่นของวิธีเดา  เปลี่ยนรุ่นแล้วคิดคำแนะนำเดิมใหม่หนึ่งครั้ง และเริ่มนับ 7 วันใหม่ถ้าที่แนะนำเปลี่ยน · cfg.picBox = โฟลเดอร์ที่ผู้ใช้สร้างไว้เก็บรูปไม่มีชื่อ
   นอกจากนั้น ที่เสนอไว้แล้วไม่เปลี่ยนเอง สิ่งที่ย้ายเมื่อครบกำหนดจึงตรงกับที่เคยแสดง · หลักฐานไม่พอ = ไม่เดา รอผู้ใช้เลือก */
(function (root) {
const VER = 2, DAYS = 7, WEEK = DAYS * 864e5;
const HAND = 2, INSIDE = 1, NEED = 4, SURE = .8, SMOOTH = 30; // คะแนนต่อตัวอย่าง · คะแนนขั้นต่ำ · สัดส่วนที่ต้องชี้หมวดเดียวกัน · กันหมวดเล็กหรือใหญ่ได้เปรียบ
const NAMED = 2, CODED = .6, WORDS = .7, RARE = 2, FEW = 3; // น้ำหนักของคำในชื่อโฟลเดอร์ · สัดส่วนขั้นต่ำของรหัสและของคำ · คำที่พบบ่อยกว่านี้ไม่ใช้ · โฟลเดอร์ที่มีของน้อยกว่านี้ถือว่าแทบว่าง
const COMMON = new Set('the and for with from copy new final draft untitled download img image photo screenshot scan file sheet slide code template templete mockup presentation app web data update document doc docs pdf docx xlsx pptx jpg jpeg png ver version line สำเนา สำเนาของ เอกสาร ไฟล์ แบบฟอร์ม ตัวอย่าง โฟลเดอร์ รูปภาพ ภาพ ใหม่ ล่าสุด แก้ไข ฉบับ ไม่มี ชื่อ ไม่มีชื่อ สเปรดชีต สำหรับ และ หรือ ของ การ ความ ที่ ใน เป็น จาก แบบ ครั้ง วันที่ เดือน'.split(' '));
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
  const direct = finder(DB);
  return todo.flatMap(n => { if (n.own !== 'me' || n.t === 'folder' && DB.holds.has(n.id)) return []; const r = rules.find(r => r[0].test(n.n)), give = (to, g) => to && to !== n.id ? [{ id: n.id, to, ...g }] : [];
    if (r && known.has(r[2])) return give(canHold(DB.map.get(r[3])) ? r[3] : folder(n.n, r[2]), { cat: r[2], why: r[1] });
    if (nameless(n) && canHold(DB.map.get(cfg.picBox))) return give(cfg.picBox, { cat: DB.map.get(cfg.picBox).cat || 'unsure', why: 'รูปที่ไม่มีชื่อ เก็บรวมไว้ที่นี่' });
    const { to, ...d } = direct(n) || {}; if (to) return give(to, d); const g = learned(n.n); return g && known.has(g.cat) ? give(folder(n.n, g.cat), { ...g, weak: 1 }) : []; });
}
/** หาโฟลเดอร์จากของที่อยู่ในโฟลเดอร์จริงทุกชั้น: รหัสนำหน้า ชื่อเดียวกัน แล้วจึงคำในชื่อ
   หลักฐานแต่ละชิ้นเป็นน้ำหนักบนโฟลเดอร์ ไล่ลงจากชั้นบนตราบที่กิ่งเดียวถือน้ำหนักเกิน SURE จึงได้โฟลเดอร์ที่ครอบเมื่อกิ่งย่อยสูสี */
const CAMERA = /^(img|dsc|dscn|dscf|pxl|vid|mvi|mov|wa|line|scan|screenshot|photo|image|fb|received|s)$/;
const code = name => { const m = String(name || '').normalize('NFC').match(/^\s*([a-z]{2,6})\s?[-_]\s?\d{1,4}(?!\d)/i), c = m && m[1].toLowerCase(); return c && !CAMERA.test(c) && !COMMON.has(c) ? c : ''; };
function finder(DB) {
  const codes = new Map(), stems = new Map(), vocab = new Map(), names = new Map(), up = new Map(); let total = 0;
  const put = (m, k, f, x) => { if (!m.has(k)) m.set(k, new Map()); const v = m.get(k); v.set(f, (v.get(f) || 0) + x); };
  const st = (DB.kids.get(0) || []).filter(n => !n.arch && canHold(n)).map(f => [f, []]);
  while (st.length) { const [f, above] = st.pop(), line = [...above, f.id]; up.set(f.id, line); words(f.n).forEach(w => { put(vocab, w, f.id, NAMED); if (!names.has(w)) names.set(w, new Set()); names.get(w).add(f.id); });
    (DB.kids.get(f.id) || []).forEach(k => { if (k.arch) return; total++; if (canHold(k)) st.push([k, line]); if (k.t !== 'folder') { const c = code(k.n), s = stem(k.n); if (c) put(codes, c, f.id, 1); if (s) put(stems, s, f.id, 1); } words(k.n).forEach(w => put(vocab, w, f.id, 1)); }); }
  /* weigh: โฟลเดอร์ -> น้ำหนัก · all = น้ำหนักเต็มที่ต้องเอาชนะ */
  let self; // โฟลเดอร์ที่กำลังหาที่ให้ ห้ามใช้ของข้างในตัวเองเป็นหลักฐาน
  const settle = (weigh, all, sure = SURE) => { const sum = new Map(); weigh.forEach((x, f) => up.get(f).includes(self) || up.get(f).forEach(i => sum.set(i, (sum.get(i) || 0) + x))); let to = null, deep = 0; sum.forEach((x, i) => { const d = up.get(i).length; if (x >= all * sure && d > deep) { to = i; deep = d; } }); return to; };
  const size = m => { let t = 0; m.forEach(x => { t += x; }); return t; }, give = (to, why, weak) => { const top = DB.map.get(up.get(to)[0]); return { to, cat: top.cat || 'unsure', why, ...(weak ? { weak: 1 } : {}) }; };
  /* โฟลเดอร์ที่ยังแทบว่างไม่มีของให้เทียบ ใช้ชื่อโฟลเดอร์แทน: ชื่อไฟล์ต้องมีคำในชื่อโฟลเดอร์ครบทุกคำ  หลายโฟลเดอร์เข้าเกณฑ์ = ใช้เมื่ออยู่กิ่งเดียวกัน */
  const titled = name => { const ws = words(name), hits = new Map(), rare = w => { const v = vocab.get(w); return Math.log((total + 2) / size(v)); };
    ws.forEach(w => (names.get(w) || []).forEach(f => { if (hits.has(f) || up.get(f).length > 2 || (DB.kids.get(f) || []).length >= FEW) return; const a = [...words(DB.map.get(f).n)]; if (a.every(x => ws.has(x))) hits.set(f, a.reduce((t, x) => t + rare(x), 0)); }));
    const max = Math.max(0, ...hits.values()), a = [...hits].filter(x => x[1] === max); if (max < RARE) return null; const to = settle(new Map(a.map(([f]) => [f, 1])), a.length, 1); return to ? give(to, `ชื่อตรงกับโฟลเดอร์ “${DB.map.get(to).n}”`, 1) : null; };
  return n => { let to; self = n.id; const c = code(n.n), s = stem(n.n);
    if (c && codes.has(c) && size(codes.get(c)) > 1 && (to = settle(codes.get(c), size(codes.get(c)), CODED))) return give(to, `มีไฟล์รหัส ${c.toUpperCase()} อยู่ในโฟลเดอร์นี้`);
    if (s && stems.has(s) && (to = settle(stems.get(s), size(stems.get(s))))) return give(to, 'มีไฟล์ชื่อเดียวกันอยู่ในโฟลเดอร์นี้');
    const weigh = new Map(); let all = 0; const hit = []; words(n.n).forEach(w => { const v = vocab.get(w); if (!v) return; const t = size(v), k = Math.log((total + 2) / t); if (k < RARE) return; all += k; hit.push([w, v, k]); v.forEach((x, f) => weigh.set(f, (weigh.get(f) || 0) + k * x / (t + 1))); });
    if (!hit.length || !(to = settle(weigh, all, WORDS))) return titled(n.n); const under = v => { let t = 0; v.forEach((x, f) => { if (up.get(f).includes(to)) t += x; }); return t / size(v); };
    const best = hit.filter(([, v]) => under(v) >= SURE).sort((a, b) => b[2] - a[2]); if (!best.length) return titled(n.n);
    return give(to, `ในโฟลเดอร์นี้มีคำว่า “${best.slice(0, 2).map(x => x[0]).join('” “')}”`); };
}
/** รูปจากกล้องหรือแชทที่ชื่อไม่บอกอะไร */
const nameless = n => n.t === 'image' && (!words(n.n).size || /^(untitled|s__?\d|img|dsc|pxl|line_|screenshot)/i.test(n.n));
/** ส่วนที่ยาวที่สุดที่ชื่อสองชื่อมีเหมือนกัน */
function shared(a, b) { let best = '', prev = []; for (let i = 0; i < a.length; i++) { const row = []; for (let j = 0; j < b.length; j++) if (a[i].toLowerCase() === b[j].toLowerCase()) { row[j] = (prev[j - 1] || 0) + 1; if (row[j] > best.length) best = a.slice(i - row[j] + 1, i + 1); } prev = row; } return best; }
/** ไฟล์ที่ยังไม่มีที่แนะนำแต่เข้าพวกกันเอง เสนอให้สร้างโฟลเดอร์ใหม่   คืน [{ key, name, ids }] */
function groups(DB, cfg) {
  const left = (DB.kids.get(0) || []).filter(n => loose(n, cfg) && n.own === 'me' && n.t !== 'folder' && n.t !== 'link' && !canHold(DB.map.get((entry(cfg, n.id) || {}).to))), pics = left.filter(nameless), out = [];
  if (pics.length >= FEW) out.push({ key: 'pic', name: 'รูปภาพ', ids: pics.map(n => n.id) });
  let more = left.filter(n => !nameless(n)).slice(0, 80);
  while (more.length > 1) { const [n, ...rest] = more, bare = x => x.n.normalize('NFC').replace(/\.[a-z][a-z0-9]{0,4}$/i, ''), hits = rest.map(x => [x, shared(bare(n), bare(x)).replace(/^[\p{M}\s_\-.,()]+/u, '').replace(/[\s_\-.,()]+(v\d*)?[\s_\-.,()\d]*$/i, '').trim()]).filter(([, t]) => t.length >= 8 && words(t).size > 1);
    if (hits.length) out.push({ key: n.id, name: hits.map(x => x[1]).sort((a, b) => a.length - b.length)[0], ids: [n.id, ...hits.map(x => x[0].id)] }); const used = new Set(hits.map(x => x[0])); more = rest.filter(x => !used.has(x)); }
  return out;
}
/** สิ่งที่ต้องจดเพิ่มใน cfg.ask  รอบแรกสุดของที่มีอยู่แล้วทั้งหมดไม่จับเวลา */
function next(DB, cfg, rules, now) {
  const out = {}, first = !cfg.askOn, renew = cfg.askV !== VER, todo = (DB.kids.get(0) || []).filter(n => loose(n, cfg)).filter(n => { const e = entry(cfg, n.id); return !e || renew || !canHold(DB.map.get(e.to)); }); if (!todo.length) return out;
  const sug = new Map(plan(DB, cfg, rules).map(x => [x.id, x]));
  todo.forEach(n => { const e = entry(cfg, n.id), s = sug.get(n.id), old = e ? e.old : first; if (e && !s && !e.to || e && s && e.to === s.to && !!e.weak === !!s.weak) return; out[n.id] = { ...(old ? { old: 1 } : {}), ...(s ? { to: s.to, cat: s.cat, why: s.why, at: now, ...(s.weak ? { weak: 1 } : {}) } : {}) }; });
  return out;
}
/** ไฟล์ที่ครบกำหนดย้ายเอง  โฟลเดอร์ไม่ย้ายเองเพราะพาของข้างในไปทั้งหมด */
const due = (DB, cfg, now) => cfg.autoMove === false ? [] : (DB.kids.get(0) || []).filter(n => { const e = entry(cfg, n.id); return e && !e.old && !e.weak && e.at && now - e.at >= WEEK && n.t !== 'folder' && n.own === 'me' && loose(n, cfg) && canHold(DB.map.get(e.to)); }).map(n => n.id);
const X = { plan, next, due, groups, VER, loose, entry, words, DAYS };
if (typeof module !== 'undefined') module.exports = X; else root.DeskSort = X;
})(typeof window === 'undefined' ? globalThis : window);
