/* กติกาหน้าแชร์ออกไป  node test/test_share.js */
const a = require('assert'), { scan } = require('../share');
let ok = 0, bad = 0; const A = (x, y) => a.deepStrictEqual(x, y), t = (n, f) => { try { f(); ok++; } catch (e) { bad++; console.log('ตก', n, e.message); } };
const me = { id: 'o', type: 'user', role: 'owner', emailAddress: 'me@x' }, any = (role = 'reader', x = {}) => ({ id: 'any', type: 'anyone', role, ...x }), u = (m, role = 'reader', x = {}) => ({ id: m, type: 'user', role, emailAddress: m, ...x });
const f = (id, p, ...ps) => ({ id, name: id, parents: [p], shared: ps.length > 0, permissions: [me, ...ps] }), ids = l => l.map(e => e.f.id);
t('เจ้าของไม่นับ', () => { const r = scan([f('a', 'root')]); A([r.pub, r.ppl, r.who, r.lost, r.pubAll], [[], [], [], [], 0]); });
t('ของในโฟลเดอร์สาธารณะรวมไว้ที่โฟลเดอร์', () => { const r = scan([f('b', 'g', any()), f('g', 'f', any()), f('f', 'root', any()), f('z', 'root')]); A([ids(r.pub), r.pub[0].inner, r.pubAll], [['f'], 2, 3]); });
t('ข้างในได้สิทธิ์มากกว่าโฟลเดอร์ ต้องแสดงแยก', () => { const r = scan([f('f', 'root', any()), f('a', 'f', any('writer'))]); A([ids(r.pub), r.pub[1].inner], [['a', 'f'], 0]); });
t('แชร์ให้คนในโฟลเดอร์ และเปิดลิงก์เฉพาะไฟล์ข้างใน', () => { const r = scan([f('f', 'root', u('x@y')), f('a', 'f', u('x@y'), any())]); A([ids(r.pub), ids(r.ppl), r.ppl[0].inner], [['a'], ['f'], 1]); });
t('แก้ไขได้และค้นเจอได้มาก่อน', () => A(ids(scan([f('a', 'r', any()), f('b', 'r', any('writer')), f('c', 'r', any('reader', { allowFileDiscovery: true }))]).pub), ['c', 'b', 'a']));
t('ดูตามคน: คนเดียวกันไม่สนตัวพิมพ์', () => { const r = scan([f('a', 'r', u('X@y')), f('b', 'r', u('x@y', 'writer'), u('z@y'))]); A(r.who.map(x => [x.k, x.list.length]), [['user|x@y', 2], ['user|z@y', 1]]); });
t('บัญชีที่ลบแล้วและมุมมอง metadata ไม่นับ', () => A(scan([f('a', 'r', u('x@y', 'reader', { deleted: true }), u('q@y', 'reader', { view: 'metadata' }))]).ppl, []));
t('แชร์อยู่แต่ไม่ได้รายชื่อ ต้องไม่หายเงียบ', () => A(scan([{ id: 'a', name: 'a', parents: ['r'], shared: true }]).lost.map(x => x.id), ['a']));
console.log(`ผ่าน ${ok} ตก ${bad}`); process.exit(bad ? 1 : 0);
