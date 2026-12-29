# LearnKit ทั้งเว็บผ่านเบราว์เซอร์จริง (แผน .claude/plans/2026-09-23-learnkit-plan.html หัวข้อเทส)
#   ① ตรงต้นทาง: ทุกข้อความที่หน้าแสดง ต้องมาจากข้อมูลบท (ของคลิป + ส่วนที่พี่ปอนด์อนุญาต) หรือเป็นป้ายปุ่มของเว็บ
#   ② ภาพตรงข้อมูล: นับแอปเปิ้ลที่ถูกวง ขีด และจำนวนลูก จาก SVG ที่วาดจริงทุกแถว
#   ③ ตัวเล่น  ④ หน้ารวม  ⑤ จอและธีม  ⑥ กติกาตระกูล (จุดกลาง CSP โดเมนเดียว)  ⑦ งบความเร็ว
# ใช้: ../.venv/bin/python tests/browser_site.py            (เซิร์ฟเวอร์ในเครื่อง)
#      ORIGIN=https://patcharasitp.github.io tests/browser_site.py   (เว็บจริง /learnkit/)
#      --selftest  ตัวตรวจ ① ② ⑥ ต้องจับของผิดที่ใส่เข้าไปเองได้
import sys, os, re, gzip, json, pathlib, functools, threading, http.server, socketserver, traceback
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
SELFTEST = "--selftest" in sys.argv
P, F = 0, []
# ป้ายของเว็บเอง (ไม่ใช่เนื้อหาบทเรียน) ทุกตัวต้องอยู่ในรายการนี้ ข้อความใหม่บนหน้า = ต้องมาเพิ่มที่นี่อย่างรู้ตัว
CHROME = {"LearnKit", "สมุดจดบทเรียน", "เห็นภาพ", "จดจากคลิปสอนสั้น ๆ ที่ชอบ ภาพเล่าเรื่อง ตัวหนังสือน้อย เนื้อหาตามคลิป ไว้เปิดทบทวนเมื่อไรก็ได้",
          "บท", "จากคลิปของ", "ดูคลิปต้นฉบับ", "ก่อนหน้า", "ต่อไป", "เล่นเอง", "หยุด", "ประโยคตัวอย่าง",
          "ภาพวาดใหม่ทั้งหมด เนื้อหาเป็นของครูเจ้าของคลิป", "บทเรียนทั้งหมด",
          "ภาพวาดใหม่ทั้งหมด เนื้อหาเป็นของครูเจ้าของคลิปแต่ละบท", "File", "Flow", "Learn", "Kit",
          "ไม่พบบทเรียนนี้", "กลับไปหน้ารวมบทเรียน",
          # การ์ดหมวดคณิตบนหน้ารวม (19/12/2026) ตัวเลขในการ์ดตรวจกับข้อมูลจริงใน tests/browser_math.py
          "คณิตศาสตร์", "∫ √x lim Σ", "ข้อสอบคณิต Math Exit Exam", "60 ข้อ 13 หมวด กดดูเฉลยทีละข้อ",
          # กล่องข้อสอบเข้ามหาวิทยาลัย (29/12/2026) ตัวเลขตรวจกับข้อมูลจริงใน tests/browser_exam.py
          "ข้อสอบเข้ามหาวิทยาลัย", "ก ∧ ข → ?", "TPAT1 พาร์ตเชาวน์ปัญญา", "DEK67 35 ข้อ, DEK68 5 ข้อ", "5 7 11 19 ?", "TGAT2 การคิดอย่างมีเหตุผล", "DEK67 28 ข้อ, DEK68 27 ข้อ"}


def ck(name, ok, detail=""):
    global P
    if ok: P += 1
    else: F.append(name + (f"\n      {detail}" if detail else ""))
    print(f"  {'✅' if ok else '❌'} {name}" + ("" if ok or not detail else f"\n      {detail}"))
    return ok


def serve():
    if os.environ.get("ORIGIN"): return os.environ["ORIGIN"].rstrip("/") + "/learnkit/", None
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{srv.server_address[1]}/", srv


VISIBLE_TEXT = """() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, t = n.textContent.trim(); const e = n.parentElement;
    if (!t || !e || e.closest('script,style,title') || !e.checkVisibility({ visibilityProperty: true })) continue; out.push(t); }
  return out; }"""


