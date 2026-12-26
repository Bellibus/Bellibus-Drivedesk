/* การเคลื่อนไหวของแอป: เปลี่ยนหน้า สลับแถบ กล่องสลับเนื้อหา และของที่โผล่หรือหาย
   กติกาเดียว: เฟรมแรกหลังกดต้องเหมือนภาพก่อนกด แล้วค่อยขยับ ห้ามมีชิ้นไหนหายหรือโดดทันที
   หน้าเก่าไม่ถูกคัดลอก แต่ใช้ตัวเดิมเลื่อนออก แล้วสร้างกล่องใหม่มาเป็น #main จึงไม่ต้องวาดของเดิมซ้ำและตำแหน่งเลื่อนไม่เพี้ยน
   เครื่องที่เปิด "ลดการเคลื่อนไหว" ได้แบบจางเข้าออกอย่างเดียว ไม่มีการเลื่อน */
(root => {
const EASE = 'cubic-bezier(.32,.72,0,1)', SOFT = 'cubic-bezier(.4,0,.6,1)';
const PROPS = 'color,font,letter-spacing,text-align,white-space,text-overflow,overflow,display,position,inset,flex,gap,align-items,align-content,justify-content,justify-items,grid-template-columns,box-sizing,width,height,padding,margin,background-color,background-image,border-radius,box-shadow,opacity,fill,stroke,stroke-width,stroke-linecap,stroke-linejoin'.split(',');

function createMotion({ $, calm, spring }) {
  const none = { finished: Promise.resolve(), cancel() {} };
  const an = (el, k, ms = 520, o) => {
    if (!calm.matches) return el.animate(k, { duration: ms, easing: spring, ...o });
    if (!k.every(f => f.opacity != null) || k.every(f => +f.opacity === +k[0].opacity)) return none;
    return el.animate(k.map(f => ({ opacity: f.opacity })), { duration: Math.min(ms, 220), easing: 'linear', fill: o && o.fill || 'none' });
  };
  const drop = (a, el) => a.finished.then(() => el.remove(), () => el.remove());
  /* เอา id ออกจากของที่กำลังจะไป โค้ดจะได้ไม่หยิบผิดตัว · หน้าตาที่ผูกกับ id ตามไปทางคลาส was-<id> (motion.css) */
  const strip = r => { r.inert = true; for (const e of [r, ...r.querySelectorAll('[id]')]) if (e.id && !e.closest('defs')) { e.classList.add('was-' + e.id); e.removeAttribute('id'); } };

  /* สำเนาชิ้นเล็กๆ บนแถบบน ไว้จางออกหลังของจริงเปลี่ยนไปแล้ว */
  function copy(el) {
    const host = el.offsetParent; if (!host) return null; const a = el.getBoundingClientRect(), b = host.getBoundingClientRect(), c = el.cloneNode(true), src = [el, ...el.querySelectorAll('*')], out = [c, ...c.querySelectorAll('*')], x = el.scrollLeft;
    src.forEach((s, i) => { const cs = getComputedStyle(s), t = out[i]; t.removeAttribute('id'); [...t.attributes].forEach(q => /^(data-|aria-|class$)/.test(q.name) && t.removeAttribute(q.name)); PROPS.forEach(p => t.style.setProperty(p, cs.getPropertyValue(p))); });
    Object.assign(c.style, { position: 'absolute', inset: 'auto', gridArea: 'auto', placeSelf: 'start', margin: 0, left: a.left - b.left + 'px', top: a.top - b.top + 'px', width: a.width + 'px', height: a.height + 'px', pointerEvents: 'none' }); c.className = 'bygone'; c.inert = true; c.setAttribute('aria-hidden', 'true');
    return () => { host.append(c); c.scrollLeft = x; drop(an(c, [{ opacity: 1 }, { opacity: 0 }], 170, { easing: SOFT, fill: 'forwards' }), c); };
  }
  const enter = (el, k = {}, ms = 420, delay = 60) => { an(el, [{ opacity: 0 }, { opacity: 1 }], 240, { easing: SOFT, delay, fill: 'backwards' }); if (k.transform) an(el, [k, { transform: 'none' }], ms, { easing: EASE }); };

  /* ---------- เปลี่ยนหน้า ----------
     in/out = เข้าออกโฟลเดอร์ · down/up = สลับเมนู · next/prev = สลับแถบ · fade = ที่เดิมแต่เนื้อหาใหม่
     เรียกก่อนวาดหน้าใหม่ ได้ฟังก์ชันที่ต้องเรียกหลังวาดเสร็จ */
  let turnNo = 0, moving = false;
  function turn(dir, { from = 0, pet, done }) {
    const old = $('#main'), cs = getComputedStyle(old), at = { transform: from ? `translate3d(${from}px,0,0)` : cs.transform, opacity: cs.opacity }, y = old.scrollTop, me = ++turnNo;
    const main = old.cloneNode(false); main.removeAttribute('style'); old.style.paddingTop = cs.paddingTop;
    if (pet && old.contains(pet.canvas)) { const c = pet.canvas, s = c.cloneNode(false); pet.draw(); s.width = c.width; s.height = c.height; s.getContext('2d').drawImage(c, 0, 0); c.replaceWith(s); }   // จิบิมีตัวเดียว หน้าเก่าใช้ภาพนิ่งของเฟรมล่าสุด
    strip(old); old.classList.add('ghost', 'main'); old.before(main); old.scrollTop = y; moving = true;
    const top = $('#top'), h0 = top.offsetHeight, title = $('#title').textContent + $('#sub').textContent, tabs = $('#tabs').dataset.k || '', seen = q => { const e = $(q); return !!e && e.offsetWidth > 0; }, was = { search: seen('#search'), find: seen('#top .find') };
    const gone = { h1: copy(top.querySelector('h1:not(.bygone)')), tabs: tabs && copy($('#tabs')), search: was.search && copy($('#search')) };
    return () => {
      const w = main.clientWidth, [ax, ay, bx, by] = { in: [w * .34, 0, w * -.16, 0], out: [w * -.16, 0, from ? w : w * .34, 0], down: [0, 38, 0, -22], up: [0, -38, 0, 22], next: [64, 0, -44, 0], prev: [-64, 0, 44, 0] }[dir] || [0, 0, 0, 0], ms = 460;
      old.style.zIndex = dir === 'out' ? 3 : 1; main.style.zIndex = dir === 'in' ? 3 : 1;
      const come = an(main, [{ opacity: 0 }, { opacity: 1 }], 260, { easing: SOFT, delay: 50, fill: 'backwards' });
      const run = ax || ay ? an(main, [{ transform: `translate3d(${ax}px,${ay}px,0)` }, { transform: 'none' }], ms, { easing: EASE }) : come;
      if (bx || by || at.transform !== 'none') an(old, [{ transform: at.transform }, { transform: `translate3d(${bx}px,${by}px,0)` }], ms, { easing: EASE, fill: 'forwards' });
      drop(an(old, [{ opacity: at.opacity }, { opacity: 0 }], from ? 260 : 190, { easing: SOFT, fill: 'forwards' }), old);
      const end = () => { if (me !== turnNo) return; moving = false; main.style.zIndex = ''; done && done(); }; (run === none ? come : run).finished.then(end, end);
      /* แถบบน: เฉพาะชิ้นที่ต่างจากเดิม */
      if (title !== $('#title').textContent + $('#sub').textContent && gone.h1) { gone.h1(); enter(top.querySelector('h1:not(.bygone)')); }
      if (tabs !== ($('#tabs').dataset.k || '')) { if (gone.tabs) gone.tabs(); if ($('#tabs').dataset.k) enter($('#tabs')); }
      if (was.search !== seen('#search')) { if (was.search) gone.search && gone.search(); else enter($('#search'), { transform: 'translateY(-10px)' }); } if (!was.find && seen('#top .find')) enter($('#top .find'));
      const h1 = top.offsetHeight; if (h1 !== h0) { const b = document.createElement('i'); b.className = 'topbg'; b.style.height = h0 + 'px'; top.prepend(b); drop(an(b, h1 < h0 ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1 }, { opacity: 1, offset: .99 }, { opacity: .9 }], 240, { easing: 'linear' }), b); if (h1 > h0) top.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 230, easing: SOFT, pseudoElement: '::before' }); }
    };
  }

  /* ---------- รายการในหน้าเดิม: ที่ยังอยู่เลื่อนไปที่ใหม่ ที่เพิ่งมาค่อยๆ ขึ้น ---------- */
  function rows() { const n = {}, all = new Map(); for (const e of $('#main').querySelectorAll('.it[data-id]')) { const k = e.dataset.id + ':' + (n[e.dataset.id] = (n[e.dataset.id] || 0) + 1); all.set(k, e); } return all; }   // ไฟล์เดียวอยู่ได้หลายที่ในหน้าเดียว (ล่าสุด + ติดดาว) จึงนับลำดับด้วย
  const near = r => r.bottom > -240 && r.top < innerHeight + 240;
  const spots = () => { const m = new Map(); for (const [k, e] of rows()) { const r = e.getBoundingClientRect(); m.set(k, near(r) ? r : null); } return { m, wait: !!$('#main .load') }; };
  function settle({ m, wait }) {
    if (wait && !$('#main .load')) { an($('#main'), [{ opacity: .15 }, { opacity: 1 }], 280, { easing: SOFT }); return; }
    const jobs = [], main = $('#main'); main.classList.add('measure'); for (const [k, e] of rows()) { const b = e.getBoundingClientRect(); if (!near(b)) continue; const a = m.get(k); if (!m.has(k)) jobs.push([e, 0]); else if (a && (Math.abs(a.top - b.top) > 1 || Math.abs(a.left - b.left) > 1)) jobs.push([e, a, b]); } main.classList.remove('measure');
    jobs.forEach(([e, a, b]) => a ? an(e, [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], 420, { easing: EASE }) : an(e, [{ opacity: 0 }, { opacity: 1 }], 260, { easing: SOFT }));
  }

  /* ---------- แถบด้านบน: แคปซูลสีน้ำเงินเลื่อนไปหาแถบที่เลือก ---------- */
  function capsule(slideIt) {
    const box = $('#tabs'), b = box.querySelector('[aria-pressed=true]'), p = box.querySelector('.tp'); if (!p) return; p.hidden = !b; if (!b) return;
    const x = b.offsetLeft, w = b.offsetWidth, ox = +p.dataset.x, ow = +p.dataset.w; if (x === ox && w === ow) return; Object.assign(p.dataset, { x, w }); p.style.transform = `translateX(${x}px)`; p.style.width = w + 'px';
    if (slideIt && ow) { an(p, [{ transform: `translateX(${ox}px)`, width: ow + 'px' }, { transform: `translateX(${x}px)`, width: w + 'px' }], 420, { easing: EASE }); if (x < box.scrollLeft + 24 || x + w > box.scrollLeft + box.clientWidth - 24) box.scrollTo({ left: x - (box.clientWidth - w) / 2, behavior: calm.matches ? 'auto' : 'smooth' }); }
  }

  /* ---------- กล่อง: สลับเนื้อหาข้างในแบบซ้อนจาง และความสูงค่อยๆ ยืดหด ---------- */
  function sheet(d, busy) {
    let h = 0, vh = 0, run = null;
    const fit = () => { if (!d.open || busy()) { h = 0; return; } if (run) return; const to = d.offsetHeight, a = h, same = vh === innerHeight; h = to; vh = innerHeight; if (!a || !same || calm.matches || Math.abs(to - a) < 6) return; run = an(d, [{ height: a + 'px' }, { height: to + 'px' }], 320, { easing: EASE }); const end = () => { run = null; fit(); }; run.finished.then(end, end); };
    new MutationObserver(fit).observe(d, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'open'] });
    return {
      reset() { h = 0; },
      swap(set) {   // set() เปลี่ยนเนื้อในกล่องทั้งหมด
        d.querySelectorAll('.db.bygone').forEach(e => e.remove()); const o = d.querySelector('.db'), t = d.querySelector('#dt').textContent, s = o && { left: o.offsetLeft + 'px', top: o.offsetTop + 'px', width: o.offsetWidth + 'px', height: o.offsetHeight + 'px' }, y = o && o.scrollTop, name = copy(d.querySelector('#dt')); set();
        if (o) { strip(o); o.classList.add('bygone'); Object.assign(o.style, s, { position: 'absolute', margin: 0, pointerEvents: 'none' }); d.append(o); o.scrollTop = y; drop(an(o, [{ opacity: 1 }, { opacity: 0 }], 150, { easing: SOFT, fill: 'forwards' }), o); }
        enter(d.querySelector('.db'), { transform: 'translateY(10px)' }, 340); if (d.querySelector('.df')) enter(d.querySelector('.df')); if (d.querySelector('#dt').textContent !== t) { if (name) name(); enter(d.querySelector('#dt')); }
      }
    };
  }

  /* เปลี่ยนสีทั้งจอ: ให้เบราว์เซอร์ถ่ายภาพเดิมแล้วละลายไปภาพใหม่ · ทำไม่ได้ก็เปลี่ยนเลย */
  const melt = fn => { if (!document.startViewTransition || document.hidden) return fn(); const t = document.startViewTransition(fn); t.ready.catch(() => {}); t.finished.catch(e => console.error(e)); };
  return { an, strip, drop, enter, turn, spots, settle, capsule, sheet, melt, EASE, SOFT, get moving() { return moving; } };
}
root.DeskMotion = { createMotion };
})(window);
