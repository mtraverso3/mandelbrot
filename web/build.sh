#!/usr/bin/env bash
# Builds the web viewer into dist/, ready to be served as static assets.
#
# Needs: the wasm32-unknown-unknown target, wasm-bindgen-cli matching the wasm-bindgen
# version in Cargo.lock, and optionally wasm-opt (binaryen) for a faster binary.
set -euo pipefail

cd "$(dirname "$0")/.."

OUT=dist
WASM=${CARGO_TARGET_DIR:-target}/wasm32-unknown-unknown/wasm-release/mandelbrot_web.wasm
# Cloudflare Workers static assets are capped at 25 MiB per file
MAX_BYTES=$((25 * 1024 * 1024))

# Every browser has had SIMD since Safari 16.4
export RUSTFLAGS="${RUSTFLAGS:-} -C target-feature=+simd128"
cargo build -p mandelbrot-web --profile wasm-release --target wasm32-unknown-unknown

rm -rf "$OUT"
wasm-bindgen --out-dir "$OUT" --target web --no-typescript "$WASM"

if command -v wasm-opt >/dev/null; then
    # Only the features rustc emits for wasm32-unknown-unknown. `--all-features` lets
    # wasm-opt use proposals browsers don't ship yet, which makes the module fail to load.
    wasm-opt -O3 \
        --enable-bulk-memory --enable-bulk-memory-opt \
        --enable-reference-types --enable-call-indirect-overlong \
        --enable-multivalue --enable-mutable-globals \
        --enable-simd --enable-nontrapping-float-to-int --enable-sign-ext \
        "$OUT/mandelbrot_web_bg.wasm" -o "$OUT/mandelbrot_web_bg.wasm"
else
    echo "warning: wasm-opt not found, skipping optimization" >&2
fi

cp web/static/* "$OUT/"

# Everything the page loads goes into a directory named after its contents, so browsers can keep
# it without asking again. Otherwise every worker asks for its scripts, and loading the page a
# few times runs into the site's rate limit.
VERSION=$(cd "$OUT" && sha256sum -- * | sha256sum | cut -c1-12)
mkdir -p "$OUT/assets/$VERSION"
mv "$OUT"/*.js "$OUT"/*.css "$OUT"/*.wasm "$OUT/assets/$VERSION/"
sed -i.bak -E "s#(href|src)=\"([a-z0-9_-]+\.(js|css|wasm))\"#\1=\"assets/$VERSION/\2\"#" "$OUT/index.html"
rm "$OUT/index.html.bak"
printf '/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n' > "$OUT/_headers"

size=$(wc -c < "$OUT/assets/$VERSION/mandelbrot_web_bg.wasm")
echo "mandelbrot_web_bg.wasm: $((size / 1024)) KiB"
if [ "$size" -gt "$MAX_BYTES" ]; then
    echo "error: wasm is over Cloudflare's 25 MiB asset limit" >&2
    exit 1
fi
