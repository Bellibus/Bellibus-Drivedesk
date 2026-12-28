/* share.js — หน้า "แชร์ออกไป": ไฟล์ของเราที่ใครมีลิงก์ก็เปิดได้ หรือแชร์ให้ใครอยู่
   อ่านสิทธิ์สดจาก Drive ทุกครั้ง เก็บในหน่วยความจำของแท็บเท่านั้น ไม่ลงดัชนีในเครื่อง เพราะมีอีเมลของคนอื่น
   หน้านี้แสดงอย่างเดียว สิทธิ์เปลี่ยนเมื่อผู้ใช้กดเอง และทุกคำสั่งผ่าน ops ใน drive.js */
(function (root) {
const RANK = { reader: 1, commenter: 2, writer: 3 }, OLD = 5 * 6e4;
const DOES = { reader: 'ดูได้', commenter: 'แสดงความคิดเห็นได้', writer: 'แก้ไขได้' }, does = r => DOES[r] || r;
const isPub = p => p.type === 'anyone', rank = p => RANK[p.role] || 1;
/* คนเดียวกันใช้กุญแจเดียวกันทุกไฟล์ */
const key = p => p.type + '|' + (p.emailAddress || p.domain || p.id || '').toLowerCase();
const label = p => p.type === 'domain' ? 'ทุกคนใน ' + (p.domain || p.displayName || 'องค์กร') : p.emailAddress || p.displayName || 'บัญชีที่ไม่บอกชื่อ';

/** files = ไฟล์ของเราทั้งหมดพร้อมสิทธิ์
    สิทธิ์ที่ได้จากโฟลเดอร์แม่ไม่นับเป็นรายการใหม่ แต่นับรวมไว้ที่โฟลเดอร์ต้นทาง (inner)
    คืน pub, ppl = [{ f, ps, inner }] · who = [{ k, p, list }] · lost = แชร์อยู่แต่ Google ไม่บอกว่ากับใคร · pubAll, pplAll = จำนวนรวมของข้างใน */
function scan(files) {
  const map = new Map(files.map(f => [f.id, f])), perms = new Map(), lost = [];
  files.forEach(f => { if (f.shared && !f.permissions) lost.push(f); perms.set(f.id, (f.permissions || []).filter(p => p.role !== 'owner' && !p.deleted && p.view !== 'metadata')); });
  const up = f => map.get(f.parents && f.parents[0]);
  const fresh = f => { const u = up(f), has = new Map((u ? perms.get(u.id) : []).map(p => [key(p), rank(p)])); return perms.get(f.id).filter(p => !(has.get(key(p)) >= rank(p))); };
  const side = want => {
    const top = new Map(); let all = 0;
    files.forEach(f => { const ps = fresh(f).filter(want); if (ps.length) top.set(f.id, { f, ps, inner: 0 }); });
    files.forEach(f => { if (!perms.get(f.id).some(want)) return; all++; if (top.has(f.id)) return; for (let u = up(f), i = 0; u && i < 100; u = up(u), i++) if (top.has(u.id)) { top.get(u.id).inner++; break; } });
    const most = e => Math.max(...e.ps.map(p => rank(p) + (p.allowFileDiscovery ? 10 : 0)));
    return [[...top.values()].sort((a, b) => most(b) - most(a) || b.inner - a.inner || a.f.name.localeCompare(b.f.name, 'th', { numeric: true })), all];
  };
  const [pub, pubAll] = side(isPub), [ppl, pplAll] = side(p => !isPub(p)), who = new Map();
  ppl.forEach(e => e.ps.forEach(p => { const k = key(p); if (!who.has(k)) who.set(k, { k, p, list: [] }); who.get(k).list.push({ ...e, ps: [p] }); }));
  return { pub, ppl, lost, pubAll, pplAll, who: [...who.values()].sort((a, b) => b.list.length - a.list.length || label(a.p).localeCompare(label(b.p))) };
}

/** หน้าจอ   h = ตัวช่วยจาก app.js */
function createShare(h) {
  const { esc, ic, S, by } = h, num = n => n.toLocaleString('th-TH'), google = u => /^https:\/\/([\w-]+\.)*google\.com\//.test(u || '');
  let files = null, res = null, at = 0, busy = null, err = '', again = false, epoch = 0;
  const show = () => { if (S.v === 'out') h.render(); };
  const set = a => { files = a; res = scan(a); };
  /** อ่านใหม่ทั้งหมด รายการเดิมยังแสดงระหว่างรอ อ่านไม่ครบ = ไม่ใช้ผลนั้น  สิทธิ์เปลี่ยนระหว่างอ่าน = อ่านอีกรอบ */
  function load() {
    if (busy) { again = true; return busy; } err = ''; const mine = epoch;
    return busy = (async () => {
      try { const a = await h.drive.sharing(n => { const e = h.$('#outn'); if (e) e.textContent = `ดูแล้ว ${num(n)} รายการ`; }); if (mine === epoch && !(again && files)) { set(a); at = Date.now(); } }
      catch (e) { if (mine === epoch) { err = e.message; again = false; if (e.status === 401) h.fail(e); else console.warn('อ่านรายการที่แชร์ไม่ได้', e); } }
      busy = null; if (again) { again = false; load(); } show();
    })();
  }
  /** สิทธิ์ของรายการนี้เพิ่งเปลี่ยน: อ่านเฉพาะรายการนั้น  โฟลเดอร์มีผลถึงของข้างใน จึงอ่านใหม่ทั้งหมดด้วย */
  async function changed(ids) {
    if (!files && !busy) return; if (busy) again = true; if (!files) return;
    try { const got = new Map(); for (const i of ids) got.set(i, await h.drive.permissions(i)); set(files.map(f => got.has(f.id) ? { ...f, permissions: got.get(f.id), shared: got.get(f.id).length > 1 } : f)); if (ids.some(i => !files.some(f => f.id === i) || (by(i) || {}).t === 'folder')) load(); show(); }
    catch (e) { at = 0; if (e.status === 401) h.fail(e); else { console.warn('อ่านสิทธิ์ที่เพิ่งเปลี่ยนไม่ได้ อ่านใหม่ทั้งหมด', e); load(); show(); } }
  }

  const chip = (t, c = '') => `<span class="rw ${c}">${esc(t)}</span>`;
  const chips = e => e.ps.slice(0, 4).map(p => isPub(p) ? chip((p.allowFileDiscovery ? 'ใครก็ค้นเจอและ' : 'ใครมีลิงก์ก็') + does(p.role), p.role === 'writer' || p.allowFileDiscovery ? 'w-pub' : 'w-dup') : chip(`${label(p)} ${does(p.role)}`)).join('') + (e.ps.length > 4 ? chip(`และอีก ${num(e.ps.length - 4)} คน`) : '') + (e.inner ? chip(`รวมของข้างใน ${num(e.inner)} รายการ`) : '');
  function row(e, close) {
    const f = e.f, n = by(f.id), w = n ? h.whyShare(n) : 'อยู่นอกส่วนที่แอปจัดการ', b = (act, i, t) => `<button class="btn q" data-act="${act}" data-id="${esc(f.id)}">${ic(i)}${t}</button>`, out = google(f.webViewLink) ? `<a class="btn q" href="${esc(f.webViewLink)}" target="_blank" rel="noopener noreferrer">${ic('ext')}เปิดใน Drive</a>` : '';
    return `<section class="card rotc">${n ? h.item(n, { path: 1, norot: 1, plain: 1 }) : `<div class="it">${h.badge({ t: h.kind(f) })}<div class="grow"><div class="nm">${esc(f.name)}</div></div></div>`}<div class="rws">${chips(e)}${n && n.ia ? chip('อยู่ในคลังเก็บ แต่ยังเปิดได้') : ''}</div>${w ? `<p class="mute sm outw">เปลี่ยนสิทธิ์ในแอปไม่ได้ เพราะ${esc(w)}</p>` : ''}<div class="rbs">${w ? out : (close ? b('outclose', 'lock', 'ปิดลิงก์') : '') + b('outsee', 'people', 'ดูและแก้สิทธิ์')}</div></section>`;
  }
  const cards = (a, close) => `<div class="rots">${a.slice(0, S.lim).map(e => row(e, close)).join('')}</div>` + h.rest(a);
  const lost = r => r.lost.length ? `<h2 class="sec">แชร์อยู่ แต่ Google ไม่บอกว่ากับใคร ${num(r.lost.length)} รายการ</h2>` + cards(r.lost.map(f => ({ f, ps: [], inner: 0 }))) : '';
  const head = (t, s) => `<section class="card rothd"><div class="grow"><h2>${t}</h2><p class="mute sm">${s}</p></div><button class="btn q" data-act="outscan"${busy ? ' disabled' : ''}>${ic('sync')}${busy ? 'กำลังตรวจ' : 'ตรวจใหม่'}</button></section>`;
  const PART = {
    pub: r => head(r.pub.length ? `เปิดสาธารณะ ${num(r.pub.length)} รายการ` : 'ไม่พบไฟล์ที่เปิดสาธารณะ', r.pub.length ? `${r.pubAll > r.pub.length ? `นับของข้างในโฟลเดอร์ด้วยเป็น ${num(r.pubAll)} รายการ ` : ''}ใครได้ลิงก์ไปก็เปิดได้โดยไม่ต้องเข้าสู่ระบบ แอปไม่ปิดให้เอง` : 'ไม่มีไฟล์ของคุณที่คนมีลิงก์เปิดได้โดยไม่ต้องมีชื่ออยู่ในรายการแชร์') + cards(r.pub, true) + lost(r),
    ppl: r => head(r.ppl.length ? `แชร์ให้บางคน ${num(r.ppl.length)} รายการ` : 'ไม่ได้แชร์ให้ใคร', r.ppl.length ? `${r.pplAll > r.ppl.length ? `นับของข้างในโฟลเดอร์ด้วยเป็น ${num(r.pplAll)} รายการ ` : ''}เปิดได้เฉพาะคนที่มีชื่ออยู่` : 'ไม่มีไฟล์ของคุณที่แชร์ให้คนอื่นเป็นรายคน') + cards(r.ppl) + lost(r),
    who: r => {
      const x = r.who.find(x => x.k === S.who); if (x) return `<div class="bar"><button class="btn q" data-act="outwho" data-k="">${ic('back')}ทุกคน</button></div>` + head(esc(label(x.p)), `${x.p.displayName && x.p.displayName !== label(x.p) ? esc(x.p.displayName) + ' · ' : ''}แชร์ให้โดยตรง ${num(x.list.length)} รายการ`) + cards(x.list);
      return head(r.who.length ? `แชร์ให้ ${num(r.who.length)} คนหรือกลุ่ม` : 'ไม่ได้แชร์ให้ใคร', r.who.length ? 'แตะชื่อเพื่อดูว่าเขาเปิดอะไรได้บ้าง ยังไม่นับไฟล์ที่เปิดสาธารณะ' : 'ยังไม่มีชื่อใครในไฟล์ของคุณ') + r.who.slice(0, S.lim).map(x => `<button class="opt" data-act="outwho" data-k="${esc(x.k)}"><span class="fi" style="--c:var(--fill)">${ic(x.p.type === 'user' ? 'user' : 'people')}</span><span class="grow outp">${esc(label(x.p))}<br><span class="mute sm">${num(x.list.length)} รายการ${x.list.some(e => e.ps[0].role === 'writer') ? ' มีที่แก้ไขได้' : ''}</span></span>${ic('right')}</button>`).join('') + h.rest(r.who);
    }
  };
  function page() {
    if (!busy && !err && (!files || Date.now() - at > OLD)) load();
    const nav = `<nav class="crumb" aria-label="ตำแหน่ง"><button data-act="root">ไฟล์</button>${ic('right')}<b>แชร์ออกไป</b></nav>`, bad = err ? `<p class="err">ตรวจไม่สำเร็จ${files ? ' รายการนี้เป็นของรอบก่อน' : ''}: ${esc(err)}</p><button class="btn q" data-act="outscan">ลองใหม่</button>` : '';
    if (!res) return nav + (bad || `<p class="mute load"><i class="spin"></i>กำลังตรวจสิทธิ์ของทุกไฟล์ <span id="outn"></span></p>`);
    return nav + bad + (PART[S.tab.out] || PART.pub)(res) + '<p class="mute sm outf">ตรวจเฉพาะไฟล์ที่คุณเป็นเจ้าของ ไฟล์ Google ที่เคยสั่ง “เผยแพร่ไปยังเว็บ” ไม่อยู่ในรายการนี้</p>';
  }
  /** ปิดลิงก์แล้วย้อนกลับได้ คนที่มีชื่ออยู่ยังเปิดได้เหมือนเดิม */
  const flip = (id, role, was, sure) => { const n = by(id); if (!n || h.blocked([id], h.whyShare)) return; return h.run(role ? 'เปิดลิงก์' : 'ปิดลิงก์', `“${n.n}”`, async () => { const f = h.raw(id); await h.ops().shareLink(id, role, sure); await changed([id]); return { done: [{ before: f, after: { ...f, shared: role ? true : (files.find(x => x.id === id) || f).shared } }], failed: [] }; }, { ids: [id], undo: role ? null : () => flip(id, was, '', sure) }); };
  /* ไฟล์ระบบ: บอกผลที่จะตามมาก่อน แล้วรอให้กดยืนยัน */
  const close = id => { const e = res && res.pub.find(x => x.f.id === id), n = by(id); if (!e || !n) return; if (!h.isSys(n)) return flip(id, '', e.ps[0].role); const [t, yes] = h.shutTell(n); h.dlg(`ปิดลิงก์ “${esc(n.n)}”`, `<p>${esc(t)}</p>`, `<button type="button" class="btn q" data-act="close">ไม่ทำ</button><button type="button" class="btn" data-act="outsure" data-id="${esc(id)}">${yes}</button>`); };
  return {
    page, changed, forget() { files = res = null; at = 0; err = ''; epoch++; },
    acts: { outscan: async () => { try { await h.fresh(); } catch (e) { return h.fail(e); } load(); show(); }, outwho: b => { S.who = b.dataset.k; S.lim = 120; h.render(true); }, outsee: (b, id) => h.share(id),
      outclose: (b, id) => close(id), outsure: (b, id) => { const e = res && res.pub.find(x => x.f.id === id); h.shut(); if (e) flip(id, '', e.ps[0].role, true); } }
  };
}
const X = { scan, label, createShare };
if (typeof module !== 'undefined') module.exports = X; else root.DeskShare = X;
})(typeof window === 'undefined' ? globalThis : window);
