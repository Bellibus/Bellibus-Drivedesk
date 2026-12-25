/* push.js — แจ้งเตือนไฟล์ใหม่แม้ปิดแอป: ขออนุญาตเครื่องนี้ แล้วฝากให้เซิร์ฟเวอร์ (push/worker.mjs) คอยเช็ก
   กุญแจในเครื่อง (localStorage dd-push) สั่งได้แค่แจ้งเตือนของเครื่องนี้ ใช้เปิด Drive ไม่ได้ */
(function (root) {
const SCOPE = 'https://www.googleapis.com/auth/drive.metadata.readonly', SAVED = 'dd-push', BOX = 'dd-push', AT = './push-open';
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** ภาพรวมของเครื่อง: ready ใช้ได้ · home ต้องเพิ่มที่หน้าจอโฮมก่อน · none เบราว์เซอร์ไม่รองรับ */
function device(w = root) {
  const n = w.navigator, ios = /iPhone|iPad|iPod/.test(n.userAgent) || n.platform === 'MacIntel' && n.maxTouchPoints > 1, app = n.standalone === true || w.matchMedia('(display-mode: standalone)').matches;
  if (ios && !app) return 'home'; return 'serviceWorker' in n && 'PushManager' in w && 'Notification' in w ? 'ready' : 'none';
}
function createPush({ url, clientId, esc, icon, dlg, toast, isOpen, show }) {
  let me = null, busy = '', err = '', info = null; try { me = JSON.parse(localStorage.getItem(SAVED)); } catch (_) { /* ไม่เคยเปิด */ }
  const keep = v => { me = v; try { v ? localStorage.setItem(SAVED, JSON.stringify(v)) : localStorage.removeItem(SAVED); } catch (_) { /* จำไม่ได้ ต้องเปิดใหม่รอบหน้า */ } };
  const ask = async (path, body) => { let r; try { r = await fetch(url + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: me && me.key, ...body }) }); } catch (_) { throw Object.assign(new Error('ต่อเซิร์ฟเวอร์แจ้งเตือนไม่ได้ ลองอีกครั้ง'), { status: 0 }); }
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || 'เซิร์ฟเวอร์แจ้งเตือนตอบผิดพลาด'), { status: r.status }); return d; };
  const reg = () => navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready);
  const mine = async () => { const r = await navigator.serviceWorker.getRegistration(); return r ? r.pushManager.getSubscription() : null; };
  const paint = () => { if (isOpen() && document.querySelector('#pushbox')) open(); };
  const step = async (name, fn) => { if (busy) return; busy = name; err = ''; paint(); try { await fn(); } catch (e) { console.warn('แจ้งเตือน:', e); err = e.message; } busy = ''; paint(); };
  const on = () => !!(me && me.on);
  const tog = (k, t, v, s) => `<button class="tog" role="switch" aria-checked="${v}" data-act="pushset" data-k="${k}"${busy ? ' disabled' : ''}>${t}<i></i></button>${s ? `<p class="mute sm">${s}</p>` : ''}`;
  function body() {
    const d = device(), wait = t => busy ? `<i class="spin"></i>${t}` : '';
    if (d === 'home') return `<p>iPhone ให้แจ้งเตือนได้เฉพาะแอปที่อยู่บนหน้าจอโฮม</p><p>ใน Safari กด <b>แชร์</b> แล้วเลือก <b>เพิ่มไปยังหน้าจอโฮม</b> จากนั้นเปิด Drivedesk จากไอคอนใหม่ แล้วกลับมาที่หน้านี้</p>`;
    if (d === 'none') return '<p>เบราว์เซอร์นี้รับแจ้งเตือนไม่ได้ ลอง Chrome หรือ Edge บนคอม หรือ iPhone ที่ใช้ iOS 16.4 ขึ้นไป</p>';
    if (Notification.permission === 'denied') return '<p>เครื่องนี้ปิดแจ้งเตือนของ Drivedesk ไว้</p><p>บน iPhone ไปที่ <b>ตั้งค่า > แจ้งเตือน > Drivedesk</b> แล้วเปิด <b>อนุญาตการแจ้งเตือน</b></p><p>บนคอม กดไอคอนหน้าที่อยู่เว็บแล้วอนุญาตการแจ้งเตือน</p>';
    if (on()) { const o = me.opts; return `${info && !info.linked ? '<p class="err">Google ยกเลิกสิทธิ์แล้ว ต้องเชื่อมใหม่</p><button class="btn" data-act="pushlink"' + (busy ? ' disabled' : '') + `>${wait('กำลังเชื่อม') || 'เชื่อม Google ใหม่'}</button>` : `<p>เปิดอยู่ในเครื่องนี้ เช็กไฟล์ใหม่ราวทุก 5 นาที</p>${info && info.at ? `<p class="mute sm">เซิร์ฟเวอร์ทำงานล่าสุด ${new Date(info.at).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>` : ''}`}
      <h3>เตือนเมื่อ</h3>${tog('others', 'คนอื่นแชร์หรือเพิ่มไฟล์', o.others)}${tog('mine', 'ไฟล์ใหม่ของฉันจากที่อื่น', o.mine, 'เช่น ไฟล์ที่ส่งเข้า Drive จากแอปอื่น ไฟล์ที่อัปโหลดจาก Drivedesk ไม่เตือน')}<h3>ความเป็นส่วนตัว</h3>${tog('hide', 'ซ่อนชื่อไฟล์ในแจ้งเตือน', o.hide, 'บอกแค่จำนวน เหมาะกับไฟล์ที่ไม่อยากให้เห็นบนหน้าจอล็อก')}
      <div class="chips"><button class="btn q" data-act="pushtest"${busy ? ' disabled' : ''}>ลองส่งแจ้งเตือน</button><button class="btn q" data-act="pushoff"${busy ? ' disabled' : ''}>ปิดแจ้งเตือน</button></div>`; }
    return me && me.sub ? `<p><b>ขั้นที่ 2 จาก 2</b> เชื่อม Google เพื่อให้เซิร์ฟเวอร์รู้ว่ามีไฟล์ใหม่</p><p class="mute sm">ให้สิทธิ์ดูรายชื่อไฟล์เท่านั้น เปิดอ่านเนื้อไฟล์หรือแก้ไฟล์ไม่ได้</p><button class="btn" data-act="pushlink"${busy ? ' disabled' : ''}>${wait('กำลังเชื่อม') || 'เชื่อม Google'}</button>`
      : `<p>มีคนแชร์ไฟล์ให้ หรือมีไฟล์ใหม่เข้า Drive จะเด้งบอกแม้ปิดแอปอยู่</p><p><b>ขั้นที่ 1 จาก 2</b> อนุญาตให้เครื่องนี้แจ้งเตือน</p><button class="btn" data-act="pushon"${busy ? ' disabled' : ''}>${wait('กำลังขออนุญาต') || 'อนุญาตแจ้งเตือน'}</button>`;
  }
  function open() { dlg('แจ้งเตือน', `<div id="pushbox" style="display:contents">${body()}${err ? `<p class="err" role="alert">${esc(err)}</p>` : ''}</div>`); }
  const refresh = async () => { if (!url || !on() || device() !== 'ready') return; try { const s = await mine(); if (!s) { keep(null); return paint(); } info = await ask('/me', { sub: s.toJSON() }); keep({ ...me, opts: info.opts }); } catch (e) { if (e.status === 401) keep(null); else console.warn('แจ้งเตือน:', e); } paint(); };
  const code = () => new Promise((ok, no) => { if (!(root.google && google.accounts && google.accounts.oauth2)) return no(new Error('หน้าเข้าสู่ระบบของ Google ยังโหลดไม่เสร็จ ลองอีกครั้ง'));
    google.accounts.oauth2.initCodeClient({ client_id: clientId, scope: SCOPE, include_granted_scopes: false, ux_mode: 'popup', callback: r => r.code ? ok(r.code) : no(new Error('เชื่อมไม่สำเร็จ: ' + (r.error || 'ไม่ได้รับคำตอบ'))), error_callback: e => no(new Error(e.type === 'popup_failed_to_open' ? 'เบราว์เซอร์บล็อกหน้าต่างของ Google อนุญาตป๊อปอัปแล้วลองใหม่' : 'ปิดหน้าต่างของ Google ไปก่อน')) }).requestCode(); });
  const drop = async () => { const s = await mine(); if (s) await s.unsubscribe(); };
  const acts = {
    push: () => { err = ''; open(); refresh(); },
    pushon: () => { const p = Notification.requestPermission(); // ต้องเรียกทันทีที่กด iPhone จึงจะถาม
      return step('on', async () => { if (await p !== 'granted') throw new Error('ยังไม่ได้อนุญาตแจ้งเตือน'); const r = await reg(); await drop();
        const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']), { x, y, d } = await crypto.subtle.exportKey('jwk', k.privateKey);
        const s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: await crypto.subtle.exportKey('raw', k.publicKey) });
        keep({ key: b64(crypto.getRandomValues(new Uint8Array(32))), sub: true, vapid: { x, y, d }, opts: { others: true, mine: true, hide: false } }); if (!s) throw new Error('เครื่องนี้ไม่ยอมเปิดแจ้งเตือน'); }); },
    pushlink: () => { const c = code(); return step('link', async () => { const v = await c, s = await mine(); if (!s) { keep(null); throw new Error('เครื่องนี้ยกเลิกแจ้งเตือนไปแล้ว เริ่มขั้นที่ 1 ใหม่'); }
      const r = await ask('/link', { code: v, sub: s.toJSON(), vapid: me.vapid, opts: me.opts }); info = { linked: true, at: 0 }; keep({ ...me, on: true, opts: r.opts }); if (r.sent !== 'ok') throw new Error('เชื่อมแล้ว แต่ส่งข้อความแรกไม่ถึงเครื่องนี้ กด “ลองส่งแจ้งเตือน” อีกครั้ง'); }); },
    pushset: b => step('set', async () => { const o = { ...me.opts, [b.dataset.k]: !me.opts[b.dataset.k] }; keep({ ...me, opts: (await ask('/set', { opts: o })).opts }); }),
    pushtest: () => step('test', async () => { if ((await ask('/test')).sent !== 'ok') throw new Error('ส่งไม่ถึงเครื่องนี้ ลองปิดแล้วเปิดแจ้งเตือนใหม่'); toast('ส่งแล้ว รอเด้งสักครู่'); }),
    pushoff: () => step('off', async () => { try { await ask('/off'); } catch (e) { if (e.status !== 401) throw e; } await drop(); keep(null); info = null; toast('ปิดแจ้งเตือนในเครื่องนี้แล้ว'); })
  };
  /** หยิบไฟล์ที่ฝากไว้ตอนกดแจ้งเตือน เก่าเกิน 10 นาทีไม่เปิด */
  async function take() { if (!('caches' in root) || !url) return; try { const c = await caches.open(BOX), r = await c.match(AT); if (!r) return; const m = await r.json(); await c.delete(AT); if (Date.now() - m.at < 6e5 && Array.isArray(m.ids)) await show(m.ids.map(String)); } catch (e) { console.warn('แจ้งเตือน:', e); } }
  return { acts, take, on, start: refresh,
    row: () => url ? `<h3>แจ้งเตือน</h3><button class="opt" data-act="push"><span class="fi" style="--c:var(--fill)">${icon('bell')}</span><span class="grow">ไฟล์ใหม่<br><span class="mute sm">${on() ? 'เปิดอยู่ในเครื่องนี้' : 'เด้งบอกแม้ปิดแอป'}</span></span>${icon('right')}</button>` : '',
    listen: ready => { if (url && 'serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'dd-push' && ready()) take(); }); },
    /** ออกจากระบบ: เครื่องนี้ต้องหยุดเห็นชื่อไฟล์ แม้ต่อเซิร์ฟเวอร์ไม่ได้ก็ยกเลิกที่เครื่องได้ */
    forget: async () => { if (!me || !url) return; if (on()) await ask('/off').catch(e => console.warn('แจ้งเตือน:', e)); await drop().catch(e => console.warn('แจ้งเตือน:', e)); keep(null); } };
}
const X = { createPush, device, SCOPE }; if (typeof module !== 'undefined') module.exports = X; else root.DeskPush = X;
})(typeof window === 'undefined' ? globalThis : window);
