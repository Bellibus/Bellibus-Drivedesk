/* จัดหมวดอัตโนมัติ (sort.js) ชื่อทั้งหมดสมมติ */
const A = require('assert').deepStrictEqual, S = require('../store');
let D; try { D = require('../sort'); } catch (_) { D = {}; }
let ok = 0, bad = 0; const t = (n, f) => { try { f(); ok++; } catch (e) { bad++; console.log('ตก', n, '\n ', e.message); } };
const F = 'application/vnd.google-apps.folder';
/** ทุกโลกมีโฟลเดอร์หลักของแต่ละหมวดให้เป็นปลายทาง */
const BASE = [['Dw', 'กล่องหนึ่ง', 'root', 1], ['Dme', 'กล่องสอง', 'root', 1]];
/** list: [id, ชื่อ, แม่, เป็นโฟลเดอร์] */
const world = (list, c = {}) => {
  list = [...BASE, ...list]; const cfg = { cats: [{ id: 'w', n: 'งาน' }, { id: 'me', n: 'ส่วนตัว' }], rules: [], fileCat: {}, ask: {}, sys: {}, locks: { trees: ['lock'], items: [] }, ...c, main: { Dw: 'w', Dme: 'me', ...c.main } };
  const raw = new Map(list.map(([id, name, p = 'root', dir]) => [id, { id, name, parents: [p], mimeType: dir ? F : 'application/pdf', ownedByMe: true, modifiedTime: '2026-01-01T00:00:00Z' }]));
  return [S.build(raw, cfg, 'root'), cfg, S.view(cfg, {}).rules];
};
const plan = (...a) => D.plan(...world(...a));
const goes = (...a) => Object.fromEntries(plan(...a).map(x => [x.id, x.to]));
const got = (...a) => Object.fromEntries(plan(...a).map(x => [x.id, x.cat]));
const rule = { rules: [{ re: '^ABC-', label: 'ชื่อขึ้นต้น ABC', cat: 'w' }] };

