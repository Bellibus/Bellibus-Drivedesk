/* garden.js — สวนของจิบิ: ปลูกดอกไม้ รดน้ำ เก็บดอก จัดช่อ ทำช่อตามคำขอ และให้อาหารแมว
   ต้นไม้โตตามนาฬิกาจริงเฉพาะช่วงที่ดินยังชื้น ลืมรดน้ำแค่หยุดโต ไม่มีวันตาย
   ทุกอย่างอยู่ใน cfg.garden (ไฟล์ค่าของแอปใน Drive)  คำสั่งใน OPS ถูกเรียกซ้ำกับฉบับล่าสุดจาก Drive ได้ จึงห้ามสุ่มหรืออ่านนาฬิกาข้างใน ให้รับมาทาง a
   รูปใน flora/ ทำจาก flora.js ด้วย test/make_flora.mjs */
(function (root) {
const HOUR = 36e5, WET = 10 * HOUR, BOOST = HOUR, FIRST = 2 * 6e4, STEMS = 3, MAXB = 9, MINB = 3, KEEP = 30, FEEDS = 3;
/* colors: [ชื่อ, สี, โทน] ช่องที่ 4 คือสีหายาก  เพิ่มชนิดท้ายรายการได้ ห้ามสลับลำดับสีหรือเปลี่ยน id ของที่มีแล้ว */
const KINDS = [
  { id: 'daisy', name: 'เดซี่', hours: 3, price: 0, colors: [['ขาว', '#fffdf6', 'white'], ['ชมพู', '#ffb9cb', 'pink'], ['เหลือง', '#ffe07a', 'yellow'], ['ฟ้า', '#9cc9ff', 'blue']] },
  { id: 'tulip', name: 'ทิวลิป', hours: 6, price: 5, colors: [['ชมพู', '#ff9fb8', 'pink'], ['เหลือง', '#ffd766', 'yellow'], ['แดง', '#f0706c', 'red'], ['ม่วง', '#a58bea', 'purple']] },
  { id: 'poppy', name: 'ป๊อปปี้', hours: 6, price: 5, colors: [['แดง', '#f4786a', 'red'], ['เหลือง', '#ffd15c', 'yellow'], ['ขาว', '#fff8ee', 'white'], ['ม่วง', '#c3a4f0', 'purple']] },
  { id: 'sunflower', name: 'ทานตะวัน', hours: 10, price: 8, colors: [['เหลือง', '#ffc93f', 'yellow'], ['ส้ม', '#f08a4e', 'red'], ['ครีม', '#fff1c9', 'white'], ['ชมพู', '#ffa3b1', 'pink']] },
  { id: 'lavender', name: 'ลาเวนเดอร์', hours: 10, price: 8, colors: [['ม่วง', '#a48bec', 'purple'], ['ชมพู', '#f7a8cb', 'pink'], ['ขาว', '#f5f1ff', 'white'], ['ฟ้า', '#7db8fa', 'blue']] },
  { id: 'lily', name: 'ลิลลี่', hours: 16, price: 12, colors: [['ขาว', '#fffaf3', 'white'], ['ชมพู', '#ff9dbb', 'pink'], ['เหลือง', '#ffd86e', 'yellow'], ['ม่วง', '#b697ee', 'purple']] },
  { id: 'rose', name: 'กุหลาบ', hours: 20, price: 15, colors: [['แดง', '#e8586a', 'red'], ['ชมพู', '#ffa9c0', 'pink'], ['ขาว', '#fff4ea', 'white'], ['ฟ้า', '#7fb4f7', 'blue']] },
  { id: 'peony', name: 'พีโอนี', hours: 24, price: 18, colors: [['ชมพู', '#ffb0c8', 'pink'], ['ขาว', '#fff3f1', 'white'], ['แดง', '#ee7687', 'red'], ['ม่วง', '#c5a8f2', 'purple']] },
  { id: 'hydrangea', name: 'ไฮเดรนเยีย', hours: 30, price: 20, colors: [['ฟ้า', '#86b9f8', 'blue'], ['ชมพู', '#f8acc9', 'pink'], ['ม่วง', '#b19df0', 'purple'], ['เหลือง', '#f6eaa0', 'yellow']] },
  { id: 'paw', name: 'ดอกอุ้งเท้า', hours: 24, cat: 1, colors: [['ชมพู', '#ff9db4', 'pink'], ['ส้มแดง', '#e9806f', 'red'], ['ฟ้า', '#83b8f5', 'blue'], ['ม่วง', '#a78fe6', 'purple']] },
  { id: 'star', name: 'ดอกดาว', hours: 24, cat: 1, colors: [['เหลือง', '#ffd45e', 'yellow'], ['ชมพู', '#ffa8c0', 'pink'], ['ฟ้า', '#8cc4ff', 'blue'], ['ม่วง', '#b59cf2', 'purple']] },
  { id: 'cloud', name: 'ดอกเมฆ', hours: 24, cat: 1, colors: [['ขาว', '#dfeafb', 'white'], ['ฟ้า', '#a3cdfb', 'blue'], ['ชมพู', '#fcb8cd', 'pink'], ['ม่วง', '#bba9f4', 'purple']] }
];
const POTS = [{ id: 'clay', name: 'ดินเผา', price: 0 }, { id: 'sky', name: 'ก้อนเมฆ', price: 0 }, { id: 'pink', name: 'หัวใจ', price: 10 }, { id: 'mint', name: 'มิ้นต์', price: 10 }, { id: 'cat', name: 'แมวเหมียว', price: 30 }, { id: 'night', name: 'คืนดาว', price: 30 }];
const WRAPS = [{ id: 'pink', name: 'ชมพู', c: '#ffd0db' }, { id: 'cream', name: 'ครีม', c: '#fff3dc' }, { id: 'sky', name: 'ฟ้า', c: '#cfe5ff' }, { id: 'lav', name: 'ม่วง', c: '#ddd3fb' }, { id: 'kraft', name: 'น้ำตาล', c: '#dcb88f' }];
const FOODS = [{ id: 'fish', name: 'ปลา' }, { id: 'chicken', name: 'ไก่ฉีก' }, { id: 'cream', name: 'ขนมครีม' }];
const TONES = { pink: 'ชมพู', white: 'ขาว', yellow: 'เหลือง', red: 'แดงส้ม', purple: 'ม่วง', blue: 'ฟ้า' };
const PLOTS = [0, 0, 0, 4, 10, 20], HEARTS = [4, 10, 18, 28, 40], TOTAL = KINDS.length * 4;
const kindOf = id => KINDS.find(k => k.id === id), split = s => { const m = /^([a-z]{2,12})([0-3])$/.exec(s || ''), k = m && kindOf(m[1]); return k ? { k, i: +m[2], c: k.colors[m[2]] } : null; }, nameOf = s => { const f = split(s); return `${f.k.name}สี${f.c[0]}`; };
const int = (x, hi = 1e9) => { const n = Math.floor(+x); return n > 0 ? Math.min(n, hi) : 0; };
/** เลขสุ่มจากข้อความ ได้ค่าเดิมเสมอ */
const dice = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const dayOf = t => { const d = new Date(t); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };

/** ค่าที่อ่านมาอาจเสียหรือยังไม่มี คืนรูปที่ใช้ได้เสมอ และเป็นก้อนใหม่ทุกครั้ง */
function norm(g) {
  const fresh = !g || typeof g !== 'object'; g = fresh ? {} : g; const obj = x => x && typeof x === 'object' ? x : {}, arr = x => Array.isArray(x) ? x : [];
  const tally = (o, ok, hi) => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => ok(k) && int(v)).map(([k, v]) => [k, int(v, hi)])), o = obj(g.order), c = obj(g.cat), ids = new Set();
  const g2 = {
    coins: fresh ? 15 : int(g.coins, 1e6), n: int(g.n), seeds: fresh ? { tulip: 1 } : tally(g.seeds, kindOf, 999), pots: POTS.filter(p => !p.price || arr(g.pots).includes(p.id)).map(p => p.id), have: tally(g.have, split, 9999), book: tally(g.book, split, 1e14), got: tally(g.got, kindOf, 1e6),
    plots: PLOTS.map((_, i) => { const p = obj(arr(g.plots)[i]); return kindOf(p.k) && int(p.at, 1e14) ? { k: p.k, c: int(p.c, 3), p: POTS.some(q => q.id === p.p) ? p.p : 'clay', at: int(p.at, 1e14), g: int(p.g, 1e10), w: int(p.w, 1e14), need: int(p.need, 1e10) || kindOf(p.k).hours * HOUR } : null; }),
    cat: { h: int(c.h), day: int(c.day), n: int(c.n, FEEDS), lv: int(c.lv) }, sent: int(g.sent), swap: int(g.swap), order: o.t === 'tone' && TONES[o.x] || o.t === 'kind' && kindOf(o.x) || o.t === 'mix' || o.t === 'big' ? { t: o.t, x: o.x || '', n: Math.min(MAXB, int(o.n) || 3), id: int(o.id), pay: int(o.pay, 200) } : null, done: int(g.done),
    made: arr(g.made).filter(b => b && int(b.id, 1e14) && !ids.has(b.id) && ids.add(b.id) && arr(b.s).length >= MINB && b.s.length <= MAXB && b.s.every(split)).slice(0, KEEP).map(b => ({ id: int(b.id, 1e14), s: [...b.s], w: WRAPS.some(w => w.id === b.w) ? b.w : 'pink' })), show: 0
  };
  if (g2.made.some(b => b.id === g.show)) g2.show = g.show; return g2;
}
const score = g => Object.keys(g.book).length, open = g => PLOTS.filter(n => score(g) >= n).length;
/** เวลาที่โตไปแล้ว  rounds = รอบโฟกัสที่ทำครบหลังปลูก */
const grown = (p, now, rounds = 0) => Math.min(p.need, p.g + (p.w ? Math.min(Math.max(0, now - p.w), WET) : 0) + rounds * BOOST), wet = (p, now) => p.w ? Math.max(0, p.w + WET - now) : 0;
const roundsOf = (p, focus) => p ? ((focus && Array.isArray(focus.done) && focus.done) || []).filter(d => Array.isArray(d) && d[0] >= p.at).length : 0;
const stage = (p, now, r) => { const u = grown(p, now, r) / p.need; return u >= 1 ? 3 : u >= .55 ? 2 : u >= .18 ? 1 : 0; };
/** สีของต้นใหม่: สีหายากมีโอกาสมากขึ้นทุกครั้งที่ปลูกชนิดเดิมแล้วยังไม่ได้ */
const tint = (g, k, r) => { const rare = g.book[k + 3] ? .12 : Math.min(.5, .10 + .06 * int(g.got[k])); if (r < rare) return 3; const u = (r - rare) / (1 - rare), left = [0, 1, 2].filter(i => !g.book[k + i]); return left.length && left.length < 3 && u < .5 ? left[Math.floor(u * 2 * left.length)] : Math.min(2, Math.floor((left.length && left.length < 3 ? (u - .5) * 2 : u) * 3)); };
/** คำขอช่อ เลือกจากดอกที่หาได้แล้วเท่านั้น */
function newOrder(g, id) {
  const r = i => dice(`${id}/${g.sent}/${g.swap}/${i}`), known = KINDS.filter(k => !k.price && !k.cat || g.seeds[k.id] || g.got[k.id]), pick = (a, i) => a[Math.floor(r(i) * a.length)]; if (!g.sent && !g.swap) return { t: 'kind', x: 'daisy', n: 3, id, pay: 20 };
  const t = pick(['tone', 'kind', ...(known.length > 2 ? ['mix', 'mix'] : []), 'big'], 1); if (t === 'tone') return { t, x: pick(known.flatMap(k => k.colors.slice(0, 3)), 2)[2], n: 3, id, pay: 25 };
  if (t === 'kind') { const k = pick(known, 3); return { t, x: k.id, n: 3, id, pay: 20 + Math.round(k.hours / 2) }; } return t === 'mix' ? { t, x: '', n: 3, id, pay: 30 } : { t: 'big', x: '', n: 6, id, pay: 30 };
}
const fits = (o, s) => !!o && s.length >= MINB && (o.t === 'tone' ? s.filter(x => split(x).c[2] === o.x).length >= o.n : o.t === 'kind' ? s.filter(x => split(x).k.id === o.x).length >= o.n : o.t === 'mix' ? new Set(s.map(x => split(x).k.id)).size >= o.n : s.length >= o.n);
/** คำขอของวันนี้: ค้างได้ไม่หมดอายุ ทำเสร็จแล้วมีใหม่ในวันถัดไป */
const orderOf = (g, day) => g.order || (g.done === day ? null : newOrder(g, day));
const favOf = day => FOODS[Math.floor(dice('cat' + day) * FOODS.length)].id, heartsFor = lv => lv < HEARTS.length ? HEARTS[lv] : HEARTS[HEARTS.length - 1] + 14 * (lv - HEARTS.length + 1), fedToday = (g, day) => g.cat.day === day ? g.cat.n : 0;

