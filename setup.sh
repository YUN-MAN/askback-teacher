#!/usr/bin/env bash
# Idempotent setup: Node 22 + Remotion, Python 3.11 venv (edge-tts, faster-whisper, Pillow), fonts.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"; cd "$ROOT"
mkdir -p "$HOME/.local/bin"; export PATH="$HOME/.local/bin:$PATH"
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 18 ]; then
  curl -sSL https://nodejs.org/dist/v22.20.0/node-v22.20.0-linux-x64.tar.xz | tar xJ -C "$HOME/.local"
  ln -sf "$HOME"/.local/node-v22.20.0-linux-x64/bin/* "$HOME/.local/bin/"
fi
command -v uv >/dev/null || curl -LsSf https://astral.sh/uv/install.sh | env UV_INSTALL_DIR="$HOME/.local/bin" INSTALLER_NO_MODIFY_PATH=1 sh
[ -d .venv ] || uv venv -p 3.11 .venv
uv pip install -p .venv -q edge-tts pillow numpy faster-whisper
# CUDA libraries for GPU Whisper (look.py falls back to CPU when there is no GPU)
# nvidia-smi exits 0 even with "No devices found", so look for an actual GPU line
if nvidia-smi -L 2>/dev/null | grep -q '^GPU '; then
  uv pip install -p .venv -q nvidia-cublas-cu12 'nvidia-cudnn-cu12==9.*'
fi
(cd remotion && npm ci --silent)
[ -f remotion/public/fonts/NotoSansTC.ttf ] || curl -sSL -o remotion/public/fonts/NotoSansTC.ttf 'https://github.com/google/fonts/raw/main/ofl/notosanstc/NotoSansTC%5Bwght%5D.ttf'
[ -f remotion/public/fonts/LXGWWenKaiTC.ttf ] || curl -sSL -o remotion/public/fonts/LXGWWenKaiTC.ttf 'https://github.com/lxgw/LxgwWenkaiTC/releases/download/v1.330/LXGWWenKaiTC-Regular.ttf'
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then   # static build, no root needed
  T="$(mktemp -d)"
  curl -fsSL https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz | tar xJ -C "$T" --strip-components=1
  install -m 755 "$T/ffmpeg" "$T/ffprobe" "$HOME/.local/bin/"; rm -rf "$T"
fi
ffmpeg -version >/dev/null && ffprobe -version >/dev/null
(cd remotion && npx remotion browser ensure >/dev/null 2>&1 || true)   # headless Chrome for rendering
echo "[setup] ok. Optional, more human voice on a GPU: ./setup_local_tts.sh"
