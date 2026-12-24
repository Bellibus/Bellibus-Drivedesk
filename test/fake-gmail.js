/* Gmail จำลอง ข้อมูลทั้งหมดสมมติ รับเฉพาะ GET และคืนเฉพาะช่องที่ Gmail คืนจริง */
const b64 = s => Buffer.from(s).toString('base64url');
module.exports = function (o = {}) {
  const M = [], hits = [], files = {}; let k = 0;
  const add = (from, subject, x = {}) => { const id = 'm' + (++k), parts = [{ mimeType: 'multipart/alternative', filename: '', headers: [], body: { size: 0 }, parts: [{ mimeType: 'text/plain', filename: '', headers: [{ name: 'Content-Type', value: 'text/plain; charset="UTF-8"' }], body: { size: 9, data: b64(x.text || 'ข้อความ') } }, ...(x.html ? [{ mimeType: 'text/html', filename: '', headers: [], body: { size: 9, data: b64(x.html) } }] : [])] }];
    (x.files || []).forEach((f, i) => { const aid = id + 'a' + i; files[aid] = f.data; parts.push({ mimeType: f.mime, filename: f.cid ? 'logo.png' : f.name, headers: [{ name: 'Content-Disposition', value: f.cid ? 'inline' : 'attachment' }, ...(f.cid ? [{ name: 'Content-ID', value: `<${f.cid}>` }] : [])], body: { size: f.data.length, attachmentId: aid } }); });
    const m = { id, threadId: 't' + id, labelIds: ['INBOX', ...(x.read ? [] : ['UNREAD']), ...(x.star ? ['STARRED'] : [])], snippet: x.snip || 'ตัวอย่างข้อความ', internalDate: String(x.at || Date.now() - k * 36e5), payload: { mimeType: 'multipart/mixed', filename: '', headers: [{ name: 'From', value: from }, { name: 'To', value: 't@example.com' }, { name: 'Subject', value: subject }], body: { size: 0 }, parts }, q: x.group || 'primary' }; M.push(m); return m; };
  const err = (status, reason, message = reason) => ({ status, body: { error: { message, errors: [{ reason }] } } });
  function handle(method, href, headers) {
    const u = new URL(href), q = u.searchParams, p = u.pathname.replace('/gmail/v1/users/me', ''); hits.push(method + ' ' + p + u.search); if (method !== 'GET') return err(405, 'readonly');
    if (o.token && headers.authorization !== 'Bearer ' + o.token()) return err(401, 'authError'); if (o.off && o.off()) return err(403, 'accessNotConfigured', 'Gmail API has not been used in project 1 before or it is disabled.');
    const a = /\/attachments\/(.+)$/.exec(p); if (a) return { status: 200, body: { size: 1, data: files[a[1]].toString('base64url') } };
    if (p === '/messages') { const s = q.get('q') || '', at = +q.get('pageToken') || 0, n = +q.get('maxResults'), after = +(/after:(\d+)/.exec(s) || [0, 0])[1] * 1000, grp = (/category:(\w+)/.exec(s) || [])[1], from = (/from:(\S+)/.exec(s) || [])[1], word = s.split(' ').filter(w => w && !/^\w+:/.test(w)).join(' ');
      const l = M.filter(m => +m.internalDate >= after && (!/is:unread/.test(s) || m.labelIds.includes('UNREAD')) && (!/is:starred/.test(s) || m.labelIds.includes('STARRED')) && (!/has:attachment/.test(s) || m.payload.parts.length > 1) && (!grp || m.q === grp) && (!from || m.payload.headers[0].value.includes(from)) && (!word || m.payload.headers[2].value.includes(word))).sort((x, y) => y.internalDate - x.internalDate);
      return { status: 200, body: { messages: l.length ? l.slice(at, at + n).map(m => ({ id: m.id, threadId: m.threadId })) : undefined, nextPageToken: at + n < l.length ? String(at + n) : undefined } }; }
    const m = M.find(m => '/messages/' + m.id === p); if (!m) return err(404, 'notFound'); const { q: _, ...r } = m; return { status: 200, body: q.get('fields') ? JSON.parse(JSON.stringify(r, (k, v) => k === 'data' ? undefined : v)) : r };
  }
  return { add, handle, hits, M };
};
