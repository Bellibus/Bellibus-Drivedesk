{
/* ---------- ไอคอน ---------- */
const I = {
home:'<path d="M3 11 12 4l9 7v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
inbox:'<path d="M3 13h5l2 3h4l2-3h5M5.5 5h13L21 13v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5z"/>',broom:'<path d="m20 4-8 8M9 11l4 4M8 10c-3 1-4 5-5 8 4 2 9 2 11 1 1-1 1-3 1-5z"/>',archive:'<path d="M3 5h18v4H3zM5 9v10h14V9M10 13h4"/>',
menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',gear:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',more:'<path d="M12 5.5v.01M12 12v.01M12 18.5v.01" stroke-width="3.2"/>',right:'<path d="m9 6 6 6-6 6"/>',arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
book:'<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>',brief:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 13h18"/>',pulse:'<path d="M3 12h4l3-7 4 14 3-7h4"/>',flask:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8"/>',
cap:'<path d="m2 9 10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',star:'<path d="m12 3 2.7 5.8 6.3.8-4.6 4.4 1.2 6.2L12 17l-5.600 3.200 1.200-6.200L3 9.600l6.300-.8z"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.8.400-1 1-1 1.700M12 17v.01"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
doc:'<path d="M6 3h8l4 4v14H6zM9 11h6M9 15h6"/>',sheet:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16"/>',slide:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M12 17v4M8 21h8"/>',pdf:'<path d="M6 3h8l4 4v14H6zM9 17c3-2 4-5 3-7-1 3 1 5 4 5"/>',image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.500" cy="9.500" r="1.500"/><path d="m4 18 5-5 3 3 4-5 4 5"/>',video:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',zip:'<path d="M6 3h12v18H6zM12 3v2M12 8v2M12 13v4"/>',
shirt:'<path d="M9 3 3 6.500 5 11l2-1v11h10V10l2 1 2-4.500L15 3a3 3 0 0 1-6 0z"/>',pin:'<path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',move:'<path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 13h6M13 11l2 2-2 2"/>',tag:'<path d="M3 4h8l10 10-7 7L3 11zM7.500 8.500v.01"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',share:'<circle cx="6" cy="12" r="2.500"/><circle cx="17" cy="6" r="2.500"/><circle cx="17" cy="18" r="2.500"/><path d="m8 11 7-4M8 13l7 4"/>',
play:'<path d="M8 5v14l11-7z" fill="currentColor"/>',pause:'<path d="M9 6v12M15 6v12" stroke-width="3.4"/>',songs:'<path d="M4 6h11M4 11h11M4 16h6"/><circle cx="16" cy="17.5" r="2.5"/><path d="M18.5 17.5V9l2.5 1.5"/>',loop:'<path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4"/>',mix:'<path d="M17 4l3 3-3 3M17 14l3 3-3 3M4 7h3.500l8 10H20M4 17h3.500l2-2.500M13.500 9.500l2-2.500H20"/>',next:'<path d="M6 6v12l8-6zM18 6v12" fill="currentColor"/>',note:'<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.500" cy="16" r="2.500"/>',up:'<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',back:'<path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10"/>',list:'<path d="M9 6h11M9 12h11M9 18h11M4.500 6v.01M4.500 12v.01M4.500 18v.01"/>',gridv:'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 16-5 16 0"/>',check:'<path d="m5 12 5 5 9-10"/>',ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',ticks:'<path d="m3 12 4 4 7-8M12 15l1 1 8-8"/>'};
const TY = { folder:['โฟลเดอร์','folder','#4c8ff0'],doc:['Google Docs','doc','#3c7fe0'],sheet:['Google Sheets','sheet','#2f9a80'],slide:['Google Slides','slide','#cf8d1c'],word:['Word','doc','#4f74d6'],pdf:['PDF','pdf','#d95f83'],image:['รูปภาพ','image','#8a6fd6'],video:['วิดีโอ','video','#a865cc'],link:['ทางลัด','linkto','#4c8ff0'],zip:['ไฟล์บีบอัด','zip','#6d84a4'],audio:['เสียง','note','#a865cc'],form:['Google Forms','ticks','#8a6fd6'],file:['ไฟล์อื่น','doc','#6d84a4'] };
const TAB = {
  home: [], sets: [], files: [['all','ทั้งหมด'],['folder','โฟลเดอร์'],['docs','เอกสาร'],['sheet','ชีต'],['pdf','PDF'],['media','รูปและวิดีโอ']],
  inbox: [], mail: DeskMail.TABS, clean: [['tip','น่าลบ'],['rot','ไฟล์บูด'],['dup','ไฟล์ซ้ำ'],['big','ไฟล์ใหญ่'],['name','ชื่อไม่บอกเนื้อหา'],['void','โฟลเดอร์ว่าง']], archive: [['arch','ของที่เก็บ'],['trash','ถังขยะ Drive'],['log','ประวัติ']], search: [] };
TAB.search = TAB.shared = TAB.files; TAB.sum = [['all','ภาพรวม'],['size','โฟลเดอร์กินที่'],['use','โฟลเดอร์ใช้บ่อย']]; TAB.out = [['pub','สาธารณะ'],['ppl','แชร์ให้บางคน'],['who','ดูตามคน']];
const NAV = [['home','home','หน้าแรก'],['files','folder','ไฟล์'],['inbox','inbox','รอจัด'],['mail','mail','เมล'],['clean','broom','เก็บกวาด'],['archive','archive','คลังเก็บ']];
const TITLE = { shared:'แชร์กับฉัน', out:'แชร์ออกไป', sum:'ภาพรวม Drive', sets:'ชุดงาน', files:'ไฟล์ทั้งหมด', inbox:'รอจัด', mail:'เมล', clean:'เก็บกวาด', archive:'คลังเก็บ', search:'ค้นหา' };
const SUB = { shared:'ของที่คนอื่นแชร์มาให้คุณ', out:'ใครเปิดไฟล์ของคุณได้บ้าง', sum:'อะไรกินที่ และใช้อะไรบ่อย', sets:'ไฟล์จากหลายที่ รวมไว้หน้าเดียว', files:'ทุกอย่างอยู่ตรงนี้', inbox:'ค่อยๆ จัดทีละกลุ่ม', mail:'อ่านอย่างเดียว จาก Gmail', clean:'ทำให้ Drive โล่งขึ้น', archive:'เก็บไว้ กู้คืนได้เสมอ', search:'ชื่อ ข้างในไฟล์ และคำสั่ง' };
const hello = () => { const h = new Date().getHours(); return h < 5 || h >= 21 ? 'ดึกแล้ว พักบ้างนะ' : h < 11 ? 'สวัสดีตอนเช้า' : h < 16 ? 'สวัสดีตอนบ่าย' : 'สวัสดีตอนเย็น'; };

Object.assign(I, DeskRot.ICONS, DeskMore.ICONS, DeskGrab.ICONS, Look.ICONS, { stack:'<path d="m12 3 9 5-9 5-9-5zM4.500 12 12 16.200 19.500 12M4.500 16 12 20.200 19.500 16"/>' });
Object.assign(I, { mute:'<path d="M4 4l16 16M10 6c5-1 9 3 11 6-1 1-2 2.500-3.500 3.700M14 17.700C8 19 5 15 3 12c1-1.500 2.200-2.900 3.700-4"/>', clip:'<path d="m19 11-8 8a4.500 4.500 0 0 1-6.500-6.500l8-8a3 3 0 0 1 4.500 4.500l-8 8a1.500 1.500 0 0 1-2-2l7-7"/>', sync:'<path d="M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5"/>' });
I.chart = '<path d="M4 20h16M6 16v-5h3v5zM11 16V5h3v11zM16 16V9h3v7z"/>';
I.down = '<path d="M12 4v12M7 11l5 5 5-5M4 16v4h16v-4"/>';
/* ---------- ตัวช่วย ---------- */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const size = mb => mb >= 1000 ? (mb / 1000).toFixed(1) + ' GB' : mb >= 1 ? Math.round(mb) + ' MB' : mb ? Math.round(mb * 1000) + ' KB' : '';
const days = t => { const a = new Date(), b = new Date(t); a.setHours(0,0,0,0); b.setHours(0,0,0,0); return Math.round((a - b) / 864e5); };
const when = t => { const d = days(t); return !t ? '' : d <= 0 ? 'วันนี้' : d === 1 ? 'เมื่อวาน' : d < 7 ? d + ' วันก่อน' : new Date(t).toLocaleDateString('th-TH', { day:'numeric', month:'short', year:'2-digit' }); };
const wide = matchMedia('(min-width:900px)');

/* ---------- ข้อมูล + สถานะ ---------- */
/* DB = ภาพของ Drive ที่จำไว้ในเครื่อง สร้างใหม่ทุกครั้งที่ข้อมูลเปลี่ยน (store.js) */
let DB = DeskStore.build(new Map(), null, 'root'), CATS = [], RULES = [], NAMES = [], ME = '', ACC = null, READONLY = '';
let S = { v:'home', cat:null, dir:0, tab:{ files:'all', mail:'all', clean:'tip', archive:'arch', search:'all', shared:'all', out:'pub', sum:'all', garden:'grow' }, od:0, days:30, f: DeskMore.FILTER(), sort:'new', fsort:'best', set:null, from:null, mode:'list', sel:[], pick:false, range:'7', q:'', tone:'light', keep:{}, open:{}, lim:120, trash:null, at:0 };
try { const t = localStorage.getItem('bellibus-tone'); if (/^(light|night|clock)$/.test(t)) S.tone = t; } catch (_) { /* จำโทนสีไม่ได้ ใช้ค่าเริ่มต้น */ }
Look.apply(Look.saved());
const by = id => DB.map.get(id), live = () => DB.live;
const chain = n => { const a = []; for (let x = n; x; x = by(x.p)) a.unshift(x); return a; };
const kids = id => (DB.kids.get(id) || []).filter(n => !n.arch);
const catOf = n => CATS.find(c => c.id === (n.cat || chain(n)[0].cat));
const path = n => { const c = catOf(n), p = chain(n).slice(0, -1).map(x => x.n); if (n.x) return ['แชร์กับฉัน', ...p].join(' › '); return (p.length ? p.join(' › ') : 'ชั้นบนสุด') + (n.p === 0 && n.t !== 'folder' && c ? ' · หมวด ' + c.n : ''); };
/* ของชั้นบนสุดที่รอจัด (sort.js)  โฟลเดอร์นับเฉพาะที่มาใหม่และมีที่แนะนำ */
const askOf = n => cfg.data && DeskSort.entry(cfg.data, n.id) || {}, goal = n => { const f = by(askOf(n).to); return f && f.t === 'folder' && !f.lk && !f.ia ? f : null; };
/* ไฟล์ที่เดาไม่ได้: โฟลเดอร์ใหม่ของพวกเดียวกัน หรือโฟลเดอร์ตามเดือนที่อัป (sort.js spare) คิดใหม่ทุกครั้งที่วาดหน้าแรกและหน้ารอจัด */
let SP = new Map(); const spares = gs => (SP = cfg.data ? DeskSort.spare(DB, cfg.data, gs) : new Map());
const placed = id => { const n = by(id); return !!n && !!(goal(n) || SP.get(id)); }, spotName = s => [...(s.base ? chain(by(s.base)).map(x => x.n) : []), ...s.path].join(' › ');
const inbox = () => kids(0).filter(n => DeskSort.loose(n, cfg.data || {}) && (n.t !== 'folder' || !askOf(n).old && goal(n)));
/* กติกาที่แสดงบนจอ ตัวตัดสินจริงคือ guard ใน drive.js ซึ่งอ่าน Drive สด */
const why = n => READONLY || (n.lk ? 'เป็นโฟลเดอร์หรือไฟล์ระบบที่ล็อกไว้' : n.x ? 'อยู่ในโฟลเดอร์ที่คนอื่นแชร์มา' : n.own !== 'me' ? 'เจ้าของคือ' + n.own : n.t === 'folder' && DB.holds.has(n.id) ? 'มีของที่ล็อกอยู่ข้างใน' : '');
const vague = n => DeskNames.vague(n.n);
const NAMING = n => { const p = chain(n).slice(0, -1).map(x => x.n).join('/'), r = NAMES.find(r => r[0].test(p)); return r ? [r[1], r[2]] : null; };

/* ---------- เข้าสู่ระบบ: token ของ Google อยู่ได้ราว 1 ชั่วโมง เก็บเฉพาะในแท็บนี้ (sessionStorage)
   ถ้าเซิร์ฟเวอร์จำการล็อกอินให้ (session.js) แอปขอ token ใหม่เองเงียบๆ ได้ 30 วัน ไม่อย่างนั้นใช้หน้าต่างของ Google แบบเดิม ---------- */
const { createDrive, createOps, createConfig, DriveError } = DriveKit, CID = window.DRIVEDESK && window.DRIVEDESK.clientId, SCOPE = 'https://www.googleapis.com/auth/drive';
const Auth = (() => {
  let tok = null, exp = 0, mail = false, client, wait, who = '', plain = false, quietly = null, rest = 0, last = 0; try { ({ tok, exp, mail } = JSON.parse(sessionStorage.getItem('dd-token')) || { tok: null, exp: 0, mail: false }); } catch (_) { /* ไม่มี token เก่า */ }
  const keep = DeskSession.createSession({ url: window.DRIVEDESK && window.DRIVEDESK.push });
  const left = () => tok ? exp - Date.now() : 0, drop = () => { tok = null; exp = 0; sessionStorage.removeItem('dd-token'); };
  const end = (e, v) => { const w = wait; wait = null; if (w) e ? w.no(e) : w.ok(v); };
  /** รับ token ใหม่ คืนข้อความผิดพลาดถ้าใช้ไม่ได้ */
  const take = r => { const got = String(r.scope || '').split(' '); if (!got.includes(SCOPE)) return 'ยังไม่ได้ติ๊กอนุญาตให้ใช้ Google Drive ลองเข้าสู่ระบบอีกครั้ง';
    tok = r.access_token; exp = Date.now() + r.expires_in * 1000 - 60000; mail = got.includes(DeskMail.SCOPE); sessionStorage.setItem('dd-token', JSON.stringify({ tok, exp, mail })); $('#renew').hidden = true; return ''; };
  /** ขอ token ใหม่จากการล็อกอินที่จำไว้ ไม่เปิดหน้าต่าง คืน true/false  rest = พักก่อนลองอีก ได้มาสองครั้งในหนึ่งนาทีแปลว่า Google ไม่รับ token ที่เพิ่งให้ กันวนไม่จบ */
  const quiet = now => quietly ||= (async () => {
    await keep.opened; if (!keep.on || !now && Date.now() < rest) return false;
    try { const bad = take(await keep.token()); const t = Date.now(); rest = t - last < 60000 ? t + 60000 : 0; last = t; plain = false; if (bad) throw new Error(bad); return true; } catch (e) { console.warn('ต่ออายุเองไม่ได้:', e.message); rest = Date.now() + 15000; if (now && e.status !== 401) plain = true; return false; }
  })().finally(() => { quietly = null; });
  /** more = ขอสิทธิ์อ่าน Gmail ด้วย  ไม่ให้ก็ยังใช้ Drive ได้ */
  function ask(more) {
    if (wait) return wait.p;
    if (keep.on && !plain && more !== true) return quiet(true).then(ok => { if (!ok) throw new DriveError('ต่ออายุเองไม่ได้ กดอีกครั้งเพื่อเข้าสู่ระบบกับ Google', 401); return true; });
    if (!(window.google && google.accounts && google.accounts.oauth2)) return Promise.reject(new DriveError('หน้าเข้าสู่ระบบของ Google ยังโหลดไม่เสร็จ ลองอีกครั้ง'));
    const hint = ACC ? ACC.user.emailAddress : who, base = { client_id: CID, scope: more === true || Mail.wanted ? SCOPE + ' ' + DeskMail.SCOPE : SCOPE, ...(hint ? { login_hint: hint } : {}) };
    const fin = r => { const bad = take(r); end(bad ? new DriveError(bad) : null, true); };
    const error_callback = e => end(new DriveError(e.type === 'popup_failed_to_open' ? 'เบราว์เซอร์บล็อกหน้าต่างเข้าสู่ระบบ อนุญาตป๊อปอัปแล้วลองใหม่' : 'ปิดหน้าต่างเข้าสู่ระบบไปก่อน'));
    const w = {}; w.p = new Promise((ok, no) => Object.assign(w, { ok, no })); wait = w;
    if (keep.can && !plain) google.accounts.oauth2.initCodeClient({ ...base, include_granted_scopes: false, ux_mode: 'popup', error_callback, callback: r => { if (!r.code) return end(new DriveError('เข้าสู่ระบบไม่สำเร็จ: ' + (r.error || 'ไม่ได้รับคำตอบ')));
      keep.login(r.code).then(t => { if (!t.kept) { plain = true; setTimeout(() => toast('เครื่องนี้ยังจำการล็อกอินไม่ได้ ใช้ได้ราว 1 ชั่วโมง'), 1500); } fin(t); }, e => { plain = e.status === 0 || e.status >= 500; end(new DriveError(e.message)); }); } }).requestCode();
    else { client ||= google.accounts.oauth2.initTokenClient({ client_id: CID, scope: SCOPE, error_callback, callback: r => { if (r.error) return end(new DriveError('เข้าสู่ระบบไม่สำเร็จ: ' + r.error)); fin(r); } }); const { client_id, ...o } = base; client.requestAccessToken({ prompt: '', ...o }); }
    return w.p;
  }
  /* บอก Google ว่าบัญชีไหน จะได้ไม่ต้องเลือกบัญชีซ้ำ ใช้ชื่อบัญชีที่ติดกับดัชนีในเครื่อง ออกจากระบบแล้วหายไปพร้อมกัน */
  if (left() <= 0) DeskStore.cache.get().then(c => { who = c && c.email || ''; }).catch(() => { /* อ่านไม่ได้ ก็แค่ต้องเลือกบัญชีเอง */ });
  return { left, ask, drop, quiet, keep, get mail() { return mail; }, get: () => { if (left() > 0) return tok; return quiet().then(() => { if (left() <= 0) throw new DriveError('หมดเวลาเข้าสู่ระบบ', 401); return tok; }); },
    /** เรียกเป็นอย่างแรกในการกด เบราว์เซอร์จึงยอมให้เปิดหน้าต่างต่ออายุ */
    fresh: () => left() > 240000 ? Promise.resolve() : ask(), revoke: () => { /* การยกเลิกที่ Google ถอนสิทธิ์ทั้งแอป รวมของตัวแจ้งเตือนในเครื่องอื่นด้วย เมื่อเปิดใช้ตัวแจ้งเตือนจึงทิ้งแค่ token ของเครื่องนี้ */ if (tok && window.google && !window.DRIVEDESK.push) google.accounts.oauth2.revoke(tok); drop(); } };
})();
const drive = createDrive({ getToken: Auth.get }), idx = DeskStore.createIndex({ drive });
const cfg = createConfig({ drive, onError: e => fail(e, 'ยังบันทึกหมวด ดาว หรือประวัติลง Drive ไม่ได้: ') });
let ops = null; // สร้างใน boot() หลังรู้ชั้นบนสุดของ Drive
const real = id => id || idx.rootId;
/* token หมด: ลองต่ออายุเองก่อน ไม่ได้จึงขึ้นปุ่ม */
let needing = false; const need = () => { if (needing) return; needing = true; Auth.quiet().then(ok => { needing = false; if (ok) { cfg.retry(); sync(); } else if (Auth.left() <= 0) $('#renew').hidden = false; }); };
function fail(e, pre = '') { console.error(e); Sfx.play('error'); if (e.status === 401) { Auth.drop(); need(); } toast(pre + (e instanceof DriveError ? e.message : 'เกิดข้อผิดพลาด ' + e.message)); }
function rebuild() { DB = DeskStore.build(idx.raw, cfg.data, idx.rootId, more.extra); const v = DeskStore.view(cfg.data, I); CATS = v.cats; RULES = v.rules; NAMES = v.naming; ME = v.me; if (cfg.data) { PN = DeskOutfit.names(cfg.data.names); decor.sync(); outfit.sync(); kin.sync(); faces(); } if (cfg.data && cfg.data.look && !lookT) { Look.apply(cfg.data.look); navIcons(); } S.sel = S.sel.filter(by); if (S.dir && !by(S.dir)) S.dir = 0; }
/* หน้าตา: เห็นผลทันที แล้วค่อยบันทึกลง Drive ครั้งเดียวหลังหยุดเลือก */
let lookT = 0; const look = o => { const n = Look.apply({ ...Look.now, ...o }); if (cfg.data && !READONLY) { clearTimeout(lookT); lookT = setTimeout(keepLook, 900); } return n; };
const keepLook = () => { decor.save(); outfit.save(); kin.save(); if (!lookT) return; clearTimeout(lookT); lookT = 0; const v = Look.now; loading(cfg.update(c => { c.look = v; })); };
const navIcons = () => $$('#nav button').forEach(b => { const n = NAV.find(x => x[0] === b.dataset.v); b.querySelector('.dot').innerHTML = ic(Look.now.nav[n[0]] || n[1]); });
const note = (tx, also) => cfg.data ? cfg.update(c => { if (also) also(c); c.log.unshift({ at: Date.now(), tx }); c.log.length = Math.min(c.log.length, 400); }) : Promise.resolve(false);

/* แชร์ได้แม้เป็นของที่ล็อก แต่ต้องยืนยันก่อนทุกครั้ง (isSys) ตัวตรวจจริงอยู่ใน drive.js */
const whyShare = n => READONLY || (n.x ? 'อยู่ในโฟลเดอร์ที่คนอื่นแชร์มา' : n.own !== 'me' ? 'เจ้าของคือ' + n.own : ''), isSys = n => !!n.lk || n.t === 'folder' && DB.holds.has(n.id);
/* ---------- คำสั่งที่แก้ Drive: ทำทีละคำสั่ง รอผลจริงก่อนเปลี่ยนหน้าจอ และบอกผลรายไฟล์ ---------- */
let undoBuf = null, working = false, again = null; // again = ส่งไฟล์ที่ค้างของรอบล่าสุดอีกครั้ง
/* แถบวิ่งบนสุด: มีงานกับ Drive ค้างอยู่ ขึ้นเมื่อเกินเสี้ยววินาที  ใช้ transform อย่างเดียวจึงวิ่งต่อได้แม้หน้าจอกำลังคำนวณ */
let loads = 0; const loading = p => { loads++; $('#work').classList.add('on'); const f = () => { if (!--loads) $('#work').classList.remove('on'); }; Promise.resolve(p).then(f, f); return p; };
const rows = ids => $$('#main .it').filter(e => ids.includes(e.dataset.id));
let doing = []; const mark = ids => { doing = ids; $$('#main .it.busy').forEach(e => e.classList.remove('busy')); rows(ids).forEach(e => e.classList.add('busy')); };
/* เสียงตอนทำรายการสำเร็จ (sound.js) */
const sounds = l => /ย้าย/.test(l) ? 'move' : /^(เก็บเข้าคลัง|ลบ)/.test(l) ? 'trash' : l === 'ติดดาว' ? 'star' : 'done';
const run = (label, what, job, o = {}) => { if (working) return toast('กำลังทำรายการก่อนหน้าอยู่ รอสักครู่'); const p = loading(runNow(label, what, job, o)); if (o.film) film.during(o.film, p); return p; };
async function runNow(label, what, job, { undo, done, ids = [], away }) {
  working = true; undoBuf = null; again = null; mark(ids); const tick = (k, n, pre) => toast(pre ? `ตรวจก่อน${label} (${k}/${n})` : `${label} ${what} (${k}/${n})`, 0, 1);
  try {
    const f = Auth.fresh(); toast(`กำลัง${label} ${what}`, 0, 1); await f;
    const r = await job(tick); r.done.forEach(x => idx.put(x.after)); idx.save();
    if (r.done.length) { if (done) await done(r); note(`${label} ${r.done.length > 1 ? r.done.length + ' รายการ' : `“${r.done[0].before.name}”`}`, away === 1 && cfg.data && news.did(r.done.length)); }
    mark([]); if (away) await Promise.all(rows(r.done.map(x => x.before.id)).slice(0, 30).map(e => an(e, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(46px) scale(.96)', opacity: 0 }], 170, { easing: 'ease-in', fill: 'forwards' }).finished));
    S.sel = []; S.pick = false; S.trash = null; rebuild(); render(); if (S.v === 'archive' && S.tab.archive === 'trash') loadTrash();
    if (undo && r.done.length) undoBuf = () => { if (away === 1 && cfg.data) cfg.update(news.did(-r.done.length)); return undo(r.done); };
    if (r.failed.length) { toast(`${label}สำเร็จ ${r.done.length} ไม่สำเร็จ ${r.failed.length} รายการ`, !!undoBuf); r.retry = !!again; B.failed(label, r); Sfx.play('error'); } else { Sfx.play(sounds(label)); toast(`${label} ${what} แล้ว`, !!undoBuf); }
    return r;
  } catch (e) { fail(e); if (e.status === 0) sync(); } finally { working = false; mark([]); intake(); }
}
const many = ids => ids.length > 1 ? ids.length + ' รายการ' : `“${(by(ids[0]) || { n: 'รายการ' }).n}”`;
const blocked = (ids, no = why) => { const bad = ids.map(by).filter(n => !n || no(n)); if (bad.length) toast(`ยังไม่ได้ทำอะไร: “${bad[0] ? bad[0].n : '?'}” ${bad[0] ? no(bad[0]) : 'หาไม่พบแล้ว'}${bad.length > 1 ? ` และอีก ${bad.length - 1} รายการ` : ''}`); return bad.length > 0; };
function undo() { const u = undoBuf; undoBuf = null; $('#toast').hidden = true; if (u) u(); }
async function putBack(done) { const g = new Map(), sum = { done: [], failed: [] }; done.forEach(x => { const p = x.before.parents[0]; g.has(p) ? g.get(p).push(x.before.id) : g.set(p, [x.before.id]); }); for (const [p, ids] of g) { const r = await ops.move(ids, p); sum.done.push(...r.done); sum.failed.push(...r.failed); } return sum; }
function moveTo(ids, dest) {
  const d = by(dest); if (blocked(ids)) return; if (dest && !d) return toast('ไม่พบโฟลเดอร์ปลายทาง'); if (d && d.x) return toast('ยังไม่ได้ย้าย: ปลายทางเป็นโฟลเดอร์ของคนอื่น'); if (d && d.lk) return toast('ยังไม่ได้ย้าย: ปลายทางเป็นโฟลเดอร์ระบบที่ล็อกไว้');
  if (d && ids.some(i => chain(d).some(x => x.id === i))) return toast('ยังไม่ได้ย้าย: ย้ายโฟลเดอร์เข้าไปในตัวมันเองไม่ได้');
  const old = {}; ids.forEach(i => { if (cfg.data.fileCat[i]) old[i] = cfg.data.fileCat[i]; }); const kept = () => Object.keys(old).length > 0;
  return run('ย้าย', many(ids) + ' ไป ' + (d ? d.n : 'ชั้นบนสุด'), t => ops.move(ids, real(dest), t), { ids, away: 1, done: () => { if (dest && kept()) cfg.update(c => Object.keys(old).forEach(i => delete c.fileCat[i])); dest ? unask(ids) : hold(ids); if (dest) wentTo(dest); },
    undo: a => run('ย้ายกลับ', a.length + ' รายการ', () => putBack(a), { done: () => { if (kept()) cfg.update(c => Object.assign(c.fileCat, old)); if (a.some(x => x.before.parents[0] === idx.rootId)) hold(a.map(x => x.before.id)); } }) });
}
const rename = (id, v) => blocked([id]) || run('เปลี่ยนชื่อ', `“${by(id).n}” เป็น “${v}”`, () => ops.rename(id, v), { ids: [id], undo: a => run('เปลี่ยนชื่อกลับ', `เป็น “${a[0].before.name}”`, () => ops.rename(id, a[0].before.name)) });
const back2 = a => run('กู้คืน', a.length + ' รายการ', t => ops.restore(a.map(x => x.before.id), t));
/* กู้โฟลเดอร์แล้วต้องเทียบกับ Drive อีกครั้ง ของข้างในจึงกลับมาในรายการด้วย */
const giveBack = async ids => { if (READONLY) return toast('ยังกู้คืนไม่ได้ เพราะ' + READONLY); if (tooMany(ids)) return; const n = by(ids[0]), f = (S.trash || []).find(x => x.id === ids[0]);
  const r = await run('กู้คืน', ids.length > 1 ? ids.length + ' รายการ' : `“${n ? n.n : f ? f.name : 'รายการ'}”`, t => ops.restore(ids, t), { ids, away: 1 }); if (r && r.done.some(x => x.after.mimeType === DriveKit.FOLDER)) sync(); };
const tooMany = ids => ids.length > DriveKit.MAX_BATCH && (toast(`ยังไม่ได้ทำอะไร: ทำได้ครั้งละไม่เกิน ${DriveKit.MAX_BATCH} รายการ ตอนนี้เลือกไว้ ${ids.length.toLocaleString('th-TH')} รายการ`), true);
const archive = ids => blocked(ids) || run('เก็บเข้าคลัง', many(ids), t => ops.remove(ids, 'archive', t), { ids, away: 1, film: 'stow', undo: back2 });
const trash = ids => blocked(ids) || run('ลบ', many(ids), t => ops.remove(ids, 'trash', t), { ids, away: 1, film: 'toss', undo: back2 });
/* หมวดอยู่ในไฟล์ค่าของแอป ไม่แตะไฟล์จริง */
async function setCfg(fn, msg, back) { if (READONLY || !cfg.data) return toast('ยังบันทึกไม่ได้ เพราะ' + READONLY); const f = Auth.fresh(); undoBuf = null; const w = f.then(() => cfg.update(fn)); try { await f; } catch (e) { return fail(e); } S.sel = []; S.pick = false; rebuild(); render(); undoBuf = back ? () => setCfg(back, 'ย้อนกลับแล้ว') : null; if (msg) Sfx.play(/^ติดดาว/.test(msg) ? 'star' : 'done'); toast(msg, !!back); if (await w) { rebuild(); } }
function setCat(ids, c) {
  if (ids.some(i => by(i).p)) return toast('ใส่หมวดได้เฉพาะของชั้นบนสุด ของในโฟลเดอร์ใช้หมวดตามโฟลเดอร์'); if (ids.some(i => by(i).lk)) return toast('ยังไม่ได้ใส่หมวด: เป็นของระบบที่ล็อกไว้');
  const old = ids.map(i => [i, cfg.data && cfg.data.fileCat[i]]), tx = `ใส่หมวด ${CATS.find(x => x.id === c).n}: ${many(ids)}`;
  return setCfg(d => { ids.forEach(i => { d.fileCat[i] = c; }); d.log.unshift({ at: Date.now(), tx }); }, tx + ' แล้ว', d => { old.forEach(([i, o]) => { if (o) d.fileCat[i] = o; else delete d.fileCat[i]; }); d.log.unshift({ at: Date.now(), tx: 'ย้อนกลับ: ' + tx }); });
}
/* ของใหม่รอย้าย: เสนอโฟลเดอร์ให้ผู้ใช้กดเอง ไม่กดภายใน 7 วันจึงย้ายให้ ตอนที่แอปเปิดอยู่และเทียบกับ Drive แล้วเท่านั้น */
const unask = ids => { if (ids.some(i => cfg.data.ask[i])) cfg.update(d => ids.forEach(i => { delete d.ask[i]; })); };
const hold = ids => cfg.update(d => ids.forEach(i => { d.ask[i] = { ...d.ask[i], old: 1 }; })); // กลับมาชั้นบนสุดเพราะผู้ใช้ ห้ามจับเวลาซ้ำ
function intake() {
  if (READONLY || !cfg.data || working || !S.at) return; const now = Date.now(), a = DeskSort.next(DB, cfg.data, RULES, now), ids = Object.keys(a); if (!ids.length && cfg.data.askOn && cfg.data.askV === DeskSort.VER) return;
  const saved = cfg.update(d => { const renew = d.askV !== DeskSort.VER; ids.forEach(i => { if (!d.ask[i] || !d.ask[i].keep && (renew || !by(d.ask[i].to))) d.ask[i] = a[i]; }); d.askOn ||= now; d.askV = DeskSort.VER; }); if (ids.length) { rebuild(); render(); } return saved;
}
/* สร้างโฟลเดอร์ที่ยังไม่มีตามที่แนะนำ  ดูจาก idx.raw ซึ่งมีของที่เพิ่งสร้างแล้ว กดซ้ำหลังล้มกลางทางจึงไม่ได้โฟลเดอร์ซ้ำ */
async function nest(s, made) {
  let at = s.base || idx.rootId;
  for (const name of s.path) { const had = [...idx.raw.values()].find(f => f.mimeType === DriveKit.FOLDER && f.name === name && f.parents && f.parents[0] === at && f.ownedByMe && !f.trashed && !(by(f.id) || {}).lk);
    if (had) at = had.id; else { const f = await ops.make(name, DriveKit.FOLDER, at); idx.put(f); if (at === idx.rootId) made.push([f.id, s]); at = f.id; } }
  return at;
}
function moveAsked(ids, late) {
  if (!late) spares(); ids = ids.filter(i => by(i) && (goal(by(i)) || !late && SP.get(i))).slice(0, late ? 100 : DriveKit.MAX_BATCH); if (!ids.length || blocked(ids)) return;
  const g = new Map(), was = Object.fromEntries(ids.map(i => [i, cfg.data.ask[i]])), spot = Object.fromEntries(ids.map(i => [i, goal(by(i)) ? null : SP.get(i)])), at = i => spot[i] ? spotName(spot[i]).split(' › ').pop() : by(was[i].to).n, made = []; ids.forEach(i => { const t = spot[i] ? spot[i].key : was[i].to; g.has(t) ? g.get(t).push(i) : g.set(t, [i]); });
  const log = ids.slice(0, 20).map(i => `“${by(i).n}” ไป ${at(i)}`).join(' · ') + (ids.length > 20 ? ` และอีก ${ids.length - 20} รายการ` : '');
  return run(late ? 'ครบ 7 วัน ย้าย' : 'ย้าย', many(ids) + (g.size > 1 ? ' ตามที่แนะนำ' : ' ไป ' + at(ids[0])), async t => { const r = { done: [], failed: [] }; try {
    for (const [k, a] of g) try { const to = spot[a[0]] ? await nest(spot[a[0]], made) : k, x = await ops.move(a, to, t, idx.rootId); r.done.push(...x.done); r.failed.push(...x.failed); } catch (e) { if (!r.done.length && (g.size === 1 && !late || e.status === 401 || e.status === 0)) throw e; r.failed.push(...a.map(i => ({ id: i, name: by(i).n, error: e.message }))); }
    } finally { if (made.length) cfg.update(d => made.forEach(([id, s]) => { d.ask[id] = { keep: 1 }; if (s.date) d.dateBox = id; if (s.pic) d.picBox = id; })); }
    if (late && r.failed.length) hold(r.failed.map(x => x.id)); return r; }, { ids, away: late ? 2 : 1, done: r => { unask(r.done.map(x => x.before.id)); if (late || ids.length > 1) note((late ? 'รายละเอียดที่ย้ายเพราะครบ 7 วัน: ' : 'รายละเอียดที่ย้าย: ') + log); },
    undo: a => run('ย้ายกลับ', a.length + ' รายการ', () => putBack(a), { done: () => cfg.update(d => { a.forEach(x => { d.ask[x.before.id] = { ...was[x.before.id], old: 1 }; }); if (made.some(m => m[0] === d.picBox)) delete d.picBox; }) }) });
}
async function overdue() {
  const ready = () => !READONLY && cfg.data && !working && !cfg.dirty && Auth.left() > 240000 && !S.sel.length && !S.pick && !D().open, get = () => DeskSort.due(DB, cfg.data, Date.now()); if (!ready() || !get().length) return;
  try { await cfg.load(); } catch (e) { return console.warn('อ่านค่าล่าสุดไม่ได้ ยังไม่ย้ายให้', e); } // อีกเครื่องอาจเพิ่งบอกว่าไม่ให้ย้าย
  if (!ready()) return; rebuild(); const a = get(); if (a.length) return moveAsked(a, true); render();
}
const arrive = async () => { await intake(); return overdue(); };
/* แถวของที่รอย้าย พร้อมที่แนะนำและเหตุผล */
function askRow(n) {
  const e = askOf(n), f = goal(n), s = f ? null : SP.get(n.id), on = S.sel.includes(n.id), left = f && !e.old && !e.weak && n.t !== 'folder' && cfg.data.autoMove !== false ? Math.max(0, Math.ceil((e.at + DeskSort.DAYS * 864e5 - Date.now()) / 864e5)) : null, b = (act, t, c) => `<button class="btn ${c}" data-act="${act}" data-id="${n.id}"${READONLY ? ' disabled' : ''}>${t}</button>`;
  return `<div class="askw"><div class="it${on ? ' sel' : ''}${doing.includes(n.id) ? ' busy' : ''}" data-id="${n.id}">${ck(n.id, n.n)}<button class="open" data-act="open">${badge(n)}<span><span class="nm">${esc(n.n)}</span><span class="askto">${f ? `${ic('arrow')}<b>${esc(chain(f).map(x => x.n).join(' › '))}</b>` : s ? `${ic(s.to ? 'arrow' : 'folder')}<b>${esc(spotName(s))}</b>` : 'ยังไม่รู้ว่าควรอยู่ที่ไหน'}</span>${s ? `<span class="meta"><span>${esc(s.why)}</span>${s.to ? '' : '<span>โฟลเดอร์ใหม่ สร้างให้ตอนกดย้าย</span>'}</span>` : ''}${f ? `<span class="meta"><span>${esc(e.why)}</span>${e.weak ? '<span>เดาจากชื่อเท่านั้น ดูก่อนย้าย</span>' : ''}${left === null ? '' : `<span class="on">${left ? `อีก ${left} วันย้ายให้เอง` : 'ครบ 7 วันแล้ว กำลังจะย้าย'}</span>`}</span>` : ''}</span></button></div>${S.pick ? '' : `<div class="askb">${s && s.group && !s.to ? `<button class="btn" data-act="gnew" data-k="${esc(s.group)}"${READONLY ? ' disabled' : ''}>สร้างโฟลเดอร์แล้วย้าย</button>` : f || s ? b('askgo', 'ย้าย', '') : ''}${b('askpick', f || s ? 'ที่อื่น' : 'เลือกโฟลเดอร์', 'q')}${b('askkeep', 'ไว้ที่เดิม', 'q')}</div>`}</div>`;
}
/* ไฟล์ที่ยังไม่มีบ้านแต่เข้าพวกกัน: สร้างโฟลเดอร์ใหม่แล้วย้ายเข้าไปในครั้งเดียว ผู้ใช้ดูชื่อและรายการก่อนเสมอ */
const groupCard = g => { const a = g.ids.map(by); g.ids.forEach(i => ticks.add(i)); return `<section class="card grp"><div class="row"><span class="fi" style="--c:var(--fill)">${ic('folder')}</span><div class="grow"><h2>${esc(g.name)}</h2><p class="mute sm">${g.key === 'pic' ? 'รูปที่ชื่อไม่บอกว่าเป็นรูปอะไร' : 'ชื่อคล้ายกัน'} ${a.length} ไฟล์ ยังไม่มีโฟลเดอร์</p></div></div>${S.pick ? a.map(askRow).join('') : `<p class="sm mute" style="overflow-wrap:anywhere">${a.slice(0, 3).map(n => esc(n.n)).join(' · ')}${a.length > 3 ? ` และอีก ${a.length - 3} ไฟล์` : ''}</p>`}<div><button class="btn" data-act="gnew" data-k="${esc(g.key)}"${READONLY ? ' disabled' : ''}>${ic('folder')}สร้างโฟลเดอร์แล้วย้าย</button></div></section>`; };
function newHome(name, ids, pic) {
  if (blocked(ids)) return; let made; return run('สร้างโฟลเดอร์และย้าย', `${many(ids)} ไป ${name}`, async t => { made = await ops.make(name, DriveKit.FOLDER, idx.rootId); idx.put(made); return ops.move(ids, made.id, t, idx.rootId); },
    { ids, away: 1, done: r => cfg.update(d => { d.ask[made.id] = { keep: 1 }; if (pic) d.picBox = made.id; r.done.forEach(x => { delete d.ask[x.before.id]; }); }), undo: a => run('ย้ายกลับ', a.length + ' รายการ', () => putBack(a), { done: () => { hold(a.map(x => x.before.id)); if (pic) cfg.update(d => { delete d.picBox; }); } }) });
}
const pickBtn = `<button class="btn q" data-act="picking">${ic('ticks')}เลือก<span class="onlypc">หลายรายการ</span></button>`;
const newbox = () => { const a = freshIn().sort((x, y) => (askOf(x).at || 9e15) - (askOf(y).at || 9e15)); if (!a.length) return ''; a.forEach(n => ticks.add(n.id)); const k = a.filter(n => placed(n.id)), timed = cfg.data.autoMove !== false && a.some(n => goal(n) && !askOf(n).weak && n.t !== 'folder');
  return `<section class="card newbox wide"><div class="row wrap"><h2 class="grow">ของใหม่รอย้าย ${a.length} รายการ</h2>${a.length > 1 && !S.pick ? pickBtn : ''}</div><p class="mute sm">แอปยังไม่ย้ายอะไร ดูโฟลเดอร์ที่แนะนำแล้วกดย้ายได้เลย${timed ? ' ไฟล์ที่เขียนว่าอีกกี่วัน ถ้าไม่กดจนครบ แอปจะย้ายให้ นอกนั้นรอให้กดเสมอ' : ''}</p>${(S.pick ? a : a.slice(0, 5)).map(askRow).join('')}<div class="row wrap">${k.length > 1 && !S.pick ? `<button class="btn" data-act="gmove" data-ids="${k.map(n => n.id).join()}">${ic('move')}ย้ายทั้ง ${k.length} รายการตามที่แนะนำ</button>` : ''}${a.length > 5 && !S.pick ? `<button class="btn q" data-act="go" data-v="inbox">ดูทั้งหมด</button>` : ''}</div></section>`; };
let tt; function toast(m, canUndo, stay) { if (!stay && !canUndo && /^(ยัง\S*ไม่ได้|ไม่พบ|เปิด\S*ไม่ได้|ดาวน์โหลดไม่ได้)/.test(m)) Sfx.play('error'); const t = $('#toast'); if (stay === 2 && !t.hidden && t.querySelector('[data-act=stopup]')) return t.querySelector('.grow').textContent = m;  t.innerHTML = `${stay ? '<i class="spin"></i>' : ''}<span class="grow">${esc(m)}</span>${canUndo ? '<button data-act="undo">ย้อนกลับ</button>' : ''}${stay === 2 ? '<button data-act="stopup">หยุดส่ง</button>' : ''}${stay ? '' : `<button data-act="untoast" aria-label="ปิดข้อความ">${ic('x')}</button>`}`; if (t.hidden) { t.hidden = false; an(t, [{ transform: 'translateY(110px)' }, { transform: 'none' }]); } clearTimeout(tt); if (!stay) tt = setTimeout(() => t.hidden = true, 7000); }

/* แชร์ ทางลัด เวอร์ชัน ความคิดเห็น รายละเอียด (more.js) */
const rawOf = id => idx.raw.get(id) || more.extra.get(id);
const more = DeskMore.createMore({ $, $$, esc, ic, by, raw: rawOf, S, chain, catOf, path, why, many, when, toast, run, fail, note, drive, real, fresh: () => Auth.fresh(), left: () => Auth.left(), ops: () => ops, cats: () => CATS, off: () => READONLY, whyShare, isSys, down: () => down, put: f => { idx.put(f); idx.save(); }, rebuild: () => rebuild(), render: (...a) => render(...a), go: (...a) => go(...a), view: n => view(n), move: (...a) => B.move(...a), make: (...a) => make(...a), badge: n => badge(n),
  dlg: (...a) => dlg(...a), shut: () => shut(), cancel: '<button type="button" class="btn q" data-act="close">ยกเลิก</button>', isOpen: () => D().open && !closing, ctx: o => o ? (ctx = o) : ctx, send: (...a) => send(...a), shared: ids => { outs.changed(ids); } });

/* ไฟล์ของเราที่แชร์อยู่ (share.js) */
/* ห้องของจิบิบอกสภาพไฟล์ (news.js)  ของใหม่นับชุดเดียวกับการ์ด "ของใหม่รอย้าย" */
const freshIn = () => inbox().filter(n => cfg.data && cfg.data.ask[n.id] && !askOf(n).old);
const news = DeskNews.createNews({ $, esc, an: (...a) => an(...a), size, toast, cfg: () => cfg.data, off: () => READONLY, pet: () => pet, stage: () => $('#chibi-stage'), calm: () => calm.matches, home: () => S.v === 'home' && $('#gate').hidden, hide: () => S.v === 'focus', synced: () => !!S.at && $('#gate').hidden,
  free: () => petSeen && !working && !Move.moving && !D().open && !$('#view').open && !focus.working, old: () => rot.old(), quiet: fn => { cfg.update(fn); }, save: (...a) => setCfg(...a).then(() => B.set()),
  sound: k => Sfx.play(k),
  open: k => k === 'bag' ? (S.tab.clean = 'tip', go('clean', { bag: true })) : k === 'dup' ? (S.tab.clean = 'dup', go('clean')) : go('inbox', { dir: 0, cat: null }),
  facts: () => { const a = freshIn(), now = Date.now(), d = dups(); return { fresh: a.length, known: a.filter(goal).length, stale: rot.stale(), dup: { n: d.length, mb: d.reduce((t, x) => t + x[1][0].mb * (x[1].length - 1), 0) },
    due: cfg.data.autoMove === false ? 0 : a.filter(n => { const e = askOf(n); return goal(n) && !e.weak && n.t !== 'folder' && n.own === 'me' && e.at + DeskSort.DAYS * 864e5 - now <= 864e5; }).length }; } });
const outs = DeskShare.createShare({ $, esc, ic, S, by, drive, whyShare, isSys, blocked, run, fail, dlg: (...a) => dlg(...a), shut: () => shut(), shutTell: n => more.shutTell(n), raw: id => idx.raw.get(id), kind: DeskStore.kind, ops: () => ops, fresh: () => Auth.fresh(), share: id => doIt('share', [id]), item: (...a) => item(...a), rest: a => rest(a), badge: n => badge(n), render: (...a) => render(...a) });

/* ไฟล์บูดและไฟล์น่าลบ (rot.js) */
const rot = DeskRot.createRot({ bag: () => news.bag, esc, ic, S, by, db: () => DB, cfg: () => cfg.data, off: () => READONLY, path, many, size, toast, item: (...a) => item(...a), list: (...a) => list(...a), rest: a => rest(a), empty: (...a) => empty(...a), render: (...a) => render(...a), save: (...a) => setCfg(...a), quiet: fn => { cfg.update(fn); }, reset: () => B.set(), del: ids => blocked(ids) || B.del(ids), archive: ids => archive(ids) });

/* ไฟล์ซ้ำและไฟล์ใหญ่ ใช้ทั้งหน้าเก็บกวาดและหน้าภาพรวม จำนวนจึงตรงกัน */
const loose = () => live().filter(n => n.t !== 'folder' && !why(n)), bigs = () => loose().filter(n => n.mb >= 40).sort((a, b) => b.mb - a.mb);
const dups = () => { const g = {}; loose().filter(n => n.mb >= 1).forEach(n => (g[n.md5 || n.n + '|' + n.mb] ||= []).push(n)); return Object.entries(g).filter(x => x[1].length > 1); };
/* ภาพรวม Drive (overview.js) */
const sum = DeskOverview.createOverview({ esc, ic, S, by, size, when, path, fail, db: () => DB, raw: () => idx.raw, quota: () => ACC && ACC.storageQuota, about: async () => { ACC = await drive.about(); }, seen: () => cfg.data && cfg.data.rot && cfg.data.rot.seen, dups: () => dups().map(x => x[1]), bigs, type: t => (TY[t] || TY.file)[0], badge: n => badge(n), list: (...a) => list(...a), rest: a => rest(a), empty: (...a) => empty(...a), render: (...a) => render(...a) });

/* ---------- ชิ้นส่วนหน้าจอ ---------- */
/* หน้าตาโฟลเดอร์: ที่เลือกเองมาก่อน (cfg.folders) ไม่ได้เลือกสีใช้สีของหมวด ตรวจค่าทุกครั้งก่อนลงหน้าจอ */
const foldOf = n => { const o = n.t === 'folder' && n.id && cfg.data && cfg.data.folders && cfg.data.folders[n.id] || {}; return { ic: Object.hasOwn(I, o.ic) ? o.ic : '', c: /^#[0-9a-f]{6}$/i.test(o.c) ? o.c : '' }; };
const badge = n => { const o = foldOf(n); return `<span class="fi" style="--c:${o.c || (n.t === 'folder' && n.id && catOf(n) ? catOf(n).c : (TY[n.tt] || TY[n.t])[2])}">${more.pic(n) || ic(o.ic || (TY[n.tt] || TY[n.t])[1])}${n.t === 'link' ? `<span class="lkm">${ic('linkto')}</span>` : ''}</span>`; };
const hl = s => S.v === 'search' && S.q.trim() ? DeskFind.mark(s, asked.marks || S.q, esc) : esc(s);
/* รายการที่ติ๊กได้ในหน้านี้ รวมที่ยังไม่ได้แสดงเพราะรายการยาว ใช้กับปุ่มเลือกทั้งหมด */
const ticks = new Set(), ck = (id, name) => { ticks.add(id); return `<button class="ck" role="checkbox" aria-checked="${S.sel.includes(id)}" aria-label="เลือก ${esc(name)}" data-act="sel"></button>`; };
function item(n, o = {}) {
  const on = S.sel.includes(n.id), w = why(n), kid = n.t === 'folder' ? kids(n.id).length : 0;
  return `<div class="it${on ? ' sel' : ''}${doing.includes(n.id) ? ' busy' : ''}" data-id="${n.id}" draggable="${!w && wide.matches}">
  ${o.plain ? '' : ck(n.id, n.n)}
  <button class="open" data-act="open">${badge(n)}<span><span class="nm">${hl(n.n)}</span><span class="meta">
  ${o.path ? `<span>${esc(path(n))}</span>` : ''}<span>${n.t === 'folder' ? (kid ? kid + ' รายการ' : n.x ? when(n.at) : 'ว่าง') : when(n.at)}${n.t === 'link' ? ' · ทางลัด' : ''}</span>${n.mb && !o.path ? `<span>${size(n.mb)}</span>` : ''}
  ${n.lk ? `<span>${ic('lock')}ล็อก</span>` : n.own !== 'me' ? `<span>${ic('user')}${esc(n.own)}</span>` : ''}${n.star && !o.stars ? `<span class="on">${ic('star')}ติดดาว</span>` : ''}${o.norot ? '' : rot.tag(n, o.rot)}</span></span></button>
  <button class="icb more" data-act="menu" aria-label="คำสั่งของ ${esc(n.n)}">${ic('more')}</button></div>`;
}
const rest = a => (a.length > S.lim && ticks.has(a[0].id) && a.forEach(n => ticks.add(n.id)), a.length > S.lim) ? `<button class="btn q moreb" data-act="morerows">แสดงอีก (เหลือ ${a.length - S.lim} รายการ)</button>` : '';
const list = (a, o) => `<div class="list">${a.slice(0, S.lim).map(n => item(n, o)).join('')}</div>` + rest(a);
const star = '<svg class="star" viewBox="0 0 120 120" aria-hidden="true"><path d="M60 20c5 0 8 5 11 12 2 6 5 8 11 9 9 1 16 2 18 7s-3 9-9 15c-4 4-5 7-4 13 2 9 3 16-2 19s-10 0-17-4c-6-3-10-3-16 0-7 4-12 7-17 4s-4-10-2-19c1-6 0-9-4-13-6-6-11-10-9-15s9-6 18-7c6-1 9-3 11-9 3-7 6-12 11-12z" fill="#a9d2fd"/><g fill="none" stroke="#1f3a5c" stroke-width="2.600" stroke-linecap="round"><path d="M43 58c2 4 8 4 10 0M67 58c2 4 8 4 10 0M56 67c2 3 6 3 8 0"/></g><g fill="#ffb3c6"><circle cx="41" cy="67" r="4"/><circle cx="79" cy="67" r="4"/></g><g fill="#ffd98a"><path d="m20 24 2 6 6 2-6 2-2 6-2-6-6-2 6-2zM100 88l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g></svg>';
const empty = (i, h, t, b = '') => `<div class="empty">${star}<h2>${h}</h2><p class="mute">${t}</p>${b}</div>`;
const catTile = c => { const f = kids(0).filter(n => n.cat === c.id); return `<button class="cat" data-act="cat" data-cat="${c.id}" style="--c:${c.c}"><span class="ico">${ic(c.ic)}</span><span><b>${c.n}</b><span>${f.length} รายการ</span></span></button>`; };
const tools = `<div class="bar"><button class="btn sun onlypc" data-act="new">${ic('plus')}เพิ่ม</button><button class="btn q" data-act="picking">${ic('ticks')}เลือก</button>`;

/* แถวในคลังและถังขยะ: ติ๊กหลายรายการแล้วกู้คืนพร้อมกันได้ */
const arcTools = `<div class="bar"><button class="btn q" data-act="picking">${ic('ticks')}เลือก</button></div>`;
const arcRow = (id, b, name, meta) => `<div class="it${S.sel.includes(id) ? ' sel' : ''}" data-id="${esc(id)}">${ck(id, name)}<div class="row grow"${S.pick ? ' data-act="sel"' : ''}>${b}<div class="grow"><div class="nm">${esc(name)}</div>${meta ? `<div class="meta"><span>${meta}</span></div>` : ''}</div></div>${S.pick ? '' : `<button class="btn q" data-act="restore">กู้คืน</button>`}</div>`;
const decor = DeskRoom.createRoom({ box: () => fitOn(), $, $$, esc, icon: ic, fail, calm: () => calm.matches, painted: () => painted(), can: () => !READONLY && !!cfg.data, night: () => isNight(), data: () => cfg.data, write: fn => loading(cfg.update(fn)) });
/* จิบิ: ผืนวาดเดียวตลอดชีวิตแอป ย้ายไปอยู่ในห้องหรือในกล่องแต่งตัว และหยุดวาดเมื่อไม่อยู่ในจอ */
let pet = null, petErr = '', petEye = null, PN = DeskOutfit.names();
/* ชุดอยู่ในไฟล์ค่าใน Drive (outfit.js) แต่งจากเครื่องไหนก็เห็นเหมือนกัน */
const outfit = DeskOutfit.createOutfit({ can: () => !READONLY && !!cfg.data, data: () => cfg.data, write: fn => loading(cfg.update(fn)), change: (n, old) => { wear = n; if (old) wearOld = old; if (pet) { if (fitOn()) redress(); dressUp(); } } });
let wear = outfit.now;
/* รูปโปรไฟล์: หน้าจิบิในชุดที่ใส่อยู่ ยังไม่เคยถ่าย = ใช้รูปวาดเดิม */
const face0 = $('#me').innerHTML, face = DeskOutfit.createFace({ pet: () => pet, wear: () => ({ ...WEAR0, ...wear, hood: !!worn('hood') && hooded() }), show: () => faces() });
const mf = () => `<span class="mf" style="--mf:${PN.bg}">${face.url ? `<img src="${face.url}" alt="">` : face0}</span>`;
function faces() { $$('#me,#me2>:first-child,.mecard>:first-child,.mebig>:first-child').forEach(e => { if (e.id === 'me') e.innerHTML = mf(); else e.outerHTML = mf(); }); $('#me2>:last-child').textContent = ME || 'โปรไฟล์'; }
/* สัตว์เลี้ยง (pets.js): เลือกพันธุ์และตั้งชื่อ */
const kin = DeskPets.createPets({ outfit: DeskOutfit, box: () => fitOn(), $, $$, esc, fail, painted: () => painted(), names: () => PN, can: () => !READONLY && !!cfg.data, data: () => cfg.data, write: fn => loading(cfg.update(fn)) });
const PLAY = [['desk','นั่งคอม'],['water','รดน้ำต้นไม้'],['tea','จิบชา'],['read','อ่านหนังสือ'],['guitar','เล่นกีตาร์'],['paint','วาดรูป']];
const ACTS = [['wave','โบกมือ'],['dance','เต้น'],['game','เล่นเกม'],['sleep','นอนหลับ'],['sit','นั่งเล่น'],['stretch','บิดขี้เกียจ'],['wai','ไหว้'],['peace','ชูสองนิ้ว'],['clap','ปรบมือ'],['spin','หมุนตัว']];
/* ของแต่งตัวมาจาก chibi.js (CATALOG, COLORS, DEFAULT_OUTFIT) เพิ่มชิ้นใหม่ที่นั่นแล้วหน้าจอตามเอง */
const COL = { coat: ['#f4f6fb','#8fd9d5','#8fbdf0','#ffc2d1','#cdbbf5','#ffe08a','#a9d8a0','#e8705f','#3d4560'], pants: ['#58555c','#2f3a55','#c8b79c','#e9ecf3','#6e8fb8'], boots: ['#f1f3f9','#6fd0cb','#ffd35c','#ff9fae','#8a6248','#3a3f52'], hair: ['#fbfcff','#f6dfae','#c98d5a','#5b4438','#34343f','#f5b3c8','#a9c6f5'] };
let CLO = [{ key: 'top', name: 'เสื้อ', color: 'coat', items: [] }, { key: 'bottom', name: 'กางเกง', color: 'pants', items: [] }, { key: 'shoes', name: 'รองเท้า', color: 'boots', items: [] }], WEAR0 = { coat: '#f4f6fb', pants: '#58555c', boots: '#f1f3f9', hair: '#fbfcff', hood: false, headphones: false }, slot = 'top';
const worn = k => wear[k] ?? WEAR0[k], hooded = () => { const t = CLO.find(c => c.key === 'top'), i = t && t.items.find(i => i.id === worn('top')); return !t || !t.items.length || !!(i && i.hood); };
/* ชุดกระโปรงคลุมท่อนล่างอยู่แล้ว: เลือกท่อนล่างใหม่ = เปลี่ยนเสื้อเป็นเสื้อยืดให้เห็นของที่เลือก */
const fullOn = () => { const t = CLO.find(c => c.key === 'top'), i = t && t.items.find(i => i.id === worn('top')); return !!(i && i.full); };
/* ชุดสำเร็จจาก SETS ใน chibi.js: เปลี่ยนทั้งชุด แต่เก็บตัวละคร (TRAITS: ผิว ตา ผม) และหูฟังไว้ */
let CUTS = [], TR = ['skin', 'eyes', 'style', 'hair', 'lash', 'cheeks'], FITS = [], wearOld = null; const traits = o => Object.fromEntries(TR.filter(k => k in o).map(k => [k, o[k]])), fitOf = s => { const o = { ...WEAR0, ...s.outfit }; [...TR, 'headphones'].forEach(k => { delete o[k]; if (k in wear) o[k] = wear[k]; }); return o; };
const inFit = s => { const o = fitOf(s); return Object.keys(o).every(k => (wear[k] ?? WEAR0[k]) === o[k]); };
const petWear = () => pet.setOutfit({ ...WEAR0, ...wear, hood: !!worn('hood') && hooded(), headphones: !!worn('headphones') || Music.on });
function placePet() {
  if (!pet) return; const d = D().open && !closing && $('#petdress'), el = d || Mini.stage || $('#chibi-stage'); if (petEye) petEye.disconnect();
  petSeen = false; if (el && el === Mini.stage) return Mini.run(pet); Mini.rest();
  if (!el) return pet.pause(); 
  const deco = !!d && d.dataset.m === 'room', zoo = !!d && d.dataset.m === 'pets', near = !!d && d.dataset.m === 'body', done = pet.mount(el, deco ? { room: { floor: .8, height: .48 }, decor: true } : zoo ? { room: { floor: .86, height: .56 }, decor: true } : near ? { room: { floor: 1.42, height: 1.26 } } : d ? { room: { floor: .9, height: .78 } } : { room: el.closest('.gpage') ? { floor: .88, height: .60 } : { floor: .76, height: el.clientWidth > 520 ? .52 : .46 }, decor: true }); pet.arrange(deco); pet.dark = decor.dark(isNight()); petSeen = true; if (Move.moving) { pet.pause(); pet.draw(); } else pet.resume();
  petEye = new IntersectionObserver(e => { petSeen = e[e.length - 1].isIntersecting; if (petSeen) petGo(); else pet.pause(); }); petEye.observe(el); return done;
}
/* เสียงตอนจิ้มโดนจิบิหรือสัตว์เลี้ยง  สัตว์โหลดมาทีหลังได้ จึงผูกตอนนิ้วลง */
const hear = c => c.canvas.addEventListener('pointerdown', () => { for (const q of [c, ...c.petAll()]) if (!Object.hasOwn(q, 'react')) { const f = q.react; q.react = function (...a) { Sfx.play('chibi'); return f.apply(this, a); }; } }, true);
async function wakePet() {
  try {
    const [{ Chibi, CATALOG, COLORS, DEFAULT_OUTFIT, SETS, TRAITS, HAIRS, ...roomKit }, { default: b64, cat }] = await Promise.all([import('./chibi.js?v=2612300354'), import('./chibi-model.js?v=2612300354')]);
    const c = new Chibi({ onState: s => $$('[data-act=pose]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === s)) }), buf = x => Uint8Array.from(atob(x), y => y.charCodeAt(0)).buffer;
    if (CATALOG) CLO = CATALOG; if (TRAITS) TR = TRAITS; if (HAIRS) CUTS = HAIRS; if (SETS && SETS.length) { FITS = SETS; slot = 'set'; } Object.assign(COL, COLORS); Object.assign(WEAR0, DEFAULT_OUTFIT);
    decor.wake(c, roomKit); kin.wake(c, roomKit); hear(c); c.auto = !calm.matches; c.setOutfit({ ...WEAR0, ...wear }); await c.load(buf(b64), buf(cat));
    pet = c; petWear().then(() => face.take()); const m = $('#petmsg'), w = $$('.room .wear'); if (m) m.textContent = ''; w.forEach(b => { b.hidden = false; }); placePet(); focus.moved(); garden.moved(); news.moved(); c.start(); c.go('wave'); an(c.canvas, [{ opacity: 0 }, { opacity: 1 }], 500, { easing: 'ease-out' });
  } catch (e) { console.error(e); petErr = 'โหลดจิบิไม่สำเร็จ ลองรีเฟรชหน้านี้'; const m = $('#petmsg'); if (m) m.textContent = petErr; }
}

/* ห้องพักผ่อน: ที่อยู่ของจิบิใน #chibi-stage ท้องฟ้าเปลี่ยนตามเวลาในเครื่อง + เพลงคลอ */
const isNight = () => { const h = new Date().getHours(); return document.documentElement.dataset.tone === 'night' || h < 6 || h >= 18; };
const saying = () => Look.now.say && Music.on ? 'ฟังเพลงด้วยกันนะ ♡' : Look.now.say;
const room = () => `<section class="room${isNight() ? ' night' : ''}" aria-label="ห้องพักผ่อน"><div id="chibi-stage"></div><div class="cap" id="petmsg">${pet ? Mini.away : petErr || `<div class="naps">${film.html('dig')}</div>กำลังปลุก${esc(PN.chibi)}`}</div><p class="say"${saying() ? '' : ' hidden'}>${esc(saying())}</p><button class="wear" data-act="dress" aria-label="แต่งตัว${esc(PN.chibi)}และจัดห้อง"${pet ? '' : ' hidden'}>${ic('shirt')}</button>${Mini.button(!pet)}${focus.button()}${garden.button()}<div class="player">${player()}</div></section>`;
Mini.init({ music: Music, icon: ic, night: isNight, dark: () => decor.dark(isNight()), get poses() { return [...kin.plays().map(a => [a[0], esc(kin.call(a[1]))]), ...PLAY, ...ACTS]; }, fail: e => { console.warn(e); toast('เปิดห้องลอยไม่ได้ ลองกดอีกครั้ง'); }, change: () => { const r = $('#main .room'); if (r) r.outerHTML = room(); placePet(); } });
const EQ = '<span class="eq on"><i></i><i></i><i></i></span>';
/* รอให้จอวาดสถานะล่าสุดก่อนเริ่มงานหนัก */
const painted = () => new Promise(ok => { const t = setTimeout(ok, 120); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); ok(); })); });
const player = () => `<button class="pb${Music.busy ? ' busy' : ''}" data-act="music" aria-label="${Music.on ? 'หยุดเพลง' : 'เปิดเพลง'}">${ic(Music.on ? 'pause' : 'play')}</button><div class="grow"><button class="song" data-act="songs" aria-label="เลือกเพลง ตอนนี้ ${Music.name}"><b class="ell">${Music.name}</b>${ic('right')}</button><input type="range" id="vol" min="0" max="1" step=".05" value="${Music.v}" aria-label="ความดังเพลง"></div><button class="icb" data-act="nextsong" aria-label="เพลงถัดไป">${ic('next')}</button><button class="icb plist" data-act="songs" aria-label="รายการเพลง">${ic('songs')}</button>`;
/* เปลี่ยนเฉพาะส่วนที่ต่างไป ปุ่มตอบสนองก่อน แล้วค่อยให้จิบิใส่หูฟังหลังจอวาดเสร็จ */
const songNow = () => `<button class="icb" data-act="prevsong" aria-label="เพลงก่อนหน้า">${ic('next')}</button><button class="pb${Music.busy ? ' busy' : ''}" data-act="music" aria-label="${Music.on ? 'หยุดเพลง' : 'เปิดเพลง'}">${ic(Music.on ? 'pause' : 'play')}</button><button class="icb" data-act="nextsong" aria-label="เพลงถัดไป">${ic('next')}</button><div class="grow"><span class="mute sm">${Music.busy ? 'กำลังเตรียมเพลง' : Music.on ? 'กำลังเล่น' : 'หยุดอยู่'}</span><b class="ell">${Music.name}</b></div>`;
let sang = false, song = '';
const songMark = () => $$('[data-act=song]').forEach(b => { const me = Music.id === b.dataset.t, on = me && Music.on; b.setAttribute('aria-pressed', me); b.querySelector('.fi').className = 'fi' + (on && Music.busy ? ' busy' : ''); b.querySelector('.fi').innerHTML = on && !Music.busy ? EQ : ic('play'); }); const songBar = () => { const n = $('#songnow'); if (!n) return; const f = n.contains(document.activeElement) && document.activeElement.dataset.act; n.innerHTML = songNow(); if (f) n.querySelector(`[data-act=${f}]`).focus({ preventScroll: true }); $$('[data-act=songmode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === Music.mode)); };
Music.onfail = () => toast('เปิดเพลงนี้ไม่ได้ เช็คอินเทอร์เน็ตแล้วกดเล่นอีกครั้ง');
Music.onchange = () => { Mini.paint(); const p = $('.player'); if (p) { p.innerHTML = player(); $('.say').textContent = saying(); if (song !== Music.id) an(p.querySelector('.song b'), [{ transform: 'translateX(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420); } song = Music.id; songMark(); songBar(); const b = $('#mus'); b.classList.toggle('on', Music.on); b.classList.toggle('busy', Music.busy); b.setAttribute('aria-label', Music.on ? 'หยุดเพลง' : 'เปิดเพลง');
  if (!Music.busy && sang !== Music.on) { sang = Music.on; painted().then(async () => { if (!pet) return; await petWear(); if (Music.on) pet.go('dance'); }); } };

/* ---------- การเคลื่อนไหวแบบสปริง ใช้เฉพาะ transform/opacity ให้การ์ดจอทำ ---------- */
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const film = DeskFilm.createFilm({ $$, an: (...a) => an(...a), app: () => $('#app'), pet: () => pet, phones: () => !!worn('headphones'), calm: () => calm.matches, idle: () => $('#gate').hidden && !working && !D().open && !$('.filmpop') });
const spring = (() => { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * 7; p.push((1 - Math.exp(-t) * (Math.cos(.55 * t) + Math.sin(.55 * t) / .55)).toFixed(4)); } p[40] = 1; const l = `linear(${p.join()})`; return CSS.supports('transition-timing-function', l) ? l : 'cubic-bezier(.22,1,.36,1)'; })();
document.documentElement.style.setProperty('--spring', spring);
const Move = DeskMotion.createMotion({ $, calm, spring }), { an, spots, settle, melt, EASE } = Move;
/* ระหว่างเปลี่ยนหน้า จิบิหยุดนิ่งราวครึ่งวินาที ให้การ์ดจอไปทำการเลื่อนก่อน */
let petSeen = false; const petGo = () => { if (pet && petSeen && !Move.moving) pet.resume(); };

/* ---------- หน้าต่างๆ ---------- */
/* ทำต่อจากเดิม: วันนี้ = วันนี้เท่านั้น เมื่อวาน = เมื่อวานเท่านั้น 7 วัน = นับวันนี้ด้วย   ย่อไว้ 6 รายการ แบบ 7 วันเอาวันละ 2 ก่อน วันที่แก้เยอะจะได้ไม่บังวันอื่น */
const recent = a => a.filter(n => { const d = days(n.at); return S.range === '1' ? d === 1 : S.range === '7' ? d < 7 : d <= 0; }).sort((x, y) => y.at - x.at);
const brief = a => { if (S.range !== '7' || a.length <= 6) return a.slice(0, 6); const c = {}, top = a.filter(n => { const d = days(n.at); return (c[d] = (c[d] || 0) + 1) <= 2; }).slice(0, 6); for (const n of a) { if (top.length >= 6) break; if (!top.includes(n)) top.push(n); } return top.sort((x, y) => y.at - x.at); };
const V = {
  home() {
    const ro = READONLY ? `<p class="note">ตอนนี้ดูได้อย่างเดียว เพราะ${READONLY}</p>` : '';
    const ib = inbox(), known = ib.filter(goal).length, sp = [...spares().values()], bunch = sp.filter(s => !s.date).length, dated = sp.length - bunch, all = live(), Q = ACC && ACC.storageQuota || {}, used = (+Q.usage || 0) / 1024 ** 3, cap = (+Q.limit || 0) / 1024 ** 3, pc = cap ? Math.min(100, Math.round(used / cap * 100)) : 0;
    const files = all.filter(n => n.t !== 'folder'), rec = recent(files), recs = S.open.recent ? rec : brief(rec), stars = [...all, ...DB.ext].filter(n => n.star).sort((a, b) => a.n.localeCompare(b.n, 'th', { numeric: true }));
    const R = 72, C = 2 * Math.PI * R, today = files.filter(n => days(n.at) <= 0).length;
    const H = Object.fromEntries(Look.HOME.map(x => [x[0], !Look.now.hide.includes(x[0])])), sec = (k, h) => H[k] ? h : '', side = H.stars || H.space || H.chart;
    return ro + `<div class="home${H.tidy ? '' : ' solo'}${H.recent ? '' : ' nopanel'}${side ? '' : ' noside'}">${room()}
    ${sec('tidy', `<section class="card tidy"><h2>ไฟล์รอจัด</h2><div class="big num">${ib.length}</div><p class="mute">${ib.length ? `มีโฟลเดอร์แนะนำ ${known} รายการ${bunch ? ` แนะนำให้สร้างโฟลเดอร์ใหม่ ${bunch} รายการ` : ''} ${dated ? `แนะนำตามเดือนที่อัป ${dated} รายการ` : ''}${ib.length > known + sp.length ? ` เหลือให้เลือกเอง ${ib.length - known - sp.length} รายการ` : ''}` : 'จัดครบหมดแล้ว'}</p>${ib.length ? `<div><button class="btn" data-act="go" data-v="inbox">จัดเลย ${ic('arrow')}</button></div>` : ''}${rot.count() ? `<div><button class="btn q" data-act="totab" data-v="clean" data-t="tip">${ic('broom')}ไฟล์น่าลบ ${rot.count().toLocaleString('th-TH')} รายการ</button></div>` : ''}<div style="display:grid">${star}<p class="soft-note">ทีละนิดก็พอนะ ♡</p></div></section>`)}
    ${newbox()}
    ${sec('stats', `<section class="stats">${[['#4c8ff0','doc',today,'แก้วันนี้','go','files'],['#d95f83','star',stars.length,'ติดดาว','tostars',''],['#2f9a80','broom',pc + '%','พื้นที่ที่ใช้','big',''],['#8a6fd6','archive',DB.nodes.filter(n => n.arch).length,'ในคลัง','go','archive']].map(x => `<button class="st" style="--c:${x[0]}" data-act="${x[4]}" data-v="${x[5]}">${ic(x[1])}<b class="num">${x[2]}</b><span>${x[3]}</span></button>`).join('')}</section>`)}
    ${sec('sets', sets.home())}
    ${sec('cats', `<section class="wide"><h2 style="margin:6px 4px 12px">หมวดของฉัน</h2><div class="cats">${CATS.map(catTile).join('')}</div></section>`)}
    ${sec('recent', `<section class="panel"><div class="row wrap" style="margin-bottom:10px"><h2 class="grow">ทำต่อจากเดิม</h2><div class="chips">${[['0','วันนี้'],['1','เมื่อวาน'],['7','7 วัน']].map(r => `<button class="chip" data-act="range" data-r="${r[0]}" aria-pressed="${S.range === r[0]}">${r[1]}</button>`).join('')}</div></div>${rec.length ? list(recs, { path: 1, plain: 1 }) + (rec.length > 6 ? `<button class="btn q moreb" data-act="expand" data-i="recent">${S.open.recent ? 'ย่อรายการ' : `ดูอีก ${(rec.length - recs.length).toLocaleString('th-TH')} รายการ`}</button>` : '') : `<p class="mute" style="padding:6px 4px">${{ 0: 'วันนี้ยังไม่มีไฟล์ที่แก้', 1: 'เมื่อวานไม่มีไฟล์ที่แก้', 7: 'ไม่มีไฟล์ที่แก้ใน 7 วันนี้' }[S.range]}</p>`}</section>`)}
    ${side ? `<div class="side" style="display:grid;gap:20px;align-content:start">${sec('stars', `<section class="card" id="stars"><h2 style="margin-bottom:6px">ติดดาว</h2>${stars.length ? list(S.open.stars ? stars : stars.slice(0, 8), { plain: 1, stars: 1 }) + (stars.length > 8 ? `<button class="btn q moreb" data-act="expand" data-i="stars">${S.open.stars ? 'ย่อรายการ' : `ดูทั้งหมด ${stars.length} รายการ`}</button>` : '') : '<p class="mute">กดรูปดาวตอนเปิดไฟล์ หรือกด ⋮ แล้วเลือก “ติดดาว” ไฟล์จะมาอยู่ตรงนี้</p>'}</section>`)}${sec('space', `<section class="card ring"><h2>พื้นที่ที่ใช้ไป</h2><div class="dial"><svg viewBox="0 0 164 164" aria-hidden="true"><circle cx="82" cy="82" r="${R}" fill="none" stroke="var(--track)" stroke-width="14"/><circle cx="82" cy="82" r="${R}" fill="none" stroke="var(--fill)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C * pc / 100} ${C}"/></svg><div><strong class="num">${pc}%</strong><span class="mute sm">${used.toFixed(1)}${cap ? ' จาก ' + Math.round(cap) : ''} GB</span></div></div>
      <button class="btn o" data-act="sum">ดูว่าอะไรกินที่</button></section>`)}
    ${sec('chart', `<section class="card" style="overflow:hidden"><h2>แก้ไฟล์ 14 วันล่าสุด</h2><div class="wave" id="wave"></div></section>`)}</div>` : ''}
    </div><p class="demo">${S.at ? 'ตรงกับ Drive เมื่อ ' + new Date(S.at).toLocaleTimeString('th-TH', { hour:'2-digit', minute:'2-digit' }) : 'กำลังเทียบกับ Drive'}</p>`;
  },
  files() {
    const d = by(S.dir), c = CATS.find(x => x.id === S.cat);
    if (!d && !c) return `<div class="chips ways"><button class="chip cmdc" data-act="shared">${ic('people')}แชร์กับฉัน ${DB.shared.length ? DB.shared.length.toLocaleString('th-TH') : ''}</button><button class="chip cmdc" data-act="totab" data-v="out" data-t="pub">${ic('share')}แชร์ออกไป</button><button class="chip cmdc" data-act="sum">${ic('chart')}ภาพรวม</button></div><div class="cats">${CATS.map(catTile).join('')}</div><h2 class="sec">โฟลเดอร์ชั้นบนสุดทั้งหมด</h2>${browse(kids(0).filter(n => n.t === 'folder' || n.cat || askOf(n).keep))}`;
    if (d) more.thumbs(d.id); const up = d ? chain(d) : [], cc = d ? catOf(d) : c;
    return `<nav class="crumb" aria-label="ตำแหน่ง"><button data-act="root">ไฟล์</button>${ic('right')}${d && d.x ? `<button data-act="shared">แชร์กับฉัน</button>${ic('right')}` : ''}${cc ? (d ? `<button data-act="cat" data-cat="${cc.id}">${cc.n}</button>` : `<b>${cc.n}</b>`) : ''}${up.map((x, i) => (cc || i ? ic('right') : '') + (x === d ? `<b>${esc(x.n)}</b>` : `<button data-act="dir" data-to="${x.id}">${esc(x.n)}</button>`)).join('')}${d ? `<button class="icb foldb" data-act="foldlook" data-f="${d.id}" aria-label="เปลี่ยนไอคอนและสีของโฟลเดอร์นี้"${READONLY ? ' disabled' : ''}>${badge(d)}</button>` : ''}</nav>
    ${(d && d.lk) || S.cat === 'sys' && !d ? '<p class="note">ส่วนนี้เป็นที่เก็บของแอปที่ใช้งานจริง เปิดดูและแชร์ได้ แต่ย้าย เปลี่ยนชื่อ หรือเก็บเข้าคลังไม่ได้</p>' : ''}${d && more.pending(d) || browse(d ? kids(d.id) : kids(0).filter(n => n.cat === c.id))}`;
  },
  sets: () => sets.page(),
  shared: () => `<nav class="crumb" aria-label="ตำแหน่ง"><button data-act="root">ไฟล์</button>${ic('right')}<b>แชร์กับฉัน</b></nav>` + (DB.shared.length ? browse(DB.shared, {}, 'shared') : empty('people', 'ยังไม่มีใครแชร์อะไรมา', 'ไฟล์ที่คนอื่นแชร์ให้คุณจะมาอยู่ตรงนี้')),
  out: () => outs.page(),
  sum: () => sum.page(),
  search() {
    const q = S.q.trim(), fb = more.bar(), every = [...live(), ...DB.ext]; if (!q) { if (!more.filtering()) return fb + searchHome(); const a = more.sift(every); return fb + `<p class="mute" style="margin-bottom:10px">พบ ${filt(a, 'search').length.toLocaleString('th-TH')} รายการตามตัวกรอง</p>` + (a.length ? browse(a, { path: 1 }, 'search') : ''); }
    const w = lookup(every, q), r = more.sift(w.list), n = filt(r, 'search').length, c = asked.k.c; hits = S.tab.search === 'all' && !more.filtering() ? quick(q) : [];
    return fb + askBar() + (hits.length ? `<div class="hits">${hits.map((c, i) => hitRow(c, i)).join('')}</div>` : '') + (n ? `<p class="mute" style="margin-bottom:10px">${w.near ? `ไม่มีไฟล์ที่ตรงครบทุกคำ นี่คือที่ใกล้เคียง ${n} รายการ` : `พบ ${n} รายการที่ตรงกับ “${esc(q)}”`}${asked.on && (c.ys.length || c.m) ? '<br><span class="sm">ดูปีหรือเดือนจากชื่อไฟล์และโฟลเดอร์ก่อน ถ้าไม่ได้เขียนไว้ ดูจากวันที่สร้างหรือแก้ไข</span>' : ''}</p>` + browse(r, { path: 1 }, 'search') : `<p class="mute" style="padding:6px 4px">${r.length ? `ไม่มีชนิดนี้ แต่พบชนิดอื่น ${r.length} รายการ กดแถบ “ทั้งหมด”` : asked.on && asked.k.chips.some(x => !x.off) ? 'ไม่พบไฟล์ที่ตรงทุกข้อ ลองแตะเงื่อนไขด้านบนออกสักข้อ' : 'ไม่พบชื่อนี้ ลองพิมพ์สั้นลง หรือพิมพ์แค่บางคำ'}</p>`) + `<section id="inside">${deep()}</section>`;
  },
  inbox() {
    const g = new Map(), rest = [], all = inbox(); all.forEach(n => { const f = goal(n); f ? (g.has(f) ? g.get(f) : g.set(f, []).get(f)).push(n) : rest.push(n); });
    const fresh = DeskSort.groups(DB, cfg.data || {}), sp = spares(fresh), byDate = new Map(), alone = []; rest.forEach(n => { const s = sp.get(n.id); if (!s) alone.push(n); else if (s.date) byDate.has(s.key) ? byDate.get(s.key).push(n) : byDate.set(s.key, [n]); });
    const more3 = (a, i) => { a.forEach(n => ticks.add(n.id)); const op = S.open[i] || S.pick; return (op ? a : a.slice(0, 3)).map(askRow).join('') + (a.length > 3 && !S.pick ? `<button class="crumbbtn mute" data-act="expand" data-i="${i}" style="min-height:44px;font-weight:500">${op ? 'ย่อรายการ' : `ดูอีก ${a.length - 3} รายการ`}</button>` : ''); };
    if (!all.length) return empty('check', 'จัดครบแล้ว', 'ไม่มีไฟล์ลอยที่ชั้นบนสุด', `<button class="btn" data-act="go" data-v="home">กลับหน้าแรก</button>`);
    return `<p class="note"><b>ย้าย</b> คือย้ายใน Google Drive จริง ส่วน <b>ใส่หมวด</b> คือจัดในแอปอย่างเดียว ไฟล์อยู่ที่เดิม</p>${all.length > 1 && !S.pick ? `<div class="bar">${pickBtn}</div>` : ''}` + [...g].map(([f, a], i) => { const ids = a.map(n => n.id).join(), c = CATS.find(x => x.id === askOf(a[0]).cat);
      return `<section class="card grp"><div class="row">${badge(f)}<div class="grow"><h2>${esc(f.n)}</h2><p class="mute sm">แนะนำให้ย้ายมาที่นี่ ${a.length} รายการ</p></div></div>${more3(a, i)}
      <div class="row wrap"><button class="btn" data-act="gmove" data-ids="${ids}">${ic('move')}ย้ายทั้ง ${a.length} รายการ</button>${c ? `<button class="btn q" data-act="gcat" data-ids="${ids}" data-cat="${c.id}">${ic('tag')}ใส่หมวด ${c.n} ไม่ย้าย</button>` : ''}</div></section>`; }).join('')
      + (fresh.length ? `<h2 class="sec">เข้าพวกกัน แต่ยังไม่มีโฟลเดอร์</h2>${fresh.map(groupCard).join('')}` : '')
      + (byDate.size ? `<h2 class="sec">ยังเดาเรื่องไม่ได้ แนะนำให้เก็บตามเดือนที่อัป</h2>${[...byDate].sort((a, b) => a[0] < b[0] ? 1 : -1).map(([, a], i) => `<section class="card grp"><div class="row"><span class="fi" style="--c:var(--fill)">${ic('folder')}</span><div class="grow"><h2>${esc(spotName(sp.get(a[0].id)))}</h2><p class="mute sm">${a.length} รายการ รอให้กดเสมอ แอปไม่ย้ายเอง</p></div></div>${more3(a, g.size + i)}<div class="row wrap"><button class="btn" data-act="gmove" data-ids="${a.map(n => n.id).join()}"${READONLY ? ' disabled' : ''}>${ic('move')}ย้ายทั้ง ${a.length} รายการ</button></div></section>`).join('')}` : '')
      + (alone.length ? `<h2 class="sec">ยังไม่รู้ว่าควรอยู่ที่ไหน ${alone.length} ไฟล์</h2>${list(alone)}` : '');
  },
  clean() {
    const t = S.tab.clean, fs = loose();
    if (t === 'tip') return rot.tips(); if (t === 'rot') return rot.page();
    if (t === 'dup') { const a = dups();
      return a.length ? `<p class="note">เทียบจากเนื้อไฟล์ที่ตรงกัน ไฟล์ที่ Google ไม่บอกเนื้อหาเทียบจากชื่อและขนาด เปิดดูก่อนตัดสินใจได้ ของที่เก็บเข้าคลังกู้คืนได้ แต่ยังนับพื้นที่อยู่</p>` + a.slice(0, S.lim).map(([k, x]) => { const keep = x.find(n => n.id === S.keep[k]) || x[0]; return `<section class="card grp"><div><h2>${esc(x[0].n)}</h2><p class="mute sm">${x.length} ชุด ชุดละ ${size(x[0].mb)}</p></div><div>${x.map(n => `<button class="opt" data-act="keep" data-k="${esc(k)}" data-id="${n.id}" aria-pressed="${n === keep}">${badge(n)}<span class="grow">${esc(path(n))}<br><span class="mute sm">${when(n.at)}</span></span><b class="sm">${n === keep ? 'เก็บชุดนี้' : ''}</b></button>`).join('')}</div><div><button class="btn" data-act="garch" data-ids="${x.filter(n => n !== keep).map(n => n.id)}">${ic('archive')}เก็บอีก ${x.length - 1} ชุดเข้าคลัง</button></div></section>`; }).join('') + rest(a) : empty('check', 'ไม่มีไฟล์ซ้ำ', 'ไม่พบไฟล์ที่เนื้อหาตรงกัน'); }
    if (t === 'big') { const a = bigs(); return a.length ? a.slice(0, S.lim).map(n => item(n, { path: 1 }) + `<div class="row" style="padding:0 12px 8px 62px"><div class="bigbar grow"><i style="width:${Math.max(1, n.mb / a[0].mb * 100)}%"></i></div><b class="num sm">${size(n.mb)}</b></div>`).join('') + rest(a) : empty('check', 'ไม่มีไฟล์ใหญ่', 'ไม่มีไฟล์เกิน 40 MB'); }
    if (t === 'name') { const a = fs.filter(vague), auto = `<div class="bar"><button class="btn" data-act="names" data-to="0">${ic('edit')}จัดชื่อไฟล์ทั้ง Drive</button></div>`; return auto + (a.length ? '<p class="note">ชื่อพวกนี้ไม่บอกว่าข้างในคืออะไร กด ⋮ แล้วเลือก “เปลี่ยนชื่อ”</p>' + list(a, { path: 1 }) : empty('check', 'ชื่อไฟล์ดีหมดแล้ว', 'ไม่มีไฟล์ชื่อกำกวม')); }
    const a = live().filter(n => n.t === 'folder' && !why(n) && !DB.kids.has(n.id)); return a.length ? list(a, { path: 1 }) : empty('check', 'ไม่มีโฟลเดอร์ว่าง', 'ทุกโฟลเดอร์มีของอยู่ข้างใน');
  },
  archive() {
    if (S.tab.archive === 'log') { const l = cfg.data ? cfg.data.log : []; return l.length ? l.slice(0, S.lim).map(l => `<div class="log"><time>${when(l.at)} ${new Date(l.at).toLocaleTimeString('th-TH', { hour:'2-digit', minute:'2-digit' })}</time><span>${esc(l.tx)}</span></div>`).join('') + rest(l) : empty('list', 'ยังไม่มีประวัติ', 'ย้าย เปลี่ยนชื่อ หรือใส่หมวด แล้วรายการจะมาอยู่ที่นี่'); }
    if (S.tab.archive === 'trash') return !S.trash ? `<div class="filmload">${film.html('dig')}<p class="mute">กำลังดูถังขยะ</p></div>` : S.trash.length ? '<p class="note">Google ลบของในถังขยะถาวรหลังครบ 30 วัน แอปนี้ไม่ลบถาวรเอง <a href="https://drive.google.com/drive/trash" target="_blank" rel="noopener noreferrer">เปิดถังขยะใน Drive เพื่อล้างเอง</a></p>' + arcTools + S.trash.slice(0, S.lim).map(f => arcRow(f.id, badge({ t: DeskStore.kind(f) }), f.name)).join('') + rest(S.trash) : empty('archive', 'ถังขยะว่าง', 'ไม่มีของที่กู้คืนได้');
    const a = DB.nodes.filter(n => n.arch).sort((a, b) => b.arch - a.arch);
    return a.length ? arcTools + a.slice(0, S.lim).map(n => arcRow(n.id, badge(n), n.n, `เดิมอยู่ที่ ${esc(path(n))}`)).join('') + rest(a) : empty('archive', 'คลังยังว่าง', 'แอปนี้ไม่ลบไฟล์ถาวร ไฟล์ที่ไม่ใช้จะมาอยู่ที่นี่และกู้คืนได้');
  }
};
/* คำข้างในไฟล์: ใช้ดัชนีของ Google เริ่มหาเองหลังหยุดพิมพ์ ไฟล์ที่ชื่อตรงอยู่แล้วไม่แสดงซ้ำ */
/* ประโยคธรรมดา (ask.js): ผลที่ชื่อตรงกับที่พิมพ์มาก่อน แล้วต่อด้วยผลที่แปลจากประโยค  asked.off = เงื่อนไขที่แตะออก ล้างเมื่อพิมพ์ใหม่ */
const asking = DeskAsk.createAsk({ path, made: n => { const f = rawOf(n.id); return f ? Date.parse(f.createdTime) || 0 : 0; } }); let asked = { q: '', off: [], on: false, marks: '', k: DeskAsk.read(''), ids: new Set() };
function lookup(every, q) {
  if (asked.q !== q) asked = { q, off: [] }; const exact = finder.files(every, q), k = asked.k = DeskAsk.read(q, { off: asked.off, owners: [...new Set(every.map(n => n.own))].filter(x => x !== 'me' && x !== 'คนอื่น') });
  asked.on = !k.plain && !asked.off.includes('all'); let r = { list: [], near: false }; if (asked.on || !exact.length && !asked.off.includes('all')) r = asking.files(every, k);
  if (r.near && exact.length) r = { list: [], near: false }; asked.marks = asked.on || r.list.length && !exact.length ? [...k.words, ...k.years].join(' ') : '';
  const top = asked.on && k.c.fresh ? [] : exact, have = new Set(top.map(n => n.id)), list = [...top, ...r.list.filter(n => !have.has(n.id))]; if (!top.length && exact.length) { const h = new Set(list.map(n => n.id)); list.push(...exact.filter(n => !h.has(n.id))); } asked.ids = new Set(list.map(n => n.id)); return { list, near: r.near };
}
function askBar() {
  const a = asked.k.chips; if (!a.length || asked.k.plain) return ''; const all = asked.off.includes('all'), say = asked.k.runs.map(g => g.map(r => r.s).join(' หรือ ')).join(' + ');
  return `<div class="askbar">${all ? '<span class="mute">กำลังค้นตรงตัว</span>' : `<span class="mute">เข้าใจว่า</span>${say ? `<b>${esc(say)}</b>` : ''}${a.map(x => `<button class="chip" data-act="askoff" data-k="${x.k}" aria-pressed="${!x.off}">${esc(x.t)}</button>`).join('')}`}<button class="lnk" data-act="askoff" data-k="all">${all ? 'กลับไปแปลประโยค' : 'ค้นตรงตัวแทน'}</button></div>`;
}
/* คำที่ส่งให้ Google หาข้างในไฟล์: ถ้าแปลประโยคได้ ส่งเฉพาะคำค้น ส่วนปี ชนิด และเจ้าของ กรองในเครื่อง */
const inWords = () => { const q = S.q.trim(); if (asked.q !== q) lookup([...live(), ...DB.ext], q); return asked.on ? asked.k.runs.map(g => g.map(r => r.s)) : q ? [[q]] : []; }, inKey = () => { const w = inWords(); return w.flat().join('').length < 2 ? '' : JSON.stringify(w); };
let inT = 0, inStop = null, inside = { q: '' };
function deep() {
  const q = inKey(), h = '<h2 class="sec">มีคำนี้อยู่ข้างในไฟล์</h2>'; if (!q) return ''; if (inside.q !== q || inside.busy) return h + '<p class="mute load"><i class="spin"></i>กำลังหาข้างในไฟล์</p>';
  if (inside.err) return h + `<p class="err">หาข้างในไฟล์ไม่ได้: ${esc(inside.err)}</p><button class="btn q" data-act="deepgo">ลองใหม่</button>`;
  const a = filt(more.sift(inside.ids.map(by).filter(Boolean)).filter(n => n && !n.ia && !asked.ids.has(n.id) && (!asked.on || asking.pass(n, asked.k.c))), 'search'); return h + (a.length ? list(a, { path: 1 }) : '<p class="mute">ไม่พบในเนื้อไฟล์</p>') + (inside.ids.length >= 200 ? '<p class="mute sm">Google ส่งผลมา 200 รายการแรก พิมพ์คำเพิ่มเพื่อให้แคบลง</p>' : '');
}
function deepSoon(ms = 700) { clearTimeout(inT); if (inStop) inStop.abort(); const q = inKey(); if (!q || inside.q === q && !inside.err && !inside.busy) return;
  inT = setTimeout(async () => { const st = inStop = new AbortController(), me = inside = { q, busy: true }, show = () => { const e = $('#inside'); if (inside === me && e && S.v === 'search') e.innerHTML = deep(); }; show();
    try { me.ids = await drive.inside(JSON.parse(q), st.signal); } catch (e) { if (st.signal.aborted) return; me.err = e.message; if (e.status === 401) { Auth.drop(); need(); } else console.warn(e); } me.busy = false; show(); }, ms); }
V.mail = () => Mail.html();
const filt = (a, v) => { const t = S.tab[v]; return a.filter(n => { const k = n.tt || n.t; return t === 'all' || t === k || t === 'docs' && /doc|word|slide/.test(k) || t === 'media' && /image|video/.test(k); }); };
function browse(a, o, v = 'files') {
  const a0 = a.length, fs = v === 'search', by1 = fs ? S.fsort : S.sort; a = filt(a, v); if (by1 !== 'best') a = [...a].sort((x, y) => (y.t === 'folder') - (x.t === 'folder') || (by1 === 'new' ? v === 'shared' ? y.sh - x.sh : y.at - x.at : by1 === 'old' ? x.at - y.at : by1 === 'za' ? y.n.localeCompare(x.n, 'th', { numeric: true }) : by1 === 'size' ? y.mb - x.mb : x.n.localeCompare(y.n, 'th', { numeric: true })));
  const d = v === 'files' && by(S.dir);
  return tools + `<select data-ch="${fs ? 'fsort' : 'sort'}" id="sort" aria-label="เรียงตาม">${[...(fs ? [['best','ตรงที่สุดก่อน']] : []),['new','ล่าสุดก่อน'],['old','เก่าสุดก่อน'],['name','ชื่อ ก-ฮ'],['za','ชื่อ ฮ-ก'],['size','ใหญ่สุดก่อน']].map(s => `<option value="${s[0]}"${by1 === s[0] ? ' selected' : ''}>${s[1]}</option>`).join('')}</select><button class="icb" data-act="mode" aria-label="${S.mode === 'list' ? 'ดูแบบการ์ด' : 'ดูแบบรายการ'}">${ic(S.mode === 'list' ? 'gridv' : 'list')}</button>` + (d && !d.lk && !d.x && !READONLY ? `<button class="btn q" data-act="names" data-to="${d.id}">${ic('edit')}จัดชื่อ</button>` : '') + (d && (a0 || d.x) ? `<button class="btn q" data-act="downdir" data-to="${d.id}">${ic('down')}ดาวน์โหลด</button>` : '') + '</div>'
  + (a.length ? S.mode === 'grid' ? `<div class="grid">${a.slice(0, S.lim).map(n => item(n, o)).join('')}</div>` + rest(a) : list(a, o) : empty('folder', S.tab[v] === 'all' ? 'ยังไม่มีไฟล์ในนี้' : 'ไม่มีไฟล์ชนิดนี้', S.tab[v] === 'all' ? 'เพิ่มไฟล์ใหม่ หรือลากไฟล์จากเครื่องมาวาง' : 'ลองกดแถบ “ทั้งหมด”', `<button class="btn" data-act="new">${ic('plus')}เพิ่ม</button>`));
}
let calmNext = true;
/* แถบชุดเดิมแก้เฉพาะตัวที่เลือก สีตัวหนังสือจึงค่อยๆ เปลี่ยน และแคปซูลเลื่อนตามได้ */
function tabs() {
  const el = $('#tabs'), a = S.v === 'search' && !S.q.trim() && !more.filtering() ? [] : TAB[S.v], k = a.length ? S.v + JSON.stringify(a) : '', same = el.dataset.k === k;
  if (!same) { el.dataset.k = k; el.innerHTML = a.length ? a.map(t => `<button data-act="tab" data-t="${t[0]}">${t[1]}</button>`).join('') + '<i class="tp"></i>' : ''; }
  el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', S.tab[S.v] === b.dataset.t)); Move.capsule(same);
}
/* top = เริ่มบนสุดเพราะเนื้อหาเปลี่ยนชุด (จางสลับให้เอง ยกเว้นตอนกำลังพิมพ์ค้นหา) · dir ดู turn ใน motion.js */
function render(top, dir, from) {
  const y = $('#main').scrollTop, quiet = calmNext || !$('#gate').hidden; if (!dir && top && S.v !== 'search') dir = 'fade'; if (quiet) dir = ''; else if (dir === 'in' || dir === 'out') Sfx.play(dir === 'in' ? 'open' : 'back');
  const old = top || dir || quiet ? null : spots(), play = dir && Move.turn(dir, { from, pet, done: petGo });
  const nav = S.v === 'search' ? 'files' : S.v === 'sets' || S.v === 'focus' || S.v === 'garden' ? 'home' : S.v === 'shared' || S.v === 'out' || S.v === 'sum' ? 'files' : S.v, h = new Date().getHours();
  document.documentElement.dataset.tone = S.tone === 'night' || S.tone === 'clock' && (h < 6 || h >= 18) ? 'night' : 'light'; $('#app').dataset.v = S.v;
  $$('#nav button').forEach(b => b.dataset.v === nav ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const nb = inbox().length; $('#nav .bdg').textContent = nb; $('#nav .bdg').hidden = !nb; $('.bell b').hidden = !nb;
  $('#title').textContent = S.v === 'home' ? hello() : TITLE[S.v]; $('#sub').textContent = S.v === 'home' ? (ME ? ME + ' ' : '') + 'ค่อยๆ จัดก็ได้' : SUB[S.v];
  tabs();
  const m = $('#main'); m.classList.toggle('picking', S.pick || S.sel.length > 0); document.documentElement.style.setProperty('--toph', $('#top').offsetHeight + 'px'); ticks.clear(); m.innerHTML = V[S.v](); placePet(); m.scrollTop = top ? 0 : y;
  bar(); shape(); wave(); focus.moved(); garden.moved(); news.moved(); if (play) play(); if (old) settle(old); calmNext = false;
}
/* เข้าออกโหมดเลือก: แถวเลื่อนหลบให้ช่องติ๊ก */
function picking(on) {
  const w = !wide.matches && S.mode === 'list' && $('#main').classList.contains('picking') !== on; S.pick = on; S.sel = []; render(); if (!w) return;
  $$('#main .list .it').slice(0, 60).forEach(e => { const o = e.querySelector('.open'), k = e.querySelector('.ck'); if (o) an(o, [{ transform: `translateX(${on ? -40 : 40}px)` }, { transform: 'none' }], 380, { easing: EASE }); if (on && k) an(k, [{ opacity: 0 }, { opacity: 1 }], 260, { easing: 'ease' }); });
}
const allOn = () => ticks.size > 0 && S.sel.length >= ticks.size && [...ticks].every(i => S.sel.includes(i));
function bar() {
  $('#main').classList.toggle('picking', S.pick || S.sel.length > 0); const was = $('#selbar').hidden;
  const hint = S.v === 'home' || S.v === 'inbox' ? S.sel.filter(placed).length : 0; const sb = $('#selbar'); sb.hidden = !(S.sel.length || S.pick); $('#fab').hidden = !sb.hidden;
  if (!sb.hidden) sb.innerHTML = `<div class="row"><b class="grow">${S.sel.length ? 'เลือก ' + S.sel.length + ' รายการ' : 'แตะช่องหน้าไฟล์ที่ต้องการ'}</b>${ticks.size ? `<button class="btn q" data-act="selall">${allOn() ? 'ไม่เลือกเลย' : 'เลือกทั้งหมด'}</button>` : ''}<button class="icb" data-act="unsel" aria-label="เลิกเลือก">${ic('x')}</button></div><div class="acts">${(S.v === 'archive' ? [['restore','back','กู้คืน']] : [...(hint ? [['asgo','folder',hint < S.sel.length ? `ย้ายตามที่แนะนำ ${hint}` : 'ย้ายตามที่แนะนำ']] : []),['move','move',hint ? 'ย้ายไปที่อื่น' : 'ย้าย'],['tag','tag','ใส่หมวด'],['star','star','ติดดาว'],['share','share','แชร์'],['link','linkto','ทางลัด'],inSet() ? ['setout','x','เอาออก'] : ['set','stack','ชุดงาน'],...(S.sel.length && S.sel.every(i => by(i).t === 'folder') ? [['fold','palette','ไอคอน สี']] : []),['down','down','ดาวน์โหลด'],['arch','archive','เก็บเข้าคลัง'],['del','trash','ลบ'],...(S.v === 'clean' ? [['rotkeep','check','ยังใช้อยู่'],['pickle','jar','ดองไว้']] : [])]).map(b => `<button data-act="bulk" data-do="${b[0]}"${S.sel.length ? '' : ' disabled'}>${ic(b[1])}${b[2]}</button>`).join('')}</div>`;
  document.documentElement.style.setProperty('--selh', sb.hidden ? '0px' : sb.offsetHeight + 8 + 'px'); // ข้อความแจ้งขึ้นไปอยู่เหนือแถบ ไม่บังปุ่ม
  if (was && !sb.hidden) an(sb, [{ transform: 'translateY(80px)' }, { transform: 'none' }]);
}
/* แคปซูลหลังเมนูที่เลือก เลื่อนตามด้วยสปริง */
function shape() { const b = $('#nav [aria-current]'), p = $('#pill').style; if (!b) return; p.setProperty('--px', b.offsetLeft + 'px'); p.setProperty('--py', b.offsetTop + 'px'); p.setProperty('--pw', b.offsetWidth + 'px'); document.documentElement.style.setProperty('--toph', $('#top').offsetHeight + 'px'); Move.capsule(); }
function wave() {
  const el = $('#wave'); if (!el) return; const w = el.clientWidth, h = el.clientHeight; if (!w) return;
  const c = Array(14).fill(0); live().forEach(n => { const d = days(n.at); if (n.t !== 'folder' && d >= 0 && d < 14) c[13 - d]++; });
  const mx = Math.max(...c, 1), X = i => 24 + i * (w - 48) / 13, Y = v => h - 34 - v / mx * (h - 84);
  let p = `M0 ${Y(c[0])} L${X(0)} ${Y(c[0])}`; for (let i = 1; i < 14; i++) { const m = (X(i - 1) + X(i)) / 2; p += ` C${m} ${Y(c[i - 1])} ${m} ${Y(c[i])} ${X(i)} ${Y(c[i])}`; } p += ` L${w} ${Y(c[13])}`;
  const pk = c.indexOf(mx), x = X(pk), bx = Math.min(Math.max(x, 28), w - 28), lab = d => new Date(Date.now() - d * 864e5).toLocaleDateString('th-TH', { day:'numeric', month:'short' });
  el.innerHTML = `<svg role="img" aria-label="จำนวนไฟล์ที่เพิ่มหรือแก้ต่อวัน สูงสุด ${mx} ไฟล์"><defs><linearGradient id="wg" x2="0" y2="1"><stop stop-color="var(--fill)" stop-opacity=".45"/><stop offset="1" stop-color="var(--fill)" stop-opacity=".06"/></linearGradient></defs><path d="${p} V${h} H0 Z" fill="url(#wg)"/><path d="${p}" fill="none" stroke="var(--fill)" stroke-width="3.5" stroke-linecap="round"/><circle cx="${x}" cy="${Y(mx)}" r="6" fill="#fff" stroke="var(--fill)" stroke-width="3"/><text x="${bx}" y="${Y(mx) - 14}" text-anchor="middle" fill="var(--acc)" font-size="15" font-weight="500">${mx} ไฟล์</text><g fill="var(--mute)" font-size="13"><text x="20" y="${h - 10}">${lab(13)}</text><text x="${w - 20}" y="${h - 10}" text-anchor="end">วันนี้</text></g></svg>`;
}

/* ---------- กล่อง ---------- */
const D = () => $('#dlg'); let ctx = {}; const CZ = { t: 'color', nav: 'home', cat: '' };
const catUsed = id => { const c = cfg.data; return Object.values(c.fileCat).includes(id) || Object.values(c.main).includes(id) || c.rules.some(r => r.cat === id); };
/* แก้หน้าตาโฟลเดอร์ในไฟล์ค่าของแอป  o = null คือล้างที่เลือกไว้ */
const foldEdit = o => { const ids = ctx.ids; if (READONLY || !cfg.data) return toast('ยังบันทึกไม่ได้ เพราะ' + READONLY); cfg.update(c => { const f = c.folders ||= {}; ids.forEach(i => { if (o) f[i] = { ...f[i], ...o }; else delete f[i]; }); }); render(); B.fold(ids); };
const catEdit = fn => { const id = CZ.cat, o = CATS.find(x => x.id === id); if (!o) return; cfg.update(c => { let x = c.cats.find(x => x.id === id); if (!x) { c.cats.push(x = { id: o.id, n: o.n, ic: o.ic, c: o.c }); } fn(x); }); rebuild(); render(); };
function dlg(h, body, foot = '', cls = '', form = '') {
  const d = D(), live = d.open && !closing, hop = live && wide.matches && (d.className === 'side') !== (cls === 'side'), key = h + (/data-p="[^"]*"/.exec(body) || [''])[0], swap = live && d.dataset.k !== key; d.dataset.k = key; if (!d.open) box.reset();
  const set = () => { d.className = cls; d.innerHTML = `<i class="grab"></i><div class="dh"><h2 id="dt" tabindex="-1" autofocus>${h}</h2><button class="icb" data-act="close" aria-label="ปิด">${ic('x')}</button></div>` + (form ? `<form data-form="${form}" style="display:contents">` : '') + `<div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : ''}` + (form ? '</form>' : ''); };
  if (hop) { box.reset(); set(); an(d, [{ transform: cls === 'side' ? 'translateX(60px)' : 'scale(.95)', opacity: 0 }, { transform: 'none', opacity: 1 }], 380, { easing: EASE }); } else if (swap) box.swap(set); else set();
  d.style.transform = ''; closing && closing.cancel(); closing = null; const pc = wide.matches, side = cls === 'side' && pc;
  const fresh = !d.open, pd = $('#petdress'); if (pd && fresh) { pd.classList.add('wait'); setTimeout(async () => { if (!pd.isConnected || closing) return; await placePet(); pd.classList.remove('wait'); const cv = pd.querySelector('canvas'); if (cv) an(cv, [{ opacity: 0 }, { opacity: 1 }], 260, { easing: 'ease-out' }); }, calm.matches ? 0 : 420); } else setTimeout(placePet);
  if (fresh) { Sfx.play('open'); d.showModal(); an(d, [{ transform: side ? 'translateX(110%)' : pc ? 'scale(.94)' : 'translateY(100%)', opacity: pc && !side || calm.matches ? 0 : 1 }, { transform: 'none', opacity: 1 }], pc && !side ? 320 : 480, { easing: EASE }); } const f = d.querySelector('[data-focus]'); if (f) { f.focus(); if (f.value) f.setSelectionRange(0, f.value.replace(/\.\w{2,4}$/, '').length); }
}
let closing = null; const box = Move.sheet(D(), () => !!closing);
const nameSet = o => { if (READONLY || !cfg.data) return; cfg.update(c => { c.names = DeskOutfit.names({ ...c.names, ...o }); }); rebuild(); render(); kin.renamed(); };
const shut = () => { const d = D(); if (!d.open || closing) return; Sfx.play('back'); const pc = wide.matches, side = d.className === 'side' && pc; d.classList.add('bye');
  const a = closing = an(d, [{ transform: d.style.transform || 'none', opacity: 1 }, { transform: side ? 'translateX(110%)' : pc ? 'scale(.96)' : 'translateY(100%)', opacity: pc && !side || calm.matches ? 0 : 1 }], pc && !side ? 200 : 280, { easing: 'cubic-bezier(.4,0,.7,.4)', fill: 'forwards' });
  a.finished.then(() => { d.close(); d.style.transform = ''; a.cancel(); closing = null; d.classList.remove('bye'); }, () => d.classList.remove('bye')); };
const cancel = '<button type="button" class="btn q" data-act="close">ยกเลิก</button>';
const ACT = [['rename','edit','เปลี่ยนชื่อ',1],['move','move','ย้าย',1],['tag','tag','ใส่หมวด',1],['fold','palette','ไอคอนและสี',0],['copy','copy','ทำสำเนา',0],['share','share','แชร์',1],['star','star','ติดดาว',0],['set','stack','ใส่ชุดงาน',0],['setout','x','เอาออกจากชุด',0],['pickle','jar','ดองไว้ ไม่ให้บูด',0],['arch','archive','เก็บเข้าคลัง',1],['del','trash','ลบ',1]];
/* ไปยังที่ที่ไฟล์อยู่ แล้วเลื่อนไปหาและไฮไลต์ให้  ไฟล์ลอยชั้นบนสุดอยู่ในหน้ารอจัด */
const homeOf = n => n.x && !n.p ? 'shared' : n.p || n.t === 'folder' || n.cat || askOf(n).keep ? 'files' : 'inbox';
const isHere = n => { const v = homeOf(n); return S.v === v && (v !== 'files' || (S.dir || 0) === (n.p || 0)); };
function whereIs(n) {
  if (!n) return; shut(); const v = homeOf(n), find = () => $$('#main .it[data-id]').find(e => e.dataset.id === n.id); if (v !== 'inbox') S.tab[v] = 'all'; else S.open = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [i, true]));
  go(v, { dir: v === 'files' ? n.p || 0 : 0, cat: null }); if (!find() && ticks.has(n.id)) { S.lim = 1e5; render(); } const e = find(); if (e) { e.scrollIntoView({ block: 'center' }); e.classList.add('here'); }
}
const acts = n => { const w = why(n); return `<div class="acts2">${n.ia || isHere(n) ? '' : `<button data-act="where">${ic('folder')}ไปที่โฟลเดอร์</button>`}${down.buttons(more.real(n))}${more.canSend() ? `<button data-act="do" data-do="send">${ic('share')}ส่งไป LINE หรือแอปอื่น</button>` : ''}${ACT.filter(a => !(a[0] === 'pickle' && (n.own !== 'me' || n.lk || n.t === 'link')) && !(a[0] === 'setout' && !inSet()) && !(a[0] === 'copy' && /folder|link/.test(n.t)) && !(a[0] === 'share' && n.t === 'link') && !(a[0] === 'fold' && n.t !== 'folder') && !(a[0] === 'tag' && n.p)).map(a => `<button data-act="do" data-do="${a[0]}"${(a[0] === 'tag' ? READONLY || n.lk : a[0] === 'share' ? whyShare(n) : a[3] ? w : READONLY) ? ' disabled' : ''}>${ic(a[1])}${a[0] === 'star' && n.star ? 'เอาดาวออก' : a[0] === 'pickle' && rot.isPickled(n) ? 'เลิกดอง' : a[2]}</button>`).join('')}</div>${w ? `<p class="note" style="margin:0">ย้ายหรือเปลี่ยนชื่อไม่ได้ เพราะ${esc(w)}${isSys(n) && !whyShare(n) ? ' แต่ยังแชร์และแก้สิทธิ์ได้' : ''}</p>` : ''}${more.acts(n)}`; };
const PV = n => n.t === 'sheet' ? `<div class="pg tb">${'<i></i>'.repeat(24)}</div>` : /image|video|zip/.test(n.t) ? `<div class="mid">${ic(TY[n.t][1])}</div>` : `<div class="pg"><i></i><i></i><i></i><i style="width:80%"></i><i></i><i style="width:55%"></i></div>`;
const B = {
  file(n) { ctx = { id: n.id }; dlg(esc(n.n), `<div class="pv" style="--c:${TY[n.t][2]}">${PV(n)}</div><div class="row wrap"><button class="btn grow" data-act="view">เปิดดู</button><button class="btn q" data-act="ext">${ic('ext')}เปิดใน Drive</button></div>${acts(n)}<dl class="kv"><dt>ชนิด</dt><dd>${TY[n.t][0]}</dd><dt>อยู่ที่</dt><dd>${esc(path(n))}</dd><dt>หมวด</dt><dd>${catOf(n) ? catOf(n).n : 'ยังไม่มี'}</dd><dt>แก้ล่าสุด</dt><dd>${when(n.at)}</dd><dt>ขนาด</dt><dd>${size(n.mb)}</dd><dt>เจ้าของ</dt><dd>${n.own === 'me' ? 'ฉัน' : esc(n.own)}</dd></dl>`, '', 'side'); if (n.t === 'image' && n.mb < 15) peek(n); },
  del(ids) { ctx.ids = ids; let inn = 0, not = 0; ids.forEach(i => { const st = [i]; while (st.length) kids(st.pop()).forEach(n => { inn++; if (n.own !== 'me') not++; if (n.t === 'folder') st.push(n.id); }); });
    dlg('ลบ ' + esc(many(ids)), `${inn ? `<p class="note"><b>ข้างในมี ${inn.toLocaleString('th-TH')} รายการ</b> จะถูกลบไปด้วยทั้งหมด${not ? ` ในนี้มีของคนอื่น ${not} รายการ` : ''}</p>` : ''}<p>ของจะไปอยู่ในถังขยะ Drive กู้คืนได้ภายใน 30 วัน หลังจากนั้น Google ลบถาวร</p>`, cancel + `<button class="btn red" data-act="delok">${ic('trash')}ลบ</button>`); },
  skip(k, ids, bad, no = why) { ctx = { k, ids }; dlg(`มี ${bad.length} รายการที่ทำไม่ได้`, `<p>อีก ${ids.length} รายการทำได้ตามปกติ</p>${bad.slice(0, 30).map(i => { const n = by(i); return `<p class="note" style="margin:0"><b>${esc(n ? n.n : 'ไม่พบรายการนี้แล้ว')}</b>${n ? '<br>' + esc(no(n)) : ''}</p>`; }).join('')}${bad.length > 30 ? `<p class="mute">และอีก ${bad.length - 30} รายการ</p>` : ''}`, cancel + `<button class="btn" data-act="skipbad">ข้ามแล้วทำต่อ</button>`); },
  failed(label, r) { dlg(label + 'ไม่ครบ', `<p>สำเร็จ ${r.done.length} รายการ ไม่สำเร็จ ${r.failed.length} รายการ</p>${r.failed.slice(0, 50).map(x => `<p class="note" style="margin:0"><b>${esc(x.name)}</b><br>${esc(x.error)}</p>`).join('')}${r.failed.length > 50 ? `<p class="mute">และอีก ${r.failed.length - 50} รายการ</p>` : ''}`, r.retry ? cancel + '<button class="btn" data-act="reup">' + (r.word || 'ส่ง') + 'ที่เหลืออีกครั้ง</button>' : ''); },
  menu(n) { ctx.id = n.id; dlg(esc(n.n), acts(n)); },
  rename(n) { ctx.id = n.id; const r = NAMING(n); dlg('เปลี่ยนชื่อ', `<label>ชื่อใหม่<input class="in" id="fname" data-focus autocomplete="off" value="${esc(n.n)}"></label><p class="sm mute" id="hint">${r ? 'โฟลเดอร์นี้ใช้ชื่อแบบ ' + esc(r[1]) : 'โฟลเดอร์นี้ไม่มีรูปแบบชื่อกำหนดไว้'}</p><p class="err" id="err" role="alert"></p>`, cancel + '<button class="btn">เปลี่ยนชื่อ</button>', '', 'rename'); },
  tag(ids) { ctx.ids = ids; dlg('ใส่หมวด', `<p class="mute">ไฟล์อยู่ที่เดิมใน Google Drive เปลี่ยนเฉพาะที่แสดงในแอป</p><div>${CATS.filter(c => c.id !== 'sys').map(c => `<button class="opt" data-act="settag" data-cat="${c.id}"><span class="fi" style="--c:${c.c}">${ic(c.ic)}</span>${c.n}</button>`).join('')}</div>`); },
  /* เริ่มที่โฟลเดอร์ของไฟล์ ถ้ามาจากหลายที่ หรือวางของในนั้นไม่ได้ เริ่มที่ชั้นบนสุด */
  move(ids, link) { const p = by(ids[0]).p, d = by(p), at = d && !d.lk && !d.x && !d.ia && ids.every(i => by(i).p === p) ? p : 0; ctx = { ids, at, from: at, f: '', link }; dlg(link ? 'วางทางลัดไว้ที่ไหน' : 'ย้ายไปที่ไหน', `<input class="in" id="ffind" placeholder="ค้นหาโฟลเดอร์" aria-label="ค้นหาโฟลเดอร์" autocomplete="off"><div id="pk"></div>`, cancel + '<button class="btn" data-act="mvok" id="mvok"></button>'); pk(); },
  new() { const l = S.v === 'files' && by(S.dir); dlg('เพิ่มใน ' + (l ? esc(l.n) : 'ชั้นบนสุด'), (READONLY ? `<p>เพิ่มของไม่ได้ เพราะ${READONLY}</p>` : l && l.lk ? '<p>โฟลเดอร์นี้ล็อกไว้ เพิ่มของไม่ได้ เปิดโฟลเดอร์อื่นก่อน</p>' : `<div class="acts2"><button data-act="upload">${ic('up')}อัปโหลดไฟล์</button>${'webkitdirectory' in HTMLInputElement.prototype ? `<button data-act="updir">${ic('folder')}อัปโหลดโฟลเดอร์</button>` : ''}${['folder','doc','sheet','slide','form'].map(t => `<button data-act="mk" data-t="${t}">${ic(TY[t][1])}${t === 'folder' ? 'สร้างโฟลเดอร์' : TY[t][0]}</button>`).join('')}</div>`) + `<h3 class="moreh">เก็บไฟล์จากลิงก์ Drive</h3><div class="acts2"><button data-act="grab">${ic('url')}วางลิงก์</button><button data-act="lkscan">${ic('qr')}สแกน QR</button></div>`); },
  updir(t) { if (!t.files.length && !t.dirs.length) return dlg('อัปโหลดโฟลเดอร์', '<p>โฟลเดอร์นี้ว่าง ไม่มีไฟล์ให้อัปโหลด</p>'); const l = S.v === 'files' && by(S.dir), mb = t.files.reduce((a, x) => a + x.f.size, 0) / 1e6, Q = ACC && ACC.storageQuota || {}, over = Q.limit && mb * 1e6 > Q.limit - Q.usage, many = t.files.length > MAXUP; ctx = { tree: t }; const tops = t.dirs.filter(d => !d.includes('/'));
    dlg('อัปโหลดโฟลเดอร์', `<p><b>${esc(tops.join(', '))}</b></p><dl class="kv"><dt>ไฟล์</dt><dd>${t.files.length.toLocaleString('th-TH')} ไฟล์</dd><dt>โฟลเดอร์</dt><dd>${t.dirs.length.toLocaleString('th-TH')} โฟลเดอร์</dd><dt>ขนาดรวม</dt><dd>${size(mb) || '0 KB'}</dd><dt>ไปไว้ที่</dt><dd>${l ? esc(l.n) : 'ชั้นบนสุด'}</dd></dl>${t.skip ? `<p class="mute sm">ข้ามไฟล์ของระบบเครื่อง ${t.skip} ไฟล์ เช่น .DS_Store</p>` : ''}${over ? '<p class="err">พื้นที่ Drive เหลือไม่พอสำหรับโฟลเดอร์นี้</p>' : many ? `<p class="err">ส่งได้ครั้งละไม่เกิน ${MAXUP.toLocaleString('th-TH')} ไฟล์ เลือกโฟลเดอร์ที่เล็กกว่านี้</p>` : '<p class="mute sm">เปิดหน้านี้ค้างไว้จนส่งเสร็จ</p>'}`, cancel + `<button class="btn" data-act="upgo"${over || many ? ' disabled' : ''}>อัปโหลด</button>`); },
  gnew(k) { const g = DeskSort.groups(DB, cfg.data).find(x => x.key === k); if (!g) return render(); ctx.pic = k === 'pic';
    dlg('สร้างโฟลเดอร์แล้วย้าย', `<label>ชื่อโฟลเดอร์<input class="in" id="fname" data-focus autocomplete="off" value="${esc(g.name)}"></label><p class="mute sm">สร้างที่ชั้นบนสุดของ Drive แล้วย้ายไฟล์ที่เลือกไว้เข้าไป</p>${g.ids.map(by).map(n => `<label class="opt"><input type="checkbox" name="gf" value="${n.id}" checked>${badge(n)}<span class="grow">${esc(n.n)}</span></label>`).join('')}<p class="err" id="err" role="alert"></p>`, cancel + '<button class="btn">สร้างแล้วย้าย</button>', '', 'gnew'); },
  mk(t) { ctx.t = t; dlg('สร้าง ' + TY[t][0], `<label>ชื่อ<input class="in" id="fname" data-focus autocomplete="off"></label><p class="err" id="err" role="alert"></p>`, cancel + '<button class="btn">สร้าง</button>', '', 'mk'); },
  dress(t = slot) {
    slot = t; const pr = (a, b) => ` aria-pressed="${a === b}"`, c = CLO.find(x => x.key === t), ck = c && c.color, bare = c && c.items.length && worn(t) === 'none';
    const tabs = [...(FITS.length ? [['set', 'ชุดสำเร็จ']] : []), ...CLO.map(x => [x.key, x.name])], tog = (k, n) => `<button class="tog" role="switch" aria-checked="${!!worn(k)}" data-act="wear" data-k="${k}">${n}<i></i></button>`;
    const body = (t === 'bottom' && fullOn() ? '<p class="mute sm">ใส่ชุดกระโปรงอยู่ เลือกท่อนล่างแล้วเสื้อจะเปลี่ยนเป็นเสื้อยืด</p>' : '') + (t === 'set' ? `<div class="pieces fits">${FITS.map(s => `<button data-act="wearset" data-k="set" data-c="${esc(s.id)}" aria-pressed="${inFit(s)}"><img src="thumbs/set-${esc(s.id)}.webp" alt=""><span>${esc(s.name)}</span></button>`).join('')}</div>${wearOld ? `<button class="btn q" data-act="wearback">${ic('back')}กลับไปชุดก่อนหน้า</button>` : ''}`
      : (c && c.items.length ? `<div class="pieces">${c.items.map(i => `<button data-act="wear" data-k="${c.key}" data-c="${esc(i.id)}"${pr(t === 'bottom' && fullOn() ? '' : worn(c.key), i.id)}>${i.id === 'none' ? '' : `<img src="thumbs/${esc(c.key)}-${esc(i.id)}.webp" alt="">`}<span>${esc(i.name)}</span></button>`).join('')}</div>` : '')
      + (ck && COL[ck] && !bare ? `<div class="dots"><b>สี</b><div>${COL[ck].map((x, i) => `<button class="dot2" style="--c:${x}" data-act="wear" data-k="${ck}" data-c="${x}" aria-label="สีที่ ${i + 1}"${pr(worn(ck), x)}></button>`).join('')}</div></div>` : '') + (t === 'top' && hooded() ? tog('hood', 'ใส่ฮู้ด') : '') + (t === 'hat' ? tog('headphones', 'หูฟัง') : ''));
    if (fitOn() && $('#dress')) { $('#dress').innerHTML = body; $$('.slots .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); return; }
    fitBox('fit', 'แต่งตัว' + PN.chibi, `<div class="slots">${tabs.map(x => `<button class="chip" data-act="slot" data-t="${x[0]}"${pr(t, x[0])}>${esc(x[1])}</button>`).join('')}</div><div id="dress" class="czp">${body}</div><div class="row wrap"><button class="btn q" data-act="wearany">${ic('dice')}สุ่มชุด</button><button class="btn q" data-act="wearno">ชุดเดิม</button></div>`); },
  /* ตัวละคร: ผิว ตา ผม แยกจากเสื้อผ้า ร่างเดียวใส่ได้ทุกชุด ไม่แบ่งชายหญิง */
  body() {
    const row = (k, n) => `<div class="dots tall"><h3>${n}</h3><div>${(COL[k] || []).map((x, i) => `<button class="dot2" style="--c:${x}" data-act="wear" data-k="${k}" data-c="${x}" aria-label="${n}ที่ ${i + 1}" aria-pressed="${worn(k) === x}"></button>`).join('')}<label class="dot2 any" style="--c:${worn(k)}"${(COL[k] || []).includes(worn(k)) ? '' : ' data-on'}><input type="color" data-tint="${k}" value="${worn(k)}" aria-label="เลือก${n}เอง">${ic('plus')}</label></div></div>`, tog = (k, n) => `<button class="tog" role="switch" aria-checked="${worn(k) !== false}" data-act="wear" data-k="${k}">${n}<i></i></button>`;
    const html = `<h3>ทรงผม</h3><div class="pieces">${CUTS.map(h => `<button data-act="wear" data-k="style" data-c="${h.id}" aria-pressed="${worn('style') === h.id}"><img src="thumbs/style-${h.id}.webp" alt=""><span>${esc(h.name)}</span></button>`).join('')}</div>${row('hair', 'สีผม')}${row('skin', 'สีผิว')}${row('eyes', 'สีตา')}<div>${tog('lash', 'ขนตา')}${tog('cheeks', 'แก้มแดง')}</div>`;
    if (fitOn() && $('#bodyp')) { $('#bodyp').innerHTML = html; return; }
    fitBox('body', 'ตัวละคร', `<div id="bodyp" class="czp">${html}</div><div class="row wrap"><button class="btn q" data-act="bodyany">${ic('dice')}สุ่มหน้าตา</button><button class="btn q" data-act="bodyno">แบบเริ่มต้น</button></div><h3>ท่าทาง</h3><div class="chips">${ACTS.map(a => `<button class="chip" data-act="pose" data-p="${a[0]}">${a[1]}</button>`).join('')}</div><h3>ในห้อง</h3><div class="chips">${PLAY.map(a => `<button class="chip" data-act="play" data-p="${a[0]}">${esc(a[1])}</button>`).join('')}</div>`); },
  me() { const off = cfg.data && !READONLY ? '' : ' disabled';
    dlg('โปรไฟล์', `<div class="czp"><div class="mebig">${mf()}<div class="sws2">${DeskOutfit.BGS.map((x, i) => `<button class="dot2" style="--c:${x}" data-act="mebg" data-c="${x}" aria-label="สีพื้นรูปที่ ${i + 1}" aria-pressed="${PN.bg === x}"${off}></button>`).join('')}</div></div><p class="mute sm" style="text-align:center">รูปเปลี่ยนตามหน้าตาและชุดของ${esc(PN.chibi)}</p><div class="chips" style="justify-content:center"><button class="btn q" data-act="body"${pet ? '' : ' disabled'}>${ic('user')}ตัวละคร</button><button class="btn q" data-act="dress"${pet ? '' : ' disabled'}>${ic('shirt')}เสื้อผ้า</button></div><label>ให้เรียกคุณว่า<input class="in" id="mename" maxlength="24" autocomplete="off" value="${esc(ME)}"${off}></label><label>ชื่อตัวละคร<input class="in" data-pn="chibi" maxlength="24" autocomplete="off" placeholder="จิบิ" value="${PN.chibi === 'จิบิ' ? '' : esc(PN.chibi)}"${off}></label>${['cat', 'dog', 'bird'].filter(kin.have).map(k => { const w = kin.word(k); return `<label>ชื่อ${w}<input class="in" data-pn="${k}" maxlength="24" autocomplete="off" placeholder="${w}" value="${PN[k] === w ? '' : esc(PN[k])}"${off}></label>`; }).join('')}${off ? '<p class="note">แก้ชื่อไม่ได้ เพราะยังดูได้อย่างเดียว</p>' : ''}</div>`, '', 'side'); },
  room() { fitBox('room', 'จัดห้อง', decor.html()); },
  pets() { fitBox('pets', 'สัตว์เลี้ยง', kin.html()); },
  fold(ids) { const ns = ids.map(by).filter(n => n && n.t === 'folder'), n = ns[0]; if (!n) return; const y = $('#fold') ? $('#dlg .db').scrollTop : 0, o = foldOf(n), on = (a, b) => ` aria-pressed="${a === b}"`, cc = o.c || (catOf(n) || { c: TY.folder[2] }).c; ctx = { ids: ns.map(x => x.id), id: n.id };
    dlg('ไอคอนและสี', `<div id="fold" class="czp"><div class="row foldhd">${badge(n)}<div class="grow"><b>${ns.length > 1 ? ns.length + ' โฟลเดอร์' : esc(n.n)}</b><p class="mute sm">เปลี่ยนเฉพาะที่แสดงในแอป ชื่อและที่อยู่ใน Drive เหมือนเดิม</p></div></div><h3>สี</h3><div class="sws2">${Look.CCOL.map((x, i) => `<button class="dot2" style="--c:${x}" data-act="foldset" data-k="c" data-i="${x}"${on(o.c, x)} aria-label="สีที่ ${i + 1}"></button>`).join('')}<label class="dot2 any" style="--c:${cc}"${o.c && !Look.CCOL.includes(o.c) ? ' data-on' : ''}><input type="color" id="foldc" value="${cc}" aria-label="เลือกสีเอง">${ic('plus')}</label></div><h3>ไอคอน</h3><div class="icons" style="--c:${cc}">${Look.PICK.map(k => `<button data-act="foldset" data-k="ic" data-i="${k}"${on(o.ic || 'folder', k)} aria-label="ไอคอน ${k}">${ic(k)}</button>`).join('')}</div><button class="btn q" data-act="foldno"${o.c || o.ic ? '' : ' disabled'}>กลับไปใช้แบบของหมวด</button></div>`, '', 'side'); $('#dlg .db').scrollTop = y; },
  songs() { const row = t => `<button class="opt" data-act="song" data-t="${t.id}" aria-pressed="${Music.id === t.id}"><span class="fi" style="--c:var(--fill)">${Music.on && Music.id === t.id && !Music.busy ? EQ : ic('play')}</span><span class="grow">${t.n}</span></button>`;
    dlg('รายการเพลง', `<div id="songnow">${songNow()}</div><div class="seg fitseg songmode">${Music.MODES.map(m => `<button data-act="songmode" data-t="${m[0]}" aria-pressed="${Music.mode === m[0]}">${m[1]}</button>`).join('')}</div>${Music.GROUPS.map(g => `<h3>${g[1]}</h3><div class="songlist">${Music.TR.filter(t => t.g === g[0]).map(row).join('')}</div>`).join('')}<p class="mute sm">เสียงเปียโน: Salamander Grand Piano โดย Alexander Holm (CC BY 3.0)</p>`, '', 'side'); },
  custom(t = CZ.t) {
    CZ.t = t; const L = Look.now, on = (a, b) => ` aria-pressed="${a === b}"`, chips = (k, l) => `<div class="chips">${l.map(x => `<button class="chip" data-act="look" data-k="${k}" data-x="${x[0]}"${on(L[k], x[0])}>${x[1]}</button>`).join('')}</div>`;
    const icons = (act, cur, c = '') => `<div class="icons"${c ? ` style="--c:${c}"` : ''}>${Look.PICK.map(k => `<button data-act="${act}" data-i="${k}"${on(cur, k)} aria-label="ไอคอน ${k}">${ic(k)}</button>`).join('')}</div>`;
    const P = {
      color: () => `<h3>สีของแอป</h3><div class="sws">${Look.THEMES.map(([n, h, k]) => `<button class="sw${h === null ? ' blue' : ''}" style="--h:${h || 0};--k:${k}" data-act="hue" data-h="${h === null ? '' : h}" data-s="${k}" aria-pressed="${L.hue === h && (h === null || L.k === k)}"><i></i>${n}</button>`).join('')}</div><label>เลือกสีเอง<input type="range" id="hue" min="0" max="359" value="${L.hue === null ? 250 : L.hue}"></label>
        <h3>โทน</h3><div class="chips">${[['light','สว่าง'],['night','กลางคืน'],['clock','ตามเวลา']].map(x => `<button class="chip" data-act="tone" data-t="${x[0]}"${on(S.tone, x[0])}>${x[1]}</button>`).join('')}</div><h3>พื้นหลัง</h3>${chips('bg', Look.BGS)}<h3>การ์ด</h3>${chips('card', Look.CARDS)}`,
      icon: () => `<h3>ฟอนต์</h3><div class="faces">${Look.FONTS.map(x => `<button data-act="look" data-k="font" data-x="${x[0]}"${on(L.font, x[0])} style="font-family:'${x[2]}',var(--font)"><b>${x[1]}</b><span class="mute sm">สวัสดี 1234</span></button>`).join('')}</div><h3>เส้นไอคอน</h3>${chips('line', Look.LINES)}<h3>ไอคอนเมนู</h3><div class="nav5">${NAV.map(n => `<button data-act="cznav" data-n="${n[0]}"${on(CZ.nav, n[0])}>${ic(L.nav[n[0]] || n[1])}${n[2]}</button>`).join('')}</div>${icons('navicon', L.nav[CZ.nav] || NAV.find(n => n[0] === CZ.nav)[1])}`,
      home: () => `<label>ข้อความในห้อง<input class="in" id="say" maxlength="40" value="${esc(L.say)}" placeholder="เว้นว่างไว้เพื่อซ่อน"></label><h3>แสดงบนหน้าแรก</h3><div>${Look.HOME.map(x => `<button class="tog" role="switch" aria-checked="${!L.hide.includes(x[0])}" data-act="homesec" data-x="${x[0]}">${x[1]}<i></i></button>`).join('')}</div>`,
      cat: () => { const c = CATS.find(x => x.id === CZ.cat); if (READONLY || !cfg.data) return '<p class="note">แก้หมวดไม่ได้ เพราะยังดูได้อย่างเดียว</p>';
        if (!c) return `<p class="mute sm">แตะหมวดเพื่อเปลี่ยนชื่อ สี และไอคอน ไฟล์ใน Drive ไม่เปลี่ยน</p><div>${CATS.map(x => `<button class="opt" data-act="czcat" data-cat="${x.id}"><span class="fi" style="--c:${x.c}">${ic(x.ic)}</span><span class="grow">${x.n}</span>${ic('right')}</button>`).join('')}</div><button class="btn q" data-act="catnew">${ic('plus')}เพิ่มหมวด</button>`;
        return `<button class="row" data-act="czcat" data-cat="" style="min-height:44px;color:var(--acc);font-weight:500">${ic('back')}ทุกหมวด</button><div class="row"><span class="fi" style="--c:${c.c}">${ic(c.ic)}</span><label class="grow"><input class="in" id="catname" maxlength="40" value="${c.n}" aria-label="ชื่อหมวด"></label></div><h3>สี</h3><div class="sws2">${Look.CCOL.map((x, i) => `<button class="dot2" style="--c:${x}" data-act="catset" data-k="c" data-i="${x}"${on(c.c, x)} aria-label="สีที่ ${i + 1}"></button>`).join('')}</div><h3>ไอคอน</h3>${icons('caticon', c.ic, c.c)}${/^(sys|unsure)$/.test(c.id) ? '' : `<button class="btn q" data-act="catdel"${catUsed(c.id) ? ' disabled' : ''}>ลบหมวดนี้</button>${catUsed(c.id) ? '<p class="mute sm">ลบได้เมื่อไม่มีของอยู่ในหมวดนี้แล้ว</p>' : ''}`}`; } };
    const d = D(), y = d.open && $('#cz') && $('#cz').dataset.p === t + CZ.cat ? $('#dlg .db').scrollTop : 0;
    dlg('ปรับแต่ง', `<div id="cz" data-p="${t + CZ.cat}"><div class="seg">${[['color','สี'],['icon','ไอคอน'],['home','หน้าแรก'],['cat','หมวด']].map(x => `<button data-act="cztab" data-t="${x[0]}"${on(t, x[0])}>${x[1]}</button>`).join('')}</div><div class="czp">${P[t]()}${t === 'cat' ? '' : '<button class="btn q" data-act="lookreset">กลับเป็นค่าเริ่มต้น</button>'}</div></div>`, '', 'side'); $('#dlg .db').scrollTop = y;
  },
  set() { dlg('ตั้งค่า', `<button class="mecard" data-act="me">${mf()}<span class="grow"><b class="ell">${esc(ME || 'โปรไฟล์')}</b><span class="mute sm">ชื่อเรียก รูปโปรไฟล์ และชื่อตัวละคร</span></span>${ic('right')}</button><button class="opt" data-act="custom"><span class="fi" style="--c:var(--fill)">${ic('palette')}</span><span class="grow">ปรับแต่งแอป<br><span class="mute sm">สี ฟอนต์ ไอคอน หมวด และหน้าแรก</span></span>${ic('right')}</button><button class="opt" data-act="body"${pet ? '' : ' disabled'}><span class="fi" style="--c:var(--fill)">${ic('user')}</span><span class="grow">ตัวละคร<br><span class="mute sm">สีผิว สีตา ทรงผม และท่าทาง</span></span>${ic('right')}</button><button class="opt" data-act="dress"${pet ? '' : ' disabled'}><span class="fi" style="--c:var(--fill)">${ic('shirt')}</span><span class="grow">เสื้อผ้า</span>${ic('right')}</button><button class="opt" data-act="room"${pet ? '' : ' disabled'}><span class="fi" style="--c:var(--fill)">${ic('home')}</span><span class="grow">จัดห้องของ${esc(PN.chibi)}</span>${ic('right')}</button><button class="opt" data-act="pets"${pet ? '' : ' disabled'}><span class="fi" style="--c:var(--fill)">${ic('paw')}</span><span class="grow">สัตว์เลี้ยง<br><span class="mute sm">แมว หมา นก สายพันธุ์ และชื่อ</span></span>${ic('right')}</button>${Push.row()}<h3>เสียง</h3><button class="tog" role="switch" aria-checked="${Sfx.on}" data-act="sfx">เสียงเอฟเฟกต์<i></i></button><div class="chips" id="sfxset" role="group" aria-label="ชุดเสียง"${Sfx.on ? '' : ' hidden'}>${Sfx.SETS.map(s => `<button class="chip" data-act="sfxset" data-t="${s[0]}" aria-pressed="${Sfx.set === s[0]}">${s[1]}</button>`).join('')}</div><p class="mute sm">รวมเสียงเปิดตัวและเสียงครบรอบโฟกัส ไม่รวมเพลง จำไว้ในเครื่องนี้</p><h3>ของใหม่รอย้าย</h3><button class="tog" role="switch" aria-checked="${!!cfg.data && cfg.data.autoMove !== false}" data-act="automove"${READONLY ? ' disabled' : ''}>ครบ 7 วันแล้วย้ายให้เอง<i></i></button><p class="mute sm">ย้ายเฉพาะไฟล์ใหม่ที่แอปมั่นใจว่าควรอยู่โฟลเดอร์ไหน และย้ายตอนเปิดแอปเท่านั้น</p>${rot.settings()}${news.settings()}<h3>บัญชี</h3><p>${esc(ACC ? ACC.user.emailAddress : '')}</p><div class="chips"><button class="btn q" data-act="resync">โหลดรายการใหม่ทั้งหมด</button><button class="btn q" data-act="logout">ออกจากระบบ</button></div><p class="mute sm">ออกจากระบบแล้ว รายการไฟล์ที่จำไว้ในเครื่องนี้จะถูกล้าง</p>${Auth.keep.on ? `<h3>การล็อกอิน</h3><p>เครื่องนี้จำการล็อกอินถึง ${new Date(Auth.keep.until).toLocaleDateString('th-TH', { day: 'numeric', month: 'long' })}</p><div class="chips"><button class="btn q" data-act="outall">ออกจากระบบทุกเครื่อง</button></div>` : ''}`); }
};
function pk() {
  const at = by(ctx.at), q = ctx.f.trim().toLowerCase(), a = q ? live().filter(n => n.t === 'folder' && n.n.toLowerCase().includes(q)) : kids(ctx.at).filter(n => n.t === 'folder'), off = ctx.busy ? ' disabled' : '', last = movedTo().map(by).filter(n => n && n.t === 'folder' && !n.lk && !n.x && !n.ia && n.id !== ctx.at && !chain(n).some(x => ctx.ids.includes(x.id))).slice(0, 3);
  $('#pk').innerHTML = (q ? '' : `<nav class="crumb"><button data-act="pk" data-to="">ชั้นบนสุด</button>${at ? chain(at).map(x => ic('right') + `<button data-act="pk" data-to="${x.id}">${esc(x.n)}</button>`).join('') : ''}</nav>` + (ctx.mk ? `<form class="pknew" data-form="pknew"><label>ชื่อโฟลเดอร์ใหม่ใน ${at ? esc(at.n) : 'ชั้นบนสุด'}<input class="in" id="pkname" autocomplete="off" value="${esc(ctx.nm || '')}"${off}></label><p class="err" id="err" role="alert"></p><div class="row"><button type="button" class="btn q grow" data-act="pkno"${off}>ไม่สร้าง</button><button class="btn grow"${off}>${ctx.busy ? '<i class="spin"></i>กำลังสร้าง' : 'สร้างโฟลเดอร์'}</button></div></form>`
      : `<button class="opt mk" data-act="pknew"><span class="fi" style="--c:var(--fill)">${ic('plus')}</span><span class="grow">สร้างโฟลเดอร์ใหม่ที่นี่</span></button>`))
    + (!q && !ctx.mk && ctx.at === ctx.from && last.length ? `<div class="pkrec"><span class="mute sm">เพิ่งย้ายไป</span>${last.map(n => `<button class="chip" data-act="pk" data-to="${n.id}">${ic('folder')}<span class="ell">${esc(n.n)}</span></button>`).join('')}</div>` : '')
    + (a.slice(0, 200).map(n => { const l = n.lk || !ctx.link && ctx.ids.includes(n.id); return `<button class="opt" data-act="pk" data-to="${n.id}"${l ? ' disabled' : ''}>${badge(n)}<span class="grow">${esc(n.n)}${q ? `<br><span class="mute sm">${esc(path(n))}</span>` : ''}</span>${ic(l ? 'lock' : 'right')}</button>`; }).join('') || `<p class="mute">${q ? 'ไม่พบโฟลเดอร์ชื่อนี้' : 'ไม่มีโฟลเดอร์ย่อย ' + (ctx.link ? 'วางที่นี่ได้เลย' : 'ย้ายมาที่นี่ได้เลย')}</p>`) + (a.length > 200 ? `<p class="mute">แสดง 200 จาก ${a.length} โฟลเดอร์ พิมพ์ชื่อเพื่อค้นหา</p>` : '');
  const same = !ctx.link && ctx.ids.every(i => by(i).p === ctx.at); $('#mvok').textContent = same ? 'อยู่ที่นี่อยู่แล้ว' : (ctx.pick ? 'เก็บไว้ที่ ' : ctx.link ? 'วางทางลัดที่ ' : 'ย้ายมาที่ ') + (at ? (at.n.length > 22 ? at.n.slice(0, 22) + '…' : at.n) : 'ชั้นบนสุด'); $('#mvok').disabled = same || !!ctx.busy;
}
/* สร้างโฟลเดอร์จากกล่องเลือกปลายทาง แล้วเข้าไปรอในโฟลเดอร์นั้น ยังไม่ย้ายจนกว่าผู้ใช้จะกด  กล่องบังข้อความด้านล่างอยู่ จึงบอกผิดพลาดในกล่อง */
async function pkMake() {
  const me = ctx, v = DriveKit.clean($('#pkname').value), at = me.at, say = m => { const e = $('#err'); if (e) e.textContent = m; }, here = () => ctx === me && D().open && !closing; if (me.busy) return;
  if (!v) return say('ใส่ชื่อก่อน'); if (kids(at).some(n => n.t === 'folder' && n.n === v)) return say('มีโฟลเดอร์ชื่อนี้อยู่แล้วในที่นี้ ใช้ชื่ออื่น หรือเลือกอันเดิมจากรายการ'); if (working) return say('กำลังทำรายการก่อนหน้าอยู่ รอสักครู่');
  working = me.busy = true; me.nm = v; pk(); let bad = null;
  try { const f = Auth.fresh(), made = await loading(f.then(() => ops.make(v, DriveKit.FOLDER, real(at)))); idx.put(made); idx.save(); note(`สร้างโฟลเดอร์ “${v}”`, d => { if (!at) d.ask[made.id] = { keep: 1 }; }); rebuild(); render(); Object.assign(me, { at: made.id, mk: 0, nm: '' }); Sfx.play('done'); }
  catch (e) { bad = e; console.warn(e); Sfx.play('error'); if (e.status === 401) { Auth.drop(); need(); } } finally { working = me.busy = false; }
  if (bad && bad.status === 0) await sync(); if (here()) { pk(); if (bad) say('ยังสร้างไม่ได้: ' + bad.message); else $('#dlg .db').scrollTop = 0; } else if (bad) toast('ยังสร้างโฟลเดอร์ไม่ได้: ' + bad.message); else toast(`สร้างโฟลเดอร์ “${v}” แล้ว`);
}
const redress = () => { const m = $('#petdress').dataset.m; if (m === 'fit') B.dress(); if (m === 'body') B.body(); };
function saveWear() { outfit.put(wear); if (fitOn()) redress(); dressUp(); }
/* กดชิ้นไหน ชิ้นนั้นขึ้นว่ากำลังใส่ทันที แล้วค่อยเปลี่ยนชุดจริง กดรัวๆ ใส่เฉพาะชุดล่าสุด */
let fit1 = 0; async function dressUp() { const me = ++fit1, box = $('#petdress'), k = tapped && $(`#petdress~#fitp [data-k="${tapped.k}"][data-c="${tapped.c}"]`); if (box) box.classList.add('work'); if (k) k.classList.add('busy');
  await painted(); if (me !== fit1) return; try { await petWear(); } catch (e) { fail(e, 'เปลี่ยนชุดไม่สำเร็จ: '); } if (me !== fit1) return; tapped = null; if (box) box.classList.remove('work'); face.take(); $$('#fitp :is(#dress,#bodyp) .busy').forEach(e => { e.classList.remove('busy'); an(e, [{ transform: 'scale(.92)' }, { transform: 'none' }], 480); }); }
let tapped = null;
/* แต่งตัวกับจัดห้องใช้กล่องเดียวกัน สลับหน้าแล้วจิบิอยู่ในผืนวาดเดิม */
/* ปิดกล่องแล้วเนื้อหาเดิมยังค้างในหน้า ต้องถามว่ากล่องเปิดอยู่จริง ไม่อย่างนั้นกดรอบสองจะไม่เปิด */
const fitOn = () => D().open && !closing && $('#petdress');
function fitBox(m, h, inner) {
  const p = fitOn(), seg = `<div class="seg fitseg">${[['body', 'body', 'ตัวละคร'], ['dress', 'fit', 'เสื้อผ้า'], ['room', 'room', 'ห้อง'], ['pets', 'pets', 'สัตว์เลี้ยง']].map(x => `<button data-act="${x[0]}" data-m="${x[1]}" aria-pressed="${x[1] === m}">${x[2]}</button>`).join('')}</div>`;
  if (!p) return dlg(esc(h), `${seg}<div class="petbox" id="petdress" data-m="${m}"></div><div id="fitp" class="czp">${inner}</div>`, '', 'side');
  const was = p.dataset.m, ORD = ['body', 'fit', 'room', 'pets']; if (was === m) return; p.dataset.m = m; p.classList.add('wait'); $('#dt').textContent = h; $$('.fitseg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); $('#fitp').innerHTML = inner; $('#dlg .db').scrollTop = 0;
  an($('#fitp'), [{ transform: `translateX(${ORD.indexOf(m) > ORD.indexOf(was) ? 24 : -24}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 420);
  painted().then(async () => { if (!p.isConnected || p.dataset.m !== m) return; await placePet(); p.classList.remove('wait'); const cv = p.querySelector('canvas'); if (cv) an(cv, [{ opacity: 0 }, { opacity: 1 }], 260, { easing: 'ease-out' }); });
}
/* จัดชื่อหลายไฟล์ (rename.js) เฉพาะไฟล์ของเราที่ไม่ล็อก ชื่อโฟลเดอร์ไม่แตะ */
const under = (id, deep) => { const out = [], st = [id]; while (st.length) for (const n of kids(st.pop())) { if (n.t !== 'folder') out.push(n); else if (deep && !n.lk) st.push(n.id); } return out; };
const namer = DeskNames.createNamer({ dlg, esc, icon: ic, cancel, title: d => by(d) ? path(by(d)).replace(/ · หมวด .*$/, '') + ' › ' + by(d).n : 'ไฟล์ทั้งหมดใน Drive', near: p => kids(p),
  files: (d, deep) => under(d, deep).filter(n => !why(n)).map(n => { const r = NAMING(n), f = idx.raw.get(n.id); return { id: n.id, n: n.n, p: n.p, google: /^application\/vnd\.google-apps\./.test(f && f.mimeType || ''), rule: r && r[0] }; }),
  apply: a => { shut(); run('จัดชื่อ', a.length + ' ไฟล์', t => ops.renameMany(a, t), { undo: b => run('เปลี่ยนชื่อกลับ', b.length + ' ไฟล์', t => ops.renameMany(b.map(x => ({ id: x.before.id, from: x.after.name, to: x.before.name })), t)) }); } });
const doIt = (k, ids) => { if (k === 'asgo') return tooMany(ids) || moveAsked(ids); const n = by(ids[0]); if (!n) return toast('ไม่พบรายการนี้แล้ว'); if (!/^(down|downpdf|set|setout|tag|fold|rotkeep|pickle|url)$/.test(k) && tooMany(ids)) return;
  if (ids.length > 1 && /^(move|arch|del|share)$/.test(k)) { const no = k === 'share' ? whyShare : why, bad = ids.filter(i => !by(i) || no(by(i))); if (bad.length && bad.length < ids.length) return B.skip(k, ids.filter(i => !bad.includes(i)), bad, no); }
  if (k === 'share' && blocked(ids, whyShare)) return; if (k === 'down' || k === 'downpdf') { shut(); return more.grab(ids).then(a => a && down.start(a, k === 'downpdf')); } if (more.has(k)) return more.act(k, ids);
  if (k === 'move') B.move(ids); else if (k === 'tag') B.tag(ids); else if (k === 'fold') B.fold(ids); else if (k === 'rename') B.rename(n); else if (k === 'set') sets.choose(ids); else if (k === 'del') blocked(ids) || B.del(ids);
  else { shut(); if (k === 'setout') sets.out(ids); else if (k === 'arch') archive(ids);
    else if (k === 'star') setStar(ids); else if (k === 'pickle') rot.pickle(ids); else if (k === 'rotkeep') rot.keep(ids);
    else if (k === 'copy') make('ทำสำเนา', `“${n.n}”`, () => ops.copy(n.id), n.lk ? null : n.cat); } };
/* ดาว: ของทั่วไปติดใน Drive จริง ของที่ล็อกไว้จำในไฟล์ค่าของแอปเท่านั้น ไม่แตะไฟล์ */
function setStar(ids, to) {
  if (READONLY) return toast('ยังติดดาวไม่ได้ เพราะ' + READONLY); const on = to == null ? !ids.every(i => by(i).star) : to, lock = ids.filter(i => by(i).lk), rest = ids.filter(i => !by(i).lk), save = c => { c.pins = c.pins.filter(i => !ids.includes(i)); if (on) c.pins.push(...lock); };
  if (!rest.length) return setCfg(save, on ? 'ติดดาวแล้ว เห็นเฉพาะในแอปนี้ เพราะไฟล์ล็อกไว้' : 'เอาดาวออกแล้ว');
  return run(on ? 'ติดดาว' : 'เอาดาวออก', many(ids), t => ops.star(rest, on, t), { done: () => { if (lock.length || cfg.data.pins.some(i => ids.includes(i))) cfg.update(save); }, undo: () => setStar(ids, !on) });
}
/* ชุดงาน (sets.js) และช่องค้นหาเดียว (find.js) */
const finder = DeskFind.createFinder(n => `${path(n)} ${TY[n.t][0]} ${n.t}`), inSet = () => S.v === 'sets' && !!S.set;
const sets = DeskSets.createSets({ $, esc, ic, S, by, dlg, empty, list, toast, shut, cancel, badge, path, many, icons: I, pick: Look.PICK, colors: Look.CCOL, cfg: () => cfg.data, off: () => READONLY || (cfg.data ? '' : 'ยังไม่ได้เข้าสู่ระบบ'), save: (...a) => setCfg(...a), quiet: fn => cfg.update(fn), render: () => render(), go: (...a) => go(...a), ctx: o => o ? (ctx = o) : ctx,
  find: q => finder.files(live(), q), mark: (s, q) => DeskFind.mark(s, q, esc), recent: () => live().filter(n => n.t !== 'folder').sort((a, b) => b.at - a.at).slice(0, 30) });
/* ที่เปิดล่าสุดในเครื่องนี้: เก็บเฉพาะรหัส ไม่เก็บชื่อไฟล์หรือคำที่ค้น ล้างเมื่อออกจากระบบ */
const SEEN = 'bellibus-seen', recalled = () => { try { const a = JSON.parse(localStorage.getItem(SEEN)); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
const MOVED = 'bellibus-moved', movedTo = () => { try { const a = JSON.parse(localStorage.getItem(MOVED)); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
const wentTo = id => { try { localStorage.setItem(MOVED, JSON.stringify([id, ...movedTo().filter(x => x !== id)].slice(0, 6))); } catch (_) { /* จำไม่ได้ แค่ไม่มีปลายทางล่าสุด */ } };
const recall = id => { try { localStorage.setItem(SEEN, JSON.stringify([id, ...recalled().filter(x => x !== id)].slice(0, 12))); } catch (_) { /* จำไม่ได้ แค่ไม่มีรายการเปิดล่าสุด */ } };
/* คำสั่งในช่องค้นหา: { n: ชื่อ, k: คำใกล้เคียงคั่นด้วยเว้นวรรค, ic, a: ชื่อใน A, d: dataset }  ใส่เฉพาะคำสั่งที่เปิดหน้าหรือกล่อง ห้ามใส่คำสั่งที่แก้หรือลบทันที */
const CMDS = [
  ...NAV.map(x => ({ n: 'ไปที่' + x[2], k: x[2] + ' ' + x[0] + ' เปิด', ic: x[1], a: 'go', d: { v: x[0] } })), { n: 'ชุดงานทั้งหมด', k: 'set stack รวม', ic: 'stack', a: 'setall' },
  { n: 'สร้างชุดงาน', k: 'เพิ่ม new set ใหม่', ic: 'stack', a: 'setnew', w: 1 }, { n: 'เก็บไฟล์จากลิงก์ Drive', k: 'โหลดจากลิงก์ download link url ลิงค์ ดาวน์โหลด ไดรฟ์ วางลิงก์', ic: 'url', a: 'grab' }, { n: 'สแกน QR เพื่อเก็บไฟล์', k: 'โหลด qr scan คิวอาร์ แสกน กล้อง ดาวน์โหลด ลิงก์', ic: 'qr', a: 'lkscan' }, { n: 'อัปโหลดไฟล์', k: 'upload เพิ่มไฟล์ ส่งไฟล์ อัพโหลด', ic: 'up', a: 'upload', w: 1, s: 'ไว้ที่ชั้นบนสุด' },
  ...[['folder','สร้างโฟลเดอร์','folder เพิ่มโฟลเดอร์ ใหม่ new'],['doc','สร้าง Google Docs','เอกสาร document word ใหม่ new'],['sheet','สร้าง Google Sheets','ชีต ตาราง excel ใหม่ new'],['slide','สร้าง Google Slides','สไลด์ นำเสนอ powerpoint ใหม่ new'],['form','สร้าง Google Forms','แบบฟอร์ม แบบสอบถาม form ใหม่ new']].map(x => ({ n: x[1], k: x[2], ic: TY[x[0]][1], a: 'mk', d: { t: x[0] }, w: 1, s: 'ไว้ที่ชั้นบนสุด' })),
  ...[['clean','tip','ดูไฟล์น่าลบ','แนะนำ ลบ พื้นที่ เต็ม เก็บกวาด'],['clean','rot','ดูไฟล์บูด','เก่า ไม่ได้แตะ stale ของดอง เก็บกวาด'],['clean','dup','ดูไฟล์ซ้ำ','duplicate ซ้ำ เก็บกวาด'],['clean','big','ดูไฟล์ใหญ่','large พื้นที่ เต็ม เก็บกวาด'],['clean','name','ดูไฟล์ชื่อไม่บอกเนื้อหา','ชื่อ กำกวม เก็บกวาด'],['clean','void','ดูโฟลเดอร์ว่าง','empty เก็บกวาด'],['archive','trash','เปิดถังขยะ','trash bin กู้คืน ลบ'],['archive','log','ดูประวัติ','history log ย้อนหลัง']].map(x => ({ n: x[2], k: x[3], ic: x[0] === 'clean' ? 'broom' : x[1] === 'log' ? 'list' : 'archive', a: 'totab', d: { v: x[0], t: x[1] } })),
  { n: 'จัดชื่อไฟล์', k: 'rename เปลี่ยนชื่อ', ic: 'edit', a: 'names', d: { to: '0' }, w: 1 }, { n: 'เปิดหรือหยุดเพลง', k: 'music play pause ฟัง', ic: 'note', a: 'music' }, { n: 'เปิดหรือปิดเสียงเอฟเฟกต์', k: 'mute sound ปิดเสียง เงียบ เสียงปุ่ม', ic: 'note', a: 'sfx' }, { n: 'รายการเพลง', k: 'music song playlist เลือกเพลง เปลี่ยนเพลง', ic: 'note', a: 'songs' }, { n: 'แต่งตัวจิบิ', k: 'ชุด เสื้อผ้า เสื้อ กางเกง กระโปรง รองเท้า หมวก แว่น chibi', ic: 'shirt', a: 'dress' }, { n: 'ปรับตัวละคร', k: 'จิบิ สีผิว สีตา สีผม ทรงผม ตัดผม ขนตา ท่าทาง character avatar', ic: 'user', a: 'body' }, { n: 'แก้โปรไฟล์', k: 'ชื่อเรียก ชื่อจิบิ ชื่อแมว รูปโปรไฟล์ profile name', ic: 'user', a: 'me' }, { n: 'สวนของจิบิ', k: 'garden ปลูกดอกไม้ รดน้ำ จัดช่อ เกม game ให้อาหารแมว', ic: 'flower', a: 'garden' }, { n: 'จัดห้องของจิบิ', k: 'ห้อง เตียง ผนัง พรม เฟอร์นิเจอร์ แต่งห้อง room decor', ic: 'home', a: 'room' }, { n: 'เลือกสัตว์เลี้ยง', k: 'แมว หมา นก สุนัข ลูกหมา ชิบะ คอร์กี้ หงส์หยก นกแก้ว สายพันธุ์ เลี้ยงสัตว์ pet dog cat bird', ic: 'paw', a: 'pets' },
  ...[['color','ปรับสีและพื้นหลัง','theme ธีม กลางคืน มืด dark ฟอนต์'],['icon','เปลี่ยนไอคอนเมนู','icon ฟอนต์ font'],['home','จัดหน้าแรก','ซ่อน การ์ด home'],['cat','จัดการหมวด','category เพิ่มหมวด']].map(x => ({ n: x[1], k: x[2] + ' ปรับแต่ง', ic: 'palette', a: 'cztab', d: { t: x[0] } })),
  { n: 'แชร์กับฉัน', k: 'shared with me คนอื่นแชร์ เพื่อนแชร์', ic: 'people', a: 'shared' }, { n: 'ดูไฟล์ที่เปิดสาธารณะ', k: 'public share link แชร์ออกไป สาธารณะ ลิงก์ ปลอดภัย security สิทธิ์', ic: 'share', a: 'totab', d: { v: 'out', t: 'pub' } }, { n: 'ดูว่าแชร์ไฟล์ให้ใครบ้าง', k: 'share people แชร์ออกไป คน อีเมล สิทธิ์ permission', ic: 'people', a: 'totab', d: { v: 'out', t: 'who' } }, { n: 'ภาพรวม Drive', k: 'analytics วิเคราะห์ สถิติ กราฟ พื้นที่ เต็ม โฟลเดอร์ใหญ่ ชนิดไฟล์ dashboard', ic: 'chart', a: 'sum' }, { n: 'ดูโฟลเดอร์ที่ใช้บ่อย', k: 'folder บ่อย ใช้งาน analytics วิเคราะห์', ic: 'chart', a: 'totab', d: { v: 'sum', t: 'use' } }, { n: 'ซิงก์กับ Drive', k: 'sync refresh โหลดใหม่ อัปเดต', ic: 'back', a: 'resoft' }, { n: 'ตั้งค่า', k: 'setting บัญชี ออกจากระบบ logout ถังขยะ', ic: 'gear', a: 'set' }];
let hits = []; const usable = () => CMDS.filter(c => !(c.w && READONLY) && !(/^(dress|body|room|pets)$/.test(c.a) && !pet));
const quick = q => DeskFind.commands([...sets.sets().map(s => ({ n: s.n, k: 'ชุดงาน', ic: s.ic, c: s.c, a: 'set1', d: { set: s.id }, s: 'ชุดงาน ' + sets.here(s).length + ' รายการ' })), ...CATS.map(c => ({ n: c.n, k: 'หมวด', ic: c.ic, c: c.c, a: 'cat', d: { cat: c.id }, s: 'หมวด' })), ...usable()], q);
const hitRow = (c, i) => `<button class="opt hit" data-act="hit" data-i="${i}"><span class="fi" style="--c:${c.c || 'var(--fill)'}">${ic(c.ic)}</span><span class="grow">${hl(c.n)}<br><span class="mute sm">${c.s || 'คำสั่ง'}</span></span>${ic('right')}</button>`;
/* ยังไม่พิมพ์อะไร: ของที่เปิดล่าสุด ชุดงาน และคำสั่งที่ใช้บ่อย */
function searchHome() {
  const a = recalled().map(by).filter(n => n && !n.ia).slice(0, 5), top = ['อัปโหลดไฟล์', 'สร้างโฟลเดอร์', 'สร้างชุดงาน', 'ดูไฟล์ซ้ำ', 'ปรับสีและพื้นหลัง', 'เลือกเพลง']; hits = usable().filter(c => top.includes(c.n)); const st = sets.sets();
  return (a.length ? `<h2 class="sec first">เปิดล่าสุดในเครื่องนี้</h2>${list(a, { path: 1, plain: 1 })}` : '') + (st.length ? `<h2 class="sec${a.length ? '' : ' first'}">ชุดงาน</h2><div class="setrow">${st.map(sets.tile).join('')}</div>` : '') + `<h2 class="sec${a.length || st.length ? '' : ' first'}">พิมพ์เป็นประโยคก็ได้</h2><div class="chips">${['หาเอกสารประชุมปี ' + (new Date().getFullYear() + 543), 'สไลด์อบรมที่ฉันทำ', 'รูปเดือนที่แล้ว', 'PDF ที่ใหญ่กว่า 20 MB'].map(x => `<button class="chip" data-act="asktry">${x}</button>`).join('')}</div><h2 class="sec">สั่งงาน</h2><div class="chips">${hits.map((c, i) => `<button class="chip cmdc" data-act="hit" data-i="${i}">${ic(c.ic)}${c.n}</button>`).join('')}</div><p class="mute sm" style="margin-top:16px">พิมพ์ชื่อไฟล์ ชื่อโฟลเดอร์ หรือสิ่งที่อยากทำ เช่น “ถังขยะ” หลายคำเว้นวรรคได้ ไม่ต้องเรียงลำดับ</p>`;
}
/* เข้าโหมดค้นหาโดยจำหน้าที่อยู่ กดยกเลิกแล้วกลับไปที่เดิมตำแหน่งเดิม */
const seek = () => { if (S.v === 'search') return; S.from = { v: S.v, dir: S.dir, cat: S.cat, set: S.set, y: $('#main').scrollTop }; S.f = DeskMore.FILTER(); Object.assign(S, { v: 'search', sel: [], pick: false, lim: 120 }); };
/* ดาวน์โหลด (download.js) อ่านอย่างเดียว จึงใช้ได้กับไฟล์ที่ล็อกและของคนอื่น */
const down = DeskDown.createDownloads({ done: () => Sfx.play('done'), drive, pool: DriveKit.pool, esc, icon: ic, size, dlg, shut, cancel, toast, fail, need, view: $('#view'), raw: () => more.extra.size ? new Map([...idx.raw, ...more.extra]) : idx.raw, left: Auth.left, fresh: Auth.fresh, expired: Auth.drop, failed: r => B.failed('ดาวน์โหลด', { done: { length: r.done }, failed: r.failed }),
  begin: () => { if (S.sel.length || S.pick) { S.sel = []; S.pick = false; render(); } }, sync: async () => { if (await loading(idx.sync()) && !working) { rebuild(); render(); } } });
/* เก็บไฟล์จากลิงก์และ QR ที่คนอื่นให้มา (grab.js)  p = { jobs: [{ f, kids, dest: { to | spot }, to }], api, what }  to = รหัสปลายทางจริง มีเมื่อเก็บที่เหลืออีกครั้ง */
const relog = async fn => { for (;;) { await alive(); try { return await fn(); } catch (e) { if (e.status !== 401) throw e; Auth.drop(); } } };
async function keepLink(p) {
  if (READONLY || !cfg.data) return toast('ยังเก็บไม่ได้ เพราะ' + READONLY); const made = [], at = S.v + S.dir; let re = null;
  const tops = a => { const ids = new Set(a.map(x => x.after.id)); return a.filter(x => !ids.has(x.after.parents[0])).map(x => x.after.id); };
  const r = await run('เก็บเข้า Drive', p.what, async t => {
    try { for (const j of p.jobs) if (!j.to) { j.to = j.dest.spot ? await nest(j.dest.spot, made) : real(j.dest.to);
      if (j.kids) { const had = n => [...idx.raw.values()].some(f => f.mimeType === DriveKit.FOLDER && f.name === n && f.parents && f.parents[0] === j.to && !f.trashed), n0 = DriveKit.clean(j.f.name); let n = n0; for (let i = 2; had(n); i++) n = `${n0} (${i})`; j.f = { ...j.f, name: n }; } } } // มีชื่อนี้อยู่แล้ว ไม่ปนกับของเดิม
    finally { if (made.length) cfg.update(d => made.forEach(([id, s]) => { d.ask[id] = { keep: 1 }; if (s.date) d.dateBox = id; if (s.pic) d.picBox = id; })); }
    const r = await ops.take(p.jobs, p.api, t, relog); r.word = 'เก็บ'; if (r.left.length) again = () => keepLink({ jobs: r.left, api: p.api, what: 'ที่เหลือ' }); re = r; return r;
  }, { done: r => { const top = r.done.filter(x => x.after.parents[0] === idx.rootId).map(x => x.after.id); if (top.length) hold(top); }, undo: a => run('ลบ', 'ที่เพิ่งเก็บ', t => ops.remove(tops(a), 'trash', t), { away: 1 }) });
  if (re && re.unsure) sync(); const to = new Set(p.jobs.map(j => j.to)), d = to.size === 1 && by([...to][0]); if (r && r.done.length && d && S.v + S.dir === at && !S.sel.length) go('files', { dir: d.id, cat: null }); // ไปดูที่เก็บให้เลยเมื่อไปที่เดียว
}
const grab = DeskGrab.createGrab({ $, esc, ic, dlg, shut, cancel, toast, fail, drive, size, when, shelf: () => shelf(), lock: () => READONLY || (cfg.data ? '' : 'ยังอ่านค่าของแอปไม่ได้'), save: keepLink, place: d => d.spot ? spotName(d.spot) : d.to ? chain(by(d.to)).map(x => x.n).join(' › ') : 'ชั้นบนสุด',
  room: () => { const q = ACC && ACC.storageQuota || {}; return +q.limit ? Math.max(0, q.limit - q.usage) : Infinity; }, suggest: a => DeskSort.suggest(DB, cfg.data, RULES, a.map(f => ({ id: f.id, n: f.name, t: DeskStore.kind(f) }))),
  pick: ok => { ctx = { ids: [], at: 0, from: 0, f: '', link: 1, pick: ok }; dlg('เก็บไว้ที่ไหน', `<input class="in" id="ffind" placeholder="ค้นหาโฟลเดอร์" aria-label="ค้นหาโฟลเดอร์" autocomplete="off"><div id="pk"></div>`, '<button class="btn q" data-act="lkwhere">ย้อนกลับ</button><button class="btn" data-act="mvok" id="mvok"></button>'); pk(); }, spot: f => spotOf(f), pool: DriveKit.pool, fresh: () => Auth.fresh(), isOpen: () => D().open && !closing, type: f => TY[DeskStore.kind(f)], done: () => Sfx.play('done') });
/* เปิดดูไฟล์ (view.js) */
let seen = 0; const starOf = () => { const n = by(seen); return { on: n && n.star, off: !n || READONLY }; };
const viewer = DeskView.createViewer({ drive, dlg: $('#view'), icon: ic, onOpen: () => { if (pet) pet.pause(); }, onClose: placePet,
  actions: { ext: () => { ctx.id = seen; A.ext(); }, down: () => down.start([seen]), can: down.can, info: () => { const n = by(seen); viewer.close(); if (n) B.file(n); }, star: async () => { viewer.star({ ...starOf(), off: 1 }); await setStar([seen]); viewer.star(starOf()); }, renew: () => Auth.ask().then(() => { cfg.retry(); }), expired: () => Auth.drop() } });
const view = (n, find) => { const f = rawOf(n.id); if (!f) return toast('ไม่พบไฟล์นี้แล้ว'); seen = n.id; rot.saw(n); recall(n.id); Sfx.play('open'); viewer.open(f, starOf(), find); };
/* เมล (mail.js) อ่านอย่างเดียว */
const Mail = DeskMail.createMail({ call: drive.call, pool: DriveKit.pool, esc, icon: ic, when, empty, dlg, shut, toast, fail, render, kind: DeskStore.kind, look: t => [TY[t][1], TY[t][2]], open: () => D().open && !closing, on: () => Auth.mail, live: () => $('#gate').hidden && Auth.left() > 0, connect: () => Auth.ask(true), renew: () => Auth.ask().then(() => { cfg.retry(); }), expired: () => Auth.drop(), shown: () => S.v === 'mail', tab: () => S.tab.mail, tabTo: t => { S.tab.mail = t; }, hidden: () => cfg.data && Array.isArray(cfg.data.mailHide) ? cfg.data.mailHide : [], mute: (t, on, msg) => { const set = on => c => { c.mailHide = (Array.isArray(c.mailHide) ? c.mailHide : []).filter(x => x !== t); if (on) c.mailHide.push(t); }; return setCfg(set(on), msg, set(!on)); }, go: () => go('mail', { dir: 0, cat: null }), me: () => ACC ? ACC.user.emailAddress : '', project: String(CID || '').split('-')[0], pause: () => { if (pet) pet.pause(); }, resume: placePet });
/* แจ้งเตือนตอนปิดแอป (push.js) */
const Push = DeskPush.createPush({ url: window.DRIVEDESK && window.DRIVEDESK.push || '', clientId: CID, esc, icon: ic, dlg, toast, isOpen: () => D().open && !closing, show: async ids => {
  if (ids.some(i => !by(i))) await sync(); const a = ids.map(by).filter(Boolean); if (!a.length) return toast('ไม่พบไฟล์จากแจ้งเตือน อาจถูกลบหรือเลิกแชร์แล้ว');
  if (a.length === 1) return a[0].t === 'folder' ? go('files', { dir: a[0].id, cat: null }) : view(a[0]);
  dlg('ไฟล์ใหม่', a.map(n => `<button class="opt" data-act="pushfile" data-id="${esc(n.id)}"><span class="fi" style="--c:${TY[n.t][2]}">${ic(TY[n.t][1])}</span><span class="grow">${esc(n.n)}</span></button>`).join('')); } });
const make = (label, what, job, cat) => run(label, what, async () => { const f = await job(); return { done: [{ before: f, after: f }], failed: [] }; }, { done: r => { if (cat && r.done[0].after.parents[0] === idx.rootId) cfg.update(c => { c.fileCat[r.done[0].after.id] = cat; }); } });
/* รูปย่อในแผ่นรายละเอียด */
let shown = null; async function peek(n) { try { const b = await drive.blob(n.id); if (ctx.id !== n.id || !D().open) return; const p = $('#dlg .pv'); if (!p) return; if (shown) URL.revokeObjectURL(shown); shown = URL.createObjectURL(b); const i = new Image(); i.alt = n.n; i.onload = () => p.replaceChildren(i); i.src = shown; } catch (e) { console.warn('แสดงรูปไม่ได้', e); if (e.status === 401) fail(e); } }
async function loadTrash() { try { S.trash = (await drive.listAll("trashed = true and 'me' in owners")).sort((a, b) => a.modifiedTime < b.modifiedTime ? 1 : -1); if (S.v === 'archive' && S.tab.archive === 'trash') render(); } catch (e) { S.trash = []; fail(e, 'ดูถังขยะไม่ได้: '); } }
/* ---------- อัปโหลด: tree = { dirs: ['ก','ก/ข'], files: [{ f, dir }], skip }  dir ว่าง = โฟลเดอร์ที่เปิดอยู่ ---------- */
const MAXUP = 3000, xhrs = new Set(); let stopUp = false;
const junk = n => /^(\.DS_Store|Thumbs\.db|desktop\.ini|~\$.*|\._.*)$/i.test(n), plain = fs => ({ dirs: [], files: [...fs].map(f => ({ f, dir: '' })), skip: 0 });
function grow(list, extra = []) { const dirs = new Set(), t = { files: [], skip: 0 }, put = d => { const p = d.split('/'); p.forEach((_, i) => dirs.add(p.slice(0, i + 1).join('/'))); }; extra.forEach(put); list.forEach(x => { if (x.dir) put(x.dir); junk(x.f.name) ? t.skip++ : t.files.push(x); }); t.dirs = [...dirs].sort((a, b) => a.split('/').length - b.split('/').length); return t; }
const picked = fs => grow([...fs].map(f => ({ f, dir: f.webkitRelativePath.split('/').slice(0, -1).join('/') })));
async function dropped(dt) {
  const es = [...dt.items].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean), fs = [...dt.files]; if (!es.some(e => e.isDirectory)) return fs.length && upload(plain(fs));
  const out = [], dirs = [], ask = (o, m) => new Promise((ok, no) => o[m](ok, no));
  const walk = async (e, dir) => { if (e.isFile) return out.push({ f: await ask(e, 'file'), dir }); const d = dir ? dir + '/' + e.name : e.name, r = e.createReader(); dirs.push(d); for (;;) { const a = await ask(r, 'readEntries'); if (!a.length) break; for (const x of a) await walk(x, d); } };
  toast('กำลังดูไฟล์ในโฟลเดอร์', 0, 1); try { for (const e of es) await walk(e, ''); } catch (e) { return fail(e, 'อ่านโฟลเดอร์จากเครื่องไม่ได้: '); } $('#toast').hidden = true; B.updir(grow(out, dirs));
}
const send = (url, file, on) => new Promise((ok, no) => { const x = new XMLHttpRequest(), end = fn => v => { xhrs.delete(x); fn(v); }; xhrs.add(x); ok = end(ok); no = end(no); x.open('PUT', url); x.upload.onprogress = e => on(e.loaded); x.onload = () => { let j; try { j = JSON.parse(x.responseText); } catch (_) { /* ตรวจจากสถานะด้านล่าง */ } x.status < 300 && j && j.id ? ok(j) : no(new DriveError(x.status === 403 ? 'Google ไม่รับไฟล์ พื้นที่อาจเต็ม' : 'ส่งไม่สำเร็จ (' + x.status + ')', x.status)); }; x.onerror = () => no(new DriveError('อินเทอร์เน็ตหลุดระหว่างส่ง')); x.onabort = () => no(new DriveError('หยุดส่งแล้ว')); x.send(file); });
/* token หมดระหว่างส่งชุดใหญ่: รอให้กดต่ออายุ แล้วส่งต่อจากเดิม */
async function alive() { while (Auth.left() < 60000 && !stopUp) { if (await Auth.quiet()) continue; need(); toast('หมดเวลาเข้าสู่ระบบ กด “ต่ออายุ” ด้านบนเพื่อส่งต่อ', 0, 2); await new Promise(r => setTimeout(r, 400)); } }
/* ไฟล์ซ้ำ (dup.js): ทุกทางที่อัปโหลดผ่าน upload() จึงถูกตรวจทุกครั้ง · เตือนแล้วให้เลือก ไม่ข้ามให้เอง */
const shelf = () => { const s = cfg.data && cfg.data.sys || {}; return DeskDup.shelf(idx.raw, f => f.id === s.system || !!f.parents && f.parents[0] === s.system); };
const spotOf = f => { const n = by(f.id); return n ? path(n) : ''; };
let checking = false, twins = null;
async function preSend(tree, at) {
  if (working || checking) return toast('กำลังทำรายการก่อนหน้าอยู่ รอสักครู่'); checking = true; const slow = setTimeout(() => toast('กำลังดูว่ามีไฟล์ซ้ำไหม', 0, 1), 500); let r;
  try { await Auth.fresh(); await idx.sync().catch(e => { if (e.status === 401) throw e; console.warn('เทียบไฟล์ซ้ำกับรายการที่จำไว้ในเครื่อง', e); }); const s = shelf(); r = await DriveKit.pool(tree.files, x => s.local(x.f, DriveKit.clean(x.f.name)), 3); }
  catch (e) { return fail(e, 'ยังไม่ได้อัปโหลด: '); } finally { checking = false; clearTimeout(slow); }
  const hit = r.flatMap((v, i) => v.value && (v.value.k !== 'name' || !tree.files[i].dir && v.value.f.parents && v.value.f.parents[0] === at.to) ? [{ x: tree.files[i], ...v.value }] : []); if (!hit.length) return upload(tree, null, at); $('#toast').hidden = true;
  const same = hit.filter(h => h.k !== 'name'), rest = tree.files.length - same.length; twins = { tree, at, drop: new Set(same.map(h => h.x)) };
  dlg(same.length ? 'มีไฟล์นี้อยู่แล้ว' : 'มีชื่อนี้อยู่แล้ว', `<p style="margin:0">${same.length ? `ซ้ำกับใน Drive ${same.length} จาก ${tree.files.length} ไฟล์` : `มีชื่อเดียวกันในโฟลเดอร์นี้ ${hit.length} จาก ${tree.files.length} ไฟล์ แต่เนื้อหาไม่เหมือนกัน อาจเป็นคนละรุ่น`}</p>${hit.slice(0, 50).map(h => `<p class="note dupn"><b>${esc(h.x.f.name)}</b><br>${DUPT[h.k]}${h.f.name !== h.x.f.name ? ` ชื่อ “${esc(h.f.name)}”` : ''}<br><span class="mute">อยู่ใน ${esc(spotOf(h.f) || 'Drive ของคุณ')}</span></p>`).join('')}${hit.length > 50 ? `<p class="mute">และอีก ${hit.length - 50} ไฟล์</p>` : ''}`,
    same.length ? `<button class="btn q" data-act="dupall">อัปโหลดทั้งหมด</button><button class="btn" data-act="dupskip">${rest ? `ข้ามที่ซ้ำ ส่ง ${rest} ไฟล์` : 'ไม่ต้องอัปโหลด'}</button>` : cancel + '<button class="btn" data-act="dupall">อัปโหลดต่อ</button>');
}
const DUPT = { same: 'เนื้อหาเหมือนกันทุกอย่าง', like: 'ชื่อและขนาดตรงกัน ไฟล์ใหญ่จึงไม่ได้เทียบเนื้อหา', name: 'ชื่อเดียวกัน แต่เนื้อหาไม่เหมือนกัน' };
const dupGo = skip => { const t = twins; twins = null; shut(); if (!t) return; const tree = skip ? DeskDup.without(t.tree, t.drop) : t.tree; if (tree.files.length || tree.dirs.length && !skip) upload(tree, null, t.at); };
/** old = ส่งที่พลาดใหม่อีกครั้ง · spot = ปลายทางที่จำไว้ก่อนตรวจไฟล์ซ้ำ เพราะผู้ใช้อาจเปลี่ยนหน้าระหว่างรอ */
function upload(tree, old, spot) {
  const l = S.v === 'files' && by(S.dir), at = old || spot || { to: real(l ? l.id : 0), cat: !l && S.v === 'files' ? S.cat : null, ids: { } }; if (READONLY) return toast('ยังไม่ได้อัปโหลด: ' + READONLY); if (!old && !spot) return l && l.lk || at.cat === 'sys' ? toast('ยังไม่ได้อัปโหลด: โฟลเดอร์นี้ล็อกไว้') : preSend(tree, at);
  const { dirs, files } = tree, { ids, to, cat } = at, sum = files.reduce((a, x) => a + x.f.size, 0) || 1, tops = dirs.filter(d => !d.includes('/')); stopUp = false; ids[''] = to;
  const what = tops.length ? `โฟลเดอร์ “${tops.join(', ')}”` : files.length === 1 ? `“${files[0].f.name}”` : files.length + ' ไฟล์';
  return run('อัปโหลด', what, async () => {
    const r = { done: [], failed: [] }, up = ops.uploader(), left = { dirs: [], files: [] }, sent = new Map(); let k = 0, last = 0;
    const got = f => { idx.put(f); r.done.push({ before: f, after: f }); }, twin = (p, n, z) => [...idx.raw.values()].find(f => f.parents && f.parents[0] === p && f.name === n && (z == null ? f.mimeType === DriveKit.FOLDER : +f.size === z));
    const bad = (name, e, d, x) => { r.failed.push({ id: '', name, error: e }); if (d) left.dirs.push(d); if (x) left.files.push(x); };
    const tell = now => { if (!now && Date.now() - last < 200) return; last = Date.now(); const b = [...sent.values()].reduce((a, v) => a + v, 0); toast(files.length > 1 ? `ส่งแล้ว ${k} จาก ${files.length} ไฟล์ (${Math.min(100, Math.floor(b / sum * 100))}%)` : `ส่ง ${what} ${Math.min(100, Math.floor(b / sum * 100))}%`, 0, 2); };
    const tryIt = async fn => { for (;;) { await alive(); if (stopUp) throw new DriveError('ยังไม่ได้ส่ง'); try { return await fn(); } catch (e) { if (e.status !== 401) throw e; Auth.drop(); } } };
    if (old) await idx.sync(); // รอบก่อนอาจส่งถึงแล้วแต่เน็ตหลุดก่อนได้คำตอบ จึงดูก่อนว่ามีแล้วหรือยัง
    for (const [i, d] of dirs.entries()) {
      const p = d.split('/'), base = p.pop(), parent = ids[p.join('/')]; if (!parent) { bad(base, 'สร้างโฟลเดอร์ที่ครอบอยู่ไม่ได้', d); continue; }
      toast(`สร้างโฟลเดอร์ ${i + 1} จาก ${dirs.length}`, 0, 2); let name = DriveKit.clean(base), had = old && twin(parent, name);
      if (!p.length && !old) for (let n = 2; twin(to, name); n++) name = `${DriveKit.clean(base)} (${n})`; // มีชื่อนี้อยู่แล้ว ไม่ปนกับของเดิม
      try { const f = had || await tryIt(() => up.folder(name, parent)); ids[d] = f.id; got(f); } catch (e) { bad(base, e.message, d); }
    }
    tell(1); await DriveKit.pool(files, async x => {
      const parent = ids[x.dir], n = x.f.name; if (!parent) return bad(n, 'สร้างโฟลเดอร์ที่ครอบอยู่ไม่ได้', '', x);
      try { const had = old && twin(parent, DriveKit.clean(n), x.f.size), f = had || await tryIt(async () => send(await up.open(x.f, parent), x.f, b => { sent.set(x, b); tell(); })); sent.set(x, x.f.size); k++; got(f); tell(); }
      catch (e) { sent.delete(x); bad(n, e.message, '', x); }
    }, 3);
    if (r.failed.length) again = () => upload(left, at);
    return r; }, { done: r => { const top = r.done.filter(x => x.after.parents && x.after.parents[0] === idx.rootId); if (cat && top.length) cfg.update(c => top.forEach(x => { c.fileCat[x.after.id] = cat; })); } });
}
const depth = () => S.v === 'sum' ? 1 + (S.od && S.tab.sum === 'size' ? chain(by(S.od)).length : 0) : S.v === 'shared' || S.v === 'out' ? 1 : S.v === 'sets' ? S.set ? 2 : 1 : S.dir ? 2 + chain(by(S.dir)).length : S.cat ? 1 : 0;
const go = (v, o, from) => {
  const ov = S.v, od = depth(); Object.assign(S, { v, sel: [], pick: false, lim: 120, bag: false }, o); if (v === 'archive' && S.tab.archive === 'trash') { S.trash = null; loadTrash(); } if (v !== 'search') { S.q = ''; $('#q').value = ''; $('#qx').hidden = true; if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v); }
  const ix = x => NAV.findIndex(n => n[0] === x), nd = depth();
  render(true, ov === 'search' ? 'fade' : ov !== v ? (nd ? 'in' : ov === 'sets' && v === 'home' ? 'out' : ix(v) > ix(ov) ? 'down' : 'up') : nd > od ? 'in' : nd < od ? 'out' : 'fade', from);
};
/* ย้อนกลับหนึ่งชั้น ใช้กับการปัดขวาและปุ่ม Esc */
const back = from => { if (S.v === 'sets') return go(S.set && S.setUp ? 'sets' : 'home', { set: null, dir: 0, cat: null }, from); const d = by(S.dir); if (S.v === 'out' && S.tab.out === 'who' && S.who) { S.who = ''; return render(true, 'out', from); } if (S.v === 'sum' && sum.up()) return render(true, 'out', from); if (S.v === 'shared' || S.v === 'out' || S.v === 'sum') return go('files', { dir: 0, cat: null }, from); if (d && d.x && !d.p) return go('shared', { dir: 0, cat: null }, from); if (d && d.p) go('files', { dir: d.p, cat: null }, from); else if (d && catOf(d)) go('files', { dir: 0, cat: catOf(d).id }, from); else go('files', { dir: 0, cat: null }, from); };

/* ---------- เหตุการณ์ ---------- */
const A = {
  sfx: () => { const v = Sfx.toggle(), b = $('#dlg [data-act=sfx]'); if (b) { b.setAttribute('aria-checked', v); $('#sfxset').hidden = !v; } else toast(v ? 'เปิดเสียงเอฟเฟกต์แล้ว' : 'ปิดเสียงเอฟเฟกต์แล้ว'); }, sfxset: b => { Sfx.choose(b.dataset.t); $$('#sfxset .chip').forEach(e => e.setAttribute('aria-pressed', e === b)); },
  go: b => { const i = b.querySelector('.dot'); go(b.dataset.v, { dir: 0, cat: null }); if (i) an(i, [{ transform: 'scale(.7)' }, { transform: 'none' }], 560); }, root: () => go('files', { dir: 0, cat: null }), cat: b => go('files', { cat: b.dataset.cat, dir: 0 }), dir: b => go('files', { dir: b.dataset.to, cat: null }),
  big: () => { S.tab.clean = 'big'; go('clean'); }, bell: () => go('inbox'), find: () => { const v = S.v; seek(); render(true, v === 'search' ? '' : 'fade'); $('#q').focus(); }, tostars: () => $('#stars') && $('#stars').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'center' }), tab: b => { const o = TAB[S.v].map(t => t[0]), d = o.indexOf(b.dataset.t) - o.indexOf(S.tab[S.v]); S.tab[S.v] = b.dataset.t; S.bag = false; S.sel = []; if (S.v === 'archive') S.pick = false; S.lim = 120; render(true, d > 0 ? 'next' : d < 0 ? 'prev' : 'fade'); if (b.dataset.t === 'trash') { S.trash = null; render(); loadTrash(); } }, range: b => { S.range = b.dataset.r; S.open.recent = false; S.lim = 120; render(); }, mode: () => { S.mode = S.mode === 'list' ? 'grid' : 'list'; render(false, 'fade'); },
  open: (b, id) => { if (S.pick) return A.sel(b, id); const n = by(id); if (!n) return; if (n.t === 'link') return more.follow(n); if (n.t === 'folder') { recall(id); go('files', { dir: id, cat: null }); } else view(n, b.closest('#inside') ? (inWords()[0] || [''])[0] : ''); }, deepgo: () => { inside = { q: '' }; deepSoon(0); }, view: () => { const n = by(ctx.id); shut(); if (n) n.t === 'link' ? more.follow(n) : view(n); }, menu: (b, id) => B.menu(by(id)),
  sel: (b, id) => { S.sel = S.sel.includes(id) ? S.sel.filter(x => x !== id) : [...S.sel, id]; $$(`#main .it[data-id="${id}"]`).forEach(e => { const on = S.sel.includes(id); e.classList.toggle('sel', on); const k = e.querySelector('.ck'); k.setAttribute('aria-checked', on); an(k, [{ transform: 'scale(.7)' }, { transform: 'none' }], 460); }); bar(); }, unsel: () => picking(false), selall: () => { S.sel = allOn() ? [] : [...ticks]; S.pick = true; render(); const b = $('#selbar [data-act=selall]'); if (b) b.focus({ preventScroll: true }); }, picking: () => picking(!S.pick),
  bulk: b => b.dataset.do === 'restore' ? giveBack([...S.sel]) : doIt(b.dataset.do, [...S.sel]), skipbad: () => { const { k, ids } = ctx; S.sel = ids; render(); doIt(k, ids); }, where: () => whereIs(by(ctx.id)), do: b => doIt(b.dataset.do, [ctx.id]), close: shut, undo, untoast: () => $('#toast').hidden = true,
  expand: b => { S.open[b.dataset.i] = !S.open[b.dataset.i]; render(); }, gcat: b => setCat(b.dataset.ids.split(','), b.dataset.cat), gmove: b => moveAsked(b.dataset.ids.split(',')), gnew: b => B.gnew(b.dataset.k), askgo: (b, id) => moveAsked([id]), askpick: (b, id) => B.move([id]), askkeep: (b, id) => { const e = cfg.data.ask[id]; setCfg(d => { d.ask[id] = { keep: 1 }; }, `ไว้ที่เดิม “${by(id).n}” ดูได้ในหน้าไฟล์`, d => { d.ask[id] = { ...e, old: 1 }; }); }, garch: b => archive(b.dataset.ids.split(',')),
  keep: b => { S.keep[b.dataset.k] = b.dataset.id; render(); }, restore: (b, id) => giveBack([id]),
  morerows: () => { S.lim += 200; render(); }, stopup: () => { stopUp = true; xhrs.forEach(x => x.abort()); }, updir: () => $('#folder').click(), upgo: () => { const t = ctx.tree; shut(); if (t) upload(t); }, dupall: () => dupGo(), dupskip: () => dupGo(true), reup: () => { shut(); if (again) again(); }, login: () => login(), renew: () => Auth.ask().then(() => { cfg.retry(); sync(); }, fail),
  delok: () => { const ids = ctx.ids; shut(); trash(ids); },
  resync: () => { shut(); idx.reset(); toast('กำลังโหลดรายการใหม่', 0, 1); sync(true); }, outall: () => dlg('ออกจากระบบทุกเครื่อง', '<p>ใช้เมื่อมือถือหาย หรือสงสัยว่ามีคนอื่นเข้าได้</p><p>ทุกเครื่องรวมเครื่องนี้ต้องล็อกอินใหม่ และแจ้งเตือนไฟล์ใหม่จะปิดทุกเครื่อง เปิดใหม่ได้ในตั้งค่า ไฟล์ใน Drive ไม่เปลี่ยน</p><div class="chips"><button class="btn" data-act="outallok">ออกทุกเครื่อง</button><button class="btn q" data-act="close">ยกเลิก</button></div>'),
  outallok: async b => { if (working || cfg.dirty || focus.dirty) return toast('ยังบันทึกไม่เสร็จ รอสักครู่แล้วออกใหม่'); b.disabled = true; toast('กำลังออกจากระบบทุกเครื่อง', 0, 1); try { await Auth.keep.all(); } catch (e) { b.disabled = false; return toast('ยังไม่ได้ออก: ' + e.message); } A.logout(); },
  logout: async () => { keepLook(); if (working || cfg.dirty || focus.dirty) return toast('ยังบันทึกไม่เสร็จ รอสักครู่แล้วออกใหม่'); try { localStorage.removeItem(SEEN); localStorage.removeItem(MOVED); await idx.forget(); } catch (e) { return fail(e, 'ล้างรายการในเครื่องไม่ได้: '); } Mail.forget(); outs.forget(); focus.clear(); await Push.forget(); await Auth.keep.out().catch(e => console.warn('ล้างการล็อกอินที่จำไว้ไม่ได้', e)); Auth.revoke(); location.reload(); },
  dress: () => B.dress(), body: () => B.body(), me: () => B.me(), mebg: b => { nameSet({ bg: b.dataset.c }); $$('[data-act=mebg]').forEach(e => e.setAttribute('aria-pressed', e === b)); }, bodyno: () => { TR.forEach(k => { delete wear[k]; }); saveWear(); }, bodyany: () => { const any = a => a[Math.random() * a.length | 0]; ['skin', 'eyes', 'hair'].forEach(k => { wear[k] = any(COL[k]); }); if (CUTS.length) wear.style = any(CUTS).id; saveWear(); }, room: () => B.room(), pets: () => B.pets(), ...kin.acts, pose: b => pet.go(b.dataset.p), play: b => { shut(); setTimeout(() => pet.go(b.dataset.p), 420); }, wearno: () => { wearOld = { ...wear }; wear = traits(wear); saveWear(); }, slot: b => { B.dress(b.dataset.t); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); },
  wearset: b => { const s = FITS.find(s => s.id === b.dataset.c); if (!s || inFit(s)) return; if (!FITS.some(inFit)) wearOld = { ...wear }; tapped = { k: 'set', c: s.id }; wear = fitOf(s); saveWear(); }, wearback: () => { if (!wearOld) return; wear = wearOld; wearOld = null; saveWear(); },
  wearany: () => { const any = a => a[Math.random() * a.length | 0]; wearOld = { ...wear }; wear = { ...wear, hood: false }; CLO.forEach(c => { if (c.items.length) wear[c.key] = any(c.items).id; if (COL[c.color]) wear[c.color] = any(COL[c.color]); }); saveWear(); },
  wear: b => { const k = b.dataset.k; tapped = b.dataset.c ? { k, c: b.dataset.c } : null; wear[k] = b.dataset.c || !(worn(k) ?? TR.includes(k)); if (k === 'bottom' && fullOn()) wear.top = 'tee'; saveWear(); },
  float: () => Mini.toggle(), music: () => Music.toggle(), songs: () => B.songs(), song: b => { Music.on && Music.id === b.dataset.t ? Music.toggle() : Music.pick(b.dataset.t); }, nextsong: () => Music.next(), prevsong: () => Music.prev(), songmode: b => { Music.mode = b.dataset.t; },
  new: () => S.v !== 'sets' ? B.new() : S.set ? sets.A.setadd() : sets.A.setnew(), mk: b => B.mk(b.dataset.t), set: () => B.set(), automove: () => { const on = cfg.data.autoMove === false; setCfg(c => { c.autoMove = on; }, on ? 'ครบ 7 วันแล้วแอปจะย้ายให้เอง' : 'ปิดแล้ว ของใหม่จะรอจนกว่าคุณจะกดย้าย').then(() => B.set()); },
  settag: b => { shut(); setCat(ctx.ids, b.dataset.cat); }, pknew: () => { ctx.mk = 1; ctx.nm = ''; pk(); $('#pkname').focus(); }, pkno: () => { ctx.mk = 0; pk(); }, pk: b => { if (ctx.busy) return; ctx.at = b.dataset.to || 0; ctx.f = ''; ctx.mk = 0; $('#ffind').value = ''; pk(); }, mvok: () => { if (ctx.pick) return ctx.pick(ctx.at); shut(); ctx.link ? more.makeLinks(ctx.ids, ctx.at) : moveTo(ctx.ids, ctx.at); },
  upload: () => $('#file').click(), ext: () => { const n = by(ctx.id); if (n && /^https:\/\/([\w-]+\.)*google\.com\//.test(n.url || '')) window.open(n.url, '_blank', 'noopener'); else toast('ไฟล์นี้ไม่มีลิงก์ให้เปิด'); },
  custom: () => B.custom(), cztab: b => { CZ.cat = ''; B.custom(b.dataset.t); }, look: b => { look({ [b.dataset.k]: b.dataset.x }); render(); B.custom(); }, hue: b => { look({ hue: b.dataset.h === '' ? null : +b.dataset.h, k: +b.dataset.s }); B.custom(); },
  cznav: b => { CZ.nav = b.dataset.n; B.custom(); }, navicon: b => { look({ nav: { ...Look.now.nav, [CZ.nav]: b.dataset.i } }); navIcons(); B.custom(); }, homesec: b => { const x = b.dataset.x, h = Look.now.hide; look({ hide: h.includes(x) ? h.filter(y => y !== x) : [...h, x] }); render(); b.setAttribute('aria-checked', !Look.now.hide.includes(x)); },
  lookreset: () => { const old = Look.now, back = () => { look(old); navIcons(); render(); if ($('#cz')) B.custom(); }; shut(); look(Look.clean(null)); navIcons(); render(); undoBuf = back; toast('กลับเป็นค่าเริ่มต้นแล้ว', true); },
  foldset: b => foldEdit({ [b.dataset.k]: b.dataset.i }), foldno: () => foldEdit(null), foldlook: b => B.fold([b.dataset.f]),
  czcat: b => { CZ.cat = b.dataset.cat; B.custom(); }, catset: b => { catEdit(x => { x.c = b.dataset.i; }); B.custom(); }, caticon: b => { catEdit(x => { x.ic = b.dataset.i; }); B.custom(); },
  catnew: () => { const id = 'c' + Date.now().toString(36); CZ.cat = id; cfg.update(c => { c.cats.push({ id, n: 'หมวดใหม่', ic: 'spark', c: Look.CCOL[c.cats.length % 10] }); }); rebuild(); render(); B.custom(); $('#catname').select(); },
  catdel: () => { const id = CZ.cat; if (catUsed(id)) return; shut(); CZ.cat = ''; const o = cfg.data.cats.find(c => c.id === id), i = cfg.data.cats.indexOf(o); setCfg(c => { c.cats = c.cats.filter(x => x.id !== id); }, `ลบหมวด “${o.n}” แล้ว`, c => { c.cats.splice(i, 0, o); }); },
  tone: b => melt(() => { S.tone = b.dataset.t; setTimeout(Mini.tone); try { localStorage.setItem('bellibus-tone', S.tone); } catch (_) { /* จำโทนสีไม่ได้ แต่ใช้ได้ในรอบนี้ */ } render(); B.custom(); }),
  names: b => namer.open(b.dataset.to === '0' ? 0 : b.dataset.to), namesub: () => namer.sub(), nameon: b => namer.toggle(+b.dataset.i), nameok: () => namer.ok(),
  ...Mail.actions, ...more.A,
  asktry: b => { S.q = $('#q').value = b.textContent; $('#qx').hidden = false; S.lim = 120; render(true); deepSoon(0); }, askoff: b => { const k = b.dataset.k, o = asked.off; asked.off = o.includes(k) ? o.filter(x => x !== k) : [...o, k]; S.lim = 120; render(true); deepSoon(0); },
  clearq: () => { S.q = ''; $('#q').value = ''; $('#qx').hidden = true; seek(); render(true); $('#q').focus(); },
  endq: () => { const f = S.from || { v: 'files' }; $('#q').blur(); go(f.v, { dir: f.dir || 0, cat: f.cat || null, set: f.set || null }); $('#main').scrollTop = f.y || 0; },
  hit: b => { const c = hits[b.dataset.i]; if (c) { $('#q').blur(); A[c.a]({ dataset: c.d || {} }); } }, totab: b => { const { v, t } = b.dataset; S.tab[v] = t; go(v, { dir: 0, cat: null }); }, resoft: () => { toast('กำลังเทียบกับ Drive', 0, 1); sync(true); }
};
Object.assign(A, news.acts, { sum: () => { S.tab.sum = 'all'; S.od = 0; go('sum', { dir: 0, cat: null }); } }, sum.acts, rot.acts, outs.acts, decor.acts, Push.acts, down.acts, grab.acts, { downdir: b => doIt('down', [b.dataset.to]), pushfile: (b, id) => { const n = by(id); shut(); if (n) n.t === 'folder' ? go('files', { dir: n.id, cat: null }) : view(n); } }); Object.assign(A, sets.A, { set1: b => { S.setUp = S.v === 'sets'; sets.A.set1(b); } });
/* โหมดโฟกัส (focus.js) เป็นหน้าหนึ่งของแอป แต่ไม่มีปุ่มในเมนูหลัก เข้าจากปุ่มในห้อง */
const focus = DeskFocus.createFocus({ tell: Mini.note, esc, icon: ic, toast, fail, need, cfg, can: () => !READONLY && !!cfg.data, signed: () => Auth.left() > 0, fresh: Auth.fresh, room: () => room(), pet: () => pet, calm: () => calm.matches, an, music: () => Music.on, quiet: () => !Sfx.on, shown: () => S.v === 'focus' && $('#gate').hidden });
V.focus = focus.page; TAB.focus = []; TITLE.focus = 'โฟกัส'; SUB.focus = 'ทำไปด้วยกันทีละรอบ'; Object.assign(A, focus.acts);
/* สวนของจิบิ (garden.js) เข้าจากปุ่มในห้องเหมือนโหมดโฟกัส */
I.drop = '<path d="M12 3.500c3.500 4.200 6 7.300 6 10.500a6 6 0 0 1-12 0c0-3.200 2.500-6.300 6-10.500z"/>';
const garden = DeskGarden.createGarden({ sound: Sfx.play, icon: ic, toast, fail, dlg, shut, an, cfg, can: () => !READONLY && !!cfg.data, fresh: Auth.fresh, room: () => room(), pet: () => pet, calm: () => calm.matches, focusing: () => focus.working, shown: () => S.v === 'garden' && $('#gate').hidden, tab: () => S.tab.garden, go: t => { S.tab.garden = t || 'grow'; go('garden'); } });
V.garden = garden.page; TAB.garden = garden.TABS; TITLE.garden = 'สวนของจิบิ'; SUB.garden = 'ปลูกทีละต้น ไม่ต้องรีบ'; Object.assign(A, garden.acts);
document.addEventListener('click', e => { if (e.target.id === 'q' && S.v !== 'search') { seek(); render(true, 'fade'); } const b = e.target.closest('[data-act]'); if (b && !b.disabled) { const it = b.closest('[data-id]'); A[b.dataset.act](b, it && it.dataset.id); } else if (e.target === D() && !D().querySelector('input,textarea')) shut(); });
document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.closest('.pieces')) i.hidden = true; else if (i.tagName === 'IMG' && i.closest('#main .fi')) more.lost(i); }, true); // ไม่มีรูปย่อ ใช้ชื่ออย่างเดียว
document.addEventListener('contextmenu', e => { const i = e.target.closest('#main .it[data-id]'); if (i && S.v !== 'archive' && by(i.dataset.id)) { e.preventDefault(); B.menu(by(i.dataset.id)); } });
document.addEventListener('change', e => { const v = e.target.value; if (more.change(e.target) || rot.change(e.target) || grab.change(e.target)) return; if (e.target.id === 'foldc') foldEdit({ c: v }); if (e.target.dataset.tint) { wear[e.target.dataset.tint] = v; saveWear(); } if (e.target.dataset.pn) nameSet({ [e.target.dataset.pn]: v }); if (e.target.id === 'catname' && v.trim()) catEdit(x => { x.n = v.trim(); }); if (e.target.id === 'mename') { cfg.update(c => { c.me = v.trim(); }); rebuild(); render(); } if (e.target.id === 'hue') B.custom(); if (/^f?sort$/.test(e.target.dataset.ch)) { S[e.target.dataset.ch] = e.target.value; render(); } if (e.target.id === 'file' && e.target.files.length) { shut(); upload(plain(e.target.files)); e.target.value = ''; } if (e.target.id === 'folder' && e.target.files.length) { B.updir(picked(e.target.files)); e.target.value = ''; } });
document.addEventListener('input', e => { const t = e.target;
  if (t.id === 'q' && grab.hit(t.value)) { const v = t.value; t.value = S.q = ''; $('#qx').hidden = true; if (S.v === 'search') A.endq(); return grab.take(v); }
  if (t.id === 'q') { S.q = t.value; $('#qx').hidden = !S.q; seek(); S.sel = []; S.lim = 120; render(true); deepSoon(); }
  if (t.id === 'setfind') sets.typed(t.value); if (t.id === 'setname') sets.named(t.value);
  if (t.id === 'vol') Music.vol(+t.value);
  if (t.id === 'hue') look({ hue: +t.value, k: 1 });
  if (t.id === 'say') { look({ say: t.value }); const e = $('.say'); if (e) { e.textContent = saying(); e.hidden = !saying(); } }
  if (t.id === 'ffind') { ctx.f = t.value; pk(); } if (t.id === 'pkname') ctx.nm = t.value;
  if (t.id === 'fname' && ctx.id && $('#hint')) { const r = NAMING(by(ctx.id)); if (r) $('#hint').textContent = (r[0].test(t.value) ? 'ตรงรูปแบบของโฟลเดอร์แล้ว: ' : 'ยังไม่ตรงรูปแบบของโฟลเดอร์ แต่บันทึกได้: ') + r[1]; } });
document.addEventListener('submit', e => { e.preventDefault(); const k = e.target.dataset.form, er = $('#err'); if (k === 'link') return grab.submit(); if (k === 'set') return sets.submit(); if (k === 'pknew') return pkMake(); if (/^(share|talk|info)$/.test(k)) return more.submit(k, e.target);
  if (k === 'gnew') { const v = $('#fname').value.trim(), ids = $$('#dlg [name=gf]:checked').map(x => x.value); if (!v) return er.textContent = 'ใส่ชื่อก่อน'; if (!ids.length) return er.textContent = 'เลือกอย่างน้อยหนึ่งไฟล์'; if (kids(0).some(n => n.t === 'folder' && n.n === v)) return er.textContent = 'มีโฟลเดอร์ชื่อนี้ที่ชั้นบนสุดแล้ว ใช้ชื่ออื่น'; shut(); return newHome(v, ids, ctx.pic); }
  if (k === 'rename' || k === 'mk') { const v = $('#fname').value.trim(); if (!v) return er.textContent = 'ใส่ชื่อก่อน';
    if (k === 'rename') { shut(); rename(ctx.id, v); }
    else { const l = S.v === 'files' && by(S.dir), M = { folder: 'folder', doc: 'document', sheet: 'spreadsheet', slide: 'presentation', form: 'form' }, t = ctx.t; shut(); make('สร้าง', `“${v}”`, () => ops.make(v, 'application/vnd.google-apps.' + M[t], real(l ? l.id : 0)), l ? null : S.v === 'files' && S.cat !== 'sys' && S.cat || null); } } });
/* ลากวาง: ไฟล์ในแอป -> โฟลเดอร์หรือหมวด · ไฟล์จากเครื่อง -> เพิ่มเข้าที่เปิดอยู่ */
let drag = null; const spot = e => { const t = e.target.closest && e.target.closest('.it[data-id],.cat,.setc[data-set]'); return t && (t.matches('.cat,.setc') || by(t.dataset.id).t === 'folder' && !drag.includes(t.dataset.id)) ? t : null; };
document.addEventListener('dragstart', e => { const i = e.target.closest('.it[data-id]'); if (i) { drag = S.sel.includes(i.dataset.id) ? [...S.sel] : [i.dataset.id]; e.dataTransfer.setData('text/plain', ''); e.dataTransfer.effectAllowed = 'move'; } });
document.addEventListener('dragover', e => { e.preventDefault(); $$('.drop').forEach(x => x.classList.remove('drop')); if (drag) { const t = spot(e); if (t) t.classList.add('drop'); } else if (e.dataTransfer.types.includes('Files')) $('#dropmsg').hidden = false; });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) $('#dropmsg').hidden = true; });
document.addEventListener('dragend', () => { drag = null; $$('.drop').forEach(x => x.classList.remove('drop')); });
document.addEventListener('drop', e => { e.preventDefault(); $('#dropmsg').hidden = true; if (drag) { const t = spot(e), ids = drag; drag = null; if (t) { if (t.dataset.set) sets.put(t.dataset.set, ids); else if (!t.matches('.cat')) moveTo(ids, t.dataset.id); else if (t.dataset.cat === 'sys') toast('ยังไม่ได้ใส่หมวด: หมวดระบบล็อกไว้'); else setCat(ids, t.dataset.cat); } } else dropped(e.dataTransfer); });
/* นิ้ว: ปัดขวาในโฟลเดอร์ = ย้อนกลับ หน้าจอตามนิ้ว · ลากแผ่นลง = ปิด */
let g = null;
document.addEventListener('touchstart', e => { const t = e.touches[0], hd = e.target.closest('#dlg .grab,#dlg .dh'), m = e.target.closest('#main'); g = null;
  if (e.touches.length > 1 || wide.matches) return; if (hd) g = { k: 'sheet', el: D() }; else if (m && /^(files|sets|shared|out|sum)$/.test(S.v) && depth()) g = { k: 'back', el: m }; if (g) Object.assign(g, { x: t.clientX, y: t.clientY, d: 0, lt: e.timeStamp, v: 0 }); }, { passive: true });
document.addEventListener('touchmove', e => { if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
  if (!g.on) { if (Math.hypot(dx, dy) < 9) return; if (g.k === 'back' ? dx < Math.abs(dy) * 1.4 : dy < 0) return g = null; g.on = true; g.el.style.willChange = 'transform'; }
  const d = Math.max(0, g.k === 'back' ? dx : dy); g.v = (d - g.d) / Math.max(1, e.timeStamp - g.lt); g.d = d; g.lt = e.timeStamp; if (e.cancelable) e.preventDefault(); g.el.style.transform = g.k === 'back' ? `translate3d(${d}px,0,0)` : `translate3d(0,${d}px,0)`; }, { passive: false });
const lift = () => { const q = g; g = null; if (!q || !q.on) return; const el = q.el; el.style.willChange = ''; const far = q.d > (q.k === 'back' ? el.clientWidth : el.clientHeight) * .35 || q.v > .5 && q.d > 30;
  if (far && q.k === 'sheet') return shut(); const tr = el.style.transform; el.style.transform = ''; if (far) return back(q.d); an(el, [{ transform: tr }, { transform: 'none' }], 420); };
document.addEventListener('touchend', lift); document.addEventListener('touchcancel', lift);
$('#dlg').addEventListener('close', placePet); for (const k of ['#view', '#mview']) $(k).addEventListener('close', () => Sfx.play('back'));
$('#dlg').addEventListener('cancel', e => { e.preventDefault(); shut(); });
document.addEventListener('keydown', e => {
  const open = $('dialog[open]') || !$('#gate').hidden, inq = e.target.id === 'q'; if (open || e.isComposing) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' || e.key === '/' && !e.target.closest('input,textarea,select')) { e.preventDefault(); return A.find(); }
  if (e.key === 'Escape') return S.v === 'search' ? A.endq() : !e.target.closest('input') && /^(files|sets|shared|out|sum)$/.test(S.v) && depth() ? back() : 0;
  if (S.v !== 'search') return; const rows = $$('#main :is(.hit,.it .open)'), at = rows.indexOf(document.activeElement);
  if (inq && e.key === 'Enter') { if (!wide.matches) e.target.blur(); else if (S.q.trim() && rows[0]) rows[0].click(); }
  if (/^Arrow(Up|Down)$/.test(e.key) && (inq || at >= 0)) { e.preventDefault(); const k = at + (e.key === 'ArrowDown' ? 1 : -1); (k < 0 ? $('#q') : rows[Math.min(k, rows.length - 1)] || $('#q')).focus(); } });
document.addEventListener('touchmove', e => { const q = $('#q'); if (document.activeElement === q && e.target.closest('#main')) q.blur(); }, { passive: true }); // เลื่อนดูผลแล้วแป้นพิมพ์หลบให้
const fit = new ResizeObserver(() => { shape(); wave(); }); fit.observe($('#app'));
wide.addEventListener('change', () => render());
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (NAV.some(n => n[0] === h) && h !== S.v) go(h, { dir: 0, cat: null }); });

/* ---------- เริ่ม ---------- */
$('#nav').insertAdjacentHTML('beforeend', NAV.map(n => `<button data-act="go" data-v="${n[0]}" aria-label="${n[2]}"><span class="dot">${ic(n[1])}</span><span class="lb">${n[2]}</span>${n[0] === 'inbox' ? '<span class="bdg num"></span>' : n[0] === 'mail' ? '<span class="bdg num" id="mailn" hidden></span>' : ''}</button>`).join(''));
navIcons(); $$('[data-ic]').forEach(e => e.insertAdjacentHTML('afterbegin', ic(e.dataset.ic)));
const gate = (h, t, b = '') => { const g = $('#gate'), c = !b && !g.hidden && g.querySelector('.load3:not(.bygone)'); g.hidden = false; if (c) { c.querySelector('h1').innerHTML = h; c.querySelector('p').innerHTML = t; return; }
  const o = g.querySelector('.card:not(.bygone)'); g.querySelectorAll('.bygone').forEach(e => e.remove()); if (o && o.offsetWidth) { const s = { left: o.offsetLeft + 'px', top: o.offsetTop + 'px', width: o.offsetWidth + 'px' }; o.classList.add('bygone'); o.inert = true; Object.assign(o.style, s, { position: 'absolute' }); Move.drop(an(o, [{ opacity: 1 }, { opacity: 0 }], 200, { easing: 'ease', fill: 'forwards' }), o); } else if (o) o.remove();
  g.insertAdjacentHTML('afterbegin', `<div class="card${b ? '' : ' load3'}">${b ? star : film.html('dig')}<h1>${h}</h1><p class="mute">${t}</p>${b || '<div class="dots3"><i></i><i></i><i></i></div>'}</div>`); if (o) Move.enter(g.firstElementChild, { transform: 'translateY(14px)' }, 460, 120); };
const loginBtn = '<button class="btn" data-act="login">เข้าสู่ระบบด้วย Google</button>';
const login = () => { const p = Auth.ask(); gate('รอ Google สักครู่', 'ยืนยันในหน้าต่างที่เด้งขึ้นมา', loginBtn); p.then(boot, e => gate('ยังเข้าไม่ได้', esc(e.message), loginBtn)); };
/* โหลดเฉพาะที่เปลี่ยน แล้ววาดใหม่เมื่อมีอะไรต่างจากเดิม */
async function sync(loud) { const had = new Set(inbox().map(n => n.id)); try { const [ch] = await loading(Promise.all([idx.sync(), cfg.reload().then(v => { if (v && !working) { rebuild(); if (!D().open) render(); } })])); S.at = Date.now(); if (ch && !working) { rebuild(); render(); if (inbox().some(n => !had.has(n.id))) Sfx.play('news'); } arrive(); if (loud) toast('รายการตรงกับ Drive แล้ว'); } catch (e) { fail(e, 'เทียบกับ Drive ไม่ได้: '); } }
const snap = DeskStore.createSnap({ drive, folder: () => cfg.data.sys.system });
/* เก็บสำเนารายการไว้ใน Drive เงียบๆ พลาดก็ไม่กระทบการใช้งาน */
const keepSnap = async () => { if (READONLY || working || Auth.left() < 60000) return; try { await snap.keep(idx.dump); } catch (e) { console.warn('เก็บสำเนารายการไฟล์ไม่ได้', e); } };
async function boot() {
  try {
    gate('กำลังเปิดโต๊ะทำงาน', 'กำลังดูว่ามีอะไรเปลี่ยนบ้าง'); ACC = await drive.about(); const [had] = await Promise.all([idx.open(ACC.user.emailAddress), cfg.load()]);
    ops = createOps({ drive, config: () => cfg.data, rootId: idx.rootId });
    if (!cfg.data) READONLY = 'ยังไม่พบไฟล์ค่าของแอปใน Drive'; else try { ops.ready(); READONLY = ''; } catch (e) { READONLY = e.message; }
    let fast = had; if (!had && !READONLY) { gate('กำลังเปิดโต๊ะทำงาน', 'กำลังดึงรายการไฟล์ที่จำไว้ใน Drive'); try { fast = idx.adopt(await snap.load()); } catch (e) { if (e.status === 401) throw e; console.warn('อ่านสำเนารายการไฟล์ไม่ได้', e); } }
    if (!fast) await idx.sync(n => gate('กำลังอ่านรายการไฟล์ทั้ง Drive', `พบแล้ว ${n.toLocaleString('th-TH')} รายการ เปิดหน้านี้ค้างไว้จนเสร็จ ครั้งต่อไปแอปจะจำรายการนี้ไว้ให้`)); S.at = fast ? 0 : Date.now();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); setTimeout(keepSnap, 6000);
    rebuild(); const h = location.hash.slice(1); if (V[h] && h !== 'search') S.v = h; $('#gate').hidden = calmNext = true; render(true); an($('#body'), [{ transform: 'translateY(26px) scale(.97)' }, { transform: 'none' }], 700, { easing: EASE }); an($('#rail'), [{ transform: wide.matches ? 'translateX(-40px)' : 'translateY(60px)' }, { transform: 'none' }], 700, { easing: EASE }); focus.open(); if (document.fonts) document.fonts.ready.then(shape); if (fast) sync(); else arrive(); Mail.check(true); Push.take(); Push.start(); if (!pet && !petErr) setTimeout(wakePet, 250); setTimeout(film.warm, 3000);
  } catch (e) { console.error(e); if (e.status === 401) Auth.drop(); gate('เปิดไม่สำเร็จ', esc(e.message), loginBtn); }
}
Push.listen(() => $('#gate').hidden);
document.addEventListener('visibilitychange', () => { if (document.hidden) keepLook(); else if ($('#gate').hidden) Push.take(); if (!document.hidden && $('#gate').hidden && !working && Date.now() - S.at > 60000 && Auth.left() > 0) sync(); else if (!document.hidden && $('#gate').hidden && Auth.left() <= 0) need(); });
setInterval(() => { if (!$('#gate').hidden) return; if (Auth.left() <= 0) need(); else if (Auth.left() < 3e5) Auth.quiet(); }, 30000);
/* ไปทำงานในหน้าต่างอื่น: หยุดลวดลายที่ขยับตลอด (motion.css) ส่วนจิบิหยุดเองใน chibi.js */
for (const e of ['focus', 'blur']) addEventListener(e, () => document.documentElement.classList.toggle('away', !document.hasFocus()));
addEventListener('beforeunload', e => { keepLook(); if (working || cfg.dirty) e.preventDefault(); });
faces(); render(true); if (!CID) gate('ยังตั้งค่าไม่เสร็จ', 'ยังไม่ได้ใส่รหัสแอปจาก Google Cloud', ' '); else if (Auth.left() > 0) boot(); else { const hi = () => gate(DeskSplash.mark(), 'โต๊ะทำงานสำหรับ Google Drive ของคุณ', loginBtn); hi(); Auth.keep.opened.then(async () => { if (!Auth.keep.on) return; gate('กำลังเข้าสู่ระบบ', 'เครื่องนี้จำการล็อกอินไว้แล้ว'); if (await Auth.quiet(true)) boot(); else hi(); }); }
}
