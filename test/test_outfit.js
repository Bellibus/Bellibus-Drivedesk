/* ชุดของจิบิ: ค่าเสียต้องไม่หลุดเข้าแอป และรวมชุดจากหลายเครื่องถูกตัว  รัน: node test/test_outfit.js */
const a = require('assert'); let box = {}; global.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } };
const O = require('../outfit.js'); let n = 0; const t = (m, f) => { box = {}; f(); n++; console.log('ok  ', m); }, K = 'bellibus-chibi-outfit';
const make = (data, can = true) => { const got = []; const o = O.createOutfit({ can: () => can, data: () => data, write: fn => fn(data), change: (...x) => got.push(x) }); return { o, got }; };
t('ค่าว่างหรือเสียได้ชุดเปล่า', () => { for (const x of [null, 3, 'a', [], { top: '<b>', hair: 'red', skin: 7, 'a b': 'x' }]) a.deepStrictEqual(O.clean(x), {}); });
t('เก็บชุด สี และสวิตช์', () => { const v = { top: 'tee', hatColor: '#ffffff', skin: '#fff0e6', lash: false }; a.deepStrictEqual(O.clean(v), v); });
t('ชื่อว่างได้ค่าเริ่มต้น', () => a.deepStrictEqual(O.names({ chibi: ' ', bg: 'x' }), { chibi: 'จิบิ', cat: 'แมว', dog: 'หมา', bird: 'นก', bg: O.BGS[0] }));
t('ครั้งแรก Drive ยังไม่มีชุด: ส่งชุดในเครื่องขึ้นไป', () => { box[K] = '{"top":"tee"}'; const d = {}, { o, got } = make(d); o.sync(); a.deepStrictEqual(d.outfit, { top: 'tee' }); a.equal(got.length, 0); });
t('เครื่องที่ไม่เคยแต่ง ไม่ส่งชุดเปล่าทับ', () => { const d = {}; make(d).o.sync(); a.ok(!('outfit' in d)); });
t('Drive มีชุดแล้ว: ใช้ของ Drive และคืนชุดเดิมของเครื่องไว้ให้ย้อน', () => { box[K] = '{"top":"tee"}'; const { o, got } = make({ outfit: { top: 'suit' } }); o.sync(); a.deepStrictEqual(got, [[{ top: 'suit' }, { top: 'tee' }]]); a.deepStrictEqual(JSON.parse(box[K]), { top: 'suit' }); o.sync(); a.equal(got.length, 1); });
t('กำลังแต่งอยู่ ของจาก Drive ไม่ทับ แล้วบันทึกของใหม่', () => { const d = { outfit: { top: 'suit' } }, { o, got } = make(d); o.put({ top: 'tee' }); o.sync(); a.equal(got.length, 0); o.save(); a.deepStrictEqual(d.outfit, { top: 'tee' }); });
t('ดูอย่างเดียว: ไม่เขียน Drive', () => { const d = {}, { o } = make(d, false); o.put({ top: 'tee' }); o.save(); a.ok(!d.outfit); });
t('สัตว์เลี้ยงเก็บคนละช่องกับชุด', () => { const d = { outfit: { top: 'suit' } }, o = O.createOutfit({ can: () => true, data: () => d, write: fn => fn(d), change() {} }, 'bellibus-pets', 'pets'); o.put({ dog: 'shiba', cat: '<b>' }); o.save(); a.deepStrictEqual(d, { outfit: { top: 'suit' }, pets: { dog: 'shiba' } }); a.ok(box['bellibus-pets'] && !box[K]); });
console.log(n, 'ข้อผ่าน');
