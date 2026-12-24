/* จัดหมวดอัตโนมัติ (sort.js) ชื่อทั้งหมดสมมติ */
const A = require('assert').deepStrictEqual, S = require('../store');
let D; try { D = require('../sort'); } catch (_) { D = {}; }
let ok = 0, bad = 0; const t = (n, f) => { try { f(); ok++; } catch (e) { bad++; console.log('ตก', n, '\n ', e.message); } };
const F = 'application/vnd.google-apps.folder';
/** list: [id, ชื่อ, แม่, เป็นโฟลเดอร์] */
const plan = (list, c = {}) => {
  const cfg = { cats: [{ id: 'w', n: 'งาน' }, { id: 'me', n: 'ส่วนตัว' }], rules: [], main: {}, fileCat: {}, auto: {}, sys: {}, locks: { trees: ['lock'], items: [] }, ...c };
  const raw = new Map(list.map(([id, name, p = 'root', dir]) => [id, { id, name, parents: [p], mimeType: dir ? F : 'application/pdf', ownedByMe: true, modifiedTime: '2026-01-01T00:00:00Z' }]));
  return D.plan(S.build(raw, cfg, 'root'), cfg, S.view(cfg, {}).rules);
};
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
t('ไม่แตะของที่ผู้ใช้จัดเอง โฟลเดอร์หลัก ของล็อก ของในโฟลเดอร์ และที่เคยจัดหรือถูกปฏิเสธแล้ว', () => A(got([['a', 'ABC-1'], ['b', 'ABC-2', 'root', 1], ['lock', 'ABC-3', 'root', 1], ['d', 'x', 'root', 1], ['in', 'ABC-4', 'd'], ['e', 'ABC-5'], ['f', 'ABC-6']], { ...rule, fileCat: { a: 'me' }, main: { b: 'unsure', d: 'me' }, auto: { e: ['me', 'x'], f: '' } }), {}));
t('ของที่แอปจัดเอง ไม่นับเป็นตัวอย่าง', () => A(got([['o1', 'yoga morning.pdf'], ['o2', 'yoga evening.pdf'], ['a', 'yoga retreat.pdf']], { auto: { o1: ['me', 'x'], o2: ['me', 'x'] } }), {}));
t('หมวดที่ลบไปแล้ว ไม่ถูกใช้', () => A(got([['o1', 'yoga morning.pdf'], ['o2', 'yoga evening.pdf'], ['a', 'yoga retreat.pdf']], { fileCat: { o1: 'gone', o2: 'gone' } }), {}));
const nm = { cats: [{ id: 'w', n: 'ตึก XYZW' }, { id: 'me', n: 'ส่วนตัว' }] };
t('ชื่อย่อภาษาอังกฤษในชื่อหมวด ใช้จัดได้', () => A(got([['a', 'ตารางเวร XYZW มกราคม.pdf']], nm), { a: 'w' }));
t('ชื่อย่อในชื่อหมวด แต่ผู้ใช้จัดคำนั้นไว้หมวดอื่นด้วย = ไม่เดา', () => A(got([['o1', 'xyzw party.pdf'], ['o2', 'xyzw trip.pdf'], ['a', 'XYZW มกราคม.pdf']], { ...nm, fileCat: { o1: 'me', o2: 'me' } }), {}));
t('ปิดไว้ = ไม่จัด', () => A(got([['a', 'ABC-1']], { ...rule, autoSort: false }), {}));
t('ชื่อแปลกๆ เช่น constructor ไม่ทำให้พัง', () => A(got([['a', 'constructor __proto__ toString.pdf'], ['b', ''], ['c', '...']]), {}));
t('หน้าจอ: หมวดที่แอปจัดแสดงพร้อมเหตุผล แต่ที่ผู้ใช้เลือกเองชนะ', () => { const raw = new Map(['a', 'b'].map(id => [id, { id, name: id, parents: ['root'], mimeType: 'application/pdf' }])), m = S.build(raw, { auto: { a: ['w', 'เหตุ'], b: ['w', 'เหตุ'] }, fileCat: { b: 'me' } }, 'root').map; A([m.get('a').cat, m.get('a').auto, m.get('b').cat, m.get('b').auto], ['w', 'เหตุ', 'me', undefined]); });
console.log(`ผ่าน ${ok} · ตก ${bad}`); process.exit(bad ? 1 : 0);
