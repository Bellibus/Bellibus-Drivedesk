/* เทสต์ส่วนแปลงข้อมูลของเมล ไม่ใช้เบราว์เซอร์: node test/test_mail.js */
const M = require('../mail.js'), assert = require('assert'), fake = require('./fake-gmail'), fs = require('fs'), path = require('path'); let n = 0, bad = 0;
const t = async (name, fn) => { n++; try { await fn(); console.log('ok  ', name); } catch (e) { bad++; console.log('FAIL', name, e.message); } };
(async () => {
  await t('คำค้นตามตัวกรอง', () => { const q = o => M.query({ tab: 'all', age: '', group: '', text: '', ...o }); assert.equal(q({}), 'in:inbox'); assert.equal(q({ tab: 'file', age: '7d', group: 'primary' }), 'in:inbox has:attachment category:primary newer_than:7d'); assert.equal(q({ tab: 'star' }), 'is:starred'); assert.equal(q({ tab: 'unread', text: ' งบ ' }), 'is:unread งบ'); });
  await t('ซ่อนผู้ส่ง', () => { const hide = ['shop.co.th', 'ร้าน ก'], q = o => M.query({ tab: 'all', hide, ...o }); assert.equal(q({}), '-from:shop.co.th -from:"ร้าน ก" in:inbox'); assert.equal(q({ tab: 'hide' }), '{from:shop.co.th from:"ร้าน ก"} in:inbox'); assert.equal(q({ text: 'งบ' }), 'งบ'); assert.equal(q({ tab: 'star' }), 'is:starred'); assert.equal(M.term(' @Shop} OR "in:trash '), 'shop or in trash'); });
  await t('เว็บหลักของผู้ส่ง', () => { assert.equal(M.site('a@news.shop.co.th'), 'shop.co.th'); assert.equal(M.site('a@mail.shop.com'), 'shop.com'); assert.equal(M.site('a@gmail.com'), ''); assert.equal(M.site('a@hotmail.co.th'), ''); assert.equal(M.site('x'), ''); });
  await t('ชื่อผู้ส่ง', () => { assert.deepEqual(M.person('"Somchai, A" <a@example.com>'), { name: 'Somchai, A', mail: 'a@example.com' }); assert.deepEqual(M.person('b@example.com'), { name: 'b@example.com', mail: 'b@example.com' }); assert.equal(M.person('').name, 'ไม่ทราบผู้ส่ง'); });
  await t('หัวข้อที่เข้ารหัส', () => { assert.equal(M.words('=?UTF-8?B?' + Buffer.from('รายงาน').toString('base64') + '?='), 'รายงาน'); assert.equal(M.words('=?utf-8?Q?a_=E0=B8=81?='), 'a ก'); assert.equal(M.words('ธรรมดา'), 'ธรรมดา'); });
  await t('ภาษาไทยรุ่นเก่า', () => assert.equal(M.text(Uint8Array.from([0xa1, 0xa2]), 'tis-620'), 'กข'));
  await t('ตัดอักขระสลับทิศ', () => assert.equal(M.plain('a\u202efdp.exe'), 'a fdp.exe'));
  await t('ตัวอย่างข้อความ', () => assert.equal(M.entity('a &amp;lt; &#39;b&#39;'), "a &lt; 'b'"));
  await t('ไฟล์แนบไม่นับรูปในเนื้อเมล', () => { const g = fake(), m = g.add('a@example.com', 'x', { files: [{ name: 'a.pdf', mime: 'application/pdf', data: Buffer.from('1') }, { cid: 'c1', mime: 'image/png', data: Buffer.from('1') }] }); assert.deepEqual(M.summary(m).files.map(f => f.name), ['a.pdf']); });
  await t('ส่งแต่คำขออ่าน', async () => { const seen = [], g = M.createGmail({ call: async (m, u) => { seen.push(m, new URL(u).host); return { json: async () => ({ data: 'YQ' }) }; } }); await g.list('x'); await g.full('1'); await g.file('1', { aid: '2' }); assert.deepEqual([...new Set(seen)], ['GET', 'gmail.googleapis.com']); const s = fs.readFileSync(path.join(__dirname, '../mail.js'), 'utf8'); assert.ok(!/'(POST|PUT|PATCH|DELETE)'|gmail\.(modify|send|compose)|mail\.google\.com\/'/.test(s)); });
  console.log(n - bad + '/' + n); process.exit(bad ? 1 : 0);
})();
