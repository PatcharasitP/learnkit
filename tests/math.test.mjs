/* LearnKit หมวดคณิต: ข้อมูลข้อสอบ (src/math-exam.js)
 * ครบ 60 ข้อตามต้นฉบับ , ทุกข้อมี 4 ตัวเลือกกับเฉลย (หรือบอกว่าไม่มีตัวเลือกที่ถูกพร้อมค่าที่ได้) , หมวดครอบทุกข้อครั้งเดียว
 * ไม่มีช่องวิธีทำ (เจ้าของเว็บ: แค่เฉลย ไม่ต้องแสดงวิธีทำ) , ทุกสูตรวาดด้วย temml ได้จริง , ภาพมีจริงขนาดตรง , ไม่มีจุดกลางหรือขีดยาว
 * รัน: node tests/math.test.mjs   (--selftest = ข้อมูลผิดโดยตั้งใจต้องแดงทุกแบบ) */
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXAM = await import(pathToFileURL(join(ROOT, "src/math-exam.js")).href);
const SELFTEST = process.argv.includes("--selftest");

// temml ตัวเดียวกับที่หน้าเว็บใช้ (assets/vendor) โหลดใน sandbox เพื่อลองแปลงทุกสูตร
const ctx = {}; vm.createContext(ctx);
vm.runInContext(readFileSync(join(ROOT, "assets/vendor/temml/temml.min.js"), "utf8") + ";globalThis.temml=temml;", ctx);
const texOk = (tex) => { try { ctx.temml.renderToString(tex, { throwOnError: true }); return true; } catch { return false; } };

