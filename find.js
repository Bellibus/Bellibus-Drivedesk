/* find.js — ช่องค้นหาเดียวจบ: ให้คะแนนชื่อไฟล์ โฟลเดอร์ ชุดงาน หมวด และคำสั่งในแอป ไม่มีส่วนที่คุยกับ Drive
   พิมพ์หลายคำเว้นวรรคได้ ไม่ต้องเรียงลำดับ คำที่ไม่อยู่ในชื่อใช้ชื่อโฟลเดอร์ที่ครอบ หมวด หรือชนิดไฟล์แทนได้ แต่ต้องมีอย่างน้อยหนึ่งคำอยู่ในชื่อ */
(function (root) {
/** ตัวพิมพ์ใหญ่เล็ก และสระอำที่พิมพ์มาสองแบบ ถือว่าเหมือนกัน */
const norm = s => String(s == null ? '' : s).normalize('NFKC').toLowerCase();
const words = q => [...new Set(norm(q).split(/\s+/).filter(Boolean))].slice(0, 8);
const EDGE = /[\s\-_.,()\[\]/·+]/;
/** ตำแหน่งที่เจอ: ต้นชื่อดีกว่าต้นคำ ต้นคำดีกว่ากลางคำ · 0 = ไม่เจอ */
const rank = (h, w) => { let i = h.indexOf(w), best = 0; for (; i >= 0 && best < 3; i = h.indexOf(w, i + 1)) best = Math.max(best, i === 0 ? 3 : EDGE.test(h[i - 1]) ? 2 : 1); return best; };

/** list = [{ n, more }]  more = คำประกอบที่ใช้ค้นได้แต่ไม่ใช่ชื่อ   คืน 0 เมื่อไม่ตรง */
function score(name, more, q, ws) {
  let hit = 0, sum = 0;
  for (const w of ws) { const r = rank(name, w); if (r) { hit++; sum += r * 10; } else if (more.includes(w)) sum += 2; else return 0; }
  if (!hit) return 0; const whole = norm(q).trim();
  if (name === whole || name.replace(/\.[a-z][a-z0-9]{0,4}$/, '') === whole) sum += 60; else if (name.startsWith(whole)) sum += 30; else if (name.includes(whole)) sum += 15;
  return sum;
}
/** ค้นรายการไฟล์ เรียงจากตรงที่สุด คะแนนเท่ากันเอาที่แก้ล่าสุดก่อน   more(n) เรียกครั้งเดียวต่อรายการแล้วจำไว้ */
function createFinder(more) {
  let memo = new WeakMap();
  const hay = n => { let h = memo.get(n); if (!h) memo.set(n, h = [norm(n.n), norm(more(n))]); return h; };
  return { forget() { memo = new WeakMap(); },
    files(list, q) { const ws = words(q); if (!ws.length) return []; const out = []; for (const n of list) { const h = hay(n), s = score(h[0], h[1], q, ws); if (s) out.push([s + (n.star ? 4 : 0), n]); } return out.sort((a, b) => b[0] - a[0] || b[1].at - a[1].at).map(x => x[1]); } };
}
/** คำสั่ง: ทุกคำต้องอยู่ในชื่อหรือเป็นต้นคำของคำใกล้เคียง (k) พิมพ์ตัวเดียวยังไม่ขึ้น จะได้ไม่บังผลไฟล์ */
function commands(list, q, max = 4) {
  const ws = words(q), whole = norm(q).trim(); if (whole.length < 2) return [];
  return list.map((c, i) => { const n = norm(c.n), ks = norm(c.k).split(/\s+/); let s = 0; for (const w of ws) { const r = rank(n, w); if (r) s += r * 10; else if (ks.some(k => k.startsWith(w))) s += 8; else return null; } return [s + (n === whole ? 50 : n.startsWith(whole) ? 20 : 0), i, c]; })
    .filter(Boolean).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, max).map(x => x[2]);
}
/** ทำเครื่องหมายทุกคำที่เจอ   esc() ทำกับทุกชิ้นแยกกัน ชื่อไฟล์จึงกลายเป็นโค้ดไม่ได้ */
function mark(s, q, esc) {
  s = String(s); const low = s.toLowerCase(), spans = [];
  if (low.length === s.length) words(q).forEach(w => { const v = low.includes(w) ? w : w.replace(/\u0e4d\u0e32/g, '\u0e33'); for (let i = low.indexOf(v); i >= 0; i = low.indexOf(v, i + v.length)) spans.push([i, i + v.length]); });
  if (!spans.length) return esc(s); spans.sort((a, b) => a[0] - b[0]); let out = '', at = 0;
  spans.forEach(([a, b]) => { if (b <= at) return; a = Math.max(a, at); out += esc(s.slice(at, a)) + '<mark>' + esc(s.slice(a, b)) + '</mark>'; at = b; });
  return out + esc(s.slice(at));
}
const X = { norm, words, createFinder, commands, mark };
if (typeof module !== 'undefined') module.exports = X; else root.DeskFind = X;
})(typeof window === 'undefined' ? globalThis : window);