/* คืน null = ทำไม่ได้  a.now a.day a.r มาจากผู้เรียก เรียกซ้ำกับฉบับที่ทำไปแล้วต้องไม่ได้ของซ้ำ */
const OPS = {
  plant(g, a) { const k = kindOf(a.k); if (!k || a.i >= open(g) || a.i < 0 || g.plots[a.i] || !POTS.some(p => p.id === a.p)) return null; const buyS = !!k.price && !g.seeds[a.k], pot = POTS.find(p => p.id === a.p), buyP = !g.pots.includes(a.p), cost = (buyS ? k.price : 0) + (buyP ? pot.price : 0); if (k.cat && !g.seeds[a.k] || cost > g.coins) return null; g.coins -= cost; if (buyP) g.pots.push(a.p); if (!buyS && (k.price || k.cat) && !--g.seeds[a.k]) delete g.seeds[a.k];
    g.plots[a.i] = { k: a.k, c: tint(g, a.k, a.r), p: a.p, at: a.now, g: 0, w: 0, need: g.n || g.plots.some(Boolean) ? k.hours * HOUR : FIRST }; return { cost }; },
  water(g, a) { let n = 0; g.plots.forEach((p, i) => { if (!p || a.i != null && a.i !== i || p.w >= a.now || grown(p, a.now) >= p.need) return; p.g = grown(p, a.now); p.w = a.now; n++; }); return n ? { n } : null; },
  pick(g, a) { const p = g.plots[a.i]; if (!p || p.at !== a.at || grown(p, a.now, a.rounds) < p.need) return null; const f = p.k + p.c, isNew = !g.book[f], coins = 3 + (isNew ? p.c === 3 ? 10 : 5 : 0), was = open(g); g.plots[a.i] = null; g.have[f] = int(g.have[f]) + STEMS; if (isNew) g.book[f] = a.now; g.got[p.k] = int(g.got[p.k]) + 1; g.n++; g.coins += coins; return { f, isNew, coins, plot: open(g) > was }; },
  clear(g, a) { const p = g.plots[a.i]; if (!p || p.at !== a.at) return null; g.plots[a.i] = null; return {}; },
  tie(g, a) { if (g.made.some(b => b.id === a.id) || g.made.length >= KEEP || a.s.length < MINB || a.s.length > MAXB || !WRAPS.some(w => w.id === a.w)) return null; const n = {}; a.s.forEach(s => { n[s] = int(n[s]) + 1; }); if (Object.keys(n).some(s => !split(s) || int(g.have[s]) < n[s])) return null; for (const s in n) if (!(g.have[s] -= n[s])) delete g.have[s]; g.made.unshift({ id: a.id, s: [...a.s], w: a.w }); return {}; },
  untie(g, a) { const b = g.made.find(b => b.id === a.id); if (!b) return null; b.s.forEach(s => { g.have[s] = int(g.have[s]) + 1; }); g.made = g.made.filter(x => x !== b); if (g.show === a.id) g.show = 0; return {}; },
  show(g, a) { if (a.id && !g.made.some(b => b.id === a.id)) return null; g.show = a.id; return {}; },
  send(g, a) { const o = orderOf(g, a.day), b = g.made.find(b => b.id === a.id); if (!o || o.id !== a.order || !b || !fits(o, b.s)) return null; g.made = g.made.filter(x => x !== b); if (g.show === a.id) g.show = 0; g.coins += o.pay; g.sent++; g.done = a.day; g.order = null; return { pay: o.pay }; },
  swap(g, a) { const o = orderOf(g, a.day); if (!o || g.swap !== a.swap) return null; g.swap++; g.order = newOrder(g, a.day); return {}; },
  feed(g, a) { const c = g.cat, n = fedToday(g, a.day); if (n !== a.n || n >= FEEDS || !FOODS.some(f => f.id === a.f)) return null; const fav = favOf(a.day) === a.f; c.day = a.day; c.n = n + 1; c.h += fav ? 2 : 1; let seed = ''; if (c.h >= heartsFor(c.lv)) { const cats = KINDS.filter(k => k.cat); seed = cats[c.lv % cats.length].id; c.lv++; g.seeds[seed] = int(g.seeds[seed]) + 1; } return { fav, seed }; }
};
/** ใช้คำสั่งกับไฟล์ค่า c  คำขอของวันถูกตรึงไว้ตั้งแต่ครั้งแรกที่มีการแก้ */
function act(c, name, a) { const g = norm(c.garden); g.order = orderOf(g, a.day); const r = OPS[name](g, a); if (r) c.garden = g; return r; }

