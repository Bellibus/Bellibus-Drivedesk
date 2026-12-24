/* Drive จำลองที่รับคำขอ HTTP แบบเดียวกับ API จริง ข้อมูลทั้งหมดสมมติ ตั้งใจให้เข้มเท่าของจริง: ไฟล์คนอื่น สิทธิ์ และการล้มกลางทาง */
const F = 'application/vnd.google-apps.folder';
module.exports = function (o = {}) {
  let k = 0, tok = 1; const N = {}, log = [], hits = {};
  const add = (id, name, parent, x = {}) => N[id] = { id, name, mimeType: x.folder ? F : x.mime || 'application/pdf', parents: parent ? [parent] : undefined, size: x.folder ? undefined : String(x.size || 5e5), modifiedTime: x.at || new Date(Date.now() - (++k) * 36e5).toISOString(), ownedByMe: x.own !== false, owners: [{ displayName: x.own === false ? 'เพื่อน' : 'ฉัน' }], trashed: false, md5Checksum: x.md5, webViewLink: 'https://drive.google.com/file/d/' + id, properties: x.properties, starred: false, text: x.text, bin: x.bin, words: x.words };
  const d = (id, n, p, x) => add(id, n, p, { ...x, folder: true });
  d('root', 'My Drive'); d('home', 'Bellibus Drivedesk', 'root'); d('arc', 'Archive', 'home'); d('sys', 'ระบบ', 'home');
  d('docs', 'เอกสาร', 'root'); d('sub', 'งานย่อย', 'docs'); d('sub2', 'ชั้นสอง', 'sub'); d('free', 'โฟลเดอร์ทั่วไป', 'root'); d('other', 'อีกโฟลเดอร์', 'root');
  d('vault', 'ของแอปอื่น', 'root'); d('vin', 'ข้างใน', 'vault'); add('vfile', 'locked.pdf', 'vin'); d('wrap', 'ห่อ', 'root'); d('lockin', 'ล็อกซ้อน', 'wrap');
  add('sheet', 'ฐานข้อมูล', 'root', { mime: 'application/vnd.google-apps.spreadsheet' });
  add('a', 'ก.pdf', 'docs'); add('b', 'ข.pdf', 'docs'); add('c', 'ค.pdf', 'docs'); add('theirs', 'ของเพื่อน.pdf', 'docs', { own: false }); add('lost', 'ไม่รู้ที่อยู่.pdf', null);
  for (let i = 1; i <= 6; i++) add('t' + i, `TEST-00${i}.docx`, 'root', { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  add('x1', '<img src=x onerror=window.HACK=1>.pdf', 'root'); add('d1', 'ใหญ่.pdf', 'free', { size: 9e7, md5: 'm' }); add('d2', 'ใหญ่ สำเนา.pdf', 'other', { size: 9e7, md5: 'm' });
  const cfg = { app: 'bellibus-drivedesk', v: 1, me: 'ผู้ทดสอบ', sys: { home: 'home', archive: 'arc', system: 'sys' }, locks: { ready: true, trees: ['vault', 'lockin'], items: ['sheet'] }, main: { docs: 'w' }, fileCat: {}, autoSort: false, pins: [], deleteMode: 'archive', log: [], cats: [{ id: 'w', n: 'งาน', ic: 'brief', c: '#3c7fe0' }, { id: 'me', n: 'ส่วนตัว', ic: 'star', c: '#cf8d1c' }], rules: [{ re: '^TEST-', label: 'ชื่อขึ้นต้น TEST', cat: 'w', to: 'sub' }], naming: [{ path: 'งานย่อย', re: '^TST-\\d{3}-\\(.+\\)$', hint: 'TST-เลข-(เรื่อง)' }, { path: 'เอกสาร', re: '^\\d{4}_', hint: 'ปี_ชื่อ' }] };
  if (!o.noConfig) add('cfg', 'bellibus-drivedesk-config.json', 'sys', { mime: 'application/json', text: JSON.stringify(cfg) });
  const pub = f => { const { text, bin, words, ...r } = f; return r; }, err = (status, reason, message = reason) => ({ status, body: { error: { message, errors: [{ reason }] } } });
  const bump = id => { log.push(id); tok++; };
  function handle(method, href, headers, raw) {
    const u = new URL(href), q = u.searchParams, p = u.pathname; hits[method + ' ' + p] = (hits[method + ' ' + p] || 0) + 1;
    if (o.token && headers.authorization !== 'Bearer ' + o.token()) return err(401, 'authError');
    const over = o.fault && o.fault(method, p, q); if (over) return over === 'net' ? 'net' : over;
    const up = p.startsWith('/upload'), id = (p.match(/\/files\/([^/]+)/) || [])[1], f = id && N[decodeURIComponent(id)];
    if (p.endsWith('/about')) return { status: 200, body: { user: { displayName: 'T', emailAddress: 't@example.com' }, storageQuota: { limit: String(15 * 2 ** 30), usage: String(3 * 2 ** 30) } } };
    if (p.endsWith('/startPageToken')) return { status: 200, body: { startPageToken: String(tok) } };
    if (p.endsWith('/changes')) { const ids = [...new Set(log.slice(+q.get('pageToken') - 1))]; return { status: 200, body: { newStartPageToken: String(tok), changes: ids.map(i => N[i] ? { fileId: i, removed: false, file: pub(N[i]) } : { fileId: i, removed: true }) } }; }
    if (id && !f) return err(404, 'notFound');
    if (/\/permissions/.test(p)) { if (method === 'GET') return { status: 200, body: { permissions: [{ id: 'p0', role: 'owner', type: 'user', emailAddress: 't@example.com' }, ...(f.perms || [])] } }; if (method === 'DELETE') { f.perms = f.perms.filter(x => !p.endsWith(x.id)); return { status: 204 }; } (f.perms ||= []).push({ id: 'p' + (++k), type: 'user', ...JSON.parse(raw) }); return { status: 200, body: { id: 'p' + k } }; }
    if (method === 'GET' && f && p.endsWith('/export')) return f.bin ? { status: 200, buf: f.bin } : err(403, 'exportSizeLimitExceeded');
    if (method === 'GET' && f && f.bin && q.get('alt')) { const g = /bytes=(\d+)-(\d+)/.exec(headers.range || ''); return g ? { status: 206, buf: f.bin.subarray(+g[1], +g[2] + 1) } : { status: 200, buf: f.bin }; }
    if (method === 'GET' && f) return q.get('alt') ? { status: 200, text: f.text || '' } : { status: 200, body: pub(f) };
    if (method === 'GET') { const s = q.get('q'), ft = (s.match(/fullText contains '((?:[^'\\]|\\.)*)'/) || [])[1]; hits[ft != null ? 'inside' : s === 'trashed = false' ? 'full' : 'list'] = (hits[ft != null ? 'inside' : s === 'trashed = false' ? 'full' : 'list'] || 0) + 1; const a = Object.values(N).filter(x => x.id !== 'root' && (ft == null || (x.name + ' ' + (x.words || '')).includes(ft.replace(/\\(.)/g, '$1'))) && x.trashed === /trashed = true/.test(s) && (!/in owners/.test(s) || x.ownedByMe) && (!/in parents/.test(s) || (x.parents || [])[0] === s.match(/'([^']+)' in parents/)[1]) && (!/name = '/.test(s) || x.name === s.match(/name = '([^']+)'/)[1])); const at = +q.get('pageToken') || 0; return { status: 200, body: { files: a.slice(at, at + 7).map(pub), nextPageToken: at + 7 < a.length ? String(at + 7) : undefined } }; }
    if (method === 'PATCH' && up) { if (typeof raw === 'string') f.text = raw; else f.bin = Buffer.from(raw); bump(f.id); return { status: 200, body: { id: f.id } }; }
    if (method === 'PATCH') { if (!f.ownedByMe) return err(403, 'insufficientFilePermissions'); const b = JSON.parse(raw || '{}');
      if (q.get('addParents')) { if (!N[q.get('addParents')]) return err(404, 'notFound'); f.parents = [q.get('addParents')]; } if (b.name) f.name = b.name; if ('trashed' in b) f.trashed = b.trashed; if ('starred' in b) f.starred = b.starred;
      if (b.properties) { f.properties = { ...f.properties, ...b.properties }; Object.keys(f.properties).forEach(x => f.properties[x] === null && delete f.properties[x]); } bump(f.id); return { status: 200, body: pub(f) }; }
    if (method === 'PUT') { const b = JSON.parse(q.get('b')), n = add('u' + (++k), b.name, b.parents[0], { size: raw ? raw.length : 1 }); bump(n.id); return { status: 200, body: pub(n) }; }
    if (method === 'POST' && up) return { status: 200, body: {}, location: 'https://www.googleapis.com/upload/drive/v3/files?upload_id=1&b=' + encodeURIComponent(raw) };
    if (method === 'POST') { const b = JSON.parse(raw), n = add('n' + (++k), b.name, b.parents[0], { mime: f ? f.mimeType : b.mimeType }); bump(n.id); return { status: 200, body: pub(n) }; }
    if (method === 'DELETE') { delete N[id]; return { status: 204 }; }
    return err(400, 'bad');
  }
  const fetch = async (href, i = {}) => { const h = Object.fromEntries(Object.entries(i.headers || {}).map(([a, b]) => [a.toLowerCase(), b])), r = handle(i.method || 'GET', href, h, i.body); if (r === 'net') throw new TypeError('net'); const t = r.text != null ? r.text : JSON.stringify(r.body || {}); return { ok: r.status < 300, status: r.status, headers: { get: n => n === 'Location' ? r.location : null }, json: async () => JSON.parse(t), text: async () => t }; };
  return { N, cfg, handle, fetch, hits, add, d, bump, config: () => JSON.parse(N.cfg.text) };
};
