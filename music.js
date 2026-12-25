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
      mel: [[[0, 1, 76], [1, 1, 79], [2, 2, 84]], [[0, 1, 83], [1, 3, 79]], [[0, 1, 81], [1, 1, 79], [2, 2, 76]], [[1, 1, 77], [2, 2, 81]], [[0, 1, 79], [1, 1, 76], [2, 2, 72]], [[0, 1, 74], [1, 3, 71]], [[0, 1, 72], [1, 1, 77], [2, 2, 76]], [[0, 1, 74], [1, 3, 79]]] },
    /* วงเล็ก: v = [เสียงคลอ, เสียงทำนอง, เสียงเบส] · สายที่ 0 คือเบส · pick ช่องที่สองเป็น -1 = กดคอร์ดพร้อมกัน · mel สลับกับ mel2 · drum = [จังหวะ, ชิ้น, ความแรง]  ทำนองแต่งเองทั้งหมด */
    { id: 'fire', n: 'รอบกองไฟ', g: 'ac', lv: 1.35, v: ['steel', 'steel'], beat: 60 / 84, beats: 4, noise: .05,
      ch: [[38, 50, 57, 62, 66], [37, 52, 57, 61, 64], [47, 54, 59, 62, 66], [43, 50, 55, 59, 67], [38, 50, 57, 62, 66], [45, 52, 57, 61, 64], [43, 50, 55, 59, 67], [45, 52, 57, 61, 64]],
      pick: [[0, 0, 1], [.5, 3, .5], [1, 1, .7], [1.5, 4, .5], [2, 0, .85], [2.5, 3, .5], [3, 1, .65], [3.5, 2, .45]],
      mel: [[[0, 1, 78], [1, 1, 76], [2, 2, 74]], [[0, 1, 73], [1, 1, 76], [2, 2, 81]], [[0, 1.5, 78], [1.5, .5, 76], [2, 2, 74]], [[0, 1, 71], [1, 1, 74], [2, 2, 79]], [[0, 1, 78], [1, 1, 81], [2, 2, 78]], [[0, 1, 76], [1, 3, 73]], [[0, 1, 71], [1, 1, 74], [2, 1, 79], [3, 1, 78]], [[0, 1, 76], [1, 3, 69]]],
      mel2: [[[1, 1, 69], [2, 2, 74]], [[1, 1, 69], [2, 2, 73]], [[0, 1, 71], [1, 1, 73], [2, 2, 74]], [[0, 3, 79]], [[0, 2, 81], [2, 2, 78]], [[0, 2, 76], [2, 2, 81]], [[0, 1, 83], [1, 1, 81], [2, 2, 79]], [[0, 3, 76]]] },
    { id: 'garden', n: 'สวนหลังบ้าน', g: 'ac', lv: 1.3, v: ['nylon', 'steel'], beat: .37, beats: 6,
      ch: [[43, 50, 55, 59, 62], [40, 52, 55, 59, 64], [48, 52, 55, 60, 64], [38, 50, 57, 62, 66], [47, 50, 55, 62, 67], [48, 52, 55, 60, 64], [45, 52, 57, 60, 64], [38, 50, 57, 62, 66]],
      pick: [[0, 0, 1], [1, 2, .5], [2, 3, .5], [3, 4, .65], [4, 3, .48], [5, 2, .42]],
      mel: [[[0, 3, 74], [3, 3, 79]], [[0, 2, 79], [2, 1, 78], [3, 3, 76]], [[0, 3, 72], [3, 3, 76]], [[0, 6, 74]], [[0, 3, 74], [3, 3, 83]], [[0, 2, 81], [2, 1, 79], [3, 3, 76]], [[0, 3, 72], [3, 2, 76], [5, 1, 74]], [[0, 6, 69]]],
      mel2: [[[0, 6, 71]], [[0, 3, 67], [3, 3, 71]], [[0, 6, 72]], [[0, 3, 69], [3, 3, 74]], [[0, 6, 79]], [[0, 3, 79], [3, 3, 76]], [[0, 3, 76], [3, 3, 72]], [[0, 6, 74]]] },
    { id: 'bossa', n: 'บอสซ่าหน้าร้านกาแฟ', g: 'cafe', lv: 1.1, v: ['nylon', 'nylon'], beat: .5, beats: 4,
      ch: [[48, 55, 59, 64], [45, 55, 61, 64], [50, 57, 60, 65], [43, 53, 59, 64], [40, 55, 59, 62], [45, 55, 61, 64], [50, 53, 60, 64], [43, 53, 59, 62]],
      pick: [[0, 0, 1], [0, -1, .5], [1, -1, .42], [2, 0, .85], [2.5, -1, .5], [3.5, -1, .4]],
      mel: [[[.5, 1, 76], [1.5, .5, 79], [2, 2, 83]], [[.5, 1, 81], [1.5, 2, 76]], [[.5, 1, 77], [1.5, .5, 81], [2, 2, 84]], [[.5, 1, 83], [1.5, 2, 79]], [[.5, 1, 79], [1.5, .5, 78], [2, 2, 79]], [[.5, 1, 76], [1.5, 2, 73]], [[.5, 1, 74], [1.5, .5, 77], [2, 2, 76]], [[0, 3, 74]]],
      mel2: [[[0, 1.5, 79], [1.5, 2, 76]], [[.5, 3, 73]], [[0, 1.5, 77], [1.5, 2, 74]], [[.5, 3, 71]], [[0, 1.5, 71], [1.5, 2, 74]], [[.5, 3, 76]], [[0, 1, 77], [1, 1, 76], [2, 2, 74]], [[0, 3, 71]]],
      drum: [[0, 'hat', .5], [.5, 'hat', .3], [1, 'hat', .4], [1.5, 'hat', .3], [2, 'hat', .5], [2.5, 'hat', .3], [3, 'hat', .4], [3.5, 'hat', .3], [1, 'rim', .3], [2.5, 'rim', .35]] },
    { id: 'lofi', n: 'โลไฟตอนดึก', g: 'cafe', lv: 0.75, v: ['ep', 'ep', 'bass'], beat: 60 / 74, beats: 4, swing: .12, noise: .035,
      ch: [[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 53, 57, 60, 64], [36, 52, 55, 59, 62], [41, 57, 60, 64, 67], [40, 56, 59, 62, 64], [45, 55, 60, 64, 71], [45, 55, 60, 64, 67]],
      pick: [[0, 0, 1], [0, -1, .7], [1.5, 0, .5], [2, 0, .8], [2.5, -1, .42]],
      mel: [[[1, 1, 76], [2, .5, 79], [2.5, 1.5, 81]], [[1, 1, 79], [2, 2, 74]], [[1, .5, 72], [1.5, .5, 74], [2, 2, 76]], [[1, 3, 71]], [[1, 1, 76], [2, .5, 79], [2.5, 1.5, 84]], [[1, 1, 83], [2, 2, 80]], [[0, 1, 81], [1, 1, 79], [2, 2, 76]], [[1, 3, 72]]],
      mel2: [[[2, 2, 72]], [[2, 2, 71]], [[2, 1, 69], [3, 1, 72]], [[1, 3, 67]], [[2, 2, 69]], [[1, 1, 71], [2, 2, 68]], [[1, 3, 69]], []],
      drum: [[0, 'kick', .9], [2.5, 'kick', .6], [1, 'snare', .6], [3, 'snare', .6], [0, 'hat', .4], [.5, 'hat', .25], [1, 'hat', .4], [1.5, 'hat', .25], [2, 'hat', .4], [2.5, 'hat', .25], [3, 'hat', .4], [3.5, 'hat', .3]] },
    { id: 'river', n: 'แสงไฟริมแม่น้ำ', g: 'cafe', lv: 0.68, v: ['ep', 'nylon', 'bass'], beat: 60 / 92, beats: 4,
      ch: [[43, 59, 62, 66, 69], [45, 57, 61, 64, 69], [42, 57, 61, 64, 66], [47, 57, 62, 66, 69], [43, 59, 62, 66, 69], [45, 57, 61, 64, 69], [38, 57, 62, 66, 71], [38, 57, 61, 66, 69]],
      pick: [[0, 0, 1], [0, -1, .6], [1.5, 0, .7], [1.5, -1, .5], [2.5, 0, .7], [3, -1, .5], [3.5, 0, .5]],
      mel: [[[.5, .5, 74], [1, 1, 78], [2, 2, 81]], [[0, 1, 81], [1, 1, 76], [2, 2, 73]], [[.5, .5, 73], [1, 1, 76], [2, 2, 78]], [[0, 3, 74]], [[.5, .5, 74], [1, 1, 78], [2, 2, 83]], [[0, 1, 81], [1, 3, 76]], [[0, 1, 78], [1, 1, 76], [2, 2, 74]], [[0, 3, 69]]],
      mel2: [[[2, 2, 78]], [[2, 2, 76]], [[1, 1, 73], [2, 2, 69]], [[1, 3, 74]], [[2, 1, 71], [3, 1, 74]], [[1, 3, 73]], [[1, 1, 69], [2, 2, 66]], []],
      drum: [[0, 'kick', .8], [1.5, 'kick', .5], [2, 'kick', .7], [1, 'snare', .5], [3, 'snare', .55], [0, 'hat', .35], [.5, 'hat', .3], [1, 'hat', .35], [1.5, 'hat', .3], [2, 'hat', .35], [2.5, 'hat', .3], [3, 'hat', .35], [3.5, 'hat', .3]] },
    { id: 'books', n: 'ร้านหนังสือมุมถนน', g: 'key', lv: 0.55, v: ['piano', 'piano', 'bass'], beat: 60 / 96, beats: 3, swing: .1,
      ch: [[43, 59, 62, 66], [48, 55, 59, 64], [47, 57, 62, 66], [40, 56, 62, 66], [45, 55, 60, 64], [38, 54, 60, 64], [43, 59, 62, 66], [38, 54, 60, 64]],
      pick: [[0, 0, 1], [1, -1, .5], [2, -1, .36]],
      mel: [[[0, 2, 74], [2, 1, 78]], [[0, 1, 79], [1, 2, 76]], [[0, 2, 74], [2, 1, 71]], [[0, 1, 71], [1, 2, 68]], [[0, 1, 69], [1, 1, 72], [2, 1, 76]], [[0, 2, 78], [2, 1, 76]], [[0, 3, 74]], [[1, 1, 69], [2, 1, 72]]],
      mel2: [[[0, 3, 83]], [[0, 1, 83], [1, 1, 79], [2, 1, 76]], [[0, 2, 78], [2, 1, 74]], [[0, 3, 76]], [[0, 2, 76], [2, 1, 72]], [[0, 1, 74], [1, 2, 69]], [[0, 3, 71]], []],
      drum: [[0, 'hat', .4], [1, 'hat', .45], [1.5, 'hat', .22], [2, 'hat', .4], [1, 'snare', .16], [2, 'snare', .13]] },
    { id: 'umbrella', n: 'ร่มคันเดียวกัน', g: 'key', lv: 0.5, v: ['piano', 'piano'], beat: 60 / 66, beats: 4, pad: .028,
      ch: [[41, 53, 57, 60, 65], [40, 52, 55, 60, 64], [38, 53, 57, 62, 65], [45, 52, 55, 60, 64], [46, 53, 58, 62, 65], [45, 53, 57, 60, 65], [43, 53, 58, 62, 65], [36, 52, 55, 60, 64]],
      pick: [[0, 0, 1], [.5, 1, .45], [1, 2, .5], [1.5, 3, .5], [2, 4, .58], [2.5, 3, .45], [3, 2, .45], [3.5, 1, .4]],
      mel: [[[0, 1.5, 69], [1.5, .5, 72], [2, 2, 77]], [[0, 1.5, 76], [1.5, .5, 74], [2, 2, 72]], [[0, 1, 74], [1, 1, 77], [2, 2, 81]], [[0, 1, 79], [1, 3, 76]], [[0, 1.5, 74], [1.5, .5, 77], [2, 2, 82]], [[0, 1, 81], [1, 1, 79], [2, 2, 77]], [[0, 1, 74], [1, 1, 77], [2, 1, 79], [3, 1, 81]], [[0, 3, 79]]],
      mel2: [[[0, 3, 84]], [[0, 1, 82], [1, 1, 79], [2, 2, 76]], [[0, 2, 81], [2, 2, 77]], [[0, 1, 79], [1, 1, 76], [2, 2, 72]], [[0, 1, 74], [1, 3, 77]], [[0, 2, 81], [2, 2, 72]], [[0, 1, 70], [1, 1, 74], [2, 2, 77]], [[0, 3, 76]]] },
    { id: 'box', n: 'กล่องดนตรีใบเล็ก', g: 'key', lv: 0.9, v: ['box', 'box'], beat: 60 / 92, beats: 3,
      ch: [[60, 67, 72, 76], [59, 67, 71, 74], [57, 64, 69, 72], [53, 65, 69, 72], [60, 67, 72, 76], [53, 65, 69, 72], [55, 67, 71, 74], [60, 67, 72, 76]],
      pick: [[0, 0, .9], [1, 2, .5], [2, 3, .45]],
      mel: [[[0, 1, 88], [1, 1, 84], [2, 1, 79]], [[0, 2, 86], [2, 1, 83]], [[0, 1, 84], [1, 1, 81], [2, 1, 84]], [[0, 3, 89]], [[0, 1, 88], [1, 1, 91], [2, 1, 88]], [[0, 1, 84], [1, 1, 81], [2, 1, 77]], [[0, 1, 79], [1, 1, 83], [2, 1, 86]], [[0, 3, 84]]],
      mel2: [[[0, 2, 79], [2, 1, 84]], [[0, 2, 83], [2, 1, 79]], [[0, 3, 81]], [[0, 1, 81], [1, 1, 84], [2, 1, 89]], [[0, 2, 88], [2, 1, 84]], [[0, 2, 81], [2, 1, 84]], [[0, 1, 86], [1, 1, 83], [2, 1, 79]], [[0, 3, 84]]] }
  ];
  TR.forEach(t => { t.g ||= t.ac ? 'ac' : t.id === 'piano' ? 'key' : 'nat'; });
  /* หมวดในหน้ารายการเพลง เรียงตามนี้ และเพลงถัดไปก็เรียงตามนี้ */
  const GROUPS = [['ac', 'อะคูสติก'], ['cafe', 'คาเฟ่และโลไฟ'], ['key', 'เปียโนและกล่องดนตรี'], ['nat', 'เสียงธรรมชาติ']]; TR.sort((a, b) => GROUPS.findIndex(g => g[0] === a.g) - GROUPS.findIndex(g => g[0] === b.g));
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
    /* คีย์: บวกคลื่นไซน์ทีละชั้น แต่ละชั้นจางไม่เท่ากัน  ชั้น = [เท่าของโน้ต, ความดัง, วินาทีที่จาง] */
    const KEYS = { piano: f => { const a = [], q = Math.min(1, 500 / f); for (let h = 1; h < 9; h++) a.push([h * Math.sqrt(1 + 4e-4 * h * h), (h === 1 ? 1 : .62 * q) / h ** 1.25, 1.5 * (300 / f) ** .35 / (1 + .38 * (h - 1))]); a.push([1.0012, .5, 2.2 * (300 / f) ** .35]); return a; },
      ep: () => [[1, 1, 1.5], [1.001, .3, 2], [2, .2, .6], [3, .07, .35], [7.1, .07, .07]], box: () => [[1, 1, 1.1], [2, .12, .7], [3.01, .22, .4], [6.2, .12, .12], [9.4, .04, .05]], bass: () => [[1, 1, .7], [2, .3, .4], [3, .1, .2]] };
    function keys(sr, m, k) {
      const f = 440 * 2 ** ((m - 69) / 12), n = Math.ceil(sr * (k === 'bass' ? 1.8 : 4)), d = new Float32Array(n);
      for (const [r, a, dec] of KEYS[k](f)) { const w = 2 * Math.PI * f * r / sr; if (w > 2.6) continue; const c = 2 * Math.cos(w), g = Math.exp(-1 / (sr * dec)), end = Math.min(n, sr * dec * 8 | 0); let y1 = 0, y2 = -Math.sin(w), e = a; for (let i = 0; i < end; i++) { d[i] += y1 * e; const y = c * y1 - y2; y2 = y1; y1 = y; e *= g; } }
      if (k === 'piano') { let l = 0; for (let i = 0; i < sr * .03; i++) { l += .12 * (Math.random() * 2 - 1 - l); d[i] += l * .5 * Math.exp(-i / (sr * .006)); } }
      let top = 0; for (const x of d) top = Math.max(top, Math.abs(x)); const at = sr * (k === 'ep' || k === 'bass' ? .006 : .0015), fade = sr * .2; for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / at, (n - i) / fade) / top; return [d];
    }
    function drum(sr, k) {
      const len = { kick: .35, snare: .28, hat: .07, rim: .06 }[k], n = sr * len | 0, d = new Float32Array(n); let ph = 0, l = 0, h = 0, top = 0;
      for (let i = 0; i < n; i++) { const t = i / sr, w = Math.random() * 2 - 1;
        if (k === 'kick') { ph += 2 * Math.PI * (46 + 70 * Math.exp(-t / .03)) / sr; d[i] = Math.sin(ph) * Math.exp(-t / .1); }
        else if (k === 'rim') d[i] = Math.sin(2 * Math.PI * 1650 * t) * Math.exp(-t / .009) + .3 * w * Math.exp(-t / .003);
        else { l += (k === 'hat' ? .75 : .42) * (w - l); h += (k === 'hat' ? .55 : .1) * (l - h); d[i] = (l - h) * Math.exp(-t / (k === 'hat' ? .016 : .07)) + (k === 'snare' ? .3 * Math.sin(2 * Math.PI * 185 * t) * Math.exp(-t / .04) : 0); }
        top = Math.max(top, Math.abs(d[i])); }
      for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / 30, (n - i) / 200) / top; return [d];
    }
    const room = sr => [0, 1].map(() => { const d = new Float32Array(sr * 2.6 | 0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; return d; });
    function noise(sr, id) {
      const d = new Float32Array(sr * 6); let l = 0; for (let i = 0; i < d.length; i++) { l = .97 * l + .03 * (Math.random() * 2 - 1); if (id === 'fire' || id === 'lofi') { d[i] = l * (id === 'fire' ? 1.4 : .9); continue; } d[i] = id === 'rain' ? (Math.random() * 2 - 1) * .35 + l * 2 : l * 5; }
      /* กองไฟแตกเปรี๊ยะ และเสียงแผ่นเสียงเก่า */
      if (id === 'fire' || id === 'lofi') for (let k = 0, q = id === 'fire' ? 42 : 60; k < q; k++) { const at = sr * .3 + Math.random() * sr * 5.3 | 0, a = Math.random() ** 3 * (id === 'fire' ? 2.6 : 1.1) + .15, w = sr * (id === 'fire' ? .0035 : .0008) * (.5 + Math.random()); for (let i = 0; i < w * 6; i++) d[at + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / w); }
      for (let i = 0; i < sr / 4; i++) { const a = i / (sr / 4), e = d.length - sr / 4 + i; d[e | 0] = d[e | 0] * (1 - a) + d[i] * a; } return [d]; // ต่อหัวท้ายให้เนียน
    }
    return (kind, sr, a, b) => kind === 'string' ? string(sr, a, b) : kind === 'keys' ? keys(sr, a, b) : kind === 'drum' ? drum(sr, a) : kind === 'noise' ? noise(sr, a) : room(sr);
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
  const uses = tr => { const s = new Map(), add = (v, m) => s.set(v + m, VOICE[v] ? ['string', m, VOICE[v]] : ['keys', m, v]), [cv, lv, bv = cv] = tr.v; tr.ch.forEach(h => h.forEach((m, i) => add(i ? cv : bv, m))); [...tr.mel, ...tr.mel2].flat().forEach(x => add(lv, x[2])); (tr.drum || []).forEach(x => s.set(x[1], ['drum', x[1]])); return [...s].map(([k, q]) => [k, ...q]); };
  const notes = tr => tr.ac ? [...new Set([...tr.ch.flat(), ...tr.mel.flat().map(x => x[2])])] : [];
  async function prepare(c, tr) {
    const b = bank(c), sr = c.sampleRate, want = [['room', 'room'], ...(tr.noise ? [['noise' + tr.id, 'noise', tr.id]] : []), ...(tr.v ? uses(tr) : []), ...notes(tr).map(m => [tr.ac + m, 'string', m, VOICE[tr.ac]])], keep = new Set(want.map(x => x[0]));
    await Promise.all(want.filter(x => !b.has(x[0])).map(async ([k, kind, ...a]) => { const d = await compute(kind, sr, ...a), buf = c.createBuffer(d.length, d[0].length, sr); d.forEach((x, i) => buf.copyToChannel(x, i)); b.set(k, buf); }));
    if (!b.has('out')) { const wet = c.createConvolver(), lim = c.createDynamicsCompressor(); wet.buffer = b.get('room'); wet.connect(lim); lim.connect(c.destination); b.set('out', { wet, lim }); }
    return () => [...b.keys()].forEach(k => { if (k !== 'out' && !keep.has(k)) b.delete(k); }); // ทิ้งของเพลงอื่น ไม่ให้กินหน่วยความจำ
  }
  /** ต้อง prepare() ก่อน */
  function engine(c, tr) {
    const b = bank(c), { wet, lim } = b.get('out'), out = c.createGain(), dry = c.createGain(), wg = c.createGain(), live = new Set(), run = (o, t, end) => { live.add(o); o.onended = () => live.delete(o); o.start(t); if (end) o.stop(end); };
    wg.gain.value = tr.v ? tr.g === 'cafe' ? .2 : tr.g === 'key' ? .38 : .28 : tr.ac ? .3 : .55; dry.gain.value = tr.lv || 1; dry.connect(out); out.connect(lim); out.connect(wg); wg.connect(wet);
    const stop = () => { live.forEach(o => { try { o.stop(); } catch (_) { /* หยุดไปแล้ว */ } }); live.clear(); out.disconnect(); wg.disconnect(); };
    if (tr.noise) {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b.get('noise' + tr.id); s.loop = true; s.loopStart = .25; f.type = 'lowpass'; f.frequency.value = { rain: 3200, fire: 5200, lofi: 4200 }[tr.id] || 900; g.gain.value = tr.noise;
      if (tr.id === 'sea') { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = .085; og.gain.value = tr.noise * .75; o.connect(og); og.connect(g.gain); run(o); }
      s.connect(f); f.connect(g); g.connect(out); run(s);
    }
    const note = (m, t, v, dur) => { [[1, 1], [2, .28], [3, .08]].forEach(([h, a]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz(m) * h; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur / h); o.connect(g); g.connect(dry); run(o, t, t + dur / h + .05); }); };
    const pad = (m, t, v, len) => { [-4, 4].forEach(ct => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = ct; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .4); g.gain.linearRampToValueAtTime(0, t + len * 1.35); o.connect(g); g.connect(dry); run(o, t, t + len * 1.4); }); };
    if (tr.v) return band();
    if (tr.ac) return acoustic();
    let n = 0, at = c.currentTime + .15, mel = 2;
    const fill = until => { while (at < until) { const ch = tr.ch[n % 4], step = tr.bar / 8;
      ch.forEach((m, i) => { pad(m, at, tr.pad * (i ? .5 : .8), tr.bar); if (tr.id === 'piano') note(m, at + i * step * .5, .09, 4.5); });
      for (let i = 1; i < 8; i++) if (Math.random() < tr.den) { mel = Math.max(0, Math.min(tr.sc.length - 1, mel + Math.floor(Math.random() * 3) - 1)); note(tr.sc[mel], at + i * step + Math.random() * .04, .06 + Math.random() * .045, 3.4); }
      at += tr.bar; n++; } };
    return { out, fill, stop };
    /* วงเล็ก: ทำนองแรก ทำนองสอง พักให้คลอเล่นเอง แล้วกลับมาทำนองแรก */
    function band() {
      const [cv, lv, bv = cv] = tr.v, B = tr.beat, G = { steel: 1.25, nylon: 1.25, piano: 1.05, ep: .62, box: .55, bass: 1.15 }, buses = [];
      const chain = (v, pan) => { const i = c.createGain(), p = c.createStereoPanner(); i.gain.value = G[v]; p.pan.value = pan; let e = i; (VOICE[v] ? VOICE[v].body : v === 'piano' ? [[300, 1.5, .8], [2600, -4, .7]] : []).forEach(([f, g, q]) => { const b = c.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.gain.value = g; b.Q.value = q; e.connect(b); e = b; }); e.connect(p); p.connect(dry); buses.push(i); return i; };
      const comp = chain(cv, -.2), lead = chain(lv, .18), low = chain(bv, 0), kit = c.createGain(); kit.gain.value = .3; kit.connect(dry);
      const hit = (k, to, t, vol, dur, bright = 1) => { const s = c.createBufferSource(), g = c.createGain(), at = Math.max(c.currentTime, t + Math.random() * .012); s.buffer = b.get(k); g.gain.setValueAtTime(vol * (.9 + Math.random() * .2), at); let e = s; if (bright < 1) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + 9000 * bright; s.connect(f); e = f; } e.connect(g); g.connect(to); if (dur) g.gain.setTargetAtTime(0, at + dur, .13); run(s, at, dur ? at + dur + .9 : undefined); };
      const sw = x => tr.swing && x % 1 === .5 ? x + tr.swing : x; let n = 0, at = c.currentTime + .15;
      return { out, stop, fill(until) { while (at < until) { const k = n % 8, ch = tr.ch[k], part = Math.floor(n / 8) % 4, len = tr.beats * B;
        tr.pick.forEach(([x, i, a]) => { const t = at + sw(x) * B; if (i < 0) ch.slice(1).forEach((m, j) => hit(cv + m, comp, t + j * .009, a * .2, 1.5 * B + .25, .25 + a * .5)); else hit((i ? cv : bv) + ch[i], i ? comp : low, t, a * .27, (i ? 2 : bv === 'bass' ? 1.1 : tr.beats * .9) * B, .3 + a * .6); });
        if (tr.pad) ch.slice(1).forEach(m => pad(m, at, tr.pad * .5, len));
        const mel = part === 1 ? tr.mel2 : part === 2 ? [] : tr.mel; (mel[k] || []).forEach(([x, d, m]) => hit(lv + m, lead, at + sw(x) * B, .25 + Math.random() * .05, d * B * 1.15, .8));
        /* กลองเข้าหลังสองห้องแรก ให้เพลงค่อยๆ เริ่ม */
        if (tr.drum && n > 1) tr.drum.forEach(([x, d, a]) => hit(d, kit, at + sw(x) * B, a, 0));
        at += len; n++; } } };
    }
    /* A = เล่นคลอพร้อมทำนอง B = เล่นคลออย่างเดียวให้พักหู  น้ำหนักและจังหวะคลาดเล็กน้อยเหมือนคนเล่น */
    function acoustic() {
      const v = VOICE[tr.ac], bus = c.createGain(), amp = c.createGain(); amp.gain.value = tr.ac === 'uke' ? 2.2 : 1.6; let end = bus; v.body.forEach(([f, g, q]) => { const b = c.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.gain.value = g; b.Q.value = q; end.connect(b); end = b; }); end.connect(amp); amp.connect(dry);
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
  /* จำเพลง ความดัง และวิธีเล่นไว้ในเครื่อง  mode: all = เล่นต่อกัน · mix = สุ่ม · one = วนเพลงเดียว */
  const KEY = 'bellibus-music', MODES = [['all', 'เล่นต่อกัน'], ['mix', 'สุ่ม'], ['one', 'วนเพลงนี้']], LONG = 170; let was = {}; try { was = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { /* อ่านค่าที่จำไว้ไม่ได้ ใช้ค่าเริ่มต้น */ }
  let c, e, timer, on = false, busy = false, turn = 0, i = Math.max(0, TR.findIndex(t => t.id === was.id)), vol = was.vol >= 0 && was.vol <= 1 ? was.vol : .6, mode = MODES.some(m => m[0] === was.mode) ? was.mode : 'all', past = [], cb = () => {};
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ id: TR[i].id, vol, mode })); } catch (_) { /* จำไม่ได้ แต่ฟังได้ */ } };
  /* กดแล้วเปลี่ยนสถานะทันที ส่วนเสียงตามมาเมื่อ Worker ทำเสร็จ กดเพลงอื่นระหว่างรอได้ ใช้การกดครั้งล่าสุด */
  async function play(fade = .5) {
    const me = ++turn, tr = TR[i]; on = true; busy = true; keep(); cb();
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (_) { /* เบราว์เซอร์เก่าไม่มีให้ตั้ง */ }
    c ||= new (window.AudioContext || window.webkitAudioContext)(); c.resume(); stopEngine(fade); // ต้องเรียกในจังหวะที่ผู้ใช้กด
    let tidy; try { tidy = await prepare(c, tr); } catch (x) { console.error(x); if (me === turn) { on = busy = false; cb(); } return; }
    if (me !== turn) return; tidy();
    const eng = e = engine(c, tr), end = c.currentTime + LONG; e.out.gain.setValueAtTime(0, c.currentTime); e.out.gain.linearRampToValueAtTime(vol, c.currentTime + 1.2);
    e.fill(c.currentTime + 2.5); clearInterval(timer); timer = setInterval(() => { if (mode !== 'one' && c.currentTime > end) step(1, 3); else eng.fill(c.currentTime + 6); }, 1000); busy = false; cb();
  }
  function stopEngine(s) { clearInterval(timer); if (!e) return; const x = e, o = x.out, t = c.currentTime; e = null; o.gain.cancelScheduledValues(t); o.gain.setValueAtTime(o.gain.value, t); o.gain.linearRampToValueAtTime(0, t + s); setTimeout(x.stop, s * 1000 + 100); }
  function pause() { turn++; stopEngine(.6); on = busy = false; setTimeout(() => { if (!on) c.suspend(); }, 800); cb(); }
  /* ถอยหลังในโหมดสุ่ม = กลับไปเพลงที่เพิ่งฟัง */
  function step(d, fade) {
    if (mode === 'mix' && d < 0 && past.length) i = past.pop();
    else { past.push(i); past = past.slice(-30); if (mode === 'mix') { const seen = new Set(past.slice(-Math.floor(TR.length / 2))), a = TR.map((_, k) => k).filter(k => !seen.has(k)); i = a[Math.random() * a.length | 0]; } else i = (i + d + TR.length) % TR.length; }
    if (on) play(fade); else { keep(); cb(); }
  }
  return { TR, GROUPS, MODES, prepare, engine, toggle: () => on ? pause() : play(), next: () => step(1), prev: () => step(-1), vol: v => { vol = v; keep(); if (e) { e.out.gain.cancelScheduledValues(c.currentTime); e.out.gain.setTargetAtTime(v, c.currentTime, .08); } },
    get mode() { return mode; }, set mode(m) { mode = m; keep(); cb(); }, get on() { return on; }, get busy() { return busy; }, pick: k => { past.push(i); i = Math.max(0, TR.findIndex(t => t.id === k)); play(); }, get id() { return TR[i].id; }, get name() { return TR[i].n; }, get v() { return vol; }, set onchange(f) { cb = f; } };
})();
