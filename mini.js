/* ห้องลอย: ย้ายห้องของจิบิไปอยู่ในหน้าต่างเล็กที่ลอยเหนือโปรแกรมอื่น (Document Picture-in-Picture ใน Chrome และ Edge บนคอม)
   เปิดเฉพาะตอนที่กดเอง ปิดแล้วห้องกลับมาอยู่ในหน้าเว็บ แท็บนี้ต้องเปิดค้างไว้ ห้องลอยจึงจะอยู่
   แท็บที่ถูกพับจะหยุดวาด จึงใช้จังหวะวาดของหน้าต่างเล็กแทน และจำกัดจำนวนภาพต่อวินาทีให้เบาเครื่อง */
const Mini = (() => {
  const KEY = 'bellibus-mini', SLOW = { sleep: 10, nap: 10, idle: 15, sit: 15, desk: 15, petcat: 15, think: 15, look: 15, shy: 15, read: 15, tea: 15 }, view = () => ({ room: small ? { floor: .86, height: .56 } : { floor: .77, height: .5 }, decor: true });
  const svg = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, ICON = { down: svg('<path d="m6 9 6 6 6-6"/>'), float: svg('<path d="M20 11V6a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h5"/><rect x="13" y="14" width="8" height="6" rx="1.5"/>'), back: svg('<path d="M20 11V6a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1M16 13H9M12 10l-3 3 3 3"/>') };
  let o = null, win = null, stage = null, pet = null, raf = 0, last = 0, seen = 0, dpr = 0, tab = '', msg = '', frames = 0, full = null, small = false, busy = false;
  try { small = localStorage.getItem(KEY) === 'small'; } catch (_) { /* จำไม่ได้ เริ่มแบบเปิดเมนู */ }
  const can = 'documentPictureInPicture' in window, $ = s => win.document.querySelector(s);
  /* ขยับเมาส์หรือท่าที่เคลื่อนไหวมาก = 30 ภาพต่อวินาที ท่านิ่ง 15 หลับ 10 */
  const playing = () => { return Object.values(pet.pets || {}).some(p => p.busy && /^(yarn|fly|ball|fetch)$/.test(p.busy.k)); }; // สัตว์เลี้ยงวิ่งไล่ของอยู่ แม้จิบินั่งนิ่ง
  const rate = t => t - seen < 4000 || pet.held || pet.falling ? 30 : playing() ? 24 : Math.max(SLOW[pet.state] || 24, pet.sky && pet.sky.fxk ? 15 : 0); // ฝน หิมะ ดอกไม้ไฟนอกหน้าต่างไม่ต่ำกว่า 15
  function tick(t) {
    const gap = t - last; if (gap < 1000 / rate(t) - 4) return; last = t;
    const dt = Math.min(gap / 1000, .1), n = Math.ceil(dt / .034); for (let i = 0; i < n; i++) pet.step(dt / n); if (pet.warmed === false) pet.warmStep(); pet.draw(); frames++;
  }
  function loop(t) { raf = win.requestAnimationFrame(loop); tick(t); }
  function stop() { if (win) win.cancelAnimationFrame(raf); raf = 0; }
  const tone = () => { const n = o.night(); win.document.documentElement.classList.toggle('night', n); if (pet) pet.dark = o.dark ? o.dark() : n ? 1 : 0; };
  /* ภาพเล็กใช้ขนชั้นน้อยกว่าก็ดูเหมือนเดิม จำของเดิมไว้คืนให้ตอนกลับหน้าเว็บ (คลาสจิบิลดได้อย่างเดียว) */
  function lighten() { full = { k: pet.thinK, cut: pet.cat && pet.cat.U.uCut.value, g: new Map() }; pet.scene.traverse(e => { if (e.geometry) full.g.set(e.geometry, e.geometry.drawRange.count); }); pet.thin(3); }
  function restore() { full.g.forEach((n, g) => g.setDrawRange(0, n)); if (pet.cat) pet.cat.U.uCut.value = full.cut; pet.thinK = full.k; full = null; }
  /* จิบิมาอยู่ในหน้าต่างนี้แล้ว: หยุดตัววาดของหน้าเว็บ แล้ววาดเองตามจังหวะข้างบน */
  function run(p) {
    pet = p; pet.pause(); if (!full) lighten(); if (!dpr) dpr = pet.dpr; pet.dpr = Math.min(win.devicePixelRatio || 1, 1.5); pet.mount(stage, view()); tone(); $('#wait').hidden = true; paint();
    if (!raf) { last = win.performance.now(); raf = win.requestAnimationFrame(loop); }
  }
  /* จิบิไปที่อื่นชั่วคราว เช่น กล่องแต่งตัว หรือกลับหน้าเว็บ */
  function rest() { stop(); if (full && pet) restore(); if (dpr && pet) pet.dpr = dpr; dpr = 0; pet = null; if (win) { $('#wait').hidden = false; paint(); } }
  const btn = (act, icon, label, x = '') => `<button data-m="${act}" aria-label="${label}" title="${label}" ${x}>${ICON[icon] || o.icon(icon)}</button>`;
  const chips = a => a.map(([k, n]) => `<button class="ch" data-m="pose" data-p="${k}">${n}</button>`).join('');
  function paint() {
    if (!win) return; const M = o.music, f = win.document.activeElement, k = f && f.dataset && f.dataset.m;
    win.document.body.classList.toggle('small', small); $('#msg').textContent = msg; $('#msg').hidden = !msg;
    $('#sheet').hidden = small || !tab;
    $('#sheet').innerHTML = small || !tab ? '' : tab === 'play' ? `<div class="chs">${chips(o.poses)}</div>` :
      `<div class="songs">${M.TR.map(t => `<button data-m="song" data-t="${t.id}" aria-pressed="${M.id === t.id}">${o.icon(M.on && M.id === t.id ? 'pause' : 'play')}<span>${t.n}</span></button>`).join('')}</div><input type="range" id="mvol" min="0" max="1" step=".05" value="${M.v}" aria-label="ความดังเพลง">`;
    $('#bar').innerHTML = small ? btn('size', 'menu', 'เปิดเมนู') + (M.on ? btn('music', 'pause', 'หยุดเพลง') : '') :
      btn('music', M.on ? 'pause' : 'play', M.on ? 'หยุดเพลง' : 'เปิดเพลง', 'class="main"') + `<button data-m="tab" data-t="songs" class="name" aria-expanded="${tab === 'songs'}" aria-label="เลือกเพลง ตอนนี้ ${M.name}">${M.name}</button>` + btn('next', 'next', 'เพลงถัดไป') + btn('tab', 'cat', 'เล่นกับจิบิและแมว', `data-t="play" aria-expanded="${tab === 'play'}"${pet ? '' : ' disabled'}`) + btn('size', 'down', 'ย่อเมนู');
    if (k && win.document.activeElement !== f) { const b = $(`#bar [data-m="${k}"]`); if (b) b.focus({ preventScroll: true }); }
  }
  const DO = {
    music: () => o.music.toggle(), next: () => o.music.next(), song: b => o.music.on && o.music.id === b.dataset.t ? o.music.toggle() : o.music.pick(b.dataset.t),
    tab: b => { tab = tab === b.dataset.t ? '' : b.dataset.t; paint(); }, pose: b => { if (pet) pet.go(b.dataset.p); tab = ''; paint(); },
    size: () => { small = !small; tab = ''; try { localStorage.setItem(KEY, small ? 'small' : 'full'); } catch (_) { /* จำไม่ได้ แต่ย่อได้ในรอบนี้ */ } if (pet) pet.mount(stage, view()); paint(); }
  };
  function closed() {
    if (!win) return; const p = pet; stop(); clearInterval(closed.t);
    /* ดึงผืนวาดกลับก่อนหน้าต่างหาย ไม่อย่างนั้นภาพสามมิติจะหายไปด้วย */
    if (p) { document.adoptNode(p.canvas); document.adoptNode(p.layer); } rest(); win = stage = null; o.change();
  }
  /* ต้องเรียกตรงจากการกดปุ่ม เบราว์เซอร์ไม่ยอมให้เปิดเอง */
  async function open() {
    if (!can || win || busy) return; busy = true;
    try {
      win = await documentPictureInPicture.requestWindow({ width: 340, height: 320 }); const d = win.document; tab = '';
      d.documentElement.lang = 'th'; d.title = 'ห้องของจิบิ';
      /* กฎความปลอดภัยของหน้าไม่ให้หน้าต่างนี้โหลดไฟล์ css เอง จึงคัดเนื้อ css ไปใส่ให้ ส่วนฟอนต์โหลดจาก Google ได้ */
      for (const s of document.querySelectorAll('link[data-mini],#chibi-css')) { const c = d.createElement('style'); c.textContent = [...s.sheet.cssRules].map(x => x.cssText).join(''); d.head.append(c); }
      for (const s of document.querySelectorAll('link[href*="fonts.googleapis"]')) d.head.append(d.importNode(s, true));
      d.body.innerHTML = '<div id="stage"></div><p id="wait">จิบิไปแต่งตัวอยู่ เดี๋ยวกลับมานะ</p><p id="msg" role="status" hidden></p><div id="sheet" hidden></div><div id="bar"></div>'; stage = $('#stage');
      d.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) DO[b.dataset.m](b); else if (tab) { tab = ''; paint(); } });
      d.addEventListener('input', e => { if (e.target.id === 'mvol') o.music.vol(+e.target.value); });
      d.addEventListener('keydown', e => { if (e.key === 'Escape' && tab) { tab = ''; paint(); } });
      d.addEventListener('pointermove', () => { seen = win ? win.performance.now() : 0; }); win.addEventListener('resize', () => { if (pet) pet.resize(); });
      win.addEventListener('pagehide', closed); closed.t = setInterval(() => win && tone(), 60000); tone(); paint(); o.change();
    } catch (e) { win = stage = null; o.fail(e); } finally { busy = false; }
  }
  return {
    /* ปุ่มและข้อความในห้องของหน้าเว็บ */
    button: off => can ? `<button class="wear pop" data-act="float" aria-label="${stage ? 'เก็บห้องลอยกลับ' : 'เปิดห้องลอยบนหน้าจอ'}" title="${stage ? 'เก็บห้องลอยกลับ' : 'เปิดห้องลอยบนหน้าจอ'}"${off ? ' hidden' : ''}>${ICON[stage ? 'back' : 'float']}</button>` : '',
    get away() { return stage ? 'ห้องลอยอยู่บนหน้าจอแล้ว ปิดหน้าต่างเล็กเมื่อไรก็กลับมาที่นี่' : ''; },
    init: x => { o = x; }, open, close: () => { if (win) win.close(); }, toggle: () => win ? win.close() : open(), run, rest, paint, tone: () => win && tone(),
    /* ข้อความสั้นบนห้องลอย เช่น เวลาที่เหลือของโหมดโฟกัส ใส่ '' เพื่อซ่อน */
    note: t => { msg = t || ''; if (win) { $('#msg').textContent = msg; $('#msg').hidden = !msg; } },
    get stage() { return stage; }, get frames() { return frames; }
  };
})();
