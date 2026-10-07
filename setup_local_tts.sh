#!/usr/bin/env bash
# Optional: install the local, more human Taiwan-Mandarin voice (BreezyVoice) for the GPU.
# Needs an NVIDIA GPU (8 GB+ VRAM is enough), ~8 GB disk for the venv, ~4 GB for model weights.
# Without it, pipeline/tts.py falls back to edge-tts (public, no key) automatically.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"; T="$ROOT/tts_local"
export PATH="$HOME/.local/bin:$PATH" UV_CACHE_DIR="${UV_CACHE_DIR:-$HOME/.cache/uv}"
command -v uv >/dev/null || curl -LsSf https://astral.sh/uv/install.sh | env UV_INSTALL_DIR="$HOME/.local/bin" INSTALLER_NO_MODIFY_PATH=1 sh
if [ ! -d "$T/BreezyVoice" ]; then
  git clone https://github.com/mtkresearch/BreezyVoice "$T/BreezyVoice"
  git -C "$T/BreezyVoice" checkout d592c9d
  git -C "$T/BreezyVoice" submodule update --init --recursive || true
fi
[ -d "$T/.venv" ] || uv venv -p 3.10 "$T/.venv"
uv pip install -p "$T/.venv" torch==2.3.1 torchaudio==2.3.1 --index-url https://download.pytorch.org/whl/cu118
grep -v -E '^(torch|torchaudio|openai-whisper)' "$T/requirements-local.txt" | sed 's/#.*//' | grep -v '^\s*$' > "$T/.req.txt"
uv pip install -p "$T/.venv" -r "$T/.req.txt" && rm "$T/.req.txt"
uv pip install -p "$T/.venv" --no-deps openai-whisper==20250625
# warm-up: downloads BreezyVoice-300M, G2PW and Whisper-medium, and proves the voice works
OUT="$T/samples/setup_check.wav"; mkdir -p "$T/samples"
TEXT="安裝完成，這是本機語音測試。" VOICE=teacher OUT="$OUT" "$T/synth.sh"
echo "[setup_local_tts] ok -> $OUT  (pipeline/tts.py will now use ASKBACK_TTS=breezy automatically)"
