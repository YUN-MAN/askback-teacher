#!/usr/bin/env bash
# Render preview stills at given frames and tile them: sheet.sh <ID> <out.jpg> <frame>...
set -euo pipefail
ID=$1; OUT=$2; shift 2
cd "$(dirname "$0")/../remotion"; export PATH=$HOME/.local/bin:$PATH
mkdir -p ../out/stills; files=()
for fr in "$@"; do npx remotion still "$ID" "../out/stills/${ID}_$fr.png" --frame=$fr --log=error; files+=("../out/stills/${ID}_$fr.png"); done
../.venv/bin/python - "$OUT" "${files[@]}" <<'PY'
import sys; from PIL import Image
out, fs = sys.argv[1], sys.argv[2:]
ims=[Image.open(f).resize((640,360)) for f in fs]; rows=(len(ims)+1)//2
s=Image.new('RGB',(1280,360*rows),'white')
for i,im in enumerate(ims): s.paste(im,((i%2)*640,(i//2)*360))
s.save(out,quality=85)
PY
