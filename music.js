/* เพลงคลอ: แต่งและสังเคราะห์สดด้วย Web Audio ในเครื่องผู้ใช้
   ไม่มีไฟล์เพลง ไม่มีตัวอย่างเสียงของใคร และไม่ดึงอะไรจากเน็ต จึงไม่มีเรื่องลิขสิทธิ์ */
const Music = (() => {
  const TR = [
    { id: 'piano', n: 'เปียโนยามค่ำ', bar: 6.4, ch: [[45, 52, 60, 64], [41, 48, 57, 64], [48, 55, 60, 67], [43, 50, 59, 62]], sc: [69, 72, 74, 76, 79, 81], den: .5, pad: .035, noise: 0 },
    { id: 'rain', n: 'ฝนริมหน้าต่าง', bar: 8, ch: [[50, 57, 62, 66], [47, 54, 62, 69], [43, 50, 59, 66], [45, 52, 61, 64]], sc: [74, 76, 78, 81, 83], den: .26, pad: .05, noise: .055 },
    { id: 'sea', n: 'ทะเลเช้า', bar: 7.2, ch: [[41, 48, 57, 60], [46, 53, 58, 65], [43, 50, 58, 62], [48, 55, 60, 64]], sc: [65, 67, 69, 72, 74, 77], den: .36, pad: .04, noise: .06 }
  ];
  const hz = m => 440 * 2 ** ((m - 69) / 12);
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
    let n = 0, at = c.currentTime + .15, mel = 2;
    const fill = until => { while (at < until) { const ch = tr.ch[n % 4], step = tr.bar / 8;
      ch.forEach((m, i) => { pad(m, at, tr.pad * (i ? .5 : .8), tr.bar); if (tr.id === 'piano') note(m, at + i * step * .5, .09, 4.5); });
      for (let i = 1; i < 8; i++) if (Math.random() < tr.den) { mel = Math.max(0, Math.min(tr.sc.length - 1, mel + Math.floor(Math.random() * 3) - 1)); note(tr.sc[mel], at + i * step + Math.random() * .04, .06 + Math.random() * .045, 3.4); }
      at += tr.bar; n++; } };
    return { out, fill };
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
    get on() { return on; }, get name() { return TR[i].n; }, get v() { return vol; }, set onchange(f) { cb = f; } };
})();
