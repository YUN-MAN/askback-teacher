#!/usr/bin/env bash
# Local Taiwan-Mandarin TTS (BreezyVoice) — drop-in replacement for edge-tts.
# Contract: TEXT=<繁中句子> VOICE=<voices/NAME> OUT=<file.wav> ./synth.sh
# Writes a 22050 Hz mono 16-bit wav to OUT; exits non-zero on failure.
# For many lines, prefer batch.py (loads the model once, ~30 s).
# Optional: BEST_OF=N keeps the most intelligible of N takes (Whisper-checked).
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${TEXT:?TEXT is required}" "${VOICE:?VOICE is required}" "${OUT:?OUT is required}"
[[ -f "$HERE/voices/$VOICE.wav" ]] || { echo "synth.sh: unknown VOICE '$VOICE'" >&2; exit 2; }

export HF_HOME="${HF_HOME:-$HOME/.cache/huggingface}"
export TMPDIR="${TMPDIR_TTS:-$HOME/.cache/tmp}"
export PYTHONUTF8=1 TOKENIZERS_PARALLELISM=false
mkdir -p "$TMPDIR"

"$HERE/.venv/bin/python" "$HERE/batch.py" --text "$TEXT" --voice "$VOICE" --out "$OUT" >/dev/null

dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT" 2>/dev/null || echo 0)
awk -v d="$dur" 'BEGIN{exit !(d+0 > 0.2)}' || { echo "synth.sh: bad output duration '$dur'" >&2; exit 3; }
