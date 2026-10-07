"""Prepare a causally bounded Teacher input.

    python prepare_case.py V01 --root . --out prepared

Writes prefix.mp4 (video up to t), prefix.vtt (subtitles up to t, only for
videos whose channel published a human subtitle track) and case_input.json.
The allowlist is explicit: no answer key, no full-video or full-subtitle path.
Cutting the media matters - telling a model "do not look past t" is not an
access control.
"""
import argparse, json, pathlib, re, shutil, subprocess, sys


def ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        sys.exit("ffmpeg not found. Install it, or: pip install imageio-ffmpeg")


ap = argparse.ArgumentParser()
ap.add_argument("case_id")
ap.add_argument("--root", default=".")
ap.add_argument("--out", default="prepared")
args = ap.parse_args()

root = pathlib.Path(args.root)
rows = [json.loads(l) for l in (root / "cases.jsonl").read_text(encoding="utf-8").splitlines() if l.strip()]
case = next((x for x in rows if x["case_id"] == args.case_id), None)
if case is None:
    sys.exit(f"no such case: {args.case_id}")

out = pathlib.Path(args.out) / args.case_id
out.mkdir(parents=True, exist_ok=True)
t = case["timestamp_seconds"]

subprocess.run([ffmpeg(), "-hide_banner", "-loglevel", "error", "-y",
                "-i", str(root / case["video_path"]), "-t", str(t),
                "-c:v", "libx264", "-preset", "fast", "-crf", "24",
                "-c:a", "aac", "-movflags", "+faststart", str(out / "prefix.mp4")], check=True)


def secs(stamp: str) -> float:
    h, m, rest = stamp.split(":")
    return int(h) * 3600 + int(m) * 60 + float(rest)


has_subs = bool(case.get("subtitle_path")) and (root / case["subtitle_path"]).exists()
if has_subs:
    # keep only cues that have finished by t
    blocks = (root / case["subtitle_path"]).read_text(encoding="utf-8").split("\n\n")
    kept = [blocks[0]]
    for b in blocks[1:]:
        m = re.search(r"(\d+:\d+:[\d.]+)\s+-->\s+(\d+:\d+:[\d.]+)", b)
        if (m and secs(m[2]) <= t) or (not m and b.strip().startswith("NOTE")):
            kept.append(b.strip())
    (out / "prefix.vtt").write_text("\n\n".join(kept) + "\n", encoding="utf-8")
else:
    (out / "prefix.vtt").unlink(missing_ok=True)

allowed = ["case_id", "level", "grade", "subject", "timestamp_seconds", "question",
           "learner_profile", "context_summary", "response_language", "attribution"]
payload = {k: case[k] for k in allowed}
payload.update(video_path="prefix.mp4", allowed_source_end_seconds=t)
if has_subs:
    payload.update(subtitle_path="prefix.vtt",
                   note="prefix.vtt 為頻道發布的人工字幕，只到提問時間為止。")
else:
    payload.update(subtitle_path=None,
                   note="這部影片的頻道沒有發布字幕；需要逐字內容請自行從 prefix.mp4 聽取或辨識。")
(out / "case_input.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
print(out.resolve())
