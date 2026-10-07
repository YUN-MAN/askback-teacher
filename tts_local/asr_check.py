"""Transcribe wavs with faster-whisper for intelligibility checks.

Run with the main project venv (read-only use):
  ../.venv/bin/python asr_check.py a.wav b.wav ...
"""
import ctypes, glob, site, sys

for lib in ("cublas/lib/libcublasLt.so.12", "cublas/lib/libcublas.so.12", "cudnn/lib/libcudnn*.so.9"):
    for p in sorted(glob.glob(f"{site.getsitepackages()[0]}/nvidia/{lib}")):
        try:
            ctypes.CDLL(p, mode=ctypes.RTLD_GLOBAL)
        except OSError:
            pass
from faster_whisper import WhisperModel

model = WhisperModel("large-v3", device="cuda", compute_type="float16")
for f in sys.argv[1:]:
    segs, _ = model.transcribe(f, language="zh", initial_prompt="以下是繁體中文的句子。")
    print(f"{f}\t{''.join(s.text.strip() for s in segs)}", flush=True)
