/* เพลงคลอ: แต่งและสังเคราะห์สดด้วย Web Audio ในเครื่องผู้ใช้
   ไม่มีไฟล์เพลง ไม่มีตัวอย่างเสียงของใคร และไม่ดึงอะไรจากเน็ต จึงไม่มีเรื่องลิขสิทธิ์ */
const Music = (() => {
  const TR = [
    { id: 'piano', n: 'เปียโนยามค่ำ', bar: 6.4, ch: [[45, 52, 60, 64], [41, 48, 57, 64], [48, 55, 60, 67], [43, 50, 59, 62]], sc: [69, 72, 74, 76, 79, 81], den: .5, pad: .035, noise: 0 },
    { id: 'rain', n: 'ฝนริมหน้าต่าง', bar: 8, ch: [[50, 57, 62, 66], [47, 54, 62, 69], [43, 50, 59, 66], [45, 52, 61, 64]], sc: [74, 76, 78, 81, 83], den: .26, pad: .05, noise: .055 },
    { id: 'sea', n: 'ทะเลเช้า', bar: 7.2, ch: [[41, 48, 57, 60], [46, 53, 58, 65], [43, 50, 58, 62], [48, 55, 60, 64]], sc: [65, 67, 69, 72, 74, 77], den: .36, pad: .04, noise: .06 },
    /* อะคูสติก: กีตาร์และอูคูเลเล่จำลองสายจริง (Karplus-Strong)  ch = เสียงแต่ละสายจากต่ำไปสูง · pick = [จังหวะ, สาย, ความแรง] · mel = ทำนอง [จังหวะ, ระยะ, โน้ต] ของแต่ละห้อง */
    { id: 'porch', n: 'กีตาร์ริมระเบียง', ac: 'steel', beat: 60 / 76, beats: 4,
      ch: [[43, 50, 55, 59, 62], [48, 52, 55, 60, 64], [40, 47, 55, 59, 64], [38, 50, 57, 62, 66], [43, 50, 55, 59, 62], [48, 52, 55, 60, 64], [45, 52, 57, 60, 64], [38, 50, 57, 62, 66]],
      pick: [[0, 0, 1], [.5, 2, .5], [1, 3, .62], [1.5, 2, .45], [2, 1, .8], [2.5, 3, .5], [3, 4, .6], [3.5, 2, .42]],
      mel: [[[0, 1.5, 71], [1.5, .5, 74], [2, 2, 79]], [[0, 1, 76], [1, 3, 74]], [[0, 1.5, 71], [1.5, .5, 69], [2, 2, 67]], [[1, 1, 66], [2, 2, 69]], [[0, 1.5, 71], [1.5, .5, 74], [2, 1, 79], [3, 1, 81]], [[0, 2, 79], [2, 2, 76]], [[0, 1, 72], [1, 1, 76], [2, 2, 74]], [[0, 1, 69], [1, 3, 67]]] },
    { id: 'morning', n: 'กาแฟแก้วแรก', ac: 'nylon', beat: 60 / 66, beats: 3,
      ch: [[48, 55, 60, 64, 67], [45, 52, 60, 64, 67], [41, 53, 57, 60, 64], [43, 50, 59, 62, 65], [40, 52, 59, 62, 67], [45, 52, 60, 64, 67], [50, 57, 60, 65, 69], [43, 50, 59, 62, 65]],
      pick: [[0, 0, 1], [.5, 2, .5], [1, 3, .6], [1.5, 4, .55], [2, 3, .5], [2.5, 2, .42]],
      mel: [[[0, 2, 76], [2, 1, 79]], [[0, 3, 72]], [[0, 1, 69], [1, 1, 72], [2, 1, 76]], [[0, 3, 74]], [[0, 2, 79], [2, 1, 76]], [[0, 2, 72], [2, 1, 71]], [[0, 1, 69], [1, 1, 72], [2, 1, 77]], [[0, 1, 74], [1, 2, 71]]] },
    { id: 'uke', n: 'อูคูเลเล่บ่ายวันหยุด', ac: 'uke', beat: 60 / 88, beats: 4,
      ch: [[67, 60, 64, 72], [67, 62, 67, 71], [69, 60, 64, 69], [69, 60, 65, 69], [67, 60, 64, 72], [67, 59, 64, 71], [69, 60, 65, 69], [67, 62, 65, 71]],
      strum: [[0, 1, .8], [1, 1, .5], [1.66, 0, .4], [2.66, 0, .5], [3, 1, .55], [3.66, 0, .38]],
      mel: [[[0, 1, 76], [1, 1, 79], [2, 2, 84]], [[0, 1, 83], [1, 3, 79]], [[0, 1, 81], [1, 1, 79], [2, 2, 76]], [[1, 1, 77], [2, 2, 81]], [[0, 1, 79], [1, 1, 76], [2, 2, 72]], [[0, 1, 74], [1, 3, 71]], [[0, 1, 72], [1, 1, 77], [2, 2, 76]], [[0, 1, 74], [1, 3, 79]]] }
  ];
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const VOICE = { steel: { soft: .45, damp: .5, hold: 5, at: .13, body: [[105, 5, 1.2], [210, 4, 1.4], [4200, -4, .7]] }, nylon: { soft: .72, damp: .5, hold: 4, at: .22, body: [[98, 5, 1.2], [230, 4, 1.2], [3000, -7, .7]] }, uke: { soft: .6, damp: .5, hold: 1.7, at: .25, body: [[290, 5, 1.2], [560, 3, 1.2], [4000, -5, .7]] } };
  /* งานคำนวณเสียงทั้งหมดอยู่ใน SYNTH และรันใน Worker หน้าจอจึงไม่ค้างตอนเปลี่ยนเพลง ห้ามอ้างตัวแปรนอกฟังก์ชันนี้ */
  function SYNTH() {
    /* สายหนึ่งเส้น: เสียงซ่าสั้นๆ วนในสายแล้วค่อยๆ ทุ้มลง ปรับความยาวสายแบบเศษส่วนให้เสียงตรงโน้ต */
    function string(sr, m, v) {
      const f = 440 * 2 ** ((m - 69) / 12), P = sr / f - .5, N = Math.floor(P - .1), fr = P - N, ap = (1 - fr) / (1 + fr), n = Math.ceil(sr * Math.min(4, v.hold * 1.3)), d = new Float32Array(n), ln = new Float32Array(N), g = .001 ** (1 / (f * v.hold * (m > 64 ? 64 / m : 1)));
      let lp = 0, avg = 0; for (let i = 0; i < N; i++) { lp += (1 - v.soft) * (Math.random() * 2 - 1 - lp); ln[i] = lp; avg += lp / N; }
      const ex = ln.map(x => x - avg), pk = Math.max(1, Math.round(N * v.at)); for (let i = 0; i < N; i++) ln[i] = ex[i] - .85 * ex[(i - pk + N) % N];
      let i = 0, last = 0, x1 = 0, y1 = 0, top = 0; for (let k = 0; k < n; k++) { const o = ln[i], a = g * ((1 - v.damp) * o + v.damp * last); last = o; const y = ap * a + x1 - ap * y1; x1 = a; y1 = y; ln[i] = y; if (++i === N) i = 0; d[k] = o; const z = o < 0 ? -o : o; if (z > top) top = z; }
      const fade = Math.floor(sr * .15); for (let k = 0; k < n; k++) d[k] *= Math.min(1, k / 40, (n - k) / fade) / top; return [d];
    }
    const room = sr => [0, 1].map(() => { const d = new Float32Array(sr * 2.6 | 0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; return d; });
    function noise(sr, id) {
      const d = new Float32Array(sr * 6); let l = 0; for (let i = 0; i < d.length; i++) { l = .97 * l + .03 * (Math.random() * 2 - 1); d[i] = id === 'rain' ? (Math.random() * 2 - 1) * .35 + l * 2 : l * 5; }
      for (let i = 0; i < sr / 4; i++) { const a = i / (sr / 4), e = d.length - sr / 4 + i; d[e | 0] = d[e | 0] * (1 - a) + d[i] * a; } return [d]; // ต่อหัวท้ายให้เนียน
    }
    return (kind, sr, a, b) => kind === 'string' ? string(sr, a, b) : kind === 'noise' ? noise(sr, a) : room(sr);
  }
  let wk, seq = 0; const waits = new Map();
  /* ทำใน Worker ถ้าเครื่องไม่ให้ใช้ ทำบนหน้าจอทีละชิ้นและคืนจังหวะให้หน้าจอระหว่างชิ้น */
  function compute(...q) {
    const local = () => new Promise(ok => setTimeout(() => ok(SYNTH()(...q))));
    if (wk === undefined) try { const u = URL.createObjectURL(new Blob([`const f=(${SYNTH})();onmessage=e=>{const r=f(...e.data.q);postMessage({id:e.data.id,r},r.map(x=>x.buffer))}`], { type: 'text/javascript' })); wk = new Worker(u);
      wk.onmessage = e => { const w = waits.get(e.data.id); waits.delete(e.data.id); if (w) w.ok(e.data.r); }; wk.onerror = () => { wk = null; const all = [...waits.values()]; waits.clear(); all.forEach(w => w.local().then(w.ok)); }; } catch (_) { wk = null; }
    return wk ? new Promise(ok => { waits.set(++seq, { ok, local }); wk.postMessage({ id: seq, q }); }) : local();
  }
  /* ของที่ทำเสร็จแล้วต่อ AudioContext หนึ่งตัว: เสียงห้อง เสียงฝน และเสียงสายแต่ละโน้ต */
  const banks = new WeakMap(), bank = c => { if (!banks.has(c)) banks.set(c, new Map()); return banks.get(c); };
  const notes = tr => tr.ac ? [...new Set([...tr.ch.flat(), ...tr.mel.flat().map(x => x[2])])] : [];
  async function prepare(c, tr) {
    const b = bank(c), sr = c.sampleRate, want = [['room', 'room'], ...(tr.noise ? [['noise' + tr.id, 'noise', tr.id]] : []), ...notes(tr).map(m => [tr.ac + m, 'string', m, VOICE[tr.ac]])], keep = new Set(want.map(x => x[0]));
    await Promise.all(want.filter(x => !b.has(x[0])).map(async ([k, kind, ...a]) => { const d = await compute(kind, sr, ...a), buf = c.createBuffer(d.length, d[0].length, sr); d.forEach((x, i) => buf.copyToChannel(x, i)); b.set(k, buf); }));
    if (!b.has('out')) { const wet = c.createConvolver(), lim = c.createDynamicsCompressor(); wet.buffer = b.get('room'); wet.connect(lim); lim.connect(c.destination); b.set('out', { wet, lim }); }
    return () => [...b.keys()].forEach(k => { if (k !== 'out' && !keep.has(k)) b.delete(k); }); // ทิ้งของเพลงอื่น ไม่ให้กินหน่วยความจำ
  }
  /** ต้อง prepare() ก่อน */
  function engine(c, tr) {
    const b = bank(c), { wet, lim } = b.get('out'), out = c.createGain(), dry = c.createGain(), wg = c.createGain(), live = new Set(), run = (o, t, end) => { live.add(o); o.onended = () => live.delete(o); o.start(t); if (end) o.stop(end); };
    wg.gain.value = tr.ac ? .3 : .55; dry.connect(out); out.connect(lim); out.connect(wg); wg.connect(wet);
    const stop = () => { live.forEach(o => { try { o.stop(); } catch (_) { /* หยุดไปแล้ว */ } }); live.clear(); out.disconnect(); wg.disconnect(); };
    if (tr.noise) {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b.get('noise' + tr.id); s.loop = true; s.loopStart = .25; f.type = 'lowpass'; f.frequency.value = tr.id === 'rain' ? 3200 : 900; g.gain.value = tr.noise;
      if (tr.id === 'sea') { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = .085; og.gain.value = tr.noise * .75; o.connect(og); og.connect(g.gain); run(o); }
      s.connect(f); f.connect(g); g.connect(out); run(s);
    }
    const note = (m, t, v, dur) => { [[1, 1], [2, .28], [3, .08]].forEach(([h, a]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz(m) * h; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur / h); o.connect(g); g.connect(dry); run(o, t, t + dur / h + .05); }); };
    const pad = (m, t, v, len) => { [-4, 4].forEach(ct => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = ct; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .4); g.gain.linearRampToValueAtTime(0, t + len * 1.35); o.connect(g); g.connect(dry); run(o, t, t + len * 1.4); }); };
    if (tr.ac) return acoustic();
    let n = 0, at = c.currentTime + .15, mel = 2;
    const fill = until => { while (at < until) { const ch = tr.ch[n % 4], step = tr.bar / 8;
      ch.forEach((m, i) => { pad(m, at, tr.pad * (i ? .5 : .8), tr.bar); if (tr.id === 'piano') note(m, at + i * step * .5, .09, 4.5); });
      for (let i = 1; i < 8; i++) if (Math.random() < tr.den) { mel = Math.max(0, Math.min(tr.sc.length - 1, mel + Math.floor(Math.random() * 3) - 1)); note(tr.sc[mel], at + i * step + Math.random() * .04, .06 + Math.random() * .045, 3.4); }
      at += tr.bar; n++; } };
    return { out, fill, stop };
    /* A = เล่นคลอพร้อมทำนอง B = เล่นคลออย่างเดียวให้พักหู  น้ำหนักและจังหวะคลาดเล็กน้อยเหมือนคนเล่น */
    function acoustic() {
      const v = VOICE[tr.ac], bus = c.createGain(); amp = c.createGain(); amp.gain.value = tr.ac === 'uke' ? 2.2 : 1.6; let end = bus; v.body.forEach(([f, g, q]) => { const b = c.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.gain.value = g; b.Q.value = q; end.connect(b); end = b; }); end.connect(amp); amp.connect(dry);
      const pan = [-.25, .2].map(x => { const p = c.createStereoPanner(); p.pan.value = x; p.connect(bus); return p; });
      const pluck = (m, t, vol, dur, side) => { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), at = Math.max(c.currentTime, t + Math.random() * .014); s.buffer = b.get(tr.ac + m); f.type = 'lowpass'; f.frequency.value = 1400 + vol * 16000; g.gain.setValueAtTime(vol * (.9 + Math.random() * .2), at); g.gain.setTargetAtTime(0, at + dur, .12); s.connect(f); f.connect(g); g.connect(pan[side]); run(s, at, at + dur + .9); };
      let n = 0, at = c.currentTime + .15; const B = tr.beat;
      return { out, stop, fill(until) { while (at < until) { const k = n % 8, ch = tr.ch[k], sing = Math.floor(n / 8) % 3 !== 2, len = tr.beats * B;
        if (tr.pick) tr.pick.forEach(([b, i, a]) => pluck(ch[i], at + b * B, a * .26, (i ? 1.8 : tr.beats) * B, 0));
        else tr.strum.forEach(([b, down, a]) => (down ? ch : [...ch].reverse()).forEach((m, i) => pluck(m, at + b * B + i * .016, a * .11, B * .9, 0)));
        if (sing) tr.mel[k].forEach(([b, d, m]) => { if (n < 8 || Math.random() > .1) pluck(m, at + b * B, .24 + Math.random() * .05, d * B * 1.1, 1); });
        at += len; n++; } } };
    }
  }
  let c, e, timer, on = false, busy = false, turn = 0, i = 0, vol = .6, cb = () => {};
  /* กดแล้วเปลี่ยนสถานะทันที ส่วนเสียงตามมาเมื่อ Worker ทำเสร็จ กดเพลงอื่นระหว่างรอได้ ใช้การกดครั้งล่าสุด */
  async function play() {
    const me = ++turn, tr = TR[i]; on = true; busy = true; cb();
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (_) { /* เบราว์เซอร์เก่าไม่มีให้ตั้ง */ }
    c ||= new (window.AudioContext || window.webkitAudioContext)(); c.resume(); stopEngine(.5); // ต้องเรียกในจังหวะที่ผู้ใช้กด
    let tidy; try { tidy = await prepare(c, tr); } catch (x) { console.error(x); if (me === turn) { on = busy = false; cb(); } return; }
    if (me !== turn) return; tidy();
    const eng = e = engine(c, tr); e.out.gain.setValueAtTime(0, c.currentTime); e.out.gain.linearRampToValueAtTime(vol, c.currentTime + 1.2);
    e.fill(c.currentTime + 2.5); clearInterval(timer); timer = setInterval(() => eng.fill(c.currentTime + 6), 1000); busy = false; cb();
  }
  function stopEngine(s) { clearInterval(timer); if (!e) return; const x = e, o = x.out, t = c.currentTime; e = null; o.gain.cancelScheduledValues(t); o.gain.setValueAtTime(o.gain.value, t); o.gain.linearRampToValueAtTime(0, t + s); setTimeout(x.stop, s * 1000 + 100); }
  function pause() { turn++; stopEngine(.6); on = busy = false; setTimeout(() => { if (!on) c.suspend(); }, 800); cb(); }
  return { TR, prepare, engine, toggle: () => on ? pause() : play(), next: () => { i = (i + 1) % TR.length; on ? play() : cb(); }, vol: v => { vol = v; if (e) { e.out.gain.cancelScheduledValues(c.currentTime); e.out.gain.setTargetAtTime(v, c.currentTime, .08); } },
    get on() { return on; }, get busy() { return busy; }, pick: k => { i = Math.max(0, TR.findIndex(t => t.id === k)); play(); }, get id() { return TR[i].id; }, get name() { return TR[i].n; }, get v() { return vol; }, set onchange(f) { cb = f; } };
})();
