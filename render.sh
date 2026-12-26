#!/usr/bin/env bash
# Lesson script + scene -> checked MP4.   ./render.sh <CASE_ID>
# Needs work/<CASE_ID>/script.json and remotion/src/lessons/<CASE_ID>.tsx (registered in lessons/index.ts).
# SKIP_TTS=1 reuses the voice already in remotion/public/<CASE_ID>/ (e.g. after only changing visuals).
# Writes output/<CASE_ID>.mp4 in the repo, and copies it to output/answer.mp4 next to input/.
# input/ is looked for in the current folder first, then in the folder that contains this repo.
set -euo pipefail
ID="$1"; CALLER="$PWD"; ROOT="$(cd "$(dirname "$0")" && pwd)"
export PATH="$HOME/.local/bin:$PATH"
cd "$ROOT"; mkdir -p output
[ "${SKIP_TTS:-0}" = 1 ] || .venv/bin/python pipeline/tts.py "work/$ID/script.json" --out "remotion/public/$ID"
(cd remotion && npx tsc -p . && npx remotion render "$ID" "../output/$ID.raw.mp4" --log=error --crf=18)
# keyframe every 1 s + index (moov) first, so players can seek / drag the timeline smoothly
ffmpeg -loglevel error -y -i "output/$ID.raw.mp4" -c:v libx264 -preset medium -crf 20 -g 30 -keyint_min 30 \
  -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "output/$ID.mp4" && rm "output/$ID.raw.mp4"
.venv/bin/python pipeline/check.py "output/$ID.mp4"
if [ -d "$CALLER/input" ]; then DEST="$CALLER"
elif [ -d "$ROOT/../input" ]; then DEST="$(cd "$ROOT/.." && pwd)"
else DEST="$CALLER"; echo "[render] WARNING: no input/ found; writing to $DEST/output" >&2
fi
mkdir -p "$DEST/output" && cp "output/$ID.mp4" "$DEST/output/answer.mp4"
echo "[render] done -> $DEST/output/answer.mp4"
