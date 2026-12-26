/* จัดห้องของจิบิ: เลือกของแต่ละจุด เปลี่ยนสี และลากย้าย  รายการของมาจาก ROOM_CATALOG กับ ROOM_COLORS ใน chibi.js เพิ่มของที่นั่นแล้วหน้านี้ตามเอง
   ค่าที่เลือกเก็บใน cfg.room (ไฟล์ค่าของแอปใน Drive) ใช้ห้องเดียวกันทุกเครื่อง และจำสำเนาในเครื่องไว้ให้ห้องขึ้นถูกตั้งแต่แรก
   ของรางวัล (gifts) เป็นของโหมดโฟกัส ไฟล์นี้ไม่บันทึกและไม่แก้ เก็บเฉพาะตำแหน่งที่ลากไปวาง */
const DeskRoom = (() => {
  const KEY = 'bellibus-room', SPOTS = 40;
  /** ค่าจากไฟล์อาจเก่าหรือเสีย เก็บเฉพาะช่องที่หน้าตาถูกต้อง */
  function clean(o) {
    const r = {}; if (!o || typeof o !== 'object') return r;
    for (const [k, v] of Object.entries(o)) {
      if (!/^[a-zA-Z]{2,20}$/.test(k) || k === 'gifts') continue;
      if (k === 'pos') { const p = Object.entries(v || {}).filter(([i, a]) => /^[a-z]+(:[a-z]+)?$/.test(i) && Array.isArray(a) && a.length === 2 && a.every(n => Number.isFinite(n) && Math.abs(n) < 9)).slice(0, SPOTS); r.pos = Object.fromEntries(p.map(([i, a]) => [i, a.map(n => Math.round(n * 1000) / 1000)])); }
      else if (k === 'sky') { const h = v && v.hour, w = v && v.weather; r.sky = { hour: h === 'now' || Number.isFinite(h) && h >= 0 && h <= 24 ? h : null, weather: /^[a-z]{2,10}$/.test(w) ? w : 'clear' }; }
      else if (typeof v === 'string' && (/Color$/.test(k) ? /^#[0-9a-f]{6}$/i : /^[a-z0-9]{1,20}$/).test(v)) r[k] = v;
    }
    return r;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), sorted = p => Object.entries(p || {}).sort((a, b) => a[0] < b[0] ? -1 : 1);
  /** ช่องที่ห้องตอนนี้ยังไม่ตรงกับที่อยากได้ */
  function diff(now, want) { const d = {}; for (const k in want) if (k === 'sky') continue; else if (k === 'pos' ? !same(sorted(clean(now).pos), sorted(want.pos)) : now[k] !== want[k]) d[k] = want[k]; return d; }

  function createRoom(x) {
    const { $, esc, icon: ic } = x; let TIMES = [], WEATHERS = [], CAT = [], COL = {}, BASE = {}, pet = null, slot = 'wall', mine = {}, prev = null, timer = 0, going = null, hot = '';
    try { mine = clean(JSON.parse(localStorage.getItem(KEY))); } catch (_) { /* อ่านค่าที่จำไว้ไม่ได้ ใช้ห้องเริ่มต้น */ }
    const want = () => ({ ...BASE, ...mine, pos: mine.pos || {} }), on = () => { const p = x.box(); return !!p && p.dataset.m === 'room'; };
    const local = () => { try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (_) { /* จำในเครื่องไม่ได้ ยังมีในไฟล์ค่า */ } };

    /* hour: null = มืดสว่างตามแอป */
    const sky = () => mine.sky || { hour: null, weather: 'clear' }, tabs = () => [...(TIMES.length ? [{ key: 'sky', name: 'เวลาและอากาศ' }] : []), ...CAT];
    /* เลือกเวลาในห้องไว้แล้ว ให้ห้องสว่างตามเวลานั้น ไม่ใช่ตามแอป */
    const dark = night => sky().hour === null && night ? 1 : 0;
    /* ต่อกับจิบิ: เรียกก่อน mount ครั้งแรก */
    function wake(c, m) {
      CAT = m.ROOM_CATALOG || []; COL = m.ROOM_COLORS || {}; BASE = clean(m.DEFAULT_ROOM); delete BASE.pos; pet = c; TIMES = m.TIMES || []; WEATHERS = m.WEATHERS || []; if (c.setSky) c.setSky(sky()); c.roomCfg = { ...c.roomCfg, ...clean(want()) }; delete c.roomCfg.sky;
      c.onPick = k => { if (on() && CAT.some(s => s.key === k) && k !== slot) { slot = k; paint(); show(); } };
      c.onArrange = r => { prev = { ...mine }; mine = { ...mine, pos: clean(r).pos }; keep(); paint(); };
    }
    /* ทำทีละรอบ กดรัวๆ จึงได้ของชิ้นล่าสุดเสมอ */
    function apply() {
      return going ||= (async () => {
        try { await x.painted(); for (let i = 0, last = ''; i < 30; i++) { if (pet.setSky && !same(pet.skySet, sky())) { pet.setSky(sky()); pet.dark = dark(x.night()); } const d = diff(pet.roomSet, want()), k = JSON.stringify(d); if (k === '{}' || k === last) break; last = k; await pet.setRoom(d); await x.painted(); } }
        catch (e) { x.fail(e, 'จัดห้องไม่สำเร็จ: '); }
        finally { going = null; hot = ''; const p = $('#petdress'); if (p) p.classList.remove('work'); if (on()) x.$$('#room .busy').forEach(b => b.classList.remove('busy')); }
      })();
    }
    function save() { if (!timer) return; clearTimeout(timer); timer = 0; if (x.can()) { const v = mine; x.write(c => { c.room = v; }); } }
    function keep() { local(); clearTimeout(timer); timer = setTimeout(save, 900); }
    function put(o, whole) { if (!pet) return; prev = whole ? { ...mine } : null; mine = whole ? clean(o) : { ...mine, ...clean(o) }; keep(); paint(); const p = $('#petdress'); if (p) p.classList.add('work'); apply(); }
    /** ไฟล์ค่าเปลี่ยน เช่นจัดห้องจากอีกเครื่อง */
    function sync() { const r = x.data(); if (timer || !r || !r.room) return; const n = clean(r.room); if (same(n, mine)) return; mine = n; prev = null; local(); if (pet) apply(); if (on()) paint(); }

    const pr = v => ` aria-pressed="${v}"`, cur = k => want()[k];
    function body() {
      if (slot === 'sky') { const o = sky(), g = (h, k, a, v) => `<h3>${h}</h3><div class="chips">${a.map(i => `<button class="chip" data-act="roomsky" data-k="${k}" data-c="${i.id}"${pr(v(i))}>${esc(i.name)}</button>`).join('')}</div>`;
        return g('เวลา', 'hour', [{ id: 'app', name: 'ตามแอป', hour: null }, ...TIMES], i => i.hour === o.hour) + g('อากาศ', 'weather', WEATHERS, i => i.id === o.weather); }
      const s = CAT.find(c => c.key === slot) || CAT[0]; if (!s) return ''; const c = s.color && cur(s.key) !== 'none' && COL[s.color];
      return `<div class="pieces">${s.items.map(i => `<button data-act="roomset" data-k="${s.key}" data-c="${esc(i.id)}" class="${hot === s.key + i.id ? 'busy' : ''}"${pr(cur(s.key) === i.id)}>${/^(none|auto)$/.test(i.id) ? '' : `<img src="thumbs/room-${esc(s.key)}-${esc(i.id)}.webp" alt="">`}<span>${i.id === 'none' ? 'ไม่วาง' : esc(i.name)}</span></button>`).join('')}</div>`
        + (c ? `<div class="dots"><b>สี</b><div>${c.map((v, i) => `<button class="dot2${hot === s.color + v ? ' busy' : ''}" style="--c:${v}" data-act="roomset" data-k="${s.color}" data-c="${v}" aria-label="สี${esc(s.name)}ที่ ${i + 1}"${pr(cur(s.color) === v)}></button>`).join('')}</div></div>` : '');
    }
    const foot = () => `<button class="btn q" data-act="roomany">${ic('dice')}สุ่มห้อง</button>${prev ? `<button class="btn q" data-act="roomback">${ic('back')}ย้อนกลับ</button>` : ''}${Object.keys(mine.pos || {}).length ? '<button class="btn q" data-act="roompos">วางของที่เดิม</button>' : ''}<button class="btn q" data-act="roomno">ห้องเริ่มต้น</button>`;
    const html = () => `<p class="mute sm roomtip">แตะของในห้องเพื่อเลือก ลากเพื่อย้ายที่</p><div class="slots roomslots">${tabs().map(s => `<button class="chip" data-act="roomslot" data-t="${s.key}"${pr(s.key === slot)}>${esc(s.name)}</button>`).join('')}</div><div id="room" class="czp">${body()}</div><div class="row wrap" id="roomft">${foot()}</div>`;
    /* วาดเฉพาะส่วนที่เปลี่ยน และคืนโฟกัสให้ปุ่มเดิม */
    function paint() {
      if (!on() || !$('#room')) return; const f = document.activeElement, d = f && f.closest('#room,#roomft') && { ...f.dataset };
      $('#room').innerHTML = body(); $('#roomft').innerHTML = foot(); x.$$('.roomslots .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === slot));
      if (d) { const b = x.$$('#room button,#roomft button').find(b => b.dataset.act === d.act && b.dataset.c === d.c && b.dataset.k === d.k) || $('#roomft button'); b.focus({ preventScroll: true }); }
    }
    const show = () => { const b = $('.roomslots [aria-pressed=true]'); if (b) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: x.calm() ? 'auto' : 'smooth' }); };
    const any = a => a[Math.random() * a.length | 0];
    const acts = {
      roomslot: b => { slot = b.dataset.t; paint(); show(); },
      roomset: b => { const { k, c } = b.dataset; if (cur(k) === c) return; hot = k + c; put({ [k]: c }); },
      roomsky: b => { const { k, c } = b.dataset; put({ sky: { ...sky(), [k]: k === 'hour' ? (TIMES.find(t => t.id === c) || { hour: null }).hour : c } }); },
      roomany: () => { const o = { pos: mine.pos || {}, sky: sky() }; CAT.forEach(s => { if (s.key === 'season') { o.season = cur('season'); return; } const own = { pet: 'cat', dog: 'dog', bird: 'bird' }[s.key]; if (own && pet.pets && !pet.pets[own]) { o[s.key] = cur(s.key); return; } /* ไม่ได้เลี้ยงตัวไหน ไม่สุ่มมุมของตัวนั้น */ o[s.key] = any(s.items).id; if (s.color) o[s.color] = any(COL[s.color]); }); put(o, true); },
      roomno: () => put({}, true), roompos: () => put({ ...mine, pos: {} }, true), roomback: () => { if (prev) { put(prev, true); prev = null; paint(); } }
    };
    return { wake, sync, dark, save, html, acts, get dirty() { return !!timer; } };
  }
  return { clean, diff, createRoom };
})();
if (typeof module !== 'undefined') module.exports = DeskRoom;
