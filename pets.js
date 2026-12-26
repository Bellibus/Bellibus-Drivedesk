/* สัตว์เลี้ยงของจิบิ: เลือกว่าเลี้ยงตัวไหน สายพันธุ์อะไร และตั้งชื่อ  รายการมาจาก PETS ใน chibi.js เพิ่มสายพันธุ์ที่นั่นแล้วหน้านี้ตามเอง
   ค่าที่เลือกเก็บใน cfg.pets (ไฟล์ค่าของแอปใน Drive) ชื่ออยู่ใน cfg.names · โมเดลหมากับนกโหลดเมื่อเลี้ยงเท่านั้น */
const DeskPets = (() => {
  const WORD = { cat: 'แมว', dog: 'หมา', bird: 'นก' };
  const PLAY = { cat: [['petcat:cat', 'ลูบแมว'], ['playcat:cat', 'เล่นกับแมว'], ['chase:cat', 'วิ่งไล่แมว'], ['nap:cat', 'นอนกับแมว'], ['feed:cat', 'ให้ขนมแมว']], dog: [['petcat:dog', 'ลูบหมา'], ['fetch', 'โยนบอลให้หมา'], ['chase:dog', 'วิ่งไล่หมา'], ['nap:dog', 'นอนกับหมา'], ['feed:dog', 'ให้ขนมหมา'], ['bone', 'ให้กระดูกหมา']], bird: [['petcat:bird', 'ลูบนก'], ['ride', 'ให้นกมาเกาะหัว'], ['chirp', 'ชวนนกร้องเพลง'], ['chase:bird', 'วิ่งไล่นก'], ['nap:bird', 'นอนกับนก'], ['feed:bird', 'ให้ขนมนก']] };

  /* x: outfit = DeskOutfit · can() data() write(fn) บันทึก · names() ชื่อที่ตั้งไว้ · box() กล่องที่เปิดอยู่ · fail(e, คำนำ) */
  function createPets(x) {
    const { $, $$, esc } = x; let KINDS = [], BASE = { cat: 'white', dog: 'none', bird: 'none' }, pet = null, turn = 0, hot = '';
    const keep = x.outfit.createOutfit({ can: x.can, data: x.data, write: x.write, change: () => apply() }, 'bellibus-pets', 'pets');
    const want = () => ({ ...BASE, ...keep.now }), have = k => want()[k] !== 'none', on = () => { const p = x.box(); return !!p && p.dataset.m === 'pets'; };
    /** เปลี่ยนคำกลางเป็นชื่อที่ตั้งไว้ · (?!ั) กันคำว่า นอนกับ ที่มีตัว นก ซ่อนอยู่ */
    const call = t => t.replace(/แมว|หมา|นก(?!ั)/, m => x.names()[Object.keys(WORD).find(k => WORD[k] === m)]);
    /** ของเล่นเฉพาะตัวที่เลี้ยงอยู่ */
    const plays = () => Object.keys(PLAY).filter(have).flatMap(k => PLAY[k]);

    /* ต่อกับจิบิ: เรียกก่อนโหลดโมเดล */
    function wake(c, m) { if (!m.PETS) return; KINDS = m.PETS; BASE = { ...m.DEFAULT_PETS }; pet = c; c.setPets(want()).catch(() => { }); }
    /* กดรัวๆ ได้ตัวล่าสุด โหลดไม่ได้ = อยู่แบบเดิม */
    async function apply() {
      if (!pet) return; const me = ++turn, box = on() && $('#petdress'); if (on()) paint(); if (box) box.classList.add('work'); await x.painted(); if (me !== turn) return;
      try { await pet.setPets(want()); } catch (e) { if (me === turn) { keep.put({ ...keep.now, ...pet.petCfg }); x.fail(e, 'เปลี่ยนสัตว์เลี้ยงไม่สำเร็จ: '); } }
      if (me !== turn) return; hot = ''; if (box) box.classList.remove('work'); if (on()) paint();
    }
    const pr = v => ` aria-pressed="${v}"`;
    function body() {
      const N = x.names(), w = want(), off = x.can() ? '' : ' disabled', P = plays();
      const item = (k, i) => `<button data-act="petset" data-k="${k}" data-c="${esc(i.id)}" class="${hot === k + i.id ? 'busy' : ''}"${pr(w[k] === i.id)}>${i.id === 'none' ? '' : `<img src="thumbs/pet-${esc(k)}-${esc(i.id)}.webp" alt="">`}<span>${esc(i.name)}</span></button>`;
      const name = s => have(s.key) ? `<label>ชื่อ${s.name}<input class="in" data-pn="${s.key}" maxlength="24" autocomplete="off" placeholder="${s.name}" value="${N[s.key] === s.name ? '' : esc(N[s.key])}"${off}></label>` : '';
      return KINDS.map(s => `<h3>${s.name}</h3><div class="pieces">${[...s.items, { id: 'none', name: 'ไม่เลี้ยง' }].map(i => item(s.key, i)).join('')}</div>${name(s)}`).join('')
        + (P.length ? `<h3>เล่นด้วยกัน</h3><div class="chips">${P.map(a => `<button class="chip" data-act="play" data-p="${a[0]}">${esc(call(a[1]))}</button>`).join('')}</div>` : '');
    }
    const html = () => `<div id="pets" class="czp">${body()}</div>`;
    /* วาดเฉพาะเนื้อหา และคืนโฟกัสให้ปุ่มเดิม */
    function paint() {
      if (!on() || !$('#pets')) return; const f = document.activeElement, d = f && f.closest('#pets') && { ...f.dataset }; $('#pets').innerHTML = body();
      if (d) { const b = $$('#pets button,#pets input').find(b => ['act', 'k', 'c', 'pn', 'p'].every(q => b.dataset[q] === d[q])); if (b) b.focus({ preventScroll: true }); }
    }
    /* เปลี่ยนชื่อ: แก้เฉพาะตัวหนังสือ ปุ่มที่กำลังกดอยู่จึงไม่หาย */
    const renamed = () => { if (on()) $$('#pets [data-act=play]').forEach(b => { const a = plays().find(q => q[0] === b.dataset.p); if (a) b.textContent = call(a[1]); }); };
    const acts = { petset: b => { const { k, c } = b.dataset; if (!pet || want()[k] === c) return; hot = k + c; keep.put({ ...keep.now, [k]: c }); apply(); } };
    return { wake, plays, call, have, html, renamed, acts, sync: () => keep.sync(), save: () => keep.save(), word: k => WORD[k] };
  }
  return { createPets };
})();
