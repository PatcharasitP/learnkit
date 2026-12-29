// หน้ากล่องข้อสอบที่แยกปี (tpat1/ tgat2/) เจ้าของเว็บสั่ง 29/12/2026: กล่องเดียว ข้างในแยก DEK67 DEK68 เฉลยแค่คำตอบ ไม่มีวิธีทำ
// <main data-exam="tpat1"> บอกว่าใช้ข้อมูลชุดไหน , ปีที่เปิดอยู่จำใน # ของลิงก์ (#dek68) ส่งต่อหรือรีเฟรชแล้วเปิดปีเดิม
import { SIZES } from "./exam-figs.js";
import { el, rich, picture, revealFoot, groupSection } from "./exam-parts.js";

const main = document.querySelector("main[data-exam]"), key = main.dataset.exam;
const DATA = { tpat1: () => import("./tpat1-exam.js"), tgat2: () => import("./tgat2-exam.js") };
const { YEARS, CONTEXTS } = await DATA[key]();
const THAI = ["ก.", "ข.", "ค.", "ง.", "จ."];
/** รูปโจทย์ที่กว้าง (กราฟ แถวภาพ) บนมือถือเลื่อนดูในกรอบได้ ตัวเลขในรูปไม่หดจนอ่านไม่ออก */
function pic(name, alt, choice) {
  const [w, h] = SIZES[key][name], f = picture(`../assets/${key}/${name}.png`, alt, w, h);
  if (!choice && w >= 700 && w / h >= 1.3) { f.classList.add("wide"); f.tabIndex = 0; }
  return f;
}
const markList = (cls, marks, items) => { const u = el("ul", cls); items.forEach((t, i) => { const li = el("li"); li.append(el("span", "c-l", marks[i]), rich(el("span", "c-t"), t)); u.append(li); }); return u; };

/** กรอบเลื่อนข้างได้ของตารางและแถวตัวเลข กว้างกว่าจอเลื่อนในกรอบ หน้าไม่เลื่อน */
function scrollBox(child, label) { const b = el("div", "t-box"); b.tabIndex = 0; b.setAttribute("role", "group"); b.setAttribute("aria-label", label); b.append(child); return b; }

function table({ head, rows, dense }) {
  const t = el("table", dense ? "ex-table dense" : "ex-table"), hr = el("tr"), body = el("tbody"), th = el("thead");
  head.forEach((h) => { const c = el("th", null, h); c.scope = "col"; hr.append(c); }); th.append(hr);
  const label = head[0] !== "สดมภ์ ก.";   // คอลัมน์แรกเป็นชื่อแถว ยกเว้นตารางเทียบสดมภ์
  rows.forEach((r) => { const tr = el("tr"); r.forEach((v, i) => { const c = rich(el(i || !label ? "td" : "th"), v); if (!i && label) c.scope = "row"; else if (/^[\d,.%]+( ก\.| มก\.)?$/.test(v)) c.className = "num"; tr.append(c); }); body.append(tr); });
  t.append(th, body); return scrollBox(t, "ตาราง");
}

function stemPart(s, noOf) {
  if (typeof s === "string") return rich(el("p", "line"), s.replace(/\{\{(.+?)\}\}/g, (_, id) => noOf.get(id)));
  if (s.fig) return pic(s.fig, s.alt);
  if (s.seq) { const row = el("ol", "seq"); s.seq.forEach((v) => row.append(rich(el("li", v === "?" ? "ask" : null), v))); return scrollBox(row, "ลำดับ"); }
  if (s.table) return table(s.table);
  if (s.ol) return markList("marks", s.marks ?? THAI, s.ol);
  const u = el("ul", "bul"); s.ul.forEach((t) => u.append(rich(el("li"), t))); return u;
}

function answerNode(q) {
  const box = el("span", "a-body");
  if (Array.isArray(q.answer)) { const u = el("ul", "a-list"); q.answer.forEach((a, i) => { const li = el("li"); if (q.parts) li.append(el("span", "c-l", `${i + 1})`)); li.append(rich(el("span"), a)); u.append(li); }); box.append(u); }
  else if (q.choices) { const c = q.choices[q.answer - 1]; rich(box, c.fig ? `ตัวเลือก ${q.answer}` : `${q.answer}. ${c}`); }
  else rich(box, q.answer);
  if (q.extra) box.append(el("span", "a-extra", q.extra));
  return box;
}

