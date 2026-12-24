/* store.js — รายการไฟล์ทั้ง Drive ที่จำไว้ในเครื่อง (IndexedDB) และแปลงเป็นข้อมูลที่หน้าจอใช้
   ใช้แสดงและค้นหาเท่านั้น การอนุญาตให้แก้ไฟล์ตรวจกับ Drive สดใน drive.js เสมอ
   localStorage/IndexedDB ใช้ร่วมกับทุกเว็บใต้ <ชื่อ>.github.io เดียวกัน จึงห้ามเก็บ token ที่นี่ และล้างเมื่อออกจากระบบ */
(function (root) {
const FOLDER = 'application/vnd.google-apps.folder', G = 'application/vnd.google-apps.';
function kind(f) {
  const m = f.mimeType || '', n = f.name || '';
  if (m === FOLDER) return 'folder'; if (m === G + 'document') return 'doc'; if (m === G + 'spreadsheet') return 'sheet'; if (m === G + 'presentation') return 'slide'; if (m === G + 'form') return 'form';
  if (/pdf$/.test(m)) return 'pdf'; if (m.startsWith('image/')) return 'image'; if (m.startsWith('video/')) return 'video'; if (m.startsWith('audio/')) return 'audio';
  if (/spreadsheet|excel|csv/.test(m) || /\.(xlsx?|csv)$/i.test(n)) return 'sheet'; if (/presentation|powerpoint/.test(m) || /\.pptx?$/i.test(n)) return 'slide';
  if (/word|text\//.test(m) || /\.docx?$/i.test(n)) return 'word'; if (/zip|rar|7z|compressed/.test(m)) return 'zip'; return 'file';
}
/** raw: Map ของไฟล์จาก Drive   คืนเฉพาะของที่ไล่จากชั้นบนสุดลงมาถึงได้ · ของในคลังเก็บชี้ p ไปที่เดิม */
function build(raw, cfg, rootId) {
  const c = cfg || {}, sys = c.sys || {}, locks = c.locks || {}, lockIds = new Set([...(locks.trees || []), ...(locks.items || [])]), pins = new Set(c.pins || []), main = c.main || {}, fileCat = c.fileCat || {};
  const ch = new Map(); raw.forEach(f => { if (f.trashed) return; const p = f.parents && f.parents[0]; if (p) ch.has(p) ? ch.get(p).push(f) : ch.set(p, [f]); });
  const nodes = [], map = new Map(), kids = new Map(), holds = new Set();
  const add = (f, p, up, arch) => {
    const own = f.ownedByMe ? 'me' : (f.owners && f.owners[0] && f.owners[0].displayName) || 'คนอื่น', t = kind(f), lk = !!(up && up.lk) || lockIds.has(f.id);
    const n = { id: f.id, t, n: f.name, p, mb: (+f.size || 0) / 1e6, at: Date.parse(f.modifiedTime) || 0, own, lk, ia: !!arch || !!(up && up.ia), star: f.starred || pins.has(f.id) ? 1 : 0, md5: f.md5Checksum, url: f.webViewLink, main: f.id in main };
    if (arch) n.arch = arch; const cat = fileCat[f.id] || main[f.id] || (p === 0 ? (lk ? 'sys' : t === 'folder' ? 'unsure' : null) : null); if (cat && p === 0) n.cat = cat;
    nodes.push(n); map.set(f.id, n); kids.has(p) ? kids.get(p).push(n) : kids.set(p, [n]);
    if (lockIds.has(f.id) || n.main) for (let x = map.get(p); x && !holds.has(x.id); x = map.get(x.p)) holds.add(x.id);
    return n;
  };
  const down = (id, up) => { const st = [[id, up]]; while (st.length) { const [i, u] = st.pop(); (ch.get(i) || []).forEach(f => { if (f.id === sys.home || map.has(f.id)) return; const n = add(f, i === rootId ? 0 : i, u); if (n.t === 'folder') st.push([f.id, n]); }); } };
  down(rootId, null);
  (ch.get(sys.archive) || []).forEach(f => { if (map.has(f.id)) return; const pr = f.properties || {}, o = pr.drivedeskFrom; const n = add(f, o && map.has(o) && !map.get(o).ia ? o : 0, null, +pr.drivedeskAt || Date.parse(f.modifiedTime) || 1); if (n.t === 'folder') down(f.id, n); });
  return { nodes, map, kids, holds, live: nodes.filter(n => !n.ia) };
}

/* ---------- IndexedDB: ถ้าเครื่องไม่ให้ใช้ แอปยังทำงานได้ แค่ต้องโหลดใหม่ทุกครั้ง ---------- */
const open = () => new Promise((ok, no) => { const r = indexedDB.open('bellibus-drivedesk', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function idb(mode, fn) { const d = await open(); try { return await new Promise((ok, no) => { const t = d.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } }
const cache = {
  get: () => idb('readonly', s => s.get('index')).catch(e => { console.warn('อ่านรายการที่จำไว้ไม่ได้', e); return null; }),
  put: v => idb('readwrite', s => s.put(v, 'index')).catch(e => console.warn('จำรายการไว้ในเครื่องไม่ได้', e)),
  clear: () => idb('readwrite', s => s.clear())
};

/** โหลดครั้งแรกทั้ง Drive ครั้งต่อไปขอเฉพาะที่เปลี่ยน */
function createIndex({ drive, store = cache }) {
  let raw = new Map(), token = null, rootId = null, email = null, busy = null;
  const save = () => store.put({ v: 2, email, rootId, token, files: [...raw.values()] });
  const put = f => f.trashed ? raw.delete(f.id) : raw.set(f.id, f);
  async function full(on) { const t = await drive.startToken(), a = await drive.listAll('trashed = false', on); raw = new Map(a.map(f => [f.id, f])); token = t; await delta(); }
  async function delta() { const r = await drive.changes(token); r.changes.forEach(c => { if (!c.fileId) return; c.removed || !c.file ? raw.delete(c.fileId) : put(c.file); }); token = r.token || token; await save(); return r.changes.length; }
  return {
    get raw() { return raw; }, get rootId() { return rootId; }, put: f => { put(f); }, save,
    async open(who) { const c = await store.get(); if (c && c.v === 2 && c.email === who && c.token) { ({ token, rootId } = c); email = who; raw = new Map(c.files.map(f => [f.id, f])); return true; } email = who; rootId = (await drive.get('root')).id; return false; },
    sync(on) { return busy ||= (async () => { try { if (!token) { await full(on); return true; } try { return await delta() > 0; } catch (e) { if (e.status !== 400 && e.status !== 410) throw e; await full(on); return true; } } finally { busy = null; } })(); },
    reset() { token = null; }, async forget() { raw = new Map(); token = null; await store.clear(); }
  };
}

/** ค่าจากไฟล์ของแอปไปลงหน้าจอหลายจุด กรองอักขระที่เป็นโค้ดออกตั้งแต่ตรงนี้ */
function view(cfg, icons) {
  const s = x => String(x == null ? '' : x).replace(/[<>&"'`]/g, ''), re = (a, f) => { try { return new RegExp(a, f || ''); } catch (_) { return null; } };
  const cats = (cfg && cfg.cats || []).map(c => ({ id: s(c.id), n: s(c.n), ic: icons[c.ic] ? c.ic : 'folder', c: /^#[0-9a-f]{6}$/i.test(c.c) ? c.c : '#6d84a4' }));
  if (!cats.some(c => c.id === 'unsure')) cats.push({ id: 'unsure', n: 'ยังไม่แน่ใจ', ic: 'help', c: '#6d84a4' });
  if (!cats.some(c => c.id === 'sys')) cats.push({ id: 'sys', n: 'โฟลเดอร์ระบบ', ic: 'lock', c: '#6d84a4' });
  return { cats, me: s(cfg && cfg.me),
    rules: (cfg && cfg.rules || []).map(r => [re(r.re, r.flags), s(r.label), r.cat, r.to || null]).filter(r => r[0] && cats.some(c => c.id === r[2])),
    naming: (cfg && cfg.naming || []).map(r => [re(r.path), re(r.re), s(r.hint)]).filter(r => r[0] && r[1]) };
}
const X = { build, kind, createIndex, view, cache };
if (typeof module !== 'undefined') module.exports = X; else root.DeskStore = X;
})(typeof window === 'undefined' ? globalThis : window);
