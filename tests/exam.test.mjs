/* กล่องข้อสอบแยกปี TPAT1 TGAT2: ข้อมูล src/tpat1-exam.js src/tgat2-exam.js
 * จำนวนข้อครบตามชีต , ทุกข้อมีเฉลยที่ชี้ตัวเลือกจริง ไม่มีช่องวิธีทำ , หมวดครอบทุกข้อครั้งเดียว , ข้อที่ใช้ข้อมูลร่วมอยู่ติดกัน , สูตรวาดได้ , รูปครบตรงขนาด ไม่มีรูปเกิน , ไม่มีจุดกลางหรือขีดยาว
 * รัน: node tests/exam.test.mjs   (--selftest = ข้อมูลผิดโดยตั้งใจต้องแดงทุกแบบ) */
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), load = (f) => import(pathToFileURL(join(ROOT, "src", f)).href);
const { SIZES } = await load("exam-figs.js");
const SETS = { tpat1: await load("tpat1-exam.js"), tgat2: await load("tgat2-exam.js") };
const ctx = {}; vm.createContext(ctx);
vm.runInContext(readFileSync(join(ROOT, "assets/vendor/temml/temml.min.js"), "utf8") + ";globalThis.temml=temml;", ctx);
const texOk = (t) => { try { ctx.temml.renderToString(t, { throwOnError: true }); return true; } catch { return false; } };
const pngSize = (p) => { const b = readFileSync(p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
// จำนวนข้อในชีตต้นฉบับ นับจากหน้า PDF (P = แบบฝึกที่ไม่มีเลขข้อ)
const EXPECT = { tpat1: { dek67: { L1: 12, L2: 8, L3: 15 }, dek68: { L1: 5 } }, tgat2: { dek67: { L1: 17, L2: 9, P: 2 }, dek68: { L1: 10, L2: 8, L3: 9 } } };
const KEYS = ["id", "from", "ctx", "stem", "parts", "choices", "answer", "extra"];

export function problems(key, { YEARS, CONTEXTS }, sizes) {
  const out = [], used = new Set(), str = (v) => typeof v === "string" && v.trim() !== "";
  const walk = (v, at) => {
    if (typeof v === "string") {
      for (const [, t] of v.matchAll(/\\\((.+?)\\\)/gs)) if (!texOk(t)) out.push(`${at}: สูตรวาดไม่ได้ ${t}`);
      if ((v.match(/\\\(/g) || []).length !== (v.match(/\\\)/g) || []).length) out.push(`${at}: วงเล็บสูตรไม่ครบคู่`);
      if (/[·—]/.test(v)) out.push(`${at}: มีจุดกลางหรือขีดยาว`);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, at));
    else if (v && typeof v === "object") {
      if (v.fig) { used.add(v.fig); if (!sizes[v.fig]) out.push(`${at}: ไม่รู้จักรูป ${v.fig}`); }
      if (v.table) v.table.rows.forEach((r) => { if (r.length !== v.table.head.length) out.push(`${at}: ตารางแถว ${r[0]} มี ${r.length} ช่อง หัวมี ${v.table.head.length}`); });
      if (v.ol && (v.marks ? v.marks.length !== v.ol.length : v.ol.length > 5)) out.push(`${at}: ป้ายหัวข้อไม่เท่าจำนวน`);
      Object.values(v).forEach((x) => walk(x, at));
    }
  };
  walk(Object.values(CONTEXTS), "ข้อมูลร่วม");
  if (YEARS.map((y) => y.id).join() !== "dek67,dek68") out.push("ต้องมี dek67 กับ dek68");
  for (const y of YEARS) {
    const cnt = {}; y.questions.forEach((q) => { const s = q.id.split("-")[0]; cnt[s] = (cnt[s] ?? 0) + 1; });
    if (JSON.stringify(Object.entries(cnt).sort()) !== JSON.stringify(Object.entries(EXPECT[key][y.id] ?? {}).sort())) out.push(`${y.id}: จำนวนข้อ ${JSON.stringify(cnt)} ไม่เท่าชีต`);
    const ids = y.questions.map((q) => q.id), items = y.groups.flatMap((g) => g.items);
    if (new Set(ids).size !== ids.length) out.push(`${y.id}: เลขข้อซ้ำ`);
    if (items.length !== ids.length || new Set(items).size !== items.length || !ids.every((i) => items.includes(i))) out.push(`${y.id}: หมวดต้องครอบทุกข้อ ข้อละครั้งเดียว`);
    for (const g of y.groups) {
      const run = g.items.map((i) => y.questions.find((q) => q.id === i)?.ctx).filter((c, i, a) => c && c !== a[i - 1]);
      if (new Set(run).size !== run.length) out.push(`${y.id} ${g.title}: ข้อที่ใช้ข้อมูลร่วมกันต้องอยู่ติดกัน`);
    }
    for (const c of new Set(y.questions.map((q) => q.ctx).filter(Boolean))) if (y.groups.filter((g) => g.items.some((i) => y.questions.find((q) => q.id === i)?.ctx === c)).length > 1) out.push(`${y.id}: ข้อมูลร่วม ${c} อยู่คนละหมวด`);
    for (const q of y.questions) {
      const at = `${y.id} ${q.id}`, extra = Object.keys(q).filter((k) => !KEYS.includes(k));
      if (extra.length) out.push(`${at}: มีช่องนอกกติกา ${extra.join()} (แค่เฉลย ไม่มีวิธีทำ)`);
      if (!Array.isArray(q.stem) || !q.stem.length) out.push(`${at}: ไม่มีโจทย์`);
      if (q.ctx && !CONTEXTS[q.ctx]) out.push(`${at}: ไม่รู้จักข้อมูลร่วม ${q.ctx}`);
      if (q.choices) { if (![4, 5].includes(q.choices.length)) out.push(`${at}: ตัวเลือก ${q.choices.length} ข้อ`); if (!Number.isInteger(q.answer) || !q.choices[q.answer - 1]) out.push(`${at}: เฉลย ${q.answer} ไม่ใช่เลขตัวเลือก`); }
      else if (q.parts) { if (!Array.isArray(q.answer) || q.answer.length !== q.parts.length || !q.answer.every(str)) out.push(`${at}: เฉลยไม่ครบทุกข้อย่อย`); }
      else if (!(str(q.answer) || (Array.isArray(q.answer) && q.answer.length && q.answer.every(str)))) out.push(`${at}: ไม่มีเฉลย`);
      for (const [, id] of JSON.stringify(q.stem).matchAll(/\{\{(.+?)\}\}/g)) if (!ids.includes(id)) out.push(`${at}: อ้างข้อ ${id} ที่ไม่มี`);
      for (const s of q.stem) if (s.fig && !str(s.alt)) out.push(`${at}: รูป ${s.fig} ไม่มีคำบรรยาย`);
      walk(q, at);
    }
    y.groups.forEach((g) => walk(g.title, y.id));
  }
  for (const [k, [w, h]] of Object.entries(sizes)) {
    const p = join(ROOT, "assets", key, `${k}.png`);
    if (!existsSync(p)) { out.push(`รูป ${k}: ไม่มีไฟล์`); continue; }
    const [a, b] = pngSize(p); if (a !== w || b !== h) out.push(`รูป ${k}: ขนาด ${w}x${h} ไม่ตรงไฟล์ ${a}x${b}`);
    if (!used.has(k)) out.push(`รูป ${k}: ไม่มีข้อไหนใช้`);
  }
  for (const f of readdirSync(join(ROOT, "assets", key))) if (!sizes[f.replace(".png", "")]) out.push(`ไฟล์ ${f} ไม่อยู่ในรายการรูป`);
  return out;
}

let pass = 0; const fail = [];
const ck = (ok, msg, d = "") => { if (ok) { pass++; console.log("  ✅ " + msg); } else { fail.push(msg); console.log("  ❌ " + msg + (d ? "\n      " + d : "")); } };
const clone = (k) => structuredClone({ YEARS: SETS[k].YEARS, CONTEXTS: SETS[k].CONTEXTS, S: SIZES[k] });
if (process.argv.includes("--selftest")) {
  const q = (D, id, y = 0) => D.YEARS[y].questions.find((v) => v.id === id);
  const bad = {
    "ข้อหายไปหนึ่งข้อ": (D) => { D.YEARS[0].questions.pop(); D.YEARS[0].groups.forEach((g) => { g.items = g.items.filter((i) => i !== "L3-15"); }); },
    "เฉลยเกินตัวเลือก": (D) => { q(D, "L1-5").answer = 6; },
    "ไม่มีเฉลย": (D) => { delete q(D, "L1-2").answer; },
    "เฉลยข้อย่อยไม่ครบ": (D) => { q(D, "L2-1").answer.pop(); },
    "แอบใส่วิธีทำ": (D) => { q(D, "L1-2").how = "เข็มซ้อนกัน"; },
    "หมวดลืมข้อ": (D) => { D.YEARS[1].groups[0].items.pop(); },
    "ข้อใช้ข้อมูลร่วมแยกกัน": (D) => { const i = D.YEARS[0].groups[3].items; i.push(i.splice(i.indexOf("L2-3"), 1)[0]); },
    "สูตรพัง": (D) => { q(D, "L1-7").stem[0] = String.raw`\(\frac{1}{\sqrt{2}\)`; },
    "ตารางช่องขาด": (D) => { q(D, "L3-10").stem.find((s) => s.table).table.rows[2].pop(); },
    "รูปขนาดไม่ตรง": (D) => { D.S["l1-3"] = [1, 1]; },
    "รูปไม่มีใครใช้": (D) => { q(D, "L1-3").stem.splice(1, 1); },
    "อ้างข้อที่ไม่มี": (D) => { q(D, "L1-5").stem[0] = "จากข้อ {{L9-9}}"; },
    "จุดกลาง": (D) => { D.YEARS[0].groups[0].title = "แบบรูป · อนุกรม"; },
    "ขีดยาว": (D) => { q(D, "L1-5").choices[0] = "ก — ข"; },
  };
  for (const [name, mutate] of Object.entries(bad)) { const D = clone("tpat1"); mutate(D); const p = problems("tpat1", D, D.S); ck(p.length > 0, `จับได้: ${name}  (${p[0] || ""})`); }
} else for (const k of Object.keys(SETS)) {
  const D = clone(k), p = problems(k, D, D.S);
  ck(!p.length, `${k} ถูกกติกาทุกข้อ (${D.YEARS.map((y) => `${y.title} ${y.questions.length} ข้อ`).join(" , ")} รูป ${Object.keys(D.S).length})`, p.slice(0, 8).join("\n      "));
}
console.log(`\n${fail.length ? "❌" : "✅"} ผ่าน ${pass} ข้อ, ตก ${fail.length} ข้อ`);
process.exit(fail.length ? 1 : 0);
