/* download.js — ดาวน์โหลดไฟล์จาก Drive ลงเครื่อง: ไฟล์เดียว หลายไฟล์ หรือทั้งโฟลเดอร์ (รวมเป็น zip)  อ่านอย่างเดียว ไม่แก้อะไรใน Drive
   รายการที่ไม่ได้ลงเครื่องต้องบอกเสมอ ห้ามให้ zip ที่ขาดไฟล์ดูเหมือนครบ */
(function (root) {
const MB = 1e6, MAX = 2000 * MB, MAXN = 5000, HEAVY = 200 * MB, MANY = 20, FOLDER = 'application/vnd.google-apps.folder', G = 'application/vnd.google-apps.', OX = 'application/vnd.openxmlformats-officedocument.', PDF = 'application/pdf';
/** ไฟล์ของ Google ไม่มีเนื้อไฟล์ให้โหลดตรงๆ ต้องให้ Google แปลงก่อน: [ชนิด, นามสกุล, ชื่อบนปุ่ม] */
const OFFICE = { document: [OX + 'wordprocessingml.document', 'docx', 'Word'], spreadsheet: [OX + 'spreadsheetml.sheet', 'xlsx', 'Excel'], presentation: [OX + 'presentationml.presentation', 'pptx', 'PowerPoint'], drawing: ['image/png', 'png', 'รูป'] };
const EXT = { [PDF]: 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'audio/mpeg': 'mp3', 'text/plain': 'txt', 'text/csv': 'csv', 'application/zip': 'zip', [OX + 'wordprocessingml.document']: 'docx', [OX + 'spreadsheetml.sheet']: 'xlsx', [OX + 'presentationml.presentation']: 'pptx' };
class DownError extends Error {}

/** วิธีโหลดของไฟล์หนึ่ง  no = เหตุผลที่โหลดไม่ได้ */
function how(f, pdf) {
  const m = f.mimeType || ''; if (!m.startsWith(G)) return { ext: EXT[m] || '' };
  const o = OFFICE[m.slice(G.length)]; if (o) return pdf ? { as: PDF, ext: 'pdf' } : { as: o[0], ext: o[1], label: o[2] };
  return { no: m === G + 'form' ? 'Google Forms แปลงเป็นไฟล์ไม่ได้' : m === G + 'shortcut' ? 'เป็นทางลัด ให้ดาวน์โหลดจากไฟล์จริง' : 'ชนิดนี้มีเฉพาะใน Google แปลงเป็นไฟล์ไม่ได้' };
}
/** ชื่อที่ Windows, Mac และ iPhone รับได้ */
function safe(n) {
  const s = String(n || '').normalize('NFC').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[\\/:*?"<>|]/g, '_').slice(0, 180).replace(/[. ]+$/, '').trim();
  return !s ? 'ไม่มีชื่อ' : /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(s) ? '_' + s : s;
}
function fileName(f, w) {
  const n = safe(f.name), had = (/\.([a-z0-9]{1,5})$/i.exec(n) || [])[1]; if (!w.ext) return n;
  if (w.as) return had && had.toLowerCase() === w.ext ? n : n + '.' + w.ext; // เอกสาร Google ที่ชื่อมีจุดอยู่แล้ว เช่น แผน 4.0
  return had ? n : n + '.' + w.ext;
}
/** Drive ยอมให้ชื่อซ้ำในโฟลเดอร์เดียวกัน แต่ใน zip จะทับกัน */
function unique(used, n) { let v = n; const [, a, b] = /^(.*?)(\.[a-z0-9]{1,5})?$/is.exec(n); for (let i = 2; used.has(v.toLowerCase()); i++) v = `${a} (${i})${b || ''}`; used.add(v.toLowerCase()); return v; }

/** raw = Map ของไฟล์ทั้ง Drive  คืนรายการที่ต้องโหลดพร้อมที่อยู่ใน zip · apart = ส่งต่อไปแอปอื่น หลายไฟล์ก็ไม่รวมเป็น zip */
function plan(raw, ids, { pdf, apart, today = new Date() } = {}) {
  const top = [...new Set(ids)].map(i => raw.get(i)).filter(f => f && !f.trashed), out = { files: [], dirs: [], skip: [], bytes: 0, made: 0, zip: top.length > 1 && !apart || top.some(f => f.mimeType === FOLDER), name: '', gone: new Set(ids).size - top.length };
  const kids = new Map(); if (out.zip) raw.forEach(f => { const p = f.parents && f.parents[0]; if (p && !f.trashed) kids.has(p) ? kids.get(p).push(f) : kids.set(p, [f]); });
  // seen: เลือกโฟลเดอร์พร้อมไฟล์ที่อยู่ข้างในมันเอง ไฟล์นั้นลงครั้งเดียว
  const seen = new Set(), walk = [[top, '']];
  while (walk.length) {
    const [list, at] = walk.pop(), used = new Set();
    for (const f of [...list].sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      if (seen.has(f.id)) continue; seen.add(f.id);
      if (f.mimeType === FOLDER) { const d = at + unique(used, safe(f.name)) + '/'; out.dirs.push(d); walk.push([kids.get(f.id) || [], d]); continue; }
      const w = how(f, pdf); if (w.no) { out.skip.push({ id: f.id, name: at + f.name, error: w.no }); continue; }
      out.files.push({ f, as: w.as, path: at + unique(used, fileName(f, w)) }); if (w.as) out.made++; else out.bytes += +f.size || 0;
    }
  }
  const p2 = x => String(x).padStart(2, '0');
  out.name = !out.zip ? (out.files[0] || {}).path || '' : (top.length === 1 ? safe(top[0].name) : `Drivemori ${today.getFullYear()}-${p2(today.getMonth() + 1)}-${p2(today.getDate())}`) + '.zip';
  return out;
}

/* ---------- zip แบบไม่บีบอัด: ต่อเนื้อไฟล์เข้าด้วยกันเป็น Blob จึงไม่ต้องสำเนาทั้งก้อนไว้ในหน่วยความจำ ---------- */
const TAB = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b, c = 0) => { c = ~c; for (let i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
function createZip() {
  const parts = [], list = []; let at = 0;
  const head = (sig, central, e) => {
    const b = new DataView(new ArrayBuffer(central ? 46 : 30)), o = central ? 2 : 0; b.setUint32(0, sig, true); if (central) b.setUint16(4, 20, true);
    [[4, 20], [6, 0x800], [8, 0], [10, e.time], [12, e.day]].forEach(([i, v]) => b.setUint16(i + o, v, true)); [[14, e.crc], [18, e.size], [22, e.size]].forEach(([i, v]) => b.setUint32(i + o, v, true)); b.setUint16(26 + o, e.name.length, true);
    if (central) { b.setUint32(38, e.dir ? 16 : 0, true); b.setUint32(42, e.at, true); } return new Uint8Array(b.buffer);
  };
  return {
    add(path, blob, sum, when) {
      const t = new Date(when || Date.now()), size = blob ? blob.size : 0, y = Math.min(127, Math.max(0, t.getFullYear() - 1980));
      const e = { name: new TextEncoder().encode(path), dir: !blob, crc: sum || 0, size, at, time: t.getHours() << 11 | t.getMinutes() << 5 | t.getSeconds() >> 1, day: y << 9 | t.getMonth() + 1 << 5 | t.getDate() };
      if (at + size > 4e9 || list.length > 65000) throw new DownError('รวมแล้วใหญ่เกินกว่าจะอยู่ใน zip เดียว');
      const h = head(0x04034b50, false, e); parts.push(h, e.name); if (blob) parts.push(blob); at += h.length + e.name.length + size; list.push(e);
    },
    done() {
      const from = at; list.forEach(e => { const h = head(0x02014b50, true, e); parts.push(h, e.name); at += h.length + e.name.length; });
      const b = new DataView(new ArrayBuffer(22)); b.setUint32(0, 0x06054b50, true); b.setUint16(8, list.length, true); b.setUint16(10, list.length, true); b.setUint32(12, at - from, true); b.setUint32(16, from, true); parts.push(new Uint8Array(b.buffer));
      return new Blob(parts, { type: 'application/zip' });
    }
  };
}

const said = e => { const r = e.reason || '';
  return /exportSizeLimitExceeded/.test(r) ? 'ใหญ่เกิน 10 MB ที่ Google ยอมแปลงให้ ต้องเปิดใน Drive แล้วดาวน์โหลดจากที่นั่น' : /cannotDownloadAbusiveFile/.test(r) ? 'Google เตือนว่าไฟล์นี้อาจเป็นอันตราย จึงไม่ให้ดาวน์โหลด' : /cannotDownload|cannotExport/.test(r) ? 'เจ้าของไฟล์ไม่อนุญาตให้ดาวน์โหลด' : e.message; };

/** ดึงเนื้อไฟล์ทั้งหมดของแผน  alive() รอจนเข้าสู่ระบบได้ · expired() เมื่อ Google ไม่รับ token */
async function fetchAll(p, { drive, pool, signal, alive = async () => {}, expired = () => {}, on = () => {}, wait = ms => new Promise(r => setTimeout(r, ms)) }) {
  const got = new Map(), failed = [], stop = () => { if (signal && signal.aborted) throw new DOMException('หยุดแล้ว', 'AbortError'); }; let k = 0, all = 0;
  const tell = () => on({ k, n: p.files.length, bytes: all, total: p.bytes });
  async function one(x) {
    let parts = [], n = 0, sum = 0; const r = await drive.media(x.f.id, { as: x.as, signal }), rd = r.body.getReader(); let held = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; held += value.length; if (p.zip) sum = crc(value, sum); if (held > 32 * MB) { parts = [new Blob(parts)]; held = 0; } if (!x.as) { got.set(x, n); all += value.length; } tell(); }
    // ขนาดไม่ตรงกับที่จำไว้: ถามขนาดล่าสุดก่อน ไฟล์อาจเพิ่งถูกแก้ ถ้ายังไม่ตรงแปลว่ามาไม่ครบ
    if (!x.as && x.f.size != null && n !== +x.f.size && n !== +(await drive.get(x.f.id)).size) throw new DownError('ไฟล์มาไม่ครบ');
    return { blob: new Blob(parts, { type: x.as || x.f.mimeType || 'application/octet-stream' }), sum };
  }
  async function sure(x) {
    for (let t = 0; ;) { await alive(); stop();
      try { return await one(x); } catch (e) { stop(); all -= got.get(x) || 0; got.delete(x); if (e.status === 401) { expired(); continue; } if (e.status || ++t > 2) throw e; await wait(800 * t); } }
  }
  const res = await pool(p.files, async x => { const r = await sure(x); k++; tell(); return r; }, 3); stop();
  res.forEach((r, i) => { if (r.error) failed.push({ id: p.files[i].f.id, name: p.files[i].path, error: said(r.error instanceof TypeError ? new DownError('อินเทอร์เน็ตหลุดระหว่างโหลด') : r.error) }); });
  const done = p.files.length - failed.length; if (!done && p.files.length) return { blob: null, done, failed };
  if (!p.zip) return { blob: (res.find(r => !r.error) || { value: {} }).value.blob, blobs: res.map(r => r.error ? null : r.value.blob), done, failed };
  const z = createZip(); p.dirs.forEach(d => z.add(d)); res.forEach((r, i) => { if (!r.error) z.add(p.files[i].path, r.value.blob, r.value.sum, p.files[i].f.modifiedTime); }); return { blob: z.done(), done, failed };
}

/* ---------- หน้าจอ ---------- */
function createDownloads(h) {
  const { esc, icon } = h, num = n => n.toLocaleString('th-TH'), mb = b => h.size(b / MB) || '0 KB', bar = document.createElement('div'), view = h.view;
  let job = null, ready = null, hide = 0, asked = null; bar.id = 'down'; bar.hidden = true; bar.setAttribute('role', 'status');
  // iPhone และ iPad ในแอปที่เพิ่มไว้หน้าโฮมไม่มีรายการดาวน์โหลด ต้องส่งผ่านแผ่นแชร์ ซึ่งเปิดได้เฉพาะตอนนิ้วแตะ
  const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1, phone = matchMedia('(pointer:coarse)').matches;
  /* หน้าที่เปิดไฟล์อยู่เป็นกล่องที่กันการกดข้างนอก แถบจึงต้องย้ายเข้าไปอยู่ในนั้นด้วย */
  const place = () => { const to = view.open ? view : document.getElementById('app'); if (bar.parentNode !== to) to.append(bar); }; view.addEventListener('close', place);
  function show(t, { pct, btn, act = 'downsave', x } = {}) {
    clearTimeout(hide); place(); bar.hidden = false; let s = bar.querySelector('.dt'); const kind = (btn || '') + (x || '') + (pct == null);
    if (!s || bar.dataset.k !== kind) { bar.dataset.k = kind; bar.innerHTML = `<div class="grow"><p class="dt"></p>${pct == null ? '' : '<i class="dp"><i></i></i>'}</div>${btn ? `<button class="btn" data-act="${act}">${btn}</button>` : ''}<button class="${x ? 'btn q' : 'icb'}" data-act="downstop"${x ? '' : ' aria-label="ปิด"'}>${x || icon('x')}</button>`; s = bar.querySelector('.dt'); }
    s.textContent = t; if (pct != null) bar.querySelector('.dp i').style.transform = `scaleX(${pct})`;
  }
  const gone = () => { clearTimeout(hide); bar.hidden = true; };
  const link = f => { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  /** ส่งไปแอปอื่นด้วยแผ่นแชร์ของเครื่อง โหลดนานจนเครื่องไม่ให้เปิดเอง หรือปิดแผ่นไปก่อน = เก็บไฟล์ไว้ให้แตะใหม่ */
  async function hand(r) {
    const what = r.files.length > 1 ? `${num(r.files.length)} ไฟล์` : `“${r.files[0].name}”`;
    if (!navigator.share || !navigator.canShare || !navigator.canShare({ files: r.files })) { r.files.forEach(link); ready = null; return show(`แผ่นแชร์ของเครื่องนี้ไม่รับไฟล์ชนิดนี้ จึงดาวน์โหลด ${what} ให้แทน`); }
    try { await navigator.share({ files: r.files }); if (ready === r) { ready = null; gone(); if (h.done) h.done(); } }
    catch (e) { if (ready !== r) return; show(`${what} พร้อมส่งแล้ว`, { btn: 'เลือกแอป' }); if (!/AbortError|NotAllowedError/.test(e.name)) { console.error(e); h.toast('เปิดแผ่นแชร์ไม่ได้: ' + e.message); } }
  }
  async function save() {
    const f = ready; if (!f) return; if (f.files) return hand(f);
    if (ios() && navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f] }); if (ready === f) { ready = null; gone(); if (h.done) h.done(); } } // ปิดแผ่นแชร์โดยไม่บันทึก: เก็บไฟล์ไว้ให้กดใหม่ได้
      catch (e) { if (ready === f) { show(`“${f.name}” พร้อมแล้ว`, { btn: 'บันทึก' }); if (!/AbortError|NotAllowedError/.test(e.name)) { console.error(e); h.toast('เปิดแผ่นบันทึกไม่ได้: ' + e.message); } } } return;
    }
    link(f); if (h.done) h.done(); ready = null; show(`ดาวน์โหลด “${f.name}” แล้ว`); hide = setTimeout(gone, 7000);
  }
  async function go(p) {
    if (job) return h.toast('กำลังดาวน์โหลดรายการก่อนหน้าอยู่'); const j = job = new AbortController(), verb = p.out ? 'เตรียม' : 'ดาวน์โหลด', what = p.zip || p.files.length > 1 ? `${num(p.files.length)} ไฟล์` : `“${p.name}”`; ready = null; let last = 0, lock = null, late = false; h.begin(); show(`กำลัง${verb} ${what}`, { pct: 0, x: 'ยกเลิก' });
    try { lock = navigator.wakeLock && await navigator.wakeLock.request('screen'); } catch (_) { /* กันจอดับไม่ได้ ยังโหลดต่อได้ถ้าเปิดหน้าจอไว้ */ }
    try {
      const r = await fetchAll(p, { drive: h.drive, pool: h.pool, signal: j.signal, expired: h.expired,
        alive: async () => { while (h.left() < 30000 && !j.signal.aborted) { late = true; h.need(); show('หมดเวลาเข้าสู่ระบบ ต่ออายุแล้วจะโหลดต่อเอง', { btn: 'ต่ออายุ', act: 'renew' }); await new Promise(r => setTimeout(r, 400)); } late = false; },
        on: s => { if (late || Date.now() - last < 200) return; last = Date.now(); const q = s.total ? Math.min(1, s.bytes / s.total) : s.k / s.n; show(p.zip || p.files.length > 1 ? `${verb}แล้ว ${num(s.k)} จาก ${num(s.n)} ไฟล์` + (s.total > MB ? ` (${mb(s.bytes)} จาก ${mb(s.total)})` : '') : `กำลัง${verb} ${what}` + (s.total > MB ? ` ${Math.floor(q * 100)}%` : ''), { pct: q, x: 'ยกเลิก' }); } });
      job = null;
      if (!r.blob) { gone(); return r.failed.length > 1 ? h.failed(r) : h.toast(`${verb}ไม่ได้: ${r.failed[0].error}`); }
      if (p.out) { ready = { files: p.files.flatMap((x, i) => r.blobs[i] ? [new File([r.blobs[i]], x.path, { type: r.blobs[i].type })] : []) }; if (!r.failed.length) return await hand(ready); show(`${num(r.done)} ไฟล์พร้อมส่งแล้ว`, { btn: 'เลือกแอป' }); return h.failed(r); } // ไม่ครบ: ให้เห็นก่อนว่าขาดไฟล์ไหน
      ready = new File([r.blob], p.name, { type: r.blob.type }); await save(); if (r.failed.length) h.failed(r);
    } catch (e) { job = null; gone(); if (e.name === 'AbortError') h.toast('ยกเลิกการดาวน์โหลดแล้ว'); else { console.error(e); h.toast('ดาวน์โหลดไม่ได้: ' + said(e)); } }
    finally { if (lock) lock.release().catch(() => {}); }
  }
  function ask(p) {
    const over = p.bytes > MAX, many = p.files.length > MAXN, heavy = phone && p.bytes > HEAVY, none = !p.files.length && !p.dirs.length || !p.files.length && p.skip.length; asked = p;
    h.dlg('ดาวน์โหลด', `<p><b>${esc(p.name)}</b></p><dl class="kv"><dt>ไฟล์</dt><dd>${num(p.files.length)} ไฟล์</dd>${p.dirs.length ? `<dt>โฟลเดอร์</dt><dd>${num(p.dirs.length)} โฟลเดอร์</dd>` : ''}<dt>ขนาดรวม</dt><dd>${mb(p.bytes)}${p.made ? ` ไม่รวมไฟล์ Google ${num(p.made)} ไฟล์ที่ต้องแปลงก่อน` : ''}</dd></dl>`
      + (p.skip.length ? `<p class="note"><b>ไม่ได้ลงไปด้วย ${num(p.skip.length)} รายการ</b><br>${p.skip.slice(0, 5).map(s => `${esc(s.name)}: ${esc(s.error)}`).join('<br>')}${p.skip.length > 5 ? `<br>และอีก ${num(p.skip.length - 5)} รายการ` : ''}</p>` : '')
      + (over ? '<p class="err">ใหญ่เกิน 2 GB เลือกทีละโฟลเดอร์ย่อย หรือดาวน์โหลดจาก Drive</p>' : many ? `<p class="err">ดาวน์โหลดได้ครั้งละไม่เกิน ${num(MAXN)} ไฟล์ เลือกโฟลเดอร์ที่เล็กกว่านี้</p>` : none ? '<p class="err">ไม่มีไฟล์ที่ดาวน์โหลดได้</p>' : heavy ? '<p class="note">ก้อนใหญ่ขนาดนี้โทรศัพท์อาจค้างกลางทาง ถ้าทำได้แนะนำให้โหลดบนคอม</p>' : '<p class="mute sm">เปิดหน้านี้ค้างไว้จนโหลดเสร็จ</p>'),
      h.cancel + `<button class="btn" data-act="downgo"${over || many || none ? ' disabled' : ''}>${icon('down')}ดาวน์โหลด</button>`);
  }
  /** ส่งต่อ: เฉพาะไฟล์ ไม่ใช่โฟลเดอร์ */
  async function send(ids, pdf) {
    if (job) return h.toast('กำลังดาวน์โหลดรายการก่อนหน้าอยู่');
    try {
      await h.fresh(); const p = plan(h.raw(), ids, { pdf, apart: true }); p.out = true; if (p.gone) return h.toast('ไม่พบบางรายการใน Drive แล้ว'); if (p.zip || p.skip.length) return h.toast(p.skip.length ? `ส่งไม่ได้: “${p.skip[0].name}” ${p.skip[0].error}` : 'ส่งโฟลเดอร์ทั้งโฟลเดอร์ไม่ได้ ส่งเป็นลิงก์แทน');
      if (p.files.length > MANY) return h.toast(`ส่งได้ครั้งละไม่เกิน ${MANY} ไฟล์`); if (p.bytes > HEAVY) return h.toast(`ใหญ่เกิน ${mb(HEAVY)} ส่งเป็นลิงก์แทน`); return await go(p);
    } catch (e) { h.fail(e); }
  }
  async function start(ids, pdf) {
    if (job) return h.toast('กำลังดาวน์โหลดรายการก่อนหน้าอยู่');
    try {
      await h.fresh(); const dir = ids.some(i => (h.raw().get(i) || {}).mimeType === FOLDER); if (dir) await h.sync(); // รายการในเครื่องอาจเก่า โฟลเดอร์จะขาดไฟล์ใหม่
      const p = plan(h.raw(), ids, { pdf }); if (p.gone) return h.toast(ids.length > 1 ? `ยังไม่ได้ดาวน์โหลด: ไม่พบ ${p.gone} รายการใน Drive แล้ว` : 'ไม่พบรายการนี้แล้ว');
      if (!p.zip && p.skip.length) return h.toast(`ดาวน์โหลดไม่ได้: ${p.skip[0].error}`);
      if (dir || p.skip.length || p.bytes > MAX || p.files.length > MAXN || phone && p.bytes > HEAVY) return ask(p); go(p);
    } catch (e) { h.fail(e); }
  }
  addEventListener('beforeunload', e => { if (job || ready) e.preventDefault(); });
  const btn = (k, t) => `<button data-act="do" data-do="${k}">${icon('down')}${t}</button>`;
  return {
    start, send, label: f => how(f).label, can: f => !!f && !how(f).no,
    /** ปุ่มในเมนูของไฟล์ ใช้ได้แม้ไฟล์ล็อกหรือแอปอยู่ในโหมดดูอย่างเดียว เพราะแค่อ่าน */
    buttons: f => { if (!f || f.mimeType !== FOLDER && how(f).no) return ''; const w = how(f); return f.mimeType !== FOLDER && w.as ? btn('down', 'โหลดเป็น ' + w.label) + btn('downpdf', 'โหลดเป็น PDF') : btn('down', 'ดาวน์โหลด'); },
    acts: { downgo: () => { const p = asked; asked = null; h.shut(); if (p) go(p); }, downsave: save, downstop: () => { if (job) job.abort(); else { ready = null; gone(); } }, downdir: b => start([b.dataset.to]) }
  };
}
const X = { createDownloads, plan, how, safe, createZip, crc, fetchAll, said };
if (typeof module !== 'undefined') module.exports = X; else root.DeskDown = X;
})(typeof window === 'undefined' ? globalThis : window);
