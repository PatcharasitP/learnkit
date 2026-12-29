# กล่องข้อสอบแยกปี TPAT1 TGAT2 ผ่านเบราว์เซอร์จริง (เจ้าของเว็บสั่ง 29/12/2026: กล่องเดียว แยกปี 67 68 แค่เฉลย ไม่มีวิธีทำ)
#   ① หน้ารวมมีกล่องละวิชา ตัวเลขตรงข้อมูล กดแล้วเข้า  ② สลับปีแล้วเห็นเฉพาะปีนั้น ลิงก์ #dek68 เปิดปีถูก ลูกศรบนแป้นสลับได้
#   ③ เปิดมาไม่เห็นเฉลย กดแล้วเห็นตรงข้อมูล ตัวเลือกที่ถูกถูกตีกรอบ กดซ้ำซ่อน  ④ สูตร รูป ครบ
#   ⑤ ไม่มีจุดกลาง ขีดยาว วงเล็บคำสั่งหลุด ไม่มี error CSP โดเมนเดียว  ⑥ จอ 1200 390 320 สองธีม หน้าไม่เลื่อนข้าง
# ใช้: ../.venv/bin/python tests/browser_exam.py [--selftest] , ORIGIN=https://patcharasitp.github.io (เว็บจริง)
import sys, os, re, traceback
sys.dont_write_bytecode = True
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(__file__))
from browser_site import serve, VISIBLE_TEXT
SELFTEST = "--selftest" in sys.argv
P, F = 0, []


def ck(name, ok, detail=""):
    global P
    if ok: P += 1
    else: F.append(name)
    print(f"  {'✅' if ok else '❌'} {name}" + ("" if ok or not detail else f"\n      {detail}"))


STATE = """(y) => [...document.querySelectorAll(`#${y} .q`)].map((q) => { const b = q.querySelector('.reveal'), a = document.getElementById(b.getAttribute('aria-controls')), r = [...q.querySelectorAll('.choices > li')];
  return { id: q.dataset.id, exp: b.getAttribute('aria-expanded'), vis: a.checkVisibility(), text: a.innerText.replace(/\\s+/g, ' ').trim(), right: r.findIndex((x) => x.classList.contains('right')) + 1, rights: r.filter((x) => x.classList.contains('right')).length }; })"""


def leaked(state): return [s["id"] for s in state if s["vis"] or s["exp"] != "false" or s["rights"]]
def stray(texts): return [t for t in texts if re.search(r"[·—]|\[\[|\{\{|\\\(|undefined|\[object", t)]


def wrong(state, qs):
    """ข้อที่เฉลยบนจอไม่ตรงข้อมูล (ข้อความที่มีสูตรเทียบเฉพาะส่วนนอกสูตร)"""
    out = []
    for s in state:
        q = qs[s["id"]]; a = q["answer"]
        want = ([f"ตัวเลือก {a}"] if isinstance(q["choices"][0], dict) else [f"{a}. "]) if q.get("choices") else (a if isinstance(a, list) else [a])
        if q.get("choices") and not isinstance(q["choices"][0], dict): want.append(q["choices"][a - 1])
        bits = [re.sub(r"\s+", " ", b).strip() for w in want + [q.get("extra") or ""] for b in re.split(r"\\\(.+?\\\)|\[\[|\]\]", w)]
        if not s["vis"] or s["exp"] != "true" or not s["text"].startswith("เฉลย") or any(b and b not in s["text"] for b in bits) or (q.get("choices") and (s["right"] != a or s["rights"] != 1)): out.append((s["id"], s["text"][:80]))
    return out


