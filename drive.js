/* drive.js — ทุกอย่างที่คุยกับ Google Drive อยู่ในไฟล์นี้ ไม่มีส่วนหน้าจอ
   หลัก: ไม่มีคำสั่งลบถาวร · ก่อนแก้อะไร ตรวจกับ Drive สดทุกครั้ง ไม่เชื่อรายการที่จำไว้ในเครื่อง · อ่านไม่ได้ = ไม่ให้แก้ */
(function (root) {
const API = 'https://www.googleapis.com/drive/v3', UP = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER = 'application/vnd.google-apps.folder', CONFIG_NAME = 'bellibus-drivedesk-config.json', MAX_BATCH = 500, MAX_EACH = 100, MAX_TAKE = 1000;
const FIELDS = 'id,name,mimeType,parents,size,modifiedTime,ownedByMe,owners(displayName),trashed,md5Checksum,webViewLink,starred,properties,createdTime,viewedByMeTime,sharedWithMeTime,shared,shortcutDetails(targetId,targetMimeType)';
const SHARE = 'id,name,mimeType,parents,webViewLink,shared,permissions(id,type,role,emailAddress,displayName,domain,allowFileDiscovery,deleted,view)';
const G = 'application/vnd.google-apps.', LINK = G + 'shortcut', MORE = 'id,name,mimeType,description,createdTime,viewedByMeTime,ownedByMe,trashed,lastModifyingUser(displayName),sharingUser(displayName),contentRestrictions(readOnly,systemRestricted),copyRequiresWriterPermission,writersCanShare,capabilities(canEdit,canComment,canCopy,canShare)';

const ROLES = ['reader', 'commenter', 'writer'], CONV = ['document', 'spreadsheet', 'presentation'].map(x => G + x);
class DriveError extends Error { constructor(m, status, reason) { super(m); this.status = status; this.reason = reason; } }
/** จดเวลาที่สร้างจากแอปนี้ไว้ที่ไฟล์ ตัวแจ้งเตือน (push/worker.mjs) จะได้ไม่เตือนไฟล์ที่เจ้าของเพิ่งส่งเอง */
const born = b => ({ ...b, properties: { ...b.properties, drivedeskNew: String(Date.now()) } });
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** getToken() คืน token ที่ยังไม่หมดอายุ (หรือ Promise ของมัน) หรือโยน DriveError 401 */
function createDrive({ getToken, fetch: f = (...a) => fetch(...a), wait = sleep }) {
  async function call(method, url, { query, body, raw, headers, signal } = {}) {
    const u = new URL(url.startsWith('http') ? url : API + url);
    Object.entries(query || {}).forEach(([k, v]) => v != null && u.searchParams.set(k, v));
    for (let n = 0; ; n++) {
      let r;
      try { r = await f(u.href, { method, signal, headers: { Authorization: 'Bearer ' + await getToken(), ...(body && !raw ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: raw || (body ? JSON.stringify(body) : undefined) }); }
      catch (e) { if (e instanceof DriveError || signal && signal.aborted) throw e; if (method === 'GET' && n < 3) { await wait(600 * 2 ** n); continue; } throw new DriveError(method === 'GET' ? 'ต่ออินเทอร์เน็ตไม่ได้' : 'การเชื่อมต่อหลุดระหว่างทำ ไม่แน่ใจว่าสำเร็จหรือไม่ กดซิงก์แล้วตรวจอีกครั้ง', 0, 'network'); }
      if (r.ok) return r;
      let d = {}; try { d = (await r.json()).error || {}; } catch (_) { /* คำตอบไม่ใช่ JSON ใช้เลขสถานะแทน */ }
      const reason = d.errors && d.errors[0] && d.errors[0].reason || '';
      const busy = r.status === 429 || r.status === 403 && /rateLimitExceeded/i.test(reason);
      // POST ที่ล้มแบบ 5xx ห้ามลองซ้ำเอง อาจได้ไฟล์สองชุด
      if (n < 4 && (busy || r.status >= 500 && method === 'GET')) { await wait(700 * 2 ** n + Math.random() * 300); continue; }
      throw new DriveError(r.status === 401 ? 'หมดเวลาเข้าสู่ระบบ' : r.status === 404 ? 'ไม่พบรายการนี้ใน Drive' : busy ? 'Google ให้รอสักครู่ แล้วลองใหม่' : reason === 'storageQuotaExceeded' ? 'พื้นที่ Drive เต็ม' : r.status === 403 ? 'Google ไม่อนุญาต: ' + (d.message || reason) : d.message || 'Drive ตอบผิดพลาด ' + r.status, r.status, reason);
    }
  }
  const json = async (...a) => (await call(...a)).json();
  const get = id => json('GET', '/files/' + encodeURIComponent(id), { query: { fields: FIELDS } });
  async function listAll(q, onPage, fields = FIELDS) {
    const out = []; let pageToken;
    do {
      const r = await json('GET', '/files', { query: { q, pageSize: 1000, pageToken, fields: `nextPageToken,incompleteSearch,files(${fields})` } });
      if (r.incompleteSearch) throw new DriveError('Google ส่งรายการมาไม่ครบ ลองซิงก์ใหม่');
      out.push(...r.files); pageToken = r.nextPageToken; onPage && onPage(out.length);
    } while (pageToken);
    return out;
  }
  return {
    call, json, get, listAll,
    about: () => json('GET', '/about', { query: { fields: 'user(displayName,emailAddress),storageQuota(limit,usage,usageInDrive,usageInDriveTrash)' } }),
    startToken: async () => (await json('GET', '/changes/startPageToken')).startPageToken,
    async changes(token) {
      const out = []; let t = token, next;
      do { const r = await json('GET', '/changes', { query: { pageToken: t, pageSize: 1000, includeRemoved: true, fields: `nextPageToken,newStartPageToken,changes(fileId,removed,file(${FIELDS}))` } });
        out.push(...r.changes); t = r.nextPageToken; next = r.newStartPageToken || next; } while (t);
      return { changes: out, token: next };
    },
    /** ไฟล์ที่เปิดดูหลังเวลานี้ การเปิดดูไม่ขึ้นในรายการที่เปลี่ยน (changes) จึงต้องถามแยก */
    viewed: since => listAll(`trashed = false and viewedByMeTime > '${new Date(since).toISOString()}'`),
    /** ไฟล์ของเราทั้งหมดพร้อมสิทธิ์ อ่านสดทุกครั้ง ห้ามเก็บลงดัชนี เพราะมีอีเมลของคนอื่น */
    sharing: on => listAll("'me' in owners and trashed = false", on, SHARE),
    /** ค้นคำข้างในไฟล์ด้วยดัชนีของ Google คืน id เรียงตามความใกล้เคียง ไม่เกิน 200   ws = [[คำ, คำที่ใช้แทนได้], ...] ต้องมีครบทุกกลุ่ม */
    inside: async (ws, signal) => (await json('GET', '/files', { signal, query: { q: `trashed = false and ${ws.map(g => `(${g.map(w => `fullText contains '${w.replace(/[\\']/g, '\\$&')}'`).join(' or ')})`).join(' and ')}`, pageSize: 200, fields: 'nextPageToken,files(id)' } })).files.map(f => f.id),
    patch: (id, body, query) => json('PATCH', '/files/' + encodeURIComponent(id), { body, query: { ...query, fields: FIELDS } }),
    create: body => json('POST', '/files', { body: born(body), query: { fields: FIELDS } }),
    copy: (id, body) => json('POST', '/files/' + encodeURIComponent(id) + '/copy', { body: born(body), query: { fields: FIELDS } }),
    blob: async id => (await call('GET', '/files/' + encodeURIComponent(id), { query: { alt: 'media' } })).blob(),
    /** เนื้อไฟล์สำหรับเปิดดู  as = ให้ Google แปลงก่อน (ไม่เกิน 10 MB)  range = เฉพาะช่วงไบต์ */
    media: (id, { as, range, signal } = {}) => call('GET', '/files/' + encodeURIComponent(id) + (as ? '/export' : ''), { query: as ? { mimeType: as } : { alt: 'media' }, headers: range ? { Range: `bytes=${range[0]}-${range[1]}` } : {}, signal }),
    /** ตัวอ่านของที่ได้มาเป็นลิงก์ (grab.js) รวมไดรฟ์ที่แชร์  อ่านอย่างเดียว   keys = Map ของ id -> resourceKey ที่ Google ใส่มาในลิงก์รุ่นเก่า ไม่ส่งไป = 404 */
    linked(keys) {
      const all = { supportsAllDrives: true }, F2 = FIELDS.replace('shortcutDetails(targetId,targetMimeType)', 'resourceKey,shortcutDetails(targetId,targetMimeType,targetResourceKey),capabilities(canCopy)'), at = id => '/files/' + encodeURIComponent(id), headers = id => keys.has(id) ? { 'X-Goog-Drive-Resource-Keys': `${id}/${keys.get(id)}` } : {};
      return {
        get: id => json('GET', at(id), { headers: headers(id), query: { ...all, fields: F2 } }),
        copy: (id, body) => json('POST', at(id) + '/copy', { headers: headers(id), body: born(body), query: { ...all, fields: FIELDS } }),
        async list(id) { const out = []; let pageToken; do { const r = await json('GET', '/files', { headers: headers(id), query: { ...all, includeItemsFromAllDrives: true, q: `'${id.replace(/[\\']/g, '\\$&')}' in parents and trashed = false`, pageSize: 1000, pageToken, fields: `nextPageToken,incompleteSearch,files(${F2})` } }); if (r.incompleteSearch) throw new DriveError('Google ส่งรายการมาไม่ครบ ลองใหม่อีกครั้ง'); out.push(...r.files); pageToken = r.nextPageToken; } while (pageToken); return out; }
      };
    },
    /** ภาพหน้าแรกที่ Google ทำไว้ และรุ่นล่าสุดของไฟล์ (view.js) */
    peek: (id, signal) => json('GET', '/files/' + encodeURIComponent(id), { signal, query: { fields: 'thumbnailLink,md5Checksum,size' } }),
    text: async id => (await call('GET', '/files/' + encodeURIComponent(id), { query: { alt: 'media' } })).text(),
    write: (id, body, type = 'application/json') => json('PATCH', UP + '/files/' + encodeURIComponent(id), { raw: body, headers: { 'Content-Type': type }, query: { uploadType: 'media', fields: 'id' } }),
    permissions: async id => (await json('GET', `/files/${encodeURIComponent(id)}/permissions`, { query: { pageSize: 100, fields: 'permissions(id,type,role,emailAddress,displayName,domain,allowFileDiscovery,deleted,view,pendingOwner)' } })).permissions,
    addPermission: (id, emailAddress, role, { quiet, message } = {}) => json('POST', `/files/${encodeURIComponent(id)}/permissions`, { body: { type: 'user', role, emailAddress }, query: { sendNotificationEmail: !quiet, emailMessage: !quiet && message || undefined, fields: 'id' } }),
    addLink: (id, role) => json('POST', `/files/${encodeURIComponent(id)}/permissions`, { body: { type: 'anyone', role, allowFileDiscovery: false }, query: { fields: 'id' } }),
    setPermission: (id, pid, role) => json('PATCH', `/files/${encodeURIComponent(id)}/permissions/${encodeURIComponent(pid)}`, { body: { role }, query: { fields: 'id,role' } }),
    details: id => json('GET', '/files/' + encodeURIComponent(id), { query: { fields: MORE } }),
    /** รูปย่อของของในโฟลเดอร์ ลิงก์ของ Google อายุสั้น จึงไม่เก็บลงเครื่อง */
    thumbs: dir => listAll(`'${dir}' in parents and trashed = false`, null, 'id,thumbnailLink'),
    async revisions(id) { const out = []; let pageToken; do { const r = await json('GET', `/files/${encodeURIComponent(id)}/revisions`, { query: { pageSize: 200, pageToken, fields: 'nextPageToken,revisions(id,modifiedTime,size,mimeType,keepForever,lastModifyingUser(displayName))' } }); out.push(...r.revisions || []); pageToken = r.nextPageToken; } while (pageToken); return out; },
    async revision(id, rid) { return (await call('GET', `/files/${encodeURIComponent(id)}/revisions/${encodeURIComponent(rid)}`, { query: { alt: 'media' } })).blob(); },
    keep: (id, rid, on) => json('PATCH', `/files/${encodeURIComponent(id)}/revisions/${encodeURIComponent(rid)}`, { body: { keepForever: !!on }, query: { fields: 'id,keepForever' } }),
    async comments(id) { const out = []; let pageToken; do { const r = await json('GET', `/files/${encodeURIComponent(id)}/comments`, { query: { pageSize: 100, pageToken, fields: 'nextPageToken,comments(id,content,createdTime,resolved,author(displayName,me),quotedFileContent(value),replies(id,content,action,createdTime,author(displayName,me)))' } }); out.push(...r.comments || []); pageToken = r.nextPageToken; } while (pageToken); return out; },
    addComment: (id, content) => json('POST', `/files/${encodeURIComponent(id)}/comments`, { body: { content }, query: { fields: 'id' } }),
    addReply: (id, cid, body) => json('POST', `/files/${encodeURIComponent(id)}/comments/${encodeURIComponent(cid)}/replies`, { body, query: { fields: 'id' } }),
    /** ส่งเนื้อไฟล์ใหม่ทับไฟล์เดิม ของเดิมกลายเป็นเวอร์ชันก่อนหน้า */
    async openReplace(id, type, size) {
      const r = await call('PATCH', UP + '/files/' + encodeURIComponent(id), { query: { uploadType: 'resumable', fields: FIELDS }, body: {}, headers: { 'X-Upload-Content-Type': type || 'application/octet-stream', 'X-Upload-Content-Length': String(size) } });
      const loc = r.headers.get('Location'); if (!loc || new URL(loc).host !== 'www.googleapis.com') throw new DriveError('Google ไม่เปิดช่องส่งไฟล์'); return loc;
    },
    /** ขอโอนเจ้าของ บัญชีส่วนตัวโอนทันทีไม่ได้ อีกฝ่ายต้องกดรับก่อน  pid = คนที่มีสิทธิ์อยู่แล้ว */
    offer: (id, email, pid) => pid ? json('PATCH', `/files/${encodeURIComponent(id)}/permissions/${encodeURIComponent(pid)}`, { body: { role: 'writer', pendingOwner: true }, query: { fields: 'id' } }) : json('POST', `/files/${encodeURIComponent(id)}/permissions`, { body: { type: 'user', role: 'writer', emailAddress: email, pendingOwner: true }, query: { sendNotificationEmail: true, fields: 'id' } }),
    unoffer: (id, pid) => json('PATCH', `/files/${encodeURIComponent(id)}/permissions/${encodeURIComponent(pid)}`, { body: { role: 'writer', pendingOwner: false }, query: { fields: 'id' } }),
    dropPermission: (id, pid) => call('DELETE', `/files/${encodeURIComponent(id)}/permissions/${encodeURIComponent(pid)}`),
    /** ส่งไฟล์แบบ resumable: เปิดช่องส่งก่อน แล้วส่งเนื้อไฟล์ตรงถึง Google */
    async openUpload(file, name, parent) {
      const r = await call('POST', UP + '/files', { query: { uploadType: 'resumable', fields: FIELDS }, body: born({ name, parents: [parent] }), headers: { 'X-Upload-Content-Type': file.type || 'application/octet-stream', 'X-Upload-Content-Length': String(file.size) } });
      const loc = r.headers.get('Location'); if (!loc || new URL(loc).host !== 'www.googleapis.com') throw new DriveError('Google ไม่เปิดช่องส่งไฟล์'); return loc;
    }
  };
}

/** กฎความปลอดภัย + คำสั่งที่แก้ Drive   config() = ค่าที่อยู่ใน Drive ของผู้ใช้ · rootId = ชั้นบนสุด */
function createOps({ drive, config, rootId }) {
  if (!rootId) throw new DriveError("ยังไม่รู้ชั้นบนสุดของ Drive");
  const sys = () => config().sys;
  function ready() {
    const c = config();
    if (!c || !c.locks || c.locks.ready !== true || !Array.isArray(c.locks.trees) || !Array.isArray(c.locks.items) || !c.locks.trees.length || !c.sys || !c.sys.home || !c.sys.archive || !c.sys.system)
      throw new DriveError('ยังไม่มีรายการล็อก จึงยังแก้ไขไฟล์ใน Drive ไม่ได้');
    return c;
  }
  const protectedIds = c => new Set([rootId, c.sys.home, c.sys.archive, c.sys.system, c.configId, ...c.locks.trees, ...c.locks.items].filter(Boolean));

  /** หนึ่งตัวต่อหนึ่งคำสั่ง จำเฉพาะสิ่งที่อ่านจาก Drive ในคำสั่งนั้น */
  function guard() {
    const c = ready(), prot = protectedIds(c), seen = new Map(); let above;
    const read = id => { if (!seen.has(id)) seen.set(id, drive.get(id)); return seen.get(id); };
    /** id ของทุกโฟลเดอร์เหนือรายการนี้ ต้องไล่ถึงชั้นบนสุดได้จริง ไม่เช่นนั้นถือว่าแก้ไม่ได้ */
    async function up(f) {
      const out = new Set(); let cur = f;
      for (let i = 0; cur.id !== rootId; i++) {
        if (i > 60) throw new DriveError('โฟลเดอร์ซ้อนกันลึกเกินไป');
        const p = cur.parents && cur.parents[0]; if (!p) throw new DriveError('อ่านไม่ได้ว่าอยู่ในโฟลเดอร์ไหน');
        out.add(p); if (p === rootId) break; cur = await read(p);
      }
      return out;
    }
    /** เหมือน up แต่ยอมให้ไล่ไม่ถึงชั้นบนสุด เฉพาะของที่คนอื่นเป็นเจ้าของและแชร์มา ใช้กับคำสั่งที่ไม่ย้ายและไม่แก้ชื่อเท่านั้น */
    async function near(f) {
      if (f.ownedByMe === true || f.id === rootId) return up(f);
      const out = new Set(); let cur = f;
      for (let i = 0; i < 60; i++) { const p = cur.parents && cur.parents[0]; if (!p) break; out.add(p); if (p === rootId) break; try { cur = await read(p); } catch (e) { if (e.status === 404 || e.status === 403) break; throw e; } }
      return out;
    }
    const locked = (id, ups) => c.locks.trees.some(t => t === id || ups.has(t));
    async function holds(id) {
      above ||= pool([...prot].filter(x => x !== rootId), async p => { let f; try { f = await read(p); } catch (e) { if (e.status === 404) return []; throw e; } return f.trashed ? [] : [...await up(f)]; }, 8)
        .then(r => { const bad = r.find(x => x.error); if (bad) throw bad.error; return new Set(r.flatMap(x => x.value)); });
      return (await above).has(id);
    }
    return {
      c, read, up, near, locked: (f, ups) => locked(f.id, ups) || c.locks.items.includes(f.id),
      async reason(f, moving) {
        if (prot.has(f.id)) return 'เป็นรายการที่ล็อกไว้';
        if (f.ownedByMe !== true) return 'เจ้าของเป็นคนอื่น';
        const ups = await up(f);
        if (locked(f.id, ups)) return 'อยู่ในโฟลเดอร์ที่ล็อกไว้';
        if (ups.has(c.sys.system)) return 'เป็นไฟล์ของแอป';
        if (moving && f.mimeType === FOLDER && await holds(f.id)) return 'มีรายการล็อกอยู่ข้างใน';
        return '';
      },
      /** กฎของการแชร์: ผ่อนให้เฉพาะรายการที่ล็อกไว้ (sys = ต้องให้ผู้ใช้ยืนยันก่อน) อย่างอื่นเข้มเท่าเดิม  โฟลเดอร์ที่มีของล็อกข้างในนับด้วย เพราะสิทธิ์มีผลถึงข้างใน */
      async sharing(f) {
        if ([rootId, c.sys.home, c.sys.archive, c.sys.system, c.configId].includes(f.id)) return { why: 'เป็นของแอป' };
        if (f.ownedByMe !== true) return { why: 'เจ้าของเป็นคนอื่น' };
        const ups = await up(f); if (ups.has(c.sys.system)) return { why: 'เป็นไฟล์ของแอป' };
        return { why: '', sys: locked(f.id, ups) || c.locks.items.includes(f.id) || f.mimeType === FOLDER && await holds(f.id) };
      },
      async target(id, theirs) {
        const f = id === rootId ? { id: rootId, mimeType: FOLDER } : await read(id);
        if (f.mimeType !== FOLDER) throw new DriveError('ปลายทางไม่ใช่โฟลเดอร์'); if (f.trashed) throw new DriveError('โฟลเดอร์ปลายทางอยู่ในถังขยะ');
        const ups = await (theirs ? near : up)(f); // theirs = เพิ่มของใหม่ลงโฟลเดอร์ที่คนอื่นแชร์มาได้ ถ้าเจ้าของให้สิทธิ์
        if (locked(f.id, ups)) throw new DriveError('โฟลเดอร์ปลายทางถูกล็อกไว้');
        if (f.id === c.sys.home || ups.has(c.sys.home)) throw new DriveError('โฟลเดอร์นี้เป็นของแอป ใช้เป็นปลายทางไม่ได้');
        return ups;
      }
    };
  }

  /** ตรวจครบทุกรายการก่อน ผิดรายการเดียว = ไม่ทำสักรายการ */
  async function preflight(g, ids, { moving = true, check, tick, max = MAX_BATCH, share = false, sure = false } = {}) {
    ids = [...new Set(ids)]; if (!ids.length) throw new DriveError('ยังไม่ได้เลือกรายการ');
    if (ids.length > max) throw new DriveError(`ทำได้ครั้งละไม่เกิน ${max} รายการ ยังไม่ได้ทำรายการใด`);
    const bad = [], items = [], sys = []; let k = 0;
    (await pool(ids, async id => { const f = await g.read(id), s = share ? await g.sharing(f) : { why: await g.reason(f, moving) }, v = { f, sys: s.sys, why: s.why || (check ? await check(f) : '') }; if (tick && ids.length > 20) tick(++k, ids.length, true); return v; }, 6)).forEach((r, i) => {
      if (r.error) { if (r.error.status === 401) throw r.error; bad.push(`“${ids[i]}” ${r.error.message}`); } else if (r.value.why) bad.push(`“${r.value.f.name}” ${r.value.why}`); else { items.push(r.value.f); if (r.value.sys) sys.push(r.value.f); } });
    if (bad.length) throw new DriveError('ยังไม่ได้ทำรายการใด: ' + bad.slice(0, 3).join(' · ') + (bad.length > 3 ? ` และอีก ${bad.length - 3} รายการ` : ''));
    if (sys.length && sure !== true) throw new DriveError(`ยังไม่ได้ทำรายการใด: “${sys[0].name}” เป็นไฟล์ระบบ ต้องยืนยันก่อน`, undefined, 'sure');
    return items;
  }
  const each = async (items, fn, on) => { let k = 0; const r = await pool(items, async f => { try { return await fn(f); } finally { on && on(++k, items.length); } }, 4);
    return { done: r.flatMap((x, i) => x.error ? [] : [{ before: items[i], after: x.value }]), failed: r.flatMap((x, i) => x.error ? [{ id: items[i].id, name: items[i].name, error: x.error.message }] : []) }; };
  const shift = (f, to, properties) => drive.patch(f.id, properties ? { properties } : {}, f.parents[0] === to ? {} : { addParents: to, removeParents: f.parents.join(',') });
  /** ถอนสิทธิ์ แล้วอ่านกลับมาดูว่าหายจริง  สิทธิ์ที่ได้มาจากโฟลเดอร์ด้านบนถอนที่ตัวไฟล์ไม่ได้ จึงบอกว่าต้องไปถอนที่โฟลเดอร์ไหน */
  async function drop(g, f, pid) {
    const has = a => (a || []).some(p => p.id === pid); let err;
    try { await drive.dropPermission(f.id, pid); } catch (e) { if (e.status !== 403) throw e; err = e; }
    if (!err && !has(await drive.permissions(f.id))) return;
    let from; for (const p of await g.up(f)) { if (p === rootId) break; const d = await g.read(p); if (d.ownedByMe !== true || !has(await drive.permissions(p))) break; from = d; }
    if (from) throw new DriveError(`ยังไม่ได้ถอน เพราะสิทธิ์นี้มาจากโฟลเดอร์ “${from.name}” ให้แก้การแชร์ที่โฟลเดอร์นั้น`);
    throw err || new DriveError('Google ยังไม่ได้ถอนสิทธิ์นี้ ลองใหม่อีกครั้ง');
  }
  const { clean } = T;
  const named = n => { const v = clean(n); if (!v) throw new DriveError('ใส่ชื่อก่อน'); return v; };

  return {
    guard, ready,
    /** from = ต้องยังอยู่ในโฟลเดอร์นี้ ใช้กับการย้ายที่เสนอไว้ก่อนหน้า */
    async move(ids, to, on, from) {
      const g = guard(), ups = await g.target(to);
      const items = await preflight(g, ids, { tick: on, check: f => f.trashed ? 'อยู่ในถังขยะ' : from && f.parents[0] !== from ? 'ถูกย้ายไปที่อื่นแล้ว' : f.id === to || ups.has(f.id) ? 'ย้ายเข้าไปในตัวเองไม่ได้' : '' });
      return each(items, f => shift(f, to, { drivedeskFrom: null, drivedeskAt: null }), on);
    },
    async rename(id, name) { const v = named(name), g = guard(), [f] = await preflight(g, [id], { moving: false }); return each([f], x => drive.patch(x.id, { name: v })); },
    /** เปลี่ยนชื่อหลายไฟล์ list = [{ id, from, to }]  from = ชื่อที่ผู้ใช้เห็นตอนยืนยัน ถ้าใน Drive ไม่ใช่ชื่อนั้นแล้ว หรือชื่อใหม่จะซ้ำในโฟลเดอร์ = ไม่ทำสักรายการ */
    async renameMany(list, on) {
      const want = new Map(list.map(x => [x.id, x])), key = s => s.normalize('NFC').toLowerCase();
      want.forEach(x => { if (!String(x.to || '').trim()) throw new DriveError('ยังไม่ได้ทำรายการใด: มีไฟล์ที่ยังไม่ได้ใส่ชื่อ'); });
      const g = guard(), items = await preflight(g, [...want.keys()], { max: MAX_EACH, moving: false, check: f => f.trashed ? 'อยู่ในถังขยะ' : f.mimeType === FOLDER ? 'เป็นโฟลเดอร์' : f.name !== want.get(f.id).from ? 'ถูกเปลี่ยนชื่อไปแล้ว ตรวจรายการใหม่อีกครั้ง' : '' });
      const dirs = [...new Set(items.map(f => f.parents[0]))], near = await pool(dirs, p => drive.listAll(`'${p}' in parents and trashed = false`, null, 'id,name'), 4), lost = near.find(x => x.error); if (lost) throw lost.error;
      dirs.forEach((p, i) => { const seen = new Map(); near[i].value.forEach(f => { const w = want.get(f.id), k = key(w ? w.to : f.name); seen.set(k, [...seen.get(k) || [], f]); });
        items.forEach(f => { const to = want.get(f.id).to; if (f.parents[0] === p && (seen.get(key(to)) || []).some(x => x.id !== f.id)) throw new DriveError(`ยังไม่ได้ทำรายการใด: มีไฟล์ชื่อ “${to}” อยู่ในโฟลเดอร์นั้นแล้ว`); }); });
      return each(items, f => drive.patch(f.id, { name: want.get(f.id).to }), on);
    },
    /** “ลบ” = คลังเก็บของแอป (จำที่เดิม) หรือถังขยะของ Drive ตามที่ตั้งไว้ */
    async remove(ids, mode, on) {
      if (mode !== 'archive' && mode !== 'trash') throw new DriveError('ไม่รู้จักวิธีเก็บแบบนี้');
      const g = guard(), arc = g.c.sys.archive, items = await preflight(g, ids, { tick: on, check: async f => f.trashed ? 'อยู่ในถังขยะอยู่แล้ว' : (await g.up(f)).has(arc) ? 'อยู่ในคลังอยู่แล้ว' : '' });
      return each(items, f => mode === 'trash' ? drive.patch(f.id, { trashed: true }) : shift(f, arc, { drivedeskFrom: f.parents[0], drivedeskAt: String(Date.now()) }), on);
    },
    async restore(ids, on) {
      const g = guard(), arc = g.c.sys.archive;
      const items = await preflight(g, ids, { tick: on, check: async f => f.trashed || (await g.up(f)).has(arc) ? '' : 'ไม่ได้อยู่ในคลังหรือถังขยะ' });
      /* ถังขยะแสดงของในโฟลเดอร์ที่ถูกทิ้งด้วย กู้โฟลเดอร์ชั้นนอกก่อน ของข้างในมักกลับมาเอง จึงอ่านใหม่แล้วกู้เฉพาะที่ยังอยู่ในถัง */
      const want = new Set(items.map(f => f.id)), over = new Map(), deep = []; for (const f of items) { const a = [...await g.up(f)].filter(p => want.has(p)); over.set(f.id, a); (deep[a.length] ||= []).push(f); }
      const out = { done: [], failed: [] }, lost = new Set(); let n = 0;
      for (const a of deep) if (a) { const r = await each(a, async f => {
        if (over.get(f.id).some(p => lost.has(p))) throw new DriveError('โฟลเดอร์ที่ครอบอยู่กู้คืนไม่สำเร็จ');
        if (over.get(f.id).length) { const now = await drive.get(f.id); return now.trashed ? drive.patch(f.id, { trashed: false }) : now; }
        if (f.trashed) return drive.patch(f.id, { trashed: false });
        let to = f.properties && f.properties.drivedeskFrom || rootId;
        try { await g.target(to); } catch (e) { if (e.status === 401 || e.status === 0) throw e; to = rootId; } // ที่เดิมหายไปหรือถูกล็อก ส่งไปชั้นบนสุด
        return shift(f, to, { drivedeskFrom: null, drivedeskAt: null });
      }, () => on && on(++n, items.length)); out.done.push(...r.done); out.failed.push(...r.failed); r.failed.forEach(x => lost.add(x.id)); }
      return out;
    },
    async make(name, mimeType, parent) { const v = named(name), g = guard(); await g.target(parent, true); return drive.create({ name: v, mimeType, parents: [parent] }); },
    async copy(id) { const g = guard(), f = await g.read(id); let p = f.parents && f.parents[0] || rootId; try { await g.target(p); } catch (e) { if (e.status === 401 || e.status === 0) throw e; p = rootId; } return drive.copy(id, { name: 'สำเนาของ ' + f.name, parents: [p] }); },
    /** ดาวเป็นของบัญชีผู้ใช้เอง จึงติดไฟล์ของคนอื่นได้ แต่ไม่แตะของที่ล็อกไว้ */
    async star(ids, on, tick) {
      const g = guard(); ids = [...new Set(ids)]; if (!ids.length) throw new DriveError('ยังไม่ได้เลือกรายการ'); if (ids.length > MAX_BATCH) throw new DriveError(`ทำได้ครั้งละไม่เกิน ${MAX_BATCH} รายการ ยังไม่ได้ทำรายการใด`);
      const r = await pool(ids, async id => { const f = await g.read(id), ups = await g.near(f); if (f.trashed) throw new DriveError(`“${f.name}” อยู่ในถังขยะ`); if (id === rootId || g.locked(f, ups) || id === g.c.sys.system || ups.has(g.c.sys.system)) throw new DriveError(`“${f.name}” ล็อกไว้`); return f; }, 6), bad = r.find(x => x.error); if (bad) throw bad.error;
      return each(r.map(x => x.value), f => drive.patch(f.id, { starred: !!on }), tick);
    },
    /** ส่งไฟล์เป็นชุด: ตรวจปลายทางแต่ละโฟลเดอร์กับ Drive สดก่อนใช้ และตรวจซ้ำทุก 5 นาที */
    /** ทำสำเนาจากลิงก์ของคนอื่นเข้า Drive ของเรา เป็นไฟล์แยก คงโฟลเดอร์ย่อย  Google ทำสำเนาเอง ไฟล์ไม่ผ่านเครื่อง
        jobs = [{ f, to, kids }]  to = โฟลเดอร์ปลายทาง · kids = ของข้างในเมื่อ f เป็นโฟลเดอร์ · api = drive.linked(keys) · go = ตัวครอบที่ต่ออายุการเข้าสู่ระบบ
        ตรวจทุกปลายทางก่อนเริ่ม  left = ที่เก็บซ้ำได้อย่างปลอดภัย · unsure = เน็ตหลุดก่อนได้คำตอบ อาจเก็บสำเร็จแล้ว จึงไม่ทำซ้ำให้ */
    async take(jobs, api, on, go = fn => fn()) {
      const g = guard(), size = a => a.reduce((s, x) => s + 1 + size(x.kids || []), 0), all = size(jobs), r = { done: [], failed: [], left: [], unsure: false }; let k = 0, stop = null;
      if (!all) throw new DriveError('ยังไม่ได้เลือกรายการ'); if (all > MAX_TAKE) throw new DriveError(`เก็บได้ครั้งละไม่เกิน ${MAX_TAKE.toLocaleString('th-TH')} รายการ ยังไม่ได้เก็บรายการใด`);
      for (const to of new Set(jobs.map(x => x.to))) await g.target(to);
      const lost = (x, error) => { r.failed.push({ id: x.f.id, name: x.f.name, error }); (x.kids || []).forEach(y => lost(y, 'ยังไม่ได้สร้างโฟลเดอร์ที่ครอบอยู่')); };
      for (let level = jobs; level.length;) { const next = [];
        await pool(level, async x => { try { if (stop) throw stop; const dir = x.f.mimeType === FOLDER, name = clean(x.f.name) || 'ไฟล์ไม่มีชื่อ', made = await go(() => dir ? drive.create({ name, mimeType: FOLDER, parents: [x.to] }) : api.copy(x.f.id, { name, parents: [x.to] }));
          r.done.push({ before: x.f, after: made }); if (dir) (x.kids || []).forEach(y => next.push({ ...y, to: made.id }));
        } catch (e) { if (e.reason === 'storageQuotaExceeded' || e.status === 401) stop = e; const off = e.status === 0; if (off) r.unsure = true; else r.left.push(x); lost(x, off ? e.message + ' อาจเก็บสำเร็จแล้ว ดูใน Drive ก่อนเก็บซ้ำ' : /cannotCopyFile|copyRequires/i.test(e.reason || '') ? 'เจ้าของไม่อนุญาตให้ทำสำเนา' : e.message); }
        finally { on && on(++k, all); } }, 4); level = next; }
      return r;
    },
    uploader() {
      let g, at = 0, seen; const check = p => { if (!g || Date.now() - at > 3e5) { g = guard(); at = Date.now(); seen = new Map(); } if (!seen.has(p)) seen.set(p, g.target(p, true)); return seen.get(p); };
      return {
        async folder(name, parent) { const v = named(name); await check(parent); const f = await drive.create({ name: v, mimeType: FOLDER, parents: [parent] }); seen.set(f.id, Promise.resolve()); return f; },
        async open(file, parent) { await check(parent); return drive.openUpload(file, clean(file.name) || 'ไฟล์ไม่มีชื่อ', parent); }
      };
    },
    /** แชร์หลายไฟล์กับหลายคน ตรวจครบทุกไฟล์ก่อน แล้วบอกผลรายไฟล์ · sure = ผู้ใช้อ่านคำเตือนของไฟล์ระบบและกดยืนยันแล้ว */
    async shareMany(ids, emails, role, opt, on) { if (!ROLES.includes(role)) throw new DriveError('ไม่รู้จักสิทธิ์นี้'); if (!emails.length) throw new DriveError('ใส่อีเมลก่อน'); const g = guard(), items = await preflight(g, ids, { share: true, sure: opt && opt.sure, max: MAX_EACH, check: f => f.trashed ? 'อยู่ในถังขยะ' : '' });
      return each(items, async f => { const bad = []; for (const m of emails) try { await drive.addPermission(f.id, m, role, opt); } catch (e) { if (e.status === 401) throw e; bad.push(`${m}: ${e.message}`); } if (bad.length) throw new DriveError(bad.join(' · ')); return f; }, on); },
    /** ลิงก์: role ว่าง = ปิด */
    async shareLink(id, role, sure) { if (role && !ROLES.includes(role)) throw new DriveError('ไม่รู้จักสิทธิ์นี้'); const g = guard(); const [f] = await preflight(g, [id], { share: true, sure }); const old = (await drive.permissions(id)).filter(p => p.type === 'anyone');
      if (!role) { for (const p of old) await drop(g, f, p.id); return; } return old.length ? drive.setPermission(id, old[0].id, role) : drive.addLink(id, role); },
    async setRole(id, pid, role, sure) { if (!ROLES.includes(role)) throw new DriveError('ไม่รู้จักสิทธิ์นี้'); const g = guard(); await preflight(g, [id], { share: true, sure }); return drive.setPermission(id, pid, role); },
    /** ทางลัด: ไม่แตะไฟล์ต้นทาง จึงทำกับไฟล์ของคนอื่นและของที่ล็อกได้ ตรวจแค่ปลายทาง */
    async links(ids, to, on) { const g = guard(); await g.target(to); ids = [...new Set(ids)]; if (!ids.length) throw new DriveError('ยังไม่ได้เลือกรายการ'); if (ids.length > MAX_EACH) throw new DriveError(`ทำได้ครั้งละไม่เกิน ${MAX_EACH} รายการ ยังไม่ได้ทำรายการใด`);
      const r = await pool(ids, async id => { const f = await g.read(id); if (f.trashed) throw new DriveError(`“${f.name}” อยู่ในถังขยะ`); return f; }, 6), bad = r.find(x => x.error); if (bad) throw bad.error;
      return each(r.map(x => x.value), f => drive.create({ name: f.name, mimeType: LINK, parents: [to], shortcutDetails: { targetId: f.shortcutDetails ? f.shortcutDetails.targetId : f.id } }), on); },
    /** ค่าของไฟล์ที่แก้ได้จากหน้ารายละเอียด รับเฉพาะช่องที่รู้จัก */
    async meta(id, o) { const b = {}; if ('description' in o) b.description = String(o.description || '').slice(0, 4000); if ('locked' in o) b.contentRestrictions = [{ readOnly: !!o.locked }]; if ('noCopy' in o) b.copyRequiresWriterPermission = !!o.noCopy; if ('reshare' in o) b.writersCanShare = !!o.reshare; if (!Object.keys(b).length) throw new DriveError('ไม่มีอะไรให้บันทึก');
      const g = guard(); await preflight(g, [id], { moving: false, check: f => f.trashed ? 'อยู่ในถังขยะ' : '' }); return drive.patch(id, b); },
    async convert(id, mimeType) { if (!CONV.includes(mimeType)) throw new DriveError('แปลงเป็นชนิดนี้ไม่ได้'); const g = guard(), f = await g.read(id); let p = f.parents && f.parents[0] || rootId; try { await g.target(p); } catch (e) { if (e.status === 401 || e.status === 0) throw e; p = rootId; } return drive.copy(id, { name: f.name.replace(/\.[a-z0-9]{2,5}$/i, ''), mimeType, parents: [p] }); },
    /** เปิดช่องส่งเวอร์ชันใหม่ทับไฟล์เดิม */
    async replace(id, size) { const g = guard(), [f] = await preflight(g, [id], { moving: false, check: f => f.trashed ? 'อยู่ในถังขยะ' : f.mimeType.startsWith(G) ? 'เป็นไฟล์ของ Google ส่งทับไม่ได้' : '' }); return drive.openReplace(id, f.mimeType, size); },
    async keep(id, rid, on) { const g = guard(); await preflight(g, [id], { moving: false }); return drive.keep(id, rid, on); },
    /** เนื้อของเวอร์ชันเก่า Google ให้อ่านได้เมื่อตั้งเก็บถาวรไว้ จึงตั้งให้ก่อนแล้วคืนค่าเดิม */
    async old(id, rid) { const g = guard(); await preflight(g, [id], { moving: false }); const r = (await drive.revisions(id)).find(x => x.id === rid); if (!r) throw new DriveError('ไม่พบเวอร์ชันนี้แล้ว'); if (!r.keepForever) await drive.keep(id, rid, true); try { return await drive.revision(id, rid); } finally { if (!r.keepForever) await drive.keep(id, rid, false).catch(e => console.warn('คืนค่าเก็บถาวรไม่ได้', e)); } },
    /** ความคิดเห็น: ไฟล์ของคนอื่นตอบได้ตามสิทธิ์ที่ Google ให้ แต่ไม่แตะของที่ล็อก */
    async comment(id, o) { const g = guard(), f = await g.read(id), ups = await g.near(f), text = String(o.text || '').trim(); if (g.locked(f, ups) || id === g.c.configId || ups.has(g.c.sys.system)) throw new DriveError('เป็นรายการที่ล็อกไว้'); if (!text && !o.action) throw new DriveError('พิมพ์ข้อความก่อน'); if (o.action && !['resolve', 'reopen'].includes(o.action)) throw new DriveError('ไม่รู้จักคำสั่งนี้');
      return o.cid ? drive.addReply(id, o.cid, { ...(text ? { content: text } : {}), ...(o.action ? { action: o.action } : {}) }) : drive.addComment(id, text); },
    async unshare(id, pid, sure) { const g = guard(), [f] = await preflight(g, [id], { share: true, sure }); return drop(g, f, pid); },
    /** โอนเจ้าของ: เฉพาะไฟล์ทั่วไป  ของที่ล็อกโอนไม่ได้แม้ยืนยัน · โฟลเดอร์โอนไม่ได้ เพราะ Google โอนแต่ตัวโฟลเดอร์ ของข้างในยังเป็นของเจ้าของเดิม */
    async transfer(id, email) { email = String(email || '').trim(); if (!email) throw new DriveError('ใส่อีเมลก่อน');
      const g = guard(); await preflight(g, [id], { check: f => f.trashed ? 'อยู่ในถังขยะ' : f.mimeType === FOLDER ? 'เป็นโฟลเดอร์ โอนได้เฉพาะไฟล์' : f.mimeType === LINK ? 'เป็นทางลัด' : '' });
      const a = await drive.permissions(id), same = p => p.type === 'user' && (p.emailAddress || '').toLowerCase() === email.toLowerCase(), wait = a.find(p => p.pendingOwner), old = a.find(same);
      if (old && old.role === 'owner') throw new DriveError('คุณเป็นเจ้าของไฟล์นี้อยู่แล้ว'); if (wait) throw new DriveError(`กำลังรอ ${wait.emailAddress || 'อีกคน'} รับไฟล์นี้อยู่ ยกเลิกคำขอเดิมก่อน`);
      return drive.offer(id, email, old && old.id); },
    async keepOwner(id, pid, sure) { const g = guard(); await preflight(g, [id], { share: true, sure }); return drive.unoffer(id, pid); }
  };
}

/** ค่าของแอป: ไฟล์ JSON เดียวใน Drive  update() ส่งเป็นคิว และรวมกับฉบับล่าสุดเสมอ เผื่ออีกเครื่องแก้ไปก่อน */
function createConfig({ drive, onError }) {
  let data = null, id = null, queue = [], busy = null;
  const parse = t => { const d = JSON.parse(t); if (!d || d.app !== 'bellibus-drivedesk' || d.v !== 1) throw new DriveError('ไฟล์ค่าของแอปอ่านไม่ได้'); d.pins ||= []; d.fileCat ||= {}; d.ask ||= {}; d.main ||= {}; d.cats ||= []; d.log ||= []; d.rules ||= []; d.naming ||= []; d.deleteMode = d.deleteMode === 'trash' ? 'trash' : 'archive'; return Object.assign(d, { configId: id }); };
  async function flush() {
    while (queue.length) {
      const now = queue; queue = [];
      try { const fresh = parse(await drive.text(id)); now.forEach(fn => fn(fresh)); const { configId, ...out } = fresh; await drive.write(id, JSON.stringify(out)); queue.forEach(fn => fn(fresh)); data = fresh; }
      catch (e) { queue = [...now, ...queue]; busy = null; onError && onError(e); return false; }
    }
    busy = null; return true;
  }
  return {
    get data() { return data; }, get dirty() { return queue.length > 0 || !!busy; },
    async load() {
      const a = (await drive.listAll(`name = '${CONFIG_NAME}' and trashed = false and 'me' in owners`)).filter(f => f.ownedByMe);
      if (!a.length) return null; if (a.length > 1) throw new DriveError(`พบไฟล์ ${CONFIG_NAME} มากกว่าหนึ่งไฟล์ เหลือไว้ไฟล์เดียวก่อน`);
      id = a[0].id; return data = parse(await drive.text(id));
    },
    /** อ่านค่าใหม่จาก Drive เผื่อเครื่องอื่นแก้ คืน true เมื่อต่างจากเดิม · มีของรอบันทึกอยู่ไม่อ่าน เพราะการบันทึกรวมกับฉบับล่าสุดให้เอง */
    async reload() {
      if (!id || queue.length || busy) return false;
      try { const was = data, d = parse(await drive.text(id)); if (queue.length || busy || data !== was || JSON.stringify(d) === JSON.stringify(was)) return false; data = d; return true; }
      catch (e) { if (e.status === 401) throw e; console.warn('อ่านค่าของแอปใหม่ไม่ได้', e); return false; }
    },
    update(fn) { fn(data); queue.push(fn); return busy ||= flush(); },
    retry: () => queue.length ? busy ||= flush() : Promise.resolve(true)
  };
}

/** ทำพร้อมกันทีละ n รายการ ตัวที่ล้มไม่ทำให้ตัวอื่นหยุด */
async function pool(a, fn, n) { const out = Array(a.length); let i = 0; await Promise.all(Array.from({ length: Math.min(n, a.length) }, async () => { while (i < a.length) { const k = i++; try { out[k] = { value: await fn(a[k], k) }; } catch (error) { out[k] = { error }; } } })); return out; }

const T = { clean: n => String(n || '').trim().replace(/[\/\\]/g, '-').slice(0, 200), createDrive, createOps, createConfig, DriveError, pool, MAX_BATCH, MAX_TAKE, FOLDER, LINK, CONFIG_NAME, FIELDS };
if (typeof module !== 'undefined') module.exports = T; else root.DriveKit = T;
})(typeof window === 'undefined' ? globalThis : window);
