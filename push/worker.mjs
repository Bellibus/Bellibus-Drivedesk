/* สองงานในไฟล์เดียว: เช็กไฟล์ใหม่ทุก 5 นาทีแล้วส่งแจ้งเตือน และจำการล็อกอินให้เครื่องของเจ้าของแอป (/s/…)
   ต้องตั้งใน Cloudflare: KV binding ชื่อ KV · secret ชื่อ GOOGLE_CLIENT_SECRET และ OWNER_EMAIL · cron ตามที่บอกใน push/README.md
   เก็บใน KV: สิทธิ์ดูรายชื่อไฟล์ (drive.metadata.readonly อ่านเนื้อไฟล์และแก้ไฟล์ไม่ได้) · เครื่องที่เปิดแจ้งเตือน · ตำแหน่งที่เช็กถึง
   การล็อกอินที่จำไว้ (s:…) 30 วันต่อเครื่อง: สิทธิ์แก้ Drive และอ่านเมลถ้าเปิดใช้ เข้ารหัสด้วยกุญแจที่อยู่ในเครื่องนั้นที่เดียว
   ไม่เก็บชื่อไฟล์ และไม่เขียนชื่อไฟล์หรือสิทธิ์ใดๆ ลง log */
const CLIENT_ID = '762172155928-cgrd8o26vru8jg6csi2euq4hvgg9a3ej.apps.googleusercontent.com';
const ORIGIN = 'https://bellibus.github.io', SCOPE = 'https://www.googleapis.com/auth/drive.metadata.readonly';
const DAY = 864e5, MAX_DEV = 8, MAX_PAGES = 3, FOLDER = 'application/vnd.google-apps.folder', SHORTCUT = 'application/vnd.google-apps.shortcut';
const PUSH_HOST = /^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.notify\.windows\.com)$/;
const FIELDS = 'nextPageToken,newStartPageToken,changes(fileId,file(name,mimeType,trashed,ownedByMe,createdTime,sharedWithMeTime,properties,owners(displayName),sharingUser(displayName),lastModifyingUser(displayName,me)))';

class Oops extends Error { constructor(status, m, more) { super(m); this.status = status; this.more = more; } }
const utf = s => new TextEncoder().encode(s);
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt());
const join = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const hash = async s => b64(await crypto.subtle.digest('SHA-256', utf(s)));

