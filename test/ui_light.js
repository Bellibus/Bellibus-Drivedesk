/* ความเบา: จิบิวาดกี่ภาพต่อวินาทีในแต่ละสถานการณ์ (LIGHT=1) · ต้องหยุดสนิทเมื่อผู้ใช้ไปทำงานในหน้าต่างอื่น
   เครื่องเทสต์ไม่มีการ์ดจอ จึงไม่วาดจริง นับจังหวะที่จิบิสั่งวาดอย่างเดียว · ใช้วัดซ้ำได้ทุกครั้งที่เพิ่มของหรือสัตว์ในห้อง */
module.exports = async ({ p, ok, click, vp }) => {
  const wait = ms => p.waitForTimeout(ms), pc = vp.width > 900;
  await p.waitForFunction(() => !!window.pet, null, { timeout: 90000 }); await click('#nav [data-v=home]'); await wait(900);
  await p.evaluate(() => { let on = true; document.hasFocus = () => on; window.__focus = v => { on = v; dispatchEvent(new Event(v ? 'focus' : 'blur')); }; window.__draws = 0; pet.film = null; pet.warmed = true; pet.draw = () => { __draws++; }; const f = requestAnimationFrame.bind(window); window.__ticks = 0; window.requestAnimationFrame = g => f(t => { __ticks++; g(t); }); pet.auto = false; pet.go('idle'); });
  const rate = async (name, ms = 2000) => { const [d, k] = await p.evaluate(async ms => { __draws = __ticks = 0; const t = performance.now(); await new Promise(r => setTimeout(r, ms)); const s = (performance.now() - t) / 1000; return [__draws / s, __ticks / s]; }, ms); console.log(`     ${name}: วาด ${d.toFixed(1)} ตื่น ${k.toFixed(1)} ครั้งต่อวินาที`); return [d, k]; };
  await p.mouse.move(5, 5); await wait(3400); let r = await rate('อยู่เฉยๆ'); ok('อยู่เฉยๆ ไม่เกิน 31 ภาพ และยังขยับ', r[0] <= 31 && r[0] > 12);
  await p.evaluate(() => dispatchEvent(new Event('pointerdown'))); r = await rate('เพิ่งแตะ'); ok('เพิ่งแตะ ลื่นเต็มที่', r[0] > 40);
  await wait(1500); await p.evaluate(() => { pet.seen = -1e9; }); r = await rate('ไม่แตะนาน'); ok('ไม่แตะเกินนาที ไม่เกิน 21 ภาพ', r[0] <= 21 && r[0] > 8);
  await p.evaluate(() => { pet.auto = false; pet.enter('sleep'); }); r = await rate('หลับ'); ok('หลับ ไม่เกิน 16 ภาพ', r[0] <= 16 && r[0] > 6); await p.evaluate(() => { pet.go('idle'); });
  if (pc) {
    await wait(3400); await p.evaluate(() => { pet.auto = false; __focus(false); }); await wait(7500); r = await rate('หน้าต่างอื่นอยู่หน้า'); ok('หน้าต่างอื่นอยู่หน้า: หยุดสนิท ไม่ตื่นเลย', r[0] === 0 && r[1] === 0 && await p.evaluate(() => document.documentElement.classList.contains('away')));
    await p.mouse.move(40, 300); await p.mouse.move(60, 320); r = await rate('ชี้เมาส์ผ่าน', 1500); ok('ชี้เมาส์ผ่าน: ขยับต่อ', r[0] > 10); await wait(7500); r = await rate('เมาส์ออกไปแล้ว', 1000); ok('เมาส์ออกไปแล้ว: หยุดอีก', r[0] === 0);
    const x = await p.evaluate(async () => { const a = pet.time; __focus(true); await new Promise(r => setTimeout(r, 600)); return [pet.time - a, __draws]; }); ok('กลับมา: ขยับทันที เวลาไม่กระโดด', x[0] > .2 && x[0] < .8 && !(await p.evaluate(() => document.documentElement.classList.contains('away'))));
    await p.evaluate(() => { pet.go('walk'); __focus(false); }); await wait(8000); ok('ไม่ค้างกลางก้าวหรือกลางกะพริบตา', await p.evaluate(() => !pet.raf && pet.state !== 'walk' && pet.blink <= .05)); await p.evaluate(() => __focus(true));
  }
  await click('#nav [data-v=files]'); await wait(900); r = await rate('หน้าไฟล์', 1500); ok('หน้าอื่น: จิบิไม่ตื่น', r[0] === 0 && r[1] === 0);
  await click('#nav [data-v=home]'); await wait(1200); r = await rate('กลับหน้าแรก', 1200); ok('กลับหน้าแรก: ขยับต่อ', r[0] > 10);
};
