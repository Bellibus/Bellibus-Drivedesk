/* sort.js — เดาว่าของใหม่ชั้นบนสุดควรไปอยู่โฟลเดอร์ไหน จากกฎชื่อและจากของที่จัดไว้แล้ว ไฟล์นี้ไม่ย้ายอะไรเอง
   cfg.ask[id] = { to, cat, why, at, old, keep }  at = เวลาที่เริ่มเสนอ · old = ไม่จับเวลา (มีอยู่ก่อนฟังก์ชันนี้ หรือผู้ใช้ย้อนกลับ) · keep = ผู้ใช้ให้อยู่ที่เดิม · weak = เดาจากหลักฐานอ่อน แสดงให้เลือกแต่ไม่ย้ายเอง
   cfg.askV = รุ่นของวิธีเดา  เปลี่ยนรุ่นแล้วคิดคำแนะนำเดิมใหม่หนึ่งครั้ง และเริ่มนับ 7 วันใหม่ถ้าที่แนะนำเปลี่ยน · cfg.picBox = โฟลเดอร์ที่ผู้ใช้สร้างไว้เก็บรูปไม่มีชื่อ · cfg.dateBox = โฟลเดอร์ที่เก็บตามเดือนที่อัป
   นอกจากนั้น ที่เสนอไว้แล้วไม่เปลี่ยนเอง สิ่งที่ย้ายเมื่อครบกำหนดจึงตรงกับที่เคยแสดง · หลักฐานไม่พอ = ไม่จดลง cfg.ask แต่ spare() เสนอโฟลเดอร์ใหม่หรือโฟลเดอร์ตามเดือนที่อัปให้ทันที ไม่จับเวลาและไม่ย้ายเอง */
