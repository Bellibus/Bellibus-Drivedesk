# ตัวเช็กไฟล์ใหม่

`worker.mjs` ไฟล์เดียว วางใน Cloudflare Workers (แผนฟรีพอ) ตั้งค่า 4 อย่าง

- KV namespace ผูกชื่อ `KV`
- Secret ชื่อ `GOOGLE_CLIENT_SECRET` ค่าจาก OAuth client เดียวกับ `config.js` ห้ามใส่ใน repository นี้
- Secret ชื่อ `OWNER_EMAIL` อีเมลบัญชี Google ของเจ้าของแอป บัญชีอื่นเชื่อมไม่ได้ ห้ามใส่ใน repository นี้เช่นกัน
- Cron trigger `*/5 * * * *`

จากนั้นใส่ที่อยู่ `https://….workers.dev` ใน `config.js` (`push`) และใน `connect-src` ของ `index.html`

เซิร์ฟเวอร์ถือสิทธิ์ `drive.metadata.readonly` เท่านั้น รับคำขอจากหน้าแอปที่เดียว และยืนยันเจ้าของด้วยการแลก code กับ Google แล้วเทียบบัญชีกับ `OWNER_EMAIL`
ข้อความเข้ารหัสถึงเครื่องปลายทาง Apple และ Google อ่านไม่ได้ ชื่อไฟล์ไม่ถูกเก็บและไม่ลง log

เทสต์: `node test/test_push.mjs` และ `PUSH=1 node test/test_ui.js`
