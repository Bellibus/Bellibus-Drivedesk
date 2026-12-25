/* session.js — จำการล็อกอินไว้ 30 วัน โดยไม่เก็บ token ของ Google ค้างในเครื่อง
   สิทธิ์ต่ออายุอยู่ที่เซิร์ฟเวอร์ (push/worker.mjs) แบบเข้ารหัส  กุญแจถอดอยู่ในเครื่องนี้ที่เดียว (half) เซิร์ฟเวอร์จำไว้ไม่ได้
   ทุกคำขอเซ็นด้วยกุญแจอีกดอก (priv) ที่เบราว์เซอร์ไม่ยอมให้ใครคัดลอกออก แม้แต่โค้ดของแอปเอง */
(function (root) {
const DB = 'dd-session', b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const open = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function idb(mode, fn) { const d = await open(); try { return await new Promise((ok, no) => { const t = d.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } }
const store = { get: () => idb('readonly', s => s.get('me')), put: v => idb('readwrite', s => { s.put(v, 'me'); }), clear: () => idb('readwrite', s => { s.clear(); }) };

function createSession({ url, store: st = store, fetch: f = (...a) => fetch(...a), now = () => Date.now() }) {
  let me = null, can = false, skew = 0;
  const say = (m, status) => Object.assign(new Error(m), { status });
  async function post(path, body) {
    let r; try { r = await f(url + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch (_) { throw say('ต่อเซิร์ฟเวอร์ล็อกอินไม่ได้ ลองอีกครั้ง', 0); }
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(say(d.error || 'เซิร์ฟเวอร์ล็อกอินตอบผิดพลาด', r.status), { now: d.now }); return d;
  }
  /** คำขอที่ลงลายเซ็น  นาฬิกาเครื่องเพี้ยน = เทียบกับเซิร์ฟเวอร์แล้วลองใหม่ครั้งเดียว */
  async function signed(path, s = me, again) {
    const ts = now() + skew, sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, s.priv, new TextEncoder().encode(['dd-session', path, ts, s.half].join('\n')));
    try { return await post(path, { id: s.id, ts, half: s.half, sig: b64(sig) }); }
    catch (e) { if (e.status === 425 && e.now && !again) { skew = e.now - now(); return signed(path, s, true); } throw e; }
  }
  const forget = async () => { me = null; await st.clear(); };
  /** อ่านของที่จำไว้ ถ้าไม่มีก็ถามว่าเซิร์ฟเวอร์รุ่นนี้จำให้ได้ไหม */
  const opened = (async () => {
    if (!url) return; try { me = await st.get() || null; } catch (e) { console.warn('อ่านการล็อกอินที่จำไว้ไม่ได้', e); return; }
    if (me && me.until <= now()) await forget().catch(() => { /* หมดอายุแล้ว ใช้ไม่ได้อยู่ดี */ });
    if (me) can = true; else post('/s/hi', {}).then(d => { can = d.ok === true; }, () => { /* เซิร์ฟเวอร์รุ่นเก่าหรือต่อไม่ได้ ใช้การล็อกอินแบบ 1 ชั่วโมง */ });
  })();
  return {
    opened, get on() { return !!me; }, get can() { return can; }, get until() { return me ? me.until : 0; },
    /** แลก code จากหน้าต่าง Google  คืน { access_token, expires_in, scope, kept } */
    async login(code) {
      const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']), { x, y } = await crypto.subtle.exportKey('jwk', k.publicKey), half = b64(crypto.getRandomValues(new Uint8Array(32)));
      const r = await post('/s/login', { code, pub: { x, y }, half }), old = me; if (!r.id) return { ...r, kept: false };
      const s = { id: r.id, priv: k.privateKey, half, until: r.until }; if (old) signed('/s/out', old).catch(() => { /* หมดอายุเองภายใน 30 วัน และเครื่องนี้ทิ้งกุญแจแล้ว */ });
      try { await st.put(s); me = s; } catch (e) { console.warn('จำการล็อกอินไม่ได้', e); signed('/s/out', s).catch(() => { /* หมดอายุเอง */ }); return { ...r, kept: false }; }
      return { ...r, kept: true };
    },
    /** token ใหม่โดยไม่ต้องกดอะไร  401 = ใช้ต่อไม่ได้แล้ว ต้องล็อกอินใหม่ */
    async token() { const s = me; if (!s) throw say('หมดเวลาเข้าสู่ระบบ', 401); try { return await signed('/s/token', s); } catch (e) { if (e.status === 401 && me === s) await forget().catch(x => console.warn(x)); throw e; } },
    /** ออกเฉพาะเครื่องนี้ ต่อเซิร์ฟเวอร์ไม่ได้ก็ทิ้งกุญแจในเครื่อง ของที่เซิร์ฟเวอร์จึงถอดไม่ออกอีก */
    async out() { const s = me; if (!s) return; await signed('/s/out', s).catch(e => console.warn('ออกจากระบบที่เซิร์ฟเวอร์:', e)); await forget(); },
    async all() { const r = await signed('/s/all'); await forget(); return r; }
  };
}
const X = { createSession }; if (typeof module !== 'undefined') module.exports = X; else root.DeskSession = X;
})(typeof window === 'undefined' ? globalThis : window);
