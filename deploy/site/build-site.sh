#!/usr/bin/env bash
# Usage: deploy/site/build-site.sh <ui clone> <empty output directory>
#
# Builds the set site (site/) over the set's committed release output
# (package/dist) and lays out the release GitHub Pages serves as view.simai.io
# (.github/workflows/pages.yml). The base path comes from site/docara.json,
# which that workflow rewrites in the checkout from configure-pages:
#
#   1. a workspace shaped like the one package/scripts/gates.sh writes
#      (build/package-receipt.json, build/wave-1/output/package/view) is laid
#      over package/dist, so site/scripts/build.sh runs unchanged: every
#      --check, the Docara build, verify-static and the site lint;
#   2. build_production is copied to <out>; the home page gets the same
#      landing transform publish-local.sh gives the local review host
#      (site/scripts/landing-transform.mjs). The example frames keep Docara's
#      sandbox="allow-scripts": a public host needs no allow-same-origin;
#   3. <out>/.simai/app.json describes a static site with /ru/ as health path.
#
# <ui clone> is a clone of simai/ui holding the commits the site's
# materializer pins (site/scripts/materialize-framework-runtime.php); the build
# reads them from git objects only, so the clone needs no checkout.
set -euo pipefail

ui="$(cd "${1:?usage: build-site.sh <ui clone> <empty output directory>}" && pwd)"
out="${2:?usage: build-site.sh <ui clone> <empty output directory>}"
root="$(cd "$(dirname "$0")/../.." && pwd)"

test -f "$root/package/dist/package-receipt.json" || { echo "no package/dist/package-receipt.json" >&2; exit 1; }
if [ -e "$out" ] && [ -n "$(ls -A "$out")" ]; then
  echo "$out is not empty" >&2
  exit 1
fi

# The site must be pinned over the same Framework pair the released set was
# built over; otherwise the materializer refuses, or worse, the pages name one
# pair and the examples load another.
receipt_pair="$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).framework.release)' "$root/package/dist/package-receipt.json")"
site_lock="$(sed -n "s/^const RELEASE_LOCK = 'contracts\/releases\/\(ui-[0-9a-f]\{12\}\)\.lock\.json';$/\1/p" "$root/site/scripts/materialize-framework-runtime.php")"
if [ "$receipt_pair" != "$site_lock" ]; then
  echo "the released set is built over $receipt_pair, the site is pinned over ${site_lock:-nothing}: repin the site first" >&2
  exit 1
fi

workspace="$(mktemp -d)"
trap 'rm -rf "$workspace"' EXIT
mkdir -p "$workspace/build/wave-1/output/package"
cp "$root/package/dist/package-receipt.json" "$workspace/build/package-receipt.json"
cp -R "$root/package/dist" "$workspace/build/wave-1/output/package/view"

sh "$root/site/scripts/build.sh" "$workspace" --ui "$ui"

mkdir -p "$out"
cp -R "$root/site/build_production/." "$out/"
node "$root/site/scripts/landing-transform.mjs" "$out"
mkdir -p "$out/.simai"
printf '%s\n' '{"schema":"simai-app/1","profile":"static","health":{"path":"/ru/"}}' > "$out/.simai/app.json"

test -f "$out/ru/index.html"
grep -q "$receipt_pair" "$out/ru/index.html" || { echo "the home page does not name the pair $receipt_pair" >&2; exit 1; }
if [ -n "$(find "$out" -type l)" ]; then
  echo "the release holds symlinks:" >&2
  find "$out" -type l >&2
  exit 1
fi
echo "site over $receipt_pair: $(find "$out" -type f | wc -l | tr -d ' ') files, $(du -sh "$out" | cut -f1) in $out"
