# LearnKit หมวดคณิต ผ่านเบราว์เซอร์จริง (เจ้าของเว็บสั่ง 19/12/2026: เฉลยต้องกดถึงจะเห็น แสดงแค่คำตอบ ไม่มีวิธีทำ)
#   ① เปิดหน้ามาไม่เห็นเฉลยสักข้อ  ② กดแล้วเห็นเฉลยที่ตรงข้อมูล กดซ้ำซ่อน ทั้งเมาส์และคีย์บอร์ด (Enter Space) aria-expanded ตาม
#   ③ จำนวนข้อบนหน้าเท่าต้นฉบับ ลำดับตามหมวด  ④ สูตรวาดเป็น MathML ครบ รูปโหลดได้  ⑤ ไม่มีจุดกลางหรือขีดยาว
#   ⑥ CSP ไม่ปฏิเสธ ไม่มี error ทุกคำขอโดเมนเดียว  ⑦ มือถือ 390px ไม่เลื่อนข้าง ทั้งสองธีม  ⑧ การ์ดหน้าแรกพามาหน้านี้ ตัวเลขตรงข้อมูล
# ใช้: ../.venv/bin/python tests/browser_math.py            (เซิร์ฟเวอร์ในเครื่อง)
#      ORIGIN=https://patcharasitp.github.io tests/browser_math.py   (เว็บจริง /learnkit/)
#      --selftest  ตัวตรวจ ① ③ ⑤ ต้องจับของผิดที่ใส่เข้าไปเองได้
import sys, os, re, traceback
sys.dont_write_bytecode = True  # import browser_site ไม่ทิ้ง __pycache__ ในรีโป
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(__file__))
from browser_site import serve, VISIBLE_TEXT  # ใช้เซิร์ฟเวอร์และตัวอ่านข้อความบนจอชุดเดียวกับเทสทั้งเว็บ

SELFTEST = "--selftest" in sys.argv
P, F = 0, []


def ck(name, ok, detail=""):
    global P
    if ok: P += 1
    else: F.append(name + (f"\n      {detail}" if detail else ""))
    print(f"  {'✅' if ok else '❌'} {name}" + ("" if ok or not detail else f"\n      {detail}"))
    return ok


STATE = """() => [...document.querySelectorAll('.q')].map((q) => { const b = q.querySelector('.reveal'), a = document.getElementById(b.getAttribute('aria-controls'));
  return { o: +q.dataset.o, exp: b.getAttribute('aria-expanded'), hidden: a.hidden, visible: a.checkVisibility(), text: a.textContent }; })"""


def hidden_problems(state):
    """ข้อที่เฉลยโผล่ตอนยังไม่กด (ว่าง = ผ่าน)"""
    return [s["o"] for s in state if not s["hidden"] or s["visible"] or s["exp"] != "false"]


def stray_sep(texts):
    return [t for t in texts if re.search("[·—]", t)]


