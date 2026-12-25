/* เซิร์ฟเวอร์ตัวจริง (push/worker.mjs) กับ KV และ Google จำลอง ใช้ร่วมกันใน test_session.mjs และ ui_keep.js */
import W from '../push/worker.mjs';
export const DRIVE = 'https://www.googleapis.com/auth/drive', GMAIL = 'https://www.googleapis.com/auth/gmail.readonly', O = 'https://bellibus.github.io';
export function world() {
  const kv = new Map(), w = { kv, ttl: [], who: 'owner@example.com', scope: DRIVE, give: true, dead: false, down: false, revoked: [], n: 0, asked: [], stuck: false };
  w.env = { GOOGLE_CLIENT_SECRET: 's', OWNER_EMAIL: 'owner@example.com', KV: { get: async k => kv.has(k) ? JSON.parse(kv.get(k)) : null, put: async (k, v, o) => { kv.set(k, v); w.ttl.push(o && o.expirationTtl); }, delete: async k => { kv.delete(k); }, list: async ({ prefix, cursor }) => { const a = [...kv.keys()].filter(k => k.startsWith(prefix)); return { keys: a.slice(0, 2).map(name => ({ name })), list_complete: a.length <= 2, cursor: 'c' }; } } };
  const J = (o, s = 200) => Response.json(o, { status: s });
  w.google = async (u, i = {}) => { u = new URL(u);
    if (u.pathname === '/revoke') { if (w.stuck) return J({}, 500); w.revoked.push(i.body.get('token')); w.dead = true; return J({}); }
    if (u.pathname === '/token') { const f = i.body; if (f.get('grant_type') === 'refresh_token') { w.asked.push(f.get('refresh_token')); return w.down ? J({}, 500) : w.dead ? J({ error: 'invalid_grant' }, 400) : J({ access_token: 'at' + ++w.n, expires_in: 3600, scope: w.scope }); }
      return f.get('code') === 'good' ? J({ access_token: 'at' + ++w.n, expires_in: 3600, scope: w.scope, ...(w.give ? { refresh_token: 'REFRESH' + w.n } : {}) }) : J({ error: 'invalid_grant' }, 400); }
    if (u.pathname.endsWith('/about')) return J({ user: { emailAddress: w.who } }); throw new Error('ไม่รู้จัก ' + u); };
  /** ยิงเข้าเซิร์ฟเวอร์แบบที่เบราว์เซอร์ทำ */
  w.fetch = async (u, i, origin = O) => { const was = globalThis.fetch; globalThis.fetch = w.google; try { return await W.fetch(new Request(u, { ...i, headers: { ...i.headers, Origin: origin } }), w.env); } finally { globalThis.fetch = was; } };
  return w;
}
