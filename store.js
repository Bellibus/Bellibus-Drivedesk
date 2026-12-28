/* store.js — รายการไฟล์ทั้ง Drive ที่จำไว้ในเครื่อง (IndexedDB) และแปลงเป็นข้อมูลที่หน้าจอใช้
   ใช้แสดงและค้นหาเท่านั้น การอนุญาตให้แก้ไฟล์ตรวจกับ Drive สดใน drive.js เสมอ
   localStorage/IndexedDB ใช้ร่วมกับทุกเว็บใต้ <ชื่อ>.github.io เดียวกัน จึงห้ามเก็บ token ที่นี่ และล้างเมื่อออกจากระบบ */
(function (root) {
const FOLDER = 'application/vnd.google-apps.folder', G = 'application/vnd.google-apps.';
/* ทำงานอยู่ได้โดยไม่มีใครเปิด เช่น สคริปต์ เว็บ และแบบฟอร์ม จึงไม่ตัดสินจากเวลาที่ไม่ได้แตะ */
const LIVE = /^application\/vnd\.google-apps\.(script|site|form)$/;
function kind(f) {
  const m = f.mimeType || '', n = f.name || '';
  if (m === FOLDER) return 'folder'; if (m === G + 'shortcut') return 'link'; if (m === G + 'document') return 'doc'; if (m === G + 'spreadsheet') return 'sheet'; if (m === G + 'presentation') return 'slide'; if (m === G + 'form') return 'form';
  if (/pdf$/.test(m)) return 'pdf'; if (m.startsWith('image/')) return 'image'; if (m.startsWith('video/')) return 'video'; if (m.startsWith('audio/')) return 'audio';
  if (/spreadsheet|excel|csv/.test(m) || /\.(xlsx?|csv)$/i.test(n)) return 'sheet'; if (/presentation|powerpoint/.test(m) || /\.pptx?$/i.test(n)) return 'slide';
  if (/word|text\//.test(m) || /\.docx?$/i.test(n)) return 'word'; if (/zip|rar|7z|compressed/.test(m)) return 'zip'; return 'file';
}
/** raw: Map ของไฟล์จาก Drive   คืนเฉพาะของที่ไล่จากชั้นบนสุดลงมาถึงได้ · ของในคลังเก็บชี้ p ไปที่เดิม */
function build(raw, cfg, rootId, more) {
  const c = cfg || {}, sys = c.sys || {}, locks = c.locks || {}, lockIds = new Set([...(locks.trees || []), ...(locks.items || [])]), pins = new Set(c.pins || []), main = c.main || {}, fileCat = c.fileCat || {};
  const ch = new Map(); raw.forEach(f => { if (f.trashed) return; const p = f.parents && f.parents[0]; if (p) ch.has(p) ? ch.get(p).push(f) : ch.set(p, [f]); });
  const nodes = [], map = new Map(), kids = new Map(), holds = new Set();
  const add = (f, p, up, arch) => {
    const own = f.ownedByMe ? 'me' : (f.owners && f.owners[0] && f.owners[0].displayName) || 'คนอื่น', t = kind(f), lk = !!(up && up.lk) || lockIds.has(f.id);
    const n = { id: f.id, t, n: f.name, p, mb: (+f.size || 0) / 1e6, at: Date.parse(f.modifiedTime) || 0, own, lk, ia: !!arch || !!(up && up.ia), star: f.starred || pins.has(f.id) ? 1 : 0, up: Date.parse(f.createdTime) || 0, tc: Math.max(Date.parse(f.createdTime) || 0, Date.parse(f.viewedByMeTime) || 0), md5: f.md5Checksum, url: f.webViewLink };
    if (LIVE.test(f.mimeType)) n.run = 1; if (f.sharedWithMeTime) n.sh = Date.parse(f.sharedWithMeTime) || 1; if (f.shared) n.pub = 1; if (t === 'link') { const d = f.shortcutDetails || {}; n.to = d.targetId; n.tt = kind({ mimeType: d.targetMimeType, name: f.name }); }
    if (arch) n.arch = arch;
    const cat = fileCat[f.id] || main[f.id] || (p === 0 ? (lk ? 'sys' : t === 'folder' ? 'unsure' : null) : null); if (cat && p === 0) n.cat = cat;
    nodes.push(n); map.set(f.id, n); kids.has(p) ? kids.get(p).push(n) : kids.set(p, [n]);
    if (lockIds.has(f.id)) for (let x = map.get(p); x && !holds.has(x.id); x = map.get(x.p)) holds.add(x.id);
    return n;
  };
  const down = (id, up) => { const st = [[id, up]]; while (st.length) { const [i, u] = st.pop(); (ch.get(i) || []).forEach(f => { if (f.id === sys.home || map.has(f.id)) return; const n = add(f, i === rootId ? 0 : i, u); if (n.t === 'folder') st.push([f.id, n]); }); } };
  down(rootId, null);
  (ch.get(sys.archive) || []).forEach(f => { if (map.has(f.id)) return; const pr = f.properties || {}, o = pr.drivedeskFrom; const n = add(f, o && map.has(o) && !map.get(o).ia ? o : 0, null, +pr.drivedeskAt || Date.parse(f.modifiedTime) || 1); if (n.t === 'folder') down(f.id, n); });
  /* ของที่คนอื่นแชร์มาและไม่ได้อยู่ใต้ชั้นบนสุดของเรา (x) แยกจาก nodes จึงไม่ปนกับรอจัด เก็บกวาด และหมวด  more = ของในโฟลเดอร์ที่แชร์ซึ่งโหลดเมื่อเปิด */
  const own = nodes.length, all = new Map([...(more || []), ...raw]), ch2 = new Map(); all.forEach(f => { const p = f.parents && f.parents[0]; if (!f.trashed && p && !map.has(f.id)) ch2.has(p) ? ch2.get(p).push(f) : ch2.set(p, [f]); });
  const side = (f, p) => { const n = add(f, p, null); n.x = 1; delete n.cat; const k = kids.get(p); k.pop(); return n; }, walk = n => { const st = [n]; while (st.length) { const u = st.pop(); if (u.t !== 'folder') continue; (ch2.get(u.id) || []).forEach(f => { if (map.has(f.id)) return; const c = side(f, u.id); kids.get(u.id).push(c); st.push(c); }); } };
  const tops = [...all.values()].filter(f => !f.trashed && !f.ownedByMe && f.sharedWithMeTime && !map.has(f.id) && !(f.parents && f.parents[0] === sys.home)), inTop = new Set(tops.map(f => f.id));
  tops.filter(f => !(f.parents && inTop.has(f.parents[0]))).forEach(f => { if (!map.has(f.id)) walk(side(f, 0)); }); [...(more || new Map()).values()].forEach(f => { if (!map.has(f.id) && !f.trashed && f.id !== rootId && !f.ownedByMe) walk(side(f, 0)); });
  const ext = nodes.splice(own); if (kids.has(0) && !kids.get(0).length) kids.delete(0);
  return { nodes, map, kids, holds, ext, live: nodes.filter(n => !n.ia), shared: [...map.values()].filter(n => n.sh && n.own !== 'me' && !n.ia).sort((a, b) => b.sh - a.sh) };
}

/* ---------- IndexedDB: ถ้าเครื่องไม่ให้ใช้ แอปยังทำงานได้ แค่ต้องโหลดใหม่ทุกครั้ง ---------- */
const open = () => new Promise((ok, no) => { const r = indexedDB.open('bellibus-drivedesk', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function idb(mode, fn) { const d = await open(); try { return await new Promise((ok, no) => { const t = d.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } }
const cache = {
  get: () => idb('readonly', s => s.get('index')).catch(e => { console.warn('อ่านรายการที่จำไว้ไม่ได้', e); return null; }),
  put: v => idb('readwrite', s => s.put(v, 'index')).catch(e => console.warn('จำรายการไว้ในเครื่องไม่ได้', e)),
  clear: () => idb('readwrite', s => s.clear())
};

/* รุ่นของดัชนี เพิ่มเมื่อ FIELDS ใน drive.js เปลี่ยน เครื่องที่มีรุ่นเก่าจะอ่านรายชื่อใหม่หนึ่งครั้ง */
const V = 4, VIEWS = 6 * 36e5;
/** โหลดครั้งแรกทั้ง Drive ครั้งต่อไปขอเฉพาะที่เปลี่ยน */
function createIndex({ drive, store = cache }) {
  let raw = new Map(), token = null, seenAt = 0, rootId = null, email = null, busy = null;
  const save = () => store.put({ v: V, email, rootId, token, seenAt, files: [...raw.values()] });
  const put = f => f.trashed ? raw.delete(f.id) : raw.set(f.id, f);
  async function full(on) { const now = Date.now(), t = await drive.startToken(), a = await drive.listAll('trashed = false', on); raw = new Map(a.map(f => [f.id, f])); token = t; seenAt = now; await delta(); }
  async function delta() { const r = await drive.changes(token); r.changes.forEach(c => { if (!c.fileId) return; c.removed || !c.file ? raw.delete(c.fileId) : put(c.file); }); token = r.token || token; await save(); return r.changes.length; }
  /** วันละไม่กี่ครั้ง: ถามว่าเปิดดูไฟล์ไหนไปบ้าง ถามไม่ได้ไม่กระทบรายการไฟล์ ลองใหม่รอบหน้า */
  async function views() {
    const now = Date.now(); if (now - seenAt < VIEWS) return false;
    try { const a = await drive.viewed(Math.max(seenAt - 36e5, 0)); let k = 0; a.forEach(f => { const o = raw.get(f.id); if (!o || o.viewedByMeTime !== f.viewedByMeTime) { put(f); k++; } }); seenAt = now; await save(); return k > 0; } catch (e) { if (e.status === 401) throw e; console.warn('ถามเวลาเปิดดูไฟล์ไม่ได้', e); return false; }
  }
  return {
    get raw() { return raw; }, get rootId() { return rootId; }, put: f => { put(f); }, save,
    async open(who) { const c = await store.get(); if (c && c.v === V && c.email === who && c.token) { ({ token, rootId, seenAt = 0 } = c); email = who; raw = new Map(c.files.map(f => [f.id, f])); return true; } email = who; rootId = (await drive.get('root')).id; return false; },
    sync(on) { return busy ||= (async () => { try { if (!token) { await full(on); return true; } try { const n = await delta(); return await views() || n > 0; } catch (e) { if (e.status !== 400 && e.status !== 410) throw e; await full(on); return true; } } finally { busy = null; } })(); },
    /** เริ่มจากสำเนาใน Drive แทนการไล่อ่านทั้ง Drive แล้วค่อยขอเฉพาะที่เปลี่ยนหลังจากนั้น */
    adopt(s) { if (!s || s.v !== V || s.rootId !== rootId || !s.token || !Array.isArray(s.files)) return false; token = s.token; seenAt = s.seenAt || 0; raw = new Map(s.files.map(f => [f.id, f])); return true; },
    dump: () => token && !busy ? { v: V, rootId, token, seenAt, files: [...raw.values()] } : null,
    reset() { token = null; }, async forget() { raw = new Map(); token = null; await store.clear(); }
  };
}

/* ---------- สำเนารายการไฟล์ในโฟลเดอร์ระบบของแอปบน Drive: เครื่องใหม่ หรือเครื่องที่เบราว์เซอร์ล้างข้อมูลทิ้ง ไม่ต้องไล่อ่านทั้ง Drive ใหม่ ---------- */
const SNAP = 'bellibus-drivedesk-index.json.gz', KEEP = 3 * 864e5;
const pipe = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new S('gzip'))).arrayBuffer());
function createSnap({ drive, folder }) {
  const find = async () => (await drive.listAll(`name = '${SNAP}' and '${folder()}' in parents and trashed = false`)).filter(f => f.ownedByMe).sort((a, b) => a.modifiedTime < b.modifiedTime ? 1 : -1)[0];
  return {
    async load() { const f = await find(); if (!f) return null; let b = new Uint8Array(await (await drive.blob(f.id)).arrayBuffer()); if (b[0] === 0x1f && b[1] === 0x8b) b = await pipe(b, DecompressionStream); return JSON.parse(new TextDecoder().decode(b)); },
    /** เขียนใหม่เมื่อยังไม่มีหรือเก่าเกิน 3 วัน */
    async keep(dump) { const f = await find(); if (f && Date.now() - Date.parse(f.modifiedTime) < KEEP) return false; const d = dump(); if (!d) return false; const b = await pipe(new TextEncoder().encode(JSON.stringify(d)), CompressionStream);
      const id = f ? f.id : (await drive.create({ name: SNAP, mimeType: 'application/gzip', parents: [folder()] })).id; await drive.write(id, b, 'application/gzip'); return true; }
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
const X = { build, kind, createIndex, createSnap, view, cache, SNAP };
if (typeof module !== 'undefined') module.exports = X; else root.DeskStore = X;
})(typeof window === 'undefined' ? globalThis : window);
