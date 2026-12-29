/* grab.js — โหลดไฟล์จากลิงก์ Drive ที่คนอื่นให้มา: วางลิงก์ สแกน QR ด้วยกล้อง หรืออ่าน QR จากรูป แล้วเลือกโหลดหรือโหลดทั้งหมด
   อ่านอย่างเดียว ไม่เพิ่มอะไรลง Drive ของผู้ใช้ และไม่จดลงดัชนี รายการอยู่ในหน่วยความจำของหน้านี้เท่านั้น
   ภาพจากกล้องและรูปอ่านในเครื่อง ไม่ส่งไปไหน */
(function (root) {
const G = 'application/vnd.google-apps.', FOLDER = G + 'folder', LINK = G + 'shortcut', MAXN = 5000, ID = /^[\w-]{10,}$/;
const ICONS = { qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 20h2M18 18h2v2"/>' };
class LinkError extends Error {}

/** แยกลิงก์จากข้อความที่วาง จะเป็นข้อความทั้งก้อนจากแชทก็ได้   ids = [{ id, key }] ของ Drive · other = ลิงก์แรกที่ไม่ใช่ Drive · pub = ลิงก์แบบเผยแพร่บนเว็บ ซึ่งไม่บอกรหัสไฟล์ */
function parse(text) {
  const out = { ids: [], other: '', pub: false }, seen = new Set();
  for (const m of String(text || '').matchAll(/https?:\/\/[^\s<>"'“”]+|\b(?:drive|docs)\.google\.com\/[^\s<>"'“”]+/gi)) {
    let u; try { u = new URL(/^http/i.test(m[0]) ? m[0] : 'https://' + m[0]); } catch (_) { continue; }
    if (/^(www\.)?google\.[a-z.]+$/.test(u.hostname) && u.pathname === '/url') { try { u = new URL(u.searchParams.get('q') || u.searchParams.get('url')); } catch (_) { continue; } }
    if (!/^(drive|docs|drive\.usercontent)\.google\.com$/.test(u.hostname)) { if (!out.other && /^https?:$/.test(u.protocol)) out.other = u.href; continue; }
    if (/\/d\/e\//.test(u.pathname)) { out.pub = true; continue; }
    const id = (/\/(?:folders|d)\/([\w-]+)/.exec(u.pathname) || [])[1] || u.searchParams.get('id') || ''; if (!ID.test(id)) { out.other ||= u.href; continue; }
    const key = u.searchParams.get('resourcekey') || ''; if (!seen.has(id)) { seen.add(id); out.ids.push({ id, key: /^[\w-]+$/.test(key) ? key : '' }); }
  }
  return out;
}

/** รายการของลิงก์ชุดหนึ่ง อ่านทีละโฟลเดอร์เมื่อเปิด   api = drive.linked(keys)   map ใช้กับ DeskDown.plan ได้ตรงๆ */
function createTree({ api, keys, pool, no = () => false }) {
  const map = new Map(), kids = new Map(), roots = [], picked = new Set(), busy = new Map();
  const learn = f => { if (f.resourceKey) keys.set(f.id, f.resourceKey); const s = f.shortcutDetails; if (s && s.targetResourceKey) keys.set(s.targetId, s.targetResourceKey); };
  /** ทางลัดใช้ปลายทางแทน ยกเว้นปลายทางอยู่ในรายการแล้ว ซึ่งรวมกรณีชี้กลับขึ้นไปหาโฟลเดอร์ที่ครอบอยู่ */
  const real = f => { const s = f.shortcutDetails; return f.mimeType === LINK && s && s.targetId && !map.has(s.targetId) ? { id: s.targetId, name: f.name, mimeType: s.targetMimeType, modifiedTime: f.modifiedTime } : f; };
  async function open(list) {
    const r = await pool(list, async x => { if (x.key) keys.set(x.id, x.key); const f = await api.get(x.id); if (f.trashed) throw new LinkError('อยู่ในถังขยะแล้ว'); return f; }, 4), bad = [];
    for (const x of r) { if (x.error) { if (x.error.status === 401) throw x.error; bad.push(why(x.error)); continue; } learn(x.value); let f = real(x.value); if (map.has(f.id)) continue; map.set(f.id, { ...f, parents: [] }); roots.push(f.id); }
    return bad;
  }
  function read(id) {
    if (kids.has(id)) return Promise.resolve(kids.get(id)); if (busy.has(id)) return busy.get(id);
    const p = (async () => {
      const a = await api.list(id), out = []; a.forEach(learn);
      // ไฟล์จริงก่อนทางลัด ไฟล์เดียวกันจึงไม่ถูกทางลัดแย่งชื่อไป
      for (const x of [...a].sort((x, y) => (x.mimeType === LINK) - (y.mimeType === LINK))) { const f = real(x); if (map.has(f.id)) continue; map.set(f.id, { ...f, parents: [id] }); out.push(f.id); }
      const w = i => map.get(i); out.sort((x, y) => (w(y).mimeType === FOLDER) - (w(x).mimeType === FOLDER) || w(x).name.localeCompare(w(y).name, 'th', { numeric: true })); kids.set(id, out); return out;
    })().finally(() => busy.delete(id));
    busy.set(id, p); return p;
  }
  /** อ่านโฟลเดอร์ให้ครบทุกชั้นก่อนโหลด อ่านไม่ครบ = โยน error ไม่ให้ได้ zip ที่ขาดไฟล์โดยไม่บอก */
  async function whole(ids, on, alive = () => true) {
    let next = ids.filter(i => map.get(i).mimeType === FOLDER), n = ids.length;
    while (next.length) { const r = await pool(next, async i => { if (!alive()) return []; const a = await read(i); n += a.length; on && on(n); if (n > MAXN + 1000) throw new LinkError(`มีไฟล์มากกว่า ${MAXN.toLocaleString('th-TH')} ไฟล์ เลือกโฟลเดอร์ที่เล็กกว่านี้`); return a; }, 4), e = r.find(x => x.error); if (e) throw e.error; next = r.flatMap(x => x.value).filter(i => map.get(i).mimeType === FOLDER); }
  }
  const up = id => map.get(id).parents[0], held = id => { for (let i = id; i; i = up(i)) if (picked.has(i)) return i; return ''; };
  const under = (id, top) => { for (let i = up(id); i; i = up(i)) if (i === top) return true; return false; };
  /** ติ๊กโฟลเดอร์ = ทุกอย่างข้างใน · เอาไฟล์เดียวออกจากโฟลเดอร์ที่ติ๊กไว้ = เหลือของอื่นในโฟลเดอร์นั้นที่ยังติ๊กอยู่ */
  function toggle(id) {
    const h = held(id); if (!h) { [...picked].forEach(i => under(i, id) && picked.delete(i)); picked.add(id); return; }
    picked.delete(h); for (let i = id; i !== h; i = up(i)) kids.get(up(i)).forEach(k => k !== i && !no(map.get(k)) && picked.add(k));
  }
  return { map, kids, roots, picked, open, read, whole, up, toggle, on: id => !!held(id), some: id => [...picked].some(i => under(i, id)) };
}
const why = e => e.status === 404 ? 'เปิดลิงก์ไม่ได้ ลิงก์นี้ยังไม่ได้เปิดให้บัญชีของคุณ หรือไฟล์ถูกลบแล้ว ขอให้เจ้าของเปิดเป็น “ทุกคนที่มีลิงก์”' : e.message;

/* ---------- หน้าจอ ---------- */
function createGrab(h) {
  const { $, esc, ic, dlg, shut, drive, down } = h, num = n => n.toLocaleString('th-TH');
  let text = '', tree = null, own = null, at = '', bad = [], pdf = false, seq = 0, cam = null, qr = null; const here = n => n === seq && h.isOpen();
  const no = f => f.mimeType === FOLDER ? '' : root.DeskDown.how(f).no || '', wait = t => `<p class="mute load" role="status"><i class="spin"></i><span id="lkw">${t}</span></p>`;
  const stop = () => { if (cam) { cam.getTracks().forEach(t => t.stop()); cam = null; } }; $('#dlg').addEventListener('close', () => { stop(); seq++; }); document.addEventListener('visibilitychange', () => { if (document.hidden && cam) { stop(); ask('กล้องหยุดตอนสลับไปแอปอื่น กดสแกนอีกครั้ง'); } });

  /** หน้าแรก: ช่องวางลิงก์   err = เหตุผลที่ยังเปิดไม่ได้   go = ลิงก์ที่ต้องให้ผู้ใช้เปิดเอง */
  function ask(err = '', go = '') {
    stop(); seq++;
    dlg('โหลดจากลิงก์', `<p class="mute" style="margin:0">ใช้กับลิงก์ Google Drive ที่คนอื่นส่งมา เลือกโหลดบางไฟล์หรือทั้งหมดได้</p><label>ลิงก์<textarea class="in" id="lkurl" rows="2" autocapitalize="off" autocomplete="off" spellcheck="false" inputmode="url" placeholder="https://drive.google.com/...">${esc(text)}</textarea></label><p class="err" id="err" role="alert">${esc(err)}</p>${go ? `<a class="btn q" href="${esc(go)}" target="_blank" rel="noopener noreferrer">${ic('ext')}เปิดลิงก์</a>` : ''}<div class="acts2 lk3">${navigator.clipboard && navigator.clipboard.readText ? `<button type="button" data-act="lkpaste">${ic('copy')}วางลิงก์</button>` : ''}<button type="button" data-act="lkscan">${ic('qr')}สแกน QR</button><button type="button" data-act="lkpic">${ic('image')}QR จากรูป</button></div><input type="file" id="lkfile" accept="image/*" hidden>`, h.cancel + '<button class="btn">ดูไฟล์</button>', '', 'link');
  }
  /** รับข้อความจากทุกทาง */
  function take(t, from = '') {
    text = String(t || '').trim(); const p = parse(text); if (p.ids.length) return load(p.ids);
    if (p.pub) return ask('ลิงก์นี้เป็นแบบเผยแพร่บนเว็บ ดูได้อย่างเดียว ขอลิงก์แชร์ปกติจากเจ้าของ');
    if (p.other) return ask(`ลิงก์นี้ไปที่ ${new URL(p.other).hostname} ไม่ใช่ Google Drive โดยตรง ถ้าเป็นลิงก์ย่อ ให้เปิดลิงก์ แล้วคัดลอกลิงก์จากหน้า Drive มาวางที่นี่`, p.other);
    ask(from ? `QR นี้ไม่ใช่ลิงก์: ${text.slice(0, 80)}` : text ? 'ไม่พบลิงก์ในข้อความนี้' : 'วางลิงก์ก่อน');
  }
  async function load(ids) {
    stop(); const me = ++seq; dlg('โหลดจากลิงก์', wait('กำลังเปิดลิงก์'), h.cancel);
    try {
      await h.fresh(); const keys = new Map(), api = drive.linked(keys), t = createTree({ api, keys, pool: h.pool, no }); t.api = api; const b = await t.open(ids); if (!here(me)) return;
      if (!t.roots.length) return ask(b[0]); tree = t; own = h.shelf(); bad = b; pdf = false; at = ''; const only = t.roots.length === 1 && t.map.get(t.roots[0]); if (only && only.mimeType !== FOLDER && !no(only)) t.picked.add(only.id);
      await into(only && only.mimeType === FOLDER ? only.id : '');
    } catch (e) { if (here(me)) { ask(why(e)); if (e.status === 401) h.fail(e); } }
  }
  const items = () => at ? tree.kids.get(at) || [] : tree.roots, home = () => tree.roots.length === 1 && tree.map.get(tree.roots[0]).mimeType === FOLDER ? tree.roots[0] : '';
  async function into(id) {
    const me = ++seq; at = id; if (!id || tree.kids.has(id)) return list(); list(wait('กำลังดูของในโฟลเดอร์นี้'));
    try { await h.fresh(); await tree.read(id); if (here(me)) list(); } catch (e) { if (!here(me)) return; list(`<p class="err">เปิดโฟลเดอร์นี้ไม่ได้: ${esc(why(e))}</p><button class="btn q" data-act="lkin" data-to="${esc(id)}">ลองใหม่</button>`); if (e.status === 401) h.fail(e); }
  }
  function crumbs() { const a = []; for (let i = at; i; i = tree.up(i)) a.unshift(i); if (!home()) a.unshift(''); return a.length < 2 ? '' : `<nav class="crumb" aria-label="ตำแหน่ง" style="margin-bottom:0">${a.map((i, k) => { const n = i ? esc(tree.map.get(i).name) : `ลิงก์ ${num(tree.roots.length)} รายการ`; return k === a.length - 1 ? `<b>${n}</b>` : `<button data-act="lkin" data-to="${esc(i)}">${n}</button>`; }).join(ic('right'))}</nav>`; }
  /** ไฟล์นี้มีใน Drive ของเราแล้ว (dup.js) */
  const twin = id => { const f = tree.map.get(id); return f.mimeType === FOLDER ? null : own.drive(f); }, exact = id => { const t = twin(id); return !!t && t.k !== 'name'; };
  const dupText = id => { const t = twin(id), s = t && h.spot(t.f); return !t ? '' : (t.k === 'name' ? 'มีชื่อนี้แล้ว แต่อาจคนละรุ่น' : 'มีแล้วใน Drive ของคุณ') + (s ? ` · ${s}` : ''); };
  function row(id) {
    const f = tree.map.get(id), n = no(f), dir = f.mimeType === FOLDER, t = h.type(f), sz = +f.size && !f.mimeType.startsWith(G) ? h.size(f.size / 1e6) || '1 KB' : '';
    return `<div class="it" data-lk="${esc(id)}"><button class="ck" role="checkbox" aria-checked="${n ? 'false' : tree.on(id)}" data-act="lktick" data-to="${esc(id)}" aria-label="เลือก ${esc(f.name)}"${n ? ' disabled' : ''}></button><button class="open" data-act="${dir ? 'lkin' : 'lktick'}" data-to="${esc(id)}"${n ? ' disabled' : ''}><span class="fi" style="--c:${t[2]}">${ic(t[1])}</span><span class="grow"><span class="nm">${esc(f.name)}</span><span class="meta"><span>${n ? esc(n) : [t[0], sz, h.when(Date.parse(f.modifiedTime))].filter(Boolean).join(' · ')}</span><span class="lks"></span></span>${dupText(id) ? `<span class="lkdup${exact(id) ? ' x' : ''}">${ic('copy')}<span>${esc(dupText(id))}</span></span>` : ''}</span></button></div>`;
  }
  function list(msg) {
    const a = items(), f = at && tree.map.get(at), d = a.filter(exact).length, g = a.some(i => { const m = tree.map.get(i).mimeType; return m.startsWith(G) && m !== FOLDER && !no(tree.map.get(i)); }) || pdf;
    dlg(f ? esc(f.name) : tree.roots.length > 1 ? `ลิงก์ ${num(tree.roots.length)} รายการ` : 'ไฟล์จากลิงก์', crumbs() + (bad.length && !at ? `<p class="note" style="margin:0"><b>เปิดไม่ได้ ${num(bad.length)} ลิงก์</b><br>${[...new Set(bad)].map(esc).join('<br>')}</p>` : '') + (msg || (a.length ? `${a.length > 1 ? `<div class="row wrap lkh"><span class="grow mute">${num(a.length)} รายการ${d ? ` มีแล้ว ${num(d)}` : ''}</span>${d && able().some(i => !exact(i)) ? '<button class="btn q" data-act="lknew">เลือกที่ยังไม่มี</button>' : ''}<button class="btn q" data-act="lkall"></button></div>` : ''}<div class="list">${a.map(row).join('')}</div>${g ? `<label>ไฟล์ Google โหลดเป็น<select id="lkas"><option value="">Word, Excel, PowerPoint</option><option value="1"${pdf ? ' selected' : ''}>PDF</option></select></label>` : ''}` : '<p class="mute">ไม่มีไฟล์ในโฟลเดอร์นี้ที่บัญชีของคุณเปิดได้</p>')),
      `<button class="btn q" data-act="lkback">${ic('back')}ลิงก์อื่น</button><button class="btn" data-act="lkget" id="lkget"></button>`, 'lkd'); paint();
  }
  const able = () => items().filter(i => !no(tree.map.get(i))), full = () => able().length > 0 && able().every(tree.on);
  /** เปลี่ยนเฉพาะเครื่องหมายและปุ่ม รายการจึงไม่เด้งกลับขึ้นบน */
  function paint() {
    document.querySelectorAll('#dlg [data-lk]').forEach(e => { const i = e.dataset.lk, c = e.querySelector('.ck'), on = !c.disabled && tree.on(i); c.setAttribute('aria-checked', on); e.classList.toggle('sel', on); e.querySelector('.lks').textContent = !on && tree.some(i) ? 'เลือกไว้บางไฟล์ข้างใน' : ''; });
    const all = $('#dlg [data-act=lkall]'), b = $('#lkget'), n = tree.picked.size; if (all) { all.textContent = full() ? 'ไม่เลือกเลย' : 'เลือกทั้งหมด'; all.disabled = !able().length; } if (b) { b.innerHTML = ic('down') + (n ? tree.roots.length === 1 && !home() ? 'ดาวน์โหลด' : `ดาวน์โหลดที่เลือก (${num(n)})` : at && at !== home() ? 'ดาวน์โหลดทั้งลิงก์' : 'ดาวน์โหลดทั้งหมด'); b.disabled = !n && !tree.roots.some(i => !no(tree.map.get(i))) || !!home() && !tree.kids.has(home()); }
  }
  async function get() {
    const t = tree, ids = t.picked.size ? [...t.picked] : [...t.roots], me = ++seq, dirs = ids.some(i => t.map.get(i).mimeType === FOLDER);
    if (dirs) dlg('ดาวน์โหลด', wait('กำลังอ่านรายการที่จะดาวน์โหลด'), '<button class="btn q" data-act="lklist">ย้อนกลับ</button>');
    try {
      await h.fresh(); await t.whole(ids, n => { const w = $('#lkw'); if (w && here(me)) w.textContent = `อ่านแล้ว ${num(n)} รายการ`; }, () => here(me)); if (!here(me)) return;
      const p = root.DeskDown.plan(t.map, ids, { pdf }), top = home(); if (p.zip && ids.length > 1 && top) p.name = root.DeskDown.safe(t.map.get(top).name) + '.zip'; p.drive = t.api;
      // ไฟล์ที่ผู้ใช้ติ๊กเองเห็นป้ายอยู่แล้ว ไม่ถามซ้ำ ถามเฉพาะที่มากับโฟลเดอร์หรือโหลดทั้งหมด
      own = h.shelf(); const dup = p.files.filter(x => !t.picked.has(x.f.id) && exact(x.f.id)); if (dup.length) { const files = p.files.filter(x => !dup.includes(x)); p.twins = dup.map(x => ({ name: x.path, at: h.spot(twin(x.f.id).f) })); p.fresh = files.length ? { ...p, files, twins: null, fresh: null, made: files.filter(x => x.as).length, bytes: files.reduce((s, x) => s + (x.as ? 0 : +x.f.size || 0), 0) } : null; }
      down.offer(p);
    } catch (e) { if (!here(me)) return; list(); if (e.status === 401) return h.fail(e); h.toast('ยังไม่ได้ดาวน์โหลด: ' + why(e)); }
  }

  /* ---------- QR ---------- */
  const reader = () => qr ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jsqr/jsQR.js?v=1.4.0'; s.onload = () => ok(root.jsQR); s.onerror = () => { qr = null; s.remove(); no(new LinkError('โหลดตัวอ่าน QR ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่')); }; document.head.append(s); });
  const cv = document.createElement('canvas');
  function see(read, src, w, hh, max) { const k = Math.min(1, max / Math.max(w, hh)); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(hh * k)); const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(src, 0, 0, cv.width, cv.height); const d = c.getImageData(0, 0, cv.width, cv.height), r = read(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' }); return r && r.data || ''; }
  async function scan() {
    stop(); const me = ++seq; dlg('สแกน QR', `<div class="lkcam"><video id="lkv" playsinline muted autoplay></video><i></i></div><p class="mute" id="lkm" role="status" style="margin:0;text-align:center">กำลังเปิดกล้อง</p>`, `<button class="btn q" data-act="lkback">วางลิงก์แทน</button><button class="btn q" data-act="lkpic">${ic('image')}QR จากรูป</button><input type="file" id="lkfile" accept="image/*" hidden>`);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new LinkError('เบราว์เซอร์นี้เปิดกล้องไม่ได้ ใช้ “QR จากรูป” แทน');
      const [read, s] = await Promise.all([reader(), navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 1280 } } }).then(s => { if (!here(me)) s.getTracks().forEach(t => t.stop()); else cam = s; return s; })]);
      if (!here(me)) return; const v = $('#lkv'); v.srcObject = s; await v.play(); if (!here(me)) return; $('#lkm').textContent = 'เล็งให้ QR อยู่ในกรอบ';
      while (here(me)) { if (v.videoWidth) { const t = see(read, v, v.videoWidth, v.videoHeight, 720); if (t) { h.done(); return take(t, 'qr'); } } await new Promise(r => setTimeout(r, 140)); }
    } catch (e) { stop(); if (!here(me)) return; if (!(e instanceof LinkError)) console.warn(e); ask(e instanceof LinkError ? e.message : /NotAllowed|Security/.test(e.name) ? 'ยังไม่ได้อนุญาตให้ใช้กล้อง เปิดสิทธิ์กล้องของแอปในการตั้งค่า หรือใช้ “QR จากรูป”' : /NotFound|Overconstrained/.test(e.name) ? 'ไม่พบกล้องในเครื่องนี้ ใช้ “QR จากรูป” แทน' : 'เปิดกล้องไม่ได้ อาจมีแอปอื่นใช้อยู่ ลองอีกครั้งหรือใช้ “QR จากรูป”'); }
  }
  async function picture(file) {
    stop(); const me = ++seq; dlg('โหลดจากลิงก์', wait('กำลังอ่าน QR จากรูป'), h.cancel);
    try { const read = await reader(), b = await createImageBitmap(file).catch(() => { throw new LinkError('เปิดรูปนี้ไม่ได้ ลองใช้รูป JPG หรือ PNG'); }); let t = ''; for (const m of [1000, 1800, 500]) if (here(me) && !t) t = see(read, b, b.width, b.height, m); b.close(); if (!here(me)) return; t ? take(t, 'qr') : ask('ไม่พบ QR ในรูปนี้ ลองครอปให้เห็น QR ชัดขึ้น'); }
    catch (e) { if (here(me)) ask(e instanceof LinkError ? e.message : 'อ่านรูปนี้ไม่ได้: ' + e.message); }
  }
  async function paste() { const me = seq; let t; try { t = await navigator.clipboard.readText(); } catch (_) { if (here(me)) { $('#err').textContent = 'เบราว์เซอร์ไม่ให้อ่านที่คัดลอกไว้ แตะค้างในช่องแล้ววางเอง'; $('#lkurl').focus(); } return; } if (here(me)) take(t); }
  return {
    ask, take, submit: () => take($('#lkurl').value),
    /** ลิงก์ Drive ที่วางในช่องค้นหา */
    hit: t => /google\.com\//i.test(t) && parse(t).ids.length > 0,
    change: e => { if (e.id === 'lkas') { pdf = !!e.value; return true; } if (e.id === 'lkfile') { const f = e.files[0]; e.value = ''; if (f) picture(f); return true; } return false; },
    acts: { grab: () => ask(), lkscan: scan, lkpic: () => $('#lkfile').click(), lkpaste: paste, lkback: () => ask(), lklist: () => { seq++; list(); }, lkin: b => into(b.dataset.to), lktick: b => { tree.toggle(b.dataset.to); paint(); }, lkall: () => { const off = full(); able().forEach(i => { if (tree.on(i) === off) tree.toggle(i); }); paint(); }, lknew: () => { able().forEach(i => { if (tree.on(i) === exact(i)) tree.toggle(i); }); paint(); }, lkget: get }
  };
}
const X = { parse, createTree, createGrab, ICONS, why };
if (typeof module !== 'undefined') module.exports = X; else root.DeskGrab = X;
})(typeof window === 'undefined' ? globalThis : window);
