// ชิ้นส่วนที่หน้าข้อสอบทุกหน้าใช้ร่วมกัน (math.js และ exam.js)
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/** ข้อความผสมสูตร: ส่วนใน \( \) เป็น TeX วาดเป็น MathML ด้วย temml วาดไม่ได้แสดง TeX เดิม ไม่ทิ้งโจทย์ว่าง , [[คำ]] = ขีดเส้นใต้ตามต้นฉบับ */
export function rich(host, s) {
  s.split(/\\\((.+?)\\\)/s).forEach((p, i) => {
    if (!p) return;
    if (i % 2 === 0) { p.split(/\[\[(.+?)\]\]/).forEach((t, k) => { if (t) host.append(k % 2 ? el("u", null, t) : document.createTextNode(t)); }); return; }
    const m = el("span", "m");
    try { globalThis.temml.render(p, m, { throwOnError: true }); } catch { m.textContent = p; m.classList.add("m-raw"); }
    host.append(m);
  });
  return host;
}

/** รูปในกรอบกระดาษ ไม่ lazy: รูปโหลดทีหลังดันหน้าเลื่อน กดสารบัญแล้วไปผิดข้อ (เห็นจากภาพ 19/12) */
export function picture(src, alt, w, h) {
  const fig = el("figure", "fig"), img = el("img");
  Object.assign(img, { src, alt, width: w, height: h, decoding: "async" });
  fig.append(img); return fig;
}

/** ปุ่ม ดูเฉลย คู่กับกล่องเฉลยที่ซ่อนไว้ (button + aria-expanded กดได้ทั้งเมาส์และคีย์บอร์ด) onToggle(open) เรียกทุกครั้งที่กด */
export function revealFoot(id, content, onToggle) {
  const btn = el("button", "btn reveal", "ดูเฉลย"); btn.type = "button";
  const ans = el("div", "answer"); ans.id = id; ans.hidden = true;
  ans.append(el("b", null, "เฉลย "), content);
  btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", id);
  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open)); ans.hidden = !open; btn.textContent = open ? "ซ่อนเฉลย" : "ดูเฉลย";
    onToggle?.(open);
  });
  const foot = el("div", "q-foot"); foot.append(btn, ans); return foot;
}

/** หัวหมวดพร้อมจำนวนข้อ และลิงก์ในสารบัญ คืน section */
export function groupSection(gid, no, title, count, toc) {
  const sec = el("section", "m-group"); sec.id = `g-${gid}`; sec.setAttribute("aria-labelledby", `h-${gid}`);
  const h = el("h2"); h.id = `h-${gid}`;
  h.append(el("span", "g-no", String(no)), document.createTextNode(` ${title} `), el("span", "g-count", `${count} ข้อ`));
  sec.append(h);
  const li = el("li"), a = el("a", null, title); a.href = `#g-${gid}`; li.append(a, el("span", "g-count", ` ${count}`)); toc.append(li);
  return sec;
}
