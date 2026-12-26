/* รับแจ้งเตือนตอนแอปปิดอยู่ ไม่เก็บหน้าเว็บไว้ในเครื่อง และไม่ยุ่งกับการโหลดหน้า
   iPhone บางรุ่นไม่ยอมเปิดหน้าตามลิงก์ในแจ้งเตือน จึงฝากรหัสไฟล์ไว้ในเครื่อง แล้วให้หน้าแอปมาหยิบไปเปิด (push.js) */
const BOX = 'dd-push', AT = './push-open';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch (_) { /* อ่านไม่ได้ก็ยังต้องแสดง ไม่เช่นนั้น iPhone จะยกเลิกแจ้งเตือน */ }
  // เซิร์ฟเวอร์แจ้งเตือนรุ่นเดิมยังส่งชื่อเก่าของแอปมา
  if (m.t === 'Drivedesk') m.t = 'Drivemori'; if (m.tag === 'auth' && m.b) m.b = m.b.replace('Drivedesk', 'Drivemori');
  e.waitUntil(self.registration.showNotification(m.t || 'Drivemori', { body: m.b || 'มีไฟล์ใหม่', tag: m.tag, icon: 'icon-192.png?v=2', badge: 'icon-192.png?v=2', lang: 'th', data: { ids: m.ids || [] } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const ids = (e.notification.data || {}).ids || [];
  e.waitUntil((async () => {
    if (ids.length) await (await caches.open(BOX)).put(AT, new Response(JSON.stringify({ ids, at: Date.now() })));
    const w = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => c.url.startsWith(self.registration.scope));
    if (!w) return self.clients.openWindow('./'); w.postMessage('dd-push'); return w.focus();
  })());
});
