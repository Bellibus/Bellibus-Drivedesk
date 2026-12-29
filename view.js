/* view.js — เปิดดูไฟล์ในแอป อ่านอย่างเดียว ไม่มีคำสั่งแก้ Drive ในไฟล์นี้
   เนื้อไฟล์มาจากคนอื่นได้ จึงใส่ลงหน้าจอด้วย textContent หรือชุดอ่านไฟล์เท่านั้น และ CSP ไม่ยอมให้สคริปต์ในไฟล์ทำงาน */
(function (root) {
const MB = 1e6, ASK = 40 * MB, MAX = 400 * MB, G = 'application/vnd.google-apps.', XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
class Unviewable extends Error {}

/** วิธีเปิดของไฟล์แต่ละชนิด ยึดชนิดจาก Drive ก่อน แล้วค่อยดูนามสกุล · null = เปิดในแอปไม่ได้ */
function plan(f) {
  const m = f.mimeType || '', ext = (/\.([a-z0-9]+)$/i.exec(f.name || '') || [])[1], x = (ext || '').toLowerCase();
  if (m === G + 'document' || m === G + 'presentation' || m === G + 'drawing') return { how: 'pdf', as: 'application/pdf' };
  if (m === G + 'spreadsheet') return { how: 'sheet', as: XLSX };
  if (m.startsWith(G)) return null;
  if (m === 'application/pdf' || x === 'pdf') return { how: 'pdf' };
  if (m.startsWith('image/')) return { how: 'image' }; if (m.startsWith('video/')) return { how: 'video' }; if (m.startsWith('audio/')) return { how: 'audio' };
  if (/wordprocessingml/.test(m) || x === 'docx') return { how: 'word' };
  if (/spreadsheetml/.test(m) || /^xls[xm]$/.test(x)) return { how: 'sheet' };
  if (/csv|tab-separated/.test(m) || /^[ct]sv$/.test(x)) return { how: 'csv' };
  if (m.startsWith('text/') || /json|xml$|javascript/.test(m) || /^(txt|md|json|js|gs|css|html?|xml|log|py|ini|ya?ml|srt)$/.test(x)) return { how: 'text' };
  return null;
}

/* ---------- ตาราง: อ่าน .xlsx เท่าที่ต้องใช้แสดง (ค่า วันที่ ร้อยละ ช่องที่รวมกัน) ---------- */
const col = s => { let n = 0; for (const c of s) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
const colName = n => { let s = ''; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
const bare = c => c.replace(/"[^"]*"|\\.|_.|\*.|\[[^\]]*\]/g, '');
const BUILTIN = { 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 9: '0%', 10: '0.00%', 14: 'd/m/yyyy', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 18: 'h:mm', 19: 'h:mm:ss', 20: 'h:mm', 21: 'h:mm:ss', 22: 'd/m/yyyy h:mm', 37: '#,##0', 38: '#,##0', 39: '#,##0.00', 40: '#,##0.00', 45: 'mm:ss', 46: 'h:mm:ss', 47: 'mm:ss' };
function show(v, code, d1904) {
  const n = Number(v); if (v === '' || !Number.isFinite(n)) return v; const c = bare((code || '').split(';')[0]);
  if (/[dyhs]|m{1,5}/i.test(c) && !/general/i.test(c)) {
    if (n < 0) return v; const t = new Date(Math.round((n + (d1904 ? 1462 : 0) - 25569) * 864e5)), p = x => String(x).padStart(2, '0');
    const day = `${t.getUTCDate()}/${t.getUTCMonth() + 1}/${t.getUTCFullYear()}`, clock = `${p(t.getUTCHours())}:${p(t.getUTCMinutes())}` + (/s/i.test(c) ? ':' + p(t.getUTCSeconds()) : '');
    return [/[dy]/i.test(c) || !/[hs]/i.test(c) ? day : '', /[hs]/i.test(c) ? clock : ''].filter(Boolean).join(' ');
  }
  const dec = (/\.([0#?]+)/.exec(c) || ['', ''])[1], o = { useGrouping: /[#0],[#0]/.test(c), minimumFractionDigits: (dec.match(/0/g) || []).length, maximumFractionDigits: dec.length };
  if (/%/.test(c)) return (n * 100).toLocaleString('en-US', o) + '%';
  if (/[0#]/.test(c) && !/[eE/]/.test(c)) return n.toLocaleString('en-US', o);
  return String(+n.toPrecision(12));
}
async function xlsx(buf, Zip, parse = t => new DOMParser().parseFromString(t, 'application/xml')) {
  const z = await Zip.loadAsync(buf), xml = async p => { const f = z.file(p); return f ? parse(await f.async('string')) : null; }, all = (n, t) => n ? [...n.getElementsByTagNameNS('*', t)] : [];
  const wb = await xml('xl/workbook.xml'); if (!wb) throw new Unviewable('อ่านโครงของไฟล์ตารางนี้ไม่ได้');
  const said = n => all(n, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
  const strings = all(await xml('xl/sharedStrings.xml'), 'si').map(said), st = await xml('xl/styles.xml'), codes = { ...BUILTIN }; all(st, 'numFmt').forEach(f => { codes[f.getAttribute('numFmtId')] = f.getAttribute('formatCode'); });
  const xfs = all(all(st, 'cellXfs')[0], 'xf').map(x => codes[x.getAttribute('numFmtId')] || ''), rel = {}; all(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').forEach(r => { rel[r.getAttribute('Id')] = r.getAttribute('Target'); });
  const d1904 = /^(1|true)$/.test((all(wb, 'workbookPr')[0] || { getAttribute: () => '' }).getAttribute('date1904') || '');
  return all(wb, 'sheet').filter(s => !/hidden/i.test(s.getAttribute('state') || '')).map(s => ({ name: s.getAttribute('name'), async load() {
    const id = [...s.attributes].find(a => a.localName === 'id' && a.name !== 'id'), t = id && rel[id.value], d = t && await xml(t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, '')); if (!d) return { rows: [], merges: [] };
    const rows = []; let last = -1; all(d, 'row').forEach(r => { const ri = r.getAttribute('r') ? r.getAttribute('r') - 1 : last + 1, o = []; last = ri; let lc = -1; [...r.children].filter(c => c.localName === 'c').forEach(c => {
      const ci = c.getAttribute('r') ? col(c.getAttribute('r').replace(/\d+/g, '')) : lc + 1, ty = c.getAttribute('t'), v = [...c.children].find(x => x.localName === 'v'), raw = v ? v.textContent : ''; lc = ci;
      const text = ty === 's' ? strings[raw] || '' : ty === 'inlineStr' ? said(c) : ty === 'b' ? (raw === '1' ? 'TRUE' : 'FALSE') : ty === 'str' || ty === 'e' ? raw : show(raw, xfs[c.getAttribute('s') || 0], d1904); if (text !== '') o[ci] = { text, num: !ty || ty === 'n' }; }); rows[ri] = o; });
    return { rows, merges: all(d, 'mergeCell').map(m => m.getAttribute('ref').split(':').map(a => [+a.replace(/\D/g, '') - 1, col(a.replace(/\d/g, ''))])).filter(m => m.length === 2) };
  } }));
}
function csv(t, sep) {
  if (!sep) { const l = t.slice(0, 5000).split('\n')[0]; sep = [',', ';', '\t'].sort((a, b) => l.split(b).length - l.split(a).length)[0]; }
  const rows = [[]]; let v = '', q = false; const end = () => { rows[rows.length - 1].push({ text: v, num: v !== '' && !isNaN(v) }); v = ''; };
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c !== '"') v += c; else if (t[i + 1] === '"') { v += c; i++; } else q = false; } else if (c === '"' && v === '') q = true; else if (c === sep) end(); else if (c === '\n') { end(); rows.push([]); } else if (c !== '\r') v += c; }
  if (v !== '' || rows[rows.length - 1].length) end(); else rows.pop(); return { rows, merges: [] };
}
/** UTF-8 ก่อน ถ้าไม่ใช่ถือว่าเป็นไฟล์ไทยรุ่นเก่า (Windows-874) */
const decode = b => { const u = new Uint8Array(b); if (u[0] === 255 && u[1] === 254) return new TextDecoder('utf-16le').decode(u); try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch (_) { return new TextDecoder('windows-874').decode(u); } };
const STEP = 300, COLS = 80;
function table({ rows, merges }) {
  const w = Math.min(COLS, rows.reduce((m, r) => Math.max(m, r ? r.length : 0), merges.reduce((m, x) => Math.max(m, x[1][1] + 1), 1))), box = el('div', 'vt'), t = el('table'), tb = el('tbody'), hr = el('tr'), h = el('thead'); let at = 0;
  hr.append(el('th')); for (let c = 0; c < w; c++) hr.append(el('th', '', colName(c))); h.append(hr); t.append(h, tb); box.append(t);
  const span = new Map(), skip = new Set(); merges.forEach(([[r1, c1], [r2, c2]]) => { c2 = Math.min(c2, w - 1); r2 = Math.min(r2, rows.length - 1); if (r2 < r1 || c2 < c1 || (r2 - r1 + 1) * (c2 - c1 + 1) > 20000) return; span.set(r1 + ',' + c1, [Math.min(r2, Math.ceil((r1 + 1) / STEP) * STEP - 1) - r1 + 1, c2 - c1 + 1]); for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (r !== r1 || c !== c1) skip.add(r + ',' + c); });
  const more = el('button', 'btn q'), add = () => { const to = Math.min(rows.length, at + STEP); for (; at < to; at++) { const tr = el('tr'); tr.append(el('th', '', at + 1)); for (let c = 0; c < w; c++) { const k = at + ',' + c; if (skip.has(k)) continue; const x = rows[at] && rows[at][c], td = el('td', x && x.num ? 'n' : '', x ? x.text : ''), s = span.get(k); if (s) { td.rowSpan = s[0]; td.colSpan = s[1]; } tr.append(td); } tb.append(tr); } more.hidden = at >= rows.length; more.textContent = `แสดงแถวต่อไป (เหลือ ${(rows.length - at).toLocaleString('th-TH')} แถว)`; };
  more.onclick = add; add(); box.append(more); if (rows.some(r => r && r.length > COLS)) box.append(el('p', 'note', `แสดง ${COLS} คอลัมน์แรก ดูครบได้ใน Drive`)); if (!rows.length) return el('p', 'mute vmsg', 'แผ่นนี้ว่าง'); return box;
}

/* ---------- ชุดอ่านไฟล์: โหลดเมื่อเปิดไฟล์ชนิดนั้นครั้งแรก ---------- */
const base = root.document ? new URL('.', document.currentScript.src).href : '', once = {};
const script = p => once[p] ||= new Promise((ok, no) => { const s = el('script'); s.src = base + p; s.onload = ok; s.onerror = () => { delete once[p]; s.remove(); no(new Error('โหลดตัวอ่านไฟล์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่')); }; document.head.append(s); });
const zip = () => script('vendor/office/jszip.min.js');
const pdfjs = () => once.pdf ||= import(base + 'vendor/pdfjs/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = base + 'vendor/pdfjs/pdf.worker.min.mjs'; return m; }, e => { delete once.pdf; throw new Error('โหลดตัวอ่าน PDF ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); });

function createViewer({ drive, dlg, icon, onOpen, onClose, actions, out: outName = 'เปิดใน Drive' }) {
  let job = null, find = '';
  // ของที่เพิ่งเปิดอยู่ในหน่วยความจำเท่านั้น หายเมื่อปิดหรือรีเฟรชแอป · โทรศัพท์จำน้อยกว่า
  const small = root.matchMedia('(pointer:coarse)').matches, lite = !!(navigator.connection && navigator.connection.saveData), shelf = DeskAhead.createShelf((small ? 60 : 200) * MB), keyOf = f => f.md5Checksum ? f.id + ':' + f.md5Checksum : '';
  const $ = s => dlg.querySelector(s);
  async function read(f, p, j, label = 'กำลังเปิดไฟล์') {
    const e = !p.as && keyOf(f) && +f.size <= shelf.max / 4 ? shelf.of(keyOf(f)) : null; if (e && e.whole) return e.whole.arrayBuffer();
    const r = await drive.media(f.id, { as: p.as, signal: j.stop.signal }), total = p.as ? 0 : +f.size || 0; if (!r.body) return r.arrayBuffer();
    const rd = r.body.getReader(), parts = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; if (total > 2 * MB) msg(j, `${label} ${Math.min(100, Math.round(n / total * 100))}%`, 1); }
    const b = new Blob(parts); if (e && b.size === +f.size) { e.whole = b; shelf.grew(e, b.size); } return b.arrayBuffer();
  }
  function msg(j, t, spin, btn) { if (j !== job) return; if (spin && j.pre) { j.pre.say.textContent = t; return; } j.pre = null; const b = $('.vb'), d = el('div', 'vmsg'); if (spin) d.append(el('i', 'spin')); d.append(el('p', '', t)); (btn || []).forEach(([n, fn, q]) => { const x = el('button', 'btn' + (q ? ' q' : ''), n); x.onclick = fn; d.append(x); }); b.replaceChildren(d); }
  const put = (j, ...n) => { if (j !== job) return; if (j.pre) { n.forEach(x => x.classList.add('now')); j.pre = null; } $('.vb').replaceChildren(...n); };
  const wide = zoom => Math.min($('.vb').clientWidth - 24, 940) * zoom + 'px';
  /** ระหว่างรอไฟล์ แสดงภาพหน้าแรกที่ Google ทำไว้แล้ว · ไม่มีภาพก็รอแบบเดิม · ถามรุ่นล่าสุดของไฟล์มาด้วย ของที่จำไว้จะได้ไม่เก่า */
  async function glance(f, p, j) {
    if (!drive.peek || !/^(pdf|image)$/.test(p.how)) return; let d; try { d = await drive.peek(f.id, j.stop.signal); } catch (e) { if (e.name !== 'AbortError' && e.status !== 401) console.warn('ดูภาพหน้าแรกไม่ได้', e); return; } if (j !== job) return;
    if (d.md5Checksum && f.md5Checksum && d.md5Checksum !== f.md5Checksum) { shelf.drop(keyOf(f)); return start({ ...f, md5Checksum: d.md5Checksum, size: d.size }, true); }
    if (!/^https:\/\/lh3\.googleusercontent\.com\//.test(d.thumbnailLink || '')) return;
    const i = new Image(); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.src = d.thumbnailLink.replace(/=s\d+[^=/]*$/, small ? '=s1200' : '=s1600'); try { await i.decode(); } catch (_) { return; } if (j !== job || !i.naturalWidth) return;
    if (j.first) return j.first(i); if (!$('.vb > .vmsg > .spin')) return;   // เปิดเสร็จแล้ว ถามรหัสอยู่ หรือเปิดไม่ได้
    const say = el('span', '', $('.vb .vmsg p').textContent), pill = el('div', 'vload'); pill.setAttribute('role', 'status'); pill.append(el('i', 'spin'), say); let box;
    if (p.how === 'pdf') { const g = el('div', 'vpg'); box = el('div', 'vp'); box.style.setProperty('--w', wide(1)); g.style.aspectRatio = i.naturalWidth + '/' + i.naturalHeight; g.append(i); box.append(g); } else { box = el('div', 'vi'); box.append(i); }
    j.pre = { say, img: i }; $('.vb').replaceChildren(box, pill);
  }
  const link = (j, buf, type) => { const u = URL.createObjectURL(new Blob([buf], { type })); j.end.push(() => URL.revokeObjectURL(u)); return u; };

  async function pdf(f, p, j) {
    const libs = pdfjs(); libs.catch(() => {}); const size = +f.size || 0, o = { cMapUrl: base + 'vendor/pdfjs/cmaps/', cMapPacked: true, standardFontDataUrl: base + 'vendor/pdfjs/standard_fonts/', wasmUrl: base + 'vendor/pdfjs/wasm/', iccUrl: base + 'vendor/pdfjs/iccs/', enableXfa: false, isEvalSupported: false };
    let rd = null, map = null;
    // ไฟล์ใหญ่ขอเฉพาะช่วงที่ใช้ เปิดหนังสือทั้งเล่มจึงไม่ต้องรอโหลดครบ
    if (!p.as && size > 6 * MB) {
      const part = async (a, b) => { const r = await drive.media(f.id, { range: [a, b - 1], signal: j.stop.signal }); if (r.status !== 206) { r.body && r.body.cancel(); throw new Unviewable('range'); } return new Uint8Array(await r.arrayBuffer()); };
      rd = DeskAhead.createReader({ part, size, shelf, entry: shelf.of(keyOf(f) || 'x' + Math.random()) }); j.end.push(() => rd.stop());
      // หัวไฟล์ สารบัญท้ายไฟล์ และตัวอ่าน PDF มาพร้อมกัน แล้วขอของหน้าแรกต่อเลย ไม่รอให้ตัวอ่านถาม
      map = rd.need(size - 4 * DeskAhead.B, size).then(() => DeskAhead.createMap(rd)); map.then(m => { return Promise.all([m.load(0), m.ends()]); }).catch(e => { if (j === job && e.status !== 401) console.warn('เดาล่วงหน้าไม่ได้ ใช้วิธีเดิม', e.message); });
      let head = null; try { head = await rd.get(0, 65536); } catch (e) { if (e.status === 401 || e.name === 'AbortError') throw e; rd.stop(); rd = map = null; /* ขอเป็นช่วงไม่ได้ โหลดทั้งไฟล์แทน */ }
      const lib = await libs; if (head) { const t = new lib.PDFDataRangeTransport(size, head); t.requestDataRange = (a, b) => { if (!rd.due(a, b)) rd.need(a, Math.max(b, a + 524288)).catch(() => {}); rd.get(a, b).then(d => t.onDataRange(a, d), e => trouble(e, f, j)); }; Object.assign(o, { range: t, rangeChunkSize: 65536, disableAutoFetch: true, disableStream: true }); }
    }
    if (!o.range) o.data = new Uint8Array(await read(f, p, j)); const lib = await libs; if (j !== job) return;
    const task = lib.getDocument(o); j.end.push(() => task.destroy());
    task.onPassword = (set, why) => { const fm = el('form', 'vmsg'), i = el('input', 'in'); i.type = 'password'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'รหัสของไฟล์'); const b = el('button', 'btn', 'เปิด'); fm.append(el('p', '', why === lib.PasswordResponses.INCORRECT_PASSWORD ? 'รหัสไม่ถูก ลองอีกครั้ง' : 'ไฟล์นี้ใส่รหัสไว้'), i, b); fm.onsubmit = e => { e.preventDefault(); e.stopPropagation(); const v = i.value; msg(j, 'กำลังเปิดไฟล์', 1); set(v); }; put(j, fm); i.focus(); };
    const doc = await task.promise; if (j !== job) return; const first = (await doc.getPage(1)).getViewport({ scale: 1 }), box = el('div', 'vp'), pages = []; let zoom = 1;
    const fit = () => parseFloat(wide(zoom)); let pic = j.pre && j.pre.img;
    const blank = g => g.d.replaceChildren(g.n === 1 && pic ? pic : el('i', 'spin'));   // ยังไม่ได้วาด: หน้าแรกใช้ภาพจาก Google หน้าอื่นหมุนรอ ไม่ใช่กระดาษเปล่า
    const paint = async g => { if (g.busy || g.done === zoom) return; if (!g.d.firstChild) blank(g); g.busy = true; const z = zoom; try { const pg = await doc.getPage(g.n), v1 = pg.getViewport({ scale: 1 }); g.d.style.aspectRatio = v1.width + '/' + v1.height; let s = fit() / v1.width * Math.min(devicePixelRatio || 1, 2); s *= Math.min(1, Math.sqrt(9e6 / (v1.width * v1.height * s * s))); const v = pg.getViewport({ scale: s }), c = el('canvas'); c.width = Math.ceil(v.width); c.height = Math.ceil(v.height); g.task = pg.render({ canvas: c, viewport: v }); await g.task.promise; if (g.near) { g.d.replaceChildren(c); g.done = z; } }
      catch (e) { if (j === job && e.name !== 'RenderingCancelledException') { console.error(e); g.d.replaceChildren(el('p', 'mute', `แสดงหน้า ${g.n} ไม่ได้`)); g.done = z; } } finally { g.busy = false; g.task = null; } if (j === job && g.near && g.done !== zoom) return paint(g); };
    // หน้าที่เห็นอยู่ก่อน แล้วค่อยหน้าข้างๆ แล้วค่อยโหลดหน้าถัดไปเผื่อไว้
    const seenNow = g => { const r = g.d.getBoundingClientRect(), v = $('.vb').getBoundingClientRect(); return r.bottom > v.top && r.top < v.bottom; }; let turn = 0;
    async function next() { const t = ++turn, near = pages.filter(g => g.near), now = near.filter(seenNow), at = (now[0] || near[0] || pages[0]).n; if (rd) rd.calm();
      const fetch = (n, low) => map && map.then(m => m.load(n - 1, { low, max: (low ? 16 : 40) * MB })).catch(() => {});
      now.forEach(g => fetch(g.n)); await Promise.all(now.map(paint)); if (t !== turn || j !== job) return;
      for (const g of near) if (!now.includes(g)) { await paint(g); if (t !== turn || j !== job) return; }
      if (!lite) for (let n = at + 1; n <= Math.min(doc.numPages, at + (small ? 2 : 4)); n++) { await fetch(n, 2); if (t !== turn || j !== job) return; } }
    const io = new IntersectionObserver(es => { es.forEach(e => { const g = pages[e.target.dataset.n - 1]; g.near = e.isIntersecting; if (!g.near) { if (g.task) g.task.cancel(); g.d.replaceChildren(); g.done = 0; } }); next(); }, { root: $('.vb'), rootMargin: '900px 0px' }); j.end.push(() => io.disconnect());
    for (let n = 1; n <= doc.numPages; n++) { const d = el('div', 'vpg'); d.dataset.n = n; d.style.aspectRatio = first.width + '/' + first.height; d.setAttribute('role', 'img'); d.setAttribute('aria-label', `หน้า ${n}`); pages.push({ n, d }); box.append(d); }
    const size1 = () => { box.style.setProperty('--w', fit() + 'px'); }; blank(pages[0]); put(j, box); size1(); pages.forEach(g => io.observe(g.d));
    j.first = i => { pic = i; if (!pages[0].d.querySelector('canvas')) blank(pages[0]); };   // ภาพหน้าแรกมาทีหลังตัวไฟล์
    const no = el('span', 'num'), b = $('.vb'), where = () => { const m = b.getBoundingClientRect().top + b.clientHeight / 3; let k = pages.findIndex(g => g.d.getBoundingClientRect().bottom > m); if (k < 0) k = pages.length - 1; no.textContent = `${k + 1} / ${pages.length}`; };
    const set = z => { z = Math.min(4, Math.max(.5, z)); if (z === zoom) return; const y = (b.scrollTop + b.clientHeight / 2) / b.scrollHeight; zoom = z; size1(); b.scrollTop = y * b.scrollHeight - b.clientHeight / 2; pages.forEach(g => g.near && paint(g)); };
    // เปิดจากผลค้นหาข้างในไฟล์: หาหน้าที่มีคำนั้น แล้วพาไปหน้าแรกที่พบ
    const flat = s => s.normalize('NFKC').toLowerCase().replace(/[\s\u0000-\u001f\u200b]+/g, ''), hits = [];
    // PDF ไทยจำนวนมากเก็บสระบนล่างและวรรณยุกต์เพี้ยน จึงเทียบแบบเหลือแต่ตัวอักษรหลักเมื่อไม่พบแบบตรงตัว
    const bones = s => flat(s).replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, ''), near = []; let hn = 0, seek = null;
    const go = k => { hn = k % hits.length; pages[hits[hn] - 1].d.scrollIntoView({ block: 'start' }); say(); }, say = end => { seek.textContent = hits.length ? `พบ ${hits.length} หน้า · ถัดไป` : end ? 'ไม่พบคำนี้ในตัวหนังสือ' : 'กำลังหาคำ'; seek.disabled = !hits.length; };
    async function hunt() { const w = flat(j.find), wb = bones(j.find), y = b.scrollTop; seek = el('button', 'btn q seek'); seek.onclick = () => go(hn + 1); $('.vf').append(seek); say();
      try { for (let n = 1; n <= doc.numPages && j === job; n++) { const t = await (await doc.getPage(n)).getTextContent(); if (j !== job) return; const s = t.items.map(i => i.str || '').join(''); if (!flat(s).includes(w)) { if (wb.length > 1 && bones(s).includes(wb)) near.push(n); continue; } hits.push(n); if (hits.length === 1 && Math.abs(b.scrollTop - y) < 40) go(0); else say(); } if (j !== job) return; if (!hits.length && near.length) { hits.push(...near); if (Math.abs(b.scrollTop - y) < 40) return go(0); } say(1); } catch (e) { if (j === job) { console.warn('หาคำในไฟล์ไม่ได้', e); seek.remove(); } } }
    const zb = (t, l, k) => { const x = el('button', 'icb', t); x.setAttribute('aria-label', l); x.onclick = () => set(zoom * k); return x; };
    b.onscroll = where; j.end.push(() => { b.onscroll = null; }); let w = b.clientWidth; const ro = new ResizeObserver(() => { if (b.clientWidth === w) return; w = b.clientWidth; size1(); pages.forEach(g => { g.done = 0; g.near && paint(g); }); }); ro.observe(b); j.end.push(() => ro.disconnect());
    $('.vf').replaceChildren(zb('−', 'ย่อ', .8), no, zb('+', 'ขยาย', 1.25)); $('.vf').hidden = false; where(); if (j.find) hunt();
  }
  const HOW = {
    pdf,
    async image(f, p, j) { const i = new Image(), b = await read(f, p, j); i.alt = f.name; i.src = link(j, b, f.mimeType); try { await i.decode(); } catch (_) { throw new Unviewable('เบราว์เซอร์นี้เปิดรูปชนิดนี้ไม่ได้'); } const d = el('button', 'vi'); d.setAttribute('aria-label', 'ขยายหรือย่อรูป'); d.onclick = () => d.classList.toggle('big'); d.append(i); put(j, d); },
    async video(f, p, j) { const v = el(p.how), b = await read(f, p, j, 'กำลังโหลด'); v.controls = true; v.playsInline = true; v.className = 'vv'; v.onerror = () => j === job && trouble(new Unviewable('เบราว์เซอร์นี้เล่นไฟล์ชนิดนี้ไม่ได้'), f, j); v.src = link(j, b, f.mimeType === 'video/quicktime' ? 'video/mp4' : f.mimeType); put(j, v); },
    async word(f, p, j) {
      const b = await read(f, p, j); await zip(); await script('vendor/office/docx-preview.min.js'); if (j !== job) return; const host = el('div', 'vw'), sh = host.attachShadow({ mode: 'open' }), css = el('div'), body = el('div');
      try { await docx.renderAsync(b, body, css, { renderAltChunks: false, ignoreFonts: true, useBase64URL: true, renderComments: false }); } catch (e) { console.error(e); throw new Unviewable('อ่านไฟล์ Word นี้ไม่ได้ ไฟล์อาจเสียหรือใส่รหัสไว้'); }
      body.querySelectorAll('iframe,object,embed,script,form').forEach(x => x.remove()); body.querySelectorAll('a').forEach(a => { const h = a.getAttribute('href') || ''; if (/^https?:\/\//i.test(h)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } else a.removeAttribute('href'); });
      const fix = el('style', '', ':host{display:block}.docx-wrapper{background:none!important;padding:0!important}.docx-wrapper>section.docx{box-shadow:0 6px 24px #24508a26!important;margin:0 auto 16px!important;overflow:hidden}'); sh.append(css, fix, body); put(j, host); if (j.find) { const w = j.find.toLowerCase(), e = [...body.querySelectorAll('p')].find(x => x.textContent.toLowerCase().includes(w)); if (e) { e.style.background = '#ffe9a8'; setTimeout(() => e.scrollIntoView({ block: 'center' }), 60); } }
      // หน้ากระดาษกว้างกว่าจอ: ย่อทั้งหน้าให้พอดี
      const fit = () => { const s = body.querySelector('section.docx'); if (!s) return; body.style.zoom = 1; body.style.zoom = Math.min(1, (host.clientWidth - 8) / s.offsetWidth); }; fit(); const vb = $('.vb'); let w = vb.clientWidth; const ro = new ResizeObserver(() => { if (vb.clientWidth !== w) { w = vb.clientWidth; fit(); } }); ro.observe(vb); j.end.push(() => ro.disconnect());
    },
    async sheet(f, p, j) {
      const b = await read(f, p, j); await zip(); let s; try { s = await xlsx(b, JSZip); } catch (e) { console.error(e); throw e instanceof Unviewable ? e : new Unviewable('อ่านไฟล์ตารางนี้ไม่ได้ ไฟล์อาจเสียหรือใส่รหัสไว้'); }
      const box = el('div', 'vs'), tabs = el('div', 'chips'), bs = s.map(x => { const c = el('button', 'chip', x.name); c.onclick = () => pick(x, c); tabs.append(c); return c; }), slot = el('div');
      let turn = 0; async function pick(x, c) { const t = ++turn; bs.forEach(y => y.setAttribute('aria-pressed', y === c)); slot.replaceChildren(el('i', 'spin')); let n; try { n = table(await x.load()); } catch (e) { console.error(e); n = el('p', 'err', 'อ่านแผ่นนี้ไม่ได้'); } if (t === turn) slot.replaceChildren(n); }
      if (!s.length) throw new Unviewable('ไฟล์นี้ไม่มีแผ่นงานให้แสดง'); if (s.length > 1) box.append(tabs); box.append(slot); put(j, box); await pick(s[0], bs[0]);
    },
    async csv(f, p, j) { put(j, table(csv(decode(await read(f, p, j)), /\.tsv$/i.test(f.name) ? '\t' : ''))); },
    async text(f, p, j) { const t = decode(await read(f, p, j)), pre = el('pre', 'vx', t.slice(0, 5e5)); put(j, pre, ...(t.length > 5e5 ? [el('p', 'note', 'ไฟล์ยาวมาก แสดงเฉพาะช่วงต้น')] : [])); }
  };
  HOW.audio = HOW.video;

  const keep = f => actions.down && actions.can(f) ? [['ดาวน์โหลด', actions.down, 1]] : []; // ไฟล์แนบในเมลใช้ปุ่มหลักของมันเอง
  function trouble(e, f, j) {
    if (j !== job || e.name === 'AbortError') return; const out = [outName, actions.ext, 1], get = keep(f); $('.vf').hidden = true;
    if (e.status === 401) { actions.expired(); return msg(j, 'หมดเวลาเข้าสู่ระบบ', 0, [['ต่ออายุแล้วเปิดต่อ', () => actions.renew().then(() => start(f), x => msg(j, x.message, 0, [['ลองใหม่', () => start(f)]]))]]); }
    if (e instanceof Unviewable) return msg(j, e.message, 0, [[outName, actions.ext], ...get]);
    if (/exportSizeLimitExceeded/.test(e.reason || '')) return msg(j, 'เอกสารนี้ใหญ่เกินที่ Google ยอมส่งมาแสดงในแอป', 0, [[outName, actions.ext]]);
    console.error(e);
    msg(j, 'เปิดไม่สำเร็จ: ' + e.message, 0, [['ลองใหม่', () => start(f)], out]);
  }
  function stop() { if (!job) return; const j = job; job = null; j.stop.abort(); j.end.forEach(fn => { try { fn(); } catch (e) { console.warn(e); } }); }
  async function start(f, sure) {
    stop(); const j = job = { stop: new AbortController(), end: [], find }, p = plan(f), size = +f.size || 0; $('.vf').hidden = true;
    if (!p) return msg(j, 'ไฟล์ชนิดนี้ยังเปิดในแอปไม่ได้', 0, [[outName, actions.ext], ...keep(f)]);
    if (size > MAX && p.how !== 'pdf') return msg(j, 'ไฟล์ใหญ่เกินกว่าจะเปิดในแอป', 0, [[outName, actions.ext], ...keep(f)]);
    if (size > ASK && p.how !== 'pdf' && !sure) return msg(j, `ไฟล์นี้ ${Math.round(size / MB)} MB ต้องโหลดมาทั้งไฟล์ก่อนเปิด`, 0, [['โหลดแล้วเปิด', () => start(f, true)], [outName, actions.ext, 1]]);
    msg(j, 'กำลังเปิดไฟล์', 1); try { glance(f, p, j); await HOW[p.how](f, p, j); } catch (e) { trouble(e.name === 'InvalidPDFException' ? new Unviewable('ไฟล์ PDF นี้เสีย เปิดไม่ได้') : e, f, j); }
  }
  dlg.innerHTML = `<div class="vh"><button class="icb" data-v="shut" aria-label="ปิดไฟล์">${icon('x')}</button><h2 id="vt"></h2>${actions.down ? `<button class="icb" data-v="down" aria-label="ดาวน์โหลด">${icon('down')}</button>` : ''}<button class="icb" data-v="star">${icon('star')}</button><button class="icb" data-v="info" aria-label="คำสั่งและรายละเอียด">${icon('more')}</button><button class="btn" data-v="ext">${icon('ext')}<span></span></button></div><div class="vb" tabindex="0"></div><div class="vf" hidden></div>`;
  const close = () => { if (!dlg.open) return; stop(); $('.vb').querySelectorAll('video,audio').forEach(m => m.pause()); dlg.close(); setTimeout(() => { if (!dlg.open) $('.vb').replaceChildren(); }, 320); onClose(); };   // เนื้อไฟล์อยู่จนหน้าต่างจางหมด
  dlg.addEventListener('cancel', e => { e.preventDefault(); api.close(); });
  dlg.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; ({ shut: api.close, down: actions.down, star: actions.star, info: actions.info, ext: actions.ext })[b.dataset.v](); });
  // ปุ่มย้อนกลับของโทรศัพท์ปิดไฟล์ ไม่ใช่ออกจากแอป
  root.addEventListener('popstate', close);
  const api = {
    open(f, note, word) { find = word || ''; $('#vt').textContent = f.name; $('[data-v=ext] span').textContent = (f.mimeType || '').startsWith(G) ? 'แก้ไข' : outName.replace('เปิดใน ', ''); $('[data-v=ext]').setAttribute('aria-label', (f.mimeType || '').startsWith(G) ? 'เปิดแก้ไขใน Google' : outName); api.star(note); if (!dlg.open) { dlg.showModal(); history.pushState({ view: 1 }, ''); onOpen(); } if (actions.down) $('[data-v=down]').hidden = !actions.can(f); start(f); },
    close() { close(); if (history.state && history.state.view) history.back(); },
    star({ on, off }) { const b = $('[data-v=star]'); b.setAttribute('aria-pressed', !!on); b.setAttribute('aria-label', on ? 'เอาดาวออก' : 'ติดดาว'); b.disabled = !!off; }
  };
  return api;
}
const X = { createViewer, plan, xlsx, csv, show, decode };
if (typeof module !== 'undefined') module.exports = X; else root.DeskView = X;
})(typeof window === 'undefined' ? globalThis : window);
