/* rot.js — ไฟล์บูด: จับเวลาว่าไฟล์ไม่ได้แตะมานานแค่ไหน และแนะนำไฟล์ที่น่าลบพร้อมเหตุผล
   แนะนำอย่างเดียว ไม่ย้ายและไม่ลบเอง  การลบจริงผ่าน ops ใน drive.js ซึ่งตรวจกับ Drive สดอีกครั้ง
   ค่าที่จำอยู่ใน cfg.rot: m = เกณฑ์เป็นเดือน · pickle = ของดอง · keep = กด "ยังใช้อยู่" เมื่อไร · seen = เปิดในแอปนี้เมื่อไร (Drive ไม่นับการเปิดผ่านแอปเรา) */
(function (root) {
const DAY = 864e5, MONTH = 30.4375 * DAY, KEEP = 365 * DAY, BIG = 40, M0 = [6, 12, 24], SEEN = 2000;
const STAGE = ['สด', 'เริ่มเหี่ยว', 'ใกล้บูด', 'บูดแล้ว'];
const SETUP = /\.(exe|msi|dmg|pkg|iso|deb|rpm)$/i, TEMP = /\.(crdownload|part|partial|tmp|temp|download)$|^~\$/i;
/* เก่าแค่ไหนก็ไม่ควรแนะนำให้ลบเพราะเก่าอย่างเดียว */
const VITAL = /ใบรับรอง|ใบอนุญาต|ใบประกอบ|สัญญา|ทะเบียน|โฉนด|ปริญญา|วุฒิ|บัตรประชาชน|สูติบัตร|พาสปอร์ต|กรมธรรม์|พินัยกรรม|มรดก|ภาษี|หนังสือรับรอง|transcript|certificate|licen[cs]e|passport|contract|diploma|insurance/i;
const media = n => /^(image|video|audio)$/.test(n.t);
const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
const months = a => { const m = Array.isArray(a) && a.length === 3 ? a.map(Number) : []; return m.length && m.every(x => x >= 1 && x <= 240) && m[0] < m[1] && m[1] < m[2] ? m : M0; };
const view = c => { const r = obj(c && c.rot); return { m: months(r.m), pickle: obj(r.pickle), keep: obj(r.keep), seen: obj(r.seen) }; };
const own = c => { const r = c.rot = obj(c.rot); ['pickle', 'keep', 'seen'].forEach(k => { r[k] = obj(r[k]); }); return r; };
const touched = (n, r) => Math.max(n.tc || 0, n.at || 0, +r.seen[n.id] || 0);
const stage = (t, r, now) => { if (!t) return 0; const m = (now - t) / MONTH; return m >= r.m[2] ? 3 : m >= r.m[1] ? 2 : m >= r.m[0] ? 1 : 0; };
const ago = ms => { const m = Math.floor(ms / MONTH), y = Math.floor(m / 12); return m < 1 ? Math.max(0, Math.floor(ms / DAY)) + ' วัน' : [y ? y + ' ปี' : '', m % 12 ? m % 12 + ' เดือน' : ''].filter(Boolean).join(' '); };

/** คำสั่งที่แก้ค่า รันซ้ำกับฉบับล่าสุดได้ จึงรับเวลาจากข้างนอก */
const Ops = {
  pickle(c, ids, on) { const r = own(c); ids.forEach(i => { if (on) r.pickle[i] = 1; else delete r.pickle[i]; }); },
  keep(c, ids, at) { const r = own(c); ids.forEach(i => { if (at) r.keep[i] = at; else delete r.keep[i]; }); },
  saw(c, id, at) { const r = own(c); r.seen[id] = Math.max(at, +r.seen[id] || 0); const a = Object.entries(r.seen); if (a.length > SEEN) r.seen = Object.fromEntries(a.sort((x, y) => y[1] - x[1]).slice(0, SEEN)); },
  /** เปลี่ยนเกณฑ์หนึ่งช่อง ช่องอื่นขยับตามให้เรียงจากน้อยไปมากเสมอ */
  limit(c, k, v) { const r = own(c), m = [...months(r.m)]; m[k] = v; for (let i = k + 1; i < 3; i++) if (m[i] <= m[i - 1]) m[i] = m[i - 1] + 6; for (let i = k - 1; i >= 0; i--) if (m[i] >= m[i + 1]) m[i] = Math.max(1, Math.floor(m[i + 1] / 2)); r.m = months(m); }
};

/** ดูทั้ง Drive ครั้งเดียว   db = ผลของ DeskStore.build   คืนรายการที่น่าลบและรายการแต่ละระยะ */
function scan(db, cfg, now) {
  const r = view(cfg), sets = new Set((cfg && Array.isArray(cfg.sets) ? cfg.sets : []).flatMap(s => s && s.ids || [])), info = new Map(), order = [], st = [];
  const kids = id => (db.kids.get(id) || []).filter(n => !n.ia);
  const push = (n, up) => st.push([n, up]);
  kids(0).forEach(n => push(n, null));
  while (st.length) {
    const [n, up] = st.pop(), k = +r.keep[n.id] || 0, pick = !!r.pickle[n.id] || !!(up && up.pick), kept = now - k < KEEP || !!(up && up.kept), mine = n.own === 'me' && !n.lk, t = touched(n, r);
    const x = { n, up, pick, kept, mine, t, st: n.t === 'folder' || n.t === 'link' ? 0 : stage(t, r, now), fav: !!n.star || sets.has(n.id), md: media(n), vital: VITAL.test(n.n) };
    info.set(n.id, x); order.push(x); if (n.t === 'folder') kids(n.id).forEach(c => push(c, x));
  }
  /* จากล่างขึ้นบน: โฟลเดอร์ที่ทุกไฟล์ข้างในบูดหมด รวมเป็นรายการเดียวได้ */
  for (let i = order.length - 1; i >= 0; i--) {
    const x = order[i], n = x.n;
    if (n.t === 'folder') { x.sum ||= { c: 0, md: 0, mb: 0, last: 0, ok: true, vital: false }; x.sum.ok &&= x.mine && !x.pick && !x.kept && !x.fav && !db.holds.has(n.id); x.sum.vital ||= x.vital; }
    if (!x.up) continue; const u = x.up.sum ||= { c: 0, md: 0, mb: 0, last: 0, ok: true, vital: false }, s = x.sum;
    if (s) { u.c += s.c; u.md += s.md; u.mb += s.mb; u.last = Math.max(u.last, s.last); u.ok &&= s.ok; u.vital ||= s.vital; }
    else if (n.t === 'link') u.ok &&= x.mine; else { u.c++; u.md += x.md; u.mb += n.mb; u.last = Math.max(u.last, x.t); u.vital ||= x.vital; u.ok &&= x.st === 3 && x.mine && !x.pick && !x.kept && !x.fav && !n.run; }
  }
  const whole = x => !!x.sum && x.sum.ok && x.sum.c > 1, within = (x, f) => { for (let u = x.up; u; u = u.up) if (f(u)) return true; return false; };
  const plain = x => whole(x) && !x.sum.md && !x.sum.vital;
  /* ไฟล์ซ้ำ: เนื้อหาตรงกันจริง (md5) เก็บไว้หนึ่งชุดเสมอ และชุดที่เก็บจะไม่ถูกแนะนำ */
  const same = new Map(), twin = new Map(), stay = new Set();
  order.forEach(x => { const n = x.n; if (n.md5 && n.mb > 0 && n.own === 'me') { const k = n.md5 + '|' + n.mb; same.has(k) ? same.get(k).push(x) : same.set(k, [x]); } });
  const rank = x => (x.pick || x.fav || !x.mine ? 4 : 0) + (x.kept ? 2 : 0) + (within(x, whole) ? 0 : 1);
  same.forEach(a => { if (a.length < 2) return; a.sort((x, y) => rank(y) - rank(x) || y.t - x.t || (x.n.id < y.n.id ? -1 : 1)); stay.add(a[0].n.id); a.slice(1).forEach(x => twin.set(x.n.id, a[0].n)); });

  const out = { tips: [], bad: [], near: [], wilt: [], media: [], pickled: [], mb: 0 };
  order.forEach(x => {
    const n = x.n; if (r.pickle[n.id]) out.pickled.push(n); if (!x.mine || x.pick || x.kept) return;
    if (n.t === 'folder') { if (!whole(x) || within(x, whole)) return; const s = x.sum, e = { n, age: now - s.last, last: s.last, c: s.c, mb: s.mb };
      (s.md === s.c ? out.media : out.bad).push(e); if (plain(x)) out.tips.push({ ...e, why: [['rot', `ทั้ง ${s.c.toLocaleString('th-TH')} ไฟล์ไม่ได้แตะมา ${ago(e.age)}`], ...(s.mb >= BIG ? [['big', 'กินพื้นที่']] : [])], score: 45 + Math.min(20, e.age / DAY / 100) + Math.min(20, s.mb / 50) }); return; }
    if (n.t === 'link') return; const age = now - x.t, e = { n, age, last: x.t, mb: n.mb };
    if (x.st && !within(x, whole)) (x.md ? x.st > 1 ? out.media : [] : x.st === 3 ? out.bad : x.st === 2 ? out.near : out.wilt).push(e);
    if (x.fav || stay.has(n.id) || n.run || within(x, plain)) return;
    const why = [], tw = twin.get(n.id); let score = 0;
    if (tw) { why.push(['dup', 'ซ้ำกับไฟล์อีกชุด', tw.id]); score += 50; }
    if (TEMP.test(n.n) && age > 7 * DAY) { why.push(['temp', 'ไฟล์ชั่วคราวหรือโหลดไม่เสร็จ']); score += 45; }
    if (SETUP.test(n.n) && age > 30 * DAY) { why.push(['setup', 'ไฟล์ติดตั้ง มักโหลดใหม่ได้']); score += 35; }
    const old = !x.md && !x.vital, big = n.mb >= BIG; if (old && (x.st === 3 || x.st === 2 && big)) score += x.st === 3 ? 30 + Math.min(20, age / DAY / 150) : 12;
    if (!score) return; if (x.st) why.push(['rot', `ไม่ได้แตะมา ${ago(age)}`]); if (big) { why.push(['big', 'ไฟล์ใหญ่']); score += Math.min(25, 10 + n.mb / 100); } if (n.pub) why.push(['pub', 'แชร์ให้คนอื่นอยู่']);
    out.tips.push({ ...e, why, score });
  });
  out.tips.sort((a, b) => b.score - a.score || b.mb - a.mb); out.mb = out.tips.reduce((s, x) => s + x.mb, 0);
  ['bad', 'near', 'wilt', 'media'].forEach(k => out[k].sort((a, b) => (b.n.t === 'folder') - (a.n.t === 'folder') || a.last - b.last));
  return out;
}

const ICONS = { jar: '<path d="M8 3h8v3H8zM7 9c0-2 1-2 1-3h8c0 1 1 1 1 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM7 13h10"/>', leaf: '<path d="M5 19C4 10 9 4 20 4c0 11-6 16-15 15zM5 19c3-5 6-8 10-10"/>' };
/** หน้าจอ   h = ตัวช่วยจาก app.js */
function createRot(h) {
  const { esc, ic, S, by } = h; let memo = null;
  const cfg = () => h.cfg(), now = () => Date.now(), get = () => memo && memo.db === h.db() && now() - memo.at < 36e5 ? memo.r : (memo = { db: h.db(), at: now(), r: scan(h.db(), cfg(), now()) }).r;
  const pickled = n => { const p = view(cfg()).pickle; for (let x = n; x; x = by(x.p)) if (p[x.id]) return x; return null; };
  const can = () => { if (!h.off() && cfg()) return true; h.toast('ยังบันทึกไม่ได้ เพราะ' + h.off()); return false; };
  /** ป้ายใต้ชื่อไฟล์   all = บอกตั้งแต่ระยะเริ่มเหี่ยว */
  const tag = (n, all) => {
    if (n.t === 'link' || n.own !== 'me' || n.lk || n.ia) return ''; const p = pickled(n); if (p) return p === n ? `<span class="rt jar">${ic('jar')}ของดอง</span>` : ''; if (n.t === 'folder') return '';
    const r = view(cfg()), t = touched(n, r), s = stage(t, r, now()); return s > (all ? 0 : 1) ? `<span class="rt r${s}">ไม่ได้แตะ ${ago(now() - t)}</span>` : '';
  };
  const btn = (act, id, i, t, c = 'q') => `<button class="btn ${c}" data-act="${act}" data-id="${esc(id)}"${h.off() ? ' disabled' : ''}>${ic(i)}${t}</button>`;
  const chip = ([k, t, id]) => { const o = id && by(id); return `<span class="rw w-${k}">${esc(t)}${o ? ` ที่ ${esc(h.path(o))} “${esc(o.n)}”` : ''}</span>`; };
  const row = e => { const n = e.n, why = e.why || [['rot', n.t === 'folder' ? `ทั้ง ${e.c.toLocaleString('th-TH')} ไฟล์ไม่ได้แตะมา ${ago(e.age)}` : `ไม่ได้แตะมา ${ago(e.age)}`]];
    return `<section class="card rotc">${h.item(n, { path: 1, norot: 1 })}<div class="rws">${why.map(chip).join('')}${e.mb ? `<span class="rw">${h.size(e.mb)}</span>` : ''}</div><div class="rbs">${btn('rotdel', n.id, 'trash', 'ทิ้ง')}${btn('rotarch', n.id, 'archive', 'เข้าคลัง')}${btn('rotkeep', n.id, 'check', 'ยังใช้อยู่')}</div></section>`; };
  const cards = a => `<div class="rots">${a.slice(0, S.lim).map(row).join('')}</div>` + h.rest(a);
  const pick = `<button class="btn q" data-act="picking">${ic('ticks')}เลือกหลายไฟล์</button>`;
  /* ถุงของวันนี้: เปิดจากห้องของจิบิ (news.js) เลือกเองทีละไฟล์ว่าจะทิ้งหรือเก็บ */
  const stale = () => { const r = view(cfg()), t = now(); return get().tips.filter(e => e.n.t !== 'folder' && stage(e.last, r, t) === 3); };
  function sack(ids) {
    const a = stale().filter(e => ids.includes(e.n.id)), all = `<button class="btn q" data-act="bagall">ดูไฟล์น่าลบทั้งหมด</button>`; if (!a.length) return h.empty('check', 'ถุงว่างแล้ว', 'พรุ่งนี้ค่อยคัดมาให้ใหม่') + `<div class="row" style="justify-content:center">${all}</div>`;
    return `<section class="card rothd"><div class="grow"><h2>ถุงวันนี้ ${a.length} ไฟล์</h2><p class="mute sm">ไม่ได้แตะมานานแล้ว เปิดดูก่อน แล้วเลือกว่าจะทิ้งหรือเก็บ แอปไม่ลบเอง</p></div>${all}</section>` + cards(a);
  }
  function tips() {
    if (S.bag) return sack(h.bag()); const r = get(), a = r.tips; if (!a.length) return h.empty('check', 'ไม่มีไฟล์น่าลบ', 'Drive ยังสดอยู่ ถ้ามีไฟล์ซ้ำหรือไฟล์บูดจะมาอยู่ตรงนี้');
    return `<section class="card rothd"><div class="grow"><h2>น่าลบ ${a.length.toLocaleString('th-TH')} รายการ${r.mb >= .5 ? ` รวม ${h.size(r.mb)}` : ''}</h2><p class="mute sm">แอปไม่ลบเอง เปิดดูก่อนแล้วค่อยเลือก ของในถังขยะ Drive กู้คืนได้ 30 วัน ของในคลังอยู่ได้ตลอดแต่ยังกินพื้นที่</p></div>${pick}</section>` + cards(a);
  }
  const PART = [['bad', 'บูดแล้ว'], ['near', 'ใกล้บูด'], ['wilt', 'เริ่มเหี่ยว'], ['media', 'รูป วิดีโอ เสียง'], ['pickled', 'ของดอง']];
  const NOTE = { near: 'อีกไม่นานจะบูด เปิดดูสักครั้งก็กลับมาสด', wilt: 'เริ่มไม่ได้แตะ ยังไม่ต้องทำอะไร', media: 'ของเก่าที่อาจเป็นความทรงจำ แอปจึงไม่แนะนำให้ลบเพราะเก่าอย่างเดียว', pickled: 'ตั้งใจเก็บยาว ไม่มีวันบูดและไม่ถูกแนะนำให้ลบ โฟลเดอร์ที่ดองไว้คุ้มครองของข้างในด้วย', bad: 'เก่าไม่ได้แปลว่าไม่สำคัญ ไฟล์ที่ตั้งใจเก็บให้กด ⋮ แล้วเลือก “ดองไว้”' };
  function page() {
    const r = get(), k = PART.some(p => p[0] === S.rot) ? S.rot : 'bad', a = r[k], m = view(cfg()).m;
    return `<div class="chips rotp">${PART.map(p => `<button class="chip" data-act="rotpart" data-k="${p[0]}" aria-pressed="${p[0] === k}">${p[1]} ${r[p[0]].length.toLocaleString('th-TH')}</button>`).join('')}</div><p class="note">${k === 'bad' ? `ไม่ได้เปิด แก้ หรืออัปโหลดมาเกิน ${ago(m[2] * MONTH + DAY)} ` : ''}${NOTE[k]}</p>`
      + (!a.length ? h.empty('check', k === 'pickled' ? 'ยังไม่มีของดอง' : 'ไม่มีไฟล์ในระยะนี้', k === 'pickled' ? 'กด ⋮ ที่ไฟล์หรือโฟลเดอร์ แล้วเลือก “ดองไว้”' : 'ไฟล์ที่ถึงเวลาจะมาอยู่ตรงนี้') : `<div class="bar">${pick}</div>` + (k === 'bad' ? cards(a) : h.list(k === 'pickled' ? a : a.map(e => e.n), { path: 1, rot: 1 })));
  }
  const keep = ids => { if (!can()) return; const at = now(), was = view(cfg()).keep, old = ids.map(i => [i, was[i]]); return h.save(c => Ops.keep(c, ids, at), `${h.many(ids)} ยังใช้อยู่ จะไม่แนะนำอีก 1 ปี`, c => old.forEach(([i, o]) => Ops.keep(c, [i], o))); };
  const pickle = ids => { if (!can()) return; const p = view(cfg()).pickle, on = !ids.every(i => p[i]), ch = ids.filter(i => !!p[i] !== on); return h.save(c => Ops.pickle(c, ch, on), on ? `ดอง ${h.many(ids)} แล้ว จะไม่บูด` : `เลิกดอง ${h.many(ids)} แล้ว`, c => Ops.pickle(c, ch, !on)); };
  const opts = [[1, 2, 3, 6, 9, 12], [6, 9, 12, 18, 24], [12, 18, 24, 36, 60, 120]];
  return {
    tips, page, tag, keep, pickle, stale: () => stale().map(e => e.n.id), old: () => ago(view(cfg()).m[2] * MONTH + DAY), count: () => get().tips.length, isPickled: n => !!view(cfg()).pickle[n.id],
    /** เปิดไฟล์ในแอปนับเป็นการแตะ จดเฉพาะไฟล์ที่เริ่มเก่าแล้ว ไฟล์ค่าจะได้ไม่โต */
    saw(n) { if (h.off() || !cfg() || n.own !== 'me' || n.x || n.ia) return; const r = view(cfg()), t = now(); if (!stage(touched(n, r), r, t)) return; h.quiet(c => Ops.saw(c, n.id, t)); memo = null; },
    settings: () => { const m = view(cfg()).m; return `<h3>ไฟล์บูด</h3><div class="rotset">${m.map((v, i) => `<label>${STAGE[i + 1]}<select class="in" data-rot="${i}"${h.off() ? ' disabled' : ''}>${[...new Set([...opts[i], v])].sort((a, b) => a - b).map(x => `<option value="${x}"${x === v ? ' selected' : ''}>${ago(x * MONTH + DAY)}</option>`).join('')}</select></label>`).join('')}</div><p class="mute sm">นับจากครั้งสุดท้ายที่เปิด แก้ หรืออัปโหลด</p>`; },
    change(e) { const k = e.dataset && e.dataset.rot; if (k == null) return false; if (can()) { const v = +e.value; h.save(c => Ops.limit(c, +k, v), 'เปลี่ยนเวลาบูดแล้ว').then(() => h.reset()); } return true; },
    acts: { bagall: () => { S.bag = false; S.lim = 120; h.render(true); }, rotpart: b => { S.rot = b.dataset.k; S.lim = 120; S.sel = []; h.render(true); }, rotdel: (b, id) => h.del([id]), rotarch: (b, id) => h.archive([id]), rotkeep: (b, id) => keep([id]) }
  };
}
const X = { scan, stage, touched, ago, view, Ops, STAGE, MONTH, DAY, ICONS, createRot };
if (typeof module !== 'undefined') module.exports = X; else root.DeskRot = X;
})(typeof window === 'undefined' ? globalThis : window);