/* ---------- Web Push: เข้ารหัสถึงเครื่องปลายทาง (RFC 8291) และลงลายเซ็นผู้ส่ง (RFC 8292) ---------- */
const hkdf = async (salt, key, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', key, 'HKDF', false, ['deriveBits']), n * 8));
/** fix = salt และกุญแจที่กำหนดเอง ใช้ในเทสต์เท่านั้น */
export async function seal(text, keys, fix) {
  const ua = unb64(keys.p256dh), salt = fix ? fix.salt : crypto.getRandomValues(new Uint8Array(16)), me = fix ? fix.pair : await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey)), peer = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: peer }, me.privateKey, 256));
  const ikm = await hkdf(unb64(keys.auth), shared, join(utf('WebPush: info\0'), ua, pub), 32);
  const cek = await hkdf(salt, ikm, utf('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, utf('Content-Encoding: nonce\0'), 12);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), join(utf(text), Uint8Array.of(2))));
  return join(salt, Uint8Array.of(0, 0, 16, 0, pub.length), pub, body);
}
async function vapid(endpoint, jwk) {
  const head = b64(utf('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(utf(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: ORIGIN })));
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return `vapid t=${head}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf(head)))}, k=${b64(join(Uint8Array.of(4), unb64(jwk.x), unb64(jwk.y)))}`;
}
/** คืน 'ok' · 'gone' = เครื่องนี้เลิกรับแล้ว · 'fail' */
async function push(dev, msg) {
  for (let n = 0; n < 2; n++) {
    try {
      const r = await fetch(dev.sub.endpoint, { method: 'POST', redirect: 'manual', headers: { Authorization: await vapid(dev.sub.endpoint, dev.vapid), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'normal' }, body: await seal(JSON.stringify(msg), dev.sub.keys) });
      if (r.ok) return 'ok'; if (r.status === 404 || r.status === 410) return 'gone';
      console.log('push', r.status); if (r.status < 500 && r.status !== 429) return 'fail';
    } catch (e) { console.log('push', e.name); }
  }
  return 'fail';
}

/* ---------- Google ---------- */
const token = async form => { const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams(form) }); return { status: r.status, ...await r.json().catch(() => ({})) }; };
/** แลก code แล้วถาม Google ว่าเป็นบัญชีไหน ต้องตรงกับ OWNER_EMAIL จึงเชื่อมได้ ไม่พึ่งการตั้งค่าโครงการใน Google Cloud อย่างเดียว */
const only = got => { if (!got.includes(SCOPE)) throw new Oops(403, 'ยังไม่ได้ติ๊กอนุญาตให้ดูรายชื่อไฟล์'); if (got.some(s => s !== SCOPE)) throw new Oops(403, 'Google ให้สิทธิ์มากเกินที่ต้องใช้ จึงยังไม่เปิดให้'); };
async function redeem(env, code, check) {
  let r; for (const redirect_uri of ['postmessage', ORIGIN]) { r = await token({ grant_type: 'authorization_code', code, client_id: CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri }); if (r.error !== 'redirect_uri_mismatch') break; }
  if (r.error === 'invalid_client') throw new Oops(500, 'รหัสลับของ Google ในเซิร์ฟเวอร์ไม่ถูกต้อง');
  if (!r.access_token) throw new Oops(403, 'Google ไม่ยืนยันสิทธิ์ ลองเชื่อมอีกครั้ง');
  check(String(r.scope || '').split(' '));
  const me = ((await api(r.access_token, '/about', { fields: 'user(emailAddress)' })).user || {}).emailAddress;
  if (!me || me.toLowerCase() !== String(env.OWNER_EMAIL).trim().toLowerCase()) throw new Oops(403, 'บัญชีนี้ไม่ใช่เจ้าของแอป');
  return r;
}
const api = async (at, path, query) => { const r = await fetch('https://www.googleapis.com/drive/v3' + path + '?' + new URLSearchParams(query), { headers: { Authorization: 'Bearer ' + at } }); if (!r.ok) throw new Oops(r.status, 'drive ' + r.status); return r.json(); };

/* ---------- เลือกว่าอะไรควรเตือน ---------- */
/** kind: share = มีคนแชร์มา · add = คนอื่นเพิ่มไฟล์ · mine = ไฟล์ใหม่ของตัวเองที่ไม่ได้มาจาก Drivedesk */
export function pick(f, since) {
  if (!f || f.trashed || f.mimeType === SHORTCUT || /^bellibus-drivedesk-/.test(f.name)) return null;
  const by = u => u && u.displayName || '', who = by(f.sharingUser) || by(f.owners && f.owners[0]);
  if (!f.ownedByMe && Date.parse(f.sharedWithMeTime) > since) return { kind: 'share', who };
  const born = Date.parse(f.createdTime); if (f.mimeType === FOLDER || !(born > since)) return null;
  if (!f.ownedByMe) return f.lastModifyingUser && f.lastModifyingUser.me ? null : { kind: 'add', who: by(f.lastModifyingUser) || who };
  const mark = +(f.properties || {}).drivedeskNew; return mark && Math.abs(mark - born) < 6e5 ? null : { kind: 'mine', who: '' }; // ส่งจาก Drivedesk เอง ไม่ต้องเตือน
}
const cut = (s, n) => { const a = [...String(s)]; return a.length > n ? a.slice(0, n - 1).join('') + '…' : a.join(''); };
export function compose(items, opts) {
  const a = items.filter(x => x.kind === 'mine' ? opts.mine : opts.others); if (!a.length) return [];
  const head = x => x.kind === 'share' ? (x.who ? cut(x.who, 40) + ' แชร์ให้คุณ' : 'มีคนแชร์ให้คุณ') : x.who ? 'ไฟล์ใหม่จาก ' + cut(x.who, 40) : 'ไฟล์ใหม่ใน Drive';
  if (opts.hide) return [{ t: 'Drivedesk', b: `มีไฟล์ใหม่ ${a.length} รายการ`, ids: a.slice(0, 20).map(x => x.id), tag: 'n' + a[0].id }];
  if (a.length <= 3) return a.map(x => ({ t: head(x), b: cut(x.name, 120), ids: [x.id], tag: x.id }));
  return [{ t: `ไฟล์ใหม่ ${a.length} รายการ`, b: a.slice(0, 3).map(x => cut(x.name, 50)).join('\n') + `\nและอีก ${a.length - 3} รายการ`, ids: a.slice(0, 20).map(x => x.id), tag: 'n' + a[0].id }];
}

/* ---------- รอบเช็ก ---------- */
const load = (env, k) => env.KV.get(k, 'json'), save = (env, k, v) => env.KV.put(k, JSON.stringify(v));
async function deliver(env, devs, make) {
  const gone = [], out = await Promise.all(Object.entries(devs).map(async ([id, d]) => { let r = 'ok'; for (const m of make(d)) { r = await push(d, m); if (r === 'gone') { gone.push([id, d.sub.endpoint]); break; } } return r; }));
  if (gone.length) { const now = await load(env, 'devs') || {}; for (const [id, ep] of gone) if (now[id] && now[id].sub.endpoint === ep) delete now[id]; await save(env, 'devs', now); }
  return out;
}
export async function check(env, now = Date.now()) {
  const [auth, devs] = await Promise.all([load(env, 'auth'), load(env, 'devs')]); if (!auth || !devs || !Object.keys(devs).length) return 'idle';
  const t = await token({ grant_type: 'refresh_token', refresh_token: auth.refresh, client_id: CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET });
  if (t.error === 'invalid_grant') { // ถูกยกเลิกสิทธิ์ เตือนครั้งเดียวแล้วหยุด ดีกว่าเงียบหายไป
    const cur = await load(env, 'auth'); if (cur && cur.refresh === auth.refresh) await env.KV.delete('auth'); await deliver(env, devs, () => [{ t: 'แจ้งเตือนไฟล์ใหม่หยุดทำงาน', b: 'Google ยกเลิกสิทธิ์แล้ว เปิด Drivedesk > ตั้งค่า > แจ้งเตือน เพื่อเชื่อมใหม่', ids: [], tag: 'auth' }]); return 'auth'; }
  if (!t.access_token) { console.log('token', t.status, t.error); return 'token'; }
  let st = await load(env, 'state'); if (!st || st.link !== auth.at) st = { link: auth.at, page: auth.page, seen: {}, at: 0 }; // เชื่อมใหม่ = เริ่มนับใหม่
  const since = Math.max(auth.at, now - DAY), found = []; let page = st.page, n = 0;
  try { for (;;) { const r = await api(t.access_token, '/changes', { pageToken: page, pageSize: 200, includeRemoved: false, fields: FIELDS });
    for (const c of r.changes || []) { const p = pick(c.file, since), k = p && (p.kind === 'share' ? 's' : 'f') + c.fileId; if (!p || st.seen['s' + c.fileId] || st.seen[k]) continue; st.seen[k] = now; found.push({ ...p, id: c.fileId, name: c.file.name }); }
    page = r.nextPageToken || r.newStartPageToken || page; if (!r.nextPageToken || ++n >= MAX_PAGES) break; } }
  catch (e) { if (e.status !== 404 && e.status !== 410) { console.log(e.message); return 'drive'; } page = (await api(t.access_token, '/changes/startPageToken', {})).startPageToken; } // ตำแหน่งเก่าเกินไป เริ่มจากปัจจุบัน
  if (found.length) await deliver(env, devs, d => compose(found, d.opts));
  if (page !== st.page || now - st.at > 18e5) { for (const k in st.seen) if (now - st.seen[k] > 2 * DAY) delete st.seen[k]; await save(env, 'state', { ...st, page, at: now }); }
  return found.length;
}

/* ---------- จำการล็อกอิน ----------
   KV s:<id> = { pub, iv, ct, until }  ct ถอดได้ด้วย half ที่เครื่องส่งมากับคำขอเท่านั้น ใช้เสร็จแล้วทิ้ง ห้ามเก็บและห้ามลง log
   อายุนับจากวันที่ล็อกอิน ไม่ต่อเอง · ทุกคำขอต้องมีลายเซ็นของกุญแจที่ออกจากเครื่องไม่ได้ */
const KEEP = 30 * DAY, FULL = 'https://www.googleapis.com/auth/drive', MAIL = 'https://www.googleapis.com/auth/gmail.readonly', K43 = /^[\w-]{43}$/, EC = { name: 'ECDSA', namedCurve: 'P-256' };
const wide = got => { if (!got.includes(FULL)) throw new Oops(403, 'ยังไม่ได้ติ๊กอนุญาตให้ใช้ Google Drive ลองเข้าสู่ระบบอีกครั้ง'); if (got.some(s => s !== FULL && s !== MAIL)) throw new Oops(403, 'Google ให้สิทธิ์มากเกินที่ต้องใช้ จึงยังไม่เปิดให้'); };
const box = async (half, use) => crypto.subtle.importKey('raw', unb64(half), 'AES-GCM', false, [use]);
const setup = env => !!(env.KV && env.GOOGLE_CLIENT_SECRET && String(env.OWNER_EMAIL || '').trim());
async function session(path, q, env, now = Date.now()) {
  if (path === '/s/hi') return { ok: setup(env) };
  if (!setup(env)) throw new Oops(500, 'เซิร์ฟเวอร์ยังตั้งค่าไม่ครบ');
  if (!K43.test(q.half)) throw new Oops(400, 'คำขอไม่ถูกต้อง');
  if (path === '/s/login') {
    const { x, y } = q.pub || {}; if (!K43.test(x) || !K43.test(y) || !q.code) throw new Oops(400, 'คำขอไม่ถูกต้อง');
    const g = await redeem(env, String(q.code), wide), out = { access_token: g.access_token, expires_in: g.expires_in, scope: g.scope }; if (!g.refresh_token) return out; // Google ไม่ให้สิทธิ์ต่อเนื่อง ใช้ได้ราว 1 ชั่วโมงแบบเดิม
    const id = await hash(x + '.' + y), iv = crypto.getRandomValues(new Uint8Array(12)), until = now + KEEP;
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: utf(id) }, await box(q.half, 'encrypt'), utf(g.refresh_token));
    await env.KV.put('s:' + id, JSON.stringify({ pub: { x, y }, iv: b64(iv), ct: b64(ct), until }), { expirationTtl: KEEP / 1000 }); return { ...out, id, until };
  }
  const gone = () => new Oops(401, 'หมดเวลาเข้าสู่ระบบ'), s = K43.test(q.id) && await load(env, 's:' + q.id); if (!s || s.until <= now) throw gone();
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', ...s.pub }, EC, false, ['verify']);
  if (typeof q.sig !== 'string' || !/^[\w-]{86}$/.test(q.sig) || !await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64(q.sig), utf(['dd-session', path, q.ts, q.half].join('\n')))) throw gone();
  if (!(Math.abs(now - q.ts) < 3e5)) throw new Oops(425, 'นาฬิกาของเครื่องไม่ตรง', { now });
  if (path === '/s/out') { await env.KV.delete('s:' + q.id); return {}; }
  let refresh; try { refresh = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(s.iv), additionalData: utf(q.id) }, await box(q.half, 'decrypt'), unb64(s.ct))); } catch (_) { throw gone(); }
  if (path === '/s/token') {
    const t = await token({ grant_type: 'refresh_token', refresh_token: refresh, client_id: CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET });
    if (t.error === 'invalid_grant') { await env.KV.delete('s:' + q.id); throw gone(); }
    if (!t.access_token) { console.log('session', t.status, t.error); throw new Oops(503, 'Google ยังไม่ตอบ ลองอีกครั้ง'); }
    return { access_token: t.access_token, expires_in: t.expires_in, scope: t.scope };
  }
  if (path === '/s/all') { // เครื่องหาย: ถอนสิทธิ์ที่ Google ก่อน token ที่ค้างในเครื่องอื่นจึงตายทันที แล้วลบทุกอย่างที่เก็บไว้ รวมเครื่องที่รับแจ้งเตือน
    const r = await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token: refresh }) }), dead = r.ok || (await r.json().catch(() => ({}))).error === 'invalid_token';
    if (!dead) { console.log('revoke', r.status); throw new Oops(503, 'Google ยังไม่ถอนสิทธิ์ให้ ยังไม่ได้ออกจากระบบ ลองอีกครั้ง'); }
    for (let cursor; ;) { const l = await env.KV.list({ prefix: 's:', cursor }); await Promise.all(l.keys.map(k => env.KV.delete(k.name))); if (l.list_complete) break; cursor = l.cursor; }
    await Promise.all(['devs', 'auth', 'state'].map(k => env.KV.delete(k))); return {};
  }
  throw new Oops(404, 'ไม่มีคำสั่งนี้');
}