/* ---------- ภาพ ---------- */
const pic = (n, st) => `<img src="flora/${n}.webp" alt="" draggable="false" style="${st}">`, U = (n, d = '') => `calc(var(--u)*${n}${d})`, thumb = s => `flora/${s.slice(0, -1)}-${s.slice(-1)}.webp`;
/** ก้านดอก โคนอยู่กลางล่าง  ค่าต้องตรงกับกรอบรูปใน make_flora.mjs */
const stemAt = (n, x, y, deg, sc) => pic(n, `width:${U(.5)};left:${U(x)};bottom:${U(y)};margin-left:${U(-.25)};transform:rotate(${deg.toFixed(1)}deg) scale(${sc.toFixed(3)})`);
const potPic = id => pic('pot-' + id, `width:${U(.64)};left:0;bottom:0;margin-left:${U(-.32)}`);
/** รูปต้นไม้ในกระถาง  s: 0 เพิ่งงอก 1 ใบ 2 ตูม 3 บาน  -1 = ยังไม่รดน้ำ */
function plantPic(p, s) { const f = `${p.k}-${s === 3 ? p.c : 'bud'}`; return `<span class="gp"><span class="gs">${s < 0 ? '' : s === 0 ? stemAt('sprout', 0, .36, 0, 1.15) : s === 1 ? stemAt('young', 0, .33, 0, 1) : [[-.035, 11, .74], [.035, -12, .70], [0, -1, s === 3 ? .88 : .80]].map(([x, a, l]) => stemAt(f, x, .16, -a, l)).join('')}</span>${potPic(p.p)}</span>`; }
/** การแผ่ของดอกในช่อ (สำเนาของ fan ใน flora.js) */
const fan = (i, n) => { const k = Math.ceil(n * .5), b = i < k, m = b ? k : n - k, j = b ? i : i - k, u = m > 1 ? j / (m - 1) * 2 - 1 : 0; return [u * (b ? .50 : .34) * Math.min(1, .45 + n * .08), b ? 1 - Math.abs(u) * .06 : .84 - Math.abs(u) * .04]; };
const bunchPic = (s, w) => { const W = i => pic(`wrap-${w}-${i}`, `width:${U(.9)};left:0;bottom:0;margin-left:${U(-.45)}`); return `<span class="gb">${W(0)}<span class="gst">${s.map((f, i) => { const [a, l] = fan(i, s.length); return stemAt(thumb(f).slice(6, -5), 0, .08, a * 48, l * .84); }).join('')}</span>${W(1)}</span>`; };
const span = ms => { const m = Math.ceil(ms / 6e4); return m < 60 ? `${m} นาที` : m < 60 * 20 ? `${Math.ceil(m / 60)} ชม.` : m < 60 * 36 ? 'พรุ่งนี้' : `${Math.round(m / 1440)} วัน`; };

