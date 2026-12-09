#!/usr/bin/env bash
# Renders the dApp Store images from their HTML with headless Chrome (macOS path; set CHROME to override).
#   ./render.sh                     the banner, banner-1200x600.png
#   ./render.sh shot.png "Caption"  one 1080×1920 preview: a raw phone screenshot in the brand frame
set -euo pipefail
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"

shoot() { # html url, out file, width, height
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --allow-file-access-from-files --virtual-time-budget=3000 \
    --window-size="$3,$4" --screenshot="$PWD/$2" "$1" 2>/dev/null
  echo "wrote $2"
}

if [ $# -eq 0 ]; then
  shoot "file://$PWD/banner.html" banner-1200x600.png 1200 600
else
  shot="$1"
  caption="${2:-}"
  name="$(basename "${shot%.*}")"
  mkdir -p previews
  q="shot=$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$(cd "$(dirname "$shot")" && pwd)/$(basename "$shot")")"
  q="$q&caption=$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$caption")"
  shoot "file://$PWD/preview-frame.html?$q" "previews/$name.png" 1080 1920
fi
