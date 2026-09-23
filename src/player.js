// ตัวเล่นทีละจังหวะ: ก่อนหน้า , ต่อไป , เล่นเอง , จุดบอกความคืบหน้า (กดข้ามไปคำนั้นได้) , ปุ่มลูกศรบนคีย์บอร์ด
// ‼️ เครื่องที่ตั้งไม่ให้มีภาพเคลื่อนไหว เริ่มที่ครบทุกแถวทันที (ภาพนิ่งที่ครบ)
export function createPlayer({ count, labels, onStep, ui }) {
  let at = -1, timer = 0;
  const { prev, next, play, dots, status } = ui;
  const dotBtns = labels.map((lab, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "dot"; b.setAttribute("aria-label", lab);
    b.addEventListener("click", () => { stop(); go(i); });
    dots.append(b);
    return b;
  });
  function go(n) {
    at = Math.max(-1, Math.min(count - 1, n));
    onStep(at);
    dotBtns.forEach((b, i) => { b.classList.toggle("done", i <= at); b.setAttribute("aria-current", i === at ? "step" : "false"); });
    prev.disabled = at < 0; next.disabled = at >= count - 1;
    status.textContent = `${Math.max(at + 1, 0)} / ${count}`;
  }
  function stop() { clearInterval(timer); timer = 0; play.textContent = "เล่นเอง"; play.setAttribute("aria-pressed", "false"); }
  prev.addEventListener("click", () => { stop(); go(at - 1); });
  next.addEventListener("click", () => { stop(); go(at + 1); });
  play.addEventListener("click", () => {
    if (timer) return stop();
    if (at >= count - 1) go(-1);
    play.textContent = "หยุด"; play.setAttribute("aria-pressed", "true");
    go(at + 1);
    timer = setInterval(() => { if (at >= count - 1) return stop(); go(at + 1); }, 1700);
  });
  addEventListener("keydown", (e) => {
    if (e.target.closest && e.target.closest("input, textarea")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); next.click(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); prev.click(); }
  });
  go(matchMedia("(prefers-reduced-motion: reduce)").matches ? count - 1 : -1);
  return { go, get at() { return at; } };
}