t('ชื่อเข้ากฎ: ได้หมวดทั้งไฟล์และโฟลเดอร์ พร้อมเหตุผล', () => { const r = plan([['a', 'ABC-1.pdf'], ['b', 'ABC-งาน', 'root', 1]], rule); A(r.map(x => [x.id, x.cat, x.why]), [['a', 'w', 'ชื่อขึ้นต้น ABC'], ['b', 'w', 'ชื่อขึ้นต้น ABC']]); });
t('ไม่มีหลักฐาน = ไม่เดา', () => A(got([['a', 'อะไรไม่รู้.pdf']]), {}));
t('ชื่อเดียวกับที่เคยจัด ต่างแค่เลขและคำว่าสำเนา', () => A(got([['old', 'Budget plan 2568.pdf'], ['a', 'สำเนาของ Budget plan 2569 (1).pdf']], { fileCat: { old: 'me' } }), { a: 'me' }));
t('เรียนจากคำที่เคยจัดไว้สองครั้ง', () => A(got([['o1', 'yoga morning.pdf'], ['o2', 'yoga evening.pdf'], ['a', 'yoga retreat.pdf']], { fileCat: { o1: 'me', o2: 'me' } }), { a: 'me' }));
t('คำเดียวจากตัวอย่างเดียว ยังไม่พอ', () => A(got([['o1', 'yoga morning.pdf'], ['a', 'yoga retreat.pdf']], { fileCat: { o1: 'me' } }), {}));
t('เรียนจากไฟล์ในโฟลเดอร์ที่มีหมวดแล้ว', () => A(got([['d', 'คลาส', 'root', 1], ['1', 'yoga a1.pdf', 'd'], ['2', 'yoga b2.pdf', 'd'], ['3', 'yoga c3.pdf', 'd'], ['4', 'yoga d4.pdf', 'd'], ['a', 'yoga retreat.pdf']], { main: { d: 'me' } }), { a: 'me' }));
t('คำที่อยู่หลายหมวดเท่ากัน ไม่ใช้ตัดสิน', () => A(got([['o1', 'yoga morning.pdf'], ['o2', 'yoga evening.pdf'], ['o3', 'yoga lesson.pdf'], ['o4', 'yoga report.pdf'], ['a', 'yoga retreat.pdf']], { fileCat: { o1: 'me', o2: 'me', o3: 'w', o4: 'w' } }), {}));
t('คำที่อยู่ในกลุ่มยังไม่แน่ใจด้วย ไม่ใช้ตัดสิน', () => A(got([['o1', 'yoga morning.pdf'], ['o2', 'yoga evening.pdf'], ['u1', 'yoga x', 'root', 1], ['u2', 'yoga y', 'root', 1], ['a', 'yoga retreat.pdf']], { fileCat: { o1: 'me', o2: 'me', u1: 'unsure', u2: 'unsure' } }), {}));
t('ตัดคำไทยที่เขียนติดกัน', () => A(got([['o1', 'ใบเสร็จค่าไฟฟ้า.pdf'], ['o2', 'ใบเสร็จโรงแรม.pdf'], ['a', 'ใบเสร็จร้านอาหาร.pdf']], { fileCat: { o1: 'me', o2: 'me' } }), { a: 'me' }));
t('คำกว้างๆ และตัวเลข ไม่นับเป็นหลักฐาน', () => A(got([['o1', 'เอกสาร 2568.pdf'], ['o2', 'เอกสาร final.pdf'], ['o3', 'IMG_1111.jpg'], ['o4', 'IMG_2222.jpg'], ['a', 'เอกสาร 2568 final v2.pdf'], ['b', 'IMG_3333.jpg']], { fileCat: { o1: 'me', o2: 'me', o3: 'w', o4: 'w' } }), {}));
t('หมวดที่ลบไปแล้ว ไม่ถูกใช้', () => A(got([['o1', 'yoga morning.pdf'], ['o2', 'yoga evening.pdf'], ['a', 'yoga retreat.pdf']], { fileCat: { o1: 'gone', o2: 'gone' } }), {}));
const nm = { cats: [{ id: 'w', n: 'ตึก XYZW' }, { id: 'me', n: 'ส่วนตัว' }] };
t('ชื่อย่อภาษาอังกฤษในชื่อหมวด ใช้จัดได้', () => A(got([['a', 'ตารางเวร XYZW มกราคม.pdf']], nm), { a: 'w' }));
t('ชื่อย่อในชื่อหมวด แต่ผู้ใช้จัดคำนั้นไว้หมวดอื่นด้วย = ไม่เดา', () => A(got([['o1', 'xyzw party.pdf'], ['o2', 'xyzw trip.pdf'], ['a', 'XYZW มกราคม.pdf']], { ...nm, fileCat: { o1: 'me', o2: 'me' } }), {}));
t('ชื่อแปลกๆ เช่น constructor ไม่ทำให้พัง', () => A(got([['a', 'constructor __proto__ toString.pdf'], ['b', ''], ['c', '...']]), {}));
t('ไม่แตะของที่ผู้ใช้จัดเอง โฟลเดอร์หลัก ของล็อก ของในโฟลเดอร์ และที่บอกให้อยู่ที่เดิม', () => A(got([['a', 'ABC-1'], ['b', 'ABC-2', 'root', 1], ['lock', 'ABC-3', 'root', 1], ['d', 'x', 'root', 1], ['in', 'ABC-4', 'd'], ['e', 'ABC-5']], { ...rule, fileCat: { a: 'me' }, main: { b: 'unsure', d: 'me' }, ask: { e: { keep: 1 } } }), {}));
const tree = [['p', 'คลาส', 'root', 1], ['y', 'yoga', 'p', 1], ['1', 'yoga a.pdf', 'y'], ['2', 'yoga b.pdf', 'y'], ['3', 'yoga c.pdf', 'y'], ['z', 'boxing', 'p', 1], ['4', 'boxing a.pdf', 'z']], md = { main: { p: 'me' } };
t('ปลายทาง: โฟลเดอร์ย่อยที่มีของคล้ายกัน', () => A(goes([...tree, ['a', 'yoga retreat.pdf']], md), { a: 'y' }));
t('ปลายทาง: กฎที่ระบุโฟลเดอร์ไว้ ใช้ตามนั้น', () => A(goes([...tree, ['a', 'ABC-1.pdf']], { ...md, rules: [{ re: '^ABC-', label: 'x', cat: 'me', to: 'z' }] }), { a: 'z' }));
t('ปลายทาง: สูสีกันหลายโฟลเดอร์ ใช้โฟลเดอร์ที่ครอบ', () => A(goes([['p', 'คลาส', 'root', 1], ['y', 'yoga', 'p', 1], ['z', 'yoga', 'p', 1], ['1', 'yoga.pdf', 'y'], ['2', 'yoga.pdf', 'z'], ['a', 'yoga retreat.pdf']], md), { a: 'p' }));
t('ปลายทาง: หมวดมีหลายโฟลเดอร์และเลือกไม่ได้ = ไม่เสนอ', () => A(goes([['q', 'อื่น', 'root', 1], ['a', 'ABC-1.pdf']], { ...rule, main: { q: 'w' } }), {}));
const DAY = 864e5, T0 = 1e12, late = (ask, c = {}) => { const [db, cfg] = world([['a', 'ABC-1.pdf'], ['f', 'ABC-2', 'root', 1]], { ...rule, askOn: 1, ask, ...c }); return D.due(db, cfg, T0); };
t('รอบแรก: ของที่มีอยู่แล้วได้ที่แนะนำ แต่ไม่จับเวลา', () => { const w = world([['a', 'ABC-1.pdf']], rule); A([D.next(...w, T0).a.to, D.next(...w, T0).a.old], ['Dw', 1]); });
t('ของที่มาทีหลัง เริ่มจับเวลา และไม่จดซ้ำ', () => { const w = world([['a', 'ABC-1.pdf']], { ...rule, askOn: 1 }), e = D.next(...w, T0).a; A([e.to, e.at, e.old], ['Dw', T0, undefined]); w[1].ask.a = e; A(D.next(...w, T0 + DAY), {}); });
t('ไม่มีที่แนะนำ = ไม่จับเวลา แต่จำว่าเป็นของใหม่', () => A(D.next(...world([['a', 'qqq.pdf']], { askOn: 1 }), T0), { a: {} }));
t('โฟลเดอร์ที่แนะนำหายไป เสนอใหม่และเริ่มนับใหม่', () => A(D.next(...world([['a', 'ABC-1.pdf']], { ...rule, askOn: 1, ask: { a: { to: 'gone', at: 1 } } }), T0).a, { to: 'Dw', cat: 'w', why: 'ชื่อขึ้นต้น ABC', at: T0 }));
t('ครบ 7 วันจึงย้าย ก่อนนั้นไม่ย้าย', () => { A(late({ a: { to: 'Dw', at: T0 - 7 * DAY } }), ['a']); A(late({ a: { to: 'Dw', at: T0 - 7 * DAY + 1 } }), []); });
t('ไม่ย้ายเอง: ไม่จับเวลา อยู่ที่เดิม ใส่หมวดแล้ว ปิดสวิตช์ ปลายทางล็อก และโฟลเดอร์', () => { const e = { to: 'Dw', at: 1 }; A([late({ a: { ...e, old: 1 } }), late({ a: { keep: 1, ...e } }), late({ a: e }, { fileCat: { a: 'w' } }), late({ a: e }, { autoMove: false }), late({ a: { to: 'lock', at: 1 } }), late({ f: e })], [[], [], [], [], [], []]); });
t('รหัสนำหน้า: ไปโฟลเดอร์ที่มีรหัสเดียวกันอยู่ลึกแค่ไหนก็ได้', () => A(goes([['p', 'แผนก', 'root', 1], ['y', 'ตา', 'p', 1], ['z', 'หู', 'p', 1], ['1', 'EYE-001-(ก)', 'y'], ['2', 'EYE-002-(ข)', 'y'], ['3', 'EAR-001-(ก)', 'z'], ['4', 'EAR-002', 'z'], ['a', 'EYE-009-(ใหม่)']]), { a: 'y' }));
t('โฟลเดอร์ใหม่ไม่ถูกแนะนำให้ย้ายเข้าตัวเอง', () => A(goes([['y', 'EYE-010', 'root', 1], ['1', 'EYE-001', 'y'], ['2', 'EYE-002', 'y']]), {}));
t('ชื่อจากกล้องไม่ใช่รหัส', () => A(goes([['y', 'เที่ยว', 'root', 1], ['1', 'IMG_0001.jpg', 'y'], ['2', 'IMG_0002.jpg', 'y'], ['a', 'IMG_0009.jpg']]), {}));
t('โฟลเดอร์ใหม่ที่ยังว่าง: ใช้ชื่อโฟลเดอร์ได้ แต่ไม่ย้ายเอง', () => { const w = world([...[...'กขคงจฉชซฌญฎฏฐฑฒณ'].map(x => ['f' + x, x + '.pdf', 'Dw']), ['n', 'เอกสารรางวัล', 'root', 1], ['a', 'ขอรับรางวัล.docx']], { askOn: 1, fileCat: { n: 'me' } }), e = D.next(...w, T0).a; A([e.to, e.weak], ['n', 1]); w[1].ask.a = { ...e, at: 1 }; A(D.due(w[0], w[1], T0), []); });
t('โฟลเดอร์ที่คนอื่นเป็นเจ้าของหรือล็อก ไม่ใช่ปลายทาง', () => A(goes([['lock', 'ล็อก', 'root', 1], ['1', 'EYE-001', 'lock'], ['2', 'EYE-002', 'lock'], ['a', 'EYE-009']]), {}));
t('วิธีเดารุ่นใหม่: คิดคำแนะนำเก่าใหม่ครั้งเดียว ที่ผู้ใช้ให้อยู่ที่เดิมไม่แตะ', () => { const w = world([['a', 'ABC-1.pdf'], ['b', 'qqq.pdf'], ['c', 'ABC-3.pdf']], { ...rule, askOn: 1, ask: { a: { to: 'Dme', at: 1 }, b: { old: 1, to: 'Dme', at: 1 }, c: { keep: 1 } } }), r = D.next(...w, T0); A([r.a.to, r.a.at, r.b, r.c], ['Dw', T0, { old: 1 }, undefined]); w[1].askV = D.VER; A(D.next(...w, T0), {}); });
const pics = [['i1', 'IMG_1.jpg'], ['i2', 'IMG_2.jpg'], ['i3', 'S__3.jpg']], asPic = w => { w[0].kids.get(0).forEach(n => { if (/jpg$/.test(n.n)) n.t = 'image'; }); return w; };
t('เสนอโฟลเดอร์ใหม่: รูปไม่มีชื่อ และไฟล์ชื่อคล้ายกัน', () => { const w = asPic(world([...pics, ['a', 'สมัครงานวิ่งมาราธอน 5.pdf'], ['b', 'แผนที่ งานวิ่งมาราธอน 5 (1).pdf'], ['c', 'qqq.pdf']])); const g = D.groups(w[0], w[1]); A(g.map(x => x.ids), [['i1', 'i2', 'i3'], ['a', 'b']]); A(/มาราธอน/.test(g[1].name), true); });
t('รูปไม่มีชื่อรูปต่อไป ไปโฟลเดอร์ที่ผู้ใช้สร้างไว้', () => { const w = asPic(world([['box', 'รูป', 'root', 1], pics[0]], { picBox: 'box', fileCat: { box: 'me' } })); A(D.plan(...w).map(x => [x.id, x.to]), [['i1', 'box']]); });
const yr = [['p', 'พยาบาล', 'root', 1], ['x', 'แนวทาง', 'p', 1], ['y', 'ชุดข้อมูล', 'p', 1], ['1', '01_เรื่องหนึ่ง_68-ABC-01_.pdf', 'x'], ['2', '68-ABC-03_แบบ.docx', 'y']];
t('รหัสมีปีนำหน้า: เรื่องเลขเดียวกันของปีก่อน ไปโฟลเดอร์เดียวกัน', () => A(goes([...yr, ['a', '69-ABC-01_ใหม่.pdf'], ['b', '69-ABC-03_ใหม่.pdf']]), { a: 'x', b: 'y' }));
t('รหัสมีปีนำหน้า: เลขที่ไม่เคยมี ได้โฟลเดอร์ที่ครอบ แต่ไม่ย้ายเอง', () => A(plan([...yr, ['a', '69-ABC-09_ใหม่.pdf']]).map(x => [x.to, x.weak]), [['p', 1]]));
t('รหัสตรงกับชื่อโฟลเดอร์: แนะนำ แต่ไม่ย้ายเอง', () => A(plan([['p', 'ก', 'root', 1], ['q', 'ข', 'p', 1], ['r', 'QRS', 'q', 1], ['1', 'x.pdf', 'r'], ['a', '70-QRS-02_แบบ.pdf']]).map(x => [x.to, x.weak]), [['r', 1]]));
t('วันที่ไม่ใช่รหัส', () => A(D.groups(...world([['a', '25-Dec-26 ก.pdf'], ['b', '26-Dec-26 ข.pdf']])), []));
t('รหัสเดียวกันแต่ไม่มีโฟลเดอร์: เสนอโฟลเดอร์ใหม่ตามรหัส', () => A(D.groups(...world([['a', '70-QRS-01_ก.pdf'], ['b', '70-QRS-02_ข.pdf'], ['c', 'qqq.pdf']])).map(g => [g.name, g.ids]), [['QRS', ['a', 'b']]]));
const sp = (l, c) => { const w = world(l, c); return Object.fromEntries([...D.spare(...w)].map(([i, s]) => [i, [s.base, s.path, s.to]])); };
t('เดาไม่ได้: แนะนำตามเดือนที่อัปทันที ใช้โฟลเดอร์ที่มีแล้ว', () => { A(sp([['a', 'qqq.pdf']]), { a: [0, ['เก็บตามวันที่อัป', '2026-01'], null] }); A(sp([['b', 'กล่องเดือน', 'root', 1], ['a', 'qqq.pdf']], { dateBox: 'b' }), { a: ['b', ['2026-01'], null] }); A(sp([['b', 'เก็บตามวันที่อัป', 'root', 1], ['m', '2026-01', 'b', 1], ['a', 'qqq.pdf']]), { a: ['m', [], 'm'] }); });
t('เดือนที่อัปดูจากวันที่สร้างใน Drive ไม่ใช่วันที่แก้', () => { const w = world([['a', 'qqq.pdf']]); w[0].map.get('a').up = +new Date(2025, 10, 30); A(D.spare(...w).get('a').path[1], '2025-11'); });
t('แนะนำตามเดือน: ไม่จดเป็นที่แนะนำ จึงไม่ย้ายเองแม้นานแค่ไหน', () => { const w = world([['a', 'qqq.pdf']], { askOn: 1 }), e = D.next(...w, T0).a; A(e, {}); w[1].ask.a = e; A(D.due(w[0], w[1], T0 + 99 * DAY), []); });
t('มีที่แนะนำแล้ว หรือให้อยู่ที่เดิม: ไม่แนะนำตามเดือน', () => A(sp([['a', 'ABC-1.pdf'], ['b', 'qqq.pdf']], { ask: { a: { to: 'Dw' }, b: { keep: 1 } } }), {}));
t('ของในโฟลเดอร์ตามเดือนไม่ใช่หลักฐานในการเดา', () => A(goes([['b', 'เก็บตามวันที่อัป', 'root', 1], ['m', '2026-01', 'b', 1], ['1', 'EYE-001 yoga.pdf', 'm'], ['2', 'EYE-002 yoga.pdf', 'm'], ['3', 'yoga a.pdf', 'm'], ['a', 'EYE-003 yoga.pdf']]), {}));
t('ไฟล์จากลิงก์: ใช้รหัสและของที่จัดไว้ เดาไม่ได้ไปตามเดือน โฟลเดอร์ไปชั้นบนสุด และไม่แก้รายการเดิม', () => { const w = world([['1', 'EYE-001 yoga.pdf', 'Dw'], ['2', 'EYE-002 yoga.pdf', 'Dw']]), n = w[0].map.size, k = w[0].kids.get(0).length, r = D.suggest(...w, [{ id: '1', n: 'EYE-009 run.pdf', t: 'pdf' }, { id: 'z', n: 'qqq.pdf', t: 'pdf' }, { id: 'd', n: 'zzz', t: 'folder' }], Date.UTC(2026, 11, 15)); A([r.get('1').to, r.get('z').spot.path, r.get('d').to], ['Dw', ['เก็บตามวันที่อัป', '2026-12'], 0]); A([w[0].map.size, w[0].kids.get(0).length], [n, k]); });
console.log(`ผ่าน ${ok} · ตก ${bad}`); process.exit(bad ? 1 : 0);
