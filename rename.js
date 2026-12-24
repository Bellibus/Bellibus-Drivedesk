/* rename.js — จัดชื่อไฟล์: เสนอชื่อใหม่จากชื่อเดิม แสดงคู่กันให้แก้หรือเอาออก แล้วเปลี่ยนเมื่อกดยืนยันเท่านั้น
   ไม่เติมวันที่ ไม่แปลงปี ไม่แก้คำสะกด ไม่ตัดคำว่า new/ใหม่/final · กติกาของแต่ละโฟลเดอร์อยู่ในไฟล์ค่าของแอป ไม่อยู่ในโค้ด */
(function (root) {
const MAX = 100, MAXLEN = 200, HANDS = 50;
const SITE = '(?:z-?lib(?:rary)?|1lib|libgen|welib|annas?-archive|pdfdrive)';
const VAGUE = /^(S__\d+|IMG[_-]?\d+|สเปรดชีตไม่มีชื่อ|เอกสารไม่มีชื่อ|งานนำเสนอไม่มีชื่อ|untitled|download)/i;
/** นามสกุลต้องขึ้นต้นด้วยตัวอักษร ชื่อที่จบด้วย “4.0” จึงไม่ถูกมองเป็นนามสกุล · ไฟล์ของ Google ไม่มีนามสกุล */
function split(name, google) { const m = google ? null : /^(.+?)(\.(?:[a-z][a-z0-9]{0,4}|7z|3gp))$/i.exec(name); return m ? [m[1], m[2]] : [name, '']; }
const vague = name => { const b = split(name)[0].trim(); return VAGUE.test(b) || /^\d{5,}(_\d+)?$/.test(b); };

/** คืนชื่อใหม่กับเหตุผล ชื่อที่ดีอยู่แล้วต้องได้ชื่อเดิมกลับไปทุกตัวอักษร   rule = RegExp ของโฟลเดอร์ หรือ null */
function tidy(name, { google = false, rule = null } = {}) {
  let [s, ext] = split(name, google); const why = [];
  const step = (label, fn) => { const v = fn(s); if (v !== s && v.trim()) { s = v; if (!why.includes(label)) why.push(label); } };
  step('ตัดคำว่าสำเนา', v => v.replace(/^\s*(?:(?:สำเนาของ|copy of)\s+)+/i, '').replace(/\s+-\s+(?:copy|สำเนา)$/i, ''));
  step('ตัดชื่อเว็บและรหัสที่ติดมา', v => {
    const w = v.replace(/(\s*--\s*[0-9a-f]{32})\s*--\s*an(?:n|na.{0,12})?$/i, '$1').replace(new RegExp(`\\s*[({\\[][^(){}\\[\\]]*\\b${SITE}\\b[^(){}\\[\\]]*[)}\\]]`, 'gi'), '').replace(new RegExp(`[\\s_-]+${SITE}\\.[a-z]{2,4}(?=\\s*(?:\\(\\d{1,2}\\))?\\s*$)`, 'i'), '')
      .replace(/\s*--\s*isbn1[03]\s*[\dx-]+/gi, '').replace(/\s*--\s*[0-9a-f]{32}\b/gi, '').replace(/\s*--\s*anna.{0,2}s archive/gi, '').replace(/\{\d{6,}\}/g, '');
    return w === v ? v : w.replace(/\s*\(\s*etc\.?\s*\)/gi, '').replace(/&_039_/g, "'").replace(/[\s_-]+$/, ''); });
  step('ตัดเลขไฟล์ซ้ำท้ายชื่อ', v => v.replace(/\s*\(\d{1,2}\)\s*$/, ''));
  step('ลบช่องว่างเกิน', v => v.replace(/[\u200b\ufeff]/g, '').replace(/\s+/g, ' ').replace(/([(\[{]) /g, '$1').replace(/ ([)\]}])/g, '$1').trim());
  if (rule && !rule.test(s + ext)) step('แก้รหัสให้ตรงแบบของโฟลเดอร์', v => {
    const m = /^([A-Z]{2,5})\s*-\s*(\d{1,3})(?:\s*-\s*(.+))?$/.exec(v); if (!m) return v;
    const t = m[3], code = m[1] + '-' + m[2].padStart(3, '0');
    if (t && t[0] === '(' && t.slice(-1) !== ')') return v; // มีของต่อท้ายวงเล็บ เดาไม่ได้
    const w = code + (t ? '-' + (t[0] === '(' ? t : `(${t.replace(/([^\s(])\(/g, '$1 (')})`) : ''); return rule.test(w + ext) ? w : v; });
  if (why.length) s = s.replace(/[\/\\]/g, '-');
  return { name: s + ext, why };
}
const key = s => s.normalize('NFC').toLowerCase();

/** files: [{ id, n, p, google, rule }] เฉพาะที่แก้ได้   คืน rows = มีชื่อเสนอ · hand = ต้องตั้งเอง */
function plan(files) {
  const rows = [], hand = [];
  files.forEach(f => {
    const r = tidy(f.n, f), base = { id: f.id, p: f.p, from: f.n, ext: split(f.n, f.google)[1] };
    if (vague(r.name)) hand.push({ ...base, to: f.n, on: false, why: ['ชื่อไม่บอกเนื้อหา'] });
    else if (r.name !== f.n) rows.push({ ...base, to: r.name, on: true, why: r.why });
    else if (f.rule && !f.rule.test(f.n) && /^[A-Z]{2,5}\s*-/.test(f.n)) hand.push({ ...base, to: f.n, on: false, why: ['รหัสไม่ตรงแบบของโฟลเดอร์'] });
  });
  return { rows, hand };
}
/** ตรวจทุกแถวใหม่ทุกครั้งที่มีการแก้   near(โฟลเดอร์) = ทุกชื่อที่อยู่ในนั้นตอนนี้ [{ id, n }] */
function check(rows, near) {
  const seen = new Map(), at = (p, n) => p + '\n' + key(n), add = (k, id) => seen.has(k) ? seen.get(k).add(id) : seen.set(k, new Set([id]));
  [...new Set(rows.map(r => r.p))].forEach(p => near(p).forEach(x => add(at(p, x.n), x.id)));
  rows.forEach(r => { if (r.to !== r.from) add(at(r.p, r.to), r.id); });
  rows.forEach(r => { const s = seen.get(at(r.p, r.to));
    r.bad = r.to === r.from ? '' : !split(r.to, !r.ext)[0].trim() ? 'ใส่ชื่อก่อน' : r.to.length > MAXLEN ? `ยาวเกิน ${MAXLEN} ตัวอักษร ย่อให้สั้นลงก่อน` : s && [...s].some(id => id !== r.id) ? 'ซ้ำกับไฟล์อื่นในโฟลเดอร์เดียวกัน' : ''; });
  return rows;
}
/** ชื่อที่พิมพ์เอง: นามสกุลเดิมต้องอยู่ครบ */
function typed(v, ext) { v = v.replace(/[\r\n]+/g, ' ').replace(/[\/\\]/g, '-').trim(); return !ext || !v ? v : v.toLowerCase().endsWith(ext.toLowerCase()) ? v.slice(0, -ext.length).trim() + ext : v + ext; }

/* ---------- หน้าต่าง ---------- */
function createNamer({ files, near, title, dlg, esc, icon, cancel, apply }) {
  let dir = 0, sub = true, rows = [], hand = [], more = 0, handMore = 0, open = false;
  const $ = s => document.querySelector(s), all = () => [...rows, ...hand], ready = () => all().filter(r => r.on && !r.bad && r.to !== r.from);
  const row = (r, i) => `<div class="nr" data-i="${i}"><button type="button" class="nck" role="checkbox" data-act="nameon" data-i="${i}" aria-label="เปลี่ยนชื่อ ${esc(r.from)}"></button><div class="grow"><p class="sm mute">${esc(r.from)}</p><textarea class="in" rows="1" data-name="${i}" aria-label="ชื่อใหม่ของ ${esc(r.from)}" spellcheck="false" autocomplete="off">${esc(r.to)}</textarea><p class="sm mute nw">${r.why.join(' · ')}</p><p class="err sm" role="alert"></p></div></div>`;
  const fit = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 3 + 'px'; };
  function paint() {
    check(all(), near); const a = all();
    a.forEach((r, i) => { const e = $(`.nr[data-i="${i}"]`); if (!e) return; const b = e.querySelector('.nck'), on = r.on && !r.bad && r.to !== r.from; b.setAttribute('aria-checked', on); b.disabled = !!r.bad || r.to === r.from; e.querySelector('.err').textContent = r.bad; });
    const n = ready().length, ok = $('#nameok'); if (ok) { ok.disabled = !n || n > MAX; ok.textContent = n > MAX ? `เลือกได้ครั้งละ ${MAX} ไฟล์` : n ? `เปลี่ยนชื่อ ${n} ไฟล์` : 'เปลี่ยนชื่อ'; }
  }
  function draw() {
    const p = plan(files(dir, sub)); more = Math.max(0, p.rows.length - MAX); rows = p.rows.slice(0, MAX); handMore = Math.max(0, p.hand.length - HANDS); hand = p.hand.slice(0, HANDS);
    const k = rows.length, none = !k && !hand.length;
    dlg('จัดชื่อไฟล์', `<p>${esc(title(dir))}</p><button type="button" class="tog" role="switch" aria-checked="${sub}" data-act="namesub">รวมโฟลเดอร์ย่อย<i></i></button>`
      + (k ? `<p class="note">บรรทัดบนคือชื่อเดิม ช่องล่างคือชื่อใหม่ แก้ได้ หรือแตะวงกลมเพื่อเอาไฟล์นั้นออก${more ? ` <b>แสดง ${MAX} ไฟล์แรก</b> เหลืออีก ${more} ไฟล์ เปลี่ยนชุดนี้แล้วเปิดใหม่เพื่อทำต่อ` : ''}</p><div class="nl">${rows.map(row).join('')}</div>` : none ? '<p class="note">ชื่อไฟล์เรียบร้อยแล้ว ไม่มีอะไรต้องแก้</p>' : '<p class="note">ไม่มีชื่อที่แอปแก้ให้ได้ เหลือไฟล์ที่ต้องตั้งชื่อเอง</p>')
      + (hand.length ? `<details class="nh"${open || !k ? ' open' : ''}><summary>ต้องตั้งชื่อเอง ${hand.length + handMore} ไฟล์</summary><p class="mute sm">แอปไม่เดาชื่อให้ไฟล์เหล่านี้ พิมพ์ชื่อใหม่ในช่องได้เลย${handMore ? ` แสดง ${HANDS} ไฟล์แรก` : ''}</p><div class="nl">${hand.map((r, i) => row(r, i + k)).join('')}</div></details>` : ''),
      cancel + '<button type="button" class="btn" id="nameok" data-act="nameok"></button>', 'names');
    $('#dlg .db').scrollTop = 0; paint(); document.querySelectorAll('#dlg textarea').forEach(fit); const h = $('.nh'); if (h) h.addEventListener('toggle', () => { open = h.open; h.querySelectorAll('textarea').forEach(fit); });
  }
  document.addEventListener('input', e => { const i = e.target.dataset && e.target.dataset.name; if (i == null) return; const r = all()[i]; r.to = typed(e.target.value, r.ext); r.on = r.to !== r.from; fit(e.target); paint(); });
  document.addEventListener('change', e => { const i = e.target.dataset && e.target.dataset.name; if (i != null) { e.target.value = all()[i].to; fit(e.target); } });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.name != null) { e.preventDefault(); e.target.blur(); } });
  return { open(d) { dir = d; sub = true; open = false; draw(); }, sub() { sub = !sub; draw(); }, toggle(i) { const r = all()[i]; r.on = !r.on; paint(); }, ok() { const a = ready().map(({ id, from, to }) => ({ id, from, to })); if (a.length && a.length <= MAX) apply(a); } };
}
const X = { tidy, plan, check, typed, vague, split, createNamer, MAX };
if (typeof module !== 'undefined') module.exports = X; else root.DeskNames = X;
})(typeof window === 'undefined' ? globalThis : window);
