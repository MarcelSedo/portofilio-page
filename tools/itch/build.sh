#!/usr/bin/env bash
# Builds Miss Wren as a standalone folder for itch.io and zips it to dist/itch/miss-wren-itch.zip.
#
# The portfolio stays untouched: the build copies only the game into a temporary folder,
# exports it as static files, and makes the asset paths relative so the folder works
# from any address (itch serves the zip under its own path, not at the root of a domain).
#
# The Daily Folio is shown greyed out as SOON, because its scores need the portfolio server.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

mkdir -p "$WORK/app" "$WORK/public" "$WORK/components/games" "$WORK/content/games"
cp -r "$ROOT/components/games/miss-wren" "$WORK/components/games/"
cp "$ROOT/content/games/britain.ts" "$WORK/content/games/"
cp -r "$ROOT/public/sounds" "$ROOT/public/miss-wren" "$WORK/public/"
rm -f "$WORK"/public/sounds/*.wav  # the source of the rain; the game plays the MP3
[ -d "$ROOT/public/sounds/wren" ] || echo "NOTE: public/sounds/wren is missing, so only the rain will be heard. Run: node tools/sounds/fetch.mjs"
cp "$ROOT/app/globals.css" "$WORK/app/"
cp "$ROOT/tsconfig.json" "$ROOT/package.json" "$ROOT/package-lock.json" "$ROOT/next-env.d.ts" "$WORK/" 2>/dev/null || true
cp "$ROOT/postcss.config.mjs" "$WORK/" 2>/dev/null || true
cp "$ROOT/tools/itch/layout.tsx" "$ROOT/tools/itch/page.tsx" "$WORK/app/"
cp "$ROOT/tools/itch/next.config.ts" "$WORK/next.config.ts"
# Hard links: no extra disk space, and Turbopack accepts a real folder (a symlink fails to resolve next).
cp -al "$ROOT/node_modules" "$WORK/node_modules" 2>/dev/null || cp -r "$ROOT/node_modules" "$WORK/node_modules"

# Where Google Fonts cannot be reached, ITCH_FONTS=/path/to/folder supplies the same typefaces from files
# (font-stub.ts, fonts.css and files/*.woff2).
if [ -n "${ITCH_FONTS:-}" ]; then
  cp "$ITCH_FONTS/font-stub.ts" "$WORK/font-stub.ts"
  cp -r "$ITCH_FONTS/files" "$WORK/app/files"
  cat "$ITCH_FONTS/fonts.css" >> "$WORK/app/globals.css"
  grep -rl "next/font/google" "$WORK/components" "$WORK/app" | xargs -r sed -i 's#"next/font/google"#"@/font-stub"#'
fi

# The Gallery's paintings are public domain. Take them along, so the puzzles never depend on another site.
mkdir -p "$WORK/public/paintings"
if node "$ROOT/tools/itch/paintings.mjs" "$ROOT/components/games/miss-wren/data.ts" "$WORK/public/paintings"; then
  export NEXT_PUBLIC_LOCAL_PAINTINGS=1
else
  echo "Some paintings could not be fetched; the game will load them from Wikimedia Commons instead."
  rm -rf "$WORK/public/paintings"
fi

cd "$WORK"
NEXT_PUBLIC_STANDALONE=1 npx next build

# Next writes absolute asset paths such as /_next/...; make them relative to the page.
find out -type f \( -name "*.html" -o -name "*.js" -o -name "*.css" -o -name "*.txt" -o -name "*.json" \) \
  -exec sed -i 's#"/_next/#"./_next/#g; s#'"'"'/_next/#'"'"'./_next/#g' {} +

mkdir -p "$ROOT/dist/itch"
rm -f "$ROOT/dist/itch/miss-wren-itch.zip"
(cd out && zip -qr "$ROOT/dist/itch/miss-wren-itch.zip" .)
echo "Wrote $ROOT/dist/itch/miss-wren-itch.zip"
