/* ของใหม่รอย้าย: เสนอที่หน้าแรก ย้ายเมื่อกด ไว้ที่เดิม และย้ายเองเมื่อครบ 7 วัน */
module.exports = async ({ p, w, ok, shot, click, until }) => {
  const at = id => w.N[id].parents[0], ask = id => (w.config().ask || {})[id], home = async () => { await click('#nav [data-v=home]'); await p.waitForTimeout(500); };
  const resync = async () => { await click('#rail [data-act=set], #me'); await p.waitForTimeout(400); await click('[data-act=resync]'); await p.waitForTimeout(1500); };
  await until(() => w.config().askOn); await home(); ok('ของเดิมไม่ขึ้นเป็นของใหม่', !(await p.$('.newbox')));
  for (let i = 1; i <= 4; i++) { w.add('s' + i, `TEST-01${i}.docx`, 'root'); w.bump('s' + i); } w.add('s5', 'qqq.pdf', 'root'); w.bump('s5'); await resync(); await home();
  const tx = await p.textContent('.newbox'); ok('ของใหม่รอที่หน้าแรก พร้อมที่แนะนำและเวลา', /5 รายการ/.test(tx) && /เอกสาร › งานย่อย/.test(tx) && /อีก 7 วัน/.test(tx) && /ยังไม่รู้/.test(tx)); ok('ยังไม่ย้ายก่อนกด', at('s1') === 'root' && at('s4') === 'root');
  await p.evaluate(() => document.querySelector('.newbox').scrollIntoView({ block: 'start' })); await shot('ask');
  await click('.newbox [data-act=askgo][data-id=s1]'); ok('กดย้าย', await until(() => at('s1') === 'sub' && !ask('s1'))); await p.waitForTimeout(700); await click('[data-act=undo]'); ok('ย้อนกลับแล้วไม่จับเวลาซ้ำ', await until(() => at('s1') === 'root' && (ask('s1') || {}).old === 1)); await p.waitForTimeout(700);
  await click('.newbox [data-act=askkeep][data-id=s2]'); ok('ไว้ที่เดิม', await until(() => (ask('s2') || {}).keep === 1)); await p.waitForTimeout(500); await click('#nav [data-v=files]'); await p.waitForTimeout(500); ok('ของที่ไว้ที่เดิมยังเห็นในหน้าไฟล์', !!(await p.$('#main .it[data-id=s2]')));
  await click('#nav [data-v=inbox]'); await p.waitForTimeout(500); await shot('ask-inbox');
  const c = w.config(); c.ask.s3.at -= 8 * 864e5; w.N.cfg.text = JSON.stringify(c); await p.reload(); await p.waitForFunction(() => document.querySelector('#gate').hidden, null, { timeout: 15000 });
  ok('ครบ 7 วัน ย้ายให้เอง เฉพาะที่ครบ', await until(() => at('s3') === 'sub') && at('s4') === 'root' && at('s2') === 'root' && at('s1') === 'root'); ok('จดไว้ในประวัติ', await until(() => w.config().log.some(l => /ครบ 7 วัน/.test(l.tx) && /TEST-013/.test(l.tx)))); await p.waitForTimeout(500); await home(); await shot('ask-late'); await click('[data-act=undo]'); ok('ย้อนกลับการย้ายเอง', await until(() => at('s3') === 'root' && (ask('s3') || {}).old === 1)); await p.waitForTimeout(700);
  for (let i = 1; i <= 3; i++) { w.add('g' + i, `IMG_00${i}.jpg`, 'root', { mime: 'image/jpeg' }); w.bump('g' + i); } await resync(); await click('#nav [data-v=inbox]'); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('[data-act=gnew]').closest('.card').scrollIntoView({ block: 'center' })); await shot('group');
  await click('[data-act=gnew][data-k=pic]'); await p.waitForTimeout(700); await shot('group-dlg'); await p.uncheck('#dlg [name=gf][value=g3]'); await click('#dlg .df .btn:not(.q)');
  ok('สร้างโฟลเดอร์แล้วย้ายเฉพาะที่เลือก', await until(() => at('g1') !== 'root' && at('g1') === at('g2') && w.N[at('g1')].name === 'รูปภาพ' && at('g3') === 'root')); const box = at('g1'); ok('รูปถัดไปได้โฟลเดอร์นี้เป็นที่แนะนำ', await until(() => w.config().picBox === box && (ask('g3') || {}).to === box)); await p.waitForTimeout(700);
  await click('[data-act=undo]'); ok('ย้อนกลับการย้ายเข้าโฟลเดอร์ใหม่', await until(() => at('g1') === 'root' && at('g2') === 'root' && !w.config().picBox)); await p.waitForTimeout(700); ['g1', 'g2', 'g3', box].forEach(i => { delete w.N[i]; w.bump(i); });
  ['s1', 's2', 's3', 's4', 's5'].forEach(i => { delete w.N[i]; w.bump(i); }); await resync();
};
