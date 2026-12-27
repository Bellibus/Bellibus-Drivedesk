/* news.js — ห้องของจิบิบอกสภาพไฟล์จริง: กล่องพัสดุ = ของใหม่รอย้าย · ถุงมีกลิ่น = ไฟล์บูดที่คัดมาให้วันละไม่เกิน 5 ไฟล์ · จิบิพูดทีละเรื่อง
   ใช้ข้อมูลที่แอปมีอยู่แล้ว ไม่ย้ายและไม่ลบอะไรเอง
   ค่าที่จำอยู่ใน cfg.news: off = ปิด · bag = { d, ids } ถุงของวันนั้น · hush = เรื่องที่กด "ไว้ก่อน" เงียบถึงเมื่อไร · said = พูดเรื่องไหนไปแล้ววันไหน กี่ชิ้น · did = จัดไปกี่รายการวันนี้ */
(function (root) {
const DAY = 864e5, BAG = 5, DUPMB = 100, CALM = { new: 0, due: 0, rot: 7, dup: 7 };
const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, num = n => n.toLocaleString('th-TH');
const dayOf = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const view = c => { const n = obj(c && c.news), b = obj(n.bag); return { off: !!n.off, bag: { d: b.d || '', ids: Array.isArray(b.ids) ? b.ids : [] }, hush: obj(n.hush), said: obj(n.said), did: obj(n.did) }; };
/** เที่ยงคืนถัดไป แล้วบวกวันที่เหลือ   d = 0 คือถึงพรุ่งนี้ */
const until = (k, now) => { const t = new Date(now); t.setHours(24, 0, 0, 0); return t.getTime() + (CALM[k] ? (CALM[k] - 1) * DAY : 0); };

/** คำสั่งที่แก้ค่า รันซ้ำกับฉบับล่าสุดจาก Drive ได้ จึงรับเวลาจากข้างนอก */
const own = c => c.news = obj(c.news), Ops = {
  bag(c, d, ids) { const n = own(c); if (obj(n.bag).d !== d) n.bag = { d, ids }; },
  later(c, k, at) { const n = own(c); (n.hush = obj(n.hush))[k] = at; },
  said(c, k, d, q) { const n = own(c), s = n.said = obj(n.said); s[k] = { d, n: q }; },
  did(c, d, q) { const n = own(c), o = obj(n.did); n.did = { d, n: Math.max(0, (o.d === d ? +o.n || 0 : 0) + q) }; },
  off(c, v) { own(c).off = v; }
};
/** ของในห้องตอนนี้   f = { fresh, known, due, stale: [id เรียงจากน่าทิ้งสุด], dup: { n, mb } } */
function scene(f, c, now) {
  const v = view(c), d = dayOf(now); if (v.off) return { parcel: 0, bag: [], pick: null };
  const quiet = v.hush.rot > now, ok = new Set(f.stale), pick = !quiet && v.bag.d !== d && f.stale.length ? f.stale.slice(0, BAG) : null;
  return { parcel: Math.min(3, f.fresh), bag: quiet ? [] : (pick || (v.bag.d === d ? v.bag.ids : [])).filter(i => ok.has(i)), pick };
}
/** เรื่องที่ควรพูดตอนนี้ หนึ่งเรื่องหรือ null · ด่วนสุดก่อน · เรื่องเดิมในวันเดียวกันพูดซ้ำเมื่อมีเพิ่มเท่านั้น */
function topic(f, bag, c, now) {
  const v = view(c), d = dayOf(now); if (v.off) return null;
  return [['due', f.due], ['new', f.fresh], ['rot', bag.length], ['dup', f.dup.mb >= DUPMB ? f.dup.n : 0]].map(([k, n]) => ({ k, n })).find(({ k, n }) => { const s = obj(v.said[k]); return n > 0 && !(v.hush[k] > now) && !(s.d === d && n <= s.n); }) || null;
}
/** บทพูด   x = { old: เกณฑ์บูดเป็นคำ เช่น "2 ปี", size } */
const LINE = {
  due: (f, n) => [`ภายในพรุ่งนี้แอปจะย้าย ${num(n)} ไฟล์ให้นะ\nอยากดูก่อนไหม`, 'ดูก่อน'],
  new: (f, n) => [`มีพัสดุมาส่ง ${num(n)} กล่อง\n${!f.known ? 'ยังไม่แน่ใจว่าควรอยู่ไหน ช่วยดูหน่อยนะ' : f.known < n ? `ฉันพอรู้ว่า ${num(f.known)} กล่องควรอยู่ไหน` : n > 1 ? 'ฉันพอรู้ว่าทุกกล่องควรอยู่ไหน' : 'ฉันพอรู้ว่าควรอยู่ไหน'}`, 'ไปแกะกล่อง'],
  rot: (f, n, x) => [`ได้กลิ่นไหม มีไฟล์ไม่ได้แตะมา ${x.old}กว่า\nคัดมาให้ ${num(n)} ไฟล์`, 'เปิดถุงดู'],
  dup: (f, n, x) => [`เจอไฟล์ซ้ำ ${num(n)} ชุด\nลบแล้วได้ที่คืน ${x.size(f.dup.mb)}`, 'ไปดูไฟล์ซ้ำ']
};
const cheer = (n, clear) => `${clear ? 'โล่งเลย' : 'เก่งมาก'} วันนี้เราจัดไป ${num(n)} รายการ`;
const POSE = { due: 'wave', new: 'wave', rot: 'shy', dup: 'think' }, GO = { due: 'inbox', new: 'inbox', rot: 'bag', dup: 'dup' };

/** หน้าจอ   h = ตัวช่วยจาก app.js: $, esc, an, cfg(), off(), facts(), old(), size, pet(), stage(), calm(), free() = ว่างให้พูดได้, home(), hide() = ไม่ให้มีของในห้อง, open(ที่ไป), sound(ชื่อเสียง), save(fn, ข้อความ), quiet(fn) */
function createNews(h) {
  let cur = null, el = null, raf = 0, wait = 0, look = 0, spoke = false, done = 0, had = false, bag = [], at = [0, 0], left = 0, placed = false;
  const now = () => Date.now(), stage = () => h.home() && h.stage(), can = () => !h.off() && !!h.cfg();
  const drop = () => { cancelAnimationFrame(raf); raf = 0; if (el) el.remove(); el = null; const r = h.$('.room.talking'); if (r) r.classList.remove('talking'); };
  function end() { if (!cur) return; clearTimeout(cur.t); cur = null; const p = h.pet(), e = el; el = null; cancelAnimationFrame(raf); raf = 0; if (p && p.hushTalk) p.hushTalk(); const r = h.$('.room.talking'); if (r) r.classList.remove('talking'); if (!e) return; if (h.calm() || !e.isConnected) return e.remove(); h.an(e, [{ opacity: 1 }, { opacity: 0 }], 160, { easing: 'ease-in', fill: 'forwards' }).finished.then(() => e.remove(), () => e.remove()); }
  /* กล่องคำพูดตามหัวจิบิ ไม่ล้นห้อง และไม่บังปุ่มทางขวา · ขยับเฉพาะ transform */
  function follow() {
    raf = 0; const p = h.pet(), s = stage(); if (!cur || !el || !p || !s) return; if (p.canvas.parentElement !== s) return end();
    const q = p.headScreen(), W = s.clientWidth, w = el.offsetWidth, x = Math.max(14, Math.min(W - w - 72, q.x - w / 2)), y = Math.max(10, q.y - 12 - el.offsetHeight);
    if (Math.abs(x - at[0]) + Math.abs(y - at[1]) > .6) { at = [x, y]; el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; el.style.setProperty('--tip', Math.max(22, Math.min(w - 22, q.x - x)).toFixed(1) + 'px'); }
    raf = requestAnimationFrame(follow);
  }
  function show(pop) {
    drop(); const s = stage(); if (!cur || !s) return; el = document.createElement('div'); el.className = 'bubble'; el.setAttribute('role', 'status');
    el.innerHTML = `<div class="bub"><p>${h.esc(cur.text)}</p>${cur.go ? `<div class="bbs"><button class="btn" data-act="newsgo">${cur.btn}</button><button class="btn q" data-act="newslater">ไว้ก่อน</button></div>` : ''}</div>`;
    s.parentElement.append(el); s.parentElement.classList.add('talking'); at = [-99, -99]; follow(); if (pop && !h.calm()) h.an(el.firstChild, [{ transform: 'scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420);
  }
  function say(o) { const p = h.pet(); end(); cur = o; p.talk(o.pose); show(true); h.sound(o.go ? 'chibi' : 'star'); cur.t = setTimeout(end, o.go ? 16000 : 6000); }
  /* จิบิว่างไหม: หลับ ถูกอุ้ม หรือกำลังตก = ยังไม่พูด */
  const ready = () => { const p = h.pet(), s = stage(); return !!(p && p.talk && p.ready && placed && s && p.canvas.parentElement === s && !p.held && !p.falling && p.state !== 'sleep' && !document.hidden && h.free()); };
  function talk() {   // คืน true = ยังไม่ว่าง ลองใหม่ภายหลัง
    if (cur || !can() || spoke && !done) return false; if (!ready()) return true; const c = h.cfg(), v = view(c), t = now(), f = h.facts(), clear = !f.fresh && !bag.length;
    if (v.off) return false; if (done >= 3 || done > 0 && clear && had) { const n = v.did.d === dayOf(t) ? +v.did.n || 0 : done; done = 0; had = false; spoke = true; say({ text: cheer(n, clear), pose: 'cheer' }); return false; }
    if (clear) done = 0; if (spoke) return false; const k = topic(f, bag, c, t); if (!k) return false; spoke = true; const [text, btn] = LINE[k.k](f, k.n, { old: h.old(), size: h.size });
    say({ ...k, text, btn, go: GO[k.k], pose: POSE[k.k] }); h.quiet(x => Ops.said(x, k.k, dayOf(t), k.n)); return false;
  }
  /* ของในห้องตรงกับไฟล์เสมอ */
  function place() {
    const p = h.pet(); if (!can()) { bag = []; if (p && p.setNews) p.setNews({ parcel: 0, bag: 0 }); return; }
    const t = now(), s = scene(h.facts(), h.cfg(), t); bag = s.bag; if (s.parcel || bag.length) had = true; if (s.pick) h.quiet(c => Ops.bag(c, dayOf(t), s.pick));
    if (p && p.setNews) { p.onNews = tap; p.setNews(h.hide() ? { parcel: 0, bag: 0 } : { parcel: s.parcel, bag: s.bag.length ? 1 : 0 }).then(() => { placed = true; }).catch(e => console.warn('วางของในห้องไม่ได้', e)); p.canvas.dataset.news = h.hide() ? '0,0' : `${s.parcel},${s.bag.length}`; }
  }
  /* จิบิบอกว่าถูกแตะตั้งแต่ยกนิ้ว แต่เบราว์เซอร์ยังส่ง click ตามมา ถ้าเปลี่ยนหน้าทันที click นั้นจะไปโดนไฟล์ในหน้าใหม่ จึงรอให้ click ผ่านไปก่อน */
  function tap(k) {
    if (!h.home() || !can()) return; const cv = h.pet().canvas; let t = 0; const open = () => { clearTimeout(t); cv.removeEventListener('click', open); if (!h.home()) return; end(); h.open(k === 'bag' ? 'bag' : 'inbox'); };
    cv.addEventListener('click', open); t = setTimeout(open, 400);
  }
  const check = () => { clearTimeout(wait); wait = setTimeout(() => { let more = false; try { more = talk(); } catch (e) { console.warn('จิบิพูดไม่ได้', e); } if (more && h.home()) check(); }, 1800); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) left = now(); else { if (left && now() - left > 3 * 36e5) spoke = false; moved(); } });
  /** เรียกหลังวาดหน้าจอทุกครั้ง: หน้าใหม่ไม่มีกล่องคำพูดเดิมแล้ว จึงใส่คืน */
  function moved() {
    if (cur) h.home() && h.stage() ? show(false) : end(); clearTimeout(look); look = setTimeout(() => { if (!h.synced()) return; try { place(); } catch (e) { console.warn('ดูสภาพไฟล์ให้ห้องไม่ได้', e); } if (h.home()) check(); }, 250);
  }
  return {
    moved, end, get bag() { return bag; }, get talking() { return cur; },
    /** จัดไป n รายการ (ติดลบเมื่อย้อนกลับ)   คืนคำสั่งให้บันทึกพร้อมประวัติ */
    did(n) { done = Math.max(0, done + n); const d = dayOf(now()); return c => Ops.did(c, d, n); },
    settings: () => { const on = !view(h.cfg()).off; return `<h3>ห้องของจิบิ</h3><button class="tog" role="switch" aria-checked="${on}" data-act="newsoff"${h.off() ? ' disabled' : ''}>จิบิบอกเรื่องไฟล์ในห้อง<i></i></button><p class="mute sm">มีกล่องพัสดุเมื่อมีไฟล์ใหม่ และถุงไฟล์บูดวันละไม่เกิน ${BAG} ไฟล์ เปิดแอปครั้งหนึ่งพูดเรื่องเดียว</p>`; },
    acts: {
      newsgo: () => { const g = cur && cur.go; end(); if (g) h.open(g); },
      newslater: () => { const k = cur && cur.k; end(); if (!k || !can()) return; const u = until(k, now()); h.quiet(c => Ops.later(c, k, u)); h.toast(CALM[k] ? 'ได้เลย อีก 7 วันค่อยมาบอกใหม่' : 'ได้เลย พรุ่งนี้ค่อยว่ากัน'); place(); },
      newsoff: () => { const v = !view(h.cfg()).off; end(); return h.save(c => Ops.off(c, v), v ? 'ปิดแล้ว ห้องจะไม่บอกเรื่องไฟล์' : 'เปิดแล้ว จิบิจะบอกเมื่อเจออะไร'); }
    }
  };
}
const X = { view, scene, topic, LINE, cheer, until, dayOf, Ops, BAG, createNews };
if (typeof module !== 'undefined') module.exports = X; else root.DeskNews = X;
})(typeof window === 'undefined' ? globalThis : window);
