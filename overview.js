/* overview.js — หน้า "ภาพรวม Drive": พื้นที่ ชนิดไฟล์ โฟลเดอร์ที่กินที่ และโฟลเดอร์ที่ใช้บ่อย
   คำนวณจากรายชื่อไฟล์ที่จำไว้ในเครื่องทั้งหมด แสดงอย่างเดียว ไม่แก้อะไรใน Drive
   Google ไม่บอกจำนวนครั้งที่เปิด "ใช้บ่อย" จึงนับจำนวนไฟล์ในโฟลเดอร์ที่ถูกเปิด แก้ หรือเพิ่มในช่วงที่เลือก */
(function (root) {
const DAY = 864e5, OLD = 5 * 6e4, YEARS = 8, GB = 1024 ** 3;
const isFile = n => n.t !== 'folder' && n.t !== 'link';

/** db = ผลของ DeskStore.build   raw = Map ของไฟล์จาก Drive (ใช้วันที่สร้าง)
    ขนาดนับเฉพาะไฟล์ที่เราเป็นเจ้าของ เพราะของคนอื่นไม่กินพื้นที่เรา · ของในคลังเก็บแยกไว้ ไม่นับในโฟลเดอร์เดิม */
function scan(db, raw) {
  const o = { c: 0, mb: 0, dirs: 0, theirs: 0, arch: { c: 0, mb: 0 }, types: [], years: [], sum: new Map(), here: new Map(), lost: { c: 0, mb: 0 } }, ty = new Map(), ys = new Map();
  const plus = (m, k, mb) => { const x = m.get(k) || { c: 0, mb: 0 }; x.c++; x.mb += mb; m.set(k, x); };
  db.nodes.forEach(n => {
    if (n.t === 'folder') { if (!n.ia) o.dirs++; return; } if (!isFile(n)) return; if (n.own !== 'me') { o.theirs++; return; }
    o.c++; o.mb += n.mb; plus(ty, n.t, n.mb);
    const f = raw.get(n.id), y = f && f.createdTime ? new Date(f.createdTime).getFullYear() : 0; if (y) ys.set(y, (ys.get(y) || 0) + 1);
    if (n.ia) { o.arch.c++; o.arch.mb += n.mb; return; }
    plus(o.here, n.p, n.mb); plus(o.sum, 0, n.mb); for (let x = db.map.get(n.p); x; x = db.map.get(x.p)) plus(o.sum, x.id, n.mb);
  });
  raw.forEach(f => { if (f.ownedByMe && !f.trashed && !db.map.has(f.id) && !/\.(folder|shortcut)$/.test(f.mimeType || '')) { o.lost.c++; o.lost.mb += (+f.size || 0) / 1e6; } });
  o.types = [...ty].map(([t, x]) => ({ t, ...x })).sort((a, b) => b.mb - a.mb || b.c - a.c);
  const a = [...ys].sort((x, y) => x[0] - y[0]); if (a.length) { const last = a[a.length - 1][0], from = Math.max(a[0][0], last - YEARS + 1), old = a.filter(x => x[0] < from).reduce((s, x) => s + x[1], 0); if (old) o.years.push({ y: from, before: true, c: old }); for (let y = from; y <= last; y++) o.years.push({ y, c: ys.get(y) || 0 }); }
  return o;
}
/** โฟลเดอร์ที่อยู่ใต้ id เรียงจากกินพื้นที่มากไปน้อย */
const under = (db, o, id) => (db.kids.get(id) || []).filter(n => n.t === 'folder' && !n.ia).map(n => ({ n, ...(o.sum.get(n.id) || { c: 0, mb: 0 }) })).filter(x => x.c).sort((a, b) => b.mb - a.mb || b.c - a.c);
/** โฟลเดอร์ที่มีไฟล์ถูกแตะมากที่สุด นับที่โฟลเดอร์ซึ่งไฟล์วางอยู่ตรงๆ   id 0 = ชั้นบนสุด */
function used(db, seen, from) {
  const m = new Map();
  db.nodes.forEach(n => { if (!isFile(n) || n.ia) return; const t = Math.max(n.tc || 0, n.at || 0, +(seen || {})[n.id] || 0); if (t < from) return; const x = m.get(n.p) || { id: n.p, c: 0, last: 0 }; x.c++; x.last = Math.max(x.last, t); m.set(n.p, x); });
  return [...m.values()].sort((a, b) => b.c - a.c || b.last - a.last);
}
/** แบ่งพื้นที่ทั้งบัญชี (ไบต์)   Google ไม่บอกส่วนไหน = null ไม่เดา */
function quota(q) {
  const v = k => q && q[k] != null && isFinite(+q[k]) ? +q[k] : null, use = v('usage'); if (use == null) return null; const d = v('usageInDrive'), t = v('usageInDriveTrash') || 0, cap = v('limit') || 0;
  return { use, cap, drive: d == null ? null : Math.max(0, d - t), trash: d == null ? null : Math.min(t, d), other: d == null ? null : Math.max(0, use - d), free: cap ? Math.max(0, cap - use) : null };
}

/** หน้าจอ   h = ตัวช่วยจาก app.js */
function createOverview(h) {
  const { esc, ic, S, by, size } = h, num = n => n.toLocaleString('th-TH'), gb = b => b >= GB / 10 ? (b / GB).toFixed(1) + ' GB' : b ? Math.max(1, Math.round(b / 1024 ** 2)) + ' MB' : '0 MB', sz = mb => size(mb) || '0 KB';
  let memo = null, at = Date.now(), busy = false;
  const get = () => memo && memo.db === h.db() ? memo.r : (memo = { db: h.db(), r: scan(h.db(), h.raw()) }).r;
  /** พื้นที่รวมถามใหม่เมื่อเก่ากว่า 5 นาที ถามไม่ได้ใช้ตัวเลขเดิม */
  function fresh() { if (busy || Date.now() - at < OLD) return; busy = true; at = Date.now(); h.about().then(() => { if (S.v === 'sum') h.render(); }, e => { if (e.status === 401) h.fail(e); else console.warn('ถามพื้นที่ที่ใช้ไปไม่ได้', e); }).finally(() => { busy = false; }); }

  const bar = (v, max) => `<span class="ovb"><i style="width:${max ? Math.max(1, v / max * 100) : 0}%"></i></span>`;
  const row = (o) => `<${o.act ? `button data-act="${o.act}"${o.id != null ? ` data-id="${esc(o.id)}"` : ''}` : 'div'} class="ovr">${o.badge}<span class="grow"><span class="ovl"><span class="nm">${esc(o.n)}</span><b class="num">${o.v}</b></span>${bar(o.x, o.max)}<span class="mute sm ovm">${o.sub}</span></span></${o.act ? 'button' : 'div'}>`;
  const lock = n => n.lk ? ' · ล็อก' : '';
  const dirRows = (a, total) => a.map(x => row({ act: 'ovdir', id: x.n.id, badge: h.badge(x.n), n: x.n.n, v: sz(x.mb), x: x.mb, max: a[0].mb, sub: `${num(x.c)} ไฟล์${total ? ` · ${pct(x.mb, total)} ของทั้งหมด` : ''}${lock(x.n)}` })).join('');
  const pct = (a, b) => { const p = b ? a / b * 100 : 0; return p && p < 1 ? 'ไม่ถึง 1%' : Math.round(p) + '%'; };
  const useRows = a => a.map(x => { const n = by(x.id); return row({ act: x.id === 0 ? 'root' : 'open', id: x.id || null, badge: h.badge(n || { t: 'folder' }), n: n ? n.n : 'ชั้นบนสุด', v: num(x.c) + ' ไฟล์', x: x.c, max: a[0].c, sub: `${n ? esc(h.path(n)) + ' · ' : ''}ล่าสุด ${h.when(x.last)}${n ? lock(n) : ''}` }); }).join('');
  const card = (t, sub, body, all) => `<section class="card ovc"><div class="row"><div class="grow"><h2>${t}</h2>${sub ? `<p class="mute sm">${sub}</p>` : ''}</div>${all ? `<button class="btn q" data-act="totab" data-v="sum" data-t="${all}">ดูทั้งหมด</button>` : ''}</div>${body}</section>`;
  const ranges = () => `<div class="chips" role="group" aria-label="ช่วงเวลา">${[[7, '7 วัน'], [30, '30 วัน'], [90, '90 วัน'], [365, '1 ปี']].map(r => `<button class="chip" data-act="ovdays" data-d="${r[0]}" aria-pressed="${S.days === r[0]}">${r[1]}</button>`).join('')}</div>`;
  const hot = () => used(h.db(), h.seen(), Date.now() - S.days * DAY);

  function space() {
    const q = quota(h.quota()); if (!q) return ''; const parts = q.drive == null ? [['a', 'ใช้ไปแล้ว', q.use]] : [['a', 'ไฟล์ใน Drive', q.drive], ['b', 'ถังขยะ Drive', q.trash], ['c', 'Gmail และ Google Photos', q.other]], all = q.cap || q.use;
    return card(`ใช้พื้นที่ ${gb(q.use)}${q.cap ? ` จาก ${gb(q.cap)}` : ''}`, q.cap ? `เหลือ ${gb(q.free)} (${pct(q.free, q.cap)})` : '', `<div class="ovs" aria-hidden="true">${parts.filter(p => p[2] / all > .002).map(p => `<i class="k${p[0]}" style="flex:${p[2] / all} 0 4px"></i>`).join('')}${q.free ? `<i class="kf" style="flex:${q.free / all} 0 0"></i>` : ''}</div><ul class="ovk">${parts.map(p => `<li><i class="k${p[0]}"></i>${p[1]}<b class="num">${gb(p[2])}</b></li>`).join('')}${q.free != null ? `<li><i class="kf"></i>ว่าง<b class="num">${gb(q.free)}</b></li>` : ''}</ul>`);
  }
  function years(a) {
    if (a.length < 2) return ''; const max = Math.max(...a.map(x => x.c));
    return card('ไฟล์ที่เพิ่มแต่ละปี', 'นับจากวันที่ไฟล์เข้ามาอยู่ใน Drive', `<ol class="ovy">${a.map(x => `<li><b class="num">${num(x.c)}</b><i style="height:${x.c ? Math.max(2, x.c / max * 120) : 0}px"></i><span class="mute">${x.before ? 'ก่อน ' : ''}${x.y + 543}</span></li>`).join('')}</ol>`);
  }
  function all(r) {
    const d = h.dups(), extra = d.reduce((s, a) => s + a.slice(1).reduce((t, n) => t + n.mb, 0), 0), big = h.bigs(), top = under(h.db(), r, 0).slice(0, 5), u = hot().slice(0, 5), t0 = Math.max(0, ...r.types.map(t => t.mb));
    const tile = (v, t, sub, to) => `<${to ? `button data-act="totab" data-v="clean" data-t="${to}"` : 'div'} class="card ovt"><span class="mute">${t}</span><b class="num">${v}</b><span class="mute sm">${sub}</span></${to ? 'button' : 'div'}>`;
    return `<div class="ovg"><div class="ovts">${tile(num(r.c), 'ไฟล์ของคุณ', r.theirs ? `และของคนอื่นอีก ${num(r.theirs)}` : 'ไม่นับทางลัด')}${tile(num(r.dirs), 'โฟลเดอร์', 'ทุกชั้นรวมกัน')}${tile(num(big.length), 'ไฟล์ใหญ่', big.length ? 'รวม ' + sz(big.reduce((s, n) => s + n.mb, 0)) : 'ไม่มีไฟล์เกิน 40 MB', 'big')}${tile(num(d.length) + (d.length ? ' กลุ่ม' : ''), 'ไฟล์ซ้ำ', d.length ? `เก็บชุดเดียวจะคืนได้ ${sz(extra)}` : 'ไม่พบไฟล์ซ้ำ', 'dup')}</div>
    ${space()}${top.length ? card('โฟลเดอร์ที่กินพื้นที่มากที่สุด', 'แตะเพื่อดูว่าข้างในอะไรใหญ่', `<div>${dirRows(top, r.mb)}</div>`, 'size') : ''}
    ${card('โฟลเดอร์ที่ใช้บ่อยที่สุด', 'นับไฟล์ที่ถูกเปิด แก้ หรือเพิ่ม', ranges() + (u.length ? `<div>${useRows(u)}</div>` : '<p class="mute">ไม่มีไฟล์ถูกแตะในช่วงนี้</p>'), 'use')}
    ${r.types.length ? card('ชนิดไฟล์', 'เรียงตามพื้นที่', `<div>${r.types.map(t => row({ badge: h.badge({ t: t.t }), n: h.type(t.t), v: sz(t.mb), x: t.mb, max: t0, sub: num(t.c) + ' ไฟล์' })).join('')}</div>`) : ''}${years(r.years)}</div>${foot(r)}`;
  }
  const foot = r => `<p class="mute sm ovf">ขนาดนับเฉพาะไฟล์ที่คุณเป็นเจ้าของ${r.arch.c ? ` ของในคลังเก็บ ${num(r.arch.c)} ไฟล์ ${sz(r.arch.mb)} ไม่นับในโฟลเดอร์เดิม` : ''}${r.lost.c ? ` มีอีก ${num(r.lost.c)} ไฟล์ ${sz(r.lost.mb)} ที่ไม่ได้อยู่ในโฟลเดอร์ที่แอปแสดง` : ''}</p>`;
  function bySize(r) {
    const d = by(S.od), here = d && d.t === 'folder' && !d.ia ? d : null, id = here ? here.id : 0; if (!here) S.od = 0;
    const a = under(h.db(), r, id), me = r.sum.get(id) || { c: 0, mb: 0 }, mine = r.here.get(id) || { c: 0, mb: 0 }, files = (h.db().kids.get(id) || []).filter(n => isFile(n) && !n.ia && n.own === 'me' && n.mb).sort((x, y) => y.mb - x.mb).slice(0, 10), up = [];
    for (let x = here; x; x = by(x.p)) up.unshift(x);
    return `<nav class="crumb" aria-label="ตำแหน่ง">${here ? '<button data-act="ovdir" data-id="">ทั้ง Drive</button>' : '<b>ทั้ง Drive</b>'}${up.map(x => ic('right') + (x === here ? `<b>${esc(x.n)}</b>` : `<button data-act="ovdir" data-id="${esc(x.id)}">${esc(x.n)}</button>`)).join('')}</nav>
    <section class="card rothd"><div class="grow"><h2>${sz(me.mb)}</h2><p class="mute sm">${num(me.c)} ไฟล์${here ? ` · ${pct(me.mb, r.mb)} ของทั้งหมด` : ''}</p></div>${here ? `<button class="btn q" data-act="open" data-id="${esc(id)}">${ic('folder')}เปิดโฟลเดอร์นี้</button>` : ''}</section>
    ${a.length ? `<section class="card ovc"><h2>${here ? 'โฟลเดอร์ข้างใน' : 'โฟลเดอร์ชั้นบนสุด'}</h2><div>${dirRows(a.slice(0, S.lim), r.mb)}</div></section>${h.rest(a)}` : ''}
    ${mine.c ? `<h2 class="sec">ไฟล์ที่วางอยู่ตรงนี้ ${num(mine.c)} ไฟล์ ${sz(mine.mb)}</h2>${files.length ? (mine.c > files.length ? `<p class="mute sm">แสดง ${num(files.length)} ไฟล์ที่ใหญ่ที่สุด</p>` : '') + h.list(files, { plain: 1, norot: 1 }) : ''}` : ''}${!a.length && !mine.c ? h.empty('folder', 'ไม่มีไฟล์ของคุณในนี้', 'ไฟล์ที่คนอื่นเป็นเจ้าของไม่กินพื้นที่ของคุณ') : ''}${foot(r)}`;
  }
  function byUse() {
    const a = hot(); return ranges() + `<p class="note ovn">นับไฟล์ที่ถูกเปิด แก้ หรือเพิ่มใน ${S.days === 365 ? '1 ปี' : S.days + ' วัน'}ที่ผ่านมา Google ไม่บอกจำนวนครั้งที่เปิด หนึ่งไฟล์จึงนับหนึ่งครั้ง</p>` + (a.length ? `<section class="card ovc"><div>${useRows(a.slice(0, S.lim))}</div></section>${h.rest(a)}` : h.empty('folder', 'ไม่มีไฟล์ถูกแตะในช่วงนี้', 'ลองเลือกช่วงเวลาที่นานขึ้น'));
  }
  return {
    page() { fresh(); const r = get(), t = S.tab.sum, nav = t === 'size' ? '' : `<nav class="crumb" aria-label="ตำแหน่ง"><button data-act="root">ไฟล์</button>${ic('right')}<b>ภาพรวม</b></nav>`; if (!r.c && !r.theirs) return nav + h.empty('folder', 'ยังไม่มีไฟล์', 'เพิ่มไฟล์แล้วภาพรวมจะมาอยู่ตรงนี้'); return nav + (t === 'size' ? bySize(r) : t === 'use' ? byUse() : all(r)); },
    /** ขึ้นหนึ่งชั้น คืน false เมื่ออยู่บนสุดแล้ว */
    up() { if (S.tab.sum !== 'size' || !S.od) return false; const n = by(S.od); S.od = n && n.p || 0; S.lim = 120; return true; },
    acts: { ovdir: (b, id) => { const d = b.dataset.id; S.od = d || 0; S.tab.sum = 'size'; S.lim = 120; h.render(true); }, ovdays: b => { S.days = +b.dataset.d; h.render(); } }
  };
}
const X = { scan, under, used, quota, createOverview };
if (typeof module !== 'undefined') module.exports = X; else root.DeskOverview = X;
})(typeof window === 'undefined' ? globalThis : window);
