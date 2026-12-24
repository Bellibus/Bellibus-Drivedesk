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
  /* สายหนึ่งเส้น: เสียงซ่าสั้นๆ วนในสายแล้วค่อยๆ ทุ้มลง ปรับความยาวสายแบบเศษส่วนให้เสียงตรงโน้ต */
  const VOICE = { steel: { soft: .45, damp: .5, hold: 5, at: .13, body: [[105, 5, 1.2], [210, 4, 1.4], [4200, -4, .7]] }, nylon: { soft: .72, damp: .5, hold: 4, at: .22, body: [[98, 5, 1.2], [230, 4, 1.2], [3000, -7, .7]] }, uke: { soft: .6, damp: .5, hold: 1.7, at: .25, body: [[290, 5, 1.2], [560, 3, 1.2], [4000, -5, .7]] } };
  function string(c, m, v) {
    const sr = c.sampleRate, f = hz(m), P = sr / f - .5, N = Math.floor(P - .1), fr = P - N, ap = (1 - fr) / (1 + fr), n = Math.ceil(sr * Math.min(5, v.hold * 1.3)), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), ln = new Float32Array(N), g = .001 ** (1 / (f * v.hold * (m > 64 ? 64 / m : 1)));
    let lp = 0, avg = 0; for (let i = 0; i < N; i++) { lp += (1 - v.soft) * (Math.random() * 2 - 1 - lp); ln[i] = lp; avg += lp / N; }
    const ex = ln.map(x => x - avg), pk = Math.max(1, Math.round(N * v.at)); for (let i = 0; i < N; i++) ln[i] = ex[i] - .85 * ex[(i - pk + N) % N];
    let i = 0, last = 0, x1 = 0, y1 = 0, top = 0; for (let k = 0; k < n; k++) { const o = ln[i], a = g * ((1 - v.damp) * o + v.damp * last); last = o; const y = ap * a + x1 - ap * y1; x1 = a; y1 = y; ln[i] = y; i = (i + 1) % N; d[k] = o; top = Math.max(top, Math.abs(o)); }
    const fade = Math.floor(sr * .15); for (let k = 0; k < n; k++) d[k] *= Math.min(1, k / 40, (n - k) / fade) / top; return b;
  }
  function engine(c, tr) {
    const out = c.createGain(), dry = c.createGain(), wet = c.createConvolver(), wg = c.createGain(), lim = c.createDynamicsCompressor(), sr = c.sampleRate;
    const ir = c.createBuffer(2, sr * 3.2, sr); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
    wet.buffer = ir; wg.gain.value = .55; dry.connect(out); dry.connect(wet); wet.connect(wg); wg.connect(out); out.connect(lim); lim.connect(c.destination);
    if (tr.noise) {
      const b = c.createBuffer(1, sr * 6, sr), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = .97 * l + .03 * (Math.random() * 2 - 1); d[i] = tr.id === 'rain' ? (Math.random() * 2 - 1) * .35 + l * 2 : l * 5; }
      for (let i = 0; i < sr / 4; i++) { const a = i / (sr / 4), e = d.length - sr / 4 + i; d[e | 0] = d[e | 0] * (1 - a) + d[i] * a; } // ต่อหัวท้ายให้เนียน
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = .25; f.type = 'lowpass'; f.frequency.value = tr.id === 'rain' ? 3200 : 900; g.gain.value = tr.noise;
      if (tr.id === 'sea') { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = .085; og.gain.value = tr.noise * .75; o.connect(og); og.connect(g.gain); o.start(); }
      s.connect(f); f.connect(g); g.connect(out); s.start();
    }
    const note = (m, t, v, dur) => { [[1, 1], [2, .28], [3, .08]].forEach(([h, a]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz(m) * h; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur / h); o.connect(g); g.connect(dry); o.start(t); o.stop(t + dur / h + .05); }); };
    const pad = (m, t, v, len) => { [-4, 4].forEach(ct => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = ct; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .4); g.gain.linearRampToValueAtTime(0, t + len * 1.35); o.connect(g); g.connect(dry); o.start(t); o.stop(t + len * 1.4); }); };
    if (tr.ac) return acoustic();
    let n = 0, at = c.currentTime + .15, mel = 2;
    const fill = until => { while (at < until) { const ch = tr.ch[n % 4], step = tr.bar / 8;
      ch.forEach((m, i) => { pad(m, at, tr.pad * (i ? .5 : .8), tr.bar); if (tr.id === 'piano') note(m, at + i * step * .5, .09, 4.5); });
      for (let i = 1; i < 8; i++) if (Math.random() < tr.den) { mel = Math.max(0, Math.min(tr.sc.length - 1, mel + Math.floor(Math.random() * 3) - 1)); note(tr.sc[mel], at + i * step + Math.random() * .04, .06 + Math.random() * .045, 3.4); }
      at += tr.bar; n++; } };
    return { out, fill };
    /* A = เล่นคลอพร้อมทำนอง B = เล่นคลออย่างเดียวให้พักหู  น้ำหนักและจังหวะคลาดเล็กน้อยเหมือนคนเล่น */
    function acoustic() {
      const v = VOICE[tr.ac], bufs = new Map(), bus = c.createGain(); amp = c.createGain(); wg.gain.value = .3; amp.gain.value = tr.ac === 'uke' ? 2.2 : 1.6; let end = bus; v.body.forEach(([f, g, q]) => { const b = c.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.gain.value = g; b.Q.value = q; end.connect(b); end = b; }); end.connect(amp); amp.connect(dry);
      const pan = [-.25, .2].map(x => { const p = c.createStereoPanner(); p.pan.value = x; p.connect(bus); return p; });
      const pluck = (m, t, vol, dur, side) => { if (!bufs.has(m)) bufs.set(m, string(c, m, v)); const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), at = Math.max(c.currentTime, t + Math.random() * .014); s.buffer = bufs.get(m); f.type = 'lowpass'; f.frequency.value = 1400 + vol * 16000; g.gain.setValueAtTime(vol * (.9 + Math.random() * .2), at); g.gain.setTargetAtTime(0, at + dur, .12); s.connect(f); f.connect(g); g.connect(pan[side]); s.start(at); s.stop(at + dur + .9); };
      let n = 0, at = c.currentTime + .15; const B = tr.beat;
      return { out, fill(until) { while (at < until) { const k = n % 8, ch = tr.ch[k], sing = Math.floor(n / 8) % 3 !== 2, len = tr.beats * B;
        if (tr.pick) tr.pick.forEach(([b, i, a]) => pluck(ch[i], at + b * B, a * .26, (i ? 1.8 : tr.beats) * B, 0));
        else tr.strum.forEach(([b, down, a]) => (down ? ch : [...ch].reverse()).forEach((m, i) => pluck(m, at + b * B + i * .016, a * .11, B * .9, 0)));
        if (sing) tr.mel[k].forEach(([b, d, m]) => { if (n < 8 || Math.random() > .1) pluck(m, at + b * B, .24 + Math.random() * .05, d * B * 1.1, 1); });
        at += len; n++; } } };
    }
  }
  let c, e, timer, on = false, i = 0, vol = .6, cb = () => {};
  function play() {
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (_) { /* เบราว์เซอร์เก่าไม่มีให้ตั้ง */ }
    c ||= new (window.AudioContext || window.webkitAudioContext)(); c.resume();
    stopEngine(.5); const eng = e = engine(c, TR[i]); e.out.gain.setValueAtTime(0, c.currentTime); e.out.gain.linearRampToValueAtTime(vol, c.currentTime + 1.6);
    e.fill(c.currentTime + 6); clearInterval(timer); timer = setInterval(() => eng.fill(c.currentTime + 6), 1000); on = true; cb();
  }
  function stopEngine(s) { if (!e) return; const o = e.out, t = c.currentTime; o.gain.cancelScheduledValues(t); o.gain.setValueAtTime(o.gain.value, t); o.gain.linearRampToValueAtTime(0, t + s); setTimeout(() => o.disconnect(), s * 1000 + 100); e = null; }
  function pause() { clearInterval(timer); stopEngine(.6); on = false; setTimeout(() => { if (!on) c.suspend(); }, 800); cb(); }
  return { TR, engine, toggle: () => on ? pause() : play(), next: () => { i = (i + 1) % TR.length; on ? play() : cb(); }, vol: v => { vol = v; if (e) { e.out.gain.cancelScheduledValues(c.currentTime); e.out.gain.setTargetAtTime(v, c.currentTime, .08); } },
    get on() { return on; }, pick: k => { i = Math.max(0, TR.findIndex(t => t.id === k)); play(); }, get id() { return TR[i].id; }, get name() { return TR[i].n; }, get v() { return vol; }, set onchange(f) { cb = f; } };
})();
