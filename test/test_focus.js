/* กติกาของโหมดโฟกัส ไม่ต้องใช้เบราว์เซอร์ */
const F = require('../focus'), as = require('assert'); let n = 0; const t = (m, f) => { f(); n++; console.log('ok  ', m); };
t('ค่าว่างหรือเสียยังใช้ได้', () => { for (const x of [undefined, null, 5, [], { n: 'x', done: 'y', todos: [null, { id: '<b>', t: 'a' }, { id: 'a', t: 5 }] }]) as.deepEqual(F.norm(x), { n: 0, min: 0, done: [], hide: [], todos: [] }); });
t('รอบเดิมส่งซ้ำไม่นับซ้ำ', () => { const c = { focus: { todos: [{ id: 'a', t: 'งาน', ok: 0, k: 0 }] } }; F.credit(c, [[1000, 25, 'a']]); F.credit(c, [[1000, 25, 'a'], [2000, 15, '']]); as.equal(c.focus.n, 2); as.equal(c.focus.min, 40); as.equal(c.focus.todos[0].k, 1); });
t('ประวัติถูกตัดแต่ยอดรวมไม่หาย', () => { const c = {}; for (let i = 1; i <= 450; i++) F.credit(c, [[i, 25, '']]); as.equal(c.focus.n, 450); as.equal(c.focus.done.length, 400); });
t('ของรางวัลปลดล็อกตรงรอบ', () => { as.deepEqual(F.unlocked({ n: 0 }), []); as.deepEqual(F.unlocked({ n: 1 }), ['bear']); as.deepEqual(F.unlocked({ n: 5 }), ['bear', 'hourglass']); as.equal(F.unlocked({ n: 25 }).length, 6); });
t('ของที่เก็บไว้ไม่อยู่ในห้อง และยังไม่ได้ก็ไม่อยู่', () => { as.deepEqual(F.placed({ n: 3, hide: ['bear', 'trophy', 'x'] }), ['hourglass']); as.deepEqual(F.placed({ n: 0 }), []); });
t('norm ไม่แก้ก้อนเดิม', () => { const a = { n: 1, done: [[5, 25]], todos: [{ id: 'a', t: 'x', ok: 0, k: 0 }] }, b = F.norm(a); b.todos[0].k = 9; b.done[0][1] = 1; as.equal(a.todos[0].k, 0); as.equal(a.done[0][1], 25); });
t('ค่าในเครื่องที่เสียกลับเป็นค่าเริ่มต้น', () => { const l = F.local({ len: 999, run: { p: 'hack', end: 1 }, pend: [['x'], 3], cur: '<i>' }); as.equal(l.len, 25); as.equal(l.run, null); as.deepEqual(l.pend, []); as.equal(l.cur, ''); as.equal(F.local({ run: { p: 'work' } }).run, null); });
t('นาฬิกา', () => { as.equal(F.clock(25 * 6e4), '25:00'); as.equal(F.clock(999), '00:01'); as.equal(F.clock(-5), '00:00'); });
console.log(n, 'ผ่าน');
