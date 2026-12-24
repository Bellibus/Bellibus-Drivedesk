/* customize.js — หน้าตาที่ผู้ใช้เลือกเอง: สี พื้นหลัง ฟอนต์ ไอคอน และของบนหน้าแรก
   ค่าอยู่ใน cfg.look (ไฟล์ค่าของแอปใน Drive ใช้ร่วมกันทุกเครื่อง) และจำสำเนาไว้ในเครื่องเพื่อให้ขึ้นสีถูกตั้งแต่ก่อนล็อกอิน
   ทุกค่าผ่าน clean() ก่อนใช้เสมอ */
window.Look = (() => {
  /* ไอคอนเพิ่มสำหรับหมวดและเมนู ขนาด 24x24 เส้นเดียวกับชุดหลักใน app.js */
  const ICONS = {
    heart:'<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z"/>',moon:'<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>',
    cloud:'<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.500a4.300 4.300 0 0 1-.5 8.500z"/>',flower:'<circle cx="12" cy="12" r="2.500"/><path d="M12 9.500a3.200 3.200 0 1 1 2.200.9 3.200 3.200 0 1 1 0 3.200 3.200 3.200 0 1 1-4.400 0 3.200 3.200 0 1 1 0-3.200A3.200 3.200 0 0 1 12 9.500z"/>',leaf:'<path d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8"/>',
    cat:'<path d="M5 10V4l4 3h6l4-3v6c1 6-2 10-7 10S4 16 5 10zM9.500 12v.01M14.500 12v.01M11 15.500h2"/>',paw:'<circle cx="6.500" cy="11" r="1.800"/><circle cx="10" cy="6.500" r="1.800"/><circle cx="14" cy="6.500" r="1.800"/><circle cx="17.500" cy="11" r="1.800"/><path d="M12 11.500c-3 0-5 4-4.500 6s3 1 4.500 1 4 1 4.500-1-1.500-6-4.500-6z"/>',cup:'<path d="M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10h1.500a2.500 2.500 0 0 1 0 5H17M9 3v2.500M13 3v2.500"/>',
    camera:'<path d="M4 8h4l1.500-3h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>',plane:'<path d="m3 11 18-7-6 17-4-7zM11 14l10-10"/>',gift:'<path d="M4 9h16v4H4zM5.500 13v7h13v-7M12 9v11M12 9C9 9 7 7.500 7.500 5.500S11 5 12 9c1-4 4-5.500 4.500-3.500S15 9 12 9z"/>',
    globe:'<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17-5-5-5-12 0-17z"/>',calc:'<rect x="5" y="3" width="14" height="18" rx="2.500"/><path d="M8.500 7h7M8.500 12v.01M12 12v.01M15.500 12v.01M8.500 16.500v.01M12 16.500v.01M15.500 16.500v.01"/>',chart:'<path d="M5 20v-8h3v8zM10.500 20V5h3v15zM16 20V9h3v11z"/>',
    bulb:'<path d="M9 17a6.500 6.500 0 1 1 6 0v2H9zM10.500 21.500h3"/>',game:'<path d="M7 8h10a4 4 0 0 1 4 4.500c0 6-4 6.500-6 2.500H9c-2 4-6 3.500-6-2.500A4 4 0 0 1 7 8zM8 10.500v3M6.500 12h3M15.500 12v.01M17.500 11v.01"/>',cart:'<path d="M3 4h2.500l2 11h10L20 8H6.500"/><circle cx="9" cy="19" r="1.500"/><circle cx="16" cy="19" r="1.500"/>',
    wallet:'<path d="M4 7h15v12H4zM4 7l11-4v4M19 11h-5a2 2 0 0 0 0 4h5"/>',car:'<path d="M4 17v-4l2-6h12l2 6v4zM4 13h16"/><circle cx="7.500" cy="17.500" r="1.800"/><circle cx="16.500" cy="17.500" r="1.800"/>',umbrella:'<path d="M3 12a9 9 0 0 1 18 0zM12 12v6.500a2 2 0 0 0 4 0"/>',medal:'<circle cx="12" cy="14.500" r="5"/><path d="M8.500 11 5.500 3h4l2.500 6 2.500-6h4l-3 8"/>',
    clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',calendar:'<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>',mail:'<rect x="3" y="5.500" width="18" height="13" rx="2.500"/><path d="m4 7.500 8 6 8-6"/>',chat:'<path d="M4 5h16v11h-8l-5 4v-4H4z"/>',phone:'<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 18h2"/>',
    palette:'<path d="M12 3.500a8.500 8.500 0 1 0 0 17c2 0 2-1.500 1.500-2.500-.7-1.500.2-2.500 1.500-2.500h2.500a3 3 0 0 0 3-3c0-5-4-9-8.500-9zM8 12v.01M9.500 8v.01M14 7.500v.01M17 11v.01"/>',spark:'<path d="m11 4 1.800 5.200L18 11l-5.200 1.800L11 18l-1.800-5.200L4 11l5.200-1.800zM19 15v5M16.500 17.500h5"/>',cross:'<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>',pill:'<path d="M5 13 13 5a4.200 4.200 0 0 1 6 6l-8 8a4.200 4.200 0 0 1-6-6zM9 9l6 6"/>',scope:'<path d="M6 3H4v5a5 5 0 0 0 10 0V3h-2M9 13v2a5 5 0 0 0 10 0v-2"/><circle cx="19" cy="11" r="2"/>',dice:'<path d="M4 9.500 6 6l12-2 2 3v10l-8 4-8-4zM12 12v9M4 9.500 12 12l8-4"/>',boat:'<path d="M4 15h16l-3 5H7zM12 15V3l6 9h-6zM9 6l-4 6h4"/>'
  };
  const PICK = ['home','folder','inbox','broom','archive','book','brief','pulse','flask','cap','mic','star','doc','sheet','slide','image','video','note','user','tag','lock','help','bell', ...Object.keys(ICONS)];
  const THEMES = [['ฟ้า',null,1],['น้ำทะเล',210,1],['มินต์',178,.85],['ใบไม้',145,.8],['เลมอน',100,.8],['พีช',55,.9],['ชมพู',5,.9],['ลาเวนเดอร์',298,.9],['เทา',250,.14]];
  const FONTS = [['prompt','Prompt','Prompt'],['anuphan','Anuphan','Anuphan'],['noto','Noto Sans','Noto Sans Thai'],['kanit','Kanit','Kanit']];
  const BGS = [['cloud','เมฆ'],['plain','เรียบ'],['star','ดาว'],['bubble','ฟองสบู่'],['hill','เนินเขา']];
  const LINES = [['duo','สองโทน'],['line','เส้นบาง'],['bold','เส้นหนา']];
  const CARDS = [['clear','โปร่ง'],['solid','ทึบ']];
  const HOME = [['tidy','ไฟล์รอจัด'],['stats','ตัวเลขสรุป'],['sets','ชุดงาน'],['cats','หมวดของฉัน'],['recent','ทำต่อจากเดิม'],['stars','ติดดาว'],['space','พื้นที่ที่ใช้'],['chart','กราฟ 14 วัน']];
  const CCOL = ['#4c8ff0','#3c7fe0','#2aa3b8','#2f9a80','#5a9a45','#cf8d1c','#dd7a45','#d95f83','#c765a8','#8a6fd6','#6d84a4','#4d5a70'];
  const SAY = 'พักตรงนี้ก่อนก็ได้ ♡', KEY = 'bellibus-look', one = (l, v) => l.some(x => x[0] === v) ? v : l[0][0];
  /** ค่าที่ไม่รู้จักกลับเป็นค่าเริ่มต้น */
  function clean(o) {
    o = o && typeof o === 'object' ? o : {}; const h = o.hue == null ? null : Math.round(+o.hue) % 360, nav = {};
    Object.entries(o.nav && typeof o.nav === 'object' ? o.nav : {}).forEach(([k, v]) => { if (/^(home|files|inbox|mail|clean|archive)$/.test(k) && PICK.includes(v)) nav[k] = v; });
    return { hue: h >= 0 && h !== null ? h : null, k: Math.min(1, Math.max(.05, +o.k || 1)), bg: one(BGS, o.bg), font: one(FONTS, o.font), line: one(LINES, o.line), card: one(CARDS, o.card), nav, hide: HOME.map(x => x[0]).filter(x => Array.isArray(o.hide) && o.hide.includes(x)), say: typeof o.say === 'string' ? o.say.slice(0, 40) : SAY };
  }
  /* พื้นหลังวาดเป็น SVG นิ่งครั้งเดียว สุ่มจากเลขตายตัว ภาพจึงเหมือนเดิมทุกครั้ง */
  function scene(bg) {
    let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, many = (n, f) => Array.from({ length: n }, f).join('');
    if (bg === 'star') return many(70, () => { const x = rnd() * 1400 | 0, y = rnd() * 900 | 0, s = 2 + rnd() * 6; return `<path opacity="${(.35 + rnd() * .6).toFixed(2)}" d="M${x} ${y - s}q${s * .18} ${s * .82} ${s} ${s}q${-s * .82} ${s * .18} ${-s} ${s}q${-s * .18} ${-s * .82} ${-s} ${-s}q${s * .82} ${-s * .18} ${s} ${-s}z"/>`; });
    if (bg === 'bubble') return many(26, () => { const x = rnd() * 1400 | 0, y = rnd() * 900 | 0, s = 14 + rnd() * 62 | 0; return `<circle cx="${x}" cy="${y}" r="${s}" opacity=".28"/><circle cx="${x}" cy="${y}" r="${s}" fill="none" stroke="currentColor" stroke-width="2" opacity=".7"/><circle cx="${x - s * .35}" cy="${y - s * .4}" r="${s * .14}" opacity=".9"/>`; });
    if (bg === 'hill') return '<path opacity=".45" d="M0 640C220 520 420 560 640 640S1120 700 1400 560V900H0z"/><path opacity=".55" d="M0 760C260 650 480 740 760 740S1200 660 1400 720V900H0z"/><path opacity=".75" d="M0 850C300 780 620 860 900 820s360-30 500 0v80H0z"/>';
    return '';
  }
  let now = clean(null), was = '';
  function apply(o) {
    now = clean(o); const s = JSON.stringify(now); if (s === was) return now; was = s; const e = document.documentElement, f = FONTS.find(x => x[0] === now.font);
    if (now.hue === null) e.removeAttribute('data-hue'); else e.dataset.hue = ''; e.style.setProperty('--h', now.hue || 0); e.style.setProperty('--k', now.k);
    e.dataset.bg = now.bg; e.dataset.line = now.line; e.dataset.card = now.card;
    if (now.font !== 'prompt' && !document.getElementById('font-' + now.font)) { const l = document.createElement('link'); l.id = 'font-' + now.font; l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${f[2].replace(/ /g, '+')}:wght@400;500&display=swap`; document.head.append(l); }
    e.style.setProperty('--face', `"${f[2]}"`); const g = document.getElementById('scene'); if (g) g.innerHTML = scene(now.bg);
    try { localStorage.setItem(KEY, s); } catch (_) { /* จำในเครื่องไม่ได้ ยังมีค่าใน Drive */ }
    return now;
  }
  const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (_) { return null; } };
  return { ICONS, PICK, THEMES, FONTS, BGS, LINES, CARDS, HOME, CCOL, SAY, clean, apply, saved, get now() { return now; } };
})();
