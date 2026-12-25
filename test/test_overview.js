/* กติกาหน้าภาพรวม  node test/test_overview.js */
const a = require('assert'), { scan, under, used, quota } = require('../overview'), { build } = require('../store');
let ok = 0, bad = 0; const A = (x, y) => a.deepStrictEqual(x, y), t = (n, f) => { try { f(); ok++; } catch (e) { bad++; console.log('ตก', n, e.message); } };
const F = 'application/vnd.google-apps.folder', now = Date.parse('2026-12-25T00:00:00Z'), ago = d => new Date(now - d * 864e5).toISOString();
const f = (id, p, mb, x = {}) => ({ id, name: id, parents: [p], mimeType: 'application/pdf', size: String(mb * 1e6), ownedByMe: true, modifiedTime: ago(1), createdTime: '2025-06-01T00:00:00Z', ...x }), d = (id, p, x) => f(id, p, 0, { mimeType: F, size: undefined, ...x });
const db = (...l) => { const raw = new Map(l.map(x => [x.id, x])); return [build(raw, { sys: { home: 'home', archive: 'arc' } }, 'root'), raw]; };
const world = db(d('A', 'root'), d('B', 'A'), d('C', 'root'), f('a', 'A', 10), f('b', 'B', 30, { modifiedTime: ago(60) }), f('c', 'C', 50, { mimeType: 'image/png', createdTime: '2023-06-01T00:00:00Z' }), f('top', 'root', 5), f('theirs', 'A', 999, { ownedByMe: false }), f('old', 'arc', 7, { properties: { drivedeskFrom: 'A' } }), f('lost', 'gone', 3));
t('ขนาดรวมของโฟลเดอร์นับทุกชั้น ไม่นับของคนอื่นและของในคลัง', () => { const r = scan(...world); A(under(world[0], r, 0).map(x => [x.n.id, x.mb, x.c]), [['C', 50, 1], ['A', 40, 2]]); A(under(world[0], r, 'A').map(x => x.n.id), ['B']); A([r.sum.get(0).mb, r.here.get('A').mb, r.here.get(0).mb], [95, 10, 5]); });
t('ยอดรวม คลัง และไฟล์ที่หาที่อยู่ไม่ได้', () => { const r = scan(...world); A([r.c, r.mb, r.dirs, r.theirs, r.arch, r.lost], [5, 102, 3, 1, { c: 1, mb: 7 }, { c: 1, mb: 3 }]); });
t('ผลรวมตามชนิดเท่ากับยอดรวม', () => { const r = scan(...world); A(r.types.map(x => [x.t, x.c, x.mb]), [['pdf', 4, 52], ['image', 1, 50]]); });
t('ปีที่ไม่มีไฟล์ยังอยู่บนแกน', () => A(scan(...world).years, [{ y: 2023, c: 1 }, { y: 2024, c: 0 }, { y: 2025, c: 4 }]));
t('ปีเก่ามากรวมเป็นแท่งเดียว', () => { const r = scan(...db(f('x', 'root', 1, { createdTime: '2010-06-01T00:00:00Z' }), f('y', 'root', 1))); A([r.years.length, r.years[0], r.years[1].y], [9, { y: 2018, before: true, c: 1 }, 2018]); });
t('ใช้บ่อย: นับเฉพาะช่วงที่เลือก ที่โฟลเดอร์ซึ่งไฟล์วางอยู่ รวมไฟล์ของคนอื่น', () => { const u = from => used(world[0], {}, now - from * 864e5).map(x => [x.id, x.c]); A(u(30).find(x => x[0] === 'A'), ['A', 2]); A(u(30).some(x => x[0] === 'B'), false); A(u(90).some(x => x[0] === 'B'), true); });
t('ใช้บ่อย: เปิดในแอปนับด้วย', () => A(used(world[0], { b: now }, now - 864e5 * 7).some(x => x.id === 'B'), true));
t('พื้นที่: ส่วนต่างๆ รวมกันได้ยอดใช้ และไม่เดาเมื่อ Google ไม่บอก', () => { const q = quota({ limit: '100', usage: '60', usageInDrive: '40', usageInDriveTrash: '10' }); A([q.drive, q.trash, q.other, q.free], [30, 10, 20, 40]); A([quota({ usage: '60' }).drive, quota({ usage: '60' }).free, quota(null)], [null, null, null]); });
console.log(`ผ่าน ${ok} ตก ${bad}`); process.exit(bad ? 1 : 0);
