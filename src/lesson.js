// หน้าบทเรียน: อ่าน ?id= หาบท วาดฉาก ต่อตัวเล่น ประโยคตัวอย่างของแถวปัจจุบัน เครดิต และประโยคตัวอย่างทุกคำแบบพับเก็บได้
import { findLesson } from "./lessons.js";
import { drawRows } from "./scene-rows.js";
import { createPlayer } from "./player.js";

const $ = (s) => document.querySelector(s);
/** ประโยคตัวอย่าง คำของแถวเป็นตัวเข้ม ที่เหลือเป็นข้อความธรรมดา (ไม่ใช้ innerHTML) */
function sentence({ word, example }) {
  const f = document.createDocumentFragment(), i = example.toLowerCase().indexOf(word.toLowerCase());
  if (i < 0) { f.append(example); return f; }
  const b = document.createElement("b"); b.textContent = example.slice(i, i + word.length);
  f.append(example.slice(0, i), b, example.slice(i + word.length));
  return f;
}
const id = new URLSearchParams(location.search).get("id");
const L = findLesson(id);
if (!L) {
  $("#lesson").hidden = true; $("#missing").hidden = false;
} else {
  document.title = `${L.title} LearnKit`;
  $("#topic").textContent = L.topic;
  $("#title").textContent = L.title;
  $("#teacher").textContent = L.source.teacher;
  $("#clip").href = L.source.url;
  const setStep = drawRows($("#scene"), L);
  const say = $("#say");
  createPlayer({
    count: L.rows.length,
    labels: L.rows.map((r, i) => `คำที่ ${i + 1} ${r.word}`),
    ui: { prev: $("#prev"), next: $("#next"), play: $("#play"), dots: $("#dots"), status: $("#status") },
    onStep(n) {
      setStep(n);
      /* ประโยคตัวอย่างของแถวปัจจุบัน คำของแถวเป็นตัวเข้ม ส่วนที่เหลือเป็นข้อความธรรมดา (ไม่ใช้ innerHTML) */
      say.replaceChildren();
      if (n < 0) { say.hidden = true; return; }
      say.hidden = false;
      say.append(sentence(L.rows[n]));
    },
  });
  const ul = $("#examples");
  for (const r of L.rows) {
    const li = document.createElement("li");
    li.append(sentence(r));
    ul.append(li);
  }
}
