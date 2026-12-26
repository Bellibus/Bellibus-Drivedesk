/* ชุดและตัวละครของจิบิ: เก็บใน cfg.outfit (ไฟล์ค่าของแอปใน Drive) ใช้ชุดเดียวกันทุกเครื่อง และจำสำเนาในเครื่องไว้ให้ขึ้นถูกตั้งแต่ก่อนล็อกอิน
   ชื่อจิบิ ชื่อสัตว์เลี้ยง และสีพื้นรูปโปรไฟล์อยู่ใน cfg.names · รูปโปรไฟล์ถ่ายจากจิบิในเครื่อง ไม่เก็บลง Drive */
const DeskOutfit = (() => {
  const OWN = 'bellibus-chibi-outfit', FACE = 'bellibus-face', HEX = /^#[0-9a-f]{6}$/i, TINT = /^(coat|pants|boots|hair|eyes|skin|accent2?|[a-z]+Color)$/;
  const BGS = ['#d6e9fe', '#ffe0e8', '#fff0c9', '#d9f2e3', '#e6defb', '#ffe3cf', '#e9ecf3', '#33415f'];
  /** ค่าจากไฟล์อาจเก่าหรือเสีย เก็บเฉพาะช่องที่หน้าตาถูกต้อง */
  function clean(o) {
    const r = {}; if (!o || typeof o !== 'object' || Array.isArray(o)) return r;
    for (const [k, v] of Object.entries(o)) if (/^[a-zA-Z][a-zA-Z0-9]{1,19}$/.test(k) && (typeof v === 'boolean' || typeof v === 'string' && (TINT.test(k) ? HEX : /^[a-z0-9]{1,20}$/).test(v))) r[k] = v;
    return r;
  }
  const text = v => typeof v === 'string' ? v.trim().slice(0, 24) : '';
  function names(o) { o = o && typeof o === 'object' ? o : {}; return { chibi: text(o.chibi) || 'จิบิ', cat: text(o.cat) || 'แมว', dog: text(o.dog) || 'หมา', bird: text(o.bird) || 'นก', bg: HEX.test(o.bg) ? o.bg : BGS[0] }; }
  const line = o => JSON.stringify(Object.entries(o).sort((a, b) => a[0] < b[0] ? -1 : 1)), same = (a, b) => line(a) === line(b);
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* จำในเครื่องไม่ได้ ยังมีใน Drive */ } };

  /* x: can() บันทึกได้ไหม · data() ไฟล์ค่า · write(fn) · change(ชุดใหม่, ชุดเดิมของเครื่องนี้หรือ null) เรียกเมื่อชุดมาจากเครื่องอื่น */
  function createOutfit(x, KEY = OWN, F = 'outfit') { // สัตว์เลี้ยงใช้ตัวนี้ด้วย ต่างที่ช่องเก็บ (pets.js)
    let mine = clean(read(KEY)), timer = 0, met = false; const local = () => keep(KEY, mine);
    function save() { if (!timer) return; clearTimeout(timer); timer = 0; if (x.can()) { const v = mine; x.write(c => { c[F] = v; }); } }
    function put(o) { mine = clean(o); local(); clearTimeout(timer); timer = setTimeout(save, 900); }
    function sync() {
      const c = x.data(); if (timer || !c) return;
      if (!c[F]) { if (x.can() && Object.keys(mine).length) { const v = mine; x.write(d => { d[F] ||= v; }); } met = true; return; }
      const n = clean(c[F]), old = mine, first = !met; met = true; if (same(n, old)) return; mine = n; local(); x.change({ ...n }, first && Object.keys(old).length ? old : null);
    }
    return { put, save, sync, get now() { return { ...mine }; } };
  }

  /* รูปโปรไฟล์: ถ่ายใหม่เมื่อชุดที่เห็นต่างจากรูปที่จำไว้ รอให้ใส่เสร็จและฮู้ดนิ่งก่อน */
  function createFace({ pet, wear, show }) {
    let had = read(FACE), timer = 0; if (!had || typeof had.u !== 'string' || !/^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(had.u)) had = null;
    const still = c => (!c.hairOn || c.hairOn.id === (wear().style || 'soft')) && !(c.wants && c.wants.size) && !c.want && (!c.outfit || !wear().top || c.outfit.top === wear().top) && !(c.pops && c.pops.length) && Math.abs(c.sp.hood - (c.hooded ? 1 : 0)) < .06;
    function take(left = 40) {
      clearTimeout(timer); timer = setTimeout(() => {
        const c = pet(), k = '2' + line(wear()); if (!c || !c.portrait || had && had.k === k) return; if (document.hidden || !still(c)) return left > 0 ? take(left - 1) : undefined;
        try { const on = c.outfit.headphones; c.outfit.headphones = !!wear().headphones; let v; try { v = c.portrait(192); } finally { c.outfit.headphones = on; } if (!v) return; had = { k, u: v.toDataURL('image/webp', .9) }; keep(FACE, had); show(); } catch (e) { console.warn('ถ่ายรูปโปรไฟล์ไม่ได้', e); }
      }, 700);
    }
    return { take, get url() { return had ? had.u : ''; } };
  }
  return { clean, names, same, BGS, createOutfit, createFace };
})();
if (typeof module !== 'undefined') module.exports = DeskOutfit;
