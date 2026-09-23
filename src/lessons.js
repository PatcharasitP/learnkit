// ─────────────────────────────────────────────────────────────────────────────
// บทเรียนทั้งหมดของ LearnKit เป็นข้อมูลล้วน บทใหม่ = เพิ่มข้อมูลหนึ่งก้อน ไม่ต้องเขียนโค้ด
//
// ‼️ กติกาเนื้อหา (พี่ปอนด์สั่ง 23/09/2026 "ไม่อยากให้เราแต่งเติมอะไรลงไป เอาตามในคลิปเลย")
//    ทุกข้อความต้องมาจากคลิป ยกเว้นสองช่องที่พี่ปอนด์อนุญาตให้เพิ่ม: count (ตัวนับ) กับ example (ประโยคตัวอย่างคำละ 1 ประโยค)
//    ของที่ดัดแปลงจากคลิปต้องอยู่ใน changes ทุกข้อ พร้อมค่าในคลิป
//    ต้นทางและหลักฐานของทุกบท: .claude/research/learnkit/clip-<id>/ (ไม่ขึ้นเว็บ)
// tests/lessons.test.mjs ตรวจโครงข้อมูล , tests/browser_lesson.py ตรวจว่าหน้าไม่มีข้อความที่ไม่มีที่มา
// ─────────────────────────────────────────────────────────────────────────────

export const LESSONS = [
  {
    id: "all-most-some",
    topic: "ภาษาอังกฤษ",
    title: "All, Most, Some, None, Both ต่างกันยังไง?",
    source: { teacher: "ครูเคลเลน Kru Kellen", url: "https://www.facebook.com/reel/982254531530153" },
    scene: "rows",
    object: "apple",
    rows: [
      { word: "All", th: "ทั้งหมด", total: 5, pick: [0, 1, 2, 3, 4], mark: "ring", count: "5 จาก 5", example: "I ate all the apples." },
      { word: "Most", th: "ส่วนใหญ่", total: 5, pick: [0, 1, 2, 3], mark: "ring", count: "4 จาก 5", example: "I ate most of the apples." },
      { word: "Some", th: "บางส่วน", total: 5, pick: [0, 1, 2], mark: "ring", count: "3 จาก 5", example: "I ate some of the apples." },
      { word: "None", th: "ไม่มีเลย", total: 5, pick: [], mark: "strike", count: "0 จาก 5", example: "I ate none of the apples." },
      { word: "Both", th: "ทั้งสอง", total: 2, pick: [0, 1], mark: "ring", count: "2 จาก 2", example: "I ate both apples." },
    ],
    added: ["count", "example"],
    changes: [
      { what: "แอปเปิ้ลต่อแถว", clip: "4 ลูก (Both 2 ลูก)", ours: "5 ลูก (Both 2 ลูก)" },
      { what: "Some", clip: "วง 2 จาก 4", ours: "วง 3 จาก 5 ไม่ให้ซ้ำกับ Both ที่วง 2" },
      { what: "None", clip: "กากบาททั้งแถว", ours: "ขีดเส้นเดียวทั้งแถว" },
    ],
  },
  {
    id: "everybody-somebody",
    topic: "ภาษาอังกฤษ",
    title: "Everybody, Somebody, Anybody, Nobody ต่างกันยังไง?",
    source: { teacher: "ครูเคลเลน Kru Kellen", url: "https://www.facebook.com/reel/1001042602927744" },
    scene: "rows",
    object: "person",
    rows: [
      { word: "Everybody", th: "ทุกคน", total: 4, pick: [0, 1, 2, 3], mark: "ring", count: "4 จาก 4", example: "Everybody is here." },
      { word: "Somebody", th: "ใครบางคน", total: 4, pick: [1], mark: "ring", count: "1 จาก 4", example: "Somebody is here." },
      /* Anybody ไม่มีตัวนับ ความหมายไม่ใช่จำนวน (ฟ้าเสนอ พี่ปอนด์เคาะ 23/09/2026) */
      { word: "Anybody", th: "ใครก็ได้", total: 4, pick: [0, 1, 2, 3], mark: "rings", example: "Anybody can come." },
      { word: "Nobody", th: "ไม่มีใครเลย", total: 4, pick: [], mark: "strike", count: "0 จาก 4", example: "Nobody is here." },
    ],
    added: ["count", "example"],
    changes: [
      { what: "Nobody", clip: "กากบาททั้งแถว", ours: "ขีดเส้นเดียวทั้งแถว แบบเดียวกับบทที่ 1" },
      { what: "สีปากกา", clip: "แดง", ours: "ฟ้า สีของเว็บ" },
    ],
  },
];

export const findLesson = (id) => LESSONS.find((l) => l.id === id) || null;
