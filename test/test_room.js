/* ค่าห้องของจิบิ: ค่าเสียต้องไม่หลุดเข้าแอป และแก้เฉพาะช่องที่ต่าง  รัน: node test/test_room.js */
const a = require('assert'), { clean, diff } = require('../decor.js'); let n = 0; const t = (m, f) => { f(); n++; console.log('ok  ', m); };
t('ค่าว่างหรือเสียได้ห้องเปล่า', () => { for (const x of [null, undefined, 3, 'a', []]) a.deepStrictEqual(clean(x), {}); });
t('ไม่เก็บของรางวัล', () => a.deepStrictEqual(clean({ bed: 'cloud', gifts: ['bear'] }), { bed: 'cloud' }));
t('ตัดสีและชื่อที่ผิดรูป', () => a.deepStrictEqual(clean({ wallColor: 'red;x', bedColor: '#b9dcff', bed: '<b>', rug: 7, desk: 'wood' }), { bedColor: '#b9dcff', desk: 'wood' }));
t('ตำแหน่งต้องเป็นเลขสองตัว รวมตำแหน่งของรางวัล', () => a.deepStrictEqual(clean({ pos: { bed: [.12345, -1], lamp: [1], rug: [NaN, 0], pet: [99, 0], 'gift:bear': [0, 1] } }), { pos: { bed: [.123, -1], 'gift:bear': [0, 1] } }));
t('เวลาและอากาศ', () => { a.deepStrictEqual(clean({ sky: { hour: 99, weather: '<b>' } }), { sky: { hour: null, weather: 'clear' } }); a.deepStrictEqual(clean({ sky: { hour: 'now', weather: 'rain' } }), { sky: { hour: 'now', weather: 'rain' } }); a.deepStrictEqual(diff({}, { sky: { hour: 1 } }), {}); });
t('ส่งเฉพาะช่องที่ต่าง', () => a.deepStrictEqual(diff({ bed: 'none', desk: 'wood', gifts: ['bear'], pos: {} }, { bed: 'cloud', desk: 'wood', pos: {} }), { bed: 'cloud' }));
t('ลำดับของตำแหน่งไม่นับว่าต่าง', () => a.deepStrictEqual(diff({ pos: { b: [1, 1], a: [0, 0] } }, { pos: { a: [0, 0], b: [1, 1] } }), {}));
t('คืนตำแหน่งเดิมนับว่าต่าง', () => a.deepStrictEqual(diff({ pos: { a: [0, 0] } }, { pos: {} }), { pos: {} }));
console.log(n + ' ผ่าน');
