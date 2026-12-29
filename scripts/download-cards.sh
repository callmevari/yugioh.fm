#!/usr/bin/env bash
# Downloads card images 001..N from yugioh-fm-db until no more exist.
# Usage: scripts/download-cards.sh [dest_dir]
set -u

BASE_URL="https://yugioh-fm-db.pages.dev/assets/images/cards/card/eu"
DEST="${1:-/Users/vari/Projects/ygo-fusions/public/cards}"
MAX_MISSES=5   # consecutive misses before stopping (tolerates gaps)

mkdir -p "$DEST"
misses=0
saved=0
last_ok=0
i=1

while [ "$misses" -lt "$MAX_MISSES" ]; do
  name=$(printf "%03d.webp" "$i")
  tmp="$DEST/.$name.part"
  # Only status code and content-type are inspected, never the body.
  meta=$(curl -sS -L --retry 3 --retry-delay 1 -o "$tmp" -w '%{http_code} %{content_type}' "$BASE_URL/$name") || meta="000 -"
  code=${meta%% *}
  ctype=${meta#* }
  if [ "$code" = "200" ] && [[ "$ctype" == image/* ]]; then
    mv "$tmp" "$DEST/$name"
    misses=0
    saved=$((saved + 1))
    last_ok=$i
  else
    rm -f "$tmp"
    misses=$((misses + 1))
    echo "miss: $name (http $code, $ctype)"
  fi
  i=$((i + 1))
done

echo "done: saved $saved files, last existing = $(printf "%03d" "$last_ok"), dest = $DEST"