# ข้อความที่เว็บสร้างจากตัวเลขจริง (ลำดับคำ 3 / 5 , จำนวนบท) ไม่ใช่เนื้อหา
GENERATED = re.compile(r"^\d+( / \d+)?$")


def allowed_for(L):
    s = set(CHROME) | {L["title"], L["topic"], L["source"]["teacher"], f"จากคลิปของ {L['source']['teacher']}"}
    for r in L["rows"]:
        s |= {r["word"], r["th"], r.get("count", "")}
        i = r["example"].lower().find(r["word"].lower())
        s |= {r["example"][:i].strip(), r["example"][i:i + len(r["word"])], r["example"][i + len(r["word"]):].strip(), r["example"]}
    return {x for x in s if x}


ROWS = """() => [...document.querySelectorAll('#scene .row')].map((li) => ({
  on: li.classList.contains('on'), total: li.querySelectorAll('.apple').length, picked: li.querySelectorAll('.apple.in').length,
  ring: li.querySelectorAll('.mark:not(.strike)').length, strike: li.querySelectorAll('.mark.strike').length }))"""


def main():
    base, srv = serve()
    print(f"▶ {base}")
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={"width": 1200, "height": 900})
        ctx.add_init_script("document.addEventListener('securitypolicyviolation', (e) => { (window.__csp = window.__csp || []).push(e.violatedDirective + ' ' + e.blockedURI) })")
        pg = ctx.new_page(); errs, reqs = [], []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("request", lambda r: reqs.append(r.url))
        pg.goto(base); pg.wait_for_selector(".card")
        lessons = pg.evaluate("async () => (await import('./src/lessons.js')).LESSONS")

        if SELFTEST:
            print("\n━━ selftest ━━")
            L = lessons[0]
            pg.goto(base + f"lesson/?id={L['id']}"); pg.wait_for_selector("#scene .row")
            pg.evaluate("() => { const p = document.createElement('p'); p.textContent = 'All the apples are red.'; document.querySelector('#scene').after(p); }")
            stray = [t for t in pg.evaluate(VISIBLE_TEXT) if t not in allowed_for(L) and not GENERATED.match(t)]
            ck("① จับข้อความที่ไม่มีที่มา (ประโยคที่ฟ้าเคยเติมเอง)", stray == ["All the apples are red."], str(stray))
            pg.evaluate("() => document.querySelector('#scene .row .apple.in').classList.remove('in')")
            rows = pg.evaluate(ROWS)
            ck("② จับแถวที่ลูกที่วงไม่ตรงข้อมูล", rows[0]["picked"] != len(L["rows"][0]["pick"]))
            pg.evaluate("() => { const s = document.createElement('span'); s.textContent = 'All · Most'; document.body.append(s); }")
            ck("⑥ จับจุดกลางในข้อความ", any("·" in t for t in pg.evaluate(VISIBLE_TEXT)))
            b.close(); return finish()

        print("\n━━ ④ หน้ารวม ━━")
        cards = pg.evaluate("() => [...document.querySelectorAll('.card')].map((a) => ({ id: a.dataset.id, href: a.getAttribute('href'), rows: a.querySelectorAll('.t-row').length, marks: a.querySelectorAll('.mark').length }))")
        ck(f"การ์ดครบ {len(lessons)} ใบ ตามข้อมูล", [c["id"] for c in cards] == [l["id"] for l in lessons], str(cards))
        ck("ภาพย่อมีแถวและเครื่องหมายครบทุกบท", all(c["rows"] == len(l["rows"]) and c["marks"] == sum(len(r["pick"]) if r["mark"] == "rings" else 1 for r in l["rows"]) for c, l in zip(cards, lessons)))
        ck("ตัวเลขจำนวนบทตรงของจริง", pg.inner_text("#count") == str(len(lessons)))
        home_stray = [t for t in pg.evaluate(VISIBLE_TEXT) if t not in set().union(*[allowed_for(l) for l in lessons]) and not GENERATED.match(t)]
        ck("① หน้ารวมไม่มีข้อความที่ไม่มีที่มา", not home_stray, str(home_stray[:5]))

        for L in lessons:
            print(f"\n━━ บท {L['id']} ━━")
            pg.click(f".card[data-id='{L['id']}']"); pg.wait_for_selector("#scene .row")
            ck("กดการ์ดแล้วได้บทนั้น ชื่อบทตรง", pg.inner_text("#title") == L["title"])
            ck("ลิงก์คลิปต้นฉบับกับชื่อครูตรงข้อมูล", pg.get_attribute("#clip", "href") == L["source"]["url"] and pg.inner_text("#teacher") == L["source"]["teacher"])
            n = len(L["rows"])
            ck("③ เปิดมายังไม่มีแถวไหนขึ้น ปุ่มก่อนหน้ากดไม่ได้", not any(r["on"] for r in pg.evaluate(ROWS)) and pg.is_disabled("#prev"))
            says = []
            for i in range(n):
                pg.click("#next"); says.append(pg.inner_text("#say"))
            rows = pg.evaluate(ROWS)
            ck(f"③ กดต่อไป {n} ครั้ง ขึ้นครบทุกแถว ปุ่มต่อไปกดไม่ได้", all(r["on"] for r in rows) and pg.is_disabled("#next"))
            ck("③ ประโยคตัวอย่างเปลี่ยนตามแถวปัจจุบัน", says == [r["example"] for r in L["rows"]], str(says))
            bad = [f"{r['word']}: {g}" for r, g in zip(L["rows"], rows)
                   if g["total"] != r["total"] or g["picked"] != len(r["pick"]) or g["strike"] != (r["mark"] == "strike")
                   or g["ring"] != {"ring": 1, "rings": len(r["pick"]), "strike": 0}[r["mark"]]]
            ck("② ทุกแถว จำนวนลูก ลูกที่วง และแบบเครื่องหมาย ตรงข้อมูล", not bad, " | ".join(bad))
            stray = [t for t in pg.evaluate(VISIBLE_TEXT) if t not in allowed_for(L) and not GENERATED.match(t)]
            ck("① ทุกข้อความบนหน้ามาจากข้อมูลบทหรือป้ายปุ่มของเว็บ", not stray, str(stray[:6]))
            ck("ประโยคตัวอย่างพับไว้ตอนเปิด", not pg.is_visible("#examples"))
            pg.click(".examples summary")
            ck("กางแล้วเห็นประโยคครบทุกคำ ตามลำดับ", pg.eval_on_selector_all("#examples li", "els => els.map(e => e.textContent)") == [r["example"] for r in L["rows"]])
            stray = [t for t in pg.evaluate(VISIBLE_TEXT) if t not in allowed_for(L) and not GENERATED.match(t)]
            ck("① กางประโยคแล้วยังไม่มีข้อความที่ไม่มีที่มา", not stray, str(stray[:6]))
            pg.click("#prev"); ck("③ ก่อนหน้า ถอยหนึ่งแถว", sum(r["on"] for r in pg.evaluate(ROWS)) == n - 1)
            pg.click("#dots .dot >> nth=0"); ck("③ กดจุดแรก เหลือแถวแรกแถวเดียว", sum(r["on"] for r in pg.evaluate(ROWS)) == 1)
            pg.keyboard.press("ArrowRight"); ck("③ ปุ่มลูกศรขวา ไปแถวถัดไป", sum(r["on"] for r in pg.evaluate(ROWS)) == 2)
            pg.click("#play"); pg.wait_for_function(f"() => document.querySelectorAll('#scene .row.on').length === {n}", timeout=20000)
            ck("③ เล่นเองจนครบแล้วหยุดเอง ปุ่มกลับเป็น เล่นเอง", pg.wait_for_function("() => document.querySelector('#play').textContent === 'เล่นเอง'", timeout=5000) is not None)
            pg.goto(base)

        print("\n━━ ⑥ กติกาตระกูล ━━")
        pg.goto(base + "lesson/?id=nope"); pg.wait_for_timeout(400)
        ck("รหัสบทที่ไม่มี บอกว่าไม่พบพร้อมทางกลับ", pg.is_visible("#missing") and not pg.is_visible("#lesson"))
        texts = pg.evaluate(VISIBLE_TEXT)
        pg.goto(base); pg.wait_for_selector(".card"); texts += pg.evaluate(VISIBLE_TEXT)
        ck("ไม่มีจุดกลางหรือขีดยาวบนหน้า", not [t for t in texts if re.search("[·—]", t)])
        ck("ไม่มี error บนหน้า และ CSP ไม่ปฏิเสธอะไร", not errs and not pg.evaluate("() => window.__csp || []"), f"{errs[:2]} {pg.evaluate('() => window.__csp || []')[:2]}")
        origin = re.match(r"https?://[^/]+", base).group(0)
        ck("ทุกคำขออยู่ในโดเมนเดียว ไม่มีฟอนต์หรือสคริปต์จากที่อื่น", all(u.startswith(origin) for u in reqs), str([u for u in reqs if not u.startswith(origin)][:3]))

        print("\n━━ ⑤ จอและธีม ━━")
        for scheme in ("light", "dark"):
            c2 = b.new_context(viewport={"width": 390, "height": 844}, color_scheme=scheme); p2 = c2.new_page()
            for url in (base, base + f"lesson/?id={lessons[0]['id']}"):
                p2.goto(url); p2.wait_for_timeout(500)
                ck(f"[{scheme}] มือถือ 390px ไม่เลื่อนข้าง {url.replace(base, '/') or '/'}", p2.evaluate("document.documentElement.scrollWidth") <= 390)
            small = p2.evaluate("() => [...document.querySelectorAll('.th, .count, .word, .say, .credit')].map((e) => parseFloat(getComputedStyle(e).fontSize)).filter((x) => x < 14)")
            ck(f"[{scheme}] ตัวหนังสือบนมือถือไม่เล็กกว่า 14px", not small, str(small))
            if scheme == "dark":
                bg = p2.evaluate("() => getComputedStyle(document.body).backgroundColor")
                ck("ธีมมืดเป็นกระดานเข้ม (พื้นไม่ใช่สีอ่อน)", sum(map(int, re.findall(r"\d+", bg)[:3])) < 200, bg)
            c2.close()
        c3 = b.new_context(reduced_motion="reduce"); p3 = c3.new_page(); p3.goto(base + f"lesson/?id={lessons[0]['id']}"); p3.wait_for_selector("#scene .row")
        ck("ตั้งไม่ให้มีภาพเคลื่อนไหว = เห็นครบทุกแถวทันที", all(r["on"] for r in p3.evaluate(ROWS)))
        c3.close()

        print("\n━━ ⑦ งบความเร็ว ━━")
        def gz(rel):
            if srv is None: return None
            return len(gzip.compress((ROOT / rel).read_bytes()))
        if srv:
            js = sum(gz(f"src/{f}") for f in ("home.js", "lessons.js", "scene-rows.js"))
            ck(f"หน้าแรก HTML {gz('index.html'):,} ไบต์ หลังบีบ ไม่เกิน 3 KB", gz("index.html") <= 3 * 1024)
            ck(f"CSS {gz('assets/learnkit.css'):,} ไบต์ หลังบีบ ไม่เกิน 6 KB", gz("assets/learnkit.css") <= 6 * 1024)
            ck(f"JavaScript หน้าแรก {js:,} ไบต์ หลังบีบ ไม่เกิน 8 KB", js <= 8 * 1024)
            fonts = sum(p.stat().st_size for p in (ROOT / "assets/fonts").glob("*.woff2"))
            ck(f"ฟอนต์ทั้งหมด {fonts:,} ไบต์ ไม่เกิน 120 KB", fonts <= 120 * 1024)
        c4 = b.new_context(); p4 = c4.new_page(); n4 = []
        p4.on("request", lambda r: n4.append(r.url)); p4.goto(base); p4.wait_for_load_state("networkidle")
        ck(f"เปิดหน้าแรกใช้ {len(n4)} คำขอ ไม่เกิน 12", len(n4) <= 12, "\n      ".join(n4))
        c4.close(); b.close()
    if srv: srv.shutdown()
    return finish()


def finish():
    print("\n" + "━" * 60 + f"\nผ่าน {P} ข้อ, ตก {len(F)} ข้อ")
    for i, x in enumerate(F, 1): print(f"  {i}. {x}")
    print("✅ ตัวตรวจจับของผิดได้" if SELFTEST and not F else "✅ ทั้งเว็บผ่าน" if not F else "")
    return 1 if F else 0


if __name__ == "__main__":
    try: sys.exit(main())
    except Exception: traceback.print_exc(); sys.exit(1)
