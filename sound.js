/* เสียงเอฟเฟกต์สองชุดใน sfx/: bell = ระฆังแก้ว · pop = ป๊อปเกม  เปิดปิดและเลือกชุดได้ในตั้งค่า จำไว้ในเครื่องนั้น
   ปิดเสียงแล้วไม่โหลดไฟล์และไม่เปิดระบบเสียงเลย · แยกจากเพลง (music.js) เปิดปิดคนละปุ่ม */
const Sfx = (() => {
  const KEY = 'bellibus-sound', VER = 1, SETS = [['bell', 'ระฆังแก้ว'], ['pop', 'ป๊อปเกม']];
  /* เสียงที่ดังในจังหวะเดียวกันเหลือเสียงเดียว เลขมากชนะ เช่น กดปุ่มแล้วเปิดหน้าต่าง = ได้ยินแค่เสียงเปิด */
  const RANK = { tap: 0, back: 1, open: 2, pick: 2, on: 3, off: 3, chibi: 3, star: 4, move: 4, done: 4, trash: 4, news: 4, error: 5, gift: 6 }, KEYS = Object.keys(RANK);
  /* ปุ่มที่เป็นการเลือกของ ไม่ใช่ปุ่มสั่งงาน */
  const PICK = /^(sel|wear|wearset|hue|tone|look|roomset|petset|navicon|caticon|catset|foldset|setpick|mebg|gseed|gpot|gadd|gpaper)$/;
  const LATE = 400, TAIL = 1.66, IDLE = 20000; // เสียงที่มาช้ากว่าภาพเกินนี้ไม่เล่น · ช่วงประกายท้ายเสียงเปิดตัว · ว่างนานเท่านี้ปิดระบบเสียง จะได้ไม่กินแบต
  let was = {}; try { was = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { /* อ่านค่าที่จำไว้ไม่ได้ ใช้ค่าเริ่มต้น */ }
  let on = was.on !== false, set = SETS.some(s => s[0] === was.set) ? was.set : 'bell', ac = null, want = '', idle = 0, hello = null, greet = 0;
  const buf = new Map(), keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ on, set })); } catch (_) { /* จำไม่ได้ แต่ใช้ได้ในรอบนี้ */ } };
  const get = k => { const id = set + '-' + k; if (!buf.has(id)) { const p = fetch(`sfx/${id}.mp3?v=${VER}`).then(r => { if (!r.ok) throw new Error('โหลดเสียงไม่ได้ ' + r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)); p.catch(() => buf.delete(id)); buf.set(id, p); } return buf.get(id); };
  /* iPhone: ambient = เงียบตามสวิตช์เงียบของเครื่อง และไม่ไปหยุดเพลงจากแอปอื่น  เคยเปิดเพลงในแอปแล้วห้ามเปลี่ยนกลับ ไม่อย่างนั้นเล่นเพลงต่อจากหน้าล็อกจอไม่ได้ */
  function ready() {
    if (ac) return true; const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    try { if (navigator.audioSession && navigator.audioSession.type === 'auto') navigator.audioSession.type = 'ambient'; ac = new C(); return true; } catch (x) { console.warn('เปิดระบบเสียงไม่ได้', x); return false; }
  }
  const wake = () => ac.state === 'running' ? Promise.resolve(true) : Promise.race([ac.resume().then(() => ac.state === 'running', () => false), new Promise(r => setTimeout(r, LATE, false))]);
  const rest = () => { clearTimeout(idle); idle = setTimeout(() => { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); }, IDLE); };
  /* from = เวลาที่ภาพเริ่ม · skip = ข้ามต้นเสียงกี่วินาที · wait = รอโหลดได้ไม่จำกัด */
  async function start(k, { from = performance.now(), skip = 0, wait, sync } = {}) {
    if (!on || !ready()) return null; const s0 = set;
    try {
      const [b, ok] = await Promise.all([get(k), wake()]), late = performance.now() - from; if (!ok || !on || s0 !== set || document.hidden || !sync && !wait && late > LATE) return null;
      const at = skip + (sync ? late / 1000 : 0); if (at >= b.duration) return null;
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; if (at) { g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(1, ac.currentTime + .02); } s.connect(g); g.connect(ac.destination); s.start(0, at); rest(); api.last = k; api.count++; return { s, g };
    } catch (x) { console.warn('เล่นเสียงไม่ได้', x); return null; }
  }
  const fade = h => { if (!h) return; const t = ac.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(1, t); h.g.gain.linearRampToValueAtTime(0, t + .25); h.s.stop(t + .3); };
  function play(k) { if (!on || document.hidden || !(k in RANK)) return; if (!want) setTimeout(() => { const k = want; want = ''; if (k) start(k); }); if (!want || RANK[k] > RANK[want]) want = k; }
  const load = () => { if (on && ready()) KEYS.forEach(k => get(k).catch(x => console.warn(x))); };
  /* เสียงเปิดตัวตามจังหวะฉากเปิด (splash.js)  เบราว์เซอร์ยังไม่ให้มีเสียง = ฝากไว้ให้การแตะครั้งแรกเล่นเฉพาะประกายท้าย */
  function intro(t0) {
    if (!on || greet) return; greet = Date.now(); const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    hello = start('splash', calm ? { from: t0, skip: TAIL } : { from: t0, sync: true }); hello.then(h => { if (h) greet = -1; else hello = null; });
  }
  function tap(e) {
    if (!on) return; const b = e.target.closest && e.target.closest('[data-act]'), sp = e.target.closest && e.target.closest('#splash'); if (!ready()) return; if (ac.state !== 'running') ac.resume().catch(() => {}); rest();
    if (sp && hello) return void hello.then(fade); if (greet > 0 && Date.now() - greet < 60000) { greet = -1; return void start('splash', { skip: TAIL, wait: true }); }
    if (!b || b.disabled) return; const a = b.dataset.act, r = b.getAttribute('role'), o = b.getAttribute('aria-checked') === 'true';
    play(a === 'ftick' && !o ? 'done' : r === 'switch' || r === 'checkbox' && a !== 'sel' ? o ? 'off' : 'on' : PICK.test(a) ? 'pick' : 'tap');
  }
  document.addEventListener('click', tap, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden && ac && ac.state === 'running') ac.suspend().catch(() => {}); });
  addEventListener('load', () => setTimeout(load, 2500)); // หลังฉากเปิด จะได้ไม่แย่งโหลดกับตัวแอป
  const api = {
    SETS, last: '', count: 0, play, intro, get on() { return on; }, get set() { return set; }, get ctx() { return ac; },
    toggle() { on = !on; want = ''; keep(); if (on) { greet = -1; load(); start('on', { wait: true }); } else if (ac) { clearTimeout(idle); ac.close().catch(() => {}); ac = null; buf.clear(); } return on; },
    choose(k) { if (!SETS.some(s => s[0] === k)) return; set = k; want = ''; keep(); if (on) { load(); start('done', { wait: true }); } }
  };
  return api;
})();
if (window.DeskSplash && DeskSplash.at) Sfx.intro(DeskSplash.at);