(function (root) {
const VER = 3, DAYS = 7, WEEK = DAYS * 864e5;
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
/** โฟลเดอร์ที่รวมของไม่รู้ที่ไป แยกตามเดือนที่อัป  ข้างในปนกันทุกเรื่อง จึงห้ามใช้เป็นหลักฐานในการเดา */
const DATED = 'เก็บตามวันที่อัป';
const dateBox = (DB, cfg) => { const f = DB.map.get(cfg.dateBox); return canHold(f) ? f : (DB.kids.get(0) || []).find(n => n.n === DATED && !n.arch && canHold(n)) || null; };
const month = n => { const d = new Date(n.up || n.at || Date.now()); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const canHold = n => !!n && n.t === 'folder' && !n.lk && !n.ia && !n.x && n.own === 'me';

/** DB จาก DeskStore.build · rules จาก DeskStore.view   คืน [{ id, to, cat, why }] ของที่มั่นใจ */
function plan(DB, cfg, rules) {
  const box = dateBox(DB, cfg), top = (DB.kids.get(0) || []).filter(n => !n.arch && n !== box), todo = top.filter(n => loose(n, cfg)); if (!todo.length) return [];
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
  const direct = finder(DB, box);
  return todo.flatMap(n => { if (n.own !== 'me' || n.t === 'folder' && DB.holds.has(n.id)) return []; const r = rules.find(r => r[0].test(n.n)), give = (to, g) => to && to !== n.id ? [{ id: n.id, to, ...g }] : [];
    if (r && known.has(r[2])) return give(canHold(DB.map.get(r[3])) ? r[3] : folder(n.n, r[2]), { cat: r[2], why: r[1] });
    if (nameless(n) && canHold(DB.map.get(cfg.picBox))) return give(cfg.picBox, { cat: DB.map.get(cfg.picBox).cat || 'unsure', why: 'รูปที่ไม่มีชื่อ เก็บรวมไว้ที่นี่' });
    const { to, ...d } = direct(n) || {}; if (to) return give(to, d); const g = learned(n.n); return g && known.has(g.cat) ? give(folder(n.n, g.cat), { ...g, weak: 1 }) : []; });
}
/** หาโฟลเดอร์จากของที่อยู่ในโฟลเดอร์จริงทุกชั้น: รหัสนำหน้า ชื่อเดียวกัน แล้วจึงคำในชื่อ
   หลักฐานแต่ละชิ้นเป็นน้ำหนักบนโฟลเดอร์ ไล่ลงจากชั้นบนตราบที่กิ่งเดียวถือน้ำหนักเกิน SURE จึงได้โฟลเดอร์ที่ครอบเมื่อกิ่งย่อยสูสี */
const CAMERA = /^(img|dsc|dscn|dscf|pxl|vid|mvi|mov|wa|line|scan|screenshot|photo|image|fb|received|s)$/, MONTH = /^(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec|january|february|march|april|june|july|august|october)$/;
/** รหัสที่มีปีนำหน้า เช่น 70-ABC-03 อยู่ตรงไหนของชื่อก็ได้  no = เลขเรื่อง ใช้จับคู่กับเรื่องเดียวกันของปีก่อน */
const yearly = name => { const m = String(name || '').normalize('NFC').match(/(?:^|[^\p{L}\p{M}\d])(?:\d{2}|\d{4})-([a-z]{2,6})-(\d{0,3})(?!\d)/iu), c = m && m[1].toLowerCase(); return c && !CAMERA.test(c) && !MONTH.test(c) && !COMMON.has(c) ? { c, no: m[2] ? `${c}-${+m[2]}` : '' } : null; };
const code = name => { const y = yearly(name); if (y) return y.c; const m = String(name || '').normalize('NFC').match(/^\s*([a-z]{2,6})\s?[-_]\s?\d{1,4}(?!\d)/i), c = m && m[1].toLowerCase(); return c && !CAMERA.test(c) && !COMMON.has(c) ? c : ''; };
function finder(DB, box) {
  const codes = new Map(), series = new Map(), titles = new Map(), stems = new Map(), vocab = new Map(), names = new Map(), up = new Map(); let total = 0;
  const put = (m, k, f, x) => { if (!m.has(k)) m.set(k, new Map()); const v = m.get(k); v.set(f, (v.get(f) || 0) + x); };
  const st = (DB.kids.get(0) || []).filter(n => !n.arch && n !== box && canHold(n)).map(f => [f, []]);
  while (st.length) { const [f, above] = st.pop(), line = [...above, f.id]; up.set(f.id, line); put(titles, base(f.n).trim(), f.id, 1); words(f.n).forEach(w => { put(vocab, w, f.id, NAMED); if (!names.has(w)) names.set(w, new Set()); names.get(w).add(f.id); });
    (DB.kids.get(f.id) || []).forEach(k => { if (k.arch) return; total++; if (canHold(k)) st.push([k, line]); if (k.t !== 'folder') { const c = code(k.n), s = stem(k.n), y = yearly(k.n); if (c) put(codes, c, f.id, 1); if (y && y.no) put(series, y.no, f.id, 1); if (s) put(stems, s, f.id, 1); } words(k.n).forEach(w => put(vocab, w, f.id, 1)); }); }
  /* weigh: โฟลเดอร์ -> น้ำหนัก · all = น้ำหนักเต็มที่ต้องเอาชนะ */
  let self; // โฟลเดอร์ที่กำลังหาที่ให้ ห้ามใช้ของข้างในตัวเองเป็นหลักฐาน
  const settle = (weigh, all, sure = SURE) => { const sum = new Map(); weigh.forEach((x, f) => up.get(f).includes(self) || up.get(f).forEach(i => sum.set(i, (sum.get(i) || 0) + x))); let to = null, deep = 0; sum.forEach((x, i) => { const d = up.get(i).length; if (x >= all * sure && d > deep) { to = i; deep = d; } }); return to; };
  const size = m => { let t = 0; m.forEach(x => { t += x; }); return t; }, give = (to, why, weak) => { const top = DB.map.get(up.get(to)[0]); return { to, cat: top.cat || 'unsure', why, ...(weak ? { weak: 1 } : {}) }; };
  /* โฟลเดอร์ที่ยังแทบว่างไม่มีของให้เทียบ ใช้ชื่อโฟลเดอร์แทน: ชื่อไฟล์ต้องมีคำในชื่อโฟลเดอร์ครบทุกคำ  หลายโฟลเดอร์เข้าเกณฑ์ = ใช้เมื่ออยู่กิ่งเดียวกัน */
  const titled = name => { const ws = words(name), hits = new Map(), rare = w => { const v = vocab.get(w); return Math.log((total + 2) / size(v)); };
    ws.forEach(w => (names.get(w) || []).forEach(f => { if (hits.has(f) || up.get(f).length > 2 || (DB.kids.get(f) || []).length >= FEW) return; const a = [...words(DB.map.get(f).n)]; if (a.every(x => ws.has(x))) hits.set(f, a.reduce((t, x) => t + rare(x), 0)); }));
    const max = Math.max(0, ...hits.values()), a = [...hits].filter(x => x[1] === max); if (max < RARE) return null; const to = settle(new Map(a.map(([f]) => [f, 1])), a.length, 1); return to ? give(to, `ชื่อตรงกับโฟลเดอร์ “${DB.map.get(to).n}”`, 1) : null; };
  return n => { let to; self = n.id; const c = code(n.n), s = stem(n.n), y = yearly(n.n);
    if (y && series.has(y.no) && (to = settle(series.get(y.no), size(series.get(y.no))))) return give(to, `มีไฟล์รหัส ${y.no.toUpperCase()} ของปีอื่นอยู่ในโฟลเดอร์นี้`);
    if (c && codes.has(c) && size(codes.get(c)) > 1 && (to = settle(codes.get(c), size(codes.get(c)), CODED))) return give(to, `มีไฟล์รหัส ${c.toUpperCase()} อยู่ในโฟลเดอร์นี้`, y && !codes.get(c).has(to));
    if (c && titles.has(c) && (to = settle(titles.get(c), size(titles.get(c))))) return give(to, `ชื่อโฟลเดอร์ตรงกับรหัส ${c.toUpperCase()}`, 1);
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
  const coded = new Map(); left.forEach(n => { const c = nameless(n) ? '' : code(n.n); if (c) coded.set(c, [...(coded.get(c) || []), n.id]); });
  coded.forEach((ids, c) => { if (ids.length > 1) out.push({ key: ids[0], name: c.toUpperCase(), ids }); }); const taken = new Set(out.flatMap(g => g.ids));
  let more = left.filter(n => !taken.has(n.id)).slice(0, 80).filter(n => !nameless(n));
  while (more.length > 1) { const [n, ...rest] = more, bare = x => x.n.normalize('NFC').replace(/\.[a-z][a-z0-9]{0,4}$/i, ''), hits = rest.map(x => [x, shared(bare(n), bare(x)).replace(/^[\p{M}\s_\-.,()]+/u, '').replace(/[\s_\-.,()]+(v\d*)?[\s_\-.,()\d]*$/i, '').trim()]).filter(([, t]) => t.length >= 8 && words(t).size > 1);
    if (hits.length) out.push({ key: n.id, name: hits.map(x => x[1]).sort((a, b) => a.length - b.length)[0], ids: [n.id, ...hits.map(x => x[0].id)] }); const used = new Set(hits.map(x => x[0])); more = rest.filter(x => !used.has(x)); }
  return out;
}
/** ที่ไปของไฟล์ที่เดาโฟลเดอร์ไม่ได้: เข้าพวกกันเอง = โฟลเดอร์ใหม่ของพวกนั้น · นอกนั้น = เก็บตามเดือนที่อัป
   คืน Map id -> { key, base, path, to, why, date | pic }  base = โฟลเดอร์ที่มีแล้ว (0 = ชั้นบนสุด) · path = โฟลเดอร์ที่ต้องสร้างต่อจาก base · to = มีครบแล้ว ไม่ต้องสร้าง */
function spare(DB, cfg, gs = groups(DB, cfg)) {
  const out = new Map(), box = dateBox(DB, cfg), under = (id, name) => (DB.kids.get(id) || []).find(n => n.n === name && !n.arch && canHold(n));
  gs.forEach(g => { const f = under(0, g.name), s = { key: 'g:' + g.key, base: f ? f.id : 0, path: f ? [] : [g.name], to: f ? f.id : null, why: `มี ${g.ids.length} ไฟล์ที่เข้าพวกกัน`, group: g.key, ...(g.key === 'pic' ? { pic: 1 } : {}) }; g.ids.forEach(i => out.set(i, s)); });
  (DB.kids.get(0) || []).forEach(n => { if (out.has(n.id) || n.own !== 'me' || n.t === 'folder' || !loose(n, cfg) || canHold(DB.map.get((entry(cfg, n.id) || {}).to))) return;
    const m = month(n), f = box && under(box.id, m); out.set(n.id, { key: 'd:' + m, base: f ? f.id : box ? box.id : 0, path: f ? [] : box ? [m] : [DATED, m], to: f ? f.id : null, why: 'ยังเดาเรื่องไม่ได้ จึงแนะนำตามเดือนที่อัป', date: 1 }); });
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
/** ที่แนะนำของไฟล์ที่ยังไม่อยู่ใน Drive ของเรา (grab.js) ใช้หลักเดียวกับของใหม่รอย้าย   list = [{ id, n, t }]   คืน Map id -> { to | spot, why, weak }  to 0 = ชั้นบนสุด */
function suggest(DB, cfg, rules, list, now = Date.now()) {
  const key = id => 'link:' + id, fake = list.map(x => ({ ...x, id: key(x.id), p: 0, own: 'me', up: now, at: now })), map = new Map(DB.map); fake.forEach(n => map.set(n.id, n));
  const D = { ...DB, map, kids: new Map(DB.kids).set(0, [...(DB.kids.get(0) || []).filter(n => n.t === 'folder' || !loose(n, cfg)), ...fake]) }, sug = new Map(plan(D, cfg, rules).map(x => [x.id, x]));
  const ask = { ...cfg.ask }; fake.forEach(n => { if (sug.has(n.id)) ask[n.id] = { to: sug.get(n.id).to }; }); const sp = spare(D, { ...cfg, ask });
  return new Map(list.map(x => { const s = sug.get(key(x.id)), p = sp.get(key(x.id)); return [x.id, s ? { to: s.to, why: s.why, weak: s.weak } : p ? { spot: p, why: p.date ? 'ยังเดาเรื่องไม่ได้ จึงเก็บตามเดือน' : p.why } : { to: 0, why: '' }]; }));
}
const X = { plan, suggest, next, due, groups, spare, dateBox, DATED, VER, loose, entry, words, DAYS };
if (typeof module !== 'undefined') module.exports = X; else root.DeskSort = X;
})(typeof window === 'undefined' ? globalThis : window);