const pngSize = (p) => { const b = readFileSync(p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

/** ปัญหาของข้อมูลทั้งชุด (ว่าง = ผ่าน) */
export function problems({ SOURCE, QUESTIONS, GROUPS, FIGS, LETTERS }) {
  const out = [];
  const str = (v) => typeof v === "string" && v.trim() !== "";
  if (QUESTIONS.length !== SOURCE.total) out.push(`จำนวนข้อ ${QUESTIONS.length} ไม่เท่าต้นฉบับ ${SOURCE.total}`);
  const os = QUESTIONS.map((q) => q.o);
  if (new Set(os).size !== os.length) out.push("เลขข้อเดิมซ้ำ");
  for (let i = 1; i <= SOURCE.total; i++) if (!os.includes(i)) out.push(`ไม่มีข้อเดิมที่ ${i}`);
  for (const q of QUESTIONS) {
    const at = `ข้อเดิม ${q.o}`;
    const extra = Object.keys(q).filter((k) => !["o", "page", "stem", "choices", "answer", "none"].includes(k));
    if (extra.length) out.push(`${at}: มีช่องนอกกติกา ${extra.join(",")} (เฉลยแค่คำตอบ ไม่มีวิธีทำ)`);
    if (!Number.isInteger(q.page) || q.page < 1 || q.page > SOURCE.pages) out.push(`${at}: หน้า ${q.page} ไม่อยู่ในต้นฉบับ`);
    if (!Array.isArray(q.stem) || !q.stem.some(str)) out.push(`${at}: ไม่มีโจทย์`);
    for (const s of q.stem || []) {
      if (typeof s === "string") continue;
      if (s.fig && !FIGS[s.fig]) out.push(`${at}: ไม่รู้จักรูป ${s.fig}`);
      if (!s.fig && !str(s.code) && !str(s.out)) out.push(`${at}: ส่วนโจทย์ที่ไม่ใช่ข้อความต้องเป็น fig code หรือ out`);
    }
    if (!Array.isArray(q.choices) || q.choices.length !== 4 || !q.choices.every(str)) out.push(`${at}: ต้องมี 4 ตัวเลือก`);
    if (q.answer === null) { if (!str(q.none)) out.push(`${at}: ไม่มีตัวเลือกที่ถูก ต้องบอกค่าที่ได้ใน none`); }
    else if (!LETTERS.includes(q.answer)) out.push(`${at}: เฉลย ${q.answer} ไม่ใช่ ก ข ค ง`);
    else if (q.none !== undefined) out.push(`${at}: มีทั้งเฉลยและ none`);
    const texts = [...(q.stem || []).filter((s) => typeof s === "string"), ...(q.choices || []), q.none || ""];
    for (const t of texts) for (const [, tex] of t.matchAll(/\\\((.+?)\\\)/gs)) if (!texOk(tex)) out.push(`${at}: สูตรวาดไม่ได้ ${tex}`);
    for (const t of texts) if ((t.match(/\\\(/g) || []).length !== (t.match(/\\\)/g) || []).length) out.push(`${at}: วงเล็บสูตร \\( \\) ไม่ครบคู่`);
  }
  const items = GROUPS.flatMap((g) => g.items);
  if (items.length !== QUESTIONS.length || new Set(items).size !== items.length || !os.every((o) => items.includes(o))) out.push("หมวดต้องครอบทุกข้อ ข้อละครั้งเดียว");
  if (GROUPS.some((g) => !str(g.title) || !/^[a-z]+$/.test(g.id) || !g.items.length)) out.push("หมวดต้องมีชื่อ รหัสตัวเล็ก และมีข้อ");
  for (const [k, f] of Object.entries(FIGS)) {
    const p = join(ROOT, "assets/math", f.src);
    if (!existsSync(p)) { out.push(`รูป ${k}: ไม่มีไฟล์`); continue; }
    const [w, h] = pngSize(p);
    if (w !== f.w || h !== f.h) out.push(`รูป ${k}: ขนาดในข้อมูล ${f.w}x${f.h} ไม่ตรงไฟล์ ${w}x${h}`);
    if (!str(f.alt)) out.push(`รูป ${k}: ไม่มีคำบรรยาย`);
  }
  if (/[·—]/.test(JSON.stringify({ QUESTIONS, GROUPS, FIGS }))) out.push("มีจุดกลางหรือขีดยาว (กติกาข้อความบนหน้าจอ)");
  return out;
}

let pass = 0; const fail = [];
const ck = (ok, msg, d = "") => { if (ok) { pass++; console.log("  ✅ " + msg); } else { fail.push(msg); console.log("  ❌ " + msg + (d ? "\n      " + d : "")); } };
const clone = () => structuredClone({ SOURCE: EXAM.SOURCE, QUESTIONS: EXAM.QUESTIONS, GROUPS: EXAM.GROUPS, FIGS: EXAM.FIGS, LETTERS: EXAM.LETTERS });

if (SELFTEST) {
  const bad = {
    "ข้อหายไปหนึ่งข้อ": (D) => { D.QUESTIONS.pop(); },
    "เลขข้อเดิมซ้ำ": (D) => { D.QUESTIONS[1].o = 1; },
    "เฉลยไม่ใช่ ก ข ค ง": (D) => { D.QUESTIONS[0].answer = "จ"; },
    "ไม่มีตัวเลือกที่ถูกแต่ไม่บอกค่า": (D) => { D.QUESTIONS[0].answer = null; },
    "แอบใส่วิธีทำ": (D) => { D.QUESTIONS[0].how = "ดิฟด้วยกฎลูกโซ่"; },
    "ตัวเลือกไม่ครบ 4": (D) => { D.QUESTIONS[2].choices.pop(); },
    "สูตรพัง": (D) => { D.QUESTIONS[0].stem[0] = String.raw`จงหา \(\frac{1}{\sqrt{2-x}\)`; },
    "หมวดลืมข้อ": (D) => { D.GROUPS[0].items.pop(); },
    "รูปขนาดไม่ตรงไฟล์": (D) => { D.FIGS.lp.w = 10; },
    "จุดกลาง": (D) => { D.GROUPS[0].title = "ร้อยละ · กำไร"; },
    "ขีดยาว": (D) => { D.QUESTIONS[3].choices[0] = "40 — 60"; },
  };
  for (const [name, mutate] of Object.entries(bad)) { const D = clone(); mutate(D); const p = problems(D); ck(p.length > 0, `จับได้: ${name}  (${p[0] || ""})`, p.join(" | ")); }
} else {
  const D = clone(), p = problems(D);
  ck(D.QUESTIONS.length === 60, `มี ${D.QUESTIONS.length} ข้อ เท่าต้นฉบับ 60 ข้อ`);
  ck(!p.length, "ข้อมูลข้อสอบถูกกติกาทุกข้อ (ครบ เฉลย หมวด สูตร รูป ตัวคั่น)", p.join(" | "));
  const none = D.QUESTIONS.filter((q) => q.answer === null).map((q) => q.o);
  console.log(`     ข้อเดิมที่ไม่มีตัวเลือกถูก: ${none.join(", ")}`);
}
console.log(`\n${fail.length ? "❌" : "✅"} ผ่าน ${pass} ข้อ, ตก ${fail.length} ข้อ`);
process.exit(fail.length ? 1 : 0);
