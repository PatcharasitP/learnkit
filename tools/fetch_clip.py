"""เก็บต้นทางของคลิปหนึ่งคลิป ก่อนทำบทเรียน (แผน LearnKit ขั้นตอนทำบทใหม่ ข้อ 2)

ใช้: ../.venv/bin/python tools/fetch_clip.py <ลิงก์คลิป> <โฟลเดอร์เก็บ>
     เช่น tools/fetch_clip.py https://www.facebook.com/reel/982254531530153 ../.claude/research/learnkit/clip-982254531530153

ได้: clip.mp4 , transcript.json (ถอดเสียงในเครื่องด้วย faster-whisper ไม่ส่งไปไหน) , frames/ (ภาพนิ่งทุก 1 วินาที) ,
     frames-sheet.jpg (ภาพรวมทุกช่วง) , facts.md (ร่างตารางข้อเท็จจริง ให้ฟ้าเติมจากภาพกระดานแล้วส่งพี่ปอนด์ดู)
‼️ โฟลเดอร์เก็บต้องอยู่นอก repo นี้ (repo เป็นสาธารณะ คลิปเป็นของครู)
‼️ ถอดเสียงเป็นแค่ตัวช่วย ข้อความบนจอในคลิปคือหลัก ทุกคำใน facts.md ต้องชี้ภาพหลักฐานได้
"""
import sys, json, pathlib, subprocess
import av
from PIL import Image

def main(url, out):
    out = pathlib.Path(out).resolve(); out.mkdir(parents=True, exist_ok=True)
    if pathlib.Path(__file__).resolve().parents[1] in out.parents:
        sys.exit("‼️ ห้ามเก็บคลิปใน repo LearnKit (สาธารณะ) ใช้โฟลเดอร์นอก repo")
    venv = pathlib.Path(sys.executable).parent
    if not (out / "clip.mp4").exists():
        subprocess.run([str(venv / "yt-dlp"), "--no-playlist", "-o", str(out / "clip.%(ext)s"), url], check=True)
    from faster_whisper import WhisperModel
    m = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=6)
    segs, info = m.transcribe(str(out / "clip.mp4"), vad_filter=True, beam_size=5)
    tr = {"url": url, "language": info.language, "duration": round(info.duration, 1),
          "segments": [{"start": round(s.start, 1), "end": round(s.end, 1), "text": s.text.strip()} for s in segs]}
    (out / "transcript.json").write_text(json.dumps(tr, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "frames").mkdir(exist_ok=True)
    c = av.open(str(out / "clip.mp4")); st = c.streams.video[0]; nxt = 0.0; shots = []
    for fr in c.decode(st):
        t = float(fr.pts * st.time_base)
        if t >= nxt:
            p = out / "frames" / f"t{t:05.1f}.jpg"; fr.to_image().save(p, quality=82); shots.append(p); nxt += 1
    ims = [Image.open(p) for p in shots]; w, h = ims[0].size; s = 300 / w
    cols = 8; rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (int(w * s) * cols, int(h * s) * rows), "white")
    for i, im in enumerate(ims): sheet.paste(im.resize((int(w * s), int(h * s))), ((i % cols) * int(w * s), (i // cols) * int(h * s)))
    sheet.save(out / "frames-sheet.jpg", quality=80)
    said = " ".join(x["text"] for x in tr["segments"])
    (out / "facts.md").write_text(f"""# ตารางข้อเท็จจริง (ร่าง) ส่งพี่ปอนด์ดูก่อนทำบท
ต้นทาง {url} , ยาว {tr['duration']} วินาที , ภาษา {tr['language']}
เสียงพูด: "{said}"

| ช่อง | ในคลิป (ชี้ภาพหลักฐาน frames/tXXX.jpg) | บนเว็บ | ที่มา |
|---|---|---|---|
| หัวเรื่อง | | | คลิป |
| ครู | | | คลิป |

ดัดแปลงหรือเพิ่มตามพี่ปอนด์: (จดทุกข้อ พร้อมค่าในคลิป)
""", encoding="utf-8")
    print(f"เก็บแล้วที่ {out}  {len(shots)} ภาพ  เสียงพูด: {said[:120]}")

if __name__ == "__main__":
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
