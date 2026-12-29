// หน้าข้อสอบคณิต: วาดทุกหมวดทุกข้อจาก math-exam.js , เฉลยซ่อนไว้ (hidden) จนกดปุ่ม ดูเฉลย (button + aria-expanded กดได้ทั้งเมาส์และคีย์บอร์ด)
// สูตรใน \( \) วาดเป็น MathML ด้วย temml (สคริปต์ในเว็บเอง โหลดก่อนไฟล์นี้) ถ้าวาดไม่ได้แสดง TeX เดิมแทน ไม่ทิ้งโจทย์ว่าง
import { QUESTIONS, GROUPS, FIGS, LETTERS } from "./math-exam.js";
import { el, rich, picture, revealFoot, groupSection } from "./exam-parts.js";

const byO = new Map(QUESTIONS.map((q) => [q.o, q]));
function stemPart(s) {
  if (typeof s === "string") {
    const indent = s.startsWith("> ");
    return rich(el("p", indent ? "line in" : "line"), indent ? s.slice(2) : s);
  }
  if (s.fig) {
    const f = FIGS[s.fig];
    return picture(`../assets/math/${f.src}`, f.alt, f.w, f.h);
  }
  const pre = el("pre", s.code ? "code" : "code out", s.code ?? s.out);
  pre.tabIndex = 0;  // เลื่อนข้างด้วยคีย์บอร์ดได้เมื่อโค้ดยาวกว่าจอ
  pre.setAttribute("aria-label", s.code ? "โค้ด" : "ผลลัพธ์");
  return pre;
}

function answerText(q) {
  if (q.answer) return `${q.answer}. ${q.choices[LETTERS.indexOf(q.answer)]}`;
  return `ไม่มีตัวเลือกที่ถูก ${q.none}`;
}

const host = document.querySelector("#exam"), toc = document.querySelector("#toc");
let n = 0;
GROUPS.forEach((g, gi) => {
  const sec = groupSection(g.id, gi + 1, g.title, g.items.length, toc);
  const list = el("ol", "qs"); list.start = n + 1;
  for (const o of g.items) {
    const q = byO.get(o); n++;
    const item = el("li", "q"); item.id = `q${n}`; item.dataset.o = String(o);
    item.append(el("p", "q-no", `ข้อ ${n}`));
    const body = el("div", "q-body"); q.stem.forEach((s) => body.append(stemPart(s))); item.append(body);
    // ตัวเลือกสั้นทุกตัว (ตัวเลข จุด ไม่มีเศษส่วนหรือขึ้นบรรทัด) วางเรียงแถวเดียวได้
    const short = q.choices.every((c) => c.length <= 14 && !/\\d?frac|\\sum|\n/.test(c));
    const ch = el("ol", short ? "choices short" : "choices");
    q.choices.forEach((c, i) => { const cl = el("li"); cl.append(el("span", "c-l", `${LETTERS[i]}.`), rich(el("span", "c-t"), c)); ch.append(cl); });
    item.append(ch);
    item.append(revealFoot(`a${n}`, rich(el("span"), answerText(q))));
    list.append(item);
  }
  sec.append(list); host.append(sec);
});
document.querySelector("#count").textContent = String(n);
document.querySelector("#groups").textContent = String(GROUPS.length);
