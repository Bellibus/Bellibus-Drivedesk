/* ask.js — แปลประโยคธรรมดาในช่องค้นหาเป็นคำค้นและเงื่อนไข เช่น “หาเอกสารประชุมปี 2569”  ทำในเครื่องทั้งหมด ไม่ใช้ AI และไม่ส่งชื่อไฟล์ไปไหน
   read(q) แปลประโยค · createAsk().files() ให้คะแนนไฟล์ตามที่แปลได้   ค้นตรงตัวยังเป็นงานของ find.js และผลของมันมาก่อนเสมอ */
(function (root) {
const F = typeof module !== 'undefined' ? require('./find') : root.DeskFind, { norm } = F, DAY = 864e5;
const MON = [['มกราคม', 'มกรา', 'ม.ค.'], ['กุมภาพันธ์', 'กุมภา', 'ก.พ.'], ['มีนาคม', 'มีนา', 'มี.ค.'], ['เมษายน', 'เมษา', 'เม.ย.'], ['พฤษภาคม', 'พฤษภา', 'พ.ค.'], ['มิถุนายน', 'มิถุนา', 'มิ.ย.'], ['กรกฎาคม', 'กรกฎา', 'ก.ค.'], ['สิงหาคม', 'สิงหา', 'ส.ค.'], ['กันยายน', 'กันยา', 'ก.ย.'], ['ตุลาคม', 'ตุลา', 'ต.ค.'], ['พฤศจิกายน', 'พฤศจิกา', 'พ.ย.'], ['ธันวาคม', 'ธันวา', 'ธ.ค.']].map(a => a.map(norm));
const MRE = MON.flat().map(s => s.replace(/\./g, '\\.')).join('|'), monOf = s => MON.findIndex(a => a.includes(s)) + 1;
const KIND = { pdf: ['PDF', ['pdf']], doc: ['Word หรือ Docs', ['doc', 'word']], sheet: ['ชีต', ['sheet']], slide: ['สไลด์', ['slide']], image: ['รูปภาพ', ['image']], video: ['วิดีโอ', ['video']], audio: ['เสียง', ['audio']], folder: ['โฟลเดอร์', ['folder']], form: ['Google Forms', ['form']], zip: ['ไฟล์บีบอัด', ['zip']], docs: ['เอกสาร', ['doc', 'word', 'pdf', 'sheet', 'slide']] };
/* คำบอกชนิดที่ไม่กำกวม ตัดออกจากประโยคได้ทันที · คำสั้นอย่าง “รูป” ต้องรอแยกคำก่อน จะได้ไม่ตัดกลางคำอื่น */
const SAYS = [['pdf', /(?:ไฟล์\s*)?พีดีเอฟ|\bpdf\b/g], ['form', /google\s*forms?\b|กูเกิลฟอร์ม/g], ['doc', /เวิร์ด|\bword\b|\bdocx?\b|google\s*docs?\b/g], ['sheet', /เอ็กเซลล์?|เอ็กเซล|สเปรดชีต|\bexcel\b|\bxlsx?\b|google\s*sheets?\b|ชีต|ชีท/g], ['slide', /พาวเวอร์พอย(?:น?ต์|ท์)?|พรีเซนต์?(?:เทชั่?น)?|\bpower\s*point\b|\bpptx?\b|google\s*slides?\b|สไลด์/g], ['image', /รูปภาพ|รูปถ่าย|ภาพถ่าย|\bphotos?\b|\bimages?\b/g], ['video', /วิดีโอ|วีดีโอ|คลิป|\bvideos?\b/g], ['audio', /ไฟล์เสียง/g], ['zip', /\bzip\b|ไฟล์บีบอัด/g]];
const SHORT = { 'รูป': 'image', 'ภาพ': 'image' };
/* คำประสมที่มีคำขยะหรือคำบอกชนิดอยู่ข้างใน ห้ามตัดแยก */
const WHOLE = /เจ้าหน้าที่|สถานที่|พื้นที่|หน้าที่|ที่ปรึกษา|ที่ประชุม|ที่พัก|รูปแบบ|รูปธรรม|รูปเล่ม|รูปคดี|ภาพรวม|ภาพยนตร์|คุณภาพ|สุขภาพ|ศักยภาพ|สมรรถภาพ|ประสิทธิภาพ|ผู้ป่วยใน|ผู้ป่วยนอก|ภายใน|ของขวัญ|ปีใหม่|เรื่องเล่า|ตัวชี้วัด|ตัวอย่าง|ผู้ป่วย|หน้าปก/;
const JUNK = /เกี่ยว\s*กับ|ค้นหา|ช่วยหา|อยากได้|อยากดู|ต้องการ|อยู่(?:ที่)?ไหน|มีไหม|ให้หน่อย|ทั้งหมด|ที่มีคำว่า|คำว่า|ที่ชื่อ(?:ว่า)?|ชื่อว่า|ในโฟลเดอร์|\b(?:find|search|show|me|the|files?|about|my|all|for)\b/g;
const SKIP = new Set('ที่ ของ ใน จาก เรื่อง ไฟล์ เอกสาร ปี เดือน และ กับ ให้ หน่อย ครับ คับ ค่ะ คะ นะ จ้า ด้วย อัน บ้าง ไหม มี ได้ ฉัน ผม หนู ทุก เมื่อ ตอน ช่วง ว่า ซึ่ง สำหรับ โดย พวก อะไร'.split(' ')), LEAD = new Set('หา ขอ ช่วย เอา ดู เปิด อยาก'.split(' '));
/** norm() แยกสระอำเป็นสองตัว ต้องรวมกลับก่อนแยกคำ แสดงบนจอ หรือส่งให้ Google */
const am = s => s.replace(/\u0e4d\u0e32/g, '\u0e33');
/* คำไทยกับอังกฤษที่ใช้แทนกันในชื่อไฟล์ */
const SAME = [['ประชุม', 'meeting'], ['อบรม', 'training'], ['สอบ', 'exam'], ['วิจัย', 'research'], ['ใบประกาศ', 'ประกาศนียบัตร', 'เกียรติบัตร', 'certificate'], ['งบประมาณ', 'budget'], ['รายงาน', 'report'], ['แผล', 'wound'], ['บาดเจ็บ', 'trauma'], ['ตารางเวร', 'schedule'], ['หลักสูตร', 'course'], ['วิทยานิพนธ์', 'thesis'], ['สรุป', 'summary'], ['ผู้ป่วย', 'คนไข้', 'patient'], ['พยาบาล', 'nurse', 'nursing'], ['โครงการ', 'project'], ['ใบเสร็จ', 'receipt'], ['สัญญา', 'contract']].map(a => a.map(norm));
const ONE = new RegExp(`(${[...SAME.flat().filter(w => /[\u0e00-\u0e7f]/.test(w)).map(am), WHOLE.source].join('|')})`);
const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
const cut = s => SEG ? [...SEG.segment(s)].map(x => x.segment) : s.split(/(\s+)/);
const th = n => n.toLocaleString('th-TH'), be = y => y + 543;
/** ปีที่เขียนมา เป็น ค.ศ.  0 = ไม่ใช่ปี   สองหลักใช้ได้เมื่อมีคำว่าปีหรือเดือนกำกับ */
const year = (s, two) => { const n = +s; return s.length === 4 ? n >= 2530 && n <= 2599 ? n - 543 : n >= 1990 && n <= 2050 ? n : 0 : !two ? 0 : n >= 50 ? n + 1957 : n >= 10 && n <= 40 ? n + 2000 : 0; };

/** แปลประโยค   off = เงื่อนไขที่ผู้ใช้แตะเอาออก   owners = ชื่อเจ้าของไฟล์ที่มีจริง
    คืน { runs, c, chips, plain }  runs = คำค้น แต่ละกลุ่มมีทางเลือกได้ (หรือ) s = ไว้แสดง t = ไว้เทียบ · plain = ไม่มีอะไรต้องแปล เป็นแค่คำค้นธรรมดา */
function read(q, { now = Date.now(), off = [], owners = [] } = {}) {
  let s = ' ' + am(norm(q)).replace(/([\u0e00-\u0e7f])(?=[a-z0-9])/g, '$1 ').replace(/([a-z0-9])(?=[\u0e00-\u0e7f])/g, '$1 ').replace(/[“”"?!]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const c = { ys: [], m: 0, fiscal: false, from: 0, to: 0, kinds: [], own: '', star: false, min: 0, max: 0, fresh: false }, chips = [], D = new Date(now), Y = D.getFullYear(), M = D.getMonth(), day0 = new Date(Y, M, D.getDate()).getTime();
  let changed = false; const no = k => off.includes(k), take = (re, fn) => { s = s.replace(re, (...a) => { const r = fn(...a); if (r === false) return a[0]; changed = true; return ' '; }); };
  const chip = (k, t) => { if (!chips.some(x => x.k === k)) chips.push({ k, t, off: no(k) }); }, span = (a, b, t) => { chip('when', t); if (!no('when')) { c.from = a; c.to = b; } };
  const setY = (ys, fiscal) => { ys = [...new Set(ys)].sort(); chip('year', (fiscal ? 'ปีงบ ' : 'ปี ') + (ys.length > 2 && ys.at(-1) - ys[0] === ys.length - 1 ? be(ys[0]) + ' ถึง ' + be(ys.at(-1)) : ys.map(be).join(', '))); if (!no('year')) { c.ys = ys; c.fiscal = !!fiscal; } }, setM = m => { chip('mon', 'เดือน' + MON[m - 1][0]); if (!no('mon')) c.m = m; };
  /* เวลาแบบเทียบกับวันนี้ */
  take(/วันนี้/g, () => span(day0, now + DAY, 'วันนี้')); take(/เมื่อวาน(?:นี้)?/g, () => span(day0 - DAY, day0, 'เมื่อวาน'));
  { const mon = day0 - (D.getDay() + 6) % 7 * DAY; take(/(?:สัปดาห์|อาทิตย์)นี้/g, () => span(mon, now + DAY, 'สัปดาห์นี้')); take(/(?:สัปดาห์|อาทิตย์)(?:ที่แล้ว|ก่อน)/g, () => span(mon - 7 * DAY, mon, 'สัปดาห์ที่แล้ว')); }
  take(/เดือนนี้/g, () => { setY([Y]); setM(M + 1); }); take(/เดือน(?:ที่แล้ว|ก่อน)/g, () => { const d = new Date(Y, M - 1, 1); setY([d.getFullYear()]); setM(d.getMonth() + 1); });
  take(/ปีนี้/g, () => setY([Y])); take(/ปี(?:ที่แล้ว|ก่อน)/g, () => setY([Y - 1]));
  take(/(\d{1,2})\s*ปี\s*(?:ที่แล้ว|ก่อน)/g, (_, n) => setY([Y - n]));
  take(/(?:(?:ใน|ย้อนหลัง|ช่วง)\s*)(\d{1,3})\s*(วัน|สัปดาห์|อาทิตย์|เดือน|ปี)(?:\s*(?:ที่ผ่านมา|ล่าสุด|ที่แล้ว|นี้))?|(\d{1,3})\s*(วัน|สัปดาห์|อาทิตย์|เดือน|ปี)\s*(?:ที่ผ่านมา|ล่าสุด|หลังสุด)/g, (_, a, u, a2, u2) => { const n = +(a || a2), w = u || u2, d = w === 'วัน' ? 1 : w === 'เดือน' ? 30.44 : w === 'ปี' ? 365.25 : 7; if (!n) return false; span(now - n * d * DAY, now + DAY, `ใน ${th(n)} ${w}ที่ผ่านมา`); });
  /* เดือนและปีที่ระบุ */
  const ys = []; let fiscal = false;
  take(/ปีงบ(?:ประมาณ)?\s*(?:พ\.ศ\.\s*)?(\d{4}|\d{2})(?!\d)/g, (_, a) => { const y = year(a, 1); if (!y) return false; ys.push(y); fiscal = true; });
  take(/(?:ปี\s*)?(?:(?:พ|ค)\.ศ\.\s*)?(\d{4})\s*(?:-|–|ถึง)\s*(?:ปี\s*)?(\d{4})(?!\d)/g, (_, a, b) => { const x = year(a), y = year(b); if (!x || !y || y < x || y - x > 20) return false; for (let i = x; i <= y; i++) ys.push(i); });
  take(new RegExp(`(?:เดือน\\s*|(?:วันที่\\s*)?\\d{1,2}\\s*)?(${MRE})(?:\\s*(?:ปี\\s*)?(\\d{4}|\\d{2})(?!\\d))?`, 'g'), (_, m, y) => { setM(monOf(m)); if (y) { const v = year(y, 1); if (v) ys.push(v); } });
  take(/ปี\s*(?:(?:พ|ค)\.ศ\.\s*)?(\d{4}|\d{2})(?![\d./-])/g, (_, a) => { const y = year(a, 1); if (!y) return false; ys.push(y); });
  { const rest = s.replace(/(?:^|\s)\d{4}(?=\s)/g, ' ').trim(); if (rest || ys.length) take(/(\s)(\d{4})(?=\s)/g, (_, b, a) => { const y = year(a); if (!y) return false; ys.push(y); }); } // ตัวเลขปีโดดๆ ไม่มีคำอื่น ให้ค้นตรงตัว
  if (ys.length) setY(ys, fiscal);
  /* เจ้าของ ดาว ขนาด ล่าสุด */
  const own = (v, t) => { chip('own', t); if (!no('own')) c.own = v; };
  take(/ของ(?:ฉัน|ผม|หนู|เราเอง|ตัวเอง)|ที่(?:ฉัน|ผม|หนู)(?:ทำ|สร้าง|เขียน)|\bmy\b/g, () => own('me', 'ของฉัน')); take(/(?:ที่)?(?:ของ)?(?:คนอื่น|เพื่อน)แชร์(?:มา)?(?:ให้)?(?:ฉัน|ผม|หนู)?|ที่แชร์มา(?:ให้)?|แชร์ให้(?:ฉัน|ผม|หนู)|ของคนอื่น/g, () => own('them', 'ของคนอื่น'));
  for (const o of owners) { const full = am(norm(o)).trim(), one = full.split(/\s+/)[0]; if (one.length < 3 || c.own) continue; for (const x of [full, one]) for (const p of ['ของ', 'จาก']) for (const g of ['', ' ', 'คุณ', 'พี่', 'อาจารย์', 'หมอ']) { const i = s.indexOf(p + g + x); if (i < 0 || c.own) continue; s = s.slice(0, i) + ' ' + s.slice(i + (p + g + x).length); changed = true; own('=' + o, 'ของ ' + o); } if (chips.some(x => x.k === 'own')) break; }
  take(/(?:ที่)?(?:ติดดาว|ปักหมุด)(?:ไว้)?/g, () => { chip('star', 'ติดดาว'); if (!no('star')) c.star = true; });
  take(/(?:ขนาด)?\s*(ใหญ่กว่า|มากกว่า|เกิน|เล็กกว่า|น้อยกว่า|ไม่เกิน)\s*(\d+(?:\.\d+)?)\s*(mb|gb|เมกะไบต์|เมก|เม็ก|กิ๊ก|กิกะไบต์|กิก)/g, (_, w, n, u) => { const g = /^(gb|กิ)/.test(u), mb = n * (g ? 1000 : 1), less = /เล็ก|น้อย|ไม่/.test(w); chip('size', (less ? 'ไม่เกิน ' : 'เกิน ') + n + (g ? ' GB' : ' MB')); if (!no('size')) c[less ? 'max' : 'min'] = mb; });
  take(/ไฟล์ใหญ่|ขนาดใหญ่/g, () => { chip('size', 'เกิน 40 MB'); if (!no('size')) c.min = 40; });
  take(/(?:อัน|ฉบับ|ตัว)?ล่าสุด|(?:ที่)?เพิ่ง(?:แก้ไข|แก้|ทำ|สร้าง)|ใหม่สุด|ใหม่ที่สุด/g, () => { chip('new', 'ล่าสุดก่อน'); if (!no('new')) c.fresh = true; });
  const kind = k => { chip('kind-' + k, KIND[k][0]); if (!no('kind-' + k)) c.kinds.push(k); }; SAYS.forEach(([k, re]) => take(re, (m, at) => s[at - 1] === '.' ? false : kind(k))); // “รายงาน.pdf” คือชื่อไฟล์ ไม่ใช่การบอกชนิด
  take(JUNK, () => {});
  /* ที่เหลือคือคำค้น แยกคำแล้วทิ้งคำขยะ คำที่ติดกันเก็บเป็นกลุ่มเดียว */
  const runs = []; let cur = null, or = false, papers = false, first = true; const end = () => { if (cur) { const r = { s: cur.join(''), t: norm(cur.join('')), parts: solid(cur).map(norm) }; if (or && runs.length) { runs.at(-1).push(r); or = false; } else { or = false; runs.push([r]); } } cur = null; }, word = w => { (cur ||= []).push(w); first = false; };
  s.split(ONE).forEach((piece, i) => { if (i % 2) return word(piece); for (const w of cut(piece)) {
    if (!/[\u0e01-\u0e2ea-z0-9]/.test(w)) { if (/\s/.test(w)) end(); continue; }
    if (w === 'หรือ') { end(); or = runs.length > 0; changed = true; continue; }
    if (first && LEAD.has(w) || SKIP.has(w)) { if (w === 'เอกสาร') papers = true; end(); changed = true; continue; }
    if (w === 'โฟลเดอร์' && first) { end(); kind('folder'); changed = true; continue; }
    if (SHORT[w]) { end(); kind(SHORT[w]); changed = true; continue; } word(w); } }); end();
  if (!runs.length && papers && !c.kinds.length && chips.length) kind('docs');
  return { runs: runs.slice(0, 8), c, chips, plain: !changed, words: [...new Set(runs.flat().flatMap(r => [r.t, ...r.parts]))], years: c.ys.flatMap(y => [String(be(y)), String(y)]) };
}
/** ชิ้นไทยที่สั้นหรือกว้างเกินไปไม่ใช้ตัดสิน เพราะอยู่ในแทบทุกชื่อ ยกเว้นไม่มีชิ้นอื่นเหลือ */
function solid(a) { const b = a.filter(w => !/^[\u0e00-\u0e7f]/.test(w) || w.length > 2 && w !== 'การ' && w !== 'ความ'); return b.length ? b : [a.join('')]; }

/** ปีและเดือนที่เขียนอยู่ในชื่อ: 2569 · 2026-03 · 20260312 · 5.11.69 · มี.ค. 69   คืน { y, m, p }  p = คู่ปีเดือน */
function clues(name) {
  let s = ' ' + norm(name) + ' '; const y = new Set(), m = new Set(), p = [], add = (yy, mm) => { if (yy) y.add(yy); if (mm) m.add(mm); if (yy && mm) p.push([yy, mm]); }, eat = (re, fn) => { s = s.replace(re, (...a) => fn(...a) ? a[1] + ' ' : a[0]); };
  eat(/(^|\D)(\d{4})([-_.]?)(0[1-9]|1[0-2])(?:\3(?:0[1-9]|[12]\d|3[01]))?(?=\D)/g, (_, b, a, sep, c) => { const v = year(a); if (v) add(v, +c); return v; });
  eat(/(^|\D)(?:0?[1-9]|[12]\d|3[01])[-./_](0?[1-9]|1[0-2])[-./_](\d{4}|\d{2})(?=\D)/g, (_, b, c, a) => { const v = year(a, 1); if (v) add(v, +c); return v; });
  eat(new RegExp(`()(${MRE})[\\s_-]*(\\d{4}|\\d{2})?(?=\\D)`, 'g'), (_, b, c, a) => { add(a ? year(a, 1) : 0, monOf(c)); return 1; });
  eat(/(^|\D)(\d{4})(?=\D)/g, (_, b, a) => { const v = year(a); if (v) add(v); return v; });
  return { y, m, p };
}
/** ไฟล์ตรงช่วงเวลาไหม  0 = ไม่ตรง · 1 = ดูจากวันที่สร้างหรือแก้ไข · 3 = เขียนอยู่ในชื่อหรือโฟลเดอร์
    ชื่อบอกปีอื่นไว้ชัด = ไม่ตรง แม้เพิ่งแก้ไขปีนี้ */
function dated(c, n, k, made) {
  const ds = [made, n.at].filter(Boolean); if (c.from && !ds.some(t => t >= c.from && t < c.to)) return 0; if (!c.ys.length && !c.m) return 1;
  const near = f => k.find(f) || null, fy = (y, m) => c.fiscal && m >= 10 ? y + 1 : y, a = c.ys.length ? near(x => x.y.size) : null, b = c.m ? near(x => x.m.size) : null;
  const yOk = a && ([...a.y].some(y => c.ys.includes(y)) && !(c.fiscal && a.p.length && !a.p.some(x => c.ys.includes(fy(...x)))) || a.p.some(x => c.ys.includes(fy(...x)))), mOk = b && b.m.has(c.m);
  if (a && !yOk || b && !mOk) return 0; if ((a || !c.ys.length) && (b || !c.m)) return 3;
  return ds.some(t => { const d = new Date(t), m = d.getMonth() + 1; return (a || !c.ys.length || c.ys.includes(fy(d.getFullYear(), m))) && (b || !c.m || m === c.m); }) ? a || b ? 2 : 1 : 0;
}
const alt = w => { const g = SAME.find(a => a.includes(w)); return g ? g.filter(x => x !== w) : []; }, EDGE = /[a-z0-9]/;
/** คำนี้อยู่ในข้อความไหม คำอังกฤษที่ใช้แทนต้องขึ้นต้นคำ  2 = ตรง 1 = คำแทน */
const has = (h, w) => (/^\d+$/.test(w) ? h.split(/\D+/).includes(w) : h.includes(w)) ? 2 : alt(w).some(x => { const i = h.indexOf(x); return i >= 0 && !(EDGE.test(x) && i && EDGE.test(h[i - 1])); }) ? 1 : 0;

/** path(n) = ชื่อโฟลเดอร์ที่ครอบ คั่นด้วย ›   made(n) = เวลาที่สร้าง */
function createAsk({ path, made }) {
  let memo = new WeakMap(); const hay = n => { let h = memo.get(n); if (!h) { const p = norm(path(n)); memo.set(n, h = { n: norm(n.n), p, k: null }); } return h; };
  const when = h => h.k ||= [h.n, ...h.p.split('›').reverse()].map(clues);
  const fits = (n, c) => (!c.kinds.length || c.kinds.some(k => KIND[k][1].includes(n.tt || n.t))) && (!c.own || (c.own === 'me' ? n.own === 'me' : c.own === 'them' ? n.own !== 'me' : n.own === c.own.slice(1))) && (!c.star || n.star) && (!c.min || n.mb >= c.min) && (!c.max || n.t !== 'folder' && n.mb && n.mb <= c.max);
  const pass = (n, c) => { if (!fits(n, c)) return 0; return c.from || c.ys.length || c.m ? dated(c, n, when(hay(n)), made(n)) : 1; };
  const run = (h, r) => { const whole = has(h.n, r.t); if (whole) return whole * 20 + (h.n.startsWith(r.t) ? 5 : 0); let s = 0, inName = 0; for (const w of r.parts) { const x = has(h.n, w); if (x) { s += x * 5; inName++; } else if (has(h.p, w)) s += 1; else return 0; } return s + inName; };
  return { pass, forget() { memo = new WeakMap(); },
    /** near = ไม่มีไฟล์ที่ตรงครบทุกคำ จึงคืนไฟล์ที่ตรงอย่างน้อยครึ่งหนึ่ง */
    files(list, k) {
      const { runs, c } = k, out = [], any = k.chips.some(x => !x.off); if (!runs.length && !any) return { list: [], near: false };
      const order = (a, b) => (c.fresh ? 0 : b[0] - a[0]) || b[1].at - a[1].at, ok = [];
      for (const n of list) { if (!fits(n, c)) continue; const h = hay(n); let s = 0, all = true; for (const g of runs) { const x = Math.max(...g.map(r => run(h, r))); if (!x) { all = false; break; } s += x; } if (!all || k.plain && !runs.some(g => g.some(r => r.parts.some(w => has(h.n, w))))) { ok.push(n); continue; } const d = pass(n, c); if (d) out.push([s + d * 6 + (n.star ? 2 : 0), n]); }
      if (out.length || !runs.length) return { list: out.sort(order).map(x => x[1]), near: false };
      const ws = [...new Set(runs.flat().flatMap(r => r.parts))].filter(w => w.length > 2); if (ws.length < 2) return { list: [], near: false };
      for (const n of ok) { const h = hay(n), hit = ws.filter(w => has(h.n, w)).length; if (hit * 2 >= ws.length && pass(n, c)) out.push([hit, n]); }
      return { list: out.sort(order).map(x => x[1]), near: out.length > 0 };
    } };
}
const X = { read, clues, createAsk };
if (typeof module !== 'undefined') module.exports = X; else root.DeskAsk = X;
})(typeof window === 'undefined' ? globalThis : window);
