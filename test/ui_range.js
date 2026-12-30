/* ตัวกรอง: ปุ่มวันในการ์ด "ทำต่อจากเดิม" และแถบชนิดไฟล์ในหน้าค้นหา  วันที่มีไฟล์แก้เยอะ แต่ละปุ่มต้องได้ของคนละชุด */
module.exports = async ({ p, w, ok, shot, click }) => {
  const wait = ms => p.waitForTimeout(ms), noon = d => { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - d); return x.toISOString(); };
  const T = { xls: 'application/vnd.google-apps.spreadsheet', doc: 'application/vnd.google-apps.document', png: 'image/png' }, put = (id, n, at, mime) => { w.add(id, n, 'docs', { at, mime }); w.bump(id); };
  for (let i = 0; i < 9; i++) put('n' + i, `กรองวันนี้ ${i}`, new Date(Date.now() - i * 1000).toISOString(), [T.xls, T.doc, undefined][i % 3]);
  for (let i = 0; i < 8; i++) put('y' + i, `กรองเมื่อวาน ${i}`, noon(1), T.png);
  put('o4', 'กรองสี่วัน', noon(4)); put('o6', 'กรองหกวัน', noon(6)); put('o7', 'กรองเจ็ดวัน', noon(7)); put('o9', 'กรองเก้าวัน', noon(9));
  await click('#rail [data-act=set], #me'); await wait(400); await click('[data-act=resync]'); await wait(1500); await click('#nav [data-v=home]'); await wait(700);
  const rows = () => p.evaluate(() => [...document.querySelectorAll('#main .panel .it[data-id]')].map(e => ({ id: e.dataset.id, tx: e.textContent }))), pick = async r => { await click(`#main [data-act=range][data-r="${r}"]`); await wait(300); return rows(); }, all = async () => { await click('#main [data-act=expand][data-i=recent]').catch(() => {}); await wait(300); return rows(); };
  const show = s => p.evaluate(() => document.querySelector('#main .panel').scrollIntoView({ block: 'start' })).then(() => shot(s));
  const is = (g, re, n) => g.length === n && g.every(i => re.test(i)) || (console.log(g), false);
  const ago = x => { const a = new Date(), b = new Date(w.N[x.id].modifiedTime); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((a - b) / 864e5); }; // ข้อมูลจำลองเดิมมีไฟล์ของเมื่อวานอยู่แล้ว จึงดูจากวันที่จริง
  let a = await pick(0); ok('วันนี้: มีแต่ของวันนี้', a.length === 6 && a.every(x => ago(x) === 0) || (console.log(a), false)); await show('range-0');
  a = await pick(1); ok('เมื่อวาน: มีแต่ของเมื่อวาน', a.length === 6 && a.every(x => ago(x) === 1 && /เมื่อวาน/.test(x.tx.replace('กรองเมื่อวาน', ''))) || (console.log(a.map(x => x.id)), false)); await show('range-1');
  a = await all(); ok('เมื่อวาน: ดูที่เหลือได้ครบ', a.length >= 8 && a.every(x => ago(x) === 1));
  a = await pick(7); ok('7 วัน: ย่อกลับเป็น 6 และเห็นวันอื่นด้วย ไม่ใช่แค่วันนี้', a.length === 6 && a.filter(x => ago(x) === 0).length === 2 && new Set(a.map(ago)).size >= 3); await show('range-7'); a = await all(); const ids = a.map(x => x.id);
  ok('7 วัน: มีวันนี้ เมื่อวาน และย้อนถึงหกวันก่อน ไม่เกินนั้น', ['n8', 'y7', 'o4', 'o6'].every(i => ids.includes(i)) && !ids.includes('o7') || (console.log(ids), false)); await show('range-7all');
  /* หน้าค้นหา */
  const found = () => p.evaluate(() => [...document.querySelectorAll('#main > .list .it[data-id], #main > .grid .it[data-id]')].map(e => e.dataset.id)), tab = async t => { await click(`#tabs [data-t=${t}]`); await wait(500); return found(); };
  await click('[data-act=find]'); await wait(500); await p.fill('#q', 'กรอง'); await wait(500); ok('ค้นหา: ทั้งหมด', (await found()).length === 21);
  ok('ค้นหา: ชีต', is(await tab('sheet'), /^n[036]$/, 3)); ok('ค้นหา: เอกสาร', is(await tab('docs'), /^n[147]$/, 3)); ok('ค้นหา: รูปและวิดีโอ', is(await tab('media'), /^y/, 8)); ok('ค้นหา: โฟลเดอร์ ไม่มีก็บอก', (await tab('folder')).length === 0 && /ไม่มีชนิดนี้ แต่พบชนิดอื่น 21/.test(await p.textContent('#main')));
  ok('ค้นหา: PDF', is(await tab('pdf'), /^(n[258]|o)/, 7)); await shot('range-pdf');
  const sel = async (k, v) => { await p.selectOption(`#main [data-ch=f-${k}]`, v); await wait(500); };
  await sel('age', '7'); a = await found(); ok('ค้นหา: PDF ใน 7 วัน', a.includes('n2') && a.includes('o6') && !a.includes('o9')); 
  /* ล้างคำค้นแล้วกรองต่อ แถบที่เลือกไว้ต้องยังเห็น จำนวนต้องตรงกับที่ขึ้น */
  await p.fill('#q', ''); await wait(500); ok('ไม่มีคำค้นแต่มีตัวกรอง: แถบชนิดยังเห็นและเลือก PDF อยู่', await p.evaluate(() => { const b = document.querySelector('#tabs [data-t=pdf]'); return !!b && b.getAttribute('aria-pressed') === 'true'; })); await shot('range-notext');
  ok('จำนวนที่บอกตรงกับรายการ', await p.evaluate(() => { const m = document.querySelector('#main').textContent.match(/พบ ([\d,]+) รายการ/); return m && +m[1].replace(',', '') === document.querySelectorAll('#main > .list .it[data-id], #main > .grid .it[data-id]').length; }));
};
