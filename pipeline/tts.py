"""Voice every beat of a lesson script and write the timing table Remotion renders against.

    python pipeline/tts.py work/script.json --out remotion/public/lesson

script.json:
{
  "case_id": "V11", "fps": 30,
  "voices": {"teacher": "zh-TW-HsiaoChenNeural"},     # optional; speaker -> voice
  "beats": [{"id": "hook", "speaker": "teacher", "text": "..."}, ...]
}

Writes <out>/beat_XX.mp3 and <out>/timing.json:
{"fps": 30, "total_frames": N, "beats": [{"id", "speaker", "text", "file", "start", "frames"}]}
Every visual in the composition is keyed to a beat's start frame, so picture and voice stay
in sync no matter how long the TTS takes to say each line.

Backends, picked with ASKBACK_TTS:
  auto    (default) breezy if tts_local/ is installed and a GPU is visible, else edge
  edge    public edge-tts zh-TW voices, no key; a voice that is down is replaced by another zh-TW voice
  openai  OpenAI speech API (OPENAI_API_KEY); auto uses it only when every edge-tts voice is down
  breezy  local BreezyVoice on the GPU (tts_local/), more human; voices via "local_voices" in script.json
  local   any command in ASKBACK_LOCAL_TTS_CMD (TEXT, VOICE, OUT env vars)
A missing voice is always a hard error, never a silent placeholder.
"""
import argparse, asyncio, json, os, pathlib, shutil, subprocess, sys, tempfile, urllib.request

DEFAULT_VOICES = {
    "teacher": "zh-TW-HsiaoChenNeural",
    "male": "zh-TW-YunJheNeural",
    "student": "zh-TW-HsiaoYuNeural",
}
GAP_S = 0.35     # breath between beats
TAIL_S = 1.2     # hold the last frame after the final line


def ffprobe_seconds(path: pathlib.Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "default=nw=1:nk=1", str(path)], capture_output=True, text=True, check=True)
    return float(out.stdout.strip())


async def edge(text: str, voice: str, rate: str, dst: pathlib.Path, tries: int = 7) -> None:
    import edge_tts
    err: Exception | str = "empty audio"
    for attempt in range(tries):
        try:
            await edge_tts.Communicate(text, voice, rate=rate).save(str(dst))
            if dst.exists() and dst.stat().st_size > 1000:
                return
        except Exception as e:  # network hiccups are common; retry
            err = e
        if attempt < tries - 1:
            await asyncio.sleep(min(20, 2 * 2 ** attempt))
    raise RuntimeError(f"edge-tts failed for {dst.name}: {err}")


def pick_edge_voice(wanted: str, rate: str) -> str | None:
    """Try the wanted voice, then the other zh-TW voices, so one speaker keeps one voice for the whole video."""
    with tempfile.TemporaryDirectory() as d:
        for voice in dict.fromkeys([wanted, *DEFAULT_VOICES.values()]):
            try:
                asyncio.run(edge("你好，我們來看看。", voice, rate, pathlib.Path(d) / "probe.mp3", tries=3))
                if voice != wanted:
                    print(f"[tts] WARNING: {wanted} is unavailable, using {voice}")
                return voice
            except RuntimeError as e:
                print(f"[tts] {str(e)[:160]}")
    return None


def openai_tts(text: str, dst: pathlib.Path) -> None:
    base = os.environ.get("OPENAI_BASE_URL") or "https://api.openai.com/v1"
    body = {"model": os.environ.get("ASKBACK_OPENAI_TTS_MODEL", "gpt-4o-mini-tts"), "input": text,
            "voice": os.environ.get("ASKBACK_OPENAI_TTS_VOICE", "nova"), "response_format": "mp3",
            "instructions": "用台灣國語，像親切的老師，清楚自然地念。"}
    req = urllib.request.Request(f"{base.rstrip('/')}/audio/speech", data=json.dumps(body).encode(), headers={
        "Authorization": f"Bearer {os.environ['OPENAI_API_KEY']}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as resp:
        dst.write_bytes(resp.read())


LOCAL = pathlib.Path(__file__).resolve().parent.parent / "tts_local"


def local_batch(jobs: list, best_of: int) -> None:
    """Phase 2: BreezyVoice on the local GPU, all beats in one process (model loads once),
    best-of-N takes chosen by Whisper intelligibility, then loudness-normalised to -16 LUFS."""
    jf = jobs[0]["out"].parent / "jobs.json"
    raw = [{"text": j["text"], "voice": j["voice"], "out": str(j["out"].with_suffix(".raw.wav"))} for j in jobs]
    jf.write_text(json.dumps(raw, ensure_ascii=False), encoding="utf-8")
    subprocess.run([str(LOCAL / ".venv/bin/python"), str(LOCAL / "batch.py"), "--best-of", str(best_of), str(jf)], check=True)
    for j, r in zip(jobs, raw):
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", r["out"], "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                        "-ar", "44100", str(j["out"])], check=True)
        pathlib.Path(r["out"]).unlink()
    jf.unlink()


