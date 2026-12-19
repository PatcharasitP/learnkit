// หน้าข้อสอบคณิต: วาดทุกหมวดทุกข้อจาก math-exam.js , เฉลยซ่อนไว้ (hidden) จนกดปุ่ม ดูเฉลย (button + aria-expanded กดได้ทั้งเมาส์และคีย์บอร์ด)
// สูตรใน \( \) วาดเป็น MathML ด้วย temml (สคริปต์ในเว็บเอง โหลดก่อนไฟล์นี้) ถ้าวาดไม่ได้แสดง TeX เดิมแทน ไม่ทิ้งโจทย์ว่าง
import { QUESTIONS, GROUPS, FIGS, LETTERS } from "./math-exam.js";

const byO = new Map(QUESTIONS.map((q) => [q.o, q]));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/** ข้อความผสมสูตร: ส่วนนอก \( \) เป็นตัวหนังสือธรรมดา ส่วนในเป็น TeX */
function rich(host, s) {
  const parts = s.split(/\\\((.+?)\\\)/s);
  parts.forEach((p, i) => {
    if (!p) return;
    if (i % 2 === 0) { host.append(document.createTextNode(p)); return; }
    const m = el("span", "m");
    try { globalThis.temml.render(p, m, { throwOnError: true }); } catch { m.textContent = p; m.classList.add("m-raw"); }
    host.append(m);
  });
  return host;
}

function stemPart(s) {
  if (typeof s === "string") {
    const indent = s.startsWith("> ");
    return rich(el("p", indent ? "line in" : "line"), indent ? s.slice(2) : s);
  }
  if (s.fig) {
    const f = FIGS[s.fig], fig = el("figure", "fig"), img = el("img");
    Object.assign(img, { src: `../assets/math/${f.src}`, alt: f.alt, width: f.w, height: f.h, decoding: "async" });  // ไม่ lazy: รูปโหลดทีหลังดันหน้าเลื่อน กดสารบัญแล้วไปผิดข้อ (เห็นจากภาพ 19/12)
    fig.append(img); return fig;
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
  const sec = el("section", "m-group"); sec.id = `g-${g.id}`; sec.setAttribute("aria-labelledby", `h-${g.id}`);
  const h = el("h2"); h.id = `h-${g.id}`;
  h.append(el("span", "g-no", String(gi + 1)), document.createTextNode(` ${g.title} `), el("span", "g-count", `${g.items.length} ข้อ`));
  sec.append(h);
  const li = el("li"), a = el("a", null, g.title); a.href = `#g-${g.id}`; li.append(a, el("span", "g-count", ` ${g.items.length}`)); toc.append(li);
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
    const btn = el("button", "btn reveal", "ดูเฉลย"); btn.type = "button";
    const ans = el("p", "answer"); ans.id = `a${n}`; ans.hidden = true;
    ans.append(el("b", null, "เฉลย "), rich(el("span"), answerText(q)));
    btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", ans.id);
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open)); ans.hidden = !open; btn.textContent = open ? "ซ่อนเฉลย" : "ดูเฉลย";
    });
    const foot = el("div", "q-foot"); foot.append(btn, ans); item.append(foot);
    list.append(item);
  }
  sec.append(list); host.append(sec);
});
document.querySelector("#count").textContent = String(n);
document.querySelector("#groups").textContent = String(GROUPS.length);
