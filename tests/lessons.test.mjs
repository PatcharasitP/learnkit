/* LearnKit: โครงข้อมูลบทเรียน (src/lessons.js) ตามกติกาเนื้อหาในแผน
 * ช่องที่เพิ่มจากคลิปได้มีแค่ count กับ example , ของที่ดัดแปลงต้องมีใน changes , ตัวนับต้องตรงกับภาพ , ประโยคต้องมีคำของแถว
 * รัน: node tests/lessons.test.mjs   (--selftest = ข้อมูลผิดโดยตั้งใจต้องแดงทุกแบบ) */
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const { LESSONS } = await import(pathToFileURL(join(ROOT, "src/lessons.js")).href);
const SELFTEST = process.argv.includes("--selftest");

/** ปัญหาของบทหนึ่งบท (ว่าง = ผ่าน) */
export function problems(L) {
  const out = [];
  const str = (v) => typeof v === "string" && v.trim() !== "";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(L.id || "")) out.push(`id ต้องเป็นตัวเล็กกับขีด (${L.id})`);
  for (const k of ["topic", "title"]) if (!str(L[k])) out.push(`ไม่มี ${k}`);
  if (!L.source || !str(L.source.teacher) || !/^https:\/\//.test(L.source.url || "")) out.push("ต้นทางต้องมีชื่อครูและลิงก์ https");
  if (L.scene !== "rows") out.push(`ไม่รู้จักฉาก ${L.scene}`);
  if (!["apple", "person"].includes(L.object)) out.push(`ไม่รู้จักของในฉาก ${L.object}`);
  if (!Array.isArray(L.rows) || !L.rows.length) out.push("ไม่มีแถว");
  for (const [i, r] of (L.rows || []).entries()) {
    const at = `แถว ${i + 1} ${r.word}`;
    if (!str(r.word) || !str(r.th)) out.push(`${at}: ต้องมีคำกับคำไทย`);
    if (!Number.isInteger(r.total) || r.total < 1 || r.total > 8) out.push(`${at}: จำนวนของ 1 ถึง 8`);
    if (!Array.isArray(r.pick) || r.pick.some((k, j) => !Number.isInteger(k) || k < 0 || k >= r.total || (j && k <= r.pick[j - 1]))) out.push(`${at}: ลูกที่วงต้องเรียงและอยู่ในแถว`);
    if (!["ring", "rings", "strike"].includes(r.mark)) out.push(`${at}: เครื่องหมายต้องเป็น ring rings หรือ strike`);
    if (r.mark === "strike" && r.pick.length) out.push(`${at}: ขีดทั้งแถวต้องไม่มีลูกที่วง`);
    if (r.mark !== "strike" && !r.pick.length) out.push(`${at}: วงต้องมีอย่างน้อยหนึ่งตัว`);
    /* ตัวนับไม่ใส่ได้ (Anybody ความหมายไม่ใช่จำนวน) แต่ถ้าใส่ต้องตรงกับภาพ */
    if (r.count !== undefined && r.count !== `${r.pick.length} จาก ${r.total}`) out.push(`${at}: ตัวนับ "${r.count}" ไม่ตรงกับภาพ (${r.pick.length} จาก ${r.total})`);
    if (r.count === undefined && r.mark !== "rings") out.push(`${at}: ไม่มีตัวนับ (ไม่ใส่ได้เฉพาะแถวที่วงทีละตัว)`);
    if (!str(r.example) || !r.example.toLowerCase().includes(r.word.toLowerCase())) out.push(`${at}: ประโยคตัวอย่างต้องมีคำ ${r.word}`);
    const extra = Object.keys(r).filter((k) => !["word", "th", "total", "pick", "mark", "count", "example"].includes(k));
    if (extra.length) out.push(`${at}: ช่องที่ไม่มีในกติกา ${extra.join(",")} (เพิ่มเนื้อหาได้แค่ count กับ example)`);
  }
  if (JSON.stringify(L.added) !== JSON.stringify(["count", "example"])) out.push("added ต้องเป็น count กับ example เท่านั้น (ที่พี่ปอนด์อนุญาต)");
  if (!Array.isArray(L.changes) || L.changes.some((c) => !str(c.what) || !str(c.clip) || !str(c.ours))) out.push("ทุกการดัดแปลงต้องมี what clip ours");
  const text = JSON.stringify(L);
  if (/[·—]/.test(text)) out.push("มีจุดกลางหรือขีดยาว (กติกาข้อความบนหน้าจอ)");
  return out;
}

let pass = 0; const fail = [];
const ck = (ok, msg, d = "") => { if (ok) { pass++; console.log("  ✅ " + msg); } else { fail.push(msg); console.log("  ❌ " + msg + (d ? "\n      " + d : "")); } };

if (SELFTEST) {
  const base = LESSONS[0];
  const bad = {
    "ตัวนับไม่ตรงภาพ": (L) => { L.rows[1].count = "3 จาก 5"; },
    "ประโยคไม่มีคำ": (L) => { L.rows[0].example = "I ate the apples."; },
    "แอบเพิ่มช่อง": (L) => { L.rows[0].note = "คำอธิบายที่ฟ้าเติมเอง"; },
    "ขีดแต่มีวง": (L) => { L.rows[3].pick = [0]; },
    "ลูกที่วงเกินแถว": (L) => { L.rows[4].pick = [0, 2]; },
    "เพิ่มชนิดเนื้อหา": (L) => { L.added = ["count", "example", "tip"]; },
    "จุดกลาง": (L) => { L.title = "All · Most"; },
    "ไม่มีลิงก์ต้นทาง": (L) => { L.source.url = ""; },
  };
  for (const [name, mutate] of Object.entries(bad)) {
    const L = structuredClone(base); mutate(L);
    ck(problems(L).length > 0, `จับได้: ${name}`, problems(L).join(" | "));
  }
} else {
  const ids = LESSONS.map((l) => l.id);
  ck(LESSONS.length >= 1, `มีบทเรียน ${LESSONS.length} บท`);
  ck(new Set(ids).size === ids.length, "รหัสบทไม่ซ้ำ");
  for (const L of LESSONS) { const p = problems(L); ck(!p.length, `[${L.id}] ข้อมูลถูกกติกา`, p.join(" | ")); }
}
console.log(`\n${fail.length ? "❌" : "✅"} ผ่าน ${pass} ข้อ, ตก ${fail.length} ข้อ`);
process.exit(fail.length ? 1 : 0);
