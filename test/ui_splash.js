/* ฉากเปิดชื่อแอป: ขึ้นก่อนหน้าอื่น หายเอง แตะข้ามได้ และไม่บังแอปแม้ภาพเสีย */
module.exports = async ({ p, ok, shot, url }) => {
  const T = () => p.evaluate(() => performance.now()), gone = ms => p.waitForSelector('#splash', { state: 'detached', timeout: ms }).then(() => true, () => false);
  await p.goto(url, { waitUntil: 'commit' }); await p.waitForSelector('#splash.go');
  ok('ฉากเปิดทับทั้งจอ', await p.evaluate(() => { const s = document.querySelector('#splash'), r = s.getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight && s.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)); }));
  ok('ชื่อครบและไม่ล้นจอ', await p.evaluate(() => { const m = document.querySelector('#splash .mark'), r = m.getBoundingClientRect(); return m.querySelectorAll('.ml').length === 8 && m.querySelectorAll('.mt').length === 2 && [...m.querySelectorAll('img')].every(i => i.naturalWidth) && r.left > 8 && r.right < innerWidth - 8; }));
  await p.waitForTimeout(1900); await shot('splash'); ok('หายเอง', await gone(4000)); console.log('  หายเมื่อ', Math.round(await T()), 'ms'); ok('แล้วเห็นหน้าเข้าสู่ระบบ', await p.isVisible('#gate [data-act=login]')); await shot('login');
  ok('ชื่อแอปใหม่', await p.title() === 'Drivemori' && await p.evaluate(async () => { const m = await (await fetch('manifest.webmanifest')).json(); return m.name === 'Drivemori' && m.short_name === 'Drivemori' && !/Drivedesk/.test(document.body.innerText); }));
  await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('#splash.go'); const t = await T(); await p.mouse.click(100, 100); ok('แตะเพื่อข้าม', await gone(1500) && await T() - t < 1500);
  await p.emulateMedia({ reducedMotion: 'reduce' }); await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('#splash.go'); await p.waitForTimeout(300); ok('ลดการเคลื่อนไหว: ชื่ออยู่นิ่ง เห็นครบ', await p.evaluate(() => [...document.querySelectorAll('#splash .ml,#splash .mt,#splash .md img')].every(e => getComputedStyle(e).opacity === '1'))); ok('ลดการเคลื่อนไหว: หายเอง', await gone(4000)); await p.emulateMedia({ reducedMotion: null });
  await p.route('**/splash.css*', r => r.abort()); await p.reload(); ok('ไฟล์ตกแต่งโหลดไม่ได้ ก็ยังเข้าแอปได้', await gone(8000)); await p.unroute('**/splash.css*');
};