def main():
    base, srv = serve()
    url = base + "math/"
    print(f"▶ {url}")
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={"width": 1200, "height": 900})
        ctx.add_init_script("document.addEventListener('securitypolicyviolation', (e) => { (window.__csp = window.__csp || []).push(e.violatedDirective + ' ' + e.blockedURI) })")
        pg = ctx.new_page(); errs, reqs = [], []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("request", lambda r: reqs.append(r.url))
        pg.goto(url); pg.wait_for_selector(".q .reveal")
        data = pg.evaluate("async () => { const m = await import('../src/math-exam.js'); return { Q: m.QUESTIONS, G: m.GROUPS, S: m.SOURCE, L: m.LETTERS } }")
        byo = {q["o"]: q for q in data["Q"]}

        if SELFTEST:
            print("\n━━ selftest ━━")
            pg.evaluate("() => { document.querySelector('.answer').hidden = false }")
            ck("① จับเฉลยที่โผล่ตอนเปิดหน้า", hidden_problems(pg.evaluate(STATE)) != [])
            pg.reload(); pg.wait_for_selector(".q .reveal")
            pg.evaluate("() => document.querySelector('.q').remove()")
            ck("③ จับจำนวนข้อที่ขาด", pg.locator(".q").count() != data["S"]["total"])
            pg.evaluate("() => { const s = document.createElement('span'); s.textContent = 'ร้อยละ · กำไร'; document.body.append(s) }")
            ck("⑤ จับจุดกลางในข้อความ", stray_sep(pg.evaluate(VISIBLE_TEXT)) != [])
            b.close(); return finish()

        print("\n━━ ① เปิดหน้ามา ━━")
        st = pg.evaluate(STATE)
        ck(f"เฉลยซ่อนทุกข้อ ({len(st)} ข้อ) ปุ่ม aria-expanded=false", not hidden_problems(st), str(hidden_problems(st)[:8]))
        shown = [t for t in pg.evaluate(VISIBLE_TEXT) if t.startswith("เฉลย")]
        ck("ไม่มีคำว่า เฉลย โผล่บนจอสักที่ (มีแค่ปุ่ม ดูเฉลย)", not shown, str(shown[:3]))

        print("\n━━ ③ จำนวนและลำดับ ━━")
        ck(f"มี {len(st)} ข้อบนหน้า เท่าต้นฉบับ {data['S']['total']}", len(st) == data["S"]["total"] == len(data["Q"]))
        ck("ลำดับข้อบนหน้าตรงลำดับหมวดในข้อมูล", [s["o"] for s in st] == [o for g in data["G"] for o in g["items"]])
        ck("เลขข้อใหม่ต่อเนื่อง 1 ถึง 60", pg.eval_on_selector_all(".q-no", "e => e.map(x => x.textContent)") == [f"ข้อ {i}" for i in range(1, len(st) + 1)])
        ck(f"หัวข้อหมวดครบ {len(data['G'])} หมวด", pg.locator(".m-group h2").count() == len(data["G"]) and pg.locator("#toc li").count() == len(data["G"]))
        ck("ตัวนับบนหน้าตรงข้อมูล", pg.inner_text("#count") == str(len(data["Q"])) and pg.inner_text("#groups") == str(len(data["G"])))

        print("\n━━ ② กดดูเฉลย ━━")
        btns = pg.locator(".q .reveal")
        for i in range(btns.count()): btns.nth(i).click()
        st = pg.evaluate(STATE)
        def expect(q):
            return f"เฉลย {q['answer']}. " if q["answer"] else "เฉลย ไม่มีตัวเลือกที่ถูก"
        wrong = [s["o"] for s in st if not (s["visible"] and s["exp"] == "true" and s["text"].startswith(expect(byo[s["o"]])))]
        ck("คลิกแล้วเห็นเฉลยทุกข้อ ตัวอักษรตรงข้อมูล aria-expanded=true", not wrong, str([(o, next(s['text'] for s in st if s['o'] == o)) for o in wrong[:4]]))
        long = [s["o"] for s in st if len(re.sub(r"\s+", " ", s["text"])) > 140]
        ck("เฉลยสั้น แค่คำตอบ ไม่มีวิธีทำ (ไม่เกิน 140 ตัวอักษร)", not long, str(long))
        ck("ปุ่มเปลี่ยนเป็น ซ่อนเฉลย", set(pg.eval_on_selector_all(".reveal", "e => e.map(x => x.textContent)")) == {"ซ่อนเฉลย"})
        btns.nth(0).click()
        s0 = pg.evaluate(STATE)[0]
        ck("กดซ้ำแล้วซ่อนกลับ", s0["hidden"] and not s0["visible"] and s0["exp"] == "false")
        pg.reload(); pg.wait_for_selector(".q .reveal")
        pg.focus(".q:nth-child(1) .reveal"); pg.keyboard.press("Enter")
        k1 = pg.evaluate(STATE)[0]
        pg.keyboard.press("Space")
        k2 = pg.evaluate(STATE)[0]
        ck("คีย์บอร์ด Enter เปิด Space ปิด", k1["visible"] and k1["exp"] == "true" and k2["hidden"] and k2["exp"] == "false")
        pg.keyboard.press("Tab"); pg.keyboard.press("Enter")
        ck("Tab ไปปุ่มข้อถัดไปแล้ว Enter เปิดข้อนั้นข้อเดียว", [s["visible"] for s in pg.evaluate(STATE)[:3]] == [False, True, False])

        print("\n━━ ④ สูตรและรูป ━━")
        for i in range(btns.count()):
            if btns.nth(i).get_attribute("aria-expanded") == "false": btns.nth(i).click()
        m = pg.evaluate("() => ({ all: document.querySelectorAll('.m').length, math: document.querySelectorAll('.m > math').length, raw: [...document.querySelectorAll('.m-raw')].map(e => e.textContent) })")
        ck(f"สูตรวาดเป็น MathML ครบ {m['math']} จาก {m['all']} จุด", m["all"] > 100 and m["all"] == m["math"] and not m["raw"], str(m["raw"][:3]))
        fonts = pg.evaluate("async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family) }")
        ck("ฟอนต์คณิต Noto Sans Math ของเว็บเองโหลดได้ (วงเล็บและปีกกายืดตามสูตรทุกเครื่อง)", "NotoSans Math" in fonts, str(fonts))
        imgs = pg.evaluate("async () => { const im = [...document.querySelectorAll('.fig img')]; im.forEach(i => i.loading = 'eager'); await Promise.all(im.map(i => i.decode().catch(() => 0))); return im.map(i => [i.getAttribute('src'), i.naturalWidth, i.alt]) }")
        ck(f"รูปจากต้นฉบับ {len(imgs)} รูปโหลดได้ มีคำบรรยาย", len(imgs) == 6 and all(w > 0 and a for _, w, a in imgs), str(imgs))
        n_code = sum(1 for q in data["Q"] for s in q["stem"] if isinstance(s, dict) and s.get("code"))
        ck(f"โค้ด Java {n_code} ชิ้นแสดงเป็นบล็อกโค้ดครบ", n_code == 8 and pg.locator("pre.code:not(.out)").count() == n_code)

        print("\n━━ ⑤ ⑥ กติกาตระกูล ━━")
        texts = pg.evaluate(VISIBLE_TEXT)
        ck("เปิดเฉลยทุกข้อแล้ว ไม่มีจุดกลางหรือขีดยาวบนหน้า", not stray_sep(texts), str(stray_sep(texts)[:3]))
        ck("ไม่มี error และ CSP ไม่ปฏิเสธอะไร", not errs and not pg.evaluate("() => window.__csp || []"), f"{errs[:2]} {pg.evaluate('() => window.__csp || []')[:2]}")
        origin = re.match(r"https?://[^/]+", base).group(0)
        ck("ทุกคำขออยู่ในโดเมนเดียว ไลบรารีสูตรไม่มาจาก CDN", all(u.startswith(origin) for u in reqs), str([u for u in reqs if not u.startswith(origin)][:3]))

        print("\n━━ ⑧ หน้าแรก ━━")
        pg.goto(base); pg.wait_for_selector(".exam-card")
        by = pg.inner_text(".exam-card .c-by")
        ck("การ์ดคณิตบนหน้าแรก ตัวเลขข้อและหมวดตรงข้อมูล", by.startswith(f"{len(data['Q'])} ข้อ {len(data['G'])} หมวด"), by)
        pg.click(".exam-card"); pg.wait_for_selector(".q")
        ck("กดการ์ดแล้วมาหน้าข้อสอบ", pg.url.rstrip("/").endswith("/math"))

        print("\n━━ ⑦ มือถือและธีม ━━")
        for scheme in ("light", "dark"):
            c2 = b.new_context(viewport={"width": 390, "height": 844}, color_scheme=scheme); p2 = c2.new_page()
            p2.goto(url); p2.wait_for_selector(".q .reveal")
            for el in p2.query_selector_all(".reveal"): el.click()
            ck(f"[{scheme}] มือถือ 390px เปิดเฉลยหมดแล้วไม่เลื่อนข้าง", p2.evaluate("document.documentElement.scrollWidth") <= 390, str(p2.evaluate("document.documentElement.scrollWidth")))
            small = p2.evaluate("() => [...document.querySelectorAll('.line, .c-t, .answer, .q-no')].map((e) => parseFloat(getComputedStyle(e).fontSize)).filter((x) => x < 14)")
            ck(f"[{scheme}] ตัวหนังสือโจทย์บนมือถือไม่เล็กกว่า 14px", not small, str(small[:5]))
            c2.close()
        b.close()
    if srv: srv.shutdown()
    return finish()


def finish():
    print("\n" + "━" * 60 + f"\nผ่าน {P} ข้อ, ตก {len(F)} ข้อ")
    for i, x in enumerate(F, 1): print(f"  {i}. {x}")
    print("✅ ตัวตรวจจับของผิดได้" if SELFTEST and not F else "✅ หมวดคณิตผ่าน" if not F else "")
    return 1 if F else 0


if __name__ == "__main__":
    try: sys.exit(main())
    except Exception: traceback.print_exc(); sys.exit(1)
