#!/usr/bin/env bash
# Copy rendered videos into site/, make posters, and build the standalone site_local/ (+ zip).
set -euo pipefail
cd "$(dirname "$0")/.."
declare -A POSTER=([V01]=40 [V11]=58 [V19]=40)
for id in V01 V11 V19; do
  cp "output/$id.mp4" site/
  ffmpeg -loglevel error -y -ss "${POSTER[$id]}" -i "output/$id.mp4" -frames:v 1 -q:v 4 "site/$id.jpg"
done
mkdir -p docs && rm -f docs/*.mp4 docs/*.jpg && cp site/*.mp4 site/*.jpg docs/
{
  printf '<!doctype html>\n<html lang="zh-Hant-TW">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
  sed -n '1,/<\/style>/p' site/index.html | sed 's/^body { background/body { margin: 0; background/'
  printf '</head>\n<body>\n'
  sed -n '/<\/style>/,$p' site/index.html | tail -n +2
  printf '<script src="https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js"></script>\n'
  printf '<script>mermaid.initialize({startOnLoad:true, theme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "default"});</script>\n</body>\n</html>\n'
} > docs/index.html
touch docs/.nojekyll
echo "[site] site/ (artifact) and docs/ (GitHub Pages) updated"