function question(q, n, year, noOf) {
  const item = el("li", "q"); item.id = `${year}-q${n}`; item.dataset.id = q.id;
  const [set, o] = q.id.split("-"), no = el("p", "q-no", `ข้อ ${n}`);
  no.append(el("span", "q-src", set === "P" ? "ชุด L1 แบบฝึก" : `ชุด ${set} ข้อ ${o}`)); if (q.from) no.append(el("span", "q-src", q.from));
  const body = el("div", "q-body"); q.stem.forEach((s) => body.append(stemPart(s, noOf)));
  if (q.parts) { const ol = el("ol", "parts"); q.parts.forEach((p, i) => { const li = el("li"), d = el("div"); p.forEach((s) => d.append(stemPart(s, noOf))); li.append(el("span", "c-l", `${i + 1})`), d); ol.append(li); }); body.append(ol); }
  item.append(no, body);
  let right = null;
  if (q.choices) {
    const pics = !!q.choices[0].fig, short = !pics && q.choices.every((c) => c.length <= 18 && !/\s-\s/.test(c));
    const ch = el("ol", pics ? "choices pics" : short ? "choices short" : "choices long");
    q.choices.forEach((c, i) => { const li = el("li"); li.append(el("span", "c-l", `${i + 1}.`), pics ? pic(c.fig, `ตัวเลือก ${i + 1}`, true) : rich(el("span", "c-t"), c)); ch.append(li); if (i + 1 === q.answer) right = li; });
    item.append(ch);
  }
  item.append(revealFoot(`${year}-a${n}`, answerNode(q), (open) => right?.classList.toggle("right", open)));
  return item;
}

const host = document.querySelector("#exam"), tabs = document.querySelector("#years"), panels = new Map();
for (const y of YEARS) {
  const panel = el("div", "year"); panel.id = y.id; panel.setAttribute("role", "tabpanel"); panel.setAttribute("aria-labelledby", `tab-${y.id}`);
  const nav = el("nav", "toc"), toc = el("ol"); nav.setAttribute("aria-label", `หมวด ${y.title}`); nav.append(toc); panel.append(nav);
  const byId = new Map(y.questions.map((q) => [q.id, q])), order = y.groups.flatMap((g) => g.items), noOf = new Map(order.map((id, i) => [id, i + 1]));
  y.groups.forEach((g, gi) => {
    const sec = groupSection(`${y.id}-${g.id}`, gi + 1, g.title, g.items.length, toc);
    const list = el("ol", "qs"); let ctx = null;
    g.items.forEach((id, i) => {
      const q = byId.get(id);
      if (q.ctx && q.ctx !== ctx) {   // ข้อมูลที่หลายข้อใช้ร่วมกัน วางครั้งเดียวก่อนข้อแรก
        const same = g.items.slice(i).filter((k) => byId.get(k).ctx === q.ctx).map((k) => noOf.get(k));
        const box = el("li", "ctx"); box.append(el("p", "ctx-h", `ใช้ข้อมูลต่อไปนี้ตอบคำถามข้อ ${same[0]} ถึง ${same.at(-1)}`));
        CONTEXTS[q.ctx].stem.forEach((s) => box.append(stemPart(s, noOf))); list.append(box);
      }
      ctx = q.ctx ?? null; list.append(question(q, noOf.get(id), y.id, noOf));
    });
    sec.append(list); panel.append(sec);
  });
  const tab = el("button", "year-tab", y.title); tab.type = "button"; tab.id = `tab-${y.id}`; tab.setAttribute("role", "tab"); tab.setAttribute("aria-controls", y.id);
  tab.append(el("span", "g-count", `${order.length} ข้อ`));
  tab.addEventListener("click", () => { show(y.id); history.replaceState(null, "", `#${y.id}`); });
  tabs.append(tab); host.append(panel); panels.set(y.id, { tab, panel });
}

function show(id) { for (const [k, { tab, panel }] of panels) { const on = k === id; tab.setAttribute("aria-selected", String(on)); tab.tabIndex = on ? 0 : -1; panel.hidden = !on; } }
/** # ชี้ปี หมวด หรือข้อ เปิดปีนั้นแล้วเลื่อนไปที่จุดนั้น */
function fromHash() {
  const h = decodeURIComponent(location.hash.slice(1)), y = YEARS.find((v) => h === v.id || h.startsWith(`${v.id}-`) || h.startsWith(`g-${v.id}-`));
  show(y?.id ?? YEARS[0].id); if (y && h !== y.id) document.getElementById(h)?.scrollIntoView();
}
tabs.addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!step) return;
  const ks = [...panels.keys()], i = ks.findIndex((k) => panels.get(k).tab === document.activeElement), t = panels.get(ks[(i + step + ks.length) % ks.length]).tab;
  t.click(); t.focus(); e.preventDefault();
});
addEventListener("hashchange", fromHash);
fromHash();