def main():
    base, srv = serve(); print(f"▶ {base}")
    with sync_playwright() as pw:
        b = pw.chromium.launch(); c = b.new_context(viewport={"width": 1200, "height": 900})
        c.add_init_script("document.addEventListener('securitypolicyviolation', (e) => { (window.__csp = window.__csp || []).push(e.violatedDirective + ' ' + e.blockedURI) })")
        pg = c.new_page(); errs, reqs = [], []
        pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("request", lambda r: reqs.append(r.url))
        for key, name in (("tpat1", "TPAT1"), ("tgat2", "TGAT2")):
            print(f"\n━━ {name} ━━")
            pg.goto(base); card = pg.locator(f'a.exam-card[href="{key}/"]')
            ck("① หน้ารวมมีกล่องวิชานี้กล่องเดียว", card.count() == 1 and name in card.inner_text())
            by = card.locator(".c-by").inner_text(); card.click(); pg.wait_for_selector(".q .reveal:visible")
            data = pg.evaluate("async (k) => { const m = await import(`../src/${k}-exam.js`); return m.YEARS }", key)
            if SELFTEST:
                pg.evaluate("() => { document.querySelector('.answer').hidden = false }"); ck("③ จับเฉลยที่โผล่ตอนเปิด", leaked(pg.evaluate(STATE, "dek67")) != [])
                for x in pg.locator("#dek67 .reveal").all(): x.click()
                qs = {q["id"]: dict(q) for q in data[0]["questions"]}; st = pg.evaluate(STATE, "dek67"); k = next(i for i, q in qs.items() if q.get("choices"))
                qs[k]["answer"] = qs[k]["answer"] % 4 + 1; ck("③ จับเฉลยที่ไม่ตรงข้อมูล", k in [w[0] for w in wrong(st, qs)])
                pg.evaluate("() => { const s = document.createElement('p'); s.textContent = 'ก · ข'; document.body.append(s) }"); ck("⑤ จับจุดกลาง", stray(pg.evaluate(VISIBLE_TEXT)) != [])
                pg.evaluate("() => { const s = document.createElement('div'); s.style.width = '3000px'; s.textContent = 'x'; document.body.append(s) }"); ck("⑥ จับหน้าที่เลื่อนข้าง", pg.evaluate("document.documentElement.scrollWidth > innerWidth"))
                continue
            ck("① ตัวเลขบนกล่องตรงข้อมูล", by == ", ".join(f"{y['title']} {len(y['questions'])} ข้อ" for y in data), by)
            vis = lambda: pg.evaluate("() => [...document.querySelectorAll('.year')].filter((e) => e.checkVisibility()).map((e) => e.id).join()")
            ck("② เปิดมาเห็น DEK67 ปีเดียว", vis() == "dek67"); pg.click("#tab-dek68")
            ck("② กด DEK68 เห็นเฉพาะปี 68 ลิงก์เปลี่ยนตาม", vis() == "dek68" and pg.url.endswith("#dek68") and pg.get_attribute("#tab-dek68", "aria-selected") == "true")
            pg.reload(); pg.wait_for_selector(".q .reveal:visible"); ck("② รีเฟรชแล้วยังอยู่ปี 68", vis() == "dek68")
            pg.focus("#tab-dek68"); pg.keyboard.press("ArrowLeft"); ck("② ลูกศรซ้ายกลับปี 67", vis() == "dek67")
            for y in data:
                yid = y["id"]; pg.click(f"#tab-{yid}"); st = pg.evaluate(STATE, yid); qs = {q["id"]: q for q in y["questions"]}
                ck(f"③ {y['title']} {len(st)} ข้อ เรียงตามหมวด เฉลยซ่อนทุกข้อ", [s["id"] for s in st] == [i for g in y["groups"] for i in g["items"]] and not leaked(st), str(leaked(st)[:5]))
                btn = pg.locator(f"#{yid} .reveal")
                for x in btn.all(): x.click()
                w = wrong(pg.evaluate(STATE, yid), qs); ck(f"③ {y['title']} กดแล้วเฉลยตรงข้อมูลทุกข้อ ตีกรอบตัวเลือกถูก", not w, str(w[:4]))
                t = stray(pg.evaluate(VISIBLE_TEXT)); ck(f"⑤ {y['title']} ข้อความสะอาด", not t, str(t[:3]))
                link = pg.locator(f"#{yid} .toc a").last; href = link.get_attribute("href"); link.click(); pg.wait_for_timeout(200)
                ck(f"② {y['title']} สารบัญพาไปหมวดนั้น", pg.evaluate("(h) => { const r = document.querySelector(h).getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 }", href) and vis() == yid)
                btn.first.click(); s0 = pg.evaluate(STATE, yid)[0]; ck(f"③ {y['title']} กดซ้ำแล้วซ่อนกลับ", not s0["vis"] and s0["rights"] == 0)
            ck("④ สูตรวาดครบ ไม่มีสูตรดิบ", pg.evaluate("() => document.querySelectorAll('.m').length > 5 && !document.querySelector('.m-raw')"))
            bad = pg.evaluate("async () => { const im = [...document.querySelectorAll('.fig img')]; await Promise.all(im.map((i) => i.decode().catch(() => 0))); return im.filter((i) => !i.naturalWidth || !i.alt).map((i) => i.src) }"); ck("④ รูปโหลดครบ มีคำบรรยาย", not bad, str(bad[:3]))
            ck("⑤ CSP ไม่ปฏิเสธอะไร", not pg.evaluate("() => window.__csp || []"))
        if not SELFTEST:
            ck("⑤ ไม่มี error", not errs, str(errs[:3])); o = re.match(r"https?://[^/]+", base).group(0); ck("⑤ ทุกคำขอโดเมนเดียว", all(u.startswith(o) for u in reqs))
            for w, sch in ((1200, "dark"), (390, "light"), (390, "dark"), (320, "light")):
                m = b.new_context(viewport={"width": w, "height": 800}, color_scheme=sch); g = m.new_page(); over = []
                for key in ("tpat1", "tgat2"):
                    for y in ("dek67", "dek68"):
                        g.goto("about:blank"); g.goto(f"{base}{key}/#{y}"); g.wait_for_selector(".q .reveal:visible")
                        g.evaluate("() => document.querySelectorAll('.reveal').forEach((x) => x.click())")
                        if g.evaluate("document.documentElement.scrollWidth > innerWidth"): over.append(f"{key} {y}")
                g.goto(base); g.wait_for_selector(".exam-card")
                if g.evaluate("document.documentElement.scrollWidth > innerWidth"): over.append("หน้ารวม")
                ck(f"⑥ จอ {w} ธีม {sch} ไม่เลื่อนข้าง", not over, str(over)); m.close()
        b.close()
    return finish()


def finish():
    print(f"\n{'❌' if F else '✅'} ผ่าน {P} ข้อ, ตก {len(F)} ข้อ"); return 1 if F else 0


if __name__ == "__main__":
    try: sys.exit(main())
    except Exception: traceback.print_exc(); sys.exit(1)
