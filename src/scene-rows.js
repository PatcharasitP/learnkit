// ─────────────────────────────────────────────────────────────────────────────
// ฉากแบบ "แถวของ + ปากกาวงหรือขีด" (บทที่ 1 All Most Some None Both)
// แต่ละแถว = คำ , คำไทย , แอปเปิ้ล , ตัวนับ วาดเป็น HTML + SVG ต่อแถว ตัวหนังสือจึงไม่ย่อตามภาพบนมือถือ
// ‼️ แอปเปิ้ลสร้างเป็น path ทีละลูก ไม่ใช้ <use>: CSS ของหน้าเข้าไปแต่งของข้างใน <use> ไม่ได้ (ต้นแบบออกมาดำ)
//    และ CSP ไม่ให้ใช้ style="" จึงส่งสีผ่านตัวแปรไม่ได้ ต้องเป็น element ที่ CSS จับด้วย class ได้ตรง ๆ
// ‼️ วงกับขีดใช้ pathLength=1 + stroke-dashoffset วาดตัวเองตอนแถวได้ class on (transition ใน CSS)
// ─────────────────────────────────────────────────────────────────────────────
const NS = "http://www.w3.org/2000/svg";
const el = (tag, attrs = {}, parent = null, text = null) => {
  const e = tag.includes(":") || ["svg", "path", "g"].includes(tag) ? document.createElementNS(NS, tag) : document.createElement(tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  if (parent) parent.append(e);
  return e;
};
const GAP = 60, R = 22, PADX = 46, H = 84;   // PADX เผื่อปลายวงที่เลยซ้ายแบบปากกาจริง (34 แล้วปลายวงโดนตัดขอบ เห็นจากภาพ v1)
const BODY = "M0 -12c-6-6-20-4-20 11 0 14 10 25 20 21 10 4 20-7 20-21 0-15-14-17-20-11z";
const STEM = "M0 -12c0-5 1-8 3-10", LEAF = "M3 -18c6-6 13-5 14-3-4 5-9 6-14 3z";

/** ภาพแอปเปิ้ลหนึ่งแถว (SVG) กว้างตามจำนวนลูก ความสูงคงที่ ใช้ทั้งหน้าบทเรียนและภาพย่อบนหน้ารวม */
export function rowSvg(row) {
  const W = PADX * 2 + (row.total - 1) * GAP;
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "apples", role: "img", "aria-label": `${row.word} ${row.count}` });
  for (let k = 0; k < row.total; k++) {
    const g = el("g", { class: "apple" + (row.pick.includes(k) ? " in" : ""), transform: `translate(${PADX + k * GAP} ${H / 2 + 4})` }, svg);
    el("path", { class: "a-body", d: BODY }, g); el("path", { class: "a-stem", d: STEM }, g); el("path", { class: "a-leaf", d: LEAF }, g);
  }
  if (row.mark === "ring" && row.pick.length) {
    const a = PADX + row.pick[0] * GAP - R - 12, b = PADX + row.pick[row.pick.length - 1] * GAP + R + 12, cy = H / 2 + 4, ry = 30;
    /* วงรีวาดมือ เริ่มซ้ายบน วนเกินจุดเริ่มนิดหน่อยเหมือนปากกาจริง */
    el("path", { class: "mark", pathLength: 1, d: `M${a + 8} ${cy - ry + 6} C${a + 30} ${cy - ry - 4}, ${b - 10} ${cy - ry - 6}, ${b} ${cy - 4} S${a + 40} ${cy + ry + 8}, ${a} ${cy + 2} S${a + 14} ${cy - ry + 2}, ${a + 26} ${cy - ry - 1}` }, svg);
  }
  if (row.mark === "strike") {
    el("path", { class: "mark strike", pathLength: 1, d: `M${PADX - R - 8} ${H / 2 + 16} L${PADX + (row.total - 1) * GAP + R + 8} ${H / 2 - 8}` }, svg);
  }
  return svg;
}

/** วาดทั้งฉากลงใน host คืน setStep(n): แถว 0..n ปรากฏ แถว n เป็นแถวปัจจุบัน (n = -1 ยังไม่มีแถวไหน) */
export function drawRows(host, lesson) {
  host.replaceChildren();
  const rows = lesson.rows.map((row, i) => {
    const li = el("li", { class: "row", "data-i": i }, host);
    const lab = el("div", { class: "label" }, li);
    el("span", { class: "word", lang: "en" }, lab, row.word);
    el("span", { class: "th" }, lab, row.th);
    li.append(rowSvg(row));
    el("span", { class: "count added" }, li, row.count);
    return li;
  });
  return (n) => rows.forEach((li, i) => { li.classList.toggle("on", i <= n); li.classList.toggle("now", i === n); });
}
