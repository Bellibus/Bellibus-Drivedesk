/* จิบิตอนรอ: คุ้ยกล่องตอนเปิดแอป (dig) โยนลงถังตอนลบ (toss) ใส่ลังตอนเก็บเข้าคลัง (stow)
   เล่นจากแผ่นภาพ 24 ช่อง ด้วย transform ล้วน จึงขึ้นทันทีก่อนโมเดล 3D โหลด และไม่กระตุกแม้หน้าจอกำลังคำนวณ
   เครื่องถ่ายแผ่นภาพจากจิบิตัวที่แต่งอยู่เก็บไว้เอง (Cache Storage) ถ่ายใหม่เมื่อเปลี่ยนชุด · ยังไม่เคยถ่าย = ใช้ชุดเริ่มต้นใน film/ */
(root => {
const VER = 2, NAMES = ['dig', 'toss', 'stow'], BOX = 'dd-film', MARK = 'bellibus-film', MS = { dig: 1800, toss: 1900, stow: 2100 };
const at = n => './film-own/' + n;
/** ลายเซ็นของตัวละคร: ชุดเหมือนกันได้ค่าเดียวกัน ไม่ขึ้นกับลำดับ และไม่นับหูฟังที่ใส่ให้เองตอนเปิดเพลง */
const sign = (o, phones) => JSON.stringify([VER, !!phones, ...Object.keys(o || {}).filter(k => k !== 'headphones').sort().map(k => [k, o[k]])]);

function createFilm(h) {   // h: $$, app(), pet(), phones(), calm(), idle(), an
  const own = {}, pic = {}, src = n => own[n] || `film/${n}.webp?v=${VER}`; let mark = ''; try { mark = localStorage.getItem(MARK) || ''; } catch (_) { /* จำไม่ได้ = ถ่ายใหม่รอบหน้า */ }
  const opened = (async () => {
    try {
      if (!mark) return; const c = await caches.open(BOX), r = await Promise.all(NAMES.map(n => c.match(at(n)))); if (r.some(x => !x)) { mark = ''; return; }
      const b = await Promise.all(r.map(x => x.blob())); NAMES.forEach((n, i) => { own[n] = URL.createObjectURL(b[i]); });
    } catch (_) { mark = ''; }
  })();
  /* โหลดและถอดภาพให้เสร็จก่อนโชว์ จะได้ไม่เห็นช่องว่างหรือภาพครึ่งเดียว */
  const ready = n => pic[n] ??= opened.then(async () => { const i = new Image(); i.src = src(n); await i.decode(); return i.src; }).catch(() => { delete pic[n]; return ''; });
  const fill = async e => { const u = await ready(e.dataset.film); if (!u || !e.isConnected || e.classList.contains('on')) return; const i = new Image(); i.alt = ''; i.src = u; try { await i.decode(); } catch (_) { return; } e.firstElementChild.replaceChildren(i); e.classList.add('on'); };
  const html = n => { queueMicrotask(() => h.$$(`.film[data-film=${n}]:not(.on)`).forEach(fill)); return `<div class="film" data-film="${n}" style="--t:${MS[n]}ms" aria-hidden="true"><b></b></div>`; };

  /* แผ่นเล็กกลางจอระหว่างรอผลจริงของ job: เล่นจนจบรอบแล้วค่อยหาย · ไม่สำเร็จ = หายทันที · แตะทะลุได้ */
  let last = 0;
  async function during(n, job) {
    const me = ++last; let over = false, good = false; const end = Promise.resolve(job).then(r => { over = true; good = !!(r && r.done && r.done.length); }, () => { over = true; });
    if (h.calm()) return; h.$$('.filmpop').forEach(e => e.remove());
    const u = await ready(n); if (!u || me !== last || (over && !good)) return;
    const d = document.createElement('div'); d.className = 'filmpop'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = html(n); h.app().append(d); const t0 = performance.now(); h.an(d, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420);
    await end; if (good) { const T = MS[n], g = performance.now() - t0; await new Promise(r => setTimeout(r, Math.max(1, Math.ceil(g / T)) * T - g)); }
    if (d.isConnected) { await h.an(d, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.8)', opacity: 0 }], 200, { easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}); d.remove(); }
  }

  /* ถ่ายใหม่เมื่อชุดเปลี่ยน: ทีละช่อง ห่างกัน เฉพาะตอนไม่ได้แตะจอ เปลี่ยนชุดกลางคันก็เลิกแล้วเริ่มใหม่ */
  let busy = false, touched = 0; for (const e of ['pointerdown', 'pointermove', 'wheel', 'scroll', 'keydown', 'touchmove']) addEventListener(e, () => { touched = performance.now(); }, { capture: true, passive: true });
  const now = () => { const p = h.pet(); return p && p.film && (!p.hairOn || p.hairOn.id === p.outfit.style) ? sign(p.outfit, h.phones()) : ''; };
  async function shoot() {
    const s = now(), p = h.pet(); if (busy || !s || s === mark || !p.warmed || !h.idle()) return; busy = true;
    try {
      const go = () => now() !== s ? 'stop' : !document.hidden && !(p.away && p.away(performance.now())) && h.idle() && performance.now() - touched > 700, out = [];
      for (const n of NAMES) { const c = await p.film(n, { gap: 130, phones: h.phones(), go }); if (!c) return; const b = await new Promise(r => c.toBlob(r, 'image/webp', .86)); c.width = 0; if (!b) return; out.push(b); }
      NAMES.forEach((n, i) => { const old = own[n]; own[n] = URL.createObjectURL(out[i]); delete pic[n]; if (old) setTimeout(() => URL.revokeObjectURL(old), 20000); }); mark = s;
      try { localStorage.removeItem(MARK); const c = await caches.open(BOX); await Promise.all(NAMES.map((n, i) => c.put(at(n), new Response(out[i])))); localStorage.setItem(MARK, s); } catch (e) { console.warn('เก็บภาพจิบิตอนรอไม่ได้ ใช้ได้เฉพาะรอบนี้', e); }
    } catch (e) { console.warn('ถ่ายภาพจิบิตอนรอไม่ได้ ใช้ภาพเดิม', e); mark = s; } finally { busy = false; }
  }
  ready('dig'); setInterval(shoot, 4000);
  return { html, during, warm: () => NAMES.forEach(ready), get own() { return !!mark && !!own.dig; } };
}
const X = { sign, createFilm };
if (typeof module !== 'undefined') module.exports = X; else root.DeskFilm = X;
})(typeof window === 'undefined' ? globalThis : window);
