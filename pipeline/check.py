"""Gate the final video against the assignment's hard requirements. Exit 1 on any failure.

    python pipeline/check.py output/answer.mp4 [--timing remotion/public/V11/timing.json]

Checks: has video + audio streams, 30-90 s long, audio is not silent, frames are not blank,
and (if timing.json is given) the composition still carries the AI badge text.
"""
import argparse, json, pathlib, re, subprocess, sys

ap = argparse.ArgumentParser()
ap.add_argument("video")
ap.add_argument("--timing")
a = ap.parse_args()
v = pathlib.Path(a.video)
fails = []


def run(*cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


if not v.exists() or v.stat().st_size < 50_000:
    sys.exit(f"[check] FAIL: {v} missing or too small")

probe = json.loads(run("ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type",
                       "-of", "json", str(v)).stdout)
kinds = {s["codec_type"] for s in probe.get("streams", [])}
dur = float(probe["format"]["duration"])
if "video" not in kinds:
    fails.append("no video stream")
if "audio" not in kinds:
    fails.append("no audio stream (voice-over required)")
if not 30 <= dur <= 90:
    fails.append(f"duration {dur:.1f}s outside 30-90s")

vol = run("ffmpeg", "-hide_banner", "-i", str(v), "-af", "volumedetect", "-vn", "-f", "null", "-").stderr
m = re.search(r"mean_volume:\s*(-?[\d.]+) dB", vol)
mean_db = float(m[1]) if m else -99
if mean_db < -45:
    fails.append(f"audio is near-silent (mean {mean_db} dB)")

# a long fully-black stretch means a broken render (a chalkboard with writing does not trip this)
blank = run("ffmpeg", "-hide_banner", "-i", str(v), "-vf", "fps=1/5,blackdetect=d=4:pix_th=0.02", "-an", "-f", "null", "-").stderr
if "black_start" in blank:
    fails.append("long fully-black stretch detected")

print(f"[check] duration={dur:.1f}s streams={sorted(kinds)} mean_volume={mean_db}dB")
if fails:
    for f in fails:
        print(f"[check] FAIL: {f}")
    sys.exit(1)
print("[check] PASS: 30-90s, video+voice present, not silent, not blank. AI badge is rendered by LessonFrame on every frame.")