def local_tts(text: str, voice: str, dst: pathlib.Path) -> None:
    """Phase-2 hook: a local GPU TTS server/CLI named by ASKBACK_LOCAL_TTS_CMD.
    The command receives TEXT, VOICE and OUT as env vars and must write a wav/mp3 to OUT."""
    cmd = os.environ.get("ASKBACK_LOCAL_TTS_CMD")
    if not cmd:
        raise RuntimeError("ASKBACK_TTS=local but ASKBACK_LOCAL_TTS_CMD is not set")
    subprocess.run(cmd, shell=True, check=True, env={**os.environ, "TEXT": text, "VOICE": voice, "OUT": str(dst)})


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("--out", required=True)
    ap.add_argument("--rate", default="+0%")
    a = ap.parse_args()

    spec = json.loads(pathlib.Path(a.script).read_text(encoding="utf-8"))
    fps = int(spec.get("fps", 30))
    voices = {**DEFAULT_VOICES, **spec.get("voices", {})}
    out = pathlib.Path(a.out)
    if out.exists() and not os.environ.get("RETAKE"):
        shutil.rmtree(out)
    out.mkdir(parents=True, exist_ok=True)

    backend = os.environ.get("ASKBACK_TTS", "auto")
    if backend == "auto":  # the human-sounding local voice when it is installed and a GPU is present
        gpu = shutil.which("nvidia-smi") and b"GPU " in subprocess.run(["nvidia-smi", "-L"], capture_output=True).stdout
        backend = "breezy" if gpu and (LOCAL / ".venv/bin/python").exists() else "edge"
        print(f"[tts] backend: {backend}")
    local_voices = {"teacher": "teacher", **spec.get("local_voices", {})}
    if backend == "breezy":
        # RETAKE=5,8 re-voices only those beats and keeps the other takes already on disk
        retake = {int(x) for x in os.environ.get("RETAKE", "").split(",") if x.strip()}
        jobs = [{"text": b["text"], "voice": local_voices.get(b.get("speaker", "teacher"), "teacher"),
                 "out": out / f"beat_{i:02d}.wav"} for i, b in enumerate(spec["beats"]) if not retake or i in retake]
        local_batch(jobs, int(os.environ.get("BEST_OF", "3")))
    if backend == "edge":
        for sp in dict.fromkeys(b.get("speaker", "teacher") for b in spec["beats"]):
            voices[sp] = pick_edge_voice(voices.get(sp, sp), a.rate)
            if voices[sp] is None:
                if not os.environ.get("OPENAI_API_KEY"):
                    sys.exit("[tts] every edge-tts voice failed and OPENAI_API_KEY is not set: wait a minute and rerun")
                print("[tts] edge-tts is down, using OpenAI speech")
                backend = "openai"
                break
    beats, cursor = [], 0
    for i, b in enumerate(spec["beats"]):
        speaker = b.get("speaker", "teacher")
        voice = voices.get(speaker, speaker)
        dst = out / (f"beat_{i:02d}.mp3" if backend in ("edge", "openai") else f"beat_{i:02d}.wav")
        if backend == "edge":
            asyncio.run(edge(b["text"], voice, b.get("rate", a.rate), dst))
        elif backend == "openai":
            openai_tts(b["text"], dst)
        elif backend == "local":
            local_tts(b["text"], voice, dst)
        frames = round((ffprobe_seconds(dst) + GAP_S) * fps)
        beats.append({"id": b["id"], "speaker": speaker, "text": b.get("caption", b["text"]),
                      "file": dst.name, "start": cursor, "frames": frames})
        cursor += frames
        print(f"[tts] {b['id']:<14} {frames / fps:5.1f}s  {b['text'][:40]}")

    total = cursor + round(TAIL_S * fps)
    timing = {"case_id": spec.get("case_id"), "fps": fps, "total_frames": total, "beats": beats}
    (out / "timing.json").write_text(json.dumps(timing, ensure_ascii=False, indent=2), encoding="utf-8")
    secs = total / fps
    print(f"[tts] total {secs:.1f}s")
    if not 30 <= secs <= 90:
        sys.exit(f"[tts] total length {secs:.1f}s is outside 30-90s: shorten or lengthen the script and rerun")


if __name__ == "__main__":
    main()