/** x: ของที่ app.js ให้มา  esc icon toast dlg shut an · cfg can() signed() fresh() need() fail() · room() pet() calm() shown() tab() go() */
function createGarden(x) {
  const $ = s => document.querySelector(s), { icon: ic, an } = x, now = () => Date.now(), day = () => dayOf(now()); let hand = [], paper = 'pink', sel = null, vased = '', kit = null, busyVase = false;
  const G = () => norm(x.cfg.data && x.cfg.data.garden), rounds = p => roundsOf(p, x.cfg.data && x.cfg.data.focus);
  const can = () => x.can() || (x.toast('ยังเล่นสวนไม่ได้ เพราะแอปบันทึกลง Drive ไม่ได้ตอนนี้'), false);
  /** ทำบนจอทันที แล้วค่อยบันทึก */
  async function run(name, a = {}) {
    if (!can()) return null; try { await x.fresh(); } catch (e) { x.fail(e); return null; }
    const arg = { now: now(), day: day(), r: Math.random(), ...a }; let first = true, out = null; x.cfg.update(c => { const r = act(c, name, arg); if (first) { out = r; first = false; } }); draw(); return out;
  }
  const pose = n => { const P = x.pet(); if (P && P.decor && !x.focusing()) P.go(n); };
  const cell = i => $(`#gplots [data-n="${i}"]`);
  function rain(list) { if (x.calm()) return; list.forEach(i => { const e = cell(i); if (!e) return; const w = document.createElement('span'); w.className = 'grain'; w.innerHTML = '<i></i>'.repeat(9); e.append(w); [...w.children].forEach((d, j) => an(d, [{ transform: 'translateY(-10px)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'translateY(110px)', opacity: 0 }], 620 + j * 40, { delay: j * 70, easing: 'ease-in', fill: 'both' })); setTimeout(() => w.remove(), 1700); }); }
  const ring = k => x.sound && x.sound(k);
  function pop(sel) { const e = $(sel); if (e) an(e, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], 620); }

  /* ---------- ช่อในแจกันบนขอบหน้าต่าง ---------- */
  async function vase() {
    const P = x.pet(), g = x.cfg.data ? G() : null; if (!P || !P.room3 || !g || busyVase) return; const b = g.made.find(b => b.id === g.show), key = b ? b.s.join() : ''; if (key === vased) return; busyVase = true;
    try {
      if (key && !kit) kit = await import('./flora.js?v=2612280030'); const R = P.room3, old = R.g.getObjectByName('garden-vase'); if (old) { old.removeFromParent(); old.traverse(o => o.geometry && o.geometry.dispose()); }
      if (key) { const o = kit.vase(b.s.map(s => { const f = split(s); return [f.k.id, f.c[1]]; }), R.M); o.name = 'garden-vase'; o.position.set(-.40, .99, -1.36); o.scale.setScalar(.62); R.g.add(o); } vased = key; P.canvas.dataset.vase = key;
    } catch (e) { console.warn('วางแจกันไม่ได้', e); } finally { busyVase = false; }
  }

  /* ---------- หน้าจอ ---------- */
  const coin = n => `<span class="gcoin num"><i></i>${n}</span>`, orderText = o => o.t === 'tone' ? `ดอกสี${TONES[o.x]} ${o.n} ดอกขึ้นไป` : o.t === 'kind' ? `${kindOf(o.x).name} ${o.n} ดอกขึ้นไป` : o.t === 'mix' ? `ดอกไม้ ${o.n} ชนิดขึ้นไป` : `ช่อใหญ่ ${o.n} ดอกขึ้นไป`, WHO = ['จิบิ', 'เพื่อนข้างบ้าน', 'คุณยาย', 'ร้านขนม'];
  const H = {
    ghead(g) { const s = score(g), next = PLOTS.find(n => n > s); return `<div class="row"><span class="grow"><b>${s} จาก ${TOTAL} แบบ</b><br><span class="mute sm">${s === TOTAL ? 'สะสมครบทุกดอกแล้ว เก่งที่สุดเลย' : next ? `อีก ${next - s} แบบ ได้ที่วางกระถางเพิ่ม` : `อีก ${TOTAL - s} แบบ ครบทั้งสมุด`}</span></span>${coin(g.coins)}</div><div class="gbar"><i style="transform:scaleX(${s / TOTAL})"></i></div>`; },
    gplots(g) {
      const t = now(), n = open(g), dry = g.plots.some(p => p && stage(p, t, rounds(p)) < 3 && wet(p, t) < WET * .5);
      const plot = (p, i) => { if (i >= n) return `<div class="gplot lock">${ic('lock')}<small>ครบ ${PLOTS[i]} แบบ</small></div>`; if (!p) return `<button class="gplot none" data-act="gplant" data-n="${i}" aria-label="ปลูกต้นใหม่">${ic('plus')}<small>ปลูก</small></button>`;
        const r = rounds(p), s = stage(p, t, r), d = wet(p, t), left = p.need - grown(p, t, r), k = kindOf(p.k), tx = s === 3 ? 'บานแล้ว' : !d ? 'ขอน้ำหน่อย' : `อีก ${span(left)}`; return `<button class="gplot${s === 3 ? ' ripe' : !d ? ' dry' : ''}" data-act="gtap" data-n="${i}" aria-label="${k.name} ${tx}">${plantPic(p, p.w || p.g ? s : -1)}<small>${s === 3 ? ic('flower') : !d ? ic('drop') : ''}${tx}</small></button>`; };
      return `<div class="gshelf">${g.plots.map(plot).join('')}</div><button class="btn${dry ? '' : ' q'}" data-act="gwater"${dry ? '' : ' disabled'}>${ic('drop')}${dry ? 'รดน้ำทุกต้น' : g.plots.some(Boolean) ? 'ดินยังชุ่มอยู่' : 'ยังไม่มีต้นไม้ให้รดน้ำ'}</button>`;
    },
    gorder(g) { const o = orderOf(g, day()), h = '<h2>คำขอช่อดอกไม้</h2>'; if (!o) return `${h}<p class="mute">วันนี้ส่งช่อไปแล้ว พรุ่งนี้มีคำขอใหม่</p>`; const ok = g.made.some(b => fits(o, b.s)); return `${h}<p><span class="mute">${WHO[(g.sent + g.swap) % WHO.length]}อยากได้</span><br><b>${orderText(o)}</b></p><div class="row"><span class="grow">${coin('+' + o.pay)}</span><button class="btn q" data-act="gswap">ขอแบบอื่น</button><button class="btn" data-act="gtab" data-t="bunch">${ok ? 'ส่งช่อ' : 'จัดช่อ'}</button></div>`; },
    gcat(g) { const n = fedToday(g, day()), need = heartsFor(g.cat.lv), base = g.cat.lv ? heartsFor(g.cat.lv - 1) : 0; return `<h2>ให้อาหารแมว</h2><p class="mute">${n >= FEEDS ? 'วันนี้อิ่มแล้ว พรุ่งนี้มาใหม่นะ' : `อีก ${need - g.cat.h} ใจ แมวจะคาบเมล็ดหายากมาให้`}</p><div class="gbar heart"><i style="transform:scaleX(${(g.cat.h - base) / (need - base)})"></i></div><div class="gfood">${FOODS.map(f => `<button class="btn q" data-act="gfeed" data-f="${f.id}"${n >= FEEDS ? ' disabled' : ''}>${f.name}</button>`).join('')}</div><p class="mute sm">วันละ ${FEEDS} ครั้ง วันนี้ให้แล้ว ${n}</p>`; },
    gtie(g) {
      const left = { ...g.have }; hand = hand.filter(s => int(left[s]) && left[s]--); const own = Object.keys(g.have).filter(split).sort((a, b) => KINDS.indexOf(split(a).k) - KINDS.indexOf(split(b).k) || a.localeCompare(b)), o = orderOf(g, day()), ok = fits(o, hand);
      return `<div class="gtable">${hand.length ? bunchPic(hand, paper) : `<p class="mute">${own.length ? 'แตะดอกไม้เพื่อใส่ในช่อ' : 'ยังไม่มีดอกไม้ในตะกร้า ไปเก็บจากสวนก่อนนะ'}</p>`}</div>
      <div class="gpaper" role="group" aria-label="กระดาษห่อ">${WRAPS.map(w => `<button class="dot2" style="--c:${w.c}" data-act="gpaper" data-w="${w.id}" aria-label="กระดาษสี${w.name}" aria-pressed="${w.id === paper}"></button>`).join('')}</div>
      ${own.length ? `<div class="gbasket">${own.map(s => `<button data-act="gadd" data-s="${s}" aria-label="ใส่${nameOf(s)} เหลือ ${left[s]} ดอก"${left[s] && hand.length < MAXB ? '' : ' disabled'}><span class="ghead"><img src="${thumb(s)}" alt=""></span><small>${left[s]} ดอก</small></button>`).join('')}</div>` : ''}
      ${o ? `<p class="${ok ? 'gok' : 'mute'} sm">${ok ? ic('heart') : ''}${ok ? 'ช่อนี้ตรงกับคำขอแล้ว' : 'คำขอวันนี้: ' + orderText(o)}</p>` : ''}
      <div class="fbtns"><button class="btn q" data-act="gundo"${hand.length ? '' : ' disabled'}>เอาดอกล่าสุดออก</button><button class="btn" data-act="gtie"${hand.length >= MINB ? '' : ' disabled'}>${hand.length >= MINB ? 'ผูกช่อ' : `อีก ${MINB - hand.length} ดอกผูกช่อได้`}</button></div>`;
    },
    gmade(g) { const o = orderOf(g, day()); return `<h2>ช่อของฉัน</h2>${g.made.length ? `<div class="gmades">${g.made.map(b => `<button data-act="gbunch" data-id2="${b.id}" aria-label="ช่อดอกไม้ ${b.s.length} ดอก">${bunchPic(b.s, b.w)}<small>${g.show === b.id ? 'อยู่ในห้อง' : fits(o, b.s) ? 'ตรงคำขอ' : `${b.s.length} ดอก`}</small></button>`).join('')}</div>` : '<p class="mute">ช่อที่ผูกแล้วจะอยู่ตรงนี้ เอาไปวางในห้องหรือส่งตามคำขอได้</p>'}`; },
    gbook(g) { return KINDS.map(k => { const n = [0, 1, 2, 3].filter(i => g.book[k.id + i]).length, known = n || !k.cat || g.seeds[k.id]; return `<section class="gkind"><div class="row"><b class="grow">${known ? k.name : 'ดอกไม้ปริศนา'}</b><span class="mute sm">${known ? `${n} จาก 4` : 'แมวรู้ว่าอยู่ที่ไหน'}</span></div><div class="gfour">${k.colors.map((c, i) => { const on = g.book[k.id + i]; return `<div class="${on ? 'on' : ''}${i === 3 ? ' rare' : ''}"><span class="ghead"><img src="flora/${k.id}-${i}.webp" alt="" loading="lazy"></span><small>${on ? c[0] : i === 3 ? 'หายาก' : '?'}</small></div>`; }).join('')}</div></section>`; }).join(''); }
  };
  const TABS = { grow: ['gplots', 'ghead', 'gorder', 'gcat'], bunch: ['gtie', 'gmade'], book: ['ghead', 'gbook'] };
  function draw() { vase(); if (!x.shown()) return; const g = G(), f = document.activeElement, q = f && f.dataset && f.dataset.act && f.closest('.gpage') ? `[data-act="${f.dataset.act}"]` + ['n', 's', 'w', 'f'].filter(k => f.dataset[k]).map(k => `[data-${k}="${f.dataset[k]}"]`).join('') : ''; TABS[x.tab()].forEach(k => { const e = $('#' + k); if (!e) return; const h = H[k](g); if (e.was !== h) { e.innerHTML = h; e.was = h; } }); if (q && !f.isConnected) { const b = $('.gpage ' + q); if (b) b.focus({ preventScroll: true }); } }
  function page() { const g = G(), t = x.tab(); return `<div class="gpage ${t}">${t === 'grow' ? x.room() : ''}${x.can() ? '' : '<p class="card mute">ตอนนี้ดูสวนได้อย่างเดียว เพราะแอปบันทึกลง Drive ไม่ได้</p>'}${TABS[t].map(k => `<section class="${k === 'gbook' ? '' : 'card'}" id="${k}">${H[k](g)}</section>`).join('')}</div>`; }

  /* ---------- กล่องเลือกเมล็ดและกระถาง ---------- */
  function sheet() {
    const g = G(), k = kindOf(sel.k), pt = POTS.find(p => p.id === sel.p), have = id => g.seeds[id] || 0, cost = (k.price && !have(k.id) ? k.price : 0) + (g.pots.includes(pt.id) ? 0 : pt.price), poor = cost > g.coins;
    const tag = q => !q.price && !q.cat ? 'มีเสมอ' : have(q.id) ? `มี ${have(q.id)}` : q.cat ? 'แมวให้' : coin(q.price), show = Object.keys(g.book).find(f => f.slice(0, -1) === k.id);
    const body = `<div class="gpre">${plantPic({ k: k.id, c: show ? +show.slice(-1) : 0, p: pt.id }, show ? 3 : 2)}<div><b>${k.name}</b><p class="mute sm">${g.n || g.plots.some(Boolean) ? `บานใน ${k.hours} ชม. ${k.hours * HOUR > WET ? `รดน้ำ ${Math.ceil(k.hours * HOUR / WET)} ครั้ง` : 'รดน้ำครั้งเดียว'}` : 'ต้นแรกบานใน 2 นาที'}<br>สีสุ่มตอนบาน</p></div></div>
      <h3>เมล็ด</h3><div class="gpick">${KINDS.filter(q => !q.cat || have(q.id) || g.got[q.id]).map(q => `<button data-act="gseed" data-k="${q.id}" aria-pressed="${q.id === k.id}"${q.cat && !have(q.id) ? ' disabled' : ''}><span class="ghead"><img src="flora/${q.id}-0.webp" alt=""></span><span>${q.name}</span><small>${tag(q)}</small></button>`).join('')}</div>
      <h3>กระถาง</h3><div class="gpick">${POTS.map(q => `<button data-act="gpot" data-p="${q.id}" aria-pressed="${q.id === pt.id}"><img class="gpotp" src="flora/pot-${q.id}.webp" alt=""><span>${q.name}</span><small>${g.pots.includes(q.id) ? 'มีแล้ว' : coin(q.price)}</small></button>`).join('')}</div>`;
    const y = $('#dlg[open] .gpre') ? $('#dlg .db').scrollTop : 0; x.dlg('ปลูกต้นใหม่', body, `<span class="grow gwal">${coin(g.coins)}</span><button class="btn" data-act="gsow"${poor ? ' disabled' : ''}>${poor ? `ขาดอีก ${cost - g.coins} เหรียญ` : cost ? `ซื้อและปลูก ${cost} เหรียญ` : 'ปลูกเลย'}</button>`); $('#dlg .db').scrollTop = y;
  }
  const bunchBox = id => { const g = G(), b = g.made.find(b => b.id === id), o = orderOf(g, day()); if (!b) return; const n = {}; b.s.forEach(s => { n[s] = int(n[s]) + 1; }); const q = (a, t, c = 'q') => `<button class="btn ${c}" data-act="${a}" data-id2="${id}">${t}</button>`; x.dlg('ช่อดอกไม้', `<div class="gtable">${bunchPic(b.s, b.w)}</div><p class="mute">${Object.keys(n).map(s => `${nameOf(s)} ${n[s]}`).join(' · ')}</p><div class="fbtns">${fits(o, b.s) ? q('gsend', `ส่ง ได้ ${o.pay} เหรียญ`, '') : ''}${g.show === id ? q('gshow', 'เก็บออกจากห้อง') : q('gshow', 'วางในห้อง', fits(o, b.s) ? 'q' : '')}${q('guntie', 'แกะช่อ เอาดอกคืน')}</div>`); };
  const num = b => +b.dataset.n, id2 = b => +b.dataset.id2;
  const acts = {
    garden: () => x.go(), gtab: b => { x.go(b.dataset.t); },
    gplant: b => { if (!can()) return; const g = G(), last = sel || {}; sel = { i: num(b), k: kindOf(last.k) && (!kindOf(last.k).price && !kindOf(last.k).cat || g.seeds[last.k]) ? last.k : 'daisy', p: g.pots.includes(last.p) ? last.p : 'clay' }; sheet(); },
    gseed: b => { sel.k = b.dataset.k; sheet(); }, gpot: b => { sel.p = b.dataset.p; sheet(); },
    gsow: async () => { const s = { ...sel }; const r = await run('plant', s); x.shut(); if (!r) return x.toast('ปลูกไม่ได้ ลองเลือกใหม่อีกครั้ง'); ring('done'); pop(`#gplots [data-n="${s.i}"] .gp`); if (!G().n) x.toast('ปลูกแล้ว แตะกระถางเพื่อรดน้ำครั้งแรก'); },
    gtap: async b => {
      const i = num(b), p = G().plots[i], t = now(); if (!p) return; const r = rounds(p);
      if (stage(p, t, r) === 3) { const q = await run('pick', { i, at: p.at, rounds: r }); if (!q) return; const f = split(q.f); ring(q.isNew ? 'gift' : 'star'); if (q.isNew) { x.dlg(f.i === 3 ? 'เจอสีหายาก' : 'ดอกใหม่ในสมุด', `<div class="gnew"><span class="gnewp"><img src="${thumb(q.f)}" alt=""></span><b>${nameOf(q.f)}</b><p class="mute">ได้ ${STEMS} ดอก และ ${q.coins} เหรียญ${q.plot ? '<br>ได้ที่วางกระถางเพิ่มอีก 1 ที่' : ''}</p></div>`, '<button class="btn" data-act="close">เก็บใส่ตะกร้า</button>'); pop('.gnewp'); } else x.toast(`เก็บ${nameOf(q.f)} ${STEMS} ดอก ได้ ${q.coins} เหรียญ`); return pose('cheer'); }
      if (wet(p, t) < WET * .5) { if (await run('water', { i })) { rain([i]); pose('water'); } return; }
      const k = kindOf(p.k), left = p.need - grown(p, t, r); x.dlg(k.name, `<div class="gpre">${plantPic(p, stage(p, t, r))}<div><b>บานในอีก ${span(left)}</b><p class="mute sm">ดินชุ่มอยู่อีก ${span(wet(p, t))}${left > wet(p, t) ? '<br>ต้องรดน้ำอีกรอบก่อนบาน' : ''}<br>โฟกัสครบ 1 รอบ โตเร็วขึ้น 1 ชม.</p></div></div>`, `<button class="btn q" data-act="gclear" data-n="${i}">ถอนต้นนี้</button><button class="btn" data-act="close">รอได้</button>`);
    },
    gclear: async b => { const i = num(b), p = G().plots[i]; if (!p) return x.shut(); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'ถอนเลย เมล็ดไม่คืน'; return; } await run('clear', { i, at: p.at }); x.shut(); },
    gwater: async () => { const t = now(), l = G().plots.map((p, i) => p && stage(p, t, rounds(p)) < 3 ? i : -1).filter(i => i >= 0); if (await run('water')) { rain(l); pose('water'); } },
    gfeed: async b => { const g = G(), r = await run('feed', { f: b.dataset.f, n: fedToday(g, day()) }); if (!r) return; pose('feed'); ring(r.seed ? 'gift' : 'chibi'); if (r.seed) { x.dlg('แมวคาบอะไรมาให้', `<div class="gnew"><span class="gnewp"><img src="flora/${r.seed}-0.webp" alt=""></span><b>เมล็ด${kindOf(r.seed).name}</b><p class="mute">เมล็ดหายากที่ซื้อไม่ได้ เอาไปปลูกในสวนได้เลย</p></div>`, '<button class="btn" data-act="close">ขอบใจนะเหมียว</button>'); pop('.gnewp'); } else x.toast(r.fav ? 'ของโปรดวันนี้เลย ได้ 2 ใจ' : 'แมวกินหมดเกลี้ยง ได้ 1 ใจ'); },
    gswap: () => run('swap', { swap: G().swap }),
    gpaper: b => { paper = b.dataset.w; draw(); }, gadd: b => { if (hand.length < MAXB) hand.push(b.dataset.s); draw(); }, gundo: () => { hand.pop(); draw(); },
    gtie: async () => { const s = [...hand], id = now(); hand = []; if (!await run('tie', { id, s, w: paper })) { hand = s; draw(); return x.toast(G().made.length >= KEEP ? `เก็บได้ ${KEEP} ช่อ ส่งหรือแกะช่อเก่าก่อน` : 'ผูกช่อไม่ได้ ลองอีกครั้ง'); } bunchBox(id); },
    gbunch: b => bunchBox(id2(b)), guntie: async b => { if (await run('untie', { id: id2(b) })) { x.shut(); x.toast('แกะช่อแล้ว ดอกไม้กลับเข้าตะกร้า'); } },
    gshow: async b => { const id = id2(b), on = G().show !== id; if (await run('show', { id: on ? id : 0 })) { x.shut(); x.toast(on ? 'วางไว้ริมหน้าต่างในห้องแล้ว' : 'เก็บออกจากห้องแล้ว'); } },
    gsend: async b => { const g = G(), o = orderOf(g, day()), r = o && await run('send', { id: id2(b), order: o.id }); if (!r) return; x.shut(); ring('gift'); x.toast(`ส่งช่อแล้ว ได้ ${r.pay} เหรียญ`); pose('cheer'); }
  };
  setInterval(() => { if (!document.hidden) draw(); }, 5000);
  const waiting = () => { if (!x.cfg.data || !x.cfg.data.garden) return false; const t = now(); return G().plots.some(p => p && stage(p, t, rounds(p)) === 3); };
  return { page, acts, moved: vase, button: () => `<button class="wear gopen" data-act="garden" aria-label="สวนของจิบิ${waiting() ? ' มีดอกไม้บานแล้ว' : ''}">${ic('flower')}${waiting() ? '<b></b>' : ''}</button>`, TABS: [['grow', 'สวน'], ['bunch', 'จัดช่อ'], ['book', 'สมุดดอกไม้']] };
}
const X = { KINDS, POTS, WRAPS, FOODS, HOUR, WET, FIRST, HEARTS, PLOTS, norm, act, grown, wet, stage, open, score, tint, fits, orderOf, newOrder, favOf, roundsOf, fan, createGarden };
if (typeof module !== 'undefined') module.exports = X; else root.DeskGarden = X;
})(typeof window === 'undefined' ? globalThis : window);