/* ---------- คำขอจากหน้าแอป ---------- */
const opts = o => ({ others: !o || o.others !== false, mine: !o || o.mine !== false, hide: !!(o && o.hide) });
function subOk(s) { let u; try { u = new URL(s.endpoint); } catch (_) { throw new Oops(400, 'ข้อมูลเครื่องไม่ครบ'); }
  if (u.protocol !== 'https:' || u.port || !PUSH_HOST.test(u.hostname) || !s.keys || unb64(s.keys.p256dh).length !== 65 || unb64(s.keys.auth).length !== 16) throw new Oops(400, 'ข้อมูลเครื่องไม่ถูกต้อง');
  return { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }; }
async function handle(req, env) {
  const path = new URL(req.url).pathname, raw = await req.text(); if (raw.length > 8000) throw new Oops(413, 'คำขอใหญ่เกินไป');
  let q; try { q = JSON.parse(raw); } catch (_) { throw new Oops(400, 'คำขอไม่ถูกต้อง'); } if (q && path.startsWith('/s/')) return session(path, q, env); if (!q || !/^[\w-]{43}$/.test(q.key)) throw new Oops(401, 'ไม่รู้จักเครื่องนี้');
  const id = await hash(q.key);
  if (path === '/link') {
    if (!env.KV || !env.GOOGLE_CLIENT_SECRET || !String(env.OWNER_EMAIL || '').trim()) throw new Oops(500, 'เซิร์ฟเวอร์ยังตั้งค่าไม่ครบ');
    const v = q.vapid || {}, dev = { sub: subOk(q.sub || {}), vapid: { x: v.x, y: v.y, d: v.d }, opts: opts(q.opts) }; if (![v.x, v.y, v.d].every(x => /^[\w-]{43}$/.test(x)) || !q.code) throw new Oops(400, 'ข้อมูลเครื่องไม่ครบ');
    const g = await redeem(env, String(q.code), only), old = await load(env, 'auth'); if (!g.refresh_token && !old) throw new Oops(409, 'Google ไม่ได้ให้สิทธิ์ต่อเนื่อง ลองเชื่อมอีกครั้ง');
    if (g.refresh_token) await save(env, 'auth', old ? { ...old, refresh: g.refresh_token } : { refresh: g.refresh_token, at: Date.now(), page: (await api(g.access_token, '/changes/startPageToken', {})).startPageToken });
    const devs = await load(env, 'devs') || {}; for (const k in devs) if (devs[k].sub.endpoint === dev.sub.endpoint) delete devs[k];
    if (Object.keys(devs).length >= MAX_DEV) throw new Oops(409, 'เปิดแจ้งเตือนไว้หลายเครื่องแล้ว ปิดบางเครื่องก่อน');
    devs[id] = dev; await save(env, 'devs', devs);
    return { opts: dev.opts, sent: await push(dev, { t: 'เปิดแจ้งเตือนแล้ว', b: 'มีไฟล์ใหม่เมื่อไหร่ จะบอกตรงนี้', ids: [], tag: 'hello' }) };
  }
  const devs = await load(env, 'devs') || {}, dev = devs[id]; if (!dev) throw new Oops(401, 'เครื่องนี้ยังไม่ได้เปิดแจ้งเตือน');
  if (path === '/me') { if (q.sub && q.sub.endpoint !== dev.sub.endpoint) { dev.sub = subOk(q.sub); await save(env, 'devs', devs); } const [a, s] = await Promise.all([load(env, 'auth'), load(env, 'state')]); return { opts: dev.opts, linked: !!a, at: s && a && s.link === a.at ? s.at : 0 }; }
  if (path === '/set') { dev.opts = opts(q.opts); await save(env, 'devs', devs); return { opts: dev.opts }; }
  if (path === '/test') return { sent: await push(dev, { t: 'ทดสอบแจ้งเตือน', b: 'เห็นข้อความนี้ = ใช้ได้แล้ว', ids: [], tag: 'test' }) };
  if (path === '/off') { delete devs[id]; if (Object.keys(devs).length) await save(env, 'devs', devs); else await Promise.all(['devs', 'auth', 'state'].map(k => env.KV.delete(k))); return {}; }
  throw new Oops(404, 'ไม่มีคำสั่งนี้');
}
export default {
  async fetch(req, env) {
    if (req.headers.get('Origin') !== ORIGIN) return new Response('Drivedesk', { status: req.method === 'GET' ? 200 : 403 });
    const h = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const say = (o, status = 200) => Response.json(o, { status, headers: h }); if (req.method !== 'POST') return say({ error: 'POST เท่านั้น' }, 405);
    try { return say(await handle(req, env)); } catch (e) { if (e instanceof Oops) return say({ error: e.message, ...e.more }, e.status); console.log(e.name); return say({ error: 'เซิร์ฟเวอร์ทำงานผิดพลาด' }, 500); }
  },
  async scheduled(ev, env) { console.log('check', await check(env)); }
};
