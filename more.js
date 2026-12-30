/* more.js — ส่วนที่ทำให้ใช้แทนหน้าเว็บของ Google Drive ได้ครบขึ้น: แชร์ ลิงก์ ทางลัด แชร์กับฉัน เวอร์ชัน ความคิดเห็น รายละเอียด แปลงไฟล์ รูปย่อ และตัวกรองค้นหา
   ไฟล์นี้มีแต่หน้าจอ ทุกคำสั่งที่แก้ Drive เรียกผ่าน ops ใน drive.js ซึ่งตรวจล็อกและเจ้าของกับ Drive สด */
(function (root) {
const G = 'application/vnd.google-apps.', DAY = 864e5, HOUR = 36e5;
const ICONS = { linkto: '<path d="M4 20v-4a6 6 0 0 1 6-6h9M14 5l5 5-5 5"/>', url: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.500 1.500M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.500-1.500"/>', chat: '<path d="M4 5h16v11H11l-4 4v-4H4zM8 9.500h8M8 12.500h5"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>', people: '<circle cx="9" cy="9" r="3.500"/><path d="M2.500 20c0-7 13-7 13 0M16 5.800a3.500 3.500 0 0 1 0 6.400M18 14.800c2.200.700 3.500 2.300 3.500 5.200"/>', swap: '<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>' };
const ROLE = [['reader', 'ดูอย่างเดียว'], ['commenter', 'แสดงความคิดเห็น'], ['writer', 'แก้ไขได้']];

/** แยกอีเมลที่คั่นด้วยเว้นวรรค จุลภาค หรือขึ้นบรรทัดใหม่  คืน { ok, bad } */
function emails(s) { const a = [...new Set(String(s || '').split(/[\s,;]+/).filter(Boolean).map(x => x.toLowerCase()))], good = x => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(x); return { ok: a.filter(good), bad: a.filter(x => !good(x)) }; }
/** ไฟล์นี้แปลงเป็นไฟล์ Google ชนิดไหนได้ · null = แปลงไม่ได้ */
function target(f) {
  const m = f.mimeType || '', x = ((/\.([a-z0-9]+)$/i.exec(f.name || '') || [])[1] || '').toLowerCase(); if (m.startsWith(G)) return null;
  if (/wordprocessingml|msword|opendocument\.text|rtf/.test(m) || m === 'text/plain' || m === 'text/html' || /^(docx?|odt|rtf|txt)$/.test(x)) return ['document', 'Google Docs'];
  if (/spreadsheetml|ms-excel|opendocument\.spreadsheet|csv|tab-separated/.test(m) || /^(xlsx?|xlsm|ods|csv|tsv)$/.test(x)) return ['spreadsheet', 'Google Sheets'];
  if (/presentationml|ms-powerpoint|opendocument\.presentation/.test(m) || /^(pptx?|odp)$/.test(x)) return ['presentation', 'Google Slides'];
  if (m === 'application/pdf' || /^image\/(png|jpe?g|gif)$/.test(m)) return ['document', 'Google Docs']; return null;
}
const FILTER = () => ({ own: '', age: '', at: '', star: '' }), active = f => Object.values(f).some(Boolean);
/** ตัวกรองค้นหา   chain(n) = โฟลเดอร์ทุกชั้นรวมตัวเอง  cat(n) = รหัสหมวด */
function sift(list, f, { chain, cat, now = Date.now() }) {
  return list.filter(n => (!f.own || (f.own === 'me') === (n.own === 'me')) && (!f.star || n.star) && (!f.age || now - n.at <= f.age * DAY)
    && (!f.at || (f.at === 'mine' ? !n.x : f.at === 'shared' ? n.sh && n.own !== 'me' || n.x : f.at.startsWith('d:') ? n.id !== f.at.slice(2) && chain(n).some(x => x.id === f.at.slice(2)) : cat(n) === f.at.slice(2))));
}

function createMore(o) {
  const { $, $$, esc, ic, by, raw, dlg, shut, cancel, toast, run, fail, drive, ops, fresh, note, when, many, send, S, render, chain, catOf, cats, ctx, isOpen, off, why, isSys, path } = o;
  const here = id => isOpen() && ctx().id === id, sel = (id, v, a) => `<select id="${id}">${a.map(r => `<option value="${r[0]}"${r[0] === v ? ' selected' : ''}>${r[1]}</option>`).join('')}</select>`, wait = t => `<p class="mute load"><i class="spin"></i>${t}</p>`;
  const stamp = t => new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }), size = b => !b ? '' : b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
  const oops = (e, s = '#err') => { const x = $(s); if (x) x.textContent = e.message; if (e.status === 401 || !x) fail(e); };
  const one = (f, b) => ({ done: [{ before: b || f, after: f }], failed: [] });

  /* ---------- เมนูของไฟล์ ---------- */
  const EXTRA = n => { const leaf = n.t !== 'folder' && n.t !== 'link', c = leaf && target(raw(n.id) || {}), w = why(n), ro = off(); return [
    ['url', 'url', 'คัดลอกลิงก์', 0], ['link', 'linkto', 'สร้างทางลัด', ro], ...(leaf ? [['ver', 'clock', 'เวอร์ชัน', w], ['talk', 'chat', 'ความคิดเห็น', 0]] : []), ...(c ? [['conv', 'swap', 'แปลงเป็น ' + c[1], ro]] : []), ['info', 'info', 'รายละเอียด', 0]]; };
  const acts = n => `<h3 class="moreh">เพิ่มเติม</h3><div class="acts2">${EXTRA(n).map(a => `<button data-act="do" data-do="${a[0]}"${a[3] ? ' disabled' : ''}>${ic(a[1])}${a[2]}</button>`).join('')}</div>`;

  /* ---------- แชร์ ---------- */
  let people = [], link = '', going = null;
  const wide = n => n.t === 'folder' ? 'ของทุกอย่างในโฟลเดอร์นี้' : 'ข้อมูลในไฟล์นี้', app = n => n.lk ? `“${n.n}” เป็นที่เก็บข้อมูลของแอปที่ใช้งานจริง` : `ใน “${n.n}” มีที่เก็บข้อมูลของแอปที่ใช้งานจริง`;
  const giveable = n => n.t !== 'folder' && n.t !== 'link' && !why(n);
  const nameOf = id => { const p = people.find(p => p.id === id) || {}; return p.emailAddress || p.displayName || 'บัญชีนี้'; }, shutTell = n => [`${app(n)} ถ้าแอปนั้นอ่านข้อมูลผ่านลิงก์นี้ ปิดแล้วแอปจะหยุดทำงาน`, 'ยืนยันปิดลิงก์'];
  /** คำเตือนอยู่ท้ายกล่อง ไม่เปิดกล่องใหม่ สิ่งที่พิมพ์ไว้จึงไม่หาย  go ทำงานเมื่อกดยืนยันเท่านั้น */
  function ask(text, yes, go) { const x = $('#sure'); if (!x) return; going = go; x.innerHTML = `<p>${esc(text)}</p><div class="row"><button type="button" class="btn q grow" data-act="sureno">ไม่ทำ</button><button type="button" class="btn grow" data-act="sureyes">${esc(yes)}</button></div>`; x.parentNode.classList.add('asking'); x.querySelector('button').focus(); }
  function unask() { const x = $('#sure'); going = null; if (x) { x.innerHTML = ''; x.parentNode.classList.remove('asking'); } }
  const roleOf = r => (ROLE.find(x => x[0] === r) || [0, r])[1];
  function permsHtml() { const a = people.filter(p => p.type !== 'anyone' && p.role !== 'owner'); return a.length ? a.map(p => p.pendingOwner ? `<div class="row pm">${ic('user')}<span class="grow">${esc(p.emailAddress || p.displayName || '')}<br><span class="mute sm">รอรับเป็นเจ้าของ ถ้าเขาไม่ได้รับอีเมล ให้คัดลอกลิงก์ไฟล์ส่งให้เขากดรับ</span></span><button type="button" class="btn q" data-act="keepown" data-p="${esc(p.id)}">ยกเลิกการโอน</button></div>` : `<div class="row pm">${ic('user')}<span class="grow">${esc(p.emailAddress || p.displayName || p.type)}</span><select data-ch="prole" data-p="${esc(p.id)}" aria-label="สิทธิ์ของ ${esc(p.emailAddress || p.displayName || '')}">${ROLE.map(r => `<option value="${r[0]}"${r[0] === p.role ? ' selected' : ''}>${r[1]}</option>`).join('')}${ROLE.some(r => r[0] === p.role) ? '' : `<option selected>${esc(p.role)}</option>`}</select><button type="button" class="icb" data-act="unshare" data-p="${esc(p.id)}" aria-label="เลิกแชร์กับ ${esc(p.emailAddress || p.displayName || '')}">${ic('x')}</button></div>`).join('') : '<p class="mute">ยังไม่ได้แชร์กับใคร</p>'; }
  const linkHtml = n => `<div class="row wrap">${sel('lrole', link, [['', 'เฉพาะคนที่เพิ่มไว้'], ...ROLE.map(r => [r[0], 'ทุกคนที่มีลิงก์ ' + r[1]])])}<button type="button" class="btn" data-act="linkset" id="linkset" disabled>เปลี่ยน</button></div><p class="sm mute" id="lnote">${link ? 'ตอนนี้ใครมีลิงก์ก็เปิดได้ โดยไม่ต้องเข้าสู่ระบบ' : 'ตอนนี้คนที่มีลิงก์แต่ไม่ได้อยู่ในรายชื่อจะเปิดไม่ได้'}</p>`;
  const giveHtml = n => !giveable(n) || people.some(p => p.pendingOwner) ? '' : `<details><summary>โอนเจ้าของไฟล์ให้คนอื่น</summary><div class="gv"><label>อีเมลของเจ้าของใหม่<input class="in" id="tomail" type="text" inputmode="email" autocapitalize="off" spellcheck="false" autocomplete="off" placeholder="name@example.com"></label><button type="button" class="btn q" data-act="give">ส่งคำขอโอน</button><p class="sm mute">อีกฝ่ายต้องกดรับก่อน จึงจะเปลี่ยนเจ้าของ บัญชี Google ส่วนตัวโอนให้บัญชีที่ทำงานหรือสถานศึกษาไม่ได้</p></div></details>`;
  async function share(ids) {
    const n = by(ids[0]), solo = ids.length === 1, sys = ids.map(by).filter(isSys); ctx({ id: n.id, ids }); going = null;
    dlg('แชร์ ' + esc(many(ids)), `${sys.length ? `<p class="note" style="margin:0">${solo ? n.lk ? 'รายการนี้เป็นไฟล์ระบบของแอปที่ใช้งานจริง' : 'มีไฟล์ระบบของแอปที่ใช้งานจริงอยู่ข้างใน' : `ในนี้มีไฟล์ระบบของแอปที่ใช้งานจริง ${sys.length} รายการ`} แอปจะถามยืนยันก่อนเปลี่ยนสิทธิ์</p>` : ''}${canSend() ? `<button type="button" class="btn q" data-act="send">${ic('share')}ส่งไป LINE หรือแอปอื่น</button><h3>ให้สิทธิ์ใน Drive</h3>` : ''}<label>อีเมล ใส่ได้หลายคน คั่นด้วยเว้นวรรค<input class="in" id="fmail" type="text" inputmode="email" autocapitalize="off" spellcheck="false" data-focus placeholder="name@example.com" autocomplete="off"></label><label>สิทธิ์${sel('frole', 'reader', ROLE)}</label><label>ข้อความถึงผู้รับ (ไม่ใส่ก็ได้)<input class="in" id="fmsg" maxlength="500" autocomplete="off"></label><button type="button" class="tog" role="switch" aria-checked="true" id="fnote" data-act="sharenote">ให้ Google ส่งอีเมลแจ้ง<i></i></button><p class="err" id="err" role="alert"></p>${solo ? `<h3>ลิงก์</h3><div id="plink">${wait('กำลังดูลิงก์')}</div><button type="button" class="btn q" data-act="do" data-do="url">${ic('url')}คัดลอกลิงก์</button><h3>คนที่เข้าถึงได้</h3><div id="perms">${wait('กำลังดูว่าแชร์กับใครอยู่')}</div><div id="give"></div>` : ''}`, '<div id="sure" role="alert"></div>' + cancel + '<button class="btn">แชร์</button>', '', 'share');
    if (solo) await showPerms(n);
  }
  const paint = n => { if (!$('#perms')) return; $('#perms').innerHTML = permsHtml(); $('#plink').innerHTML = linkHtml(n); const g = $('#give'), t = $('#tomail'), was = t ? t.value : ''; g.innerHTML = giveHtml(n); if (was && $('#tomail')) { $('#tomail').value = was; g.firstElementChild.open = true; } };
  async function showPerms(n) {
    try { const a = await drive.permissions(n.id); if (!here(n.id) || !$('#perms')) return; people = a; link = (a.find(p => p.type === 'anyone') || { role: '' }).role; paint(n); }
    catch (e) { if (here(n.id) && $('#perms')) { $('#perms').innerHTML = `<p class="err">ดูรายชื่อที่แชร์ไม่ได้: ${esc(e.message)}</p>`; $('#plink').innerHTML = ''; } if (e.status === 401) fail(e); }
  }
  /** ทำกับสิทธิ์ แล้วอ่านรายชื่อจริงกลับมาแสดง  tell(n) = คำเตือนและชื่อปุ่ม ใช้กับไฟล์ระบบ หรือทุกไฟล์เมื่อ always */
  async function perm(b, fn, log, tell, always) {
    const n = by(ctx().id), go = async sure => { unask(); b.disabled = true; $('#err').textContent = ''; try { await fresh(); await fn(n, sure); note(log(n)); o.shared([n.id]); } catch (e) { if (e.reason === 'sure' && !sure && here(n.id)) { b.disabled = false; return ask(...tell(n), () => go(true)); } oops(e); } if (here(n.id)) await showPerms(n); };
    $('#err').textContent = ''; return always || isSys(n) ? ask(...tell(n), () => go(true)) : go(false);
  }
  async function submitShare(form) {
    const { ids } = ctx(), m = emails($('#fmail').value), role = $('#frole').value, b = form.querySelector('.df > .btn:last-child'), er = $('#err'); if (b.disabled) return; if (document.activeElement && document.activeElement.id === 'tomail') return give();
    if (m.bad.length) return er.textContent = `อีเมลนี้ไม่ถูกต้อง: ${m.bad.slice(0, 3).join(', ')}`; if (!m.ok.length) return er.textContent = 'ใส่อีเมลก่อน';
    er.textContent = ''; const who = m.ok.length > 1 ? m.ok.length + ' คน' : m.ok[0], what = many(ids), opt = { quiet: $('#fnote').getAttribute('aria-checked') !== 'true', message: $('#fmsg').value.trim() }, sys = ids.map(by).filter(isSys);
    const warn = () => ask(`${app(sys[0] || by(ids[0]))}${sys.length > 1 ? ` และยังมีอีก ${sys.length - 1} รายการ` : ''} ถ้าแชร์ ${m.ok.join(', ')} จะ${role === 'writer' ? 'เห็นและแก้' : 'เห็น'}${sys.length > 1 ? 'ข้อมูลเหล่านี้' : wide(sys[0] || by(ids[0]))}ได้`, 'ยืนยันแชร์', () => go(true));
    const go = async sure => { unask(); b.disabled = true;
      try { await fresh(); const r = await ops().shareMany(ids, m.ok, role, { ...opt, sure }); if (r.done.length) note(`แชร์ ${what} กับ ${m.ok.join(', ')}`); o.shared(ids); if (r.failed.length) { b.disabled = false; er.textContent = r.failed.slice(0, 3).map(x => `“${x.name}” ${x.error}`).join(' · '); return; } shut(); toast(`แชร์ ${what} กับ ${who} แล้ว`); }
      catch (e) { b.disabled = false; if (e.reason === 'sure' && !sure) return warn(); oops(e); } };
    return sys.length ? warn() : go(false);
  }
  function give() {
    const m = emails($('#tomail').value), er = $('#err'), b = $('#give [data-act=give]'); if (b.disabled) return; if (m.bad.length || m.ok.length > 1) return er.textContent = m.bad.length ? `อีเมลนี้ไม่ถูกต้อง: ${m.bad[0]}` : 'โอนให้ได้ครั้งละหนึ่งคน'; if (!m.ok.length) return er.textContent = 'ใส่อีเมลของเจ้าของใหม่ก่อน';
    const to = m.ok[0];
    return perm(b, async n => { await ops().transfer(n.id, to); $('#tomail') && ($('#tomail').value = ''); }, n => `ขอโอน “${n.n}” ให้ ${to}`,
      n => [`โอน “${n.n}” ให้ ${to}? เมื่อเขากดรับแล้ว ไฟล์จะย้ายออกจากไดรฟ์ของคุณและยกเลิกไม่ได้ คุณยังแก้ไขได้จนกว่าเขาจะถอนสิทธิ์ ก่อนเขากดรับยังยกเลิกได้`, 'ส่งคำขอโอน'], true);
  }
  const urls = ids => ids.map(i => by(i).url).filter(u => /^https:\/\/([\w-]+\.)*google\.com\//.test(u || ''));
  /* ---------- ส่งไปแอปอื่น เช่น LINE ด้วยแผ่นแชร์ของเครื่อง (download.js) ไม่เปลี่ยนสิทธิ์ใน Drive ---------- */
  const canSend = () => typeof navigator.share === 'function';
  async function sendOut(ids) {
    const n = by(ids[0]), solo = ids.length === 1, fs = ids.map(i => origin(by(i))), files = fs.every(f => o.down().can(f)), made = files ? [...new Set(fs.map(f => o.down().label(f)).filter(Boolean))] : [], b = (act, i, t, s, x = '') => `<button type="button" class="opt" data-act="${act}"${x}><span class="fi" style="--c:var(--fill)">${ic(i)}</span><span class="grow">${t}<br><span class="mute sm"${act === 'sendurl' ? ' id="sendwho"' : ''}>${s}</span></span></button>`; ctx({ id: n.id, ids });
    dlg('ส่ง ' + esc(many(ids)), (!files ? '' : made.length ? b('sendfile', 'share', 'ส่งเป็น PDF', 'เปิดดูได้ทุกเครื่อง', ' data-pdf="1"') + b('sendfile', 'share', 'ส่งเป็น ' + made.join(' / '), 'ให้คนรับแก้ต่อได้') : b('sendfile', 'share', 'ส่งตัวไฟล์', 'คนรับเปิดได้เลย ไม่ต้องมีสิทธิ์ใน Drive'))
      + (urls(ids).length ? b('sendurl', 'url', 'ส่งลิงก์', 'คนรับต้องมีสิทธิ์ใน Drive ถึงจะเปิดได้') : '') + '<p class="mute sm">เลือกแล้วจะเปิดหน้าต่างแชร์ของเครื่อง ให้เลือก LINE หรือแอปอื่น</p>');
    if (!solo || n.own !== 'me') return;
    try { const a = await drive.permissions(n.id), pub = a.some(p => p.type === 'anyone'); if (here(n.id) && $('#sendwho')) $('#sendwho').textContent = pub ? 'ทุกคนที่ได้ลิงก์เปิดได้' : 'ตอนนี้คนที่ไม่มีชื่อในรายการแชร์ยังเปิดไม่ได้ เปิดสิทธิ์ได้ที่ “แชร์”'; } catch (e) { console.warn('ดูสิทธิ์ของลิงก์ไม่ได้', e); if (e.status === 401) fail(e); }
  }
  async function sendUrl() { const u = urls(ctx().ids); try { await navigator.share(u.length > 1 ? { text: u.join('\n') } : { url: u[0] }); shut(); } catch (e) { if (e.name !== 'AbortError') { console.error(e); shut(); toast('เปิดแผ่นแชร์ไม่ได้: ' + e.message); } } }
  async function copyUrl(ids) { const u = urls(ids); if (!u.length) return toast('ไฟล์นี้ไม่มีลิงก์'); try { await navigator.clipboard.writeText(u.join('\n')); toast('คัดลอกลิงก์แล้ว คนที่ยังไม่มีสิทธิ์จะเปิดไม่ได้จนกว่าจะแชร์'); } catch (e) { console.warn(e); dlg('ลิงก์', `<p class="mute">เบราว์เซอร์ไม่ให้คัดลอกเอง แตะค้างที่ลิงก์เพื่อคัดลอก</p><textarea class="in" rows="${Math.min(6, u.length + 1)}" readonly aria-label="ลิงก์">${esc(u.join('\n'))}</textarea>`); } }

  /* ---------- ทางลัด ---------- */
  const follow = async n => { const open = t => t.t === 'folder' ? o.go('files', { dir: t.id, cat: null }) : o.view(t); if (by(n.to)) return open(by(n.to)); if (!n.to) return toast('อ่านปลายทางของทางลัดนี้ไม่ได้');
    try { toast('กำลังเปิดปลายทางของทางลัด', 0, 1); await fresh(); const f = await drive.get(n.to); if (f.trashed) return toast('ไฟล์ต้นทางอยู่ในถังขยะ'); extra.set(f.id, f); o.rebuild(); $('#toast').hidden = true; const t = by(f.id); t ? open(t) : toast('เปิดปลายทางของทางลัดนี้ในแอปไม่ได้'); }
    catch (e) { e.status === 404 ? toast('ไฟล์ต้นทางถูกลบ หรือเจ้าของเลิกแชร์แล้ว') : fail(e); } };
  const makeLinks = (ids, to) => { const d = by(to); return run('สร้างทางลัด', many(ids) + ' ไว้ที่ ' + (d ? d.n : 'ชั้นบนสุด'), async t => { const r = await ops().links(ids, o.real(to), t); r.done = r.done.map(x => ({ before: x.after, after: x.after })); return r; }); };

  /* ---------- แชร์กับฉัน: ของในโฟลเดอร์ที่แชร์โหลดเมื่อเปิด เก็บในหน่วยความจำของแท็บเท่านั้น ---------- */
  const extra = new Map(), state = new Map();
  async function load(id) { state.set(id, 'busy'); try { const a = await drive.listAll(`'${id}' in parents and trashed = false`); [...extra.values()].forEach(f => { if (f.parents && f.parents[0] === id) extra.delete(f.id); }); a.forEach(f => extra.set(f.id, { ...f, parents: f.parents && f.parents.length ? f.parents : [id] })); state.set(id, 'ok'); o.rebuild(); } catch (e) { state.set(id, e.message); if (e.status === 401) fail(e); } if (S.v === 'files' && S.dir === id) render(); }
  /** รายการที่จะดาวน์โหลดจริง: ทางลัดเปลี่ยนเป็นปลายทาง  โฟลเดอร์ของคนอื่นต้องอ่านให้ครบทุกชั้นก่อน ไม่งั้น zip จะขาดไฟล์โดยไม่บอก  คืน null เมื่ออ่านไม่ครบ */
  async function grab(ids) {
    const slow = ids.some(i => { const n = by(i); return n && (n.x || n.t === 'link'); }); if (!slow) return ids;
    try { toast('กำลังอ่านรายการที่จะดาวน์โหลด', 0, 1); await fresh(); const out = [], seen = new Set();
      for (const i of ids) { const n = by(i), t = n && n.t === 'link' ? n.to : i; if (!t) throw Error('อ่านปลายทางของทางลัดนี้ไม่ได้'); if (!o.raw(t)) { const f = await drive.get(t); if (f.trashed) throw Error('ไฟล์ต้นทางอยู่ในถังขยะ'); extra.set(t, f); } out.push(t); }
      const walk = out.filter(i => extra.has(i) || (by(i) || {}).x); for (const i of walk) { if (seen.has(i) || (extra.get(i) || o.raw(i)).mimeType !== 'application/vnd.google-apps.folder') continue; seen.add(i); await load(i); if (state.get(i) !== 'ok') throw Error('อ่านโฟลเดอร์ไม่ครบ จึงยังไม่ได้ดาวน์โหลด: ' + state.get(i)); if (extra.size > 6000) throw Error('โฟลเดอร์นี้มีไฟล์มากเกินไป เลือกโฟลเดอร์ที่เล็กกว่านี้'); extra.forEach(f => { if (f.parents && f.parents[0] === i) walk.push(f.id); }); }
      o.rebuild(); $('#toast').hidden = true; return out;
    } catch (e) { e.status === 404 ? toast('ไฟล์ต้นทางถูกลบ หรือเจ้าของเลิกแชร์แล้ว') : fail(e); return null; } }
  /** ไฟล์ที่ปุ่มดาวน์โหลดควรดูชนิด: ทางลัดใช้ชนิดของปลายทาง */
  const origin = n => { const f = o.raw(n.id); return f && n.t === 'link' ? { mimeType: (f.shortcutDetails || {}).targetMimeType || '' } : f; };
  /** คืนข้อความที่ต้องแสดงแทนรายการ · '' = โหลดแล้ว */
  function pending(d) { if (!d.x) return ''; const s = state.get(d.id); if (!s) load(d.id); if (!s || s === 'busy') return wait('กำลังดูของในโฟลเดอร์นี้'); return s === 'ok' ? '' : `<p class="err">เปิดโฟลเดอร์นี้ไม่ได้: ${esc(s)}</p><button class="btn q" data-act="extgo" data-to="${esc(d.id)}">ลองใหม่</button>`; }

  /* ---------- เวอร์ชัน ---------- */
  let revs = [];
  async function versions(n) {
    ctx({ id: n.id }); const f = raw(n.id) || {}, g = (f.mimeType || '').startsWith(G); revs = []; const side = 'side';
    dlg('เวอร์ชัน', `<p>${esc(n.n)}</p>${g ? `<p class="note">กู้คืนเวอร์ชันเก่าของไฟล์ Google ต้องทำในหน้าของ Google เอง กดเปิดไฟล์ แล้วเลือก ไฟล์ &gt; ประวัติเวอร์ชัน</p><button class="btn q" data-act="ext">${ic('ext')}เปิดไฟล์ใน Google</button>` : `<button class="btn" data-act="verup">${ic('up')}อัปโหลดเวอร์ชันใหม่</button><p class="sm mute">ไฟล์เดิมกลายเป็นเวอร์ชันก่อนหน้า ลิงก์และสิทธิ์ที่แชร์ไว้ไม่เปลี่ยน ปกติ Google เก็บเวอร์ชันเก่าไว้ 30 วัน ถ้าอยากเก็บนานกว่านั้นให้เปิด “เก็บถาวร”</p>`}<p class="err" id="err" role="alert"></p><div id="revs">${wait('กำลังดูเวอร์ชัน')}</div>`, '', side);
    try { const a = await drive.revisions(n.id); if (!here(n.id) || !$('#revs')) return; revs = a.reverse(); $('#revs').innerHTML = revs.map((r, i) => `<div class="card2"><b>${i ? stamp(r.modifiedTime) : 'ปัจจุบัน · ' + stamp(r.modifiedTime)}</b><span class="mute sm">${esc([r.lastModifyingUser && r.lastModifyingUser.displayName, size(+r.size)].filter(Boolean).join(' · '))}</span>${g ? '' : `<div class="row wrap">${i ? `<button class="btn q" data-act="verback" data-i="${i}">ใช้เวอร์ชันนี้</button>` : ''}<button class="btn q" data-act="versave" data-i="${i}">แยกเป็นไฟล์ใหม่</button></div>${i ? `<button class="tog" role="switch" aria-checked="${!!r.keepForever}" data-act="verkeep" data-i="${i}">เก็บถาวร<i></i></button>` : ''}`}</div>`).join('') || '<p class="mute">ไม่มีประวัติเวอร์ชัน</p>'; }
    catch (e) { if (here(n.id) && $('#revs')) $('#revs').innerHTML = `<p class="err">${e.status === 403 ? 'ดูเวอร์ชันได้เฉพาะไฟล์ที่คุณมีสิทธิ์แก้ไข' : esc(e.message)}</p>`; if (e.status === 401) fail(e); }
  }
  const pick = root.document && (() => { const i = document.createElement('input'); i.type = 'file'; i.hidden = true; i.id = 'verfile'; document.body.append(i); i.addEventListener('change', () => { const f = i.files[0], n = by(i.dataset.id); i.value = ''; if (f && n) replace(n, f); }); return i; })();
  const extOf = s => ((/\.([a-z0-9]{1,5})$/i.exec(s) || [])[1] || '').toLowerCase();
  function replace(n, f) { if (extOf(n.n) && extOf(n.n) !== extOf(f.name)) { const e = $('#err'); if (e) e.textContent = `ไฟล์เดิมเป็น .${extOf(n.n)} แต่ไฟล์ที่เลือกเป็น .${extOf(f.name) || 'ไม่มีนามสกุล'} เลือกไฟล์ชนิดเดียวกัน`; return; } shut(); return run('อัปโหลดเวอร์ชันใหม่ของ', `“${n.n}”`, async () => one(await put(n, f), raw(n.id))); }
  const put = async (n, blob) => send(await ops().replace(n.id, blob.size), blob, b => toast(`กำลังส่ง ${blob.size ? Math.min(100, Math.floor(b / blob.size * 100)) : 100}%`, 0, 1));
  const BIG = 300e6, tooBig = r => +r.size > BIG && (oops({ message: 'เวอร์ชันนี้ใหญ่เกิน 300 MB ทำในหน้าของ Drive แทน' }), true);

  /* ---------- ความคิดเห็น ---------- */
  let cs = [], reply = '';
  const say = (c, cls = '') => `<div class="say2 ${cls}"><b>${esc(c.author && c.author.displayName || 'ไม่ทราบชื่อ')}</b> <span class="mute sm">${stamp(c.createdTime)}</span><p>${esc(c.content || (c.action === 'resolve' ? 'ปิดเรื่องแล้ว' : c.action === 'reopen' ? 'เปิดเรื่องอีกครั้ง' : ''))}</p></div>`;
  function talkHtml(n) { const done = cs.filter(c => c.resolved), live = cs.filter(c => !c.resolved), no = off() || n.lk, card = c => `<div class="card2${c.resolved ? ' done' : ''}">${c.quotedFileContent && c.quotedFileContent.value ? `<p class="quote sm">${esc(c.quotedFileContent.value.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'))}</p>` : ''}${say(c)}${(c.replies || []).map(r => say(r, 're')).join('')}${no ? '' : reply === c.id ? `<form data-form="talk" data-c="${esc(c.id)}"><textarea class="in" rows="2" aria-label="ตอบ" id="retext"></textarea><div class="row"><button type="button" class="btn q" data-act="talkre" data-c="">ยกเลิก</button><button class="btn">ตอบ</button></div></form>` : `<div class="row wrap"><button type="button" class="btn q" data-act="talkre" data-c="${esc(c.id)}">ตอบ</button><button type="button" class="btn q" data-act="talkend" data-c="${esc(c.id)}" data-to="${c.resolved ? 'reopen' : 'resolve'}">${c.resolved ? 'เปิดอีกครั้ง' : 'ปิดเรื่อง'}</button></div>`}</div>`;
    return (live.map(card).join('') || '<p class="mute">ยังไม่มีความคิดเห็นที่เปิดอยู่</p>') + (done.length ? `<details><summary>ปิดแล้ว ${done.length} เรื่อง</summary>${done.map(card).join('')}</details>` : ''); }
  async function talk(n) { ctx({ id: n.id }); cs = []; reply = ''; const g = ((raw(n.id) || {}).mimeType || '').startsWith(G);
    dlg('ความคิดเห็น', `<p>${esc(n.n)}</p>${off() || n.lk ? '' : `<form data-form="talk" data-c=""><textarea class="in" rows="3" id="cotext" aria-label="ความคิดเห็นใหม่" placeholder="เขียนความคิดเห็น"></textarea><button class="btn">ส่ง</button></form>${g ? '' : '<p class="sm mute">ไฟล์ที่ไม่ใช่ของ Google เช่น PDF ความคิดเห็นจากแอปนี้อาจไม่ขึ้นในหน้าดูไฟล์ของ Drive</p>'}`}<p class="err" id="err" role="alert"></p><div id="talks">${wait('กำลังดูความคิดเห็น')}</div>`, '', 'side'); await talks(n); }
  async function talks(n) { try { const a = await drive.comments(n.id); if (!here(n.id) || !$('#talks')) return; cs = a.sort((x, y) => x.createdTime < y.createdTime ? 1 : -1); $('#talks').innerHTML = talkHtml(n); } catch (e) { if (here(n.id) && $('#talks')) $('#talks').innerHTML = `<p class="err">ดูความคิดเห็นไม่ได้: ${esc(e.message)}</p>`; if (e.status === 401) fail(e); } }
  async function speak(b, body, clear) { const n = by(ctx().id); if (b.disabled) return; b.disabled = true; $('#err').textContent = ''; try { await fresh(); await ops().comment(n.id, body); if (clear) clear.value = ''; reply = ''; if (here(n.id)) await talks(n); } catch (e) { oops(e); } b.disabled = false; }

  /* ---------- รายละเอียด ---------- */
  async function info(n) { ctx({ id: n.id }); dlg('รายละเอียด', `<p>${esc(n.n)}</p><div id="inf">${wait('กำลังดูรายละเอียด')}</div>`, '', 'side');
    try { const d = await drive.details(n.id); if (!here(n.id) || !$('#inf')) return; const w = why(n), lock = (d.contentRestrictions || []).find(x => x.readOnly), T = (k, t, on, no) => `<button type="button" class="tog" role="switch" aria-checked="${!!on}" data-act="infset" data-k="${k}"${w || no ? ' disabled' : ''}>${t}<i></i></button>`, nm = u => u && u.displayName ? esc(u.displayName) : 'ไม่มีข้อมูล';
      $('#inf').innerHTML = `<dl class="kv"><dt>อยู่ที่</dt><dd>${esc(path(n))}</dd><dt>สร้างเมื่อ</dt><dd>${stamp(d.createdTime)}</dd><dt>แก้ล่าสุดโดย</dt><dd>${nm(d.lastModifyingUser)}</dd><dt>คุณเปิดล่าสุด</dt><dd>${d.viewedByMeTime ? stamp(d.viewedByMeTime) : 'ไม่มีข้อมูล'}</dd>${d.sharingUser ? `<dt>แชร์ให้โดย</dt><dd>${nm(d.sharingUser)}</dd>` : ''}</dl><form data-form="info"><label>คำอธิบาย<textarea class="in" id="fdesc" rows="3" maxlength="4000"${w ? ' readonly' : ''}>${esc(d.description || '')}</textarea></label>${w ? '' : '<button class="btn">บันทึกคำอธิบาย</button>'}</form><p class="err" id="err" role="alert"></p>${n.t === 'link' ? '' : `<h3>การป้องกัน</h3>${n.t === 'folder' ? '' : T('locked', 'ล็อกไม่ให้แก้เนื้อหา', lock, lock && lock.systemRestricted) + T('noCopy', 'ห้ามผู้ดูดาวน์โหลด พิมพ์ และคัดลอก', d.copyRequiresWriterPermission)}${T('reshare', 'ให้คนที่แก้ไขได้แชร์ต่อได้', d.writersCanShare)}`}${w ? `<p class="mute sm">แก้ไม่ได้ เพราะ${esc(w)}</p>` : ''}`; }
    catch (e) { if (here(n.id) && $('#inf')) $('#inf').innerHTML = `<p class="err">ดูรายละเอียดไม่ได้: ${esc(e.message)}</p>`; if (e.status === 401) fail(e); } }
  async function save(b, body, msg) { const n = by(ctx().id); if (b.disabled) return false; b.disabled = true; $('#err').textContent = ''; let ok = false; try { await fresh(); o.put(await ops().meta(n.id, body)); note(`${msg} “${n.n}”`); ok = true; } catch (e) { oops(e); } b.disabled = false; return ok; }

  /* ---------- รูปย่อ: ลิงก์ของ Google อยู่ได้ไม่กี่ชั่วโมง โหลดไม่ได้ก็ใช้ไอคอนเดิม ---------- */
  const pics = new Map(), asked = new Map(), PIC = /^https:\/\/lh3\.googleusercontent\.com\//;
  const pic = n => { const p = n.id && pics.get(n.id); return p && Date.now() - p.at < HOUR && (/image|video/.test(n.t) || S.mode === 'grid' && /pdf|doc|sheet|slide|word/.test(n.t)) ? `<img src="${esc(p.u)}" alt="" referrerpolicy="no-referrer" loading="lazy" decoding="async">` : ''; };
  async function thumbs(dir) { if (Date.now() - (asked.get(dir) || 0) < HOUR || o.left() <= 0) return; asked.set(dir, Date.now()); try { const a = await drive.thumbs(dir); let k = 0; a.forEach(f => { if (PIC.test(f.thumbnailLink || '')) { pics.set(f.id, { u: f.thumbnailLink, at: Date.now() }); k++; } }); if (k) $$('#main .it[data-id]').forEach(e => { const n = by(e.dataset.id), b = e.querySelector('.fi'); if (n && b && pic(n)) b.outerHTML = o.badge(n); }); } catch (e) { asked.delete(dir); console.warn('ดูรูปย่อไม่ได้', e); } }
  const lost = img => { const it = img.closest('.it[data-id]'), n = it && by(it.dataset.id); if (!n) return; pics.delete(n.id); img.closest('.fi').outerHTML = o.badge(n); };

  /* ---------- ตัวกรองค้นหา ---------- */
  function bar() {
    const f = S.f, from = S.from && by(S.from.dir), s = (k, l, a) => `<select data-ch="f-${k}" aria-label="${l}"${f[k] ? ' class="on"' : ''}>${a.map(x => `<option value="${esc(x[0])}"${String(f[k]) === String(x[0]) ? ' selected' : ''}>${esc(x[1])}</option>`).join('')}</select>`;
    return `<div class="bar fbar">${s('own', 'เจ้าของ', [['', 'เจ้าของ: ทุกคน'], ['me', 'ของฉัน'], ['them', 'ของคนอื่น']])}${s('age', 'แก้ไขเมื่อ', [['', 'แก้เมื่อไรก็ได้'], [1, 'ใน 1 วัน'], [7, 'ใน 7 วัน'], [30, 'ใน 30 วัน'], [365, 'ใน 1 ปี']])}${s('at', 'อยู่ที่', [['', 'อยู่ที่ไหนก็ได้'], ...(from && from.t === 'folder' ? [['d:' + from.id, 'ใน ' + from.n]] : []), ['mine', 'ไดรฟ์ของฉัน'], ['shared', 'แชร์กับฉัน'], ...cats().map(c => ['c:' + c.id, 'หมวด ' + c.n])])}${s('star', 'ติดดาว', [['', 'ดาว: ทั้งหมด'], ['1', 'ติดดาวเท่านั้น']])}${active(f) ? `<button class="btn q" data-act="fclear">ล้างตัวกรอง</button>` : ''}</div>`;
  }
  const act = { share, send: sendOut, url: copyUrl, link: ids => o.move(ids, true), ver: ids => versions(by(ids[0])), talk: ids => talk(by(ids[0])), info: ids => info(by(ids[0])),
    conv: ids => { const n = by(ids[0]), t = target(raw(n.id) || {}); shut(); if (t) o.make('แปลงเป็น ' + t[1], `“${n.n}”`, () => ops().convert(n.id, G + t[0]), n.lk ? null : n.cat); } };
  const A = {
    send: () => sendOut(ctx().ids), sendurl: sendUrl, sendfile: b => { const { ids } = ctx(), pdf = !!b.dataset.pdf; shut(); grab(ids).then(a => a && o.down().send(a, pdf)); },
    shared: () => o.go('shared', { dir: 0, cat: null }), extgo: b => { state.delete(b.dataset.to); render(); }, fclear: () => { S.f = FILTER(); render(true); },
    sharenote: b => b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'),
    linkset: b => { const r = $('#lrole').value; perm(b, (n, s) => ops().shareLink(n.id, r, s), n => r ? `เปิดลิงก์ “${n.n}” ให้ทุกคนที่มีลิงก์ ${roleOf(r)}` : `ปิดลิงก์ “${n.n}”`,
      n => r ? [`${app(n)} ถ้าเปิดลิงก์ ใครมีลิงก์ก็${r === 'writer' ? 'เห็นและแก้' : 'เห็น'}${wide(n)}ได้ โดยไม่ต้องเข้าสู่ระบบ`, 'ยืนยันเปลี่ยนลิงก์'] : shutTell(n)); },
    sureyes: () => { const g = going; if (g) g(); }, sureno: () => { unask(); const n = by(ctx().id); if (n && ctx().ids && ctx().ids.length === 1) paint(n); }, give,
    keepown: b => perm(b, (n, s) => ops().keepOwner(n.id, b.dataset.p, s), n => `ยกเลิกการโอน “${n.n}”`, n => [`${app(n)} ยกเลิกคำขอโอนเจ้าของใช่ไหม`, 'ยกเลิกการโอน']),
    unshare: b => perm(b, (n, s) => ops().unshare(n.id, b.dataset.p, s), n => `เลิกแชร์ “${n.n}”`, n => [`${app(n)} ถ้าแอปนั้นใช้ ${nameOf(b.dataset.p)} อ่านข้อมูล ถอนแล้วแอปจะหยุดทำงาน`, 'ยืนยันถอนสิทธิ์']),
    verup: () => { pick.dataset.id = ctx().id; pick.click(); },
    verback: b => { const n = by(ctx().id), r = revs[b.dataset.i]; if (!r || tooBig(r)) return; shut(); run('กลับไปใช้เวอร์ชันเก่าของ', `“${n.n}”`, async () => one(await put(n, await ops().old(n.id, r.id)), raw(n.id))); },
    versave: b => { const n = by(ctx().id), r = revs[b.dataset.i], f = raw(n.id); if (!r || tooBig(r)) return; const x = extOf(n.n), name = (x ? n.n.slice(0, -x.length - 1) : n.n) + ` (เวอร์ชัน ${new Date(r.modifiedTime).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })})` + (x ? '.' + x : ''); shut(); run('สร้างไฟล์จากเวอร์ชัน', `“${name}”`, async () => { const file = new File([await ops().old(n.id, r.id)], name, { type: f.mimeType }); return one(await send(await ops().uploader().open(file, f.parents[0]), file, () => {})); }); },
    verkeep: async b => { const n = by(ctx().id), r = revs[b.dataset.i], on = !r.keepForever; if (b.disabled) return; b.disabled = true; $('#err').textContent = ''; try { await fresh(); await ops().keep(n.id, r.id, on); r.keepForever = on; b.setAttribute('aria-checked', on); } catch (e) { oops(e); } b.disabled = false; },
    talkre: b => { reply = b.dataset.c; $('#talks').innerHTML = talkHtml(by(ctx().id)); const t = $('#retext'); if (t) t.focus(); }, talkend: b => speak(b, { cid: b.dataset.c, action: b.dataset.to }),
    infset: async b => { const on = b.getAttribute('aria-checked') !== 'true', k = b.dataset.k; if (await save(b, { [k]: on }, (on ? 'เปิด' : 'ปิด') + ({ locked: 'การล็อกเนื้อหา', noCopy: 'การห้ามดาวน์โหลด', reshare: 'การแชร์ต่อ' })[k])) b.setAttribute('aria-checked', on); }
  };
  const submit = async (k, form) => { const b = form.querySelector('.btn:not([type=button])'); if (k === 'share') return submitShare(form); if (k === 'talk') { const t = form.querySelector('textarea'); return speak(b, { cid: form.dataset.c, text: t.value }, t); } if (k === 'info' && await save(b, { description: $('#fdesc').value }, 'แก้คำอธิบาย')) toast('บันทึกคำอธิบายแล้ว'); };
  function change(t) {
    if (t.id === 'lrole') { const v = t.value, n = by(ctx().id); $('#linkset').disabled = v === link; if (v !== link) $('#lnote').textContent = !v ? 'กด “เปลี่ยน” เพื่อปิดลิงก์ คนที่อยู่ในรายชื่อยังเปิดได้เหมือนเดิม' : (n.t === 'folder' ? 'ใครมีลิงก์จะเห็นของในโฟลเดอร์นี้ทั้งหมด รวมโฟลเดอร์ย่อย' : 'ใครมีลิงก์จะเปิดได้โดยไม่ต้องเข้าสู่ระบบ') + ' ตรวจว่าไม่มีข้อมูลผู้ป่วยก่อนกด “เปลี่ยน”'; return true; }
    const c = t.dataset.ch || ''; if (c === 'prole') { const v = t.value; perm(t, (n, s) => ops().setRole(n.id, t.dataset.p, v, s), n => `เปลี่ยนสิทธิ์ใน “${n.n}” เป็น ${roleOf(v)}`, n => [`${app(n)} ${v === 'writer' ? `ถ้าเปลี่ยน ${nameOf(t.dataset.p)} จะแก้${wide(n)}ได้` : `ถ้าแอปนั้นใช้ ${nameOf(t.dataset.p)} บันทึกข้อมูล เปลี่ยนแล้วแอปจะบันทึกไม่ได้`}`, 'ยืนยันเปลี่ยนสิทธิ์']); return true; }
    if (c.startsWith('f-')) { S.f[c.slice(2)] = t.value; S.lim = 120; render(true); return true; } return false;
  }
  return { acts, canSend, shutTell, has: k => Object.hasOwn(act, k), act: (k, ids) => act[k](ids), A, submit, change, follow, grab, real: origin, makeLinks, extra, pending, pic, thumbs, lost, bar, sift: a => sift(a, S.f, { chain, cat: n => (catOf(n) || {}).id }), filtering: () => active(S.f) };
}
const X = { createMore, ICONS, FILTER, emails, target, sift };
if (typeof module !== 'undefined') module.exports = X; else root.DeskMore = X;
})(typeof window === 'undefined' ? globalThis : window);
