/* เพลงคลอ: ไฟล์ใน music/ แต่งและเรียบเรียงเอง จากเสียงเครื่องดนตรีจริงที่อนุญาตให้ใช้ (ดู music/CREDITS.md)
   โหลดทีละเพลงเมื่อกดฟังเท่านั้น */
const Music = (() => {
  /* หมวดในหน้ารายการเพลง เรียงตามนี้ และเพลงถัดไปก็เรียงตามนี้ */
  const GROUPS = [['ac', 'อะคูสติก'], ['cafe', 'คาเฟ่และโลไฟ'], ['key', 'เปียโนและกล่องดนตรี'], ['nat', 'เสียงธรรมชาติ']];
  const TR = [['porch', 'กีตาร์ริมระเบียง', 'ac'], ['morning', 'กาแฟแก้วแรก', 'ac'], ['uke', 'อูคูเลเล่บ่ายวันหยุด', 'ac'], ['fire', 'รอบกองไฟ', 'ac'], ['garden', 'สวนหลังบ้าน', 'ac'],
    ['bossa', 'บอสซ่าหน้าร้านกาแฟ', 'cafe'], ['lofi', 'โลไฟตอนดึก', 'cafe'], ['river', 'แสงไฟริมแม่น้ำ', 'cafe'],
    ['piano', 'เปียโนยามค่ำ', 'key'], ['books', 'ร้านหนังสือมุมถนน', 'key'], ['umbrella', 'ร่มคันเดียวกัน', 'key'], ['box', 'กล่องดนตรีใบเล็ก', 'key'],
    ['rain', 'ฝนริมหน้าต่าง', 'nat'], ['sea', 'ทะเลเช้า', 'nat']].map(([id, n, g]) => ({ id, n, g }));
  /* จำเพลง ความดัง และวิธีเล่นไว้ในเครื่อง  mode: all = เล่นต่อกัน · mix = สุ่ม · one = วนเพลงเดียว */
  const KEY = 'bellibus-music', MODES = [['all', 'เล่นต่อกัน'], ['mix', 'สุ่ม'], ['one', 'วนเพลงนี้']]; let was = {}; try { was = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { /* อ่านค่าที่จำไว้ไม่ได้ ใช้ค่าเริ่มต้น */ }
  let a, c, g, timer, level = 0, loaded = '', on = false, busy = false, mine = false, i = Math.max(0, TR.findIndex(t => t.id === was.id)), vol = was.vol >= 0 && was.vol <= 1 ? was.vol : .6, mode = MODES.some(m => m[0] === was.mode) ? was.mode : 'all', past = [], cb = () => {}, bad = () => {};
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ id: TR[i].id, vol, mode })); } catch (_) { /* จำไม่ได้ แต่ฟังได้ */ } };
  const loud = () => { if (g) g.gain.value = vol * level; else if (a) a.volume = vol * level; };
  /* ค่อยๆ ดังหรือเบา แล้วทำ then */
  function fade(to, sec, then) { clearInterval(timer); const from = level, t0 = performance.now(); timer = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / sec / 1000); level = from + (to - from) * k; loud(); if (k === 1) { clearInterval(timer); if (then) then(); } }, 30); }
  function setup() {
    a = new Audio(); a.preload = 'none';
    /* iPhone ไม่ให้เว็บปรับ audio.volume จึงต้องส่งเสียงผ่าน Web Audio เพื่อให้แถบความดังใช้ได้  เครื่องอื่นเล่นตรงๆ */
    a.volume = .5; if (a.volume !== .5) try { c = new (window.AudioContext || window.webkitAudioContext)(); g = c.createGain(); c.createMediaElementSource(a).connect(g); g.connect(c.destination); } catch (x) { console.warn('ปรับความดังในแอปไม่ได้', x); g = null; }
    a.addEventListener('playing', () => { if (on && busy) { busy = false; fade(1, .6); cb(); } });
    a.addEventListener('waiting', () => { if (on && !busy) { busy = true; cb(); } });
    a.addEventListener('ended', () => { if (!on) return; if (mode === 'one') play(); else step(1); });
    a.addEventListener('error', () => { if (loaded) fail(a.error); });
    /* หยุดหรือเล่นจากหน้าล็อกจอหรือหูฟัง ปุ่มในแอปต้องตามให้ตรง */
    a.addEventListener('pause', () => { if (on && !busy && a.paused && !a.ended) { on = false; cb(); } });
    a.addEventListener('play', () => { if (mine) mine = false; else if (!on) { on = busy = true; cb(); } });
    const ms = navigator.mediaSession; if (ms) { ms.setActionHandler('nexttrack', () => step(1)); ms.setActionHandler('previoustrack', () => step(-1)); }
  }
  function fail(x) { console.error(x); clearInterval(timer); loaded = ''; on = busy = false; cb(); bad(); }
  /* ต้องเรียกในจังหวะที่ผู้ใช้กด · กดเพลงอื่นระหว่างรอโหลดได้ ใช้การกดครั้งล่าสุด */
  function play() {
    const tr = TR[i]; if (!a) setup(); on = busy = true; keep(); clearInterval(timer); level = 0; loud();
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (_) { /* เบราว์เซอร์เก่าไม่มีให้ตั้ง */ }
    if (c) c.resume(); if (loaded !== tr.id) { loaded = tr.id; a.src = `music/${tr.id}.mp3`; }
    if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: tr.n, artist: 'Bellibus', artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] });
    cb(); if (!a.paused) { busy = false; fade(1, .3); cb(); return; } // กดเล่นต่อระหว่างที่เสียงกำลังค่อยๆ เบา
    mine = true; a.play().catch(x => { if (x.name !== 'AbortError' && on && loaded === tr.id) fail(x); });
  }
  function pause() { on = busy = false; fade(0, .4, () => { if (!on) a.pause(); }); cb(); }
  /* ถอยหลังในโหมดสุ่ม = กลับไปเพลงที่เพิ่งฟัง */
  function step(d) {
    if (mode === 'mix' && d < 0 && past.length) i = past.pop();
    else { past.push(i); past = past.slice(-30); if (mode === 'mix') { const seen = new Set(past.slice(-Math.floor(TR.length / 2))), l = TR.map((_, k) => k).filter(k => !seen.has(k)); i = l[Math.random() * l.length | 0]; } else i = (i + d + TR.length) % TR.length; }
    if (on) play(); else { keep(); cb(); }
  }
  return { TR, GROUPS, MODES, toggle: () => on ? pause() : play(), next: () => step(1), prev: () => step(-1), vol: v => { vol = v; keep(); loud(); },
    get mode() { return mode; }, set mode(m) { mode = m; keep(); cb(); }, get on() { return on; }, get busy() { return busy; }, pick: k => { past.push(i); i = Math.max(0, TR.findIndex(t => t.id === k)); play(); }, get id() { return TR[i].id; }, get name() { return TR[i].n; }, get v() { return vol; }, get at() { return a ? a.currentTime : 0; }, set onchange(f) { cb = f; }, set onfail(f) { bad = f; } };
})();
