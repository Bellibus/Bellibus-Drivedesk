/* mail.js — อ่านและกรอง Gmail อ่านอย่างเดียว ไฟล์นี้ส่งคำขอแบบ GET เท่านั้น จึงส่ง ลบ หรือแก้เมลไม่ได้
   ทุกอย่างในเมลมาจากคนแปลกหน้า: ข้อความผ่าน esc ก่อนขึ้นจอ เนื้อเมล HTML ผ่าน clean แล้วอยู่ในกรอบที่ไม่ให้สคริปต์ทำงาน
   ไม่เก็บเนื้อเมลลงเครื่อง จำแค่ว่าเชื่อมแล้ว เวลาที่ดูล่าสุด และรหัสเมลที่เปิดแล้ว */
(function (root) {
const API = 'https://gmail.googleapis.com/gmail/v1/users/me', SCOPE = 'https://www.googleapis.com/auth/gmail.readonly', KEY = 'bellibus-mail', PAGE = 25, EVERY = 120000;
const TABS = [['all', 'ทั้งหมด'], ['unread', 'ยังไม่อ่าน'], ['file', 'มีไฟล์แนบ'], ['star', 'ติดดาว'], ['hide', 'ซ่อนไว้']];
const AGE = [['', 'ทุกช่วงเวลา'], ['1d', '1 วันล่าสุด'], ['7d', '7 วันล่าสุด'], ['30d', '30 วันล่าสุด'], ['1y', '1 ปีล่าสุด']];
const GROUP = [['', 'ทุกกลุ่ม'], ['primary', 'หลัก'], ['updates', 'อัปเดต'], ['promotions', 'โปรโมชัน'], ['social', 'โซเชียล']];

/** ผู้ส่งที่ซ่อน: เก็บเป็นคำที่ใช้กับ from: ได้เลย ตัดเครื่องหมายที่เปลี่ยนความหมายของคำค้นออก */
const term = s => String(s || '').replace(/[^\p{L}\p{M}\p{N}@._+\- ]/gu, ' ').replace(/\s+/g, ' ').trim().replace(/^[-@. ]+/, '').toLowerCase().slice(0, 80);
const from = t => 'from:' + (t.includes(' ') ? `"${t}"` : t);
const FREE = /^(gmail|googlemail|hotmail|outlook|live|msn|yahoo|ymail|icloud|me|mac|proton|protonmail|aol)\./;
/** ชื่อเว็บหลักของผู้ส่ง เช่น a@news.shop.co.th -> shop.co.th  อีเมลส่วนตัวที่ใครก็สมัครได้คืนค่าว่าง */
function site(mail) {
  const p = term(mail.split('@')[1]).split('.').filter(Boolean), n = p.at(-1) && p.at(-1).length === 2 && /^(co|com|or|org|go|gov|ac|edu|in|net|mi)$/.test(p.at(-2)) ? 3 : 2, d = p.slice(-n).join('.');
  return p.length < n || FREE.test(d) ? '' : d;
}
/** คำค้นแบบเดียวกับช่องค้นหาของ Gmail  พิมพ์คำค้นหรือดูดาว = หาทุกที่ ไม่ใช่แค่กล่องเข้า และรวมผู้ส่งที่ซ่อนด้วย */
function query({ tab, age, group, text, hide = [] }) {
  const t = (text || '').trim();
  return [tab === 'hide' ? `{${hide.map(from).join(' ')}}` : t || tab === 'star' ? '' : hide.map(x => '-' + from(x)).join(' '), t || tab === 'star' ? '' : 'in:inbox', { unread: 'is:unread', file: 'has:attachment', star: 'is:starred' }[tab], group && 'category:' + group, age && 'newer_than:' + age, t].filter(Boolean).join(' ');
}

/* ---------- แปลงคำตอบของ Gmail ---------- */
/** ตัดอักขระที่ใช้สลับทิศตัวหนังสือ ซึ่งใช้ปลอมชื่อคนส่งหรือนามสกุลไฟล์ได้ */
const plain = s => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim();
const bytes = s => Uint8Array.from(atob(String(s || '').replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
/** UTF-8 ก่อน ไม่ใช่ค่อยใช้ชุดอักษรที่เมลบอก */
function text(b, charset) { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (_) { try { return new TextDecoder(charset || 'windows-874').decode(b); } catch (_) { return new TextDecoder().decode(b); } } }
const words = s => String(s || '').replace(/(\?=)\s+(=\?)/g, '$1$2').replace(/=\?([\w-]+)(?:\*\w+)?\?([bq])\?([^?]*)\?=/gi, (m, c, e, v) => { try { return text(/b/i.test(e) ? bytes(v) : Uint8Array.from(v.replace(/_/g, ' ').replace(/=([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))), x => x.charCodeAt(0)), c); } catch (_) { return m; } });
const head = (p, n) => { const h = (p && p.headers || []).find(h => h.name.toLowerCase() === n); return h ? plain(words(h.value)) : ''; };
function person(s) { const m = /^(.*?)<([^<>]*)>\s*$/.exec(s), mail = (m ? m[2] : s).trim(), name = m ? m[1].trim().replace(/^"(.*)"$/, '$1').replace(/\\(.)/g, '$1').trim() : ''; return { name: name || mail || 'ไม่ทราบผู้ส่ง', mail }; }
const parts = p => p ? [p, ...(p.parts || []).flatMap(parts)] : [];
const cidOf = p => head(p, 'content-id').replace(/^<|>$/g, '');
/** ไฟล์แนบจริง ไม่นับรูปที่ฝังอยู่ในเนื้อเมล */
const files = p => parts(p).filter(x => x.filename && !(/^image\//.test(x.mimeType) && cidOf(x) && !/^attachment/i.test(head(x, 'content-disposition')))).map(x => ({ name: plain(x.filename), mime: x.mimeType || '', size: x.body && x.body.size || 0, aid: x.body && x.body.attachmentId, data: x.body && x.body.data }));
function summary(m) {
  const L = m.labelIds || [];
  return { id: m.id, tid: m.threadId, at: +m.internalDate || 0, from: person(head(m.payload, 'from')), to: head(m.payload, 'to'), subject: head(m.payload, 'subject') || '(ไม่มีหัวข้อ)', snip: plain(entity(m.snippet)), unread: L.includes('UNREAD'), star: L.includes('STARRED'), sent: L.includes('SENT') && !L.includes('INBOX'), files: files(m.payload) };
}
/** snippet ของ Gmail มาเป็นข้อความที่แปลงอักขระพิเศษไว้ */
const entity = s => String(s || '').replace(/&#(\d+);|&(amp|lt|gt|quot);/g, (_, n, k) => n ? String.fromCodePoint(Math.min(+n, 0x10ffff)) : { amp: '&', lt: '<', gt: '>', quot: '"' }[k]);

/* ---------- คุยกับ Gmail: มีแต่คำสั่งอ่าน ---------- */
function createGmail({ call }) {
  const get = async (path, q) => { try { return await (await call('GET', API + path, { query: q })).json(); } catch (e) { if (e.status === 404) e.message = 'ไม่พบเมลนี้แล้ว อาจถูกลบไปแล้ว'; throw e; } };
  const P = 'filename,mimeType,headers,body(size,attachmentId)', deep = n => n ? `${P},parts(${deep(n - 1)})` : P;
  const brief = `id,threadId,labelIds,snippet,internalDate,payload(${deep(4)})`, enc = encodeURIComponent;
  return {
    list: (q, pageToken, maxResults = PAGE) => get('/messages', { q, pageToken, maxResults }),
    brief: async id => summary(await get('/messages/' + enc(id), { format: 'full', fields: brief })),
    full: id => get('/messages/' + enc(id), { format: 'full' }),
    file: async (id, f) => bytes(f.data || (await get(`/messages/${enc(id)}/attachments/${enc(f.aid)}`)).data)
  };
}

/* ---------- เนื้อเมล ---------- */
const DROP = 'script,noscript,iframe,frame,frameset,object,embed,applet,link,meta,base,template,svg,math,video,audio,source,track,portal,input,button,select,textarea,title';
/** คืนเนื้อเมลที่ไม่มีสคริปต์ ไม่มีฟอร์ม และไม่โหลดอะไรจากเว็บนอก (รูปจากเว็บนอกใช้ตามรอยว่าเปิดเมลแล้วได้)  images: cid -> data URL */
function clean(html, images = new Map()) {
  const d = new DOMParser().parseFromString(html.replace(/<base\b/gi, '<x-base'), 'text/html'); let hidden = 0; d.querySelectorAll(DROP).forEach(e => e.remove()); d.querySelectorAll('form').forEach(f => f.replaceWith(...f.childNodes));
  const css = s => s.replace(/@import[^;]*;?/gi, '').replace(/url\s*\([^)]*\)/gi, 'none'); d.querySelectorAll('style').forEach(s => { s.textContent = css(s.textContent); });
  d.querySelectorAll('*').forEach(e => {
    const src = e.localName === 'img' ? e.getAttribute('src') || '' : '', href = /^(a|area)$/.test(e.localName) ? (e.getAttribute('href') || '').trim() : '';
    [...e.attributes].forEach(a => { if (/^on|^(src|srcset|href|xlink:href|background|poster|action|formaction|ping|target|autofocus|contenteditable|tabindex|usemap|is|slot)$/i.test(a.name)) e.removeAttribute(a.name); });
    if (e.hasAttribute('style')) e.setAttribute('style', css(e.getAttribute('style')));
    if (e.localName === 'img') { const own = /^cid:/i.test(src) ? images.get(safe(src.slice(4))) : /^data:image\/(png|jpe?g|gif|webp);/i.test(src) ? src : ''; if (own) e.setAttribute('src', own); else { if (!/^1$|^0$/.test(e.getAttribute('width') || '')) hidden++; const t = plain(e.getAttribute('alt')); e.replaceWith(t ? d.createTextNode(t) : ''); } }
    if (/^(https?:\/\/|mailto:)/i.test(href)) { e.setAttribute('href', href); e.setAttribute('target', '_blank'); e.setAttribute('rel', 'noopener noreferrer'); e.setAttribute('title', plain(href).slice(0, 200)); }
  });
  return { doc: d, hidden };
}
const safe = s => { try { return decodeURIComponent(s); } catch (_) { return s; } };
function frame(host, doc) {
  const f = document.createElement('iframe'); f.className = 'mbody'; f.title = 'เนื้อเมล'; f.setAttribute('sandbox', 'allow-same-origin allow-popups allow-popups-to-escape-sandbox'); f.referrerPolicy = 'no-referrer'; host.replaceChildren(f);
  const fill = () => {
    const w = f.contentDocument; if (!w || !w.body || w.body.dataset.ok) return; const st = w.createElement('style'); st.textContent = 'html{background:#fff;color:#1f3a5c;color-scheme:light;-webkit-text-size-adjust:100%}body{margin:0;padding:14px;font:16px/1.6 Prompt,"Leelawadee UI",Tahoma,sans-serif;overflow-wrap:anywhere;box-sizing:border-box}img{max-width:100%;height:auto}pre{white-space:pre-wrap}';
    w.head.append(st, ...[...doc.head.querySelectorAll('style')].map(s => w.importNode(s, true))); const bs = doc.body.getAttribute('style'); if (bs) w.body.setAttribute('style', bs); const bg = doc.body.getAttribute('bgcolor'); if (bg) w.body.setAttribute('bgcolor', bg);
    w.body.append(...[...doc.body.childNodes].map(n => w.importNode(n, true))); w.body.dataset.ok = 1;
    // เมลส่วนใหญ่กว้างตายตัว จอเล็กกว่านั้นให้ย่อลงพอดี
    let was = 0; const fit = () => { const r = w.documentElement; if (!f.isConnected || !f.clientWidth) return; if (f.clientWidth !== was) { was = f.clientWidth; w.body.style.zoom = ''; f.style.height = '40px'; if (r.scrollWidth > was + 1) w.body.style.zoom = Math.max(.5, was / r.scrollWidth); } f.style.height = Math.min(60000, Math.max(r.scrollHeight, w.body.scrollHeight)) + 'px'; };
    fit(); w.querySelectorAll('img').forEach(i => { if (!i.complete) i.onload = fit; }); new ResizeObserver(fit).observe(host);
  };
  fill(); f.addEventListener('load', fill);
}
function letters(host, t) {
  const p = document.createElement('div'); p.className = 'mtext'; t.replace(/\r\n?/g, '\n').trim().split(/(https?:\/\/[^\s<>"']+)/).forEach((s, i) => { if (!(i % 2)) return p.append(s); const a = document.createElement('a'); a.href = s; a.textContent = s; a.target = '_blank'; a.rel = 'noopener noreferrer'; p.append(a); }); host.replaceChildren(p);
}

/** หน้าจอ  h = สิ่งที่ app.js ให้ใช้: on() เชื่อมแล้วไหม · live() token ยังใช้ได้ไหม · connect() ขอสิทธิ์ · shown() อยู่หน้าเมลไหม · tab() ตัวกรองที่เลือก */
function createMail(h) {
  const { esc, icon } = h, g = createGmail({ call: h.call }), num = n => n.toLocaleString('th-TH');
  let mem = { t: 0, seen: [] }; try { const m = JSON.parse(localStorage.getItem(KEY)); if (m && Array.isArray(m.seen)) mem = { on: !!m.on, t: +m.t || 0, seen: m.seen.filter(x => typeof x === 'string') }; } catch (_) { /* อ่านค่าที่จำไว้ไม่ได้ เริ่มใหม่ */ }
  const save = () => { mem.seen = mem.seen.slice(-500); try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (_) { /* จำไม่ได้ ใช้ได้เฉพาะรอบนี้ */ } };
  const F = { age: '', group: '', text: '', draft: '' }; let L = { key: null, items: [], next: '', busy: false, err: null }, turn = 0, fresh = [], told = new Set(), isNew = new Set(), last = 0, busy = false, cur = null, seq = 0;
  const known = new Map(), hide = () => h.hidden().map(term).filter(Boolean), unread = m => m.unread && !mem.seen.includes(m.id), key = () => query({ tab: h.tab(), ...F, hide: hide() }), all = () => query({ tab: 'all', hide: hide() });
  const stamp = t => new Date(t).toDateString() === new Date().toDateString() ? new Date(t).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) : h.when(t);
  const fetchAll = async ids => { const r = await h.pool(ids, async id => known.get(id) || g.brief(id).then(m => (known.set(id, m), m)), 6), bad = r.find(x => x.error && x.error.status !== 404); if (bad) throw bad.error; return r.filter(x => !x.error).map(x => x.value); };

  async function load(more) {
    const k = key(), t = ++turn; if (!more) { L = { key: k, items: [], next: '', busy: true, err: null }; known.clear(); } else { L.busy = true; L.err = null; }
    try { const r = await g.list(k, more ? L.next : undefined), a = await fetchAll((r.messages || []).map(m => m.id)); if (t !== turn) return; L.items.push(...(h.tab() === 'unread' ? a.filter(unread) : a).filter(m => !L.items.some(x => x.id === m.id))); L.next = r.nextPageToken || ''; if (!more) look(); }
    catch (e) { if (t !== turn) return; L.err = e; if (e.status === 401) h.fail(e); else console.warn(e); }
    L.busy = false; if (h.shown()) h.render();
  }
  /** ถือว่าเห็นเมลใหม่แล้วเมื่อเปิดหน้าเมล */
  function look() { const a = L.key === all() ? [...fresh, ...L.items] : fresh; if (mem.t) a.forEach(m => m.at > mem.t && isNew.add(m.id)); mem.t = Math.max(mem.t, ...a.map(m => m.at)); fresh = []; save(); badge(); }
  function badge() {
    const n = fresh.length, b = document.getElementById('mailn'); if (b) { b.textContent = n > 19 ? '20+' : n; b.hidden = !n; } document.title = (n ? `(${n > 19 ? '20+' : n}) ` : '') + 'Bellibus Drivedesk';
    const more = document.getElementById('mailmore'); if (more) { more.hidden = !n || L.busy; more.textContent = `มีเมลใหม่ ${num(n)} ฉบับ แตะเพื่อแสดง`; }
  }
  async function check(force) {
    if (busy || !h.on() || !h.live() || !force && Date.now() - last < EVERY) return; busy = true; last = Date.now();
    if (!mem.t) { mem.t = Date.now() - 864e5; save(); }
    try { const r = await g.list(`${all()} is:unread after:${Math.floor(mem.t / 1000)}`, undefined, 20), a = (await fetchAll((r.messages || []).map(m => m.id))).filter(m => m.at > mem.t && unread(m)); fresh = a; if (h.shown() && a.every(m => L.items.some(x => x.id === m.id))) look(); else badge(); const n = fresh.filter(m => !told.has(m.id)); n.forEach(m => told.add(m.id)); if (n.length) pop(n); }
    catch (e) { console.warn('เช็กเมลใหม่ไม่ได้', e); if (e.status === 401) h.fail(e); } finally { busy = false; }
  }
  let popT; function pop(a) {
    const p = document.getElementById('mailpop'), m = a[0], fs = a.flatMap(x => x.files), one = a.length === 1; if (!p) return;
    p.innerHTML = `<button class="mpo" data-act="${one ? 'mailopen' : 'mailnew'}" data-m="${esc(m.id)}"><span class="fi" style="--c:${fs.length ? '#cf8d1c' : '#4c8ff0'}">${icon(fs.length ? 'clip' : 'mail')}</span><span class="grow"><b class="ell">${one ? esc(m.from.name) : `เมลใหม่ ${a.length > 19 ? '20+' : a.length} ฉบับ`}</b><span class="ell sm">${one ? esc(m.subject) : esc([...new Set(a.map(x => x.from.name))].slice(0, 3).join(', '))}</span>${fs.length ? `<span class="ell sm mute">ไฟล์แนบ ${fs.length} ไฟล์ · ${esc(fs[0].name)}</span>` : ''}</span></button><button class="icb" data-act="mailhush" aria-label="ปิดแจ้งเตือนนี้">${icon('x')}</button>`;
    p.hidden = false; clearTimeout(popT); popT = setTimeout(hush, 12000);
  }
  const hush = () => { document.getElementById('mailpop').hidden = true; };

  const kindOf = f => h.kind({ name: f.name, mimeType: f.mime }), size = b => b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
  const hue = s => { let n = 7; for (const c of s) n = (n * 31 + c.codePointAt(0)) % 9973; return ['#3c7fe0', '#2f9a80', '#cf8d1c', '#d95f83', '#8a6fd6', '#2aa3b8', '#dd7a45'][n % 7]; };
  const face = m => `<span class="fi mface" style="--c:${hue(m.from.mail)}" aria-hidden="true">${esc([...m.from.name.replace(/[^\p{L}\p{N}]/gu, '') || '?'][0].toUpperCase())}</span>`;
  const row = m => `<button class="mrow${unread(m) ? ' un' : ''}" data-act="mailopen" data-m="${esc(m.id)}">${face(m)}<span class="grow"><span class="mtop"><span class="ell grow">${unread(m) ? '<span class="vh1">ยังไม่อ่าน </span>' : ''}${m.sent ? 'ถึง ' + esc(person(m.to).name) : esc(m.from.name)}</span>${isNew.has(m.id) && unread(m) ? '<span class="mnew">ใหม่</span>' : ''}${m.star ? `<span class="mst">${icon('star')}</span>` : ''}<time>${stamp(m.at)}</time></span><span class="msub ell">${esc(m.subject)}</span><span class="msnip ell">${esc(m.snip)}</span>${m.files.length ? `<span class="mfs">${m.files.slice(0, 2).map(f => `<span class="mf">${icon('clip')}<span class="ell">${esc(f.name)}</span></span>`).join('')}${m.files.length > 2 ? `<span class="mf">อีก ${m.files.length - 2} ไฟล์</span>` : ''}</span>` : ''}</span></button>`;
  const select = (k, l, a) => `<select data-mail="${k}" aria-label="${l}">${a.map(x => `<option value="${x[0]}"${F[k] === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('')}</select>`;
  function trouble(e) {
    const again = '<button class="btn" data-act="mailload">ลองใหม่</button>';
    if (/accessNotConfigured|SERVICE_DISABLED/.test(e.reason || '') || /has not been used in project|is disabled/i.test(e.message)) return h.empty('mail', 'ยังไม่ได้เปิด Gmail ให้แอปนี้', 'กดปุ่มแรกเพื่อไปหน้า Google Cloud แล้วกด “เปิดใช้” (Enable) รอราว 5 นาที แล้วกลับมากดลองใหม่', `<div class="row wrap" style="justify-content:center"><button class="btn" data-act="mailenable">ไปเปิดใช้ Gmail API</button><button class="btn q" data-act="mailload">ลองใหม่</button></div>`);
    if (e.status === 401) return h.empty('mail', 'หมดเวลาเข้าสู่ระบบ', 'กดต่ออายุแล้วเมลจะโหลดต่อ', '<button class="btn" data-act="mailrenew">ต่ออายุ</button>');
    return h.empty('mail', 'โหลดเมลไม่สำเร็จ', esc(e.message), again);
  }
  function html() {
    if (!h.on()) return h.empty('mail', 'อ่าน Gmail ในแอปนี้', 'Google จะถามสิทธิ์ “ดูอีเมล” แอปอ่านได้อย่างเดียว ส่ง ลบ หรือแก้เมลไม่ได้ ถ้าไม่เชื่อม ส่วนของไฟล์ยังใช้ได้ตามปกติ', '<button class="btn" data-act="mailon">เชื่อม Gmail</button>');
    const hid = h.tab() === 'hide', n = hide().length, manage = `<button type="button" class="btn q" data-act="mailhides">${icon('mute')}${n ? `ซ่อนอยู่ ${num(n)} ผู้ส่ง` : 'เลือกผู้ส่งที่จะซ่อน'}</button>`;
    if (hid && !n) return h.empty('mail', 'ยังไม่ได้ซ่อนผู้ส่งคนไหน', 'เมลจากผู้ส่งที่ซ่อนจะไม่ขึ้นในรายการและไม่แจ้งเตือน แต่ยังอยู่ใน Gmail และดูได้ที่แท็บนี้', manage);
    if (L.key !== key()) load();
    const any = F.age || F.group || F.text;
    return `<form class="mbar" data-form="mail" role="search"><div class="mq">${icon('search')}<input class="in" id="mailq" type="search" enterkeyhint="search" placeholder="ค้นหาเมล ชื่อคน หรือชื่อไฟล์" aria-label="ค้นหาเมล" autocomplete="off" value="${esc(F.draft)}"></div>${select('age', 'ช่วงเวลา', AGE)}${select('group', 'กลุ่มเมล', GROUP)}${manage}${any ? '<button type="button" class="btn q" data-act="mailclear">ล้างตัวกรอง</button>' : ''}<button type="button" class="icb" data-act="mailload" aria-label="โหลดเมลใหม่">${icon('sync')}</button></form>
    <button class="btn q moreb" id="mailmore" data-act="mailnew"${fresh.length && !L.busy ? '' : ' hidden'}>มีเมลใหม่ ${num(fresh.length)} ฉบับ แตะเพื่อแสดง</button>`
      + (L.items.length ? `<div class="mlist">${L.items.map(row).join('')}</div>` : '')
      + (L.err ? L.items.length ? `<p class="err">${esc(L.err.message)}</p>` : trouble(L.err) : '')
      + (L.busy ? '<p class="mute load"><i class="spin"></i>กำลังโหลดเมล</p>' : L.next ? '<button class="btn q moreb" data-act="mailmorerows">แสดงเมลเก่ากว่านี้</button>' : !L.items.length && !L.err ? h.empty('mail', any || h.tab() !== 'all' ? 'ไม่มีเมลตรงกับที่เลือก' : 'กล่องเข้าว่าง', any || h.tab() !== 'all' ? 'ลองเปลี่ยนตัวกรอง' : 'เมลใหม่จะมาอยู่ตรงนี้') : '')
      + (L.items.length ? '<p class="demo">เมลที่เปิดในแอปนี้จะยังขึ้นว่ายังไม่อ่านใน Gmail เพราะแอปแก้เมลไม่ได้</p>' : '');
  }

  async function open(id) {
    const n = ++seq; hush(); h.dlg('กำลังเปิดเมล', '<p class="mute"><i class="spin"></i>รอสักครู่</p>', '', 'mail');
    let raw; try { raw = await g.full(id); } catch (e) { if (n === seq && h.open()) h.dlg('เปิดเมลไม่สำเร็จ', `<p>${esc(e.message)}</p>`, `<button class="btn" data-act="mailopen" data-m="${esc(id)}">ลองใหม่</button>`, 'mail'); if (e.status === 401) h.fail(e); return; }
    if (n !== seq || !h.open()) return; const m = summary(raw), all = parts(raw.payload); cur = m; if (!mem.seen.includes(id)) mem.seen.push(id); fresh = fresh.filter(x => x.id !== id); save(); badge(); if (h.shown()) h.render();
    h.dlg(esc(m.subject), `<div class="row mwho">${face(m)}<div class="grow"><b>${esc(m.from.name)}</b><p class="mute sm">${esc(m.from.mail)}</p><p class="mute sm">${new Date(m.at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}</p></div><button class="btn q" data-act="mailmute">${icon('mute')}ซ่อน</button></div>
      ${m.files.length ? `<div class="mats">${m.files.map((f, i) => `<button class="opt" data-act="mailfile" data-i="${i}"><span class="fi" style="--c:${h.look(kindOf(f))[1]}">${icon(h.look(kindOf(f))[0])}</span><span class="grow"><span class="mname">${esc(f.name)}</span><span class="mute sm">${size(f.size)}</span></span>${icon('right')}</button>`).join('')}</div>` : ''}<div id="mailbody"><p class="mute"><i class="spin"></i>กำลังเปิดเนื้อเมล</p></div><p class="mute sm" id="mailhid" hidden></p>`,
      `<button class="btn q" data-act="mailfrom">เมลจากคนนี้</button><button class="btn" data-act="mailweb">${icon('ext')}เปิดใน Gmail</button>`, 'mail');
    try {
      const body = async p => text(p.body && (p.body.data || p.body.attachmentId) ? await g.file(id, { data: p.body.data, aid: p.body.attachmentId }) : new Uint8Array(), (/charset="?([\w-]+)/i.exec(head(p, 'content-type')) || [])[1]);
      const find = t => all.find(p => p.mimeType === t && !p.filename), hp = find('text/html'), tp = find('text/plain'), here = () => n === seq && document.getElementById('mailbody'); let host;
      if (hp) {
        const src = await body(hp), im = new Map(); await h.pool(all.filter(p => /^image\/(png|jpe?g|gif|webp)$/i.test(p.mimeType) && cidOf(p) && src.includes('cid:')), async p => { const b = await g.file(id, { data: p.body.data, aid: p.body.attachmentId }); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); im.set(cidOf(p), `data:${p.mimeType};base64,${btoa(s)}`); }, 4);
        const { doc, hidden } = clean(src, im); if (!(host = here())) return; frame(host, doc); if (hidden) { const x = document.getElementById('mailhid'); x.hidden = false; x.textContent = `ซ่อนรูปจากเว็บนอก ${num(hidden)} รูป เพื่อไม่ให้ผู้ส่งรู้ว่าคุณเปิดอ่าน ดูรูปครบได้ใน Gmail`; }
      } else { const t = tp ? await body(tp) : ''; if (!(host = here())) return; letters(host, t || '(เมลนี้ไม่มีข้อความ)'); }
    } catch (e) { console.error(e); const host = n === seq && document.getElementById('mailbody'); if (host) { const p = document.createElement('p'); p.className = 'err'; p.textContent = 'แสดงเนื้อเมลไม่ได้: ' + e.message; host.replaceChildren(p); } if (e.status === 401) h.fail(e); }
  }

  /* ผู้ส่งที่ซ่อน: จำไว้ในไฟล์ค่าของแอปใน Drive จึงใช้เหมือนกันทุกเครื่อง ไม่แตะเมลใน Gmail */
  const warn = '<p class="mute sm">เมลสำคัญจากผู้ส่งนั้นจะถูกซ่อนด้วย เช่น รหัส OTP หรือแจ้งเตือนจากธนาคาร ดูได้ที่แท็บ “ซ่อนไว้”</p>';
  async function mute(t, on) { t = term(t); if (!t || on === hide().includes(t)) return; if (on && hide().length >= 100) return h.toast('ซ่อนได้ไม่เกิน 100 ผู้ส่ง'); await h.mute(t, on, on ? `ซ่อนเมลจาก “${t}” แล้ว` : `เลิกซ่อน “${t}” แล้ว`); check(true); }
  const pick = (t, n, sub) => `<button class="opt" data-act="mailhide" data-t="${esc(t)}"><span class="fi" style="--c:${hue(t)}">${icon('mute')}</span><span class="grow"><span class="mname">${esc(n)}</span><span class="mute sm">${esc(sub)}</span></span></button>`;
  function ask() {
    if (!cur) return; const a = term(cur.from.mail), d = site(cur.from.mail);
    h.dlg('ซ่อนผู้ส่งนี้', `<div>${d ? pick(d, 'ทุกเมลจาก ' + d, 'ทุกที่อยู่ของเจ้านี้') : ''}${pick(a, 'เฉพาะ ' + a, 'ที่อยู่อื่นยังแสดงตามปกติ')}</div>${warn}`, '', '');
  }
  function manage() {
    const a = hide(), by = new Map(); [...known.values(), ...L.items].forEach(m => { if (m.sent) return; const t = site(m.from.mail) || term(m.from.mail); if (!t || a.includes(t)) return; const x = by.get(t) || { ids: new Set(), n: m.from.name }; x.ids.add(m.id); by.set(t, x); });
    const often = h.tab() === 'hide' ? [] : [...by].sort((x, y) => y[1].ids.size - x[1].ids.size).slice(0, 8);
    h.dlg('ผู้ส่งที่ซ่อน', `<form class="mhadd" data-form="mailhide"><input class="in" id="mailterm" autocomplete="off" autocapitalize="off" maxlength="80" placeholder="เช่น Grab หรือ ktc.co.th" aria-label="ชื่อหรือเว็บของผู้ส่งที่จะซ่อน"><button class="btn">ซ่อน</button></form>
      ${a.length ? `<h3>ซ่อนอยู่</h3><div>${a.map(t => `<div class="row mhrow"><span class="grow mname">${esc(t)}</span><button class="btn q" data-act="mailshow" data-t="${esc(t)}">เลิกซ่อน</button></div>`).join('')}</div>` : ''}${often.length ? `<h3>ผู้ส่งในรายการตอนนี้ แตะเพื่อซ่อน</h3><div>${often.map(([t, x]) => pick(t, x.n, `${t} · ${num(x.ids.size)} ฉบับ`)).join('')}</div>` : ''}${warn}`, '', '');
  }

  /* ไฟล์แนบ: ใช้ตัวเปิดไฟล์เดียวกับ Drive แต่เนื้อไฟล์มาจาก Gmail */
  let at = null; const IMG = { jpg: 'jpeg', jpeg: 'jpeg', png: 'png', gif: 'gif', webp: 'webp', heic: 'heic' };
  const grab = f => f.bytes ||= g.file(f.mid, f).catch(e => { f.bytes = null; throw e; });
  async function keep() {
    const f = at; if (!f) return; try {
      const file = new File([await grab(f)], f.name, { type: f.mimeType || 'application/octet-stream' });
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; /* แชร์ไม่ได้ ใช้การดาวน์โหลดแทน */ } }
      const a = document.createElement('a'), u = URL.createObjectURL(file); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    } catch (e) { h.fail(e); }
  }
  const viewer = root.DeskView.createViewer({ drive: { media: async () => new Response(await grab(at)) }, dlg: document.getElementById('mview'), icon, out: 'บันทึกลงเครื่อง', onOpen: h.pause, onClose: h.resume, actions: { ext: keep, info() {}, star() {}, renew: h.renew, expired: h.expired } });
  function file(i) { const f = cur && cur.files[i]; if (!f) return; const x = (/\.([a-z0-9]+)$/i.exec(f.name) || ['', ''])[1].toLowerCase(); at = { ...f, id: f.name, mid: cur.id, mimeType: /octet-stream|^$/.test(f.mime) && IMG[x] ? 'image/' + IMG[x] : f.mime, size: String(f.size) }; viewer.open(at, { on: 0, off: 1 }); }

  const reset = o => { Object.assign(F, { age: '', group: '', text: '', draft: '' }, o); h.go(); };
  document.addEventListener('submit', e => { if (e.target.dataset.form !== 'mailhide') return; const t = document.getElementById('mailterm').value; if (term(t).length < 2) return h.toast('พิมพ์ชื่อหรือเว็บของผู้ส่งอย่างน้อย 2 ตัวอักษร'); mute(t, true).then(manage); });
  document.addEventListener('submit', e => { if (e.target.dataset.form !== 'mail') return; F.text = F.draft = document.getElementById('mailq').value.trim(); document.activeElement.blur(); h.render(true); });
  document.addEventListener('input', e => { if (e.target.id !== 'mailq') return; F.draft = e.target.value; if (!F.draft && F.text) { F.text = ''; h.render(true); document.getElementById('mailq').focus(); } });
  document.addEventListener('change', e => { const k = e.target.dataset.mail; if (k) { F[k] = e.target.value; h.render(true); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 30000) check(true); });
  setInterval(check, 30000);
  return {
    html, check, get wanted() { return !!mem.on; },
    forget() { mem = { t: 0, seen: [] }; try { localStorage.removeItem(KEY); } catch (_) { /* ไม่มีอะไรให้ล้าง */ } },
    actions: {
      mailon: () => h.connect().then(() => { if (!h.on()) return h.toast('ยังไม่ได้ติ๊กอนุญาตให้ดูอีเมล กดเชื่อม Gmail อีกครั้งแล้วติ๊กช่องนั้น'); mem.on = true; save(); document.getElementById('toast').hidden = true; L.key = null; if (h.shown()) h.render(true); check(true); }, h.fail),
      mailrenew: () => h.renew().then(() => { L.key = null; h.render(); }, h.fail), mailload: () => { L.key = null; h.render(true); }, mailmorerows: () => { if (!L.busy) { load(true); h.render(); } },
      mailnew: () => { hush(); L.key = null; h.tabTo('all'); reset(); }, mailclear: () => reset(), mailhush: hush, mailhides: manage, mailmute: ask, mailhide: b => { const again = !!document.getElementById('mailterm'); mute(b.dataset.t, true).then(() => again ? manage() : h.shut()); }, mailshow: b => mute(b.dataset.t, false).then(manage), mailopen: b => open(b.dataset.m), mailfile: b => file(+b.dataset.i),
      mailfrom: () => { if (!cur) return; h.shut(); const q = 'from:' + cur.from.mail.replace(/[^\w.@+-]/g, ''); h.tabTo('all'); reset({ text: q, draft: q }); },
      mailweb: () => cur && root.open(`https://mail.google.com/mail/?authuser=${encodeURIComponent(h.me())}#all/${encodeURIComponent(cur.tid)}`, '_blank', 'noopener'),
      mailenable: () => root.open('https://console.cloud.google.com/apis/library/gmail.googleapis.com?project=' + encodeURIComponent(h.project), '_blank', 'noopener')
    }
  };
}
const X = { createMail, createGmail, query, term, site, summary, person, words, text, entity, plain, SCOPE, TABS };
if (typeof module !== 'undefined') module.exports = X; else root.DeskMail = X;
})(typeof window === 'undefined' ? globalThis : window);
