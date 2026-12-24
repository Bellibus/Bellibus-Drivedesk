/* sets.js — ชุดงาน: รวมไฟล์และโฟลเดอร์จากหลายที่ไว้หน้าเดียว
   เก็บเฉพาะรหัสไฟล์ใน cfg.sets (ไฟล์ค่าของแอปใน Drive) ไม่ย้าย ไม่คัดลอก ไม่แตะไฟล์จริง จึงใส่ของคนอื่นหรือของที่ล็อกไว้ได้
   cfg.update() รันฟังก์ชันเดิมซ้ำกับฉบับล่าสุด ทุกตัวในส่วนแรกจึงหาชุดจากรหัส และรันซ้ำได้ผลเท่าเดิม */
(function (root) {
const MAX = 500, NAME = 60;
const all = c => Array.isArray(c.sets) ? c.sets : (c.sets = []), one = (c, id) => all(c).find(s => s && s.id === id);
const name = n => String(n == null ? '' : n).trim().replace(/\s+/g, ' ').slice(0, NAME);
const Sets = {
  MAX, name,
  create(c, s) { if (!one(c, s.id)) all(c).push({ id: s.id, n: name(s.n), ic: s.ic, c: s.c, ids: [...new Set(s.ids || [])].slice(0, MAX) }); },
  edit(c, id, o) { const s = one(c, id); if (s) Object.assign(s, o); },
  /** คืนจำนวนที่ใส่ไม่ได้เพราะเต็ม */
  add(c, id, ids) { const s = one(c, id); if (!s) return 0; const now = new Set(s.ids || []); let over = 0; ids.forEach(i => { if (now.has(i)) return; now.size < MAX ? now.add(i) : over++; }); s.ids = [...now]; return over; },
  take(c, id, ids) { const s = one(c, id); if (s) s.ids = (s.ids || []).filter(i => !ids.includes(i)); },
  drop(c, id) { c.sets = all(c).filter(s => s && s.id !== id); },
  /** ค่าจากไฟล์ไปลงหน้าจอ: ไอคอนและสีที่ไม่รู้จักกลับเป็นค่าเริ่มต้น */
  view(c, icons) { return (c && Array.isArray(c.sets) ? c.sets : []).filter(s => s && /^[\w-]{1,40}$/.test(s.id)).map(s => ({ id: s.id, n: name(s.n) || 'ชุดงาน', ic: Object.hasOwn(icons, s.ic) ? s.ic : 'stack', c: /^#[0-9a-f]{6}$/i.test(s.c) ? s.c : '#4c8ff0', ids: Array.isArray(s.ids) ? s.ids.filter(i => typeof i === 'string') : [] })); }
};

/** หน้าจอของชุดงาน   h = ตัวช่วยจาก app.js */
function createSets(h) {
  const { $, esc, ic, S, by, dlg, empty, list, toast } = h; let pickQ = '';
  const sets = () => Sets.view(h.cfg(), h.icons), get = id => sets().find(s => s.id === id);
  const here = s => s.ids.map(by).filter(n => n && !n.ia), lost = s => s.ids.filter(i => { const n = by(i); return !n || n.ia; });
  const fi = s => `<span class="fi" style="--c:${s.c}">${ic(s.ic)}</span>`;
  const tile = s => { const a = here(s); return `<button class="setc" data-act="set1" data-set="${s.id}" style="--c:${s.c}"><span class="ico">${ic(s.ic)}</span><b>${esc(s.n)}</b><span class="mute sm">${a.length ? a.length + ' รายการ' : 'ยังว่าง'}</span></button>`; };
  const fresh = `<button class="setc new" data-act="setnew"><span class="ico">${ic('plus')}</span><b>สร้างชุดงาน</b><span class="mute sm">รวมไฟล์ไว้หน้าเดียว</span></button>`;
  const can = () => { if (!h.off()) return true; toast('ยังบันทึกไม่ได้ เพราะ' + h.off()); return false; };
  const looks = s => `<h3>สี</h3><div class="sws2">${h.colors.map((c, i) => `<button type="button" class="dot2" style="--c:${c}" data-act="setlook" data-k="c" data-i="${c}" aria-pressed="${s.c === c}" aria-label="สีที่ ${i + 1}"></button>`).join('')}</div><h3>ไอคอน</h3><div class="icons" style="--c:${s.c}">${['stack', ...h.pick].map(k => `<button type="button" data-act="setlook" data-k="ic" data-i="${k}" aria-pressed="${s.ic === k}" aria-label="ไอคอน ${k}">${ic(k)}</button>`).join('')}</div>`;
  let draft = null; // ชุดที่กำลังสร้างหรือแก้ ยังไม่บันทึกจนกว่าจะกดปุ่ม

  function form() {
    const y = $('#setf') ? $('#dlg .db').scrollTop : 0, first = !$('#setf');
    dlg(draft.id ? 'แก้ชุดงาน' : 'สร้างชุดงาน', `<div id="setf" class="czp"><div class="row foldhd">${fi(draft)}<label class="grow">ชื่อชุดงาน<input class="in" id="setname"${first && !draft.id ? ' data-focus' : ''} maxlength="${NAME}" autocomplete="off" enterkeyhint="done" placeholder="เช่น ประชุมเดือนนี้" value="${esc(draft.n)}"></label></div><p class="err" id="err" role="alert"></p>${draft.ids.length && !draft.id ? `<p class="mute sm">จะใส่ ${draft.ids.length} รายการที่เลือกไว้ให้เลย</p>` : ''}${looks(draft)}${draft.id ? `<button type="button" class="btn q" data-act="setdel">${ic('x')}ลบชุดงานนี้</button><p class="mute sm">ลบเฉพาะชุดงาน ไฟล์ทุกไฟล์อยู่ที่เดิม</p>` : ''}</div>`, h.cancel + `<button class="btn">${draft.id ? 'บันทึก' : 'สร้าง'}</button>`, '', 'set'); $('#dlg .db').scrollTop = y;
  }
  const save = (fn, msg, back) => h.save(fn, msg, back);
  function put(id, ids) {
    const s = get(id); if (!s || !can()) return; const add = ids.filter(i => !s.ids.includes(i)); if (!add.length) return toast(`อยู่ใน “${s.n}” อยู่แล้ว`);
    const over = Math.max(0, s.ids.length + add.length - MAX); if (over) return toast(`ชุดหนึ่งใส่ได้ ${MAX} รายการ ยังไม่ได้ใส่ เพราะเกินไป ${over} รายการ`);
    return save(c => { Sets.add(c, id, add); }, `ใส่ ${h.many(add)} ใน “${s.n}” แล้ว`, c => Sets.take(c, id, add));
  }
  function take(id, ids, what) { const s = get(id); if (!s || !can()) return; const at = s.ids; return save(c => Sets.take(c, id, ids), `เอา ${what || h.many(ids)} ออกจากชุดแล้ว ไฟล์ยังอยู่ที่เดิม`, c => { Sets.add(c, id, ids); const n = c.sets.find(x => x.id === id); if (n) n.ids.sort((a, b) => (at.indexOf(a) + 1 || 1e9) - (at.indexOf(b) + 1 || 1e9)); }); }

  /* เลือกไฟล์ใส่ชุด: แตะแล้วใส่หรือเอาออกทันที หน้าต่างไม่ปิด จะได้เลือกหลายไฟล์ต่อกัน */
  function rows() {
    const s = get(S.set), box = $('#setpk'); if (!s || !box) return; const q = pickQ.trim(), a = q ? h.find(q) : h.recent();
    box.innerHTML = (q ? '' : '<p class="mute sm">แก้ล่าสุด พิมพ์ชื่อเพื่อหาไฟล์อื่น</p>') + (a.slice(0, 60).map(n => `<button class="opt" data-act="setpick" data-f="${n.id}" role="checkbox" aria-checked="${s.ids.includes(n.id)}">${h.badge(n)}<span class="grow"><span class="nm2">${q ? h.mark(n.n, q) : esc(n.n)}</span><span class="mute sm">${esc(h.path(n))}</span></span><i class="tick"></i></button>`).join('') || '<p class="mute">ไม่พบชื่อนี้</p>') + (a.length > 60 ? `<p class="mute sm">แสดง 60 จาก ${a.length} รายการ พิมพ์เพิ่มเพื่อให้แคบลง</p>` : '');
  }
  const onlyData = fn => { h.quiet(fn); if (S.v === 'sets') h.render(); };

  return {
    sets, get, tile, put, here,
    home: () => `<section class="wide" id="sets"><h2 style="margin:6px 4px 12px">ชุดงาน</h2><div class="setrow">${sets().map(tile).join('')}${h.off() ? '' : fresh}</div></section>`,
    page() {
      const s = S.set && get(S.set); if (!s) { const a = sets(); return a.length ? `<p class="note">ชุดงานรวมไฟล์จากหลายโฟลเดอร์ไว้หน้าเดียว ไฟล์จริงอยู่ที่เดิมใน Drive</p><div class="setrow all">${a.map(tile).join('')}${h.off() ? '' : fresh}</div>` : empty('stack', 'ยังไม่มีชุดงาน', 'รวมไฟล์จากหลายโฟลเดอร์ไว้หน้าเดียว เช่น “ประชุมเดือนนี้” ไฟล์จริงอยู่ที่เดิม', h.off() ? '' : `<button class="btn" data-act="setnew">${ic('plus')}สร้างชุดงาน</button>`); }
      const a = here(s), gone = lost(s).length, w = !!h.off();
      return `<nav class="crumb" aria-label="ตำแหน่ง"><button data-act="setall">ชุดงาน</button>${ic('right')}<b>${esc(s.n)}</b>${w ? '' : `<button class="icb foldb" data-act="setedit" aria-label="แก้ชื่อ สี และไอคอนของชุดงาน">${fi(s)}</button>`}</nav>
      <div class="bar">${w ? '' : `<button class="btn" data-act="setadd">${ic('plus')}ใส่ไฟล์</button>`}${a.length ? `<button class="btn q" data-act="picking">${ic('ticks')}เลือก</button>` : ''}</div>
      ${a.length ? list([...a].sort((x, y) => (y.t === 'folder') - (x.t === 'folder') || y.at - x.at), { path: 1 }) : empty('stack', 'ชุดนี้ยังว่าง', 'กด “ใส่ไฟล์” หรือกด ⋮ ที่ไฟล์ไหนก็ได้ แล้วเลือก “ใส่ชุดงาน”')}
      ${gone ? `<div class="note lostn"><span class="grow">อีก ${gone} รายการอยู่ในคลัง ในถังขยะ หรือหาไม่พบแล้ว ถ้ากู้คืน จะกลับมาอยู่ในชุดเอง</span>${w ? '' : '<button class="btn q" data-act="setlost">เอาออกจากชุด</button>'}</div>` : ''}`;
    },
    /** แผ่นเลือกชุดสำหรับไฟล์ที่เลือกไว้ */
    choose(ids) { h.ctx({ ids }); const a = sets(); if (!a.length) { draft = { n: '', ic: 'stack', c: h.colors[0], ids }; return form(); }
      dlg('ใส่ชุดงาน', `<p class="mute">${esc(h.many(ids))} · ไฟล์อยู่ที่เดิมใน Google Drive</p><div>${a.map(s => { const k = ids.filter(i => s.ids.includes(i)).length; return `<button class="opt" data-act="setput" data-set="${s.id}">${fi(s)}<span class="grow">${esc(s.n)}<br><span class="mute sm">${k === ids.length ? 'อยู่ในชุดนี้แล้ว' : k ? `อยู่ในชุดแล้ว ${k} จาก ${ids.length}` : here(s).length + ' รายการ'}</span></span>${k === ids.length ? ic('check') : ''}</button>`; }).join('')}<button class="opt" data-act="setnew" data-k="ids"><span class="fi" style="--c:var(--fill)">${ic('plus')}</span><span class="grow">สร้างชุดใหม่</span></button></div>`); },
    typed(v) { pickQ = v; rows(); }, named(v) { if (draft) draft.n = v; },
    submit() {
      const n = name($('#setname').value); if (!n) { $('#err').textContent = 'ใส่ชื่อก่อน'; return; } const d = { ...draft, n }; h.shut();
      if (d.id) { const o = get(d.id); if (!o) return; const pickd = x => ({ n: x.n, ic: x.ic, c: x.c }); return save(c => Sets.edit(c, d.id, pickd(d)), 'บันทึกชุดงานแล้ว', c => Sets.edit(c, d.id, pickd(o))); }
      const id = 's' + Date.now().toString(36); d.id = id; const p = save(c => Sets.create(c, d), `สร้างชุดงาน “${n}” แล้ว`, c => Sets.drop(c, id)); if (!d.ids.length) h.go('sets', { set: id, dir: 0, cat: null }); return p;
    },
    A: {
      set1: b => h.go('sets', { set: b.dataset.set, dir: 0, cat: null }), setall: () => h.go('sets', { set: null, dir: 0, cat: null }),
      setnew: b => { if (!can()) return; const ids = b && b.dataset.k === 'ids' ? h.ctx().ids || [] : []; draft = { n: '', ic: 'stack', c: h.colors[sets().length % h.colors.length], ids }; form(); },
      setedit: () => { const s = get(S.set); if (!s || !can()) return; draft = { ...s }; form(); }, setlook: b => { draft[b.dataset.k] = b.dataset.i; form(); },
      setdel: () => { const i = (h.cfg().sets || []).findIndex(s => s.id === draft.id), o = h.cfg().sets[i]; if (!o) return; const old = structuredClone(o); h.shut(); h.go('sets', { set: null }); save(c => Sets.drop(c, old.id), `ลบชุดงาน “${old.n}” แล้ว ไฟล์ยังอยู่ที่เดิม`, c => { if (!one(c, old.id)) all(c).splice(i, 0, structuredClone(old)); }); },
      setput: b => { h.shut(); put(b.dataset.set, h.ctx().ids); }, setlost: () => { const s = get(S.set); if (s) { const a = lost(s); take(s.id, a, a.length + ' รายการ'); } },
      setadd: () => { const s = get(S.set); if (!s || !can()) return; pickQ = ''; dlg('ใส่ไฟล์ใน “' + esc(s.n) + '”', `<input class="in" id="setfind" type="search" placeholder="ค้นหาไฟล์หรือโฟลเดอร์" aria-label="ค้นหาไฟล์หรือโฟลเดอร์" autocomplete="off" enterkeyhint="search"><div id="setpk"></div>`, '<button class="btn" data-act="close">เสร็จ</button>'); rows(); },
      setpick: b => { const s = get(S.set), i = b.dataset.f; if (!s) return; const has = s.ids.includes(i); if (!has && s.ids.length >= MAX) return toast(`ชุดหนึ่งใส่ได้ ${MAX} รายการ`); b.setAttribute('aria-checked', !has); onlyData(c => has ? Sets.take(c, s.id, [i]) : Sets.add(c, s.id, [i])); }
    },
    out: ids => take(S.set, ids)
  };
}
const X = { Sets, createSets };
if (typeof module !== 'undefined') module.exports = X; else root.DeskSets = X;
})(typeof window === 'undefined' ? globalThis : window);
