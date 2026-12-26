"""Understand the input before writing anything: what was said, what the board looks like.

    python pipeline/look.py input/ --out work/<case_id>

Writes:
  contact.jpg     8 frames spread over prefix.mp4 (the last one ~1 s before the question)
  last.jpg        full-size frame at the question moment (style, colours, notation to copy)
  transcript.txt  prefix.vtt text if present, else faster-whisper (GPU if available) on prefix.mp4
"""
import argparse, json, pathlib, re, subprocess

ap = argparse.ArgumentParser()
ap.add_argument("input")
ap.add_argument("--out", required=True)
a = ap.parse_args()
inp, out = pathlib.Path(a.input), pathlib.Path(a.out)
out.mkdir(parents=True, exist_ok=True)
case = json.loads((inp / "case_input.json").read_text(encoding="utf-8"))
video = inp / case.get("video_path", "prefix.mp4")
t = float(case["timestamp_seconds"])

# --- frames -------------------------------------------------------------------------------
from PIL import Image

shots = []
for i, frac in enumerate([0.04, 0.17, 0.3, 0.43, 0.56, 0.7, 0.84, 0.985]):
    p = out / f"_f{i}.jpg"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{max(0, t * frac - 0.5):.2f}", "-i", str(video),
                    "-frames:v", "1", "-vf", "scale=480:-2", str(p)], check=True)
    shots.append(p)
ims = [Image.open(p) for p in shots]
w, h = ims[0].size
sheet = Image.new("RGB", (w * 4, h * 2), "white")
for i, im in enumerate(ims):
    sheet.paste(im, ((i % 4) * w, (i // 4) * h))
sheet.save(out / "contact.jpg", quality=88)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{max(0, t - 1):.2f}", "-i", str(video),
                "-frames:v", "1", str(out / "last.jpg")], check=True)
for p in shots:
    p.unlink()

# --- transcript ---------------------------------------------------------------------------
vtt = inp / "prefix.vtt"
if vtt.exists():
    lines = [l.strip() for l in vtt.read_text(encoding="utf-8").splitlines()]
    text = [l for l in lines if l and l != "WEBVTT" and "-->" not in l and not l.isdigit() and not l.startswith("NOTE")]
    transcript, src = "\n".join(text), "prefix.vtt (channel subtitles)"
else:
    import ctypes, glob, site
    for lib in ("cublas/lib/libcublasLt.so.12", "cublas/lib/libcublas.so.12", "cudnn/lib/libcudnn*.so.9"):
        for p in sorted(glob.glob(f"{site.getsitepackages()[0]}/nvidia/{lib}")):
            try:
                ctypes.CDLL(p, mode=ctypes.RTLD_GLOBAL)  # pip-installed CUDA libs for CTranslate2
            except OSError:
                pass
    from faster_whisper import WhisperModel

    def asr(device, size, ctype):
        segs, _ = WhisperModel(size, device=device, compute_type=ctype).transcribe(
            str(video), language="zh", vad_filter=True, initial_prompt="以下是繁體中文的教學影片。")
        return "\n".join(f"[{s.start:6.1f}] {s.text.strip()}" for s in segs if s.start < t)

    try:
        import ctranslate2
        if not ctranslate2.get_cuda_device_count():  # check first: avoids a 3 GB large-v3 download on CPU machines
            raise RuntimeError("no CUDA device")
        transcript = asr("cuda", "large-v3", "float16")
    except Exception as e:  # no GPU / CUDA libs: slower but always works
        print(f"[look] GPU ASR unavailable ({e}); falling back to CPU small model")
        transcript = asr("cpu", "small", "int8")
    src = "faster-whisper ASR (may contain errors; trust the frames for formulas)"
(out / "transcript.txt").write_text(f"# source: {src}\n{transcript}\n", encoding="utf-8")
print(f"[look] {out}/contact.jpg, last.jpg, transcript.txt  ({src}, {len(transcript)} chars)")
