// หน้ารวมบทเรียน: บัตรคำบทละใบ จัดตามหัวข้อ ภาพย่อคือฉากสุดท้ายของบท (วาดจากข้อมูลเดียวกับหน้าบทเรียน)
import { LESSONS } from "./lessons.js";
import { rowSvg } from "./scene-rows.js";

const host = document.querySelector("#shelf");
const topics = [...new Set(LESSONS.map((l) => l.topic))];
for (const t of topics) {
  const sec = document.createElement("section");
  sec.className = "topic-group";
  const h = document.createElement("h2"); h.textContent = t; sec.append(h);
  const list = document.createElement("div"); list.className = "cards"; sec.append(list);
  for (const L of LESSONS.filter((l) => l.topic === t)) {
    const a = document.createElement("a");
    a.className = "card"; a.href = `lesson/?id=${encodeURIComponent(L.id)}`; a.dataset.id = L.id;
    const thumb = document.createElement("div"); thumb.className = "thumb"; thumb.setAttribute("aria-hidden", "true");
    for (const r of L.rows) {
      const line = document.createElement("div"); line.className = "t-row on";
      const w = document.createElement("span"); w.className = "t-word"; w.lang = "en"; w.textContent = r.word;
      line.append(w, rowSvg(r, L.object)); thumb.append(line);
    }
    const title = document.createElement("span"); title.className = "c-title"; title.textContent = L.title;
    const by = document.createElement("span"); by.className = "c-by"; by.textContent = `จากคลิปของ ${L.source.teacher}`;
    a.append(thumb, title, by);
    list.append(a);
  }
  host.append(sec);
}
document.querySelector("#count").textContent = String(LESSONS.length);
