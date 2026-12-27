/* focus.js — โหมดโฟกัส: จับเวลาทำงานและพัก รายการสิ่งที่ต้องทำ และของแต่งห้องที่ได้เมื่อทำครบรอบ
   เวลาคิดจากนาฬิกาจริง (เวลาที่จะจบ) ไม่ได้นับทีละวินาที จอดับหรือสลับแอปแล้วเวลาจึงไม่เพี้ยน
   จำนวนรอบและรายการสิ่งที่ต้องทำอยู่ใน cfg.focus (ไฟล์ค่าของแอปใน Drive) · ในเครื่องเก็บเฉพาะเวลาที่กำลังเดินและรอบที่ยังไม่ได้บันทึก
   ข้อความของผู้ใช้ห้ามลง localStorage เพราะเว็บอื่นใต้ github.io ชื่อเดียวกันอ่านได้ */
(function (root) {
const KEY = 'bellibus-focus', LENS = [[15, 5], [25, 5], [50, 10]], MAXTODO = 100, MAXTX = 120;
/* at = จำนวนรอบที่ต้องทำครบ  เพิ่มท้ายรายการได้ อย่าเพิ่มเลข at ของชิ้นเดิม ไม่เช่นนั้นของที่ได้แล้วจะหาย */
const GIFTS = [{ id: 'bear', name: 'ตุ๊กตาหมี', at: 1 }, { id: 'hourglass', name: 'นาฬิกาทราย', at: 3 }, { id: 'fishbowl', name: 'โหลปลา', at: 6 }, { id: 'gramophone', name: 'เครื่องเล่นแผ่นเสียง', at: 10 }, { id: 'starlamp', name: 'โคมดาว', at: 16 }, { id: 'trophy', name: 'ถ้วยรางวัล', at: 25 }];
const int = (x, hi = 1e9) => { const n = Math.floor(+x); return n > 0 ? Math.min(n, hi) : 0; }, ID = /^[a-z0-9]{1,24}$/;
/** ค่าที่อ่านมาอาจเสียหรือมาจากรุ่นอื่น คืนรูปที่ใช้ได้เสมอ และเป็นก้อนใหม่ทุกครั้ง */
function norm(f) {
  f = f && typeof f === 'object' ? f : {}; const arr = x => Array.isArray(x) ? x : [];
  const done = arr(f.done).filter(d => Array.isArray(d) && int(d[0], 1e14)).map(d => [int(d[0], 1e14), int(d[1], 180)]).slice(-400);
  return { n: Math.max(int(f.n), done.length), min: int(f.min), done, hide: GIFTS.map(g => g.id).filter(i => arr(f.hide).includes(i)), todos: arr(f.todos).filter(t => t && ID.test(t.id) && typeof t.t === 'string' && t.t.trim()).slice(0, MAXTODO).map(t => ({ id: t.id, t: t.t.slice(0, MAXTX), ok: int(t.ok, 1e14), k: int(t.k) })) };
}
/** ของที่วางอยู่ในห้อง = ได้แล้วและไม่ได้กดเก็บไว้ */
const placed = f => { f = norm(f); return unlocked(f).filter(i => !f.hide.includes(i)); };
const unlocked = f => { const n = norm(f).n; return GIFTS.filter(g => n >= g.at).map(g => g.id); };
/** นับรอบที่ทำครบ รอบเดิมส่งซ้ำได้ ไม่นับสองครั้ง   list = [[รหัสรอบ, นาที, รหัสงาน]] */
function credit(c, list) {
  const f = c.focus = norm(c.focus); list.forEach(([id, min, task]) => { if (f.done.some(d => d[0] === id)) return; f.done.push([id, min]); f.n++; f.min += min; const t = f.todos.find(t => t.id === task); if (t) t.k++; });
  f.done = f.done.slice(-400); return f;
}
const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
/** ค่าในเครื่อง  run: null หรือ { p: work|rest|won, end, left (มากกว่า 0 = หยุดไว้), min, rest, id, gift } */
function local(o) {
  o = o && typeof o === 'object' ? o : {}; const r = o.run, ok = r && /^(work|rest|won)$/.test(r.p) && (r.p === 'won' || int(r.end, 1e14) || int(r.left)), len = LENS.find(l => l[0] === o.len) || LENS[1];
  return { len: len[0], awake: o.awake !== false, cur: ID.test(o.cur) ? o.cur : '', run: ok ? { p: r.p, end: int(r.end, 1e14), left: int(r.left, 108e5), min: int(r.min, 180), rest: int(r.rest, 60) || 5, id: int(r.id, 1e14), gift: GIFTS.some(g => g.id === r.gift) ? r.gift : '' } : null,
    pend: (Array.isArray(o.pend) ? o.pend : []).filter(p => Array.isArray(p) && int(p[0], 1e14)).slice(-200).map(p => [int(p[0], 1e14), int(p[1], 180), ID.test(p[2]) ? p[2] : '']) };
}

/** x: ของที่ app.js ให้มา  esc icon toast · cfg can() signed() fresh() need() fail() · room() pet() calm() music() shown() */
function createFocus(x) {
  const $ = s => document.querySelector(s), read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (_) { return null; } };
  let L = local(read()), timer = 0, sure = 0, draft = '', lock = null, noLock = false, ac = null, sending = null, title = '', mine = '';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (_) { /* จำในเครื่องไม่ได้ เวลายังเดินต่อในแท็บนี้ */ } };
  const data = () => { const c = { focus: x.cfg.data && x.cfg.data.focus }; return credit(c, L.pend); };
  const left = () => { const r = L.run; return !r || r.p === 'won' ? 0 : r.left || r.end - Date.now(); }, going = () => !!L.run && L.run.p !== 'won' && !L.run.left, working = () => going() && L.run.p === 'work';

  /* ---------- บันทึกลง Drive ---------- */
  function flush() {
    if (!L.pend.length || sending || !x.can()) return; if (!x.signed()) return x.need();
    const list = [...L.pend]; sending = x.cfg.update(c => { credit(c, list); }).then(ok => { if (ok) { const ids = new Set(list.map(p => p[0])); L.pend = L.pend.filter(p => !ids.has(p[0])); save(); } }).finally(() => { sending = null; });
  }
  async function change(fn) { if (!x.can()) return x.toast('ยังแก้รายการไม่ได้ เพราะแอปบันทึกลง Drive ไม่ได้ตอนนี้'); try { await x.fresh(); } catch (e) { return x.fail(e); } x.cfg.update(c => { c.focus = norm(c.focus); fn(c.focus); }); draw(); flush(); return true; }

  /* ---------- เสียงและจอ ---------- */
  /* iPhone ยอมให้มีเสียงเมื่อเปิดจากการกดเท่านั้น จึงเตรียมไว้ตั้งแต่กดเริ่ม */
  function prime() { try { if (navigator.audioSession && !x.music()) navigator.audioSession.type = 'ambient'; ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (_) { /* ไม่มีเสียง ยังดูเวลาบนจอได้ */ } }
  function chime(notes) { if (!ac || x.quiet && x.quiet()) return; ac.resume(); notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + .05 + i * .22; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 1.5); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 1.6); }); }
  async function screen(again) {
    const want = L.awake && working() && x.shown() && !document.hidden; if (again) noLock = false;
    if (!want) { const l = lock; lock = null; if (l && l !== 1) l.release().catch(() => {}); return; }
    if (lock || noLock || !navigator.wakeLock) return; lock = 1;
    try { const l = await navigator.wakeLock.request('screen'); if (lock !== 1) return l.release(); lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } catch (_) { lock = null; noLock = true; /* แบตต่ำหรือเครื่องไม่ให้ รอให้กดใหม่ */ }
  }

  /* ---------- จิบิ: ทำงาน = นั่งโต๊ะยาว · พัก = เล่นกับแมว ---------- */
  let posed = ''; const BUSY = /^(desk|walk|hop|land|dizzy|wave|cheer)$/;
  function pose() {
    const P = x.pet(), k = working() ? 'work' : going() ? 'rest' : ''; if (!P) return;
    if (k !== posed) { posed = k; P.fps = k ? 24 : 0; P.auto = k !== 'work' && !x.calm(); if (k === 'rest' && P.decor) P.play('petcat'); }
    if (k === 'work') { P.auto = false; if (P.decor && !P.held && !P.falling && !BUSY.test(P.state)) P.seat && P.seat !== 'desk' ? P.go('hop') : P.play('desk'); }
    P.canvas.dataset.pose = P.state;
  }
  /* ของรางวัลในห้องตรงกับที่ได้เสมอ แม้หน้าจัดห้องจะโหลดห้องชุดเก่ามาทับ */
  let placing = false;
  function gifts() {
    const P = x.pet(); if (!P || !P.setRoom || placing || !x.cfg.data && !L.pend.length) return; const want = placed(data()), now = P.roomSet && P.roomSet.gifts || [];
    if ([...want].sort().join() === [...now].sort().join()) return; placing = true; Promise.resolve(P.setRoom({ gifts: want })).then(() => { P.canvas.dataset.gifts = (P.roomSet.gifts || []).join(); }).catch(e => console.warn('วางของรางวัลไม่ได้', e)).finally(() => { placing = false; });
  }
  const act = n => { const P = x.pet(); if (P && P.decor) P.go(n); };

  /* ---------- เวลา ---------- */
  function set(run) { L.run = run; sure = 0; save(); tick(); draw(); screen(true); }
  function start(p) { const [w, r] = LENS.find(l => l[0] === L.len), min = p === 'rest' ? (L.run && L.run.rest) || r : w; prime(); set({ p, end: Date.now() + min * 6e4, left: 0, min, rest: r, id: Date.now(), gift: '' }); const m = $('#main'); if (x.shown() && m) m.scrollTo({ top: 0, behavior: x.calm() ? 'auto' : 'smooth' }); }
  function finish() {
    const r = L.run, live = Date.now() - r.end < 5000;
    if (r.p === 'rest') { set(null); act('wave'); if (live) chime([660, 880]); return x.toast('พักครบแล้ว พร้อมเมื่อไรค่อยเริ่มรอบใหม่'); }
    const had = unlocked(data()); if (!L.pend.some(p => p[0] === r.id)) L.pend.push([r.id, r.min, L.cur]); const got = unlocked(data()).find(g => !had.includes(g)) || '';
    set({ ...r, p: 'won', end: 0, left: 0, gift: got }); act('cheer'); if (live) chime([523, 659, 784, 1047]); flush();
  }
  function tick() {
    if (going() && left() <= 0) return finish();
    clearInterval(timer); timer = going() ? setInterval(tick, 1000) : 0; pose(); screen(); paint();
  }
  /* ทุกวินาทีเปลี่ยนแค่ตัวเลขกับวงเวลา ไม่วาดหน้าใหม่ */
  function paint() {
    const r = L.run, on = !!r && r.p !== 'won', t = clock(on ? left() : r ? 0 : L.len * 6e4), b = $('#ftime'), c = $('#fclock b'); if (x.tell) x.tell(on ? `${r.p === 'rest' ? 'พัก' : 'โฟกัส'} ${t}` : '');
    if (b) { b.hidden = !on || x.shown(); if (!b.hidden) { b.lastElementChild.textContent = t; b.classList.toggle('rest', r.p === 'rest'); b.setAttribute('aria-label', `${r.p === 'rest' ? 'กำลังพัก' : 'กำลังโฟกัส'} เปิดหน้าโฟกัส`); } }
    if (c && c.textContent !== t) c.textContent = t; const bar = $('#fbar'); if (bar) bar.style.transform = `scaleX(${on ? Math.min(1, Math.max(0, 1 - left() / (r.min * 6e4))) : 0})`;
    if (going()) { if (document.title !== mine) title = document.title; document.title = mine = `${t} ${r.p === 'rest' ? 'พัก' : 'โฟกัส'}`; } else if (mine) { if (document.title === mine) document.title = title; mine = ''; }
  }

  /* ---------- หน้าจอ ---------- */
  const { icon: ic, esc } = x, gift = id => GIFTS.find(g => g.id === id);
  const H = {
    fclock() { const r = L.run, t = data().todos.find(t => t.id === L.cur && !t.ok), s = !r ? 'พร้อมเมื่อไรก็เริ่มเลย' : r.p === 'won' ? 'เก่งมาก ครบรอบแล้ว' : r.left ? 'หยุดไว้ก่อน' : r.p === 'rest' ? 'พักสายตาสักหน่อย' : t ? esc(t.t) : 'กำลังโฟกัส'; return `<b class="num" role="timer"></b><span class="ell">${s}</span>`; },
    fctl() {
      const r = L.run, b = (a, i, t, q = '') => `<button class="btn ${q}" data-act="${a}">${i ? ic(i) : ''}${t}</button>`;
      if (r && r.p === 'won') { const g = gift(r.gift); return `<h2>ครบ ${r.min} นาทีแล้ว</h2>${g ? `<div class="fnew">${ic('gift')}<span>ได้<b>${g.name}</b> วางไว้ในห้องให้แล้ว</span></div>` : ''}<div class="fbtns">${b('frest', 'cup', `พัก ${r.rest} นาที`)}${b('fstart', '', 'ทำต่ออีกรอบ', 'q')}</div>`; }
      if (r) return `<div class="ftrack"><i id="fbar"></i></div><div class="fbtns">${r.left ? b('fgo', 'play', 'ทำต่อ') : b('fpause', 'pause', 'หยุดชั่วคราว')}${b('fstop', '', r.p === 'rest' ? 'เลิกพัก' : sure ? 'เลิกเลย รอบนี้ไม่นับ' : 'เลิกรอบนี้', 'q')}</div>${wake()}`;
      return `<div class="chips" role="group" aria-label="ความยาวรอบ">${LENS.map(l => `<button class="chip" data-act="flen" data-n="${l[0]}" aria-pressed="${L.len === l[0]}">${l[0]} นาที</button>`).join('')}</div><div class="fbtns">${b('fstart', 'play', 'เริ่มโฟกัส')}</div>${wake()}`;
    },
    ftodo() {
      const a = data().todos, open = a.filter(t => !t.ok), done = a.filter(t => t.ok).sort((p, q) => q.ok - p.ok), can = x.can();
      const row = t => `<div class="ft${t.ok ? ' ok' : ''}"><button class="nck" role="checkbox" aria-checked="${!!t.ok}" aria-label="ทำเสร็จแล้ว: ${esc(t.t)}" data-act="ftick" data-n="${t.id}"></button><button class="grow" data-act="fcur" data-n="${t.id}"${t.ok ? ' disabled' : ` aria-pressed="${t.id === L.cur}"`}><span>${esc(t.t)}</span>${t.id === L.cur && !t.ok ? '<small>ทำอันนี้อยู่</small>' : ''}${t.k ? `<small>${t.k} รอบ</small>` : ''}</button><button class="icb" data-act="fdel" data-n="${t.id}" aria-label="ลบ ${esc(t.t)}">${ic('x')}</button></div>`;
      return `<h2>สิ่งที่ต้องทำ</h2>${can ? `<form data-form="focus" class="fadd"><input class="in" id="fnew" maxlength="${MAXTX}" placeholder="เพิ่มสิ่งที่ต้องทำ" aria-label="เพิ่มสิ่งที่ต้องทำ" autocomplete="off" enterkeyhint="done" value="${esc(draft)}"><button class="pb" aria-label="เพิ่ม">${ic('plus')}</button></form>` : '<p class="note">ยังเพิ่มรายการไม่ได้ เพราะแอปบันทึกลง Drive ไม่ได้ตอนนี้ แต่จับเวลาได้ตามปกติ</p>'}
      ${open.length ? `<div>${open.map(row).join('')}</div>` : `<p class="mute">${done.length ? 'ทำครบทุกอย่างแล้ว' : 'ยังไม่มีรายการ เพิ่มได้จากช่องด้านบน'}</p>`}${done.length ? `<details${H.more ? ' open' : ''}><summary>เสร็จแล้ว ${done.length} อย่าง</summary>${done.map(row).join('')}<button class="btn q" data-act="fclean">ลบที่เสร็จแล้วทั้งหมด</button></details>` : ''}`;
    },
    fgift() {
      const f = data(), got = unlocked(f), next = GIFTS.find(g => !got.includes(g.id)), d0 = new Date().setHours(0, 0, 0, 0), td = f.done.filter(d => d[0] >= d0);
      return `<h2>ของแต่งห้องจากการโฟกัส</h2><p class="mute">วันนี้ ${td.length} รอบ ${td.reduce((s, d) => s + d[1], 0)} นาที · รวมทั้งหมด ${f.n} รอบ</p><p>${next ? `อีก ${next.at - f.n} รอบได้<b>${next.name}</b>` : 'ได้ครบทุกชิ้นแล้ว'}${got.length ? ' แตะชิ้นที่ได้แล้วเพื่อวางหรือเก็บ' : ''}</p>
      <div class="pieces fgifts">${GIFTS.map(g => { const h = got.includes(g.id); const on = h && !f.hide.includes(g.id), tag = h ? 'button' : 'div'; return `<${tag} class="${h ? 'got' : ''}"${h ? ` data-act="fshow" data-n="${g.id}" aria-pressed="${on}"` : ''}><span class="fpic">${ic(h ? 'gift' : 'lock')}<img src="thumbs/gift-${g.id}.webp" alt="" loading="lazy"></span><span>${g.name}</span><small>${on ? 'อยู่ในห้อง' : h ? 'เก็บไว้' : `ครบ ${g.at} รอบ`}</small></${tag}>`; }).join('')}</div>`;
    }
  };
  const wake = () => navigator.wakeLock ? `<button class="tog" role="switch" aria-checked="${L.awake}" data-act="fawake">เปิดจอค้างไว้ระหว่างโฟกัส<i></i></button>` : '';
  const PARTS = ['fclock', 'fctl', 'ftodo', 'fgift'];
  function draw() { gifts(); if (!x.shown() || !$('#fctl')) return paint(); const f = document.activeElement, typing = f && f.id === 'fnew', key = f && f.dataset && f.dataset.act && `[data-act="${f.dataset.act}"]${f.dataset.n ? `[data-n="${f.dataset.n}"]` : ''}`; PARTS.forEach(k => { const e = $('#' + k), h = H[k](); if (e.was !== h) { const had = e.was; e.innerHTML = h; e.was = h; if (had && k === 'fctl') x.an(e, [{ opacity: .1 }, { opacity: 1 }], 320, { easing: 'ease' }); } }); paint(); if (typing) $('#fnew').focus(); else if (key && !f.isConnected) { const b = $('.fpage ' + key) || $('#fctl .btn'); if (b) b.focus({ preventScroll: true }); } }
  function page() {
    const f = document.activeElement; if (f && f.id === 'fnew') setTimeout(() => { const i = $('#fnew'); if (i) { i.focus(); i.setSelectionRange(draft.length, draft.length); } });
    setTimeout(() => { paint(); screen(); }); return `<div class="fpage"><div class="fstage">${x.room()}<div id="fclock">${H.fclock()}</div></div><section class="card" id="fctl">${H.fctl()}</section><section class="card" id="ftodo">${H.ftodo()}</section><section class="card" id="fgift">${H.fgift()}</section></div>`;
  }
  const acts = {
    fstart: () => start('work'), frest: () => start('rest'), flen: b => { L.len = +b.dataset.n; save(); draw(); },
    fpause: () => { const r = L.run; if (going()) set({ ...r, left: Math.max(1, r.end - Date.now()), end: 0 }); }, fgo: () => { const r = L.run; if (!r || !r.left) return; prime(); set({ ...r, end: Date.now() + r.left, left: 0 }); },
    fstop: () => { if (!L.run) return; if (L.run.p === 'work' && !sure) { sure = 1; draw(); setTimeout(() => { if (sure) { sure = 0; draw(); } }, 5000); return; } set(null); },
    fawake: () => { L.awake = !L.awake; save(); draw(); screen(true); },
    fcur: b => { L.cur = L.cur === b.dataset.n ? '' : b.dataset.n; save(); draw(); },
    ftick: b => { const id = b.dataset.n, t = data().todos.find(t => t.id === id), at = t && !t.ok ? Date.now() : 0; change(f => { const t = f.todos.find(t => t.id === id); if (t) t.ok = at; }); },
    fdel: b => { const id = b.dataset.n; change(f => { f.todos = f.todos.filter(t => t.id !== id); }); }, fshow: b => { const id = b.dataset.n, off = !data().hide.includes(id); change(f => { f.hide = f.hide.filter(i => i !== id); if (off) f.hide.push(id); }); }, fclean: () => change(f => { f.todos = f.todos.filter(t => !t.ok); })
  };
  document.addEventListener('input', e => { if (e.target.id === 'fnew') draft = e.target.value; });
  document.addEventListener('toggle', e => { if (e.target.closest && e.target.closest('#ftodo')) H.more = e.target.open; }, true);
  document.addEventListener('submit', e => {
    if (e.target.dataset.form !== 'focus') return; const t = draft.trim().slice(0, MAXTX); if (!t) return; if (data().todos.length >= MAXTODO) return x.toast(`เก็บได้ ${MAXTODO} อย่าง ลบที่เสร็จแล้วออกก่อน`);
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), i = $('#fnew'); draft = i.value = '';
    change(f => { if (!f.todos.some(q => q.id === id)) f.todos.push({ id, t, ok: 0, k: 0 }); }).then(ok => { if (!ok) { draft = t; const i = $('#fnew'); if (i) i.value = t; } });
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); screen(true); } });
  addEventListener('storage', e => { if (e.key === KEY) { L = local(read()); tick(); draw(); } }); // อีกแท็บกดเริ่มหรือหยุด
  setInterval(() => { flush(); gifts(); }, 15000);
  const top = $('#mus'); if (top) top.insertAdjacentHTML('beforebegin', `<button id="ftime" data-act="go" data-v="focus" hidden>${ic('clock')}<span class="num"></span></button>`);
  return { page, acts, get working() { return working(); }, get dirty() { return L.pend.length > 0 && x.can(); }, button: () => `<button class="wear fopen" data-act="go" data-v="focus" aria-label="โหมดโฟกัส">${ic('clock')}</button>`,
    /** เรียกหลังโหลดไฟล์ค่าเสร็จ */
    open() { tick(); draw(); flush(); }, moved() { paint(); gifts(); }, clear() { L = local(null); draft = ''; tick(); try { localStorage.removeItem(KEY); } catch (_) { /* ไม่มีอะไรให้ลบ */ } } };
}
const X = { GIFTS, LENS, unlocked, placed, norm, credit, clock, local, createFocus };
if (typeof module !== 'undefined') module.exports = X; else root.DeskFocus = X;
})(typeof window === 'undefined' ? globalThis : window);
